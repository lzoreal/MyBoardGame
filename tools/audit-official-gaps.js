/* 对核心三章 + Dunwich 八章做官方卡面 vs 引擎配置的逐卡对表。
   输出明确缺口：未登记卡、数值不一致、文本存在但无专属效果入口。 */
const path = require('path');
const fs = require('fs');
global.window = {};
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-core.js', 'arkham-official-dunwich.js', 'arkham-official-carcosa.js',
  'arkham-official-tfa.js'
].forEach((f) => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SCENARIO_SOURCE = [
  fs.readFileSync(path.join(__dirname, '..', 'js', 'games', 'arkham-official-core.js'), 'utf8'),
  fs.readFileSync(path.join(__dirname, '..', 'js', 'games', 'arkham-official-dunwich.js'), 'utf8'),
  fs.readFileSync(path.join(__dirname, '..', 'js', 'games', 'arkham-official-carcosa.js'), 'utf8'),
  fs.readFileSync(path.join(__dirname, '..', 'js', 'games', 'arkham-official-tfa.js'), 'utf8')
].join('\n');
const idx = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'arkham', 'official-scenario-index.json'), 'utf8'));

const TARGETS = [
  ['01104', 'official_gathering'], ['01120', 'official_midnight'], ['01142', 'official_devourer'],
  ['02041', 'oa_02041'], ['02062', 'oa_02062'], ['02118', 'oa_02118'], ['02159', 'oa_02159'],
  ['02195', 'oa_02195'], ['02236', 'oa_02236'], ['02274', 'oa_02274'], ['02311', 'oa_02311'],
  ['03043', 'oa_03043'], ['03061', 'oa_03061'], ['03120', 'oa_03120'], ['03159', 'oa_03159'],
  ['03200', 'oa_03200'], ['03240', 'oa_03240'], ['03274', 'oa_03274'], ['03316', 'oa_03316'],
  ['04043', 'oa_04043'], ['04054', 'oa_04054'], ['04113', 'oa_04113'], ['04161', 'oa_04161']
];

function keyToId(k) { return /^\d{5}$/.test(k) ? k : null; }
function num(v) { return v == null || v === '' ? null : Number(v); }
function eqNum(a, b) { return (a == null && b == null) || Number(a) === Number(b); }

function implemented(s) {
  const out = { acts: new Set(), agendas: new Set(), locations: new Set(), enemies: new Set(), encounters: new Set() };
  (s.act || []).forEach((a) => { if (a.id) out.acts.add(a.id); if (a.cardId) out.acts.add(a.cardId); });
  (s._actSpec || []).forEach((a) => {
    if (a.id) out.acts.add(a.id);
    if (a.cardId) out.acts.add(a.cardId);
    Object.values(a.cardIdsByFlag || {}).forEach((id) => out.acts.add(id));
  });
  (s.actTracks || []).forEach((t) => (t.defs || []).forEach((a) => {
    if (a.id) out.acts.add(a.id);
    if (a.cardId) out.acts.add(a.cardId);
  }));
  (s.agenda || []).forEach((a) => { if (a.id) out.agendas.add(a.id); if (a.cardId) out.agendas.add(a.cardId); });
  (s._agendaSpec || []).forEach((a) => {
    if (a.id) out.agendas.add(a.id);
    if (a.cardId) out.agendas.add(a.cardId);
    Object.values(a.cardIdsByFlag || {}).forEach((id) => out.agendas.add(id));
  });
  Object.entries(s.locations || {}).forEach(([k, v]) => { out.locations.add(k); if (v.cardId) out.locations.add(v.cardId); });
  Object.entries(s._locSpec || {}).forEach(([k, v]) => { out.locations.add(k); if (v.cardId) out.locations.add(v.cardId); });
  Object.entries(s.enemies || {}).forEach(([k, v]) => { out.enemies.add(k); if (v.cardId) out.enemies.add(v.cardId); });
  Object.entries(s._enemySpec || {}).forEach(([k, v]) => { out.enemies.add(k); if (v.cardId) out.enemies.add(v.cardId); });
  (s.encounters || []).forEach((c) => { [c.key, c.id, c.cardId].filter(Boolean).forEach((x) => out.encounters.add(x)); });
  (s._encounterSpec || []).forEach((c) => { [c.key, c.id, c.cardId].filter(Boolean).forEach((x) => out.encounters.add(x)); });
  return out;
}

function sourceFor(sid) {
  const marker = "scenarioId: '" + sid + "'";
  const at = SCENARIO_SOURCE.indexOf(marker);
  if (at < 0) return SCENARIO_SOURCE;
  const start = SCENARIO_SOURCE.lastIndexOf('E.defineScenario', at);
  const next = SCENARIO_SOURCE.indexOf('E.defineScenario', at);
  return SCENARIO_SOURCE.slice(start, next < 0 ? SCENARIO_SOURCE.length : next);
}

function presentAnywhere(s, id) {
  return SCENARIO_SOURCE.includes(id);
}

function specByCard(s, id) {
  return (Object.values(s.enemies || {}).concat(Object.values(s._enemySpec || {})))
    .find((e) => e && (e.cardId === id || e.card === id)) || null;
}
function locByCard(s, id) {
  const a = Object.entries(s.locations || {}).find(([k, v]) => k === id || v.cardId === id);
  if (a) return a;
  const b = Object.entries(s._locSpec || {}).find(([k, v]) => k === id || (v && v.cardId === id));
  return b || null;
}
function actByCard(s, id) {
  const direct = (s.act || []).find((a) => a.id === id || a.cardId === id);
  if (direct) return direct;
  const spec = (s._actSpec || []).find((a) => a.id === id || a.cardId === id || Object.values(a.cardIdsByFlag || {}).includes(id));
  if (!spec) return null;
  const flag = Object.keys(spec.cardIdsByFlag || {}).find((k) => spec.cardIdsByFlag[k] === id);
  if (flag && spec.cluesByFlag && spec.cluesByFlag[flag] != null) {
    return Object.assign({}, spec, { clues: spec.cluesByFlag[flag] });
  }
  return spec;
}
function agendaByCard(s, id) {
  return (s.agenda || []).find((a) => a.id === id || a.cardId === id) ||
    (s._agendaSpec || []).find((a) => a.id === id || a.cardId === id || Object.values(a.cardIdsByFlag || {}).includes(id)) || null;
}
function encounterByCard(s, id) {
  return (s.encounters || []).find((c) => c.id === id || c.key === id || c.cardId === id) || null;
}

function hasEffectEntry(obj) {
  if (!obj) return false;
  return !!(obj.ops && obj.ops.length || obj.effect || obj.ability || obj.onReveal || obj.onEnter ||
    obj.onAdvance || obj.onDefeat || obj.onInvestigateFail || obj.forced || obj.action || obj.resolution);
}

const report = [];
const KEYWORDS = [
  { re: /猎人|Hunter/i, field: 'hunter', label: '猎人' },
  { re: /反击|Retaliate/i, field: 'retaliate', label: '反击' },
  { re: /冷漠|Aloof/i, field: 'aloof', label: '冷漠' },
  { re: /庞大|Massive/i, field: 'massive', label: '庞大' },
  { re: /胜利|Victory/i, field: 'victory', label: '胜利' },
  { re: /不能进行趁乱攻击|不能趁乱攻击|no attack of opportunity/i, field: 'noAoO', label: '不能趁乱攻击' },
  { re: /猎物|Prey/i, field: 'prey', label: '猎物', altFields: ['preyStat', 'preyFewestHand', 'preySanity'] }
];
for (const [sid, key] of TARGETS) {
  const off = idx.scenarios.find((x) => x.id === sid);
  const s = E.SCENARIOS[key];
  const row = { id: sid, key, name: off && off.name, implemented: !!s, missing: [], mismatch: [],  keywordGaps: [], locationKeywordGaps: [], unreachableEnemies: [], counts: {} };
  if (!off || !s) { report.push(row); continue; }
  const got = implemented(s);
  const groups = [
    ['acts', off.acts], ['agendas', off.agendas], ['locations', off.locations],
    ['enemies', off.enemies], ['treacheries', off.treacheries]
  ];
  row.counts = {
    official: Object.fromEntries(groups.map(([g, arr]) => [g, (arr || []).length])),
    implemented: Object.fromEntries(groups.map(([g, arr]) => {
      const set = g === 'treacheries' ? got.encounters : got[g];
      return [g, (arr || []).filter((c) => set.has(c.id)).length];
    }))
  };
  for (const [g, arr] of groups) {
    for (const c of (arr || [])) {
      const hit = g === 'acts' ? got.acts.has(c.id) : g === 'agendas' ? got.agendas.has(c.id) :
        g === 'locations' ? got.locations.has(c.id) : g === 'enemies' ? got.enemies.has(c.id) : got.encounters.has(c.id);
      if (!hit && !presentAnywhere(s, c.id)) {
        const backSide = c.type === 'location' && !c.text && (off.locations || []).some((x) => x.id !== c.id && x.name === c.name && x.text);
        if (!backSide) row.missing.push({ group: g, id: c.id, name: c.name, text: (c.text || c.backText || '').slice(0, 80) });
      }
    }
  }
  for (const c of (off.locations || [])) {
    const pair = locByCard(s, c.id);
    if (!pair) continue;
    const v = pair[1];
    if (num(c.shroud) == null || num(v.shroud) == null) { /* 官方未结构化，跳过 */ }
    else if (!eqNum(num(c.shroud), num(v.shroud))) row.mismatch.push({ group: 'location', id: c.id, name: c.name, field: 'shroud', official: c.shroud, engine: v.shroud });
    if (num(c.clues) == null || num(v.clues) == null) { /* 官方未结构化、特殊门槛，跳过 */ }
    else if (!eqNum(num(c.clues), num(v.clues))) row.mismatch.push({ group: 'location', id: c.id, name: c.name, field: 'clues', official: c.clues, engine: v.clues });
    const ltext = String(c.text || '');
    if (/胜利/.test(ltext) && !(Number(v.victory) > 0)) {
      row.locationKeywordGaps.push({ id: c.id, name: c.name, keyword: '胜利', text: ltext.replace(/<[^>]+>/g, '').replace(/\n/g, ' / ').slice(0, 90) });
    }
    if (/不能.{0,8}调查|无法.{0,8}调查/.test(ltext) && !v.noInvestigateIfEnemy && !v.noInvestigate && !v.investigateUnless) {
      row.locationKeywordGaps.push({ id: c.id, name: c.name, keyword: '不能调查', text: ltext.replace(/<[^>]+>/g, '').replace(/\n/g, ' / ').slice(0, 90) });
    }
    if (/调查失败/.test(ltext) && !v.onInvestigateFail) {
      row.locationKeywordGaps.push({ id: c.id, name: c.name, keyword: '调查失败', text: ltext.replace(/<[^>]+>/g, '').replace(/\n/g, ' / ').slice(0, 90) });
    }
  }
  for (const c of (off.acts || [])) {
    const a = actByCard(s, c.id);
    if (!a) continue;
    if (num(c.clues) == null || num(a.clues) == null) { /* 特殊目标或无结构化线索，跳过 */ }
    else if (!eqNum(num(c.clues), num(a.clues))) row.mismatch.push({ group: 'act', id: c.id, name: c.name, field: 'clues', official: c.clues, engine: a.clues });
  }
  for (const c of (off.agendas || [])) {
    const a = agendaByCard(s, c.id);
    if (!a) continue;
    if (num(c.doom) == null || num(a.doom) == null) { /* 官方未结构化，跳过 */ }
    else if (!eqNum(num(c.doom), num(a.doom))) row.mismatch.push({ group: 'agenda', id: c.id, name: c.name, field: 'doom', official: c.doom, engine: a.doom });
  }
  for (const c of (off.enemies || [])) {
    const e = specByCard(s, c.id);
    if (!e) continue;
    for (const f of ['fight', 'evade', 'health', 'damage', 'horror']) {
      if (num(c[f]) == null || e[f] == null) continue;
      if (!eqNum(num(c[f]), num(e[f]))) row.mismatch.push({ group: 'enemy', id: c.id, name: c.name, field: f, official: c[f], engine: e[f] });
    }
    const text = String(c.text || '');
    for (const kw of KEYWORDS) {
      if (kw.re.test(text) && !e[kw.field] && !(kw.altFields || []).some((f) => e[f])) {
        row.keywordGaps.push({ group: 'enemy', id: c.id, name: c.name, keyword: kw.label, text: text.replace(/<[^>]+>/g, '').replace(/\n/g, ' / ').slice(0, 90) });
      }
    }
  }
  const encKeys = new Set((s.encounters || []).map((c) => c.key).filter(Boolean));
  const scopedSource = sourceFor(sid);
  for (const [k, e] of Object.entries(s.enemies || {})) {
    const spawned = scopedSource.includes("spawn: { enemy: '" + k + "'") ||
      scopedSource.includes("op: 'spawnEnemy', enemy: '" + k + "'") ||
      scopedSource.includes("spawnEnemy: '" + k + "'") ||
      scopedSource.includes("spawnReserve: { enemy: '" + k + "'") ||
      scopedSource.includes("spawnRight: { enemy: '" + k + "'") ||
      scopedSource.includes("E.helpers.spawnEnemy(state, '" + k + "'") ||
      scopedSource.includes('spawn: { enemy: "' + k + '"');
    if (!encKeys.has(k) && !spawned) row.unreachableEnemies.push({ key: k, id: e.cardId, name: e.name });
  }
  report.push(row);
}

const summary = report.map((r) => ({
  id: r.id, key: r.key, name: r.name,
  missing: r.missing.length, mismatch: r.mismatch.length,
  counts: r.counts
}));
console.log(JSON.stringify({ summary, report }, null, 2));
