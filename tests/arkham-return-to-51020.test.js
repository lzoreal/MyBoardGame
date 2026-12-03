/* 51020《重返博物馆之夜》1:1 验收：两张新展厅加入、随机移除 2 张、暗影之子资源 */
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
  'arkham-official-fidelity.js', 'arkham-official-return-to.js',
  'arkham-official-return-to-locations.js', 'arkham-official-return-to-locations-extra.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const SC = E.SCENARIOS.oa_51020;

function init() { return E.createInitial([], () => 0.2, { scenario: 'oa_51020', investigators: ['detective'] }); }
function hall(state, card) {
  return Object.keys(state.locations).map((id) => state.locations[id]).find((l) => String(l.cardId) === String(card));
}

ok('51020 继承基础三幕三议程', SC.act.length === 3 && SC.agenda.length === 3);
ok('两张新展厅都作为独立地点存在', !!hall(init(), '51021') && !!hall(init(), '51022'));
ok('旧展厅 02132 没有被替换', !!hall(init(), '02132'));
ok('新增地点记录包含两张展厅', (SC.returnToAddedLocations || []).length === 2);

const st = init();
const deckHalls = st.locationDeck.filter((id) => st.locations[id] && /展厅/.test(st.locations[id].name) && String(st.locations[id].cardId) !== '02137');
ok('展厅牌库 5 张 + 禁止入内 1 张', st.locationDeck.length === 6, st.locationDeck.length);
ok('牌库底为禁止入内 02137', String(st.locations[st.locationDeck[st.locationDeck.length - 1]].cardId) === '02137');
ok('随机移除 2 张后只剩 5 张展厅', deckHalls.length === 5, deckHalls.length);
ok('两张新展厅开局都不在场', !hall(st, '51021').inPlay && !hall(st, '51022').inPlay);
ok('展厅 51021 数值正确', Number(hall(st, '51021').clues) === 1 && Number(hall(st, '51021').shroud) === 3);

const failSt = init();
const failLoc = hall(failSt, '51021');
failLoc.inPlay = true;
failSt.inv.location = failLoc.id;
const hp = Number(failSt.inv.damage) || 0;
H.runScenarioHook(failSt, 'investigate', { inv: failSt.inv, location: failLoc, success: false });
ok('51021 调查失败受 1 伤害', (Number(failSt.inv.damage) || 0) === hp + 1, [hp, failSt.inv.damage]);

const actSt = init();
const actLoc = hall(actSt, '51022');
actLoc.inPlay = true;
actSt.inv.location = actLoc.id;
const beforeClues = Number(actSt.inv.clues) || 0;
const spec = E.returnToLocationSpecs && E.returnToLocationSpecs['51022'];
const used = spec && spec.use(actSt, actSt.inv, actLoc);
const horror = (actSt.enemies || []).find((e) => e.name === '追猎恐魔');
ok('51022 行动获得 2 线索', !!used && (Number(actSt.inv.clues) || 0) === beforeClues + 2);
ok('51022 无追猎恐魔时生成在博物馆大厅', !!horror && horror.location === '02127', horror && horror.location);
ok('追猎恐魔入场自动附属暗影之子', !!actSt.flags.shadowSpawnedAttached && Number(actSt.flags.shadowSpawnedRes) === 0);
ok('0 资源时追猎恐魔保持基础 2/3/2', horror.fight === 2 && horror.maxHealth === 3 && horror.evade === 2, [horror.fight, horror.maxHealth, horror.evade]);

H.shadowSpawned(actSt, 1);
ok('1 资源时 +1 战斗/生命/闪避', horror.fight === 3 && horror.maxHealth === 4 && horror.evade === 3 && horror.health === 4, [horror.fight, horror.maxHealth, horror.evade, horror.health]);
H.shadowSpawned(actSt, 1);
H.shadowSpawned(actSt, 1);
ok('3 资源时追猎恐魔获得群体攻击', horror.massive === true && Number(horror.shadowSpawnedRes) === 3);

const act2 = init();
const loc2 = hall(act2, '51022');
loc2.inPlay = true;
const h2 = H.spawnEnemy(act2, 'dwlHuntingHorror', '02127');
H.shadowSpawned(act2, 1);
const before = h2.fight;
const spec2 = E.returnToLocationSpecs['51022'];
spec2.use(act2, act2.inv, loc2);
ok('追猎恐魔已入场时 51022 不再生成第二只', (act2.enemies || []).filter((e) => e.name === '追猎恐魔').length === 1);
ok('追猎恐魔已入场时暗影之子 +1 资源', Number(act2.flags.shadowSpawnedRes) === 2 && h2.fight === before + 1, [act2.flags.shadowSpawnedRes, before, h2.fight]);

const ag = init();
ag.agenda.stage = 2;
H.runScenarioHook(ag, 'agendaAdvanced', { stage: 2, from: 1 });
ok('议程 1b 推进后下一张议程强制能力提前触发', (ag.enemies || []).some((e) => e.name === '追猎恐魔'));

const db = init();
ok('遭遇表含 2 张黑暗指令与 2 张虚空之夜',
  (db.encounter.deck || []).filter((c) => String(c.id) === '51023').length === 2
  && (db.encounter.deck || []).filter((c) => String(c.id) === '51024').length === 2,
  [(db.encounter.deck || []).filter((c) => String(c.id) === '51023').length,
    (db.encounter.deck || []).filter((c) => String(c.id) === '51024').length]);

H.runEncounterEffect('rt51023', db, { name: '黑暗指令' });
ok('追猎恐魔不在场时黑暗指令暂附在一边', db.flags.rt51023Pending === true);
const dbHorror = H.spawnEnemy(db, 'dwlHuntingHorror', '02127');
ok('追猎恐魔入场后黑暗指令附属到它身上', db.flags.rt51023Pending === false && String(db.flags.rt51023EnemyId) === String(dbHorror.id));

const dbDmg = db.inv.damage;
const dbHor = db.inv.horror;
H.runScenarioHook(db, 'enemyAttacked', { enemy: dbHorror, target: db.inv });
ok('黑暗指令：攻击额外 1 伤 1 恐惧并弃掉本卡',
  db.inv.damage === dbDmg + 1 && db.inv.horror === dbHor + 1 && !db.flags.rt51023EnemyId,
  [db.inv.damage, db.inv.horror]);

const night = init();
H.runEncounterEffect('rt51024', night, { name: '虚空之夜' });
ok('虚空之夜在暗影之子上放 1 资源', Number(night.flags.shadowSpawnedRes) === 1, String(night.flags.shadowSpawnedRes));

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
