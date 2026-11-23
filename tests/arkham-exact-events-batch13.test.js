/* P2 第十三批：精神分析揭示三张后由玩家选一张 */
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
const id = '60264';
ok('第十三批 60264 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false);

function setup() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const p = s.players[0];
  p.resources = 10;
  p.actions = 10;
  p.deck = ['01020', '01021', '01022', '01023'];
  p.hand.push(id);
  return { s, p };
}
{
  const { s, p } = setup();
  let r = E.act(s, { type: 'play', index: p.hand.length - 1, target: p.id }, p.id, () => 0.2);
  ok('精神分析：先选择抽取或治愈', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'draw' }, p.id, () => 0.2);
  ok('精神分析：展示牌库顶 3 张供选择', s.pendingChoice && s.pendingChoice.options.length === 3, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'td:1' }, p.id, () => 0.2);
  ok('精神分析：抽取所选卡牌', p.hand.filter((x) => x === '01022').length === 1 && p.deck.length === 3, p.hand.join(','));
}
{
  const { s, p } = setup();
  p.horror = 2;
  let r = E.act(s, { type: 'play', index: p.hand.length - 1, target: p.id }, p.id, () => 0.2);
  E.act(s, { type: 'choose', choice: 'heal' }, p.id, () => 0.2);
  ok('精神分析：改为治愈 2 点恐惧', p.horror === 0 && !s.pendingChoice, p.horror);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
