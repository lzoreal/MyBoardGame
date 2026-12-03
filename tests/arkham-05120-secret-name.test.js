/* 05120 隐秘之名：05144 鬼影骤现注册、05098 条件涌动、调查反应与显式 setup */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, e) { if (c) { pass++; console.log('  ok   ' + n + (e === undefined ? '' : ' = ' + e)); } else { fail++; console.log('  FAIL ' + n + (e === undefined ? '' : ' = ' + e)); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-tcu-cards.js', 'arkham-official-tcu.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_05120;

ok('有显式 setup', Array.isArray(SC.setup) && SC.setup.length > 0);
const ghost = SC.encounters.filter((c) => String(c.id) === '05144');
ok('05144 鬼影骤现×2 已注册', ghost.length === 2);
const evil = SC.encounters.filter((c) => String(c.id) === '05098');
ok('05098 邪恶往昔×2 带条件涌动', evil.length === 2 && evil.every((c) => c.surgeIf === 'duplicate'));
ok('05133/05139 标了调查反应钩子',
  SC.locations['05133'].reactionHook === 'investigate' && SC.locations['05139'].reactionHook === 'investigate');

const st = E.createInitial([], () => 0.3, { scenario: 'oa_05120', investigators: ['detective'] });
const inv = st.inv;
// 05133 调查成功翻出未知地点
st.locations['05133'].inPlay = true;
st.locationDeck = ['05134'];
inv.location = '05133';
E.helpers.runScenarioHook(st, 'investigate', { success: true, location: st.locations['05133'], inv: inv });
ok('调查凯夏的房间后翻出未知地点', st.locations['05134'].inPlay === true);
ok('未知地点名称为“未知地点”', st.locations['05134'].name === '未知地点', st.locations['05134'].name);

// 05139 超过难度 2 点为另一地点发现 1 线索
const other = st.locations['05128'];
other.inPlay = true; other.revealed = true; other.clues = 2;
inv.location = '05139';
st.locations['05139'].inPlay = true; st.locations['05139'].revealed = true;
st.lastTest = { total: 6, difficulty: 4 };
E.helpers.runScenarioHook(st, 'investigate', { success: true, location: st.locations['05139'], inv: inv });
ok('物理教室超额成功让另一地点少 1 线索', other.clues === 1, other.clues);

ok('05098 效果接入 tcuEvilPast', evil.every((c) => c.effect === 'tcuEvilPast'));
ok('05144 效果接入 tcuGhostlyPresence', ghost.every((c) => c.effect === 'tcuGhostlyPresence'));

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
