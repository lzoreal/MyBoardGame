/* 工具：把本地中文卡面与 ArkhamDB 数值合并，生成 TCU 剧本/遭遇卡注册数据。 */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const local = JSON.parse(fs.readFileSync(path.join(root, 'content/arkham/official-cards-all.json'), 'utf8')).cards;
const remote = JSON.parse(fs.readFileSync(path.join(root, 'tmp/arkhamdb-all-encounter.json'), 'utf8'));
const packs = new Set(['tcu', 'tsn', 'wos', 'fgg', 'uad', 'icc', 'bbt', 'rttcu']);
const types = new Set(['scenario', 'act', 'agenda', 'location', 'enemy', 'treachery', 'story', 'asset']);
const localById = {};
local.forEach((c) => { localById[c.id] = c; });
const out = {};
for (const r of remote) {
  if (!packs.has(r.pack_code)) continue;
  if (!types.has(r.type_code)) continue;
  if (!r.encounter_code) continue; // 只要剧本/遭遇卡，不要玩家卡
  const zh = localById[r.code] || {};
  const o = {
    id: r.code,
    type: r.type_code,
    name: zh.name || r.name,
    englishName: r.name,
    text: zh.text || r.text || '',
  };
  if (zh.backText || r.back_text) o.backText = zh.backText || r.back_text;
  if (zh.traits || r.traits) o.traits = zh.traits || r.traits;
  if (r.type_code === 'scenario' || r.type_code === 'act' || r.type_code === 'agenda') {
    if (r.stage) o.stage = r.stage;
    if (r.clues != null) o.clues = r.clues;
    if (r.doom != null) o.doom = r.doom;
  }
  if (r.type_code === 'location') {
    if (r.shroud != null) o.shroud = r.shroud;
    if (r.clues != null) o.clues = r.clues;
    if (r.victory != null) o.victory = r.victory;
  }
  if (r.type_code === 'enemy') {
    const map = { fight: 'enemy_fight', evade: 'enemy_evade', health: 'health', damage: 'enemy_damage', horror: 'enemy_horror', victory: 'victory' };
    Object.keys(map).forEach((k) => {
      if (r[map[k]] != null) o[k] = r[map[k]];
    });
    if (r.health_per_investigator) o.healthPerInvestigator = true;
  }
  if (r.type_code === 'treachery' && r.victory != null) o.victory = r.victory;
  out[r.code] = o;
}
const banner = '/* 由 tools/arkham-build-tcu-cards.js 生成；中文卡面来自 official-cards-all，数值来自 ArkhamDB。 */\n';
const body = '(function () {\n  const E = window.ArkhamEngine;\n  if (!E || !E.registerScenarioCards) return;\n  E.registerScenarioCards(' + JSON.stringify(out, null, 2) + ');\n})();\n';
fs.writeFileSync(path.join(root, 'js/games/arkham-official-tcu-cards.js'), banner + body, 'utf8');
console.log('cards', Object.keys(out).length, 'bytes', (banner + body).length);
