/* 官方卡牌页内牌池测试 */
const fs = require('fs');
const path = require('path');

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

global.window = {};
require(path.join(__dirname, '..', 'js', 'games', 'arkham.js'));
require(path.join(__dirname, '..', 'js', 'games', 'arkham-pilot-pack.js'));
require(path.join(__dirname, '..', 'js', 'games', 'arkham-official-cards.js'));
const E = global.window.ArkhamEngine;
const pack = global.window.ArkhamCardsPack;

const cardIds = Object.keys(pack.cards);
eq('内容包卡牌数量', cardIds.length, 1970);
eq('资产示例中文名', E.CARDS['01020'] && E.CARDS['01020'].name, '大砍刀');
eq('技能示例中文名', E.CARDS['01039'] && E.CARDS['01039'].name, '推理');

const playerCards = Object.values(pack.cards).filter((c) =>
  ['asset', 'event', 'skill'].indexOf(c.type) >= 0 &&
  c.faction !== 'mythos' &&
  c.subtype !== 'weakness' && c.subtype !== 'basicweakness'
);
eq('玩家牌池数量', playerCards.length, 1809);

const guardianPool = playerCards.filter((c) =>
  (c.faction === 'guardian' || c.faction === 'neutral') &&
  (Number(c.xp) || 0) <= 5
);
const deck = [];
for (const c of guardianPool) {
  if (deck.length >= 30) break;
  deck.push(c.id);
  if (deck.length < 30) deck.push(c.id);
}
const check = E.validateDeck(deck, { minSize: 18, maxCopies: 2 });
eq('30 张官方牌组校验', check.ok, true);
eq('官方牌组数量', check.size, 30);

const state = E.createInitial([], () => 0.5, {
  investigators: ['detective'],
  decks: { detective: deck },
  scenario: 'gathering'
});
eq('自定义牌组注入牌库', state.inv.deck.length + state.inv.hand.length, 30);
ok('自定义牌组无未知卡', !state.inv.deckWarnings.length);

const skill = E.CARDS['01039'];
state.inv.hand = ['01039'];
state.inv.resources = 5;
const play = E.act(state, { type: 'play', index: 0 }, state.inv.id, () => 0.5);
ok('技能牌可结算且资源不为 NaN', play.ok && Number.isFinite(state.inv.resources), state.inv.resources);

const html = fs.readFileSync(path.join(__dirname, '..', 'design', 'arkham.html'), 'utf8');
ok('页面加载官方内容包', html.indexOf('arkham-official-cards.js') >= 0);
ok('页面有牌组构筑入口', html.indexOf('data-deckbuild') >= 0 && html.indexOf('牌组 · 官方牌池') >= 0);

console.log('通过 ' + pass + '，失败 ' + fail);
if (fail) process.exit(1);
