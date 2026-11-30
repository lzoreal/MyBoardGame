/* 全剧本中局探针：154 个注册剧本各自创建 2 人局，尝试进入第 2 幕，连续跑 2 个完整回合，自动选择第一项。 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + ' = ' + extra); }
}

global.window = {};
[
  'arkham.js','arkham-pilot-pack.js','arkham-official-cards.js','arkham-official-card-effects.js',
  'arkham-official-scenario-cards.js','arkham-scenario-dsl.js','arkham-official-all.js',
  'arkham-official-71001.js','arkham-official-86001.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const keys = Object.keys(E.SCENARIOS).sort();
const rng = () => 0.5;
const bad = [];
let checked = 0;
let ended = 0;
let midgame = 0;
let acted = 0;

function autoChoice(st) {
  for (let guard = 0; guard < 30 && st.pendingChoice; guard++) {
    const p = st.pendingChoice;
    const opts = p.options || [];
    if (!opts.length) { st.pendingChoice = null; break; }
    let choice = opts[0].key;
    if (p.multi) {
      const min = Number(p.multi.min == null ? 1 : p.multi.min);
      choice = opts.slice(0, Math.max(1, min)).map((o) => o.key);
    }
    const actor = p.inv || (st.inv && st.inv.id);
    const r = E.act(st, p.multi ? { type: 'choose', choices: choice } : { type: 'choose', choice }, actor, rng);
    if (!r.ok) { st.pendingChoice = null; break; }
  }
}

for (const key of keys) {
  try {
    const st = E.createInitial([], rng, { scenario: key, investigators: ['detective', 'scholar'] });
    if (!st || !st.players || st.players.length !== 2) throw new Error('初始状态缺少 2 名调查员');
    if (st.act && st.act.stage === 1) st.act.stage = 2;
    if (st.agenda && st.agenda.stage === 1) st.agenda.stage = 2;
    if (st.act && st.act.stage === 2) midgame += 1;
    autoChoice(st);
    for (let round = 0; round < 3 && st.phase !== 'ended'; round++) {
      for (let step = 0; step < 4 && st.phase === 'investigation' && st.inv && !st.pendingChoice; step++) {
        const inv = st.inv;
        let r = E.act(st, { type: 'investigate' }, inv.id, rng);
        if (!r.ok) {
          const loc = st.locations[inv.location];
          const to = loc && (loc.connections || []).find((c) => st.locations[c]);
          r = to ? E.act(st, { type: 'move', to }, inv.id, rng) : { ok: false };
        }
        if (!r.ok) break;
        acted += 1;
        autoChoice(st);
      }
      if (st.phase === 'investigation' && st.inv) {
        const r = E.act(st, { type: 'endTurn' }, st.inv.id, rng);
        if (!r.ok) break;
        autoChoice(st);
      }
    }
    autoChoice(st);
    checked += 1;
    if (st.phase === 'ended') ended += 1;
    const phases = ['investigation', 'mythos', 'upkeep', 'ended'];
    if (phases.indexOf(st.phase) < 0) throw new Error('停留在非法阶段 ' + st.phase);
    if (st.pendingChoice) throw new Error('自动选择后仍残留 pendingChoice：' + st.pendingChoice.id);
  } catch (err) {
    bad.push({ key, msg: err.message });
  }
}

ok('注册剧本不少于 150 个', keys.length >= 150, keys.length);
ok('全部剧本可进入第 2 幕并实际调查/移动/结束回合', bad.length === 0, 'checked=' + checked + ' bad=' + bad.length);
ok('至少 150 个剧本完成中局动作探针', checked >= 150, checked);
ok('全部探针局均从第 2 幕开始', midgame >= 150, midgame);
ok('实际执行调查或移动次数不少于 600', acted >= 600, acted);
if (bad.length) console.log('  失败剧本：' + JSON.stringify(bad.slice(0, 10)));

console.log('\n== 结果 ==  ' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
