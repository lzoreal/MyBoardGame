/* 53053《重返天机之城》/53054–53058：1:1 边界专项 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra != null ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra != null ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js',
 'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
 'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
 'arkham-official-tde-06168.js', 'arkham-official-tde-06206.js', 'arkham-official-tde-06247.js',
 'arkham-official-tde-06286.js', 'arkham-official-tde-06333.js', 'arkham-official-fidelity.js',
 'arkham-official-variants.js', 'arkham-official-return-to.js', 'arkham-official-return-to-locations.js',
 'arkham-official-return-to-locations-extra.js'].forEach((f) => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const SC = () => E.SCENARIOS.oa_53053;
const rng = () => 0.1;
function game() { return E.createInitial([], rng, { scenario: 'oa_53053', investigators: ['detective', 'scholar'] }); }
function choose(st, choice) { return E.act(st, { type: 'choose', choice: choice }, st.pendingChoice.inv, rng); }
function node(st, cardId) {
  return Object.keys(st.locations).map((id) => st.locations[id]).filter((l) => String(l.cardId) === String(cardId))[0];
}
function useAbility(st, inv, slot) { return E.act(st, { type: 'locationAbility', slot: slot || 0 }, inv.id, rng); }
function mark(st, key) {
  const flags = { cityFoundProcess: 'cityFoundProcess', cityDissectedOrgan: 'cityDissectedOrgan',
    cityInterviewedSubject: 'cityInterviewedSubject', cityRealizedYear: 'cityRealizedYear',
    cityActivatedDevice: 'cityActivatedDevice', cityCustodianControlled: 'cityCustodianControlled' };
  st.flags[flags[key]] = true;
  SC()._cityUpdateYithianEnemies(st);
}

console.log('53053 重返天机之城');
let st = game();
eq('继承基础 04237', SC().returnToOf, 'oa_04237');
eq('Act 2a 替换为 53054', st.act.cardId, '04241');
eq('Act 2 卡为 53054', SC().act[1].cardId, '53054');
eq('Act 2 名称', SC().act[1].name, '无限制进入');
eq('Act 2 目标 8 项', /阅读关于地球的知识/.test(SC().act[1].text) && /熟悉的标本/.test(SC().act[1].text), true);
eq('开局 7 个地点在场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).length, 7);
eq('南侧走廊设置时在场', node(st, '53055').inPlay, true);
eq('南侧走廊线索 1', node(st, '53055').clues, 1);
eq('独眼穹库放在一边', node(st, '53056').inPlay, false);
eq('异星温室放在一边', node(st, '53057').inPlay, false);
eq('东侧走廊仍名纳克特廊道', !!(node(st, '04248') && node(st, '04248').name), true);
eq('东侧走廊独立', node(st, '04248') && node(st, '04248').cardId, '04248');
const id55 = node(st, '53055').id, id48 = node(st, '04248').id, id49 = node(st, '04249').id, id50 = node(st, '04250').id;
eq('南侧与东西走廊连接', [id48, id49].every((id) => node(st, '53055').links.indexOf(id) >= 0), true);
eq('南侧不与北侧连接', node(st, '53055').links.indexOf(id50), -1);
eq('东/西走廊回连南侧', [id48, id49].every((id) => st.locations[id].links.indexOf(id55) >= 0), true);
eq('遭遇牌库含 2 张囚禁对象', st.encounter.deck.filter((c) => c.key === 'oa_e_53053_53058').length, 2);
ok('囚禁对象已注册', !!E.ENEMIES['oa_e_53053_53058']);
eq('8 任务初始 0', SC()._cityTaskCount(st), 0);

/* 第一幕后两个场外地点入场。 */
choose(st, 'cooperate');
H.advanceAct(st);
eq('第一幕后进入 Act 2', st.act.cardId, '53054');
eq('独眼穹库入场', node(st, '53056').inPlay, true);
eq('异星温室入场', node(st, '53057').inPlay, true);
eq('独眼穹库胜利 1', node(st, '53056').victory, 1);
eq('异星温室无胜利分', !!node(st, '53057').victory, false);

/* 南侧走廊弃牌移动。 */
let inv = st.players[0];
inv.location = node(st, '53055').id;
inv.hand = ['insight', 'insight'];
inv.actions = 3;
inv.cityHallsMovedThisTurn = false;
let r = useAbility(st, inv);
ok('南侧走廊移动弹出选择', r.ok && st.pendingChoice && st.pendingChoice.id === 'city_halls_move');
SC().hooks.choiceResolved(st, { id: 'city_halls_move', inv: inv.id, choice: id50 + '|0' });
eq('移动到北侧走廊', inv.location, id50);
eq('弃掉 1 张手牌', inv.hand.length, 1);
inv.actions = 3;
inv.cityHallsMovedThisTurn = true;
r = useAbility(st, inv);
eq('每回合仅一次', r.ok, false);

/* 独眼穹库：弃光手牌并阅读地球。 */
st = game();
choose(st, 'cooperate');
H.advanceAct(st);
inv = st.players[0];
inv.location = node(st, '53056').id;
inv.hand = ['insight', 'insight'];
inv.actions = 3;
r = useAbility(st, inv, 0);
eq('弃掉所有非弱点手牌', inv.hand.length, 0);
eq('空手记录阅读地球', st.flags.cityReadAboutEarth, true);
eq('行动成功', r.ok, true);
eq('任务计数 1', SC()._cityTaskCount(st), 1);

/* 弃牌时保留弱点。 */
st = game();
choose(st, 'cooperate');
H.advanceAct(st);
inv = st.players[0];
inv.location = node(st, '53056').id;
inv.hand = ['insight', '10135'];
inv.actions = 3;
useAbility(st, inv, 0);
eq('弱点留在手中', inv.hand.join(','), '10135');
eq('有弱点时不记录阅读地球', !!st.flags.cityReadAboutEarth, false);

/* 独眼穹库：补手牌到 5。 */
st = game();
choose(st, 'cooperate');
H.advanceAct(st);
inv = st.players[0];
inv.location = node(st, '53056').id;
inv.hand = ['insight', 'insight', 'insight'];
inv.deck = ['insight', 'insight', 'insight', 'insight'];
inv.actions = 3;
r = useAbility(st, inv, 1);
eq('补手牌至 5 张', inv.hand.length, 5);
eq('补手牌消耗 2 行动', inv.actions, 1);
ok('补手牌成功', r.ok);

/* 异星温室：三段检定与手牌上限。 */
st = game();
choose(st, 'cooperate');
H.advanceAct(st);
inv = st.players[0];
inv.location = node(st, '53057').id;
inv.stats.will = 5; inv.stats.agi = 5; inv.stats.int = 5;
st.chaos = ['+1', '0', '0', '0'];
inv.actions = 3;
eq('异星温室内手牌上限 6', SC()._cityHandCap(st, inv), 6);
r = useAbility(st, inv, 0);
eq('三段检定全部成功', st.flags.citySawFamiliarSpecimen, true);
ok('标本行动成功', r.ok);
st = game();
choose(st, 'cooperate');
H.advanceAct(st);
inv = st.players[0];
inv.location = node(st, '53057').id;
inv.stats.will = 5; inv.stats.agi = 5; inv.stats.int = 5;
st.chaos = ['auto_fail', '0', '0', '0'];
inv.actions = 3;
useAbility(st, inv, 0);
eq('首段失败不记录标本', !!st.flags.citySawFamiliarSpecimen, false);

/* 囚禁对象：数值、生成点、条件失去隐蔽。 */
st = game();
inv = st.players[0];
choose(st, 'cooperate');
H.advanceAct(st);
const captive = H.spawnEnemy(st, 'oa_e_53053_53058', node(st, '53057').id);
eq('囚禁对象生成点写在卡上', E.ENEMIES['oa_e_53053_53058'].spawnAt, node(st, '53057').id);
eq('囚禁对象战斗 2', captive.fight, 2);
eq('囚禁对象闪避 4', captive.evade, 4);
eq('囚禁对象生命 5', captive.health, 5);
eq('囚禁对象恐惧 2', captive.horror, 2);
eq('囚禁对象生成于异星温室', captive.location, node(st, '53057').id);
eq('开局隐蔽', captive.aloof, true);
eq('开局反击', captive.retaliate, true);
st.flags.cityReadAboutEarth = true;
SC()._cityUpdateYithianEnemies(st);
eq('阅读地球后失去隐蔽', captive.aloof, false);
eq('阅读地球后获得猎手', captive.hunter, true);
st.flags.cityReadAboutEarth = false;
st.flags.citySawFamiliarSpecimen = true;
captive.aloof = true; captive.hunter = false;
SC()._cityUpdateYithianEnemies(st);
eq('看到标本后失去隐蔽', captive.aloof, false);
eq('看到标本后获得猎手', captive.hunter, true);

/* 八项任务与第三幕推进。 */
st = game();
choose(st, 'cooperate');
H.advanceAct(st);
['cityFoundProcess', 'cityDissectedOrgan', 'cityInterviewedSubject', 'cityRealizedYear',
 'cityActivatedDevice', 'cityCustodianControlled', 'cityReadAboutEarth', 'citySawFamiliarSpecimen'].forEach((k) => { st.flags[k] = true; });
eq('八项任务全部计数', SC()._cityTaskCount(st), 8);
st.flags.citySawFamiliarSpecimen = false;
eq('七项仍计数', SC()._cityTaskCount(st), 7);

st = game();
choose(st, 'cooperate');
H.advanceAct(st);
st.flags.cityFoundProcess = true;
st.flags.cityRealizedYear = true;
inv = st.players[0];
inv.location = node(st, '53056').id;
inv.hand = [];
inv.actions = 3;
useAbility(st, inv, 0);
eq('第三项任务完成进入第三幕', st.act.cardId, '04243');
eq('第三幕仍为 04243', st.act.stage, 3);

console.log('\n53053/53058: pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);
