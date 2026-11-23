/* 13068 血钱：普莉希拉、主卧室、霍华德与撤退 */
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
const S = E.SCENARIOS.oa_13068;
const L = {
  foyer: 'oa_13068_13076', dining: 'oa_13068_13077', bedroom: 'oa_13068_13079',
  balcony: 'oa_13068_13082'
};
const st = E.createInitial([], () => 0.2, { scenario: 'oa_13068', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.actions = 10;

eq('手工保真度', S.fidelity, 'manual');
eq('开局在门厅', p.location, L.foyer);
eq('7 个地点全部入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 7);
eq('普莉希拉在餐厅', st.enemies.find((e) => e.key === 'oa_e_13068_13083').location, L.dining);
eq('第一幕目标普莉希拉', st.act.stage, 1);
ok('门厅可撤退', S.canResign === true && S.resignAt.indexOf(L.foyer) >= 0);

const pris = st.enemies.find((e) => e.key === 'oa_e_13068_13083');
E.helpers.damageEnemy(st, pris, 3);
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('普莉希拉离场推进第二幕', st.act.stage, 2);

p.location = L.bedroom;
E.helpers.runScenarioHook(st, 'enterLocation', {
  to: st.locations[L.bedroom], from: st.locations[L.dining], inv: p, wasRevealed: true
});
const boss = st.enemies.find((e) => e.key === 'oa_e_13068_13084');
ok('霍华德在主卧室现身', !!boss && boss.location === L.bedroom);
eq('单人霍华德 6 生命', boss.health, 6);
eq('进入主卧室推进第三幕', st.act.stage, 3);

boss.health = 1;
E.helpers.damageEnemy(st, boss, 1);
ok('击败霍华德胜利', st.phase === 'ended' && st.resolution.result === 'win');
eq('胜利文本', st.resolution.text, S.winText);

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_13068', investigators: ['detective', 'daisy'] });
const p2 = st2.players[0];
st2.act.stage = 2;
p2.location = L.bedroom;
E.helpers.runScenarioHook(st2, 'enterLocation', {
  to: st2.locations[L.bedroom], from: st2.locations[L.dining], inv: p2, wasRevealed: true
});
const boss2 = st2.enemies.find((e) => e.key === 'oa_e_13068_13084');
eq('双人霍华德 8 生命', boss2.health, 8);

const st3 = E.createInitial([], () => 0.2, { scenario: 'oa_13068', investigators: ['detective'] });
st3.chaos = ['+1'];
const p3 = st3.players[0];
st3.act.stage = 3;
p3.location = L.balcony;
p3.stats.intellect = 99;
p3.stats.int = 99;
p3.stats.agility = 99;
p3.stats.agi = 99;
p3.stats.combat = 99;
E.helpers.runScenarioHook(st3, 'actAdvanced', { stage: 3, from: 2 });
st3.enemies.push({ id: 'ebal', key: 'testHumanoid', name: '可疑宾客', traits: '类人. 平民', location: L.balcony, health: 1, damage: 1, horror: 1 });
p3.actions = 10;
const ab = E.act(st3, { type: 'locationAbility', slot: 0 }, p3.id, () => 0.2);
ok('阳台三段检定击败类人敌人', ab.ok === true && st3.enemies.filter((e) => e.id === 'ebal').every((e) => e.health <= 0), ab.msg || '');

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
