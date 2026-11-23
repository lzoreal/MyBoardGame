/* P2 第十一批：谈判成功后的告密 */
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
ok('第十一批 10078 已精确化', P.cards['10078'].officialScript && P.cards['10078'].officialScript.partial === false);

const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
s.chaos = ['+1'];
const p = s.players[0];
p.resources = 10;
p.actions = 10;
s.locations[p.location].clues = 4;
p.hand.push('10078');
ok('告密：未谈判成功时不可打出', E.canPlayEvent(s, p, P.cards['10078']) === false);
s.flags.negotiated = true;
const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
ok('告密：谈判成功后打出并发现 2 线索', r.ok !== false && p.clues === 2 && s.locations[p.location].clues === 2, p.clues + '/' + s.locations[p.location].clues);
ok('告密：打出后清除谈判成功标记', s.flags.negotiated === false, s.flags.negotiated);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
