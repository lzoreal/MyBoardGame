/* 10502 岩间密语（第一版）：控制站、轨道探索与矿车 */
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
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-all.js', 'arkham-official-parallel.js',
  'arkham-official-core.js', 'arkham-official-dunwich.js',
  'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
  'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
  'arkham-official-fidelity.js', 'arkham-official-variants.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));

const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_10502;
const L = {
  control: 'oa_10502_10508', exit: 'oa_10502_10509',
  turnL: 'oa_10502_10510a', turnR: 'oa_10502_10511a',
  alkali: 'oa_10502_10512'
};
const st = E.createInitial([], () => 0.2, { scenario: 'oa_10502', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.actions = 10;
p.stats.agi = 99;
p.stats.int = 99;

eq('手工保真度', S.fidelity, 'manual');
eq('开局在控制站', p.location, L.control);
eq('11 个地点全部入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 11);
eq('第一幕在控制站', st.act.stage, 1);

const meter = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('控制站仪表每场一次给线索', meter.ok === true && p.clues >= 1 && st.flags.mineControlUsed === true, meter.msg || '');
p.actions = 10;
const meter2 = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('仪表不能重复使用', meter2.ok === false, meter2.msg || '');

[L.turnL, L.turnR, L.alkali].forEach((id) => {
  p.location = id;
  E.helpers.runScenarioHook(st, 'enterLocation', { to: st.locations[id] });
});
eq('已访问 3 处轨道地点', Object.keys(st.flags.mineVisited).length, 3);
p.location = L.control;
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('全员回控制站后进入第二幕', st.act.stage, 2);
const beast = st.enemies.find((e) => e.key === 'oa_e_10502_10517');
ok('地下野兽在碱性轨道登场', !!beast && beast.location === L.alkali);
eq('单人地下野兽 7 生命', beast.health, 7);

p.location = L.control;
p.actions = 10;
p.clues  = 4;
const push = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('在控制站推动矿车一段', push.ok === true && st.flags.mineCartStep === 1, push.msg || '');

p.location = L.control;
p.actions = 10;
p.clues = 4;
let r;
for (let i = 2; i <= 4; i++) {
  p.actions = 10;
  r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
  ok('推动矿车第 ' + i + ' 段', r.ok === true && st.flags.mineCartStep === i, r.msg || '');
}
ok('矿车抵达出口即胜利', st.phase === 'ended' && st.resolution.result === 'win');
eq('胜利文本', st.resolution.text, S.winText);

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_10502', investigators: ['detective'] });
st2.chaos = ['+1'];
const p2 = st2.players[0];
p2.location = L.control;
p2.actions = 10;
for (const id of [L.turnL, L.turnR, L.alkali]) {
  p2.location = id;
  E.helpers.runScenarioHook(st2, 'enterLocation', { to: st2.locations[id] });
}
p2.location = L.control;
E.helpers.runScenarioHook(st2, 'roundEnd', {});
const beast2 = st2.enemies.find((e) => e.key === 'oa_e_10502_10517');
beast2.health = 0;
E.helpers.runScenarioHook(st2, 'enemyDefeated', { enemy: beast2 });
ok('击败地下野兽后仍未自动胜利', st2.phase !== 'ended');
eq('第二幕目标仍是推动矿车', st2.act.stage, 2);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);

