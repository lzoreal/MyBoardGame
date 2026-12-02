/* 54017 重返巫异时刻：9 选 5、54019–54023、54018 双第四幕与 R5 专项 */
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
const RET = E.SCENARIOS.oa_54017;
const init = (ids, rng) => E.createInitial([], rng || (() => 0.1), { scenario: 'oa_54017', investigators: ids || ['05046'] });
const living = (s) => s.players.filter((p) => !p.defeated && !p.resigned);
const cardId = (loc) => String(loc && (loc.returnToCardId || loc.cardId) || '');

/* ---------- 官方地点注册 ---------- */
{
  ok('54017 入口存在', !!RET);
  ok('54017 基础为 05050', E.returnToBaseMap.oa_54017 === 'oa_05050');
  ok('地点键不含畸形 oa_54017_rt_',
    !Object.keys(RET.locations).some((id) => id.indexOf('oa_54017_rt_') === 0),
    Object.keys(RET.locations).filter((id) => id.indexOf('oa_54017_rt_') === 0));
  ok('五张新地点全部注册', ['54019', '54020', '54021', '54022', '54023']
    .every((id) => RET.locations[id] && RET.locations[id].cardId === id));
  ok('54019 隐蔽 4 线索 1 胜利 1', RET.locations['54019'].shroud === 4
    && RET.locations['54019'].clues === 1 && RET.locations['54019'].victory === 1);
  ok('54020 隐蔽 0 线索 2 胜利 1', RET.locations['54020'].shroud === 0
    && RET.locations['54020'].clues === 2 && RET.locations['54020'].victory === 1);
  ok('54021 隐蔽 2 线索 1', RET.locations['54021'].shroud === 2 && RET.locations['54021'].clues === 1);
  ok('54022 隐蔽 3 线索 1', RET.locations['54022'].shroud === 3 && RET.locations['54022'].clues === 1);
  ok('54023 隐蔽 1 线索 1', RET.locations['54023'].shroud === 1 && RET.locations['54023'].clues === 1);
  ok('54019 女巫树能力已登记', !!RET.locationAbilities['54019'] && RET.locationAbilities['54019'].cost === 0
    && RET.locationAbilities['54019'].oncePerRound === 'rt54017WitchTree');
}

/* ---------- 设置 ---------- */
{
  const s = init();
  ok('01150 已移出游戏', s.locations['01150'] && s.locations['01150'].inPlay === false);
  ok('恰好 5 张女巫作祟之林在场',
    Object.keys(s.locations).filter((id) => RET.rt54017Pool.woods.indexOf(id) >= 0 && s.locations[id].inPlay).length === 5,
    Object.keys(s.locations).filter((id) => RET.rt54017Pool.woods.indexOf(id) >= 0 && s.locations[id].inPlay));
  ok('54021–54023 全部在场外', ['54021', '54022', '54023'].every((id) => s.locations[id].inPlay === false));
  ok('01151–01155 全部在场外', ['01151', '01152', '01153', '01154', '01155'].every((id) => s.locations[id].inPlay === false));
  ok('女巫圆环连接 5 张在场树林', s.locations['05055b'].links.length === 5
    && s.locations['05055b'].links.every((id) => RET.rt54017Pool.woods.indexOf(id) >= 0 && s.locations[id].inPlay));
  ok('每张在场树林都连回女巫圆环', s.locations['05055b'].links.every((id) => s.locations[id].links.indexOf('05055b') >= 0));
  ok('调查员在各自面前的树林', s.players[0].location
    && s.locations[s.players[0].location].frontOf === 0);
  ok('9 选 5 的池含 54019/54020', RET.rt54017Pool.woods.indexOf('54019') >= 0
    && RET.rt54017Pool.woods.indexOf('54020') >= 0 && RET.rt54017Pool.woods.length === 9);
}

/* 多次不同随机序列中至少一次抽到新版树林 */
{
  let hit = false;
  for (let seed = 1; seed <= 40 && !hit; seed++) {
    let x = seed;
    const rng = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
    const s = init(undefined, rng);
    hit = ['54019', '54020'].some((id) => s.locations[id].inPlay);
  }
  ok('9 选 5 能抽到 54019/54020', hit);
}

/* ---------- 两版第四幕与 R5 ---------- */
{
  const s = init();
  ok('基础第四幕仍为 05056 且线索 0', RET.act[3].cardId === '05056' && RET.act[3].clues === 0);
  ok('54018 以 _actSpec 注册为第四幕 2 线索', RET._actSpec.some((a) => a.id === '54018' && a.clues === 2));
  ok('05056 的 R1/R2 仍在', RET.act[3].resolutionByFlag.tcuAnetteDefeated === 'R1'
    && RET.act[3].resolutionByFlag.tcuCircleBroken === 'R2');
  ok('05056 接入 R5', RET.act[3].resolutionByFlag.rt54017CircleForged === 'R5');
  ok('R5 结局已登记', !!RET.resolutions.R5 && RET.resolutions.R5.result === 'win');
  ok('R5 记录女巫仪式完成', RET.resolutions.R5.flags.tcuCircleForged === true
    && RET.resolutions.R5.flags.tcuSpellCast === true);
  ok('R5 记录艾琳想见与两件纪念物', RET.resolutions.R5.flags.tcuErynnWantsMeeting === true
    && RET.resolutions.R5.flags.tcuMementoFlute === true
    && RET.resolutions.R5.flags.tcuMementoStrangeIncantation === true);
  ok('R5 文本含官方两个纪念物与 3 点额外经验', /迷魂长笛/.test(RET.resolutions.R5.text)
    && /奇异咒文/.test(RET.resolutions.R5.text) && /3 点额外经验/.test(RET.resolutions.R5.text));
  ok('第四幕卡面文本同时含两版目标', /安妮特/.test(RET.act[3].text)
    && (/超过1\[per_investigator\]个/.test(RET.act[3].text) || /超过每名调查员1个/.test(RET.act[3].text)));

  s.act.stage = 4;
  s.act.clues = 0;
  s.players[0].clues = 2;
  s.players[0].location = '05055b';
  s.flags.tcuAnetteDefeated = false;
  s.enemies.push({ id: 'w1', cardId: 'w1', name: '女巫甲', traits: '女巫', health: 3, location: '05055b', exhausted: true });
  s.enemies.push({ id: 'w2', cardId: 'w2', name: '女巫乙', traits: '女巫', health: 3, location: '05055b', exhausted: false });
  ok('54018 目标达成前需要 >1/人 横置女巫', typeof RET.canAdvanceAct(s, RET.act[3]) === 'string');
  s.enemies[1].exhausted = true;
  ok('两名单人局横置女巫满足 >1/人', RET.canAdvanceAct(s, RET.act[3]) === null);
  ok('共同花费 2 线索', s.players[0].clues === 0, s.players[0].clues);
  ok('推进后标记 R5', s.flags.rt54017CircleForged === true);

  const before = s.players[0].clues;
  s.players[0].clues = 1;
  s.flags.rt54017CircleForged = false;
  const gate = RET.canAdvanceAct(s, RET.act[3]);
  ok('线索不足时不扣线索', typeof gate === 'string' && s.players[0].clues === 1);

  s.players[0].clues = 2;
  s.flags.rt54017CircleForged = false;
  E.helpers.advanceAct(s);
  ok('推进第四幕进入 R5 结局选择', s.pendingResolution && s.pendingResolution.choices[0] === 'R5',
    s.pendingResolution && s.pendingResolution.choices);
}

/* ---------- 54019 女巫树 ---------- */
{
  const s = init(['05046', '05047']);
  const inv = s.players[0];
  const mate = s.players[1];
  inv.location = '54019'; mate.location = '54020';
  s.locations['54019'].inPlay = true; s.locations['54020'].inPlay = true;
  inv.damage = 0; inv.horror = 0; mate.damage = 2; mate.horror = 2;
  const ab = RET.locationAbilities['54019'];
  ok('女巫树可选中另一片树林的调查员', ab.can(s, inv, s.locations['54019']) === null);
  ab.use(s, inv, s.locations['54019'], () => 0.1);
  ok('女巫树先受 1 直接伤害和 1 直接恐惧', inv.damage === 1 && inv.horror === 1, [inv.damage, inv.horror]);
  ok('女巫树生成目标选择', s.pendingChoice && s.pendingChoice.id === 'rt54017WitchTreeTarget');
  RET.hooks.choiceResolved(s, { id: 'rt54017WitchTreeTarget', inv: inv, choice: String(mate.id) });
  ok('女巫树治愈目标 1 伤害和 1 恐惧', mate.damage === 1 && mate.horror === 1, [mate.damage, mate.horror]);
}

/* ---------- 54020 最后线索抽巫术 ---------- */
{
  const s = init();
  const inv = s.players[0];
  inv.location = '54020';
  s.locations['54020'].inPlay = true;
  s.locations['54020'].clues = 0;
  const hex = { id: '05092', cardId: '05092', name: '魔鬼之声', traits: '巫术' };
  const top = { id: '05091', cardId: '05091', name: '其他诡计', traits: '欺骗' };
  s.encounter.discard = [top, hex];
  s.encounter.deck = [];
  RET.hooks.clueGained(s, { inv: inv, location: s.locations['54020'], amount: 1 });
  ok('54020 最后线索抽出弃牌堆顶巫术', s.encounter.discard.indexOf(hex) >= 0
    && s.encounter.discard[s.encounter.discard.length - 1] === hex);
  ok('54020 不抽非巫术顶牌', s.encounter.discard.indexOf(top) >= 0);

  const s2 = init();
  const inv2 = s2.players[0];
  inv2.location = '54020'; s2.locations['54020'].inPlay = true; s2.locations['54020'].clues = 0;
  const miss = { id: '05091', cardId: '05091', name: '非巫术', traits: '欺骗' };
  const hex2 = { id: '05092', cardId: '05092', name: '巫术', traits: '巫术' };
  s2.encounter.discard = [];
  s2.encounter.deck = [hex2, miss]; // pop 先取 miss，再取 hex
  RET.hooks.clueGained(s2, { inv: inv2, location: s2.locations['54020'], amount: 1 });
  ok('54020 无弃牌时从牌库顶弃到巫术', s2.encounter.discard.indexOf(miss) >= 0
    && s2.encounter.discard.indexOf(hex2) >= 0);
}

/* ---------- 54021 女巫群攻 ---------- */
{
  const s = init(['05046', '05047']);
  s.locations['54021'].inPlay = true;
  s.players[0].location = '54021'; s.players[1].location = '54021';
  s.players[0].damage = 0; s.players[0].horror = 0;
  s.players[1].damage = 0; s.players[1].horror = 0;
  ok('54021 声明引擎群攻属性', RET.locations['54021'].groupAttackTrait === '女巫');
  const witch = { id: 'w54021', cardId: '05092', name: '女巫', traits: '女巫', health: 3, damage: 1, horror: 1, location: '54021', exhausted: false, engaged: false, engagedWith: [] };
  s.enemies.push(witch);
  E.runEnemyPhase(s);
  ok('54021 女巫攻击每位在场调查员', s.players[0].damage === 1 && s.players[0].horror === 1
    && s.players[1].damage === 1 && s.players[1].horror === 1);
  ok('54021 女巫攻击后不横置', witch.exhausted === false);
}

/* ---------- 54022 险境 ---------- */
{
  const s = init();
  s.locations['54022'].inPlay = true;
  s.players[0].location = '54022';
  const card = { id: '05091', cardId: '05091', name: '遭遇', traits: '欺骗' };
  RET.hooks.encounterDrawn(s, { inv: s.players[0], card: card });
  ok('54022 抽到的遭遇获得险境', card.peril === true);
}

/* ---------- 54023 弃牌与耗尽 ---------- */
{
  const s = init();
  s.locations['54023'].inPlay = true;
  const inv = s.players[0];
  inv.location = '54023'; inv.damage = 0; inv.horror = 0;
  s.encounter.deck = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  s.encounter.discard = [];
  s.flags.lastTestMargin = 2;
  RET.hooks.afterInvestigate(s, { inv: inv, success: true, location: s.locations['54023'] });
  ok('54023 成功调查超过 2 点弃 2 张遭遇', s.encounter.deck.length === 1 && s.encounter.discard.length === 2,
    [s.encounter.deck.length, s.encounter.discard.length]);

  s.encounter.deck = [];
  inv.damage = 0;
  RET.hooks.encounterDrawn(s, { inv: inv, card: { id: 'x', cardId: 'x', name: 'x' } });
  ok('54023 遭遇牌库耗尽时本地每人 2 伤害', inv.damage === 2, inv.damage);
}

/* ---------- 第一幕背面 54021 场外树林 ---------- */
{
  const s = init();
  s.act.stage = 1;
  s.flags.tcuSeparated = true;
  s.players[0].location = '05058';
  s.locations['05058'].inPlay = true;
  RET.hooks.actAdvanced(s, { from: 1 });
  ok('第一幕背面进入 54021–54023 或 01151–01155',
    RET.rt54017Pool.setAside.indexOf(s.players[0].location) >= 0, s.players[0].location);
  ok('第一幕背面生成黑山羊眷族', s.enemies.some((e) => e.cardId === '01180'));
  ok('第一幕背面不移除旧阿卡姆密林选项',
    RET.rt54017Pool.setAside.indexOf('01150') < 0);
}

console.log(JSON.stringify({ pass, fail }, null, 2));
process.exit(fail ? 1 : 0);
