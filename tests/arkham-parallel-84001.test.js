/* 84001 艾肖希尔酒店谋杀案：迹象、线索与推理 */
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
const S = E.SCENARIOS.oa_84001;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_84001', investigators: ['detective'] });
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
eq('起点在225房间', p.location, 'oa_84001_84010');
eq('10 个酒店地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 10);

ok('调查225房间迹象', use('调查犯罪现场').ok === true && st.flags.p6HotelEvidence === 1);
p.location = 'oa_84001_84016';
ok('调查212房间迹象', use('调查犯罪现场').ok === true && st.flags.p6HotelEvidence === 2);
ok('两处迹象进入第二幕', st.act.stage === 2);

p.location = 'oa_84001_84010';
ok('225房间迹象补线索', use('在迹象上放线索').ok === true && st.flags.p6HotelPlaced['oa_84001_84010'] === 1);
p.location = 'oa_84001_84016';
ok('212房间迹象补线索', use('在迹象上放线索').ok === true && st.flags.p6HotelPlaced['oa_84001_84016'] === 1);
E.helpers.runScenarioHook(st, 'roundEnd', {});
ok('两处迹象补全后轮末胜利', st.phase === 'ended' && st.resolution.result === 'win', st.resolution.text);
eq('胜利文本', st.resolution.text, S.winText);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
