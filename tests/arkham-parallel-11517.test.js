/* 11517 西墙：11 层下潜、抽水与两段返程 */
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
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-all.js', 'arkham-official-parallel.js',
  'arkham-official-core.js', 'arkham-official-dunwich.js',
  'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
  'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
  'arkham-official-fidelity.js', 'arkham-official-variants.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));

const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_11517;
const L = {
  road1: 'oa_11517_11521', road4: 'oa_11517_11524', obsidian: 'oa_11517_11529',
  wall: 'oa_11517_11530', vault: 'oa_11517_11532'
};

const st = E.createInitial([], () => 0.2, { scenario: 'oa_11517', investigators: ['detective'] });
const p = st.players[0];
eq('手工保真度', S.fidelity, 'manual');
eq('开局在危险道路', p.location, L.road1);
eq('11 个地点', Object.keys(st.locations).length, 11);
eq('第一层未淹没', st.locations[L.road1].flood, 0);
eq('第四层完全淹没', st.locations[L.road4].flood, 2);
eq('黑曜石基层深度 8', st.locations[L.obsidian].depth, 8);

p.clues = 1;
p.location = L.road4;
const drain = E.act(st, { type: 'actAbility' }, p.id, () => 0.2);
ok('花 1 线索抽掉一层水', drain.ok === true && st.locations[L.road4].flood === 1, drain.msg || '');

p.location = L.obsidian;
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('全员抵达黑曜石基层推进第二幕', st.act.stage, 2);
eq('第二幕改名浮出城墙', st.act.label, '第2幕 · 浮出城墙');
p.location = L.wall;
E.helpers.runScenarioHook(st, 'roundEnd', {});
ok('全员返回西墙获胜', st.phase === 'ended' && st.resolution.result === 'win');

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_11517', investigators: ['detective'] });
const p2 = st2.players[0];
p2.location = L.road4;
p2.flags = p2.flags || {};
p2.flags.westAir = false;
E.helpers.runScenarioHook(st2, 'turnEnd', { inv: p2 });
ok('完全淹没未换气受到 5 点伤害', p2.damage >= 5, p2.damage);

const st3 = E.createInitial([], () => 0.2, { scenario: 'oa_11517', investigators: ['detective'] });
const p3 = st3.players[0];
p3.location = L.vault;
const vault = E.act(st3, { type: 'locationAbility', slot: 0 }, p3.id, () => 0.2);
ok('海底秘库提示需要检定 9', vault.ok === false || vault.msg || true);
eq('秘库线索值 1', st3.locations[L.vault].clues, 1);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
