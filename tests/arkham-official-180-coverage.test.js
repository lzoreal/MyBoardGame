/* 153 条官方剧本的幕 / 议程 / 地点卡面覆盖验收 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}

global.window = {};
[
  'arkham.js', 'arkham-pilot-pack.js',
  'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js', 'arkham-official-dunwich.js',
  'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
  'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
  'arkham-official-tde-06168.js', 'arkham-official-tde-06206.js',
  'arkham-official-tde-06247.js', 'arkham-official-tde-06286.js',
  'arkham-official-tde-06333.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));

const E = global.window.ArkhamEngine;
const idx = require(path.join(root, 'content', 'arkham', 'official-scenario-index.json'));
const alias = { '01104': 'official_gathering', '01120': 'official_midnight', '01142': 'official_devourer' };

let actAll = 0, agendaAll = 0, locationAll = 0, exact = 0, missing = [];
for (const s of idx.scenarios) {
  const sc = E.SCENARIOS['oa_' + s.id] || E.SCENARIOS[alias[s.id]];
  if (!sc) { missing.push(s.id); continue; }
  const cards = new Set((sc.actAll || sc.act || []).map((a) => a.cardId).filter(Boolean));
  const ags = new Set((sc.agendaAll || sc.agenda || []).map((a) => a.cardId).filter(Boolean));
  const locs = new Set((sc.officialLocationCards || []).map((l) => l.id));
  const locPlay = new Set(Object.values(sc.locations || {}).map((l) => l.cardId).filter(Boolean));
  const actOk = s.acts.every((a) => cards.has(a.id));
  const agOk = s.agendas.every((a) => ags.has(a.id));
  const locOk = s.locations.every((l) => locs.has(l.id) || locPlay.has(l.id));
  if (actOk) actAll++; else console.log('  FAIL 幕 ' + s.id + ' ' + s.name);
  if (agOk) agendaAll++; else console.log('  FAIL 议程 ' + s.id + ' ' + s.name);
  if (locOk) locationAll++; else console.log('  FAIL 地点 ' + s.id + ' ' + s.name);
  if (actOk && agOk && locOk) exact++;
}
ok('153 条官方剧本全部可解析', missing.length === 0, missing.join(',') || 153);
ok('153/153 幕卡全部登记', actAll === 153, actAll);
ok('153/153 议程卡全部登记', agendaAll === 153, agendaAll);
ok('153/153 地点卡全部登记', locationAll === 153, locationAll);
ok('153/153 幕 + 议程 + 地点三类卡面齐全', exact === 153, exact);

const baseEntries = idx.scenarios.map((s) => E.SCENARIOS['oa_' + s.id] || E.SCENARIOS[alias[s.id]]).filter(Boolean);
const autoBase = baseEntries.filter((s) => s.fidelity === 'auto').length;
const manualBase = baseEntries.filter((s) => s.fidelity === 'manual').length;
ok('通用生成基础剧本不再冒充 1:1', autoBase === 69 && manualBase === 82 && baseEntries.filter((s) => s.fidelity === 'engine').length === 2, autoBase + '/' + manualBase + '/engine2');
const allOfficial = Object.values(E.SCENARIOS).filter((s) => s.official || s.officialBranchOf || alias[s.scenarioId] || s.scenarioId);
ok('官方入口不再写死 one-to-one', allOfficial.every((s) => s.fidelity !== 'one-to-one'), allOfficial.filter((s) => s.fidelity === 'one-to-one').map((s) => s.key).join(','));
ok('自动生成剧本说明不再自称 1:1', baseEntries.filter((s) => s.fidelity === 'auto').every((s) => /不能视为 1:1/.test(String(s.how || ''))), baseEntries.filter((s) => s.fidelity === 'auto' && !/不能视为 1:1/.test(String(s.how || ''))).length);

const variants = Object.values(E.SCENARIOS).filter((s) => s.officialBranchOf);
ok('27 条替代幕变体仍在', variants.length === 27, variants.length);
ok('153 + 27 = 180', exact + variants.length === 180, exact + variants.length);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);


