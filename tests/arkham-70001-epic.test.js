/* 70001 疯狂迷宫：三组史诗多人容器、轮末闸门、跨组故事卡 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
function eq(name, got, want) { ok(name, JSON.stringify(got) === JSON.stringify(want), JSON.stringify(got) + ' want ' + JSON.stringify(want)); }
global.window = {};
['arkham.js','arkham-pilot-pack.js','arkham-official-cards.js','arkham-official-card-effects.js','arkham-official-scenario-cards.js','arkham-scenario-dsl.js','arkham-official-core.js','arkham-official-all.js','arkham-official-70001.js','arkham-official-70001-epic.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const sc = E.SCENARIOS.oa_70001;
const three = ['detective', 'scholar', 'guardian'];
const mk = (ids = three) => E.createInitial([], () => 0.1, { scenario: 'oa_70001', investigators: ids });
const startEpic = () => {
  const st = mk();
  const r = E.act(st, { type: 'choose', choice: 'EPIC' }, st.players[0].id, () => 0.1);
  ok('选择三组史诗', r.ok !== false, r.msg);
  return st;
};
const choose = (st, key) => E.act(st, { type: 'choose', choice: key }, (st.pendingChoice && st.pendingChoice.inv) || st.inv.id, () => 0.1);

console.log('== 入口与容器 ==');
{
  const two = mk(['detective', 'scholar']);
  eq('2 人不出史诗入口', two.pendingChoice.options.map((o) => o.key), ['A', 'B', 'C']);
  const st = mk();
  ok('3 人出现史诗入口', st.pendingChoice.options.some((o) => o.key === 'EPIC'));
}
{
  const st = startEpic();
  ok('容器存在', !!st.epic);
  eq('三组键', Object.keys(st.epic.groups).sort(), ['A', 'B', 'C']);
  eq('三人分到三组', ['A','B','C'].map((g) => st.epic.groups[g].players.length), [1, 1, 1]);
  eq('三组各自地图', ['A','B','C'].map((g) => Object.keys(st.epic.groups[g].locations).length), [1, 2, 2]);
  eq('三组各自议程', ['A','B','C'].map((g) => st.epic.groups[g].agenda.cardId), ['70003','70003','70003']);
  eq('A/B/C 幕卡', ['A','B','C'].map((g) => st.epic.groups[g].act.cardId), ['70007','70008','70010']);
  eq('A 组神秘之钥改为 set-aside', !!st.epic.groups.A.storyAssets.find((a) => a.cardId === '70040'), false);
  eq('A 组钥匙标记 setAside', st.epic.groups.A.flags.lolKey.setAside, true);
  eq('C 组秘密文字继承 A', st.epic.groups.C.flags.lolSecretFlavor, st.epic.groups.A.flags.lolSecretFlavor);
  eq('每组都有容器引用', ['A','B','C'].map((g) => st.epic.groups[g].epic === st.epic), [true, true, true]);
}

console.log('== 轮末闸门 ==');
{
  const st = startEpic();
  const A = st.epic.groups.A, B = st.epic.groups.B, C = st.epic.groups.C;
  H.runUpkeep(A, () => 0.1);
  ok('A 组轮末被闸住', A.pendingChoice && A.pendingChoice.id === 'lolEpicRoundHold');
  eq('A 组轮末就绪', st.epic.roundReady.A, true);
  eq('B/C 尚未轮末', [st.epic.roundReady.B, st.epic.roundReady.C], [undefined, undefined]);
  H.runUpkeep(B, () => 0.1);
  ok('B 组轮末也被闸住', B.pendingChoice && B.pendingChoice.id === 'lolEpicRoundHold');
  eq('A 组仍在等待', !!A.pendingChoice, true);
  H.runUpkeep(C, () => 0.1);
  eq('三组都轮末后清空就绪', st.epic.roundReady, {});
  ok('A/B 组已解除轮末闸门', !A.pendingChoice && !B.pendingChoice);
  eq('三组轮次同步到第 2 回合', [A.round, B.round, C.round], [2, 2, 2]);
}

console.log('== 议程/幕同步闸门 ==');
{
  const st = startEpic();
  const A = st.epic.groups.A, B = st.epic.groups.B, C = st.epic.groups.C;
  A.flags.lolKey.controlled = true;
  A.flags.lolKey.controller = A.players[0].id;
  A.players[0].clues = 2;
  B.players[0].clues = 2;
  C.players[0].clues = 2;
  C.flags.lolLever = C.flags.lolSecretFlavor;
  C.flags.lolLeverBy = C.players[0].id;
  C.flags.lolRegretSealed = true;
  [A, B, C].forEach((x) => { x.agenda.doom = x.agenda.max; });
  sc.agendaDoomGuard(A);
  eq('只有 A 就绪时等待', st.epic.agendaReady, { A: true });
  eq('没有单独推进', A.act.stage, 1);
  sc.agendaDoomGuard(B);
  eq('A/B 就绪仍等待', A.act.stage, 1);
  sc.agendaDoomGuard(C);
  eq('三组同步进入第2幕', [A.act.stage, B.act.stage, C.act.stage], [2, 2, 2]);
  eq('三组议程同步到 70005', [A.agenda.cardId, B.agenda.cardId, C.agenda.cardId], ['70005','70005','70005']);
  eq('A 组 11 毁灭轨仍在', A.act.cardId, '70011');
  eq('B 组腐烂/毒室已入', [!!B.locations.oa_70001_70030, !!B.locations.oa_70001_70031], [true, true]);
  eq('C 组饥饿之室与宠物', [!!C.locations.oa_70001_70028, !!C.flags.lolPet], [true, true]);
}

console.log('== 跨组故事卡抽取 ==');
{
  const st = startEpic();
  const A = st.epic.groups.A;
  A.agenda.doom = 1;
  st.rng = () => 0.1;
  sc.epic.triggerRoundStory(A);
  eq('三组抽到同一张 Act1 故事卡', ['A','B','C'].map((g) => {
    const sa = st.epic.groups[g].storyAssets.find((x) => x.epicStory);
    return sa && sa.cardId;
  }), ['70033','70033','70033']);
  ok('故事卡由各组主调查员控制', ['A','B','C'].every((g) => {
    const sa = st.epic.groups[g].storyAssets.find((x) => x.epicStory);
    return sa && sa.controller === st.epic.groups[g].players[0].id;
  }));
  eq('A 组主调查员抽牌并公布', !!A.logs.find((l) => /A 组主调查员抽取并公布/.test(l)), true);
}
{
  const st = startEpic();
  sc.epic.init(st);
  sc.epic.drawSameStory(st.epic, '70034');
  const A = st.epic.groups.A, B = st.epic.groups.B, C = st.epic.groups.C;
  eq('裂隙让 B/C 获得神秘之钥', [!!B.storyAssets.find((a) => a.cardId === '70040'), !!C.storyAssets.find((a) => a.cardId === '70040')], [true, true]);
  eq('A 组不会拿到 B/C 的钥匙', !!A.storyAssets.find((a) => a.cardId === '70040'), false);
}
{
  const st = startEpic();
  sc.epic.drawSameStory(st.epic, '70035');
  const A = st.epic.groups.A, B = st.epic.groups.B;
  const av = A.storyAssets.find((a) => a.cardId === '70035');
  av.clues = 1; av.resources = 1;
  st.epic.round = 1;
  sc.epic.transferVents(st.epic);
  const bv = B.storyAssets.find((a) => a.cardId === '70035');
  eq('通风井把线索/资源送到下一组', [bv.clues, bv.resources], [1, 1]);
  eq('原组清空', [av.clues, av.resources], [0, 0]);
}

console.log('== 故事卡效果 ==');
{
  const st = startEpic();
  const A = st.epic.groups.A;
  sc.epic.drawSameStory(st.epic, '70033');
  const sa = A.storyAssets.find((a) => a.cardId === '70033');
  sa.resources = 1; sa.firstResolved = true;
  const flip = sc.storyAbilityFor(A, sa, A.players[0]);
  ok('秘术符文可翻面', !!flip && /翻面/.test(flip.label));
  flip.use(A, A.players[0]);
  ok('A 组翻面后钥匙进入秘密之室', !!A.storyAssets.find((a) => a.cardId === '70040'));
  eq('A 组钥匙不再 set-aside', A.flags.lolKey.setAside, false);
}
{
  const st = startEpic();
  const A = st.epic.groups.A;
  sc.epic.drawSameStory(st.epic, '70036');
  const sa = A.storyAssets.find((a) => a.cardId === '70036');
  const p = A.players[0];
  A.agenda.doom = 4;
  p.hand = ['a','b','c','d','e','f'];
  p.resources = 8;
  const sac = sc.storyAbilityFor(A, sa, p);
  ok('两难抉择可牺牲', !!sac);
  sac.use(A, p);
  choose(st, 'discard:0');
  choose(st, 'discard:0');
  eq('手牌减到毁灭数', p.hand.length, 4);
  eq('资源减到毁灭数', p.resources, 4);
  eq('三组各得史诗图表', ['A','B','C'].map((g) => st.epic.groups[g].storyAssets.find((a) => a.epicDiagram).cardId), ['70042','70044','70046']);
  ok('两难抉择已移除', !st.epic.groups.A.storyAssets.some((a) => a.cardId === '70036'));
}
{
  const st = startEpic();
  const A = st.epic.groups.A;
  sc.epic.drawSameStory(st.epic, '70037');
  const sa = A.storyAssets.find((a) => a.cardId === '70037');
  const p = A.players[0];
  p.clues = 1;
  const gate = sc.storyAbilityFor(A, sa, p);
  ok('门扉可进入', !!gate);
  gate.use(A, p);
  eq('线索已花费', p.clues, 0);
  ok('A 组腐朽之室入场', !!A.locations.oa_70001_70030);
  eq('进入新地点', p.location, 'oa_70001_70030');
  eq('门扉已移出游戏', !A.storyAssets.some((a) => a.cardId === '70037'), true);
}
{
  const st = startEpic();
  const A = st.epic.groups.A;
  sc.epic.drawSameStory(st.epic, '70038');
  const sa = A.storyAssets.find((a) => a.cardId === '70038');
  const p = A.players[0];
  sa.damage = 1; sa.horror = 1;
  const glyph = sc.storyAbilityFor(A, sa, p);
  ok('加密符文有行动', !!glyph);
  Math.random = () => 0.1;
  glyph.use(A, p);
  choose(A, p.id);
  eq('符文完成获得图表', !!A.storyAssets.find((a) => a.cardId === '70042'), true);
  eq('符文卡移除', sa.side, 'back');
}
{
  const st = startEpic();
  sc.epic.drawSameStory(st.epic, '70034');
  const B = st.epic.groups.B;
  const loc = B.locations[B.flags.lolKey.location];
  const acts = sc.locationAbilitiesFor(B, loc, B.players[0]);
  ok('B 组钥匙可在现场控制', acts.some((a) => /控制神秘之钥/.test(a.label)));
  const C = st.epic.groups.C;
  const cloc = C.locations[C.flags.lolKey.location];
  ok('C 组同样可控制钥匙', sc.locationAbilitiesFor(C, cloc, C.players[0]).some((a) => /控制神秘之钥/.test(a.label)));
}
{
  const st = startEpic();
  ['A', 'B', 'C'].forEach((g) => {
    const x = st.epic.groups[g];
    x.enemies = [{ cardId: '70048', health: 0, name: '艾克索多隆' }];
  });
  sc.epicCheckBosses(st.epic.groups.A, true);
  ok('三组都击败首领后进入 R4', ['A', 'B', 'C'].every((g) => (st.epic.groups[g].pendingResolution.choices[0] === 'R4')));
  ok('R4 结局文本存在', /三组人/.test(sc.resolutions.R4.text));
}

console.log('== 全卡面补充 ==');
{
  const st = startEpic();
  const B = st.epic.groups.B;
  sc.epic.drawSameStory(st.epic, '70033');
  const sa = B.storyAssets.find((a) => a.cardId === '70033');
  sa.side = 'back'; sa.bTrade = true;
  const rain = B.locations[Object.keys(B.locations).find((k) => /70019$/.test(k))];
  const sorrow = B.locations[Object.keys(B.locations).find((k) => /70021$/.test(k))];
  rain.clues = 2; sorrow.clues = 0;
  const move = sc.storyAbilityFor(B, sa, B.players[0]);
  ok('B 组翻面后可移动雨/悲伤之室线索', !!move && /移动/.test(move.label));
  move.use(B, B.players[0]);
  choose(B, 'rain:2');
  eq('雨之室线索移到悲伤之室', [rain.clues, sorrow.clues], [0, 2]);
}
{
  const st = startEpic();
  ['A','B','C'].forEach((g) => { st.epic.groups[g].agenda.doom = 3; });
  sc.epic.drawSameStory(st.epic, '70034');
  sc.epic.openRiftIfReady(st.epic);
  eq('三组每组调查员都进入裂隙', st.epic.story.riftEntries.length, 3);
  eq('裂隙副本全部翻面', ['A','B','C'].map((g) => st.epic.groups[g].storyAssets.find((a) => a.cardId === '70034').side), ['back','back','back']);
  const A = st.epic.groups.A;
  const p = A.players[0], B = st.epic.groups.B, q = B.players[0];
  p.clues = 1; q.clues = 0;
  const trade = sc.storyAbilityFor(A, A.storyAssets.find((a) => a.cardId === '70034'), p);
  ok('裂隙中可发起交易', !!trade);
  trade.use(A, p);
  choose(A, 'clue:B:' + q.id);
  eq('线索从 A 组交易到 B 组', [p.clues, q.clues], [0, 1]);
  choose(A, 'return');
  eq('返回后裂隙条目减少', st.epic.story.riftEntries.length, 2);
  eq('本组副本翻回正面', A.storyAssets.find((a) => a.cardId === '70034').side, 'front');
}
{
  const st = startEpic();
  const A = st.epic.groups.A;
  sc.epic.drawSameStory(st.epic, '70035');
  const sa = A.storyAssets.find((a) => a.cardId === '70035');
  const p = A.players[0];
  const item = Object.keys(E.CARDS).find((id) => {
    const c = E.CARDS[id] || {};
    return /Item|道具/i.test(String(c.traits || '')) || /Item|道具/i.test(String(c.real_traits || ''));
  });
  ok('找到 Item 资产样本', !!item, item);
  p.clues = 2; p.resources = 2; p.assets = [item];
  const store = sc.storyAbilityFor(A, sa, p);
  store.use(A, p);
  choose(A, 'clue:1');
  choose(A, 'resource:1');
  choose(A, 'item:' + item);
  choose(A, 'note');
  choose(A, 'done');
  eq('通风井存下线索/资源/Item/笔记', [sa.clues, sa.resources, sa.items.length, (sa.notes || []).length], [1, 1, 1, 1]);
  p.clues = 0; p.resources = 0; p.assets = [];
  const take = sc.storyAbilityFor(A, sa, p);
  ok('通风井可取回全部', !!take && /取回/.test(take.label));
  take.use(A, p);
  eq('取回线索/资源/Item/笔记', [p.clues, p.resources, p.assets.length, (p.notes || []).length], [1, 1, 1, 1]);
}
{
  const st = startEpic();
  const B = st.epic.groups.B;
  sc.epic.drawSameStory(st.epic, '70035');
  const sb = B.storyAssets.find((a) => a.cardId === '70035');
  sb.clues = 1; sb.resources = 1;
  sb.items = ['01020']; sb.notes = ['test'];
  sc.epic.transferVents(st.epic);
  const C = st.epic.groups.C;
  const tc = C.storyAssets.find((a) => a.cardId === '70035');
  eq('轮末通风井内容送到下一组', [tc.clues, tc.resources, tc.items.length, tc.notes.length], [1, 1, 1, 1]);
  eq('通风井翻回正面', sb.side, 'front');
}
{
  const st = startEpic();
  const A = st.epic.groups.A;
  const p = A.players[0];
  A.storyAssets.push({ key: 'noteTest', cardId: '70039', name: "艾克索多隆的笔记", controller: p.id, story: true });
  A.enemies = [{ cardId: '70051', name: '狱卒', health: 12, maxHealth: 12, tokens: { damage: 2 }, attachments: ['x'] }];
  const note = sc.storyAbilityFor(A, A.storyAssets.find((a) => a.cardId === '70039'), p);
  ok('笔记可对狱卒发动意志/战斗', !!note);
  Math.random = () => 0.1;
  note.use(A, p);
  choose(A, 'will');
  ok('狱卒被搁置并保留标记', !A.enemies.some((e) => e.cardId === '70051') && st.epic.story.jailorMove.enemy.tokens.damage === 2);
  st.epic.story.jailorMove.round = st.round;
  sc.epic.releaseRoundEnd(st.epic, A);
  const moved = ['B','C'].find((g) => st.epic.groups[g].enemies.some((e) => e.cardId === '70051'));
  ok('狱卒轮末移到另一组迷宫走廊', !!moved, moved);
}
{
  const st = startEpic();
  const C = st.epic.groups.C;
  C.act.stage = 2;
  sc.epicAddLocation(C, '70028');
  sc.epic.drawSameStory(st.epic, '70037');
  // C 组借用 70028 与宠物
  C.flags.lolPet = { cardId: '70049', name: "艾克索多隆的宠物", health: 4, maxHealth: 4, locked: true };
  const loc = Object.keys(C.locations).find((k) => /70028$/.test(k));
  C.players[0].location = loc; C.players[0].clues = 1;
  const petAct = sc.locationAbilitiesFor(C, C.locations[loc], C.players[0]).find((a) => /把宠物送往另一组/.test(a.label));
  ok('饥饿之室可把宠物送出', !!petAct);
  petAct.use(C, C.players[0]);
  ok('宠物被搁置并记住去向', C.flags.lolPet === null && st.epic.story.petSent.from === 'C');
}
{
  const st = startEpic();
  const A = st.epic.groups.A, p = A.players[0];
  sc.epicAddLocation(A, '70029');
  const loc = Object.keys(A.locations).find((k) => /70029$/.test(k));
  p.location = loc; p.clues = 2;
  A.storyAssets.push({ key: 'chart42', cardId: '70042', name: '腐朽图表', controller: p.id, story: true, epicDiagram: true });
  const chart = A.storyAssets.find((a) => a.cardId === '70042');
  const act = sc.storyAbilityFor(A, chart, p);
  ok('腐朽图表在腐朽之室可放毁灭', !!act);
  act.use(A, p);
  choose(A, 'epicDiagram:1');
  eq('腐朽图表毁灭与翻线索', [chart.doom, p.clues], [2, 1]);
}
{
  const st = startEpic();
  const B = st.epic.groups.B, p = B.players[0];
  sc.epicAddLocation(B, '70030');
  const loc = Object.keys(B.locations).find((k) => /70030$/.test(k));
  p.location = loc;
  B.storyAssets.push({ key: 'chart44', cardId: '70044', name: '腐烂图表', controller: p.id, story: true, epicDiagram: true });
  const chart = B.storyAssets.find((a) => a.cardId === '70044');
  const act = sc.storyAbilityFor(B, chart, p);
  ok('腐烂图表可调查取注射器', !!act);
  Math.random = () => 0.1;
  act.use(B, p);
  eq('调查成功取得神秘注射器', !!B.storyAssets.find((a) => a.cardId === '70041'), true);
}
{
  const st = startEpic();
  const C = st.epic.groups.C, p = C.players[0];
  sc.epicAddLocation(C, '70028');
  const loc = Object.keys(C.locations).find((k) => /70028$/.test(k));
  p.location = loc; p.clues = 1;
  C.flags.lolPet = { cardId: '70049', name: "艾克索多隆的宠物", health: 4, maxHealth: 4, locked: true };
  C.storyAssets.push({ key: 'chart46', cardId: '70046', name: '饥饿图表', controller: p.id, story: true, epicDiagram: true });
  const chart = C.storyAssets.find((a) => a.cardId === '70046');
  const act = sc.storyAbilityFor(C, chart, p);
  ok('饥饿图表可重创锁住的宠物', !!act);
  act.use(C, p);
  eq('宠物被 4 伤害击倒', [C.flags.lolPet.health, C.flags.lolPetDefeated], [0, true]);
}
{
  const st = startEpic();
  const A = st.epic.groups.A;
  Math.random = () => 0.1;
  sc.hooks.actAdvanced(A, { stage: 2 });
  const deck = (A.encounter && A.encounter.deck) || [];
  ok('第2幕随机把狱卒洗入遭遇牌库', deck.some((c) => c && (c.id === '70051' || c.code === '70051')));
  eq('狱卒只加入一次', deck.filter((c) => c && (c.id === '70051' || c.code === '70051')).length, 1);
}
{
  const st = startEpic();
  const A = st.epic.groups.A, B = st.epic.groups.B;
  A.enemies = [{ cardId: '70048', health: 0, maxHealth: 18, damageTaken: 20 }];
  B.enemies = [{ cardId: '70048', health: 18, maxHealth: 18, damageTaken: 0 }];
  st.epic.groups.C.enemies = [{ cardId: '70048', health: 18, maxHealth: 18, damageTaken: 0 }];
  A.flags.lolBossOverflow = 2;
  sc.epicCheckBosses(A, true);
  eq('首领溢出伤害可选转移', A.pendingChoice && A.pendingChoice.id, 'epicBossOverflow');
  choose(A, 'B');
  eq('溢出伤害移到 B 组首领', B.enemies[0].health, 16);
  eq('未全灭不进入结局', !!A.pendingResolution, false);
}

{
  const st = startEpic();
  const lines = sc.statusFor(st.epic.groups.A, st.epic.groups.A.players[0]);
  ok('状态显示三组轮末', lines.some((l) => /^A /.test(l) && /B/.test(l) && /C/.test(l)));
  ok('状态显示钥匙未入手', lines.some((l) => /神秘之钥 未入手/.test(l)));
}

console.log('\n结果: ' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exitCode = 1;
