/* 03159 邪秽誓约 官方 1:1 专项测试 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
function eq(name, got, want) { ok(name, got === want, got + ' / ' + want); }
global.window = {};
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-carcosa.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = window.ArkhamEngine;
const S = E.SCENARIOS.oa_03159;

function newState(opts) {
  const st = E.createInitial([], () => 0.2, Object.assign({
    scenario: 'oa_03159', investigators: ['detective']
  }, opts || {}));
  let guard = 0;
  while (st.pendingChoice && st.pendingChoice.id === 'uoStartHall' && guard++ < 10) {
    E.act(st, { type: 'choose', choice: st.pendingChoice.options[0].key }, st.pendingChoice.inv, () => 0.2);
  }
  return st;
}
function choose(st, choice) {
  E.act(st, { type: 'choose', choice }, st.pendingChoice.inv, () => 0.2);
  return st;
}
function runTest(st) { return E.helpers.runTestThen.apply(null, arguments); }
function pending(st, token) {
  st.chaos = [token || '+1'];
  st.tokenRules = S.tokenRules;
  return st;
}
function deckCount(st, cardId) { return st.encounter.deck.filter((c) => String(c.cardId) === String(cardId)).length; }

/* ---------- Setup ---------- */
let st = E.createInitial([], () => 0.2, { scenario: 'oa_03159', investigators: ['detective'] });
eq('开局先选择 Asylum Halls', st.pendingChoice && st.pendingChoice.id, 'uoStartHall');
eq('剩余两间大厅', st.flags.uoStartHalls.length, 2);
eq('东西两侧各移除 1 间', st.flags.uoHallsRemoved.length, 2);
eq('7 个 Monster set aside', st.flags.uoMonsterSetAside, 7);
eq('7 个 Possessed set aside', st.flags.uoPossessedSetAside, 7);
eq('遭遇牌库 23 张', st.encounter.deck.length, 23);
eq('Daniel 单独 set aside', st.uoDanielAside.length, 1);
eq('入场地点 8 个', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 8);
eq('4 间拘禁室开局不在场', ['03178', '03179', '03180', '03181'].every((id) => st.locations[id].inPlay === false), true);
eq('厨房/花园/地下室外第二幕前上锁', ['03172', '03176', '03177'].every((id) => st.locations[id].sealed === true), true);
eq('标准永久 token -3', st.flags.uoPermanentToken, '-3');
eq('西侧大厅 03168 为 0 线索/2 隐蔽', st.locations['03168'].clues + '/' + st.locations['03168'].shroud, '0/2');
eq('西侧大厅 03169 为 1 线索/3 隐蔽', st.locations['03169'].clues + '/' + st.locations['03169'].shroud, '1/3');
eq('东侧大厅 03170 为 0 线索/3 隐蔽', st.locations['03170'].clues + '/' + st.locations['03170'].shroud, '0/3');
eq('东侧大厅 03171 为 1 线索/2 隐蔽', st.locations['03171'].clues + '/' + st.locations['03171'].shroud, '1/2');
eq('厨房 1/2', st.locations['03172'].clues + '/' + st.locations['03172'].shroud, '1/2');
eq('食堂 2/2 胜利 1', st.locations['03173'].clues + '/' + st.locations['03173'].shroud + '/' + st.locations['03173'].victory, '2/2/1');
eq('医务室 1/3 胜利 1', st.locations['03174'].clues + '/' + st.locations['03174'].shroud + '/' + st.locations['03174'].victory, '1/3/1');
eq('庭院 1/1', st.locations['03175'].clues + '/' + st.locations['03175'].shroud, '1/1');
eq('花园 1/3', st.locations['03176'].clues + '/' + st.locations['03176'].shroud, '1/3');
eq('地下室 1/4 胜利 1', st.locations['03177'].clues + '/' + st.locations['03177'].shroud + '/' + st.locations['03177'].victory, '1/4/1');
eq('四间拘禁室各 1 线索', ['03178', '03179', '03180', '03181'].every((id) => st.locations[id].clues === 1), true);
eq('拘禁室隐蔽 2/5/3/2', ['03178', '03179', '03180', '03181'].map((id) => st.locations[id].shroud).join(','), '2,5,3,2');
eq('暴食怪 4/5/4/3/3，无胜利分', S.enemies.uoGorger.fight + '/' + S.enemies.uoGorger.health + '/' + S.enemies.uoGorger.evade + '/' + S.enemies.uoGorger.damage + '/' + S.enemies.uoGorger.horror + '/' + S.enemies.uoGorger.victory, '4/5/4/3/3/0');
eq('阴魂不散的病人 2/2/3/1/0，无猎手', S.enemies.uoHaunted.fight + '/' + S.enemies.uoHaunted.health + '/' + S.enemies.uoHaunted.evade + '/' + S.enemies.uoHaunted.damage + '/' + S.enemies.uoHaunted.horror + '/' + !!S.enemies.uoHaunted.hunter, '2/2/3/1/0/false');
eq('先知 3/4/1/1/1', S.enemies.uoSeer.fight + '/' + S.enemies.uoSeer.health + '/' + S.enemies.uoSeer.evade + '/' + S.enemies.uoSeer.damage + '/' + S.enemies.uoSeer.horror, '3/4/1/1/1');
eq('傀儡 2/2/3/1/1', S.enemies.uoPuppet.fight + '/' + S.enemies.uoPuppet.health + '/' + S.enemies.uoPuppet.evade + '/' + S.enemies.uoPuppet.damage + '/' + S.enemies.uoPuppet.horror, '2/2/3/1/1');
eq('哈利的后裔 4/4/2/1/2，无猎手', S.enemies.uoSpawn.fight + '/' + S.enemies.uoSpawn.health + '/' + S.enemies.uoSpawn.evade + '/' + S.enemies.uoSpawn.damage + '/' + S.enemies.uoSpawn.horror + '/' + !!S.enemies.uoSpawn.hunter, '4/4/2/1/2/false');
eq('毕宿五之兽 3/7/5/2/1，无猎手', S.enemies.uoBeast.fight + '/' + S.enemies.uoBeast.health + '/' + S.enemies.uoBeast.evade + '/' + S.enemies.uoBeast.damage + '/' + S.enemies.uoBeast.horror + '/' + !!S.enemies.uoBeast.hunter, '3/7/5/2/1/false');
eq('丹尼尔 3/4/3/1/1，无猎手', S.enemies.uoDaniel.fight + '/' + S.enemies.uoDaniel.health + '/' + S.enemies.uoDaniel.evade + '/' + S.enemies.uoDaniel.damage + '/' + S.enemies.uoDaniel.horror + '/' + !!S.enemies.uoDaniel.hunter, '3/4/3/1/1/false');
eq('康斯坦丝 4/6/1/0/0', S.enemies.uoConstance.fight + '/' + S.enemies.uoConstance.health + '/' + S.enemies.uoConstance.evade + '/' + S.enemies.uoConstance.damage + '/' + S.enemies.uoConstance.horror, '4/6/1/0/0');
eq('蟑螂群 0/2/3/1/0', S.enemies.uoRoach.fight + '/' + S.enemies.uoRoach.health + '/' + S.enemies.uoRoach.evade + '/' + S.enemies.uoRoach.damage + '/' + S.enemies.uoRoach.horror, '0/2/3/1/0');
eq('六组遭遇均已接入', ['03185', '03097', '03084a', '03101', '01176', '03103'].every((id) => deckCount(st, id) > 0), true);
eq('Monster 不在初始遭遇牌库', deckCount(st, '03183') + deckCount(st, '03089') + deckCount(st, '01175') + deckCount(st, '03088'), 0);
eq('Possessed 不在初始遭遇牌库', deckCount(st, '03184') + deckCount(st, '03095') + deckCount(st, '03096'), 0);
st = choose(st, st.pendingChoice.options[0].key);
ok('选择后玩家在剩余大厅', st.flags.uoStartHalls.indexOf(st.players[0].location) >= 0, st.players[0].location);

let hard = E.createInitial([], () => 0.2, { scenario: 'oa_03159', investigators: ['detective'], difficulty: 'hard', flags: { lkInterviewed: ['康斯坦丝·杜梅因'] } });
eq('Hard 永久 token -4', hard.flags.uoPermanentToken, '-4');
eq('访谈过康斯坦丝获得勇气', hard.storyAssets.some((a) => a.name === '勇气' && a.sanity === 2), true);

/* ---------- 第一幕：取钥匙 ---------- */
st = newState();
st.players[0].clues = 2;
st.players[0].actions = 3;
let r = E.act(st, { type: 'actAbility' }, st.players[0].id, () => 0.2);
eq('线索不足不能取钥匙', r.ok, false);
st.players[0].clues = 3;
st.chaos = ['auto'];
st.tokenRules = S.tokenRules;
E.act(st, { type: 'actAbility' }, st.players[0].id, () => 0.2);
eq('取钥匙弹出四选一', st.pendingChoice && st.pendingChoice.options.length, 4);
choose(st, 'combat');
eq('失败后本幕不能再选武力', st.pendingChoice.options.every((o) => o.key !== 'combat'), true);
eq('失败不推进', st.act.stage, 1);
choose(st, 'force');
eq('强行夺取推进第二幕', st.act.stage, 2);
eq('强行夺取记录', st.flags.uoKeysTakenByForce, true);
eq('未持扣环 v.II 卡面 03165', st.act.cardId, '03165');
eq('第二幕解锁上锁地点', st.locations['03172'].sealed, false);

st = newState({ flags: { tookClasp: true } });
st.players[0].clues = 3;
st.players[0].actions = 3;
st.chaos = ['auto'];
E.act(st, { type: 'actAbility' }, st.players[0].id, () => 0.2);
choose(st, 'force');
eq('持扣环 v.I 卡面 03164', st.act.cardId, '03164');

/* ---------- 第二幕：丹尼尔 ---------- */
st = newState({ flags: { tookClasp: true } });
st.act.stage = 2; st.act.cardId = '03164';
['03178', '03179', '03180', '03181'].forEach((id) => { st.locations[id].inPlay = true; });
st.players[0].location = '03177';
st.players[0].clues = 1;
st.players[0].actions = 3;
st.uoBeneathAct = [{ cardId: '03183', enemy: 'uoGorger', name: '收容所吞食者', traits: '怪物' }];
st.encounter.discard = [{ cardId: '03185', name: '约束衣', type: 'treachery' }];
r = E.act(st, { type: 'move', to: '03178' }, st.players[0].id, () => 0.2);
eq('进入丹尼尔拘禁室推进第三幕', st.act.stage, 3);
eq('持扣环丹尼尔为盟友', st.storyAssets.some((a) => a.key === 'uoDanielAlly' && a.controller === st.players[0].id), true);
eq('v.I 洗回弃牌与幕下敌人', st.uoBeneathAct.length === 0 && st.encounter.discard.length === 0, true);
eq('v.I 敌人进入遭遇牌库', st.encounter.deck.some((c) => c.cardId === '03183'), true);

st = newState();
st.act.stage = 2; st.act.cardId = '03165';
['03178', '03179', '03180', '03181'].forEach((id) => { st.locations[id].inPlay = true; });
st.players[0].location = '03177';
st.players[0].clues = 1;
st.players[0].actions = 3;
E.act(st, { type: 'move', to: '03178' }, st.players[0].id, () => 0.2);
eq('未持扣环丹尼尔为敌人', st.enemies.some((e) => e.key === 'uoDaniel' && e.location === '03178'), true);
eq('未持扣环不生成盟友', st.storyAssets.some((a) => a.key === 'uoDanielAlly'), false);

/* ---------- 第三幕/第四幕 ---------- */
st = newState();
st.act.stage = 3;
['uoTaskFire', 'uoTaskPatients', 'uoTaskDistract', 'uoTaskRelease'].forEach((k) => { st.flags[k] = true; });
E.helpers.checkAct(st);
eq('完成 4 项准备推进第四幕', st.act.stage, 4);
eq('第四幕卡面 03167', st.act.cardId, '03167');
st.players[0].location = '03176';
st.enemies = [];
eq('花园无敌人可撤退', S.resignGuard(st, st.players[0]), true);
st.enemies = [{ key: 'uoRoach', health: 1, location: '03176' }];
eq('花园有敌人不能撤退', S.resignGuard(st, st.players[0]), false);
st.enemies = [];
eq('安静逃跑为 R3', S.resignResolution(st), 'R3');
st.flags.uoKeysTakenByForce = true;
eq('强行夺钥匙为 R2', S.resignResolution(st), 'R2');

/* ---------- 议程 ---------- */
st = newState();
st.encounter.discard.push({ cardId: '03185', name: '约束衣', type: 'treachery' });
E.helpers.advanceAgenda(st);
eq('议程 1b 把 Possessed 洗入牌库', st.uoPossessedPile.length, 0);
eq('议程 1b 把遭遇弃牌堆洗入牌库', st.encounter.discard.length, 0);
eq('议程 1b 后牌库 31 张', st.encounter.deck.length, 31);
eq('议程 1b 放 1 个 Monster 到幕下', st.uoBeneathAct.length, 1);
eq('Monster set-aside 剩 6', st.uoMonsterPile.length, 6);
E.helpers.advanceAgenda(st);
eq('议程 2b 再取 1 个 Monster 洗入牌库', st.uoMonsterPile.length, 5);
eq('议程 2b 后牌库 32 张', st.encounter.deck.length, 32);
eq('康斯坦丝在花园生成', st.enemies.some((e) => e.key === 'uoConstance' && e.location === '03176'), true);
E.helpers.advanceAgenda(st);
eq('议程 3b 全员被击败', st.players[0].defeated, true);
eq('议程 3b 全员发疯', st.players[0].insane, true);
eq('进入 R1', st.pendingResolution && st.pendingResolution.choices.join(','), 'R1');
st.flags.tookClasp = true;
E.act(st, { type: 'resolve', choice: 'R1' }, st.players[0].id, () => 0.2);
eq('R1 记录国王取走祭品', st.flags.uoKingClaimed, true);
eq('R1 记录新调查员可带扣环', st.flags.uoNewInvestigatorWithClasp, true);
eq('R1 后混沌袋 2 cultist', (st.chaos || []).filter((t) => t === 'cultist').length, 2);
eq('R1 后无旧符号', (st.chaos || []).filter((t) => ['tablet', 'elder_thing'].indexOf(t) >= 0).length, 0);

/* 有调查员撤退时，议程 3b 让撤退者进入 R2/R3 */
st = newState({ investigators: ['detective', 'scholar'] });
st.players[0].resigned = true;
st.flags.uoKeysTakenByForce = false;
E.helpers.advanceAgenda(st); E.helpers.advanceAgenda(st); E.helpers.advanceAgenda(st);
eq('有撤退者时不走 R1', st.pendingResolution && st.pendingResolution.choices.join(','), 'R3');
eq('未撤退者被击败', st.players[1].defeated, true);
eq('撤退者未被击败', st.players[0].defeated, false);
E.act(st, { type: 'resolve', choice: 'R3' }, st.players[0].id, () => 0.2);
eq('R3 记录逃离', st.flags.uoR3, true);
eq('R3 加入 2 elder_thing', (st.chaos || []).filter((t) => t === 'elder_thing').length, 2);

/* R2 创伤 */
st = newState();
st.pendingResolution = { id: 't', title: 'R2', text: '', choices: ['R2'] };
E.act(st, { type: 'resolve', choice: 'R2' }, st.players[0].id, () => 0.2);
eq('R2 每人 1 肉体创伤', st.players[0].trauma.physical, 1);
eq('R2 加入 2 tablet', (st.chaos || []).filter((t) => t === 'tablet').length, 2);

/* 撤退：单选玩家立刻结算 */
st = newState();
st.act.stage = 4; st.act.cardId = '03167';
st.players[0].location = '03176'; st.players[0].actions = 3;
st.enemies = [];
r = E.act(st, { type: 'resign' }, st.players[0].id, () => 0.2);
eq('花园撤退结束游戏', st.phase, 'ended');
eq('撤退走 R3', st.resolution && st.resolution.key, 'R3');

/* ---------- 地点与被动 ---------- */
st = newState();
st.players[0].location = '03170';
st.players[0].horror = 0;
let seer = E.helpers.spawnEnemy(st, 'uoSeer', '03170');
E.act(st, { type: 'locationAbility', slot: 0 }, st.players[0].id, () => 0.2);
eq('东侧大厅受 1 恐惧自动躲避', st.players[0].horror, 1);
eq('附身敌人被横置', seer.exhausted, true);

st = newState();
st.players[0].location = '03171';
st.players[0].horror = 0; st.players[0].resources = 0;
E.act(st, { type: 'endTurn' }, st.players[0].id, () => 0.2);
eq('东侧大厅回合末 1 恐惧', st.players[0].horror, 1);
eq('东侧大厅回合末 +2 资源', st.players[0].resources, 3);

st = newState();
st.players[0].location = '03174';
st.players[0].damage = 1; st.players[0].horror = 0; st.players[0].actions = 3;
E.act(st, { type: 'locationAbility', slot: 0 }, st.players[0].id, () => 0.2);
eq('医务室弹出治愈与直接创伤选择', st.pendingChoice && st.pendingChoice.id, 'uoInfirmary');
choose(st, 'damage');
eq('治愈 1 伤害', st.players[0].damage, 0);
eq('受 1 直接恐惧', st.players[0].horror, 1);

st = newState();
st.players[0].location = '03168';
let beforeHand = st.players[0].hand.length;
let haunted = E.helpers.spawnEnemy(st, 'uoHaunted', '03168');
st.inv = st.players[0];
E.helpers.damageEnemy(st, haunted, 99, { source: 'test' });
eq('西侧大厅击败附身后抽 1', st.players[0].hand.length, beforeHand + 1);

st = newState();
st.players[0].location = '03175';
st.locations['03175'].clues = 0;
st.players[0].damage = 0; st.players[0].actions = 3;
E.act(st, { type: 'locationAbility', slot: 0 }, st.players[0].id, () => 0.2);
eq('庭院无线索煽动受 1 伤害', st.players[0].damage, 1);

/* 拘禁室每人 1 线索 */
st = newState();
st.players[0].location = '03177';
st.players[0].actions = 3;
st.locations['03178'].inPlay = true;
st.locations['03177'].revealed = true;
st.players[0].clues = 0;
r = E.act(st, { type: 'move', to: '03178' }, st.players[0].id, () => 0.2);
eq('无线索不能进入拘禁室', r.ok, false);
st.players[0].clues = 1;
r = E.act(st, { type: 'move', to: '03178' }, st.players[0].id, () => 0.2);
eq('花 1 线索进入拘禁室', r.ok && st.players[0].clues === 0, true);

st = newState();
st.players[0].location = '03175';
st.players[0].actions = 3;
st.locations['03177'].inPlay = true;
st.locations['03177'].sealed = false;
st.locations['03177'].revealed = false;
E.act(st, { type: 'move', to: '03177' }, st.players[0].id, () => 0.2);
eq('地下室揭示放出 4 间拘禁室', ['03178', '03179', '03180', '03181'].every((id) => st.locations[id].inPlay), true);

/* ---------- 卡面混乱袋 ---------- */
st = newState();
st.players[0].horror = 3;
st.players[0].location = '03169';
eq('标准 skull -1', S.tokenRules.skull(st, st.players[0]), -1);
eq('cultist -X=恐惧', S.tokenRules.cultist(st, st.players[0]), -3);
eq('tablet -X=基础隐蔽', S.tokenRules.tablet(st, st.players[0]), -3);
eq('elder_thing 0', S.tokenRules.elder_thing, 0);
st.difficulty = 'hard';
eq('Hard skull 0', S.tokenRules.skull(st, st.players[0]), 0);
eq('Hard skull 额外揭示', S.revealAnotherToken(st, 'skull', st.players[0]), true);
st.difficulty = 'standard';
st.players[0].location = '03171';
eq('西侧大厅敌人恐惧 +1', st.locations['03169'].enemyHorrorBonus, 1);

/* Hard 失败符号额外 1 恐惧 */
st = newState();
st.difficulty = 'hard';
st.players[0].horror = 2;
st.players[0].stats.will = 0;
st.chaos = ['cultist'];
st.tokenRules = S.tokenRules;
E.helpers.runTestThen(st, 'will', 2, () => 0.2, { inv: st.players[0] }, () => {});
eq('Hard cultist 失败额外 1 恐惧', st.players[0].horror, 3);

/* ---------- 遭遇效果 ---------- */
st = newState();
st.players[0].location = '03172';
st.players[0].actions = 3;
E.enterAssetInPlay(st, st.players[0], '03143', {});
eq('披风入场先降低神智上限', st.players[0].sanityPenalty, 1);
E.helpers.runEncounterEffect('uoStraitjacket', st, {}, () => 0.2, st.players[0]);
eq('约束衣进入威胁区', st.players[0].threats.some((t) => t.type === 'uoStraitjacket'), true);
eq('约束衣锁 2 手槽', st.players[0].handSlotPenalty, 2);
eq('约束衣锁身体槽', st.players[0].bodySlotPenalty, 2);
eq('约束衣把披风退回手牌', st.players[0].hand.indexOf('03143') >= 0, true);
eq('退回的披风不再占身体槽', (st.players[0].assetInstances || []).some((a) => a.id === '03143'), false);
eq('退回的披风移除神智惩罚', st.players[0].sanityPenalty, 0);
E.act(st, { type: 'resolveThreat', index: st.players[0].threats[0].id }, st.players[0].id, () => 0.2);
eq('2 行动摆脱约束衣', st.players[0].handSlotPenalty, 0);
eq('摆脱后身体槽恢复', st.players[0].bodySlotPenalty, 0);
eq('约束衣已弃掉', st.players[0].threats.length, 0);

st = newState();
st.players[0].location = '03172';
st.players[0].stats.will = 2;
st.chaos = ['-2'];
st.tokenRules = S.tokenRules;
E.helpers.runEncounterEffect('uoWalls', st, {}, () => 0.2, st.players[0]);
eq('墙在逼近失败弹出选择', st.pendingChoice && st.pendingChoice.id, 'uoWalls');
choose(st, 'horror');
eq('墙在逼近选择恐惧', st.players[0].horror, 2);

st = newState();
st.players[0].deck.push('03009b');
st.players[0].stats.will = 0;
st.chaos = ['auto'];
st.tokenRules = S.tokenRules;
E.helpers.runEncounterEffect('uoYellowSign', st, {}, () => 0.2, st.players[0]);
eq('黄衣之印失败 2 恐惧', st.players[0].horror, 2);
eq('黄衣之印抽到疯狂弱点', st.players[0].hand.some((id) => /疯狂/.test((E.CARDS[id] || {}).traits || '')), true);

st = newState();
E.helpers.runEncounterEffect('uoGiftPity', st, {}, () => 0.2, st.players[0]);
let possessed = E.helpers.spawnEnemy(st, 'uoHaunted', st.players[0].location);
st.inv = st.players[0];
E.helpers.damageEnemy(st, possessed, 1, { source: 'test' });
eq('疯狂的礼物封锁攻击附身', possessed.health, 1);
E.helpers.runEncounterEffect('uoGiftMisery', st, {}, () => 0.2, st.players[0]);
eq('疯狂的礼物封锁地点能力', S.locationActionCost(st, st.players[0], st.locations[st.players[0].location], {}), 99);
eq('疯狂的礼物进入手牌而非威胁区', st.players[0].hand.indexOf('03186') >= 0 && st.players[0].hand.indexOf('03187') >= 0, true);
let pileBefore = st.uoMonsterPile.length;
st.players[0].actions = 3;
E.act(st, { type: 'hiddenAction', cardId: '03186' }, st.players[0].id, () => 0.2);
eq('怜悯隐藏行动消耗 1 行动并弃掉', st.players[0].actions, 2);
eq('怜悯隐藏行动随机怪物置于幕牌库下', st.uoMonsterPile.length, pileBefore - 1);

st = newState();
E.helpers.runEncounterEffect('uoOoze', st, {}, () => 0.2, st.players[0]);
eq('软泥使隐蔽 +1', E.helpers.effectiveLocationShroud(st, st.players[0], st.locations['03172']), 3);
S.hooks.roundEnd(st);
eq('回合末软泥消失', E.helpers.effectiveLocationShroud(st, st.players[0], st.locations['03172']), 2);

/* ---------- 残留边界收口 ---------- */
/* elder_thing：随机怪物置于幕下 / 自动失败 二选一 */
st = newState();
st.players[0].stats.will = 9;
st.chaos = ['elder_thing'];
st.tokenRules = S.tokenRules;
let elderSuccess = null;
E.helpers.runTestThen(st, 'will', 1, () => 0.2, { inv: st.players[0] }, (success) => { elderSuccess = success; });
eq('elder_thing 弹出二选一', st.pendingChoice && st.pendingChoice.options.some((o) => o.key === 'scn:uo-elder-monster')
  && st.pendingChoice.options.some((o) => o.key === 'scn:uo-elder-fail'), true);
let elderPile = st.uoMonsterPile.length;
choose(st, 'scn:uo-elder-monster');
eq('elder_thing 选择置怪物后检定成功', elderSuccess, true);
eq('elder_thing 怪物离开 set-aside', st.uoMonsterPile.length, elderPile - 1);

st = newState();
st.players[0].stats.will = 9;
st.chaos = ['elder_thing'];
st.tokenRules = S.tokenRules;
let elderFailSuccess = null;
E.helpers.runTestThen(st, 'will', 1, () => 0.2, { inv: st.players[0] }, (success) => { elderFailSuccess = success; });
choose(st, 'scn:uo-elder-fail');
eq('elder_thing 选择自动失败', elderFailSuccess, false);

/* 丹尼尔：恐惧未分配给他时改为 1 伤害 */
st = newState();
st.players[0].location = '03168';
st.storyAssets = [{ key: 'uoDanielAlly', controller: st.players[0].id, location: '03168', health: 1, maxHealth: 1, sanity: 0, maxSanity: 3 }];
E.helpers.takeHorror(st, st.players[0], 1);
eq('丹尼尔无法吸收恐惧时改为伤害', st.storyAssets[0].health, 0);

/* 勇气：2 神智 soak */
st = newState({ flags: { lkInterviewed: ['康斯坦丝·杜梅因'] } });
st.storyAssets = st.storyAssets.filter((a) => a.key !== 'uoCourage' + String(st.players[0].id));
st.storyAssets.push({ key: 'uoCourage' + String(st.players[0].id), name: '勇气', controller: st.players[0].id, sanity: 2, maxSanity: 2 });
E.helpers.takeHorror(st, st.players[0], 3);
eq('勇气吸收 2 点恐惧', st.storyAssets.find((a) => a.name === '勇气').sanity, 0);
eq('勇气吸收后调查员只受 1 恐惧', st.players[0].horror, 1);

/* 腐蚀：逐张选择，不是按费用顺序自动弃 */
st = newState();
st.players[0].location = '03176';
st.players[0].hand = ['10013', '10020'];
st.players[0].assets = [];
E.helpers.runEncounterEffect('uoCorrosion', st, {}, () => 0.2, st.players[0]);
eq('腐蚀弹出逐张选择', st.pendingChoice && st.pendingChoice.id, 'uoCorrosion');
choose(st, 'h:0');
eq('腐蚀第一张后继续选择', st.pendingChoice && st.pendingChoice.id, 'uoCorrosion');
choose(st, 'h:0');
eq('腐蚀满足总费用后结束', st.pendingChoice, null);
eq('腐蚀按选择弃掉两张道具', st.players[0].hand.length + '/' + st.players[0].discard.length, '0/2');

/* 议程 3b：先切到第四幕 b，再进入 R2/R3 */
st = newState();
st.players[0].resigned = true;
st.flags.uoKeysTakenByForce = true;
S.hooks.agendaAdvanced(st, { stage: 3, terminal: true });
eq('议程 3b 切到第四幕', st.act.stage + '/' + st.act.cardId, '4/03167');
eq('议程 3b 进入 R2', st.pendingResolution && st.pendingResolution.choices.join(','), 'R2');

/* 03170：可自动躲避已横置的附身敌人 */
st = newState();
st.players[0].location = '03170';
const exhaustedPossessed = E.helpers.spawnEnemy(st, 'uoHaunted', '03170');
exhaustedPossessed.exhausted = true;
exhaustedPossessed.engaged = true;
exhaustedPossessed.engagedWith = [st.players[0].id];
const evadeExhausted = S.locationAbilities['03170'][0].use(st, st.players[0]);
eq('03170 可躲避已横置附身敌人', !!evadeExhausted.text && exhaustedPossessed.exhausted, true);

/* ---------- 跨章、硬/专家与丹尼尔快速行动 ---------- */
st = E.createInitial([], () => 0.2, {
  scenario: 'oa_03159', investigators: ['detective'],
  flags: { campaignChaosBag: ['cultist', '+1'] }
});
eq('跨章混沌袋优先使用战役袋', st.chaos.slice(0, 2).join(','), 'cultist,+1');
eq('03159 保留本章永久标记', st.chaos.indexOf('-3') >= 0, true);

const camp = { flags: {} };
st = newState();
st.flags.tookClasp = true;
st.flags.uoR1 = true;
S.campaignAfter(camp, st);
eq('R1 后战役标记要求重选调查员', camp.flags.uoR1NeedsNewRoster, true);
eq('R1 后战役袋保存', Array.isArray(camp.flags.campaignChaosBag), true);

const hardFlow = { token: 'skull', token2: 'elder_thing' };
eq('Hard/Expert skull 的第二个 elder 也弹二选一', S.testTokenOptions(st, hardFlow).length, 2);

st = newState();
st.inv.assets = ['book'];
const baseInt = st.inv.stats.int;
E.helpers.totalStat(st, st.inv, 'int');
eq('资产 intellect 字段计入 totalStat', E.helpers.totalStat(st, st.inv, 'int') - baseInt, 2);

/* 丹尼尔快速移交：同地点另一名调查员接管 */
st = newState({ investigators: ['detective', 'scholar'] });
st.players[0].location = '03168';
st.players[1].location = '03168';
st.storyAssets = [{ key: 'uoDanielAlly', controller: st.players[0].id, location: '03168', health: 1, maxHealth: 1, sanity: 3, maxSanity: 3 }];
const danielAbility = S.storyAbilityFor(st, st.storyAssets[0], st.players[0]);
eq('丹尼尔提供快速移交', !!danielAbility && danielAbility.cost === 0, true);
danielAbility.use();
eq('丹尼尔移交给同地点调查员', st.storyAssets[0].controller, st.players[1].id);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
