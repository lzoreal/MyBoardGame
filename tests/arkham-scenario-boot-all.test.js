/* 153 官方剧本 + 27 版本分支：单人/双人开局冒烟 */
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
  'arkham-official-return-to.js', 'arkham-official-return-to-locations.js', 'arkham-official-return-to-locations-extra.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const idx = require(path.join(root, 'content', 'arkham', 'official-scenario-index.json'));
const alias = { '01104': 'official_gathering', '01120': 'official_midnight', '01142': 'official_devourer' };
const keys = idx.scenarios.map((s) => 'oa_' + s.id).filter((k) => E.SCENARIOS[k] || alias[k.slice(3)]);
const variants = Object.values(E.SCENARIOS).filter((s) => s.officialBranchOf).map((s) => s.key);
const boots = keys.concat(variants);
let singleOk = 0, doubleOk = 0, bad = [];

for (const key of boots) {
  try {
    const a = E.createInitial([], () => 0.2, { scenario: key, investigators: ['detective'] });
    if (a.players.length === 1 && a.locations && a.locations[a.players[0].location] && a.act && a.agenda) singleOk++;
    else bad.push(key + ' 单人结构缺失');
    const b = E.createInitial([], () => 0.2, { scenario: key, investigators: ['detective', 'scholar'] });
    if (b.players.length === 2 && b.players[0].location && b.players[1].location) doubleOk++;
    else bad.push(key + ' 双人结构缺失');
  } catch (e) {
    bad.push(key + ' ' + e.message);
  }
}

ok('官方入口全部可枚举', keys.length === 153, keys.length);
ok('版本分支全部可枚举', variants.length === 27, variants.length);
ok('180 个入口单人开局不崩溃', singleOk === 180, singleOk);
ok('180 个入口双人开局不崩溃', doubleOk === 180, doubleOk);
ok('开局结构无缺失', bad.length === 0, bad.slice(0, 5).join(' | '));

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);

