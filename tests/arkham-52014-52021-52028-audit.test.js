/* 52014/52021/52028 重返卡城幽影前三章：本轮审计的 1:1 边界 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' = ' + extra : '')); }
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
const rng = () => 0.999;
const newGame = (scenario) => E.createInitial([], rng, { scenario: scenario });

/* ---------------- 52014 重返谢幕 ---------------- */
console.log('52014 重返谢幕');
let st = newGame('oa_52014');
const lounge = 'oa_52014_rt_oa_52014_52018';
const prop = 'oa_52014_rt_oa_52014_52019';
ok('剧院休息室起始不在场', !st.locations[lounge].inPlay);
ok('道具间起始不在场', !st.locations[prop].inPlay);
ok('前厅未连接休息室', !(st.locations['03049'].links || []).includes(lounge));
st.inv.location = '03050';
st.locations['03050'].revealed = false;
E.helpers.runScenarioHook(st, 'enterLocation', { inv: st.inv, location: st.locations['03050'], from: null });
eq('前厅揭示后新增2个私密地点', (st.locations['03050'].links || []).filter((id) => [lounge, prop, '03053', '03054', '03055', '03056', '03057', '03058'].includes(id)).length, 2);
ok('前厅门洞已记录', st.locations['03050'].ccDoorwaysDone);
st.inv.location = '03052';
st.locations['03052'].revealed = false;
E.helpers.runScenarioHook(st, 'enterLocation', { inv: st.inv, location: st.locations['03052'], from: null });
eq('后台揭示后新增2个私密地点', (st.locations['03052'].links || []).filter((id) => [lounge, prop, '03053', '03054', '03055', '03056', '03057', '03058'].includes(id)).length, 2);
eq('重返第二幕牌池为六张', E.SCENARIOS.oa_52014.returnActVariants.length, 6);
st = newGame('oa_52014');
st.act.stage = 1; st.flags.ccAct2Configured = true; st.act.cardId = '03047a';
E.helpers.advanceAct(st);
eq('重返第二幕进入六选一', ['03047a', '03047b', '03047c', '52015', '52016', '52017'].includes(st.flags.ccVariant), true, st.flags.ccVariant);
st = newGame('oa_52014');
st.flags.ccAct2Configured = true; st.act.stage = 2; st.flags.ccVariant = '52016'; st.act.cardId = '52016';
st.enemies.push({ id: 9, key: 'ccMan', name: '苍白面具男子', location: '03050', health: 3, maxHealth: 3 });
E.helpers.runScenarioHook(st, 'enemyDefeated', { enemy: st.enemies[0] });
ok('52016 加入邪教徒与古神', st.chaos.includes('cultist') && st.chaos.includes('elder_thing'));
eq('52016 楼座恐惧', st.locations['03051'].ccHorror, 1);
ok('52016 有恐惧地点带植物危害', Object.keys(st.locations).some((id) => st.locations[id].ccHorror > 0 && st.locations[id].ccHazard === 'e'));
ok('卡面男子重新生成并推进第三幕', st.enemies.some((e) => e.key === 'ccMan' && e.location === '03050') && st.act.stage >= 3);
ok('伯爵夫人进入遭遇牌库', E.SCENARIOS.oa_52014.encounters.some((e) => String(e.cardId) === '52020'));
st.inv.hand = [];
E.helpers.runScenarioHook(st, 'enemyDefeated', { enemy: { key: 'rtLaComtesse' } });
ok('伯爵夫人被击败后放入手牌', st.inv.hand.includes('52020'));
st.flags.rtEmissaryWarnings = 2;
E.helpers.spawnEnemy(st, 'ccEmissary', '03049');
ok('皇家密使按警告增加生命', st.enemies.find((e) => e.key === 'ccEmissary').health >= 6);
st = newGame('oa_52014');
st.locations[lounge].inPlay = true;
st.encounter.deck = [{ cardId: '03084a' }, { cardId: '03085' }];
st.encounter.discard = [{ cardId: '03086' }];
st.inv.hand = [];
E.helpers.runScenarioHook(st, 'enterLocation', { inv: st.inv, location: st.locations[lounge], from: null });
ok('剧院休息室查找隐藏卡加入手牌', st.inv.hand.includes('03084a'));
eq('剧院休息室弃牌堆洗回', st.encounter.discard.length, 0);
st = newGame('oa_52014');
st.locations[prop].ccHorror = 2;
eq('道具间每点恐惧隐蔽-1', E.SCENARIOS.oa_52014.shroudModifier(st, st.inv, st.locations[prop], 7), 5);
st.inv.hand = ['52020'];
eq('伯爵夫人占4张手牌上限', E.SCENARIOS.oa_52014.handLimitFor(st, st.inv), 5);
st.locations['03053'].ccHorror = 1;
st.locations['03053'].ccHazard = 'd';
st.round = 1;
E.SCENARIOS.oa_52014.hooks.preMove(st, st.inv, st.locations['03053'], st.locations['03050']);
ok('后台迷雾给移动检定', !!st.locations['03053'].preMoveTest);

/* ---------------- 52021 重返最后的王者 ---------------- */
console.log('52021 重返最后的王者');
st = newGame('oa_52021');
eq('议程1替换为52022', (st.agenda.stages[0] || {}).id, '52022');
eq('场景参考卡下8张令人作呕的现实', st.lkSickening.length, 8);
ok('新现实池含52023/52025/52026', ['52023', '52025', '52026'].every((c) => st.lkSickening.includes(c)));
E.helpers.advanceAgenda(st);
const dianne = (st.storyAssets || []).find((a) => a && a.key === 'rtDianneAsset');
ok('议程1推进后黛安娜以资产面登场', !!dianne);
ok('黛安娜所在是至少1线索的旁人', !!dianne && (Number(st.locations[dianne.location].clues) || 0) >= 1);
ok('不再生成基础黛安娜敌人', !st.enemies.some((e) => e.key === 'lkDianne'));
eq('52025 已从现实池移除', st.lkSickening.includes('52025'), false);
ok('惊悚展示洗入遭遇牌库', st.encounter.deck.some((c) => String(c.cardId) === '52027'));
const why = E.SCENARIOS.oa_52021.investigateBlocked(st, st.inv, st.locations[dianne.location]);
ok('黛安娜资产地点封锁调查', !!why);
st.lkSickening = ['52023'];
E.helpers.runScenarioHook(st, 'agendaDoomGuard', null);
E.SCENARIOS.oa_52021.agendaDoomGuard(st);
ok('52023 翻面生成黛安娜敌人', st.enemies.some((e) => e.key === 'rtDianneE'));
eq('52023 翻面后资产移除', !(st.storyAssets || []).some((a) => a.key === 'rtDianneAsset'), true);
eq('52023 敌人生命为3+每调查员3', st.enemies.find((e) => e.key === 'rtDianneE').health, 6);
st = newGame('oa_52021');
st.agenda.stage = 2;
st.lkSickening = ['52026'];
E.SCENARIOS.oa_52021.agendaDoomGuard(st);
ok('52026 派对宾客以资产登场', (st.storyAssets || []).some((a) => a.key === 'rtPartyGuest'));
const party = (st.storyAssets || []).find((a) => a.key === 'rtPartyGuest');
st.inv.location = party.location;
ok('派对宾客封锁旁人谈判', E.SCENARIOS.oa_52021.parleyFor(st, st.inv, { key: 'x' }) !== null);
ok('疯狂宾客进入遭遇牌库', E.SCENARIOS.oa_52021.encounters.some((e) => String(e.cardId) === '52024'));
st = newGame('oa_52021');
st.agenda.stage = 2;
st.lkSickening = ['52023'];
st.storyAssets.push({ key: 'rtDianneAsset', cardId: '52025', location: '03071', name: '黛安娜·迪瓦恩' });
E.helpers.runEncounterEffect('rtShocking', st, { cardId: '52027' }, rng, st.inv);
ok('惊悚展示随机翻面黛安娜', st.enemies.some((e) => e.key === 'rtDianneE'));
eq('惊悚展示消耗一张现实', st.lkSickening.length, 0);
st = newGame('oa_52021');
st.storyAssets.push({ key: 'rtPartyGuest', cardId: '52026', location: '03071', name: '派对宾客' });
const partyAbility = E.SCENARIOS.oa_52021.locationAbilitiesFor(st, st.locations['03071'], st.inv).find((a) => /派对宾客/.test(String(a.label || '')));
st.inv.resources = 3;
const partyRes = partyAbility.use(st, st.inv);
eq('派对宾客行动花2资源', st.inv.resources, 1);
ok('派对宾客按连接移动', (st.storyAssets.find((a) => a.key === 'rtPartyGuest').location !== '03071') || /不足|已离场/.test(String(partyRes.text)) === false);

/* ---------------- 52028 重返往事回声 ---------------- */
console.log('52028 重返往事回声');
st = newGame('oa_52028');
const quietIds = ['oa_52028_rt_quiet_a', 'oa_52028_rt_quiet_b', 'oa_52028_rt_quiet_c'];
eq('3份宁静的走廊全部在场', quietIds.filter((id) => st.locations[id] && st.locations[id].inPlay).length, 3);
ok('基础宁静走廊退出场上', ['03131', '03135'].every((id) => !st.locations[id].inPlay));
ok('隐藏图书馆仍在场外', !st.locations['03139'].inPlay);
eq('场上历史协会地点为8', Object.keys(st.locations).filter((id) => {
  const l = st.locations[id];
  return l && l.inPlay && id !== '03127' && String(l.cardId) !== '52029' && String(l.cardId) !== '03139';
}).length, 8);
eq('地下层随机移除1个', ['52030', '52031', '52032'].filter((c) => Object.keys(st.locations).some((id) => String(st.locations[id].cardId) === c && st.locations[id].inPlay)).length, 2);
ok('入口连接全部宁静走廊', quietIds.every((id) => (st.locations['03127'].links || []).includes(id)));
ok('52029 行动已注册', E.SCENARIOS.oa_52028.locationAbilitiesFor(st, st.locations[quietIds[0]], st.inv).some((a) => /宁静走廊|per_investigator/.test(String(a.label || ''))));
st.inv.location = 'oa_52028_rt_52030';
st.inv.hand = ['03084a'];
ok('52030 隐藏卡封锁调查', !!E.SCENARIOS.oa_52028.investigateBlocked(st, st.inv, st.locations['oa_52028_rt_52030']));
st.inv.hand = [];
st.locations['oa_52028_rt_oa_52028_52031'].shroud = 5;
st.enemies.push({ id: 1, key: 'x', traits: '异教徒', location: 'oa_52028_rt_oa_52028_52031', health: 2 });
eq('52031 有异教徒时隐蔽-3', E.helpers.effectiveLocationShroud(st, st.inv, st.locations['oa_52028_rt_oa_52028_52031']), 2);
st = newGame('oa_52028');
st.act.stage = 1;
E.helpers.advanceAct(st);
ok('推进到第二幕后生成誓约守护者', st.enemies.some((e) => e.key === 'rtKeeper'));
st.act.stage = 2;
E.helpers.advanceAct(st);
eq('两名誓约守护者逐个生成', st.enemies.filter((e) => e.key === 'rtKeeper').length, 2);
ok('誓约守护者不在遭遇牌库', !E.SCENARIOS.oa_52028.encounters.some((e) => String(e.cardId) === '52033'));
st = newGame('oa_52028');
st.inv.location = 'oa_52028_rt_oa_52028_52031';
st.locations['oa_52028_rt_oa_52028_52031'].clues = 1;
st.enemies.push({ id: 1, key: 'x', name: '异教徒', traits: '异教徒', location: '03071', health: 2, clues: 0 });
E.helpers.runScenarioHook(st, 'testResolved', { inv: st.inv, success: false, token: 'skull' });
eq('52031 符号失败移走1线索', st.locations['oa_52028_rt_oa_52028_52031'].clues, 0);
eq('52031 线索移到异教徒', st.enemies.find((e) => e.key === 'x').clues, 1);
st = newGame('oa_52028');
st.encounter.deck = [{ cardId: '03082' }, { cardId: '03095' }, { cardId: '03096' }];
st.locations['oa_52028_rt_oa_52028_52032'].clues = 1;
E.helpers.runScenarioHook(st, 'clueGained', { inv: st.inv, amount: 1, location: st.locations['oa_52028_rt_oa_52028_52032'] });
ok('52032 发现线索后抽遭遇', st.encounter.deck.length < 3 || (st.encounter.discard || []).length > 0);
st = newGame('oa_52028');
E.helpers.spawnEnemy(st, 'rtKeeper', '03129');
st.locations['03129'].clues = 1;
st.inv.location = '03129';
E.helpers.runScenarioHook(st, 'enemyPhaseEnd', {});
eq('誓约守护者末移走地点线索', st.locations['03129'].clues, 0);
eq('誓约守护者获得线索', st.enemies.find((e) => e.key === 'rtKeeper').clues, 1);
st.agenda.stage = 1;
st.act.stage = 2;
E.helpers.runScenarioHook(st, 'phaseStarted', { phase: 'mythos' });
ok('幕序号大于议程时守护者获得猎手', st.enemies.find((e) => e.key === 'rtKeeper').hunter);

console.log('\n52014/52021/52028 audit: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
