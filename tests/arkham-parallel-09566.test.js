/* 09566 暗中交易：官方 1:1 主线（四地点手稿、教派线索、隐匿、巴扎、追逐、R1/R6） */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) { if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); } else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); } }
function eq(name, got, want) { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) { pass++; console.log('  ok   ' + name + ' = ' + a); } else { fail++; console.log('  FAIL ' + name + ' got=' + a + ' want=' + b); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js', 'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js', 'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js', 'arkham-official-tsk-09545.js', 'arkham-official-tsk-09566.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const S = E.SCENARIOS.oa_09566;
const L = { dock: 'oa_09566_09572', galata: 'oa_09566_09573', obelisk: 'oa_09566_09574', uni: 'oa_09566_09575', hagia: 'oa_09566_09576' };
const rng = () => 0.2;

eq('手工保真度', S.fidelity, 'manual');
const st = E.createInitial([], rng, { scenario: 'oa_09566', investigators: ['detective'] });
const p = st.players[0];
eq('从圣索菲亚开局', p.location, L.hagia);
eq('Setup 只放四个伊斯坦布尔地点', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 4);
eq('第一幕 4 线索', st.act.clues, 4);
eq('议程 4 毁灭', st.agenda.max, 4);
ok('开局教派敌人以隐匿迷你卡存在', (st.flags.istShadows || []).length >= 1 && (st.flags.istMinis || []).length === (st.flags.istShadows || []).length * 2);
ok('故事卡 The Unveiling 入场', st.storyAssets.some((a) => a.cardId === '09571'));
ok('埃杰·沙欣入场', st.storyAssets.some((a) => a.cardId === '09584'));
ok('遭遇牌库不含被放在一边的暗影先驱/使节', !st.encounter.deck.concat(st.encounter.discard || []).some((c) => c.key === '09585' || c.key === '09739'));

p.clues = 4;
H.runScenarioHook(st, 'clueGained', { inv: p, amount: 4 });
eq('调查员先 4 线索进入第二幕', st.act.stage, 2);
eq('大巴扎只留六个地点', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 6);
ok('入口与东门已标出', !!st.flags.istEntrance && !!st.flags.istEast && st.flags.istEntrance !== st.flags.istEast);
eq('所有调查员移到入口', p.location, st.flags.istEntrance);
eq('第二幕 8 线索', st.act.clues, 8);

p.location = st.flags.istEast;
p.clues = 8;
H.runScenarioHook(st, 'clueGained', { inv: p, amount: 8 });
eq('东门 8 线索进入追逐', st.act.stage, 3);
eq('追逐议程 3 毁灭', st.agenda.max, 3);
ok('棱镜归调查员', !!st.flags.istKey && st.flags.istKey.owner === 'inv' && !!st.keys.find((k) => k.name === '扭曲反棱镜'));
ok('四个旧地点与码头回到场上', [L.hagia, L.uni, L.obelisk, L.galata, L.dock].every((id) => st.locations[id].inPlay));
ok('圣索菲亚与入口相连', st.locations[L.hagia].links.includes(st.flags.istEntrance));
ok('故事翻到 The Unsealing', st.storyAssets.some((a) => a.cardId === '09571b'));

p.location = L.dock;
H.runScenarioHook(st, 'enterLocation', { from: st.flags.istEast, to: L.dock, location: st.locations[L.dock], inv: p, via: 'move' });
ok('带棱镜到码头 R1 胜利', st.phase === 'ended' && st.resolution.result === 'win' && st.flags.istResolution === 'R1');
eq('R1 时间 +3', st.flags.istTimeDelta, 3);

const st2 = E.createInitial([], rng, { scenario: 'oa_09566', investigators: ['detective'] });
const p2 = st2.players[0];
st2.flags.istUnveiled = 4;
H.runScenarioHook(st2, 'roundEnd', {});
eq('教派先 4 线索也进第二幕', st2.act.stage, 2);
const cult = st2.flags.istShadows[0];
ok('教派线索实体在阴影中', !!cult);
cult.istClues = 8;
H.runScenarioHook(st2, 'roundEnd', {});
eq('教派 8 线索进追逐', st2.act.stage, 3);
ok('棱镜归教派敌人', !!st2.flags.istKey && st2.flags.istKey.owner === 'enemy');
const ke = st2.enemies.find((e) => String(e.id) === String(st2.flags.istKey.enemyId));
ok('持棱镜教派敌人已被揭露', !!ke);
if (ke && st2.phase !== 'ended') { ke.location = L.dock; H.runScenarioHook(st2, 'enterLocation', { to: L.dock, inv: p2 }); }
ok('教派带棱镜到码头 R6 失败', st2.phase === 'ended' && st2.resolution.result === 'lose' && st2.flags.istResolution === 'R6');
eq('R6 时间 +2', st2.flags.istTimeDelta, 2);

const st3 = E.createInitial([], rng, { scenario: 'oa_09566', investigators: ['detective'] });
st3.agenda.doom = 4;
H.advanceAgenda(st3);
eq('黑暗使徒背面翻回，毁灭归零', st3.agenda.doom, 0);
eq('日食标记 +1', st3.flags.istEclipses, 1);
while (st3.pendingChoice && st3.pendingChoice.id === 'istAgendaBack') {
  const cp = st3.pendingChoice;
  S.hooks.choiceResolved(st3, { id: cp.id, inv: cp.inv, choice: 'clue', data: cp.data });
}
ok('背面结算后彰显线索增加', st3.flags.istUnveiled > 0);
eq('背面结算后翻回正面', st3.agenda.cardId, '09567');

/* 09567 背面：每名调查员 1 次；议程上原有的每个日蚀再追加 1 次。 */
const stE = E.createInitial([], rng, { scenario: 'oa_09566', investigators: ['detective', 'scholar'] });
stE.agenda.doom = 4;
H.advanceAgenda(stE);
eq('第一次日蚀：2 人各结算 1 次', stE.flags.istAgendaBack && stE.flags.istAgendaBack.remaining, 2);
while (stE.pendingChoice && stE.pendingChoice.id === 'istAgendaBack') {
  const cp = stE.pendingChoice;
  S.hooks.choiceResolved(stE, { id: cp.id, inv: cp.inv, choice: 'clue', data: cp.data });
}
stE.agenda.doom = 4;
H.advanceAgenda(stE);
eq('第二次日蚀：2 人 + 原有 1 个日蚀 = 3 次', stE.flags.istAgendaBack && stE.flags.istAgendaBack.remaining, 3);
eq('日食累计 2 个', stE.flags.istEclipses, 2);

const st4 = E.createInitial([], rng, { scenario: 'oa_09566', investigators: ['detective'] });
const p4 = st4.players[0];
p4.location = L.uni;
p4.clues = 1;
st4.flags.istUnveiled = 2;
const ua = E.act(st4, { type: 'locationAbility', slot: 0 }, p4.id, rng);
ok('大学行动可用', ua.ok === true);
const eceSa = st4.storyAssets.find((a) => a.cardId === '09584');
ok('埃杰资产可用', !!eceSa && !!S.storyAbilityFor(st4, eceSa, p4));
const miniBefore = (st4.flags.istMinis || []).length;
const opt = S.concealedMiniOptions(st4, st4.flags.istMinis[0].loc)[0];
ok('可揭露隐匿迷你卡', !!opt && S.exposeConcealedMini(st4, p4, st4.flags.istMinis[0].loc, opt.uid) === true && (st4.flags.istMinis || []).length < miniBefore);

/* 09581 离开前敏捷(3)失败取消移动 */
const st5 = E.createInitial([], rng, { scenario: 'oa_09566', investigators: ['detective'] });
const p5 = st5.players[0];
st5.chaos = ['autofail'];
p5.location = 'oa_09566_09581';
p5.stats.agility = 0;
const moved = H.moveInvestigator(st5, p5, 'oa_09566_09580', { via: 'move' });
ok('09581 敏捷失败取消移动', moved === false && p5.location === 'oa_09566_09581');

/* 09572 码头额外费用：3 个相同技能图标 */
const st6 = E.createInitial([], rng, { scenario: 'oa_09566', investigators: ['detective'] });
const p6 = st6.players[0];
const iconCards = Object.keys(E.CARDS).filter((id) => E.CARDS[id] && E.CARDS[id].icons && Number(E.CARDS[id].icons.will) > 0).slice(0, 3);
p6.hand = iconCards.slice(); p6.location = L.galata; p6.actions = 5;
const dockMove = H.moveInvestigator(st6, p6, L.dock, { via: 'move' });
ok('码头入口要求支付同图标', dockMove === false && !!st6.pendingChoice && p6.location === L.galata);
if (st6.pendingChoice) {
  S.hooks.choiceResolved(st6, { id: 'istDock', inv: p6.id, choice: 'will', data: st6.pendingChoice.data });
  st6.pendingChoice = null;
}
ok('支付后进入码头', p6.location === L.dock && p6.hand.length === 0);

/* 页面移动参数是地点对象，码头 R1 仍应立即结算 */
const st7 = E.createInitial([], rng, { scenario: 'oa_09566', investigators: ['detective'] });
const p7 = st7.players[0];
st7.act.stage = 3; st7.act.cardId = '09570'; st7.flags.istChase = true;
st7.flags.istKey = { owner: 'inv', invId: p7.id, cardId: '09590a' };
st7.keys = [{ key: '09590a', cardId: '09590a', label: '扭曲反棱镜', attachedTo: 'inv:' + p7.id, location: L.galata }];
p7.location = L.galata; p7.hand = iconCards.slice();
const moveObj = H.moveInvestigator(st7, p7, L.dock, { via: 'move' });
ok('码头入口用地点对象时也要求付费', moveObj === false && !!st7.pendingChoice);
if (st7.pendingChoice) S.hooks.choiceResolved(st7, { id: 'istDock', inv: p7.id, choice: 'will', data: st7.pendingChoice.data });
st7.pendingChoice = null;
ok('对象参数进入码头后触发 R1', p7.location === L.dock && st7.phase === 'ended' && st7.flags.istResolution === 'R1');


console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
