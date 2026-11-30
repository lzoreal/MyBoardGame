/* 51032《重返血色祭坛》1:1 验收：7 张新地点固定替换、受雇枪手、检索与地点被动 */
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
const SC = E.SCENARIOS.oa_51032;
const make = () => {
  const st = E.createInitial([], () => 0.2, { scenario: 'oa_51032', investigators: ['detective', 'scholar'] });
  SC.hooks.setup(st, {});
  return st;
};
const locId = (card) => Object.keys(SC.locations).find((k) => String(SC.locations[k].cardId) === String(card));
const L = {};
['51033', '51034', '51035', '51036', '51037', '51038', '51039'].forEach((c) => { L[c] = locId(c); });

const st = make();
const cards = Object.keys(st.locations).map((id) => String(st.locations[id].cardId)).sort();
ok('开局只有 51033–51039 七张新地点和隐藏密室', cards.join(',') === '02214,51033,51034,51035,51036,51037,51038,51039', cards.join(','));
ok('不再保留基础版本村庄地点', !st.locations['02203'] && !st.locations['02205'] && !st.locations['02207']
  && !st.locations['02209'] && !st.locations['02211'] && !st.locations['02213']);
ok('公共空地 51033 为起点并已揭示', st.start === L['51033'] && st.locations[L['51033']].revealed === true, st.start);
ok('公共空地连接全部六处村庄和隐藏密室', (st.locations[L['51033']].links || []).length === 7);
ok('六处村庄各自连接公共空地与隐藏密室', ['51034', '51035', '51036', '51037', '51038', '51039']
  .every((c) => st.locations[L[c]] && st.locations[L[c]].links.indexOf(L['51033']) >= 0 && st.locations[L[c]].links.indexOf('02214') >= 0));
ok('51034 隐藏 3 / 线索 2', st.locations[L['51034']].shroud === 3 && st.locations[L['51034']].clues === 2);
ok('51035 隐藏 2 / 线索 3', st.locations[L['51035']].shroud === 2 && st.locations[L['51035']].clues === 3);
ok('51036 隐藏 3 / 线索 1', st.locations[L['51036']].shroud === 3 && st.locations[L['51036']].clues === 1);
ok('51037 隐藏 1 / 线索 1', st.locations[L['51037']].shroud === 1 && st.locations[L['51037']].clues === 1);
ok('51038 隐藏 2 / 线索 1', st.locations[L['51038']].shroud === 2 && st.locations[L['51038']].clues === 1);
ok('51039 隐藏 4 / 线索 1', st.locations[L['51039']].shroud === 4 && st.locations[L['51039']].clues === 1);

ok('遭遇牌库放入 2 张受雇枪手', (st.encounter.deck || []).filter((c) => String(c.key) === 'rt51040').length === 2);
const hired = H.spawnEnemy(st, 'rt51040', L['51033']);
ok('受雇枪手 3/1/4、伤害 1 恐惧 1', hired && hired.fight === 3 && hired.evade === 1
  && hired.health === 4 && hired.damage === 1 && hired.horror === 1);
ok('受雇枪手具有猎手与资源最多猎物', hired && hired.hunter === true && hired.preyResources === true);

const criminal = { id: 'eTestCriminal', name: '测试罪犯', traits: '类人. 罪犯', health: 3, fight: 3, evade: 2 };
st.enemies.push(criminal);
H.runScenarioHook(st, 'enemySpawned', { enemy: criminal });
ok('每位罪犯敌人获得猎手与资源最多猎物', criminal.hunter === true && criminal.preyResources === true);

const s33 = make();
s33.inv.location = L['51033'];
H.runScenarioHook(s33, 'enterLocation', { inv: s33.inv, location: s33.locations[L['51033']] });
ok('公共空地不能抽取和拿资源', s33.inv.noDrawActions === true && s33.inv.noResourceActions === true);

const s37 = make();
s37.inv.location = L['51037'];
H.runScenarioHook(s37, 'enterLocation', { inv: s37.inv, location: s37.locations[L['51037']] });
ok('自治教堂揭示检索绑架！并抽取', s37.encounterCurrent && s37.encounterCurrent.id === '02220',
  s37.encounterCurrent && s37.encounterCurrent.id);

const s39 = make();
s39.inv.location = L['51039'];
H.runScenarioHook(s39, 'clueGained', { inv: s39.inv, amount: 1, location: s39.locations[L['51039']] });
ok('学校发现线索后检索百口之物的仆人并生成', (s39.enemies || []).some((e) => e.name === '百口之物的仆人'));

const sChase = make();
sChase.inv.location = L['51033'];
const gun = H.spawnEnemy(sChase, 'rt51040', L['51034']);
H.runEncounterEffect('rt51032Chase', sChase, { id: '02099', name: '紧追不舍' }, Math.random, sChase.inv);
ok('紧追不舍：未交战罪犯朝你移动并交战攻击', gun.location === L['51033'] && gun.engaged === true && sChase.inv.damage === 1,
  gun.location + '/' + gun.engaged + '/d' + sChase.inv.damage);
ok('紧追不舍带有险境与涌动', SC.encounterSurge(sChase, sChase.inv, { id: '02099' }) === true);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
