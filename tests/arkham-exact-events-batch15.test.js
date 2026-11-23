/* P2 第十五批：繁星密语把弃牌堆中的卡牌按图标投入 */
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
const id = '08034';
ok('第十五批 08034 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false);

const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
s.chaos = ['+1'];
const p = s.players[0];
p.resources = 10;
p.actions = 10;
p.deck = ['01021', '01020'];
p.hand.push(id);
const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
ok('繁星密语：弃掉真正的牌库顶', r.ok !== false && p.discard.indexOf('01020') >= 0 && p.deck.indexOf('01020') < 0, p.discard.join(','));
const fx = (s.effects || []).filter((e) => e.kind === 'testBonus');
ok('繁星密语：按卡牌图标只加战斗 1', fx.length === 1 && fx[0].stat === 'combat' && fx[0].value === 1, JSON.stringify(fx));
E.helpers.runTest(s, 'combat', 1, () => 0.2, { inv: p });
ok('繁星密语：战斗检定 +1', s.lastTest.bonus === 1, s.lastTest.bonus);
E.helpers.runTest(s, 'will', 1, () => 0.2, { inv: p });
ok('繁星密语：意志检定不受影响', s.lastTest.bonus === 0, s.lastTest.bonus);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
