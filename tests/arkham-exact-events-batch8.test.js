/* P2 第八批：eventChoice 选项逐项落地 */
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
const EXACT = ['11106', '98005', '54010', '05156', '02225', '03033', '60524'];
ok('第八批 7 张卡已精确化', EXACT.every((id) => P.cards[id].officialScript && P.cards[id].officialScript.partial === false), EXACT.join(','));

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
  const r = play(s, p, '54010');
  ok('勇闯火线：弹出基础值设定选项', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 5, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'all5' }, p.id, () => 0.2);
  const fx = (s.effects || []).filter((e) => e.source === '勇闯火线');
  ok('勇闯火线：所有技能基础值设为 5', fx.length === 4 && fx.every((e) => e.kind === 'statSet' && e.value === 5), JSON.stringify(fx));
}
{
  const { s, p } = setup();
  const before = s.locations[p.location].clues || 0;
  const r = play(s, p, '98005');
  E.act(s, { type: 'choose', choice: 'place' }, p.id, () => 0.2);
  ok('疑云未消：选择向所在地点放置 1 线索', r.ok !== false && (s.locations[p.location].clues || 0) === before + 1, s.locations[p.location].clues);
}
{
  const { s, p } = setup();
  s.locations[p.location].clues = 4;
  const before = 4;
  const handBefore = p.hand.length;
  const r = play(s, p, '11106');
  E.act(s, { type: 'choose', choice: 'draw_clue' }, p.id, () => 0.2);
  ok('纯粹觉醒：抽 2 张并发现 1 线索', r.ok !== false && p.hand.length === handBefore + 2 && (s.locations[p.location].clues || 0) === before - 1, p.hand.length + '/' + s.locations[p.location].clues);
}

{
  const { s, p } = setup();
  p.actions = 1;
  const r = play(s, p, '05156');
  ok('反应灵敏：获得一次不计行动数的立即行动', r.ok !== false && p.actions === 2, p.actions);
}

{
  const { s, p } = setup();
  const q = Object.assign({}, p, { id: 'seeker', name: '探求者', hand: [], deck: [], assetInstances: [], clues: 0, horror: 3 });
  s.players.push(q);
  p.horror = 3;
  s.flags.lastDefeatedEnemy = { traits: ['怪物'], horror: 2 };
  const r = play(s, p, '02225');
  ok('如果它会流血：同地点调查员按敌人恐惧值治愈', r.ok !== false && p.horror === 1 && q.horror === 1, p.horror + '/' + q.horror);
}

{
  const { s, p } = setup();
  p.hand.push('11066');
  p.hand.push('03033');
  p.playTarget = '11066';
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('解锢灵魂：法术支援费用 -3 后打出', r.ok !== false && (p.assetInstances || []).some((a) => a.id === '11066') && p.resources === 10, p.resources);
}

{
  const { s, p } = setup();
  s.locations[p.location].clues = 4;
  s.lastTest = { success: false, stat: 'int', by: 2 };
  const r = play(s, p, '60524');
  ok('看看我发现了什么：调查失败 2 点后跨地点发现 2 线索', r.ok !== false && p.clues === 2 && s.locations[p.location].clues === 2, p.clues + '/' + s.locations[p.location].clues);
}
{
  const { s, p } = setup();
  s.locations[p.location].clues = 4;
  s.lastTest = { success: false, stat: 'int', by: 4 };
  const r = E.canPlayEvent(s, p, P.cards['60524']);
  ok('看看我发现了什么：失败超过 3 点时不可打出', r === false, JSON.stringify(r));
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);






