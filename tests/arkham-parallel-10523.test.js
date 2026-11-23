/* 10523 汉洛克庄园：封印 7 个房间、庄园活化与逐间拆除 */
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
const S = E.SCENARIOS.oa_10523;
const rooms = ['oa_10523_10532', 'oa_10523_10533', 'oa_10523_10534', 'oa_10523_10535', 'oa_10523_10536', 'oa_10523_10537', 'oa_10523_10538', 'oa_10523_10539', 'oa_10523_10540', 'oa_10523_10541', 'oa_10523_10542', 'oa_10523_10543'];
const st = E.createInitial([], () => 0.2, { scenario: 'oa_10523', investigators: ['detective'] });
const p = st.players[0];

eq('手工保真度', S.fidelity, 'manual');
eq('起点在卧室', p.location, rooms[0]);
eq('12 个房间全部入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 12);

p.clues = 1;
p.actions = 10;
const seal1 = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('花 1 线索封印卧室', seal1.ok === true && st.flags.manorSeals[rooms[0]] === true && p.clues === 0, seal1.msg || '');
eq('封印计数 1', Object.keys(st.flags.manorSeals).length, 1);

p.clues = 0;
p.actions = 10;
const again = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('同一房间不能重复封印', again.ok === false, again.msg || '');

for (let i = 1; i < 7; i++) {
  p.location = rooms[i];
  p.clues = 1;
  p.actions = 10;
  const r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
  ok('封印第 ' + (i + 1) + ' 个房间', r.ok === true && st.flags.manorSeals[rooms[i]] === true, r.msg || '');
}
eq('七个房间已封印', Object.keys(st.flags.manorSeals).length, 7);
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('七封印后进入第二幕', st.act.stage, 2);
ok('庄园活化生成墙外奇物', !!st.enemies.find((e) => e.key === 'p1ManorWall'));

let guard = 0;
while (st.phase !== 'ended' && guard++ < 20) {
  const remaining = Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false);
  if (!remaining.length) break;
  p.location = remaining[0];
  p.actions = 10;
  const r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
  ok('拆除 ' + remaining[0], r.ok === true, r.msg || '');
}
ok('所有房间拆除后胜利', st.phase === 'ended' && st.resolution.result === 'win');
eq('胜利文本', st.resolution.text, S.winText);
eq('没有房间仍在场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).length, 0);

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_10523', investigators: ['detective'] });
st2.act.stage = 2;
const p2 = st2.players[0];
p2.location = rooms[0];
p2.actions = 10;
const early = E.act(st2, { type: 'locationAbility', slot: 0 }, p2.id, () => 0.2);
ok('第二幕可以直接拆除未封印房间', early.ok === true && st2.locations[rooms[0]].inPlay === false, early.msg || '');

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
