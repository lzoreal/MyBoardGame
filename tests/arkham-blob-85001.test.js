/* The Blob That Ate Everything / 吞噬万物 85001 手工化测试 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
[
  'arkham.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
  'arkham-official-all.js', 'arkham-official-blob.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_85001;
const H = E.helpers;

function fresh(ids) {
  return E.createInitial([], () => 0.25, { scenario: 'oa_85001', investigators: ids || ['daniela'] });
}
function active(s) { return Object.keys(s.locations).filter((id) => s.locations[id].inPlay !== false); }
function heart(s) { return (s.enemies || []).find((e) => e.key === 'blobHeart' && e.health > 0); }
function qz(s) { return ['85014', '85015', '85016', '85017', '85018', '85019', '85020']; }

const s = fresh();
const p = s.players[0];

ok('85001 已手工化', SC.fidelity === 'manual' && SC.name === '吞噬万物');
ok('剧本卡号属于 blob', SC.act[0].cardId === '85006' && SC.agenda[0].cardId === '85002');
ok('10 个地点在场、1 个隔离区移出', active(s).length === 10 && qz(s).indexOf(s.blobRemovedLocation) >= 0);
ok('陨石坑居中且连接 4 个内环', s.locations['85010'].links.length === 4
  && s.locations['85010'].links.every((id) => s.locations[id].inPlay !== false));
ok('研究营地与临时指挥部属于内环', s.locations['85010'].links.indexOf('85011') >= 0
  && s.locations['85010'].links.indexOf('85012') >= 0);
ok('临时指挥部为起始地点', s.players.every((x) => x.location === '85012'));
ok('1 人：总线索 2、总生命 15、对策 1', s.blobClueTarget === 2 && s.blobMaxHealth === 15 && s.blobCountermeasures === 1);
ok('混乱袋含 1 个古神印记与 1 个自动失败',
  s.chaos.filter((x) => x === 'elder_sign').length === 1 && s.chaos.filter((x) => x === 'auto').length === 1);
ok('遭遇牌库包含 10 张遭遇与 3 张软泥', s.encounter.deck.length === 14
  && s.encounter.deck.some((c) => c.name === '现实溶蚀')
  && s.encounter.deck.some((c) => c.name === '小软泥'));
ok('故事牌库 4 张尚未揭示', s.blobStoryDeck.length === 4 && !s.blobStoryCard);
ok('状态栏显示 8L-08 与总线索', SC.statusFor(s).some((x) => x.indexOf('8L-08 生命 15 / 15') === 0)
  && SC.statusFor(s).some((x) => x.indexOf('总线索 0 / 2') === 0));

/* 人数缩放与随机移除。 */
const s3 = fresh(['daniela', 'daisy', 'reporter']);
ok('3 人：总线索 6、总生命 45、对策 2', s3.blobClueTarget === 6 && s3.blobMaxHealth === 45 && s3.blobCountermeasures === 2);
ok('3 人：地点线索按人数缩放', s3.locations['85010'].clues === 6 && s3.locations['85018'].clues === 0);
ok('随机移除后剩余 10 个地点', active(s3).length === 10 && qz(s3).indexOf(s3.blobRemovedLocation) >= 0);

/* 第1幕：放置线索并暴露心脏。 */
p.clues = 3;
const useAct = SC.act[0].action.use(s, p);
ok('第1幕行动生成放线索选择', useAct.ok && s.pendingChoice && s.pendingChoice.id === 'blobActClues');
E.act(s, { type: 'choose', choice: '2' }, p.id, () => 0.25);
ok('放 2 线索后场景池达到目标', s.blobActClues === 2 && s.act.progress === 2 && p.clues === 1);
ok('本轮不会再允许同一调查员重复放置', SC.act[0].action.can(s, p) !== '');
H.runScenarioHook(s, 'roundEnd', {});
const h = heart(s);
ok('达到目标后推进到第2幕并生成脆弱心脏', s.act.stage === 2 && !!h && h.key === 'blobHeart');
ok('心脏生成在软泥污染的非陨石坑地点', h && h.location !== '85010' && /软泥污染/.test(String(s.locations[h.location].traits)));
ok('心脏 15 生命、庞大、反击、不可击败', h && h.health === 15 && h.massive && h.retaliate && h.cannotDefeat);
ok('第2幕进度显示心脏伤害', SC.actProgress(s).max === 15 && SC.actProgress(s).value === 0);

/* 心脏伤害双倍传给 8L-08，并受 15 上限。 */
h.damageTaken = 2; h.health = 13;
H.runScenarioHook(s, 'enemyDamaged', { enemy: h, inv: p });
ok('心脏受伤 2 点，8L-08 扣除 4 点', s.blobHealth === 11);
ok('心脏伤害上限为 15', SC.modifyEnemyDamage(s, p, h, 20) === 13);
h.damageTaken = 15; h.health = 0;
H.runScenarioHook(s, 'enemyDamaged', { enemy: h, inv: p });
ok('心脏总伤害封顶 15，累计扣除 30', s.blobHealth === 0 && s.pendingResolution && s.pendingResolution.choices[0] === 'R2');
s.blobHealth = 11; s.pendingResolution = null;

/* 第2幕结束：移除心脏、生成软泥、进入第3幕。 */
H.runScenarioHook(s, 'roundEnd', {});
ok('第2幕结束进入第3幕并移除心脏', s.act.stage === 3 && !heart(s));
ok('第2幕伤害转化为至少 1 个软泥', (s.enemies || []).some((e) => /软泥/.test(e.traits)));

/* 第3幕结束：填线索、抽第一章、循环回第1幕。 */
H.runScenarioHook(s, 'roundEnd', {});
ok('第3幕结束重置为第1幕', s.act.stage === 1 && s.act.cardId === '85006');
ok('第3幕结束抽取一张第一章', !!s.blobStoryCard && s.blobStoryDeck.length === 3);
ok('软泥污染地点补充 1/人线索', Object.keys(s.locations).some((id) => s.locations[id].inPlay !== false
  && /软泥污染/.test(String(s.locations[id].traits)) && (Number(s.locations[id].clues) || 0) > 0));
ok('第一章已放入故事资产/故事卡', (s.storyAssets || []).some((a) => a.key === 'blobStory'));
ok('状态栏显示第一章名称', SC.statusFor(s).some((x) => x.indexOf('第一章 ') === 0 && x.indexOf('85024') < 0));

/* 议程吞噬。 */
const consumedBefore = (s.blobConsumedLocations || []).length;
H.runScenarioHook(s, 'agendaAdvanced', { stage: 2 });
ok('议程1b 吞噬2个软泥污染地点', (s.blobConsumedLocations || []).length === consumedBefore + 2);
ok('议程1b 加入方体软泥与紧噬软泥', s.encounter.deck.some((c) => c.name === '方体软泥')
  && s.encounter.deck.some((c) => c.name === '紧噬软泥'));
const consumedMid = (s.blobConsumedLocations || []).length;
H.runScenarioHook(s, 'agendaAdvanced', { stage: 3 });
ok('议程2b 再吞噬2个地点', (s.blobConsumedLocations || []).length === consumedMid + 2);
ok('议程2b 加入两张软泥幽灵', s.encounter.deck.filter((c) => c.name === '软泥幽灵').length >= 2);
ok('吞噬后地点被移出地图', s.blobConsumedLocations.every((id) => s.locations[id].inPlay === false));

/* 团块X转化为8L-08伤害；第3幕失去团块。 */
const s2 = fresh();
const ooze = SC.spawnOoze(s2, '85039', '85010');
ooze.health = 0;
H.damageEnemy(s2, ooze, 99);
const hpAfterKill = s2.blobHealth;
ok('击败团块1软泥，8L-08 扣 1 点', hpAfterKill === 14);
const s4 = fresh();
s4.act.stage = 3;
const ooze3 = SC.spawnOoze(s4, '85039', '85010');
H.damageEnemy(s4, ooze3, 99);
ok('第3幕软泥失去团块X，不再伤害 8L-08', s4.blobHealth === 15 && ooze3.retaliate);

/* 地点能力。 */
p.clues = 2;
const research = SC.locationAbilitiesFor(s, s.locations['85011'], p).find((a) => /2线索/.test(a.label));
ok('研究营地有 2 线索换 1 对策能力', !!research);
research.use(s, p);
ok('研究营地 2 线索换 1 对策', p.clues === 0 && s.blobCountermeasures === 2);
const hq = SC.locationAbilitiesFor(s, s.locations['85012'], p).find((a) => /临时指挥部/.test(a.label));
ok('临时指挥部有对策行动', !!hq);
hq.use(s, p);
E.act(s, { type: 'choose', choice: 'res' }, p.id, () => 0.25);
ok('临时指挥部花 1 对策获得 5 资源', s.blobCountermeasures === 1 && p.resources >= 5);
const crater = SC.locationAbilitiesFor(s, s.locations['85010'], p).find((a) => /8L-08/.test(a.label));
ok('陨石坑有花费对策伤 8L-08 的能力', !!crater);
crater.use(s, p);
E.act(s, { type: 'choose', choice: 'blob' }, p.id, () => 0.25);
ok('陨石坑 1 对策造成 3 点 8L-08 伤害', s.blobHealth === 8);

/* 心脏快速 +2 战斗。 */
const s5 = fresh();
s5.act.stage = 2;
const h5 = H.spawnEnemy(s5, 'blobHeart', '85011');
s5.players[0].location = '85011';
h5.key = 'blobHeart'; h5.health = 15; h5.damageTaken = 0;
h5.massive = true; h5.cannotDefeat = true; h5.evade = 99; h5.fight = -2;
s5.players[0].clues = 1;
const fast = SC.locationAbilitiesFor(s5, s5.locations['85011'], s5.players[0]).find((a) => /心脏/.test(a.label));
ok('第2幕提供攻击心脏的快速能力', !!fast);
fast.use(s5, s5.players[0]);
ok('快速能力花 1 线索并设置 +2', s5.players[0].clues === 0 && s5.players[0].blobHeartBoost === true);

/* 遭遇效果。 */
const s6 = fresh();
H.runEncounterEffect('blob_cubic', s6, { key: 'x', name: '方体软泥' }, () => 0.25, s6.players[0]);
ok('方体软泥遭遇生成敌人', (s6.enemies || []).some((e) => String(e.cardId) === '85041'));
const s7 = fresh();
s7.players[0].hand = ['01001'];
H.runEncounterEffect('blob_infected', s7, { key: 'x', name: '“我中招了！”' }, () => 0.25, s7.players[0]);
ok('“我中招了！”成为威胁', s7.players[0].blobInfection && s7.players[0].blobInfection.resources === 0);

/* 结局。 */
const s8 = fresh();
SC.damageBlob(s8, 15, 'test');
ok('8L-08 生命归零进入 R2', s8.pendingResolution && s8.pendingResolution.choices[0] === 'R2');
const s9 = fresh();
s9.act.stage = 3;
s9.agenda.doom = 8;
s9.players.forEach((x) => { x.defeated = true; });
SC.onAllDefeated(s9);
ok('全员倒下进入 R1', s9.pendingResolution && s9.pendingResolution.choices[0] === 'R1');

/* 85044 现实溶蚀完整 52 行表。 */
const acidPairs = [
  ['elder_sign', 'skull', 'elder-skull'], ['elder_sign', 'tablet', 'elder-tablet'],
  ['elder_sign', '-1', 'elder-neg'], ['elder_sign', '0', 'elder-zero'], ['elder_sign', 'auto', 'elder-auto'],
  ['+1', 'skull', 'plus1-skull'], ['+1', 'tablet', 'plus1-tablet'], ['+1', '-1', 'plus1-neg'], ['+1', '0', 'plus1-zero'],
  ['0', '0', 'zero-zero'], ['0', 'skull', 'zero-skull'], ['0', 'cultist', 'zero-cultist'],
  ['0', 'tablet', 'zero-tablet'], ['0', 'elder_thing', 'zero-elder'], ['0', '-1', 'zero-neg1'],
  ['0', '-3', 'zero-neg3'], ['0', '-4', 'zero-neg4'], ['-1', 'skull', '-1-skull'],
  ['-1', 'cultist', '-1-cultist'], ['-1', 'tablet', '-1-tablet'], ['-1', 'elder_thing', '-1-elder'],
  ['-1', '-1', '-1-1'], ['-1', '-2', '-1-2'], ['-1', '-3', '-1-3'], ['-1', '-4', '-1-4'],
  ['-2', 'skull', '-2-skull'], ['-2', 'tablet', '-2-tablet'], ['-2', '-2', '-2-2'],
  ['-2', '-3', '-2-3'], ['-2', '-4', '-2-4'], ['-3', 'skull', '-3-symbol'], ['-3', '-4', '-3-4'],
  ['-4', 'skull', '-4-skull'], ['-4', 'tablet', '-4-tablet'], ['-4', '-4', '-4-4'],
  ['skull', 'skull', 'skull-skull'], ['skull', 'cultist', 'skull-cultist'], ['skull', 'tablet', 'skull-tablet'],
  ['skull', 'elder_thing', 'skull-elder'], ['cultist', 'cultist', 'cultist-cultist'],
  ['cultist', 'tablet', 'cultist-tablet'], ['cultist', 'elder_thing', 'cultist-elder'],
  ['tablet', 'tablet', 'tablet-tablet'], ['tablet', 'elder_thing', 'tablet-elder'],
  ['elder_thing', 'elder_thing', 'elder-elder'], ['auto', 'skull', 'auto-skull'],
  ['auto', 'tablet', 'auto-tablet'], ['auto', '+1', 'auto-plus1'], ['auto', '0', 'auto-zero'],
  ['auto', '-1', 'auto-neg1'], ['auto', '-2', 'auto-neg2'], ['auto', '-4', 'auto-neg4']
];
let acidBad = 0;
acidPairs.forEach(([a, b, key]) => { const r = SC.realityRow(a, b); if (!r || r.key !== key) acidBad++; });
ok('85044 现实溶蚀表覆盖 52 行组合', acidPairs.length === 52 && acidBad === 0);
let acidApplyErrors = 0;
acidPairs.forEach(([a, b]) => {
  const row = SC.realityRow(a, b);
  if (!row) return;
  const st = fresh();
  try { row.apply(st, st.players[0], () => 0.25, 0, SC.resolveReality); } catch (e) { acidApplyErrors++; console.log('  apply error ' + row.key + ': ' + e.message); }
});
ok('52 行现实溶蚀结算入口均可执行', acidApplyErrors === 0);

/* 现实溶蚀实际结算：吞噬最近的敌人。 */
const acidS = fresh();
const acidP = acidS.players[0];
const acidEnemy = SC.spawnOoze(acidS, '85039', acidP.location);
const elderSkull = SC.realityRow('elder_sign', 'skull');
const devoured = elderSkull.apply(acidS, acidP, () => 0.25, 0, SC.resolveReality);
ok('古神印记+骷髅吞噬最近的1个非精英敌人', devoured === true && !(acidS.enemies || []).some((e) => e === acidEnemy));
const autoNeg = SC.realityRow('auto', '-1');
autoNeg.apply(acidS, acidP);
ok('自动失败-1 使下一次检定自动失败', acidP.flags.nextSuccessFail === true);
const forcedFail = H.runTest(acidS, 'will', 1, () => 0.9, { inv: acidP });
ok('现实溶蚀的“成功的概念”实际令下一次检定失败', forcedFail === false && acidP.flags.nextSuccessFail === false);

/* 85032 威尔逊：弃牌来源、图标逐点结算。 */
const ws = fresh();
const wp = ws.players[0];
ws.blobStoryDeck = ['85024'];
SC.startStory(ws);
ws.blobBombs = [];
SC.finishStory(ws, 'bombsDefused', '炸弹已被清除。');
const wilson = (ws.storyAssets || []).find((a) => a.key === 'wilson');
ok('清除炸弹成功后威尔逊入场', !!wilson && wilson.controller === wp.id);
wilson.health = 2; wilson.exhausted = false;
wp.hand = ['10017'];
const wAct = SC.storyAbilityFor(ws, wilson, wp);
ok('威尔逊提供快速弃牌能力', !!wAct && wAct.cost === 0);
wAct.use(ws, wp);
ok('威尔逊弃牌时可选择手牌或牌堆顶', ws.pendingChoice && ws.pendingChoice.id === 'blobWilsonSource');
E.act(ws, { type: 'choose', choice: 'hand' }, wp.id, () => 0.25);
E.act(ws, { type: 'choose', choice: '0' }, wp.id, () => 0.25);
ok('威尔逊弃手牌：意志+1、战斗治愈1点伤害', wp.nextTestBonus === 1 && wilson.health === 3 && wp.hand.length === 0);
ok('威尔逊已消耗且弃牌进入弃牌堆', wilson.exhausted === true && wp.discard.indexOf('10017') >= 0);
wilson.exhausted = false;
wp.hand = []; wp.resources = 0; wp.discard = [];
SC.applyWilsonCard(ws, wp, wilson, '10027');
ok('威尔逊智力图标抽1张、敏捷图标获得1资源', wp.hand.length === 1 && wp.resources === 1);

/* 故事循环边界：旧资产清理、85023 再次抽到不卡死、牌库耗尽洗回。 */
const storyS = fresh();
const sp = storyS.players[0];
storyS.blobStoryDeck = ['85021'];
SC.startStory(storyS);
const oldChemist = (storyS.storyAssets || []).find((a) => a.key === 'chemist');
const oldAbductor = (storyS.enemies || []).find((e) => String(e.cardId) === '85036');
ok('85021 入场生成化学家与诱拐者', !!oldChemist && !!oldAbductor);
SC.finishStory(storyS, 'formulaIncomplete', '化学家被击败。');
storyS.blobStoryDeck = ['85024'];
SC.startStory(storyS);
ok('新第一章清理旧故事资产与旧敌人', !(storyS.storyAssets || []).some((a) => ['chemist', 'sample'].indexOf(a.key) >= 0)
  && !(storyS.enemies || []).some((e) => String(e.cardId) === '85036'));
ok('旧故事卡已从故事资产移除', !(storyS.storyAssets || []).some((a) => a.key === 'blobStory' && a.cardId === '85021'));

const m23 = fresh();
m23.blobStoryDeck = ['85023'];
SC.startStory(m23);
const leader23 = (m23.enemies || []).find((e) => String(e.cardId) === '85027');
SC.finishStory(m23, 'miGoSecretStolen', '软泥的秘密被窃取。');
ok('85023 失败保留全局米戈强化并清空当前故事', m23.blobMiGoBuff === true && !m23.blobStoryCard);
m23.blobStoryDeck = ['85023'];
SC.startStory(m23);
ok('再次抽到 85023 时按当前故事重置触发标记', m23.blobMiGoBuffThisStory === false && !!m23.blobStoryCard);
const leader23b = (m23.enemies || []).find((e) => String(e.cardId) === '85027');
if (leader23b) leader23b.health = 0;
SC.checkStoryTriggers(m23);
ok('85023 再次循环可正常以击退结束', !m23.blobStoryCard && (m23.blobStoryDiscard || []).indexOf('85023') >= 0);

const deckS = fresh();
deckS.blobStoryDeck = [];
deckS.blobStoryDiscard = ['85021', '85022', '85023', '85024'];
SC.startStory(deckS);
ok('故事牌库耗尽后洗回已结算的4个第一章', deckS.blobStoryDeck.length === 3 && deckS.blobStoryDiscard.length === 0
  && deckS.blobStoryHistory.length === 1);

console.log('\n结果：' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
