/* 敌人攻击前/后反应窗口：12026 / 60112 / 60122 / 60472 / 60473 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-core.js', 'arkham-official-cards.js', 'arkham-official-card-effects.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const P = global.window.ArkhamCardsPack;

for (const id of ['12026', '60112', '60122', '60472', '60473']) {
  ok(id + ' 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false);
}

E.registerContent({ enemies: { atkenemy: { id: 'atkenemy', name: '测试攻击者', health: 5, fight: 2, evade: 2, damage: 2, horror: 1 } } });

function setup(ids) {
  const s = E.createInitial([], () => 0.4, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const a = s.players[0];
  a.location = 'study';
  a.resources = 8;
  a.hand = ids || [];
  a.actions = 0;
  s.phase = 'investigation';
  s.encounter = { deck: [{ key: 'tr36', name: '测试诡计', type: 'treachery' }], discard: [] };
  s.enemies = [{
    id: 'e1', key: 'atkenemy', name: '测试攻击者', health: 5, maxHealth: 5,
    fight: 2, evade: 2, damage: 2, horror: 1, location: a.location,
    engaged: true, engagedWith: [a.id], exhausted: false
  }];
  return { s, a };
}

function startEnemy(s, a) {
  E.act(s, { type: 'endTurn' }, a.id, () => 0.4);
}

{
  const { s, a } = setup(['12026']);
  startEnemy(s, a);
  ok('12026：攻击结算前出现窗口', s.pendingChoice && s.pendingChoice.id === 'attack-enemyAttackBefore', s.pendingChoice && s.pendingChoice.id);
  E.act(s, { type: 'choose', choice: 'atk:play:' + a.id + ':0' }, a.id, () => 0.4);
  ok('12026：取消攻击并反击1点', a.damage === 0 && a.horror === 0 && s.enemies[0].health === 4, a.damage + '/' + s.enemies[0].health);
}
{
  const { s, a } = setup(['12026']);
  startEnemy(s, a);
  E.act(s, { type: 'choose', choice: 'atk:skip' }, a.id, () => 0.4);
  ok('跳过攻击反应后正常受伤', a.damage === 2 && a.horror === 1, a.damage + '/' + a.horror);
}
{
  const { s, a } = setup(['60122']);
  startEnemy(s, a);
  ok('60122：先制攻击窗口', s.pendingChoice && s.pendingChoice.id === 'attack-enemyAttackBefore', s.pendingChoice && s.pendingChoice.id);
  E.act(s, { type: 'choose', choice: 'atk:play:' + a.id + ':0' }, a.id, () => 0.4);
  ok('60122：攻击命中并仍承受原攻击', s.enemies[0].health === 3 && a.damage === 2, s.enemies[0].health + '/' + a.damage);
}
{
  const { s, a } = setup(['60472']);
  a.damage = 2;
  startEnemy(s, a);
  E.act(s, { type: 'choose', choice: 'atk:play:' + a.id + ':0' }, a.id, () => 0.4);
  ok('60472：取消攻击并治愈2点伤害', a.damage === 0 && a.horror === 0, a.damage + '/' + a.horror);
}
{
  const { s, a } = setup(['60112']);
  startEnemy(s, a);
  ok('60112：攻击后窗口', s.pendingChoice && s.pendingChoice.id === 'attack-enemyAttackAfter', s.pendingChoice && s.pendingChoice.id);
  E.act(s, { type: 'choose', choice: 'atk:play:' + a.id + ':0' }, a.id, () => 0.4);
  ok('60112：攻击后仍可反击', s.enemies[0].health === 4 && a.damage === 2, s.enemies[0].health + '/' + a.damage);
}
{
  const { s, a } = setup(['60473']);
  const p2 = Object.assign({}, a, { id: 'p2', name: '二号调查员', hand: [], discard: [], deck: [], damage: 0, horror: 0, turnDone: false, location: 'study' });
  s.players.push(p2);
  s.enemies[0].engagedWith = ['p2'];
  a.turnDone = false;
  E.act(s, { type: 'endTurn' }, a.id, () => 0.4);
  E.act(s, { type: 'endTurn' }, 'p2', () => 0.4);
  ok('60473：同地点调查员被攻击时可打出', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'atk:play:' + a.id + ':0'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'atk:play:' + a.id + ':0' }, a.id, () => 0.4);
  const owner = s.players[0];
  const target = s.players[1];
  ok('60473：改由你承受攻击并反噬敌人', owner.damage === 2 && owner.horror === 1 && s.enemies[0].health === 2 && target.damage < 2, owner.damage + '/' + owner.horror + '/' + s.enemies[0].health + '/' + target.damage);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
