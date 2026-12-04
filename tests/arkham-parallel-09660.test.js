/* 09660《苦痛之影》专项测试：四地点、子三娘 Concealed 2、收割之影充能、魂灵。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-card-effects.js', 'arkham-official-tsk-09660.js'].forEach(f => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine, S = E.SCENARIOS.oa_09660;
const P = x => 'oa_09660_' + x;
const mk = flags => E.createInitial([], () => 0.2, { scenario: 'oa_09660', investigators: ['detective'], flags: flags || {} });

console.log('\n== Setup ==');
let st = mk();
eq('manual', S.fidelity, 'manual');
eq('start', st.start, P('09668'));
eq('act', st.act.cardId, '09664');
eq('agenda', st.agenda.cardId, '09661');
eq('four locations', Object.keys(st.locations).filter(k => st.locations[k].inPlay !== false).length, 4);
ok('Tzu hidden', st.flags.shShadows.some(s => s.key === '09679a'));
eq('two minis at start (Concealed 2)', st.flags.shMinis.length, 2);
ok('all minis at start location', st.flags.shMinis.every(m => m.loc === P('09668')));
eq('charges 0', st.keys.find(k => k.cardId === '09680a').charges, 0);
ok('charges key attached shadow', !!(st.keys.find(k => k.cardId === '09680a') || {}).shadowKey);
eq('skull 0', S.tokenModifier(st, 'skull'), 0);

console.log('\n== Time / charges ==');
st = mk({ campaignTime: 15 });
eq('charges 3', st.keys.find(k => k.cardId === '09680a').charges, 3);
eq('skull -2', S.tokenModifier(st, 'skull'), -2);
st = mk({ campaignTime: 28 });
eq('charges 9', st.keys.find(k => k.cardId === '09680a').charges, 9);
eq('skull cap', S.tokenModifier(st, 'skull'), -5);
eq('starting doom', st.agenda.doom, 1);
st.agenda.doom = 0;
S.hooks.testFlowFinished(st, { success: false, token: 'cultist' });
eq('cultist charge', st.keys.find(k => k.cardId === '09680a').charges, 10);

console.log('\n== Concealed / Geist ==');
st = mk();
const startMinis = S.minisAt(st, P('09668'));
eq('two minis at start', startMinis.length, 2);
ok('exactly one real mini', startMinis.filter(x => x.kind === 'enemy').length === 1);
const cOpts = S.concealedMiniOptions(st, P('09668'));
ok('options do not leak identity', cOpts.length === 2 && cOpts.every(o => /第 \d 张隐匿迷你卡/.test(o.label) && !/子三娘|诱饵/.test(o.label)));
const decoy = startMinis.find(x => x.kind === 'decoy');
S.exposeConcealedMini(st, st.inv, P('09668'), decoy.uid);
eq('decoy discarded only', S.minisAt(st, P('09668')).length, 1);
ok('decoy does not reveal Tzu', !st.flags.shTzuRevealed);
const realMini = S.minisAt(st, P('09668'))[0];
st.inv.location = P('09668'); st.inv.clues = 1;
S.exposeConcealedMini(st, st.inv, P('09668'), realMini.uid);
ok('Tzu revealed', st.flags.shTzuRevealed);
eq('real reveal clears minis', S.minisAt(st, P('09668')).length, 0);
S.hooks.enemyEngaged(st, { enemy: st.enemies.find(e => e.shTzu) });
eq('act 2', st.act.stage, 2);
st.act.stage = 2;
S.hooks.roundEnd(st);
eq('act 3 when no geists', st.act.stage, 3);

console.log('\n== Location abilities ==');
st = mk(); let p = st.inv;
p.location = P('09667'); p.resources = 5;
let abs = S.locationAbilitiesFor(st, st.locations[P('09667')], p);
eq('east two abilities', abs.length, 2);
let r = E.act(st, { type: 'locationAbility', slot: 0 });
ok('east fast move opens destination choice', r.ok && st.pendingChoice && st.pendingChoice.id === 'shEastMove');
eq('east move charged 2 resources', p.resources, 3);
E.act(st, { type: 'choose', choice: '0' });
eq('east moved to first link', p.location, P('09668'));
// 交易小猫：唯一支援自动结算
st = mk(); p = st.inv; p.location = P('09667'); p.resources = 0;
p.assets = ['01021']; p.assetInstances = [{ id: '01021', exhausted: false }];
abs = S.locationAbilitiesFor(st, st.locations[P('09667')], p);
r = E.act(st, { type: 'locationAbility', slot: 1 });
ok('east trade executes', r.ok);
ok('trade flags kitten', !!st.flags.shKitten);
ok('traded asset left play', !p.assets.length);
abs = S.locationAbilitiesFor(st, st.locations[P('09667')], p);
ok('trade once per game blocked', !!abs[1].can(st, p));

st = mk(); p = st.inv; p.location = P('09668'); p.clues = 1; p.horror = 2;
abs = S.locationAbilitiesFor(st, st.locations[P('09668')], p);
eq('west two abilities', abs.length, 2);
r = E.act(st, { type: 'locationAbility', slot: 1 });
ok('west group clue heal', r.ok);
eq('west healed 2 horror', p.horror, 0);
eq('west spent clue', p.clues, 0);
ok('memento remembered', !!st.flags.shMemento);
r = E.act(st, { type: 'locationAbility', slot: 0 });
ok('west resign', r.ok && p.resigned);

st = mk(); p = st.inv; p.location = P('09669'); p.resources = 4; p.damage = 1; p.horror = 1;
abs = S.locationAbilitiesFor(st, st.locations[P('09669')], p);
eq('club one ability', abs.length, 1);
r = E.act(st, { type: 'locationAbility', slot: 0 });
ok('club parley opens heal choice', r.ok && st.pendingChoice && st.pendingChoice.id === 'shClubHeal');
E.act(st, { type: 'choose', choice: 'inv' });
eq('club healed investigator', [p.damage, p.horror], [0, 0]);
eq('club charged 2 resources', p.resources, 2);
ok('club blocks upkeep resources', st.locations[P('09669')].noResourceOnUpkeep === true);

st = mk(); p = st.inv; p.location = P('09670'); p.resources = 0; st.round = 3;
abs = S.locationAbilitiesFor(st, st.locations[P('09670')], p);
eq('padang one ability', abs.length, 1);
let seen = null;
const origTest = E.helpers.runTestThen;
E.helpers.runTestThen = (state, stat, diff, rng, opts, cb) => { seen = [stat, diff]; cb(true); return { ok: true }; };
E.act(st, { type: 'locationAbility', slot: 0 });
eq('padang parley is combat(4)', seen, ['combat', 4]);
eq('padang success gains 3 resources', p.resources, 3);
eq('padang success marked this round', st.flags.shPadangRound, 3);
abs = S.locationAbilitiesFor(st, st.locations[P('09670')], p);
ok('padang max one success per round', !!abs[0].can(st, p));
st.round = 4;
E.helpers.runTestThen = (state, stat, diff, rng, opts, cb) => { cb(false); return { ok: true }; };
E.act(st, { type: 'locationAbility', slot: 0 });
ok('padang failure remembered', !!st.flags.shConsulate);
E.helpers.runTestThen = origTest;

console.log('\n== Shadow locations 09671 / 09672 / 09673 ==');
// 09671 商店：共同花线索 → 窥视
st = mk(); p = st.inv; p.location = P('09671'); p.clues = 1;
abs = S.locationAbilitiesFor(st, st.locations[P('09671')], p);
eq('shop one ability', abs.length, 1);
r = E.act(st, { type: 'locationAbility', slot: 0 });
ok('shop opens peek choice', r.ok && st.pendingChoice && st.pendingChoice.id === 'shPeek');
ok('peek remembered', !!st.flags.shPeered);
eq('shop spent clue', p.clues, 0);
const peekKey = st.pendingChoice.options[0].key;
E.act(st, { type: 'choose', choice: peekKey });
ok('peek reveals mini identity privately', st.logs.some(l => /仅.*查看.*迷你卡是/.test(l)));
eq('peek leaves mini in place', S.minisAt(st, P('09668')).length, 2);
// 09672 剧场：动态隐蔽值 + 共同线索回复 2 伤害
st = mk(); p = st.inv; p.location = P('09672');
st.keys.find(k => k.cardId === '09680a').charges = 9;
eq('theater shroud = ceil(charges/2)', E.helpers.effectiveLocationShroud(st, p, st.locations[P('09672')]), 5);
st.keys.find(k => k.cardId === '09680a').charges = 20;
eq('theater shroud capped at 8', E.helpers.effectiveLocationShroud(st, p, st.locations[P('09672')]), 8);
st.keys.find(k => k.cardId === '09680a').charges = 0;
eq('theater shroud 0 with no charges', E.helpers.effectiveLocationShroud(st, p, st.locations[P('09672')]), 0);
p.clues = 1; p.damage = 2;
abs = S.locationAbilitiesFor(st, st.locations[P('09672')], p);
eq('theater one ability', abs.length, 1);
r = E.act(st, { type: 'locationAbility', slot: 0 });
ok('theater heals 2 damage', r.ok && p.damage === 0);
ok('deep pain remembered', !!st.flags.shDeepPain);
// 09673 锡矿：检定 / 花线索自动成功 / 失败强制 1 伤害
st = mk(); p = st.inv; p.location = P('09673'); p.clues = 1; p.damage = 0;
abs = S.locationAbilitiesFor(st, st.locations[P('09673')], p);
eq('mine two entries', abs.length, 2);
const origTest2 = E.helpers.runTestThen;
E.helpers.runTestThen = (state, stat, diff, rng, opts, cb) => { seen = [stat, diff]; cb(true); return { ok: true }; };
r = E.act(st, { type: 'locationAbility', slot: 0 });
eq('mine test is agility(6)', seen, ['agility', 6]);
ok('mine success remembers bones', !!st.flags.shBones);
abs = S.locationAbilitiesFor(st, st.locations[P('09673')], p);
ok('mine blocked after success', !!abs[0].can(st, p) && !!abs[1].can(st, p));
E.helpers.runTestThen = origTest2;
st = mk(); p = st.inv; p.location = P('09673'); p.clues = 1;
abs = S.locationAbilitiesFor(st, st.locations[P('09673')], p);
r = E.act(st, { type: 'locationAbility', slot: 1 });
ok('mine auto success via clues', r.ok && !!st.flags.shBones && p.clues === 0);
st = mk(); p = st.inv; p.location = P('09673'); p.damage = 0;
S.hooks.testFlowFinished(st, { invId: p.id, success: false, token: 'skull' });
eq('mine forced damage after failed test', p.damage, 1);
st = mk(); p = st.inv; p.location = P('09673'); p.damage = 0;
S.hooks.testFlowFinished(st, { invId: p.id, success: true, token: 'skull' });
eq('mine no damage on success', p.damage, 0);

console.log('\n== Result ==\npass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);

