/* 诡镇奇谈 · The Forgotten Age
 *
 * 手工声明式配置。卡面事实来自 arkham-official-scenario-cards.js 与 official-cards-all.js，
 * 本文件写地图、探索牌库、补给品、复仇、议程/幕推进和结局。
 *
 * 已落地：04043《荒野探险》、04054《埃兹特里的末日》。
 */
(function () {
  const E = window.ArkhamEngine;
  if (!E || !E.defineScenario) return;

  const living = (state) => (state.players || state.investigators || []).filter((p) => !p.defeated && !p.resigned);
  const supply = (state, inv, key) => !!(
    (state.tfaSupplies && state.tfaSupplies[key])
    || (inv && inv.supplies && inv.supplies[key])
    || state.flags['supply_' + key]
  );
  const shuffle = (arr, rng) => {
    const r = rng || Math.random;
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  };
  const putInDeck = (state, card, rng) => {
    if (!card) return;
    state.encounter.deck.push(card);
    shuffle(state.encounter.deck, rng);
  };

  /* 04043 探索失败的额外代价：荆棘之路受伤。 */
  E.registerEncounterEffect('tfaOvergrowth', (state, card, rng, inv) => {
    const loc = state.locations[inv.location];
    if (!loc) return;
    loc.overgrowth = true;
    E.helpers.log(state, loc.name + ' 被蔓生的灌木封住，不能探索');
  });
  E.registerEncounterEffect('tfaVoiceJungle', (state, card, rng, inv) => {
    inv.voiceJungle = true;
    E.helpers.log(state, inv.name + ' 被丛林之声缠住：本回合未成功探索则受 1 点恐惧');
  });
  E.registerEncounterEffect('tfaSnakeBite', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'agi', 3, rng, { inv }, (ok) => {
    if (ok) return;
    E.helpers.takeDamage(state, inv, 1);
    if (((inv.horror || 0) < (inv.maxSanity || 0)) && !inv.poisoned) {
      inv.poisoned = true;
      E.helpers.log(state, inv.name + ' 中毒了');
    }
    });
  });
  E.registerEncounterEffect('tfaLostWilds', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 3, rng, { inv }, (ok) => {
    if (ok) return;
    const by = Math.max(0, Number((state.lastTest || {}).by) || 0);
    if (by) E.helpers.takeHorror(state, inv, by);
    inv.lostInWilds = true;
    E.helpers.log(state, inv.name + ' 在荒野中迷路，不能移动或探索');
    });
  });
  E.registerEncounterEffect('tfaLowSupplies', (state, card, rng, inv) => {
    living(state).forEach((p) => { E.helpers.loseResources(state, p, 2); });
    E.helpers.log(state, '补给不足：每位调查员失去 2 点资源');
  });
  E.registerEncounterEffect('tfaArrows', (state, card, rng, inv) => {
    const allies = (inv.assetInstances || []).filter((a) => {
      const c = E.CARDS[a.id] || {};
      return /盟友|同伴|Ally/i.test(String(c.type || '') + ' ' + String(c.traits || ''));
    }).length;
    E.helpers.takeDamage(state, inv, 1 + allies);
    living(state).filter((p) => p !== inv && /古代|遗迹/.test(String((state.locations[p.location] || {}).traits || '')))
      .forEach((p) => E.helpers.takeDamage(state, p, 1 + allies));
    E.helpers.log(state, '林中暗箭：受到 ' + (1 + allies) + ' 点伤害');
  });
  E.registerEncounterEffect('tfaFinalMistake', (state, card, rng, inv) => {
    const loc = state.locations[inv.location] || {};
    const diff = 2 + (Number(loc.doom) || 0);
    E.helpers.runTestThen(state, 'agi', diff, rng, { inv }, (ok) => {
    if (!ok) E.helpers.takeDamage(state, inv, 2);
    });
  });
  E.registerEncounterEffect('tfaEntombed', (state, card, rng, inv) => {
    inv.entombed = true;
    E.helpers.log(state, inv.name + ' 被埋进墓室，不能移动或脱离敌人');
  });
  E.registerEncounterEffect('tfaTearTime', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 3, rng, { inv }, (ok) => {
    if (ok) return;
    const by = Math.max(1, Number((state.lastTest || {}).by) || 1);
    for (let i = 0; i < by; i++) {
      if ((inv.actions || 0) > 0) inv.actions -= 1;
      else E.helpers.takeHorror(state, inv, 1);
    }
    });
  });
  E.registerEncounterEffect('tfaLostTime', (state, card, rng, inv) => {
    const assets = (inv.assetInstances || []).filter((a) => !(E.CARDS[a.id] || {}).story);
    if (assets.length) {
      const a = assets[Math.floor((rng || Math.random)() * assets.length)];
      const idx = inv.assetInstances.indexOf(a);
      if (idx >= 0) inv.assetInstances.splice(idx, 1);
      inv.damage += Number(a.damage) || 0;
      inv.horror += Number(a.horror) || 0;
      inv.deck.push(a.id);
      shuffle(inv.deck, rng);
      E.helpers.log(state, a.name + ' 被卷入时间乱流，洗回牌库');
    } else {
      for (let i = 0; i < 3 && inv.hand.length; i++) inv.discard.push(inv.hand.pop());
      E.helpers.log(state, '没有资产可卷入时间乱流：弃掉 3 张手牌');
    }
  });
  E.registerEncounterEffect('tfaIllOmen', (state, card, rng, inv) => {
    const locs = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false && living(state).some((p) => p.location === id));
    const chosen = locs[0];
    if (!chosen) return;
    state.locations[chosen].doom = (Number(state.locations[chosen].doom) || 0) + 1;
    living(state).filter((p) => p.location === chosen).forEach((p) => E.helpers.takeHorror(state, p, 1));
    E.helpers.log(state, '不祥之兆：' + state.locations[chosen].name + ' 获得 1 毁灭');
  });
  E.registerEncounterEffect('tfaDeepDark', (state, card, rng, inv) => {
    state.flags.tfaDeepDark = true;
    E.helpers.log(state, '深邃黑暗：每名调查员每轮每个地点最多发现 1 个线索');
  });
  E.registerEncounterEffect('tfaAncestralFear', (state, card, rng, inv) => {
    state.flags.tfaAncestralFear = true;
    E.helpers.log(state, '先祖之惧：你选择把恐惧留在心中');
  });
  E.registerEncounterEffect('tfaCreepingPoison', (state, card, rng, inv) => {
    living(state).filter((p) => p.poisoned).forEach((p) => E.helpers.takeDamage(state, p, 1));
    E.helpers.log(state, '蔓延的毒素：所有中毒调查员受到 1 点伤害');
  });
  E.registerEncounterEffect('tfaSerpentsCall', (state, card, rng, inv) => {
    if (inv.poisoned) { E.helpers.drawEncounter(state, rng, inv); E.helpers.drawEncounter(state, rng, inv); return; }
    inv.poisoned = true;
    E.helpers.log(state, inv.name + ' 中毒了');
  });

  const TFA_COMMON_ENEMIES = {
    tfaHarbinger: {
      card: '04062', cardId: '04062', name: '瓦卢西亚的预示者', fight: 3, evade: 3, health: 10,
      damage: 2, horror: 2, alert: true, hunter: true, retaliate: true, vengeance: 5,
      traits: '类人. 怪物. 蛇族. 精英',
      text: '警戒。猎手。反击。横置时也能反击。成功攻击/闪避后放 1 资源；达到 2×人数时遁去。'
    },
    tfaPitViper: {
      card: '04078', cardId: '04078', name: '坑蝰蛇', fight: 3, evade: 3, health: 1,
      damage: 1, horror: 0, vengeance: 1, traits: '生物. 蛇族',
      text: '强制 - 坑蝰蛇的攻击造成伤害后：如果你未中毒，将中毒弱点放入威胁区。'
    },
    tfaBoa: {
      card: '04079', cardId: '04079', name: '森蚺', fight: 4, evade: 2, health: 4,
      damage: 1, horror: 1, hunter: true, vengeance: 2, traits: '生物. 蛇族',
      text: '猎手。强制 - 森蚺攻击后：下一次维持阶段，你的已横置卡牌不能重整。'
    },
    tfaBrood: {
      card: '04083', cardId: '04083', name: '伊格的子嗣', fight: 2, evade: 2, health: 3,
      damage: 1, horror: 1, hunter: true, traits: '怪物. 蛇族', vengeanceScaling: { fightPer: 1 },
      text: '猎手。胜利区每有 1 点复仇，战力 +1。'
    },
    tfaSerpentYoth: {
      card: '04084', cardId: '04084', name: '约斯的巨蛇', fight: 3, evade: 3, health: 5,
      damage: 1, horror: 2, victory: 1, traits: '怪物. 蛇族',
      vengeanceScaling: { retaliateAt: 1, hunterAt: 2, armorAt: 3, armorAmount: 1 },
      text: '胜利区有 1 复仇：反击；2 复仇：猎手；3 复仇：每次攻击少受 1 伤害。'
    },
    tfaGuardian: {
      card: '04086', cardId: '04086', name: '埃兹特里的守卫者', fight: 4, evade: 2, health: 2,
      damage: 1, horror: 0, alert: true, aloof: true, traits: '类人. 埃兹特里',
      text: '生成：任意空地点（优先古代）。警戒。冷漠。敌军阶段攻击连接地点的每名调查员。'
    },
    tfaCultist: {
      card: '04095', cardId: '04095', name: '兄弟会邪教徒', fight: 2, evade: 2, health: 3,
      damage: 0, horror: 1, hunter: true, cultist: true, traits: '类人. 邪教徒',
      text: '猎手。身上每有 1 毁灭，战力与闪避 +1。'
    },
    tfaFang: {
      card: '04098', cardId: '04098', name: '伊格之牙', fight: 3, evade: 3, health: 3,
      damage: 1, horror: 1, retaliate: true, prey: 'poisoned', traits: '类人. 怪物. 蛇族',
      text: '猎物：中毒调查员。反击。与中毒调查员交战时，该调查员不能打牌或投入卡牌。'
    }
  };

  const TFA_ENCOUNTERS = [
    { id: '04076', effect: 'tfaOvergrowth' },
    { id: '04077', effect: 'tfaVoiceJungle' },
    { id: '04080', effect: 'tfaSnakeBite' },
    { id: '04081', effect: 'tfaLostWilds' },
    { id: '04082', effect: 'tfaLowSupplies' },
    { id: '04087', effect: 'tfaArrows' },
    { id: '04089', effect: 'tfaEntombed' },
    { id: '04090', effect: 'tfaTearTime' },
    { id: '04091', effect: 'tfaLostTime' },
    { id: '04092', effect: 'tfaIllOmen' },
    { id: '04093', effect: 'tfaAncestralFear' },
    { id: '04094', effect: 'tfaDeepDark' },
    { id: '04088', effect: 'tfaFinalMistake' },
    { id: '04101', effect: 'tfaCreepingPoison' },
    { id: '04100', effect: 'tfaSerpentsCall' },
    { id: '04078', key: 'tfaPitViper' },
    { id: '04079', key: 'tfaBoa' },
    { id: '04083', key: 'tfaBrood' },
    { id: '04084', key: 'tfaSerpentYoth' },
    { id: '04085' },
    { id: '04086', key: 'tfaGuardian' },
    { id: '04095', key: 'tfaCultist' },
    { id: '04098', key: 'tfaFang' },
    { id: '01166', name: '远古恶灵', ops: [{ doom: 1 }] },
    { id: '01167', effect: 'tfaCryptChill' }
  ];

  E.registerEncounterEffect('tfaCryptChill', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 4, rng, { inv }, (ok) => {
    if (ok) return;
    const assets = inv.assetInstances || [];
    if (assets.length) {
      const a = assets[assets.length - 1];
      inv.assetInstances.pop();
      inv.discard.push(a.id);
      E.helpers.log(state, '冰寒墓穴：弃掉 ' + a.name);
    } else E.helpers.takeDamage(state, inv, 2);
    });
  });

  /* ---------------- 04043 荒野探险 The Untamed Wilds ---------------- */

  const UW_JUNGLE = ['04069', '04070', '04071', '04072', '04073'];
  const UW_RUINS = ['04053', '04074', '04075'];
  const UW_ALL = ['04050'].concat(UW_JUNGLE, UW_RUINS);

  E.defineScenario({
    key: 'oa_04043', scenarioId: '04043',
    chapter: 'The Forgotten Age · 第一章',
    campaign: 'The Forgotten Age',
    name: '荒野探险', subtitle: 'The Untamed Wilds',
    order: 40001, next: 'oa_04054', xp: 3,
    start: '04050', startLabel: '在探险营地出发',
    intro: '为了寻找失落的阿兹特克城邦，探险队进入墨西哥南部的丛林深处。越往里走，丛林越像有生命的东西。',
    how: '官方流程：营地与五处丛林地点构成探索牌库；每轮可用 1 行动探索连接地点。第一幕凑 3 线索（不能在营地）后伊塔卡出现；第二幕通过谈判在她身上放线索，或击败她，两条分支分别进入“搜索遗迹 / 守备森严的遗迹”，最后在埃兹特里的遗迹凑线索推进。',
    map: '04050>04069,04070,04071;04069>04072;04070>04072;04071>04073;04072>04074;04073>04075;04074>04053;04075>04053',
    explore: true,
    locations: {
      '04050': {
        clues: 0, shroud: 1, symbol: 'yellow', connectionSymbols: ['red', 'green', 'purple'],
        ability: {
          label: '行动：检查补给品（地图）：查看探索牌库顶 3 张',
          use(state, inv, loc, rng) {
            if (!supply(state, inv, 'map')) return { ok: false, msg: '你没有带地图' };
            const top = state.explorationDeck.slice(0, 3);
            E.helpers.log(state, '地图：探索牌库顶为 ' + top.map((x) => {
              if (x.kind === 'treachery') return (state.encounterCurrent && state.encounterCurrent.name) || x.key;
              return (state.locations[x.id] || {}).name || x.id;
            }).join('、'));
            return { text: '你查看了探索牌库顶的 3 张卡牌。' };
          }
        }
      },
      '04069': { shroud: 3, clues: 1, symbol: 'red', connectionSymbols: ['yellow', 'green', 'purple', 'blue', 'orange'], onExploreFail: [{ damage: 1 }] },
      '04070': {
        shroud: 4, clues: 1, symbol: 'green', connectionSymbols: ['yellow', 'red', 'purple', 'blue', 'orange'],
        ability: {
          label: '行动：治愈 1 伤害（水壶再治 2；每场一次）', once: 'uwRiverHeal',
          use(state, inv) {
            E.helpers.takeDamage(state, inv, -1);
            if (supply(state, inv, 'water')) E.helpers.takeDamage(state, inv, -2);
            return { text: '河水洗去了伤口。' };
          }
        }
      },
      '04071': { shroud: 2, clues: 1, symbol: 'purple', connectionSymbols: ['yellow', 'red', 'green', 'blue', 'orange'] },
      '04072': { shroud: 2, clues: 2, victory: 1, symbol: 'blue', connectionSymbols: ['yellow', 'red', 'green', 'purple', 'orange'] },
      '04073': { shroud: 1, clues: 1, victory: 1, symbol: 'orange', connectionSymbols: ['yellow', 'red', 'green', 'purple', 'blue'] },
      '04074': { shroud: 2, clues: 1, victory: 2, shroudPerVengeance: 1, symbol: 'red', connectionSymbols: ['yellow', 'green', 'purple', 'blue', 'orange'] },
      '04075': { shroud: 5, clues: 1, victory: 2, symbol: 'blue', connectionSymbols: ['yellow', 'red', 'green', 'purple', 'orange'] },
      '04053': { shroud: 3, clues: 2, victory: 2, symbol: 'purple', connectionSymbols: ['yellow', 'red', 'green', 'blue', 'orange'] }
    },
    setup: [
      { op: 'inPlay', cards: UW_ALL.filter((id) => id !== '04050'), value: false }
    ],
    enemies: Object.assign({}, TFA_COMMON_ENEMIES, {
      tfaIchtaca: {
        card: '04052', cardId: '04052', name: '伊塔卡', fight: 5, evade: 4, health: 4,
        damage: 2, horror: 0, alert: true, retaliate: true, victory: 1, elite: true,
        traits: '类人. 埃兹特里. 精英',
        text: '警戒。反击。行动：谈判，检定智力(4)。成功在她身上放 1 线索；失败且她重整时攻击你。',
        actionAbility: { label: '行动：谈判（智力 4）', type: 'negotiate', stat: 'int', difficulty: 4, clue: 1, needPerInvestigator: true, flag: 'tfaIchtacaReady' }
      }
    }),
    agenda: [
      {
        id: '04044', doom: 6,
        onAdvance: [
          { eachInvestigator: [{ test: { stat: 'will', difficulty: 3, onFail: [{ if: { poisoned: true }, then: [{ damage: 1 }, { horror: 1 }], else: [{ poison: true }] }] } }] },
          { log: '伊格的使徒遭遇组洗入遭遇牌库；未中毒者获得中毒弱点。' }
        ]
      },
      {
        id: '04045', doom: 9, terminal: true,
        onAdvance: [{ defeatAll: '丛林吞没了探险队' }, { lose: '你们没能走出丛林。' }]
      }
    ],
    act: [
      {
        id: '04046', clues: 3, groupClues: true, groupAvoidTrait: '营地',
        onAdvance: [
          { spawn: { enemy: 'tfaIchtaca', at: 'here' } },
          { log: '伊塔卡出现在队长所在地点。' }
        ]
      },
      {
        id: '04047', clues: 0, autoAdvance: { flag: 'tfaIchtacaReady' },
        onAdvance: [
          {
            if: { flag: 'tfaIchtacaLeading' },
            then: [
              { log: '伊塔卡在带路：混乱袋加入 1 个邪教徒标记。' },
              { flag: 'tfaCultistToken' }
            ],
            else: [
              { log: '你与伊塔卡发生冲突：混乱袋加入 1 个石板标记。' },
              { flag: 'tfaTabletToken' },
              { actClues: 2 }
            ]
          },
          { addExploration: UW_RUINS },
          { log: '三处遗迹洗入探索牌库。' }
        ]
      },
      {
        id: '04048',
        cardIdsByFlag: { tfaIchtacaFought: '04049' },
        cluesByFlag: { tfaIchtacaFought: 2 },
        labelsByFlag: { tfaIchtacaFought: '第三幕 · 守备森严的遗迹' },
        clues: 3, groupClues: true, groupAt: '04053',
        text: '每个埃兹特里的守卫者不能攻击，也不能被攻击。忽略林中暗箭。',
        resolutionByFlag: { tfaIchtacaLeading: 'R1' },
        resolution: 'R2'
      }
    ],
    encounters: TFA_ENCOUNTERS,
    resolutions: {
      R1: { label: 'R1 · 伊塔卡带路', text: '你在伊塔卡的指引下找到了遗迹，并读懂了她不愿明说的警告。', result: 'win', flags: { tfaIchtacaLeading: true } },
      R2: { label: 'R2 · 与伊塔卡冲突', text: '你击败了伊塔卡，独自找到了神庙。亚历山卓把笔记交给了你。', result: 'win', flags: { tfaIchtacaFought: true } },
      R3: { label: 'R3 · 丛林吞没', text: '蛇群和丛林把探险队永远留在了这里。', result: 'lose' }
    },
    winText: '你们带着遗迹的拓片走出丛林。',
    loseText: '夜色吞没了营地，再没有人看见你们。'
  });

  const uw = E.SCENARIOS.oa_04043;
  const uwHooks = Object.assign({}, uw.hooks);
  const uwBaseSetup = uw.hooks.setup;
  uw.hooks.setup = (state, payload, rng) => {
    if (uwBaseSetup) uwBaseSetup(state, payload, rng);
    state.flags = state.flags || {};
    state.explorationDeck = [];
    UW_JUNGLE.forEach((id) => state.explorationDeck.push({ kind: 'location', id: id }));
    ['04081', '04082', '04080', '04087', '04076'].forEach((key) => state.explorationDeck.push({ kind: 'treachery', key: key }));
    shuffle(state.explorationDeck, rng);
    state.tfaRuinsSetAside = UW_RUINS.slice();
    state.tfaSupplies = state.tfaSupplies || { map: false, chalk: false, water: false, rope: false, torch: false };
    state.tfaAgentsSetAside = state.encounter.deck.filter((c) => ['tfaBrood', 'tfaSerpentYoth', 'tfaCurse'].indexOf(c.key) >= 0);
    state.encounter.deck = state.encounter.deck.filter((c) => ['tfaBrood', 'tfaSerpentYoth', 'tfaCurse'].indexOf(c.key) < 0);
    // 伊塔卡在第二幕才生成；第一幕先把亚历山卓放在一边。
    state.storyAssets = state.storyAssets || [];
  };
  uw.hooks.agendaAdvanced = (state, payload) => {
    if (uwHooks.agendaAdvanced) uwHooks.agendaAdvanced(state, payload);
    if (state.agenda.stage === 2 && state.tfaAgentsSetAside && state.tfaAgentsSetAside.length) {
      state.tfaAgentsSetAside.forEach((c) => state.encounter.deck.push(c));
      state.tfaAgentsSetAside = [];
      shuffle(state.encounter.deck, Math.random);
    }
  };
  uw.hooks.explore = (state, p) => {
    if (!p || !p.success) {
      const loc = state.locations[(p && p.inv && p.inv.location) || ''];
      if (loc && loc.onExploreFail) E.runOps(state, p.inv, loc.onExploreFail, { location: loc });
      return;
    }
    if (p.location && p.location.id === '04075' && p.inv.poisoned) {
      p.inv.actions = 0;
      p.inv.turnDone = true;
      E.helpers.log(state, '杂草丛生的遗迹：中毒使你失去所有行动并结束回合');
    }
    if (p.location && p.location.id === '04065') {
      E.helpers.drawEncounter(state, Math.random, p.inv);
      E.helpers.drawEncounter(state, Math.random, p.inv);
      E.helpers.log(state, '坑葬墓室：探索成功后抽取 2 张遭遇');
    }
    if (p.location && p.location.id === '04067') {
      if (supply(state, p.inv, 'rope')) E.helpers.log(state, '绳索让你安全通过秘密通道');
      else {
        E.helpers.takeHorror(state, p.inv, 1);
        E.helpers.takeDamage(state, p.inv, 1);
      }
    }
  };
  uw.hooks.enemyNegotiated = (state, p) => {
    if (uwHooks.enemyNegotiated) uwHooks.enemyNegotiated(state, p);
    if (p && p.enemy && /伊塔卡/.test(p.enemy.name)) {
      state.flags.tfaIchtacaLeading = true;
      state.flags.tfaIchtacaReady = true;
      E.helpers.log(state, '伊塔卡同意带路。');
    }
  };
  uw.hooks.enemyDefeated = (state, p) => {
    if (uwHooks.enemyDefeated) uwHooks.enemyDefeated(state, p);
    if (p && p.enemy && /伊塔卡/.test(p.enemy.name)) {
      state.flags.tfaIchtacaFought = true;
      state.flags.tfaIchtacaReady = true;
      E.helpers.log(state, '伊塔卡被击败：亚历山卓接过向导的工作。');
    }
  };
  uw.hooks.playerTurnEnd = (state, p) => {
    const inv = p && p.inv;
    if (!inv) return;
    if (inv.voiceJungle && !inv.exploredThisTurn) {
      E.helpers.takeHorror(state, inv, 1);
      E.helpers.log(state, '丛林之声：本回合没有成功探索，受 1 点恐惧');
    }
    inv.voiceJungle = false;
    inv.lostInWilds = false;
    inv.exploredThisTurn = false;
  };

  // 行动能力失败时，伊塔卡会攻击；引擎的 negotiate 分支已处理。

  /* ---------------- 04054 埃兹特里的末日 The Doom of Eztli ---------------- */

  const DE_ANCIENT = ['04063', '04064', '04065', '04066', '04067'];
  const DE_ALL = ['04060', '04068'].concat(DE_ANCIENT);

  E.defineScenario({
    key: 'oa_04054', scenarioId: '04054',
    chapter: 'The Forgotten Age · 第二章',
    campaign: 'The Forgotten Age',
    name: '埃兹特里的末日', subtitle: 'The Doom of Eztli',
    order: 40002, next: 'oa_04113', xp: 4,
    start: '04060', startLabel: '进入遗迹入口',
    intro: '丛林里的神庙遗迹比笔记记载的更深。你们跨过入口，身后的丛林声突然消失了。',
    how: '官方流程：入口与五处古代遗迹组成探索牌库；第一幕凑 3 线索后把时间石室洗入探索牌库；第二幕在时间石室凑 2 线索，选择一名调查员控制古代遗物，并按毁灭标记把地点排成一条直线；第三幕全队撤回入口，带遗物者撤退走 R1，否则 R3。',
    map: '04060>04063,04064,04065,04066,04067;04063>04064;04064>04065;04065>04066;04066>04067',
    explore: true, resignAt: ['04060'], resignMark: true,
    locations: {
      '04060': {
        symbol: 'yellow', connectionSymbols: ['red', 'green', 'purple', 'blue', 'orange'],
        ability: {
          label: '行动：撤退',
          use() { return { text: '你退回入口，准备离开神庙。' }; }
        }
      },
      '04063': { shroud: 3, clues: 2, symbol: 'red', connectionSymbols: ['yellow', 'green', 'purple', 'blue', 'orange'] },
      '04064': { shroud: 2, clues: 1, victory: 1, symbol: 'green', connectionSymbols: ['yellow', 'red', 'purple', 'blue', 'orange'] },
      '04065': { shroud: 3, clues: 1, victory: 1, symbol: 'purple', connectionSymbols: ['yellow', 'red', 'green', 'blue', 'orange'] },
      '04066': { shroud: 2, clues: 1, symbol: 'blue', connectionSymbols: ['yellow', 'red', 'green', 'purple', 'orange'] },
      '04067': { shroud: 5, clues: 1, victory: 1, symbol: 'orange', connectionSymbols: ['yellow', 'red', 'green', 'purple', 'blue'] },
      '04068': { shroud: 4, clues: 2, victory: 2, symbol: 'red', connectionSymbols: ['yellow', 'green', 'purple', 'blue', 'orange'] }
    },
    setup: [
      { op: 'inPlay', cards: DE_ALL.filter((id) => id !== '04060'), value: false }
    ],
    enemies: Object.assign({}, TFA_COMMON_ENEMIES, {
      tfaHarbinger2: {
        card: '04062', cardId: '04062', name: '瓦卢西亚的预示者', fight: 3, evade: 3, health: 10,
        damage: 2, horror: 2, alert: true, hunter: true, retaliate: true, vengeance: 5,
        traits: '类人. 怪物. 蛇族. 精英',
        text: '警戒。猎手。反击。横置时也能反击。成功攻击/闪避后放 1 资源；达到 2×人数时遁去。'
      }
    }),
    agenda: [
      { id: '04055', doom: 6 },
      { id: '04056', doom: 12, terminal: true, onAdvance: [{ defeatAll: '神庙看守者' }, { lose: '神庙把你们埋在了里面。' }] }
    ],
    act: [
      {
        id: '04057', clues: 3, groupClues: true,
        onAdvance: [
          { addExploration: ['04068'] },
          {
            if: { flag: 'tfaChalk' },
            then: [{ log: '粉笔保存了雕文：本幕移出游戏，不计复仇。' }],
            else: [{ vengeanceAdd: 1 }, { log: '雕文被毁：本幕放入胜利区，获得复仇 1。' }]
          }
        ]
      },
      {
        id: '04058', clues: 2, groupClues: true, enter: '04068',
        onAdvance: [
          { log: '选择位于时间石室的一名调查员控制古代遗物。' },
          { assignRelic: true },
          { flag: 'tfaRelicTaken' },
          { linearizeByDoom: true },
          { log: '所有地点按毁灭标记排成一条直线。' }
        ]
      },
      {
        id: '04059', clues: 0, autoAdvance: { allResigned: true },
        resolutionByFlag: { tfaRelicEscaped: 'R1' },
        resolution: 'R3'
      }
    ],
    encounters: TFA_ENCOUNTERS,
    resolutions: {
      R1: { label: 'R1 · 带着遗物撤离', text: '遗物离开石室后，神庙重新陷入沉睡。你们带着它走出了遗迹。', result: 'win', flags: { tfaRelicEscaped: true } },
      R3: { label: 'R3 · 空手逃出', text: '神庙再次合拢，遗物留在了它原本的地方。', result: 'resign', flags: { tfaRelicLeft: true } }
    },
    winText: '你们带着古代遗物回到了丛林边缘。',
    loseText: '神庙在你们身后彻底闭合。'
  });

  const de = E.SCENARIOS.oa_04054;
  const deHooks = Object.assign({}, de.hooks);
  const deBaseSetup = de.hooks.setup;
  de.hooks.setup = (state, payload, rng) => {
    if (deBaseSetup) deBaseSetup(state, payload, rng);
    state.flags = state.flags || {};
    state.explorationDeck = [];
    DE_ANCIENT.forEach((id) => state.explorationDeck.push({ kind: 'location', id: id }));
    ['04092', '04093', '04094', '04088', '04089'].forEach((key) => state.explorationDeck.push({ kind: 'treachery', key: key }));
    shuffle(state.explorationDeck, rng);
    state.tfaSupplies = state.tfaSupplies || { map: false, chalk: false, water: false, rope: false, torch: false };
    state.flags.tfaChalk = state.flags.tfaChalk || !!(state.tfaSupplies.chalk || state.flags.supply_chalk);
    state.tfaAgentsSetAside = [];
    state.agenda.max = 6 + living(state).length;
    state.storyAssets = state.storyAssets || [];
  };
  de.hooks.agendaAdvanced = (state, payload) => {
    if (deHooks.agendaAdvanced) deHooks.agendaAdvanced(state, payload);
    if (state.agenda.stage === 2) {
      state.agenda.max = 12 + living(state).length;
      // 04055 背面：将放在一边的瓦卢西亚的预示者生成在场上毁灭标记最多的地点。
      if (!state.flags.tfaHarbingerSpawned) {
        const spots = Object.keys(state.locations || {})
          .map((id) => state.locations[id])
          .filter((l) => l && l.inPlay !== false);
        let target = spots.find((l) => l.id === (state.inv && state.inv.location)) || spots[0];
        spots.forEach((l) => {
          if ((Number(l.doom) || 0) > (Number(target && target.doom) || 0)) target = l;
        });
        if (target) {
          E.helpers.spawnEnemy(state, 'tfaHarbinger2', target.id);
          state.flags.tfaHarbingerSpawned = true;
          E.helpers.log(state, '瓦卢西亚的预示者在 ' + target.name + ' 现身（毁灭 ' + (Number(target.doom) || 0) + '）。');
        }
      }
    }
  };
  de.hooks.explore = (state, p) => {
    if (!p || !p.success) return;
    if (p.location && p.location.id === '04065') {
      E.helpers.drawEncounter(state, Math.random, p.inv);
      E.helpers.drawEncounter(state, Math.random, p.inv);
    }
    if (p.location && p.location.id === '04067') {
      if (!supply(state, p.inv, 'rope')) {
        E.helpers.takeHorror(state, p.inv, 1);
        E.helpers.takeDamage(state, p.inv, 1);
      }
    }
  };
  de.hooks.investigate = (state, p) => {
    if (deHooks.investigate) deHooks.investigate(state, p);
    if (!p || !p.location) return;
    if (p.location.id === '04064') {
      const success = !!p.success;
      const by = Number((state.lastTest || {}).by) || 0;
      if (!success || by < 2) {
        state.locations['04064'].doom = (Number(state.locations['04064'].doom) || 0) + 1;
        E.helpers.log(state, '华美石室：检定失败或未超过难度 2 点，1 线索翻为毁灭');
      }
    }
  };
  de.hooks.roundEnd = (state) => {
    if (deHooks.roundEnd) deHooks.roundEnd(state);
    const hall = state.locations['04063'];
    if (hall && hall.inPlay !== false && (Number(hall.clues) || 0) > 0) {
      hall.clues -= 1;
      hall.doom = (Number(hall.doom) || 0) + 1;
      E.helpers.log(state, '古代石厅：轮末 1 线索翻为毁灭');
    }
    if (state.flags.tfaDeepDark) state.flags.tfaDeepDark = false;
  };
  de.hooks.playerTurnEnd = (state, p) => {
    if (deHooks.playerTurnEnd) deHooks.playerTurnEnd(state, p);
    if (p && p.inv) p.inv.exploredThisTurn = false;
    if (p && p.inv && p.inv.entombed) {
      p.inv.entombed = false;
      E.helpers.log(state, '你挣脱了墓室');
    }
  };
  de.resignGuard = (state, inv) => state.act.stage >= 3 && inv.location === '04060';
  de.resignGuardText = '第三幕才能从遗迹入口撤退。';
  de.resignResolution = (state) => {
    const inv = state.inv && state.inv.location === '04060' ? state.inv : living(state).find((p) => p.location === '04060');
    if (inv) inv.resigned = true;
    state.flags.tfaRelicEscaped = !!(state.flags.tfaRelicTaken && inv && inv.relic);
    return null;
  };

  // 第三幕撤退：入口行动标记为已撤退；若遗物在撤退者身上则 R1，否则 R3。
  de.hooks.actAdvanced = (state, payload) => {
    if (deHooks.actAdvanced) deHooks.actAdvanced(state, payload);
    if (state.act.stage >= 3) {
      const owner = (state.players || []).find((p) => p.relic && !p.defeated);
      if (owner && owner.resigned) state.flags.tfaRelicEscaped = true;
    }
  };
  /* ------------------------------------------------------------------
   * 04113《命运之线》Threads of Fate
   * 三个场景牌库同时在场上；玩家可以自由切换追查。
   * ------------------------------------------------------------------ */
  const tfABMain = [
    { id: '04117a', clues: 1, groupClues: true, groupAt: 'tf_miskatonic', label: 'a/b · 遗物不见了！' },
    { id: '04119', clues: 2, groupClues: true, groupAt: 'tf_exhibit', enter: 'tf_exhibit', label: 'a/b · 来到展厅' },
    { id: '04123', clues: 0, autoAdvance: { custom: (st) => relicLocationEmpty(st) }, label: 'a/b · 寻找遗物' }
  ];
  const tfABHarlan = [
    { id: '04118a', clues: 2, groupClues: true, groupAt: 'tf_miskatonic', label: 'a/b · 哈伦遇险！' },
    { id: '04121', clues: 0, autoAdvance: { flag: 'tfaHarlanReady' }, label: 'a/b · 哈伦的诅咒' },
    { id: '04123', clues: 0, autoAdvance: { custom: (st) => relicLocationEmpty(st) }, label: 'a/b · 寻找遗物' }
  ];
  const tfCDPolice = [
    { id: '04126a', clues: 1, groupClues: true, groupAt: 'tf_easttown', label: 'c/d · 失踪人口' },
    { id: '04127', clues: 2, groupClues: true, groupAt: 'tf_police', enter: 'tf_police', label: 'c/d · 来到警局' },
    { id: '04132', clues: 0, autoAdvance: { custom: (st) => !(st.enemies || []).some((e) => e.alejandro && e.health > 0) }, label: 'c/d · 亚历山卓遇险' }
  ];
  const tfCDOwn = [
    { id: '04125a', clues: 1, groupClues: true, groupAt: 'tf_easttown', label: 'c/d · 寻找亚历山卓' },
    { id: '04129', clues: 0, autoAdvance: { flag: 'tfaHenryReady' }, label: 'c/d · 上头有人' },
    { id: '04131', clues: 0, autoAdvance: { custom: (st) => alejandroLocationEmpty(st) }, label: 'c/d · 亚历山卓被关押' }
  ];
  const tfEFGuardian = [
    { id: '04134a', clues: 1, groupClues: true, groupAt: 'tf_northside', label: 'e/f · 守卫者追根究底' },
    { id: '04138', clues: 0, autoAdvance: { flag: 'tfaMariaReady' }, label: 'e/f · 古怪遗物' },
    { id: '04139', clues: 0, autoAdvance: { custom: (st) => (Number(st.locations.tf_downtown.clues) || 0) <= 0 && (Number(st.locations.tf_rivertown.clues) || 0) <= 0 }, label: 'e/f · 怪事丛生' }
  ];
  const tfEFGuardianBlank = [
    { id: '04134a', clues: 1, groupClues: true, groupAt: 'tf_northside', label: 'e/f · 守卫者追根究底' },
    { id: '04137a', clues: 0, autoAdvance: { flag: 'tfaMariaReady' }, label: 'e/f · 古怪遗物' },
    { id: '04139', clues: 0, autoAdvance: { custom: (st) => (Number(st.locations.tf_downtown.clues) || 0) <= 0 && (Number(st.locations.tf_rivertown.clues) || 0) <= 0 }, label: 'e/f · 怪事丛生' }
  ];
  const tfEFTrial = [
    { id: '04133a', clues: 2, groupClues: true, groupAt: 'tf_rivertown', label: 'e/f · 女猎手的苦旅' },
    { id: '04135', clues: 2, groupClues: true, groupAt: 'tf_blackcave', enter: 'tf_blackcave', label: 'e/f · 漆黑的洞穴' },
    { id: '04140', clues: 0, autoAdvance: { custom: (st) => !(st.enemies || []).some((e) => e.preyOfIchtaca && e.health > 0) }, label: 'e/f · 兄弟会暴露' }
  ];
  const tfEFTrialBlank = [
    { id: '04133a', clues: 2, groupClues: true, groupAt: 'tf_rivertown', label: 'e/f · 女猎手的苦旅' },
    { id: '04136', clues: 2, groupClues: true, groupAt: 'tf_blackcave', enter: 'tf_blackcave', label: 'e/f · 漆黑的洞穴' },
    { id: '04140', clues: 0, autoAdvance: { custom: (st) => !(st.enemies || []).some((e) => e.preyOfIchtaca && e.health > 0) }, label: 'e/f · 兄弟会暴露' }
  ];
  const tfABExhibitCultist = [
    { id: '04117a', clues: 1, groupClues: true, groupAt: 'tf_miskatonic', label: 'a/b · 遗物不见了！' },
    { id: '04120', clues: 2, groupClues: true, groupAt: 'tf_exhibit', enter: 'tf_exhibit', label: 'a/b · 来到展厅' },
    { id: '04124', clues: 0, autoAdvance: { custom: (st) => !(st.enemies || []).some((e) => e.relic && e.health > 0) }, label: 'a/b · 夺回遗物' }
  ];
  const tfABHarlanBlank = [
    { id: '04118a', clues: 2, groupClues: true, groupAt: 'tf_miskatonic', label: 'a/b · 哈伦遇险！' },
    { id: '04122', clues: 0, autoAdvance: { flag: 'tfaHarlanReady' }, label: 'a/b · 哈伦的诅咒' },
    { id: '04124', clues: 0, autoAdvance: { custom: (st) => !(st.enemies || []).some((e) => e.relic && e.health > 0) }, label: 'a/b · 夺回遗物' }
  ];
  const tfCDPoliceBlank = [
    { id: '04126a', clues: 1, groupClues: true, groupAt: 'tf_easttown', label: 'c/d · 失踪人口' },
    { id: '04128a', clues: 2, groupClues: true, groupAt: 'tf_police', enter: 'tf_police', label: 'c/d · 来到警局' },
    { id: '04132', clues: 0, autoAdvance: { custom: (st) => !(st.enemies || []).some((e) => e.alejandro && e.health > 0) }, label: 'c/d · 亚历山卓遇险' }
  ];
  const tfCDOwnBlank = [
    { id: '04125a', clues: 1, groupClues: true, groupAt: 'tf_easttown', label: 'c/d · 寻找亚历山卓' },
    { id: '04130a', clues: 0, autoAdvance: { flag: 'tfaHenryReady' }, label: 'c/d · 上头有人' },
    { id: '04131', clues: 0, autoAdvance: { custom: (st) => alejandroLocationEmpty(st) }, label: 'c/d · 亚历山卓被关押' }
  ];

  const tf = E.defineScenario({
    key: 'oa_04113', scenarioId: '04113', chapter: 'The Forgotten Age · 第三章 · 命运之线',
    name: '命运之线', englishName: 'Threads of Fate', order: 3,
    campaign: 'The Forgotten Age', fidelity: 'manual', xp: 4, next: 'oa_04161',
    start: 'tf_rivertown', startLabel: '进入河岸城',
    map: 'tf_rivertown>tf_downtown,tf_easttown,tf_miskatonic;tf_downtown>tf_velma,tf_curiositie,tf_northside,tf_townhall;tf_easttown>tf_velma,tf_police;tf_miskatonic>tf_exhibit,tf_curiositie;tf_northside>tf_townhall,tf_blackcave',
    locations: {
      tf_rivertown: { cardId: '01125', name: '河岸城', shroud: 1, clues: 1, x: 50, y: 82, inPlay: true, traits: '阿卡姆. 中心' },
      tf_downtown: { cardId: '01130', name: '商业区', shroud: 3, clues: 1, x: 30, y: 62, inPlay: true, traits: '阿卡姆' },
      tf_easttown: { cardId: '01132', name: '东城区', shroud: 2, clues: 1, x: 72, y: 62, inPlay: true, traits: '阿卡姆' },
      tf_miskatonic: { cardId: '01129', name: '米斯卡塔尼克大学', shroud: 4, clues: 2, x: 27, y: 34, inPlay: true, traits: '阿卡姆' },
      tf_northside: { cardId: '01134', name: '北区', shroud: 3, clues: 2, x: 52, y: 22, inPlay: true, traits: '阿卡姆' },
      tf_velma: { cardId: '04141', name: '维尔玛小餐馆', shroud: 2, clues: 0, x: 12, y: 50, inPlay: true, traits: '阿卡姆',
        ability: { label: '打听消息', cost: 3, once: 'tfVelmaUsed', text: '从供应堆获得 2 个线索。', ops: [{ clue: 2, fromPool: true }] } },
      tf_curiositie: { cardId: '04142', name: '珍品店', shroud: 2, clues: 2, x: 45, y: 48, inPlay: true, traits: '阿卡姆' },
      tf_exhibit: { cardId: '04117b', name: '埃兹特里展厅', shroud: 3, clues: 2, x: 10, y: 28, inPlay: false, traits: '米斯卡塔尼克. 展览' },
      tf_police: { cardId: '04126b', name: '阿卡姆警察局', shroud: 3, clues: 2, x: 82, y: 44, inPlay: false, traits: '阿卡姆' },
      tf_townhall: { cardId: '04143', name: '市政厅', shroud: 4, clues: 1, x: 52, y: 8, inPlay: false, traits: '阿卡姆' },
      tf_tracks: { cardId: '04128b', name: '火车轨道', shroud: 3, clues: 1, x: 84, y: 14, inPlay: false, traits: '阿卡姆' },
      tf_blackcave: { cardId: '04133b', name: '幽暗洞穴', shroud: 3, clues: 2, x: 18, y: 8, inPlay: false, traits: '洞穴' }
    },
    enemies: {
      tfHarlan: { card: '04122b', name: '哈伦·恩斯通', fight: 4, evade: 3, health: 2, damage: 1, horror: 1, bystander: true, elite: true, unique: true,
        actionAbility: { type: 'negotiate', stat: 'will', difficulty: 4, clue: 1, needPerInvestigator: true, flag: 'tfaHarlanReady' }, traits: '人形. 诅咒萦绕. 精英' },
      tfHenry: { card: '04130b', name: '亨利·德沃', fight: 4, evade: 2, health: 3, damage: 1, horror: 1, bystander: true, elite: true, retaliate: true,
        actionAbility: { type: 'negotiate', stat: 'int', difficulty: 3, clue: 1, needPerInvestigator: true, flag: 'tfaHenryReady', cost: 1 }, traits: '人形. 同谋. 精英' },
      tfMaria: { card: '04137b', name: '玛利亚·德西瓦', fight: 3, evade: 2, health: 4, damage: 1, horror: 1, bystander: true, elite: true, retaliate: true,
        actionAbility: { type: 'negotiate', stat: 'int', difficulty: 3, clue: 1, needPerInvestigator: true, flag: 'tfaMariaReady', cost: 1 }, traits: '人形. 同谋. 精英' },
      tfNightgaunt: { card: '01172', name: '狩猎中的夜魇', fight: 3, evade: 1, health: 4, damage: 1, horror: 1, hunter: true, monster: true, doubleEvadePenalty: true, traits: '怪物. 夜魇' },
      tfCultist: { card: '04095', name: '兄弟会异教徒', fight: 2, evade: 2, health: 3, damage: 1, horror: 1, hunter: true, cultist: true, doomStatBonus: true, doomOnAttack: true, traits: '人形. 邪教徒' },
      tfAcolyte: { card: '01169', name: '祭司', fight: 3, evade: 2, health: 1, damage: 1, horror: 0, cultist: true, doom: 1, traits: '人形. 邪教徒' },
      tfWizard: { card: '01170', name: '密会巫师', fight: 4, evade: 2, health: 3, damage: 1, horror: 0, cultist: true, retaliate: true, doomOnSelfAtMythosEnd: true, traits: '人形. 邪教徒' }
    },
    act: tfABMain,
    actTracks: [
      { key: 'ab', label: 'a/b · 遗物', short: '遗物', act: tfABMain },
      { key: 'cd', label: 'c/d · 亚历山卓', short: '亚历山卓', act: tfCDPolice },
      { key: 'ef', label: 'e/f · 伊塔卡', short: '伊塔卡', act: tfEFGuardian },
      /* 官方同名牌的其余背面分支，保留完整卡面与可执行路径。 */
      { key: 'ab_harlan', label: 'a/b · 哈伦（珍品店）', short: '哈伦', act: tfABHarlan },
      { key: 'ab_cultist', label: 'a/b · 遗物（教徒）', short: '遗物Ⅱ', act: tfABExhibitCultist },
      { key: 'ab_harlan_blank', label: 'a/b · 哈伦（无字背面）', short: '哈伦Ⅱ', act: tfABHarlanBlank },
      { key: 'cd_own', label: 'c/d · 自行寻找', short: '自行', act: tfCDOwn },
      { key: 'cd_police_blank', label: 'c/d · 报警（无字背面）', short: '报警Ⅱ', act: tfCDPoliceBlank },
      { key: 'cd_own_blank', label: 'c/d · 自行（无字背面）', short: '自行Ⅱ', act: tfCDOwnBlank },
      { key: 'ef_guardian_blank', label: 'e/f · 守卫者（无字背面）', short: '守卫Ⅱ', act: tfEFGuardianBlank },
      { key: 'ef_trial', label: 'e/f · 女猎手（洞穴）', short: '女猎', act: tfEFTrial },
      { key: 'ef_trial_blank', label: 'e/f · 女猎手（无字背面）', short: '女猎Ⅱ', act: tfEFTrialBlank }
    ],
    agenda: [
      { id: '04114', doom: 6, label: '议程 1 · 三种命运', frontText: '三个任务摆在你们面前，而线索冷却的时间有限。先查哪一个？', backText: '将遭遇弃牌堆洗回遭遇牌库。' },
      { id: '04115', doom: 6, label: '议程 2 · 幕后', backText: '将遭遇弃牌堆洗回遭遇牌库。' },
      { id: '04116', doom: 6, label: '议程 3 · 暗藏纠葛', terminal: true, backText: '幸存的每位调查员被击败并承受 1 点精神创伤。' }
    ],
    canResign: true, resignMark: true, resignResolution: 'R1',
    resolutions: {
      R1: { result: 'win', text: '你带着已经查到的线索撤出阿卡姆。三条命运仍未完全交汇，但至少你保住了自己。', xp: 4 }
    },
    encounters: [
      /* 官方六套：命运之线、Pnakotic Brotherhood、午夜假面(仅5诡计+5地点)、上锁的门、夜魇、黑暗教派。 */
      { id: '04144', effect: 'tfSecretKept', quantity: 3 },
      { id: '04145', effect: 'tfNobodysHome', quantity: 2 },
      { id: '04146', effect: 'tfConspiracy', quantity: 2 },
      { id: '04094', effect: 'tfPitchBlack', quantity: 3 },
      { key: 'tfCultist', id: '04095', quantity: 2 },
      { id: '04096', effect: 'tfShadowed', quantity: 2 },
      { id: '04097', effect: 'tfWordsOfPower', quantity: 2 },
      { id: '01135', effect: 'tfHuntingShadow', quantity: 3 },
      { id: '01136', effect: 'tfFalseLead', quantity: 2 },
      { key: 'tfAcolyte', id: '01169', quantity: 3 },
      { key: 'tfWizard', id: '01170', quantity: 1 },
      { id: '01171', effect: 'tfMysteriousChanting', quantity: 2 },
      { key: 'tfNightgaunt', id: '01172', quantity: 2 },
      { id: '01173', effect: 'tfOnWings', quantity: 2 },
      { id: '01174', effect: 'tfLockedDoor', quantity: 2 }
    ],
    how: '三个场景牌库同时在场上，可任意切换；先推进哪个由你决定。'
  });
  const tfHooks = Object.assign({}, tf.hooks);
  tf.encounterSurge = (state, inv, card) => {
    const list = state.flags.tfaDestinationsList || [];
    if (!list.length || !list.includes(inv.location)) return false;
    const facts = (window.ArkhamScenarioCards || {}).cards || {};
    if ((facts[card.id] || {}).type !== 'treachery') return false;
    const key = 'tfaSurge_' + inv.id + '_' + state.round;
    if (state.flags[key]) return false;
    state.flags[key] = true;
    return true;
  };

  /* 遭遇：密不可泄按已完成场景牌库数加强。 */
  E.registerEncounterEffect('tfSecretKept', (state, card, rng, inv) => {
    if (!inv) return;
    const done = (state.actDecks || []).filter((t) => t.done).length;
    E.helpers.runTestThen(state, 'will', 3 + done, rng, { inv }, (ok) => {
    if (ok) return;
    E.helpers.takeDamage(state, inv, 1 + done);
    if (state.phase !== 'ended') E.helpers.takeHorror(state, inv, 1 + done);
    });
  });
  /* 遭遇：鲜血阴谋让当前议程阈值 -1；谈判由异教徒行动处理。 */
  E.registerEncounterEffect('tfConspiracy', (state) => {
    state.flags.tfaConspiracy = true;
    state.agenda.max = Math.max(1, (Number(state.agenda.max) || 0) - 1);
    (state.enemies || []).forEach((e) => {
      if (e.cultist && !e.actionAbility) {
        e.actionAbility = { type: 'removeConspiracy', stat: 'will', difficulty: 4, label: '谈判 · 弃掉鲜血阴谋' };
      }
    });
    E.helpers.log(state, '鲜血阴谋：当前议程毁灭阈值 -1');
  });
  /* 遭遇：屋中无人附着地点；无线索时涌动，否则调查多花 1 行动。 */
  E.registerEncounterEffect('tfNobodysHome', (state, card, rng, inv) => {
    if (!inv) return;
    const loc = state.locations[inv.location];
    if (!loc) return;
    if ((Number(loc.clues) || 0) <= 0) {
      E.helpers.log(state, '屋中无人：所在地点没有线索，涌动。');
      E.helpers.drawEncounter(state, rng, inv);
      return;
    }
    loc.nobodysHome = true;
    loc.investigateCost = (Number(loc.investigateCost) || 1) + 1;
    E.helpers.log(state, '屋中无人附着在' + loc.name + '（调查多花 1 行动）。');
  });

  /* 遭遇：一片漆黑。每轮每位调查员在同一地点最多发现 1 个线索；轮末弃 1 张。 */
  E.registerEncounterEffect('tfPitchBlack', (state) => {
    state.flags.tfaPitchBlack = (Number(state.flags.tfaPitchBlack) || 0) + 1;
    E.helpers.log(state, '一片漆黑笼罩阿卡姆：每轮同一地点最多发现 1 个线索。');
  });
  /* 遭遇：阴影笼罩。无教徒时恐惧并涌动；有教徒时给最近教徒 1 毁灭并意志检定。 */
  E.registerEncounterEffect('tfShadowed', (state, card, rng, inv) => {
    if (!inv) return;
    const cultists = (state.enemies || []).filter((e) => e.cultist && e.health > 0);
    if (!cultists.length) {
      E.helpers.takeHorror(state, inv, 1);
      E.helpers.log(state, '阴影笼罩：场上没有异教徒，涌动。');
      E.helpers.drawEncounter(state, rng, inv);
      return;
    }
    const target = nearestCultist(state, inv.location);
    if (!target) return;
    target.doom = (Number(target.doom) || 0) + 1;
    const fight = (Number(target.fight) || 0) + (target.doomStatBonus ? (Number(target.doom) || 0) : 0);
    E.helpers.log(state, '阴影笼罩：' + target.name + ' 获得 1 毁灭，意志检定难度 ' + fight + '。');
    E.helpers.runTestThen(state, 'will', fight, rng, { inv }, (ok) => {
    if (!ok) E.helpers.takeHorror(state, inv, 2);
    });
  });
  /* 遭遇：力量真言。进入威胁区；有毁灭敌人的地点不能调查、不能伤害该敌人；2 行动弃掉。 */
  E.registerEncounterEffect('tfWordsOfPower', (state, card, rng, inv) => {
    if (!inv) return;
    inv.threats = inv.threats || [];
    if (inv.threats.some((t) => t.cardId === '04097')) {
      E.helpers.log(state, '力量真言已在威胁区。');
      return;
    }
    state.threatSeq = (Number(state.threatSeq) || 0) + 1;
    inv.threats.push({
      id: state.threatSeq,
      cardId: '04097',
      name: '力量真言',
      type: 'discardActions',
      cost: 2,
      actionLabel: '2 行动弃掉'
    });
    E.helpers.log(state, '力量真言进入 ' + inv.name + ' 的威胁区。');
  });
  /* 遭遇：追猎鬼影。险境，花费 1 线索或受到 2 伤害。 */
  E.registerEncounterEffect('tfHuntingShadow', (state, card, rng, inv) => {
    if (!inv) return;
    if ((Number(inv.clues) || 0) <= 0) {
      E.helpers.log(state, '追猎鬼影：没有线索可花，只能承受 2 点伤害。');
      E.helpers.takeDamage(state, inv, 2);
      return;
    }
    state.pendingChoice = {
      id: 'tfa_hunting_shadow',
      inv: inv.id,
      invName: inv.name,
      title: '追猎鬼影',
      text: '险境。你必须选择一项。',
      options: [
        { key: 'clue', label: '花费 1 个线索' },
        { key: 'damage', label: '受到 2 点伤害' }
      ]
    };
  });
  /* 遭遇：错误指示。无线索涌动；有线索则智力(4)，每差 1 点放 1 个线索到地点。 */
  E.registerEncounterEffect('tfFalseLead', (state, card, rng, inv) => {
    if (!inv) return;
    if ((Number(inv.clues) || 0) <= 0) {
      E.helpers.log(state, '错误指示：你没有线索，涌动。');
      E.helpers.drawEncounter(state, rng, inv);
      return;
    }
    E.helpers.runTestThen(state, 'int', 4, rng, { inv }, (ok) => {
    if (!ok) {
      const by = Math.min(Number(inv.clues) || 0, Number(state.lastTest && state.lastTest.by) || 1);
      inv.clues -= by;
      const loc = state.locations[inv.location];
      if (loc) loc.clues = (Number(loc.clues) || 0) + by;
      E.helpers.log(state, '错误指示：' + by + ' 个线索被放回' + (loc ? loc.name : '所在地点') + '。');
    }
    });
  });
  /* 遭遇：神秘咏唱。最近异教徒 +2 毁灭；没有异教徒则从遭遇牌库/弃牌堆找异教徒入场。 */
  E.registerEncounterEffect('tfMysteriousChanting', (state, card, rng, inv) => {
    if (!inv) return;
    const target = nearestCultist(state, inv.location);
    if (target) {
      target.doom = (Number(target.doom) || 0) + 2;
      E.helpers.log(state, '神秘咏唱：' + target.name + ' 获得 2 毁灭。');
      return;
    }
    const map = { '04095': 'tfCultist', '01169': 'tfAcolyte', '01170': 'tfWizard' };
    const piles = [state.encounter.deck || [], state.encounter.discard || []];
    let found = null;
    piles.forEach((pile) => {
      if (found) return;
      const i = pile.findIndex((c) => map[c.key] || map[c.id]);
      if (i >= 0) found = pile.splice(i, 1)[0];
    });
    if (found) {
      const key = map[found.key] || map[found.id];
      E.helpers.spawnEnemy(state, key, farthestLocation(state));
      E.helpers.log(state, '神秘咏唱：从遭遇牌库找出' + found.name + '并生成。');
    } else {
      E.helpers.log(state, '神秘咏唱：遭遇牌库和弃牌堆里都没有异教徒。');
    }
  });
  /* 遭遇：乘着黑暗之翼。敏捷(4)，失败受伤受恐；随后与所有非夜魇敌人解除交战并移动到中心地点。 */
  E.registerEncounterEffect('tfOnWings', (state, card, rng, inv) => {
    if (!inv) return;
    E.helpers.runTestThen(state, 'agility', 4, rng, { inv }, (ok) => {
      if (ok) return;
      E.helpers.takeDamage(state, inv, 1);
      if (state.phase !== 'ended') E.helpers.takeHorror(state, inv, 1);
    });
    (state.enemies || []).forEach((e) => {
      if (e.health <= 0 || !e.engaged) return;
      if (e.traits && e.traits.indexOf('夜魇') >= 0) return;
      e.engaged = false;
      if (e.engagedWith) e.engagedWith = e.engagedWith.filter((id) => id !== inv.id);
    });
    const central = Object.keys(state.locations).find((id) => state.locations[id].inPlay !== false && (state.locations[id].traits || '').indexOf('中心') >= 0) || 'tf_rivertown';
    inv.location = central;
    E.helpers.log(state, '乘着黑暗之翼：你被带到' + state.locations[central].name + '。');
  });
  /* 遭遇：上锁的门。附属到线索最多且未上锁的地点；不能调查；战斗/敏捷(4)破门。 */
  function attachLockedDoor(state, locId) {
    const loc = state.locations[locId];
    if (!loc) return;
    loc.lockedDoor = true;
    loc.noInvestigate = true;
    E.helpers.log(state, '上锁的门附着在' + loc.name + '（不能调查；战斗或敏捷(4)破门）。');
  }
  E.registerEncounterEffect('tfLockedDoor', (state) => {
    const locs = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false && !state.locations[id].lockedDoor);
    if (!locs.length) {
      E.helpers.log(state, '上锁的门：没有可附属的地点，弃掉。');
      return;
    }
    const most = Math.max.apply(null, locs.map((id) => Number(state.locations[id].clues) || 0));
    const candidates = locs.filter((id) => (Number(state.locations[id].clues) || 0) === most);
    if (candidates.length > 1) {
      state.pendingChoice = {
        id: 'tfa_locked_door',
        title: '上锁的门',
        text: '选择线索最多且未上锁的地点来附属上锁的门。',
        options: candidates.map((id) => ({ key: id, label: state.locations[id].name }))
      };
      return;
    }
    attachLockedDoor(state, candidates[0]);
  });

  /* 设置：三个牌库、地点、剧情资产与 a/b、c/d、e/f 分支。 */
  tf.hooks.setup = (state, rng) => {
    if (tfHooks.setup) tfHooks.setup(state, rng);
    ['tf_rivertown', 'tf_downtown', 'tf_easttown', 'tf_miskatonic', 'tf_northside', 'tf_velma', 'tf_curiositie']
      .forEach((id) => { if (state.locations[id]) { state.locations[id].inPlay = true; state.locations[id].revealed = true; } });
    ['tf_exhibit', 'tf_police', 'tf_townhall', 'tf_tracks', 'tf_blackcave']
      .forEach((id) => { if (state.locations[id]) state.locations[id].inPlay = false; });
    if (state.locations.tf_rivertown) state.locations.tf_rivertown.inPlay = true;

    const harlan = !!(state.flags.tfaRelicHarlan);
    const efTrial = !!state.flags.tfaIchtacaFought;
    const abDefs = harlan ? tfABHarlan : tfABMain;
    const efDefs = efTrial ? tfEFTrial : tfEFGuardian;
    const n = living(state).length || 1;
    const mk = (key, label, short, defs) => ({
      key: key, label: label, short: short, defs: defs,
      act: E.helpers.actState(defs[0], n), done: false
    });
    state.actDecks = [
      mk('ab', 'a/b · 遗物', '遗物', abDefs),
      mk('cd', 'c/d · 亚历山卓', '亚历山卓', tfCDPolice),
      mk('ef', 'e/f · 伊塔卡', '伊塔卡', efDefs)
    ];
    state.activeAct = 'ab';
    state.actDefs = abDefs;
    state.act = Object.assign({}, state.actDecks[0].act);
    state.flags.tfaRelicHarlan = harlan;
    state.flags.tfaIchtacaFought = efTrial;

    // 剧情资产放在一边；实际需要时以带线索的“旁人”形式入场。
    state.storyAssets = state.storyAssets || [];
    if (!state.storyAssets.some((a) => a.key === 'tfaRelic')) {
      state.storyAssets.push({ key: 'tfaRelic', name: '古代遗物', location: 'setAside' });
    }
    if (!state.storyAssets.some((a) => a.key === 'tfaAlejandro')) {
      state.storyAssets.push({ key: 'tfaAlejandro', name: '亚历山卓·维拉', location: 'setAside' });
    }
    if (!state.storyAssets.some((a) => a.key === 'tfaIchtaca')) {
      state.storyAssets.push({ key: 'tfaIchtaca', name: '伊塔卡（失落的守卫者）', location: 'setAside' });
    }
    if (harlan && !(state.enemies || []).some((e) => e.key === 'tfHarlan')) {
      E.helpers.spawnEnemy(state, 'tfHarlan', 'tf_easttown');
    }
    // c/d 的路线由玩家在开局选择；默认报警。
    state.pendingChoice = {
      id: 'tfa_cd_choice',
      title: '如何寻找亚历山卓？',
      text: '报警会得到警察局的帮助；自行寻找则会去问亨利·德沃。',
      options: [
        { key: 'police', label: '报警 · 前往警察局' },
        { key: 'own', label: '自行寻找 · 去维尔玛小餐馆' }
      ]
    };
  };

  tf.hooks.choiceResolved = (state, payload) => {
    if (payload.id === 'tfa_hunting_shadow') {
      const inv = (state.players || []).find((p) => p.id === payload.invId) || state.inv;
      if (!inv) return;
      if (payload.choice === 'clue' && (Number(inv.clues) || 0) >= 1) {
        inv.clues -= 1;
        E.helpers.log(state, '追猎鬼影：' + inv.name + ' 花费 1 个线索。');
      } else {
        E.helpers.takeDamage(state, inv, 2);
        E.helpers.log(state, '追猎鬼影：' + inv.name + ' 承受 2 点伤害。');
      }
      return;
    }
    if (payload.id === 'tfa_locked_door') {
      attachLockedDoor(state, payload.choice);
      return;
    }
    if (payload.id !== 'tfa_cd_choice') return;
    const own = payload.choice === 'own';
    const tr = (state.actDecks || []).find((t) => t.key === 'cd');
    if (!tr || tr.done) return;
    tr.defs = own ? tfCDOwn : tfCDPolice;
    const n = living(state).length || 1;
    tr.act = E.helpers.actState(tr.defs[0], n);
    if (state.activeAct === 'cd') {
      state.actDefs = tr.defs;
      state.act = Object.assign({}, tr.act);
    }
    state.flags.tfaCDOwn = own;
    if (own && !(state.enemies || []).some((e) => e.key === 'tfHenry')) {
      E.helpers.spawnEnemy(state, 'tfHenry', 'tf_velma');
    }
    E.helpers.log(state, own ? '你决定自行寻找亚历山卓。' : '你决定向阿卡姆警察局求助。');
  };

  /* 一片漆黑：每轮每位调查员在同一地点最多发现 1 个线索。 */
  tf.investigateBlocked = (state, inv, loc) => {
    if ((inv.threats || []).some((t) => t.cardId === '04097')
      && (state.enemies || []).some((e) => e.location === loc.id && e.health > 0 && (Number(e.doom) || 0) > 0)) {
      return '力量真言：所在地点有带毁灭的敌人，你不能发现线索';
    }
    if ((Number(state.flags.tfaPitchBlack) || 0) <= 0) return null;
    const key = 'tfaDarkClue_' + inv.id + '_' + loc.id + '_' + state.round;
    if (state.flags[key]) return '一片漆黑：本轮这里已经发现过线索，不能再发现';
    return null;
  };
  tf.hooks.discoverClue = (state, payload) => {
    if ((Number(state.flags.tfaPitchBlack) || 0) <= 0) return;
    const inv = payload.inv || state.inv;
    const loc = payload.location;
    if (!inv || !loc) return;
    state.flags['tfaDarkClue_' + inv.id + '_' + loc.id + '_' + state.round] = true;
  };
  /* 力量真言：所在地点有带毁灭的敌人时，不能伤害该敌人。 */
  tf.damageBlocked = () => null;
  tf.damageZeroed = (state, inv, e) => {
    if (!e || e.location !== inv.location) return false;
    if ((Number(e.doom) || 0) <= 0) return false;
    return (inv.threats || []).some((t) => t.cardId === '04097');
  };

  tf.hooks.actAdvanced = (state, payload) => {
    if (tfHooks.actAdvanced) tfHooks.actAdvanced(state, payload);
    const tr = (state.actDecks || []).find((t) => t.key === state.activeAct);
    if (!tr) return;
    const st = state.act.stage;

    if (tr.key === 'ab') {
      if (st === 2) {
        const ex = state.locations.tf_exhibit;
        if (ex) { ex.inPlay = true; ex.revealed = true; }
        if (!state.flags.tfaTownHallExtraClue && (state.actDecks || []).length >= 2) {
          const th = state.locations.tf_townhall;
          if (th) {
            th.clues = (Number(th.clues) || 0) + (living(state).length || 1);
            state.flags.tfaTownHallExtraClue = true;
          }
        }
        if (state.act.cardId === '04120') {
          const cult = E.helpers.spawnEnemy(state, 'tfCultist', farthestLocation(state));
          if (cult) {
            (state.enemies || []).filter((e) => e.key === 'tfCultist').forEach((e) => { e.health = e.maxHealth; });
            state.flags.tfaAbCultist = cult.id;
            if ((state.actDecks || []).length <= 2) cult.doom = (Number(cult.doom) || 0) + 1;
            E.helpers.log(state, '兄弟会异教徒抢走了古代遗物。');
          }
        }
        if (state.flags.tfaRelicHarlan) {
          // 哈伦被诅咒：第二幕的线索在哈伦身上。
          const e = (state.enemies || []).find((x) => x.key === 'tfHarlan');
          if (e) e.actionAbilityDisabled = false;
        }
        if (state.act.cardId === '04122') {
          const e = (state.enemies || []).find((x) => x.key === 'tfHarlan');
          if (e) {
            e.bystander = false;
            e.retaliate = true;
            e.name = '哈伦·恩斯通（诅咒）';
            state.flags.tfaHarlanCurse = true;
          }
        }
      }
      if (st === 3) {
        const cult = state.flags.tfaAbCultist && (state.enemies || []).find((e) => e.id === state.flags.tfaAbCultist && e.health > 0);
        if (state.flags.tfaAbCultist && cult) {
          attachRelicToEnemy(state, cult);
        } else if (state.flags.tfaRelicHarlan && !state.flags.tfaHarlanCurse) {
          attachRelicToLocation(state, 'tf_curiositie');
          const priests = (living(state).length || 1) >= 3 ? 2 : 1;
          for (let i = 0; i < priests; i++) {
            const p = E.helpers.spawnEnemy(state, 'tfAcolyte', 'tf_curiositie');
            if (p) p.name = '祭司';
          }
          E.helpers.log(state, '古代遗物被送到珍品店，祭司已在那里等候。');
        } else if (state.flags.tfaRelicHarlan && state.flags.tfaHarlanCurse) {
          const e = (state.enemies || []).find((x) => x.key === 'tfHarlan');
          if (e) attachRelicToEnemy(state, e);
        } else {
          attachRelicToLocation(state, 'tf_townhall');
        }
      }
      if (state.flags.tfaCDOwn && st === 3) {
        const th = state.locations.tf_townhall;
        if (th) { th.inPlay = true; th.revealed = true; }
      }
    }

    if (tr.key === 'cd') {
      if (st === 2 && !state.flags.tfaCDOwn) {
        const po = state.locations.tf_police;
        if (po) { po.inPlay = true; po.revealed = true; }
      }
      if (st === 3) {
        if (state.flags.tfaCDOwn) {
          const th = state.locations.tf_townhall;
          if (th) { th.inPlay = true; th.revealed = true; }
          attachAlejandroToLocation(state, 'tf_townhall');
        } else {
          const gaunt = E.helpers.spawnEnemy(state, 'tfNightgaunt', farthestLocation(state));
          if (gaunt) {
            attachAlejandroToEnemy(state, gaunt);
            E.helpers.log(state, '狩猎夜魇带着亚历山卓出现在' + (state.locations[gaunt.location] || {}).name);
          }
        }
      }
    }

    if (tr.key === 'ef') {
      if (st === 2) {
        if (state.act.cardId === '04136') state.flags.tfaTownHallDestination = true;
        if (state.flags.tfaIchtacaFought) {
          const cave = state.locations.tf_blackcave;
          if (cave) { cave.inPlay = true; cave.revealed = true; }
          const cult = E.helpers.spawnEnemy(state, 'tfCultist', 'tf_blackcave');
          if (cult) { cult.preyOfIchtaca = true; }
        } else {
          if (!(state.enemies || []).some((e) => e.key === 'tfMaria')) {
            const maria = E.helpers.spawnEnemy(state, 'tfMaria', 'tf_curiositie');
            if (maria) state.flags.tfaMariaReady = false;
          }
        }
      }
      if (st === 3 && !state.flags.tfaIchtacaFought) {
        state.flags.tfaDestinations = true;
        state.flags.tfaDestinationsList = ['tf_downtown', 'tf_rivertown'];
        E.helpers.log(state, '伊塔卡的目的地：商业区与河岸城。');
      }
      if (st === 3 && state.flags.tfaIchtacaFought) {
        state.flags.tfaDestinationsList = state.flags.tfaTownHallDestination ? ['tf_townhall'] : [];
      }
    }

    refreshPreyStats(state);

    // 第三幕完成：本牌库移出游戏，若还有别的牌库则继续。
    if (payload && payload.from === 3) {
      finishTrack(state, tr);
      return;
    }

    // 第一幕完成一个牌库不结束；全部完成才进入结局。
    syncAct(state, tr);
  };

  function syncAct(state, tr) {
    if (!tr || tr.done) return;
    tr.act = Object.assign({}, state.act);
  }

  function farthestLocation(state) {
    const from = living(state)[0] || state.inv;
    const origin = state.locations[from && from.location] || state.locations.tf_rivertown || {};
    const locs = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false);
    let best = locs[0] || state.inv.location;
    let bestDist = -1;
    locs.forEach((id) => {
      const a = state.locations[id] || {};
      const d = Math.abs((Number(a.x) || 0) - (Number(origin.x) || 0)) + Math.abs((Number(a.y) || 0) - (Number(origin.y) || 0));
      if (d > bestDist) { bestDist = d; best = id; }
    });
    return best;
  }

  /* 沿已入场地点连接寻找离调查员最近的异教徒。 */
  function nearestCultist(state, from) {
    const targets = (state.enemies || []).filter((e) => e.cultist && e.health > 0 && e.location);
    if (!targets.length) return null;
    const dist = {};
    const queue = [from];
    dist[from] = 0;
    while (queue.length) {
      const at = queue.shift();
      const loc = state.locations[at];
      if (!loc) continue;
      (loc.links || []).forEach((next) => {
        if (dist[next] != null) return;
        const n = state.locations[next];
        if (!n || n.inPlay === false) return;
        dist[next] = dist[at] + 1;
        queue.push(next);
      });
    }
    let best = targets[0];
    let bestD = Infinity;
    targets.forEach((e) => {
      const d = dist[e.location] == null ? Infinity : dist[e.location];
      if (d < bestD) { bestD = d; best = e; }
    });
    return best;
  }

  function relicAsset(state) {
    return (state.storyAssets || []).find((a) => a.key === 'tfaRelic');
  }

  function attachRelicToLocation(state, locId) {
    const relic = relicAsset(state);
    const loc = state.locations[locId];
    if (!relic || !loc) return;
    relic.attachedTo = 'location';
    relic.location = locId;
    relic.enemyId = null;
    state.flags.tfaRelicAttached = true;
    if (!loc.relicShroudApplied) {
      loc.shroud = (Number(loc.shroud) || 0) + 2;
      loc.relicShroudApplied = true;
    }
    loc.inPlay = true;
    loc.revealed = true;
    E.helpers.log(state, '古代遗物附着在' + loc.name + '（隐藏值 +2）。');
  }

  function attachRelicToEnemy(state, enemy) {
    const relic = relicAsset(state);
    if (!relic || !enemy) return;
    relic.attachedTo = 'enemy';
    relic.location = 'setAside';
    relic.enemyId = enemy.id;
    state.flags.tfaRelicAttached = true;
    enemy.relic = true;
    enemy.health = (Number(enemy.health) || 0) + 2 * (living(state).length || 1);
    enemy.maxHealth = enemy.health;
    E.helpers.log(state, '古代遗物附着在' + enemy.name + '身上（生命 +2/调查员）。');
  }

  function relicLocationEmpty(state) {
    const relic = relicAsset(state);
    if (!relic || relic.attachedTo !== 'location' || !relic.location) return false;
    const loc = state.locations[relic.location];
    return !!loc && (Number(loc.clues) || 0) <= 0;
  }

  function storyAsset(state, key) {
    return (state.storyAssets || []).find((a) => a.key === key);
  }

  function attachAlejandroToLocation(state, locId) {
    const a = storyAsset(state, 'tfaAlejandro');
    const loc = state.locations[locId];
    if (!a || !loc) return;
    a.attachedTo = 'location';
    a.location = locId;
    a.enemyId = null;
    state.flags.tfaAlejandroAt = locId;
    if (!loc.alejandroShroudApplied) {
      loc.shroud = (Number(loc.shroud) || 0) + 2;
      loc.alejandroShroudApplied = true;
    }
  }

  function attachAlejandroToEnemy(state, enemy) {
    const a = storyAsset(state, 'tfaAlejandro');
    if (!a || !enemy) return;
    a.attachedTo = 'enemy';
    a.location = 'setAside';
    a.enemyId = enemy.id;
    enemy.alejandro = true;
    enemy.health = (Number(enemy.health) || 0) + 2 * (living(state).length || 1);
    enemy.maxHealth = enemy.health;
  }

  function alejandroLocationEmpty(state) {
    const a = storyAsset(state, 'tfaAlejandro');
    if (!a || a.attachedTo !== 'location' || !a.location) return false;
    const loc = state.locations[a.location];
    return !!loc && (Number(loc.clues) || 0) <= 0;
  }

  function refreshPreyStats(state) {
    const n = living(state).length || 1;
    (state.enemies || []).forEach((e) => {
      if (state.flags.tfaConspiracy && e.cultist && e.health > 0 && !e.actionAbility) {
        e.actionAbility = { type: 'removeConspiracy', stat: 'will', difficulty: 4, label: '谈判 · 弃掉鲜血阴谋' };
      }
      if (!state.flags.tfaConspiracy && e.actionAbility && e.actionAbility.type === 'removeConspiracy') {
        delete e.actionAbility;
      }
      if (!e.preyOfIchtaca || e.health <= 0) return;
      if (e._preyBaseFight == null) {
        e._preyBaseFight = Number(e.fight) || 0;
        e._preyBaseEvade = Number(e.evade) || 0;
        e._preyBaseHealth = Number(e.maxHealth) || Number(e.health) || 0;
        e._preyBonus = 0;
      }
      const loc = state.locations[e.location];
      const bonus = loc && (Number(loc.clues) || 0) <= 0 ? 1 : 0;
      const delta = bonus - (Number(e._preyBonus) || 0);
      e.fight = e._preyBaseFight + bonus;
      e.evade = e._preyBaseEvade + bonus;
      if (delta) {
        e.maxHealth = e._preyBaseHealth + bonus * n;
        e.health = Math.max(1, Number(e.health) + delta * n);
        e._preyBonus = bonus;
      }
    });
  }

  function finishTrack(state, tr) {
    tr.done = true;
    tr.act = Object.assign({}, state.act);
    state.flags['tfaActDone_' + tr.key] = true;
    if (tr.key === 'ab') state.flags.tfaRelicRecovered = true;
    if (tr.key === 'cd') state.flags.tfaAlejandroRescued = true;
    if (tr.key === 'ef') state.flags.tfaIchtacaAllied = true;
    E.helpers.log(state, '场景牌库「' + tr.label + '」已完成。');
    const next = (state.actDecks || []).find((t) => !t.done);
    if (next) {
      state.activeAct = next.key;
      state.actDefs = next.defs;
      state.act = Object.assign({}, next.act);
      state.actAdvanceOverride = { ok: true, state: state };
    } else {
      state.pendingResolution = {
        id: 'tfa_threads_resolution',
        title: '结局 1',
        text: '三条命运都已走到尽头。你带着足以改变接下来调查方向的线索，离开了阿卡姆的夜色。',
        choices: ['R1']
      };
      state.actAdvanceOverride = { ok: true, state: state };
    }
  }

  /* 谈判达成：哈伦/亨利/玛利亚的线索目标完成，立即推进第二幕。 */
  tf.hooks.enemyNegotiated = (state, payload) => {
    if (tfHooks.enemyNegotiated) tfHooks.enemyNegotiated(state, payload);
    const e = payload.enemy;
    if (!e) return;
    if (e.key === 'tfHarlan') {
      state.flags.tfaHarlanReady = true;
      E.helpers.advanceAct(state);
    } else if (e.key === 'tfHenry') {
      state.flags.tfaHenryReady = true;
      E.helpers.advanceAct(state);
    } else if (e.key === 'tfMaria') {
      state.flags.tfaMariaReady = true;
      E.helpers.advanceAct(state);
    }
  };

  /* 敌人被击败或躲避：只在对应牌库的第三幕推进。 */
  tf.hooks.enemyDefeated = (state, payload) => {
    if (tfHooks.enemyDefeated) tfHooks.enemyDefeated(state, payload);
    const e = payload.enemy;
    if (!e) return;
    if (e.key === 'tfHarlan') state.flags.tfaHarlanOut = true;
    if (e.key === 'tfNightgaunt') state.flags.tfaAlejandroFree = true;
    if (e.preyOfIchtaca) E.helpers.log(state, '伊塔卡的猎物被击败。');
    if (state.act.stage !== 3) return;
    if ((state.activeAct === 'ab' && e.relic)
      || (state.activeAct === 'cd' && e.alejandro)
      || (state.activeAct === 'ef' && e.preyOfIchtaca)) {
      E.helpers.advanceAct(state);
    }
  };

  /* 议程：每完成一个场景牌库，后续议程的初始毁灭减少/增加。 */
  tf.hooks.agendaAdvanced = (state, payload) => {
    if (tfHooks.agendaAdvanced) tfHooks.agendaAdvanced(state, payload);
    if (state.agenda.stage === 2 && (state.actDecks || []).filter((t) => !t.done).length === 2) {
      state.agenda.doom += 1;
      E.helpers.log(state, '只剩两个场景牌库，议程 2 入场时带 1 毁灭。');
    }
    if (state.agenda.stage === 3) {
      const left = (state.actDecks || []).filter((t) => !t.done).length;
      state.agenda.doom += left === 1 ? 2 : (left === 2 ? 1 : 0);
    }
  };

  tf.hooks.playerTurnEnd = (state, p) => {
    if (tfHooks.playerTurnEnd) tfHooks.playerTurnEnd(state, p);
    if (p && p.inv && p.inv.location === 'tf_blackcave') {
      E.helpers.takeHorror(state, p.inv, 1);
    }
    refreshPreyStats(state);
  };

  tf.hooks.investigate = (state, payload) => {
    const loc = payload && payload.location;
    if (loc && loc.nobodysHome && (Number(loc.clues) || 0) <= 0) {
      loc.investigateCost = Math.max(1, (Number(loc.investigateCost) || 1) - 1);
      delete loc.nobodysHome;
      E.helpers.log(state, '屋中无人：所在地点已无线索，弃掉。');
    }
    refreshPreyStats(state);
  };
  tf.hooks.roundEnd = (state) => {
    if ((Number(state.flags.tfaPitchBlack) || 0) > 0) {
      state.flags.tfaPitchBlack -= 1;
      E.helpers.log(state, '一片漆黑：轮末弃掉 1 张' + (state.flags.tfaPitchBlack ? '，仍有 ' + state.flags.tfaPitchBlack + ' 张在场。' : '。'));
    }
    refreshPreyStats(state);
  };

  tf.resignResolution = 'R1';

  /* ---------------- 04161 界限彼端 The Boundary Beyond ----------------
     官方资料：战役指南 p22–25；18 张地点卡图逐张核对符号；
     三套基础遭遇组 + 三条战役路线条件组；探索牌库 12+4。 */
  const bbModern = {
    bb_temple: { cardId: '04168', name: '神庙遗迹', shroud: 4, clues: 0, x: 50, y: 14, symbol: 'gold', traits: '墨西哥城. 现代' },
    bb_cathedral: { cardId: '04169', name: '大都会教堂', shroud: 3, clues: 0, x: 82, y: 42, symbol: 'red', traits: '墨西哥城. 现代' },
    bb_zocalo: { cardId: '04171', name: '索卡洛广场', shroud: 3, clues: 0, x: 50, y: 44, symbol: 'green', traits: '墨西哥城. 现代' },
    bb_coyoacan: { cardId: '04173', name: '科约阿坎区', shroud: 2, clues: 0, x: 18, y: 44, symbol: 'purple', traits: '墨西哥城. 现代' },
    bb_park: { cardId: '04170', name: '查普尔特佩克公园', shroud: 1, clues: 0, x: 18, y: 76, symbol: 'blue', traits: '墨西哥城. 现代' },
    bb_xochimilco: { cardId: '04172', name: '霍奇米尔科', shroud: 4, clues: 0, x: 52, y: 78, symbol: 'orange', traits: '墨西哥城. 现代' }
  };
  const bbAncientDefs = {
    '04174': { cardId: '04174', name: '大神庙', shroud: 4, clues: 1, symbol: 'gold', traits: '古代. 特诺奇蒂特兰', victory: 1 },
    '04175': { cardId: '04175', name: '大神庙', shroud: 2, clues: 2, symbol: 'gold', traits: '古代. 特诺奇蒂特兰', victory: 1 },
    '04176': { cardId: '04176', name: '特诺奇蒂特兰神庙', shroud: 3, clues: 1, symbol: 'red', traits: '古代. 特诺奇蒂特兰', victory: 1 },
    '04177': { cardId: '04177', name: '特诺奇蒂特兰神庙', shroud: 2, clues: 2, symbol: 'red', traits: '古代. 特诺奇蒂特兰', victory: 1 },
    '04178': { cardId: '04178', name: '查普尔特佩克山', shroud: 2, clues: 2, symbol: 'blue', traits: '古代. 特诺奇蒂特兰', victory: 1 },
    '04179': { cardId: '04179', name: '查普尔特佩克山', shroud: 4, clues: 1, symbol: 'blue', traits: '古代. 特诺奇蒂特兰', victory: 1 },
    '04180': { cardId: '04180', name: '特诺奇蒂特兰运河', shroud: 5, clues: 1, symbol: 'green', traits: '古代. 特诺奇蒂特兰', victory: 1 },
    '04181': { cardId: '04181', name: '特诺奇蒂特兰运河', shroud: 2, clues: 1, symbol: 'green', traits: '古代. 特诺奇蒂特兰', victory: 1 },
    '04182': { cardId: '04182', name: '霍奇米尔科湖', shroud: 2, clues: 1, symbol: 'orange', traits: '古代. 特诺奇蒂特兰', victory: 1 },
    '04183': { cardId: '04183', name: '霍奇米尔科湖', shroud: 4, clues: 2, symbol: 'orange', traits: '古代. 特诺奇蒂特兰', victory: 1 },
    '04184': { cardId: '04184', name: '圣林', shroud: 4, clues: 1, symbol: 'purple', traits: '古代. 特诺奇蒂特兰', victory: 1 },
    '04185': { cardId: '04185', name: '圣林', shroud: 6, clues: 1, symbol: 'purple', traits: '古代. 特诺奇蒂特兰', victory: 1 }
  };
  const bbAct1 = { id: '04165', label: '场景 1 · 穿越界限', autoAdvance: { custom: (st) => !!st.flags.bbFirstAncient } };
  const bbAct2 = { id: '04166', label: '场景 2 · 过去与现在', autoAdvance: { custom: (st) => bbAncientNoClueCount(st) >= 6 } };
  const bbAct3 = { id: '04167', label: '场景 3a · 归家之旅', clues: 2, cluesPerInvestigator: true, groupClues: true, groupAt: 'bb_temple', resolution: 'R1', autoAdvance: { custom: (st) => !!st.flags.bbPadmaDefeated } };
  const bbBaseEncounters = [
    { key: 'bbSerpent', id: '04187', quantity: 1 },
    { key: 'bbHand', id: '04188', quantity: 2 },
    { id: '04189', effect: 'bbWindow', quantity: 3 },
    { id: '04190', effect: 'bbTimeline', quantity: 3 },
    { id: '04090', effect: 'bbTearInTime', quantity: 3 },
    { id: '04091', effect: 'bbLostInTime', quantity: 2 },
    { id: '04101', effect: 'bbCreepingPoison', quantity: 2 }
  ];
  const bbRouteEncounters = {
    ichtaca: [
      { key: 'bbBrotherhood', id: '04095', quantity: 2 },
      { id: '04096', effect: 'tfShadowed', quantity: 2 },
      { id: '04097', effect: 'tfWordsOfPower', quantity: 2 },
      { key: 'bbAcolyte', id: '01169', quantity: 3 },
      { key: 'bbWizard', id: '01170', quantity: 1 },
      { id: '01171', effect: 'bbMysteriousChanting', quantity: 2 }
    ],
    alejandro: [
      { key: 'bbFang', id: '04098', quantity: 2 },
      { id: '04099', effect: 'bbSnakescourge', quantity: 2 },
      { id: '04100', effect: 'bbSerpentsCall', quantity: 1 },
      { key: 'bbGuardian', id: '04086', quantity: 2 },
      { id: '04087', effect: 'bbArrows', quantity: 2 }
    ],
    neither: [
      { key: 'bbBrotherhood', id: '04095', quantity: 2 },
      { id: '04096', effect: 'tfShadowed', quantity: 2 },
      { id: '04097', effect: 'tfWordsOfPower', quantity: 2 },
      { key: 'bbGuardian', id: '04086', quantity: 2 },
      { id: '04087', effect: 'bbArrows', quantity: 2 }
    ]
  };
  const bb = E.defineScenario({
    key: 'oa_04161', scenarioId: '04161', chapter: 'The Forgotten Age · 第四章 · 界限彼端',
    name: '界限彼端', englishName: 'The Boundary Beyond', order: 4,
    campaign: 'The Forgotten Age', fidelity: 'manual', xp: 0, next: 'oa_04205',
    start: 'bb_zocalo', startLabel: '索卡洛广场（或科约阿坎区）',
    map: 'bb_temple>bb_zocalo,bb_coyoacan;bb_cathedral>bb_zocalo;bb_park>bb_coyoacan;bb_zocalo>bb_temple,bb_cathedral,bb_coyoacan,bb_xochimilco;bb_xochimilco>bb_zocalo,bb_coyoacan;bb_coyoacan>bb_zocalo,bb_temple,bb_park,bb_xochimilco',
    cluesPerInvestigator: true,
    chaosBag: ['+1', '0', '0', '0', '-1', '-2', '-2', '-3', '-5', 'cultist', 'cultist'],
    locations: Object.assign({}, bbModern, bbAncientDefs),
    enemies: {
      bbPadma: { card: '04186', name: '帕德玛·阿姆丽塔', fight: 5, evade: 3, health: 3, healthPerInvestigator: true, damage: 0, horror: 0, alert: true, retaliate: true, hunter: true, elite: true, unique: true, victory: 2, vengeance: 2, padma: true, traits: '人形. 蛇族. 侍从. 精英' },
      bbSerpent: { card: '04187', name: '特诺奇蒂特兰恶蛇', fight: 3, evade: 3, health: 5, damage: 1, horror: 1, victory: 1, vengeance: 1, serpent: true, retaliate: true, alert: true, traits: '人形. 怪物. 蛇族' },
      bbHand: { card: '04188', name: '兄弟会之手', fight: 2, evade: 2, health: 2, damage: 0, horror: 1, cultist: true, spawnAnyEmpty: true, handOfBrotherhood: true, traits: '人形. 邪教徒' },
      bbBrotherhood: { card: '04095', name: '兄弟会异教徒', fight: 2, evade: 2, health: 3, damage: 1, horror: 1, hunter: true, cultist: true, doomStatBonus: true, doomOnAttack: true, traits: '人形. 邪教徒' },
      bbAcolyte: { card: '01169', name: '祭司', fight: 3, evade: 2, health: 1, damage: 1, horror: 0, cultist: true, doom: 1, traits: '人形. 邪教徒' },
      bbWizard: { card: '01170', name: '密会巫师', fight: 4, evade: 2, health: 3, damage: 1, horror: 0, cultist: true, retaliate: true, doomOnSelfAtMythosEnd: true, traits: '人形. 邪教徒' },
      bbFang: { card: '04098', name: '伊格的獠牙', fight: 3, evade: 3, health: 3, damage: 1, horror: 1, retaliate: true, preyPoisoned: true, traits: '人形. 怪物. 蛇族' },
      bbGuardian: { card: '04086', name: '埃兹特里的守卫者', fight: 4, evade: 2, health: 2, damage: 1, horror: 0, alert: true, aloof: true, spawnAnyEmpty: true, ancientPreferred: true, traits: '人形. 埃兹特里' },
      bbHarbinger: { card: '04062', name: '瓦卢西亚的预示者', fight: 3, evade: 3, health: 10, damage: 2, horror: 2, alert: true, hunter: true, retaliate: true, vengeance: 5, traits: '类人. 怪物. 蛇族. 精英', text: '警戒。猎手。反击。' }
    },
    act: [bbAct1, bbAct2, bbAct3],
    agenda: [
      { id: '04162', doom: 8, label: '议程 1 · 界限崩坏' },
      { id: '04163', doom: 5, label: '议程 2 · 屏障薄弱' },
      { id: '04164', doom: 6, label: '议程 3a · 时间坍塌', resolution: 'R2' }
    ],
    encounters: bbBaseEncounters,
    resolutions: {
      R1: { label: 'R1 · 穿过了边界', result: 'win', text: '你在墨西哥城的中央广场醒来。你与伊塔卡都看见了红色洞窟，那是通往联结点的“一个未来”。', xp: 0,
        apply: (st) => { if ((Number(st.flags.bbPaths) || 0) >= 3) st.flags.tfaIchtacaConfidence = true; } },
      R2: { label: 'R2 · 被留在时间里', result: 'win', text: '回家的路在你眼前合拢。你被困在另一个时代，直到边界再次裂开；伊塔卡把你带回中央广场。', xp: 0 }
    },
    how: '六个现代地点可被古代地点覆盖；用各自的探索条件翻开探索牌库。议程 2 或场景 2 推进都会进入场景 3a。'
  });

  bb.encounters = bbBaseEncounters.concat(bbRouteEncounters.ichtaca, bbRouteEncounters.alejandro, bbRouteEncounters.neither);
  bb.actProgress = (state) => {
    const stage = state.act.stage;
    if (stage === 1) return { text: (state.flags.bbFirstAncient ? '1' : '0') + ' / 1', value: state.flags.bbFirstAncient ? 1 : 0, max: 1 };
    if (stage === 2) {
      const n = bbAncientNoClueCount(state);
      return { text: '已清空古地 ' + n + ' / 6', value: n, max: 6 };
    }
    if (stage === 3) {
      const need = Number(state.act.clues) || 0;
      const pool = state.players.filter((p) => !p.defeated && (!state.act.groupAt || p.location === state.act.groupAt))
        .reduce((sum, p) => sum + (Number(p.clues) || 0), 0);
      return { text: '线索 ' + pool + ' / ' + need, value: pool, max: need || 1 };
    }
    return { text: '', value: 0, max: 1 };
  };

  function bbLiving(state) { return (state.players || []).filter((p) => !p.defeated); }
  function bbAskStart(state) {
    const queue = state.bbStartQueue || (state.bbStartQueue = bbLiving(state).map((p) => p.id));
    let p = null;
    while (queue.length && !p) {
      const next = (state.players || []).find((x) => x.id === queue[0]);
      queue.shift();
      if (next && !next.defeated) p = next;
    }
    if (!p) { state.pendingChoice = null; return; }
    state.pendingChoice = {
      id: 'bb_start:' + p.id, inv: null, invName: p.name,
      title: '进入墨西哥城 · ' + p.name,
      text: '每位调查员从索卡洛广场或科约阿坎区开始。',
      options: [
        { key: 'zocalo', label: '索卡洛广场（绿色菱形）' },
        { key: 'coyoacan', label: '科约阿坎区（紫色星形）' }
      ]
    };
  }
  function bbClueValue(loc) { return (Number(loc.clues) || 0); }
  function bbAncientNodes(state) {
    return Object.keys(state.locations).filter((id) => state.locations[id] && state.locations[id].ancient);
  }
  function bbModernNodes(state) {
    return Object.keys(state.locations).filter((id) => state.locations[id] && state.locations[id].inPlay !== false && !state.locations[id].ancient);
  }
  function bbAncientNoClueCount(state) {
    return bbAncientNodes(state).filter((id) => (Number(state.locations[id].clues) || 0) <= 0).length;
  }
  function bbIsAncientAt(state, locId) { return !!(state.locations[locId] && state.locations[locId].ancient); }
  function bbNodeOfCard(state, cardId) {
    return Object.keys(state.locations).find((id) => {
      const l = state.locations[id];
      return l && l.inPlay !== false && l.cardId === cardId;
    }) || null;
  }
  function bbAncientForSymbol(state, symbol) {
    const deck = state.explorationDeck || [];
    const idx = deck.findIndex((e) => e && e.kind !== 'treachery' && bbAncientDefs[e.id] && bbAncientDefs[e.id].symbol === symbol);
    if (idx < 0) return null;
    return deck.splice(idx, 1)[0].id;
  }
  function bbNearestAncient(state, from) {
    const nodes = bbAncientNodes(state);
    if (!nodes.length) return null;
    let best = nodes[0];
    let bestD = Infinity;
    nodes.forEach((id) => { if (state.locations[id].inPlay === false) return; });
    nodes.sort((a, b) => {
      const la = state.locations[a]; const lb = state.locations[b];
      return (Math.abs((la.x || 0) - (state.locations[from] || {}).x || 0) + Math.abs((la.y || 0) - ((state.locations[from] || {}).y || 0)))
        - (Math.abs((lb.x || 0) - ((state.locations[from] || {}).x || 0)) + Math.abs((lb.y || 0) - ((state.locations[from] || {}).y || 0)));
    });
    best = nodes[0];
    return best;
  }
  function bbNearestEnemy(state, from) {
    const enemies = (state.enemies || []).filter((e) => e.health > 0 && e.location);
    if (!enemies.length) return null;
    const origin = state.locations[from] || {};
    return enemies.slice().sort((a, b) => {
      const la = state.locations[a.location] || {};
      const lb = state.locations[b.location] || {};
      return (Math.abs((la.x || 0) - (origin.x || 0)) + Math.abs((la.y || 0) - (origin.y || 0)))
        - (Math.abs((lb.x || 0) - (origin.x || 0)) + Math.abs((lb.y || 0) - (origin.y || 0)));
    })[0];
  }
  function bbFarthestFromAll(state) {
    const locs = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false);
    if (!locs.length) return null;
    let best = locs[0]; let bestScore = -1;
    locs.forEach((id) => {
      const l = state.locations[id];
      const score = bbLiving(state).reduce((min, p) => {
        const o = state.locations[p.location] || {};
        const d = Math.abs((l.x || 0) - (o.x || 0)) + Math.abs((l.y || 0) - (o.y || 0));
        return Math.min(min, d);
      }, Infinity);
      if (score > bestScore) { bestScore = score; best = id; }
    });
    return best;
  }
  function bbAddThreat(state, inv, entry) {
    if (!inv) return;
    inv.threats = inv.threats || [];
    if (entry.cardId && inv.threats.some((t) => t.cardId === entry.cardId)) return;
    state.threatSeq = (Number(state.threatSeq) || 0) + 1;
    inv.threats.push(Object.assign({ id: state.threatSeq }, entry));
  }
  function bbPoison(state, inv) {
    if (!inv || inv.poisoned) return;
    inv.poisoned = true;
    bbAddThreat(state, inv, { cardId: '04102', name: '中毒', type: 'permanent', permanent: true, text: '你中毒了。' });
    E.helpers.log(state, inv.name + ' 中毒了（中毒弱点进入威胁区）');
  }
  function bbFlipClueToDoom(state, inv) {
    if (!inv || (Number(inv.clues) || 0) <= 0) return false;
    inv.clues -= 1;
    E.helpers.addDoom(state, 1);
    E.helpers.log(state, inv.name + ' 把 1 个线索翻至毁灭面（当前议程毁灭 +1）');
    return true;
  }
  function bbSerpentAttack(state, e, inv) {
    if (!e || !inv) return;
    E.helpers.takeDamage(state, inv, Number(e.damage) || 0);
    if (state.phase === 'ended') return;
    E.helpers.takeHorror(state, inv, Number(e.horror) || 0);
    bbPoison(state, inv);
    E.helpers.log(state, e.name + ' 咬了 ' + inv.name + '，毒素渗入伤口。');
  }
  function bbApplyAncientEntry(state, loc, rng) {
    const players = bbLiving(state).filter((p) => p.location === loc.id);
    const cardId = loc.cardId;
    if (cardId === '04174') {
      state.encounter.discard = state.encounter.discard || [];
      state.encounter.deck = shuffle((state.encounter.deck || []).concat(state.encounter.discard), rng);
      state.encounter.discard = [];
      let guard = 0;
      while ((state.encounter.deck || []).length && guard++ < 30) {
        const c = state.encounter.deck.shift();
        const def = (state._bbEnemyDefs || {})[c.key] || {};
        state.encounter.discard.push(c);
        if (/蛇/.test(String(def.traits || ''))) {
          E.helpers.spawnEnemy(state, c.key, loc.id);
          E.helpers.log(state, '大神庙：从遭遇牌库弃到蛇类敌人并生成在此。');
          break;
        }
      }
    } else if (cardId === '04175') {
      players.forEach(() => {});
      // 把弃牌堆洗回牌库，弃到弱点并抽取。这是每名调查员各自的牌库动作。
      players.forEach((p) => {
        p.deck = shuffle((p.deck || []).concat(p.discard || []), rng);
        p.discard = [];
        for (let i = 0; i < 40 && p.deck.length; i++) {
          const id = p.deck.shift();
          const c = E.CARDS[id] || {};
          if (/weakness/i.test(String(c.subtype || ''))) {
            p.hand.push(id);
            E.helpers.log(state, p.name + '：大神庙找出弱点 ' + (c.name || id) + ' 并抽到手牌。');
            break;
          }
          p.discard.push(id);
        }
      });
    } else if (cardId === '04176') {
      players.forEach((p) => E.helpers.takeDamage(state, p, 1, { direct: true }));
    } else if (cardId === '04177') {
      const enemy = bbNearestEnemy(state, loc.id);
      if (enemy) {
        enemy.doom = (Number(enemy.doom) || 0) + 1;
        E.helpers.log(state, '特诺奇蒂特兰神庙：最近的敌人获得 1 毁灭。');
      }
    } else if (cardId === '04178') {
      players.forEach((p) => {
        for (let i = 0; i < 2 && p.hand.length; i++) {
          const idx = Math.floor(rng() * p.hand.length);
          p.discard.push(p.hand.splice(idx, 1)[0]);
        }
      });
      E.helpers.log(state, '查普尔特佩克山：在此的调查员各随机弃 2 张手牌。');
    } else if (cardId === '04180') {
      loc.clues = (Number(loc.clues) || 0) + 1;
      loc.enemyEvadeBonus = 2;
      E.helpers.log(state, '特诺奇蒂特兰运河：入场时在此放置 1 个线索；此地的敌人闪避 +2。');
    } else if (cardId === '04181') {
      loc.resources = 4;
      E.helpers.log(state, '特诺奇蒂特兰运河：入场时在此放置 4 个资源。');
    } else if (cardId === '04182') {
      players.forEach((p) => { p.actions = 0; });
      E.helpers.log(state, '霍奇米尔科湖：在此的调查员失去所有剩余行动。');
    } else if (cardId === '04183') {
      players.forEach((p) => E.helpers.takeHorror(state, p, 1, { direct: true }));
    } else if (cardId === '04184') {
      players.forEach((p) => {
        for (let i = 0; i < 10 && p.deck.length; i++) p.discard.push(p.deck.shift());
      });
      E.helpers.log(state, '圣林：在此的调查员各弃掉牌库顶 10 张。');
    }
    runBBEnemyKeywords(state);
  }
  function bbPlaceAncient(state, nodeId, cardId, rng) {
    const node = state.locations[nodeId];
    const def = bbAncientDefs[cardId];
    if (!node || !def || node.ancient) return null;
    const under = JSON.parse(JSON.stringify(node));
    state.bbUnder = state.bbUnder || {};
    state.bbUnder[nodeId] = under;
    const playerCount = Math.max(1, bbLiving(state).length);
    node.cardId = def.cardId;
    node.name = def.name;
    node.shroud = def.shroud;
    node.clues = (Number(def.clues) || 0) * playerCount;
    node.clues0 = node.clues;
    node.symbol = def.symbol;
    node.traits = def.traits;
    node.victory = Number(def.victory) || 0;
    node.ancient = true;
    node.inPlay = true;
    node.revealed = true;
    node.enterFromExplore = true;
    state.flags.bbFirstAncient = true;
    state.flags.bbLastExplorer = state.inv ? state.inv.id : null;
    E.helpers.log(state, def.name + '（' + cardId + '）覆盖了' + (state.bbUnder[nodeId] ? state.bbUnder[nodeId].name : '现代地点'));
    bbApplyAncientEntry(state, node, rng);
    return node;
  }
  function bbRestoreModern(state, nodeId) {
    const under = (state.bbUnder || {})[nodeId];
    if (!under) return null;
    const cur = state.locations[nodeId] || {};
    under.clues = (Number(under.clues) || 0) + (Number(cur.clues) || 0);
    Object.assign(state.locations[nodeId], under);
    delete state.locations[nodeId].bbUnder;
    delete state.locations[nodeId].enemyEvadeBonus;
    delete state.locations[nodeId].resources;
    delete state.locations[nodeId].enterFromExplore;
    delete state.locations[nodeId].ancient;
    runBBEnemyKeywords(state);
    return state.locations[nodeId];
  }
  function bbAddAncientToVictory(state, nodeId) {
    const loc = state.locations[nodeId];
    if (!loc || !loc.ancient) return;
    state.victoryXp = (Number(state.victoryXp) || 0) + (Number(loc.victory) || 0) + 1;
    state.flags.bbPaths = (Number(state.flags.bbPaths) || 0) + 1;
    state.victoryDisplay = state.victoryDisplay || [];
    state.victoryDisplay.push({ id: loc.cardId, name: loc.name, vengeance: 0, source: 'location' });
    E.helpers.log(state, loc.name + ' 加入胜利区（路径 +1，经验 +' + ((Number(loc.victory) || 0) + 1) + '）');
    bbRestoreModern(state, nodeId);
  }
  function bbReplaceModernBySymbol(state, nodeId, rng) {
    const node = state.locations[nodeId];
    if (!node || node.ancient || node.inPlay === false) return false;
    const cardId = bbAncientForSymbol(state, node.symbol);
    if (!cardId) return false;
    bbPlaceAncient(state, nodeId, cardId, rng);
    return true;
  }
  function bbRefreshKeywords(state) {
    (state.enemies || []).forEach((e) => {
      if (e.serpent) {
        const l = state.locations[e.location] || {};
        const guard = !!l.ancient && (Number(l.clues) || 0) > 0;
        e.retaliate = guard;
        e.alert = guard;
        e.hunter = !guard;
      }
      if (e.padma) e.readyBlocksClues = !e.exhausted;
      if (e.handOfBrotherhood) {
        e.readyBlocksActions = !e.exhausted;
      }
    });
  }
  function runBBEnemyKeywords(state) { bbRefreshKeywords(state); }
  function bbAddDoomToCultist(state) {
    const cultists = (state.enemies || []).filter((e) => e.cultist && e.health > 0);
    if (!cultists.length) return false;
    cultists[0].doom = (Number(cultists[0].doom) || 0) + 1;
    E.helpers.log(state, cultists[0].name + ' 获得 1 毁灭。');
    return true;
  }
  function bbChooseIllOmen(state, inv) {
    const locs = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false
      && bbLiving(state).some((p) => p.location === id));
    if (!locs.length) return;
    state.pendingChoice = {
      id: 'bb_ill_omen', inv: inv.id, invName: inv.name,
      title: '不祥之兆', text: '选择一个有调查员的地点，在那里放置 1 个毁灭标记。',
      options: locs.map((id) => ({ key: 'loc:' + id, label: state.locations[id].name }))
    };
  }
  function bbEnterAct3(state) {
    if (state.flags.bbAct3) return;
    state.flags.bbAct3 = true;
    Object.keys(state.locations).forEach((id) => {
      const l = state.locations[id];
      if (l && l.ancient && (Number(l.clues) || 0) <= 0) bbAddAncientToVictory(state, id);
    });
    bbModernNodes(state).slice().forEach((id) => bbReplaceModernBySymbol(state, id, state.rng || Math.random));
    bbLiving(state).forEach((p) => { p.clues = 0; });
    const temple = bbNodeOfCard(state, '04174') || bbNodeOfCard(state, '04175') || 'bb_temple';
    if (!(state.enemies || []).some((e) => e.padma && e.health > 0)) {
      E.helpers.spawnEnemy(state, 'bbPadma', temple);
      E.helpers.log(state, '帕德玛·阿姆丽塔在' + (state.locations[temple] ? state.locations[temple].name : '大神庙') + '现身。');
    }
    const players = Math.max(1, bbLiving(state).length);
    state.actDefs = [Object.assign({}, bbAct3)];
    state.act = {
      stage: 1, clues: 2 * players, label: bbAct3.label, cardId: '04167',
      progress: 0, group: true, groupAt: 'bb_temple', enter: null
    };
    state.agenda.stages = [{ id: '04164', doom: 6, label: '议程 3a · 时间坍塌', resolution: 'R2' }];
    state.agenda.stage = 1;
    state.agenda.doom = 0;
    state.agenda.max = 6;
    state.agenda.label = '议程 3a · 时间坍塌';
    state.agenda.cardId = '04164';
    state.phase = 'investigation';
    E.helpers.log(state, '界限崩坏：场景 3a 与议程 3a 入场；当前场景牌库/议程牌库被替换。');
  }

  /* 路线遭遇：04090–04101。 */
  E.registerEncounterEffect('bbWindow', (state, card, rng, inv) => {
    if (!inv) return;
    const ancient = bbAncientNodes(state);
    const options = ancient.map((id) => ({ key: 'loc:' + id, label: state.locations[id].name }));
    options.push({ key: 'doom', label: '在当前议程放置 1 个毁灭标记' });
    state.pendingChoice = {
      id: 'bb_window', inv: inv.id, invName: inv.name,
      title: '异时空之窗', text: '险境。选择一项。',
      options: options
    };
  });
  E.registerEncounterEffect('bbTimeline', (state, card, rng, inv) => {
    if (!inv) return;
    const diff = 1 + bbAncientNodes(state).filter((id) => state.locations[id].inPlay !== false).length;
    E.helpers.runTestThen(state, 'will', diff, rng, { inv: inv }, (ok) => {
    if (!ok) {
      E.helpers.takeDamage(state, inv, 1);
      if (state.phase !== 'ended') E.helpers.takeHorror(state, inv, 1);
      state.explorationDeck = state.explorationDeck || [];
      state.explorationDeck.push({ kind: 'treachery', id: '04190', effect: 'bbTimeline' });
      state.explorationDeck = shuffle(state.explorationDeck, rng);
      E.helpers.log(state, '时间线失稳：洗回探索牌库。');
    }
    });
  });
  E.registerEncounterEffect('bbTearInTime', (state, card, rng, inv) => {
    if (!inv) return;
    E.helpers.runTestThen(state, 'will', 3, rng, { inv: inv }, (ok) => {
    if (ok) return;
    const by = Math.max(0, Number(state.lastTest && state.lastTest.by) || 0);
    for (let i = 0; i < by; i++) {
      if (inv.actions > 0) inv.actions -= 1;
      else { E.helpers.takeHorror(state, inv, 1); if (state.phase === 'ended') return; }
    }
    });
  });
  E.registerEncounterEffect('bbLostInTime', (state, card, rng, inv) => {
    if (!inv) return;
    const assets = (inv.assets || []).filter((id) => {
      const c = E.CARDS[id] || {};
      return !c.story && !/故事/.test(String(c.traits || ''));
    });
    if (assets.length) {
      const id = assets[0];
      const i = inv.assets.indexOf(id);
      const inst = (inv.assetInstances || [])[i] || {};
      inv.assets.splice(i, 1);
      if (inv.assetInstances) inv.assetInstances.splice(i, 1);
      inv.deck = shuffle((inv.deck || []).concat([id]), rng);
      const soak = (inv.soakAssets || []).find((s) => s.id === id);
      if (soak) {
        E.helpers.takeDamage(state, inv, Number(soak.health) || 0);
        if (state.phase !== 'ended') E.helpers.takeHorror(state, inv, Number(soak.sanity) || 0);
        inv.soakAssets = (inv.soakAssets || []).filter((s) => s.id !== id);
      }
      E.helpers.log(state, '困于时间：' + (E.CARDS[id] || {}).name + ' 被洗回牌库。');
    } else {
      for (let i = 0; i < 3 && inv.hand.length; i++) {
        const idx = Math.floor(rng() * inv.hand.length);
        inv.discard.push(inv.hand.splice(idx, 1)[0]);
      }
      E.helpers.log(state, '困于时间：没有支援可洗回，弃 3 张手牌。');
    }
  });
  E.registerEncounterEffect('bbCreepingPoison', (state) => {
    bbLiving(state).filter((p) => p.poisoned).forEach((p) => E.helpers.takeDamage(state, p, 1));
    E.helpers.log(state, '毒性蔓延：所有中毒调查员各受 1 点伤害。');
    if ((state.encounter && ((state.encounter.deck || []).length || (state.encounter.discard || []).length))) {
      E.helpers.drawEncounter(state, state.rng || Math.random, state.inv);
    }
  });
  E.registerEncounterEffect('bbIllOmen', (state, card, rng, inv) => {
    bbChooseIllOmen(state, inv || state.inv);
  });
  E.registerEncounterEffect('bbAncestralFear', (state, card, rng, inv) => {
    if (!inv) return;
    state.pendingChoice = {
      id: 'bb_ancestral_fear', inv: inv.id, invName: inv.name,
      title: '先祖恐惧', text: '险境。选择一项。',
      options: [
        { key: 'doom', label: '在所在地点放 1 毁灭并弃掉此卡' },
        { key: 'victory', label: '放入胜利区' }
      ]
    };
  });
  E.registerEncounterEffect('bbMysteriousChanting', (state, card, rng, inv) => {
    const target = inv ? nearestCultist(state, inv.location) : null;
    if (target) {
      target.doom = (Number(target.doom) || 0) + 2;
      E.helpers.log(state, '神秘咏唱：' + target.name + ' 获得 2 毁灭。');
      return;
    }
    const keys = { '04095': 'bbBrotherhood', '01169': 'bbAcolyte', '01170': 'bbWizard' };
    const piles = [state.encounter.deck || [], state.encounter.discard || []];
    let found = null;
    piles.forEach((pile) => {
      if (found) return;
      const i = pile.findIndex((c) => keys[c.key] || keys[c.id]);
      if (i >= 0) found = pile.splice(i, 1)[0];
    });
    if (found) {
      E.helpers.spawnEnemy(state, keys[found.key] || keys[found.id], bbFarthestFromAll(state));
      E.helpers.log(state, '神秘咏唱：从遭遇牌库找出异教徒并生成。');
    }
  });
  E.registerEncounterEffect('bbSnakescourge', (state, card, rng, inv) => {
    if (!inv) return;
    bbAddThreat(state, inv, { cardId: '04099', name: '毒蛇灾厄', type: 'discardAtRoundEnd', text: '你的非弱点物品文本框视为空白。' });
    if (inv.poisoned) E.helpers.drawEncounter(state, rng, inv);
  });
  E.registerEncounterEffect('bbSerpentsCall', (state, card, rng, inv) => {
    if (!inv) return;
    state.pendingChoice = {
      id: 'bb_serpents_call', inv: inv.id, invName: inv.name,
      title: '毒蛇召来', text: '选择一项。',
      options: [
        { key: 'poison', label: '把一张中毒弱点放入威胁区' },
        { key: 'draw', label: '抽遭遇牌库顶 2 张' }
      ]
    };
  });
  E.registerEncounterEffect('bbArrows', (state, card, rng, inv) => {
    if (!inv) return;
    let n = 1 + (inv.assets || []).filter((id) => /盟友/.test(String((E.CARDS[id] || {}).traits || ''))).length;
    E.helpers.takeDamage(state, inv, n);
    if (state.locations[inv.location] && state.locations[inv.location].ancient) {
      bbLiving(state).filter((p) => p.id !== inv.id && p.location === inv.location)
        .forEach((p) => E.helpers.takeDamage(state, p, n));
    }
  });

  /* 场景/议程钩子与地点能力。 */
  bb.hooks.enemyPhaseStart = (state) => {
    runBBEnemyKeywords(state);
    (state.enemies || []).forEach((e) => {
      if (!e.serpent || e.health <= 0) return;
      const l = state.locations[e.location] || {};
      e.retaliate = !!l.ancient && (Number(l.clues) || 0) > 0;
      e.alert = e.retaliate;
      e.hunter = !e.retaliate;
    });
  };
  bb.hooks.enemyAttacked = (state, payload) => {
    const e = payload && payload.enemy;
    const target = payload && payload.target;
    if (!e || !target) return;
    if (e.padma) {
      if (!bbFlipClueToDoom(state, target) && state.phase !== 'ended') {
        E.helpers.takeHorror(state, target, 3);
        E.helpers.log(state, '帕德玛攻击后：' + target.name + ' 无线索，受到 3 点恐惧。');
      }
    }
    if (e.serpent && (Number(payload.damage) || 0) > 0) bbPoison(state, target);
  };
  bb.hooks.testResolved = (state, payload) => {
    if (!payload || payload.success || !payload.inv) return;
    const inv = payload.inv;
    if (payload.token === 'cultist') bbAddDoomToCultist(state);
    if (payload.token === 'tablet') {
      const serpents = (state.enemies || []).filter((e) => e.serpent && e.health > 0 && e.location === inv.location);
      serpents.forEach((e) => bbSerpentAttack(state, e, inv));
    }
    if (payload.token === 'elder') {
      const nearest = bbNearestAncient(state, inv.location);
      if (nearest) {
        state.locations[nearest].clues = (Number(state.locations[nearest].clues) || 0) + 1;
        E.helpers.log(state, '古老符号：在' + state.locations[nearest].name + '放置 1 个线索。');
      }
    }
  };
  bb.hooks.agendaAdvanced = (state, payload) => {
    if (payload && payload.from === 1 && state.flags.tfaHarbingerAlive) {
      const at = state.flags.tfaYigFury >= 6 ? (bbLiving(state)[0] || state.inv).location : bbFarthestFromAll(state);
      const e = E.helpers.spawnEnemy(state, 'bbHarbinger', at);
      if (e) {
        const dmg = Math.max(0, Number(state.flags.tfaHarbingerDamage) || 0);
        e.health = Math.max(1, e.maxHealth - dmg);
        e.damageTaken = dmg;
        E.helpers.log(state, '瓦卢西亚的预示者在' + state.locations[at].name + '出现（带 ' + dmg + ' 点伤害）。');
      }
    }
    if (payload && payload.from === 2) bbEnterAct3(state);
  };
  bb.hooks.actAdvanced = (state, payload) => {
    if (payload && payload.from === 1) {
      const inv = state.players.find((p) => p.id === state.flags.bbLastExplorer) || state.inv;
      if (inv) E.helpers.runTestThen(state, 'will', 4, state.rng || Math.random, { inv: inv }, (ok) => {
        if (ok) return;
        const pool = Object.keys(E.CARDS).filter((id) => {
          const c = E.CARDS[id] || {};
          return /basicweakness/i.test(String(c.subtype || '')) && /疯狂|损伤/.test(String(c.traits || ''));
        });
        const pick = pool[Math.floor((state.rng || Math.random)() * pool.length)];
        if (pick) {
          inv.deck.push(pick);
          inv.deck = shuffle(inv.deck, state.rng || Math.random);
          E.helpers.log(state, '穿越界限：' + inv.name + ' 意志检定失败，随机弱点 ' + (E.CARDS[pick] || {}).name + ' 洗入牌库。');
        }
      });
    }
    if (payload && payload.from === 2) {
      bbEnterAct3(state);
      state.actAdvanceOverride = { ok: true, state: state };
    }
  };
  bb.hooks.enemyDefeated = (state, payload) => {
    const e = payload && payload.enemy;
    if (!e) return;
    if (e.padma) {
      state.flags.bbPadmaDefeated = true;
      E.helpers.log(state, '帕德玛·阿姆丽塔被击败，归家之旅可以推进。');
      if (!state.flags.bbAct3) bbEnterAct3(state);
      E.helpers.advanceAct(state);
    }
    if (e.serpent) bbSerpentAtTempleReward(state, e);
    runBBEnemyKeywords(state);
  };
  bb.hooks.enemyEvaded = (state, payload) => {
    const e = payload && payload.enemy;
    if (e && e.serpent) bbSerpentAtTempleReward(state, e);
  };
  function bbSerpentAtTempleReward(state, e) {
    const loc = state.locations[e.location] || {};
    if (loc.cardId === '04174') {
      const key = 'bb_serpent_reaction_' + state.round + '_' + state.phase;
      if (!state.flags[key]) {
        state.flags[key] = true;
        loc.clues = (Number(loc.clues) || 0) + 1;
        E.helpers.log(state, '大神庙：击败或闪避蛇类敌人后，发现 1 个线索。');
      }
    }
  }
  bb.hooks.discoverClue = (state, payload) => {
    const loc = payload && payload.location;
    if (!loc) return;
    if (loc.ancient) {
      beatLastClue(state, loc);
      if (loc.cardId === '04180') { E.helpers.takeHorror(state, payload.inv, 1); E.helpers.log(state, '特诺奇蒂特兰运河：发现线索后受 1 点恐惧。'); }
      if (loc.cardId === '04182' || loc.cardId === '04183') { /* 只在实际检定失败时触发，见需要单独钩子 */ }
    }
    runBBEnemyKeywords(state);
  };
  function beatLastClue(state, loc) {
    if ((Number(loc.clues) || 0) !== 0) return;
    (state.enemies || []).forEach((e) => {
      if (e.handOfBrotherhood && !e.exhausted) {
        e.doom = (Number(e.doom) || 0) + 1;
        E.helpers.log(state, '兄弟会之手：古代地点最后一个线索被发现，放置 1 毁灭。');
      }
    });
  }
  bb.hooks.investigate = (state, payload) => {
    const loc = payload && payload.location;
    if (!loc || payload.success) return;
    if (loc.cardId === '04182' || loc.cardId === '04183') {
      const inv = payload.inv;
      E.helpers.takeHorror(state, inv, 1);
      E.helpers.log(state, loc.name + '：调查失败，受到 1 点恐惧。');
    }
    if (loc.cardId === '04170') {
      // 公园的失败恐惧由 separate testResolved 处理（见下）。
    }
  };
  bb.hooks.testResolved = (function (prev) {
    return (state, payload) => {
      if (prev) prev(state, payload);
      if (!payload || !payload.inv) return;
      const inv = payload.inv;
      const loc = state.locations[inv.location] || {};
      if (!payload.success && payload.stat === 'will' && loc.cardId === '04170') {
        E.helpers.takeHorror(state, inv, 1);
        E.helpers.log(state, '查普尔特佩克公园：意志检定失败，受到 1 点恐惧。');
      }
      if (payload.success && payload.stat === 'will' && loc.cardId === '04170') {
        // 公园的探索检定成功，由探索能力继续处理。
      }
      runBBEnemyKeywords(state);
    };
  })(bb.hooks.testResolved);
  bb.hooks.roundEnd = (state) => {
    const drained = {};
    bbLiving(state).forEach((p) => {
      (p.threats || []).slice().forEach((t) => {
        if (t.type === 'discardAtRoundEnd') {
          p.threats = p.threats.filter((x) => x.id !== t.id);
          E.helpers.log(state, t.name + '：轮末弃掉。');
        }
      });
      const l = state.locations[p.location] || {};
      if (l.cardId === '04181' && !drained[l.id] && (Number(l.resources) || 0) > 0) {
        drained[l.id] = true;
        l.resources -= 1;
        E.helpers.log(state, '特诺奇蒂特兰运河：轮末弃掉 1 个资源（剩 ' + l.resources + '）。');
      }
    });
    runBBEnemyKeywords(state);
  };
  bb.hooks.enterLocation = (state) => { runBBEnemyKeywords(state); };
  bb.hooks.cardDrawn = (state, payload) => {
    if (!payload || !payload.inv) return;
    const loc = state.locations[payload.inv.location] || {};
    if (loc.cardId !== '04179') return;
    const c = payload.card || {};
    if (!/Hex|咒|法术/.test(String(c.traits || c.subtype || ''))) return;
    const key = 'bb_hex_' + state.round + '_' + state.phase + '_' + payload.inv.id;
    if (state.flags[key]) return;
    state.flags[key] = true;
    if ((Number(loc.clues) || 0) > 0) {
      loc.clues -= 1;
      E.helpers.gainClues(state, payload.inv, 1, loc);
      E.helpers.log(state, '查普尔特佩克山：抽到咒术卡，发现 1 个线索。');
    }
  };
  bb.hooks.choiceResolved = (state, payload) => {
    if (!payload) return;
    const inv = state.players.find((p) => p.id === payload.inv) || state.inv;
    if (payload.id === 'bb_cathedral' && inv) {
      if (payload.choice === 'pray') {
        E.helpers.takeHorror(state, inv, 1);
        if (state.phase !== 'ended') E.helpers.drawCards(state, inv, 2);
        E.helpers.log(state, '大都会教堂：受 1 点恐惧，抽 2 张牌。');
      } else if (payload.choice === 'explore') {
        bbExplore(state, inv, state.locations[inv.location], state.rng || Math.random, null);
      }
      return;
    }
    if (payload.id === 'bb_coyoacan' && inv) {
      if (payload.choice === 'damage') E.helpers.takeDamage(state, inv, 1);
      else E.helpers.takeHorror(state, inv, 1);
      if (state.phase !== 'ended') bbExplore(state, inv, state.locations[inv.location], state.rng || Math.random, null);
      return;
    }
    if (payload.id === 'bb_04177' && inv) {
      const id = payload.choice.replace(/^enemy:/, '');
      const enemy = (state.enemies || []).find((e) => String(e.id) === id && e.health > 0);
      if (enemy) {
        enemy.doom = (Number(enemy.doom) || 0) + 1;
        state.flags['bb_ab_04177_' + state.round] = true;
        bbDiscoverGroup(state, state.locations[inv.location], 2, inv);
      }
      return;
    }
    if (String(payload.id).indexOf('bb_start:') === 0) {
      const pid = String(payload.id).slice('bb_start:'.length);
      const p = (state.players || []).find((x) => String(x.id) === pid);
      if (!p) return;
      if (payload.choice === 'coyoacan') p.location = 'bb_coyoacan';
      else p.location = 'bb_zocalo';
      state.locations[p.location].revealed = true;
      E.helpers.log(state, p.name + ' 从' + state.locations[p.location].name + '开始调查。');
      bbAskStart(state);
      return;
    }
    if (payload.id === 'bb_window' && inv) {
      if (payload.choice === 'doom') {
        E.helpers.addDoom(state, 1);
        E.helpers.log(state, '异时空之窗：当前议程 +1 毁灭。');
      } else if (/^loc:/.test(payload.choice)) {
        const node = payload.choice.slice(4);
        const cardId = state.locations[node] && state.locations[node].cardId;
        if (cardId && bbAncientDefs[cardId]) {
          state.explorationDeck = state.explorationDeck || [];
          state.explorationDeck.push({ kind: 'location', id: cardId });
          state.explorationDeck = shuffle(state.explorationDeck, state.rng || Math.random);
          bbRestoreModern(state, node);
          E.helpers.log(state, '异时空之窗：' + bbAncientDefs[cardId].name + ' 被洗回探索牌库，现代地点回到其下。');
        }
      }
      return;
    }
    if (payload.id === 'bb_ill_omen' && /^loc:/.test(payload.choice)) {
      const loc = state.locations[payload.choice.slice(4)];
      if (loc) {
        loc.doom = (Number(loc.doom) || 0) + 1;
        E.helpers.log(state, '不祥之兆：在' + loc.name + '放置 1 毁灭。');
        bbLiving(state).filter((p) => p.location === loc.id).forEach((p) => E.helpers.takeHorror(state, p, 1));
      }
      return;
    }
    if (payload.id === 'bb_ancestral_fear' && inv) {
      if (payload.choice === 'doom') {
        const loc = state.locations[inv.location];
        if (loc) loc.doom = (Number(loc.doom) || 0) + 1;
        E.helpers.log(state, '先祖恐惧：在' + (loc ? loc.name : '所在地点') + '放置 1 毁灭并弃掉。');
      } else {
        state.victoryXp = (Number(state.victoryXp) || 0) + 1;
        E.helpers.log(state, '先祖恐惧：放入胜利区（经验 +1）。');
      }
      return;
    }
    if (payload.id === 'bb_serpents_call' && inv) {
      if (payload.choice === 'poison') bbPoison(state, inv);
      else {
        E.helpers.drawEncounter(state, state.rng || Math.random, inv);
        E.helpers.drawEncounter(state, state.rng || Math.random, inv);
      }
    }
  };

  /* 现代地点的探索能力：每个地点条件不同，成功后按符号覆盖。 */
  function bbExplore(state, inv, loc, rng, extraCost) {
    const cur = state.locations[inv.location];
    if (!cur || cur.ancient) return { ok: false, msg: '这里已经是古代地点，不能再探索' };
    if (bbBlockedByHand(state, inv.location)) return { ok: false, msg: '兄弟会之手封锁了这里的行动能力' };
    if (extraCost) {
      if (!extraCost(state, inv, loc)) return { ok: false, msg: '没能支付探索的额外代价' };
    }
    const deck = state.explorationDeck || [];
    if (!deck.length) return { ok: false, msg: '探索牌库已经空了' };
    let placed = null;
    let treachery = null;
    const aside = [];
    while (deck.length) {
      const entry = deck.shift();
      if (entry.kind === 'treachery') { treachery = entry; break; }
      const cardId = entry.id || entry;
      const def = bbAncientDefs[cardId];
      if (!def) continue;
      if (def.symbol !== cur.symbol) { aside.push({ kind: 'location', id: cardId }); continue; }
      placed = bbPlaceAncient(state, cur.id, cardId, rng);
      break;
    }
    state.explorationSetAside = aside.concat(state.explorationSetAside || []);
    const returnAside = () => {
      const back = state.explorationSetAside || [];
      state.explorationDeck = shuffle((state.explorationDeck || []).concat(back), rng);
      state.explorationSetAside = [];
    };
    if (placed) {
      returnAside();
      inv.location = placed.id;
      state.flags.bbLastExplorer = inv.id;
      E.helpers.log(state, '探索成功：' + placed.name + ' 取代了' + ((state.bbUnder[placed.id] || {}).name || '现代地点') + '。');
      if (state.act.stage === 1 && state.act.cardId === '04165') {
        E.helpers.advanceAct(state);
      }
      return { text: '探索成功：' + placed.name };
    }
    if (treachery) {
      returnAside();
      const card = { key: treachery.id, id: treachery.id, name: (E.CARDS[treachery.id] || {}).name || treachery.id };
      E.helpers.runEncounterEffect(treachery.effect, state, card, rng, inv);
      E.helpers.log(state, '探索被 ' + card.name + ' 打断。');
      return { text: '探索被遭遇打断' };
    }
    returnAside();
    return { ok: false, msg: '探索牌库里没有匹配符号的地点' };
  }
  function bbBlockedByHand(state, locId) {
    if (!locId) return false;
    return (state.enemies || []).some((e) => e.handOfBrotherhood && e.health > 0 && !e.exhausted
      && (e.location === locId || ((state.locations[e.location] || {}).links || []).indexOf(locId) >= 0));
  }
  const bbAbilities = {
    bb_temple: {
      label: '探索（2 行动）', cost: 2,
      can: (st, inv, loc) => bbBlockedByHand(st, loc.id) ? '兄弟会之手封锁了这里的行动能力' : null,
      use: (st, inv, loc, rng) => bbExplore(st, inv, loc, rng, null)
    },
    bb_cathedral: {
      label: '大都会教堂：探索或祈祷', cost: 1,
      can: (st, inv, loc) => bbBlockedByHand(st, loc.id) ? '兄弟会之手封锁了这里的行动能力' : null,
      use: (st, inv, loc, rng) => {
        const opts = [{ key: 'pray', label: '祈祷：受 1 恐惧，抽 2 张牌' }];
        if (inv.hand.length >= 6) opts.push({ key: 'explore', label: '探索（手牌≥6）' });
        st.pendingChoice = {
          id: 'bb_cathedral', inv: inv.id, invName: inv.name,
          title: '大都会教堂', text: '选择一项地点行动。',
          options: opts
        };
        return { text: '选择大都会教堂行动' };
      }
    },
    bb_park: {
      label: '探索（意志 3）', cost: 1,
      can: (st, inv, loc) => bbBlockedByHand(st, loc.id) ? '兄弟会之手封锁了这里的行动能力' : null,
      use: (st, inv, loc, rng) => {
        return E.helpers.runTestThen(st, 'will', 3, rng, { inv: inv }, (ok) => {
        if (!ok) return { text: '探索检定失败' };
        return bbExplore(st, inv, loc, rng, null);
        });
      }
    },
    bb_zocalo: {
      label: '探索（弃总费用≥5）', cost: 1,
      can: (st, inv, loc) => {
        if (bbBlockedByHand(st, loc.id)) return '兄弟会之手封锁了这里的行动能力';
        const total = (inv.hand || []).reduce((n, id) => n + (Number((E.CARDS[id] || {}).cost) || 0), 0);
        return total < 5 ? '手牌总费用不足 5，不能探索索卡洛广场' : null;
      },
      use: (st, inv, loc, rng) => {
        let due = 5;
        const sorted = (inv.hand || []).slice().sort((a, b) => (Number((E.CARDS[a] || {}).cost) || 0) - (Number((E.CARDS[b] || {}).cost) || 0));
        const picking = [];
        sorted.forEach((id) => {
          if (due <= 0) return;
          picking.push(id);
          due -= Math.max(0, Number((E.CARDS[id] || {}).cost) || 0);
        });
        picking.forEach((id) => {
          const i = inv.hand.indexOf(id);
          if (i >= 0) inv.discard.push(inv.hand.splice(i, 1)[0]);
        });
        return bbExplore(st, inv, loc, rng, null);
      }
    },
    bb_xochimilco: {
      label: '探索（花 3 资源）', cost: 1,
      can: (st, inv, loc) => {
        if (bbBlockedByHand(st, loc.id)) return '兄弟会之手封锁了这里的行动能力';
        return (Number(inv.resources) || 0) < 3 ? '资源不足 3，不能探索霍奇米尔科' : null;
      },
      use: (st, inv, loc, rng) => {
        inv.resources = Math.max(0, (Number(inv.resources) || 0) - 3);
        return bbExplore(st, inv, loc, rng, null);
      }
    },
    bb_coyoacan: {
      label: '探索（受 1 伤或 1 恐）', cost: 1,
      can: (st, inv, loc) => bbBlockedByHand(st, loc.id) ? '兄弟会之手封锁了这里的行动能力' : null,
      use: (st, inv, loc, rng) => {
        st.pendingChoice = {
          id: 'bb_coyoacan', inv: inv.id, invName: inv.name,
          title: '科约阿坎区', text: '选择受到 1 点伤害或 1 点恐惧，然后探索。',
          options: [
            { key: 'damage', label: '受到 1 点伤害' },
            { key: 'horror', label: '受到 1 点恐惧' }
          ]
        };
        return { text: '选择科约阿坎的探索代价' };
      }
    }
  };
  bb.locationAbilities = bbAbilities;

  function bbDiscoverGroup(state, loc, n, inv) {
    let total = 0;
    bbLiving(state).filter((p) => p.location === loc.id).forEach((p) => {
      const take = Math.min(Number(n) || 0, Number(loc.clues) || 0);
      if (take <= 0) return;
      loc.clues -= take;
      E.helpers.gainClues(state, p, take, loc);
      total += take;
    });
    E.helpers.log(state, (inv ? inv.name : '调查员') + ' 在' + loc.name + '发现 ' + total + ' 个线索。');
    return total;
  }
  bb.locationAbilityFor = (state, loc) => {
    if (!loc) return null;
    if (bbAbilities[loc.id] && !loc.ancient) return bbAbilities[loc.id];
    const roundKey = (id) => 'bb_ab_' + id + '_' + state.round;
    if (loc.cardId === '04175') {
      return {
        label: '弱点洗回牌库，发现 2 线索（每轮一次）', cost: 1,
        can: (st) => st.flags[roundKey('04175')] ? '本轮已经使用过这个行动' : null,
        use: (st, inv, l) => {
          const weakness = (inv.discard || []).find((id) => /weakness/i.test(String((E.CARDS[id] || {}).subtype || '')));
          if (!weakness) return { ok: false, msg: '弃牌堆里没有弱点' };
          inv.discard = inv.discard.filter((id) => id !== weakness);
          inv.deck = shuffle((inv.deck || []).concat([weakness]), st.rng || Math.random);
          st.flags[roundKey('04175')] = true;
          bbDiscoverGroup(st, l, 2, inv);
          return { text: '把弱点洗回牌库，发现 2 个线索' };
        }
      };
    }
    if (loc.cardId === '04177') {
      return {
        label: '给敌人 1 毁灭，发现 2 线索（每轮一次）', cost: 1,
        can: (st) => !(st.enemies || []).some((e) => e.health > 0) ? '场上没有敌人' : (st.flags[roundKey('04177')] ? '本轮已经使用过这个行动' : null),
        use: (st, inv, l) => {
          st.pendingChoice = {
            id: 'bb_04177', inv: inv.id, invName: inv.name,
            title: '特诺奇蒂特兰神庙', text: '选择一个敌人放置 1 个毁灭标记，然后发现 2 个线索。',
            options: (st.enemies || []).filter((e) => e.health > 0).map((e) => ({ key: 'enemy:' + e.id, label: e.name }))
          };
          return { text: '选择神庙行动的目标敌人' };
        }
      };
    }
    if (loc.cardId === '04178') {
      return {
        label: '弃 3 张手牌，发现 2 线索（每轮一次）', cost: 1,
        can: (st, inv) => inv.hand.length < 3 ? '手牌不足 3 张' : (st.flags[roundKey('04178')] ? '本轮已经使用过这个行动' : null),
        use: (st, inv, l) => {
          for (let i = 0; i < 3 && inv.hand.length; i++) {
            const idx = Math.floor((st.rng || Math.random)() * inv.hand.length);
            inv.discard.push(inv.hand.splice(idx, 1)[0]);
          }
          st.flags[roundKey('04178')] = true;
          bbDiscoverGroup(st, l, 2, inv);
          return { text: '弃 3 张手牌，发现 2 个线索' };
        }
      };
    }
    if (loc.cardId === '04184') {
      return {
        label: '牌库为空时发现全部线索', cost: 1,
        can: (st, inv, l) => (inv.deck || []).length ? '牌库还不为空' : ((Number(l && l.clues) || 0) > 0 ? null : '这里没有线索'),
        use: (st, inv, l) => {
          if ((l.clues || 0) <= 0) return { ok: false, msg: '这里没有线索' };
          bbDiscoverGroup(st, l, l.clues, inv);
          return { text: '圣林：发现这里全部线索' };
        }
      };
    }
    return null;
  };

  bb.cardCostModifier = (state, inv, card, loc) => {
    return loc && loc.cardId === '04185' ? 2 : 0;
  };
  bb.resourceGainBlocked = (state, inv, loc) => !!(loc && loc.cardId === '04172');
  bb.investigateBlocked = (state, inv, loc) => {
    if ((inv.threats || []).some((t) => t.cardId === '04097')
      && (state.enemies || []).some((e) => e.location === loc.id && (Number(e.doom) || 0) > 0)) {
      return '力量真言：所在地点有带毁灭的敌人，不能发现线索';
    }
    if ((state.enemies || []).some((e) => e.padma && e.health > 0 && !e.exhausted) && loc.ancient) {
      return '帕德玛·阿姆丽塔处于重整状态，古代地点不能发现线索';
    }
    return null;
  };
  bb.damageZeroed = (state, inv, e) => {
    if (e.location !== inv.location) return false;
    if ((inv.threats || []).some((t) => t.cardId === '04097') && (Number(e.doom) || 0) > 0) return true;
    return false;
  };
  bb.shroudModifier = (state, inv, loc, base) => {
    let n = Number(base) || 0;
    if (loc.cardId === '04176' && (inv.maxHealth - (Number(inv.damage) || 0)) <= 3) n -= 2;
    if (loc.cardId === '04183' && ((inv.maxSanity - (Number(inv.sanityPenalty) || 0)) - (Number(inv.horror) || 0)) <= 3) n -= 2;
    if (loc.cardId === '04180') {
      if ((state.enemies || []).some((e) => e.location === loc.id && e.health > 0 && e.exhausted)) n -= 3;
    }
    if (loc.cardId === '04181') n += Number(loc.resources) || 0;
    if (loc.cardId === '04182') n += 2 * (Number(inv.actions) || 0);
    if (loc.cardId === '04185') n -= (inv.assets || []).length;
    return n;
  };
  bb.revealAnotherToken = (state, token) => token === 'cultist' || token === 'tablet';
  bb.tokenRules = {
    skull: (state) => {
      const inv = state.inv;
      const loc = inv && state.locations[inv.location];
      return loc && loc.ancient ? -3 : -1;
    },
    elder: -4
  };
  /* ---------------- 04205 久远腹地（上） Heart of the Elders, Part 1 ----------------
     官方资料：战役指南 p26–29；04205–04228 卡面与 ArkhamDB 原文；
     探索牌库 6 张单面丛林 + 随机 1 张遗迹 + Pitfall / Ants! / Lost in the Wilds / Low on Supplies。 */
  const HOTE_SYMBOLS = ['red', 'green', 'purple', 'blue', 'orange', 'slash', 'yellow'];
  E.registerScenarioCards({
    '04206': { id: '04206', type: 'location', name: '昆扬之口', englishName: "Mouth of K'n-yan", shroud: 2, clues: 0, traits: '洞穴', text: '行动：撤退。\n行动：检查补给。如果你带有指南针，查看探索牌库顶的 3 张卡牌。将其中 1 张放在牌库底，其余 2 张按任意顺序放在牌库顶。', backText: '行动：检查补给。如果你带有地图，查看探索牌库顶的 2 张卡牌。弃掉其中所有诡计卡牌。混洗探索牌库。' },
    '04207': { id: '04207', type: 'agenda', name: '丛林之心', englishName: "The Jungle's Heart", doom: 5, text: '行动：探索。抽取探索牌库顶牌。如果它是相连地点，将其置入游戏并移动至该地点。', backText: '将遭遇弃牌堆洗入遭遇牌库。队长选择一名调查员担任队伍的瞭望员。该调查员检查补给。如果瞭望员带有双筒望远镜，他不会受到任何影响；否则，从遭遇牌库顶弃牌直到弃掉一张敌人，在该瞭望员所在地点生成该敌人。' },
    '04208': { id: '04208', type: 'agenda', name: '落日', englishName: 'Setting Sun', doom: 5, text: '行动：探索。抽取探索牌库顶牌。如果它是相连地点，将其置入游戏并移动至该地点。', backText: '每名存活调查员立即撤退。' },
    '04209': { id: '04209', type: 'act', name: '寻找图案', englishName: 'Search for the Pattern', clues: 2, text: '', backText: '' },
    '04209b': { id: '04209b', type: 'enemy', name: '翼蛇', englishName: 'The Winged Serpent', fight: 8, evade: 5, damage: 1, horror: 1, traits: '怪物. 蛇族. 精英', text: '生成 - 昆扬之口。警戒。猎手。庞大。不能被击败。不能进行趁乱攻击。\n强制 - 在昆扬之口放置支柱标记后：横置翼蛇。本轮维持阶段它不重整。' },
    '04210': { id: '04210', type: 'act', name: '开启巨口', englishName: 'Opening the Maw', clues: 0, text: '行动：在昆扬之口的调查员组队花费 1[per_investigator] 线索：解开一块拼图。在昆扬之口放置 1 个资源，作为支柱标记。\n目标 - 解开六根支柱的谜题。如果昆扬之口有 6 个支柱标记，推进到场景 2b。', backText: '（→R1）' },
    '04215': { id: '04215', type: 'treachery', name: '陷阱', englishName: 'Pitfall', traits: '陷阱', text: '险境。\n显现 - 你必须选择一项：检定[agility](3)尝试跳过缺口，每失败 1 点受到 1 点伤害；或将陷阱洗回探索牌库。如果陷阱是从探索牌库抽出的，你不能选择后者。' },
    '04216': { id: '04216', type: 'treachery', name: '毒孢子', englishName: 'Poisonous Spores', traits: '危险', text: '显现 - 附属到你所在地点。\n强制 - 在回合结束时：附属地点每名中毒调查员受到 2 点恐惧；每名未中毒调查员改为将一张放在一边的中毒弱点置入其威胁区。弃掉毒孢子。' },
    '04217': { id: '04217', type: 'location', name: '饱经时间摧残的树林', englishName: 'Time-Wracked Woods', shroud: 4, clues: 2, victory: 1, traits: '丛林', text: '行动，行动：选择胜利区中一张带有复仇值且非精英的卡牌，将其放入遭遇弃牌堆。（团队每局一次。）' },
    '04218': { id: '04218', type: 'location', name: '石祭坛', englishName: 'Stone Altar', shroud: 3, clues: 1, victory: 1, traits: '古代. 遗迹', text: '强制 - 在你进入石祭坛后：从混乱袋随机揭示一个标记。如果你揭示古神印记、骷髅、邪教徒、石板、旧日或自动失败，失去 1 个行动。如果不能，受到 1 点恐惧。' },
    '04219': { id: '04219', type: 'enemy', name: '顶生绞杀藤', englishName: 'Apex Strangleweed', fight: 3, evade: 3, health: 6, damage: 1, horror: 1, victory: 1, traits: '生物. 植物', text: '警戒。反击。\n强制 - 顶生绞杀藤对你进行趁乱攻击后：检查补给。如果你没有随身小刀，失去所有剩余行动并结束回合。' },
    '04220': { id: '04220', type: 'enemy', name: '蛇怪', englishName: 'Basilisk', fight: 4, evade: 4, health: 4, damage: 2, horror: 0, traits: '怪物. 蛇族', text: '猎物 - 离昆扬之口最近的调查员。猎手。\n强制 - 在昆扬之口放置支柱标记后：将一张蛇怪洗入遭遇牌库。（每轮最多一次。）' },
    '04221': { id: '04221', type: 'treachery', name: '蚂蚁！', englishName: 'Ants!', traits: '危险', text: '显现 - 检定[agility](4)。每失败 1 点，随机弃掉 1 张手牌，或选择弃掉场上的一张卡牌。' },
    '04222': { id: '04222', type: 'location', name: '广阔通道', englishName: 'Vast Passages', shroud: 2, clues: 1, victory: 1, traits: '古代. 洞穴', text: '作为你在广阔通道探索的额外费用，检查补给。如果此地点没有调查员带有双筒望远镜，你必须额外花费 1 个行动。' },
    '04223': { id: '04223', type: 'location', name: '偶像大厅', englishName: 'Hall of Idolatry', shroud: 3, clues: 2, victory: 1, traits: '古代. 洞穴', text: '强制 - 在你通过成功探索将偶像大厅置入游戏后：检查战役记录。如果“伊格之怒”有至少 5 个计数，抽取遭遇牌库顶 1 张卡牌（至少 10 个计数则改为 2 张）。' },
    '04224': { id: '04224', type: 'location', name: '黑暗空穴', englishName: 'Dark Hollow', shroud: 3, clues: 1, victory: 1, traits: '古代. 洞穴', text: '强制 - 在黑暗空穴进入游戏后：检查补给。如果没有调查员带有地图，在黑暗空穴额外放置 1[per_investigator] 个线索。' },
    '04225': { id: '04225', type: 'location', name: '危险峡谷', englishName: 'Perilous Gulch', shroud: 4, clues: 1, victory: 1, traits: '古代. 洞穴', text: '强制 - 在你调查危险峡谷检定失败后：检查补给。如果此地点没有调查员带有绳索，在危险峡谷放置 1 个毁灭标记。' },
    '04226': { id: '04226', type: 'location', name: '水晶柱', englishName: 'Crystal Pillars', shroud: 1, clues: 2, victory: 1, traits: '古代. 洞穴', text: '强制 - 在你进入水晶柱后：检定[willpower](1)。胜利区每有 1 点复仇值，此检定难度 +1。如果失败，受到 1 点伤害和 1 点恐惧。' },
    '04227': { id: '04227', type: 'location', name: '通往约斯的下行路', englishName: 'Descent to Yoth', shroud: 3, clues: 0, victory: 2, traits: '古代. 洞穴', text: '强制 - 在通往约斯的下行路进入游戏后：每名调查员必须选择在通往约斯的下行路放置 1 个毁灭标记，或抽取遭遇牌库顶 2 张卡牌。\n反应 - 在你成功调查通往约斯的下行路后：你可以不发现线索，改为将下行路上的 1 个毁灭标记翻至线索面。' }
  });

  const hoteJungle = ['04217', '04222', '04223', '04224', '04225', '04226'];
  const hoteRuins = ['04074', '04075', '04218'];
  const hoteLocations = {
    '04206': {
      cardId: '04206', name: '昆扬之口', shroud: 2, clues: 0, symbol: 'mouth',
      connectionSymbols: HOTE_SYMBOLS.slice(), traits: '洞穴', revealed: true
    },
    '04217': { cardId: '04217', name: '饱经时间摧残的树林', shroud: 4, clues: 2, victory: 1, symbol: 'red', connectionSymbols: ['red', 'green', 'purple'], traits: '丛林', inPlay: false },
    '04222': { cardId: '04222', name: '广阔通道', shroud: 2, clues: 1, victory: 1, symbol: 'slash', connectionSymbols: ['slash', 'blue', 'green', 'red', 'purple'], traits: '古代. 洞穴', inPlay: false },
    '04223': { cardId: '04223', name: '偶像大厅', shroud: 3, clues: 2, victory: 1, symbol: 'orange', connectionSymbols: ['orange', 'blue', 'yellow'], traits: '古代. 洞穴', inPlay: false },
    '04224': { cardId: '04224', name: '黑暗空穴', shroud: 3, clues: 1, victory: 1, symbol: 'slash', connectionSymbols: ['slash', 'yellow', 'red'], traits: '古代. 洞穴', inPlay: false },
    '04225': { cardId: '04225', name: '危险峡谷', shroud: 4, clues: 1, victory: 1, symbol: 'slash', connectionSymbols: ['slash', 'yellow', 'purple'], traits: '古代. 洞穴', inPlay: false },
    '04226': { cardId: '04226', name: '水晶柱', shroud: 1, clues: 2, victory: 1, symbol: 'orange', connectionSymbols: ['orange', 'green', 'yellow'], traits: '古代. 洞穴', inPlay: false },
    '04218': { cardId: '04218', name: '石祭坛', shroud: 3, clues: 1, victory: 1, symbol: 'blue', connectionSymbols: ['blue', 'orange', 'slash'], traits: '古代. 遗迹', inPlay: false },
    '04074': { cardId: '04074', name: '尖牙神庙', shroud: 2, clues: 1, victory: 2, symbol: 'red', connectionSymbols: ['red', 'blue', 'slash'], traits: '古代. 遗迹', inPlay: false },
    '04075': { cardId: '04075', name: '蔓生遗迹', shroud: 5, clues: 1, victory: 2, symbol: 'purple', connectionSymbols: ['purple', 'orange', 'slash'], traits: '古代. 遗迹', inPlay: false }
  };
  Object.keys(hoteLocations).forEach((id) => {
    if (Number(hoteLocations[id].clues) > 0) hoteLocations[id].cluesPerInvestigator = true;
  });
  const hoteEncounterSpec = [
    { id: '04219', key: 'hoteApex', quantity: 2 },
    { id: '04220', key: 'hoteBasilisk', quantity: 2 },
    { id: '04221', effect: 'hoteAnts', quantity: 3 },
    { id: '04215', effect: 'hotePitfall', peril: true, quantity: 3 },
    { id: '04216', effect: 'hoteSpores', quantity: 3 },
    { id: '04076', effect: 'tfaOvergrowth', quantity: 2 },
    { id: '04077', effect: 'tfaVoiceJungle', quantity: 2 },
    { id: '04078', key: 'tfaPitViper', quantity: 3 },
    { id: '04079', key: 'tfaBoa', quantity: 1 },
    { id: '04080', effect: 'tfaSnakeBite', quantity: 3 },
    { id: '04081', effect: 'tfaLostWilds', quantity: 3 },
    { id: '04082', effect: 'tfaLowSupplies', peril: true, quantity: 2 },
    { id: '04101', effect: 'tfaCreepingPoison', surge: true, quantity: 2 }
  ];

  const hote = E.defineScenario({
    key: 'oa_04205', scenarioId: '04205',
    chapter: 'The Forgotten Age · 第五章 · 久远腹地（上）',
    name: '久远腹地（上）', englishName: 'Heart of the Elders, Part 1', subtitle: 'Heart of the Elders, Part 1',
    campaign: 'The Forgotten Age', fidelity: 'manual', order: 5, xp: 0, next: 'oa_04205b',
    start: '04206', startLabel: '昆扬之口',
    map: '04206>04217,04222,04223,04224,04225,04226,04218,04074,04075',
    explore: true, resignAt: ['04206'], resignMark: true, resignResolution: 'REPLAY',
    chaosBag: ['+1', '0', '0', '0', '-1', '-2', '-2', '-3', '-5', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto_fail', 'elder_sign'],
    locations: hoteLocations,
    enemies: {
      hoteWinged: { card: '04209b', name: '翼蛇', fight: 8, evade: 5, health: 99, hideHealth: true, damage: 1, horror: 1, alert: true, hunter: true, massive: true, noAoO: true, cannotDefeat: true, cannotBeDefeated: true, elite: true, traits: '怪物. 蛇族. 精英', text: '生成 - 昆扬之口。警戒。猎手。庞大。不能被击败。不能进行趁乱攻击。' },
      hoteApex: { card: '04219', name: '顶生绞杀藤', fight: 3, evade: 3, health: 6, damage: 1, horror: 1, alert: true, retaliate: true, victory: 1, traits: '生物. 植物', text: '警戒。反击。趁乱攻击后若没有随身小刀，失去所有行动。' },
      hoteBasilisk: { card: '04220', name: '蛇怪', fight: 4, evade: 4, health: 4, damage: 2, horror: 0, vengeance: 2, hunter: true, preyNearestMouth: true, traits: '怪物. 蛇族', text: '猎物 - 离昆扬之口最近。猎手。每次放置支柱后洗一张副本身入遭遇牌库（每轮一次）。' }
    },
    act: [
      { id: '04209', cardId: '04209', clues: 2, cluesPerInvestigator: true, label: '场景 1 · 寻找图案' },
      { id: '04210', cardId: '04210', clues: 0, label: '场景 2 · 开启巨口', resolution: 'R1' }
    ],
    agenda: [
      { id: '04207', doom: 5, label: '议程 1 · 丛林之心' },
      { id: '04208', doom: 5, label: '议程 2 · 落日', terminal: true }
    ],
    encounters: hoteEncounterSpec,
    resolutions: {
      R1: { label: 'R1 · 进入昆扬', result: 'win', text: '六根石柱依次沉入地下，大地停止震动。翼蛇发出一声愤怒的尖啸，飞过树线消失在天际。你们走进昆扬的巨口。', xp: 0,
        apply: (st) => {
          st.flags.tfaJungleWatches = (st.victoryDisplay || []).filter((c) => Number(c.vengeance) > 0)
            .map((c) => ({ id: c.id, name: c.name, vengeance: Number(c.vengeance) || 0, victory: Number(c.victory) || Number((E.SCENARIO_FACTS[c.id] || {}).victory) || 0 }));
          st.flags.tfaJungleWatchesNames = st.flags.tfaJungleWatches.map((c) => c.name).join('、');
          E.helpers.log(st, '战役记录：丛林在注视（' + (st.flags.tfaJungleWatchesNames || '无') + '）。本段不记伊格之怒。');
        } },
      REPLAY: { label: '未达成 R1 · 必须重玩 Part 1', result: 'lose', text: '丛林太危险了。你们退回熟悉的空地休整；若昆扬之口的支柱比开局更多，把“已知路径数”改为当前支柱数。本局不记经验，必须重玩 Scenario V-A。', xp: 0,
        apply: (st) => {
          const now = hotePillarCount(st);
          if (now > (Number(st.hoteInitialPillars) || 0)) {
            st.flags.tfaKnownPaths = now; st.flags.bbPaths = now;
            E.helpers.log(st, '撤离结算：已知路径改为 ' + now + ' 条。');
          }
        } }
    },
    winText: '你们解开了六根支柱的图案，进入昆扬。',
    loseText: '你们被迫暂时撤离昆扬之口。',
    how: '六张单面丛林地点与一张随机遗迹组成探索牌库；在昆扬之口用行动推进场景 1，凑齐每名调查员 2 线索后翼蛇出现；场景 2 在昆扬之口组队花费线索放置 6 个支柱标记，进入 R1。'
  });

  function hoteLiving(state) { return (state.players || []).filter((p) => !p.defeated && !p.resigned); }
  function hoteSupplies(state, inv, key) {
    return !!((state.tfaSupplies && state.tfaSupplies[key])
      || (inv && inv.supplies && inv.supplies[key])
      || state.flags['supply_' + key]);
  }
  function hoteEntryName(state, entry) {
    if (!entry) return '未知';
    if (entry.kind === 'location') return (state.locations[entry.id] || {}).name || entry.id;
    if (entry.kind === 'treachery') {
      const def = (hote.encounters || []).find((c) => (c.id || c.key) === entry.id) || {};
      return def.name || (E.SCENARIO_FACTS && E.SCENARIO_FACTS[entry.id] && E.SCENARIO_FACTS[entry.id].name) || entry.id;
    }
    return entry.id || '未知';
  }
  function hoteAddThreat(state, inv, entry) {
    if (!inv) return;
    inv.threats = inv.threats || [];
    if (entry.cardId && inv.threats.some((t) => t.cardId === entry.cardId)) return;
    state.threatSeq = (Number(state.threatSeq) || 0) + 1;
    inv.threats.push(Object.assign({ id: state.threatSeq }, entry));
  }
  function hotePoison(state, inv) {
    if (!inv || inv.poisoned) return;
    inv.poisoned = true;
    hoteAddThreat(state, inv, { cardId: '04102', name: '中毒', type: 'permanent', permanent: true, text: '你中毒了。' });
    E.helpers.log(state, inv.name + ' 中毒了（中毒弱点进入威胁区）');
  }
  function hoteMouth(state) { return state.locations['04206'] || null; }
  function hotePillarCount(state) { return Number((hoteMouth(state) || {}).pillars) || 0; }
  function hoteBasiliskRound(state) {
    if (state.flags.hoteBasiliskRound === state.round) return;
    state.flags.hoteBasiliskRound = state.round;
    state.encounter.deck.push({ id: '04220', key: 'hoteBasilisk', quantity: 1 });
    for (let i = state.encounter.deck.length - 1; i > 0; i--) {
      const j = Math.floor((state.rng || Math.random)() * (i + 1));
      const t = state.encounter.deck[i]; state.encounter.deck[i] = state.encounter.deck[j]; state.encounter.deck[j] = t;
    }
    E.helpers.log(state, '蛇怪：一张蛇怪被洗入遭遇牌库（本轮第一次放置支柱）。');
  }
  function hoteAddPillar(state, n) {
    const mouth = hoteMouth(state);
    if (!mouth) return 0;
    const amount = Math.max(1, Number(n) || 1);
    mouth.pillars = (Number(mouth.pillars) || 0) + amount;
    mouth.resources = (Number(mouth.resources) || 0) + amount;
    E.helpers.log(state, '昆扬之口放置 ' + amount + ' 个支柱标记（当前 ' + mouth.pillars + ' / 6）。');
    (state.enemies || []).forEach((e) => {
      if ((e.cardId === '04209b' || e.cardId === '53046b') && e.health > 0) {
        if (e.cardId === '53046b') {
          e.health = Number(e.maxHealth) || Number(e.health) || 99;
          e.damageTaken = 0;
        }
        e.exhausted = true;
        e.noAutoReady = true;
        E.helpers.log(state, (e.cardId === '53046b' ? '新翼蛇' : '翼蛇') + '被支柱的震动震慑，治愈全部伤害、横置且本轮不重整。');
      }
      if (e.cardId === '53047' && mouth.pillars >= 3) {
        e.alert = true;
        e.hunter = true;
      }
    });
    hoteBasiliskRound(state);
    if (mouth.pillars >= 6 && !state.pendingResolution) {
      state.pendingResolution = {
        id: state.scenario + '-pillars',
        title: '六根支柱归位',
        text: '六根石柱依次沉入地下，昆扬之口打开了。',
        choices: ['R1']
      };
      E.helpers.log(state, '六个支柱标记齐全：进入 R1。');
    }
    return amount;
  }
  function hoteStoneAltar(state, inv) {
    const token = E.helpers.pickToken(state);
    const bad = ['elder_sign', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto_fail'].indexOf(String(token)) >= 0;
    if (!bad) return;
    if ((inv.actions || 0) > 0) {
      inv.actions -= 1;
      E.helpers.log(state, '石祭坛：揭示 ' + token + '，失去 1 个行动。');
    } else {
      E.helpers.takeHorror(state, inv, 1);
      E.helpers.log(state, '石祭坛：揭示 ' + token + '，没有行动可失去，改为受 1 点恐惧。');
    }
  }
  function hoteCrystalPillars(state, inv) {
    const diff = 1 + (Number(state.vengeance) || 0);
    E.helpers.runTestThen(state, 'will', diff, state.rng || Math.random, { inv: inv }, (ok) => {
    if (ok) return;
    E.helpers.takeDamage(state, inv, 1);
    if (state.phase !== 'ended') E.helpers.takeHorror(state, inv, 1);
    E.helpers.log(state, '水晶柱：意志检定失败（难度 ' + diff + '），受 1 伤 1 恐。');
    });
  }
  function hoteCompassAsk(state, inv) {
    const top = (state.explorationDeck || []).splice(0, 3);
    if (!top.length) {
      E.helpers.log(state, '探索牌库已空，无法查看。');
      return;
    }
    state.hoteCompassTop = top;
    state.pendingChoice = {
      id: 'hote_compass_bottom', inv: inv.id, invName: inv.name,
      title: '指南针 · 选择放回牌库底的一张',
      text: '查看探索牌库顶 3 张，选择 1 张放在牌库底，其余 2 张按任意顺序放回牌库顶。',
      options: top.map((e, i) => ({ key: 'c' + i, label: hoteEntryName(state, e) }))
    };
  }
  function hoteLookoutAsk(state) {
    const alive = hoteLiving(state);
    if (!alive.length) return;
    if (alive.length === 1) {
      hoteResolveLookout(state, alive[0]);
      return;
    }
    state.pendingChoice = {
      id: 'hote_lookout', inv: null, invName: '队长',
      title: '选择队伍的瞭望员',
      text: '队长选择一名调查员担任瞭望员；该调查员检查补给。',
      options: alive.map((p) => ({ key: p.id, label: p.name }))
    };
  }
  function hoteResolveLookout(state, inv) {
    if (!inv) return;
    if (hoteSupplies(state, inv, 'binoculars')) {
      E.helpers.log(state, inv.name + ' 用双筒望远镜看见了逼近的生物，队伍避开了它。');
      return;
    }
    let enemy = null;
    while ((state.encounter.deck || []).length) {
      const c = state.encounter.deck.shift();
      const def = (hote.encounters || []).find((x) => (x.id || x.key) === (c.id || c.key)) || {};
      const isEnemy = def.id === '04219' || def.id === '04220' || def.key === 'hoteApex' || def.key === 'hoteBasilisk';
      if (isEnemy) { enemy = c; break; }
      state.encounter.discard.push(c);
    }
    if (enemy) {
      const key = enemy.key === 'hoteApex' || enemy.id === '04219' ? 'hoteApex' : 'hoteBasilisk';
      E.helpers.spawnEnemy(state, key, inv.location);
      E.helpers.log(state, '瞭望员没有双筒望远镜：' + (state.enemies.slice(-1)[0] || {}).name + ' 在 ' + state.locations[inv.location].name + ' 生成。');
    } else {
      E.helpers.log(state, '瞭望员没有双筒望远镜，但遭遇牌库中没有敌人。');
    }
  }
  function hoteNearestMouth(state, from) {
    const origin = state.locations[from] || {};
    const nodes = Object.keys(state.locations).filter((id) => id !== '04206' && state.locations[id].inPlay !== false);
    let best = null, bestD = Infinity;
    nodes.forEach((id) => {
      const l = state.locations[id];
      const d = Math.abs((Number(l.x) || 0) - (Number(origin.x) || 0)) + Math.abs((Number(l.y) || 0) - (Number(origin.y) || 0));
      if (d < bestD) { bestD = d; best = id; }
    });
    return best;
  }
  hote.actProgress = (state) => {
    if (state.act.stage === 1) {
      const pool = hoteLiving(state).reduce((n, p) => n + (Number(p.clues) || 0), 0);
      const need = Number(state.act.clues) || 0;
      return { text: '线索 ' + pool + ' / ' + need, value: pool, max: need || 1 };
    }
    if (state.act.stage === 2) {
      const n = hotePillarCount(state);
      return { text: '支柱 ' + n + ' / 6', value: n, max: 6 };
    }
    return { text: '', value: 0, max: 1 };
  };
  hote.locationAbilityFor = (state, loc) => {
    if (!loc) return null;
    if (loc.id === '04206') {
      if (state.act.stage >= 2) {
        return {
          label: '行动：解开一块拼图（组队 ' + hoteLiving(state).length + ' 线索）', cost: 1,
          can: (st, inv, l) => {
            if (st.act.stage < 2) return '场景 2 才能解拼图';
            if (inv.location !== l.id) return '必须先在昆扬之口';
            const need = hoteLiving(st).length;
            const have = hoteLiving(st).filter((p) => p.location === l.id).reduce((n, p) => n + (Number(p.clues) || 0), 0);
            return have >= need ? null : '线索还不够（需要 ' + need + '）';
          },
          use: (st, inv, l) => {
            const need = hoteLiving(st).length;
            let due = need;
            for (const p of hoteLiving(st).filter((x) => x.location === l.id)) {
              const take = Math.min(due, Number(p.clues) || 0);
              p.clues -= take; due -= take;
              if (!due) break;
            }
            hoteAddPillar(st, 1);
            return { text: '解开一块拼图，昆扬之口获得 1 个支柱标记。' };
          }
        };
      }
      return {
        label: '行动：检查补给（指南针）：查看探索牌库顶 3 张', cost: 1,
        can: (st, inv) => hoteSupplies(st, inv, 'compass') ? null : '你没有指南针',
        use: (st, inv) => { hoteCompassAsk(st, inv); return { text: '你用指南针查看探索牌库顶。' }; }
      };
    }
    if (loc.cardId === '04217') {
      const victims = (state.victoryDisplay || []).filter((c) => Number(c.vengeance) > 0 && !/精英|Elite/i.test(String(c.name || '')) && !(E.CARDS[c.id] || {}).elite);
      return {
        label: '行动，行动：把胜利区一张带复仇的卡放入遭遇弃牌堆', cost: 2,
        can: (st, inv, l) => {
          if (st.flags.hoteTimeWrackedUsed) return '本局已经用过一次';
          if (inv.location !== l.id) return '必须在此地点';
          return victims.length ? null : '胜利区没有符合条件的卡';
        },
        use: (st, inv, l) => {
          if (victims.length === 1) {
            hoteMoveVengeanceToDiscard(st, victims[0]);
            return { text: '一张带复仇的卡被时间冲走。' };
          }
          st.pendingChoice = {
            id: 'hote_vengeance', inv: inv.id, invName: inv.name,
            title: '选择一张带复仇值的卡',
            text: '将其从胜利区放入遭遇弃牌堆。',
            options: victims.map((c, i) => ({ key: 'v' + i, label: c.name }))
          };
          return { text: '选择要移除的卡。' };
        }
      };
    }
    return null;
  };
  function hoteMoveVengeanceToDiscard(state, entry) {
    const i = (state.victoryDisplay || []).indexOf(entry);
    if (i < 0) return;
    state.victoryDisplay.splice(i, 1);
    state.vengeance = Math.max(0, (Number(state.vengeance) || 0) - (Number(entry.vengeance) || 0));
    state.encounter.discard.push({ id: entry.id, name: entry.name });
    state.flags.hoteTimeWrackedUsed = true;
    E.helpers.log(state, '饱经时间摧残的树林：' + entry.name + ' 从胜利区放入遭遇弃牌堆。');
  }
  hote.setup = [
    { op: 'log', text: '开局：从昆扬之口出发；6 张丛林地点 + 随机 1 张遗迹组成探索牌库上层，陷阱/蚂蚁/迷失荒野/补给短缺混入；支柱谜题从 0 开始。' }
  ];
  hote.locationAbilities = hote.locationAbilities || {};
  hote.locationAbilities['04206'] = {
    label: '行动：检查补给（指南针）：查看探索牌库顶 3 张', cost: 1,
    use: function (st, inv) { hoteCompassAsk(st, inv); return { text: '你用指南针查看探索牌库顶。' }; }
  };
  hote.hooks.setup = (state, payload) => {
    const rng = (payload && payload.rng) || state.rng || Math.random;
    state.flags = state.flags || {};
    state.tfaSupplies = Object.assign({ map: false, chalk: false, water: false, rope: false, torch: false, compass: false, binoculars: false, pocketknife: false, pickaxe: false }, state.tfaSupplies || {});
    state.chaos = ['+1', '0', '0', '0', '-1', '-2', '-2', '-3', '-5', 'skull', 'skull', 'cultist', 'tablet', 'elder', 'auto', 'elder_sign'];
    state.tokenRules = hote.tokenRules;
    const paths = Math.max(0, Math.min(6, Number(state.flags.bbPaths) || Number(state.flags.tfaKnownPaths) || 0));
    state.flags.hoteKnownPaths = paths;
    Object.keys(state.locations).forEach((id) => {
      state.locations[id].inPlay = false; state.locations[id].revealed = false;
      const spec = hoteLocations[id];
      if (spec && spec.connectionSymbols) state.locations[id].multiSymbols = spec.connectionSymbols.slice();
    });
    const mouth = state.locations['04206'];
    mouth.inPlay = true; mouth.revealed = true;
    mouth.pillars = paths; mouth.resources = paths;
    mouth.connectionSymbols = HOTE_SYMBOLS.slice();
    mouth.links = [];
    hoteLiving(state).forEach((p) => { p.location = '04206'; });
    const ruin = hoteRuins[Math.floor(rng() * hoteRuins.length)];
    state.hoteChosenRuin = ruin;
    state.flags.hoteChosenRuin = ruin;
    const exploration = hoteJungle.map((id) => ({ kind: 'location', id: id }));
    ['04215', '04221', '04081', '04082'].forEach((id) => exploration.push({ kind: 'treachery', id: id, effect: id === '04215' ? 'hotePitfall' : id === '04221' ? 'hoteAnts' : id === '04081' ? 'tfaLostWilds' : 'tfaLowSupplies' }));
    if (state.flags.tfaMappedForward) {
      const loc = state.locations[ruin];
      loc.inPlay = true; loc.revealed = true;
      loc.links = ['04206']; mouth.links.push(ruin);
      E.helpers.log(state, '已探明前行路线：' + loc.name + ' 直接入场。');
    } else {
      exploration.push({ kind: 'location', id: ruin });
    }
    state.explorationDeck = [];
    exploration.forEach((e) => state.explorationDeck.push(e));
    for (let i = state.explorationDeck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = state.explorationDeck[i]; state.explorationDeck[i] = state.explorationDeck[j]; state.explorationDeck[j] = t;
    }
    const deck = [];
    hoteEncounterSpec.forEach((item) => {
      for (let i = 0; i < (Number(item.quantity) || 1); i++) deck.push(Object.assign({}, item, { quantity: 1 }));
    });
    ['04215', '04221', '04081', '04082'].forEach((id) => {
      const i = deck.findIndex((c) => c.id === id);
      if (i >= 0) deck.splice(i, 1);
    });
    state.encounter = { deck: deck, discard: [] };
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = deck[i]; deck[i] = deck[j]; deck[j] = t;
    }
    state.hotePoisonedSetAside = 4;
    state.hoteInitialPillars = paths;
    E.helpers.log(state, '昆扬之口：' + paths + ' 个初始支柱标记；探索牌库 ' + state.explorationDeck.length + ' 张；遭遇牌库 ' + deck.length + ' 张；随机遗迹 ' + state.locations[ruin].name + '。');
    if (paths >= 6) {
      state.pendingResolution = {
        id: state.scenario + '-skip',
        title: '已知六条路径',
        text: '战役记录显示你们已经知道全部六条路径，直接进入 R1。',
        choices: ['R1']
      };
    }
  };
  hote.hooks.actAdvanced = (state, payload) => {
    if (payload && payload.stage === 2 && !state.flags.hoteSerpentSpawned) {
      state.flags.hoteSerpentSpawned = true;
      const e = E.helpers.spawnEnemy(state, 'hoteWinged', '04206');
      if (e) E.helpers.log(state, '翼蛇从云层中降下，在昆扬之口生成。');
    }
  };
  hote.hooks.agendaAdvanced = (state, payload) => {
    if (payload && payload.from === 1) {
      if (state.encounter.discard.length) {
        state.encounter.deck = state.encounter.deck.concat(state.encounter.discard.splice(0));
        for (let i = state.encounter.deck.length - 1; i > 0; i--) {
          const j = Math.floor((state.rng || Math.random)() * (i + 1));
          const t = state.encounter.deck[i]; state.encounter.deck[i] = state.encounter.deck[j]; state.encounter.deck[j] = t;
        }
      }
      hoteLookoutAsk(state);
    }
    if (payload && payload.terminal) {
      hoteLiving(state).forEach((p) => {
        p.resigned = true;
        E.helpers.log(state, p.name + ' 在夜幕降临时撤退。');
      });
      state.pendingResolution = { id: state.scenario + '-night', title: '夜幕降临丛林', text: '每名存活调查员立即撤退。', choices: ['REPLAY'] };
    }
  };
  hote.hooks.explore = (state, payload) => {
    const p = payload || {};
    if (!p.success || !p.location) return;
    const loc = p.location;
    if (loc.cardId === '04218') hoteStoneAltar(state, p.inv);
    if (loc.cardId === '04226') hoteCrystalPillars(state, p.inv);
    if (loc.cardId === '04223') {
      const fury = Number(state.flags.tfaYigFury) || 0;
      const n = fury >= 10 ? 2 : fury >= 5 ? 1 : 0;
      for (let i = 0; i < n; i++) E.helpers.drawEncounter(state, state.rng || Math.random, p.inv);
      if (n) E.helpers.log(state, '偶像大厅：伊格之怒 ' + fury + '，抽取 ' + n + ' 张遭遇。');
    }
    if (loc.cardId === '04224' && !hoteLiving(state).some((x) => hoteSupplies(state, x, 'map'))) {
      const add = hoteLiving(state).length;
      loc.clues = (Number(loc.clues) || 0) + add;
      E.helpers.log(state, '黑暗空穴：无人带地图，额外放置 ' + add + ' 个线索。');
    }
  };
  hote.hooks.enterLocation = (state, payload) => {
    if (!payload || !payload.location || !payload.inv) return;
    if (payload.location.cardId === '04218') hoteStoneAltar(state, payload.inv);
    if (payload.location.cardId === '04226') hoteCrystalPillars(state, payload.inv);
  };
  hote.hooks.investigate = (state, payload) => {
    if (!payload || payload.success || !payload.location || !payload.inv) return;
    if (payload.location.cardId === '04225' && !hoteLiving(state).some((p) => p.location === payload.location.id && hoteSupplies(state, p, 'rope'))) {
      payload.location.doom = (Number(payload.location.doom) || 0) + 1;
      E.helpers.log(state, '危险峡谷：调查失败且无人带绳索，放置 1 个毁灭标记。');
    }
  };
  hote.hooks.enemyAttacked = (state, payload) => {
    const e = payload && payload.enemy, inv = payload && payload.target;
    if (!e || !inv || !payload.attackOfOpportunity || e.cardId !== '04219') return;
    if (!hoteSupplies(state, inv, 'pocketknife')) {
      inv.actions = 0;
      inv.turnDone = true;
      E.helpers.log(state, '顶生绞杀藤趁乱攻击：没有随身小刀，' + inv.name + ' 失去所有行动并结束回合。');
    }
  };
  hote.forceFailToken = (state, token, inv) => token === 'tablet' && !!inv && !!inv.poisoned;
  hote.hooks.testResolved = (state, payload) => {
    if (!payload || payload.success || !payload.inv) return;
    if (payload.token === 'cultist') {
      const loc = state.locations[payload.inv.location];
      if (loc) {
        loc.doom = (Number(loc.doom) || 0) + 1;
        E.helpers.log(state, '邪教徒标记：检定失败，在' + loc.name + '放置 1 个毁灭标记。');
      }
    }
    if (payload.token === 'elder') {
      E.helpers.takeHorror(state, payload.inv, 1);
      E.helpers.log(state, '旧日标记：检定失败，受到 1 点恐惧。');
    }
  };
  hote.hooks.roundEnd = (state) => {
    Object.keys(state.locations).forEach((id) => {
      const loc = state.locations[id];
      if (!loc || !loc.hoteSpores) return;
      hoteLiving(state).filter((p) => p.location === id).forEach((p) => {
        if (p.poisoned) {
          E.helpers.takeHorror(state, p, 2);
          E.helpers.log(state, '毒孢子：中毒的' + p.name + '受到 2 点恐惧。');
        } else {
          hotePoison(state, p);
        }
      });
      loc.hoteSpores = false;
    });
    (state.enemies || []).forEach((e) => {
      if (e.cardId === '04209b' && e.noAutoReady) {
        e.noAutoReady = false;
        e.exhausted = true;
      }
    });
  };
  hote.hooks.choiceResolved = (state, payload) => {
    if (!payload) return;
    const inv = (state.players || []).find((p) => p.id === payload.inv) || state.inv;
    if (payload.id === 'hote_lookout') {
      const scout = (state.players || []).find((p) => p.id === payload.choice);
      hoteResolveLookout(state, scout);
      return;
    }
    if (payload.id === 'hote_compass_bottom') {
      const top = state.hoteCompassTop || [];
      const i = Number(String(payload.choice).replace('c', ''));
      if (!top[i]) return;
      const bottom = top.splice(i, 1)[0];
      state.hoteCompassBottom = bottom;
      state.pendingChoice = {
        id: 'hote_compass_order', inv: inv.id, invName: inv.name,
        title: '指南针 · 选择牌库顶顺序',
        text: '其余两张按选择的顺序放回牌库顶。',
        options: [
          { key: 'ab', label: hoteEntryName(state, top[0]) + ' → ' + hoteEntryName(state, top[1]) },
          { key: 'ba', label: hoteEntryName(state, top[1]) + ' → ' + hoteEntryName(state, top[0]) }
        ]
      };
      return;
    }
    if (payload.id === 'hote_compass_order') {
      const top = state.hoteCompassTop || [];
      const bottom = state.hoteCompassBottom;
      const ordered = payload.choice === 'ba' ? [top[1], top[0]] : [top[0], top[1]];
      state.explorationDeck = (ordered || []).concat(state.explorationDeck || []);
      if (bottom) state.explorationDeck.push(bottom);
      state.hoteCompassTop = null; state.hoteCompassBottom = null;
      E.helpers.log(state, '指南针：' + hoteEntryName(state, bottom) + ' 放牌库底，其余两张放回牌库顶。');
      return;
    }
    if (payload.id === 'hote_vengeance') {
      const i = Number(String(payload.choice).replace('v', ''));
      const entry = (state.victoryDisplay || []).filter((c) => Number(c.vengeance) > 0 && !/精英|Elite/i.test(String(c.name || '')))[i];
      if (entry) hoteMoveVengeanceToDiscard(state, entry);
      return;
    }
    if (payload.id === 'hote_pitfall') {
      if (payload.choice === 'test') {
        E.helpers.runTestThen(state, 'agi', 3, state.rng || Math.random, { inv: inv }, (ok) => {
        if (!ok) {
          const by = Math.max(1, Number((state.lastTest || {}).by) || 1);
          E.helpers.takeDamage(state, inv, by);
          E.helpers.log(state, '陷阱：敏捷检定失败 ' + by + ' 点，受到 ' + by + ' 点伤害。');
        }
        });
      } else {
        state.explorationDeck.push({ kind: 'treachery', id: '04215', effect: 'hotePitfall' });
        for (let i = state.explorationDeck.length - 1; i > 0; i--) {
          const j = Math.floor((state.rng || Math.random)() * (i + 1));
          const t = state.explorationDeck[i]; state.explorationDeck[i] = state.explorationDeck[j]; state.explorationDeck[j] = t;
        }
        E.helpers.log(state, '陷阱被洗回探索牌库。');
      }
    }
  };
  hote.exploreGate = (state, inv, loc) => {
    if (loc && (Number(loc.clues) || 0) > 0) return loc.name + '还有线索，必须先调查完才能探索';
    return null;
  };
  hote.exploreCost = (state, inv, loc) => {
    if (!loc || loc.cardId !== '04222') return 0;
    return hoteLiving(state).some((p) => p.location === loc.id && hoteSupplies(state, p, 'binoculars')) ? 0 : 1;
  };
  hote.tokenRules = {
    skull: (state) => {
      const inv = state.inv;
      const loc = inv && state.locations[inv.location];
      return /洞穴/.test(String((loc || {}).traits || '')) ? -3 : -1;
    },
    cultist: -2,
    tablet: -2,
    elder: -3,
    elder_thing: -3,
    elder_sign: 0,
    auto: -99,
    auto_fail: -99
  };
  hote.hooks.tokenRevealed = null;

  E.registerEncounterEffect('hotePitfall', (state, card, rng, inv) => {
    if (state.explorationDraw) {
      E.helpers.runTestThen(state, 'agi', 3, rng, { inv: inv }, (ok) => {
      if (!ok) {
        const by = Math.max(1, Number((state.lastTest || {}).by) || 1);
        E.helpers.takeDamage(state, inv, by);
        E.helpers.log(state, '陷阱（探索抽出）：敏捷检定失败 ' + by + ' 点，受到 ' + by + ' 点伤害。');
      }
      });
      return;
    }
    state.pendingChoice = {
      id: 'hote_pitfall', inv: inv.id, invName: inv.name,
      title: '陷阱',
      text: '选择跳过缺口，或把陷阱洗回探索牌库。',
      options: [
        { key: 'test', label: '检定敏捷（3），每失败 1 点受 1 伤' },
        { key: 'shuffle', label: '将陷阱洗回探索牌库' }
      ]
    };
  });
  E.registerEncounterEffect('hoteAnts', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'agi', 4, rng, { inv: inv }, (ok) => {
    if (ok) return;
    const by = Math.max(1, Number((state.lastTest || {}).by) || 1);
    for (let i = 0; i < by; i++) {
      if ((inv.hand || []).length) {
        const k = Math.floor((rng || Math.random)() * inv.hand.length);
        inv.discard.push(inv.hand.splice(k, 1)[0]);
        E.helpers.log(state, '蚂蚁！：弃掉 1 张手牌。');
      } else if ((inv.assetInstances || []).length) {
        const a = inv.assetInstances.pop();
        inv.discard.push(a.id);
        E.helpers.log(state, '蚂蚁！：弃掉资产 ' + a.name + '。');
      }
    }
    E.helpers.log(state, '蚂蚁！：敏捷检定失败 ' + by + ' 点。');
    });
  });
  E.registerEncounterEffect('hoteSpores', (state, card, rng, inv) => {
    const loc = state.locations[inv.location];
    if (loc) {
      loc.hoteSpores = true;
      E.helpers.log(state, '毒孢子附属在' + loc.name + '。');
    }
  });
  E.registerEncounterEffect('hoteToYothClue', (state, card, rng, inv) => {
    const loc = state.locations[inv.location];
    if (!loc) return;
    if (loc.cardId === '04227' && (Number(loc.doom) || 0) > 0) {
      loc.doom -= 1;
      loc.clues = (Number(loc.clues) || 0) + 1;
      E.helpers.log(state, '通往约斯的下行路：1 个毁灭标记翻至线索面。');
    }
  });

  /* ---------------- 04205 久远腹地（下） Heart of the Elders, Part 2 ----------------
     官方资料：战役指南 p30–31；04211–04214 / 04222–04228；Part 1 的 R1 直接接入。 */
  E.registerScenarioCards({
    '04206b': { id: '04206b', type: 'location', name: '昆扬之口（深层）', englishName: "Mouth of K'n-yan", shroud: 2, clues: 1, traits: '洞穴', text: '行动：检查补给。如果你带有地图，查看探索牌库顶的 2 张卡牌。弃掉其中所有诡计卡牌。混洗探索牌库。' },
    '04211': { id: '04211', type: 'agenda', name: '孤独的洞窟', englishName: 'The Lonely Caverns', doom: 7, text: '行动：如果你所在地点没有线索：探索。抽取探索牌库顶牌。如果它是相连地点，将其置入游戏并移动至该地点。\n强制 - 当本议程推进时：不要从场上每个地点移除毁灭标记。', backText: '检查战役记录。如果瓦卢西亚的预示者仍然存活：从收藏中找出瓦卢西亚的预示者，将其生成在离所有调查员最远的地点（如果“伊格之怒”有至少 8 个计数，则改为生成在队长所在地点）。它入场时带有战役记录括号中记录的伤害。' },
    '04212': { id: '04212', type: 'agenda', name: '黑暗中的眼睛', englishName: 'Eyes in the Dark', doom: 12, text: '行动：如果你所在地点没有线索：探索。抽取探索牌库顶牌。如果它是相连地点，将其置入游戏并移动至该地点。\n*本议程的毁灭阈值 +1[per_investigator]。', backText: '每名存活调查员被击败，并受到 1 点肉体创伤。' },
    '04213': { id: '04213', type: 'act', name: '被遗忘时代的洞窟', englishName: 'Cavern of the Forgotten Age', clues: 3, cluesPerInvestigator: true, text: '目标 - 在场景 1 中收集线索。', backText: '将通往约斯的下行路洗入探索牌库。\n队长选择一名调查员担任队伍的侦察员。该调查员检查补给。如果侦察员带有粉笔，你们没有绕圈，侦察员不受影响。如果侦察员没有粉笔：在场上每个地点放置 1 个线索（从标记池）；如果侦察员在单面地点，将该地点洗回探索牌库，并把该地点上的每名敌人与调查员移动到离昆扬之口最近的连接地点。' },
    '04214': { id: '04214', type: 'act', name: '深入黑暗', englishName: 'Descent into Dark', clues: 0, text: '目标 - 如果每名存活调查员都在通往约斯的下行路，且该地点没有毁灭标记，你可以推进。', backText: '检查战役记录。如果调查员救出了亚历山卓：（→R1）。如果亚历山卓失踪：（→R2）。' },
    '04227': { id: '04227', type: 'location', name: '通往约斯的下行路', englishName: 'Descent to Yoth', shroud: 3, clues: 0, victory: 2, vengeance: 2, traits: '古代. 洞穴', text: '强制 - 在通往约斯的下行路进入游戏后：每名调查员必须选择在该地点放置 1 个毁灭标记，或抽取遭遇牌库顶 2 张卡牌。\n反应 - 在你成功调查通往约斯的下行路后：你可以不发现线索，改为将该地点的 1 个毁灭标记翻至线索面。' },
    '04228': { id: '04228', type: 'treachery', name: '无路可退', englishName: 'No Turning Back', traits: '危险', text: '显现 - 将无路可退附属到你所在地点或一个连接地点。每个地点仅限 1 张。\n调查员不能进入或离开附属地点。\n行动：检定战力(3)或检查补给。如果你检定成功，或你带有鹤嘴锄，弃掉无路可退。任何在连接地点的调查员都可以启动此能力。' }
  });

  const hote2Rooms = {
    '04206b': { cardId: '04206b', name: '昆扬之口（深层）', shroud: 2, clues: 1, symbol: 'slash', connectionSymbols: ['slash', 'blue', 'green'], traits: '洞穴', revealed: true, cluesPerInvestigator: true, doubleSided: true },
    '04222': { cardId: '04222', name: '广阔通道', shroud: 2, clues: 1, victory: 1, symbol: 'slash', connectionSymbols: ['slash', 'blue', 'green', 'red', 'purple'], traits: '古代. 洞穴', inPlay: false, cluesPerInvestigator: true },
    '04223': { cardId: '04223', name: '偶像大厅', shroud: 3, clues: 2, victory: 1, symbol: 'orange', connectionSymbols: ['orange', 'blue', 'yellow'], traits: '古代. 洞穴', inPlay: false, cluesPerInvestigator: true },
    '04224': { cardId: '04224', name: '黑暗空穴', shroud: 3, clues: 1, victory: 1, symbol: 'slash', connectionSymbols: ['slash', 'yellow', 'red'], traits: '古代. 洞穴', inPlay: false, cluesPerInvestigator: true },
    '04225': { cardId: '04225', name: '危险峡谷', shroud: 4, clues: 1, victory: 1, symbol: 'slash', connectionSymbols: ['slash', 'yellow', 'purple'], traits: '古代. 洞穴', inPlay: false, cluesPerInvestigator: true },
    '04226': { cardId: '04226', name: '水晶柱', shroud: 1, clues: 2, victory: 1, symbol: 'orange', connectionSymbols: ['orange', 'green', 'yellow'], traits: '古代. 洞穴', inPlay: false, cluesPerInvestigator: true },
    '04227': { cardId: '04227', name: '通往约斯的下行路', shroud: 3, clues: 0, victory: 2, vengeance: 2, symbol: 'red', connectionSymbols: ['red', 'purple'], traits: '古代. 洞穴', inPlay: false, doubleSided: true, investigateDoomAsClue: true }
  };
  Object.keys(hote2Rooms).forEach((id) => { hote2Rooms[id].multiSymbols = hote2Rooms[id].connectionSymbols.slice(); });
  const hote2EncounterSpec = [
    { id: '04215', effect: 'hotePitfall', quantity: 3 },
    { id: '04228', effect: 'hote2NoTurningBack', quantity: 3 },
    { id: '04094', effect: 'tfaDeepDark', quantity: 2 },
    { id: '04088', effect: 'tfaFinalMistake', quantity: 2 },
    { id: '04216', effect: 'hoteSpores', quantity: 3 },
    { id: '04083', key: 'tfaBrood', quantity: 2 },
    { id: '04084', key: 'tfaSerpentYoth', quantity: 2 },
    { id: '04085', effect: 'tfaCurseYig', quantity: 2 },
    { id: '04098', key: 'tfaFang', quantity: 2 },
    { id: '04099', effect: 'tfaSnakescourge', quantity: 2 },
    { id: '04100', effect: 'tfaSerpentsCall', quantity: 2 },
    { id: '04092', effect: 'tfaIllOmen', quantity: 2 },
    { id: '04093', effect: 'tfaAncestralFear', quantity: 2 },
    { id: '04089', effect: 'tfaEntombed', quantity: 2 },
    { id: '04101', effect: 'tfaCreepingPoison', quantity: 2 }
  ];

  const hote2 = E.defineScenario({
    key: 'oa_04205b', scenarioId: '04205b',
    chapter: 'The Forgotten Age · 第五章 · 久远腹地（下）',
    name: '久远腹地（下）', englishName: 'Heart of the Elders, Part 2', subtitle: 'Heart of the Elders, Part 2',
    campaign: 'The Forgotten Age', fidelity: 'manual', order: 6, xp: 0, next: 'oa_04237',
    start: '04206b', startLabel: '昆扬之口（深层）',
    map: '04206b>04222,04223,04224,04225,04226;04227>04206b',
    explore: true, resignAt: ['04206b'], resignMark: true, resignResolution: 'R2',
    chaosBag: ['+1', '0', '0', '0', '-1', '-2', '-2', '-3', '-5', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto_fail', 'elder_sign'],
    locations: hote2Rooms,
    enemies: Object.assign({
      hote2Harbinger: { card: '04062', name: '瓦卢西亚的预示者', fight: 3, evade: 3, health: 10, damage: 2, horror: 2, alert: true, hunter: true, retaliate: true, vengeance: 5, elite: true, traits: '类人. 怪物. 蛇族. 精英', text: '警戒。猎手。反击。每次成功攻击或躲避后放置 1 资源；2/人资源时遁去身影。' }
    }, TFA_COMMON_ENEMIES),
    act: [
      { id: '04213', cardId: '04213', clues: 3, cluesPerInvestigator: true, label: '场景 1 · 被遗忘时代的洞窟' },
      { id: '04214', cardId: '04214', clues: 0, label: '场景 2 · 深入黑暗', resolution: 'R2', resolutionByFlag: { tfaAlejandroRescued: 'R1' }, autoAdvance: { custom: (st) => hote2YothReady(st) } }
    ],
    agenda: [
      { id: '04211', doom: 7, label: '议程 1 · 孤独的洞窟' },
      { id: '04212', doom: 12, label: '议程 2 · 黑暗中的眼睛', resolution: 'R2' }
    ],
    encounters: hote2EncounterSpec,
    resolutions: {
      R1: { label: 'R1 · 亚历山卓获救', result: 'win', text: '你们抵达约斯的大门。亚历山卓看着门后的世界，向身后的异形下令：“取走他们的心智。”这是你们最后的人类记忆。', xp: 0, apply: (st) => hote2Finish(st) },
      R2: { label: 'R2 · 亚历山卓失踪', result: 'lose', text: '你们还没跨入下一层洞窟，身后就传来爪节敲击的声音。亚历山卓站在异形群前：“取走他们的心智。”这是你们最后的人类记忆。', xp: 0, defeatSurvivors: true, trauma: { physical: 1, mental: 0 }, apply: (st) => hote2Finish(st) }
    },
    winText: '你们抵达了通往约斯的下行路。',
    loseText: '黑暗中的眼睛夺走了你们的心智。',
    how: '从昆扬之口深层出发，用 9 张探索牌库推进；场景 1 凑齐每名调查员 3 线索后把下行路洗入探索牌库，按粉笔/侦察员结算；场景 2 全员在下行路且无毁灭时推进。'
  });

  function hote2Living(state) { return (state.players || []).filter((p) => !p.defeated && !p.resigned); }
  function hote2Mouth(state) { return state.locations['04206b']; }
  function hote2LocationIsSingle(id) { return id !== '04206b' && id !== '04227'; }
  function hote2YothReady(state) {
    const loc = state.locations['04227'];
    return !!loc && (Number(loc.doom) || 0) === 0
      && hote2Living(state).length > 0
      && hote2Living(state).every((p) => p.location === '04227');
  }
  function hote2EntryFor(id) {
    return { kind: 'location', id: id };
  }
  function hote2AddYoth(state) {
    if (state.flags.hote2YothAdded) return;
    state.flags.hote2YothAdded = true;
    const loc = state.locations['04227'];
    loc.inPlay = false; loc.revealed = false; loc.links = [];
    state.explorationDeck.push({ kind: 'location', id: '04227' });
    for (let i = state.explorationDeck.length - 1; i > 0; i--) {
      const j = Math.floor((state.rng || Math.random)() * (i + 1));
      const t = state.explorationDeck[i]; state.explorationDeck[i] = state.explorationDeck[j]; state.explorationDeck[j] = t;
    }
    E.helpers.log(state, '通往约斯的下行路被洗入探索牌库。');
  }
  function hote2NearestToMouth(state, from) {
    const links = (id) => (state.locations[id] && state.locations[id].links) || [];
    const seen = { '04206b': 0 };
    const q = [['04206b', []]];
    while (q.length) {
      const [id, path] = q.shift();
      if (id === from) return path.length ? path[0] : null;
      links(id).forEach((n) => {
        if (seen[n] != null) return;
        seen[n] = 1;
        q.push([n, path.concat(id)]);
      });
    }
    const origin = state.locations[from] || {};
    let best = null, bestD = Infinity;
    Object.keys(state.locations).forEach((id) => {
      if (id === from || id === '04206b') return;
      const l = state.locations[id] || {};
      const d = Math.abs((Number(l.x) || 0) - (Number(origin.x) || 0)) + Math.abs((Number(l.y) || 0) - (Number(origin.y) || 0));
      if (d < bestD) { bestD = d; best = id; }
    });
    return best;
  }
  function hote2MoveOffLocation(state, from) {
    const dest = hote2NearestToMouth(state, from);
    if (!dest) return;
    (state.players || []).forEach((p) => { if (!p.defeated && p.location === from) p.location = dest; });
    (state.enemies || []).filter((e) => e.health > 0 && e.location === from).forEach((e) => {
      e.location = dest; e.engaged = false; e.engagedWith = [];
    });
    E.helpers.log(state, '该地点的调查员与敌人被移动到' + (state.locations[dest] || {}).name + '。');
  }
  function hote2ResolveScout(state, scout) {
    if (!scout) return;
    const hasChalk = !!((state.tfaSupplies && state.tfaSupplies.chalk) || (scout.supplies && scout.supplies.chalk) || state.flags['supply_chalk']);
    if (hasChalk) {
      E.helpers.log(state, scout.name + ' 带有粉笔，队伍没有绕圈。');
      return;
    }
    Object.keys(state.locations).forEach((id) => {
      const l = state.locations[id];
      if (l && l.inPlay !== false) l.clues = (Number(l.clues) || 0) + 1;
    });
    E.helpers.log(state, '侦察员没有粉笔：场上每个地点放置 1 个线索。');
    const at = scout.location;
    if (at && hote2LocationIsSingle(at)) {
      const loc = state.locations[at];
      hote2MoveOffLocation(state, at);
      loc.inPlay = false; loc.revealed = false; loc.clues = 0; loc.doom = 0;
      (loc.links || []).forEach((n) => {
        const o = state.locations[n];
        if (o) o.links = (o.links || []).filter((x) => x !== at);
      });
      loc.links = [];
      state.explorationDeck.push({ kind: 'location', id: at });
      for (let i = state.explorationDeck.length - 1; i > 0; i--) {
        const j = Math.floor((state.rng || Math.random)() * (i + 1));
        const t = state.explorationDeck[i]; state.explorationDeck[i] = state.explorationDeck[j]; state.explorationDeck[j] = t;
      }
      E.helpers.log(state, at + ' 是单面地点，被洗回探索牌库；人员已撤到最近连接地点。');
    }
  }
  function hote2AskScout(state) {
    const alive = hote2Living(state);
    if (!alive.length) return;
    if (alive.length === 1) { hote2ResolveScout(state, alive[0]); return; }
    state.pendingChoice = {
      id: 'hote2_scout', inv: null, invName: '队长',
      title: '选择队伍的侦察员',
      text: '队长选择一名调查员担任侦察员，然后由他检查补给。',
      options: alive.map((p) => ({ key: p.id, label: p.name }))
    };
  }
  function hote2EnterYoth(state) {
    if (state.flags.hote2YothEntered) return;
    state.flags.hote2YothEntered = true;
    const loc = state.locations['04227'];
    if (loc && !(state.victoryDisplay || []).some((c) => c.id === '04227')) {
      state.victoryDisplay = state.victoryDisplay || [];
      state.victoryDisplay.push({ id: '04227', name: loc.name, victory: 2, vengeance: 2, source: 'location' });
    }
    state.vengeance = (Number(state.vengeance) || 0) + 2;
    state.hote2YothQueue = hote2Living(state).map((p) => p.id);
    state.hote2YothDone = false;
    hote2AskYoth(state);
    E.helpers.log(state, '通往约斯的下行路进入游戏：每名调查员选择放置 1 毁灭或抽 2 遭遇。');
  }
  function hote2AskYoth(state) {
    if (state.flags.hote2YothDone) return;
    const queue = state.hote2YothQueue || [];
    if (!queue.length) {
      state.flags.hote2YothDone = true;
      state.hote2YothActor = null;
      if (state.act.stage >= 2) { /* check below */ }
      return;
    }
    const p = (state.players || []).find((x) => x.id === queue[0]);
    if (!p) { queue.shift(); hote2AskYoth(state); return; }
    state.hote2YothActor = p.id;
    state.pendingChoice = {
      id: 'hote2_yoth', inv: p.id, invName: p.name,
      title: '通往约斯的下行路 · ' + p.name,
      text: '在该地点放置 1 个毁灭标记，或抽取遭遇牌库顶 2 张卡牌。',
      options: [
        { key: 'doom', label: '放置 1 个毁灭标记' },
        { key: 'draw', label: '抽取 2 张遭遇卡' }
      ]
    };
  }
  function hote2AttachNoTurningBack(state, locId) {
    const loc = state.locations[locId];
    if (!loc || loc.nobe) return;
    loc.nobe = true; loc.noEnter = true; loc.noLeave = true;
    E.helpers.log(state, '无路可退附属在' + loc.name + '：不能进入或离开。');
  }
  function hote2DiscardNoTurningBack(state, locId) {
    const loc = state.locations[locId];
    if (!loc) return;
    loc.nobe = false; delete loc.noEnter; delete loc.noLeave;
    E.helpers.log(state, '无路可退被弃掉，' + loc.name + '恢复通行。');
  }
  /* ================= 04237《天机之城 / The City of Archives》 ================= */
  E.registerScenarioCards({
    '04237': { id: '04237', type: 'scenario', name: '天机之城', englishName: 'The City of Archives', text: '标准：骷髅 -1（手牌 5+ 时 -3）；邪教徒/石板 -2，失败把 1 线索放到所在地点；旧日 -3，失败随机弃 1 手牌。', backText: '困难/专家：骷髅 -2（手牌 5+ 自动失败）；邪教徒/石板 -2，把 1 线索放到所在地点；旧日 -3，每失败 1 点随机弃 1 手牌。' },
    '04238': { id: '04238', type: 'agenda', name: '伟大种族之城', englishName: 'City of the Great Race', doom: 5, text: '调查员不能把道具资产置入游戏（包括道具弱点）。', backText: '每名调查员从牌库顶 9 张中搜索至多 2 张道具资产并抽到手中，然后洗牌。将遭遇弃牌堆洗回遭遇牌库。如果保管者在场且未被控制，将其移到线索最多的地点。' },
    '04239': { id: '04239', type: 'agenda', name: '失落的记忆', englishName: 'Lost Memories', doom: 7, text: '每名调查员的手牌上限 -2。', backText: '将遭遇弃牌堆洗回遭遇牌库。如果保管者在场且未被控制，将其移到线索最多的地点。有吊坠的调查员抽 2 张牌，并在本场景余下时间忽略手牌上限降低。' },
    '04240': { id: '04240', type: 'agenda', name: '人性消逝', englishName: 'Humanity Fading', doom: 7, text: '每名调查员的手牌上限 -4。', backText: '每名存活调查员被击败。' },
    '04241': { id: '04241', type: 'act', name: '探索纳克特城', englishName: 'Exploring Pnakotus', clues: 2, text: '每张异形观察者获得隐蔽。', backText: '将 5 张放在一边的地点置入游戏；随机选择其中一个地点，将保管者置入该地点。异形观察者不再隐蔽。' },
    '04242': { id: '04242', type: 'act', name: '限制进入', englishName: 'Restricted Access', clues: 0, text: '目标：以下六项中完成任意三项时必须推进。', backText: '把本卡放入胜利区作为提醒；完成的任务越多，结局越好。' },
    '04243': { id: '04243', type: 'act', name: '收回', englishName: 'Repossession', clues: 0, text: '每张异形观察者获得猎手。花费 1 线索：抽牌，抽 2 张而非 1 张；如果手牌超过上限，再抽 1 张。目标：每名存活调查员手牌至少 10 张时立即推进。', backText: '（→R1）' },
    '04244': { id: '04244', type: 'investigator', name: '异形之躯', englishName: 'Body of a Yithian', text: '你的盟友资产获得异形特性。你向技能检定投入卡牌后，将该卡的技能图标翻倍（每检定一次）。古神印记：+2，抽 1 张牌。' },
    '04245': { id: '04245', type: 'location', name: '访谈室：抵达室', englishName: 'Interview Room: Arrival Chamber', shroud: 2, clues: 0, traits: '古代. 纳克特城', text: '在你于本地点开始回合后，如果本地点有异形敌人：抽 1 张牌。' },
    '04246': { id: '04246', type: 'location', name: '访谈室：拘束室', englishName: 'Interview Room: Restraining Chamber', shroud: 4, clues: 1, victory: 1, traits: '古代. 纳克特城', text: '行动：谈判。检定意志(4)或智力(4)，审问被拘束于此的心智。成功：记录“访谈过对象”；失败：受到 2 点恐惧。' },
    '04247': { id: '04247', type: 'location', name: '访谈室：渗液室', englishName: 'Interview Room: Ichor-Filled Chamber', shroud: 1, clues: 1, victory: 1, traits: '古代. 纳克特城', text: '强制：你进入本地点后，检定意志(3)。每失败 1 点受到 1 点恐惧。' },
    '04248': { id: '04248', type: 'location', name: '纳克特城大厅：北侧走廊', englishName: 'Halls of Pnakotus: Northern Corridors', shroud: 3, clues: 1, traits: '古代. 纳克特城', text: '在你的回合中，选择并弃掉 1 张手牌：移动到另一张纳克特城大厅（每回合一次）。' },
    '04249': { id: '04249', type: 'location', name: '纳克特城大厅：东侧走廊', englishName: 'Halls of Pnakotus: Eastern Corridors', shroud: 3, clues: 1, traits: '古代. 纳克特城', text: '在你的回合中，选择并弃掉 1 张手牌：移动到另一张纳克特城大厅（每回合一次）。' },
    '04250': { id: '04250', type: 'location', name: '纳克特城大厅：西侧走廊', englishName: 'Halls of Pnakotus: Western Corridors', shroud: 3, clues: 1, traits: '古代. 纳克特城', text: '在你的回合中，选择并弃掉 1 张手牌：移动到另一张纳克特城大厅（每回合一次）。' },
    '04251': { id: '04251', type: 'location', name: '大图书馆', englishName: 'Great Library', shroud: 2, clues: 4, traits: '古代. 纳克特城', text: '花费 1 线索：检定智力(3)，解读资料。成功：记录“找到了过程”。强制：回合结束时，如果大图书馆少于 4 线索，补到 4。' },
    '04252': { id: '04252', type: 'location', name: '异形天象仪', englishName: 'Yithian Orrery', shroud: 4, clues: 1, victory: 1, traits: '古代. 纳克特城', text: '如果异形天象仪没有线索：记录“意识到年份”。你在此地时手牌上限 +2。' },
    '04253': { id: '04253', type: 'location', name: '伟大种族的实验室', englishName: 'Laboratory of the Great Race', shroud: 2, clues: 1, traits: '古代. 纳克特城', text: '如果实验室没有线索：检定智力(3)操作附近的装置。成功：记录“启动了装置”；失败：在实验室放置 1 线索。' },
    '04254': { id: '04254', type: 'location', name: '解构室', englishName: 'Deconstruction Room', shroud: 3, clues: 1, victory: 1, traits: '古代. 纳克特城', text: '行动：检定战斗(4)，尝试从异形尸体取回器官。本地点每有 1 线索，难度 +1。成功：记录“解剖了器官”。' },
    '04255': { id: '04255', type: 'location', name: '纳克特城高塔', englishName: 'Towers of Pnakotus', shroud: 2, clues: 2, victory: 2, traits: '古代. 纳克特城', text: '行动：弃掉任意数量手牌，将弃牌堆洗回牌库，抽弃牌数 +1 张牌（每回合一次）。' },
    '04256': { id: '04256', type: 'asset', name: '保管者', englishName: 'The Custodian', traits: '盟友. 异形', text: '调查阶段开始时，如果你控制保管者：其所在地点每名调查员抽 1 张牌。如果无人控制：谈判，检定智力(3)。成功把 1 个线索放到保管者上；然后如果有 1 个线索，取得其控制权。' },
    '04257': { id: '04257', type: 'enemy', name: '大图书馆看守', englishName: 'Keeper of the Great Library', fight: 3, evade: 3, health: 4, damage: 1, horror: 1, traits: '怪物. 异形', text: '生成：大图书馆。警戒。隐蔽。如果有人“找到了过程”或“意识到年份”，失去隐蔽并获得猎手。' },
    '04258': { id: '04258', type: 'enemy', name: '异形科学家', englishName: 'Scientist of Yith', fight: 4, evade: 1, health: 3, damage: 2, horror: 0, traits: '怪物. 异形', text: '生成：伟大种族的实验室。隐蔽。如果有人“启动了装置”或“解剖了器官”，失去隐蔽并获得猎手。' },
    '04259': { id: '04259', type: 'enemy', name: '异形学者', englishName: 'Scholar from Yith', fight: 2, evade: 2, health: 2, damage: 0, horror: 1, traits: '怪物. 异形', text: '猎物：手牌最多者。强制：攻击你时随机弃 2 张手牌。如果其重整且与你交战：谈判，检定智力(3)。成功抽 1 张并躲避；失败它攻击你。' },
    '04260': { id: '04260', type: 'treachery', name: '异形威压', englishName: 'Yithian Presence', traits: '力量. 恐惧', text: '显现：置入你的威胁区。如果你所在地点有异形敌人，你不能调查该地点或触发遭遇卡能力。选择并弃掉 2 张手牌：弃掉本卡。' },
    '04261': { id: '04261', type: 'treachery', name: '残酷审讯', englishName: 'Cruel Interrogations', traits: '创伤. 恐惧', text: '显现：置入你的威胁区。如果有人“访谈过对象”，受到 1 点恐惧并获得涌动。你不能执行抽牌行动。行动：检定意志(2)，成功弃掉本卡。' },
    '04262': { id: '04262', type: 'treachery', name: '失落人性', englishName: 'Lost Humanity', traits: '恐惧', text: '显现：检定意志(5)。每失败 1 点，将牌库顶 1 张移出游戏。如果手牌、牌库、弃牌堆合计少于 10 张，你陷入疯狂。' },
    '04263': { id: '04263', type: 'treachery', name: '囚禁之心', englishName: 'Captive Mind', traits: '咒术', text: '显现：检定意志(0)。无论成功失败，选择并弃掉手牌，直到只剩 X 张；X 为本次检定调整后的技能值。' },
    '04264': { id: '04264', type: 'treachery', name: '灵魂出窍', englishName: 'Out of Body Experience', traits: '疯狂. 悖论', text: '显现：将你手中的每张牌洗回牌库，抽等量牌。将灵魂出窍洗回牌库。' },
    '01163': { id: '01163', type: 'treachery', name: '腐烂遗骸', englishName: 'Rotting Remains', traits: '恐惧', text: '显现：检定意志(3)。每失败 1 点受到 1 点恐惧。' },
    '01164': { id: '01164', type: 'treachery', name: '恐惧冻结', englishName: 'Frozen in Fear', traits: '恐惧', text: '显现：置入你的威胁区。行动：检定意志(3)，成功弃掉本卡；失败失去 1 个行动。' },
    '01165': { id: '01165', type: 'treachery', name: '不谐之声', englishName: 'Dissonant Voices', traits: '恐惧', text: '显现：置入你的威胁区。本回合你不能打出资产或事件。回合结束时弃掉本卡。' },
    '01167': { id: '01167', type: 'treachery', name: '冰寒墓穴', englishName: 'Crypt Chill', traits: '危险', text: '显现：检定意志(4)。失败弃掉 1 个资产；没有资产则受到 2 点伤害。' },
    '01168': { id: '01168', type: 'treachery', name: '迷雾笼罩', englishName: 'Obscuring Fog', traits: '危险', text: '显现：附属到你所在地点。该地点隐匿 +2。成功调查该地点后弃掉本卡。' },
    '01174': { id: '01174', type: 'treachery', name: '上锁的门', englishName: 'Locked Door', traits: '障碍', text: '显现：附属到线索最多且未上锁的地点。该地点不能调查，除非先破门。' },
    '01177': { id: '01177', type: 'enemy', name: '异形观察者', englishName: 'Yithian Observer', fight: 4, evade: 3, health: 4, damage: 1, horror: 1, victory: 1, traits: '怪物. 异形', text: '猎物：手牌最少者。强制：攻击你时随机弃 1 张手牌；如果无法弃牌，本次攻击 +1 伤害 +1 恐惧。胜利 1。' },
    '01178': { id: '01178', type: 'treachery', name: '力量的赠礼', englishName: 'Offer of Power', traits: '契约', text: '显现：你必须选择一项：抽 2 张牌并在当前议程放置 2 毁灭，或受到 2 点恐惧。' }
  });

  const cityLocationDefs = {
    '04245': { cardId: '04245', name: '访谈室：抵达室', shroud: 2, clues: 0, symbol: 'brown', connectionSymbols: ['green'], traits: '古代. 纳克特城', revealed: true },
    '04246': { cardId: '04246', name: '访谈室：拘束室', shroud: 4, clues: 1, victory: 1, symbol: 'brown', connectionSymbols: ['green'], traits: '古代. 纳克特城', revealed: true },
    '04247': { cardId: '04247', name: '访谈室：渗液室', shroud: 1, clues: 1, victory: 1, symbol: 'brown', connectionSymbols: ['green'], traits: '古代. 纳克特城', revealed: true },
    '04248': { cardId: '04248', name: '纳克特城大厅：北侧走廊', shroud: 3, clues: 1, symbol: 'slash', connectionSymbols: ['green', 'red', 'blue'], traits: '古代. 纳克特城', revealed: true },
    '04249': { cardId: '04249', name: '纳克特城大厅：东侧走廊', shroud: 3, clues: 1, symbol: 'green', connectionSymbols: ['slash', 'red', 'brown'], traits: '古代. 纳克特城', revealed: true },
    '04250': { cardId: '04250', name: '纳克特城大厅：西侧走廊', shroud: 3, clues: 1, symbol: 'red', connectionSymbols: ['slash', 'green', 'yellow', 'star'], traits: '古代. 纳克特城', revealed: true },
    '04251': { cardId: '04251', name: '大图书馆', shroud: 2, clues: 4, symbol: 'yellow', connectionSymbols: ['red'], traits: '古代. 纳克特城', inPlay: false },
    '04252': { cardId: '04252', name: '异形天象仪', shroud: 4, clues: 1, victory: 1, symbol: 'purple', connectionSymbols: ['blue'], traits: '古代. 纳克特城', inPlay: false },
    '04253': { cardId: '04253', name: '伟大种族的实验室', shroud: 2, clues: 1, symbol: 'blue', connectionSymbols: ['brown', 'purple', 'slash'], traits: '古代. 纳克特城', inPlay: false },
    '04254': { cardId: '04254', name: '解构室', shroud: 3, clues: 1, victory: 1, symbol: 'slash', connectionSymbols: ['blue'], traits: '古代. 纳克特城', inPlay: false },
    '04255': { cardId: '04255', name: '纳克特城高塔', shroud: 2, clues: 2, victory: 2, symbol: 'star', connectionSymbols: ['red'], traits: '古代. 纳克特城', inPlay: false }
  };

  const CITY_CORE = [
    { id: '04257', key: 'cityKeeper', quantity: 2 },
    { id: '04258', key: 'cityScientist', quantity: 2 },
    { id: '04259', key: 'cityScholar', quantity: 3 },
    { id: '04260', effect: 'cityPresence', quantity: 3 },
    { id: '04261', effect: 'cityInterrogations', quantity: 3 },
    { id: '04262', effect: 'cityLostHumanity', quantity: 2 },
    { id: '04263', effect: 'cityCaptiveMind', quantity: 2 },
    { id: '01177', key: 'cityObserver', quantity: 2 },
    { id: '01178', effect: 'cityOfferOfPower', quantity: 2 },
    { id: '01174', effect: 'tfLockedDoor', quantity: 2 },
    { id: '01163', effect: 'cityRottingRemains', quantity: 3 },
    { id: '01164', effect: 'cityFrozenInFear', quantity: 2 },
    { id: '01165', effect: 'cityDissonantVoices', quantity: 2 },
    { id: '01167', effect: 'tfaCryptChill', quantity: 2 },
    { id: '01168', effect: 'cityObscuringFog', quantity: 2 }
  ];

  const city = E.defineScenario({
    key: 'oa_04237', scenarioId: '04237',
    chapter: 'The Forgotten Age · 第六章 · 天机之城',
    name: '天机之城', englishName: 'The City of Archives', subtitle: 'The City of Archives',
    campaign: 'The Forgotten Age', fidelity: 'manual', order: 7, xp: 0, next: 'oa_04277',
    start: '04245', startLabel: '访谈室：抵达室',
    chaosBag: ['+1', '0', '0', '0', '-1', '-2', '-2', '-3', '-5', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto_fail', 'elder_sign'],
    locations: cityLocationDefs,
    enemies: Object.assign({
      cityObserver: { card: '01177', name: '异形观察者', fight: 4, evade: 3, health: 4, damage: 1, horror: 1, victory: 1, aloof: true, attackDiscard: 1, traits: '怪物. 异形', text: '猎物：手牌最少者。攻击时随机弃 1 张手牌，否则 +1 伤害 +1 恐惧。' },
      cityKeeper: { card: '04257', name: '大图书馆看守', fight: 3, evade: 3, health: 4, damage: 1, horror: 1, aloof: true, alert: true, spawnAt: '04251', traits: '怪物. 异形', text: '生成：大图书馆。警戒。隐蔽。任务完成后失去隐蔽并获得猎手。' },
      cityScientist: { card: '04258', name: '异形科学家', fight: 4, evade: 1, health: 3, damage: 2, horror: 0, aloof: true, spawnAt: '04253', traits: '怪物. 异形', text: '生成：伟大种族的实验室。隐蔽。任务完成后失去隐蔽并获得猎手。' },
      cityScholar: { card: '04259', name: '异形学者', fight: 2, evade: 2, health: 2, damage: 0, horror: 1, attackDiscard: 2, prey: 'mostHand', traits: '怪物. 异形', text: '猎物：手牌最多者。攻击时随机弃 2 张手牌。' }
    }, TFA_COMMON_ENEMIES),
    act: [
      { id: '04241', cardId: '04241', clues: 2, cluesPerInvestigator: true, label: '场景 1 · 探索纳克特城' },
      { id: '04242', cardId: '04242', clues: 0, label: '场景 2 · 限制进入', autoAdvance: { custom: (st) => cityTaskCount(st) >= 3 } },
      { id: '04243', cardId: '04243', clues: 0, label: '场景 3 · 收回', resolution: 'R1', action: { label: '花费 1 线索：抽 2 张（超过手牌上限再抽 1）', cost: 1, use: (st, inv) => cityAct3Draw(st, inv) } }
    ],
    agenda: [
      { id: '04238', cardId: '04238', doom: 5, label: '议程 1 · 伟大种族之城' },
      { id: '04239', cardId: '04239', doom: 7, label: '议程 2 · 失落的记忆' },
      { id: '04240', cardId: '04240', doom: 7, label: '议程 3 · 人性消逝', resolution: 'LOSE', resolutionTitle: '人性消逝', resolutionText: '你忘记了自己曾是谁。' }
    ],
    encounters: CITY_CORE,
    resolutions: {
      R1: { label: 'R1 · 夺回身体', result: 'win', text: '你在冰冷的洞窟地面上醒来，意识仍在时空之间回荡。根据完成的任务数结算额外经验，并按胜利区结算经验。', apply: (st) => cityFinish(st) },
      LOSE: { label: 'LOSE · 人性消逝', result: 'lose', text: '你忘记了自己曾是谁。你的名字、你的人类身份，都永远留在了纳克特城。', apply: (st) => { st.players.forEach((p) => { p.defeated = true; }); st.flags.cityMemoryErased = true; } }
    },
    winText: '你们在装置启动的瞬间夺回了自己的身体。',
    loseText: '你们把人类身份永远留在了纳克特城。',
    how: '先选合作或反抗；合作从抵达室开始并生成异形观察者，反抗从拘束室开始并把观察者放入胜利区。完成六个任务中的任意三个推进第二幕，第三幕把手牌堆到 10 张后进入 R1。'
  });

  function cityTaskCount(state) {
    const keys = ['cityFoundProcess', 'cityDissectedOrgan', 'cityInterviewedSubject', 'cityRealizedYear', 'cityActivatedDevice', 'cityCustodianControlled',
      'cityReadAboutEarth', 'citySawFamiliarSpecimen'];
    return keys.filter((k) => !!state.flags[k]).length;
  }
  function cityCustodian(state) {
    return (state.storyAssets || []).find((a) => a.key === 'cityCustodian' || a.cardId === '04256');
  }
  function cityYithianAt(state, locId) {
    return (state.enemies || []).some((e) => e.location === locId && /异形|Yithian/i.test(String(e.traits || '')));
  }
  function cityLinkAll(state) {
    Object.keys(state.locations).forEach((id) => {
      const a = state.locations[id];
      if (!a || a.inPlay === false) return;
      a.links = a.links || [];
    });
    Object.keys(state.locations).forEach((idA) => {
      const a = state.locations[idA];
      if (!a || a.inPlay === false) return;
      Object.keys(state.locations).forEach((idB) => {
        if (idA === idB) return;
        const b = state.locations[idB];
        if (!b || b.inPlay === false) return;
        const ab = a.connectionSymbols || [];
        const ba = b.connectionSymbols || [];
        if (ab.indexOf(b.symbol) < 0 && ba.indexOf(a.symbol) < 0) return;
        if (a.links.indexOf(idB) < 0) a.links.push(idB);
        if (b.links.indexOf(idA) < 0) b.links.push(idA);
      });
    });
  }
  function cityMarkTask(state, key, label) {
    if (state.flags[key]) return;
    state.flags[key] = true;
    const total = state.scenario === 'oa_53053' ? 8 : 6;
    E.helpers.log(state, '任务完成：' + label + '（' + cityTaskCount(state) + '/' + total + '）');
    cityUpdateYithianEnemies(state);
    if (state.act.stage === 2 && cityTaskCount(state) >= 3) {
      E.helpers.log(state, '已完成三项任务，第二幕自动推进。');
      E.helpers.advanceAct(state);
    }
  }
  function cityUpdateYithianEnemies(state) {
    const found = !!state.flags.cityFoundProcess || !!state.flags.cityRealizedYear;
    const lab = !!state.flags.cityActivatedDevice || !!state.flags.cityDissectedOrgan;
    const earthOrSample = !!state.flags.cityReadAboutEarth || !!state.flags.citySawFamiliarSpecimen;
    state.enemies.forEach((e) => {
      if (e.cardId === '04257' && found) { e.aloof = false; e.hunter = true; }
      if (e.cardId === '04258' && lab) { e.aloof = false; e.hunter = true; }
      if (e.cardId === '53058' && earthOrSample) { e.aloof = false; e.hunter = true; }
    });
  }
  function cityApplyRoute(state, choice) {
    const lead = state.players[0];
    state.flags.cityRoute = choice;
    state.flags.cityItemAssetsBanned = true;
    if (choice === 'cooperate') {
      state.flags.tfaYithianCooperated = true;
      state.players.forEach((p) => { p.location = '04245'; });
      E.helpers.spawnEnemy(state, 'cityObserver', '04245');
      const obs = state.enemies.filter((e) => e.cardId === '01177').slice(-1)[0];
      if (obs) obs.aloof = true;
      state.players.forEach((p) => { p.clues = (Number(p.clues) || 0) + 1; });
      E.helpers.log(state, '合作：从抵达室开始，异形观察者在场并具有隐蔽；每人获得 1 线索。');
    } else {
      state.flags.tfaYithianResisted = true;
      state.players.forEach((p) => { p.location = '04246'; });
      state.victoryDisplay = state.victoryDisplay || [];
      state.victoryDisplay.push({ id: '01177', name: '异形观察者', victory: 1, source: 'setup' });
      state.victoryXp = (Number(state.victoryXp) || 0) + 1;
      E.helpers.log(state, '反抗：从拘束室开始，异形观察者已放入胜利区。');
    }
    if (lead) state.inv = lead;
  }
  function cityFinish(state) {
    state.flags.cityCompleted = true;
    E.helpers.log(state, '天机之城完成：' + (state.flags.cityProcessResult || '未记录') + '。');
  }
  function cityAct3Draw(state, inv) {
    if ((Number(inv.clues) || 0) < 1) return { ok: false, msg: '线索不够' };
    inv.clues -= 1;
    let n = 2;
    const cap = cityHandCap(state, inv);
    if (inv.hand.length + n > cap) n += 1;
    E.helpers.drawCards(state, inv, n);
    E.helpers.log(state, inv.name + ' 花费 1 线索，抽 ' + n + ' 张牌。');
    cityCheckAct3(state);
    return { text: '花费 1 线索抽 ' + n + ' 张牌' };
  }
  function cityHandCap(state, inv) {
    const here = state.locations[inv.location];
    const conservatory = here && here.cardId === '53057' ? -2 : 0;
    if (inv.cityIgnoresHandPenalty) return Math.max(1, 8 + (here && here.cardId === '04252' ? 2 : 0) + conservatory);
    return Math.max(1, 8 - (Number(state.flags.cityHandPenalty) || 0) + (here && here.cardId === '04252' ? 2 : 0) + conservatory);
  }
  city._cityTaskCount = cityTaskCount;
  city._cityMarkTask = cityMarkTask;
  city._cityUpdateYithianEnemies = cityUpdateYithianEnemies;
  city._cityHandCap = cityHandCap;
  city._cityLinkAll = cityLinkAll;
  function cityCheckAct3(state) {
    if (state.phase === 'ended' || state.act.stage !== 3) return;
    const alive = living(state);
    if (!alive.length) return;
    if (alive.every((p) => (p.hand || []).length >= 10)) {
      E.helpers.log(state, '所有存活调查员手牌均达到 10 张，第三幕自动推进。');
      E.helpers.advanceAct(state);
    }
  }

  city.itemAssetsBlocked = (state) => state.agenda.stage === 1 || !!state.flags.cityItemAssetsBanned;
  city.investigateBlocked = (state, inv, loc) => {
    const threat = (inv.threats || []).find((t) => t.cardId === '04260');
    if (threat && cityYithianAt(state, inv.location)) return '异形威压：所在地点有异形敌人，不能调查';
    return null;
  };
  city.encounterSurge = (state, inv, card) => {
    if (card.cardId === '04261' && state.flags.cityCruelSurge) {
      state.flags.cityCruelSurge = false;
      return true;
    }
    return false;
  };
  city.tokenRules = {
    skull: (state) => ((state.inv && (state.inv.hand || []).length >= 5) ? -3 : -1),
    cultist: -2,
    tablet: -2,
    elder_thing: -3,
    elder_sign: (state) => { E.helpers.drawCards(state, state.inv, 1); return 2; },
    auto: -99,
    auto_fail: -99
  };
  city.chaosBag = ['+1', '0', '0', '0', '-1', '-2', '-2', '-3', '-5', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto_fail', 'elder_sign'];

  city.hooks = city.hooks || {};
  city.hooks.setup = (state, payload) => {
    state.flags.cityHandPenalty = 0;
    state.flags.cityItemAssetsBanned = true;
    state.storyAssets = state.storyAssets || [];
    state.enemies = state.enemies || [];
    if (!cityCustodian(state)) {
      state.storyAssets.push({ key: 'cityCustodian', cardId: '04256', name: '保管者', location: null, controller: null, clues: 0, exhausted: false });
    }
    Object.keys(state.locations).forEach((id) => {
      const loc = state.locations[id];
      if (loc.cardId === '04251' || loc.cardId === '04252' || loc.cardId === '04253' || loc.cardId === '04254' || loc.cardId === '04255') {
        loc.inPlay = false;
      } else if (loc.cardId === '04245' || loc.cardId === '04246' || loc.cardId === '04247' || loc.cardId === '04248' || loc.cardId === '04249' || loc.cardId === '04250') {
        loc.inPlay = true;
        loc.revealed = true;
      }
    });
    state.players.forEach((p) => {
      p.bodyYithian = true;
      p.originalStats = Object.assign({}, p.stats || {});
      p.originalAbility = p.ability;
      p.originalAbilityText = p.abilityText;
      p.originalMaxHealth = p.maxHealth;
      p.originalMaxSanity = p.maxSanity;
      p.stats = { will: 2, int: 2, combat: 2, agi: 2 };
      p.maxHealth = 7;
      p.maxSanity = 7;
      p.damage = Math.min(Number(p.damage) || 0, 7);
      p.horror = Math.min(Number(p.horror) || 0, 7);
      p.ability = null;
      p.abilityText = '异形之躯：盟友获得异形特性；投入 1 张牌后图标翻倍（每检定一次）。古神印记 +2，抽 1 张。';
      const all = [];
      (p.hand || []).forEach((id) => all.push(id));
      (p.deck || []).forEach((id) => all.push(id));
      (p.discard || []).forEach((id) => all.push(id));
      const basicIdx = all.findIndex((id) => /basicweakness/i.test(String((E.CARDS[id] || {}).subtype || '')));
      if (basicIdx >= 0) all.splice(basicIdx, 1);
      p.assetInstances = (p.assetInstances || []).filter((a) => {
        const id = a && a.id;
        if (id === '04051' || id === '04264') return false;
        return true;
      });
      const filtered = all.filter((id) => id !== '04051' && id !== '04264');
      filtered.push('04264');
      p.hand = [];
      p.deck = shuffle(filtered, payload.rng || Math.random);
      p.discard = [];
      E.helpers.drawCards(state, p, 5);
    });
    cityLinkAll(state);
    const wantsResist = !!state.flags.tfaYithianResisted;
    const wantsCoop = !!state.flags.tfaYithianCooperated;
    if (wantsResist || wantsCoop) {
      cityApplyRoute(state, wantsResist ? 'resist' : 'cooperate');
    } else {
      state.pendingChoice = {
        id: 'city_route', inv: state.players[0] && state.players[0].id, invName: state.players[0] && state.players[0].name,
        title: '与伟大种族相处',
        text: '在纳克特城的初期，你选择合作，还是反抗拘禁？',
        options: [
          { key: 'cooperate', label: '合作：从抵达室开始，观察者在场；每人得 1 线索' },
          { key: 'resist', label: '反抗：从拘束室开始，观察者进入胜利区' }
        ]
      };
    }
  };
  city.hooks.choiceResolved = (state, p) => {
    if (p.id === 'city_route') cityApplyRoute(state, p.choice);
    if (p.id === 'city_offer') {
      if (p.choice === 'draw') {
        E.helpers.drawCards(state, state.inv, 2);
        E.helpers.addDoom(state, 2);
        E.helpers.log(state, '力量的赠礼：抽 2 张，议程放置 2 毁灭。');
      } else {
        E.helpers.takeHorror(state, state.inv, 2);
        E.helpers.log(state, '力量的赠礼：受到 2 点恐惧。');
      }
    }
    if (p.id === 'city_halls_move') {
      const parts = String(p.choice).split('|');
      const dest = parts[0];
      const idx = Number(parts[1]);
      const inv = state.players.find((x) => x.id === p.inv) || state.inv;
      if (dest && inv && idx >= 0 && inv.hand[idx]) {
        inv.discard.push(inv.hand.splice(idx, 1)[0]);
        const from = inv.location;
        inv.location = dest;
        inv.cityHallsMovedThisTurn = true;
        E.helpers.log(state, inv.name + ' 弃牌并移动到 ' + state.locations[dest].name + '。');
        runCityEnter(state, inv, from, state.locations[dest]);
      }
    }
  };
  city.hooks.agendaAdvanced = (state, p) => {
    if (p.from === 1) {
      state.flags.cityItemAssetsBanned = false;
      state.flags.cityHandPenalty = 2;
      state.players.forEach((inv) => {
        const deck = inv.deck || [];
        let picked = 0;
        for (let i = deck.length - 1; i >= Math.max(0, deck.length - 9) && picked < 2; i--) {
          const c = E.CARDS[deck[i]] || {};
          if (c.type === 'asset' && /道具|Item/i.test(String(c.traits || ''))) {
            inv.hand.push(deck.splice(i, 1)[0]);
            picked += 1;
          }
        }
        E.helpers.log(state, inv.name + ' 从牌库顶 9 张中取得 ' + picked + ' 张道具资产。');
      });
      state.encounter.deck = state.encounter.deck.concat(state.encounter.discard.splice(0));
      state.encounter.deck = shuffle(state.encounter.deck, Math.random);
      const cus = cityCustodian(state);
      if (cus && !cus.controller && cus.location) {
        const target = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false)
          .sort((a, b) => (state.locations[b].clues || 0) - (state.locations[a].clues || 0))[0];
        if (target) cus.location = target;
      }
    }
    if (p.from === 2) {
      state.flags.cityHandPenalty = 4;
      state.encounter.deck = state.encounter.deck.concat(state.encounter.discard.splice(0));
      state.encounter.deck = shuffle(state.encounter.deck, Math.random);
      const cus = cityCustodian(state);
      if (cus && !cus.controller && cus.location) {
        const target = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false)
          .sort((a, b) => (state.locations[b].clues || 0) - (state.locations[a].clues || 0))[0];
        if (target) cus.location = target;
      }
      state.players.forEach((inv) => {
        if (supply(state, inv, 'pendant')) {
          inv.cityIgnoresHandPenalty = true;
          E.helpers.drawCards(state, inv, 2);
          E.helpers.log(state, inv.name + ' 的吊坠唤回记忆：抽 2 张，忽略手牌上限降低。');
        }
      });
    }
  };
  city.hooks.actAdvanced = (state, p) => {
    if (p.from === 1) {
      state.flags.cityAct1Done = true;
      Object.keys(state.locations).forEach((id) => {
        const loc = state.locations[id];
        if (loc.cardId === '04251' || loc.cardId === '04252' || loc.cardId === '04253' || loc.cardId === '04254' || loc.cardId === '04255') {
          loc.inPlay = true;
          loc.revealed = true;
        }
      });
      cityLinkAll(state);
      const pool = ['04251', '04252', '04253', '04254', '04255'];
      const pick = pool[Math.floor((Math.random()) * pool.length)];
      const cus = cityCustodian(state);
      if (cus) {
        cus.location = pick;
        cus.clues = 0;
        cus.controller = null;
      }
      state.enemies.forEach((e) => { if (e.cardId === '01177') e.aloof = false; });
      E.helpers.log(state, '第一幕后：5 个地点进入游戏，保管者在大图书馆等地点之一（' + pick + '）。观察者失去隐蔽。');
    }
    if (p.from === 2) {
      state.victoryDisplay = state.victoryDisplay || [];
      state.victoryDisplay.push({ id: '04242', name: '限制进入', victory: 0, source: 'act' });
      state.enemies.forEach((e) => { if (e.cardId === '01177') e.hunter = true; });
      E.helpers.log(state, '第二幕后：观察者获得猎手。');
    }
    if (p.from === 3) {
      const n = cityTaskCount(state);
      let bonus = 0;
      let result = 'backfired_spectacularly';
      if (n >= 6) { bonus = 4; result = 'perfected'; }
      else if (n === 5) { bonus = 2; result = 'successful'; }
      else if (n === 4) { bonus = 1; result = 'backfired'; }
      state.flags.cityProcessResult = result;
      state.flags.cityProcessTasks = n;
      state.xpAwardOverride = (Number(state.xpAwardOverride) || 0) + bonus;
      E.helpers.log(state, '夺回身体：完成 ' + n + ' 项任务，过程判定为 ' + result + '，额外经验 +' + bonus + '。');
    }
  };
  city.hooks.turnStart = (state, payload) => {
    const inv = payload.inv;
    if (!inv) return;
    inv.cityHallsMovedThisTurn = false;
    if (state.round !== state.flags.cityCustodianDrewRound) {
      const cus = cityCustodian(state);
      if (cus && cus.controller) {
        state.flags.cityCustodianDrewRound = state.round;
        living(state).forEach((p) => {
          if (p.location === cus.location) {
            E.helpers.drawCards(state, p, 1);
            E.helpers.log(state, p.name + ' 在保管者所在地点抽 1 张牌。');
          }
        });
      }
    }
    const loc = state.locations[inv.location];
    if (loc && loc.cardId === '04245' && cityYithianAt(state, loc.id)) {
      E.helpers.drawCards(state, inv, 1);
      E.helpers.log(state, '抵达室：有异形敌人，' + inv.name + ' 抽 1 张牌。');
    }
    cityCheckAct3(state);
  };
  city.hooks.cardDrawn = (state) => cityCheckAct3(state);
  city.hooks.playerTurnEnd = (state) => cityCheckAct3(state);
  city.hooks.roundEnd = (state) => {
    const lib = state.locations['04251'];
    if (lib && lib.inPlay !== false && (Number(lib.clues) || 0) < 4) {
      lib.clues = 4;
      E.helpers.log(state, '大图书馆补至 4 个线索。');
    }
    state.players.forEach((p) => {
      p.threats = (p.threats || []).filter((t) => {
        if (t.roundEndDiscard) {
          p.noPlay = false;
          E.helpers.log(state, p.name + ' 的 ' + t.name + ' 在回合结束时被弃掉。');
          return false;
        }
        return true;
      });
    });
  };
  city.hooks.enterLocation = (state, p) => {
    const loc = p.location || p.to;
    if (loc && loc.cardId === '04247') {
      const inv = p.inv || state.inv;
      E.helpers.runTestThen(state, 'will', 3, Math.random, { inv }, (ok) => {
      if (!ok) {
        const by = Math.max(1, Number((state.lastTest || {}).by) || 1);
        E.helpers.takeHorror(state, inv, by);
        E.helpers.log(state, '渗液室：意志检定失败 ' + by + ' 点，受到 ' + by + ' 点恐惧。');
      }
      });
    }
  };
  city.hooks.threatDiscarded = (state, p) => {
    if (p.threat && p.threat.cardId === '04261' && p.inv) p.inv.noDrawActions = false;
  };
  city.hooks.investigate = (state, p) => {
    if (!p.success) return;
    const loc = p.location;
    if (loc && loc.obscuringFog) {
      loc.shroud = Math.max(0, (Number(loc.shroud) || 0) - 2);
      delete loc.obscuringFog;
      E.helpers.log(state, '迷雾笼罩散去，' + loc.name + ' 的隐匿恢复。');
    }
    const orr = state.locations['04252'];
    if (orr && orr.inPlay !== false && (Number(orr.clues) || 0) === 0 && !state.flags.cityRealizedYear) {
      cityMarkTask(state, 'cityRealizedYear', '意识到年份');
    }
  };
  city.storyAbilityFor = (state, sa, inv) => {
    if (!sa || sa.key !== 'cityCustodian' || sa.controller) return null;
    return {
      label: '与保管者交谈（智力 3，花 1 线索取得控制）', cost: 1,
      can: () => ((Number(inv.clues) || 0) < 1 ? '线索不够' : null),
      use: () => {
        if ((Number(inv.clues) || 0) < 1) return { ok: false, msg: '线索不够' };
        return E.helpers.runTestThen(state, 'int', 3, Math.random, { inv }, (ok) => {
        if (ok) {
          inv.clues -= 1;
          sa.clues = (Number(sa.clues) || 0) + 1;
          if ((Number(sa.clues) || 0) >= 1) {
            sa.controller = inv.id;
            cityMarkTask(state, 'cityCustodianControlled', '控制了保管者');
            return { text: '你取得了保管者的控制权' };
          }
          return { text: '把 1 个线索放到保管者上' };
        }
        return { text: '与保管者交谈失败' };
        });
      }
    };
  };
  city.handLimitFor = (state, inv) => cityHandCap(state, inv);
  city.locationAbilityFor = (state, loc, inv) => {
    if (!loc) return null;
    if (loc.cardId === '04246') {
      return {
        label: '访谈被拘束的心智（意志 4 / 智力 4）', cost: 1,
        can: () => state.flags.cityInterviewedSubject ? '已经访谈过对象' : null,
        use: () => {
          const stat = E.helpers.totalStat(state, inv, 'will') >= E.helpers.totalStat(state, inv, 'int') ? 'will' : 'int';
          return E.helpers.runTestThen(state, stat, 4, Math.random, { inv }, (ok) => {
          if (ok) {
            cityMarkTask(state, 'cityInterviewedSubject', '访谈过对象');
            return { text: '访谈成功，记录“访谈过对象”' };
          }
          E.helpers.takeHorror(state, inv, 2);
          return { text: '访谈失败，受到 2 点恐惧' };
          });
        }
      };
    }
    if (loc.cardId === '04251') {
      return {
        label: '花费 1 线索解读资料（智力 3）', cost: 1,
        can: () => state.flags.cityFoundProcess ? '已经找到了过程' : ((Number(inv.clues) || 0) < 1 ? '线索不够' : null),
        use: () => {
          if ((Number(inv.clues) || 0) < 1) return { ok: false, msg: '线索不够' };
          inv.clues -= 1;
          return E.helpers.runTestThen(state, 'int', 3, Math.random, { inv }, (ok) => {
          if (ok) {
            cityMarkTask(state, 'cityFoundProcess', '找到了过程');
            return { text: '解读成功，记录“找到了过程”' };
          }
          return { text: '解读失败，线索已花费' };
          });
        }
      };
    }
    if (loc.cardId === '04252') {
      return {
        label: '读取天象仪（无线索时）', cost: 0,
        can: () => state.flags.cityRealizedYear ? '已经意识到年份' : ((Number(loc.clues) || 0) > 0 ? '天象仪上还有线索' : null),
        use: () => { cityMarkTask(state, 'cityRealizedYear', '意识到年份'); return { text: '记录“意识到年份”' }; }
      };
    }
    if (loc.cardId === '04253') {
      return {
        label: '操作装置（无线索时，智力 3）', cost: 1,
        can: () => state.flags.cityActivatedDevice ? '已经启动了装置' : ((Number(loc.clues) || 0) > 0 ? '实验室上还有线索' : null),
        use: () => {
          return E.helpers.runTestThen(state, 'int', 3, Math.random, { inv }, (ok) => {
          if (ok) {
            cityMarkTask(state, 'cityActivatedDevice', '启动了装置');
            return { text: '操作成功，记录“启动了装置”' };
          }
          loc.clues = (Number(loc.clues) || 0) + 1;
          return { text: '操作失败，实验室获得 1 线索' };
          });
        }
      };
    }
    if (loc.cardId === '04254') {
      return {
        label: '解剖异形尸体（战斗 4 + 线索数）', cost: 1,
        can: () => state.flags.cityDissectedOrgan ? '已经解剖了器官' : null,
        use: () => {
          const diff = 4 + (Number(loc.clues) || 0);
          return E.helpers.runTestThen(state, 'combat', diff, Math.random, { inv }, (ok) => {
          if (ok) {
            cityMarkTask(state, 'cityDissectedOrgan', '解剖了器官');
            return { text: '解剖成功，记录“解剖了器官”' };
          }
          return { text: '解剖失败' };
          });
        }
      };
    }
    if (loc.cardId === '04248' || loc.cardId === '04249' || loc.cardId === '04250' || loc.cardId === '53055') {
      return {
        label: '弃 1 张手牌移动到另一条大厅', cost: 0,
        can: () => inv.cityHallsMovedThisTurn ? '本回合已经移动过' : ((inv.hand || []).length < 1 ? '没有手牌可弃' : null),
        use: () => {
          const halls = Object.keys(state.locations).filter((hid) => {
            const h = state.locations[hid];
            if (!h || hid === loc.id || h.inPlay === false) return false;
            return h.cardId === '04248' || h.cardId === '04249' || h.cardId === '04250' || h.cardId === '53055';
          });
          const options = [];
          (inv.hand || []).forEach((id, idx) => {
            halls.forEach((hid) => {
              options.push({ key: hid + '|' + idx, label: '弃「' + ((E.CARDS[id] || {}).name || id) + '」→ ' + state.locations[hid].name });
            });
          });
          if (!options.length) return { ok: false, msg: '没有可移动的地点' };
          state.pendingChoice = { id: 'city_halls_move', inv: inv.id, invName: inv.name, title: '穿过大厅', text: '选择要弃掉的手牌与目的地。', options: options.slice(0, 24) };
          return { text: '选择弃牌与目的地' };
        }
      };
    }
    return null;
  };

  E.registerEncounterEffect('cityPresence', (state, card, rng, inv) => {
    inv.threats = inv.threats || [];
    const id = (Number(state.flags.cityThreatSeq) || 0) + 1;
    state.flags.cityThreatSeq = id;
    inv.threats.push({ id: id, cardId: '04260', name: '异形威压', type: 'discardHand', count: 2, blockedByYithian: true, actionLabel: '弃 2 张手牌' });
    E.helpers.log(state, '异形威压置入 ' + inv.name + ' 的威胁区。');
  });
  E.registerEncounterEffect('cityInterrogations', (state, card, rng, inv) => {
    inv.threats = inv.threats || [];
    const id = (Number(state.flags.cityThreatSeq) || 0) + 1;
    state.flags.cityThreatSeq = id;
    inv.threats.push({ id: id, cardId: '04261', name: '残酷审讯', testStat: 'will', testDifficulty: 2, clearNoDraw: true });
    inv.noDrawActions = true;
    if (state.flags.cityInterviewedSubject) {
      E.helpers.takeHorror(state, inv, 1);
      state.flags.cityCruelSurge = true;
      E.helpers.log(state, '残酷审讯：已访谈过对象，受到 1 点恐惧并获得涌动。');
    }
  });
  E.registerEncounterEffect('cityLostHumanity', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 5, rng, { inv }, (ok) => {
    if (!ok) {
      const by = Math.max(1, Number((state.lastTest || {}).by) || 1);
      state.removedFromGame = state.removedFromGame || [];
      for (let i = 0; i < by; i++) {
        if (!inv.deck || !inv.deck.length) break;
        state.removedFromGame.push(inv.deck.pop());
      }
      E.helpers.log(state, '失落人性：意志检定失败 ' + by + ' 点，移出牌库顶 ' + by + ' 张。');
    }
    const total = (inv.hand || []).length + (inv.deck || []).length + (inv.discard || []).length;
    if (total < 10) {
      E.helpers.log(state, '失落人性：手牌、牌库、弃牌堆合计 ' + total + ' < 10，' + inv.name + ' 陷入疯狂。');
      E.helpers.takeHorror(state, inv, 99);
    }
    });
  });
  E.registerEncounterEffect('cityCaptiveMind', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 0, rng, { inv }, () => {
    const x = Math.max(0, Number((state.lastTest || {}).total) || 0);
    while ((inv.hand || []).length > x) {
      inv.discard.push(inv.hand.splice(Math.floor((rng || Math.random)() * inv.hand.length), 1)[0]);
    }
    E.helpers.log(state, '囚禁之心：调整后技能值 ' + x + '，手牌弃到 ' + x + ' 张。');
    });
  });
  E.registerEncounterEffect('cityOutOfBody', (state, card, rng, inv) => {
    const n = (inv.hand || []).length;
    const hand = (inv.hand || []).slice();
    inv.hand = [];
    inv.deck = shuffle((inv.deck || []).concat(hand), rng || Math.random);
    E.helpers.drawCards(state, inv, n);
    inv.deck.push('04264');
    inv.deck = shuffle(inv.deck, rng || Math.random);
    E.helpers.log(state, '灵魂出窍：洗回 ' + n + ' 张手牌并抽回，弱点洗回牌库。');
  });
  E.registerEncounterEffect('cityOfferOfPower', (state, card, rng, inv) => {
    state.pendingChoice = {
      id: 'city_offer', inv: inv.id, invName: inv.name,
      title: '力量的赠礼',
      text: '你必须选择一项。',
      options: [
        { key: 'draw', label: '抽 2 张牌，在当前议程放置 2 毁灭' },
        { key: 'horror', label: '受到 2 点恐惧' }
      ]
    };
  });
  E.registerEncounterEffect('cityRottingRemains', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 3, rng, { inv }, (ok) => {
    if (ok) return;
    const by = Math.max(1, Number((state.lastTest || {}).by) || 1);
    E.helpers.takeHorror(state, inv, by);
    E.helpers.log(state, '腐烂遗骸：受到 ' + by + ' 点恐惧。');
    });
  });
  E.registerEncounterEffect('cityFrozenInFear', (state, card, rng, inv) => {
    inv.threats = inv.threats || [];
    const id = (Number(state.flags.cityThreatSeq) || 0) + 1;
    state.flags.cityThreatSeq = id;
    inv.threats.push({ id: id, cardId: '01164', name: '恐惧冻结', testStat: 'will', testDifficulty: 3, failLoseAction: true });
  });
  E.registerEncounterEffect('cityDissonantVoices', (state, card, rng, inv) => {
    inv.threats = inv.threats || [];
    const id = (Number(state.flags.cityThreatSeq) || 0) + 1;
    state.flags.cityThreatSeq = id;
    inv.threats.push({ id: id, cardId: '01165', name: '不谐之声', noAction: true, roundEndDiscard: true });
    inv.noPlay = true;
    E.helpers.log(state, '不谐之声：本回合不能打出资产或事件。');
  });
  E.registerEncounterEffect('cityObscuringFog', (state, card, rng, inv) => {
    const loc = state.locations[inv.location];
    if (!loc) return;
    loc.shroud = (Number(loc.shroud) || 0) + 2;
    loc.obscuringFog = true;
    E.helpers.log(state, '迷雾笼罩附属在 ' + loc.name + '：隐匿 +2。');
  });

  function runCityEnter(state, inv, fromId, loc) {
    const from = state.locations[fromId];
    runScenarioHookSafe(state, 'enterLocation', { inv, from, to: loc, location: loc, wasRevealed: true });
    city.hooks.enterLocation(state, { inv, from, to: loc, location: loc, wasRevealed: true });
  }
  function runScenarioHookSafe(state, name, payload) {
    try {
      const hooks = city.hooks || {};
      if (hooks[name]) hooks[name](state, payload);
    } catch (e) { /* ignore */ }
  }

  function hote2Finish(state) {
    const display = state.victoryDisplay || [];
    const fury = display.reduce((n, c) => n + (Number(c.vengeance) || 0), 0);
    state.flags.tfaYigFury = (Number(state.flags.tfaYigFury) || 0) + fury;
    E.helpers.log(state, '战役记录：伊格之怒 +' + fury + '（当前 ' + state.flags.tfaYigFury + '）。');
    if (state.flags.hote2HarbingerEntered) {
      const h = (state.enemies || []).find((e) => e.cardId === '04062' && e.health > 0);
      if (h) {
        state.flags.tfaHarbingerAlive = true;
        state.flags.tfaHarbingerDamage = Number(h.damageTaken) || 0;
        E.helpers.log(state, '战役记录：瓦卢西亚的预示者仍存活，伤害 ' + state.flags.tfaHarbingerDamage + '。');
      } else {
        state.flags.tfaHarbingerAlive = false;
        E.helpers.log(state, '战役记录：瓦卢西亚的预示者已被击败/遁去。');
      }
    }
    const xp = display.reduce((n, c) => n + (Number(c.victory) || 0), 0);
    if (xp > 0) {
      let counted = Number(state.victoryXp) || 0;
      Object.keys(state.locations || {}).forEach((k) => {
        const l = state.locations[k];
        if (l && l.victory && l.revealed && l.inPlay !== false) counted += Number(l.victory) || 0;
      });
      const extra = Math.max(0, xp - counted);
      state.xpAwardOverride = (Number(state.xpAwardOverride) || 0) + extra;
      if (extra < xp) E.helpers.log(state, '胜利区经验 ' + xp + '，其中 ' + (xp - extra) + ' 已由引擎计入。');
    }
  }
  hote2.actProgress = (state) => {
    if (state.act.stage === 1) {
      const pool = hote2Living(state).reduce((n, p) => n + (Number(p.clues) || 0), 0);
      const need = Number(state.act.clues) || 0;
      return { text: '线索 ' + pool + ' / ' + need, value: pool, max: need || 1 };
    }
    const y = state.locations['04227'];
    if (!y) return { text: '等待下行路', value: 0, max: 1 };
    const at = hote2Living(state).filter((p) => p.location === '04227').length;
    return { text: '在约斯 ' + at + ' / ' + hote2Living(state).length + ' · 毁灭 ' + (Number(y.doom) || 0), value: at, max: hote2Living(state).length || 1 };
  };
  hote2.locationAbilityFor = (state, loc, inv) => {
    if (!loc) return null;
    const attached = loc.nobe ? loc.id : ((loc.links || []).find((id) => state.locations[id] && state.locations[id].nobe) || null);
    if (attached) {
      const l = state.locations[attached];
      const adjacent = (l.links || []).slice();
      return {
        label: '行动：检定战力(3)或带鹤嘴锄，弃掉无路可退', cost: 1,
        can: (st, who) => (who.location === attached || adjacent.indexOf(who.location) >= 0) ? null : '必须在附属地点或其连接地点',
        use: (st, who) => {
          return E.helpers.runTestThen(st, 'com', 3, st.rng || Math.random, { inv: who }, (ok) => {
          const pick = hoteLiving(st).some((p) => (p.location === attached || adjacent.indexOf(p.location) >= 0) && hoteSupplies(st, p, 'pickaxe'));
          if (ok || pick) {
            hote2DiscardNoTurningBack(st, attached);
            return { text: '无路可退被清除了。' };
          }
          E.helpers.log(st, '无路可退：战力检定失败，且没有鹤嘴锄，卡牌留在原地。');
          return { text: '检定失败，卡牌仍在。' };
          });
        }
      };
    }
    if (loc.id === '04206b') {
      return {
        label: '行动：检查补给（地图）：查看探索牌库顶 2 张，弃掉诡计', cost: 1,
        can: (st, inv) => ((st.tfaSupplies && st.tfaSupplies.map) || (inv && inv.supplies && inv.supplies.map) || st.flags['supply_map']) ? null : '你没有地图',
        use: (st, inv) => {
          const top = (st.explorationDeck || []).splice(0, 2);
          const kept = [];
          top.forEach((e) => {
            if (e.kind === 'treachery') { E.helpers.log(st, '地图：弃掉 ' + hoteEntryName(st, e)); }
            else kept.push(e);
          });
          st.explorationDeck = kept.concat(st.explorationDeck || []);
          for (let i = st.explorationDeck.length - 1; i > 0; i--) {
            const j = Math.floor((st.rng || Math.random)() * (i + 1));
            const t = st.explorationDeck[i]; st.explorationDeck[i] = st.explorationDeck[j]; st.explorationDeck[j] = t;
          }
          return { text: '你查看并清理了探索牌库顶。' };
        }
      };
    }
    return null;
  };
  hote2.hooks.setup = (state, payload) => {
    const rng = (payload && payload.rng) || state.rng || Math.random;
    state.flags = state.flags || {};
    state.tfaSupplies = Object.assign({ map: false, chalk: false, water: false, rope: false, torch: false, compass: false, binoculars: false, pocketknife: false, pickaxe: false }, state.tfaSupplies || {});
    state.chaos = ['+1', '0', '0', '0', '-1', '-2', '-2', '-3', '-5', 'skull', 'skull', 'cultist', 'tablet', 'elder', 'auto', 'elder_sign'];
    state.tokenRules = hote.tokenRules;
    Object.keys(state.locations).forEach((id) => {
      const l = state.locations[id];
      l.inPlay = false; l.revealed = false; l.links = [];
      if (hote2Rooms[id] && hote2Rooms[id].connectionSymbols) {
        l.connectionSymbols = hote2Rooms[id].connectionSymbols.slice();
        l.multiSymbols = hote2Rooms[id].connectionSymbols.slice();
      }
    });
    const mouth = state.locations['04206b'];
    mouth.inPlay = true; mouth.revealed = true; mouth.links = [];
    mouth.connectionSymbols = hote2Rooms['04206b'].connectionSymbols.slice();
    mouth.multiSymbols = mouth.connectionSymbols.slice();
    hote2Living(state).forEach((p) => { p.location = '04206b'; });
    const yoth = state.locations['04227'];
    yoth.inPlay = false; yoth.revealed = false; yoth.links = []; yoth.doom = 0; yoth.clues = 0;
    state.flags.hote2YothAdded = false; state.flags.hote2YothEntered = false; state.flags.hote2YothDone = false;
    state.flags.hote2HarbingerEntered = false;
    state.victoryDisplay = [];
    const seeded = Array.isArray(state.flags.tfaJungleWatches) ? state.flags.tfaJungleWatches : [];
    seeded.forEach((c) => {
      state.victoryDisplay.push({ id: c.id, name: c.name, vengeance: Number(c.vengeance) || 0, victory: Number(c.victory) || 0, seeded: true });
    });
    state.flags.hote2SeededXp = seeded.reduce((n, c) => n + (Number(c.victory) || 0), 0);
    state.vengeance = seeded.reduce((n, c) => n + (Number(c.vengeance) || 0), 0);
    const exploration = ['04222', '04223', '04224', '04225', '04226'].map((id) => ({ kind: 'location', id: id }));
    [['04215', 'hotePitfall'], ['04228', 'hote2NoTurningBack'], ['04094', 'tfaDeepDark'], ['04088', 'tfaFinalMistake']].forEach(([id, effect]) => {
      exploration.push({ kind: 'treachery', id: id, effect: effect });
    });
    state.explorationDeck = shuffle(exploration, rng);
    const deck = [];
    hote2EncounterSpec.forEach((item) => {
      for (let i = 0; i < (Number(item.quantity) || 1); i++) deck.push(Object.assign({}, item, { quantity: 1 }));
    });
    ['04215', '04228', '04094', '04088'].forEach((id) => {
      const i = deck.findIndex((c) => c.id === id);
      if (i >= 0) deck.splice(i, 1);
    });
    state.encounter = { deck: shuffle(deck, rng), discard: [] };
    state.hote2PoisonedSetAside = 4;
    E.helpers.log(state, '昆扬之口深层：探索牌库 ' + state.explorationDeck.length + ' 张；遭遇牌库 ' + deck.length + ' 张；已带入丛林在注视的胜利区 ' + seeded.length + ' 张。');
  };
  hote2.hooks.actAdvanced = (state, payload) => {
    if (!payload || payload.stage !== 2) return;
    hote2AddYoth(state);
    hote2AskScout(state);
  };
  hote2.hooks.agendaAdvanced = (state, payload) => {
    if (!payload || payload.from !== 1) return;
    state.agenda.max = 12 + hote2Living(state).length;
    state.agenda.label = '议程 2 · 黑暗中的眼睛';
    E.helpers.log(state, '黑暗中的眼睛：毁灭阈值变为 ' + state.agenda.max + '。');
    if (state.flags.tfaHarbingerAlive) {
      const lead = state.inv || hote2Living(state)[0];
      const locId = (Number(state.flags.tfaYigFury) >= 8 && lead) ? lead.location : bbFarthestFromAll(state);
      const h = E.helpers.spawnEnemy(state, 'hote2Harbinger', locId || '04206b');
      if (h) {
        h.damageTaken = Number(state.flags.tfaHarbingerDamage) || 0;
        h.health -= h.damageTaken;
        state.flags.hote2HarbingerEntered = true;
        E.helpers.log(state, '瓦卢西亚的预示者在' + state.locations[h.location].name + '生成，带有 ' + h.damageTaken + ' 点伤害。');
      }
    }
  };
  hote2.hooks.explore = (state, payload) => {
    if (payload && payload.location && payload.location.cardId === '04227') hote2EnterYoth(state);
  };
  hote2.hooks.enterLocation = (state, payload) => {
    if (payload && payload.location && payload.location.cardId === '04227') hote2EnterYoth(state);
  };
  hote2.hooks.investigate = (state, payload) => {
    if (!payload || !payload.success || !payload.location) return;
    if (payload.location.cardId === '04227' && (Number(payload.location.doom) || 0) <= 0) {
      E.helpers.log(state, '通往约斯的下行路：没有毁灭标记可翻面。');
    }
  };
  hote2.forceFailToken = (state, token, inv) => token === 'tablet' && !!inv && !!inv.poisoned;
  hote2.hooks.testResolved = (state, payload) => {
    if (!payload || payload.success || !payload.inv) return;
    if (payload.token === 'cultist') {
      const loc = state.locations[payload.inv.location];
      if (loc) { loc.doom = (Number(loc.doom) || 0) + 1; E.helpers.log(state, '邪教徒标记：' + loc.name + ' 放置 1 毁灭。'); }
    }
    if (payload.token === 'elder') { E.helpers.takeHorror(state, payload.inv, 1); E.helpers.log(state, '旧日标记：受到 1 点恐惧。'); }
  };
  hote2.hooks.roundEnd = (state) => {
    (state.players || []).forEach((p) => {
      p.threats = (p.threats || []).filter((t) => {
        if (t.cardId === '04099') {
          if (p.blankItemText) p.blankItemText = false;
          E.helpers.log(state, '毒蛇灾厄在轮末被弃掉。');
          return false;
        }
        return true;
      });
    });
  };
  hote2.hooks.choiceResolved = (state, payload) => {
    if (!payload) return;
    if (payload.id === 'hote2_scout') {
      const p = (state.players || []).find((x) => x.id === payload.choice);
      hote2ResolveScout(state, p);
      return;
    }
    if (payload.id === 'hote2_yoth') {
      const p = (state.players || []).find((x) => x.id === payload.inv);
      const loc = state.locations['04227'];
      if (!p || !loc) return;
      if (payload.choice === 'doom') loc.doom = (Number(loc.doom) || 0) + 1;
      else for (let i = 0; i < 2; i++) E.helpers.drawEncounter(state, state.rng || Math.random, p);
      state.hote2YothQueue = (state.hote2YothQueue || []).filter((id) => id !== p.id);
      hote2AskYoth(state);
      if (state.hote2YothDone) {
        E.helpers.log(state, '所有人已完成下行路入场选择。');
        if (hote2YothReady(state) && state.act.stage === 2) E.helpers.advanceAct(state);
      }
      return;
    }
    if (payload.id === 'hote2_noturningback') {
      hote2AttachNoTurningBack(state, payload.choice);
      return;
    }
  };
  hote2.exploreGate = hote.exploreGate;
  E.registerEncounterEffect('hote2NoTurningBack', (state, card, rng, inv) => {
    const loc = state.locations[inv.location];
    if (!loc) return;
    const choices = [{ key: loc.id, label: loc.name }];
    (loc.links || []).forEach((id) => { const l = state.locations[id]; if (l && !l.nobe) choices.push({ key: id, label: l.name }); });
    state.pendingChoice = { id: 'hote2_noturningback', inv: inv.id, invName: inv.name, title: '无路可退', text: '选择附属地点。', options: choices };
  });
  E.registerEncounterEffect('tfaCurseYig', (state, card, rng, inv) => {
    if (!inv) return;
    hoteAddThreat(state, inv, {
      cardId: '04085', name: '伊格的诅咒', type: 'curseYig', testStat: 'will', testDifficulty: 2,
      testPerVengeance: true, combatPenalty: 1, maxHealthPenalty: 1,
      text: '-1 战力，-1 生命上限，获得蛇族特性。行动：检定意志(2+复仇)。'
    });
    inv.combatPenalty = (Number(inv.combatPenalty) || 0) + 1;
    inv.maxHealth = Math.max(1, inv.maxHealth - 1);
    E.helpers.log(state, '伊格的诅咒附身：-1 战力，-1 生命上限。');
  });
  E.registerEncounterEffect('tfaSnakescourge', (state, card, rng, inv) => {
    if (!inv) return;
    inv.blankItemText = true;
    hoteAddThreat(state, inv, { cardId: '04099', name: '毒蛇灾厄', type: 'snakescourge', noAction: true, text: '非弱点道具文本框视为空白；轮末弃掉。' });
    E.helpers.log(state, '毒蛇灾厄：非弱点道具文本框视为空白。');
    if (inv.poisoned) E.helpers.log(state, '毒蛇灾厄获得涌动（已中毒）。');
  });
  E.registerEncounterEffect('tfaEntombed', (state, card, rng, inv) => {
    if (!inv) return;
    inv.entombed = true;
    hoteAddThreat(state, inv, { cardId: '04089', name: '半身入土', type: 'entombed', testStats: ['agi', 'combat'], testDifficulty: 4, clearEntombed: true, text: '不能移动或脱离敌人；行动：敏捷/战力(4)逃出。' });
    E.helpers.log(state, inv.name + ' 被埋进墓室，不能移动或脱离敌人');
  });
  hote2.tokenRules = hote.tokenRules;

  bb.hooks.setup = (state, payload) => {
    const rng = (payload && payload.rng) || state.rng || Math.random;
    Object.keys(bbAncientDefs).forEach((id) => {
      if (state.locations['bb_a_' + id]) delete state.locations['bb_a_' + id];
    });
    // defineScenario 会把 18 个地点全部放进 state.locations；这里把 12 个古代定义移出地图，仅留待覆盖。
    Object.keys(state.locations).forEach((id) => {
      if (bbAncientDefs[state.locations[id].cardId]) delete state.locations[id];
    });
    Object.keys(bbModern).forEach((id) => { state.locations[id].inPlay = true; state.locations[id].revealed = true; });
    state._bbEnemyDefs = bb.enemies;
    state.bbUnder = {};
    state.bbAncientDefs = bbAncientDefs;
    state.chaos = ['+1', '0', '0', '0', '-1', '-2', '-2', '-3', '-5', 'cultist', 'cultist'];
    state.tokenRules = bb.tokenRules;
    const route = state.flags.tfaIchtacaAllied ? 'ichtaca' : (state.flags.tfaAlejandroRescued ? 'alejandro' : 'neither');
    state.flags.bbRoute = route;
    const encounterSpec = bbBaseEncounters.concat(bbRouteEncounters[route]);
    const made = [];
    encounterSpec.forEach((item) => {
      const copies = Math.max(1, Number(item.quantity) || 1);
      for (let i = 0; i < copies; i++) made.push(Object.assign({}, item, { quantity: 1 }));
    });
    const exploration = Object.keys(bbAncientDefs).map((id) => ({ kind: 'location', id: id }));
    [['04189', 'bbWindow'], ['04190', 'bbTimeline'], ['04090', 'bbTearInTime'], ['04091', 'bbLostInTime']].forEach((pair) => {
      const i = made.findIndex((c) => c.id === pair[0]);
      if (i >= 0) made.splice(i, 1);
      exploration.push({ kind: 'treachery', id: pair[0], effect: pair[1] });
    });
    state.encounter = { deck: shuffle(made, rng), discard: [] };
    state.explorationDeck = shuffle(exploration, rng);
    state.explorationSetAside = [];
    state.bbSetupRoute = route;
    // 战役导入：伊塔卡在黑暗中 -> 起手少 2 张；亚历山卓获救 -> +2 资源。
    if (!state.flags.tfaIchtacaAllied) {
      bbLiving(state).forEach((p) => {
        for (let i = 0; i < 2 && p.hand.length; i++) {
          p.discard.push(p.hand.pop());
        }
      });
      E.helpers.log(state, '伊塔卡心存芥蒂：每位调查员起手少 2 张牌。');
    }
    if (state.flags.tfaAlejandroRescued) {
      bbLiving(state).forEach((p) => { p.resources += 2; });
      E.helpers.log(state, '亚历山卓获救：每位调查员开局 +2 资源。');
    }
    state.bbStartQueue = bbLiving(state).map((p) => p.id);
    bbAskStart(state);
    E.helpers.log(state, '遭遇牌库 ' + made.length + ' 张；探索牌库 ' + exploration.length + ' 张（' + route + ' 路线）。');
  };

  /* ================= 04277《幽嘶深渊 / The Depths of Yoth》 ================= */
  E.registerScenarioCards({
    '04277': { id: '04277', type: 'scenario', name: '幽嘶深渊', englishName: 'The Depths of Yoth', text: '标准：骷髅 -X（X 为当前深度）；邪教徒/石板：揭示另一标记，失败时所在地点或连接地点的每个蛇族敌人回复 2 伤害；旧日：揭示另一标记，失败时在所在地点放 1 线索；自动失败 -2，若胜利区有 3+ 复仇则改为自动失败。', backText: '困难/专家：骷髅 -X，失败受 1 恐惧；其余同标准，自动失败 -4。' },
    '04278': { id: '04278', type: 'agenda', name: '下潜开始', englishName: 'The Descent Begins', doom: 3, text: '', backText: '找到追击区中闪避值最高的敌人，将其生成在本深度的起始地点。' },
    '04279': { id: '04279', type: 'agenda', name: '恐怖下潜', englishName: 'Horrific Descent', doom: 3, text: '', backText: '生成追击区闪避最高的敌人到本深度起点。有军用水壶的调查员选择：记录“收集了奇怪液体”，或不受影响。' },
    '04280': { id: '04280', type: 'agenda', name: '无尽洞窟', englishName: 'Endless Caverns', doom: 4, text: '', backText: '生成追击区闪避最高的敌人到本深度起点。选一名侦察员检查补给：有绳索则无事；否则检定敏捷(5)，失败受 1 点肉体创伤。' },
    '04281': { id: '04281', type: 'agenda', name: '血之城', englishName: 'City of Blood', doom: 4, text: '', backText: '若瓦卢西亚的预示者被放在一边，将其移到追击区。生成追击区闪避最高的敌人到本深度起点。' },
    '04282': { id: '04282', type: 'agenda', name: '撼动大地的怒火', englishName: 'Fury That Shakes the Earth', doom: 5, text: '强制 - 本议程放置第 3 个毁灭后：生成追击区闪避最高的敌人到本深度起点。', backText: '生成追击区闪避最高的敌人到本深度起点。若伊格被放在一边，将其生成在本深度起点。' },
    '04283': { id: '04283', type: 'agenda', name: '赤红深处', englishName: 'The Red Depths', doom: 5, text: '强制 - 本议程放置任意数量毁灭后：生成追击区闪避最高的敌人到本深度起点。', backText: '生成追击区闪避最高的敌人到本深度起点。本场景余下时间，当前议程获得“放置任意毁灭后生成追击区闪避最高的敌人”。' },
    '04284': { id: '04284', type: 'agenda', name: '复仇', englishName: 'VENGEANCE', doom: 0, text: '强制 - 神话阶段检查毁灭阈值步骤结束时：调查员按玩家顺序，为场上每点毁灭各抽 1 张额外遭遇卡。目标：若每名调查员均被击败，推进本议程。', backText: '（→R1）' },
    '04285': { id: '04285', type: 'act', name: '通往 Nexus 的旅程', englishName: 'Journey to the Nexus', clues: 3, text: '若你所在地点没有线索：探索。目标 - 回合结束时，若约斯台阶的调查员拥有足够线索，可以推进。（不在约斯台阶的调查员会被击败。）', backText: '当前深度 +1。若深度 5+（战役模式）→R2；否则：不在台阶者被击败，幸存者失去线索，场上敌人移入追击区，清掉地点毁灭，将地点与探索牌库全部放在一边；随机放置一张非台阶地点，幸存者从该处开始；重建探索牌库；本幕翻回正面。' },
    '04286': { id: '04286', type: 'location', name: '约斯台阶', englishName: 'Steps of Yoth', shroud: 3, clues: 0, traits: '古代. 遗忘. 约斯', text: '增加当前深度时，若台阶调查员共有 5 线索，台阶上的一名调查员从补给中划掉绳索：额外 +1 深度（每局一次）。' },
    '04287': { id: '04287', type: 'location', name: '蛇之城', englishName: 'City of the Serpents', shroud: 3, clues: 1, vengeance: 2, traits: '古代. 洞穴. 约斯', text: '蛇之城没有线索时，视为在胜利区（用于计算复仇）。' },
    '04288': { id: '04288', type: 'location', name: '异端之厅', englishName: 'Hall of Heresy', shroud: 4, clues: 1, vengeance: 2, traits: '古代. 洞穴. 约斯', text: '有调查员在异端之厅时，视为在胜利区（用于计算复仇）。' },
    '04289': { id: '04289', type: 'location', name: '崩塌的悬崖', englishName: 'Crumbling Precipice', shroud: 4, clues: 0, traits: '古代. 洞穴. 约斯', text: '强制 - 在此探索时：检定敏捷(4)、失败再检定(3)、再失败检定(2)；三次都失败则坠亡。' },
    '04290': { id: '04290', type: 'location', name: '约斯洞窟', englishName: 'Caverns of Yoth', shroud: 1, clues: 1, traits: '古代. 洞穴. 约斯', text: '强制 - 约斯洞窟进入游戏后：放置等于当前深度的线索。' },
    '04291': { id: '04291', type: 'location', name: '岔路', englishName: 'Forked Path', shroud: 2, clues: 2, traits: '古代. 洞穴. 约斯', text: '强制 - 在此探索时检查补给：若有地图，持续抽探索牌直到抽出 2 个连接地点；将两者置入游戏并选择 1 个移动。' },
    '04292': { id: '04292', type: 'location', name: '恩凯桥', englishName: "Bridge over N'kai", shroud: 2, clues: 1, traits: '古代. 洞穴. 约斯', text: '胜利区每有 1 点复仇，恩凯桥隐匿 +1。' },
    '04293': { id: '04293', type: 'location', name: '断裂通道', englishName: 'Broken Passage', shroud: 3, clues: 0, traits: '古代. 洞穴. 约斯', text: '强制 - 在此探索时检查补给：若没有鹤嘴锄，在断裂通道放 1 毁灭。' },
    '04294': { id: '04294', type: 'location', name: '废弃遗址', englishName: 'Abandoned Site', shroud: 0, clues: 1, traits: '古代. 洞穴. 约斯', text: 'X 为当前深度。' },
    '04295': { id: '04295', type: 'location', name: '明亮峡谷', englishName: 'Bright Canyon', shroud: 2, clues: 2, traits: '古代. 洞穴. 约斯', text: '强制 - 进入后若你中毒：受 1 伤害。行动：检查补给，有双筒望远镜则发现 2 线索（每深度限一次）。' },
    '04296': { id: '04296', type: 'enemy', name: '伊格', englishName: 'Yig', fight: 4, evade: 4, health: 12, damage: 3, horror: 3, victory: 5, traits: '古神. 蛇族. 精英', text: '猎手。群体。伊格 +6 生命。伊格所在地点有其他就绪蛇族敌人时，伊格不能受伤。伊格所在地点的其他蛇族敌人获得警戒和反击。' },
    '04297': { id: '04297', type: 'enemy', name: '深坑守卫', englishName: 'Pit Warden', fight: 4, evade: 1, health: 4, damage: 1, horror: 1, vengeance: 1, traits: '类人. 怪物. 蛇族', text: '生成：若伊格在场，生成在伊格所在地点；否则放入追击区。猎手。' },
    '04298': { id: '04298', type: 'enemy', name: '深渊吞噬者', englishName: 'Eater of the Depths', fight: 5, evade: 1, health: 6, damage: 3, horror: 2, victory: 2, traits: '怪物', text: '生成：随机放置一张放在一边的地点，并生成在那里。猎手。群体。X 为当前深度。' },
    '04299': { id: '04299', type: 'treachery', name: '瓦卢西亚之子', englishName: 'Children of Valusia', traits: '阴谋', text: '启示 - 置于议程牌旁。每个蛇族敌人战力与闪避 +1。强制 - 回合结束时弃掉 1 张瓦卢西亚之子。' },
    '04300': { id: '04300', type: 'treachery', name: '无光之影', englishName: 'Lightless Shadow', traits: '恐惧', text: '启示 - 检定敏捷(1+X)。失败受 2 伤害。' },
    '04301': { id: '04301', type: 'treachery', name: '深渊恐惧', englishName: 'Bathophobia', traits: '恐惧', text: '启示 - 检定意志(1+X)。失败受 2 恐惧。' },
    '04302': { id: '04302', type: 'treachery', name: '毒蛇之怒', englishName: "Serpent's Ire", traits: '阴谋', text: '启示 - 若追击区没有蛇族敌人，获得涌动。否则生成追击区战力最高的蛇族敌人并与你交战；检定敏捷(X)。失败则它立即攻击你。' },
    '04303': { id: '04303', type: 'asset', name: '年代遗物', englishName: 'Relic of Ages', traits: '道具. 遗物', text: '横置年代遗物：检定意志(4)。成功则从场上任意卡牌移除 1 毁灭（每局最多成功一次）。' }
  });

  const DOY_LOCATION_DEFS = {
    '04286': { cardId: '04286', name: '约斯台阶', shroud: 3, clues: 0, symbol: 'slash', connectionSymbols: ['moon', 'square', 'triangle', 'diamond', 'heart'], traits: '古代. 遗忘. 约斯', inPlay: false },
    '04287': { cardId: '04287', name: '蛇之城', shroud: 3, clues: 1, symbol: 'diamond', connectionSymbols: ['slash', 'curl', 'triangle', 'tablet', 'square'], vengeance: 2, traits: '古代. 洞穴. 约斯', inPlay: false },
    '04288': { cardId: '04288', name: '异端之厅', shroud: 4, clues: 1, symbol: 'triangle', connectionSymbols: ['slash', 'diamond', 'circle', 'square', 'tablet'], vengeance: 2, traits: '古代. 洞穴. 约斯', inPlay: false },
    '04289': { cardId: '04289', name: '崩塌的悬崖', shroud: 4, clues: 0, symbol: 'moon', connectionSymbols: ['slash', 'stripe', 'heart', 'tablet', 'curl'], traits: '古代. 洞穴. 约斯', inPlay: false },
    '04290': { cardId: '04290', name: '约斯洞窟', shroud: 1, clues: 1, symbol: 'curl', connectionSymbols: ['circle', 'moon', 'heart', 'diamond', 'stripe'], traits: '古代. 洞穴. 约斯', inPlay: false },
    '04291': { cardId: '04291', name: '岔路', shroud: 2, clues: 2, symbol: 'tablet', connectionSymbols: ['circle', 'diamond', 'moon', 'square', 'triangle'], traits: '古代. 洞穴. 约斯', inPlay: false },
    '04292': { cardId: '04292', name: '恩凯桥', shroud: 2, clues: 1, symbol: 'heart', connectionSymbols: ['slash', 'circle', 'curl', 'moon', 'stripe'], traits: '古代. 洞穴. 约斯', inPlay: false },
    '04293': { cardId: '04293', name: '断裂通道', shroud: 3, clues: 0, symbol: 'stripe', connectionSymbols: ['circle', 'curl', 'moon', 'square', 'heart'], traits: '古代. 洞穴. 约斯', inPlay: false },
    '04294': { cardId: '04294', name: '废弃遗址', shroud: 0, clues: 1, symbol: 'square', connectionSymbols: ['slash', 'diamond', 'triangle', 'tablet', 'stripe'], traits: '古代. 洞穴. 约斯', inPlay: false },
    '04295': { cardId: '04295', name: '明亮峡谷', shroud: 2, clues: 2, symbol: 'circle', connectionSymbols: ['curl', 'stripe', 'tablet', 'heart', 'triangle'], traits: '古代. 洞穴. 约斯', inPlay: false }
  };

  const DOY_AGENDAS = [
    { id: '04278', cardId: '04278', doom: 3, label: '议程 1 · 下潜开始' },
    { id: '04279', cardId: '04279', doom: 3, label: '议程 2 · 恐怖下潜' },
    { id: '04280', cardId: '04280', doom: 4, label: '议程 3 · 无尽洞窟' },
    { id: '04281', cardId: '04281', doom: 4, label: '议程 4 · 血之城' },
    { id: '04282', cardId: '04282', doom: 5, label: '议程 5 · 撼动大地的怒火' },
    { id: '04283', cardId: '04283', doom: 5, label: '议程 6 · 赤红深处' },
    { id: '04284', cardId: '04284', doom: 99, label: '议程 7 · 复仇' }
  ];

  function doyCoreEncounters(fury) {
    const pool = [
      { id: '04299', effect: 'doyChildren', quantity: 3 },
      { id: '04300', effect: 'doyLightlessShadow', quantity: 3 },
      { id: '04301', effect: 'doyBathophobia', quantity: 3 },
      { id: '04302', effect: 'doySerpentsIre', quantity: 2 },
      { id: '04083', key: 'tfaBrood', quantity: 3 },
      { id: '04084', key: 'tfaSerpentYoth', quantity: 1 },
      { id: '04085', effect: 'tfaCurseYig', quantity: 2 },
      { id: '04098', key: 'tfaFang', quantity: 2 },
      { id: '04099', effect: 'tfaSnakescourge', quantity: 2 },
      { id: '04100', effect: 'tfaSerpentsCall', quantity: 1 },
      { id: '04081', effect: 'tfaLostWilds', quantity: 3 },
      { id: '04082', effect: 'tfaLowSupplies', quantity: 2 },
      { id: '04092', effect: 'tfaIllOmen', quantity: 2 },
      { id: '04093', effect: 'tfaAncestralFear', quantity: 2 },
      { id: '04094', effect: 'tfaDeepDark', quantity: 3 },
      { id: '04101', effect: 'tfaCreepingPoison', quantity: 2 },
      { id: '04298', effect: 'doyEaterSpawn', quantity: 1 }
    ];
    if (fury > 0) pool.push({ id: '04297', effect: 'doyPitWardenSpawn', quantity: 3 });
    return pool;
  }

  const doy = E.defineScenario({
    key: 'oa_04277', scenarioId: '04277',
    chapter: 'The Forgotten Age · 第七章 · 幽嘶深渊',
    name: '幽嘶深渊', englishName: 'The Depths of Yoth', subtitle: 'The Depths of Yoth',
    campaign: 'The Forgotten Age', fidelity: 'manual', order: 8, xp: 0, next: 'oa_04314',
    start: '04286', startLabel: '约斯台阶',
    chaosBag: ['+1', '0', '0', '0', '-1', '-2', '-2', '-3', '-5', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto_fail', 'elder_sign'],
    locations: DOY_LOCATION_DEFS,
    enemies: Object.assign({
      doyYig: { card: '04296', cardId: '04296', name: '伊格', fight: 4, evade: 4, health: 12, damage: 3, horror: 3, victory: 5, hunter: true, massive: true, traits: '古神. 蛇族. 精英', text: '伊格 +6 生命；所在地点有其他就绪蛇族时不能受伤。' },
      doyPitWarden: { card: '04297', cardId: '04297', name: '深坑守卫', fight: 4, evade: 1, health: 4, damage: 1, horror: 1, vengeance: 1, hunter: true, traits: '类人. 怪物. 蛇族', text: '生成：伊格所在地点，否则追击区。' },
      doyEater: { card: '04298', cardId: '04298', name: '深渊吞噬者', fight: 5, evade: 1, health: 6, damage: 3, horror: 2, victory: 2, hunter: true, massive: true, traits: '怪物', text: '闪避值等于当前深度。生成：随机放置一张放在一边的地点。' }
    }, TFA_COMMON_ENEMIES),
    act: [
      { id: '04285', cardId: '04285', clues: 3, groupClues: true, groupAt: '04286', label: '场景 1 · 通往 Nexus 的旅程' }
    ],
    agenda: DOY_AGENDAS,
    encounters: doyCoreEncounters(0),
    resolutions: {
      R1: { label: 'R1 · 坠入深渊', result: 'resign', text: '蛇群把你逼到石桥边缘。你闭上眼，坠入无底的黑暗。', apply: (st) => doyFinish(st, 'R1') },
      R2: { label: 'R2 · 接近 Nexus', result: 'win', text: '红色的光晕退去，取而代之的是无法穿透的黑暗。Nexus 就在附近。', apply: (st) => doyFinish(st, 'R2') }
    },
    winText: '你们抵达了 Nexus 附近。',
    loseText: '你们坠入约斯的深渊。',
    how: '当前深度从 1 开始；每次推进第一幕，深度 +1。深度 5+ 进入 R2。当前深度越高，遭遇越强。敌人可逃入追击区，再被议程生成回本深度起点。'
  });

  function doyDepth(state) {
    return Math.max(1, Number(state.flags.doyDepth) || 1);
  }
  function doyLiving(state) {
    return (state.players || []).filter((p) => !p.defeated);
  }
  function doyAtStepsClues(state) {
    return doyLiving(state).filter((p) => p.location === '04286')
      .reduce((n, p) => n + (Number(p.clues) || 0), 0);
  }
  function doyMajoritySymbolList(v) {
    return Array.isArray(v) ? v : (v == null ? [] : [v]);
  }
  function doyConnects(from, to) {
    if (!from || !to) return false;
    const a = doyMajoritySymbolList(from.connectionSymbols);
    if (from.multiSymbols) return a.some((s) => doyMajoritySymbolList(from.multiSymbols).indexOf(s) >= 0);
    return !!(to.symbol && a.indexOf(to.symbol) >= 0);
  }
  function doySetAsideIds(state) {
    return Object.keys(state.locations).filter((id) => state.locations[id].inPlay === false);
  }
  function doyBuildExploration(state, rng) {
    const start = state.flags.doyStartLoc;
    const pool = doySetAsideIds(state).filter((id) => id !== '04286');
    const picks = [];
    while (picks.length < 4 && pool.length) {
      const i = Math.floor((rng || Math.random)() * pool.length);
      picks.push(pool.splice(i, 1)[0]);
    }
    state.explorationDeck = [{ kind: 'location', id: '04286' }].concat(picks.map((id) => ({ kind: 'location', id: id })));
    state.explorationDeck = shuffle(state.explorationDeck, rng || Math.random);
    state.explorationSetAside = [];
    if (start) E.helpers.log(state, '探索牌库重建：台阶 + ' + picks.length + ' 张随机地点。');
  }
  function doyRefreshLocations(state) {
    const d = doyDepth(state);
    const ven = doyVengeance(state);
    Object.keys(state.locations).forEach((id) => {
      const l = state.locations[id];
      if (l.cardId === '04292') l.shroud = 2 + ven;
      if (l.cardId === '04294') l.shroud = d;
    });
  }
  function doyVengeance(state) {
    let n = Number(state.vengeance) || 0;
    const c1 = state.locations['04287'];
    if (c1 && c1.inPlay !== false && (Number(c1.clues) || 0) === 0) n += 2;
    const c2 = state.locations['04288'];
    if (c2 && c2.inPlay !== false && doyLiving(state).some((p) => p.location === '04288')) n += 2;
    return n;
  }
  function doyToPursuit(state, enemy) {
    if (!enemy) return;
    enemy.location = null;
    enemy.engaged = false;
    enemy.engagedWith = [];
    state.enemies = (state.enemies || []).filter((e) => e !== enemy);
    state.pursuit = state.pursuit || [];
    if (state.pursuit.indexOf(enemy) < 0) state.pursuit.push(enemy);
    E.helpers.log(state, enemy.name + ' 退入追击区。');
  }
  function doyFromPursuit(state, enemy, loc, engageWith) {
    state.pursuit = (state.pursuit || []).filter((e) => e !== enemy);
    enemy.location = loc;
    enemy.engaged = !!engageWith;
    enemy.engagedWith = engageWith ? [engageWith] : [];
    enemy.exhausted = false;
    state.enemies = state.enemies || [];
    if (state.enemies.indexOf(enemy) < 0) state.enemies.push(enemy);
    E.helpers.log(state, enemy.name + ' 从追击区返回 ' + (state.locations[loc] ? state.locations[loc].name : loc) + '。');
  }
  function doySpawnPursuit(state, mode) {
    const pool = state.pursuit || [];
    if (!pool.length) {
      E.helpers.log(state, '追击区为空。');
      return null;
    }
    const key = mode === 'fight' ? 'fight' : 'evade';
    const e = pool.slice().sort((a, b) => (Number(b[key]) || 0) - (Number(a[key]) || 0))[0];
    const loc = state.flags.doyStartLoc || state.players[0].location;
    doyFromPursuit(state, e, loc, null);
    return e;
  }
  function doyConsumeRope(state, inv) {
    if (!inv) return false;
    if (inv.supplies && inv.supplies.rope) { inv.supplies.rope = false; return true; }
    if (state.tfaSupplies && state.tfaSupplies.rope) { state.tfaSupplies.rope = false; return true; }
    if (state.flags && state.flags.supply_rope) { state.flags.supply_rope = false; return true; }
    return false;
  }
  function doyRopeInvestigator(state) {
    if (state.flags.doyRopeUsed) return null;
    const need = 5 * Math.max(1, doyLiving(state).length);
    if (doyAtStepsClues(state) < need) return null;
    return doyLiving(state).find((p) => p.location === '04286' && supply(state, p, 'rope')) || null;
  }
  function doyDescend(state, rng, extraDepth) {
    let d = doyDepth(state) + 1;
    if ((Number(extraDepth) || 0) > 0) {
      state.flags.doyRopeUsed = true;
      d += 1;
      E.helpers.log(state, '在台阶划掉绳索：当前深度额外 +1。');
    }
    state.flags.doyDepth = d;
    if (d >= 5) {
      E.helpers.log(state, '当前深度达到 ' + d + '，抵达 Nexus 附近（R2）。');
      state.pendingResolution = {
        id: 'oa_04277-r2', title: '接近 Nexus', text: '你们穿过了约斯的红色深渊，Nexus 就在前方。', choices: ['R2']
      };
      return;
    }
    doyLiving(state).forEach((p) => {
      if (p.location !== '04286') {
        p.defeated = true;
        E.helpers.log(state, p.name + ' 没有跟上，被留在上一个深度。');
      }
    });
    const survivors = doyLiving(state);
    survivors.forEach((p) => { p.clues = 0; });
    (state.enemies || []).forEach((e) => { if (e.health > 0) doyToPursuit(state, e); });
    Object.keys(state.locations).forEach((id) => {
      const l = state.locations[id];
      l.doom = 0;
      l.inPlay = false;
      l.revealed = false;
      l.links = [];
      delete l.doyCavernDepthApplied;
      if (l.cardId === '04290') l.clues = 1;
    });
    const pool = doySetAsideIds(state).filter((id) => id !== '04286');
    const start = pool[Math.floor((rng || Math.random)() * pool.length)];
    if (start) {
      state.flags.doyStartLoc = start;
      state.locations[start].inPlay = true;
      state.locations[start].revealed = true;
      state.locations[start].links = [];
      survivors.forEach((p) => { p.location = start; });
      if (state.locations[start].cardId === '04290') { state.locations[start].clues = 1 + d; state.locations[start].doyCavernDepthApplied = true; }
      E.helpers.log(state, '进入深度 ' + d + '，从 ' + state.locations[start].name + ' 继续。');
    }
    doyBuildExploration(state, rng);
    state.act.stage = 1;
    state.act.cardId = '04285';
    state.act.label = '场景 1 · 通往 Nexus 的旅程';
    state.act.clues = 3;
    state.act.progress = 0;
    state.act.group = true;
    state.act.groupAt = '04286';
    doyRefreshLocations(state);
  }
  function doyApplyChildren(state) {
    const stacks = Number(state.flags.doyChildren) || 0;
    (state.enemies || []).concat(state.pursuit || []).forEach((e) => {
      const has = Number(e.doyChildBuff) || 0;
      if (has < stacks) {
        e.fight = (Number(e.fight) || 0) + (stacks - has);
        e.evade = (Number(e.evade) || 0) + (stacks - has);
        e.doyChildBuff = stacks;
      }
    });
  }
  function doyCheckYig(state) {
    const yig = (state.enemies || []).find((e) => e.cardId === '04296' && e.health > 0);
    if (!yig || !yig.location) return;
    (state.enemies || []).forEach((e) => {
      if (e === yig || e.location !== yig.location || e.health <= 0) return;
      if (/蛇族/.test(String(e.traits || ''))) {
        e.alert = true;
        e.retaliate = true;
      }
    });
  }
  function doyPendingR1(state) {
    state.pendingResolution = {
      id: 'oa_04277-r1', title: '坠入深渊', text: '蛇群将你们逼到石桥边缘。你们无路可退。', choices: ['R1']
    };
  }
  function doyFinish(state, res) {
    const depth = doyDepth(state);
    const ven = doyVengeance(state);
    state.flags.tfaYigFury = (Number(state.flags.tfaYigFury) || 0) + ven;
    E.helpers.log(state, '战役记录：伊格之怒 +' + ven + '（当前 ' + state.flags.tfaYigFury + '）。');
    const h = (state.enemies || []).find((e) => e.cardId === '04062' && e.health > 0);
    if (h) {
      state.flags.tfaHarbingerAlive = true;
      state.flags.tfaHarbingerDamage = Number(h.damageTaken) || 0;
    } else if (state.flags.doyHarbingerEntered) {
      state.flags.tfaHarbingerAlive = false;
    }
    state.xpAwardOverride = (Number(state.xpAwardOverride) || 0) + depth;
    E.helpers.log(state, '结局：深度 ' + depth + '，复仇 ' + ven + '，额外经验 +' + depth + '。');
    if (res === 'R2') {
      state.flags.tfaNexusNear = true;
      return;
    }
    state.flags.tfaFellIntoDepths = true;
    if (depth === 1) {
      state.flags.tfaCampaignLost = true;
      state.players.forEach((p) => { p.defeated = true; });
      E.helpers.log(state, '深度 1 坠落致命：所有调查员死亡，战役失败。');
    } else if (depth === 2) {
      doyLiving(state).forEach((p) => {
        p.trauma = p.trauma || {};
        p.trauma.physical = (Number(p.trauma.physical) || 0) + 2;
        p.maxHealth = Math.max(1, (Number(p.maxHealth) || 1) - 2);
      });
      E.helpers.log(state, '深度 2 坠落：每名调查员受 2 点肉体创伤。');
    } else if (depth === 3) {
      doyLiving(state).forEach((p) => {
        p.trauma = p.trauma || {};
        p.trauma.physical = (Number(p.trauma.physical) || 0) + 1;
        p.maxHealth = Math.max(1, (Number(p.maxHealth) || 1) - 1);
      });
      E.helpers.log(state, '深度 3 坠落：每名调查员受 1 点肉体创伤。');
    }
  }
  doy.hooks.setup = (state, payload) => {
    const rng = (payload && payload.rng) || state.rng || Math.random;
    const fury = Math.max(0, Number(state.flags.tfaYigFury) || 0);
    let start = 1;
    if (fury >= 21) start = 6;
    else if (fury >= 18) start = 5;
    else if (fury >= 15) start = 4;
    else if (fury >= 11) start = 3;
    else if (fury >= 6) start = 2;
    state.flags.doyAgendaStart = start;
    state.agenda.stages = DOY_AGENDAS.slice(start - 1).map((s) => Object.assign({}, s));
    state.agenda.stage = 1;
    state.agenda.doom = 0;
    state.agenda.max = state.agenda.stages[0].doom;
    state.agenda.label = state.agenda.stages[0].label;
    state.agenda.cardId = state.agenda.stages[0].cardId;
    state.flags.doyDepth = 1;
    state.pursuit = [];
    state.flags.doyChildren = 0;
    state.flags.doyRopeUsed = false;
    delete state.flags.doyRopePrompted;
    delete state.flags.doyCanteenQueue;
    delete state.flags.doyScoutPending;
    Object.keys(state.locations).forEach((id) => {
      state.locations[id].inPlay = false;
      state.locations[id].revealed = false;
      state.locations[id].links = [];
      state.locations[id].doom = 0;
      if (state.locations[id].cardId === '04290') state.locations[id].clues = 1;
    });
    const pool = Object.keys(state.locations).filter((id) => id !== '04286');
    const startLoc = pool[Math.floor(rng() * pool.length)];
    state.flags.doyStartLoc = startLoc;
    state.locations[startLoc].inPlay = true;
    state.locations[startLoc].revealed = true;
    state.players.forEach((p) => { p.location = startLoc; });
    if (state.locations[startLoc].cardId === '04290') {
      state.locations[startLoc].clues = 1 + 1;
      state.locations[startLoc].doyCavernDepthApplied = true;
    }
    const core = doyCoreEncounters(fury).map((c) => Object.assign({}, c));
    const made = [];
    core.forEach((item) => {
      for (let i = 0; i < (Number(item.quantity) || 1); i++) {
        made.push(Object.assign({}, item, { quantity: 1 }));
      }
    });
    state.encounter = { deck: shuffle(made, rng), discard: [] };
    doyBuildExploration(state, rng);
    state.act.stage = 1;
    state.act.cardId = '04285';
    state.act.clues = 3;
    state.act.group = true;
    state.act.groupAt = '04286';
    doyRefreshLocations(state);
    if (fury > 0) {
      const yig = E.helpers.spawnEnemy(state, 'doyYig', startLoc);
      state.enemies = state.enemies.filter((e) => e !== yig);
      yig.location = null;
      state.doyYig = yig;
      yig.maxHealth = 6 + 6 * Math.max(1, state.players.length);
      yig.health = yig.maxHealth;
      if (start >= 6) {
        state.pursuit.push(yig);
        E.helpers.log(state, '伊格进入追击区。');
      } else {
        E.helpers.log(state, '伊格被放在一边。');
      }
    }
    if (state.flags.tfaHarbingerAlive !== false) {
      const h = E.helpers.spawnEnemy(state, 'tfaHarbinger', startLoc);
      state.enemies = state.enemies.filter((e) => e !== h);
      const dmg = Math.max(0, Number(state.flags.tfaHarbingerDamage) || 0);
      h.health = Math.max(1, (Number(h.maxHealth) || 10) - dmg);
      h.damageTaken = dmg;
      state.flags.doyHarbingerEntered = true;
      state.doyHarbinger = h;
      if (start >= 5) {
        h.location = null;
        state.pursuit.push(h);
        E.helpers.log(state, '瓦卢西亚的预示者进入追击区（伤害 ' + dmg + '）。');
      } else {
        E.helpers.log(state, '瓦卢西亚的预示者被放在一边（伤害 ' + dmg + '）。');
      }
    }
    E.helpers.log(state, '幽嘶深渊开始：深度 1，从 ' + state.locations[startLoc].name + ' 出发；议程从第 ' + start + ' 阶段开始。遭遇牌库 ' + made.length + ' 张。');
  };
  function doyPhysicalTrauma(state, inv, n) {
    if (!inv) return;
    inv.trauma = inv.trauma || {};
    inv.trauma.physical = (Number(inv.trauma.physical) || 0) + (Number(n) || 0);
    inv.maxHealth = Math.max(1, (Number(inv.maxHealth) || 1) - (Number(n) || 0));
    E.helpers.log(state, inv.name + ' 受到 ' + n + ' 点肉体创伤。');
  }
  function doyAskCanteen(state) {
    if (state.pendingChoice) return false;
    const q = state.flags.doyCanteenQueue || [];
    while (q.length) {
      const id = q.shift();
      const inv = doyLiving(state).find((p) => p.id === id);
      if (!inv || !supply(state, inv, 'canteen')) continue;
      state.flags.doyCanteenQueue = q;
      state.pendingChoice = {
        id: 'doy_canteen', inv: inv.id, invName: inv.name,
        title: '军用水壶',
        text: '检查补给：你有军用水壶。要收集这种奇怪的液体吗？',
        options: [
          { key: 'collect', label: '收集奇怪液体' },
          { key: 'refuse', label: '不靠近它，不受影响' }
        ]
      };
      return true;
    }
    state.flags.doyCanteenQueue = [];
    return false;
  }
  function doyQueueCanteen(state) {
    state.flags.doyCanteenQueue = doyLiving(state).filter((p) => supply(state, p, 'canteen')).map((p) => p.id);
    doyAskCanteen(state);
  }
  function doyAskScout(state) {
    if (state.pendingChoice) { state.flags.doyScoutPending = true; return false; }
    const alive = doyLiving(state);
    if (!alive.length) { state.flags.doyScoutPending = false; return false; }
    if (alive.length === 1) {
      state.flags.doyScoutPending = false;
      state.flags.doyScout = alive[0].id;
      doyScoutCheck(state, alive[0]);
      return true;
    }
    state.flags.doyScoutPending = false;
    state.pendingChoice = {
      id: 'doy_scout', inv: null, invName: '队长',
      title: '选择侦察员',
      text: '队长选择一名调查员担任侦察员，检查其补给。',
      options: alive.map((p) => ({ key: p.id, label: p.name }))
    };
    return true;
  }
  function doyScoutCheck(state, inv) {
    if (!inv) return;
    if (supply(state, inv, 'rope')) {
      E.helpers.log(state, '侦察员 ' + inv.name + ' 带有绳索，全队安全攀上。');
      return;
    }
    state.flags.doyScoutTestInv = inv.id;
    state.pendingChoice = {
      id: 'doy_scout_test', inv: inv.id, invName: inv.name,
      title: '侦察员攀爬',
      text: '没有绳索：选择战斗或敏捷检定（难度 5）。失败受到 1 点肉体创伤。',
      options: [
        { key: 'combat', label: '战斗检定（5）' },
        { key: 'agility', label: '敏捷检定（5）' }
      ]
    };
  }
  function doyResolveScoutTest(state, inv, stat) {
    if (!inv) return;
    const ok = E.helpers.runTest(state, stat === 'agility' ? 'agility' : 'combat', 5, state.rng || Math.random, { inv: inv });
    if (ok) E.helpers.log(state, '侦察员 ' + inv.name + ' 攀爬成功。');
    else doyPhysicalTrauma(state, inv, 1);
  }
  doy.hooks.agendaAdvanced = (state, p) => {
    doyApplyChildren(state);
    const start = Number(state.flags.doyAgendaStart) || 1;
    const left = start + (Number(p.from) || 0) - 1;
    if (left >= 1) doySpawnPursuit(state, 'evade');
    if (left === 2) doyQueueCanteen(state);
    if (left === 3) doyAskScout(state);
    if (left === 4 && state.doyHarbinger && state.pursuit.indexOf(state.doyHarbinger) < 0) {
      state.pursuit.push(state.doyHarbinger);
      state.doyHarbinger.location = null;
      E.helpers.log(state, '血之城：瓦卢西亚的预示者进入追击区。');
    }
    if (left === 5 && state.doyYig && state.pursuit.indexOf(state.doyYig) < 0 && state.enemies.indexOf(state.doyYig) < 0) {
      doyFromPursuit(state, state.doyYig, state.flags.doyStartLoc, null);
      E.helpers.log(state, '伊格在深处现身。');
    }
    if (left === 6) state.flags.doyRedDepths = true;
    if (left === 7) state.flags.doyVengeanceAgenda = true;
    doyRefreshLocations(state);
  };
  doy.hooks.actAdvanced = (state, p) => {
    if (p.from === 1) {
      state.actAdvanceOverride = { ok: true, state };
      if (state.flags.doyRopePrompted) return;
      const ropeInv = doyRopeInvestigator(state);
      if (ropeInv) {
        state.flags.doyRopePrompted = true;
        if (!state.pendingChoice) {
          state.pendingChoice = {
            id: 'doy_rope_choice', inv: ropeInv.id, invName: ropeInv.name,
            title: '约斯台阶：绳索',
            text: '台阶上的调查员共有 ' + (5 * Math.max(1, doyLiving(state).length)) + ' 个线索。要划掉绳索，让当前深度额外 +1 吗？',
            options: [
              { key: 'use', label: '划掉绳索：深度额外 +1' },
              { key: 'skip', label: '保留绳索，正常下潜' }
            ]
          };
        }
        return;
      }
      doyDescend(state, state.rng || Math.random, 0);
    }
  };
  doy.hooks.enemySpawned = (state, payload) => {
    const e = payload && payload.enemy;
    if (e && String(e.cardId) === '04296') {
      const n = Math.max(1, doyLiving(state).length);
      e.maxHealth = 6 + 6 * n;
      e.health = Math.max(1, e.maxHealth - (Number(e.damageTaken) || 0));
    }
    doyCheckYig(state);
    doyApplyChildren(state);
  };
  doy.hooks.investigate = (state) => {
    doyRefreshLocations(state);
    doyCheckYig(state);
  };
  doy.hooks.enterLocation = (state, p) => {
    const loc = p.location || p.to;
    const inv = p.inv;
    if (!loc || !inv) return;
    if (loc.cardId === '04290' && !loc.doyCavernDepthApplied) {
      loc.clues = (Number(loc.clues) || 0) + doyDepth(state);
      loc.doyCavernDepthApplied = true;
      E.helpers.log(state, '约斯洞窟：额外放置 ' + doyDepth(state) + ' 个线索。');
    }
    if (loc.cardId === '04295' && inv.poisoned) {
      E.helpers.takeDamage(state, inv, 1);
      E.helpers.log(state, '明亮峡谷：中毒，受到 1 点伤害。');
    }
    doyRefreshLocations(state);
    doyCheckYig(state);
  };
  doy.hooks.exploreGate = (state, inv, loc) => {
    if (!loc) return null;
    state.flags.doyLastExploreFrom = loc.id;
    if (loc.cardId === '04289') {
      const actor = inv || state.inv;
      const series = [['will', 4], ['agility', 3], ['combat', 2]];
      for (let i = 0; i < series.length; i++) {
        if (E.helpers.runTest(state, series[i][0], series[i][1], state.rng || Math.random, { inv: actor })) {
          E.helpers.log(state, '岌岌可危的悬崖：' + series[i][0] + '(' + series[i][1] + ')成功，继续探索。');
          return null;
        }
        E.helpers.log(state, '崩塌的悬崖：' + series[i][0] + '(' + series[i][1] + ')失败。');
      }
      actor.defeated = true;
      actor.deathByCliff = true;
      E.helpers.log(state, actor.name + ' 三次检定全部失败，坠崖身亡。');
      return '岌岌可危的悬崖：三次检定全部失败，你坠崖身亡';
    }
    if (loc.cardId === '04291' && supply(state, inv, 'map')) {
      return '岔路：请使用「地图探索」抽取 2 个连接地点';
    }
    return null;
  };
  doy.hooks.choiceResolved = (state, p) => {
    const inv = state.players.find((x) => x.id === (p && (p.inv == null ? p.invId : p.inv)))
      || state.players.find((x) => x.id === p.inv) || state.players.find((x) => x.id === p.invId) || state.inv;
    if (!p) return;
    if (p.id === 'doy_canteen') {
      if (String(p.choice) === 'collect') {
        state.flags.tfaStrangeLiquid = true;
        E.helpers.log(state, (inv ? inv.name : '一名调查员') + ' 收集了奇怪液体。');
      } else {
        E.helpers.log(state, (inv ? inv.name : '一名调查员') + ' 没有靠近奇怪液体。');
      }
      state.flags.doyCanteenQueue = (state.flags.doyCanteenQueue || []).filter((x) => x !== (inv && inv.id));
      doyAskCanteen(state);
      return;
    }
    if (p.id === 'doy_scout') {
      const scout = state.players.find((x) => x.id === p.choice);
      doyScoutCheck(state, scout || doyLiving(state)[0]);
      return;
    }
    if (p.id === 'doy_scout_test') {
      doyResolveScoutTest(state, inv, String(p.choice));
      return;
    }
    if (p.id === 'doy_rope_choice') {
      const use = String(p.choice) === 'use';
      if (use) doyConsumeRope(state, inv);
      delete state.flags.doyRopePrompted;
      doyDescend(state, state.rng || Math.random, use ? 1 : 0);
      return;
    }
    if (p.id !== 'doy_fork_choice') return;
    const dest = state.locations[p.choice];
    if (!inv || !dest) return;
    inv.location = dest.id;
    inv.exploredThisTurn = true;
    E.helpers.log(state, inv.name + ' 沿地图选择移动到 ' + dest.name + '。');
    doyRefreshLocations(state);
  };
  doy.hooks.explore = (state, p) => {
    const from = state.flags.doyLastExploreFrom;
    if (from === '04293' && !state.flags.doySkipBrokenDoom && !supply(state, p.inv, 'pickaxe')) {
      state.locations['04293'].doom = (Number(state.locations['04293'].doom) || 0) + 1;
      E.helpers.log(state, '断裂通道：没有鹤嘴锄，放置 1 个毁灭。');
    }
    doyRefreshLocations(state);
  };
  doy.hooks.doomPlaced = (state, p) => {
    const actual = (Number(state.flags.doyAgendaStart) || 1) + state.agenda.stage - 1;
    if ((actual === 5 && Number(p.doom) === 3) || (actual === 6 && Number(p.amount) > 0)) {
      doySpawnPursuit(state, 'evade');
    }
    doyRefreshLocations(state);
  };
  doy.hooks.mythosPhaseEnd = (state) => {
    const actual = (Number(state.flags.doyAgendaStart) || 1) + state.agenda.stage - 1;
    if (actual !== 7 || state.phase === 'ended') return;
    let doom = Number(state.agenda.doom) || 0;
    Object.keys(state.locations).forEach((id) => { doom += Number(state.locations[id].doom) || 0; });
    (state.enemies || []).forEach((e) => { doom += Number(e.doom) || 0; });
    if (!doom) return;
    E.helpers.log(state, '复仇议程：场上 ' + doom + ' 个毁灭，追加遭遇牌。');
    doyLiving(state).forEach((inv) => {
      for (let i = 0; i < doom && state.phase !== 'ended'; i++) E.helpers.drawEncounter(state, state.rng || Math.random, inv);
    });
  };
  doy.hooks.turnStart = (state, p) => {
    doyApplyChildren(state);
    doyCheckYig(state);
    doyRefreshLocations(state);
    if ((state.flags.doyCanteenQueue || []).length) doyAskCanteen(state);
    if (state.flags.doyScoutPending) doyAskScout(state);
    if (!doyLiving(state).length && !state.pendingResolution) doyPendingR1(state);
  };
  doy.hooks.roundEnd = (state) => {
    if (Number(state.flags.doyChildren) > 0) {
      state.flags.doyChildren = Number(state.flags.doyChildren) - 1;
      (state.enemies || []).concat(state.pursuit || []).forEach((e) => {
        if (Number(e.doyChildBuff) > Number(state.flags.doyChildren)) {
          e.fight = Math.max(0, (Number(e.fight) || 0) - 1);
          e.evade = Math.max(0, (Number(e.evade) || 0) - 1);
          e.doyChildBuff = Number(state.flags.doyChildren);
        }
      });
      E.helpers.log(state, '回合结束：弃掉 1 张瓦卢西亚之子。');
    }
    if (!doyLiving(state).length) {
      if (!state.pendingResolution) doyPendingR1(state);
      return;
    }
    if (state.act.stage === 1 && doyAtStepsClues(state) >= 3 && !state.pendingResolution && !state.pendingChoice) {
      E.helpers.advanceAct(state);
    }
  };
  doy.actProgress = (state) => {
    const n = doyAtStepsClues(state);
    const at = doyLiving(state).filter((p) => p.location === '04286').length;
    return { text: '深度 ' + doyDepth(state) + ' · 台阶 ' + at + '/' + doyLiving(state).length + ' 人 · 线索 ' + n + ' / 3', value: n, max: 3 };
  };
  doy.locationAbilityFor = (state, loc) => {
    if (loc && loc.cardId === '04291') {
      return {
        label: '行动：地图探索（抽 2 个连接地点并选择）', cost: 1,
        can: (st, inv) => {
          if ((Number(loc.clues) || 0) > 0) return '岔路还有线索，必须先清空才能探索';
          return supply(st, inv, 'map') ? null : '你没有地图';
        },
        use: (st, inv) => {
          const deck = st.explorationDeck || [];
          const aside = [];
          const picks = [];
          while (deck.length && picks.length < 2) {
            const entry = deck.shift();
            if (!entry) continue;
            if (entry.kind === 'treachery') { aside.push(entry); continue; }
            const next = st.locations[entry.id || entry];
            if (!next) continue;
            const a = Array.isArray(loc.connectionSymbols) ? loc.connectionSymbols : [loc.connectionSymbols];
            if (!next.symbol || a.indexOf(next.symbol) < 0) { aside.push(entry); continue; }
            picks.push(next);
          }
          aside.forEach((x) => deck.push(x));
          st.explorationDeck = shuffle(deck, st.rng || Math.random);
          if (!picks.length) return { ok: false, msg: '探索牌库中没有与岔路相连的地点' };
          picks.forEach((p) => {
            p.inPlay = true;
            p.revealed = true;
            p.links = p.links || [];
            if (p.links.indexOf('04291') < 0) p.links.push('04291');
          });
          loc.links = loc.links || [];
          picks.forEach((p) => { if (loc.links.indexOf(p.id) < 0) loc.links.push(p.id); });
          if (picks.length === 1) {
            inv.location = picks[0].id;
            inv.exploredThisTurn = true;
            return { text: '地图只标出了 ' + picks[0].name + '，你移动到那里' };
          }
          st.pendingChoice = {
            id: 'doy_fork_choice', inv: inv.id, invName: inv.name,
            title: '岔路', text: '地图标出了两条相连的路，选择 1 个地点移动。',
            options: picks.map((p) => ({ key: p.id, label: p.name }))
          };
          return { text: '地图标出了 ' + picks.map((p) => p.name).join(' 与 ') };
        }
      };
    }
    if (loc && loc.cardId === '04295') {
      return {
        label: '行动：双筒望远镜（每深度限一次）', cost: 1,
        can: (st, inv) => {
          if (!supply(st, inv, 'binoculars')) return '你没有双筒望远镜';
          if (Number(st.flags.doyBinocDepth) === doyDepth(st)) return '本深度已经用过';
          if ((Number(loc.clues) || 0) <= 0) return '明亮峡谷没有线索';
          return null;
        },
        use: (st, who) => {
          st.flags.doyBinocDepth = doyDepth(st);
          const n = Math.min(2, Number(loc.clues) || 0);
          if (!n) return { ok: false, msg: '明亮峡谷没有线索' };
          loc.clues = (Number(loc.clues) || 0) - n;
          who.clues = (Number(who.clues) || 0) + n;
          return { text: '你用双筒望远镜发现了 ' + n + ' 个线索' };
        }
      };
    }
    return null;
  };
  doy.damageZeroed = (state, inv, enemy) => {
    if (!enemy || enemy.cardId !== '04296') return false;
    return (state.enemies || []).some((e) => e !== enemy && e.health > 0 && !e.exhausted
      && e.location === enemy.location && /蛇族/.test(String(e.traits || '')));
  };
  doy.investigateBlocked = null;
  doy.forceFailToken = (state, token) => token === 'elder_thing' && doyVengeance(state) >= 3;
  doy.handLimitFor = () => 8;

  E.registerEncounterEffect('doyPitWardenSpawn', (state, card, rng, inv) => {
    const yig = (state.enemies || []).find((e) => e.cardId === '04296' && e.health > 0);
    const e = E.helpers.spawnEnemy(state, 'doyPitWarden', yig && yig.location ? yig.location : inv.location);
    if (!yig) doyToPursuit(state, e);
    E.helpers.log(state, yig ? '深坑守卫生成在伊格所在地点。' : '深坑守卫进入追击区。');
  });
  E.registerEncounterEffect('doyEaterSpawn', (state, card, rng, inv) => {
    const pool = doySetAsideIds(state).filter((id) => id !== '04286');
    let loc = inv.location;
    if (pool.length) {
      loc = pool[Math.floor((rng || Math.random)() * pool.length)];
      state.locations[loc].inPlay = true;
      state.locations[loc].revealed = true;
      state.locations[loc].links = state.locations[loc].links || [];
      if (state.locations[loc].cardId === '04290') {
        state.locations[loc].clues = 1 + doyDepth(state);
        state.locations[loc].doyCavernDepthApplied = true;
      }
    }
    const e = E.helpers.spawnEnemy(state, 'doyEater', loc);
    e.evade = doyDepth(state);
    e.maxHealth = 6;
    e.health = 6;
    E.helpers.log(state, '深渊吞噬者生成在 ' + state.locations[loc].name + '，闪避 ' + e.evade + '。');
  });
  E.registerEncounterEffect('doyChildren', (state) => {
    state.flags.doyChildren = (Number(state.flags.doyChildren) || 0) + 1;
    doyApplyChildren(state);
    E.helpers.log(state, '瓦卢西亚之子进入场边：所有蛇族敌人战力与闪避 +1。');
  });
  E.registerEncounterEffect('doyLightlessShadow', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'agi', 1 + doyDepth(state), rng, { inv }, (ok) => {
    if (ok) return;
    E.helpers.takeDamage(state, inv, 2);
    E.helpers.log(state, '无光之影：受到 2 点伤害。');
    });
  });
  E.registerEncounterEffect('doyBathophobia', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 1 + doyDepth(state), rng, { inv }, (ok) => {
    if (ok) return;
    E.helpers.takeHorror(state, inv, 2);
    E.helpers.log(state, '深渊恐惧：受到 2 点恐惧。');
    });
  });
  E.registerEncounterEffect('doySerpentsIre', (state, card, rng, inv) => {
    const serpents = (state.pursuit || []).filter((e) => /蛇族/.test(String(e.traits || '')));
    if (!serpents.length) {
      E.helpers.log(state, '毒蛇之怒：追击区没有蛇族敌人，获得涌动。');
      E.helpers.drawEncounter(state, rng, inv);
      return;
    }
    const e = serpents.slice().sort((a, b) => (Number(b.fight) || 0) - (Number(a.fight) || 0))[0];
    doyFromPursuit(state, e, inv.location, inv.id);
    E.helpers.runTestThen(state, 'agi', Number(e.fight) || 1, rng, { inv }, (ok) => {
    if (!ok) {
      E.helpers.takeDamage(state, inv, Number(e.damage) || 0);
      E.helpers.takeHorror(state, inv, Number(e.horror) || 0);
      E.helpers.log(state, e.name + ' 立即攻击 ' + inv.name + '。');
    }
    });
  });

  /* ================= 04314《破碎永世 / Shattered Aeons》 ================= */
  E.registerScenarioCards({
    '04314': { id: '04314', type: 'scenario', name: '破碎永世', englishName: 'Shattered Aeons', text: '标准：骷髅 -2（年代遗物在你所在地点时 -4）；信徒 -2，未至少成功 1 点时在最近邪教徒敌人放 1 毁灭；石碑 -2，中毒则自动失败；旧日 -2，失败时把遭遇弃牌堆最上方的「妖术」洗回探索牌库。', backText: '困难/专家：骷髅 -3（遗物同处时 -5）；信徒 -3 放毁灭；石碑 -3 且失败给中毒弱点；旧日 -3。' },
    '04315': { id: '04315', type: 'agenda', name: '时间之线', englishName: 'Threads of Time', doom: 6, text: '强制 - 若手持/牌库/弃牌堆/场上带年代遗物的调查员被击败：立即推进到议程 3。', backText: '生成放在一边的无形孽生到纳克特枢纽。' },
    '04316': { id: '04316', type: 'agenda', name: '摇摆之线', englishName: 'Pendulous Threads', doom: 7, text: '强制 - 带遗物调查员被击败：立即推进到议程 3。', backText: '纳克特枢纽摇摇欲坠。' },
    '04317': { id: '04317', type: 'agenda', name: '断裂之线', englishName: 'Snapped Threads', doom: 12, text: '强制 - 带遗物调查员被击败：推进到本议程。', backText: '（→R4）' },
    '04318': { id: '04318', type: 'act', name: '彼界', englishName: 'Worlds Beyond', clues: 2, text: '强制 - 敌人要在空地点生成但没有空地点时：从探索牌库揭示直到地点，置入该地点并生成敌人，然后洗牌。', backText: '把放在一边的「时间中的口袋」洗入探索牌库。' },
    '04319': { id: '04319', type: 'act', name: '寻找兄弟会', englishName: 'Search for the Brotherhood', clues: 0, text: '目标 - 若调查员进入「时间中的口袋」，推进。', backText: '把 6 张破碎地点洗入探索牌库；每人把遭遇弃牌堆最上方的妖术洗入探索牌库。若遗物失踪，把「释放时间洪流」附到「时间中的口袋」；推进到第三幕。' },
    '04320': { id: '04320', type: 'act', name: '伊萨遗物', englishName: 'The Yithian Relic', clues: 0, text: '行动：从牌库或弃牌堆找年代遗物加入手牌。行动：若遗物附在你所在地点且该地点没有线索，取得遗物控制权。目标 - 若调查员控制年代遗物，推进。', backText: '遗物离场则把附属地点洗回探索牌库并重置到第三幕。若伊克塔卡敌视：在枢纽生成她；若亚历杭德罗敌视：在口袋生成他。' },
    '04321': { id: '04321', type: 'act', name: '修补破碎', englishName: 'Mend the Shatter', clues: 0, text: '行动：在无线索的破碎地点，检定意志或智力(3)。成功则把该地点面朝下附到年代遗物，地点上所有调查员与敌人移到「时间中的口袋」。目标 - 附属地点数等于 1 + 开局调查员数时推进。', backText: '若控制的是「重夺过去」版本 →R5；否则 →R1。' },
    '04322': { id: '04322', type: 'act', name: '失乐园', englishName: 'Paradise Lost', clues: 0, text: '同「修补破碎」的附地行动。目标 - 若瓦卢西亚附在年代遗物上，推进。', backText: '（→R2）' },
    '04323': { id: '04323', type: 'act', name: '时间锁', englishName: 'Timelock', clues: 0, text: '同「修补破碎」的附地行动。目标 - 若纳克特城附在年代遗物上，推进。', backText: '（→R3）' },
    '04324': { id: '04324', type: 'location', name: '纳克特枢纽', englishName: "Nexus of N'kai", shroud: 4, clues: 1, traits: '古代. 异界', text: '强制 - 从枢纽移动到异界地点或反向移动后：受到该异界地点上每个线索 1 点恐惧。行动：探索。' },
    '04325': { id: '04325', type: 'enemy', name: '伊克塔卡', englishName: 'Ichtaca', fight: 4, evade: 4, health: 6, damage: 2, horror: 1, victory: 2, traits: '人形. 怪物. 蛇族. 精英', text: '猎手。反击。行动：谈判 - 检定智力(5)，揭示信徒则自动成功；失败她攻击你，成功翻面。' },
    '04326': { id: '04326', type: 'enemy', name: '亚历杭德罗·维拉', englishName: 'Alejandro Vela', fight: 6, evade: 3, health: 4, damage: 1, horror: 2, victory: 2, traits: '人形. 邪教徒. 精英', text: '警戒。猎手。行动：谈判 - 检定智力(5)，揭示石碑则自动成功；失败他攻击你，成功翻面。' },
    '04327': { id: '04327', type: 'location', name: '犹格斯', englishName: 'Yuggoth', shroud: 2, clues: 3, traits: '异界', text: '行动：把犹格斯上的 1 个线索翻到毁灭面。抽 1 张牌。' },
    '04328': { id: '04328', type: 'location', name: '拉莱耶海岸', englishName: "Shores of R'lyeh", shroud: 1, clues: 2, traits: '异界', text: '拉莱耶海岸的隐匿 + 其上每张卡的毁灭数。强制 - 进入后：在拉莱耶海岸放 1 毁灭。' },
    '04329': { id: '04329', type: 'location', name: '不可见之城', englishName: 'City of the Unseen', shroud: 4, clues: 1, traits: '异界', text: '强制 - 在不可见之城的邪教徒敌人身上放毁灭后：再在该敌人上放 1 毁灭。' },
    '04330': { id: '04330', type: 'location', name: '时间中的口袋', englishName: 'A Pocket in Time', shroud: 5, clues: 1, victory: 1, traits: '超维度', text: '强制 - 从口袋移动到破碎地点或反向：受到该破碎地点每个线索 1 点伤害。行动：探索。' },
    '04331': { id: '04331', type: 'location', name: '纽约废墟', englishName: 'Ruins of New York', shroud: 1, clues: 3, victory: 0, traits: '破碎. 未来. 废墟', text: '强制 - 进入后：把主调查员牌库顶 1 张牌面朝下放在这里（3–4 人时 2 张），视为战力 2 / 生命 2 / 闪避 2 / 伤害 1 的飞天水螅敌人。' },
    '04332': { id: '04332', type: 'location', name: '姆', englishName: 'Mu', shroud: 1, clues: 4, victory: 1, traits: '破碎. 古代', text: '你在姆时，每次检定首次揭示骷髅/信徒/石碑/旧日，额外揭示 1 个标记。' },
    '04333': { id: '04333', type: 'location', name: '亚特兰蒂斯', englishName: 'Atlantis', shroud: 3, clues: 2, traits: '破碎. 古代', text: '强制 - 任意地点检定揭示自动失败：在亚特兰蒂斯放 1 毁灭；若有 3+ 毁灭，移出游戏，其上所有敌人与调查员被击败。' },
    '04334': { id: '04334', type: 'location', name: '纳克特城', englishName: 'Pnakotus', shroud: 2, clues: 3, victory: 1, traits: '破碎. 古代', text: '行动：若袋中或场上封印有 3+ 石碑，发现纳克特城全部线索并抽等量牌（团队每局一次）。' },
    '04335': { id: '04335', type: 'location', name: '瓦卢西亚', englishName: 'Valusia', shroud: 4, clues: 2, victory: 1, traits: '破碎. 古代', text: '行动：若袋中或场上封印有 3+ 信徒，治疗 2 伤害 2 恐惧，瓦卢西亚隐匿变为 0（团队每局一次）。' },
    '04336': { id: '04336', type: 'location', name: '冷原高原', englishName: 'Plateau of Leng', shroud: 3, clues: 1, traits: '破碎. 现世', text: '强制 - 在冷原高原检定揭示旧日：受 1 点恐惧。' },
    '04337': { id: '04337', type: 'enemy', name: '无形孽生', englishName: 'Formless Spawn', subtitle: 'From the Abyss', fight: 2, evade: 2, health: 10, damage: 3, horror: 3, victory: 2, massive: true, traits: '怪物. 畸变. 精英', text: '生成：纳克特枢纽。群体。不能移动或被移动。无形孽生每在纳克特枢纽的每张卡上（包括枢纽自身）的每 1 点毁灭获得 +1 战力与 +1 闪避。' },
    '04338': { id: '04338', type: 'enemy', name: '时间吞噬者', englishName: 'Temporal Devourer', fight: 4, evade: 4, health: 5, damage: 1, horror: 1, traits: '怪物. 超维度', text: '生成：最远的破碎或超维度地点；场上没有此类地点时，时间吞噬者获得涌动。猎手。强制 - 时间吞噬者进入破碎或超维度地点后：在该地点放 1 线索（从供应堆拿取）。' },
    '04339': { id: '04339', type: 'treachery', name: '破碎纪元', englishName: 'Shattered Ages', traits: '妖术', text: '启示 - 检定意志(4)。失败则除枢纽外每个地点放 1 线索。' },
    '04340': { id: '04340', type: 'treachery', name: '世界之间', englishName: 'Between Worlds', traits: '妖术', text: '启示 - 作为异界地点置入游戏（隐匿 3、线索 1），你移动到那里，与枢纽连接。若从探索牌库抽出，本次探索仍视为失败。' },
    '04341': { id: '04341', type: 'treachery', name: '时间侵蚀', englishName: 'Wracked by Time', traits: '妖术', text: '启示 - 检定意志(3)；每个在破碎地点的调查员也要检定。失败受 2 伤害，未击败的承伤资产洗回牌库。' },
    '04342': { id: '04342', type: 'treachery', name: '蔓延黑暗', englishName: 'Creeping Darkness', traits: '妖术', text: '启示 - 附到纳克特枢纽，放 1 毁灭。无形孽生每名调查员 +1 生命。行动行动：检定意志(3) 或有火把则弃掉。' },
    '04343': { id: '04343', type: 'asset', name: '年代遗物', englishName: 'Relic of Ages', subtitle: '释放时间洪流', traits: '道具. 遗物', text: '强制 - 探索时结算妖术后：把它洗回探索牌库而不是弃掉。' }
  });

  const SA_LOCATION_DEFS = {
    '04324': { cardId: '04324', name: '纳克特枢纽', shroud: 4, clues: 1, symbol: 'otherworld', connectionSymbols: ['otherworld'], traits: '古代. 异界', inPlay: true },
    '04327': { cardId: '04327', name: '犹格斯', shroud: 2, clues: 3, symbol: 'otherworld', connectionSymbols: ['otherworld'], traits: '异界', inPlay: false },
    '04328': { cardId: '04328', name: '拉莱耶海岸', shroud: 1, clues: 2, symbol: 'otherworld', connectionSymbols: ['otherworld'], traits: '异界', inPlay: false },
    '04329': { cardId: '04329', name: '不可见之城', shroud: 4, clues: 1, symbol: 'otherworld', connectionSymbols: ['otherworld'], traits: '异界', inPlay: false },
    '04330': { cardId: '04330', name: '时间中的口袋', shroud: 5, clues: 1, victory: 1, symbol: 'otherworld', connectionSymbols: ['otherworld'], traits: '超维度', inPlay: false },
    '04331': { cardId: '04331', name: '纽约废墟', shroud: 1, clues: 3, symbol: 'otherworld', connectionSymbols: ['otherworld'], traits: '破碎. 未来. 废墟', inPlay: false },
    '04332': { cardId: '04332', name: '姆', shroud: 1, clues: 4, victory: 1, symbol: 'otherworld', connectionSymbols: ['otherworld'], traits: '破碎. 古代', inPlay: false },
    '04333': { cardId: '04333', name: '亚特兰蒂斯', shroud: 3, clues: 2, symbol: 'otherworld', connectionSymbols: ['otherworld'], traits: '破碎. 古代', inPlay: false },
    '04334': { cardId: '04334', name: '纳克特城', shroud: 2, clues: 3, victory: 1, symbol: 'otherworld', connectionSymbols: ['otherworld'], traits: '破碎. 古代', inPlay: false },
    '04335': { cardId: '04335', name: '瓦卢西亚', shroud: 4, clues: 2, victory: 1, symbol: 'otherworld', connectionSymbols: ['otherworld'], traits: '破碎. 古代', inPlay: false },
    '04336': { cardId: '04336', name: '冷原高原', shroud: 3, clues: 1, symbol: 'otherworld', connectionSymbols: ['otherworld'], traits: '破碎. 现世', inPlay: false }
  };

  const SA_SHATTERED = ['04331', '04332', '04333', '04334', '04335', '04336'];
  const SA_OTHERWORLD = ['04327', '04328', '04329'];
  /* 年代遗物的三个官方版本：04343 释放时间洪流（遗物失踪）、04303 重夺过去（找到且自行其道）、04191 阻隔未来（找到但未自行其道）。04061 为早年数据兼容。 */
  const SA_RELIC_CODES = ['04343', '04303', '04191', '04061'];
  const SA_RELIC_NAMES = {
    '04343': '年代遗物（释放时间洪流）',
    '04303': '年代遗物（重夺过去）',
    '04191': '年代遗物（阻隔未来）',
    '04061': '年代遗物'
  };
  function saRelicCardOf(state) {
    return (state.flags && state.flags.saRelicCard) || '04343';
  }

  function saCardFacts(id) {
    return ((E.SCENARIO_FACTS || {})[id]) || ((E.CARDS || {})[id]) || {};
  }
  function saCast() {
    return [
      { id: '04338', key: 'saDevourer', quantity: 2 },
      { id: '04339', effect: 'saShatteredAges', quantity: 2 },
      { id: '04340', effect: 'saBetweenWorlds', quantity: 2 },
      { id: '04341', effect: 'saWrackedByTime', quantity: 3 },
      { id: '04342', effect: 'saCreepingDarkness', quantity: 2 },
      { id: '04095', key: 'tfaCultist', quantity: 2 },
      { id: '04096', effect: 'tfShadowed', quantity: 2 },
      { id: '04097', effect: 'tfWordsOfPower', quantity: 2 },
      { id: '04090', effect: 'tfaTearTime', quantity: 3 },
      { id: '04091', effect: 'tfaLostTime', quantity: 2 },
      { id: '01166', name: '远古恶灵', ops: [{ doom: 1 }], quantity: 3 },
      { id: '04083', key: 'tfaBrood', quantity: 3 },
      { id: '04084', key: 'tfaSerpentYoth', quantity: 1 },
      { id: '04085', effect: 'tfaCurseYig', quantity: 2 }
    ];
  }

  function saRelicAsset(state) {
    return (state.storyAssets || []).find((a) => a.key === 'saRelic');
  }
  function saRelicHolder(state) {
    const relic = saRelicAsset(state);
    if (relic && relic.controller) {
      const p = state.players.find((x) => x.id === relic.controller);
      if (p) return p;
    }
    return (state.players || []).find((p) => SA_RELIC_CODES.some((c) => (p.hand || []).indexOf(c) >= 0
      || (p.deck || []).indexOf(c) >= 0 || (p.discard || []).indexOf(c) >= 0
      || (p.assets || []).indexOf(c) >= 0));
  }
  function saAttached(state) {
    const relic = saRelicAsset(state);
    return relic && relic.attached ? relic.attached : [];
  }
  function saAttachedVictory(state) {
    return saAttached(state).reduce((n, a) => n + (Number(a.victory) || 0), 0);
  }
  /* 04315/04316/04317 强制：带遗物的调查员被击败 → 立即推进到议程 3b（即翻面 → R4）。 */
  function saSnapToR4(state, why) {
    if (state.pendingResolution) return;
    state.pendingResolution = {
      id: 'oa_04314-agenda3b', title: '断裂之线',
      text: (why || '带年代遗物的调查员被击败') + '，议程立即推进到 3b，时间之线崩断。',
      choices: ['R4']
    };
  }
  function saSpawnFormless(state) {
    const e = E.helpers.spawnEnemy(state, 'saFormless', '04324');
    E.helpers.log(state, '无形孽生在纳克特枢纽成形。');
    return e;
  }
  function saResolveAct4(state) {
    let res = 'R1';
    if (state.flags.saActParadise || state.flags.saAltAct === 'Paradise') res = 'R2';
    else if (state.flags.saActTimelock || state.flags.saAltAct === 'Timelock') res = 'R3';
    else {
      const holder = saRelicHolder(state);
      const controlledCard = holder ? saRelicCardOf(state) : null;
      if (controlledCard === '04303') res = 'R5';
    }
    state.pendingResolution = {
      id: 'oa_04314-act4', title: '破碎的时序', text: '年代遗物吞下了最后一个破碎地点。', choices: [res]
    };
  }
  function saCheckActObjectives(state) {
    if (state.pendingResolution) return;
    if (state.act.stage === 2) {
      if (state.players.some((p) => p.location === '04330')) {
        E.helpers.advanceAct(state);
      }
    } else if (state.act.stage === 3) {
      if (state.flags.saRelicControlled || saRelicAsset(state) && saRelicAsset(state).controller) {
        E.helpers.advanceAct(state);
      }
    } else if (state.act.stage === 4) {
      const n = saAttached(state).length;
      const attached = saAttached(state);
      const paradise = state.flags.saActParadise || state.flags.saAltAct === 'Paradise';
      const timelock = state.flags.saActTimelock || state.flags.saAltAct === 'Timelock';
      if (paradise) {
        if (attached.some((a) => a.cardId === '04335')) E.helpers.advanceAct(state);
        return;
      }
      if (timelock) {
        if (attached.some((a) => a.cardId === '04334')) E.helpers.advanceAct(state);
        return;
      }
      const goal = 1 + (Number(state.flags.saStartCount) || state.players.length);
      if (n >= goal) E.helpers.advanceAct(state);
    }
  }
  function saAttachLocation(state, inv, loc) {
    let relic = saRelicAsset(state);
    if (!relic) return { ok: false, msg: '年代遗物不在场上' };
    relic.attached = relic.attached || [];
    if (relic.attached.some((a) => a.cardId === loc.cardId)) {
      E.helpers.log(state, loc.name + ' 已经附在年代遗物上。');
      return { ok: false, msg: loc.name + ' 已附在遗物上' };
    }
    relic.attached.push({ cardId: loc.cardId, name: loc.name, victory: Number(loc.victory) || 0 });
    loc.inPlay = false;
    loc.revealed = false;
    loc.links = [];
    const pocket = state.locations['04330'];
    state.players.filter((p) => p.location === loc.id).forEach((p) => { p.location = '04330'; });
    (state.enemies || []).filter((e) => e.location === loc.id).forEach((e) => { e.location = '04330'; });
    if (pocket) {
      pocket.inPlay = true;
      pocket.revealed = true;
      pocket.links = ['04324'].concat(SA_SHATTERED.filter((id) => id !== loc.cardId
        && state.locations[id] && state.locations[id].inPlay !== false));
      if (state.locations['04324'].links.indexOf('04330') < 0) state.locations['04324'].links.push('04330');
    }
    E.helpers.log(state, loc.name + ' 被附到年代遗物，所有人移入时间中的口袋。');
  }
  function saFinish(state, res) {
    const attachedVictory = saAttachedVictory(state);
    state.xpAwardOverride = (Number(state.xpAwardOverride) || 0) + attachedVictory;
    E.helpers.log(state, '附在遗物上的地点胜利分：' + attachedVictory + '。');
    if (res === 'R1') {
      state.flags.tfaSealedRelic = true;
      E.helpers.log(state, '你们把年代遗物永远封存。');
    } else if (res === 'R2') {
      state.flags.tfaSavedSerpents = true;
      state.flags.tfaCannotTransfer = true;
      E.helpers.log(state, '你们保住了蛇族文明，但永远留在了另一个时代。');
    } else if (res === 'R3') {
      state.flags.tfaSavedYithians = true;
      state.flags.tfaCannotTransfer = true;
      E.helpers.log(state, '你们保住了伊萨文明，但永远留在了另一个时代。');
    } else if (res === 'R4') {
      state.flags.tfaTimeUnwoven = true;
      state.players.forEach((p) => { p.defeated = true; });
      E.helpers.log(state, '时间之布被拆散，所有调查员陷入疯狂。');
    } else if (res === 'R5') {
      state.flags.tfaTurnedBackTime = true;
      E.helpers.log(state, '你们逆转了时间，准备回到过去封存遗物。');
    }
  }

  const sa = E.defineScenario({
    key: 'oa_04314', scenarioId: '04314',
    chapter: 'The Forgotten Age · 第八章 · 破碎永世',
    name: '破碎永世', englishName: 'Shattered Aeons', subtitle: 'Shattered Aeons',
    campaign: 'The Forgotten Age', fidelity: 'manual', order: 9, xp: 0, next: '',
    start: '04324', startLabel: '纳克特枢纽',
    chaosBag: ['+1', '0', '0', '0', '-1', '-2', '-2', '-3', '-4', '-5', 'skull', 'skull', 'cultist', 'tablet', 'auto', 'elder'],
    locations: SA_LOCATION_DEFS,
    enemies: Object.assign({
      saFormless: { card: '04337', cardId: '04337', name: '无形孽生', fight: 2, evade: 2, health: 10, damage: 3, horror: 3, victory: 2, massive: true, cannotMove: true, traits: '怪物. 畸变. 精英', text: '不能移动；枢纽上每张卡的每点毁灭 +1 战力/闪避。', spawnAt: '04324' },
      saDevourer: { card: '04338', cardId: '04338', name: '时间吞噬者', fight: 4, evade: 4, health: 5, damage: 1, horror: 1, hunter: true, spawn: 'farthestShatteredOrExtradimensional', surge: true, traits: '怪物. 超维度', text: '生成最远的破碎/超维度地点；没有则涌动。进入后在该地点放 1 线索。' },
      saIchtaca: { card: '04325', cardId: '04325', name: '伊克塔卡', fight: 4, evade: 4, health: 6, healthPerInvestigator: true, damage: 2, horror: 1, victory: 2, hunter: true, retaliate: true, parley: { custom: 'saIchtaca' }, traits: '人形. 怪物. 蛇族. 精英', text: '猎手。反击。谈判智力 5；信徒自动成功。' },
      saAlejandro: { card: '04326', cardId: '04326', name: '亚历杭德罗·维拉', fight: 6, evade: 3, health: 4, healthPerInvestigator: true, damage: 1, horror: 2, victory: 2, hunter: true, alert: true, parley: { custom: 'saAlejandro' }, traits: '人形. 邪教徒. 精英', text: '警戒。猎手。谈判智力 5；石碑自动成功。' },
      saPolyp: { card: 'saPolyp', cardId: 'saPolyp', name: '飞天水螅', fight: 2, evade: 2, health: 2, damage: 1, horror: 0, traits: '怪物', text: '由纽约废墟生成的牌。' }
    }, TFA_COMMON_ENEMIES),
    act: [
      { id: '04318', cardId: '04318', clues: 2, cluesPerInvestigator: true, groupClues: true, label: '场景 1 · 彼界' },
      { id: '04319', cardId: '04319', clues: 0, label: '场景 2 · 寻找兄弟会', enter: '04330' },
      {
        id: '04320', cardId: '04320', clues: 0, label: '场景 3 · 伊萨遗物',
        action: {
          label: '行动：从牌库/弃牌堆找年代遗物', cost: 1,
          can: (state, inv) => {
            if (saRelicAsset(state) && saRelicAsset(state).controller) return '年代遗物已在你手中';
            const hit = SA_RELIC_CODES.some((c) => (inv.deck || []).indexOf(c) >= 0 || (inv.discard || []).indexOf(c) >= 0);
            return hit ? null : '你的牌库和弃牌堆里没有年代遗物';
          },
          use: (state, inv) => {
            const code = SA_RELIC_CODES.find((c) => (inv.deck || []).indexOf(c) >= 0 || (inv.discard || []).indexOf(c) >= 0);
            if (!code) return { ok: false, msg: '你的牌库和弃牌堆里没有年代遗物' };
            const di = inv.deck.indexOf(code);
            if (di >= 0) inv.deck.splice(di, 1);
            else inv.discard.splice(inv.discard.indexOf(code), 1);
            inv.hand.push(code);
            inv.deck = shuffle(inv.deck, state.rng || Math.random);
            E.helpers.log(state, inv.name + ' 从牌库/弃牌堆找回了年代遗物（' + ((E.CARDS[code] || {}).name || code) + '）并洗牌。');
            return { text: '你找回了年代遗物' };
          }
        }
      },
      {
        id: '04321', cardId: '04321', clues: 0, label: '场景 4 · 修补破碎',
        cardIdsByFlag: { saActParadise: '04322', saActTimelock: '04323' },
        labelsByFlag: { saActParadise: '场景 4a · 失乐园', saActTimelock: '场景 4a · 时间锁' },
        action: {
          label: '行动：把无线索的破碎地点附到遗物（意志/智力 3）', cost: 1,
          can: (state, inv) => {
            const here = state.locations[inv.location];
            if (!here) return '你不在任何地点';
            if (!/破碎/.test(String(here.traits || ''))) return '这里不是破碎地点';
            if ((Number(here.clues) || 0) > 0) return here.name + ' 还有线索';
            const holder = saRelicHolder(state);
            if (!holder || holder.id !== inv.id) return '你必须控制年代遗物';
            return null;
          },
          use: (state, inv) => {
            const here = state.locations[inv.location];
            const stat = (Number(inv.stats.will) || 0) >= (Number(inv.stats.int) || 0) ? 'will' : 'int';
            return E.helpers.runTestThen(state, stat, 3, state.rng || Math.random, { inv }, (ok) => {
              if (!ok) {
                E.helpers.log(state, here.name + ' 抗拒被附到遗物。');
                return { text: '附地失败' };
              }
              saAttachLocation(state, inv, here);
              saCheckActObjectives(state);
              return { text: '你把 ' + here.name + ' 附到了年代遗物' };
            });
          }
        }
      }
    ],
    _actSpec: [
      { id: '04322', cardId: '04322', label: '场景 4a · 失乐园', branchOf: '04321', flag: 'saActParadise', clues: 0 },
      { id: '04323', cardId: '04323', label: '场景 4a · 时间锁', branchOf: '04321', flag: 'saActTimelock', clues: 0 }
    ],
    agenda: [
      { id: '04315', cardId: '04315', doom: 6, label: '议程 1 · 时间之线' },
      { id: '04316', cardId: '04316', doom: 7, label: '议程 2 · 摇摆之线' },
      { id: '04317', cardId: '04317', doom: 12, label: '议程 3 · 断裂之线', resolution: 'R4' }
    ],
    encounters: saCast(),
    setup: [
      { op: 'log', text: '官方设置：纳克特枢纽入场；三处异界地点与 3 张妖术洗成探索牌库；6 张破碎地点与「时间中的口袋」放在一边；遭遇牌库按 14 种 29 张重建；遗物按战役版本交给调查员或附在「时间中的口袋」。' }
    ],
    /* 官方地图连通：枢纽 ↔ 三处异界地点与口袋；口袋 ↔ 6 张破碎地点；异界之间、破碎之间互不相连。 */
    tokenRules: {
      skull: (state) => {
        const holder = saRelicHolder(state);
        const at = holder && holder.location === state.inv.location;
        return at ? -4 : -2;
      },
      cultist: -2,
      tablet: -2,
      elder: -2
    },
    resolutions: {
      R1: { label: 'R1 · 永远封存遗物', result: 'win', text: '遗物被永远封存在过去。世界得救了。', apply: (st) => saFinish(st, 'R1') },
      R2: { label: 'R2 · 蛇族天堂', result: 'win', text: '瓦卢西亚在伊格的影像中重生。', apply: (st) => saFinish(st, 'R2') },
      R3: { label: 'R3 · 纳克特永存', result: 'win', text: '纳克特城跨越时间继续存在。', apply: (st) => saFinish(st, 'R3') },
      R4: { label: 'R4 · 时间解体', result: 'lose', text: '时间之布被拆散，现实分裂成无数平面。', apply: (st) => saFinish(st, 'R4') },
      R5: { label: 'R5 · 逆转时间', result: 'resign', text: '你带着遗物回到过去，准备让它从未被发现。', apply: (st) => saFinish(st, 'R5') }
    },
    winText: '你们修补了破碎的永世。',
    loseText: '时间在你手中碎裂。',
    how: '从纳克特枢纽进入异界与破碎地点；第三幕取得年代遗物，第四幕把无线索的破碎地点附到遗物；最终按遗物版本与阵营选择走向五个结局。'
  });

  sa.hooks.exploreConnects = (state, from, to) => {
    /* 53061 等重返变体复用本 hooks 对象，连通表只对基础 04314 生效。 */
    if (!state || (state.scenario && state.scenario !== 'oa_04314')) return null;
    if (!from || !to) return null;
    const fid = from.cardId || from.id;
    const tid = to.cardId || to.id;
    if (fid === tid) return false;
    if (fid === '04324') return SA_OTHERWORLD.indexOf(tid) >= 0 || tid === '04330';
    if (SA_OTHERWORLD.indexOf(fid) >= 0) return tid === '04324';
    if (fid === '04330') return SA_SHATTERED.indexOf(tid) >= 0;
    if (SA_SHATTERED.indexOf(fid) >= 0) return tid === '04330';
    return null;
  };
  sa.hooks.setup = (state, payload) => {
    const rng = (payload && payload.rng) || state.rng || Math.random;
    const fury = Math.max(0, Number(state.flags.tfaYigFury) || 0);
    state.flags.saStartCount = state.players.length;
    /* 遗物版本：unleash（失踪）/ repossess（找到且自行其道，R5 分支）/ forestall（找到但未自行其道）。 */
    let relicVersion = state.flags.tfaRelicVersion;
    if (!relicVersion) {
      if (state.flags.tfaRelicFound !== true) relicVersion = 'unleash';
      else relicVersion = state.flags.tfaForgedOwnPath ? 'repossess' : 'forestall';
    }
    if (relicVersion === 'repossess' && state.flags.tfaForgedOwnPath !== true) relicVersion = 'forestall';
    state.flags.saRelicVersion = relicVersion;
    state.flags.saRelicMissing = relicVersion === 'unleash';
    state.flags.saRelicRepossess = relicVersion === 'repossess';
    state.flags.saRelicControlled = relicVersion !== 'unleash';
    state.flags.saRelicCard = relicVersion === 'repossess' ? '04303' : (relicVersion === 'forestall' ? '04191' : '04343');
    state.flags.saBraziersLit = state.flags.tfaBraziersLit !== false;
    state.flags.saAltAct = null;
    Object.keys(state.locations).forEach((id) => {
      const l = state.locations[id];
      const shattered = SA_SHATTERED.indexOf(id) >= 0;
      const otherworld = SA_OTHERWORLD.indexOf(id) >= 0;
      l.inPlay = id === '04324';
      l.revealed = id === '04324';
      l.doom = 0;
      if (id === '04324') l.links = ['04327', '04328', '04329', '04330'];
      else if (otherworld) l.links = ['04324'];
      else if (id === '04330') l.links = ['04324'].concat(SA_SHATTERED);
      else if (shattered) l.links = ['04330'];
      else l.links = [];
    });
    SA_SHATTERED.forEach((id) => { state.locations[id].inPlay = false; });
    state.locations['04330'].inPlay = false;
    state.players.forEach((p) => { p.location = '04324'; });
    if (!state.flags.saBraziersLit) {
      state.players.forEach((p) => {
        p.hand = (p.hand || []).slice(0, Math.max(0, p.hand.length - 2));
      });
      E.helpers.log(state, '火盆未点燃：每人起始手牌少 2 张。');
    }
    state.storyAssets = state.storyAssets || [];
    if (state.flags.saRelicMissing) {
      state.storyAssets.push({ key: 'saRelic', cardId: '04343', name: SA_RELIC_NAMES['04343'], location: '04330', controller: null, attached: [], traits: '道具. 遗物' });
      state.flags.saRelicControlled = false;
    } else {
      state.inv.hand.push(state.flags.saRelicCard);
      E.helpers.log(state, '你们带着' + SA_RELIC_NAMES[state.flags.saRelicCard] + '进入枢纽。');
    }
    state.encounter = { deck: [], discard: [] };
    const made = [];
    saCast().forEach((item) => {
      for (let i = 0; i < (Number(item.quantity) || 1); i++) made.push(Object.assign({}, item, { quantity: 1 }));
    });
    state.encounter.deck = shuffle(made, rng);
    state.explorationDeck = [
      { kind: 'location', id: '04327' },
      { kind: 'location', id: '04328' },
      { kind: 'location', id: '04329' },
      { kind: 'treachery', id: '04341' },
      { kind: 'treachery', id: '04340' },
      { kind: 'treachery', id: '01166' }
    ];
    state.explorationDeck = shuffle(state.explorationDeck, rng);
    state.explorationSetAside = [];
    state.flags.saSetAsideEnemies = [];
    if (state.flags.tfaIchtacaAgainst) {
      const e = E.helpers.spawnEnemy(state, 'saIchtaca', '04324');
      state.enemies = state.enemies.filter((x) => x !== e);
      state.doyIchtaca = e;
      E.helpers.log(state, '伊克塔卡被放在一边，准备敌视你们。');
    }
    if (state.flags.tfaAlejandroAgainst) {
      const e = E.helpers.spawnEnemy(state, 'saAlejandro', '04324');
      state.enemies = state.enemies.filter((x) => x !== e);
      state.doyAlejandro = e;
      E.helpers.log(state, '亚历杭德罗·维拉被放在一边，准备敌视你们。');
    }
    const furyCards = Math.floor(fury / 10);
    if (furyCards > 0) {
      for (let i = 0; i < furyCards && state.inv.deck.length; i++) {
        const c = state.inv.deck.shift();
        state.victoryDisplay = state.victoryDisplay || [];
        state.victoryDisplay.push({ cardId: c, name: (E.CARDS[c] && E.CARDS[c].name) || c, victory: 0, vengeance: 1 });
      }
      E.helpers.log(state, '伊格之怒 ' + fury + '：主调查员牌库顶 ' + furyCards + ' 张牌进入胜利区（复仇 1）。');
    }
    state.act.stage = 1;
    state.act.cardId = '04318';
    state.act.clues = 2 * state.players.length;
    state.act.label = '场景 1 · 彼界';
    state.act.group = true;
    state.act.groupAt = null;
    E.helpers.log(state, '破碎永世开始：枢纽中 ' + state.players.length + ' 名调查员；遗物' + (state.flags.saRelicMissing ? '失踪（在时间中的口袋）' : '在你们手中') + '。');
  };
  sa.hooks.agendaAdvanced = (state, p) => {
    const from = p && p.from;
    const rng = state.rng || Math.random;
    const shuffleDiscardBack = () => {
      const back = (state.encounter.discard || []).slice();
      state.encounter.discard = [];
      state.encounter.deck = shuffle((state.encounter.deck || []).concat(back), rng);
    };
    const agendaToVictory = (cardId, name) => {
      state.victoryDisplay = state.victoryDisplay || [];
      state.vengeance = (Number(state.vengeance) || 0) + 1;
      state.victoryDisplay.push({ id: cardId, name: name, vengeance: 1, victory: 0, source: 'agenda' });
      if (typeof E.helpers.refreshVengeanceEnemies === 'function') E.helpers.refreshVengeanceEnemies(state);
      E.helpers.log(state, name + ' 进入胜利区（复仇 1）。');
    };
    if (from === 1) {
      shuffleDiscardBack();
      saSpawnFormless(state);
      agendaToVictory('04315', '时间之线');
    }
    if (from === 2) {
      shuffleDiscardBack();
      const f = (state.enemies || []).find((e) => e.cardId === '04337' && e.health > 0);
      if (f) {
        state.locations['04324'].doom = (Number(state.locations['04324'].doom) || 0) + 2;
        E.helpers.log(state, '无形孽生在枢纽：放置 2 毁灭。');
      } else {
        const inVictory = (state.victoryDisplay || []).findIndex((v) => v.id === '04337' || v.cardId === '04337');
        if (inVictory >= 0) state.victoryDisplay.splice(inVictory, 1);
        state.encounter.deck = shuffle((state.encounter.deck || []).concat([{ id: '04337', key: 'saFormless', quantity: 1 }]), rng);
        E.helpers.log(state, '无形孽生不在场上：洗回遭遇牌库。');
      }
      state.agenda.victoryVengeance = 1;
      agendaToVictory('04316', '摇摆之线');
    }
  };
  sa.hooks.actAdvanced = (state, p) => {
    if (p.from === 1) {
      state.explorationDeck.push({ kind: 'location', id: '04330' });
      state.explorationDeck = shuffle(state.explorationDeck, state.rng || Math.random);
      E.helpers.log(state, '「时间中的口袋」被洗入探索牌库。');
    } else if (p.from === 2) {
      const attachedIds = saAttached(state).map((a) => a.cardId);
      SA_SHATTERED.forEach((id) => {
        if (state.locations[id].inPlay === false && attachedIds.indexOf(id) < 0
          && !(state.explorationDeck || []).some((e) => e.kind === 'location' && e.id === id)) {
          state.explorationDeck.push({ kind: 'location', id: id });
        }
      });
      /* 每名调查员依次把遭遇弃牌堆最上方的妖术洗入探索牌库（取走后从弃牌堆移除）。 */
      state.players.forEach(() => {
        const ix = (state.encounter.discard || []).findIndex((c) => /妖术/.test(String(saCardFacts(c.id).traits || c.traits || '')));
        if (ix >= 0) {
          const hex = state.encounter.discard.splice(ix, 1)[0];
          state.explorationDeck.push({ kind: 'treachery', id: hex.id });
          E.helpers.log(state, '妖术 ' + ((E.CARDS[hex.id] && E.CARDS[hex.id].name) || hex.id) + ' 被洗入探索牌库。');
        }
      });
      state.explorationDeck = shuffle(state.explorationDeck, state.rng || Math.random);
      const relic = saRelicAsset(state);
      if (relic && !relic.controller) {
        relic.location = '04330';
        E.helpers.log(state, '年代遗物附着在时间中的口袋上。');
      }
      E.helpers.log(state, '6 张破碎地点进入探索牌库；推进到第三幕。');
    } else if (p.from === 3) {
      if (state.flags.tfaIchtacaAgainst && state.doyIchtaca && (!state.enemies.includes(state.doyIchtaca))) {
        E.helpers.spawnEnemy(state, 'saIchtaca', '04324');
      }
      if (state.flags.tfaAlejandroAgainst && state.doyAlejandro && (!state.enemies.includes(state.doyAlejandro))) {
        state.locations['04330'].inPlay = true;
        state.locations['04330'].revealed = true;
        E.helpers.spawnEnemy(state, 'saAlejandro', '04330');
      }
    } else if (p.from === 4) {
      state.actAdvanceOverride = { ok: true, state };
      saResolveAct4(state);
    }
  };
  /* 地点“进入游戏”后的强制（04328 放毁灭、04331 生成飞天水螅）：按卡面是 enters play，不是调查员进入。 */
  function saLocationEntersPlay(state, loc, inv) {
    if (!loc) return;
    if (loc.cardId === '04328') {
      loc.doom = (Number(loc.doom) || 0) + 1;
      E.helpers.log(state, '拉莱耶海岸：进入游戏，放置 1 毁灭。');
    }
    if (loc.cardId === '04331') {
      const lead = (state.players || []).find((p) => String(p.id) === String(state.hostId)) || state.players[0];
      const n = state.players.length >= 3 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const c = lead && lead.deck.shift();
        if (!c) break;
        const e = E.helpers.spawnEnemy(state, 'saPolyp', '04331');
        if (e) e.faceDown = true;
        E.helpers.log(state, '纽约废墟：主调查员牌库顶 ' + ((E.CARDS[c] && E.CARDS[c].name) || c) + ' 面朝下成为飞天水螅。');
      }
    }
  }
  sa.hooks.enterLocation = (state, p) => {
    const loc = p.location || p.to;
    if (!loc) return;
    saRefresh(state);
    saCheckActObjectives(state);
  };
  sa.hooks.leaveLocation = (state, p) => {
    const from = p.from;
    const to = p.to;
    const inv = p.inv;
    if (!from || !to || !inv) return;
    const isOtherWorld = (l) => /异界/.test(String(l.traits || ''));
    if ((from.cardId === '04324' && isOtherWorld(to)) || (to.cardId === '04324' && isOtherWorld(from))) {
      const other = from.cardId === '04324' ? to : from;
      const clues = Number(other.clues) || 0;
      if (clues > 0) {
        E.helpers.takeHorror(state, inv, clues);
        E.helpers.log(state, '穿越枢纽：受到 ' + clues + ' 点恐惧。');
      }
    }
    const isShattered = (l) => /破碎/.test(String(l.traits || ''));
    const isPocket = (l) => l.cardId === '04330';
    if ((isPocket(from) && isShattered(to)) || (isShattered(from) && isPocket(to))) {
      const shattered = isShattered(from) ? from : to;
      const clues = Number(shattered.clues) || 0;
      if (clues > 0) {
        E.helpers.takeDamage(state, inv, clues);
        E.helpers.log(state, '穿越时间中的口袋：受到 ' + clues + ' 点伤害。');
      }
    }
  };
  sa.hooks.testResolved = (state, p) => {
    const inv = p.inv;
    if (!inv) return;
    if (p.token === 'cultist' && !p.success) {
      const cult = (state.enemies || []).filter((e) => e.cultist && e.health > 0)
        .sort((a, b) => (Number(a.location === inv.location) ? 0 : 1) - (Number(b.location === inv.location) ? 0 : 1))[0];
      if (cult) {
        E.helpers.placeEnemyDoom(state, cult, 1);
        E.helpers.log(state, '信徒标记：在 ' + cult.name + ' 上放 1 毁灭。');
      }
    }
    if (p.token === 'auto' && state.locations['04333'].inPlay !== false) {
      state.locations['04333'].doom = (Number(state.locations['04333'].doom) || 0) + 1;
      E.helpers.log(state, '亚特兰蒂斯：自动失败，放置 1 毁灭。');
      if (Number(state.locations['04333'].doom) >= 3) {
        E.helpers.log(state, '亚特兰蒂斯毁灭达到 3，移出游戏；其上所有人被击败。');
        state.players.filter((x) => x.location === '04333').forEach((x) => { x.defeated = true; });
        (state.enemies || []).filter((e) => e.location === '04333').slice().forEach((e) => {
          e.health = 0;
          E.helpers.defeatEnemy(state, e);
        });
        state.locations['04333'].inPlay = false;
      }
    }
    if (p.token === 'elder_thing' && inv.location === '04336') {
      E.helpers.takeHorror(state, inv, 1);
      E.helpers.log(state, '冷原高原：旧日标记，受到 1 点恐惧。');
    }
    if (p.token === 'elder_thing' && !p.success) {
      const hex = state.encounter.discard.find((c) => /妖术/.test(String(saCardFacts(c.id).traits || c.traits || '')));
      if (hex) {
        state.explorationDeck.push({ kind: 'treachery', id: hex.id });
        state.explorationDeck = shuffle(state.explorationDeck, state.rng || Math.random);
        E.helpers.log(state, '旧日标记：妖术 ' + ((E.CARDS[hex.id] && E.CARDS[hex.id].name) || hex.id) + ' 被洗回探索牌库。');
      }
    }
  };
  sa.hooks.investigatorDefeated = (state, p) => {
    const inv = p.inv;
    if (!inv) return;
    const holder = saRelicHolder(state);
    /* 04315/04316/04317 强制：带年代遗物的调查员被击败 → 立即推进到议程 3b（→ R4）。 */
    if (holder && holder.id === inv.id) saSnapToR4(state, inv.name + ' 带着年代遗物倒下');
  };
  /* 04329 不可见之城：邪教徒敌人被放置 ≥1 毁灭后，再放 1 毁灭（每次触发只再放 1）。 */
  sa.hooks.enemyDoomPlaced = (state, p) => {
    const e = p && p.enemy;
    if (!e || e.health <= 0 || e.location !== '04329') return;
    if (!e.cultist && !/邪教徒/.test(String(e.traits || ''))) return;
    if (e._saCityExtra) return;
    e._saCityExtra = true;
    e.doom = (Number(e.doom) || 0) + 1;
    e._saCityExtra = false;
    E.helpers.log(state, '不可见之城：' + e.name + ' 再放 1 毁灭。');
    saRefresh(state);
  };
  sa.hooks.doomPlaced = (state) => {
    saRefresh(state);
    if (state.act.stage === 3 && saRelicAsset(state) && saRelicAsset(state).controller) saCheckActObjectives(state);
  };
  sa.hooks.turnStart = (state) => {
    saRefresh(state);
    saCheckActObjectives(state);
  };
  sa.hooks.roundEnd = (state) => {
    saRefresh(state);
    const between = state.locations['saBetween'];
    if (between && between.inPlay !== false) {
      (state.players || []).filter((p) => p.location === 'saBetween').forEach((p) => {
        E.helpers.takeDamage(state, p, 1);
        E.helpers.takeHorror(state, p, 1);
      });
      if (!state.players.some((p) => p.location === 'saBetween')) {
        between.inPlay = false;
        (state.enemies || []).filter((e) => e.location === 'saBetween').forEach((e) => { e.location = '04324'; });
      }
    }
    if (!state.players.some((p) => !p.defeated) && !state.pendingResolution) {
      state.pendingResolution = { id: 'oa_04314-r4', title: '无人归来', text: '所有调查员都被时间吞没。', choices: ['R4'] };
    }
  };
  sa.hooks.explore = (state, event) => {
    if (event.success && event.location) saLocationEntersPlay(state, event.location, event.inv);
    if (event.success || !event.treachery) return;
    const relic = saRelicAsset(state);
    if (!relic || !relic.controller) return;
    const card = E.CARDS[event.treachery] || (state.encounterCurrent && state.encounterCurrent.key === event.treachery ? state.encounterCurrent : null);
    if (!card || !/妖术/.test(String(card.traits || ''))) return;
    const discard = state.encounter.discard || [];
    for (let i = discard.length - 1; i >= 0; i--) {
      if (discard[i].key === event.treachery || discard[i].id === event.treachery) discard.splice(i, 1);
    }
    state.explorationDeck.push({ kind: 'treachery', id: event.treachery });
    state.explorationDeck = shuffle(state.explorationDeck, state.rng || Math.random);
    E.helpers.log(state, '年代遗物：妖术 ' + (card.name || event.treachery) + ' 洗回探索牌库。');
  };
  sa.revealAnotherToken = (state, token, inv) => {
    if (!inv || inv.location !== '04332') return false;
    return ['skull', 'cultist', 'tablet', 'elder'].indexOf(token) >= 0;
  };
  sa.locationAbilityFor = (state, loc, inv) => {
    if (!loc) return null;
    const relic = saRelicAsset(state);
    if (relic && !relic.controller && relic.location === loc.id && (Number(loc.clues) || 0) === 0) {
      return {
        label: '行动：取得年代遗物', cost: 1,
        use: () => {
          relic.controller = inv.id;
          relic.location = null;
          state.flags.saRelicControlled = true;
          E.helpers.log(state, inv.name + ' 取得了年代遗物。');
          saCheckActObjectives(state);
          return { text: '你握住了年代遗物' };
        }
      };
    }
    /* 04320 第一行动已上移到幕卡（act.action）；卡面第二行动由上方「取得年代遗物」承接。 */
    /* 04342 蔓延黑暗：[action][action] 意志(3)，或有火把则直接弃掉。 */
    if (loc.cardId === '04324' && (Number(state.flags.saCreepingDarkness) || 0) > 0) {
      return {
        label: '行动行动：弃掉蔓延黑暗（意志 3，或有火把）', cost: 2,
        use: (st, who) => {
          const actor = who || inv;
          const hasTorch = (actor.assets || []).concat(actor.hand || []).some((id) => /火把/.test(String((E.CARDS[id] || {}).name || '')));
          if (hasTorch) {
            saDiscardCreeping(st, actor);
            return { text: '火把驱散了蔓延黑暗' };
          }
          return E.helpers.runTestThen(st, 'will', 3, st.rng || Math.random, { inv: actor }, (ok) => {
            if (ok) {
              saDiscardCreeping(st, actor);
              return { text: '你驱散了蔓延黑暗' };
            }
            E.helpers.log(st, '蔓延黑暗没有被驱散。');
            return { text: '检定失败，蔓延黑暗仍在' };
          });
        }
      };
    }
    /* 04321/04322/04323 的附地行动已上移到幕卡（act.action），此处不再重复提供。 */
    if (loc.cardId === '04327') {
      return {
        label: '行动：翻线索为毁灭并抽 1 张牌', cost: 1,
        can: () => ((Number(loc.clues) || 0) > 0 ? null : '这里没有线索'),
        use: () => {
          loc.clues = Math.max(0, (Number(loc.clues) || 0) - 1);
          loc.doom = (Number(loc.doom) || 0) + 1;
          E.helpers.drawCards(state, inv, 1);
          return { text: '你把犹格斯的一个线索翻成了毁灭' };
        }
      };
    }
    if (loc.cardId === '04334') {
      return {
        label: '行动：纳克特城全线索（团队每局一次）', cost: 1,
        can: () => {
          if (state.flags.saPnakotusUsed) return '已经用过';
          const n = (state.chaos || []).filter((t) => t === 'tablet').length
            + (state.sealedTokens || []).filter((s) => s.token === 'tablet').length;
          return n >= 3 ? null : '石碑标记不足 3';
        },
        use: () => {
          state.flags.saPnakotusUsed = true;
          const n = Math.max(0, Number(loc.clues) || 0);
          loc.clues = 0;
          inv.clues = (Number(inv.clues) || 0) + n;
          E.helpers.drawCards(state, inv, n);
          return { text: '你从纳克特城的档案中发现了 ' + n + ' 个线索' };
        }
      };
    }
    if (loc.cardId === '04335') {
      return {
        label: '行动：瓦卢西亚治疗（团队每局一次）', cost: 1,
        can: () => {
          if (state.flags.saValusiaUsed) return '已经用过';
          const n = (state.chaos || []).filter((t) => t === 'cultist').length
            + (state.sealedTokens || []).filter((s) => s.token === 'cultist').length;
          return n >= 3 ? null : '信徒标记不足 3';
        },
        use: () => {
          state.flags.saValusiaUsed = true;
          E.healInvestigator(state, inv, 'damage', 2);
          E.healInvestigator(state, inv, 'horror', 2);
          loc.baseShroud = loc.shroud;
          loc.shroud = 0;
          return { text: '瓦卢西亚的蛇族治愈了你' };
        }
      };
    }
    return null;
  };
  sa.parleyFor = (state, inv, e, rng) => {
    if (e.cardId === '04325') {
      if ((Number(state.flags.tfaYigFury) || 0) >= 16) {
        E.helpers.log(state, '伊克塔卡拒绝你的请求。');
        return { ok: true, state: state };
      }
      return E.helpers.runTestThen(state, 'int', 5, rng, { inv }, (ok) => {
      if (!ok) {
        E.helpers.takeDamage(state, inv, e.damage);
        E.helpers.takeHorror(state, inv, e.horror);
        return { ok: true, state: state };
      }
      state.flags.saIchtacaParley = true;
      state.pendingChoice = {
        id: 'sa_ichtaca_choice', inv: inv.id, title: '伊克塔卡向你提出交易', text: '放弃人类，加入蛇族的永恒瓦卢西亚？',
        options: [
          { key: 'sa_refuse_ichtaca', label: '我绝不背弃人类', desc: '翻回原面，横置且不交战；本场景不能再与她谈判。' },
          { key: 'sa_accept_ichtaca', label: '我接受', desc: '换成「失乐园」第四幕；本场景蛇族不与你交战，不能再与亚历杭德罗谈判。' }
        ]
      };
      return { ok: true, state: state };
      });
    }
    if (e.cardId === '04326') {
      return E.helpers.runTestThen(state, 'int', 5, rng, { inv }, (ok) => {
      if (!ok) {
        E.helpers.takeDamage(state, inv, e.damage);
        E.helpers.takeHorror(state, inv, e.horror);
        return { ok: true, state: state };
      }
      state.flags.saAlejandroParley = true;
      state.pendingChoice = {
        id: 'sa_alejandro_choice', inv: inv.id, title: '亚历杭德罗向你摊牌', text: '人类没有机会对抗时间。你要站哪一边？',
        options: [
          { key: 'sa_refuse_alejandro', label: '我绝不背弃人类', desc: '翻回原面，横置且不交战；本场景不能再与他谈判。' },
          { key: 'sa_accept_alejandro', label: '我接受', desc: '换成「时间锁」第四幕；本场景邪教徒不与你交战，不能再与伊克塔卡谈判。' }
        ]
      };
      return { ok: true, state: state };
      });
    }
    return null;
  };
  sa.hooks.choiceResolved = (state, p) => {
    if (p.id === 'sa_ichtaca_choice') {
      if (p.choice === 'sa_accept_ichtaca') {
        state.flags.saAltAct = 'Paradise';
        state.flags.saActParadise = true;
        state.act.stage = 4;
        state.act.cardId = '04322';
        state.act.label = '场景 4a · 失乐园';
        state.act.clues = 0;
        E.helpers.log(state, '你接受了伊克塔卡：转入「失乐园」。');
      } else {
        state.flags.saNoIchtacaParley = true;
        if (state.doyIchtaca) state.doyIchtaca.exhausted = true;
      }
    }
    if (p.id === 'sa_alejandro_choice') {
      if (p.choice === 'sa_accept_alejandro') {
        state.flags.saAltAct = 'Timelock';
        state.flags.saActTimelock = true;
        state.act.stage = 4;
        state.act.cardId = '04323';
        state.act.label = '场景 4a · 时间锁';
        state.act.clues = 0;
        E.helpers.log(state, '你接受了亚历杭德罗：转入「时间锁」。');
      } else {
        state.flags.saNoAlejandroParley = true;
        if (state.doyAlejandro) state.doyAlejandro.exhausted = true;
      }
    }
  };
  sa.actProgress = (state) => {
    if (state.act.stage === 1) {
      const n = (state.players || []).reduce((a, p) => a + (Number(p.clues) || 0), 0);
      return { text: '全部线索 ' + n + ' / ' + state.act.clues, value: n, max: state.act.clues };
    }
    if (state.act.stage === 2) return { text: '进入「时间中的口袋」即推进', value: 0, max: 1 };
    if (state.act.stage === 3) return { text: '取得年代遗物即推进', value: state.flags.saRelicControlled ? 1 : 0, max: 1 };
    if (state.act.stage === 4) {
      const n = saAttached(state).length;
      if (state.flags.saAltAct) {
        const target = state.flags.saAltAct === 'Paradise' ? '瓦卢西亚' : '纳克特城';
        const done = saAttached(state).some((a) => a.cardId === (state.flags.saAltAct === 'Paradise' ? '04335' : '04334'));
        return { text: '已附地点 ' + n + ' · 目标 ' + target + (done ? '（已完成）' : ''), value: done ? 1 : 0, max: 1 };
      }
      const goal = 1 + (Number(state.flags.saStartCount) || 2);
      return { text: '已附地点 ' + n + ' / ' + goal, value: n, max: goal };
    }
    return { text: '', value: 0, max: 1 };
  };
  sa.statusFor = (state) => {
    const lines = [];
    const relic = saRelicAsset(state);
    if (relic) lines.push(relic.controller ? '年代遗物：由 ' + (state.players.find((p) => p.id === relic.controller) || {}).name + ' 控制' : '年代遗物：在 ' + ((state.locations[relic.location] || {}).name || '未出现'));
    if (saAttached(state).length) lines.push('已附地点：' + saAttached(state).map((a) => a.name).join('、'));
    return lines;
  };
  sa.damageZeroed = null;
  sa.forceFailToken = (state, token) => token === 'tablet' && !!state.inv.poisoned;
  sa.handLimitFor = () => 8;
  /* 地点 BFS 距离：只穿过已入场地点。 */
  function saDistances(state, fromId) {
    const dist = {};
    if (!fromId) return dist;
    dist[fromId] = 0;
    const queue = [fromId];
    while (queue.length) {
      const cur = queue.shift();
      const loc = state.locations[cur];
      if (!loc) continue;
      (loc.links || []).forEach((nid) => {
        const next = state.locations[nid];
        if (!next || next.inPlay === false || dist[nid] != null) return;
        dist[nid] = dist[cur] + 1;
        queue.push(nid);
      });
    }
    return dist;
  }
  /* 04318 强制：敌人要在没有敌人和调查员的地点生成，而场上没有这样的地点 → 从探索牌库揭示地点后生成。 */
  function saRevealEmptyLocation(state) {
    const deck = state.explorationDeck || [];
    for (let i = 0; i < deck.length; i++) {
      const entry = deck[i];
      if (!entry || entry.kind !== 'location') continue;
      const loc = state.locations[entry.id];
      if (!loc) continue;
      deck.splice(i, 1);
      loc.inPlay = true;
      loc.revealed = true;
      const anchor = SA_SHATTERED.indexOf(loc.id) >= 0 ? '04330' : '04324';
      loc.links = [anchor];
      const anchorLoc = state.locations[anchor];
      if (anchorLoc) {
        anchorLoc.links = anchorLoc.links || [];
        if (anchorLoc.links.indexOf(loc.id) < 0) anchorLoc.links.push(loc.id);
        if (anchor === '04330') anchorLoc.inPlay = true;
      }
      E.helpers.log(state, '场上已无空地点：从探索牌库揭示 ' + loc.name + '。');
      state.explorationDeck = shuffle(deck, state.rng || Math.random);
      return loc;
    }
    return null;
  }
  function saIsEmptyLocation(state, id) {
    const loc = state.locations[id];
    if (!loc || loc.inPlay === false) return false;
    if ((state.enemies || []).some((e) => e.location === id && e.health > 0)) return false;
    if ((state.players || []).some((p) => !p.defeated && p.location === id)) return false;
    return true;
  }
  sa.hooks.enemySpawned = (state, p) => {
    const e = p && p.enemy;
    if (!e) return;
    if (e.cardId === '04338') {
      const targets = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false
        && /破碎|超维度/.test(String(state.locations[id].traits || '')));
      e._saNoShattered = targets.length === 0;
      if (targets.length) {
        const from = (state.inv && state.inv.location) || '04324';
        const dist = saDistances(state, from);
        targets.sort((a, b) => (Number(dist[b]) < 0 ? -1 : (dist[b] == null ? -1 : dist[b]))
          - (Number(dist[a]) < 0 ? -1 : (dist[a] == null ? -1 : dist[a])));
        e.location = targets[0];
        E.helpers.log(state, '时间吞噬者在最远的 ' + state.locations[e.location].name + ' 生成。');
        e._saJustSpawned = true;
      } else {
        E.helpers.log(state, '场上没有破碎或超维度地点：时间吞噬者获得涌动。');
      }
      return;
    }
    /* 04318：敌人要在「空地点」生成（或指定地点尚未入场）而场上没有可用地点时，用探索牌库揭示一个新地点。 */
    const locId = e.location;
    const locValid = !!(locId && state.locations[locId] && state.locations[locId].inPlay !== false);
    if (!locValid || e.spawnEmpty) {
      const anyEmpty = Object.keys(state.locations).some((id) => saIsEmptyLocation(state, id));
      if (!anyEmpty) {
        const revealed = saRevealEmptyLocation(state);
        if (revealed) e.location = revealed.id;
      }
    }
  };
  /* 04338 进入地点后的强制：在破碎或超维度地点放 1 线索（生成不算进入）。 */
  sa.hooks.enemyEnterLocation = (state, p) => {
    const e = p && p.enemy;
    const loc = p && p.location;
    if (!e || !loc) return;
    if (e.cardId === '04338' && /破碎|超维度/.test(String(loc.traits || ''))) {
      loc.clues = (Number(loc.clues) || 0) + 1;
      E.helpers.log(state, '时间吞噬者进入 ' + loc.name + '：在该地点放 1 线索。');
    }
  };
  /* 涌动：由引擎在结算后询问（保证只抽 1 次）。04096 的涌动在其效果内处理。 */
  sa.encounterSurge = (state, inv, card) => {
    if (!card) return false;
    if (card.key === 'saDevourer' || card.id === '04338' || card.cardId === '04338') {
      return !Object.keys(state.locations).some((id) => state.locations[id].inPlay !== false
        && /破碎|超维度/.test(String(state.locations[id].traits || '')));
    }
    return false;
  };

  /* 纳克特枢纽上的毁灭：枢纽自身 + 其上敌人 + 附着的蔓延黑暗。 */
  function saNexusDoom(state) {
    const nexus = state.locations['04324'];
    let doom = Number(nexus && nexus.doom) || 0;
    (state.enemies || []).forEach((e) => { if (e.location === '04324') doom += Number(e.doom) || 0; });
    doom += Number(state.flags.saCreepingDarknessDoom) || 0;
    return doom;
  }
  function saRefresh(state) {
    const shores = state.locations['04328'];
    if (shores) {
      let doom = Number(shores.doom) || 0;
      (state.enemies || []).forEach((e) => { if (e.location === '04328') doom += Number(e.doom) || 0; });
      shores.shroud = 1 + doom;
    }
    const formless = (state.enemies || []).find((e) => e.cardId === '04337');
    if (formless) {
      const doom = saNexusDoom(state);
      formless.fight = 2 + doom;
      formless.evade = 2 + doom;
    }
    /* 04342：无形孽生每名调查员 +1 生命（多张蔓延黑暗叠加）。 */
    const creeping = Number(state.flags.saCreepingDarkness) || 0;
    if (creeping > 0) {
      (state.enemies || []).forEach((e) => {
        if (e.cardId !== '04337') return;
        const target = 10 + creeping * (state.players || []).length;
        const delta = target - (Number(e.maxHealth) || 10);
        if (delta !== 0) {
          e.maxHealth = target;
          e.health = Math.max(1, (Number(e.health) || 0) + Math.max(0, delta));
        }
      });
    }
  }

  /* 破碎永世遭遇：世界之间、破碎纪元、时间侵蚀、蔓延黑暗。 */
  E.registerEncounterEffect('saShatteredAges', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 4, rng, { inv }, (ok) => {
    if (ok) return;
    Object.keys(state.locations).forEach((id) => {
      if (id !== '04324' && state.locations[id].inPlay !== false) state.locations[id].clues = (Number(state.locations[id].clues) || 0) + 1;
    });
    E.helpers.log(state, '破碎纪元：除枢纽外每个地点获得 1 线索。');
    });
  });
  E.registerEncounterEffect('saBetweenWorlds', (state, card, rng, inv) => {
    const loc = state.locations['saBetween'] || {
      cardId: 'saBetween', id: 'saBetween', name: '世界之间', shroud: 3, clues: 1, inPlay: true, revealed: true,
      symbol: 'otherworld', connectionSymbols: ['otherworld'], traits: '异界', links: ['04324'], doom: 0, victory: 0
    };
    state.locations['saBetween'] = loc;
    loc.inPlay = true;
    loc.revealed = true;
    if (state.locations['04324'].links.indexOf('saBetween') < 0) state.locations['04324'].links.push('saBetween');
    inv.location = 'saBetween';
    E.helpers.log(state, '世界之间：你被拖入一个临时的异界地点。');
  });
  E.registerEncounterEffect('saWrackedByTime', (state, card, rng, inv) => {
    const targets = (state.players || []).filter((p) => !p.defeated && /破碎/.test(String((state.locations[p.location] || {}).traits || '')));
    if (targets.indexOf(inv) < 0) targets.unshift(inv);
    const waiting = targets.slice();
    const nextTarget = () => {
      const p = waiting.shift();
      if (!p) return;
      E.helpers.runTestThen(state, 'will', 3, rng, { inv: p }, (ok) => {
        if (!ok) {
          E.helpers.takeDamage(state, p, 2, { shuffleSoak: true });
          E.helpers.log(state, p.name + ' 被时间侵蚀：受到 2 点伤害（承伤资产洗回牌库）。');
        }
        nextTarget();
      });
    };
    nextTarget();
  });
  E.registerEncounterEffect('saCreepingDarkness', (state, card, rng, inv) => {
    state.flags.saCreepingDarkness = (Number(state.flags.saCreepingDarkness) || 0) + 1;
    state.flags.saCreepingDarknessDoom = (Number(state.flags.saCreepingDarknessDoom) || 0) + 1;
    saRefresh(state);
    E.helpers.log(state, '蔓延黑暗附着在纳克特枢纽：其上 1 毁灭；无形孽生每名调查员 +1 生命；[action][action] 弃掉它。');
  });
  /* 04342 的解除：意志(3) 或持有火把。 */
  function saDiscardCreeping(state, inv) {
    state.flags.saCreepingDarkness = Math.max(0, (Number(state.flags.saCreepingDarkness) || 0) - 1);
    state.flags.saCreepingDarknessDoom = Math.max(0, (Number(state.flags.saCreepingDarknessDoom) || 0) - 1);
    const formless = (state.enemies || []).find((e) => e.cardId === '04337');
    if (formless) {
      formless.maxHealth = Math.max(10, (Number(formless.maxHealth) || 10) - (state.players || []).length);
      formless.health = Math.min(formless.health, formless.maxHealth);
    }
    saRefresh(state);
    E.helpers.log(state, inv.name + ' 弃掉了蔓延黑暗。');
  }



})();
