/* 官方剧本全量接入：150 个自动生成的引擎可玩版 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

global.window = {};
require(path.join(__dirname, '..', 'js', 'games', 'arkham.js'));
require(path.join(__dirname, '..', 'js', 'games', 'arkham-pilot-pack.js'));
require(path.join(__dirname, '..', 'js', 'games', 'arkham-official-core.js'));
require(path.join(__dirname, '..', 'js', 'games', 'arkham-official-all.js'));
const E = global.window.ArkhamEngine;
const ids = Object.keys(E.SCENARIOS).filter((id) => id.startsWith('oa_'));
eq('自动生成剧本数量', ids.length, 150);
eq('官方核心三章仍在', ['official_gathering', 'official_midnight', 'official_devourer'].every((id) => !!E.SCENARIOS[id]), true);

let structural = 0;
for (const id of ids) {
  const sc = E.SCENARIOS[id];
  const locs = Object.keys(sc.locations || {});
  const ok0 = !!sc.start && !!sc.locations[sc.start] && locs.length >= 3
    && Array.isArray(sc.act) && sc.act.length >= 2
    && (sc.noAgenda || (Array.isArray(sc.agenda) && sc.agenda.length >= 2))
    && Array.isArray(sc.encounters) && sc.encounters.length > 0
    && sc.act.every((a) => Number.isFinite(Number(a.clues)))
    && (sc.agenda || []).every((a) => Number.isFinite(Number(a.doom)))
  if (!ok0) { fail++; console.log('  FAIL 结构 ' + id + ' ' + sc.name); }
  else structural++;
  for (const lid of locs) {
    const l = sc.locations[lid];
    if (!Number.isFinite(l.clues) || !Number.isFinite(l.shroud) || !l.id) {
      fail++; console.log('  FAIL 地点 ' + id + ' ' + lid);
    }
  }
  for (const c of sc.encounters) {
    if (!c.key) { fail++; console.log('  FAIL 遭遇 ' + id); }
  }
}
eq('150 个剧本结构完整', structural, 150);

let simulated = 0;
const failures = [];
for (const id of ids) {
  const sc = E.SCENARIOS[id];
  let st = E.createInitial([], Math.random, { scenario: id });
  if (!st || !st.inv || st.inv.location !== sc.start) {
    failures.push(id + ': 开局失败');
    continue;
  }
  let advanced = true;
  const lastStage = sc.act[sc.act.length - 1].stage;
  for (let guard = 0; guard < 30 && st.phase !== 'ended' && st.act.stage < lastStage; guard++) {
    st.inv.clues = Math.max(2, Number(st.act.clues) * 2);
    st.inv.actions = 3;
    const r = E.act(st, { type: 'advanceAct' }, st.inv.id, Math.random);
    if (!r || !r.state) { advanced = false; failures.push(id + ': 推进失败 ' + (r && r.msg)); break; }
    st = r.state;
  }
  if (advanced && st.phase !== 'ended' && st.act.stage === lastStage) {
    st.inv.clues = Math.max(2, Number(st.act.clues) * 2);
    st.inv.actions = 3;
    const r = E.act(st, { type: 'advanceAct' }, st.inv.id, Math.random);
    if (r && r.state) st = r.state;
  }
  if (!advanced || st.phase === 'ended') {
    if (st.phase === 'ended' && st.resolution && st.resolution.result === 'win') simulated++;
    else if (!advanced) failures.push(id + ': 未结束');
    continue;
  }
  if (sc.boss) {
    const boss = (st.enemies || []).find((e) => e.boss);
    if (!boss) { failures.push(id + ': 首领未生成'); continue; }
    st.inv.location = boss.location;
    st.inv.stats.combat = 20;
    boss.health = 1;
    for (let guard = 0; guard < 20 && st.phase !== 'ended'; guard++) {
      st.inv.actions = 3;
      const r = E.act(st, { type: 'fight', enemy: boss.id }, st.inv.id, Math.random);
      if (!r || !r.state) { failures.push(id + ': 战斗失败 ' + (r && r.msg)); break; }
      st = r.state;
    }
    if (st.phase === 'ended' && st.resolution && st.resolution.result === 'win') simulated++;
    else failures.push(id + ': 首领未击败');
  } else if (st.phase === 'ended' && st.resolution && st.resolution.result === 'win') {
    simulated++;
  } else {
    failures.push(id + ': 无首领未胜利');
  }
}
eq('150 个剧本都能走到胜利', simulated, 150);
if (failures.length) {
  console.log('失败明细：');
  failures.slice(0, 20).forEach((x) => console.log('  ' + x));
  fail += 1;
}

console.log('\n通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
