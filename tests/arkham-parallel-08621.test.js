/* 08621 古老者之城：六把钥匙、两项研究与隐秘隧道撤离 */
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
const S = E.SCENARIOS.oa_08621;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_08621', investigators: ['detective'] });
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
eq('起点在隐秘隧道', p.location, 'oa_08621_08630');
eq('11 个城市地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 11);

for (const id of ['08631', '08633', '08635', '08637', '08639', '08640']) {
  p.location = 'oa_08621_' + id;
  const r = use('搜寻');
  ok('在 ' + id + ' 取得钥匙', r.ok === true, r.msg || '');
}
eq('古老者钥匙', st.flags.p5OldKeys.elder, 2);
eq('石板钥匙', st.flags.p5OldKeys.tablet, 2);
eq('教徒钥匙', st.flags.p5OldKeys.cultist, 2);

p.location = 'oa_08621_08640';
ok('研究古老者历史', use('研究古老者历史').ok === true && st.flags.p5OldHistory === true);
ok('研究修格斯起源', use('研究修格斯起源').ok === true && st.flags.p5OldShugs === true);
ok('两项研究完成进入第二幕', st.act.stage === 2);

st.locations['oa_08621_08630'].clues = 0;
p.location = 'oa_08621_08630';
E.helpers.runScenarioHook(st, 'roundEnd', {});
ok('回到隐秘隧道并清空线索后胜利', st.phase === 'ended' && st.resolution.result === 'win', st.resolution.text);
eq('胜利文本', st.resolution.text, S.winText);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
