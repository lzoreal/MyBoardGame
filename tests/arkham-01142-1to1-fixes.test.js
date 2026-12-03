/* 01142《地底噬魔》1:1 收尾：地点 traits、乌默尔多斯庞大、显式设置、主道路撤退行动。 */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
global.window = global;
const html = fs.readFileSync(path.join(root, 'design', 'arkham.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="..\/js\/games\/(arkham[^"]*\.js)/g)].map((m) => m[1]);
for (const f of scripts) require(path.join(root, 'js', 'games', f));
const E = global.window.ArkhamEngine;
const s = E.SCENARIOS.official_devourer;
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}

ok('剧本保真标记改为 manual', s.fidelity === 'manual', s.fidelity);
ok('显式 setup 数组已存在', Array.isArray(s.setup) && s.setup.length > 0);
ok('hooks.setup 仍为函数', typeof s.hooks.setup === 'function');

const wantTraits = {
  od_main: '树林', od_woods1: '树林', od_woods2: '树林', od_woods3: '树林',
  od_woods4: '树林', od_woods5: '树林', od_woods6: '树林', od_ritual: '洞穴'
};
Object.keys(wantTraits).forEach((id) => {
  const loc = s.locations[id];
  ok('地点 ' + loc.cardId + ' ' + loc.name + ' traits=' + wantTraits[id], !!loc.traits && loc.traits.indexOf(wantTraits[id]) >= 0, loc.traits);
});
ok('仪式地是洞穴而非树林', String(s.locations.od_ritual.traits).indexOf('树林') < 0, s.locations.od_ritual.traits);

const boss = E.ENEMIES.e01157;
ok('乌默尔多斯有庞大', boss.massive === true);
ok('乌默尔多斯仍是猎手', boss.hunter === true);
ok('乌默尔多斯 +4 生命/调查员', boss.healthBonusPerInvestigator === 4, boss.healthBonusPerInvestigator);
ok('乌默尔多斯 5 战 / 6 闪 / 3 伤 / 3 恐', boss.fight === 5 && boss.evade === 6 && boss.damage === 3 && boss.horror === 3);

const st = E.createInitial([], () => 0.4, { scenario: 'official_devourer', investigators: ['detective', 'scholar'] });
ok('设置后随机 4 片密林入场', Object.keys(st.locations).filter((id) => /^od_woods/.test(id) && st.locations[id].inPlay).length === 4);
ok('主道路始终入场且已揭示', st.locations.od_main.inPlay !== false && st.locations.od_main.revealed === true);
ok('仪式地未入场', st.locations.od_ritual.inPlay === false);

const ab = s.locationAbilities.od_main;
ok('主道路有撤退行动', !!ab && typeof ab.use === 'function');
ok('主道路撤退消耗 1 行动点', ab && ab.cost === 1, ab && ab.cost);

const st2 = E.createInitial([], () => 0.4, { scenario: 'official_devourer', investigators: ['detective'] });
const inv2 = st2.inv;
const before = inv2.actions;
const r = E.act(st2, { type: 'locationAbility', slot: 0 }, inv2.id);
ok('主道路撤退行动成功', r.ok === true, r.msg || 'ok');
ok('撤退消耗 1 行动点', inv2.actions === before - 1, before + '->' + inv2.actions);
ok('调查员被标记撤退', inv2.resigned === true);
ok('单人撤退进入 R0 结局', st2.phase === 'ended' && st2.resolution && st2.resolution.key === 'R0', st2.resolution && st2.resolution.key);

const st3 = E.createInitial([], () => 0.4, { scenario: 'official_devourer', investigators: ['detective'] });
st3.inv.location = 'od_woods1';
const abWoods = s.locationAbilities.od_woods1;
ok('密林没有额外的撤退行动', !abWoods);

console.log('\n01142 1:1 收尾: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
