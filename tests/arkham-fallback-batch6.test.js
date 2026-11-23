/* fallback 批次 6：伤口转移、腐烂附属、区域敌人选择与临时离场 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}

global.window = {};
require(path.join(root, 'js', 'games', 'arkham.js'));
require(path.join(root, 'js', 'games', 'arkham-official-cards.js'));
require(path.join(root, 'js', 'games', 'arkham-official-card-effects.js'));
const E = window.ArkhamEngine;
const P = window.ArkhamCardsPack;

function fresh(ids) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ids || ['detective'] });
  s.players.forEach((p) => { p.resources = 20; p.actions = 3; });
  return s;
}
function put(s, id, target, rng) {
  const inv = s.players[0];
  if (!P.cards[id]._testCostPatched) {
    E.registerContent({ cards: { [id]: Object.assign({}, P.cards[id], { cost: 0 }) } });
    P.cards[id]._testCostPatched = true;
  }
  inv.hand.push(id);
  return E.act(s, { type: 'play', index: inv.hand.indexOf(id), target }, inv.id, rng || (() => 0.2));
}
function auto(s) {
  let guard = 0;
  while (s.pendingChoice && guard++ < 12) {
    E.act(s, { type: 'choose', choice: s.pendingChoice.options[0].key }, s.pendingChoice.inv, () => 0.2);
  }
}
function enemy(s, id, loc, extra) {
  const inv = s.players[0];
  const e = Object.assign({
    id: id, name: id, health: 4, maxHealth: 4, fight: 2, evade: 2, damage: 1, horror: 1,
    location: loc || inv.location, engaged: false, engagedWith: [], exhausted: false
  }, extra || {});
  s.enemies.push(e);
  return e;
}
function attach(s, cardId, enemyId) {
  put(s, cardId, enemyId);
  return (s.attachments || []).filter((a) => a.cardId === cardId)[0];
}

ok('批次 6：fallback 清零', P.cardEffectAudit.fallback === 0, P.cardEffectAudit.compiled + '/' + P.cardEffectAudit.fallback);

const guts = fresh();
const gutsInv = guts.players[0];
gutsInv.damage = 2;
const gutsEnemy = enemy(guts, 'guts1', null, { engaged: true, engagedWith: [gutsInv.id], health: 5, maxHealth: 5 });
put(guts, '10017', 'guts1');
ok('10017 一身是胆：自身 2 点伤害移到敌人', gutsInv.damage === 0 && gutsEnemy.health === 3, gutsInv.damage + '/' + gutsEnemy.health);

const rotA = fresh();
const rotAEnemy = enemy(rotA, 'rotA1', null, { health: 3 });
const rotAAtt = attach(rotA, '10086', 'rotA1');
const rotACtx = { enemy: rotAEnemy, target: null, cancel: false };
E.runHooks('enemyWouldAttack', rotA, rotACtx);
ok('10086 深渊腐烂：附属敌人不能攻击', !!rotAAtt && rotACtx.cancel === true, rotACtx.cancel);

const rotB = fresh();
const rotBEnemy = enemy(rotB, 'rotB1', null, { health: 5, maxHealth: 5 });
const rotBInv = rotB.players[0];
attach(rotB, '10087', 'rotB1');
const rotBRes = rotBInv.resources;
E.helpers.damageEnemy(rotB, rotBEnemy, 5);
ok('10087 琥魄腐烂：敌人被击败获得印刷生命资源', rotBInv.resources === rotBRes + 5 && (rotB.attachments || []).every((a) => a.cardId !== '10087'), rotBInv.resources);

const rotC = fresh();
const rotCEnemy = enemy(rotC, 'rotC1', null, { fight: 3, evade: 3 });
attach(rotC, '10088', 'rotC1');
const rotCCtx = { enemy: rotCEnemy, fight: 2, evade: 2 };
E.runHooks('enemyStatModifiers', rotC, rotCCtx);
ok('10088 流脓腐烂：附属敌人 -1 攻击/-1 躲避', rotCCtx.fight === 1 && rotCCtx.evade === 1, rotCCtx.fight + '/' + rotCCtx.evade);

const rotD = fresh();
const rotDEnemy = enemy(rotD, 'rotD1', null, { health: 3 });
attach(rotD, '10089', 'rotD1');
E.runHooks('roundEnd', rotD, {});
ok('10089 猩红腐烂：轮末对附属敌人造成 1 伤害', rotDEnemy.health === 2, rotDEnemy.health);

const rotE = fresh();
const rotEInv = rotE.players[0];
const rotEEnemy = enemy(rotE, 'rotE1', null, {});
attach(rotE, '10090', 'rotE1');
const rotELink = (rotE.locations[rotEInv.location].links || [])[0];
const rotEMoved = E.helpers.enterEnemyLocation(rotE, rotEEnemy, rotELink);
ok('10090 霉绿腐烂：附属敌人不能移动', rotEMoved === false && rotEEnemy.location === rotEInv.location, rotEMoved + '/' + rotEEnemy.location);

const rescue = fresh();
const rescueInv = rescue.players[0];
const rescueHere = enemy(rescue, 'rescueHere', null, { elite: false });
const linkId = (rescue.locations[rescueInv.location].links || [])[0];
const rescueElite = enemy(rescue, 'rescueElite', linkId, { elite: true });
put(rescue, '10112');
ok('10112 围魏救赵：非精英自动躲避，精英受 1 伤害', rescueHere.exhausted === true && rescueElite.health === 3, rescueHere.exhausted + '/' + rescueElite.health);

const snatch = fresh();
const snatchInv = snatch.players[0];
snatchInv.damage = 3; snatchInv.horror = 2;
snatchInv.assets = ['medkit'];
snatchInv.assetInstances = [{ id: 'medkit' }];
snatchInv.soakAssets = [{ id: 'medkit', name: '医疗包', health: 2, healthMax: 2, sanity: 1, sanityMax: 1 }];
snatchInv.hand = [];
put(snatch, '10115');
auto(snatch);
ok('10115 阴差阳错：转移 3 点伤害/恐惧并击败支援抽 1', snatchInv.damage === 1 && snatchInv.horror === 1 && snatchInv.assets.indexOf('medkit') < 0 && snatchInv.hand.length === 1 && (snatch.gameRemoved || []).indexOf('10115') >= 0, snatchInv.damage + '/' + snatchInv.horror + '/' + snatchInv.hand.length);

const wait = fresh();
const waitInv = wait.players[0];
put(wait, '10129');
E.act(wait, { type: 'endTurn' }, waitInv.id, () => 0.2);
ok('10129 静候时机：下回合额外 2 行动并已就绪', waitInv.actions === 5, waitInv.actions);
E.act(wait, { type: 'endTurn' }, waitInv.id, () => 0.2);
ok('10129 静候时机：额外行动在用完后移除', waitInv.actions === 3, waitInv.actions);

const weather = fresh();
const weatherInv = weather.players[0];
put(weather, '11091');
E.act(weather, { type: 'choose', choice: 'int' }, weatherInv.id, () => 0.2);
const weatherEff = (weather.effects || []).filter((e) => e.source === '好天气')[0];
ok('11091 好天气：选择智力后全体 +2', !!weatherEff && weatherEff.stat === 'int' && weatherEff.value === 2, weatherEff && weatherEff.stat);
weather.phase = 'investigation';
E.runHooks('phaseStarted', weather, { phase: 'investigation' });
ok('11091 好天气：调查阶段开始时移除', (weather.effects || []).every((e) => e.source !== '好天气') && (weather.eventAssets || []).every((x) => x.cardId !== '11091'), (weather.effects || []).length);

const shortRest = fresh(['detective', 'scholar']);
const srInv = shortRest.players[0];
const srOther = shortRest.players[1];
srInv.damage = 3;
srOther.damage = 3;
put(shortRest, '11096', srOther.id);
E.act(shortRest, { type: 'choose', choice: 'p:' + srOther.id }, srInv.id, () => 0.2);
E.act(shortRest, { type: 'choose', choice: 'damage' }, srInv.id, () => 0.2);
ok('11096 短休：定向治愈所选调查员 1 点伤害', srOther.damage === 2 && srInv.damage === 3, srOther.damage + '/' + srInv.damage);

const vortex = fresh();
const vortexInv = vortex.players[0];
const vortexHere = enemy(vortex, 'vortexHere', null, { elite: false });
const vortexKeep = enemy(vortex, 'vortexKeep', null, { elite: true });
put(vortex, '11124', vortexInv.location);
ok('11124 次元旋涡：非精英敌人暂离场，精英保留', vortex.enemies.indexOf(vortexHere) < 0 && vortex.enemies.indexOf(vortexKeep) >= 0 && (vortex.setAsideEnemies || []).length === 1, (vortex.setAsideEnemies || []).length);
E.runHooks('roundEnd', vortex, {});
ok('11124 次元旋涡：轮末以横置状态放回', vortex.enemies.indexOf(vortexHere) >= 0 && vortexHere.exhausted === true, vortexHere.exhausted);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
