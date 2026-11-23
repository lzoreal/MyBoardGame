/* 88001 时运与愚行：潜入、取得泉源与撤离 */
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
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js', 'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js', 'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_88001;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_88001', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.int = 99; p.stats.intellect = 99; p.stats.agi = 99; p.actions = 20; p.clues = 99;
function use(label) {
  const slot = S.locationAbilitiesFor(st, st.locations[p.location], p).findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到能力 ' + label + ' @' + p.location };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
eq('手工保真度', S.fidelity, 'manual');
eq('起点在赌场大厅', p.location, 'oa_88001_88009');
eq('17 个赌场地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 17);

p.location = 'oa_88001_88016';
const sneak = use('潜入管制区');
ok('潜入管制区进入第二幕', sneak.ok === true && st.act.stage === 2, sneak.msg || '');
const guard = (st.enemies || []).filter((e) => e.key === 'oa_e_88001_88035a' && e.health > 0)[0];
ok('赌场警卫在守卫室入场', !!guard && guard.location === 'oa_88001_88018', guard && guard.health);

p.location = 'oa_88001_88022';
const relic = use('取得时运泉源');
ok('取得泉源进入第三幕', relic.ok === true && st.act.stage === 3 && p.p6FortuneRelic === true, relic.msg || '');
const boss = (st.enemies || []).filter((e) => e.key === 'oa_e_88001_88034b' && e.health > 0)[0];
ok('阿里戈里亚加在遗物室生成', !!boss && boss.location === 'oa_88001_88022', boss && boss.health);

p.location = 'oa_88001_88009';
const escape = use('带着时运泉源撤离');
ok('带泉源回到大厅撤离胜利', escape.ok === true && st.phase === 'ended' && st.resolution.result === 'win', escape.msg || '');
eq('胜利文本', st.resolution.text, S.winText);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
