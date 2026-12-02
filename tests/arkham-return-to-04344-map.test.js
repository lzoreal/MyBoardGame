/* 04344 真实地点与 53066 继承地图验收 */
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

const BASE = E.SCENARIOS.oa_04344;
const RET = E.SCENARIOS.oa_53066;
const IDS = ['oa_04344_entry', 'oa_04344_grand', 'oa_04344_burial', 'oa_04344_secret',
  'oa_04344_underground', 'oa_04344_hall', 'oa_04344_chamber'];
const CARD_IDS = ['04060', '04064', '04065', '04067', '04066', '04063', '04068'];

ok('04344 起点为真实入口', BASE.start === 'oa_04344_entry' && BASE.locations[BASE.start].name === '入口');
ok('04344 有七张真实地点', Object.keys(BASE.locations).length === 7);
ok('04344 地点卡号完整', CARD_IDS.every((cid) => Object.values(BASE.locations).some((l) => l.cardId === cid)));
ok('04344 无占位名称', !Object.values(BASE.locations).some((l) => /场景入口|场景深处|场景核心/.test(l.name)));
ok('04344 每张地点至少一条连接', Object.values(BASE.locations).every((l) => (l.links || []).length > 0));
ok('53066 使用重返入口卡 53019', RET.start === BASE.start && RET.locations[RET.start].cardId === '53019');
const RET_IDS = ['oa_04344_entry', 'oa_53066_sealed', 'oa_53066_mosaic', 'oa_53066_tomb',
  'oa_53066_throne', 'oa_53066_snake', 'oa_04344_hall', 'oa_04344_grand', 'oa_04344_chamber'];
ok('53066 九张重返地点齐全', Object.keys(RET.locations).length === 9 && RET_IDS.every((id) => !!RET.locations[id]));
ok('53066 替换四张同名地点卡号', RET.locations.oa_04344_entry.cardId === '53019'
  && RET.locations.oa_04344_hall.cardId === '53025'
  && RET.locations.oa_04344_grand.cardId === '53026'
  && RET.locations.oa_04344_chamber.cardId === '53027');
ok('53066 移除基础三地点', !RET.locations.oa_04344_burial && !RET.locations.oa_04344_secret && !RET.locations.oa_04344_underground);
ok('53066 开局无占位节点', !Object.values(RET.locations).some((l) => /场景入口|场景深处|场景核心/.test(l.name)));
const st = E.createInitial([], () => 0.1, { scenario: 'oa_04344', investigators: ['detective'] });
const retState = E.createInitial([], () => 0.1, { scenario: 'oa_53066', investigators: ['detective'] });
ok('53066 可开局且停在入口', !!retState && retState.inv.location === 'oa_04344_entry');

/* 1:1 地点强制效果 */
const H = E.helpers;
{
  const g = st.locations.oa_04344_grand;
  g.inPlay = true; g.clues = 2; g.doom = 0;
  st.flags.lastTestMargin = 1;
  H.runScenarioHook(st, 'investigate', { location: g, success: true, inv: st.inv });
  ok('04064 大礼堂成功值不足 2 时翻线索', g.clues === 1 && g.doom === 1);
}
{
  const b = st.locations.oa_04344_burial;
  b.inPlay = true; b.doom = 0; st.pendingChoice = null;
  H.runScenarioHook(st, 'explore', { location: b, success: true, inv: st.inv });
  ok('04065 埋骨坑入场提供三选一', st.pendingChoice && st.pendingChoice.id === 'burialPitChoice'
    && st.pendingChoice.options.length === 3);
  st.pendingChoice = null;
  BASE.hooks.choiceResolved(st, { id: 'burialPitChoice', choice: '2', invId: st.inv.id });
  ok('04065 选择 2 毁灭', b.doom === 2);
}
{
  const s = st.locations.oa_04344_secret;
  s.inPlay = true; st.inv.damage = 0; st.inv.horror = 0; st.pendingChoice = null;
  H.runScenarioHook(st, 'enterLocation', { location: s, inv: st.inv });
  ok('04067 密道入场提供伤害或毁灭', st.pendingChoice && st.pendingChoice.id === 'secretPassageChoice');
  st.pendingChoice = null;
  BASE.hooks.choiceResolved(st, { id: 'secretPassageChoice', choice: 'damage', invId: st.inv.id });
  ok('04067 选择伤害与恐惧', st.inv.damage === 1 && st.inv.horror === 1);
}
{
  const c = st.locations.oa_04344_chamber;
  c.inPlay = true; c.doom = 0; st.pendingChoice = null;
  H.runScenarioHook(st, 'enterLocation', { location: c, inv: st.inv });
  ok('04068 时间石室附属遗物并放毁灭', c.doom === 1
    && st.storyAssets.some((a) => a.key === 'tfa04344Relic' && a.location === c.id));
}
{
  const u = st.locations.oa_04344_underground;
  u.inPlay = true; u.doom = 0;
  const enemy = H.spawnEnemy(st, 'ghoul', u.id);
  H.runScenarioHook(st, 'enemyMoved', { enemy, from: u.id, to: u.id });
  ok('04066 地下遗迹有敌人时计入复仇', st.vengeance === 1
    && st.victoryDisplay.some((v) => v.id === '04066' && v.source === 'location'));
  enemy.health = 0;
  st.enemies = st.enemies.filter((x) => x !== enemy);
  H.runScenarioHook(st, 'enemyDefeated', { enemy });
  ok('04066 敌人离开后放 1 毁灭且退出复仇', u.doom === 1 && st.vengeance === 0);
}
{
  const h = st.locations.oa_04344_hall;
  h.inPlay = true; h.clues = 2; h.doom = 0; st.inv.location = h.id; st.inv.resources = 5;
  st.pendingChoice = null;
  H.runScenarioHook(st, 'roundEnd', { round: 1 });
  ok('04063 古代石厅轮末提供 3 资源取消', st.pendingChoice && st.pendingChoice.id === 'ancientHallChoice');
  st.pendingChoice = null;
  BASE.hooks.choiceResolved(st, { id: 'ancientHallChoice', choice: 'cancel', invId: st.inv.id });
  ok('04063 支付 3 资源后不翻毁灭', h.clues === 2 && h.doom === 0 && st.inv.resources === 2);
}
{
  st.inv.location = 'oa_04344_entry';
  st.inv.supplies = { torches: true };
  st.explorationDeck = [{ kind: 'treachery', key: 'x' }, { kind: 'location', id: 'oa_04344_grand' }];
  const ab = BASE.locationAbilities.oa_04344_entry;
  const r = ab && ab.use(st, st.inv, st.locations.oa_04344_entry);
  ok('04060 火把可查看并弃掉探索牌库顶诡计', r && /诡计/.test(r.text || '')
    && !st.explorationDeck.some((x) => x.kind === 'treachery'));
}

/* 53066 重返地点能力 */
{
  const r = retState;
  r.inv.supplies = { keyEztli: true };
  r.locations.oa_04344_chamber.inPlay = false;
  r.explorationDeck.push({ kind: 'location', id: 'oa_04344_chamber' });
  const ab = RET.locationAbilitiesFor(r, r.locations.oa_53066_sealed, r.inv).find((x) => /封闭通道/.test(x.label));
  const out = ab.use(r, r.inv, r.locations.oa_53066_sealed);
  ok('53020 封闭通道找出时间石室并跳到第2幕', out.ok !== false && r.act.stage === 2
    && r.locations.oa_04344_chamber.inPlay === true
    && !r.explorationDeck.some((x) => x.id === 'oa_04344_chamber'));
  ok('53020 封闭通道与时间石室本幕互连', r.locations.oa_53066_sealed.links.indexOf('oa_04344_chamber') >= 0
    && r.locations.oa_04344_chamber.links.indexOf('oa_53066_sealed') >= 0);
}
{
  const r = retState;
  r.locations.oa_53066_throne.inPlay = true; r.locations.oa_53066_throne.doom = 1;
  E.helpers.runScenarioHook(r, 'roundEnd', { round: 1 });
  ok('53023 王座室有毁灭时计入复仇 1', r.victoryDisplay.some((v) => v.id === '53023' && v.source === 'location'));
  r.locations.oa_53066_throne.doom = 0;
  E.helpers.runScenarioHook(r, 'roundEnd', { round: 2 });
  ok('53023 王座室毁灭移除后退出复仇', !r.victoryDisplay.some((v) => v.id === '53023' && v.source === 'location'));
  r.locations.oa_53066_throne.clues = 0; r.locations.oa_53066_throne.doom = 0;
  r.pendingChoice = null;
  const ab = RET.locationAbilitiesFor(r, r.locations.oa_53066_throne, r.inv).find((x) => /神秘权杖/.test(x.label));
  const out = ab.use(r, r.inv, r.locations.oa_53066_throne);
  ok('53023 无线索无毁灭可记录神秘权杖', out.ok !== false && r.flags.rt53066Scepter === true);
}
{
  const r = retState;
  r.locations.oa_04344_hall.inPlay = true;
  r.locations.oa_04344_hall.doom = 0;
  E.helpers.runScenarioHook(r, 'enterLocation', { location: r.locations.oa_04344_hall, inv: r.inv });
  ok('53025 古代石厅入场附带每调查员毁灭', r.locations.oa_04344_hall.doom === 1);
  const ab = RET.locationAbilitiesFor(r, r.locations.oa_04344_hall, r.inv).find((x) => /翻 1 个毁灭/.test(x.label));
  const out = ab.use(r, r.inv, r.locations.oa_04344_hall);
  ok('53025 古代石厅行动翻毁灭为线索', out.ok !== false && r.locations.oa_04344_hall.doom === 0
    && r.locations.oa_04344_hall.clues === 2);
}
{
  const r = retState;
  r.inv.supplies = { map: true };
  r.locations.oa_04344_grand.inPlay = true; r.locations.oa_04344_grand.clues = 0;
  E.helpers.runScenarioHook(r, 'roundEnd', { round: 1 });
  const before = r.vengeance;
  const ab = RET.locationAbilitiesFor(r, r.locations.oa_04344_grand, r.inv).find((x) => /地图/.test(x.label));
  const out = ab.use(r, r.inv, r.locations.oa_04344_grand);
  ok('53026 大礼堂地图失去复仇换取胜利 1', out.ok !== false && r.vengeance === before - 1
    && r.victoryDisplay.some((v) => v.id === '53026v' && v.victory === 1));
}
{
  const r = retState;
  r.inv.supplies = { binoculars: true };
  r.locations.oa_53066_snake.inPlay = true;
  r.pendingChoice = null;
  E.helpers.runScenarioHook(r, 'explore', { inv: r.inv, location: r.locations.oa_53066_snake, from: r.inv.location, success: true });
  const vipers = r.enemies.filter((e) => e.cardId === '04078' && e.location === 'oa_53066_snake');
  ok('53024 蛇坑成功探索后生成坑蝰蛇', vipers.length >= 1);
  ok('53024 有双筒望远镜可留在原地点', !!r.pendingChoice && r.pendingChoice.id === 'rt53066SnakeStay');
  r.pendingChoice = null;
  RET.hooks.choiceResolved(r, { id: 'rt53066SnakeStay', choice: 'stay', inv: r.inv.id });
  ok('53024 选择留下后回到原地点', r.inv.location !== 'oa_53066_snake');
}
{
  const r = retState;
  r.inv.supplies = { water: true };
  r.locations.oa_53066_mosaic.inPlay = true;
  r.locations.oa_04344_hall.doom = 1;
  r.pendingChoice = null;
  const ab = RET.locationAbilitiesFor(r, r.locations.oa_53066_mosaic, r.inv).find((x) => /镶嵌石室/.test(x.label));
  const out = ab.use(r, r.inv, r.locations.oa_53066_mosaic);
  ok('53021 镶嵌石室可用水壶移除地点毁灭', out.ok !== false
    && (r.pendingChoice || r.locations.oa_04344_hall.doom === 0));
}

console.log('\n' + pass + '/' + (pass + fail) + ' 通过');
process.exit(fail ? 1 : 0);

