#!/usr/bin/env node
/* Build a machine-readable index of official ArkhamDB scenario content.
 *
 * This does not make scenarios playable. It preserves the structured card fields
 * that the page importer currently drops, and groups act / agenda / location /
 * enemy / treachery cards by scenario encounter code so the engine can be built
 * against a stable inventory instead of re-reading the upstream repository.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_REPO = path.join(
  process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE || '', 'AppData', 'Local'),
  'Temp', 'arkhamdb-json-data-full'
);
const OUT_JSON = path.join(ROOT, 'content', 'arkham', 'official-scenario-index.json');
const OUT_MD = path.join(ROOT, 'docs', 'arkham', 'OFFICIAL-SCENARIOS.md');

const SCENARIO_TYPES = new Set(['scenario', 'act', 'agenda', 'location', 'enemy', 'treachery', 'story']);

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function walkJson(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkJson(full, out);
    else if (ent.isFile() && ent.name.endsWith('.json')) out.push(full);
  }
  return out;
}

function textOf(card, key) {
  return card && card[key] ? String(card[key]) : '';
}

function build(repo) {
  const all = readJson(path.join(ROOT, 'content', 'arkham', 'official-cards-all.json')).cards || [];
  const local = new Map(all.map((c) => [String(c.id), c]));
  const packs = readJson(path.join(repo, 'packs.json'));
  const cycles = readJson(path.join(repo, 'cycles.json'));
  const packMeta = new Map(packs.map((p) => [p.code, p]));
  const cycleMeta = new Map(cycles.map((c) => [c.code, c]));
  const rawCards = new Map();

  for (const file of walkJson(path.join(repo, 'pack'))) {
    let data;
    try { data = readJson(file); } catch (e) { continue; }
    const cards = Array.isArray(data) ? data : (data.cards || []);
    for (const raw of cards) {
      if (!raw || !raw.code || !SCENARIO_TYPES.has(raw.type_code)) continue;
      if (!rawCards.has(raw.code)) rawCards.set(raw.code, raw);
    }
  }

  const cards = [];
  for (const [code, raw] of rawCards) {
    const zh = local.get(code) || {};
    const meta = packMeta.get(raw.pack_code) || {};
    cards.push({
      id: code,
      type: raw.type_code,
      name: zh.name || raw.name || code,
      englishName: raw.name || '',
      packCode: raw.pack_code || '',
      packName: meta.name || '',
      cycleCode: meta.cycle_code || '',
      cycleName: (cycleMeta.get(meta.cycle_code) || {}).name || '',
      encounterCode: raw.encounter_code || '',
      stage: raw.stage != null ? raw.stage : null,
      clues: raw.clues != null ? raw.clues : null,
      doom: raw.doom != null ? raw.doom : null,
      shroud: raw.shroud != null ? raw.shroud : null,
      health: raw.health != null ? raw.health : null,
      healthPerInvestigator: !!raw.health_per_investigator,
      fight: raw.enemy_fight != null ? raw.enemy_fight : null,
      evade: raw.enemy_evade != null ? raw.enemy_evade : null,
      damage: raw.enemy_damage != null ? raw.enemy_damage : null,
      horror: raw.enemy_horror != null ? raw.enemy_horror : null,
      traits: zh.traits || raw.traits || '',
      text: zh.text || raw.text || '',
      backText: zh.backText || raw.back_text || '',
      flavor: zh.flavor || raw.flavor || '',
      backFlavor: zh.backFlavor || raw.back_flavor || '',
      links: Array.isArray(raw.connections) ? raw.connections : [],
      rawKeys: Object.keys(raw)
    });
  }

  const scenarios = [];
  for (const scenario of cards.filter((c) => c.type === 'scenario')) {
    const group = cards.filter((c) => c.type !== 'scenario'
      && c.packCode === scenario.packCode
      && c.encounterCode === scenario.encounterCode);
    scenarios.push({
      id: scenario.id,
      name: scenario.name,
      englishName: scenario.englishName,
      packCode: scenario.packCode,
      packName: scenario.packName,
      cycleCode: scenario.cycleCode,
      cycleName: scenario.cycleName,
      encounterCode: scenario.encounterCode,
      counts: {
        acts: group.filter((c) => c.type === 'act').length,
        agendas: group.filter((c) => c.type === 'agenda').length,
        locations: group.filter((c) => c.type === 'location').length,
        enemies: group.filter((c) => c.type === 'enemy').length,
        treacheries: group.filter((c) => c.type === 'treachery').length,
        story: group.filter((c) => c.type === 'story').length
      },
      acts: group.filter((c) => c.type === 'act'),
      agendas: group.filter((c) => c.type === 'agenda'),
      locations: group.filter((c) => c.type === 'location'),
      enemies: group.filter((c) => c.type === 'enemy'),
      treacheries: group.filter((c) => c.type === 'treachery'),
      story: group.filter((c) => c.type === 'story')
    });
  }

  const cycleRows = cycles
    .slice()
    .sort((a, b) => (a.position || 999) - (b.position || 999))
    .map((c) => ({
      code: c.code,
      name: c.name,
      position: c.position,
      packs: packs.filter((p) => p.cycle_code === c.code).map((p) => p.code),
      scenarios: scenarios.filter((s) => s.cycleCode === c.code).map((s) => s.id)
    }));

  return {
    generatedAt: new Date().toISOString(),
    source: {
      repo,
      cardsAll: 'content/arkham/official-cards-all.json'
    },
    summary: {
      packs: packs.length,
      cycles: cycles.length,
      scenarioPacks: new Set(scenarios.map((s) => s.packCode)).size,
      scenarios: scenarios.length,
      cards: cards.length
    },
    gap: {
      structuredButNotImported: ['shroud', 'clues', 'doom', 'stage', 'enemy stats'],
      notStructuredUpstream: ['location graph', 'scenario setup steps', 'resolution branch choices', 'encounter effects'],
      note: 'The index is an inventory. A scenario still needs an explicit engine config and acceptance tests before it is playable.'
    },
    cycles: cycleRows,
    scenarios,
    cards
  };
}

function markdown(index) {
  const lines = [];
  lines.push('# 官方剧本清单');
  lines.push('');
  lines.push(`生成时间：${index.generatedAt}`);
  lines.push('');
  lines.push(`共 ${index.summary.cycles} 个 cycle、${index.summary.packs} 个 pack、${index.summary.scenarioPacks} 个含剧本的 pack、${index.summary.scenarios} 条 scenario。`);
  lines.push('');
  lines.push('## 必须补齐的字段');
  lines.push('');
  lines.push('- 上游有结构化字段、当前页面导入未保留：`shroud`、`clues`、`doom`、`stage`、敌人 `fight/evade/health/damage/horror`。');
  lines.push('- 上游没有可直接执行的结构：地点连接、setup 步骤、结局分支、遭遇效果。');
  lines.push('- 因此本清单只用于建立接入总账，不代表剧本可玩。');
  lines.push('');
  lines.push('## 当前接入状态');
  lines.push('');
  lines.push('- 核心第一章 `01104`《聚集于此》已由 `js/games/arkham-official-core.js` 接入，当前可玩；第二、三章待接。');
  lines.push('- 其余官方剧本仍为待接状态。');
  lines.push('');
  lines.push('## 按 cycle 分组');
  lines.push('');
  for (const c of index.cycles) {
    if (!c.scenarios.length) continue;
    lines.push(`### ${c.name} (\`${c.code}\`) — ${c.scenarios.length} 个 scenario`);
    lines.push('');
    for (const id of c.scenarios) {
      const s = index.scenarios.find((x) => x.id === id);
      if (!s) continue;
      lines.push(`- \`${s.id}\` ${s.name} / ${s.englishName} · act ${s.counts.acts} · agenda ${s.counts.agendas} · location ${s.counts.locations} · enemy ${s.counts.enemies} · treachery ${s.counts.treacheries}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

function main() {
  const repo = process.argv[2] || DEFAULT_REPO;
  if (!fs.existsSync(path.join(repo, 'packs.json'))) {
    console.error('ArkhamDB repo not found: ' + repo);
    process.exit(1);
  }
  const index = build(repo);
  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.mkdirSync(path.dirname(OUT_MD), { recursive: true });
  fs.writeFileSync(OUT_JSON, JSON.stringify(index, null, 2) + '\n');
  fs.writeFileSync(OUT_MD, markdown(index) + '\n');
  console.log('scenarios=' + index.summary.scenarios + ' packs=' + index.summary.packs + ' cycles=' + index.summary.cycles);
  console.log('wrote ' + OUT_JSON);
  console.log('wrote ' + OUT_MD);
}

main();
