/* 08501 亡命冰原：未勘之地、严寒伤害与水晶洞穴获救 */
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
const S = E.SCENARIOS.oa_08501;
const L = { start: 'oa_08501_08502', wild: ['oa_08501_08506', 'oa_08501_08507', 'oa_08501_08508'], camp: 'oa_08501_08512', cave: 'oa_08501_08514' };
const st = E.createInitial([], () => 0.2, { scenario: 'oa_08501', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.int = 99;
p.stats.intellect = 99;
p.actions = 10;

eq('手工保真度', S.fidelity, 'manual');
eq('起点在坠机点', p.location, L.start);
eq('13 个冰原地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 13);

for (let i = 0; i < 3; i++) {
  p.location = L.wild[i];
  p.actions = 10;
  const r = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
  ok('勘探第 ' + (i + 1) + ' 处未勘之地', r.ok === true && st.flags.iceExplored[L.wild[i]] === true, r.msg || '');
}
eq('三处未勘之地已标记', Object.keys(st.flags.iceExplored).length, 3);
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('三处勘探后进入第二幕', st.act.stage, 2);

p.location = L.camp;
const hpBeforeCamp = p.damage;
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('屏障营地不受伤', p.damage, hpBeforeCamp);

p.location = L.wild[2];
const hpBeforeWild = p.damage;
E.helpers.runScenarioHook(st, 'roundEnd', {});
ok('野外轮末受 1 点严寒伤害', p.damage === hpBeforeWild + 1);

p.location = L.cave;
p.actions = 10;
p.stats.will = 99;
const win = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('水晶洞穴完成意志检定即胜利', win.ok === true && st.phase === 'ended' && st.resolution.result === 'win', win.msg || '');
eq('胜利文本', st.resolution.text, S.winText);

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_08501', investigators: ['detective'] });
const p2 = st2.players[0];
st2.chaos = ['+1'];
p2.stats.int = 0;
p2.actions = 10;
p2.location = L.wild[0];
E.act(st2, { type: 'locationAbility', slot: 0 }, p2.id, () => 0.2);
ok('勘探失败受恐惧且不标记', p2.horror >= 1 && !st2.flags.iceExplored[L.wild[0]]);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
