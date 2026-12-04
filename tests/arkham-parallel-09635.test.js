/* 09635《战争疮痍 / Dogs of War》专项测试。
   依据官方设置核对表：时间/接受拒绝→三版本；每版 7 地点（5 固定 + 该版证券交易所 + 地下陵墓）；
   4 个钥匙节点落在 4 个 Locus Site；版本一每个节点 1 毁灭；版本一骑士为被守护对象（09654b）。
   另测法罗斯之光双面、幕/议程目标、混沌袋、地点能力与遭遇。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-card-effects.js', 'arkham-tsk-encounter-sets.js', 'arkham-official-tsk-09635.js'].forEach(f => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine, S = E.SCENARIOS.oa_09635, H = E.helpers;
const P = x => 'oa_09635_' + x;
const B1 = P('09642'), B2 = P('09643'), B3 = P('09644');
const WIN = P('09645'), VIC = P('09646'), QAI = P('09647'), COR = P('09648'), ZAN = P('09649');
const C1 = P('09650'), C2 = P('09651'), C3 = P('09652');
const SITES = [WIN, VIC, COR, ZAN];
const mk = (version, difficulty, flags) => E.createInitial([], () => 0.2, {
  scenario: 'oa_09635', investigators: ['detective'], difficulty: difficulty || 'standard',
  flags: Object.assign({ dwVersion: version || 'I' }, flags || {})
});
const lociOf = st => st.enemies.filter(e => e.isLocus && e.health > 0);

console.log('\n== Setup I（时间<20，接受）==');
let st = mk('I');
eq('manual', S.fidelity, 'manual');
ok('how 1:1', /1:1/.test(S.how));
ok('has setup array', Array.isArray(S.setup) && S.setup.length > 0);
ok('hooks present', !!S.hooks && Object.keys(S.hooks).length >= 10);
eq('start', st.start, QAI);
eq('act card', st.act.cardId, '09639');
eq('agenda card', st.agenda.cardId, '09636');
eq('agenda max 12', st.agenda.max, 12);
eq('7 locations in play', Object.keys(st.locations).filter(k => st.locations[k].inPlay !== false).length, 7);
eq('Bourse shroud/clues 2/2', [st.locations[B1].shroud, st.locations[B1].clues], [2, 2]);
eq('Catacombs 5/2', [st.locations[C1].shroud, st.locations[C1].clues], [5, 2]);
eq('Qaitbay 3/1', [st.locations[QAI].shroud, st.locations[QAI].clues], [3, 1]);
ok('all in-play sites wired to Bourse', [WIN, VIC, QAI, COR, ZAN, C1].every(id => st.locations[id].links.includes(B1)));
eq('4 key loci', lociOf(st).length, 4);
ok('loci on 4 Locus Sites', SITES.every(id => lociOf(st).some(e => e.location === id)));
ok('locus card 09653a 3hp', lociOf(st).every(e => e.locusCard === '09653a' && e.health === 3));
eq('v.I doom on each locus', lociOf(st).map(e => e.doom), [1, 1, 1, 1]);
ok('no Knight enemy in v.I', !st.enemies.some(e => e.key === '09654a'));
const guard = S.knightGuard(st);
ok('Knight as guarded asset', !!guard && guard.location === B1);
eq('guard hp 4 per investigator', guard.maxHealth, 4);
ok('Beast A at Catacombs', st.enemies.find(e => e.key === '09655a').location === C1);
ok('light key stable at Bourse', st.keys.some(k => k.key === '09659a' && k.side === 'stable' && k.location === B1));
eq('light story asset', st.storyAssets.filter(a => a.key === 'dwLight').length, 1);
ok('v.I Catacombs blocked while loci live', st.locations[C1].noEnter === true);
ok('v.I Bourse not blocked for investigators', st.locations[B1].noEnter === false);
eq('v.I deck = official 30 (DoW 6 + shared 24)', st.encounter.deck.length, 30);
eq('official v.I total 30', S.encounterSpec.I.total, 30);

console.log('\n== 版本判定（时间 + 接受/拒绝）==');
st = mk(null, 'standard', { dwVersion: undefined, dwTime: 12, dwChoice: 'accept' });
eq('time 12 accept -> v.I', st.flags.dwVersion, 'I');
st = mk(null, 'standard', { dwVersion: undefined, dwTime: 12, dwChoice: 'refuse' });
eq('time 12 refuse -> v.II', st.flags.dwVersion, 'II');
st = mk(null, 'standard', { dwVersion: undefined, dwTime: 21, dwChoice: 'accept' });
eq('time 21 -> v.III', st.flags.dwVersion, 'III');

console.log('\n== Setup II ==');
st = mk('II');
eq('act II', st.act.cardId, '09640');
eq('agenda II 14', st.agenda.max, 14);
eq('agenda card II', st.agenda.cardId, '09637');
ok('Bourse II locked', st.locations[B2].revealed === false && st.locations[B2].noEnter === true);
eq('Bourse II keeps 3 clues while locked', st.locations[B2].clues, 3);
ok('Catacombs II = 09652 playable', st.locations[C3].inPlay !== false && st.locations[C1].inPlay === false);
eq('4 loci 09653b 6hp', lociOf(st).length, 4);
ok('loci v.II 6hp / no doom', lociOf(st).every(e => e.locusCard === '09653b' && e.health === 6 && !e.doom));
ok('Knight enemy at locked Bourse', st.enemies.find(e => e.key === '09654a').location === B2);
eq('light attached to Knight', st.keys.find(k => k.key === '09659a').enemyId, st.enemies.find(e => e.key === '09654a').id);
ok('no Beast in v.II', !st.enemies.some(e => e.key === '09655a' || e.key === '09655b'));
eq('v.II deck = official 29 (DoW 6 + Cleanup Crew 5 + shared 18)', st.encounter.deck.length, 29);
eq('official v.II total 29', S.encounterSpec.II.total, 29);

console.log('\n== Setup III ==');
st = mk('III');
eq('act III', st.act.cardId, '09641');
eq('agenda III', st.agenda.cardId, '09638');
ok('Catacombs III locked', st.locations[C2].revealed === false && st.locations[C2].noEnter === true);
ok('Bourse III revealed', st.locations[B3].revealed === true);
ok('light at locked Catacombs', st.keys.find(k => k.key === '09659a').location === C2);
ok('Beast B only', !!st.enemies.find(e => e.key === '09655b') && !st.enemies.some(e => e.key === '09655a'));
ok('no Knight in v.III', !st.enemies.some(e => e.key === '09654a'));
eq('Beast B hp 5', st.enemies.find(e => e.key === '09655b').health, 5);
eq('Beast B fight/evade 3/4', [st.enemies.find(e => e.key === '09655b').fight, st.enemies.find(e => e.key === '09655b').evade], [3, 4]);
eq('4 loci v.III 6hp', lociOf(st).length, 4);
eq('official v.III total 36', S.encounterSpec.III.total, 36);

console.log('\n== 官方数值 ==');
eq('Knight 4/3 1/2 victory1', [E.ENEMIES['09654a'].fight, E.ENEMIES['09654a'].evade, E.ENEMIES['09654a'].damage, E.ENEMIES['09654a'].horror, E.ENEMIES['09654a'].victory], [4, 3, 1, 2, 1]);
ok('Knight 4 hp per investigator', E.ENEMIES['09654a'].healthPerInvestigator === true && E.ENEMIES['09654a'].health === 4);
eq('Beast A 3/4 2/2 hp3', [E.ENEMIES['09655a'].fight, E.ENEMIES['09655a'].evade, E.ENEMIES['09655a'].damage, E.ENEMIES['09655a'].horror, E.ENEMIES['09655a'].health], [3, 4, 2, 2, 3]);
eq('Beast B 3/4 2/2 hp5', [E.ENEMIES['09655b'].fight, E.ENEMIES['09655b'].evade, E.ENEMIES['09655b'].damage, E.ENEMIES['09655b'].horror, E.ENEMIES['09655b'].health], [3, 4, 2, 2, 5]);
eq('Scarlet Beast 2/4 hp4 1/1', [E.ENEMIES['09656'].fight, E.ENEMIES['09656'].evade, E.ENEMIES['09656'].health, E.ENEMIES['09656'].damage, E.ENEMIES['09656'].horror], [2, 4, 4, 1, 1]);
ok('Scarlet Beast alert/hunter/retaliate', E.ENEMIES['09656'].alert && E.ENEMIES['09656'].hunter && E.ENEMIES['09656'].retaliate);
ok('Provocateur aloof+patrol', E.ENEMIES['09657'].aloof && E.ENEMIES['09657'].patrol);
eq('Provocateur 4/3 hp2 0/1', [E.ENEMIES['09657'].fight, E.ENEMIES['09657'].evade, E.ENEMIES['09657'].health, E.ENEMIES['09657'].damage, E.ENEMIES['09657'].horror], [4, 3, 2, 0, 1]);
ok('Coterie agents concealed 2', E.ENEMIES['dwAgentA'].concealed === 2);
eq('Locus Site shrouds', SITES.map(id => st.locations[id].shroud), [2, 4, 2, 3]);

console.log('\n== 幕目标与结局 ==');
st = mk('I');
ok('v.I act not player-advanced', typeof S.canAdvanceAct(st) === 'string');
st.agenda.doom = 16;
S.hooks.agendaDoomGuard(st);
eq('v.I effective 12 -> act back -> R1', st.resolution && st.resolution.result, 'R1');

st = mk('I');
st.locations[WIN].doom = 2; st.agenda.doom = 16;
S.hooks.agendaDoomGuard(st);
ok('other-card doom suppresses agenda', st.phase !== 'ended');

st = mk('I');
guard.health = 2;
S.knightGuard(st).health = 2;
// 场上无钥匙节点 + 敌人在证券交易所攻击 → 骑士视为钥匙节点被击败 → R3
st.enemies.filter(e => e.isLocus).forEach(e => { e.health = 0; });
const beast1 = st.enemies.find(e => e.key === '09655a');
beast1.location = B1;
S.hooks.enemyPhaseStart(st);
S.hooks.enemyPhaseEnd(st);
eq('guard defeated -> R3', st.resolution && st.resolution.result, 'R3');

st = mk('II');
H.defeatEnemy(st, st.enemies.find(e => e.key === '09654a'));
eq('Knight defeat v.II -> R2', st.resolution && st.resolution.result, 'R2');
ok('light transferred away from Knight', st.keys.find(k => k.key === '09659a').enemyId === null);

st = mk('III');
H.defeatEnemy(st, st.enemies.find(e => e.key === '09655b'));
eq('Beast B defeat v.III -> R5 (deal)', st.resolution && st.resolution.result, 'R5');
st = mk('III', 'standard', { dwSide: 'sirry' });
H.defeatEnemy(st, st.enemies.find(e => e.key === '09655b'));
eq('Beast B defeat v.III -> R6 (sirry)', st.resolution && st.resolution.result, 'R6');

st = mk('II');
ok('v.II objective unmet blocks advance', typeof S.canAdvanceAct(st) === 'string');
st.inv.clues = 0;
let k2 = st.keys.find(k => k.key === '09659a');
k2.holder = st.inv.id; k2.enemyId = null;
eq('v.II objective met by light control', S.canAdvanceAct(st), null);

console.log('\n== 议程背面 ==');
st = mk('II');
st.agenda.doom = 14; H.advanceAgenda(st);
ok('agenda back choice offered', !!(st.pendingChoice && st.pendingChoice.id === 'dwAgendaBack'));
let r = E.act(st, { type: 'choose', choice: 'endure' });
ok('endure ok', r.ok);
eq('doom reset to 10', st.agenda.doom, 10);
eq('physical trauma applied', st.inv.physicalTrauma, 1);
eq('1 direct damage', st.inv.damage, 1);

st = mk('III');
st.agenda.doom = 14; H.advanceAgenda(st);
r = E.act(st, { type: 'choose', choice: 'resign' });
eq('resigned result', st.resolution && st.resolution.result, 'resign');

console.log('\n== 钥匙节点与封锁 ==');
st = mk('II');
ok('Bourse locked before loci die', st.locations[B2].revealed === false && st.locations[B2].noEnter === true);
lociOf(st).forEach(e => H.defeatEnemy(st, e));
ok('Bourse revealed after all 4 loci destroyed', st.locations[B2].revealed === true && st.locations[B2].noEnter === false);
eq('Bourse clues 3 after reveal', st.locations[B2].clues, 3);

st = mk('I');
ok('Catacombs locked at start', st.locations[C1].noEnter === true);
lociOf(st).forEach(e => H.defeatEnemy(st, e));
ok('Catacombs open after all loci destroyed', st.locations[C1].noEnter === false);

st = mk('III');
st.agenda.doom = 6;
S.hooks.roundEnd(st);
ok('Catacombs revealed at 6 doom', st.locations[C2].revealed === true && st.locations[C2].noEnter === false);

st = mk('I');
const beastA = st.enemies.find(e => e.key === '09655a');
H.defeatEnemy(st, beastA);
ok('Beast A not defeated', st.enemies.some(e => e.key === '09655a' && e.health > 0));
eq('Beast A healed fully', beastA.health, beastA.maxHealth);
ok('Beast A exhausted at Catacombs', beastA.exhausted === true && beastA.location === C1);

st = mk('III');
const beastB = st.enemies.find(e => e.key === '09655b');
const mv = { enemy: beastB, from: C2, to: QAI, blocked: false };
S.hooks.enemyWouldMove(st, mv);
ok('Beast B cannot leave Catacombs', mv.blocked === true);

console.log('\n== 09639 敌人攻击钥匙节点 ==');
st = mk('I');
const b2 = st.enemies.find(e => e.key === '09655a');
b2.location = WIN; b2.exhausted = false;
S.hooks.enemyPhaseStart(st);
S.hooks.enemyPhaseEnd(st);
const winLocus = lociOf(st).filter(e => e.location === WIN)[0];
ok('locus at Windsor takes damage+horror as damage', !winLocus || winLocus.health < 3);
ok('3hp locus destroyed by 2+2', locusDead(st, WIN));

function locusDead(s, lid) {
  return !s.enemies.some(e => e.isLocus && e.location === lid && e.health > 0);
}

console.log('\n== 法罗斯之光 ==');
st = mk('I');
const light = st.keys.find(k => k.key === '09659a');
light.holder = st.inv.id; light.enemyId = null; light.location = null;
let keyAbs = S.keyAbilitiesFor(st, light, st.inv);
ok('holding light shows stable ability', keyAbs.some(a => /稳定面/.test(a.label)));
keyAbs.find(a => /稳定面/.test(a.label)).use(st);
eq('light flipped unstable', light.side, 'unstable');
eq('discount armed', st.flags.dwLightDiscount, st.round);
eq('card cost -3 consumed', S.cardCostModifier(st, st.inv, { id: '01020' }, QAI), -3);
eq('light stays unstable after discount', light.side, 'unstable');
eq('discount cleared', st.flags.dwLightDiscount, 0);

light.side = 'unstable';
st.inv.hand = ['01020', '01021', '01022'];
keyAbs = S.keyAbilitiesFor(st, light, st.inv);
const unAb = keyAbs.find(a => /动荡面/.test(a.label));
ok('unstable ability listed', !!unAb);
unAb.use(st);
eq('unstable discards two cards', st.inv.hand.length, 1);
eq('light stable again', light.side, 'stable');

console.log('\n== 地点能力 ==');
st = mk('I');
st.inv.location = B1; st.inv.clues = 1;
const groupAb = S.locationAbilitiesFor(st, st.locations[B1], st.inv).find(a => /移除 1 个毁灭标记/.test(a.label));
ok('09642 group 1 clue ability', !!groupAb);
st.locations[WIN].doom = 1;
groupAb.use(st, st.inv);
eq('spent 1 clue (not per investigator)', st.inv.clues, 0);
eq('doom removed', st.locations[WIN].doom, 0);

st = mk('I');
st.inv.location = B1; st.inv.hand = []; st.inv.resources = 0;
const lAb = S.locationAbilitiesFor(st, st.locations[WIN], st.inv);
ok('09653a clue->2 damage listed', lAb.some(a => /造成 2 点伤害/.test(a.label)));

st = mk('II');
st.inv.location = B2;
ok('09643 will/agi ability listed', S.locationAbilitiesFor(st, st.locations[B2], st.inv).some(a => /意志\/敏捷\(4\)/.test(a.label)));
st = mk('III');
st.inv.location = B3;
ok('09644 investigate->resources listed', S.locationAbilitiesFor(st, st.locations[B3], st.inv).some(a => /获得 4 资源/.test(a.label)));
st = mk('II');
st.inv.location = C3;
ok('09652 investigate->draw 3 listed', S.locationAbilitiesFor(st, st.locations[C3], st.inv).some(a => /抽 3 张/.test(a.label)));

st = mk('III');
st.locations[C2].revealed = true; st.locations[C2].noEnter = false;
st.inv.location = C2;
ok('09651 will(6) auto-evade listed', S.locationAbilitiesFor(st, st.locations[C2], st.inv).some(a => /自动闪避/.test(a.label)));

st = mk('I');
st.inv.location = QAI;
S.hooks.investigate(st, { location: st.locations[QAI], inv: st.inv, success: true });
eq('Qaitbay success raises local difficulty', S.testDifficultyModifier(st, st.inv, 'will', {}), 2);
st.round += 1;
eq('Qaitbay expires next round', S.testDifficultyModifier(st, st.inv, 'will', {}), 0);

st = mk('I');
st.inv.location = COR;
S.hooks.investigate(st, { location: st.locations[COR], inv: st.inv, success: true });
eq('Corniche raises local difficulty', S.testDifficultyModifier(st, st.inv, 'will', {}), 2);
st.round += 1;
eq('Corniche expires next round', S.testDifficultyModifier(st, st.inv, 'will', {}), 0);

st = mk('I');
st.inv.location = VIC; st.inv.deck = ['01020', '01021', '01022']; st.inv.hand = [];
const vAb = S.locationAbilitiesFor(st, st.locations[VIC], st.inv).find(a => /查看牌库顶 2 张/.test(a.label));
ok('Victoria ability', !!vAb);
vAb.use(st, st.inv);
eq('Victoria draws 1', st.inv.hand.length, 1);
eq('Victoria keeps deck size', st.inv.deck.length, 2);

st = mk('I');
st.inv.location = WIN;
eq('Windsor cost +1 with locus', S.cardCostModifier(st, st.inv, { id: '01020', traits: '道具' }, WIN), 1);
st.enemies.filter(e => e.isLocus && e.location === WIN).forEach(e => { e.health = 0; });
eq('Windsor cost -1 without locus', S.cardCostModifier(st, st.inv, { id: '01020', traits: '道具' }, WIN), -1);

console.log('\n== 混沌袋 ==');
st = mk('I');
st.inv.location = B1;
eq('skull at locus -3', st.tokenRules.skull(st, st.inv), -3);
st.inv.location = QAI;
eq('skull away -1', st.tokenRules.skull(st, st.inv), -1);
st.difficulty = 'hard';
st.inv.location = B1;
eq('skull hard at locus -4', st.tokenRules.skull(st, st.inv), -4);
eq('cultist hard -5', st.tokenRules.cultist(st, st.inv), -5);
eq('tablet -2', st.tokenRules.tablet(st, st.inv), -2);
eq('elder -3 hard', st.tokenRules.elder_thing(st, st.inv), -3);

st = mk('I');
st.inv.resources = 5;
st.lastTest = { by: 2, token: 'elder_thing', success: false };
S.hooks.testFlowFinished(st, { inv: st.inv });
eq('elder loses 2 resources', st.inv.resources, 3);
st.lastTest = { by: 6, token: 'elder_thing', success: false };
st.inv.resources = 5;
S.hooks.testFlowFinished(st, { inv: st.inv });
eq('elder caps at 3 on standard', st.inv.resources, 2);

st = mk('I');
st.lastTest = { by: 1, token: 'cultist', success: false };
S.hooks.testFlowFinished(st, { inv: st.inv });
ok('cultist choice queued', !!(st.pendingChoice && st.pendingChoice.id === 'dwCultist'));
r = E.act(st, { type: 'choose', choice: 'doom' });
ok('cultist doom choice ok', r.ok);
ok('doom placed on nearest locus location', Object.keys(st.locations).some(id => st.locations[id].doom > 0));

console.log('\n== 遭遇 ==');
st = mk('I');
const agit = H.spawnEnemy(st, '09657', WIN);
ok('provocateur spawns at a key locus site', agit && SITES.includes(agit.location));

st = mk('I');
const agent = H.spawnEnemy(st, 'dwAgentA', QAI);
ok('agent concealed and removed from play', !!agent && !st.enemies.some(e => e.key === '09716a'));
eq('two concealed minis', st.flags.dwMinis.length, 2);
eq('shadow doom 1', st.flags.dwShadows.length, 1 && st.flags.dwShadows[0].doom);
const opts = S.concealedMiniOptionsAt(st, QAI);
ok('concealed options listed', opts.length === 2);
ok('mini labels do not leak which is real', opts.every(o => /隐匿迷你卡/.test(o.label) && !/打手|刺客|特工/.test(o.label)));
const miniList = S.minisAt(st, QAI);
const decoy = miniList.find(m => m.decoy);
const real = miniList.find(m => !m.decoy && m.shadowKey);
ok('exactly one real mini, rest decoys', !!decoy && !!real && miniList.filter(m => m.decoy).length === 1);
S.exposeConcealedMini(st, st.inv, QAI, decoy.uid);
eq('exposing a decoy discards only it', st.flags.dwMinis.length, 1);
eq('shadow remains after decoy', st.flags.dwShadows.length, 1);
ok('decoy reveal does not spawn enemy', !st.enemies.some(e => e.key === 'dwAgentA'));
S.exposeConcealedMini(st, st.inv, QAI, real.uid);
eq('exposing the real mini clears all minis', st.flags.dwMinis.length, 0);
eq('shadow gone after real reveal', st.flags.dwShadows.length, 0);
ok('real reveal spawns agent engaged', st.enemies.some(e => e.key === 'dwAgentA' && e.engaged && e.engagedWith === st.inv.id));

// 官方：敌人暴露后若阴影中已没有其他敌人，其余隐匿迷你卡全部移出游戏。
st = mk('I');
const ag1 = H.spawnEnemy(st, 'dwAgentA', QAI);
const ag2 = H.spawnEnemy(st, 'dwAgentB', WIN);
eq('two shadows in play', st.flags.dwShadows.length, 2);
eq('minis for both shadows', st.flags.dwMinis.length, 4);
const real1 = st.flags.dwMinis.filter(m => !m.decoy && String(m.loc) === String(QAI))[0];
S.exposeConcealedMini(st, st.inv, QAI, real1.uid);
eq('one shadow left keeps other minis', st.flags.dwMinis.length, 2);
st.inv.location = WIN;
const real2 = st.flags.dwMinis.filter(m => !m.decoy && String(m.loc) === String(WIN))[0];
S.exposeConcealedMini(st, st.inv, WIN, real2.uid);
eq('last shadow revealed clears every mini', st.flags.dwMinis.length, 0);
ok('cleanup logged', st.logs.some(l => /移出游戏/.test(l)));

st = mk('I');
st.inv.location = WIN;
H.runEncounterEffect('dwPulse', st, { cardId: '09658' }, () => 0.2, st.inv);
ok('pulse attached to location', (st.attachments || []).some(a => a.targetType === 'location'));
eq('pulse 1 damage 1 horror', [st.inv.damage, st.inv.horror], [1, 1]);

st = mk('I');
H.runEncounterEffect('tskSwiftRetreat', st, { cardId: '09728' }, () => 0.2, st.inv);
ok('swift retreat surges with no Coterie enemy', st.logs.some(l => /涌动/.test(l)));

console.log('\n== 共享遭遇组（TSK）==');
const TS = window.ArkhamTSKSets;
st = mk('I');
const deckI = st.encounter.deck.map(c => String(c.cardId || c.key));
eq('v.I Scarlet Sorcery 2 entries', deckI.filter(x => x === '09729').length, 2);
eq('v.I Spatial Anomaly 8 cards', deckI.filter(x => /^0974[12]$/.test(x)).length, 6);
eq('v.I Spreading Corruption 6', deckI.filter(x => /^0974[456]$/.test(x)).length, 6);
eq('v.I Dark Cult Acolyte x3', deckI.filter(x => x === '01169').length, 3);
eq('v.I Dark Cult Wizard x1', deckI.filter(x => x === '01170').length, 1);

st = mk('II');
const deckII = st.encounter.deck.map(c => String(c.cardId || c.key));
eq('v.II two Enforcers', deckII.filter(x => /^09726/.test(x)).length, 2);
eq('v.II one Assassin', deckII.filter(x => /^09727/.test(x)).length, 1);
eq('v.II Swift Retreat x2', deckII.filter(x => x === '09728').length, 2);
eq('v.II no Dark Cult', deckII.filter(x => /^01169|^01170|^01171/.test(x)).length, 0);

st = mk('III');
const deckIII = st.encounter.deck.map(c => String(c.cardId || c.key));
eq('v.III Cleanup Crew full 6', deckIII.filter(x => /^0972[678]/.test(x)).length, 6);
eq('v.III Dark Cult 6', deckIII.filter(x => /^01169|^01170|^01171/.test(x)).length, 6);
eq('v.III deck official 36', st.encounter.deck.length, 36);

st = mk('II');
const enf = H.spawnEnemy(st, 'dwEnforcerA', st.locations[B2].revealed ? B2 : WIN);
ok('Enforcer concealed 1', enf.concealed === 1);
st = mk('I');
H.runEncounterEffect('tskBoundInRed', st, { cardId: '09729' }, () => 0.2, st.inv);
ok('Bound in Red surges without Coterie', !(st.attachments || []).some(a => a.cardId === '09729'));
st = mk('II');
H.spawnEnemy(st, 'dwEnforcerB', WIN);
H.runEncounterEffect('tskBoundInRed', st, { cardId: '09729' }, () => 0.2, st.inv);
ok('Bound in Red attached', (st.attachments || []).some(a => a.cardId === '09729'));
const boundTgt = st.enemies.filter(e => e.boundInRed)[0];
ok('Bound in Red marks a Coterie enemy', !!boundTgt);
eq('Bound in Red gives +1 fight', S.enemyBonus(st, boundTgt, 'enemyFightBonus'), 1);
eq('Bound in Red gives +1 damage', S.enemyBonus(st, boundTgt, 'enemyDamageBonus'), 1);

st = mk('III');
const k0 = st.keys.filter(k => k.side === 'stable')[0];
if (k0) k0.enemyId = st.enemies[0].id;
const kcCard = { cardId: '09730' };
H.runEncounterEffect('tskKeyCharge', st, kcCard, () => 0.2, st.inv);
ok('Key Charge surges', kcCard.surge === true);

st = mk('I');
st.inv.location = COR;
H.runEncounterEffect('tskSplinteredSpace', st, { cardId: '09741' }, () => 0.2, st.inv);
ok('Splintered Space attached as Hex', (st.attachments || []).some(a => a.cardId === '09741' && a.hex));

st = mk('I');
st.inv.hand = ['01020', '01021'];
H.runEncounterEffect('tskWarpedReality', st, { cardId: '09743' }, () => 0.2, st.inv);
ok('Warped Reality attached', (st.attachments || []).some(a => a.cardId === '09743'));
ok('Warped Reality asks a choice on turn end', (function () {
  S.hooks.playerTurnEnd(st, st.inv);
  return st.pendingChoice && st.pendingChoice.id === 'tskWarpedReality';
})());

st = mk('I');
st.inv.hand = ['01020', '01021'];
H.runEncounterEffect('tskWarpedReality', st, { cardId: '09743' }, () => 0.2, st.inv);
S.hooks.playerTurnEnd(st, st.inv);
eq('扭曲现实：多张手牌时打开选择', st.pendingChoice && st.pendingChoice.id, 'tskWarpedReality');
eq('扭曲现实：选项数量等于候选手牌', st.pendingChoice && st.pendingChoice.options.length, 2);
const wrKey = st.pendingChoice.options[0].key;
const wrPick = st.pendingChoice.data.pool[Number(wrKey)];
const wrOther = st.inv.hand.filter(x => x !== wrPick)[0];
const wrRes = E.act(st, { type: 'choose', choice: wrKey }, st.inv.id, () => 0.2);
ok('扭曲现实：选择被引擎接受', wrRes.ok === true);
eq('扭曲现实：空洞就是所选的那张', (st.hollows || []).map(h => h.cardId), [wrPick]);
ok('扭曲现实：另一张手牌留在手里', st.inv.hand.length === 1 && st.inv.hand[0] === wrOther);

st = mk('I');
st.inv.hand = ['01020', '01021'];
H.runEncounterEffect('tskWarpedReality', st, { cardId: '09743' }, () => 0.2, st.inv);
E.act(st, { type: 'endTurn' }, st.inv.id, () => 0.2);
ok('结束回合先等扭曲现实选择', st.pendingChoice && st.pendingChoice.id === 'tskWarpedReality');
E.act(st, { type: 'choose', choice: st.pendingChoice.options[0].key }, st.inv.id, () => 0.2);
eq('选完空洞落地', (st.hollows || []).length, 1);
ok('选完回合继续推进', st.phase === 'investigation' && st.round >= 2 && st.inv.actions === 3);

console.log('\n== 封锁与攻击限制 ==');
st = mk('I');
const mvB = { enemy: { key: '09656', name: 'x', location: WIN }, from: WIN, to: B1, blocked: false };
S.hooks.enemyWouldMove(st, mvB);
ok('enemies blocked from Bourse while loci remain', mvB.blocked === true);
lociOf(st).forEach(e => H.defeatEnemy(st, e));
const mvB2 = { enemy: { key: '09656', name: 'x', location: WIN }, from: WIN, to: B1, blocked: false };
S.hooks.enemyWouldMove(st, mvB2);
ok('Bourse open to enemies when none remain', mvB2.blocked === false);

st = mk('II');
const mvInv = { enemy: { key: '09656', name: 'x', location: WIN }, from: WIN, to: B2, blocked: false };
S.hooks.enemyWouldMove(st, mvInv);
ok('v.II Bourse does not block enemies (blocks investigators)', mvInv.blocked === false);

st = mk('I');
const ag = H.spawnEnemy(st, '09657', WIN); ag.location = QAI; ag.exhausted = false;
st.inv.location = QAI;
ok('provocateur blocks other targets', !!S.damageBlocked(st, st.inv, { id: 'other' }));
ok('provocateur may be attacked', S.damageBlocked(st, st.inv, { id: ag.id }) === null);
ag.exhausted = true;
ok('no block when provocateur exhausted', S.damageBlocked(st, st.inv, { id: 'other' }) === null);

console.log('\n== 行动门控（09745 强迫 / 09746 扭曲的推理）==');
st = mk('I');
H.runEncounterEffect('tskCompulsion', st, { cardId: '09745' }, () => 0.2, st.inv);
eq('强迫进入威胁区', (st.inv.threats || []).filter(t => t.cardId === '09745').length, 1);
const compThreat = st.inv.threats.find(t => t.cardId === '09745');
compThreat.tskForced = true;
st.inv.actions = 3; st.inv.actionsTakenThisTurn = 0;
let gr = E.act(st, { type: 'resource' }, st.inv.id, () => 0.2);
ok('强迫：首个行动被真实拦下', gr.ok === false && /强迫/.test(gr.msg));
eq('强迫：拦下时不扣行动点', st.inv.actions, 3);
gr = E.act(st, { type: 'resolveThreat', index: compThreat.id }, st.inv.id, () => 0.2);
ok('强迫：首个行动可以是用 2 行动弃掉本卡', gr.ok === true);
eq('强迫：弃掉后移出威胁区', (st.inv.threats || []).filter(t => t.cardId === '09745').length, 0);
eq('强迫：花掉 2 个行动', st.inv.actions, 1);
st.inv.actions = 3;
gr = E.act(st, { type: 'resource' }, st.inv.id, () => 0.2);
ok('强迫：弃掉后其他行动恢复', gr.ok === true);

st = mk('I');
H.runEncounterEffect('tskDistorted', st, { cardId: '09746' }, () => 0.2, st.inv);
st.inv.actions = 3; st.inv.actionsTakenThisTurn = 0; st.inv.lastActionType = null;
gr = E.act(st, { type: 'resource' }, st.inv.id, () => 0.2);
ok('扭曲的推理：第一个行动放行', gr.ok === true);
eq('扭曲的推理：记录上一行动类型', st.inv.lastActionType, 'resource');
gr = E.act(st, { type: 'resource' }, st.inv.id, () => 0.2);
ok('扭曲的推理：连续同类行动被拦下', gr.ok === false && /扭曲的推理/.test(gr.msg));
gr = E.act(st, { type: 'draw' }, st.inv.id, () => 0.2);
ok('扭曲的推理：换类型行动放行', gr.ok === true);
eq('扭曲的推理：类型随之更新', st.inv.lastActionType, 'draw');
st.inv.threats = [];
gr = E.act(st, { type: 'endTurn' }, st.inv.id, () => 0.2);
ok('回合结束正常', gr.ok === true);
eq('新回合清空上一行动类型', st.inv.lastActionType, null);
eq('新回合清空本回合行动计数', st.inv.actionsTakenThisTurn, 0);

console.log('\n== Result ==\npass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);
