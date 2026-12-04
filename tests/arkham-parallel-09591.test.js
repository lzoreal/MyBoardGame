/* 09591《疯星乱舞》官方 1:1 专项测试：v.I/v.II、三幕、地点能力、空洞与混沌袋。 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-card-effects.js', 'arkham-tsk-encounter-sets.js', 'arkham-official-tsk-09591.js'].forEach(f => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine, S = E.SCENARIOS.oa_09591;
const P = x => 'oa_09591_' + x;
const CAFE_A = P('09600a'), CAFE_B = P('09600b');
function mk(flags) { return E.createInitial([], () => 0.2, { scenario: 'oa_09591', investigators: ['detective'], flags: flags || {} }); }
function use(st, p, label) {
  const list = S.locationAbilitiesFor(st, st.locations[p.location], p) || [];
  const slot = list.findIndex(a => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到 ' + label + ' @' + p.location };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
function addPlayer(st, id) {
  const p = { id: id, name: id, location: st.start, clues: 0, resources: 0, damage: 0, horror: 0, health: 10, sanity: 10, defeated: false, resigned: false, hand: [], deck: [], discard: [], assets: [], stats: { will: 3, int: 3, combat: 3, agi: 3 }, engagedWith: [], actions: 3 };
  st.players.push(p); return p;
}
function miniAt(st, lid) { return (st.flags.dmMinis || []).filter(m => String(m.loc) === String(lid)); }

console.log('\n== 数据与 v.I 开局 ==');
let st = mk(), p = st.players[0];
eq('fidelity', S.fidelity, 'manual');
eq('start', st.start, CAFE_A);
eq('act', st.act.cardId, '09595');
eq('agenda', st.agenda.cardId, '09592');
eq('act 注册 5 张', S.act.map(a => a.cardId).sort(), ['09595', '09596', '09597', '09598', '09599']);
eq('v.I 七地点入场', Object.values(st.locations).filter(l => l.inPlay !== false).length, 7);
eq('月下餐厅 A 线索 1/人', st.locations[CAFE_A].clues, 2);
ok('v.I 德西剧情支援', st.storyAssets.some(a => a.cardId === '09607b'));
eq('v.I actDefs 3 张', st.actDefs.length, 3);
eq('v.I 第1幕 3 线索', st.act.clues, 3);

console.log('\n== v.II 开局 ==');
st = mk({ campaignTime: 25 }); p = st.players[0];
eq('version', st.flags.dmVersion, 'II');
eq('start', st.start, CAFE_B);
eq('act', st.act.cardId, '09597');
eq('only Cafe Luna B', Object.values(st.locations).filter(l => l.inPlay !== false).map(l => l.cardId), ['09600b']);
ok('Desi in shadows', st.flags.dmShadows.some(s => s.key === '09606a'));
ok('concealed minis', st.flags.dmMinis.length > 0);
eq('v.II 月下餐厅 B 线索 1/人', st.locations[CAFE_B].clues, 1);

console.log('\n== 混沌袋 ==');
st = mk(); st.flags.dmShadows = [{}, {}, {}];
eq('skull vI 三阴影', S.tokenRules.skull(st), -3);
st.flags.dmShadows = [{}, {}, {}, {}];
eq('skull vI cap3', S.tokenRules.skull(st), -3);
st.flags.dmVersion = 'II'; st.flags.dmShadows = [{}, {}, {}, {}, {}, {}];
eq('skull vII cap5', S.tokenRules.skull(st), -5);
eq('cultist vII', S.tokenRules.cultist(st), -6);
st.flags.dmVersion = 'I';
eq('cultist vI', S.tokenRules.cultist(st), -4);
eq('tablet', S.tokenRules.tablet, -3);
eq('elder thing 无迷你卡', S.tokenRules.elder_thing(st), -1);
st.flags.dmMinis = [{ uid: 'm1', kind: 'decoy', loc: st.inv.location }];
eq('elder thing 有迷你卡 vI', S.tokenRules.elder_thing(st), -3);
st.flags.dmVersion = 'II';
eq('elder thing 有迷你卡 vII', S.tokenRules.elder_thing(st), -5);
eq('tokenModifier 不叠加', S.tokenModifier(st, 'skull'), 0);

console.log('\n== 议程空洞 ==');
st = mk();
st.flags.dmHollows = [1, 2, 3, 4, 5].map(i => ({ owner: String(st.inv.id), cardId: 'h' + i, name: '空洞' + i }));
S.hooks.roundEnd(st);
eq('议程1 毁灭 +1', st.agenda.doom, 1);
eq('议程1 移除 3 个', st.flags.dmHollows.length, 2);
st.agenda.stage = 2;
st.flags.dmHollows = [1, 2, 3, 4].map(i => ({ owner: String(st.inv.id), cardId: 'h' + i, name: '空洞' + i }));
S.hooks.roundEnd(st);
eq('议程2 移除 2 个', st.flags.dmHollows.length, 2);

console.log('\n== 幕推进 ==');
st = mk(); p = st.players[0]; p.clues = 3;
S.hooks.clueGained(st);
eq('第1幕推进到第2幕', st.act.stage, 2);
eq('幕线索被扣除', p.clues, 0);
eq('第2幕卡', st.act.cardId, '09596');
p.clues = 1; st.flags.dmShadows = [];
S.hooks.clueGained(st);
eq('第2幕 v.I 推进到第3幕', st.act.stage, 3);
eq('第2幕线索被扣除', p.clues, 0);
st = mk(); p = st.players[0]; st.act.stage = 2; st.act.cardId = '09598';
st.flags.dmVersion = 'II'; st.flags.dmShadows = []; st.enemies = [{ clues: 4, health: 5, key: 'x' }];
p.clues = 0; S.hooks.clueGained(st);
eq('第2幕 v.II 敌人 4 线索推进', st.act.stage, 3);

console.log('\n== 地点能力 ==');
st = mk(); p = st.players[0];
p.location = P('09601'); st.round = 2;
// 09601 官方是「揭露诱饵后」的被动反应（每轮一次），不是可点行动。
const maleconActs = S.locationAbilitiesFor(st, st.locations[P('09601')], p).filter(function(a) { return /马赛奥/.test(a.label); });
eq('09601 不再提供可点行动', maleconActs.length, 0);
st.flags.dmMinis = [{ uid: 'a', kind: 'decoy', loc: P('09601') }, { uid: 'b', kind: 'decoy', loc: P('09601') }, { uid: 'c', kind: 'decoy', loc: P('09601') }];
S.exposeConcealedMini(st, p, P('09601'), 'a');
eq('揭露诱饵后连锁再揭露一张（每轮一次）', miniAt(st, P('09601')).length, 1);
eq('马赛奥大道每轮标记', st.flags.dmMaleconRound, 2);
S.exposeConcealedMini(st, p, P('09601'), 'c');
eq('同轮第二次揭露诱饵不再连锁', miniAt(st, P('09601')).length, 0);
st = mk(); p = st.players[0]; p.location = P('09601'); st.round = 5;
st.flags.dmMinis = [{ uid: 'a', kind: 'decoy', loc: P('09601') }, { uid: 'b', kind: 'decoy', loc: P('09601') }];
S.exposeConcealedMini(st, p, P('09601'), 'a');
eq('新的一轮可以再次触发', miniAt(st, P('09601')).length, 0);
eq('新的一轮标记更新', st.flags.dmMaleconRound, 5);
st = mk(); p = st.players[0]; p.location = P('09602');
st.flags.dmHollows = [{ owner: String(p.id), cardId: '01006', name: '旧钥匙' }];
let r = use(st, p, '热带花园');
ok('热带花园取回空洞', r.ok);
eq('空洞减少', st.flags.dmHollows.length, 0);
ok('空洞卡回到手牌', p.hand.indexOf('01006') >= 0);
st = mk(); p = st.players[0]; p.location = P('09602');
st.flags.dmHollows = [{ owner: String(p.id), cardId: '01006', name: '旧钥匙' }];
st.flags.lastTestMargin = 4;
S.hooks.investigate(st, { location: st.locations[P('09602')], success: true, inv: p });
eq('热带花园调查超 3 点自动取回空洞', st.flags.dmHollows.length, 0);
st = mk(); p = st.players[0]; p.location = P('09602'); p.hand = ['01006'];
st.flags.lastTestMargin = -3;
S.hooks.investigate(st, { location: st.locations[P('09602')], success: false, inv: p });
eq('热带花园调查失败低 3 点手牌变空洞', st.flags.dmHollows.length, 1);
eq('失败后手牌减少', p.hand.length, 0);

st = mk(); p = st.players[0]; p.location = P('09603'); p.resources = 5;
r = use(st, p, '哈瓦那大剧院');
ok('大剧院能力可用', r.ok);
eq('花费 2 资源', p.resources, 3);
eq('隐藏值 -2', S.shroudModifier(st, p, st.locations[P('09603')], 4), 2);
eq('大剧院每回合标记', st.flags.dmGranRound, st.round);

st = mk(); p = st.players[0]; p.location = P('09604'); p.stats.int = 50;
st.flags.dmMinis = [{ uid: 'c', kind: 'enemy', loc: P('09604'), enemyKey: 'x' }];
p.clues = 0;
/* 该能力内部用 Math.random 抽混沌标记，固定随机源避免自动失败标记造成的随机抖动。 */
const __rand = Math.random; Math.random = () => 0.42;
r = use(st, p, '海景游艇俱乐部');
Math.random = __rand;
ok('游艇俱乐部能力可用', r.ok);
eq('游艇俱乐部不发现线索', p.clues, 0);
ok('游艇俱乐部查看迷你卡', st.flags.dmMinis.some(m => m.peeked));

st = mk(); p = st.players[0]; p.location = P('09605');
st.flags.dmMinis = [{ uid: 'd', kind: 'decoy', loc: P('09605') }];
r = use(st, p, '广场酒店');
ok('广场酒店能力可用', r.ok);
eq('广场酒店受 1 恐惧', p.horror, 1);
ok('广场酒店查看迷你卡', st.flags.dmMinis.some(m => m.peeked));

st = mk(); p = st.players[0]; p.location = P('09605');
st.flags.dmMinis = [{ uid: 'e', kind: 'decoy', loc: P('09605') }];
use(st, p, '广场酒店');
r = use(st, p, '广场酒店');
ok('广场酒店每轮一次', !r.ok);

console.log('\n== 09600b 与隐藏值 ==');
st = mk(); p = st.players[0]; addPlayer(st, 'p2'); p.location = CAFE_B;
st.locations[CAFE_B].clues = 0;
S.hooks.enterLocation(st, { to: CAFE_B });
eq('无线索补到 1/人', st.locations[CAFE_B].clues, 2);
st.enemies = [{ traits: '域外', health: 3, location: CAFE_B }];
eq('域外敌人隐藏 -1', S.shroudModifier(st, p, st.locations[CAFE_B], 5), 4);

console.log('\n== 遭遇与空洞 ==');
st = mk(); p = st.players[0];
eq('09608 注册', S.encounters.find(c => c.cardId === '09608').effect, 'dmBodySnatched');
p.discard = ['01006', '01007']; p.hand = [];
S.hooks.testFlowFinished(st, { success: false, token: 'tablet', invId: p.id, committedEntries: [{ id: '01006' }, { id: '01007' }] });
eq('石板失败投入卡全部空洞', st.flags.dmHollows.length, 2);
eq('投入卡离开弃牌堆', p.discard.length, 0);
st.difficulty = 'hard';
S.hooks.testFlowFinished(st, { success: true, token: 'tablet', invId: p.id, committedEntries: [{ id: '01006' }] });
eq('困难/专家成功也空洞', st.flags.dmHollows.length, 3);
st.difficulty = 'standard';
p.discard = ['01007'];
S.hooks.testFlowFinished(st, { success: true, token: 'tablet', invId: p.id, committedEntries: [] });
eq('普通成功不额外空洞', st.flags.dmHollows.length, 3);

st = mk(); p = st.players[0]; st.flags.dmMinis = [{ uid: 'x', kind: 'decoy', loc: p.location }];
S.hooks.testFlowFinished(st, { success: false, token: 'cultist', invId: p.id });
ok('邪教徒失败放诱饵', miniAt(st, p.location).length >= 2);

st = mk(); p = st.players[0]; p.health = 10; p.damage = 0;
st.flags.dmMinis = [{ uid: 'y', kind: 'decoy', loc: p.location }];
S.hooks.testFlowFinished(st, { success: false, token: 'elder_thing', invId: p.id });
eq('古神失败有迷你卡受 1 伤害', p.damage, 1);
st.damage = undefined; st.difficulty = 'hard'; p.damage = 0;
S.hooks.testFlowFinished(st, { success: false, token: 'elder_thing', invId: p.id });
eq('困难古神失败受 2 伤害', p.damage, 2);

console.log('\n== 德西与敌人钩子 ==');
st = mk(); p = st.players[0];
let desi = { id: 'd1', key: '09606a', name: '德西', traits: '人形. 同志会. 精英', location: p.location, health: 10, engaged: true, engagedWith: [p.id] };
p.engagedWith = ['d1']; st.enemies = [desi];
let rep = S.hooks.enemyWouldDamage(st, { enemy: desi, inv: p, amount: 2 });
ok('场景1德西受伤改为自动躲避', rep && rep.prevented);
ok('德西横置', desi.exhausted);
eq('德西与调查员解除交战', p.engagedWith.length, 0);

st = mk(); p = st.players[0]; st.act.stage = 3;
let d1 = { id: 'd1', key: '09606a', name: '德西1', traits: '人形. 同志会. 精英', location: p.location, health: 10 };
let d2 = { id: 'd2', key: '09607a', name: '德西2', traits: '人形. 同志会. 精英', location: p.location, health: 10 };
st.enemies = [d1, d2]; st.flags.lastTestMargin = 3;
S.hooks.evade(st, { enemy: d1, inv: p, success: true });
eq('躲避超过 2 点另一张德西受 2 伤害', d2.health, 8);
S.hooks.enemyDefeated(st, { enemy: d1 });
ok('第三幕击败德西结束游戏', st.phase === 'ended' && st.resolution && st.resolution.result === 'R1');

st = mk(); p = st.players[0]; p.location = CAFE_B; p.clues = 0;
st.enemies = [{ key: '09726a', name: '打手', traits: '人形. 同志会', location: CAFE_B, health: 5 }];
S.hooks.enemyDamaged(st, { enemy: st.enemies[0], amount: 4, inv: p });
eq('同志会敌人受伤在月下餐厅发现线索', p.clues, 2);

st = mk(); p = st.players[0]; p.location = CAFE_B; p.health = 10; p.damage = 0;
st.flags.dmVersion = 'II'; st.act.stage = 1; st.flags.dmShadows = [{ key: 'a' }, { key: 'b' }];
S.hooks.enemyPhaseEnd(st);
eq('v.II 第1幕月下餐厅受阴影伤害', p.damage, 2);

console.log('\n== 迷你卡揭露 ==');
st = mk(); p = st.players[0];
st.flags.dmMinis = [{ uid: 'z', kind: 'decoy', loc: p.location }];
ok('暴露迷你卡', S.exposeConcealedMini(st, p, p.location, 'z'));
eq('暴露后移除', miniAt(st, p.location).length, 0);

console.log('\n== 议程背面选择 ==');
st = mk(); p = st.players[0];
S.hooks.agendaAdvanced(st, {});
eq('议程背面打开选择', st.pendingChoice && st.pendingChoice.id, 'dmAgendaBack');
const enemiesBefore = (st.encounter.deck || []).filter(c => c.enemy).length;
E.act(st, { type: 'choose', choice: 'enemy' }, p.id, () => 0.2);
eq('议程背面选择被引擎结算', st.pendingChoice, null);
eq('搜走 1 张敌人', (st.encounter.deck || []).filter(c => c.enemy).length, enemiesBefore - 1);
ok('搜到的敌人进入阴影', (st.flags.dmShadows || []).length === 1);

console.log('\n== 隐匿迷你卡（官方 Concealed X）==');
st = mk(); addPlayer(st, 'scholar2');
S.hooks.actAdvanced(st, { stage: 2 });
const shDesi = (st.flags.dmShadows || []).find(s => s.key === '09606a');
eq('隐匿值 2', shDesi && shDesi.concealed, 2);
const atA = miniAt(st, CAFE_A);
eq('该地点正好 2 张迷你卡', atA.length, 2);
eq('其中只有 1 张是真敌人', atA.filter(m => m.kind === 'enemy').length, 1);
ok('选项文案不暴露真假', S.concealedMiniOptions(st, CAFE_A).every(o => /隐匿迷你卡/.test(o.label) && !/诱饵|敌人/.test(o.label)));
const decoyM = atA.find(m => m.kind === 'decoy');
S.exposeConcealedMini(st, st.players[0], CAFE_A, decoyM.uid);
eq('揭露诱饵后真敌人还在', miniAt(st, CAFE_A).filter(m => m.kind === 'enemy').length, 1);
ok('阴影未解除', (st.flags.dmShadows || []).some(s => s.key === '09606a'));
const enemyM = miniAt(st, CAFE_A).find(m => m.kind === 'enemy');
S.exposeConcealedMini(st, st.players[0], CAFE_A, enemyM.uid);
ok('揭露真敌人后阴影解除', !(st.flags.dmShadows || []).some(s => s.key === '09606a'));

console.log('\n== Result ==\npass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);
