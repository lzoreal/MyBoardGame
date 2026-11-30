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

/* ---------------- 03316 卡城幽影 ---------------- */
st = newGame('oa_03316');
eq('卡城幽影已注册', !!E.SCENARIOS.oa_03316, true);
eq('起点哈利湖滨', st.inv.location, '03325');
eq('哈斯塔在王之宫殿', st.enemies.some((e) => e.key === 'dcHastur1' && e.location === '03331'), true);
eq('苍白面具男子在废墟', st.enemies.some((e) => e.key === 'dcMask' && e.location === '03327a'), true);
eq('第一幕 2 线索', st.act.clues, 2);
eq('议程 1 上限 7', st.agenda.max, 7);

const h = st.enemies.find((e) => e.key === 'dcHastur1');
eq('哈斯塔攻击所有调查员', h.attackAllAnywhere, true);
eq('剧情期间哈斯塔不能被击败', h.cannotDefeat, true);
h.damageTaken = 3;
E.SCENARIOS.oa_03316.hooks.roundEnd(st);
eq('哈斯塔受伤 3 点推进疯狂沉溺', st.agenda.cardId, '03318');
h.damageTaken = 5;
E.SCENARIOS.oa_03316.hooks.roundEnd(st);
eq('哈斯塔受伤 5 点推进疯狂灭亡', st.agenda.cardId, '03319');

st.flags.dcSecret = true;
E.SCENARIOS.oa_03316.hooks.enemyDefeated(st, { enemy: h });
eq('击败哈斯塔触发 R1', st.pendingResolution.choices[0], 'R1');

st = E.createInitial([], rng, { scenario: 'oa_03316', flags: { dcVariant: 2 } });
eq('版本二使用哈斯塔 03333', st.enemies.some((e) => e.key === 'dcHastur2'), true);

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

/* 03316 三版搜寻与翻面 */
st = newGame('oa_03316');
st.locations['03327a'].clues = 0;
st.inv.location = '03327a';
st.act.stage = 3;
st.act.cardId = '03324';
E.SCENARIOS.oa_03316.act[4].action.use(st, st.inv);
eq('废墟翻面到 03327c', st.locations['03327a'].cardId, '03327c');

st = newGame('oa_03316');
st.act.stage = 2;
st.act.cardId = '03321a';
const dcMask1 = st.enemies.find((e) => e.key === 'dcMask');
st.inv.location = dcMask1.location;
E.SCENARIOS.oa_03316.act[1].action.use(st, st.inv);
eq('版本一行动推进第三幕', st.act.cardId, '03324');

st = E.createInitial([], rng, { scenario: 'oa_03316', flags: { dcVariant: 2 } });
st.act.stage = 2;
const dcMask2 = st.enemies.find((e) => e.key === 'dcMask');
st.inv.location = dcMask2.location;
E.SCENARIOS.oa_03316.act[2].action.use(st, st.inv);
eq('版本二行动能力推进第三幕', st.act.cardId, '03324');
eq('版本二面具被移出', st.enemies.some((e) => e.key === 'dcMask'), false);

/* 03316 旧神标记：无神智调查员攻击哈斯塔 */
st = E.createInitial([], rng, { scenario: 'oa_03316', flags: { dcVariant: 2 } });
const h2 = st.enemies.find((e) => e.key === 'dcHastur2');
st.phase = 'investigation';
st.inv.location = '03331';
st.inv.horror = st.inv.maxSanity;
st.inv.actions = 3;
const hpH = h2.health;
E.act(st, { type: 'fight', enemy: h2.id }, st.inv.id, rng);
eq('无神智攻击哈斯塔的标记视为自动失败', st.lastTest.token, 'auto');
eq('无神智攻击未造成伤害', h2.health, hpH);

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
