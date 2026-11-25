/* The Grand Vault / 大秘库 11587 手工化测试 */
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
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-grand-vault.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_11587;
const H = E.helpers;
const L = { stair: '11593', platform: '11594', core: '11595', cisA: '11596', cisB: '11597', recL: '11598', recM: '11599', mechA: '11600', mechB: '11601', mechC: '11602', mechD: '11603', sealed: '11604' };
function fresh(rng) { return E.createInitial([], rng || (() => 0.25), { scenario: 'oa_11587', investigators: ['daniela'] }); }
function active(s) { return Object.keys(s.locations).filter((id) => s.locations[id].inPlay !== false); }
function ab(s, id, p) { return SC.locationAbilitiesFor(s, s.locations[id], p); }
function gain(s, p, id) {
  s.locations[id].clues = 0;
  H.runScenarioHook(s, 'clueGained', { inv: p, location: s.locations[id], amount: 1 });
}
function translate(s, p, id, rune) {
  s.locations[id].ancientRune = rune;
  s.locations[id].runeDone = false;
  const a = ab(s, id, p).find((x) => /翻面古代秘库/.test(x.label));
  return a && a.use(s, p);
}

/* ---------- 开局 ---------- */
{
  const s = fresh(), p = s.players[0];
  ok('11587 已手工化', SC.fidelity === 'manual' && SC.name === '大秘库' && SC.subtitle === 'The Grand Vault');
  ok('12 张地点卡，其中 1 张异界装置移出，场上 11 个地点', Object.keys(s.locations).length === 12 && active(s).length === 11, active(s).length);
  ok('全员从宏伟台阶出发', p.location === L.stair);
  ok('底层 3 地点淹没 1', Object.keys(s.locations).filter((id) => s.locations[id].gy === 3 && s.locations[id].flood === 1).length === 3);
  ok('左下、右下、右上已激活', Object.keys(s.locations).filter((id) => s.locations[id].inPlay !== false && s.locations[id].activated).length === 3);
  ok('封印穴室与核心初始不可进入', s.locations[L.sealed].sealed === true && s.locations[L.core].sealed === true);
  ok('第1幕目标为 3 字符而非线索', s.act.stage === 1 && s.act.clues === 0 && SC.actProgress(s).max === 3);
  ok('星之眷族池已缩减为 2', s.flags.vaultStarPool.length === 2);
}

/* ---------- 字符与封印穴室 ---------- */
{
  const s = fresh(), p = s.players[0];
  gain(s, p, L.recL);
  ok('记录室[臂]最后线索翻译 L', s.flags.vaultRunes.l === true);
  gain(s, p, L.recM);
  ok('记录室[地]最后线索翻译 M', s.flags.vaultRunes.m === true);
  s.locations[L.mechA].revealed = true;
  translate(s, p, L.mechA, 'o');
  ok('古代秘库[o]翻面翻译 O', s.flags.vaultRunes.o === true);
  ok('3 字符后揭示碑匾室', s.locations[L.sealed].revealed && s.locations[L.sealed].name === '碑匾室', s.locations[L.sealed].name);
  ok('碑匾室解除进入封印', s.locations[L.sealed].sealed === false);
  ok('碑匾室线索 2', s.locations[L.sealed].clues === 2);
  gain(s, p, L.sealed);
  ok('最后线索后取得潮汐碑匾', (s.storyAssets || []).some((a) => a.key === 'vaultTidalTablet'));
  ok('取得碑匾后不直接解锁幕按钮，只记录轮末条件', s.flags.vaultHasTablet === true && !SC.act[0].requiresFlag);
  H.runScenarioHook(s, 'roundEnd', {});
  ok('轮末推进第2幕', s.act.stage === 2 && s.act.cardId === '11592');
  ok('第1幕背面提升淹没', s.locations[L.mechA].flood === 1, s.locations[L.mechA].flood);
}

/* ---------- 激活与核心 ---------- */
{
  const s = fresh();
  Object.keys(s.locations).forEach((id) => {
    const l = s.locations[id];
    if (l.inPlay !== false && /秘库/.test(String(l.traits || '')) && id !== L.core) l.activated = true;
  });
  H.runScenarioHook(s, 'roundEnd', {});
  ok('7 个秘库地点全激活后揭示核心', s.locations[L.core].revealed === true && s.locations[L.core].sealed === false);
  s.locations[L.core].revealed = true;
  s.locations[L.core].clues = 9;
  s.players[0].location = L.core;
  const a = ab(s, L.core, s.players[0]).find((x) => /研究/.test(x.label));
  a.use(s, s.players[0]);
  ok('研究核心进入幕间选择', s.pendingChoice && s.pendingChoice.id === 'vaultCoreChoice');
  H.runScenarioHook(s, 'choiceResolved', { id: 'vaultCoreChoice', choice: 'leave' });
  ok('保持原状每位调查员 +1 经验', (Number(s.players[0].xp) || 0) === 1);
}

{
  const s = fresh(), p = s.players[0];
  const mech = Object.keys(s.locations).find((id) => /11600|11601|11602|11603/.test(id) && s.locations[id].inPlay !== false);
  s.locations[mech].revealed = false;
  H.runScenarioHook(s, 'enterLocation', { inv: p, location: s.locations[mech], wasRevealed: false });
  ok('揭示异界装置时附属一张字符诡计', !!s.locations[mech].ancientRune, s.locations[mech].ancientRune);
}

/* ---------- 移动平台 ---------- */
{
  const s = fresh(), p = s.players[0];
  p.location = L.platform;
  p.clues = 2;
  const a = ab(s, L.platform, p).find((x) => /交换/.test(x.label));
  const r = a.use(s, p);
  ok('移动平台可与相邻秘库地点交换', r.ok === true, r.msg);
  ok('平台线索按 1/人 消耗后剩余 1', p.clues === 1);
}

/* ---------- 遭遇/符号/议程 ---------- */
{
  const s = fresh(), p = s.players[0];
  s.chaos = ['skull']; s.inv = p;
  ok('骷髅 = -已激活数一半向下', SC.tokenRules.skull(s) === -1, SC.tokenRules.skull(s));
  s.locations[L.mechB].activated = false;
  ok('半激活场景下骷髅仍为 -1', SC.tokenRules.skull(s) === -1);
  s.locations[L.mechB].activated = true;
  s.players[0].location = L.cisB;
  ok('石板在部分淹没地点 -3', SC.tokenRules.tablet(s) === -3, SC.tokenRules.tablet(s));
  s.locations[L.cisB].flood = 2;
  ok('石板在完全淹没地点 -4', SC.tokenRules.tablet(s) === -4);
}

{
  const s = fresh(), p = s.players[0];
  s.agenda.doom = s.agenda.max;
  H.advanceAgenda(s, () => 0.25);
  ok('议程1背面生成穷途异魔', (s.enemies || []).some((e) => e.key === 'vaultInescapable'));
  ok('议程进入第2阶段', s.agenda.stage === 2);
}

{
  const s = fresh(), p = s.players[0];
  s.flags.vaultStillBehind = 1;
  global.window.ArkhamEngine.SCENARIOS.oa_11587.encounterEffects.vaultStillBehind(s, {}, () => 0.9, p);
  ok('还在身后加入胜利区', (s.victoryDisplay || []).some((v) => v.name === '还在身后'));
}

{
  const s = fresh(), p = s.players[0];
  ok('地图五列：宏伟台阶左 1、封印穴室右 5', s.locations[L.stair].gx === 1 && s.locations[L.sealed].gx === 5);
  ok('宏伟台阶与移动平台相连', s.locations[L.stair].links.includes(L.platform));
  ok('移动平台至少连接 1 个可变秘库地点', s.locations[L.platform].links.some((id) => /1159[6-9]|1160[0-3]/.test(id)));
}

{
  const s = fresh(), p = s.players[0];
  s.act.stage = 2;
  p.resigned = true;
  H.runScenarioHook(s, 'roundEnd', {});
  ok('第2幕全员撤退进入 R1', s.pendingResolution && s.pendingResolution.choices.includes('R1'));
}

{
  const s = fresh(), p = s.players[0];
  s.agenda.stage = 3;
  s.agenda.doom = s.agenda.max;
  H.advanceAgenda(s, () => 0.75);
  ok('议程3背面幸存者被击败', p.defeated === true);
  ok('议程3背面写入肉体创伤', (p.trauma && p.trauma.physical || 0) >= 1);
  ok('议程3终局判负', s.result === 'lose' || s.ended === true || s.phase === 'ended');
}

{
  const s = fresh();
  const en = SC.enemies;
  ok('黑暗滑行者 5 生命 2/1', en.vaultSlitherer.health === 5 && en.vaultSlitherer.damage === 2 && en.vaultSlitherer.horror === 1);
  ok('秘库随从 2 生命猎手', en.vaultAttendant.health === 2 && en.vaultAttendant.hunter === true);
  ok('穷途异魔 6 生命无情', en.vaultInescapable.health === 6 && en.vaultInescapable.relentless === true);
  ok('四种星之眷族齐备', ['vaultStarMonstrous','vaultStarInfected','vaultStarCoral','vaultStarObserver'].every((k) => en[k]));
}

{
  const s = fresh(), p = s.players[0];
  s.locations[L.cisB].flood = 2;
  p.location = L.cisB;
  H.runScenarioHook(s, 'turnStart', { inv: p });
  H.runScenarioHook(s, 'playerTurnEnd', { inv: p });
  ok('完全淹没地点回合结束受 5 点直接伤害', p.damage >= 5, p.damage);
}

{
  const s = fresh(), p = s.players[0];
  gain(s, p, L.recL);
  gain(s, p, L.recM);
  s.locations[L.mechA].revealed = true;
  translate(s, p, L.mechA, 'o');
  s.locations[L.sealed].clues = 0;
  H.runScenarioHook(s, 'clueGained', { inv: p, location: s.locations[L.sealed], amount: 1 });
  const tab = s.storyAssets.find((a) => a.key === 'vaultTidalTablet');
  tab.location = L.cisA;
  s.locations[L.cisA].flood = 1;
  s.locations[L.cisB].flood = 1;
  s.locations[L.mechC].flood = 1;
  const ab = SC.storyAbilityFor(s, tab, p);
  ok('潮汐碑匾有独立剧情支援能力', ab && /提升本地淹没/.test(ab.label));
  const r = ab.use(s, p, tab);
  ok('潮汐碑匾横置并提升本地淹没', tab.exhausted === true && s.locations[L.cisA].flood === 2, r.text);
  ok('潮汐碑匾降低另一处淹没', s.locations[L.cisB].flood === 0 || s.locations[L.mechC].flood === 0);
  ok('本地淹没提升后弹出潮汐碑匾移动选择', s.pendingChoice && s.pendingChoice.id === 'vaultTabletMove');
  const moveOpt = s.pendingChoice.options.find((o) => String(o.key).indexOf('move:') === 0);
  H.runScenarioHook(s, 'choiceResolved', { id: 'vaultTabletMove', choice: moveOpt.key });
  ok('潮汐碑匾可移动到连接地点', tab.location === moveOpt.key.slice(5), tab.location);
}

console.log('\n11587: ' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
