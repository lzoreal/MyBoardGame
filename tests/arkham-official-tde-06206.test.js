/* The Dream-Eaters 06206 月之暗面 专项。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra != null ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra != null ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
 'arkham-official-tde-06168.js', 'arkham-official-tde-06206.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const rng = () => 0.1;
const newGame = (ids) => E.createInitial([], rng, { scenario: 'oa_06206', investigators: ids || ['detective', 'scholar'] });
const SC = E.SCENARIOS.oa_06206;
const setAll = (st, id) => st.players.forEach((p) => { p.location = id; });
const withRun = (fn) => { const old = E.helpers.runTestThen; E.helpers.runTestThen = (st, stat, diff, rng, opts, cb) => cb(true); try { fn(); } finally { E.helpers.runTestThen = old; } };
const withFail = (fn) => { const old = E.helpers.runTestThen; E.helpers.runTestThen = (st, stat, diff, rng, opts, cb) => cb(false); try { fn(); } finally { E.helpers.runTestThen = old; } };

console.log('\n06206 月之暗面');
ok('已注册', !!SC, true);
eq('章节顺序', SC.order, 5);
eq('10 个地点', Object.keys(SC.locations).length, 10);
eq('起点', SC.start, '06218');
eq('4 幕', SC.act.length, 4);
eq('3 张议程', SC.agenda.length, 3);
eq('最终议程循环', SC.agenda[2].loop, true);
eq('循环回 2 毁灭', SC.agenda[2].loopDoom, 2);
eq('月兽之城基础隐藏值 -2', SC.locations['06215'].shroud, -2);
eq('黑暗月核基础隐藏值 -2', SC.locations['06220'].shroud, -2);

let st = newGame();
eq('开局全员月之森林', st.players.map((p) => p.location).join(','), '06218,06218');
eq('开局 4 个在地点', ['06215', '06216', '06217', '06218'].filter((id) => st.locations[id].inPlay).length, 4);
eq('开局线索分布', ['06215', '06216', '06217', '06218'].map((id) => st.locations[id].clues).join(','), '1,1,1,1');
ok('6 个地点放在一边', ['06219', '06220', '06221', '06222', '06223', '06214'].every((id) => !st.locations[id].inPlay), true);
eq('开局警报 1', st.players.map((p) => p.alarmLevel).join(','), '1,1');
eq('遭遇牌 29 张', st.encounter.deck.length, 29);
ok('维吉尔随队待命', st.storyAssets.some((a) => a.key === 's06224' && a.location === 'setAside'), true);
ok('船长待命', st.storyAssets.some((a) => a.key === 's06225' && a.location === 'setAside'), true);
ok('梦中苏醒在密谋旁', st.storyAssets.some((a) => a.key === 's06233' && a.global === true), true);
eq('梦中苏醒 1 毁灭', st.flags.tdeFalseAwakeningDoom, 1);
eq('开局无敌人', st.enemies.length, 0);

// 月兽之城：最高警报动态隐藏值。
st.players[0].alarmLevel = 3;
st.players[1].alarmLevel = 1;
eq('月兽之城有效隐藏值', SC.shroudModifier(st, st.players[0], st.locations['06215'], -2) + st.locations['06215'].shroud, 1);
eq('最高警报 3', Math.max(...st.players.map((p) => p.alarmLevel)), 3);

// 轮末月兽之城敏捷 2 失败警报 +1，并触发维吉尔反应。
st = newGame();
st.storyAssets.find((a) => a.key === 's06224').controller = st.players[0].id;
setAll(st, '06215');
withFail(() => SC.hooks.roundEnd(st, {}));
eq('月兽之城轮末失败警报 +1', st.players[0].alarmLevel, 2);
ok('维吉尔反应可选项 4 个', st.pendingChoice && st.pendingChoice.id === 'oa_06206-virgil' && st.pendingChoice.options.length === 4, true);
const hand0 = st.players[0].hand.length;
E.act(st, { type: 'choose', choice: 'draw' }, st.players[0].id, rng);
ok('维吉尔反应抽 1 张', st.players[0].hand.length === hand0 + 1, true);
eq('维吉尔控制权交给另一人', st.storyAssets.find((a) => a.key === 's06224').controller, st.players[1].id);

// 维吉尔离场：从游戏中移除。
st = newGame();
const vg = st.storyAssets.find((a) => a.key === 's06224');
vg.controller = st.players[0].id;
st.players[0].assets = [];
E.helpers.takeDamage(st, st.players[0], 1);
ok('维吉尔承伤离场后移出游戏', !st.storyAssets.some((a) => a.key === 's06224'), true);

// 幕推进：维吉尔入场、暗面洞穴与月核、亮面与白船。
st = newGame();
setAll(st, '06215');
st.players.forEach((p) => { p.clues = 3; });
E.helpers.advanceAct(st);
eq('第一幕后第二幕', st.act.stage, 2);
ok('维吉尔被控制', st.storyAssets.find((a) => a.key === 's06224').controller === st.players[0].id, true);
st.players[0].clues = 1;
E.helpers.advanceAct(st);
eq('第二幕后第三幕', st.act.stage, 3);
ok('暗面洞穴入场', st.locations['06219'].inPlay, true);
ok('黑暗月核入场', st.locations['06220'].inPlay, true);
eq('黑暗月核深度 9', st.locations['06220'].resources, 9);
ok('月蜥在黑暗月核横置', st.enemies.some((e) => e.cardId === '06226' && e.location === '06220' && e.exhausted), true);
E.helpers.advanceAct(st);
eq('第三幕后第四幕', st.act.stage, 4);
ok('亮面洞穴入场', st.locations['06221'].inPlay, true);
ok('月之亮面入场', st.locations['06222'].inPlay, true);
ok('白船入场', st.locations['06223'].inPlay, true);
eq('船长在白船', st.storyAssets.find((a) => a.key === 's06225').location, '06223');

// 第四幕必须通过船长谈判推进。
st.flags.tdeMoonShipReady = false;
const reject = E.act(st, { type: 'advanceAct' }, st.players[0].id, rng);
ok('未说服船长不能直接推进', reject && reject.ok === false && /船长/.test(reject.msg), reject && reject.msg);
setAll(st, '06223');
const capAb = SC.storyAbilityFor(st, st.storyAssets.find((a) => a.key === 's06225'), st.players[0]);
ok('船长谈判存在', !!capAb, true);
ok('船长谈判要求全员在白船', !capAb.can(), true);
st.players[1].location = '06222';
ok('有人不在白船时拒绝', /白船/.test(capAb.can()), capAb.can());
st.players[1].location = '06223';
withRun(() => {
  const r = capAb.use(st, st.players[0], st.storyAssets.find((a) => a.key === 's06225'), rng);
  ok('船长谈判成功返回', !!r, true);
});
ok('白船启航进入结局', st.pendingResolution && st.pendingResolution.id && st.pendingResolution.choices[0] === 'R1', true);

// 月之暗面混乱标记。
st = newGame();
eq('骷髅 -半警报（3→-2）', SC.tokenModifier(st, 'skull', { alarmLevel: 3 }), -2);
eq('石板 -1', SC.tokenModifier(st, 'tablet', { alarmLevel: 3 }), -1);
eq('旧日 +1', SC.tokenModifier(st, 'elder_thing', { alarmLevel: 3 }), 1);
eq('邪教徒再揭示一个', SC.revealAnotherToken(st, 'cultist'), true);

// 月蜥动态战力/躲避。
st = newGame();
const lizard = E.helpers.spawnEnemy(st, 'e06226', '06219');
lizard.engaged = true;
lizard.engagedWith = [st.players[0].id];
st.players[0].alarmLevel = 4;
eq('月蜥交战时战力 = 警报', -2 + SC.enemyFightBonus(st, lizard), 4);
eq('月蜥交战时躲避 = 警报', -2 + SC.enemyEvadeBonus(st, lizard), 4);
lizard.engaged = false;
lizard.engagedWith = [];
eq('月蜥未交战战力 = 5', -2 + SC.enemyFightBonus(st, lizard), 5);
eq('月蜥未交战躲避 = 5', -2 + SC.enemyEvadeBonus(st, lizard), 5);

// 月之拜亚基：猎物取最高警报，并忽略警报 ≤2。
st = newGame();
setAll(st, '06218');
st.players[0].alarmLevel = 1;
st.players[1].alarmLevel = 3;
const byakhee = E.helpers.spawnEnemy(st, 'e06227', '06218');
eq('拜亚基猎物 = 最高警报', byakhee.engagedWith.join(','), st.players[1].id);
st.players[1].alarmLevel = 2;
const byakhee2 = E.helpers.spawnEnemy(st, 'e06227', '06218');
ok('拜亚基忽略警报 ≤2', byakhee2.engagedWith.length === 0 && byakhee2.engaged === false, true);
st.players.forEach((p) => { p.alarmLevel = 1; });
const byakhee3 = E.helpers.spawnEnemy(st, 'e06227', '06218');
ok('全员警报 <3 时拜亚基无猎物', byakhee3.engagedWith.length === 0, true);

// 黑暗月核深度与游泳。
st = newGame();
st.locations['06220'].inPlay = true;
st.locations['06220'].resources = 9;
eq('黑暗月核有效隐藏值', SC.shroudModifier(st, st.players[0], st.locations['06220'], -2) + st.locations['06220'].shroud, 7);
st.players[0].location = '06220';
st.players[0].actions = 3;
const coreAb = SC.locationAbilityFor(st, st.locations['06220'], st.players[0]);
withRun(() => {
  st.lastTest = { total: 4 };
  const r = coreAb.use(st, st.players[0]);
  ok('游泳成功并移除 2 深度', /移除 2/.test(r.text), r.text);
});
eq('黑暗月核剩余深度 7', st.locations['06220'].resources, 7);

// 亮面藏身：每超过 3 点降 1 级。
st = newGame();
st.locations['06222'].inPlay = true;
st.players[0].location = '06222';
st.players[0].alarmLevel = 4;
st.players[0].actions = 3;
const lightAb = SC.locationAbilityFor(st, st.locations['06222'], st.players[0]);
withRun(() => {
  st.lastTest = { total: 7 };
  lightAb.use(st, st.players[0]);
});
eq('月之亮面藏身后警报 2', st.players[0].alarmLevel, 2);

// 入口限制。
st = newGame();
st.locations['06219'].clues = 1;
eq('暗面洞穴有线索时不能进月核', SC.hooks.moveAllowed(st, st.players[0], st.locations['06218'], st.locations['06220']), false);
st.locations['06221'].clues = 1;
eq('亮面洞穴有线索时不能进亮面', SC.hooks.moveAllowed(st, st.players[0], st.locations['06220'], st.locations['06222']), false);
st.players[0].alarmLevel = 5;
eq('警报 5 不能上白船', SC.hooks.moveAllowed(st, st.players[0], st.locations['06222'], st.locations['06223']), false);

// 月蜥神庙：发现线索后的恐惧或弃牌。
st = newGame();
st.players[0].location = '06217';
st.players[0].hand = ['01020', '01029', '01058'];
st.locations['06217'].clues = 1;
E.helpers.gainClues(st, st.players[0], 1, st.locations['06217']);
ok('神庙发现线索弹出选择', st.pendingChoice && st.pendingChoice.id === 'oa_06206-temple', true);
E.act(st, { type: 'choose', choice: 'discard' }, st.players[0].id, rng);
eq('神庙选择弃牌', st.players[0].hand.length, 2);

// 梦中苏醒：全局行动移除。
st = newGame();
const dream = st.storyAssets.find((a) => a.key === 's06233');
st.players[0].actions = 3;
const dreamAb = SC.storyAbilityFor(st, dream, st.players[0]);
withRun(() => dreamAb.use(st, st.players[0], dream));
eq('梦中苏醒被移除', st.flags.tdeFalseAwakening, false);
ok('梦中苏醒剧情卡消失', !st.storyAssets.some((a) => a.key === 's06233'), true);

// 沉眠不醒：手牌上限 -3，可用 2 行动弃掉。
st = newGame();
SC.hooks.setup(st, {});
st.inv.threats = [{ id: 1, key: 'deeperSlumber', name: '沉眠不醒', type: 'discardActions', cost: 2, actionLabel: '2 行动摆脱' }];
eq('沉眠不醒手牌上限 5', SC.handLimitFor(st, st.inv), 5);
st.inv.actions = 3;
const th = E.act(st, { type: 'resolveThreat', index: 1 }, st.inv.id, rng);
ok('2 行动弃掉沉眠不醒', th && th.ok && st.inv.threats.length === 0 && st.inv.actions === 1, st.inv.actions);

// 月兽帆船：玩家卡牌效果不能使其进入或离开。
st = newGame();
st.locations['06214'].inPlay = true;
st.players[0].location = '06218';
ok('卡牌效果不能进入帆船', E.helpers.moveInvestigator(st, st.players[0], '06214', { via: 'card' }) === false && st.players[0].location === '06218', true);
ok('普通效果可以进入帆船', E.helpers.moveInvestigator(st, st.players[0], '06214', { via: 'effect' }) === true && st.players[0].location === '06214', true);
ok('卡牌效果不能离开帆船', E.helpers.moveInvestigator(st, st.players[0], '06218', { via: 'card' }) === false && st.players[0].location === '06214', true);

// 月兽帆船翻面。
st = newGame();
st.locations['06214'].inPlay = true;
st.locations['06214'].clues = 0;
setAll(st, '06214');
st.agenda.doom = 3;
SC.hooks.roundEnd(st, {});
eq('帆船无线索翻面后回森林', st.players.map((p) => p.location).join(','), '06218,06218');
ok('帆船移除', st.locations['06214'].removed === true, true);

st = newGame();
st.locations['06214'].inPlay = true;
st.locations['06214'].clues = 0;
setAll(st, '06214');
st.agenda.doom = 0;
const doomEnemy = E.helpers.spawnEnemy(st, 'e06229', '06214');
doomEnemy.doom = 3;
SC.hooks.roundEnd(st, {});
eq('场上毁灭含敌人时帆船翻面', st.players[0].location, '06218');

st = newGame();
st.locations['06214'].inPlay = true;
st.locations['06214'].clues = 1;
setAll(st, '06214');
st.agenda.doom = 3;
SC.hooks.roundEnd(st, {});
eq('帆船有线索翻面后进月兽之城', st.players.map((p) => p.location).join(','), '06215,06215');
eq('帆船有线索警报 +1', st.players[0].alarmLevel, 2);

// 议程 3 循环。
st = newGame();
st.players.forEach((p) => { p.horror = 0; p.sanity = 10; p.maxSanity = 10; p.assets = []; });
st.agenda.stage = 3;
st.agenda.doom = 4;
st.players.forEach((p) => { p.alarmLevel = 1; });
E.helpers.advanceAgenda(st);
eq('议程仍为第 3 幕', st.agenda.stage, 3);
eq('循环后毁灭 2', st.agenda.doom, 2);
eq('循环警报 +1', st.players[0].alarmLevel, 2);
eq('循环恐惧 = 半警报', st.players[0].horror, 1);

// 月兽入场与击败改动警报。
st = newGame();
E.helpers.spawnEnemy(st, 'e06229', '06218');
eq('月兽入场警报 +1', st.players[0].alarmLevel, 2);
const beast = st.enemies.find((e) => e.cardId === '06229');
E.helpers.damageEnemy(st, beast, 99);
eq('月兽击败警报 -1', st.players[0].alarmLevel, 1);

// 旧日标记：仅在闪避成功时对“被闪避的那个敌人”造成 2 伤害。
st = newGame();
const evadeTarget = E.helpers.spawnEnemy(st, 'e06226', '06218');
st.lastTest = { evade: true, evadeEnemyId: evadeTarget.id };
SC.hooks.testResolved(st, { inv: st.players[0], token: 'elder_thing', success: true, stat: 'agi', evade: true });
eq('旧日闪避成功造成 2 伤害', evadeTarget.health, 2);
st = newGame();
const notEvade = E.helpers.spawnEnemy(st, 'e06226', '06218');
st.lastTest = { evade: false, evadeEnemyId: null };
SC.hooks.testResolved(st, { inv: st.players[0], token: 'elder_thing', success: true, stat: 'agi', evade: false });
eq('非闪避检定不触发黑猫伤害', notEvade.health, 4);

// 漆黑深坑：本回合发现线索后，回合末意志 3 失败警报 +1。
st = newGame();
st.players[0].location = '06216';
st.players[0].alarmLevel = 1;
st.locations['06216'].clues = 1;
E.helpers.gainClues(st, st.players[0], 1, st.locations['06216']);
eq('漆黑深坑发现线索标记', st.players[0].tdeCraterFound, true);
withFail(() => SC.hooks.playerTurnEnd(st, { inv: st.players[0] }));
eq('漆黑深坑回合末失败警报 +1', st.players[0].alarmLevel, 2);
eq('漆黑深坑本回合标记已清', st.players[0].tdeCraterFound, false);

// 多地点行动：月之森林“藏身”与“快速躲避”并存。
st = newGame();
setAll(st, '06218');
let locAbs = SC.locationAbilitiesFor(st, st.locations['06218'], st.players[0]);
eq('森林地点行动数量 2', locAbs.length, 2);
const quick = locAbs.find((a) => /快速躲避/.test(a.label));
ok('森林快速躲避存在', !!quick, true);
st.players[0].alarmLevel = 1;
withFail(() => quick.use(st, st.players[0]));
eq('快速躲避失败警报 +1', st.players[0].alarmLevel, 2);
ok('快速躲避每轮一次', quick.can(st, st.players[0]) && /本回合/.test(quick.can(st, st.players[0])), true);

// 月球巡逻：与地点原本行动并存，成功弃掉。
st = newGame();
st.locations['06215'].lunarPatrol = true;
locAbs = SC.locationAbilitiesFor(st, st.locations['06215'], st.players[0]);
eq('月兽之城地点行动数量 1', locAbs.length, 1);
const patrolAb = locAbs.find((a) => /月球巡逻/.test(a.label));
ok('月球巡逻行动存在', !!patrolAb, true);
withRun(() => patrolAb.use(st, st.players[0]));
eq('月球巡逻已被弃掉', st.locations['06215'].lunarPatrol, false);

// 海盗追猎：附在当前幕，成功可弃掉。
st = newGame();
st.act.stage = 1;
E.helpers.runEncounterEffect('tde06206Encounter', st, { key: 'huntedCorsairs' }, rng, st.players[0]);
ok('海盗追猎挂在当前幕', st.flags.tdeCorsairsHunter === true && !!st.actDefs[0].action, true);
withRun(() => {
  const r = E.act(st, { type: 'actAbility' }, st.players[0].id, rng);
  ok('海盗追猎行动可执行', r && r.ok, true);
});
eq('海盗追猎成功后解除', st.flags.tdeCorsairsHunter, false);
ok('海盗追猎行动被移除', !st.actDefs[0].action, true);

// 月核线索：非调查途径不能发现。
st = newGame();
st.locations['06220'].inPlay = true;
st.locations['06220'].clues = 0;
E.helpers.gainClues(st, st.players[0], 1, st.locations['06220']);
eq('月核非调查线索被阻止', st.players[0].clues, 0);
st.locations['06220']._allowInvestigateClue = true;
E.helpers.gainClues(st, st.players[0], 1, st.locations['06220']);
eq('月核调查线索可发现', st.players[0].clues, 1);

// 土星猫蜂拥：X = 警报，头领在蜂拥卡清空前不能被击败。
st = newGame();
st.players[0].alarmLevel = 3;
st.inv = st.players[0];
st.players[0].deck = [{ id: 'sw1' }, { id: 'sw2' }, { id: 'sw3' }, { id: 'sw4' }];
const host = E.helpers.spawnEnemy(st, 'e06228', '06218');
eq('蜂拥 X = 警报 3', host.swarmCards.length, 3);
ok('蜂拥卡独立入场', st.enemies.filter((e) => e.isSwarmCard && e.swarmHostId === host.id).length === 3, true);
ok('蜂拥未清空时头领不可击败', host.cannotDefeat === true, true);
const swCards = st.enemies.filter((e) => e.isSwarmCard && e.swarmHostId === host.id);
E.helpers.damageEnemy(st, swCards[0], 2);
eq('击败蜂拥后剩余 2', host.swarmCards.length, 2);
eq('蜂拥卡回牌库底', st.players[0].deck[st.players[0].deck.length - 1].id, 'sw1');
E.helpers.damageEnemy(st, swCards[1], 2);
E.helpers.damageEnemy(st, swCards[2], 2);
eq('蜂拥清空后头领可击败', host.cannotDefeat, false);

// 头领移动：弃 1 张蜂拥卡，剩余蜂拥随头领移动。
st = newGame();
st.players[0].alarmLevel = 3;
st.inv = st.players[0];
st.players[0].deck = [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }];
const host2 = E.helpers.spawnEnemy(st, 'e06228', '06218');
E.helpers.enterEnemyLocation(st, host2, '06217');
eq('头领移动弃 1 张蜂拥', host2.swarmCards.length, 2);
ok('剩余蜂拥随头领移动', host2.swarmCards.every((id) => st.enemies.find((e) => e.id === id).location === '06217'), true);
eq('土星猫基础检定无警报加成', SC.enemyFightBonus(st, host2), 0);

// 06208 第三幕：强行进入神庙时，队长抽 1 张土星猫。
st = newGame();
st.flags.tdeForcedIntoTemple = true;
setAll(st, '06217');
st.players[0].alarmLevel = 2;
SC.hooks.agendaAdvanced(st, { stage: 3, loop: false });
const cats = st.enemies.filter((e) => e.cardId === '06228' && !e.isSwarmCard);
eq('强行进入神庙抽到 1 张土星猫', cats.length, 1);
eq('土星猫在队长所在地点', cats[0] && cats[0].location, '06217');

// 遭遇牌数量与关键敌人。
const deckCount = {};
st = newGame();
st.encounter.deck.forEach((c) => { deckCount[c.key] = (deckCount[c.key] || 0) + 1; });
eq('月蜥 1', deckCount.e06226, 1);
eq('月之拜亚基 2', deckCount.e06227, 2);
eq('土星猫 3', deckCount.e06228, 3);
eq('月兽 2', deckCount.e06229, 2);
eq('严密监视 3', deckCount.closeWatch, 3);
eq('远古邪恶 3', deckCount.ancientEvils, 3);
eq('梦中苏醒不在遭遇牌', deckCount.dreamersCurse, 2);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
