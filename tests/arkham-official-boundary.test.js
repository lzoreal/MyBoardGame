/* The Forgotten Age 04161《界限彼端》：18 地点、覆盖、探索牌库、六套遭遇组、3a 与结局。 */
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
const newGame = (flags) => E.createInitial([], rng, { scenario: 'oa_04161', investigators: ['detective'], flags: flags || {} });
const choose = (st, choice) => E.act(st, { type: 'choose', choice: choice }, st.inv.id, rng);
const advAct = (st) => E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
const locAb = (st) => E.act(st, { type: 'locationAbility' }, st.inv.id, rng);
const setDeckFor = (st, cardId) => {
  st.explorationDeck = st.explorationDeck.filter((x) => x.id !== cardId);
  st.explorationDeck.unshift({ kind: 'location', id: cardId });
};
const fillHand = (st, n) => { st.inv.hand = []; for (let i = 0; i < n; i++) st.inv.hand.push('11064'); };
const exploreAt = (st, node, card, handN, resources) => {
  st.inv.location = node;
  st.inv.actions = 3;
  st.inv.resources = resources == null ? 10 : resources;
  fillHand(st, handN == null ? 8 : handN);
  setDeckFor(st, card);
  const res = locAb(st);
  if (st.pendingChoice && st.pendingChoice.id === 'bb_cathedral') return choose(st, 'explore');
  if (st.pendingChoice && st.pendingChoice.id === 'bb_coyoacan') return choose(st, 'damage');
  return res;
};

let st = newGame();
eq('04161 已注册', !!E.SCENARIOS.oa_04161, true);
eq('场景名', E.SCENARIOS.oa_04161.name, '界限彼端');
eq('18 张地点数据', Object.keys(E.SCENARIOS.oa_04161.locations).length, 18);
eq('开局 6 个现代地点', Object.keys(st.locations).length, 6);
eq('开局全部在现代地点', Object.keys(st.locations).every((id) => !st.locations[id].ancient), true);
eq('起点索卡洛', st.inv.location, 'bb_zocalo');
eq('开局要求选择索卡洛/科约阿坎', /^bb_start:/.test(st.pendingChoice && st.pendingChoice.id), true);
eq('首幕 04165', st.act.cardId, '04165');
eq('首议程 04162 / 毁灭 8', st.agenda.cardId + ':' + st.agenda.max, '04162:8');
eq('探索牌库 16 张', st.explorationDeck.length, 16);
eq('默认路线 neither', st.flags.bbRoute, 'neither');
eq('默认遭遇牌库 22 张', st.encounter.deck.length, 22);
eq('官方混乱袋 11 枚', st.chaos.length, 11);
eq('混乱袋双邪教徒', st.chaos.filter((x) => x === 'cultist').length, 2);
eq('未与伊塔卡结盟起手 3 张', st.inv.hand.length, 3);
let r = choose(st, 'coyoacan');
eq('选择科约阿坎', st.inv.location, 'bb_coyoacan');
eq('选择被消费', st.pendingChoice, null);

/* 两位调查员各自选起点。 */
st = E.createInitial([], rng, { scenario: 'oa_04161', investigators: ['detective', 'daisy'] });
const p0 = st.players[0].id, p1 = st.players[1].id;
eq('两人开局逐人选点', /^bb_start:/.test(st.pendingChoice.id), true);
r = choose(st, 'coyoacan');
eq('第一人去了科约阿坎', st.players[0].location, 'bb_coyoacan');
eq('轮到第二人', /^bb_start:/.test(st.pendingChoice && st.pendingChoice.id), true);
r = choose(st, 'zocalo');
eq('第二人去了索卡洛', st.players[1].location, 'bb_zocalo');
eq('两人选完清空选择', st.pendingChoice, null);
eq('场景 1 进度 0/1', E.SCENARIOS.oa_04161.actProgress(st).text, '0 / 1');
st.act.stage = 2; st.act.cardId = '04166';
eq('场景 2 显示清空古地', E.SCENARIOS.oa_04161.actProgress(st).text, '已清空古地 0 / 6');

/* 地图连接与符号。 */
eq('神庙遗迹连索卡洛/科约阿坎', st.locations.bb_temple.links.length, 2);
eq('索卡洛连 4 个地点', st.locations.bb_zocalo.links.length, 4);
eq('索卡洛符号绿色菱形', st.locations.bb_zocalo.symbol, 'green');
eq('神庙遗迹符号金色圆环', st.locations.bb_temple.symbol, 'gold');

/* 三条战役路线的遭遇组。 */
st = newGame({ tfaIchtacaAllied: true });
eq('伊塔卡路线', st.flags.bbRoute, 'ichtaca');
eq('伊塔卡路线遭遇 24 张', st.encounter.deck.length, 24);
ok('含兄弟会异教徒', st.encounter.deck.some((c) => c.key === 'bbBrotherhood'));
ok('含祭司', st.encounter.deck.some((c) => c.key === 'bbAcolyte'));
ok('含密会巫师', st.encounter.deck.some((c) => c.key === 'bbWizard'));
eq('结盟后起手 5 张', st.inv.hand.length, 5);
st = newGame({ tfaAlejandroRescued: true });
eq('亚历山卓路线', st.flags.bbRoute, 'alejandro');
eq('亚历山卓路线遭遇 21 张', st.encounter.deck.length, 21);
ok('含伊格的獠牙', st.encounter.deck.some((c) => c.key === 'bbFang'));
ok('含埃兹特里的守卫者', st.encounter.deck.some((c) => c.key === 'bbGuardian'));
eq('获救后 +2 资源', st.inv.resources, 7);

/* 神庙遗迹：2 行动探索、覆盖、蛇类入场强制、场景 1 推进。 */
st = newGame();
choose(st, 'zocalo');
r = exploreAt(st, 'bb_temple', '04174', 8, 10);
eq('神庙探索成功', r.ok, true);
eq('神庙被 04174 覆盖', st.locations.bb_temple.cardId, '04174');
eq('古代地点名称', st.locations.bb_temple.name, '大神庙');
eq('每人 1 线索', st.locations.bb_temple.clues, 1);
eq('探索花 2 行动', st.inv.actions, 1);
ok('保留现代地点在下方', !!st.bbUnder.bb_temple);
eq('下方仍是神庙遗迹', st.bbUnder.bb_temple.cardId, '04168');
ok('入场强制生成蛇类', st.enemies.some((e) => e.key === 'bbSerpent'));
eq('场景 1 自动推进到场景 2', st.act.cardId, '04166');
eq('场景 1 背面意志(4)已结算', !!st.lastTest, true);

/* 不匹配符号：放一边并继续抽，成功后洗回探索牌库。 */
st = newGame(); choose(st, 'zocalo');
st.inv.location = 'bb_temple'; st.inv.actions = 3;
st.explorationDeck = [{ kind: 'location', id: '04176' }, { kind: 'location', id: '04174' }];
r = locAb(st);
eq('跳过红色方形后覆盖', st.locations.bb_temple.cardId, '04174');
eq('不匹配地点已洗回', st.explorationSetAside.length, 0);

/* 六个现代地点的不同探索条件。 */
st = newGame(); choose(st, 'zocalo');
st.inv.location = 'bb_cathedral'; st.inv.actions = 3; fillHand(st, 5); setDeckFor(st, '04176');
r = locAb(st);
eq('大都会教堂手牌<6 只能祈祷', r.ok, true);
eq('祈祷选项唯一', st.pendingChoice.options.length, 1);
r = choose(st, 'pray');
eq('祈祷受 1 恐惧', st.inv.horror, 1);
eq('祈祷抽 2 张', st.inv.hand.length, 7);
st = newGame(); choose(st, 'zocalo');
st.inv.location = 'bb_cathedral'; st.inv.actions = 3; fillHand(st, 7); setDeckFor(st, '04176');
r = locAb(st);
eq('手牌 7 提供探索选项', st.pendingChoice.options.length, 2);
r = choose(st, 'explore');
eq('大都会教堂被 04176 覆盖', st.locations.bb_cathedral.cardId, '04176');
eq('直接伤害 1 点绕开资产', st.inv.damage, 1);

st = newGame(); choose(st, 'zocalo');
st.chaos = ['auto']; st.inv.location = 'bb_park'; st.inv.actions = 3;
setDeckFor(st, '04178');
r = locAb(st);
eq('公园意志失败不探索', st.locations.bb_park.cardId, '04170');
eq('公园失败受 1 恐惧', st.inv.horror, 1);
st.chaos = ['0'];
r = exploreAt(st, 'bb_park', '04178', 8, 10);
eq('公园意志成功探索', st.locations.bb_park.cardId, '04178');

st = newGame(); choose(st, 'zocalo');
st.inv.location = 'bb_zocalo'; st.inv.actions = 3;
const cheap = Object.keys(E.CARDS).filter((id) => (E.CARDS[id].type === 'asset' && (Number(E.CARDS[id].cost) || 0) <= 1)).slice(0, 3);
st.inv.hand = cheap;
setDeckFor(st, '04180');
r = locAb(st);
eq('索卡洛手牌总费用不足拒绝', r.ok, false);
st = newGame(); choose(st, 'zocalo');
r = exploreAt(st, 'bb_zocalo', '04180', 8, 10);
eq('索卡洛费用足够探索', r.ok, true);
eq('索卡洛覆盖运河', st.locations.bb_zocalo.cardId, '04180');
eq('运河入场多 1 线索', st.locations.bb_zocalo.clues, 2);
eq('运河敌人闪避 +2', st.locations.bb_zocalo.enemyEvadeBonus, 2);

st = newGame(); choose(st, 'zocalo');
st.inv.location = 'bb_xochimilco';
const beforeRes = st.inv.resources;
r = E.act(st, { type: 'resource' }, st.inv.id, rng);
eq('霍奇米尔科不能获得资源', r.ok, false);
// 验证探索花 3 资源。
st.inv.actions = 3; st.inv.resources = 10; setDeckFor(st, '04182');
r = locAb(st);
eq('霍奇米尔科探索花 3 资源', st.inv.resources, 7);
eq('霍奇米尔科覆盖湖', st.locations.bb_xochimilco.cardId, '04182');

st = newGame(); choose(st, 'zocalo');
st.inv.damage = 0; st.inv.horror = 0;
r = exploreAt(st, 'bb_coyoacan', '04184', 8, 10);
eq('科约阿坎探索受 1 伤害', st.inv.damage, 1);
eq('圣林 04184 覆盖', st.locations.bb_coyoacan.cardId, '04184');
eq('圣林入场弃牌库顶 10', st.inv.discard.length >= 10, true);

/* 古代地点动态数值与行动。 */
st.locations.bb_temple.cardId = '04168';
const sc = E.SCENARIOS.oa_04161;
const sh76 = sc.shroudModifier(st, st.inv, { cardId: '04176' }, 3);
st.inv.damage = 6;
eq('04176 生命≤3 时隐蔽 -2', sc.shroudModifier(st, st.inv, { cardId: '04176' }, 3), 1);
st.inv.damage = 0;
st.inv.assets = ['01020', '01021'];
eq('04185 每件资产隐蔽 -1', sc.shroudModifier(st, st.inv, { cardId: '04185' }, 6), 4);
eq('04185 打牌费用 +2', sc.cardCostModifier(st, st.inv, { cost: 1 }, { cardId: '04185' }), 2);

/* 04177 / 04178 / 04184 的古代地点行动。 */
st = newGame(); choose(st, 'zocalo');
st.locations.bb_cathedral = Object.assign(st.locations.bb_cathedral, { ancient: true, cardId: '04177', name: '特诺奇蒂特兰神庙', clues: 2, shroud: 2 });
st.inv.location = 'bb_cathedral'; st.inv.actions = 3;
st.enemies = [{ id: 99, key: 'bbHand', name: '兄弟会之手', health: 2, location: 'bb_cathedral', doom: 0 }];
r = locAb(st);
eq('04177 要求选择敌人', st.pendingChoice && st.pendingChoice.id, 'bb_04177');
choose(st, 'enemy:99');
eq('04177 给敌人 1 毁灭', st.enemies[0].doom, 1);
eq('04177 发现 2 线索', st.inv.clues, 2);
eq('04177 本轮已用', !!st.flags['bb_ab_04177_1'], true);

st.locations.bb_cathedral.cardId = '04178';
st.locations.bb_cathedral.clues = 3;
st.inv.clues = 0; st.inv.actions = 3; fillHand(st, 3);
r = locAb(st);
eq('04178 弃 3 手牌', st.inv.hand.length, 0);
eq('04178 发现 2 线索', st.inv.clues, 2);

st.locations.bb_cathedral.cardId = '04184'; st.inv.deck = []; st.inv.actions = 3; st.inv.clues = 0;
st.locations.bb_cathedral.clues = 3;
r = locAb(st);
eq('04184 空牌库发现全部线索', st.inv.clues, 3);
st.inv.deck = ['01020'];
r = locAb(st);
eq('04184 牌库非空拒绝', r.ok, false);

/* 帕德玛：重整封锁古代地点线索；攻击后的强制。 */
st = newGame(); choose(st, 'zocalo');
st.locations.bb_temple.cardId = '04174'; st.locations.bb_temple.ancient = true; st.locations.bb_temple.clues = 1;
st.enemies = [{ id: 1, key: 'bbPadma', name: '帕德玛·阿姆丽塔', health: 3, location: 'bb_temple', exhausted: false, padma: true, damage: 0, horror: 0, engaged: true }];
st.inv.location = 'bb_temple'; st.inv.actions = 3;
r = E.act(st, { type: 'investigate' }, st.inv.id, rng);
eq('帕德玛重整时不能发现古代线索', r.ok, false);
st.enemies[0].exhausted = true;
st.chaos = ['0']; st.inv.stats.int += 10;
r = E.act(st, { type: 'investigate' }, st.inv.id, rng);
eq('帕德玛横置后可调查', r.ok, true);
eq('古代线索被拿取', st.inv.clues, 1);
st.inv.stats.int -= 10;

st.enemies[0].exhausted = false; st.inv.clues = 1; st.inv.horror = 0;
r = E.act(st, { type: 'endTurn' }, st.inv.id, rng);
eq('帕德玛攻击后有线索翻毁灭', st.inv.clues, 0);
eq('毁灭 +1', st.agenda.doom, 2);
st.inv.clues = 0; st.inv.horror = 0;
// 重置并再攻击一次，验证无线索 3 恐惧。
st.phase = 'investigation'; st.inv.turnDone = false; st.active = 0; st.inv.actions = 3;
st.enemies[0].exhausted = false; st.enemies[0].engaged = true; st.inv.location = 'bb_temple';
r = E.act(st, { type: 'endTurn' }, st.inv.id, rng);
eq('帕德玛无线索时 3 恐惧', st.inv.horror, 3);

/* 恶蛇关键词与中毒。 */
st = newGame(); choose(st, 'zocalo');
st.locations.bb_park.cardId = '04178'; st.locations.bb_park.ancient = true; st.locations.bb_park.clues = 1;
st.enemies = [{ id: 2, key: 'bbSerpent', name: '特诺奇蒂特兰恶蛇', health: 5, location: 'bb_park', serpent: true, damage: 1, horror: 1, engaged: true }];
sc.hooks.enemyPhaseStart(st);
eq('有线索时恶蛇反击', st.enemies[0].retaliate, true);
eq('有线索时恶蛇警戒', st.enemies[0].alert, true);
st.locations.bb_park.clues = 0; sc.hooks.enemyPhaseStart(st);
eq('最后线索后恶蛇猎手', st.enemies[0].hunter, true);
st.inv.location = 'bb_park'; st.inv.damage = 0; st.inv.horror = 0; st.inv.poisoned = false;
st.enemies[0].exhausted = false;
E.act(st, { type: 'endTurn' }, st.inv.id, rng);
eq('恶蛇造成伤害后中毒', st.inv.poisoned, true);
ok('中毒弱点进入威胁区', (st.inv.threats || []).some((t) => t.cardId === '04102'));

/* 兄弟会之手：封锁相邻地点行动；最后一个线索 +1 毁灭。 */
st = newGame(); choose(st, 'zocalo');
st.inv.location = 'bb_temple'; st.inv.actions = 3; setDeckFor(st, '04174');
st.enemies = [{ id: 3, key: 'bbHand', name: '兄弟会之手', health: 2, location: 'bb_zocalo', handOfBrotherhood: true, exhausted: false, engaged: false }];
r = locAb(st);
eq('兄弟会之手封锁相邻地点行动', r.ok, false);
st.enemies[0].exhausted = true;
r = locAb(st);
eq('横置后恢复行动', r.ok, true);
st.enemies[0].exhausted = false;
st.locations.bb_temple.clues = 1; st.locations.bb_temple.ancient = true; st.inv.clues = 0; st.chaos = ['0']; st.inv.stats.int += 10;
E.act(st, { type: 'investigate' }, st.inv.id, rng);
eq('古代最后线索被发现 +1 毁灭', st.enemies[0].doom, 1);

/* 六地点无线索：场景 2 背面 -> 3a。 */
st = newGame(); choose(st, 'zocalo');
const six = [['bb_temple', '04174'], ['bb_cathedral', '04176'], ['bb_park', '04178'], ['bb_zocalo', '04180'], ['bb_xochimilco', '04182'], ['bb_coyoacan', '04184']];
six.forEach(([node, card]) => { st.inv.damage = 0; st.inv.horror = 0; exploreAt(st, node, card, 8, 10); });
for (const [node] of six) st.locations[node].clues = 0;
r = advAct(st);
eq('场景 2 推进成功', r.ok, true);
eq('切换到场景 3a 04167', st.act.cardId, '04167');
eq('议程 3a 04164 / 6 毁灭', st.agenda.cardId + ':' + st.agenda.max, '04164:6');
eq('场景 3a 目标 2 线索/人', st.act.clues, 2);
ok('帕德玛在大神庙', st.enemies.some((e) => e.padma && e.location === 'bb_temple'));
eq('六个无线索古代地点 +2 经验/处', st.victoryXp, 12);
eq('路径计数 6', st.flags.bbPaths, 6);

/* 击败帕德玛 -> R1；X>=3 记录伊塔卡信任。 */
st.enemies = st.enemies.filter((e) => e.padma);
const padma = st.enemies.find((e) => e.padma);
padma.health = 1; st.inv.location = padma.location; st.inv.actions = 3; st.chaos = ['0']; st.inv.stats.combat += 10;
r = E.act(st, { type: 'fight', enemy: padma.id }, st.inv.id, rng);
eq('击败帕德玛进入 R1', st.pendingResolution && st.pendingResolution.choices[0], 'R1');
st.inv.stats.combat -= 10;
r = E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng);
eq('R1 结算', r.ok, true);
eq('X>=3 记录伊塔卡信任', st.flags.tfaIchtacaConfidence, true);

/* 议程 2 -> 3a；议程 3a -> R2。 */
st = newGame(); choose(st, 'zocalo');
st.agenda.stage = 2; st.agenda.cardId = '04163'; st.agenda.max = 5; st.agenda.doom = 4;
E.helpers.addDoom(st, 1);
eq('议程 2 推进到 3a', st.agenda.cardId, '04164');
eq('议程 3a 毁灭重置 0', st.agenda.doom, 0);
eq('议程 2 推进同时切场景 3a', st.act.cardId, '04167');
st.agenda.doom = 5;
E.helpers.addDoom(st, 1);
eq('议程 3a 到 6 进入 R2', st.pendingResolution && st.pendingResolution.choices[0], 'R2');

/* 遭遇牌：异时空之窗、时间线失稳、时间裂缝、困于时间。 */
st = newGame(); choose(st, 'zocalo');
st.locations.bb_temple.cardId = '04174'; st.locations.bb_temple.ancient = true; st.locations.bb_temple.clues = 1;
st.bbUnder.bb_temple = { id: 'bb_temple', cardId: '04168', name: '神庙遗迹', shroud: 4, clues: 0, symbol: 'gold', traits: '墨西哥城. 现代', x: 50, y: 14, links: ['bb_zocalo', 'bb_coyoacan'], inPlay: true, revealed: true };
st.explorationDeck = [];
E.helpers.runEncounterEffect('bbWindow', st, { name: '异时空之窗' }, rng, st.inv);
eq('异时空之窗给出古代地点+毁灭选项', st.pendingChoice.options.length, 2);
r = choose(st, 'loc:bb_temple');
eq('选择古代地点后恢复现代地点', st.locations.bb_temple.cardId, '04168');
eq('地点洗回探索牌库', st.explorationDeck.length, 1);

st.chaos = ['auto']; st.inv.damage = 0; st.inv.horror = 0; st.explorationDeck = [];
E.helpers.runEncounterEffect('bbTimeline', st, { name: '时间线失稳' }, rng, st.inv);
eq('时间线失稳失败 1 伤 1 恐', st.inv.damage + '/' + st.inv.horror, '1/1');
eq('时间线失稳洗回探索牌库', st.explorationDeck.some((x) => x.id === '04190'), true);

st.chaos = ['-2']; st.inv.actions = 3;
E.helpers.runEncounterEffect('bbTearInTime', st, { name: '时间裂缝' }, rng, st.inv);
eq('时间裂缝按失败差值失去行动', st.inv.actions, 1);

st.inv.assets = ['01020']; st.inv.deck = []; st.inv.hand = ['01020', '01020', '01020'];
E.helpers.runEncounterEffect('bbLostInTime', st, { name: '困于时间' }, rng, st.inv);
eq('困于时间把资产洗回牌库', st.inv.deck.indexOf('01020') >= 0, true);

/* 时间流/毒/邪教组的行为。 */
st = newGame(); choose(st, 'zocalo');
st.locations.bb_zocalo.doom = 0; st.inv.horror = 0;
E.helpers.runEncounterEffect('bbIllOmen', st, { name: '不祥之兆' }, rng, st.inv);
eq('不祥之兆要求选择地点', !!st.pendingChoice, true);
choose(st, 'loc:bb_zocalo');
eq('不祥之兆地点 +1 毁灭', st.locations.bb_zocalo.doom, 1);
eq('不祥之兆 1 恐惧', st.inv.horror, 1);

st.locations.bb_zocalo.doom = 0; st.inv.horror = 0;
E.helpers.runEncounterEffect('bbAncestralFear', st, { name: '先祖恐惧' }, rng, st.inv);
choose(st, 'doom');
eq('先祖恐惧选择毁灭', st.locations.bb_zocalo.doom, 1);
E.helpers.runEncounterEffect('bbAncestralFear', st, { name: '先祖恐惧' }, rng, st.inv);
choose(st, 'victory');
eq('先祖恐惧选择胜利区 +1 经验', st.victoryXp, 1);

st.enemies = [{ id: 4, key: 'bbBrotherhood', name: '兄弟会异教徒', health: 3, location: 'bb_zocalo', cultist: true, doom: 2, fight: 2, evade: 2, doomStatBonus: true, doomOnAttack: true, engaged: true }];
st.inv.location = 'bb_zocalo'; st.inv.actions = 3; st.chaos = ['0'];
const d0 = st.enemies[0].doom;
const e = st.enemies[0];
st.inv.stats.combat += 10;
E.act(st, { type: 'fight', enemy: st.enemies[0].id }, st.inv.id, rng);
eq('兄弟会异教徒进攻时 +1 毁灭', st.enemies[0].doom, d0 + 1);
ok('战斗值随毁灭提高', (Number(st.enemies[0].fight) || 0) >= 2);

/* 力量真言：不能调查、伤害归零。 */
st = newGame(); choose(st, 'zocalo');
st.inv.threats = [{ id: 7, cardId: '04097', name: '力量真言', type: 'discardActions', cost: 2 }];
st.locations.bb_zocalo.clues = 1; st.inv.clues = 0; st.inv.location = 'bb_zocalo'; st.inv.actions = 3;
st.enemies = [{ id: 5, key: 'bbHand', name: '带毁灭敌人', health: 2, location: 'bb_zocalo', doom: 1, fight: 2, evade: 2 }];
r = E.act(st, { type: 'investigate' }, st.inv.id, rng);
eq('力量真言禁止发现线索', r.ok, false);
st.inv.stats.combat += 10;
r = E.act(st, { type: 'fight', enemy: st.enemies[0].id }, st.inv.id, rng);
eq('力量真言使伤害归零', st.enemies[0].health, 2);
st.inv.stats.combat -= 10;

/* 毒蛇灾厄、毒蛇召来、毒性蔓延、毒箭。 */
st = newGame(); choose(st, 'zocalo');
E.helpers.runEncounterEffect('bbSnakescourge', st, { name: '毒蛇灾厄' }, rng, st.inv);
ok('毒蛇灾厄进入威胁区', st.inv.threats.some((t) => t.cardId === '04099'));
st.inv.turnDone = false; st.inv.actions = 3;
E.act(st, { type: 'endTurn' }, st.inv.id, rng);
eq('毒蛇灾厄轮末弃掉', st.inv.threats.some((t) => t.cardId === '04099'), false);
E.helpers.runEncounterEffect('bbSerpentsCall', st, { name: '毒蛇召来' }, rng, st.inv);
choose(st, 'poison');
eq('毒蛇召来选择中毒', st.inv.poisoned, true);
st.inv.damage = 0;
st.encounter = { deck: [], discard: [] };
E.helpers.runEncounterEffect('bbCreepingPoison', st, { name: '毒性蔓延' }, rng, st.inv);
eq('毒性蔓延对中毒者 1 伤害', st.inv.damage, 1);

st.inv.assets = ['01020'];
st.inv.assets = ['01020'];
st.inv.damage = 0;
// 01020 不是盟友；直接放一张盟友资产测试毒箭加成。
const ally = Object.keys(E.CARDS).find((id) => /盟友/.test(String((E.CARDS[id] || {}).traits || '')));
st.inv.assets = [ally];
E.helpers.runEncounterEffect('bbArrows', st, { name: '毒箭' }, rng, st.inv);
eq('毒箭有盟友时 2 伤害', st.inv.damage, 2);

/* 敌人与遭遇组计数（基础+路线总卡，含探索牌库的 4 张）。 */
st = newGame({ tfaIchtacaAllied: true });
const all = st.encounter.deck.concat(st.explorationDeck.filter((x) => x.kind === 'treachery'));
eq('伊塔卡路线总遭遇卡 28', all.length, 28);
ok('时间流 04090/04091 都在场', all.some((c) => c.id === '04090') && all.some((c) => c.id === '04091'));
ok('毒 04101 在遭遇牌库', st.encounter.deck.some((c) => c.id === '04101'));

console.log('\n=== ' + pass + ' 通过 / ' + fail + ' 失败 ===');
process.exit(fail ? 1 : 0);
