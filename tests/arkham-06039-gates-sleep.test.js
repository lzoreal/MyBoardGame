/* 06039 梦境门外：06062 涌动、06045/06047 快速弃牌、显式 setup */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, e) { if (c) { pass++; console.log('  ok   ' + n + (e === undefined ? '' : ' = ' + e)); } else { fail++; console.log('  FAIL ' + n + (e === undefined ? '' : ' = ' + e)); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_06039;
ok('有显式 setup', Array.isArray(SC.setup) && SC.setup.length > 0);
const lost = SC.encounters.filter((c) => String(c.id) === '06062');
ok('06062 森林迷途×2 带涌动', lost.length === 2 && lost.every((c) => c.surge === true));
ok('06045/06047 均有快速弃牌能力', !!(SC.locationAbilities['06045'] && SC.locationAbilities['06047']));

const st = E.createInitial([], () => 0.3, { scenario: 'oa_06039', investigators: ['detective'] });
const inv = st.inv;
inv.hand = ['a', 'b', 'c'];
const ab = SC.locationAbilities['06045'];
ok('有手牌时可激活', ab.can(st, inv) === null);
ab.use(st, inv);
ok('弹出选择并列出 3 张手牌', st.pendingChoice && st.pendingChoice.id === 'tde-stair-discard' && st.pendingChoice.options.length === 3);
E.helpers.runScenarioHook(st, 'choiceResolved', { id: 'tde-stair-discard', inv: inv.id, choice: '1' });
ok('选择的第 2 张被弃掉', inv.hand.length === 2 && inv.discard.indexOf('b') >= 0, inv.hand.join(','));
inv.hand = [];
ok('无手牌时不可激活', ab.can(st, inv) !== null);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
