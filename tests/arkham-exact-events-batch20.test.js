/* P2 第二十批：哄骗（附属敌人 + 谈判行动三分支） */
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
ok('第二十批 10010 已精确化', P.cards['10010'].officialScript && P.cards['10010'].officialScript.partial === false);

function setup() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective', 'scholar'] });
  s.chaos = ['+1'];
  const p = s.players[0];
  p.resources = 10;
  p.actions = 10;
  p.hand.push('10010');
  s.locations.hallway.revealed = true;
  s.enemies = [{ id: 'e1', name: '混混', health: 3, fight: 2, evade: 2, damage: 1, horror: 1, location: p.location, engaged: true }];
  s.playTarget = 'e1';
  return { s, p };
}

function attach() {
  const { s, p } = setup();
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  return { s, p, r };
}

{
  const { s, p, r } = attach();
  const att = (s.attachments || []).find((a) => String(a.cardId) === '10010');
  ok('哄骗：附属到非精英敌人', r.ok !== false && att && String(att.targetId) === 'e1', JSON.stringify(att));
  const a = E.act(s, { type: 'charm' }, p.id, () => 0.2);
  ok('哄骗：行动给出三个分支', a.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 3, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'charm:move' }, p.id, () => 0.2);
  E.act(s, { type: 'choose', choice: 'charmMove:hallway' }, p.id, () => 0.2);
  ok('哄骗：所附敌人移动到连接地点', s.enemies[0].location === 'hallway' && s.enemies[0].engaged === false, s.enemies[0].location);
  ok('哄骗：行动消耗 1 点行动', p.actions === 9, p.actions);
}

{
  const { s, p } = attach();
  E.act(s, { type: 'charm' }, p.id, () => 0.2);
  E.act(s, { type: 'choose', choice: 'charm:investigate' }, p.id, () => 0.2);
  ok('哄骗：在敌人地点调查成功并发现线索', p.clues === 1 && s.locations.study.clues === 1, p.clues + '/' + s.locations.study.clues);
}

{
  const { s, p } = attach();
  E.act(s, { type: 'charm' }, p.id, () => 0.2);
  E.act(s, { type: 'choose', choice: 'charm:evade' }, p.id, () => 0.2);
  ok('哄骗：在敌人地点躲避成功', s.enemies[0].exhausted === true && s.enemies[0].engaged === false, s.enemies[0].exhausted + '/' + s.enemies[0].engaged);
}

{
  const { s, p } = setup();
  p.hand = ['10115'];
  p.damage = 2;
  p.horror = 1;
  p.soakAssets = [{ id: '11022', name: '雷明顿1858型手枪', health: 1, healthMax: 1, sanity: 0, sanityMax: 0 }];
  p.assetInstances = [{ id: '11022', name: '雷明顿1858型手枪' }];
  const handBefore = p.hand.length;
  const r = E.act(s, { type: 'play', index: 0 }, p.id, () => 0.2);
  ok('阴差阳错：可选择承接支援', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 1, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'xa:detective:0' }, p.id, () => 0.2);
  ok('阴差阳错：选择伤害类型', s.pendingChoice && s.pendingChoice.options.length === 1, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'damage' }, p.id, () => 0.2);
  ok('阴差阳错：支援被击败并抽 1 张', p.soakAssets.length === 0 && p.damage === 1 && p.hand.length === handBefore, p.damage + '/' + p.hand.length);
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
