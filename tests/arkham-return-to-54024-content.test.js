/* 54024 重返死亡门前：设置、参议员、德米特里、酒窖、惘界与场景 1b 专项 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js', 'arkham-official-dunwich.js',
  'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
  'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
  'arkham-official-tde-06168.js', 'arkham-official-tde-06206.js',
  'arkham-official-tde-06247.js', 'arkham-official-tde-06286.js',
  'arkham-official-tde-06333.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js',
  'arkham-official-return-to.js', 'arkham-official-return-to-locations.js',
  'arkham-official-return-to-locations-extra.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const RET = E.SCENARIOS.oa_54024;
const init = (ids, rng) => E.createInitial([], rng || (() => 0.1), { scenario: 'oa_54024', investigators: ids || ['05046', '05047'] });
const living = (s) => s.players.filter((p) => !p.defeated && !p.resigned);
const cardId = (c) => String((c && (c.cardId || c.id)) || '');

/* ---------- 场景与新地点 ---------- */
{
  const s0 = init();
  ok('54024 入口存在', !!RET);
  ok('54024 重返的基础剧本为 05065', RET.returnToOf === 'oa_05065' || RET.how.indexOf('沿用 05065') >= 0, RET.returnToOf);
  ok('没有双重前缀畸形地点',
    !Object.keys(s0.locations).some((id) => id.indexOf('oa_54024_rt_') === 0),
    Object.keys(s0.locations).filter((id) => id.indexOf('oa_54024_rt_') === 0));
  ok('54027 酒窖 5 隐蔽 / 1 线索', s0.locations['54027'].shroud === 5 && s0.locations['54027'].clues === 1);
  ok('54028 幽灵酒窖 5 隐蔽 / 2 线索', s0.locations['54028'].shroud === 5 && s0.locations['54028'].clues === 2);
  ok('54027 正面入场，54028 初始放一边', s0.locations['54027'].inPlay === true && s0.locations['54028'].inPlay === false);
  ok('54027 只连接 05072', s0.locations['54027'].links.length === 1 && s0.locations['54027'].links[0] === '05072');
  ok('54027 有酒窖行动', RET.locationAbilitiesFor(s0, s0.locations['54027'], s0.inv)[0].use);
  ok('05072 基础房间行动已接入', RET.locationAbilitiesFor(s0, s0.locations['05072'], s0.inv)[0].use);
}

/* ---------- 参议员 ---------- */
{
  const s = init();
  const e = s.enemies.find((x) => x.cardId === '54025');
  ok('参议员在入口大厅', !!e && e.location === '05071');
  ok('参议员 1/人线索，2 人局为 2', e && e.clues === 2, e && e.clues);
  ok('参议员 2 生命 / 1 意志 / 1 敏捷 / 1 恐惧', e && e.health === 2 && e.fight === 1 && e.evade === 1 && e.horror === 1);
  ok('参议员冷漠且可在本地谈判', e && e.aloof === true && e.actionAbility && e.actionAbility.label.indexOf('谈判') >= 0);
  const before = s.inv.clues;
  const r = e.actionAbility.custom(s, s.inv, e, {}, () => 0.1);
  ok('谈判成功控制 1 个线索', e.clues === 1 && s.inv.clues === before + 1, r && r.text);
  ok('谈判失败把 1 个线索翻成毁灭', (() => {
    const t = init();
    const x = t.enemies.find((y) => y.cardId === '54025');
    t.chaos = ['auto'];
    x.actionAbility.custom(t, t.inv, x, {}, () => 0.1);
    return x.clues === 1 && x.doom === 1;
  })());
  ok('参议员毁灭面可翻回线索', (() => {
    const t = init();
    const x = t.enemies.find((y) => y.cardId === '54025');
    x.clues = 0; x.doom = 1;
    x.actionAbility.custom(t, t.inv, x, {}, () => 0.1);
    return x.doom === 0 && x.clues === 1;
  })());
}

/* ---------- 德米特里 ---------- */
{
  const s = init();
  ok('德米特里在遭遇牌库', s.encounter.deck.filter((c) => cardId(c) === '54026').length === 1);
  const d = E.helpers.spawnEnemy(s, 'e54026', '05071');
  ok('德米特里生成在最远无银暮秘社敌人的地点', d.location === '54027', d.location);
  ok('德米特里 3 生命 / 4 意志 / 2 敏捷 / 1 伤害', d.health === 3 && d.fight === 4 && d.evade === 2 && d.damage === 1);
  ok('德米特里入场 2 毁灭', d.doom === 2);
  s.lastTest = { by: 4 };
  RET.hooks.enemyEvaded(s, { enemy: d, inv: s.inv });
  ok('躲避超过 4 点移除 2 毁灭', d.doom === 0, d.doom);
}

/* ---------- 遭遇组与 1b ---------- */
{
  const s = init();
  ok('初始牌库没有旧冥界 05103–05106',
    !s.encounter.deck.some((c) => ['05103', '05104', '05105', '05106'].indexOf(cardId(c)) >= 0));
  ok('初始牌库没有惘界，惘界在一边', s.encounter.deck.every((c) => ['54068', '54069'].indexOf(cardId(c)) < 0) && s.flags.rt54024UnstableSetAside === true);
  s.agenda.stage = 1; s.agenda.doom = 8;
  RET.hooks.agendaAdvanced(s, { from: 1, rng: () => 0.1 });
  ok('1b 推进到场景 2', s.act.stage === 2 && s.act.cardId === '05069');
  ok('1b 洗入惘界各 2 张', s.encounter.deck.filter((c) => cardId(c) === '54068').length === 2
    && s.encounter.deck.filter((c) => cardId(c) === '54069').length === 2);
  ok('1b 牌库不再有旧冥界', !s.encounter.deck.some((c) => ['05103', '05104', '05105', '05106'].indexOf(cardId(c)) >= 0));
  ok('1b 不再生成怨灵', !s.enemies.some((e) => e.cardId === '05103'));
  ok('1b 酒窖翻成幽灵面', s.locations['54027'].inPlay === false && s.locations['54028'].inPlay === true);
  ok('1b 幽灵酒窖连接 05079', s.locations['54028'].links.indexOf('05079') >= 0);
  ok('1b 酒窖线索随地点移动', s.locations['54028'].clues === 1, s.locations['54028'].clues);
  ok('1b 后 05072 不再连接酒窖', s.locations['05072'].links.indexOf('54027') < 0 && s.locations['05072'].links.indexOf('54028') < 0);
  ok('1b 后酒窖与幽灵宴会厅互连', s.locations['05079'].links.indexOf('54028') >= 0);
}

/* ---------- 酒窖行动与幽灵酒窖反应 ---------- */
{
  const s = init();
  const ab = RET.locationAbilities['54027'][0];
  s.encounter.deck = [
    { id: '05102', cardId: '05102', name: '低语', type: 'treachery', traits: '诡计' },
    { id: '05100', cardId: '05100', name: '怪物', type: 'enemy', traits: '怪物' }
  ];
  s.encounter.discard = [];
  const before = s.inv.clues;
  const r = ab.use(s, s.inv, s.locations['54027']);
  ok('酒窖弃到怪物，放入场外并获得 2 线索', r.ok !== false && s.inv.clues === before + 2
    && s.encounterSetAside.length === 1 && s.encounter.discard.length === 1);
  ok('酒窖团队每场一次', ab.use(s, s.inv, s.locations['54027']).ok === false);

  s.locations['54028'].inPlay = true;
  s.inv.location = '54028';
  RET.hooks.afterInvestigate(s, { success: true, inv: s.inv, location: s.locations['54028'] });
  ok('幽灵酒窖成功调查生成反应', s.pendingChoice && s.pendingChoice.id === 'rt54024WineCellarReaction');
  RET.hooks.choiceResolved(s, { id: 'rt54024WineCellarReaction', invId: s.inv.id, choice: 'clue' });
  ok('幽灵酒窖额外发现 1 线索', s.inv.clues === before + 3, s.inv.clues);

  s.enemies = s.enemies.filter((e) => e.cardId !== '54025');
  s.enemies.push({ id: 'tw1', cardId: '05100', name: '秘社成员', traits: '银暮秘社', health: 2, doom: 0, location: '54028' });
  s.pendingChoice = null;
  s.locations['54028'].haunted(s, s.inv);
  ok('幽灵酒窖闹鬼给出放毁灭/受恐惧选项', s.pendingChoice && s.pendingChoice.id === 'rt54024WineCellarHaunted');
  RET.hooks.choiceResolved(s, { id: 'rt54024WineCellarHaunted', invId: s.inv.id, choice: 'doom' });
  ok('幽灵酒窖闹鬼可在秘社敌人上放毁灭', s.enemies.find((e) => e.id === 'tw1').doom === 1);
}

/* ---------- 05072 / 05073 基础房间 ---------- */
{
  const s = init();
  s.inv.location = '05072';
  s.inv.clues = 0;
  s.encounter.deck = [
    { id: '05102', cardId: '05102', name: '低语', type: 'treachery', traits: '诡计' },
    { id: '05100', key: 'e05100', cardId: '05100', name: '秘社成员', type: 'enemy', traits: '类人. 银暮秘社' }
  ];
  s.encounter.discard = [];
  const ab = RET.locationAbilitiesFor(s, s.locations['05072'], s.inv)[0];
  const r = ab.use(s, s.inv, s.locations['05072'], () => 0.1);
  ok('05072 弃到银暮秘社敌人并生成，得 2 线索',
    r.ok !== false && s.inv.clues === 2 && s.enemies.some((e) => e.cardId === '05100' && e.location === '05072') && s.flags.tcu65072 === true);
  ok('05072 团队每场一次', ab.can(s, s.inv) === '这个行动本场游戏已经用过了');

  s.inv.resources = 5; s.inv.clues = 0;
  const b = RET.locationAbilitiesFor(s, s.locations['05073'], s.inv)[0];
  b.use(s, s.inv, s.locations['05073']);
  ok('05073 提供资源/线索两个选项', s.pendingChoice && s.pendingChoice.id === 'tcu65073' && s.pendingChoice.options.length === 2);
  RET.hooks.choiceResolved(s, { id: 'tcu65073', invId: s.inv.id, choice: 'clue' });
  ok('05073 花 2 资源换 1 线索', s.inv.resources === 3 && s.inv.clues === 1);
}

/* ---------- 惘界强制钩子与看守人规则 ---------- */
{
  const s = init();
  s.inv.location = '05072';
  s.locations['05072'].attachments = [{ id: '54068', cardId: '54068', name: '不稳定能量', type: 'treachery' }];
  s.flags.rtHauntedCount = 0;
  s.locations['05072'].haunted = function () { s.flags.rtHauntedCount++; };
  RET.hooks.leaveLocation(s, { from: s.locations['05072'], inv: s.inv });
  ok('54068 离开附属地点时结算该地点闹鬼', s.flags.rtHauntedCount === 1);

  s.players.forEach((p) => { p.location = '05072'; });
  s.locations['05071'].attachments = [{ id: '54068', cardId: '54068', name: '不稳定能量', type: 'treachery' }];
  s.locations['05071'].inPlay = true;
  RET.hooks.roundEnd(s, {});
  ok('54068 轮末附属地点无人时弃掉', (s.locations['05071'].attachments || []).every((a) => a.cardId !== '54068'));

  const w = E.helpers.spawnEnemy(s, 'e05086', '05078');
  w.exhausted = true;
  E.helpers.runEncounterEffect('tcuWatcherGrasp', s, {}, () => 0.1, s.inv);
  ok('看守人的攫噬攻击后不横置看守人', w.exhausted === false, w.exhausted);
}

console.log('\n54024 专项: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
