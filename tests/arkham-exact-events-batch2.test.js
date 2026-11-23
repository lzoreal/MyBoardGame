/* P2 第二批：谈判道具、顺序调查、暂借资源轮末归还 */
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
const EXACT = ['10017', '10024', '10026', '10047', '10070', '10072'];
ok('第二批 6 张卡已精确化', EXACT.every((id) => P.cards[id].officialScript && P.cards[id].officialScript.partial === false), EXACT.join(','));

{
  const s = setup(['10024'], 1);
  const p = s.players[0];
  p.horror = 2;
  s.chaos = ['+1', '+1', '+1'];
  const r = play(s, '10024');
  const blessN = s.chaos.filter((x) => x === 'bless').length;
  ok('赦免：每揭示一个非符号标记加入 1 个祝福', r.ok !== false && blessN === 3, blessN);
  ok('赦免：没有揭示祝福时不治愈', p.horror === 2, p.horror);
}
{
  const s = setup(['10024'], 1);
  const p = s.players[0];
  p.horror = 2;
  s.chaos = ['bless', 'bless'];
  const r = play(s, '10024');
  ok('赦免：额外揭示的祝福也治愈所在地点恐惧', r.ok !== false && p.horror === 0, p.horror);
}

{
  const s = setup(['10017'], 1);
  const p = s.players[0];
  p.damage = 2;
  const e = E.helpers.spawnEnemy(s, 'ghoul', p.location);
  e.health = 5;
  const r = play(s, '10017');
  ok('一身是胆：将自身 2 点伤害移到敌人', r.ok !== false && p.damage === 0 && e.health === 3, p.damage + '/' + e.health);
}

function setup(ids, n) {
  ids.forEach((id) => E.registerContent({ cards: { [id]: Object.assign({}, P.cards[id], { cost: 0 }) } }));
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: n === 2 ? ['detective', 'scholar'] : ['detective'] });
  s.chaos = ['+1'];
  s.players.forEach((p) => { p.resources = 10; p.actions = 10; p.stats.combat = 99; p.stats.agi = 99; });
  return s;
}

function play(s, id) {
  s.players[0].hand.push(id);
  return E.act(s, { type: 'play', index: s.players[0].hand.length - 1 }, s.players[0].id, () => 0.2);
}

{
  E.registerContent({ cards: { testItem: { id: 'testItem', name: '测试道具', type: 'asset', traits: '道具', cost: 2 } } });
  const s = setup(['10026'], 1);
  const p = s.players[0];
  p.hand.push('10040');
  const e = E.helpers.spawnEnemy(s, 'ghoul', p.location);
  e.fight = 2; e.health = 5;
  const r = play(s, '10026');
  ok('举起手来：检定成功后打出所选道具', r.ok !== false && (p.assetInstances || []).some((a) => a.id === '10040'), JSON.stringify(p.assetInstances));
  ok('举起手来：不造成伤害而打出道具', e.health === 5 && p.hand.indexOf('10040') < 0, e.health);
}

{
  E.registerContent({ cards: { testWeapon: { id: 'testWeapon', name: '测试武器', type: 'asset', traits: '武器', cost: 2 } } });
  const s = setup(['10070'], 1);
  const p = s.players[0];
  p.hand.push('10092');
  const e = E.helpers.spawnEnemy(s, 'ghoul', p.location);
  e.fight = 2; e.health = 5;
  const r = play(s, '10070');
  ok('诈降：先以折扣打出武器', r.ok !== false && (p.assetInstances || []).some((a) => a.id === '10092'));
  ok('诈降：用敏捷攻击并造成伤害', e.health === 4, e.health);
}

{
  const s = setup(['10047'], 1);
  const p = s.players[0];
  p.stats.int = 99; p.stats.intellect = 99;
  const here = s.locations[p.location];
  here.clues = 2;
  const links = (here.links || []).slice(0, 2);
  links.forEach((id) => { s.locations[id].clues = 1; s.locations[id].shroud = 1; });
  const r = play(s, '10047');
  const gained = 1 + links.length;
  ok('冲刺实验：依次调查起点与每个连接地点', r.ok !== false && p.clues >= gained, p.clues);
}

{
  const s = setup(['10072'], 2);
  const p = s.players[0];
  const other = s.players[1];
  p.resources = 0; other.resources = 5;
  const r = play(s, '10072');
  ok('我肯定还：先取得对方全部资源', r.ok !== false && p.resources === 5 && other.resources === 0, p.resources + '/' + other.resources);
  E.act(s, { type: 'endTurn' }, p.id, () => 0.2);
  E.act(s, { type: 'endTurn' }, other.id, () => 0.2);
  ok('我肯定还：轮末把当时全部资源归还', p.resources === 0 && other.resources === 7, p.resources + '/' + other.resources);
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);


