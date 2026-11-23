/* P2 事件牌精确化第 13 批：催眠术 60423/02153、血债血偿 08079 */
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

function setup(card, chaos) {
  const s = E.createInitial([], () => 0.4, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = chaos || ['skull'];
  const a = s.players[0];
  a.location = 'study';
  a.resources = 8;
  a.hand = [card];
  a.deck = Array.from({ length: 20 }, () => '01000');
  a.actions = 0;
  s.phase = 'investigation';
  s.enemies = [{
    id: 'e1', key: 'atkenemy', name: '测试攻击者', health: 5, maxHealth: 5,
    fight: 2, evade: 2, damage: 2, horror: 1, location: a.location,
    engaged: true, engagedWith: [a.id], exhausted: false, traits: ['怪物']
  }];
  return { s, a };
}

function endTurn(s, a) {
  E.act(s, { type: 'endTurn' }, a.id, () => 0.4);
}

{
  const { s, a } = setup('60423');
  endTurn(s, a);
  ok('60423：攻击前出现反应窗口', s.pendingChoice && s.pendingChoice.id === 'attack-enemyAttackBefore');
  E.act(s, { type: 'choose', choice: 'atk:play:' + a.id + ':0' }, a.id, () => 0.4);
  ok('60423：取消攻击', a.damage === 0 && a.horror === 0, a.damage + '/' + a.horror);
  ok('60423：符号标记按伤害/恐惧较大者反伤', s.enemies[0].health === 3, s.enemies[0].health);
}

{
  const { s, a } = setup('60423', ['0']);
  endTurn(s, a);
  E.act(s, { type: 'choose', choice: 'atk:play:' + a.id + ':0' }, a.id, () => 0.4);
  ok('60423：非符号标记不反伤', a.damage === 0 && s.enemies[0].health === 5, a.damage + '/' + s.enemies[0].health);
}

{
  const { s, a } = setup('02153');
  endTurn(s, a);
  E.act(s, { type: 'choose', choice: 'atk:play:' + a.id + ':0' }, a.id, () => 0.4);
  ok('02153：取消攻击并按敌人伤害值反伤', a.damage === 0 && s.enemies[0].health === 3, a.damage + '/' + s.enemies[0].health);
}

{
  const { s, a } = setup('08079');
  const handBefore = a.hand.length;
  endTurn(s, a);
  ok('08079：攻击结算后出现反应窗口', s.pendingChoice && s.pendingChoice.id === 'attack-enemyAttackAfter', s.pendingChoice && s.pendingChoice.id);
  E.act(s, { type: 'choose', choice: 'atk:play:' + a.id + ':0' }, a.id, () => 0.4);
  const handAfter = a.hand.length;
  ok('08079：按实际承受伤害与恐惧抽牌', a.damage === 2 && handAfter === handBefore + 3, a.damage + '/' + handAfter);
}

const partialCount = Object.values(P.cards).filter((c) => c.type === 'event' && c.officialScript && c.officialScript.partial).length;
ok('剩余 partial 事件为 0', partialCount === 0, partialCount);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
