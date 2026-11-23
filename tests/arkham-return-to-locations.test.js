/* 重返地点被动：核心包 17 张 */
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
  'arkham-official-return-to.js', 'arkham-official-return-to-locations.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;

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
function leave(sc, state, inv, cardId) {
  const { id } = locFor(sc, cardId);
  inv.location = id;
  sc.hooks.leaveLocation(state, { location: id, inv });
}

const core = ['50013','50014','50015','50016','50017','50018','50019','50020','50021','50027','50028','50029','50030','50033','50034','50035','50036'];
ok('核心 17 张全部有规格', core.every((id) => E.returnToLocationSpecs[id]), core.length);
ok('核心 17 张全部挂到剧本', core.every((id) => {
  const sc = E.SCENARIOS[id === '50013' || id === '50014' || id === '50015' || id === '50016' || id === '50017' || id === '50018' || id === '50019' || id === '50020' || id === '50021' ? 'oa_50011' : id === '50027' || id === '50028' || id === '50029' || id === '50030' ? 'oa_50025' : 'oa_50032a'];
  return sc.returnToLocationCards[id] && sc.locations[sc.returnToLocationCards[id]];
}));

// 50013 书房
{
  const sc = E.SCENARIOS.oa_50011;
  const s = init('oa_50011', ['detective', 'scholar']);
  const a = s.players[0], b = s.players[1];
  a.actions = 3;
  const { id } = locFor(sc, '50013');
  a.location = id;
  ok('50013 非队长被拒', !!sc.locationAbilities[id].can(s, b));
  const before = a.hand.length;
  use(sc, s, a, '50013');
  ok('50013 队长抽 3', a.hand.length === before + 3, a.hand.length - before);
}

// 50014 会客厅
{
  const sc = E.SCENARIOS.oa_50011;
  const s = init('oa_50011');
  const inv = s.players[0];
  enter(sc, s, inv, '50014');
  ok('50014 禁抽', inv.noDrawActions === true);
  leave(sc, s, inv, '50014');
  ok('50014 离场恢复', inv.noDrawActions === false);
}

// 50015 卧室
{
  const sc = E.SCENARIOS.oa_50011;
  const s = init('oa_50011');
  const inv = s.players[0];
  const { id, loc } = locFor(sc, '50015');
  inv.location = id;
  const before = inv.hand.length;
  sc.hooks.investigate(s, { location: loc, success: false, inv });
  ok('50015 调查失败弃 1', inv.hand.length === before - 1 || before === 0, before + '->' + inv.hand.length);
}

// 50016 浴室
{
  const sc = E.SCENARIOS.oa_50011;
  const s = init('oa_50011');
  const inv = s.players[0];
  const { id, loc } = locFor(sc, '50016');
  inv.location = id;
  inv.actions = 3;
  sc.hooks.testResolved(s, { location: loc, inv, success: false, token: 'skull' });
  ok('50016 符号失败清空行动', inv.actions === 0, inv.actions);
}

// 50019 开阔坟场，强制失败
{
  const sc = E.SCENARIOS.oa_50011;
  const s = init('oa_50011', ['detective', 'scholar']);
  const inv = s.players[0];
  const { id, loc } = locFor(sc, '50019');
  inv.location = id;
  const old = H.runTestThen;
  H.runTestThen = function (state, stat, diff, rng, opts, cb) { cb(false, diff, { total: 1, diff: 3 }); };
  const before0 = s.players[0].hand.length, before1 = s.players[1].hand.length;
  sc.hooks.enterLocation(s, { location: id, inv, wasRevealed: false });
  H.runTestThen = old;
  ok('50019 失败按差值弃牌', s.players[0].hand.length < before0 && s.players[1].hand.length < before1,
    (before0 - s.players[0].hand.length) + '/' + (before1 - s.players[1].hand.length));
}

// 50021 食尸鬼洞穴
{
  const sc = E.SCENARIOS.oa_50011;
  const s = init('oa_50011');
  const inv = s.players[0];
  const { id, loc } = locFor(sc, '50021');
  inv.location = id;
  const old = H.runTestThen;
  H.runTestThen = function (state, stat, diff, rng, opts, cb) { cb(false); };
  sc.hooks.enterLocation(s, { location: id, inv, wasRevealed: false });
  H.runTestThen = old;
  ok('50021 失败生成鼠群', s.enemies.some((e) => e.key === 'rats'), s.enemies.length);
}

// 50027 东城区
{
  const sc = E.SCENARIOS.oa_50025;
  const s = init('oa_50025');
  const inv = s.players[0];
  inv.assetInstances = [{ name: '测试支援', uses: 1 }];
  use(sc, s, inv, '50027');
  ok('50027 支援 +2 标记', inv.assetInstances[0].uses === 3, inv.assetInstances[0].uses);
  let blocked = false;
  try { use(sc, s, inv, '50027'); blocked = !!(sc.locationAbilities[locFor(sc, '50027').id].can(s, inv)); } catch (e) {}
  ok('50027 每场一次', blocked);
}

// 50029 大学
{
  const sc = E.SCENARIOS.oa_50025;
  const s = init('oa_50025');
  const inv = s.players[0];
  inv.horror = 0; inv.clues = 0;
  use(sc, s, inv, '50029');
  ok('50029 受 2 恐惧得 1 线索', inv.horror === 2 && inv.clues === 1, inv.horror + '/' + inv.clues);
}

// 50030 河岸城
{
  const sc = E.SCENARIOS.oa_50025;
  const s = init('oa_50025');
  const inv = s.players[0];
  E.CARDS['01020'] = E.CARDS['01020'] || { name: '测试手牌' };
  E.CARDS['01020'].willpowerIcons = 2;
  inv.hand = ['01020', '01020'];
  s.enemies.push({ key: 'testcultist', name: '异教徒', traits: '异教徒', doom: 3, health: 3, location: inv.location, engaged: false });
  use(sc, s, inv, '50030');
  ok('50030 弃牌并移除 2 毁灭', inv.hand.length === 1 && s.enemies[0].doom === 1, inv.hand.length + '/' + s.enemies[0].doom);
}

// 50033 密林涌动
{
  const sc = E.SCENARIOS.oa_50032a;
  const s = init('oa_50032a');
  const inv = s.players[0];
  const { id, loc } = locFor(sc, '50033');
  inv.location = id;
  sc.hooks.testResolved(s, { location: loc, inv, success: true, token: '0' });
  ok('50033 成功获得涌动', s._rtPendingSurge === true && s._rtSurgeRound === s.round);
}

// 50034 / 50036 额外标记
for (const [cardId, mode] of [['50034', 'investigate'], ['50036', 'evade']]) {
  const sc = E.SCENARIOS.oa_50032a;
  const s = init('oa_50032a');
  const inv = s.players[0];
  const { id, loc } = locFor(sc, cardId);
  inv.location = id;
  s.testFlow = { opts: { [mode]: true } };
  ok(cardId + ' 额外标记', sc.revealAnotherToken(s, '0', inv) === true);
  ok(cardId + ' 每次检定一次', sc.revealAnotherToken(s, '0', inv) === false);
}

// 50035 伤害上限
{
  const sc = E.SCENARIOS.oa_50032a;
  const s = init('oa_50032a');
  const inv = s.players[0];
  const { id } = locFor(sc, '50035');
  ok('50035 单次伤害封顶 1', sc.modifyEnemyDamage(s, inv, { location: id }, 3) === 1, sc.modifyEnemyDamage(s, inv, { location: id }, 3));
}

ok('核心被动覆盖剧本数', E.returnToLocationPassiveCount() === 39, E.returnToLocationPassiveCount());

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');

