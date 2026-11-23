/* 09520 死亡酷暑：苋、拉辛·法瑞与四轮平民被害 */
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
const S = E.SCENARIOS.oa_09520;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_09520', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.will = 99; p.stats.willpower = 99; p.actions = 20; p.clues = 2;
function use(label) {
  const slot = S.locationAbilitiesFor(st, st.locations[p.location], p).findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到能力 ' + label + ' @' + p.location };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
eq('手工保真度', S.fidelity, 'manual');
eq('起点在马拉喀什火车站', p.location, 'oa_09520_09526');
eq('10 个马拉喀什地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 10);

p.location = 'oa_09520_09530';
const find = use('在花园里找到苋');
ok('找到苋并进入第二幕', find.ok === true && st.act.stage === 2, find.msg || '');
const amaranth = (st.enemies || []).filter((e) => e.key === 'oa_e_09520_09537' && e.health > 0)[0];
ok('苋在仪式地生成', !!amaranth && amaranth.location === 'oa_09520_09530', amaranth && amaranth.health);
const rasin = (st.enemies || []).filter((e) => e.key === 'oa_e_09520_09538' && e.health > 0)[0];
ok('第二幕拉辛·法瑞入场', !!rasin && rasin.location === 'oa_09520_09528', rasin && rasin.health);

if (amaranth) E.helpers.damageEnemy(st, amaranth, 99);
ok('击败苋进入第三幕', st.act.stage === 3);
if (rasin) E.helpers.damageEnemy(st, rasin, 99);
ok('击败拉辛·法瑞后胜利', st.phase === 'ended' && st.resolution.result === 'win', st.resolution.text);
eq('胜利文本', st.resolution.text, S.winText);

const heat = E.createInitial([], () => 0.2, { scenario: 'oa_09520', investigators: ['detective'] });
const hp = heat.players[0];
heat.chaos = ['+1'];
hp.stats.will = 99; hp.stats.willpower = 99; hp.clues = 2; hp.actions = 20; hp.location = 'oa_09520_09530';
const huse = (label) => {
  const slot = S.locationAbilitiesFor(heat, heat.locations[hp.location], hp).findIndex((a) => a.label.indexOf(label) >= 0);
  hp.actions = 20;
  return E.act(heat, { type: 'locationAbility', slot: slot }, hp.id, () => 0.2);
};
huse('在花园里找到苋');
for (let i = 0; i < 4; i++) E.helpers.runScenarioHook(heat, 'roundEnd', {});
ok('四轮平民被害后仪式推进第三幕', heat.act.stage === 3 && heat.flags.p5HotCivilians === 4, 'civ=' + heat.flags.p5HotCivilians);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
