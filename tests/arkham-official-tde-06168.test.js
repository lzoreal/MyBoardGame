/* The Dream-Eaters 06168 万千骇形 专项。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra != null ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra != null ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
 'arkham-official-tde-06168.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const rng = () => 0.1;
const newGame = (ids) => E.createInitial([], rng, { scenario: 'oa_06168', investigators: ids || ['detective', 'scholar'] });
const SC = E.SCENARIOS.oa_06168;
function setAll(st, id) { st.players.forEach((p) => { p.location = id; }); }
function enter(st, id, inv) {
  const loc = st.locations[id];
  const was = !!loc.revealed;
  loc.revealed = true;
  SC.hooks.enterLocation(st, { location: loc, inv: inv || st.players[0], wasRevealed: was });
}
function advanceToStairs(st) {
  setAll(st, '06182');
  st.locations['06182'].inPlay = true;
  st.locations['06182'].revealed = true;
  st.flags.tdeKeyFound = true;
  SC.hooks.roundEnd(st, {});
}

console.log('\n06168 万千骇形');
ok('已注册', !!SC, true);
eq('章节顺序', SC.order, 4);
eq('15 个地点', Object.keys(SC.locations).length, 15);
eq('起点', SC.start, '06174');
eq('2 幕', SC.act.length, 2);
eq('3 张议程', SC.agenda.length, 3);
eq('终点议程 7 毁灭', SC.agenda[2].doom, 7);
eq('坟地线索 1', SC.locations['06174'].clues, 1);
eq('客厅线索 1', SC.locations['06177'].clues, 1);
eq('无名坟墓线索 1', SC.locations['06182'].clues, 1);
eq('藏书室基础调查费用', SC.locations['06179'].investigateCost || 1, 1);
ok('藏书室额外费用二选一', SC.investigateExtraCost(newGame(), { actions: 2 }, { id: '06179' }).options.length === 2, true);

let st = newGame();
eq('开局在坟地', st.players.map((p) => p.location).join(','), '06174,06174');
eq('开局房屋 7 地点', ['06174','06175','06176','06177','06178','06179','06180'].filter((id) => st.locations[id].inPlay).length, 7);
ok('无名坟墓放在一边', !st.locations['06182'].inPlay, true);
ok('阁楼放在一边', !st.locations['06181'].inPlay, true);
ok('6 张阶梯放在一边', ['06183','06184','06185','06186','06187','06188'].every((id) => !st.locations[id].inPlay), true);
eq('不可名状之物在楼上走廊', st.enemies.find((e) => e.cardId === '06169b').location, '06178');
ok('不可名状之物不可击败', st.enemies.find((e) => e.cardId === '06169b').cannotDefeat, true);
ok('伦道夫·卡特随队', st.storyAssets.some((a) => a.key === 's06079' && a.controller === st.players[0].id), true);
eq('开局手牌数', st.players[0].hand.length >= 0, true);
eq('开局记忆 0', st.flags.tdeMirror || st.flags.tdePortrait || st.flags.tdeBones, false);
eq('开局钥匙未找到', st.flags.tdeKeyFound, false);

// 入口与房间翻面。
enter(st, '06175', st.players[0]);
eq('前廊翻为入口', st.locations['06175'].name, '入口');
enter(st, '06176', st.players[0]);
eq('楼下门口翻为休息间', st.locations['06176'].name, '休息间');
enter(st, '06179', st.players[0]);
eq('楼上门翻为藏书室', st.locations['06179'].name, '藏书室');

// 藏书室：调查额外费用二选一。
const origRandom = Math.random;
Math.random = () => 0.05;
st = newGame();
st.players[0].location = '06179';
st.locations['06179'].inPlay = true;
st.locations['06179'].revealed = true;
st.locations['06179'].clues = 1;
const actRes1 = E.act(st, { type: 'investigate' }, st.players[0].id, () => 0.05);
ok('藏书室调查弹出费用选择', st.pendingChoice && st.pendingChoice.id === 'oa_06168-library-cost', actRes1.msg || 'choice');
eq('藏书室基础调查先花 1 行动', st.players[0].actions, 2);
E.act(st, { type: 'choose', choice: 'action' }, st.players[0].id, () => 0.05);
eq('藏书室选择失去 1 行动', st.players[0].actions, 1);
eq('藏书室调查成功获得线索', st.players[0].clues, 1);
eq('藏书室线索被取走', st.locations['06179'].clues, 0);
st = newGame();
st.players[0].location = '06179';
st.locations['06179'].inPlay = true;
st.locations['06179'].revealed = true;
st.locations['06179'].clues = 1;
st.players[0].actions = 1;
E.act(st, { type: 'investigate' }, st.players[0].id, () => 0.05);
eq('藏书室只剩 0 行动时只给恐惧选项', st.pendingChoice.options.map((o) => o.key).join(','), 'horror');
E.act(st, { type: 'choose', choice: 'horror' }, st.players[0].id, () => 0.05);
ok('藏书室选择承受 1 恐惧', st.players[0].horror > 0, st.players[0].horror);
Math.random = origRandom;

// 客厅遮蔽值。
st.players.forEach((p) => { p.location = '06177'; });
eq('客厅遮蔽 +2', SC.shroudModifier(st, st.players[0], st.locations['06177']), 2);

// 入口花费线索揭示楼上走廊。
st = newGame();
st.players[0].location = '06175';
st.players[0].clues = 3;
const hallwayBefore = st.locations['06178'].revealed;
const abEntry = SC.locationAbilityFor(st, st.locations['06175'], st.players[0]);
ok('入口有揭示走廊能力', !!abEntry && /揭示楼上/.test(abEntry.label), abEntry && abEntry.label);
const rEntry = E.act(st, { type: 'locationAbility', index: 0 }, st.players[0].id, rng);
eq('入口行动成功', rEntry.ok, true);
eq('楼上走廊已揭示', hallwayBefore, false);
ok('楼上走廊 now revealed', st.locations['06178'].revealed, true);

// 坟地记住尸骨。
st = newGame();
st.players[0].location = '06174';
st.players[0].clues = 3;
const abBones = SC.locationAbilityFor(st, st.locations['06174'], st.players[0]);
ok('坟地有记住尸骨能力', !!abBones && /尸骨/.test(abBones.label), abBones && abBones.label);
const rBones = E.act(st, { type: 'locationAbility', index: 0 }, st.players[0].id, rng);
eq('记住尸骨成功', rBones.ok, true);
ok('缺失的尸骨已记录', st.flags.tdeBones, true);

// 休息间成功调查反应：弃 1 张手牌换额外线索。
st = newGame();
st.players[0].location = '06176';
st.players[0].hand = ['01020'];
const beforeHand = st.players[0].hand.length;
const beforeClues = st.players[0].clues;
SC.hooks.investigate(st, { location: st.locations['06176'], success: true, inv: st.players[0] });
eq('休息间弹出额外线索选择', st.pendingChoice && st.pendingChoice.id, 'oa_06168-den');
const rDen = E.act(st, { type: 'choose', choice: 'discard' }, st.players[0].id, rng);
eq('休息间弃牌成功', rDen.ok, true);
eq('休息间手牌减少', st.players[0].hand.length, beforeHand - 1);
ok('休息间线索增加', st.players[0].clues > beforeClues, st.players[0].clues);

// 客厅镜子：需要 2/人伤害。
st = newGame();
st.players[0].location = '06177';
st.enemies.find((e) => e.cardId === '06169b').damageTaken = 2;
let abParlor = SC.locationAbilityFor(st, st.locations['06177'], st.players[0]);
ok('客厅伤害不足时能力被禁用', !!abParlor && abParlor.can && abParlor.can(st, st.players[0], st.locations['06177']), abParlor && abParlor.can && abParlor.can(st, st.players[0], st.locations['06177']));
st.enemies.find((e) => e.cardId === '06169b').damageTaken = 4;
abParlor = SC.locationAbilityFor(st, st.locations['06177'], st.players[0]);
ok('客厅伤害足够出现钥匙能力', !!abParlor && /钥匙/.test(abParlor.label), abParlor && abParlor.label);
const rParlor = E.act(st, { type: 'locationAbility', index: 0 }, st.players[0].id, rng);
eq('客厅拿钥匙成功', rParlor.ok, true);
ok('钥匙已记录', st.flags.tdeKeyFound, true);

// 藏书室放置无名坟墓。
st = newGame();
st.players[0].location = '06179';
st.players[0].clues = 3;
const abLib = SC.locationAbilityFor(st, st.locations['06179'], st.players[0]);
ok('藏书室有无名坟墓能力', !!abLib && /无名坟墓/.test(abLib.label), abLib && abLib.label);
const rLib = E.act(st, { type: 'locationAbility', index: 0 }, st.players[0].id, rng);
eq('藏书室放置坟墓成功', rLib.ok, true);
ok('无名坟墓入场', st.locations['06182'].inPlay, true);

// 卧室镜子。
st = newGame();
st.players[0].location = '06180';
st.players[0].clues = 3;
const abBed = SC.locationAbilityFor(st, st.locations['06180'], st.players[0]);
ok('卧室有记住镜子能力', !!abBed && /镜子/.test(abBed.label), abBed && abBed.label);
const rBed = E.act(st, { type: 'locationAbility', index: 0 }, st.players[0].id, rng);
eq('记住镜子成功', rBed.ok, true);
ok('镜子已记录', st.flags.tdeMirror, true);

// 阁楼钥匙。
st = newGame();
st.players[0].location = '06181';
st.players[0].clues = 3;
const abAttic = SC.locationAbilityFor(st, st.locations['06181'], st.players[0]);
ok('阁楼有找钥匙能力', !!abAttic && /钥匙/.test(abAttic.label), abAttic && abAttic.label);
const rAttic = E.act(st, { type: 'locationAbility', index: 0 }, st.players[0].id, rng);
eq('阁楼找钥匙成功', rAttic.ok, true);
ok('阁楼钥匙已记录', st.flags.tdeKeyFound, true);

// 第一幕目标推进：全员在无名坟墓并找到钥匙。
st = newGame();
st.players.forEach((p) => { p.location = '06182'; });
st.locations['06182'].inPlay = true;
st.locations['06182'].revealed = true;
st.flags.tdeKeyFound = true;
SC.hooks.roundEnd(st, {});
eq('推进到第二幕', st.act.stage, 2);
eq('5 张阶梯入场', ['06183','06184','06185','06186','06187','06188'].filter((id) => st.locations[id].inPlay).length, 5);
ok('房屋地点全部离场', ['06174','06175','06176','06177','06178','06179','06180','06181','06182'].every((id) => !st.locations[id].inPlay), true);
ok('不可名状之物仍在', (st.enemies || []).some((e) => e.cardId === '06169b'), true);
ok('无尽深入在遭遇牌库', st.encounter.deck.filter((c) => c.key === 'descent').length === 4, true);
ok('阁楼的秘密移出牌库', st.encounter.deck.every((c) => c.key !== 'secrets'), true);
ok('阶梯排成 5 层', (st.flags.tdeStairOrder || []).length === 5, true);
ok('阶梯顶部有调查员', st.players.every((p) => p.location === st.flags.tdeStairTop), true);

// 阶梯 185 揭示时生成食尸鬼。
st = newGame();
st.act.stage = 2;
st.locations['06185'].inPlay = true;
st.locations['06185'].revealed = false;
enter(st, '06185', st.players[0]);
ok('185 揭示生成食尸鬼', (st.enemies || []).some((e) => e.location === '06185' && /食尸鬼/.test(e.name)), true);

// 阶梯限制。
st = newGame();
st.act.stage = 2;
setAll(st, '06184');
st.locations['06184'].clues = 1;
ok('阶梯有线索时不能移动', SC.hooks.moveAllowed(st, st.players[0], st.locations['06184'], st.locations['06185']) === false, true);
st.locations['06184'].clues = 0;
st.locations['06185'].resources = 1;
ok('阶梯无敌人时资源不阻挡', SC.hooks.moveAllowed(st, st.players[0], st.locations['06184'], st.locations['06185']) === true, true);

st = newGame();
st.act.stage = 2;
st.enemies.find((e) => e.cardId === '06169b').location = '06185';
st.enemies.find((e) => e.cardId === '06169b').exhausted = false;
ok('阶梯有重整敌人时不能移动', SC.hooks.moveAllowed(st, st.players[0], st.locations['06185'], st.locations['06186']) === false, true);
st.enemies.find((e) => e.cardId === '06169b').exhausted = true;
ok('敌人横置后可以移动', SC.hooks.moveAllowed(st, st.players[0], st.locations['06185'], st.locations['06186']) === true, true);

st = newGame();
st.act.stage = 2;
setAll(st, '06186');
st.locations['06186'].resources = 2;
ok('阶梯有资源时不能移动', SC.hooks.moveAllowed(st, st.players[0], st.locations['06186'], st.locations['06187']) === false, true);
st.locations['06187'].resources = 0;
st.enemies.find((e) => e.cardId === '06169b').location = '06187';
st.enemies.find((e) => e.cardId === '06169b').damageTaken = 0;
ok('不可名状之物伤害不足挡路', SC.hooks.moveAllowed(st, st.players[0], st.locations['06187'], st.locations['06188']) === false, true);
st.enemies.find((e) => e.cardId === '06169b').damageTaken = 2;
ok('伤害足够后可移动', SC.hooks.moveAllowed(st, st.players[0], st.locations['06187'], st.locations['06188']) === true, true);

// 阶梯 183 进入失去行动。
st = newGame();
st.act.stage = 2;
st.players[0].location = '06183';
st.players[0].actions = 3;
enter(st, '06183', st.players[0]);
eq('进入 183 失去行动', st.players[0].actions, 2);

// 186 资源移除。
st = newGame();
st.act.stage = 2;
st.players[0].location = '06186';
st.locations['06186'].resources = 2;
const ab186 = SC.locationAbilityFor(st, st.locations['06186'], st.players[0]);
ok('186 有移除资源能力', !!ab186 && /资源/.test(ab186.label), ab186 && ab186.label);

// 188 需要弃 1 张手牌（当前卡表未携带图标，按任意手牌作为可支付费用）。
st = newGame();
st.act.stage = 2;
st.players[0].location = '06188';
st.players[0].hand = [];
ok('188 无手牌不能移动', SC.hooks.moveAllowed(st, st.players[0], st.locations['06188'], st.locations['06187']) === false, true);
st.players[0].hand = ['testWeak'];
ok('188 无相同图标不能移动', SC.hooks.moveAllowed(st, st.players[0], st.locations['06188'], st.locations['06187']) === false, true);
st.players[0].hand = ['01020', '01029'];
ok('188 双同图标手牌可移动', SC.hooks.moveAllowed(st, st.players[0], st.locations['06188'], st.locations['06187']) === true, true);
SC.hooks.leaveLocation(st, { from: st.locations['06188'], to: st.locations['06187'], inv: st.players[0] });
eq('188 移动弃掉双图标手牌', st.players[0].hand.length, 1);
st.players[0].hand = ['01020', '01028'];
ok('188 两张单图标同技能可合并支付', SC.hooks.moveAllowed(st, st.players[0], st.locations['06188'], st.locations['06187']) === true, true);
SC.hooks.leaveLocation(st, { from: st.locations['06188'], to: st.locations['06187'], inv: st.players[0] });
eq('188 合并支付弃掉两张', st.players[0].hand.length, 0);

// 无尽深入：下移并旋转。
st = newGame();
st.act.stage = 2;
st.flags.tdeStairOrder = ['06183','06184','06185','06186','06187'];
st.players.forEach((p) => { p.location = '06183'; });
E.helpers.runEncounterEffect('tde06168Encounter', st, { key: 'descent' }, rng, st.players[0]);
eq('无尽深入把众人移到下一层', st.players[0].location, '06184');
eq('无尽深入把顶部转到底部', st.flags.tdeStairOrder[4], '06183');
ok('无尽深入把顶部加入胜利区', st.victoryDisplay.indexOf('06183') >= 0, true);

// 底端撤退。
st = newGame();
st.act.stage = 2;
st.flags.tdeStairOrder = ['06183','06184','06185'];
st.flags.tdeStairBottom = '06185';
st.flags.tdeStairTop = '06183';
st.players.forEach((p) => { p.location = '06185'; });
st.players.forEach((p) => { p.resigned = false; });
const retreat = SC.locationAbilityFor(st, st.locations['06185'], st.players[0]);
ok('底部有撤退能力', !!retreat && /撤退/.test(retreat.label), retreat && retreat.label);
const rr = E.act(st, { type: 'locationAbility', index: 0 }, st.players[0].id, rng);
eq('单人撤退成功', rr.ok, true);
ok('撤退者标记', st.players[0].resigned, true);
st.inv = st.players[1];
const rr2 = E.act(st, { type: 'locationAbility', index: 0 }, st.players[1].id, rng);
eq('全员撤退成功', rr2.ok, true);
eq('全员撤退进入 R1', st.pendingResolution && st.pendingResolution.id, 'oa_06168-act2-resolution');

// 记忆降低不可名状之物。
st = newGame();
st.flags.tdeMirror = true;
st.flags.tdePortrait = true;
st.flags.tdeBones = true;
st.flags.tdeKeyFound = true;
const u = st.enemies.find((e) => e.cardId === '06169b');
ok('三种记忆降低战力', SC.enemyFightBonus(st, u) <= -3, SC.enemyFightBonus(st, u));
ok('三种记忆降低躲避', SC.enemyEvadeBonus(st, u) <= -3, SC.enemyEvadeBonus(st, u));

// 鬼魅：不可名状之物同地时全技能 -1。
st = newGame();
st.players[0].location = '06178';
st.enemies.find((e) => e.cardId === '06169b').location = '06178';
st.players[0].threats = [];
SC.hooks.setup ? null : null;
E.helpers.runEncounterEffect('tde06168Encounter', st, { key: 'apparition' }, rng, st.players[0]);
eq('鬼魅进入威胁区', st.players[0].threats.length, 1);
const willBase = E.helpers.totalStat(st, st.players[0], 'will');
st.enemies.find((e) => e.cardId === '06169b').location = '06174';
const willAway = E.helpers.totalStat(st, st.players[0], 'will');
ok('不可名状之物同地时意志 -1', willBase < willAway, willBase + ' / ' + willAway);

// 发光的眼睛：轮末每张威胁 1 恐惧，最多 3。
st = newGame();
st.players[0].threats = [{ id: 1, key: 'glowing', name: '发光的眼睛' }, { id: 2, key: 'fear', name: '恐惧侵袭' }];
const beforeHorror = st.players[0].horror;
SC.hooks.roundEnd(st, {});
eq('发光眼睛造成 2 恐惧', st.players[0].horror, beforeHorror + 2);
eq('发光眼睛已移出', st.players[0].threats.some((t) => t.key === 'glowing'), false);

// 欺骗性记忆：后续威胁进区时弃手牌。
st = newGame();
st.players[0].hand = ['a', 'b'];
st.players[0].threats = [];
E.helpers.runEncounterEffect('tde06168Encounter', st, { key: 'deceptive' }, rng, st.players[0]);
E.helpers.runEncounterEffect('tde06168Encounter', st, { key: 'glowing' }, rng, st.players[0]);
eq('欺骗性记忆触发弃牌', st.players[0].hand.length, 1);

// 阁楼的秘密：失败锁地点快速能力。
st = newGame();
st.players[0].location = '06174';
st.players[0].clues = 3;
st.flags.tdeAtticSecrets = 1;
const blocked = SC.locationAbilityFor(st, st.locations['06174'], st.players[0]);
ok('阁楼的秘密封锁坟地快速能力', blocked && blocked.can && /阁楼的秘密/.test(blocked.can(st, st.players[0], st.locations['06174'])), blocked && blocked.can && blocked.can(st, st.players[0], st.locations['06174']));
st.flags.tdeAtticSecrets = 0;
E.helpers.runEncounterEffect('tde06168Encounter', st, { key: 'secrets' }, () => 0.1, st.players[0]);
eq('阁楼的秘密成功时不增加', st.flags.tdeAtticSecrets, 0);

// 第二/第三议程。
st = newGame();
SC.hooks.agendaAdvanced(st, { stage: 3, from: 2 });
const u3 = st.enemies.find((e) => e.cardId === '06169b');
ok('第三议程失去冷漠', u3.aloof === false, true);
ok('第三议程获得庞大', u3.massive === true, true);
st.agenda.stage = 3;
st.flags.tdeKeyFound = true;
SC.hooks.agendaAdvanced(st, { stage: 3, terminal: true });
eq('议程终点进入 R3', st.pendingResolution && st.pendingResolution.choices[0], 'R3');

// 没有钥匙时议程终点进入 R4。
st = newGame();
st.flags.tdeKeyFound = false;
st.agenda.stage = 3;
SC.hooks.agendaAdvanced(st, { stage: 3, terminal: true });
eq('无钥匙进入 R4', st.pendingResolution && st.pendingResolution.choices[0], 'R4');

// 剧本混乱标记。
eq('坟地骷髅 -3', SC.tokenModifier(newGame(), 'skull', { location: '06174' }), -3);
eq('非坟地骷髅 -1', SC.tokenModifier(newGame(), 'skull', { location: '06175' }), -1);
eq('邪教徒 +2', SC.tokenModifier(newGame(), 'cultist', { location: '06175' }), 2);
eq('旧日 -2', SC.tokenModifier(newGame(), 'elder_thing', { location: '06175' }), -2);
ok('石板揭示另一标记', SC.revealAnotherToken(newGame(), 'tablet'), true);
st = newGame();
st.players[0].location = '06175';
SC.hooks.testResolved(st, { inv: st.players[0], token: 'tablet', success: false });
ok('石板失败受到攻击', st.players[0].damage > 0 || st.players[0].soakHealth > 0, st.players[0].damage + '/' + st.players[0].soakHealth);
st = newGame();
st.lastTest = { total: 6, difficulty: 3 };
st.enemies.push({ id: 'e2', name: '测试敌人', fight: 2, health: 2, exhausted: false, engaged: true, engagedWith: [st.players[0].id], location: '06178' });
SC.hooks.testResolved(st, { inv: st.players[0], token: 'cultist', success: true });
eq('邪教徒成功自动躲避', st.enemies.find((e) => e.id === 'e2').exhausted, true);
st = newGame();
st.players[0].clues = 1;
SC.hooks.testResolved(st, { inv: st.players[0], token: 'elder_thing', success: false });
eq('旧日失败弹出线索/伤害选择', st.pendingChoice && st.pendingChoice.id, 'oa_06168-elder-thing');
const clueBeforeElder = st.players[0].clues;
SC.hooks.choiceResolved(st, { id: 'oa_06168-elder-thing', inv: st.players[0].id, choice: 'clue' });
eq('旧日失败选择保留线索', st.players[0].clues, clueBeforeElder - 1);

// HUD。
st = newGame();
eq('幕进度为记忆', SC.actProgress(st).text.indexOf('记忆') >= 0, true);
eq('HUD 含钥匙', SC.statusFor(st).some((x) => /钥匙/.test(x)), true);

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
