/* 生成 153 条官方剧本的幕 / 议程 / 地点卡面清单，供运行时补齐手工模块的 actAll 与 agendaAll */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const index = require(path.join(root, 'content', 'arkham', 'official-scenario-index.json'));

const data = {};
for (const sc of index.scenarios) {
  data[sc.id] = {
    name: sc.name,
    acts: (sc.acts || []).map((a) => ({
      id: a.id, stage: a.stage, name: a.name, clues: a.clues,
      text: a.text || '', backText: a.backText || '', flavor: a.flavor || ''
    })),
    agendas: (sc.agendas || []).map((a) => ({
      id: a.id, stage: a.stage, name: a.name, doom: a.doom,
      text: a.text || '', backText: a.backText || '', flavor: a.flavor || ''
    })),
    locations: (sc.locations || []).map((l) => ({
      id: l.id, name: l.name, clues: l.clues, shroud: l.shroud,
      text: l.text || '', traits: l.traits || ''
    }))
  };
}

const body = JSON.stringify(data);
const out = [
  '/* 由 tools/build-official-fidelity.js 生成；来源 content/arkham/official-scenario-index.json */',
  '(function () {',
  '  var E = window.ArkhamEngine;',
  '  var D = ' + body + ';',
  '  window.ArkhamOfficialFidelity = D;',
  '  if (!E || !E.SCENARIOS) return;',
  '  var alias = { "01104": "official_gathering", "01120": "official_midnight", "01142": "official_devourer" };',
  '  Object.keys(D).forEach(function (id) {',
  '    var sc = E.SCENARIOS["oa_" + id] || E.SCENARIOS[alias[id]];',
  '    if (!sc) return;',
  '    sc.official = D[id];',
  '    var acts = (sc.actAll || sc.act || []).slice();',
  '    D[id].acts.forEach(function (a) {',
  '      if (!acts.some(function (x) { return x.cardId === a.id; })) {',
  '        acts.push({ stage: a.stage, cardId: a.id, name: a.name, label: "第" + a.stage + "幕 · " + a.name, clues: a.clues, text: a.text, advanceText: a.backText, flavor: a.flavor });',
  '      }',
  '    });',
  '    sc.actAll = acts;',
  '    var ags = (sc.agendaAll || sc.agenda || []).slice();',
  '    D[id].agendas.forEach(function (a) {',
  '      if (!ags.some(function (x) { return x.cardId === a.id; })) {',
  '        ags.push({ cardId: a.id, stage: a.stage, name: a.name, label: "议程 · " + a.name, doom: a.doom, text: a.text, backText: a.backText, flavor: a.flavor });',
  '      }',
  '    });',
  '    sc.agendaAll = ags;',
  '    sc.officialLocationCards = D[id].locations;',
  '  });',
  '})();',
  ''
].join('\n');

const file = path.join(root, 'js', 'games', 'arkham-official-fidelity.js');
fs.writeFileSync(file, out);
console.log('scenarios=' + Object.keys(data).length + ' bytes=' + out.length + ' output=' + file);
