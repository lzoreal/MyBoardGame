/* 通用多选：pendingChoice.multi + choices 数组一次提交。 */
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
const S = E.SCENARIOS.oa_86001;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_86001', investigators: ['detective', 'scholar'] });
let seen = null;
const base = S.hooks.choiceResolved;
S.hooks.choiceResolved = function (state, ctx) {
  if (ctx && ctx.id === 'testMulti') { seen = ctx; return; }
  if (base) base(state, ctx);
};
function setMulti(multi) {
  st.pendingChoice = {
    id: 'testMulti', inv: st.players[0].id, invName: st.players[0].name, title: '多选测试',
    text: '选择若干项。', multi: multi,
    options: [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }, { key: 'c', label: 'C' }]
  };
}
const pick = (choices, pid) => E.act(st, { type: 'choose', choices: choices }, pid || st.players[0].id, () => 0.2);

console.log('== 合法多选 ==');
setMulti({ min: 1, max: 3 });
let r = pick(['b', 'a']);
ok('一次提交两项成功', r.ok, r.msg);
eq('回调收到完整 choices', seen && seen.choices, ['b', 'a']);
eq('兼容 choice 字段', seen && seen.choice, ['b', 'a']);
eq('清空 pendingChoice', st.pendingChoice, null);

console.log('== 去重与边界 ==');
setMulti({ min: 2, max: 3 });
r = pick(['a', 'a']);
eq('重复项先去重后不足下限', [r.ok, r.msg], [false, '请选择 2–3 项']);
eq('失败时保留 pendingChoice', st.pendingChoice && st.pendingChoice.id, 'testMulti');
r = pick(['a', 'b']);
ok('去重后达到下限', r.ok, r.msg);

console.log('== 非法项 ==');
setMulti({ min: 1, max: 2 });
r = pick(['z']);
eq('未知选项被拒绝', [r.ok, r.msg], [false, '选择无效']);
eq('失败时仍可继续选择', st.pendingChoice && st.pendingChoice.id, 'testMulti');

console.log('== min=max ==');
setMulti({ min: 2, max: 2 });
r = pick(['a']);
eq('少于固定数量被拒绝', [r.ok, r.msg], [false, '请选择 2 项']);
r = pick(['a', 'c', 'b']);
eq('多于固定数量被拒绝', [r.ok, r.msg], [false, '请选择 2 项']);
r = pick(['a', 'c']);
ok('固定数量提交成功', r.ok, r.msg);

console.log('\nRESULT ' + pass + ' pass / ' + fail + ' fail');
process.exit(fail ? 1 : 0);
