/* 53066 重返地点符号、53022 陵墓与 53071–53080 新增遭遇 */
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
const RET = E.SCENARIOS.oa_53066;
const init = () => E.createInitial([], () => 0.1, { scenario: 'oa_53066', investigators: ['detective'] });
const cards = Object.values(RET.locations).reduce((m, l) => { m[l.cardId] = l; return m; }, {});

/* 九张地点与卡面连接符号 */
ok('53019 入口符号与连接行', cards['53019'].symbol === 'yellowCircle'
  && cards['53019'].connectionSymbols.join(',') === 'redSquare,greenDiamond,purpleStar,blueCircle');
ok('53020 封闭通道符号与连接行', cards['53020'].symbol === 'greenDiamond'
  && cards['53020'].connectionSymbols.join(',') === 'yellowCircle,redSquare,purpleStar,blueCircle');
ok('53021 镶嵌石室符号与连接行', cards['53021'].symbol === 'orangeHeart'
  && cards['53021'].connectionSymbols.join(',') === 'redSquare,orangeHeart,blueT,blueTriangle');
ok('53022 远古陵墓符号与连接行', cards['53022'].symbol === 'blueTriangle'
  && cards['53022'].connectionSymbols.join(',') === 'orangeHeart,purplePlus,blueT,purpleStar');
ok('53023 王座室符号与连接行', cards['53023'].symbol === 'purplePlus'
  && cards['53023'].connectionSymbols.join(',') === 'purpleStar,orangeHeart,blueT,blueTriangle');
ok('53024 蛇坑符号与连接行', cards['53024'].symbol === 'blueT'
  && cards['53024'].connectionSymbols.join(',') === 'orangeHeart,purplePlus,blueTriangle,blueCircle');
ok('53025 古代石厅符号与连接行', cards['53025'].symbol === 'redSquare'
  && cards['53025'].connectionSymbols.join(',') === 'yellowCircle,greenDiamond,orangeHeart');
ok('53026 大礼堂符号与连接行', cards['53026'].symbol === 'purpleStar'
  && cards['53026'].connectionSymbols.join(',') === 'yellowCircle,greenDiamond,purplePlus');
ok('53027 时间石室符号与连接行', cards['53027'].symbol === 'redHourglass'
  && cards['53027'].connectionSymbols.join(',') === 'yellowCircle,blueTriangle,blueT');
ok('九地点卡面数值齐全', Object.keys(cards).length === 9
  && cards['53020'].clues === 0 && cards['53020'].shroud === 9
  && cards['53024'].shroud === 1 && cards['53027'].clues === 2 && cards['53027'].victory === 2);

/* 53022 绳索跳点 */
{
  const s = init();
  const inv = s.inv;
  s.inv.supplies = { rope: true };
  s.locations.oa_04344_grand.inPlay = true; s.locations.oa_04344_grand.revealed = true;
  s.locations.oa_53066_tomb.inPlay = true; s.locations.oa_53066_tomb.revealed = true;
  inv.location = 'oa_04344_grand';
  s.pendingChoice = null;
  const ab = RET.locationAbilitiesFor(s, s.locations.oa_53066_tomb, inv).find((x) => /远古陵墓/.test(x.label));
  const out = ab.use(s, inv, s.locations.oa_53066_tomb);
  ok('53022 绳索提供 3 连接内已揭示地点', out.ok !== false
    && (s.pendingChoice || inv.location === 'oa_53066_tomb'));
  if (s.pendingChoice) {
    const id = s.pendingChoice.id;
    s.pendingChoice = null;
    RET.hooks.choiceResolved(s, { id, choice: 'oa_53066_tomb', invId: inv.id });
  }
  ok('53022 选择后移动到远古陵墓', inv.location === 'oa_53066_tomb');
  ok('53022 本轮临时连接已建立', s.locations.oa_04344_grand.links.indexOf('oa_53066_tomb') >= 0
    && s.locations.oa_53066_tomb.links.indexOf('oa_04344_grand') >= 0);
  E.helpers.runScenarioHook(s, 'roundEnd', { round: 1 });
  ok('53022 轮末临时连接被移除', s.locations.oa_04344_grand.links.indexOf('oa_53066_tomb') < 0);
}

/* 53071 兄弟会侍僧生成与毁灭 */
{
  const s = init();
  const locs = ['oa_53066_mosaic', 'oa_53066_tomb'];
  locs.forEach((id) => { s.locations[id].inPlay = true; s.locations[id].revealed = true; });
  E.helpers.spawnEnemy(s, 'tfa53071', 'oa_53066_mosaic');
  E.helpers.spawnEnemy(s, 'tfa53071', 'oa_53066_mosaic');
  E.helpers.spawnEnemy(s, 'tfa53071', 'oa_53066_tomb');
  const before = s.enemies.filter((e) => e.location === 'oa_53066_mosaic' && e.cardId === '53071').length;
  E.helpers.resolveEncounterCard(s, { key: '53071', id: '53071', name: '兄弟会侍僧', enemy: 'tfa53071', spawnAt: 'mostCultists' }, () => 0.1, s.inv);
  ok('53071 生成在教徒最多的地点', s.enemies.some((e) => e.cardId === '53071' && e.location === 'oa_53066_mosaic'), before);
  ok('53071 入场后同地点其他教徒各得 1 毁灭', s.enemies.filter((e) => e.location === 'oa_53066_mosaic' && e.cardId === '53071').some((e) => (Number(e.doom) || 0) > 0));
}

/* 53074 怨恨的荒野 */
{
  const s = init();
  const inv = s.inv;
  inv.horror = 0;
  E.helpers.runEncounterEffect('rt53074ResentfulWilds', s, {}, () => 0.1, inv);
  ok('53074 受到 1 恐惧并附属到地点', inv.horror === 1
    && (s.flags.rt53074Copies || []).length === 1);
  E.helpers.runEncounterEffect('rt53074ResentfulWilds', s, {}, () => 0.1, inv);
  ok('53074 第二张附属到不同地点', (s.flags.rt53074Copies || []).length === 2
    && new Set(s.flags.rt53074Copies).size === 2);
}

/* 53075 周密计划 */
{
  const s = init();
  s.pendingChoice = null;
  s.encounter.deck = [{ key: '04092', name: '不祥之兆' }];
  const before = s.explorationDeck.length;
  E.helpers.runEncounterEffect('rt53075BestLaidPlans', s, {}, () => 0.1, s.inv);
  ok('53075 提供二选一', !!s.pendingChoice && s.pendingChoice.options.length === 2);
  s.pendingChoice = null;
  RET.hooks.choiceResolved(s, { id: 'rt53075Choice', choice: 'shuffle', invId: s.inv.id });
  ok('53075 选择把遭遇顶牌洗入探索牌库', s.explorationDeck.length === before + 1
    && s.explorationDeck.some((x) => x.key === '04092'));
}

/* 53076 时间线融合 */
{
  const s = init();
  const inv = s.inv;
  inv.hand = ['01001', '01002'];
  inv.deck = ['01001', '01003', '01004', '01005', '01006'];
  inv.actions = 3;
  E.helpers.runEncounterEffect('rt53076MergingTimelines', s, {}, () => 0.1, inv);
  ok('53076 弃掉同名手牌并失去 1 行动', inv.deck.length === 0 && inv.hand.length === 1
    && inv.discard.indexOf('01001') >= 0 && inv.actions === 2);
}

/* 53077 廷达洛斯首领敌影阶段离场 */
{
  const s = init();
  const e = E.helpers.spawnEnemy(s, 'tfa53077', s.inv.location);
  E.helpers.runScenarioHook(s, 'enemyPhaseEnd', {});
  ok('53077 敌影阶段结束时弃掉自身', !s.enemies.some((x) => x === e));
}

/* 53073 / 53080 可进入检定流程且不崩溃 */
{
  const s = init();
  s.encounter = { deck: [], discard: [] };
  E.helpers.runEncounterEffect('rt53073FromAnotherTime', s, {}, () => 0.1, s.inv);
  ok('53073 可结算智力检定', !!(s.lastTest || s.testFlow));
  E.helpers.runEncounterEffect('rt53080WrathOfYig', s, {}, () => 0.1, s.inv);
  ok('53080 可结算意志检定', !!(s.lastTest || s.testFlow));
}

/* 53077 廷达洛斯首领攻击后离场 */
{
  const s = init();
  const e = E.helpers.spawnEnemy(s, 'tfa53077', s.inv.location);
  s.inv.assets = [{ id: 'a1', card: '01020', name: '测试支援', damage: 1, horror: 0 }];
  E.helpers.runScenarioHook(s, 'enemyAttacked', { enemy: e, target: s.inv, damage: 1, horror: 1 });
  ok('53077 攻击后把支援洗回牌库并弃掉自身', !s.enemies.some((x) => x === e)
    && s.inv.assets.length === 0 && s.inv.deck.indexOf('01020') >= 0);
}
/* 53080 失败放入中毒弱点 */
{
  const s = init();
  const old = E.helpers.runTestThen;
  E.helpers.runTestThen = (state, stat, diff, rng, opts, cb) => cb(false);
  E.helpers.runEncounterEffect('rt53080WrathOfYig', s, {}, () => 0.1, s.inv);
  E.helpers.runTestThen = old;
  ok('53080 失败后中毒弱点进入威胁区', (s.inv.threats || []).some((t) => t.id === '53080b'));
}
/* 53073 失败且无教徒时检索牌库 */
{
  const s = init();
  s.encounter = { deck: [{ key: '53071', id: '53071', name: '兄弟会侍僧', enemy: 'tfa53071' }], discard: [] };
  const old = E.helpers.runTestThen;
  E.helpers.runTestThen = (state, stat, diff, rng, opts, cb) => cb(false);
  E.helpers.runEncounterEffect('rt53073FromAnotherTime', s, {}, () => 0.1, s.inv);
  E.helpers.runTestThen = old;
  ok('53073 无教徒时从遭遇牌库抽出教徒敌人', s.encounter.deck.length === 0
    && s.enemies.some((e) => e.cardId === '53071'));
}

/* 53077 多支援时选择 */
{
  const s = init();
  const e = E.helpers.spawnEnemy(s, 'tfa53077', s.inv.location);
  s.inv.assets = [{ id: 'a1', card: '01020', name: '支援一' }, { id: 'a2', card: '01021', name: '支援二' }];
  s.pendingChoice = null;
  E.helpers.runScenarioHook(s, 'enemyAttacked', { enemy: e, target: s.inv, damage: 1, horror: 1 });
  ok('53077 多个支援时提供选择', !!s.pendingChoice && s.pendingChoice.id === 'rt53077Asset');
  const id = s.pendingChoice.id;
  s.pendingChoice = null;
  RET.hooks.choiceResolved(s, { id, choice: 'a2', invId: s.inv.id });
  ok('53077 选择后只洗回所选支援并弃掉自身', s.inv.assets.length === 1
    && s.inv.deck.indexOf('01021') >= 0 && !s.enemies.some((x) => x === e));
}
/* 53078 复仇巨蛇抽出胜利区同名 */
{
  const s = init();
  s.victoryDisplay.push({ id: 'v53078', cardId: '53078', name: '复仇巨蛇', victory: 1 });
  E.helpers.spawnEnemy(s, 'tfa53078', s.inv.location);
  ok('53078 抽出胜利区中的同名巨蛇', s.enemies.filter((e) => e.cardId === '53078').length === 2);
}
/* 53079 复仇 ≥3 失去冷漠 */
{
  const s = init();
  s.vengeance = 3;
  const e = E.helpers.spawnEnemy(s, 'tfa53079', s.inv.location);
  ok('53079 复仇 ≥3 时失去冷漠并获得猎手', e.aloof === false && e.hunter === true);
}
/* 53072 每点毁灭只加战力 */
{
  const def = E.ENEMIES.tfa53072;
  ok('53072 使用战力毁灭加成而不是闪避加成', def.doomFightBonus === true && !def.doomStatBonus);
}

console.log('\n' + pass + '/' + (pass + fail) + ' 通过');
process.exit(fail ? 1 : 0);
