/*
 * 从官方剧本索引生成 27 个“版本二/三/四”变体幕入口。
 * 153 个官方剧本 + 27 个显式编号变体幕 = 180 个可开局剧本。
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const indexPath = path.join(root, 'content', 'arkham', 'official-scenario-index.json');
const outPath = path.join(root, 'js', 'games', 'arkham-official-variants.js');
const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));

const variants = [];
for (const sc of index.scenarios || []) {
  const seenStages = {};
  for (const act of sc.acts || []) {
    if (!seenStages[act.stage]) {
      seenStages[act.stage] = act;
      continue;
    }
    if (!/版本二|版本三|版本四/.test(String(act.name || ''))) continue;
    variants.push({
      base: sc.id,
      baseName: sc.name,
      actId: act.id,
      actName: act.name,
      stage: Number(act.stage) || 1,
      clues: Number.isFinite(Number(act.clues)) ? Number(act.clues) : null,
      text: act.text || '',
      backText: act.backText || '',
      flavor: act.flavor || ''
    });
  }
}

const clean = (v) => String(v == null ? '' : v).replace(/\r/g, '');
const data = variants.map((v) => ({
  base: v.base,
  baseName: clean(v.baseName),
  actId: v.actId,
  actName: clean(v.actName),
  stage: v.stage,
  clues: v.clues,
  text: clean(v.text),
  backText: clean(v.backText),
  flavor: clean(v.flavor)
}));

const js = [
  '/* 由 tools/build-official-variants.js 生成；来源 content/arkham/official-scenario-index.json */',
  '(function () {',
  '  var E = window.ArkhamEngine;',
  '  if (!E || !E.SCENARIOS) return;',
  '  var V = ' + JSON.stringify(data, null, 2) + ';',
  '  V.forEach(function (v, i) {',
  '    var base = E.SCENARIOS["oa_" + v.base];',
  '    if (!base) return;',
  '    var key = "oa_v_" + v.actId;',
  '    var old = base.act.find(function (a) { return Number(a.stage) === v.stage; }) || base.act[base.act.length - 1];',
  '    var altDef = {',
  '      stage: v.stage,',
  '      cardId: v.actId,',
  '      label: "第" + v.stage + "幕 · " + v.actName,',
  '      clues: v.clues == null ? old.clues : v.clues,',
  '      text: v.text,',
  '      advanceText: v.backText,',
  '      flavor: v.flavor',
  '    };',
  '    ["cluesPerInvestigator", "groupClues", "groupAt", "payAtEnter", "enter", "enterAll", "autoAdvance", "requiresFlag", "requiresText", "resolution", "resolutionTitle", "action"].forEach(function (k) {',
  '      if (old[k] !== undefined) altDef[k] = old[k];',
  '    });',
  '    var acts = base.act.map(function (a) { return Number(a.stage) === v.stage ? altDef : a; });',
  '    var all = (base.actAll || base.act).slice();',
  '    var at = all.findIndex(function (a) { return a.cardId === v.actId; });',
  '    if (at >= 0) all[at] = altDef;',
  '    else all.push(altDef);',
  '    var sc = Object.assign({}, base, {',
  '      id: key,',
  '      key: key,',
  '      locations: JSON.parse(JSON.stringify(base.locations || {})),',
  '      encounters: JSON.parse(JSON.stringify(base.encounters || [])),',
  '      agenda: JSON.parse(JSON.stringify(base.agenda || [])),',
  '      boss: base.boss ? JSON.parse(JSON.stringify(base.boss)) : null,',
  '      scenarioId: v.actId,',
  '      name: base.name + " · " + v.actName,',
  '      subtitle: (base.subtitle || base.name) + " / " + v.actId,',
  '      chapter: (base.chapter || base.name) + " · 官方版本",',
  '      order: (Number(base.order) || 100) + (i + 1) / 1000,',
  '      fidelity: base.fidelity || "auto",',
  '      officialBranchOf: (base.key || ("oa_" + v.base)),',
  '      variantActId: v.actId,',
  '      branchActId: v.actId,',
  '      standalone: true,',
  '      variantActName: v.actName,',
  '      act: acts,',
  '      actAll: all,',
  '      next: null,',
  '      how: (base.how || "") + " 当前使用官方替代幕卡 " + v.actId + "《" + v.actName + "》。",',
  '      intro: v.flavor || base.intro',
  '    });',
  '    var o = {}; o[key] = sc;',
  '    E.registerContent({ scenarios: o });',
  '  });',
  '})();',
  ''
].join('\n');
fs.writeFileSync(outPath, js, 'utf8');
console.log('variants=' + data.length + ' bytes=' + js.length + ' output=' + outPath);
