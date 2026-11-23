/* P2 第三十二批：接着！ / 非常手段 */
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
['11086', '11087'].forEach((id) => ok(id + ' 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false));

function setup(token) {
  const s = E.createInitial([], () => 0.5, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = [token || '+1'];
  const a = s.players[0];
  a.location = 'study';
  a.assets = ['10120'];
  a.assetInstances = [{ id: '10120', exhausted: false, uses: 0, usesMax: 0 }];
  s.locations.study.clues = 3;
  return { s, a };
}
{
  const { s, a } = setup('+1');
  a.hand.push('11086');
  s.enemies = [{ id: 'e1', name: '食尸鬼', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: 'study', engaged: true, engagedWith: ['detective'], exhausted: false }];
  E.act(s, { type: 'play', index: a.hand.indexOf('11086') }, a.id, () => 0.5);
  ok('接着！：额外费用选择手部道具', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'ds:p:0'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'ds:p:0' }, a.id, () => 0.5);
  ok('接着！：弃掉场上道具后选择敌人', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'dse:e1') && a.assetInstances.length === 0);
  E.act(s, { type: 'choose', choice: 'dse:e1' }, a.id, () => 0.5);
  ok('接着！：费用加成躲避成功并压制重整', s.enemies[0].exhausted === true && s.enemies[0].engaged === false && s.enemies[0].skipReadyNext === true, 'ex=' + s.enemies[0].exhausted + ' skip=' + s.enemies[0].skipReadyNext);
}
{
  const { s, a } = setup('+1');
  a.hand.push('11087');
  E.act(s, { type: 'play', index: a.hand.indexOf('11087') }, a.id, () => 0.5);
  E.act(s, { type: 'choose', choice: 'ds:p:0' }, a.id, () => 0.5);
  ok('非常手段：费用加成调查成功并额外发现1线索', a.clues === 2 && s.locations.study.clues === 1 && a.discard.indexOf('10120') >= 0, 'clue=' + a.clues + ' loc=' + s.locations.study.clues);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
