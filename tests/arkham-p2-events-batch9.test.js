/* P2 事件牌精确化第 9 批：06160 “让上帝分辨去吧……” */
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
  return s;
}

function addEnemy(s, id, hp) {
  const p = s.players[0];
  const e = {
    id, name: '敌人' + id, health: hp, maxHealth: hp, fight: 1, evade: 1,
    damage: 1, horror: 1, location: p.location, engaged: false, engagedWith: [],
    traits: ['怪物'], exhausted: false
  };
  s.enemies.push(e);
  return e;
}

const s = make();
const p = s.players[0];
p.hand = ['06160'];
p.resources = 5;
const e1 = addEnemy(s, 'e1', 3);
const e2 = addEnemy(s, 'e2', 3);
E.helpers.damageEnemy(s, e1, 3);
E.helpers.damageEnemy(s, e2, 3);
ok('本回合击败总生命 6 点', s.flags.defeatedHealthThisTurn === 6, s.flags.defeatedHealthThisTurn);
const roundBefore = s.round;
const r = E.act(s, { type: 'play', index: 0 }, p.id, () => 0.2);
ok('满足条件可以打出', r.ok === true, r.msg || '');
ok('加入胜利区', (s.victoryDisplay || []).some((x) => x.id === '06160'));
ok('立即结束回合并进入下一轮', s.round > roundBefore && !s.flags.endTurnAfter, s.round);

const weak = make();
const wp = weak.players[0];
wp.hand = ['06160'];
wp.resources = 5;
const e3 = addEnemy(weak, 'e3', 3);
const e4 = addEnemy(weak, 'e4', 2);
E.helpers.damageEnemy(weak, e3, 3);
E.helpers.damageEnemy(weak, e4, 2);
const rw = E.act(weak, { type: 'play', index: 0 }, wp.id, () => 0.2);
ok('总生命不足 6 不能打出', rw.ok === false, rw.msg || '');

const partialCount = Object.values(P.cards).filter((c) => c.type === 'event' && c.officialScript && c.officialScript.partial).length;
ok('剩余 partial 事件为 0', partialCount === 0, partialCount);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
