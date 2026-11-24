/* 交战敌人随调查员移动（规则书 Enemy Engagement） */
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
const E = global.window.ArkhamEngine;

function fresh() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective', 'scholar'] });
  s.players.forEach((p) => { p.actions = 5; });
  return s;
}

{
  const s = fresh();
  const p1 = s.players[0], p2 = s.players[1];
  const from = p1.location;
  const to = (s.locations[from].links || [])[0];
  p2.location = to;
  const e = {
    id: 'e1', key: 'e1', name: '测试敌人', fight: 2, evade: 2, health: 4, maxHealth: 4,
    damage: 1, horror: 0, location: from, engaged: true, engagedWith: [p1.id], exhausted: false
  };
  s.enemies.push(e);
  const r = E.act(s, { type: 'move', to: to }, p1.id);
  ok('移动动作成功', r.ok === true, r.msg);
  ok('交战敌人随调查员移动到新地点', e.location === to, e.location);
  ok('敌人仍只与移动的调查员交战', e.engaged === true
    && e.engagedWith.length === 1 && e.engagedWith[0] === p1.id, e.engagedWith);
  ok('目的地原有调查员没有被该敌人额外交战',
    (p2.engagedWith || []).indexOf(e.id) < 0, p2.engagedWith);
}

{
  const s = fresh();
  const p1 = s.players[0], p2 = s.players[1];
  const from = p1.location;
  const to = (s.locations[from].links || [])[0];
  p2.location = from;
  const e = {
    id: 'e2', key: 'e2', name: '被另一人牵制的敌人', fight: 2, evade: 2, health: 4, maxHealth: 4,
    damage: 1, horror: 0, location: from, engaged: true, engagedWith: [p2.id], exhausted: false
  };
  s.enemies.push(e);
  E.act(s, { type: 'move', to: to }, p1.id);
  ok('未与移动者交战的敌人留在原地', e.location === from, e.location);
  ok('未与移动者交战的敌人仍与原地调查员交战',
    e.engagedWith.length === 1 && e.engagedWith[0] === p2.id, e.engagedWith);
}

console.log('\n交战敌人移动：' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
