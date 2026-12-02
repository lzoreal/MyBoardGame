/* 54034 重返恶罪报应：双绞刑者河、8 选 4、新异端者与 54035/54036/54040/54041 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js',
  'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
  'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js', 'arkham-official-tde-06168.js',
  'arkham-official-tde-06206.js', 'arkham-official-tde-06247.js', 'arkham-official-tde-06286.js',
  'arkham-official-tde-06333.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js',
  'arkham-official-return-to.js', 'arkham-official-return-to-locations.js', 'arkham-official-return-to-locations-extra.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const RET = E.SCENARIOS.oa_54034;
function init(rng) { return E.createInitial([], rng || (() => 0.2), { scenario: 'oa_54034', investigators: ['05046', '05047'] }); }

{
  const s = init();
  ok('54034 入口存在', !!RET && RET.returnToOf === 'oa_05161');
  ok('54034 无畸形键', !Object.keys(s.locations).some((id) => id.indexOf('oa_54034_rt_') === 0));
  ok('绞刑者河随机二选一', ['05166', '54037'].includes(s.flags.rt54034Brook) && s.locations[s.flags.rt54034Brook].inPlay === true, s.flags.rt54034Brook);
  ok('另一个绞刑者河已移除', s.locations['05166'].inPlay === false || s.locations['54037'].inPlay === false);
  ok('异端者 8 选 4', s.flags.rt54034Heretics.length === 4);
  ok('伊琳设置时场外', s.storyAssets.some((a) => a.key === 'rt54034Erynn' && a.setAside === true));
  ok('54037 双面数据 4/1 与 3/1', RET.locations['54037'].shroud === 4 && RET.locations['54037'].backShroud === 3);
  ok('54038/54039 新异端者已注册', !!E.ENEMIES.e54038 && !!E.ENEMIES.e54039);
}

{
  const s = init(() => 0.8);
  ok('高随机值选中 54037', s.flags.rt54034Brook === '54037', s.flags.rt54034Brook);
  ok('54037 使用 54037b 背面', s.locations['54037'].backCardId === '54037b');
  s.act.stage = 2;
  RET.locationAbilities['54037'].use(s, s.inv, s.locations['54037']);
  ok('54037 第二幕可翻到幽灵面', s.locations['54037'].spectral === true && s.locations['54037'].shroud === 3);
}

{
  const s = init();
  s.flags.tcuErynnWantsMeeting = true;
  RET.hooks.setup(s, { rng: () => 0.8 });
  ok('伊琳会面时替换第一幕为 54035', s.act.cardId === '54035' && s.actDefs[0].cardId === '54035');
  ok('第二幕同时挂 54036 与 05165', s.actDefs[1].cardId === '54036' && s.actDefs[1].alsoCardId === '05165');
  s.act.stage = 1;
  RET.hooks.actAdvanced(s, { from: 1 });
  const spawned = s.enemies.filter((e) => e.heretic);
  ok('54035 背面在四个关键地点生成 4 名异端者', spawned.length === 4, spawned.map((e) => e.location));
  ok('伊琳入场到闹鬼农田', s.storyAssets.some((a) => a.key === 'rt54034Erynn' && a.setAside === false && a.location === '05167'));
  ok('每名调查员获得幽灵迷网', s.players.every((p) => s.storyAssets.some((a) => a.key === 'wosSpectralWeb' && a.controller === p.id)));
  ok('四个关键地点各加 2/人线索', ['05169','05171','05173','05175'].filter((id) => s.locations[id].inPlay !== false).every((id) => s.locations[id].clues >= 4));
}

{
  const s = init();
  s.flags.tcuErynnWantsMeeting = true;
  RET.hooks.setup(s, { rng: () => 0.2 });
  s.act.stage = 2;
  s.inv.location = '05167';
  s.inv.clues = 2;
  s.flags.rt54034ErynnStack = ['54038b', '54039b'];
  const ab = RET.storyAbilityFor(s, { key: 'rt54034Erynn' }, s.inv);
  ok('伊琳第二幕提供谈判能力', !!ab && ab.can(s, s.inv) === null);
  ab.use(s, s.inv);
  ok('伊琳谈判生成逐项选择', s.pendingChoice && s.pendingChoice.id === 'rt54034ErynnPick');
  RET.hooks.choiceResolved(s, { id: 'rt54034ErynnPick', invId: s.inv.id, choice: '54038b' });
  ok('选择后异端者移到场景底下', s.flags.rt54034ErynnUnderAct.length === 1);
}

{
  const s = init();
  const e = E.helpers.spawnEnemy(s, 'e54038', '05171');
  e.storyId = '54038b';
  RET.hooks.enemyDefeated(s, { enemy: e });
  ok('54038b 被击败后生成未了之事', (s.inv.threats || []).some((t) => t.storyId === '54038b'));
  s.inv.threats = s.inv.threats.filter((t) => t.storyId === '54038b');
  s.inv.assetInstances = [{ id: 'a1', name: '支援' }];
  RET.hooks.roundEnd(s, {});
  ok('54038b 轮末弃 1 支援', s.inv.assetInstances.length === 0);
}

{
  const s = init();
  s.spectralEncounter = { deck: [], discard: [] };
  const card = { id: '54040', cardId: '54040', name: '独脚金', type: 'treachery' };
  E.helpers.runEncounterEffect('wosWitchweed', s, card, () => 0.1, s.inv);
  ok('54040 从基础牌库洗入幽灵遭遇牌库', s.spectralEncounter.deck.some((c) => c.cardId === '54040'));
}

console.log('\n54034 专项: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;

