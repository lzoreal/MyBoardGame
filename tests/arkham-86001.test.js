const assert = require('assert');
const path = require('path');
global.window = {};
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-all.js', 'arkham-official-71001.js', 'arkham-official-86001.js'
].forEach((f) => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_86001;
const H = E.helpers;
let pass = 0, fail = 0;
function ok(name, cond, got) {
  if (cond) { pass++; console.log('  ok   ' + name + (got === undefined ? '' : ' (' + JSON.stringify(got) + ')')); }
  else { fail++; console.log('  FAIL ' + name + ' got=' + JSON.stringify(got)); }
}
function eq(name, a, b) { ok(name, JSON.stringify(a) === JSON.stringify(b), a); }
function fresh(seed) {
  const st = E.createInitial([], () => (seed === undefined ? 0.2 : seed), { scenario: 'oa_86001' });
  return st;
}
function addDoom(st, color, n) {
  st.flags.wogPending = { color: color, amount: n };
  st.agenda.doom = st.flags.wogTracks[color] || 0;
  H.addDoom(st, n);
}
function loc(st, id) { return st.locations[id]; }
function choose(st, key) { return E.act(st, { type: 'choose', choice: key }, (st.pendingChoice && st.pendingChoice.inv) || st.inv.id, () => 0.2); }
function resolveAwards(st, keys) {
  let guard = 0;
  while (st.pendingChoice && st.pendingChoice.id === 'wogStoryAward' && guard < 8) {
    choose(st, keys && keys.length ? keys.shift() : 'skip');
    guard++;
  }
}

console.log('\n== Setup ==');
let st = fresh();
eq('fidelity', S.fidelity, 'manual');
eq('start at Arkham', st.start, 'oa_86001_86014');
eq('10 locations in play', Object.values(st.locations).filter((l) => l.inPlay !== false).length, 10);
eq('3 starting cultists', st.enemies.filter((e) => /Cultist/i.test(e.traits)).length, 3);
eq('encounter deck = 19', st.encounter.deck.length, 19);
const encCount = st.encounter.deck.reduce((m, c) => { m[c.code] = (m[c.code] || 0) + 1; return m; }, {});
eq('official encounter composition', encCount, { '86025': 1, '86026': 2, '86027': 1, '86028': 2, '86029': 1, '86030': 2, '86031': 3, '86032': 2, '86033': 2, '86038': 1, '86044': 1, '86049': 1 });
ok('hub set aside', st.storyAssets.find((a) => a.key === 'wogHub').inPlay === false);
eq('three tracks zero', st.flags.wogTracks, { green: 0, blue: 0, red: 0 });
eq('act 1 clues 3/player', st.act.clues, 3);
eq('all locations have 1 clue', loc(st, 'oa_86001_86016').clues, 1);

console.log('\n== Agenda tracks ==');
S.hooks.mythosStart(st);
eq('mythos adds one to each', st.flags.wogTracks, { green: 1, blue: 1, red: 1 });
eq('display doom = 1', st.agenda.doom, 1);
addDoom(st, 'blue', 5);
eq('blue advances at 6', st.flags.wogStages.blue, 1);
eq('blue excess carried', st.flags.wogTracks.blue, 0);
ok('Hune-Stitched Herald spawned', !!st.enemies.find((e) => e.name === '胡吝纫合兆使'));
eq('two Ethereal + three Inevitable added', st.encounter.deck.length, 24);

addDoom(st, 'blue', 6);
eq('blue second agenda', st.flags.wogStages.blue, 2);
ok('Inescapable Maw spawned', !!st.enemies.find((e) => e.name === '难逃巨腭'));
addDoom(st, 'blue', 6);
eq('blue enters final', st.flags.wogFinal, 'blue');
eq('final agenda card', st.agenda.cardId, '86034');
ok('Silenus spawned at hub', !!st.enemies.find((e) => e.name === '西勒诺斯' && e.location === 'oa_86001_86024'));
eq('final agenda threshold 9', st.agenda.max, 9);
H.addDoom(st, 9);
eq('final agenda loss R6', st.pendingResolution && st.pendingResolution.choices[0], 'R6');
eq('ended', st.phase, 'ended');

st = fresh(0.3);
addDoom(st, 'green', 6);
ok('Horrific Shoggoth spawned', !!st.enemies.find((e) => e.name === '可怕的修格斯'));
addDoom(st, 'green', 6);
ok('Vile Broodmaster spawned', !!st.enemies.find((e) => e.name === '卑鄙护卵者'));
addDoom(st, 'green', 6);
eq('green final', st.flags.wogFinal, 'green');
eq('green final agenda card', st.agenda.cardId, '86040');
const maghan = st.enemies.find((e) => e.name === '梅根-阿卡特');
ok('Magh\'an Ark\'at spawned', !!maghan);
if (maghan) { maghan.health = 1; H.damageEnemy(st, maghan, 1); }
resolveAwards(st, ['take', 'take']);
eq('green boss win R4', st.pendingResolution && st.pendingResolution.choices[0], 'R4');
eq('R4 awards Cloak and Blade', [st.players[0].deck.includes('86051'), st.players[0].deck.includes('86054')], [true, true]);

st = fresh(0.4);
addDoom(st, 'red', 6);
ok('fourth Trylogog with swarming', !!st.enemies.find((e) => e.name === '三重蝗' && (e.swarmCards || 0) >= 2));
addDoom(st, 'red', 6);
ok('Droning Horde spawned', !!st.enemies.find((e) => e.name === '嗡鸣虫群'));
addDoom(st, 'red', 6);
eq('red final', st.flags.wogFinal, 'red');
eq('red final agenda card', st.agenda.cardId, '86046');
H.damageEnemy(st, st.enemies.find((e) => e.name === '艾泽尔-赞-雷兹尔'), 99);
resolveAwards(st, ['take', 'take']);
eq('red boss win R2', st.pendingResolution && st.pendingResolution.choices[0], 'R2');
eq('R2 awards Cloak and Skull', [st.players[0].deck.includes('86051'), st.players[0].deck.includes('86055')], [true, true]);

console.log('\n== Act 1 and sealing ==');
st = fresh(0.2);
let gate = S.canAdvanceAct(st, {});
ok('cultist blocks act 1', typeof gate === 'string' && /异教徒/.test(gate), gate);
st.enemies = []; st.players[0].clues = 3; st.act.clues = 3;
let r = H.advanceAct(st);
ok('act 1 advances after cultists gone', r && r.ok, r && r.msg);
eq('act now 2', st.act.stage, 2);
eq('hub enters play', loc(st, 'oa_86001_86024').inPlay, true);
eq('act 2 has no generic clue cost', [st.act.clues, st.act.cardId], [0, '86012']);

st.players[0].location = 'oa_86001_86016';
st.players[0].clues = 20;
st.players[0].stats.will = 8;
const ab = S.locationAbilitiesFor(st, loc(st, 'oa_86001_86016'), st.players[0]).find((x) => /封印/.test(x.label));
ok('seal action offered at ritual site', !!ab);
for (let i = 0; i < 3; i++) ab.use(st, st.players[0]);
eq('hub has 6 clues', st.storyAssets.find((a) => a.key === 'wogHub').clues, 6);
resolveAwards(st, ['take', 'take']);
eq('sealed -> R1', st.pendingResolution && st.pendingResolution.choices[0], 'R1');
eq('scenario ended', st.phase, 'ended');

console.log('\n== Locations and encounters ==');
st = fresh(0.2);
eq('Arkham move ability', /阿卡姆/.test(S.locationAbilitiesFor(st, loc(st, 'oa_86001_86014'), st.players[0])[0].label), true);
eq('ritual ward ability', /界护/.test(S.locationAbilitiesFor(st, loc(st, 'oa_86001_86016'), st.players[0]).map((x) => x.label).join(' ')), true);
eq('Arcade test ability', /线索/.test(S.locationAbilitiesFor(st, loc(st, 'oa_86001_86017'), st.players[0])[0].label), true);
eq('19 encounter cards', st.encounter.deck.length, 19);
const c26 = st.encounter.deck.find((c) => c.code === '86026');
ok('death and decay present', !!c26);
if (c26) { H.runEncounterEffect('wogDecay', st, c26, 0.5, st.players[0]); eq('decay prompts choice', st.pendingChoice && st.pendingChoice.id, 'wogDecay'); }

console.log('\n== Encounter fidelity ==');
st = fresh(0.2);
st.enemies = [];
const p0 = st.players[0], nearLoc = st.locations[p0.location].links[0], farLoc = Object.keys(st.locations).find((id) => id !== p0.location && id !== nearLoc);
const nearGreen = { id: 'nearg', key: 'oa_86001_e_86027', name: '近处绿敌', traits: 'Humanoid. Mutated. 绿', location: nearLoc, health: 1, damage: 1, horror: 0 };
const farGreen = { id: 'farg', key: 'oa_86001_e_86027', name: '远处绿敌', traits: 'Humanoid. Mutated. 绿', location: farLoc, health: 9, damage: 1, horror: 0 };
st.enemies = [nearGreen, farGreen];
H.runEncounterEffect('wogPredator', st, { code: '86028', name: '掠食者的呼唤' }, 0.5, p0);
ok('predator attaches to nearest green enemy', (nearGreen.attachments || []).some((a) => a.cardId === '86028') && !(farGreen.attachments || []).length);
eq('predator nearest enemy gets +1 fight', nearGreen.fightBonus, 1);

st = fresh(0.2); st.enemies = [];
const redFar = { id: 'redfar', key: 'oa_86001_e_86029', name: '远处红敌', traits: 'Humanoid. 红', location: farLoc, health: 2, damage: 1, horror: 0, exhausted: false };
st.enemies = [redFar];
H.runEncounterEffect('wogRavages', st, { code: '86032', name: '战后残迹' }, 0.5, p0);
ok('ravages moves enemy to drawer and engages', redFar.location === p0.location && redFar.engaged === true);
ok('ravages enemy does not exhaust', redFar.exhausted === false);

st = fresh(0.2); st.enemies = [];
const g1 = { id: 'g1', key: 'oa_86001_e_86027', name: '绿1', traits: 'Humanoid. 绿', location: p0.location, health: 2 };
const b1 = { id: 'b1', key: 'oa_86001_e_86025', name: '蓝1', traits: 'Humanoid. 蓝', location: p0.location, health: 2 };
st.enemies = [g1, b1];
H.runEncounterEffect('wogSleep', st, { code: '86033', name: '熟睡之时' }, 0.5, p0);
eq('while they sleep puts doom on every tied top faction', st.flags.wogTracks, { green: 1, blue: 1, red: 0 });

st = fresh(0.2); st.enemies = [];
st.pendingChoice = { id: 'wogHellfire', inv: p0.id, invName: p0.name, options: [{ key: 'damage' }, { key: 'clues' }] };
const beforeClues = loc(st, p0.location).clues;
S.hooks.choiceResolved(st, { id: 'wogHellfire', inv: p0.id, choice: 'clues' });
eq('hellfire clue choice adds 2 clues to location', loc(st, p0.location).clues, beforeClues + 2);

console.log('\n== Warring enemies ==');
st = fresh(0.2);
st.enemies = [];
const ark = loc(st, 'oa_86001_86014');
const near = ark.links[0];
const blue = { id: 'wb', key: 'oa_86001_e_86025', name: '蓝色战士', traits: 'Humanoid. 蓝', location: 'oa_86001_86014', health: 4, damage: 1, horror: 0, engaged: false };
const red = { id: 'wr', key: 'oa_86001_e_86029', name: '红色战士', traits: 'Humanoid. 红', location: near, health: 3, damage: 1, horror: 0, engaged: false };
st.enemies.push(blue, red);
blue.warring = true; red.warring = true;
S.hooks.enemyPhaseStart(st);
eq('warring blue moves toward red', blue.location, near);
eq('warring red moves toward blue', red.location, near);
st.enemies = [blue, { id: 'wr2', key: 'oa_86001_e_86029', name: '红色战士2', traits: 'Humanoid. 红', location: near, health: 1, damage: 1, horror: 0, engaged: false, warring: true }];
blue.location = near;
const doomed0 = st.flags.wogTracks.blue;
S.hooks.enemyPhaseStart(st);
ok('warring kill removes enemy', !st.enemies.some((e) => e.id === 'wr2'));
eq('warring kill adds attacker agenda doom', st.flags.wogTracks.blue, doomed0 + 1);

const blueSwarm = { id: 'ws', key: 'oa_86001_e_86037', name: '蜂拥蓝色', traits: 'Creature. 蓝', location: near, health: 5, damage: 1, horror: 0, engaged: false, warring: true, swarmCards: 2, cannotDefeat: true, swarmCannotDefeat: true };
const redTarget = { id: 'rt', key: 'oa_86001_e_86029', name: '红色目标', traits: 'Humanoid. 红', location: near, health: 2, damage: 1, horror: 0, engaged: false, warring: true };
st.enemies = [blueSwarm, redTarget];
S.hooks.enemyPhaseStart(st);
ok('warring swarm attacks once per swarm card', !st.enemies.some((e) => e.id === 'rt'));
eq('warring swarm kill also adds doom', st.flags.wogTracks.blue, doomed0 + 2);

console.log('\n== Ward prevention ==');
st = fresh(0.2);
st.flags.wogWards = { green: 0, blue: 2, red: 0 };
S.addFactionDoom(st, 'blue', 3);
eq('two wards prevent two doom', st.flags.wogTracks.blue, 1);
eq('wards consumed by prevented amount', st.flags.wogWards.blue, 0);
st = fresh(0.2);
st.flags.wogWards = { green: 0, blue: 2, red: 0 };
S.addFactionDoom(st, 'blue', 1);
eq('wards remain when not fully used', st.flags.wogWards.blue, 1);
eq('one doom placed after one ward', st.flags.wogTracks.blue, 0);

console.log('\n== Final agenda mythos ==');
st = fresh(0.2);
st.flags.wogFinal = 'blue'; st.flags.wogTracks = { green: 0, blue: 0, red: 0 }; st.agenda.doom = 0; st.agenda.max = 9;
S.hooks.mythosStart(st);
eq('final agenda gains one doom each mythos', st.flags.wogTracks.blue, 1);
eq('final agenda shows doom', st.agenda.doom, 1);

console.log('\n== Story asset award ==');
st = fresh(0.2);
addDoom(st, 'blue', 6); addDoom(st, 'blue', 6); addDoom(st, 'blue', 6);
eq('blue final for award', st.flags.wogFinal, 'blue');
const boss = st.enemies.find((e) => e.name === '西勒诺斯');
const lead = st.players.find((p) => p.lead) || st.players[0];
const deckBefore = lead.deck.length;
H.damageEnemy(st, boss, 99);
resolveAwards(st, ['take', 'take']);
eq('R3 awards Cloak and Dreaded End', [lead.deck.indexOf('86051') >= 0, lead.deck.indexOf('86053') >= 0, lead.deck.length], [true, true, deckBefore + 2]);

console.log('\n== Encounter edge choices ==');
st = fresh(0.2);
const tieP = st.players[0];
st.enemies = [
  { id: 'tieA', key: 'oa_86001_e_86027', name: '同距绿敌甲', traits: 'Humanoid. 绿', location: tieP.location, health: 1, damage: 1, horror: 0 },
  { id: 'tieB', key: 'oa_86001_e_86027', name: '同距绿敌乙', traits: 'Humanoid. 绿', location: tieP.location, health: 1, damage: 1, horror: 0 }
];
H.runEncounterEffect('wogPredator', st, { code: '86028' }, () => 0.2, tieP);
eq('predator tie prompts lead choice', st.pendingChoice && st.pendingChoice.id, 'wogPredatorTarget');
st.pendingChoice = null;
S.hooks.choiceResolved(st, { id: 'wogPredatorTarget', choice: 'tieB' });
ok('predator tie attaches chosen enemy', st.enemies.find(e => e.id === 'tieB').attachments.some(a => a.cardId === '86028') && !(st.enemies.find(e => e.id === 'tieA').attachments || []).length);

st = fresh(0.2);
const trP = st.players[0];
trP.assets = [{ name: '手杖', health: 1, healthMax: 1 }, { name: '怀表', health: 2, healthMax: 2 }];
const insect = { id: 'trInsect', key: 'oa_86001_e_86049', name: '三重蝗', traits: 'Insect. 蝗虫', location: trP.location, health: 3, damage: 1, horror: 1 };
st.enemies = [insect];
H.runEncounterEffect('wogTransmogrify', st, { code: '86050' }, () => 0.2, trP);
eq('transmogrify prompts asset choice', st.pendingChoice && st.pendingChoice.id, 'wogTransmogrifyAsset');
eq('transmogrify options count', st.pendingChoice.options.length, 2);
st.pendingChoice = null;
S.hooks.choiceResolved(st, { id: 'wogTransmogrifyAsset', inv: trP.id, choice: '1', data: { insectId: 'trInsect' } });
eq('transmogrify moves chosen asset', trP.assets.length, 1);
eq('transmogrify swarm card', insect.swarmCards, 1);
eq('transmogrify insect health +1', insect.health, 4);

st = fresh(0.2);
const dcP = st.players[0]; dcP.damage = 0; dcP.assets = [{ name: '护符', health: 2, healthMax: 2 }];
H.runEncounterEffect('wogDecay', st, { code: '86026' }, () => 0.2, dcP);
st.pendingChoice = null;
S.hooks.choiceResolved(st, { id: 'wogDecay', inv: dcP.id, choice: 'damage' });
eq('decay direct damage pierces soak', dcP.damage, 1);
eq('decay damages each asset', dcP.assets[0].health, 1);

console.log('\n== 1:1 fixes ==');
st = fresh(0.2);
const cp = st.players[0];
const cpCity = loc(st, 'oa_86001_86015');
const cpEnemy = { id: 'cityE', key: 'oa_86001_e_86025', name: '普罗维登斯敌人', traits: 'Humanoid. 蓝', location: 'oa_86001_86015', health: 10 };
st.enemies.push(cpEnemy);
const cityAb = S.locationAbilitiesFor(st, cpCity, cp)[0];
eq('city ability offered without consuming limit on can()', cityAb.can(st, cp), null);
eq('city can() is side-effect free', st.flags.wogGameLimits['wogCityoa_86001_86015'], undefined);
cityAb.use(st, cp);
if (st.pendingChoice) S.hooks.choiceResolved(st, { id: 'wogCityStrike', inv: cp.id, choice: 'cityE' });
eq('city ability damages the enemy at the city location', cpEnemy.health, 7);
eq('city ability now used once per game', st.flags.wogGameLimits['wogCityoa_86001_86015'], true);

st = fresh(0.2); st.enemies = [];
const brood = H.spawnEnemy(st, 'oa_86001_e_86042', 'oa_86001_86020');
brood.health = 7; brood.maxHealth = 7;
H.runEncounterEffect('wogHunt', st, { code: '86045' }, () => 0.2, st.players[0]);
eq('broodmaster gains +1 health per mutation', brood.health, 9);
eq('broodmaster forced adds one extra mutation', brood.mutations, 2);
const shog = H.spawnEnemy(st, 'oa_86001_e_86043', 'oa_86001_86020');
S.hooks.enemyAttacked(st, { enemy: shog });
eq('forced mutation applies to every enemy while broodmaster is in play', shog.mutations, 2);

st = fresh(0.2); st.enemies = [];
const blueAloof = H.spawnEnemy(st, 'oa_86001_e_86025', 'oa_86001_86016');
addDoom(st, 'blue', 6); addDoom(st, 'blue', 6); addDoom(st, 'blue', 6);
eq('final blue agenda strips aloof/warring and grants hunter', [blueAloof.aloof, blueAloof.warring, blueAloof.hunter], [false, false, true]);
const silHp = st.enemies.find((e) => e.key === 'oa_86001_e_86035');
eq('Silenus global health 8 per investigator', [silHp.health, silHp.maxHealth], [8, 8]);

st = fresh(0.2);
addDoom(st, 'red', 12);
const horde = st.enemies.find((e) => e.key === 'oa_86001_e_86048');
eq('Droning Horde enters with Swarming 6', [horde.swarmCards, horde.health], [6, 7]);
const dhP = st.players[0]; dhP.hand = ['手牌甲'];
eq('Droning Horde forced asks each investigator for a hand card', st.pendingChoice && st.pendingChoice.id, 'wogDroningHand');
S.hooks.choiceResolved(st, { id: 'wogDroningHand', inv: dhP.id, choice: '0', data: st.pendingChoice.data });
eq('Droning Horde forced adds a swarm card', [horde.swarmCards, horde.health, dhP.hand.length], [7, 8, 0]);

st = fresh(0.2); st.enemies = [];
H.spawnEnemy(st, 'oa_86001_e_86036', st.players[0].location);
const mawP = st.players[0];
H.runEncounterEffect('wogDecay', st, { code: '86026' }, () => 0.2, mawP);
eq('inescapable maw forces two choices', st.pendingChoice.data.need, 2);
let mawData = st.pendingChoice.data;
S.hooks.choiceResolved(st, { id: 'wogDecay', inv: mawP.id, choice: 'doom', data: mawData });
eq('first forced choice re-prompts', st.pendingChoice && st.pendingChoice.id, 'wogDecay');
mawData = st.pendingChoice.data;
S.hooks.choiceResolved(st, { id: 'wogDecay', inv: mawP.id, choice: 'damage', data: mawData });
eq('both forced choices resolve', [st.flags.wogTracks.blue, mawP.damage], [1, 1]);

st = fresh(0.2);
const dp = st.players[0];
dp.assets = [{ name: '刀', traits: 'Item. Weapon', health: 1 }, { name: '灯', traits: 'Item. Tool', health: 1 }];
H.runEncounterEffect('wogDecay', st, { code: '86026' }, () => 0.2, dp);
eq('decay offers item option when item exists', st.pendingChoice.options.some((o) => o.key === 'item'), true);
st.pendingChoice = null;
S.hooks.choiceResolved(st, { id: 'wogDecay', inv: dp.id, choice: 'item' });
eq('decay asks which item to remove', st.pendingChoice && st.pendingChoice.id, 'wogDecayItem');
S.hooks.choiceResolved(st, { id: 'wogDecayItem', inv: dp.id, choice: '1' });
eq('decay removes selected item', dp.assets.map((a) => a.name), ['刀']);

st = fresh(0.2);
const ip = st.players[0];
ip.hand = ['a', 'b', 'c', 'd', 'e'];
H.runEncounterEffect('wogInevitable', st, { code: '86039' }, () => 0.2, ip);
S.hooks.choiceResolved(st, { id: 'wogInevitable', inv: ip.id, choice: 'hand3' });
eq('inevitable asks for three hand cards', st.pendingChoice && st.pendingChoice.id, 'wogInevitableHand');
for (const pick of ['1', '2', '4']) {
  const hd = st.pendingChoice.data;
  S.hooks.choiceResolved(st, { id: 'wogInevitableHand', inv: ip.id, choice: pick, data: hd });
}
eq('inevitable removes exactly the selected three', ip.hand, ['a', 'd']);

st = fresh(0.2); st.enemies = [];
const hp = st.players[0]; hp.clues = 6;
H.spawnEnemy(st, 'oa_86001_e_86035', 'oa_86001_86024');
const hubAb = S.locationAbilitiesFor(st, loc(st, 'oa_86001_86024'), hp).find((x) => /攻击外神/.test(x.label));
hubAb.use(st, hp);
eq('hub attack asks will or intellect', st.pendingChoice && st.pendingChoice.id, 'wogHubStat');
const hubBoss = st.enemies.find((e) => e.key === 'oa_86001_e_86035');
const hubData0 = st.pendingChoice.data;
S.hooks.choiceResolved(st, { id: 'wogHubStat', inv: hp.id, choice: 'intellect', data: hubData0 });
const hubData = st.pendingChoice.data;
S.hooks.choiceResolved(st, { id: 'wogHubPay', inv: hp.id, choice: 'player', data: hubData });
eq('hub attack pays 3 clues', hp.clues, 3);
eq('hub attack damages ancient one', hubBoss.health, 6);

st = fresh(0.2); st.enemies = [];
const sp = st.players[0]; sp.location = 'oa_86001_86024'; sp.hand = ['x', 'y'];
H.spawnEnemy(st, 'oa_86001_e_86035', 'oa_86001_86024');
S.hooks.mythosPhaseEnd(st);
eq('Silenus mythos forced prompts investigator', st.pendingChoice && st.pendingChoice.id, 'wogSilenus');
S.hooks.choiceResolved(st, { id: 'wogSilenus', inv: sp.id, choice: 'hand', data: st.pendingChoice.data });
eq('Silenus mythos hand choice removes all hand cards', sp.hand, []);

st = fresh(0.2); st.enemies = [];
const gp = st.players[0]; gp.location = 'oa_86001_86024'; gp.damage = 0;
const mag = H.spawnEnemy(st, 'oa_86001_e_86041', 'oa_86001_86024'); mag.health = 8; mag.mutations = 0;
S.hooks.mythosPhaseEnd(st);
eq('Maghan mythos mutates itself and damages investigators', [mag.mutations, gp.damage], [1, 1]);

st = fresh(0.2); st.enemies = [];
const ep = st.players[0]; ep.location = 'oa_86001_86024'; ep.hand = ['h1', 'h2']; ep.assets = [{ name: '一个支援' }];
H.spawnEnemy(st, 'oa_86001_e_86047', 'oa_86001_86024');
const ins = H.spawnEnemy(st, 'oa_86001_e_86049', 'oa_86001_86024'); ins.health = 3;
S.hooks.mythosPhaseEnd(st);
eq('Ezel mythos asks for hand card first', st.pendingChoice && st.pendingChoice.id, 'wogEzelHand');
S.hooks.choiceResolved(st, { id: 'wogEzelHand', inv: ep.id, choice: '1', data: st.pendingChoice.data });
eq('Ezel mythos then asks for asset', st.pendingChoice && st.pendingChoice.id, 'wogEzelAsset');
S.hooks.choiceResolved(st, { id: 'wogEzelAsset', inv: ep.id, choice: '0', data: st.pendingChoice.data });
eq('Ezel mythos places both under insect', [ins.swarmCards, ins.health, ep.hand.length, ep.assets.length], [2, 5, 1, 0]);

st = fresh(0.2); st.enemies = [];
const ap = st.players[0]; ap.damage = 0; ap.horror = 0;
const tryl = H.spawnEnemy(st, 'oa_86001_e_86049', ap.location); tryl.health = 3;
tryl.warring = false; tryl.engaged = true; tryl.engagedWith = [ap.id]; tryl.exhausted = false;
st.phase = 'investigation'; ap.actions = 0;
E.act(st, { type: 'endTurn' }, ap.id, () => 0.2);
ok('Trylogog attack offers damage-or-horror choice', !!(st.pendingChoice && st.pendingChoice.options.some((o) => o.key === 'atk:mode:damage')));
E.act(st, { type: 'choose', choice: 'atk:mode:damage' }, ap.id, () => 0.2);
eq('Trylogog chosen damage does not also deal horror', [ap.damage, ap.horror], [1, 0]);

st = fresh(0.2); st.enemies = [];
const sap = st.players[0]; sap.damage = 0; sap.horror = 0;
const stryl = H.spawnEnemy(st, 'oa_86001_e_86049', sap.location);
stryl.health = 3; stryl.maxHealth = 3; stryl.swarmCards = 2;
stryl.warring = false; stryl.engaged = true; stryl.engagedWith = [sap.id]; stryl.exhausted = false;
st.phase = 'investigation'; sap.actions = 0;
E.act(st, { type: 'endTurn' }, sap.id, () => 0.2);
let swarmChoices = 0;
while (st.pendingChoice && st.pendingChoice.id === 'attack-enemyAttackBefore' && swarmChoices < 5) {
  E.act(st, { type: 'choose', choice: 'atk:mode:damage' }, sap.id, () => 0.2);
  swarmChoices++;
}
eq('Swarming attack opens one window per swarm card', swarmChoices, 3);
eq('Swarming chosen damage resolves each attack separately', [sap.damage, sap.horror, st.swarmAttack], [3, 0, null]);

console.log('\nRESULT ' + pass + ' pass / ' + fail + ' fail');
process.exit(fail ? 1 : 0);
