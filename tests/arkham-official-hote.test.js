/* The Forgotten Age 04205《久远腹地》Part 1：探索牌库、支柱、翼蛇、六套遭遇组。 */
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
const newGame = (flags, ids) => E.createInitial([], rng, { scenario: 'oa_04205', investigators: ids || ['detective'], flags: flags || {} });
const choose = (st, choice) => E.act(st, { type: 'choose', choice: choice }, st.inv.id, rng);
const locAb = (st) => E.act(st, { type: 'locationAbility' }, st.inv.id, rng);

let st = newGame({ bbPaths: 2 });
eq('04205 已注册', !!E.SCENARIOS.oa_04205, true);
eq('场景名', E.SCENARIOS.oa_04205.name, '久远腹地（上）');
eq('10 张地点', Object.keys(E.SCENARIOS.oa_04205.locations).length, 10);
eq('起点昆扬之口', st.inv.location, '04206');
eq('开局只有昆扬之口在场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 1);
eq('开局支柱 2', st.locations['04206'].pillars, 2);
eq('首幕 04209 / 1 人 2 线索', st.act.cardId + ':' + st.act.clues, '04209:2');
eq('首议程 04207 / 毁灭 5', st.agenda.cardId + ':' + st.agenda.max, '04207:5');
eq('翼蛇隐藏生命值', E.SCENARIOS.oa_04205.enemies.hoteWinged.hideHealth, true);
eq('探索牌库 11 张', st.explorationDeck.length, 11);
eq('遭遇牌库 27 张', st.encounter.deck.length, 27);
eq('混乱袋 16 枚', st.chaos.length, 16);
eq('随机遗迹为尖牙神庙', st.locations['04074'].inPlay, false);
eq('未选遗迹不入场', st.locations['04075'].inPlay, false);

/* 已知六条路径直接 R1。 */
st = newGame({ bbPaths: 6 });
eq('六条路径跳过 Part 1', st.pendingResolution && st.pendingResolution.choices[0], 'R1');

/* 地图连接：昆扬之口连所有探索地点，双符号地点按交集相连。 */
st = newGame();
eq('昆扬之口底部符号 7 个', st.locations['04206'].connectionSymbols.length, 7);
st.explorationDeck = st.explorationDeck.filter((x) => x.id !== '04217');
st.explorationDeck.unshift({ kind: 'location', id: '04217' });
st.inv.actions = 3;
let r = E.act(st, { type: 'explore' }, st.inv.id, rng);
eq('从昆扬之口探索到树林', r.ok, true);
eq('树林入场', st.locations['04217'].inPlay, true);
eq('树林与昆扬之口相连', st.locations['04217'].links.indexOf('04206') >= 0, true);
eq('昆扬之口回连树林', st.locations['04206'].links.indexOf('04217') >= 0, true);

/* 广阔通道额外行动。 */
st = newGame();
st.locations['04222'].inPlay = true; st.locations['04222'].revealed = true;
st.locations['04206'].links.push('04222'); st.locations['04222'].links.push('04206');
st.inv.location = '04222'; st.inv.actions = 3;
st.locations['04222'].clues = 0;
st.explorationDeck.unshift({ kind: 'location', id: '04223' });
r = E.act(st, { type: 'explore' }, st.inv.id, rng);
eq('无望远镜额外花 1 行动', st.inv.actions, 1);
eq('探索仍成功', st.inv.location, '04223');
st.tfaSupplies.binoculars = true;
st.inv.location = '04222'; st.inv.actions = 3;
st.locations['04222'].clues = 0;
st.locations['04223'].inPlay = false; st.locations['04223'].revealed = false;
st.explorationDeck.unshift({ kind: 'location', id: '04223' });
r = E.act(st, { type: 'explore' }, st.inv.id, rng);
eq('有望远镜只花 1 行动', st.inv.actions, 2);

/* 第一幕推进：翼蛇在昆扬之口生成。 */
st = newGame();
st.inv.clues = 2; st.inv.actions = 3;
r = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('第一幕推进', r.ok, true);
eq('进入第二幕 04210', st.act.cardId, '04210');
eq('第二幕无线索阈值', st.act.clues, 0);
eq('翼蛇生成', st.enemies.length, 1);
eq('翼蛇在昆扬之口', st.enemies[0].location, '04206');
eq('翼蛇不可击败', st.enemies[0].cannotDefeat, true);
eq('翼蛇庞大且不能趁乱攻击', st.enemies[0].massive && st.enemies[0].noAoO, true);
eq('场景 2 进度 0/6', E.SCENARIOS.oa_04205.actProgress(st).text, '支柱 0 / 6');

/* 第二幕：组队线索放支柱；6 个进 R1。 */
st = newGame();
st.act.stage = 2; st.act.cardId = '04210'; st.act.clues = 0;
for (let i = 0; i < 6; i++) {
  st.inv.clues = 1; st.inv.actions = 3;
  r = locAb(st);
  eq('放置第 ' + (i + 1) + ' 个支柱', st.locations['04206'].pillars, i + 1);
}
eq('6 个支柱后进入 R1', st.pendingResolution && st.pendingResolution.choices[0], 'R1');
eq('场景 2 进度 6/6', E.SCENARIOS.oa_04205.actProgress(st).text, '支柱 6 / 6');
r = E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng);
eq('R1 结算', st.phase, 'ended');
eq('R1 胜利', st.resolution.result, 'win');

/* R1 战役记录：胜利区里带复仇的卡记入“丛林在注视”，经验按胜利区。 */
st = newGame();
st.victoryDisplay = [{ id: '04220', name: '蛇怪', vengeance: 2, victory: 0 }];
st.victoryXp = 1;
st.locations['04217'].inPlay = true; st.locations['04217'].revealed = true;
st.pendingResolution = { choices: ['R1'], texts: { R1: '' } };
r = E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng);
eq('R1 记录丛林在注视', st.flags.tfaJungleWatchesNames, '蛇怪');
eq('R1 不记伊格之怒', st.flags.tfaYigFury == null, true);
eq('R1 经验按胜利区', st.xpAward, 2);
eq('R1 蛇怪复仇 2', E.SCENARIOS.oa_04205.enemies.hoteBasilisk.vengeance, 2);

/* 两人在昆扬之口各出 1 线索。 */
st = newGame(null, ['detective', 'scholar']);
st.act.stage = 2; st.act.cardId = '04210';
st.players.forEach((p) => { p.location = '04206'; p.clues = 1; p.actions = 3; });
r = locAb(st);
eq('双人组队解开拼图', st.locations['04206'].pillars, 1);
eq('两人各花 1 线索', st.players[0].clues + st.players[1].clues, 0);

/* 议程 1 背面：队长选瞭望员，无望远镜抽到敌人。 */
st = newGame(null, ['detective', 'scholar']);
st.agenda.doom = 4; st.encounter.discard = [];
st.encounter.deck = [{ id: '04219', key: 'hoteApex' }];
E.helpers.addDoom(st, 1);
eq('议程 1 推进到 2', st.agenda.stage, 2);
eq('要求选择瞭望员', st.pendingChoice && st.pendingChoice.id, 'hote_lookout');
eq('两名候选', st.pendingChoice.options.length, 2);
r = choose(st, st.pendingChoice.options[0].key);
eq('瞭望员选择完成', st.pendingChoice, null);
eq('敌人被弃到并在瞭望员处生成', st.enemies.length, 1);
eq('生成的是顶生绞杀藤', st.enemies[0].name, '顶生绞杀藤');

st = newGame(null, ['detective', 'scholar']);
st.agenda.doom = 4; st.tfaSupplies.binoculars = true;
E.helpers.addDoom(st, 1);
r = choose(st, st.pendingChoice.options[0].key);
eq('有双筒望远镜不生成敌人', st.enemies.length, 0);

/* 议程 2 终端：全员撤退，必须重玩。 */
st = newGame();
st.agenda.stage = 2; st.agenda.cardId = '04208'; st.agenda.doom = 4;
E.helpers.addDoom(st, 1);
eq('夜幕降临进入重玩结局', st.pendingResolution && st.pendingResolution.choices[0], 'REPLAY');
eq('存活调查员撤退', st.inv.resigned, true);

/* 指南针：查看 3，选 1 放底，另 2 排序。 */
st = newGame();
st.tfaSupplies.compass = true;
st.explorationDeck = [
  { kind: 'location', id: '04217' },
  { kind: 'location', id: '04222' },
  { kind: 'location', id: '04223' },
  { kind: 'treachery', id: '04221', effect: 'hoteAnts' }
];
st.inv.actions = 3;
r = locAb(st);
eq('指南针弹出选择', st.pendingChoice && st.pendingChoice.id, 'hote_compass_bottom');
eq('三张候选', st.pendingChoice.options.length, 3);
r = choose(st, 'c1');
eq('选择第二张放底', st.pendingChoice && st.pendingChoice.id, 'hote_compass_order');
r = choose(st, 'ba');
eq('剩余两张按 BA 放顶', st.explorationDeck[0].id, '04223');
eq('第二张顶牌', st.explorationDeck[1].id, '04217');
eq('底牌为广阔通道', st.explorationDeck[st.explorationDeck.length - 1].id, '04222');

/* 石祭坛：抽到骷髅失去 1 行动。 */
st = newGame();
st.chaos = ['skull']; st.inv.actions = 3;
E.SCENARIOS.oa_04205.hooks.enterLocation(st, { location: st.locations['04218'], inv: st.inv });
eq('石祭坛失去 1 行动', st.inv.actions, 2);

/* 水晶柱：复仇值提高难度，失败 1 伤 1 恐。 */
st = newGame();
st.chaos = ['-5']; st.vengeance = 2;
st.inv.damage = 0; st.inv.horror = 0;
E.SCENARIOS.oa_04205.hooks.enterLocation(st, { location: st.locations['04226'], inv: st.inv });
eq('水晶柱失败受伤', st.inv.damage, 1);
eq('水晶柱失败受恐', st.inv.horror, 1);

/* 黑暗空穴：无地图加每人数线索。 */
st = newGame(null, ['detective', 'scholar']);
st.locations['04224'].clues = 1;
E.SCENARIOS.oa_04205.hooks.explore(st, { success: true, location: st.locations['04224'], inv: st.players[0] });
eq('黑暗空穴额外 2 线索', st.locations['04224'].clues, 3);

/* 偶像大厅：伊格之怒 10 抽 2 遭遇。 */
st = newGame();
st.flags.tfaYigFury = 10; st.encounter.deck = [{ id: '04216' }, { id: '04216' }, { id: '04216' }];
st.encounter.discard = [];
E.SCENARIOS.oa_04205.hooks.explore(st, { success: true, location: st.locations['04223'], inv: st.inv });
eq('偶像大厅抽 2 张遭遇', st.encounter.discard.length, 2);

/* 危险峡谷：调查失败且无绳索放毁灭。 */
st = newGame();
st.inv.location = '04225'; st.locations['04225'].doom = 0;
E.SCENARIOS.oa_04205.hooks.investigate(st, { success: false, location: st.locations['04225'], inv: st.inv });
eq('危险峡谷放置 1 毁灭', st.locations['04225'].doom, 1);
st.tfaSupplies.rope = true;
E.SCENARIOS.oa_04205.hooks.investigate(st, { success: false, location: st.locations['04225'], inv: st.inv });
eq('有绳索不再放毁灭', st.locations['04225'].doom, 1);

/* 顶生绞杀藤趁乱攻击：无小刀失去行动。 */
st = newGame();
st.inv.actions = 3;
E.SCENARIOS.oa_04205.hooks.enemyAttacked(st, { enemy: { cardId: '04219' }, target: st.inv, attackOfOpportunity: true });
eq('无随身小刀失去所有行动', st.inv.actions, 0);
st.inv.actions = 3; st.tfaSupplies.pocketknife = true;
E.SCENARIOS.oa_04205.hooks.enemyAttacked(st, { enemy: { cardId: '04219' }, target: st.inv, attackOfOpportunity: true });
eq('有随身小刀不受影响', st.inv.actions, 3);

/* 支柱触发蛇怪洗入遭遇牌库、翼蛇横置。 */
st = newGame();
st.act.stage = 2; st.act.cardId = '04210'; st.act.clues = 0;
E.helpers.spawnEnemy(st, 'hoteWinged', '04206');
st.inv.location = '04206'; st.inv.clues = 1; st.inv.actions = 3;
const beforeDeck = st.encounter.deck.length;
r = locAb(st);
eq('放支柱后遭遇牌库 +1', st.encounter.deck.length, beforeDeck + 1);
eq('翼蛇被横置', st.enemies[0].exhausted, true);
eq('翼蛇本轮不重整', st.enemies[0].noAutoReady, true);
E.SCENARIOS.oa_04205.hooks.roundEnd(st);
eq('回合结束后清除不重整标记', st.enemies[0].noAutoReady, false);

/* 陷阱：从探索牌库抽出只能敏捷检定。 */
st = newGame();
st.chaos = ['-4']; st.inv.damage = 0; st.inv.actions = 3;
st.explorationDraw = true;
E.helpers.runEncounterEffect('hotePitfall', st, { id: '04215' }, rng, st.inv);
st.explorationDraw = false;
eq('探索抽出陷阱不弹二选一', st.pendingChoice, null);

/* 毒孢子：轮末未中毒者获得中毒弱点。 */
st = newGame();
st.inv.location = '04222';
E.helpers.runEncounterEffect('hoteSpores', st, { id: '04216' }, rng, st.inv);
eq('毒孢子附属地点', st.locations['04222'].hoteSpores, true);
E.SCENARIOS.oa_04205.hooks.roundEnd(st);
eq('未中毒者中毒', st.inv.poisoned, true);
eq('中毒弱点进入威胁区', st.inv.threats.length, 1);
eq('毒孢子已弃掉', st.locations['04222'].hoteSpores, false);

/* 混乱袋：石板对中毒者自动失败；邪教徒失败放毁灭。 */
st = newGame();
st.chaos = ['tablet']; st.inv.poisoned = true; st.inv.stats.int = 10;
eq('中毒者抽石板自动失败', E.helpers.runTest(st, 'int', 5, rng, { inv: st.inv }), false);
st.inv.poisoned = false;
eq('未中毒者抽石板可成功', E.helpers.runTest(st, 'int', 5, rng, { inv: st.inv }), true);
st = newGame();
st.chaos = ['cultist']; st.inv.stats.int = 0; st.inv.location = '04217';
st.locations['04217'].inPlay = true;
E.helpers.runTest(st, 'int', 5, rng, { inv: st.inv });
eq('邪教徒失败在所在地放毁灭', st.locations['04217'].doom, 1);

/* 时间摧残树林：移除胜利区复仇卡。 */
st = newGame();
st.locations['04217'].inPlay = true; st.locations['04217'].revealed = true;
st.inv.location = '04217'; st.inv.actions = 3;
st.victoryDisplay = [{ id: '04219', name: '顶生绞杀藤', vengeance: 1 }, { id: '04209b', name: '翼蛇', vengeance: 0 }];
st.vengeance = 1;
r = locAb(st);
eq('树林行动直接移除唯一目标', st.victoryDisplay.length, 1);
eq('复仇值扣回', st.vengeance, 0);
eq('卡进入遭遇弃牌堆', st.encounter.discard.slice(-1)[0].name, '顶生绞杀藤');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
