/* 09501《谜雨 / Riddles and Rain》专项测试：伦敦布局、四幕/四密谋、
   红手套隐匿、阴影/诱饵、遭遇组、R1–R4 与页面接入。 */
const path = require('path');
const fs = require('fs');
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
  'arkham-official-all.js', 'arkham-official-card-effects.js', 'arkham-official-tsk-09501.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const S = E.SCENARIOS.oa_09501;
const STREET = 'oa_09501_09510', BEN = 'oa_09501_09511', ABBEY = 'oa_09501_09512';
const GARDENS = 'oa_09501_09513', BRIDGE = 'oa_09501_09514', GATE = 'oa_09501_09515';
const TOWER = 'oa_09501_09516', PRISON = 'oa_09501_09517';
const mk = (n, flags) => E.createInitial([], () => 0.2, {
  scenario: 'oa_09501', investigators: n === 2 ? ['detective', 'scholar'] : ['detective'],
  flags: flags || {}
});
function act1(st) {
  st.inv.clues = st.act.clues;
  const r = E.act(st, { type: 'advanceAct' }, st.inv.id, () => 0.2);
  if (!r.ok) throw new Error(r.msg);
  return st;
}
function exposeFirstEnemy(st) {
  const m = st.flags.rdMinis.find((x) => x.kind === 'enemy');
  if (!m) throw new Error('no enemy mini');
  S._rdExposeMini(st, st.inv, m);
}
function onlyDecoyAt(st, locId) {
  st.flags.rdMinis = [{ uid: 'rdCompositeDecoy', kind: 'decoy', enemyKey: null, loc: locId }];
  return st.flags.rdMinis[0];
}
function pickExpose(st) {
  return st.pendingChoice.options.find((o) => String(o.key).indexOf('expose') === 0);
}
function toAct4(st) {
  act1(st);
  exposeFirstEnemy(st);
  st.inv.location = TOWER;
  st.locations[TOWER].revealed = true;
  st.inv.clues = st.act.clues;
  const r = E.act(st, { type: 'advanceAct' }, st.inv.id, () => 0.2);
  if (!r.ok) throw new Error(r.msg);
  st.locations[PRISON].revealed = true;
  st.inv.location = PRISON;
  exposeFirstEnemy(st);
  return st;
}

console.log('\n== 设置 ==');
{
  const st = mk(1);
  eq('起始地点', st.inv.location, STREET);
  eq('只有雨中伦敦街道在场', Object.values(st.locations).filter((l) => l.inPlay).map((l) => l.id), [STREET]);
  eq('第一幕2线索/人', [st.act.clues, st.locations[STREET].clues], [2, 2]);
  eq('密谋1毁灭阈值', [st.agenda.stage, st.agenda.max], [1, 2]);
  eq('渡鸦之眼在旁待命', [st.keys.length, st.keys[0].location], [1, null]);
  eq('初始无隐匿卡', st.flags.rdMinis.length, 0);
}
{
  const st = mk(2);
  eq('2人：街道4线索', st.locations[STREET].clues, 4);
  eq('2人：第一幕4线索', st.act.clues, 4);
  eq('2人：剧情日志数量正确', st.players.length, 2);
}
{
  eq('序章独自赴约标记1时间', mk(1, { rdPreambleRoute: 'alone', rdPreambleTime: 1 }).flags.rdTime, 1);
  eq('序章带后援标记2时间', mk(2, { rdPreambleRoute: 'backup', rdPreambleTime: 2 }).flags.rdTime, 2);
}

console.log('\n== 官方伦敦连接 ==');
{
  const pairs = [
    [STREET, GARDENS], [STREET, ABBEY], [STREET, BEN], [STREET, BRIDGE],
    [BEN, ABBEY], [BRIDGE, GATE], [BRIDGE, TOWER], [GATE, TOWER], [TOWER, PRISON]
  ];
  const st = mk(1);
  const bad = pairs.filter(([a, b]) => !(st.locations[a].links || []).includes(b));
  eq('九条官方连接全部存在', bad, []);
  eq('叛徒之门不直连街道', (st.locations[GATE].links || []).includes(STREET), false);
}

console.log('\n== 第一幕 / 密谋1 ==');
{
  const st = mk(1);
  act1(st);
  eq('第一幕→第二幕', [st.act.stage, st.act.cardId], [2, '09507']);
  eq('密谋直接跳到2a', [st.agenda.stage, st.agenda.doom], [2, 0]);
  eq('三处序章地点入场', Object.values(st.locations).filter((l) => l.inPlay).length, 4);
  eq('红手套进入阴影', st.flags.rdShadows.map((e) => e.name), ['戴红手套的男子']);
  eq('1人：1张敌人迷你卡+1诱饵', st.flags.rdMinis.length, 2);
}
{
  const st = mk(2);
  act1(st);
  eq('2人：1张敌人迷你卡+2诱饵', st.flags.rdMinis.length, 3);
  eq('迷你卡分布到最近地点', new Set(st.flags.rdMinis.map((m) => m.loc)).size >= 2, true);
}
{
  const st = mk(1);
  st.inv.clues = 3;
  H.advanceAgenda(st);
  eq('密谋1先推进→密谋2，并带2毁灭', [st.agenda.stage, st.agenda.doom], [2, 2]);
  eq('每位调查员受1恐惧', st.inv.horror, 1);
  eq('每位调查员失去所有线索', st.inv.clues, 0);
  eq('场景直接推进到2a', st.act.stage, 2);
  eq('红手套仍隐匿', st.flags.rdShadows.length, 1);
}

{
  const st = mk(2);
  st.players[0].location = BEN;
  st.players[1].location = GARDENS;
  st.inv = st.players[1];
  act1(st);
  const locs = st.flags.rdMinis.map((m) => m.loc);
  ok('红手套迷你卡按队长所在地均分，而不是当前行动者', locs.includes(BEN) && !locs.includes(GARDENS), locs.join(','));
}
{
  const st = mk(2);
  st.inv = st.players[1];
  st.agenda.stage = 3;
  st.agenda.max = 9;
  st.agenda.doom = 9;
  H.advanceAgenda(st);
  eq('议程3的选择交给队长', st.pendingChoice && st.pendingChoice.inv, st.players[0].id);
}

console.log('\n== 第二幕 / 密谋2 ==');
{
  const st = mk(1);
  act1(st);
  exposeFirstEnemy(st);
  eq('与红手套交战后推进第三幕', [st.act.stage, st.act.cardId], [3, '09508']);
  eq('红手套暂时离场', st.enemies.some((e) => String(e.cardId) === '09518'), false);
  eq('塔桥与伦敦塔入场', [st.locations[BRIDGE].inPlay, st.locations[TOWER].inPlay], [true, true]);
  eq('密谋直接跳到3a', [st.agenda.stage, st.agenda.doom], [3, 0]);
  eq('遭遇组洗入：23+11=34', st.encounter.deck.length, 34);
  eq('第三幕3线索/人', st.act.clues, 3);
  eq('第三幕限定伦敦塔', st.act.groupAt, TOWER);
}
{
  const st = mk(1);
  act1(st);
  H.advanceAgenda(st);
  eq('密谋2推进→3a', st.agenda.stage, 3);
  eq('记1时间', st.flags.rdTime, 1);
  eq('密谋3带4毁灭', st.agenda.doom, 4);
  eq('塔桥与伦敦塔入场', [st.locations[BRIDGE].inPlay, st.locations[TOWER].inPlay], [true, true]);
  eq('场景直接推进第三幕', st.act.stage, 3);
  eq('遭遇组洗入34张', st.encounter.deck.length, 34);
}

{
  const st = mk(1);
  act1(st);
  H.spawnEnemy(st, 'rdCrimsonAgentA', STREET);
  const rgShadow = st.flags.rdShadows.find((s) => String(s.cardId) === '09518');
  const rgMini = st.flags.rdMinis.find((m) => m.enemyKey === rgShadow.shadowKey);
  S._rdExposeMini(st, st.inv, rgMini);
  const otherShadow = st.flags.rdShadows.some((s) => String(s.cardId).indexOf('09716') === 0);
  const minisBefore = st.flags.rdMinis.length;
  st.flags.rdEngagedRG = true;
  H.checkAct(st);
  eq('第二幕完成只移走红手套，其他阴影敌人和迷你卡保留',
    [otherShadow, st.flags.rdShadows.some((s) => String(s.cardId).indexOf('09716') === 0), st.flags.rdMinis.length],
    [true, true, minisBefore]);
}
{
  const st = mk(1);
  act1(st);
  H.spawnEnemy(st, 'rdCrimsonAgentA', STREET);
  const before = st.flags.rdMinis.length;
  st.agenda.stage = 2; st.agenda.max = 4; st.agenda.doom = 4;
  H.advanceAgenda(st);
  eq('密谋2推进把红手套和所有隐匿卡放到一边',
    [st.flags.rdShadows.length, st.flags.rdMinis.length, before > 0],
    [0, 0, true]);
}

console.log('\n== 第三幕 / 第四幕 ==');
{
  const st = mk(1);
  act1(st);
  exposeFirstEnemy(st);
  st.inv.location = TOWER;
  st.locations[TOWER].revealed = true;
  st.inv.clues = st.act.clues;
  E.act(st, { type: 'advanceAct' }, st.inv.id, () => 0.2);
  eq('第三幕→第四幕', [st.act.stage, st.act.cardId], [4, '09509']);
  eq('塔楼牢房入场', st.locations[PRISON].inPlay, true);
  eq('渡鸦之眼附在塔楼牢房', st.keys[0].location, PRISON);
  eq('所有隐匿卡在塔楼牢房', st.flags.rdMinis.map((m) => m.loc), [PRISON, PRISON]);
  eq('红手套在牢房重新隐匿', st.flags.rdShadows.length, 1);
  eq('第四幕无线索目标', st.act.clues, 0);
}
{
  const st = toAct4(mk(1));
  const rg = st.enemies.find((e) => String(e.cardId) === '09518');
  ok('红手套在牢房与调查员交战', !!rg && rg.location === PRISON && rg.engaged);
}

console.log('\n== 隐匿 / 揭露 ==');
{
  const st = mk(1);
  H.spawnEnemy(st, 'rdCrimsonAgentA', STREET);
  eq('同志会特工进入阴影', [st.enemies.length, st.flags.rdShadows.length], [0, 1]);
  eq('隐匿2=敌人+2诱饵', st.flags.rdMinis.length, 3);
  eq('阴影中的特工带1毁灭', st.flags.rdShadows[0].doom, 1);
  const m = st.flags.rdMinis.find((x) => x.kind === 'enemy');
  S._rdExposeMini(st, st.inv, m);
  eq('揭露特工后弃掉，不入场交战', [st.enemies.length, st.flags.rdShadows.length], [0, 0]);
  eq('阴影清空后移除所有迷你卡', st.flags.rdMinis.length, 0);
}
{
  const st = mk(1);
  // 直接构造一张诱饵验证肯辛顿治愈。
  st.flags.rdMinis.push({ uid: 'rdTestDecoy', kind: 'decoy', enemyKey: null, loc: GARDENS });
  st.inv.horror = 2;
  S._rdExposeMini(st, st.inv, st.flags.rdMinis.find((x) => x.uid === 'rdTestDecoy'));
  eq('肯辛顿揭露诱饵治愈1恐惧', st.inv.horror, 1);
}
{
  const st = mk(1);
  H.spawnEnemy(st, 'rdCrimsonAgentA', STREET);
  const m = st.flags.rdMinis.find((x) => x.kind === 'enemy');
  m.loc = GARDENS;
  st.inv.horror = 0;
  S._rdExposeMini(st, st.inv, m);
  eq('肯辛顿揭露会被弃掉的敌人迷你卡也受1恐惧', st.inv.horror, 1);
}

console.log('\n== 官方 Concealed 三种入口 ==');
{
  const st = mk(1);
  act1(st);
  const decoy = st.flags.rdMinis.find((m) => m.kind === 'decoy');
  st.inv.location = decoy.loc;
  const before = st.flags.rdMinis.length;
  st.chaos = ['+1'];
  const old = H.runTestThen;
  const r = E.act(st, { type: 'fightConcealed', mini: decoy.uid }, st.inv.id, () => 0.5);
  H.runTestThen = old;
  eq('基础战斗成功→揭露迷你卡，不造成伤害', [r.ok, st.flags.rdMinis.length, st.enemies.length], [true, before - 1, 0]);
  eq('基础战斗消耗1行动', st.inv.actions, 2);
}
{
  const st = mk(1);
  act1(st);
  const decoy = st.flags.rdMinis.find((m) => m.kind === 'decoy');
  st.inv.location = decoy.loc;
  st.locations[decoy.loc].clues = 0;
  st.locations[decoy.loc].clues0 = 0;
  const before = st.flags.rdMinis.length;
  st.chaos = ['+1'];
  const old = H.runTestThen;
  const r = E.act(st, { type: 'investigate' }, st.inv.id, () => 0.5);
  H.runTestThen = old;
  eq('无线索也能调查以揭露迷你卡', [r.ok, st.flags.rdMinis.length], [true, before - 1]);
}
{
  const st = mk(1);
  act1(st);
  const decoy = st.flags.rdMinis.find((m) => m.kind === 'decoy');
  st.inv.location = decoy.loc;
  st.locations[decoy.loc].clues = 1;
  st.chaos = ['+1'];
  const old = H.runTestThen;
  const r = E.act(st, { type: 'investigate' }, st.inv.id, () => 0.5);
  H.runTestThen = old;
  eq('调查成功且同时有线索/迷你卡→先选择', st.pendingChoice && st.pendingChoice.id, 'concealedInvestigate');
  const before = st.flags.rdMinis.length;
  E.act(st, { type: 'choose', choice: 'expose' }, st.inv.id, () => 0.2);
  eq('选择揭露：不发现线索', [st.flags.rdMinis.length, st.locations[decoy.loc].clues], [before - 1, 1]);
}
{
  const st = mk(1);
  act1(st);
  const decoy = st.flags.rdMinis.find((m) => m.kind === 'decoy');
  st.inv.location = decoy.loc;
  st.locations[decoy.loc].clues = 1;
  E.runOps(st, st.inv, [{ k: 'clue', n: 1 }], { id: 'test', name: '测试牌' }, () => 0.2);
  eq('卡牌自动发现线索也可改为揭露', st.pendingChoice && st.pendingChoice.id, 'concealedEffectChoice');
  const before = st.flags.rdMinis.length;
  E.act(st, { type: 'choose', choice: 'expose' }, st.inv.id, () => 0.2);
  eq('卡牌效果揭露后不发现线索', [st.flags.rdMinis.length, st.locations[decoy.loc].clues], [before - 1, 1]);
}
{
  const st = mk(1);
  act1(st);
  onlyDecoyAt(st, STREET);
  const e1 = { id: 'rdAreaE1', name: '测试敌人甲', location: STREET, health: 4, damage: 0, fight: 2, evade: 2 };
  const e2 = { id: 'rdAreaE2', name: '测试敌人乙', location: STREET, health: 4, damage: 0, fight: 2, evade: 2 };
  st.enemies.push(e1, e2);
  E.runOps(st, st.inv, [{ k: 'damageArea', n: 1 }], { id: 'test', name: '区域伤害' }, () => 0.2);
  eq('区域伤害效果可改为揭露', st.pendingChoice && st.pendingChoice.id, 'concealedEffectChoice');
  const opt = pickExpose(st);
  ok('区域伤害给出带地点的揭露选项', !!opt && /街道/.test(opt.label));
  E.act(st, { type: 'choose', choice: opt.key }, st.inv.id, () => 0.2);
  eq('区域伤害被替换：敌人与调查员都不受伤', [e1.health, e2.health, st.inv.damage, st.flags.rdMinis.length], [4, 4, 0, 0]);
}
{
  const st = mk(1);
  act1(st);
  onlyDecoyAt(st, STREET);
  const e = { id: 'rdAreaE3', name: '测试敌人丙', location: STREET, health: 4, damage: 0, fight: 2, evade: 2 };
  st.enemies.push(e);
  E.runOps(st, st.inv, [{ k: 'damageArea', n: 1 }], { id: 'test', name: '区域伤害' }, () => 0.2);
  E.act(st, { type: 'choose', choice: 'normal' }, st.inv.id, () => 0.2);
  eq('区域伤害选择原效果：敌人与调查员都受伤', [e.health, st.inv.damage, st.flags.rdMinis.length], [3, 1, 1]);
}
{
  const st = mk(1);
  act1(st);
  onlyDecoyAt(st, STREET);
  const e = { id: 'rdOtherE1', name: '测试敌人丁', location: STREET, health: 4, damage: 0, fight: 2, evade: 2 };
  st.enemies.push(e);
  E.runOps(st, st.inv, [{ k: 'damageOtherEnemy', n: 2 }], { id: 'test', name: '另一个敌人' }, () => 0.2);
  eq('对另一个敌人伤害也可改为揭露', st.pendingChoice && st.pendingChoice.id, 'concealedEffectChoice');
  E.act(st, { type: 'choose', choice: pickExpose(st).key }, st.inv.id, () => 0.2);
  eq('另一个敌人伤害被替换', [e.damage, st.flags.rdMinis.length], [0, 0]);
}
{
  const st = mk(1);
  act1(st);
  onlyDecoyAt(st, STREET);
  const e = { id: 'rdFarE1', name: '远处敌人', location: BEN, health: 4, damage: 0, fight: 2, evade: 2 };
  st.enemies.push(e);
  st.inv.location = STREET;
  st.playTarget = e.id;
  E.runOps(st, st.inv, [{ k: 'damage', n: 1 }], { id: 'test', name: '远处伤害' }, () => 0.2);
  eq('目标敌人在大本钟、迷你卡在街道：不误触发', st.pendingChoice, null);
}
{
  const st = mk(1);
  act1(st);
  onlyDecoyAt(st, BEN);
  const e = { id: 'rdFarE2', name: '大本钟敌人', location: BEN, health: 4, damage: 0, fight: 2, evade: 2 };
  st.enemies.push(e);
  st.playTarget = e.id;
  E.runOps(st, st.inv, [{ k: 'damage', n: 1 }], { id: 'test', name: '远处伤害' }, () => 0.2);
  const opt = pickExpose(st);
  ok('目标敌人在大本钟：揭露选项指向大本钟', !!opt && /大本钟/.test(opt.label));
  E.act(st, { type: 'choose', choice: opt.key }, st.inv.id, () => 0.2);
  eq('远端目标伤害被替换，敌人生命不变', [e.health, st.flags.rdMinis.length], [4, 0]);
}
{
  const st = mk(1);
  act1(st);
  onlyDecoyAt(st, BEN);
  st.locations[BEN].clues = 2;
  E.runOps(st, st.inv, [{ k: 'cluesNearby', n: 2 }], { id: 'test', name: '附近线索' }, () => 0.2);
  eq('附近线索可改为揭露连接地点的迷你卡', st.pendingChoice && st.pendingChoice.id, 'concealedEffectChoice');
  const opt = pickExpose(st);
  ok('附近线索选项指向大本钟', !!opt && /大本钟/.test(opt.label));
  E.act(st, { type: 'choose', choice: opt.key }, st.inv.id, () => 0.2);
  eq('附近线索被替换：不获得线索', [st.locations[BEN].clues, st.inv.clues, st.flags.rdMinis.length], [2, 0, 0]);
}
{
  const st = mk(1);
  act1(st);
  onlyDecoyAt(st, ABBEY);
  st.locations[ABBEY].revealed = true;
  st.locations[ABBEY].clues = 1;
  E.runOps(st, st.inv, [{ k: 'cluesAtRevealed', n: 1 }], { id: 'test', name: '已揭示地点线索' }, () => 0.2);
  eq('另一个已揭示地点线索可改为揭露', st.pendingChoice && st.pendingChoice.id, 'concealedEffectChoice');
  E.act(st, { type: 'choose', choice: pickExpose(st).key }, st.inv.id, () => 0.2);
  eq('已揭示地点线索被替换', [st.locations[ABBEY].clues, st.inv.clues, st.flags.rdMinis.length], [1, 0, 0]);
}
{
  const st = mk(1);
  act1(st);
  onlyDecoyAt(st, STREET);
  const e = { id: 'rdTokenE1', name: '标记伤害敌人', location: STREET, health: 4, damage: 0, fight: 2, evade: 2 };
  st.enemies.push(e);
  st.lastRevealedTokens = ['skull'];
  E.runOps(st, st.inv, [{ k: 'damageByTokens', symbols: ['skull'], bonus: 1 }], { id: 'test', name: '标记伤害' }, () => 0.2);
  eq('按标记自动伤害也可改为揭露', st.pendingChoice && st.pendingChoice.id, 'concealedEffectChoice');
  E.act(st, { type: 'choose', choice: pickExpose(st).key }, st.inv.id, () => 0.2);
  eq('标记伤害被替换', [e.damage, st.flags.rdMinis.length], [0, 0]);
}

console.log('\n== 伦敦塔入场费用 ==');
{
  const st = mk(1);
  act1(st);
  exposeFirstEnemy(st);
  st.inv.location = BRIDGE;
  st.inv.clues = 2;
  const r = E.act(st, { type: 'move', to: TOWER }, st.inv.id, () => 0.2);
  eq('从塔桥进入伦敦塔：共同花费2线索', [r.ok, st.inv.location, st.inv.clues], [true, TOWER, 0]);
}
{
  const st = mk(1);
  act1(st);
  exposeFirstEnemy(st);
  st.inv.location = BRIDGE;
  st.inv.clues = 1;
  const r = E.act(st, { type: 'move', to: TOWER }, st.inv.id, () => 0.2);
  eq('线索不足时不能从塔桥进入伦敦塔', [r.ok, st.inv.location, st.inv.clues], [false, BRIDGE, 1]);
}
{
  const st = mk(1);
  act1(st);
  exposeFirstEnemy(st);
  st.inv.location = GATE;
  st.inv.clues = 2;
  const r = E.act(st, { type: 'move', to: TOWER }, st.inv.id, () => 0.2);
  eq('从叛徒之门进入伦敦塔不付额外线索', [r.ok, st.inv.location, st.inv.clues], [true, TOWER, 2]);
}
{
  const st = mk(2);
  act1(st);
  exposeFirstEnemy(st);
  st.players.forEach((p) => { p.location = BRIDGE; p.clues = 2; });
  st.inv = st.players[0];
  const r = E.act(st, { type: 'move', to: TOWER }, st.players[0].id, () => 0.2);
  eq('2人：塔桥的每名调查员各出2线索', [r.ok, st.players[0].clues, st.players[1].clues], [true, 0, 0]);
}
{
  const st = mk(1);
  act1(st);
  exposeFirstEnemy(st);
  st.inv.location = BRIDGE;
  st.inv.clues = 2;
  const r = H.moveInvestigator(st, st.inv, TOWER, { via: 'card' });
  eq('卡牌效果进入伦敦塔同样付费', [r, st.inv.location, st.inv.clues], [true, TOWER, 0]);
}

console.log('\n== 地点行动逐项选择 ==');
{
  const st = mk(1);
  act1(st);
  st.locations[BEN].revealed = true;
  st.inv.location = BEN;
  const m = st.flags.rdMinis.find((x) => x.loc === BEN) || st.flags.rdMinis[0];
  if (m.loc !== BEN) { m.loc = BEN; }
  const ab = S.locationAbilitiesFor(st, st.locations[BEN], st.inv)[0];
  ab.use(st, st.inv);
  eq('大本钟先选择具体迷你卡', st.pendingChoice && st.pendingChoice.id, 'rdBigBenMini');
  ok('大本钟选项包含地点与序号', st.pendingChoice.options.length >= 1 && /迷你卡/.test(st.pendingChoice.options[0].label));
  const old = H.runTestThen;
  H.runTestThen = (s, stat, diff, rng, opts, cb) => cb(true, { successBy: 2 });
  E.act(st, { type: 'choose', choice: st.pendingChoice.options[0].key }, st.inv.id, () => 0.2);
  H.runTestThen = old;
  eq('大本钟窥视不揭露', st.flags.rdMinis.some((x) => x.uid === m.uid), true);
}
{
  const st = mk(1);
  act1(st);
  st.locations[ABBEY].revealed = true;
  st.inv.location = ABBEY;
  const m = st.flags.rdMinis[0];
  m.loc = ABBEY;
  const ab = S.locationAbilitiesFor(st, st.locations[ABBEY], st.inv)[0];
  ab.use(st, st.inv);
  eq('教堂先选择打听地点', st.pendingChoice && st.pendingChoice.id, 'rdAbbeyLoc');
  const before = st.flags.rdMinis.length;
  const old = H.runTestThen;
  H.runTestThen = (s, stat, diff, rng, opts, cb) => cb(true, { successBy: 0 });
  E.act(st, { type: 'choose', choice: 'l:' + ABBEY }, st.inv.id, () => 0.2);
  H.runTestThen = old;
  eq('成功0点查看0张，不揭露', st.flags.rdMinis.length, before);
}
{
  const st = mk(1);
  act1(st);
  st.locations[BRIDGE].inPlay = true;
  st.locations[BRIDGE].revealed = true;
  st.inv.location = BRIDGE;
  const ab = S.locationAbilitiesFor(st, st.locations[BRIDGE], st.inv)[0];
  ab.use(st, st.inv);
  eq('塔桥先选择意志或智力', st.pendingChoice && st.pendingChoice.id, 'rdStatChoice');
  const old = H.runTestThen;
  H.runTestThen = (s, stat, diff, rng, opts, cb) => cb(true, { successBy: 1 });
  E.act(st, { type: 'choose', choice: 's:will' }, st.inv.id, () => 0.2);
  H.runTestThen = old;
  eq('塔桥成功放入叛徒之门', st.locations[GATE].inPlay, true);
}

console.log('\n== 结局 ==');
{
  const st = toAct4(mk(1));
  const acts = S.locationAbilitiesFor(st, st.locations[PRISON], st.inv);
  const parley = acts.find((a) => /审问红手套/.test(a.label));
  ok('第四幕提供谈判行动', !!parley);
  const old = H.runTestThen;
  H.runTestThen = (s, stat, diff, rng, opts, cb) => cb(true, { successBy: 2 });
  parley.use(st, st.inv);
  eq('谈判先选择意志或智力', st.pendingChoice && st.pendingChoice.id, 'rdStatChoice');
  H.runTestThen = (s, stat, diff, rng, opts, cb) => cb(true, { successBy: 2 });
  E.act(st, { type: 'choose', choice: 's:int' }, st.inv.id, () => 0.2);
  H.runTestThen = old;
  eq('谈判1/1资源→进入R2选择', st.pendingResolution.choices, ['R2']);
  ok('R2：红手套已加入胜利区', st.victoryDisplay.some((x) => String(x.id) === '09518'));
  const r = E.act(st, { type: 'resolve', choice: 'R2' }, st.inv.id, () => 0.2);
  eq('R2结算成功', [r.ok, st.phase], [true, 'ended']);
  eq('R2获得渡鸦之眼', [st.flags.rdKeyEarned, st.keys[0].holder], [true, 'detective']);
}
{
  const st = toAct4(mk(1));
  const rg = st.enemies.find((e) => String(e.cardId) === '09518');
  H.damageEnemy(st, rg, 10);
  eq('击败红手套→R1选择', st.pendingResolution.choices, ['R1']);
  ok('R1：红手套已加入胜利区', st.victoryDisplay.some((x) => String(x.id) === '09518'));
  const r = E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, () => 0.2);
  eq('R1结算成功', [r.ok, st.phase], [true, 'ended']);
  eq('R1获得渡鸦之眼', st.flags.rdKeyEarned, true);
}
{
  const st = mk(1);
  act1(st);
  exposeFirstEnemy(st);
  st.agenda.stage = 4; st.agenda.max = 7; st.agenda.doom = 7;
  H.advanceAgenda(st);
  eq('第三幕时密谋4走完→R4', [st.phase, st.resolution.key], ['ended', 'R4']);
}
{
  const st = toAct4(mk(1));
  st.agenda.stage = 4; st.agenda.max = 7; st.agenda.doom = 7;
  H.advanceAgenda(st);
  eq('第四幕时密谋4走完→R3', [st.phase, st.resolution.key], ['ended', 'R3']);
}
{
  const st = toAct4(mk(2));
  const rg = st.enemies.find((e) => String(e.cardId) === '09518');
  H.damageEnemy(st, rg, 20);
  eq('两人 R1 由玩家选择持有者', st.pendingResolution && st.pendingResolution.choices, ['R1']);
  E.act(st, { type: 'resolve', choice: 'R1', bearer: 'scholar' }, st.inv.id, () => 0.2);
  eq('渡鸦之眼交给被选中的调查员', st.keys[0].holder, 'scholar');
  eq('R1 记1时间', st.flags.rdTime >= 1, true);
}
{
  const st = toAct4(mk(2, { rdPreambleRoute: 'backup', rdPreambleTime: 2 }));
  const rg = st.enemies.find((e) => String(e.cardId) === '09518');
  H.damageEnemy(st, rg, 20);
  E.act(st, { type: 'resolve', choice: 'R1', bearer: 'scholar' }, st.inv.id, () => 0.2);
  eq('带后援序章2时间 + R1 1时间', st.flags.rdTime, 3);
}

console.log('\n== 末日预兆逐张归还空洞 ==');
{
  const st = mk(1);
  const e = H.spawnEnemy(st, 'rdOutsiderApoc');
  eq('末日预兆入场→逐张选空洞', st.pendingChoice && st.pendingChoice.id, 'rdHollowChoice');
  E.act(st, { type: 'choose', choice: st.pendingChoice.options[0].key }, st.inv.id, () => 0.2);
  eq('空洞已置于场外', st.flags.rdHollows.length, 1);
  H.damageEnemy(st, e, 10);
  eq('击败末日预兆→选择归还空洞', st.pendingChoice && st.pendingChoice.id, 'rdRestoreHollow');
  const hid = st.flags.rdHollows[0].cardId;
  E.act(st, { type: 'choose', choice: 'r0' }, st.inv.id, () => 0.2);
  eq('选中的空洞回到拥有者手牌', st.inv.hand.includes(hid), true);
  eq('空洞列表移除已归还项', st.flags.rdHollows.length, 0);
}

console.log('\n== 地点能力 ==');
{
  const st = mk(1);
  st.inv.location = TOWER;
  st.locations[TOWER].revealed = true;
  H.spawnEnemy(st, 'rdCrimsonAgentA', TOWER);
  st.inv.resources = 5;
  S.hooks.playerTurnEnd(st, { inv: st.inv });
  eq('伦敦塔回合结束失去2资源', st.inv.resources, 3);
}
{
  const st = mk(1);
  st.inv.location = TOWER;
  st.locations[TOWER].revealed = true;
  H.spawnEnemy(st, 'rdCrimsonAgentA', TOWER);
  st.inv.resources = 1;
  const dmg = st.inv.damage, hor = st.inv.horror;
  S.hooks.playerTurnEnd(st, { inv: st.inv });
  eq('资源不足时阴影敌人攻击', st.inv.resources, 1);
  ok('阴影攻击造成伤害/恐惧', st.inv.damage > dmg || st.inv.horror > hor);
}
{
  const st = mk(1);
  st.inv.location = TOWER;
  st.locations[TOWER].revealed = true;
  st.inv.resources = 1;
  S.hooks.playerTurnEnd(st, { inv: st.inv });
  eq('阴影为空且资源不足时仍失去2资源', st.inv.resources, 0);
}
{
  const st = mk(1);
  st.inv.location = BEN;
  st.locations[BEN].inPlay = true;
  st.locations[BEN].revealed = true;
  st.flags.rdMinis.push({ uid: 'rdTestBig', kind: 'decoy', enemyKey: null, loc: BEN });
  const act = S.locationAbilitiesFor(st, st.locations[BEN], st.inv).find((a) => /窥视/.test(a.label));
  ok('大本钟提供快速窥视', !!act);
  const old = H.runTestThen;
  H.runTestThen = (s, stat, diff, rng, opts, cb) => cb(true, { successBy: 1 });
  act.use(st, st.inv);
  H.runTestThen = old;
  eq('大本钟本轮已使用', st.inv.rdBigBenRound, st.round);
}
{
  const st = mk(2);
  st.locations[BEN].inPlay = true;
  st.locations[BEN].revealed = true;
  st.flags.rdMinis = [{ uid: 'rdBigBen2', kind: 'decoy', enemyKey: null, loc: BEN }];
  st.players.forEach((p) => { p.location = BEN; });
  const act = S.locationAbilitiesFor(st, st.locations[BEN], st.players[0]).find((a) => /窥视/.test(a.label));
  st.players[0].rdBigBenRound = st.round;
  eq('大本钟的每轮限制按调查员分别计算', act.can(st, st.players[1]), null);
}
{
  const st = mk(1);
  st.inv.location = PRISON;
  st.locations[PRISON].inPlay = true;
  st.locations[PRISON].revealed = true;
  st.inv.clues = 2;
  const act = S.locationAbilitiesFor(st, st.locations[PRISON], st.inv).find((a) => /下一次检定\+2/.test(a.label));
  act.use(st, st.inv);
  act.use(st, st.inv);
  eq('牢房快速花2线索', st.inv.clues, 0);
  eq('牢房加成可叠加', st.inv.rdPrisonBonus, 4);
  H.runTestThen(st, 'int', 1, () => 0.2, { inv: st.inv }, () => {});
  eq('下一次检定后加成消耗', st.inv.rdPrisonBonus, 0);
}

console.log('\n== 遭遇效果 ==');
{
  const st = toAct4(mk(1));
  st.flags.rdShadows = [];
  st.flags.rdMinis = [];
  H.runEncounterEffect('rdConspiracy', st, {}, () => 0.2, st.inv);
  eq('红色阴谋无阴影时抽出特工', st.flags.rdShadows.length, 1);
}
{
  const st = mk(1);
  st.flags.rdShadows.push({ shadowKey: 'x', name: '测试阴影', doom: 0, concealed: 1 });
  H.runEncounterEffect('rdConspiracy', st, {}, () => 0.2, st.inv);
  eq('红色阴谋给阴影敌人+1毁灭', st.flags.rdShadows[0].doom, 1);
}
{
  const st = mk(1);
  st.inv.clues = 1;
  H.runEncounterEffect('rdPinch', st, {}, () => 0.2, st.inv);
  eq('现实的夹痛给可点选选项', st.pendingChoice.id, 'rdPinch');
  st.pendingChoice = null;
  st.inv.clues = 0; st.inv.hand = ['01001', '01002', '01003', '01004'];
  H.runEncounterEffect('rdPinch', st, {}, () => 0.2, st.inv);
  eq('无线索时改为弃一半手牌（向上取整）', st.pendingChoice.data.n, 2);
}
{
  const st = mk(1);
  st.inv.location = STREET;
  H.runEncounterEffect('rdObscuringFog', st, {}, () => 0.2, st.inv);
  eq('浓雾使隐蔽值+2', st.locations[STREET].shroud, 3);
}
{
  const st = mk(1);
  st.inv.location = STREET;
  H.runEncounterEffect('rdLockedDoor', st, {}, () => 0.2, st.inv);
  eq('锁住的门禁止调查', st.locations[STREET].noInvestigate, true);
}

console.log('\n== 剧本参考卡 / 混沌标记 ==');
{
  const st = mk(1);
  eq('skull：无线索-1', S.tokenRules.skull(st), -1);
  st.inv.clues = 2;
  eq('skull：2+线索-3', S.tokenRules.skull(st), -3);
  st.flags.rdMinis.push({ uid: 'rdTokenMini', kind: 'decoy', enemyKey: null, loc: STREET });
  st.inv.location = STREET;
  eq('tablet：有隐匿卡再翻1个标记', S.revealAnotherToken(st, 'tablet', st.inv), true);
  st.flags.rdMinis = [];
  eq('tablet：无隐匿卡不额外翻', S.revealAnotherToken(st, 'tablet', st.inv), false);
}
{
  const st = mk(2);
  st.players[0].clues = 0;
  st.players[1].clues = 2;
  st.chaos = ['skull'];
  H.runTest(st, 'will', 0, () => 0.2, { inv: st.players[1] });
  eq('skull 按当前检定者的线索数结算', st.lastTest && st.lastTest.mod, -3);
}
{
  const st = mk(1);
  act1(st);
  st.inv.clues = 1;
  S._rdOpenElderThing(st, st.inv);
  eq('elder_thing失败给出花线索/放毁灭', st.pendingChoice.options.map((x) => x.key), ['clue', 'doom']);
  const r = E.act(st, { type: 'choose', choice: 'clue' }, st.inv.id, () => 0.2);
  eq('选择花线索', [r.ok, st.inv.clues], [true, 0]);
  st.flags.rdShadows[0].doom = 0;
  S._rdOpenElderThing(st, st.inv);
  eq('无线索时只剩放毁灭', st.pendingChoice.options.map((x) => x.key), ['doom']);
  E.act(st, { type: 'choose', choice: 'doom' }, st.inv.id, () => 0.2);
  eq('选择在阴影敌人上放毁灭', st.flags.rdShadows[0].doom, 1);
}

console.log('\n== 遭遇检索与空洞选择 ==');
{
  const st = toAct4(mk(1));
  const before = st.encounter.deck.length;
  H.runEncounterEffect('rdConspiracy', st, {}, () => 0.2, st.inv);
  eq('红色阴谋从34张牌库抽走1张特工', st.encounter.deck.length, before - 1);
  eq('牌库中不再有同名特工', st.encounter.deck.some((c) => c.key === st.flags.rdUsedAgents[0]), false);
}
{
  const st = mk(1);
  act1(st);
  st.inv.hand = ['01001'];
  st.inv.assets = [{ cardId: '01002' }];
  const apoc = { cardId: '09732', key: 'rdOutsiderApoc', name: '末日预兆', health: 5, maxHealth: 5 };
  st.enemies.push(apoc);
  st.flags.rdHollowQueue = [st.inv];
  S.hooks.enemySpawned(st, { enemy: apoc });
  eq('末日预兆入场给出每名调查员逐卡选择', st.pendingChoice.id, 'rdHollowChoice');
  ok('同时列出手牌与资产', st.pendingChoice.options.length >= 2);
  E.act(st, { type: 'choose', choice: 'a0' }, st.inv.id, () => 0.2);
  eq('可选择资产成为空洞', [st.flags.rdHollows.length, st.inv.assets.length], [1, 0]);
}

console.log('\n== 卡面数值对表（ArkhamDB 原文 2026-12-04） ==');
{
  eq('幕卡号链 09506-09509', S.act.map((a) => a.cardId), ['09506', '09507', '09508', '09509']);
  eq('幕线索 2/0/3/0', S.act.map((a) => a.clues), [2, 0, 3, 0]);
  eq('每名调查员线索标记', S.act.map((a) => !!a.cluesPerInvestigator), [true, false, true, false]);
  eq('密谋卡号链 09502-09505', S.agenda.map((a) => a.cardId), ['09502', '09503', '09504', '09505']);
  eq('密谋毁灭 2/4/9/7', S.agenda.map((a) => a.doom), [2, 4, 9, 7]);
  eq('只有第四密谋是 terminal', S.agenda.map((a) => !!a.terminal), [false, false, false, true]);
  eq('第二幕目标＝交战红手套', [S.act[1].autoAdvance.custom(mk(1)), (() => { const s = mk(1); s.flags.rdEngagedRG = true; return S.act[1].autoAdvance.custom(s); })()], [false, true]);
  eq('第三幕只在伦敦塔共同花费', [S.act[2].groupClues, S.act[2].groupAt], [true, TOWER]);
  eq('第四幕结算映射', S.act[3].resolutionByFlag, { rdR1: 'R1', rdR2: 'R2' });
  eq('第四幕无线索目标', S.act[3].clues, 0);
  eq('第四密谋终局按幕选 R3/R4', /场景4/.test(S.agenda[3].backText) && /R3/.test(S.agenda[3].backText) && /R4/.test(S.agenda[3].backText), true);
  eq('第三密谋背面＝查找特工或1伤1恐', /同志会特工/.test(S.agenda[2].backText) && /1点伤害/.test(S.agenda[2].backText), true);
}

console.log('\n== 地点卡面对表（ArkhamDB 原文 2026-12-05） ==');
{
  const st = mk(2);
  const table = [
    ['09510', 2, 1, 0], ['09511', 1, 4, 1], ['09512', 1, 1, 0], ['09513', 1, 2, 1],
    ['09514', 1, 2, 0], ['09515', 1, 4, 0], ['09516', 1, 3, 0], ['09517', 2, 4, 1]
  ];
  table.forEach(([code, clues, shroud, victory]) => {
    const l = Object.values(st.locations).find((x) => x.code === code);
    eq(code + ' 线索[每人]/隐蔽/胜利', [l.clues, l.shroud, l.victory], [clues * 2, shroud, victory]);
    eq(code + ' 特性只有伦敦', l.traits, '伦敦');
  });
  const street = st.locations[STREET];
  eq('街道隐蔽＝1+当前幕数（幕1）', S.shroudModifier(st, st.inv, street, street.shroud), 2);
  st.act.stage = 3;
  eq('街道隐蔽＝1+当前幕数（幕3）', S.shroudModifier(st, st.inv, street, street.shroud), 4);
  st.act.stage = 1;
  street.clues = 0;
  S.hooks.investigationEnded(st);
  eq('街道无线索时强制补到每名调查员1条', street.clues, 2);
  const prison = st.locations[PRISON];
  eq('塔楼牢房为胜利1', prison.victory, 1);
  eq('伦敦塔入场额外费用', [st.locations[TOWER].enterCostClues, st.locations[TOWER].enterCostFrom], [2, [BRIDGE]]);
  const gate = st.locations[GATE];
  gate.revealed = true;
  gate.inPlay = true;
  const labels = (S.locationAbilitiesFor(st, gate, st.inv) || []).map((a) => a.label).join('|');
  ok('叛徒之门为战斗或敏捷(5)', /战斗或敏捷\(5\)/.test(labels), labels);
}

console.log('\n== 页面接入 ==');
ok('09501 已标记 manual', S.fidelity === 'manual');
ok('09501 四幕齐全', S.act.length === 4 && S.act[3].cardId === '09509');
ok('09501 四密谋齐全', S.agenda.length === 4 && S.agenda[3].cardId === '09505');
ok('09501 遭遇组18个条目', S.encounters.length === 18);
ok('脚本文件可被 require', typeof require(path.join(root, 'js', 'games', 'arkham-official-tsk-09501.js')) !== 'undefined');
const html = fs.readFileSync(path.join(root, 'design', 'arkham.html'), 'utf8');
ok('页面已加载 09501 脚本', /arkham-official-tsk-09501\.js\?v=/.test(html));

console.log('\n结果: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
