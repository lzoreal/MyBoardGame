/* P2 第十批：卡纳玛戈斯之杖的腐烂附属 */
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
const EXACT = ['10086', '10087', '10088', '10089', '10090'];
ok('第十批 5 张卡已精确化', EXACT.every((id) => P.cards[id].officialScript && P.cards[id].officialScript.partial === false), EXACT.join(','));

function setup() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const p = s.players[0];
  p.resources = 10;
  p.actions = 10;
  p.deck = ['01020', '01021', '01022', '01023'];
  s.enemies.push({ id: 'e1', name: '食尸鬼', location: p.location, health: 10, maxHealth: 10, damage: 1, horror: 1, engaged: false, traits: ['怪物'], fight: 3, evade: 3 });
  return { s, p };
}
function attach(s, p, id) {
  p.hand.push(id);
  return E.act(s, { type: 'play', index: p.hand.length - 1, target: 'e1' }, p.id, () => 0.2);
}

{
  const { s, p } = setup();
  const r = attach(s, p, '10086');
  const att = (s.attachments || []).find((a) => a.cardId === '10086');
  ok('深渊腐烂：附属到目标敌人', r.ok !== false && !!att, JSON.stringify(s.attachments));
  const ctx = { enemy: s.enemies[0] };
  E.runHooks('enemyWouldAttack', s, ctx);
  ok('深渊腐烂：所附属敌人不能攻击', ctx.cancel === true, JSON.stringify(ctx));
  E.discardAttachment(s, att);
  ok('深渊腐烂：离场时放在一边而非弃牌堆', (s.setAsideCards || []).indexOf('10086') >= 0 && p.discard.indexOf('10086') < 0, JSON.stringify(s.setAsideCards));
}
{
  const { s, p } = setup();
  attach(s, p, '10087');
  const att = (s.attachments || []).find((a) => a.cardId === '10087');
  const before = p.resources;
  E.runHooks('enemyDefeated', s, { enemy: s.enemies[0], attachments: [att] });
  ok('琥魄腐烂：击败附属敌人获得最多 5 资源', p.resources === before + 5, p.resources - before);
}
{
  const { s, p } = setup();
  attach(s, p, '10088');
  const ctx = { enemy: s.enemies[0], fight: 3, evade: 3 };
  E.runHooks('enemyStatModifiers', s, ctx);
  ok('流脓腐烂：所附属敌人 -1 攻击 -1 躲避', ctx.fight === 2 && ctx.evade === 2, ctx.fight + '/' + ctx.evade);
}
{
  const { s, p } = setup();
  attach(s, p, '10089');
  E.runHooks('roundEnd', s, {});
  ok('猩红腐烂：一轮结束时附属敌人受到 1 点伤害', s.enemies[0].health === 9, s.enemies[0].health);
}
{
  const { s, p } = setup();
  attach(s, p, '10090');
  const ctx = { enemy: s.enemies[0] };
  E.runHooks('enemyWouldMove', s, ctx);
  ok('霉绿腐烂：所附属敌人不能移动', ctx.blocked === true, JSON.stringify(ctx));
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
