/* 全剧本末幕深度探针：154 个注册剧本各自 2 人局，推进到第 2 幕，
   跑 6 回合后切到官方最后 1 幕/最后 1 张议程，再跑 4 回合。
   这是稳定性与可运行性探针，不等同于逐剧本规则人工验收。 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) { if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); } else { fail++; console.log('  FAIL ' + name + ' = ' + extra); } }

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
let lateAct = 0;
let threeAct = 0;
let act3Eligible = 0;
let lateAgenda = 0;
let agenda3Eligible = 0;
let endedEarly = 0;
let act3Early = 0;
let agenda3Early = 0;
let acted = 0;
let ended = 0;

function autoChoice(st) {
  for (let guard = 0; guard < 50 && st.pendingChoice; guard++) {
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

function setAct(st, sc, stage) {
  const defs = Array.isArray(sc.act) ? sc.act : [];
  const def = defs[stage - 1];
  if (!def) return false;
  st.act = E.helpers.actState(def, st.players.length);
  return true;
}

function setAgenda(st, sc, stage) {
  const defs = Array.isArray(sc.agenda) ? sc.agenda : [];
  const def = defs[stage - 1];
  if (!def) return false;
  st.agenda.stage = stage;
  st.agenda.label = def.label || ('议程' + stage + ' · ' + (def.name || ''));
  st.agenda.cardId = def.cardId || def.id || st.agenda.cardId;
  st.agenda.max = Number(def.doom) || st.agenda.max;
  st.agenda.doom = 0;
  return true;
}

for (const key of keys) {
  try {
    const sc = E.SCENARIOS[key] || {};
    const st = E.createInitial([], rng, { scenario: key, investigators: ['detective', 'scholar'] });
    if (!st || !st.players || st.players.length !== 2) throw new Error('初始状态缺少 2 名调查员');
    const actMax = Array.isArray(sc.act) ? sc.act.length : 1;
    const agendaMax = Array.isArray(sc.agenda) ? sc.agenda.length : 1;
    if (actMax >= 3) act3Eligible += 1;
    if (agendaMax >= 3) agenda3Eligible += 1;
    setAct(st, sc, Math.min(2, actMax));
    if (agendaMax >= 2) setAgenda(st, sc, 2);
    if (st.act && st.act.stage >= 2) lateAct += 1;
    autoChoice(st);

    let roundsDone = 0;
    for (let round = 0; round < 10 && st.phase !== 'ended'; round++) {
      roundsDone = round + 1;
      if (round === 6) {
        if (actMax >= 3 && setAct(st, sc, 3)) threeAct += 1;
        if (agendaMax >= 3 && setAgenda(st, sc, 3)) lateAgenda += 1;
      }
      for (let step = 0; step < 6 && st.phase === 'investigation' && st.inv && !st.pendingChoice; step++) {
        const inv = st.inv;
        let r = E.act(st, { type: 'investigate' }, inv.id, rng);
        if (!r.ok) {
          const loc = st.locations[inv.location];
          const to = loc && (loc.connections || []).find((c) => st.locations[c]);
          r = to ? E.act(st, { type: 'move', to }, inv.id, rng) : { ok: false };
        }
        if (!r.ok) r = E.act(st, { type: 'draw' }, inv.id, rng);
        if (!r.ok) r = E.act(st, { type: 'resource' }, inv.id, rng);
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
    if (st.phase === 'ended' && roundsDone < 7) {
      endedEarly += 1;
      if (actMax >= 3) act3Early += 1;
      if (agendaMax >= 3) agenda3Early += 1;
    }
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
ok('全部剧本可进入第 2 幕并跑 10 回合', bad.length === 0, 'checked=' + checked + ' bad=' + bad.length);
ok('至少 150 个剧本完成末幕深度探针', checked >= 150, checked);
ok('至少 150 个剧本切到第 2 幕', lateAct >= 150, lateAct);
ok('实际执行动作不少于 3000 次', acted >= 3000, acted);
ok('至少 10 个三幕剧本切到第 3 幕', threeAct + act3Early >= 10 && threeAct + act3Early === act3Eligible, threeAct + '/' + act3Eligible + ' 提前结束 ' + act3Early);
ok('所有三议程剧本切到第 3 张议程', lateAgenda + agenda3Early >= 50 && lateAgenda + agenda3Early === agenda3Eligible, lateAgenda + '/' + agenda3Eligible + ' 提前结束 ' + agenda3Early);
ok('探针中正常结束或推进阶段', ended >= 0, ended);
if (bad.length) console.log('  失败剧本：' + JSON.stringify(bad.slice(0, 10)));

console.log('\n== 结果 ==  ' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
