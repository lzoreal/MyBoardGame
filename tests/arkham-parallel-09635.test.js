/* 09635《战争疮痍》专项测试：三版本布局、Key Locus、法罗斯之光、议程重试。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-card-effects.js', 'arkham-official-tsk-09635.js'].forEach(f => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine, S = E.SCENARIOS.oa_09635;
const P = x => 'oa_09635_' + x;
const mk = v => E.createInitial([], () => 0.2, { scenario: 'oa_09635', investigators: ['detective'], flags: { dwVersion: v || 'I' } });

console.log('\n== Setup v.I ==');
let st = mk('I');
eq('manual', S.fidelity, 'manual');
eq('start', st.start, P('09647'));
eq('agenda vI', st.agenda.cardId, '09636');
eq('doom', st.agenda.max, 12);
eq('4 key loci', st.flags.dwKeys.length, 4);
ok('doom on key sites', st.flags.dwKeys.every(k => st.locations[k.location].doom === 1));
ok('Knight and Beast', st.enemies.some(e => e.key === '09654a') && st.enemies.some(e => e.key === '09655a'));
ok('Light attached', st.keys.some(k => k.cardId === '09659a' && k.enemyId));

console.log('\n== v.II / v.III ==');
st = mk('II');
eq('act vII', st.act.cardId, '09640');
eq('Bourse vII', Object.keys(st.locations).filter(k => st.locations[k].inPlay !== false).length, 7);
ok('Knight only', st.enemies.some(e => e.key === '09654a') && !st.enemies.some(e => e.key === '09655a'));
st = mk('III');
eq('act vIII', st.act.cardId, '09641');
ok('Beast only', st.enemies.some(e => e.key === '09655a') && !st.enemies.some(e => e.key === '09654a'));

console.log('\n== Key Locus / agenda ==');
st = mk('II');
const k = st.flags.dwKeys[0];
S.hooks.enemyPhaseEnd(st);
ok('key can be damaged', st.flags.dwKeys[0].health <= 3);
st.flags.dwKeys[0].health = 0;
eq('destroyed key counted', S.statusFor(st).join('|').includes('Key Locus 3'), true);
st.pendingChoice = null;
S.hooks.agendaAdvanced(st, { stage: 1, terminal: true, loop: true });
ok('agenda choice', st.pendingChoice && st.pendingChoice.id === 'dwAgendaBack');
st.pendingChoice.choice = 'endure';
S.hooks.choiceResolved(st, st.inv);
eq('reset doom', st.agenda.doom, 10);
eq('trauma', st.flags.dwTrauma, 1);

console.log('\n== Result ==\npass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);
