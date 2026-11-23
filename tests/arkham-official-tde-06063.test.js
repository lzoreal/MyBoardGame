/* The Dream-Eaters 06063 清醒噩梦 专项。 */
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
const newGame = (flags) => E.createInitial([], rng, { scenario: 'oa_06063', investigators: ['detective', 'scholar'], flags: flags || {} });
const SC = E.SCENARIOS.oa_06063;

console.log('\n06063 清醒噩梦');
ok('已注册', !!SC, true);
eq('章节顺序', SC.order, 2);
eq('8 个地点', Object.keys(SC.locations).length, 8);
eq('起点', SC.start, '06070');
eq('3 幕', SC.act.length, 3);
eq('3 张议程', SC.agenda.length, 3);
eq('议程终点 8 毁灭', SC.agenda[2].doom, 8);

let st = newGame();
eq('初始地点', st.players.map((p) => p.location).join(','), '06070,06070');
eq('候诊室 1 线索', st.locations['06070'].clues, 1);
eq('急救病房 1 线索', st.locations['06071'].clues, 1);
eq('实验疗法病房 2 线索', st.locations['06072'].clues, 2);
eq('档案室 2 线索', st.locations['06073'].clues, 2);
eq('梯井放在一边', st.locations['06074'].inPlay, false);
ok('地下室门放在一边', ['06075', '06076', '06077'].every((id) => !st.locations[id].inPlay), true);
eq('开局医生选择', st.pendingChoice && st.pendingChoice.id, 'tde-doctor-choice');
eq('伦道夫放在一边', st.storyAssets.some((a) => a.key === 's06079' && a.location === 'setAside'), true);

// 选择让医生留下。
E.act(st, { type: 'choose', choice: 'stay' }, st.inv.id, rng);
eq('医生留在病人身边', st.flags.tdeMaheswaranJoined, false);
eq('医生不在场', st.storyAssets.find((a) => a.key === 's06080').location, 'setAside');

// 议程 1 -> 2：蛛群入侵。
E.helpers.advanceAgenda(st);
eq('推进到议程 2', st.agenda.stage, 2);
eq('蛛群滋生袋 7 枚', st.infestBag.length, 7);
ok('至少一个蛛巢', Object.values(st.locations).some((l) => l.infested), true);
ok('遭遇牌库加入护工与爆发', st.encounter.deck.length >= 4, true);
ok('最高线索地点成为蛛巢', ['06072', '06073'].some((id) => st.locations[id].infested), true);

// 第一幕 4 线索推进。
st.players[0].clues = 4;
st.players[1].clues = 0;
const act1 = E.act(st, { type: 'advanceAct' }, st.players[0].id, rng);
ok('第一幕推进成功', act1.ok, act1.msg || '');
eq('第一幕推进到第二幕', st.act.stage, 2);
ok('地下室地点入场', ['06074', '06075', '06076', '06077'].every((id) => st.locations[id].inPlay), true);

// 进入地下室门，翻面为太平间。
st.players[0].location = '06075';
const beforeReveal = false;
SC.hooks.enterLocation(st, { from: '06074', to: st.locations['06075'], location: st.locations['06075'], inv: st.players[0], wasRevealed: beforeReveal });
eq('门翻面为太平间', st.locations['06075'].name, '太平间');
eq('太平间隐藏值 5', st.locations['06075'].shroud, 5);

// 私人病房谈判获得卡特。
st.players[0].location = '06077';
st.players[0].clues = 2;
Math.random = () => 0.01;
const ab = SC.locationAbilityFor(st, st.locations['06077'], st.players[0]);
ok('私人病房有谈判行动', !!ab, true);
const r = ab.use(st, st.players[0], st.locations['06077']);
ok('伦道夫加入', !!st.storyAssets.find((a) => a.key === 's06079' && a.controller), true);
Math.random = () => 0.1;
E.helpers.checkAct(st);
eq('控制卡特后推进到第三幕', st.act.stage, 3);

// 第三幕：弥合蛛巢。
st.players[0].clues = 2;
st.locations['06072'].infested = true;
st.locations['06072'].clues = 2;
st.players[0].location = '06072';
const seal = SC.locationAbilityFor(st, st.locations['06072'], st.players[0]);
ok('蛛巢有弥合行动', !!seal, true);
seal.use(st, st.players[0], st.locations['06072']);
eq('裂痕已弥合', st.locations['06072'].infested, false);
st.players[1].location = '06072';
Object.values(st.locations).forEach((l) => { l.infested = false; });
E.helpers.checkAct(st);
eq('所有蛛巢清除后进入结局', !!st.pendingResolution, true);
eq('医生留下对应 R3', st.pendingResolution && st.pendingResolution.choices.join(','), 'R3');
const res = E.act(st, { type: 'resolve', choice: 'R3' }, st.inv.id, rng);
eq('R3 结算成功', res.ok, true);
eq('章节结束', st.phase, 'ended');
eq('R3 胜利', st.resolution.result, 'win');

// 可疑护工不能攻击、交战时不能调查。
let st2 = newGame({ tdeMaheswaranJoined: false });
const e = E.helpers.spawnEnemy(st2, 'e06081', '06070');
e.engaged = true;
e.engagedWith = [st2.players[0].id];
const fight = E.act(st2, { type: 'fight', enemy: e.id }, st2.players[0].id, rng);
ok('可疑护工不能被攻击', fight.ok === false, fight.msg);
ok('交战时不能调查', !!SC.investigateBlocked(st2, st2.players[0], st2.locations['06070']), true);
eq('蛛巢中的堕落护工减伤', SC.modifyEnemyDamage(st2, st2.players[0], { cardId: '06082', location: '06072' }, 2), 2);
st2.locations['06072'].infested = true;
eq('蛛巢中的堕落护工减伤生效', SC.modifyEnemyDamage(st2, st2.players[0], { cardId: '06082', location: '06072' }, 2), 1);

// 议程 3 终点 -> R4。
st2.agenda.stage = 3;
st2.agenda.doom = 8;
st2.agenda.max = 8;
E.helpers.advanceAgenda(st2);
eq('议程终点生成 R4', st2.pendingResolution && st2.pendingResolution.choices.join(','), 'R4');

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
