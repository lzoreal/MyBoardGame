/* 50025 重返午夜假面：50026a 议程、50026b 纳罗加斯生成/猎物/谈判封锁 */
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
const H = E.helpers;
const SC = E.SCENARIOS.oa_50025;
ok('议程 1a 为 50026a 猎人还是猎物', String(SC.agenda[0].cardId) === '50026a' && SC.agenda[0].doom === 6);
const foe = E.ENEMIES.e50026b;
ok('纳罗加斯数值 3/3/1/2、4+3 生命/人', !!foe && foe.fight === 3 && foe.evade === 3 && foe.damage === 1 && foe.horror === 2 && foe.health === 4 && foe.healthBonusPerInvestigator === 3);
ok('纳罗加斯猎手/胜利 2', foe.hunter === true && foe.victory === 2);
ok('how 不再自述通用近似', !/近似|通用引擎|尚未逐条/.test(SC.how || ''));

const st = E.createInitial([], () => 0.2, { scenario: 'oa_50025', investigators: ['detective', 'scholar'], flags: { returnTo50025Narogath: true } });
ok('随机版本标记生效', st.flags.returnTo50025Narogath === true);
st.agenda.stage = 2;
st.agenda.doom = 0;
SC.hooks.agendaAdvanced(st, { stage: 2 });
const nar = (st.enemies || []).find((e) => String(e.cardId) === '50026b');
ok('推进议程后纳罗加斯入场', !!nar, nar && nar.location);
ok('纳罗加斯生命 4+3×人数', !!nar && nar.maxHealth === 10, nar && nar.maxHealth);
ok('纳罗加斯与所在地调查员交战', !!nar && nar.engaged === true);

const inv = st.inv;
if (nar) nar.location = inv.location;
const cult = H.spawnEnemy(st, 'ogHerman', inv.location);
ok('重整的纳罗加斯封锁同地点谈判', SC.parleyBlocked(st, inv, cult) === true);
nar.exhausted = true;
ok('纳罗加斯横置时不封锁', SC.parleyBlocked(st, inv, cult) === false);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
