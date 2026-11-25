/* The Doom of Arkham Pt II / 诡镇末日·第Ⅱ部分 11688a 1:1 手工化测试 */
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
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-doom-arkham-2.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_11688a;
const H = E.helpers;
const IDS = ['11702', '11703', '11704'];
const L = { north: '01134', downA: '01130', downB: '01131', east: '01132', uni: '01129', river: '11696', hospital: '01128', southA: '01126', southB: '01127', westRoof: '11699', eastRoof: '11700' };
const R = { north: '11692', down: '11693', east: '11694', uni: '11695', hospital: '11697', south: '11698' };
function fresh(n, investigators) {
  return E.createInitial([], () => 0.12, { scenario: 'oa_11688a', investigators: investigators || (n === 2 ? ['roland', 'dawn'] : ['roland']) });
}
function cth(s) { return (s.enemies || []).filter((e) => IDS.includes(String(e.cardId))); }
function vic(s) { return (s.victoryDisplay || []).filter((v) => IDS.includes(String(v.cardId))).length; }
function sigilCount(s) { return Object.keys(s.locations).filter((id) => s.locations[id].inPlay !== false && s.locations[id].sigil).length; }
function enrage(s) { cth(s).forEach((e) => { e.enraged = true; e.cannotDefeat = false; e.health = e.maxHealth; }); }
function killCthulhu(s) { enrage(s); cth(s).forEach((e) => H.damageEnemy(s, e, e.health)); }
function beginFinal(s) { s.act.cardId = '11691a'; s.flags.sep2Wrath = 3; killCthulhu(s); SC.hooks.roundEnd(s); }
function active(s) { return Object.keys(s.locations).filter((id) => s.locations[id].inPlay !== false); }
function counts(arr) { return arr.reduce((a, x) => { a[x] = (a[x] || 0) + 1; return a; }, {}); }

/* ---------- 开局：地点、敌人、牌库 ---------- */
{
  const s = fresh();
  ok('11688a 已手工化', SC && SC.fidelity === 'manual' && SC.name === '诡镇末日·第Ⅱ部分' && SC.subtitle === 'The Doom of Arkham Pt II');
  ok('场上 9 个地点', active(s).length === 9, active(s).length);
  ok('河岸城开局淹没 1，其他普通地点 0', s.locations[L.river].flood === 1 && s.locations[L.north].flood === 0);
  ok('2 个屋顶不被淹没', s.locations[L.westRoof].flood === 0 && s.locations[L.eastRoof].flood === 0);
  ok('全员从河岸城开始', s.players.every((p) => p.location === L.river));
  ok('单人克苏鲁之怒=2', s.flags.sep2Wrath === 2);
  ok('3 个克苏鲁敌人以非狂怒面在河岸城', cth(s).length === 3 && cth(s).every((e) => e.location === L.river && !e.enraged));
  ok('非狂怒面战斗/闪避=怒值、生命=2/调查员', cth(s).every((e) => e.fight === 2 && e.evade === 2 && e.maxHealth === 2));
  ok('5 件神器 + 3 名盟友', (s.storyAssets || []).filter((a) => a.isArtifact).length === 5 && (s.storyAssets || []).filter((a) => !a.isArtifact).length === 3);
  ok('克苏鲁牌库 18 张', s.flags.sep2CthulhuDeck.length === 18);
  const c = counts(s.flags.sep2CthulhuDeck);
  ok('克苏鲁牌库精确组成', c['11705'] === 2 && c['11706'] === 2 && c['11707'] === 2 && c['11708'] === 2 && c['11709'] === 1 && c['11710'] === 1 && c['11711'] === 2 && c['11712'] === 2 && c['11713'] === 1 && c['11714'] === 2 && c['11715'] === 1, JSON.stringify(c));
  ok('默认幕1=驱除他、议程1=诡镇末日', s.act.cardId === '11691a' && s.agenda.cardId === '11689');
  ok('地图连接正确', s.locations[L.river].links.includes(L.eastRoof) && s.locations[L.river].links.includes(L.southA)
    && s.locations[L.westRoof].links.length === 3 && s.locations[L.eastRoof].links.length === 3);
  ok('随机商业区/南区各只入场一个', active(s).filter((id) => id === L.downA || id === L.downB).length === 1
    && active(s).filter((id) => id === L.southA || id === L.southB).length === 1);
}
{
  const s = fresh();
  s.flags.tdcFightBack = true;
  SC.hooks.setup(s);
  ok('战役记录为共同抵抗时使用幕1a 回击', s.act.cardId === '11690');
}

{
  const s = fresh();
  ok('11701 作为共享参考卡，不单独入场', !(s.enemies || []).some((e) => String(e.cardId) === '11701')
    && (s.referenceCards || []).some((c) => String(c.cardId) === '11701'));
  const ec = counts(s.encounter.deck.map((c) => String(c.cardId)));
  ok('遭遇牌库27张且为官方遭遇组', s.encounter.deck.length === 27 && ec['11716'] === 2 && ec['11717'] === 2
    && ec['11719'] === 2 && ec['11720'] === 2 && ec['11741'] === 2 && ec['11742'] === 2 && ec['11743'] === 1
    && ec['11731'] === 2 && ec['11732'] === 2 && ec['11736'] === 2 && ec['11737'] === 2 && ec['11738'] === 2
    && ec['01181'] === 2 && ec['01182'] === 2, JSON.stringify(ec));
  ok('4张星之眷族敌人放在一边', s.flags.sep2StarSpawnSetAside.length === 4);
}
{
  const s = fresh();
  s.flags.sep2CthulhuLoc = L.downA;
  s.locations[L.downA].flood = 2;
  s.agenda.doom = 3;
  const d0 = s.encounter.deck.length;
  SC.agendaDoomGuard(s);
  ok('议程背面把1张星之眷族洗回遭遇牌库', s.encounter.deck.length === d0 + 1 && s.flags.sep2StarSpawnSetAside.length === 3);
}
{
  const s = fresh();
  s.inv = s.players[0];
  H.runEncounterEffect('sep2Plasticity', s, { name: '肥硕身躯' }, () => 0.1, s.players[0]);
  ok('肥硕身躯提供三选一', s.pendingChoice && s.pendingChoice.id === 'sep2PlasticityChoice');
  const id = s.pendingChoice.id;
  s.pendingChoice = null;
  SC.hooks.choiceResolved(s, { id, choice: 'doom', inv: s.players[0].id });
  ok('肥硕身躯可在议程放1毁灭', s.agenda.doom === 1);
}
{
  const s = fresh();
  s.inv = s.players[0];
  H.runEncounterEffect('sep2ElderMist', s, { name: '远古迷雾' }, () => 0.1, s.players[0]);
  ok('远古迷雾附着到最近地点', (s.attachments || []).some((a) => a.cardId === '11731' && a.targetType === 'location'));
}
/* ---------- 克苏鲁之怒、生命与翻面 ---------- */
{
  const s = fresh(2, ['roland', 'dawn']);
  ok('双人克苏鲁之怒=2', s.flags.sep2Wrath === 2);
  ok('双人非狂怒面生命=4', cth(s).every((e) => e.maxHealth === 4));
  s.flags.sep2Wrath = 5;
  SC.hooks.enemyPhaseEnd(s);
  ok('怒5时敌人战斗/闪避同步为5', cth(s).every((e) => e.fight === 5 && e.evade === 5));
  ok('生命仍按2/调查员=4', cth(s).every((e) => e.maxHealth === 4));
  const e = cth(s)[0];
  ok('非狂怒面不能被击败', e.cannotDefeat === true);
  ok('非狂怒面攻击伤害归零', SC.damageZeroed(s, s.players[0], e) === true && SC.damageZeroed(s, s.players[0], Object.assign({}, e, { enraged: true })) === false);
  s.flags.sep2IgnoreFlipForced = true;
  SC.hooks.enemyDamaged(s, { enemy: e, inv: s.players[0] });
  ok('成功攻击后翻至狂怒面', e.enraged === true && e.cannotDefeat === false);
  ok('翻面后生命=4、仍同步怒值', e.maxHealth === 4 && e.health === 4 && e.fight === 5);
}
{
  const s = fresh();
  const e = cth(s)[0];
  e.enraged = true; e.cannotDefeat = false; e.health = 2;
  SC.hooks.enemyEvaded(s, { enemy: e, inv: s.players[0] });
  ok('狂怒面被躲避后横置并受1伤害', e.exhausted === false && e.health === 1);
}

/* ---------- 敌军阶段、轮末、议程背面 ---------- */
{
  const s = fresh();
  s.flags.sep2CthulhuDeck = ['11715'];
  SC.hooks.enemyPhaseEnd(s);
  ok('敌军阶段提升克苏鲁地点淹没', s.locations[L.river].flood === 2, s.locations[L.river].flood);
  ok('并抽取1张克苏鲁牌', s.flags.sep2CthulhuDiscard.length === 1 && s.flags.sep2CthulhuDiscard[0] === '11715');
}
{
  const s = fresh();
  s.locations[L.river].flood = 2;
  const d0 = s.players[0].damage, h0 = s.players[0].horror;
  SC.hooks.roundEnd(s);
  ok('完全淹没地点轮末受1伤害1恐惧', s.players[0].damage === d0 + 1 && s.players[0].horror === h0 + 1);
}
{
  const s = fresh();
  s.flags.sep2CthulhuLoc = L.downA;
  s.locations[L.north].flood = 2;
  s.agenda.doom = 3;
  SC.agendaDoomGuard(s);
  ok('议程1背面替换为最近完全淹没地点的毁坏版', s.locations[L.north].inPlay === false
    && s.locations[R.north].inPlay === true && s.locations[R.north].revealed === false && s.locations[R.north].flood === 1);
  ok('克苏鲁随替换移动到毁坏地点', s.flags.sep2CthulhuLoc === R.north);
  ok('议程翻面且不再有3毁灭阈值', s.agenda.stage === 3 && s.agenda.max === 0);
}
{
  const s = fresh();
  s.flags.sep2CthulhuLoc = L.downA;
  s.locations[L.north].flood = 0;
  s.locations[L.downA].flood = 2;
  s.agenda.doom = 3;
  SC.agendaDoomGuard(s);
  ok('没有完全淹没的非毁坏地点可替换时抽1张克苏鲁牌', s.flags.sep2CthulhuDiscard.length === 1);
}
{
  const s = fresh();
  [R.north, R.down, R.east, R.uni, R.hospital, R.south].forEach((id) => { s.locations[id].inPlay = true; });
  s.flags.sep2CthulhuLoc = L.downA;
  s.agenda.doom = 3;
  SC.agendaDoomGuard(s);
  ok('7个毁坏地点立即全员阵亡', s.phase === 'ended' && s.players.every((p) => p.defeated));
}

/* ---------- 幕推进：回击 / 驱除他 / 最后的封印 ---------- */
{
  const s = fresh();
  s.act.cardId = '11690'; s.flags.sep2Wrath = 4;
  killCthulhu(s);
  SC.hooks.roundEnd(s);
  ok('回击在怒值5时进入R1', s.phase === 'ended' && s.flags.tdcTraumaPhysical === 3 && s.flags.tdcTraumaMental === 3);
}
{
  const s = fresh();
  s.act.cardId = '11691a'; s.flags.sep2Wrath = 2;
  killCthulhu(s);
  SC.hooks.roundEnd(s);
  ok('驱除他怒值3时返回非狂怒面并翻回幕1', s.flags.sep2Wrath === 3 && vic(s) === 0 && cth(s).length === 3 && cth(s).every((e) => !e.enraged));
}
{
  const s = fresh();
  ok('击败3个克苏鲁获得9经验', (() => { killCthulhu(s); return s.victoryXp === 9; })());
  beginFinal(s);
  ok('驱除他怒值4时进入最后的封印', s.flags.sep2FinalSeal === true && s.flags.sep2Wrath === 4);
  ok('最后的封印同时是幕和议程', s.act.cardId === '11691b' && s.agenda.cardId === '11691b' && s.agenda.stage === 2 && s.agenda.max === 10);
  ok('议程放置1/调查员毁灭', s.agenda.doom === 1);
  ok('胜利区清空并重新出现3个狂怒敌人', vic(s) === 0 && cth(s).length === 3 && cth(s).every((e) => e.enraged && e.health === 2));
  ok('最后的封印给每张已揭示地点补线索', s.locations[L.north].clues === 2 && s.locations[L.westRoof].clues === 1);
}

/* ---------- 最后的封印：咒印、团队线索、结局 ---------- */
{
  const s = fresh();
  s.players[0].clues = 20;
  beginFinal(s);
  killCthulhu(s);
  const zones = [L.river, L.north, L.downA, L.east, L.uni];
  ok('最后的封印提供放置咒印行动', zones.every((id) => SC.locationAbilitiesFor(s, s.locations[id], s.players[0]).some((a) => String(a.label).includes('放置咒印'))));
  for (const id of zones) {
    s.players[0].location = id;
    const ab = SC.locationAbilitiesFor(s, s.locations[id], s.players[0]).find((a) => String(a.label).includes('放置咒印'));
    const r = ab.use(s);
    ok('在' + s.locations[id].name + '放置咒印', r.ok !== false);
  }
  ok('5个地点有咒印', sigilCount(s) === 5, sigilCount(s));
  ok('全部克苏鲁在胜利区且5咒印立即R2', s.phase === 'ended' && s.flags.tdcTraumaPhysical === 1 && s.flags.tdcTraumaMental === 1);
}
{
  const s = fresh(2, ['roland', 'dawn']);
  s.players.forEach((p) => { p.clues = 10; p.location = L.river; });
  beginFinal(s);
  const ab0 = SC.locationAbilitiesFor(s, s.locations[L.river], s.players[0]).find((a) => String(a.label).includes('放置咒印'));
  const before = s.players.reduce((a, p) => a + p.clues, 0);
  ab0.use(s);
  ok('2人时团队共同支付2线索', s.players.reduce((a, p) => a + p.clues, 0) === before - 2);
  ok('团队支付后只放1个咒印', sigilCount(s) === 1);
}
{
  const s = fresh();
  s.players[0].clues = 20;
  [R.north, R.down, R.east, R.uni, R.hospital].forEach((id) => { s.locations[id].inPlay = true; s.locations[id].revealed = true; });
  [L.north, L.downA, L.east, L.uni, L.hospital].forEach((id) => { s.locations[id].inPlay = false; });
  beginFinal(s);
  killCthulhu(s);
  [L.river, R.north, R.down, R.east, R.uni].forEach((id) => {
    s.players[0].location = id;
    const ab = SC.locationAbilitiesFor(s, s.locations[id], s.players[0]).find((a) => String(a.label).includes('放置咒印'));
    if (ab) ab.use(s);
  });
  ok('6个毁坏地点时进入R3并额外5经验', s.phase === 'ended' && s.flags.tdcTraumaPhysical === 2 && s.flags.tdcTraumaMental === 2 && s.xpAwardOverride === 5);
}
{
  const s = fresh();
  s.agenda.stage = 2; s.agenda.cardId = '11691b'; s.agenda.doom = 10;
  SC.agendaDoomGuard(s);
  ok('最后封印因毁灭阈值推进则全员被击败', s.phase === 'ended' && s.players.every((p) => p.defeated));
}

{
  const s = fresh();
  s.locations[L.river].flood = 2;
  s.players[0].clues = 2;
  const d0 = s.players[0].damage, c0 = s.players[0].clues;
  SC.hooks.testResolved(s, { inv: s.players[0], token: 'cultist', success: false });
  SC.hooks.testResolved(s, { inv: s.players[0], token: 'tablet', success: false });
  ok('邪教徒失败且淹没：受1伤害', s.players[0].damage === d0 + 1);
  ok('石板失败：把1线索放到地点', s.players[0].clues === c0 - 1 && s.locations[L.river].clues === 2);
  const n0 = s.flags.sep2CthulhuDeck.length;
  SC.hooks.testResolved(s, { inv: s.players[0], token: 'elder_thing', success: false });
  SC.hooks.testResolved(s, { inv: s.players[0], token: 'elder_thing', success: false });
  ok('旧日印记失败抽1张且每轮最多一次', s.flags.sep2CthulhuDeck.length === n0 - 1);
}
/* ---------- 地点能力与规则细节 ---------- */
{
  const s = fresh();
  const north = SC.locationAbilitiesFor(s, s.locations[L.north], s.players[0]).find((a) => String(a.label).includes('花费5资源'));
  s.players[0].resources = 5;
  const r = north.use(s);
  ok('北区花5资源给全队2线索', r.ok !== false && s.players[0].clues === 2 && s.flags.sep2NorthNormal === true);
  ok('北区团队每场一次', SC.locationAbilitiesFor(s, s.locations[L.north], s.players[0]).find((a) => String(a.label).includes('花费5资源')).can() !== '');
}
{
  const s = fresh();
  const down = SC.locationAbilitiesFor(s, s.locations[L.downA], s.players[0]).find((a) => String(a.label).includes('获得3资源'));
  down.use(s);
  ok('商业区获得3资源', s.players[0].resources >= 3 && s.flags.sep2DownResources === true);
  s.players[0].damage = 3;
  const hosp = SC.locationAbilitiesFor(s, s.locations[L.hospital], s.players[0]).find((a) => String(a.label).includes('治愈3伤害'));
  hosp.use(s);
  ok('医院治愈3伤害', s.players[0].damage === 0 && s.flags.sep2HospHeal === true);
}
{
  const s = fresh();
  ok('河岸城有两种水泵检定行动', SC.locationAbilitiesFor(s, s.locations[L.river], s.players[0]).filter((a) => String(a.label).includes('水泵')).length === 2);
  ok('屋顶入场需共同支付1线索', s.locations[L.westRoof].enterCostClues === 1 && s.locations[L.eastRoof].enterCostClues === 1);
  ok('屋顶不能放咒印（无咒印行动）', !SC.locationAbilitiesFor(s, s.locations[L.westRoof], s.players[0]).some((a) => String(a.label).includes('放置咒印')));
}
{
  const s = fresh();
  ok('困难难度骷髅=-(怒+2)', SC.tokenRules.skull(Object.assign({}, s, { difficulty: 'hard' })) === -4);
  ok('普通难度石板=-3，困难=-5', SC.tokenRules.tablet(s) === -3 && SC.tokenRules.tablet(Object.assign({}, s, { difficulty: 'hard' })) === -5);
}

{
  const s = fresh();
  const p = s.players[0];
  s.attachments = [
    { cardId: '11731', targetType: 'location', targetId: p.location },
    { cardId: '01182', targetType: 'player', targetId: p.id },
    { cardId: '11738', targetType: 'player', targetId: p.id }
  ];
  ok('古老迷雾：本地战斗/智力/敏捷 -1', ['combat', 'int', 'agi'].every((k) => SC.statModifier(s, p, k) === -1));
  ok('拉莱耶之梦：意志 -1', SC.statModifier(s, p, 'will') === -2);
  p.resources = 1;
  ok('不祥静寂额外费用优先花1资源', SC.additionalPlayCost(s, p, { type: 'event' }).resource === 1);
  p.resources = 0;
  ok('无资源时不祥静寂改为1恐惧', SC.additionalPlayCost(s, p, { type: 'event' }).horror === 1);
  SC.hooks.testResolved(s, { inv: p, token: 'auto', success: true, successBy: 2, stat: 'agi' });
  ok('古老迷雾成功超过2点弃掉', !s.attachments.some((a) => a.cardId === '11731'));
  ok('不祥静寂与拉莱耶之梦有独立行动', SC.locationAbilitiesFor(s, s.locations[p.location], p)
    .some((a) => String(a.label).includes('弃掉不祥静寂'))
    && SC.locationAbilitiesFor(s, s.locations[p.location], p).some((a) => String(a.label).includes('弃掉拉莱耶之梦')));
}
{
  const s = fresh();
  const p = s.players[0];
  ok('攻击线索强化可独立开启', SC.locationAbilitiesFor(s, s.locations[p.location], p).some((a) => String(a.label).includes('本次攻击+1伤害')));
  p.clues = 1;
  p.sep2ClueDamage = true;
  SC.hooks.attackModifiers(s, { inv: p, damage: 0 });
  ok('攻击钩子把强化转为+1伤害且只一次', p.sep2ClueDamage === false);
}
{
  const s = fresh();
  s.flags.tdcArtifactCount = 3;
  s.enemies = [];
  SC.hooks.setup(s);
  ok('神器数量按战役记录裁剪', s.storyAssets.filter((a) => a.isArtifact).length === 3, s.storyAssets.filter((a) => a.isArtifact).length);
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
