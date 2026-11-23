/* P2 第十七批：短休可治愈调查员或盟友支援 */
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
const id = '11096';
ok('第十七批 11096/02105 已精确化', ['11096', '02105'].every((x) => P.cards[x].officialScript && P.cards[x].officialScript.partial === false));

function setup() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const p = s.players[0];
  p.resources = 10;
  p.actions = 10;
  p.soakAssets = [{ id: '01020', name: '大砍刀', health: 2, sanity: 2 }];
  p.hand.push(id);
  return { s, p };
}
{
  const { s, p } = setup();
  p.horror = 2;
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('短休：可选调查员或盟友支援', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'p:' + p.id }, p.id, () => 0.2);
  ok('短休：选择治愈类型', s.pendingChoice && s.pendingChoice.options.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'horror' }, p.id, () => 0.2);
  ok('短休：调查员治愈 1 点恐惧', p.horror === 1, p.horror);
}
{
  const { s, p } = setup();
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  E.act(s, { type: 'choose', choice: 'a:' + p.id + ':0' }, p.id, () => 0.2);
  E.act(s, { type: 'choose', choice: 'damage' }, p.id, () => 0.2);
  ok('短休：盟友支援治愈 1 点伤害', p.soakAssets[0].health === 1, p.soakAssets[0].health);
}
{
  const { s, p } = setup();
  p.damage = 3;
  p.hand.push('02105');
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('紧急救援：可选调查员或盟友支援', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'p:' + p.id }, p.id, () => 0.2);
  ok('紧急救援：只能治愈伤害', s.pendingChoice && s.pendingChoice.options.length === 1, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'damage' }, p.id, () => 0.2);
  ok('紧急救援：调查员治愈 2 点伤害', p.damage === 1, p.damage);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
