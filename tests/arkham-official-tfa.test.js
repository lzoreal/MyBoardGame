/* The Forgotten Age 手工配置：04043 荒野探险 / 04054 埃兹特里的末日 */
const path = require('path');

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const rng = () => 0.999;
const newGame = (key, investigators) => E.createInitial([], rng, { scenario: key, investigators: investigators || ['detective'] });

/* ---------------- 04043 荒野探险 ---------------- */
let st = newGame('oa_04043');
eq('荒野探险已注册', !!E.SCENARIOS.oa_04043, true);
eq('起点探险营地', st.inv.location, '04050');
eq('地点数量', Object.keys(st.locations).length, 9);
eq('首幕 3 线索', st.act.clues, 3);
eq('首议程 6 毁灭', st.agenda.max, 6);
eq('探索牌库 5 地点 + 5 诡计', st.explorationDeck.length, 10);

st.inv.clues = 3;
let r = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('营地内不能推进第一幕', r.ok, false);

st.inv.location = '04069';
r = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('非营地凑 3 线索推进第一幕', r.ok, true);
eq('第二幕', st.act.stage, 2);
ok('伊塔卡在队长地点生成', st.enemies.some((e) => e.key === 'tfaIchtaca' && e.location === '04069'));

st.inv.stats.int = 30;
st.enemies.forEach((e) => { if (e.key === 'tfaIchtaca') e.id = e.id; });
const ich = st.enemies.find((e) => e.key === 'tfaIchtaca');
r = E.act(st, { type: 'enemyAbility', enemy: ich.id }, st.inv.id, rng);
eq('谈判成功', r.ok, true);
eq('伊塔卡身上 1 线索', ich.clues, 1);
eq('带路分支标记', st.flags.tfaIchtacaLeading, true);

r = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('第二幕推进到第三幕', st.act.stage, 3);
eq('第三幕卡面 04048', st.act.cardId, '04048');
eq('搜索遗迹 3 线索', st.act.clues, 3);
eq('三处遗迹洗入探索牌库', st.explorationDeck.filter((x) => x.kind === 'location' && ['04053', '04074', '04075'].indexOf(x.id) >= 0).length, 3);

st.inv.location = '04053';
st.inv.clues = 3;
r = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('带路分支结局 R1', st.pendingResolution.choices[0], 'R1');

/* 击败分支：第三幕应为 04049、2 线索、R2。 */
st = newGame('oa_04043');
st.act.stage = 2;
st.flags.tfaIchtacaReady = true;
st.flags.tfaIchtacaFought = true;
r = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('击败分支第三幕卡面 04049', st.act.cardId, '04049');
eq('守备森严 2 线索', st.act.clues, 2);
st.inv.location = '04053';
st.inv.clues = 2;
r = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('击败分支结局 R2', st.pendingResolution.choices[0], 'R2');

/* 探索：蓝色地点不与营地相连，应先放一边，再放红色地点。 */
st = newGame('oa_04043');
st.explorationDeck = [{ kind: 'location', id: '04072' }, { kind: 'location', id: '04069' }];
r = E.act(st, { type: 'explore' }, st.inv.id, rng);
eq('探索成功', r.ok, true);
eq('蓝色地点被跳过，红色地点入场', st.inv.location, '04069');
eq('营地与荆棘之路相连', st.locations['04050'].links.indexOf('04069') >= 0, true);

/* 荆棘之路探索失败受伤。 */
st = newGame('oa_04043');
st.inv.location = '04069';
st.locations['04069'].inPlay = true;
st.explorationDeck = [{ kind: 'treachery', key: '04076' }];
const dmg0 = st.inv.damage;
r = E.act(st, { type: 'explore' }, st.inv.id, rng);
eq('探索抽到诡计', r.ok, true);
ok('荆棘之路探索失败受伤', st.inv.damage > dmg0);

/* ---------------- 04054 埃兹特里的末日 ---------------- */
st = newGame('oa_04054');
eq('埃兹特里的末日已注册', !!E.SCENARIOS.oa_04054, true);
eq('起点遗迹入口', st.inv.location, '04060');
eq('地点数量', Object.keys(st.locations).length, 7);
eq('首幕 3 线索', st.act.clues, 3);
eq('首议程 6 + 人数', st.agenda.max, 7);
eq('探索牌库 5 地点 + 5 诡计', st.explorationDeck.length, 10);

st.inv.clues = 3;
r = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('第一幕推进', r.ok, true);
eq('时间石室洗入探索牌库', st.explorationDeck.some((x) => x.kind === 'location' && x.id === '04068'), true);
eq('无粉笔时第一幕复仇 1', st.vengeance, 1);

st.flags.tfaChalk = true;
st.flags.tfaChalk = true;
st = newGame('oa_04054');
st.flags.tfaChalk = true;
st.inv.clues = 3;
r = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('有粉笔时不加复仇', st.vengeance, 0);

st.act.stage = 2;
st.act.enter = '04068';
st.locations['04068'].inPlay = true;
st.locations['04068'].revealed = true;
st.inv.location = '04068';
st.inv.clues = 2;
r = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('第二幕推进', r.ok, true);
eq('获得古代遗物', st.inv.relic, true);
eq('地点线性化', st.act.stage, 3);

/* 第三幕全员撤退：带遗物者撤退 -> R1。 */
st = newGame('oa_04054', ['detective', 'scholar']);
st.act.stage = 3;
st.players.forEach((p) => { p.location = '04060'; p.resigned = false; p.relic = false; });
st.players[0].relic = true;
r = E.act(st, { type: 'resign' }, st.players[0].id, rng);
st.inv = st.players[1];
st.players[1].actions = 3;
r = E.act(st, { type: 'resign' }, st.players[1].id, rng);
eq('全员撤退', st.players.every((p) => p.resigned), true);
eq('带遗物撤退结局 R1', st.pendingResolution.choices[0], 'R1');

/* 没带遗物 -> R3。 */
st = newGame('oa_04054', ['detective', 'scholar']);
st.act.stage = 3;
st.players.forEach((p) => { p.location = '04060'; p.resigned = false; p.relic = false; });
r = E.act(st, { type: 'resign' }, st.players[0].id, rng);
st.inv = st.players[1];
st.players[1].actions = 3;
r = E.act(st, { type: 'resign' }, st.players[1].id, rng);
eq('空手撤退结局 R3', st.pendingResolution.choices[0], 'R3');

/* 古代石厅轮末：线索翻毁灭。 */
st = newGame('oa_04054');
st.locations['04063'].inPlay = true;
st.locations['04063'].revealed = true;
st.locations['04063'].clues = 2;
E.SCENARIOS.oa_04054.hooks.roundEnd(st);
eq('古代石厅轮末线索翻毁灭', st.locations['04063'].clues, 1);

/* 华美石室：成功但未超过难度 2 点也要翻毁灭。 */
st = newGame('oa_04054');
st.locations['04064'].inPlay = true;
st.locations['04064'].revealed = true;
st.locations['04064'].clues = 1;
st.lastTest = { success: true, by: 1 };
E.SCENARIOS.oa_04054.hooks.investigate(st, { location: st.locations['04064'], success: true });
eq('华美石室未超 2 点翻毁灭', st.locations['04064'].doom, 1);

/* 议程 2：瓦卢西亚的预示者生成在毁灭最多的地点。 */
st = newGame('oa_04054');
st.locations['04063'].inPlay = true;
st.locations['04063'].revealed = true;
st.locations['04063'].doom = 3;
st.locations['04064'].inPlay = true;
st.locations['04064'].revealed = true;
st.locations['04064'].doom = 1;
st.agenda.stage = 2;
E.SCENARIOS.oa_04054.hooks.agendaAdvanced(st, { stage: 2, from: 1 });
const hb = st.enemies.find((e) => e.key === 'tfaHarbinger2');
ok('预示者生成', !!hb);
eq('预示者在毁灭最多的古代石厅', hb && hb.location, '04063');
eq('预示者不会重复生成', st.enemies.filter((e) => e.key === 'tfaHarbinger2').length, 1);

/* 议程 2 上限 12 + 人数。 */
st.agenda.stage = 2;
E.SCENARIOS.oa_04054.hooks.agendaAdvanced(st);
eq('第二议程上限 12 + 人数', st.agenda.max, 12 + st.players.length);

console.log('\n=== ' + pass + ' 通过 / ' + fail + ' 失败 ===');
if (fail) process.exit(1);
