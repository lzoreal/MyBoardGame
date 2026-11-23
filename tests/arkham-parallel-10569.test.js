/* 10569 消失的姐妹：狗链、足迹、真菌洞穴与鳖类混种 */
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
const S = E.SCENARIOS.oa_10569;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_10569', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.int = 99; p.stats.intellect = 99; p.stats.agi = 99; p.actions = 20;
function use(label) {
  const slot = S.locationAbilitiesFor(st, st.locations[p.location], p).findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到能力 ' + label + ' @' + p.location };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
eq('手工保真度', S.fidelity, 'manual');
eq('起点在阿克望', p.location, 'oa_10569_10575');
eq('8 个海岸洞穴地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 8);

p.location = 'oa_10569_10578';
ok('在乱藻海滩找到狗链', use('找到磨损的狗链').ok === true && st.flags.p5SisterChain === true);
p.location = 'oa_10569_10579';
ok('在嶙峋海岸发现足迹', use('发现一串足迹').ok === true && st.flags.p5SisterFoot === true);
ok('两条线索齐全进入第二幕', st.act.stage === 2);

p.location = 'oa_10569_10581';
E.helpers.runScenarioHook(st, 'enterLocation', { inv: p, to: 'oa_10569_10582', from: 'oa_10569_10581' });
ok('进入真菌洞穴进入第三幕', st.act.stage === 3);
const boss = (st.enemies || []).filter((e) => e.key === 'oa_e_10569_10583b' && e.health > 0)[0];
ok('鳖类混种在真菌洞穴生成', !!boss && boss.location === 'oa_10569_10582', boss && boss.health);
if (boss) E.helpers.damageEnemy(st, boss, 99);
ok('击败鳖类混种胜利', st.phase === 'ended' && st.resolution.result === 'win', st.resolution.text);
eq('胜利文本', st.resolution.text, S.winText);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
