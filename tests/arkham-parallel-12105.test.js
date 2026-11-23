/* Core 2026 · 烈火渐起 12105：三幕地点、烈焰仆从、着火了！ */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
function eq(name, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) { pass++; console.log('  ok   ' + name + ' = ' + a); }
  else { fail++; console.log('  FAIL ' + name + ' got=' + a + ' want=' + b); }
}
global.window = {};
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-all.js', 'arkham-official-parallel.js',
  'arkham-official-core.js', 'arkham-official-dunwich.js',
  'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
  'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
  'arkham-official-fidelity.js', 'arkham-official-variants.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));

const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_12105;
const L = {
  friend: 'oa_12105_12113', dorm: 'oa_12105_12117', square: 'oa_12105_12116',
  orne: 'oa_12105_12120', science: 'oa_12105_12118', obs: 'oa_12105_12119'
};
const st = E.createInitial([], () => 0.2, { scenario: 'oa_12105', investigators: ['detective'] });
const p = st.players[0];

function fire(n) {
  return (st.attachments || []).filter((a) => a.cardId === '12129').length >= n;
}

eq('手工保真度', S.fidelity, 'manual');
eq('开局在朋友的房间', p.location, L.friend);
ok('朋友的房间入场', st.locations[L.friend].inPlay === true);
ok('宿舍与广场尚未入场', !st.locations[L.dorm].inPlay && !st.locations[L.square].inPlay);
eq('议程1阈值', st.agenda.max, 3);
ok('非第四幕不能撤退', S.canResign === false);

p.clues = 2;
const a1 = E.act(st, { type: 'actAbility' }, p.id, () => 0.2);
ok('第一幕共同花费2线索推进', a1.ok === true, a1.msg || '');
eq('进入第二幕', st.act.stage, 2);
ok('宿舍与广场入场', st.locations[L.dorm].inPlay && st.locations[L.square].inPlay);
ok('朋友的房间着火', fire(1));
ok('烈焰仆从生成在宿舍', st.enemies.some((e) => e.key === 'flameServant' && e.location === L.dorm));
eq('烈焰仆从数值', st.enemies.find((e) => e.key === 'flameServant').health, 5);

p.location = L.square;
const adv2 = E.helpers.checkAct(st);
ok('全员到达广场自动推进', adv2 === true);
eq('进入第三幕', st.act.stage, 3);
ok('烈焰仆从移出游戏', !st.enemies.some((e) => e.key === 'flameServant') && st.flags.flameBossAside === true);
ok('朋友的房间移出游戏', st.locations[L.friend].inPlay === false);
ok('奥恩/科技馆/天文台入场', st.locations[L.orne].inPlay && st.locations[L.science].inPlay && st.locations[L.obs].inPlay);

p.location = L.orne;
p.clues = 3;
const a3 = E.act(st, { type: 'actAbility' }, p.id, () => 0.2);
ok('奥恩图书馆共同花费3线索推进', a3.ok === true, a3.msg || '');
eq('进入第四幕', st.act.stage, 4);
ok('亨利加入', st.storyAssets.some((x) => x.key === 'flameHenry' && x.controller === p.id));
ok('烈焰仆从在大学广场再生成', st.enemies.some((e) => e.key === 'flameServant' && e.location === L.square));
eq('广场线索 3/人', st.locations[L.square].clues, 3);
ok('第四幕可以撤退', S.canResign === true);

p.location = L.square;
p.clues = 1;
const boss = () => st.enemies.find((e) => e.key === 'flameServant');
const beforeHp = boss().health;
const a4 = E.act(st, { type: 'actAbility' }, p.id, () => 0.2);
ok('花1线索造成1伤害', a4.ok === true, a4.msg || '');
eq('烈焰仆从掉血', boss() ? boss().health : 0, beforeHp - 1);
eq('线索被支付', p.clues, 0);

boss().health = 1;
p.clues = 1;
E.act(st, { type: 'actAbility' }, p.id, () => 0.2);
ok('击败烈焰仆从即胜利', st.phase === 'ended' && st.resolution && st.resolution.result === 'win');
ok('烈焰仆从从场上移除', !st.enemies.some((e) => e.key === 'flameServant'));

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
