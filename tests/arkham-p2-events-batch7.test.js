/* P2 事件牌精确化第 7 批：04200 学无止境 */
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
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['0'];
  return s;
}

const s = make();
const p = s.players[0];
p.hand = ['04200'];
p.resources = 5;
p.stats.will = 4;
s.lastTest = { stat: 'will', difficulty: 4, total: 2, success: false };
s.flags = s.flags || {};
s.flags.lastTestSuccess = false;
const before = s.lastTest;
const r = E.act(s, { type: 'play', index: 0 }, p.id, () => 0.2);
ok('检定失败后可以打出学无止境', r.ok === true, r.msg || '');
ok('重试后产生新的检定结果', s.lastTest && s.lastTest !== before);
ok('重试检定成功', s.lastTest && s.lastTest.success === true, s.lastTest && s.lastTest.success);

const blocked = make();
const bp = blocked.players[0];
bp.hand = ['04200'];
bp.resources = 5;
const rb = E.act(blocked, { type: 'play', index: 0 }, bp.id, () => 0.2);
ok('没有失败的检定不能打出', rb.ok === false, rb.msg || '');

const partialCount = Object.values(P.cards).filter((c) => c.type === 'event' && c.officialScript && c.officialScript.partial).length;
ok('剩余 partial 事件为 0', partialCount === 0, partialCount);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
