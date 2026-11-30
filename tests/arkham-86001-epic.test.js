/* 86001 外神之战：Epic Multiplayer 容器与全局阈值/全局生命 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + ' = ' + extra); }
}
function eq(name, got, want) { ok(name, JSON.stringify(got) === JSON.stringify(want), JSON.stringify(got) + ' want ' + JSON.stringify(want)); }
global.window = {};
['arkham.js','arkham-pilot-pack.js','arkham-official-cards.js','arkham-official-card-effects.js','arkham-official-scenario-cards.js','arkham-scenario-dsl.js','arkham-official-all.js','arkham-official-86001.js','arkham-official-86001-epic.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const S = E.SCENARIOS.oa_86001;
const three = ['detective', 'scholar', 'guardian'];
const mk = (ids = three) => E.createInitial([], () => 0.1, { scenario: 'oa_86001', investigators: ids });
const startEpic = () => {
  const st = mk();
  const r = E.act(st, { type: 'choose', choice: 'EPIC' }, st.players[0].id, () => 0.1);
  ok('选择 Epic Multiplayer', r.ok !== false, r.msg);
  return st;
};
function resolveAwards(st, keys) {
  let guard = 0;
  while (st.pendingChoice && st.pendingChoice.id === 'wogStoryAward' && guard < 8) {
    E.act(st, { type: 'choose', choice: keys && keys.length ? keys.shift() : 'skip' }, st.pendingChoice.inv, () => 0.2);
    guard++;
  }
}

console.log('== 入口与分组 ==');
{
  const two = mk(['detective', 'scholar']);
  eq('2 人可选 Epic', two.pendingChoice.options.map((o) => o.key), ['SOLO', 'EPIC']);
  const st = startEpic();
  eq('3 人分三组', Object.keys(st.epic.groups), ['A', 'B', 'C']);
  eq('每组 1 人', Object.keys(st.epic.groups).map((g) => st.epic.groups[g].players.length), [1, 1, 1]);
  eq('全局阈值 18', st.epic.threshold, 18);
  eq('全局外神生命', st.epic.bossHealth, { green: 24, blue: 24, red: 21 });
  ok('三组共享 epic 对象', ['A','B','C'].every((g) => st.epic.groups[g].epic === st.epic));
  eq('A 组单个调查员线索', st.locations['oa_86001_86014'].clues, st.locations['oa_86001_86014'].clues0);
}

console.log('== 全局毁灭阈值 ==');
{
  const st = startEpic();
  S.addFactionDoom(st, 'green', 18);
  eq('全局毁灭计入后清零', st.epic.doom.green, 0);
  eq('三组绿色议程同步推进', ['A','B','C'].map((g) => st.epic.groups[g].flags.wogStages.green), [1, 1, 1]);
  ok('三组都生成了修格斯', ['A','B','C'].every((g) => st.epic.groups[g].enemies.some((e) => e.key === 'oa_86001_e_86043')));
}

console.log('== 全局外神生命与共享结局 ==');
{
  const st = startEpic();
  S.forceAgendaAdvance(st, 'red');
  S.forceAgendaAdvance(st, 'red');
  S.forceAgendaAdvance(st, 'red');
  eq('三组都进入红色终局', ['A','B','C'].map((g) => st.epic.groups[g].flags.wogFinal), ['red', 'red', 'red']);
  eq('三组外神初始生命', ['A','B','C'].map((g) => {
    const b = st.epic.groups[g].enemies.find((e) => e.key === 'oa_86001_e_86047');
    return b && b.health;
  }), [21, 21, 21]);
  const a = st.epic.groups.A;
  H.damageEnemy(a, a.enemies.find((e) => e.key === 'oa_86001_e_86047'), 5);
  eq('伤害同步到全局与三组副本', [st.epic.bossHealth.red, ...['A','B','C'].map((g) => st.epic.groups[g].enemies.find((e) => e.key === 'oa_86001_e_86047').health)], [16, 16, 16, 16]);
  H.damageEnemy(a, a.enemies.find((e) => e.key === 'oa_86001_e_86047'), 16);
  ['A','B','C'].forEach((g) => resolveAwards(st.epic.groups[g], ['take', 'take']));
  eq('全局生命归零', st.epic.bossHealth.red, 0);
  eq('三组共享胜利 R2', ['A','B','C'].map((g) => st.epic.groups[g].pendingResolution && st.epic.groups[g].pendingResolution.choices), [['R2'], ['R2'], ['R2']]);
  ok('三组都结束', ['A','B','C'].every((g) => st.epic.groups[g].phase === 'ended'));
}

console.log('== 全组封印同步 ==');
{
  const st = startEpic();
  const gs = st.epic.groups;
  ['A','B','C'].forEach((g) => {
    const x = gs[g];
    const h = x.storyAssets.find((a) => a.key === 'wogHub');
    h.inPlay = true; h.clues = 6;
    x.act.stage = 2; x.act.cardId = '86012';
  });
  S.epicCheckSeal(gs.A);
  eq('A 封印后等待其他组', [st.epic.sealed.A, gs.A.act.stage, gs.A.phase], [true, 3, 'investigation']);
  S.epicCheckSeal(gs.B);
  S.epicCheckSeal(gs.C);
  eq('第二幕全部封印后不直接结束', ['A','B','C'].map((g) => gs[g].phase), ['investigation','investigation','investigation']);
  eq('第二幕背面每张议程放 2 界护', ['A','B','C'].map((g) => gs[g].flags.wogWards), [{green:2,blue:2,red:2},{green:2,blue:2,red:2},{green:2,blue:2,red:2}]);
  eq('推进到第三幕', ['A','B','C'].map((g) => gs[g].act.cardId), ['86013','86013','86013']);
  /* 第三幕：把线索放到别的组的枢纽周围，每组枢纽 6/人后共同 R1 */
  ['A','B','C'].forEach((g) => {
    const x = gs[g];
    x.storyAssets.find((a) => a.key === 'wogHub').clues = 0;
    x.players[0].clues = 6;
  });
  const targets = { A: 'B', B: 'C', C: 'A' };
  ['A','B','C'].forEach((g) => {
    const x = gs[g];
    for (let i = 0; i < 6; i++) S.epicSealPortal(x, x.players[0], 'will', targets[g]);
  });
  ['A','B','C'].forEach((g) => resolveAwards(gs[g], ['take', 'take']));
  eq('三组枢纽入口都封住后共同 R1', ['A','B','C'].map((g) => gs[g].pendingResolution && gs[g].pendingResolution.choices), [['R1'], ['R1'], ['R1']]);
}

console.log('== 全组失败共享结局 ==');
{
  const st = startEpic();
  ['A','B','C'].forEach((g) => {
    const x = st.epic.groups[g];
    H.takeDamage(x, x.players[0], 99);
  });
  ok('全组全灭', ['A','B','C'].every((g) => st.epic.groups[g].phase === 'ended'));
  eq('全组共享领先阵营结局', ['A','B','C'].map((g) => st.epic.groups[g].pendingResolution.choices), [['R7'], ['R7'], ['R7']]);
}

console.log('== 单组全灭失败 ==');
{
  const st = mk(['detective']);
  const p = st.players[0];
  H.takeDamage(st, p, 99);
  eq('单组全灭按领先阵营 R7', [st.phase, st.pendingResolution.choices], ['ended', ['R7']]);
}

console.log('\nRESULT ' + pass + ' pass / ' + fail + ' fail');
process.exit(fail ? 1 : 0);
