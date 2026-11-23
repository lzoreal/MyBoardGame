/* fallback 批次 5：线索选择、手牌重抽、躲避回收与定向检索 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}

global.window = {};
require(path.join(root, 'js', 'games', 'arkham.js'));
require(path.join(root, 'js', 'games', 'arkham-official-cards.js'));
require(path.join(root, 'js', 'games', 'arkham-official-card-effects.js'));
const E = window.ArkhamEngine;
const P = window.ArkhamCardsPack;

function fresh(ids) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ids || ['detective'] });
  s.players.forEach((p) => { p.resources = 20; p.actions = 3; });
  return s;
}
function put(s, id, target, rng) {
  const inv = s.players[0];
  if (!P.cards[id]._testCostPatched) {
    E.registerContent({ cards: { [id]: Object.assign({}, P.cards[id], { cost: 0 }) } });
    P.cards[id]._testCostPatched = true;
  }
  inv.hand.push(id);
  return E.act(s, { type: 'play', index: inv.hand.indexOf(id), target }, inv.id, rng || (() => 0.2));
}
function choose(s, key) {
  return E.act(s, { type: 'choose', choice: key }, s.pendingChoice.inv, () => 0.2);
}
function auto(s) {
  let guard = 0;
  while (s.pendingChoice && guard++ < 8) choose(s, s.pendingChoice.options[0].key);
}
function enemy(s, id, loc, extra) {
  const inv = s.players[0];
  const e = Object.assign({
    id: id, name: id, health: 4, maxHealth: 4, fight: 2, evade: 2, damage: 1, horror: 1,
    location: loc || inv.location, engaged: false, engagedWith: [], exhausted: false
  }, extra || {});
  s.enemies.push(e);
  return e;
}

ok('批次 5：fallback 清零', P.cardEffectAudit.fallback === 0, P.cardEffectAudit.compiled + '/' + P.cardEffectAudit.fallback);

const doubt = fresh();
const doubtLoc = doubt.locations[doubt.players[0].location];
doubtLoc.clues = 2;
put(doubt, '98005');
const doubtChoice = doubt.pendingChoice;
ok('98005 疑云未消：打出后进入放置/发现选择', !!doubtChoice && doubtChoice.id === 'event-98005' && (doubt.gameRemoved || []).indexOf('98005') >= 0, doubtChoice && doubtChoice.options.length);
E.act(doubt, { type: 'choose', choice: 'place' }, doubt.players[0].id, () => 0.2);
ok('98005 疑云未消：选择放置后地点 +1 线索', doubtLoc.clues === 3, doubtLoc.clues);

const refresh = fresh();
const rInv = refresh.players[0];
rInv.hand = ['knife', 'notes', 'windfall', 'lucky', 'knife', 'insight', '10135'];
rInv.handLimit = 8;
put(refresh, '05318');
if (refresh.pendingChoice) choose(refresh, 'shuffle:knife');
if (refresh.pendingChoice) choose(refresh, 'done');
ok('05318 窥看不思议之事：洗回非弱点并补至上限', rInv.hand.length === 8 && rInv.hand.indexOf('10135') >= 0 && (refresh.gameRemoved || []).indexOf('05318') >= 0, rInv.hand.length + '/' + rInv.hand.indexOf('10135'));

const slip = fresh();
const slipEnemy = enemy(slip, 'slip1', null, { elite: false });
slip.flags.lastEvadedEnemy = { id: 'slip1', name: 'slip1', health: 4, elite: false };
slip.encounter = { deck: [], discard: [] };
put(slip, '01083');
ok('01083 千钧一发：被躲避的敌人混洗入遭遇牌库', slip.enemies.indexOf(slipEnemy) < 0 && slip.encounter.deck.some((c) => c.type === 'enemy'), slip.encounter.deck.length);

const gulp = fresh();
gulp.encounter = { deck: [{ key: 'mist', name: '迷雾', type: 'treachery' }, { key: 'ghoul', name: '食尸鬼', type: 'enemy' }], discard: [] };
const gulpRes = gulp.players[0].resources;
put(gulp, '12051');
if (gulp.pendingChoice) choose(gulp, 'enc:0');
const gulpEnemy = gulp.enemies[0];
ok('12051 血腥狂欢：检索敌人并按印刷生命获得资源', !!gulpEnemy && gulp.players[0].resources === gulpRes + (Number(gulpEnemy.maxHealth) || Number(gulpEnemy.health) || 0), gulp.players[0].resources);

const will = fresh();
const willInv = will.players[0];
willInv.assets = ['10019'];
willInv.assetInstances = [{ id: '10019', ownerId: willInv.id }];
will.locations[willInv.location].clues = 1;
will.locations['hallway'].clues = 2;
will.locations['hallway'].revealed = true;
put(will, '12066');
if (will.pendingChoice) choose(will, 'asset:0');
ok('12066 宇宙意志：支援放毁灭并发现两地线索', willInv.assetInstances[0].doom === 1 && willInv.clues === 2, willInv.assetInstances[0].doom + '/' + willInv.clues);

const logic = fresh();
const logicInv = logic.players[0];
logicInv.clues = 2;
logicInv.horror = 5;
put(logic, '52003');
auto(logic);
ok('52003 逻辑推理：按 2 个线索治愈 4 恐惧', logicInv.clues === 2 && logicInv.horror === 1, logicInv.clues + '/' + logicInv.horror);

const bounty = fresh();
bounty.flags.lastDefeatedEnemy = { id: 'dead1', name: 'dead1', health: 5, maxHealth: 5 };
const bountyRes = bounty.players[0].resources;
put(bounty, '60161');
for (let i = 0; i < 5 && bounty.pendingChoice; i++) choose(bounty, 'give:detective');
ok('60161 赏金：按被击败敌人生命获得资源', bounty.players[0].resources === bountyRes + 5, bounty.players[0].resources);

const grace = fresh();
const graceInv = grace.players[0];
graceInv.hand.push('10035');
graceInv.damage = 0;
put(grace, '60463');
ok('60463 巴尔山多的恩宠：自伤 1 并减 3 打出法术', graceInv.damage === 1 && graceInv.assets.indexOf('10035') >= 0, graceInv.damage + '/' + graceInv.assets.join(','));

const hypno = fresh();
const hypnoEnemy = enemy(hypno, 'hyp1', null, { health: 4 });
hypno.encounter = { deck: [], discard: [] };
put(hypno, '60274', 'hyp1', () => 0.2);
ok('60274 催眠：智力检定成功后将敌人混洗入遭遇', hypno.enemies.indexOf(hypnoEnemy) < 0 && hypno.encounter.deck.some((c) => c.type === 'enemy'), hypno.encounter.deck.length);

const awake = fresh();
const awakeInv = awake.players[0];
awakeInv.hand = ['knife'];
awake.locations[awakeInv.location].clues = 2;
awakeInv.clues = 0;
put(awake, '11106');
E.act(awake, { type: 'choose', choice: 'draw_clue' }, awakeInv.id, () => 0.2);
ok('11106 纯粹觉醒：选择抽 2 并发现 1 线索', awakeInv.hand.length === 3 && awakeInv.clues === 1, awakeInv.hand.length + '/' + awakeInv.clues);

const party = fresh();
const partyInv = party.players[0];
partyInv.hand = ['knife'];
party.encounter = { deck: [{ key: 'ghoul', name: '食尸鬼', type: 'enemy' }], discard: [] };
put(party, '11053');
if (party.pendingChoice) choose(party, 'enc:0');
const partyEnemy = party.enemies[0];
ok('11053 宴会在哪儿：横置生成敌人并抽伤害+恐惧', !!partyEnemy && partyEnemy.exhausted === true && partyEnemy.engaged === true && partyInv.hand.length === 3, partyInv.hand.length);

const song = fresh();
song.agenda.doom = song.agenda.max;
const songStage = song.agenda.stage;
put(song, '99002');
E.helpers.advanceAgenda(song);
ok('99002 迷魂之歌：本阶段阻止密谋推进并移出游戏', song.agenda.stage === songStage && (song.gameRemoved || []).indexOf('99002') >= 0, song.agenda.stage + '/' + (song.gameRemoved || []).join(','));

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
