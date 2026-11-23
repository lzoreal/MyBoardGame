/* 伤害/恐惧取消窗口：05315 / 11054 / 11063 */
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

for (const id of ['05315', '11054', '11063']) {
  ok(id + ' 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false);
}

function setup(ids, two) {
  const s = E.createInitial([], () => 0.4, { scenario: 'gathering', investigators: two ? ['detective', 'seeker'] : ['detective'] });
  s.chaos = ['+1'];
  const a = s.players[0];
  a.location = 'study';
  a.resources = 2;
  a.hand = ids || [];
  if (s.players[1]) {
    s.players[1].id = 'p2';
    s.players[1].name = '二號調查員';
    s.players[1].location = 'study';
    s.players[1].resources = 3;
    s.players[1].hand = [];
  }
  s.phase = 'investigation';
  return { s, a, b: s.players[1] };
}

{
  const { s, a } = setup(['05315']);
  E.helpers.takeDamage(s, a, 2);
  ok('05315：受伤后出现取消窗口', s.pendingChoice && s.pendingChoice.kind === 'damageWindow' && s.pendingChoice.id === 'damage-' + a.id, s.pendingChoice && s.pendingChoice.id);
  E.act(s, { type: 'choose', choice: 'dmg:play:' + a.id + ':0' }, a.id, () => 0.4);
  ok('05315：取消2点伤害并获得2资源', a.damage === 0 && a.resources === 4, a.damage + '/' + a.resources);
  ok('05315：卡牌进入弃牌堆', a.discard.indexOf('05315') >= 0 && a.hand.length === 0, a.discard.join(','));
}
{
  const { s, a } = setup(['05315']);
  a.damage = 1;
  E.helpers.takeHorror(s, a, 2);
  E.act(s, { type: 'choose', choice: 'dmg:play:' + a.id + ':0' }, a.id, () => 0.4);
  ok('05315：先取消1点伤害再取消1点恐惧，共2点', a.damage === 0 && a.horror === 1 && a.resources === 4, a.damage + '/' + a.horror + '/' + a.resources);
}
{
  const { s, a } = setup(['05315']);
  E.helpers.takeDamage(s, a, 2);
  E.act(s, { type: 'choose', choice: 'dmg:skip' }, a.id, () => 0.4);
  ok('05315：跳过后正常承受2点', a.damage === 2 && a.resources === 2, a.damage + '/' + a.resources);
}
{
  const { s, a, b } = setup(['11054'], true);
  E.helpers.takeDamage(s, b, 3);
  ok('11054：同地点调查员受伤出现窗口', s.pendingChoice && s.pendingChoice.kind === 'damageWindow', s.pendingChoice && s.pendingChoice.id);
  E.act(s, { type: 'choose', choice: 'dmg:play:' + a.id + ':0' }, a.id, () => 0.4);
  ok('11054：目标花3资源取消3伤害', b.damage === 0 && b.resources === 0 && a.resources === 2, b.damage + '/' + b.resources);
}
{
  const { s, a, b } = setup(['11063'], true);
  E.helpers.takeHorror(s, b, 3);
  E.act(s, { type: 'choose', choice: 'dmg:play:' + a.id + ':0' }, a.id, () => 0.4);
  ok('11063：目标给3资源并取消3恐惧', b.horror === 0 && b.resources === 0 && a.resources === 5, b.horror + '/' + b.resources + '/' + a.resources);
}
{
  const { s, a } = setup(['05315']);
  a.damage = a.maxHealth - 1;
  E.helpers.takeDamage(s, a, 2);
  ok('05315：致命伤害先挂起，不立即倒下', a.defeated !== true && s.pendingChoice && s.pendingChoice.kind === 'damageWindow', a.damage + '/' + a.defeated);
  E.act(s, { type: 'choose', choice: 'dmg:play:' + a.id + ':0' }, a.id, () => 0.4);
  ok('05315：取消2点后避免倒下', a.defeated !== true && a.damage === a.maxHealth - 1, a.damage + '/' + a.defeated);
}
{
  const { s, a } = setup(['05315']);
  a.damage = a.maxHealth - 1;
  E.helpers.takeDamage(s, a, 2);
  E.act(s, { type: 'choose', choice: 'dmg:skip' }, a.id, () => 0.4);
  ok('05315：跳过后致命伤害正常倒下', a.defeated === true, a.damage + '/' + a.defeated);
}

console.log('\n通过 ' + pass + ' / 失败 ' + fail);
process.exit(fail ? 1 : 0);
