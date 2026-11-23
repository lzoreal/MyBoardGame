/* 检定揭示前窗口：09105 直击弱点 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-core.js', 'arkham-official-cards.js', 'arkham-official-card-effects.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const P = global.window.ArkhamCardsPack;

ok('09105 已精确化', P.cards['09105'].officialScript && P.cards['09105'].officialScript.partial === false);

function setup(opts) {
  const s = E.createInitial([], () => 0.4, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const a = s.players[0];
  a.location = 'study';
  a.resources = 8;
  a.actions = 1;
  a.hand = ['09105'];
  s.phase = 'investigation';
  s.enemies = [{
    id: 'e1', key: 'zero', name: opts.name, health: opts.health, maxHealth: opts.health,
    fight: 0, evade: 0, damage: 1, horror: 1, location: a.location,
    engaged: true, engagedWith: [a.id], exhausted: false, elite: !!opts.elite
  }];
  E.registerContent({ enemies: { zero: { id: 'zero', name: opts.name, health: opts.health, fight: 0, evade: 0, damage: 1, horror: 1 } } });
  return { s, a };
}

{
  const { s, a } = setup({ name: '零难度杂兵', health: 3 });
  E.act(s, { type: 'fight', enemy: 'e1' }, a.id, () => 0.4);
  ok('09105：难度0攻击前出现揭示前窗口', s.pendingChoice && s.pendingChoice.kind === 'preTestWindow', s.pendingChoice && s.pendingChoice.id);
  ok('09105：窗口出现时行动点尚未消耗', a.actions === 1, a.actions);
  E.act(s, { type: 'choose', choice: 'pre:play:09105' }, a.id, () => 0.4);
  ok('09105：非精英敌人被直接弃掉', s.enemies.filter((e) => e.id === 'e1').length === 0 && a.actions === 0, s.enemies.length + '/' + a.actions);
  ok('09105：卡牌进入弃牌堆', a.discard.indexOf('09105') >= 0 && a.hand.length === 0, a.discard.join(','));
}
{
  const { s, a } = setup({ name: '零难度精英', health: 5, elite: true });
  E.act(s, { type: 'fight', enemy: 'e1' }, a.id, () => 0.4);
  E.act(s, { type: 'choose', choice: 'pre:play:09105' }, a.id, () => 0.4);
  ok('09105：精英被自动躲避并受3伤害', s.enemies[0].health === 2 && s.enemies[0].exhausted === true && s.enemies[0].engaged === false, s.enemies[0].health + '/' + s.enemies[0].exhausted);
}
{
  const { s, a } = setup({ name: '零难度杂兵', health: 5 });
  E.act(s, { type: 'fight', enemy: 'e1' }, a.id, () => 0.4);
  E.act(s, { type: 'choose', choice: 'pre:skip' }, a.id, () => 0.4);
  ok('09105：跳过窗口后正常检定并消耗行动', a.actions === 0 && s.enemies[0].health === 4, a.actions + '/' + s.enemies[0].health);
  ok('09105：跳过后卡牌仍在手牌', a.hand.indexOf('09105') >= 0, a.hand.join(','));
}
{
  const { s, a } = setup({ name: '一难度杂兵', health: 3 });
  s.enemies[0].fight = 1;
  E.act(s, { type: 'fight', enemy: 'e1' }, a.id, () => 0.4);
  ok('09105：难度不为0时不出现窗口', !s.pendingChoice, s.pendingChoice && s.pendingChoice.id);
}

console.log('\n通过 ' + pass + ' / 失败 ' + fail);
process.exit(fail ? 1 : 0);
