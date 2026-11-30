/* 03274 黑星升起：a/c 双密谋轨道独立计数与领先轨同步 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + ' = ' + extra); }
}
global.window = {};
['arkham.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-carcosa.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_03274;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_03274', investigators: ['detective'] });
S.hooks.setup(st, {});
ok('开局 a 轨仪式开始 0/5', st.agendaTracks.a.cardId === '03278' && st.agendaTracks.a.doom === 0
  && st.agendaTracks.a.max === 5, JSON.stringify(st.agendaTracks.a));
ok('开局 c 轨浪潮汹涌 0/5', st.agendaTracks.c.cardId === '03275' && st.agendaTracks.c.doom === 0
  && st.agendaTracks.c.max === 5, JSON.stringify(st.agendaTracks.c));
ok('a 轨为领先轨', st.agendaTracks.a.lead === true && st.agendaTracks.c.lead === false);

st.flags.bsA = 5;
st.flags.bsC = 3;
S.hooks.roundEnd(st);
const p = st.pendingChoice;
ok('回合结束询问放哪条密谋', !!p && p.id === 'bs-doom' && p.options.length === 2);
E.act(st, { type: 'choose', choice: 'a' }, p.inv, () => 0.2);
ok('a 轨推进到天空失陷 6/8', st.agendaTracks.a.cardId === '03280' && st.agendaTracks.a.doom === 6
  && st.agendaTracks.a.max === 8 && st.agendaTracks.a.stage === 3, JSON.stringify(st.agendaTracks.a));
ok('c 轨保持浪潮汹涌 3/5', st.agendaTracks.c.cardId === '03275' && st.agendaTracks.c.doom === 3
  && st.agendaTracks.c.max === 5, JSON.stringify(st.agendaTracks.c));
ok('领先轨同步到主议程', st.agenda.cardId === '03280' && st.agenda.doom === 6 && st.agenda.max === 8,
  st.agenda.cardId + ' ' + st.agenda.doom + '/' + st.agenda.max);
ok('c 轨未领先', st.agendaTracks.c.lead === false);

st.flags.bsA = 5;
st.flags.bsC = 7;
S.hooks.roundEnd(st);
const p2 = st.pendingChoice;
E.act(st, { type: 'choose', choice: 'c' }, p2.inv, () => 0.2);
ok('c 轨反超到水漫金山 8/8', st.agendaTracks.c.cardId === '03277' && st.agendaTracks.c.doom === 8
  && st.agendaTracks.c.max === 8, JSON.stringify(st.agendaTracks.c));
ok('领先轨切到 c', st.agendaTracks.c.lead === true && st.agendaTracks.a.lead === false);
ok('c 轨走完触发 R3', !!st.pendingResolution && st.pendingResolution.choices[0] === 'R3',
  st.pendingResolution && st.pendingResolution.choices[0]);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
