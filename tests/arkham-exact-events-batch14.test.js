/* P2 第十四批：逻辑推理 */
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
const id = '03191';
ok('第十四批 03191 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false);

function setup(clues) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const p = s.players[0];
  p.resources = 10;
  p.actions = 10;
  p.clues = clues;
  p.hand.push(id);
  return { s, p };
}
{
  const { s, p } = setup(0);
  ok('逻辑推理：没有线索时不可打出', E.canPlayEvent(s, p, P.cards[id]) === false);
}
{
  const { s, p } = setup(1);
  p.horror = 2;
  const r = E.act(s, { type: 'play', index: p.hand.length - 1, target: p.id }, p.id, () => 0.2);
  ok('逻辑推理：弹出治愈或弃恐怖选项', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'heal' }, p.id, () => 0.2);
  ok('逻辑推理：治愈 2 点恐惧', p.horror === 0, p.horror);
}
{
  const { s, p } = setup(1);
  p.threats.push({ name: '黑暗束缚', type: 'treachery', subtype: '恐怖' });
  const r = E.act(s, { type: 'play', index: p.hand.length - 1, target: p.id }, p.id, () => 0.2);
  E.act(s, { type: 'choose', choice: 'terror' }, p.id, () => 0.2);
  ok('逻辑推理：弃掉威胁区一张恐怖卡牌', p.threats.length === 0, p.threats.length);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
