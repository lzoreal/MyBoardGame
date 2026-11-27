/* 10651 第三幕三个可直接进入的变体：v.II R3、v.III R4、v.IV R5 */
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
  'arkham-official-all.js', 'arkham-official-fhv-remaining.js',
  'arkham-official-fhv-final.js', 'arkham-official-fhv-act3-variants.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;

console.log('== 三个变体注册与开局 ==');
['oa_v_10658', 'oa_v_10659', 'oa_v_10660'].forEach((id) => {
  const sc = E.SCENARIOS[id];
  ok(id + ' 已注册', !!sc);
  eq(id + ' 手工化', sc.fidelity, 'manual');
  const st = E.createInitial([], () => 0.2, { scenario: id, investigators: ['detective', 'daisy'] });
  eq(id + ' 8 个山谷地点', Object.keys(st.locations).length, 8);
  eq(id + ' 全员十字路口', st.players.map((p) => p.location), ['oa_10651_10706', 'oa_10651_10706']);
  eq(id + ' 第3幕', st.act.stage, 3);
  eq(id + ' 四名破碎密使', st.enemies.filter((e) => e.backSide && e.health === 10).length, 4);
});

console.log('== 版本二：居民与 R3 ==');
{
  const sc = E.SCENARIOS.oa_v_10658;
  const st = E.createInitial([], () => 0.2, { scenario: 'oa_v_10658', investigators: ['detective', 'daisy'] });
  eq('版本二 10 张居民牌', st.flags.fvResidents.length, 10);
  eq('版本二 夜面地点线索总数', Object.values(st.locations).reduce((n, l) => n + l.clues, 0), 7);
  eq('版本二 Act 10658', st.act.cardId, '10658');
  const resident = st.flags.fvResidents[0];
  const l = st.locations[resident.loc];
  ok('居民地点有谈判行动', sc.locationAbilitiesFor(st, l, st.players[0]).some((a) => /谈判/.test(a.label)));
  st.flags.fvResidents = [];
  st.players.forEach((p) => { p.clues = 3; });
  sc.hooks.roundEnd(st);
  eq('版本二清空居民后进入 R3', st.pendingResolution && st.pendingResolution.choices, ['R3']);
}

console.log('== 版本三：火焰与 R4 ==');
{
  const sc = E.SCENARIOS.oa_v_10659;
  const st = E.createInitial([], () => 0.2, { scenario: 'oa_v_10659', investigators: ['detective', 'daisy'] });
  eq('版本三 Act 10659', st.act.cardId, '10659');
  eq('版本三 2 名狂欢者', st.flags.fvRevelers.length, 2);
  const l = st.locations.oa_10651_10706;
  ok('版本三有放置燃料行动', sc.locationAbilitiesFor(st, l, st.players[0]).some((a) => /燃料/.test(a.label)));
  st.flags.fvFire = [1, 2, 3, 4, 5].map((n) => ({ loc: 'oa_10651_10706', n }));
  sc.hooks.roundEnd(st);
  eq('版本三五处火焰进入 R4', st.pendingResolution && st.pendingResolution.choices, ['R4']);
}

console.log('== 版本四：撤退与 R5 ==');
{
  const sc = E.SCENARIOS.oa_v_10660;
  const st = E.createInitial([], () => 0.2, { scenario: 'oa_v_10660', investigators: ['detective', 'daisy'] });
  eq('版本四 Act 10660', st.act.cardId, '10660');
  const gas = sc.locationAbilitiesFor(st, st.locations.oa_10651_10705, st.players[0]).find((a) => /汽油/.test(a.label));
  const truck = sc.locationAbilitiesFor(st, st.locations.oa_10651_10712, st.players[0]).find((a) => /卡车/.test(a.label));
  ok('版本四有汽油与卡车行动', !!gas && !!truck);
  const road = sc.locationAbilitiesFor(st, st.locations.oa_10651_10706, st.players[0]).find((a) => /撤退/.test(a.label));
  eq('版本四初始证据 1/5 不可撤退', road && road.can(st), '还需记录 4 项');
  st.flags.fvIVFlags = { gas: true, samples: true, notes: true, truck: true };
  const road2 = sc.locationAbilitiesFor(st, st.locations.oa_10651_10706, st.players[0]).find((a) => /撤退/.test(a.label));
  eq('版本四 5 项证据后可撤退', road2 && road2.can(st), '');
  st.players.forEach((p) => { p.resigned = true; });
  sc.hooks.roundEnd(st);
  eq('版本四全员撤退进入 R5', st.pendingResolution && st.pendingResolution.choices, ['R5']);
}

console.log('\n结果: ' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exitCode = 1;
