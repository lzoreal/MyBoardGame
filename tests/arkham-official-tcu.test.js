/* The Circle Undone 05043 / 05050 / 05065 手工章专项。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-tcu-cards.js', 'arkham-official-tcu.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const rng = () => 0.1;
const newGame = (key, ids, flags) => E.createInitial([], rng, { scenario: key, investigators: ids, flags: flags || {} });
const SC = (key) => E.SCENARIOS[key];

/* ---------------- 05043 ---------------- */
console.log('\n05043 暮色庄园失踪事件');
eq('序章已注册', !!SC('oa_05043'), true);
eq('序章顺序 / 下一章', SC('oa_05043').order + ':' + SC('oa_05043').next, '10:oa_05050');
eq('4 名序章调查员', SC('oa_05043').fixedInvestigators.join(','), '05046,05047,05048,05049');
eq('序章不构筑牌库', SC('oa_05043').noDeck, true);
eq('序章 14 张地点卡', Object.keys(SC('oa_05043').locations).length, 14);
eq('序章 7 张 Spectral 地点在场', Object.keys(SC('oa_05043').locations).filter((id) => SC('oa_05043').locations[id].inPlay !== false).length, 7);

let st = newGame('oa_05043', ['05046', '05047', '05048', '05049']);
eq('四人属性 3/2/4/1', st.players[0].stats.will + '/' + st.players[0].stats.int + '/' + st.players[0].stats.combat + '/' + st.players[0].stats.agi, '3/2/4/1');
eq('杰罗姆属性 2/4/1/3', st.players[1].stats.will + '/' + st.players[1].stats.int + '/' + st.players[1].stats.combat + '/' + st.players[1].stats.agi, '2/4/1/3');
eq('起始房间', st.players.map((p) => p.location).join(','), '05079,05084,05081,05083');
eq('起始资源 1/3/10/2', st.players.map((p) => p.resources).join(','), '1,3,10,2');
eq('无普通牌库', st.players.every((p) => p.deck.length === 0), true);
eq('固定手牌 5/10/7/9', st.players.map((p) => p.hand.length).join(','), '5,10,7,9');
eq('幽灵看守人在入口大厅', st.enemies.find((e) => e.cardId === '05086').location, '05078');
eq('加弗瑞拉先打看守人 1 伤', st.enemies.find((e) => e.cardId === '05086').health, 4);
eq('杰罗姆的冥府之雾在办公室', !!st.enemies.find((e) => e.cardId === '05100' && e.location === '05084'), true);
eq('瓦伦蒂诺与暗影猎犬交战', !!st.enemies.find((e) => e.cardId === '05101' && e.engaged), true);
eq('佩妮与怨灵交战', !!st.enemies.find((e) => e.cardId === '05103' && e.engaged), true);

st.players[0].clues = 2;
st.players[0].damage = 99;
E.helpers.takeDamage(st, st.players[0], 1);
eq('被击败时 2 线索放上幕', st.act.evidence, 2);
eq('证据 X 记入战役标记', st.flags.tcuEvidence, 2);
eq('倒下者线索清零', st.players[0].clues, 0);

/* ---------------- 05050 ---------------- */
console.log('\n05050 巫异时刻');
st = newGame('oa_05050', ['detective', 'scholar']);
eq('巫异时刻已注册', SC('oa_05050').name, '巫异时刻');
eq('顺序 / 下一章', SC('oa_05050').order + ':' + SC('oa_05050').next, '11:oa_05065');
eq('7 张森林 + 女巫圆环 + 6 张密林', Object.keys(SC('oa_05050').locations).length, 14);
eq('2 人局森林 3/2', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false && /^0505[89]|^0506[0-4]$/.test(id)).length, 5);
eq('两人各自在面前森林', st.players.map((p) => st.locations[p.location].frontOf).join(','), '0,1');
eq('首幕 2/人 = 4 线索', st.act.clues, 4);
eq('首幕为团队凑线索', st.act.group, true);

let cross = E.act(st, { type: 'move', to: Object.keys(st.locations).find((id) => st.locations[id].inPlay !== false && st.locations[id].frontOf === 1) }, st.players[0].id, rng);
eq('第一幕不能进入别人面前', cross.ok, false);
st.players[0].clues = 2; st.players[1].clues = 2;
const before50 = st.players.map((p) => p.location);
let adv = E.act(st, { type: 'advanceAct' }, st.players[0].id, rng);
eq('第一幕推进成功', adv.ok, true);
eq('第二幕卡 05054', st.act.cardId, '05054');
eq('每人进入一张阿卡姆密林', st.players.every((p) => /^0115[0-5]$/.test(p.location)), true);
eq('密林与原面前森林相连', st.players.every((p, i) => st.locations[p.location].links.indexOf(before50[i]) >= 0), true);
eq('黑山羊眷族已生成', st.enemies.filter((e) => e.cardId === '01180').length, 2);
st.players[0].clues = 2; st.players[1].clues = 0;
adv = E.act(st, { type: 'advanceAct' }, st.players[0].id, rng);
eq('第二幕单人付线索推进', adv.ok, true);
eq('第二幕后解锁跨人移动', st.flags.tcuSeparated, false);
eq('第三幕 05055 / 3 线索', st.act.cardId + ':' + st.act.clues, '05055:3');
st.players[0].clues = 3;
adv = E.act(st, { type: 'advanceAct' }, st.players[0].id, rng);
eq('第三幕推进成功', adv.ok, true);
eq('第四幕 05056', st.act.cardId, '05056');
eq('女巫圆环入场', st.locations['05055b'].inPlay, true);
eq('安妮特在圆环', !!st.enemies.find((e) => e.cardId === '05057' && e.location === '05055b'), true);
eq('安妮特为 boss', !!st.enemies.find((e) => e.cardId === '05057').boss, true);
eq('圆环 3 线索', st.locations['05055b'].clues, 3);
st.flags.tcuAnetteDefeated = true;
const chk = E.helpers.checkAct(st);
eq('击败安妮特推进结局', chk, true);
eq('进入 R1 选择', st.pendingResolution && st.pendingResolution.choices.join(','), 'R1');
const res = E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng);
eq('R1 正常结算', res.ok, true);
eq('R1 记录咒语被打破', st.flags.tcuSpellBroken, true);

st = newGame('oa_05050', ['detective', 'scholar']);
E.helpers.addDoom(st, 8);
eq('议程 1 到 8 推进', st.agenda.stage, 2);
eq('议程 1 背面只留 5 张遭遇', st.encounter.deck.length <= 5, true);

/* ---------------- 05065 ---------------- */
console.log('\n05065 死亡门前');
st = newGame('oa_05065', ['detective', 'scholar'], { tcuEvidence: 3 });
eq('死亡门前已注册', SC('oa_05065').name, '死亡门前');
eq('顺序 12', SC('oa_05065').order, 12);
eq('14 张地点', Object.keys(SC('oa_05065').locations).length, 14);
eq('7 张凡人地点在场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).length, 7);
eq('全员入口大厅', st.players.map((p) => p.location).join(','), '05071,05071');
eq('失踪者地点 6 线索', ['05071', '05077', '05074', '05076'].map((id) => st.locations[id].clues).join(','), '5,5,5,6');
eq('3 件证据移除 3 线索', ['05071', '05077', '05074', '05076'].reduce((n, id) => n + st.locations[id].clues, 0), 21);
eq('首幕 05068 无线索阈值', st.act.cardId + ':' + st.act.clues, '05068:0');
eq('首议程 8 毁灭', st.agenda.max, 8);
eq('银暮秘社开局不能受伤', SC('oa_05065').damageZeroed(st, st.players[0], { traits: '银暮秘社' }), true);

st.players[0].clues = 3; st.players[1].clues = 3;
E.helpers.addDoom(st, 8);
eq('议程 1 推进到 2', st.agenda.stage, 2);
eq('进入幽灵国度第二幕', st.act.stage + ':' + st.act.cardId, '2:05069');
eq('7 张 Spectral 地点入场', Object.keys(st.locations).filter((id) => /^0507[8-9]|^0508[0-4]$/.test(id) && st.locations[id].inPlay !== false).length, 7);
eq('7 张凡人地点离场', Object.keys(st.locations).filter((id) => /^0507[1-7]$/.test(id) && st.locations[id].inPlay !== false).length, 0);
eq('全员被冲到维多利亚大厅', st.players.map((p) => p.location).join(','), '05079,05079');
eq('约瑟夫在办公室（远端）', !!st.enemies.find((e) => e.cardId === '05085' && e.location === '05077'), true);
eq('幽灵看守人在 Spectral 入口', !!st.enemies.find((e) => e.cardId === '05086' && e.location === '05078'), true);
eq('至少 1 个怪物敌人入场', st.enemies.filter((e) => /怪物/.test(String(e.traits || ''))).length >= 1, true);
eq('第二幕 4 线索', st.act.clues, 4);

st.players[0].clues = 4;
adv = E.act(st, { type: 'advanceAct' }, st.players[0].id, rng);
eq('第二幕推进到逃出牢笼', adv.ok && st.act.cardId === '05070', true);
st.players.forEach((p) => { p.location = '05078'; p.clues = 0; });
let r = E.act(st, { type: 'resign' }, st.players[0].id, rng);
eq('入口大厅可撤退', r.ok, true);
eq('第一人撤退状态', st.players[0].resigned, true);
E.act(st, { type: 'endTurn' }, st.players[0].id, rng);
r = E.act(st, { type: 'resign' }, st.players[1].id, rng);
eq('第二人撤退状态', st.players[1].resigned, true);
eq('全员撤退进入 R1', st.pendingResolution && st.pendingResolution.choices.join(','), 'R1');
E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng);
eq('R1 记录逃出幽灵国度', st.flags.tcuEscapedSpectral, true);

/* 议程 2 在第二幕结束：被困 R3。 */
st = newGame('oa_05065', ['detective'], { tcuEvidence: 0 });
st.players[0].clues = 3;
E.helpers.addDoom(st, 8);
st.players[0].clues = 0;
E.helpers.addDoom(st, 11);
eq('第二幕时议程 2 结束进入 R3', st.pendingResolution && st.pendingResolution.choices.join(','), 'R3');

/* ---------------- 05120 ---------------- */
console.log('\n05120 隐秘之名');
st = newGame('oa_05120', ['detective', 'scholar']);
eq('隐秘之名已注册', SC('oa_05120').name, '隐秘之名');
eq('顺序 13', SC('oa_05120').order, 13);
eq('15 张地点', Object.keys(SC('oa_05120').locations).length, 15);
eq('5 张初始地点在场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).length, 5);
eq('全员发霉的走道', st.players.map((p) => p.location).join(','), '05128,05128');
eq('沃尔特房间没有额外交线索门槛', !!st.locations['05132'].enterCostClues, false);
st.players[0].actions = 3;
eq('可以正常进入沃尔特房间', E.act(st, { type: 'move', to: '05132' }, st.players[0].id, rng).ok, true);
eq('3 张破旧的门', ['05129', '05129b', '05129c'].map((id) => st.locations[id].name).join(','), '破旧的门,破旧的门,破旧的门');
eq('未知地点牌库 7 张', st.locationDeck.length, 7);
eq('未知地点底层含巫宅遗址', st.locationDeck.slice(3).indexOf('05137') >= 0, true);
eq('首幕 3 线索 / 全员到齐 / 到点付线索', SC('oa_05120').act[0].clues + ':' + SC('oa_05120').act[0].enterAll + ':' + SC('oa_05120').act[0].payAtEnter, '3:true:true');
st.players[0].location = '05132'; st.players[0].clues = 3;
eq('只有一人到沃尔特时不能推进', E.act(st, { type: 'advanceAct' }, st.players[0].id, rng).ok, false);
st.players[1].location = '05132'; st.players[1].clues = 1;
adv = E.act(st, { type: 'advanceAct' }, st.players[0].id, rng);
eq('全员到齐且线索足够可推进', adv.ok, true);
eq('第二幕 05126', st.act.cardId, '05126');
eq('沃尔特房间被凯夏房间替换', !!st.locations['05132'] + ':' + st.locations['05133'].inPlay, 'false:true');
eq('巫宅只剩凯夏房间', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).length, 1);
eq('2 张古怪图形洗入遭遇牌库', st.encounter.deck.filter((c) => c.id === '05142').length, 2);

eq('凯夏房间无线索也可调查（改为翻未知地点）', st.locations['05133'].investigateNoClues, true);
st.players[0].actions = 3;
const unknownBefore = st.locationDeck.length;
const clueBefore = st.players[0].clues;
r = E.act(st, { type: 'investigate' }, st.players[0].id, rng);
eq('调查凯夏可翻出未知地点', r.ok && st.locationDeck.length === unknownBefore - 1, true);
eq('调查凯夏不发现普通线索', st.players[0].clues, clueBefore);
eq('未知地点与凯夏相连', Object.keys(st.locations).some((id) => st.locations[id].name === '未知地点' && st.locations[id].links.indexOf('05133') >= 0), true);

/* 05140 旧日支配者皇廷闹鬼：下一个行动必须是调查 */
const forcedSt = newGame('oa_05120', ['detective', 'scholar']);
let forced = forcedSt.players[0];
forced.location = '05132';
forced.actions = 3;
forced.forcedInvestigate = true;
forcedSt.chaos = ['0'];
eq('05140 闹鬼阻止抽牌', E.act(forcedSt, { type: 'draw' }, forced.id, rng).ok, false);
eq('05140 闹鬼阻止移动', E.act(forcedSt, { type: 'move', to: '05128' }, forced.id, rng).ok, false);
r = E.act(forcedSt, { type: 'investigate' }, forced.id, rng);
eq('05140 闹鬼允许调查', r.ok, true);
eq('05140 调查后解除强制', forced.forcedInvestigate, false);

/* 05147 遭遇牌库耗尽：弃掉不安的梦并揭示牌库顶 10 张 */
const dreamSt = newGame('oa_05120', ['detective', 'scholar']);
const dreamer = dreamSt.players[0];
dreamer.threats = [{ cardId: '05147', name: '不安的梦' }];
dreamSt.encounter.deck = [];
dreamer.deck = [{ id: 'keep', name: '保留卡' }]
  .concat(Array.from({ length: 9 }, (_, i) => ({ id: 'basic' + i, name: '普通卡' + i })))
  .concat([{ id: 'weak', name: '黑暗弱点', weakness: true }]);
dreamer.discard = [];
SC('oa_05120').hooks.playerTurnEnd(dreamSt, { inv: dreamer });
eq('05147 遭遇耗尽后离场', dreamer.threats.some((t) => t.cardId === '05147'), false);
eq('05147 抽取揭示到的弱点', dreamer.hand.filter((c) => c.id === 'weak').length, 1);
eq('05147 只弃置非弱点', dreamer.discard.length, 9);
eq('05147 只揭示牌库顶 10 张', dreamer.deck.map((c) => c.id).join(','), 'keep');

st.locations['05137'].inPlay = true; st.locations['05137'].revealed = true;
st.players.forEach((p) => { p.location = '05137'; p.clues = 3; });
adv = E.act(st, { type: 'advanceAct' }, st.players[0].id, rng);
eq('第二幕推进到阻止仪式', adv.ok && st.act.cardId === '05127', true);
eq('献祭场所入场', st.locations['05141'].inPlay, true);
eq('献祭场所 3/人 线索', st.locations['05141'].clues, 6);
eq('那赫卜在献祭场所', !!st.enemies.find((e) => e.cardId === '05149' && e.location === '05141'), true);
eq('那赫卜带 2 毁灭 / 2 人 3 生命', st.enemies.find((e) => e.cardId === '05149').doom + ':' + st.enemies.find((e) => e.cardId === '05149').health, '2:3');
eq('布朗·詹金被带到仪式现场', !!st.enemies.find((e) => e.cardId === '05148' && e.location === '05141'), true);
eq('献祭场所连接无重复', st.locations['05141'].links.filter((id, i) => st.locations['05141'].links.indexOf(id) === i).length === st.locations['05141'].links.length, true);

const nahab = st.enemies.find((e) => e.cardId === '05149');
st.players.forEach((p) => { p.location = '05141'; p.clues = 2; });
nahab.doom = 1;
r = E.act(st, { type: 'locationAbility' }, st.players[0].id, rng);
eq('献祭场所可移除 1 毁灭', r.ok && nahab.doom === 0, true);
eq('毁灭清零推进第三幕', E.helpers.checkAct(st), true);
eq('第三幕进入 R2', st.pendingResolution && st.pendingResolution.choices.join(','), 'R2');
E.act(st, { type: 'resolve', choice: 'R2' }, st.inv.id, rng);
eq('R2 记录三件纪念品', [st.flags.tcuGilmansJournal, st.flags.tcuKeziahsFormulae, st.flags.tcuWornCrucifix].join(','), 'true,true,true');

st = newGame('oa_05120', ['detective', 'scholar']);
E.helpers.addDoom(st, 4);
eq('议程 1 背面生成布朗', !!st.enemies.find((e) => e.cardId === '05148'), true);
E.helpers.addDoom(st, 6);
eq('议程 2 背面生成那赫卜', !!st.enemies.find((e) => e.cardId === '05149' && e.location === '05132'), true);
E.helpers.addDoom(st, 8);
eq('议程 3 背面把那赫卜放一边', st.enemies.find((e) => e.cardId === '05149').health, 0);
eq('议程 4 以 4 毁灭开始', st.agenda.stage + ':' + st.agenda.doom, '4:4');
E.helpers.addDoom(st, 4);
eq('议程 4 走完进入 R1', st.pendingResolution && st.pendingResolution.choices.join(','), 'R1');
E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng);
eq('R1 记录失败且无纪念品', st.flags.tcuSecretNameFailed + ':' + !!st.flags.tcuGilmansJournal, 'true:false');

/* ---------------- 05161 ---------------- */
console.log('\n05161 恶罪报应');
st = newGame('oa_05161', ['detective', 'scholar']);
eq('恶罪报应已注册', SC('oa_05161').name, '恶罪报应');
eq('顺序 14', SC('oa_05161').order, 14);
eq('11 张双面地点卡', Object.keys(SC('oa_05161').locations).length, 11);
eq('7 张地点在场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).length, 7);
eq('全员在绞刑者溪', st.players.map((p) => p.location).join(','), '05166,05166');
eq('第一幕 3 线索/人', st.act.clues, 6);
eq('四名异教徒放在一边', st.hereticsSetAside.length, 4);
eq('普通与幽灵两个遭遇牌库', !!st.spectralEncounter && st.spectralEncounter.deck.length > 0, true);
eq('第一幕地点不能翻面', (() => { st.inv.location = '05167'; st.inv.actions = 4; return E.act(st, { type: 'locationAbility' }, st.inv.id, rng).ok; })(), false);

st.players.forEach((p) => { p.clues = 3; });
adv = E.act(st, { type: 'advanceAct' }, st.players[0].id, rng);
eq('花 6 线索推进第一幕', adv.ok && st.act.stage === 2, true);
eq('四个关键地点各生成一名异教徒', st.enemies.filter((e) => e.heretic).length, 4);
eq('异教徒生命 = 2 + 2/人', st.enemies.find((e) => e.heretic).health, 6);
eq('异教徒在非 Spectral 地点冷漠', st.enemies.find((e) => e.heretic).aloof, true);
eq('关键地点各加 2 线索', st.locations[st.enemies.find((e) => e.heretic).location].clues >= 2, true);

st.players[0].location = '05167';
eq('第二幕可翻面', (() => { st.inv.location = '05167'; st.inv.actions = 4; return E.act(st, { type: 'locationAbility' }, st.inv.id, rng).ok; })(), true);
eq('翻面后为 Spectral', st.locations['05167'].spectral, true);
eq('同一轮不能重复翻面', (() => { st.inv.location = '05167'; st.inv.actions = 4; return E.act(st, { type: 'locationAbility' }, st.inv.id, rng).ok; })(), false);
st.round += 1;
st.flags.wosFlipRound = {};
eq('下一轮可翻回普通面', (() => { st.inv.location = '05167'; st.inv.actions = 4; return E.act(st, { type: 'locationAbility' }, st.inv.id, rng).ok; })(), true);

E.helpers.addDoom(st, 8);
eq('议程 2 死亡临近', st.agenda.stage + ':' + st.agenda.doom, '2:0');
eq('所有地点翻到 Spectral 面', st.locations['05168'].spectral, true);
eq('幽灵看守者入场', !!st.enemies.find((e) => e.cardId === '05086' && e.location === '05166'), true);
eq('第三幕地点不能翻面', (() => { st.inv.location = '05166'; st.inv.actions = 4; return E.act(st, { type: 'locationAbility' }, st.inv.id, rng).ok; })(), false);

st.inv.location = '05173';
st.locations['05173'].clues = 0;
st.locations['05173'].spectral = true;
st.inv.stats.combat = 20;
st.inv.actions = 4;
const here = E.helpers.spawnEnemy(st, 'e05178a', '05173');
here.heretic = true; here.storyId = '05178b'; here.health = 1; here.healthMax = 1; here.aloof = false;
r = E.act(st, { type: 'fight', enemy: here.id }, st.inv.id, rng);
eq('击败异教徒进入未竟之事', r.ok && (st.inv.threats || []).some((t) => t.type === 'wosBusiness'), true);
const business = (st.inv.threats || []).find((t) => t.type === 'wosBusiness');
st.inv.stats.int = 20;
r = E.act(st, { type: 'resolveThreat', index: business.id }, st.inv.id, rng);
eq('在无线索的地窖放逐未竟之事', r.ok, true);
eq('胜利展示区 +1', (st.victoryDisplay || []).filter((v) => v.source === 'wosStory').length >= 1, true);
eq('未竟之事离开威胁区', (st.inv.threats || []).filter((t) => t.type === 'wosBusiness').length, 0);

st.enemies = (st.enemies || []).filter((e) => !e.heretic);
st.inv.threats = [{ id: 99, cardId: '05178d', storyId: '05178d', sourceEnemyId: '05178c', type: 'wosBusiness', location: '05169', penalty: 'damage' }];
E.helpers.runEncounterEffect('wosBane', st, { name: '祸害生者' }, rng, st.inv);
E.act(st, { type: 'choose', choice: 'unfinished' }, st.inv.id, rng);
const flipped = (st.enemies || []).find((e) => e.storyId === '05178d');
eq('祸害生者翻回正确的异教徒', !!flipped && flipped.cardId, '05178c');
eq('翻回的异教徒在未竟之事地点', flipped.location, '05169');
ok('翻回的异教徒只有半血', flipped.health < flipped.maxHealth, flipped.health + '/' + flipped.maxHealth);

st.enemies = [];
st.inv.location = '05173'; st.inv.clues = 2; st.inv.stats.will = 20; st.inv.stats.combat = 20;
st.locations['05173'].spectral = true;
const webEnemy = E.helpers.spawnEnemy(st, 'e05178a', '05173');
webEnemy.health = 10; webEnemy.maxHealth = 10; webEnemy.aloof = false;
st.storyAssets = [{ key: 'wosSpectralWeb', cardId: '05177', name: '幽灵迷网', controller: st.inv.id, location: '05173' }];
st.chaos = ['0'];
const webAb = SC('oa_05161').storyAbilityFor(st, st.storyAssets[0], st.inv);
eq('幽灵迷网可攻击灵怪', webAb.can(), null);
webAb.use();
eq('幽灵迷网选择线索数', st.pendingChoice && st.pendingChoice.id, 'wosWebX');
E.act(st, { type: 'choose', choice: '2' }, st.inv.id, rng);
eq('幽灵迷网花掉 2 线索', st.inv.clues, 0);
eq('幽灵迷网造成 2 伤害', webEnemy.health, 8);

st.enemies = [];
st.inv.location = '05173'; st.inv.damage = 0; st.inv.horror = 0; st.inv.defeated = false;
const wosJ = E.helpers.spawnEnemy(st, 'e05178a', '05173');
wosJ.storyId = '05178j'; wosJ.health = 4; wosJ.damage = 2; wosJ.horror = 2;
SC('oa_05161').parleyClue(st, { enemy: wosJ, inv: st.inv });
eq('05178j 立即攻击造成伤害', st.inv.damage, 2);
eq('05178j 立即攻击造成恐惧', st.inv.horror, 2);
eq('05178j 立即攻击标记已消费', wosJ.attackNow, false);
st.enemies = [];

st.phase = 'mythos'; st.inv.location = '05168';
const baseWill = st.inv.stats.will;
eq('废弃教堂神话阶段技能 -1', E.helpers.totalStat(st, st.inv, 'will'), baseWill - 1);
st.phase = 'investigation';
eq('废弃教堂非神话阶段无惩罚', E.helpers.totalStat(st, st.inv, 'will'), baseWill);
const ghost = E.helpers.spawnEnemy(st, 'e05178a', '05167');
eq('闹鬼田野幽灵恐惧 +1', SC('oa_05161').enemyBonus(st, ghost, 'enemyHorrorBonus'), 1);

st.victoryDisplay = (st.victoryDisplay || []).concat([{ id: '05178d', source: 'wosStory' }, { id: '05178f', source: 'wosStory' }, { id: '05178h', source: 'wosStory' }]);
E.helpers.checkAct(st);
eq('4 张未竟之事推进 R1', st.pendingResolution && st.pendingResolution.choices.join(','), 'R1');
E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng);
eq('R1 记录玉米壳娃娃', st.flags.tcuCornHuskDoll, true);

st = newGame('oa_05161', ['detective', 'scholar']);
st.agenda.stage = 2;
st.agenda.max = 7;
st.agenda.doom = 6;
E.helpers.addDoom(st, 1);
eq('议程 2 结束进入 R2', st.pendingResolution && st.pendingResolution.choices.join(','), 'R2');

console.log('\n05197 崇高利益');
eq('崇高利益已注册', !!SC('oa_05197'), true);
eq('顺序 / 第五章', SC('oa_05197').order, 15);
st = newGame('oa_05197', ['detective', 'scholar']);
eq('双人局从会所大门开始', st.inv.location, '05204');
eq('局外人第一幕 2/人 = 4 线索', st.act.clues, 4);
eq('局外人使用大厅 05207 与酒窖 05209', Object.keys(st.locations).filter((id) => ['05207', '05209'].includes(id) && st.locations[id].inPlay !== false).join(','), '05207,05209');
eq('大厅与酒窖初始封闭', st.locations['05207'].sealed && st.locations['05209'].sealed, true);
eq('四把钥匙留在世上的总数', (st.keys || []).length, 4);
eq('局外人开局钥匙都在一边', st.keys.every((k) => !k.location && !k.holder), true);
eq('古神钥匙不在金库', (st.keys.find((k) => k.key === 'elder_thing') || {}).location !== '05211', true);

eq('封闭的大厅不能直接进入', E.act(st, { type: 'move', to: '05207' }, st.inv.id, rng).ok, false);
let ab = E.act(st, { type: 'locationAbility' }, st.inv.id, rng);
eq('大门试探入口打开选择', ab.ok && st.pendingChoice && st.pendingChoice.id, 'fggGateEntry');
E.act(st, { type: 'choose', choice: 'lobby' }, st.inv.id, rng);
eq('谈判后大厅打开', st.locations['05207'].sealed, false);
eq('谈判后前厅放下一把钥匙', !!st.keys.find((k) => k.location === '05207'), true);

st = newGame('oa_05197', ['detective', 'scholar'], { tcuLodgeMembers: true });
eq('会所成员第一幕 3/人 = 6 线索', st.act.clues, 6);
eq('会所成员使用 05200', st.act.cardId, '05200');
eq('会所成员使用大厅 05206 与酒窖 05208', Object.keys(st.locations).filter((id) => ['05206', '05208'].includes(id) && st.locations[id].inPlay !== false).join(','), '05206,05208');
eq('会所成员大厅不封闭', !!st.locations['05206'].sealed, false);
eq('会所成员前厅有钥匙', !!st.keys.find((k) => k.location === '05206'), true);
eq('会所成员地窖有钥匙', !!st.keys.find((k) => k.location === '05208'), true);
eq('会所成员内圣所没有钥匙', !!st.keys.find((k) => k.location === '05216'), false);

st.inv.actions = 3;
E.act(st, { type: 'move', to: '05206' }, st.inv.id, rng);
E.act(st, { type: 'move', to: '05210' }, st.inv.id, rng);
eq('休息室揭示后金库与藏书室入场', st.locations['05211'].inPlay && st.locations['05212'].inPlay, true);
eq('奥古斯特带着一把钥匙在场', (st.storyAssets || []).some((sa) => sa.key === 'fggAugust'), true);
const loungeKey = st.keys.find((k) => k.requiresStory === '奥古斯特·林德奎斯特');
st.locations['05210'].clues = 50;
st.locations['05210'].revealed = true;
st.inv.location = '05210';
st.players.forEach((p) => { p.location = '05210'; p.clues = 2; });
st.inv.actions = 3;
ab = E.act(st, { type: 'locationAbility' }, st.inv.id, rng);
eq('奥古斯特谈判成功取得钥匙', ab.ok && loungeKey.holder, st.inv.id);
eq('奥古斯特要求选择代价', st.pendingChoice && st.pendingChoice.id, 'fggAugustCost');
E.act(st, { type: 'choose', choice: 'horror' }, st.inv.id, rng);

st = newGame('oa_05197', ['detective', 'scholar']);
st.players.forEach((p) => { p.clues = 3; });
adv = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('第一幕花费 4 线索推进', adv.ok && st.act.stage, 2);
eq('内森·威克带谜匣出现', !!st.enemies.find((e) => e.cardId === '05217' && e.health > 0), true);
eq('谜匣在内森身上', (st.storyAssets.find((sa) => sa.key === 'fggPuzzleBox') || {}).enemyId != null, true);
st.inv.location = '05216';
st.inv.stats.combat = 20; st.inv.actions = 4;
const nathan = st.enemies.find((e) => e.cardId === '05217');
nathan.health = 1;
E.act(st, { type: 'fight', enemy: nathan.id }, st.inv.id, rng);
eq('击败内森推进第二幕', st.act.stage, 3);
eq('谜匣转交调查员', (st.storyAssets.find((sa) => sa.key === 'fggPuzzleBox') || {}).controller, st.inv.id);

st.keys.forEach((k, i) => { k.holder = st.players[i % 2].id; k.location = null; });
st.players.forEach((p) => { p.location = '05216'; });
E.helpers.checkAct(st);
eq('四把钥匙与谜匣同地推进结局', st.pendingResolution && st.pendingResolution.choices.join(','), 'R2');
E.act(st, { type: 'resolve', choice: 'R2' }, st.inv.id, rng);
eq('R2 记录谜匣故事资产', st.flags.tcuPuzzleBoxStory, true);

st = newGame('oa_05197', ['detective', 'scholar']);
st.agenda.stage = 2;
st.agenda.max = 10;
st.agenda.doom = 9;
E.helpers.addDoom(st, 1);
eq('议程 2 终点生成召唤兽', !!st.enemies.find((e) => e.cardId === '05220' && e.health > 0), true);
eq('谜匣被移出游戏', (st.storyAssets || []).every((sa) => sa.key !== 'fggPuzzleBox'), true);
st.inv.location = st.enemies.find((e) => e.cardId === '05220').location;
st.inv.stats.combat = 30; st.inv.actions = 4;
st.enemies.find((e) => e.cardId === '05220').health = 1;
E.act(st, { type: 'fight', enemy: st.enemies.find((e) => e.cardId === '05220').id }, st.inv.id, rng);
eq('击败召唤兽进入 R3', st.pendingResolution && st.pendingResolution.choices.join(','), 'R3');

console.log('\n05238 聚合幻灭');
eq('聚合幻灭已注册', !!SC('oa_05238'), true);
eq('顺序 / 第六章', SC('oa_05238').order, 16);
st = newGame('oa_05238', ['detective', 'scholar']);
eq('双人局从米斯卡塔尼克河开始', st.inv.location, '05249');
eq('随机两处无人岛入场', Object.keys(st.locations).filter((id) => /^0525[1-6]$/.test(id) && st.locations[id].inPlay !== false).length, 2);
eq('会所路线第一幕 3/人 = 6 线索', st.act.clues, 6);
eq('默认路线为会所', st.flags.uadActV1, true);
eq('默认火盆未点燃', st.locations['05250'].brazier, false);

st = newGame('oa_05238', ['detective', 'scholar'], { tcuSidedWithCoven: true });
eq('女巫路线初始火盆点燃', st.locations['05250'].brazier, true);
eq('女巫路线使用破碎仪式', st.flags.uadActBroken, true);

st = newGame('oa_05238', ['detective', 'scholar'], { tcuSidedWithCoven: true, tcuInnerCircle: true, tcuDeceivingLodge: true });
eq('女巫路线第二版标记', st.flags.uadActV2, true);
st = newGame('oa_05238', ['detective', 'scholar'], { tcuSidedWithCoven: true, tcuDeceivingLodge: true, tcuHidCoven: true });
eq('女巫路线第三版标记', st.flags.uadActV3, true);
st = newGame('oa_05238', ['detective', 'scholar'], { tcuSidedWithCoven: true });
eq('女巫路线第四版标记', st.flags.uadActV4, true);

st = newGame('oa_05238', ['detective', 'scholar']);
st.players.forEach((p) => { p.clues = 3; });
adv = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('第一幕推进到第二幕', st.act.stage, 2);
eq('每名调查员被送到新的无人岛', st.players.every((p) => /^0525[1-6]$/.test(p.location)), true);
eq('第二幕不能离开面前地点', E.act(st, { type: 'move', to: st.locations[st.inv.location].links[0] }, st.inv.id, rng).ok, false);
st.players.forEach((p) => { p.clues = 2; });
adv = E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('第二幕推进到第三幕', st.act.stage, 3);
eq('第三幕揭示幽魂陷阱', st.locations['05257'].inPlay, true);
eq('守望者在河上出现', !!st.enemies.find((e) => e.cardId === '05086' && e.location === '05249'), true);
Object.keys(st.locations).filter((id) => /^0525[1-6]$/.test(id) && st.locations[id].inPlay !== false).forEach((id) => {
  st.locations[id].revealed = true;
  st.locations[id].brazier = true;
});
E.helpers.checkAct(st);
eq('所有火盆点燃推进第四幕', st.act.stage, 4);
st.locations['05257'].brazier = true;
const trap = st.locations['05257'];
const watcher = st.enemies.find((e) => e.cardId === '05086');
watcher.location = '05257'; watcher.health = 1; watcher.engaged = false; watcher.engagedWith = [];
st.inv.location = '05257'; st.inv.stats.combat = 20; st.inv.actions = 4;
E.act(st, { type: 'fight', enemy: watcher.id }, st.inv.id, rng);
eq('在点燃的陷阱击败守望者进入 R1', st.pendingResolution && st.pendingResolution.choices.join(','), 'R1');
eq('守望者没有真正离场', watcher.health > 0, true);
E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng);
eq('R1 记录会所束缚守望者', st.flags.uadWatcherBound, true);

st = newGame('oa_05238', ['detective', 'scholar'], { tcuSidedWithCoven: true });
st.act.stage = 4;
st.locations['05257'].inPlay = true; st.locations['05257'].revealed = true; st.locations['05257'].brazier = false;
const w4 = E.helpers.spawnEnemy(st, 'e05086', '05257');
w4.health = 1; w4.engaged = false; w4.engagedWith = [];
st.inv.location = '05257'; st.inv.stats.combat = 20; st.inv.actions = 4; st.chaos = ['0'];
E.act(st, { type: 'fight', enemy: w4.id }, st.inv.id, rng);
eq('熄灭的陷阱击败守望者进入 R4', st.pendingResolution && st.pendingResolution.choices.join(','), 'R4');
E.act(st, { type: 'resolve', choice: 'R4' }, st.inv.id, rng);
eq('R4 记录女巫赢得仪式', st.flags.uadCovenWon, true);

st = newGame('oa_05238', ['detective', 'scholar']);
st.agenda.stage = 2;
st.agenda.max = 10;
st.agenda.doom = 9;
E.helpers.addDoom(st, 1);
eq('议程 2 结束进入 R5', st.pendingResolution && st.pendingResolution.choices.join(','), 'R5');

/* ---------------- 05284 混沌魔掌 ---------------- */
console.log('\n05284 混沌魔掌');
eq('混沌魔掌已注册', !!SC('oa_05284'), true);
eq('顺序 17 / 下一章待接', SC('oa_05284').order + ':' + SC('oa_05284').next, '17:null');
st = newGame('oa_05284', ['detective', 'scholar']);
eq('混沌魔掌遭遇牌库 22 张', st.encounter.deck.length, 22);
eq('8 张地点在场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).length, 8);
eq('8 张替换地点放在一边', (st.flags.chaosSetAside || []).length, 8);
eq('双人局初始 4 个裂口', Object.keys(st.locations).reduce((n, id) => n + (Number(st.locations[id].breaches) || 0), 0), 4);
eq('第一幕 3/人 = 6 线索', st.act.clues, 6);
eq('默认安妮特路线第一幕', st.act.cardId, '05286a');
eq('安妮特生成在绞刑者山丘', st.enemies.find((e) => e.cardId === '05286b').location, st.flags.chaosActiveIds.HH);
eq('每人从南城区开始', st.players.every((p) => p.location === st.flags.chaosActiveIds.SS), true);
eq('南城区与法兰西山相连', st.locations[st.flags.chaosActiveIds.SS].links.indexOf(st.flags.chaosActiveIds.FH) >= 0, true);

const fh = st.flags.chaosActiveIds.FH;
st.locations[fh].breaches = 3;
st.inv.hand = [{ name: '两张意志图标', icons: { will: 2 } }];
let chAb = SC('oa_05284').locationAbilityFor(st, st.locations[fh], st.inv);
chAb.use(st, st.inv, st.locations[fh], rng);
eq('弃牌行动进入手牌选择', st.pendingChoice && st.pendingChoice.id, 'chaosDiscard:' + fh + ':will');
E.act(st, { type: 'choose', choice: '0' }, st.inv.id, rng);
eq('弃 1 张 2 意志图标手牌移动 3 裂口', st.act.breaches, 3);
eq('法兰西山裂口清空', st.locations[fh].breaches, 0);

const beforeClues = Object.keys(st.locations).reduce((n, id) => n + (Number(st.locations[id].clues) || 0), 0);
st.inv.actions = 3;
E.act(st, { type: 'actAbility' }, st.inv.id, rng);
eq('快速移除 3 场景裂口', st.act.breaches, 0);
eq('随机地点获得 1 线索', Object.keys(st.locations).reduce((n, id) => n + (Number(st.locations[id].clues) || 0), 0), beforeClues + 1);

const ss = st.flags.chaosActiveIds.SS;
st.locations[ss].breaches = 3;
st.locations[ss].doom = 0;
E.helpers.runEncounterEffect('chaosToil', st, { name: '不惮辛劳不惮烦' }, rng, st.inv);
eq('险境二选一', st.pendingChoice && st.pendingChoice.id, 'chaosToil');
E.act(st, { type: 'choose', choice: 'incursion' }, st.inv.id, rng);
eq('入侵清空 3 裂口', st.locations[ss].breaches, 0);
eq('入侵在该地点放 1 毁灭', st.locations[ss].doom, 1);
eq('入侵向连接地点扩散', st.locations[ss].links.every((id) => (Number(st.locations[id].breaches) || 0) >= 1), true);

E.helpers.runEncounterEffect('chaosGateway', st, { name: '原初之门' }, rng, st.inv);
const gate = Object.keys(st.locations).find((id) => st.locations[id].gateway);
eq('原初之门附属随机地点', !!gate, true);
eq('原初之门地点恰好 3 裂口', st.locations[gate].breaches, 3);
eq('原初之门地点文本空白', st.locations[gate].blankText, true);
st.inv.location = gate; st.inv.stats.int = 20;
chAb = SC('oa_05284').locationAbilityFor(st, st.locations[gate], st.inv);
chAb.use(st, st.inv, st.locations[gate], rng);
eq('关闭原初之门', st.locations[gate].gateway, false);
eq('关门后印刷文本恢复', st.locations[gate].blankText, false);

const encounterBefore = st.encounter.discard.length;
E.helpers.runEncounterEffect('chaosTerror', st, { name: '释放的恐惧' }, rng, st.inv);
eq('释放的恐惧结算后继续', st.encounter.discard.length, encounterBefore);
eq('释放的恐惧按毁灭+裂口计算', st.inv.damage + st.inv.horror > 0, true);

const most = st.flags.chaosActiveIds.SS;
Object.keys(st.locations).forEach((id) => { if (st.locations[id].inPlay !== false) st.locations[id].breaches = 0; });
st.locations[most].breaches = 3;
E.helpers.spawnEnemy(st, 'e05309', most);
const enf = st.enemies.find((e) => e.cardId === '05309');
eq('秘社打手生成在裂口最多地点', enf.location, most);
eq('秘社打手使该地点文本空白', st.locations[most].blankText, true);
const least = Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false)
  .sort((a, b) => (st.locations[a].breaches || 0) - (st.locations[b].breaches || 0))[0];
const leastBefore = st.locations[least].breaches;
E.helpers.spawnEnemy(st, 'e05311', st.flags.chaosActiveIds.SS);
const wit = st.enemies.find((e) => e.cardId === '05311');
eq('混沌见证者生成在裂口最少地点', wit.location, least);
eq('见证者入场再放 1 裂口', st.locations[least].breaches >= leastBefore + 1, true);

st.players.forEach((p) => { p.clues = 3; });
st.act.breaches = 2;
E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('第一幕推进第二幕', st.act.stage, 2);
eq('第二幕保留场景裂口', st.act.breaches, 2);
const anette = st.enemies.find((e) => e.cardId === '05286b');
st.inv.location = anette.location; anette.health = 1; anette.engaged = true; anette.engagedWith = [st.inv.id];
anette.alert = false; anette.retaliate = false; st.inv.stats.combat = 20; st.inv.actions = 4;
E.act(st, { type: 'fight', enemy: anette.id }, st.inv.id, rng);
eq('击败安妮特进入 R1', st.pendingResolution && st.pendingResolution.choices.join(','), 'R1');
E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng);
eq('R1 记录安妮特已被击败', st.flags.chaosAnetteDefeated, true);

st = newGame('oa_05284', ['detective', 'scholar'], { tcuCarlAscended: true });
eq('桑福德路线第一幕版本二', st.act.cardId, '05288a');
eq('桑福德生成在银暮秘社', st.enemies.find((e) => e.cardId === '05288b').location, st.flags.chaosActiveIds.ST);
eq('桑福德路线绞刑者山丘为谜团版', st.flags.chaosActiveIds.HH, '05304');
eq('桑福德路线银暮秘社为终局版', st.flags.chaosActiveIds.ST, '05305');
eq('南教堂可撤退', SC('oa_05284').resignAt.join(',') === '05298,05299', true);
st.players.forEach((p) => { p.clues = 3; });
E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('桑福德路线第二幕', st.act.cardId, '05289');
const carl = st.enemies.find((e) => e.cardId === '05288b');
st.inv.location = carl.location; carl.health = 1; carl.engaged = true; carl.engagedWith = [st.inv.id];
carl.retaliate = false; st.inv.stats.combat = 20; st.inv.actions = 4;
E.act(st, { type: 'fight', enemy: carl.id }, st.inv.id, rng);
eq('击败桑福德进入 R2', st.pendingResolution && st.pendingResolution.choices.join(','), 'R2');
E.act(st, { type: 'resolve', choice: 'R2' }, st.inv.id, rng);
eq('R2 记录桑福德已被击败', st.flags.chaosCarlDefeated, true);

/* ---------------- 05325 黑色王座 ---------------- */
console.log('\n05325 黑色王座');
eq('黑色王座已注册', !!SC('oa_05325'), true);
eq('顺序 18 / 终章', SC('oa_05325').order + ':' + SC('oa_05325').next, '18:null');
st = newGame('oa_05325', ['detective', 'scholar']);
eq('起点宇宙入口', st.inv.location, '05332');
eq('宇宙入口轮末补齐 3 线索', (st.locations['05332'].clues = 0, SC('oa_05325').hooks.roundEnd(st), st.locations['05332'].clues), 3);
eq('Cosmos 牌库剩余 4 张', st.flags.bbtCosmos.length, 4);
eq('第一幕 1/人 = 2 线索', st.act.clues, 2);
eq('宇宙入口与隐藏宫殿相连', st.locations['05332'].links.indexOf('05333') >= 0, true);
eq('空无空间不是地点', Object.keys(st.locations).filter((id) => st.locations[id].empty).length, 6);
st.players.forEach((p) => { p.location = '05333'; });
st.players[0].clues = 2;
E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('第一幕推进到古神宫廷', st.act.stage, 2);
eq('第二幕目标在古神宫廷', st.locations['05334'].inPlay, true);
eq('幸存者抵达古神宫廷', st.players.every((p) => p.location === '05334'), true);
eq('隐藏宫殿已离场', st.locations['05333'].inPlay, false);
eq('宇宙入口从游戏中移除', st.locations['05332'].inPlay, false);
st.players.forEach((p) => { p.location = '05334'; });
st.players[0].clues = 4;
E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('第二幕推进到黑色王座', st.act.stage, 3);
eq('黑色王座在场', st.locations['05335'].inPlay, true);
eq('第三幕无线索', st.act.clues, 0);
eq('幸存者在黑色王座', st.players.every((p) => p.location === '05335'), true);

st = newGame('oa_05325', ['detective', 'scholar'], { tcuRejectedFate: true, tcuMementoShadow: true });
st.act.stage = 3; st.act.cardId = '05331';
st.flags.bbtR3 = true;
st.locations['05335'].inPlay = true; st.locations['05335'].clues = 0;
st.players.forEach((p) => { p.location = '05335'; });
E.helpers.checkAct(st);
eq('拒绝命运 + 撕裂暗影进入 R3', st.pendingResolution && st.pendingResolution.choices.join(','), 'R3');
E.act(st, { type: 'resolve', choice: 'R3' }, st.inv.id, rng);
eq('R3 赢得战役', st.flags.bbtCampaignWon, true);

st = newGame('oa_05325', ['detective', 'scholar']);
st.flags.bbtDoom = 9;
E.helpers.runEncounterEffect('bbtBargain', st, { name: '低声的契约' }, rng, st.inv);
E.act(st, { type: 'choose', choice: 'doom' }, st.inv.id, rng);
eq('阿撒托斯 10 毁灭进入 R1', st.pendingResolution && st.pendingResolution.choices.join(','), 'R1');
E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng);
eq('R1 战役失败', st.flags.bbtCampaignLost, true);

st = newGame('oa_05325', ['detective', 'scholar']);
eq('黑色王座遭遇牌库 31 张', st.encounter.deck.length, 31);
st = newGame('oa_05325', ['detective', 'scholar'], { tcuPathWinds: 5 });
eq('Path Winds 5 写入场景资源', st.flags.bbtResources, 5);
eq('Path Winds 5 可在重开时保留', st.flags.tcuPathWinds, 5);
E.helpers.spawnEnemy(st, 'e05341', st.inv.location);
const md = st.enemies.find((e) => e.cardId === '05341');
eq('无意识舞者是猎手', md.hunter, true);
eq('盲目舞者生成在虚空格子', st.locations[md.location].empty, true);
eq('盲目舞者离开生成地点', md.location !== st.inv.location, true);

st.flags.bbtResources = 1;
Object.keys(st.locations).forEach((id) => {
  const L = st.locations[id];
  if (L && L.empty && ((L.gx === 1 && L.gy === 2) || (L.gx === 0 && L.gy === 2))) delete st.locations[id];
});
const pathLoc = st.locations['05340'];
pathLoc.inPlay = true; pathLoc.revealed = true; pathLoc.gx = 1; pathLoc.gy = 2;
const pathAb = E.SCENARIOS['oa_05325'].locationAbilityFor(st, pathLoc, st.inv);
eq('虚空之路可以移动', pathAb.can(st, st.inv, pathLoc), null);
pathAb.use(st, st.inv, pathLoc);
eq('虚空之路选择相邻空格', st.pendingChoice.id, 'bbtPathwayMove');
E.act(st, { type: 'choose', choice: '0,2' }, st.inv.id, rng);
eq('虚空之路真正移动', pathLoc.gx + ',' + pathLoc.gy, '0,2');
eq('虚空之路仍在场', pathLoc.inPlay, true);
eq('虚空之路是虚空地点', pathLoc.void, true);
eq('原位置留下虚空格子', !!(st.locations['bbtE1_2'] && st.locations['bbtE1_2'].empty), true);

st.flags.bbtResources = 2;
delete st.locations['bbtE0_1'];
const flight = st.locations['05337'];
flight.inPlay = true; flight.revealed = true; flight.gx = 0; flight.gy = 1;
const flightAb = E.SCENARIOS['oa_05325'].locationAbilityFor(st, flight, st.inv);
flightAb.use(st, st.inv, flight);
eq('飞入湮灭实际向上移动', flight.gx + ',' + flight.gy, '0,0');
eq('飞入湮灭原位置留下虚空格子', !!(st.locations['bbtE0_1'] && st.locations['bbtE0_1'].empty), true);

const stInfinity = newGame('oa_05325', ['detective', 'scholar']);
stInfinity.flags.bbtResources = 1;
const infinity = stInfinity.locations['05338'];
infinity.inPlay = true; infinity.revealed = true; infinity.gx = 0; infinity.gy = 0;
const infinityAb = E.SCENARIOS['oa_05325'].locationAbilityFor(stInfinity, infinity, stInfinity.inv);
eq('无尽黑暗可以向下移动', infinityAb.can(stInfinity, stInfinity.inv, infinity), null);
infinityAb.use(stInfinity, stInfinity.inv, infinity);
eq('无尽黑暗实际向下移动', infinity.gx + ',' + infinity.gy, '0,1');
eq('无尽黑暗原位置留下虚空格子', !!(stInfinity.locations['bbtE0_0'] && stInfinity.locations['bbtE0_0'].empty), true);

st.flags.bbtResources = 1;
delete st.locations['bbtE1_2'];
const gateLoc = st.locations['05339'];
gateLoc.inPlay = true; gateLoc.revealed = true; gateLoc.gx = 1; gateLoc.gy = 2;
st.players.forEach((p) => { p.location = '05339'; });
const gateAb = E.SCENARIOS['oa_05325'].locationAbilityFor(st, gateLoc, st.inv);
eq('宇宙门扉可以移动调查员', gateAb.can(st, st.inv, gateLoc), null);
gateAb.use(st, st.inv, gateLoc);
eq('宇宙门扉选择目标', st.pendingChoice && st.pendingChoice.id, 'bbtGateMove');
eq('宇宙门扉调查员在门扉', st.players.map((p) => p.location).join(','), '05339,05339');
E.act(st, { type: 'choose', choice: '05340' }, st.inv.id, rng);
eq('宇宙门扉选择被接受', st.pendingChoice && st.pendingChoice.id, 'bbtGateWho');
eq('宇宙门扉资源已支付', st.flags.bbtResources, 0);
E.act(st, { type: 'choose', choice: st.inv.id }, st.inv.id, rng);
eq('宇宙门扉移动任意数量', st.players.map((p) => p.location).join(','), '05340,05339');
eq('宇宙门扉可留下看守者', st.pendingChoice.options.map((o) => o.key).join(','), 'scholar,done');
E.act(st, { type: 'choose', choice: 'done' }, st.inv.id, rng);
eq('宇宙门扉完成选择', st.pendingChoice, null);
st.flags.bbtDoom = 2;
st.inv.resources = 1; st.inv.hand = [{ name: '手牌' }];
E.helpers.runEncounterEffect('bbtDarkness', st, { name: '黑暗世界' }, rng, st.inv);
eq('黑暗世界逐项选择', st.pendingChoice && st.pendingChoice.id, 'bbtDarkness');
eq('黑暗世界选项含资源与手牌', st.pendingChoice.options.map((o) => o.key).join(','), 'res,hand,horror,damage');
E.act(st, { type: 'choose', choice: 'res' }, st.inv.id, rng);
eq('黑暗世界失去资源后继续', st.pendingChoice && st.pendingChoice.id, 'bbtDarkness');
eq('黑暗世界剩余 1 项', st.flags.bbtDarknessLeft, 1);
E.act(st, { type: 'choose', choice: 'hand' }, st.inv.id, rng);
eq('黑暗世界逐项付出代价', st.inv.resources, 0);
eq('黑暗世界弃掉手牌', st.inv.hand.length, 0);
eq('黑暗世界结算完毕', st.pendingChoice, null);

st = newGame('oa_05325', ['detective', 'scholar']);
st.flags.bbtDoom = 0;
st.pendingChoice = { id: 'bbtUltimate3', inv: st.inv.id, invName: st.inv.name, title: '三张终极混沌', options: [{ key: 'doom', label: '放毁灭' }, { key: 'attack', label: '攻击' }] };
E.act(st, { type: 'choose', choice: 'doom' }, st.inv.id, rng);
eq('三张终极混沌可放毁灭', st.flags.bbtDoom, 1);

st = newGame('oa_05325', ['detective', 'scholar']);
const piper = E.helpers.spawnEnemy(st, 'e05088', st.inv.location);
piper.engaged = false; piper.engagedWith = [];
st.players.forEach((p) => { p.location = st.inv.location; });
E.SCENARIOS['oa_05325'].hooks.enemyPhaseEnd(st);
eq('吹笛手攻击未交战调查员恐惧', st.players.map((p) => p.horror).join(','), '2,2');
eq('吹笛手攻击未交战调查员伤害', st.players.map((p) => p.damage).join(','), '3,3');

st = newGame('oa_05325', ['detective', 'scholar']);
const md2 = E.helpers.spawnEnemy(st, 'e05341', 'bbtE0_0');
md2.engaged = false; md2.engagedWith = []; md2.location = 'bbtE1_0';
st.flags.bbtHunterStart = {}; st.flags.bbtHunterStart[md2.id] = 'bbtE0_0';
const mdBefore = md2.location;
E.SCENARIOS['oa_05325'].hooks.enemyPhaseEnd(st);
eq('盲目舞者进入虚空后再追猎', md2.location !== mdBefore, true);

console.log('\nTCU 全九章: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);

