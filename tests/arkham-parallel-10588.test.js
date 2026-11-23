/* 10588 深沼之物：渗坑翻面、北岸勘察、鳄龟混种 */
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
const S = E.SCENARIOS.oa_10588;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_10588', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.will = 99; p.actions = 20; p.clues = 8;
function use(label) {
  const slot = S.locationAbilitiesFor(st, st.locations[p.location], p).findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到能力 ' + label };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
eq('手工保真度', S.fidelity, 'manual');
eq('起点在泥淖沼泽', p.location, 'oa_10588_10593a');
eq('初始只有 7 个沼地地点', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 7);

const survey = use('完成北岸植物勘察');
ok('北岸勘察推进第二幕', survey.ok === true && st.act.stage === 2, survey.msg || '');
const beast = (st.enemies || []).filter((e) => e.p4BogBeast && e.health > 0)[0];
ok('鳄龟混种入场', !!beast && beast.boss === true, beast && beast.name);
eq('混种生命按人数放大', beast && beast.health, 8);

p.location = 'oa_10588_10594a';
const lure = use('诱导鳄龟混种');
ok('诱导混种到相邻沼泽', lure.ok === true && beast.location === 'oa_10588_10594a', lure.msg || '');
if (beast) E.helpers.damageEnemy(st, beast, 99);
ok('击败鳄龟混种胜利', st.phase === 'ended' && st.resolution.result === 'win', st.resolution.text);
eq('胜利文本', st.resolution.text, S.winText);

const sink = E.createInitial([], () => 0.2, { scenario: 'oa_10588', investigators: ['detective'] });
const sp = sink.players[0];
sink.chaos = ['+1'];
sp.location = 'oa_10588_10594a';
sp.actions = 20;
for (let i = 0; i < 2; i++) E.helpers.runScenarioHook(sink, 'roundEnd', {});
eq('两个渗坑轮末翻面：原沼地退场', sink.locations['oa_10588_10594a'].inPlay, false);
eq('翻面后出现开阔水域', sink.locations['oa_10588_10594b'].inPlay, true);
ok('调查员被移到水域', sp.location === 'oa_10588_10594b', sp.location);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
