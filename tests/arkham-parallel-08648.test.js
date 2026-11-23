/* 08648 疯狂之心：四处样本与封印 */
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
const S = E.SCENARIOS.oa_08648;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_08648', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.int = 99; p.stats.intellect = 99; p.stats.will = 99; p.stats.willpower = 99; p.actions = 20; p.clues = 99;
function use(label) {
  const slot = S.locationAbilitiesFor(st, st.locations[p.location], p).findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到能力 ' + label + ' @' + p.location };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
eq('手工保真度', S.fidelity, 'manual');
eq('起点在伊夸之门', p.location, 'oa_08648_08649');
eq('8 个遗迹地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 8);

for (const id of ['08649', '08651', '08653', '08655']) {
  p.location = 'oa_08648_' + id;
  ok('采集样本 ' + id, use('采集异常样本').ok === true);
}
eq('四处样本齐全', st.flags.p6HeartSamples, 4);
ok('集齐样本进入第二幕', st.act.stage === 2);
const shade = (st.enemies || []).filter((e) => e.key === 'p6HeartShade' && e.health > 0)[0];
ok('疯狂之心的投影入场', !!shade && shade.location === 'oa_08648_08654', shade && shade.health);

p.location = 'oa_08648_08656';
const seal = use('封印疯狂之心');
ok('共同线索并完成意志检定后封印', seal.ok === true && st.phase === 'ended' && st.resolution.result === 'win', seal.msg || '');
eq('胜利文本', st.resolution.text, S.winText);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
