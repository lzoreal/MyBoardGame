/* P2 第二十四批：60114 “到这儿来！” */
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
const id = '60114';
ok('第二十四批 60114 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false);

function setup(enemy) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+2'];
  const p = s.players[0];
  p.resources = 10;
  p.actions = 10;
  p.location = 'study';
  p.hand.push(id);
  s.enemies = enemy ? [enemy] : [];
  return { s, p };
}
{
  const { s, p } = setup({ id: 'e1', name: '精英守卫', health: 6, fight: 4, evade: 3, damage: 2, horror: 2, location: 'hallway', elite: true });
  ok('附近只有精英时不可打出', E.canPlayEvent(s, p, P.cards[id]) === false);
}
{
  const { s, p } = setup({ id: 'e1', name: '邪教徒', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: 'hallway', engaged: false });
  s.playTarget = 'e1';
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('敌人被移动到本地点并交战', r.ok !== false && s.enemies[0].location === 'study' && s.enemies[0].engaged === true, s.enemies[0].location + '/' + s.enemies[0].engaged);
  ok('随后进行攻击并造成伤害', s.lastTest && s.lastTest.stat === 'combat' && s.lastTest.success && s.enemies[0].health === 3, s.enemies[0].health);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
