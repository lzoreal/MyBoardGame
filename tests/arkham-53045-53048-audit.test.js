/* 53045《重返久远腹地（上）》/53048《重返久远腹地（下）》：1:1 边界专项 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra != null ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra != null ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js',
 'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
 'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
 'arkham-official-tde-06168.js', 'arkham-official-tde-06206.js', 'arkham-official-tde-06247.js',
 'arkham-official-tde-06286.js', 'arkham-official-tde-06333.js', 'arkham-official-fidelity.js',
 'arkham-official-variants.js', 'arkham-official-return-to.js', 'arkham-official-return-to-locations.js',
 'arkham-official-return-to-locations-extra.js'].forEach((f) => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const sc45 = E.SCENARIOS.oa_53045;
const sc48 = E.SCENARIOS.oa_53048;
function game(id, rng) { return E.createInitial([], rng || (() => 0.999), { scenario: id }); }
function newLoc(st, cardId) {
  return Object.keys(st.locations).map((id) => st.locations[id]).filter((l) => String(l.cardId) === String(cardId))[0];
}

/* ---------------- 53045 ---------------- */
console.log('53045 重返久远腹地（上）');
let st = game('oa_53045');
eq('Act 1a 替换为 53046', st.act.cardId, '53046');
eq('Act 1a 线索 2/人', st.act.clues, 2);
eq('探索牌库 6 张', st.explorationDeck.length, 6);
ok('探索牌库只含丛林地点', st.explorationDeck.every((c) => c.kind === 'location'));
let deck45 = st.explorationDeck.map((c) => c.id);
ok('探索牌库固定两张绿色地点', deck45.indexOf('04070') >= 0 && deck45.indexOf('04217') >= 0);
[['04071', '04226'], ['04072', '04224'], ['04069', '04223'], ['04073', '04222']].forEach((pair) => {
  eq('四符号配对各取一张 ' + pair.join('/'), deck45.filter((id) => pair.indexOf(id) >= 0).length, 1);
});
eq('探索牌库总数为六张', deck45.length, 6);
eq('羽蛇遭遇 2 张', st.encounter.deck.filter((c) => c.key === 'rt53045Feathered').length, 2);
eq('新翼蛇卡号', st.enemies.hoteWinged.cardId, '53046b');
eq('新翼蛇不能击败', st.enemies.hoteWinged.cannotBeDefeated, true);
eq('羽蛇战斗值基值 3', st.enemies.hoteFeathered.fight, 3);

let p = st.players[0];
let wing = H.spawnEnemy(st, 'rt53045Winged', '04206');
ok('新翼蛇在昆扬之口生成', !!wing && wing.location === '04206');
H.damageEnemy(st, wing, 5);
eq('新翼蛇 5 伤害后治愈', wing.health, 99);
eq('新翼蛇 5 伤害后横置', wing.exhausted, true);
eq('新翼蛇 5 伤害后本轮不重整', wing.noAutoReady, true);

st.act.stage = 2;
p.location = '04206';
p.clues = 2;
wing.health = 95; wing.damageTaken = 5; wing.exhausted = false; wing.noAutoReady = false;
let mouthAb = sc45.locationAbilityFor(st, st.locations['04206'], p);
ok('昆扬之口支柱行动可用', !!mouthAb && !!mouthAb.use);
mouthAb.use(st, p, st.locations['04206']);
eq('支柱放置后新翼蛇治愈', wing.health, 99);
eq('支柱放置后新翼蛇横置', wing.exhausted, true);
eq('支柱放置后本轮不重整', wing.noAutoReady, true);

let fea = H.spawnEnemy(st, 'rt53045Feathered', '04206');
ok('羽蛇生成后带行动能力', !!fea && !!fea.actionAbility);
st.locations['04206'].pillars = 0;
eq('0 支柱时羽蛇战斗值 0', 3 + sc45.enemyBonus(st, fea, 'enemyFightBonus'), 0);
st.locations['04206'].pillars = 3;
sc45.hooks.roundStart(st, {});
eq('3 支柱时羽蛇战斗值 3', 3 + sc45.enemyBonus(st, fea, 'enemyFightBonus'), 3);
eq('3 支柱时羽蛇警戒', fea.alert, true);
eq('3 支柱时羽蛇猎手', fea.hunter, true);

let other = H.spawnEnemy(st, 'rt53045Winged', '04206');
st.tfaSupplies.scepter = true;
let res = fea.actionAbility.custom(st, p, fea, {}, () => 0.999);
ok('神秘权杖自动闪避', fea.exhausted === true && fea.engaged === false);
if (st.pendingChoice && st.pendingChoice.id === 'rt53047_target') {
  sc45.hooks.choiceResolved(st, { id: 'rt53047_target', choice: other.id, enemyId: fea.id, inv: p, invId: p.id });
}
eq('神秘权杖把伤害打向另一敌人', other.health, 98);

st.tfaSupplies.compass = true;
p.location = '04217';
st.explorationDeck = ['04069', '04070', '04071', '04072', '04073', '04217'].map((id) => ({ kind: 'location', id: id }));
let compass = sc45.locationAbilitiesFor(st, st.locations['04217'], p).filter((a) => /任意地点/.test(a.label || ''));
eq('任意地点可见昆扬之口指南针补给', compass.length, 1);
compass[0].use(st, p);
ok('指南针提示探索牌库顶', st.pendingChoice && st.pendingChoice.id === 'rt53045_compass');
let before = st.explorationDeck.map((c) => c.id);
let top3 = before.slice(0, 3);
sc45.hooks.choiceResolved(st, { id: 'rt53045_compass', choice: 'c1', inv: p, invId: p.id });
eq('指南针选中的卡移到牌库底', st.explorationDeck[st.explorationDeck.length - 1].id, top3[1]);
eq('指南针其余两张留在顶部', st.explorationDeck.slice(0, 2).map((c) => c.id).join(','), [top3[0], top3[2]].join(','));

st.encounter = { deck: [{ id: '04220', key: 'hoteBasilisk' }], discard: [] };
st.explorationDeck = [];
sc45.hooks.explore(st, { success: true, inv: p, location: st.locations['04217'] });
eq('成功探索后遭遇牌库顶进入探索牌库', st.explorationDeck.length, 1);
eq('洗入的敌人保留敌人类型', st.explorationDeck[0].kind, 'enemy');

/* ---------------- 53048 ---------------- */
console.log('53048 重返久远腹地（下）');
st = game('oa_53048');
eq('使用 Part 2 基础剧本', st.act.cardId, '04213');
eq('起点为昆扬之口深层', st.players[0].location, '04206b');
eq('探索牌库 5 张', st.explorationDeck.length, 5);
ok('探索牌库无探索遭遇', st.explorationDeck.every((c) => c.kind === 'location'));
ok('探索牌库含 04222', st.explorationDeck.some((c) => c.id === '04222'));
ok('探索牌库含 4 张新地点', st.explorationDeck.filter((c) => ['53049', '53050', '53051', '53052'].indexOf(String((st.locations[c.id] || {}).cardId)) >= 0).length === 4);
eq('新地点总数 4', Object.keys(st.locations).filter((id) => st.locations[id].rt53048New).length, 4);

p = st.players[0];
st.tfaSupplies.compass = true;
st.tfaSupplies.pickaxe = true;
st.tfaSupplies.water = true;
let l49 = newLoc(st, '53049');
let l50 = newLoc(st, '53050');
let l51 = newLoc(st, '53051');
let l52 = newLoc(st, '53052');
ok('53049 存在并在探索牌库', !!l49 && st.explorationDeck.some((c) => c.id === l49.id));
eq('53049 隐蔽 4', l49.shroud, 4);
eq('53049 线索 2', l49.clues, 2);
eq('53049 固定线索不按人数乘算', l49.cluesPerInvestigator, undefined);
eq('53049 连接符号', l49.connectionSymbols.join(','), 'green,yellow,red');
eq('53050 连接符号', l50.connectionSymbols.join(','), 'green,yellow,purple');
eq('53051 连接符号', l51.connectionSymbols.join(','), 'orange,blue,yellow');
eq('53052 连接符号', l52.connectionSymbols.join(','), 'orange,green,yellow');
p.location = l49.id; p.clues = 0; l49.clues = 2;
let ab49 = sc48.locationAbilityFor(st, l49, p);
eq('53049 双行动补给', ab49.cost, 2);
ab49.use(st, p, l49);
eq('53049 发现 2 线索', p.clues, 2);
eq('53049 地点线索清空', l49.clues, 0);
ok('53049 每局一次', !!st.flags.rt53049Used);

l52.shroud = 6;
p.location = l52.id;
let ab52 = sc48.locationAbilityFor(st, l52, p);
eq('53052 隐蔽 6', l52.shroud, 6);
ab52.use(st, p, l52);
eq('53052 第一次隐蔽 -2', l52.shroud, 4);
ab52.use(st, p, l52);
eq('53052 第二次隐蔽 -4', l52.shroud, 2);
ab52.use(st, p, l52);
eq('53052 第三次隐蔽 -6', l52.shroud, 0);
ok('53052 第四次不可用', !!ab52.can(st, p, l52));

st.flags.rt53050Goop = false;
l50.clues = 0;
p.location = l50.id;
let ab50 = sc48.locationAbilityFor(st, l50, p);
ab50.use(st, p, l50);
eq('53050 快速放置毁灭', l50.doom, 1);
ok('53050 记录黏液团', !!st.flags.rt53050Goop);

p.actions = 3;
l50.clues = 1;
sc48.hooks.investigate(st, { success: false, inv: p, location: l50 });
eq('53050 调查失败无小刀失去行动', p.actions, 0);
ok('53050 调查失败结束回合', !!st.flags.endTurnAfter);

l51.clues = 0;
st.players.forEach((x) => { x.location = l51.id; });
sc48.hooks.investigate(st, { success: true, inv: p, location: l51 });
eq('53051 无线索无火把放毁灭', l51.doom, 1);

st.tfaSupplies.map = true;
p.location = '04222';
let mapAb = sc48.locationAbilitiesFor(st, st.locations['04222'], p).filter((a) => /地图/.test(a.label || ''));
eq('任意地点可见地图补给', mapAb.length, 1);
let mouthMap = sc48.locationAbilitiesFor(st, st.locations['04206b'], p).filter((a) => /地图/.test(a.label || ''));
eq('昆扬之口不重复显示旧地图补给', mouthMap.length, 1);
ok('昆扬之口地图补给弃敌人与诡计', /敌人与诡计/.test(mouthMap[0].label || ''));
st.explorationDeck = [{ kind: 'enemy', id: '04220', key: 'hoteBasilisk' }, { kind: 'location', id: '04223' }];
st.encounter = { deck: [], discard: [] };
mapAb[0].use(st, p);
eq('地图弃掉敌人', st.encounter.discard.filter((c) => c.id === '04220').length, 1);
eq('地图保留地点', st.explorationDeck.filter((c) => c.id === '04223').length, 1);

st.explorationDeck = [];
st.encounter = { deck: [{ id: '04221', key: 'hoteAnts' }], discard: [] };
sc48.hooks.explore(st, { success: true, inv: p, location: st.locations['04222'] });
eq('53048 成功探索回洗牌库顶', st.explorationDeck.length, 1);

st.flags.tfaHarbingerAlive = true;
st.flags.tfaYigFury = 0;
st.enemies = [];
sc48.hooks.agendaAdvanced(st, { from: 1, to: 2 });
eq('议程 2 生成新预示者', st.enemies.filter((e) => String(e.cardId) === '53018').length, 1);
eq('新预示者战斗 3', st.enemies.filter((e) => String(e.cardId) === '53018')[0].fight, 3);
eq('新预示者生命 10', st.enemies.filter((e) => String(e.cardId) === '53018')[0].health, 10);
eq('新预示者精英', st.enemies.filter((e) => String(e.cardId) === '53018')[0].elite, true);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
