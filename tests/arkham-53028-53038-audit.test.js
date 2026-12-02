/* 53028《重返命运之线》/53038《重返界限彼端》：1:1 边界专项 */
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
const sc28 = E.SCENARIOS.oa_53028;
const sc38 = E.SCENARIOS.oa_53038;
function game(id, rng) { return E.createInitial([], rng || (() => 0.999), { scenario: id }); }
function choose(st, sc, id, choice) {
  sc.hooks.choiceResolved(st, { id: id, choice: choice, inv: st.inv, invId: st.inv.id });
}
function route(st, choice, rng) {
  if (rng) st.rng = rng;
  choose(st, sc28, 'tfa_cd_choice', 'own');
  choose(st, sc28, 'tf_gh_route', choice);
  return st.actDecks.filter((t) => t.key === 'gh')[0];
}
function setAct(st, defs, index) {
  st.activeAct = 'gh';
  st.actDefs = defs;
  st.act = E.helpers.actState(defs[index], 1);
}

/* ---------------- 53028 ---------------- */
console.log('53028 重返命运之线');
let st = game('oa_53028');
eq('开局队列加入 g/h 路线选择', (st.choiceQueue || []).map((x) => x.id).indexOf('tf_gh_route') >= 0, true);
ok('黑斯廷斯庄园场外', !!st.locations.tf_hastings && st.locations.tf_hastings.inPlay === false);
ok('装卸码头场外', !!st.locations.tf_loading && st.locations.tf_loading.inPlay === false);
ok('薇达放在一边', !!st.storyAssets.find((a) => a.key === 'tfVeda' && a.setAside === true));
ok('梅尔与克林顿不在场', !st.storyAssets.find((a) => (a.key === 'tfMerle' || a.key === 'tfClinton') && a.location));

let gh = route(st, 'source');
eq('来源路线 1g', gh.defs[0].cardId, '53030');
eq('来源路线 2g', gh.defs[1].cardId, '53034');
eq('来源路线 3g', gh.defs[2].cardId, '53035');
ok('来源路线移除 53029/53031/53032/53033', ['53029', '53031', '53032', '53033'].every((id) => st.gameRemoved.indexOf(id) >= 0));

st = game('oa_53028'); gh = route(st, 'root');
eq('根源路线 1g', gh.defs[0].cardId, '53029');
eq('根源路线 2g', gh.defs[1].cardId, '53032');
eq('根源路线 3g', gh.defs[2].cardId, '53035');
ok('根源路线移除 53030/53033/53034/53031', ['53030', '53033', '53034', '53031'].every((id) => st.gameRemoved.indexOf(id) >= 0));

st = game('oa_53028'); gh = route(st, 'root', () => 0.0);
eq('根源路线随机到 53031', gh.defs[1].cardId, '53031');
eq('53031 的 3g 为 53036', gh.defs[2].cardId, '53036');

st = game('oa_53028'); gh = route(st, 'source', () => 0.0);
eq('来源路线随机到 53033', gh.defs[1].cardId, '53033');
eq('53033 的 3g 为 53036', gh.defs[2].cardId, '53036');

st = game('oa_53028'); gh = route(st, 'source');
setAct(st, gh.defs, 0); sc28.hooks.actAdvanced(st, { stage: 2 });
let merle = st.storyAssets.find((a) => a.key === 'tfMerle');
eq('2g 寻源使梅尔进入大学', merle.location, 'tf_miskatonic');
eq('梅尔初始 0 线索', merle.clues, 0);
st.act = E.helpers.actState(gh.defs[1], 1); sc28.hooks.actAdvanced(st, { stage: 3 });
let loading = st.locations.tf_loading;
eq('3g 使装卸码头入场', loading.inPlay, true);
eq('装卸码头 4 资源', loading.resources, 4);
eq('装卸码头 2/人线索', loading.clues, 2);

st = game('oa_53028'); gh = route(st, 'root');
setAct(st, gh.defs, 0); sc28.hooks.actAdvanced(st, { stage: 2 });
eq('2g 过度生长的庄园入场', st.locations.tf_hastings.inPlay, true);
eq('黑斯廷斯庄园 2/人线索', st.locations.tf_hastings.clues, 2);
st.act = E.helpers.actState(gh.defs[1], 1); sc28.hooks.actAdvanced(st, { stage: 3 });
let clinton = st.storyAssets.find((a) => a.key === 'tfClinton');
eq('3g 使克林顿进入维尔玛', clinton.location, 'tf_velma');

st = game('oa_53028'); gh = route(st, 'root', () => 0.0);
st.flags.tfaHarbingerDamage = 3; st.flags.tfaYigFury = 4;
setAct(st, gh.defs, 0); sc28.hooks.actAdvanced(st, { stage: 2 });
st.act = E.helpers.actState(gh.defs[1], 1); sc28.hooks.actAdvanced(st, { stage: 3 });
let harb = st.enemies.find((e) => String(e.cardId) === '53018');
ok('53031 3g 生成 53018', !!harb);
eq('53018 带 3 伤害', harb.damageTaken, 3);
eq('伊格之怒 ≤5 时横置', harb.exhausted, true);
eq('53018 在场生命 7', harb.health, 7);
sc28.hooks.enemyAttackedByInvestigator(st, { enemy: harb, inv: st.inv, success: true });
sc28.hooks.enemyAttackedByInvestigator(st, { enemy: harb, inv: st.inv, success: true });
eq('53018 收集 2 资源后遁去', harb.vanished, true);
ok('53036 目标为预示者离场', gh.defs[2].autoAdvance.custom(st) === true);
eq('53018 遁去后 Veda 由最近调查员取得', st.storyAssets.find((a) => a.key === 'tfVeda').controller, st.inv.id);

st = game('oa_53028');
st.locations.tf_hastings.inPlay = true; st.locations.tf_hastings.clues = 2;
st.tfaSupplies.medicine = true;
let ha = sc28.locationAbilityFor(st, st.locations.tf_hastings, st.inv);
ok('黑斯廷斯庄园有划药品行动', !!ha);
ha.use(st, st.inv, st.locations.tf_hastings);
eq('划药品发现全部线索', st.locations.tf_hastings.clues, 0);
eq('药品已被划掉', st.tfaSupplies.medicine, false);
let veda = st.storyAssets.find((a) => a.key === 'tfVeda');
eq('薇达 3 生命', veda.maxHealth, 3);
eq('薇达快速行动 0 行动点', sc28.storyAbilityFor(st, veda, st.inv).cost, 0);
st.locations.tf_loading.inPlay = true; st.locations.tf_loading.resources = 0;
ok('装卸码头 0 资源不能发现线索', !!sc28.investigateBlocked(st, st.inv, st.locations.tf_loading));

/* ---------------- 53038 ---------------- */
console.log('53038 重返界限彼端');
st = game('oa_53038');
eq('默认全部保留原版', st.flags.rt53038New.length, 0);
eq('探索牌库 12 张', st.explorationDeck.length, 12);
ok('探索牌库只含古代地点', st.explorationDeck.every((c) => c.kind === 'location'));
ok('原探索诡计回到遭遇牌库', st.encounter.deck.some((c) => c.id === '04189'));
eq('预示者替换为 53018', E.ENEMIES.bbHarbinger.cardId, '53018');

st = game('oa_53038', () => 0.0);
eq('六个新版全部入场', st.flags.rt53038New.length, 6);
eq('神庙遗迹新版隐蔽 5', st.locations.bb_temple.shroud, 5);
eq('大都会教堂新版隐蔽 4', st.locations.bb_cathedral.shroud, 4);
eq('查普尔特佩克公园新版隐蔽 2', st.locations.bb_park.shroud, 2);
eq('索卡洛广场新版隐蔽 2', st.locations.bb_zocalo.shroud, 2);
eq('霍奇米尔科新版隐蔽 3', st.locations.bb_xochimilco.shroud, 3);
eq('科约阿坎区新版隐蔽 1', st.locations.bb_coyoacan.shroud, 1);
eq('科约阿坎区禁止治疗', st.locations.bb_coyoacan.noHeal, true);
ok('53039 只有反应无地点行动', sc38.locationAbilityFor(st, st.locations.bb_temple, st.inv) === null);
ok('53043 只有反应无地点行动', sc38.locationAbilityFor(st, st.locations.bb_xochimilco, st.inv) === null);
ok('53040 有行动', !!sc38.locationAbilityFor(st, st.locations.bb_cathedral, st.inv));
ok('53041 有行动', !!sc38.locationAbilityFor(st, st.locations.bb_park, st.inv));
ok('53042 有行动', !!sc38.locationAbilityFor(st, st.locations.bb_zocalo, st.inv));
ok('53044 有行动', !!sc38.locationAbilityFor(st, st.locations.bb_coyoacan, st.inv));

st.inv.location = 'bb_cathedral'; st.inv.resources = 0;
let caths = sc38.locationAbilitiesFor(st, st.locations.bb_cathedral, st.inv);
eq('大都会教堂有两个独立行动', caths.length, 2);
ok('大都会教堂 0 资源不能探索', typeof caths[1].can(st, st.inv, st.locations.bb_cathedral), 'string');
caths[0].use(st, st.inv, st.locations.bb_cathedral);
eq('受 1 恐惧换 2 资源', st.inv.resources, 2);
eq('恐惧已结算', st.inv.horror, 1);
st.inv.resources = 10;
ok('大都会教堂 10 资源可探索', !caths[1].can(st, st.inv, st.locations.bb_cathedral));

st.inv.location = 'bb_zocalo'; st.inv.hand = [];
let zoc = sc38.locationAbilityFor(st, st.locations.bb_zocalo, st.inv);
eq('索卡洛空手牌不能行动', typeof zoc.can(st, st.inv, st.locations.bb_zocalo), 'string');
st.inv.hand = ['01020', '01020', '01020', '01020'];
ok('索卡洛 4 张 1 图标手牌可行动', !zoc.can(st, st.inv, st.locations.bb_zocalo));

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
