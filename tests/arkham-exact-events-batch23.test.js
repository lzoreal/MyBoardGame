/* P2 第二十三批：50008 记忆抹消 */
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
const id = '50008';
ok('第二十三批 50008 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false);

function setup(enemies) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const p = s.players[0];
  p.resources = 10;
  p.actions = 10;
  p.location = 'study';
  p.hand.push(id);
  s.enemies = enemies;
  return { s, p };
}
{
  const { s, p } = setup([]);
  ok('地点没有非精英敌人时不可打出', E.canPlayEvent(s, p, P.cards[id]) === false);
}
{
  const { s, p } = setup([
    { id: 'e1', name: '食尸鬼', health: 3, fight: 2, evade: 2, damage: 2, horror: 1, location: 'study' },
    { id: 'e2', name: '邪教徒', health: 3, fight: 1, evade: 1, damage: 1, horror: 2, location: 'study' },
    { id: 'e3', name: '精英守卫', health: 6, fight: 4, evade: 3, damage: 3, horror: 3, location: 'study', elite: true }
  ]);
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('只列出非精英敌人', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'we:e1' }, p.id, () => 0.2);
  ok('伤害值和恐惧值各 -1', s.enemies[0].damage === 1 && s.enemies[0].horror === 0, s.enemies[0].damage + '/' + s.enemies[0].horror);
  ok('印刷文本框视为空白', s.enemies[0].blankText === true, s.enemies[0].blankText);
  ok('另一个敌人不受影响', s.enemies[1].damage === 1 && s.enemies[1].blankText !== true, s.enemies[1].damage);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
