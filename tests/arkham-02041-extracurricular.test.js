/* 02041《课外活动》1:1 专项：混乱标记、手牌上限、全場毁灭、爵士谈判、炼金试剂。 */
const path = require('path');

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-dunwich.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const rng = () => 0.999;
const newGame = (opts) => E.createInitial([], rng, Object.assign({ scenario: 'oa_02041' }, opts || {}));
const ex = E.SCENARIOS.oa_02041;

/* 02041 场景卡：简单/普通与困难/专家两套混乱标记 */
let st = newGame();
eq('普通骷髅 -1', E.helpers.tokenMod(st, 'skull', st.inv), -1);
st.difficulty = 'hard';
eq('专家骷髅 -2', E.helpers.tokenMod(st, 'skull', st.inv), -2);
st.difficulty = 'standard';
st.inv.discard = [];
eq('弃牌堆 0 时邪教徒 -1', E.helpers.tokenMod(st, 'cultist', st.inv), -1);
st.inv.discard = Array.from({ length: 10 }, (_, i) => 'x' + i);
eq('弃牌堆≥10 时邪教徒 -3', E.helpers.tokenMod(st, 'cultist', st.inv), -3);
st.difficulty = 'expert';
eq('专家弃牌堆≥10 时邪教徒 -5', E.helpers.tokenMod(st, 'cultist', st.inv), -5);

/* 长老印记：弃牌库顶 2/3 张，X 为总印刷费用 */
st = newGame();
const costly = Object.keys(E.CARDS).find((id) => Number((E.CARDS[id] || {}).cost) > 0);
ok('找到有印刷费用的玩家卡', !!costly, costly);
const cost = Number(E.CARDS[costly].cost);
st.inv.deck = ['tail', costly, costly];
st.inv.discard = [];
eq('长老印记弃 2 张并按费用减 X', E.helpers.tokenMod(st, 'elder_thing', st.inv), -cost * 2);
eq('长老印记弃牌数量', st.inv.discard.length, 2);
st.difficulty = 'hard';
st.inv.deck = ['tail', costly, costly, costly];
st.inv.discard = [];
eq('专家长老印记弃 3 张', E.helpers.tokenMod(st, 'elder_thing', st.inv), -cost * 3);
eq('专家长老印记弃牌数量', st.inv.discard.length, 3);

/* 骷髅失败弃牌 */
st = newGame();
st.inv.deck = ['a', 'b', 'c', 'd', 'e'];
st.inv.discard = [];
ex.hooks.testResolved(st, { inv: st.inv, token: 'skull', success: false });
eq('普通骷髅失败弃 3 张', st.inv.discard.length, 3);
st.difficulty = 'hard';
st.inv.deck = ['a', 'b', 'c', 'd', 'e'];
st.inv.discard = [];
ex.hooks.testResolved(st, { inv: st.inv, token: 'skull', success: false });
eq('专家骷髅失败弃 5 张', st.inv.discard.length, 5);

/* 02043：补给阶段手牌上限 -3 */
st = newGame();
eq('议程 1 手牌上限 8', ex.handLimitFor(st, st.inv), 8);
st.agenda.stage = 2;
eq('议程 2 手牌上限 5', ex.handLimitFor(st, st.inv), 5);
st.inv.hand = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8'];
st.inv.deck = ['d1', 'd2', 'd3'];
st.inv.discard = [];
st.inv.actions = 3;
st = E.act(st, { type: 'endTurn' }, st.inv.id, rng).state;
eq('补给阶段实际弃到 5 张', st.inv.hand.length, 5);
st.agenda.stage = 3;
eq('议程 3 恢复 8', ex.handLimitFor(st, st.inv), 8);

/* 02044：阈值时移除场上所有毁灭，而不是只清议程 */
st = newGame();
st.flags.jazz = true;
st.act.stage = 2;
st = E.act(st, { type: 'advanceAct' }, st.inv.id, rng).state;
const boss = st.enemies.find((e) => e.key === 'dwlExperiment');
st.agenda.stage = 3;
st.locations['02048'].doom = 2;
st.locations['02057'].doom = 1;
boss.doom = 3;
st.agenda.doom = st.agenda.max - 1;
st.inv.actions = 3;
st = E.act(st, { type: 'endTurn' }, st.inv.id, rng).state;
eq('议程毁灭清空', st.agenda.doom, 0);
eq('地点毁灭清空', st.locations['02048'].doom + st.locations['02057'].doom, 0);
eq('敌人毁灭清空', boss.doom, 0);

/* 02060：爵士显现后不由玩家控制，谈判成功才控制 */
st = newGame();
E.helpers.runEncounterEffect('jazzAlly', st, { key: 'dwl_jazz' }, rng, st.inv);
const jazz = st.storyAssets.find((a) => a.key === 'jazz');
ok('爵士已入场', !!jazz);
eq('爵士尚未被控制', jazz.controller, null);
eq('显现不设置控制标记', !!st.flags.jazz, false);
st.inv.actions = 3;
st.inv.stats.int = 6;
st = E.act(st, { type: 'storyAbility', key: 'jazz' }, st.inv.id, rng).state;
eq('谈判成功后控制爵士', st.storyAssets.find((a) => a.key === 'jazz').controller, st.inv.id);
eq('控制爵士后设置解锁标记', !!st.flags.jazz, true);

/* 02046 背面：完成百赌百胜才把炼金试剂放炼金实验室底下；第一场则移出游戏 */
let first = newGame();
first.flags.jazz = true;
first.act.stage = 2;
first = E.act(first, { type: 'advanceAct' }, first.inv.id, rng).state;
ok('第一场冒险不生成炼金试剂', !first.storyAssets.some((a) => a.key === '02059'));

let second = newGame();
second.flags.jazz = true;
second.flags['completed:02062'] = true;
second.act.stage = 2;
second = E.act(second, { type: 'advanceAct' }, second.inv.id, rng).state;
const reagent = second.storyAssets.find((a) => a.key === '02059');
ok('完成百赌百胜后炼金试剂入场', !!reagent);
eq('炼金试剂在炼金实验室底下', reagent && reagent.location, '02057');
eq('炼金试剂处于底下状态', reagent && reagent.under, true);

/* 02057：调查成功不发现线索，改为拿取炼金试剂 */
second.inv.location = '02057';
second.inv.clues = 0;
second.inv.actions = 3;
second.inv.stats.int = 9;
second = E.act(second, { type: 'investigate' }, second.inv.id, rng).state;
const taken = second.storyAssets.find((a) => a.key === '02059');
eq('炼金试剂被拿取', taken && taken.controller, second.inv.id);
eq('拿取后不再处于底下', taken && taken.under, false);
eq('调查炼金实验室不发现线索', second.inv.clues, 0);

/* 02059：用智力攻击实验体，+6 伤害，成功后试剂移出游戏 */
const exp = second.enemies.find((e) => e.key === 'dwlExperiment');
exp.health = 10;
second.inv.actions = 3;
second.inv.stats.int = 9;
second = E.act(second, { type: 'storyAbility', key: '02059' }, second.inv.id, rng).state;
eq('炼金试剂对实验体造成 7 点伤害', exp.health, 3);
ok('攻击成功后炼金试剂移出游戏', !second.storyAssets.some((a) => a.key === '02059'));

/* 02042 背面：战役顺序只决定 2a/2b 标识，炼金试剂差异在 02046 背面 */
let branch = newGame();
branch.flags['completed:02062'] = true;
ex.hooks.agendaAdvanced(branch, { stage: 2 });
eq('完成百赌百胜走密谋 2b', !!branch.flags.act2b, true);
branch = newGame();
ex.hooks.agendaAdvanced(branch, { stage: 2 });
eq('第一场冒险走密谋 2a', !!branch.flags.act2a, true);

/* 02043 背面：宿舍已在场时不能重新 place 成未揭示 */
let ag = newGame();
ag.locations['02052'].inPlay = true;
ag.locations['02052'].revealed = true;
ex.hooks.agendaAdvanced(ag, { stage: 3 });
eq('宿舍已在场时保持揭示', ag.locations['02052'].revealed, true);

/* 02046 背面：炼金实验室已在场时不能重新 place 成未揭示 */
let lab = newGame();
lab.flags.jazz = true;
lab.act.stage = 2;
lab.locations['02057'].inPlay = true;
lab.locations['02057'].revealed = true;
lab = E.act(lab, { type: 'advanceAct' }, lab.inv.id, rng).state;
eq('炼金实验室已在场时保持揭示', lab.locations['02057'].revealed, true);

/* 02048 官方 [action] 撤退由通用撤退覆盖，不再另挂地点能力 */
eq('大学广场仍可撤退', ex.resignAt && ex.resignAt.indexOf('02048') >= 0, true);

console.log('\n通过 ' + pass + '，失败 ' + fail);
if (fail) process.exit(1);
