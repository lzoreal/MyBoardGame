/* P2 事件牌精确化第 6 批：09053 指导 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}

global.window = {};
require(path.join(root, 'js', 'games', 'arkham.js'));
require(path.join(root, 'js', 'games', 'arkham-official-cards.js'));
require(path.join(root, 'js', 'games', 'arkham-official-card-effects.js'));
const E = global.window.ArkhamEngine;
const P = global.window.ArkhamCardsPack;

function make() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective', 'scholar'] });
  s.chaos = ['auto'];
  return s;
}

const s = make();
const a = s.players[0], b = s.players[1];
a.hand = ['09053'];
a.resources = 5;
b.turnDone = false;
b.location = a.location;
const r = E.act(s, { type: 'play', index: 0 }, a.id, () => 0.2);
ok('打出指导', r.ok === true, r.msg || '');
ok('目标获得额外行动', (s.effects || []).some((e) => e.kind === 'extraAction' && String(e.invId) === String(b.id)));
ok('目标本轮全技能 +1', (s.effects || []).some((e) => e.kind === 'testBonus' && e.stat === 'all' && e.value === 1 && String(e.invId) === String(b.id)));

const blocked = make();
const ba = blocked.players[0], bb = blocked.players[1];
ba.hand = ['09053'];
ba.resources = 5;
bb.turnDone = true;
bb.location = ba.location;
const rb = E.act(blocked, { type: 'play', index: 0 }, ba.id, () => 0.2);
ok('本轮已行动的调查员不能被指导', rb.ok === false, rb.msg || '');

const partialCount = Object.values(P.cards).filter((c) => c.type === 'event' && c.officialScript && c.officialScript.partial).length;
ok('剩余 partial 事件为 0', partialCount === 0, partialCount);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
