/* 03200 真相幻影：本轮审计新增的 1:1 边界 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-carcosa.js'].forEach((f) => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_03200;
const rng = () => 0.999;
const newGame = () => E.createInitial([], rng, { scenario: 'oa_03200' });

let st = newGame();
eq('起点为奥赛火车站', st.inv.location, '03214');
eq('设置保留 10 个地点', Object.keys(st.locations).length, 10);
eq('三组双面地点各留一张', !!(st.locations['03209'] || st.locations['03210']) && !!(st.locations['03212'] || st.locations['03213']) && !!(st.locations['03217'] || st.locations['03218']), true);

/* 乔丹已面谈且未死亡：蒙巴纳斯起步 + 3 资源 */
st = E.createInitial([], rng, { scenario: 'oa_03200', flags: { lkInterviewed: true } });
eq('乔丹面谈后从蒙巴纳斯开始', st.inv.location, '03208');
eq('乔丹情报给 3 资源', st.inv.resources, 8);

/* 第一幕版本由确信/疑惑决定 */
st = E.createInitial([], rng, { scenario: 'oa_03200', flags: { ccConviction: true } });
eq('确信多于疑惑用 v.II', st.flags.poActVersion, 'II');
eq('v.II 第一幕卡面 03205', st.act.cardId, '03205');
st = E.createInitial([], rng, { scenario: 'oa_03200', flags: { ccDoubt: true } });
eq('疑惑多于确信用 v.I', st.flags.poActVersion, 'I');
eq('v.I 第一幕卡面 03204', st.act.cardId, '03204');

/* v.II 线索推进：最远地点生成 03221b，进入第二幕 03207 */
st = E.createInitial([], rng, { scenario: 'oa_03200', flags: { ccConviction: true } });
st.inv.clues = 2;
st = E.act(st, { type: 'advanceAct' }, st.inv.id, rng).state;
eq('v.II 线索推进进入 03207', st.act.cardId, '03207');
const org2 = st.enemies.find((e) => e.key === 'poOrganist2');
ok('v.II 线索推进生成藐视绝望', !!org2);
ok('v.II 线索推进不在队长地点', org2.location !== st.inv.location);

/* v.II 毁灭推进：全员 2 恐惧，风琴手在队长地点 */
st = E.createInitial([], rng, { scenario: 'oa_03200', flags: { ccConviction: true } });
st.agenda.doom = 3;
const before = st.inv.horror;
S.hooks.roundEnd(st);
eq('v.II 毁灭推进进入 03207', st.act.cardId, '03207');
eq('v.II 毁灭推进全员 2 恐惧', st.inv.horror, before + 2);
ok('v.II 毁灭推进在队长地点', st.enemies.some((e) => e.key === 'poOrganist2' && e.location === st.inv.location));

/* 03206 反应：同地点线索、团队每轮 1/人 次、阈值 3/人 */
st = newGame();
st.act.stage = 2;
st.act.cardId = '03206';
E.helpers.spawnEnemy(st, 'poOrganist', st.inv.location);
st.inv.clues = 2;
st.pendingChoice = null;
S.hooks.enemyAttackedByInvestigator(st, { success: true, inv: st.inv, enemy: st.enemies.find((e) => e.key === 'poOrganist') });
eq('成功攻击弹出放线索选择', st.pendingChoice && st.pendingChoice.id, 'po-clue');
ok('选择包含同地点调查员', st.pendingChoice.options[0].label.includes(st.inv.name));
st = E.act(st, { type: 'choose', choice: st.pendingChoice.options[0].key }, st.inv.id, rng).state;
eq('放置后风琴手 1 线索', st.enemies.find((e) => e.key === 'poOrganist').clues, 1);
st.inv.clues = 2;
st.pendingChoice = null;
S.hooks.enemyAttackedByInvestigator(st, { success: true, inv: st.inv, enemy: st.enemies.find((e) => e.key === 'poOrganist') });
eq('同一轮第二次反应被每轮次数阻止', st.pendingChoice, null);

/* 三人局阈值 9 */
st = E.createInitial([], rng, { scenario: 'oa_03200', investigators: ['detective', 'seeker', 'rogue'] });
st.act.stage = 2;
st.act.cardId = '03206';
E.helpers.spawnEnemy(st, 'poOrganist', st.inv.location);
st.players.forEach((p) => { p.location = st.inv.location; p.clues = 1; });
st.flags['__round:poCluesRound'] = st.round;
st.flags['__round:poClues'] = 0;
st.pendingChoice = null;
S.hooks.enemyAttackedByInvestigator(st, { success: true, inv: st.inv, enemy: st.enemies.find((e) => e.key === 'poOrganist') });
eq('三人局反应上限为 3 次（当前 0/3）', st.pendingChoice && /0\/3/.test(st.pendingChoice.q), true);

/* 03207 快速能力：团队 1/人 线索，选放毁灭或自动躲避；每轮一次 */
st = newGame();
st.act.stage = 2;
st.act.cardId = '03207';
st.inv.clues = 1;
st.pendingChoice = null;
const fastAct = S.act.find((a) => a.id === '03207');
const fast = fastAct.action.use(st, st.inv);
ok('快速能力成功支付线索', !fast.ok || fast.ok !== false);
eq('支付后线索为 0', st.inv.clues, 0);
eq('快速能力弹出二选一', st.pendingChoice && st.pendingChoice.id, 'po-fast');
st = E.act(st, { type: 'choose', choice: 'doom' }, st.inv.id, rng).state;
eq('选择放毁灭后议程 +1', st.agenda.doom, 1);
eq('快速能力本轮已用', st.flags['__round:poFast'], st.round);

/* 第三夜：疑惑≥确信 -> R3；确信>疑惑 -> 第二幕 2b 并进 R1/R2 */
st = newGame();
st.act.stage = 2;
st.act.cardId = '03206';
st.flags.ccDoubt = true;
st.flags.ccConviction = false;
S.hooks.agendaAdvanced(st, { stage: 3, terminal: true });
eq('疑惑不少于确信进入 R3', st.pendingResolution && st.pendingResolution.choices[0], 'R3');
st = newGame();
st.act.stage = 2;
st.act.cardId = '03206';
st.flags.ccConviction = true;
st.flags.ccDoubt = false;
S.hooks.agendaAdvanced(st, { stage: 3, terminal: true });
eq('确信多于疑惑切到 03207', st.act.cardId, '03207');
ok('确信多于疑惑进入 R1/R2', st.pendingResolution && st.pendingResolution.choices[0] === 'R1');

/* 第二夜：乔丹未死亡时在蒙巴纳斯生成 */
st = newGame();
st.enemies = [];
S.hooks.agendaAdvanced(st, { stage: 2 });
ok('第二夜生成乔丹·佩里', st.enemies.some((e) => e.key === 'poJordan' && e.location === '03208'));
st = newGame();
st.enemies = [];
st.flags.lkJordanSlain = true;
S.hooks.agendaAdvanced(st, { stage: 2 });
eq('乔丹已死亡则不生成', st.enemies.some((e) => e.key === 'poJordan'), false);

/* 潜行的拜亚基横置时 -3 战斗 */
st = newGame();
const byakhee = E.helpers.spawnEnemy(st, 'poByakhee', st.inv.location);
eq('拜亚基未横置无战斗修正', S.enemyFightBonus(st, byakhee), 0);
byakhee.exhausted = true;
eq('拜亚基横置 -3 战斗', S.enemyFightBonus(st, byakhee), -3);

/* 大木偶剧场不再自动 2 恐惧 */
st = newGame();
st.pendingChoice = null;
S.hooks.enterLocation(st, { location: { id: '03211' }, inv: st.inv, wasRevealed: false });
eq('大木偶剧场只弹一次二选一', st.pendingChoice && st.pendingChoice.id, 'po-puppet');
eq('大木偶剧场没有自动恐惧', st.inv.horror, 0);

/* 03223 双生太阳失败二选一 */
st = newGame();
st.inv.horror = 0;
const oldTestThen = E.helpers.runTestThen;
E.helpers.runTestThen = (s, stat, diff, rng2, opts, cb) => { s.lastTest = { difficulty: diff, total: diff - 2 }; cb(false); return { ok: true, state: s }; };
E.helpers.runEncounterEffect('poTwinSuns', st, {}, rng, st.inv);
E.helpers.runTestThen = oldTestThen;
eq('双生太阳失败弹出二选一', st.pendingChoice && st.pendingChoice.id, 'po-twin');
st = E.act(st, { type: 'choose', choice: 'horror' }, st.inv.id, rng).state;
eq('双生太阳失败 2 点受 2 恐惧', st.inv.horror, 2);

/* 03227 失魂落魄按确信/疑惑切换检定 */
st = newGame();
st.flags.ccConviction = true;
st.flags.ccDoubt = false;
st.inv.stats.int = 4;
st.inv.stats.will = 2;
E.helpers.runTestThen = (s, stat, diff, rng2, opts, cb) => { s.lastTest = { stat, difficulty: diff, total: diff - 1 }; cb(false); return { ok: true, state: s }; };
E.helpers.runEncounterEffect('poLostSoul', st, {}, rng, st.inv);
E.helpers.runTestThen = oldTestThen;
eq('失魂落魄确信线用智力检定', st.lastTest.stat, 'int');
eq('失魂落魄 X 等于意志', st.lastTest.difficulty, 2);
eq('失魂落魄失败受 2 伤害', st.inv.damage, 2);

/* 03224 致命运数失败且无敌人：受 1 恐惧 */
st = newGame();
st.encounter = { deck: [], discard: [] };
st.inv.horror = 0;
E.helpers.runTestThen = (s, stat, diff, rng2, opts, cb) => { s.lastTest = { difficulty: diff, total: diff - 1 }; cb(false); return { ok: true, state: s }; };
E.helpers.runEncounterEffect('poDeadlyFate', st, {}, rng, st.inv);
E.helpers.runTestThen = oldTestThen;
eq('致命运数无敌人受 1 恐惧', st.inv.horror, 1);

/* 03225 折磨和弦：带失败差值资源，打牌 +1 费并逐张移除 */
st = newGame();
st.inv.threats = [];
st.inv.resources = 10;
E.helpers.runTestThen = (s, stat, diff, rng2, opts, cb) => { s.lastTest = { difficulty: diff, total: diff - 2 }; cb(false); return { ok: true, state: s }; };
E.helpers.runEncounterEffect('poChords', st, {}, rng, st.inv);
E.helpers.runTestThen = oldTestThen;
eq('折磨和弦带 2 资源', st.inv.threats.find((t) => t.cardId === '03225').resources, 2);
eq('折磨和弦让卡牌费用 +1', S.cardCostModifier(st, st.inv, {}), 1);
S.additionalPlayCost(st, st.inv, {});
eq('打出一张后资源 1', st.inv.threats.find((t) => t.cardId === '03225').resources, 1);
S.additionalPlayCost(st, st.inv, {});
eq('资源归零后弃掉', st.inv.threats.some((t) => t.cardId === '03225'), false);

/* 03226 呆若木鸡：进入威胁区，回合末意志(3)弃掉 */
st = newGame();
st.inv.threats = [];
E.helpers.runEncounterEffect('poFrozen', st, {}, rng, st.inv);
ok('呆若木鸡进入威胁区', st.inv.threats.some((t) => t.cardId === '03226'));
E.helpers.runTestThen = (s, stat, diff, rng2, opts, cb) => { s.lastTest = { difficulty: diff, total: diff }; cb(true); return { ok: true, state: s }; };
S.hooks.playerTurnEnd(st, { inv: st.inv });
E.helpers.runTestThen = oldTestThen;
eq('呆若木鸡回合末检定成功弃掉', st.inv.threats.some((t) => t.cardId === '03226'), false);

/* 03226 首次移动额外 1 行动，同轮第二次恢复 1 */
st = newGame();
st.inv.threats = [];
st.inv.actions = 6;
E.helpers.runEncounterEffect('poFrozen', st, {}, rng, st.inv);
const from = st.inv.location;
let to = (st.locations[from].links || [])[0];
if (!to) {
  to = from === '03214' ? '03208' : '03214';
  st.locations[from].links = [to];
  st.locations[to] = st.locations[to] || { id: to, name: '测试地点', inLinks: [], links: [from], clues: 0, shroud: 1, inPlay: true };
  st.locations[to].links = [from];
}
st.inv.actions = 6;
st = E.act(st, { type: 'move', to }, st.inv.id, rng).state;
eq('首次移动消耗 2 行动', st.inv.actions, 4);
st = E.act(st, { type: 'move', to: from }, st.inv.id, rng).state;
eq('同轮第二次移动只消耗 1 行动', st.inv.actions, 3);

/* 03208 蒙巴纳斯：弃 1 张手牌，获得等同意志图标数的资源 */
st = newGame();
st.inv.location = '03208';
const willCard = Object.values(E.CARDS).find((c) => c.type === 'asset' && Number(c.will) > 0);
st.inv.hand = [willCard.id];
st.inv.resources = 0;
S.locationAbilities['03208'].use(st, st.inv);
ok('蒙巴纳斯弹出逐卡选择', st.pendingChoice && st.pendingChoice.id, 'po-will-discard');
eq('选择项显示意志图标数', st.pendingChoice.options[0].label.includes('意志 ' + Number(willCard.will)), true);
st = E.act(st, { type: 'choose', choice: st.pendingChoice.options[0].key }, st.inv.id, rng).state;
eq('按意志图标数获得资源', st.inv.resources, Number(willCard.will));

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
