/* 04314《破碎永世》1:1 审计专项：卡面数值、生成/涌动、复仇动态关键词、枢纽毁灭汇总、
   04329 连锁毁灭、议程后台、探索连通、幕卡行动、04342 与 04341。 */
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
const newGame = (flags) => E.createInitial([], rng, { scenario: 'oa_04314', investigators: ['detective', 'scholar'], flags: flags || {} });
const SC = () => E.SCENARIOS.oa_04314;

/* 1. 卡面数值。 */
eq('04337 无形孽生 3 伤 3 恐', E.SCENARIO_FACTS['04337'].damage + '/' + E.SCENARIO_FACTS['04337'].horror, '3/3');
eq('04338 时间吞噬者 1 伤 1 恐', E.SCENARIO_FACTS['04338'].damage + '/' + E.SCENARIO_FACTS['04338'].horror, '1/1');
let st = newGame({ tfaYigFury: 0 });
let f = E.helpers.spawnEnemy(st, 'saFormless', '04324');
eq('无形孽生实例 3/3', f.damage + '/' + f.horror, '3/3');
let dev = E.helpers.spawnEnemy(st, 'saDevourer', '04324');
eq('时间吞噬者实例 1/1', dev.damage + '/' + dev.horror, '1/1');
let ich = E.helpers.spawnEnemy(st, 'saIchtaca', '04324');
eq('伊克塔卡 2 人局 12 生命', ich.maxHealth, 12);
let ale = E.helpers.spawnEnemy(st, 'saAlejandro', '04324');
eq('亚历杭德罗 2 人局 8 生命', ale.maxHealth, 8);

/* 2. 04338 生成最远的破碎/超维度地点。 */
st = newGame({ tfaYigFury: 0 });
st.locations['04327'].inPlay = true;
st.locations['04327'].links = ['04324'];
st.locations['04324'].links.push('04327');
st.locations['04330'].inPlay = true;
st.locations['04330'].links = ['04324', '04331'];
st.locations['04331'].inPlay = true;
st.locations['04331'].links = ['04330'];
st.inv.location = '04324';
dev = E.helpers.spawnEnemy(st, 'saDevourer', '04324');
eq('时间吞噬者生成在最远的破碎地点', dev.location, '04331');
eq('生成不算进入：未因此放线索', st.locations['04331'].clues, Number(SC().locations['04331'].clues) || 0);

/* 2b. 没有破碎/超维度地点 -> 涌动。 */
st = newGame({ tfaYigFury: 0 });
eq('无目标地点时涌入判定', !!SC().encounterSurge(st, st.inv, { key: 'saDevourer' }), true);
st.locations['04331'].inPlay = true;
eq('有目标地点时不涌动', !!SC().encounterSurge(st, st.inv, { key: 'saDevourer' }), false);

/* 2c. 进入破碎地点后放 1 线索。 */
const before = Number(st.locations['04331'].clues) || 0;
SC().hooks.enemyEnterLocation(st, { enemy: { cardId: '04338' }, location: st.locations['04331'] });
eq('时间吞噬者进入破碎地点：+1 线索', st.locations['04331'].clues, before + 1);
SC().hooks.enemyEnterLocation(st, { enemy: { cardId: '04338' }, location: st.locations['04327'] });
eq('进入异界地点不加线索', st.locations['04327'].clues, Number(SC().locations['04327'].clues));

/* 3. 04084 复仇动态关键词。 */
st = newGame({ tfaYigFury: 0 });
st.locations['04327'].inPlay = true;
let serpent = E.helpers.spawnEnemy(st, 'tfaSerpentYoth', '04327');
eq('0 复仇：无反击', !!serpent.retaliate, false);
st.vengeance = 1; E.helpers.refreshVengeanceEnemies(st);
eq('1 复仇：获得反击', !!serpent.retaliate, true);
eq('1 复仇：仍无猎手', !!serpent.hunter, false);
st.vengeance = 2; E.helpers.refreshVengeanceEnemies(st);
eq('2 复仇：获得猎手', !!serpent.hunter, true);
st.vengeance = 3; E.helpers.refreshVengeanceEnemies(st);
eq('3 复仇：减伤 1', serpent.damageReduction, 1);
let dealt = E.helpers.damageEnemy(st, serpent, 2);
eq('3 复仇：2 伤实际 1 伤', dealt, 1);

/* 3b. 04083 每 1 复仇 +1 战力。 */
let brood = E.helpers.spawnEnemy(st, 'tfaBrood', '04327');
st.vengeance = 2; E.helpers.refreshVengeanceEnemies(st);
eq('伊格子嗣 2 复仇战力 4', brood.fight, 4);

/* 4. 04337 战力/闪避统计枢纽每张卡的毁灭。 */
st = newGame({ tfaYigFury: 0 });
st.locations['04324'].doom = 1;
f = E.helpers.spawnEnemy(st, 'saFormless', '04324');
const cult4 = E.helpers.spawnEnemy(st, 'tfaCultist', '04324');
cult4.doom = 2;
SC().hooks.turnStart(st);
eq('无形孽生战力 2+1+2', f.fight, 5);
eq('无形孽生闪避 2+1+2', f.evade, 5);

/* 5. 04328 隐匿 = 1 + 该地点每张卡的毁灭。 */
st = newGame({ tfaYigFury: 0 });
st.locations['04328'].inPlay = true;
st.locations['04328'].doom = 1;
let cult = E.helpers.spawnEnemy(st, 'tfaCultist', '04328');
cult.doom = 2;
SC().hooks.turnStart(st);
eq('拉莱耶海岸隐匿 1+1+2', st.locations['04328'].shroud, 4);

/* 6. 04329 邪教徒被放毁灭后连锁 +1。 */
st = newGame({ tfaYigFury: 0 });
st.locations['04329'].inPlay = true;
cult = E.helpers.spawnEnemy(st, 'tfaCultist', '04329');
cult.doom = 0;
E.helpers.placeEnemyDoom(st, cult, 1);
eq('不可见之城：1 毁灭变 2', cult.doom, 2);
const other = E.helpers.spawnEnemy(st, 'tfaCultist', '04327');
E.helpers.placeEnemyDoom(st, other, 1);
eq('其它地点不连锁', other.doom, 1);

/* 7. 议程 1 后台：洗回弃牌堆 + 无形孽生 + 卡入胜利区复仇 1。 */
st = newGame({ tfaYigFury: 0 });
st.encounter.discard.push({ id: '04090', key: 'x', quantity: 1 });
const deckBefore = st.encounter.deck.length;
E.helpers.advanceAgenda(st);
eq('议程 1：弃牌堆洗回牌库', st.encounter.discard.length, 0);
ok('议程 1：牌库数量含洗回', st.encounter.deck.length >= deckBefore);
eq('议程 1：无形孽生在枢纽', st.enemies.some((e) => e.cardId === '04337' && e.location === '04324'), true);
eq('议程 1：进入胜利区复仇 1', st.vengeance, 1);
eq('议程 1：卡在胜利区', (st.victoryDisplay || []).some((v) => v.id === '04315'), true);

/* 8. 议程 2 后台：无形孽生在场上放 2 毁灭。 */
st = newGame({ tfaYigFury: 0 });
E.helpers.advanceAgenda(st); /* 1 -> 2，生成无形孽生 */
const nexusDoom = Number(st.locations['04324'].doom) || 0;
E.helpers.advanceAgenda(st); /* 2 -> 3 */
eq('议程 2：枢纽 +2 毁灭', Number(st.locations['04324'].doom), nexusDoom + 2);

/* 9. 第二幕后台：每名调查员取走弃牌堆最上方妖术。 */
st = newGame({ tfaYigFury: 0 });
st.act.stage = 2;
const hexA = '04339';
st.encounter.discard = [{ id: hexA, key: 'h1', quantity: 1 }, { id: hexA, key: 'h2', quantity: 1 }];
SC().hooks.actAdvanced(st, { from: 2 });
const hexInDeck = (st.explorationDeck || []).filter((x) => x.kind === 'treachery' && x.id === hexA).length;
eq('两名调查员各洗 1 张妖术', hexInDeck, 2);
eq('妖术从弃牌堆取走', st.encounter.discard.filter((c) => c.id === hexA).length, 0);

/* 10. 探索连通：枢纽不能探索到破碎地点。 */
st = newGame({ tfaYigFury: 0 });
st.explorationDeck = [{ kind: 'location', id: '04331' }];
E.act(st, { type: 'explore' }, st.inv.id, rng);
eq('枢纽探索到破碎地点：不相连', st.locations['04331'].inPlay, false);
eq('不相连的地点放回探索牌库', st.explorationDeck.some((x) => x.id === '04331'), true);
/* 口袋才能探索到破碎地点。 */
st = newGame({ tfaYigFury: 0 });
st.locations['04330'].inPlay = true;
st.locations['04330'].links = ['04324', '04331'];
st.locations['04324'].links.push('04330');
st.players.forEach((p) => { p.location = '04330'; });
st.explorationDeck = [{ kind: 'location', id: '04331' }];
E.act(st, { type: 'explore' }, st.inv.id, rng);
eq('口袋探索到破碎地点：入场', st.locations['04331'].inPlay, true);
eq('探索后移动到该地点', st.inv.location, '04331');

/* 11. 04320 幕卡行动：从牌库找遗物并洗牌。 */
st = newGame({ tfaRelicFound: true, tfaForgedOwnPath: true });
st.act.stage = 3;
st.inv.deck.push('04303');
st.inv.deck = st.inv.deck.filter((id, i, arr) => id !== '04303' || arr.indexOf(id) === i);
const handBefore = st.inv.hand.length;
E.act(st, { type: 'actAbility' }, st.inv.id, rng);
eq('幕行动找回遗物入手', st.inv.hand.indexOf('04303') >= 0, true);
eq('牌库不再有该卡', st.inv.deck.indexOf('04303'), -1);
eq('手牌 +1', st.inv.hand.length, handBefore + 1);

/* 12. 04321 幕卡行动：无线索才能附地。 */
st = newGame({ tfaRelicFound: true });
st.act.stage = 4;
st.players.forEach((p) => { p.location = '04334'; });
st.locations['04334'].inPlay = true;
st.locations['04334'].clues = 1;
st.inv.stats.will = 8;
let rAct = E.act(st, { type: 'actAbility' }, st.inv.id, rng);
eq('有线索时不能附地', rAct.ok, false);
st.locations['04334'].clues = 0;
rAct = E.act(st, { type: 'actAbility' }, st.inv.id, rng);
eq('无线索时可附地', rAct.ok, true);

/* 13. 04342 蔓延黑暗：生命加成与双行动弃掉。 */
st = newGame({ tfaYigFury: 0 });
f = E.helpers.spawnEnemy(st, 'saFormless', '04324');
E.helpers.runEncounterEffect('saCreepingDarkness', st, { id: '04342' }, rng, st.inv);
eq('蔓延黑暗计数', st.flags.saCreepingDarkness, 1);
eq('蔓延黑暗毁灭计入枢纽', st.flags.saCreepingDarknessDoom, 1);
eq('无形孽生生命 10+2', f.maxHealth, 12);
const ab = SC().locationAbilityFor(st, st.locations['04324'], st.inv);
eq('枢纽出现双行动按钮', !!ab && ab.cost, 2);
st.inv.assets = ['01020'];
ab.use(st, st.inv);
eq('弃掉蔓延黑暗', st.flags.saCreepingDarkness, 0);
eq('生命加成复原', f.maxHealth, 10);

/* 14. 04341 时间侵蚀：承伤资产洗回牌库。 */
st = newGame({ tfaYigFury: 0 });
st.players.forEach((p) => { p.location = '04331'; });
st.locations['04331'].inPlay = true;
const p0 = st.inv;
p0.soakAssets = [{ id: '01020', name: '测试资产', health: 1, healthMax: 1, sanity: 0, sanityMax: 0 }];
p0.assets = ['01020'];
const deckCount = p0.deck.filter((x) => x === '01020').length;
E.helpers.takeDamage(st, p0, 2, { shuffleSoak: true });
eq('承伤资产回到牌库', p0.deck.filter((x) => x === '01020').length, deckCount + 1);
eq('承伤资产离开场', p0.soakAssets.length, 0);

/* 15. 探索牌库初始 3 异界 + 3 妖术；破碎 6 张放在一边。 */
st = newGame({ tfaYigFury: 0 });
eq('探索牌库 6 张', st.explorationDeck.length, 6);
eq('破碎地点开局不在场', ['04331', '04332', '04333', '04334', '04335', '04336'].every((id) => st.locations[id].inPlay === false), true);

/* 16. 04334 纳克特城 / 04335 瓦卢西亚：标记可来自封印在卡牌上。 */
st = newGame({ tfaYigFury: 0 });
st.locations['04334'].inPlay = true;
st.locations['04334'].clues = 3;
st.inv.location = '04334';
st.inv.actions = 3;
st.inv.clues = 0;
st.chaos = (st.chaos || []).filter((t) => t !== 'tablet');
st.sealedTokens = [{ token: 'tablet' }, { token: 'tablet' }];
eq('袋中+封印共 2 石碑不能发动', E.act(st, { type: 'locationAbility', slot: 0 }, st.inv.id, rng).ok, false);
st.sealedTokens.push({ token: 'tablet' });
eq('封印 3 石碑可发动纳克特城', E.act(st, { type: 'locationAbility', slot: 0 }, st.inv.id, rng).ok, true);
eq('纳克特城线索全部拿走', st.inv.clues, 3);
eq('纳克特城线索清零', st.locations['04334'].clues, 0);

st = newGame({ tfaYigFury: 0 });
st.locations['04335'].inPlay = true;
st.inv.location = '04335';
st.inv.actions = 3;
st.inv.damage = 3;
st.inv.horror = 3;
st.chaos = (st.chaos || []).filter((t) => t !== 'cultist');
st.sealedTokens = [{ token: 'cultist' }, { token: 'cultist' }, { token: 'cultist' }];
eq('封印 3 信徒可发动瓦卢西亚', E.act(st, { type: 'locationAbility', slot: 0 }, st.inv.id, rng).ok, true);
eq('瓦卢西亚治疗 2 伤 2 恐', st.inv.damage + '/' + st.inv.horror, '1/1');

console.log('\n04314 审计专项: ' + pass + ' passed / ' + fail + ' failed');
process.exit(fail ? 1 : 0);
