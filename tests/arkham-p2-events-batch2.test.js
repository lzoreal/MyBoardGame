/* P2 事件牌精确化第 2 批：09012 受难真言、09013 蒙福真言 */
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
  const def = Object.assign({}, P.cards[id], { cost: 0 });
  E.registerContent({ cards: { [id]: def } });
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['auto'];
  return s;
}

const pain = make('09012');
pain.players[0].hand.push('09012');
pain.players[0].discard.push('09013');
pain.players[0].assetInstances.push({ id: '10040', name: '化学试剂盒', exhausted: false, uses: 2, usesMax: 3 });
ok('受难真言有可结算的支援行动', E.canPlayEvent(pain, pain.players[0], P.cards['09012']) === true);
const r1 = E.act(pain, { type: 'play', index: pain.players[0].hand.indexOf('09012') }, pain.players[0].id, () => 0.2);
ok('受难真言可打出', r1.ok === true, r1.msg || '');
ok('受难真言在支援上放置 1 毁灭', Number(pain.players[0].assetInstances[0].doom) === 1, pain.players[0].assetInstances[0].doom);
ok('受难真言把蒙福真言从弃牌堆洗入牌库', pain.players[0].discard.indexOf('09013') < 0 && pain.players[0].deck.indexOf('09013') >= 0);

const noAsset = make('09012');
noAsset.players[0].hand.push('09012');
ok('没有可结算支援时不能打出受难真言', E.canPlayEvent(noAsset, noAsset.players[0], P.cards['09012']) === false);

const bless = make('09013');
bless.players[0].hand.push('09013');
bless.players[0].discard.push('09012');
bless.players[0].assetInstances.push({ id: '10040', name: '化学试剂盒', doom: 1, exhausted: false });
bless.testFlow = { step: 'start', invId: bless.players[0].id, statKey: 'int', difficulty: 3 };
ok('有毁灭支援的检定期间可打出蒙福真言', E.canPlayEvent(bless, bless.players[0], P.cards['09013']) === true);
const r2 = E.act(bless, { type: 'play', index: bless.players[0].hand.indexOf('09013') }, bless.players[0].id, () => 0.2);
ok('蒙福真言可打出', r2.ok === true, r2.msg || '');
const astEffect = (bless.effects || []).filter((e) => e.kind === 'testBonus' && String(e.source || '').indexOf('蒙福真言') >= 0).pop();
ok('蒙福真言把意志加入本次检定', !!astEffect && Number(astEffect.value) > 0, astEffect && astEffect.value);
ok('蒙福真言把受难真言从弃牌堆洗入牌库', bless.players[0].discard.indexOf('09012') < 0 && bless.players[0].deck.indexOf('09012') >= 0);

const noTest = make('09013');
noTest.players[0].hand.push('09013');
noTest.players[0].assetInstances.push({ id: '10040', name: '化学试剂盒', doom: 1, exhausted: false });
ok('不在检定中不能打出蒙福真言', E.canPlayEvent(noTest, noTest.players[0], P.cards['09013']) === false);

const noDoom = make('09013');
noDoom.players[0].hand.push('09013');
noDoom.testFlow = { step: 'start', invId: noDoom.players[0].id };
ok('没有带毁灭支援时不能打出蒙福真言', E.canPlayEvent(noDoom, noDoom.players[0], P.cards['09013']) === false);

const insight = make('09061');
insight.players[0].hand.push('09061');
ok('未推进且未大成功时不能打出敏锐直觉', E.canPlayEvent(insight, insight.players[0], P.cards['09061']) === false);
insight.flags.lastTestSuccess = true;
insight.flags.lastTestMargin = 2;
insight.flags.lastTestRound = insight.round;
ok('成功差值不足 3 时不能打出敏锐直觉', E.canPlayEvent(insight, insight.players[0], P.cards['09061']) === false);
insight.flags.lastTestMargin = 3;
ok('检定成功且超过难度 3 时可打出敏锐直觉', E.canPlayEvent(insight, insight.players[0], P.cards['09061']) === true);
const actionsBefore = insight.players[0].actions;
const r3 = E.act(insight, { type: 'play', index: insight.players[0].hand.indexOf('09061') }, insight.players[0].id, () => 0.2);
ok('敏锐直觉可打出', r3.ok === true, r3.msg || '');
ok('敏锐直觉立刻获得 1 次行动', insight.players[0].actions === actionsBefore + 1, insight.players[0].actions);
ok('同一轮不能再次打出敏锐直觉', E.canPlayEvent(insight, insight.players[0], P.cards['09061']) === false);

const insightAdvance = make('09061');
insightAdvance.players[0].hand.push('09061');
insightAdvance.flags.lastAdvance = { kind: 'act', round: insightAdvance.round };
ok('密谋推进后可打出敏锐直觉', E.canPlayEvent(insightAdvance, insightAdvance.players[0], P.cards['09061']) === true);

const partialCount = Object.values(P.cards).filter((c) => c.type === 'event' && c.officialScript && c.officialScript.partial).length;
ok('剩余 partial 事件为 0', partialCount === 0, partialCount);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
