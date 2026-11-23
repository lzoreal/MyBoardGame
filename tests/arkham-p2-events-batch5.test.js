/* P2 事件牌精确化第 5 批：09066 连打带跑 */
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

function make() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['auto'];
  return s;
}

const ally = '10062';
ok('测试用卡是盟友支援', P.cards[ally] && P.cards[ally].type === 'asset' && String(P.cards[ally].traits || '').indexOf('盟友') >= 0);

const noAlly = make();
noAlly.players[0].hand = ['09066'];
noAlly.players[0].resources = 5;
const r0 = E.act(noAlly, { type: 'play', index: 0 }, noAlly.players[0].id, () => 0.2);
ok('手中没有盟友时不能打出', r0.ok === false, r0.msg || '');

const s = make();
const p = s.players[0];
p.hand = ['09066', ally];
p.resources = 5;
const r1 = E.act(s, { type: 'play', index: 0 }, p.id, () => 0.2);
ok('打出连打带跑', r1.ok === true, r1.msg || '');
ok('盟友免费放置入场', (p.assets || []).indexOf(ally) >= 0);
ok('只支付事件本身费用，不支付盟友费用', p.resources === 4, p.resources);
ok('记为临时支援', (s.tempAssetsRound || []).some((x) => x.id === ally));

E.act(s, { type: 'endTurn' }, p.id, () => 0.2);
ok('回合结束临时盟友返回手牌', (p.hand || []).indexOf(ally) >= 0 && (p.assets || []).indexOf(ally) < 0);

const partialCount = Object.values(P.cards).filter((c) => c.type === 'event' && c.officialScript && c.officialScript.partial).length;
ok('剩余 partial 事件为 0', partialCount === 0, partialCount);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
