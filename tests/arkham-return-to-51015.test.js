/* 51015《重返百赌百胜》1:1 验收：51016 俱乐部大厅 / 51017 舞台 / 51018–51019 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
[
  'arkham.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-dunwich.js',
  'arkham-official-fidelity.js', 'arkham-official-aon.js', 'arkham-official-return-to.js',
  'arkham-official-return-to-locations.js', 'arkham-official-return-to-locations-extra.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const SC = E.SCENARIOS.oa_51015;
const make = () => E.createInitial([], () => 0.2, { scenario: 'oa_51015', investigators: ['skids', 'detective'] });
const byCard = (st, id) => Object.keys(st.locations).find((k) => String(st.locations[k].cardId) === id);
const count = (st, key) => (st.encounter.deck || []).filter((c) => String(c.key) === key).length;

const st = make();
ok('51015 完全沿用基础第 1 幕“来玩牌吧”', SC.act[0].cardId === '90013' && SC.act.length === 2);
ok('51015 完全沿用基础议程“众目睽睽”0/11', SC.agenda[0].cardId === '90012' && st.agenda.max === 11);
ok('开局 4 个在场地点：月下美人/大厅/酒吧/卡牌室',
  Object.keys(st.locations).filter((k) => st.locations[k].inPlay !== false).length === 4);
ok('俱乐部赌场管理员使用基础 02078', st.enemies.some((e) => e.cardId === '02078'));
ok('51015 遭遇牌库 28 张', st.encounter.deck.length === 28, st.encounter.deck.length);
ok('基础 24 张仍在：酒里有毒 2', count(st, '02081') === 2);
ok('骗术穿帮与提高赌注各 2 张', count(st, '51018') === 2 && count(st, '51019') === 2);
const hall = st.locations[byCard(st, '51016')];
const stage = st.locations[byCard(st, '51017')];
ok('俱乐部大厅 51016、隐蔽 4', hall && hall.shroud === 4);
ok('俱乐部舞台开局放在一边', stage && stage.inPlay === false && stage.revealed === false);
const start = st.locations[byCard(st, '02070')];
ok('地图连接：月下美人→大厅→酒吧→卡牌室，舞台只接酒吧',
  start.links.length === 1 && start.links[0] === hall.id
  && hall.links.indexOf(start.id) >= 0 && hall.links.indexOf('oa_90011_02072') >= 0
  && stage.links.length === 1 && stage.links[0] === 'oa_90011_02072');
ok('地图不重叠：起点 x12/y74，大厅 x34/y74', start.x === 12 && start.y === 74 && hall.x === 34 && hall.y === 74);

st.players[0].location = hall.id;
H.runScenarioHook(st, 'enterLocation', { inv: st.players[0], location: hall });
ok('大厅被揭示后舞台入场', hall.revealed === true && stage.inPlay === true && stage.revealed === true);

st.players[0].location = stage.id;
st.players[0].resources = 3;
const abs = SC.locationAbilitiesFor(st, stage, st.players[0]);
ok('舞台提供押资源与取线索两个行动', abs.length >= 2);
abs[0].use(st, st.players[0]);
abs[0].use(st, st.players[0]);
ok('舞台押 2 资源', stage.aonStageChips === 2 && st.players[0].resources === 1);
abs[1].use(st, st.players[0]);
ok('舞台快速度：每位调查员各得 1 线索', st.flags.aonStageCash === true && stage.aonStageChips === 0
  && st.players[0].clues === 1 && st.players[1].clues === 1);

st.act.stage = 2;
ok('舞台能力只在第 1 幕有效', SC.locationAbilitiesFor(st, stage, st.players[0]).length === 0);

const s2 = make();
s2.players[0].resources = 5;
s2.players[0].flags.aonCheated = true;
H.runEncounterEffect('aonCaughtCheating', s2, {}, () => 0.1, s2.players[0]);
ok('骗术穿帮：作弊者失 2 资源、受 1 伤害', s2.players[0].resources === 3 && s2.players[0].damage === 1);
ok('骗术穿帮具有涌动', SC.encounterSurge && SC.encounterSurge(s2, {}, { key: '51018' }) === true);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
