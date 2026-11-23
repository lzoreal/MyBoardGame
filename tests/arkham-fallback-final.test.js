/* fallback 收尾：全卡脚本覆盖与具体 ops 校验 */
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
const E = window.ArkhamEngine;
const P = window.ArkhamCardsPack;

function fresh(ids) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ids || ['detective'] });
  s.players.forEach((p) => { p.resources = 20; p.actions = 3; });
  return s;
}
function put(s, id, target) {
  const inv = s.players[0];
  inv.hand.push(id);
  return E.act(s, { type: 'play', index: inv.hand.indexOf(id), target }, inv.id, () => 0.2);
}

ok('收尾：fallback 清零', P.cardEffectAudit.fallback === 0, P.cardEffectAudit.compiled + '/' + P.cardEffectAudit.fallback);
ok('收尾：520 张全部编译', P.cardEffectAudit.compiled === 520, P.cardEffectAudit.compiled);
const noScript = Object.keys(P.cards).filter((id) => {
  const c = P.cards[id];
  return c && c.type === 'event' && (!c.officialScript
    || !((c.officialScript.ops && c.officialScript.ops.length) || c.officialScript.action || c.officialScript.test));
});
ok('收尾：所有事件卡都有可执行 ops', noScript.length === 0, noScript.slice(0, 6).join(','));
const withResolveText = Object.keys(P.cards).filter((id) => {
  const c = P.cards[id];
  return c && c.type === 'event' && c.officialScript && c.officialScript.ops
    && c.officialScript.ops.some((x) => x.k === 'resolveText');
});
ok('收尾：没有任何事件卡再走 resolveText', withResolveText.length === 0, withResolveText.slice(0, 6).join(','));

const kill = fresh();
const killInv = kill.players[0];
put(kill, '02266');
ok('02266 杀手锏：通用文本结算额外 3 行动', killInv.actions === 6, killInv.actions);

const move = fresh();
const moveInv = move.players[0];
const other = Object.keys(move.locations).filter((id) => id !== moveInv.location && move.locations[id].revealed)[0];
const before = moveInv.location;
put(move, '08036');
ok('08036 加入马队：通用文本结算移动到已揭示地点', moveInv.location !== before || !other, moveInv.location + '/' + before);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
