/* P2 第二十一批：52003 逻辑推理（按线索数逐次治愈/弃恐怖） */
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
const id = '52003';
ok('第二十一批 52003 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false);

function setup(clues) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective', 'scholar'] });
  s.chaos = ['+1'];
  const p = s.players[0], q = s.players[1];
  p.resources = 10;
  p.actions = 10;
  p.clues = clues;
  p.location = 'study';
  q.location = 'study';
  p.hand.push(id);
  return { s, p, q };
}
{
  const { s, p } = setup(0);
  ok('没有线索时不可打出', E.canPlayEvent(s, p, P.cards[id]) === false);
}
{
  const { s, p, q } = setup(3);
  p.horror = 4;
  q.horror = 3;
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('按线索数弹出 3 次选择', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'hh:' + p.id }, p.id, () => 0.2);
  ok('第一次治愈自己 2 点恐惧', p.horror === 2, p.horror);
  E.act(s, { type: 'choose', choice: 'hh:' + q.id }, p.id, () => 0.2);
  ok('第二次治愈同地点调查员 2 点恐惧', q.horror === 1, q.horror);
  E.act(s, { type: 'choose', choice: 'hh:' + p.id }, p.id, () => 0.2);
  ok('第三次用完后结束', !s.pendingChoice, !!s.pendingChoice);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;




