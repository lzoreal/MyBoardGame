const path = require('path');
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n); } };
const eq = (n, a, b) => ok(n + ' (' + JSON.stringify(a) + ')', JSON.stringify(a) === JSON.stringify(b));
global.window = {};
['arkham.js','arkham-pilot-pack.js','arkham-official-cards.js','arkham-official-scenario-cards.js','arkham-scenario-dsl.js','arkham-official-all.js','arkham-official-card-effects.js','arkham-official-parallel.js','arkham-official-variants.js','arkham-official-73001.js'].forEach(f => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine, S = E.SCENARIOS.oa_73001;
const P = x => 'oa_73001_' + x;
const mk = () => E.createInitial([], () => 0.2, { scenario: 'oa_73001', investigators: ['detective'] });

console.log('\n== Setup ==');
let st = mk();
eq('fidelity', S.fidelity, 'manual');
eq('start', st.start, P('73008'));
eq('act card', st.act.cardId, '73005');
eq('10 Arkham in play', [P('73008'),P('73009'),P('73010'),P('73011'),P('73012'),P('73027'),P('73028'),P('73029'),P('73030'),P('73032')].filter(id => st.locations[id] && st.locations[id].inPlay).length, 10);
eq('otherworld hidden', [P('73050'),P('73051'),P('73052')].filter(id => st.locations[id] && !st.locations[id].inPlay).length, 3);
ok('leads deck 10', st.flags.p73Deck.length === 10);
ok('Aziza story asset', st.storyAssets.some(a => a.code === '73049'));

console.log('\n== Leads deck and seals ==');
st.flags.p73Deck = [{ code: '73034', name: '约瑟芬·胡塞尔', kind: 'witness', loc: P('73012'), stat: 'will' }].concat(st.flags.p73Deck);
st.players[0].clues = 1;
let ab = S.locationAbilitiesFor(st, st.locations[P('73008')], st.players[0]).find(a => a.label.includes('线索牌堆'));
ok('draw ability exists', !!ab);
ab.use(st, st.players[0]);
eq('witness in play', st.storyAssets.some(a => a.code === '73034'), true);
eq('act 2 after first seal', st.act.cardId, '73006');
eq('seals 1', st.flags.p73Seals.length, 1);

st.flags.p73Deck = [{ code: '73035', name: '阿黛尔·胡塞尔', kind: 'witness', loc: P('73009'), stat: 'int' }].concat(st.flags.p73Deck);
st.players[0].clues = 1;
ab = S.locationAbilitiesFor(st, st.locations[P('73008')], st.players[0]).find(a => a.label.includes('线索牌堆'));
ab.use(st, st.players[0]);
eq('act 3 after second seal', st.act.cardId, '73007');
eq('seals 2', st.flags.p73Seals.length, 2);

console.log('\n== Accuse and branch ==');
let accuse = S.locationAbilitiesFor(st, st.locations[P('73008')], st.players[0]).find(a => a.label.includes('指认'));
ok('accuse ability in act 3', !!accuse);
st.players[0].clues = 2;
accuse.use(st, st.players[0]);
eq('accuse choice', st.pendingChoice && st.pendingChoice.id, 'p73Accuse');
st.pendingChoice.choice = 'peel';
S.hooks.choiceResolved(st, st.players[0]);
eq('act 4', st.act.cardId, '73024');
ok('culprit boss spawned', st.enemies.some(e => e.key === 'oa_e_73001_73020' && !e.defeated));
ok('shambler in play', st.enemies.some(e => e.key === 'oa_e_73001_73053' && e.inPlay));

const boss = st.enemies.find(e => e.key === 'oa_e_73001_73020');
S.hooks.enemyDefeated(st, { enemy: boss });
eq('boss defeat ends R4', st.phase, 'ended');
eq('resolution R4', st.resolution && st.resolution.result, 'win');

console.log('\n== Result ==\npass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);
