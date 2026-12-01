/* 重返地点被动：114 张覆盖与四战役行为抽样 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js', 'arkham-official-dunwich.js',
  'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
  'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
  'arkham-official-tde-06168.js', 'arkham-official-tde-06206.js',
  'arkham-official-tde-06247.js', 'arkham-official-tde-06286.js',
  'arkham-official-tde-06333.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js',
  'arkham-official-return-to.js', 'arkham-official-return-to-locations.js',
  'arkham-official-return-to-locations-extra.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const fs = require('fs');
const DATA = require(fs.existsSync(path.join(root, 'tmp', 'return-locations.json'))
  ? path.join(root, 'tmp', 'return-locations.json')
  : path.join(root, 'tests', 'fixtures', 'return-locations.json'));
const ALL = DATA.items || DATA;

function init(key, players) {
  return E.createInitial([], () => 0.1, { scenario: key, investigators: players || ['detective'] });
}
function locFor(sc, cardId) {
  const id = sc.returnToLocationCards[String(cardId)];
  return { id, loc: sc.locations[id] };
}
function use(sc, state, inv, cardId) {
  const { id } = locFor(sc, cardId);
  const ab = sc.locationAbilities[id];
  if (!ab) return { ok: false, msg: 'no ability' };
  return ab.use(state, inv, state.locations[id], () => 0.1);
}
function enter(sc, state, inv, cardId) {
  const { id, loc } = locFor(sc, cardId);
  inv.location = id;
  sc.hooks.enterLocation(state, { location: id, inv, wasRevealed: false });
  return loc;
}

ok('卡面数据 114 张', ALL.length === 114, ALL.length);
ok('规格覆盖 114 张', ALL.every((x) => E.returnToLocationSpecs[String(x.cardId)]), ALL.filter((x) => !E.returnToLocationSpecs[String(x.cardId)]).length);
ok('每个规格都有落点', ALL.every((x) => {
  const s = E.returnToLocationSpecs[String(x.cardId)];
  return !!(s && (s.fn || s.on || s.enter || s.test || (s.kind === 'action' && s.use) || s.shroudMod || s.resign || s.haunted || s.note));
}));
ok('四战役分布 23/22/27/25', ALL.filter((x) => /^51/.test(x.cardId)).length === 23
  && ALL.filter((x) => /^52/.test(x.cardId)).length === 22
  && ALL.filter((x) => /^53/.test(x.cardId)).length === 27
  && ALL.filter((x) => /^54/.test(x.cardId)).length === 25);

// 51013 沃伦天文台
{
  const sc = E.SCENARIOS.oa_51012;
  const s = init('oa_51012');
  const inv = s.players[0];
  const { id, loc } = locFor(sc, '51013');
  inv.location = id;
  const before = inv.deck.length + inv.discard.length;
  sc.hooks.clueGained(s, { location: loc, inv, amount: 1 });
  ok('51013 发现线索弃牌库顶 3', inv.deck.length + inv.discard.length === before && (inv.discard.length > 0), inv.discard.length);
}

// 51030 行李车厢
{
  const sc = E.SCENARIOS.oa_51025;
  const s = init('oa_51025');
  const inv = s.players[0];
  const { id, loc } = locFor(sc, '51030');
  inv.location = id; inv.hand = ['01001']; loc.clues = 1;
  const before = inv.hand.length;
  use(sc, s, inv, '51030');
  ok('51030 弃手牌换 1 线索', inv.clues === 1 && inv.hand.length === before - 1, inv.clues);
}

// 51033 公共空地
{
  const sc = E.SCENARIOS.oa_51032;
  const s = init('oa_51032');
  const inv = s.players[0];
  enter(sc, s, inv, '51033');
  ok('51033 禁抽禁资源', inv.noDrawActions === true && inv.noResourceActions === true);
}

// 52041 蒙巴纳斯
{
  const sc = E.SCENARIOS.oa_52040;
  const s = init('oa_52040');
  const inv = s.players[0];
  const { id, loc } = locFor(sc, '52041');
  inv.location = id; inv.hand = ['01001', '01002', '01003'];
  const before = inv.hand.length;
  sc.hooks.clueGained(s, { location: loc, inv, amount: 1 });
  ok('52041 发现线索弃意志图标手牌', inv.hand.length < before || inv.horror > 0, before + '->' + inv.hand.length);
}

// 53021 彩砖石室
{
  const sc = E.SCENARIOS.oa_53017;
  const s = init('oa_53017');
  const inv = s.players[0];
  const { id, loc } = locFor(sc, '53021');
  inv.location = id; s.tfaSupplies = { water: true }; s.locations[id].doom = 1;
  use(sc, s, inv, '53021');
  ok('53021 净水移除毁灭', s.locations[id].doom === 0, s.locations[id].doom);
}

// 53034b 装货码头
{
  const sc = E.SCENARIOS.oa_53028;
  const s = init('oa_53028');
  const inv = s.players[0];
  const { id, loc } = locFor(sc, '53034b');
  inv.location = id;
  enter(sc, s, inv, '53034b');
  sc.hooks.roundEnd(s, { round: 1 });
  ok('53034b 4 资源且轮末减 1', s.locations[id].resources === 3, s.locations[id].resources);
}

// 54050 法兰西山
{
  const sc = E.SCENARIOS.oa_54049;
  const s = init('oa_54049');
  const inv = s.players[0];
  const { id, loc } = locFor(sc, '54050');
  inv.location = id; s.locations[id].breaches = 2; s.act.breaches = 0;
  use(sc, s, inv, '54050');
  ok('54050 裂口移入当前场景', (Number(s.act.breaches) || 0) === 2 && s.locations[id].breaches === 0, s.act.breaches);
}

// 53066 时间倒流
{
  const sc = E.SCENARIOS.oa_53066;
  ok('53066 已继承', sc && sc.fidelity === 'manual' && sc.returnToOf === 'oa_04344' && sc.act.length === 3, sc && sc.act.length);
  const s = init('oa_53066');
  ok('53066 开局', s.players.length === 1 && s.act.stage === 1 && s.agenda.none === true);
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);

