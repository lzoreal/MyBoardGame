/* 08549《致命幻景》官方 1:1 专项测试。 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-eote-ice.js', 'arkham-official-eote-mirage.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_08549;
const P = (x) => 'oa_08549_' + x;

function mk(flags) { return E.createInitial([], () => 0.2, { scenario: 'oa_08549', investigators: ['detective'], flags: flags || {} }); }
function use(st, p, label) {
  const list = S.locationAbilitiesFor(st, st.locations[p.location], p) || [];
  const slot = list.findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到 ' + label + ' @' + p.location };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
function move(st, p, cid) { p.actions = 20; return E.act(st, { type: 'move', to: P(cid) }, p.id, () => 0.2); }
function choose(st, key) { st.pendingChoice.choice = key; S.hooks.choiceResolved(st); }
function chooseAfter(res, state, key) { if (state.pendingChoice) choose(state, key); return res; }

console.log('\n== Setup ==');
let st = mk();
let p = st.players[0];
eq('fidelity', S.fidelity, 'manual');
eq('start', st.start, P('08556'));
eq('19 个地点', Object.keys(st.locations).length, 19);
eq('只有记忆囚笼入场', Object.values(st.locations).filter((l) => l.inPlay).map((l) => l.cardId), ['08556']);
eq('记忆囚笼线索 3', st.locations[P('08556')].clues, 3);
eq('记忆囚笼隐藏 = 议程编号', S.shroudModifier(st, p, st.locations[P('08556')], 0), 1);
eq('act 1', st.act.cardId, '08553');
eq('agenda 1', st.agenda.cardId, '08550');
eq('agenda 15', st.agenda.max, 15);
eq('3 幕 3 议程', [S.act.length, S.agenda.length], [3, 3]);
eq('12 张遭遇（10 敌人 + 2 诡计）', S.encounters.length, 12);
eq('skull 初始 0', S.tokenRules.skull(st), 0);
eq('cultist/tablet/elder_thing/frost', ['cultist', 'tablet', 'elder_thing', 'frost'].map((t) => S.tokenRules[t]), [-2, -3, -4, -2]);

console.log('\n== 幻景翻面：记忆囚笼 ==');
p.clues = 9;
let ab = S.locationAbilitiesFor(st, st.locations[p.location], p);
ok('囚笼有深入幻景', ab.some((a) => /深入幻景/.test(a.label)));
ab = use(st, p, '深入幻景');
ok('翻面进入选择', ab.ok === true && !!st.pendingChoice, ab.msg || '');
eq('消耗 1/人线索', p.clues, 8);
eq('三个下一层选项', st.pendingChoice.options.map((o) => o.key), ['loc:' + P('08557'), 'loc:' + P('08558'), 'loc:' + P('08559')]);
choose(st, 'loc:' + P('08557'));
ok('大本营入场', st.locations[P('08557')].inPlay === true && st.locations[P('08557')].revealed === true);
ok('囚笼保留并可再次翻面', st.locations[P('08556')].inPlay === true && S.locationAbilitiesFor(st, st.locations[P('08556')], p).some((a) => /深入幻景/.test(a.label)));
ok('大本营与囚笼相连', st.locations[P('08557')].links.indexOf(P('08556')) >= 0 && st.locations[P('08556')].links.indexOf(P('08557')) >= 0);

console.log('\n== 地点层级与线索削减 ==');
ok('移动到大本营', move(st, p, '08557').ok === true && p.location === P('08557'));
eq('大本营线索 3', st.locations[P('08557')].clues, 3);
p.clues = 20;
ab = use(st, p, '深入幻景');
ok('大本营翻面', ab.ok === true && !!st.pendingChoice);
choose(st, 'loc:' + P('08562'));
ok('沿海水域入场', st.locations[P('08562')].inPlay === true);
p.location = P('08556');
ab = use(st, p, '深入幻景');
choose(st, 'loc:' + P('08558'));
eq('菲奥多西亚号甲板因沿海水域已入场 -1/人', st.locations[P('08558')].clues, 2);
eq('甲板隐藏 1', st.locations[P('08558')].shroud, 1);

console.log('\n== 最终层：记忆精英 ==');
p.location = P('08558');
p.clues = 20;
ab = use(st, p, '深入幻景');
ok('菲奥多西亚号甲板翻面', ab.ok === true && !!st.pendingChoice);
eq('甲板下一层（沿海水域已入场）', st.pendingChoice.options.map((o) => o.key), ['loc:' + P('08560'), 'loc:' + P('08565')]);
choose(st, 'loc:' + P('08560'));
ok('树篱迷宫入场', st.locations[P('08560')].inPlay === true);
p.location = P('08560');
p.clues = 20;
ab = use(st, p, '深入幻景');
ok('树篱迷宫翻面直接生成摩艾', ab.ok === true && st.locations[P('08572')].inPlay === true, ab.msg || '');
ok('摩艾石像入场', st.locations[P('08572')].inPlay === true);
p.location = P('08572');
p.clues = 20;
ab = use(st, p, '深入幻景');
ok('摩艾翻面生成记忆', ab.ok === true && st.enemies.length === 1, ab.msg || '');
let foe = st.enemies[0];
eq('08582 数值', [foe.cardId, foe.fight, foe.evade, foe.health, foe.damage, foe.horror], ['08582', 3, 5, 4, 1, 1]);
eq('08582 警戒', foe.alert, true);
ok('08582 有猎物与翻面', !!foe.prey && foe.custom === 'fmMemory');

console.log('\n== 击败记忆：Resolute 与胜利区 ==');
E.helpers.damageEnemy(st, foe, 99);
ok('记忆被击败', st.enemies.every((e) => e.health <= 0), JSON.stringify(st.enemies.map((e) => [e.name, e.health])));
eq('坚决的队员', st.flags.fmResolute, ['罗尔德·埃尔斯沃思']);
ok('故事卡进入胜利区', st.victoryDisplay.some((x) => x.cardId === '08582' && x.story === true));
eq('story 计数用于 skull', S.tokenRules.skull(st), -1);
ok('击败后可选择推进', !!st.pendingChoice && st.pendingChoice.id === 'fmAdvance');
choose(st, 'stay');
eq('继续探索仍在本局', st.phase, 'investigation');
eq('已生成的记忆不再生成', S.locationAbilitiesFor(st, st.locations[P('08572')], p).some((a) => /深入幻景/.test(a.label)), false);

console.log('\n== 已阵亡队员的最终记忆 ==');
let st2 = mk({ fmPartnerDead: { '伊里亚·阿什瓦克': true } });
let q = st2.players[0];
q.clues = 30;
q.location = P('08556');
chooseAfter(use(st2, q, '深入幻景'), st2, 'loc:' + P('08557'));
q.location = P('08557');
chooseAfter(use(st2, q, '深入幻景'), st2, 'loc:' + P('08561'));
ok('荒废车站入场', st2.locations[P('08561')].inPlay === true);
q.location = P('08561');
use(st2, q, '深入幻景');
ok('阿拉斯加荒野入场', st2.locations[P('08567')].inPlay === true);
q.location = P('08567');
q.clues = 30;
use(st2, q, '深入幻景');
ok('已阵亡队员直接结算记忆', st2.victoryDisplay.some((x) => x.cardId === '08567'));
eq('所有调查员移回囚笼', q.location, P('08556'));
eq('地点离开游戏', st2.locations[P('08567')].inPlay, false);
ok('可推进当前幕', !!st2.pendingChoice && st2.pendingChoice.id === 'fmAdvance');

console.log('\n== 议程与混乱标记 ==');
eq('议程快速移动存在', S.locationAbilitiesFor(st, st.locations[P('08572')], p).some((a) => /记忆囚笼/.test(a.label)), true);
st.inv = p; p.sanity = 10; p.horror = 0; p.location = P('08572');
const warp = use(st, p, '记忆囚笼');
ok('快速回到囚笼', warp.ok === true && p.location === P('08556'), warp.msg || '');
st.pendingChoice = null;
const beforeClues = st.locations[P('08556')].clues;
S.hooks.testResolved(st, { token: 'cultist', success: false, inv: p, successBy: -1 });
ok('邪教徒失败放线索', st.locations[P('08556')].clues === beforeClues + 1);
st.pendingChoice = null;
S.hooks.testResolved(st, { token: 'tablet', success: false, inv: p, successBy: -1 });
eq('石板失败回囚笼', p.location, P('08556'));

console.log('\n== 遭遇与敌人表 ==');
const mist = S.encounters.find((x) => x.cardId === '08585');
const ana = S.encounters.find((x) => x.cardId === '08586');
ok('易散之雾附属字段', mist && mist.attach === true && mist.custom === 'fmMist');
ok('回首往事险境', ana && ana.peril === true && ana.custom === 'fmAnamnesis');
eq('全部记忆敌人注册', Object.keys(S.enemies).length, 10);
eq('08575 数值', [S.enemies.oa_e_08549_08575.fight, S.enemies.oa_e_08549_08575.evade, S.enemies.oa_e_08549_08575.health], [5, 2, 3]);
eq('08580 数值', [S.enemies.oa_e_08549_08580.fight, S.enemies.oa_e_08549_08580.evade, S.enemies.oa_e_08549_08580.horror], [4, 4, 2]);
eq('08584 冷漠猎手', [S.enemies.oa_e_08549_08584.aloof, S.enemies.oa_e_08549_08584.hunter], [true, true]);

console.log('\n== 结局 ==');
st = mk(); p = st.players[0]; p.clues = 30;
chooseAfter(use(st, p, '深入幻景'), st, 'loc:' + P('08558'));
p.location = P('08558'); chooseAfter(use(st, p, '深入幻景'), st, 'loc:' + P('08560'));
p.location = P('08560'); chooseAfter(use(st, p, '深入幻景'), st, 'loc:' + P('08572'));
p.location = P('08572'); p.clues = 30; use(st, p, '深入幻景');
E.helpers.damageEnemy(st, st.enemies[0], 99);
choose(st, 'advance');
eq('推进当前幕返回现实', st.phase, 'ended');
eq('结局为胜利', st.resolution && st.resolution.result, 'win');

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
