/* P2 事件牌精确化第 3 批：03029 障眼戏法、04034 狗屎运 */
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

function make(id) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['auto'];
  return s;
}

const trick = make('03029');
trick.players[0].hand.push('03029', '01030');
ok('你的回合可打出障眼戏法', E.canPlayEvent(trick, trick.players[0], P.cards['03029']) === true);
const r1 = E.act(trick, { type: 'play', index: trick.players[0].hand.indexOf('03029') }, trick.players[0].id, () => 0.2);
ok('障眼戏法可打出', r1.ok === true, r1.msg || '');
ok('道具支援已临时放置入场', (trick.players[0].assets || []).indexOf('01030') >= 0);
ok('临时支援已登记回合末返回', (trick.tempAssetsRound || []).some((x) => String(x.id) === '01030'));
const r2 = E.act(trick, { type: 'endTurn' }, trick.players[0].id, () => 0.2);
ok('回合可结束', r2.ok === true, r2.msg || '');
ok('回合结束时临时支援返回手牌', trick.players[0].hand.indexOf('01030') >= 0);
ok('临时支援已离开场', (trick.players[0].assets || []).indexOf('01030') < 0);

const lucky = make('04034');
lucky.players[0].hand.push('04034');
lucky.enemies.push({ id: 'e1', name: '小混混', health: 3, maxHealth: 3, fight: 2, evade: 2, damage: 1, horror: 1, location: lucky.players[0].location, engaged: true });
lucky.lastTest = { inv: lucky.players[0].id, success: false, evade: true, evadeEnemyId: 'e1', by: 2 };
ok('躲避失败且差值不超过 2 时可打出狗屎运', E.canPlayEvent(lucky, lucky.players[0], P.cards['04034']) === true);
lucky.lastTest.by = 3;
ok('差值超过 2 时不能打出狗屎运', E.canPlayEvent(lucky, lucky.players[0], P.cards['04034']) === false);
lucky.lastTest.by = 2;
const r3 = E.act(lucky, { type: 'play', index: lucky.players[0].hand.indexOf('04034') }, lucky.players[0].id, () => 0.2);
ok('狗屎运可打出', r3.ok === true, r3.msg || '');
ok('敌人被放到遭遇牌库顶', (lucky.encounter.deck || []).slice(-1)[0].name === '小混混');
ok('敌人已离开场', !(lucky.enemies || []).some((e) => e.id === 'e1'));

const elite = make('04034');
elite.players[0].hand.push('04034');
elite.enemies.push({ id: 'e2', name: '精英头目', health: 3, maxHealth: 3, elite: true, fight: 2, evade: 2, damage: 1, horror: 1, location: elite.players[0].location, engaged: true });
elite.lastTest = { inv: elite.players[0].id, success: false, evade: true, evadeEnemyId: 'e2', by: 1 };
ok('躲避精英失败后不能打出狗屎运', E.canPlayEvent(elite, elite.players[0], P.cards['04034']) === false);

const partialCount = Object.values(P.cards).filter((c) => c.type === 'event' && c.officialScript && c.officialScript.partial).length;
ok('剩余 partial 事件为 0', partialCount === 0, partialCount);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
