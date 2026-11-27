/* 70001 疯狂迷宫：单组模式 B / C 组 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
function eq(name, got, want) { ok(name, JSON.stringify(got) === JSON.stringify(want), JSON.stringify(got) + ' want ' + JSON.stringify(want)); }
global.window = {};
['arkham.js','arkham-pilot-pack.js','arkham-official-cards.js','arkham-official-card-effects.js','arkham-official-scenario-cards.js','arkham-scenario-dsl.js','arkham-official-core.js','arkham-official-all.js','arkham-official-70001.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const sc = E.SCENARIOS.oa_70001;
const mk = () => E.createInitial([], () => 0.1, { scenario: 'oa_70001', investigators: ['detective', 'scholar'] });
const start = (group) => {
  const st = mk();
  const r = E.act(st, { type: 'choose', choice: group }, st.players[0].id, () => 0.1);
  ok(group + ' 组选择成功', r.ok !== false, r.msg);
  return st;
};
const choose = (st, key) => E.act(st, { type: 'choose', choice: key }, (st.pendingChoice && st.pendingChoice.inv) || st.inv.id, () => 0.1);

console.log('== B 组开局 ==');
{
  const st = start('B');
  eq('第1幕卡', st.act.cardId, '70008');
  eq('雨之室 + 悲伤之室', Object.keys(st.locations).sort(), ['oa_70001_70019', 'oa_70001_70021']);
  eq('随机一人进雨之室', st.players.filter((p) => p.location === 'oa_70001_70019').length, 1);
  ok('另一人在悲伤之室', st.players.some((p) => p.location === 'oa_70001_70021'));
}

console.log('== B 组雨之室敌人重抽 ==');
{
  const st = start('B');
  const rainP = st.players.find((p) => p.location === 'oa_70001_70019');
  const oldDraw = H.drawEncounter;
  let draws = 0;
  H.drawEncounter = () => { draws++; return null; };
  ok('雨之室敌人牌被弃掉重抽', sc.encounterSpawnGuard(st, { type: 'enemy', name: '测试敌人' }, rainP, () => 0.1), true);
  eq('只重抽一次', draws, 1);
  eq('重抽标记已复位', st.flags.lolRainGuardDepth, 0);
  eq('非敌人牌不重抽', sc.encounterSpawnGuard(st, { type: 'treachery', name: '测试诡计' }, rainP, () => 0.1), false);
  H.drawEncounter = oldDraw;
}

console.log('== B 组第1幕成功 ==');
{
  const st = start('B');
  st.players.forEach((p) => { p.location = 'oa_70001_70019'; p.clues = 4; });
  sc.hooks.agendaAdvanced(st);
  eq('同地点 2/人线索成功', st.act.cardId, '70012');
  eq('无人被杀', st.players.filter((p) => p.defeated).length, 0);
  eq('线索已花费 4', st.players.reduce((n, p) => n + p.clues, 0), 4);
}

console.log('== B 组第1幕 ==');
{
  const st = start('B');
  st.flags.lolRainInv = st.players[0].id;
  st.players.forEach((p) => { p.location = p.id === st.players[0].id ? 'oa_70001_70019' : 'oa_70001_70021'; });
  st.players[0].clues = 1;
  sc.hooks.agendaAdvanced(st);
  eq('雨之室调查员被杀', st.players[0].defeated, true);
  eq('仍然进入第2幕', st.act.cardId, '70012');
  eq('第2幕 7 个地点', Object.keys(st.locations).length, 7);
  ok('腐烂之室入场', !!st.locations.oa_70001_70030);
  ok('毒之室入场', !!st.locations.oa_70001_70031);
}

console.log('== B 组注射器与阀门 ==');
{
  const st = start('B');
  st.flags.lolRainInv = st.players[0].id;
  sc.hooks.agendaAdvanced(st);
  const survivor = st.players.find((p) => !p.defeated);
  survivor.location = 'oa_70001_70030';
  st.locations.oa_70001_70030.clues = 0;
  const take = sc.locationAbilitiesFor(st, st.locations.oa_70001_70030, survivor).find((a) => /腐烂图表/.test(a.label));
  ok('腐烂之室可取图表', !!take);
  take.use(st, survivor);
  st.storyAssets.find((a) => a.cardId === '70043').controller = survivor.id;
  const getSyringe = sc.storyAbilityFor(st, st.storyAssets.find((a) => a.cardId === '70043'), survivor);
  ok('腐烂图表可取注射器', !!getSyringe);
  Math.random = () => 0.1;
  getSyringe.use(st, survivor);
  ok('取得神秘注射器', st.storyAssets.some((a) => a.cardId === '70041'));
  const useSyringe = sc.storyAbilityFor(st, st.storyAssets.find((a) => a.cardId === '70041'), survivor);
  useSyringe.use(st, survivor);
  const opt = st.pendingChoice.options.find((o) => o.key === survivor.id);
  ok('注射器可选自己', !!opt);
  choose(st, survivor.id);
  eq('已被注射', survivor.lolInjected, true);
  ok('注射器移出游戏', !st.storyAssets.some((a) => a.cardId === '70041'));
  survivor.location = 'oa_70001_70031';
  const valve = sc.locationAbilitiesFor(st, st.locations.oa_70001_70031, survivor).find((a) => /阀门/.test(a.label));
  valve.use(st, survivor);
  eq('阀门已启动', st.flags.lolPoisonValve, true);
  st.agenda.doom = 7;
  sc.hooks.agendaAdvanced(st);
  eq('已注射者通过毒室', survivor.defeated, false);
  eq('进入第3幕', st.act.cardId, '70015');
}

console.log('== B 组未注射 ==');
{
  const st = start('B');
  sc.hooks.agendaAdvanced(st);
  st.agenda.doom = 7;
  sc.hooks.agendaAdvanced(st);
  ok('未注射者被毒死或全灭', st.players.every((p) => p.defeated) || st.pendingResolution && st.pendingResolution.choices[0] === 'R1');
}

console.log('== C 组开局 ==');
{
  const st = start('C');
  eq('第1幕卡', st.act.cardId, '70010');
  eq('黑夜之室 + 悔恨之室', Object.keys(st.locations).sort(), ['oa_70001_70023', 'oa_70001_70024']);
  eq('全员黑夜之室', st.players.map((p) => p.location), ['oa_70001_70023', 'oa_70001_70023']);
  eq('隐藏秘密之室为 70016', st.flags.lolSecretCard, '70016');
  eq('隐藏文字 RIGHT', st.flags.lolSecretFlavor, 'RIGHT');
}

console.log('== B 组封闭与图表 ==');
{
  const st = start('B');
  const rainP = st.players.find((p) => p.location === 'oa_70001_70019');
  const sorrowP = st.players.find((p) => p.location === 'oa_70001_70021');
  eq('第1幕雨之室不能移出', sc.hooks.moveAllowed(st, rainP, st.locations.oa_70001_70019, st.locations.oa_70001_70021), false);
  eq('第1幕不能移入雨之室', sc.hooks.moveAllowed(st, sorrowP, st.locations.oa_70001_70021, st.locations.oa_70001_70019), false);
  st.act.stage = 2;
  eq('第2幕解除封闭', sc.hooks.moveAllowed(st, sorrowP, st.locations.oa_70001_70021, st.locations.oa_70001_70019), true);
  const st2 = start('B');
  const s2 = st2.players.find((p) => p.location === 'oa_70001_70021');
  s2.clues = 0; st2.locations.oa_70001_70019.clues = 1;
  const steal = sc.locationAbilitiesFor(st2, st2.locations.oa_70001_70021, s2).find((a) => /解读玻璃图表/.test(a.label));
  ok('单组悲伤之室可解读图表', !!steal);
  Math.random = () => 0.1;
  steal.use(st2, s2);
  eq('从雨之室夺得线索', s2.clues, 1);
  eq('雨之室线索减少', st2.locations.oa_70001_70019.clues, 0);
}

console.log('== C 组悔恨之室限制 ==');
{
  const st = start('C');
  const a = st.players[0], b = st.players[1];
  st.act.stage = 1;
  b.location = 'oa_70001_70024';
  eq('悔恨之室标记独占', st.locations.oa_70001_70024.exclusive, true);
  eq('同一时间只能一人在悔恨之室', sc.hooks.moveAllowed(st, a, st.locations.oa_70001_70023, st.locations.oa_70001_70024), false);
  st.flags.lolRegretSealed = true;
  eq('拉杆后本幕不能离开悔恨之室', sc.hooks.moveAllowed(st, b, st.locations.oa_70001_70024, st.locations.oa_70001_70023), false);
  st.act.stage = 2;
  eq('第2幕解除禁闭', sc.hooks.moveAllowed(st, b, st.locations.oa_70001_70024, st.locations.oa_70001_70023), true);
}

console.log('== C 组进度显示 ==');
{
  const st = start('C');
  const p = sc.actProgress(st, st.players[0]);
  eq('第1幕显示拉杆未拉', p.text, '拉杆未拉');
  st.flags.lolLever = 'right';
  eq('拉杆后显示已拉', sc.actProgress(st, st.players[0]).text, '拉杆已拉 · 等待议程');
  st.act.stage = 2;
  eq('第2幕显示宠物', sc.actProgress(st, st.players[0]).text, '宠物 4 / 4 · 关押中');
}

console.log('== B 组进度显示 ==');
{
  const st = start('B');
  eq('第1幕显示同地点线索', sc.actProgress(st, st.players[0]).text.startsWith('同地点线索'), true);
  st.act.stage = 2;
  eq('第2幕显示阀门未转', sc.actProgress(st, st.players[0]).text, '毒室阀门 未转动');
  st.flags.lolPoisonValve = true;
  eq('阀门后显示已转', sc.actProgress(st, st.players[0]).text, '毒室阀门 已转动');
}

console.log('== C 组拉杆 ==');
{
  const st = start('C');
  st.players.forEach((p) => { p.clues = 2; });
  const lever = sc.locationAbilitiesFor(st, st.locations.oa_70001_70024, st.players[0]).find((a) => /拉杆/.test(a.label));
  ok('悔恨之室可拉拉杆', !!lever);
  lever.use(st, st.players[0]);
  ok('进入拉杆选择', st.pendingChoice && st.pendingChoice.id === 'lolLever');
  choose(st, 'right');
  eq('拉杆记录', st.flags.lolLever, 'right');
  eq('线索已花费', st.players.reduce((n, p) => n + p.clues, 0), 0);
  sc.hooks.agendaAdvanced(st);
  eq('拉对进入第2幕', st.act.cardId, '70013');
  ok('宠物被关押', st.flags.lolPet && st.flags.lolPet.locked);
  ok('饥饿之室入场', !!st.locations.oa_70001_70028);
}

console.log('== C 组拉错 ==');
{
  const st = start('C');
  st.players.forEach((p) => { p.clues = 2; });
  st.flags.lolLever = 'left'; st.flags.lolLeverBy = st.players[0].id; st.flags.lolRegretSealed = true;
  sc.hooks.agendaAdvanced(st);
  eq('拉错者被杀', st.players[0].defeated, true);
  eq('仍进入第2幕', st.act.cardId, '70013');
}

console.log('== C 组宠物 ==');
{
  const st = start('C');
  st.players.forEach((p) => { p.clues = 2; });
  st.flags.lolLever = 'right'; st.flags.lolLeverBy = st.players[0].id; st.flags.lolRegretSealed = true;
  sc.hooks.agendaAdvanced(st);
  const p = st.players[0];
  p.location = 'oa_70001_70028'; p.clues = 1;
  st.locations.oa_70001_70028.clues = 0;
  const take = sc.locationAbilitiesFor(st, st.locations.oa_70001_70028, p).find((a) => /饥饿图表/.test(a.label));
  take.use(st, p);
  st.storyAssets.find((a) => a.cardId === '70045').controller = p.id;
  const hit = sc.storyAbilityFor(st, st.storyAssets.find((a) => a.cardId === '70045'), p);
  ok('饥饿图表可重创宠物', !!hit);
  hit.use(st, p);
  eq('宠物生命归零', st.flags.lolPet.health, 0);
  eq('宠物进入胜利区', st.flags.lolPetDefeated, true);
  st.agenda.doom = 7;
  sc.hooks.agendaAdvanced(st);
  eq('宠物已解决进入第3幕', st.act.cardId, '70015');
  ok('未生成自由宠物', !st.enemies.some((e) => e.cardId === '70050'));
}

console.log('== C 组宠物挣脱 ==');
{
  const st = start('C');
  st.players.forEach((p) => { p.clues = 2; });
  st.flags.lolLever = 'right'; st.flags.lolLeverBy = st.players[0].id; st.flags.lolRegretSealed = true;
  sc.hooks.agendaAdvanced(st);
  st.agenda.doom = 7;
  sc.hooks.agendaAdvanced(st);
  const pet = st.enemies.find((e) => e.cardId === '70050');
  ok('宠物挣脱并生成', !!pet);
  eq('宠物在饥饿之室', pet && pet.location, 'oa_70001_70028');
  eq('仍进入第3幕', st.act.cardId, '70015');
  const ix = st.enemies.find((e) => e.cardId === '70048');
  ok('艾克索多隆入场', !!ix);
  eq('艾克索多隆 18 血（2人）', ix && ix.maxHealth, 18);
}

console.log('\n结果: ' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exitCode = 1;




