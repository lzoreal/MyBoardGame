/* P2 事件牌精确化第 10 批：09116 修旧利废 */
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
const item = '01020';

function make() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['0'];
  const p = s.players[0];
  p.hand = ['09116'];
  p.discard = [item];
  p.resources = 5;
  return s;
}

const scrap = make();
const p1 = scrap.players[0];
const r1 = E.act(scrap, { type: 'play', index: 0 }, p1.id, () => 0.2);
ok('弃牌堆有道具即可打出', r1.ok === true, r1.msg || '');
ok('出现处理选择', scrap.pendingChoice && scrap.pendingChoice.data.step === 'recycleMode', scrap.pendingChoice && scrap.pendingChoice.id);
const resBefore = p1.resources;
E.act(scrap, { type: 'choose', choice: 'scrap:' + item }, p1.id, () => 0.2);
ok('从弃牌堆移除', p1.discard.indexOf(item) < 0);
ok('进入游戏外区域', (scrap.gameRemoved || []).indexOf(item) >= 0);
ok('获得等于印刷费用的资源', p1.resources === resBefore + 3, p1.resources);

const play = make();
const p2 = play.players[0];
E.act(play, { type: 'play', index: 0 }, p2.id, () => 0.2);
E.act(play, { type: 'choose', choice: 'play:' + item }, p2.id, () => 0.2);
ok('选择支付费用打出后进入场上', (p2.assets || []).indexOf(item) >= 0);
ok('打出该支援支付 3 资源', p2.resources === 2, p2.resources);

const blocked = make();
const p3 = blocked.players[0];
p3.discard = [];
p3.resources = 5;
const rb = E.act(blocked, { type: 'play', index: 0 }, p3.id, () => 0.2);
ok('弃牌堆没有道具不能打出', rb.ok === false, rb.msg || '');

const partialCount = Object.values(P.cards).filter((c) => c.type === 'event' && c.officialScript && c.officialScript.partial).length;
ok('剩余 partial 事件为 0', partialCount === 0, partialCount);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
