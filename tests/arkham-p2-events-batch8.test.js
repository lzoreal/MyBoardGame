/* P2 事件牌精确化第 8 批：07010 潜于阴影 */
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
  s.chaos = ['0'];
  const p = s.players[0];
  s.enemies.push({
    id: 'e1', name: '测试敌人', health: 5, fight: 0, evade: 0,
    damage: 1, horror: 1, location: p.location, engaged: true, engagedWith: [p.id],
    traits: ['怪物'], exhausted: false
  });
  return s;
}

const s = make();
const p = s.players[0];
p.hand = ['07010'];
p.resources = 5;
const r = E.act(s, { type: 'play', index: 0 }, p.id, () => 0.2);
ok('自己回合打出潜于阴影', r.ok === true, r.msg || '');
ok('与交战敌人解除交战', s.enemies[0].engaged === false && (s.enemies[0].engagedWith || []).length === 0);
ok('记录本轮不能交战', (s.effects || []).some((e) => e.kind === 'noEngage' && String(e.invId) === String(p.id)));
ok('记录本轮不能伤害敌人', (s.effects || []).some((e) => e.kind === 'noDamage' && String(e.invId) === String(p.id)));

p.stats.combat = 20;
const before = s.enemies[0].health;
E.act(s, { type: 'fight', enemy: 'e1' }, p.id, () => 0.2);
ok('攻击命中也不造成伤害', s.enemies[0].health === before, s.enemies[0].health);

const helperHit = E.helpers.damageEnemy(s, s.enemies[0], 2);
ok('卡效伤害入口同样被阻止', helperHit === 0, helperHit);

const wrong = make();
const wp = wrong.players[0];
wp.hand = ['07010'];
wp.resources = 5;
wrong.phase = 'mythos';
const rw = E.act(wrong, { type: 'play', index: 0 }, wp.id, () => 0.2);
ok('非自己回合不能打出', rw.ok === false, rw.msg || '');

const partialCount = Object.values(P.cards).filter((c) => c.type === 'event' && c.officialScript && c.officialScript.partial).length;
ok('剩余 partial 事件为 0', partialCount === 0, partialCount);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
