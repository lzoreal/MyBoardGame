/* 11536 溺亡城区：淹没等级、屏障核心翻面与屏障节点 */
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
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-all.js', 'arkham-official-parallel.js',
  'arkham-official-core.js', 'arkham-official-dunwich.js',
  'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
  'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
  'arkham-official-fidelity.js', 'arkham-official-variants.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));

const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_11536;
const L = {
  core: 'oa_11536_11540', coreOn: 'oa_11536_11540b', trench: 'oa_11536_11541',
  acropolis1: 'oa_11536_11542', reef1: 'oa_11536_11546', vault: 'oa_11536_11548'
};
const seabed = [L.trench, 'oa_11536_11542', 'oa_11536_11543', 'oa_11536_11544', 'oa_11536_11545', 'oa_11536_11546', 'oa_11536_11547', L.vault];

const st = E.createInitial([], () => 0.2, { scenario: 'oa_11536', investigators: ['detective'] });
const p = st.players[0];
eq('手工保真度', S.fidelity, 'manual');
eq('开局在屏障核心', p.location, L.core);
eq('核心激活面暂不在场', st.locations[L.coreOn].inPlay, false);
eq('深渊海沟完全淹没', st.locations[L.trench].flood, 2);
eq('憎恶遗迹部分淹没', st.locations['oa_11536_11544'].flood, 1);
eq('海床共 8 处', seabed.length, 8);

seabed.forEach((id) => { st.locations[id].flood = 0; });
E.helpers.runScenarioHook(st, 'turnStart', { inv: p });
ok('六处海床抽干后核心翻面', st.flags.drownedCoreOn === true && st.locations[L.coreOn].inPlay);
eq('核心翻面后调查员被移到激活面', p.location, L.coreOn);

p.clues = 2;
const node = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('在激活核心取走屏障节点', node.ok === true && st.flags.drownedNodeTaken, node.msg || '');
ok('屏障节点成为剧情资产', st.storyAssets.some((a) => a.key === 'drownedBarrierNode'));

E.helpers.runScenarioHook(st, 'roundEnd', {});
ok('全员在激活核心结束一轮获胜', st.phase === 'ended' && st.resolution.result === 'win');
eq('带节点结局文本', st.resolution.text, S.winText);

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_11536', investigators: ['detective'] });
const p2 = st2.players[0];
p2.location = L.acropolis1;
st2.locations[L.acropolis1].flood = 2;
p2.flags = p2.flags || {};
p2.flags.drownedAir = false;
E.helpers.runScenarioHook(st2, 'turnEnd', { inv: p2 });
ok('完全淹没未换气受到 5 点伤害', p2.damage >= 5, p2.damage);
E.helpers.runScenarioHook(st2, 'agendaAdvanced', { stage: 2, from: 1 });
ok('议程推进后海床重新涨水', st2.locations[L.trench].flood >= 1, st2.locations[L.trench].flood);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
