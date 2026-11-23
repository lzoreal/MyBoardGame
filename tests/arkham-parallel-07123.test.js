/* 07123 深陷危局：路障、钥匙与洪水 */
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
const S = E.SCENARIOS.oa_07123;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_07123', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.int = 99; p.stats.intellect = 99; p.actions = 20; p.clues = 12;
function slotOf(label) {
  const list = S.locationAbilitiesFor(st, st.locations[p.location], p);
  return list.findIndex((a) => a.label.indexOf(label) >= 0);
}
function use(label) {
  const slot = slotOf(label);
  if (slot < 0) return { ok: false, msg: '未找到能力 ' + label };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
eq('手工保真度', S.fidelity, 'manual');
eq('起点在达贡密教', p.location, 'oa_07123_07129');
eq('15 个地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 15);
eq('初始路障数量', st.flags.p4DeepBars.length, 4);

p.actions = 20;
const step = E.act(st, { type: 'move', to: 'oa_07123_07130' }, p.id, () => 0.2);
ok('先走到锯骨巷前', step.ok === true, step.msg || '');
const blocked = E.act(st, { type: 'move', to: 'oa_07123_07131' }, p.id, () => 0.2);
ok('路障阻止移动到锯骨巷', blocked.ok === false, blocked.msg || '');
const clear = use('清除一处屏障');
ok('共同花 3 线索清除路障', clear.ok === true, clear.msg || '');
eq('路障减少', st.flags.p4DeepBars.length, 3);
const moved = E.act(st, { type: 'move', to: 'oa_07123_07131' }, p.id, () => 0.2);
ok('清除路障后可通过', moved.ok === true, moved.msg || '');

p.location = 'oa_07123_07133';
const key = use('搜查钥匙');
ok('搜查钥匙成功', key.ok === true && p.p4DeepKeys === 1, key.msg || '');

p.location = 'oa_07123_07141';
const clear2 = use('清除一处屏障');
ok('在终点前清除最后一处路障', clear2.ok === true, clear2.msg || '');
p.location = 'oa_07123_07142';
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('只有 1 把钥匙时不能推进', st.act.stage, 1);
p.p4DeepKeys = 6;
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('6 把钥匙仍不能推进', st.act.stage, 1);
p.p4DeepKeys = 7;
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('七把钥匙齐全后推进第二幕', st.act.stage, 2);
E.helpers.runScenarioHook(st, 'roundEnd', {});
ok('第二幕七把钥匙齐全后撤离胜利', st.phase === 'ended' && st.resolution.result === 'win', st.resolution.text);
eq('胜利文本', st.resolution.text, S.winText);

const flood = E.createInitial([], () => 0.2, { scenario: 'oa_07123', investigators: ['detective'] });
const fp = flood.players[0];
flood.chaos = ['+1'];
fp.location = 'oa_07123_07137';
fp.actions = 20;
flood.agenda.stage = 3;
flood.agenda.max = 3;
const hpBefore = fp.damage, horrorBefore = fp.horror;
E.helpers.runScenarioHook(flood, 'roundEnd', {});
ok('第三幕完全淹没地点轮末受伤', fp.damage > hpBefore && fp.horror > horrorBefore);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
