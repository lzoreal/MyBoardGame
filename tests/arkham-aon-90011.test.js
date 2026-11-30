/* All or Nothing (90011) 逐条手工化测试 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
[
  'arkham.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js',
  'arkham-official-aon.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_90011;
const init = (ids, flags) => E.createInitial([], () => 0.1, { scenario: 'oa_90011', investigators: ids || ['skids'], flags: flags || {} });

/* 调查员与开局 */
{
  const s = init();
  ok('斯基德斯可选并进入月下美人', s.players[0].id === 'skids' && s.players[0].location === 'oa_90011_02070');
  ok('5 个俱乐部地点在开局，后门放在一边',
    ['02070', '02071', '02072', '02073', '02074'].every((id) => s.locations['oa_90011_' + id].inPlay)
    && ['02075', '02076', '02077'].every((id) => s.locations['oa_90011_' + id].inPlay === false));
  ok('俱乐部赌场管理员在俱乐部大厅', s.enemies.some((e) => e.cardId === '02078' && e.location === 'oa_90011_02071' && e.aloof === true && e.elite === true));
  ok('第 1 幕 0 线索、议程 11 毁灭', s.act.stage === 1 && s.agenda.max === 11 && SC.agenda.length === 1);
  ok('斯基德斯 2/3/3/4、8 生命 6 理智',
    s.players[0].stats.will === 2 && s.players[0].stats.int === 3
    && s.players[0].stats.combat === 3 && s.players[0].stats.agi === 4
    && s.players[0].maxHealth === 8 && s.players[0].maxSanity === 6);
}

/* 斯基德斯主动下注 */
{
  const s = init();
  s.players[0].resources = 5;
  const open = E.act(s, { type: 'investigatorAbility' }, 'skids');
  ok('下注打开 1-3 资源选择', open.ok && s.pendingChoice && s.pendingChoice.id === 'skidsBet'
    && s.pendingChoice.options.length === 3);
  s.chaos = ['0'];
  const r = E.act(s, { type: 'choose', choice: '2' }, 'skids');
  ok('下注 2 成功收回 4，净赚 2', r.ok && s.players[0].resources === 7
    && s.players[0].flags.skidsBetRound === 1);
  ok('同一轮不能再次下注', !E.act(s, { type: 'investigatorAbility' }, 'skids').ok);
}

/* 大厅、酒吧、卡牌室 */
{
  const s = init();
  s.players[0].location = 'oa_90011_02071';
  s.players[0].hand = ['ally'];
  const lounge = SC.locationAbilitiesFor(s, s.locations['oa_90011_02071'], s.players[0])[0];
  ok('大厅弃盟友得 2 线索', !!lounge && lounge.use(s, s.players[0]).text !== undefined
    && s.players[0].clues === 2 && s.players[0].hand.length === 0 && s.flags.aonLoungeUsed);
  s.players[0].location = 'oa_90011_02072';
  s.players[0].resources = 5;
  const bar = SC.locationAbilitiesFor(s, s.locations['oa_90011_02072'], s.players[0])[0];
  bar.use(s, s.players[0]);
  ok('酒吧花 2 资源得 2 线索并抽 2 张', s.players[0].resources === 3
    && s.players[0].clues === 4
    && s.players[0].hand.length + (s.players[0].threats || []).filter((t) => t.aonHospitalDebts).length === 2
    && s.flags.aonHadDrink);
  s.players[0].location = 'oa_90011_02073';
  s.players[0].clues = 2;
  s.players[0].resources = 5;
  s.chaos = ['elder_sign', '0', '1', 'skull'];
  const cardroom = SC.locationAbilitiesFor(s, s.locations['oa_90011_02073'], s.players[0]);
  ok('卡牌室只有官方随机赌局能力', cardroom.length === 1 && /赌一把/.test(cardroom[0].label));
  const origRandom = Math.random;
  Math.random = () => 0;
  cardroom[0].use(s, s.players[0]);
  ok('卡牌室抽到 elder sign：2 线索和 2 资源', s.players[0].resources === 5 && s.players[0].clues === 4);
  Math.random = () => 0.3;
  SC.locationAbilitiesFor(s, s.locations['oa_90011_02073'], s.players[0])[0].use(s, s.players[0]);
  Math.random = origRandom;
  ok('卡牌室抽到 0：获得 2 线索', s.players[0].clues === 6);
}

/* 黑暗走廊与后门 */
{
  const s = init();
  s.players[0].location = 'oa_90011_02073';
  s.locations['oa_90011_02074'].revealed = false;
  E.act(s, { type: 'move', to: 'oa_90011_02074' }, 'skids');
  ok('进入黑暗走廊揭示后门', s.locations['oa_90011_02074'].revealed === true
    && ['02075', '02076', '02077'].every((id) => s.locations['oa_90011_' + id].inPlay));
  ok('画廊/VIP/后巷各 1 胜利', ['02075', '02076', '02077'].every((id) => s.locations['oa_90011_' + id].victory === 1));
  s.players[0].resources = 6;
  SC.hooks.investigate(s, { success: false, location: s.locations['oa_90011_02075'], inv: s.players[0] });
  ok('画廊调查失败失去 2 资源', s.players[0].resources === 4);
}

/* 第 1 幕目标与伏击 */
{
  const s = init(['skids', 'detective']);
  ok('第 1 幕不能撤退', !E.act(s, { type: 'resign' }, 'skids').ok);
  s.players[0].resources = 15;
  s.players[1].location = 'oa_90011_02072';
  E.helpers.checkAct(s);
  ok('任一调查员 15 资源推进第 2 幕', s.act.stage === 2);
  ok('西尔班在月下美人，每位调查员各 1 名保安',
    s.enemies.filter((e) => e.cardId === '90015').length === 1
    && s.enemies.find((e) => e.cardId === '90015').elite === true
    && s.enemies.filter((e) => e.cardId === '90016').length === 2
    && s.enemies.filter((e) => e.cardId === '90016').every((e) => e.engagedWith.length === 1));
  ok('斯基德斯被西尔班交战失去每 5 资源的 1 点', s.players[0].resources === 12);
  ok('第 2 幕罪犯 +1 生命并获得猎手',
    s.enemies.filter((e) => /罪犯/.test(e.traits)).every((e) => e.hunter)
    && s.enemies.find((e) => e.cardId === '90015').health === 7
    && s.enemies.find((e) => e.cardId === '90016').health === 4
    && s.enemies.find((e) => e.cardId === '02078').aloof === true);
}

/* 保安谈判、动态战力与资源银行 */
{
  const s = init();
  s.players[0].location = 'oa_90011_02071';
  const b = E.helpers.spawnEnemy(s, 'aonBouncer', 'oa_90011_02071');
  b.engagedWith = ['skids']; b.engaged = true;
  s.players[0].resources = 10;
  ok('保安每 5 资源 +1 战/+1 闪', SC.hooks.enemyFightBonus(s, b) === 2
    && SC.hooks.enemyEvadeBonus(s, b) === 2);
  s.players[0].actions = 3;
  s.chaos = ['0'];
  ok('花 3 资源谈判保安', E.act(s, { type: 'enemyAbility', enemy: b.id }, 'skids').ok
    && s.players[0].resources === 7 && b.engaged === false
    && b.exhausted === true && b.noReadyNextUpkeep === true);
}

/* 第 2 幕撤退、资源上幕、R1 */
{
  const s = init();
  s.players[0].resources = 15;
  E.helpers.checkAct(s);
  s.players[0].resources = 45;
  E.act(s, { type: 'resign' }, 'skids');
  ok('撤退把全部资源留在第 2 幕', s.flags.aonBanked === 45 && s.players[0].resources === 0);
  ok('40+ 资源获得 1 点额外经验', s.xpAwardOverride === 1);
  ok('45 资源让斯基德斯下一章多带 4 资源', s.flags.aonSkidsNextResources === 4);
  ok('最后一位未阵亡调查员撤退后进入 R1', !!s.pendingResolution
    && s.pendingResolution.choices.join(',') === 'R1');
  const r = E.act(s, { type: 'resolve', choice: 'R1' }, 'skids');
  ok('R1 胜利并结算胜利区 0 + 额外 1 经验', r.ok && s.phase === 'ended' && s.resolution.result === 'win'
    && s.xpAward === 1, s.xpAward);
}

/* 暴徒封锁资源与西尔班资源反击 */
{
  const s = init();
  s.players[0].location = 'oa_90011_02071';
  const thug = E.helpers.spawnEnemy(s, 'aonThug', 'oa_90011_02071');
  thug.engagedWith = ['skids']; thug.engaged = true;
  s.players[0].actions = 3;
  ok('与暴徒交战时不能拿资源', !E.act(s, { type: 'resource' }, 'skids').ok);
  const si = E.helpers.spawnEnemy(s, 'aonSiobhan', 'oa_90011_02071');
  si.exhausted = true; si.health = 7;
  s.players[0].damage = 0;
  SC.hooks.resourceGained(s, { inv: s.players[0] });
  ok('西尔班在调查员获得资源时重整交战并攻击', si.exhausted === false
    && si.engagedWith[0] === 'skids' && s.players[0].damage === 1);
}

/* 第 1 幕击败罪犯给议程毁灭 */
{
  const s = init();
  s.enemies = [];
  const e = E.helpers.spawnEnemy(s, 'aonThug', 'oa_90011_02071');
  const before = Number(s.agenda.doom) || 0;
  E.helpers.damageEnemy(s, e, 99);
  ok('第 1 幕罪犯被击败：议程 +1 毁灭', Number(s.agenda.doom) === before + 1);
}

/* 议程到 11：非撤退者被击倒并承受肉体创伤，进入 R2 */
{
  const s = init();
  s.agenda.doom = 11;
  E.helpers.advanceAgenda(s);
  ok('议程走完：未撤退者被击败并 +1 肉体创伤', s.players[0].defeated === true
    && s.players[0].trauma.physical >= 1);
  ok('斯基德斯未撤退进入 R2', !!s.pendingResolution && s.pendingResolution.choices.join(',') === 'R2');
  s.victoryXp = 2;
  const r = E.act(s, { type: 'resolve', choice: 'R2' }, 'skids');
  ok('R2 失败仍获得胜利区 2 经验', r.ok && s.phase === 'ended' && s.resolution.result === 'lose'
    && s.xpAward === 2, s.xpAward);
}

/* 斯基德斯被击败强制 R2 */
{
  const s = init();
  s.agenda.doom = 0;
  E.helpers.runScenarioHook(s, 'investigatorDefeated', { inv: s.players[0] });
  ok('斯基德斯倒下立即进入 R2', !!s.pendingResolution && s.pendingResolution.choices.join(',') === 'R2');
}

/* 遭遇池 24 张与各遭遇效果 */
{
  const s = init();
  const count = (k) => s.encounter.deck.filter((c) => c.key === k).length;
  ok('遭遇池 24 张：酒2/怀疑2/厄运3/扭转3/暴徒2/匪徒2/紧追2/鬼影3/错误2/鼠群3',
    s.encounter.deck.length === 24
    && count('02081') === 2 && count('02082') === 2 && count('02092') === 3
    && count('02093') === 3 && count('02097') === 2 && count('02098') === 2
    && count('02099') === 2 && count('01135') === 3 && count('01136') === 2 && count('01159') === 3);
  s.players[0].actions = 3;
  s.players[0].flags.aonHadDrink = true;
  s.encounter.deck = [{ key: 'dummy', name: '空牌' }];
  E.helpers.runEncounterEffect('aonBooze', s, {}, () => 0.1, s.players[0]);
  ok('酒里有毒：喝过酒失去 1 行动并涌动', s.players[0].actions === 2);
  const s2 = init();
  s2.enemies = [];
  s2.players[0].resources = 5;
  E.helpers.runEncounterEffect('aonSuspicion', s2, {}, () => 0.1, s2.players[0]);
  ok('引起怀疑：没有罪犯时失去 2 资源', s2.players[0].resources === 3);
  const s3 = init();
  E.helpers.runEncounterEffect('aonCursedLuck', s3, {}, () => 0.1, s3.players[0]);
  ok('厄运缠身：威胁区 -1 全技能', s3.players[0].threats.length === 1
    && s3.players[0].allSkillPenalty === 1
    && E.helpers.totalStat(s3, s3.players[0], 'will') === 1);
  SC.hooks.testResolved(s3, { inv: s3.players[0], success: true, successBy: 1 });
  ok('成功超出 1 点后弃掉厄运缠身', s3.players[0].threats.length === 0
    && s3.players[0].allSkillPenalty === 0);
  const s4 = init();
  s4.players[0].clues = 1;
  E.helpers.runEncounterEffect('aonHuntingShadow', s4, {}, () => 0.1, s4.players[0]);
  ok('追猎鬼影给出花线索/受伤害选择', s4.pendingChoice && s4.pendingChoice.id === 'aonHuntingShadow');
  E.act(s4, { type: 'choose', choice: 'clue' }, 'skids');
  ok('追猎鬼影花 1 线索', s4.players[0].clues === 0 && s4.players[0].damage === 0);
  const s5 = init();
  s5.players[0].clues = 2;
  s5.players[0].hand = [];
  s5.chaos = ['-3'];
  E.helpers.runEncounterEffect('aonFalseLead', s5, {}, () => 0.1, s5.players[0]);
  ok('错误指示失败按点数把线索放回地点', s5.players[0].clues === 0
    && s5.locations['oa_90011_02070'].clues === 3, s5.players[0].clues);
  const s6 = init();
  s6.players[0].location = 'oa_90011_02071';
  const mob = E.helpers.spawnEnemy(s6, 'aonMobster', 'oa_90011_02070');
  E.helpers.runEncounterEffect('aonHotPursuit', s6, {}, () => 0.1, s6.players[0]);
  ok('紧追不舍：罪犯移动 1 格、交战并立即攻击', mob.location === 'oa_90011_02071'
    && mob.engagedWith[0] === 'skids' && s6.players[0].damage === 1);
}

/* 重返四叶草可选替换 */
{
  const s = init(['skids'], { aonReturnTo: true });
  const count = (k) => s.encounter.deck.filter((c) => c.key === k).length;
  ok('重返组：遭遇池 28 张，作弊被抓×2、提高赌注×2',
    s.encounter.deck.length === 28 && count('51018') === 2 && count('51019') === 2);
  ok('重返组：新版俱乐部大厅入场，舞台放在一边',
    s.locations['oa_90011_02071'].cardId === '51016'
    && s.locations['oa_90011_51017'].inPlay === false
    && s.locations['oa_90011_51017'].shroud === 1);
  E.helpers.runScenarioHook(s, 'enterLocation', { inv: s.players[0], location: s.locations['oa_90011_02071'] });
  ok('重返组：俱乐部大厅被揭示后舞台入场',
    s.locations['oa_90011_51017'].inPlay === true);
  ok('重返组：斯基德斯记为已作弊', s.players[0].flags.aonCheated === true && s.flags.aonCheated === true);

  const s2 = init(['skids'], { aonReturnTo: true });
  s2.players[0].resources = 5;
  s2.players[0].damage = 0;
  s2.encounter.deck = [{ key: 'dummy', name: '空牌' }];
  E.helpers.runEncounterEffect('aonCaughtCheating', s2, {}, () => 0.1, s2.players[0]);
  ok('作弊被抓：失 2 资源、受 1 伤害并涌动', s2.players[0].resources === 3
    && s2.players[0].damage === 1 && s2.encounter.deck.length === 0);

  const s3 = init(['skids'], { aonReturnTo: true });
  s3.players[0].location = 'oa_90011_02071';
  const boss = s3.enemies.find((e) => e.cardId === '02078');
  E.helpers.runEncounterEffect('aonRaiseStakes', s3, {}, () => 0.1, s3.players[0]);
  ok('提高赌注给出三选一', s3.pendingChoice && s3.pendingChoice.id === 'aonRaiseStakes'
    && s3.pendingChoice.options.length === 3);
  E.act(s3, { type: 'choose', choice: 'threat' }, 'skids');
  ok('提高赌注进威胁区并让本地罪犯失去冷漠', boss.aloof === false
    && s3.players[0].threats.some((t) => t.aonRaiseStakes));
  s3.players[0].location = 'oa_90011_02072';
  SC.hooks.enterLocation(s3, { inv: s3.players[0], from: 'oa_90011_02071', to: 'oa_90011_02072' });
  ok('离开提高赌注地点后罪犯恢复冷漠', boss.aloof === true);
  s3.players[0].location = 'oa_90011_02071';
  SC.hooks.enterLocation(s3, { inv: s3.players[0], from: 'oa_90011_02072', to: 'oa_90011_02071' });
  s3.act.stage = 2;
  const mob = E.helpers.spawnEnemy(s3, 'aonMobster', 'oa_90011_02071');
  mob.engagedWith = ['skids']; mob.engaged = true;
  ok('第 2 幕提高赌注：交战罪犯 +1 战/+1 闪',
    SC.hooks.enemyFightBonus(s3, mob) === 1 && SC.hooks.enemyEvadeBonus(s3, mob) === 1);

  const s4 = init(['skids'], { aonReturnTo: true });
  s4.players[0].location = 'oa_90011_02071';
  s4.players[0].deck = ['knife', 'ally'];
  const look = SC.locationAbilitiesFor(s4, s4.locations['oa_90011_02071'], s4.players[0])[0];
  look.use(s4, s4.players[0]);
  ok('重返大厅：牌库顶是盟友则直接入场', s4.players[0].assets.indexOf('ally') >= 0
    && s4.players[0].deck.length === 1 && s4.players[0].deck[0] === 'knife');

  const s5 = init(['skids'], { aonReturnTo: true });
  s5.players[0].location = 'oa_90011_51017';
  s5.players[0].resources = 3;
  const stageAbs = SC.locationAbilitiesFor(s5, s5.locations['oa_90011_51017'], s5.players[0]);
  stageAbs[0].use(s5, s5.players[0]);
  stageAbs[0].use(s5, s5.players[0]);
  ok('俱乐部舞台：花资源押筹码', s5.locations['oa_90011_51017'].aonStageChips === 2
    && s5.players[0].resources === 1);
  stageAbs[1].use(s5, s5.players[0]);
  ok('俱乐部舞台：每名调查员 1 筹码换 1 线索', s5.players[0].clues === 1
    && s5.locations['oa_90011_51017'].aonStageChips === 0 && s5.flags.aonStageCash === true);
  s5.act.stage = 2;
  ok('俱乐部舞台能力只在第 1 幕有效', SC.locationAbilitiesFor(s5, s5.locations['oa_90011_51017'], s5.players[0]).length === 0);

  const base = init();
  ok('不启用重返组时保持 24 张与原版大厅',
    base.encounter.deck.length === 24 && base.locations['oa_90011_02071'].cardId === '02071'
    && base.locations['oa_90011_51017'].inPlay === false);
}

/* R1/R2 签名卡战役持久化 */
{
  const camp = {};
  SC.campaignAfter(camp, {}, 'win');
  ok('R1 保持原版签名写档', camp.signatures.skids.advanced === false
    && camp.signatures.skids.onTheLam === 'original');
  const camp2 = {};
  SC.campaignAfter(camp2, {}, 'lose');
  ok('R2 强制升级 On the Lam + Hospital Debts',
    camp2.signatures.skids.advanced === true
    && camp2.signatures.skids.onTheLam === 'advanced'
    && camp2.signatures.skids.hospitalDebts === 'advanced'
    && camp2.signatures.skids.changedAt === 'R2');
}

/* 场景参考失败附带效果、签名卡牌面、第 2 幕后登场罪犯 */
{
  const s = init();
  const inv = s.players[0];
  inv.resources = 5;
  SC.hooks.testResolved(s, { inv: inv, success: false, token: 'tablet' });
  ok('tablet 检定失败失去 3 资源', inv.resources === 2);
  inv.horror = 0;
  SC.hooks.testResolved(s, { inv: inv, success: false, token: 'elder_thing' });
  ok('elder thing 检定失败斯基德斯受 1 恐惧', inv.horror === 1);

  const s2 = init();
  ok('原版签名卡进入牌组', s2.players[0].deck.indexOf('aonOnTheLam') >= 0
    && s2.players[0].deck.indexOf('aonHospitalDebts') >= 0);
  const s3 = init(['skids'], { aonSignatureAdvanced: true });
  ok('高级签名卡按战役档进入牌组', s3.players[0].deck.indexOf('aonOnTheLamAdv') >= 0
    && s3.players[0].deck.indexOf('aonHospitalDebtsAdv') >= 0
    && s3.players[0].deck.indexOf('aonOnTheLam') < 0);
  s3.players[0].hand = ['aonOnTheLamAdv'];
  s3.players[0].resources = 5;
  E.act(s3, { type: 'play', index: 0 }, 'skids');
  ok('高级逍遥法外：本轮非精英不能攻击效果生效',
    s3.effects.some((ef) => ef.kind === 'noNonEliteAttack' && ef.round === 1)
    && s3.players[0].flags.aonLamAdvRound === 1);

  const s4 = init();
  const skids = s4.players[0];
  skids.hand = [];
  skids.deck = ['aonHospitalDebts'];
  E.helpers.drawCards(s4, skids, 1);
  const debt = (skids.threats || []).find((t) => t.aonHospitalDebts);
  ok('医院债务抽到后进入威胁区', !!debt && skids.hand.length === 0 && debt.resources === 0);
  skids.resources = 3;
  debt.resolve(s4, skids, debt);
  debt.resolve(s4, skids, debt);
  ok('医院债务每轮最多 2 次移资源', debt.resources === 2 && debt.moved === 2
    && !debt.resolve(s4, skids, debt).ok && skids.resources === 1);
  s4.round = 2;
  ok('医院债务次轮重置次数', debt.resolve(s4, skids, debt).ok && debt.resources === 3 && debt.moved === 1);
  E.helpers.endGame(s4, 'win', 'test');
  ok('医院债务结束少于 6 资源少 2 经验', s4.xpAward === 0 && s4.xpPenalty === 2);

  const s5 = init();
  s5.act.stage = 2;
  SC.hooks.actAdvanced(s5, { stage: 2 });
  const late = E.helpers.spawnEnemy(s5, 'aonMobster', 'oa_90011_02071');
  ok('第 2 幕后登场的罪犯也获得猎手 +1 生命', late.hunter === true
    && late.maxHealth === 3 && late.aonAct2Buff === true);
  SC.hooks.enemySpawned(s5, { enemy: late });
  ok('第 2 幕增益不会重复叠加', late.maxHealth === 3);

  const s6 = init();
  s6.players[0].location = 'oa_90011_02071';
  const boss = s6.enemies.find((e) => e.cardId === '02078');
  boss.aloof = true;
  boss.exhausted = true;
  E.helpers.gainClues(s6, s6.players[0], 1, s6.locations['oa_90011_02071']);
  ok('赌场管理员强制能力可越过冷漠交战', boss.engaged === true
    && (boss.engagedWith || []).indexOf('skids') >= 0 && boss.exhausted === false
    && s6.players[0].damage > 0);

  const s7 = init();
  const siobhan = E.helpers.spawnEnemy(s7, 'aonSiobhan', 'oa_90011_02070');
  siobhan.engaged = false;
  siobhan.engagedWith = [];
  siobhan.exhausted = true;
  s7.phase = 'mythos';
  SC.hooks.resourceGained(s7, { inv: s7.players[0] });
  ok('西尔班只在调查阶段响应获得资源', siobhan.engaged !== true && siobhan.exhausted === true);
  s7.phase = 'investigation';
  SC.hooks.resourceGained(s7, { inv: s7.players[0] });
  ok('西尔班调查阶段获得资源时重整交战', siobhan.engaged === true && siobhan.exhausted === false);

  const s10 = init();
  s10.players[0].location = 'oa_90011_02071';
  s10.players[0].resources = 5;
  const siobhan2 = E.helpers.spawnEnemy(s10, 'aonSiobhan', 'oa_90011_02070');
  siobhan2.engaged = false;
  siobhan2.engagedWith = [];
  E.act(s10, { type: 'move', to: 'oa_90011_02070' }, 'skids');
  ok('西尔班被移动重新交战时再次按每 5 资源失 1',
    siobhan2.engaged === true && s10.players[0].resources === 4);

  const s8 = init(['skids'], { aonSignatureAdvanced: true });
  const lamSkids = s8.players[0];
  lamSkids.flags.aonLamAdvRound = 1;
  const thug = E.helpers.spawnEnemy(s8, 'aonThug', 'oa_90011_02070');
  thug.engaged = true;
  thug.engagedWith = ['skids'];
  SC.hooks.roundEnd(s8);
  ok('高级逍遥法外回合末给出脱离/移动选择', s8.pendingChoice
    && s8.pendingChoice.id === 'aonLamMove' && s8.pendingChoice.options.length > 1);
  const dest = s8.pendingChoice.options.find((o) => o.key !== 'stay').key;
  s8.roundEndHold = true;
  E.act(s8, { type: 'choose', choice: dest }, 'skids');
  ok('高级逍遥法外：脱离全部敌人并移动，随后进入下一轮',
    thug.engaged === false && (thug.engagedWith || []).length === 0
    && lamSkids.location === dest && s8.round === 2);

  const s9 = init(['skids'], { aonSignatureAdvanced: true });
  s9.players[0].flags.aonLamAdvRound = 1;
  E.act(s9, { type: 'endTurn' }, 'skids', () => 0.1);
  ok('结束回合时先暂停在逍遥法外选择', s9.pendingChoice && s9.pendingChoice.id === 'aonLamMove'
    && s9.round === 1 && s9.roundEndHold === true);
  E.act(s9, { type: 'choose', choice: 'stay' }, 'skids', () => 0.1);
  ok('选择后继续轮末流程并进入第 2 回合', s9.round === 2 && !s9.roundEndHold);
}

console.log('\n' + pass + '/' + (pass + fail) + ' 通过');
process.exit(fail ? 1 : 0);
