/* P2 第三批：已具备完整效果处理器的 7 张事件 */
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
const EXACT = ['01010', '01023', '03314', '05324', '60173', '60512', '60515'];
ok('第三批 7 张卡已精确化', EXACT.every((id) => P.cards[id].officialScript && P.cards[id].officialScript.partial === false), EXACT.join(','));

function play(id) {
  const def = Object.assign({}, P.cards[id], { cost: 0 });
  E.registerContent({ cards: { [id]: def } });
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  s.players[0].resources = 10;
  s.players[0].actions = 10;
  s.players[0].hand.push(id);
  const r = E.act(s, { type: 'play', index: s.players[0].hand.length - 1 }, s.players[0].id, () => 0.2);
  return { s, r, p: s.players[0] };
}
function effect(s, kind) {
  return (s.effects || []).filter((e) => e.kind === kind).slice(-1)[0];
}

{
  const a = play('01010');
  const e = effect(a.s, 'noEnemyAttack');
  ok('在逃中：本轮非精英不攻击', a.r.ok !== false && !!e && e.scope === 'round' && e.nonEliteOnly === true, JSON.stringify(e));
}
{
  const a = play('01023');
  const e = effect(a.s, 'noEnemyAttack');
  ok('闪躲：本阶段取消一次攻击', a.r.ok !== false && !!e && e.scope === 'phase' && e.once === true && e.nonEliteOnly === false, JSON.stringify(e));
}
{
  const a = play('03314');
  const e = effect(a.s, 'noEnemyAttack');
  ok('内讧：本阶段取消所有非精英攻击', a.r.ok !== false && !!e && e.scope === 'phase' && e.nonEliteOnly === true, JSON.stringify(e));
}
{
  const a = play('05324');
  const e = effect(a.s, 'tokenTreatElder');
  ok('美满结局：下一次检定把标记视作古神印记', a.r.ok !== false && !!e && e.scope === 'nextTest' && e.consume === 'test', JSON.stringify(e));
}
{
  const a = play('60173');
  const e = effect(a.s, 'testBonus');
  ok('执勤：本回合智力检定 +3', a.r.ok !== false && !!e && e.value === 3 && e.stat === 'int' && e.scope === 'turn', JSON.stringify(e));
}
{
  const a = play('60512');
  const e = effect(a.s, 'skipToken');
  ok('生存意志：下一次检定不揭示标记', a.r.ok !== false && !!e && e.scope === 'nextTest' && e.consume === 'test', JSON.stringify(e));
}
{
  const a = play('60515');
  const e = effect(a.s, 'testBonus');
  ok('咬紧牙关：本轮全部技能 +1', a.r.ok !== false && !!e && e.value === 1 && e.stat === 'all' && e.scope === 'round', JSON.stringify(e));
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
