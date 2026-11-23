/* fallback 批次 3：攻击强化、敌人位移、牌库顶检索与额外行动 */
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
function put(s, id, target) {
  const inv = s.players[0];
  E.registerContent({ cards: { [id]: Object.assign({}, P.cards[id], { cost: 0 }) } });
  inv.hand.push(id);
  return E.act(s, { type: 'play', index: inv.hand.indexOf(id), target }, inv.id, () => 0.2);
}
function auto(s) {
  let guard = 0;
  while (s.pendingChoice && guard++ < 10) {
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
function linkOf(s) { return (s.locations[s.players[0].location] || {}).links[0]; }

ok('批次 3：fallback 清零', P.cardEffectAudit.fallback === 0, P.cardEffectAudit.compiled + '/' + P.cardEffectAudit.fallback);

const luck = fresh(['detective', 'scholar']);
const ally = luck.players[1].id;
const luckPlay = put(luck, '60528', ally);
ok('60528 只能作为检定将失败反应打出', !!luckPlay && luckPlay.ok === false && luck.players[0].hand.indexOf('60528') >= 0, luckPlay && luckPlay.msg);

const luck2 = fresh();
put(luck2, '01080');
const luck2Effect = luck2.effects.find((e) => e.kind === 'testBonus' && e.scope === 'nextTest');
ok('01080 运气好：自身下一次检定 +2', !!luck2Effect && luck2Effect.value === 2, luck2Effect && luck2Effect.value);

const brave = fresh();
put(brave, '54010');
const braveChoice = brave.pendingChoice;
ok('54010 勇闯火线：打出后进入选择', !!braveChoice && braveChoice.id === 'event-54010' && braveChoice.options.length === 5, braveChoice && braveChoice.options.length);
E.act(brave, { type: 'choose', choice: 'all5' }, brave.players[0].id, () => 0.2);
const baseCtx = { inv: brave.players[0], statKey: 'combat', base: 4, bonus: 0 };
E.applyEffectsToTest(brave, baseCtx);
ok('54010 勇闯火线：四项技能基础值设为 5', baseCtx.base === 5 && brave.effects.filter((e) => e.kind === 'statSet').length === 4, baseCtx.base + '/' + brave.effects.filter((e) => e.kind === 'statSet').length);

const wipe = fresh();
const we = enemy(wipe, 'wipe1', null, { damage: 2, horror: 2 });
put(wipe, '50008', 'wipe1');
ok('50008 记忆抹消：敌人 -1 伤害与恐惧', we.damage === 1 && we.horror === 1 && we.blankText === true, we.damage + '/' + we.horror);
E.runHooks('phaseStarted', wipe, { phase: 'investigation' });
ok('50008 记忆抹消：阶段结束后恢复', we.damage === 2 && we.horror === 2 && !we.blankText, we.damage + '/' + we.horror);

const blank = fresh();
const be = enemy(blank, 'blank1', null, { damage: 2 });
put(blank, '01068', 'blank1');
ok('01068 记忆抹消：文本空白', be.blankText === true && be.damage === 2, be.blankText);

const blood = fresh();
const bloodEnemy = enemy(blood, 'blood1', null, { fight: 2, health: 5 });
blood.players[0].damage = 0;
put(blood, '53001', 'blood1');
ok('53001 鲜血失色：自伤 2，意志攻击 +2/+2', blood.players[0].damage === 2 && bloodEnemy.health === 2, blood.players[0].damage + '/' + bloodEnemy.health);

const blood2 = fresh();
const bloodEnemy2 = enemy(blood2, 'blood2', null, { fight: 2, health: 6 });
put(blood2, '04266', 'blood2');
ok('04266 鲜血失色：自伤 3，意志攻击 +3/+3', blood2.players[0].damage === 3 && bloodEnemy2.health === 2, blood2.players[0].damage + '/' + bloodEnemy2.health);

const impro = fresh();
const improEnemy = enemy(impro, 'impro1', null, { fight: 4, health: 4 });
put(impro, '11092', 'impro1');
ok('11092 临时武器：攻击值 -2', improEnemy.health === 3, improEnemy.health);

const impro2 = fresh();
const improEnemy2 = enemy(impro2, 'impro2', null, { fight: 2, health: 4 });
put(impro2, '04033', 'impro2');
ok('04033 临时武器：攻击值 -1', improEnemy2.health === 3, improEnemy2.health);

const psycho = fresh(['detective', 'scholar']);
const ph = psycho.players[1].hand.length;
const pd = psycho.players[1].deck.length;
put(psycho, '60264', psycho.players[1].id);
const psychoChoice = psycho.pendingChoice;
ok('60264 精神分析：进入抽牌/治愈选择', !!psychoChoice && psychoChoice.options.length === 2, psychoChoice && psychoChoice.options.length);
E.act(psycho, { type: 'choose', choice: psycho.pendingChoice.options[0].key }, psycho.players[0].id, () => 0.2);
auto(psycho);
ok('60264 精神分析：目标揭示牌库顶 3 并取得 1 张', psycho.players[1].hand.length === ph + 1 && psycho.players[1].deck.length === pd - 1, psycho.players[1].hand.length + '/' + psycho.players[1].deck.length);

const psycho2 = fresh(['detective', 'scholar']);
psycho2.players[1].location = psycho2.players[0].location;
psycho2.players.forEach((p) => { p.horror = 2; p.resources = 20; });
put(psycho2, '60278');
auto(psycho2);
ok('60278 精神分析：同地点每位各取 1 张并治愈 2 恐惧', psycho2.players[0].horror === 0 && psycho2.players[1].horror === 0 && psycho2.players[0].hand.length === 6 && psycho2.players[1].hand.length === 6, psycho2.players[0].horror + '/' + psycho2.players[1].horror);

const guide = fresh(['detective', 'scholar']);
const guideTarget = guide.players[1].id;
put(guide, '09053', guideTarget);
const guideAction = guide.effects.find((e) => e.kind === 'extraAction' && String(e.invId) === String(guideTarget));
const guideBonus = guide.effects.find((e) => e.kind === 'testBonus' && String(e.invId) === String(guideTarget));
E.act(guide, { type: 'endTurn' }, guide.players[0].id, () => 0.2);
ok('09053 指导：额外行动与全技能 +1', !!guideAction && !!guideBonus && guide.inv.id === guideTarget && guide.inv.actions === 4, guide.inv.id + '/' + guide.inv.actions);

const guide2 = fresh(['detective', 'scholar']);
put(guide2, '03265', guide2.players[1].id);
E.act(guide2, { type: 'endTurn' }, guide2.players[0].id, () => 0.2);
ok('03265 指导：目标回合额外 1 行动', guide2.inv.actions === 4, guide2.inv.actions);

const pep = fresh(['detective', 'scholar']);
pep.players[1].hand.push('10041');
put(pep, '11116', pep.players[1].id);
ok('11116 励志演讲：目标免费打出盟友', pep.players[1].assets.includes('10041'), pep.players[1].assets.join(','));

const pep2 = fresh(['detective', 'scholar']);
pep2.players[1].hand.push('10041');
put(pep2, '09028', pep2.players[1].id);
ok('09028 励志演讲：目标盟友费用 -3', pep2.players[1].assets.includes('10041') && pep2.players[1].resources === 20, pep2.players[1].assets.join(',') + '/' + pep2.players[1].resources);

const come = fresh();
const link = linkOf(come);
const ce = enemy(come, 'come1', link, { fight: 2, health: 4 });
put(come, '60114', 'come1');
ok('60114 到这儿来：拉近、交战并攻击', ce.location === come.players[0].location && ce.engaged && ce.health === 3, ce.location + '/' + ce.health);

const come2 = fresh();
const ce2 = enemy(come2, 'come2', null, { fight: 2, health: 4 });
come2.locations[come2.players[0].location].revealed = true;
put(come2, '60123', 'come2');
ok('60123 到这儿来：拉近并交战', ce2.location === come2.players[0].location && ce2.engaged, ce2.location);

const charm = fresh();
const chLink = linkOf(charm);
const che = enemy(charm, 'charm1', chLink, { damage: 2, horror: 3, engaged: true, engagedWith: [charm.players[0].id] });
put(charm, '60466', 'charm1');
auto(charm);
ok('60466 精神魅惑：拉近交战并获得伤害+恐惧资源', che.location === charm.players[0].location && che.engaged && charm.players[0].resources === 20 + 5, che.location + '/' + charm.players[0].resources);

const swap = fresh();
const sLink = linkOf(swap);
const se = enemy(swap, 'swap1', sLink);
const oldHome = swap.players[0].location;
put(swap, '08108', 'swap1');
auto(swap);
ok('08108 虚影易位：与敌人交换位置', swap.players[0].location === sLink && se.location === oldHome, swap.players[0].location + '/' + se.location);

const swap2 = fresh();
const otherLoc = Object.keys(swap2.locations).filter((id) => id !== swap2.players[0].location)[0];
swap2.locations[otherLoc].revealed = true;
const se2 = enemy(swap2, 'swap2', otherLoc);
const oldHome2 = swap2.players[0].location;
put(swap2, '08110', 'swap2');
auto(swap2);
ok('08110 虚影易位：任意已揭示地点交换', swap2.players[0].location === otherLoc && se2.location === oldHome2, swap2.players[0].location + '/' + se2.location);

const badBlocked = fresh();
enemy(badBlocked, 'bad0', null, { health: 4 });
const badBlockResult = put(badBlocked, '60525', 'bad0');
ok('60525 狗屎运：未失败的躲避检定不能打出', !!badBlockResult && badBlockResult.ok === false, badBlockResult && badBlockResult.msg);

const bad = fresh();
const badE = enemy(bad, 'bad1', null, { health: 4 });
bad.lastTest = { inv: bad.players[0].id, success: false, evade: true, by: 1, evadeEnemyId: 'bad1' };
put(bad, '60525', 'bad1');
ok('60525 狗屎运：敌人放到遭遇牌库底', !bad.enemies.some((e) => e.id === 'bad1') && bad.encounter.deck[0].key === 'bad1', bad.encounter.deck[0].key);

const top = fresh();
const topE = enemy(top, 'top1', null, { health: 4 });
top.lastTest = { inv: top.players[0].id, success: false, evade: true, by: 1, evadeEnemyId: 'top1' };
put(top, '04034', 'top1');
ok('04034 狗屎运：敌人放到遭遇牌库顶', top.encounter.deck[top.encounter.deck.length - 1].key === 'top1', top.encounter.deck[top.encounter.deck.length - 1].key);

console.log('\n  fallback-batch3: ' + pass + ' passed, ' + fail + ' failed');
if (fail) process.exit(1);




