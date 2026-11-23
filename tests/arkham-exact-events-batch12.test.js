/* P2 第十二批：选择一项技能基础值设为 5 */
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
ok('第十二批 05281 已精确化', P.cards['05281'].officialScript && P.cards['05281'].officialScript.partial === false);

const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
s.chaos = ['+1'];
const p = s.players[0];
p.resources = 10;
p.actions = 10;
p.hand.push('05281');
const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
ok('选择一项技能：弹出 4 个选项', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 4, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
E.act(s, { type: 'choose', choice: 'int' }, p.id, () => 0.2);
const fx = (s.effects || []).filter((e) => e.kind === 'statSet');
ok('选择一项技能：只把智力基础值设为 5', fx.length === 1 && fx[0].stat === 'int' && fx[0].value === 5, JSON.stringify(fx));
E.helpers.runTest(s, 'int', 1, () => 0.2, { inv: p });
ok('选择一项技能：下一次智力检定的基础值为 5', s.lastTest.stat === 'int' && s.lastTest.base === 5, s.lastTest.base);
E.helpers.runTest(s, 'combat', 1, () => 0.2, { inv: p });
ok('选择一项技能：战斗检定基础值仍为 4', s.lastTest.stat === 'combat' && s.lastTest.base === 4, s.lastTest.base);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
