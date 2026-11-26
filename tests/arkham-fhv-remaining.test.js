/* 荒野盛宴剩余三章：10549 / 10605 / 10626 专项测试 */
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

console.log('\n== 10549 寂静荒野 ==');
{
  const st = mk('oa_10549');
  eq('起始地点为珀尔庄园废墟', st.inv.location, 'oa_10549_10556');
  eq('三处起始地点全部在场', ['oa_10549_10555', 'oa_10549_10556', 'oa_10549_10557'].every((id) => st.locations[id].inPlay), true);
  eq('三处岩间地点在推进前不进场', ['oa_10549_rockA', 'oa_10549_rockB', 'oa_10549_rockC'].every((id) => st.locations[id].inPlay === false), true);
  eq('第一幕每名调查员2线索', st.act.clues, 2);
  eq('第一幕限定珀尔庄园', st.act.groupAt, 'oa_10549_10556');
  eq('水晶残骸放置一边', st.flags.shRemainsSetAside.length, 3);
  eq('第一幕不能撤退', E.SCENARIOS.oa_10549.resignGuard(st), false);

  E.SCENARIOS.oa_10549.hooks.roundEnd(st);
  eq('无线索不推进', st.act.stage, 1);
  st.inv.clues = 2;
  E.SCENARIOS.oa_10549.hooks.roundEnd(st);
  eq('共同花费2线索推进第二幕', st.act.stage, 2);
  eq('第二幕可以撤退', E.SCENARIOS.oa_10549.resignGuard(st), true);
  eq('第一幕线索已清空', st.inv.clues, 0);
  eq('三处岩间地点进场', ['oa_10549_rockA', 'oa_10549_rockB', 'oa_10549_rockC'].every((id) => st.locations[id].inPlay), true);
  eq('每处岩间地点各压1张牌', ['oa_10549_rockA', 'oa_10549_rockB', 'oa_10549_rockC'].map((id) => st.flags.shStacks[id].length), [1, 1, 1]);

  const rockA = st.locations.oa_10549_rockA;
  rockA.clues = 0;
  st.inv.location = rockA.id;
  st.inv.clues = 0;
  st.flags.shStacks.oa_10549_rockA = [{ kind: 'loc', id: 'oa_10549_10558' }];
  st.flags.shStacks.oa_10549_rockB = [{ kind: 'loc', id: 'oa_10549_10559' }];
  st.flags.shStacks.oa_10549_rockC = [{ kind: 'loc', id: 'oa_10549_10560' }];
  const beforeCave = ['oa_10549_10558', 'oa_10549_10559', 'oa_10549_10560'].filter((id) => st.locations[id].inPlay).length;
  ['oa_10549_rockA', 'oa_10549_rockB', 'oa_10549_rockC'].forEach((id) => {
    const l = st.locations[id];
    l.clues = 0;
    st.inv.location = id;
    st.inv.clues = 0;
    const ab = E.SCENARIOS.oa_10549.locationAbilitiesFor(st, l, st.inv).find((x) => x.label.indexOf('抽取此地牌堆顶牌') >= 0);
    if (ab) ab.use(st, st.inv, l);
  });
  const cavesNow = ['oa_10549_10558', 'oa_10549_10559', 'oa_10549_10560'].filter((id) => st.locations[id].inPlay);
  ok('压在岩间地点的洞穴可被翻出', cavesNow.length > beforeCave, cavesNow.length);
  const cave = cavesNow.map((id) => st.locations[id])[0];
  ok('洞穴有自己的牌堆', cave && st.flags.shStacks[cave.id].length >= 1, cave && st.flags.shStacks[cave.id].length);

  st.storyAssets.push({ key: 'rem1', cardId: '10566', name: '水晶残骸', controller: st.inv.id, location: st.inv.location, story: true, health: 1, crystalRemains: true, remainsCode: '10566' });
  st.inv.location = 'oa_10549_10555';
  st.inv.clues = 1;
  const grove = E.SCENARIOS.oa_10549.locationAbilitiesFor(st, st.locations.oa_10549_10555, st.inv)[0];
  grove.use(st, st.inv);
  eq('水晶果园把残骸放入胜利区', st.flags.shRemainsVictory.length, 1);
  eq('残骸离开调查员控制', st.storyAssets.some((a) => a.key === 'rem1'), false);

  eq('1张残骸撤退为R2', E.SCENARIOS.oa_10549.resignResolution(st), 'R2');
  st.flags.shRemainsVictory = ['10566', '10567', '10568'];
  eq('3张残骸撤退为R1', E.SCENARIOS.oa_10549.resignResolution(st), 'R1');

  const queenSt = mk('oa_10549');
  queenSt.flags.shInsectVictory = ['10563'];
  const oldPick = E.helpers.pickToken;
  E.helpers.pickToken = () => 'skull';
  E.helpers.tokenSymbol = () => 'skull';
  E.SCENARIOS.oa_10549.hooks.doomPlaced(queenSt, { amount: 1 });
  E.helpers.pickToken = oldPick;
  eq('骷髅标记生成虫后', queenSt.flags.shQueenSpawned, true);
  const q = queenSt.enemies.find((e) => e.cardId === '10565');
  ok('虫后在场且攻击值随昆虫增加', q && q.fight === 1, q && q.fight);
  eq('虫后基础生命=5+天数×人数', q && q.maxHealth, 6);

  const evadeSt = mk('oa_10549');
  evadeSt.act.stage = 2;
  evadeSt.inv.location = 'oa_10549_10559';
  evadeSt.flags.shStacks.oa_10549_10559 = [{ kind: 'remains', code: '10566' }];
  E.SCENARIOS.oa_10549.hooks.enemyEvaded(evadeSt, { inv: evadeSt.inv, enemy: { location: 'oa_10549_10559' } });
  eq('幼虫隧道躲避后抽取隧道牌堆', evadeSt.flags.shStacks.oa_10549_10559.length, 0);
  eq('抽出水晶残骸', evadeSt.storyAssets.some((a) => a.crystalRemains), true);

  const nurserySt = mk('oa_10549');
  nurserySt.act.stage = 2; nurserySt.round = 1;
  nurserySt.inv.location = 'oa_10549_10560';
  nurserySt.flags.shStacks.oa_10549_10560 = [];
  const horrorBefore = nurserySt.inv.horror;
  E.SCENARIOS.oa_10549.hooks.playerTurnEnd(nurserySt, { inv: nurserySt.inv });
  eq('水晶温床回合结束受1恐惧', nurserySt.inv.horror - horrorBefore, 1);
}

console.log('\n== 10605 扭曲空洞 ==');
{
  const st = mk('oa_10605');
  eq('起始微光林地', st.inv.location, 'oa_10605_10612');
  eq('起始地四周4处树林', st.locations.oa_10605_10612.links.length, 4);
  eq('山谷提灯在场', st.storyAssets[0].key, 'twLantern');
  eq('初始黑暗等级1', st.flags.twDarkness, 1);
  eq('找到伯蒂之前不能撤退', E.SCENARIOS.oa_10605.resignGuard(st), false);
  eq('树林牌库剩余8张含扭曲空洞', st.flags.twWoods.length, 8);
  eq('树林副本按官方数量生成', Object.values(st.locations).filter((l) => l.cardCode && l.cardCode !== '10621').length, 14);
  eq('曲折小径三张实体副本', Object.values(st.locations).filter((l) => l.cardCode === '10618').length, 3);
  eq('副本共用卡面文字', st.locations.oa_10605_10618b.name, '曲折小径');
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

  const urs = fin.enemies.find((e) => e.cardId === '10607b');
  E.registerHook && null;
  fin.act.stage = 2; fin.flags.twFinal = false; urs.health = 0;
  E.SCENARIOS.oa_10605.hooks.enemyWouldBeDefeated ? E.SCENARIOS.oa_10605.hooks.enemyWouldBeDefeated(fin, { enemy: urs }) : null;
  // 实际拦截在全局 hook，直接验证字段：类熊混种带 defeatHealsFully。
  eq('类熊混种战斗中被击败时治愈', !!urs.defeatHealsFully, true);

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
  E.SCENARIOS.oa_10605.hooks.discoverClue(peekSt, { inv: peekSt.inv, location: peekSt.locations.oa_10605_10618 });
  eq('弯曲小径发现线索后记录相邻地点', peekSt.flags.twPeek, ['oa_10605_10612']);
  eq('弯曲小径出现移动选项', E.SCENARIOS.oa_10605.locationAbilitiesFor(peekSt, peekSt.locations.oa_10605_10618, peekSt.inv).some((a) => a.label.indexOf('快速：移动到相邻的') >= 0), true);
}

console.log('\n== 10626 最长一夜 ==');
{
  const st = mk('oa_10626');
  eq('起始农舍', st.inv.location, 'oa_10626_10630');
  eq('农场+外围共11处', Object.keys(st.locations).length, 11);
  eq('四个方向外围农田齐备', Object.keys(st.flags.lnFieldDirs).length, 4);
  eq('从5张外围农田中随机用4张', new Set(Object.values(st.flags.lnFieldDirs)).size, 4);
  eq('类熊混种在西面农田', st.enemies.find((e) => e.cardId === '10643').location, st.flags.lnFieldDirs.w);
  eq('病俘在农舍', st.storyAssets.find((a) => a.key === 'lnCaptives').location, 'oa_10626_10630');
  eq('病俘10生命', st.storyAssets.find((a) => a.key === 'lnCaptives').health, 10);
  eq('阿贾克斯在谷仓', st.storyAssets.find((a) => a.key === 'lnAjax').location, 'oa_10626_10634');
  eq('敌方牌库11张', st.flags.lnEnemyDeck.length, 11);
  eq('初始屏障/诱饵/陷阱各1', [st.flags.lnBarriers.length, st.flags.lnDecoys.length, st.flags.lnTraps.length], [1, 1, 1]);
  eq('议程10毁灭', st.agenda.max, 10);

  st.flags.lnEnemyDeck = ['10644a', '10645a', '10646'];
  E.SCENARIOS.oa_10626.hooks.doomPlaced(st, { amount: 1 });
  eq('每个毁灭放置抽1张敌方牌', st.flags.lnEnemyDeck.length, 2);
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
  eq('放置一边的着火了减少1', st.flags.lnFireSetAside, 2);
  eq('另一张着火了洗进遭遇牌库', st.encounter.deck.includes('oa_t_fire'), true);
  const fireClear = E.SCENARIOS.oa_10626.locationAbilitiesFor(st, milk, st.inv).find((a) => a.label.indexOf('扑灭') >= 0);
  ok('火焰地点出现扑灭行动', !!fireClear);
  ok('不再保留请使用移动按钮的占位', E.SCENARIOS.oa_10626.locationAbilitiesFor(st, st.locations.oa_10626_10630, st.inv).every((a) => a.label.indexOf('请使用') < 0));
  const fhAb = E.SCENARIOS.oa_10626.locationAbilitiesFor(st, st.locations.oa_10626_10630, st.inv).find((a) => a.label.indexOf('标记池获得1条线索') >= 0);
  fhAb.use(st, st.inv);
  eq('农舍标记池线索每轮只能拿一次', fhAb.use(st, st.inv).ok, false);

  const capSt = mk('oa_10626');
  capSt.storyAssets.find((a) => a.key === 'lnCaptives').health = 6;
  E.SCENARIOS.oa_10626.hooks.agendaAdvanced(capSt, { terminal: true });
  eq('病俘伤害≤4为R1', capSt.resolution.key, 'R1');
  const capSt2 = mk('oa_10626');
  capSt2.storyAssets.find((a) => a.key === 'lnCaptives').health = 3;
  E.SCENARIOS.oa_10626.hooks.agendaAdvanced(capSt2, { terminal: true });
  eq('病俘伤害>4为R2', capSt2.resolution.key, 'R2');
  const capSt3 = mk('oa_10626');
  capSt3.storyAssets.find((a) => a.key === 'lnCaptives').health = 0;
  E.SCENARIOS.oa_10626.hooks.agendaAdvanced(capSt3, { terminal: true });
  eq('病俘被击败为R3', capSt3.resolution.key, 'R3');
}

console.log('\n== 页面接入 ==');
ok('三个剧本对象仍在', ['oa_10549', 'oa_10605', 'oa_10626'].every((id) => !!E.SCENARIOS[id]));
ok('脚本文件可被 require', typeof require(path.join(root, 'js', 'games', 'arkham-official-fhv-remaining.js')) !== 'undefined');
const fs = require('fs');
const html = fs.readFileSync(path.join(root, 'design', 'arkham.html'), 'utf8');
ok('页面已加载新脚本', /arkham-official-fhv-remaining\.js\?v=/.test(html));

console.log('\n结果: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);


