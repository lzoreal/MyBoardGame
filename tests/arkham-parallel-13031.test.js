/* 13031 新视野：储藏室、实验室答案与兹布拉莫阿特 */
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
const S = E.SCENARIOS.oa_13031;
const L = {
  day1: 'oa_13031_13039', storage: 'oa_13031_13043',
  lab1: 'oa_13031_13052', secret2: 'oa_13031_13057'
};
const st = E.createInitial([], () => 0.2, { scenario: 'oa_13031', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.actions = 10;

eq('手工保真度', S.fidelity, 'manual');
eq('开局在工厂车间', p.location, L.day1);
eq('19 个地点全部入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 19);
eq('第一幕前往新视野', st.act.stage, 1);

p.location = L.storage;
p.clues = 2;
const open = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('储藏室花 2 线索推进第二幕', open.ok === true && st.act.stage === 2, open.msg || '');

p.location = L.lab1;
p.actions = 10;
p.stats.int = 99;
let r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('实验室找出第 1 条答案', r.ok === true && st.flags.nviewAnswers === 1, r.msg || '');
p.actions = 10;
r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('实验室找出第 2 条答案', r.ok === true && st.flags.nviewAnswers === 2, r.msg || '');

E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('两条答案推进第三幕', st.act.stage, 3);
const boss = st.enemies.find((e) => e.key === 'oa_e_13031_13060');
ok('兹布拉莫阿特在密室生成', !!boss && boss.location === L.secret2);
eq('单人兹布拉莫阿特 11 生命', boss.health, 11);
ok('哈维尔同时入场', st.enemies.some((e) => e.key === 'oa_e_13031_13061'));

boss.health = 1;
E.helpers.damageEnemy(st, boss, 1);
ok('击败兹布拉莫阿特胜利', st.phase === 'ended' && st.resolution.result === 'win');
eq('胜利文本', st.resolution.text, S.winText);

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_13031', investigators: ['detective'] });
st2.act.stage = 3;
E.helpers.runScenarioHook(st2, 'actAdvanced', { stage: 3, from: 2 });
const boss2 = st2.enemies.find((e) => e.key === 'oa_e_13031_13060');
eq('进入第三幕生成 11 生命首领', boss2.health, 11);
const hp = boss2.health;
E.helpers.runScenarioHook(st2, 'enemyAttacked', { enemy: boss2, target: st2.players[0] });
ok('首领攻击后治疗但不超过上限', boss2.health >= hp && boss2.health <= boss2.maxHealth);

const st3 = E.createInitial([], () => 0.2, { scenario: 'oa_13031', investigators: ['detective'] });
st3.players[0].location = L.day1;
st3.act.stage = 3;
const leave = E.act(st3, { type: 'locationAbility', slot: 0 }, st3.players[0].id, () => 0.2);
ok('全员从工厂车间撤退胜利', leave.ok === true && st3.phase === 'ended' && st3.resolution.text === S.win2Text);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
