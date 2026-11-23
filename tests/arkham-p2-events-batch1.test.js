/* P2 事件牌精确化第 1 批：03016 挖土深埋、02151 “我要走了！” */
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
require(path.join(root, 'js', 'games', 'arkham-official-core.js'));
const E = global.window.ArkhamEngine;
const P = global.window.ArkhamCardsPack;

function make(id, scenario) {
  const def = Object.assign({}, P.cards[id], { cost: 0 });
  E.registerContent({ cards: { [id]: def } });
  const s = E.createInitial([], () => 0.2, { scenario: scenario || 'gathering', investigators: ['detective'] });
  s.chaos = ['auto'];
  return s;
}

const deep = make('03016');
deep.players[0].hand.push('03016');
deep.enemies.push({ id: 'e1', name: '非精英敌人', health: 2, maxHealth: 2, fight: 2, evade: 2, damage: 1, horror: 1, location: deep.players[0].location, engaged: true });
E.helpers.damageEnemy(deep, deep.enemies[0], 2);
ok('普通打出前：已击败敌人可满足反应条件', E.canPlayEvent(deep, deep.players[0], P.cards['03016']) === true);
const r1 = E.act(deep, { type: 'play', index: deep.players[0].hand.indexOf('03016') }, deep.players[0].id, () => 0.2);
ok('挖土深埋可打出', r1.ok === true, r1.msg || '');
ok('挖土深埋把卡牌加入胜利区', deep.victoryDisplay.some((x) => String(x.id) === '03016'));
ok('挖土深埋把被击败的敌人加入胜利区', deep.victoryDisplay.some((x) => String(x.name) === '非精英敌人'));

const elite = make('03016');
elite.players[0].hand.push('03016');
elite.enemies.push({ id: 'e2', name: '精英敌人', health: 2, maxHealth: 2, elite: true, fight: 2, evade: 2, damage: 1, horror: 1, location: elite.players[0].location, engaged: true });
E.helpers.damageEnemy(elite, elite.enemies[0], 2);
ok('击败精英敌人时不能打出挖土深埋', E.canPlayEvent(elite, elite.players[0], P.cards['03016']) === false);

const wrongLoc = make('03016');
wrongLoc.players[0].hand.push('03016');
wrongLoc.enemies.push({ id: 'e3', name: '远处敌人', health: 2, maxHealth: 2, fight: 2, evade: 2, damage: 1, horror: 1, location: 'none', engaged: false });
E.helpers.damageEnemy(wrongLoc, wrongLoc.enemies[0], 2);
ok('敌人不在所在地点时不能打出挖土深埋', E.canPlayEvent(wrongLoc, wrongLoc.players[0], P.cards['03016']) === false);

const resign = make('02151', 'official_devourer');
resign.players[0].hand.push('02151');
resign.players[0].location = 'od_main';
ok('在主道路可撤退', E.canPlayEvent(resign, resign.players[0], P.cards['02151']) === true);
const r2 = E.act(resign, { type: 'play', index: resign.players[0].hand.indexOf('02151') }, resign.players[0].id, () => 0.2);
ok('“我要走了！”可打出并撤退', r2.ok === true && resign.players[0].resigned === true, r2.msg || '');

const noResign = make('02151', 'gathering');
noResign.players[0].hand.push('02151');
ok('无撤退能力的地点不能打出', E.canPlayEvent(noResign, noResign.players[0], P.cards['02151']) === false);

const partialCount = Object.values(P.cards).filter((c) => c.type === 'event' && c.officialScript && c.officialScript.partial).length;
ok('剩余 partial 事件为 0', partialCount === 0, partialCount);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
