/* 07231 雾中之光：灯塔、钥匙、地下室与奥赛罗思·马什 */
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
const S = E.SCENARIOS.oa_07231;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_07231', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.will = 99; p.stats.agi = 99; p.actions = 20; p.clues = 8;
function findSlot(label) {
  return S.locationAbilitiesFor(st, st.locations[p.location], p).findIndex((a) => a.label.indexOf(label) >= 0);
}
function use(label) {
  const slot = findSlot(label);
  if (slot < 0) return { ok: false, msg: '未找到能力 ' + label };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
eq('手工保真度', S.fidelity, 'manual');
eq('起点在门房', p.location, 'oa_07231_07239');
eq('14 个地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 14);

p.location = 'oa_07231_07241';
const white = use('取下白钥匙');
ok('取得白钥匙', white.ok === true && p.p4FogKeys.white === true, white.msg || '');
const light = use('点亮灯塔');
ok('花 3 线索点亮灯塔并进入第二幕', light.ok === true && st.act.stage === 2, light.msg || '');

p.location = 'oa_07231_07242';
const red = use('搜寻红钥匙');
ok('取得红钥匙', red.ok === true && p.p4FogKeys.red === true, red.msg || '');
p.location = 'oa_07231_07244';
const black = use('搜寻黑钥匙');
ok('取得黑钥匙', black.ok === true && p.p4FogKeys.black === true, black.msg || '');

p.location = 'oa_07231_07247';
const basement = use('进入灯塔地下室');
ok('进入地下室并进入第三幕', basement.ok === true && st.act.stage === 3, basement.msg || '');
const boss = (st.enemies || []).filter((e) => e.boss && e.health > 0)[0];
ok('奥赛罗思·马什在拘禁室生成', !!boss && boss.location === 'oa_07231_07252b', boss && boss.name);
if (boss) E.helpers.damageEnemy(st, boss, 99);
ok('击败首领胜利', st.phase === 'ended' && st.resolution.result === 'win', st.resolution.text);
eq('胜利文本', st.resolution.text, S.winText);

const drown = E.createInitial([], () => 0.2, { scenario: 'oa_07231', investigators: ['detective'] });
const dp = drown.players[0];
drown.chaos = ['+1'];
drown.act.stage = 3;
drown.agenda.stage = 3;
dp.location = 'oa_07231_07247';
dp.movedThisTurn = false;
const hp = dp.damage, hor = dp.horror;
E.helpers.runScenarioHook(drown, 'roundEnd', {});
ok('第三幕未移动的岩洞调查员受伤', dp.damage > hp && dp.horror > hor, 'dmg=' + dp.damage + ' horror=' + dp.horror);

const keyless = E.createInitial([], () => 0.2, { scenario: 'oa_07231', investigators: ['detective'] });
keyless.act.stage = 3;
E.helpers.runScenarioHook(keyless, 'enemyDefeated', { enemy: { key: 'oa_e_07231_07253', boss: true } });
ok('没有三色钥匙时击败首领不直接胜利', keyless.phase !== 'ended');
keyless.flags.p4FogKeysTaken = { white: true, red: true, black: true };
keyless.players[0].p4FogKeys = { white: true, red: true, black: true };
E.helpers.runScenarioHook(keyless, 'enemyDefeated', { enemy: { key: 'oa_e_07231_07253', boss: true } });
ok('三色钥匙齐全后击败首领胜利', keyless.phase === 'ended' && keyless.resolution.result === 'win');
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
