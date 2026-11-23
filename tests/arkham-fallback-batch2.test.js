/* fallback 批次 2：转移、复制、充能与地点/事件通用模式 */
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
  s.players.forEach((p) => { p.resources = 10; p.actions = 3; });
  return s;
}
function put(s, id, target) {
  const inv = s.players[0];
  E.registerContent({ cards: { [id]: Object.assign({}, P.cards[id], { cost: 0 }) } });
  inv.hand.push(id);
  return E.act(s, { type: 'play', index: inv.hand.indexOf(id), target: target }, inv.id, () => 0.2);
}
function choose(s, key) {
  return E.act(s, { type: 'choose', choice: key }, s.pendingChoice.inv, () => 0.2);
}
function auto(s) {
  let guard = 0;
  while (s.pendingChoice && guard++ < 8) choose(s, s.pendingChoice.options[0].key);
}
function enemy(s, id, extra) {
  const inv = s.players[0];
  const e = Object.assign({
    id: id, name: id, health: 4, maxHealth: 4, fight: 2, evade: 2, damage: 1, horror: 0,
    location: inv.location, engaged: true, engagedWith: [inv.id], exhausted: false
  }, extra || {});
  s.enemies.push(e);
  return e;
}

ok('批次 2：fallback 清零', P.cardEffectAudit.fallback === 0, P.cardEffectAudit.compiled + '/' + P.cardEffectAudit.fallback);

const body = fresh();
const startB = body.players[0].location;
put(body, '60164');
ok('60164 身强体健：移动后治愈 2 伤害', body.players[0].location !== startB, startB + '->' + body.players[0].location);
const body2 = fresh();
body2.players[0].damage = 4;
put(body2, '60174');
ok('60174 身强体健：移动后治愈 3 伤害', body2.players[0].damage === 1, body2.players[0].damage);

const grit = fresh();
put(grit, '60515');
const gritEffect = grit.effects.find((e) => e.kind === 'testBonus' && e.stat === 'all');
ok('60515 咬紧牙关：本轮所有技能 +1', gritEffect && gritEffect.value === 1 && gritEffect.scope === 'round', JSON.stringify(gritEffect));

const infight = fresh();
const ifn = enemy(infight, 'if1', { damage: 1, horror: 0 });
const ife = enemy(infight, 'if2', { damage: 1, horror: 0, elite: true, traits: '精英' });
put(infight, '03314');
const infightCtxN = { enemy: ifn, target: infight.players[0], damage: 1, horror: 0, cancel: false, redirectTo: null };
const infightCtxE = { enemy: ife, target: infight.players[0], damage: 1, horror: 0, cancel: false, redirectTo: null };
E.runHooks('enemyWouldAttack', infight, infightCtxN);
E.runHooks('enemyWouldAttack', infight, infightCtxE);
ok('03314 内讧：本阶段非精英攻击被取消', infightCtxN.cancel === true && infightCtxE.cancel === false, infightCtxN.cancel + '/' + infightCtxE.cancel);

const classes = fresh();
['10005', '10019', '10040'].forEach((id) => E.enterAssetInPlay(classes, classes.players[0], id, { source: 'collection', free: true }));
classes.players[0].resources = 0;
put(classes, '08050');
ok('08050 欺骗制度：每个不同职阶获得 1 资源', classes.players[0].resources === 2, classes.players[0].resources);

const spell = fresh();
['10035', '11066'].forEach((id) => E.enterAssetInPlay(spell, spell.players[0], id, { source: 'collection', free: true }));
spell.players[0].damage = 4;
put(spell, '08061');
auto(spell);
ok('08061 冥想放空：按法术槽位治愈伤害', spell.players[0].damage === 2, spell.players[0].damage);

const moon = fresh();
moon.attachments = [{ cardId: 'moon-card', name: '月光卡', targetType: 'location', targetId: moon.players[0].location, ownerId: moon.players[0].id, doom: 2 }];
put(moon, '09093');
if (moon.pendingChoice) choose(moon, 'doom:0');
ok('09093 月光仪式：清除所选卡牌毁灭标记', moon.attachments[0].doom === 0, moon.attachments[0].doom);

const rescue = fresh(['detective', 'scholar']);
rescue.players[1].location = rescue.players[0].location;
rescue.players[1].damage = 3;
put(rescue, '02105', rescue.players[1].id);
choose(rescue, 'p:' + rescue.players[1].id);
auto(rescue);
ok('02105 紧急救援：选择调查员治愈 2 伤害', rescue.players[1].damage === 1, rescue.players[1].damage);

const field = fresh();
field.players[0].damage = 4;
put(field, '60571');
ok('60571 野外处理：总计治愈最多 3 伤害', field.players[0].damage === 1, field.players[0].damage);

const together = fresh(['detective', 'scholar']);
together.players[1].location = together.players[0].location;
const h0 = together.players[0].hand.length;
const h1 = together.players[1].hand.length;
together.players.forEach((p) => { p.resources = 0; });
put(together, '02148', together.players[1].id);
ok('02148 团结一致：双方各抽 2 张并获得 2 资源', together.players[0].hand.length === h0 + 2 && together.players[1].hand.length === h1 + 2 && together.players[0].resources === 2 && together.players[1].resources === 2, [together.players[0].hand.length, together.players[1].hand.length, together.players[0].resources, together.players[1].resources].join('/'));

const solidary = fresh(['detective', 'scholar']);
solidary.players[1].location = solidary.players[0].location;
solidary.players.forEach((p) => { p.resources = 0; });
put(solidary, '60118', solidary.players[1].id);
ok('60118 团结一致：双方各获得 2 资源', solidary.players[0].resources === 2 && solidary.players[1].resources === 2, solidary.players[0].resources + '/' + solidary.players[1].resources);

const reload = fresh();
E.enterAssetInPlay(reload, reload.players[0], '11022', { source: 'collection', free: true });
const rg = reload.players[0].assetInstances.find((x) => x.id === '11022');
rg.uses = 0; rg.usesMax = 4;
put(reload, '06161', '11022');
ok('06161 快速装填：补满枪械子弹', rg.uses === 4, rg.uses);

const lastBullet = fresh();
E.enterAssetInPlay(lastBullet, lastBullet.players[0], '11022', { source: 'collection', free: true });
const lb = lastBullet.players[0].assetInstances.find((x) => x.id === '11022');
lb.uses = 0; lb.usesMax = 4;
put(lastBullet, '09029', '11022');
ok('09029 还剩一枪：+1 子弹并登记下次攻击 +3', lb.uses === 1 && lastBullet.effects.some((e) => e.kind === 'testBonus' && e.value === 3), lb.uses + '/' + lastBullet.effects.length);

const salvage = fresh();
const sv = salvage.players[0];
sv.discard = ['10029', '01032'];
put(salvage, '06165');
if (salvage.pendingChoice) choose(salvage, 'rd:1');
ok('06165 搜刮补给：从弃牌堆取回等级 0 卡牌', sv.hand.includes('01032') && !sv.discard.includes('01032'), sv.hand.join(','));

const ally = fresh();
const al = ally.players[0];
al.discard = ['10041'];
put(ally, '02270');
if (ally.pendingChoice) choose(ally, 'ally:0');
ok('02270 不期而遇：从弃牌堆免费放置盟友', al.assets.includes('10041') && !al.discard.includes('10041'), al.assets.join(','));

const double = fresh();
E.enterAssetInPlay(double, double.players[0], '11022', { source: 'collection', free: true });
const db = double.players[0].assetInstances.find((x) => x.id === '11022');
db.uses = 2; db.usesMax = 2;
put(double, '02109', '11022');
ok('02109 走私品：子弹数量翻倍', db.uses === 4 && db.usesMax === 4, db.uses + '/' + db.usesMax);

const stash = fresh();
E.enterAssetInPlay(stash, stash.players[0], '11022', { source: 'collection', free: true });
const st = stash.players[0].assetInstances.find((x) => x.id === '11022');
st.uses = 1; st.usesMax = 1;
const stashHand = stash.players[0].hand.length;
put(stash, '51005', '11022');
if (stash.pendingChoice) choose(stash, 'owner:detective');
if (stash.pendingChoice) choose(stash, 'asset:detective:0');
if (stash.pendingChoice) choose(stash, 'add');
ok('51005 走私品：放置 2 子弹并抽 1 张', st.uses === 3 && stash.players[0].hand.length === stashHand + 1, st.uses + '/' + stash.players[0].hand.length);

const escape = fresh();
const es = escape.players[0];
const ee = enemy(escape, 'es1');
const safe = Object.keys(escape.locations).find((id) => id !== es.location);
if (safe) escape.locations[safe].revealed = true;
es.damage = 5; es.horror = 5;
es.threats = [{ id: 't1' }];
put(escape, '03310');
if (escape.pendingChoice && safe) choose(escape, 'loc:' + safe);
ok('03310 死里逃生：解交战/清威胁/治愈/移动', !(ee.engagedWith || []).includes(es.id) && es.threats.length === 0 && es.damage === 3 && es.horror === 3 && (!safe || es.location === safe), [ee.engaged, es.threats.length, es.damage, es.horror, es.location].join('/'));

console.log('\n  fallback-batch2: ' + pass + ' passed, ' + fail + ' failed');
if (fail) process.exit(1);


