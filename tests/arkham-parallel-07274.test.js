/* 07274 达贡巢穴：四色钥匙、屏障、三重誓约 */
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
const S = E.SCENARIOS.oa_07274;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_07274', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.int = 99; p.stats.intellect = 99; p.actions = 20; p.clues = 99;
function use(label) {
  const slot = S.locationAbilitiesFor(st, st.locations[p.location], p).findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到能力 ' + label + ' @' + p.location };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
eq('手工保真度', S.fidelity, 'manual');
eq('起点在宏伟入口', p.location, 'oa_07274_07283');
eq('9 个巢穴地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 9);
eq('初始屏障数量', st.flags.p5LairBars.length, 3);
ok('未清除屏障时不能进入邪秽走廊', S.hooks.moveAllowed(st, p, st.locations['oa_07274_07285'], st.locations['oa_07274_07286']) === false);

p.location = 'oa_07274_07284';
ok('取得蓝钥匙', use('取得蓝钥匙').ok === true && st.flags.p5LairKeys.blue === true);
p.location = 'oa_07274_07285';
ok('取得红钥匙', use('取得红钥匙').ok === true && st.flags.p5LairKeys.red === true);
p.location = 'oa_07274_07283';
const open = use('解锁洞穴入口');
ok('3 线索加蓝钥匙解锁入口并进入第二幕', open.ok === true && st.act.stage === 2, open.msg || '');
p.location = 'oa_07274_07290';
const abyss = use('解锁深渊门扉');
ok('4 线索加红钥匙打开深渊门扉并进入第三幕', abyss.ok === true && st.act.stage === 3, abyss.msg || '');
p.location = 'oa_07274_07291';
ok('第一轮削弱仪式', use('破坏仪式').ok === true && st.flags.p5LairRitual === 1);
ok('第二轮削弱仪式', use('破坏仪式').ok === true && st.flags.p5LairRitual === 2);
const end = use('破坏仪式');
ok('第三轮破坏仪式胜利', end.ok === true && st.phase === 'ended' && st.resolution.result === 'win', end.msg || '');
eq('胜利文本', st.resolution.text, S.winText);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
