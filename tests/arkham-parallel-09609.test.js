/* 09609《如履薄冰》专项测试：荒野布置、玄丧之镜、真实形态、侦察报告。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-card-effects.js', 'arkham-official-tsk-09609.js'].forEach(f => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine, S = E.SCENARIOS.oa_09609;
const P = x => 'oa_09609_' + x;
const MST = P('09619'), OUT = [P('09622'), P('09623'), P('09624')], MINE = P('09624');
const mk = () => E.createInitial([], () => 0.2, { scenario: 'oa_09609', investigators: ['detective'] });

console.log('\n== Setup ==');
let st = mk();
eq('manual', S.fidelity, 'manual');
eq('start', st.start, P('09617'));
eq('act', st.act.cardId, '09613');
eq('initial locations', Object.keys(st.locations).filter(k => st.locations[k].inPlay !== false).length, 5);
ok('outer wilderness off', OUT.every(id => st.locations[id].inPlay === false));
ok('true form shadow', st.flags.tiShadows.some(s => s.key === '09626'));
eq('true form minis', st.flags.tiMinis.length, 5);
ok('boss not auto-spawned', !st.enemies.some(e => e.key === '09626'));

console.log('\n== Wilderness / glass ==');
st.locations[MST].clues = 1;
S.hooks.clueGained(st, { invId: st.inv.id });
st.inv.location = MST;
st.locations[MST].clues = 0;
S.hooks.clueGained(st, { invId: st.inv.id });
ok('outer enters play', OUT.every(id => st.locations[id].inPlay !== false));
st.inv.location = MINE;
st.inv.clues = 3;
S.hooks.clueGained(st, { invId: st.inv.id });
eq('act 2', st.act.stage, 2);
ok('Sable Glass', st.keys.some(k => k.cardId === '09634a'));

console.log('\n== Forms / reports ==');
st = mk();
const m = S.minisAt(st, P('09624')).find(x => x.kind === 'decoy');
if (m) { S.exposeConcealedMini(st, st.inv, P('09624'), m.uid); ok('decoy spawns form', st.enemies.some(e => /09627/.test(e.key))); }
st.act.stage = 2;
st.flags.tiReports = 1;
S.hooks.roundEnd(st);
ok('advance choice', st.pendingChoice && st.pendingChoice.id === 'tiAdvance');
st.pendingChoice.choice = 'yes';
S.hooks.choiceResolved(st, st.inv);
eq('act 3', st.act.stage, 3);
st.flags.tiTrueFormExposed = true;
S.hooks.clueGained(st, { invId: st.inv.id });
eq('act 4', st.act.stage, 4);

console.log('\n== Result ==\npass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);
