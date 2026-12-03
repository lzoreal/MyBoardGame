/* 51015《重返百赌百胜》1:1 收尾：污点组 51018/51019 注册、涌动与显现效果。 */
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

const s = E.SCENARIOS.oa_51015;
const caught = (s.encounters || []).filter((e) => e.id === '51018');
const stakes = (s.encounters || []).filter((e) => e.id === '51019');
ok('51018 骗术穿帮注册 2 张', caught.length === 2, caught.length);
ok('51018 涌动已接线', caught.every((e) => e.surge === true));
ok('51018 显现效果已接线', caught.every((e) => e.effect === 'aonCaughtCheating'));
ok('51019 提高赌注注册 2 张', stakes.length === 2, stakes.length);
ok('51019 显现效果已接线', stakes.every((e) => e.effect === 'aonRaiseStakes'));

const st = E.createInitial([], () => 0.5, { scenario: 'oa_51015', investigators: ['detective'] });
const deckIds = st.encounter.deck.map((c) => c.id || c.key);
ok('遭遇牌库含 51018 两张', deckIds.filter((x) => x === '51018').length === 2, deckIds.filter((x) => x === '51018').length);
ok('遭遇牌库含 51019 两张', deckIds.filter((x) => x === '51019').length === 2, deckIds.filter((x) => x === '51019').length);
ok('遭遇牌库共 28 张', st.encounter.deck.length === 28, st.encounter.deck.length);

const p = st.inv;
p.resources = 5;
p.damage = 0;
p.flags = p.flags || {};
p.flags.aonCheated = true;
E.helpers.runEncounterEffect('aonCaughtCheating', st, { id: '51018' }, () => 0.5, p);
ok('作弊被抓：失去 2 资源', p.resources === 3, p.resources);
ok('作弊被抓：受到 1 点伤害', p.damage === 1, p.damage);

const p2 = st.players[0];
p2.flags = p2.flags || {};
p2.flags.aonCheated = false;
const before = p2.resources;
E.helpers.runEncounterEffect('aonCaughtCheating', st, { id: '51018' }, () => 0.5, p2);
ok('未作弊者不受影响', p2.resources === before, p2.resources);

E.helpers.runEncounterEffect('aonRaiseStakes', st, { id: '51019' }, () => 0.5, p2);
ok('提高赌注给出三个选项', !!st.pendingChoice && st.pendingChoice.options.length === 3, st.pendingChoice && st.pendingChoice.options.length);

console.log('\n51015 污点组: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
