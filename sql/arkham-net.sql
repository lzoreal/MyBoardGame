-- 诡镇奇谈联机：固定席位 + 行动设备权威提交
-- 依赖 sql/rooms-private.sql 已执行（rooms / room_members / cabin_token_hash）。
-- 执行后，两个设备可用同一邀请码进入同一局，每台设备控制一个调查员。

create or replace function public.arkham_join_room(
  p_code text,
  p_pid text,
  p_token text,
  p_name text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text := public.cabin_token_hash(p_token);
  v_row record;
  v_member record;
  v_players jsonb;
  v_seats jsonb;
  v_len int;
  v_idx int;
begin
  if length(coalesce(p_code, '')) < 4 then raise exception '邀请码太短'; end if;
  if length(coalesce(p_pid, '')) < 4 then raise exception '玩家 ID 太短'; end if;
  if length(coalesce(p_token, '')) < 16 then raise exception '玩家令牌无效'; end if;

  perform pg_advisory_xact_lock(hashtext('arkham_room:' || p_code));

  select * into v_row from public.rooms where code = p_code for update;
  if not found then raise exception '房间不存在'; end if;
  if coalesce(v_row.state->>'game', '') <> 'arkham' then raise exception '不是诡镇房间'; end if;

  select * into v_member
  from public.room_members
  where code = p_code and pid = p_pid;

  if found then
    if v_member.token_hash <> v_hash then
      raise exception '这个玩家身份已被占用，不能用新令牌接管';
    end if;
    return jsonb_build_object('ok', true, 'code', p_code, 'version', v_row.version, 'state', v_row.state, 'rejoined', true);
  end if;

  v_players := coalesce(v_row.state->'players', '[]'::jsonb);
  v_len := jsonb_array_length(v_players);
  v_seats := coalesce(v_row.state->'netSeats', '[]'::jsonb);

  -- 补足到玩家数
  while jsonb_array_length(v_seats) < v_len loop
    v_seats := v_seats || 'null'::jsonb;
  end loop;

  v_idx := null;
  for i in 0 .. v_len - 1 loop
    if v_seats->>i is null then v_idx := i; exit; end if;
  end loop;
  if v_idx is null then raise exception '房间已经满员'; end if;

  v_seats := jsonb_set(v_seats, array[v_idx::text], to_jsonb(p_pid), true);
  v_row.state := jsonb_set(v_row.state, '{netSeats}', v_seats, true);

  insert into public.room_members(code, pid, token_hash)
  values (p_code, p_pid, v_hash);

  update public.rooms
  set state = v_row.state,
      version = v_row.version + 1,
      updated_at = now()
  where code = p_code;

  return jsonb_build_object('ok', true, 'code', p_code, 'version', v_row.version + 1, 'state', v_row.state, 'rejoined', false);
end;
$$;

grant execute on function public.arkham_join_room(text, text, text, text) to anon, authenticated;

create or replace function public.arkham_push_state(
  p_code text,
  p_pid text,
  p_token text,
  p_version int,
  p_state jsonb,
  p_action text default '',
  p_action_by text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text := public.cabin_token_hash(p_token);
  v_old record;
  v_old_ids jsonb;
  v_new_ids jsonb;
  v_seats jsonb;
  v_new_seats jsonb;
  v_idx int;
begin
  if not exists (
    select 1 from public.room_members
    where code = p_code and pid = p_pid and token_hash = v_hash
  ) then
    raise exception '没有这个房间的玩家身份';
  end if;

  select * into v_old from public.rooms where code = p_code for update;
  if not found then raise exception '房间不存在'; end if;
  if p_version is null or p_version <> v_old.version then
    raise exception '状态版本不一致，请刷新后重试';
  end if;
  if p_state is null or jsonb_typeof(p_state) <> 'object' then
    raise exception '状态格式无效';
  end if;

  if coalesce(v_old.state->>'game', '') <> 'arkham' or coalesce(p_state->>'game', '') <> 'arkham' then
    raise exception '不是诡镇房间';
  end if;
  if coalesce(p_state->>'hostId', '') <> coalesce(v_old.state->>'hostId', '') then
    raise exception '不能替换房主';
  end if;
  if coalesce(p_state->>'createdAt', '') <> coalesce(v_old.state->>'createdAt', '') then
    raise exception '不能替换房间创建信息';
  end if;

  select coalesce(jsonb_agg(p->>'id' order by ord), '[]'::jsonb) into v_old_ids
  from jsonb_array_elements(coalesce(v_old.state->'players', '[]'::jsonb)) with ordinality as t(p, ord);
  select coalesce(jsonb_agg(p->>'id' order by ord), '[]'::jsonb) into v_new_ids
  from jsonb_array_elements(coalesce(p_state->'players', '[]'::jsonb)) with ordinality as t(p, ord);
  if v_old_ids <> v_new_ids then
    raise exception '不能通过状态提交增删或替换玩家';
  end if;

  v_seats := coalesce(v_old.state->'netSeats', '[]'::jsonb);
  v_new_seats := coalesce(p_state->'netSeats', '[]'::jsonb);
  if v_seats <> v_new_seats then
    raise exception '不能通过状态提交改座位';
  end if;

  if coalesce(v_old.state->>'phase', '') = 'ended' then
    raise exception '对局已结束';
  end if;
  if coalesce(p_state->>'phase', '') not in ('playing', 'ended') then
    raise exception '状态阶段无效';
  end if;

  -- 行动者必须是该座位的主人：已入座拼令牌；空座位只允许房主代控
  select ord - 1 into v_idx
  from jsonb_array_elements(coalesce(v_old.state->'players', '[]'::jsonb)) with ordinality as t(p, ord)
  where p->>'id' = p_action_by;
  if v_idx is null then raise exception '行动者不在房间里'; end if;
  if coalesce(v_seats->>v_idx, '') = '' then
    if coalesce(v_old.state->>'hostId', '') <> p_pid then
      raise exception '空座位只能由房主代控';
    end if;
  elsif coalesce(v_seats->>v_idx, '') <> p_pid then
    raise exception '这个调查员不属于你';
  end if;

  update public.rooms
  set state = p_state,
      version = v_old.version + 1,
      updated_at = now()
  where code = p_code;

  return jsonb_build_object('ok', true, 'code', p_code, 'version', v_old.version + 1);
end;
$$;

grant execute on function public.arkham_push_state(text, text, text, int, jsonb, text, text) to anon, authenticated;

-- 观战席：只加入成员表用于读取公开状态，不占 netSeats 任何座位。
-- 观战者可以读 rooms / room_secrets 的 RLS 可见内容，但 arkham_push_state
-- 的座位校验会拒绝其任何行动提交。
create or replace function public.arkham_spectate_room(
  p_code text,
  p_pid text,
  p_token text,
  p_name text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text := public.cabin_token_hash(p_token);
  v_row record;
  v_member record;
  v_rejoined boolean := false;
begin
  if length(coalesce(p_code, '')) < 4 then raise exception '邀请码太短'; end if;
  if length(coalesce(p_pid, '')) < 4 then raise exception '玩家 ID 太短'; end if;
  if length(coalesce(p_token, '')) < 16 then raise exception '玩家令牌无效'; end if;

  select * into v_row from public.rooms where code = p_code;
  if not found then raise exception '房间不存在'; end if;
  if coalesce(v_row.state->>'game', '') <> 'arkham' then raise exception '不是诡镇房间'; end if;

  select * into v_member
  from public.room_members
  where code = p_code and pid = p_pid;

  v_rejoined := found;

  if found then
    if v_member.token_hash <> v_hash then
      raise exception '这个玩家身份已被占用，不能用新令牌接管';
    end if;
  else
    insert into public.room_members(code, pid, token_hash)
    values (p_code, p_pid, v_hash);
  end if;

  return jsonb_build_object(
    'ok', true,
    'code', p_code,
    'version', v_row.version,
    'state', v_row.state,
    'spectating', true,
    'rejoined', v_rejoined
  );
end;
$$;

grant execute on function public.arkham_spectate_room(text, text, text, text) to anon, authenticated;
