/* 09700《秘密与谎言（版本三）》专项测试。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js','arkham-pilot-pack.js','arkham-official-cards.js','arkham-official-scenario-cards.js','arkham-scenario-dsl.js','arkham-official-all.js','arkham-official-card-effects.js','arkham-official-parallel.js','arkham-official-variants.js','arkham-official-tsk-variants.js','arkham-official-tsk-09700.js'].forEach(f => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine, S = E.SCENARIOS.oa_v_09700;
const mk = () => E.createInitial([], () => 0.2, { scenario: 'oa_v_09700', investigators: ['detective', 'daisy'] });
const P = x => 'oa_09700_' + x;
let st;

console.log('\n== Setup ==');
st = mk();
eq('manual', S.fidelity, 'manual');
eq('start', st.start, P('09704'));
eq('act', st.act.cardId, '09700');
const sanctums = [P('09704'), P('09706'), P('09708'), P('09710')];
eq('four sanctums in play', sanctums.filter(id => st.locations[id] && st.locations[id].inPlay).length, 4);
eq('towers not in play', [P('09712'), P('09713'), P('09714')].filter(id => st.locations[id] && st.locations[id].inPlay).length, 0);
ok('red-gloved man spawned', st.enemies.some(e => e.key === 'oa_e_09700_red'));
ok('one eerie coterie per investigator', st.enemies.filter(e => e.key === 'oa_e_09700_coterie').length === 2);
ok('red cannot be damaged', st.enemies.find(e => e.key === 'oa_e_09700_red').immuneDamage);
const redInit = st.enemies.find(e => e.key === 'oa_e_09700_red');
const hp0 = redInit.health;
eq('generic damage is absorbed by red', E.helpers.damageEnemy(st, redInit, 3), 0);
eq('red health unchanged by generic damage', redInit.health, hp0);
E.helpers.defeatEnemy(st, redInit);
ok('red cannot be defeated', !redInit.defeated && redInit.health >= 1);

console.log('\n== Act 1 -> tower ==');
st.players.forEach(p => { p.location = P('09706'); p.clues = 2; });
S.hooks.roundEnd(st);
ok('round-end payment offered', st.pendingChoice && st.pendingChoice.id === 'p7PayClues');
S.hooks.choiceResolved(st, { id: 'p7PayClues', choice: 'pay', data: st.pendingChoice.data, inv: st.inv.id });
st.pendingChoice = null;
eq('act 2', st.act.cardId, '09701');
eq('towers in play', [P('09712'), P('09713'), P('09714')].filter(id => st.locations[id] && st.locations[id].inPlay).length, 3);
ok('investigators at Knotted Tower', st.players.every(p => p.location === P('09712')));
ok('three city minis', (st.flags.p7Minis || []).filter(m => m.kind === 'city').length === 3);
ok('red at Towering Vertex', st.enemies.find(e => e.key === 'oa_e_09700_red').location === P('09714'));

console.log('\n== Climb -> Ascent ==');
// 09713 背面：进入悖逆重力之阶要共同花费 4[每人] 线索。
const beforeClimbClues = st.players.reduce((n, p) => n + p.clues, 0);
st.players.forEach(p => { p.clues = 1; });
ok('climb blocked without 8 clues', typeof S.moveGate(st, st.inv, st.locations[P('09712')], st.locations[P('09713')]) === 'string');
st.players.forEach(p => { p.clues = 4; });
eq('climb gate pays 4 per investigator', S.moveGate(st, st.inv, st.locations[P('09712')], st.locations[P('09713')]), true);
eq('climb cost paid', st.players.reduce((n, p) => n + p.clues, 0), 0);
st.players.forEach(p => { p.location = P('09713'); });
S.hooks.enterLocation(st, { to: P('09713') });
eq('act 3', st.act.cardId, '09702');
ok('city minis around climb', st.flags.p7Minis.filter(m => m.kind === 'city' && m.loc === P('09713')).length === 3);
ok('decoys around climb', st.flags.p7Minis.filter(m => m.kind === 'decoy' && m.loc === P('09713')).length === 2);
ok('gate blocks before sequence', S.moveGate(st, st.inv, st.locations[P('09713')], st.locations[P('09714')]) !== true);
let mid = st.flags.p7Minis.find(m => m.kind === 'city' && m.pos === 'M');
ok('out-of-order city does not advance', S.exposeConcealedMini(st, st.inv, P('09713'), mid.uid) === true && st.flags.p7Seq === 0);
ok('out-of-order city flips back down', mid.exposed === false && st.flags.p7Minis.some(m => m.uid === mid.uid));
let city = st.flags.p7Minis.find(m => m.kind === 'city' && m.pos === 'L');
S.exposeConcealedMini(st, st.inv, P('09713'), city.uid);
ok('first city stays exposed', city.exposed === true && st.flags.p7Seq === 1);
ok('chain expose offered', st.pendingChoice && st.pendingChoice.id === 'p7ExtraExpose');
st.pendingChoice = null;
city = st.flags.p7Minis.find(m => m.kind === 'city' && m.pos === 'M');
S.exposeConcealedMini(st, st.inv, P('09713'), city.uid);
st.pendingChoice = null;
city = st.flags.p7Minis.find(m => m.kind === 'city' && m.pos === 'R');
S.exposeConcealedMini(st, st.inv, P('09713'), city.uid);
st.pendingChoice = null;
eq('L-M-R sequence complete', st.flags.p7Seq, 3);
eq('gate allows after sequence', S.moveGate(st, st.inv, st.locations[P('09713')], st.locations[P('09714')]), true);

console.log('\n== Summit -> Final ==');
st.players.forEach(p => { p.location = P('09714'); });
S.hooks.enterLocation(st, { to: P('09714') });
eq('act 4', st.act.cardId, '09703');
ok('nemesis spawned', st.enemies.some(e => e.key === 'oa_e_09694_09715' && !e.defeated));
ok('nemesis mini', st.flags.p7Minis.some(m => m.kind === 'nemesis' && m.loc === P('09714')));
ok('red removed', !st.enemies.some(e => e.key === 'oa_e_09700_red' && !e.defeated));
const boss = st.enemies.find(e => e.key === 'oa_e_09694_09715');
eq('nemesis health 3 + 3 per investigator', boss.maxHealth, 9);
ok('nemesis is massive', boss.massive === true && boss.noAoO === true);
boss.health = 3;
const nem = st.flags.p7Minis.find(m => m.kind === 'nemesis');
S.exposeConcealedMini(st, st.inv, P('09714'), nem.uid);
ok('exposing nemesis deals 3', boss.health <= 0 || boss.defeated);
ok('final act ends in win', st.phase === 'ended' && st.resolution && st.resolution.result === 'win');

console.log('\n== One investigator scaling ==');
const solo = E.createInitial([], () => 0.2, { scenario: 'oa_v_09700', investigators: ['detective'] });
eq('solo act needs 2 clues', solo.act.clues, 2);
ok('solo red health 2', solo.enemies.find(e => e.key === 'oa_e_09700_red').health === 2);
ok('solo one coterie', solo.enemies.filter(e => e.key === 'oa_e_09700_coterie').length === 1);

console.log('\n== Wrong order / decoy ==');
st = mk();
st.players.forEach(p => { p.location = P('09706'); p.clues = 4; });
S.hooks.roundEnd(st);
S.hooks.choiceResolved(st, { id: 'p7PayClues', choice: 'pay', data: st.pendingChoice.data, inv: st.inv.id });
st.pendingChoice = null;
st.players.forEach(p => { p.location = P('09713'); });
S.hooks.enterLocation(st, { to: P('09713') });
const opts = S.concealedMiniOptions(st, P('09713'));
eq('all concealed minis selectable', opts.length, 5);
ok('options do not leak identity', opts.every(o => !/残骸之城|诱饵|拟态克星/.test(o.label)));
ok('selectable mini keeps its slot label', opts.some(o => o.label.indexOf('L') >= 0));
const decoy = st.flags.p7Minis.find(m => m.kind === 'decoy' && m.loc === P('09713'));
S.exposeConcealedMini(st, st.inv, P('09713'), decoy.uid);
ok('decoy flips back without advancing', st.flags.p7Seq === 0 && st.flags.p7Minis.some(m => m.uid === decoy.uid) && !decoy.exposed);

console.log('\n== Summit decoy / boss gamble / act action ==');
function toSummit(s) {
  s.players.forEach(p => { p.location = P('09706'); p.clues = 4; });
  S.hooks.roundEnd(s);
  S.hooks.choiceResolved(s, { id: 'p7PayClues', choice: 'pay', data: s.pendingChoice.data, inv: s.inv.id });
  s.pendingChoice = null;
  s.players.forEach(p => { p.location = P('09713'); });
  S.hooks.enterLocation(s, { to: s.locations[P('09713')] });
  ['L', 'M', 'R'].forEach(pos => {
    const m = s.flags.p7Minis.find(x => x.kind === 'city' && x.pos === pos && x.loc === P('09713'));
    S.exposeConcealedMini(s, s.inv, P('09713'), m.uid);
    s.pendingChoice = null;
  });
  s.players.forEach(p => { p.location = P('09714'); });
  S.hooks.enterLocation(s, { to: s.locations[P('09714')] });
}
st = mk();
toSummit(st);
const vBoss = st.enemies.find(e => e.key === 'oa_e_09694_09715');
const sumDecoy = st.flags.p7Minis.find(m => m.kind === 'decoy' && m.loc === P('09714'));
S.exposeConcealedMini(st, st.inv, P('09714'), sumDecoy.uid);
ok('summit decoy stays in play and exposed', st.flags.p7Minis.some(m => m.uid === sumDecoy.uid) && sumDecoy.exposed === true);
// 第4幕行动：翻稳定钥匙 → 移出已揭露诱饵
st.keys = [{ key: 'k1', label: '测试钥匙', holder: st.inv.id, side: 'stable' }];
let r = E.act(st, { type: 'actAbility' });
ok('act action removes exposed decoy', r.ok && !st.flags.p7Minis.some(m => m.uid === sumDecoy.uid) && st.keys[0].side === 'unstable');
ok('act action refused without stable key', !!S.act[3].action.can(st, st.inv));
// 拟态克星强制：攻击伤害前揭示迷你卡
const gambleMini = st.flags.p7Minis.find(m => m.kind === 'decoy' && m.loc === P('09714'));
st.flags.p7Minis = [gambleMini];
const hpBefore = vBoss.health;
let res = E.helpers.damageEnemy(st, vBoss, 2, { source: 'attack' });
ok('boss damage waits for mini reveal', res === 0 && vBoss.health === hpBefore && st.pendingChoice && st.pendingChoice.id === 'p7BossGamble');
S.hooks.choiceResolved(st, { id: 'p7BossGamble', choice: gambleMini.uid, data: st.pendingChoice.data, inv: st.inv.id });
ok('decoy cancels boss damage', vBoss.health === hpBefore && gambleMini.exposed === true);
// 非诱饵：如常受伤并洗回
st.pendingChoice = null;
const realMini = { uid: 'p7real', kind: 'nemesis', pos: 'M', loc: P('09714'), exposed: false };
const otherDecoy = { uid: 'p7d2', kind: 'decoy', pos: 'R', loc: P('09714'), exposed: true };
st.flags.p7Minis = [realMini, otherDecoy];
const hp2 = vBoss.health;
E.helpers.damageEnemy(st, vBoss, 2, { source: 'attack' });
S.hooks.choiceResolved(st, { id: 'p7BossGamble', choice: realMini.uid, data: st.pendingChoice.data, inv: st.inv.id });
ok('non-decoy lets damage through', vBoss.health === hp2 - 2);
ok('all minis flipped down after damage', realMini.exposed === false && otherDecoy.exposed === false);

console.log('\n== Result ==\npass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);


