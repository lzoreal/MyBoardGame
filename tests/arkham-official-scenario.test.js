/* 官方核心战役第一批：第一至第三章 */
const fs = require('fs');
const path = require('path');

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

global.window = {};
require(path.join(__dirname, '..', 'js', 'games', 'arkham.js'));
require(path.join(__dirname, '..', 'js', 'games', 'arkham-pilot-pack.js'));
require(path.join(__dirname, '..', 'js', 'games', 'arkham-official-core.js'));
const E = global.window.ArkhamEngine;
const rng = () => 0.999;

let st = E.createInitial([], rng, { scenario: 'official_gathering' });
eq('官方第一章已注册', !!(E.SCENARIOS && E.SCENARIOS.official_gathering), true);
eq('起始地点', st.inv.location, 'og_study');
eq('地点数量', Object.keys(st.locations).length, 5);
eq('只有书房初始揭示', Object.values(st.locations).filter((l) => l.revealed).length, 1);
eq('第一幕需要 2 线索', st.act.clues, 2);
eq('第一章幕卡指向 01108', st.act.cardId, '01108');
ok('第一章书房带官方地点卡图 id', st.locations.og_study.cardId === '01111');
eq('第一段议程 3 doom', st.agenda.max, 3);
eq('第一章胜利后可进入第二章', E.SCENARIOS.official_gathering.next, 'official_midnight');
eq('第一章遭遇牌库为官方六组（26 张）', st.encounter.deck.length, 26);
ok('第一章遭遇牌库含抓握之手', st.encounter.deck.some((c) => c.id === '01162'));
{
  const lose = E.createInitial([], rng, { scenario: 'official_gathering' });
  E.SCENARIOS.official_gathering.hooks.end(lose, { result: 'lose', text: '' });
  eq('第一章失败时食尸鬼祭司记为存活', lose.flags.ghoulPriestAlive, true);
  lose.flags.ghoulPriestAlive = false;
  E.SCENARIOS.official_gathering.hooks.end(lose, { result: 'win', text: '' });
  eq('第一章胜利且 boss 已移除时记为死亡', lose.flags.ghoulPriestAlive, false);
}

st = E.act(st, { type: 'investigate' }, st.inv.id, rng).state;
st = E.act(st, { type: 'investigate' }, st.inv.id, rng).state;
eq('书房调查得到 2 线索', st.inv.clues, 2);
st = E.act(st, { type: 'advanceAct' }, st.inv.id, rng).state;
eq('第一幕推进到第二幕', st.act.stage, 2);
eq('第二幕需要 3 线索', st.act.clues, 3);
eq('推进后调查员进入走廊', st.inv.location, 'og_hallway');
eq('推进后四个地点揭示', Object.values(st.locations).filter((l) => l.revealed).length, 4);
eq('书房已移出地图', st.locations.og_study.revealed, false);
ok('书房连接已断开', st.locations.og_study.links.length === 0);

st.inv.clues = 3;
st = E.act(st, { type: 'advanceAct' }, st.inv.id, rng).state;
eq('第二幕推进到第三幕', st.act.stage, 3);
eq('第三幕没有线索门槛', st.act.clues, 0);
eq('客厅在第三幕揭示', st.locations.og_parlor.revealed, true);
ok('丽塔·钱德勒进入客厅', st.storyAssets.some((a) => a.key === 'lita' && a.location === 'og_parlor'));
const lita = st.storyAssets.find((a) => a.key === 'lita');
eq('丽塔入场时无人控制', lita.controller, null);
eq('丽塔 3 生命', lita.health, 3);
eq('丽塔 3 理智', lita.sanity, 3);
eq('首领在走廊生成', st.enemies.filter((e) => e.boss).length, 1);
ok('首领地点正确', st.enemies.filter((e) => e.boss)[0].location === 'og_hallway');
eq('首领带官方卡图 id', st.enemies.filter((e) => e.boss)[0].cardId, '01116');
eq('食尸鬼祭司带猎物-战力最高', E.ENEMIES.ogGhoulPriest.preyStat, 'combat');
eq('食尸鬼祭司带猎手与反击', E.ENEMIES.ogGhoulPriest.hunter && E.ENEMIES.ogGhoulPriest.retaliate, true);

st.enemies.filter((e) => e.boss)[0].health = 1;
st = E.act(st, { type: 'fight', enemy: st.enemies.filter((e) => e.boss)[0].id }, st.inv.id, rng).state;
eq('击败首领后进入结局选择', !!st.pendingResolution, true);
st = E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng).state;
eq('选择结局后结束本章', st.phase, 'ended');
eq('结算为胜利', st.resolution.result, 'win');

/* 01107 强制：未交战食尸鬼向客厅移动；轮末走廊/客厅食尸鬼加毁灭 */
const forced = E.createInitial([], rng, { scenario: 'official_gathering' });
const ghoul = E.helpers.spawnEnemy(forced, 'ogGhoulMinion', 'og_cellar');
E.SCENARIOS.official_gathering.hooks.enemyPhaseEnd(forced);
ok('敌军阶段结束食尸鬼向客厅移动', ghoul.location !== 'og_cellar', ghoul.location);
const doomGhoul = E.helpers.spawnEnemy(forced, 'ogGhoulMinion', 'og_hallway');
E.SCENARIOS.official_gathering.hooks.roundEnd(forced);
eq('轮末走廊/客厅食尸鬼给议程加毁灭', forced.agenda.doom, 2);

/* 01107 失败按当前幕数分流 */
const earlyFail = E.createInitial([], rng, { scenario: 'official_gathering' });
earlyFail.agenda.stage = 3;
earlyFail.agenda.doom = earlyFail.agenda.max;
earlyFail.act.stage = 1;
E.helpers.addDoom(earlyFail, 0);
ok('场景 1/2 走被撕成碎片分支', earlyFail.pendingResolution && earlyFail.pendingResolution.choices.includes('R1_FAIL'));
const earlyFailResolved = E.act(earlyFail, { type: 'resolve', choice: 'R1_FAIL' }, earlyFail.inv.id, rng).state;
eq('被撕成碎片为失败', earlyFailResolved.resolution.result, 'lose');
let lateFail = E.createInitial([], rng, { scenario: 'official_gathering' });
lateFail.agenda.stage = 3;
lateFail.agenda.doom = lateFail.agenda.max;
lateFail.act.stage = 3;
E.helpers.addDoom(lateFail, 0);
ok('场景 3 走走脱分支', lateFail.pendingResolution && lateFail.pendingResolution.choices.includes('R3_FAIL'));
lateFail = E.act(lateFail, { type: 'resolve', choice: 'R3_FAIL' }, lateFail.inv.id, rng).state;
eq('走脱分支：未撤退者被击败并受 1 肉体创伤', lateFail.inv.trauma.physical, 1);

/* 01118/01119 按官方固定生成点 */
const fixedSpawn = E.createInitial([], rng, { scenario: 'official_gathering' });
fixedSpawn.encounter.deck = [{ key: 'ogFleshEater', id: '01118', name: '食肉者' }];
E.helpers.drawEncounter(fixedSpawn, rng, fixedSpawn.inv);
eq('01118 生成在阁楼', fixedSpawn.enemies.find((e) => e.key === 'ogFleshEater').location, 'og_attic');
fixedSpawn.encounter.deck = [{ key: 'ogIcyGhoul', id: '01119', name: '冰封食尸鬼' }];
E.helpers.drawEncounter(fixedSpawn, rng, fixedSpawn.inv);
eq('01119 生成在地窖', fixedSpawn.enemies.find((e) => e.key === 'ogIcyGhoul').location, 'og_cellar');

/* 核心一 R1/R2 队长创伤与经验 */
let r1Leader = E.createInitial([], rng, { scenario: 'official_gathering', investigators: ['detective', 'scholar'] });
r1Leader.pendingResolution = { id: 'test', choices: ['R1'] };
r1Leader = E.act(r1Leader, { type: 'resolve', choice: 'R1' }, r1Leader.inv.id, rng).state;
eq('R1 队长 1 精神创伤', r1Leader.players[0].trauma.mental, 1);
eq('R1 队员无精神创伤', r1Leader.players[1].trauma.mental, 0);
eq('R1 + 2 额外经验', r1Leader.xpAwardOverride, 2);
let r2Leader = E.createInitial([], rng, { scenario: 'official_gathering', investigators: ['detective', 'scholar'] });
r2Leader.pendingResolution = { id: 'test', choices: ['R2'] };
r2Leader = E.act(r2Leader, { type: 'resolve', choice: 'R2' }, r2Leader.inv.id, rng).state;
eq('R2 队长 1 经验 + 2 额外经验', r2Leader.xpAwardOverride, 3);

/* 双人：线索按调查员人数放大，第二幕按走廊内调查员合计支付 */
let g2 = E.createInitial([], rng, { scenario: 'official_gathering', investigators: ['detective', 'scholar'] });
eq('双人书房线索翻倍', g2.locations.og_study.clues, 4);
eq('双人第一幕门槛翻倍', g2.act.clues, 4);
g2.players[0].clues = 4;
g2 = E.act(g2, { type: 'advanceAct' }, g2.players[0].id, rng).state;
eq('双人第二幕门槛 6', g2.act.clues, 6);
eq('第二幕改为组队线索', g2.act.group, true);
g2.players[0].location = 'og_hallway';
g2.players[1].location = 'og_attic';
g2.players[0].clues = 3;
g2.players[1].clues = 9;
const groupFail = E.act(g2, { type: 'advanceAct' }, g2.players[0].id, rng);
eq('不在走廊的线索不能用于第二幕', groupFail.ok, false);
g2.players[1].location = 'og_hallway';
const groupOk = E.act(g2, { type: 'advanceAct' }, g2.players[0].id, rng);
eq('走廊内合计 12 线索可推进', groupOk.ok, true);
eq('推进后两人线索合计剩 6', g2.players.reduce((n, p) => n + p.clues, 0), 6);

const html = fs.readFileSync(path.join(__dirname, '..', 'design', 'arkham.html'), 'utf8');
ok('页面加载官方核心剧本包', html.indexOf('arkham-official-core.js') >= 0);
eq('官方第一章排序在原创章节之后', E.SCENARIOS.official_gathering.order > E.SCENARIOS.abyss.order, true);

/* 官方第二章：午夜假面 */
let mid = E.createInitial([], rng, { scenario: 'official_midnight' });
eq('官方第二章已注册', !!E.SCENARIOS.official_midnight, true);
eq('第二章幕卡指向 01123', mid.act.cardId, '01123');
eq('你的房子带官方地点卡图 id', mid.locations.om_house.cardId, '01124');
eq('东城区盟友费用 -2', mid.locations.om_easttown.allyDiscount, 2);
eq('第二章遭遇牌库为官方六组（21 张）', mid.encounter.deck.length, 21);
eq('第二章起始地点', mid.inv.location, 'om_house');
eq('第二章地点卡共 11 张（含 Downtown/Southside 各两版）', Object.keys(mid.locations).length, 11);
eq('第二章实际入场地点为 9 处', Object.values(mid.locations).filter((L) => L.inPlay !== false).length, 9);
eq('第二章 Downtown 二选一', ['om_downtown1', 'om_downtown2'].filter((id) => mid.locations[id].inPlay !== false).length, 1);
eq('第二章 Southside 二选一', ['om_southside1', 'om_southside2'].filter((id) => mid.locations[id].inPlay !== false).length, 1);
{
  const live = Object.keys(mid.locations).filter((id) => mid.locations[id].inPlay !== false);
  const bad = live.filter((id) => (mid.locations[id].links || []).some((to) => !live.includes(to)));
  eq('第二章在场地点不存在指向已移除版本的连线', bad.length, 0);
  eq('第二章你的房子只连河岸城', mid.locations.om_house.links.join(','), 'om_rivertown');
  eq('第二章河岸城连到实际入场的南区', mid.locations.om_rivertown.links.includes(mid.flags.midnightSouthside), true);
  eq('第二章大学连到实际入场的商业区', mid.locations.om_miskatonic.links.includes(mid.flags.midnightDowntown), true);
  eq('第二章医院连到实际入场的南区', mid.locations.om_stmary.links.includes(mid.flags.midnightSouthside), true);
}
{
  const low = () => 0.0;
  const midAlt = E.createInitial([], low, { scenario: 'official_midnight' });
  eq('第二章换选版本时 Downtown 仍唯一', ['om_downtown1', 'om_downtown2'].filter((id) => midAlt.locations[id].inPlay !== false).length, 1);
  eq('第二章换选版本时 Southside 仍唯一', ['om_southside1', 'om_southside2'].filter((id) => midAlt.locations[id].inPlay !== false).length, 1);
  eq('第二章换选版本后河岸城仍连南区', midAlt.locations.om_rivertown.links.includes(midAlt.flags.midnightSouthside), true);
  eq('第二章换选版本后大学仍连商业区', midAlt.locations.om_miskatonic.links.includes(midAlt.flags.midnightDowntown), true);
}
eq('第二章开局没有邪教徒在场', mid.enemies.filter((e) => e.cultist).length, 0);
const midTwo = E.createInitial([], rng, { scenario: 'official_midnight', investigators: ['detective', 'scholar'] });
eq('第二章双人补放 1 名侍僧', midTwo.enemies.filter((e) => e.key === 'omAcolyte').length, 1);
eq('第二章侍僧带 1 毁灭', midTwo.enemies.find((e) => e.key === 'omAcolyte').doom, 1);
eq('第二章双人侍僧在 Southside', midTwo.enemies.find((e) => e.key === 'omAcolyte').location, midTwo.flags.midnightSouthside);
{
  const burned = E.createInitial([], rng, { scenario: 'official_midnight', flags: { houseBurned: true } });
  eq('家被烧毁后 Your House 移出游戏', burned.locations.om_house.inPlay, false);
  eq('家被烧毁后调查员从河岸城开始', burned.inv.location, 'om_rivertown');
  const priest = E.createInitial([], rng, { scenario: 'official_midnight', flags: { ghoulPriestAlive: true } });
  ok('食尸鬼祭司存活时洗入遭遇牌库', priest.encounter.deck.some((c) => c.key === 'ogGhoulPriestEncounter'));
  const settled = E.createInitial([], rng, { scenario: 'official_midnight' });
  settled.cultistVictoryNames = ['赫尔曼·柯林斯', '彼得·沃伦'];
  settled.flags.midnightResigned = true;
  E.SCENARIOS.official_midnight.hooks.end(settled, { result: 'resign', text: '' });
  eq('第二章结算写入逃脱邪教徒数', settled.flags.cultistsEscaped, 4);
  eq('第二章午夜撤退写入 pastMidnight', settled.flags.pastMidnight, true);
  const surge = E.createInitial([], rng, { scenario: 'official_midnight' });
  const falseLead = surge.encounter.deck.find((c) => c.id === '01136');
  surge.encounter.deck = [{ id: 'test-next', name: '下一张遭遇', doom: 1 }, falseLead];
  surge.encounter.discard = [];
  surge.inv.clues = 0;
  E.helpers.drawEncounter(surge, rng, surge.inv);
  eq('错误线索 0 线索时 surge 抽下一张', surge.encounterCurrent.id, 'test-next');
  const lead = E.createInitial([], rng, { scenario: 'official_midnight' });
  const leadCard = lead.encounter.deck.find((c) => c.id === '01136');
  lead.encounter.deck = [leadCard];
  lead.encounter.discard = [];
  lead.chaos = ['auto'];
  lead.inv.clues = 3;
  lead.locations[lead.inv.location].clues = 0;
  E.helpers.drawEncounter(lead, rng, lead.inv);
  const leadBy = lead.lastTest.by;
  eq('错误线索失败时线索放回地点', lead.inv.clues, 3 - Math.min(3, leadBy));
  eq('错误线索放回的线索进入地点', lead.locations[lead.inv.location].clues, Math.min(3, leadBy));
  const hunt = E.createInitial([], rng, { scenario: 'official_midnight' });
  hunt.inv.clues = 1;
  E.helpers.runEncounterEffect('om_hunting_shadow', hunt, {}, rng, hunt.inv);
  ok('追猎之影有线索时进入二选一', hunt.pendingChoice && hunt.pendingChoice.id === 'om-hunting-shadow');
  E.act(hunt, { type: 'choose', choice: 'clue' }, hunt.inv.id, rng);
  eq('追猎之影有线索时花费 1 线索', hunt.inv.clues, 0);
  const noClue = E.createInitial([], rng, { scenario: 'official_midnight' });
  noClue.inv.clues = 0;
  E.helpers.runEncounterEffect('om_hunting_shadow', noClue, {}, rng, noClue.inv);
  ok('追猎之影无线索时只能受伤', noClue.pendingChoice && noClue.pendingChoice.options.every((o) => o.key !== 'clue'));
  E.act(noClue, { type: 'choose', choice: 'damage' }, noClue.inv.id, rng);
  eq('追猎之影无线索时受 2 伤害', noClue.inv.damage, 2);
}
{
  const chant = E.createInitial([], rng, { scenario: 'official_midnight' });
  E.helpers.runEncounterEffect('om_mysterious_chanting', chant, {}, rng, chant.inv);
  const acolyte = chant.enemies.find((e) => e.key === 'omAcolyte');
  eq('神秘吟唱无邪教徒时生成侍僧', !!acolyte, true);
  eq('神秘吟唱生成的侍僧带 1 毁灭', acolyte.doom, 1);
  eq('神秘吟唱生成的侍僧在调查员地点', acolyte.location, chant.inv.location);
}
eq('第二章邪教徒牌库 5 张', mid.cultistDeck.length, 5);
eq('假面猎手不在邪教徒牌库', mid.cultistDeck.indexOf('ogMaskedHunter'), -1);
eq('第二章地点数量', Object.keys(mid.locations).length, 11);
eq('墓地地点存在', !!mid.locations.om_graveyard, true);
{
  const horror0 = mid.inv.horror;
  mid.pendingChoice = {
    id: 'midnight-graveyard', inv: mid.inv.id, invName: mid.inv.name,
    options: [{ key: 'horror', label: '承受 2 点恐惧' }, { key: 'back', label: '退回河岸城' }]
  };
  mid = E.act(mid, { type: 'choose', choice: 'horror' }, mid.inv.id, rng).state;
  eq('墓地失败选择恐惧', mid.inv.horror, horror0 + 2);
  eq('墓地选择后清空待选', mid.pendingChoice, null);
}
eq('第二章第一段议程 6 doom', mid.agenda.max, 6);
eq('第二章可撤退', !!E.SCENARIOS.official_midnight.canResign, true);
eq('第二章配置击破目标', E.SCENARIOS.official_midnight.winCultists, 6);
{
  const hand0 = mid.inv.hand.length;
  const res0 = mid.inv.resources;
  const act0 = mid.inv.actions;
  mid = E.act(mid, { type: 'locationAbility' }, mid.inv.id, rng).state;
  eq('你的房子：抽 1 张牌', mid.inv.hand.length, hand0 + 1);
  eq('你的房子：拿 1 资源', mid.inv.resources, res0 + 1);
  eq('你的房子：花 1 行动', mid.inv.actions, act0 - 1);
}
mid.inv.clues = 2;
mid = E.act(mid, { type: 'drawCultist' }, mid.inv.id, rng).state;
eq('组队花 2 线索抽 1 名邪教徒', mid.enemies.filter((e) => e.cultist && e.health > 0).length, 1);
eq('邪教徒牌库剩 4 张', mid.cultistDeck.length, 4);
eq('抽牌后线索清零', mid.inv.clues, 0);
mid.agenda.doom = 5;
mid = E.act(mid, { type: 'endTurn' }, mid.inv.id, rng).state;
eq('第一段议程推进后假面猎手出现', mid.enemies.some((e) => e.key === 'ogMaskedHunter'), true);
ok('假面猎手生命按人数加成', mid.enemies.find((e) => e.key === 'ogMaskedHunter').maxHealth >= 6);
const mid2 = E.createInitial([], rng, { scenario: 'official_midnight', investigators: ['detective', 'scholar'] });
mid2.inv.clues = 1;
const mh2 = E.helpers.spawnEnemy(mid2, 'ogMaskedHunter', 'om_house');
eq('双人假面猎手生命 8', mh2.maxHealth, 8);
const mh2Target = mid2.players.filter((p) => !p.defeated).sort((a, b) => b.clues - a.clues)[0];
eq('假面猎手猎物是线索最多者', mh2.engagedWith[0], mh2Target.id);
const blocked = E.act(mid2, { type: 'investigate' }, mid2.inv.id, rng);
eq('交战时不能调查', blocked.ok, false);
mid2.players.forEach((p) => { p.clues = 0; p.actions = 3; p.location = 'om_house'; });
let winMid = E.createInitial([], rng, { scenario: 'official_midnight' });
['ogWolfMan', 'ogHerman', 'ogPeter', 'ogVictoria', 'ogRuth', 'ogMaskedHunter'].forEach((k) => E.helpers.spawnEnemy(winMid, k, 'om_house'));
for (let i = 0; i < 6; i++) {
  const cultist = winMid.enemies.find((e) => e.cultist && e.health > 0);
  winMid.inv.location = cultist.location;
  winMid.inv.actions = 3;
  cultist.health = 1;
  winMid = E.act(winMid, { type: 'fight', enemy: cultist.id }, winMid.inv.id, rng).state;
}
eq('击败 6 名邪教徒进入 R1', !!(winMid.pendingResolution && winMid.pendingResolution.choices.includes('R1')), true);
winMid = E.act(winMid, { type: 'resolve', choice: 'R1' }, winMid.inv.id, rng).state;
eq('第二章 R1 结算为胜利', winMid.resolution.result, 'win');

let midResign = E.createInitial([], rng, { scenario: 'official_midnight' });
midResign = E.act(midResign, { type: 'resign' }, midResign.inv.id, rng).state;
eq('第二章撤退进入 R2', midResign.phase, 'ended');
eq('第二章撤退读 R1 并进入下一章', midResign.resolution.result, 'win');
eq('第二章撤退记录 R1', midResign.resolution.key, 'R1');

let parley = E.createInitial([], rng, { scenario: 'official_midnight' });
const peter = E.helpers.spawnEnemy(parley, 'ogPeter', parley.inv.location);
parley.inv.clues = 2;
parley.inv.actions = 3;
parley = E.act(parley, { type: 'parley', enemy: peter.id }, parley.inv.id, rng).state;
eq('彼得花 2 线索谈判后加入胜利区', parley.cultistsFound, 1);
eq('彼得谈判后生命归零', peter.health, 0);

let ruth = E.createInitial([], rng, { scenario: 'official_midnight' });
const ruthE = E.helpers.spawnEnemy(ruth, 'ogRuth', ruth.inv.location);
ruthE.evade = 1;
ruth.inv.actions = 3;
ruth = E.act(ruth, { type: 'evade', enemy: ruthE.id }, ruth.inv.id, rng).state;
eq('露丝被闪避后加入胜利区', ruth.cultistsFound, 1);
ok('露丝已标记为胜利区', ruthE.inVistory === true || ruthE.inVictory === true);

let herman = E.createInitial([], rng, { scenario: 'official_midnight' });
const hermanE = E.helpers.spawnEnemy(herman, 'ogHerman', herman.inv.location);
herman.inv.hand = herman.inv.hand.concat(herman.inv.hand.slice(0, 4));
herman.inv.actions = 3;
herman = E.act(herman, { type: 'parley', enemy: hermanE.id, cards: [0, 1, 2, 3] }, herman.inv.id, rng).state;
eq('赫尔曼弃 4 张牌谈判成功', herman.cultistsFound, 1);
eq('弃牌后手牌减少 4 张', herman.inv.hand.length, 5);

/* 官方第三章：地底噬魔 */
let dev = E.createInitial([], rng, { scenario: 'official_devourer' });
eq('官方第三章已注册', !!E.SCENARIOS.official_devourer, true);
eq('第三章第一幕卡面指向 01146', dev.act.cardId, '01146');
eq('第三章遭遇牌库为官方五组 + 随机使者组（32 张）', dev.encounter.deck.length, 32);
ok('第三章随机使者组已记录', !!dev.flags.odAgentSet);
ok('第三章混入鼠群但不再混入夜魇组', dev.encounter.deck.filter((c) => c.id === '01159').length === 3 && !dev.encounter.deck.some((c) => c.id === '01172' || c.id === '01173'));
{
  const escaped = E.createInitial([], rng, { scenario: 'official_devourer', flags: { cultistsEscaped: 4 } });
  eq('第三章 3-4 名邪教徒逃脱时议程起始 2 毁灭', escaped.agenda.doom, 2);
  const late = E.createInitial([], rng, { scenario: 'official_devourer', flags: { pastMidnight: true } });
  eq('第三章过了午夜时起始手牌少 2 张', late.inv.hand.length, 3);
  const priest = E.createInitial([], rng, { scenario: 'official_devourer', flags: { ghoulPriestAlive: true } });
  ok('第三章食尸鬼祭司存活时洗入遭遇牌库', priest.encounter.deck.some((c) => c.key === 'ogGhoulPriestEncounter'));
  const offer = E.createInitial([], rng, { scenario: 'official_devourer' });
  const handBefore = offer.inv.hand.length;
  const doomBefore = offer.agenda.doom;
  E.SCENARIOS.official_devourer.hooks.choiceResolved(offer, { id: 'om-offer-power', choice: 'draw', inv: offer.inv.id });
  eq('力量的诱惑抽牌分支抽 2 张', offer.inv.hand.length, handBefore + 2);
  eq('力量的诱惑抽牌分支议程 +2 毁灭', offer.agenda.doom, doomBefore + 2);
  const advance = E.createInitial([], rng, { scenario: 'official_devourer' });
  advance.agenda.doom = 0;
  advance.agenda.max = 1;
  E.SCENARIOS.official_devourer.hooks.choiceResolved(advance, { id: 'om-offer-power', choice: 'draw', inv: advance.inv.id });
  eq('力量的诱惑的 2 毁灭可立即推进议程', advance.agenda.stage, 2);
  const fear = E.createInitial([], rng, { scenario: 'official_devourer' });
  fear.storyAssets = [];
  const horrorBefore = fear.inv.horror;
  E.SCENARIOS.official_devourer.hooks.choiceResolved(fear, { id: 'om-offer-power', choice: 'horror', inv: fear.inv.id });
  eq('力量的诱惑恐惧分支承受 2 恐惧', fear.inv.horror, horrorBefore + 2);
  const deep = E.createInitial([], rng, { scenario: 'official_devourer' });
  deep.storyAssets = [];
  const deepHorror = deep.inv.horror;
  E.helpers.spawnEnemy(deep, 'omDeepOne', deep.inv.location);
  eq('年轻深潜者交战时造成 1 恐惧', deep.inv.horror, deepHorror + 1);
  let dreams = E.createInitial([], rng, { scenario: 'official_devourer' });
  const willBefore = E.helpers.totalStat(dreams, dreams.inv, 'will');
  E.helpers.runEncounterEffect('om_dreams', dreams, {}, rng, dreams.inv);
  eq('拉莱耶之梦进入威胁区', dreams.inv.threats.length, 1);
  eq('拉莱耶之梦使意志 -1', E.helpers.totalStat(dreams, dreams.inv, 'will'), willBefore - 1);
  eq('拉莱耶之梦使理智上限 -1', dreams.inv.sanityPenalty, 1);
  dreams.chaos = ['0'];
  dreams.inv.stats.will = 10;
  dreams.inv.actions = 3;
  dreams = E.act(dreams, { type: 'resolveThreat', index: 0 }, dreams.inv.id, rng).state;
  eq('拉莱耶之梦检定成功后可摆脱', dreams.inv.threats.length, 0);
  eq('摆脱后清除意志减益', dreams.inv.willPenalty, 0);
  const prey = E.createInitial([], rng, { scenario: 'official_devourer', investigators: ['detective', 'scholar'] });
  prey.players.forEach((p) => { p.location = 'od_main'; });
  const expected = prey.players.slice().sort((a, b) => (a.maxSanity - a.horror) - (b.maxSanity - b.horror))[0].id;
  const bya = E.helpers.spawnEnemy(prey, 'omByakhee', 'od_main');
  eq('尖啸拜亚基以剩余理智最低者为猎物', bya.engagedWith[0], expected);
  let goat = E.createInitial([], rng, { scenario: 'official_devourer' });
  goat.storyAssets = [];
  const goatE = E.helpers.spawnEnemy(goat, 'omGoatSpawn', goat.inv.location);
  goatE.health = 1;
  goat.inv.stats.combat = 10;
  goat.inv.actions = 3;
  goat.chaos = ['0'];
  const goatHorror = goat.inv.horror;
  goat = E.act(goat, { type: 'fight', enemy: goatE.id }, goat.inv.id, rng).state;
  eq('山羊子嗣被击败时所在地点受 1 恐惧', goat.inv.horror, goatHorror + 1);
  const r1 = E.createInitial([], rng, { scenario: 'official_devourer' });
  r1.pendingResolution = { id: 'test', choices: ['R1'] };
  const r1out = E.act(r1, { type: 'resolve', choice: 'R1' }, r1.inv.id, rng).state;
  eq('R1 设置 2 + 结局 2 精神创伤', r1out.inv.trauma.mental, 4);
  eq('R1 无肉体创伤', r1out.inv.trauma.physical, 0);
  const r2 = E.createInitial([], rng, { scenario: 'official_devourer' });
  r2.pendingResolution = { id: 'test', choices: ['R2'] };
  const r2out = E.act(r2, { type: 'resolve', choice: 'R2' }, r2.inv.id, rng).state;
  eq('R2 每人 2 肉体创伤', r2out.inv.trauma.physical, 2);
  eq('R2 设置 2 + 结局 2 精神创伤', r2out.inv.trauma.mental, 4);
  const r3 = E.createInitial([], rng, { scenario: 'official_devourer' });
  r3.pendingResolution = { id: 'test', choices: ['R3'] };
  const r3out = E.act(r3, { type: 'resolve', choice: 'R3' }, r3.inv.id, rng).state;
  eq('R3 每人 2 肉体创伤', r3out.inv.trauma.physical, 2);
  eq('R3 设置 2 + 结局 2 精神创伤', r3out.inv.trauma.mental, 4);
  eq('R3 牺牲丽塔标记', r3out.flags.litaSacrificed, true);
  eq('R3 记录需加入疯狂弱点', r3out.flags.madnessWeaknessAdded, true);
  ok('R3 每人牌库加入一张基础疯狂弱点', ['01096', '01097', '01099', '01100'].some((id) => r3out.inv.deck.indexOf(id) >= 0));
}
ok('第三章遭遇牌库含乌默尔多斯的愤怒', dev.encounter.deck.some((c) => c.id === '01158'));
eq('第三章起始地点', dev.inv.location, 'od_main');
eq('第三章地点数量', Object.keys(dev.locations).length, 8);
eq('第三章第一幕 3 线索', dev.act.clues, 3);
eq('第三章主道路可撤退', !!E.SCENARIOS.official_devourer.canResign, true);
eq('只能在主道路撤退', E.SCENARIOS.official_devourer.resignAt.join(','), 'od_main');
const allWoods = ['od_woods1', 'od_woods2', 'od_woods3', 'od_woods4', 'od_woods5', 'od_woods6'];
eq('恰好四片密林入场', allWoods.filter((id) => dev.locations[id].inPlay).length, 4);
eq('恰好四片密林入场时不看背面（未揭示）', allWoods.filter((id) => dev.locations[id].revealed).length, 0);
eq('主道路只连接入场的四片', dev.locations.od_main.links.length, 4);
{
  const chosen = dev.flags.odWoods;
  const live = new Set(chosen.concat(['od_main']));
  const away = allWoods.filter((id) => !chosen.includes(id));
  eq('入场密林都连回主道路', chosen.every((id) => dev.locations[id].links.includes('od_main')), true);
  eq('入场密林不连向未入场密林', chosen.every((id) => dev.locations[id].links.every((to) => live.has(to))), true);
  const pairEdges = [['od_woods1', 'od_woods3'], ['od_woods1', 'od_woods4'], ['od_woods2', 'od_woods3'],
    ['od_woods2', 'od_woods5'], ['od_woods4', 'od_woods6'], ['od_woods5', 'od_woods6']];
  const edgeOk = pairEdges.every(([a, b]) => {
    if (!chosen.includes(a) || !chosen.includes(b)) return true;
    return dev.locations[a].links.includes(b) && dev.locations[b].links.includes(a);
  });
  eq('入场的密林邻接按官方成对互通', edgeOk, true);
  eq('未入场密林没有连线', away.every((id) => dev.locations[id].links.length === 0), true);
}
eq('剩余两片放在一边', allWoods.filter((id) => dev.locations[id].inPlay === false).length, 2);
eq('仪式地开局不在场', dev.locations.od_ritual.inPlay, false);
{
  const ag = E.createInitial([], rng, { scenario: 'official_devourer' });
  E.SCENARIOS.official_devourer.hooks.agendaAdvanced(ag, { stage: 2 });
  eq('第一段议程背面生成怪物', ag.enemies.filter((e) => e.health > 0).length, 1);
  eq('第一段议程背面怪物带毁灭', ag.enemies[0].doom, 1);
  eq('仪式开始：敌人 +1 战', ag.enemies[0].fight, E.ENEMIES[ag.enemies[0].key].fight + 1);
  eq('仪式开始：敌人 +1 闪', ag.enemies[0].evade, E.ENEMIES[ag.enemies[0].key].evade + 1);
}
dev.inv.clues = 3;
dev = E.act(dev, { type: 'advanceAct' }, dev.inv.id, rng).state;
eq('第三章推进到第二幕', dev.act.stage, 2);
eq('仪式地在第二幕揭示', dev.locations.od_ritual.revealed, false);
eq('仪式地在第二幕入场', dev.locations.od_ritual.inPlay, true);
eq('第二幕改为进入仪式地', dev.act.enter, 'od_ritual');
eq('第二幕不再直接生成首领', dev.enemies.filter((e) => e.boss).length, 0);
const enterFail = E.act(dev, { type: 'advanceAct' }, dev.inv.id, rng);
eq('不在仪式地不能推进第二幕', enterFail.ok, false);
dev.inv.location = 'od_ritual';
dev = E.act(dev, { type: 'advanceAct' }, dev.inv.id, rng).state;
eq('进入仪式地推进到第三幕', dev.act.stage, 3);
eq('第三幕需要 2 线索', dev.act.clues, 2);
dev.act.progress = 0;
dev.inv.clues = 2;
dev.inv.actions = 3;
dev = E.act(dev, { type: 'actTest', stat: 'will' }, dev.inv.id, rng).state;
dev.inv.clues = 1;
dev.inv.actions = 3;
dev = E.act(dev, { type: 'actTest', stat: 'agi' }, dev.inv.id, rng).state;
eq('打断仪式进入结局选择', !!dev.pendingResolution, true);
dev = E.act(dev, { type: 'resolve', choice: 'R1' }, dev.inv.id, rng).state;
eq('第三章 R1 结算为胜利', dev.resolution.result, 'win');

let dev2 = E.createInitial([], rng, { scenario: 'official_devourer', investigators: ['detective', 'scholar'] });
dev2.inv.clues = 6;
dev2 = E.act(dev2, { type: 'advanceAct' }, dev2.inv.id, rng).state;
dev2.agenda.stage = 3;
dev2.agenda.doom = 4;
dev2.agenda.max = 5;
dev2 = E.act(dev2, { type: 'endTurn' }, dev2.inv.id, rng).state;
dev2 = E.act(dev2, { type: 'endTurn' }, dev2.inv.id, rng).state;
eq('议程第三段生成乌默尔多斯', dev2.enemies.filter((e) => e.boss).length, 1);
eq('进入最终地底噬魔形态', dev2.flags.devourerFinal, true);
eq('最终密谋卡名', dev2.agenda.label, '地底噬魔 · 最终密谋');
eq('最终场景卡名', dev2.act.label, '地底噬魔 · 最终场景');
eq('最终卡面指向 01145', dev2.act.cardId, '01145');
const cardManifest = fs.readFileSync(path.join(__dirname, '..', 'assets', 'arkham', 'cards', 'manifest.js'), 'utf8');
ok('01145 双面卡图已入库', cardManifest.includes('"01145.png"') && cardManifest.includes('"01145b.png"'));
ok('核心遭遇组卡图已入库', ['01117', '01135', '01169', '01170', '01171', '01174', '01175', '01182'].every((id) => cardManifest.includes('"' + id + '.png"')));
eq('最终形态不再靠线索推进', dev2.act.clues, 0);
eq('双人乌默尔多斯生命 14', dev2.enemies.find((e) => e.boss).maxHealth, 14);
const boss2 = dev2.enemies.find((e) => e.boss);
dev2.phase = 'investigation';
dev2.inv = dev2.players[0];
dev2.inv.location = boss2.location;
dev2.inv.actions = 3;
boss2.health = 1;
dev2 = E.act(dev2, { type: 'fight', enemy: boss2.id }, dev2.inv.id, rng).state;
eq('击败乌默尔多斯进入 R2', !!(dev2.pendingResolution && dev2.pendingResolution.choices.includes('R2')), true);
dev2 = E.act(dev2, { type: 'resolve', choice: 'R2' }, dev2.inv.id, rng).state;
eq('第三章 R2 结算为胜利', dev2.resolution.result, 'win');

let dev3 = E.createInitial([], rng, { scenario: 'official_devourer' });
const boss3 = E.helpers.spawnEnemy(dev3, 'ogUmordhoth', 'od_ritual');
dev3.locations.od_ritual.revealed = true;
dev3.inv.location = 'od_ritual';
dev3.phase = 'investigation';
dev3.inv.actions = 3;
dev3 = E.act(dev3, { type: 'enemyAbility', enemy: boss3.id }, dev3.inv.id, rng).state;
eq('乌默尔多斯敌人卡可以献祭丽塔', !!(dev3.pendingResolution && dev3.pendingResolution.choices.includes('R3')), true);
dev3 = E.act(dev3, { type: 'resolve', choice: 'R3' }, dev3.inv.id, rng).state;
eq('第三章 R3 留下献祭标记', !!dev3.flags.litaSacrificed, true);

/* 密林强制效果与调查属性替换 */
const woodsWill = E.createInitial([], rng, { scenario: 'official_devourer' });
woodsWill.locations.od_woods3.revealed = true;
woodsWill.inv.location = 'od_woods3';
woodsWill.inv.stats.int = 0;
woodsWill.inv.stats.will = 9;
woodsWill.inv.actions = 3;
woodsWill.chaos = ['0'];
const ww = E.act(woodsWill, { type: 'investigate' }, woodsWill.inv.id, rng).state;
eq('密林改用意志调查', ww.inv.clues, 1);

const woodsEnter = E.createInitial([], rng, { scenario: 'official_devourer' });
woodsEnter.storyAssets = [];
woodsEnter.chaos = ['auto'];
E.SCENARIOS.official_devourer.hooks.enterLocation(woodsEnter, { location: woodsEnter.locations.od_woods1, inv: woodsEnter.inv });
eq('进入密林失败受 1 伤', woodsEnter.inv.damage, 1);
eq('进入密林失败受 1 恐惧', woodsEnter.inv.horror, 1);

const woodsLeave = E.createInitial([], rng, { scenario: 'official_devourer' });
woodsLeave.chaos = ['auto'];
woodsLeave.inv.location = 'od_woods2';
woodsLeave.inv.actions = 3;
const leaveMove = E.act(woodsLeave, { type: 'move', to: 'od_main' }, woodsLeave.inv.id, rng);
eq('离开密林失败移动被取消', leaveMove.ok, false);
eq('移动取消不扣行动', woodsLeave.inv.actions, 3);

const bossReady = E.createInitial([], rng, { scenario: 'official_devourer' });
const readyBoss = E.helpers.spawnEnemy(bossReady, 'ogUmordhoth', 'od_ritual');
readyBoss.exhausted = true;
E.SCENARIOS.official_devourer.hooks.playerTurnEnd(bossReady, { inv: bossReady.inv });
eq('调查员回合结束乌默尔多斯重整', readyBoss.exhausted, false);
eq('乌默尔多斯是庞大敌人', readyBoss.massive, true);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
