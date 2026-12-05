/* 88001《时运与愚行 / Fortune and Folly》：官方 1:1 审计专项 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra != null ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra != null ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js',
 'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js'].forEach((f) => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const SC = () => E.SCENARIOS.oa_88001;
const rng = () => 0.2;
function game(n) {
  return E.createInitial([], rng, { scenario: 'oa_88001', investigators: n === 2 ? ['detective', 'scholar'] : undefined });
}

console.log('88001 时运与愚行');
let st = game();
eq('幕 3', st.actTotal || SC().act.length, 3);
eq('议程 4', SC().agenda.length, 4);
eq('议程毁灭 8/5/3/12', SC().agenda.map((a) => a.doom).join('/'), '8/5/3/12');
eq('幕卡 88006/88007/88008', SC().act.map((a) => a.cardId).join('/'), '88006/88007/88008');
eq('起始地点赌场大厅（忙碌之夜面）', SC().start, 'oa_88001_88009b');
eq('地点 17', Object.keys(st.locations).length, 17);
eq('公私两区都标记', st.locations['oa_88001_88010'].traits + ' / ' + st.locations['oa_88001_88016'].traits,
  '公共场所. 赌场. 游戏 / 管制区. 赌场');
eq('胜利点：交谊厅 / 监控室 / 老板办公室 / 遗物室',
  ['oa_88001_88015b', 'oa_88001_88017', 'oa_88001_88019', 'oa_88001_88022'].map((id) => Number(st.locations[id].victory) || 0).join(','),
  '1,1,1,1');

/* 遭遇池：16 诡计 + 9 敌人。 */
eq('遭遇牌库 25 张', st.encounter.deck.length, 25);
const treach = SC().encounters.filter((c) => /^p6f/.test(String(c.effect || '')));
eq('诡计 16 张', treach.length, 16);
eq('诡计效果名', treach.map((c) => c.effect).every((e) => /^p6f/.test(e)), true);
eq('88039c 已补入', SC().encounters.some((c) => c.id === '88039c'), true);
eq('88040/88041/88042 全版本', ['88040a', '88040b', '88040c', '88041a', '88041b', '88041c', '88042a', '88042b', '88042c']
  .every((id) => SC().encounters.some((c) => c.id === id)), true);

/* 敌人官方数值与关键词。 */
const e35 = E.ENEMIES['oa_e_88001_88035a'];
eq('赌场警卫 3/2/3，2 伤 0 恐', [e35.fight, e35.evade, e35.health, e35.damage, e35.horror].join('/'), '3/2/3/2/0');
ok('赌场警卫 冷漠+巡逻', e35.aloof === true && e35.patrol === true);
eq('警卫逆时针从守卫室巡逻到会计室', e35.patrolTarget(st, { location: 'oa_88001_88018', patrolDir: -1 }).join(','), 'oa_88001_88020');
const e36 = E.ENEMIES['oa_e_88001_88036a'];
eq('庄家发牌员 2/2/1，0 伤 1 恐', [e36.fight, e36.evade, e36.health, e36.damage, e36.horror].join('/'), '2/2/1/0/1');
ok('发牌员 ready 时地点能力 +1 行动', e36.extraActionOnReady === true);
const e37 = E.ENEMIES['oa_e_88001_88037c'];
eq('巡逻保全 3/3/2，1 伤 0 恐', [e37.fight, e37.evade, e37.health, e37.damage, e37.horror].join('/'), '3/3/2/1/0');
eq('保全 c 逆时针从守卫室巡逻到会计室', e37.patrolTarget(st, { location: 'oa_88001_88018', patrolDir: -1 }).join(','), 'oa_88001_88020');
const e34b = E.ENEMIES['oa_e_88001_88034b'];
eq('失控阿巴兰 4/3/4 每调查员，2/2，胜 1', [e34b.fight, e34b.evade, e34b.health, e34b.damage, e34b.horror, e34b.victory].join('/'), '4/3/4/2/2/1');
eq('阿巴兰每调查员生命', e34b.healthPerInvestigator, true);

/* 警戒等级。 */
st = game();
const p0 = st.players[0];
eq('从零设置初始警戒 1', p0.alarmLevel, 1);
H.raiseAlarm(st, p0, 2);
eq('提升 2', p0.alarmLevel, 3);
H.reduceAlarm(st, p0, 1);
eq('降低 1', p0.alarmLevel, 2);
H.reduceAlarm(st, p0, 5);
eq('不会低于 1（官方 1–10）', p0.alarmLevel, 1);
H.raiseAlarm(st, p0, 5);
eq('highestAlarm', H.highestAlarm(st), 6);
eq('alarmHalf 向上取整', H.alarmHalf(st, p0), 3);
H.raiseAlarm(st, p0, 10);
eq('不会高于 10（官方 1–10）', p0.alarmLevel, 10);
const e35aloof = E.ENEMIES['oa_e_88001_88035a'];
const aloofEnemy = H.spawnEnemy(st, 'oa_e_88001_88035a', p0.location);
aloofEnemy.location = p0.location;
p0.alarmLevel = 5;
H.raiseAlarm(st, p0, 1);
eq('警戒 6 时同地赌场敌人失去冷漠', aloofEnemy.aloof, false);
H.reduceAlarm(st, p0, 2);
SC().hooks.enemyPhaseStart(st);
eq('警戒降回 4 恢复冷漠', aloofEnemy.aloof, true);

/* 议程强制：敌人阶段开始，与 ready 赌场敌人同地点 +1；击败 +1。 */
st = game();
st.locations['oa_88001_88017'].inPlay = true;
st.players[0].location = 'oa_88001_88017';
const guard = H.spawnEnemy(st, 'oa_e_88001_88035a', 'oa_88001_88017');
guard.exhausted = false;
SC().hooks.enemyPhaseStart(st);
eq('敌人阶段开始 +1', st.players[0].alarmLevel, 2);
st.players[0].alarmLevel = 1;
SC().hooks.enemyDefeated(st, { enemy: guard, inv: st.players[0].id });
eq('击败赌场敌人 +1', st.players[0].alarmLevel, 2);

/* 议程 1 背面：团队资源 ≥10/人 → R1。 */
st = game(2);
st.players.forEach((p) => { p.resources = 12; });
SC().hooks.agendaAdvanced(st, { stage: 1 });
eq('满载而归 → 胜利', st.phase, 'ended');
eq('记录 cleaned out the house', st.flags.p6CleanedHouse, true);

/* 幕 1 背面：被击败者警戒 +2。 */
st = game();
st.players[0].defeated = true;
SC().hooks.actAdvanced(st, { stage: 1 });
eq('被击败者 +2 警戒', st.players[0].alarmLevel, 3);

/* 地点能力：扑克扣 2 资源；金库门任务不足 4 不可开。 */
st = game();
st.players[0].resources = 10;
let poker = SC().locationAbilitiesFor(st, st.locations['oa_88001_88010'], st.players[0]);
eq('扑克有行动', poker.length, 1);
poker[0].use(st, st.players[0]);
ok('扑克先扣 2 资源（顺子/三条再 +5）', st.players[0].resources === 8 || st.players[0].resources === 13, st.players[0].resources);
st.players[0].resources = 0;
eq('无资源时扑克拒绝', SC().locationAbilitiesFor(st, st.locations['oa_88001_88010'], st.players[0])[0].can(st, st.players[0]), '资源不足 2');
const vault = SC().locationAbilitiesFor(st, st.locations['oa_88001_88021'], st.players[0]);
ok('金库门行动存在', vault.length >= 1);
eq('任务不足 4 不开门', vault[0].can(st, st.players[0]), '任务不足 4 项，金库门打不开');

/* 地点线索按人数：高注赌桌 2/人。 */
st = game(2);
eq('高注赌桌 2 人 4 线索', st.locations['oa_88001_88014'].clues, 4);

/* 遭遇效果。 */
st = game();
st.enemies = [];
const before = st.encounter.deck.length;
H.runEncounterEffect('p6fQuestioning', st, { id: '88038a' }, rng, st.players[0]);
eq('无赌场敌人时涌动抽 1 张', st.encounter.deck.length, before - 1);

st = game();
H.runEncounterEffect('p6fAvarice', st, { id: '88040a' }, rng, st.players[0]);
eq('贪得无厌弹出二选一', st.pendingChoice && st.pendingChoice.options.length, 2);

st = game();
H.runEncounterEffect('p6fGambler', st, { id: '88042a' }, rng, st.players[0]);
eq('赌博成瘾进入威胁区', (st.players[0].threats || []).filter((t) => t.cardId === '88042').length, 1);

st = game();
st.players[0].alarmLevel = 4;
H.runEncounterEffect('p6fSuspicious', st, { id: '88041a' }, rng, st.players[0]);
ok('怀疑的目光失败后二选一', st.pendingChoice && /伤害|警戒/.test(st.pendingChoice.text), st.pendingChoice && st.pendingChoice.text);

/* 秘法聚光灯：附着最近地点，轮末 +1 并熄灭。 */
st = game();
H.runEncounterEffect('p6fSpotlight', st, { id: '88039a' }, rng, st.players[0]);
const lit = Object.keys(st.flags.p6Spotlight).filter((id) => st.flags.p6Spotlight[id])[0];
ok('聚光灯附到某地点', !!lit, lit);
st.players[0].location = lit;
SC().hooks.roundEnd(st);
eq('轮末聚光灯 +1', st.players[0].alarmLevel, 2);
eq('聚光灯熄灭', st.flags.p6Spotlight[lit], false);

/* 88039 另一条强制：进入附着地点时警戒 +1。 */
st = game();
H.runEncounterEffect('p6fSpotlight', st, { id: '88039b' }, rng, st.players[0]);
const lit2 = Object.keys(st.flags.p6Spotlight).filter((id) => st.flags.p6Spotlight[id])[0];
const alarmA = Number(st.players[0].alarmLevel);
st.players[0].location = lit2;
SC().hooks.enterLocation(st, { inv: st.players[0], to: st.locations[lit2] });
eq('进入聚光灯地点 +1 警戒', st.players[0].alarmLevel, alarmA + 1);

/* 88038 失败：同地点非独特赌场敌人失去冷漠，持续到本回合末。 */
st = game();
st.players[0].location = 'oa_88001_88010';
const qfoe = H.spawnEnemy(st, 'oa_e_88001_88035a', 'oa_88001_88010');
qfoe.location = 'oa_88001_88010';
ok('质疑前警卫冷漠', qfoe.aloof === true);
st.chaos = ['-8'];
H.runEncounterEffect('p6fQuestioning', st, { id: '88038b' }, () => 0.05, st.players[0]);
eq('检定失败后失去冷漠', qfoe.aloof, false);
H.raiseAlarm(st, st.players[0], 1);
eq('同回合警戒变化不恢复冷漠', qfoe.aloof, false);
st.round = Number(st.round) + 1;
SC().hooks.enemyPhaseStart(st);
eq('回合结束后恢复冷漠', qfoe.aloof, true);

/* 附加遭遇组：Fortune's Chosen 与 Plan in Shambles。 */
ok('9 个附加敌人已注册', ['88046a', '88046b', '88047a', '88047b', '88048', '88049a', '88049b', '88050a', '88050b']
  .every((id) => !!E.ENEMIES['oa_e_88001_' + id]));
const e48 = E.ENEMIES['oa_e_88001_88048'];
eq('次元暗影爬行者 6/2/5 2/2 胜1 猎手', [e48.fight, e48.evade, e48.health, e48.damage, e48.horror, e48.victory, e48.hunter ? 1 : 0].join('/'), '6/2/5/2/2/1/1');
const e46 = E.ENEMIES['oa_e_88001_88046a'];
eq('幸运之盾 2/3/4 1/1 反击', [e46.fight, e46.evade, e46.health, e46.damage, e46.horror, e46.retaliate ? 1 : 0, e46.patrol ? 1 : 0].join('/'), '2/3/4/1/1/1/1');
const e47 = E.ENEMIES['oa_e_88001_88047a'];
eq('幸运匕首 4/2/3 1/1', [e47.fight, e47.evade, e47.health, e47.damage, e47.horror].join('/'), '4/2/3/1/1');
const e50 = E.ENEMIES['oa_e_88001_88050a'];
eq('次元置换者 5/3/2 0/2 猎手反击', [e50.fight, e50.evade, e50.health, e50.damage, e50.horror, e50.hunter ? 1 : 0, e50.retaliate ? 1 : 0].join('/'), '5/3/2/0/2/1/1');

st = game();
const deckBefore = st.encounter.deck.length;
SC().hooks.agendaAdvanced(st, { stage: 2 });
eq('议程 2 背面洗入 3 张诡计', st.encounter.deck.length, deckBefore + 3);
ok('议程 2 背面生成爬行者', (st.enemies || []).some((x) => /88048/.test(String(x.key || '')) && x.location === 'oa_88001_88011'));

/* 88052 超越之握：移动 1 次后回合末只受 1 伤。 */
st = game();
H.runEncounterEffect('p6fGrip', st, { id: '88052a' }, rng, st.players[0]);
st.players[0].p6fMoveCount = 1;
const dmgBefore = st.players[0].damage;
SC().hooks.playerTurnEnd(st, { inv: st.players[0] });
eq('超越之握减伤 1', st.players[0].damage - dmgBefore, 1);

/* 88049 次元复制体：受伤后分裂出 1/1 投影。 */
st = game();
const dup = H.spawnEnemy(st, 'oa_e_88001_88049a', st.players[0].location);
st.players[0].deck = [{ id: 'x1' }, { id: 'x2' }];
const nBefore = st.enemies.length;
SC().hooks.enemyDamaged(st, { enemy: dup, inv: st.players[0], amount: 1 });
eq('复制体分裂一张面朝下敌人', st.enemies.length, nBefore + 1);
eq('投影数值 1/1/1/1/1', (function () { var s = st.enemies[st.enemies.length - 1]; return [s.fight, s.evade, s.health, s.damage, s.horror, s.engaged ? 1 : 0].join('/'); })(), '1/1/1/1/1/1');

/* 88050 次元置换者：顶替最近的非独特赌场敌人。 */
st = game();
const casino = H.spawnEnemy(st, 'oa_e_88001_88036a', 'oa_88001_88010');
st.players[0].location = 'oa_88001_88010';
const disp = H.spawnEnemy(st, 'oa_e_88001_88050a', 'oa_88001_88010');
ok('置换者移到赌场敌人位置', disp.location === 'oa_88001_88010', disp.location);
ok('被顶替的敌人离场', !st.enemies.includes(casino));

/* 故事卡：命运的恶意三选一。 */
st = game();
SC().hooks.agendaAdvanced(st, { stage: 3 });
eq('议程 3 背面抽到灯火熄灭', st.flags.p6FortuneCard, 'p6fLightsOut');
eq('赌场地点已停电', st.locations['oa_88001_88009b'].lightsOut, true);
SC().hooks.choiceResolved(st, { choice: 'public', data: { kind: 'p6fPower' } });
eq('恢复主厅供电清公共场所标记', st.locations['oa_88001_88009b'].lightsOut, false);
eq('管制区仍停电', st.locations['oa_88001_88016'].lightsOut, true);

st = game();
st.rng = () => 0.5;
SC().hooks.agendaAdvanced(st, { stage: 3 });
eq('议程 3 背面抽到不幸受伤', st.flags.p6FortuneCard, 'p6fInjuries');
ok('每名调查员记下伤势花色', /^[hdsc]$/.test(String(st.players[0].p6fInjury || '')), st.players[0].p6fInjury);

st = game();
st.rng = () => 0.9;
SC().hooks.agendaAdvanced(st, { stage: 3 });
eq('议程 3 背面抽到私人纠葛', st.flags.p6FortuneCard, 'p6fEntanglement');
st.flags.p6Entangled = { on: true, horror: 5 };
st.enemies = [];
SC().hooks.enemyPhaseEnd(st);
eq('私人纠葛满 6 点爆发', st.flags.p6Entangled.on, false);
eq('主调查员获得 1 点精神创伤', st.players[0].trauma.mental, 1);
eq('最大理智同步 -1', st.players[0].maxSanity, 4);
eq('爆发的故事卡移出游戏', (st.storyAssets || []).some((a) => a.key === 'p6EntangleCard'), false);

/* 伤害结算前窗口：幸运之盾取消 1 伤。 */
st = game();
st.inv = st.players[0];
const shield = H.spawnEnemy(st, 'oa_e_88001_88046a', st.players[0].location);
st.encounter.deck = [{ id: 'c1', icon: { suit: 'h' } }];
H.damageEnemy(st, shield, 2);
eq('幸运之盾红桃取消 1 伤', shield.health, 3);
st.encounter.deck = [{ id: 'c2', icon: { suit: 's' } }];
H.damageEnemy(st, shield, 1);
eq('非红桃不取消', shield.health, 2);

/* 幸运匕首：攻击时每张 ♣ +1 伤。 */
st = game();
st.inv = st.players[0];
const dagger = H.spawnEnemy(st, 'oa_e_88001_88047a', st.players[0].location);
st.encounter.deck = [{ id: 'c3', icon: { suit: 'c' } }, { id: 'c4', icon: { suit: 'c' } }];
const r = SC().hooks.enemyWouldDamage(st, { enemy: dagger, amount: 1, source: 'attack' });
eq('幸运匕首两张草花 +2 伤', r && r.bonus, 2);

/* 队伍角色卡 88028–88031：注册、发卡与能力。 */
st = game();
eq('角色卡已注册', ['88028', '88029', '88030', '88031'].map((id) => !!(E.CARDS[id] && /角色/.test(E.CARDS[id].traits))).join(','), 'true,true,true,true');
eq('伊莎玛拉双面已注册', !!(E.CARDS['88032'] && E.CARDS['88032b']), true);
const roleIds = (st.players[0].assetInstances || []).map((a) => a.id);
eq('开局发出角色卡', roleIds.indexOf('88028') >= 0, true);
eq('角色卡带 cannotDiscard', E.CARDS['88028'].cannotDiscard, true);

/* 面孔：谈判成功降低最高警戒 1。 */
st = game();
st.inv = st.players[0];
st.players[0].stats.will = 10;
st.players[0].stats.int = 10;
st.players[0].alarmLevel = 2;
H.spawnEnemy(st, 'oa_e_88001_88035a', st.players[0].location);
const face = (st.players[0].assetInstances || []).filter((a) => a.id === '88028')[0];
let useRes = H.resolveAssetUse(st, st.players[0], face, rng);
eq('面孔行动可用', !!(useRes && useRes.ok), true);
eq('面孔成功降低警戒', st.players[0].alarmLevel, 1);
eq('面孔成功后横置', face.exhausted, true);

/* 肌肉：击败赌场敌人后降低警戒，附近无其他赌场敌人降 2。 */
st = game();
st.inv = st.players[0];
E.enterAssetInPlay(st, st.players[0], '88029', { free: true, source: 'role' });
st.players[0].alarmLevel = 3;
const muscleFoe = H.spawnEnemy(st, 'oa_e_88001_88035a', st.players[0].location);
SC().hooks.enemyDefeated(st, { enemy: muscleFoe, inv: st.players[0].id });
eq('肌肉击败后降 2 警戒（议程再 +1）', st.players[0].alarmLevel, 2);
const muscleInst = (st.players[0].assetInstances || []).filter((a) => a.id === '88029')[0];
eq('肌肉已横置', muscleInst.exhausted, true);

/* 盗贼：敌人阶段翻转巡逻方向，阶段结束恢复。 */
st = game();
st.inv = st.players[0];
E.enterAssetInPlay(st, st.players[0], '88030', { free: true, source: 'role' });
const thiefFoe = H.spawnEnemy(st, 'oa_e_88001_88046a', st.players[0].location);
eq('巡逻初始逆时针', thiefFoe.patrolDir, -1);
SC().hooks.enemyPhaseStart(st);
eq('盗贼改为顺时针', thiefFoe.patrolDir, 1);
const thiefInst = (st.players[0].assetInstances || []).filter((a) => a.id === '88030')[0];
eq('盗贼已横置', thiefInst.exhausted, true);
SC().hooks.enemyPhaseEnd(st);
eq('阶段结束恢复逆时针', thiefFoe.patrolDir, -1);

/* 伊莎玛拉：交谊厅（船员面）谈判取得控制，再用歌声逃逸赌场敌人。 */
st = game();
st.inv = st.players[0];
st.storyAssets.push({ key: 'p6IsamaraCrew', cardId: '88032b', name: '伊莎玛拉（船员）', location: 'oa_88001_88015b', story: true });
const lounge = st.locations['oa_88001_88015b'];
const loungeAb = SC().locationAbilitiesFor(st, lounge, st.players[0]).filter((a) => /伊莎玛拉/.test(a.label))[0];
ok('交谊厅有伊莎玛拉谈判项', !!loungeAb);
loungeAb.use(st, st.players[0]);
eq('取得控制标记', st.flags.p6IsamaraTaken, true);
const isaInst = (st.players[0].assetInstances || []).filter((a) => a.id === '88032b')[0];
ok('伊莎玛拉进入玩家资产', !!isaInst);
const isaFoe = H.spawnEnemy(st, 'oa_e_88001_88035a', st.players[0].location);
st.players[0].actions = 3;
H.resolveAssetUse(st, st.players[0], isaInst, rng);
eq('歌声让敌人横置', isaFoe.exhausted, true);
eq('歌声解除交战', isaFoe.engaged, false);

/* 88033 现金车：仅「清空赌场」时入场；挡交战、击毁记「避开视线」。 */
st = game();
ok('默认不在场的现金车', !(st.storyAssets || []).some((a) => a.key === 'p6CashCart'));
st = E.createInitial([], rng, { scenario: 'oa_88001', flags: { p6CleanedHouse: true } });
const cart = (st.storyAssets || []).filter((a) => a.key === 'p6CashCart')[0];
ok('清空赌场后现金车在高注赌桌', !!cart && cart.location === 'oa_88001_88014b', cart && cart.location);
st.players[0].location = 'oa_88001_88014b';
eq('现金车 3 血', cart && cart.health, 3);
const wagEnemy = H.spawnEnemy(st, 'oa_e_88001_88035a', st.players[0].location);
const engReq = { inv: st.players[0], enemy: wagEnemy, blocked: false };
SC().hooks.investigatorWouldEngage(st, engReq);
eq('现金车挡下交战', engReq.blocked, true);
ok('弹出挡不挡二选一', !!(st.pendingChoice && /现金车/.test(st.pendingChoice.title)), st.pendingChoice && st.pendingChoice.title);
SC().hooks.choiceResolved(st, { choice: 'p6cart:yes', data: st.pendingChoice.data });
st.pendingChoice = null;
eq('挡下后现金车受 1 伤', cart.health, 2);
eq('本回合警戒地点记录', st.players[0].p6CashWardRound, st.round);
const secondReq = { inv: st.players[0], enemy: H.spawnEnemy(st, 'oa_e_88001_88035b', st.players[0].location), blocked: false };
SC().hooks.investigatorWouldEngage(st, secondReq);
eq('同回合第二敌人直接挡下', secondReq.blocked, true);
eq('不重复扣血', cart.health, 2);
SC().hooks.choiceResolved(st, { choice: 'p6cart:no', data: { kind: 'p6CartWard', invId: st.players[0].id, enemyId: secondReq.enemy.id } });
const cartAb = SC().storyAbilityFor(st, cart, st.players[0]);
ok('现金车有快速移动', !!cartAb && /快速/.test(cartAb.label), cartAb && cartAb.label);
cartAb.use(st, st.players[0]);
ok('快速移动弹地点选择', !!(st.pendingChoice && st.pendingChoice.data.kind === 'p6CartMove'));
const cartMoveKey = st.pendingChoice.options[0].key;
SC().hooks.choiceResolved(st, { choice: cartMoveKey, data: st.pendingChoice.data });
st.pendingChoice = null;
eq('现金车换地点', cart.location === st.players[0].location, false);
cart.health = 1;
SC().hooks.investigatorWouldEngage(st, { inv: st.players[0], enemy: H.spawnEnemy(st, 'oa_e_88001_88035a', st.players[0].location), blocked: false });
SC().hooks.choiceResolved(st, { choice: 'p6cart:yes', data: { kind: 'p6CartWard', invId: st.players[0].id, enemyId: st.enemies[st.enemies.length - 1].id } });
ok('现金车被击毁后记「避开视线」', st.flags.p6OutOfSight === true, st.flags.p6OutOfSight);
eq('现金车移出游戏', (st.storyAssets || []).some((a) => a.key === 'p6CashCart'), false);

/* 88044 伊莎玛拉玩家卡：+1 意志、快速锁定、就绪解除。 */
st = game();
st.inv = st.players[0];
eq('88044 为盟友位 3 费', E.CARDS['88044'].cost + '/' + E.CARDS['88044'].slot, '3/Ally');
const willBefore = H.totalStat(st, st.players[0], 'will');
E.enterAssetInPlay(st, st.players[0], '88044', { free: true, source: 'test' });
eq('伊莎玛拉 +1 意志', H.totalStat(st, st.players[0], 'will') - willBefore, 1);
const lockFoe = H.spawnEnemy(st, 'oa_e_88001_88035a', st.players[0].location);
const isa = (st.players[0].assetInstances || []).filter((a) => a.id === '88044')[0];
H.resolveAssetUse(st, st.players[0], isa, rng);
eq('锁定后敌人不能移动', lockFoe.cannotMove, true);
eq('锁定消耗 1 点恐惧', (st.players[0].soakAssets || []).filter((s) => s.id === '88044')[0].sanity, 2);
eq('伊莎玛拉横置', isa.exhausted, true);
isa.exhausted = false;
SC().hooks.investigatorUpkeepReady(st, { inv: st.players[0] });
eq('就绪后解除锁定', !!lockFoe.cannotMove, false);

/* 88045 泉源钥匙 Shift：稳定面择一、不稳定面同时结算。 */
st = game();
st.inv = st.players[0];
st.storyAssets.push({ key: 'p6WellspringKey', cardId: '88045', name: '命运的泉源', global: true, side: 'stable' });
const keySa = (st.storyAssets || []).filter((a) => a.key === 'p6WellspringKey')[0];
const keyAb = SC().storyAbilityFor(st, keySa, st.players[0]);
ok('稳定面 Shift 可用', !!keyAb && /择一/.test(keyAb.label), keyAb && keyAb.label);
keyAb.use(st, st.players[0]);
eq('Shift 记下择一模式', st.flags.p6Shift.mode, 'choose');
eq('钥匙翻到不稳定面', keySa.side, 'unstable');
const tOpts = SC().testTokenOptions(st, { token: '+1', rng: rng }, st.players[0]);
eq('稳定面给出两枚标记的选择', tOpts.length, 2);
const flow = { token: '+1', mod: 1, rng: rng };
SC().testTokenChoice(st, flow, st.players[0], 'scn:p6shift:second');
eq('改用新标记后 token 变更', flow.token === '+1', false);
eq('Shift 用掉后清空', st.flags.p6Shift, null);
eq('用掉后钥匙保持不稳定面', keySa.side, 'unstable');
st.flags.p6Shift = { mode: 'both', round: st.round };
keySa.side = 'unstable';
eq('不稳定面同时结算', SC().revealAnotherToken(st, '+1', st.players[0]), true);

/* 88031 骗子：检查游戏图标时改写一张图标换取胜利。 */
st = game();
st.inv = st.players[0];
E.enterAssetInPlay(st, st.players[0], '88031', { free: true, source: 'role' });
st.players[0].resources = 10;
st.players[0].location = 'oa_88001_88010';
st.locations['oa_88001_88010'].inPlay = true;
st.encounter.deck = ['88041a', '88041b', '88041c', '88042a', '88042b']
  .map((id) => ({ id: id }));
st.players[0].alarmLevel = 2;
const pokerAb = SC().locationAbilitiesFor(st, st.locations['oa_88001_88010'], st.players[0]).filter((a) => /扑克/.test(a.label))[0];
ok('扑克能力存在', !!pokerAb);
pokerAb.use(st, st.players[0]);
ok('骗子弹出改写选择', !!(st.pendingChoice && st.pendingChoice.data.kind === 'p6Grifter'), st.pendingChoice && st.pendingChoice.title);
eq('骗子给出三个选项', st.pendingChoice.options.length, 3);
const gritInst = (st.players[0].assetInstances || []).filter((a) => a.id === '88031')[0];
const resBefore = st.players[0].resources;
SC().hooks.choiceResolved(st, { choice: 'p6grit:calm', data: st.pendingChoice.data });
st.pendingChoice = null;
eq('骗子降低警戒 1', st.players[0].alarmLevel, 1);
eq('骗子已横置', gritInst.exhausted, true);
ok('结果照原图标结算', st.players[0].resources >= resBefore, resBefore + ' -> ' + st.players[0].resources);

/* 88043 可能性牌堆：永久卡、9 张、每局一次、逐张效果。 */
st = game();
st.inv = st.players[0];
const possSa = (st.storyAssets || []).filter((a) => a.key === 'p6Possibilities')[0];
ok('开局放入可能性牌堆', !!possSa, possSa && possSa.cardId);
eq('牌堆 9 张', (st.flags.p6PossDeck || []).length, 9);
eq('88043 为永久卡', E.CARDS['88043'].permanent, true);
const possInv = st.players[0];
possInv.resources = 0;
st.flags.p6PossDeck = [{ key: 'Jd', name: '宝箱' }, { key: 'Kh', name: '生命之血' }];
const possAb = SC().storyAbilityFor(st, possSa, possInv);
ok('可能性牌堆能力可用', !!possAb && possAb.cost === 1, possAb && possAb.label);
possAb.use(st, possInv);
eq('宝箱 +10 资源', possInv.resources, 10);
ok('翻开的可能性卡写入战役移除', (st.flags.p6CampaignRemoved || []).some((k) => String(k).indexOf('88043:Jd') === 0));
eq('用过后本局锁定', !!possAb.can(st), true);
eq('翻过的牌移出牌堆', (st.flags.p6PossDeck || []).length, 1);
possInv.damage = 2;
possInv.horror = 3;
st.flags.p6PossUsed = false;
possSa.key === 'p6Possibilities' && SC().storyAbilityFor(st, possSa, possInv).use(st, possInv);
eq('生命之血治愈全部伤害恐惧', possInv.damage + '/' + possInv.horror, '0/0');
/* 书卷：两项技能本局 +1。 */
st = game();
st.inv = st.players[0];
st.flags.p6PossDeck = [{ key: 'Jc', name: '书卷' }];
SC().storyAbilityFor(st, (st.storyAssets || []).filter((a) => a.key === 'p6Possibilities')[0], st.players[0]).use(st, st.players[0]);
ok('书卷弹出双技能选择', !!(st.pendingChoice && st.pendingChoice.data.kind === 'p6Possibility'));
eq('书卷 6 种组合', st.pendingChoice.options.length, 6);
const willB = Number(st.players[0].stats.will) || 0;
const intB = Number(st.players[0].stats.int) || 0;
SC().hooks.choiceResolved(st, { choice: 'p6poss:skill:will:int', data: st.pendingChoice.data });
st.pendingChoice = null;
eq('书卷意志 +1', (Number(st.players[0].stats.will) || 0) - willB, 1);
eq('书卷智力 +1', (Number(st.players[0].stats.int) || 0) - intB, 1);
/* 灯：移出非精英敌人。 */
st = game();
st.inv = st.players[0];
st.flags.p6PossDeck = [{ key: 'Kc', name: '灯' }];
const lampFoe = H.spawnEnemy(st, 'oa_e_88001_88035a', st.players[0].location);
SC().storyAbilityFor(st, (st.storyAssets || []).filter((a) => a.key === 'p6Possibilities')[0], st.players[0]).use(st, st.players[0]);
ok('灯弹出移出目标', !!(st.pendingChoice && /消灭/.test(st.pendingChoice.options[0].label)));
SC().hooks.choiceResolved(st, { choice: 'p6poss:kill:' + lampFoe.id, data: st.pendingChoice.data });
st.pendingChoice = null;
eq('灯把敌人移出游戏', (st.enemies || []).some((e) => e.id === lampFoe.id), false);
/* 恶魔之眼：本局古神标记视为自动失败。 */
st = game();
st.inv = st.players[0];
st.flags.p6PossDeck = [{ key: 'As', name: '恶魔之眼' }];
SC().storyAbilityFor(st, (st.storyAssets || []).filter((a) => a.key === 'p6Possibilities')[0], st.players[0]).use(st, st.players[0]);
eq('恶魔之眼标记生效', st.players[0].p6EvilEye, true);
eq('古神标记强制失败', SC().forceFailToken(st, 'elder', st.players[0]), true);
eq('普通标记不受影响', SC().forceFailToken(st, '+1', st.players[0]), false);

/* 88040 贪得无厌：二选一真实结算。 */
st = game();
st.inv = st.players[0];
st.players[0].horror = 0;
st.pendingChoice = null;
H.runEncounterEffect('p6fAvarice', st, { id: '88040a', effect: 'p6fAvarice' }, rng, st.players[0]);
ok('贪得无厌弹出二选一', !!(st.pendingChoice && st.pendingChoice.data.kind === 'p6fAvarice'));
eq('贪得无厌两个选项', st.pendingChoice.options.length, 2);
st.pendingChoice = null;
st.players[0].horror = 0;
const alarmB = Number(st.players[0].alarmLevel) || 0;
SC().hooks.choiceResolved(st, { choice: 'fear', data: { kind: 'p6fAvarice', invId: st.players[0].id } });
eq('贪得无厌选择恐惧 → 2 点恐惧', st.players[0].horror, 2);
st.players[0].horror = 0;
st.players[0].alarmLevel = alarmB;
const resB = st.players[0].resources;
SC().hooks.choiceResolved(st, { choice: 'test', data: { kind: 'p6fAvarice', invId: st.players[0].id } });
const avarFlow = st.testFlow || null;
if (avarFlow) {
  ok('贪得无厌检定进入意志检定', avarFlow.statKey === 'will', avarFlow.statKey);
  eq('检定目标 = 半警戒（进位）', avarFlow.difficulty, Math.ceil(alarmB / 2));
} else {
  const avarDone = (st.players[0].resources === resB + 2) ||
    (st.players[0].horror === 2 && st.players[0].alarmLevel === alarmB + 1);
  ok('贪得无厌检定分支即时结算', avarDone, st.players[0].resources + '/' + st.players[0].horror + '/' + st.players[0].alarmLevel);
}

/* 88041 怀疑的目光：半警戒伤害 / 警戒 +1。 */
st = game();
st.inv = st.players[0];
st.players[0].alarmLevel = 3;
st.players[0].damage = 0;
SC().hooks.choiceResolved(st, { choice: 'damage', data: { kind: 'p6fSuspicious', invId: st.players[0].id } });
eq('怀疑的目光伤害 = 半警戒（进位）', st.players[0].damage, 2);
st.players[0].damage = 0;
st.players[0].alarmLevel = 3;
SC().hooks.choiceResolved(st, { choice: 'alarm', data: { kind: 'p6fSuspicious', invId: st.players[0].id } });
eq('怀疑的目光改判警戒 +1', st.players[0].alarmLevel, 4);

/* 88026 不幸受伤：行动门控 + 快速豁免。 */
st = game();
st.inv = st.players[0];
st.players[0].p6fInjury = 'h';
st.players[0].actionTypesThisTurn = [];
eq('伤势未用时移动放行', SC().actionGate(st, st.players[0], { type: 'move' }), null);
st.players[0].actionTypesThisTurn = ['move'];
ok('本回合第二次移动被拒', /只能进行 1 次/.test(String(SC().actionGate(st, st.players[0], { type: 'move' }))));
eq('其他行动不受限', SC().actionGate(st, st.players[0], { type: 'investigate' }), null);
st.players[0].p6fInjuryIgnoredTurn = String(st.round) + '#' + String(st.active != null ? st.active : 0);
eq('豁免后本回合放行', SC().actionGate(st, st.players[0], { type: 'move' }), null);
st.players[0].p6fInjuryIgnoredTurn = null;
st.storyAssets.push({ key: 'p6UnlikelyInjuries', cardId: '88026', name: '不幸受伤', global: true, story: true });
const injSa = (st.storyAssets || []).filter((a) => a.key === 'p6UnlikelyInjuries')[0];
const injAb = SC().storyAbilityFor(st, injSa, st.players[0]);
ok('不幸受伤有快速豁免能力', !!injAb && injAb.cost === 0, injAb && injAb.label);
st.players[0].damage = 0;
injAb.use(st, st.players[0]);
ok('豁免要求选伤害或恐惧', !!(st.pendingChoice && st.pendingChoice.data.kind === 'p6InjuryIgnore'));
SC().hooks.choiceResolved(st, { choice: 'p6inj:damage', data: st.pendingChoice.data });
st.pendingChoice = null;
eq('豁免代价 1 点伤害', st.players[0].damage, 1);
eq('豁免记录本回合', st.players[0].p6fInjuryIgnoredTurn, String(st.round) + '#' + String(st.active != null ? st.active : 0));
eq('同回合不能再用（每回合一次）', SC().storyAbilityFor(st, injSa, st.players[0]).can(st), '本回合已用过');
st.active = (Number(st.active) || 0) + 1;
eq('换到下一名调查员的回合可再用', SC().storyAbilityFor(st, injSa, st.players[0]).can(st), null);
eq('上一回合的豁免在下个回合失效', SC().actionGate(st, st.players[0], { type: 'move' }), '移动：本回合只能进行 1 次（不幸受伤）');

/* 88016 员工通道：相邻地点的调查员作为团队共同支付 4 线索。 */
st = game();
st.inv = st.players[0];
st.players[0].clues = 0;
ok('线索不足不能进员工通道', !!SC().moveGate(st, st.players[0], st.locations['oa_88001_88015b'], st.locations['oa_88001_88016']));
st.players[0].location = 'oa_88001_88015b';
st.players[0].clues = 4;
eq('线索足够放行（合计 4，不是每人 4）', SC().moveGate(st, st.players[0], st.locations['oa_88001_88015b'], st.locations['oa_88001_88016']), null);
eq('进通道扣 4 线索', st.players[0].clues, 0);
eq('非员工通道不收费', SC().moveGate(st, st.players[0], st.locations['oa_88001_88015b'], st.locations['oa_88001_88010']), null);

/* 88025 恢复供电：移除对应区域每个地点 1 个伤害标记。 */
st = game();
st.inv = st.players[0];
st.flags.p6LightsOut = true;
st.locations['oa_88001_88010'].lightsOut = true;
st.locations['oa_88001_88011'].lightsOut = true;
st.locations['oa_88001_88010'].damage = 2;
st.locations['oa_88001_88016'].damage = 1;
SC().hooks.choiceResolved(st, { choice: 'public', data: { kind: 'p6fPower' } });
eq('主厅恢复后不再停电', !!st.locations['oa_88001_88010'].lightsOut, false);
eq('公共地点伤害标记各减 1', st.locations['oa_88001_88010'].damage, 1);
eq('管制区不受影响', st.locations['oa_88001_88016'].damage, 1);

/* 88051 次元催眠：离开附着地点前意志 3，失败取消移动并弃置。 */
st = game();
st.inv = st.players[0];
st.players[0].location = 'oa_88001_88009';
st.flags.p6Hypnosis = { 'oa_88001_88009': true };
st.chaos = ['-4'];
ok('次元催眠拦下离开', !!SC().moveGate(st, st.players[0], st.locations['oa_88001_88009'], st.locations['oa_88001_88010'], 'move'));
eq('检定失败后仍原地', st.players[0].location, 'oa_88001_88009');
eq('失败后催眠弃置', !!st.flags.p6Hypnosis['oa_88001_88009'], false);
st = game();
st.inv = st.players[0];
st.players[0].location = 'oa_88001_88009';
st.players[0].stats = st.players[0].stats || {};
st.players[0].stats.will = 99;
st.flags.p6Hypnosis = { 'oa_88001_88009': true };
st.chaos = ['+1'];
SC().moveGate(st, st.players[0], st.locations['oa_88001_88009'], st.locations['oa_88001_88010'], 'move');
eq('检定成功完成移动', st.players[0].location, 'oa_88001_88010');
eq('成功不移除催眠附着', !!st.flags.p6Hypnosis['oa_88001_88009'], true);

/* 现金车被击毁写入战役移除记录。 */
st = E.createInitial([], rng, { scenario: 'oa_88001', flags: { p6CleanedHouse: true } });
st.inv = st.players[0];
st.players[0].location = 'oa_88001_88014b';
const cart2 = (st.storyAssets || []).filter((a) => a.key === 'p6CashCart')[0];
cart2.health = 1;
SC().hooks.investigatorWouldEngage(st, { inv: st.players[0], enemy: H.spawnEnemy(st, 'oa_e_88001_88035a', st.players[0].location), blocked: false });
SC().hooks.choiceResolved(st, { choice: 'p6cart:yes', data: { kind: 'p6CartWard', invId: st.players[0].id, enemyId: st.enemies[st.enemies.length - 1].id } });
eq('现金车记录战役移除', (st.flags.p6CampaignRemoved || []).indexOf('88033') >= 0, true);

/* 混沌袋与官方标记规则。 */
st = game();
st.inv = st.players[0];
eq('混沌袋 17 枚', (st.chaos || []).length, 17);
eq('骷髅按半警戒进位', H.tokenSkillMod(st, 'skull', { alarmLevel: 5 }), -3);
eq('石板 -3', H.tokenSkillMod(st, 'tablet', { alarmLevel: 0 }), -3);
eq('古神 -5', H.tokenSkillMod(st, 'elder_thing', { alarmLevel: 0 }), -5);
eq('邪教徒无固定修正', H.tokenSkillMod(st, 'cultist', { alarmLevel: 0 }), 0);
eq('邪教徒额外揭示一枚', SC().revealAnotherToken(st, 'cultist', st.players[0]), true);
eq('失败时邪教徒警戒 +1', (function () {
  st.players[0].alarmLevel = 1;
  SC().hooks.testResolved(st, { inv: st.players[0], token: 'cultist', success: false });
  return st.players[0].alarmLevel;
})(), 2);
eq('成功时邪教徒不加警戒', (function () {
  st.players[0].alarmLevel = 1;
  SC().hooks.testResolved(st, { inv: st.players[0], token: 'cultist', success: true });
  return st.players[0].alarmLevel;
})(), 1);
/* 石板失败：最近敌人靠近一次。 */
st = game();
st.inv = st.players[0];
st.players[0].location = 'oa_88001_88009b';
const tabFoe = H.spawnEnemy(st, 'oa_e_88001_88035a', 'oa_88001_88012');
tabFoe.location = 'oa_88001_88012';
const tabBefore = tabFoe.location;
SC().hooks.testResolved(st, { inv: st.players[0], token: 'tablet', success: false });
ok('石板失败后敌人靠近一步（巴卡拉→扑克）', tabFoe.location === 'oa_88001_88010', tabBefore + ' -> ' + tabFoe.location);
/* 古神：可选提高警戒 1 自动成功。 */
st = game();
st.inv = st.players[0];
const elfOpts = SC().testTokenOptions(st, { token: 'elder_thing' }, st.players[0]);
ok('古神给出自动成功选项', !!elfOpts && elfOpts.some((o) => o.key === 'scn:p6elf:auto'));
const elfFlow = { token: 'elder_thing', total: 1, difficulty: 4, success: false };
st.players[0].alarmLevel = 1;
SC().testTokenChoice(st, elfFlow, st.players[0], 'scn:p6elf:auto');
eq('古神自动成功生效', elfFlow.forceAtDifficulty, true);
eq('古神代价警戒 +1', st.players[0].alarmLevel, 2);

/* 引擎路径约定：nextStepToward 返回 { step, dist }，调用方必须取 .step。 */
st = game();
st.inv = st.players[0];
const routeProbe = H.nextStepToward(st, 'oa_88001_88009', 'oa_88001_88012');
eq('nextStepToward 返回 step 字符串', typeof (routeProbe && routeProbe.step), 'string');
eq('nextStepToward 返回 dist', typeof (routeProbe && routeProbe.dist), 'number');

/* 困难／专家面：骷髅按整警戒、石板 -4、古神 -6，石板无论成败都移动。 */
let stHard = E.createInitial([], rng, { scenario: 'oa_88001', difficulty: 'hard', investigators: ['detective'] });
stHard.inv = stHard.players[0];
eq('困难面骷髅按整警戒', H.tokenSkillMod(stHard, 'skull', { alarmLevel: 5 }), -5);
eq('困难面石板 -4', H.tokenSkillMod(stHard, 'tablet', { alarmLevel: 0 }), -4);
eq('困难面古神 -6', H.tokenSkillMod(stHard, 'elder_thing', { alarmLevel: 0 }), -6);
stHard.players[0].location = 'oa_88001_88009';
const hardFoe = H.spawnEnemy(stHard, 'oa_e_88001_88035a', 'oa_88001_88012');
const hardBefore = hardFoe.location;
SC().hooks.testResolved(stHard, { inv: stHard.players[0], token: 'tablet', success: true });
ok('困难面石板成功也移动', hardFoe.location !== hardBefore, hardBefore + ' -> ' + hardFoe.location);
stHard.difficulty = 'standard';
eq('标准面骷髅回到半警戒', H.tokenSkillMod(stHard, 'skull', { alarmLevel: 5 }), -3);

/* 官方「从零设置」与双环拓扑。 */
st = game();
ok('忙碌之夜主厅在场（88009b/88014b/88015b）',
  ['oa_88001_88009b', 'oa_88001_88014b', 'oa_88001_88015b'].every((id) => st.locations[id].inPlay && st.locations[id].revealed));
ok('平静之夜面移出（88009/88014/88015）',
  ['oa_88001_88009', 'oa_88001_88014', 'oa_88001_88015'].every((id) => !st.locations[id].inPlay));
eq('时运泉源初始 7 线索', st.flags.p6WellspringClues, 7);
ok('阿巴兰开局放在一旁', !(st.enemies || []).some((e) => /88034/.test(String(e.key || ''))) && st.flags.p6BossSetAside === true);
const guardSpawn = (st.enemies || []).filter((e) => /88035a/.test(String(e.key || '')))[0];
eq('赌场警卫在高注赌桌', guardSpawn && guardSpawn.location, 'oa_88001_88014b');
const patrolSpawn = (st.enemies || []).filter((e) => /88037a/.test(String(e.key || '')))[0];
eq('保安队在赌场交谊厅', patrolSpawn && patrolSpawn.location, 'oa_88001_88015b');
eq('公共环：高注赌桌顺时针→交谊厅', SC().tokenRules ? st.locations['oa_88001_88014b'].links[0] : '', 'oa_88001_88015b');
eq('交谊厅连接员工通道', st.locations['oa_88001_88015b'].links.indexOf('oa_88001_88016') >= 0, true);
eq('扑克顺时针→百家乐', st.locations['oa_88001_88010'].links[0], 'oa_88001_88012');
eq('管制环：守卫室顺时针→员工通道', st.locations['oa_88001_88018'].links[0], 'oa_88001_88016');
eq('监控室顺时针→老板办公室', st.locations['oa_88001_88017'].links[0], 'oa_88001_88019');
ok('遗物室开局不在地图', !st.locations['oa_88001_88022'].inPlay && !st.locations['oa_88001_88022'].revealed);
ok('金库门未满 4 任务不能进', !!SC().moveGate(st, st.players[0], st.locations['oa_88001_88020'], st.locations['oa_88001_88021']));
st.flags.p6Tasks = { medallion: true, observed: true, sigil: true, schematic: true };
eq('满 4 任务可进金库门', SC().moveGate(st, st.players[0], st.locations['oa_88001_88020'], st.locations['oa_88001_88021']), null);
ok('遗物室未揭露不能进', !!SC().moveGate(st, st.players[0], st.locations['oa_88001_88021'], st.locations['oa_88001_88022']));
st.flags.p6RelicRevealed = true;
eq('揭露后可进遗物室', SC().moveGate(st, st.players[0], st.locations['oa_88001_88021'], st.locations['oa_88001_88022']), null);
eq('员工通道成本为团队合计 4', SC().moveGate(st, Object.assign(st.players[0], { clues: 3, location: 'oa_88001_88015b' }), st.locations['oa_88001_88015b'], st.locations['oa_88001_88016']) ? 'blocked' : 'open', 'blocked');

/* 88024 包裹投递：高注赌桌不再给第一部分任务；玩家在高注赌桌拿到邪教徒徽章只记 medallion。 */
st = game();
st.inv = st.players[0];
st.players[0].location = 'oa_88001_88014b';
st.players[0].resources = 20;
const highActs = SC().locationAbilitiesFor(st, st.locations['oa_88001_88014b'], st.players[0]);
const highAb = highActs.filter((a) => /高注赌桌/.test(a.label))[0];
st.players[0].clues = 0;
highAb.use(st, st.players[0]);
eq('高注赌桌不再授予第一部分「高额赌客」', !!st.flags.p6Tasks.highRoller, false);

/* 88009b 忙碌之夜：递送诱饵包裹（需「扮演高额赌客」）。 */
st = game();
st.inv = st.players[0];
st.players[0].location = 'oa_88001_88009b';
st.players[0].resources = 5;
st.players[0].alarmLevel = 3;
st.players[0].deck = ['01020', '01021'];
const noHigh = SC().locationAbilitiesFor(st, st.locations['oa_88001_88009b'], st.players[0]).filter((a) => /递送诱饵包裹/.test(a.label))[0];
ok('未扮演高额赌客时无包裹行动', !noHigh);
st.flags.p6Tasks.highRoller = true;
const delAb = SC().locationAbilitiesFor(st, st.locations['oa_88001_88009b'], st.players[0]).filter((a) => /递送诱饵包裹/.test(a.label))[0];
ok('包裹行动出现', !!delAb);
delAb.use(st, st.players[0]);
const pkg = (st.enemies || []).filter((e) => e.p6Package)[0];
ok('包裹已附到赌场敌人', !!pkg);
eq('包裹敌人失去赌场特性', /赌场/.test(String(pkg.traits)), false);
eq('包裹敌人改巡逻金库门', pkg.patrolTarget(st, pkg)[0], 'oa_88001_88021');
st.players[0].location = 'oa_88001_88021';
SC().hooks.enemyEnterLocation(st, { enemy: pkg, to: 'oa_88001_88021' });
ok('送达金库门后弹出选人', !!(st.pendingChoice && st.pendingChoice.data.kind === 'p6fPackage'));
SC().hooks.choiceResolved(st, { choice: st.players[0].id, data: st.pendingChoice.data });
st.pendingChoice = null;
eq('送达后记住诱饵包裹任务', st.flags.p6Tasks.decoy, true);
ok('资产面朝下压在金库门下', !!(st.flags.p6PackageAsset && st.flags.p6PackageAsset.cardId === '01020'), JSON.stringify(st.flags.p6PackageAsset));
const takeAb = SC().locationAbilitiesFor(st, st.locations['oa_88001_88021'], st.players[0]).filter((a) => /取回面朝下/.test(a.label))[0];
takeAb.use(st, st.players[0]);
eq('取回后资产入场', (st.players[0].assets || []).some((a) => (a.cardId || a.id || a) === '01020'), true);
eq('取回后清空面朝下记录', st.flags.p6PackageAsset, null);

/* ---------- 第一部分《盯梢》 ---------- */
function game1(n) {
  return E.createInitial([], rng, { scenario: 'oa_88001', flags: { p6Part1: true }, investigators: n === 2 ? ['detective', 'scholar'] : undefined });
}
let p1 = game1();
eq('Part I 起点赌场大厅（平静之夜面）', p1.players[0].location, 'oa_88001_88009');
const inPlay1 = Object.keys(p1.locations).filter((id) => p1.locations[id].inPlay);
eq('Part I 只放 7 个公共地点', inPlay1.length, 7);
eq('Part I 公共地点名单', ['oa_88001_88009', 'oa_88001_88014', 'oa_88001_88015', 'oa_88001_88010', 'oa_88001_88011', 'oa_88001_88012', 'oa_88001_88013'].every((id) => inPlay1.includes(id)), true);
eq('Part I 管制区全部不在场', ['oa_88001_88016', 'oa_88001_88017', 'oa_88001_88018', 'oa_88001_88019', 'oa_88001_88020', 'oa_88001_88021', 'oa_88001_88022'].some((id) => p1.locations[id].inPlay), false);
ok('Part I 阿巴兰在高注赌桌', (p1.enemies || []).some((e) => /88034a/.test(String(e.key)) && e.location === 'oa_88001_88014'));
const uni = (p1.enemies || []).filter((e) => e.p6UniformCard)[0];
ok('Part I 赌场警卫在轮盘赌桌并附 88024', !!uni && uni.location === 'oa_88001_88011');
ok('Part I 伊莎玛拉在百家乐', (p1.storyAssets || []).some((a) => a.key === 'p6IsamaraLounge' && a.location === 'oa_88001_88012'));
eq('Part I 泉源钥匙 7 线索', p1.flags.p6WellspringClues, 7);
eq('Part I 每人警戒 1', p1.players[0].alarmLevel, 1);
eq('Part I 任务清空', Object.keys(p1.flags.p6Tasks || {}).length, 0);
/* 时运之选：开局整组放在一旁，员工通道翻开后洗入，且不会重复。 */
eq('Part I 时运之选放在一旁', (p1.flags.p6SetAsideChosen || []).join(','), '88046a,88046b,88047a,88047b');
eq('Part I 三张命运的恶意放在一旁', (p1.flags.p6SetAsideDisfavor || []).join(','), 'p6fLightsOut,p6fInjuries,p6fEntanglement');
ok('Part I 遭遇牌堆不含时运之选', !(p1.encounter.deck || []).some((c) => /8804[67]/.test(String(c.id))));
SC().hooks.locationRevealed(p1, { location: p1.locations['oa_88001_88016'] });
eq('翻开员工通道后洗入 4 张', (p1.encounter.deck || []).filter((c) => /8804[67]/.test(String(c.id))).length, 4);
eq('放在一旁清空', (p1.flags.p6SetAsideChosen || []).length, 0);
SC().hooks.locationRevealed(p1, { location: p1.locations['oa_88001_88016'] });
eq('再次翻开不会重复洗入', (p1.encounter.deck || []).filter((c) => /8804[67]/.test(String(c.id))).length, 4);
const uniAb = SC().locationAbilitiesFor(p1, p1.locations['oa_88001_88011'], p1.players[0]).filter((a) => /击倒带制服的员工/.test(a.label))[0];
ok('轮盘赌桌出现击倒员工行动', !!uniAb);
p1.players[0].stats = p1.players[0].stats || {};
p1.players[0].stats.com = 99;
p1.players[0].alarmLevel = 1;
uniAb.use(p1, p1.players[0]);
eq('击倒员工后记住制服', p1.flags.p6Tasks.uniform, true);
eq('击倒后警卫离场', (p1.enemies || []).some((e) => e.p6UniformCard), false);
/* 撤退全员 → 进入 Checkpoint */
p1 = game1();
p1.players.forEach((p) => { p.resigned = true; });
p1.flags.p6Tasks = { uniform: true, highRoller: true, keys: true };
SC().hooks.investigatorResigned(p1, { inv: p1.players[0] });
eq('全员撤退后进入 Part II', p1.flags.p6Part1Done, true);
eq('Checkpoint 后幕推进到 2', Number(p1.act.stage), 2);
ok('Checkpoint 后忙碌之夜面入场', p1.locations['oa_88001_88009b'].inPlay && p1.locations['oa_88001_88014b'].inPlay && p1.locations['oa_88001_88015b'].inPlay);
ok('Checkpoint 后管制区入场', p1.locations['oa_88001_88021'].inPlay && p1.locations['oa_88001_88016'].inPlay);
eq('Checkpoint 保留 Part I 任务', p1.flags.p6Tasks.uniform, true);
ok('Checkpoint 阿巴兰放在一旁', !(p1.enemies || []).some((e) => /88034/.test(String(e.key))));
ok('Checkpoint 警卫在高注赌桌', (p1.enemies || []).some((e) => /88035/.test(String(e.key)) && e.location === 'oa_88001_88014b'));
ok('Checkpoint 保安队从交谊厅生成', (p1.enemies || []).some((e) => /88037/.test(String(e.key)) && e.location === 'oa_88001_88015b'));

/* 88017 监控室：监视员工改为玩家选择 1/2/3。 */
st = game();
st.inv = st.players[0];
st.players[0].location = 'oa_88001_88017';
const secActs = SC().locationAbilitiesFor(st, st.locations['oa_88001_88017'], st.players[0]);
const secAb = secActs.filter((a) => /监视员工/.test(a.label))[0];
ok('监控室提供监视员工行动', !!secAb);
if (secAb) secAb.use(st, st.players[0]);
eq('监视员工弹出 1/2/3 三选一', st.pendingChoice && st.pendingChoice.options.length, 3);
if (st.pendingChoice) SC().hooks.choiceResolved(st, { choice: 'p6obs:1', data: st.pendingChoice.data });
st.pendingChoice = null;

/* 88020 会计室：成功调查超难度 2 点以上 → 2 资源（每回合一次）。 */
st = game();
st.inv = st.players[0];
st.players[0].location = 'oa_88001_88020';
st.players[0].resources = 0;
SC().hooks.testResolved(st, { inv: st.players[0], stat: 'int', success: true, successBy: 2 });
eq('会计室调查超 2 点得 2 资源', st.players[0].resources, 2);
SC().hooks.testResolved(st, { inv: st.players[0], stat: 'int', success: true, successBy: 3 });
eq('同回合不重复触发', st.players[0].resources, 2);

/* 88019 背面：进入老板办公室需每人 2 线索，除非偷到钥匙。 */
st = game();
st.inv = st.players[0];
st.players[0].clues = 1;
ok('老板办公室需共同 2/人线索', !!SC().moveGate(st, st.players[0], st.locations['oa_88001_88018'], st.locations['oa_88001_88019']));
st.players[0].clues = 4;
st.flags.p6Keys = true;
eq('有钥匙可进老板办公室', SC().moveGate(st, st.players[0], st.locations['oa_88001_88018'], st.locations['oa_88001_88019']), null);

/* 88022 强制：遗物室被翻开后，泉源线索全部移入遗物室。 */
st = game();
st.inv = st.players[0];
st.flags.p6WellspringClues = 7;
st.locations['oa_88001_88022'].clues = 1;
SC().hooks.locationRevealed(st, { location: st.locations['oa_88001_88022'] });
eq('泉源 7 线索移入遗物室', st.locations['oa_88001_88022'].clues, 8);
eq('泉源线索清零', Number(st.flags.p6WellspringClues) || 0, 0);

/* 88048 次元暗影爬行者：连续两次同类型行动 → 移动一步；每回合一次。 */
st = game();
st.inv = st.players[0];
st.players[0].location = 'oa_88001_88011';
const sham = H.spawnEnemy(st, 'oa_e_88001_88048', 'oa_88001_88010');
eq('爬行者初始在扑克室', sham.location, 'oa_88001_88010');
SC().hooks.actionPerformed(st, { inv: st.players[0], type: 'investigate' });
eq('只做一次同类行动不移动', sham.location, 'oa_88001_88010');
SC().hooks.actionPerformed(st, { inv: st.players[0], type: 'investigate' });
ok('连续两次同类行动后靠近一步', sham.location !== 'oa_88001_88010');
const shamAt = sham.location;
SC().hooks.actionPerformed(st, { inv: st.players[0], type: 'fight' });
SC().hooks.actionPerformed(st, { inv: st.players[0], type: 'fight' });
eq('同回合不会再次触发强制移动', sham.location, shamAt);
eq('同回合换阶段也不再触发（每回合一次）', (function () {
  st.phase = 'enemy';
  SC().hooks.actionPerformed(st, { inv: st.players[0], type: 'evade' });
  SC().hooks.actionPerformed(st, { inv: st.players[0], type: 'evade' });
  return sham.location !== shamAt ? 'moved' : 'stay';
})(), 'stay');
st.round = Number(st.round) + 1;
eq('下一回合可再次触发', (function () {
  SC().hooks.actionPerformed(st, { inv: st.players[0], type: 'investigate' });
  SC().hooks.actionPerformed(st, { inv: st.players[0], type: 'investigate' });
  return sham.location !== shamAt ? 'moved' : 'stay';
})(), 'moved');

/* ---------- 第十六批：藏匿资产与三张「命运的恶意」 ---------- */
const assetId = Object.keys(E.CARDS).filter((k) => E.CARDS[k].type === 'asset')[0];

/* 88009 平静大厅：藏匿资产每回合一次（不是每轮一次），并记下面朝下状态。 */
let ps = game1(2);
const stashAb = SC().locationAbilitiesFor(ps, ps.locations['oa_88001_88009'], ps.players[0]).filter((a) => /藏进赌场大厅/.test(a.label))[0];
ok('平静大厅提供藏匿资产行动', !!stashAb);
ps.players[0].assets = [];
ps.players[0].hand = [assetId];
ps.players[0].p6fStashTurn = null;
ps.active = 0;
stashAb.use(ps, ps.players[0]);
eq('藏匿后进入大厅底下记录', (ps.flags.p6Stash || []).length, 1);
eq('记录为面朝下', ps.flags.p6Stash[0].faceDown, true);
eq('同回合不能重复藏匿', stashAb.can(ps, ps.players[0]), '本回合已藏过');
ps.active = 1;
ps.players[0].hand = [assetId];
eq('同轮另一位调查员的回合可再藏匿', stashAb.can(ps, ps.players[0]), null);
ps.players[0].assets = [];
ps.players[0].hand = [];
eq('没有资产时不可藏匿', stashAb.can(ps, ps.players[0]), '没有可藏的资产');

/* 第一部分结算：盯梢的每点线索三选一（警戒 / 角色翻面 / 取回藏匿资产）。 */
let pr = game1();
pr.players.forEach((p) => { p.resigned = true; });
pr.flags.p6Part1Done = false;
pr.flags.p6Stash = [{ owner: pr.players[0].id, card: assetId, faceDown: true }];
const stakeObj = pr.storyAssets.filter((a) => a.key === 'p6Stakeout')[0];
stakeObj.clues = 2;
pr.players[0].hand = [];
SC().enterPart2(pr);
eq('盯梢结算弹出选择', pr.pendingChoice && pr.pendingChoice.data.kind, 'p6fPlan');
eq('三选一：警戒 / 角色 / 藏匿资产', pr.pendingChoice.options.length, 3);
SC().hooks.choiceResolved(pr, { choice: 'p6plan:stash', data: pr.pendingChoice.data });
if (pr.choiceQueue && pr.choiceQueue.length) pr.pendingChoice = pr.choiceQueue.shift();
eq('取回藏匿资产回到主人手牌', pr.players[0].hand.indexOf(assetId) >= 0, true);
eq('藏匿记录清空', (pr.flags.p6Stash || []).length, 0);
eq('消耗 1 点线索', pr.flags.p6PlanLeft, 1);
eq('继续弹出下一点线索的选择', pr.pendingChoice && pr.pendingChoice.data.kind, 'p6fPlan');
SC().hooks.choiceResolved(pr, { choice: 'p6plan:role', data: pr.pendingChoice.data });
if (pr.choiceQueue && pr.choiceQueue.length) pr.pendingChoice = pr.choiceQueue.shift();
eq('角色翻面弹出角色列表', pr.pendingChoice && pr.pendingChoice.data.kind, 'p6fPlanRole');
const rolePick = pr.pendingChoice.options[0].key;
SC().hooks.choiceResolved(pr, { choice: rolePick, data: pr.pendingChoice.data });
eq('角色卡翻到已习练面', (pr.players[0].p6PracticedRoles || []).length, 1);
const practInst = (pr.players[0].assetInstances || []).filter((a) => a.practiced)[0];
ok('角色实例标记已习练', !!practInst && /已习练/.test(String(practInst.traits)));
eq('线索用尽后进入第二部分', pr.flags.p6PlanDone, true);
eq('盯梢翻到劫案面', (pr.storyAssets.filter((a) => a.key === 'p6Heist')[0] || {}).cardId, '88023b');
eq('未取回的藏匿不留到第二部分', (pr.flags.p6Stash || []).length, 0);

/* 四张角色卡的已习练面已注册，且能力数值按官方放宽。 */
eq('已习练角色卡注册', ['88028b', '88029b', '88030b', '88031b'].map((id) => !!(E.CARDS[id] && /已习练/.test(E.CARDS[id].traits))).join(','), 'true,true,true,true');
ok('面孔已习练面难度 2 且可谈判相邻地点', /（2）/.test(E.CARDS['88028b'].text) && /相邻地点/.test(E.CARDS['88028b'].text));
ok('盗贼已习练面扩到 2 个地点', /2 个地点以内/.test(E.CARDS['88030b'].text));
ok('骗子已习练面可改两张图标', /至多两张/.test(E.CARDS['88031b'].text));

/* 88025 灯火熄灭：每个地点 1 个伤害标记、+1 隐匿、地点能力额外行动或恐惧。 */
let pl = game();
pl.rng = () => 0;
SC().hooks.agendaAdvanced(pl, { stage: 3 });
eq('灯火熄灭抽取', pl.flags.p6FortuneCard, 'p6fLightsOut');
eq('每个在场地点放 1 个伤害标记', pl.locations['oa_88001_88009b'].damage, 1);
eq('故事卡进场（88025）', (pl.storyAssets.filter((a) => a.key === 'p6LightsOutCard')[0] || {}).cardId, '88025');
eq('老板办公室 X 之上升高 1 隐匿', SC().shroudModifier(pl, pl.players[0], pl.locations['oa_88001_88019'], 3),
  (H.highestAlarm(pl, 'oa_88001_88019') || 0) + 1);
pl.players[0].actions = 3;
eq('停电地点能力额外 1 行动', SC().locationActionCost(pl, pl.players[0], pl.locations['oa_88001_88009b'], { cost: 1 }), 1);
pl.players[0].actions = 1;
const hBefore = Number(pl.players[0].horror) || 0;
eq('行动不够改为不额外扣行动', SC().locationActionCost(pl, pl.players[0], pl.locations['oa_88001_88009b'], { cost: 1 }), 0);
eq('改为承受 1 点恐惧', Number(pl.players[0].horror) - hBefore, 1);
eq('恢复主厅供电后灯光回来', (function () {
  SC().hooks.choiceResolved(pl, { choice: 'public', data: { kind: 'p6fPower' } });
  return pl.locations['oa_88001_88009b'].lightsOut;
})(), false);

/* 88027 私人纠葛：附在老板办公室；有敌人时每回合累积 2 恐惧；在场者花 1/人线索移除。 */
let pe = game();
pe.rng = () => 0.9;
SC().hooks.agendaAdvanced(pe, { stage: 3 });
eq('私人纠葛抽取', pe.flags.p6FortuneCard, 'p6fEntanglement');
ok('私人纠葛附在老板办公室', (pe.storyAssets.filter((a) => a.key === 'p6EntangleCard')[0] || {}).location === 'oa_88001_88019');
const foeAtOwner = H.spawnEnemy(pe, 'oa_e_88001_88036a', 'oa_88001_88019');
SC().hooks.enemyPhaseEnd(pe);
eq('老板办公室有敌人时 +2 恐惧', pe.flags.p6Entangled.horror, 2);
foeAtOwner.health = 0;
SC().hooks.enemyPhaseEnd(pe);
eq('没有敌人时 +1 恐惧', pe.flags.p6Entangled.horror, 3);
pe.players[0].location = 'oa_88001_88019';
pe.players[0].clues = 3;
const entAb = SC().locationAbilitiesFor(pe, pe.locations['oa_88001_88019'], pe.players[0]).filter((a) => /私人纠葛/.test(a.label))[0];
ok('老板办公室提供营救行动', !!entAb);
entAb.use(pe, pe.players[0]);
eq('营救后移除私人纠葛', pe.flags.p6Entangled.on, false);
eq('花掉 1/人线索', pe.players[0].clues, 2);
eq('故事卡移出游戏', (pe.storyAssets || []).some((a) => a.key === 'p6EntangleCard'), false);

console.log('\n88001 审计专项: ' + pass + ' passed / ' + fail + ' failed');
process.exit(fail ? 1 : 0);
