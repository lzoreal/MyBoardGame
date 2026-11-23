/* 09566 暗中交易：教派抢线索、方尖碑手稿与加拉塔码头撤离 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
function eq(name, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) { pass++; console.log('  ok   ' + name + ' = ' + a); }
  else { fail++; console.log('  FAIL ' + name + ' got=' + a + ' want=' + b); }
}
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js', 'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js', 'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));

const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_09566;
const L = { dock: 'oa_09566_09572', obelisk: 'oa_09566_09574' };
const st = E.createInitial([], () => 0.2, { scenario: 'oa_09566', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.int = 99;
p.stats.intellect = 99;
p.actions = 10;

eq('手工保真度', S.fidelity, 'manual');
eq('起点在加拉塔码头', p.location, L.dock);
eq('12 个伊斯坦布尔地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 12);
eq('开局两名教派成员', st.enemies.filter((e) => e.key === 'p1IstCultist').length, 2);
eq('第一幕需要 4 线索', st.act.clues, 4);

p.clues = 4;
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('调查员先拿 4 线索进入第二幕', st.act.stage, 2);
eq('护身符仍由调查员掌握', st.flags.istRelic, 'investigators');

p.location = L.obelisk;
p.clues = 8;
p.actions = 10;
const read = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('方尖碑花 8 线索解读手稿', read.ok === true && st.flags.istRelic === 'carried' && p.clues === 0, read.msg || '');

p.location = L.dock;
p.actions = 10;
const leave = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('带护身符回加拉塔码头即胜利', leave.ok === true && st.phase === 'ended' && st.resolution.result === 'win', leave.msg || '');

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_09566', investigators: ['detective'] });
const p2 = st2.players[0];
st2.flags.istCultClues = 3;
E.helpers.runScenarioHook(st2, 'roundEnd', {});
eq('教派先到 4 线索也进入第二幕', st2.act.stage, 2);
eq('护身符落到教派手里', st2.flags.istRelic, 'cult');
const boss = st2.enemies.find((e) => e.key === 'p1IstLeader');
ok('教派首领在方尖碑生成', !!boss && boss.location === L.obelisk);
eq('单人教派首领 8 生命', boss.health, 8);
E.helpers.damageEnemy(st2, boss, 50);
eq('击败首领后夺回护身符', st2.flags.istRelic, 'carried');
p2.location = L.dock;
p2.actions = 10;
const leave2 = E.act(st2, { type: 'locationAbility', slot: 0 }, p2.id, () => 0.2);
ok('夺回后回码头仍能胜利', leave2.ok === true && st2.phase === 'ended' && st2.resolution.result === 'win', leave2.msg || '');

const st3 = E.createInitial([], () => 0.2, { scenario: 'oa_09566', investigators: ['detective'] });
st3.act.stage = 2;
st3.enemies = [];
E.helpers.runScenarioHook(st3, 'agendaAdvanced', { stage: 2, from: 1 });
ok('第二议程在巴扎增援教派', !!st3.enemies.find((e) => e.key === 'p1IstCultist'));

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
