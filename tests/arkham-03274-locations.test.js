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

console.log('== 垮塌的台阶：进入选择 ==');
{
  const st = game();
  const p = st.players[0];
  p.actions = 3;
  S.hooks.enterLocation(st, { location: st.locations['03289'], inv: p });
  ok('进入 03289 弹出选择', !!st.pendingChoice && st.pendingChoice.id === 'bs-stairs-omen',
    st.pendingChoice && st.pendingChoice.id);
  E.act(st, { type: 'choose', choice: 'action' }, p.id, () => 0.2);
  ok('选择失去 1 个行动', p.actions === 2 && !st.pendingChoice, p.actions);

  const st2 = game();
  const q = st2.players[0];
  st2.encounter = st2.encounter || { deck: [], discard: [] };
  st2.encounter.discard = [{ id: '03302', name: '洪水肆虐', traits: '征兆' }];
  S.hooks.enterLocation(st2, { location: st2.locations['03289'], inv: q });
  E.act(st2, { type: 'choose', choice: 'omen' }, q.id, () => 0.2);
  ok('选择抽征兆诡计并从弃牌堆移除',
    st2.encounter.discard.length === 0 && st2.encounterCurrent && st2.encounterCurrent.id === '03302',
    st2.encounterCurrent && st2.encounterCurrent.id);
}

console.log('== 垮塌的台阶：弃支援或抽异教徒 ==');
{
  const st = game();
  const p = st.players[0];
  p.assetInstances = [{ id: '01020', name: '大砍刀' }];
  p.discard = [];
  S.hooks.enterLocation(st, { location: st.locations['03290'], inv: p });
  ok('进入 03290 列出可弃支援', !!st.pendingChoice && st.pendingChoice.id === 'bs-stairs-cultist'
    && st.pendingChoice.options.some((o) => o.key === 'asset:0'), st.pendingChoice && st.pendingChoice.id);
  E.act(st, { type: 'choose', choice: 'asset:0' }, p.id, () => 0.2);
  ok('弃掉支援进入弃牌堆', p.assetInstances.length === 0 && p.discard.indexOf('01020') >= 0,
    p.discard.join(','));

  const st2 = game();
  const q = st2.players[0];
  q.assetInstances = [];
  st2.encounter = st2.encounter || { deck: [], discard: [] };
  st2.encounter.discard = [{ id: '03301', key: 'bsSeeker', name: '裂缝探求者', type: 'enemy', traits: '怪物. 异教徒' }];
  S.hooks.enterLocation(st2, { location: st2.locations['03290'], inv: q });
  ok('无支援时仍可抽异教徒', st2.pendingChoice.options.length === 1
    && st2.pendingChoice.options[0].key === 'cultist');
  E.act(st2, { type: 'choose', choice: 'cultist' }, q.id, () => 0.2);
  ok('异教徒敌人从弃牌堆生成', st2.encounter.discard.length === 0
    && st2.enemies.some((e) => e.name === '裂缝探求者'), st2.enemies.map((e) => e.name).join(','));
}

console.log('== 遭遇牌：洪水肆虐 / 世界融合按密谋阶段缩放 ==');
{
  const st = game();
  const p = st.players[0];
  st.agenda.stage = 2;
  p.damage = 0;
  p.actions = 3;
  const old = H.runTestThen;
  H.runTestThen = (s, stat, diff, rng, opts, cb) => cb(false);
  try {
    E.runOps(st, p, S.encounters[0].ops, { location: st.locations[p.location], rng: () => 0.2 });
  } finally { H.runTestThen = old; }
  ok('洪水肆虐 2a：受 2 伤害并失 2 行动', p.damage === 2 && p.actions === 1, p.damage + '/' + p.actions);

  const st2 = game();
  const q = st2.players[0];
  st2.agenda.stage = 3;
  q.horror = 0;
  q.hand = ['01020', '01021', '01022', '01023'];
  const old2 = H.runTestThen;
  H.runTestThen = (s, stat, diff, rng, opts, cb) => cb(false);
  try {
    E.runOps(st2, q, S.encounters[1].ops, { location: st2.locations[q.location], rng: () => 0.2 });
  } finally { H.runTestThen = old2; }
  ok('世界融合 3c：受 3 恐惧并弃 3 张手牌', q.horror === 3 && q.hand.length === 1,
    q.horror + '/' + q.hand.length);
}

console.log('\n== 遭遇牌：场景 3a/3c 与怪物强化 ==');
{
  const st = game();
  const p = st.players[0];
  st.agenda.stage = 1;
  st.act.stage = 3;
  p.damage = 0;
  p.actions = 3;
  const old = H.runTestThen;
  H.runTestThen = (s, stat, diff, rng, opts, cb) => cb(false);
  try {
    E.runOps(st, p, S.encounters[0].ops, { location: st.locations[p.location], rng: () => 0.2 });
  } finally { H.runTestThen = old; }
  ok('洪水肆虐：场景 3a 在场同按 3 点结算', p.damage === 3 && p.actions === 0, p.damage + '/' + p.actions);

  st.flags.bsA = 6;
  ok('天空失陷：怪物战斗值 +1', S.enemyFightBonus(st, { traits: '怪物. 精英' }) === 1);
  ok('非怪物不受影响', S.enemyFightBonus(st, { traits: '类人' }) === 0);
}

console.log('\n== 潮汐骇物生成与裂缝探求者 ==');
{
  const st = game();
  const p = st.players[0];
  st.locations['03296'].inPlay = true;
  const guarded = S.encounterSpawnGuard(st, { key: 'bsTide', name: '潮汐骇物' }, p);
  ok('潮汐骇物生成前弹出地点选择', guarded && st.pendingChoice && st.pendingChoice.id === 'bs-tide-spawn',
    st.pendingChoice && st.pendingChoice.id);
  E.act(st, { type: 'choose', choice: '03296' }, p.id, () => 0.2);
  const tide = (st.enemies || []).find((e) => e.key === 'bsTide');
  ok('潮汐骇物在圣奥伯特礼拜堂生成', tide && tide.location === '03296', tide && tide.location);

  const st2 = game();
  const q = st2.players[0];
  q.damage = 0; q.horror = 0;
  S.hooks.enemyAttacked(st2, { enemy: { id: 'rift1', key: 'bsSeeker', name: '裂缝探求者' }, target: q });
  ok('裂缝探求者攻击后弹出选择', st2.pendingChoice && st2.pendingChoice.id === 'bs-rift', st2.pendingChoice && st2.pendingChoice.id);
  E.act(st2, { type: 'choose', choice: 'extra' }, q.id, () => 0.2);
  ok('选择额外伤害与恐惧', q.damage === 1 && q.horror === 1, q.damage + '/' + q.horror);

  const st3 = game();
  const r = st3.players[0];
  const rift = { id: 'rift2', key: 'bsSeeker', name: '裂缝探求者' };
  st3.enemies = [rift];
  const res = S.parleyFor(st3, r, rift);
  ok('谈判成功：两条密谋各 +1 毁灭', res && res.ok && st3.flags.bsA === 1 && st3.flags.bsC === 1,
    st3.flags.bsA + '/' + st3.flags.bsC);
  ok('谈判代价：受 2 恐惧并弃掉敌人', r.horror === 2 && !(st3.enemies || []).some((e) => e.id === 'rift2'),
    r.horror + '/' + (st3.enemies || []).length);
}

console.log('\n== 修道院教堂：从垮塌的台阶进入需团队 3 线索 ==');
{
  const st = E.createInitial([], () => 0.2, { scenario: 'oa_03274', investigators: ['detective', 'seeker'] });
  const p = st.players[0], q = st.players[1];
  p.location = '03289'; q.location = '03289';
  p.clues = 2; q.clues = 1;
  st.locations['03291'].inPlay = true;
  st.locations['03291'].revealed = true;
  const before = st.pendingChoice;
  const r = E.act(st, { type: 'move', to: '03291' }, p.id, () => 0.2);
  ok('团队共花 3 线索而非每人 3 线索', r && r.ok !== false && p.clues === 0 && q.clues === 0,
    p.clues + '/' + q.clues);
  ok('进入教堂后仍在原选择状态之外', !st.pendingChoice || st.pendingChoice === before);
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
