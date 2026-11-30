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

/* ---------------- 03043 谢幕 ---------------- */
let st = newGame('oa_03043');
eq('谢幕已注册', !!E.SCENARIOS.oa_03043, true);
eq('使用官方卡面事实', E.SCENARIOS.oa_03043.locations['03050'].name, '前厅');
eq('起点剧院', st.inv.location, '03049');
eq('地点数量', Object.keys(st.locations).length, 10);
eq('第一幕 3 线索', st.act.clues, 3);
eq('第一议程 6 doom', st.agenda.max, 6);
ok('前厅带出两个私密地点', ['03054', '03056', '03057'].filter((id) => st.locations[id].inPlay).length >= 2);
ok('后台带出两个私密地点', ['03053', '03055', '03058'].filter((id) => st.locations[id].inPlay).length >= 2);
eq('仍放在一边的私密地点数量', st.ccSetAside.length, 2);

st.inv.actions = 3;
eq('可从剧院走到前厅', E.act(st, { type: 'move', to: '03050' }, st.inv.id, rng).ok, true);
eq('前厅可走到楼座', E.act(st, { type: 'move', to: '03051' }, st.inv.id, rng).ok, true);
eq('楼座不能直接到后台', E.act(st, { type: 'move', to: '03052' }, st.inv.id, rng).ok, false);

/* 第一幕：随机私密地点 + 苍白面具下的男子 + 随机第二幕 */
st = newGame('oa_03043');
st.inv.clues = 3;
st.inv.actions = 3;
st = E.act(st, { type: 'advanceAct' }, st.inv.id, rng).state;
eq('推进到第二幕', st.act.stage, 2);
ok('第二幕卡面是 03047a/b/c', ['03047a', '03047b', '03047c'].includes(st.act.cardId));
eq('苍白面具下的男子已生成', st.enemies.length, 1);
ok('男子生成在私密地点', ['03053', '03054', '03055', '03056', '03057', '03058'].includes(st.enemies[0].location));
ok('第二幕混乱标记已加入', st.chaos.filter((t) => ['cultist', 'tablet', 'elder_thing'].includes(t)).length >= 2);

/* 第二幕：男子将离场时改为退到前厅并进入第三幕 */
const man = st.enemies[0];
st.enemies = [];
E.SCENARIOS.oa_03043.hooks.enemyDefeated(st, { enemy: man });
eq('第二幕目标触发后进入第三幕', st.act.stage, 3);
eq('第三幕卡面 03048', st.act.cardId, '03048');
eq('男子回到前厅', st.enemies[0].location, '03050');
eq('设置男子逃脱标记', st.flags.ccManEscaped, true);
eq('第三幕结局选择为 R1/R2', E.SCENARIOS.oa_03043.act[2].resolutionChoices.join(','), 'R1,R2');

/* 前厅撤退条件：男子不在场 */
st.enemies = [];
st.inv.location = '03050';
eq('男子不在场时前厅可撤退', E.SCENARIOS.oa_03043.resignGuard(st, st.inv), true);
st.enemies = [{ key: 'ccMan', health: 1, location: '03050' }];
eq('男子在场时前厅不能撤退', E.SCENARIOS.oa_03043.resignGuard(st, st.inv), false);

/* 皇家密使进入胜利区 -> 议程重置 */
st = newGame('oa_03043');
st.agenda.stage = 2;
st.agenda.cardId = '03045';
st.agenda.doom = 6;
E.SCENARIOS.oa_03043.hooks.enemyDefeated(st, { enemy: { key: 'ccEmissary', name: '皇家密使' } });
eq('皇家密使进入胜利区后议程回到 1', st.agenda.stage, 1);
eq('重置后毁灭 3', st.agenda.doom, 3);
eq('重置后卡面 03044', st.agenda.cardId, '03044');

/* ---------------- 03061 最后的王者 ---------------- */
st = newGame('oa_03061');
eq('最后的王者已注册', !!E.SCENARIOS.oa_03061, true);
eq('起点门厅', st.inv.location, '03070');
eq('地点数量', Object.keys(st.locations).length, 6);
eq('五名旁人入场', (st.lkGuests || []).length, 5);
eq('门厅没有旁人', !!st.locations['03070'].bystander, false);
ok('每个旁人有 1+人数线索', st.lkGuests.every((g) => st.locations[g.location].clues === 2));
eq('第一议程 3 doom', st.agenda.max, 3);
eq('只有一个第一幕', E.SCENARIOS.oa_03061.act.length, 1);

/* 谈判：两次拿走全部线索后旁人翻面 */
let guest = st.lkGuests[0];
st.inv.location = guest.location;
st.inv.actions = 10;
const gloc = st.locations[guest.location];
let r = E.act(st, { type: 'locationAbility' }, st.inv.id, rng);
eq('第一次谈判成功', r.ok, true);
eq('拿走 1 个线索', gloc.clues, 1);
eq('调查员得到线索', st.inv.clues, 1);
r = E.act(st, { type: 'locationAbility' }, st.inv.id, rng);
eq('最后一次线索被拿走', gloc.clues, 0);
eq('旁人翻面', !!gloc.bystander, false);
eq('翻面后生成附身敌人', st.enemies.length, 1);
eq('翻面敌人使用官方卡', st.enemies[0].cardId, guest.card);
eq('翻面时同地点调查员受 1 恐惧', st.inv.horror, 1);
eq('记录翻面数量', st.flags.lkTransformed, 1);

/* 议程 1 推进：黛安娜出现在线索最少的旁人处 */
st = newGame('oa_03061');
E.helpers.advanceAgenda(st);
eq('议程推进到 2', st.agenda.stage, 2);
eq('黛安娜已生成', st.enemies.some((e) => e.key === 'lkDianne'), true);
ok('黛安娜在某个旁人的地点', st.enemies.filter((e) => e.key === 'lkDianne').every((e) => guestLocHasBystander(st, e.location)));

/* 议程 2 到阈值：翻开一张令人作呕的现实，不推进 */
st = newGame('oa_03061');
st.agenda.stage = 2;
st.agenda.max = 3;
st.agenda.doom = 2;
E.helpers.addDoom(st, 1);
eq('议程仍在第 2 段', st.agenda.stage, 2);
eq('毁灭被清空', st.agenda.doom, 0);
eq('翻开一名旁人', st.flags.lkTransformed, 1);

/* 五名旁人全部翻面后，议程才推进到 R3 */
st = newGame('oa_03061');
for (let i = 0; i < 5; i++) {
  st.agenda.stage = 2;
  st.agenda.max = 3;
  st.agenda.doom = 3;
  E.helpers.addDoom(st, 0);
}
eq('五人全部翻面', st.flags.lkTransformed, 5);
eq('议程抵达结局 R3', st.pendingResolution && st.pendingResolution.choices[0], 'R3');
eq('第 3 段结局为 R3', E.SCENARIOS.oa_03061.agenda[1].resolution, 'R3');

/* 门厅撤退 */
eq('门厅可撤退', E.SCENARIOS.oa_03061.resignGuard(st, { location: '03070' }), true);
eq('其他地点不能撤退', E.SCENARIOS.oa_03061.resignGuard(st, { location: '03071' }), false);

/* ---------------- 03120 往事回声 ---------------- */
st = newGame('oa_03120');
eq('往事回声已注册', !!E.SCENARIOS.oa_03120, true);
eq('起点入口大厅', st.inv.location, '03127');
eq('地点数量', Object.keys(st.locations).length, 13);
eq('隐藏图书馆开局不在场', st.locations['03139'].inPlay, false);
eq('第一幕 2 线索', st.act.clues, 2);
eq('第一议程 2 doom', st.agenda.max, 2);
eq('跳过神话阶段毁灭', E.SCENARIOS.oa_03120.skipMythosDoom, true);
eq('探求者已在开局生成', st.enemies.some((e) => e.key === 'eoSeeker'), true);
ok('探求者在历史协会地点', st.enemies.filter((e) => e.key === 'eoSeeker').every((e) => String(st.locations[e.location].name || '').includes('历史协会')));

st.inv.clues = 2;
st.inv.actions = 3;
st = E.act(st, { type: 'advanceAct' }, st.inv.id, rng).state;
eq('推进到第二幕', st.act.stage, 2);
st.inv.clues = 2;
st.inv.actions = 3;
st = E.act(st, { type: 'advanceAct' }, st.inv.id, rng).state;
eq('推进到第三幕', st.act.stage, 3);
eq('隐藏图书馆入场', st.locations['03139'].inPlay, true);
ok('皮博迪先生加入', st.storyAssets.some((a) => a.key === 'peabody'));
eq('第三幕需要组队线索', st.act.group, true);
eq('第三幕只能在隐藏图书馆', st.act.groupAt, '03139');
eq('第三幕结局选择', E.SCENARIOS.oa_03120.act[2].resolutionChoices.join(','), 'R1,R2');

/* 第三幕组队支付 */
st.inv.location = '03139';
st.inv.clues = 3;
st.inv.actions = 3;
const eoEnd = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('第三幕可推进', eoEnd.ok, true);
eq('进入扣环结局选择', st.pendingResolution && st.pendingResolution.choices.join(','), 'R1,R2');

/* 议程 2 推进生成附身宣誓者 */
st = newGame('oa_03120');
E.helpers.advanceAgenda(st);
E.helpers.advanceAgenda(st);
eq('议程到第 3 段', st.agenda.stage, 3);
eq('附身宣誓者在入口大厅', st.enemies.some((e) => e.key === 'eoOathspeaker' && e.location === '03127'), true);
eq('宣誓者前两幕免伤', E.SCENARIOS.oa_03120.enemies.eoOathspeaker.immuneDamageActBelow, 3);
eq('宣誓者神话结束放毁灭', E.SCENARIOS.oa_03120.enemies.eoOathspeaker.doomOnSelfAtMythosEnd, true);
eq('入口大厅可撤退', E.SCENARIOS.oa_03120.resignAt[0], '03127');
eq('撤退结局 R3', E.SCENARIOS.oa_03120.resignResolution, 'R3');

/* ---------------- 03159 邪秽誓约 ---------------- */
st = newGame('oa_03159');
eq('邪秽誓约已注册', !!E.SCENARIOS.oa_03159, true);
eq('起点疯人院大厅', st.inv.location, '03168');
eq('地点数量', Object.keys(st.locations).length, 14);
eq('四处拘禁室开局不在场', ['03178', '03179', '03180', '03181'].every((id) => st.locations[id].inPlay === false), true);
eq('第一幕 3 线索', st.act.clues, 3);
eq('第一议程 2 doom', st.agenda.max, 2);
eq('第二议程 7 doom', E.SCENARIOS.oa_03159.agenda[1].doom, 7);
eq('第三议程 8 doom', E.SCENARIOS.oa_03159.agenda[2].doom, 8);

st.inv.clues = 3;
st.inv.actions = 3;
st = E.act(st, { type: 'actAbility' }, st.inv.id, rng).state;
eq('取钥匙必须先选办法', !!st.pendingChoice && st.pendingChoice.options.length, 4);
st = E.act(st, { type: 'choose', choice: 'force' }, st.pendingChoice.inv, rng).state;
eq('推进到第二幕', st.act.stage, 2);
eq('拿到钥匙', st.flags.keysTaken, true);
eq('强行夺取已记录', st.flags.keysTakenByForce, true);
eq('未持扣环时第二幕卡面 03164', st.act.cardId, '03164');

/* 第二幕找到丹尼尔房间 -> 第三幕；未持扣环时丹尼尔是敌人 */
st.flags.foundDanielRoom = true;
st.act.cardId = '03164';
E.helpers.advanceAct(st);
eq('推进到第三幕', st.act.stage, 3);
eq('未持扣环卡面 03165', st.act.cardId, '03165');
eq('丹尼尔以敌人身份生成', st.enemies.some((e) => e.key === 'uoDaniel' && e.location === '03178'), true);

/* 持扣环时丹尼尔是盟友 */
st = newGame('oa_03159');
st.flags.tookClasp = true;
st.act.stage = 2;
st.act.cardId = '03164';
st.flags.foundDanielRoom = true;
E.helpers.advanceAct(st);
eq('持扣环卡面 03164', st.act.cardId, '03164');
eq('丹尼尔作为盟友加入', st.storyAssets.some((a) => a.key === 'uoDanielAlly'), true);

/* 第三幕：完成 4 项出逃准备后推进 */
st = newGame('oa_03159');
st.act.stage = 3;
st.inv.location = '03172';
st.locations['03172'].clues = 0;
st.inv.actions = 10;
E.act(st, { type: 'locationAbility' }, st.inv.id, rng);
eq('厨房放火是一项准备', st.flags.uoTaskFire, true);
st.inv.location = '03175';
st.locations['03175'].clues = 0;
E.act(st, { type: 'locationAbility' }, st.inv.id, rng);
st.inv.location = '03176';
st.locations['03176'].clues = 0;
E.act(st, { type: 'locationAbility' }, st.inv.id, rng);
st.inv.location = '03179';
E.act(st, { type: 'locationAbility' }, st.inv.id, rng);
eq('已达成 4 项准备', st.flags.escapeReady, true);
eq('自动推进到第四幕', st.act.stage, 4);

/* 第四幕花园撤退 */
st.act.stage = 4;
st.inv.location = '03176';
eq('花园无敌人时可撤退', E.SCENARIOS.oa_03159.resignGuard(st, st.inv), true);
st.enemies = [{ key: 'uoPatient', health: 1, location: '03176' }];
eq('花园有敌人时不能撤退', E.SCENARIOS.oa_03159.resignGuard(st, st.inv), false);
st.enemies = [];
eq('安静逃走为 R3', E.SCENARIOS.oa_03159.resignResolution(st), 'R3');
st.flags.keysTakenByForce = true;
eq('强行夺钥匙逃走为 R2', E.SCENARIOS.oa_03159.resignResolution(st), 'R2');

/* 议程 2 生成暴食怪 */
st = newGame('oa_03159');
E.helpers.advanceAgenda(st);
E.helpers.advanceAgenda(st);
eq('议程到第 3 段', st.agenda.stage, 3);
eq('暴食怪在地下室', st.enemies.some((e) => e.key === 'uoGhoul' && e.location === '03177'), true);
eq('附身病人出现在花园', st.enemies.some((e) => e.key === 'uoPatient' && e.location === '03176'), true);

/* ---------------- 03200 真相幻影 ---------------- */
st = newGame('oa_03200');
eq('真相幻影已注册', !!E.SCENARIOS.oa_03200, true);
eq('起点蒙巴纳斯', st.inv.location, '03208');
eq('地点数量', Object.keys(st.locations).length, 13);
eq('第一幕 2 线索', st.act.clues, 2);
eq('第一议程 6 doom', st.agenda.max, 6);
ok('第一幕卡面是 03204/03205', ['03204', '03205'].includes(st.act.cardId));

st.inv.clues = 2;
st.inv.actions = 3;
st = E.act(st, { type: 'advanceAct' }, st.inv.id, rng).state;
eq('推进到第二幕', st.act.stage, 2);
eq('线索路径进入闻风追影', st.act.cardId, '03206');
eq('风琴手在队长所在地点生成', st.enemies.some((e) => e.key === 'poOrganist' && e.location === '03208'), true);
eq('风琴手不能受伤', E.SCENARIOS.oa_03200.enemies.poOrganist.immuneDamage, true);
eq('风琴手初始线索 0', st.enemies.find((e) => e.key === 'poOrganist').clues, 0);

st.inv.clues = 3;
st.inv.actions = 10;
for (let i = 0; i < 3; i++) E.act(st, { type: 'actAbility' }, st.inv.id, rng);
eq('风琴手拿到 3 线索', st.enemies.find((e) => e.key === 'poOrganist').clues, 3);
eq('进入 R1/R2 选择', st.pendingResolution && st.pendingResolution.choices.join(','), 'R1,R2');

/* 毁灭路径 */
st = newGame('oa_03200');
st.agenda.doom = 3;
E.SCENARIOS.oa_03200.hooks.roundEnd(st);
eq('轮末毁灭≥3进入第二幕', st.act.stage, 2);
eq('毁灭路径卡面 03207', st.act.cardId, '03207');
eq('另一版本风琴手生成', st.enemies.some((e) => e.key === 'poOrganist2'), true);

/* 议程 2 生成拜亚基 */
st = newGame('oa_03200');
E.helpers.advanceAgenda(st);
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
eq('死亡鬼灵在地狱之门', st.enemies.some((e) => e.key === 'pmSpirit' && e.location === '03247'), true);
eq('地狱之门只连接初始放出的 2 个地点', st.locations['03247'].links.length, 2);
eq('地下墓穴牌库剩 8 张', st.flags.pmDeck.length, 8);
eq('开局共有 3 个地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).length, 3);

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
E.helpers.runTest(st, 'int', 8, rng, { investigate: true });
eq('歌剧院基础值翻倍', st.lastTest.base, st.inv.stats.int * 2);
st.inv.location = '03215';
st.locations['03215'].clues = 0;
E.SCENARIOS.oa_03200.hooks.investigate(st, { success: true, location: st.locations['03215'], inv: st.inv });
eq('公墓最后线索后锁移动', st.inv.moveLock.loc, '03215');
E.SCENARIOS.oa_03200.hooks.enterLocation(st, { location: st.locations['03218'], inv: st.inv });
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
