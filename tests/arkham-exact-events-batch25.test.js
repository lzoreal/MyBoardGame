/* P2 第二十五批：12052 变戏法 */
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
const id = '12052';
ok('第二十五批 12052 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false);

function setup(withItem) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const p = s.players[0];
  p.resources = 10;
  p.actions = 10;
  p.location = 'study';
  p.hand.push(id);
  if (withItem) p.hand.push('01030');
  return { s, p };
}
{
  const { s, p } = setup(false);
  ok('手牌没有道具支援时不可打出', E.canPlayEvent(s, p, P.cards[id]) === false);
}
{
  const { s, p } = setup(true);
  const r = E.act(s, { type: 'play', index: p.hand.indexOf(id) }, p.id, () => 0.2);
  ok('列出手牌道具供选择', r.ok !== false && s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'ti:01030'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'ti:01030' }, p.id, () => 0.2);
  ok('道具减 2 费入场', p.assetInstances.length === 1 && p.assetInstances[0].id === '01030', JSON.stringify(p.assetInstances));
  E.act(s, { type: 'endTurn' }, p.id, () => 0.2);
  ok('回合结束时返回手牌', p.assetInstances.length === 0 && p.hand.indexOf('01030') >= 0, p.hand.join(','));
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
