/* 01120《午夜假面》1:1 收尾：假面猎手字段与显式设置。 */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
global.window = global;
const html = fs.readFileSync(path.join(root, 'design', 'arkham.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="..\/js\/games\/(arkham[^"]*\.js)/g)].map((m) => m[1]);
for (const f of scripts) require(path.join(root, 'js', 'games', f));
const E = global.window.ArkhamEngine;
const s = E.SCENARIOS.official_midnight;
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}

ok('剧本保真标记改为 manual', s.fidelity === 'manual', s.fidelity);
ok('显式 setup 已存在', typeof s.hooks.setup === 'function');
const e = E.ENEMIES.e01121b;
ok('假面猎手有生成关键字', !!e.spawn, e.spawn);
ok('假面猎手猎物线索最多', e.prey === 'clues', e.prey);
ok('假面猎手每调查员 +2 生命', e.healthBonusPerInvestigator === 2);
ok('假面猎手交战锁线索', e.clueLock === true);
ok('假面猎手胜利 2', e.victory === 2);
const st = E.createInitial([], () => 0.2, { scenario: 'official_midnight', investigators: ['detective', 'scholar'] });
ok('所有 11 个地点入场', Object.keys(s.locations).filter((id) => st.locations[id] && st.locations[id].inPlay).length === 11);
ok('仅你的房子已揭示', st.locations.om_house.revealed === true && st.locations.om_rivertown.revealed === false);
ok('全员从你的房子开始', st.players.every((p) => p.location === 'om_house'));

console.log('\n01120 1:1 收尾: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
