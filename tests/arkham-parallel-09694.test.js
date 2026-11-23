/* 09694 钥匙议会：议会室、登塔、登顶与拟态克星 */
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
const S = E.SCENARIOS.oa_09694;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_09694', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.actions = 20; p.clues = 99;
function use(label) {
  const slot = S.locationAbilitiesFor(st, st.locations[p.location], p).findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到能力 ' + label + ' @' + p.location };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
eq('手工保真度', S.fidelity, 'manual');
eq('起点在猩红走廊', p.location, 'oa_09694_09704');
eq('11 个议会地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 11);

p.location = 'oa_09694_09706';
const call = use('召集钥匙议会');
ok('议会室花 3 线索进入第二幕', call.ok === true && st.act.stage === 2, call.msg || '');
p.location = 'oa_09694_09713';
E.helpers.runScenarioHook(st, 'enterLocation', { inv: p, to: 'oa_09694_09713', from: 'oa_09694_09712' });
ok('进入悖逆重力之阶进入第三幕', st.act.stage === 3);
p.location = 'oa_09694_09714';
E.helpers.runScenarioHook(st, 'enterLocation', { inv: p, to: 'oa_09694_09714', from: 'oa_09694_09713' });
ok('进入睥睨众生之巅进入第四幕', st.act.stage === 4);
const boss = (st.enemies || []).filter((e) => e.key === 'oa_e_09694_09715' && e.health > 0)[0];
ok('拟态克星在塔顶生成', !!boss && boss.location === 'oa_09694_09714', boss && boss.health);
if (boss) E.helpers.damageEnemy(st, boss, 99);
ok('击败拟态克星胜利', st.phase === 'ended' && st.resolution.result === 'win', st.resolution.text);
eq('胜利文本', st.resolution.text, S.winText);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
