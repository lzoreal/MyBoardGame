/* 09700《秘密与谎言（版本三）》专项测试。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js','arkham-pilot-pack.js','arkham-official-cards.js','arkham-official-scenario-cards.js','arkham-scenario-dsl.js','arkham-official-all.js','arkham-official-card-effects.js','arkham-official-parallel.js','arkham-official-variants.js','arkham-official-tsk-variants.js','arkham-official-tsk-09700.js'].forEach(f => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine, S = E.SCENARIOS.oa_v_09700;
const mk = () => E.createInitial([], () => 0.2, { scenario: 'oa_v_09700', investigators: ['detective', 'daisy'] });
const P = x => 'oa_09700_' + x;
let st;

console.log('\n== Setup ==');
st = mk();
eq('manual', S.fidelity, 'manual');
eq('start', st.start, P('09704'));
eq('act', st.act.cardId, '09700');
const sanctums = [P('09704'), P('09706'), P('09708'), P('09710')];
eq('four sanctums in play', sanctums.filter(id => st.locations[id] && st.locations[id].inPlay).length, 4);
eq('towers not in play', [P('09712'), P('09713'), P('09714')].filter(id => st.locations[id] && st.locations[id].inPlay).length, 0);
ok('red-gloved man spawned', st.enemies.some(e => e.key === 'oa_e_09700_red'));
ok('one eerie coterie per investigator', st.enemies.filter(e => e.key === 'oa_e_09700_coterie').length === 2);
ok('red cannot be damaged', st.enemies.find(e => e.key === 'oa_e_09700_red').immuneDamage);
const redInit = st.enemies.find(e => e.key === 'oa_e_09700_red');
const hp0 = redInit.health;
eq('generic damage is absorbed by red', E.helpers.damageEnemy(st, redInit, 3), 0);
eq('red health unchanged by generic damage', redInit.health, hp0);
E.helpers.defeatEnemy(st, redInit);
ok('red cannot be defeated', !redInit.defeated && redInit.health >= 1);

console.log('\n== Act 1 -> tower ==');
st.players.forEach(p => { p.location = P('09706'); p.clues = 2; });
S.hooks.roundEnd(st);
ok('round-end payment offered', st.pendingChoice && st.pendingChoice.id === 'p7PayClues');
st.pendingChoice.choice = 'pay';
S.hooks.choiceResolved(st, st.inv);
eq('act 2', st.act.cardId, '09701');
eq('towers in play', [P('09712'), P('09713'), P('09714')].filter(id => st.locations[id] && st.locations[id].inPlay).length, 3);
ok('investigators at Knotted Tower', st.players.every(p => p.location === P('09712')));
ok('three city minis', (st.flags.p7Minis || []).filter(m => m.kind === 'city').length === 3);
ok('red at Towering Vertex', st.enemies.find(e => e.key === 'oa_e_09700_red').location === P('09714'));

console.log('\n== Climb -> Ascent ==');
st.players.forEach(p => { p.location = P('09713'); });
S.hooks.enterLocation(st, { to: P('09713') });
eq('act 3', st.act.cardId, '09702');
ok('city minis around climb', st.flags.p7Minis.filter(m => m.kind === 'city' && m.loc === P('09713')).length === 3);
ok('decoys around climb', st.flags.p7Minis.filter(m => m.kind === 'decoy' && m.loc === P('09713')).length === 2);
ok('gate blocks before sequence', S.moveGate(st, st.inv, P('09713'), P('09714')) !== true);
let mid = st.flags.p7Minis.find(m => m.kind === 'city' && m.pos === 'M');
ok('middle city cannot be revealed first', S.exposeConcealedMini(st, st.inv, P('09713'), mid.uid) === false && st.flags.p7Seq === 0);
let city = st.flags.p7Minis.find(m => m.kind === 'city' && m.pos === 'L');
S.exposeConcealedMini(st, st.inv, P('09713'), city.uid);
city = st.flags.p7Minis.find(m => m.kind === 'city' && m.pos === 'M');
S.exposeConcealedMini(st, st.inv, P('09713'), city.uid);
city = st.flags.p7Minis.find(m => m.kind === 'city' && m.pos === 'R');
S.exposeConcealedMini(st, st.inv, P('09713'), city.uid);
eq('L-M-R sequence complete', st.flags.p7Seq, 3);
eq('gate allows after sequence', S.moveGate(st, st.inv, P('09713'), P('09714')), true);

console.log('\n== Summit -> Final ==');
st.players.forEach(p => { p.location = P('09714'); });
S.hooks.enterLocation(st, { to: P('09714') });
eq('act 4', st.act.cardId, '09703');
ok('nemesis spawned', st.enemies.some(e => e.key === 'oa_e_09694_09715' && !e.defeated));
ok('nemesis mini', st.flags.p7Minis.some(m => m.kind === 'nemesis' && m.loc === P('09714')));
ok('red removed', !st.enemies.some(e => e.key === 'oa_e_09700_red' && !e.defeated));
const boss = st.enemies.find(e => e.key === 'oa_e_09694_09715');
boss.health = 3;
const nem = st.flags.p7Minis.find(m => m.kind === 'nemesis');
S.exposeConcealedMini(st, st.inv, P('09714'), nem.uid);
ok('exposing nemesis deals 3', boss.health <= 0 || boss.defeated);
ok('final act ends in win', st.phase === 'ended' && st.resolution && st.resolution.result === 'win');

console.log('\n== One investigator scaling ==');
const solo = E.createInitial([], () => 0.2, { scenario: 'oa_v_09700', investigators: ['detective'] });
eq('solo act needs 2 clues', solo.act.clues, 2);
ok('solo red health 2', solo.enemies.find(e => e.key === 'oa_e_09700_red').health === 2);
ok('solo one coterie', solo.enemies.filter(e => e.key === 'oa_e_09700_coterie').length === 1);

console.log('\n== Wrong order / decoy ==');
st = mk();
st.players.forEach(p => { p.location = P('09706'); p.clues = 4; });
S.hooks.roundEnd(st); st.pendingChoice.choice = 'pay'; S.hooks.choiceResolved(st, st.inv);
st.players.forEach(p => { p.location = P('09713'); });
S.hooks.enterLocation(st, { to: P('09713') });
const opts = S.concealedMiniOptions(st, P('09713'));
ok('only one city mini selectable first', opts.length === 3 && opts.every(o => !/残骸之城|诱饵|拟态克星/.test(o.label)));
ok('selectable mini keeps its slot label', opts.some(o => o.label.indexOf('L') >= 0));
const decoy = st.flags.p7Minis.find(m => m.kind === 'decoy' && m.loc === P('09713'));
S.exposeConcealedMini(st, st.inv, P('09713'), decoy.uid);
ok('decoy removed without advancing sequence', st.flags.p7Seq === 0 && !st.flags.p7Minis.some(m => m.uid === decoy.uid));

console.log('\n== Result ==\npass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);


