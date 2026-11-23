/* 11612 远古宫廷：大升降机、撤退、淹没档案馆与有翼看守 */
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
const S = E.SCENARIOS.oa_11612;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_11612', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.agi = 99; p.actions = 20; p.clues = 4;
function use(label) {
  const slot = S.locationAbilitiesFor(st, st.locations[p.location], p).findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到能力 ' + label };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
eq('手工保真度', S.fidelity, 'manual');
eq('起点在西前厅', p.location, 'oa_11612_11619');
eq('12 个地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 12);

const lift = use('操作大升降机');
ok('操作升降机进入第二幕', lift.ok === true && st.act.stage === 2 && st.flags.p4RoyElevatorOpen === true, lift.msg || '');
eq('全队被送入大升降机', p.location, 'oa_11612_11622');

p.location = 'oa_11612_11621';
const escape = use('从扭曲窄道撤退');
ok('从扭曲窄道撤退胜利', escape.ok === true && st.phase === 'ended' && st.resolution.result === 'win', escape.msg || '');
eq('胜利文本', st.resolution.text, S.winText);

const flood = E.createInitial([], () => 0.2, { scenario: 'oa_11612', investigators: ['detective'] });
const fp = flood.players[0];
flood.chaos = ['+1'];
E.helpers.advanceAgenda(flood);
eq('议程推进到第二幕', flood.agenda.stage, 2);
const guard = (flood.enemies || []).filter((e) => e.key === 'p4RoyWingedGuard' && e.health > 0)[0];
ok('第二议程生成有翼看守', !!guard && guard.location === 'oa_11612_11626', guard && guard.name);
fp.location = 'oa_11612_11628';
const hp = fp.damage, hor = fp.horror;
E.helpers.runScenarioHook(flood, 'roundEnd', {});
ok('淹没档案库轮末受伤', fp.damage > hp && fp.horror > hor, 'dmg=' + fp.damage + ' horror=' + fp.horror);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
