/* 可暂停检定栈：07160 / 07161 / 03030 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-core.js', 'arkham-official-cards.js', 'arkham-official-card-effects.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const P = global.window.ArkhamCardsPack;

for (const id of ['07160', '07161', '03030']) {
  ok(id + ' 已精确化', P.cards[id].officialScript && P.cards[id].officialScript.partial === false);
}

function seq(values) {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
}

function setup(hand, chaos) {
  const s = E.createInitial([], () => 0.4, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = chaos;
  const a = s.players[0];
  a.location = 'study';
  a.resources = 8;
  a.actions = 3;
  a.hand = hand.slice();
  s.phase = 'investigation';
  s.enemies = [{
    id: 'e1', key: 'tflow', name: '检定靶子', health: 8, maxHealth: 8,
    fight: 4, evade: 4, damage: 2, horror: 1, location: a.location,
    engaged: true, engagedWith: [a.id], exhausted: false
  }];
  E.registerContent({ enemies: { tflow: { id: 'tflow', name: '检定靶子', health: 8, fight: 4, evade: 4, damage: 2, horror: 1 } } });
  return { s, a };
}

function fight(s, a, rng) {
  return E.act(s, { type: 'fight', enemy: 'e1' }, a.id, rng || (() => 0.4));
}

{
  const { s, a } = setup(['07160', '01010'], ['skull']);
  fight(s, a, () => 0);
  ok('07160：符号标记揭示后暂停', s.pendingChoice && s.pendingChoice.kind === 'testWindow' && s.pendingChoice.data.phase === 'token', s.pendingChoice && s.pendingChoice.id);
  ok('07160：窗口包含打出与投入选项', s.pendingChoice.options.some((o) => /^tst:take:/.test(o.key)) && s.pendingChoice.options.some((o) => /^tst:commit:/.test(o.key)), s.pendingChoice.options.map((o) => o.key).join('|'));
  E.act(s, { type: 'choose', choice: 'tst:take:detective:0' }, a.id, () => 0);
  ok('07160：打出后卡牌进弃牌堆并完成检定', a.discard.indexOf('07160') >= 0 && !s.testFlow && s.lastTest && s.lastTest.token === 'skull', a.discard.join(',') + '/' + (s.lastTest && s.lastTest.token));
}
{
  const { s, a } = setup(['07160', '01010'], ['skull']);
  fight(s, a, () => 0);
  E.act(s, { type: 'choose', choice: 'tst:commit:1' }, a.id, () => 0);
  ok('07160：可额外投入一张手牌并计入检定', s.lastTest && s.lastTest.commit.indexOf('在逃中') >= 0 && s.lastTest.commitBonus === 1 && a.discard.indexOf('01010') >= 0, s.lastTest && (s.lastTest.commit.join(',') + '/' + s.lastTest.commitBonus));
}
{
  const { s, a } = setup(['07160', '01010'], ['+1']);
  fight(s, a, () => 0);
  ok('07160：非符号标记不出现窗口', !s.pendingChoice && !s.testFlow, s.pendingChoice && s.pendingChoice.id);
}
{
  const { s, a } = setup(['03030'], ['0']);
  fight(s, a, () => 0);
  ok('03030：将成功时暂停', s.pendingChoice && s.pendingChoice.kind === 'testWindow' && s.pendingChoice.data.phase === 'succeed', s.pendingChoice && s.pendingChoice.id);
  E.act(s, { type: 'choose', choice: 'tst:succeed:detective:0' }, a.id, () => 0);
  ok('03030：+2 技能值并完成检定', s.lastTest && s.lastTest.bonus === 2 && s.lastTest.success === true && a.discard.indexOf('03030') >= 0, s.lastTest && (s.lastTest.bonus + '/' + s.lastTest.total));
}
{
  const { s, a } = setup(['03030'], ['-4']);
  s.enemies[0].fight = 8;
  fight(s, a, () => 0);
  ok('03030：将失败时不出现窗口', !s.pendingChoice && !s.testFlow && a.hand.indexOf('03030') >= 0, s.pendingChoice && s.pendingChoice.id);
}
{
  const { s, a } = setup(['07161', '01010'], ['-4', '0', '+1']);
  const rng = seq([0, 0.4, 0.8]);
  fight(s, a, rng);
  ok('07161：检定开始时暂停', s.pendingChoice && s.pendingChoice.kind === 'testWindow' && s.pendingChoice.data.phase === 'start', s.pendingChoice && s.pendingChoice.id);
  E.act(s, { type: 'choose', choice: 'tst:start:detective:0' }, a.id, rng);
  ok('07161：打出后进入标记揭示窗口', s.pendingChoice && s.pendingChoice.data.phase === 'reroll' && s.testFlow && s.testFlow.cancelTokens === 2, s.pendingChoice && s.pendingChoice.data.phase);
  E.act(s, { type: 'choose', choice: 'tst:reroll' }, a.id, rng);
  ok('07161：第一次取消并重抽', s.pendingChoice && s.pendingChoice.data.phase === 'reroll' && s.testFlow.cancelTokens === 1, s.testFlow && s.testFlow.cancelTokens);
  E.act(s, { type: 'choose', choice: 'tst:reroll' }, a.id, rng);
  ok('07161：第二次取消并重抽后完成', !s.pendingChoice && s.lastTest && s.lastTest.token === '+1' && a.discard.indexOf('07161') >= 0, s.lastTest && s.lastTest.token);
}
{
  const { s: s0, a } = setup(['07161'], ['-4', '0', '+1']);
  let s = s0;
  s.locations.study.preMoveTest = { stat: 'agi', difficulty: 3 };
  const rng = seq([0, 0.4, 0.8]);
  const r = E.act(s, { type: 'move', to: 'hallway' }, a.id, rng);
  s = r.state || s;
  ok('07161：移动前置检定也开始窗口', s.pendingChoice && s.pendingChoice.data.phase === 'start', s.pendingChoice && s.pendingChoice.data.phase);
  const before = a.actions;
  E.act(s, { type: 'choose', choice: 'tst:start:detective:0' }, a.id, rng);
  E.act(s, { type: 'choose', choice: 'tst:reroll' }, a.id, rng);
  E.act(s, { type: 'choose', choice: 'tst:reroll' }, a.id, rng);
  ok('07161：移动只扣一次行动点并完成移动', a.actions === before && a.location === 'hallway' && a.discard.indexOf('07161') >= 0, a.actions + '/' + a.location);
}
{
  const { s, a } = setup(['07161', '01010'], ['-4', '0', '+1']);
  s.encounter.deck = [{ key: 'flow-enc', name: '检定遭遇', test: { stat: 'will', difficulty: 3, success: {}, fail: {} } }];
  s.encounter.discard = [];
  const rng = seq([0, 0.4, 0.8]);
  const r = E.act(s, { type: 'endTurn' }, a.id, rng);
  ok('07161：遭遇检定也开始窗口', s.pendingChoice && s.pendingChoice.data.phase === 'start' && s.pendingChoice.kind === 'testWindow', s.pendingChoice && s.pendingChoice.data.phase);
  E.act(s, { type: 'choose', choice: 'tst:start:detective:0' }, a.id, rng);
  E.act(s, { type: 'choose', choice: 'tst:reroll' }, a.id, rng);
  E.act(s, { type: 'choose', choice: 'tst:keep' }, a.id, rng);
  ok('07161：遭遇重抽后继续神话阶段', !s.pendingChoice && s.lastTest && s.phase === 'investigation', JSON.stringify({ phase: s.phase, pending: s.pendingChoice && s.pendingChoice.id, flow: s.testFlow && s.testFlow.step, last: s.lastTest, tail: (s.log || s.logs || []).slice(-4) }));
}
{
  const { s, a } = setup(['07160'], ['skull']);
  s.encounter.deck = [{ key: 'flow-enc2', name: '符号遭遇', test: { stat: 'will', difficulty: 3, success: {}, fail: {} } }];
  s.encounter.discard = [];
  E.act(s, { type: 'endTurn' }, a.id, () => 0);
  ok('07160：遭遇检定揭示符号后暂停', s.pendingChoice && s.pendingChoice.data.phase === 'token', s.pendingChoice && s.pendingChoice.data.phase);
  E.act(s, { type: 'choose', choice: 'tst:take:detective:0' }, a.id, () => 0);
  ok('07160：遭遇中打出后完成检定', !s.pendingChoice && s.lastTest && s.lastTest.token === 'skull' && s.phase === 'investigation', s.phase + '/' + (s.lastTest && s.lastTest.token));
}
{
  const { s, a } = setup(['07160'], ['skull']);
  s.enemies[0].fight = 2;
  s.enemies[0].health = 8;
  s.pendingChoice = {
    id: 'card-effect-test', inv: a.id, invName: a.name, q: '', options: [{ key: 'dat:e1', label: '检定靶子' }],
    data: { cardId: '60217', step: 'attackWithDiscardTarget', stat: 'combat', count: 0, bonusPer: 0, damagePer: 0 }
  };
  E.act(s, { type: 'choose', choice: 'dat:e1' }, a.id, () => 0);
  ok('07160：卡牌效果检定也能暂停', s.pendingChoice && s.pendingChoice.data.phase === 'token', s.pendingChoice && s.pendingChoice.data.phase);
  E.act(s, { type: 'choose', choice: 'tst:take:detective:0' }, a.id, () => 0);
  ok('07160：卡牌效果回调继续结算', !s.pendingChoice && s.lastTest && s.enemies[0].health === 7 && a.discard.indexOf('07160') >= 0, s.enemies[0].health);
}
{
  const { s, a } = setup(['07160'], ['skull']);
  const r = fight(s, a, () => 0);
  E.helpers.runTestQueue(s, 'will', 0, () => 0, { inv: a }, (ok) => { a.flags.queueTest = ok; });
  ok('检定队列：当前窗口未结束前入队', s.testQueue && s.testQueue.length === 1, s.testQueue && s.testQueue.length);
  E.act(s, { type: 'choose', choice: 'tst:take:detective:0' }, a.id, () => 0);
  ok('检定队列：当前检定结束后自动续算', !s.testQueue.length && a.flags.queueTest === true, a.flags.queueTest);
}
{
  const { s, a } = setup(['60528', '01010'], ['-4']);
  s.enemies[0].fight = 3;
  a.deck = ['01010'];
  fight(s, a, () => 0);
  ok('60528：检定将失败时暂停', s.pendingChoice && s.pendingChoice.kind === 'testWindow' && s.pendingChoice.data.phase === 'fail', s.pendingChoice && s.pendingChoice.data.phase);
  E.act(s, { type: 'choose', choice: 'tst:fail:detective:0' }, a.id, () => 0);
  ok('60528：+3 改为成功并抽 1 张', s.lastTest && s.lastTest.success === true && s.lastTest.bonus === 3 && a.discard.indexOf('60528') >= 0 && a.hand.length === 2, a.hand.length);
}
{
  const { s, a } = setup(['12082'], ['skull']);
  s.enemies[0].fight = 5;
  fight(s, a, () => 0);
  ok('12082：检定将失败时暂停', s.pendingChoice && s.pendingChoice.data.phase === 'fail', s.pendingChoice && s.pendingChoice.data.phase);
  E.act(s, { type: 'choose', choice: 'tst:fail:detective:0' }, a.id, () => 0);
  ok('12082：改为成功且等于难度，符号标记受 1 恐惧', s.lastTest && s.lastTest.success === true && s.lastTest.total === 5 && a.horror === 1 && a.discard.indexOf('12082') >= 0, JSON.stringify({ total: s.lastTest && s.lastTest.total, success: s.lastTest && s.lastTest.success, horror: a.horror, discard: a.discard }));
}
{
  const s0 = E.createInitial([], () => 0.4, { scenario: 'gathering', investigator: 'detective' });
  const a = s0.inv;
  s0.chaos = ['0'];
  s0.phase = 'investigation';
  a.resources = 8;
  a.actions = 3;
  a.hand = ['flashlight', '03030'];
  a.location = 'study';
  let s = E.act(s0, { type: 'play', index: 0 }, a.id, () => 0.4).state;
  s = E.act(s, { type: 'useAsset', index: 0 }, a.id, () => 0.4).state;
  ok('03030：手电筒检定也会在将成功时暂停', s.pendingChoice && s.pendingChoice.kind === 'testWindow' && s.pendingChoice.data.phase === 'succeed', s.pendingChoice && s.pendingChoice.data.phase);
  E.act(s, { type: 'choose', choice: 'tst:succeed:detective:0' }, a.id, () => 0.4);
  ok('03030：手电筒结算 +2 并发现线索', s.lastTest && s.lastTest.bonus === 3 && s.lastTest.success === true && s.locations.study.clues < 2 && a.discard.indexOf('03030') >= 0, JSON.stringify({ bonus: s.lastTest.bonus, clues: s.locations.study.clues }));
}

console.log('\n通过 ' + pass + ' / 失败 ' + fail);
process.exit(fail ? 1 : 0);



