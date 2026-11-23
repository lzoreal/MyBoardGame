/* The Forgotten Age 04237《天机之城》专项：异形身体、合作/反抗、六任务、议程、遭遇与 R1。 */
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
const newGame = (flags, ids) => E.createInitial([], rng, { scenario: 'oa_04237', investigators: ids || ['detective', 'scholar'], flags: flags || {} });
const choose = (st, choice) => E.act(st, { type: 'choose', choice: choice }, (st.pendingChoice && st.pendingChoice.inv) || st.inv.id, rng);
const SC = () => E.SCENARIOS.oa_04237;

let st = newGame();
eq('04237 已注册', !!SC(), true);
eq('场景名', SC().name, '天机之城');
eq('官方顺序：04205b → 04237', E.SCENARIOS.oa_04205b.next, 'oa_04237');
eq('本章顺序 7 / 下一章 04277', SC().order + ':' + SC().next, '7:oa_04277');
eq('11 张地点', Object.keys(SC().locations).length, 11);
eq('开局 6 张地点在场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).length, 6);
eq('5 张地点放在一边', ['04251', '04252', '04253', '04254', '04255'].every((id) => st.locations[id].inPlay === false), true);
eq('遭遇牌库 34 张', st.encounter.deck.length, 34);
eq('混乱袋 16 枚', st.chaos.length, 16);
eq('首幕 04241 / 2 人 4 线索', st.act.cardId + ':' + st.act.clues, '04241:4');
eq('首议程 04238 / 毁灭 5', st.agenda.cardId + ':' + st.agenda.max, '04238:5');
eq('弹出合作/反抗选择', st.pendingChoice && st.pendingChoice.id, 'city_route');
eq('保管者开局放在一边', !!(SC().hooks && st.storyAssets.find((a) => a.key === 'cityCustodian')) && !st.storyAssets.find((a) => a.key === 'cityCustodian').location, true);

/* 异形身体替换。 */
st.players.forEach((p) => {
  eq(p.name + ' 四属性 2/2/2/2', [p.stats.will, p.stats.int, p.stats.combat, p.stats.agi].join('/'), '2/2/2/2');
  eq(p.name + ' 生命 7 / 神智 7', p.maxHealth + '/' + p.maxSanity, '7/7');
  eq(p.name + ' 原能力失效', p.ability, null);
});
eq('手牌 5 张', st.players[0].hand.length, 5);
eq('异形弱点进入牌库', st.players[0].deck.indexOf('04264') >= 0, true);

/* 投入一张卡后图标翻倍。 */
st.chaos = ['0'];
st.players[0].hand = ['insight', 'insight', 'insight', 'insight', 'insight'];
st.players[0].discard = [];
E.helpers.runTest(st, 'int', 0, rng, { inv: st.players[0], commit: [0] });
eq('投入 1 卡：基础 2 + 图标 2', st.lastTest.total, 4);
eq('commitBonus 翻倍', st.lastTest.commitBonus, 2);

/* 古神印记 +2 并抽 1。 */
st.chaos = ['elder_sign'];
st.players[0].hand = ['insight'];
st.players[0].deck = ['insight', 'insight', 'insight'];
E.helpers.runTest(st, 'int', 0, rng, { inv: st.players[0] });
eq('古神印记 +2', st.lastTest.mod, 2);
eq('古神印记抽 1 张', st.players[0].hand.length, 2);

/* 合作路线。 */
st = newGame();
choose(st, 'cooperate');
eq('合作：从抵达室开始', st.players.map((p) => p.location).join(','), '04245,04245');
eq('合作：每人 1 线索', st.players.map((p) => p.clues).join(','), '1,1');
eq('合作：异形观察者生成', st.enemies.length, 1);
eq('合作：观察者隐蔽', st.enemies[0].aloof, true);
eq('合作：观察者在抵达室', st.enemies[0].location, '04245');

/* 反抗路线。 */
st = newGame();
choose(st, 'resist');
eq('反抗：从拘束室开始', st.players.map((p) => p.location).join(','), '04246,04246');
eq('反抗：观察者进入胜利区', st.victoryDisplay.length + ':' + st.victoryXp, '1:1');

/* 议程 1：道具资产禁打。 */
st = newGame({ tfaYithianCooperated: true });
st.players[0].hand = ['10020'];
st.players[0].resources = 10;
st.players[0].actions = 3;
let r = E.act(st, { type: 'play', index: 0 }, st.players[0].id, rng);
eq('议程 1 不能打出道具资产', r.ok, false);
eq('道具仍在手牌', st.players[0].hand.length, 1);
st.flags.cityItemAssetsBanned = false;
st.agenda.stage = 2;
r = E.act(st, { type: 'play', index: 0 }, st.players[0].id, rng);
eq('议程 2 可以打出道具资产', r.ok, true);

/* 议程 1 背面：搜索道具 + 解禁。 */
st = newGame({ tfaYithianCooperated: true });
st.agenda.doom = 5;
E.helpers.advanceAgenda(st);
eq('议程推进到 2', st.agenda.cardId, '04239');
eq('道具资产解禁', st.flags.cityItemAssetsBanned, false);
eq('手牌上限 -2', st.flags.cityHandPenalty, 2);

/* 第一幕背面：5 地点 + 保管者 + 观察者失去隐蔽。 */
st = newGame({ tfaYithianCooperated: true });
st.act.clues = 0;
E.helpers.advanceAct(st);
eq('进入第二幕 04242', st.act.cardId, '04242');
eq('5 张地点全部进入游戏', ['04251', '04252', '04253', '04254', '04255'].every((id) => st.locations[id].inPlay !== false), true);
eq('11 张地点全部在场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).length, 11);
eq('观察者不再隐蔽', st.enemies[0].aloof, false);
eq('保管者进入游戏', !!st.storyAssets.find((a) => a.key === 'cityCustodian').location, true);
eq('保管者位于 5 个新地点之一', ['04251', '04252', '04253', '04254', '04255'].indexOf(st.storyAssets.find((a) => a.key === 'cityCustodian').location) >= 0, true);
eq('大图书馆连到西侧走廊', st.locations['04251'].links.indexOf('04250') >= 0, true);
eq('天象仪连到实验室', st.locations['04252'].links.indexOf('04253') >= 0, true);

/* 六项任务：任意三项推进。 */
st = newGame({ tfaYithianCooperated: true });
st.act.clues = 0;
E.helpers.advanceAct(st);
let inv = st.players[0];
inv.clues = 3;
inv.actions = 3;
st.chaos = ['+1'];
inv.location = '04251';
r = E.act(st, { type: 'locationAbility' }, inv.id, rng);
eq('大图书馆：找到过程', r.ok && !!st.flags.cityFoundProcess, true);
eq('任务计数 1', st.flags.cityFoundProcess ? 1 : 0, 1);
eq('任务 1 时未推进', st.act.stage, 2);
inv.location = '04252';
st.locations['04252'].clues = 0;
inv.actions = 3;
r = E.act(st, { type: 'locationAbility' }, inv.id, rng);
eq('天象仪：意识到年份', r.ok && !!st.flags.cityRealizedYear, true);
eq('任务 2 时未推进', st.act.stage, 2);
inv.location = '04253';
st.locations['04253'].clues = 0;
inv.actions = 3;
st.chaos = ['+1'];
r = E.act(st, { type: 'locationAbility' }, inv.id, rng);
eq('实验室：启动装置', r.ok && !!st.flags.cityActivatedDevice, true);
eq('三项任务后进入第三幕', st.act.cardId, '04243');
eq('第二幕卡进入胜利区', st.victoryDisplay.some((x) => x.id === '04242'), true);
eq('观察者获得猎手', st.enemies[0].hunter, true);

/* 访谈、解剖、保管者。 */
st = newGame({ tfaYithianCooperated: true });
st.act.clues = 0;
E.helpers.advanceAct(st);
inv = st.players[0];
inv.location = '04246';
inv.actions = 3;
inv.stats.will = 4;
st.chaos = ['0'];
r = E.act(st, { type: 'locationAbility' }, inv.id, rng);
eq('拘束室：访谈过对象', r.ok && !!st.flags.cityInterviewedSubject, true);

/* 大厅移动：弃 1 张手牌，换到另一条走廊。 */
inv.location = '04248';
inv.actions = 3;
inv.hand = inv.hand.length ? inv.hand : ['04264'];
const beforeHand = inv.hand.length;
r = E.act(st, { type: 'locationAbility' }, inv.id, rng);
eq('大厅移动弹出弃牌+目的地选择', r.ok && st.pendingChoice && st.pendingChoice.id === 'city_halls_move', true);
SC().hooks.choiceResolved(st, { id: 'city_halls_move', inv: inv.id, choice: '04250|0' });
eq('大厅移动后到达西侧走廊', inv.location, '04250');
eq('大厅移动弃掉 1 张手牌', inv.hand.length, beforeHand - 1);

inv.location = '04254';
inv.actions = 3;
inv.stats.combat = 4;
st.locations['04254'].clues = 0;
st.chaos = ['0'];
r = E.act(st, { type: 'locationAbility' }, inv.id, rng);
eq('解构室：解剖器官', r.ok && !!st.flags.cityDissectedOrgan, true);

const cus = st.storyAssets.find((a) => a.key === 'cityCustodian');
cus.location = '04251';
inv.location = '04251';
inv.actions = 3;
inv.clues = 1;
inv.stats.int = 4;
st.chaos = ['0'];
r = E.act(st, { type: 'storyAbility', key: 'cityCustodian' }, inv.id, rng);
eq('与保管者交谈并控制', r.ok && cus.controller === inv.id, true);
eq('控制保管者算一项任务', !!st.flags.cityCustodianControlled, true);

/* 议程 2 背面：吊坠。 */
st = newGame({ tfaYithianCooperated: true });
st.agenda.stage = 2;
st.agenda.cardId = '04239';
st.agenda.max = 7;
st.agenda.doom = 7;
st.tfaSupplies = { pendant: true };
const hand0 = st.players[0].hand.length;
E.helpers.advanceAgenda(st);
eq('议程推进到 3', st.agenda.cardId, '04240');
eq('手牌上限 -4', st.flags.cityHandPenalty, 4);
eq('吊坠抽 2 张', st.players[0].hand.length, hand0 + 2);
eq('吊坠忽略手牌上限降低', st.players[0].cityIgnoresHandPenalty, true);

/* 议程 3 背面：全员被击败。 */
st = newGame({ tfaYithianCooperated: true });
st.agenda.stage = 3;
st.agenda.cardId = '04240';
st.agenda.max = 7;
st.agenda.doom = 7;
E.helpers.advanceAgenda(st);
eq('议程 3 进入 LOSE 结局', st.pendingResolution && st.pendingResolution.choices[0], 'LOSE');
E.act(st, { type: 'resolve', choice: 'LOSE' }, st.inv.id, rng);
eq('全员被击败', st.players.every((p) => p.defeated), true);
eq('记忆被抹除', !!st.flags.cityMemoryErased, true);

/* 第三幕：手牌 10 张自动推进。 */
st = newGame({ tfaYithianCooperated: true, cityFoundProcess: true, cityDissectedOrgan: true, cityInterviewedSubject: true, cityRealizedYear: true, cityActivatedDevice: true, cityCustodianControlled: true });
st.act.stage = 3;
st.act.cardId = '04243';
st.act.clues = 0;
st.players.forEach((p) => { p.hand = new Array(10).fill('insight'); });
SC().hooks.playerTurnEnd(st, {});
eq('手牌 10 张推进 R1', st.pendingResolution && st.pendingResolution.choices[0], 'R1');
eq('六任务：过程完美', st.flags.cityProcessResult, 'perfected');
eq('R1 额外经验 +4', st.xpAwardOverride, 4);
E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng);
eq('R1 结算经验至少 4', st.xpAward >= 4, true);
eq('R1 胜利', st.phase, 'ended');

/* 5 / 4 / 3 项任务的 R1 经验。 */
for (const [n, bonus, name] of [[5, 2, 'successful'], [4, 1, 'backfired'], [3, 0, 'backfired_spectacularly']]) {
  st = newGame({ tfaYithianCooperated: true, cityFoundProcess: true, cityDissectedOrgan: true, cityInterviewedSubject: true, cityRealizedYear: true, cityActivatedDevice: true, cityCustodianControlled: true });
  st.act.stage = 3;
  const keys = ['cityFoundProcess', 'cityDissectedOrgan', 'cityInterviewedSubject', 'cityRealizedYear', 'cityActivatedDevice', 'cityCustodianControlled'];
  keys.slice(n).forEach((k) => { delete st.flags[k]; });
  SC().hooks.actAdvanced(st, { from: 3 });
  eq(n + ' 项任务：' + name, st.flags.cityProcessResult, name);
  eq(n + ' 项任务：额外经验 +' + bonus, st.xpAwardOverride, bonus);
}

/* 遭遇牌。 */
st = newGame({ tfaYithianCooperated: true });
inv = st.players[0];
st.enemies = [];
st.chaos = ['0'];
E.helpers.runEncounterEffect('cityPresence', st, { name: '异形威压' }, rng, inv);
eq('异形威压进入威胁区', inv.threats.length, 1);
inv.hand = ['insight', 'insight', 'insight'];
r = E.act(st, { type: 'resolveThreat', index: inv.threats[0].id }, inv.id, rng);
eq('弃 2 张手牌摆脱异形威压', r.ok && inv.threats.length === 0 && inv.hand.length === 1, true);

E.helpers.runEncounterEffect('cityInterrogations', st, { name: '残酷审讯' }, rng, inv);
eq('残酷审讯禁止抽牌行动', inv.noDrawActions, true);
const beforeDraw = inv.hand.length;
r = E.act(st, { type: 'draw' }, inv.id, rng);
eq('抽牌行动被禁止', r.ok, false);
eq('手牌未增加', inv.hand.length, beforeDraw);
st.chaos = ['+1'];
r = E.act(st, { type: 'resolveThreat', index: inv.threats[0].id }, inv.id, rng);
eq('意志检定摆脱残酷审讯', r.ok && inv.threats.length === 0 && inv.noDrawActions === false, true);

E.helpers.runEncounterEffect('cityLostHumanity', st, { name: '失落人性' }, rng, inv);
eq('失落人性移出牌库顶', (st.removedFromGame || []).length > 0, true);

inv.hand = ['insight', 'insight', 'insight', 'insight', 'insight', 'insight'];
E.helpers.runEncounterEffect('cityCaptiveMind', st, { name: '囚禁之心' }, rng, inv);
eq('囚禁之心弃到调整值', inv.hand.length, st.lastTest.total);

inv.hand = ['insight', 'insight', 'insight'];
const deckBefore = inv.deck.length;
E.helpers.runEncounterEffect('cityOutOfBody', st, { name: '灵魂出窍' }, rng, inv);
eq('灵魂出窍抽回等量手牌', inv.hand.length, 3);
eq('灵魂出窍弱点洗回牌库', inv.deck.indexOf('04264') >= 0, true);

st.pendingChoice = null;
E.helpers.runEncounterEffect('cityOfferOfPower', st, { name: '力量的赠礼' }, rng, inv);
eq('力量赠礼弹出选择', st.pendingChoice && st.pendingChoice.id, 'city_offer');
const doom0 = st.agenda.doom;
const hand1 = inv.hand.length;
choose(st, 'draw');
eq('选择抽牌：手牌 +2', inv.hand.length, hand1 + 2);
eq('选择抽牌：毁灭 +2', st.agenda.doom, doom0 + 2);

st.flags.cityThreatSeq = 100;
inv.threats = [];
E.helpers.runEncounterEffect('cityFrozenInFear', st, { name: '恐惧冻结' }, rng, inv);
st.chaos = ['-2'];
inv.actions = 3;
r = E.act(st, { type: 'resolveThreat', index: inv.threats[0].id }, inv.id, rng);
eq('恐惧冻结失败失去 1 行动', inv.actions, 1);

E.helpers.runEncounterEffect('cityDissonantVoices', st, { name: '不谐之声' }, rng, inv);
inv.hand = ['revolver'];
inv.resources = 10;
inv.actions = 3;
r = E.act(st, { type: 'play', index: 0 }, inv.id, rng);
eq('不谐之声禁止打资产', r.ok, false);
SC().hooks.roundEnd(st, {});
eq('回合结束弃掉不谐之声', inv.threats.every((t) => t.cardId !== '01165'), true);

const fogLoc = st.locations['04251'];
fogLoc.inPlay = true;
fogLoc.revealed = true;
inv.location = '04251';
const shroud0 = fogLoc.shroud;
E.helpers.runEncounterEffect('cityObscuringFog', st, { name: '迷雾笼罩' }, rng, inv);
eq('迷雾笼罩隐匿 +2', fogLoc.shroud, shroud0 + 2);
SC().hooks.investigate(st, { success: true, location: fogLoc, inv });
eq('成功调查后迷雾散去', fogLoc.shroud, shroud0);

/* 观察者攻击弃牌数据。 */
const obsDef = SC().enemies.cityObserver;
eq('观察者 4/4/3', [obsDef.fight, obsDef.health, obsDef.evade].join('/'), '4/4/3');
eq('观察者攻击弃 1 张', obsDef.attackDiscard, 1);
eq('观察者胜利 1', obsDef.victory, 1);

/* 地点连接符号逐张核对。 */
st = newGame({ tfaYithianCooperated: true });
st.act.clues = 0;
E.helpers.advanceAct(st);
eq('拘束室连东侧走廊与实验室', st.locations['04246'].links.join(','), '04249,04253');
eq('北侧走廊连东/西/实验室', st.locations['04248'].links.join(','), '04249,04250,04253');
eq('西侧走廊连北/东/图书馆/解构室/高塔', st.locations['04250'].links.join(','), '04248,04249,04251,04254,04255');
eq('解构室连东/西/实验室', st.locations['04254'].links.join(','), '04249,04250,04253');
eq('高塔只连西侧走廊', st.locations['04255'].links.join(','), '04250');

/* 核心组张数。 */
const quantities = {};
SC().encounters.forEach((c) => { quantities[c.cardId || c.id] = (quantities[c.cardId || c.id] || 0) + 1; });
eq('大图书馆看守 x2', quantities['04257'], 2);
eq('异形科学家 x2', quantities['04258'], 2);
eq('异形学者 x3', quantities['04259'], 3);
eq('异形威压 x3', quantities['04260'], 3);
eq('残酷审讯 x3', quantities['04261'], 3);
eq('失落人性 x2', quantities['04262'], 2);
eq('囚禁之心 x2', quantities['04263'], 2);
eq('观察者 x2', quantities['01177'], 2);
eq('力量的赠礼 x2', quantities['01178'], 2);
eq('上锁的门 x2', quantities['01174'], 2);
eq('腐烂遗骸 x3', quantities['01163'], 3);
eq('恐惧冻结 x2', quantities['01164'], 2);
eq('不谐之声 x2', quantities['01165'], 2);
eq('冰寒墓穴 x2', quantities['01167'], 2);
eq('迷雾笼罩 x2', quantities['01168'], 2);

console.log('\n04237 City: ' + pass + ' passed / ' + fail + ' failed');
process.exit(fail ? 1 : 0);
