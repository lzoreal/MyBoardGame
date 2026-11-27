/* 10651 山谷的命运：镜像巢穴、宇宙密使阵列、破碎自我与第一幕回收专项测试 */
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
  'arkham-official-all.js', 'arkham-official-fhv-remaining.js',
  'arkham-official-fhv-final.js',
  'arkham-official-parallel.js', 'arkham-official-variants.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const mk = (id, investigators) => E.createInitial([], () => 0.2, { scenario: id, investigators: investigators || ['detective', 'daisy'] });
const sc = E.SCENARIOS.oa_10651;
const NESTS = ['oa_10651_10666', 'oa_10651_10667', 'oa_10651_10668', 'oa_10651_10669'];

function finishStart(st) {
  const picks = NESTS.slice();
  while (st.pendingChoice && st.pendingChoice.id === 'fvStart') {
    const pick = picks.shift();
    sc.hooks.choiceResolved(st, { choice: pick, id: 'fvStart', data: st.pendingChoice.data, inv: st.pendingChoice.inv });
  }
}

console.log('\n== 10651 山谷的命运 ==');
{
  const st = mk('oa_10651', ['detective']);
  finishStart(st);
  const p0 = st.players[0];
  p0.damage = 2; p0.horror = 1;
  st.flags.fvAbyss.push({ kind: 'investigator', inv: p0.id, cardId: p0.cardId });
  const got = sc._fvDrawAbyss(st, p0);
  eq('深渊抽出真正调查员卡', got.kind, 'investigator');
  ok('真正卡牌治愈伤害与恐惧', p0.damage === 0 && p0.horror === 0);
  eq('获得旧日记忆', st.storyAssets.some((a) => a.key === 'fvOldMemory' + p0.id), true);
  eq('抽出真正卡后推进第二幕', st.act.stage, 2);
  eq('第一幕推进后五个洞穴混洗入深渊', st.flags.fvAbyss.filter((x) => x.kind === 'location').length, 5);
}
{
  const st = mk('oa_10651');
  finishStart(st);
  const p0 = st.players[0];
  st.flags.fvAbyss.push({ kind: 'location', code: '10716' });
  const got = sc._fvDrawAbyss(st, p0);
  eq('深渊抽出洞穴地点', got.kind, 'location');
  eq('洞穴已入场但未揭示', st.locations.oa_10651_10716.revealed, false);
  ok('洞穴连接镜巢', st.locations.oa_10651_10716.links.length >= 1);
  const hand = p0.hand.length;
  st.flags.fvAbyss.push({ kind: 'player', inv: p0.id, card: { id: 'test-card', name: '测试卡' } });
  sc._fvDrawAbyss(st, p0);
  eq('深渊抽出玩家卡进手牌', p0.hand.length, hand + 1);
}
{
  const st = mk('oa_10651');
  finishStart(st);
  sc._fvRecover(st, st.players[0], true);
  sc._fvRecover(st, st.players[1], true);
  eq('进入第二幕', st.act.stage, 2);
  ['10716', '10717', '10718'].forEach((code, i) => {
    const nest = NESTS[i];
    if (!st.locations['oa_10651_' + code]) {
      st.flags.fvAbyss.push({ kind: 'location', code });
      sc._fvDrawAbyss(st, st.players[0]);
    }
    const l = st.locations['oa_10651_' + code];
    l.revealed = true; l.clues = 0;
  });
  sc.hooks.roundEnd(st);
  eq('三个空洞穴后进入第三幕', st.act.stage, 3);
  eq('第二幕后弹出幕间选择', st.pendingChoice && st.pendingChoice.id, 'fvInterlude');
  sc.hooks.choiceResolved(st, { id: 'fvInterlude', choice: 'I' });
  eq('幕间版本一', st.act.cardId, '10657');
}

{
  const st = mk('oa_10651', ['detective']);
  finishStart(st);
  eq('四个镜巢加深渊 = 5', Object.keys(st.locations).filter((k) => k.indexOf('oa_10651_') === 0).length, 5);
  eq('镜巢全部背面朝上 = 0', NESTS.filter((k) => st.locations[k].revealed).length, 0);
  eq('四张镜巢卡面互不重复 = 4', new Set(NESTS.map((k) => st.locations[k].cardId)).size, 4);
  eq('镜巢环状连接（2 巢 + 深渊）', st.locations[NESTS[0]].links.length, 3);
  eq('深渊初始不在场 = false', !!st.locations.oa_10651_10670.inPlay, false);
  const emissaries = st.enemies.filter((e) => e.key && String(e.key).indexOf('oa_10651_e_1066') === 0);
  eq('四名宇宙密使颜色面入场 = 4', emissaries.length, 4);
  ok('密使都在阵列中', emissaries.every((e) => e.massive && e.formation));
  ok('密使无生命值，不能被打伤', emissaries.every((e) => e.noHealth));
  const p0 = st.players[0];
  ok('破碎自我已替换', p0.shatteredSelf === true && p0.abilityDisabled === true);
  ok('破碎自我最大手牌 5', p0.handLimit === 5);
  ok('深渊牌库已建立', Array.isArray(st.flags.fvAbyss) && st.flags.fvAbyss.length > 0);
  ok('每名调查员的真正卡牌都在深渊', st.players.every((p) => st.flags.fvAbyss.some((x) => x.kind === 'investigator' && x.inv === p.id)));
  eq('起始选择完成', st.pendingChoice, null);
  ok('镜巢提供找回真正自我行动', sc.locationAbilitiesFor(st, st.locations[NESTS[0]], p0).some((a) => /找回真正的自我/.test(a.label || '')));
}
{
  const st = mk('oa_10651');
  finishStart(st);
  eq('两名调查员分处不同镜巢 = 2', new Set(st.players.map((p) => p.location)).size, 2);
}
{
  const st = mk('oa_10651');
  ok('初始进入起始选择', st.pendingChoice && st.pendingChoice.id === 'fvStart');
  while (st.pendingChoice && st.pendingChoice.id === 'fvStart') {
    E.act(st, { type: 'choose', choice: st.pendingChoice.options[0].key || NESTS[0] });
  }
  eq('通过引擎选择后仍分处不同镜巢 = 2', new Set(st.players.map((p) => p.location)).size, 2);
}
{
  const st = mk('oa_10651');
  finishStart(st);
  const p = st.players[0];
  sc._fvRecover(st, p, true);
  ok('找回真正自我', p.trueSelf === true);
  sc._fvRecover(st, st.players[1], true);
  eq('全员找回后进入第二幕 = 2', st.act.stage, 2);
}
{
  const st = mk('oa_10651', ['detective']);
  finishStart(st);
  eq('单人只占一个镜巢 = 1', new Set(st.players.map((p) => p.location)).size, 1);
  const p = st.players[0];
  sc._fvRecover(st, p, true);
  ok('单人仍可找回自我', p.trueSelf === true);
  eq('单人找回后推进 = 2', st.act.stage, 2);
}
{
  const st = mk('oa_10651');
  finishStart(st);
  sc._fvRecover(st, st.players[0], true);
  sc._fvRecover(st, st.players[1], true);
  ['10716', '10717', '10718'].forEach((code) => {
    if (!st.locations['oa_10651_' + code]) {
      st.flags.fvAbyss.push({ kind: 'location', code });
      sc._fvDrawAbyss(st, st.players[0]);
    }
    st.locations['oa_10651_' + code].revealed = true;
    st.locations['oa_10651_' + code].clues = 0;
  });
  sc.hooks.roundEnd(st);
  sc.hooks.choiceResolved(st, { id: 'fvInterlude', choice: 'I' });
  eq('版本一保留镜巢、洞穴与深渊', Object.keys(st.locations).length, 8);
  eq('深渊翻至地点面并入场', !!st.locations.oa_10651_10670.inPlay, true);
  const em = st.enemies.filter((e) => e.key && e.key.indexOf('oa_10651_e_1066') === 0);
  eq('四名密使全部翻至破碎面', em.length && em.every((e) => e.backSide), true);
  eq('破碎面生命 10', em.map((e) => e.health), [10, 10, 10, 10]);
  eq('密使阵列已破裂', em.every((e) => !e.formation), true);
  eq('版本一目标线索 2', st.act.clues, 2);
}
{
  const st = mk('oa_10651');
  finishStart(st);
  sc._fvRecover(st, st.players[0], true);
  sc._fvRecover(st, st.players[1], true);
  ['10716', '10717', '10718'].forEach((code) => {
    if (!st.locations['oa_10651_' + code]) {
      st.flags.fvAbyss.push({ kind: 'location', code });
      sc._fvDrawAbyss(st, st.players[0]);
    }
    st.locations['oa_10651_' + code].revealed = true;
    st.locations['oa_10651_' + code].clues = 0;
  });
  sc.hooks.roundEnd(st);
  sc.hooks.choiceResolved(st, { id: 'fvInterlude', choice: 'II' });
  eq('版本二换成 8 个山谷地点', Object.keys(st.locations).length, 8);
  eq('版本二镜巢与洞穴已移除', !!st.locations.oa_10651_10666, false);
  eq('版本二全员在十字路口', new Set(st.players.map((p) => p.location)).size, 1);
  eq('版本二目标线索 3', st.act.clues, 3);
  eq('版本二密使分布在四个山谷地点', new Set(st.enemies.map((e) => e.location)).size, 4);
}
{
  const st = mk('oa_10651');
  finishStart(st);
  sc._fvRecover(st, st.players[0], true);
  sc._fvRecover(st, st.players[1], true);
  ['10716', '10717', '10718'].forEach((code) => {
    if (!st.locations['oa_10651_' + code]) {
      st.flags.fvAbyss.push({ kind: 'location', code });
      sc._fvDrawAbyss(st, st.players[0]);
    }
    st.locations['oa_10651_' + code].revealed = true;
    st.locations['oa_10651_' + code].clues = 0;
  });
  sc.hooks.roundEnd(st);
  sc.hooks.choiceResolved(st, { id: 'fvInterlude', choice: 'III' });
  eq('版本三无目标线索', st.act.clues, 0);
  eq('版本三使用 10659', st.act.cardId, '10659');
}
{
  const st = mk('oa_10651');
  finishStart(st);
  sc._fvRecover(st, st.players[0], true);
  sc._fvRecover(st, st.players[1], true);
  ['10716', '10717', '10718'].forEach((code) => {
    if (!st.locations['oa_10651_' + code]) {
      st.flags.fvAbyss.push({ kind: 'location', code });
      sc._fvDrawAbyss(st, st.players[0]);
    }
    st.locations['oa_10651_' + code].revealed = true;
    st.locations['oa_10651_' + code].clues = 0;
  });
  sc.hooks.roundEnd(st);
  sc.hooks.choiceResolved(st, { id: 'fvInterlude', choice: 'IV' });
  eq('版本四使用 10660', st.act.cardId, '10660');
  eq('版本四无目标线索', st.act.clues, 0);
}
{
  const st = mk('oa_10651');
  finishStart(st);
  const p0 = st.players[0];
  st.flags.fvAbyss.push({ kind: 'encounter', card: { name: '测试遭遇' } });
  sc.hooks.enterLocation(st, { to: 'oa_10651_10670', inv: p0 });
  eq('深渊有牌时进入即阵亡', p0.killed, true);
}

{
  const st = mk('oa_10651');
  finishStart(st);
  sc._fvRecover(st, st.players[0], true);
  sc._fvRecover(st, st.players[1], true);
  ['10716', '10717', '10718'].forEach((code) => {
    if (!st.locations['oa_10651_' + code]) {
      st.flags.fvAbyss.push({ kind: 'location', code });
      sc._fvDrawAbyss(st, st.players[0]);
    }
    st.locations['oa_10651_' + code].revealed = true;
    st.locations['oa_10651_' + code].clues = 0;
  });
  sc.hooks.roundEnd(st);
  sc.hooks.choiceResolved(st, { id: 'fvInterlude', choice: 'I' });
  st.players.forEach((p) => { p.location = 'oa_10651_10670'; p.clues = 2; });
  sc.hooks.roundEnd(st);
  eq('版本一全员在深渊并可支付线索', st.pendingResolution && st.pendingResolution.choices, ['R1', 'R2']);
  eq('支付每组 2 线索', st.players.map((p) => p.clues), [0, 0]);
  const rr = E.act(st, { type: 'resolve', choice: 'R1' }, st.players[0].id);
  eq('R1 结局结算成功', !!rr.ok, true);
  eq('R1 结局创伤', rr.state.players.map((p) => p.trauma.physical), [1, 1]);
}
{
  const st = mk('oa_10651');
  finishStart(st);
  sc._fvRecover(st, st.players[0], true);
  sc._fvRecover(st, st.players[1], true);
  ['10716', '10717', '10718'].forEach((code) => {
    if (!st.locations['oa_10651_' + code]) {
      st.flags.fvAbyss.push({ kind: 'location', code });
      sc._fvDrawAbyss(st, st.players[0]);
    }
    st.locations['oa_10651_' + code].revealed = true;
    st.locations['oa_10651_' + code].clues = 0;
  });
  sc.hooks.roundEnd(st);
  sc.hooks.choiceResolved(st, { id: 'fvInterlude', choice: 'IV' });
  st.players.forEach((p) => { p.resigned = true; });
  sc.hooks.roundEnd(st);
  eq('版本四全员撤退进入 R5', st.pendingResolution && st.pendingResolution.choices, ['R5']);
}
{
  const st = mk('oa_10651');
  eq('五个结局文本齐备', Object.keys(sc.resolutions), ['R1', 'R2', 'R3', 'R4', 'R5']);
}

{
  const st = mk('oa_10651');
  finishStart(st);
  sc._fvRecover(st, st.players[0], true);
  sc._fvRecover(st, st.players[1], true);
  ['10716', '10717', '10718'].forEach((code) => {
    if (!st.locations['oa_10651_' + code]) {
      st.flags.fvAbyss.push({ kind: 'location', code });
      sc._fvDrawAbyss(st, st.players[0]);
    }
    st.locations['oa_10651_' + code].revealed = true;
    st.locations['oa_10651_' + code].clues = 0;
  });
  sc.hooks.roundEnd(st);
  sc.hooks.choiceResolved(st, { id: 'fvInterlude', choice: 'III' });
  const loc = st.locations.oa_10651_10706;
  st.players.forEach((p) => { p.location = loc.id; p.clues = 4; });
  const kindle = sc.locationAbilitiesFor(st, loc, st.players[0]).find((a) => /放置 X 燃料/.test(a.label));
  kindle.use(st, st.players[0]);
  sc.hooks.choiceResolved(st, { id: 'fvKindle', choice: '2', data: { loc: loc.id } });
  eq('放置 2 个燃料', loc.kindling, 2);
  eq('团队共支付 4 线索', st.players.reduce((n, p) => n + p.clues, 0), 4);
  const ignite = sc.locationAbilitiesFor(st, loc, st.players[0]).find((a) => /点燃/.test(a.label));
  ignite.use(st, st.players[0]);
  eq('点燃后产生 Fire!', st.flags.fvFire.length, 1);
}
{
  const st = mk('oa_10651');
  finishStart(st);
  sc._fvRecover(st, st.players[0], true);
  sc._fvRecover(st, st.players[1], true);
  ['10716', '10717', '10718'].forEach((code) => {
    if (!st.locations['oa_10651_' + code]) {
      st.flags.fvAbyss.push({ kind: 'location', code });
      sc._fvDrawAbyss(st, st.players[0]);
    }
    st.locations['oa_10651_' + code].revealed = true;
    st.locations['oa_10651_' + code].clues = 0;
  });
  sc.hooks.roundEnd(st);
  sc.hooks.choiceResolved(st, { id: 'fvInterlude', choice: 'III' });
  st.flags.fvFire = ['10705', '10707', '10708', '10709', '10710'].map((code, i) => ({ id: 'f' + i, loc: 'oa_10651_' + code, cardId: '10743' }));
  sc.hooks.roundEnd(st);
  eq('五处火焰在轮末推进 R4', st.pendingResolution && st.pendingResolution.choices, ['R4']);
}

{
  const st = mk('oa_10651');
  finishStart(st);
  sc._fvRecover(st, st.players[0], true);
  sc._fvRecover(st, st.players[1], true);
  ['10716', '10717', '10718'].forEach((code) => {
    if (!st.locations['oa_10651_' + code]) {
      st.flags.fvAbyss.push({ kind: 'location', code });
      sc._fvDrawAbyss(st, st.players[0]);
    }
    st.locations['oa_10651_' + code].revealed = true;
    st.locations['oa_10651_' + code].clues = 0;
  });
  sc.hooks.roundEnd(st);
  sc.hooks.choiceResolved(st, { id: 'fvInterlude', choice: 'II' });
  eq('版本二共 10 张居民牌（8 居民 + 2 狂欢者）', st.flags.fvResidents.length, 10);
  const loc = st.locations.oa_10651_10705;
  ok('居民地点提供谈判行动', sc.locationAbilitiesFor(st, loc, st.players[0]).some((a) => /谈判/.test(a.label)));
  st.flags.fvResidents = [];
  st.players.forEach((p) => { p.clues = 3; });
  sc.hooks.roundEnd(st);
  eq('居民清空并支付 3/人线索进入 R3', st.pendingResolution && st.pendingResolution.choices, ['R3']);
}

{
  const st = mk('oa_10651');
  finishStart(st);
  sc._fvRecover(st, st.players[0], true);
  sc._fvRecover(st, st.players[1], true);
  ['10716', '10717', '10718'].forEach((code) => {
    if (!st.locations['oa_10651_' + code]) {
      st.flags.fvAbyss.push({ kind: 'location', code });
      sc._fvDrawAbyss(st, st.players[0]);
    }
    st.locations['oa_10651_' + code].revealed = true;
    st.locations['oa_10651_' + code].clues = 0;
  });
  sc.hooks.roundEnd(st);
  sc.hooks.choiceResolved(st, { id: 'fvInterlude', choice: 'I' });
  const em = st.enemies.find((e) => e.backSide);
  sc.hooks.enemyDefeated(st, { enemy: em });
  eq('破碎密使被击败后全员被吞噬', st.players.map((p) => p.killed), [true, true]);
  eq('吞噬后本章结束', st.phase, 'ended');
}

{
  const st = mk('oa_10651');
  finishStart(st);
  sc._fvRecover(st, st.players[0], true);
  sc._fvRecover(st, st.players[1], true);
  ['10716', '10717', '10718'].forEach((code) => {
    if (!st.locations['oa_10651_' + code]) {
      st.flags.fvAbyss.push({ kind: 'location', code });
      sc._fvDrawAbyss(st, st.players[0]);
    }
    st.locations['oa_10651_' + code].revealed = true;
    st.locations['oa_10651_' + code].clues = 0;
  });
  sc.hooks.roundEnd(st);
  sc.hooks.choiceResolved(st, { id: 'fvInterlude', choice: 'II' });
  st.flags.fvResidents = [];
  const e = H.spawnEnemy(st, 'oa_10651_r_10698', st.inv.location);
  e.residentEnemy = 1; e.residentCode = '10698';
  st.players.forEach((p) => { p.clues = 3; });
  sc.hooks.roundEnd(st);
  eq('居民敌人在场时不能推进 R3', st.pendingResolution, null);
  const act = sc.locationAbilitiesFor(st, st.locations[st.inv.location], st.players[0]).find((a) => /谈判/.test(a.label));
  ok('居民敌人提供谈判行动', !!act);
  act.use(st, st.players[0]);
  eq('谈判后居民敌人离场', st.enemies.some((x) => x.residentEnemy), false);
  sc.hooks.roundEnd(st);
  eq('居民敌人也清空后进入 R3', st.pendingResolution && st.pendingResolution.choices, ['R3']);
}

{
  const st = mk('oa_10651');
  finishStart(st);
  const inv = st.players[0];
  const card = { id: 'bottom-card', name: '底部玩家卡' };
  st.flags.fvAbyss = [
    { kind: 'encounter', card: { name: '底部遭遇' } },
    { kind: 'player', inv: inv.id, card },
    { kind: 'location', code: '10716' }
  ];
  sc.hooks.testResolved(st, { success: true, successBy: 2, inv });
  eq('镜巢成功触发深渊底部反应', st.pendingChoice && st.pendingChoice.id, 'fvAbyssBottom');
  eq('揭示张数等于成功差值', st.pendingChoice.options.length, 3);
  const before = inv.hand.length;
  sc.hooks.choiceResolved(st, { id: 'fvAbyssBottom', choice: '1' });
  eq('选择玩家卡后进入手牌', inv.hand.length, before + 1);
  eq('其余卡回到深渊', st.flags.fvAbyss.length, 2);
}

{
  const st = mk('oa_10651');
  finishStart(st);
  const inv = st.players[0];
  st.storyAssets.push({ key: 'memory-test', cardId: '10661b', name: '旧日记忆', controller: inv.id, story: true });
  st.players.forEach((p) => { p.clues = 2; });
  st.flags.fvAbyss = [
    { kind: 'encounter', card: { name: '应被取消的遭遇' } },
    { kind: 'player', inv: inv.id, card: { id: 'mem-card', name: '应保留的玩家卡' } }
  ];
  sc.hooks.testResolved(st, { success: true, successBy: 2, inv });
  ok('旧日记忆出现在深渊反应选项', st.pendingChoice.options.some((o) => o.key === 'memCancel:0'));
  sc.hooks.choiceResolved(st, { id: 'fvAbyssBottom', choice: 'memCancel:0' });
  eq('旧日记忆移出游戏', st.storyAssets.some((a) => a.cardId === '10661b'), false);
  eq('团队支付 1/人线索', st.players.reduce((n, p) => n + p.clues, 0), 2);
  eq('被取消的卡移出游戏，其余回深渊', st.flags.fvAbyss.length, 1);
}

{
  const st = mk('oa_10651');
  finishStart(st);
  sc._fvRecover(st, st.players[0], true);
  sc._fvRecover(st, st.players[1], true);
  ['10716', '10717', '10718'].forEach((code) => {
    if (!st.locations['oa_10651_' + code]) {
      st.flags.fvAbyss.push({ kind: 'location', code });
      sc._fvDrawAbyss(st, st.players[0]);
    }
    st.locations['oa_10651_' + code].revealed = true;
    st.locations['oa_10651_' + code].clues = 0;
  });
  sc.hooks.roundEnd(st);
  sc.hooks.choiceResolved(st, { id: 'fvInterlude', choice: 'III' });
  eq('版本三放置 2 名狂乱狂欢者', st.flags.fvRevelers.length, 2);
  eq('狂欢者都是居民敌人', st.enemies.filter((e) => e.residentCode === '10692').length, 2);
}

{
  const st = mk('oa_10651');
  finishStart(st);
  const inv = st.players[0];
  sc._fvCodex(st, '3', inv);
  ok('Codex 3 自动躲避所有宇宙密使', st.enemies.filter((e) => /宇宙密使/.test(e.name)).every((e) => e.exhausted));
  const c0 = inv.clues;
  sc._fvCodex(st, '4', inv);
  eq('Codex 4 每人获得1线索', inv.clues, c0 + 1);
  sc._fvCodex(st, '6', inv);
  eq('Codex 6 每人下回合额外行动', st.effects.filter((e) => e.source === 'codex6').length, 2);
  sc._fvCodex(st, '7', inv);
  eq('Codex 7 打开敌人选择', st.pendingChoice && st.pendingChoice.id, 'fvCodexEvade');
  const target = st.pendingChoice.options[0];
  sc.hooks.choiceResolved(st, { id: 'fvCodexEvade', choice: target.key });
  ok('Codex 7 选中的敌人被躲避', st.enemies.some((e) => e.exhausted));
  st.flags.fvAbyss = [{ kind: 'location', code: '10719' }];
  const oldLoc = inv.location;
  sc._fvCodex(st, '8', inv);
  ok('Codex 8 从深渊找出地点并移动', inv.location !== oldLoc && !!st.locations[inv.location]);
  st.storyAssets = [];
  sc._fvCodex(st, 'Ω', inv);
  ok('Codex Ω 获得伯蒂', st.storyAssets.some((a) => a.cardId === '10701'));
}
{
  const st = mk('oa_10651');
  finishStart(st);
  st.act.stage = 1;
  st.flags.fvAbyss = [
    { kind: 'player', inv: st.players[0].id, card: { name: '底1' } },
    { kind: 'player', inv: st.players[0].id, card: { name: '底2' } },
    { kind: 'player', inv: st.players[0].id, card: { name: '底3' } },
    { kind: 'player', inv: st.players[0].id, card: { name: '底4' } },
    { kind: 'player', inv: st.players[0].id, card: { name: '底5' } },
    { kind: 'player', inv: st.players[0].id, card: { name: '底6' } },
    { kind: 'player', inv: st.players[0].id, card: { name: '底7' } }
  ];
  sc._fvCodex(st, 'Θ', st.players[0]);
  eq('Codex Θ 第一幕翻开底部6张', st.pendingChoice.options.length, 7);
  sc.hooks.choiceResolved(st, { id: 'fvThetaPick', choice: 'pick:0' });
  eq('Codex Θ 抽1张后继续选择', st.pendingChoice && st.pendingChoice.id, 'fvThetaPick');
  sc.hooks.choiceResolved(st, { id: 'fvThetaPick', choice: 'done' });
  eq('Codex Θ 完成后剩余回深渊', st.flags.fvAbyss.length, 6);
}

{
  const st = mk('oa_10651');
  finishStart(st);
  const inv = st.players[0];
  const hand0 = inv.hand.length;
  sc._fvCodex(st, '2', inv);
  ok('Codex 2 从场外找道具入手', inv.hand.length >= hand0);
  sc._fvCodex(st, '5', inv);
  eq('Codex 5 允许免费打出道具', inv.freeItemPlay, true);
}

console.log('\n结果: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
