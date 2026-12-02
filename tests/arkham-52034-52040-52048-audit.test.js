/* 52034/52040/52048 重返卡城幽影后三章：本轮审计的 1:1 边界 */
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
const rng = () => 0.999;
const newGame = (scenario, flags) => {
  const st = E.createInitial([], rng, { scenario: scenario });
  Object.assign(st.flags, flags || {});
  return st;
};

/* ---------------- 52034 重返不可名状的誓约 ---------------- */
console.log('52034 重返不可名状的誓约');
let st = newGame('oa_52034');
ok('疯狂之主场外', Array.isArray(st.rt52034Aside) && st.rt52034Aside.some((c) => c.cardId === '52037'));
ok('根除疗法进入遭遇牌库', (st.encounter.deck || []).some((c) => c.cardId === '52038'));
ok('朦胧记忆进入遭遇牌库', (st.encounter.deck || []).some((c) => c.cardId === '52039'));
eq('第二幕仍为原版卡', st.act.cardId, '03163');
st.flags.ccConviction = true; st.flags.ccDoubt = false;
st.act.stage = 1; st.act.clues = 0;
E.helpers.advanceAct(st);
eq('信念≥怀疑使用 v.III', st.act.cardId, '52035');
eq('v.III 幕数', st.act.stage, 2);
st.act.clues = 0;
E.helpers.advanceAct(st);
ok('v.III 背面生成疯狂之主', st.enemies.some((e) => e.key === 'oa_e_52034_52037' && e.location === '03178'));
const host = st.enemies.find((e) => e.key === 'oa_e_52034_52037');
eq('疯狂之主群体', !!host.massive, true);
eq('疯狂之主每调查员 +2 生命', host.maxHealth, 6);
st.flags.tookClasp = true;
const pr = E.SCENARIOS.oa_52034.parleyFor(st, st.inv, host);
ok('黑玛瑙扣环谈判自动躲避', pr.ok === true && host.exhausted === true);
st.flags.tookClasp = false;
ok('无扣环不能谈判', E.SCENARIOS.oa_52034.parleyFor(st, st.inv, host).ok === false);

st = newGame('oa_52034', { ccDoubt: true, ccConviction: false });
st.act.stage = 1; st.act.clues = 0;
E.helpers.advanceAct(st);
eq('怀疑>信念使用 v.IV', st.act.cardId, '52036');
st.act.clues = 0;
E.helpers.advanceAct(st);
const daniel = (st.storyAssets || []).find((a) => a.key === 'uoDanielAlly');
ok('v.IV 背面把丹尼尔交给调查员', !!daniel && daniel.rtTreatment === true);
const before = st.inv.horror;
E.helpers.runScenarioHook(st, 'playerTurnEnd', { inv: st.inv });
eq('根除疗法回合结束 2 恐惧', st.logs.some((l) => /根除疗法：罗伊·贝克 回合结束受到 2 点恐惧/.test(l)), true);
ok('医务室有根除疗法行动', (E.SCENARIOS.oa_52034.locationAbilities['03174'] || []).some((a) => a.rt52038));
ok('52035/52036 均为官方卡', E.SCENARIOS.oa_52034.officialLocationCards.includes('52035')
  && E.SCENARIOS.oa_52034.officialLocationCards.includes('52036'));

/* ---------------- 52040 重返幻影真相 ---------------- */
console.log('52040 重返幻影真相');
st = newGame('oa_52040');
const six = ['03208', '03211', '03215', '03216', '03219', '03220'];
eq('巴黎六处地点全部入场', six.filter((id) => st.locations[id].inPlay).length, 6);
ok('蒙马特尔两组只保留一版', ['03209', '03210'].filter((id) => st.locations[id]).length === 1);
eq('两份阴影中的人影场外', st.rt52040Figures.length, 2);
E.helpers.spawnEnemy(st, 'poOrganist', '03214');
ok('风琴手入场后洗入遭遇牌库', st.flags.rt52040FiguresShuffled === true
  && st.encounter.deck.filter((c) => c.cardId === '52047').length === 2);
ok('52041 蒙巴纳斯发现线索能力', E.returnToLocationSpecs['52041'] && E.returnToLocationSpecs['52041'].on.clueGained);
ok('52042 大木偶剧场团队行动', E.returnToLocationSpecs['52042'].kind === 'action');
ok('52044 圣马丁运河互换属性', E.returnToLocationSpecs['52044'].kind === 'swapStats');
ok('52046 卢森堡公园拜亚基规则', typeof E.returnToLocationSpecs['52046'].enter === 'function');
ok('52047 为险境', E.CARDS['52047'].peril === true);

/* ---------------- 52048 重返苍白面具 ---------------- */
console.log('52048 重返苍白面具');
st = newGame('oa_52048');
ok('墓穴牌库剩余 6–8 张', [6, 8].includes((st.flags.pmDeck || []).length), (st.flags.pmDeck || []).length);
eq('随机移除 4 张墓穴地点', (st.flags.rt52048Removed || []).length, 4);
ok('四张新墓穴地点进入总池', ['52049', '52050', '52051', '52052'].every((cid) =>
  Object.keys(st.locations).some((id) => String(st.locations[id].cardId) === cid)));
ok('新墓穴地点初始不在场', Object.keys(st.locations).filter((id) => /52049|52050|52051|52052/.test(String(st.locations[id].cardId)))
  .every((id) => st.locations[id].inPlay === false || st.flags.rt52048Removed.includes(id)));
st.act.stage = 1; st.act.clues = 0;
st.flags.pmFoundShadow = true;
E.helpers.advanceAct(st);
eq('第二幕苍白面具男锁在暗影坟墓', st.flags.rt52048MaskLocked, true);
E.helpers.spawnEnemy(st, 'pmHost', '03257');
eq('尸居者忽略苍白面具男类人', st.flags.rt52048HostIgnoresMask, true);
const sk = E.helpers.spawnEnemy(st, 'oa_e_52048_52053', '03257');
ok('畸形骸骨按猎手生成', !!sk && sk.hunter === true);
eq('畸形骸骨单类伤害', sk.noDualAttack, true);
ok('52050 骸骨堆轮末生成', typeof E.returnToLocationSpecs['52050'].on.roundEnd === 'function');
ok('52051 研究站点调查后揭示', E.returnToLocationSpecs['52051'].action != null);
ok('52052 颅骨之海揭示放置', typeof E.returnToLocationSpecs['52052'].enter === 'function');

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
