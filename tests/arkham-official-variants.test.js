/* 官方 153 + 官方替代幕变体 27 = 180 剧本入口验收 */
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
  'arkham-official-all.js', 'arkham-official-core.js', 'arkham-official-dunwich.js',
  'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
  'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
  'arkham-official-tde-06168.js', 'arkham-official-tde-06206.js',
  'arkham-official-tde-06247.js', 'arkham-official-tde-06286.js',
  'arkham-official-tde-06333.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));

const E = global.window.ArkhamEngine;
const idx = require(path.join(root, 'content', 'arkham', 'official-scenario-index.json'));
const CORE_ALIAS = { '01104': 'official_gathering', '01120': 'official_midnight', '01142': 'official_devourer' };

const baseEntries = idx.scenarios.filter((s) => E.SCENARIOS['oa_' + s.id] || (CORE_ALIAS[s.id] && E.SCENARIOS[CORE_ALIAS[s.id]]));
ok('153 条官方基础剧本全部接入', baseEntries.length === 153, baseEntries.length);
ok('官方索引无遗漏', idx.scenarios.length === 153, idx.scenarios.length);

const variants = Object.values(E.SCENARIOS).filter((s) => s.officialBranchOf);
ok('官方替代幕变体为 27 条', variants.length === 27, variants.length);
ok('153 官方 + 27 变体 = 180', baseEntries.length + variants.length === 180, baseEntries.length + variants.length);
ok('全部 180 条均可定位到剧本对象', baseEntries.every((s) => {
  const sc = E.SCENARIOS['oa_' + s.id] || E.SCENARIOS[CORE_ALIAS[s.id]];
  return !!sc && Array.isArray(sc.act) && Array.isArray(sc.agenda);
}) && variants.every((s) => Array.isArray(s.act) && Array.isArray(s.agenda)));

const expected = [];
for (const sc of idx.scenarios) {
  const groups = {};
  (sc.acts || []).forEach((a) => { (groups[a.stage] = groups[a.stage] || []).push(a); });
  Object.keys(groups).forEach((stage) => {
    groups[stage].forEach((a, i) => {
      if (i > 0 && /版本二|版本三|版本四/.test(a.name || '')) expected.push({ base: sc.id, act: a });
    });
  });
}
ok('官方索引中的替代幕恰为 27 条', expected.length === 27, expected.length);

let fidelity = 0;
for (const v of variants) {
  const e = expected.find((x) => x.act.id === v.variantActId && x.base === String(v.officialBranchOf || '').replace(/^oa_/, ''));
  const actCards = (v.act || []).filter((a) => a.cardId);
  const act = (v.act || []).find((a) => a.cardId === v.variantActId);
  const okv = !!e && !!act
    && v.key === 'oa_v_' + v.variantActId
    && act.stage === e.act.stage
    && act.label !== undefined;
  const textOk = act && (act.text || '') === (e ? (e.act.text || '') : '')
    && (act.advanceText || '') === (e ? (e.act.backText || '') : '');
  const labelOk = act && String(act.label || '').includes(e ? e.act.name : '');
  if (okv && textOk && labelOk && actCards.length >= 1) fidelity++;
  else console.log('  FAIL 分支 ' + v.key + ' base=' + v.officialBranchOf + ' act=' + v.variantActId);
}
ok('27 条变体的幕 ID / 阶段 / 正反面文本与官方索引逐字一致', fidelity === variants.length, fidelity + '/' + variants.length);

let started = 0;
for (const v of variants) {
  try {
    const st = E.createInitial([], () => 0.15, { scenario: v.key, investigators: ['detective', 'scholar'] });
    const loc = st.players && st.players[0] && st.players[0].location;
    if (loc && v.locations && v.locations[loc] && st.act && st.act.stage >= 1 && st.encounter && st.encounter.deck.length > 0) started++;
    else console.log('  FAIL 开局 ' + v.key + ' loc=' + loc);
  } catch (err) {
    console.log('  FAIL 开局 ' + v.key + ' ' + err.message);
  }
}
ok('27 条变体均可独立开局', started === variants.length, started + '/' + variants.length);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
