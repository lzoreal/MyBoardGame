/* 51012《重返课外活动》1:1 验收：51013 沃伦天文台与 51014 被奴役的保安 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
[
  'arkham.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-dunwich.js',
  'arkham-official-fidelity.js', 'arkham-official-return-to.js',
  'arkham-official-return-to-locations.js', 'arkham-official-return-to-locations-extra.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const SC = E.SCENARIOS.oa_51012;
const make = () => E.createInitial([], () => 0.2, { scenario: 'oa_51012', investigators: ['detective', 'scholar'] });
const makeVariant = (rand, opts) => {
  const old = Math.random;
  Math.random = () => rand;
  try { return E.createInitial([], () => 0.2, Object.assign({ scenario: 'oa_51012', investigators: ['detective', 'scholar'] }, opts || {})); }
  finally { Math.random = old; }
};
const makeWith = (opts) => makeVariant(0.9, opts);
const locId = (card) => Object.keys(SC.locations).find((k) => String(SC.locations[k].cardId) === String(card));

const st = makeWith();
const warId = locId('51013');
ok('奥恩图书馆与沃伦天文台只留 1 张', !!st.locations['02050'] !== !!st.locations[warId]);
ok('所选沃伦天文台不与起点重叠且连接大学广场', !!st.locations[warId] && st.locations[warId].x === 34 && st.locations[warId].y === 14 && st.locations[warId].links[0] === '02048');
ok('地图不存在指向已移除地点的连接', Object.values(st.locations).every((l) => (l.links || []).every((x) => !!st.locations[x])));
ok('奥恩图书馆被移出游戏', !st.locations['02050']);
const other = makeVariant(0.1);
ok('随机另一路保留奥恩图书馆并移除沃伦天文台', !!other.locations['02050'] && !other.locations[warId]);
ok('不再有自动生成的低语/阴影中的手', !(SC.encounters || []).some((e) => /低语|阴影中的手/.test(String(e.name))));
ok('遭遇牌库放入 2 张被奴役的保安', (st.encounter.deck || []).filter((c) => String(c.key) === 'rt51014').length === 2);
const done = makeWith({ flags: { 'completed:oa_51015': true } });
ok('已完成重返百赌百胜：遭遇牌库只留 1 张保安', (done.encounter.deck || []).filter((c) => String(c.key) === 'rt51014').length === 1);
ok('已完成重返百赌百胜：另 1 张保安生成在管理大楼', (done.enemies || []).some((e) => String(e.cardId) === '51014' && e.location === '02053'));
const guard = H.spawnEnemy(st, 'rt51014', st.inv.location);
ok('被奴役的保安 2/4/3、伤害 1', guard && guard.fight === 2 && guard.evade === 4 && guard.health === 3 && guard.damage === 1);
ok('被奴役的保安具有猎手与反击', guard && guard.hunter === true && guard.retaliate === true);

st.inv.deck = ['a', 'b', 'c', 'd'];
H.runScenarioHook(st, 'enemyAttacked', { enemy: guard, target: st.inv, damage: 1, horror: 0 });
ok('保安攻击后弃掉牌库顶 2 张', st.inv.deck.length === 2 && st.inv.discard.length === 2);

H.runScenarioHook(st, 'enemyEvaded', { enemy: guard, inv: st.inv });
ok('保安被躲避后从游戏中移除', !(st.enemies || []).some((e) => e.cardId === '51014'));

const s13 = makeWith();
s13.locations[warId] = Object.assign({}, SC.locations[warId], { id: warId });
s13.inv.location = warId;
s13.inv.deck = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
H.runScenarioHook(s13, 'clueGained', { inv: s13.inv, amount: 2, location: s13.locations[warId] });
ok('沃伦天文台每发现 1 线索弃牌库顶 3 张', s13.inv.deck.length === 4 && s13.inv.discard.length === 6, s13.inv.deck.length + '/' + s13.inv.discard.length);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
