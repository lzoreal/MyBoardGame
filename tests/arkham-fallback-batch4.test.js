/* fallback 批次 4：临时支援、追踪、定向检索与行动回收 */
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
function put(s, id, target, free) {
  const inv = s.players[0];
  if (!P.cards[id]._testCostPatched) {
    E.registerContent({ cards: { [id]: Object.assign({}, P.cards[id], { cost: 0 }) } });
    P.cards[id]._testCostPatched = true;
  }
  inv.hand.push(id);
  return E.act(s, { type: 'play', index: inv.hand.indexOf(id), target }, inv.id, () => 0.2);
}
function choose(s, key) {
  return E.act(s, { type: 'choose', choice: key }, s.pendingChoice.inv, () => 0.2);
}
function auto(s) {
  let guard = 0;
  while (s.pendingChoice && guard++ < 8) choose(s, s.pendingChoice.options[0].key);
}
function enemy(s, id, loc, extra) {  const inv = s.players[0];
  const e = Object.assign({
    id: id, name: id, health: 4, maxHealth: 4, fight: 2, evade: 2, damage: 1, horror: 1,
    location: loc || inv.location, engaged: false, engagedWith: [], exhausted: false
  }, extra || {});
  s.enemies.push(e);
  return e;
}
function linkOf(s) { return (s.locations[s.players[0].location] || {}).links[0]; }

ok('批次 4：fallback 清零', P.cardEffectAudit.fallback === 0, P.cardEffectAudit.compiled + '/' + P.cardEffectAudit.fallback);

const clue = fresh();
const clueLoc = clue.locations[clue.players[0].location];
clue.players[0].clues = 1;
clue.players[0].damage = 3;
const clueBefore = clueLoc.clues;
put(clue, '09046');
ok('09046 深入调查：线索留在地点，治愈 3 伤害', clue.players[0].clues === 0 && clueLoc.clues === clueBefore + 1 && clue.players[0].damage === 0, clue.players[0].clues + '/' + clueLoc.clues + '/' + clue.players[0].damage);

const temp = fresh();
temp.players[0].hand.push('10035');
put(temp, '60465');
auto(temp);
const spellInPlay = temp.players[0].assets.indexOf('10035') >= 0;
E.runHooks('roundEnd', temp, {});
ok('60465 镜像形态：法术临时入场，回合结束混洗回牌库', spellInPlay && temp.players[0].assets.indexOf('10035') < 0 && temp.players[0].deck.indexOf('10035') >= 0, spellInPlay + '/' + temp.players[0].deck.length);

const track = fresh();
const trackLoc = linkOf(track);
enemy(track, 'track1', trackLoc);
put(track, '08084', 'track1');
auto(track);
ok('08084 穷追不舍：向敌人移动', track.players[0].location === trackLoc, track.players[0].location + '/' + trackLoc);

const track2 = fresh();
const track2Loc = linkOf(track2);
track2.locations[track2Loc].clues = 2;
enemy(track2, 'track2e', track2Loc);
put(track2, '08085', 'track2e');
auto(track2);
ok('08085 循迹追凶：移动并发现 1 线索', track2.players[0].location === track2Loc && track2.players[0].clues === 1, track2.players[0].clues);

const search = fresh(['detective', 'scholar']);
const targetP = search.players[1];
targetP.deck.push('10021');
put(search, '09036', targetP.id);
ok('09036 顺手牵羊：目标检索武器入手', targetP.hand.indexOf('10021') >= 0, targetP.hand.length);

const ally = fresh();
ally.players[0].hand.push('10041');
put(ally, '09066');
const allyInPlay = ally.players[0].assets.indexOf('10041') >= 0;
E.runHooks('turnEnd', ally, { inv: ally.players[0] });
ok('09066 连打带跑：盟友临时入场，回合结束返回手牌', allyInPlay && ally.players[0].hand.indexOf('10041') >= 0 && ally.players[0].assets.indexOf('10041') < 0, allyInPlay + '/' + ally.players[0].hand.length);

const enc = fresh();
enc.encounter = { deck: [{ key: 'ghoul', name: '食尸鬼', type: 'enemy' }], discard: [] };
enc.players[0].clues = 0;
put(enc, '09068');
const encEnemy = (enc.enemies || [])[0];
ok('09068 严阵以待：检索敌人交战、发现线索、按生命获得资源', !!encEnemy && encEnemy.engaged === true && enc.players[0].clues === 1 && enc.players[0].resources === 20 + (Number(encEnemy.health) || 0), encEnemy && (encEnemy.engaged + '/' + enc.players[0].clues + '/' + enc.players[0].resources));

const scrap = fresh();
scrap.players[0].discard.push('10013');
const scrapBefore = scrap.players[0].resources;
put(scrap, '09116');
E.act(scrap, { type: 'choose', choice: 'scrap:10013' }, scrap.players[0].id, () => 0.2);
ok('09116 变废为宝：移除弃牌堆道具换资源', (scrap.gameRemoved || []).indexOf('10013') >= 0 && scrap.players[0].resources === scrapBefore + 2, (scrap.gameRemoved || []).length + '/' + scrap.players[0].resources);

const day = fresh();
const dayInv = day.players[0];
const dayRound = day.round;
put(day, '04233');
ok('04233 及时行乐：按已执行行动数获得资源并结束回合', dayInv.resources >= 21 && day.round > dayRound, dayInv.resources + '/' + day.round);

const fac = fresh();
fac.players[0].assets.push('10084');
fac.players[0].assetInstances = [{ id: '10084', ownerId: fac.players[0].id }];
const facHand = fac.players[0].hand.length;
put(fac, '04234');
E.act(fac, { type: 'choose', choice: 'gain:d3' }, fac.players[0].id, () => 0.2);
ok('04234 神秘遗物：弃神秘支援并抽 3', fac.players[0].assets.indexOf('10084') < 0 && fac.players[0].discard.indexOf('10084') >= 0 && fac.players[0].hand.length === facHand + 3, facHand + '/' + fac.players[0].hand.length + '/' + fac.players[0].assets.join(',') + '/' + fac.players[0].discard.join(','));

const near = fresh();
const nearLoc = near.players[0].location;
const nearLink = linkOf(near);
near.locations[nearLoc].clues = 1;
near.locations[nearLink].clues = 2;
near.flags.negotiated = true;
put(near, '10078');
auto(near);
ok('10078 现场勘查：现场与连接地点共发现 2 线索', near.players[0].clues === 2, near.players[0].clues);

const tip = fresh();
const tipLoc = tip.players[0].location;
const tipLink = linkOf(tip);
tip.locations[tipLoc].clues = 1;
tip.locations[tipLink].clues = 2;
tip.lastTest = { success: false, stat: 'int', by: 3 };
put(tip, '60524');
auto(tip);
ok('60524 “看看我发现了什么！”：同原语发现 2 线索', tip.players[0].clues === 2, tip.players[0].clues);

const cycle = fresh();
enemy(cycle, 'ex1', null, { exhausted: true });
enemy(cycle, 'ex2', null, { exhausted: true });
enemy(cycle, 'ex3', null, { exhausted: true });
enemy(cycle, 'ex4', null, { exhausted: true });
const cycBefore = cycle.players[0].resources;
put(cycle, '09078');
for (const k of ['res2', 'dmg2', 'clue1', 'draw1']) {
  if (cycle.pendingChoice) choose(cycle, k);
}
ok('09078 一网打尽：依次结算 4 个横置敌人', cycle.players[0].resources === cycBefore + 2 && cycle.enemies[1].health === 2 && cycle.enemies[2].health === 4 && cycle.players[0].clues === 1, cycle.players[0].resources + '/' + cycle.enemies[1].health + '/' + cycle.players[0].clues);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);


