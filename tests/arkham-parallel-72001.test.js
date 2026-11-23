/* 72001 致命片场：拍摄道具、宇宙碎片与土星君主 */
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
const S = E.SCENARIOS.oa_72001;
const L = {
  center: 'oa_72001_72008', space: 'oa_72001_72009', central: 'oa_72001_72008b',
  fortress: 'oa_72001_72027', passage: 'oa_72001_72028'
};

const st = E.createInitial([], () => 0.2, { scenario: 'oa_72001', investigators: ['detective'] });
const p = st.players[0];
eq('手工保真度', S.fidelity, 'manual');
eq('开局在中心片场', p.location, L.center);
eq('8 个地点（含宇宙三处）', Object.keys(st.locations).length, 8);
eq('太空布景尚未入场', st.locations[L.fortress].inPlay, false);

p.clues = 2;
p.actions = 5;
const prop1 = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('取出第一件拍摄道具', prop1.ok === true && st.flags.filmProps === 1, prop1.msg || '');
const prop2 = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('取出第二件拍摄道具', prop2.ok === true && st.flags.filmProps === 2, prop2.msg || '');
ok('两件道具进入胜利区', st.storyAssets.filter((a) => a.victory).length >= 2);

E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('两件道具推进第二幕', st.act.stage, 2);
eq('第二幕移到中央空地', p.location, L.central);
ok('堡垒与提坦通道入场', st.locations[L.fortress].inPlay && st.locations[L.passage].inPlay);
ok('望远镜剧情资产存在', !!st.storyAssets.find((a) => a.filmTelescope));
eq('望远镜初始 1 碎片', st.storyAssets.find((a) => a.filmTelescope).shards, 1);
ok('安德烈加入', st.storyAssets.some((a) => a.key === 'filmAndre'));

st.locations[L.fortress].clues = 0;
p.location = L.fortress;
const shard1 = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('堡垒收集碎片', shard1.ok === true && st.storyAssets.find((a) => a.filmTelescope).shards === 2, shard1.msg || '');
st.locations[L.passage].clues = 0;
p.location = L.passage;
const shard2 = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('提坦通道收集碎片', shard2.ok === true && st.storyAssets.find((a) => a.filmTelescope).shards === 3, shard2.msg || '');

E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('三碎片推进第三幕', st.act.stage, 3);
eq('第三幕回到中心片场', p.location, L.center);
const boss = st.enemies.find((e) => e.key === 'filmSaturnKing');
ok('土星君主在中心片场生成', !!boss && boss.location === L.center);
eq('君主 6 生命', boss.health, 6);
eq('君主基础 3 攻击/2 躲避', [boss.fight, boss.evade], [3, 2]);
eq('1 个杂兵使君主 +1 攻击', S.enemyFightBonus(st, boss), 1);
ok('至少一个土星人杂兵', st.enemies.some((e) => e.key === 'filmSaturnMinion'));
for (let i = 0; i < 4; i++) st.enemies.push({ key: 'filmDummy' + i, health: 1 });
eq('君主攻击加值上限 +3', S.enemyFightBonus(st, boss), 3);
st.enemies = st.enemies.filter((e) => !/^filmDummy/.test(e.key));

boss.health = 1;
E.helpers.damageEnemy(st, boss, 1);
ok('击败君主获胜', st.phase === 'ended' && st.resolution.result === 'win');
eq('结局文本', st.resolution.text, S.winText);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
