/* The Forgotten Age 04277《幽嘶深渊》专项：深度、追击区、Yig's Fury、议程、遭遇与 R1/R2。 */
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
const rng = () => 0.1;
const newGame = (flags, ids) => E.createInitial([], rng, { scenario: 'oa_04277', investigators: ids || ['detective', 'scholar'], flags: flags || {} });
const SC = () => E.SCENARIOS.oa_04277;

let st = newGame({ tfaYigFury: 0 });
eq('04277 已注册', !!SC(), true);
eq('场景名', SC().name, '幽嘶深渊');
eq('官方顺序：04237 → 04277', E.SCENARIOS.oa_04237.next, 'oa_04277');
eq('本章顺序 8 / 下一章 04314', SC().order + ':' + SC().next, '8:oa_04314');
eq('10 张单面地点', Object.keys(SC().locations).length, 10);
eq('只有 1 张地点在场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).length, 1);
eq('从随机非台阶地点开始', st.players.every((p) => p.location !== '04286'), true);
eq('初始深度 1', st.flags.doyDepth, 1);
eq('首幕 04285 / 3 线索', st.act.cardId + ':' + st.act.clues, '04285:3');
eq('Yig 之怒 0：议程从 04278 开始', st.agenda.cardId, '04278');
eq('Yig 之怒 0：遭遇牌库 37 张（无深坑守卫）', st.encounter.deck.length, 37);
eq('探索牌库 5 张（台阶 + 4）', st.explorationDeck.length, 5);
eq('探索牌库包含台阶', st.explorationDeck.some((x) => x.id === '04286'), true);
eq('伊格不在场也不在追击区', (st.enemies || []).every((e) => e.cardId !== '04296'), true);

/* Yig's Fury 跳议程。 */
st = newGame({ tfaYigFury: 6 });
eq('6 点之怒：从议程 2 开始', st.agenda.cardId, '04279');
st = newGame({ tfaYigFury: 15 });
eq('15 点之怒：从议程 4 开始', st.agenda.cardId, '04281');
st = newGame({ tfaYigFury: 18 });
eq('18 点之怒：从议程 5 开始', st.agenda.cardId, '04282');
eq('议程 5 起：预示者进追击区', (st.pursuit || []).some((e) => e.cardId === '04062'), true);
st = newGame({ tfaYigFury: 21 });
eq('21 点之怒：从议程 6 开始', st.agenda.cardId, '04283');
eq('议程 6 起：伊格进追击区', (st.pursuit || []).some((e) => e.cardId === '04296'), true);
eq('21 点之怒：遭遇牌库 40 张', st.encounter.deck.length, 40);

/* 深坑守卫与伊格生成。 */
st = newGame({ tfaYigFury: 5 });
st.players.forEach((p) => { p.location = '04289'; });
const yig = E.helpers.spawnEnemy(st, 'doyYig', '04289');
eq('伊格生命 18（6 + 6/调查员，2 人）', yig.maxHealth, 18);
const otherSerpent = E.helpers.spawnEnemy(st, 'doyPitWarden', '04289');
eq('伊格所在地点有就绪蛇族时不能受伤', SC().damageZeroed(st, st.inv, yig), true);
otherSerpent.exhausted = true;
eq('蛇族横置后伊格可受伤', SC().damageZeroed(st, st.inv, yig), false);
eq('伊格所在地点蛇族获得警戒/反击', otherSerpent.alert && otherSerpent.retaliate, true);

/* 深坑守卫生成：无伊格进追击区，有伊格随之生成。 */
st = newGame({ tfaYigFury: 5 });
st.enemies = [];
E.helpers.runEncounterEffect('doyPitWardenSpawn', st, { id: '04297' }, rng, st.inv);
eq('无伊格：深坑守卫进追击区', (st.pursuit || []).some((e) => e.cardId === '04297'), true);
st.pursuit = [];
E.helpers.spawnEnemy(st, 'doyYig', '04289');
E.helpers.runEncounterEffect('doyPitWardenSpawn', st, { id: '04297' }, rng, st.inv);
eq('有伊格：深坑守卫生成在伊格地点', st.enemies.some((e) => e.cardId === '04297' && e.location === '04289'), true);

/* 深渊吞噬者：随机放一张地点并生成。 */
st = newGame({ tfaYigFury: 0 });
st.enemies = [];
const before = st.locations;
E.helpers.runEncounterEffect('doyEaterSpawn', st, { id: '04298' }, rng, st.inv);
const eater = st.enemies.find((e) => e.cardId === '04298');
eq('吞噬者生成', !!eater, true);
eq('吞噬者闪避 = 深度', eater.evade, 1);
eq('吞噬者所在地点被放进游戏', before[eater.location].inPlay, true);

/* 议程推进：追击区闪避最高的敌人回到本深度起点。 */
st = newGame({ tfaYigFury: 0 });
st.pursuit = [
  { name: '低闪避', cardId: 'x1', evade: 1, fight: 9, health: 5, traits: '蛇族', engaged: false },
  { name: '高闪避', cardId: 'x2', evade: 4, fight: 2, health: 5, traits: '蛇族', engaged: false }
];
E.helpers.advanceAgenda(st);
eq('议程推进到 04279', st.agenda.cardId, '04279');
const spawned = st.enemies.find((e) => e.cardId === 'x2');
eq('闪避最高的敌人被生成到起点', !!spawned && spawned.location === st.flags.doyStartLoc, true);

/* 深度推进：不在台阶者被击败，幸存者换起点并失去线索。 */
st = newGame({ tfaYigFury: 0 });
st.players.forEach((p) => { p.location = '04286'; p.clues = 2; });
st.act.stage = 1;
const oldStart = st.flags.doyStartLoc;
E.helpers.advanceAct(st);
eq('深度 2', st.flags.doyDepth, 2);
eq('幕翻回第一幕', st.act.cardId + ':' + st.act.stage, '04285:1');
eq('幸存者失去线索', st.players.every((p) => p.clues === 0), true);
eq('幸存者在新起点', st.players.every((p) => p.location === st.flags.doyStartLoc), true);
eq('探索牌库重建为 5 张', st.explorationDeck.length, 5);
eq('上深度地点只剩 1 张在场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).length, 1);

/* 深度 4 -> 5 进入 R2。 */
st = newGame({ tfaYigFury: 0 });
st.flags.doyDepth = 4;
st.players.forEach((p) => { p.location = '04286'; p.clues = 1; });
E.helpers.advanceAct(st);
eq('深度 5 弹出 R2', st.pendingResolution && st.pendingResolution.choices[0], 'R2');
E.act(st, { type: 'resolve', choice: 'R2' }, st.inv.id, rng);
eq('R2 记录 Nexus 接近', st.flags.tfaNexusNear, true);
eq('R2 额外经验 = 深度 5', st.xpAwardOverride, 5);
eq('R2 结束', st.phase, 'ended');

/* R1 按深度创伤。 */
st = newGame({ tfaYigFury: 0 });
st.flags.doyDepth = 2;
const hp0 = st.players.map((p) => p.maxHealth);
st.pendingResolution = { choices: ['R1'] };
E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng);
eq('R1 记录坠入深渊', st.flags.tfaFellIntoDepths, true);
eq('深度 2 每人 2 点肉体创伤', st.players.every((p) => p.trauma.physical === 2), true);
eq('深度 2 生命上限 -2', st.players.every((p, i) => p.maxHealth === hp0[i] - 2), true);

/* 瓦卢西亚之子与毒蛇之怒。 */
st = newGame({ tfaYigFury: 5 });
st.enemies = [];
E.helpers.runEncounterEffect('doyChildren', st, { id: '04299' }, rng, st.inv);
eq('瓦卢西亚之子叠 1 层', st.flags.doyChildren, 1);
const e1 = E.helpers.spawnEnemy(st, 'doyPitWarden', '04287');
const base = [e1.fight, e1.evade];
E.helpers.runEncounterEffect('doyChildren', st, { id: '04299' }, rng, st.inv);
eq('第二层后蛇族再 +1 战力/闪避', [e1.fight, e1.evade].join('/'), (base[0] + 1) + '/' + (base[1] + 1));
st.enemies = [];
st.pursuit = [{ name: '蛇', cardId: 'x3', fight: 5, evade: 1, health: 2, damage: 2, horror: 1, traits: '蛇族', engaged: false }];
st.players.forEach((p) => { p.location = '04287'; });
st.inv.stats.agi = 9;
st.chaos = ['0'];
E.helpers.runEncounterEffect('doySerpentsIre', st, { id: '04302' }, rng, st.inv);
eq('毒蛇之怒把追击蛇族拉进交战', st.enemies.some((e) => e.cardId === 'x3' && e.location === '04287'), true);

/* 地点进入与特殊效果。 */
st = newGame({ tfaYigFury: 0 });
st.locations['04290'].inPlay = true;
st.locations['04287'].inPlay = true;
st.locations['04287'].links = ['04290'];
st.locations['04290'].links = ['04287'];
st.inv.location = '04287';
E.act(st, { type: 'move', to: '04290' }, st.inv.id, rng);
eq('约斯洞窟按深度放线索：印刷 1 + 深度 1', st.locations['04290'].clues, 2);

/* 岔路：有地图时只能走地图探索，抽 2 个连接地点后二选一。 */
st = newGame({ tfaYigFury: 0 });
st.locations['04291'].inPlay = true;
st.locations['04291'].revealed = true;
st.locations['04291'].clues = 0;
st.players.forEach((p) => { p.location = '04291'; });
st.inv.supplies = { map: true };
eq('岔路有地图时封锁普通探索', typeof SC().hooks.exploreGate(st, st.inv, st.locations['04291']), 'string');
st.explorationDeck = [{ kind: 'location', id: '04288' }, { kind: 'location', id: '04294' }, { kind: 'treachery', id: '04300' }];
const fork = SC().locationAbilityFor(st, st.locations['04291']);
eq('岔路提供地图探索按钮', !!fork, true);
E.act(st, { type: 'locationAbility', index: 0 }, st.inv.id, rng);
eq('地图探索把 2 个连接地点置入游戏', st.locations['04288'].inPlay && st.locations['04294'].inPlay, true);
eq('地图探索弹出二选一', st.pendingChoice && st.pendingChoice.options.length, 2);
SC().hooks.choiceResolved(st, { id: 'doy_fork_choice', inv: st.inv.id, choice: '04294' });
eq('选择后移动到所选地点', st.inv.location, '04294');
st.inv.supplies = {};
eq('没有地图时普通探索可用', SC().hooks.exploreGate(st, st.inv, st.locations['04291']), null);

console.log(`\n04277 Depths: ${pass} passed / ${fail} failed`);
process.exit(fail ? 1 : 0);
