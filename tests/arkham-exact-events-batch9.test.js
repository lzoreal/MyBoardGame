/* P2 第九批：下回合额外行动与区域爆破 */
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
const EXACT = ['10129', '50002', '60463'];
ok('第九批 3 张卡已精确化', EXACT.every((id) => P.cards[id].officialScript && P.cards[id].officialScript.partial === false), EXACT.join(','));

function setup() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const p = s.players[0];
  p.resources = 10;
  p.actions = 10;
  p.deck = ['01020', '01021', '01022', '01023'];
  return { s, p };
}
function play(s, p, id) {
  p.hand.push(id);
  return E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
}

{
  const { s, p } = setup();
  const r = play(s, p, '10129');
  ok('静候时机：额外费用使本次打出消耗 2 个行动', r.ok !== false && p.actions === 8, p.actions);
  E.act(s, { type: 'endTurn' }, p.id, () => 0.2);
  ok('静候时机：下个回合额外 2 次行动', p.actions === 5, p.actions);
  E.act(s, { type: 'endTurn' }, p.id, () => 0.2);
  ok('静候时机：额外行动只生效一个回合', p.actions === 3, p.actions);
}
{
  const { s, p } = setup();
  p.location = 'hallway';
  s.enemies.push({ id: 'e1', name: '食尸鬼', location: 'hallway', health: 4, maxHealth: 4, damage: 1, horror: 1, engaged: false, traits: ['怪物'], fight: 3, evade: 3 });
  p.hand.push('50002');
  const r = E.act(s, { type: 'play', index: p.hand.length - 1, target: 'hallway' }, p.id, () => 0.2);
  ok('炸药爆破：对所选地点的敌人造成 3 点伤害', r.ok !== false && s.enemies[0].health === 1, s.enemies[0].health);
  ok('炸药爆破：对同地点调查员造成 3 点伤害', p.damage === 3, p.damage);
}
{
  const { s, p } = setup();
  p.hand.push('60463');
  p.hand.push('11066');
  const r = E.act(s, { type: 'play', index: p.hand.indexOf('60463'), target: '11066' }, p.id, () => 0.2);
  ok('巴尔山多的恩宠：额外受到 1 点伤害', r.ok !== false && p.damage === 1, p.damage);
  ok('巴尔山多的恩宠：法术/仪式支援费用减 3 后入场', (p.assets || []).indexOf('11066') >= 0 && p.resources >= 10, p.resources);
  ok('巴尔山多的恩宠：打出资产不额外消耗行动', p.actions === 9, p.actions);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
