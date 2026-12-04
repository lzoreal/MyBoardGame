/* 09520《死亡酷暑 / Dead Heat》专项测试：
   马拉喀什五地点/废弃替换、平民、时间分支、苋两面、拉辛、末绽之花、
   饥荒/围困、奴仆涌动、R1–R5。 */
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
  'arkham-official-all.js', 'arkham-official-card-effects.js',
  'arkham-official-tsk-09520.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const S = E.SCENARIOS.oa_09520;
const STATION = 'oa_09520_09526', SQUARE = 'oa_09520_09527', TOMBS = 'oa_09520_09528';
const TANNERY = 'oa_09520_09529', GARDEN = 'oa_09520_09530';
const ASTATION = 'oa_09520_09531', ASQUARE = 'oa_09520_09532', ATOMBS = 'oa_09520_09533';
const ATANNERY = 'oa_09520_09534', AGARDEN = 'oa_09520_09535';
const AMARANTH = 'oa_e_09520_09537', AMARANTH_B = 'oa_e_09520_09537b';
const RAZIN = 'oa_e_09520_09538', THRALL = 'oa_e_09520_09539';
const RAIDER = 'oa_e_09520_09540', KHALID = 'oa_e_09520_09541';
const mk = (n, flags) => E.createInitial([], () => 0.2, {
  scenario: 'oa_09520',
  investigators: n === 2 ? ['detective', 'scholar'] : ['detective'],
  flags: flags || {}
});
function advAct(st) {
  st.inv.location = GARDEN;
  st.inv.clues = st.act.clues;
  if (st.act.stage === 1) st.flags.dhAct1Ready = true;
  const r = E.act(st, { type: 'advanceAct' }, st.inv.id, () => 0.2);
  if (!r.ok) throw new Error(r.msg);
  return st;
}
function choose(st, key) {
  const r = E.act(st, { type: 'choose', choice: key }, st.inv.id, () => 0.2);
  return r;
}
function resolve(st, choice) {
  st.pendingResolution = {
    id: 'test-' + choice, inv: st.inv.id, title: '', text: '', data: {}, options: [choice]
  };
  return E.act(st, { type: 'resolve', choice: choice, bearer: st.inv.id }, st.inv.id, () => 0.2);
}
function killByCornered(st, locId) {
  st.inv.location = locId;
  st.pendingChoice = {
    id: 'dhCornered', inv: st.inv.id, invName: st.inv.name,
    title: '围困！', text: '', data: { damage: 1 },
    options: [{ key: 'civilian', label: '' }, { key: 'damage', label: '' }]
  };
  return choose(st, 'civilian');
}

console.log('\n== 设置 ==');
{
  const st = mk(1);
  eq('起始地点', st.inv.location, STATION);
  eq('五个在场地点', Object.values(st.locations).filter((l) => l.inPlay !== false).map((l) => l.id).sort(), [GARDEN, SQUARE, STATION, TANNERY, TOMBS].sort());
  eq('五个废弃版不在场', Object.values(st.locations).filter((l) => l.inPlay !== false && l.dhAbandoned).length, 0);
  eq('每地点2平民/单人', [st.locations[STATION].civilians, st.locations[GARDEN].civilians, st.flags.dhCivTotal], [2, 2, 10]);
  eq('第一幕2线索/人', [st.act.stage, st.act.clues], [1, 2]);
  eq('议程1毁灭阈值8', [st.agenda.stage, st.agenda.max], [1, 8]);
  eq('遭遇牌库8张', st.encounter.deck.length, 8);
  eq('遭遇牌库无首领', st.encounter.deck.some((c) => [AMARANTH, RAZIN, KHALID].indexOf(c.key) >= 0), false);
  eq('放在一边含苋/拉辛/劫掠者/哈立德', st.flags.dhSetAside, [AMARANTH, RAZIN, RAIDER, RAIDER, KHALID]);
  eq('末绽之花在旁', [st.keys.length, st.keys[0].key, st.keys[0].attached], [1, '09544a', false]);
  eq('火车站快速移动链接', st.locations[STATION].links, [SQUARE]);
  eq('花园是仪式地', /仪式地/.test(st.locations[GARDEN].traits), true);
  eq('萨阿德王陵隐蔽=平民', st.locations[TOMBS].concealed, 2);
}
{
  const st = mk(2);
  eq('2人每地点3平民', [st.locations[STATION].civilians, st.flags.dhCivTotal], [3, 15]);
  eq('2人第一幕4线索', st.act.clues, 4);
}
console.log('\n== 时间分支 ==');
{
  const st = mk(1, { campaignTime: 15 });
  eq('15时间：从第二幕开始', [st.act.stage, st.act.label], [2, '第二幕 · 生与死的仪式']);
  eq('15时间：议程等于玩家人数', st.agenda.doom, 1);
  eq('15时间：苋在花园带钥匙', [st.enemies.length, st.enemies[0].key, st.enemies[0].location, st.keys[0].enemyId === st.enemies[0].id], [1, AMARANTH, GARDEN, true]);
  eq('15时间：Save the Civilians 入场', st.storyAssets.map((x) => x.key), ['09536']);
  eq('15时间：哈立德洗入', st.encounter.deck.some((c) => c.key === KHALID), true);
}
{
  const st = mk(1, { campaignTime: 25 });
  eq('25时间：直接R5待选', st.pendingResolution && st.pendingResolution.options, ['R5']);
  eq('25时间：不设置序幕敌人', st.enemies.length, 0);
}
console.log('\n== 第一幕与背面 ==');
{
  const st = mk(1);
  st.inv.location = STATION;
  st.inv.clues = 99;
  const bad = E.act(st, { type: 'advanceAct' }, st.inv.id, () => 0.2);
  ok('不在仪式地不能推进', !bad.ok, bad.msg);
  st.inv.location = GARDEN;
  const early = E.act(st, { type: 'advanceAct' }, st.inv.id, () => 0.2);
  ok('第一幕未到回合结束不能推进', !early.ok && /回合结束/.test(early.msg || ''), early.msg);
  advAct(st);
  eq('第一幕→第二幕', [st.act.stage, st.act.label], [2, '第二幕 · 生与死的仪式']);
  eq('苋在花园生成', [st.enemies.length, st.enemies[0].key, st.enemies[0].location], [1, AMARANTH, GARDEN]);
  eq('苋每人3生命', [st.enemies[0].health, st.enemies[0].maxHealth], [3, 3]);
  eq('末绽之花附着在苋', [st.keys[0].enemyId, st.keys[0].attached], [st.enemies[0].id, true]);
  eq('Save the Civilians 入场', st.storyAssets.map((x) => x.key), ['09536']);
  eq('哈立德洗入遭遇', st.encounter.deck.filter((c) => c.key === KHALID).length, 1);
}
{
  const st = mk(2);
  advAct(st);
  eq('2人苋6生命', [st.enemies[0].health, st.enemies[0].maxHealth], [6, 6]);
}
console.log('\n== 平民与地点替换 ==');
{
  const st = mk(1);
  advAct(st);
  const p = st.inv;
  p.location = GARDEN;
  p.clues = 1;
  p.damage = 2;
  const sa = st.storyAssets.find((x) => x.key === '09536');
  const ab = S.storyAbilityFor(st, sa, p);
  ok('拯救平民可用', !!ab && !ab.can(st, p), ab && ab.can(st, p));
  const r = E.act(st, { type: 'storyAbility', key: '09536' }, p.id, () => 0.2);
  ok('拯救平民成功', r.ok, r.msg);
  eq('平民减少/救下增加', [st.locations[GARDEN].civilians, st.flags.dhCivSaved], [1, 1]);
  eq('花园反应治愈1伤害', p.damage, 1);
}
{
  const st = mk(1);
  st.locations[STATION].civilians = 1;
  st.locations[STATION].clues = 3;
  st.inv.location = STATION;
  killByCornered(st, STATION);
  eq('最后平民被杀→废弃站', [st.locations[STATION].inPlay, st.locations[ASTATION].inPlay], [false, true]);
  eq('调查员被视为在新地点', st.inv.location, ASTATION);
  eq('线索转移到新地点', st.locations[ASTATION].clues, 3);
  eq('平民归零', st.locations[ASTATION].civilians, 0);
  st.inv.location = ASTATION;
  st.inv.resources = 2;
  S.hooks.leaveLocation(st, { inv: st.inv, from: st.locations[ASTATION] });
  eq('废弃火车站离开花1资源', st.inv.resources, 1);
  st.inv.resources = 0;
  st.inv.moveLock = null;
  S.hooks.leaveLocation(st, { inv: st.inv, from: st.locations[ASTATION] });
  eq('没资源时锁住离开', [st.inv.resources, st.inv.moveLock && st.inv.moveLock.loc], [0, ASTATION]);
}
{
  const st = mk(1);
  st.locations[ASTATION].inPlay = true;
  st.locations[ASQUARE].inPlay = true;
  st.inv.location = ASTATION;
  st.inv.resources = 2;
  const moved = H.moveInvestigator(st, st.inv, ASQUARE, { via: 'effect' });
  ok('效果移动可执行', moved);
  eq('效果移动也扣1资源', st.inv.resources, 1);
  eq('效果移动到达目标', st.inv.location, ASQUARE);
  const st2 = mk(1);
  st2.locations[ASTATION].inPlay = true;
  st2.locations[ASQUARE].inPlay = true;
  st2.inv.location = ASTATION;
  st2.inv.resources = 0;
  const blocked = H.moveInvestigator(st2, st2.inv, ASQUARE, { via: 'effect' });
  ok('效果移动没资源被阻止', !blocked);
  eq('效果移动没资源不改变地点', st2.inv.location, ASTATION);
}
{
  const st = mk(1);
  const e = H.spawnEnemy(st, THRALL, SQUARE);
  H.enterEnemyLocation(st, e, TOMBS);
  eq('敌人进入王陵先横置', [e.location, e.exhausted], [TOMBS, true]);
  e.damage = 1;
  e.health = 1;
  H.enterEnemyLocation(st, e, ATOMBS);
  eq('敌人进入废弃王陵治愈', [e.location, e.health, e.maxHealth], [ATOMBS, 2, 2]);
}
console.log('\n== 第二幕/第三幕 ==');
{
  const st = mk(1);
  advAct(st);
  st.flags.dhCivKilled = 4;
  E.helpers.checkAct(st);
  eq('4平民被杀强制推进到第三幕', [st.act.stage, st.act.label], [3, '第三幕 · 虚无的女王']);
  eq('拉辛在花园生成', st.enemies.some((e) => e.key === RAZIN && e.location === GARDEN), true);
  eq('2张古代劫掠者洗入', st.encounter.deck.filter((c) => c.key === RAIDER).length, 2);
}
{
  const st = mk(1);
  advAct(st);
  const amar = st.enemies.find((e) => e.key === AMARANTH);
  amar.health = 1;
  st.inv.location = amar.location;
  E.helpers.damageEnemy(st, amar, 10);
  eq('苋将要被击败→第三幕', st.act.stage, 3);
  eq('苋翻到腐化显露面', [amar.key, amar.cardId, amar.fight, amar.evade, amar.damage, amar.horror], [AMARANTH_B, '09537b', 4, 4, 2, 1]);
  eq('苋保留钥匙并移动到无调查员地点', [st.keys[0].enemyId, amar.location === st.inv.location], [amar.id, false]);
  eq('苋回复6/人生命', amar.health, 6);
  eq('拉辛同时生成', st.enemies.some((e) => e.key === RAZIN), true);
}
{
  const st = mk(1);
  st.act.stage = 3;
  st.enemies = [];
  st.flags.dhKnowsAmaranthName = true;
  E.helpers.checkAct(st);
  eq('知道真名→R3', st.pendingResolution && st.pendingResolution.choices, ['R3']);
}
{
  const st = mk(1);
  st.act.stage = 3;
  st.enemies = [];
  E.helpers.checkAct(st);
  eq('不知道真名→R4', st.pendingResolution && st.pendingResolution.choices, ['R4']);
}
console.log('\n== 敌人与钥匙 ==');
{
  const st = mk(1);
  advAct(st);
  const amar = st.enemies[0];
  const p = st.inv;
  p.location = GARDEN;
  p.damage = 2;
  S.hooks.enemyAttacked(st, { enemy: amar, target: p, damage: 1, horror: 2 });
  eq('苋攻击变换钥匙', st.keys[0].stable, false);
  eq('稳定面治愈1伤害', p.damage, 1);
  eq('钥匙翻到不稳定面', st.keys[0].key, '09544b');
}
{
  const st = mk(1);
  advAct(st);
  const amar = st.enemies.find((e) => e.key === AMARANTH);
  const p = st.inv;
  p.location = GARDEN;
  p.damage = 0;
  p.horror = 0;
  p.assets = ['ally', 'medkit'];
  p.assetInstances = [{ id: 'ally', exhausted: false, uses: 0, usesMax: 0 }, { id: 'medkit', exhausted: false, uses: 2, usesMax: 2 }];
  p.soakAssets = [
    { id: 'ally', name: '老友', health: 2, healthMax: 2, sanity: 0, sanityMax: 0 },
    { id: 'medkit', name: '医疗包', health: 0, healthMax: 0, sanity: 1, sanityMax: 1 }
  ];
  p.discard = [];
  st.pendingAttack = { stage: 'before', enemyId: amar.id, targetId: p.id, dmg: 2, hor: 1 };
  ok('苋攻击打开支援分配窗口', H.openAttackWindow(st, 'enemyAttackBefore'));
  eq('窗口提供逐个分配入口', st.pendingChoice.options.some((o) => o.key === 'atk:allocate'), true);
  let r = E.act(st, { type: 'choose', choice: 'atk:allocate' }, p.id, () => 0.2);
  ok('进入伤害分配', r.ok && st.pendingChoice && st.pendingChoice.kind === 'supportAllocation', r.msg);
  eq('伤害可选老友', st.pendingChoice.options.some((o) => o.key === 'sup:damage:0:2'), true);
  r = E.act(st, { type: 'choose', choice: 'sup:damage:0:2' }, p.id, () => 0.2);
  ok('伤害分配完成', r.ok, r.msg);
  eq('恐惧可选医疗包', st.pendingChoice.options.some((o) => o.key === 'sup:horror:1:1'), true);
  r = E.act(st, { type: 'choose', choice: 'sup:horror:1:1' }, p.id, () => 0.2);
  ok('恐惧分配完成并结算', r.ok, r.msg);
  eq('两个支援替调查员承受，调查员无伤害', [p.damage, p.horror], [0, 0]);
  eq('两个支援都被击败离场', [p.assets.length, p.soakAssets.length], [0, 0]);
  eq('两个支援进入弃牌堆', p.discard.indexOf('ally') >= 0 && p.discard.indexOf('medkit') >= 0, true);
  eq('分配时仍然变换钥匙', st.keys[0].stable, false);
}
{
  const st = mk(1);
  advAct(st);
  const razin = H.spawnEnemy(st, RAZIN, GARDEN);
  razin.exhausted = true;
  const key = st.keys[0];
  key.enemyId = st.enemies.find((e) => e.key === AMARANTH).id;
  S.hooks.enemyAttacked(st, { enemy: st.enemies.find((e) => e.key === AMARANTH), target: st.inv });
  eq('钥匙变换→拉辛重整', razin.exhausted, false);
}
{
  const st = mk(1);
  advAct(st);
  const e = H.spawnEnemy(st, THRALL, TOMBS);
  eq('王陵非精英生成先横置', e.exhausted, true);
  const a = H.spawnEnemy(st, THRALL, ATANNERY);
  a.damage = 1;
  a.health = 1;
  S.hooks.enemySpawned(st, { enemy: a });
  eq('废弃鞣革厂苏生+1战/+1闪', [S.enemyFightBonus(st, a), S.enemyEvadeBonus(st, a)], [1, 1]);
}
{
  const st = mk(1);
  const e = H.spawnEnemy(st, THRALL, STATION);
  st.inv.location = STATION;
  e.engagedWith = [st.inv.id];
  const r = E.act(st, { type: 'enemyAbility', enemy: e.id }, st.inv.id, () => 0.99);
  ok('奴仆快速躲避可执行', r.ok, r.msg);
  eq('快速躲避每回合一次', st.inv.flags.dhThrallEvadeRound, st.round);
  const r2 = E.act(st, { type: 'enemyAbility', enemy: e.id }, st.inv.id, () => 0.99);
  ok('同回合第二次被阻止', !r2.ok, r2.msg);
}
console.log('\n== 遭遇/混沌/费用 ==');
{
  const st = mk(1);
  H.runEncounterEffect('dhFamine', st, { key: 'oa_t_09520_09542', name: '饥荒' }, () => 0.2, st.inv);
  eq('饥荒标记本轮', st.flags.dhFamineRound, st.round);
  eq('饥荒+1费用', S.cardCostModifier(st, st.inv, {}, st.inv.location), 1);
  st.round += 1;
  eq('下轮饥荒失效', S.cardCostModifier(st, st.inv, {}, st.inv.location), 0);
  st.inv.location = ASQUARE;
  eq('废弃广场支援+2', S.cardCostModifier(st, st.inv, {}, ASQUARE), 2);
}
{
  const st = mk(1);
  eq('奴仆首张涌动', S.encounterSurge(st, st.inv, { key: THRALL }), true);
  eq('同轮第二张不涌动', S.encounterSurge(st, st.inv, { key: THRALL }), false);
  st.round += 1;
  eq('下一轮再次涌动', S.encounterSurge(st, st.inv, { key: THRALL }), true);
}
{
  const st = mk(2);
  st.flags.dhCivKilled = 4;
  eq('2人标准骷髅 -2/人', S.tokenRules.skull(st), -2);
  st.difficulty = 'hard';
  eq('2人困难骷髅 -4/人', S.tokenRules.skull(st), -4);
  eq('标准古神 -3 / 困难 -4', [S.tokenRules.elder_thing(mk(1)), S.tokenRules.elder_thing(st)], [-3, -4]);
}
console.log('\n== 议程背面 ==');
{
  const st = mk(1);
  st.players[0].location = AGARDEN;
  st.players[0].damage = 0;
  st.players[0].horror = 0;
  st.pendingChoice = null;
  S.hooks.roundEnd(st);
  eq('废弃花园轮末逐人选择', [st.pendingChoice.id, st.pendingChoice.inv], ['dhGardenEnd', 'detective']);
  const r = E.act(st, { type: 'choose', choice: 'horror' }, st.inv.id, () => 0.2);
  ok('废弃花园可选恐惧', r.ok, r.msg);
  eq('选择恐惧', st.players[0].horror, 1);
}
{
  const st = mk(2);
  H.advanceAgenda(st);
  eq('议程1→2 后每人分别选择', [st.agenda.stage, st.pendingChoice && st.pendingChoice.id], [2, 'dhAgenda1Choice']);
  const r1 = E.act(st, { type: 'choose', choice: 'heal' }, st.inv.id, () => 0.2);
  ok('第一人选择治愈', r1.ok, r1.msg);
  eq('第二人继续选择', [st.pendingChoice && st.pendingChoice.id, st.pendingChoice && st.pendingChoice.inv], ['dhAgenda1Choice', 'scholar']);
  const r2 = E.act(st, { type: 'choose', choice: 'civilian' }, 'scholar', () => 0.2);
  ok('第二人选择杀平民', r2.ok, r2.msg);
  eq('选择队列清空', st.flags.dhAgendaChoices, []);
}
console.log('\n== 结局 ==');
{
  const st = mk(1);
  const r = resolve(st, 'R1');
  ok('R1 可结算', r.ok, r.msg);
  eq('R1 时间+1', st.flags.dhTimeDelta, 1);
  eq('R1 苋持有钥匙', [st.keys[0].holder, st.flags.dhReunion], ['苋', true]);
}
{
  const st = mk(1);
  const r = resolve(st, 'R3');
  ok('R3 可结算', r.ok, r.msg);
  eq('R3 时间+2', st.flags.dhTimeDelta, 2);
  eq('R3 调查员持有钥匙', st.keys[0].holder, st.inv.id);
  eq('R3 知道真名/离开同志会', [st.flags.dhKnowsAmaranthName, st.flags.dhAmaranthLeft], [true, true]);
}
{
  const st = mk(1);
  const r = resolve(st, 'R5');
  ok('R5 可结算', r.ok, r.msg);
  eq('R5 每名调查员1精神创伤', st.inv.trauma.mental, 1);
  eq('R5 额外经验3', st.xpAwardOverride, 3);
  eq('R5 时间+1', st.flags.dhTimeDelta, 1);
}
console.log('\n== 无结局余波 ==');
{
  const st = mk(1);
  st.flags.dhCivSaved = 4;
  st.flags.dhCivKilled = 1;
  st.enemies = [];
  H.endGame(st, 'resign', '你们撤出马拉喀什。');
  ok('撤退可结束', st.phase === 'ended', st.phase);
  eq('余波：救下>被杀两倍 每人+4经验', st.xpAward, 4);
  eq('无结局→R2', st.flags.dhResolution, 'R2');
  eq('场上平民被清零', st.locations[SQUARE].civilians, 0);
}
console.log('\n== 苏生/食尸鬼随机生成与猎手（09521/09522） ==');
{
  const st = mk(2);
  const inPlay = Object.values(st.locations).filter((l) => l.inPlay).map((l) => l.id);
  eq('非遭遇抽出的生成不套用随机地点', S.enemySpawnLocation(st, { name: '奴仆', traits: '人形. 苏生' }, SQUARE), null);
  st.flags._dhEncSpawn = '奴仆';
  ok('遭遇抽出的苏生敌人改为随机生成地点', inPlay.includes(S.enemySpawnLocation(st, { name: '奴仆', traits: '人形. 苏生' }, SQUARE)), true);
  eq('名字不匹配则不随机', S.enemySpawnLocation(st, { name: '别的敌人', traits: '人形. 苏生' }, SQUARE), null);
  eq('其他特性不受影响', S.enemySpawnLocation(st, { name: '奴仆', traits: '人形. 同志会' }, SQUARE), null);
  const e1 = H.spawnEnemy(st, THRALL, SQUARE);
  ok('遭遇生成的奴仆实际落在场上地点', inPlay.includes(e1.location), e1.location);
  eq('生成后清除遭遇标记', st.flags._dhEncSpawn, null);
  eq('议程1阶段不给猎手', !!e1.hunter, false);
  H.advanceAgenda(st);
  const khalid = H.spawnEnemy(st, KHALID, SQUARE);
  eq('哈立德卡面自带猎手', khalid.hunter, true);
  eq('议程2：场上苏生敌人获得猎手', e1.hunter, true);
  const e2 = H.spawnEnemy(st, THRALL, SQUARE);
  eq('议程2：新生成的苏生敌人天生带猎手', e2.hunter, true);
  const raider = H.spawnEnemy(st, RAIDER, SQUARE);
  eq('古代劫掠者（苏生）同样获得猎手', raider.hunter, true);
  eq('哈立德不受议程2额外改动', khalid.hunter, true);
}

console.log('\n== 页面接入 ==');
{
  const html = fs.readFileSync(path.join(root, 'design', 'arkham.html'), 'utf8');
  ok('页面加载09520脚本', /arkham-official-tsk-09520\.js\?v=/.test(html));
  ok('页面显示平民计数', /L\.civilians != null/.test(html));
  ok('页面按cardCostModifier显示费用', /extraCost/.test(html) && /scNow\.cardCostModifier/.test(html));
  ok('页面传递战役时间', /campaignTime = Number\(camp\.time\)/.test(html));
}

console.log('\n通过 ' + pass + ' / 失败 ' + fail);
if (fail) process.exit(1);
