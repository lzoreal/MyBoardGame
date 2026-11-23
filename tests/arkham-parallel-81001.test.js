/* Curse of the Rougarou 81001：河口、狼人、陷阱与三种结局 */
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
const S = E.SCENARIOS.oa_81001;
const L = {
  bank: 'oa_81001_81007', lodge: 'oa_81001_81014', brodmore: 'oa_81001_81009',
  stones: 'oa_81001_81018'
};
const st = E.createInitial([], () => 0.2, { scenario: 'oa_81001', investigators: ['detective'] });
const p = st.players[0];

eq('手工保真度', S.fidelity, 'manual');
eq('开局在诅咒河岸', p.location, L.bank);
eq('12 个地点', Object.keys(st.locations).length, 12);
ok('所有地点入场', Object.values(st.locations).every((l) => l.inPlay));
eq('第一幕阈值 1 线索', st.act.clues, 1);
eq('议程1阈值', st.agenda.max, 5);
ok('布罗德莫可撤退', S.canResign === true && S.resignAt.indexOf(L.brodmore) >= 0);

p.clues = 1;
const a1 = E.act(st, { type: 'actAbility' }, p.id, () => 0.2);
ok('河口共同花1线索推进', a1.ok === true, a1.msg || '');
eq('进入第二幕', st.act.stage, 2);
ok('埃斯普利特加入', st.storyAssets.some((a) => a.key === 'wolfEsplrit'));
const boss = st.enemies.find((e) => e.key === 'wolf81028');
ok('狼人在石堆生成', !!boss && boss.location === L.stones);
eq('狼人 5 生命', boss.health, 5);
ok('冷漠反击精英', boss.aloof && boss.retaliate && boss.elite);

p.location = L.brodmore;
const rr = E.act(st, { type: 'resign' }, p.id, () => 0.2);
ok('布罗德莫撤退', rr.ok === true, rr.msg || '');

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_81001', investigators: ['detective'] });
const p2 = st2.players[0];
p2.clues = 1;
E.act(st2, { type: 'actAbility' }, p2.id, () => 0.2);
const b2 = st2.enemies.find((e) => e.key === 'wolf81028');
b2.health = 1;
E.helpers.damageEnemy(st2, b2, 1);
ok('击败狼人触发结局2', st2.phase === 'ended' && st2.resolution.result === 'win');
eq('结局2文本', st2.resolution.text, S.win2Text);

const st3 = E.createInitial([], () => 0.2, { scenario: 'oa_81001', investigators: ['detective'] });
const p3 = st3.players[0];
p3.clues = 1;
E.act(st3, { type: 'actAbility' }, p3.id, () => 0.2);
const b3 = st3.enemies.find((e) => e.key === 'wolf81028');
b3.health = 4;
b3.engaged = true;
b3.engagedWith = [p3.id];
p3.clues = 4;
st3.storyAssets.push({ key: 'wolfTrap', name: '捕熊陷阱', wolfTrap: true, controller: p3.id });
const a3 = E.act(st3, { type: 'actAbility' }, p3.id, () => 0.2);
ok('解除诅咒触发结局3', a3.ok === true && st3.phase === 'ended' && st3.resolution.result === 'win');
eq('结局3文本', st3.resolution.text, S.win3Text);

const st4 = E.createInitial([], () => 0.2, { scenario: 'oa_81001', investigators: ['detective'] });
st4.chaos = ['+1'];
const p4 = st4.players[0];
p4.clues = 1;
E.act(st4, { type: 'actAbility' }, p4.id, () => 0.2);
p4.location = L.lodge;
p4.resources = 5;
p4.stats.intellect = 99;
p4.stats.int = 99;
const trap = E.act(st4, { type: 'locationAbility', slot: 0 }, p4.id, () => 0.2);
ok('猎手居所买到捕熊陷阱', trap.ok === true && st4.storyAssets.some((a) => a.wolfTrap));
eq('捕熊陷阱花费 5 资源', p4.resources, 0);

const st5 = E.createInitial([], () => 0.2, { scenario: 'oa_81001', investigators: ['detective'] });
const p5 = st5.players[0];
p5.location = L.lodge;
p5.clues = 1;
E.act(st5, { type: 'actAbility' }, p5.id, () => 0.2);
const gator = E.helpers.spawnEnemy(st5, 'gator81022', L.bank);
eq('短吻鳄在河口 +2 攻击', S.enemyFightBonus(st5, gator), 2);
eq('短吻鳄在河口 +2 躲避', S.enemyEvadeBonus(st5, gator), 2);
gator.location = L.lodge;
eq('短吻鳄离开河口无攻击加成', S.enemyFightBonus(st5, gator), 0);
eq('短吻鳄离开河口无躲避加成', S.enemyEvadeBonus(st5, gator), 0);

const st6 = E.createInitial([], () => 0.2, { scenario: 'oa_81001', investigators: ['detective'] });
const p6 = st6.players[0];
p6.clues = 1;
E.act(st6, { type: 'actAbility' }, p6.id, () => 0.2);
p6.location = L.lodge;
st6.encounter.deck = [{ key: 'leech81023', cardId: '81023', name: '沼泽魔蛭', type: 'enemy' }];
E.helpers.drawEncounter(st6, () => 0.2, p6);
const leech = st6.enemies.find((e) => e.key === 'leech81023');
ok('魔蛭生成在任意河口地点', !!leech && String((st6.locations[leech.location] || {}).traits || '').indexOf('河口') >= 0);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);