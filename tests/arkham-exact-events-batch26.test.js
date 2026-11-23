/* P2 第二十六批：60466 精神魅惑 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-card-effects.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const P = global.window.ArkhamCardsPack;
const id = '60466';
ok('第二十六批 60466 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false);

function setup(enemy) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const p = s.players[0];
  p.resources = 3;
  p.actions = 10;
  p.location = 'study';
  p.hand.push(id);
  s.enemies = enemy ? [enemy] : [];
  return { s, p };
}
{
  const { s, p } = setup({ id: 'e1', name: '精英守卫', health: 6, fight: 4, evade: 3, damage: 2, horror: 2, location: 'hallway', elite: true });
  ok('只有精英时不可打出', E.canPlayEvent(s, p, P.cards[id]) === false);
}
{
  const { s, p } = setup({ id: 'e1', name: '邪教徒', health: 4, fight: 2, evade: 2, damage: 1, horror: 2, location: 'hallway', engaged: false });
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('列出可拉取的非精英敌人', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 1, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'lr:e1' }, p.id, () => 0.2);
  ok('拉到本地点并交战', s.enemies[0].location === 'study' && s.enemies[0].engaged === true, s.enemies[0].location + '/' + s.enemies[0].engaged);
  ok('获得伤害+恐惧数量的资源', p.resources === 6, p.resources);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
