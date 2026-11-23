/* P2 事件牌精确化第 11 批：04234 献祭贡品 */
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
const mystic = '10084';

function make(hasMystic) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['0'];
  const p = s.players[0];
  p.hand = ['04234'];
  p.resources = 5;
  if (hasMystic) p.assets = [mystic];
  return s;
}

const s = make(true);
const p = s.players[0];
const handBefore = p.hand.length;
const r = E.act(s, { type: 'play', index: 0 }, p.id, () => 0.2);
ok('控制神秘支援时可以打出', r.ok === true, r.msg || '');
ok('弃掉神秘支援', (p.discard || []).indexOf(mystic) >= 0 && (p.assets || []).indexOf(mystic) < 0);
ok('出现抽牌与资源组合选择', s.pendingChoice && s.pendingChoice.data.step === 'sacrificeGain', s.pendingChoice && s.pendingChoice.id);

const resBefore = p.resources;
E.act(s, { type: 'choose', choice: 'gain:d2r1' }, p.id, () => 0.2);
ok('抽 2 张卡牌', p.hand.length === handBefore + 1, p.hand.length - handBefore);
ok('获得 1 资源', p.resources === resBefore + 1, p.resources);

const blocked = make(false);
const bp = blocked.players[0];
const rb = E.act(blocked, { type: 'play', index: 0 }, bp.id, () => 0.2);
ok('没有神秘支援不能打出', rb.ok === false, rb.msg || '');

const partialCount = Object.values(P.cards).filter((c) => c.type === 'event' && c.officialScript && c.officialScript.partial).length;
ok('剩余 partial 事件为 0', partialCount === 0, partialCount);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
