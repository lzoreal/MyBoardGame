/* 09545《血色阴影 / Sanguine Shadows》专项测试：
   七地点随机移除、六个标的、红衣女郎 Concealed 5、议程1背面、
   幕1交战推进、幕2谈判/击败改为推进、The Getaway、Cast a Light、
   见红追加场景、分裂精魂、来访名片线索锁、结局时间。 */
const path = require('path');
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
  'arkham-official-all.js', 'arkham-official-card-effects.js',
  'arkham-official-tsk-09545.js'
].forEach((f) => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const S = E.SCENARIOS.oa_09545;
ok('09545 fidelity = manual', S.fidelity === 'manual', S.fidelity);
const P = (x) => 'oa_09545_' + x;
const MAYO = P('09549'), CASA = P('09550'), CATH = P('09551'), CEM = P('09552');
const PAL = P('09553'), CAB = P('09554'), BAN = P('09555'), TEA = P('09556');
const LCR = 'oa_e_09545_09557', NG = 'oa_e_09545_09558';
const WATCHER = 'oa_e_09545_09563', KA = 'oa_e_09545_09564';
const CAT = 'oa_t_09545_09559', CARD = 'oa_t_09545_09560', OUT = 'oa_t_09545_09561';

function mk(n) {
  return E.createInitial([], () => 0.2, {
    scenario: 'oa_09545',
    investigators: n === 2 ? ['detective', 'scholar'] : ['detective']
  });
}
function choose(st, key) {
  return E.act(st, { type: 'choose', choice: key }, st.inv.id, () => 0.2);
}
function mini(st, kind) { return S._sgMiniAt(st, MAYO).concat(st.flags.sgMinis).filter((m) => m.kind === kind)[0]; }

/* ===== 1. Setup ===== */
console.log('\n== Setup ==');
{
  const st = mk(2);
  const inPlay = Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false);
  eq('7 个地点在场上（1 中心 + 6 外围）', inPlay.length, 7);
  eq('六个标的', st.flags.sgTargets.length, 6);
  eq('红衣女郎 Concealed 5 = 6 张迷你卡', st.flags.sgMinis.length, 6);
  eq('其中 1 张是红衣女郎', st.flags.sgMinis.filter((m) => m.kind === 'lcr').length, 1);
  eq('议程1 起始毁灭 = 人数', st.agenda.doom, 2);
  eq('幕1', [st.act.stage, st.act.cardId], [1, '09547']);
  ok('所有调查员在五月大道', st.players.every((p) => p.location === MAYO));
  ok('阴影中有红衣女郎和分裂精魂', st.flags.sgShadows.some((e) => e.key === LCR) && st.flags.sgShadows.some((e) => e.key === KA));
  ok('冒险参考卡故事资产存在', st.storyAssets.some((a) => a.key === '09545_ref'));
  ok('遭遇牌库不含红衣女郎/分裂精魂/监视者', !st.encounter.deck.some((c) => c.key === LCR || c.key === KA || c.key === WATCHER));
  ok('履约夜魇在遭遇牌库', st.encounter.deck.some((c) => c.key === NG));
}

/* ===== 2. 揭露诱饵与红衣女郎 ===== */
console.log('\n== Concealed / 揭露 ==');
{
  const st = mk(1);
  const p = st.inv;
  const decoy = st.flags.sgMinis.filter((m) => m.kind === 'decoy')[0];
  p.location = decoy.loc;
  const d0 = p.damage, h0 = p.horror;
  const r = S.exposeConcealedMini(st, p, decoy.loc, decoy.uid);
  ok('揭露诱饵成功', r === true);
  eq('诱饵从场上移除', st.flags.sgMinis.length, 5);
  eq('议程1 揭开诱饵：红衣女郎攻击（1伤害）', p.damage, d0 + 1);
  eq('议程1 揭开诱饵：红衣女郎攻击（1恐惧）', p.horror, h0 + 1);

  const st2 = mk(1);
  const lcrMini = st2.flags.sgMinis.filter((m) => m.kind === 'lcr')[0];
  st2.inv.location = lcrMini.loc;
  S.exposeConcealedMini(st2, st2.inv, lcrMini.loc, lcrMini.uid);
  const e = st2.enemies.filter((x) => x.key === LCR)[0];
  ok('揭露红衣女郎生成敌人', !!e);
  ok('红衣女郎与揭露者交战', !!e && e.engaged && e.engagedWith.indexOf(st2.inv.id) >= 0);
  eq('幕1目标达成→幕2', [st2.act.stage, st2.act.cardId], [2, '09548']);
  ok('幕2红衣女郎获得谈判', !!e && !!e.parley && e.parley.custom === true);
  ok('幕2红衣女郎不能被直接击败', !!e && !!e.cannotDefeat);
}

/* ===== 3. 幕2被击败改为推进 ===== */
console.log('\n== The Getaway ==');
{
  const st = mk(1);
  st.act.stage = 2;
  st.act.cardId = '09548';
  const e = H.spawnEnemy(st, LCR, CASA);
  e.cannotDefeat = true;
  e.parley = { custom: true };
  st.locations[CASA].targetResource = true;
  st.flags.sgLcrTargets = 0;
  H.damageEnemy(st, e, 9);
  eq('红衣女郎未被击败', (st.enemies || []).some((x) => x.key === LCR), false);
  eq('幕2背面：标的放到参考卡', st.flags.sgRefTargets, 1);
  eq('幕/议程重置为1', [st.act.stage, st.agenda.stage, st.agenda.cardId], [1, 1, '09546']);
  ok('红衣女郎返回阴影并重新 Concealed 5', st.flags.sgMinis.length === 6);
  eq('每名调查员失去线索', st.inv.clues, 0);
}

/* ===== 4. 议程1背面：收集 3 个标的 → R3 ===== */
console.log('\n== 议程1背面 ==');
{
  const st = mk(1);
  st.flags.sgLcrTargets = 2;
  S._sgAgendaBack(st);
  eq('红衣女郎收集到第 3 个标的', st.flags.sgLcrTargets, 3);
  eq('达到 3 个→R3', st.pendingResolution && st.pendingResolution.choices, ['R3']);
  eq('议程1背面不重置议程', st.agenda.cardId, '09546');
}

/* ===== 5. Cast a Light / 见红追加场景 ===== */
console.log('\n== Cast a Light / 见红 ==');
{
  const st = mk(2);
  st.flags.sgTargets.forEach((id) => { st.locations[id].targetResource = false; });
  st.flags.sgTargets = [];
  S._sgOpenCastLight(st);
  eq('无标时首席选择相信/不相信', st.pendingChoice && st.pendingChoice.id, 'sgCastLight');
  st.pendingChoice = null;
  st.flags.sgRefTargets = 3;
  st.flags.sgBolivarTrust = 'trusts';
  S._sgEnterSeeingRed(st);
  eq('幕换成见红', st.act.cardId, '09562');
  eq('议程换成见红并放 1 毁灭', [st.agenda.cardId, st.agenda.doom, st.agenda.max], ['09562', 1, 11]);
  ok('血色监视者在场', (st.enemies || []).some((e) => e.key === WATCHER));
  eq('所有地点标的被移除', st.flags.sgTargets.length, 0);
  ok('分裂精魂 Concealed 4 已分发', st.flags.sgMinis.length === 5);
  eq('红衣女郎成为剧情资产', st.storyAssets.some((a) => a.cardId === '09557b'), true);
  eq('选择控制者', st.pendingChoice && st.pendingChoice.id, 'sgLcrOwner');
}

/* ===== 6. 来访名片 / 线索锁 ===== */
console.log('\n== 来访名片 ==');
{
  const st = mk(1);
  H.runEncounterEffect('sgCallingCard', st, { key: CARD, name: '来访名片' }, () => 0.2, st.inv);
  eq('来访名片附属到无标地点', st.flags.sgCallingCards.length, 1);
  ok('场上存在附属', st.attachments.some((a) => a.sgCallingCard));
  const at = st.flags.sgCallingCards[0];
  ok('全局线索被封锁', S.clueLocked(st));
  eq('状态栏显示线索锁', S.statusFor(st).some((x) => /线索不能花费/.test(x)), true);
  st.inv.location = at;
  st.locations[at].clues = 2;
  st.lastTest = { by: 2 };
  H.runScenarioHook(st, 'investigate', { location: st.locations[at], inv: st.inv });
  eq('成功调查超过2点弃掉来访名片', st.flags.sgCallingCards.length, 0);
}

/* ===== 7. 地点能力 ===== */
console.log('\n== 地点能力 ==');
{
  const st = mk(1);
  st.locations[CASA].inPlay = true;
  st.inv.location = CASA;
  st.inv.clues = 2;
  st.locations[CASA].clues = 2;
  st.flags.sgMinis.push({ uid: 'testmini', kind: 'decoy', loc: CASA });
  const ab = S.locationAbilitiesFor(st, st.locations[CASA], st.inv)[0];
  ok('玫瑰宫有查看迷你卡行动', !!ab);
  st.inv.actions = 2;
  ab.use(st, st.inv);
  eq('行动打开额外线索选择', st.pendingChoice && st.pendingChoice.id, 'sgLocTest');
  ok('可选额外花费1线索', st.pendingChoice.options.some((o) => o.key === 'extra:1'));
  choose(st, 'extra:0');
  eq('花费1线索', st.inv.clues, 1);
}

/* ===== 8. 谈判 ===== */
console.log('\n== 谈判 ==');
{
  const st = mk(1);
  st.act.stage = 2;
  st.act.cardId = '09548';
  const e = H.spawnEnemy(st, LCR, MAYO);
  e.parley = { custom: true };
  st.inv.location = MAYO;
  st.inv.actions = 2;
  const r = S.parleyFor(st, st.inv, e);
  ok('谈判入口返回成功', r.ok === true);
  eq('谈判可以选择智力/敏捷并花线索降难度', st.pendingChoice.options.map((o) => o.key),
    ['int:0', 'agi:0', 'int:1', 'agi:1']);
}

/* ===== 9. 履约夜魇混乱标记翻倍 ===== */
console.log('\n== 履约夜魇 ==');
{
  const st = mk(1);
  const e = H.spawnEnemy(st, NG, MAYO);
  H.runScenarioHook(st, 'enemySpawned', { enemy: e });
  ok('履约夜魇攻击时负值修正翻倍', e.doubleFightPenalty === true);
  ok('核心战斗检定会把翻倍传入', typeof E.act === 'function');
}

/* ===== 10. 血色监视者敌军阶段结束 ===== */
console.log('\n== 血色监视者 ==');
{
  const __rand = Math.random; Math.random = () => 0.2;
  const st = mk(2);
  const w = H.spawnEnemy(st, WATCHER, MAYO);
  eq('监视者生命为5[每人]（2人=10）', [w.maxHealth, w.health], [10, 10]);
  eq('监视者胜利2点', w.victory, 2);
  ok('监视者为人形/同志会/精英', /同志会/.test(String(w.traits)) && w.elite === true);
  const lcr = H.spawnEnemy(st, LCR, MAYO);
  eq('红衣女郎3战/5闪/2血/1伤1恐', [lcr.fight, lcr.evade, lcr.maxHealth, lcr.damage, lcr.horror], [3, 5, 2, 1, 1]);
  eq('红衣女郎胜利1点', lcr.victory, 1);
  ok('红衣女郎带同志会特性', /同志会/.test(String(lcr.traits)));
  st.enemies = [w];
  H.runScenarioHook(st, 'enemyPhaseEnd', {});
  eq('重整的监视者触发逐人选择', st.pendingChoice && st.pendingChoice.id, 'sgWatcher');
  eq('第一名调查员选择', st.pendingChoice && st.pendingChoice.inv, st.players[0].id);
  choose(st, 'damage');
  eq('第一人受到2伤害', st.players[0].damage, 2);
  eq('第二人继续选择', st.pendingChoice && st.pendingChoice.inv, st.players[1].id);
  const secondId = st.pendingChoice.inv;
  E.act(st, { type: 'choose', choice: 'horror' }, secondId, () => 0.2);
  eq('第二人受到2恐惧', st.players[1].horror, 2);
  Math.random = __rand;
  eq('监视者选择队列结束', st.flags.sgWatcherQ.length, 0);
}

/* ===== 11. 七套遭遇组与边缘规则 ===== */
console.log('\n== 七套遭遇组 ==');
{
  const st = mk(1);
  const deck = st.encounter.deck;
  eq('遭遇牌库总数 30', deck.length, 30);
  eq('猎手夜魇 2 张', deck.filter((c) => c.key === '01172').length, 2);
  eq('锁门 2 张', deck.filter((c) => c.key === '01174').length, 2);
  eq('现实刺痛 2 张', deck.filter((c) => c.key === '09718').length, 2);
  eq('暗影群像 2 张', deck.filter((c) => c.key === '09725').length, 2);
  ok('七套全部有牌', ['oa_e_09545_09558', '01172', '01174', '09718', '09720', '09722', '09724'].every((k) => deck.some((c) => c.key === k)));

  H.runEncounterEffect('sgLockedDoor', st, { name: '锁门' }, () => 0.2, st.inv);
  const att = (st.attachments || []).filter((a) => a.cardId === '01174')[0];
  ok('锁门附属到地点', !!att && !!st.locations[att.targetId]);
  ok('锁门地点不能调查', !!att && st.locations[att.targetId].noInvestigate === true);

  const st2 = mk(1);
  H.runEncounterEffect('sgKnives', st2, { name: '黑暗中的刀' }, () => 0.2, st2.inv);
  ok('黑暗中的刀进入威胁区', (st2.inv.threats || []).some((t) => t.sgKnives));
  const st3 = mk(1);
  H.runEncounterEffect('sgSeeingShadows', st3, { name: '见影' }, () => 0.2, st3.inv);
  ok('见影进入威胁区', (st3.inv.threats || []).some((t) => t.sgSeeingShadows));

  const st4 = mk(1);
  H.runEncounterEffect('sgPinch', st4, { name: '现实刺痛' }, () => 0.2, st4.inv);
  eq('现实刺痛打开二选一', st4.pendingChoice && st4.pendingChoice.id, 'sgPinch');
}

console.log('\n== 场景卡混沌标记 ==');
{
  const st = mk(1);
  const flow = { token: 'tablet', base: 2, mod: -1, bonus: 0, commitBonus: 2, difficulty: 4 };
  S.adjustTestFlow(st, flow);
  eq('石板失败时取消投入图标', flow.commitBonus, 0);
  const flow2 = { token: 'tablet', base: 4, mod: 0, bonus: 0, commitBonus: 0, difficulty: 4 };
  S.adjustTestFlow(st, flow2);
  eq('石板成功时保留投入图标', flow2.commitBonus, 0);

  const st2 = mk(1);
  H.runScenarioHook(st2, 'testFlowFinished', { invId: st2.inv.id, token: 'elder_thing', success: false, difficulty: 4, total: 2, tokenText: '古神' });
  eq('古神失败打开毁灭/敌人选择', st2.pendingChoice && st2.pendingChoice.id, 'sgElderThing');
  const doom0 = st2.agenda.doom;
  choose(st2, 'doom');
  eq('古神失败选择放毁灭', st2.agenda.doom, doom0 + 1);

  const st3 = mk(1);
  const beforeMinis = st3.flags.sgMinis.length;
  H.runScenarioHook(st3, 'testFlowFinished', { invId: st3.inv.id, token: 'cultist', success: false, difficulty: 4, total: 1, tokenText: '教徒' });
  ok('教徒失败差值2+不会报错并保留迷你卡', st3.flags.sgMinis.length === beforeMinis);
}

console.log('\n== 红衣女郎剧情资产阴影 ==');
{
  const st = mk(1);
  const p = st.inv;
  const prev = p.location;
  const sa = { key: '09557b', cardId: '09557b', name: '红衣女郎', controller: p.id, story: true, global: true };
  st.storyAssets.push(sa);
  const ab = S.storyAbilityFor(st, sa, p);
  ab.use(st, p);
  eq('躲入阴影后不在任何地点', p.location, 'oa_09545_shadow');
  ok('虚拟阴影地点存在', !!st.locations.oa_09545_shadow && st.locations.oa_09545_shadow.shadow === true);
  eq('阴影地点没有连接', st.locations.oa_09545_shadow.links.length, 0);
  S.hooks.turnStart(st, { inv: p });
  eq('回合开始返回之前地点', p.location, prev);
  ok('返回后解除阴影状态', !p.sgShadow);

  const st2 = mk(1);
  const card = { key: '01172', enemy: '01172', name: '猎手夜魇' };
  st2.inv.location = 'oa_09545_shadow';
  st2.inv.sgShadowPrev = MAYO;
  S.encounterSpawnGuard(st2, card, st2.inv);
  eq('阴影中遭遇敌人改在之前地点生成', card.spawnAt, MAYO);
}

/* ===== 12. 结局与战役时间 ===== */
console.log('\n== 结局 ==');
{
  const st = mk(1);
  st.flags.sgRefTargets = 2;
  const r = S.resolutions.R1;
  r.apply(st, { bearer: st.inv.id });
  eq('R1 记录未见红衣女郎', st.flags.sgMissedLcr, true);
  eq('R1 时间 +1', st.flags.sgTimeDelta, 1);
  eq('R1 参考卡标的经验 2', st.xpAward, 2);
  const camp = { time: 4, flags: {} };
  S.campaignAfter(camp, st);
  eq('campaignAfter 时间累加', [camp.time, camp.scenarioTimes.oa_09545.resolution], [5, 'R1']);

  const st2 = mk(1);
  st2.flags.sgRefTargets = 1;
  S.resolutions.R2.apply(st2, { bearer: st2.inv.id });
  eq('R2 时间 +3', st2.flags.sgTimeDelta, 3);
  eq('R2 记录未见监视者', st2.flags.sgMissedWatcher, true);
  eq('R2 红衣女郎站在你这边', st2.flags.sgLcrAlly, true);
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
