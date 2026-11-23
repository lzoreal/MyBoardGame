/* P2 第六批：带目标选择的治愈与放置秘密 */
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
const EXACT = ['09046', '04152', '60164', '60174', '11090', '06245', '09028'];
ok('第六批 7 张卡已精确化', EXACT.every((id) => P.cards[id].officialScript && P.cards[id].officialScript.partial === false), EXACT.join(','));

function setup() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective', 'seeker'] });
  s.chaos = ['+1'];
  s.players.forEach((p) => { p.resources = 10; p.actions = 10; });
  return { s, p: s.players[0], q: s.players[1] };
}
function play(s, p, id) {
  p.hand.push(id);
  return E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
}

{
  const { s, p, q } = setup();
  p.clues = 3;
  p.damage = 2;
  q.location = p.location;
  q.damage = 2;
  const before = (s.locations[p.location].clues || 0);
  const r = play(s, p, '09046');
  ok('诡异诊断：把自己的线索放到所在地点', r.ok !== false && (s.locations[p.location].clues || 0) === before + 1 && p.clues === 2, s.locations[p.location].clues);
  ok('诡异诊断：两位受伤调查员时弹出选择', !!s.pendingChoice && s.pendingChoice.data.step === 'healTarget', JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  const other = s.pendingChoice.options.filter((o) => o.key === 'pi:1')[0];
  E.act(s, { type: 'choose', choice: other.key }, p.id, () => 0.2);
  ok('诡异诊断：治愈所选调查员 3 点伤害', q.damage === 0 && p.damage === 2, q.damage);
}
{
  const { s, p } = setup();
  p.assetInstances = [{ id: '60255', uses: 4, usesMax: 4 }];
  p.damage = 1;
  p.clues = 1;
  const r = play(s, p, '04152');
  ok('去伪存真：在支援上放置 2 秘密', r.ok !== false && p.assetInstances[0].uses === 6 && p.assetInstances[0].usesMax === 6, p.assetInstances[0].uses);
}
{
  const { s, p } = setup();
  s.locations[p.location].clues = 0;
  const r = play(s, p, '04152');
  ok('去伪存真：地点无线索时不可打出', r.ok === false || p.hand.indexOf('04152') >= 0, JSON.stringify(r));
}

{
  const { s, p } = setup();
  const ids = Object.keys(s.locations);
  p.location = ids[0];
  p.damage = 3;
  s.locations[ids[0]].links = [ids[1], ids[2]];
  s.locations[ids[1]].inPlay = true;
  s.locations[ids[2]].inPlay = true;
  const r = play(s, p, '60174');
  ok('身强体健：多个连接地点时弹出移动选择', r.ok !== false && !!s.pendingChoice && s.pendingChoice.data.step === 'moveThenHeal', JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'mv:' + ids[1] }, p.id, () => 0.2);
  ok('身强体健：移动后治愈 3 点伤害', p.location === ids[1] && p.damage === 0, p.location + '/' + p.damage);
}
{
  const { s, p } = setup();
  const ids = Object.keys(s.locations);
  p.location = ids[0];
  p.damage = 3;
  s.locations[ids[0]].links = [ids[1]];
  s.locations[ids[1]].inPlay = true;
  const r = play(s, p, '60164');
  ok('身强体健（0 级）：唯一连接地点自动移动并治愈 2 点', r.ok !== false && p.location === ids[1] && p.damage === 1, p.location + '/' + p.damage);
}

{
  const { s, p } = setup();
  p.discard = ['06245', '06245', '01020'];
  const r = E.act(s, { type: 'playDiscard', index: 0 }, p.id, () => 0.2);
  ok('希望微光：从弃牌堆打出并收回所有同名卡', r.ok !== false && p.hand.filter((id) => id === '06245').length === 2 && p.discard.indexOf('06245') < 0, p.hand.join(','));
}
{
  const { s, p } = setup();
  p.hand.push('06245');
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('希望微光：不在弃牌堆时不可从手牌打出', r.ok === false, JSON.stringify(r));
}

{
  const { s, p } = setup();
  p.resources = 3;
  p.hand = p.hand.concat(['10041', '10052']);
  const r = play(s, p, '09028');
  ok('励志演讲：手牌有两位盟友时弹出选择', r.ok !== false && !!s.pendingChoice && s.pendingChoice.data.step === 'targetPlayAlly', JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'al:' + (p.hand.length - 1) }, p.id, () => 0.2);
  ok('励志演讲：费用 -3 后打出所选盟友', (p.assetInstances || []).some((a) => a.id === '10052') && p.resources === 2, p.resources);
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);



