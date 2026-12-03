/* 02041 / 02062 地点行动 1:1 补齐：大学广场撤退、炼金实验室调查取试剂、月下美人与后巷撤退。 */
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

const s41 = E.SCENARIOS.oa_02041;
ok('02048 大学广场有地点行动', !!(s41.locationAbilities && s41.locationAbilities['02048']));
ok('02057 炼金实验室有地点行动', !!(s41.locationAbilities && s41.locationAbilities['02057']));

const st = E.createInitial([], () => 0.25, { scenario: 'oa_02041', investigators: ['detective'] });
ok('开局在大学广场', st.inv.location === '02048');
const beforeActions = st.inv.actions;
const r1 = E.act(st, { type: 'locationAbility', slot: 0 }, st.inv.id);
ok('大学广场撤退成功', r1.ok === true, r1.msg || 'ok');
ok('撤退消耗 1 行动点', st.inv.actions === beforeActions - 1, beforeActions + '->' + st.inv.actions);
ok('02041 撤退后结束章节', st.phase === 'ended');

const st2 = E.createInitial([], (() => { let i = 0; return () => 0.9; })(), { scenario: 'oa_02041', investigators: ['detective'] });
st2.locations['02057'].inPlay = true;
st2.locations['02057'].revealed = true;
st2.inv.location = '02057';
st2.storyAssets.push({ key: '02059', name: '炼金试剂', location: '02057', under: true });
const r2 = E.act(st2, { type: 'locationAbility', slot: 0 }, st2.inv.id);
ok('炼金实验室调查可以发起', r2.ok === true, r2.msg || 'ok');
ok('调查后需要结算检定', !!st2.pendingChoice || !!st2.lastTest || st2.pendingTest, Object.keys(st2).filter((k) => /test|Choice/i.test(k)).join(','));

const st3 = E.createInitial([], () => 0.5, { scenario: 'oa_02041', investigators: ['detective'] });
st3.locations['02057'].inPlay = true;
st3.locations['02057'].revealed = true;
st3.inv.location = '02057';
st3.storyAssets.push({ key: '02059', name: '炼金试剂', location: '02057', under: true });
const realRunTestThen = E.helpers.runTestThen;
E.helpers.runTestThen = (state, stat, diff, rng, opts, cb) => { cb(true); return { ok: true }; };
try {
  s41.locationAbilities['02057'].use(st3, st3.inv);
} finally {
  E.helpers.runTestThen = realRunTestThen;
}
const concoction = st3.storyAssets.find((a) => a.key === '02059');
ok('调查成功后取走炼金试剂', !!concoction && concoction.controller === st3.inv.id && concoction.location === null, JSON.stringify(concoction));

const s62 = E.SCENARIOS.oa_02062;
ok('02070 月下美人有地点行动', !!(s62.locationAbilities && s62.locationAbilities['02070']));
ok('02077 后巷有地点行动', !!(s62.locationAbilities && s62.locationAbilities['02077']));

console.log('\n02041/02062 地点行动收口: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
