/* 09591《疯星乱舞》专项测试：v.I/v.II 开局、德西双面、空洞、诱饵与隐匿。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-card-effects.js', 'arkham-official-tsk-09591.js'].forEach(f => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine, S = E.SCENARIOS.oa_09591;
const CAFE = 'oa_09591_09600b';
function mk(flags) { return E.createInitial([], () => 0.2, { scenario: 'oa_09591', investigators: ['detective'], flags: flags || {} }); }

console.log('\n== Setup v.I ==');
let st = mk();
eq('manual', S.fidelity, 'manual');
eq('start', st.start, 'oa_09591_09600a');
eq('act', st.act.cardId, '09595');
eq('agenda', st.agenda.cardId, '09592');
ok('vI story asset', st.storyAssets.some(a => a.cardId === '09607b'));
eq('all Havana locations', Object.keys(st.locations).filter(k => st.locations[k].inPlay !== false).length, 7);

console.log('\n== Setup v.II ==');
st = mk({ campaignTime: 25 });
eq('version', st.flags.dmVersion, 'II');
eq('start', st.start, CAFE);
eq('act', st.act.cardId, '09597');
eq('only Cafe Luna', Object.keys(st.locations).filter(k => st.locations[k].inPlay !== false).length, 1);
ok('Desi in shadows', st.flags.dmShadows.some(s => s.key === '09606a'));
ok('concealed minis', st.flags.dmMinis.length > 0);

console.log('\n== Hollow / tokens ==');
st = mk();
st.flags.dmHollows = [{ owner: String(st.inv.id), cardId: 'x1', name: '空洞1' }, { owner: String(st.inv.id), cardId: 'x2', name: '空洞2' }, { owner: String(st.inv.id), cardId: 'x3', name: '空洞3' }, { owner: String(st.inv.id), cardId: 'x4', name: '空洞4' }, { owner: String(st.inv.id), cardId: 'x5', name: '空洞5' }];
S.hooks.roundEnd(st);
eq('agenda doom', st.agenda.doom, 1);
eq('remove 3 hollows', st.flags.dmHollows.length, 2);
st.flags.dmShadows = [{}, {}, {}];
eq('skull vI', S.tokenModifier(st, 'skull'), -3);
st.flags.dmVersion = 'II';
st.flags.dmShadows = [{}, {}, {}, {}, {}, {}];
eq('skull vII cap5', S.tokenModifier(st, 'skull'), -5);
eq('cultist vII', S.tokenModifier(st, 'cultist'), -6);
st.inv.hand = ['01006'];
S.hooks.testFlowFinished(st, { success: false, token: 'tablet', invId: st.inv.id });
eq('hollow uses real card', st.flags.dmHollows[st.flags.dmHollows.length - 1] && st.flags.dmHollows[st.flags.dmHollows.length - 1].name, E.CARDS['01006'] && E.CARDS['01006'].name);
const m = S.minisAt(st, CAFE)[0];
if (m) ok('expose mini', S.exposeConcealedMini(st, st.inv, CAFE, m.uid));

console.log('\n== Result ==\npass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);
