/* 03274 黑星升起：地点被动、双轨毁灭触发、教堂隐藏值与唱诗台治疗 */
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
const H = E.helpers;
const S = E.SCENARIOS.oa_03274;

function game() {
  return E.createInitial([], () => 0.2, { scenario: 'oa_03274', investigators: ['detective'] });
}

console.log('== 环山大道：成功且至多超 1 点 ==');
{
  const st = game();
  const p = st.players[0];
  st.flags.bsA = 2;
  st.flags.bsC = 2;
  st.flags.lastTestMargin = 1;
  S.hooks.investigate(st, { location: st.locations['03284'], success: true, inv: p });
  ok('毁灭相同弹出选择', !!st.pendingChoice && st.pendingChoice.id === 'bs-doom', st.pendingChoice && st.pendingChoice.id);
  E.act(st, { type: 'choose', choice: 'a' }, p.id, () => 0.2);
  ok('选择后 a 密谋 +1', st.flags.bsA === 3 && st.flags.bsC === 2, st.flags.bsA + '/' + st.flags.bsC);

  const st2 = game();
  st2.flags.bsA = 2;
  st2.flags.bsC = 1;
  st2.flags.lastTestMargin = 2;
  S.hooks.investigate(st2, { location: st2.locations['03284'], success: true, inv: st2.players[0] });
  ok('超过难度 2 点不触发', st2.flags.bsA === 2 && st2.flags.bsC === 1 && !st2.pendingChoice,
    st2.flags.bsA + '/' + st2.flags.bsC);
}

console.log('== 外城墙 / 北部塔楼：毁灭放置触发伤害与恐惧 ==');
{
  const st = game();
  const p = st.players[0];
  p.location = '03285';
  p.damage = 0;
  st.flags.bsA = 3;
  st.flags.bsC = 2;
  st.flags.lastTestMargin = 1;
  S.hooks.investigate(st, { location: st.locations['03284'], success: true, inv: p });
  ok('a 密谋放置毁灭时外城墙受 1 伤害', p.damage === 1 && st.flags.bsA === 4, p.damage + ' / ' + st.flags.bsA);

  const st3 = game();
  const q = st3.players[0];
  q.location = '03287';
  q.horror = 0;
  st3.flags.bsA = 2;
  st3.flags.bsC = 3;
  st3.flags.lastTestMargin = 1;
  S.hooks.investigate(st3, { location: st3.locations['03284'], success: true, inv: q });
  ok('c 密谋放置毁灭时北部塔楼受 1 恐惧', q.horror === 1 && st3.flags.bsC === 4, q.horror + ' / ' + st3.flags.bsC);
}

console.log('== 外城墙 / 北部塔楼：动态检定修正 ==');
{
  const st = game();
  const p = st.players[0];
  p.location = '03286';
  const flow = { commitBonus: 3 };
  st.flags.bsA = 1;
  st.flags.bsC = 2;
  S.afterCommit(st, p, flow, [], []);
  ok('c 多于 a 时投入图标翻倍', flow.commitBonus === 6, flow.commitBonus);

  p.location = '03288';
  st.flags.bsA = 2;
  st.flags.bsC = 1;
  ok('a 多于 c 时北部塔楼难度 -1', S.testDifficultyModifier(st, p, 'will', {}) === -1);
  st.flags.bsA = 1;
  ok('不满足时不减难度', S.testDifficultyModifier(st, p, 'will', {}) === 0);
}

console.log('== 修道院教堂隐藏值 ==');
{
  const st = game();
  const p = st.players[0];
  ok('双轨卡号不同时隐藏值 +2', S.shroudModifier(st, p, st.locations['03291'], 3) === 5,
    S.shroudModifier(st, p, st.locations['03291'], 3));
  st.agendaTracks.c.cardId = st.agendaTracks.a.cardId;
  ok('卡号相同时不加', S.shroudModifier(st, p, st.locations['03291'], 3) === 3);
}

console.log('== 哥特式唱诗台：放毁灭并治疗，每场一次 ==');
{
  const st = game();
  const p = st.players[0];
  p.damage = 2;
  p.horror = 2;
  st.flags.bsA = 1;
  st.flags.bsC = 1;
  const a = S.locationAbilities['03292'].use(st, p);
  ok('a 唱诗台放 1 毁灭并治愈 2 伤害', a && st.flags.bsA === 2 && p.damage === 0, st.flags.bsA + '/' + p.damage);
  ok('a 唱诗台本场只能一次', S.locationAbilities['03292'].use(st, p).ok === false);
  const c = S.locationAbilities['03293'].use(st, p);
  ok('c 唱诗台放 1 毁灭并治愈 2 恐惧', c && st.flags.bsC === 2 && p.horror === 0, st.flags.bsC + '/' + p.horror);
  ok('c 唱诗台本场只能一次', S.locationAbilities['03293'].use(st, p).ok === false);
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
