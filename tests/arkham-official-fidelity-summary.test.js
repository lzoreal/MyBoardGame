/* 页面实际加载顺序下的诡镇保真度统计：基础入口无 auto / 无未标 */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + ' = ' + extra); }
}

global.window = {};
const html = fs.readFileSync(path.join(root, 'design', 'arkham.html'), 'utf8');
const files = [...html.matchAll(/<script src="\.\.\/js\/games\/([^"?]+)\.js(?:\?[^"]*)?"><\/script>/g)].map((m) => m[1]);
files.forEach((f) => require(path.join(root, 'js', 'games', f + '.js')));
const E = global.window.ArkhamEngine;
const all = Object.values(E.SCENARIOS);
const base = all.filter((s) => !s.officialBranchOf);

const count = (fid) => base.filter((s) => s.fidelity === fid).length;
ok('页面脚本全部加载', files.length >= 60, files.length);
ok('185 个入口 / 161 个基础入口', all.length === 185 && base.length === 161, all.length + '/' + base.length);
ok('157 个基础入口为 manual', count('manual') === 157, count('manual'));
ok('0 个引擎版入口', count('engine') === 0, count('engine'));
ok('4 个旧试点入口为 demo', count('demo') === 4, count('demo'));
ok('0 个 auto', count('auto') === 0, count('auto'));
ok('0 个未标', base.filter((s) => !s.fidelity).length === 0, base.filter((s) => !s.fidelity).map((s) => s.id).join(','));
ok('24 个官方变体', all.filter((s) => s.officialBranchOf).length === 24, all.filter((s) => s.officialBranchOf).length);

ok('09520 死亡酷暑为 manual', E.SCENARIOS.oa_09520.fidelity === 'manual', E.SCENARIOS.oa_09520.fidelity);
ok('09501 谜雨为 manual', E.SCENARIOS.oa_09501.fidelity === 'manual', E.SCENARIOS.oa_09501.fidelity);
ok('10651 山谷的命运为 manual', E.SCENARIOS.oa_10651.fidelity === 'manual', E.SCENARIOS.oa_10651.fidelity);
ok('10704 山谷为 manual', E.SCENARIOS.oa_10704.fidelity === 'manual', E.SCENARIOS.oa_10704.fidelity);
for (const id of ['abyss', 'gathering', 'midnight', 'pilot']) {
  ok(id + ' 标为 demo', E.SCENARIOS[id].fidelity === 'demo', E.SCENARIOS[id].fidelity);
}
ok('页面识别 demo 标记', /fidelity === 'demo' \? '演示章'/.test(html));
ok('页面识别 official 标记', /fidelity === 'official' \? '官方'/.test(html));

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
