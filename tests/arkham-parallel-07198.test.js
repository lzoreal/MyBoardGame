/* 07198 全速恐惧：道路驾驶、追兵压力与猎鹰岬终点 */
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
const S = E.SCENARIOS.oa_07198;
const chain = ['oa_07198_07203', 'oa_07198_07204a', 'oa_07198_07204b', 'oa_07198_07204c', 'oa_07198_07205a', 'oa_07198_07205b', 'oa_07198_07206a', 'oa_07198_07206b', 'oa_07198_07207a', 'oa_07198_07207b', 'oa_07198_07208a', 'oa_07198_07208b', 'oa_07198_07208c', 'oa_07198_07209a', 'oa_07198_07209b', 'oa_07198_07210'];
const st = E.createInitial([], () => 0.2, { scenario: 'oa_07198', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.agi = 99;
p.stats.agility = 99;
p.actions = 10;

eq('手工保真度', S.fidelity, 'manual');
eq('起点在猎鹰岬通路', p.location, chain[0]);
eq('16 个道路地点全部入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 16);

let r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('第一段驾驶成功', r.ok === true && p.location === chain[1], r.msg || '');
eq('追兵位置同步', st.flags.chaseIndex, 1);

for (let i = 2; i < chain.length; i++) {
  p.actions = 10;
  r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
  ok('驾驶到第 ' + i + ' 段', r.ok === true && p.location === chain[i], r.msg || '');
}
ok('抵达蜿蜒长路即胜利', st.phase === 'ended' && st.resolution.result === 'win');
eq('胜利文本', st.resolution.text, S.winText);

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_07198', investigators: ['detective'] });
st2.chaos = ['+1'];
for (let i = 0; i < 4; i++) {
  E.helpers.runScenarioHook(st2, 'roundEnd', {});
}
ok('追兵压力 4 时生成追击快车', !!st2.enemies.find((e) => e.key === 'p1ChaseHunter'));
eq('追兵生命 6', st2.enemies.find((e) => e.key === 'p1ChaseHunter').health, 6);
for (let i = 4; i < 8; i++) E.helpers.runScenarioHook(st2, 'roundEnd', {});
ok('追兵压力 8 时失败', st2.phase === 'ended' && st2.resolution.result === 'lose');

const st3 = E.createInitial([], () => 0.2, { scenario: 'oa_07198', investigators: ['detective'] });
st3.chaos = ['+1'];
const p3 = st3.players[0];
p3.stats.agi = 0;
p3.actions = 10;
E.act(st3, { type: 'locationAbility', slot: 0 }, p3.id, () => 0.2);
ok('驾驶失败会受伤并推高追兵压力', p3.damage >= 1 && st3.flags.chaseHeat >= 1);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
