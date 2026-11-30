/* 51041《重返无人知晓》1:1 验收：4 张新的犹格·索托斯之子、随机放置、51046 附着 */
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
const SC = E.SCENARIOS.oa_51041;
const state = E.createInitial([], () => 0.2, { scenario: 'oa_51041', investigators: ['detective'] });
state.enemies = [];
const loc = state.locations[state.inv.location].id;
const first = [];
for (let i = 0; i < 4; i++) first.push(H.spawnEnemy(state, 'brood', loc));
ok('前 4 次放置分别使用 4 张不同子嗣', new Set(first.map((e) => e.cardId)).size === 4, first.map((e) => e.cardId).join(','));
const variants = new Set();
for (let i = 0; i < 40; i++) {
  const e = H.spawnEnemy(state, 'brood', loc);
  variants.add(e.cardId);
}
ok('4 张新的犹格·索托斯之子都会被随机选中', ['51042', '51043', '51044', '51045'].every((c) => variants.has(c)), [...variants].join(','));
const byCard = (card) => state.enemies.find((e) => e.cardId === card);
ok('51042 数值 5/1+1每人/4，伤害2恐惧1', byCard('51042') && byCard('51042').fight === 5 && byCard('51042').evade === 4
  && byCard('51042').maxHealth === 2 && byCard('51042').damage === 2 && byCard('51042').horror === 1);
ok('51043 数值 6/2+2每人/2，伤害1恐惧2', byCard('51043') && byCard('51043').fight === 6 && byCard('51043').evade === 2
  && byCard('51043').maxHealth === 4 && byCard('51043').damage === 1 && byCard('51043').horror === 2);
ok('51044 有反击，7/1+1每人/3', byCard('51044') && byCard('51044').fight === 7 && byCard('51044').retaliate === true
  && byCard('51044').maxHealth === 2);
ok('51045 有进入地点检定标记，6/1+1每人/3', byCard('51045') && byCard('51045').fight === 6 && byCard('51045').maxHealth === 2);
const otherLocs = Object.keys(state.locations).filter((id) => id !== loc && state.locations[id].inPlay !== false);
const m42 = byCard('51042');
m42.location = loc;
m42._doubleMoved = false;
H.enterEnemyLocation(state, m42, otherLocs[0]);
ok('51042 首次移动后未交战会再次移动', m42._doubleMoved === true && m42.location !== otherLocs[0], m42.location);
let tests45 = 0;
const realThen = H.runTestThen;
const s45 = E.createInitial([], () => 0.2, { scenario: 'oa_51041', investigators: ['detective'] });
s45.enemies = [];
const v45 = H.spawnEnemy(s45, 'brood', s45.inv.location);
H.runTestThen = () => { tests45++; };
v45.broodVariant = '51045';
v45.cardId = '51045';
v45.location = otherLocs[0];
s45.inv.location = otherLocs[0];
H.runScenarioHook(s45, 'enterLocation', { inv: s45.inv, from: loc, to: otherLocs[0], location: otherLocs[0] });
ok('51045 调查员进入其地点时触发意志(3)', tests45 === 1, tests45);
tests45 = 0;
v45.location = loc;
s45.inv.location = otherLocs[0];
H.enterEnemyLocation(s45, v45, otherLocs[0]);
ok('51045 敌人进入调查员地点时触发意志(3)', tests45 === 1, tests45);
H.runTestThen = realThen;
ok('遭遇组不再包含非官方“低语”', !(SC.encounters || []).some((e) => e.name === '低语'));
ok('51046 无错误检定，改为附着操作', (() => {
  const c = (SC.encounters || []).find((e) => e.name === '不可察觉的生物');
  return !!c && !c.test && Array.isArray(c.ops) && c.ops[0] && c.ops[0].attachImperceptible;
})());
state.enemies = [];
const e = H.spawnEnemy(state, 'brood', loc);
e.clues = 1;
E.runOps(state, state.inv, [{ attachImperceptible: true }], {});
ok('51046 附着后获得精英并移除 1 线索', e.imperial === undefined && e.elite === true && e.clues === 0 && e.imperceptible === true);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
