/* 检定交互栈：开始反应 → 取消重抽 → 标记窗口额外投入/取回 → 失败改写 → 成功改写 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + ' = ' + extra); }
}
global.window = {};
['arkham.js', 'arkham-official-cards.js', 'arkham-official-card-effects.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const C = E.CARDS;
const willSkill = Object.keys(C).find((id) => C[id] && C[id].type === 'skill'
  && C[id].icons && Number(C[id].icons.will) > 0 && Number(C[id].cost) <= 1) || '01020';

function setup(hand, chaos, resources) {
  const st = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  const p = st.players[0];
  p.hand = hand.slice();
  p.discard = [];
  p.deck = ['01020'];
  p.resources = resources == null ? 2 : resources;
  st.players.forEach((x) => { if (x !== p) x.location = p.location; });
  st.chaos = chaos;
  return { st: st, p: p };
}

function pickOption(st, p, prefix, text) {
  const pc = st.pendingChoice;
  if (!pc) return null;
  const opt = pc.options.find((o) => String(o.key).indexOf(prefix) === 0
    && (!text || String(o.label || '').indexOf(text) >= 0));
  if (!opt) return null;
  E.act(st, { type: 'choose', choice: opt.key }, p.id, () => 0.2);
  return opt;
}

function run(st, p, stat, diff) {
  let done = 0;
  const res = H.runTestThen(st, stat, diff, () => 0.2, { inv: p }, (success) => {
    done++;
    return { success: success };
  });
  return { res: res, done: done };
}

console.log('== 开始反应 → 取消重抽 ==');
{
  let seq = 0;
  const { st, p } = setup(['07161'], ['skull', '+1'], 3);
  const rng = () => (seq++ === 0 ? 0 : 0.6);
  let done = 0;
  const res = H.runTestThen(st, 'will', 2, rng, { inv: p }, (success) => {
    done++;
    return { success: success };
  });
  ok('检定开始弹出反应窗口', !!st.pendingChoice && st.pendingChoice.data
    && st.pendingChoice.data.phase === 'start', st.pendingChoice && st.pendingChoice.id);
  const startOpt = pickOption(st, p, 'tst:start:', '事不过三');
  ok('打出《事不过三》', !!startOpt && p.discard.indexOf('07161') >= 0);
  ok('获得 2 次取消重抽', st.testFlow && st.testFlow.cancelTokens === 2, st.testFlow && st.testFlow.cancelTokens);
  ok('进入取消重抽窗口', !!st.pendingChoice && st.pendingChoice.data
    && st.pendingChoice.data.phase === 'reroll', st.pendingChoice && st.pendingChoice.id);
  const tokBefore = st.testFlow.token;
  pickOption(st, p, 'tst:reroll', '取消并重抽');
  ok('重抽后标记改变且次数减 1', st.testFlow.token !== tokBefore && st.testFlow.cancelTokens === 1,
    tokBefore + ' -> ' + st.testFlow.token + ' / 剩 ' + st.testFlow.cancelTokens);
  if (st.pendingChoice && st.pendingChoice.data && st.pendingChoice.data.phase === 'reroll') {
    pickOption(st, p, 'tst:keep', '保留');
  }
  ok('检定正常结算完成', done === 1 && !st.testFlow && st.lastTest && st.lastTest.success === true,
    st.lastTest && st.lastTest.success);
}

console.log('== 标记窗口：取回额外投入 ==');
{
  const { st, p } = setup([willSkill, '07160'], ['skull'], 2);
  let done = 0;
  H.runTestThen(st, 'will', 2, () => 0.2, { inv: p, commit: [0] }, (success) => {
    done++;
    return { success: success };
  });
  ok('额外投入卡牌离开手牌', p.hand.indexOf(willSkill) < 0 && p.discard.indexOf(willSkill) >= 0, p.hand.join(','));
  ok('标记窗口提供取回选项', !!st.pendingChoice && st.pendingChoice.options.some((o) => /^tst:return:/.test(o.key)));
  pickOption(st, p, 'tst:return:');
  ok('取回后卡牌回到手牌', p.hand.indexOf(willSkill) >= 0 && p.discard.indexOf(willSkill) < 0, p.hand.join(','));
  ok('取回后投入加值清零', st.lastTest && st.lastTest.commit.length === 0, st.lastTest && st.lastTest.commit.join(','));
  ok('取回后检定仍完成', done === 1 && st.lastTest, done);
}

console.log('== 失败窗口：12082 改为难度值成功 ==');
{
  const { st, p } = setup(['12082'], ['-4'], 3);
  let done = 0;
  H.runTestThen(st, 'will', 10, () => 0.2, { inv: p }, (success) => {
    done++;
    return { success: success };
  });
  ok('失败窗口弹出', !!st.pendingChoice && st.pendingChoice.data && st.pendingChoice.data.phase === 'fail',
    st.pendingChoice && st.pendingChoice.id);
  pickOption(st, p, 'tst:fail:', '苦苦支撑');
  ok('《苦苦支撑》离开手牌并付费', p.hand.length === 0 && p.resources === 2 && p.discard.indexOf('12082') >= 0,
    p.resources);
  ok('检定改为等于难度成功', done === 1 && st.lastTest.success === true
    && st.lastTest.total === st.lastTest.difficulty, st.lastTest.total + '/' + st.lastTest.difficulty);
}

console.log('== 失败窗口：60528 获得 +3 并抽牌 ==');
{
  const { st, p } = setup(['60528'], ['-4'], 2);
  let done = 0;
  H.runTestThen(st, 'will', 10, () => 0.2, { inv: p }, (success) => {
    done++;
    return { success: success };
  });
  pickOption(st, p, 'tst:fail:', '运气好');
  ok('《运气好！》使用后抽 1 张', p.hand.length === 1 && p.hand[0] === '01020' && p.discard.indexOf('60528') >= 0,
    p.hand.join(','));
  ok('检定获得 +3', done === 1 && st.lastTest.bonus >= 3, st.lastTest && st.lastTest.bonus);
}

console.log('== 成功窗口：03030 获得 +2 ==');
{
  const { st, p } = setup(['03030'], ['+1'], 2);
  let done = 0;
  H.runTestThen(st, 'will', 2, () => 0.2, { inv: p }, (success) => {
    done++;
    return { success: success };
  });
  ok('成功窗口弹出', !!st.pendingChoice && st.pendingChoice.data && st.pendingChoice.data.phase === 'succeed',
    st.pendingChoice && st.pendingChoice.id);
  pickOption(st, p, 'tst:succeed:', '艺高胆大');
  ok('《艺高胆大》获得 +2', done === 1 && st.lastTest.bonus === 2 && st.lastTest.success === true,
    st.lastTest && st.lastTest.bonus);
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
