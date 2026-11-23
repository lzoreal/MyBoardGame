/* P2 事件牌精确化第 4 批：05012 秘社“债务” */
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
  s.chaos = ['auto'];
  return s;
}

const paid = make();
paid.players[0].hand.push('05012');
paid.players[0].resources = 10;
const traumaBefore = Number(paid.players[0].traumaMental) || 0;
const r1 = E.act(paid, { type: 'play', index: paid.players[0].hand.indexOf('05012') }, paid.players[0].id, () => 0.2);
ok('打出秘社“债务”', r1.ok === true, r1.msg || '');
ok('打出后不再立刻承受精神创伤', (Number(paid.players[0].traumaMental) || 0) === traumaBefore, paid.players[0].traumaMental);
ok('卡牌从游戏中移除，不进弃牌堆', (paid.gameRemoved || []).indexOf('05012') >= 0 && (paid.players[0].discard || []).indexOf('05012') < 0);

const kept = make();
kept.players[0].hand.push('05012');
E.runHooks('gameEnded', kept, { result: 'win' });
ok('游戏结束时仍在手牌：承受 1 点精神创伤', (Number(kept.players[0].traumaMental) || 0) === 1, kept.players[0].traumaMental);

const partialCount = Object.values(P.cards).filter((c) => c.type === 'event' && c.officialScript && c.officialScript.partial).length;
ok('剩余 partial 事件为 0', partialCount === 0, partialCount);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
