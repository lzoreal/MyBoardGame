/* The Forgotten Age 04314《破碎永世》专项：彼界、时间口袋、遗物、附地、阵营与五个结局。 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const rng = () => 0.1;
const newGame = (flags, ids) => E.createInitial([], rng, { scenario: 'oa_04314', investigators: ids || ['detective', 'scholar'], flags: flags || {} });
const choose = (st, choice) => E.act(st, { type: 'choose', choice: choice }, (st.pendingChoice && st.pendingChoice.inv) || st.inv.id, rng);
const SC = () => E.SCENARIOS.oa_04314;

let st = newGame({ tfaYigFury: 0, tfaRelicMissing: true, tfaBraziersLit: true });
eq('04314 已注册', !!SC(), true);
eq('场景名', SC().name, '破碎永世');
eq('官方顺序：04277 → 04314', E.SCENARIOS.oa_04277.next, 'oa_04314');
eq('本章顺序 9 / 最终章', SC().order + ':' + (SC().next || ''), '9:');
eq('11 张地点', Object.keys(SC().locations).length, 11);
eq('开局枢纽在场', st.locations['04324'].inPlay, true);
eq('所有人在枢纽', st.players.every((p) => p.location === '04324'), true);
eq('首幕 04318 / 2 人 4 线索', st.act.cardId + ':' + st.act.clues, '04318:4');
eq('首议程 04315 / 6 毁灭', st.agenda.cardId + ':' + st.agenda.max, '04315:6');
eq('遭遇牌库 31 张', st.encounter.deck.length, 31);
eq('探索牌库 6 张', st.explorationDeck.length, 6);
eq('口袋开局放在一边', st.locations['04330'].inPlay, false);
eq('遗物附在时间口袋', (st.storyAssets.find((a) => a.key === 'saRelic') || {}).location, '04330');
eq('遗物无人控制', st.storyAssets.find((a) => a.key === 'saRelic').controller, null);
eq('伊克塔卡未敌视时不在场', (st.enemies || []).every((e) => e.cardId !== '04325'), true);

/* 未点灯 -2 起手。 */
st = newGame({ tfaBraziersLit: false });
eq('火盆未点燃：起手少 2 张', st.players[0].hand.length, 3);
st = newGame({ tfaBraziersLit: true });
eq('火盆点燃：起手 5 张', st.players[0].hand.length, 5);

/* 第一幕推进把口袋洗入探索牌库。 */
st = newGame({ tfaYigFury: 0 });
st.players.forEach((p, i) => { p.clues = 2; if (i) p.location = '04327'; });
E.act(st, { type: 'advanceAct' }, st.inv.id, rng);
eq('进入第二幕', st.act.cardId + ':' + st.act.stage, '04319:2');
eq('口袋进入探索牌库', st.explorationDeck.some((x) => x.id === '04330'), true);

/* 进入口袋推进第三幕，并洗入 6 张破碎地点。 */
st.locations['04330'].inPlay = true;
st.locations['04330'].revealed = true;
st.locations['04324'].links.push('04330');
st.locations['04330'].links = ['04324'];
E.act(st, { type: 'move', to: '04330' }, st.inv.id, rng);
eq('进入口袋后推进到第三幕', st.act.cardId + ':' + st.act.stage, '04320:3');
eq('6 张破碎地点进入探索牌库', ['04331', '04332', '04333', '04334', '04335', '04336'].every((id) => st.explorationDeck.some((x) => x.id === id)), true);
eq('遗物附在口袋上', st.storyAssets.find((a) => a.key === 'saRelic').location, '04330');

/* 取得遗物推进第四幕。 */
st.locations['04330'].clues = 0;
E.act(st, { type: 'locationAbility' }, st.inv.id, rng);
eq('取得遗物', st.storyAssets.find((a) => a.key === 'saRelic').controller, st.inv.id);
eq('控制遗物后推进到第四幕', st.act.cardId + ':' + st.act.stage, '04321:4');

/* 附一张破碎地点。 */
st.players.forEach((p) => { p.location = '04334'; });
st.locations['04334'].inPlay = true;
st.locations['04334'].revealed = true;
st.locations['04334'].clues = 0;
st.locations['04334'].links = ['04330'];
st.locations['04330'].inPlay = true;
st.locations['04330'].links.push('04334');
st.inv.stats.int = 8;
st.inv.stats.will = 8;
st.chaos = ['0'];
E.act(st, { type: 'actAbility' }, st.inv.id, rng);
eq('纳克特城附到遗物', (st.storyAssets.find((a) => a.key === 'saRelic').attached || []).some((a) => a.cardId === '04334'), true);
eq('附地后所有人移入口袋', st.players.every((p) => p.location === '04330'), true);
eq('纳克特城离场', st.locations['04334'].inPlay, false);

/* 达到 1 + 开局人数 -> 第四幕结局。 */
st.storyAssets.find((a) => a.key === 'saRelic').attached.push({ cardId: '04335', name: '瓦卢西亚', victory: 1 }, { cardId: '04332', name: '姆', victory: 1 });
E.helpers.advanceAct(st);
eq('第四幕弹出 R1', st.pendingResolution && st.pendingResolution.choices[0], 'R1');
st.pendingResolution = { choices: ['R1'] };
E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng);
eq('R1 永远封存遗物', st.flags.tfaSealedRelic, true);
eq('R1 附地胜利分计入经验', st.xpAwardOverride >= 2, true);
eq('R1 结束', st.phase, 'ended');

/* 「阻隔未来」（找到但未自行其道）默认版本。 */
st = newGame({ tfaRelicFound: true, tfaYigFury: 0 });
eq('找到遗物：主调查员持 04191（阻隔未来）', st.inv.hand.indexOf('04191') >= 0, true);
eq('找到遗物：无故事遗物', st.storyAssets.some((a) => a.key === 'saRelic'), false);
st.act.stage = 3;
st.flags.saRelicControlled = true;
E.helpers.advanceAct(st);
eq('第三幕推进到第四幕', st.act.stage, 4);
st.act.stage = 4;
E.helpers.advanceAct(st);
eq('阻隔未来 -> R1', st.pendingResolution && st.pendingResolution.choices[0], 'R1');

/* 「重夺过去」（找到且自行其道） -> R5。 */
st = newGame({ tfaRelicFound: true, tfaForgedOwnPath: true, tfaYigFury: 0 });
eq('自行其道：主调查员持 04303（重夺过去）', st.inv.hand.indexOf('04303') >= 0, true);
st.act.stage = 4;
E.helpers.advanceAct(st);
eq('重夺过去 -> R5', st.pendingResolution && st.pendingResolution.choices[0], 'R5');
E.act(st, { type: 'resolve', choice: 'R5' }, st.inv.id, rng);
eq('R5 逆转时间', st.flags.tfaTurnedBackTime, true);

/* 议程推进生成无形孽生。 */
st = newGame({ tfaYigFury: 0 });
E.helpers.advanceAgenda(st);
eq('议程 1 背面：无形孽生在枢纽', st.enemies.some((e) => e.cardId === '04337' && e.location === '04324'), true);
eq('无形孽生生命 10', st.enemies.find((e) => e.cardId === '04337').maxHealth, 10);

/* 议程 3 -> R4。 */
st = newGame({ tfaYigFury: 0 });
st.agenda.stage = 3;
st.agenda.doom = 12;
E.helpers.advanceAgenda(st);
eq('议程 3 弹出 R4', st.pendingResolution && st.pendingResolution.choices[0], 'R4');

/* 敌视阵营在第三幕背面生成。 */
st = newGame({ tfaIchtacaAgainst: true, tfaAlejandroAgainst: true });
eq('敌视伊克塔卡在一边', !!st.doyIchtaca, true);
eq('敌视亚历杭德罗在一边', !!st.doyAlejandro, true);
st.act.stage = 3;
st.flags.saRelicControlled = true;
E.helpers.advanceAct(st);
eq('第三幕背面生成伊克塔卡于枢纽', st.enemies.some((e) => e.cardId === '04325' && e.location === '04324'), true);
eq('第三幕背面生成亚历杭德罗于口袋', st.enemies.some((e) => e.cardId === '04326' && e.location === '04330'), true);

/* 谈判接受 -> 失乐园。 */
st = newGame({ tfaIchtacaAgainst: true });
st.enemies = [];
E.helpers.spawnEnemy(st, 'saIchtaca', st.inv.location);
st.inv.stats.int = 8;
st.chaos = ['0'];
E.act(st, { type: 'parley', enemy: st.enemies[0].id }, st.inv.id, rng);
eq('谈判成功弹出选择', st.pendingChoice && st.pendingChoice.id, 'sa_ichtaca_choice');
choose(st, 'sa_accept_ichtaca');
eq('接受伊克塔卡 -> 失乐园', st.flags.saAltAct + ':' + st.act.cardId, 'Paradise:04322');

/* 亚历杭德罗接受 -> 时间锁。 */
st = newGame({ tfaAlejandroAgainst: true });
st.enemies = [];
E.helpers.spawnEnemy(st, 'saAlejandro', st.inv.location);
st.inv.stats.int = 8;
st.chaos = ['0'];
E.act(st, { type: 'parley', enemy: st.enemies[0].id }, st.inv.id, rng);
choose(st, 'sa_accept_alejandro');
eq('接受亚历杭德罗 -> 时间锁', st.flags.saAltAct + ':' + st.act.cardId, 'Timelock:04323');

/* 带遗物调查员被击败 -> 立即推进到议程 3b（→ R4）。 */
st = newGame({ tfaRelicFound: true });
st.agenda.stage = 1;
st.inv.damage = st.inv.maxHealth;
E.helpers.takeDamage(st, st.inv, 0);
st.inv.defeated = true;
E.helpers.log(st, '测试强制');
SC().hooks.investigatorDefeated(st, { inv: st.inv });
eq('带遗物者被击败：议程 3b -> R4', st.pendingResolution && st.pendingResolution.choices[0], 'R4');

/* 遭遇。 */
st = newGame({ tfaYigFury: 0 });
st.locations['04327'].inPlay = true;
st.locations['04327'].revealed = true;
st.inv.stats.will = 0;
st.chaos = ['-8'];
E.helpers.runEncounterEffect('saShatteredAges', st, { id: '04339' }, rng, st.inv);
eq('破碎纪元失败：各地点 +1 线索', st.locations['04327'].clues, 4);
st.locations['04330'].inPlay = true;
st.locations['04330'].clues = 0;
E.helpers.runEncounterEffect('saBetweenWorlds', st, { id: '04340' }, rng, st.inv);
eq('世界之间生成临时的异界地点', st.locations['saBetween'].inPlay, true);
eq('世界之间把调查员移入', st.inv.location, 'saBetween');

/* 年代遗物：探索时结算的妖术洗回探索牌库而不是进弃牌堆。 */
st = newGame({ tfaRelicMissing: true });
const relic0 = st.storyAssets.find((a) => a.key === 'saRelic');
relic0.controller = st.inv.id;
st.explorationDeck = [];
st.encounter.discard = [{ key: '04339', id: '04339', name: '破碎纪元' }];
st.encounterCurrent = { key: '04339', id: '04339', name: '破碎纪元', traits: '妖术' };
SC().hooks.explore(st, { success: false, treachery: '04339' });
eq('遗物控制者：妖术离开遭遇弃牌堆', st.encounter.discard.some((c) => c.key === '04339'), false);
eq('遗物控制者：妖术回到探索牌库', st.explorationDeck.some((c) => c.kind === 'treachery' && c.id === '04339'), true);
st.encounter.discard = [{ key: '04339', id: '04339', name: '破碎纪元' }];
relic0.controller = null;
SC().hooks.explore(st, { success: false, treachery: '04339' });
eq('未控制遗物：妖术留在弃牌堆', st.encounter.discard.some((c) => c.key === '04339'), true);

/* 姆：首个符号为骷髅/信徒/石碑/旧日，额外揭示 1 个。 */
st.inv.location = '04332';
eq('姆：骷髅额外揭示', SC().revealAnotherToken(st, 'skull', st.inv), true);
eq('姆：信徒额外揭示', SC().revealAnotherToken(st, 'cultist', st.inv), true);
eq('姆：石碑额外揭示', SC().revealAnotherToken(st, 'tablet', st.inv), true);
eq('姆：古神印记额外揭示', SC().revealAnotherToken(st, 'elder', st.inv), true);
eq('姆：普通数值不额外揭示', SC().revealAnotherToken(st, '0', st.inv), false);
st.inv.location = '04324';
eq('离开姆：不额外揭示', SC().revealAnotherToken(st, 'skull', st.inv), false);

console.log(`\n04314 Shattered Aeons: ${pass} passed / ${fail} failed`);
process.exit(fail ? 1 : 0);
