/* The Forgotten Age 04205《久远腹地》Part 2：下行路、侦察员、预示者、无路可退、战役结算。 */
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
const rngHigh = () => 0.95;
const newGame = (flags, ids) => E.createInitial([], rng, { scenario: 'oa_04205b', investigators: ids || ['detective', 'scholar'], flags: flags || {} });
const choose = (st, choice) => E.act(st, { type: 'choose', choice: choice }, (st.pendingChoice && st.pendingChoice.inv) || st.inv.id, rng);
const SC = () => E.SCENARIOS.oa_04205b;

let st = newGame({ tfaJungleWatches: [{ id: '04217', name: '饱经时间摧残的树林', vengeance: 1, victory: 1 }] });
eq('04205b 已注册', !!E.SCENARIOS.oa_04205b, true);
eq('场景名', E.SCENARIOS.oa_04205b.name, '久远腹地（下）');
eq('顺序 6 / 下一章 04237', E.SCENARIOS.oa_04205b.order + ':' + E.SCENARIOS.oa_04205b.next, '6:oa_04237');
eq('起点昆扬之口深层', st.inv.location, '04206b');
eq('7 张地点', Object.keys(E.SCENARIOS.oa_04205b.locations).length, 7);
eq('探索牌库 9 张', st.explorationDeck.length, 9);
eq('遭遇牌库 29 张', st.encounter.deck.length, 29);
eq('混乱袋 16 枚', st.chaos.length, 16);
eq('首幕 04213 / 2 人 6 线索', st.act.cardId + ':' + st.act.clues, '04213:6');
eq('首议程 04211 / 毁灭 7', st.agenda.cardId + ':' + st.agenda.max, '04211:7');
eq('04206b 每名调查员 2 线索', st.locations['04206b'].clues, 2);
eq('丛林在注视进入胜利区', st.victoryDisplay.length + ':' + st.victoryDisplay[0].vengeance, '1:1');
eq('带入胜利区经验预记 1', st.flags.hote2SeededXp, 1);

/* 有线索不能探索。 */
st.inv.actions = 3;
st.explorationDeck.unshift({ kind: 'location', id: '04222' });
let r = E.act(st, { type: 'explore' }, st.inv.id, rng);
eq('04206b 有线索时不能探索', r.ok, false);
eq('行动未消耗', st.inv.actions, 3);

/* 清掉线索后可以从深层探索到广阔通道。 */
st.locations['04206b'].clues = 0;
r = E.act(st, { type: 'explore' }, st.inv.id, rng);
eq('无线索可探索', r.ok, true);
eq('进入广阔通道', st.inv.location, '04222');
eq('双向连接', st.locations['04206b'].links.indexOf('04222') >= 0 && st.locations['04222'].links.indexOf('04206b') >= 0, true);

/* 第一幕推进：下行路入探索牌库 + 选侦察员。 */
st = newGame({}, ['detective', 'scholar']);
st.locations['04206b'].clues = 0;
E.helpers.advanceAct(st);
eq('进入第二幕 04214', st.act.cardId, '04214');
eq('探索牌库加入下行路 10 张', st.explorationDeck.length, 10);
eq('下行路在探索牌库', st.explorationDeck.some((e) => e.id === '04227'), true);
eq('弹出侦察员选择', st.pendingChoice && st.pendingChoice.id, 'hote2_scout');
const scout = st.players[0];
choose(st, scout.id);
eq('无粉笔：场上每个地点 +1 线索', st.locations['04206b'].clues, 1);
eq('侦察员在双面地点不被洗回', st.locations['04206b'].inPlay, true);

/* 侦察员在单面地点：洗回探索牌库并撤离。 */
st = newGame({}, ['detective']);
st.locations['04206b'].clues = 0;
st.locations['04222'].inPlay = true; st.locations['04222'].revealed = true;
st.locations['04222'].links = ['04206b'];
st.locations['04206b'].links = ['04222'];
st.players[0].location = '04222';
E.helpers.advanceAct(st);
eq('单面地点被洗回探索牌库', st.locations['04222'].inPlay, false);
eq('人员撤到昆扬之口', st.players[0].location, '04206b');
eq('撤离后仍可再抽到', st.explorationDeck.some((e) => e.id === '04222'), true);

/* 通往约斯：入场选择 + 毁灭翻线索。 */
st = newGame({ tfaAlejandroRescued: true }, ['detective', 'scholar']);
st.act.stage = 2; st.act.cardId = '04214'; st.act.clues = 0;
st.locations['04227'].inPlay = true; st.locations['04227'].revealed = true; st.locations['04227'].doom = 0;
st.players.forEach((p) => { p.location = '04227'; });
SC().hooks.enterLocation(st, { location: st.locations['04227'] });
eq('进入下行路弹选择', st.pendingChoice && st.pendingChoice.id, 'hote2_yoth');
eq('胜利区记录下行路', st.victoryDisplay.some((c) => c.id === '04227'), true);
choose(st, 'doom');
choose(st, 'doom');
eq('两人各放 1 毁灭', st.locations['04227'].doom, 2);
st.locations['04227'].doom = 0;
r = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('全员在下行路且无毁灭可推进', st.pendingResolution && st.pendingResolution.choices[0], 'R1');

/* 调查下行路：毁灭翻成线索。 */
st = newGame({}, ['detective']);
st.act.stage = 2; st.act.cardId = '04214'; st.act.clues = 0;
st.locations['04227'].inPlay = true; st.locations['04227'].revealed = true; st.locations['04227'].doom = 1;
st.inv.location = '04227'; st.inv.actions = 3;
r = E.act(st, { type: 'investigate' }, st.inv.id, rng);
eq('成功调查下行路', r.ok, true);
eq('1 毁灭翻成 1 线索', st.locations['04227'].doom + ':' + st.locations['04227'].clues, '0:1');

/* 议程 1 推进：阈值 12+人数，并生成预示者。 */
st = newGame({ tfaHarbingerAlive: true, tfaHarbingerDamage: 3, tfaYigFury: 8 }, ['detective', 'scholar']);
SC().hooks.agendaAdvanced(st, { from: 1 });
eq('04212 阈值 14', st.agenda.max, 14);
eq('预示者生成', st.enemies.length, 1);
eq('预示者带 3 伤害 / 7 血', st.enemies[0].damageTaken + ':' + st.enemies[0].health, '3:7');
eq('生成在队长所在地', st.enemies[0].location, st.inv.location);

/* 无路可退：附属、封锁、带鹤嘴锄清除。 */
st = newGame({}, ['detective']);
st.inv.location = '04222';
st.locations['04222'].inPlay = true; st.locations['04222'].revealed = true;
st.locations['04222'].links = ['04206b'];
st.locations['04206b'].links = ['04222'];
E.helpers.runEncounterEffect('hote2NoTurningBack', st, { id: '04228' }, rng, st.inv);
eq('弹出附属地点选择', st.pendingChoice && st.pendingChoice.id, 'hote2_noturningback');
choose(st, '04222');
eq('地点被封锁', st.locations['04222'].noEnter === true && st.locations['04222'].noLeave === true, true);
st.inv.actions = 3;
r = E.act(st, { type: 'move', to: '04206b' }, st.inv.id, rng);
eq('不能离开附属地点', r.ok, false);
r = E.act(st, { type: 'explore' }, st.inv.id, rng);
eq('不能从附属地点探索离开', r.ok, false);
st.tfaSupplies.pickaxe = true;
st.inv.actions = 3;
r = E.act(st, { type: 'locationAbility' }, st.inv.id, rng);
eq('鹤嘴锄清除无路可退', r.ok, true);
eq('封锁解除', !st.locations['04222'].noEnter && !st.locations['04222'].noLeave, true);

/* 连接地点的调查员也能启动清除。 */
st.locations['04222'].nobe = true; st.locations['04222'].noEnter = true; st.locations['04222'].noLeave = true;
st.inv.location = '04206b'; st.inv.actions = 3;
r = E.act(st, { type: 'locationAbility' }, st.inv.id, rng);
eq('连接地点可清无路可退', r.ok, true);
eq('连接地点清除后解除', !st.locations['04222'].nobe, true);

/* 04099 毒蛇灾厄 / 04085 伊格的诅咒 / 04089 半身入土。 */
st = newGame({}, ['detective']);
E.helpers.runEncounterEffect('tfaSnakescourge', st, { id: '04099' }, rng, st.inv);
eq('毒蛇灾厄进入威胁区', st.inv.threats.some((t) => t.cardId === '04099' && t.noAction), true);
eq('非弱点道具文本空白', st.inv.blankItemText, true);
SC().hooks.roundEnd(st);
eq('轮末弃掉毒蛇灾厄', st.inv.threats.length, 0);
eq('道具文本恢复', st.inv.blankItemText, false);

st = newGame({}, ['detective']);
st.flags.tfaYigFury = 2;
const maxBefore = st.inv.maxHealth;
E.helpers.runEncounterEffect('tfaCurseYig', st, { id: '04085' }, rng, st.inv);
eq('伊格的诅咒 -1 战力', st.inv.combatPenalty, 1);
eq('伊格的诅咒 -1 生命', st.inv.maxHealth, maxBefore - 1);
eq('伊格的诅咒检定 2+复仇', st.inv.threats[0].testDifficulty + ':' + st.inv.threats[0].testPerVengeance, '2:true');

st = newGame({}, ['detective']);
E.helpers.runEncounterEffect('tfaEntombed', st, { id: '04089' }, rng, st.inv);
eq('半身入土', st.inv.entombed, true);
st.locations['04206b'].links = ['04222'];
st.locations['04222'].inPlay = true;
st.inv.actions = 3;
r = E.act(st, { type: 'move', to: '04222' }, st.inv.id, rng);
eq('被埋不能移动', r.ok, false);
st.inv.actions = 3;
r = E.act(st, { type: 'resolveThreat', index: st.inv.threats[0].id }, st.inv.id, rngHigh);
eq('检定逃出', r.ok && !st.inv.entombed, true);

/* 战役结算：复仇记入伊格之怒，胜利区经验覆盖。 */
st = newGame({ tfaHarbingerAlive: true, tfaHarbingerDamage: 2 }, ['detective']);
st.flags.tfaYigFury = 3;
st.flags.hote2HarbingerEntered = true;
st.victoryDisplay.push({ id: '04227', name: '通往约斯的下行路', vengeance: 2, victory: 2 });
st.enemies = [{ cardId: '04062', name: '预示者', health: 0, damageTaken: 10, location: '04206b' }];
SC().resolutions.R1.apply(st);
eq('伊格之怒 3+2', st.flags.tfaYigFury, 5);
eq('预示者不再存活', st.flags.tfaHarbingerAlive, false);
eq('R1 经验按胜利区', st.xpAwardOverride, 2);

/* 胜利区里的已击败敌人其经验已进 victoryXp，不能重复加成。 */
st = newGame(null, ['detective']);
st.victoryDisplay = [
  { id: '04227', name: '通往约斯的下行路', vengeance: 2, victory: 2 },
  { id: '04219', name: '顶生绞杀藤', vengeance: 0, victory: 1, source: 'enemy' }
];
st.victoryXp = 1;
SC().resolutions.R1.apply(st);
eq('胜利区经验不重复计算敌人', st.xpAwardOverride, 2);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
