/* 07163 魔鬼礁石：岛礁钥匙、洞穴组合与渔船撤离 */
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
const S = E.SCENARIOS.oa_07163;
const L = {
  whirl: 'oa_07163_07168', island: 'oa_07163_07169', cove: 'oa_07163_07170',
  islet: 'oa_07163_07171', marsh: 'oa_07163_07172',
  grotto: 'oa_07163_07175a', ruin: 'oa_07163_07176a', temple: 'oa_07163_07177a'
};
const st = E.createInitial([], () => 0.2, { scenario: 'oa_07163', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.actions = 10;
p.stats.intellect = 99;
p.stats.agility = 99;

eq('手工保真度', S.fidelity, 'manual');
eq('开局在急涡水域', p.location, L.whirl);
eq('14 个地点全部入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 14);
eq('第一幕目标三把钥匙', st.act.stage, 1);

p.location = L.island;
let r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('孤岛搜到红色钥匙', r.ok === true && st.flags.reefKeys.red === true, r.msg || '');
p.actions = 10;
p.location = L.cove;
r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('隐蔽海湾搜到蓝色钥匙', r.ok === true && st.flags.reefKeys.blue === true, r.msg || '');
p.actions = 10;
p.location = L.islet;
r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('浪蚀小岛搜到黄色钥匙', r.ok === true && st.flags.reefKeys.yellow === true, r.msg || '');
p.actions = 10;
p.location = L.marsh;
r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('盐沼搜到绿色钥匙', r.ok === true && st.flags.reefKeys.green === true, r.msg || '');

p.actions = 10;
p.clues = 2;
p.location = L.grotto;
r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('红蓝组合取得紫色钥匙', r.ok === true && st.flags.reefKeys.purple === true, r.msg || '');
p.actions = 10;
p.clues = 2;
p.location = L.ruin;
r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('红黄组合取得白色钥匙', r.ok === true && st.flags.reefKeys.white === true, r.msg || '');
p.actions = 10;
p.clues = 2;
p.location = L.temple;
r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('红绿组合取得黑色钥匙', r.ok === true && st.flags.reefKeys.black === true, r.msg || '');

E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('三钥匙推进第二幕', st.act.stage, 2);
p.location = L.whirl;
const ex = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('渔船撤离胜利', ex.ok === true && st.phase === 'ended' && st.resolution.result === 'win', ex.msg || '');
eq('胜利文本', st.resolution.text, S.winText);

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_07163', investigators: ['detective'] });
E.helpers.runScenarioHook(st2, 'agendaAdvanced', { stage: 2, from: 1 });
const boss = st2.enemies.find((e) => e.key === 'oa_e_07163_07165b');
ok('议程翻面生成骇物', !!boss && boss.location === L.whirl);
eq('单人骇物 9 生命', boss.health, 9);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
