/* 交战限制与“非精英不能攻击”效果闭环 */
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
const E = global.window.ArkhamEngine;
const P = global.window.ArkhamCardsPack;

function fresh() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  s.players[0].resources = 5;
  s.players[0].actions = 5;
  return s;
}

function playCard(s, id) {
  const def = Object.assign({}, P.cards[id], { cost: 0 });
  E.registerContent({ cards: { [id]: def } });
  s.players[0].hand.push(id);
  const idx = s.players[0].hand.indexOf(id);
  return E.act(s, { type: 'play', index: idx }, s.players[0].id, () => 0.2);
}

function addEnemy(s, locId) {
  const e = {
    id: 'e1', name: '测试敌人', health: 4, fight: 2, evade: 2,
    damage: 1, horror: 1, location: locId, engaged: false, exhausted: false
  };
  s.enemies.push(e);
  return e;
}

const s0 = fresh();
const start = s0.players[0].location;
const hall = (s0.locations[start] && s0.locations[start].links || [])[0];
const enemy0 = addEnemy(s0, hall);
E.act(s0, { type: 'move', to: hall }, s0.players[0].id, () => 0.2);
ok('对照组：进入敌人所在地点会交战', enemy0.engaged === true && enemy0.engagedWith.indexOf(s0.players[0].id) >= 0, enemy0.engagedWith.join(','));

const s1 = fresh();
const hall1 = (s1.locations[start] && s1.locations[start].links || [])[0];
const enemy1 = addEnemy(s1, hall1);
const p1 = s1.players[0];
const played = playCard(s1, '07010');
ok('潜于阴影可打出', played && played.ok !== false, played && played.msg);
ok('潜于阴影登记本轮禁止交战', (s1.effects || []).some((e) => e.kind === 'noEngage' && String(e.invId) === String(p1.id)));
const move1 = E.act(s1, { type: 'move', to: hall1 }, p1.id, () => 0.2);
ok('禁止交战期间进入敌人地点不交战', move1 && move1.ok !== false && enemy1.engaged === false, enemy1.engagedWith.join(','));

E.runHooks('roundEnd', s1, {});
const req = { inv: p1, enemy: enemy1, blocked: false };
E.runHooks('investigatorWouldEngage', s1, req);
ok('轮末后交战限制失效', req.blocked === false, JSON.stringify((s1.effects || []).map((e) => e.kind)));

const s2 = fresh();
const enemy2 = addEnemy(s2, start);
const p2 = s2.players[0];
playCard(s2, '01010');
const nonElite = { enemy: enemy2, target: p2, damage: 1, horror: 1, cancel: false };
E.runHooks('enemyWouldAttack', s2, nonElite);
ok('在逃中：非精英敌人攻击被取消', nonElite.cancel === true);

const s3 = fresh();
const elite = Object.assign({}, enemy2, { id: 'e2', name: '精英敌人', elite: true });
s3.enemies.push(elite);
const p3 = s3.players[0];
playCard(s3, '01010');
const eliteCtx = { enemy: elite, target: p3, damage: 1, horror: 1, cancel: false };
E.runHooks('enemyWouldAttack', s3, eliteCtx);
ok('在逃中：精英敌人仍可攻击', eliteCtx.cancel === false);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
