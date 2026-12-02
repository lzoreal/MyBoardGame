/* 03240 苍白面具：本轮审计新增的 1:1 边界 */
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
const S = E.SCENARIOS.oa_03240;
const rng = () => 0.999;
const newGame = (flags) => E.createInitial([], rng, { scenario: 'oa_03240', flags: flags || {} });

let st = newGame();
eq('默认从地狱之门开始', st.inv.location, '03247');
eq('起始时无死亡鬼灵', st.enemies.some((e) => e.key === 'pmSpirit'), false);
eq('起始时无地下墓穴讲师', st.enemies.some((e) => e.key === 'pmTeacher'), false);
eq('牌库剩余 8 张', st.flags.pmDeck.length, 8);
eq('牌库底部 5 张含 03256/03257', st.flags.pmDeck.slice(-5).includes('03256') && st.flags.pmDeck.slice(-5).includes('03257'), true);

/* 在墓穴中醒来：随机非地狱之门起点 */
st = newGame({ pmAwokeInCatacombs: true });
ok('醒来线起点不是地狱之门', st.inv.location !== '03247');
eq('醒来线玩家在起始地点', st.players.every((p) => p.location === st.flags.pmStartId), true);
ok('起始地点已揭示', st.locations[st.flags.pmStartId].revealed);

/* 第一议程结束：死亡鬼灵在起始地点生成 */
st = newGame();
E.helpers.advanceAgenda(st);
eq('议程 2 为 12 毁灭', st.agenda.max, 12);
ok('死亡鬼灵在起始地点生成', st.enemies.some((e) => e.key === 'pmSpirit' && e.location === st.flags.pmStartId));

/* 第一幕后：石丸春子与苍白面具男子 */
st = newGame();
st.act.stage = 1;
E.helpers.advanceAct(st);
eq('进入第二幕', st.act.stage, 2);
ok('石丸春子在起始地点生成', st.enemies.some((e) => e.key === 'pmHaruko' && e.location === st.flags.pmStartId));
ok('苍白面具男子在暗影坟墓', st.enemies.some((e) => e.key === 'pmMask' && e.location === '03257'));

/* VIPs Slain：石丸春子不生成 */
st = newGame();
st.flags['VIPs Slain'] = true;
st.act.stage = 1;
E.helpers.advanceAct(st);
eq('VIPs Slain 后不生成石丸春子', st.enemies.some((e) => e.key === 'pmHaruko'), false);

/* 引领道路 03246：忽略堵塞通道的强制伤害与锁移动 */
st = newGame();
st.act.stage = 3;
st.act.cardId = '03246';
st.inv.damage = 0;
st.inv.moveLock = null;
S.hooks.enterLocation(st, { location: { id: '03256' }, inv: st.inv, wasRevealed: false });
eq('03246 下堵塞通道不造成伤害', st.inv.damage, 0);
eq('03246 下堵塞通道不锁移动', st.inv.moveLock, null);

/* 逃出生天 03245：最远地点塌陷，其中的人与敌人各受 2 伤害 */
st = newGame();
st.act.stage = 3;
st.act.cardId = '03245';
st.locations['03257'].inPlay = true;
st.locations['03257'].links = ['03256'];
st.locations['03256'].inPlay = true;
st.locations['03256'].links = ['03247', '03257'];
st.locations['03247'].links = ['03256'];
st.inv.location = '03257';
st.inv.damage = 0;
const victim = E.helpers.spawnEnemy(st, 'pmHost', '03257');
S.hooks.roundEnd(st);
ok('最远地点被移除', !st.locations['03257']);
eq('调查员被移到连接地点', st.inv.location, '03256');
eq('调查员受 2 伤害', st.inv.damage, 2);
eq('敌人被移到连接地点', victim.location, '03256');
eq('敌人受 2 伤害', victim.health, victim.maxHealth - 2);

/* 03260 墙中之眼按失败差值受恐惧 */
st = newGame();
st.inv.horror = 0;
const oldTestThen = E.helpers.runTestThen;
E.helpers.runTestThen = (s, stat, diff, rng2, opts, cb) => { s.lastTest = { difficulty: diff, total: diff - 2 }; cb(false); return { ok: true, state: s }; };
E.helpers.runEncounterEffect('pmEyes', st, {}, rng, st.inv);
E.helpers.runTestThen = oldTestThen;
eq('墙中之眼失败 2 点受 2 恐惧', st.inv.horror, 2);

/* 03261 身后暗影：威胁区、回合末弃资源或手牌 */
st = newGame();
st.inv.threats = [];
st.inv.hand = ['01020', '01021'];
E.helpers.runEncounterEffect('pmShadow', st, {}, rng, st.inv);
ok('身后暗影进入威胁区', st.inv.threats.some((t) => t.cardId === '03261'));
S.hooks.playerTurnEnd(st, { inv: st.inv });
eq('身后暗影回合末弹出选择', st.pendingChoice && st.pendingChoice.id, 'pm-shadow');
st = E.act(st, { type: 'choose', choice: 'hand' }, st.inv.id, rng).state;
eq('选择弃掉全部手牌', st.inv.hand.length, 0);
eq('身后暗影随后离场', st.inv.threats.some((t) => t.cardId === '03261'), false);

/* 03262 地下深坑：隐蔽 +1，轮末 3 伤害并弃掉 */
st = newGame();
const pitShroud = st.locations[st.inv.location].shroud;
st.inv.damage = 0;
E.helpers.runEncounterEffect('pmPit', st, {}, rng, st.inv);
eq('地下深坑使隐蔽 +1', st.locations[st.inv.location].shroud, pitShroud + 1);
S.hooks.roundEnd(st);
eq('地下深坑轮末 3 伤害', st.inv.damage, 3);
eq('地下深坑弃掉后隐蔽恢复', st.locations[st.inv.location].shroud, pitShroud);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
