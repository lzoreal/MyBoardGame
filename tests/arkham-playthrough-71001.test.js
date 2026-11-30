/* 71001 仲冬晚会：单人/双人整局 → 控制宾客 → 推进第2幕 → 带宝石 → R1 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + ' = ' + extra); }
}
global.window = {};
['arkham.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-71001.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const S = E.SCENARIOS.oa_71001;

function run(n) {
  const st = E.createInitial([], () => 0.2, {
    scenario: 'oa_71001',
    investigators: n === 1 ? ['detective'] : ['detective', 'scholar']
  });
  S.hooks.choiceResolved(st, { id: 'tmgFaction', choice: 'foundation' });
  st.pendingChoice = null;
  ok(n + ' 人 阵营 foundation 生效', st.flags.tmgFaction === 'foundation', st.flags.tmgFaction);

  st.agenda.stage = 2;
  st.agenda.max = 6;
  st.agenda.cardId = '71003';
  const guests = (st.storyAssets || []).filter((a) => a.guest);
  ok(n + ' 人 有可控制宾客', guests.length >= n, guests.length);
  st.players.forEach((p, i) => {
    p.controls = guests[i];
    guests[i].controller = p.id;
    guests[i].spellbound = false;
  });
  st.players.forEach((p) => { p.clues = 3; });
  st.act.clues = 0;
  H.checkAct(st);
  ok(n + ' 人 控制全部宾客并付 3 线索推进第1幕', st.act.stage === 2 && st.act.cardId === '71006',
    st.act.stage + '/' + st.act.cardId);
  ok(n + ' 人 第2幕尚未自动结束', !st.pendingResolution && !st.pendingChoice);

  const jewel = (st.storyAssets || []).find((a) => a.key === 'tmgJewel');
  ok(n + ' 人 宝石在场且挂有主人', !!jewel && jewel.attachedTo === 'oa_71001_e_71045'
    && jewel.location === 'oa_71001_71008', jewel && jewel.location);
  jewel.controller = st.players[0].id;
  st.players.forEach((p) => { p.clues = 4; });

  S.hooks.roundEnd(st);
  ok(n + ' 人 控制宝石后回合结束弹出推进选择', !!st.pendingChoice
    && st.pendingChoice.id === 'tmgAct2Advance', st.pendingChoice && st.pendingChoice.id);
  const ch = E.act(st, { type: 'choose', choice: 'yes' }, st.pendingChoice.inv, () => 0.2);
  ok(n + ' 人 选择推进后进入 R1', ch.ok && st.phase === 'ended' && !!st.pendingResolution
    && st.pendingResolution.choices[0] === 'R1', ch.msg || (st.pendingResolution && st.pendingResolution.choices[0]));
  ok(n + ' 人 终局得分已结算', Number(st.flags.tmgScore) >= 16, st.flags.tmgScore);

  const res = E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, () => 0.2);
  ok(n + ' 人 R1 结算完成', res.ok && st.resolution && st.resolution.key === 'R1'
    && st.resolution.result === 'win', st.resolution && st.resolution.key);
  return st;
}

run(1);
run(2);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
