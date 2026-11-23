/* P2 第三十五批：平行命运 */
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
ok('08066 已精确化', P.cards['08066'].officialScript && P.cards['08066'].officialScript.partial === false);
ok('08085 已精确化', P.cards['08085'].officialScript && P.cards['08085'].officialScript.partial === false);

function setup() {
  const s = E.createInitial([], () => 0.4, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const a = s.players[0];
  a.location = 'study';
  a.resources = 10;
  a.hand = ['08066'];
  a.deck = ['calm', 'revolver', 'notes', 'pistol', 'insight', 'dash', 'knife', 'firstAid', 'knife', 'vicious'];
  return { s, a };
}
{
  const { s, a } = setup();
  E.act(s, { type: 'play', index: 0 }, a.id, () => 0.4);
  ok('平行命运：选择调查员', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'pf:' + a.id));
  E.act(s, { type: 'choose', choice: 'pf:' + a.id }, a.id, () => 0.4);
  ok('平行命运：选择牌库来源', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'pfd:inv'));
  E.act(s, { type: 'choose', choice: 'pfd:inv' }, a.id, () => 0.4);
  ok('平行命运：展示6张并三种放回方式', s.pendingChoice && ['pfret:orig', 'pfret:shuffle', 'pfret:order'].every((k) => s.pendingChoice.options.some((o) => o.key === k)), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'pfret:orig' }, a.id, () => 0.4);
  ok('平行命运：原序放回并抽1', a.deck.slice(0, 6).join(',') === 'calm,revolver,notes,pistol,insight,dash' && a.hand.length === 1, a.deck.slice(0, 6).join(','));
}
{
  const { s, a } = setup();
  E.act(s, { type: 'play', index: 0 }, a.id, () => 0.4);
  E.act(s, { type: 'choose', choice: 'pf:' + a.id }, a.id, () => 0.4);
  E.act(s, { type: 'choose', choice: 'pfd:inv' }, a.id, () => 0.4);
  E.act(s, { type: 'choose', choice: 'pfret:order' }, a.id, () => 0.4);
  ok('平行命运：逐张重排第一步', s.pendingChoice && s.pendingChoice.options.length === 6);
  for (let pick = 0; pick < 6; pick++) {
    E.act(s, { type: 'choose', choice: 'pfo:0' }, a.id, () => 0.4);
  }
  ok('平行命运：重排后放回并抽1', a.deck.slice(0, 6).join(',') === 'calm,revolver,notes,pistol,insight,dash' && a.hand.length === 1, a.deck.slice(0, 6).join(','));
}
{
  const { s, a } = setup();
  a.hand.push('08085');
  s.enemies = [{ id: 'e2', name: '食尸鬼', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: 'foyer', engaged: false }];
  s.locations.hallway.clues = 2;
  s.locations.foyer.clues = 1;
  E.act(s, { type: 'play', index: a.hand.indexOf('08085') }, a.id, () => 0.4);
  ok('追踪(08085)：列出敌人', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'trc2:e2'));
  E.act(s, { type: 'choose', choice: 'trc2:e2' }, a.id, () => 0.4);
  ok('追踪(08085)：移动2次并各发现1线索', a.location === 'foyer' && a.clues === 2, 'loc=' + a.location + ' clue=' + a.clues);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;


