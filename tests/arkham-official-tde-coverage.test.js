/* The Dream-Eaters 8/8 官方剧本结构覆盖。 */
const path = require('path');
const index = require(path.join(__dirname, '..', 'content', 'arkham', 'official-scenario-index.json'));
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra != null ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra != null ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-tde-cards.js',
 'arkham-official-tde.js', 'arkham-official-tde-06168.js', 'arkham-official-tde-06206.js',
 'arkham-official-tde-06247.js', 'arkham-official-tde-06286.js', 'arkham-official-tde-06333.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const tde = index.scenarios.filter((s) => /Dream-Eaters/i.test(s.cycleName || ''));
console.log('\nTDE 索引 ' + tde.length + ' 章');
eq('索引剧本数', tde.length, 8);
for (const src of tde) {
  const sc = E.SCENARIOS['oa_' + src.id];
  ok(src.id + ' 已注册', !!sc, true);
  if (!sc) continue;
  eq(src.id + ' 手工模块', sc.fidelity, 'manual');
  eq(src.id + ' 地点数', Object.keys(sc.locations).length, src.locations.length);
  eq(src.id + ' 幕数', sc.actAll.length, src.acts.length);
  eq(src.id + ' 议程数', sc.agenda.length, src.agendas.length);
  ok(src.id + ' 起点存在', !!sc.locations[sc.start], true);
  ok(src.id + ' 章节顺序唯一', typeof sc.order === 'number', sc.order);
  ok(src.id + ' 有胜利/失败出口', !!(sc.resolutions && Object.keys(sc.resolutions).length), true);
}
const orders = ['06039', '06063', '06119', '06168', '06206', '06247', '06286', '06333'].map((id) => E.SCENARIOS['oa_' + id].order);
ok('8 章顺序递增', orders.every((n, i) => i === 0 || n > orders[i - 1]), orders.join(','));
ok('06039 -> 06063 -> 06119', E.SCENARIOS.oa_06039.next === 'oa_06063', E.SCENARIOS.oa_06039.next + ' / oa_06063');
ok('06119 -> 06168', E.SCENARIOS.oa_06119.next === 'oa_06168', E.SCENARIOS.oa_06119.next + ' / oa_06168');
ok('06168 -> 06206', E.SCENARIOS.oa_06168.next === 'oa_06206', E.SCENARIOS.oa_06168.next + ' / oa_06206');
ok('06206 -> 06247', E.SCENARIOS.oa_06206.next === 'oa_06247', E.SCENARIOS.oa_06206.next + ' / oa_06247');
ok('06247 -> 06286', E.SCENARIOS.oa_06247.next === 'oa_06286', E.SCENARIOS.oa_06247.next + ' / oa_06286');
ok('06286 -> 06333', E.SCENARIOS.oa_06286.next === 'oa_06333', E.SCENARIOS.oa_06286.next + ' / oa_06333');
console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
