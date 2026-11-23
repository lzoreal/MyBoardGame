/* The Dream-Eaters 06039 梦境门外 专项。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra != null ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra != null ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const rng = () => 0.1;
const newGame = (ids) => E.createInitial([], rng, { scenario: 'oa_06039', investigators: ids || ['detective', 'scholar'], flags: {} });
const SC = E.SCENARIOS.oa_06039;

console.log('\n06039 梦境门外');
ok('已注册', !!SC, true);
eq('章节顺序', SC.order, 1);
eq('12 个地点', Object.keys(SC.locations).length, 12);
eq('起点', SC.start, '06045');
eq('4 幕', SC.act.length, 4);
eq('1 张议程', SC.agenda.length, 1);
eq('议程 19 毁灭', SC.agenda[0].doom, 19);
eq('下一章', SC.next, 'oa_06063');

let st = newGame();
eq('初始地点', st.players.map((p) => p.location).join(','), '06045,06045');
eq('七十级台阶 1 线索', st.locations['06045'].clues, 1);
eq('火焰洞穴 0 线索', st.locations['06046'].clues, 0);
eq('初始遭遇牌库为空', st.encounter.deck.length, 0);
eq('火焰洞穴已入场但未揭示', st.locations['06046'].inPlay + '/' + st.locations['06046'].revealed, 'true/false');
eq('魔幻小路尚未入场', st.locations['06049'].inPlay, false);
eq('魔幻森林全部放在一边', FOREST_OK(st), true);
function FOREST_OK(s) { return ['06050', '06051', '06052', '06053', '06054', '06055', '06056'].every((id) => s.locations[id].inPlay === false); }

eq('未清线索不能进火焰洞穴', SC.hooks.moveAllowed(st, st.players[0], st.locations['06045'], st.locations['06046']), false);
st.locations['06045'].clues = 0;
eq('清线索后可进火焰洞穴', SC.hooks.moveAllowed(st, st.players[0], st.locations['06045'], st.locations['06046']), true);
eq('楼梯底部仍需七百级台阶线索', SC.hooks.moveAllowed(st, st.players[0], st.locations['06047'], st.locations['06048']), false);
st.locations['06047'].clues = 0;
eq('七百级台阶清线索后可进楼梯底部', SC.hooks.moveAllowed(st, st.players[0], st.locations['06047'], st.locations['06048']), true);

// 直接进入火焰洞穴，触发第一幕推进。
st.players[0].location = '06046';
st.locations['06046'].revealed = true;
E.helpers.checkAct(st);
eq('进入火焰洞穴推进到第二幕', st.act.stage, 2);
eq('纳什特入场', !!st.enemies.find((e) => e.cardId === '06058'), true);
eq('卡曼塔入场', !!st.enemies.find((e) => e.cardId === '06057'), true);
eq('守门人在火焰洞穴', st.enemies.filter((e) => e.cardId === '06057' || e.cardId === '06058').every((e) => e.location === '06046'), true);
eq('混乱袋加入骷髅', st.chaos.filter((x) => x === 'skull').length >= 1, true);

// 谈判成功：固定随机数让检定通过。
const oldRandom = Math.random;
Math.random = () => 0.01;
const k = st.enemies.find((e) => e.cardId === '06057');
const r = SC.parleyFor(st, st.players[0], k);
eq('谈判返回成功', !!r && r.ok, true);
eq('卡曼塔离场', !!st.enemies.find((e) => e.cardId === '06057' && e.health > 0), false);
eq('卡曼塔故事卡进胜利区', st.victoryDisplay.some((x) => x.id === '06057b'), true);
const n = st.enemies.find((e) => e.cardId === '06058');
SC.parleyFor(st, st.players[0], n);
Math.random = oldRandom;
eq('两名守门人都离场', st.enemies.filter((e) => (e.cardId === '06057' || e.cardId === '06058') && e.health > 0).length, 0);
eq('第二幕目标达成后推进到第三幕', st.act.stage >= 3, true);
eq('第三幕放置魔幻小路', st.locations['06049'].inPlay, true);
eq('第三幕放置七百级台阶', st.locations['06047'].inPlay, true);

// 两名调查员都到魔幻小路，推进到第四幕并随机铺 6 个森林。
st.players.forEach((p) => { p.location = '06049'; });
st.locations['06049'].revealed = true;
E.helpers.checkAct(st);
eq('第三幕推进到第四幕', st.act.stage, 4);
eq('第四幕需要 5 线索', st.act.clues, 5);
eq('6 个魔幻森林入场', ['06050', '06051', '06052', '06053', '06054', '06055', '06056'].filter((id) => st.locations[id] && st.locations[id].inPlay).length, 6);
eq('台阶地点移出游戏', ['06045', '06046', '06047', '06048'].every((id) => !st.locations[id] || st.locations[id].inPlay === false), true);
eq('遭遇牌库 4 张', st.encounter.deck.length, 4);
eq('魔幻小路 5 线索门槛', st.act.groupAt, '06049');

// 进入森林记录偏离道路。
st.players[0].location = '06050';
st.flags.tdeDreamersOffPath = false;
E.helpers.runScenarioHook(st, 'enterLocation', { to: st.locations['06050'], location: st.locations['06050'], inv: st.players[0], wasRevealed: false });
eq('进入森林记录偏离道路', st.flags.tdeDreamersOffPath, true);

// 议程失败：幸存者被击败并获得创伤。
st.players.forEach((p) => { p.defeated = false; p.trauma = { physical: 0, mental: 0 }; });
Math.random = () => 0.99;
E.helpers.advanceAgenda(st);
eq('议程终点生成结局', st.pendingResolution && st.pendingResolution.choices[0], 'A1');
eq('失败时调查员被击败', st.players.every((p) => p.defeated), true);
eq('失败时留下创伤', st.players.every((p) => (p.trauma.physical || 0) + (p.trauma.mental || 0) >= 1), true);
Math.random = oldRandom;

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
