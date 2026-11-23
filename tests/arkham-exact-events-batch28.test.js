/* P2 第二十八批：捷径 / 虚影易位(2地点) / 镜像形态 */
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
['02022', '08108', '60465'].forEach((id) => ok('第二十八批 ' + id + ' 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false));

function setup(investigators) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: investigators });
  s.chaos = ['+1'];
  s.players.forEach((p) => { p.resources = 10; p.actions = 10; });
  return s;
}
{
  const s = setup(['detective', 'scholar']);
  const p = s.players[0], q = s.players[1];
  p.location = 'study';
  q.location = 'study';
  p.hand.push('02022');
  E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  E.act(s, { type: 'choose', choice: 'sc:scholar' }, p.id, () => 0.2);
  E.act(s, { type: 'choose', choice: 'sl:hallway' }, p.id, () => 0.2);
  ok('捷径：移动同地点另一位调查员', q.location === 'hallway', q.location);
}
{
  const s = setup(['detective']);
  const p = s.players[0];
  p.location = 'study';
  p.hand.push('08108');
  s.enemies = [{ id: 'e1', name: '食尸鬼', health: 3, fight: 2, evade: 2, damage: 1, horror: 1, location: 'attic', engaged: false }];
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('虚影易位：两地点内敌人可选', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 1, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'sn:e1' }, p.id, () => 0.2);
  ok('虚影易位：交换位置并解除交战', p.location === 'attic' && s.enemies[0].location === 'study' && s.enemies[0].engaged === false, p.location + '/' + s.enemies[0].location);
}
{
  const s = setup(['detective']);
  const p = s.players[0];
  p.location = 'study';
  p.hand.push('60465', '10019');
  const r = E.act(s, { type: 'play', index: p.hand.indexOf('60465') }, p.id, () => 0.2);
  ok('镜像形态：列出手牌法术/守护支援', r.ok !== false && s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'mf:10019'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'mf:10019' }, p.id, () => 0.2);
  ok('镜像形态：免费放置入场', p.assetInstances.length === 1 && p.assetInstances[0].id === '10019', JSON.stringify(p.assetInstances));
  E.act(s, { type: 'endTurn' }, p.id, () => 0.2);
  ok('镜像形态：本轮结束洗回牌库', p.assetInstances.length === 0 && p.deck.indexOf('10019') >= 0, p.deck.join(','));
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
