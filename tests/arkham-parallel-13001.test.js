/* 13001 血河：昼夜双面、搜寻朱莉娅与三处诱饵 */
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
const S = E.SCENARIOS.oa_13001;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_13001', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.int = 99; p.stats.intellect = 99; p.actions = 20; p.clues = 99;
function use(label) {
  const slot = S.locationAbilitiesFor(st, st.locations[p.location], p).findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到能力 ' + label };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
eq('手工保真度', S.fidelity, 'manual');
eq('起点在水街黎明面', p.location, 'oa_13001_13008');
eq('初始只开放 8 个黎明地点', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 8);
ok('黄昏面初始不在场', st.locations['oa_13001_13009'].inPlay === false);

p.location = 'oa_13001_13018';
const find = use('搜寻朱莉娅');
ok('在无人岛找到朱莉娅并进入第二幕', find.ok === true && st.act.stage === 2, find.msg || '');
const julia = (st.enemies || []).filter((e) => e.key === 'p5BloodJulia' && e.health > 0)[0];
ok('朱莉娅在无人岛生成', !!julia && julia.location === 'oa_13001_13018', julia && julia.location);

p.location = julia.location;
ok('第一处诱饵', use('布置诱饵').ok === true && st.flags.p5BloodBait === 1);
ok('第二处诱饵', use('布置诱饵').ok === true && st.flags.p5BloodBait === 2);
const third = use('布置诱饵');
ok('第三处诱饵逼出朱莉娅并胜利', third.ok === true && st.phase === 'ended' && st.resolution.result === 'win', third.msg || '');

const night = E.createInitial([], () => 0.2, { scenario: 'oa_13001', investigators: ['detective'] });
const np = night.players[0];
night.chaos = ['+1'];
np.location = 'oa_13001_13008';
E.helpers.advanceAgenda(night);
ok('第一夜切换到黄昏面', night.locations['oa_13001_13009'].inPlay === true && night.locations['oa_13001_13008'].inPlay === false);
ok('调查员被带到同一条街的黄昏面', np.location === 'oa_13001_13009', np.location);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
