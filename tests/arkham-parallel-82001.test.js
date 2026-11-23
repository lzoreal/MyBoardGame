/* 82001 恐怖狂欢节：面具、无辜者、运河撤退与贡多拉 */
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
const S = E.SCENARIOS.oa_82001;
const L = {
  gondola: 'oa_82001_82006b', basilica: 'oa_82001_82008', canal: 'oa_82001_82009',
  street: 'oa_82001_82010', bridge: 'oa_82001_82011', garden: 'oa_82001_82012'
};
const st = E.createInitial([], () => 0.2, { scenario: 'oa_82001', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.clues = 20;
p.actions = 10;
p.stats.agility = 99;

eq('手工保真度', S.fidelity, 'manual');
eq('开局在圣马可大教堂', p.location, L.basilica);
eq('10 个地点', Object.keys(st.locations).length, 10);
eq('贡多拉初始未入场', st.locations[L.gondola].inPlay, false);
eq('顺时针连接', st.locations[L.basilica].links, [L.canal]);
ok('第一幕救三名无辜者', st.act.stage === 1 && st.flags.carnInnocents === 0);

for (const id of [L.basilica, L.canal, L.street, L.bridge, L.garden]) {
  p.actions = 10;
  p.location = id;
  const r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
  ok('揭开面具 ' + id.slice(-5), r.ok === true, r.msg || '');
}
eq('救出三名无辜者', st.flags.carnInnocents, 3);
ok('至少一名面具仆从入场', st.enemies.some((e) => e.key.startsWith('oa_e_82001_82')));

E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('三名无辜者推进第二幕', st.act.stage, 2);
const boss = st.enemies.find((e) => e.key === 'oa_e_82001_82027');
ok('奈达斯奎在运河畔登场', !!boss && boss.location === L.canal);
eq('奈达斯奎 8 生命', boss.health, 8);

p.location = L.canal;
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('全员在运河畔推进第三幕', st.act.stage, 3);
eq('上贡多拉', p.location, L.gondola);
eq('贡多拉资源清零', st.locations[L.gondola].resources, 0);

let rowed = 0;
for (let i = 0; i < 4; i++) {
  p.actions = 10;
  const r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
  ok('划船第 ' + (i + 1) + ' 次', r.ok === true, r.msg || '');
  if (r.ok) rowed++;
}
eq('贡多拉 4 资源', st.locations[L.gondola].resources, 4);
ok('划满后撤离胜利', rowed === 4 && st.phase === 'ended' && st.resolution.result === 'win');
eq('胜利文本', st.resolution.text, S.winText);

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_82001', investigators: ['detective'] });
const p2 = st2.players[0];
p2.clues = 2;
p2.actions = 10;
p2.location = L.canal;
const v = E.act(st2, { type: 'locationAbility', slot: 0 }, p2.id, () => 0.2);
ok('第一张面具是无辜者', v.ok === true && st2.flags.carnInnocents === 1, v.msg || '');

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
