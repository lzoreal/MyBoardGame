/* 05284 混沌魔掌：战车 · VII 毁灭改裂口、05310 涌动条件、05312 险境 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-tcu-cards.js', 'arkham-official-tcu.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const H = E.helpers;
const SC = E.SCENARIOS.oa_05284;

ok('05284 有显式 setup', Array.isArray(SC.setup) && SC.setup.length > 0);
const e05310 = (SC.encounters || []).filter((c) => String(c.id) === '05310');
const e05312 = (SC.encounters || []).filter((c) => String(c.id) === '05312');
ok('05310 未放裂口时获得涌动', e05310.length === 2 && e05310.every((c) => !!c.surgeIf));
ok('05312 为险境', e05312.length === 2 && e05312.every((c) => c.peril === true));
ok('05285 议程有自定义入口', typeof SC.agendaDoomGuard === 'function');

const st = E.createInitial([], () => 0.2, { scenario: 'oa_05284', investigators: ['detective', 'scholar'] });
const beforeDoom = Number(st.agenda.doom) || 0;
const breachesBefore = () => Object.values(st.locations).reduce((n, l) => n + (Number(l.breaches) || 0), 0);
const b0 = breachesBefore();
H.addDoom(st, 1);
ok('毁灭不再进入议程轨道', (Number(st.agenda.doom) || 0) === beforeDoom, String(st.agenda.doom));
ok('毁灭改为在 3 个随机地点各放 1 个裂口', breachesBefore() === b0 + 3, breachesBefore() - b0);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
