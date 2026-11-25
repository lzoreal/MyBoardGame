/* The Doom of Arkham Pt I / 诡镇末日·第Ⅰ部分 11682 手工化测试 */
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
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-doom-arkham.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_11682;
const H = E.helpers;
const L = { river: '01125', south: '01126', hospital: '01128', uni: '01129', down: '01130', east: '01132', north: '01134', shop: '11685' };
function fresh(n, investigators) {
  return E.createInitial([], () => 0.12, { scenario: 'oa_11682', investigators: investigators || (n === 2 ? ['roland', 'dawn'] : ['roland']) });
}
function openShop(s) {
  H.runEncounterEffect('sepShopReveal', s, {}, () => 0.5, s.players[0]);
  return s.locations[L.shop];
}
function randall(s) { return (s.enemies || []).find((e) => String(e.cardId) === '11686'); }
function artifactCount(s) { return (s.storyAssets || []).filter((a) => a.isArtifact).length; }

/* ---------- 开局 ---------- */
{
  const s = fresh();
  ok('11682 已手工化', SC.fidelity === 'manual' && SC.name === '诡镇末日·第Ⅰ部分' && SC.subtitle === 'The Doom of Arkham Pt I');
  const active = Object.keys(s.locations).filter((id) => s.locations[id].inPlay !== false);
  ok('场上 7 个阿卡姆地点', active.length === 7, active.length);
  ok('商业区固定为第一银行版本', s.locations['01130'].inPlay === true && s.locations['01131'].inPlay === false);
  ok('南区固定为历史协会版本', s.locations['01126'].inPlay === true && s.locations['01127'].inPlay === false);
  ok('全员从河岸城开始', s.players[0].location === L.river);
  ok('密所开局放在一边', s.locations[L.shop].inPlay === false && !randall(s));
  ok('5 件神器放在一边', s.flags.sepShopStack.length === 5 && artifactCount(s) === 0, s.flags.sepShopStack.length);
  ok('勒格拉斯开局由队长控制', s.storyAssets.length === 1 && s.storyAssets[0].cardId === '11687');
  ok('议程开局已有 1 毁灭', s.agenda.doom === 1 && s.agenda.max === 14, s.agenda.doom);
  ok('首轮尚未满足幕目标', s.pendingChoice == undefined);
  ok('地图连接正确', s.locations[L.north].links.join(',') === L.down
    && s.locations[L.river].links.indexOf(L.south) >= 0
    && s.locations[L.river].links.indexOf(L.hospital) >= 0);
}

/* ---------- 密所显现 ---------- */
{
  const s = fresh();
  const p = s.players[0];
  const at = s.locations[p.location];
  const shop = openShop(s);
  ok('密所入场并揭示', shop.inPlay === true && shop.revealed === true && shop.name === '蒂林哈斯特密所');
  ok('密所与抽取地点双向连接', shop.links.indexOf(at.id) >= 0 && at.links.indexOf(shop.id) >= 0);
  ok('密所线索 3、隐蔽 4', shop.clues === 3 && shop.shroud === 4);
  const e = randall(s);
  ok('兰道尔在密所生成', e && e.location === L.shop);
  ok('单人兰道尔 6 攻击 / 6 生命', e && e.fight === 6 && e.health === 6 && e.maxHealth === 6, e && e.fight + '/' + e.maxHealth);
  ok('兰道尔不能移动、无情、反击', e && e.cannotMove && e.relentless && e.retaliate);
  ok('密所底下有 5 张卡', s.flags.sepShopStack.length === 5 && shop.under === 5);
}
{
  const s = fresh(2);
  openShop(s);
  const e = randall(s);
  ok('双人兰道尔生命 11', e && e.maxHealth === 11 && e.health === 11, e && e.maxHealth);
  ok('双人兰道尔攻击仍为 6', e && e.fight === 6);
}

/* ---------- 密所行动 ---------- */
{
  const s = fresh();
  const p = s.players[0];
  openShop(s);
  p.location = L.shop;
  p.clues = 1;
  const ab = SC.locationAbilitiesFor(s, s.locations[L.shop], p);
  ok('密所提供抽牌行动与补线索快速', ab.length === 2, ab.length);
  ok('有线索时可以抽牌', ab[0].can() === '');
  const r = ab[0].use(s, p);
  ok('抽牌成功', r.ok === true && artifactCount(s) === 1);
  ok('抽牌花费 1 线索', p.clues === 0, p.clues);
  ok('密所底下剩 4 张', s.flags.sepShopStack.length === 4 && s.locations[L.shop].under === 4);
  ok('兰道尔削弱为 5 攻击 / 5 生命', randall(s).fight === 5 && randall(s).maxHealth === 5, randall(s).fight + '/' + randall(s).maxHealth);
  ok('抽到的神器由调查员控制', artifactCount(s) === 1 && s.storyAssets.find((a) => a.isArtifact).controller === p.id);
}
{
  const s = fresh();
  const p = s.players[0];
  openShop(s);
  p.location = L.shop;
  p.clues = 0;
  const ab = SC.locationAbilitiesFor(s, s.locations[L.shop], p)[0];
  ok('无线索时抽牌行动不可用', ab.can() === '线索不足', ab.can());
}
{
  const s = fresh(2);
  const p = s.players[0];
  openShop(s);
  p.location = L.shop;
  p.clues = 1;
  s.players[1].location = L.river;
  s.players[1].clues = 1;
  const ab = SC.locationAbilitiesFor(s, s.locations[L.shop], p)[0];
  ok('双人需本地合计 2 线索', ab.can() === '线索不足', ab.can());
  p.clues = 2;
  ok('本地 2 线索后可抽牌', ab.can() === '');
}
{
  const s = fresh();
  openShop(s);
  s.locations[L.shop].clues = 1;
  const quick = SC.locationAbilitiesFor(s, s.locations[L.shop], s.players[0])[1];
  quick.use(s, s.players[0]);
  ok('快速能力补满密所线索', s.locations[L.shop].clues === 3);
}

/* ---------- 幕推进与两个结局 ---------- */
{
  const s = fresh();
  const p = s.players[0];
  openShop(s);
  p.location = L.shop;
  p.clues = 1;
  SC.locationAbilitiesFor(s, s.locations[L.shop], p)[0].use(s, p);
  ok('控制 1 件神器', artifactCount(s) === 1);
  H.runScenarioHook(s, 'roundEnd', {});
  ok('轮末弹出推进选择', s.pendingChoice && s.pendingChoice.id === 'sepAdvanceAct');
  H.runScenarioHook(s, 'choiceResolved', { id: 'sepAdvanceAct', choice: 'stay' });
  s.pendingChoice = null;
  ok('选择不推进后仍在进行', s.phase !== 'ended' && artifactCount(s) === 1);
  H.runScenarioHook(s, 'roundEnd', {});
  H.runScenarioHook(s, 'choiceResolved', { id: 'sepAdvanceAct', choice: 'advance' });
  ok('少于 5 件神器进入结局1', s.phase === 'ended' && s.resolution.result === 'win');
  ok('少于 5 件神器获得 1 奖励经验', s.xpAward === 1, s.xpAward);
  ok('记录克苏鲁苏醒', s.flags.sepCthulhuAwakens === true);
}
{
  const s = fresh();
  const p = s.players[0];
  openShop(s);
  p.location = L.shop;
  p.clues = 5;
  for (let i = 0; i < 5; i++) SC.locationAbilitiesFor(s, s.locations[L.shop], p)[0].use(s, p);
  ok('回收全部 5 件神器', artifactCount(s) === 5);
  ok('兰道尔归零为 1 攻击 / 1 生命', randall(s).fight === 1 && randall(s).maxHealth === 1);
  H.runScenarioHook(s, 'roundEnd', {});
  H.runScenarioHook(s, 'choiceResolved', { id: 'sepAdvanceAct', choice: 'advance' });
  ok('5 件神器进入结局1并停止苏醒', s.phase === 'ended' && s.resolution.result === 'win' && s.flags.sepCthulhuAwakens !== true);
  ok('5 件神器不获得奖励经验', s.xpAward === 0, s.xpAward);
}
{
  const s = fresh();
  H.runScenarioHook(s, 'roundEnd', {});
  ok('无人控制神器时不弹幕推进', !s.pendingChoice);
}

/* ---------- 议程与风暴 ---------- */
{
  const s = fresh();
  H.addDoom(s, 1);
  ok('毁灭放到议程时提升队长地点淹没', s.locations[L.river].flood === 1, s.locations[L.river].flood);
  H.addDoom(s, 11);
  ok('未满 14 不结束', s.phase !== 'ended' && s.agenda.doom === 13, s.agenda.doom);
  H.addDoom(s, 1);
  ok('议程满 14 全员撤退', s.phase === 'ended' && s.resolution.result === 'resign');
  ok('撤退记录', s.players[0].resigned === true);
}

/* ---------- 混乱袋与剧情支援 ---------- */
{
  const s = fresh();
  ok('骷髅标记按无底牌地点计算 -1', SC.tokenRules.skull(s) === -1, SC.tokenRules.skull(s));
  ok('邪教徒 -3、石板 -3、旧日 -2', SC.tokenRules.cultist(s) === -3 && SC.tokenRules.tablet(s) === -3 && SC.tokenRules.elder_thing(s) === -2);
  const p = s.players[0];
  openShop(s);
  H.runScenarioHook(s, 'testResolved', { inv: p, token: 'cultist', success: false });
  ok('邪教徒失败给最近敌人放毁灭', randall(s).doom === 1);
  s.locations[p.location].clues = 0;
  H.runScenarioHook(s, 'testResolved', { inv: p, token: 'tablet', success: false });
  ok('石板失败在本地放 1 线索', s.locations[p.location].clues === 1);
}
{
  const s = fresh();
  const ab = SC.storyAbilityFor(s, s.storyAssets[0], s.players[0]);
  ok('勒格拉斯有横置快速能力', ab && /横置勒格拉斯/.test(ab.label));
  ab.use(s, s.players[0]);
  ok('使用后横置', s.storyAssets[0].exhausted === true);
  ok('横置后不再提供能力', SC.storyAbilityFor(s, s.storyAssets[0], s.players[0]) === null);
}

{
  const s = fresh();
  const under = Object.keys(s.locations).reduce((n, id) => n + (s.locations[id].underCards || []).length, 0);
  ok('官方遭遇牌库 24 张', SC.encounters.length === 24, SC.encounters.length);
  ok('除河岸城外 6 个地点各压 1 张底牌', under === 6, under);
  const loc = s.locations[L.north];
  ok('地点提供抽取底牌的官方行动', SC.locationAbilitiesFor(s, loc, s.players[0]).length === 1);
  s.difficulty = 'hard';
  ok('困难骷髅按无底牌地点全数计算', SC.tokenRules.skull(s) === -1, SC.tokenRules.skull(s));
  ok('困难邪教徒 -5、石板 -5、旧日 -4', SC.tokenRules.cultist(s) === -5 && SC.tokenRules.tablet(s) === -5 && SC.tokenRules.elder_thing(s) === -4);
}

/* ---------- 墓地进入强制 ---------- */
{
  const s = fresh();
  const p = s.players[0];
  p.location = L.north;
  ok('墓地定义入场强制', typeof SC.hooks.enterLocation === 'function'
    && String(s.locations['01133'].text).indexOf('意志(3)') >= 0);
  s.pendingChoice = { id: 'sep1GraveyardFail', inv: p.id, invName: p.name, data: { loc: '01133' } };
  SC.hooks.choiceResolved(s, { id: 'sep1GraveyardFail', inv: p.id, choice: 'move' });
  ok('墓地失败可选移动到河岸城', p.location === L.river, p.location);
  p.location = L.north;
  p.horror = 0;
  const before = p.horror;
  s.pendingChoice = { id: 'sep1GraveyardFail', inv: p.id, invName: p.name, data: { loc: '01133' } };
  SC.hooks.choiceResolved(s, { id: 'sep1GraveyardFail', inv: p.id, choice: 'horror' });
  ok('墓地失败可选受到2恐惧', p.horror === before + 2, p.horror);
}

{
  const s = fresh();
  s.flags.tdcArtifactCount = 3;
  s.enemies = [];
  SC.hooks.setup(s);
  ok('神器数量按战役记录裁剪', (s.flags.sepShopStack || []).length === 3, (s.flags.sepShopStack || []).length);
}

console.log('\n11682 专项：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
