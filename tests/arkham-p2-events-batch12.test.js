/* P2 事件牌精确化第 12 批：攻击反应窗口 09069 / 07020 / 03106 / 06234 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}

global.window = {};
['arkham.js', 'arkham-official-cards.js', 'arkham-official-card-effects.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const P = global.window.ArkhamCardsPack;

E.registerContent({ enemies: { atkenemy: { id: 'atkenemy', name: '测试攻击者', health: 5, fight: 2, evade: 2, damage: 2, horror: 1 } } });

function setup(hand, investigators) {
  const s = E.createInitial([], () => 0.4, { scenario: 'gathering', investigators: investigators || ['detective'] });
  s.chaos = ['0', '0', '0', '0', '0'];
  const a = s.players[0];
  a.location = 'study';
  a.resources = 8;
  a.hand = hand || [];
  a.actions = 0;
  a.stats = Object.assign({}, a.stats, { agi: 8, will: 8 });
  s.phase = 'investigation';
  s.enemies = [{
    id: 'e1', key: 'atkenemy', name: '测试攻击者', health: 5, maxHealth: 5,
    fight: 2, evade: 2, damage: 2, horror: 1, location: a.location,
    engaged: true, engagedWith: [a.id], exhausted: false, traits: ['怪物']
  }];
  return { s, a };
}

function startEnemy(s, a) {
  E.act(s, { type: 'endTurn' }, a.id, () => 0.4);
}

{
  const { s, a } = setup(['09069']);
  startEnemy(s, a);
  ok('09069：攻击前出现反应窗口', s.pendingChoice && s.pendingChoice.id === 'attack-enemyAttackBefore', s.pendingChoice && s.pendingChoice.id);
  E.act(s, { type: 'choose', choice: 'atk:play:' + a.id + ':0' }, a.id, () => 0.4);
  ok('09069：躲避成功取消攻击', a.damage === 0 && a.horror === 0, a.damage + '/' + a.horror);
}

{
  const { s, a } = setup(['07020']);
  const blessBefore = s.chaos.filter((x) => x === 'bless').length;
  startEnemy(s, a);
  ok('07020：同地点任何人被攻击可打出', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'atk:play:' + a.id + ':0'));
  E.act(s, { type: 'choose', choice: 'atk:play:' + a.id + ':0' }, a.id, () => 0.4);
  const blessAfter = s.chaos.filter((x) => x === 'bless').length;
  ok('07020：取消攻击并加入伤害+恐惧数量的祝福', a.damage === 0 && a.horror === 0 && blessAfter === blessBefore + 3, blessAfter);
}

{
  const { s, a } = setup([], ['detective', 'scholar']);
  const p2 = s.players[1];
  p2.location = 'study';
  p2.resources = 8;
  p2.hand = ['03106'];
  s.enemies[0].engagedWith = [a.id];
  a.turnDone = false;
  p2.turnDone = false;
  E.act(s, { type: 'endTurn' }, a.id, () => 0.4);
  E.act(s, { type: 'endTurn' }, p2.id, () => 0.4);
  ok('03106：另一位调查员被攻击时可打出', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'atk:play:' + p2.id + ':0'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'atk:play:' + p2.id + ':0' }, p2.id, () => 0.4);
  ok('03106：改由你承受攻击', p2.damage === 2 && a.damage === 0, p2.damage + '/' + a.damage);
  ok('03106：对敌人造成 1 点伤害', s.enemies[0].health === 4, s.enemies[0].health);
}

{
  const { s, a } = setup([], ['detective', 'scholar']);
  const p2 = s.players[1];
  a.location = 'study';
  p2.location = 'hallway';
  p2.resources = 8;
  p2.hand = ['06234'];
  s.enemies[0].location = 'study';
  s.enemies[0].engagedWith = [a.id];
  a.turnDone = false;
  p2.turnDone = false;
  E.act(s, { type: 'endTurn' }, a.id, () => 0.4);
  E.act(s, { type: 'endTurn' }, p2.id, () => 0.4);
  ok('06234：连接地点另一位调查员被攻击时可打出', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'atk:play:' + p2.id + ':0'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'atk:play:' + p2.id + ':0' }, p2.id, () => 0.4);
  ok('06234：移动到被攻击地点', p2.location === 'study');
  ok('06234：改由你承受攻击并反伤 1', p2.damage === 2 && a.damage === 0 && s.enemies[0].health === 4, p2.damage + '/' + s.enemies[0].health);
}

const partialCount = Object.values(P.cards).filter((c) => c.type === 'event' && c.officialScript && c.officialScript.partial).length;
ok('剩余 partial 事件为 0', partialCount === 0, partialCount);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
