// 从官方剧本索引生成 The Dream-Eaters 剧本卡面事实。
// 用法：node tools/build-tde-cards.js
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const index = JSON.parse(fs.readFileSync(path.join(root, 'content/arkham/official-scenario-index.json'), 'utf8'));
const scenarios = Array.isArray(index) ? index : (index.scenarios || Object.values(index));
const cards = {};
const groups = ['acts', 'agendas', 'locations', 'enemies', 'treacheries', 'story'];
for (const sc of scenarios) {
  const id = String(sc.id || '');
  if (!/^0(60|61|62|63)\d{2}$/.test(id) || id < '06039' || id > '06333') continue;
  const cycle = sc.cycleCode || '';
  const pack = sc.packCode || '';
  if (cycle !== 'tde' && pack !== 'tde') continue;
  for (const g of groups) {
    for (const c of (sc[g] || [])) {
      if (!c || !c.id || cards[c.id]) continue;
      const out = {
        id: c.id,
        type: g === 'acts' ? 'act' : (g === 'agendas' ? 'agenda' : (g === 'story' ? 'story' : c.type || g)),
        name: c.name || '',
        englishName: c.englishName || '',
        text: c.text || '',
        traits: c.traits || '',
        stage: c.stage == null ? null : c.stage,
        clues: c.clues == null ? null : c.clues,
        shroud: c.shroud == null ? null : c.shroud,
        doom: c.doom == null ? null : c.doom,
        health: c.health == null ? null : c.health,
        fight: c.fight == null ? null : c.fight,
        evade: c.evade == null ? null : c.evade,
        damage: c.damage == null ? null : c.damage,
        horror: c.horror == null ? null : c.horror,
        victory: c.victory == null ? null : c.victory,
        healthPerInvestigator: !!c.healthPerInvestigator,
        backText: c.backText || '',
        flavor: c.flavor || '',
        backFlavor: c.backFlavor || ''
      };
      Object.keys(out).forEach((k) => { if (out[k] === null || out[k] === '') delete out[k]; });
      cards[c.id] = out;
    }
  }
}
const sorted = {};
Object.keys(cards).sort().forEach((id) => { sorted[id] = cards[id]; });
const body = JSON.stringify({ cards: sorted }, null, 2);
const file = path.join(root, 'js/games/arkham-official-tde-cards.js');
fs.writeFileSync(file, '/* 自动生成：tools/build-tde-cards.js；来源 content/arkham/official-scenario-index.json */\nwindow.ArkhamTdeCards = ' + body + ';\n');
console.log('cards=' + Object.keys(sorted).length + ' file=' + file);
