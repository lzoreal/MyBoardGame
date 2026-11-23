/* 08596 失落之峰：高度、线索丢失、探险支援与登顶 */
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
const S = E.SCENARIOS.oa_08596;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_08596', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.agi = 99; p.stats.agility = 99; p.actions = 20; p.clues = 5;
function use(label) {
  const slot = S.locationAbilitiesFor(st, st.locations[p.location], p).findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到能力 ' + label };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
eq('手工保真度', S.fidelity, 'manual');
eq('起点在深厚积雪', p.location, 'oa_08596_08600');
eq('8 个高度地点入场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 8);

const climb = E.act(st, { type: 'move', to: 'oa_08596_08601' }, p.id, () => 0.2);
ok('移动到白色断崖', climb.ok === true, climb.msg || '');
eq('移动后线索归零', p.clues, 0);

const supply = use('搜寻探险支援');
ok('取得探险支援', supply.ok === true && p.p4PeakExpedition === true, supply.msg || '');
p.location = 'oa_08596_08607';
const summit = use('登顶');
ok('携带探险支援登顶胜利', summit.ok === true && st.phase === 'ended' && st.resolution.result === 'win', summit.msg || '');
eq('胜利文本', st.resolution.text, S.winText);

const ag = E.createInitial([], () => 0.2, { scenario: 'oa_08596', investigators: ['detective'] });
ag.chaos = ['+1'];
E.helpers.advanceAct(ag);
const guard = (ag.enemies || []).filter((e) => e.key === 'oa_e_08596_08609' && e.health > 0)[0];
ok('第二幕生成拘束型古老者', !!guard && guard.location === 'oa_08596_08604', guard && guard.name);
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
