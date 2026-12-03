/* 50011 重返聚集于此：50012 神秘通道、50022/50023 敌人数值、50024 狂信徒之印 */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, e) { if (c) { pass++; console.log('  ok   ' + n + (e === undefined ? '' : ' = ' + e)); } else { fail++; console.log('  FAIL ' + n + (e === undefined ? '' : ' = ' + e)); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-core.js', 'arkham-official-core-1to1-fixes.js',
 'arkham-official-return-to.js', 'arkham-official-return-to-locations.js', 'arkham-official-return-to-locations-extra.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_50011;

ok('第一幕替换为 50012 神秘通道', String(SC.act[0].cardId) === '50012' && SC.act[0].groupClues === true);
ok('神秘通道限定会客厅', String(SC.act[0].groupAt) === 'oa_50011_rt_oa_50011_50014', SC.act[0].groupAt);
const e22 = SC.encounters.filter((c) => String(c.id) === '50022');
const e23 = SC.encounters.filter((c) => String(c.id) === '50023');
const e24 = SC.encounters.filter((c) => String(c.id) === '50024');
ok('50022 嗜尸鬼×1', e22.length === 1 && e22[0].type === 'enemy');
ok('50023 深渊食尸鬼×1', e23.length === 1 && e23[0].type === 'enemy');
ok('50024 狂信徒之印走完整效果', e24.length === 1 && e24[0].effect === 'rt50024');
ok('50023 数值 3/2/1/1/4 反击 生成浴室', (function () { const f = E.ENEMIES.e50023; return f.fight === 3 && f.evade === 2 && f.health === 4 && f.retaliate === true && String(f.spawnAt) === 'oa_50011_rt_oa_50011_50016'; })());
ok('50022 数值 4/3/2/2/3 猎手 生成卧室', (function () { const f = E.ENEMIES.e50022; return f.fight === 4 && f.evade === 3 && f.health === 3 && f.hunter === true && String(f.spawnAt) === 'oa_50011_rt_oa_50011_50015'; })());
ok('书房有领队抽 3 张行动', !!(SC.locationAbilities.og_study && SC.locationAbilities.og_study.cost === 2));
ok('how 不再自述通用近似', !/近似|通用引擎|尚未逐条/.test(SC.how || ''));

const st = E.createInitial([], () => 0.4, { scenario: 'oa_50011', investigators: ['detective', 'scholar'] });
ok('2 人局线索按人数 6', Number(st.act.cluesNeeded || st.act.clues || 0) === 6, st.act.cluesNeeded || st.act.clues);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
