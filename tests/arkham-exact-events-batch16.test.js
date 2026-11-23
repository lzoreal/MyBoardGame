/* P2 第十六批：好天气团队仅限一张 */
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
const id = '11091';
ok('第十六批 11091 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false);

function setup() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const p = s.players[0];
  p.resources = 10;
  p.actions = 10;
  p.hand.push(id);
  p.hand.push(id);
  return { s, p };
}
{
  const { s, p } = setup();
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('好天气：弹出四项技能选择', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 4, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'int' }, p.id, () => 0.2);
  const fx = (s.effects || []).filter((e) => e.source === '好天气');
  ok('好天气：所选技能 +2', fx.length === 1 && fx[0].stat === 'int' && fx[0].value === 2, JSON.stringify(fx));
  ok('好天气：放置入场', (s.eventAssets || []).some((x) => x.cardId === '11091'), JSON.stringify(s.eventAssets));
  ok('好天气：团队已在场一张时不可再打出', E.canPlayEvent(s, p, P.cards[id]) === false);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
