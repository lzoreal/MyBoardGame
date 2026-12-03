/* 12133《迷烟重重》1:1 收尾：12137 俄洛寇斯印记注册为可抽遭遇，并接入回合末伤害与双行动弃牌。 */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
global.window = global;
const html = fs.readFileSync(path.join(root, 'design', 'arkham.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="..\/js\/games\/(arkham[^"]*\.js)/g)].map((m) => m[1]);
for (const f of scripts) require(path.join(root, 'js', 'games', f));
const E = global.window.ArkhamEngine;
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}

const s = E.SCENARIOS.oa_12133;
const entry = (s.encounters || []).find((e) => e.id === '12137');
ok('12137 已注册进遭遇表', !!entry);
ok('12137 数量为 4', entry && entry.quantity === 4, entry && entry.quantity);
ok('12137 有显现效果', entry && entry.effect === 'smokeMark', entry && entry.effect);
ok('显式 setup 数组存在', Array.isArray(s.setup) && s.setup.length > 0);

const st = E.createInitial([], () => 0.35, { scenario: 'oa_12133', investigators: ['detective'] });
st.inv.threats = [];
E.helpers.runEncounterEffect('smokeMark', st, { id: '12137', name: '俄洛寇斯印记' }, Math.random, st.inv);
const mark = (st.inv.threats || []).find((t) => t.smokeMark);
ok('显现后进入威胁区', !!mark);
ok('威胁卡卡号为 12137', mark && mark.cardId === '12137', mark && mark.cardId);
ok('重复显现不会叠加', (() => {
  E.helpers.runEncounterEffect('smokeMark', st, { id: '12137' }, Math.random, st.inv);
  return (st.inv.threats || []).filter((t) => t.smokeMark).length === 1;
})());

const beforeDamage = st.inv.damage || 0;
s.hooks.playerTurnEnd(st, { inv: st.inv });
ok('回合结束受到 1 点伤害', (st.inv.damage || 0) > beforeDamage, beforeDamage + '->' + (st.inv.damage || 0));

const abilities = s.locationAbilitiesFor(st, st.locations[st.inv.location], st.inv) || [];
const discard = abilities.find((a) => a && a.label && a.label.indexOf('俄洛寇斯印记') >= 0);
ok('地点行动出现“行动×2：弃掉俄洛寇斯印记”', !!discard);
ok('弃掉印记为双行动', discard && discard.cost === 2, discard && discard.cost);
if (discard) {
  discard.use(st, st.inv);
  ok('使用后印记从威胁区移除', !(st.inv.threats || []).some((t) => t.smokeMark));
}

console.log('\n12133 俄洛寇斯印记: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
