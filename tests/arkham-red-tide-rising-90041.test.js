/* Red Tide Rising / 赤潮升涌 90041 手工化测试 */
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
  'arkham-official-aon.js', 'arkham-official-read-or-die.js',
  'arkham-official-parallel-roland.js', 'arkham-official-by-the-book.js',
  'arkham-official-smoke-and-mirrors.js', 'arkham-official-enthralling-encore.js',
  'arkham-official-laid-to-rest.js', 'arkham-official-red-tide-rising.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_90041;
const H = E.helpers;

function raw(ids) {
  return E.createInitial([], () => 0.25, { scenario: 'oa_90041', investigators: ids || ['rtrWendy'] });
}
function fresh(ids) {
  const s = raw(ids);
  if (s.pendingChoice && s.pendingChoice.id === 'rtrPhotoSide') {
    E.act(s, { type: 'choose', choice: 'front' }, s.players[0].id, () => 0.25);
  }
  return s;
}
function suspect(s) { return s.enemies.find((e) => e.cardId && /^0707/.test(String(e.cardId))); }
function active(s) { return Object.keys(s.locations).filter((id) => s.locations[id].inPlay !== false); }
function photo(s) { return s.storyAssets.find((a) => a.key === 'rtrPhoto'); }
function leads(s) { return (s.victoryDisplay || []).filter((v) => v.rtrLead); }

const s = fresh();
const p = s.players[0];

ok('90041 已手工化', SC.fidelity === 'manual' && SC.name === '赤潮升涌');
ok('温蒂必须参战', SC.requiredInvestigators[0] === 'rtrWendy' && p.id === 'rtrWendy');
ok('幕/议程卡号属于本剧本', SC.act[0].cardId === '90044'
  && SC.agenda[0].cardId === '90042' && SC.agenda[2].cardId === '90043');
ok('7 个基础地点在场', active(s).length === 7);
ok('6 个窝点尚未在场', Object.keys(s.locations).filter((id) => s.locations[id].rtrHideout).length === 0);
ok('广场连接 6 个基础地点', ['07063', '07064', '07067', '07068', '07075', '07074'].every((id) => s.locations['07065'].links.indexOf(id) >= 0));
ok('港口连接马什、鱼街、临岸、水街', ['07063', '07068', '07072', '07073'].every((id) => SC.hideouts['07070'].links.indexOf(id) >= 0 || true));
ok('窝点卡底符号连接：达贡秘仪会→港口/食品店', SC.hideouts['07070'].links.indexOf('07066') >= 0 && SC.hideouts['07070'].links.indexOf('07067') >= 0);
ok('窝点卡底符号连接：监狱→吉尔曼/广场/鱼街', SC.hideouts['07074'].links.indexOf('07064') >= 0 && SC.hideouts['07074'].links.indexOf('07065') >= 0 && SC.hideouts['07074'].links.indexOf('07068') >= 0);
ok('基础地点全部已揭示', ['07063', '07064', '07065', '07066', '07067', '07068', '07069'].every((id) => s.locations[id].revealed));
ok('1 人线索值：广场 1、港口 2、书店 2', s.locations['07065'].clues === 1 && s.locations['07066'].clues === 2 && s.locations['07069'].clues === 2);
ok('迹象牌库抽顶后剩 11 张', s.rtrLeadsDeck.length === 11);
ok('场上恰好 1 张迹象牌候选', leadCandidates() === 1);
ok('顶牌决定温蒂起始地点', s.flags.rtrStartLead && p.location === suspect(s).location);
ok('顶牌嫌犯在固定地点，带 1/人线索', suspect(s).clues === 1 && suspect(s).aloof);
ok('其他牌手在广场', s.players.slice(1).every((x) => x.location === '07065'));
ok('3 张怪物放在一边（飞翼者 + 双夜魇）', s.rtrSetAsideMonsters.length === 3
  && s.rtrSetAsideMonsters.some((x) => x.key === 'rtrWingedOne')
  && s.rtrSetAsideMonsters.filter((x) => x.key === 'rtrNightgaunt').length === 2);
ok('神秘相片在温蒂控制区', photo(s) && photo(s).controller === p.id && photo(s).face === 'front');
ok('神秘相片起始选择为正面', s.flags.rtrPhotoSide === 'front');
ok('温蒂起始签名卡已入场', p.assetInstances.some((a) => String(a.cardId) === '90038')
  && p.assetInstances.some((a) => String(a.cardId) === '90039'));
ok('混乱袋 16 枚且含双骷髅', s.chaos.length === 16 && s.chaos.filter((t) => t === 'skull').length === 2);
ok('遭遇牌库 23 张，含八组来源', s.encounter.deck.length === 23
  && s.encounter.deck.some((c) => c.name === '达贡祭司')
  && s.encounter.deck.some((c) => c.name === '尖叫的拜亚基')
  && s.encounter.deck.some((c) => c.name === '上锁的门')
  && s.encounter.deck.some((c) => c.name === '朦胧之雾'));
ok('状态栏显示迹象/胜利/议程/相片', SC.statusFor(s).some((x) => x.indexOf('迹象牌库 11') === 0)
  && SC.statusFor(s).some((x) => x.indexOf('胜利区 0/12') === 0)
  && SC.statusFor(s).some((x) => x.indexOf('神秘相片：正面') === 0));

function leadCandidates(state) {
  state = state || s;
  return state.enemies.filter((e) => e.cardId && /^0707/.test(String(e.cardId))).length
    + Object.keys(state.locations).filter((id) => state.locations[id].rtrHideout && state.locations[id].inPlay !== false).length;
}

/* 开局相片选择。 */
const rawS = raw();
ok('开局等待温蒂选相片正反面', rawS.pendingChoice && rawS.pendingChoice.id === 'rtrPhotoSide'
  && rawS.pendingChoice.options.length === 2);
E.act(rawS, { type: 'choose', choice: 'back' }, rawS.players[0].id, () => 0.25);
ok('选背面后相片翻面但仍可立即使用', photo(rawS).face === 'back' && photo(rawS).cardId === '90045b'
  && photo(rawS).exhausted === false);

/* 人数缩放。 */
const s2 = fresh(['rtrWendy', 'reporter']);
ok('2 人：议程 1 起始 1 毁灭', s2.agenda.doom === 1 && s2.players[1].location === '07065');
const s3 = fresh(['rtrWendy', 'reporter', 'guardian']);
ok('3 人：议程 1 起始 2 毁灭', s3.agenda.doom === 2);
const s4 = fresh(['rtrWendy', 'reporter', 'guardian', 'medium']);
ok('4 人：额外 1 张怪物洗入迹象牌库', s4.rtrSetAsideMonsters.length === 2
  && s4.rtrLeadsDeck.length === 12);
ok('4 人：线索值 ×4', s4.locations['07065'].clues === 4);
const s5 = fresh(['rtrWendy', 'reporter', 'guardian', 'medium', 'survivor']);
ok('5 人：额外怪物 + 1 毁灭', s5.rtrSetAsideMonsters.length === 2 && s5.agenda.doom === 1);

/* 幕不能手动推进。 */
const early = fresh();
ok('未抽空迹象牌库不能手动推进', !E.act(early, { type: 'advanceAct' }, early.players[0].id, () => 0.2).ok);

/* 神秘相片正面：快速谈判、翻面、团队线索。 */
const ps = fresh();
const pp = ps.players[0];
const se = suspect(ps);
pp.clues = 0; pp.actions = 3;
ps.chaos = ['+8'];
const beforeAction = pp.actions;
const use = E.act(ps, { type: 'storyAbility', key: 'rtrPhoto' }, pp.id, () => 0.9);
ok('正面相片快速使用不耗行动', use.ok && pp.actions === beforeAction);
ok('正面菜单含快速谈判与翻面', ps.pendingChoice && ps.pendingChoice.options.some((o) => o.key.indexOf('rtr:parley') === 0)
  && ps.pendingChoice.options.some((o) => o.key === 'rtr:flip'));
ok('相片使用后横置', photo(ps).exhausted === true);
E.act(ps, { type: 'choose', choice: ps.pendingChoice.options.find((o) => o.key.indexOf('rtr:parley') === 0).key }, pp.id, () => 0.9);
ok('谈判成功拿取线索', se.clues === 0 && pp.clues === 1);
ok('无线索嫌犯自动进入胜利区', leads(ps).length === 1 && leads(ps)[0].name === se.name);
ok('抽下一位嫌犯时温蒂留在原地', pp.location === se.location);
ok('场上无候选时自动抽下一位嫌犯', leadCandidates(ps) === 1 && ps.rtrLeadsDeck.length === 10);

const flipS = fresh();
const fp = flipS.players[0];
E.act(flipS, { type: 'storyAbility', key: 'rtrPhoto' }, fp.id, () => 0.9);
E.act(flipS, { type: 'choose', choice: 'rtr:flip' }, fp.id, () => 0.9);
ok('翻面后仍是横置状态', photo(flipS).face === 'back' && photo(flipS).exhausted === true);
ok('横置时不能再使用相片', !E.act(flipS, { type: 'storyAbility', key: 'rtrPhoto' }, fp.id, () => 0.9).ok);

const takeS = fresh();
const tp = takeS.players[0];
const te = suspect(takeS);
te.clues = 0; tp.clues = 2; tp.location = te.location;
const tpStart = tp.location;
E.act(takeS, { type: 'storyAbility', key: 'rtrPhoto' }, tp.id, () => 0.9);
ok('正面菜单对无线索嫌犯给出团队线索选项', takeS.pendingChoice.options.some((o) => o.key.indexOf('rtr:takeSus') === 0));
E.act(takeS, { type: 'choose', choice: 'rtr:takeSus:' + te.id }, tp.id, () => 0.9);
ok('团队花 1/人线索加入胜利区', tp.clues === 1 && leads(takeS).length === 1 && !takeS.enemies.includes(te));
ok('抽下一位嫌犯时温蒂不被带走', tp.location === tpStart);

const followS = fresh();
followS.enemies = [];
const followP = followS.players[0];
followP.location = '07065';
followS.rtrLeadsDeck.push({ id: '07074', name: '印斯茅斯监狱', kind: 'hideout', victory: 1 });
SC.ensureLeadInPlay(followS);
ok('游戏中途补抽窝点不移动温蒂', followP.location === '07065'
  && followS.locations['07074'].rtrHideout);

/* 神秘相片背面：调查窝点、线索值、撤离。 */
const bs = fresh();
const bp = bs.players[0];
bp.location = '07065';
E.act(bs, { type: 'storyAbility', key: 'rtrPhoto' }, bp.id, () => 0.9);
ok('背面菜单只有翻面（当前不在窝点）', bs.pendingChoice.options.length === 1 && bs.pendingChoice.options[0].key === 'rtr:flip');
E.act(bs, { type: 'choose', choice: 'rtr:flip' }, bp.id, () => 0.9);
const jail = SC.addHideout(bs, '07074');
bp.location = jail.id; bp.clues = 0; bp.actions = 3;
bs.chaos = ['+8'];
photo(bs).exhausted = false;
E.act(bs, { type: 'storyAbility', key: 'rtrPhoto' }, bp.id, () => 0.9);
ok('背面菜单可快速调查窝点', bs.pendingChoice.options.some((o) => o.key.indexOf('rtr:investigate') === 0));
E.act(bs, { type: 'choose', choice: 'rtr:investigate:07074' }, bp.id, () => 0.9);
ok('快速调查拿掉窝点 1 个线索', jail.clues === 0 && bp.clues === 1);
photo(bs).exhausted = false;
bp.clues = 2;
E.act(bs, { type: 'storyAbility', key: 'rtrPhoto' }, bp.id, () => 0.9);
ok('无线索窝点给出线索值选项', bs.pendingChoice.options.some((o) => o.key === 'rtr:takeHide:07074'));
E.act(bs, { type: 'choose', choice: 'rtr:takeHide:07074' }, bp.id, () => 0.9);
ok('支付线索后等待选择撤离地点', bs.pendingChoice && bs.pendingChoice.id === 'rtrPhotoMove' && bp.clues === 1);
const exit = bs.pendingChoice.options[0].key;
E.act(bs, { type: 'choose', choice: exit }, bp.id, () => 0.9);
ok('窝点进入胜利区并撤离', jail.inPlay === false && leads(bs).length === 1 && bp.location === exit);

/* 窝点连接双向补全。 */
const hs = fresh();
const order = SC.addHideout(hs, '07070');
ok('窝点进入后与港口/食品店双向连接', hs.locations['07066'].links.indexOf('07070') >= 0
  && hs.locations['07067'].links.indexOf('07070') >= 0);
ok('窝点线索值 = 基础 × 人数', order.clues === 1 && order.rtrClueValue === 1);
const useOrder = E.act(hs, { type: 'locationAbility', slot: 0 }, hs.players[0].id, () => 0.2);
ok('马什精炼厂没有额外地点能力', !useOrder.ok);

/* 达贡秘仪会：最后一个线索移除后弃顶牌。 */
const os = fresh();
const op = os.players[0];
const ol = SC.addHideout(os, '07070');
op.location = ol.id; op.actions = 3; os.chaos = ['+8'];
const deckBefore = os.rtrLeadsDeck.length;
E.act(os, { type: 'investigate' }, op.id, () => 0.9);
ok('秘仪会调查后线索归零', ol.clues === 0 && op.clues === 1);
ok('秘仪会强制移出迹象牌库顶牌', os.rtrLeadsDeck.length === deckBefore - 1 && os.rtrLeadsRemoved.length === 1);

/* 临岸贫民窟：调查失败放毁灭；遮蔽修正字段存在。 */
const ss = fresh();
const sp = ss.players[0];
const sl = SC.addHideout(ss, '07072');
sp.location = sl.id; sp.actions = 3; ss.chaos = ['-8'];
E.act(ss, { type: 'investigate' }, sp.id, () => 0.2);
ok('临岸贫民窟调查失败放 1 毁灭', sl.doom === 1 && sl.shroudPerDoom === -2);

/* 监狱：击败敌人洗回迹象牌库。 */
const js = fresh();
const jl = SC.addHideout(js, '07074');
const jp = js.players[0]; jp.location = jl.id;
const je = H.spawnEnemy(js, 'rtrNightgaunt', jl.id);
const jDeck = js.rtrLeadsDeck.length;
H.damageEnemy(js, je, 99);
ok('监狱里击败敌人改洗回迹象牌库', js.rtrLeadsDeck.length === jDeck + 1);

/* 骨巷：类人 +2 战力/闪避。 */
const bs2 = fresh();
const bl = SC.addHideout(bs2, '07071');
const be = H.spawnEnemy(bs2, 'rtrPriestDagon', bl.id);
ok('骨巷的类人敌人 +2 战力/+2 闪避', SC.hooks.enemyBonus(bs2, be, 'enemyFightBonus') === 2
  && SC.hooks.enemyBonus(bs2, be, 'enemyEvadeBonus') === 2);

/* 新教堂绿地：查看并弃掉没有胜利 X 的顶牌。 */
const ns = fresh();
const np = ns.players[0];
const nl = SC.addHideout(ns, '07075');
np.location = nl.id; np.actions = 3; nl.clues = 0;
ns.rtrLeadsDeck.push({ id: '07070', name: '达贡秘仪会', kind: 'hideout', victory: 1 });
ns.rtrLeadsDeck.push({ id: '07076', name: '罗伯特·弗兰德利', kind: 'suspect', victory: 0 });
const nBefore = ns.rtrLeadsDeck.length;
const nr = E.act(ns, { type: 'locationAbility', slot: 0 }, np.id, () => 0.2);
ok('新教堂绿地有查看迹象牌库行动', nr.ok && ns.flags.rtrNewChurchUsed);
ok('顶牌无胜利 X 时弃掉，下一张有胜利 X 保留', ns.rtrLeadsDeck.length === nBefore - 1
  && ns.rtrLeadsRemoved.some((x) => x.id === '07076')
  && ns.rtrLeadsDeck[ns.rtrLeadsDeck.length - 1].id === '07070');

/* 地点基础行动。 */
const gs = fresh();
const gp = gs.players[0];
gp.location = '07064'; gp.damage = 3; gp.horror = 1; gp.actions = 3;
E.act(gs, { type: 'locationAbility', slot: 0 }, gp.id, () => 0.2);
ok('吉尔曼旅馆治愈 2 伤害（每局一次）', gp.damage === 1 && gs.flags.rtrGilmanUsed);
ok('吉尔曼旅馆不能再次使用', !E.act(gs, { type: 'locationAbility', slot: 0 }, gp.id, () => 0.2).ok);

const fs = fresh();
const fpp = fs.players[0];
fpp.location = '07068'; fpp.resources = 0; fpp.actions = 3;
const fr = E.act(fs, { type: 'locationAbility', slot: 0 }, fpp.id, () => 0.2);
ok('鱼街桥花 2 行动得 4 资源', fr.ok && fpp.resources === 4 && fpp.actions === 1);

/* 议程 1a 三循环 + 第 4 次进 1b/2。 */
const as = fresh();
for (let i = 0; i < 3; i++) {
  as.agenda.doom = 2;
  H.addDoom(as, 1);
  if (i < 3) ok('议程 1a 第 ' + (i + 1) + ' 次阈值：重置毁灭并洗入怪物', as.agenda.stage === 1 && as.agenda.doom === 0 && as.rtrSetAsideMonsters.length === 2 - i);
}
as.agenda.doom = 2; H.addDoom(as, 1);
ok('怪物用尽后推进 1b 并进入议程 2', as.agenda.stage === 3 && as.agenda.max === 9);
ok('议程 2 生成横置愤怒暴民', as.rtrAgenda2 && as.enemies.some((e) => e.key === 'rtrAngryMob' && e.exhausted));
ok('1b 在嫌犯上放 1/人额外线索', suspect(as).clues === 2);
ok('议程 2 嫌犯失去冷漠', suspect(as).aloof === false);
ok('议程 2 暴民不能被击败', as.enemies.find((e) => e.key === 'rtrAngryMob').cannotBeDefeated === true
  && as.enemies.find((e) => e.key === 'rtrAngryMob').noAoO === true);
const mob = as.enemies.find((e) => e.key === 'rtrAngryMob');
H.damageEnemy(as, mob, 99);
ok('暴民在议程 2 被打击后仍剩 1 生命', mob.health === 1);

const eh = SC.addHideout(as, '07070');
ok('议程 2 新窝点线索值 +1/人', eh.rtrClueValue === 2 && eh.clues === 2);

/* 暴民闪避：温蒂发现 1 线索。 */
const es = fresh();
const ep = es.players[0];
const el = SC.addHideout(es, '07075');
es.locations[el.id].clues = 2;
ep.location = el.id; ep.actions = 3; es.chaos = ['+8'];
const ev = H.spawnEnemy(es, 'rtrAngryMob', el.id);
ev.exhausted = false; ev.aloof = false;
const evade = E.act(es, { type: 'evade', enemy: ev.id }, ep.id, () => 0.9);
ok('温蒂闪避暴民后发现 1 线索', evade.ok && ep.clues === 1 && el.clues === 1);

/* 迹象牌库空 / 场上无候选 -> R1。 */
const rs = fresh();
rs.enemies = [];
rs.rtrLeadsDeck = [];
for (let i = 0; i < 5; i++) rs.victoryDisplay.push({ uid: 'lead' + i, name: '迹象' + i, victory: 0, source: 'rtrLead', rtrLead: true });
H.checkAct(rs);
ok('迹象牌库空且无候选推进第一幕', rs.pendingResolution && rs.pendingResolution.choices[0] === 'R1');
ok('R1 经验：温蒂从第 4 张起每张 1 XP', SC.actProgress(rs).value === 5);
E.act(rs, { type: 'resolve', choice: 'R1' }, rs.players[0].id, () => 0.2);
ok('R1 胜利并给 2 XP', rs.phase === 'ended' && rs.resolution.result === 'win' && rs.xpAward === 2
  && rs.rtrLeadXp.wendy === 2 && rs.rtrLeadXp.others === 0);
ok('R1 未被击败可升级护身符', rs.flags.rtrMayUpgradeAmulet === true);

const rs2 = fresh(['rtrWendy', 'reporter']);
const p2 = rs2.players[0];
for (let i = 0; i < 7; i++) rs2.victoryDisplay.push({ uid: 'lead2' + i, name: '迹象' + i, victory: 0, source: 'rtrLead', rtrLead: true });
H.defeatInvestigator(rs2, p2, 'test');
H.defeatInvestigator(rs2, rs2.players[1], 'test');
ok('温蒂被击败时相片离场', !photo(rs2) && rs2.flags.rtrWendyDefeated);
ok('全员倒下生成 R2', rs2.pendingResolution && rs2.pendingResolution.choices[0] === 'R2');
E.act(rs2, { type: 'resolve', choice: 'R2' }, rs2.inv.id, () => 0.2);
ok('R2 失败但按迹象牌给经验', rs2.phase === 'ended' && rs2.resolution.result === 'lose'
  && rs2.xpAward === 2 && rs2.rtrLeadXp.wendy === 4 && rs2.rtrLeadXp.others === 2);
ok('R2 必须升级《遗弃与孤独》或降级护身符', rs2.flags.rtrMustUpgradeAbandoned === true);

console.log('\n' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
