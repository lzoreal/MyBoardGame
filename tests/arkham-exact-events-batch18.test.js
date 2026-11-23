/* P2 第十八批：指导（选择本轮尚未行动的同地点调查员） */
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
ok('第十八批 03265 已精确化', P.cards['03265'].officialScript && P.cards['03265'].officialScript.partial === false);

function setup() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective', 'scholar', 'medium'] });
  s.chaos = ['+1'];
  const p = s.players[0];
  p.resources = 10;
  p.actions = 10;
  p.hand.push('03265');
  return { s, p };
}
{
  const { s, p } = setup();
  s.players[1].turnDone = true;
  s.players[2].turnDone = true;
  const card = P.cards['03265'];
  ok('指导：同地点没有未行动调查员时不能打出', E.canPlayEvent(s, p, card, 'hand') === false);
}
{
  const { s, p } = setup();
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('指导：弹出未行动调查员选项', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'tg:' + s.players[1].id }, p.id, () => 0.2);
  const bonus = (s.effects || []).filter((e) => e.kind === 'extraAction' && String(e.invId) === String(s.players[1].id));
  ok('指导：被选调查员获得本轮额外行动', bonus.length === 1 && bonus[0].scope === 'round', JSON.stringify(bonus));
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
