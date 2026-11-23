/* P2 第二十七批：08110 虚影易位 */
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
const id = '08110';
ok('第二十七批 08110 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false);

function setup(enemy) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const p = s.players[0];
  p.resources = 10;
  p.actions = 10;
  p.location = 'study';
  p.hand.push(id);
  s.locations.attic.revealed = true;
  s.enemies = enemy ? [enemy] : [];
  return { s, p };
}
{
  const { s, p } = setup({ id: 'e1', name: '精英守卫', health: 6, fight: 4, evade: 3, damage: 2, horror: 2, location: 'attic', elite: true });
  ok('只有精英时不可打出', E.canPlayEvent(s, p, P.cards[id]) === false);
}
{
  const { s, p } = setup({ id: 'e1', name: '食尸鬼', health: 3, fight: 2, evade: 2, damage: 1, horror: 1, location: 'attic', engaged: false });
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('列出已揭示地点的非精英敌人', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 1, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'sw:e1' }, p.id, () => 0.2);
  ok('调查员与敌人交换位置', p.location === 'attic' && s.enemies[0].location === 'study', p.location + '/' + s.enemies[0].location);
  ok('交换后敌人不交战', s.enemies[0].engaged === false, s.enemies[0].engaged);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
