/* 往昔遗物 90065：探索牌堆、遗迹地点、遗物、撤退 */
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
const s = E.SCENARIOS.oa_90065;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_90065', investigators: ['detective'] });
const p = st.players[0];
const L = { hall: 'oa_90065_90072', passage: 'oa_90065_90070', chamber: 'oa_90065_90071' };

eq('手工保真度', s.fidelity, 'manual');
eq('开局在石厅', p.location, L.hall);
ok('石厅入场', st.locations[L.hall].inPlay === true);
ok('通道与密室未入场', !st.locations[L.passage].inPlay && !st.locations[L.chamber].inPlay);
eq('探索牌堆 8 张', (st.flags.relicDeck || []).length, 8);
eq('议程阈值 +1/人', st.agenda.max, 5);

// 探索必须清空本地线索
st.locations[L.hall].clues = 1;
eq('有线索时不能探索', s.act[0].action.can(st, p), '本地点的线索尚未发现完');
st.locations[L.hall].clues = 0;
st.flags.relicDeck = ['90073', '90070', '90071'];
const r1 = E.act(st, { type: 'actAbility' }, p.id, () => 0.2);
ok('探索行动成功', r1.ok === true, r1.msg || '');
ok('取得玉石鳄鱼', st.storyAssets.some((a) => a.cardId === '90073' && a.controller === p.id));
ok('遗物受伤代价', p.damage >= 2, p.damage + '/9');

st.players.forEach((q) => { q.location = L.hall; });
E.act(st, { type: 'actAbility' }, p.id, () => 0.2);
eq('发现秘密通道', p.location, L.passage);
ok('内部密室同时入场', st.locations[L.chamber].inPlay === true);
eq('通道连接石厅与密室', st.locations[L.passage].links, [L.hall, L.chamber]);

p.location = L.chamber;
st.locations[L.chamber].clues = 0;
p.clues = 4;
const before = st.act.stage;
const adv = E.act(st, { type: 'actAbility' }, p.id, () => 0.2);
eq('内部密室共同花 4 线索推进', st.act.stage, before + 1);
ok('推进成功', adv.ok === true, adv.msg || '');
eq('第二幕', st.act.cardId, '90069');

p.location = L.hall;
const res = E.act(st, { type: 'resign' }, p.id, () => 0.2);
ok('石厅可撤退', res.ok === true, res.msg || '');
ok('撤退标记', p.resigned === true);

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_90065', investigators: ['detective'] });
st2.flags.relicDeck = ['90066b'];
st2.locations[L.hall].clues = 0;
const re = E.act(st2, { type: 'actAbility' }, st2.players[0].id, () => 0.2);
ok('探索抽出坑洞原住民', re.ok === true && st2.enemies.length === 1 && st2.enemies[0].key === 'relicDweller');
eq('坑洞原住民生命 +1/人', st2.enemies[0] && st2.enemies[0].health, 7);
ok('坑洞原住民猎手反击精英', !!st2.enemies[0] && st2.enemies[0].hunter && st2.enemies[0].retaliate && st2.enemies[0].elite);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
