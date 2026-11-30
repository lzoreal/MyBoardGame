/* 联机适配层：状态包裹/解包、座位校验、建房、加入、行动写回。 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + ' = ' + extra); }
}
function eq(name, got, want) { ok(name, JSON.stringify(got) === JSON.stringify(want), JSON.stringify(got) + ' want ' + JSON.stringify(want)); }

global.window = {};
const store = new Map();
global.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k)
};
['arkham.js','arkham-pilot-pack.js','arkham-official-cards.js','arkham-official-card-effects.js','arkham-official-scenario-cards.js','arkham-scenario-dsl.js','arkham-official-all.js','arkham-official-71001.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const st = E.createInitial([], () => 0.5, { scenario: 'oa_71001', investigators: ['detective', 'scholar'] });

let room = null;
let code = '';
const calls = {};
global.window.Net = {
  CONFIG_OK: true,
  hasClient: true,
  identity: { id: 'devA' },
  createRoom: async (seed) => { room = JSON.parse(JSON.stringify(seed)); code = 'ABCDE'; return code; },
  joinRoom: async (c, opts) => {
    calls.join = opts;
    if (opts && opts.rpcName === 'arkham_spectate_room') {
      return { state: room, version: room.version || 1, spectating: true };
    }
    room.netSeats[1] = 'devB';
    room.version = 1;
    return { state: room, version: 1 };
  },
  subscribe: () => { },
  mutate: async (fn, actionType, opts) => {
    calls.mutate = { actionType, opts };
    const raw = JSON.parse(JSON.stringify(room));
    room = fn(raw);
    return room;
  },
  getCode: () => code,
  leave: () => { }
};
require(path.join(root, 'js', 'arkham-net.js'));
const N = global.window.ArkhamNet;

(async () => {
console.log('== 状态包裹 ==');
const wrapped = N.toRoom(st, { hostId: 'devA', netSeats: ['devA', null], actionBy: st.inv.id });
eq('游戏类型', wrapped.game, 'arkham');
eq('引擎阶段保留', wrapped.enginePhase, 'investigation');
eq('服务端阶段映射', wrapped.phase, 'playing');
eq('turn 为当前行动者索引', wrapped.turn, st.players.findIndex((p) => p.id === st.inv.id));
eq('座位数组', wrapped.netSeats, ['devA', null]);
const restored = N.fromRoom(wrapped);
eq('解包恢复 investigation', restored.phase, 'investigation');
ok('解包移除 enginePhase', !('enginePhase' in restored));
ok('解包移除 actionBy', !('actionBy' in restored));

console.log('== 座位校验 ==');
eq('房主座位 0', N.seatOf(wrapped, 'devA'), 0);
eq('未入座设备不能操作', N.canControl(wrapped, 'devB', st.players[0].id), false);
wrapped.netSeats[1] = 'devB';
eq('第二座位可控制第二调查员', N.canControl(wrapped, 'devB', st.players[1].id), true);
eq('不能跨座控制', N.canControl(wrapped, 'devB', st.players[0].id), false);
eq('房主可代控空座位', N.canControl(Object.assign({}, wrapped, { netSeats: ['devA', null] }), 'devA', st.players[1].id), true);
eq('非房主不能代控空座位', N.canControl(Object.assign({}, wrapped, { netSeats: ['devA', null] }), 'devB', st.players[1].id), false);
eq('无联机座位时本地放行', N.canControl({ players: st.players, netSeats: [] }, 'devB', st.players[0].id), true);

console.log('== 建房 ==');
const created = await N.createRoom(st, 'devA');
eq('建房返回邀请码', created.code, 'ABCDE');
eq('房主拿到当前行动者座位', created.seats.filter((x) => x === 'devA').length, 1);
eq('其余座位为空', created.seats.filter((x) => x === null).length, st.players.length - 1);

console.log('== 加入 ==');
room = wrapped;
room.netSeats = ['devA', null];
const joined = await N.joinRoom('ABCDE', 'devB');
eq('加入走 arkham_join_room RPC', calls.join && calls.join.rpcName, 'arkham_join_room');
eq('加入后座位分配', joined.state.netSeats, ['devA', 'devB']);
eq('加入后控制权', N.canControl(joined.state, 'devB', st.players[1].id), true);

console.log('== 行动写回 ==');
const beforeInv = joined.state.inv.id;
const next = await N.push(joined.state, { type: 'endTurn' }, beforeInv, () => 0.5);
eq('写回走 arkham_push_state RPC', calls.mutate && calls.mutate.opts.rpcName, 'arkham_push_state');
eq('RPC 携带 actionBy', calls.mutate && calls.mutate.opts.params.p_action_by, beforeInv);
ok('行动后状态来自房间', next && next !== joined.state);
eq('行动者已切换', next.inv.id !== beforeInv, true);
eq('写回阶段映射为 playing', room.phase, 'playing');
ok('写回保留 enginePhase', !!room.enginePhase);

console.log('== 观战与刷新恢复 ==');
eq('观战后仍是第二座位', room.netSeats[1], 'devB');
const spec = await N.spectateRoom('ABCDE', 'devC');
eq('观战走 arkham_spectate_room RPC', calls.join && calls.join.rpcName, 'arkham_spectate_room');
eq('观战不占座位', spec.state.netSeats, ['devA', 'devB']);
eq('观战标记', spec.spectating, true);
eq('最近房间记录观战模式', N.lastRoom().mode, 'spectate');
eq('最近房间记录邀请码', N.lastRoom().code, 'ABCDE');
N.leave();
eq('断开后清空最近房间', N.lastRoom(), null);

console.log('\n== 结果 ==  ' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
})();
