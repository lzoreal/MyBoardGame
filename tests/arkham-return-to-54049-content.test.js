/* 54049 重返混沌魔掌：六城区三版随机移除与 54050–54055 */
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
const RET = E.SCENARIOS.oa_54049;
function init() { return E.createInitial([], () => 0.2, { scenario: 'oa_54049', investigators: ['05046', '05047'] }); }

{
  const s = init();
  ok('54049 入口存在', !!RET && RET.returnToOf === 'oa_05284');
  ok('54049 无畸形键', !Object.keys(s.locations).some((id) => id.indexOf('oa_54049_rt_') === 0));
  ok('六个城区各移除一版', ['FH','RT','SS','UP','SC','MD'].every((r) => !!s.flags['rt54049Removed' + r]));
  ok('放一边共 6 张', s.flags.chaosSetAside.length === 6, s.flags.chaosSetAside.length);
  ok('每个城区仍一张入场', ['FH','RT','SS','UP','SC','MD'].every((r) => s.locations[s.flags.chaosActiveIds[r]].inPlay === true));
  ok('新增 54050–54055 已注册', [54050,54051,54052,54053,54054,54055].every((id) => !!RET.locations[String(id)]));
}

{
  const s = init();
  s.locations['54050'].inPlay = true;
  s.locations['54050'].breaches = 3;
  s.act.breaches = 0;
  const ab = RET.locationAbilities['54050'];
  ab.use(s, s.inv, s.locations['54050'], () => 0.5);
  ok('法国山可移动裂口', s.act.breaches === 3, s.act.breaches);
}

{
  const s = init();
  s.locations['54055'].inPlay = true;
  s.locations['54055'].breaches = 2;
  RET.locationAbilities['54055'].use(s, s.inv, s.locations['54055']);
  ok('商人区移动 1 裂口', s.locations['54055'].breaches === 1 && s.act.breaches === 1);
}

{
  const s = init();
  s.locations['54054'].inPlay = true;
  s.locations['54054'].breaches = 2;
  RET.locationAbilities['54054'].use(s, s.inv, s.locations['54054']);
  ok('南教堂双行动移动全部裂口', s.locations['54054'].breaches === 0 && s.act.breaches === 2);
}

console.log('\n54049 专项: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
