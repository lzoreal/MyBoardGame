/* TSK 四个官方变体入口：09597/09598/09640/09641 重接专项测试。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-card-effects.js', 'arkham-official-variants.js', 'arkham-official-tsk-09591.js', 'arkham-tsk-encounter-sets.js', 'arkham-official-tsk-09635.js', 'arkham-official-tsk-variants.js'].forEach(f => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine, S = E.SCENARIOS;
const mk = id => E.createInitial([], () => 0.2, { scenario: id, investigators: ['detective'] });
const inPlay = st => Object.keys(st.locations).filter(k => st.locations[k].inPlay !== false);

console.log('\n== 09597 / 09598 ==');
let st = mk('oa_v_09597');
eq('09597 manual', S.oa_v_09597.fidelity, 'manual');
eq('09597 act', st.act.cardId, '09597');
eq('09597 version II', st.flags.dmVersion, 'II');
eq('09597 only Cafe Luna', inPlay(st).length, 1);
ok('09597 Desi shadow', st.flags.dmShadows.length === 1);
eq('09597 skull', S.oa_v_09597.tokenRules.skull(st), -1);
st = mk('oa_v_09598');
eq('09598 act stage', st.act.stage, 2);
eq('09598 act card', st.act.cardId, '09598');
eq('09598 version II', st.flags.dmVersion, 'II');
eq('09598 all Havana in play', inPlay(st).length, 7);
ok('09598 minis outside Cafe Luna', (st.flags.dmMinis || []).every(m => m.loc !== 'oa_09591_09600b'));

console.log('\n== 09640 / 09641 ==');
st = mk('oa_v_09640');
eq('09640 manual', S.oa_v_09640.fidelity, 'manual');
eq('09640 act', st.act.cardId, '09640');
eq('09640 agenda', st.agenda.cardId, '09637');
eq('09640 version II', st.flags.dwVersion, 'II');
eq('09640 locations', inPlay(st).length, 7);
ok('09640 Knight only', st.enemies.some(e => e.key === '09654a') && !st.enemies.some(e => e.key === '09655a'));
st = mk('oa_v_09641');
eq('09641 act', st.act.cardId, '09641');
eq('09641 agenda', st.agenda.cardId, '09638');
eq('09641 version III', st.flags.dwVersion, 'III');
ok('09641 Beast with Light', st.enemies.some(e => e.key === '09655b') && st.keys.some(k => k.cardId === '09659a' && k.enemyId));

console.log('\n== Result ==\npass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);
