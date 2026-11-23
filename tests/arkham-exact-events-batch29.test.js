/* P2 第二十九批：精神分析（全地点依次揭示3选1） */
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
ok('60278 已精确化', P.cards['60278'].officialScript && P.cards['60278'].officialScript.partial === false);
{
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective', 'scholar'] });
  s.chaos = ['+1'];
  const a = s.players[0], b = s.players[1];
  a.location = b.location = 'study';
  a.resources = b.resources = 10;
  a.hand.push('60278');
  a.deck = ['flashlight', 'calm', 'dash'];
  b.deck = ['medkit', 'firstAid', 'pistol'];
  E.act(s, { type: 'play', index: a.hand.indexOf('60278') }, a.id, () => 0.2);
  ok('精神分析：同地点两位调查员依次选择', s.pendingChoice && s.pendingChoice.options.length === 3 && s.pendingChoice.data.queue.length === 2, s.pendingChoice && s.pendingChoice.data.queue.length);
  E.act(s, { type: 'choose', choice: 'tp:0' }, a.id, () => 0.2);
  ok('精神分析：第一位取得1张，剩余混洗回牌库', a.hand.indexOf('flashlight') >= 0 && a.deck.length === 2 && s.pendingChoice && s.pendingChoice.data.queue.length === 1, a.hand.join(',') + ' / ' + a.deck.join(','));
  E.act(s, { type: 'choose', choice: 'tp:1' }, a.id, () => 0.2);
  ok('精神分析：第二位取得1张后结算完毕', b.hand.indexOf('firstAid') >= 0 && b.deck.length === 2 && s.pendingChoice === null, b.hand.join(',') + ' / ' + b.deck.join(','));
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
