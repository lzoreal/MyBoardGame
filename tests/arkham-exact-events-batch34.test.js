/* P2 第三十四批：真相的呼唤 / 追踪 */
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
['07154', '08084'].forEach((id) => ok(id + ' 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false));

function setup() {
  const s = E.createInitial([], () => 0.4, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const a = s.players[0];
  a.location = 'study';
  a.resources = 10;
  return { s, a };
}
{
  const { s, a } = setup();
  a.hand.push('07154');
  E.act(s, { type: 'play', index: a.hand.indexOf('07154') }, a.id, () => 0.4);
  ok('真相的呼唤：列出未揭示地点', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'ct:foyer'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'ct:foyer' }, a.id, () => 0.4);
  ok('真相的呼唤：逐格移动并在揭示中断', a.location === 'hallway' && s.locations.hallway.revealed === true, 'loc=' + a.location);
}
{
  const { s, a } = setup();
  a.hand.push('08084');
  s.enemies = [{ id: 'e1', name: '食尸鬼', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: 'foyer', engaged: false }];
  s.locations.hallway.clues = 2;
  E.act(s, { type: 'play', index: a.hand.indexOf('08084') }, a.id, () => 0.4);
  ok('追踪：列出所在地点外敌人', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'tr:e1'));
  E.act(s, { type: 'choose', choice: 'tr:e1' }, a.id, () => 0.4);
  ok('追踪：提供移动或路径上发现线索', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'tr:move') && s.pendingChoice.options.some((o) => o.key === 'trc:hallway'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'tr:move' }, a.id, () => 0.4);
  ok('追踪：朝敌人移动2次', a.location === 'foyer', a.location);
}
{
  const { s, a } = setup();
  a.hand.push('08084');
  s.enemies = [{ id: 'e1', name: '食尸鬼', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: 'foyer', engaged: false }];
  s.locations.hallway.clues = 2;
  E.act(s, { type: 'play', index: a.hand.indexOf('08084') }, a.id, () => 0.4);
  E.act(s, { type: 'choose', choice: 'tr:e1' }, a.id, () => 0.4);
  E.act(s, { type: 'choose', choice: 'trc:hallway' }, a.id, () => 0.4);
  ok('追踪：在路径无人地点发现1线索', a.clues === 1 && s.locations.hallway.clues === 1, 'clue=' + a.clues + ' loc=' + s.locations.hallway.clues);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
