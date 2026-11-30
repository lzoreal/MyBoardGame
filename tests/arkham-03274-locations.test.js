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
function unlock(st) {
  ['03285', '03286', '03287', '03288', '03289', '03290', '03292', '03293', '03296', '03297', '03298', '03299']
    .forEach((id) => { if (st.locations[id]) { st.locations[id].inPlay = true; st.locations[id].removed = false; } });
  return st;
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
  unlock(st);
  st.flags.bsVarOuter = '03285';
  p.location = '03285';
  p.damage = 0;
  st.flags.bsA = 3;
  st.flags.bsC = 2;
  st.flags.lastTestMargin = 1;
  S.hooks.investigate(st, { location: st.locations['03284'], success: true, inv: p });
  ok('a 密谋放置毁灭时外城墙受 1 伤害', p.damage === 1 && st.flags.bsA === 4, p.damage + ' / ' + st.flags.bsA);

  const st3 = game();
  const q = st3.players[0];
  unlock(st3);
  st3.flags.bsVarNorth = '03287';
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
  unlock(st);
  st.flags.bsVarOuter = '03286';
  st.flags.bsVarNorth = '03288';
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
  ok('两条议程都在场时隐藏值 +2', S.shroudModifier(st, p, st.locations['03291'], 3) === 5,
    S.shroudModifier(st, p, st.locations['03291'], 3));
  st.flags.bsCReplaced = true;
  st.agendaTracks.c.cardId = '03281';
  ok('一条轨被第三幕替换后不再 +2', S.shroudModifier(st, p, st.locations['03291'], 3) === 3);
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

console.log('== 遭遇牌：洪水肆虐 / 世界融合按 a/c 各自阶段缩放 ==');
{
  const st = game();
  const p = st.players[0];
  st.flags.bsAStage = 2;
  st.flags.bsActPath = null;
  p.damage = 0;
  p.actions = 3;
  const old = H.runTestThen;
  H.runTestThen = (s, stat, diff, rng, opts, cb) => { cb(false); return { ok: true, state: s }; };
  try {
    E.helpers.runEncounterEffect('bsFlood', st, { name: '洪水肆虐' }, () => 0.2, p);
  } finally { H.runTestThen = old; }
  ok('洪水肆虐 2a：受 2 伤害并失 2 行动', p.damage === 2 && p.actions === 1, p.damage + '/' + p.actions);

  const st2 = game();
  const q = st2.players[0];
  st2.flags.bsCStage = 3;
  st2.flags.bsActPath = null;
  q.horror = 0;
  q.hand = ['01020', '01021', '01022', '01023'];
  const old2 = H.runTestThen;
  H.runTestThen = (s, stat, diff, rng, opts, cb) => { cb(false); return { ok: true, state: s }; };
  try {
    E.helpers.runEncounterEffect('bsMerge', st2, { name: '世界融合' }, () => 0.2, q);
  } finally { H.runTestThen = old2; }
  ok('世界融合 3c：受 3 恐惧并选择弃 3 张手牌',
    q.horror === 3 && st2.pendingChoice && st2.pendingChoice.id === 'bs-merge-discard',
    q.horror + '/' + (st2.pendingChoice && st2.pendingChoice.id));
  E.act(st2, { type: 'choose', choices: ['card:0', 'card:1', 'card:2'] }, q.id, () => 0.2);
  ok('世界融合弃牌后手牌剩 1', q.hand.length === 1, q.hand.length);
}

console.log('\n== 遭遇牌：场景 3a/3c 与怪物强化 ==');
{
  const st = game();
  const p = st.players[0];
  st.flags.bsAStage = 1;
  st.flags.bsActPath = '03281';
  p.damage = 0;
  p.actions = 3;
  const old = H.runTestThen;
  H.runTestThen = (s, stat, diff, rng, opts, cb) => { cb(false); return { ok: true, state: s }; };
  try {
    E.helpers.runEncounterEffect('bsFlood', st, { name: '洪水肆虐' }, () => 0.2, p);
  } finally { H.runTestThen = old; }
  ok('洪水肆虐：场景 3a 在场同按 3 点结算', p.damage === 3 && p.actions === 0, p.damage + '/' + p.actions);

  st.agendaTracks.a.stage = 3;
  ok('天空失陷：怪物战斗值 +1', S.enemyFightBonus(st, { traits: '怪物. 精英' }) === 1);
  ok('非怪物不受影响', S.enemyFightBonus(st, { traits: '类人' }) === 0);

  st.agendaTracks.a.stage = 1;
  st.agendaTracks.c.stage = 2;
  ok('悬空之物：怪物战斗值 +1', S.enemyFightBonus(st, { traits: '怪物. 精英' }) === 1);
}

console.log('\n== 潮汐骇物生成与裂缝探求者 ==');
{
  const st = game();
  const p = st.players[0];
  unlock(st);
  st.flags.bsVarChapel = '03296';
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
  st.flags.bsVarBroken = '03289';
  st.locations['03289'].inPlay = true;
  st.locations['03289'].removed = false;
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

console.log('\n== 议程快速能力与移除毁灭审计 ==');
{
  const st = E.createInitial([], () => 0.2, { scenario: 'oa_03274', investigators: ['detective', 'seeker'] });
  const p = st.players[0], q = st.players[1];
  p.clues = 1; q.clues = 1;
  const r0 = Number(p.resources) || 0, q0 = Number(q.resources) || 0;
  const h0 = p.hand.length, h1 = q.hand.length;
  const fastA = S.agendaFast(st, p, 'a');
  ok('a 快速：团队花 2 线索、a +1 毁灭', fastA.ok && p.clues === 0 && q.clues === 0 && st.flags.bsA === 1,
    (fastA.msg || '') + ' ' + st.flags.bsA);
  ok('a 快速：每位调查员抽 1 张牌', p.hand.length === h0 + 1 && q.hand.length === h1 + 1,
    p.hand.length + '/' + q.hand.length);
  ok('a 快速：资源不变', (Number(p.resources) || 0) === r0 && (Number(q.resources) || 0) === q0,
    p.resources + '/' + q.resources);
  const again = S.agendaFast(st, p, 'a');
  ok('同一轮快速能力不能重复', !again.ok, again.msg);

  p.clues = 1; q.clues = 1;
  const fastCSameRound = S.agendaFast(st, p, 'c');
  ok('同一轮 c 轨仍可各用一次（按卡分别计算）', fastCSameRound.ok && st.flags.bsC === 1,
    (fastCSameRound.msg || '') + ' ' + st.flags.bsC);

  const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_03274', investigators: ['detective', 'seeker'] });
  const r = st2.players[0], s = st2.players[1];
  r.clues = 1; s.clues = 1;
  const r1 = Number(r.resources) || 0, r2 = Number(s.resources) || 0;
  const hh1 = r.hand.length, hh2 = s.hand.length;
  const fastC = S.agendaFast(st2, r, 'c');
  ok('c 快速：c +1 毁灭并各得 2 资源', fastC.ok && st2.flags.bsC === 1
    && (Number(r.resources) || 0) === r1 + 2 && (Number(s.resources) || 0) === r2 + 2,
    (fastC.msg || '') + ' ' + r.resources + '/' + s.resources);
  ok('c 快速：手牌不变', r.hand.length === hh1 && s.hand.length === hh2, r.hand.length + '/' + s.hand.length);

  const st3 = game();
  st3.flags.bsA = 1;
  st3.agendaTracks.a.doom = 1;
  ok('03274 没有任何官方移除议程毁灭的能力', typeof S.agendaRemoveDoom !== 'function');
}

console.log('\n== 回廊 / 骑士大厅：无线索条件与难度 ==');
{
  const st = game();
  const p = st.players[0];
  const cloister = st.locations['03294'];
  p.location = '03294';
  cloister.clues = 1;
  const ab = S.locationAbilityFor(st, cloister, p);
  ok('回廊有线索时行动被禁用', typeof ab.can === 'function' && !!ab.can(), ab.can && ab.can());
  cloister.clues = 0;
  const ab2 = S.locationAbilityFor(st, cloister, p);
  let seen = null;
  const old = E.helpers.runTestThen;
  E.helpers.runTestThen = (s, stat, diff, rng, opts, cb) => { seen = { stat, diff }; cb(true); return { ok: true, state: s }; };
  ab2.use(st, p, cloister, () => 0.1);
  E.helpers.runTestThen = old;
  ok('回廊无线索：意志(3)找向导', seen && seen.stat === 'will' && seen.diff === 3 && st.flags.bsGuide === true,
    JSON.stringify(seen));

  const st2 = game();
  const q = st2.players[0];
  const hall = st2.locations['03295'];
  q.location = '03295';
  hall.clues = 1;
  const hb = S.locationAbilityFor(st2, hall, q);
  ok('骑士大厅有线索时行动被禁用', typeof hb.can === 'function' && !!hb.can(), hb.can && hb.can());
  hall.clues = 0;
  const hb2 = S.locationAbilityFor(st2, hall, q);
  let seen2 = null;
  const old2 = E.helpers.runTestThen;
  E.helpers.runTestThen = (s, stat, diff, rng, opts, cb) => { seen2 = { stat, diff }; cb(true); return { ok: true, state: s }; };
  hb2.use(st2, q, hall, () => 0.1);
  E.helpers.runTestThen = old2;
  ok('骑士大厅敏捷调查难度等于地点隐藏值 2', seen2 && seen2.stat === 'agi' && seen2.diff === 2 && st2.flags.bsKey === true,
    JSON.stringify(seen2));
}

console.log('\n== 晋升之门：移动毁灭不触发“放置” ==');
{
  const st = game();
  const p = st.players[0];
  st.flags.bsVarOuter = '03285';
  p.location = '03285';
  p.damage = 0;
  st.flags.bsA = 1;
  st.flags.bsC = 1;
  S.hooks.choiceResolved(st, { id: 'bs-shift', choice: 'a2c', inv: p.id, data: {} });
  ok('移动毁灭后 c 轨 +1、a 轨 -1', st.flags.bsA === 0 && st.flags.bsC === 2, st.flags.bsA + '/' + st.flags.bsC);
  ok('移动不是放置：外城墙不触发伤害', p.damage === 0, p.damage);
  ok('移动不立即推进议程', st.flags.bsAStage === 1 && st.flags.bsCStage === 1,
    st.flags.bsAStage + '/' + st.flags.bsCStage);
}

console.log('\n== 唱诗台：多人同地点只治疗发动者 ==');
{
  const st = E.createInitial([], () => 0.2, { scenario: 'oa_03274', investigators: ['detective', 'seeker'] });
  const p = st.players[0], q = st.players[1];
  p.location = '03292';
  q.location = '03292';
  p.damage = 2;
  q.damage = 2;
  st.flags.bsA = 0;
  const ab = S.locationAbilities['03292'];
  ok('唱诗台能力标记会触发借机攻击', ab.provokesAoO === true);
  ab.use(st, p, st.locations['03292'], () => 0.1);
  ok('唱诗台 a 议程 +1 毁灭', st.flags.bsA === 1, st.flags.bsA);
  ok('唱诗台只治疗发动者 2 伤害', p.damage === 0, p.damage);
  ok('同地点另一调查员不受治疗', q.damage === 2, q.damage);
}

console.log('\n== 03286 / 03288：替换轨不再是 current agenda ==');
{
  const st = game();
  const p = st.players[0];
  p.location = '03286';
  st.flags.bsVarOuter = '03286';
  st.flags.bsA = 1;
  st.flags.bsC = 3;
  const flow = { commitBonus: 1 };
  S.afterCommit(st, p, flow, [], null);
  ok('正常外城墙：c 多于 a 时图标翻倍', flow.commitBonus === 2, flow.commitBonus);

  st.flags.bsAReplaced = true;
  const flow2 = { commitBonus: 1 };
  S.afterCommit(st, p, flow2, [], null);
  ok('a 轨已替换后外城墙条件不成立', flow2.commitBonus === 1, flow2.commitBonus);

  const st2 = game();
  const q = st2.players[0];
  q.location = '03288';
  st2.flags.bsVarNorth = '03288';
  st2.flags.bsA = 3;
  st2.flags.bsC = 1;
  ok('正常北部塔楼：a 多于 c 难度 -1', S.testDifficultyModifier(st2, q, 'int', {}) === -1);
  st2.flags.bsCReplaced = true;
  ok('c 轨已替换后北部塔楼不再 -1', S.testDifficultyModifier(st2, q, 'int', {}) === 0);
}

console.log('\n== 地点能力借机攻击边界 ==');
{
  function engagedGame(location) {
    const st = game();
    const p = st.players[0];
    p.location = location || '03289';
    p.damage = 0;
    p.assets = [];
    p.soakAssets = [];
    st.inv = p;
    const e = E.helpers.spawnEnemy(st, 'bsAcolyte', p.location);
    e.engaged = true;
    e.engagedWith = [p.id];
    st.flags.bsVarOuter = '03286';
    return { st, p, e };
  }

  const a = engagedGame('03294');
  a.st.locations['03294'].clues = 0;
  E.act(a.st, { type: 'locationAbility', slot: 0 }, a.p.id, () => 0.1);
  ok('03294 Parley 为 bold 动作标识，不触发借机攻击', a.p.damage === 0, a.p.damage);

  const b = engagedGame('03295');
  b.st.locations['03295'].clues = 0;
  E.act(b.st, { type: 'locationAbility', slot: 0 }, b.p.id, () => 0.1);
  ok('03295 bold Investigate 不触发借机攻击', b.p.damage === 0, b.p.damage);

  const c = engagedGame('03292');
  c.p.damage = 4;
  E.act(c.st, { type: 'locationAbility', slot: 0 }, c.p.id, () => 0.1);
  ok('03292 普通 [action] 触发借机攻击后再治疗（4→5→3）', c.p.damage === 3, c.p.damage);

  const d = engagedGame('03296');
  d.st.locations['03296'].inPlay = true;
  E.act(d.st, { type: 'locationAbility', slot: 0 }, d.p.id, () => 0.1);
  ok('03296 普通 [action] 触发借机攻击', d.p.damage === 1 && !!d.st.pendingChoice
    && d.st.pendingChoice.id === 'bs-chapel-horror', d.p.damage + '/' + (d.st.pendingChoice && d.st.pendingChoice.id));

  const e = engagedGame('03298');
  e.st.locations['03298'].inPlay = true;
  e.p.hand = ['01020', '01021', '01022'];
  E.act(e.st, { type: 'locationAbility', slot: 0 }, e.p.id, () => 0.1);
  ok('03298 普通 [action] 触发借机攻击', e.p.damage === 1 && !!e.st.pendingChoice
    && e.st.pendingChoice.id === 'bs-abbey-discard', e.p.damage + '/' + (e.st.pendingChoice && e.st.pendingChoice.id));

  const f = engagedGame('03283');
  f.st.flags.bsA = 1;
  f.st.flags.bsC = 0;
  E.act(f.st, { type: 'locationAbility', slot: 0 }, f.p.id, () => 0.1);
  ok('03283 普通 [action][action] 触发借机攻击', f.p.damage === 1 && !!f.st.pendingChoice
    && f.st.pendingChoice.id === 'bs-shift', f.p.damage + '/' + (f.st.pendingChoice && f.st.pendingChoice.id));
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
