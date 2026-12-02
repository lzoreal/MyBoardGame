/* 52054/52059 重返黑星升起与重返卡城幽影：1:1 边界专项 */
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
const newGame = (scenario, val) => E.createInitial([], () => val, { scenario: scenario });

/* ---------------- 52054 重返黑星升起 ---------------- */
console.log('52054 重返黑星升起');
let st = newGame('oa_52054', 0.999);
eq('回廊使用原版牌堆', st.flags.rt52054Pile, 'original');
eq('回廊卡面为 03294', st.locations['03294'].cardId, '03294');
eq('骑士大厅卡面为 03295', st.locations['03295'].cardId, '03295');
ok('52057 哈斯塔的凝视已注册', !!E.CARDS['52057']);
ok('52058 哈斯塔的紧握已注册', !!E.CARDS['52058']);
eq('52057 为隐藏险境', E.CARDS['52057'].hidden === true && E.CARDS['52057'].peril === true, true);
eq('52058 为隐藏险境', E.CARDS['52058'].hidden === true && E.CARDS['52058'].peril === true, true);
ok('52057 进入遭遇牌库', (st.encounter.deck || []).some((c) => String(c.cardId) === '52057'));
ok('52058 进入遭遇牌库', (st.encounter.deck || []).some((c) => String(c.cardId) === '52058'));
ok('52055/52056 进入官方地点清单', E.SCENARIOS.oa_52054.officialLocationCards.includes('52055')
  && E.SCENARIOS.oa_52054.officialLocationCards.includes('52056'));

st.inv.hand = (st.inv.hand || []).concat(['52057']);
const horrorBefore = st.inv.horror;
E.SCENARIOS.oa_52054.hooks.doomPlaced(st, { side: 'c' });
eq('c 议程毁灭触发 52057：2 恐惧', st.inv.horror, horrorBefore + 2);
ok('52057 结算后弃卡', !(st.inv.hand || []).includes('52057'));
st.inv.hand = (st.inv.hand || []).concat(['52058']);
const damageBefore = st.inv.damage;
E.SCENARIOS.oa_52054.hooks.doomPlaced(st, { side: 'a' });
eq('a 议程毁灭触发 52058：2 伤害', st.inv.damage, damageBefore + 2);
ok('52058 结算后弃卡', !(st.inv.hand || []).includes('52058'));
st.inv.hand = [];
st.inv.horror = horrorBefore;
st.inv.damage = damageBefore;

st = newGame('oa_52054', 0.1);
eq('随机选中重返新版牌堆', st.flags.rt52054Pile, 'new');
eq('回廊替换为 52055', st.locations['03294'].cardId, '52055');
eq('骑士大厅替换为 52056', st.locations['03295'].cardId, '52056');
ok('替换地点记录 returnToCardId', st.locations['03294'].returnToCardId === '52055'
  && st.locations['03295'].returnToCardId === '52056');

/* ---------------- 52059 重返卡城幽影 ---------------- */
console.log('52059 重返卡城幽影');
st = newGame('oa_52059', 0.999);
eq('王之宫殿替换为 52060', st.locations['03331'].cardId, '52060');
eq('三处地点置于场外', st.flags.rt52059SetAside.length, 3);
ok('你的内心深处场外', st.locations[st.flags.rt52059SetAside[0]].inPlay === false);
ok('王座之间场外', st.locations[st.flags.rt52059SetAside[1]].inPlay === false);
ok('沃德剧院舞台场外', st.locations[st.flags.rt52059SetAside[2]].inPlay === false);
eq('你的内心深处线索 2', st.locations[st.flags.rt52059SetAside[0]].clues, 2);
eq('王座之间隐蔽值 2', st.locations[st.flags.rt52059SetAside[1]].shroud, 2);
eq('沃德剧院舞台隐蔽值 4', st.locations[st.flags.rt52059SetAside[2]].shroud, 4);
ok('52060-52063 进入官方地点清单', ['52060', '52061', '52062', '52063'].every((id) =>
  E.SCENARIOS.oa_52059.officialLocationCards.includes(id)));

const h = E.helpers.spawnEnemy(st, 'dcHastur2', '03331');
ok('哈斯塔（黄衣之王）生成', !!h);
h.health = 1;
st.flags.dcSecret = false;
E.SCENARIOS.oa_52059.hooks.enemyDamaged(st, { enemy: h });
eq('哈斯塔生命下限 2/人', h.health, 2);
st.flags.dcSecret = true;
h.health = 0;
E.SCENARIOS.oa_52059.hooks.enemyDamaged(st, { enemy: h });
eq('知道秘密后不再截断', h.health, 0);
st.flags.dcSecret = false;
h.health = 2;

st.act.stage = 3; st.act.cardId = '03324';
st.inv.location = '03331';
st.locations['03331'].clues = 0;
st.flags.dcVersion = 2;
const act3 = E.SCENARIOS.oa_52059.act[2];
const out = act3.action.use(st, st.inv);
ok('第三幕翻面成功', !!out && out.ok !== false, out && (out.text || out.msg));
eq('版本二放出你的内心深处', st.locations[st.flags.rt52059SetAside[0]].inPlay, true);
eq('翻面后宫殿锁定', st.locations['03331'].dcLocked, true);
eq('全体线索清零', st.inv.clues, 0);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);

