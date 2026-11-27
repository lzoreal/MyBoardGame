/* 10704 欢迎来到毒堇谷（第一天序章）专项测试：Day 面地点、Codex 9–16、居民入场与 R1 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
function eq(name, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) { pass++; console.log('  ok   ' + name + ' = ' + a); }
  else { fail++; console.log('  FAIL ' + name + ' got=' + a + ' want=' + b); }
}
global.window = {};
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-all.js', 'arkham-official-fhv-prelude.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const sc = E.SCENARIOS.oa_10704;
const mk = () => E.createInitial([], () => 0.2, { scenario: 'oa_10704', investigators: ['detective', 'daisy'] });

console.log('== 元数据与开局 ==');
{
  eq('手工化标记', sc.fidelity, 'manual');
  eq('起始地点为十字路口', sc.start, 'oa_10704_10706a');
  eq('只使用 Day 面 8 个地点', Object.keys(sc.locations).length, 8);
  eq('序章没有遭遇牌库', sc.encounters.length, 0);
  eq('幕只有 1 幕', sc.act.length, 1);
  eq('议程只有 1 段', sc.agenda.length, 1);
  const st = mk();
  eq('两名调查员都在十字路口', st.players.map((p) => p.location), ['oa_10704_10706a', 'oa_10704_10706a']);
  eq('Day 面地点全部入场', Object.keys(st.locations).length, 8);
  eq('议程毁灭=调查员人数', st.agenda.doom, 2);
}
console.log('== 连接图标 ==');
{
  const st = mk();
  const bad = Object.values(st.locations).filter((l) => l.links.some((id) => !st.locations[id]));
  eq('所有连接都指向场上地点', bad.length, 0);
  ok('十字路口连接 5 个地点', st.locations.oa_10704_10706a.links.length === 5);
  ok('集会厅连接 2 个地点', st.locations.oa_10704_10712a.links.length === 2);
}
console.log('== Codex 9–16 ==');
{
  const st = mk();
  const inv = st.players[0];
  const codes = ['10705a', '10706a', '10707a', '10708a', '10709a', '10710a', '10711a', '10712a'];
  const names = ['里弗·霍桑', '西奥·彼得斯', '瑞秋妈妈', '莉亚·阿特伍德', '西蒙·阿特伍德', '朱迪思·帕克', '威廉·海姆洛克', '基甸·米兹拉'];
  const npcIds = ['10697', '10700', '10693', '10694', '10695', '10699', '10696', '10698'];
  codes.forEach((code, i) => {
    const l = st.locations['oa_10704_' + code];
    const act = sc.locationAbilitiesFor(st, l, inv).find((a) => /Codex/.test(a.label));
    ok('地点 ' + code + ' 有 Codex 行动', !!act);
    inv.resources = Math.max(inv.resources, 2);
    act.use(st, inv);
    if (st.pendingChoice) sc.hooks.choiceResolved(st, { id: st.pendingChoice.id, choice: 'draw' });
    ok('Codex 放入 ' + names[i], st.storyAssets.some((a) => a.cardId === npcIds[i]));
  });
  eq('8 个 Codex 全部完成', sc._fvCodexDone(st), 8);
  st.approachEnd = true;
  sc.hooks.roundEnd(st);
  eq('序章结束进入 R1', st.pendingResolution && st.pendingResolution.choices, ['R1']);
}
console.log('== Codex 14 免费入场 ==');
{
  const st = mk();
  const inv = st.players[0];
  inv.resources = 2;
  inv.deck.push('10137');
  const l = st.locations.oa_10704_10710a;
  const act = sc.locationAbilitiesFor(st, l, inv).find((a) => /Codex/.test(a.label));
  act.use(st, inv);
  const key = st.pendingChoice && st.pendingChoice.options[0] && st.pendingChoice.options[0].key;
  if (key && key !== 'skip') sc.hooks.choiceResolved(st, { id: st.pendingChoice.id, choice: key });
  ok('Codex 14 道具直接入场', (inv.assets || []).length > 0, JSON.stringify(inv.assets));
}
console.log('== Codex 16 盟友入手 ==');
{
  const st = mk();
  const inv = st.players[0];
  inv.deck.unshift('10041');
  const l = st.locations.oa_10704_10712a;
  const act = sc.locationAbilitiesFor(st, l, inv).find((a) => /Codex/.test(a.label));
  act.use(st, inv);
  const key = st.pendingChoice && st.pendingChoice.options[0] && st.pendingChoice.options[0].key;
  if (key && key !== 'skip') sc.hooks.choiceResolved(st, { id: st.pendingChoice.id, choice: key });
  ok('Codex 16 盟友加入手牌', (inv.hand || []).includes('10041'), JSON.stringify(inv.hand));
}
console.log('== Codex 一次性 ==');
{
  const st = mk();
  const inv = st.players[0];
  const l = st.locations.oa_10704_10705a;
  const act = sc.locationAbilitiesFor(st, l, inv).find((a) => /Codex/.test(a.label));
  act.use(st, inv);
  if (st.pendingChoice) sc.hooks.choiceResolved(st, { id: st.pendingChoice.id, choice: 'resource' });
  const second = sc.locationAbilitiesFor(st, l, inv).find((a) => /Codex/.test(a.label));
  eq('同一 Codex 不能重复', second.can(st), '本序章已解决过该 Codex');
  eq('记录已完成 1 个 Codex', sc._fvCodexDone(st), 1);
}
console.log('== 地点附加行动 ==');
{
  const st = mk();
  const inv = st.players[0];
  inv.damage = 1;
  const board = st.locations.oa_10704_10705a;
  const heal = sc.locationAbilitiesFor(st, board, inv).find((a) => /治愈/.test(a.label));
  heal.use(st, inv);
  eq('寄宿公寓治愈 1 点伤害', inv.damage, 0);
  eq('治愈每场一次', sc.locationAbilitiesFor(st, board, inv).find((a) => /治愈/.test(a.label)).use(st, inv).ok, false);
  const cross = st.locations.oa_10704_10706a;
  const mv = sc.locationAbilitiesFor(st, cross, inv).find((a) => /快速：移动/.test(a.label));
  eq('十字路口快速移动', mv.use(st, inv).ok !== false, true);
  ok('移动后离开十字路口', inv.location !== 'oa_10704_10706a');
}
console.log('\n结果: ' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exitCode = 1;
