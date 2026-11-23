/* The Dream-Eaters 06247 / 06286 / 06333 专项。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra != null ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra != null ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-tde-cards.js',
 'arkham-official-tde-06247.js', 'arkham-official-tde-06286.js', 'arkham-official-tde-06333.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const rng = () => 0.1;
const game = (id) => E.createInitial([], rng, { scenario: id, investigators: ['detective', 'scholar'] });

console.log('\n06247 无归之地');
const s47 = E.SCENARIOS.oa_06247;
ok('已注册', !!s47, true);
eq('章节顺序', s47.order, 6);
eq('12 个地点', Object.keys(s47.locations).length, 12);
eq('3 个场景阶段', s47.act.length, 3);
eq('4 张官方幕卡', s47.actAll.length, 4);
eq('2 张议程', s47.agenda.length, 2);
eq('起点', s47.start, '06254');
eq('漆黑之海隐藏值 -2', s47.locations['06262'].shroud, -2);
ok('食尸鬼平原能力存在', !!s47.locationAbilities['06257'], true);
ok('漆黑之海深处能力存在', !!s47.locationAbilities['06265'], true);

let st = game('oa_06247');
eq('开局在辛之墓穴', st.players.map((p) => p.location).join(','), '06254,06254');
ok('地下世界四个地点开局入场', ['06254', '06255', '06256', '06257'].every((id) => s47.locations[id].inPlay), true);
ok('山谷地点尚未入场', s47.locations['06258'].inPlay === false, true);
eq('冒险参考卡伤害 0', st.flags.pnrDamage || 0, 0);
eq('官方 8 张遭遇入牌库', st.encounter.deck.length, 8);
ok('滑行巨噬蠕虫已入牌库', st.encounter.deck.some((c) => c.key === '06271'), true);
ok('巨噬蠕虫隧道已入牌库', st.encounter.deck.some((c) => c.key === '06272'), true);
ok('沥青蜘蛛已入牌库', st.encounter.deck.some((c) => c.key === '06273'), true);
ok('虚假觉醒带 1 毁灭', st.storyAssets.some((a) => a.cardId === '06275' && a.doom === 1), true);

st.players.forEach((p) => { p.location = '06257'; p.clues = 3; });
const pay47 = s47.locationAbilities['06257'].use(st, st.players[0], st.locations['06257']);
ok('食尸鬼谈判成功', !!pay47 && pay47.ok !== false, true);
eq('共同花费 3 线索（非每人）', st.players.reduce((n, p) => n + p.clues, 0), 3);
ok('找到山谷道路标记', st.flags.pnrPathFound === true, true);
eq('谈判直接推进第二幕', st.act.stage, 2);
ok('4 个山谷地点入场', ['06258', '06259', '06260', '06261'].every((id) => st.locations[id].inPlay), true);
ok('4 个深海地点仍放在一边', ['06262', '06263', '06264', '06265'].every((id) => !st.locations[id].inPlay), true);

st.players.forEach((p) => { p.location = '06261'; p.clues = 3; });
s47.locationAbilities['06261'].use(st, st.players[0], st.locations['06261']);
eq('第二幕后第三幕', st.act.stage, 3);
ok('4 个深海地点入场', ['06262', '06263', '06264', '06265'].every((id) => st.locations[id].inPlay), true);

st.players.forEach((p) => { p.location = '06265'; p.clues = 3; });
s47.locationAbilities['06265'].use(st, st.players[0], st.locations['06265']);
ok('找到根源进入 R1', st.pendingResolution && st.pendingResolution.choices[0] === 'R1', true);

st = game('oa_06247');
st.agenda.stage = 2;
st.flags.pnrDamage = 4;
s47.hooks.agendaAdvanced(st, {});
eq('第五个伤害标记', st.flags.pnrDamage, 5);
ok('伤害达到 5 进入 R2', st.pendingResolution && st.pendingResolution.choices[0] === 'R2', true);

console.log('\n06286 神居之所');
const s86 = E.SCENARIOS.oa_06286;
ok('已注册', !!s86, true);
eq('章节顺序', s86.order, 7);
eq('11 个地点', Object.keys(s86.locations).length, 11);
eq('5 幕', s86.act.length, 5);
eq('3 张议程', s86.agenda.length, 3);
eq('起点', s86.start, '06295');
ok('六座高塔行动存在', ['06300', '06301', '06302', '06303', '06304', '06305'].every((id) => !!s86.locationAbilities[id]), true);
ok('真形敌人已注册', !!E.ENEMIES.tdeNyarTrue, true);

st = game('oa_06286');
eq('开局在冷原', st.players.map((p) => p.location).join(','), '06295,06295');
eq('每人 2 张隐私卡', st.players.map((p) => (p.privateCards || []).length).join(','), '2,2');
ok('隐修院尚未入场', s86.locations['06297'].inPlay === false, true);
eq('缟玛瑙门初始线索 4', st.locations['06298'].clues, 4);

st.players.forEach((p) => { p.clues = 2; });
E.helpers.advanceAct(st);
eq('第一幕后第二幕', st.act.stage, 2);
ok('隐修院入场', st.locations['06297'].inPlay, true);
ok('高阶祭司生成', st.enemies.some((e) => e.cardId === '06311'), true);

st.players.forEach((p) => { p.location = '06297'; p.clues = 1; });
s86.locationAbilities['06297'].use(st, st.players[0], st.locations['06297']);
ok('靠近祭司记录', st.flags.tdePriestApproached === true, true);
const priest = st.enemies.find((e) => e.cardId === '06311');
E.helpers.damageEnemy(st, priest, 99);
eq('击败祭司后第三幕', st.act.stage, 3);
ok('缟玛瑙门入场', st.locations['06298'].inPlay, true);

st.players.forEach((p) => { p.location = '06298'; p.clues = 0; });
st.locations['06298'].clues = 0;
E.helpers.advanceAct(st);
eq('第三幕后第四幕', st.act.stage, 4);
ok('大礼堂入场', st.locations['06299'].inPlay, true);
ok('六座高塔入场', ['06300', '06301', '06302', '06303', '06304', '06305'].every((id) => st.locations[id].inPlay), true);

st.players[0].privateCards.push({ id: '06306', name: '奈亚拉托提普', health: 5, damage: 1, horror: 1 });
const oldRun = E.helpers.runTestThen;
E.helpers.runTestThen = (state, stat, diff, rng, opts, cb) => { cb(true); return { ok: true }; };
for (let i = 0; i < 3; i++) s86.locationAbilities['06300'].use(st, st.players[0], st.locations['06300']);
E.helpers.runTestThen = oldRun;
eq('3 张奈亚拉托提普进入胜利区', st.flags.tdeNyarVictory, 3);
eq('第四幕后第五幕', st.act.stage, 5);
ok('真形生成', st.enemies.some((e) => e.key === 'tdeNyarTrue'), true);
const trueForm = st.enemies.find((e) => e.key === 'tdeNyarTrue');
E.helpers.damageEnemy(st, trueForm, 999);
ok('击败真形进入 R2', st.pendingResolution && st.pendingResolution.choices[0] === 'R2', true);

st = game('oa_06286');
st.flags.tdeNoTrueForm = true;
st.act.stage = 4;
E.helpers.advanceAct(st);
ok('无黑猫/银钥匙进入 R1', st.pendingResolution && st.pendingResolution.choices[0] === 'R1', true);

console.log('\n06333 编织宇宙');
const s33 = E.SCENARIOS.oa_06333;
ok('已注册', !!s33, true);
eq('章节顺序', s33.order, 8);
eq('6 个地点', Object.keys(s33.locations).length, 6);
eq('3 幕', s33.act.length, 3);
eq('3 张议程', s33.agenda.length, 3);
eq('起点', s33.start, '06340');
eq('起点连接上方与下方', s33.locations['06340'].links.join(','), '06341,06345');
eq('对面移动行动存在', !!s33.locationAbilities['06344'], true);

st = game('oa_06333');
eq('开局在巨网', st.players.map((p) => p.location).join(','), '06340,06340');
eq('2 人议程阈值 11', st.agenda.max, 11);
eq('4 张遭遇', st.encounter.deck.length, 4);

st.players.forEach((p) => { p.location = '06342'; p.clues = 3; });
E.helpers.advanceAct(st);
eq('第一幕后第二幕', st.act.stage, 2);
eq('4 条蛛腿生成', st.enemies.filter((e) => /^0634[7-9]$|^06350$/.test(e.key)).length, 4);
ok('四条蛛腿分布在四个巨网', new Set(st.enemies.filter((e) => /^0634[7-9]$|^06350$/.test(e.key)).map((e) => e.location)).size === 4, true);

for (const e of st.enemies.filter((x) => /^0634[7-9]$|^06350$/.test(x.key))) E.helpers.damageEnemy(st, e, 10);
eq('击败四腿后第三幕', st.act.stage, 3);
ok('蛛腿胜利标记', st.flags.tdeLegsFour === true, true);
const boss = st.enemies.find((e) => e.key === '06346');
ok('阿特拉克·纳克亚生成', !!boss, true);
E.helpers.damageEnemy(st, boss, 999);
ok('击败 Boss 进入 R1', st.pendingResolution && st.pendingResolution.choices[0] === 'R1', true);

st = game('oa_06333');
st.agenda.stage = 2;
st.agenda.doom = 0;
s33.hooks.agendaAdvanced(st, {});
eq('第二议程阈值 13', st.agenda.max, 13);
st.agenda.stage = 3;
s33.hooks.agendaAdvanced(st, {});
eq('第三议程阈值 15', st.agenda.max, 15);

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
