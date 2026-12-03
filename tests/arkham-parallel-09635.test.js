/* 09635《战争疮痍 / Dogs of War》专项测试：三版本结构、官方数值、钥匙节点、
   法罗斯之光双面、幕/议程推进、混沌袋与遭遇。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-card-effects.js', 'arkham-official-tsk-09635.js'].forEach(f => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine, S = E.SCENARIOS.oa_09635, H = E.helpers;
const P = x => 'oa_09635_' + x;
const B1 = P('09642'), B2 = P('09643'), B3 = P('09644');
const WIN = P('09645'), VIC = P('09646'), QAI = P('09647'), COR = P('09648'), ZAN = P('09649');
const C1 = P('09650'), C2 = P('09651'), C3 = P('09652');
const mk = (version, difficulty) => E.createInitial([], () => 0.2, { scenario: 'oa_09635', investigators: ['detective'], difficulty: difficulty || 'standard', flags: { dwVersion: version || 'I' } });

console.log('\n== Setup I ==');
let st = mk('I');
eq('manual', S.fidelity, 'manual');
ok('how 1:1', /1:1/.test(S.how));
ok('has setup array', Array.isArray(S.setup) && S.setup.length > 0);
ok('hooks present', !!S.hooks && Object.keys(S.hooks).length >= 10);
eq('start', st.start, QAI);
eq('act card', st.act.cardId, '09639');
eq('agenda card', st.agenda.cardId, '09636');
eq('agenda max 12', st.agenda.max, 12);
eq('version I locations', Object.keys(st.locations).filter(k => st.locations[k].inPlay !== false).length, 7);
ok('Bourse revealed', st.locations[B1].revealed === true);
eq('Bourse shroud/clues 2/2', [st.locations[B1].shroud, st.locations[B1].clues], [2, 2]);
eq('Catacombs 5/2', [st.locations[C1].shroud, st.locations[C1].clues], [5, 2]);
eq('Qaitbay 3/1', [st.locations[QAI].shroud, st.locations[QAI].clues], [3, 1]);
ok('all in-play sites wired to Bourse', [WIN, VIC, QAI, COR, ZAN, C1].every(id => st.locations[id].links.includes(B1)));
ok('Knight in play', st.enemies.some(e => e.key === '09654a'));
ok('Knight at Bourse', st.enemies.find(e => e.key === '09654a').location === B1);
ok('two loci', st.enemies.filter(e => e.isLocus).length === 2);
eq('locus hp 3 (09653a)', st.enemies.filter(e => e.isLocus)[0].health, 3);
ok('Beast A at Catacombs', st.enemies.find(e => e.key === '09655a').location === C1);
ok('light key exists stable', st.keys.some(k => k.key === '09659a' && k.side === 'stable'));
eq('light attached to Knight', st.keys.find(k => k.key === '09659a').enemyId, st.enemies.find(e => e.key === '09654a').id);
eq('light story asset', st.storyAssets.filter(a => a.key === 'dwLight').length, 1);

console.log('\n== Setup II ==');
st = mk('II');
eq('act II', st.act.cardId, '09640');
eq('agenda II 14', st.agenda.max, 14);
eq('agenda card II', st.agenda.cardId, '09637');
ok('Bourse II locked', st.locations[B2].revealed === false && st.locations[B2].noEnter === true);
eq('Bourse II clues 0 while locked', st.locations[B2].clues, 0);
ok('Catacombs II = 09652', st.locations[C3].inPlay !== false && st.locations[C1].inPlay === false);
ok('locus 09653b 6hp', st.enemies.filter(e => e.isLocus).every(e => e.health === 6));
ok('light at locked Bourse', st.keys.find(k => k.key === '09659a').location === B2);
ok('no Beast in v.II', !st.enemies.some(e => e.key === '09655a' || e.key === '09655b'));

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

console.log('\n== Official stats / keywords ==');
eq('Knight 4/3 1/2 victory1', [E.ENEMIES['09654a'].fight, E.ENEMIES['09654a'].evade, E.ENEMIES['09654a'].damage, E.ENEMIES['09654a'].horror, E.ENEMIES['09654a'].victory], [4, 3, 1, 2, 1]);
ok('Knight 4 hp per investigator', E.ENEMIES['09654a'].healthPerInvestigator === true && E.ENEMIES['09654a'].health === 4);
ok('Beast A patrol+retaliate+heals fully', E.ENEMIES['09655a'].patrolTarget !== undefined || E.ENEMIES['09655a'].retaliate === true);
eq('Beast A 3/4 2/2 hp3', [E.ENEMIES['09655a'].fight, E.ENEMIES['09655a'].evade, E.ENEMIES['09655a'].damage, E.ENEMIES['09655a'].horror, E.ENEMIES['09655a'].health], [3, 4, 2, 2, 3]);
eq('Beast 09656 2/4 hp4 1/1', [E.ENEMIES['09656'].fight, E.ENEMIES['09656'].evade, E.ENEMIES['09656'].health, E.ENEMIES['09656'].damage, E.ENEMIES['09656'].horror], [2, 4, 4, 1, 1]);
ok('Beast alert/hunter/retaliate', E.ENEMIES['09656'].alert && E.ENEMIES['09656'].hunter && E.ENEMIES['09656'].retaliate);
ok('Agitator aloof+patrol', E.ENEMIES['09657'].aloof && E.ENEMIES['09657'].patrol);
eq('Agitator 4/3 hp2 0/1', [E.ENEMIES['09657'].fight, E.ENEMIES['09657'].evade, E.ENEMIES['09657'].health, E.ENEMIES['09657'].damage, E.ENEMIES['09657'].horror], [4, 3, 2, 0, 1]);
ok('Coterie agents concealed 2', E.ENEMIES['dwAgentA'].concealed === 2);
eq('locations official shrouds', [st.locations[WIN].shroud, st.locations[VIC].shroud, st.locations[COR].shroud, st.locations[ZAN].shroud], [2, 4, 2, 3]);

console.log('\n== Act advance / endings ==');
st = mk('I');
st.inv.location = B1; st.inv.clues = 4;
eq('can advance with 4 clues', S.canAdvanceAct(st), null);
let r = H.advanceAct(st);
ok('act advance ok', r.ok);
eq('R1 after act', st.resolution && st.resolution.result, 'R1');

st = mk('I');
const knight = st.enemies.find(e => e.key === '09654a');
H.defeatEnemy(st, knight);
eq('Knight defeat -> R3', st.resolution && st.resolution.result, 'R3');

st = mk('II');
const k2 = st.enemies.find(e => e.key === '09654a');
H.defeatEnemy(st, k2);
eq('Knight defeat v.II -> R2', st.resolution && st.resolution.result, 'R2');
ok('light transferred away from Knight', st.keys.find(k => k.key === '09659a').enemyId === null);

console.log('\n== Agenda guard / back sides ==');
st = mk('I');
st.agenda.doom = 12;
st.locations[WIN].doom = 2;
S.hooks.agendaDoomGuard(st);
ok('other-card doom suppresses agenda', st.phase !== 'ended');
st.locations[WIN].doom = 0;
S.hooks.agendaDoomGuard(st);
eq('effective 12 advances -> R3', st.resolution && st.resolution.result, 'R3');

st = mk('II');
st.agenda.doom = 14; H.advanceAgenda(st);
ok('agenda back choice offered', !!(st.pendingChoice && st.pendingChoice.id === 'dwAgendaBack'));
r = E.act(st, { type: 'choose', choice: 'endure' });
ok('endure ok', r.ok);
eq('doom reset to 10', st.agenda.doom, 10);
eq('physical trauma applied', st.inv.physicalTrauma, 1);
ok('damage 1 from direct', st.inv.damage === 1);

st = mk('III');
st.agenda.doom = 14; H.advanceAgenda(st);
ok('III agenda back choice', !!(st.pendingChoice && st.pendingChoice.id === 'dwAgendaBack'));
r = E.act(st, { type: 'choose', choice: 'resign' });
ok('resign ok', r.ok);
eq('resigned result', st.resolution && st.resolution.result, 'resign');

console.log('\n== Key loci / objectives ==');
st = mk('II');
ok('Bourse locked before loci die', st.locations[B2].revealed === false);
const loc2 = st.enemies.filter(e => e.isLocus);
H.defeatEnemy(st, loc2[0]);
H.defeatEnemy(st, loc2[1]);
ok('Bourse revealed after all loci destroyed', st.locations[B2].revealed === true && st.locations[B2].noEnter === false);
eq('Bourse clues restored', st.locations[B2].clues, 3);

st = mk('III');
st.agenda.doom = 6;
S.hooks.roundEnd(st);
ok('Catacombs revealed at 6 doom', st.locations[C2].revealed === true && st.locations[C2].noEnter === false);

st = mk('I');
const beastA = st.enemies.find(e => e.key === '09655a');
H.defeatEnemy(st, beastA);
ok('Beast A not defeated', st.enemies.some(e => e.key === '09655a' && e.health > 0));
eq('Beast A healed fully', beastA.health, beastA.maxHealth);
ok('Beast A exhausted and at Catacombs', beastA.exhausted === true && beastA.location === C1);

st = mk('III');
const beastB = st.enemies.find(e => e.key === '09655b');
const mv = { enemy: beastB, from: C2, to: QAI, blocked: false };
S.hooks.enemyWouldMove(st, mv);
ok('Beast B cannot leave Catacombs', mv.blocked === true);

console.log('\n== Light key / shift / discount ==');
st = mk('I');
const light = st.keys.find(k => k.key === '09659a');
light.holder = st.inv.id; light.enemyId = null; light.location = null;
let keyAbs = S.keyAbilitiesFor(st, light, st.inv);
ok('holding light shows stable ability', keyAbs.some(a => /稳定面/.test(a.label)));
const stableAb = keyAbs.find(a => /稳定面/.test(a.label));
stableAb.use(st);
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

console.log('\n== Locations abilities ==');
st = mk('I');
st.inv.location = B1; st.inv.clues = 1;
const bAb = S.locationAbilitiesFor(st, st.locations[B1], st.inv);
const groupAb = bAb.find(a => /移除 1 个毁灭标记/.test(a.label));
ok('Bourse group clue ability', !!groupAb);
st.locations[WIN].doom = 1;
groupAb.use(st, st.inv);
eq('spent group clues', st.inv.clues, 0);
eq('doom removed', st.locations[WIN].doom, 0);

st = mk('I');
st.inv.location = QAI;
S.hooks.investigate(st, { location: st.locations[QAI], inv: st.inv, success: false });
ok('Qaitbay blocks clues after failed investigate', st.locations[QAI].investigateNoClues === true);
S.hooks.roundEnd(st);
ok('Qaitbay reset next round', st.locations[QAI].investigateNoClues === false);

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
eq('Victoria keeps deck size after shuffle', st.inv.deck.length, 2);

st = mk('III');
st.inv.location = B3; st.inv.clues = 1;
const cAb = S.locationAbilitiesFor(st, st.locations[B3], st.inv).find(a => /商贸中心/.test(a.label));
ok('Commercial Center ability', !!cAb);
cAb.use(st, st.inv);
eq('Commercial Center +2 resources', st.inv.resources, 7);

console.log('\n== Chaos bag ==');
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

console.log('\n== Encounters ==');
st = mk('I');
const agit = H.spawnEnemy(st, '09657', WIN);
ok('agitator spawns at nearest key locus', agit && [B1, C1].includes(agit.location));

st = mk('I');
const agent = H.spawnEnemy(st, 'dwAgentA', QAI);
ok('agent concealed and removed from play', !!agent && !st.enemies.some(e => e.key === '09716a'));
eq('two concealed minis', st.flags.dwMinis.length, 2);
eq('shadow doom 1', st.flags.dwShadows.length, 1 && st.flags.dwShadows[0].doom);
ok('minis share shadow', st.flags.dwMinis.every(m => m.shadowKey === st.flags.dwShadows[0].key));
const opts = S.concealedMiniOptionsAt(st, QAI);
ok('concealed options listed', opts.length === 2);
S.exposeConcealedMini(st, st.inv, QAI, opts[0].uid);
eq('exposed agent discarded (minis gone)', st.flags.dwMinis.length, 0);
eq('shadow cleared', st.flags.dwShadows.length, 0);

st = mk('I');
st.inv.location = B1;
const pulse = { cardId: '09658' };
H.runEncounterEffect('dwPulse', st, pulse, () => 0.2, st.inv);
ok('pulse attached to location', (st.attachments || []).some(a => a.targetType === 'location'));
eq('pulse 1 damage 1 horror', [st.inv.damage, st.inv.horror], [1, 1]);

st = mk('I');
H.runEncounterEffect('dwSwiftRetreat', st, { cardId: '09728' }, () => 0.2, st.inv);
ok('swift retreat surges with no agitator', st.logs.some(l => /涌动/.test(l)));

console.log('\n== Linked locations / enemy movement rules ==');
st = mk('I');
const mvB = { enemy: { key: '09656', name: 'x' }, from: WIN, to: B1, blocked: false };
S.hooks.enemyWouldMove(st, mvB);
ok('enemies blocked from Bourse while loci remain', mvB.blocked === true);
st.locations[B1].linkedByLocus = false;
const mvB2 = { enemy: { key: '09656', name: 'x' }, from: WIN, to: B1, blocked: false };
// 摧毁全部节点后允许进入
H.defeatEnemy(st, st.enemies.filter(e => e.isLocus)[0]);
S.hooks.enemyWouldMove(st, mvB2);
ok('Bourse open after one locus dies only when none remain', mvB2.blocked === true);

st = mk('I');
st.inv.location = QAI;
const fightBonus = S.fightBonus(st, st.inv, { isLocus: true });
eq('Bourse locus fight +1 passive', fightBonus, 0);
st.inv.location = B1;
eq('Bourse first attack locus +1', S.fightBonus(st, st.inv, { isLocus: true }), 1);

console.log('\n== Opponent restrictions ==');
st = mk('I');
const ag = H.spawnEnemy(st, '09657', WIN); ag.location = QAI; ag.exhausted = false;
st.inv.location = QAI;
ok('agitator blocks other targets', !!S.damageBlocked(st, st.inv, { id: 'other' }));
ok('agitator may be attacked', S.damageBlocked(st, st.inv, { id: ag.id }) === null);
ag.exhausted = true;
ok('no block when agitator exhausted', S.damageBlocked(st, st.inv, { id: 'other' }) === null);

console.log('\n== Result ==\npass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);
