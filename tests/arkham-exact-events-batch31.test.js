/* P4 第三十一批：攻击失败反应窗口 · 哎呀！ */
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
ok('51009 反应脚本已精确化', P.cards['51009'].officialScript && P.cards['51009'].officialScript.partial === false);
ok('51009 不能按普通事件直接打出', E.canPlayEvent({ flags: {}, locations: {} }, { hand: ['51009'] }, P.cards['51009'], 'hand') === false);
{
  const s = E.createInitial([], () => 0.4, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['-4'];
  const a = s.players[0];
  a.location = 'study';
  a.resources = 2;
  a.actions = 3;
  a.hand.push('51009');
  s.enemies = [{ id: 'e1', name: '食尸鬼', health: 5, fight: 3, evade: 2, damage: 1, horror: 1, location: 'study', engaged: false, retaliate: true, engagedWith: [] }];
  E.act(s, { type: 'fight', enemy: 'e1' }, a.id, () => 0.4);
  ok('攻击失败≤3时开出反应窗口', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'r51009:play'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'r51009:play' }, a.id, () => 0.4);
  ok('打出后选择所在地点任一敌人', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'wct:e1'));
  E.act(s, { type: 'choose', choice: 'wct:e1' }, a.id, () => 0.4);
  ok('造成本次攻击伤害并支付2资源', s.enemies[0].health === 4 && a.resources === 0 && a.discard.indexOf('51009') >= 0, 'hp=' + s.enemies[0].health + ' res=' + a.resources);
  ok('反应结算后继续执行原攻击的反击', a.damage === 1 && a.horror === 1, 'damage=' + a.damage + ' horror=' + a.horror);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
