/* 毁灭之地变体：进入哨兵峰推进并放置赛斯·毕晓普 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js', 'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js', 'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;

for (const [key, actId, wantMissing] of [['oa_v_02279', '02279', 0], ['oa_v_02280', '02280', 1]]) {
  const st = E.createInitial([], () => 0.2, { scenario: key, investigators: ['detective'] });
  const p = st.players[0];
  st.act.stage = 2;
  st.act.cardId = actId;
  p.location = '02284';
  st.locations['02284'].inPlay = true;
  st.locations['02284'].revealed = true;
  E.helpers.checkAct(st);
  ok(key + ' 进入哨兵峰推进到第三幕', st.act.stage === 3, st.act.stage);
  const silas = (st.enemies || []).filter((e) => e.name === '赛斯·毕晓普')[0];
  ok(key + ' 放置赛斯·毕晓普', !!silas && silas.location === '02284', silas && silas.location);
  ok(key + ' 毕晓普预置伤害符合版本', !!silas && (Number(silas.maxHealth) - Number(silas.health)) === wantMissing, silas && (silas.maxHealth + '/' + silas.health));
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);

