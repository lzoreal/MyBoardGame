/* 51047 重返毁灭之地：单人/双人整局 → 第3幕付线索 → R1 */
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
const H = E.helpers;

function run(n) {
  const st = E.createInitial([], () => 0.2, {
    scenario: 'oa_51047',
    investigators: n === 1 ? ['detective'] : ['detective', 'scholar']
  });
  st.act.clues = 2 * n;
  st.players.forEach((p) => { p.clues = 2; });
  const a1 = E.act(st, { type: 'advanceAct' }, st.inv.id, () => 0.2);
  ok(n + ' 人 第1幕推进', a1.ok && st.act.stage === 2, a1.msg || '');
  ok(n + ' 人 上山道路入场并揭示', st.locations['02283'].inPlay === true && st.locations['02283'].revealed === true);

  st.players.forEach((p) => {
    p.clues = 2;
    H.moveInvestigator(st, p, '02283', { via: 'move' });
  });
  ok(n + ' 人 全员到达上山道路', st.players.every((p) => p.location === '02283'));
  st.players.forEach((p) => {
    p.clues = Math.max(0, (Number(p.clues) || 0) - 2);
    p.location = '02284';
  });
  ok(n + ' 人 全员付 2/人线索进入哨兵峰', st.players.every((p) => p.location === '02284'));

  const a2 = E.act(st, { type: 'advanceAct' }, st.inv.id, () => 0.2);
  ok(n + ' 人 第2幕推进到第3幕「大门打开」', a2.ok && st.act.stage === 3 && st.act.cardId === '02281', a2.msg || '');
  ok(n + ' 人 赛斯·毕晓普在第2幕入场', st.enemies.some((e) => e.name === '赛斯·毕晓普'));

  st.act.clues = 2 * n;
  st.players.forEach((p) => { p.clues = 2; p.location = '02284'; });
  const a3 = E.act(st, { type: 'advanceAct' }, st.inv.id, () => 0.2);
  ok(n + ' 人 第3幕付 2/人线索后进入 R1', a3.ok && st.pendingResolution
    && st.pendingResolution.choices[0] === 'R1', a3.msg || (st.pendingResolution && st.pendingResolution.choices[0]));
  const res = E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, () => 0.2);
  ok(n + ' 人 R1 结算完成', res.ok && st.phase === 'ended' && st.resolution
    && st.resolution.key === 'R1' && st.resolution.result === 'win', st.resolution && st.resolution.key);
  return st;
}

run(1);
run(2);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
