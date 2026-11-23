/* P2 第三十三批：秘法祷言 / 阴险真相（弃牌作为攻击额外费用） */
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
['60217', '60266'].forEach((id) => ok(id + ' 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false));

function setup() {
  const s = E.createInitial([], () => 0.4, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const a = s.players[0];
  a.location = 'study';
  a.resources = 10;
  s.enemies = [{ id: 'e1', name: '食尸鬼', health: 6, fight: 4, evade: 2, damage: 1, horror: 1, location: 'study', engaged: false }];
  return { s, a };
}
{
  const { s, a } = setup();
  a.hand.push('60266', 'knife', 'charm');
  E.act(s, { type: 'play', index: a.hand.indexOf('60266') }, a.id, () => 0.4);
  ok('阴险真相：可选弃最多2张手牌', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'dad:done'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'dad:0' }, a.id, () => 0.4);
  E.act(s, { type: 'choose', choice: 'dad:0' }, a.id, () => 0.4);
  ok('阴险真相：弃2张后选择攻击目标', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'dat:e1') && s.pendingChoice.data.count === 2);
  E.act(s, { type: 'choose', choice: 'dat:e1' }, a.id, () => 0.4);
  ok('阴险真相：+4战斗并造成3伤害', s.lastTest.bonus === 4 && s.enemies[0].health === 3, 'bonus=' + s.lastTest.bonus + ' hp=' + s.enemies[0].health);
}
{
  const { s, a } = setup();
  a.hand.push('60217', 'knife', 'charm');
  E.act(s, { type: 'play', index: a.hand.indexOf('60217') }, a.id, () => 0.4);
  E.act(s, { type: 'choose', choice: 'dad:done' }, a.id, () => 0.4);
  ok('秘法祷言：不弃牌也可直接攻击', s.pendingChoice && s.pendingChoice.data.count === 0 && s.pendingChoice.options.some((o) => o.key === 'dat:e1'));
  E.act(s, { type: 'choose', choice: 'dat:e1' }, a.id, () => 0.4);
  ok('秘法祷言：未弃牌时用智力造成1伤害', s.lastTest.stat === 'int' && s.lastTest.bonus === 0 && s.enemies[0].health === 5, 'stat=' + s.lastTest.stat + ' hp=' + s.enemies[0].health);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
