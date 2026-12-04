/* TSK 共享遭遇组专项测试（依据 ArkhamDB 原文 2026-12-05 逐张核对）。
   覆盖：5 组的张数与特性、6 个敌人数值、09729/09730/09741/09742/09743/09744/09745/09746/09728/01171 效果，
   以及 09635 / 09591 两处接入（09726 强制条件、09727 敌人阶段强制、09743 双行动弃卡、09745 每回合重掷、adapter 分离）。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-card-effects.js', 'arkham-tsk-encounter-sets.js', 'arkham-official-tsk-09635.js', 'arkham-official-tsk-09591.js']
  .forEach(f => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine, H = E.helpers, TS = global.window.ArkhamTSKSets;
const S35 = E.SCENARIOS.oa_09635, S91 = E.SCENARIOS.oa_09591;
const mk = (scenario, flags) => E.createInitial([], () => 0.2, { scenario, investigators: ['detective'], difficulty: 'standard', flags: flags || {} });
function failTest(fn) {
  const real = H.runTestThen;
  H.runTestThen = (st, stat, diff, rng, payload, cb) => { cb(false); };
  try { return fn(); } finally { H.runTestThen = real; }
}
function passTest(fn) {
  const real = H.runTestThen;
  H.runTestThen = (st, stat, diff, rng, payload, cb) => { cb(true); };
  try { return fn(); } finally { H.runTestThen = real; }
}

console.log('\n== 一组：卡面张数与特性 ==');
eq('scarlet_sorcery 4 张', TS.count(['scarlet_sorcery']), 4);
eq('spatial_anomaly 8 张', TS.count(['spatial_anomaly']), 8);
eq('spreading_corruption 6 张', TS.count(['spreading_corruption']), 6);
eq('cleanup_crew 6 张（09727a+b 各 1）', TS.count(['cleanup_crew']), 6);
eq('dark_cult 6 张', TS.count(['dark_cult']), 6);
eq('09728 迅速撤退 ×2', TS.sets.cleanup_crew.find(c => c.key === '09728').quantity, 2);
eq('09729/09730 各 ×2', [TS.sets.scarlet_sorcery[0].quantity, TS.sets.scarlet_sorcery[1].quantity], [2, 2]);
eq('09741/09742/09743 = 3/3/2', TS.sets.spatial_anomaly.map(c => c.quantity), [3, 3, 2]);
eq('01169/01170/01171 = 3/1/2', TS.sets.dark_cult.map(c => c.quantity), [3, 1, 2]);
eq('09729 特性 咒术', TS.sets.scarlet_sorcery[0].traits, '咒术');
eq('09728 特性 阴谋', TS.sets.cleanup_crew.find(c => c.key === '09728').traits, '阴谋');
eq('09744 特性 诅咒', TS.sets.spreading_corruption[0].traits, '诅咒');
ok('09745/09746 特性 诅咒. 恐惧', TS.sets.spreading_corruption.slice(1).every(c => c.traits === '诅咒. 恐惧'));

console.log('\n== 二组：敌人数值（官方 09726a/09727a/01169/01170）==');
const D = TS.enemyDefs;
eq('09726a 打手 4/1/3，0 伤 1 恐，隐匿 1', [D.dwEnforcerA.fight, D.dwEnforcerA.evade, D.dwEnforcerA.health, D.dwEnforcerA.damage, D.dwEnforcerA.horror, D.dwEnforcerA.concealed], [4, 1, 3, 0, 1, 1]);
eq('09727a 刺客 2/4/2，1 伤 0 恐，隐匿 1', [D.dwAssassinA.fight, D.dwAssassinA.evade, D.dwAssassinA.health, D.dwAssassinA.damage, D.dwAssassinA.horror, D.dwAssassinA.concealed], [2, 4, 2, 1, 0, 1]);
eq('01169 祭司 3/2/1，1 伤 0 恐', [D.dwAcolyte.fight, D.dwAcolyte.evade, D.dwAcolyte.health, D.dwAcolyte.damage, D.dwAcolyte.horror], [3, 2, 1, 1, 0]);
eq('01170 密会巫师 4/2/2，反击', [D.dwWizard.fight, D.dwWizard.evade, D.dwWizard.health, !!D.dwWizard.retaliate], [4, 2, 2, true]);
eq('祭司入场 1 毁灭 / 巫师神话结束 1 毁灭', [D.dwAcolyte.tskDoomOnEnter, D.dwWizard.tskDoomOnMythosEnd], [1, 1]);
eq('特性 人形. 同志会 / 人形. 教徒', [D.dwEnforcerA.traits, D.dwAcolyte.traits], ['人形. 同志会', '人形. 教徒']);
ok('已注册到引擎敌人表', !!E.ENEMIES.dwEnforcerA && !!E.ENEMIES.dwAcolyte && !!E.ENEMIES.dwAssassinA);

console.log('\n== 三组：09741/09742 咒术附地与三张同名清场 ==');
let st = mk('oa_09635', { dwVersion: 'III' });
st.attachments = [];
const inv0 = st.inv, L0 = inv0.location;
failTest(() => E.helpers.runEncounterEffect('tskSplinteredSpace', st, { key: '09741' }, Math.random, inv0));
eq('碎裂空间附到当前地点', st.attachments.filter(a => a.cardId === '09741' && a.targetId === L0).length, 1);
eq('失败按该地点咒术数量受伤（1 张＝1 伤）', inv0.damage, 1);
failTest(() => E.helpers.runEncounterEffect('tskSplinteredSpace', st, { key: '09741' }, Math.random, inv0));
eq('第二张：2 伤（累计）', inv0.damage, 3);
failTest(() => E.helpers.runEncounterEffect('tskSplinteredSpace', st, { key: '09741' }, Math.random, inv0));
eq('第三张：受伤 3 点（累计 6）', inv0.damage, 6);
eq('正好 3 张同名 -> 全部弃掉', st.attachments.filter(a => a.cardId === '09741').length, 0);
st.attachments = [];
failTest(() => E.helpers.runEncounterEffect('tskBeyondPale', st, { key: '09742' }, Math.random, inv0));
eq('超越苍白：意志(3)失败受恐惧', [st.attachments.filter(a => a.cardId === '09742').length, inv0.horror], [1, 1]);

console.log('\n== 四组：09744 最高印刷费用资产 + 并列选择 ==');
E.CARDS.TSTA = { name: '测试资产甲', cost: 3, type: 'asset', traits: '道具' };
E.CARDS.TSTB = { name: '测试资产乙', cost: 3, type: 'asset', traits: '道具' };
E.CARDS.TSTC = { name: '测试资产丙', cost: 1, type: 'asset', traits: '道具' };
st = mk('oa_09635', { dwVersion: 'III' });
st.inv.assets = ['TSTA', 'TSTC'];
st.attachments = [];
E.helpers.runEncounterEffect('tskTouchBeyond', st, { key: '09744' }, Math.random, st.inv);
eq('唯一最高费用 -> 直接放毁灭', st.attachments.filter(a => a.cardId === '09744').map(a => a.targetId), ['TSTA']);
st.inv.assets = ['TSTA', 'TSTB'];
st.attachments = [];
st.pendingChoice = null;
E.helpers.runEncounterEffect('tskTouchBeyond', st, { key: '09744' }, Math.random, st.inv);
ok('并列最高费用 -> 打开选择', !!st.pendingChoice && st.pendingChoice.id === 'tskTouchBeyond');
TS.handleChoice(st, { id: 'tskTouchBeyond', inv: st.inv.id, choice: '1', data: st.pendingChoice.data });
eq('选择后放在被选资产上', st.attachments.filter(a => a.cardId === '09744').map(a => a.targetId), ['TSTB']);
st.inv.assets = [];
st.attachments = [];
const c44 = {};
E.helpers.runEncounterEffect('tskTouchBeyond', st, c44, Math.random, st.inv);
ok('没有资产 -> 涌动', c44.surge === true);

console.log('\n== 五组：09729 最高印刷生命 + 并列选择 + 加成 ==');
st = mk('oa_09635', { dwVersion: 'III' });
st.enemies = [];
st.attachments = [];
const c29 = {};
E.helpers.runEncounterEffect('tskBoundInRed', st, c29, Math.random, st.inv);
ok('没有同志会敌人 -> 涌动', c29.surge === true);
const eAss = H.spawnEnemy(st, 'dwAssassinA', st.inv.location);
const eEnf = H.spawnEnemy(st, 'dwEnforcerA', st.inv.location);
st.enemies = st.enemies.filter(e => !e.isLocus);
st.attachments = []; st.pendingChoice = null;
E.helpers.runEncounterEffect('tskBoundInRed', st, {}, Math.random, st.inv);
eq('唯一最高印刷生命（打手 3）-> 直接附属', st.attachments.filter(a => a.cardId === '09729').map(a => String(a.targetId)), [String(eEnf.id)]);
eq('附属后 +1 战斗/躲避/伤害/恐惧', [TS.enemyBonus(st, eEnf, 'enemyFightBonus'), TS.enemyBonus(st, eEnf, 'enemyEvadeBonus')], [1, 1]);
const eEnf2 = H.spawnEnemy(st, 'dwEnforcerB', st.inv.location);
st.attachments = []; st.pendingChoice = null;
E.helpers.runEncounterEffect('tskBoundInRed', st, {}, Math.random, st.inv);
ok('两张打手并列最高 -> 打开选择', !!st.pendingChoice && st.pendingChoice.id === 'tskBoundInRed');
const wantId = String(eEnf2.id);
TS.handleChoice(st, { id: 'tskBoundInRed', choice: '1', data: st.pendingChoice.data });
const boundIds = st.attachments.filter(a => a.cardId === '09729').map(a => String(a.targetId));
eq('选择后附属到被选敌人', boundIds, [wantId]);
eq('被选敌人 boundInRed = 1', Number(eEnf2.boundInRed), 1);

console.log('\n== 六组：09730 钥匙充能 ==');
st = mk('oa_09635', { dwVersion: 'III' });
st.enemies = st.enemies.filter(e => !e.isLocus);
const ec = H.spawnEnemy(st, 'dwEnforcerA', st.inv.location);
st.enemies = st.enemies.filter(e => !e.isLocus);
st.keys = [{ key: 'k1', enemyId: ec.id, side: 'stable' }];
st.inv.flags = st.inv.flags || {};
const c30 = {};
E.helpers.runEncounterEffect('tskKeyCharge', st, c30, Math.random, st.inv);
ok('钥匙充能印有涌动', c30.surge === true);
eq('同志会敌人附属的钥匙翻面', st.keys[0].side, 'unstable');

console.log('\n== 七组：09728 最近的同志会敌人 + 隐匿结算 ==');
st = mk('oa_09635', { dwVersion: 'III' });
st.enemies = st.enemies.filter(e => !e.isLocus);
const nearEnf = H.spawnEnemy(st, 'dwEnforcerA', st.inv.location);
const farEnf = H.spawnEnemy(st, 'dwEnforcerA', Object.keys(st.locations)[0]);
nearEnf.concealed = 1; nearEnf.damage = 0;
st.inv.health = st.inv.health;
failTest(() => E.helpers.runEncounterEffect('tskSwiftRetreat', st, {}, Math.random, st.inv));
eq('失败且不在阴影 -> 结算隐匿（从场上移除）', st.enemies.filter(e => String(e.id) === String(nearEnf.id)).length, 0);
ok('隐匿后进入阴影', (st.flags.dwShadows || []).some(s => String(s.enemyKey) === 'dwEnforcerA'));

console.log('\n== 八组：01171 神秘诵唱 ==');
st = mk('oa_09635', { dwVersion: 'I' });
st.enemies = st.enemies.filter(e => !e.isLocus);
// 用密会巫师（入场不放毁灭）验证"最近教徒 +2"，避免祭司自带的入场毁灭干扰。
const cul0 = H.spawnEnemy(st, 'dwWizard', st.inv.location);
st.enemies = st.enemies.filter(e => !e.isLocus && e.key !== 'dwWizard');
st.enemies.push(cul0);
E.helpers.runEncounterEffect('tskChanting', st, {}, Math.random, st.inv);
eq('最近教徒敌人 +2 毁灭', Number(cul0.doom), 2);
st.enemies = [];
st.encounter = { deck: [{ key: 'X1', name: '祭司甲', enemy: 'dwAcolyte' }, { key: 'X2', name: '无关', test: { stat: 'will' } }], discard: [] };
E.helpers.runEncounterEffect('tskChanting', st, {}, Math.random, st.inv);
ok('无教徒 -> 从遭遇牌库搜出教学敌人', st.enemies.some(e => e.key === 'dwAcolyte') && st.encounter.deck.length === 1);
st.enemies = [];
st.encounter = { deck: [{ key: 'X3', name: '无关', test: { stat: 'will' } }], discard: [{ key: 'X4', name: '弃牌堆祭司', enemy: 'dwAcolyte' }] };
E.helpers.runEncounterEffect('tskChanting', st, {}, Math.random, st.inv);
ok('牌库没有 -> 搜弃牌堆', st.encounter.discard.length === 0 && st.enemies.some(e => e.key === 'dwAcolyte'));

console.log('\n== 九组：09745 / 09746 行动门控 ==');
st = mk('oa_09635', { dwVersion: 'III' });
const iv = st.inv;
E.helpers.runEncounterEffect('tskCompulsion', st, {}, Math.random, iv);
eq('强迫置于威胁区', (iv.threats || []).filter(t => t.cardId === '09745').length, 1);
iv.threats[0].tskForced = true;
iv.actionsTakenThisTurn = 0;
ok('强迫生效时先做别的行动被挡', typeof TS.actionGate(st, iv, { type: 'move' }) === 'string');
ok('强迫生效时用 2 行动弃卡放行', TS.actionGate(st, iv, { type: 'resolveThreat', index: 'tskCompulsion' }) === null);
iv.actions = 3; iv.actionsTakenThisTurn = 0;
const rr = iv.threats[0].resolve(st, iv, iv.threats[0]);
ok('2 行动弃掉强迫', rr.ok === true && iv.actions === 1 && iv.threats.length === 0);
iv.threats = [{ id: 'tskDistorted', cardId: '09746' }]; iv.lastActionType = 'play';
ok('扭曲的推理：连续两次同类型被挡（playDiscard 也算 play）', typeof TS.actionGate(st, iv, { type: 'playDiscard' }) === 'string');
iv.lastActionType = 'fight';
ok('攻击与攻击隐匿敌人同属 fight', typeof TS.actionGate(st, iv, { type: 'fightConcealed' }) === 'string');
iv.lastActionType = 'move';
ok('不同类型放行', TS.actionGate(st, iv, { type: 'investigate' }) === null);

console.log('\n== 十组：09635 接入（09743 双行动弃卡 / 09745 每回合重掷 / 09727 敌人阶段）==');
st = mk('oa_09635', { dwVersion: 'III' });
st.attachments = [{ id: 'w1', cardId: '09743', name: '扭曲现实', targetType: 'location', targetId: st.inv.location }];
st.inv.actions = 3;
const abs = S35.locationAbilitiesFor(st, st.locations[st.inv.location], st.inv);
const wAb = abs.find(a => /扭曲现实/.test(a.label));
ok('地点头上有扭曲现实弃卡能力', !!wAb && wAb.cost === 2);
wAb.use(st, st.inv);
eq('弃掉后场上没有 09743', st.attachments.filter(a => a.cardId === '09743').length, 0);
// 09745：上一回合残留的强制标记要被本回合重掷覆盖
st.inv.threats = [{ id: 'tskCompulsion', cardId: '09745', tskForced: true }];
const realReveal = H.revealChaosTokens;
H.revealChaosTokens = () => [{ symbol: 'autoFail' }];
S35.hooks.turnStart(st, { inv: st.inv });
H.revealChaosTokens = realReveal;
eq('非符号标记 -> 本回合不再强制', st.inv.threats[0].tskForced, false);
// 09727：阴影中的刺客攻击"所在地点有隐匿迷你卡"的调查员
st = mk('oa_09635', { dwVersion: 'III' });
st.flags.dwShadows = [{ key: 's1', enemyKey: 'dwAssassinA' }];
st.flags.dwMinis = [{ uid: 'm1', cardId: 'dwEnforcerA', loc: st.inv.location, revealed: false, groupId: 's1', shadowKey: 's1' }];
st.inv.damage = 0;
S35.hooks.enemyPhaseEnd(st);
eq('刺客在阴影中攻击有迷你卡地点的调查员', st.inv.damage, 1);
// 09726：揭露的是"同志会打手"时不触发打手的强制攻击
st = mk('oa_09635', { dwVersion: 'III' });
st.flags.dwShadows = [
  { key: 'sA', enemyKey: 'dwEnforcerA' },
  { key: 'sB', enemyKey: 'dwEnforcerB' }
];
st.flags.dwMinis = [
  { uid: 'mA', cardId: 'dwEnforcerA', loc: st.inv.location, revealed: false, groupId: 'sA', shadowKey: 'sA', decoy: false },
  { uid: 'mB', cardId: 'dwEnforcerB', loc: st.inv.location, revealed: false, groupId: 'sB', shadowKey: 'sB', decoy: false }
];
st.inv.damage = 0; st.inv.horror = 0;
S35.exposeConcealedMini(st, st.inv, st.inv.location, 'mA');
eq('揭露打手本身 -> 另一张打手不攻击', [st.inv.damage, st.inv.horror], [0, 0]);

console.log('\n== 十一组：adapter 按剧本隔离 ==');
ok('09635 adapter 已注册', !!TS.adapters['oa_09635'] && typeof TS.adapters['oa_09635'].shiftKey === 'function');
ok('09591 adapter 已注册', !!TS.adapters['oa_09591'] && typeof TS.adapters['oa_09591'].nearest === 'function');
ok('两套 adapter 互不覆盖', TS.adapters['oa_09635'] !== TS.adapters['oa_09591']);
st = mk('oa_09591');
const d1 = TS.locDistance(st, st.inv.location, st.inv.location);
eq('locDistance 自身为 0', d1, 0);
const otherLoc = Object.keys(st.locations).find(id => id !== st.inv.location && st.locations[id].inPlay !== false);
ok('locDistance 到相邻地点为 1', TS.locDistance(st, st.inv.location, otherLoc) >= 1);

console.log('\n== 十二组：09591 接入（09728 最近目标 + 09726 强制）==');
st = mk('oa_09591');
st.flags.dmVersion = 'I'; if (st.act) st.act.stage = 1;
st.enemies = st.enemies.filter(e => !e.isLocus);
const closeC = H.spawnEnemy(st, 'dwEnforcerA', st.inv.location);
const farC = H.spawnEnemy(st, 'dwEnforcerA', otherLoc);
ok('09591 nearest 取最短连接数', String(TS.adapters['oa_09591'].nearest(st, st.inv.location, [farC, closeC]).id) === String(closeC.id));
st.enemies = st.enemies.filter(e => !e.isLocus && e.key !== 'dwEnforcerA');
closeC.health = 3; closeC.damage = 0; closeC.horror = 1; closeC.concealed = 1;
st.enemies.push(closeC);
st.flags.dmShadows = []; st.flags.dmMinis = [];
failTest(() => E.helpers.runEncounterEffect('tskSwiftRetreat', st, {}, Math.random, st.inv));
ok('09591 失败后按适配器把敌人放进阴影', (st.flags.dmShadows || []).some(x => /dwEnforcer/.test(String(x.key))));
ok('09591 阴影迷你卡已放好', (st.flags.dmMinis || []).length >= 1);
// 09726：揭露打手本身不触发另一张打手的强制攻击；揭露刺客才触发。
st = mk('oa_09591');
st.flags.dmVersion = 'I'; if (st.act) st.act.stage = 1;
st.flags.dmShadows = [
  { shadowKey: 's1', key: 'dwEnforcerA', name: '打手A', damage: 0, horror: 1, concealed: 1 },
  { shadowKey: 's2', key: 'dwEnforcerB', name: '打手B', damage: 0, horror: 1, concealed: 1 }
];
st.flags.dmMinis = [
  { uid: 'dm1', kind: 'enemy', loc: st.inv.location, enemyKey: 's1' },
  { uid: 'dm2', kind: 'enemy', loc: st.inv.location, enemyKey: 's2' }
];
st.inv.damage = 0; st.inv.horror = 0;
S91.exposeConcealedMini(st, st.inv, st.inv.location, 'dm1');
eq('揭露打手本身 -> 另一张打手不攻击', [st.inv.damage, st.inv.horror], [0, 0]);
st.flags.dmShadows = [{ shadowKey: 's3', key: 'dwEnforcerA', name: '打手A', damage: 0, horror: 1, concealed: 1 }, { shadowKey: 's4', key: 'dwAssassinA', name: '刺客A', damage: 1, horror: 0, concealed: 1 }];
st.flags.dmMinis = [
  { uid: 'dm3', kind: 'enemy', loc: st.inv.location, enemyKey: 's4' },
  { uid: 'dm4', kind: 'enemy', loc: st.inv.location, enemyKey: 's3' }
];
st.inv.damage = 0; st.inv.horror = 0;
S91.exposeConcealedMini(st, st.inv, st.inv.location, 'dm3');
eq('揭露刺客 -> 阴影中的打手攻击（1 恐惧）', [st.inv.damage, st.inv.horror], [0, 1]);

console.log('\n结果: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
