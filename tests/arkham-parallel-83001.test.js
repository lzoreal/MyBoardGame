/* 83001 永恒沉睡：六张证据、沙漠入口、沉梦者与奈斯 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
function eq(name, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) { pass++; console.log('  ok   ' + name + ' = ' + a); }
  else { fail++; console.log('  FAIL ' + name + ' got=' + a + ' want=' + b); }
}
global.window = {};
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-all.js', 'arkham-official-parallel.js',
  'arkham-official-core.js', 'arkham-official-dunwich.js',
  'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
  'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
  'arkham-official-fidelity.js', 'arkham-official-variants.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));

const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_83001;
const L = {
  street: 'oa_83001_83008', bazaar: 'oa_83001_83009', museum: 'oa_83001_83010',
  suburb: 'oa_83001_83011', temple: 'oa_83001_83012', desert: 'oa_83001_83028'
};
const cairo = [L.street, L.bazaar, L.museum, L.suburb, L.temple];

const st = E.createInitial([], () => 0.2, { scenario: 'oa_83001', investigators: ['detective'] });
const p = st.players[0];
eq('手工保真度', S.fidelity, 'manual');
eq('开局在开罗街道', p.location, L.street);
eq('6 个地点（含沙漠入口）', Object.keys(st.locations).length, 6);
eq('沙漠入口尚未入场', st.locations[L.desert].inPlay, false);
eq('深渊之力起始 0', st.flags.abyssForce, 0);

p.clues = 6;
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('6 张证据推进第二幕', st.act.stage, 2);
eq('第二幕移到沙漠入口', p.location, L.desert);
ok('开罗地点在第二幕隐藏', cairo.every((id) => st.locations[id].inPlay === false));
eq('沙漠入口有 3 条线索', st.locations[L.desert].clues, 3);

p.location = L.desert;
p.clues = 3;
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('第二幕花 3 线索进入第三幕', st.act.stage, 3);
eq('第三幕回到开罗街道', p.location, L.street);
const boss = st.enemies.find((e) => e.key === 'oa_e_83001_83013');
ok('奈斯在开罗街道生成', !!boss && boss.location === L.street);
eq('奈斯 5 生命', boss.health, 5);
ok('每个开罗地点 1 个沉梦者', cairo.every((id) => st.locations[id].dreamers === 1));

p.stats.will = 99;
p.actions = 10;
st.chaos = ['+1'];
let woke = 0;
for (const id of cairo) {
  p.location = id;
  const r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
  ok('叫醒沉梦者 ' + id.slice(-5), r.ok === true, r.msg || '');
  if (r.ok) woke++;
}
eq('共叫醒 5 名沉梦者', woke, 5);
ok('奈斯生命归零并胜利', st.phase === 'ended' && st.resolution.result === 'win');

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_83001', investigators: ['detective'] });
const p2 = st2.players[0];
E.helpers.runScenarioHook(st2, 'agendaAdvanced', { stage: 2, from: 1 });
eq('议程翻面深渊之力 +1', st2.flags.abyssForce, 1);
ok('议程翻面同时推进第一幕', st2.act.stage === 2);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
