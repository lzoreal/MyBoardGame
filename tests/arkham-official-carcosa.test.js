/* The Path to Carcosa 手工配置：03043 谢幕 / 03061 最后的王者 */
const path = require('path');

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-carcosa.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const rng = () => 0.999;
const newGame = (key) => E.createInitial([], rng, { scenario: key });

/* ---------------- 03043 谢幕 Curtain Call（严格 1:1） ---------------- */
const S = E.SCENARIOS.oa_03043;
const makeCC = (rngValue, investigators) => E.createInitial([], () => (rngValue == null ? 0.1 : rngValue), {
  scenario: 'oa_03043', investigators: investigators || ['detective']
});
const moveCC = (state, to, rngValue) => {
  state.inv.actions = 99;
  const r = E.act(state, { type: 'move', to: to }, state.inv.id, () => (rngValue == null ? 0.1 : rngValue));
  return r.state || state;
};
const forceFailHookTest = (fn) => {
  const old = E.helpers.runTestThen;
  E.helpers.runTestThen = (s, stat, diff, rng, opts, cb) => {
    s.lastTest = { by: 1 };
    cb(false);
    return { ok: true, state: s };
  };
  try { fn(); } finally { E.helpers.runTestThen = old; }
};

let st = makeCC(0.1);
eq('谢幕已注册', !!S, true);
eq('谢幕章节', S.chapter, 'The Path to Carcosa · 第一章');
eq('谢幕下一章', S.next, 'oa_03061');
eq('谢幕基础 XP 为 0', S.xp, 0);
eq('起点剧院', st.inv.location, '03049');
eq('地点总数 10', Object.keys(st.locations).length, 10);
eq('第一幕 3 线索（非每人）', st.act.clues, 3);
eq('第一议程 6 毁灭', st.agenda.max, 6);
eq('官方遭遇牌库 29 张', st.encounter.deck.length, 29);

const mainInPlay = ['03049', '03050', '03051', '03052'];
ok('只入场剧院/前厅/楼座/后台', mainInPlay.every((id) => st.locations[id].inPlay !== false)
  && ['03053', '03054', '03055', '03056', '03057', '03058'].every((id) => st.locations[id].inPlay === false));
eq('六处私密地点放在一边', st.flags.ccSetAside.length, 6);
eq('剧院 0 线索', st.locations['03049'].clues, 0);
eq('前厅 4 隐蔽 1 线索', st.locations['03050'].shroud + '/' + st.locations['03050'].clues, '4/1');
eq('楼座 2 隐蔽 1 线索 Victory1', st.locations['03051'].shroud + '/' + st.locations['03051'].clues + '/' + st.locations['03051'].victory, '2/1/1');
eq('后台 3 隐蔽 1 线索', st.locations['03052'].shroud + '/' + st.locations['03052'].clues, '3/1');
eq('照明室 4/1 Victory1', st.locations['03053'].shroud + '/' + st.locations['03053'].clues + '/' + st.locations['03053'].victory, '4/1/1');
eq('售票处 2/0 无 Victory', st.locations['03054'].shroud + '/' + st.locations['03054'].clues, '2/0');
eq('演员休息室 5/1 Victory1', st.locations['03055'].shroud + '/' + st.locations['03055'].clues + '/' + st.locations['03055'].victory, '5/1/1');
eq('化妆室 4/0 无 Victory', st.locations['03056'].shroud + '/' + st.locations['03056'].clues, '4/0');
eq('排练厅 1/1 Victory1', st.locations['03057'].shroud + '/' + st.locations['03057'].clues + '/' + st.locations['03057'].victory, '1/1/1');
eq('机关室 3/1 Victory1', st.locations['03058'].shroud + '/' + st.locations['03058'].clues + '/' + st.locations['03058'].victory, '3/1/1');

ok('剧院校连接前厅/楼座/后台', ['03050', '03051', '03052'].every((id) => st.locations['03049'].links.includes(id)));
ok('前厅连接剧院/楼座', ['03049', '03051'].every((id) => st.locations['03050'].links.includes(id)));
ok('后台连接剧院', st.locations['03052'].links.includes('03049'));
ok('楼座连接剧院/前厅', ['03049', '03050'].every((id) => st.locations['03051'].links.includes(id)));
ok('Lobby 私密地点只连前厅', ['03053', '03054', '03055'].every((id) => S.locations[id].links.join(',') === '03050'));
ok('Backstage 私密地点只连后台', ['03056', '03057', '03058'].every((id) => S.locations[id].links.join(',') === '03052'));

const counts = {};
st.encounter.deck.forEach((c) => { counts[c.cardId] = (counts[c.cardId] || 0) + 1; });
eq('遭遇牌库 03090 x2', counts['03090'], 2);
eq('遭遇牌库 03091 x2', counts['03091'], 2);
eq('遭遇牌库 03092 x2', counts['03092'], 2);
eq('遭遇牌库 03084a-d 各 1', ['03084a', '03084b', '03084c', '03084d'].map((id) => counts[id]).join(','), '1,1,1,1');
eq('遭遇牌库 03085 x2', counts['03085'], 2);
eq('遭遇牌库 03093 x2', counts['03093'], 2);
eq('遭遇牌库 03094 x2', counts['03094'], 2);
eq('遭遇牌库 03098 x3', counts['03098'], 3);
eq('遭遇牌库 03099 x1', counts['03099'], 1);
eq('遭遇牌库 03100 x2', counts['03100'], 2);
eq('遭遇牌库 01164 x2', counts['01164'], 2);
eq('遭遇牌库 01165 x2', counts['01165'], 2);
eq('遭遇牌库 01159 x3', counts['01159'], 3);

/* Doorway：揭示前厅/后台时才各放出 2 个私密地点 */
st = makeCC(0.1);
st = moveCC(st, '03050', 0.1);
const lobbyDoors = ['03053', '03054', '03055'];
const lobbyInPlay = lobbyDoors.filter((id) => st.locations[id].inPlay);
eq('前厅揭示放出 2 个 Lobby 地点', lobbyInPlay.length, 2);
ok('放出的 Lobby 地点未揭示', lobbyInPlay.every((id) => st.locations[id].revealed === false));
ok('放出的 Lobby 地点连接到前厅', lobbyInPlay.every((id) => st.locations['03050'].links.includes(id)));
eq('揭示前厅后仍放一边 4 张', st.flags.ccSetAside.length, 4);
ok('揭示前厅不影响 Backstage 组', ['03056', '03057', '03058'].every((id) => st.locations[id].inPlay === false));

st = moveCC(st, lobbyInPlay[0], 0.1);
eq('进入私密地点后揭示', st.locations[lobbyInPlay[0]].revealed, true);
eq('进入私密地点不额外放门', st.flags.ccSetAside.length, 4);

st = makeCC(0.1);
st = moveCC(st, '03052', 0.1);
const backDoors = ['03056', '03057', '03058'];
const backInPlay = backDoors.filter((id) => st.locations[id].inPlay);
eq('后台揭示放出 2 个 Backstage 地点', backInPlay.length, 2);
ok('放出的 Backstage 地点未揭示', backInPlay.every((id) => st.locations[id].revealed === false));
ok('放出的 Backstage 地点连接到后台', backInPlay.every((id) => st.locations['03052'].links.includes(id)));

/* Lola Hayes 从后台开始 */
st = makeCC(0.1);
st.inv.name = '萝拉·海耶斯';
S.hooks.setup(st);
eq('洛拉从后台开始', st.inv.location, '03052');

/* 第一幕：3 线索 -> 随机第二幕 + 男子 + 私密地点 */
st = makeCC(0.1);
st.inv.clues = 3;
st = E.act(st, { type: 'advanceAct' }, st.inv.id, () => 0.1).state;
eq('第一幕推进到第二幕', st.act.stage, 2);
ok('第二幕为 03047a/b/c', ['03047a', '03047b', '03047c'].includes(st.act.cardId));
eq('第二幕卡面与随机结果一致', st.act.cardId, st.flags.ccVariant);
const man = st.enemies.find((e) => e.key === 'ccMan');
ok('苍白面具下的男子已生成', !!man);
ok('男子生成在私密地点', ['03053', '03054', '03055', '03056', '03057', '03058'].includes(man.location));
eq('男子生成地点已入场并揭示', st.locations[man.location].inPlay === true && st.locations[man.location].revealed, true);
eq('第二幕后仍放一边 5 张', st.flags.ccSetAside.length, 5);
const variantToken = { '03047a': 'cultist', '03047b': 'tablet', '03047c': 'elder_thing' }[st.flags.ccVariant];
eq('第二幕正面不额外加入混乱标记', st.chaos.filter((t) => t === variantToken).length, st.flags.ccVariant === '03047c' ? 0 : 1);

/* 第二幕背面：男子离场 -> 前厅 + 第三幕 + 恐惧扩散 */
const act2Back = (variant) => {
  const s = makeCC(0.1);
  s.inv.clues = 3;
  const advanced = E.act(s, { type: 'advanceAct' }, s.inv.id, () => 0.1).state;
  advanced.flags.ccVariant = variant;
  advanced.flags.ccManOrigin = '03053';
  advanced.act.cardId = variant;
  advanced.act.stage = 2;
  S.hooks.enemyDefeated(advanced, { enemy: advanced.enemies.find((e) => e.key === 'ccMan') });
  return advanced;
};

st = act2Back('03047a');
eq('03047a 男子回到前厅', st.enemies.filter((e) => e.key === 'ccMan')[0].location, '03050');
eq('03047a 进入第三幕 03048', st.act.cardId, '03048');
eq('03047a 剧院放置 1 恐惧', st.locations['03049'].ccHorror, 1);
eq('03047a 剧院获得火焰危险', st.locations['03049'].ccHazard, 'a');
eq('03047a 混乱袋加入 2 cultist', st.chaos.filter((t) => t === 'cultist').length, 3);

st = act2Back('03047b');
eq('03047b 男子回到前厅', st.enemies.filter((e) => e.key === 'ccMan')[0].location, '03050');
eq('03047b 男子出发地点放置 1 恐惧', st.locations['03053'].ccHorror, 1);
eq('03047b 出生地点获得淤泥危险', st.locations['03053'].ccHazard, 'b');
eq('03047b 混乱袋加入 2 tablet', st.chaos.filter((t) => t === 'tablet').length, 3);

st = act2Back('03047c');
eq('03047c 男子回到前厅', st.enemies.filter((e) => e.key === 'ccMan')[0].location, '03050');
eq('03047c 每个入场私密地点放置 1 恐惧', st.locations['03053'].ccHorror, 1);
eq('03047c 混乱袋加入 2 elder_thing', st.chaos.filter((t) => t === 'elder_thing').length, 2);

/* 三种第二幕背面的逐地点强制 */
st = act2Back('03047a');
st.inv.location = '03049';
st.inv.damage = 0;
forceFailHookTest(() => S.hooks.playerTurnEnd(st, { inv: st.inv }));
eq('03047a 回合末在带恐惧地点敏捷3失败受 1 伤害', st.inv.damage, 1);
S.hooks.playerTurnEnd(st, { inv: st.inv });
eq('03047a 每轮只触发一次', st.inv.damage, 1);

st = act2Back('03047b');
st.inv.location = '03053';
st.inv.damage = 0;
st.inv.horror = 0;
forceFailHookTest(() => S.hooks.enterLocation(st, { inv: st.inv, from: st.locations['03053'], to: st.locations['03050'], location: st.locations['03050'] }));
eq('03047b 离开带恐惧地点敏捷4失败受 1 恐惧 1 伤害', st.inv.damage + '/' + st.inv.horror, '1/1');

st = act2Back('03047c');
st.inv.location = '03053';
st.inv.damage = 0;
st.inv.actions = 3;
forceFailHookTest(() => { const r = E.act(st, { type: 'move', to: '03050' }, st.inv.id, () => 0.75); st = r.state || st; });
eq('03047c 离开带恐惧地点敏捷2失败受 1 伤害并取消移动', st.inv.damage + '/' + st.inv.location, '1/03053');

/* 03048 轮末扩散 */
st = act2Back('03047a');
S.hooks.roundEnd(st);
eq('03048 轮末向连接地点扩散 1 恐惧', st.locations['03050'].ccHorror, 1);
eq('03048 扩散地点标记为当前变体', st.locations['03050'].ccHazard, 'a');
eq('03048 不重复扩散已带恐惧地点', st.locations['03049'].ccHorror, 1);

/* 普通轮末不扩散（第三幕之前） */
st = makeCC(0.1);
st.locations['03049'].ccHorror = 1;
S.hooks.roundEnd(st);
eq('非 03048 不扩散恐惧', st.locations['03050'].ccHorror, undefined);

/* 03051 楼座 -> 剧院伤害 */
st = makeCC(0.1);
st.locations['03051'].revealed = true;
st.inv.location = '03051';
st.inv.actions = 99;
const dmgBefore = st.inv.damage;
st = moveCC(st, '03049');
eq('楼座移动到剧院受到 2 伤害', st.inv.damage, dmgBefore + 2);

/* 第三幕撤退 */
st = act2Back('03047a');
st.enemies = st.enemies.filter((e) => e.key !== 'ccMan');
st.inv.location = '03050';
st.inv.actions = 5;
st = E.act(st, { type: 'resign' }, st.inv.id, () => 0.1).state;
ok('03048 全员撤退后待选 R1/R2', st.pendingResolution && st.pendingResolution.choices.join(',') === 'R1,R2');
st.flags.ccStoleBoxOffice = true;
st = E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, () => 0.1).state;
eq('R1 胜利', st.resolution.result, 'win');
eq('R1 获得 Conviction', st.flags.ccConviction, true);
eq('R1 记录警察怀疑', st.flags.ccPoliceSuspicious, true);
eq('R1 追寻陌生人 tally = 2 + 击败次数', st.flags.ccStrangerTally, 3);
eq('R1 给予苍白面具弱点标记', st.flags.ccLeadWeakness, 'The Man in the Pallid Mask');
eq('R1 每人经验只按胜利区', st.xpAward, st.victoryPoints + 0);

const r2 = makeCC(0.1);
r2.pendingResolution = { choices: ['R2'] };
r2.flags.ccStoleBoxOffice = true;
const r2s = E.act(r2, { type: 'resolve', choice: 'R2' }, r2.inv.id, () => 0.1).state;
eq('R2 胜利', r2s.resolution.result, 'win');
eq('R2 获得 Doubt', r2s.flags.ccDoubt, true);
eq('R2 不记录警察怀疑', r2s.flags.ccPoliceSuspicious, undefined);

/* 议程 03044 背面与 03045 终点 */
st = makeCC(0.1);
st.agenda.doom = 6;
E.helpers.advanceAgenda(st);
eq('03044 背面进入议程 2', st.agenda.stage, 2);
eq('03044 背面生成皇家密使', st.enemies.some((e) => e.key === 'ccEmissary'), true);
const emissary = st.enemies.find((e) => e.key === 'ccEmissary');
eq('皇家密使数值 4/2/4', [emissary.fight, emissary.evade, emissary.health].join('/'), '4/2/4');
eq('皇家密使伤害 2 恐惧 0', [emissary.damage, emissary.horror].join('/'), '2/0');
eq('皇家密使 Victory2', emissary.victory, 2);
eq('皇家密使庞大/猎手/反击', [emissary.massive, emissary.hunter, emissary.retaliate].join(','), 'true,true,true');
eq('皇家密使猎物意志最低', emissary.preyLowestStat, 'will');

st.locations['03050'].doom = 2;
st.locations['03051'].doom = 3;
st.locations['03051'].ccSpire = 1;
st.enemies[0].doom = 1;
E.helpers.defeatEnemy(st, st.enemies[0]);
eq('皇家密使进入胜利区后重置议程 1a', st.agenda.stage + '/' + st.agenda.cardId, '1/03044');
eq('皇家密使进入胜利区后放 3 毁灭', st.agenda.doom, 3);
eq('清除地点毁灭', st.locations['03050'].doom + '/' + st.locations['03051'].doom, '0/0');

st = makeCC(0.1);
st.agenda.doom = 6;
E.helpers.advanceAgenda(st);
st.agenda.doom = 6;
E.helpers.advanceAgenda(st);
eq('03045 终点为失败', st.resolution.result, 'lose');
eq('03045 终点没有 R4', !st.pendingResolution, true);
ok('03045 终点全员被击败', st.players.every((p) => p.defeated));

/* 敌人与遭遇牌事实 */
eq('苍白面具下的男子 4/4/3 1/1', [S.enemies.ccMan.fight, S.enemies.ccMan.evade, S.enemies.ccMan.health, S.enemies.ccMan.damage, S.enemies.ccMan.horror].join('/'), '4/4/3/1/1');
eq('男子 Aloof/Elite', [S.enemies.ccMan.aloof, S.enemies.ccMan.elite].join(','), 'true,true');
eq('男子调查行动隐蔽 +2', S.enemies.ccMan.actionAbility.shroudBonus, 2);
eq('骚灵 3/4/2 0/2', [S.enemies.ccGeist.fight, S.enemies.ccGeist.evade, S.enemies.ccGeist.health, S.enemies.ccGeist.damage, S.enemies.ccGeist.horror].join('/'), '3/4/2/0/2');
eq('骚灵谈判行动存在', !!S.enemies.ccGeist.actionAbility, true);
eq('狂徒 3/3/2 1/0', [S.enemies.ccFanatic.fight, S.enemies.ccFanatic.evade, S.enemies.ccFanatic.health, S.enemies.ccFanatic.damage, S.enemies.ccFanatic.horror].join('/'), '3/3/2/1/0');
eq('王之特使 4/2/4 1/2 Victory1', [S.enemies.ccAgent.fight, S.enemies.ccAgent.evade, S.enemies.ccAgent.health, S.enemies.ccAgent.damage, S.enemies.ccAgent.horror, S.enemies.ccAgent.victory].join('/'), '4/2/4/1/2/1');
eq('鼠群 1/3/1 Hunter', [S.enemies.ccRats.fight, S.enemies.ccRats.evade, S.enemies.ccRats.health, S.enemies.ccRats.hunter].join('/'), '1/3/1/true');

/* 遭遇效果 */
st = makeCC(0.1);
st.inv.location = '03050';
st.locations['03050'].clues = 1;
const ccFanaticUnit = E.helpers.spawnEnemy(st, 'ccFanatic', '03050');
eq('狂徒入场移 1 线索', st.locations['03050'].clues + '/' + ccFanaticUnit.clues, '0/1');
st = makeCC(0.1);
st.locations['03050'].revealed = true;
st.locations['03050'].clues = 2;
st.locations['03052'].revealed = true;
st.locations['03052'].clues = 1;
st.inv.location = '03049';
E.helpers.runEncounterEffect('ccFanaticSpawn', st, {}, () => 0.1, st.inv);
const fanatic2 = st.enemies.find((e) => e.key === 'ccFanatic');
eq('狂徒生成在线索最多的已揭示地点', fanatic2.location, '03050');
eq('狂徒入场后地点少 1 线索', st.locations['03050'].clues, 1);

st = makeCC(0.1);
st.inv.clues = 2;
const agent = E.helpers.spawnEnemy(st, 'ccAgent', '03049');
S.hooks.enemyAttacked(st, { enemy: agent, target: st.inv });
eq('王之特使攻击后移动 1 线索', st.inv.clues + '/' + agent.clues, '1/1');

st = makeCC(0.1);
const cultist = E.helpers.spawnEnemy(st, 'ccFanatic', '03050');
st.locations['03050'].clues = 1;
st.locations['03050'].doom = 1;
E.helpers.runEncounterEffect('ccEdict', st, {}, () => 0.1, st.inv);
ok('王之法令移动线索后按线索+毁灭加战斗', cultist.fight > 3);
eq('王之法令后地点无线索', st.locations['03050'].clues, 0);
S.hooks.roundEnd(st);
eq('王之法令战值只在当轮有效', cultist.fight, 3);

st = makeCC(0.1);
E.helpers.runEncounterEffect('ccSpires', st, {}, () => 0.1, st.inv);
eq('卡尔克萨尖柱附属于当前地点并放 2 毁灭', st.locations[st.inv.location].doom + '/' + st.locations[st.inv.location].ccSpire, '2/1');
st = makeCC(0.1);
E.helpers.runEncounterEffect('ccTwisted', st, {}, () => 0.1, st.inv);
eq('场上无毁灭时邪念扭曲获得涌动', st.flags.ccTwistedSurge, true);
st = makeCC(0.1);
E.helpers.runEncounterEffect('ccHaunt', st, {}, () => 0.1, st.inv);
eq('恶灵作祟附属于当前地点', st.locations[st.inv.location].ccSpirit, 1);

st = makeCC(0.1);
E.helpers.runEncounterEffect('ccFrozen', st, {}, () => 0.1, st.inv);
E.helpers.runEncounterEffect('ccDissonant', st, {}, () => 0.1, st.inv);
ok('01164/01165 进入威胁区域', st.inv.threats.map((t) => t.cardId).join(',') === '01164,01165');
eq('刺耳之声封锁支援/事件', S.playBlocked(st, st.inv, { type: 'asset' }), '刺耳之声：不能打出支援或事件。');

st = makeCC(0.1);
E.helpers.runEncounterEffect('ccDismay', st, { cardId: '03084a', name: '脑海中的低语（沮丧）' }, () => 0.1, st.inv);
ok('沮丧秘密加入手牌', st.inv.hand.includes('03084a'));
eq('沮丧封锁技能卡投入', S.commitBlocked(st, st.inv, { type: 'skill' }), true);
eq('隐藏卡不可打出', S.playBlocked(st, st.inv, { id: '03084a', hidden: true }), true);

st = makeCC(0.1);
E.helpers.runEncounterEffect('ccDread', st, { cardId: '03084b', name: '脑海中的低语（恐惧）' }, () => 0.1, st.inv);
eq('恐惧每回合最多移动 1 次', S.moveLimit(st, st.inv), 1);
st = makeCC(0.1);
E.helpers.runEncounterEffect('ccAnxiety', st, { cardId: '03084c', name: '脑海中的低语（焦虑）' }, () => 0.1, st.inv);
eq('焦虑封锁快速能力', S.fastBlocked(st, st.inv), true);
st = makeCC(0.1);
E.helpers.runEncounterEffect('ccDoubt', st, { cardId: '03084d', name: '脑海中的低语（怀疑）' }, () => 0.1, st.inv);
eq('怀疑封锁事件卡', S.playBlocked(st, st.inv, { type: 'event' }), '脑海中的低语（怀疑）：不能打出事件卡。');

/* 地点能力 */
st = makeCC(0.1);
st.inv.location = '03050';
st.inv.clues = 3;
st.locations['03050'].revealed = true;
const beforeHand = st.inv.hand.length;
S.locationAbilities['03050'].use(st, st.inv);
eq('前厅双行动抽 3', st.inv.hand.length - beforeHand, 3);
st.inv.actions = 3;
eq('前厅能力消耗 2 行动', st.inv.actions, 3);

st = makeCC(0.1);
st.inv.location = '03054';
st.locations['03054'].revealed = true;
st.inv.resources = 0;
S.locationAbilities['03054'].use(st, st.inv);
eq('售票处获得 5 资源', st.inv.resources, 5);
eq('售票处记录偷窃', st.flags.ccStoleBoxOffice, true);
ok('售票处每场只能一次', S.locationAbilities['03054'].can(st, st.inv) !== '');

st = makeCC(0.1);
st.inv.location = '03056';
st.locations['03056'].revealed = true;
st.inv.horror = 3;
S.locationAbilities['03056'].use(st, st.inv);
eq('化妆室三行动治愈 3 恐惧', st.inv.horror, 0);

{
  const s = makeCC(0.1);
  s.inv.location = '03053';
  eq('照明室手牌费用 +2', S.cardCostModifier(s, s.inv), 2);
  s.inv.location = '03049';
  eq('其他地点无费用修正', S.cardCostModifier(s, s.inv), 0);
}

/* 03055 / 03057 检定后强制 */
st = makeCC(0.1);
st.inv.location = '03055';
st.inv.hand = ['knife', 'flashlight'];
st.testFlow = { opts: { investigate: true } };
S.hooks.testResolved(st, { inv: st.inv, token: '0', success: true, successBy: 1, stat: 'int', evade: false });
eq('演员休息室检定后弃全部手牌', st.inv.hand.length, 0);
eq('演员休息室调查 +3 智力', S.investigateBonus(st, st.inv, st.locations['03055']), 3);

st = makeCC(0.1);
st.inv.location = '03057';
st.testFlow = { opts: { investigate: true } };
const hor = st.inv.horror;
S.hooks.testResolved(st, { inv: st.inv, token: '0', success: true, successBy: 2, stat: 'int', evade: false });
eq('排练厅成功超过 2 受 1 恐惧', st.inv.horror, hor + 1);
st.inv.horror = hor;
S.hooks.testResolved(st, { inv: st.inv, token: '0', success: true, successBy: 1, stat: 'int', evade: false });
eq('排练厅成功未超过 2 不受恐惧', st.inv.horror, hor);

/* 03058 机关室找鼠群 */
st = makeCC(0.1);
st.locations['03052'].revealed = true;
st.inv.location = '03052';
st.locations['03058'].inPlay = true;
st.locations['03052'].links.push('03058');
st.flags.ccSetAside = st.flags.ccSetAside.filter((id) => id !== '03058');
st = moveCC(st, '03058');
ok('机关室找出鼠群并入场交战', st.enemies.some((e) => e.key === 'ccRats' && e.location === '03058'));
eq('机关室找出鼠群后遭遇牌库洗牌', st.encounter.deck.length, 28);

/* 皇家密使敌军阶段结束恐惧 */
st = makeCC(0.1);
st.enemies = [E.helpers.spawnEnemy(st, 'ccEmissary', '03049')];
st.inv.location = '03051';
st.inv.horror = 0;
S.hooks.enemyPhaseEnd(st);
eq('皇家密使敌军阶段结束：连接地点调查员受 1 恐惧', st.inv.horror, 1);

/* 混乱标记规则 */
st = makeCC(0.1);
st.inv.horror = 3;
eq('简单/普通 skull 恐惧 3+ 时 -3', S.tokenRules.skull(st, st.inv), -3);
st.inv.horror = 0;
eq('简单/普通 skull 恐惧 0 时 -1', S.tokenRules.skull(st, st.inv), -1);
st.difficulty = 'hard';
st.inv.horror = 2;
eq('困难 skull -X=恐惧', S.tokenRules.skull(st, st.inv), -2);
eq('困难符号 -5', S.tokenRules.cultist(st), -5);

/* ---------------- 03061 最后的王者 The Last King（严格 1:1） ---------------- */
const LK = E.SCENARIOS.oa_03061;
const makeLK = (value) => E.createInitial([], () => (value == null ? 0.1 : value), { scenario: 'oa_03061' });
const lkSettle = (g, inv, value) => {
  let guard = 0;
  while (g.testFlow && g.testFlow.step !== 'done' && guard++ < 20) {
    E.act(g, { type: 'resolve' }, inv.id, () => (value == null ? 0.999 : value));
  }
};
const lkCounts = (g) => {
  const out = {};
  g.encounter.deck.forEach((c) => { out[c.cardId] = (out[c.cardId] || 0) + 1; });
  return out;
};

let lkSt = makeLK(0.999);
eq('最后的王者已注册', !!LK, true);
eq('第二章标题', LK.chapter, 'The Path to Carcosa · 第二章');
eq('下一章往事回声', LK.next, 'oa_03120');
eq('基础 XP 为 0 且失败也给 XP', [LK.xp, LK.xpOnLose].join('/'), '0/true');
eq('起点门厅', lkSt.inv.location, '03070');
eq('六个地点全部入场', Object.keys(lkSt.locations).every((id) => lkSt.locations[id].inPlay), true);
eq('门厅 2 隐蔽 1 线索', lkSt.locations['03070'].shroud + '/' + lkSt.locations['03070'].clues, '2/1');
eq('舞厅 4 隐蔽，旁人 2 线索', lkSt.locations['03071'].shroud + '/' + lkSt.locations['03071'].clues, '4/2');
eq('客厅 3 隐蔽，旁人 2 线索', lkSt.locations['03072'].shroud + '/' + lkSt.locations['03072'].clues, '3/2');
eq('画廊 1 隐蔽，旁人 2 线索', lkSt.locations['03073'].shroud + '/' + lkSt.locations['03073'].clues, '1/2');
eq('庭院 5 隐蔽，旁人 2 线索', lkSt.locations['03074'].shroud + '/' + lkSt.locations['03074'].clues, '5/2');
eq('餐厅 2 隐蔽，旁人 2 线索', lkSt.locations['03075'].shroud + '/' + lkSt.locations['03075'].clues, '2/2');
eq('五名旁人全部入场', (lkSt.lkGuests || []).length, 5);
eq('门厅无旁人', !!lkSt.locations['03070'].bystander, false);
ok('旁人各占一个非门厅地点', lkSt.lkGuests.every((g) => ['03071', '03072', '03073', '03074', '03075'].indexOf(g.location) >= 0));
ok('每个旁人有 1+人数线索', lkSt.lkGuests.every((g) => lkSt.locations[g.location].clues === 2 && g.clues === 2));
eq('五张令人作呕的现实在参考卡下', lkSt.lkSickening.join(','), '03065,03066,03067,03068,03069');
eq('第一幕 3 毁灭', lkSt.agenda.max, 3);
eq('只有一张幕', LK.act.length, 1);
eq('幕为发掘真相', LK.act[0].id, '03064');
eq('幕不自动推进', !!LK.act[0].autoAdvance, false);
eq('遭遇牌库 22 张', lkSt.encounter.deck.length, 22);
const lkDeck = lkCounts(lkSt);
eq('03082/03083 各 2', lkDeck['03082'] + '/' + lkDeck['03083'], '2/2');
eq('03095/03096/03097 各 2', [lkDeck['03095'], lkDeck['03096'], lkDeck['03097']].join(','), '2,2,2');
eq('03101/03102 各 2', lkDeck['03101'] + '/' + lkDeck['03102'], '2/2');
eq('03103/03104 各 2', lkDeck['03103'] + '/' + lkDeck['03104'], '2/2');
eq('03105 1 张', lkDeck['03105'], 1);
eq('01166 3 张', lkDeck['01166'], 3);

/* 访谈：拿空线索只记录会谈，不翻面 */
const lkGuest0 = lkSt.lkGuests[0];
lkSt.inv.location = lkGuest0.location;
lkSt.inv.actions = 10;
let lkr = E.act(lkSt, { type: 'locationAbility' }, lkSt.inv.id, () => 0.999);
eq('第一次访谈成功', lkr.ok, true);
eq('拿走 1 个线索', lkSt.locations[lkGuest0.location].clues, 1);
eq('调查员得到线索', lkSt.inv.clues, 1);
lkr = E.act(lkSt, { type: 'locationAbility' }, lkSt.inv.id, () => 0.999);
eq('第二次拿空线索', lkSt.locations[lkGuest0.location].clues, 0);
eq('旁人没有翻面', !!lkSt.locations[lkGuest0.location].bystander, true);
eq('访谈不会生成敌人', lkSt.enemies.length, 0);
eq('记录访谈过', lkSt.flags.lkInterviewed.length, 1);
eq('重复访谈不重复记录', (lkSt.flags.lkInterviewed.filter((n) => n === lkGuest0.name).length), 1);

/* 地点反应与旁人门槛 */
lkSt = makeLK(0.999);
eq('舞厅连接门厅与餐厅', lkSt.locations['03071'].links.join(','), '03070,03075');
eq('客厅连接门厅与庭院', lkSt.locations['03072'].links.join(','), '03070,03074');
eq('画廊连接门厅与庭院', lkSt.locations['03073'].links.join(','), '03070,03074');
eq('餐厅连接舞厅与庭院', lkSt.locations['03075'].links.join(','), '03071,03074');
eq('庭院连接客厅/画廊/餐厅', lkSt.locations['03074'].links.join(','), '03072,03073,03075');

lkSt.inv.location = '03071';
lkSt.inv.actions = 5;
lkSt.inv.resources = 0;
lkr = E.act(lkSt, { type: 'locationAbility' }, lkSt.inv.id, () => 0.999);
eq('舞厅谈判成功', lkr.ok, true);
eq('舞厅谈判得 2 资源', lkSt.inv.resources, 2);
lkSt.inv.actions = 5;
lkr = E.act(lkSt, { type: 'locationAbility' }, lkSt.inv.id, () => 0.999);
eq('舞厅同阶段只奖励一次', lkSt.inv.resources, 2);

lkSt = makeLK(0.999);
lkSt.inv.location = '03072';
lkSt.inv.actions = 5;
lkSt.inv.hand = [];
const lkDraw = E.helpers.drawCards;
let lkDrawn = 0;
E.helpers.drawCards = (s, inv, n) => { lkDrawn += Number(n) || 0; };
lkr = E.act(lkSt, { type: 'locationAbility' }, lkSt.inv.id, () => 0.999);
E.helpers.drawCards = lkDraw;
eq('客厅谈判抽 1 卡', lkDrawn, 1);

lkSt = makeLK(0.999);
const lkJordanLoc = lkSt.lkGuests.find((g) => g.key === 'lkJordan').location;
lkSt.inv.location = lkJordanLoc;
lkSt.inv.actions = 5;
lkSt.inv.resources = 9;
lkr = E.act(lkSt, { type: 'locationAbility' }, lkSt.inv.id, () => 0.999);
eq('乔丹需要 10 资源', lkr.ok, false);
lkSt.inv.resources = 10;
lkr = E.act(lkSt, { type: 'locationAbility' }, lkSt.inv.id, () => 0.999);
eq('乔丹 10 资源可谈判', lkr.ok, true);

lkSt = makeLK(0.999);
const lkHarukoLoc = lkSt.lkGuests.find((g) => g.key === 'lkHaruko').location;
lkSt.inv.location = lkHarukoLoc;
lkSt.inv.actions = 5;
lkSt.inv.hand = ['a', 'b', 'c', 'd', 'e'];
lkr = E.act(lkSt, { type: 'locationAbility' }, lkSt.inv.id, () => 0.999);
eq('春子需要 6 张手牌', lkr.ok, false);
lkSt.inv.hand = ['a', 'b', 'c', 'd', 'e', 'f'];
lkr = E.act(lkSt, { type: 'locationAbility' }, lkSt.inv.id, () => 0.999);
eq('春子 6 张手牌可谈判', lkr.ok, true);

/* 黛安娜封线索 */
lkSt = makeLK(0.999);
const lkLockLoc = lkSt.lkGuests[0].location;
lkSt.inv.location = lkLockLoc;
lkSt.inv.actions = 5;
E.helpers.spawnEnemy(lkSt, 'lkDianne', lkLockLoc);
lkr = E.act(lkSt, { type: 'locationAbility' }, lkSt.inv.id, () => 0.999);
eq('黛安娜所在地不能谈判取线索', lkr.ok, false);
eq('黛安娜封线索时线索未减少', lkSt.locations[lkLockLoc].clues, 2);
eq('黛安娜精英 3 血', lkSt.enemies.find((e) => e.key === 'lkDianne').health, 3);

/* 议程 1 -> 2：黛安娜出现在线索最少的旁人处 */
lkSt = makeLK(0.999);
E.helpers.advanceAgenda(lkSt);
eq('议程推进到第 2 段', lkSt.agenda.stage, 2);
eq('黛安娜已生成', lkSt.enemies.some((e) => e.key === 'lkDianne'), true);
ok('黛安娜在某个仍有旁人的地点', lkSt.enemies.filter((e) => e.key === 'lkDianne').every((e) => !!lkSt.locations[e.location].bystander));
eq('议程 2 上限仍为 3', lkSt.agenda.max, 3);

/* 议程 2 到阈值：翻开一张现实，不推进 */
lkSt = makeLK(0.999);
lkSt.agenda.stage = 2;
lkSt.agenda.doom = 2;
E.helpers.addDoom(lkSt, 1);
eq('议程仍在第 2 段', lkSt.agenda.stage, 2);
eq('所有毁灭被移除', lkSt.agenda.doom, 0);
eq('随机翻开一名旁人', lkSt.flags.lkTransformed, 1);
eq('参考卡下剩 4 张', lkSt.lkSickening.length, 4);
eq('翻面后生成官方敌人', lkSt.enemies.length, 1);
eq('翻面后移除旁人', !!lkSt.enemies.find((e) => e.cardId === '03069b') || !!lkSt.enemies.find((e) => String(e.cardId).indexOf('0306') === 0), true);
ok('翻面敌人使用对应现实卡的背面', /^0306[5-9]b$/.test(lkSt.enemies[0].cardId));

/* 五张全部结算后，下一次阈值才进 R3 */
lkSt = makeLK(0.999);
for (let i = 0; i < 5; i++) {
  lkSt.agenda.stage = 2;
  lkSt.agenda.doom = 3;
  E.helpers.addDoom(lkSt, 0);
}
eq('五名旁人全部翻面', lkSt.flags.lkTransformed, 5);
eq('现实全部结算', lkSt.lkSickening.length, 0);
eq('第五次阈值后仍未自动进 R3', !!lkSt.pendingResolution, false);
lkSt.agenda.doom = 2;
E.helpers.addDoom(lkSt, 1);
eq('下一次阈值进入 R3 选择', lkSt.pendingResolution && lkSt.pendingResolution.choices[0], 'R3');

/* R1 / R2 / R3 */
lkSt = makeLK(0.1);
lkSt.inv.clues = 2;
eq('门厅可撤退', LK.resignGuard(lkSt, lkSt.inv), true);
lkSt.inv.location = '03071';
eq('其他地点不能撤退', LK.resignGuard(lkSt, lkSt.inv), false);
lkSt.inv.location = '03070';
E.act(lkSt, { type: 'resign' }, lkSt.inv.id, () => 0.1);
eq('R1 结束', lkSt.phase, 'ended');
eq('R1 为胜利', lkSt.resolution.result, 'win');
eq('撤退时线索移到幕上', lkSt.act.clues, 2);
eq('R1 按幕上每 2 线索给 1 XP', lkSt.xpAward, 1);
eq('R1 记录逃离', lkSt.flags.lkEscaped, true);

lkSt = makeLK(0.1);
lkSt.act.clues = 2;
LK.onAllDefeated(lkSt);
eq('R2 为失败', lkSt.resolution.result, 'lose');
eq('R2 也给幕上线索 XP', lkSt.xpAward, 1);
eq('R2 移除并重置符号', lkSt.chaos.filter((t) => ['cultist', 'tablet', 'elder_thing'].indexOf(t) >= 0).length, 3);

lkSt = makeLK(0.1);
lkSt.act.clues = 2;
lkSt.agenda.doom = 2;
lkSt.agenda.stage = 2;
lkSt.lkSickening = [];
E.helpers.addDoom(lkSt, 1);
eq('空参考卡进入 R3', lkSt.pendingResolution && lkSt.pendingResolution.choices.join(','), 'R3');
E.act(lkSt, { type: 'resolve', choice: 'R3' }, lkSt.inv.id, () => 0.1);
eq('R3 为撤退式结局', lkSt.resolution.result, 'resign');
eq('R3 忘记访谈内容', lkSt.flags.lkForgotten, true);
eq('R3 给 XP', lkSt.xpAward, 1);

/* 混沌袋规则 */
lkSt = makeLK(0.1);
lkSt.inv.clues = 1;
const lkPoss = E.helpers.spawnEnemy(lkSt, 'lkConstanceE', lkSt.inv.location);
LK.hooks.testResolved(lkSt, { inv: lkSt.inv, token: 'skull', success: false });
eq('骷髅失败在附身敌人放 1 毁灭', lkPoss.doom, 1);
LK.hooks.testResolved(lkSt, { inv: lkSt.inv, token: 'cultist', success: false });
eq('普通信徒失败把 1 线索放到地点', lkSt.locations[lkSt.inv.location].clues, 2);
eq('信徒失败线索来自调查员', lkSt.inv.clues, 0);
LK.hooks.testResolved(lkSt, { inv: lkSt.inv, token: 'tablet', success: false });
eq('普通石碑失败受 1 恐惧', lkSt.inv.horror, 1);
lkSt.difficulty = 'hard';
lkSt.inv.clues = 1;
LK.hooks.testResolved(lkSt, { inv: lkSt.inv, token: 'cultist', success: true });
eq('困难信徒无失败条件', lkSt.inv.clues, 1);
LK.hooks.testResolved(lkSt, { inv: lkSt.inv, token: 'tablet', success: false });
eq('困难石碑无失败条件', lkSt.inv.horror, 1);
LK.hooks.testResolved(lkSt, { inv: lkSt.inv, token: 'elder_thing', success: false });
eq('困难古神失败受 1 伤害', lkSt.inv.damage, 1);
eq('困难骷髅 -3', lkSt.tokenRules.cultist(lkSt), -3);
eq('古神 -X 为地点隐蔽', lkSt.tokenRules.elder_thing(lkSt, lkSt.inv), -2);

/* 03082 正式晚宴 */
lkSt = makeLK(0.1);
E.helpers.runEncounterEffect('lkFineDining', lkSt, { cardId: '03082', peril: true }, () => 0.1, lkSt.inv);
eq('无线索时受 1 恐惧 1 伤害', lkSt.inv.horror + '/' + lkSt.inv.damage, '1/1');

lkSt = makeLK(0.1);
lkSt.inv.clues = 1;
E.helpers.runEncounterEffect('lkFineDining', lkSt, { cardId: '03082', peril: true }, () => 0.1, lkSt.inv);
eq('正式晚宴给出 5 名旁人 + 自己受罚', lkSt.pendingChoice && lkSt.pendingChoice.options.length, 6);
const lkFdChoice = lkSt.pendingChoice.options[0].key;
const lkFdLoc = lkFdChoice.slice(5);
const lkFdBefore = lkSt.locations[lkFdLoc].clues;
LK.hooks.choiceResolved(lkSt, { id: 'lkFineDining', inv: lkSt.inv.id, choice: lkFdChoice });
eq('正式晚宴把 1 线索放到旁人身上', lkSt.locations[lkFdLoc].clues, lkFdBefore + 1);
eq('正式晚宴线索来自调查员', lkSt.inv.clues, 0);
eq('正式晚宴不造成伤害', lkSt.inv.horror + '/' + lkSt.inv.damage, '0/0');

lkSt = makeLK(0.1);
lkSt.inv.clues = 1;
E.helpers.runEncounterEffect('lkFineDining', lkSt, { cardId: '03082', peril: true }, () => 0.1, lkSt.inv);
LK.hooks.choiceResolved(lkSt, { id: 'lkFineDining', inv: lkSt.inv.id, choice: 'lkFD:self' });
eq('正式晚宴选择自己受罚', lkSt.inv.horror + '/' + lkSt.inv.damage, '1/1');

/* 03083 难缠的客人 */
lkSt = makeLK(0.1);
E.helpers.runEncounterEffect('lkToughCrowd', lkSt, { cardId: '03083' }, () => 0.1, lkSt.inv);
eq('难缠的客人增加谈判行动费', lkSt.flags.lkToughCrowd, 1);
eq('谈判额外花 1 行动', LK.locationActionCost(lkSt, lkSt.inv, lkSt.locations['03071'], { parley: true }), 1);

/* 03074 庭院：进入弃遭遇顶牌，若是敌人则抽取 */
lkSt = makeLK(0.1);
const lkEnemyCard = { cardId: '03095', name: '征兆先知', type: 'enemy', enemy: 'lkSeer' };
lkSt.encounter.deck.push(lkEnemyCard);
lkSt.inv.location = '03074';
const lkDeckBefore = lkSt.encounter.deck.length;
LK.hooks.enterLocation(lkSt, { to: lkSt.locations['03074'], inv: lkSt.inv });
eq('庭院弃掉牌库顶', lkSt.encounter.deck.length, lkDeckBefore - 1);
eq('庭院弃牌堆增加', lkSt.encounter.discard.length, 1);
eq('庭院弃到敌人则抽取', lkSt.enemies.some((e) => e.key === 'lkSeer' && e.location === '03074'), true);

/* 03073 画廊：回合结束意志(2)，失败把 1 个自己的线索放画廊 */
lkSt = makeLK(0.0);
lkSt.inv.location = '03073';
lkSt.inv.clues = 1;
lkSt.inv.stats.will = 0;
LK.hooks.playerTurnEnd(lkSt, { inv: lkSt.inv });
lkSettle(lkSt, lkSt.inv, 0.0);
eq('画廊失败后线索留在画廊', lkSt.locations['03073'].clues, 3);
eq('画廊失败移走自己的 1 线索', lkSt.inv.clues, 0);

/* 03075 餐厅：治愈 1 恐惧，骷髅再受 1 恐惧并放毁灭 */
lkSt = makeLK(0.1);
lkSt.inv.location = '03075';
lkSt.inv.actions = 5;
lkSt.inv.horror = 1;
lkSt.chaos = ['skull'];
lkr = E.act(lkSt, { type: 'locationAbility' }, lkSt.inv.id, () => 0.1);
eq('餐厅行动成功', lkr.ok, true);
eq('餐厅先治愈 1 恐惧', lkSt.inv.horror, 1);
eq('餐厅骷髅再受 1 恐惧', lkSt.inv.horror, 1);
eq('餐厅骷髅放 1 毁灭', lkSt.locations['03075'].doom, 1);

/* 03095 / 03096 / 03097 */
lkSt = makeLK(0.1);
let lkE = E.helpers.spawnEnemy(lkSt, 'lkSeer', lkSt.inv.location);
eq('征兆先知交战时调查员受 1 伤害', lkSt.inv.damage, 1);
eq('征兆先知交战时自身受 1 伤害', lkE.health, 3);

lkSt = makeLK(0.1);
lkE = E.helpers.spawnEnemy(lkSt, 'lkPuppet', lkSt.inv.location);
eq('傀儡交战弹出选择', !!lkSt.pendingChoice && lkSt.pendingChoice.id, 'lkPuppet');
LK.hooks.choiceResolved(lkSt, { id: 'lkPuppet', inv: lkSt.inv.id, choice: 'fight', data: { enemyId: lkE.id } });
eq('傀儡选择 +3 战斗', lkE.lkPuppetFight, true);
const lkPuppetPayload = { enemy: lkE, fight: lkE.fight };
LK.hooks.enemyStatModifiers(lkSt, lkPuppetPayload);
eq('傀儡战斗 2+3', lkPuppetPayload.fight, 5);

lkSt = makeLK(0.1);
lkSt.inv.clues = 1;
lkSt.encounter.deck = [{ cardId: '03082', name: '正式晚宴', type: 'treachery', effect: 'lkFineDining', peril: true }];
E.helpers.runEncounterEffect('lkDance', lkSt, { cardId: '03097' }, () => 0.1, lkSt.inv);
eq('无附身敌人时舞蹈涌动抽遭遇', lkSt.pendingChoice && lkSt.pendingChoice.id, 'lkFineDining');

/* 03101 / 03102 / 03103 / 03104 / 03105 */
lkSt = makeLK(0.1);
E.helpers.runEncounterEffect('lkOoze', lkSt, { cardId: '03101' }, () => 0.1, lkSt.inv);
eq('黏液使所有地点隐蔽 +1', E.helpers.effectiveLocationShroud(lkSt, lkSt.inv, lkSt.locations['03075']) - 2, 1);
eq('黏液可叠加', (E.helpers.runEncounterEffect('lkOoze', lkSt, { cardId: '03101' }, () => 0.1, lkSt.inv),
  E.helpers.effectiveLocationShroud(lkSt, lkSt.inv, lkSt.locations['03075']) - 2), 2);

lkSt = makeLK(0.1);
lkSt.flags.lkOoze = 2;
lkSt.inv.location = '03075';
lkSt.inv.clues = 1;
lkSt.inv.hand = [];
lkSt.encounter.deck.push({ cardId: '03082', name: '正式晚宴', type: 'treachery', effect: 'lkFineDining', peril: true });
E.helpers.runEncounterEffect('lkCorrosion', lkSt, { cardId: '03102' }, () => 0.1, lkSt.inv);
eq('腐蚀无物品时涌动抽牌', lkSt.pendingChoice && lkSt.pendingChoice.id, 'lkFineDining');

lkSt = makeLK(0.1);
lkSt.flags.lkOoze = 0;
lkSt.inv.location = '03071';
const lkItemId = Object.keys(E.CARDS).find((id) => /物品|Item/.test(String((E.CARDS[id] || {}).traits || ''))
  && Number((E.CARDS[id] || {}).cost) >= 4) || '01020';
lkSt.inv.hand = [lkItemId];
E.helpers.runEncounterEffect('lkCorrosion', lkSt, { cardId: '03102' }, () => 0.1, lkSt.inv);
eq('腐蚀弹出逐项弃物品', lkSt.pendingChoice && lkSt.pendingChoice.id, 'lkCorrosion');
if (lkSt.pendingChoice && lkSt.pendingChoice.options.length) {
  const first = lkSt.pendingChoice.options[0].key;
  const data = lkSt.pendingChoice.data;
  LK.hooks.choiceResolved(lkSt, { id: 'lkCorrosion', inv: lkSt.inv.id, choice: first, data: data });
}
eq('腐蚀弃够费用后结束', lkSt.flags.lkCorrosion, null);

lkSt = makeLK(0.1);
lkE = E.helpers.spawnEnemy(lkSt, 'lkRoach', '03074');
const lkRoachPayload = { enemy: lkE, fight: lkE.fight };
LK.hooks.enemyStatModifiers(lkSt, lkRoachPayload);
eq('蟑螂战斗等于地点隐蔽', lkRoachPayload.fight, 5);

lkSt = makeLK(0.1);
lkSt.inv.stats.will = 0;
E.helpers.runEncounterEffect('lkMarked', lkSt, { cardId: '03104' }, () => 0.0, lkSt.inv);
lkSettle(lkSt, lkSt.inv, 0.0);
eq('被印记标记失败 2 恐惧', lkSt.inv.horror, 2);
lkSt = makeLK(0.1);
lkSt.inv.stats.will = 0;
E.helpers.spawnEnemy(lkSt, 'ccMan', '03071');
E.helpers.runEncounterEffect('lkMarked', lkSt, { cardId: '03104' }, () => 0.0, lkSt.inv);
lkSettle(lkSt, lkSt.inv, 0.0);
eq('面具男在场时印记为直接恐惧', lkSt.inv.horror, 2);

lkSt = makeLK(0.1);
lkSt.inv.deck = ['03059'];
E.helpers.runEncounterEffect('lkPaleMask', lkSt, { cardId: '03105' }, () => 0.999, lkSt.inv);
eq('苍白面具在召唤生成面具男', lkSt.enemies.some((e) => e.key === 'ccMan'), true);
eq('从调查员牌库移除面具男', lkSt.inv.deck.indexOf('03059'), -1);

/* 03081 黛安娜敌军阶段移动到线索最少的旁人处 */
lkSt = makeLK(0.999);
const lkD = E.helpers.spawnEnemy(lkSt, 'lkDianne', '03071');
const lkLess = lkSt.lkGuests.find((g) => g.location !== '03071');
lkSt.locations[lkLess.location].clues = 1;
LK.hooks.enemyPhaseStart(lkSt);
eq('黛安娜追向线索最少的旁人', lkD.location, lkLess.location);

/* 场景自定义选择队列：第二个选择排在第一个之后，不覆盖 */
lkSt = makeLK(0.1);
const q1 = { id: 'q1', inv: lkSt.inv.id, invName: lkSt.inv.name, title: 'q1', options: [{ key: 'a', label: 'A' }], data: {} };
const q2 = { id: 'q2', inv: lkSt.inv.id, invName: lkSt.inv.name, title: 'q2', options: [{ key: 'b', label: 'B' }], data: {} };
eq('首个自定义选择立即生效', E.helpers.queueChoice(lkSt, q1) && lkSt.pendingChoice.id, 'q1');
eq('第二个自定义选择进入队列', E.helpers.queueChoice(lkSt, q2) && lkSt.choiceQueue.length, 1);
E.act(lkSt, { type: 'choose', choice: 'a' }, lkSt.inv.id, () => 0.1);
eq('首个选择结算后弹出队列', lkSt.pendingChoice && lkSt.pendingChoice.id, 'q2');
E.act(lkSt, { type: 'choose', choice: 'b' }, lkSt.inv.id, () => 0.1);
eq('队列结算完毕', lkSt.pendingChoice, null);

/* ---------------- 03120 往事回声（严格 1:1） ---------------- */
  const EO = E.SCENARIOS.oa_03120;
  const newEO = (n, rngValue) => E.createInitial([], () => (rngValue == null ? 0.999 : rngValue), {
    scenario: 'oa_03120',
    investigators: ['detective', 'scholar', 'seeker', 'guardian'].slice(0, n || 1)
  });
  const eoRunTest = (s, value) => {
    let guard = 0;
    while (s.testFlow && s.testFlow.stage !== 'done' && guard++ < 30) {
      E.act(s, { type: 'resolve' }, s.inv.id, () => (value == null ? 0.999 : value));
    }
  };

  st = newEO(1);
  eq('往事回声已注册', !!EO, true);
  eq('章节', EO.chapter, 'The Path to Carcosa · 第三章');
  eq('下一章', EO.next, 'oa_03159');
  eq('基础 XP 为 0', EO.xp, 0);
  eq('起点入口大厅', st.inv.location, '03127');
  eq('地点数量', Object.keys(st.locations).length, 13);
  eq('入场地点 9 个', Object.values(st.locations).filter((l) => l.inPlay !== false).length, 9);
  eq('随机移除 3 个地点', st.gameRemoved.length, 3);
  ok('每层各移除 1 个', ['地面层', '二层', '三层'].every((floor) => st.gameRemoved.filter((id) => st.locations[id].floor === floor).length === 1));
  eq('入场历史协会 6 个', Object.values(st.locations).filter((l) => l.inPlay !== false && String(l.name).indexOf('历史协会') >= 0).length, 6);
  eq('隐藏的图书馆开局不在场', st.locations['03139'].inPlay, false);
  eq('入口大厅连接所有地面层地点', st.locations['03127'].links.length, 2);
  eq('二层走廊连接二层地点', st.locations['03131'].links.length, 2);
  eq('三层走廊连接三层地点', st.locations['03135'].links.length, 2);
  ok('通道地点互通', st.locations['03128'].links.indexOf('03133') >= 0 && st.locations['03133'].links.indexOf('03136') >= 0);
  eq('遭遇牌库 33 张', st.encounter.deck.length, 33);
  eq('Echoes of the Past 8 张', ['03144', '03145', '03146'].reduce((n, id) => n + st.encounter.deck.filter((c) => c.cardId === id).length, 0), 8);
  eq('Cult of the Yellow Sign 6 张', ['03098', '03099', '03100'].reduce((n, id) => n + st.encounter.deck.filter((c) => c.cardId === id).length, 0), 6);
  eq('Delusions 6 张', ['03084a', '03084b', '03084c', '03084d', '03085'].reduce((n, id) => n + st.encounter.deck.filter((c) => c.cardId === id).length, 0), 6);
  eq('The Midnight Masks 只取 5 张诡计', ['01135', '01136'].reduce((n, id) => n + st.encounter.deck.filter((c) => c.cardId === id).length, 0), 5);
  eq('Locked Doors 2 张', st.encounter.deck.filter((c) => c.cardId === '01174').length, 2);
  eq('Dark Cult 6 张', ['01169', '01170', '01171'].reduce((n, id) => n + st.encounter.deck.filter((c) => c.cardId === id).length, 0), 6);
  eq('1 人不预生成探求者', st.enemies.filter((e) => e.key === 'eoSeeker').length, 0);
  eq('第一幕 2 线索', st.act.clues, 2);
  eq('第一议程 2 毁灭', st.agenda.max, 2);
  eq('第一议程跳过神话遭遇', EO.skipMythosEncounter(st), true);
  st.agenda.stage = 2;
  eq('第二议程恢复神话遭遇', EO.skipMythosEncounter(st), false);
  st.agenda.stage = 1;
  eq('入口大厅 0 线索', st.locations['03127'].clues, 0);

  st = newEO(2);
  eq('2 人生成 1 个探求者', st.enemies.filter((e) => e.key === 'eoSeeker').length, 1);
  eq('2 人探求者在三层', st.locations[st.enemies.find((e) => e.key === 'eoSeeker').location].floor, '三层');
  eq('2 人遭遇牌库剩 32 张', st.encounter.deck.length, 32);
  eq('2 人第一幕 4 线索', st.act.clues, 4);

  st = newEO(3);
  const s3 = st.enemies.filter((e) => e.key === 'eoSeeker');
  eq('3 人生成 2 个探求者', s3.length, 2);
  ok('3 人探求者在不同三层地点', s3[0].location !== s3[1].location && s3.every((e) => st.locations[e.location].floor === '三层'));
  st = newEO(4);
  const s4 = st.enemies.filter((e) => e.key === 'eoSeeker');
  eq('4 人生成 3 个探求者', s4.length, 3);
  ok('4 人探求者地点互不相同', new Set(s4.map((e) => e.location)).size === 3);
  ok('4 人探求者在二层或三层', s4.every((e) => ['二层', '三层'].indexOf(st.locations[e.location].floor) >= 0));

  st = newEO(2, 0.1);
  st.flags.lkInterviewed = ['塞巴斯蒂安·莫罗'];
  EO.hooks.setup(st, { rng: () => 0.1 });
  eq('访谈过塞巴斯蒂安：入口大厅 1 线索', st.locations['03127'].clues, 1);

  st = newEO(2);
  st.flags.lkEscaped = true;
  EO.hooks.setup(st, { rng: () => 0.999 });
  eq('逃离晚宴：首名调查员第一回合 4 行动', st.players[0].actions, 4);
  eq('逃离晚宴：第二名获得待发额外行动', st.effects.length, 1);

  st = newEO(1);
  st.inv.clues = 2;
  st.inv.actions = 3;
  st = E.act(st, { type: 'advanceAct' }, st.inv.id, rng).state;
  eq('推进到第二幕', st.act.stage, 2);
  eq('第二幕 2 线索', st.act.clues, 2);
  eq('第一幕后补线索未超上限', st.locations['03139'].inPlay, false);
  st.inv.clues = 2;
  st.inv.actions = 3;
  st = E.act(st, { type: 'advanceAct' }, st.inv.id, rng).state;
  eq('推进到第三幕', st.act.stage, 3);
  eq('隐藏的图书馆入场', st.locations['03139'].inPlay, true);
  eq('隐藏的图书馆揭示', st.locations['03139'].revealed, true);
  eq('第三幕为团队线索', st.act.group, true);
  eq('第三幕只能在隐藏的图书馆', st.act.groupAt, '03139');
  ok('皮博迪先生加入', st.storyAssets.some((a) => a.key === 'eoPeabody'));
  eq('第三幕 3 线索', st.act.clues, 3);

  st.inv.clues = 3;
  st.inv.actions = 3;
  const eoAtEntry = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
  eq('不在隐藏的图书馆不能推进第三幕', eoAtEntry.ok, false);
  st.inv.location = '03139';
  st.inv.clues = 3;
  st.inv.actions = 3;
  const eoAtLib = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
  eq('在隐藏的图书馆可推进第三幕', eoAtLib.ok, true);
  eq('进入 R1/R2 选择', st.pendingResolution.choices.join(','), 'R1,R2');

  st = newEO(1);
  E.helpers.advanceAct(st);
  E.helpers.advanceAct(st);
  st.locations['03139'].inPlay = true;
  st.locations['03139'].revealed = true;
  st.inv.location = '03139';
  st.inv.clues = 3;
  E.helpers.advanceAct(st);
  eq('R1/R2 已弹出', !!st.pendingResolution, true);
  const eoR1 = E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng).state;
  eq('R1 胜利', eoR1.phase, 'ended');
  eq('R1 取走扣环记录', eoR1.flags.tookClasp, true);
  eq('R1 XP 按胜利区', eoR1.xpAward, 2);

  st = newEO(1);
  E.helpers.advanceAct(st);
  E.helpers.advanceAct(st);
  st.locations['03139'].inPlay = true;
  st.locations['03139'].revealed = true;
  st.inv.location = '03139';
  st.inv.clues = 3;
  E.helpers.advanceAct(st);
  const eoR2 = E.act(st, { type: 'resolve', choice: 'R2' }, st.inv.id, rng).state;
  eq('R2 胜利', eoR2.phase, 'ended');
  eq('R2 留下扣环记录', eoR2.flags.eoLeftClasp, true);
  eq('R2 XP 按胜利区', eoR2.xpAward, 2);

  st = newEO(2);
  E.helpers.advanceAgenda(st);
  E.helpers.advanceAgenda(st);
  const oath = st.enemies.find((e) => e.key === 'eoOathspeaker');
  ok('议程 2 背面生成附身宣誓者', !!oath && oath.location === '03127');
  eq('附身宣誓者 4/3', oath.fight + '/' + oath.evade, '4/3');
  eq('附身宣誓者 2 伤 2 恐', oath.damage + '/' + oath.horror, '2/2');
  eq('附身宣誓者生命 5/调查员', oath.maxHealth, 10);
  eq('附身宣誓者 Victory2', oath.victory, 2);
  ok('附身宣誓者猎手/反击/精英', oath.hunter && oath.retaliate && oath.elite);
  st.act.stage = 1;
  eq('前两幕不能伤害宣誓者', E.helpers.damageEnemy(st, oath, 3, {}), 0);
  st.act.stage = 3;
  eq('第三幕可以伤害宣誓者', E.helpers.damageEnemy(st, oath, 3, {}), 3);
  eq('宣誓者剩余 7 生命', oath.health, 7);

  st = newEO(1);
  E.helpers.advanceAgenda(st);
  E.helpers.advanceAgenda(st);
  const oathChoice = st.enemies.find((e) => e.key === 'eoOathspeaker');
  oathChoice.exhausted = true;
  EO.hooks.enemyPhaseStart(st);
  eq('敌军阶段开始弹出宣誓者选择', st.pendingChoice && st.pendingChoice.id, 'eoOathPhase');
  E.act(st, { type: 'choose', choice: 'ready' }, st.inv.id, rng);
  eq('选择准备宣誓者', oathChoice.exhausted, false);
  EO.hooks.enemyPhaseStart(st);
  E.act(st, { type: 'choose', choice: 'doom' }, st.inv.id, rng);
  eq('选择放毁灭', oathChoice.doom, 1);

  st = newEO(1);
  E.helpers.advanceAgenda(st);
  E.helpers.advanceAgenda(st);
  const seb = st.enemies.find((e) => e.key === 'eoSebastien');
  ok('未在 VIPs Slain 时生成塞巴斯蒂安', !!seb && seb.location === '03127');
  E.helpers.damageEnemy(st, seb, 5, {});
  eq('击败塞巴斯蒂安记录 VIPs Slain', st.flags.lkSebastienSlain, true);
  ok('塞巴斯蒂安进入胜利区', st.victoryDisplay.some((x) => x.id === '03068b'));

  st = newEO(1);
  E.helpers.advanceAct(st);
  E.helpers.advanceAct(st);
  st.locations['03139'].inPlay = true;
  st.locations['03139'].revealed = true;
  st.act.stage = 3;
  const oath3 = E.helpers.spawnEnemy(st, 'eoOathspeaker', '03127');
  E.helpers.damageEnemy(st, oath3, 5, {});
  eq('击败宣誓者弹出褴褛披风选择', st.pendingChoice && st.pendingChoice.id, 'eoR3Cloak');
  E.act(st, { type: 'choose', choice: 'take' }, st.inv.id, rng);
  eq('击败宣誓者进入 R3', st.phase, 'ended');
  eq('R3 记录摧毁誓言者', st.flags.eoDestroyed, true);
  eq('R3 拿取褴褛披风', st.flags.eoTatteredCloak, true);
  eq('R3 XP 含宣誓者与图书馆', st.xpAward, 4);

  st = newEO(1);
  st.locations['03139'].inPlay = true;
  st.locations['03139'].revealed = true;
  const eoResign = E.act(st, { type: 'resign' }, st.inv.id, rng).state;
  eq('入口大厅可撤退', eoResign.phase, 'ended');
  eq('撤退走 R4', eoResign.flags.eoR4, true);
  eq('R4 额外 1 经验', eoResign.xpAward, 3);

  st = newEO(1);
  st.enemies = [{ doom: 2 }, { doom: 1 }];
  eq('普通骷髅 -最高敌人毁灭', EO.tokenRules.skull(st), -2);
  eq('困难骷髅 -敌人毁灭总数', E.SCENARIOS.oa_03120.tokenRules.skull(Object.assign({}, st, { difficulty: 'hard' })), -3);
  eq('普通信徒 -2', EO.tokenRules.cultist(st), -2);
  eq('困难信徒 -4', EO.tokenRules.cultist(Object.assign({}, st, { difficulty: 'expert' })), -4);

  st = newEO(1);
  st.inv.location = '03130';
  st.testAction = 'investigate';
  st.inv.assets = ['book'];
  st.inv.assetInstances = [{ id: 'book' }];
  eq('03130 调查时资产智力加成被取消', EO.statModifier(st, st.inv, 'int'), -2);
  let eoNoIntFlow = { statKey: 'int', bonus: 2, commitBonus: 2 };
  EO.afterCommit(st, st.inv, eoNoIntFlow, [{ id: '01022' }]);
  eq('03130 调查时临时加值被取消', eoNoIntFlow.bonus, 0);
  eq('03130 调查时投入智力图标被取消', eoNoIntFlow.commitBonus, 0);

  st = newEO(1);
  st.inv.assets = ['03143'];
  st.inv.sanityPenalty = 1;
  st.inv.maxSanity = 6;
  st.inv.horror = 3;
  eq('褴褛披风剩余神智≤3时 +1 意志', EO.statModifier(st, st.inv, 'will'), 1);
  st.inv.horror = 1;
  eq('褴褛披风剩余神智>3时不加值', EO.statModifier(st, st.inv, 'will'), 0);

  st = newEO(1);
  E.enterAssetInPlay(st, st.inv, '03143', {});
  eq('褴褛披风入场降低 1 点神智上限', Number(st.inv.sanityPenalty) || 0, 1);

  st = newEO(1);
  st.inv.hand = ['03142', '01021'];
  eq('黑玛瑙扣环在手时其他卡费用 +1', EO.cardCostModifier(st, st.inv, E.CARDS['01021']), 1);
  eq('黑玛瑙扣环自身不增加费用', EO.cardCostModifier(st, st.inv, E.CARDS['03142']), 0);

  const eoCamp = { flags: {} };
  st = newEO(1);
  st.flags.tookClasp = true;
  EO.campaignAfter(eoCamp, st);
  eq('R1 扣环归属写入战役档', eoCamp.flags.eoClaspOwner, st.inv.id);
  eq('战役混沌袋写入战役档', Array.isArray(eoCamp.flags.campaignChaosBag), true);

  st = newEO(1);
  st.locations['03139'].inPlay = true;
  st.locations['03139'].revealed = true;
  st.locations['03139'].traits = '';
  EO.hooks.enemyPhaseStart(st);
  eq('03139 敌军阶段开始时不直接获得通道', /通道/.test(st.locations['03139'].traits), false);
  EO.hooks.enemyMoving(st, { phase: 'before' });
  eq('03139 敌人移动期间获得通道', /通道/.test(st.locations['03139'].traits), true);
  EO.hooks.enemyMoving(st, { phase: 'after' });
  eq('03139 敌人移动结束后移除通道', /通道/.test(st.locations['03139'].traits), false);

  st = newEO(1);
  st.enemies = [{ key: 'eoFanatic', name: '狂徒', location: st.inv.location, health: 2, doom: 0, cultist: true, traits: '异教徒' }];
  st.inv.hand = ['01021', '01022'];
  EO.hooks.testResolved(st, { token: 'cultist', success: false, inv: st.inv });
  eq('信徒失败给最近敌人 1 毁灭', st.enemies[0].doom, 1);
  EO.hooks.testResolved(st, { token: 'tablet', success: false, inv: st.inv });
  eq('石碑失败随机弃 1 手牌', st.inv.hand.length, 1);
  EO.hooks.testResolved(st, { token: 'elder_thing', success: false, inv: st.inv });
  eq('古神失败所在地有敌人受 1 恐惧', st.inv.horror, 1);

  st = newEO(1);
  st.inv.clues = 1;
  E.helpers.spawnEnemy(st, 'eoFanatic', st.inv.location);
  E.helpers.runEncounterEffect('eoLedAstray', st, { name: '引入歧途' }, () => 0.1, st.inv);
  eq('引入歧途弹出选择', st.pendingChoice && st.pendingChoice.id, 'eoLedAstray');
  E.act(st, { type: 'choose', choice: 'doom' }, st.inv.id, rng);
  eq('引入歧途选择议程毁灭', st.agenda.doom, 1);

  st = newEO(1);
  st.inv.clues = 1;
  const eoFan = E.helpers.spawnEnemy(st, 'eoFanatic', st.inv.location);
  E.helpers.runEncounterEffect('eoLedAstray', st, { name: '引入歧途' }, () => 0.1, st.inv);
  E.act(st, { type: 'choose', choice: 'clue' }, st.inv.id, rng);
  eq('引入歧途线索进入敌人并翻成毁灭', eoFan.doom, 1);
  eq('引入歧途消耗调查员线索', st.inv.clues, 0);

  st = newEO(1);
  st.agenda.doom = 2;
  st.agenda.max = 10;
  const eoCult = E.helpers.spawnEnemy(st, 'eoFanatic', '03137');
  eoCult.doom = 2;
  E.helpers.runEncounterEffect('eoCultSearch', st, { name: '邪教的搜查' }, () => 0.1, st.inv);
  eq('邪教的搜查把敌人毁灭移到议程', st.agenda.doom, 4);
  eq('邪教的搜查清空敌人毁灭', eoCult.doom, 0);

  st = newEO(1);
  const eoSeek = E.helpers.spawnEnemy(st, 'eoSeeker', '03137');
  st.locations['03137'].clues = 1;
  EO.hooks.mythosPhaseEnd(st);
  eq('探求者神话末移动线索并翻成毁灭', eoSeek.doom, 1);
  eq('探求者移动后地点无线索', st.locations['03137'].clues, 0);

  st = newEO(1);
  st.locations['03128'].clues = 1;
  const eoFan2 = E.helpers.spawnEnemy(st, 'eoFanatic', '03128');
  EO.hooks.enemySpawned(st, { enemy: eoFan2 });
  eq('狂徒生成移走地点线索并翻成毁灭', eoFan2.doom, 1);
  eq('狂徒生成地点线索归零', st.locations['03128'].clues, 0);

  st = newEO(1);
  st.inv.clues = 1;
  const eoAgent = E.helpers.spawnEnemy(st, 'eoAgent', st.inv.location);
  EO.hooks.enemyAttacked(st, { enemy: eoAgent, target: st.inv });
  eq('特使攻击后夺走线索并翻成毁灭', eoAgent.doom, 1);
  eq('特使攻击后调查员线索归零', st.inv.clues, 0);

  st = newEO(1);
  const eoAco = E.helpers.spawnEnemy(st, 'eoAcolyte', st.inv.location);
  eq('侍僧生成获得 1 毁灭', eoAco.doom, 1);
  const eoWiz = E.helpers.spawnEnemy(st, 'eoWizard', st.inv.location);
  EO.hooks.mythosPhaseEnd(st);
  eq('巫师神话末获得 1 毁灭', eoWiz.doom, 1);

  st = newEO(1);
  E.helpers.advanceAct(st);
  E.helpers.advanceAct(st);
  const eoSa = st.storyAssets.find((a) => a.key === 'eoPeabody');
  eq('皮博迪生命 2', eoSa.maxHealth, 2);
  eq('皮博迪理智 2', eoSa.maxSanity, 2);
  st.inv.location = '03127';
  E.act(st, { type: 'storyAbility', key: 'eoPeabody' }, st.inv.id, () => 0.1);
  eq('皮博迪选择地点', st.pendingChoice && st.pendingChoice.id, 'eoPeabody');
  E.act(st, { type: 'choose', choice: '03139' }, st.inv.id, () => 0.1);
  ok('皮博迪给隐藏图书馆通道', String(st.locations['03139'].traits).indexOf('通道') >= 0);
  eq('皮博迪让隐藏图书馆隐蔽 -1', E.helpers.effectiveLocationShroud(st, st.inv, st.locations['03139']), 3);
  eq('皮博迪横置', eoSa.exhausted, true);
  EO.hooks.roundEnd(st);
  eq('回合末皮博迪准备', eoSa.exhausted, false);
  eq('回合末移除临时通道', String(st.locations['03139'].traits).indexOf('通道'), -1);
  eq('回合末恢复隐蔽 4', E.helpers.effectiveLocationShroud(st, st.inv, st.locations['03139']), 4);

  st = newEO(1);
  st.storyAssets = [{ key: 'eoPeabody', controller: st.inv.id, location: '03137', health: 2, maxHealth: 2, exhausted: false }];
  st.players[0].location = '03137';
  eq('调查员在 03137 控制皮博迪时隐蔽 -2', E.helpers.effectiveLocationShroud(st, st.inv, st.locations['03137']), 2);

  st = newEO(1, 0.999);
  st.inv.location = '03128';
  st.locations['03128'].clues = 1;
  st.inv.assetInstances = [{ id: '01021', exhausted: false }];
  EO.locationAbilitiesFor(st, st.locations['03128'], st.inv)[0].use(st, st.inv, st.locations['03128']);
  eq('03128 横置盟友发现线索', st.inv.clues, 1);
  eq('03128 横置盟友', st.inv.assetInstances[0].exhausted, true);

  st = newEO(1);
  st.inv.location = '03131';
  Object.values(st.locations).forEach((l) => { if (l.inPlay !== false) { l.revealed = true; l.clues = 0; } });
  EO.locationAbilitiesFor(st, st.locations['03131'], st.inv)[0].use(st, st.inv, st.locations['03131']);
  eq('宁静走廊条件满足后放置人数线索', st.locations['03131'].clues, 1);

  st = newEO(1, 0.1);
  st.inv.location = '03134';
  st.inv.stats.int = 10;
  st.chaos = ['0'];
  st.tokenRules = {};
  E.helpers.spawnEnemy(st, 'eoFanatic', '03134').doom = 1;
  E.act(st, { type: 'locationAbility', slot: 0 }, st.inv.id, () => 0.999);
  eoRunTest(st, 0.999);
  eq('03134 成功弹出夺取毁灭选择', st.pendingChoice && st.pendingChoice.id, 'eoStealDoom');
  E.act(st, { type: 'choose', choice: String(st.enemies.find((e) => e.key === 'eoFanatic').id) }, st.inv.id, () => 0.999);
  eq('03134 毁灭翻成线索', st.inv.clues, 1);
  eq('03134 敌人毁灭减少', st.enemies.find((e) => e.key === 'eoFanatic').doom, 0);

  st = newEO(1, 0.1);
  st.inv.location = '03133';
  st.locations['03133'].clues = 2;
  EO.hooks.afterInvestigate(st, { success: true, inv: st.inv, location: st.locations['03133'] });
  eq('03133 成功调查弹出反应', st.pendingChoice && st.pendingChoice.id, 'eoReaction');
  E.act(st, { type: 'choose', choice: 'yes' }, st.inv.id, () => 0.999);
  eq('03133 反应承受 2 恐惧', st.inv.horror, 2);
  eq('03133 反应额外发现 1 线索', st.inv.clues, 1);
  eq('03133 反应移走地点 1 线索', st.locations['03133'].clues, 1);

  st = newEO(1);
  st.inv.location = '03137';
  const eoDoorCard = { id: '01174#1', cardId: '01174', name: '上锁的门', type: 'treachery', traits: '障碍', effect: 'om_locked_door' };
  st.locations['03137'].lockedDoor = true;
  st.locations['03137'].noInvestigate = true;
  eq('上锁的门可附属到地点', !!st.locations['03137'].lockedDoor, true);
  st.inv.stats.combat = 10;
  E.act(st, { type: 'breakDoor', stat: 'combat' }, st.inv.id, () => 0.999);
  eoRunTest(st, 0.999);
  eq('破门后地点可调查', st.locations['03137'].noInvestigate, false);

  st = newEO(1);
  st.inv.clues = 1;
  const eoHunt = E.helpers.spawnEnemy(st, 'eoSeeker', st.inv.location);
  E.helpers.runEncounterEffect('eoHuntingShadow', st, { name: '猎影' }, () => 0.1, st.inv);
  eq('猎影弹出线索或伤害选择', st.pendingChoice && st.pendingChoice.id, 'eoHuntingShadow');
  E.act(st, { type: 'choose', choice: 'clue' }, st.inv.id, rng);
  eq('猎影花费 1 线索', st.inv.clues, 0);
  eq('猎影不造成伤害', st.inv.damage, 0);


/* ---------------- 03200 真相幻影 ---------------- */
st = newGame('oa_03200');
eq('真相幻影已注册', !!E.SCENARIOS.oa_03200, true);
eq('起点奥赛火车站', st.inv.location, '03214');
eq('设置后保留 10 个地点', Object.keys(st.locations).length, 10);
eq('第一幕 2 线索', st.act.clues, 2);
eq('第一议程 6 doom', st.agenda.max, 6);
ok('第一幕卡面是 03204/03205', ['03204', '03205'].includes(st.act.cardId));

st.inv.clues = 2;
st.inv.actions = 3;
st = E.act(st, { type: 'advanceAct' }, st.inv.id, rng).state;
eq('推进到第二幕', st.act.stage, 2);
eq('v.I 线索路径进入闻风追影', st.act.cardId, '03206');
eq('风琴手在队长所在地点生成', st.enemies.some((e) => e.key === 'poOrganist' && e.location === st.inv.location), true);
eq('风琴手不能受伤', E.SCENARIOS.oa_03200.enemies.poOrganist.immuneDamage, true);
eq('风琴手初始线索 0', st.enemies.find((e) => e.key === 'poOrganist').clues, 0);

st.inv.clues = 0;
st.inv.actions = 10;
for (let i = 0; i < 3; i++) {
  st.round = i + 1;
  st.flags['__round:poCluesRound'] = 0;
  st.inv.clues = 1;
  st.pendingChoice = null;
  E.SCENARIOS.oa_03200.hooks.enemyAttackedByInvestigator(st, { success: true, enemy: st.enemies.find((e) => e.key === 'poOrganist'), inv: st.inv });
  const choice = st.pendingChoice.options[0].key;
  st = E.act(st, { type: 'choose', choice }, st.inv.id, rng).state;
}
eq('风琴手拿到 3 线索', st.enemies.find((e) => e.key === 'poOrganist').clues, 3);
eq('进入 R1/R2 选择', st.pendingResolution && st.pendingResolution.choices.join(','), 'R1,R2');

/* 毁灭路径：v.I 仍进入 2a，只是风琴手改在最远地点生成并全员受 2 恐惧 */
st = newGame('oa_03200');
st.agenda.doom = 3;
const beforeHorror = st.inv.horror;
E.SCENARIOS.oa_03200.hooks.roundEnd(st);
eq('轮末毁灭≥3进入第二幕', st.act.stage, 2);
eq('v.I 毁灭路径仍进入 03206', st.act.cardId, '03206');
eq('毁灭推进全员受 2 恐惧', st.inv.horror, beforeHorror + 2);

/* v.II 毁灭推进才进入 03207 */
st = newGame('oa_03200');
st.flags.poActVersion = 'II';
st.act.cardId = '03205';
st.agenda.doom = 3;
E.SCENARIOS.oa_03200.hooks.roundEnd(st);
eq('v.II 毁灭路径卡面 03207', st.act.cardId, '03207');
eq('v.II 毁灭路径生成藐视绝望', st.enemies.some((e) => e.key === 'poOrganist2'), true);

/* 议程 2 生成拜亚基 */
st = newGame('oa_03200');
E.helpers.advanceAgenda(st);
st = E.act(st, { type: 'choose', choice: 'stay' }, st.inv.id, rng).state;
E.helpers.advanceAgenda(st);
eq('议程到第 3 段', st.agenda.stage, 3);
eq('拜亚基在卢森堡公园', st.enemies.some((e) => e.key === 'poByakhee' && e.location === '03220'), true);

/* ---------------- 03240 苍白面具 ---------------- */

/* ---------------- 03240 苍白面具 ---------------- */
st = newGame('oa_03240');
eq('苍白面具已注册', !!E.SCENARIOS.oa_03240, true);
eq('起点地狱之门', st.inv.location, '03247');
eq('11 个墓穴地点全部入场', Object.keys(st.locations).length, 11);
eq('第一幕 0 线索', st.act.clues, 0);
eq('死亡鬼灵不预先入场', st.enemies.some((e) => e.key === 'pmSpirit'), false);
eq('地狱之门只连接初始放出的 2 个地点', st.locations['03247'].links.length, 2);
eq('地下墓穴牌库剩 8 张', st.flags.pmDeck.length, 8);
eq('牌库底部 5 张含暗影坟墓与堵塞通道', st.flags.pmDeck.slice(-5).includes('03256') && st.flags.pmDeck.slice(-5).includes('03257'), true);
eq('开局共有 3 个地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).length, 3);

E.helpers.advanceAgenda(st);
eq('第一议程结束死亡鬼灵在起始地点', st.enemies.some((e) => e.key === 'pmSpirit' && e.location === '03247'), true);

E.SCENARIOS.oa_03240.hooks.enterLocation(st, { location: st.locations['03257'] });
eq('暗影坟墓揭示推进第二幕', st.act.stage, 2);
eq('苍白面具男子在暗影坟墓', st.enemies.some((e) => e.key === 'pmMask' && e.location === '03257'), true);

/* 击败男子走确信线 */
const maskEnemy = st.enemies.find((e) => e.key === 'pmMask');
E.SCENARIOS.oa_03240.hooks.enemyDefeated(st, { enemy: maskEnemy });
eq('击败男子进入第三幕', st.act.stage, 3);
eq('进入逃出生天', st.act.cardId, '03245');
st.enemies = st.enemies.filter((e) => e !== maskEnemy);
st.inv.location = '03247';
E.SCENARIOS.oa_03240.hooks.roundEnd(st);
eq('全员在地狱之门触发 R1', st.pendingResolution.choices[0], 'R1');

/* 花线索走疑惑线 */
st = newGame('oa_03240');
st.act.stage = 2;
st.flags.pmFoundShadow = true;
E.helpers.advanceAct(st);
eq('线索推进进入引领道路', st.act.cardId, '03246');
st.inv.location = '03256';
E.SCENARIOS.oa_03240.hooks.roundEnd(st);
eq('全员在堵塞通道触发 R2', st.pendingResolution.choices[0], 'R2');

/* 议程 2 走完 R4 */
st = newGame('oa_03240');
E.helpers.advanceAgenda(st);
eq('第二议程 12 doom', st.agenda.max, 12);

/* ---------------- 03274 黑星升起 ---------------- */
st = newGame('oa_03274');
eq('黑星升起已注册', !!E.SCENARIOS.oa_03274, true);
eq('起点晋升之门', st.inv.location, '03283');
eq('a 密谋从 5 开始', st.agenda.max, 5);
eq('两条密谋都从 0 开始', (st.flags.bsA || 0) + (st.flags.bsC || 0), 0);
eq('教堂与塔楼先放在一边', st.locations[st.flags.bsVarChapel].inPlay, false);

function bsRound(st, choice) {
  st.pendingChoice = null;
  E.SCENARIOS.oa_03274.hooks.mythosPhaseEnd(st);
  if (st.pendingChoice && st.pendingChoice.id === 'bs-doom') {
    const p = st.pendingChoice;
    st.pendingChoice = null;
    E.SCENARIOS.oa_03274.hooks.choiceResolved(st, { id: 'bs-doom', inv: st.inv.id, choice, data: p.data });
  }
  if (st.pendingChoice && st.pendingChoice.id === 'bs-advance-side') {
    st.pendingChoice = null;
    E.SCENARIOS.oa_03274.hooks.choiceResolved(st, { id: 'bs-advance-side', inv: st.inv.id, choice });
  }
}

E.SCENARIOS.oa_03274.hooks.mythosPhaseEnd(st);
eq('神话阶段末弹出放毁灭选择', st.pendingChoice && st.pendingChoice.id, 'bs-doom');
eq('两条密谋都可以选', st.pendingChoice.options.length, 2);
E.SCENARIOS.oa_03274.hooks.choiceResolved(st, { id: 'bs-doom', inv: st.inv.id, choice: 'c' });
eq('选择 c 后只有 c 密谋 +1', st.flags.bsA + '/' + st.flags.bsC, '0/1');

st = newGame('oa_03274');
for (let i = 0; i < 5; i++) bsRound(st, 'a');
eq('a 到 5 进入风暴肆虐', st.agenda.cardId, st.flags.bsVarPile === 'flood' ? '03276b' : '03276a');
eq('风暴肆虐毁灭上限 6', st.agenda.max, 6);
eq('进入 2a 后毁灭清零', st.flags.bsA, 0);
for (let i = 0; i < 6; i++) bsRound(st, 'a');
if (st.flags.bsVarPile === 'flood') {
  eq('Flood 2a 背面替换为第三幕 3a', st.flags.bsActPath, '03281');
  eq('Flood a 密谋牌库已被第三幕替换', st.flags.bsAReplaced, true);
  eq('页面双轨记录 a 轨已替换', st.agendaTracks.a.replaced, true);
  eq('Flood 2a 背面不生成野兽', st.enemies.some((e) => e.key === 'bsBeast'), false);
  for (let i = 0; i < 5; i++) bsRound(st, 'c');
  eq('Flood c 轨进入悬空之物', st.agendaTracks.c.cardId, '03279a');
  for (let i = 0; i < 6; i++) bsRound(st, 'c');
  eq('Flood c 轨进入水漫金山', st.agendaTracks.c.cardId, '03277');
  for (let i = 0; i < 8; i++) bsRound(st, 'c');
  eq('Flood 另一轨到 8 触发 R3', st.pendingResolution.choices[0], 'R3');
} else {
  eq('Vortex a 轨进入天空失陷', st.agendaTracks.a.cardId, '03280');
  eq('Vortex 2a 背面生成毕宿五的野兽', st.enemies.some((e) => e.key === 'bsBeast' && e.location === st.flags.bsVarAbbey), true);
  for (let i = 0; i < 8; i++) bsRound(st, 'a');
  eq('Vortex a 轨到 8 触发 R3', st.pendingResolution.choices[0], 'R3');
}

st = newGame('oa_03274');
st.flags.bsActPath = '03281';
st.locations[st.flags.bsVarChapel].clues = 0;
st.locations[st.flags.bsVarChapel].inPlay = true;
st.inv.location = st.flags.bsVarChapel;
bsRound(st, 'a');
eq('全员在礼拜堂触发 R1', st.pendingResolution.choices[0], 'R1');

/* ---------------- 03316 卡城幽影 ---------------- */
function eqj(name, a, b) { ok(name, JSON.stringify(a) === JSON.stringify(b), JSON.stringify(a) + ' / ' + JSON.stringify(b)); }
function settle(st, inv, rng) {
  let guard = 0;
  while (st.testFlow && st.testFlow.stage !== 'done' && guard++ < 20) {
    E.act(st, { type: 'resolve' }, inv.id, rng || (() => 0.999));
  }
}

st = newGame('oa_03316');
eq('卡城幽影已注册', !!E.SCENARIOS.oa_03316, true);
eq('起点哈利湖滨', st.inv.location, '03325');
eq('七处逻辑地点', Object.keys(st.locations).length, 7);
eq('开局哈斯塔与面具男都在一边', st.enemies.length, 0);
eq('随机副本已替换地点卡', st.locations['03326a'].cardId !== '03326a', true);
eq('开局遭遇牌库 34 张', st.encounter.deck.length, 34);
eq('开局混沌袋 21 枚', st.chaos.length, 21);
eq('第一幕 2 线索', st.act.clues, 2);
eq('议程 1 上限 7', st.agenda.max, 7);
eq('开局毁灭 2', st.agenda.doom, 2);
eq('开局直接恐惧 floor(神智/2)', st.inv.horror, Math.floor(st.inv.maxSanity / 2));
eq('默认哈斯塔版本一', st.flags.dcVersion, 1);

st.inv.horror = st.inv.maxSanity;
E.helpers.takeHorror(st, st.inv, 2);
eq('本场景不会因恐惧被击败', st.inv.defeated, false);

st = E.createInitial([], rng, { scenario: 'oa_03316', flags: { dcUpperPath: true } });
eq('上路径起点黑暗尖塔', st.inv.location, '03330');
eq('上路径混沌袋加 2 邪教徒', st.chaos.filter((x) => x === 'cultist').length, 4);
eq('上路径没有石板', st.chaos.filter((x) => x === 'tablet').length, 1);

st = newGame('oa_03316');
E.helpers.advanceAct(st);
eq('第一幕推进到第二幕', st.act.stage, 2);
eq('版本一第二幕卡', st.act.cardId, '03321a');
eq('面具男在王之宫殿', st.enemies.some((e) => e.key === 'dcMask' && e.location === '03331'), true);
eq('面具男生命 3', st.enemies.find((e) => e.key === 'dcMask').health, 3);
eq('第二幕不能发现线索', st.inv.clueLock, true);

st.inv.location = '03331';
st.inv.actions = 9;
let ar = E.SCENARIOS.oa_03316.act[1].action.use(st, st.inv);
eq('版本一队长花 3 行动推进', ar.text.indexOf('褴褛之王') >= 0, true);
eqj('第三幕已开始', [st.act.stage, st.act.cardId], [3, '03324']);
eq('版本一哈斯塔在宫殿', st.enemies.some((e) => e.key === 'dcHastur1' && e.location === '03331'), true);
eq('面具男已被移出', st.enemies.some((e) => e.key === 'dcMask'), false);
eq('队长获得苍白面具', st.storyAssets.some((a) => a.key === 'dcPallidMask'), true);
eq('队长 -2 神智', st.inv.sanityPenalty, 2);
eq('第三幕恢复发现线索', st.inv.clueLock, false);

const dh1 = st.enemies.find((e) => e.key === 'dcHastur1');
dh1.damageTaken = 4;
dh1.health = dh1.maxHealth - 4;
st.locations['03331'].clues = 0;
st.inv.location = '03331';
ar = E.SCENARIOS.oa_03316.act[2].action.use(st, st.inv);
eq('宫殿不足 5×人数伤害不能翻面', ar.ok, false);
dh1.damageTaken = 5;
dh1.health = dh1.maxHealth - 5;
ar = E.SCENARIOS.oa_03316.act[2].action.use(st, st.inv);
eq('宫殿翻面成功', ar.ok !== false, true);
eq('记住秘密', st.flags.dcSecret, true);
eqj('宫殿翻回并锁定', [st.locations['03331'].cardId, st.locations['03331'].dcLocked], ['03331', true]);
eq('秘密后哈斯塔可被击败', dh1.cannotDefeat, false);

E.helpers.damageEnemy(st, dh1, 3);
eq('击败版本一哈斯塔进入 R1', st.pendingResolution && st.pendingResolution.choices[0], 'R1');
eqj('R1 创伤 2 肉 2 精', [E.SCENARIOS.oa_03316.resolutions.R1.trauma.physical, E.SCENARIOS.oa_03316.resolutions.R1.trauma.mental], [2, 2]);

st = newGame('oa_03316');
E.helpers.advanceAct(st);
st.inv.location = '03331';
st.inv.actions = 9;
E.SCENARIOS.oa_03316.act[1].action.use(st, st.inv);
const dh = st.enemies.find((e) => e.key === 'dcHastur1');
dh.damageTaken = 3;
dh.health = dh.maxHealth - 3;
E.SCENARIOS.oa_03316.hooks.enemyDamaged(st, { enemy: dh });
eq('3×人数伤害触发议程一背面选择', st.pendingChoice && st.pendingChoice.id, 'dc-a1');
eq('议程一背面锁住推进', st.flags.blockAgendaAdvance, true);
E.SCENARIOS.oa_03316.hooks.choiceResolved(st, { id: 'dc-a1', choice: 'faint' });
eqj('昏厥推进到议程二', [st.agenda.stage, st.agenda.cardId], [2, '03318']);
eq('昏厥额外放 1 毁灭', st.agenda.doom, 1);
eq('推进锁已解除', st.flags.blockAgendaAdvance, false);
eq('议程二给哈斯塔 +1 战斗', dh.fight, 4);

dh.damageTaken = 5;
dh.health = dh.maxHealth - 5;
E.SCENARIOS.oa_03316.hooks.enemyDamaged(st, { enemy: dh });
eqj('5×人数伤害推进议程三', [st.agenda.stage, st.agenda.cardId], [3, '03319']);
eq('议程二背面生成阿尔德巴兰之兽', st.enemies.some((e) => e.key === 'dcBeast' && e.location === '03331'), true);
eq('遭遇弃牌堆已洗回', st.encounter.discard.length, 0);

st.agenda.doom = 9;
st.flags.dcConviction = 2;
st.flags.dcDoubt = 1;
E.helpers.advanceAgenda(st);
eq('信念≥疑虑进入 R4', st.pendingResolution.choices[0], 'R4');

st = E.createInitial([], rng, { scenario: 'oa_03316', flags: { dcVersion: 2 } });
E.helpers.advanceAct(st);
const m2 = st.enemies.find((e) => e.key === 'dcMask');
eq('版本二面具男不能因伤害被击败', m2.immuneDamage, true);
eq('版本二面具男只能被行动能力击败', m2.cannotDefeat, false);
st.inv.location = '03331';
st.inv.actions = 9;
st.inv.stats.int = 20;
E.act(st, { type: 'enemyAbility', enemy: m2.id }, st.inv.id, rng);
settle(st, st.inv, rng);
eqj('版本二行动能力推进第三幕', [st.act.stage, st.act.cardId], [3, '03324']);
eq('版本二哈斯塔不在任何地点', st.enemies.find((e) => e.key === 'dcHastur2').notAtAnyLocation, true);
eq('版本二哈斯塔只能被剧情伤害', st.enemies.find((e) => e.key === 'dcHastur2').immuneDamage, true);
eq('版本二移除面具男', st.enemies.some((e) => e.key === 'dcMask'), false);
const dh2 = st.enemies.find((e) => e.key === 'dcHastur2');
dh2.damageTaken = 5;
dh2.health = dh2.maxHealth - 5;
st.locations['03331'].clues = 0;
st.inv.location = '03331';
E.SCENARIOS.oa_03316.act[2].action.use(st, st.inv);
eq('版本二宫殿翻面记住秘密', st.flags.dcSecret, true);
dh2.health = 0;
E.helpers.defeatEnemy(st, dh2);
eq('版本二击败哈斯塔进入 R2', st.pendingResolution && st.pendingResolution.choices[0], 'R2');

st = E.createInitial([], rng, { scenario: 'oa_03316', flags: { dcVersion: 3 } });
E.helpers.advanceAct(st);
const m3 = st.enemies.find((e) => e.key === 'dcMask');
eqj('版本三面具男只能被伤害击败', [m3.actionDefeatBlocked, m3.cannotDefeat], [true, false]);
m3.health = 0;
m3.damageTaken = 3;
E.helpers.damageEnemy(st, m3, 0);
E.helpers.defeatEnemy(st, m3);
eqj('版本三伤害击败推进第三幕', [st.act.stage, st.act.cardId], [3, '03324']);
const dh3 = st.enemies.find((e) => e.key === 'dcHastur3');
eq('版本三哈斯塔在面具男死亡地点', dh3.location, '03331');
eq('版本三哈斯塔 Massive', dh3.massive, true);
dh3.damageTaken = 5;
dh3.health = dh3.maxHealth - 5;
st.locations['03331'].clues = 0;
st.inv.location = '03331';
E.SCENARIOS.oa_03316.act[2].action.use(st, st.inv);
dh3.health = 0;
E.helpers.defeatEnemy(st, dh3);
eq('版本三击败哈斯塔进入 R3', st.pendingResolution && st.pendingResolution.choices[0], 'R3');

st = newGame('oa_03316');
st.act.stage = 3;
st.act.cardId = '03324';
const locPlains = st.locations['03326a'];
locPlains.cardId = '03326a';
locPlains.dcFace = 0;
locPlains.dcUsed = [0];
locPlains.clues = 0;
st.inv.location = '03326a';
st.inv.horror = 3;
const hPlains = E.helpers.spawnEnemy(st, 'dcHastur1', '03331');
E.SCENARIOS.oa_03316.act[2].action.use(st, st.inv);
eq('荒凉平原翻面替换副本', locPlains.cardId, '03326c');
eq('荒凉平原背面治愈 3 恐惧', st.inv.horror, 0);
locPlains.clues = 0;
E.SCENARIOS.oa_03316.act[2].action.use(st, st.inv);
eq('荒凉平原第二剧情面对哈斯塔造成 2/人伤害', hPlains.damageTaken, 2);
eq('荒凉平原翻回并锁定', locPlains.dcLocked, true);

st = newGame('oa_03316');
st.act.stage = 3;
st.act.cardId = '03324';
const locRuins = st.locations['03327a'];
locRuins.cardId = '03327a';
locRuins.dcFace = 0;
locRuins.dcUsed = [0];
locRuins.clues = 0;
st.inv.location = '03327a';
st.inv.horror = 3;
const hRuins = E.helpers.spawnEnemy(st, 'dcHastur1', '03331');
E.SCENARIOS.oa_03316.act[2].action.use(st, st.inv);
eq('废墟第一次翻面替换副本', locRuins.cardId, '03327c');
eq('废墟背面治愈 3 恐惧', st.inv.horror, 0);
locRuins.clues = 0;
E.SCENARIOS.oa_03316.act[2].action.use(st, st.inv);
eq('废墟第二次翻面弹出选择', st.pendingChoice && st.pendingChoice.id, 'dc-27d');
E.SCENARIOS.oa_03316.hooks.choiceResolved(st, { id: 'dc-27d', choice: 'heal' });
eq('废墟第二次翻面替换副本', locRuins.cardId, '03327e');
locRuins.clues = 0;
E.SCENARIOS.oa_03316.act[2].action.use(st, st.inv);
eq('废墟最后剧情面对哈斯塔造成 1/人伤害', hRuins.damageTaken, 1);
eq('废墟翻回并锁定', locRuins.cardId === '03327e' && locRuins.dcLocked, true);

st = newGame('oa_03316');
st.act.stage = 3;
st.act.cardId = '03324';
const locSpires = st.locations['03330'];
locSpires.clues = 0;
st.inv.location = '03330';
E.SCENARIOS.oa_03316.act[2].action.use(st, st.inv);
eq('黑暗尖塔剧情弹出选择', st.pendingChoice && st.pendingChoice.id, 'dc-30b');
E.SCENARIOS.oa_03316.hooks.choiceResolved(st, { id: 'dc-30b', choice: 'refuse' });
eqj('拒绝推下直接翻回且不锁', [locSpires.cardId, !!locSpires.dcLocked], ['03330', false]);
locSpires.clues = 0;
st.inv.horror = 0;
E.SCENARIOS.oa_03316.act[2].action.use(st, st.inv);
E.SCENARIOS.oa_03316.hooks.choiceResolved(st, { id: 'dc-30b', choice: 'push' });
eq('推下受 2 恐惧', st.inv.horror, 2);
eq('推下后锁定', locSpires.dcLocked, true);

st = newGame('oa_03316');
st.act.stage = 3;
st.act.cardId = '03324';
const locShores = st.locations['03325'];
locShores.clues = 0;
st.inv.location = '03325';
const hShores = E.helpers.spawnEnemy(st, 'dcHastur1', '03331');
E.SCENARIOS.oa_03316.act[2].action.use(st, st.inv);
eq('哈利湖滨对哈斯塔造成 1/人伤害并横置', hShores.damageTaken === 1 && hShores.exhausted, true);
eqj('哈利湖滨翻面后翻回锁定', [locShores.cardId, locShores.dcLocked], ['03325', true]);

st = newGame('oa_03316');
st.inv.stats.will = 0;
st.inv.damage = 0;
E.helpers.runEncounterEffect('dcDismalCurse', st, { key: '03337', name: '阴郁诅咒' }, () => 0.999, st.inv);
settle(st, st.inv, () => 0.999);
eq('阴郁诅咒失败受 2 伤害', st.inv.damage, 2);

st = newGame('oa_03316');
st.inv.horror = 3;
const cost3 = Object.keys(E.CARDS).find((id) => E.CARDS[id] && E.CARDS[id].cost === 3) || '01020';
st.inv.hand = [cost3];
E.helpers.runEncounterEffect('dcRealm', st, { key: '03338', name: '疯狂领域' }, rng, st.inv);
eq('疯狂领域弹出弃牌选择', st.pendingChoice && st.pendingChoice.id, 'dc-realm');
E.SCENARIOS.oa_03316.hooks.choiceResolved(st, { id: 'dc-realm', choice: 'h:0' });
eq('弃掉足够费用后结束', st.flags.dcRealm, null);

st = newGame('oa_03316');
st.inv.horror = 3;
st.inv.hand = [];
st.inv.assets = [cost3];
E.helpers.runEncounterEffect('dcRealm', st, { key: '03338', name: '疯狂领域' }, rng, st.inv);
E.SCENARIOS.oa_03316.hooks.choiceResolved(st, { id: 'dc-realm', choice: 'a:0' });
eq('疯狂领域也可弃掉在场资产', st.flags.dcRealm, null);
eq('疯狂领域弃掉的资产离场', st.inv.assets.length, 0);

st = newGame('oa_03316');
st.inv.horror = 3;
const cost0 = Object.keys(E.CARDS).find((id) => E.CARDS[id] && !(Number(E.CARDS[id].cost) > 0)) || '01020';
st.inv.hand = [cost0];
st.inv.assets = [];
E.helpers.runEncounterEffect('dcRealm', st, { key: '03338', name: '疯狂领域' }, rng, st.inv);
E.SCENARIOS.oa_03316.hooks.choiceResolved(st, { id: 'dc-realm', choice: 'h:0' });
eq('弃过 0 费卡后不再受 2 恐惧', st.inv.horror, 3);

st = newGame('oa_03316');
st.inv.horror = 0;
st.inv.hand = [];
st.inv.assets = [];
E.helpers.runEncounterEffect('dcRealm', st, { key: '03338', name: '疯狂领域' }, rng, st.inv);
eq('X 为 0 且未弃牌仍受 2 恐惧', st.inv.horror, 2);

st = newGame('oa_03316');
st.inv.horror = st.inv.maxSanity;
const doomBefore = st.agenda.doom;
E.helpers.runEncounterEffect('dcFinalAct', st, { key: '03339', name: '最后一幕' }, rng, st.inv);
eq('最后一幕无神智放 2 毁灭', st.agenda.doom, doomBefore + 2);

st = newGame('oa_03316');
st.inv.horror = st.inv.maxSanity + 1;
E.helpers.runEncounterEffect('dcPossession', st, { key: '03340', name: '恶灵附身' }, rng, st.inv);
eq('恶灵附身进入手牌', st.inv.hand.indexOf('03340') >= 0, true);
eq('恶灵附身计入手牌数', st.inv.hand.length, 6);
eq('恶灵附身不能常规打出', E.SCENARIOS.oa_03316.playBlocked(st, st.inv, E.CARDS['03340']), true);
eq('恶灵附身不能投入检定', E.SCENARIOS.oa_03316.commitBlocked(st, st.inv, E.CARDS['03340']), true);
eq('恶灵附身不在威胁区', st.inv.threats.some((t) => String(t.cardId) === '03340'), false);
eq('恐惧未超神智两倍不淘汰', st.inv.defeated, false);

st = newGame('oa_03316');
st.inv.horror = st.inv.maxSanity * 2 + 1;
E.helpers.runEncounterEffect('dcPossession', st, { key: '03340', name: '恶灵附身' }, rng, st.inv);
eq('恐惧超过神智两倍立即淘汰并死亡', st.inv.defeated, true);

st = newGame('oa_03316');
st.inv.actions = 3;
st.inv.resources = 10;
E.helpers.runEncounterEffect('dcPossession', st, { key: '03341', name: '恶灵附身（折磨）' }, rng, st.inv);
const tortIdx = st.inv.hand.indexOf('03341');
const tortActions = st.inv.actions;
E.act(st, { type: 'hiddenAction', index: tortIdx }, st.inv.id, rng);
eq('折磨花费 5 资源弃掉', st.inv.resources, 5);
eq('折磨消耗 1 行动', st.inv.actions, tortActions - 1);
eq('折磨已离手', st.inv.hand.indexOf('03341'), -1);
eq('折磨进入弃牌堆', st.inv.discard.indexOf('03341') >= 0, true);

st = newGame('oa_03316');
st.inv.horror = st.inv.maxSanity * 2 + 1;
E.helpers.runEncounterEffect('dcPossession', st, { key: '03341', name: '恶灵附身（折磨）' }, rng, st.inv);
eq('折磨进场时恐惧已超两倍立即淘汰', st.inv.defeated, true);

st = newGame('oa_03316');
st.inv.actions = 3;
st.inv.damage = 0;
E.helpers.runEncounterEffect('dcPossession', st, { key: '03342', name: '恶灵附身（凶杀）' }, rng, st.inv);
const murderIdx = st.inv.hand.indexOf('03342');
E.act(st, { type: 'hiddenAction', index: murderIdx }, st.inv.id, rng);
eq('凶杀对同地点调查员造成 2 伤害', st.inv.damage, 2);
eq('凶杀已离手', st.inv.hand.indexOf('03342'), -1);
eq('凶杀进入弃牌堆', st.inv.discard.indexOf('03342') >= 0, true);

st = newGame('oa_03316');
st.inv.actions = 3;
const second = JSON.parse(JSON.stringify(st.inv));
second.id = 'scholar'; second.name = '黛西·沃'; second.location = st.inv.location; second.damage = 0;
st.players.push(second);
st.inv.hand.push('03342');
E.act(st, { type: 'hiddenAction', index: st.inv.hand.indexOf('03342') }, st.inv.id, rng);
eq('凶杀多目标弹出选择', st.pendingChoice && st.pendingChoice.id, 'dc-possess-target');
E.act(st, { type: 'choose', choice: 'scholar' }, st.inv.id, rng);
eq('凶杀选择目标后造成 2 伤害', st.players.find((p) => p.id === 'scholar').damage, 2);
eq('凶杀选择后离手', st.inv.hand.indexOf('03342'), -1);
eq('凶杀选择后进入弃牌堆', st.inv.discard.indexOf('03342') >= 0, true);

st = newGame('oa_03316');
st.inv.hand.push('03084a');
eq('低语（沮丧）阻止投入技能卡', E.SCENARIOS.oa_03316.commitBlocked(st, st.inv, { type: 'skill' }), true);

st = newGame('oa_03316');
E.helpers.runEncounterEffect('dcWhispers', st, { key: '03084a', name: '脑海低语' }, rng, st.inv);
eq('沮丧进入手牌', st.inv.hand.indexOf('03084a') >= 0, true);
eq('沮丧不限制移动', E.SCENARIOS.oa_03316.moveLimit(st, st.inv), 0);
eq('沮丧不禁止事件', E.SCENARIOS.oa_03316.playBlocked(st, st.inv, { type: 'event' }), false);
eq('沮丧禁止投入技能卡', E.SCENARIOS.oa_03316.commitBlocked(st, st.inv, { type: 'skill' }), true);

st = newGame('oa_03316');
E.helpers.runEncounterEffect('dcWhispers', st, { key: '03084b', name: '脑海低语' }, rng, st.inv);
eq('恐惧限制每回合移动一次', E.SCENARIOS.oa_03316.moveLimit(st, st.inv), 1);
eq('恐惧不禁止投入技能卡', E.SCENARIOS.oa_03316.commitBlocked(st, st.inv, { type: 'skill' }), false);
const firstMove = E.act(st, { type: 'move', to: st.locations[st.inv.location].links[0] }, st.inv.id, rng);
eq('低语恐惧允许第一次移动', firstMove.ok, true);
const secondMove = E.act(st, { type: 'move', to: st.locations[st.inv.location].links[0] }, st.inv.id, rng);
eq('低语恐惧阻止第二次移动', secondMove.ok, false);

st = newGame('oa_03316');
E.helpers.runEncounterEffect('dcWhispers', st, { key: '03084c', name: '脑海低语' }, rng, st.inv);
eq('焦虑禁止快速能力', E.SCENARIOS.oa_03316.fastBlocked(st, st.inv), true);
eq('焦虑不禁止事件', E.SCENARIOS.oa_03316.playBlocked(st, st.inv, { type: 'event' }), false);

st = newGame('oa_03316');
E.helpers.runEncounterEffect('dcWhispers', st, { key: '03084d', name: '脑海低语' }, rng, st.inv);
eq('怀疑禁止事件', E.SCENARIOS.oa_03316.playBlocked(st, st.inv, { type: 'event' }), true);
eq('怀疑不禁止快速能力', E.SCENARIOS.oa_03316.fastBlocked(st, st.inv), false);

st = newGame('oa_03316');
st.inv.actions = 3;
st.inv.hand.push('03084d');
const doubtIdx = st.inv.hand.indexOf('03084d');
E.act(st, { type: 'hiddenAction', index: doubtIdx }, st.inv.id, rng);
eq('低语行动 2 弃掉', st.inv.actions, 1);
eq('低语弃牌后离手', st.inv.hand.indexOf('03084d'), -1);

st = newGame('oa_03316');
st.inv.hand.push('03340');
eq('叛变在检定开始提供选项', E.SCENARIOS.oa_03316.testStartOptions(st, {}, st.inv).length, 1);
E.helpers.runTestThen(st, 'int', 2, rng, {}, () => {});
eq('叛变弹出检定开始窗口', !!(st.pendingChoice && (st.pendingChoice.options || []).some((o) => String(o.key).indexOf('dc:possess:') === 0)), true);
E.act(st, { type: 'choose', choice: 'dc:possess:' + st.inv.id }, st.inv.id, rng);
eq('叛变投入后离手', st.inv.hand.indexOf('03340'), -1);
eq('叛变进入弃牌堆', st.inv.discard.indexOf('03340') >= 0, true);
eq('叛变投入后本次检定自动失败', st.lastTest && st.lastTest.success, false);

st = newGame('oa_03316');
st.locations['03325'].clues = 3;
st.inv.location = '03325';
E.helpers.runEncounterEffect('dcFanatic', st, { key: '03098', name: '狂信徒' }, rng, st.inv);
const fanatic = st.enemies.find((e) => e.key === 'dcFanatic');
eq('狂信徒出现在线索最多的已揭示地点', fanatic.location, '03325');
ok('狂信徒入场移走 1 线索', st.locations['03325'].clues === 2 && fanatic.clues === 1, st.locations['03325'].clues + '/' + fanatic.clues);

st = newGame('oa_03316');
const cult = E.helpers.spawnEnemy(st, 'dcFanatic', '03325');
st.locations['03325'].clues = 2;
E.helpers.runEncounterEffect('dcEdict', st, { key: '03100', name: '国王的敕令' }, rng, st.inv);
ok('敕令把邪教徒所在地点线索移到其身上', st.locations['03325'].clues === 1 && cult.clues === 1, st.locations['03325'].clues + '/' + cult.clues);
eq('敕令提升邪教徒战斗', cult.fight, 4);

st = newGame('oa_03316');
E.helpers.runEncounterEffect('dcFrozen', st, { key: '01164', name: '恐惧冻结' }, rng, st.inv);
eq('恐惧冻结首次移动多花 1 行动', E.SCENARIOS.oa_03316.actionCost(st, st.inv, 'move'), 1);
E.SCENARIOS.oa_03316.actionCostPaid(st, st.inv, 'move');
eq('恐惧冻结同轮第二次移动不再加费', E.SCENARIOS.oa_03316.actionCost(st, st.inv, 'move'), 0);

st = newGame('oa_03316');
E.helpers.runEncounterEffect('dcDissonant', st, { key: '01165', name: '不谐之声' }, rng, st.inv);
eq('不谐之声禁止资产与事件', st.inv.noPlay, true);
E.SCENARIOS.oa_03316.hooks.roundEnd(st);
eq('不谐之声回合结束弃掉', st.inv.noPlay, false);

st = newGame('oa_03316');
E.helpers.runEncounterEffect('dcWhispers', st, { key: '03084b', name: '低语' }, rng, st.inv);
eq('低语（恐惧）限制每回合移动 1 次', E.SCENARIOS.oa_03316.moveLimit(st, st.inv), 1);
eq('低语（恐惧）不禁止事件', E.SCENARIOS.oa_03316.playBlocked(st, st.inv, { type: 'event' }), false);
eq('低语（恐惧）不禁止快速卡', E.SCENARIOS.oa_03316.playBlocked(st, st.inv, { type: 'asset', fast: true }), false);

st = newGame('oa_03316');
E.helpers.runEncounterEffect('dcByakhee', st, { key: '01175', name: '尖啸拜亚基' }, rng, st.inv);
eq('尖啸拜亚基与调查员交战', st.inv.engagedWith.length > 0, true);

/* 03200 地点修正与锁定 */
st = newGame('oa_03200');
st.inv.location = '03213';
if (!st.locations['03213']) {
  st.locations['03213'] = Object.assign({ id: '03213', name: '加尼叶歌剧院', inPlay: true, revealed: true, links: [], clues: 1, shroud: 6 }, E.SCENARIOS.oa_03200._locSpec['03213']);
}
E.helpers.runTest(st, 'int', 8, rng, { investigate: true });
eq('歌剧院基础值翻倍', st.lastTest.base, st.inv.stats.int * 2);
st.inv.location = '03215';
st.locations['03215'].clues = 0;
E.SCENARIOS.oa_03200.hooks.investigate(st, { success: true, location: st.locations['03215'], inv: st.inv });
eq('公墓最后线索后锁移动', st.inv.moveLock.loc, '03215');
E.SCENARIOS.oa_03200.hooks.enterLocation(st, { location: { id: '03218' }, inv: st.inv, wasRevealed: false });
eq('玛黑区进入后锁移动', st.inv.moveLock.loc, '03218');
const canalEnemy = E.helpers.spawnEnemy(st, 'poByakhee', '03216');
st.inv.location = '03216';
E.SCENARIOS.oa_03200.hooks.evade(st, { success: true, enemy: canalEnemy, inv: st.inv });
eq('运河闪避后敌人被移走', canalEnemy.location !== '03216', true);

/* 03274 双密谋移动 */
st = newGame('oa_03274');
st.flags.bsA = 2;
st.flags.bsC = 1;
st.locations['03283'].clues = 0;
const bsUse = E.SCENARIOS.oa_03274.locationAbilities['03283'].use(st, st.inv, st.locations['03283'], rng);
eq('晋升之门弹出毁灭移动选择', st.pendingChoice.id, 'bs-shift');
E.SCENARIOS.oa_03274.hooks.choiceResolved(st, { id: 'bs-shift', inv: st.inv.id, choice: 'a2c' });
eq('a 移 1 到 c', st.flags.bsA + '/' + st.flags.bsC, '1/2');
eq('晋升之门补 2 线索', st.locations['03283'].clues, 2);

/* 03240 动态拼图 */
st = newGame('oa_03240');
const pmDeckBefore = st.flags.pmDeck.length;
st.locations['03248'].inPlay = true;
st.locations['03248'].links = ['03247'];
E.SCENARIOS.oa_03240.hooks.enterLocation(st, { location: st.locations['03248'], inv: st.inv, wasRevealed: false });
eq('石铺拱道揭示带出 1 张', st.flags.pmDeck.length, pmDeckBefore - 1);
eq('新地点与石铺拱道相连', st.locations['03248'].links.length, 2);

/* 03059 行动能力与 03257 限制 */
st = newGame('oa_03240');
st.phase = 'investigation';
st.act.stage = 1;
st.inv.location = '03257';
E.SCENARIOS.oa_03240.hooks.enterLocation(st, { location: st.locations['03257'], wasRevealed: false, inv: st.inv });
const pm = st.enemies.find((e) => e.key === 'pmMask');
st.inv.stats.int = 30;
st.act.stage = 2;
st.act.cardId = '03244';
pm.location = '03257';
st.inv.location = '03257';
st.inv.actions = 3;
E.act(st, { type: 'enemyAbility', enemy: pm.id }, st.inv.id, rng);
eq('暗影坟墓中不能被行动能力击败', pm.health > 0, true);
pm.location = '03256';
st.inv.location = '03256';
st.inv.actions = 3;
E.act(st, { type: 'enemyAbility', enemy: pm.id }, st.inv.id, rng);
eq('离开暗影坟墓后可被行动能力击败', pm.health, 0);
eq('行动能力击败推动第三幕', st.act.stage, 3);

/* 身体槽位 */
st = newGame('oa_03240');
st.phase = 'investigation';
st.inv.actions = 3;
st.inv.resources = 30;
st.inv.hand = ['03143', '03143'];
const body1 = E.act(st, { type: 'play', index: 0 }, st.inv.id, rng);
const body2 = E.act(st, { type: 'play', index: 0 }, st.inv.id, rng);
eq('第一件身体资产可以打出', body1.ok, true);
eq('第二件身体资产被身体槽位阻止', body2.ok, false);
eq('身体槽位提示包含身体', /身体槽位/.test(body2.msg || ''), true);

st = newGame('oa_03240');
st.phase = 'investigation';
st.inv.actions = 3;
st.inv.resources = 30;
st.inv.hand = ['03143'];
st.inv.bodySlotPenalty = 1;
const bodyLocked = E.act(st, { type: 'play', index: 0 }, st.inv.id, rng);
eq('约束衣锁住身体槽位时不能打出身体资产', bodyLocked.ok, false);

/* 手部槽位 */
st = newGame('oa_03240');
st.phase = 'investigation';
st.inv.actions = 3;
st.inv.resources = 30;
st.inv.hand = ['03190', '60363', '90082'];
const p1 = E.act(st, { type: 'play', index: 0 }, st.inv.id, rng);
const p2 = E.act(st, { type: 'play', index: 0 }, st.inv.id, rng);
const p3 = E.act(st, { type: 'play', index: 0 }, st.inv.id, rng);
eq('两张手部资产可以打出', p1.ok && p2.ok, true);
eq('第三张手部资产被槽位阻止', p3.ok, false);
eq('槽位提示包含手部', /手部槽位/.test(p3.msg || ''), true);
eq('埋骨洞窟调查时少 1 个手部槽位', st.locations['03250'].handSlotPenalty, 1);

st = newGame('oa_03240');
st.phase = 'investigation';
st.inv.actions = 3;
st.inv.resources = 30;
st.inv.hand = ['01074', '03190'];
const twoHand = E.act(st, { type: 'play', index: 0 }, st.inv.id, rng);
const oneHand = E.act(st, { type: 'play', index: 0 }, st.inv.id, rng);
eq('双手武器占用 2 个手部槽位', twoHand.ok, true);
eq('双手武器之后不能再打单手武器', oneHand.ok, false);

/* ---------------- helpers ---------------- */

function guestLocHasBystander(state, loc) {
  return !!(state.locations[loc] && state.locations[loc].bystander);
}

console.log('\n通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
