/* P2 第二十二批：60129 炸药爆破 */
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
const id = '60129';
ok('第二十二批 60129 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false);

function setup() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective', 'scholar'] });
  s.chaos = ['+1'];
  const p = s.players[0], q = s.players[1];
  p.resources = 10;
  p.actions = 10;
  p.location = 'study';
  q.location = 'hallway';
  p.hand.push(id);
  s.enemies = [{ id: 'e1', name: '食尸鬼', health: 4, fight: 3, evade: 2, damage: 1, horror: 1, location: 'study' }];
  return { s, p, q };
}
{
  const { s, p, q } = setup();
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('弹出本地点与连接地点', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'bl:study' }, p.id, () => 0.2);
  ok('对同地点敌人造成 3 点伤害', s.enemies[0].health === 1, s.enemies[0].health);
}
{
  const { s, p, q } = setup();
  E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  E.act(s, { type: 'choose', choice: 'bl:hallway' }, p.id, () => 0.2);
  ok('对连接地点调查员造成 3 点伤害', q.damage === 3, q.damage);
  ok('未选地点调查员不受伤', p.damage === 0, p.damage);
}
{
  const { s, p } = setup();
  p.deck = ['k1', 'k2', 'k3', 'k4', 'k5', 'k6'];
  p.clues = 0;
  p.hand.push('12043');
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('狂野知识：揭示 5 张并可选 3 张', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 5, JSON.stringify(s.pendingChoice && s.pendingChoice.options.length));
  E.act(s, { type: 'choose', choice: 'wkTake:0' }, p.id, () => 0.2);
  E.act(s, { type: 'choose', choice: 'wkTake:0' }, p.id, () => 0.2);
  E.act(s, { type: 'choose', choice: 'wkTake:0' }, p.id, () => 0.2);
  ok('狂野知识：抽 3 张后剩余 2 张待放置', s.pendingChoice && s.pendingChoice.data.step === 'wildKnowledgePlace' && s.pendingChoice.data.cards.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.data));
  E.act(s, { type: 'choose', choice: 'wkTop:0' }, p.id, () => 0.2);
  E.act(s, { type: 'choose', choice: 'wkBottom:0' }, p.id, () => 0.2);
  ok('狂野知识：其余卡分置牌库顶与牌库底', p.deck.length === 3 && p.hand.length >= 3, p.deck.length + '/' + p.hand.length);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;

