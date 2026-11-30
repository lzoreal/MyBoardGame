/* 03274 黑星升起：a/c 双密谋各自阈值、推进清零与领先轨同步 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + ' = ' + extra); }
}
global.window = {};
['arkham.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-carcosa.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_03274;

function fresh(rngValue) {
  const st = E.createInitial([], () => (rngValue == null ? 0.1 : rngValue), { scenario: 'oa_03274', investigators: ['detective'] });
  S.hooks.setup(st, { rng: () => (rngValue == null ? 0.1 : rngValue) });
  st.flags.bsA = 0;
  st.flags.bsC = 0;
  st.flags.bsAStage = 1;
  st.flags.bsCStage = 1;
  st.flags.bsAReplaced = false;
  st.flags.bsCReplaced = false;
  st.agendaTracks.a.stage = 1;
  st.agendaTracks.c.stage = 1;
  st.agendaTracks.a.doom = 0;
  st.agendaTracks.c.doom = 0;
  st.agendaTracks.a.max = 5;
  st.agendaTracks.c.max = 5;
  return st;
}
function mythosDoom(st, side) {
  st.pendingChoice = null;
  S.hooks.mythosPhaseEnd(st);
  const p = st.pendingChoice;
  if (!p) return false;
  const r = E.act(st, { type: 'choose', choice: side }, p.inv, () => 0.1);
  return r && r.ok !== false;
}

const st = fresh();
ok('开局 a 轨仪式开始 0/5', st.agendaTracks.a.cardId === '03278' && st.agendaTracks.a.doom === 0
  && st.agendaTracks.a.max === 5, JSON.stringify(st.agendaTracks.a));
ok('开局 c 轨浪潮汹涌 0/5', st.agendaTracks.c.cardId === '03275' && st.agendaTracks.c.doom === 0
  && st.agendaTracks.c.max === 5, JSON.stringify(st.agendaTracks.c));
ok('a 轨为领先轨', st.agendaTracks.a.lead === true && st.agendaTracks.c.lead === false);
ok('开局没有幕牌', st.act.none === true && st.act.cardId === null, JSON.stringify(st.act));

const st0 = fresh();
st0.flags.bsA = 4;
st0.flags.bsC = 0;
S.placeDoom(st0, 'a', 1);
ok('普通放下第 5 个毁灭不立即推进', st0.flags.bsAStage === 1 && st0.agendaTracks.a.cardId === '03278',
  st0.flags.bsAStage + '/' + st0.agendaTracks.a.cardId);
S.checkAdvance(st0);
ok('显式检查阈值后推进到 2a', st0.flags.bsAStage === 2 && st0.agendaTracks.a.cardId === '03276a',
  st0.flags.bsAStage + '/' + st0.agendaTracks.a.cardId);

/* 1a 到阈值：+1 后推进到 2a，新议程从 0 开始。 */
st.flags.bsA = 4;
st.flags.bsC = 3;
S.hooks.mythosPhaseEnd(st);
const p1 = st.pendingChoice;
ok('神话阶段结束询问放哪条密谋', !!p1 && p1.id === 'bs-doom' && p1.options.length === 2);
E.act(st, { type: 'choose', choice: 'a' }, p1.inv, () => 0.1);
ok('a 轨推进到风暴肆虐 0/6', st.agendaTracks.a.cardId === '03276a' && st.agendaTracks.a.doom === 0
  && st.agendaTracks.a.max === 6 && st.agendaTracks.a.stage === 2, JSON.stringify(st.agendaTracks.a));
ok('c 轨保持浪潮汹涌 3/5', st.agendaTracks.c.cardId === '03275' && st.agendaTracks.c.doom === 3
  && st.agendaTracks.c.max === 5, JSON.stringify(st.agendaTracks.c));
ok('1a 在 5 毁灭推进时记 1 个疑惑', st.flags.bsDoubt === 1 && !st.flags.bsConviction,
  (st.flags.bsConviction || 0) + '/' + (st.flags.bsDoubt || 0));

/* 1a/1c 背面在低毁灭被提前推进时记确信；不是当前 1a 时不记。 */
const cd = fresh();
cd.flags.bsA = 2;
S.advanceTrack(cd, 'a');
ok('1a 在 2 毁灭推进时记 1 个确信', cd.flags.bsConviction === 1 && !cd.flags.bsDoubt,
  (cd.flags.bsConviction || 0) + '/' + (cd.flags.bsDoubt || 0));
const cdC = fresh();
cdC.flags.bsC = 3;
S.advanceTrack(cdC, 'c');
ok('1c 在 3 毁灭推进时记 1 个疑惑', cdC.flags.bsDoubt === 1 && !cdC.flags.bsConviction,
  (cdC.flags.bsConviction || 0) + '/' + (cdC.flags.bsDoubt || 0));
const cdOld = fresh();
cdOld.flags.bsAStage = 2;
cdOld.flags.bsA = 2;
S.advanceTrack(cdOld, 'a');
ok('1a 已不是当前 a 议程时不记确信/疑惑', !cdOld.flags.bsConviction && !cdOld.flags.bsDoubt,
  (cdOld.flags.bsConviction || 0) + '/' + (cdOld.flags.bsDoubt || 0));

/* 2a 到 6：推进到 3a，清零并触发背面生成野兽。 */
st.flags.bsA = 5;
st.flags.bsAStage = 2;
st.flags.bsC = 3;
st.flags.bsCStage = 1;
mythosDoom(st, 'a');
ok('a 轨推进到天空失陷 0/8', st.agendaTracks.a.cardId === '03280' && st.agendaTracks.a.doom === 0
  && st.agendaTracks.a.max === 8 && st.agendaTracks.a.stage === 3, JSON.stringify(st.agendaTracks.a));
ok('2a 背面在修道院塔楼生成毕宿五的野兽',
  (st.enemies || []).some((e) => e.key === 'bsBeast' && e.location === st.flags.bsVarAbbey),
  (st.enemies || []).map((e) => e.key + '@' + e.location).join(','));

/* c 轨独立推进：1c -> 2c。 */
st.flags.bsC = 7;
st.flags.bsCStage = 1;
mythosDoom(st, 'c');
ok('c 轨推进到悬空之物 0/6', st.agendaTracks.c.cardId === '03279b' && st.agendaTracks.c.doom === 0
  && st.agendaTracks.c.max === 6, JSON.stringify(st.agendaTracks.c));
st.flags.bsC = 5;
st.flags.bsCStage = 2;
mythosDoom(st, 'c');
ok('c 轨 2c 背面进入替换状态', st.flags.bsCStage === 2 && st.flags.bsC === 0
  && st.agendaTracks.c.cardId === '03282' && st.agendaTracks.c.replaced === true,
  JSON.stringify(st.agendaTracks.c));
ok('2c 背面把 c 牌库替换为第三幕 3c', st.flags.bsCReplaced === true && st.flags.bsActPath === '03282', st.flags.bsActPath);
ok('页面幕牌切到天开路现', st.act.cardId === '03282' && st.act.stage === 2
  && st.act.label === '第3幕 · 天开路现', st.act.cardId + '/' + st.act.stage + '/' + st.act.label);
ok('已替换的 c 轨不能再快速放毁灭', S.agendaFast(st, st.players[0], 'c').ok === false,
  S.agendaFast(st, st.players[0], 'c').msg);

/* 3a 到 8：R3。 */
st.flags.bsA = 7;
st.flags.bsAStage = 3;
mythosDoom(st, 'a');
ok('a 轨达到 8 触发 R3', !!st.pendingResolution && st.pendingResolution.choices[0] === 'R3',
  st.pendingResolution && st.pendingResolution.choices[0]);

/* 地点/敌人毁灭计入两条议程阈值，但只清零一次。 */
const st2 = fresh();
st2.flags.bsA = 3;
st2.flags.bsC = 3;
st2.locations['03283'].doom = 2;
S.hooks.mythosPhaseEnd(st2);
const p2 = st2.pendingChoice;
E.act(st2, { type: 'choose', choice: 'a' }, p2.inv, () => 0.1);
ok('两条议程都因地点毁灭达到阈值，先选 a', !!st2.pendingChoice && st2.pendingChoice.id === 'bs-advance-side',
  st2.pendingChoice && st2.pendingChoice.id);
E.act(st2, { type: 'choose', choice: 'a' }, st2.pendingChoice.inv, () => 0.1);
ok('地点毁灭计入 a 轨阈值', st2.agendaTracks.a.stage === 2, JSON.stringify(st2.agendaTracks.a));
ok('推进后清空地点毁灭', (st2.locations['03283'].doom || 0) === 0, st2.locations['03283'].doom);

/* Flood 牌库：2a 背面替换 a 牌库为 Act 3a，2c 背面移出 Act 3c。 */
const fl = fresh(0.9);
ok('Flood 牌库版本', fl.flags.bsVarPile === 'flood', fl.flags.bsVarPile);
fl.flags.bsA = 4;
mythosDoom(fl, 'a');
ok('Flood 1a 推进到风暴肆虐 2a', fl.agendaTracks.a.cardId === '03276b' && fl.agendaTracks.a.stage === 2,
  JSON.stringify(fl.agendaTracks.a));
fl.flags.bsA = 5;
fl.flags.bsAStage = 2;
mythosDoom(fl, 'a');
ok('Flood 2a 把 a 牌库替换为 Act 3a', fl.flags.bsAReplaced === true && fl.flags.bsActPath === '03281'
  && fl.agendaTracks.a.replaced === true, JSON.stringify(fl.agendaTracks.a));
ok('页面幕牌切到浪破路现', fl.act.cardId === '03281' && fl.act.stage === 1
  && fl.act.label === '第3幕 · 浪破路现', fl.act.cardId + '/' + fl.act.stage + '/' + fl.act.label);
ok('已替换的 a 轨不能再快速放毁灭', S.agendaFast(fl, fl.players[0], 'a').ok === false
  && /替换/.test(S.agendaFast(fl, fl.players[0], 'a').msg), S.agendaFast(fl, fl.players[0], 'a').msg);
const aDoomBefore = fl.flags.bsA;
S.placeDoom(fl, 'a', 1);
ok('已替换的 a 轨直接放毁灭也被拒绝', fl.flags.bsA === aDoomBefore, fl.flags.bsA);
for (let i = 0; i < 5; i++) mythosDoom(fl, 'c');
fl.flags.bsC = 5;
fl.flags.bsCStage = 2;
mythosDoom(fl, 'c');
ok('Flood c 轨进入悬空之物并移出 Act 3c', fl.flags.bsCReplaced !== true
  && fl.flags.bsAct3cRemoved === true, fl.flags.bsActPath + '/' + fl.flags.bsAct3cRemoved);
for (let i = 0; i < 6; i++) mythosDoom(fl, 'c');
for (let i = 0; i < 8; i++) mythosDoom(fl, 'c');
ok('Flood 另一轨到 8 触发 R3', !!fl.pendingResolution && fl.pendingResolution.choices[0] === 'R3',
  fl.pendingResolution && fl.pendingResolution.choices[0]);

/* 幕目标在调查最后线索后自动检查。 */
const act = fresh(0.9);
act.flags.bsActPath = '03281';
const chapel = act.flags.bsVarChapel || '03296';
act.locations[chapel].inPlay = true;
act.locations[chapel].revealed = true;
act.locations[chapel].clues = 0;
act.players.forEach((p) => { p.location = chapel; });
S.hooks.investigate(act, { location: act.locations[chapel], inv: act.players[0], success: true });
ok('礼拜堂最后线索后自动进入 R1', !!act.pendingResolution && act.pendingResolution.choices[0] === 'R1',
  act.pendingResolution && act.pendingResolution.choices[0]);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
