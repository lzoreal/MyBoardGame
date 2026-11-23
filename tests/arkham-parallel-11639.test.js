/* 11639 黑曜石峡谷：天空搜寻、尖塔、穹顶与撤回街道 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
function eq(name, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) { pass++; console.log('  ok   ' + name + ' = ' + a); }
  else { fail++; console.log('  FAIL ' + name + ' got=' + a + ' want=' + b); }
}
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js', 'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js', 'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_11639;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_11639', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.int = 99; p.stats.intellect = 99; p.actions = 20; p.clues = 99;
function use(label) {
  const slot = S.locationAbilitiesFor(st, st.locations[p.location], p).findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到能力 ' + label + ' @' + p.location };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
eq('手工保真度', S.fidelity, 'manual');
eq('起点在拉莱耶街道', p.location, 'oa_11639_11648');
eq('初始只开放 5 个中央地点', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 5);
ok('顶端地点初始不入场', st.locations['oa_11639_11653'].inPlay === false);

ok('第一次搜寻天空', use('搜寻天空').ok === true && st.locations['oa_11639_11653'].inPlay === true);
ok('第二次搜寻天空', use('搜寻天空').ok === true && st.locations['oa_11639_11654'].inPlay === true);
eq('已发现两个顶端地点', st.flags.p5SkyFound, 2);

p.location = 'oa_11639_11649';
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('全员到中心尖塔进入第二幕', st.act.stage, 2);
p.location = 'oa_11639_11652';
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('全员到古代穹顶进入第三幕', st.act.stage, 3);
p.location = 'oa_11639_11648';
E.helpers.runScenarioHook(st, 'roundEnd', {});
ok('全员撤回街道胜利', st.phase === 'ended' && st.resolution.result === 'win', st.resolution.text);
eq('胜利文本', st.resolution.text, S.winText);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
