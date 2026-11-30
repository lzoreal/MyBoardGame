/* 通用替代效果 / 嵌套触发 / 同事件结算优先级。 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + ' = ' + extra); }
}
function eq(name, got, want) { ok(name, JSON.stringify(got) === JSON.stringify(want), JSON.stringify(got) + ' want ' + JSON.stringify(want)); }
global.window = {};
['arkham.js','arkham-pilot-pack.js','arkham-official-cards.js','arkham-official-card-effects.js','arkham-official-scenario-cards.js','arkham-scenario-dsl.js','arkham-official-all.js','arkham-official-86001.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_86001', investigators: ['detective', 'scholar'] });
const inv = st.players[0];

console.log('== 钩子优先级 ==');
const hookOrder = [];
E.registerHook('testPriority', () => hookOrder.push('low'), { priority: 1 });
E.registerHook('testPriority', () => hookOrder.push('high'), { priority: 9 });
E.registerHook('testPriority', () => hookOrder.push('default'));
E.registerHook('testPriority', () => hookOrder.push('mid'), { priority: 5 });
E.runHooks('testPriority', st, {});
eq('高优先级先结算、同优先级按注册顺序', hookOrder, ['high', 'mid', 'low', 'default']);

console.log('== 钩子嵌套深度 ==');
let nested = 0;
E.registerHook('testNestedDepth', (state) => {
  nested += 1;
  E.runHooks('testNestedDepth', state, {});
});
E.runHooks('testNestedDepth', st, {});
eq('递归钩子在 8 层被截断', nested, 8);

console.log('== 钩子停止标记 ==');
const stopOrder = [];
E.registerHook('testStop', (state, payload) => { stopOrder.push('first'); payload.stopHooks = true; }, { priority: 9 });
E.registerHook('testStop', () => stopOrder.push('second'), { priority: 1 });
E.runHooks('testStop', st, {});
eq('stopHooks 真正中断后续钩子', stopOrder, ['first']);

console.log('== 替代结算顺序与消费 ==');
const replOrder = [];
E.registerReplacement('test:event', (state, ctx) => { replOrder.push('low'); ctx.amount = 2; }, { priority: 1 });
E.registerReplacement('test:event', (state, ctx) => { replOrder.push('high'); ctx.amount = 9; ctx.consumed = true; }, { priority: 9 });
const r1 = E.resolveReplacement(st, 'test:event', { amount: 5 });
eq('高优先级替代先执行并消费事件', [replOrder, r1.amount, !!r1.consumed], [['high'], 9, true]);

console.log('== 嵌套替代 ==');
const replDepth = [];
E.registerReplacement('test:depth', (state, ctx) => {
  replDepth.push(ctx.depth);
  if (ctx.depth < 4) E.resolveReplacement(state, 'test:depth', ctx);
  else ctx.prevented = true;
}, { priority: 3 });
const r2 = E.resolveReplacement(st, 'test:depth', { amount: 7 });
eq('嵌套替代记录每层 depth', replDepth, [1, 2, 3, 4]);
eq('最深层 prevent 后标记 prevented', [r2.depth, !!r2.prevented], [0, true]);

console.log('== 伤害替代接入 ==');
E.registerReplacement('damage', (state, ctx) => {
  if (ctx.kind !== 'damage') return false;
  ctx.amount = Math.max(0, ctx.amount - 2);
  return true;
}, { priority: 8 });
const before = inv.damage;
E.helpers.takeDamage(st, inv, 3, { direct: true });
eq('替代把 3 点伤害降为 1 点', inv.damage - before, 1);

E.registerReplacement('damage', (state, ctx) => { ctx.amount = 0; return true; }, { priority: 20 });
const before2 = inv.damage;
E.helpers.takeDamage(st, inv, 4, { direct: true });
eq('更高优先级替代可完全阻止', inv.damage - before2, 0);

console.log('== 恐惧替代接入 ==');
E.registerReplacement('horror', (state, ctx) => {
  if (ctx.kind !== 'horror') return false;
  ctx.amount = Math.max(0, ctx.amount - 1);
  return true;
}, { priority: 6 });
const beforeH = inv.horror;
E.helpers.takeHorror(st, inv, 2, { direct: true });
eq('恐惧替代把 2 点降为 1 点', inv.horror - beforeH, 1);

console.log('== 线索替代接入 ==');
E.registerReplacement('clue', (state, ctx) => {
  if (ctx.investigating) return false;
  ctx.amount += 1;
  return true;
}, { priority: 4 });
const beforeC = inv.clues;
E.helpers.gainClues(st, inv, 1);
eq('线索替代使 1 个变 2 个', inv.clues - beforeC, 2);

console.log('== 毁灭替代接入 ==');
E.registerReplacement('doom', (state, ctx) => { ctx.amount *= 2; return true; }, { priority: 7 });
const beforeD = st.agenda.doom;
E.helpers.addDoom(st, 1);
eq('毁灭替代使 1 个变 2 个', st.agenda.doom - beforeD, 2);

console.log('== 触发队列 ==');
const trig = [];
st._triggerQueue = [];
st.pendingChoice = null;
E.queueTrigger(st, () => trig.push('low'), { priority: 1, label: 'low' });
E.queueTrigger(st, () => trig.push('high'), { priority: 9, label: 'high' });
E.queueTrigger(st, () => trig.push('mid'), { priority: 5, label: 'mid' });
E.drainTriggers(st);
eq('触发按优先级降序结算', trig, ['high', 'mid', 'low']);
eq('队列清空', st._triggerQueue.length, 0);

console.log('== 触发队列上限 ==');
let count = 0;
st._triggerQueue = [];
st.pendingChoice = null;
for (let i = 0; i < 20; i++) E.queueTrigger(st, () => { count += 1; }, { priority: 0 });
E.drainTriggers(st, 5);
eq('单次最多结算 5 项', count, 5);
eq('剩余触发保留在队列', st._triggerQueue.length, 15);

console.log('== 同时触发的玩家排序 ==');
const order = [];
st._triggerQueue = [];
st.pendingChoice = null;
E.queueTrigger(st, () => order.push('A'), { priority: 9, label: 'A' });
E.queueTrigger(st, () => order.push('B'), { priority: 5, label: 'B' });
E.queueTrigger(st, () => order.push('C'), { priority: 1, label: 'C' });
const opened = E.openTriggerWindow(st, inv);
ok('多个触发时打开排序窗口', opened);
eq('窗口按优先级展示候选', st.pendingChoice.options.map((o) => o.label), ['A', 'B', 'C']);
eq('窗口类型为 triggerOrder', st.pendingChoice.kind, 'triggerOrder');
const cid = st.pendingChoice.options.find((o) => o.label === 'C').key;
let r = E.act(st, { type: 'choose', choice: cid }, inv.id, () => 0.2);
ok('玩家可选低优先级先结算', r.ok, r.msg);
eq('先结算 C', order, ['C']);
eq('剩余仍打开窗口', [st.pendingChoice && st.pendingChoice.kind, st.pendingChoice.options.length], ['triggerOrder', 2]);
const bid = st.pendingChoice.options.find((o) => o.label === 'B').key;
r = E.act(st, { type: 'choose', choice: bid }, inv.id, () => 0.2);
ok('第二项结算成功', r.ok, r.msg);
eq('选择顺序优先于 priority，最后自动清空', [order, st.pendingChoice, st._triggerQueue.length], [['C', 'B', 'A'], null, 0]);

console.log('== 排序中再入队 ==');
st._triggerQueue = [];
st.pendingChoice = null;
const nestedOrder = [];
E.queueTrigger(st, () => { nestedOrder.push('A'); E.queueTrigger(st, () => nestedOrder.push('C'), { label: 'C' }); }, { label: 'A' });
E.queueTrigger(st, () => nestedOrder.push('B'), { label: 'B' });
E.openTriggerWindow(st, inv);
const aid = st.pendingChoice.options.find((o) => o.label === 'A').key;
let nr = E.act(st, { type: 'choose', choice: aid }, inv.id, () => 0.2);
ok('结算 A 后重开窗口', nr.ok && st.pendingChoice && st.pendingChoice.kind === 'triggerOrder', nr.msg);
eq('新入队 C 进入同一窗口', st.pendingChoice.options.map((o) => o.label).sort(), ['B', 'C']);
const cid2 = st.pendingChoice.options.find((o) => o.label === 'C').key;
nr = E.act(st, { type: 'choose', choice: cid2 }, inv.id, () => 0.2);
ok('再选 C 成功', nr.ok, nr.msg);
eq('最后 B 自动结算', [nestedOrder, st.pendingChoice, st._triggerQueue.length], [['A', 'C', 'B'], null, 0]);

console.log('== 已有选择时不覆盖 ==');
st.pendingChoice = { id: 'other', options: [{ key: 'x', label: 'X' }] };
st._triggerQueue = [];
E.queueTrigger(st, () => {}, { label: 'A' });
E.queueTrigger(st, () => {}, { label: 'B' });
eq('已有 pendingChoice 时不开新窗口', E.openTriggerWindow(st, inv), false);
eq('原选择保留', st.pendingChoice.id, 'other');
st.pendingChoice = null;

console.log('\n== 结果 ==  ' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
