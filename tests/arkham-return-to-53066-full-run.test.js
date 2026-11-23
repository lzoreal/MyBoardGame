/* 53066 重返时间倒流三幕、伊格战、R1 与地点流程全跑 */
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

/* 正常三幕：第 1 幕推进、时间石室入牌库、第 2 幕伊格、第 3 幕遗物行动、R1 */
{
  const s = init();
  ok('九地点开局不继承基础版旧连接', Object.keys(s.locations).every((id) => (s.locations[id].links || []).length === 0));
  s.inv.clues = 3;
  const a1 = E.act(s, { type: 'advanceAct' });
  ok('第 1 幕推进到第 2 幕', a1.ok && s.act.stage === 2);
  ok('第 1 幕把时间石室洗入探索牌库', s.explorationDeck.some((x) => x.kind === 'location' && x.id === 'oa_04344_chamber'));
  ok('第 1 幕进胜利区并获复仇 2', s.victoryDisplay.some((v) => v.id === '04345')
    && s.vengeance >= 2);
  s.locations.oa_04344_chamber.inPlay = true;
  s.locations.oa_04344_chamber.revealed = true;
  s.inv.location = 'oa_04344_chamber';
  s.inv.clues = 2;
  const a2 = E.act(s, { type: 'advanceAct' });
  ok('第 2 幕推进到第 3 幕', a2.ok && s.act.stage === 3);
  ok('伊格生成且继承 6 + 每调查员 6 生命', s.enemies.some((e) => e.cardId === '04296' && e.health === 12));
  ok('时代遗物由时间石室调查员控制', s.storyAssets.some((a) => a.key === 'tfa04344Relic'
    && a.controller === s.inv.id));
  ok('第 3 幕提供时代遗物行动', !!RET.storyAbilityFor(s, s.storyAssets.find((a) => a.key === 'tfa04344Relic'), s.inv));

  const yig = s.enemies.find((e) => e.cardId === '04296');
  yig.health = 1;
  E.helpers.damageEnemy(s, yig, 3);
  ok('击败伊格后进入 R1 结局选择', !!s.pendingResolution && s.pendingResolution.choices.join(',') === 'R1');
  const res = E.act(s, { type: 'resolve', choice: 'R1' });
  ok('选择 R1 后胜利并结束', res.ok && s.phase === 'ended' && s.resolution.result === 'win');
  ok('R1 保留伊格已击败标记', s.flags.tfa04344YigDefeated === true);
  ok('胜利后结算经验', (Number(s.xpAward) || 0) > 0, s.xpAward);
}

/* 封闭通道：第 1 幕直接跳到第 2 幕，时间石室入场并附属遗物 */
{
  const s = init();
  s.inv.supplies = { keyEztli: true };
  const ab = RET.locationAbilitiesFor(s, s.locations.oa_53066_sealed, s.inv).find((a) => /封闭通道/.test(a.label));
  const r = ab.use(s, s.inv, s.locations.oa_53066_sealed);
  ok('封闭通道可用埃兹特里之钥找出时间石室', r.ok !== false
    && s.locations.oa_04344_chamber.inPlay === true && s.locations.oa_04344_chamber.revealed === true);
  ok('封闭通道直接跳到第 2 幕', s.act.stage === 2 && s.act.cardId === '04346');
  ok('时间石室入场附属时代遗物并放 1 毁灭', s.storyAssets.some((a) => a.key === 'tfa04344Relic'
    && a.location === 'oa_04344_chamber') && s.locations.oa_04344_chamber.doom === 1);
  ok('封闭通道与时间石室本幕互连', s.locations.oa_53066_sealed.links.indexOf('oa_04344_chamber') >= 0
    && s.locations.oa_04344_chamber.links.indexOf('oa_53066_sealed') >= 0);
}

/* 蛇坑实际探索：必须生成坑蝰蛇，双筒望远镜可选择不移动 */
{
  const s = init();
  s.inv.supplies = { binoculars: true };
  s.locations.oa_53066_throne.inPlay = true;
  s.locations.oa_53066_throne.revealed = true;
  s.inv.location = 'oa_53066_throne';
  s.explorationDeck = [{ kind: 'location', id: 'oa_53066_snake' }];
  s.encounter.deck = [{ key: '04092', name: '不祥之兆' }];
  const r = E.act(s, { type: 'explore' });
  ok('从王座室成功探索到蛇坑', r.ok && s.locations.oa_53066_snake.inPlay === true
    && s.inv.location === 'oa_53066_snake');
  ok('蛇坑生成坑蝰蛇', s.enemies.some((e) => e.cardId === '04078' && e.location === 'oa_53066_snake'));
  ok('双筒望远镜提供留下选择', !!s.pendingChoice && s.pendingChoice.id === 'rt53066SnakeStay');
  const id = s.pendingChoice.id;
  s.pendingChoice = null;
  RET.hooks.choiceResolved(s, { id, choice: 'stay', invId: s.inv.id });
  ok('选择留下后回到王座室', s.inv.location === 'oa_53066_throne');
}

/* 远古陵墓单目标快速路径：必须真的移动并建立临时互连 */
{
  const s = init();
  Object.keys(s.locations).forEach((id) => { s.locations[id].inPlay = false; s.locations[id].revealed = false; });
  const tomb = s.locations.oa_53066_tomb;
  const throne = s.locations.oa_53066_throne;
  tomb.inPlay = true; tomb.revealed = true;
  throne.inPlay = true; throne.revealed = true;
  tomb.links = ['oa_53066_throne'];
  throne.links = ['oa_53066_tomb'];
  s.inv.location = 'oa_53066_tomb';
  s.inv.supplies = { rope: true };
  const ab = RET.locationAbilitiesFor(s, tomb, s.inv).find((a) => /远古陵墓/.test(a.label));
  const r = ab.use(s, s.inv, tomb);
  ok('远古陵墓单目标时真的移动', s.inv.location === 'oa_53066_throne' && r.ok !== false);
  ok('远古陵墓移动后建立单向以上互连', tomb.links.indexOf('oa_53066_throne') >= 0
    && throne.links.indexOf('oa_53066_tomb') >= 0);
  E.helpers.runScenarioHook(s, 'roundEnd', { round: 1 });
  ok('轮末移除远古陵墓临时互连', tomb.links.indexOf('oa_53066_throne') < 0
    && throne.links.indexOf('oa_53066_tomb') < 0);
}

/* 王座室动态复仇：有毁灭时进入胜利区，移除后退出 */
{
  const s = init();
  const t = s.locations.oa_53066_throne;
  t.inPlay = true; t.revealed = true; t.doom = 2;
  E.helpers.runScenarioHook(s, 'roundEnd', { round: 1 });
  ok('王座室有毁灭时进入胜利区', s.victoryDisplay.some((v) => v.id === '53023' && v.source === 'location'));
  t.doom = 0;
  E.helpers.runScenarioHook(s, 'roundEnd', { round: 2 });
  ok('王座室毁灭移除后退出胜利区', !s.victoryDisplay.some((v) => v.id === '53023' && v.source === 'location'));
}

console.log('\n' + pass + '/' + (pass + fail) + ' 通过');
process.exit(fail ? 1 : 0);
