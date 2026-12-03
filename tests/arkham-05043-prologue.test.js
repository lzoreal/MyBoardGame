/* 05043 序章：05106 涌动、05107 失败 3+ 涌动、05108 险境、显式 setup */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, e) { if (c) { pass++; console.log('  ok   ' + n + (e === undefined ? '' : ' = ' + e)); } else { fail++; console.log('  FAIL ' + n + (e === undefined ? '' : ' = ' + e)); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-tcu-cards.js', 'arkham-official-tcu.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_05043;
ok('序章有显式 setup', Array.isArray(SC.setup) && SC.setup.length > 0);
const s106 = SC.encounters.filter((c) => c.id === '05106');
const s107 = SC.encounters.filter((c) => c.id === '05107');
const s108 = SC.encounters.filter((c) => c.id === '05108');
ok('05106 雾中身形带涌动', s106.length > 0 && s106.every((c) => c.surge === true));
ok('05107 恐怖夜色失败 3+ 涌动', s107.length > 0 && s107.every((c) => c.surgeIf === 'failBy3'));
ok('05108 所有愚者的命运带险境', s108.length > 0 && s108.every((c) => c.peril === true));

const st = E.createInitial([], () => 0.5, { scenario: 'oa_05043', investigators: ['05046', '05047', '05048', '05049'] });
const c106 = st.encounter.deck.find((c) => String(c.id) === '05106');
ok('牌堆中的 05106 保留涌动', !!c106 && c106.surge === true);
const c108 = st.encounter.deck.find((c) => String(c.id) === '05108');
ok('牌堆中的 05108 保留险境', !!c108 && c108.peril === true);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
