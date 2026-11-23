/* 07056 艾莲娜·哈珀失踪案：指控、绑架犯与嫌犯线索 */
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
const S = E.SCENARIOS.oa_07056;
const L = { start: 'oa_07056_07063', kidnap: 'oa_07056_07075', lair: 'oa_07056_07073' };
const st = E.createInitial([], () => 0.2, { scenario: 'oa_07056', investigators: ['detective'] });
const p = st.players[0];
p.actions = 10;

eq('手工保真度', S.fidelity, 'manual');
eq('起点在马什精炼厂', p.location, L.start);
eq('13 个印斯茅斯地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 13);
eq('开局 1 名绑架犯 3 名嫌犯', [st.enemies.filter((e) => e.key === 'p1MissKidnapper').length, st.enemies.filter((e) => e.key === 'p1MissSuspect').length], [1, 3]);
eq('绑架犯初始冷漠', st.enemies.find((e) => e.key === 'p1MissKidnapper').aloof, true);
eq('单人绑架犯 6 生命', st.enemies.find((e) => e.key === 'p1MissKidnapper').health, 6);

p.clues = 2;
p.actions = 10;
const bad = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('线索不足不能发起指控', bad.ok === false && st.flags.missAccused !== true, bad.msg || '');

p.clues = 3;
p.actions = 10;
const accuse = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('三条线索发起指控', accuse.ok === true && st.flags.missAccused === true && p.clues === 0, accuse.msg || '');

p.location = L.kidnap;
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('指控后轮末进入第二幕', st.act.stage, 2);
const b = st.enemies.find((e) => e.key === 'p1MissKidnapper');
eq('绑架犯失去冷漠', b.aloof, false);
eq('单人绑架犯仍为 6 生命', b.health, 6);

E.helpers.damageEnemy(st, b, 50);
ok('击败绑架犯即营救成功', st.phase === 'ended' && st.resolution.result === 'win');
eq('胜利文本', st.resolution.text, S.winText);

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_07056', investigators: ['detective'] });
const p2 = st2.players[0];
p2.location = L.lair;
const s = st2.enemies.find((e) => e.key === 'p1MissSuspect' && e.location === L.lair);
eq('嫌犯身上有线索', s.clues, 2);
E.helpers.damageEnemy(st2, s, 50);
ok('击败嫌犯控制其线索', p2.clues >= 2, p2.clues);
ok('击败嫌犯不会直接结束本章', st2.phase !== 'ended');

const st3 = E.createInitial([], () => 0.2, { scenario: 'oa_07056', investigators: ['detective'] });
st3.act.stage = 2;
st3.enemies = [];
E.helpers.runScenarioHook(st3, 'agendaAdvanced', { stage: 2, from: 1 });
ok('第二议程补入新嫌犯', !!st3.enemies.find((e) => e.key === 'p1MissSuspect'));

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);


