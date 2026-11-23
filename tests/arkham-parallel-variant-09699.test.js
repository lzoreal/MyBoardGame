/* 钥匙议会变体：神话不抽遭遇，轮末全员同地点推进 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js', 'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js', 'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_v_09699', investigators: ['detective', 'scholar'] });
const p1 = st.players[0], p2 = st.players[1];
ok('09699 神话阶段跳过遭遇', st.scenario && E.SCENARIOS.oa_v_09699.skipMythosEncounter === true);
p1.location = p2.location = 'oa_09694_09704';
E.helpers.runScenarioHook(st, 'roundEnd', { round: 1 });
ok('轮末全员同地点推进第一幕', st.act.stage === 2, st.act.stage);
ok('第一幕不再显示召集议会能力', !E.SCENARIOS.oa_v_09699.locationAbilitiesFor(st, st.locations['oa_09694_09706'], p1).some((a) => /召集钥匙议会/.test(a.label)));
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
