/* 07311 暗潮之下：四色钥匙、门扉与三处巢穴 */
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
const S = E.SCENARIOS.oa_07311;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_07311', investigators: ['detective'] });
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
eq('起点在黑暗深渊', p.location, 'oa_07311_07319');
eq('11 个深海地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 11);
ok('四色钥匙初始未取得', !st.flags.p6TideKeys.blue && !st.flags.p6TideKeys.red);

for (const id of ['07321', '07323', '07325', '07327']) {
  p.location = 'oa_07311_' + id;
  ok('取得钥匙 ' + id, use('取得').ok === true);
}
eq('四色钥匙齐全', st.flags.p6TideKeys, { blue: true, red: true, yellow: true, green: true });

p.location = 'oa_07311_07320';
const gate = use('穿过伊哈·恩斯雷门扉');
ok('全员在门扉并持四色钥匙进入第二幕', gate.ok === true && st.act.stage === 2, gate.msg || '');
const gods = (st.enemies || []).filter((e) => e.p6TideGod && e.health > 0);
ok('达贡与海德拉沉睡入场', gods.length === 2 && gods.every((e) => e.aloof === true), gods.map((e) => e.name).join(','));
eq('第二幕三处巢穴仍有线索', ['oa_07311_07322', 'oa_07311_07328', 'oa_07311_07329'].map((id) => st.locations[id].clues), [2, 3, 3]);
for (const id of ['oa_07311_07322', 'oa_07311_07328', 'oa_07311_07329']) st.locations[id].clues = 0;
p.location = 'oa_07311_07322';
E.helpers.runScenarioHook(st, 'roundEnd', {});
ok('清空三处巢穴线索后胜利', st.phase === 'ended' && st.resolution.result === 'win', st.resolution.text);
eq('胜利文本', st.resolution.text, S.winText);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
