/* The Dream-Eaters 06119 寻觅卡达斯 专项。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra != null ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra != null ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const rng = () => 0.1;
const newGame = (ids, flags) => E.createInitial([], rng, { scenario: 'oa_06119', investigators: ids || ['detective', 'scholar'], flags: flags || {} });
const SC = E.SCENARIOS.oa_06119;

function reveal(st, id, inv) {
  const l = st.locations[id];
  l.revealed = true;
  SC.hooks.enterLocation(st, { location: l, inv: inv || st.players[0], wasRevealed: false });
}
function setAll(st, id) {
  st.players.forEach((p) => { p.location = id; });
}

console.log('\n06119 寻觅卡达斯');
ok('已注册', !!SC, true);
eq('章节顺序', SC.order, 3);
eq('17 个地点', Object.keys(SC.locations).length, 17);
eq('起点', SC.start, '06127');
eq('5 幕', SC.act.length, 5);
eq('2 张议程', SC.agenda.length, 2);
eq('议程终点 9 毁灭', SC.agenda[1].doom, 9);
eq('乌撒线索', SC.locations['06127'].clues, 1);
eq('斯凯河线索', SC.locations['06128'].clues, 0);
eq('狄拉斯隐藏值', SC.locations['06129'].shroud, 3);

let st = newGame();
eq('开局在乌撒', st.players.map((p) => p.location).join(','), '06127,06127');
ok('斯凯河入场', st.locations['06128'].inPlay, true);
ok('狄拉斯入场', st.locations['06129'].inPlay, true);
ok('卡达瑟隆放在一边', !st.locations['06130'].inPlay, true);
eq('开局一群乌尼斯', st.enemies.filter((e) => e.cardId === '06151').length, 1);
ok('维吉尔·格雷给队长', !!st.storyAssets.find((a) => a.key === 's06144' && a.controller === st.inv.id), true);
eq('初始神迹 0', st.flags.tdeSigns, 0);
ok('初始没有区域选择', !st.pendingChoice, true);
ok('遭遇牌库 12 张', st.encounter.deck.length >= 12, true);

// 抵达狄拉斯-利恩并翻面，获得第一个神迹。
setAll(st, '06129');
st.players[0].clues = 2;
reveal(st, '06129', st.players[0]);
eq('狄拉斯揭示 1 神迹', st.flags.tdeSigns, 1);

// 第一幕：回合结束时共同花费 2 线索，选择奥瑞巴岛。
SC.hooks.roundEnd(st);
eq('区域选择弹层', st.pendingChoice && st.pendingChoice.id, 'tde06119-sail');
eq('四个区域与留下选项', st.pendingChoice.options.length, 5);
const choose1 = E.act(st, { type: 'choose', choice: 'Oriab' }, st.players[0].id, rng);
ok('选择奥瑞巴成功', choose1.ok, choose1.msg || '');
eq('共同花费线索', st.players.reduce((n, p) => n + p.clues, 0), 0);
eq('第二幕', st.act.stage, 2);
eq('第二幕卡牌', st.act.cardId, '06123');
ok('奥瑞巴三地点入场', ['06136', '06137', '06138'].every((id) => st.locations[id].inPlay), true);
ok('斯凯地点离场', !st.locations['06127'].inPlay && !st.locations['06128'].inPlay, true);
eq('全员到巴哈那港', st.players.map((p) => p.location).join(','), '06136,06136');
eq('切换区域清空线索', st.players.reduce((n, p) => n + p.clues, 0), 0);
ok('奥瑞巴夜骑生成', st.enemies.filter((e) => e.cardId === '06152').length >= 2, true);
ok('黑暗夜魇生成在城市', st.enemies.some((e) => e.cardId === '06150'), true);

reveal(st, '06137', st.players[0]);
reveal(st, '06138', st.players[0]);
eq('奥瑞巴两神迹', st.flags.tdeSigns, 3);

// 前往米纳尔。
setAll(st, '06136');
SC.hooks.roundEnd(st);
eq('起航弹层', st.pendingChoice && st.pendingChoice.id, 'tde06119-sail');
eq('排除已到访区域与留下选项', st.pendingChoice.options.length, 4);
E.act(st, { type: 'choose', choice: 'Mnar' }, st.players[0].id, rng);
eq('第三幕', st.act.stage, 3);
eq('第三幕卡牌', st.act.cardId, '06124');
ok('米纳尔三地点入场', ['06130', '06131', '06132'].every((id) => st.locations[id].inPlay), true);
eq('卡达瑟隆翻面 1 神迹', st.flags.tdeSigns, 4);

// 未知道伊伯时，萨尔纳斯不能翻面。
reveal(st, '06131', st.players[0]);
eq('萨尔纳斯仍掩藏', st.locations['06131'].revealed, false);
eq('萨尔纳斯不给神迹', st.flags.tdeSigns, 4);
reveal(st, '06132', st.players[0]);
eq('知道伊伯发生的事情', st.flags.tdeKnowsWhatHappenedInIb, true);
reveal(st, '06131', st.players[0]);
eq('萨尔纳斯可翻面', st.locations['06131'].revealed, true);
eq('萨尔纳斯给神迹', st.flags.tdeSigns, 5);

// 前往禁闭之地。
setAll(st, '06130');
SC.hooks.roundEnd(st);
E.act(st, { type: 'choose', choice: 'ForbiddenLands' }, st.players[0].id, rng);
eq('第四幕', st.act.stage, 4);
eq('第四幕卡牌', st.act.cardId, '06125');
ok('禁闭之地三地点入场', ['06133', '06134', '06135'].every((id) => st.locations[id].inPlay), true);
ok('蝎狮与夜色怪群生成', st.enemies.some((e) => e.cardId === '06146') && st.enemies.some((e) => e.cardId === '06147'), true);
reveal(st, '06134', st.players[0]);
reveal(st, '06135', st.players[0]);
eq('禁闭之地后 7 神迹', st.flags.tdeSigns, 7);

// 第三连检定能力。
const seal = SC.locationAbilityFor(st, st.locations['06134'], st.players[0]);
ok('禁闭之地有三连检定', !!seal, true);
seal.use(st, st.players[0], st.locations['06134']);
eq('三连检定后翻面', st.locations['06134'].revealed, true);

// 前往永恒王国。
setAll(st, '06133');
SC.hooks.roundEnd(st);
E.act(st, { type: 'choose', choice: 'TimelessRealm' }, st.players[0].id, rng);
eq('第五幕', st.act.stage, 5);
eq('第五幕卡牌', st.act.cardId, '06126');
ok('永恒王国三地点入场', ['06139', '06140', '06141'].every((id) => st.locations[id].inPlay), true);
eq('千面祭司生成', st.enemies.filter((e) => e.cardId === '06149').length >= 2, true);
reveal(st, '06140', st.players[0]);
eq('塞拉尼安 8 神迹', st.flags.tdeSigns, 8);

// 哈祖斯-克列格 -> 神庙 -> 地图未见之城。
reveal(st, '06141', st.players[0]);
eq('哈祖斯不直接给神迹', st.flags.tdeSigns, 8);
eq('无以达愿之庙入场', st.locations['06142'].inPlay, true);
const blocked = newGame();
blocked.locations['06141'].inPlay = true;
blocked.locations['06142'].inPlay = true;
ok('未祈求帮助不能进入神庙', SC.moveAllowed(blocked, blocked.players[0], blocked.locations['06141'], blocked.locations['06142']) === false, true);
blocked.flags.tdeAskedKingForHelp = true;
ok('祈求帮助后可以进入神庙', SC.moveAllowed(blocked, blocked.players[0], blocked.locations['06141'], blocked.locations['06142']) === true, true);
reveal(st, '06142', st.players[0]);
eq('地图未见之城入场', st.locations['06143'].inPlay, true);
reveal(st, '06143', st.players[0]);
eq('地图未见之城给 2 神迹', st.flags.tdeSigns, 10);
eq('十神迹触发 R1', st.pendingResolution && st.pendingResolution.choices.join(','), 'R1');
const res1 = E.act(st, { type: 'resolve', choice: 'R1' }, st.players[0].id, rng);
ok('R1 结算成功', res1.ok, res1.msg || '');
eq('章节结束', st.phase, 'ended');
eq('R1 胜利', st.resolution.result, 'win');

// 十神迹前不能靠走完区域强行 R1 胜利（当前直接给 R1，作为撤退结局）。
let st2 = newGame(['detective', 'scholar', 'soldier']);
eq('3 人两组乌尼斯', st2.enemies.filter((e) => e.cardId === '06151').length, 2);

// 议程 1 -> 2：两张冷原海盗进遭遇牌库。
E.helpers.advanceAgenda(st2);
eq('议程推进到 2', st2.agenda.stage, 2);
eq('加入两张冷原海盗', st2.encounter.deck.filter((c) => c.key === 'corsair').length, 2);
st2.agenda.doom = 9;
st2.agenda.max = 9;
E.helpers.advanceAgenda(st2);
eq('议程终点生成 R2', st2.pendingResolution && st2.pendingResolution.choices.join(','), 'R2');
ok('幸存者被击败', st2.players.every((p) => p.defeated), true);
const res2 = E.act(st2, { type: 'resolve', choice: 'R2' }, st2.players[0].id, rng);
ok('R2 结算成功', res2.ok, res2.msg || '');
eq('R2 失败', st2.resolution.result, 'lose');

// 敌人特殊规则。
let st3 = newGame();
reveal(st3, '06129', st3.players[0]);
eq('狄拉斯神迹', st3.flags.tdeSigns, 1);
st3.flags.tdeSigns = 6;
const priest = E.helpers.spawnEnemy(st3, 'e06149', '06129');
eq('六神迹祭司生命 4', priest.health, 4);
eq('神迹祭司战力加成', SC.enemyFightBonus(st3, priest), 1);
eq('神迹祭司伤害加成', SC.enemyBonus(st3, priest, 'enemyDamageBonus'), 1);
const rider = E.helpers.spawnEnemy(st3, 'e06152', '06129');
SC.hooks.enemyEvaded(st3, { enemy: rider });
ok('夜骑被躲避后离场', !st3.enemies.some((e) => e.id === rider.id), true);

// 地图未见之城调查失败：生成千面祭司。
st3.locations['06143'].inPlay = true;
const beforePriests = st3.enemies.filter((e) => e.cardId === '06149').length;
SC.hooks.investigate(st3, { location: st3.locations['06143'], success: false, inv: st3.players[0] });
eq('调查失败生成千面祭司', st3.enemies.filter((e) => e.cardId === '06149').length, beforePriests + 1);

// 启航必须等到一轮结束，且第一幕需要港口 2 线索。
let st4 = newGame();
setAll(st4, '06129');
st4.players[0].clues = 1;
SC.hooks.roundEnd(st4);
ok('1 线索回合结束不弹出启航', !st4.pendingChoice, true);
st4.players[0].clues = 2;
st4.players[1].location = '06128';
SC.hooks.roundEnd(st4);
ok('有人不在港口不弹出启航', !st4.pendingChoice, true);
st4.players[1].location = '06129';
SC.hooks.roundEnd(st4);
eq('全员回港后弹出启航', st4.pendingChoice && st4.pendingChoice.id, 'tde06119-sail');
E.act(st4, { type: 'choose', choice: 'stay' }, st4.players[0].id, rng);
eq('选择留下不扣线索', st4.players.reduce((n, p) => n + p.clues, 0), 2);
eq('选择留下不切换区域', st4.act.stage, 1);

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
