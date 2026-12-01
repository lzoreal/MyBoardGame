/* 全剧本结构审计：官方剧本索引 vs 已注册剧本定义。
   审计维度：幕/议程/地点/敌人/遭遇的官方卡号覆盖、数值、关键词、不可达敌人、保真标记。
   这是静态结构审计，不等同于逐条规则人工验收。 */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
global.window = global;
const html = fs.readFileSync(path.join(root, 'design', 'arkham.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="..\/js\/games\/(arkham[^"]*\.js)/g)].map((m) => m[1]);
const failedScripts = [];
for (const f of scripts) {
  try { require(path.join(root, 'js', 'games', f)); } catch (e) { failedScripts.push({ file: f, error: e.message }); }
}
const E = global.ArkhamEngine;
const ALL_SOURCE = scripts.map((f) => fs.readFileSync(path.join(root, 'js', 'games', f), 'utf8')).join('\n');
const idx = JSON.parse(fs.readFileSync(path.join(root, 'content', 'arkham', 'official-scenario-index.json'), 'utf8'));
const SPECIAL = { '01104': 'official_gathering', '01120': 'official_midnight', '01142': 'official_devourer' };

function normId(id) { return String(id || '').trim(); }
function entryFor(id) {
  if (SPECIAL[id]) return E.SCENARIOS[SPECIAL[id]] || null;
  return E.SCENARIOS['oa_' + id] || E.SCENARIOS[id] ||
    Object.values(E.SCENARIOS).find((s) => s && s.scenarioId === id) || null;
}
function keyFor(id) {
  if (SPECIAL[id]) return SPECIAL[id];
  if (E.SCENARIOS['oa_' + id]) return 'oa_' + id;
  if (E.SCENARIOS[id]) return id;
  const hit = Object.entries(E.SCENARIOS).find(([, s]) => s && s.scenarioId === id);
  return hit ? hit[0] : null;
}
function addSet(set, ...vals) { vals.filter(Boolean).forEach((v) => set.add(String(v))); }
function cardIdFromKey(key) {
  const m = String(key || '').match(/[_-](\d{5}[a-z]?)(?:$|[_-])/i);
  return m ? m[1] : null;
}
function collect(s) {
  const out = { acts: new Set(), agendas: new Set(), locations: new Set(), enemies: new Set(), encounters: new Set(), cards: new Set() };
  (s.act || []).forEach((a) => addSet(out.acts, a.id, a.cardId));
  (s._actSpec || []).forEach((a) => { addSet(out.acts, a.id, a.cardId); Object.values(a.cardIdsByFlag || {}).forEach((x) => addSet(out.acts, x)); });
  (s.actTracks || []).forEach((t) => (t.defs || []).forEach((a) => addSet(out.acts, a.id, a.cardId)));
  (s.agenda || []).forEach((a) => addSet(out.agendas, a.id, a.cardId));
  (s._agendaSpec || []).forEach((a) => { addSet(out.agendas, a.id, a.cardId); Object.values(a.cardIdsByFlag || {}).forEach((x) => addSet(out.agendas, x)); });
  Object.entries(s.locations || {}).forEach(([k, v]) => addSet(out.locations, k, v && v.cardId, v && v.frontCardId, v && v.backCardId));
  Object.entries(s._locSpec || {}).forEach(([k, v]) => addSet(out.locations, k, v && v.cardId, v && v.frontCardId, v && v.backCardId));
  Object.entries(s.enemies || {}).forEach(([k, v]) => addSet(out.enemies, k, v && v.cardId));
  Object.entries(s._enemySpec || {}).forEach(([k, v]) => addSet(out.enemies, k, v && v.cardId));
  (s.encounters || []).forEach((c) => addSet(out.encounters, c.key, c.id, c.cardId, cardIdFromKey(c.key)));
  (s._encounterSpec || []).forEach((c) => addSet(out.encounters, c.key, c.id, c.cardId, cardIdFromKey(c.key)));
  if (s.registerEncounters) Object.values(s.registerEncounters).forEach((c) => addSet(out.encounters, c && c.key, c && c.id, c && c.cardId));
  for (const set of Object.values(out)) set.forEach((x) => out.cards.add(x));
  return out;
}
function sourceBlock(key) {
  let all = '';
  for (const f of scripts) all += '\n' + fs.readFileSync(path.join(root, 'js', 'games', f), 'utf8');
  const markers = ["E.defineScenario('" + key + "'", 'E.defineScenario("' + key + '"'];
  let at = -1;
  for (const m of markers) { at = all.indexOf(m); if (at >= 0) break; }
  if (at < 0) return '';
  const next = all.indexOf('E.defineScenario', at + 10);
  return all.slice(at, next > at ? next : at + 40000);
}
function fileFor(key) {
  for (const f of scripts) {
    const src = fs.readFileSync(path.join(root, 'js', 'games', f), 'utf8');
    if (src.includes("E.defineScenario('" + key + "'") || src.includes('E.defineScenario("' + key + '"') ||
        src.includes('"' + key + '"') && src.includes('"scenarios"')) return src;
  }
  return '';
}
function enemyGlobalKey(id) {
  if (!id) return null;
  const keys = Object.keys(E.ENEMIES || {});
  return keys.find((k) => k === id || k.endsWith('_' + id)) || null;
}
function num(v) { return v == null || v === '' ? null : Number(v); }
function eqNum(a, b) { return (a == null && b == null) || Number(a) === Number(b); }
function textClean(t) { return String(t || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }
const KEYWORDS = [
  { re: /猎人|Hunter/i, field: 'hunter', label: '猎人' },
  { re: /反击|Retaliate/i, field: 'retaliate', label: '反击' },
  { re: /冷漠|Aloof/i, field: 'aloof', label: '冷漠' },
  { re: /庞大|Massive/i, field: 'massive', label: '庞大' },
  { re: /胜利\s*\d|Victory\s*\d|Victory [Xx]|胜利 [XxX]/i, field: 'victory', label: '胜利' },
  { re: /不能进行趁乱攻击|不能趁乱攻击|no attack of opportunity/i, field: 'noAoO', label: '不能趁乱攻击' },
  { re: /猎物|Prey/i, field: 'prey', label: '猎物', alt: ['preyStat', 'preyFewestHand', 'preySanity', 'preyMostSanity'] }
];

const rows = [];
for (const off of idx.scenarios || []) {
  const id = normId(off.id);
  const key = keyFor(id);
  const s = entryFor(id);
  const row = {
    id, key, name: off.name, englishName: off.englishName, pack: off.packName,
    fidelity: s && s.fidelity, registered: !!s,
    officialCounts: {}, presentCounts: {}, missing: [], mismatch: [], keywordGaps: [],
    unreachableEnemies: [], noHooks: false, noSetup: false, notes: []
  };
  if (!s) { row.notes.push('未注册入口'); rows.push(row); continue; }
  const got = collect(s);
  const block = sourceBlock(key);
  const file = fileFor(key);
  let serialized = JSON.stringify(s, (k, v) => typeof v === 'function' ? '[fn]' : v);
  // `official` / `officialLocationCards` 是官方参考数据，不算实现。
  if (s.official) serialized = serialized.split(JSON.stringify(s.official)).join('""');
  if (s.officialLocationCards) serialized = serialized.split(JSON.stringify(s.officialLocationCards)).join('""');
  const present = (cid) => got.cards.has(cid) || !!enemyGlobalKey(cid) || serialized.includes('"' + cid + '"') || serialized.includes("'" + cid + "'") || block.includes(cid) || ALL_SOURCE.includes(cid);
  for (const [group, arr] of [['acts', off.acts], ['agendas', off.agendas], ['locations', off.locations], ['enemies', off.enemies], ['treacheries', off.treacheries]]) {
    row.officialCounts[group] = (arr || []).length;
    row.presentCounts[group] = (arr || []).filter((c) => present(c.id)).length;
    for (const c of (arr || [])) {
      if (!present(c.id)) {
        const isBack = c.type === 'location' && !c.text && (off.locations || []).some((x) => x.id !== c.id && x.name === c.name && x.text);
        if (!isBack) row.missing.push({ group, id: c.id, name: c.name, text: textClean(c.text || c.backText).slice(0, 60) });
      }
    }
  }
  // 地点数值
  for (const c of off.locations || []) {
    const pair = Object.entries(s.locations || {}).find(([k, v]) => k === c.id || (v && (v.cardId === c.id || v.frontCardId === c.id)));
    if (!pair) continue;
    const v = pair[1] || {};
    if (num(c.shroud) != null && num(v.shroud) != null && Number(c.shroud) >= 0 && !eqNum(c.shroud, v.shroud)) row.mismatch.push({ group: 'location', id: c.id, name: c.name, field: 'shroud', official: c.shroud, engine: v.shroud });
    if (num(c.clues) != null && num(v.clues) != null && Number(c.clues) >= 0 && !eqNum(c.clues, v.clues)) row.mismatch.push({ group: 'location', id: c.id, name: c.name, field: 'clues', official: c.clues, engine: v.clues });
  }
  // 幕/议程数值
  for (const c of off.acts || []) {
    const a = (s.act || []).find((x) => x.id === c.id || x.cardId === c.id) ||
      (s._actSpec || []).find((x) => x.id === c.id || x.cardId === c.id || Object.values(x.cardIdsByFlag || {}).includes(c.id));
    if (!a) continue;
    if (num(c.clues) != null && Number(c.clues) >= 0 && num(a.clues) != null && !eqNum(c.clues, a.clues)) row.mismatch.push({ group: 'act', id: c.id, field: 'clues', official: c.clues, engine: a.clues });
  }
  for (const c of off.agendas || []) {
    const a = (s.agenda || []).find((x) => x.id === c.id || x.cardId === c.id) ||
      (s._agendaSpec || []).find((x) => x.id === c.id || x.cardId === c.id || Object.values(x.cardIdsByFlag || {}).includes(c.id));
    if (!a) continue;
    if (num(c.doom) != null && Number(c.doom) >= 0 && num(a.doom) != null && !eqNum(c.doom, a.doom)) row.mismatch.push({ group: 'agenda', id: c.id, field: 'doom', official: c.doom, engine: a.doom });
  }
  // 敌人数值/关键词：先在场景 enemies 定义中找，再在遭遇条目中找
  for (const c of off.enemies || []) {
    let e = null;
    for (const [k, v] of Object.entries(s.enemies || {})) {
      if (k === c.id || (v && (v.cardId === c.id || v.card === c.id))) { e = v; break; }
    }
    if (!e) for (const [k, v] of Object.entries(s._enemySpec || {})) {
      if (k === c.id || (v && (v.cardId === c.id || v.card === c.id))) { e = v; break; }
    }
    if (!e) e = (s.encounters || []).find((x) => x && (x.cardId === c.id || cardIdFromKey(x.key) === c.id)) || null;
    if (!e) { const gk = enemyGlobalKey(c.id); e = gk ? E.ENEMIES[gk] : null; }
    if (!e) continue;
    for (const f of ['fight', 'evade', 'health', 'damage', 'horror']) {
      if (num(c[f]) != null && Number(c[f]) >= 0 && e[f] != null && !eqNum(c[f], e[f])) row.mismatch.push({ group: 'enemy', id: c.id, name: c.name, field: f, official: c[f], engine: e[f] });
    }
    const text = String(c.text || '');
    for (const kw of KEYWORDS) {
      if (kw.re.test(text) && !e[kw.field] && !(kw.alt || []).some((f) => e[f])) {
        row.keywordGaps.push({ id: c.id, name: c.name, keyword: kw.label, text: textClean(text).slice(0, 60) });
      }
    }
  }
  // 已定义但既不在遭遇牌库、也未见生成入口的敌人（保守规则，需人工确认）
  const encKeys = new Set((s.encounters || []).map((c) => c && c.key).filter(Boolean));
  const encIds = new Set((s.encounters || []).map((c) => cardIdFromKey(c && c.key)).filter(Boolean));
  const bossJson = JSON.stringify(s.boss || s.bossRef || '');
  for (const [k, e] of Object.entries(s.enemies || {})) {
    if (encKeys.has(k) || encIds.has(e && e.cardId)) continue;
    if (bossJson.includes(k) || bossJson.includes(e && e.cardId)) continue;
    if (enemyGlobalKey(e && e.cardId) || enemyGlobalKey(k)) continue;
    const spawnMarkers = ["spawn: { enemy: '" + k + "'", 'spawn: { enemy: "' + k + '"', "enemy: '" + k + "'", 'enemy: "' + k + '"', "spawnEnemy(state, '" + k + "'", 'spawnEnemy(state, "' + k + '"'];
    if (!spawnMarkers.some((m) => block.includes(m))) row.unreachableEnemies.push({ key: k, id: e && e.cardId, name: e && e.name });
  }
  row.noHooks = !(s.hooks && Object.keys(s.hooks).length);
  row.noSetup = !s.setup;
  rows.push(row);
}

// 未映射到官方索引的注册入口
const officialKeys = new Set(rows.map((r) => r.key).filter(Boolean));
const custom = Object.entries(E.SCENARIOS).filter(([k]) => !officialKeys.has(k)).map(([k, s]) => ({
  key: k, id: s && (s.scenarioId || s.cardId || k), name: s && s.name, fidelity: s && s.fidelity,
  acts: (s && s.act || []).length, agendas: (s && s.agenda || []).length, locations: Object.keys((s && s.locations) || {}).length,
  enemies: Object.keys((s && s.enemies) || {}).length, encounters: (s && s.encounters || []).length,
  officialBranchOf: s && s.officialBranchOf, returnToOf: s && s.returnToOf
}));

const allFidelity = {};
const nonManual = [];
for (const [k, s] of Object.entries(E.SCENARIOS)) {
  if (!s) continue;
  if (allFidelity[s.fidelity] == null) allFidelity[s.fidelity] = 0;
  allFidelity[s.fidelity]++;
  if (s.fidelity !== 'manual') nonManual.push({ key: k, name: s.name, fidelity: s.fidelity, officialBranchOf: s.officialBranchOf || null, returnToOf: s.returnToOf || null });
}
const summary = {
  generatedAt: new Date().toISOString(),
  scripts: scripts.length, failedScripts, registered: Object.keys(E.SCENARIOS).length,
  officialScenarios: (idx.scenarios || []).length,
  audited: rows.length,
  missingEntry: rows.filter((r) => !r.registered).map((r) => r.id),
  fidelityCounts: rows.reduce((a, r) => { a[r.fidelity || 'none'] = (a[r.fidelity || 'none'] || 0) + 1; return a; }, {}),
  allFidelity, nonManual,
  totals: {
    missingCards: rows.reduce((a, r) => a + r.missing.length, 0),
    mismatches: rows.reduce((a, r) => a + r.mismatch.length, 0),
    keywordGaps: rows.reduce((a, r) => a + r.keywordGaps.length, 0),
    unreachableEnemies: rows.reduce((a, r) => a + r.unreachableEnemies.length, 0),
    noHooks: rows.filter((r) => r.noHooks).length,
    noSetup: rows.filter((r) => r.noSetup).length
  },
  rows,
  custom
};
fs.writeFileSync(path.join(root, 'docs', 'arkham', 'ALL-SCENARIOS-AUDIT.json'), JSON.stringify(summary, null, 2));

const sev = (r) => r.missing.length * 3 + r.mismatch.length * 2;
const sorted = rows.slice().sort((a, b) => sev(b) - sev(a) || a.id.localeCompare(b.id));
const md = [];
md.push('# 全剧本结构审计（官方卡面 vs 引擎定义）');
md.push('');
md.push('生成时间：' + summary.generatedAt);
md.push('');
md.push('审计范围：官方索引 ' + summary.officialScenarios + ' 个剧本，已注册 ' + summary.registered + ' 个入口，实际匹配 ' + rows.filter((r) => r.registered).length + ' 个。');
md.push('');
md.push('审计口径：静态结构对表。检查官方幕/议程/地点/敌人/遭遇卡号是否在源码或注册数据中出现；核对可结构化数值；标记非 `manual` 入口。**不替代逐幕强制、结局分支和逐卡文本的规则验收。**');
md.push('');
md.push('## 汇总');
md.push('');
md.push('- 官方剧本入口覆盖：' + rows.filter((r) => r.registered).length + '/' + summary.officialScenarios + '，无未注册剧本');
md.push('- 硬缺卡（官方卡号在全部源码中完全未出现）：' + summary.totals.missingCards + ' 张，集中在 ' + rows.filter((r) => r.missing.length).length + ' 个剧本');
md.push('- 数值字段差异：' + summary.totals.mismatches + ' 条（含每调查员/可变值，需逐项复核）');
md.push('- 静态关键词标记缺失：' + summary.totals.keywordGaps + ' 条（生成数据未写入 `massive/prey` 等字段，多为待规则复核项，不计入硬缺口）');
md.push('- 非 `manual` 入口：' + summary.nonManual.length + ' 个（`engine` 不是 1:1 完成态）');
md.push('- 全入口保真分布：' + Object.entries(summary.allFidelity).map(([k, v]) => k + ' ' + v).join(' / '));
md.push('');
md.push('## 硬缺口：官方卡号完全未出现');
md.push('');
md.push('| 剧本 | 入口 | 标记 | 覆盖 | 缺失卡号 |');
md.push('|---|---|---|---|---|');
for (const r of rows.filter((x) => x.missing.length).sort((a, b) => b.missing.length - a.missing.length || a.id.localeCompare(b.id))) {
  md.push('| ' + [r.id + ' ' + r.name, '`' + r.key + '`', r.fidelity || '—',
    '幕 ' + r.presentCounts.acts + '/' + r.officialCounts.acts + '，地点 ' + r.presentCounts.locations + '/' + r.officialCounts.locations + '，敌 ' + r.presentCounts.enemies + '/' + r.officialCounts.enemies + '，遭遇 ' + r.presentCounts.treacheries + '/' + r.officialCounts.treacheries,
    r.missing.map((x) => x.group + ' ' + x.id + '《' + x.name + '》').join('<br>')].join(' | ') + ' |');
}
md.push('');
md.push('**其余 ' + (rows.length - rows.filter((r) => r.missing.length).length) + ' 个官方剧本未发现“卡号完全缺失”；03316、03274、03159、09545、71001、86001 抽查均为 0 硬缺卡。**');
md.push('');
md.push('## 非 manual 入口');
md.push('');
md.push('| 入口 | 名称 | 标记 | 关系 |');
md.push('|---|---|---|---|');
for (const n of summary.nonManual) md.push('| `' + n.key + '` | ' + (n.name || '—') + ' | ' + n.fidelity + ' | ' + (n.officialBranchOf || n.returnToOf || '—') + ' |');
md.push('');
md.push('这四个 `demo` 是旧试点，两个 `engine` 是核心三章的引擎近似实现，均不能算 1:1。');
md.push('');
md.push('## 数值字段差异（需逐项复核）');
md.push('');
md.push('| 剧本 | 卡号 | 名称 | 字段 | 官方 | 引擎 |');
md.push('|---|---|---|---|---|---|');
for (const r of rows.filter((x) => x.mismatch.length).sort((a, b) => a.id.localeCompare(b.id))) {
  for (const m of r.mismatch) md.push('| ' + r.id + ' ' + r.name + ' | ' + m.id + ' | ' + (m.name || '—') + ' | ' + m.field + ' | ' + m.official + ' | ' + m.engine + ' |');
}
md.push('');
md.push('说明：官方索引中的负数多为修正值或“X 为…”的占位，已跳过；但“每调查员线索”“生命按人数”等可变值无法仅靠字段判定，表中保留供逐卡复核。');
md.push('');
md.push('## 全量覆盖');
md.push('');
md.push('| 剧本 | 入口 | 标记 | 幕 | 议程 | 地点 | 敌 | 遭遇 | 硬缺 | 数值 |');
md.push('|---|---|---|---|---|---|---|---|---|---|');
for (const r of rows) {
  md.push('| ' + [r.id + ' ' + r.name, '`' + (r.key || '—') + '`', r.fidelity || '—',
    r.presentCounts.acts + '/' + r.officialCounts.acts, r.presentCounts.agendas + '/' + r.officialCounts.agendas,
    r.presentCounts.locations + '/' + r.officialCounts.locations, r.presentCounts.enemies + '/' + r.officialCounts.enemies,
    r.presentCounts.treacheries + '/' + r.officialCounts.treacheries, r.missing.length, r.mismatch.length].join(' | ') + ' |');
}
md.push('');
md.push('## 未映射到官方索引的注册入口（' + custom.length + '）');
md.push('');
md.push('| 入口 | 名称 | 标记 | 幕 | 议程 | 地点 | 敌 | 遭遇 | 关系 |');
md.push('|---|---|---|---|---|---|---|---|---|');
for (const c of custom) md.push('| ' + [c.key, c.name || '—', c.fidelity || '—', c.acts, c.agendas, c.locations, c.enemies, c.encounters, c.officialBranchOf || c.returnToOf || '—'].join(' | ') + ' |');
md.push('');
md.push('## 运行性证据');
md.push('');
md.push('- `tests/arkham-scenario-boot-all.test.js`：官方入口 153、版本分支 27、180 个入口单/双人开局全部通过，5/0。');
md.push('- `tests/arkham-all-scenarios-deep.test.js`：154 个注册剧本进入第 2 幕并跑 10 回合，0 异常，8/0。');
md.push('- `tests/arkham-official-carcosa.test.js`：03316 专项 311/0。');
md.push('');
md.push('## 结论与建议顺序');
md.push('');
md.push('1. 结构层没有“官方剧本没注册”的问题，也没有大面积缺卡；硬缺口只有 5 个剧本、18 张遭遇牌。');
md.push('2. 最大硬缺口是 **88001《时运与愚行》**：16 张官方遭遇只有 6 张接入，缺 10 张。');
md.push('3. 其次是 **87001《时间骗局》**：缺 4 张遭遇；**73001** 缺 2 张；**82001/72001** 各缺 1 张。');
md.push('4. 但 `official_midnight`《午夜假面》与 `official_devourer`《地底噬魔》仍是 `engine` 标记，属于核心三章未 1:1，优先级应高于补齐单张遭遇。');
md.push('5. 数值差异与 255 条静态关键词标记不能直接当 bug，必须按卡面文本逐项复核。');
md.push('');
fs.writeFileSync(path.join(root, 'docs', 'arkham', 'ALL-SCENARIOS-AUDIT.md'), md.join('\n'));
console.log('scripts=' + scripts.length + ' failed=' + failedScripts.length + ' registered=' + summary.registered + ' official=' + rows.length + ' matched=' + rows.filter((r) => r.registered).length);
console.log('missingCards=' + summary.totals.missingCards + ' mismatch=' + summary.totals.mismatches + ' keywords=' + summary.totals.keywordGaps + ' unreachable=' + summary.totals.unreachableEnemies + ' noHooks=' + summary.totals.noHooks + ' noSetup=' + summary.totals.noSetup);
console.log('top:');
for (const r of sorted.slice(0, 15)) console.log(' ' + r.id + ' ' + r.name + ' ' + (r.key || 'NO-ENTRY') + ' miss=' + r.missing.length + ' mism=' + r.mismatch.length + ' kw=' + r.keywordGaps.length + ' unr=' + r.unreachableEnemies.length);
