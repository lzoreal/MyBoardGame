/* 06247 无归之地：地点连接图锁定为显式 map，不再按坐标/地形推导 */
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
  'arkham-official-all.js', 'arkham-official-parallel.js',
  'arkham-official-tde-cards.js', 'arkham-official-tde.js',
  'arkham-official-tde-06168.js', 'arkham-official-tde-06206.js',
  'arkham-official-tde-06247.js', 'arkham-official-tde-06286.js',
  'arkham-official-tde-06333.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const s = E.createInitial([], () => 0.2, { scenario: 'oa_06247', investigators: ['detective'] });
const links = (id) => (s.locations[id] && s.locations[id].links) || [];
const edge = (a, b) => links(a).indexOf(b) >= 0 && links(b).indexOf(a) >= 0;
ok('06247 开局地点齐全', ['06254','06255','06256','06257','06258','06259','06260','06261','06262','06263','06264','06265'].every((id) => !!s.locations[id]), Object.keys(s.locations).length);
ok('地下世界起点双向连接城市与高塔', edge('06254', '06255') && edge('06254', '06256'), links('06254').join(','));
ok('古革巨人之城连接平原', edge('06255', '06257'), links('06255').join(','));
ok('食尸鬼平原连接四个山谷地点', ['06258','06259','06260','06261'].every((id) => edge('06257', id)), links('06257').join(','));
ok('四个漆黑之海互相连通', ['06262','06263','06264','06265'].every((a) => ['06262','06263','06264','06265'].every((b) => a === b || edge(a, b))), links('06262').join(','));
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
