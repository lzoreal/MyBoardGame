/* 53016/53017 重返荒莽密林与重返埃兹特里的覆灭：1:1 边界专项 */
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
const game = (id) => E.createInitial([], () => 0.999, { scenario: id });

/* ---------------- 53016 重返荒莽密林 ---------------- */
console.log('53016 重返荒莽密林');
let st = game('oa_53016');
eq('严格探索牌库 5 张', st.explorationDeck.length, 5);
ok('探索牌库只含地点', st.explorationDeck.every((c) => c.kind === 'location'));
ok('五处丛林地点齐全', ['04069', '04070', '04071', '04072', '04073'].every((id) =>
  st.explorationDeck.some((c) => c.id === id)));
ok('原版遭遇卡不再进入探索牌库', !st.explorationDeck.some((c) => c.kind === 'treachery'));
eq('标记严格牌库', st.flags.rt53016StrictDeck, true);
const campSupply = st.locations['04050'].ability;
ok('任何地点都能用营地检查补给品', E.SCENARIOS.oa_53016.locationAbilitiesFor(st, st.locations['04070']).includes(campSupply));
ok('原地点行动仍保留', E.SCENARIOS.oa_53016.locationAbilitiesFor(st, st.locations['04070']).includes(st.locations['04070'].ability));
const encBefore = st.encounter.deck.length;
E.SCENARIOS.oa_53016.hooks.explore(st, { success: true, inv: st.inv });
eq('成功探索后探索牌库 +1', st.explorationDeck.length, 6);
eq('遭遇牌库 -1', st.encounter.deck.length, encBefore - 1);
st.explorationDeck.length = 5;
E.SCENARIOS.oa_53016.hooks.explore(st, { success: false, inv: st.inv });
eq('失败探索不回洗', st.explorationDeck.length, 5);

/* ---------------- 53017 重返埃兹特里的覆灭 ---------------- */
console.log('53017 重返埃兹特里的覆灭');
st = game('oa_53017');
ok('旧三地点移出游戏', ['04065', '04066', '04067'].every((id) => st.gameRemoved.includes(id)));
ok('旧三地点已从场区移除', ['04065', '04066', '04067'].every((id) => !st.locations[id]));
eq('入口替换为 53019', st.locations['04060'].cardId, '53019');
eq('古代石厅替换为 53025', st.locations['04063'].cardId, '53025');
eq('华美石室替换为 53026', st.locations['04064'].cardId, '53026');
eq('时间石室替换为 53027', st.locations['04068'].cardId, '53027');
eq('新版探索牌库 7 张', st.explorationDeck.length, 7);
ok('53020-53024 全部在探索牌库', ['53020', '53021', '53022', '53023', '53024'].every((cid) =>
  st.explorationDeck.some((c) => String(st.locations[c.id].cardId) === cid)));
ok('时间石室场外', st.locations['04068'].inPlay === false);
eq('3 张蝮蛇场外', st.flags.rt53017PitVipers.length, 3);
ok('蝮蛇不在遭遇牌库', !st.encounter.deck.some((c) => String(c.cardId || c.id) === '04078'));
eq('预示者替换为 53018', E.SCENARIOS.oa_53017.enemies.tfaHarbinger2.cardId, '53018');
eq('预示者生命 10', E.SCENARIOS.oa_53017.enemies.tfaHarbinger2.health, 10);
const harb = E.helpers.spawnEnemy(st, 'tfaHarbinger2', '04060');
harb.maxHealth = 10; harb.health = 4;
eq('受伤 5/人以上战斗 +2', E.SCENARIOS.oa_53017.enemyBonus(st, harb, 'enemyFightBonus'), 2);
eq('受伤 5/人以上敏捷 -2', E.SCENARIOS.oa_53017.enemyBonus(st, harb, 'enemyEvadeBonus'), -2);
harb.health = 6;
eq('受伤不足时无加值', E.SCENARIOS.oa_53017.enemyBonus(st, harb, 'enemyFightBonus'), 0);
harb.health = 10;
E.SCENARIOS.oa_53017.hooks.enemyAttackedByInvestigator(st, { enemy: harb, success: true });
eq('成功攻击后放 1 资源', harb.rtResources, 1);
E.SCENARIOS.oa_53017.hooks.enemyAttackedByInvestigator(st, { enemy: harb, success: true });
eq('2/人资源后遁去', harb.vanished, true);
ok('遁去后保留伤害', Number(harb.maxHealth) === 10 && Number(harb.health) === 10);

const enc2 = st.encounter.deck.length;
st.explorationDeck.length = 7;
E.SCENARIOS.oa_53017.hooks.explore(st, { success: true, inv: st.inv });
eq('成功探索后探索牌库 +1', st.explorationDeck.length, 8);
eq('遭遇牌库 -1', st.encounter.deck.length, enc2 - 1);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
