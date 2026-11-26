/* 09660《苦痛之影》专项测试：四地点、子三娘 Concealed 2、收割之影充能、魂灵。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-card-effects.js', 'arkham-official-tsk-09660.js'].forEach(f => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine, S = E.SCENARIOS.oa_09660;
const P = x => 'oa_09660_' + x;
const mk = flags => E.createInitial([], () => 0.2, { scenario: 'oa_09660', investigators: ['detective'], flags: flags || {} });

console.log('\n== Setup ==');
let st = mk();
eq('manual', S.fidelity, 'manual');
eq('start', st.start, P('09668'));
eq('act', st.act.cardId, '09664');
eq('agenda', st.agenda.cardId, '09661');
eq('four locations', Object.keys(st.locations).filter(k => st.locations[k].inPlay !== false).length, 4);
ok('Tzu hidden', st.flags.shShadows.some(s => s.key === '09679a'));
eq('seven minis', st.flags.shMinis.length, 7);
eq('charges 0', st.keys.find(k => k.cardId === '09680a').charges, 0);
ok('charges key attached shadow', !!(st.keys.find(k => k.cardId === '09680a') || {}).shadowKey);
eq('skull 0', S.tokenModifier(st, 'skull'), 0);

console.log('\n== Time / charges ==');
st = mk({ campaignTime: 15 });
eq('charges 3', st.keys.find(k => k.cardId === '09680a').charges, 3);
eq('skull -2', S.tokenModifier(st, 'skull'), -2);
st = mk({ campaignTime: 28 });
eq('charges 9', st.keys.find(k => k.cardId === '09680a').charges, 9);
eq('skull cap', S.tokenModifier(st, 'skull'), -5);
eq('starting doom', st.agenda.doom, 1);
st.agenda.doom = 0;
S.hooks.testFlowFinished(st, { success: false, token: 'cultist' });
eq('cultist charge', st.keys.find(k => k.cardId === '09680a').charges, 10);

console.log('\n== Concealed / Geist ==');
st = mk();
const m = S.minisAt(st, P('09667')).find(x => x.kind === 'enemy');
if (m) { S.exposeConcealedMini(st, st.inv, P('09667'), m.uid); ok('Tzu revealed', st.flags.shTzuRevealed); }
st.inv.location = P('09667'); st.inv.clues = 1;
S.hooks.enemyEngaged(st, { enemy: st.enemies.find(e => e.shTzu) });
eq('act 2', st.act.stage, 2);
st.act.stage = 2;
S.hooks.roundEnd(st);
eq('act 3 when no geists', st.act.stage, 3);

console.log('\n== Result ==\npass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);

