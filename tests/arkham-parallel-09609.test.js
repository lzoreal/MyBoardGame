/* 09609《如履薄冰》专项测试：官方 1:1 主流程、空洞、真实形态、玄丧之镜、遭遇与混沌袋。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-card-effects.js', 'arkham-official-tsk-09609.js'].forEach(f => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine, S = E.SCENARIOS.oa_09609, H = E.helpers;
const P = x => 'oa_09609_' + x;
const ANC = P('09617'), FAI = P('09618'), MST = P('09619'), LAK = P('09620'), ROAD = P('09621');
const OUT = [P('09622'), P('09623'), P('09624')], MINE = P('09624'), LAIR = P('09615b');
const mk = (difficulty) => E.createInitial([], () => 0.2, { scenario: 'oa_09609', investigators: ['detective'], difficulty: difficulty || 'standard' });

console.log('\n== Setup ==');
let st = mk();
eq('manual', S.fidelity, 'manual');
eq('start', st.start, ANC);
eq('act 1', st.act.cardId, '09613');
eq('agenda 1', st.agenda.max, 7);
eq('initial locations', Object.keys(st.locations).filter(k => st.locations[k].inPlay !== false).length, 5);
ok('outer wilderness off', OUT.every(id => st.locations[id].inPlay === false));
ok('lair off', st.locations[LAIR].inPlay === false);
eq('no true form minis at setup', st.flags.tiMinis.length, 0);
eq('no true form shadows at setup', st.flags.tiShadows.length, 0);
ok('no boss at setup', !st.enemies.some(e => e.key === '09626'));
ok('Thorne story asset', st.storyAssets.some(a => a.key === 'tiThorne'));
ok('Fairbanks connected to three wilds', st.locations[FAI].links.filter(id => [MST, ROAD, LAK].includes(id)).length === 3);

console.log('\n== Act 1 / Sable Glass ==');
st.inv.clues = 3;
ok('cannot advance away from mine', !!S.canAdvanceAct(st));
st.inv.location = MINE;
eq('can advance at mine', S.canAdvanceAct(st), null);
let r = H.advanceAct(st);
ok('advance ok', r.ok);
eq('act 2', st.act.stage, 2);
eq('spent 3 clues', st.inv.clues, 0);
ok('Sable Glass key stable', st.keys.some(k => k.key === '09634a' && k.side === 'stable'));
ok('Sable Glass story asset', st.storyAssets.some(a => a.key === 'tiSableGlass'));

console.log('\n== Act 2 / reports ==');
st.inv.location = MST; st.inv.clues = 2;
const wildAb = S.locationAbilitiesFor(st, st.locations[MST], st.inv);
const report = wildAb.find(a => /侦察报告/.test(a.label));
ok('wild report ability', !!report);
eq('report usable', report.can(st, st.inv, st.locations[MST]), null);
report.use(st, st.inv, st.locations[MST]);
ok('report placed', !!st.flags.tiReports[MST]);
eq('report cost 1 clue', st.inv.clues, 1);
ok('second report blocked', !!report.can(st, st.inv, st.locations[MST]));
st.flags.tiCanAdvanceAct2 = false;
ok('act 2 cannot advance before round end', !!S.canAdvanceAct(st));
S.hooks.roundEnd(st);
ok('round end offers advance', st.pendingChoice && st.pendingChoice.id === 'tiAct2Advance');
r = E.act(st, { type: 'choose', choice: 'yes' });
ok('choose yes ok', r.ok);
eq('act 3', st.act.stage, 3);
eq('five minis', st.flags.tiMinis.length, 5);
eq('one true form shadow', st.flags.tiShadows.length, 1);
ok('true form not in play', !st.enemies.some(e => e.key === '09626'));
const wilds = [MST, ROAD, LAK].filter(id => st.locations[id].inPlay !== false);
ok('minis spread over wilds', wilds.every(id => st.flags.tiMinis.some(m => m.loc === id)));
ok('report location peeked', st.flags.tiMinis.some(m => m.loc === MST && m.peeked));

console.log('\n== Concealed / forms / true form ==');
st.flags.tiReports = {};
let opts = S.concealedMiniOptions(st, MST);
ok('concealed options available', opts.length > 0);
const enemyMini = st.flags.tiMinis.find(m => !m.decoy);
S.exposeConcealedMini(st, st.inv, enemyMini.loc, enemyMini.order);
ok('true form revealed', st.flags.tiTrueFormExposed);
eq('act 4 after reveal', st.act.stage, 4);
ok('lair in play', st.locations[LAIR].inPlay !== false);
ok('lair one-way from true form location', st.locations[LAIR].links.length === 0 && st.locations[enemyMini.loc].links.includes(LAIR));
const trueEnemy = st.enemies.find(e => e.key === '09626');
S.hooks.enemyDefeated(st, { enemy: trueEnemy });
eq('boss defeat R1 with Thorne ally', st.resolution && st.resolution.result, 'R1');
ok('true form enemy spawned', !!trueEnemy);
eq('true form at lair', trueEnemy && trueEnemy.location, LAIR);
ok('lair shroud/fight modifier data', trueEnemy && trueEnemy.fight === 4);

st = mk(); st.act.stage = 3;
S.spawnTrueForm(st);
eq('spawn true form concealed minis', st.flags.tiMinis.length, 5);
st.inv.hand = ['01020'];
const form = H.spawnEnemy(st, '09627', MST);
ok('form spawned', !!form);
eq('other form blocks concealed options', S.concealedMiniOptions(st, MST).length, 0);

console.log('\n== Agenda hollows / R4 ==');
st = mk();
st.inv.assets = [{ cardId: '01020', name: 'Machete' }];
st.inv.hand = ['01021'];
st.agenda.doom = 99; H.advanceAgenda(st);
eq('agenda 2', st.agenda.stage, 2);
ok('hollow choice offered', st.pendingChoice && st.pendingChoice.id === 'tiAgendaHollow');
r = E.act(st, { type: 'choose', choice: st.pendingChoice.options[0].key });
ok('hollow choice ok', r.ok);
eq('one hollow', st.flags.tiHollows.length, 1);
st.agenda.doom = 99; H.advanceAgenda(st);
eq('agenda 3', st.agenda.stage, 3);
if (st.pendingChoice) E.act(st, { type: 'choose', choice: st.pendingChoice.options[0].key });
st.agenda.doom = 99; H.advanceAgenda(st);
eq('R4', st.resolution && st.resolution.result, 'R4');
ok('existence erased', st.flags.tiExistenceErased);
ok('hollows cleared', st.flags.tiHollows.length === 0);

console.log('\n== Sable Glass Shift ==');
st = mk(); S.addGlass(st);
st.keys.find(k => k.key === '09634a').holder = st.inv.id;
st.keys.find(k => k.key === '09634a').location = null;
st.flags.tiMinis = [{ cardId: 'tiDecoy0', name: '诱饵', loc: ANC, revealed: false, peeked: false }];
let ab = S.storyAbilityFor(st, st.storyAssets.find(a => a.key === 'tiSableGlass'), st.inv);
ok('glass stable ability', !!ab && /稳定面/.test(ab.label));
ab.use(st, st.inv);
eq('glass flipped unstable', st.keys.find(k => k.key === '09634a').side, 'unstable');
st.round += 1;
st.inv.hand = ['01020', '01021'];
ab = S.storyAbilityFor(st, st.storyAssets.find(a => a.key === 'tiSableGlass'), st.inv);
ok('glass unstable ability', !!ab && /不稳定面/.test(ab.label));
ab.use(st, st.inv);
eq('glass flipped stable', st.keys.find(k => k.key === '09634a').side, 'stable');
eq('unstable hollow one card', st.flags.tiHollows.length, 1);

console.log('\n== Thorne story / encounters / chaos ==');
st = mk(); st.flags.tiHollowedThisRoundBy = st.inv.id;
ab = S.storyAbilityFor(st, st.storyAssets.find(a => a.key === 'tiThorne'), st.inv);
ok('Thorne story ability', !!ab && /横置索恩/.test(ab.label));
const beforeActions = st.inv.actions;
ab.use(st, st.inv);
eq('Thorne grants action', st.inv.actions, beforeActions + 1);

st = mk(); st.flags.tiIce = []; st.flags.tiHazards = 0;
E.registerEncounterEffect && null;
const iceCard = { cardId: '09632' };
H.runEncounterEffect('tiCrackingIce', st, iceCard, () => 0.2, st.inv);
H.runEncounterEffect('tiCrackingIce', st, iceCard, () => 0.2, st.inv);
eq('two ice cards beside agenda', st.flags.tiIce.length, 2);
eq('hazards 2', st.flags.tiHazards, 2);
H.runEncounterEffect('tiCrackingIce', st, iceCard, () => 0.2, st.inv);
eq('third ice clears stack', st.flags.tiIce.length, 0);
eq('hazards reset', st.flags.tiHazards, 0);
ok('snowslide registered', S.encounters.some(e => e.key === '09633' && e.custom === 'tiSnowslide'));

st = mk('standard'); st.flags.tiHazards = 2;
eq('skull standard', st.tokenRules.skull(st, st.inv), -2);
eq('cultist standard', st.tokenRules.cultist(st, st.inv), -4);
eq('tablet standard', st.tokenRules.tablet(st, st.inv), -2);
eq('elder standard', st.tokenRules.elder(st, st.inv), -3);
st.difficulty = 'hard';
eq('elder hard', st.tokenRules.elder(st, st.inv), -4);
eq('skull hard', st.tokenRules.skull(st, st.inv), -3);
eq('cultist hard', st.tokenRules.cultist(st, st.inv), -5);
eq('tablet hard', st.tokenRules.tablet(st, st.inv), -3);
st.inv.location = LAIR; H.spawnEnemy(st, '09626', LAIR);
eq('tablet auto fail at true form', st.tokenRules.tablet(st, st.inv), -99);
ok('bear spawn nearest wild data', S.enemies['09631'].spawnNearestTrait === '荒野');
const bear = { key: '09631', location: FAI };
const mv = { enemy: bear, from: FAI, to: ANC, blocked: false };
S.hooks.enemyWouldMove(st, mv);
ok('bear redirected to wild', [MST, ROAD, LAK].includes(mv.to));

st = mk(); st.inv.location = LAK; st.inv.hand = ['01020'];
S.hooks.testResolved(st, { inv: st.inv, token: 'skull', success: false });
eq('ice lake discards hand', st.inv.hand.length, 0);

st = mk('hard'); st.inv.hand = ['01020'];
S.hooks.testFlowFinished(st, { inv: st.inv, token: 'cultist', success: true });
eq('hard cultist hollows even on success', st.flags.tiHollows.length, 1);

st = mk(); st.inv.location = FAI; st.inv.resources = 2;
st.pendingEncounter = { card: { name: '冰层破裂', traits: '危险. 诡计' } };
const fb = S.encounterReactionOptions(st, st.inv, 'encounterReaction');
ok('Fairbanks reaction offered', fb.length === 1 && fb[0].key === 'enc:scenario:fairbanks');
S.resolveEncounterReaction(st, st.inv, fb[0].key, st.pendingEncounter);
eq('Fairbanks costs 2 resources', st.inv.resources, 0);

st = mk(); st.act.stage = 4;
const tf = H.spawnEnemy(st, '09626', LAIR);
tf.location = LAIR; st.locations[LAIR].inPlay = true; st.locations[LAIR].clues = 0;
eq('lair no clues fight -1', S.enemyBonus(st, tf, 'enemyFightBonus'), -1);
st.locations[LAIR].clues = 1;
eq('lair with clues no penalty', S.enemyBonus(st, tf, 'enemyFightBonus'), 0);

st = mk(); S.addGlass(st);
const gk = st.keys.find(k => k.key === '09634a');
const thorne = H.spawnEnemy(st, '09625a', MINE);
gk.holder = null; gk.enemyId = thorne.id; gk.location = null;
S.hooks.encounterDrawn(st, { inv: st.inv, card: { traits: '危险. 诡计' } });
ok('danger flips attached glass', gk.side === 'unstable');
S.hooks.enemyDefeated(st, { enemy: thorne });
ok('Thorne defeat returns glass', gk.holder === st.inv.id);

console.log('\n== Result ==\npass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);
