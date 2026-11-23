/* 重返地点 8 张静态/规则卡的引擎通道验收 */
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

function init(key, players) {
  return E.createInitial([], () => 0.1, { scenario: key, investigators: players || ['detective'] });
}

/* 54022 不能取消/忽略，遭遇获得险境 */
{
  const st = init('oa_54017');
  const id = E.SCENARIOS.oa_54017.returnToLocationCards['54022'];
  st.inv.location = id;
  ok('54022 本地取消被禁止', E.cancelAllowed(st, st.inv) === false);
  const danger = st.locations[Object.keys(st.locations).find((k) => k !== id)];
  st.inv.location = danger.id;
  ok('54022 离开后恢复取消', E.cancelAllowed(st, st.inv) === true);
}

/* 54021 女巫群体攻击每位调查员且不横置 */
{
  const st = init('oa_54017', ['detective', 'detective']);
  const id = E.SCENARIOS.oa_54017.returnToLocationCards['54021'];
  const loc = st.locations[id];
  loc.inPlay = true; loc.revealed = true;
  st.players.forEach((p) => { p.location = id; p.damage = 0; p.horror = 0; });
  st.inv = st.players[0];
  const e = H.spawnEnemy(st, 'ghoul', id);
  e.name = '女巫'; e.traits = '女巫'; e.damage = 1; e.horror = 1;
  e.health = 5; e.maxHealth = 5; e.exhausted = false;
  e.engagedWith = [st.players[1].id]; e.engaged = true;
  E.runEnemyPhase(st, () => 0.1);
  ok('54021 每位调查员各受 1 伤害', st.players.every((p) => p.damage === 1), st.players.map((p) => p.damage).join('/'));
  ok('54021 每位调查员各受 1 恐惧', st.players.every((p) => p.horror === 1), st.players.map((p) => p.horror).join('/'));
  ok('54021 群体攻击后不横置', e.exhausted === false);
}

/* 53044 本地控制卡牌上的伤害/恐惧不能治愈 */
{
  const st = init('oa_53038');
  const inv = st.inv;
  inv.location = 'bb_coyoacan';
  inv.damage = 3; inv.horror = 2;
  ok('53044 科约阿坎区禁止治疗', E.canHeal(st, inv) === false);
  ok('53044 治疗量被拦截', E.healInvestigator(st, inv, 'damage', 2) === 0 && inv.damage === 3);
  inv.location = Object.keys(st.locations).find((k) => k !== 'bb_coyoacan');
  ok('53044 离开后治疗恢复', E.healInvestigator(st, inv, 'horror', 2) === 2 && inv.horror === 0);
}

/* 54059 本地不能花费线索 */
{
  const st = init('oa_54056');
  const id = E.SCENARIOS.oa_54056.returnToLocationCards['54059'];
  st.inv.location = id;
  ok('54059 星际深渊禁止花费线索', E.canSpendClues(st, st.inv) === false);
  st.inv.location = '05332';
  ok('54059 离开后可以花费线索', E.canSpendClues(st, st.inv) === true);
}

/* 54058/54059/54060 宇宙网格放置 */
{
  const st = init('oa_54056');
  const sc = E.SCENARIOS.oa_54056;
  const beforeDeck = st.flags.bbtCosmos.length;
  const rift = sc.returnToLocationCards['54058'];
  const placed = E.cosmosPlaceReturn(st, st.inv, rift);
  const l = st.locations[rift];
  ok('54058 能从 Cosmos 放到网格', placed && l.inPlay && l.gx != null && l.gy != null);
  ok('54058 放置后有相邻连接', l.links.length > 0, l.links.length);
  ok('54058 从 Cosmos 牌堆移除', st.flags.bbtCosmos.length < beforeDeck && st.flags.bbtCosmos.indexOf(rift) < 0);
  const abyss = sc.returnToLocationCards['54059'];
  ok('54059 能放到网格', E.cosmosPlaceReturn(st, st.inv, abyss) && st.locations[abyss].gx != null);
  const invBefore = st.inv.location;
  const doomBefore = Number(st.flags.bbtDoom) || 0;
  const twist = sc.returnToLocationCards['54060'];
  ok('54060 能放到最左地点旁', E.cosmosPlaceReturn(st, st.inv, twist) && st.locations[twist].inPlay);
  ok('54060 选择不移动并放 1 毁灭', st.inv.location === invBefore
    && (Number(st.flags.bbtDoom) || 0) === doomBefore + 1, st.flags.bbtDoom);
}

/* 52060 哈斯塔生命高于 2/人时王之宫殿不能翻面 */
{
  const st = init('oa_52059');
  let hastur = st.enemies.find((e) => /哈斯塔/.test(e.name || ''));
  if (!hastur) { hastur = { name: '哈斯塔', health: 6, maxHealth: 6 }; st.enemies.push(hastur); }
  hastur.health = 6;
  ok('52060 哈斯塔 6 血、单人时禁止翻面', E.locationFlipAllowed(st, '03331') === false);
  hastur.health = 2;
  ok('52060 降到 2 血后允许翻面', E.locationFlipAllowed(st, '03331') === true);
}

/* 52063 舞台本地不能攻击哈斯塔 */
{
  const st = init('oa_52059');
  const id = E.SCENARIOS.oa_52059.returnToLocationCards['52063'];
  const hastur = { id: 'h1', name: '哈斯塔', location: id, health: 6 };
  st.enemies.push(hastur);
  st.inv.location = id;
  ok('52063 舞台不能攻击哈斯塔', E.enemyAttackAllowed(st, st.inv, hastur) === false);
  st.inv.location = Object.keys(st.locations).find((k) => k !== id);
  ok('52063 离开舞台后可攻击', E.enemyAttackAllowed(st, st.inv, hastur) === true);
  const stage = st.locations[id];
  stage.inPlay = true; stage.revealed = true;
  hastur.hunter = true; hastur.location = Object.keys(st.locations).find((k) => k !== id);
  hastur.engagedWith = []; st.inv.location = id;
  E.runEnemyPhase(st, () => 0.1);
  ok('52063 哈斯塔视为与舞台连接并移动过去', hastur.location === id, hastur.location);
}

console.log('\n' + pass + '/' + (pass + fail) + ' 通过');
process.exit(fail ? 1 : 0);
