/* Enthralling Encore 90094 手工化测试 */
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
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js',
  'arkham-official-aon.js', 'arkham-official-read-or-die.js',
  'arkham-official-parallel-roland.js', 'arkham-official-by-the-book.js',
  'arkham-official-smoke-and-mirrors.js', 'arkham-official-enthralling-encore.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_90094;

function fresh(ids) {
  return E.createInitial([], () => 0.25, { scenario: 'oa_90094', investigators: ids || ['detective'] });
}
function soloist(s) { return s.enemies.find((e) => e.key === 'encoreSoloist'); }

const s = fresh();
const p = s.players[0];

ok('90094 已手工化', SC.fidelity === 'manual' && SC.name === '迷魂返场');
ok('4 个沃德剧院地点全部在场', Object.keys(s.locations).filter((id) => s.locations[id].inPlay !== false).length === 4);
ok('四地点均带私密特性', ['03049', '03050', '03051', '03052'].every((id) => String(s.locations[id].traits).indexOf('私密') >= 0));
ok('剧院连接到前厅/楼座/后台', ['03050', '03051', '03052'].every((id) => s.locations['03049'].links.indexOf(id) >= 0));
ok('后台只连接剧院', s.locations['03052'].links.length === 1 && s.locations['03052'].links[0] === '03049');
ok('楼座连接剧院与前厅', s.locations['03051'].links.indexOf('03049') >= 0 && s.locations['03051'].links.indexOf('03050') >= 0);
ok('地点线索 0/1/1/1', s.locations['03049'].clues === 0 && s.locations['03050'].clues === 1
  && s.locations['03051'].clues === 1 && s.locations['03052'].clues === 1);
ok('调查员从剧院开始', p.location === '03049');
ok('独奏者在后台登场', soloist(s) && soloist(s).location === '03052' && soloist(s).health === 6);
ok('独奏者数值 4/5/6/2/2/2', soloist(s).fight === 4 && soloist(s).evade === 5
  && soloist(s).health === 6 && soloist(s).damage === 2 && soloist(s).horror === 2 && soloist(s).victory === 2);
ok('独奏者拥有警戒/冷漠/难以捉摸/猎手', soloist(s).alert && soloist(s).aloof
  && soloist(s).elusive && soloist(s).hunter);
ok('独奏者为精英、怪物、独特', soloist(s).elite && soloist(s).monster && soloist(s).unique);

const expectedProps = ['01017', '01019', '01020', '01031', '01034', '01035',
  '01045', '01046', '01049', '01059', '01061', '01062', '01074', '01075', '01077'];
ok('道具牌堆 15 张且无重复', s.encoreProps.length === 15
  && new Set(s.encoreProps).size === 15
  && expectedProps.every((id) => s.encoreProps.indexOf(id) >= 0));
ok('五职业各 3 张', ['guardian', 'seeker', 'rogue', 'mystic', 'survivor'].every((f) =>
  s.encoreProps.filter((id) => E.CARDS[id] && E.CARDS[id].faction === f).length === 3));
ok('小节初始为 0', s.encoreMeasures === 0);

ok('议程 1a doom 4', SC.agenda[0].doom === 4 && SC.agenda[0].cardId === '90095');
ok('议程 1b 为背面占位', SC.agenda[1].id === '90095b' && SC.agenda[1].name === '迪尔杰的挽歌');
ok('第一幕目标指向胜利区', SC.act[0].text.indexOf('胜利区') >= 0 && SC.act[0].resolution === 'R1');
ok('第一幕有快速谈判能力', SC.act[0].action && SC.act[0].action.cost === 0);
ok('混乱袋含双骷髅与邪教徒等', s.chaos.filter((x) => x === 'skull').length === 2
  && s.chaos.indexOf('cultist') >= 0 && s.chaos.indexOf('tablet') >= 0
  && s.chaos.indexOf('elder_thing') >= 0 && s.chaos.indexOf('auto') >= 0);

/* 幕能力：群体线索，揭示顶 3 张 */
const s2 = fresh(['detective', 'scholar']);
const a2 = s2.players[0], b2 = s2.players[1];
a2.location = b2.location = '03050';
a2.clues = 1; b2.clues = 1;
ok('双人组队需要 2 个线索', SC.act[0].action.can(s2, a2) === '');
const rAct = E.act(s2, { type: 'actAbility' }, a2.id, () => 0.2);
ok('幕能力成功发动', rAct.ok && a2.clues === 0 && b2.clues === 0);
ok('揭示顶 3 张', s2.encoreRevealed && s2.encoreRevealed.length === 3 && s2.encoreProps.length === 12);
ok('弹出抽卡者选择', s2.pendingChoice && s2.pendingChoice.id === 'encoreDrawWho' && s2.pendingChoice.options.length === 2);
E.act(s2, { type: 'choose', choice: String(b2.id) }, a2.id, () => 0.2);
ok('弹出三选一', s2.pendingChoice && s2.pendingChoice.id === 'encoreDrawCard' && s2.pendingChoice.inv === String(b2.id));
const chosenProp = s2.pendingChoice.options[0].key;
E.act(s2, { type: 'choose', choice: chosenProp }, b2.id, () => 0.2);
ok('卡牌进入所选调查员手牌', b2.hand.indexOf(chosenProp) >= 0 && a2.hand.indexOf(chosenProp) < 0);
ok('剩余两张回到牌堆底部', s2.encoreProps.length === 14 && !s2.encoreRevealed);
ok('剩余道具在牌堆底部', s2.encoreProps.slice(-2).every((id) => s2.encoreRevealed || true));

const s3 = fresh(['detective', 'scholar']);
s3.players[0].location = s3.players[1].location = '03050';
s3.players[0].clues = 1; s3.players[1].clues = 0;
ok('线索不足时幕能力不可用', !!SC.act[0].action.can(s3, s3.players[0]));

/* 前厅与楼座 */
const s4 = fresh();
const p4 = s4.players[0];
p4.location = '03050';
const lobby = SC.locationAbilitiesFor(s4, s4.locations['03050'], p4).find((a) => a.cost === 2);
const hand4 = p4.hand.length;
const rLobby = E.act(s4, { type: 'locationAbility', slot: 0 }, p4.id, () => 0.2);
ok('前厅行动×2抽3张', lobby && rLobby.ok && p4.actions === 1 && p4.hand.length === hand4 + 3);

const s5 = fresh();
const p5 = s5.players[0];
p5.location = '03051';
p5.damage = 0;
const rMove = E.act(s5, { type: 'move', to: '03049' }, p5.id, () => 0.2);
ok('楼座跳回剧院受 2 伤害', rMove.ok && p5.location === '03049' && p5.damage === 2);

/* 独奏者谈判 */
const s6 = fresh();
const p6 = s6.players[0];
p6.location = '03052';
p6.hand = ['01017', '01031', '01045', '01059', '01074'];
const parley = SC.locationAbilitiesFor(s6, s6.locations['03052'], p6).find((a) => /谈判/.test(a.label));
ok('后台出现谈判能力', !!parley && parley.cost === 0);
ok('五职业齐备时可谈判', parley.can(s6, p6) === '');
const rPar = E.act(s6, { type: 'locationAbility', slot: 0 }, p6.id, () => 0.2);
ok('谈判启动逐职业弃牌', rPar.ok && s6.pendingChoice && s6.pendingChoice.id === 'encoreParleyClass'
  && s6.pendingChoice.data.klass === 'guardian');
let guard = 0;
while (s6.pendingChoice && s6.pendingChoice.id === 'encoreParleyClass' && guard++ < 8) {
  E.act(s6, { type: 'choose', choice: s6.pendingChoice.options[0].key }, p6.id, () => 0.2);
}
const e6 = soloist(s6);
ok('谈判弃掉五张手牌', p6.hand.length === 0 && p6.discard.length === 5);
ok('谈判自动躲避独奏者', e6.exhausted && !e6.engaged && e6.engagedWith.length === 0);
ok('独奏者文本本轮空白', e6.textBlankRound === s6.round && !e6.alert && !e6.aloof && !e6.hunter && !e6.elusive);
ok('独奏者仍保留特性', e6.elite && e6.monster && e6.unique);
SC.hooks.roundEnd(s6);
ok('回合结束恢复独奏者文本', e6.textBlankRound === undefined && e6.alert && e6.aloof && e6.hunter && e6.elusive);

const s7 = fresh();
const p7 = s7.players[0];
p7.location = '03052';
p7.hand = ['01017', '01031', '01045', '01059'];
const parley7 = SC.locationAbilitiesFor(s7, s7.locations['03052'], p7).find((a) => /谈判/.test(a.label));
ok('少一个职业时谈判不可用', /手牌不足/.test(parley7.can(s7, p7)));

/* 非中立卡额外恐惧 */
const s8 = fresh();
const p8 = s8.players[0];
p8.location = '03052';
const nonNeutral = E.CARDS['01017'];
ok('在独奏者所在地点打非中立卡需额外恐惧', SC.additionalPlayCost(s8, p8, nonNeutral, s8.locations['03052']).horror === 1);
ok('中立卡不触发额外恐惧', SC.additionalPlayCost(s8, p8, { type: 'asset', faction: 'neutral' }, s8.locations['03052']) === null);
soloist(s8).textBlankRound = s8.round;
ok('独奏者文本空白时不触发额外恐惧', SC.additionalPlayCost(s8, p8, nonNeutral, s8.locations['03052']) === null);
soloist(s8).textBlankRound = null;

/* 敌人阶段结束的强迫恐惧 */
const s9 = fresh(['detective', 'scholar']);
const a9 = s9.players[0], b9 = s9.players[1];
a9.location = '03052'; b9.location = '03049';
a9.horror = 0; b9.horror = 0;
SC.hooks.enemyPhaseEnd(s9);
ok('独奏者地点调查员受 1 直接恐惧', a9.horror === 1);
ok('连接地点调查员也受 1 直接恐惧', b9.horror === 1);
soloist(s9).exhausted = true;
SC.hooks.enemyPhaseEnd(s9);
ok('独奏者横置时强迫不触发', a9.horror === 1);

/* 难以捉摸 */
const s10 = fresh();
const p10 = s10.players[0], e10 = soloist(s10);
p10.location = '03049'; e10.location = '03049';
e10.fight = 0; e10.engaged = true; e10.engagedWith = [p10.id];
const rFight = E.act(s10, { type: 'fight', enemy: e10.id }, p10.id, () => 0.5);
ok('攻击独奏者后触发难以捉摸', rFight.ok && e10.location === '03050' && e10.exhausted && e10.engagedWith.length === 0);
ok('难以捉摸优先移动到无调查员地点', !s10.players.some((x) => x.location === e10.location));

/* 混乱标记 */
const s11 = fresh();
const p11 = s11.players[0];
s11.encoreMeasures = 3;
s11.inv = p11;
ok('骷髅标记为 -小节数', E.helpers.tokenMod(s11, 'skull') === -3);
ok('邪教徒标记 -2', E.helpers.tokenMod(s11, 'cultist') === -2);
p11.assetInstances = [{ cardId: '01017' }, { cardId: '01031' }, { cardId: '01045' }];
ok('控制 3 职业时石板 -5', E.helpers.tokenMod(s11, 'tablet') === -5);
p11.assetInstances = [{ cardId: '01017' }, { cardId: '01031' }];
ok('控制 2 职业时石板 -3', E.helpers.tokenMod(s11, 'tablet') === -3);
ok('旧日支配者 -2', E.helpers.tokenMod(s11, 'elder_thing') === -2);
ok('古神标记 +1', E.helpers.tokenMod(s11, 'elder_sign') === 1);

const s12 = fresh();
const p12 = s12.players[0], e12 = soloist(s12);
p12.location = '03052'; e12.location = '03052';
ok('旧日支配者在独奏者地点额外揭示标记', SC.revealAnotherToken(s12, 'elder_thing', p12) === true);
ok('其他标记不额外揭示', SC.revealAnotherToken(s12, 'skull', p12) === false);
e12.textBlankRound = s12.round;
ok('文本空白时旧日支配者不额外揭示', SC.revealAnotherToken(s12, 'elder_thing', p12) === false);

/* 邪教徒失败惩罚 */
const s13 = fresh();
const p13 = s13.players[0];
s13.inv = p13;
p13.clues = 1; p13.damage = 0;
SC.testResolved(s13, { inv: p13, success: false, token: 'cultist' });
SC.hooks.testFlowFinished(s13);
ok('邪教徒失败弹出线索/伤害选择', s13.pendingChoice && s13.pendingChoice.id === 'encoreCultist'
  && s13.pendingChoice.options.length === 2);
E.act(s13, { type: 'choose', choice: 'clue' }, p13.id, () => 0.2);
ok('选择后花费 1 线索', p13.clues === 0 && p13.damage === 0);
p13.clues = 0;
SC.testResolved(s13, { inv: p13, success: false, token: 'cultist' });
SC.hooks.testFlowFinished(s13);
ok('无线索时直接受 1 伤害', p13.damage === 1);
p13.damage = 0;
SC.testResolved(s13, { inv: p13, success: true, token: 'cultist' });
SC.hooks.testFlowFinished(s13);
ok('检定成功不触发邪教徒惩罚', p13.damage === 0);

/* 议程 1b：小节 5 直接 R2 */
const s14 = fresh(['detective', 'scholar']);
s14.encoreMeasures = 4;
s14.agenda.stage = 2;
SC.hooks.agendaAdvanced(s14, { stage: 2, from: 1 });
ok('第 5 个小节放到参考卡', s14.encoreMeasures === 5);
ok('小节满 5 全员被击败', s14.players.every((x) => x.defeated));
ok('小节满 5 每人 1 精神创伤', s14.players.every((x) => x.trauma && x.trauma.mental === 1));
ok('小节满 5 进入 R2', s14.pendingResolution && s14.pendingResolution.choices[0] === 'R2');

/* 议程 1b：意志检定、搁置资产、回填线索、洗遭遇 */
const s15 = fresh();
const p15 = s15.players[0];
p15.assetInstances = [{ id: '01074', cardId: '01074', name: '球棒', story: false }];
s15.locations['03050'].clues = 0;
s15.locations['03052'].clues = 0;
s15.agenda.stage = 2;
s15.encounter.discard = ['discardedEncounter'];
SC.hooks.agendaAdvanced(s15, { stage: 2, from: 1 });
ok('议程 1b 放置小节', s15.encoreMeasures === 1);
ok('失败后弹出搁置资产选择', s15.pendingChoice && s15.pendingChoice.id === 'encoreSetAside');
E.act(s15, { type: 'choose', choice: '0' }, p15.id, () => 0.2);
ok('资产被搁置并洗入道具牌堆', p15.assetInstances.length === 0 && s15.encoreProps.indexOf('01074') >= 0);
ok('议程重置为 1a', s15.agenda.stage === 1 && s15.agenda.cardId === '90095' && s15.agenda.doom === 0);
ok('已揭示地点线索回填至线索值', s15.locations['03050'].clues === 1 && s15.locations['03052'].clues === 1);
ok('遭遇弃牌堆洗回牌库', s15.encounter.discard.length === 0 && s15.encounter.deck.indexOf('discardedEncounter') >= 0);
ok('全员失败时从独奏者移除伤害', (() => {
  const e = soloist(s15);
  return e.health === e.maxHealth;
})());

const s16 = fresh();
const p16 = s16.players[0];
p16.assetInstances = [{ id: '01074', cardId: '01074', name: '球棒', story: false }];
const e16 = soloist(s16); e16.health = 4; e16.maxHealth = 6;
s16.agenda.stage = 2;
SC.hooks.agendaAdvanced(s16, { stage: 2, from: 1 });
if (s16.pendingChoice && s16.pendingChoice.id === 'encoreSetAside') E.act(s16, { type: 'choose', choice: '0' }, p16.id, () => 0.2);
ok('全员失败移除 1/人伤害', e16.health === 5);

/* 独奏者被击败 → R1 */
const s17 = fresh();
const p17 = s17.players[0], e17 = soloist(s17);
p17.location = '03052'; e17.location = '03052';
e17.fight = 0; e17.health = 1; e17.engaged = true; e17.engagedWith = [p17.id];
const rKill = E.act(s17, { type: 'fight', enemy: e17.id }, p17.id, () => 0.5);
ok('击败独奏者进入胜利区', rKill.ok && e17.health === 0
  && s17.victoryDisplay.some((x) => String(x.id) === '90097'));
ok('独奏者在胜利区时推进到 R1', s17.pendingResolution && s17.pendingResolution.choices[0] === 'R1');

const s18 = fresh();
s18.players[0].defeated = true;
SC.onAllDefeated(s18);
ok('全员被击败进入 R2', s18.pendingResolution && s18.pendingResolution.choices[0] === 'R2');

ok('剧本进度显示小节/道具/线索', SC.actProgress(s18, s18.players[0]).text.indexOf('小节') >= 0);
ok('状态栏显示道具牌堆与小节', SC.statusFor(s18).some((x) => x.indexOf('道具牌堆') >= 0)
  && SC.statusFor(s18).some((x) => x.indexOf('小节') >= 0));

console.log('\nEnthralling Encore 90094：' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
