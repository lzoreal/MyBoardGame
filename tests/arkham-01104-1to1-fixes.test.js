/* 01104《聚集于此》1:1 收尾：01116 猎物与人数生命、01115 客厅谈判。 */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
global.window = global;
const html = fs.readFileSync(path.join(root, 'design', 'arkham.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="..\/js\/games\/(arkham[^"]*\.js)/g)].map((m) => m[1]);
for (const f of scripts) require(path.join(root, 'js', 'games', f));
const E = global.window.ArkhamEngine;
const s = E.SCENARIOS.official_gathering;
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}

ok('01116 自动对象带猎物', !!(E.ENEMIES.e01116 && E.ENEMIES.e01116.preyStat === 'combat'));
ok('01116 生命按调查员', E.ENEMIES.e01116.healthPerInvestigator === true);
ok('01116 胜利 2', E.ENEMIES.e01116.victory === 2);
ok('食尸鬼祭司生成配置同步', E.ENEMIES.ogGhoulPriest.healthPerInvestigator === true);
ok('客厅谈判行动已挂载', !!(s.locationAbilities && s.locationAbilities.og_parlor));

const st = E.createInitial([], () => 0.2, { scenario: 'official_gathering', investigators: ['detective', 'scholar'] });
s.hooks.actAdvanced(st, { stage: 3 });
const lita = st.storyAssets.find((a) => a && a.key === 'lita');
ok('第二幕推进后丽塔在客厅', !!lita && lita.location === 'og_parlor');
st.inv.location = 'og_parlor';
st.inv.clues = 1;
st.rng = () => 0.01;
const ability = s.locationAbilities.og_parlor;
ok('谈判可执行', ability.can(st, st.inv) === null, ability.can(st, st.inv));
ability.use(st, st.inv);
ok('谈判成功后控制丽塔', lita.controller === st.inv.id);
ok('丽塔提供 +1 战斗', lita.buffs && lita.buffs.combat === 1);

console.log('\n01104 1:1 收尾: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
