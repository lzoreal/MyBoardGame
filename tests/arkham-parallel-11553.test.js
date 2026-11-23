/* 11553 养育场：圣堂朝圣、异教徒谈判与胜利区累计 */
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
const S = E.SCENARIOS.oa_11553;
const L = { start: 'oa_11553_11559', saint: 'oa_11553_11567', heretic: 'oa_11553_11565' };
const st = E.createInitial([], () => 0.2, { scenario: 'oa_11553', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.int = 99;
p.stats.intellect = 99;
p.actions = 10;

eq('手工保真度', S.fidelity, 'manual');
eq('起点在养育场入口', p.location, L.start);
eq('15 个养育场地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 15);
eq('开局胜利区已有 2 个异教徒', st.flags.pitHeresy, 2);
eq('场上生成 3 个异教徒', st.enemies.filter((e) => e.key === 'p1PitHeretic').length, 3);

p.location = L.start;
p.clues = 1;
p.actions = 10;
const poor = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('非圣堂不能完成朝圣', poor.ok === false, poor.msg || '');

p.location = L.saint;
p.clues = 2;
p.actions = 10;
const saint = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('圣堂共同花 2 线索进入第二幕', saint.ok === true && st.act.stage === 2 && p.clues === 0, saint.msg || '');

const h = st.enemies.find((e) => e.key === 'p1PitHeretic' && e.location === L.heretic);
p.location = L.heretic;
p.actions = 10;
const talk = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('谈判异教徒成功', talk.ok === true && h.location !== L.heretic, talk.msg || '');
ok('谈判后异教徒仍存活', h.health > 0);

E.helpers.damageEnemy(st, h, 50);
eq('击败异教徒计入胜利区', st.flags.pitHeresy, 3);
st.flags.pitHeresy = 4;
const h2 = st.enemies.find((e) => e.key === 'p1PitHeretic' && e.health > 0);
E.helpers.damageEnemy(st, h2, 50);
ok('第五个异教徒倒下即胜利', st.phase === 'ended' && st.resolution.result === 'win');
eq('胜利文本', st.resolution.text, S.winText);

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_11553', investigators: ['detective'] });
st2.act.stage = 2;
st2.enemies = [];
E.helpers.runScenarioHook(st2, 'agendaAdvanced', { stage: 2, from: 1 });
ok('第二议程在无普通敌人时生成寄生虫', !!st2.enemies.find((e) => e.key === 'p1PitParasite'));

const st3 = E.createInitial([], () => 0.2, { scenario: 'oa_11553', investigators: ['detective'] });
const p3 = st3.players[0];
p3.location = L.saint;
p3.clues = 2;
p3.actions = 10;
E.act(st3, { type: 'locationAbility', slot: 0 }, p3.id, () => 0.2);
const h3 = st3.enemies.find((e) => e.key === 'p1PitHeretic' && e.location === L.heretic);
E.helpers.damageEnemy(st3, h3, 50);
ok('胜利区累计从 2 开始', st3.flags.pitHeresy === 3);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
