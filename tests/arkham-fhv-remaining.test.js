/* 荒野盛宴剩余章节：10605 / 10626 专项测试（10549 见 arkham-10549.test.js） */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
function eq(name, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) { pass++; console.log('  ok   ' + name + ' = ' + a); }
  else { fail++; console.log('  FAIL ' + name + ' got=' + a + ' want=' + b); }
}
global.window = {};
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-all.js', 'arkham-official-fhv-remaining.js',
  'arkham-official-parallel.js', 'arkham-official-variants.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const mk = (id) => E.createInitial([], () => 0.2, { scenario: id, investigators: ['detective'] });
function finishLnSetup(st) {
  while (st.pendingChoice && st.pendingChoice.id === 'lnSetup') {
    const item = st.pendingChoice.data.item;
    const pick = item.kind === 'start' ? 'oa_10626_10630' : item.kind === 'decoy' ? 'oa_10626_10632' : item.kind === 'trap' ? 'oa_10626_10635' : 'oa_10626_10634';
    E.SCENARIOS.oa_10626.hooks.choiceResolved(st, { choice: pick });
  }
}

console.log('\n== 10605 扭曲空洞 ==');
{
  const st = mk('oa_10605');
  eq('起始微光林地', st.inv.location, 'oa_10605_10612');
  eq('起始地四周4处树林', st.locations.oa_10605_10612.links.length, 4);
  eq('山谷提灯在场', st.storyAssets[0].key, 'twLantern');
  eq('开局不能撤退', E.SCENARIOS.oa_10605.canResign, false);
  eq('初始黑暗等级1', st.flags.twDarkness, 1);
  eq('找到伯蒂之前不能撤退', E.SCENARIOS.oa_10605.resignGuard(st), false);
  eq('树林牌库剩余8张含扭曲空洞', st.flags.twWoods.length, 8);
  eq('树林副本按官方数量生成', Object.values(st.locations).filter((l) => l.cardCode && l.cardCode !== '10621').length, 14);
  eq('曲折小径三张实体副本', Object.values(st.locations).filter((l) => l.cardCode === '10618').length, 3);
  eq('副本共用卡面文字', st.locations.oa_10605_10618b.name, '扭曲小路');
  eq('扭曲空洞在牌库底', st.flags.twWoods[st.flags.twWoods.length - 1], 'oa_10605_10621');

  const linksBefore = st.locations.oa_10605_10614.links.length;
  st.inv.location = 'oa_10605_10614';
  E.SCENARIOS.oa_10605.hooks.enterLocation(st, { to: 'oa_10605_10614', inv: st.inv, wasRevealed: false });
  eq('中毒沼泽已揭示', st.locations.oa_10605_10614.revealed, true);
  ok('揭示后四周放置4张', st.locations.oa_10605_10614.links.length >= linksBefore + 4, st.locations.oa_10605_10614.links.length);
  ok('揭示会消耗树林牌库', st.flags.twWoods.length < 5, st.flags.twWoods.length);

  const darkSt = mk('oa_10605');
  darkSt.locations.oa_10605_10612.links = [];
  darkSt.locations.oa_10605_10615.links = [];
  darkSt.inv.location = 'oa_10605_10615';
  darkSt.locations.oa_10605_10615.inPlay = true;
  darkSt.locations.oa_10605_10615.revealed = true;
  darkSt.storyAssets[0].location = 'oa_10605_10612';
  const beforeHorror = darkSt.inv.horror;
  E.SCENARIOS.oa_10605.hooks.investigationEnded(darkSt);
  ok('黑暗地点无追击敌人时受1恐惧', darkSt.inv.horror > beforeHorror, darkSt.inv.horror - beforeHorror);
  ok('没有敌人时不会生成追击区敌人', darkSt.enemies.length === 0, darkSt.enemies.length);

  const actSt = mk('oa_10605');
  actSt.inv.location = 'oa_10605_10617';
  actSt.inv.clues = 3;
  actSt.locations.oa_10605_10617.inPlay = true;
  actSt.locations.oa_10605_10617.revealed = true;
  E.SCENARIOS.oa_10605.hooks.roundEnd(actSt);
  eq('同一巢穴共同花3线索进入第二幕', actSt.act.stage, 2);
  eq('第二幕0线索', actSt.act.clues, 0);

  const fin = mk('oa_10605');
  fin.act.stage = 2; fin.act.clues = 0; fin.act.cardId = '10608';
  fin.inv.location = 'oa_10605_10621';
  fin.inv.clues = 2;
  fin.locations.oa_10605_10621.inPlay = true;
  fin.locations.oa_10605_10621.revealed = true;
  E.SCENARIOS.oa_10605.hooks.roundEnd(fin);
  eq('第二幕在扭曲空洞花2线索进入结局', fin.flags.twFinal, true);
  eq('结局阶段才能撤退', E.SCENARIOS.oa_10605.canResign, true);
  eq('第三幕回到山谷', fin.act.stage, 3);
  eq('伯蒂入场', fin.storyAssets.some((a) => a.key === 'twBertie'), true);
  eq('找到伯蒂之后可以撤退', E.SCENARIOS.oa_10605.resignGuard(fin), true);
  eq('类熊混种在扭曲空洞', fin.enemies.filter((e) => e.cardId === '10607b' && e.location === 'oa_10605_10621').length, 1);
  ok('结局阶段铺设12/13处树林', Object.keys(fin.locations).filter((id) => fin.locations[id].inPlay).length >= 12, Object.keys(fin.locations).filter((id) => fin.locations[id].inPlay).length);
  eq('结局不再出现通用西方树林', Object.keys(fin.locations).filter((id) => fin.locations[id].inPlay && fin.locations[id].name === '西方树林').length, 0);
  eq('1–2 人结局铺 12 张官方树林', Object.keys(fin.locations).filter((id) => id !== 'oa_10605_10621' && fin.locations[id].inPlay).length, 12);

  const fin3 = E.createInitial([], () => 0.2, { scenario: 'oa_10605', investigators: ['detective', 'scholar', 'guardian'] });
  eq('3–4 人设置只移出 1 张树林', fin3.flags.twRemoved.length, 1);
  fin3.act.stage = 2; fin3.inv.location = 'oa_10605_10621';
  fin3.players.forEach((p) => { p.location = 'oa_10605_10621'; p.clues = 2; });
  fin3.locations.oa_10605_10621.inPlay = true;
  E.SCENARIOS.oa_10605.hooks.roundEnd(fin3);
  eq('3–4 人结局铺 13 张官方树林', Object.keys(fin3.locations).filter((id) => id !== 'oa_10605_10621' && fin3.locations[id].inPlay).length, 13);
  eq('13 张布局顶部中央有树林', !!fin3.flags.twGrid['50,-6'], true);
  eq('12 张布局顶部中央留空', !!fin.flags.twGrid['50,-6'], false);
  eq('罗莎 Codex Ω 逐个调查员选择', fin.pendingChoice && fin.pendingChoice.id, 'twOmega');
  const omegaClues = fin.inv.clues;
  E.SCENARIOS.oa_10605.hooks.choiceResolved(fin, { choice: 'clue' });
  eq('Codex Ω 获得线索', fin.inv.clues, omegaClues + 1);
  eq('Codex Ω 队列结束', fin.pendingChoice, null);

  const shroudSt = mk('oa_10605');
  shroudSt.flags.twDarkness = 3;
  eq('扭曲小路隐藏值等于黑暗等级', E.SCENARIOS.oa_10605.shroudModifier(shroudSt, shroudSt.inv, shroudSt.locations.oa_10605_10618, 2), 3);
  eq('茂盛灌丛隐藏值扣黑暗', E.SCENARIOS.oa_10605.shroudModifier(shroudSt, shroudSt.inv, shroudSt.locations.oa_10605_10615, 6), 3);

  const urs = fin.enemies.find((e) => e.cardId === '10607b');
  E.registerHook && null;
  fin.act.stage = 2; fin.flags.twFinal = false; urs.health = 0;
  const defeatReq = { enemy: urs };
  E.SCENARIOS.oa_10605.hooks.enemyWouldBeDefeated ? E.SCENARIOS.oa_10605.hooks.enemyWouldBeDefeated(fin, defeatReq) : null;
  eq('类熊混种战斗中被击败时拦截', defeatReq.prevented, true);
  eq('类熊混种被拦截后进入追击区', fin.flags.twPursuit.some((e) => e.cardId === '10607b'), true);

  const stalk = mk('oa_10605');
  E.helpers.runEncounterEffect('twStalker', stalk, { name: '猎踪混种' }, () => 0.2, stalk.inv);
  eq('猎踪混种进入追击区', stalk.flags.twPursuit.length, 1);
  eq('猎踪混种不在场', stalk.enemies.length, 0);

  const peekSt = mk('oa_10605');
  peekSt.locations.oa_10605_10618.inPlay = true;
  peekSt.locations.oa_10605_10618.revealed = true;
  peekSt.inv.location = 'oa_10605_10618';
  peekSt.locations.oa_10605_10618.links = ['oa_10605_10612'];
  peekSt.locations.oa_10605_10612.inPlay = true;
  E.SCENARIOS.oa_10605.hooks.investigate(peekSt, { inv: peekSt.inv, location: peekSt.locations.oa_10605_10618, success: true });
  eq('弯曲小径发现线索后记录相邻地点', peekSt.flags.twPeek, ['oa_10605_10612']);
  eq('弯曲小径出现移动选项', E.SCENARIOS.oa_10605.locationAbilitiesFor(peekSt, peekSt.locations.oa_10605_10618, peekSt.inv).some((a) => a.label.indexOf('快速：移动到相邻的') >= 0), true);

  const official = mk('oa_10605');
  eq('官方地点名：荧光草地', official.locations.oa_10605_10612.name, '荧光草地');
  eq('荧光草地0线索', official.locations.oa_10605_10612.clues0, 0);
  eq('官方地点名：尸林', official.locations.oa_10605_10619.name, '尸林');
  eq('罗莎博士随第一调查员入场', official.storyAssets.some((a) => a.key === 'twRosa'), true);
  eq('罗莎提供智力+1', E.SCENARIOS.oa_10605.statModifier(official, official.players.find((p) => String(p.id) === String(official.storyAssets.find((a) => a.key === 'twRosa').controller)), 'int'), 1);
  eq('罗莎提供敏捷+1', E.SCENARIOS.oa_10605.statModifier(official, official.players.find((p) => String(p.id) === String(official.storyAssets.find((a) => a.key === 'twRosa').controller)), 'agi'), 1);
  eq('遭遇牌库收入四组官方遭遇牌', official.encounter.deck.length >= 14, true);
  eq('遭遇牌库含虫群', official.encounter.deck.some((c) => c.cardId === '10676' || c.name === '虫群'), true);
  eq('遭遇牌库含精神孢子', official.encounter.deck.some((c) => c.cardId === '10740' || c.name === '精神孢子'), true);

  eq('茂盛灌丛隐藏值随黑暗降低', E.SCENARIOS.oa_10605.shroudModifier(official, official.inv, official.locations.oa_10605_10615, 6), 5);
  official.storyAssets.find((a) => a.key === 'twLantern').location = 'oa_10605_10621'; official.locations.oa_10605_10616.revealed = true; official.locations.oa_10605_10616.inPlay = true;
  eq('黑暗中的蘑菇园隐藏值2', E.SCENARIOS.oa_10605.shroudModifier(official, official.inv, official.locations.oa_10605_10616, 2), 2);
  official.storyAssets.find((a) => a.key === 'twLantern').location = 'oa_10605_10616';
  eq('提灯照亮蘑菇园后隐藏值+2', E.SCENARIOS.oa_10605.shroudModifier(official, official.inv, official.locations.oa_10605_10616, 2), 4);

  const lowest = mk('oa_10605');
  lowest.locations.oa_10605_10613.inPlay = true;
  lowest.flags.twPlacing = true;
  lowest.flags.twPursuit = [
    { id: 'hi', name: '高斗', fight: 5, maxHealth: 5 },
    { id: 'lo', name: '低斗', fight: 1, maxHealth: 3 }
  ];
  E.SCENARIOS.oa_10605._revealTw(lowest, 'oa_10605_10613', lowest.inv);
  eq('枯疫空地生成最低攻击的追击敌人', lowest.enemies[0] && lowest.enemies[0].id, 'lo');
  eq('枯疫空地不再把最高攻击敌人拉出', lowest.flags.twPursuit.length, 1);

  const marsh = mk('oa_10605');
  marsh.locations.oa_10605_10614.inPlay = true;
  marsh.flags.twPlacing = true;
  E.SCENARIOS.oa_10605._revealTw(marsh, 'oa_10605_10614', marsh.inv);
  eq('毒沼交给玩家二选一', marsh.pendingChoice.id, 'twPoisonedMarsh');
  const dmg0 = marsh.inv.damage;
  E.SCENARIOS.oa_10605.hooks.choiceResolved(marsh, { choice: 'damage' });
  eq('毒沼选直接伤害', marsh.inv.damage, dmg0 + 1);

  const rot = mk('oa_10605');
  rot.locations.oa_10605_10619.inPlay = true;
  rot.locations.oa_10605_10619.revealed = true;
  const hor0 = rot.inv.horror;
  E.SCENARIOS.oa_10605.hooks.investigate(rot, { inv: rot.inv, location: rot.locations.oa_10605_10619, success: true });
  eq('尸林成功调查后受1恐惧', rot.inv.horror, hor0 + 1);

  const token = mk('oa_10605');
  token.inv.damage = 2;
  E.SCENARIOS.oa_10605.hooks.testResolved(token, { inv: token.inv, token: 'cultist', success: false });
  eq('教徒标记治愈1伤害', token.inv.damage, 1);

  const spores = mk('oa_10605');
  spores.inv.threats = [{ id: 'twSpores', name: '精神孢子' }];
  const sph = spores.inv.horror;
  E.SCENARIOS.oa_10605.hooks.cardDrawn(spores, { inv: spores.inv });
  E.SCENARIOS.oa_10605.hooks.cardDrawn(spores, { inv: spores.inv });
  eq('精神孢子每轮只触发一次', spores.inv.horror, sph + 1);

  const poison = mk('oa_10605');
  poison.act.stage = 2;
  E.helpers.runEncounterEffect('twPoisonblossom', poison, { name: '毒花' }, () => 0.2, poison.inv);
  eq('毒花夜间攻击2', poison.enemies[0].fight, 2);
  E.SCENARIOS.oa_10605.hooks.roundEnd(poison);
  eq('毒花轮末积累超生长', poison.enemies[0].overgrowth, 1);
  eq('超生长提高攻击', poison.enemies[0].fight, 3);

  const dark6 = mk('oa_10605');
  dark6.flags.twDarkness = 5;
  E.SCENARIOS.oa_10605.hooks.agendaAdvanced(dark6, { loop: true });
  eq('黑暗6级结束游戏', dark6.phase, 'ended');
  eq('黑暗6级全员1点肉体创伤', dark6.flags.campaignTrauma, 1);
}

console.log('\n== 10626 最长一夜 ==');
{
  const st = mk('oa_10626');
  eq('起始农舍', st.inv.location, 'oa_10626_10630');
  eq('农场+外围共10处', Object.keys(st.locations).length, 10);
  eq('四个方向外围农田齐备', Object.keys(st.flags.lnFieldDirs).length, 4);
  eq('从5张外围农田中随机用4张', new Set(Object.values(st.flags.lnFieldDirs)).size, 4);
  eq('类熊混种在西面农田', st.enemies.find((e) => e.cardId === '10643').location, st.flags.lnFieldDirs.w);
  eq('病俘在农舍', st.storyAssets.find((a) => a.key === 'lnCaptives').location, 'oa_10626_10630');
  eq('病俘10生命', st.storyAssets.find((a) => a.key === 'lnCaptives').health, 10);
  eq('阿贾克斯先放在一边', st.storyAssets.find((a) => a.key === 'lnAjax').inPlay, false);
  eq('敌方牌库14张', st.flags.lnEnemyDeck.length, 14);
  eq('羊角混种3张', st.flags.lnEnemyDeck.filter(function(k){return k==='10646';}).length, 3);
  eq('蜿蜒混种2张', st.flags.lnEnemyDeck.filter(function(k){return k==='10648';}).length, 2);
  eq('每名调查员开局2条线索', st.inv.clues, 2);
  eq('开局有待分配的防线', st.pendingChoice && st.pendingChoice.id, 'lnSetup');
  while (st.pendingChoice && st.pendingChoice.id === 'lnSetup') {
    const item = st.pendingChoice.data.item;
    const pick = item.kind === 'start' ? 'oa_10626_10630' : item.kind === 'decoy' ? 'oa_10626_10632' : item.kind === 'trap' ? 'oa_10626_10635' : 'oa_10626_10634';
    E.SCENARIOS.oa_10626.hooks.choiceResolved(st, { choice: pick });
  }
  eq('初始屏障/诱饵/陷阱各1', [st.flags.lnBarriers.length, st.flags.lnDecoys.length, st.flags.lnTraps.length], [1, 1, 1]);
  eq('农舍位于网格中心', [st.locations.oa_10626_10630.x, st.locations.oa_10626_10630.y], [58, 50]);
  eq('牧场在农舍上侧', [st.locations.oa_10626_10635.x, st.locations.oa_10626_10635.y], [58, 28]);
  eq('谷仓在农舍下侧', [st.locations.oa_10626_10634.x, st.locations.oa_10626_10634.y], [58, 72]);
  eq('谷仓揭示后阿贾克斯入场', (() => { E.SCENARIOS.oa_10626.hooks.enterLocation(st, { to: 'oa_10626_10634', inv: st.inv }); const a = st.storyAssets.find((x) => x.key === 'lnAjax'); return [a.inPlay, a.location, a.controller === st.inv.id]; })(), [true, 'oa_10626_10634', true]);
  eq('议程10毁灭', st.agenda.max, 10);

  st.flags.lnEnemyDeck = ['10644a', '10645a', '10646'];
  const doomCap = st.storyAssets.find((a) => a.key === 'lnCaptives').health;
  E.SCENARIOS.oa_10626.hooks.doomPlaced(st, { amount: 1 });
  eq('卡牌毁灭改为病俘受伤', st.storyAssets.find((a) => a.key === 'lnCaptives').health, doomCap - 1);
  eq('卡牌毁灭不抽敌方牌', st.flags.lnEnemyDeck.length, 3);
  E.SCENARIOS.oa_10626.hooks.mythosPhaseEnd(st);
  eq('神话阶段每个调查员抽1张敌方牌', st.flags.lnEnemyDeck.length, 2);
  eq('抽出的敌人按生成方向进场', st.enemies.some((e) => e.cardId === '10644a' && e.location === st.flags.lnFieldDirs.e), true);
  eq('毁灭阈值计入其他卡上毁灭', st.agenda.max, 10);

  const cap = st.storyAssets.find((a) => a.key === 'lnCaptives');
  const e = st.enemies.find((x) => x.cardId === '10643');
  e.engaged = false; e.exhausted = false; e.location = 'oa_10626_10630';
  const before = cap.health;
  E.helpers.runHooks && null;
  // enemyWouldAttack 是全局 hook，直接触发一次攻击取消路径。
  st.enemies.forEach((x) => { if (x.cardId === '10643') { x.damage = 3; x.horror = 2; } });
  E.SCENARIOS.oa_10626.hooks.enemyPhaseEnd(st);
  ok('农舍未交战敌人改为攻击病俘', cap.health < before, cap.health);

  eq('易羽混种伤害被压到1', E.SCENARIOS.oa_10626.modifyEnemyDamage(st, st.inv, { cardId: '10644a', damageCap: 1 }, 5), 1);
  eq('普通敌人伤害不压缩', E.SCENARIOS.oa_10626.modifyEnemyDamage(st, st.inv, { cardId: '10643' }, 5), 5);
  eq('农舍不能放置陷阱', E.SCENARIOS.oa_10626.locationAbilitiesFor(st, st.locations.oa_10626_10630, st.inv).some((a) => a.label.indexOf('放置陷阱') >= 0), false);

  const milk = st.locations.oa_10626_10631;
  const fireAb = E.SCENARIOS.oa_10626.locationAbilitiesFor(st, milk, st.inv).find((a) => a.label.indexOf('着火了') >= 0);
  fireAb.use(st, st.inv);
  eq('牛奶房可拉出着火了！', st.flags.lnFire.length, 1);
  eq('放置一边的着火了减少1', st.flags.lnFireSetAside, 4);
  eq('另一张着火了洗进遭遇牌库', st.encounter.deck.includes('oa_t_fire'), true);
  const fireClear = E.SCENARIOS.oa_10626.locationAbilitiesFor(st, milk, st.inv).find((a) => a.label.indexOf('扑灭') >= 0);
  ok('火焰地点出现扑灭行动', !!fireClear);
  ok('不再保留请使用移动按钮的占位', E.SCENARIOS.oa_10626.locationAbilitiesFor(st, st.locations.oa_10626_10630, st.inv).every((a) => a.label.indexOf('请使用') < 0));
  const fhAb = E.SCENARIOS.oa_10626.locationAbilitiesFor(st, st.locations.oa_10626_10630, st.inv).find((a) => a.label.indexOf('标记池获得1条线索') >= 0);
  fhAb.use(st, st.inv);
  eq('农舍标记池线索每轮只能拿一次', fhAb.use(st, st.inv).ok, false);

  const capSt = mk('oa_10626');
  finishLnSetup(capSt);
  capSt.storyAssets.find((a) => a.key === 'lnCaptives').health = 10;
  E.SCENARIOS.oa_10626.hooks.agendaAdvanced(capSt, { terminal: true });
  eq('议程背面先要求创伤或牺牲选择', capSt.pendingChoice && capSt.pendingChoice.id, 'lnAgendaBack');
  E.SCENARIOS.oa_10626.hooks.choiceResolved(capSt, { choice: 'trauma' });
  eq('病俘伤害≤4为R1', capSt.resolution.key, 'R1');
  eq('R1按0伤害给5经验', capSt.resolution.bonusXp, 5);
  const capSt2 = mk('oa_10626');
  finishLnSetup(capSt2);
  capSt2.storyAssets.find((a) => a.key === 'lnCaptives').health = 3;
  E.SCENARIOS.oa_10626.hooks.agendaAdvanced(capSt2, { terminal: true });
  E.SCENARIOS.oa_10626.hooks.choiceResolved(capSt2, { choice: 'resident' });
  eq('病俘伤害>4为R2', capSt2.resolution.key, 'R2');
  const capSt3 = mk('oa_10626');
  finishLnSetup(capSt3);
  capSt3.storyAssets.find((a) => a.key === 'lnCaptives').health = 0;
  E.SCENARIOS.oa_10626.hooks.agendaAdvanced(capSt3, { terminal: true });
  E.SCENARIOS.oa_10626.hooks.choiceResolved(capSt3, { choice: 'trauma' });
  eq('病俘被击败为R3', capSt3.resolution.key, 'R3');
  eq('R3要求随机基础疯狂', capSt3.flags.fhvRandomMadness, true);

  /* 卡面逐条：10630 附属限制 / 10643 独特胜利 / 10649 险境与移除毁灭 / 相邻农田。 */
  const bear = st.enemies.find((x) => x.cardId === '10643');
  ok('农舍声明不能放附属、陷阱、诱饵', st.locations.oa_10626_10630.attachments
    && st.locations.oa_10626_10630.attachments.playerCards === false
    && st.locations.oa_10626_10630.attachments.traps === false
    && st.locations.oa_10626_10630.attachments.decoys === false);
  eq('类熊混种 3 伤害且关键词生效', [bear.damage, bear.hunter ? 1 : 0, bear.massive ? 1 : 0, bear.retaliate ? 1 : 0].join('/'), '3/1/1/1');
  eq('类熊混种独特且胜利2', [bear.unique ? 1 : 0, bear.victory].join('/'), '1/2');
  ok('敌方卡面带官方生成与巡逻', ['10643', '10644a', '10646', '10648'].every(function (code) {
    const d = E.ENEMIES['oa_10626_e_' + code];
    return d && typeof d.patrolTarget === 'function' && (code === '10643' || !!d.spawn);
  }));
  const peril = E.SCENARIOS.oa_10626.encounters.find((c) => c.effect === 'lnEndlessNight');
  eq('无尽夜晚险境已接线', !!peril.peril, true);
  ok('无尽夜晚文本为从议程移除毁灭', /移除1个毁灭/.test(peril.text));
  st.inv.location = st.flags.lnFieldDirs.e;
  bear.location = st.flags.lnFieldDirs.w;
  bear.engaged = false;
  const bearMove = { enemy: bear, from: bear.location, to: 'oa_10626_10630', blocked: false };
  E.SCENARIOS.oa_10626.hooks.enemyWouldMove(st, bearMove);
  eq('类熊移动时从西面农田直接跨到东面农田', bearMove.to, st.flags.lnFieldDirs.e);
}

console.log('\n== 页面接入 ==');
ok('三个剧本对象仍在', ['oa_10549', 'oa_10605', 'oa_10626'].every((id) => !!E.SCENARIOS[id]));
ok('脚本文件可被 require', typeof require(path.join(root, 'js', 'games', 'arkham-official-fhv-remaining.js')) !== 'undefined');
const fs = require('fs');
const html = fs.readFileSync(path.join(root, 'design', 'arkham.html'), 'utf8');
ok('页面已加载新脚本', /arkham-official-fhv-remaining\.js\?v=/.test(html));

console.log('\n结果: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
