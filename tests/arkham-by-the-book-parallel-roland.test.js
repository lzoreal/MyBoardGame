/* By the Book（90032）× 平行罗兰（90024–90031）接入测试 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
[
  'arkham.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js',
  'arkham-official-aon.js', 'arkham-official-read-or-die.js',
  'arkham-official-parallel-roland.js', 'arkham-official-by-the-book.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_90032;

const s = E.createInitial([], () => 0.1, { scenario: 'oa_90032', investigators: ['rolandP', 'scholar'] });
const r = s.players[0];

ok('照章办事强制平行罗兰参战', SC.requiredInvestigators && SC.requiredInvestigators[0] === 'rolandP');
ok('平行罗兰使用 rolandP 能力并拿到开局线索', r.id === 'rolandP' && r.ability === 'rolandP' && r.clues === 1);
ok('格雷先生只与平行罗兰交战', (() => {
  const g = s.enemies.find((e) => e.key === 'btbGrey');
  return g && g.engagedWith.length === 1 && g.engagedWith[0] === 'rolandP';
})());
ok('开局自动放置进阶 .38', (r.assetInstances || []).some((a) => String(a.id) === '90030'));
ok('开局自动放置进阶掩盖罪证', (r.threats || []).some((t) => t.coverUp && t.cardId === '90031'));
ok('开局弹出五选三指令组合', s.pendingChoice && s.pendingChoice.id === 'rolandDirectives'
  && s.pendingChoice.options.length === 10);

const res = E.act(s, { type: 'choose', choice: '90025,90026,90027' }, 'rolandP');
ok('选择三张指令后永久入场', res.ok && !s.pendingChoice
  && ['90025', '90026', '90027'].every((id) =>
    (r.assetInstances || []).some((a) => String(a.id) === id && a.permanent)));

console.log('\nBy the Book × 平行罗兰：' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
