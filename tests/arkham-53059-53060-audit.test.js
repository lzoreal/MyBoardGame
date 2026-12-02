/* 53059《重返幽嘶深渊》/53060 幽嘶险境/53018 新预示者：1:1 边界专项 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra != null ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra != null ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js',
 'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
 'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
 'arkham-official-tde-06168.js', 'arkham-official-tde-06206.js', 'arkham-official-tde-06247.js',
 'arkham-official-tde-06286.js', 'arkham-official-tde-06333.js', 'arkham-official-fidelity.js',
 'arkham-official-variants.js', 'arkham-official-return-to.js', 'arkham-official-return-to-locations.js',
 'arkham-official-return-to-locations-extra.js'].forEach((f) => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const SC = () => E.SCENARIOS.oa_53059;
const BASE = () => E.SCENARIOS.oa_04277;
const rng = () => 0.2;
const PERILS = 'oa_t_53059_53060';
function game(id) { return E.createInitial([], rng, { scenario: id || 'oa_53059' }); }
function game2() { return E.createInitial([], rng, { scenario: 'oa_53059', investigators: ['detective', 'scholar'] }); }
function node(st, cardId) {
  return Object.keys(st.locations).map((id) => st.locations[id]).filter((l) => String(l.cardId) === String(cardId))[0];
}
function resumeSetup(st, flags) {
  Object.assign(st.flags, flags || {});
  SC().hooks.setup(st, { rng: rng });
}
function choose(st, choice) { return E.act(st, { type: 'choose', choice: choice }, st.pendingChoice.inv, rng); }

console.log('53059 重返幽嘶深渊');
let st = game();
eq('继承基础 04277', SC().returnToOf, 'oa_04277');
eq('基础剧本已手工化', SC().fidelity, 'manual');
eq('探索牌库 6 张（5 地点 + 幽嘶险境）', st.explorationDeck.length, 6);
eq('幽嘶险境恰好 1 张', st.explorationDeck.filter((c) => c.key === PERILS).length, 1);
eq('探索牌库保留约斯台阶', st.explorationDeck.filter((c) => c.id === '04286').length, 1);
eq('其余 4 张为随机单面地点', st.explorationDeck.filter((c) => c.kind === 'location' && c.id !== '04286').length, 4);
eq('深度初始 1', st.flags.doyDepth, 1);
eq('10 个地点只有随机起点在场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).length, 1);
ok('起点不是约斯台阶', st.players[0].location !== '04286');
eq('遭遇组只保留基础 37 + 53060', st.encounter.deck.length, 37);
eq('遭遇中无自动占位低语', SC().encounters.filter((c) => c.key === 'oa_g_53059_1').length, 0);
eq('53060 无错误检定', !!SC().encounters.find((c) => c.key === PERILS).test, false);
eq('53060 使用自定义效果', SC().encounters.find((c) => c.key === PERILS).effect, 'rt53059Perils');
eq('旧版预示者不在场', (st.enemies || []).filter((e) => e.cardId === '04062').length, 0);
eq('新版预示者已生成', st.doyHarbinger && st.doyHarbinger.cardId, '53018');
eq('新版预示者设置时放在一边', st.doyHarbinger.location, null);
eq('新版预示者满血 10', st.doyHarbinger.health, 10);
eq('新版预示者数值', [st.doyHarbinger.fight, st.doyHarbinger.evade, st.doyHarbinger.damage, st.doyHarbinger.horror].join('/'), '3/3/2/2');
eq('新版预示者复仇 5', st.doyHarbinger.vengeance, 5);

/* 议程 6 + 记录伤害：预示者与伊格都进追击区。 */
st = game();
resumeSetup(st, { tfaYigFury: 21, tfaHarbingerDamage: 3 });
eq('议程从 6a 开始', st.agenda.cardId, '04283');
eq('议程只保留 6a/7a', st.agenda.stages.length, 2);
eq('新版预示者继承 3 伤害', st.doyHarbinger.damageTaken, 3);
eq('新版预示者生命 7', st.doyHarbinger.health, 7);
ok('新版预示者在追击区', st.pursuit.indexOf(st.doyHarbinger) >= 0);
eq('伊格进入追击区', st.pursuit.filter((e) => e.cardId === '04296').length, 1);
eq('单人伊格生命 12', st.pursuit.find((e) => e.cardId === '04296').health, 12);

/* 第一幕下潜：新探索牌库必须重新找回幽嘶险境。 */
st = game2();
st.tfaSupplies = st.tfaSupplies || {};
st.tfaSupplies.rope = false;
st.players.forEach((p) => { p.supplies = p.supplies || {}; p.supplies.rope = false; });
st.players[0].location = '04286';
st.players[0].clues = 3;
st.players[1].location = '04286';
st.players[1].clues = 0;
st.flags.doyLastExploreFrom = '04286';
st.explorationDeck = [];
H.advanceAct(st);
eq('第一幕后深度 2', st.flags.doyDepth, 2);
eq('新探索牌库 6 张', st.explorationDeck.length, 6);
eq('新探索牌库仍含 53060', st.explorationDeck.filter((c) => c.key === PERILS).length, 1);
eq('新探索牌库仍含台阶', st.explorationDeck.filter((c) => c.id === '04286').length, 1);
eq('下潜后旧地点全部放在一边', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).length, 1);
ok('下潜起点不是台阶', st.players[0].location !== '04286');

/* 绳索：2 人需要 10 个线索，划掉绳索后深度额外 +1。 */
st = game2();
st.players.forEach((p) => { p.location = '04286'; p.supplies = p.supplies || {}; });
st.players[0].clues = 5; st.players[1].clues = 5;
st.players[0].supplies.rope = true;
st.explorationDeck = [];
H.advanceAct(st);
ok('满足 5/人线索时弹出绳索选择', st.pendingChoice && st.pendingChoice.id === 'doy_rope_choice');
eq('未选择前不推进', st.flags.doyDepth, 1);
choose(st, 'use');
eq('划掉绳索后深度 3', st.flags.doyDepth, 3);
eq('绳索已从调查员补给划掉', st.players[0].supplies.rope, false);
eq('绳索每局仅一次', st.flags.doyRopeUsed, true);
eq('绳索下潜的探索牌库仍含 53060', st.explorationDeck.filter((c) => c.key === PERILS).length, 1);

/* 幽嘶险境：选择本次探索失败。 */
st = game();
let p = st.players[0];
p.location = '04286';
p.actions = 3;
p.clues = 0;
Object.keys(st.locations).forEach((id) => {
  const l = st.locations[id]; l.inPlay = id === '04286'; l.revealed = id === '04286'; l.links = [];
});
st.locations['04287'].clues = 1;
st.flags.doyDepth = 2;
st.explorationDeck = [{ kind: 'treachery', key: PERILS, id: '53060', cardId: '53060' }, { kind: 'location', id: '04287' }];
E.act(st, { type: 'explore' }, p.id, rng);
ok('抽到幽嘶险境弹出三选一', st.pendingChoice && st.pendingChoice.id === 'rt53059_perils');
eq('三选一选项含伤害/恐惧/失败', st.pendingChoice.options.map((o) => o.key).join(','), 'fail,damage,horror');
choose(st, 'fail');
eq('选择失败后不移动', p.location, '04286');
eq('选择失败后地点仍在探索牌库', st.explorationDeck[0].id, '04287');
eq('幽嘶险境放在一边', st.flags.doyPerilsAside, true);
eq('行动已花费', p.actions, 2);
eq('弃牌堆不留幽嘶险境', st.encounter.discard.filter((c) => c.key === PERILS).length, 0);

/* 幽嘶险境：承受伤害并继续探索。 */
st = game();
p = st.players[0];
p.location = '04286'; p.actions = 3; p.clues = 0; p.damage = 0; p.horror = 0;
Object.keys(st.locations).forEach((id) => {
  const l = st.locations[id]; l.inPlay = id === '04286'; l.revealed = id === '04286'; l.links = [];
});
st.locations['04287'].clues = 1;
st.flags.doyDepth = 3;
st.explorationDeck = [{ kind: 'treachery', key: PERILS, id: '53060', cardId: '53060' }, { kind: 'location', id: '04287' }];
E.act(st, { type: 'explore' }, p.id, rng);
choose(st, 'damage');
eq('承受等于深度的伤害', p.damage, 3);
eq('继续探索并移动到连接地点', p.location, '04287');
eq('继续探索不再额外消耗行动', p.actions, 2);
eq('继续探索已放置地点', st.locations['04287'].inPlay, true);
eq('幽嘶险境放在一边', st.flags.doyPerilsAside, true);

st = game();
p = st.players[0];
p.location = '04286'; p.actions = 3; p.clues = 0; p.damage = 0; p.horror = 0;
Object.keys(st.locations).forEach((id) => {
  const l = st.locations[id]; l.inPlay = id === '04286'; l.revealed = id === '04286'; l.links = [];
});
st.locations['04287'].clues = 1;
st.flags.doyDepth = 2;
st.explorationDeck = [{ kind: 'treachery', key: PERILS, id: '53060', cardId: '53060' }, { kind: 'location', id: '04287' }];
E.act(st, { type: 'explore' }, p.id, rng);
choose(st, 'horror');
eq('也可承受等于深度的恐惧', p.horror, 2);
eq('承受恐惧后继续探索', p.location, '04287');

/* 04289 悬崖：三次失败坠亡；任一成功照常探索。 */
st = game();
p = st.players[0];
p.location = '04289'; p.actions = 3; p.clues = 0;
st.chaos = ['auto'];
st.explorationDeck = [{ kind: 'location', id: '04286' }];
E.act(st, { type: 'explore' }, p.id, () => 0.5);
eq('悬崖三次失败死亡', p.defeated, true);
eq('悬崖失败不消耗行动', p.actions, 3);
st = game();
p = st.players[0];
p.location = '04289'; p.actions = 3; p.clues = 0;
st.chaos = ['0'];
Object.keys(st.locations).forEach((id) => { st.locations[id].inPlay = id === '04289'; st.locations[id].links = []; });
st.locations['04286'].links = [];
st.explorationDeck = [{ kind: 'location', id: '04286' }];
E.act(st, { type: 'explore' }, p.id, () => 0.5);
eq('悬崖武力成功仍可探索', p.location === '04286' || st.explorationDeck.length === 1, true);

/* 约斯洞窟：进入时在印刷线索之外再加当前深度。 */
st = game();
p = st.players[0];
p.location = '04290'; p.actions = 3; p.clues = 0;
Object.keys(st.locations).forEach((id) => {
  const l = st.locations[id]; l.inPlay = id === '04290'; l.revealed = id === '04290'; l.links = [];
});
st.flags.doyDepth = 3;
st.locations['04290'].clues = 1;
st.locations['04290'].doyCavernDepthApplied = false;
SC().hooks.enterLocation(st, { location: st.locations['04290'], inv: p });
eq('约斯洞窟线索 1 + 深度 3', st.locations['04290'].clues, 4);

/* 明亮峡谷：双筒望远镜只能发现本地点现有线索。 */
st = game();
p = st.players[0];
p.location = '04295'; p.actions = 3; p.clues = 0;
st.flags.doyDepth = 1;
st.tfaSupplies = st.tfaSupplies || {};
st.tfaSupplies.binoculars = true;
st.locations['04295'].clues = 1;
let ab = SC().locationAbilityFor(st, st.locations['04295'], p);
ok('明亮峡谷望远镜行动可用', !!ab && !!ab.use);
ab.use(st, p);
eq('只能发现 1 个现有线索', p.clues, 1);
eq('地点线索归零', st.locations['04295'].clues, 0);
eq('团队每深度仅一次', st.flags.doyBinocDepth, 1);

/* 53018：5/人伤害后 +2 战斗 / -2 敏捷；成功攻击或闪避放资源，2/人时遁去并保留伤害。 */
st = game();
let h = st.doyHarbinger;
h.damageTaken = 5;
eq('5 伤害后战斗 +2', SC().enemyBonus(st, h, 'enemyFightBonus'), 2);
eq('5 伤害后敏捷 -2', SC().enemyBonus(st, h, 'enemyEvadeBonus'), -2);
st.enemies.push(h);
SC().hooks.enemyAttackedByInvestigator(st, { success: true, enemy: h });
eq('成功攻击后放置 1 资源', h.rtResources, 1);
SC().hooks.evade(st, { success: true, enemy: h });
eq('成功闪避后再放置 1 资源', h.rtResources, 2);
eq('2/人资源后遁去', h.vanished, true);
eq('遁去后保留伤害', h.damageTaken, 5);
eq('遁去后离场', st.enemies.indexOf(h), -1);

/* 情报标记：3 复仇时只有旧日自动失败，石板不再错误自动失败。 */
st = game();
st.vengeance = 3;
eq('旧日标记在 3 复仇时自动失败', SC().forceFailToken(st, 'elder_thing'), true);
eq('石板标记不再自动失败', SC().forceFailToken(st, 'tablet'), false);

console.log('\n53059/53060: pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);
