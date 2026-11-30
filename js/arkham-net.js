/* ============================================================
   诡镇奇谈联机同步适配层（Supabase）
   ---------------------------------------------------------
   设计：当前行动设备即权威。谁操作，谁用本机引擎结算，
   把完整引擎状态写回房间；其他设备只接收状态并渲染。
   服务端 RPC 只校验：成员令牌、版本、玩家身份不可变、
   actionBy 对应的座位属于提交者。
   ============================================================ */
window.ArkhamNet = (function () {
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const GAME = 'arkham';
  const ROOM_KEY = 'mbg:arkham:room';
  const ROOM_TTL = 24 * 60 * 60 * 1000;

  function remember(code, mode) {
    try {
      localStorage.setItem(ROOM_KEY, JSON.stringify({ code: code, mode: mode || 'play', at: Date.now() }));
    } catch (e) { /* 本地存储不可用时只影响刷新恢复 */ }
  }

  function lastRoom() {
    try {
      const raw = localStorage.getItem(ROOM_KEY);
      if (!raw) return null;
      const v = JSON.parse(raw);
      if (!v || !v.code) return null;
      if (Date.now() - (Number(v.at) || 0) > ROOM_TTL) { localStorage.removeItem(ROOM_KEY); return null; }
      return { code: v.code, mode: v.mode === 'spectate' ? 'spectate' : 'play', at: Number(v.at) || 0 };
    } catch (e) { return null; }
  }

  function forget() {
    try { localStorage.removeItem(ROOM_KEY); } catch (e) { /* 忽略 */ }
  }

  function hostSeat(state, pid) {
    const players = (state && state.players) || [];
    let idx = players.findIndex((p) => p && p.id === (state.inv && state.inv.id));
    if (idx < 0) idx = 0;
    const seats = players.map((_, i) => (i === idx ? pid : null));
    return { idx, seats };
  }

  function toRoom(state, opts) {
    const o = opts || {};
    const c = clone(state);
    const players = c.players || [];
    const turn = players.findIndex((p) => p && p.id === (c.inv && c.inv.id));
    c.game = GAME;
    c.hostId = o.hostId || c.hostId || '';
    c.createdAt = o.createdAt || c.createdAt || new Date().toISOString();
    c.netSeats = o.netSeats || c.netSeats || players.map(() => null);
    c.actionBy = o.actionBy || (c.inv && c.inv.id) || '';
    c.turn = turn < 0 ? 0 : turn;
    c.enginePhase = c.phase;
    c.phase = c.phase === 'ended' ? 'ended' : 'playing';
    return c;
  }

  function fromRoom(row) {
    if (!row) return row;
    const c = clone(row);
    c.phase = c.enginePhase || (c.phase === 'ended' ? 'ended' : 'investigation');
    delete c.enginePhase;
    delete c.actionBy;
    if (c.inv && c.players) {
      const active = c.players.find((p) => p && p.id === c.inv.id);
      if (active) c.inv = active;
    }
    return c;
  }

  function seatOf(state, pid) {
    const seats = (state && state.netSeats) || [];
    return seats.indexOf(pid);
  }

  function canControl(state, pid, actorId) {
    const seats = (state && state.netSeats) || [];
    if (!seats.length) return true;
    const players = (state && state.players) || [];
    const idx = players.findIndex((p) => p && p.id === actorId);
    if (idx < 0) return false;
    // 未入座的调查员由房主设备代控，避免回合轮到空座位时整桌卡住；
    // 后来加入的设备会占走空座位，之后只由该设备控制。
    if (seats[idx] === null || seats[idx] === undefined) {
      return !!pid && pid === state.hostId;
    }
    return seats[idx] === pid;
  }

  function activeSeat(state) {
    const players = (state && state.players) || [];
    return players.findIndex((p) => p && p.id === (state.inv && state.inv.id));
  }

  function myPlayer(state, pid) {
    const idx = seatOf(state, pid);
    if (idx < 0) return null;
    return ((state && state.players) || [])[idx] || null;
  }

  function connected() {
    return !!(window.Net && window.Net.CONFIG_OK && window.Net.hasClient);
  }

  async function createRoom(state, pid) {
    if (!connected()) throw new Error('联机配置不可用');
    const hs = hostSeat(state, pid);
    const seed = toRoom(state, { hostId: pid, netSeats: hs.seats, actionBy: state.inv && state.inv.id });
    const code = await window.Net.createRoom(seed);
    remember(code, 'play');
    return { code, seats: hs.seats };
  }

  async function joinRoom(code, pid) {
    if (!connected()) throw new Error('联机配置不可用');
    const row = await window.Net.joinRoom(code, { rpcName: 'arkham_join_room' });
    remember(code, 'play');
    return { state: fromRoom(row.state), version: row.version, stateRaw: row.state };
  }

  async function spectateRoom(code, pid) {
    if (!connected()) throw new Error('联机配置不可用');
    const row = await window.Net.joinRoom(code, { rpcName: 'arkham_spectate_room' });
    remember(code, 'spectate');
    return { state: fromRoom(row.state), version: row.version, stateRaw: row.state, spectating: true };
  }

  function subscribe(code, onState, onStatus) {
    if (!window.Net) return;
    window.Net.subscribe(code, (raw) => { if (onState) onState(fromRoom(raw)); }, onStatus);
  }

  async function push(state, action, actorId, rng) {
    if (!connected()) throw new Error('联机配置不可用');
    const fresh = await window.Net.mutate((raw) => {
      const st = fromRoom(raw);
      const r = window.ArkhamEngine.act(st, action, actorId, rng || Math.random);
      if (!r.ok) throw new Error(r.msg || '操作失败');
      return toRoom(r.state, {
        hostId: st.hostId,
        createdAt: st.createdAt,
        netSeats: st.netSeats,
        actionBy: actorId
      });
    }, action.type || 'action', { rpcName: 'arkham_push_state', params: { p_action_by: actorId } });
    return fromRoom(fresh);
  }

  function leave() {
    if (window.Net) window.Net.leave();
    forget();
  }

  return {
    GAME: GAME,
    connected: connected,
    toRoom: toRoom,
    fromRoom: fromRoom,
    seatOf: seatOf,
    canControl: canControl,
    activeSeat: activeSeat,
    myPlayer: myPlayer,
    createRoom: createRoom,
    joinRoom: joinRoom,
    spectateRoom: spectateRoom,
    subscribe: subscribe,
    push: push,
    lastRoom: lastRoom,
    forget: forget,
    leave: leave,
    code: () => (window.Net && window.Net.getCode ? window.Net.getCode() : ''),
    pid: () => (window.Net && window.Net.identity ? window.Net.identity.id : '')
  };
})();
