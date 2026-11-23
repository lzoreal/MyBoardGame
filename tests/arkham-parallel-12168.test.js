/* Core 2026 · 灰烬女王 12168：水库、水闸、俄洛寇斯与结局2 */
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
const S = E.SCENARIOS.oa_12168;
const L = {
  res: 'oa_12168_12174', control: 'oa_12168_12175', culvert: 'oa_12168_12182',
  t1: 'oa_12168_12183', t2: 'oa_12168_12184', t3: 'oa_12168_12185'
};
const st = E.createInitial([], () => 0.2, { scenario: 'oa_12168', investigators: ['detective'] });
const p = st.players[0];

eq('手工保真度', S.fidelity, 'manual');
eq('开局在地下水库', p.location, L.res);
eq('六处下水道地点', Object.keys(st.locations).length, 6);
ok('水闸控制台未入场', st.locations[L.control].inPlay === false);
ok('涵洞与三条隧道入场', st.locations[L.culvert].inPlay && st.locations[L.t1].inPlay && st.locations[L.t2].inPlay && st.locations[L.t3].inPlay);
eq('水库线索 2', st.locations[L.res].clues, 2);
eq('议程1阈值', st.agenda.max, 6);

const a1 = E.act(st, { type: 'actAbility' }, p.id, () => 0.2);
ok('第一幕搜查水库推进', a1.ok === true, a1.msg || '');
eq('进入第二幕', st.act.stage, 2);
ok('水闸控制台入场', st.locations[L.control].inPlay === true);
ok('水库着火', (st.attachments || []).some((a) => a.cardId === '12129' && a.targetId === L.res));
const boss = st.enemies.find((e) => e.key === 'ashOrne');
ok('俄洛寇斯在水库生成', !!boss && boss.location === L.res);
eq('俄洛寇斯生命 +5/人', boss.health, 10);
ok('庞大反击精英', boss.massive && boss.retaliate && boss.elite);
ok('涵洞可撤退', S.canResign === true && S.resignAt.indexOf(L.culvert) >= 0);

p.location = L.culvert;
const rr = E.act(st, { type: 'resign' }, p.id, () => 0.2);
ok('涵洞撤退', rr.ok === true, rr.msg || '');

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_12168', investigators: ['detective'] });
const p2 = st2.players[0];
E.act(st2, { type: 'actAbility' }, p2.id, () => 0.2);
p2.clues = 1;
st2.flags.ashOrneClues = 4;
const a2 = E.act(st2, { type: 'actAbility' }, p2.id, () => 0.2);
ok('第五个线索触发结局2', st2.phase === 'ended' && st2.resolution && st2.resolution.result === 'win');
eq('结局2文本', st2.resolution && st2.resolution.text, S.win2Text);

const st3 = E.createInitial([], () => 0.2, { scenario: 'oa_12168', investigators: ['detective'] });
st3.chaos = ['+1'];
const p3 = st3.players[0];
E.act(st3, { type: 'actAbility' }, p3.id, () => 0.2);
p3.location = L.control;
p3.stats.agility = 99;
p3.stats.agi = 99;
const ctl = E.act(st3, { type: 'locationAbility', slot: 0 }, p3.id, () => 0.2);
ok('水闸控制台触发结局3', ctl.ok === true && st3.phase === 'ended' && st3.resolution.result === 'lose');
ok('水闸后敌人清空', st3.enemies.length === 0);

const st4 = E.createInitial([], () => 0.2, { scenario: 'oa_12168', investigators: ['detective'] });
const p4 = st4.players[0];
E.act(st4, { type: 'actAbility' }, p4.id, () => 0.2);
const b4 = st4.enemies.find((e) => e.key === 'ashOrne');
b4.health = 1;
E.helpers.damageEnemy(st4, b4, 1);
ok('击败俄洛寇斯触发结局1', st4.phase === 'ended' && st4.resolution.result === 'win');
eq('结局1文本', st4.resolution.text, S.winText);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
