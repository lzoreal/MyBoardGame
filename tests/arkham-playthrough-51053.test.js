/* 51053 重返迷失时空：单人/双人整局 → 关闭裂缝 → 时间缝隙撤退 → R1 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + ' = ' + extra); }
}
global.window = {};
[
  'arkham.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-dunwich.js',
  'arkham-official-fidelity.js', 'arkham-official-return-to.js',
  'arkham-official-return-to-locations.js', 'arkham-official-return-to-locations-extra.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_51053;

function run(n) {
  const st = E.createInitial([], () => 0.2, {
    scenario: 'oa_51053',
    investigators: n === 1 ? ['detective'] : ['detective', 'scholar']
  });
  S.hooks.setup(st, {});
  st.act.clues = 2 * n;
  st.players.forEach((p) => { p.clues = 2; });
  const a1 = E.act(st, { type: 'advanceAct' }, st.inv.id, () => 0.2);
  ok(n + ' 人 第1幕推进', a1.ok && st.act.stage === 2, a1.msg || '');
  ok(n + ' 人 宇宙的边缘入场', st.locations['02321'].inPlay === true);

  st.players.forEach((p) => { p.clues = 2; p.location = '02321'; });
  const a2 = E.act(st, { type: 'advanceAct' }, st.inv.id, () => 0.2);
  ok(n + ' 人 第2幕推进到关闭裂缝', a2.ok && st.act.stage === 3 && st.act.cardId === '02318', a2.msg || '');

  st.act.clues = 3;
  st.players.forEach((p) => { p.clues = 3; p.location = '02321'; });
  const a3 = E.act(st, { type: 'advanceAct' }, st.inv.id, () => 0.2);
  ok(n + ' 人 第3幕关闭裂缝并放入时间缝隙', a3.ok && st.act.stage === 4
    && !st.locations['02321'] && st.locations['02322'].inPlay === true, a3.msg || '');
  ok(n + ' 人 第4幕是全员撤退目标', st.act.cardId === '02319');

  st.players.forEach((p) => { p.clues = 2; p.location = '02322'; });
  for (let i = 0; i < st.players.length; i++) {
    const p = st.players[i];
    const r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
    ok(n + ' 人 调查员 ' + p.name + ' 在时间缝隙花 2 线索撤退', r.ok && p.resigned === true, r.msg || '');
    if (i < st.players.length - 1) E.act(st, { type: 'endTurn' }, p.id, () => 0.2);
  }
  ok(n + ' 人 全员撤退触发 R1', !!st.pendingResolution && st.pendingResolution.choices[0] === 'R1',
    st.pendingResolution && st.pendingResolution.choices[0]);
  const res = E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, () => 0.2);
  ok(n + ' 人 R1 结算完成', res.ok && st.phase === 'ended' && st.resolution
    && st.resolution.key === 'R1' && st.resolution.result === 'win', st.resolution && st.resolution.key);
  return st;
}

run(1);
run(2);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
