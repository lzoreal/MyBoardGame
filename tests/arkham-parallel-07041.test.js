/* 07041 绝望深坑：五色钥匙、混生畸物、水位与出口 */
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
const S = E.SCENARIOS.oa_07041;
const L = { start: 'oa_07041_07047', bone: 'oa_07041_07048', fish: 'oa_07041_07049', altar: 'oa_07041_07050', idol: 'oa_07041_07051', exit: 'oa_07041_07052' };

const st = E.createInitial([], () => 0.2, { scenario: 'oa_07041', investigators: ['detective'] });
const p = st.players[0];
eq('手工保真度', S.fidelity, 'manual');
eq('开局在陌生洞室', p.location, L.start);
eq('6 个洞室', Object.keys(st.locations).length, 6);
eq('出口完全淹没', st.locations[L.exit].flood, 2);
eq('紫钥匙藏在起点', st.locations[L.start].keyOn, 'purple');

p.clues = 1;
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('线索不足不推进', st.act.stage, 1);
p.clues = 3;
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('三线索推进第二幕', st.act.stage, 2);
const boss = st.enemies.find((e) => e.key === 'oa_e_07041_07053');
ok('混生畸物生成并交战', !!boss && boss.location === p.location && boss.engaged);
eq('混生畸物 3 生命', boss.health, 3);

p.location = L.fish;
p.clues = 0;
st.locations[L.fish].clues = 0;
const keyAct = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('群鱼坟场取得红钥匙', keyAct.ok === true && p.keys.indexOf('red') >= 0, keyAct.msg || '');

p.clues = 4;
p.location = L.altar;
p.keys = ['red', 'yellow', 'blue'];
const altar = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('达贡祭坛换到绿钥匙', altar.ok === true && p.keys.indexOf('green') >= 0, altar.msg || '');

p.location = L.exit;
const rr = E.act(st, { type: 'resign' }, p.id, () => 0.2);
ok('带绿钥匙从封印出口撤退', rr.ok === true && st.phase === 'ended', rr.msg || '');
eq('撤退结局', st.resolution && st.resolution.result, 'resign');

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_07041', investigators: ['detective'] });
const p2 = st2.players[0];
p2.clues = 3;
E.helpers.runScenarioHook(st2, 'roundEnd', {});
E.helpers.runScenarioHook(st2, 'agendaAdvanced', { stage: 2, from: 1 });
ok('水位上涨淹没所有洞室', Object.values(st2.locations).every((l) => l.flood >= 1));
p2.location = L.exit;
p2.flags = p2.flags || {};
p2.flags.pitAir = false;
E.helpers.runScenarioHook(st2, 'turnEnd', { inv: p2 });
ok('完全淹没且未换气受到5点伤害', p2.damage >= 5, p2.damage);

const st3 = E.createInitial([], () => 0.2, { scenario: 'oa_07041', investigators: ['detective'] });
const p3 = st3.players[0];
E.helpers.runEncounterEffect('pitFromDepths', st3, { key: 'oa_t_07041_07055' }, () => 0.2, p3);
const b3 = st3.enemies.find((e) => e.key === 'oa_e_07041_07053');
ok('来自深渊把混生畸物从深渊拉出并交战', !!b3 && b3.engaged && b3.location === p3.location);
E.helpers.runEncounterEffect('pitFromDepths', st3, { key: 'oa_t_07041_07055' }, () => 0.2, p3);
ok('来自深渊在畸物已入场时把它放回深渊', !st3.enemies.some((e) => e.key === 'oa_e_07041_07053') && st3.flags.pitBossDepth === true);
ok('放回深渊后获得涌动', S.encounterSurge(st3, p3, { key: 'oa_t_07041_07055' }) === true);
const before = p3.damage || 0;
E.helpers.runEncounterEffect('pitEyeless', st3, { key: 'oa_t_07041_07054' }, () => 0.5, p3);
const b4 = st3.enemies.find((e) => e.key === 'oa_e_07041_07053');
ok('有眼无珠失败从深渊拉出畸物并立即攻击', !!b4 && b4.engaged && (p3.damage || 0) > before);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
