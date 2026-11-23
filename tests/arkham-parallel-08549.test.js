/* 08549 致命幻景：破除幻景、决心阈值与记忆阴影 */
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
const S = E.SCENARIOS.oa_08549;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_08549', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.will = 99; p.stats.willpower = 99; p.stats.int = 99; p.stats.intellect = 99; p.stats.agi = 99; p.actions = 20; p.clues = 99;
function use(label) {
  const slot = S.locationAbilitiesFor(st, st.locations[p.location], p).findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到能力 ' + label + ' @' + p.location };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
function clearAt(id) {
  p.location = id;
  return use('破除幻景');
}
eq('手工保真度', S.fidelity, 'manual');
eq('起点在记忆囚笼', p.location, 'oa_08549_08556');
eq('19 个地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 19);

ok('破除第一处幻景', clearAt('oa_08549_08557').ok === true && st.flags.p4MiraResolve === 1);
p.location = 'oa_08549_08558';
const firstGoal = S.locationAbilitiesFor(st, st.locations[p.location], p).find((a) => a.label.indexOf('破除幻景') >= 0);
ok('每处幻景有独立目标', !!firstGoal && firstGoal.label.indexOf('菲奥多西亚号甲板') >= 0 && firstGoal.label.indexOf('顶住海风') >= 0, firstGoal && firstGoal.label);
ok('破除第二处幻景', clearAt('oa_08549_08558').ok === true && st.flags.p4MiraResolve === 2);
ok('破除第三处幻景', clearAt('oa_08549_08559').ok === true && st.flags.p4MiraResolve === 3);
p.location = 'oa_08549_08556';
ok('3 点决心进入第二幕', use('直面内心恶魔').ok === true && st.act.stage === 2);

ok('第四处幻景', clearAt('oa_08549_08560').ok === true && st.flags.p4MiraResolve === 4);
ok('第五处幻景', clearAt('oa_08549_08561').ok === true && st.flags.p4MiraResolve === 5);
p.location = 'oa_08549_08556';
ok('5 点决心进入第三幕', use('直面内心恶魔').ok === true && st.act.stage === 3);

ok('第六处幻景', clearAt('oa_08549_08562').ok === true && st.flags.p4MiraResolve === 6);
ok('第七处幻景', clearAt('oa_08549_08563').ok === true && st.flags.p4MiraResolve === 7);
p.location = 'oa_08549_08556';
const win = use('直面内心恶魔');
ok('7 点决心走出记忆囚笼', win.ok === true && st.phase === 'ended' && st.resolution.result === 'win', win.msg || '');
eq('胜利文本', st.resolution.text, S.winText);

const shade = E.createInitial([], () => 0.2, { scenario: 'oa_08549', investigators: ['detective'] });
shade.chaos = ['+1'];
E.helpers.advanceAgenda(shade);
const e = (shade.enemies || []).filter((x) => x.key === 'p4MemoryShade' && x.health > 0)[0];
ok('第二议程生成记忆阴影', !!e && e.location === 'oa_08549_08558', e && e.location);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
