/* 54056 重返黑色王座：54057 第三幕、三张新 Cosmos、夜魇坐骑 */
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
const RET = E.SCENARIOS.oa_54056;
function init(flags) { return E.createInitial([], () => 0.2, { scenario: 'oa_54056', investigators: ['05046', '05047'], flags: flags || {} }); }

{
  const s = init();
  ok('54056 入口存在', !!RET && RET.returnToOf === 'oa_05325');
  ok('54056 无畸形键', !Object.keys(s.locations).some((id) => id.indexOf('oa_54056_rt_') === 0));
  ok('Cosmos 含 54058/54059/54060', ['54058','54059','54060'].every((id) => s.flags.bbtCosmos.includes(id)));
  ok('牌库余 7 张（1 张已入场）', s.flags.bbtCosmos.length === 7, s.flags.bbtCosmos.length);
  ok('第三幕替换为 54057', s.actDefs[2].cardId === '54057', s.actDefs[2].cardId);
  ok('54058 5 隐蔽 / 1 线索', RET.locations['54058'].shroud === 5 && RET.locations['54058'].clues === 1);
  ok('54059 6 隐蔽 / 0 线索', RET.locations['54059'].shroud === 6 && RET.locations['54059'].clues === 0);
  ok('54060 2 隐蔽 / 2 线索', RET.locations['54060'].shroud === 2 && RET.locations['54060'].clues === 2);
}

{
  const s = init({ tcuPathWinds: 2 });
  ok('场景资源 2 时获得夜魇坐骑', s.flags.rt54056Steed === true && s.storyAssets.filter((a) => a.key === 'bbtNightgauntSteed').length === 2);
  ok('夜魇坐骑 3 生命', s.storyAssets.find((a) => a.key === 'bbtNightgauntSteed').health === 3);
  ok('花费 2 点场景资源', s.flags.bbtResources === 0, s.flags.bbtResources);
}

console.log('\n54056 专项: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
