/* 诡镇奇谈 · The Path to Carcosa
 *
 * 声明式剧本层的手工配置。卡名/遮蔽/线索/卡面文本来自
 * arkham-official-scenario-cards.js，本文件只写地图、setup、阈值和结局。
 *
 * 已落地：03043《谢幕》、03061《最后的王者》。
 */
(function () {
  const E = window.ArkhamEngine;
  if (!E || !E.defineScenario) return;

  const living = (state) => (state.players || state.investigators || []).filter((p) => !p.defeated && !p.resigned);

  /* 03316 隐藏弱点：真实进入手牌，但仍以“隐藏手牌”显示，不能当普通卡打出。 */
  Object.assign(E.CARDS, {
    '03340': { name: '恶灵附身（叛变）', type: 'treachery', hidden: true, hiddenMode: 'traitorous', hiddenActionLabel: '投入下一次检定（自动失败）', hiddenActionActions: 0, text: 'Peril. Hidden. 秘密加入手牌。恐惧超过神智两倍时立即淘汰并死亡。可投入你所在地点的一次技能检定：该检定自动失败。' },
    '03341': { name: '恶灵附身（折磨）', type: 'treachery', hidden: true, hiddenMode: 'torturous', hiddenActionLabel: '花费 5 资源弃掉', hiddenActionActions: 1, hiddenActionResources: 5, text: 'Peril. Hidden. 秘密加入手牌。恐惧超过神智两倍时立即淘汰并死亡。行动：花费 5 资源，从手牌弃掉。' },
    '03342': { name: '恶灵附身（凶杀）', type: 'treachery', hidden: true, hiddenMode: 'murderous', hiddenActionLabel: '对同地点调查员造成 2 伤害', hiddenActionActions: 1, text: 'Peril. Hidden. 秘密加入手牌。恐惧超过神智两倍时立即淘汰并死亡。行动：对同地点的一名调查员造成 2 伤害，从手牌弃掉。' },
    '03142': { name: '黑玛瑙扣环', type: 'asset', cost: 1, slot: '', traits: '道具. 遗物', text: '在你手中时，你手中其他卡牌的费用 +1。' },
    '03143': { name: '褴褛披风', type: 'asset', cost: 2, slot: 'Body', traits: '道具. 服饰', healthSoak: 1, sanityPenalty: 1, text: '你拥有 1 点更少的神智。若你剩余神智不超过 3 点，你得到 +1 意志、+1 战斗、+1 敏捷。' },
    '03084a': { name: '脑海中的低语（沮丧）', type: 'treachery', hidden: true, hiddenMode: 'dismay', hiddenActionLabel: '行动×2：从手牌弃掉', hiddenActionActions: 2, text: 'Peril. Hidden. 秘密加入手牌。你不能将技能卡投入技能检定。行动×2：从手牌弃掉。' },
    '03084b': { name: '脑海中的低语（恐惧）', type: 'treachery', hidden: true, hiddenMode: 'dread', hiddenActionLabel: '行动×2：从手牌弃掉', hiddenActionActions: 2, text: 'Peril. Hidden. 秘密加入手牌。你每回合不能移动超过一次。行动×2：从手牌弃掉。' },
    '03084c': { name: '脑海中的低语（焦虑）', type: 'treachery', hidden: true, hiddenMode: 'anxiety', hiddenActionLabel: '行动×2：从手牌弃掉', hiddenActionActions: 2, text: 'Peril. Hidden. 秘密加入手牌。你不能触发快速能力。行动×2：从手牌弃掉。' },
    '03084d': { name: '脑海中的低语（怀疑）', type: 'treachery', hidden: true, hiddenMode: 'doubt', hiddenActionLabel: '行动×2：从手牌弃掉', hiddenActionActions: 2, text: 'Peril. Hidden. 秘密加入手牌。你不能打出事件卡。行动×2：从手牌弃掉。' },
    '03186': { name: '疯狂的礼物（怜悯）', type: 'treachery', hidden: true, hiddenMode: 'giftPity', hiddenActionLabel: '行动：随机怪物置于幕牌库下并弃掉', hiddenActionActions: 1, text: 'Peril. Hidden. 秘密加入手牌。你不能攻击附身敌人。行动：随机选择一张 set-aside 怪物敌人置于幕牌库下，然后从手牌弃掉。' },
    '03187': { name: '疯狂的礼物（悲惨）', type: 'treachery', hidden: true, hiddenMode: 'giftMisery', hiddenActionLabel: '行动：随机怪物置于幕牌库下并弃掉', hiddenActionActions: 1, text: 'Peril. Hidden. 秘密加入手牌。你不能触发地点行动。行动：随机选择一张 set-aside 怪物敌人置于幕牌库下，然后从手牌弃掉。' }
  });


    /* ---------------- 03043 谢幕 Curtain Call ---------------- */

  function logAdd(state, text) {
    if (window.ArkhamEngine && window.ArkhamEngine.helpers && window.ArkhamEngine.helpers.log) {
      window.ArkhamEngine.helpers.log(state, text);
    } else {
      state.logs = state.logs || [];
      state.logs.push(text);
    }
  }

  const CC_LOBBY_DOORWAYS = ['03053', '03054', '03055'];
  const CC_BACKSTAGE_DOORWAYS = ['03056', '03057', '03058'];
  const CC_PRIVATE = CC_LOBBY_DOORWAYS.concat(CC_BACKSTAGE_DOORWAYS);

  function ccShuffle(list, rng) {
    const r = rng || Math.random;
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
  }

  function ccPick(list, n, rng) {
    const pool = (list || []).slice();
    const out = [];
    while (pool.length && out.length < n) {
      out.push(pool.splice(Math.floor((rng || Math.random)() * pool.length), 1)[0]);
    }
    return out;
  }

  function ccLocHorror(state, id, n) {
    const loc = state.locations[id];
    if (!loc) return;
    loc.ccHorror = Math.max(0, (Number(loc.ccHorror) || 0) + (Number(n) || 0));
  }

  function ccHasHorror(loc) {
    return !!(loc && (Number(loc.ccHorror) || 0) > 0);
  }

  function ccTotalDoom(state) {
    let n = Number(state.agenda && state.agenda.doom) || 0;
    Object.keys(state.locations || {}).forEach((id) => {
      n += Number(state.locations[id].doom) || 0;
    });
    (state.enemies || []).forEach((e) => { n += Number(e.doom) || 0; });
    return n;
  }

  function ccRemoveAllDoom(state) {
    if (state.agenda) state.agenda.doom = 0;
    Object.keys(state.locations || {}).forEach((id) => {
      const loc = state.locations[id];
      loc.doom = 0;
      if (loc.ccSpire) loc.ccSpire = 0;
    });
    (state.enemies || []).forEach((e) => { e.doom = 0; });
    state.encounterAttachments = (state.encounterAttachments || []).filter((a) => a && a.cardId !== '03091');
  }

  function ccAttachPrivate(state, id) {
    const loc = state.locations[id];
    if (!loc) return;
    const parent = CC_LOBBY_DOORWAYS.indexOf(id) >= 0 ? '03050' : '03052';
    const p = state.locations[parent];
    if (!p) return;
    if ((p.links || []).indexOf(id) < 0) p.links = (p.links || []).concat([id]);
    if ((loc.links || []).indexOf(parent) < 0) loc.links = (loc.links || []).concat([parent]);
  }

  function ccPlaceDoorways(state, lobby, rng) {
    const parentId = lobby ? '03050' : '03052';
    const pool = lobby ? CC_LOBBY_DOORWAYS : CC_BACKSTAGE_DOORWAYS;
    const alreadyInPlay = pool.filter((id) => state.locations[id] && state.locations[id].inPlay !== false);
    const available = pool.filter((id) => state.locations[id] && state.locations[id].inPlay === false);
    const need = Math.max(0, 2 - alreadyInPlay.length);
    const chosen = ccPick(available, need, rng);
    chosen.forEach((id) => {
      const loc = state.locations[id];
      loc.inPlay = true;
      loc.revealed = false;
      ccAttachPrivate(state, id);
      state.flags.ccSetAside = (state.flags.ccSetAside || []).filter((x) => x !== id);
    });
    state.flags.ccSetAside = (state.flags.ccSetAside || []).filter((x) => chosen.indexOf(x) < 0);
    const p = state.locations[parentId];
    if (p) p.ccDoorwaysDone = true;
    logAdd(state, (lobby ? '前厅' : '后台') + '揭示：放置 ' + chosen.map((id) => state.locations[id].name).join('、') + '。');
  }

  function ccTriggerTrapRoom(state, loc, inv) {
    if (!loc || loc.ccTrapDone) return;
    loc.ccTrapDone = true;
    const count = (state.players || []).length >= 3 ? 2 : 1;
    let found = 0;
    let searchedDeck = false;
    for (let i = 0; i < count; i++) {
      let picked = null;
      const deck = (state.encounter && state.encounter.deck) || [];
      const discard = (state.encounter && state.encounter.discard) || [];
      const matcher = (c) => c && (String(c.cardId || c.id || '') === '01159' || c.enemy === 'ccRats');
      const di = deck.findIndex(matcher);
      if (di >= 0) { picked = deck.splice(di, 1)[0]; searchedDeck = true; }
      if (!picked) {
        const xi = discard.findIndex(matcher);
        if (xi >= 0) picked = discard.splice(xi, 1)[0];
      }
      if (!picked) break;
      found += 1;
      E.helpers.spawnEnemy(state, 'ccRats', loc.id);
    }
    if (searchedDeck) ccShuffle((state.encounter && state.encounter.deck) || [], state.rng);
    if (found) logAdd(state, '机关室：' + found + ' 张鼠群被找出并与你交战。');
    else logAdd(state, '机关室：遭遇牌库和弃牌堆中没有鼠群。');
  }

  function ccHiddenModes(inv) {
    return (inv && inv.hand || []).map((id) => E.CARDS[id]).filter((c) => c && c.hidden).map((c) => c.hiddenMode);
  }

  function ccDiscardHidden(state, inv, id) {
    const i = (inv.hand || []).indexOf(id);
    if (i >= 0) {
      inv.hand.splice(i, 1);
      inv.discard = inv.discard || [];
      inv.discard.push(id);
    }
  }

  E.defineScenario({
    key: 'oa_03043', scenarioId: '03043',
    chapter: 'The Path to Carcosa · 第一章',
    campaign: 'The Path to Carcosa',
    name: '谢幕', subtitle: 'Curtain Call',
    order: 30001, next: 'oa_03061', xp: 0,
    start: '03049', startLabel: '在剧院醒来',
    intro: '中场休息时你睡着了。醒来时观众席只剩尸体，剧院的幕布被撕开，空气里有一股焦味。',
    how: '官方流程：剧院、前厅、楼座、后台先入场；前厅/后台揭示时各带出 2 处私密地点。第一幕凑 3 线索后在随机私密地点遭遇苍白面具下的男子，并随机进入三种第二幕之一；第二幕他逃脱时把恐惧/标记扩散到剧院，第三幕在燃烧的剧院里击败他或撤到前厅。',
    map: '03049>03050,03051,03052;03050>03049,03051;03052>03049;03051>03049,03050',
    locations: {
      '03049': {
        clues: 0, shroud: 2, revealed: true,
        links: ['03050', '03051', '03052'],
        text: '剧院。',
        flavor: '用一团乱麻来形容剧院简直太保守了。之前擦得锃亮的墙壁和座椅现在严重开裂，沾满了泥土。'
      },
      '03050': {
        clues: 1, shroud: 4, revealed: false,
        links: ['03049', '03051'],
        text: '强制 - 在前厅揭示时：将放在一边的前厅走廊门口地点中的随机2张放置入场。\n[action][action]：抽取3张卡牌。'
      },
      '03051': {
        clues: 1, shroud: 2, revealed: false, victory: 1,
        links: ['03049', '03050'],
        text: '强制 - 你执行移动行动从楼座移动到剧院后：受到2点伤害。'
      },
      '03052': {
        clues: 1, shroud: 3, revealed: false,
        links: ['03049'],
        text: '强制 - 在后台揭示时：将放在一边的后台走廊门口地点中的随机2张放置入场。\n你位于后台时，在计算你的手牌上限的时候，你手牌中每张隐私诡计改为视为3张卡牌而不是1张。'
      },
      '03053': {
        clues: 1, shroud: 4, victory: 1, traits: '私密', inPlay: false, revealed: false,
        links: ['03050'],
        text: '你位于照明室时，你每张手牌的资源费用提升2点。'
      },
      '03054': {
        clues: 0, shroud: 2, traits: '私密', inPlay: false, revealed: false,
        links: ['03050'],
        text: '[action]：获得5资源。记住你“从售票处偷窃”。(团队每场游戏仅限一次。)'
      },
      '03055': {
        clues: 1, shroud: 5, victory: 1, traits: '私密', inPlay: false, revealed: false,
        links: ['03050'],
        text: '[action]调查。你本次调查得到+3[intellect]。本次技能检定结束后，弃掉你的每张手牌。'
      },
      '03056': {
        clues: 0, shroud: 4, traits: '私密', inPlay: false, revealed: false,
        links: ['03052'],
        text: '[action][action][action]：治愈3点恐惧。'
      },
      '03057': {
        clues: 1, shroud: 1, victory: 1, traits: '私密', inPlay: false, revealed: false,
        links: ['03052'],
        text: '强制 - 你调查排练厅时检定成功且超过难度至少2点后：受到1点恐惧。'
      },
      '03058': {
        clues: 1, shroud: 3, victory: 1, traits: '私密', inPlay: false, revealed: false,
        links: ['03052'],
        text: '强制 - 在你揭示机关室后：查找遭遇牌库和遭遇弃牌堆，找出1张鼠群并将其放置入场与你交战(如果游戏中有3或4位调查员，改为2张)。如果查找过遭遇牌库，将其混洗。'
      }
    },
    setup: [
      { op: 'inPlay', cards: CC_PRIVATE, value: false }
    ],
    enemies: {
      ccMan: {
        card: '03059', cardId: '03059', name: '苍白面具下的男子',
        fight: 4, evade: 4, health: 3, damage: 1, horror: 1,
        aloof: true, elite: true, spawnAt: 'farthest', traits: '类人. 精英',
        actionAbility: { label: '[行动] 调查：地点隐蔽+2，成功改为击败', type: 'investigate', shroudBonus: 2 },
        text: '生成 - 距离所有调查员最远的地点。冷漠。精英。[行动]：调查，当前地点隐蔽+2；成功不发现线索，改为击败他。'
      },
      ccEmissary: {
        card: '03060', cardId: '03060', name: '皇家密使',
        fight: 4, evade: 2, health: 4, damage: 2, horror: 0,
        massive: true, hunter: true, retaliate: true, victory: 2,
        preyLowestStat: 'will', traits: '怪物. 精英',
        text: '猎物 - [意志]最低。庞大。猎手。反击。强制 - 当敌军阶段结束时：位于皇家密使所在地点或连接地点的每位调查员受到1点恐惧。'
      },
      ccRats: {
        card: '01159', cardId: '01159', name: '鼠群',
        fight: 1, evade: 3, health: 1, damage: 1, horror: 0,
        hunter: true, traits: '生物'
      },
      ccGeist: {
        card: '03093', cardId: '03093', name: '骚灵',
        fight: 3, evade: 4, health: 2, damage: 0, horror: 2, traits: '怪物. 灵怪',
        actionAbility: {
          label: '[行动] 谈判：智力3，成功造成1点伤害', cost: 1,
          custom(state, inv, e, action, rng) {
            return E.helpers.runTestThen(state, 'int', 3, rng || state.rng, { inv: inv, commit: action.commit }, (ok) => {
              if (ok) {
                e.health = Math.max(0, (Number(e.health) || 0) - 1);
                logAdd(state, '骚灵：' + inv.name + ' 谈判成功，对其造成1点伤害。');
                if (e.health <= 0) E.helpers.defeatEnemy(state, e);
              } else {
                logAdd(state, '骚灵：谈判失败。');
              }
              return { ok: true, state: state };
            });
          }
        },
        text: '除因[[法术]]、[[遗物]]和遭遇卡牌外不能受到伤害。[行动]谈判：检定[智力](3)；成功对其造成1点伤害。'
      },
      ccFanatic: {
        card: '03098', cardId: '03098', name: '狂徒',
        fight: 3, evade: 3, health: 2, damage: 1, horror: 0, cultist: true,
        traits: '类人. 异教徒',
        text: '生成 - 线索最多的已揭示地点。强制 - 入场后：将所在地点1个线索移到狂徒上。强制 - 被击败时：控制其所有线索。'
      },
      ccAgent: {
        card: '03099', cardId: '03099', name: '王之特使',
        fight: 4, evade: 2, health: 4, damage: 1, horror: 2,
        hunter: true, cultist: true, victory: 1, preyMostClues: true,
        traits: '类人. 异教徒',
        text: '猎物 - 线索最多。猎手。强制 - 攻击你后：将你的1个线索移到王之特使上。强制 - 被击败时：控制其所有线索。'
      }
    },
    agenda: [
      { id: '03044', doom: 6 },
      { id: '03045', doom: 6, terminal: true }
    ],
    act: [
      { id: '03046', clues: 3 },
      { id: '03047a', clues: 0 },
      {
        id: '03048', clues: 0, autoAdvance: { allResigned: true },
        resolutionChoices: ['R1', 'R2'],
        resolutionTitle: '谢幕之后'
      }
    ],
    encounters: [
      { id: '03090#1', cardId: '03090', name: '黑星升起', type: 'treachery', traits: '征兆', effect: 'ccStarRise', quantity: 2 },
      { id: '03091#1', cardId: '03091', name: '卡尔克萨尖柱', type: 'treachery', traits: '征兆', effect: 'ccSpires', quantity: 2 },
      { id: '03092#1', cardId: '03092', name: '邪念扭曲', type: 'treachery', traits: '契约', effect: 'ccTwisted', quantity: 2 },
      { id: '03084a', cardId: '03084a', name: '脑海中的低语（沮丧）', type: 'treachery', traits: '恐怖', effect: 'ccDismay', peril: true, quantity: 1 },
      { id: '03084b', cardId: '03084b', name: '脑海中的低语（恐惧）', type: 'treachery', traits: '恐怖', effect: 'ccDread', peril: true, quantity: 1 },
      { id: '03084c', cardId: '03084c', name: '脑海中的低语（焦虑）', type: 'treachery', traits: '恐怖', effect: 'ccAnxiety', peril: true, quantity: 1 },
      { id: '03084d', cardId: '03084d', name: '脑海中的低语（怀疑）', type: 'treachery', traits: '恐怖', effect: 'ccDoubt', peril: true, quantity: 1 },
      { id: '03085#1', cardId: '03085', name: '深陷疯狂', type: 'treachery', traits: '恐怖', effect: 'ccDescent', quantity: 2 },
      { id: '03093#1', cardId: '03093', name: '骚灵', type: 'enemy', traits: '怪物. 灵怪', enemy: 'ccGeist', quantity: 2 },
      { id: '03094#1', cardId: '03094', name: '恶灵作祟', type: 'treachery', traits: '诅咒. 灵怪', effect: 'ccHaunt', quantity: 2 },
      { id: '03098#1', cardId: '03098', name: '狂徒', type: 'enemy', traits: '类人. 异教徒', enemy: 'ccFanatic', effect: 'ccFanaticSpawn', quantity: 3 },
      { id: '03099#1', cardId: '03099', name: '王之特使', type: 'enemy', traits: '类人. 异教徒', enemy: 'ccAgent', quantity: 1 },
      { id: '03100#1', cardId: '03100', name: '王之法令', type: 'treachery', traits: '契约', effect: 'ccEdict', quantity: 2 },
      { id: '01164#1', cardId: '01164', name: '呆若木鸡', type: 'treachery', traits: '恐怖', effect: 'ccFrozen', quantity: 2 },
      { id: '01165#1', cardId: '01165', name: '刺耳之声', type: 'treachery', traits: '恐怖', effect: 'ccDissonant', quantity: 2 },
      { id: '01159#1', cardId: '01159', name: '鼠群', type: 'enemy', traits: '生物', enemy: 'ccRats', quantity: 3 }
    ],
    resolutions: {
      R1: {
        label: 'R1 · 报警', result: 'win',
        text: '你们去报警，但警察根本不信剧院里发生的事。每人获得胜利区中每张卡牌胜利 X 之和的经验。',
        flags: { ccWarnPolice: true, ccConviction: true },
        apply(state) {
          const lead = (state.players || [])[0];
          state.flags.ccStrangerOnToYou = true;
          state.flags.ccLeadWeakness = 'The Man in the Pallid Mask';
          state.flags.ccStrangerTally = 2 + (Number(state.flags.ccManDefeats) || 0);
          if (state.flags.ccStoleBoxOffice) state.flags.ccPoliceSuspicious = true;
          if (lead) {
            lead.flags = lead.flags || {};
            lead.flags.ccWeakness = 'The Man in the Pallid Mask';
          }
        }
      },
      R2: {
        label: 'R2 · 自己解决', result: 'win',
        text: '警察不会相信你们，你们决定自己继续调查。每人获得胜利区中每张卡牌胜利 X 之和的经验。',
        flags: { ccOwnInvestigation: true, ccDoubt: true },
        apply(state) {
          const lead = (state.players || [])[0];
          state.flags.ccStrangerOnToYou = true;
          state.flags.ccLeadWeakness = 'The Man in the Pallid Mask';
          state.flags.ccStrangerTally = 2 + (Number(state.flags.ccManDefeats) || 0);
          if (lead) {
            lead.flags = lead.flags || {};
            lead.flags.ccWeakness = 'The Man in the Pallid Mask';
          }
        }
      }
    },
    winText: '你们在燃烧的剧院里活了下来，带着那张写着派对地址的纸条离开。',
    loseText: '剧院在火焰中坍塌，你们没能走出来。',
    resignAt: ['03050'],
    canResign: true,
    resignMark: true,
    resignGuard(state) {
      return state.act.stage >= 3
        && !(state.enemies || []).some((e) => e.key === 'ccMan' && (Number(e.health) || 0) > 0);
    },
    resignGuardText: '苍白面具下的男子还在场上，前厅不能撤退。'
  });

  const cc = E.SCENARIOS.oa_03043;

  /* 第二幕三种随机版本：03047b/03047c 与 03047a 同格，仅登记给审计与存档识别，不额外增加幕位。 */
  cc._actSpec = [
    { id: '03046', clues: 3 },
    { id: '03047a', clues: 0 }, { id: '03047b', clues: 0 }, { id: '03047c', clues: 0 },
    { id: '03048', clues: 0 }
  ];

  cc.locations['03055'].investigateAbility = true;

  cc.locationAbilities = {
    '03050': {
      label: '[行动][行动]：抽取3张卡牌', cost: 2, provokesAoO: true,
      use(state, inv) {
        E.runOps(state, inv, [{ draw: 3 }]);
        return { text: '前厅：抽取3张卡牌。' };
      }
    },
    '03054': {
      label: '[行动]：获得5资源，并记住“从售票处偷窃”（每场一次）', cost: 1, provokesAoO: true,
      can(state) {
        if (state.flags.ccBoxOfficeUsed) return '本场游戏已经从售票处偷窃过了';
        return '';
      },
      use(state, inv) {
        state.flags.ccBoxOfficeUsed = true;
        state.flags.ccStoleBoxOffice = true;
        E.runOps(state, inv, [{ resource: 5 }]);
        return { text: '售票处：获得5资源，记住“从售票处偷窃”。' };
      }
    },
    '03056': {
      label: '[行动][行动][行动]：治愈3点恐惧', cost: 3, provokesAoO: true,
      use(state, inv) {
        inv.horror = Math.max(0, (Number(inv.horror) || 0) - 3);
        return { text: '化妆室：治愈3点恐惧。' };
      }
    }
  };

  cc.locationAbilitiesFor = function (state, loc) {
    if (!loc || loc.inPlay === false || !loc.revealed) return [];
    const out = [];
    const base = cc.locationAbilities[loc.id];
    if (base) out.push(base);
    if ((Number(loc.ccSpire) || 0) > 0 && (Number(loc.doom) || 0) > 0) {
      out.push({
        label: '[行动] 调查：成功则移除尖柱上的1个毁灭', cost: 1, provokesAoO: false,
        use(state2, inv) {
          return E.helpers.runTestThen(state2, 'int', Number(loc.shroud) || 0, Math.random, { inv: inv, investigate: true }, (ok) => {
            if (ok) {
              loc.doom = Math.max(0, (Number(loc.doom) || 0) - 1);
              logAdd(state2, '卡尔克萨尖柱：' + inv.name + ' 移除了1个毁灭标记。');
              if ((Number(loc.doom) || 0) <= 0) {
                loc.ccSpire = 0;
                state2.encounterAttachments = (state2.encounterAttachments || []).filter((a) => !(a && a.cardId === '03091' && a.location === loc.id));
                logAdd(state2, '卡尔克萨尖柱上没有毁灭标记，被弃掉。');
              }
            }
            return { ok: true, state: state2 };
          });
        }
      });
    }
    if ((Number(loc.ccSpirit) || 0) > 0) {
      out.push({
        label: '[行动] 将你的1个线索放到此地点，弃掉恶灵作祟', cost: 1, provokesAoO: true,
        can(state2, inv) { return (Number(inv.clues) || 0) > 0 ? '' : '你没有线索'; },
        use(state2, inv) {
          inv.clues -= 1;
          loc.clues = (Number(loc.clues) || 0) + 1;
          loc.ccSpirit = Math.max(0, (Number(loc.ccSpirit) || 0) - 1);
          logAdd(state2, '恶灵作祟：' + inv.name + ' 将1个线索放到' + loc.name + '，弃掉1张恶灵作祟。');
          return { text: '恶灵作祟被弃掉。' };
        }
      });
    }
    return out;
  };

  cc.investigateBonus = function (state, inv, loc) {
    return loc && loc.id === '03055' ? 3 : 0;
  };

  cc.tokenRules = {
    skull(state, inv) {
      const hard = state.difficulty === 'hard' || state.difficulty === 'expert';
      const horror = Number(inv && inv.horror) || 0;
      if (hard) return -Math.max(1, horror);
      return horror >= 3 ? -3 : -1;
    },
    cultist(state) { return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -5 : -4; },
    tablet(state) { return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -5 : -4; },
    elder_thing(state) { return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -5 : -4; }
  };

  cc.hiddenAction = function (state, inv, action) {
    const idx = Number(action && action.index);
    const id = (inv.hand || [])[idx];
    const card = id && E.CARDS[id];
    if (!card || !card.hidden) return { ok: false, msg: '这张隐藏卡不在手牌' };
    const need = Math.max(1, Number(card.hiddenActionActions) || 2);
    if ((Number(inv.actions) || 0) < need) return { ok: false, msg: '行动点不够（需要 ' + need + ' 行动）' };
    inv.actions -= need;
    ccDiscardHidden(state, inv, id);
    logAdd(state, inv.name + ' 花费 ' + need + ' 行动弃掉 ' + card.name + '。');
    return { ok: true, state: state };
  };

  cc.moveLimit = function (state, inv) {
    return ccHiddenModes(inv).indexOf('dread') >= 0 ? 1 : 0;
  };

  cc.fastBlocked = function (state, inv) {
    return ccHiddenModes(inv).indexOf('anxiety') >= 0;
  };

  cc.commitBlocked = function (state, inv, card) {
    if (card && card.hidden) return true;
    if (ccHiddenModes(inv).indexOf('dismay') >= 0 && card && card.type === 'skill') return true;
    return false;
  };

  cc.playBlocked = function (state, inv, card) {
    if (!card) return false;
    if (card.hidden) return true;
    if ((inv.threats || []).some((t) => t && t.noAssetsEvents) && (card.type === 'asset' || card.type === 'event')) {
      return '刺耳之声：不能打出支援或事件。';
    }
    if (ccHiddenModes(inv).indexOf('doubt') >= 0 && card.type === 'event') {
      return '脑海中的低语（怀疑）：不能打出事件卡。';
    }
    return false;
  };

  cc.cardCostModifier = function (state, inv) {
    if (inv && state.locations[inv.location] && state.locations[inv.location].id === '03053') return 2;
    return 0;
  };

  cc.actionCost = function (state, inv, kind) {
    if (['move', 'fight', 'evade'].indexOf(String(kind)) < 0) return 0;
    const frozen = (inv.threats || []).some((t) => t && (String(t.cardId || '') === '01164' || t.extraActionFirst));
    if (!frozen) return 0;
    return inv.ccFrozenRound === state.round ? 0 : 1;
  };
  cc.actionCostPaid = function (state, inv, kind) {
    if (['move', 'fight', 'evade'].indexOf(String(kind)) < 0) return;
    if ((inv.threats || []).some((t) => t && (String(t.cardId || '') === '01164' || t.extraActionFirst))) {
      inv.ccFrozenRound = state.round;
    }
    if (kind === 'move') {
      const from = state.locations[inv.location];
      if (from && from.ccHazard === 'c' && from.preMoveTest) from.ccHazardRound = state.round;
    }
  };

  cc.damageBlocked = function (state, inv, enemy) {
    if (!enemy || enemy.key !== 'ccGeist') return '';
    const assets = (inv.assets || []).map((id) => E.CARDS[id]).filter(Boolean);
    const ok = assets.some((c) => /法术|遗物|Spell|Relic/i.test(String(c.traits || '')));
    return ok ? '' : '骚灵只能被[[法术]]、[[遗物]]和遭遇卡牌伤害';
  };

  cc.encounterSurge = function (state, inv, card) {
    if (!card) return false;
    if (card.cardId === '03085') return true;
    if (card.cardId === '03092' && state.flags.ccTwistedSurge) { state.flags.ccTwistedSurge = false; return true; }
    if (card.cardId === '03100' && state.flags.ccEdictSurge) { state.flags.ccEdictSurge = false; return true; }
    return false;
  };

  function ccApplyAct2Back(state) {
    if (state.flags.ccAct2BackDone) return;
    state.flags.ccAct2BackDone = true;
    const v = state.flags.ccVariant || state.act.cardId || '03047a';
    const hazard = String(v).slice(-1);
    const origin = state.flags.ccManOrigin || '03049';
    state.enemies = (state.enemies || []).filter((e) => e.key !== 'ccMan');
    E.helpers.spawnEnemy(state, 'ccMan', '03050');
    if (v === '03047a') {
      state.chaos.push('cultist', 'cultist');
      ccLocHorror(state, '03049', 1);
      logAdd(state, '第二幕（火焰）：混乱袋加入2个[cultist]，剧院放置1点恐惧。');
    } else if (v === '03047b') {
      state.chaos.push('tablet', 'tablet');
      ccLocHorror(state, origin, 1);
      logAdd(state, '第二幕（淤泥）：混乱袋加入2个[tablet]，' + state.locations[origin].name + '放置1点恐惧。');
    } else {
      state.chaos.push('elder_thing', 'elder_thing');
      Object.keys(state.locations).forEach((id) => {
        const loc = state.locations[id];
        if (CC_PRIVATE.indexOf(id) >= 0 && loc.inPlay !== false) ccLocHorror(state, id, 1);
      });
      logAdd(state, '第二幕（洪水）：混乱袋加入2个[elder_thing]，每个私密地点放置1点恐惧。');
    }
    Object.keys(state.locations).forEach((id) => {
      const loc = state.locations[id];
      if (ccHasHorror(loc)) loc.ccHazard = hazard;
    });
    logAdd(state, '苍白面具下的男子移动到前厅，第三幕开始。');
    E.helpers.advanceAct(state);
  }

  cc.hooks.actAdvanced = function (state, payload) {
    if (!payload || payload.stage !== 2 || state.flags.ccAct2Configured) return;
    state.flags.ccAct2Configured = true;
    const pool = (state.flags.ccSetAside || []).filter((id) => state.locations[id] && state.locations[id].inPlay === false);
    const target = pool.length ? pool[Math.floor((state.rng || Math.random)() * pool.length)] : CC_PRIVATE[0];
    if (target) {
      const loc = state.locations[target];
      loc.inPlay = true;
      loc.revealed = true;
      ccAttachPrivate(state, target);
      state.flags.ccSetAside = (state.flags.ccSetAside || []).filter((id) => id !== target);
      state.flags.ccManOrigin = target;
      if (target === '03058') ccTriggerTrapRoom(state, loc, state.inv);
      E.helpers.spawnEnemy(state, 'ccMan', target);
      logAdd(state, '苍白面具下的男子出现在' + loc.name + '。');
    }
    const variants = ['03047a', '03047b', '03047c'];
    const v = variants[Math.floor((state.rng || Math.random)() * variants.length)];
    state.flags.ccVariant = v;
    state.act.cardId = v;
    state.act.label = '第2幕 · 陌生人';
    logAdd(state, '随机进入第二幕：' + (v === '03047a' ? '火焰' : (v === '03047b' ? '淤泥' : '洪水')) + '。');
  };

  cc.hooks.enemyDefeated = function (state, payload) {
    const enemy = payload && payload.enemy;
    if (!enemy) return;
    if (enemy.key === 'ccMan') {
      state.flags.ccManDefeats = (Number(state.flags.ccManDefeats) || 0) + 1;
      if (state.act.stage === 2) {
        ccApplyAct2Back(state);
        return;
      }
      state.flags.ccManDefeated = true;
      logAdd(state, '苍白面具下的男子终于倒下。');
      return;
    }
    if (enemy.key === 'ccEmissary') {
      ccRemoveAllDoom(state);
      state.agenda.stage = 1;
      state.agenda.cardId = '03044';
      state.agenda.max = 6;
      state.agenda.doom = 3;
      const def = E.SCENARIOS.oa_03043.agenda[0];
      state.agenda.label = def && def.label || '议程 · 第三幕';
      logAdd(state, '皇家密使进入胜利区：移除场上所有毁灭，议程重置到1a并放置3个毁灭。');
      return;
    }
    if ((enemy.key === 'ccFanatic' || enemy.key === 'ccAgent') && (Number(enemy.clues) || 0) > 0) {
      const who = state.inv && !state.inv.defeated ? state.inv : (state.players || []).find((p) => !p.defeated && !p.resigned);
      if (who) {
        who.clues = (Number(who.clues) || 0) + (Number(enemy.clues) || 0);
        logAdd(state, enemy.name + '被击败：' + who.name + ' 控制其 ' + enemy.clues + ' 个线索。');
        enemy.clues = 0;
      }
    }
  };

  cc.hooks.enemySpawned = function (state, payload) {
    const enemy = payload && payload.enemy;
    if (!enemy || enemy.key !== 'ccFanatic') return;
    const loc = state.locations[enemy.location];
    if (loc && (Number(loc.clues) || 0) > 0) {
      loc.clues -= 1;
      enemy.clues = (Number(enemy.clues) || 0) + 1;
      logAdd(state, '狂徒入场：从' + loc.name + '移动1个线索到狂徒上。');
    }
  };

  cc.hooks.enemyAttacked = function (state, payload) {
    const enemy = payload && payload.enemy;
    const target = payload && payload.target;
    if (!enemy || enemy.key !== 'ccAgent' || !target || target.defeated) return;
    if ((Number(target.clues) || 0) > 0) {
      target.clues -= 1;
      enemy.clues = (Number(enemy.clues) || 0) + 1;
      logAdd(state, '王之特使攻击' + target.name + '：移动1个线索到王之特使上。');
    }
  };

  cc.hooks.enemyPhaseEnd = function (state) {
    const emissary = (state.enemies || []).find((e) => e.key === 'ccEmissary' && (Number(e.health) || 0) > 0);
    if (!emissary) return;
    const loc = state.locations[emissary.location];
    const ids = [emissary.location].concat((loc && loc.links) || []);
    (state.players || []).filter((p) => !p.defeated && !p.resigned && ids.indexOf(p.location) >= 0).forEach((p) => {
      E.helpers.takeHorror(state, p, 1);
      logAdd(state, '皇家密使的歌声：' + p.name + ' 受到1点恐惧。');
    });
  };

  cc.hooks.agendaAdvanced = function (state, payload) {
    if (!payload || payload.stage !== 2) return;
    if (payload.terminal) {
      const targets = E.helpers.livingPlayers(state).slice();
      targets.forEach((p) => {
        if (state.phase === 'ended') return;
        E.helpers.takeHorror(state, p, 100, { direct: true });
        logAdd(state, '加演曲目：' + p.name + ' 受到100点不可防止的恐惧。');
      });
      return;
    }
    if (!(state.enemies || []).some((e) => e.key === 'ccEmissary' && (Number(e.health) || 0) > 0)) {
      E.helpers.spawnEnemy(state, 'ccEmissary', '03049');
      logAdd(state, '第三幕背面：皇家密使在剧院现身。');
    }
  };

  cc.hooks.testResolved = function (state, payload) {
    if (!payload || !payload.inv) return;
    const inv = payload.inv;
    const loc = state.locations[inv.location];
    const flow = state.testFlow;
    if (loc && ['cultist', 'tablet', 'elder_thing'].indexOf(String(payload.token)) >= 0) {
      if (ccHasHorror(loc)) {
        E.helpers.takeHorror(state, inv, 1);
        logAdd(state, '谢幕：' + inv.name + ' 因符号标记受到1点恐惧。');
      } else {
        ccLocHorror(state, loc.id, 1);
        logAdd(state, '谢幕：' + loc.name + ' 因符号标记放置1点恐惧。');
      }
    }
    const investigated = !!(flow && flow.opts && flow.opts.investigate);
    if (investigated && inv.location === '03055') {
      inv.discard = (inv.discard || []).concat(inv.hand || []);
      inv.hand = [];
      logAdd(state, '演员休息室：技能检定结束后弃掉全部手牌。');
    }
    if (investigated && inv.location === '03057' && payload.success && Number(payload.successBy) >= 2) {
      E.helpers.takeHorror(state, inv, 1);
      logAdd(state, '排练厅：调查成功且超过难度至少2点，受到1点恐惧。');
    }
  };

  cc.hooks.enterLocation = function (state, payload) {
    if (!payload || !payload.inv) return;
    const inv = payload.inv;
    const to = payload.location;
    const from = payload.from;
    if (!to) return;
    if (to.id === '03050' && !to.ccDoorwaysDone) ccPlaceDoorways(state, true, state.rng);
    if (to.id === '03052' && !to.ccDoorwaysDone) ccPlaceDoorways(state, false, state.rng);
    if (to.id === '03058') ccTriggerTrapRoom(state, to, inv);
    if (from && from.id === '03051' && to.id === '03049') {
      E.helpers.takeDamage(state, inv, 2);
      logAdd(state, '楼座：从楼座移动到剧院后受到2点伤害。');
    }
    if (from && ccHasHorror(from) && from.ccHazard === 'b') {
      E.helpers.runTestThen(state, 'agi', 4, state.rng, { inv: inv, label: '淤泥' }, (ok) => {
        if (!ok) {
          E.helpers.takeHorror(state, inv, 1);
          E.helpers.takeDamage(state, inv, 1);
          logAdd(state, '淤泥：' + inv.name + ' 受到1点恐惧和1点伤害。');
        }
      });
    }
    if (from && (Number(from.ccSpirit) || 0) > 0) {
      state.pendingChoice = {
        id: 'ccHauntLeave', inv: inv.id, invName: inv.name,
        title: '恶灵作祟', text: '你离开附属地点：受到1点恐惧，或失去1个行动。',
        options: [{ key: 'horror', label: '受到1点恐惧' }, { key: 'action', label: '失去1个行动' }],
        data: { card: 'ccHaunt' }
      };
    }
    if (ccHasHorror(to) && to.ccHazard === 'a'
      && !(to.ccHazardRound != null && Number(to.ccHazardRound) === Number(state.round))) {
      to.ccHazardRound = state.round;
      E.helpers.runTestThen(state, 'agi', 3, state.rng, { inv: inv, label: '火焰' }, (ok) => {
        if (!ok) {
          E.helpers.takeDamage(state, inv, 1);
          logAdd(state, '火焰：' + inv.name + ' 受到1点伤害。');
        }
      });
    }
  };

  cc.hooks.preMove = function (state, inv, from, to) {
    if (!from || !ccHasHorror(from) || from.ccHazard !== 'c') return;
    if (from.ccHazardRound != null && Number(from.ccHazardRound) === Number(state.round)) {
      delete from.preMoveTest;
      return;
    }
    from.preMoveTest = { stat: 'agi', difficulty: 2, damage: 1 };
  };

  cc.hooks.playerTurnEnd = function (state, payload) {
    const inv = payload && payload.inv;
    if (!inv || inv.defeated) return;
    const loc = state.locations[inv.location];
    if (!loc || !ccHasHorror(loc) || loc.ccHazard !== 'a'
      || (loc.ccHazardRound != null && Number(loc.ccHazardRound) === Number(state.round))) return;
    loc.ccHazardRound = state.round;
    E.helpers.runTestThen(state, 'agi', 3, state.rng, { inv: inv, label: '火焰' }, (ok) => {
      if (!ok) {
        E.helpers.takeDamage(state, inv, 1);
        logAdd(state, '火焰：' + inv.name + ' 受到1点伤害。');
      }
    });
  };

  cc.hooks.roundEnd = function (state) {
    const withHorror = Object.keys(state.locations).filter((id) => {
      const loc = state.locations[id];
      return loc && loc.inPlay !== false && ccHasHorror(loc);
    });
    const snapshot = withHorror.slice();
    const add = [];
    if (state.act && state.act.cardId === '03048') snapshot.forEach((id) => {
      const loc = state.locations[id];
      (loc.links || []).forEach((next) => {
        const n = state.locations[next];
        if (!n || n.inPlay === false || ccHasHorror(n) || add.indexOf(n.id) >= 0) return;
        add.push(n.id);
      });
    });
    add.forEach((id) => {
      ccLocHorror(state, id, 1);
      state.locations[id].ccHazard = String(state.flags.ccVariant || state.act.cardId || '03047a').slice(-1);
      logAdd(state, '谢幕：' + state.locations[id].name + ' 因连接带恐惧地点放置1点恐惧。');
    });
    Object.keys(state.locations).forEach((id) => { state.locations[id].ccHazardRound = 0; });
    (state.players || []).forEach((p) => {
      p.threats = (p.threats || []).filter((t) => !(t && String(t.cardId || '') === '01165'));
      if (!(p.threats || []).some((t) => t && t.noAssetsEvents)) p.noPlay = false;
      const loc = state.locations[p.location];
      if (loc && loc.id === '03052') {
        let effective = (p.hand || []).reduce((n, id) => n + ((E.CARDS[id] || {}).hidden ? 3 : 1), 0);
        while (effective > 8 && (p.hand || []).length) {
          const dropped = p.hand.shift();
          p.discard = (p.discard || []).concat([dropped]);
          effective = (p.hand || []).reduce((n, id) => n + ((E.CARDS[id] || {}).hidden ? 3 : 1), 0);
          logAdd(state, '后台：' + p.name + ' 手牌超上限，弃掉 ' + ((E.CARDS[dropped] || {}).name || dropped) + '。');
        }
      }
    });
    (state.enemies || []).forEach((e) => {
      if (e.ccEdictBonus && Number(state.flags.ccEdictRound) === Number(state.round)) {
        e.fight = Math.max(0, (Number(e.fight) || 0) - (Number(e.ccEdictBonus) || 0));
        e.ccEdictBonus = 0;
        e.ccEdictBuff = false;
      }
    });
  };

  cc.hooks.choiceResolved = function (state, ctx) {
    if (!ctx || !ctx.data) return;
    if (ctx.data.card === 'ccStarRise') {
      const inv = (state.players || []).find((p) => p.id === ctx.inv) || state.inv;
      state.pendingChoice = null;
      if (ctx.choice === 'doom') {
        E.helpers.addDoom(state, 1);
        logAdd(state, '黑星升起：在议程上放置1个毁灭。');
      } else {
        E.helpers.takeHorror(state, inv, Number(ctx.data.by) || 1);
        logAdd(state, '黑星升起：受到 ' + (Number(ctx.data.by) || 1) + ' 点恐惧。');
      }
      return;
    }
    if (ctx.data.card === 'ccHaunt') {
      const inv = (state.players || []).find((p) => p.id === ctx.inv) || state.inv;
      state.pendingChoice = null;
      if (ctx.choice === 'horror') {
        E.helpers.takeHorror(state, inv, 1);
        logAdd(state, '恶灵作祟：' + inv.name + ' 受到1点恐惧。');
      } else {
        inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
        logAdd(state, '恶灵作祟：' + inv.name + ' 失去1个行动。');
      }
    }
  };

  cc.hooks.setup = function (state) {
    state.flags = state.flags || {};
    state.flags.ccSetAside = CC_PRIVATE.slice();
    state.flags.ccManDefeats = 0;
    state.flags.ccVariant = null;
    state.flags.ccAct2Configured = false;
    state.flags.ccAct2BackDone = false;
    state.locations['03049'].revealed = true;
    state.locations['03050'].revealed = false;
    state.locations['03051'].revealed = false;
    state.locations['03052'].revealed = false;
    (state.players || []).forEach((p) => {
      p.location = '03049';
      if (/洛拉|萝拉|Lola/i.test(String(p.name || '')) || String(p.cardId || '') === '90087') {
        p.location = '03052';
        logAdd(state, '洛拉·海耶斯从后台开始。');
      }
    });
    logAdd(state, '谢幕 setup：剧院、前厅、楼座、后台入场；6 处私密地点放在一边。');
  };

  cc.onAllDefeated = function (state) {
    const lead = (state.players || [])[0];
    state.flags.ccStrangerOnToYou = true;
    state.flags.ccLeadWeakness = 'The Man in the Pallid Mask';
    state.flags.ccStrangerTally = Number(state.flags.ccManDefeats) || 0;
    state.flags.ccNoEpilogue = true;
    if (lead) {
      lead.flags = lead.flags || {};
      lead.flags.ccWeakness = 'The Man in the Pallid Mask';
    }
    E.helpers.endGame(state, 'lose', '全体调查员被击败：你们没能走出剧院，苍白面具下的男子仍在暗处。');
  };

  /* 遭遇效果：Evil Portents */
  E.registerEncounterEffect('ccStarRise', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'int', 4, rng || state.rng, { inv: inv }, (success) => {
      if (success) return;
      const by = Math.max(1, Number(state.lastTest && state.lastTest.by) || 1);
      state.pendingChoice = {
        id: 'ccStarRise', inv: inv.id, invName: inv.name,
        title: '黑星升起', text: '失败 ' + by + ' 点：在议程上放置1个毁灭，或承受 ' + by + ' 点恐惧？',
        options: [{ key: 'doom', label: '议程放1个毁灭' }, { key: 'horror', label: '承受 ' + by + ' 点恐惧' }],
        data: { card: 'ccStarRise', by: by }
      };
    });
  });

  E.registerEncounterEffect('ccSpires', function (state, card, rng, inv) {
    const loc = state.locations[inv.location];
    if (!loc) return;
    loc.ccSpire = (Number(loc.ccSpire) || 0) + 1;
    loc.doom = (Number(loc.doom) || 0) + 2;
    state.encounterAttachments = state.encounterAttachments || [];
    state.encounterAttachments.push({ cardId: '03091', name: '卡尔克萨尖柱', location: loc.id });
    logAdd(state, '卡尔克萨尖柱附属于' + loc.name + '，并放置2个毁灭。');
  });

  E.registerEncounterEffect('ccTwisted', function (state, card, rng, inv) {
    const total = ccTotalDoom(state);
    if (total <= 0) {
      state.flags.ccTwistedSurge = true;
      logAdd(state, '邪念扭曲：场上没有毁灭，获得涌动。');
      return;
    }
    E.helpers.runTestThen(state, 'will', total, rng || state.rng, { inv: inv }, (success) => {
      if (!success) {
        E.runOps(state, inv, [{ discardHand: 2, random: true }]);
        logAdd(state, '邪念扭曲：随机弃掉2张手牌。');
      }
    });
  });

  /* 遭遇效果：Delusions / hidden whispers */
  function ccDrawHidden(state, card, inv) {
    const id = card.cardId || card.id;
    inv.hand = inv.hand || [];
    inv.hand.push(id);
    logAdd(state, card.name + ' 被秘密加入 ' + inv.name + ' 的手牌。');
  }
  E.registerEncounterEffect('ccDismay', (state, card, rng, inv) => ccDrawHidden(state, card, inv));
  E.registerEncounterEffect('ccDread', (state, card, rng, inv) => ccDrawHidden(state, card, inv));
  E.registerEncounterEffect('ccAnxiety', (state, card, rng, inv) => ccDrawHidden(state, card, inv));
  E.registerEncounterEffect('ccDoubt', (state, card, rng, inv) => ccDrawHidden(state, card, inv));

  E.registerEncounterEffect('ccDescent', function (state, card, rng, inv) {
    if ((Number(inv.horror) || 0) >= 3) {
      inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
      logAdd(state, '深陷疯狂：' + inv.name + ' 失去1个行动。');
    }
  });

  /* 遭遇效果：Hauntings */
  E.registerEncounterEffect('ccHaunt', function (state, card, rng, inv) {
    const loc = state.locations[inv.location];
    if (!loc) return;
    loc.ccSpirit = (Number(loc.ccSpirit) || 0) + 1;
    logAdd(state, '恶灵作祟附属于' + loc.name + '。');
  });

  /* 遭遇效果：Cult of the Yellow Sign */
  E.registerEncounterEffect('ccFanaticSpawn', function (state, card, rng, inv) {
    let best = inv.location;
    let bestN = -1;
    Object.keys(state.locations).forEach((id) => {
      const loc = state.locations[id];
      if (loc.inPlay === false || !loc.revealed) return;
      const n = Number(loc.clues) || 0;
      if (n > bestN) { bestN = n; best = id; }
    });
    const e = E.helpers.spawnEnemy(state, 'ccFanatic', best);
    if (e) logAdd(state, '狂徒生成在' + state.locations[best].name + '。');
  });

  E.registerEncounterEffect('ccEdict', function (state, card, rng, inv) {
    const cultists = (state.enemies || []).filter((e) => e.cultist && (Number(e.health) || 0) > 0);
    let moved = 0;
    cultists.forEach((e) => {
      const loc = state.locations[e.location];
      if (loc && (Number(loc.clues) || 0) > 0) {
        loc.clues -= 1;
        e.clues = (Number(e.clues) || 0) + 1;
        moved += 1;
      }
    });
    if (!moved) {
      state.flags.ccEdictSurge = true;
      logAdd(state, '王之法令：没有线索被移动，获得涌动。');
      return;
    }
    cultists.forEach((e) => {
      const bonus = (Number(e.clues) || 0) + (Number(e.doom) || 0);
      e.fight = (Number(e.fight) || 0) + bonus;
      e.ccEdictBonus = bonus;
      e.ccEdictBuff = true;
    });
    state.flags.ccEdictRound = Number(state.round) || 1;
    logAdd(state, '王之法令：移动 ' + moved + ' 个线索，异教徒直到轮末获得战斗加值。');
  });

  /* 遭遇效果：Striking Fear */
  E.registerEncounterEffect('ccFrozen', function (state, card, rng, inv) {
    inv.threats = inv.threats || [];
    inv.threats.push({
      key: 'ccFrozen', cardId: '01164', name: '呆若木鸡', type: 'test',
      testStat: 'will', testDifficulty: 3, cost: 1, discardOnResolve: true,
      failLoseAction: true, extraActionFirst: true,
      text: '每轮第一次移动、攻击或躲避须额外支付1个行动；回合末意志3成功弃掉。'
    });
    logAdd(state, '呆若木鸡进入 ' + inv.name + ' 的威胁区域。');
  });

  E.registerEncounterEffect('ccDissonant', function (state, card, rng, inv) {
    inv.threats = inv.threats || [];
    inv.threats.push({
      key: 'ccDissonant', cardId: '01165', name: '刺耳之声', type: 'roundEndDiscard',
      noAssetsEvents: true, text: '不能打出支援或事件；轮末弃掉。'
    });
    logAdd(state, '刺耳之声进入 ' + inv.name + ' 的威胁区域。');
  });

  E.registerEncounterEffect('ccPoltergeistParley', function () {});

  /* ---------------- 03061 最后的王者 The Last King ---------------- */

  const LK_LOCS = ['03070', '03071', '03072', '03073', '03074', '03075'];
  const LK_GUESTS = [
    { key: 'lkConstance', name: '康斯坦丝·杜梅因', stat: 'int', diff: 3, cost: 1, story: '03065', enemy: 'lkConstanceE', card: '03065b', gate: null },
    { key: 'lkJordan', name: '乔丹·佩里', stat: 'int', diff: 2, cost: 1, story: '03066', enemy: 'lkJordanE', card: '03066b', gate: 'resources10' },
    { key: 'lkHaruko', name: '石丸春子', stat: 'will', diff: 2, cost: 1, story: '03067', enemy: 'lkHarukoE', card: '03067b', gate: 'hand6' },
    { key: 'lkSebastien', name: '塞巴斯蒂安·莫罗', stat: 'will', diff: 3, cost: 1, story: '03068', enemy: 'lkSebastienE', card: '03068b', gate: null },
    { key: 'lkAshleigh', name: '阿什莉·克拉克', stat: null, diff: 0, cost: 2, story: '03069', enemy: 'lkAshleighE', card: '03069b', gate: null }
  ];
  const LK_SICKENING = ['03065', '03066', '03067', '03068', '03069'];

  function lkShuffle(list, rng) {
    const r = rng || Math.random;
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const tmp = list[i]; list[i] = list[j]; list[j] = tmp;
    }
    return list;
  }

  function lkLiving(state) {
    return E.helpers.livingPlayers(state).filter((p) => p && !p.defeated && !p.resigned);
  }

  function lkPossessed(state) {
    return (state.enemies || []).filter((e) => e && Number(e.health) > 0
      && (/附身|Possessed/.test(String(e.traits || ''))));
  }

  function lkDianaAt(state, locId) {
    return (state.enemies || []).some((e) => e && e.key === 'lkDianne'
      && Number(e.health) > 0 && e.location === locId);
  }

  function lkClueBonus(state) {
    return Math.floor((Number(state.act && state.act.clues) || 0) / 2);
  }

  function lkResetChaosSymbols(state) {
    state.chaos = (state.chaos || []).filter((t) => ['cultist', 'tablet', 'elder_thing'].indexOf(t) < 0);
    state.chaos.push('cultist', 'tablet', 'elder_thing');
    logAdd(state, '混沌袋：移除所有信徒、石碑、古神标记，然后各加入 1 个。');
  }

  function lkApplyResolution(state, key) {
    state.flags = state.flags || {};
    state.flags.lkResolution = key;
    state.xpAwardOverride = lkClueBonus(state);
    if (key === 'R2' || key === 'R3') lkResetChaosSymbols(state);
    if (key === 'R3') {
      state.flags.lkForgotten = true;
      logAdd(state, 'R3：你们忘记了那晚与宾客的会谈内容。');
    }
    if (key === 'R2') state.flags.lkDefeated = true;
    if (key === 'R1') state.flags.lkEscaped = true;
  }

  function lkMoveCluesToAct(state, inv) {
    const n = Math.max(0, Number(inv && inv.clues) || 0);
    if (!n) return;
    state.act.clues = (Number(state.act.clues) || 0) + n;
    inv.clues = 0;
    logAdd(state, inv.name + ' 的 ' + n + ' 个线索被放到幕牌上。');
  }

  E.defineScenario({
    key: 'oa_03061', scenarioId: '03061',
    chapter: 'The Path to Carcosa · 第二章',
    campaign: 'The Path to Carcosa',
    name: '最后的王者', subtitle: 'The Last King',
    order: 30002, next: 'oa_03120', xp: 0, xpOnLose: true,
    start: '03070', startLabel: '进入杜梅因宅邸',
    canResign: true, resignAt: ['03070'], resignMark: true,
    intro: '你们受邀来到康斯坦丝·杜梅因的宅邸参加《黄衣之王》的庆功宴。宾客们举止优雅，但这座房子正在慢慢露出它的真相。',
    how: '官方流程：门厅出发；五名旁人随机放入除门厅外的五个地点，每人带 1+调查员人数的线索。访谈拿空线索只记录“会谈”，不会立刻变成敌人。议程 1 推进时戴安娜出现在线索最少的旁人处；议程 2 达到阈值时改为移除全部毁灭并随机结算一张“令人作呕的现实”，该旁人翻成敌人。五张现实全部结算后，下一次议程 2 阈值才进入 R3。',
    map: '03070>03071,03072,03073;03071>03070,03075;03072>03070,03074;03073>03070,03074;03075>03071,03074;03074>03072,03073,03075',
    locations: {
      '03070': {
        name: '门厅', clues: 1, shroud: 2, revealed: true,
        links: ['03071', '03072', '03073'],
        text: '[行动]：撤退。若每位未被击败的调查员都已撤退，进入“如果未达成任何结局”。',
        flavor: '大门虚掩着，门外是湿冷的秋夜。'
      },
      '03071': {
        name: '舞厅', clues: 0, shroud: 4, revealed: true,
        links: ['03070', '03075'],
        text: '[反应] 你在舞厅执行谈判行动后：获得 2 资源（团队每阶段一次）。',
        flavor: '留声机还在转，舞池里却一个人也没有。'
      },
      '03072': {
        name: '客厅', clues: 0, shroud: 3, revealed: true,
        links: ['03070', '03074'],
        text: '[反应] 你在客厅执行谈判行动后：抽 1 张卡（团队每阶段一次）。',
        flavor: '壁炉里的火早就熄了，沙发上还留着体温。'
      },
      '03073': {
        name: '画廊', clues: 0, shroud: 1, revealed: true,
        links: ['03070', '03074'],
        text: '强制 - 你在画廊结束回合后：意志(2)。若失败，把你的 1 个线索放到画廊。',
        flavor: '每一幅画都像在从画框里看你。'
      },
      '03074': {
        name: '庭院', clues: 0, shroud: 5, revealed: true,
        links: ['03072', '03073', '03075'],
        text: '强制 - 你进入庭院后：弃掉遭遇牌库顶 1 张。若是敌人，抽取它。',
        flavor: '草丛湿冷，黑暗里有什么东西在动。'
      },
      '03075': {
        name: '餐厅', clues: 0, shroud: 2, revealed: true,
        links: ['03071', '03074'],
        text: '[行动]：治愈 1 恐惧，然后揭示一个随机混沌标记。若为骷髅或自动失败，受到 1 恐惧并在餐厅放置 1 毁灭。',
        ability: {
          label: '行动：治愈 1 恐惧，然后揭示随机标记',
          cost: 1,
          use(state, inv) {
            inv.horror = Math.max(0, (Number(inv.horror) || 0) - 1);
            const token = E.helpers.pickToken(state, state.rng || Math.random);
            logAdd(state, inv.name + ' 在餐厅治愈 1 恐惧，揭示 ' + E.helpers.tokenText(token) + '。');
            if (token === 'skull' || token === 'auto' || token === 'auto_fail') {
              E.helpers.takeHorror(state, inv, 1);
              const loc = state.locations['03075'];
              loc.doom = (Number(loc.doom) || 0) + 1;
              logAdd(state, '餐厅：骷髅/自动失败，受到 1 恐惧并放置 1 毁灭。');
            }
            return { text: '餐厅的残羹冷炙让你反胃。' };
          }
        }
      }
    },
    setup: [],
    enemies: {
      lkConstanceE: {
        card: '03065b', name: '康斯坦丝·杜梅因', fight: 4, evade: 1, health: 6, damage: 2, horror: 0,
        hunter: true, elite: true, traits: '怪物. 附身. 精英',
        text: '猎手。精英。横置时 +3 战斗。'
      },
      lkJordanE: {
        card: '03066b', name: '乔丹·佩里', fight: 2, evade: 2, health: 8, damage: 1, horror: 1,
        hunter: true, elite: true, traits: '怪物. 附身. 精英',
        text: '猎手。精英。敌军阶段开始时治愈 1 伤害。'
      },
      lkHarukoE: {
        card: '03067b', name: '石丸春子', fight: 6, evade: 3, health: 4, damage: 1, horror: 1,
        hunter: true, elite: true, traits: '怪物. 附身. 精英',
        text: '猎手。精英。受到非攻击效果伤害后，抽取遭遇牌库顶 1 张。'
      },
      lkSebastienE: {
        card: '03068b', name: '塞巴斯蒂安·莫罗', fight: 3, evade: 3, health: 5, damage: 2, horror: 2,
        hunter: true, retaliate: true, elite: true, traits: '怪物. 附身. 精英',
        text: '猎手。反击。精英。塞巴斯蒂安的攻击不能被取消。'
      },
      lkAshleighE: {
        card: '03069b', name: '阿什莉·克拉克', fight: 2, evade: 4, health: 5, damage: 0, horror: 2,
        hunter: true, elite: true, traits: '怪物. 附身. 精英',
        text: '猎手。精英。补给阶段开始时，其所在地点的每位调查员不抽卡。'
      },
      lkDianne: {
        card: '03081', name: '黛安娜·迪瓦恩', fight: 2, evade: 2, health: 3, damage: 0, horror: 0,
        aloof: true, elite: true, traits: '类人. 异教徒. 精英',
        text: '冷漠。精英。其所在地点的调查员不能发现或控制线索。敌军阶段开始时，移动到线索最少的旁人所在地点。'
      },
      lkSeer: {
        card: '03095', name: '征兆先知', fight: 3, evade: 1, health: 4, damage: 1, horror: 0,
        traits: '类人. 附身',
        text: '强制 - 征兆先知与你交战后：你受到 1 伤害，并对它造成 1 伤害。'
      },
      lkPuppet: {
        card: '03096', name: '哈斯塔的傀儡', fight: 2, evade: 3, health: 2, damage: 1, horror: 1,
        traits: '类人. 附身',
        text: '强制 - 哈斯塔的傀儡与你交战后：你受到 1 恐惧，或它直到调查阶段结束获得 +3 战斗。'
      },
      lkRoach: {
        card: '03103', name: '蟑螂群', fight: -2, evade: 3, health: 2, damage: 1, horror: 0,
        traits: '生物',
        text: 'X 为蟑螂群所在地点的隐蔽值。'
      }
    },
    agenda: [
      {
        id: '03062', doom: 3,
        onAdvance: [{ log: '礼节性迟到：黛安娜·迪瓦恩来到现场。' }]
      },
      {
        id: '03063', doom: 3, resolution: 'R3',
        text: '强制 - 当本议程因达到毁灭阈值而将要推进时，改为移除场上所有毁灭，并随机结算一张“令人作呕的现实”。若其下没有牌，才推进到 2b。'
      }
    ],
    act: [
      {
        id: '03064', clues: 0, autoAdvance: false,
        text: '目标：尽可能找出线索，然后从门厅逃出。强制 - 当一名调查员被击败或撤退时，把他所有的线索放到本幕上。'
      }
    ],
    encounters: [
      { id: '03082#1', cardId: '03082', name: '正式晚宴', type: 'treachery', traits: '恐怖', effect: 'lkFineDining', peril: true, quantity: 2 },
      { id: '03083#1', cardId: '03083', name: '难缠的客人', type: 'treachery', traits: '险境', effect: 'lkToughCrowd', quantity: 2 },
      { id: '03095#1', cardId: '03095', name: '征兆先知', type: 'enemy', enemy: 'lkSeer', traits: '类人. 附身', quantity: 2 },
      { id: '03096#1', cardId: '03096', name: '哈斯塔的傀儡', type: 'enemy', enemy: 'lkPuppet', traits: '类人. 附身', quantity: 2 },
      { id: '03097#1', cardId: '03097', name: '黄衣之王的舞蹈', type: 'treachery', traits: '契约', effect: 'lkDance', quantity: 2 },
      { id: '03101#1', cardId: '03101', name: '黏液与污物', type: 'treachery', traits: '险境', effect: 'lkOoze', quantity: 2 },
      { id: '03102#1', cardId: '03102', name: '腐蚀', type: 'treachery', traits: '险境', effect: 'lkCorrosion', quantity: 2 },
      { id: '03103#1', cardId: '03103', name: '蟑螂群', type: 'enemy', enemy: 'lkRoach', traits: '生物', quantity: 2 },
      { id: '03104#1', cardId: '03104', name: '被印记标记', type: 'treachery', traits: '契约', effect: 'lkMarked', peril: true, quantity: 2 },
      { id: '03105#1', cardId: '03105', name: '苍白面具在召唤', type: 'treachery', traits: '征兆. 契约', effect: 'lkPaleMask', quantity: 1 },
      { id: '01166#1', cardId: '01166', name: '远古邪恶', type: 'treachery', traits: '征兆', effect: 'lkAncientEvils', quantity: 3 }
    ],
    resolutions: {
      R1: {
        label: 'R1 · 带着情报离开', result: 'win', advance: true,
        text: '你们从门厅离开宅邸。至少一名调查员撤退，且没有达成其他结局。记录 VIPs Interviewed 与 VIPs Slain，再进入 Interlude I。',
        flags: { lkEscaped: true },
        apply: (state) => lkApplyResolution(state, 'R1')
      },
      R2: {
        label: 'R2 · 全员被击败', result: 'lose', advance: true,
        text: '你们在宅邸中醒来，宾客已经不见。仍记录 VIPs Interviewed 与 VIPs Slain，获得经验，移除并重置混沌袋符号，跳过 Interlude I 直接进入第三章。',
        apply: (state) => lkApplyResolution(state, 'R2')
      },
      R3: {
        label: 'R3 · 忘记那晚', result: 'resign', advance: true,
        text: '数日后你们只记得一场愉快的宴会。记录 VIPs Interviewed 后划掉，记录 VIPs Slain，获得经验，重置混沌袋符号，跳过 Interlude I 直接进入第三章。',
        apply: (state) => lkApplyResolution(state, 'R3')
      }
    },
    winText: '你们从门厅离开宅邸，身后传来酒杯碎裂的声音。',
    loseText: '宅邸里的灯光一盏盏熄灭，你们没能再走出门厅。',
    tokenRules: {
      skull: () => 0,
      cultist: (state) => (lkIsHard(state) ? -3 : -2),
      tablet: () => -4,
      elder_thing: (state, inv) => {
        const loc = inv && state.locations[inv.location];
        return -(Number(loc ? E.helpers.effectiveLocationShroud(state, inv, loc) : 0) || 0);
      }
    },
    revealAnotherToken: (state, token) => token === 'skull',
    campaignFlags: ['lkInterviewed', 'lkSlain', 'lkEscaped', 'lkConstanceSlain', 'lkJordanSlain', 'lkHarukoSlain', 'lkSebastienSlain', 'lkAshleighSlain']
  });

  const lk = E.SCENARIOS.oa_03061;
  lk.xpOnLose = true;
  lk.tokenRules = {
    skull: () => 0,
    cultist: (state) => (lkIsHard(state) ? -3 : -2),
    tablet: () => -4,
    elder_thing: (state, inv) => {
      const loc = inv && state.locations[inv.location];
      return -(Number(loc ? E.helpers.effectiveLocationShroud(state, inv, loc) : 0) || 0);
    }
  };
  lk.revealAnotherToken = (state, token) => token === 'skull';

  function lkIsHard(state) {
    return state && (state.difficulty === 'hard' || state.difficulty === 'expert');
  }

  function lkGuestByStory(code) {
    return LK_GUESTS.find((g) => g.story === code) || null;
  }

  function lkGuestAt(state, locId) {
    const loc = state.locations[locId];
    return loc && loc.bystander ? loc.bystander : null;
  }

  function lkRecordInterview(state, guest) {
    state.flags = state.flags || {};
    state.flags.lkInterviewed = state.flags.lkInterviewed || [];
    if (state.flags.lkInterviewed.indexOf(guest.name) < 0) state.flags.lkInterviewed.push(guest.name);
    state.flags['lkTalked_' + guest.key] = true;
    logAdd(state, '记住：与 ' + guest.name + ' 进行过会谈。');
  }

  function lkInterviewGuest(state, loc, guest) {
    if (!guest) return;
    lkRecordInterview(state, guest);
    logAdd(state, guest.name + ' 的线索被拿空：翻到访谈故事面，随后翻回旁人面；她不会因此变成敌人。');
  }

  function lkTakeGuestClue(state, inv, loc, guest) {
    if (!guest || !loc || Number(loc.clues) <= 0) return 0;
    if (lkDianaAt(state, loc.id)) {
      logAdd(state, '黛安娜在' + loc.name + '：调查员不能发现或控制这里的线索。');
      return 0;
    }
    loc.clues = Math.max(0, (Number(loc.clues) || 0) - 1);
    if (guest.clues != null) guest.clues = Math.max(0, Number(guest.clues) - 1);
    E.helpers.gainClues(state, inv, 1, loc);
    logAdd(state, inv.name + ' 从 ' + guest.name + ' 处控制 1 个线索。');
    if (Number(loc.clues) <= 0) lkInterviewGuest(state, loc, guest);
    return 1;
  }

  function lkParleyReward(state, inv, loc) {
    if (!loc || (loc.id !== '03071' && loc.id !== '03072')) return;
    state.flags = state.flags || {};
    const key = 'lkParleyReward_' + loc.id + '_' + state.round + '_' + state.phase;
    if (state.flags[key]) return;
    state.flags[key] = true;
    if (loc.id === '03071') {
      inv.resources = (Number(inv.resources) || 0) + 2;
      logAdd(state, '舞厅：谈判后获得 2 资源。');
    } else {
      E.helpers.drawCards(state, inv, 1);
      logAdd(state, '客厅：谈判后抽 1 张卡。');
    }
  }

  function lkGuestAbility(guest) {
    const statName = { int: '智力', will: '意志', agi: '敏捷' }[guest.stat] || '';
    return {
      label: '谈判：' + guest.name + (guest.stat ? '（' + statName + ' ' + guest.diff + '）' : '（' + guest.cost + ' 行动，无检定）'),
      cost: guest.cost,
      parley: true,
      testStat: guest.stat,
      testDiff: guest.diff,
      can(state, inv, loc) {
        if (!loc || !loc.bystander || loc.bystander.key !== guest.key) return '这里已经没有可谈判的旁人';
        if (Number(loc.clues) <= 0) return guest.name + ' 身上没有线索了';
        if (lkDianaAt(state, loc.id)) return '黛安娜在这里，不能控制线索';
        if (guest.gate === 'resources10' && (Number(inv.resources) || 0) < 10) return '需要至少 10 资源';
        if (guest.gate === 'hand6' && (inv.hand || []).length < 6) return '需要至少 6 张手牌';
        return null;
      },
      use(state, inv, loc) {
        const here = state.locations[inv.location];
        if (!here || !here.bystander || here.bystander.key !== guest.key) return { ok: false, msg: '这里没有可谈判的旁人' };
        lkParleyReward(state, inv, here);
        const take = () => {
          const n = lkTakeGuestClue(state, inv, here, here.bystander || guest);
          return { text: n ? ('你从' + guest.name + '处得到 1 个线索。') : (guest.name + '没有更多线索。') };
        };
        if (!guest.stat) return take();
        return E.helpers.runTestThen(state, guest.stat, guest.diff, state.rng || Math.random, { inv: inv, label: '与' + guest.name + '谈判' }, (ok) => {
          if (!ok) {
            logAdd(state, guest.name + ' 没有回答你的问题，谈判失败。');
            return { text: guest.name + '拒绝回答。' };
          }
          return take();
        });
      }
    };
  }

  function lkBuildGuestAbilities(state) {
    const sc = E.SCENARIOS.oa_03061;
    sc.locationAbilities = sc.locationAbilities || {};
    Object.keys(sc.locationAbilities).forEach((id) => {
      if (id !== '03075') delete sc.locationAbilities[id];
    });
  }

  lk.locationAbilitiesFor = (state, loc, inv) => {
    const list = [];
    if (!loc) return list;
    const base = lk.locationAbilities && lk.locationAbilities[loc.id];
    if (base) list.push(base);
    if (loc.bystander) list.push(lkGuestAbility(loc.bystander));
    return list;
  };

  function lkRemoveAllDoom(state) {
    if (state.agenda) state.agenda.doom = 0;
    Object.keys(state.locations || {}).forEach((id) => {
      if (state.locations[id]) state.locations[id].doom = 0;
    });
    (state.enemies || []).forEach((e) => { if (e) e.doom = 0; });
    logAdd(state, '移除场上所有毁灭标记。');
  }

  function lkResolveSickening(state, code) {
    const guest = (state.lkGuests || []).find((g) => g && g.story === code) || lkGuestByStory(code);
    if (!guest || !guest.location) return false;
    const loc = state.locations[guest.location];
    if (!loc || !loc.bystander || loc.bystander.key !== guest.key) return false;
    const clues = Number(loc.clues) || 0;
    loc.bystander = null;
    guest.clues = 0;
    lkLiving(state).forEach((p) => {
      if (p.location === loc.id) {
        E.helpers.takeHorror(state, p, 1);
        logAdd(state, '令人作呕的现实：' + p.name + ' 在' + loc.name + '受到 1 恐惧。');
      }
    });
    E.helpers.spawnEnemy(state, guest.enemy, loc.id);
    state.flags = state.flags || {};
    state.flags.lkTransformed = (Number(state.flags.lkTransformed) || 0) + 1;
    state.flags['lkSlain_' + guest.key] = false;
    logAdd(state, '令人作呕的现实：' + guest.name + ' 身上的 ' + clues + ' 个线索留在此地，她翻面成为敌人。');
    return true;
  }

  function lkResolveRandomSickening(state) {
    if (!state.lkSickening) state.lkSickening = LK_SICKENING.slice();
    while (state.lkSickening.length) {
      const r = state.rng || Math.random;
      const ix = Math.floor(r() * state.lkSickening.length);
      const code = state.lkSickening.splice(ix, 1)[0];
      if (lkResolveSickening(state, code)) return true;
    }
    return false;
  }

  function lkShuffleEncounterDiscard(state) {
    const ec = state.encounter || {};
    if (!ec.discard || !ec.discard.length) return;
    ec.deck = (ec.deck || []).concat(ec.discard.splice(0));
    lkShuffle(ec.deck, state.rng || Math.random);
    logAdd(state, '遭遇弃牌堆洗回遭遇牌库。');
  }

  lk.hooks = lk.hooks || {};

  lk.hooks.setup = (state) => {
    state.flags = state.flags || {};
    const r = state.rng || Math.random;
    const per = 1 + Math.max(1, lkLiving(state).length);
    state.lkGuests = [];
    state.lkSickening = LK_SICKENING.slice();
    state.flags.lkInterviewed = [];
    state.flags.lkSlain = [];
    state.flags.lkTransformed = 0;
    state.flags.lkResolution = null;
    state.flags.lkForgotten = false;
    state.flags.lkOoze = 0;
    state.flags.lkToughCrowd = 0;
    LK_LOCS.forEach((id) => {
      const loc = state.locations[id];
      if (!loc) return;
      loc.inPlay = true;
      loc.revealed = true;
      loc.bystander = null;
      loc.doom = 0;
      if (id !== '03070') loc.clues = 0;
    });
    state.locations['03070'].clues = 1;
    const targets = LK_LOCS.filter((id) => id !== '03070');
    const pool = LK_GUESTS.slice();
    targets.forEach((locId) => {
      const ix = Math.floor(r() * pool.length);
      const guest = pool.splice(ix, 1)[0];
      if (!guest) return;
      const loc = state.locations[locId];
      loc.clues = per;
      const copy = Object.assign({}, guest, { location: locId, clues: per });
      loc.bystander = copy;
      state.lkGuests.push(copy);
    });
    logAdd(state, '准备：6 个地点全部入场；5 张“令人作呕的现实”放在场景参考卡下。');
    logAdd(state, '旁人随机入场：' + state.lkGuests.map((g) => g.name + '@' + state.locations[g.location].name).join('，'));
    lkBuildGuestAbilities(state);
  };

  lk.hooks.agendaAdvanced = (state, payload) => {
    if (!payload || payload.stage !== 2 || state.flags.lkDianaSpawned) return;
    const candidates = (state.lkGuests || []).filter((g) => {
      const loc = state.locations[g.location];
      return loc && loc.bystander && loc.bystander.key === g.key;
    }).sort((a, b) => (Number(state.locations[a.location].clues) || 0) - (Number(state.locations[b.location].clues) || 0));
    const target = candidates.length ? candidates[0].location : '03070';
    E.helpers.spawnEnemy(state, 'lkDianne', target);
    state.flags.lkDianaSpawned = true;
    logAdd(state, '黛安娜·迪瓦恩出现在' + (state.locations[target] ? state.locations[target].name : target) + '。');
    lkShuffleEncounterDiscard(state);
  };

  lk.agendaDoomGuard = (state) => {
    if (!state.agenda || state.agenda.stage !== 2) {
      E.helpers.advanceAgenda(state);
      return;
    }
    if (!state.lkSickening) state.lkSickening = LK_SICKENING.slice();
    if (!state.lkSickening.length) {
      logAdd(state, '场景参考卡下已没有“令人作呕的现实”：议程 2 推进到 R3。');
      E.helpers.advanceAgenda(state);
      return;
    }
    lkRemoveAllDoom(state);
    const before = state.lkSickening.length;
    const ok = lkResolveRandomSickening(state);
    if (ok) {
      logAdd(state, '可怕的真相：随机结算一张“令人作呕的现实”（剩余 ' + state.lkSickening.length + ' 张）。');
    } else {
      logAdd(state, '“令人作呕的现实”无法结算，跳过。');
    }
    if (!state.lkSickening.length) {
      logAdd(state, '五张“令人作呕的现实”已全部结算；下一次议程 2 达到阈值时才进入 R3。');
    } else if (before === state.lkSickening.length) {
      logAdd(state, '没有可结算的旁人。');
    }
  };

  lk.hooks.enemyDefeated = (state, payload) => {
    const enemy = payload && payload.enemy;
    if (!enemy) return;
    const guest = LK_GUESTS.find((g) => g.enemy === enemy.key);
    if (!guest) return;
    state.flags = state.flags || {};
    state.flags.lkSlain = state.flags.lkSlain || [];
    if (state.flags.lkSlain.indexOf(guest.name) < 0) state.flags.lkSlain.push(guest.name);
    state.flags['lkSlain_' + guest.key] = true;
    state.flags[guest.key + 'Slain'] = true;
    logAdd(state, guest.name + ' 被击败，记入 VIPs Slain。');
  };

  lk.hooks.investigatorDefeated = (state, payload) => {
    if (payload && payload.inv) lkMoveCluesToAct(state, payload.inv);
  };

  lk.hooks.investigatorResigned = (state, payload) => {
    if (payload && payload.inv) lkMoveCluesToAct(state, payload.inv);
  };

  lk.hooks.enemyStatModifiers = (state, payload) => {
    const e = payload && payload.enemy;
    if (!e) return;
    if (e.key === 'lkConstanceE' && e.exhausted) {
      payload.fight = (Number(payload.fight) || 0) + 3;
    }
    if (e.key === 'lkRoach') {
      const loc = state.locations[e.location];
      payload.fight = Number(E.helpers.effectiveLocationShroud(state, state.inv, loc)) || 0;
    }
    if (e.key === 'lkPuppet' && e.lkPuppetFight && state.phase === 'investigation') {
      payload.fight = (Number(payload.fight) || 0) + 3;
    }
  };

  lk.hooks.phaseStarted = (state, payload) => {
    if (payload && payload.phase !== 'investigation') {
      (state.enemies || []).forEach((e) => { if (e) delete e.lkPuppetFight; });
    }
  };

  lk.hooks.enemyPhaseStart = (state) => {
    (state.enemies || []).forEach((e) => {
      if (!e || Number(e.health) <= 0) return;
      if (e.key === 'lkJordanE' && Number(e.health) < Number(e.maxHealth)) {
        e.health = Math.min(Number(e.maxHealth), Number(e.health) + 1);
        logAdd(state, '乔丹·佩里在敌军阶段开始时治愈 1 伤害。');
      }
    });
    const d = (state.enemies || []).find((e) => e && e.key === 'lkDianne' && Number(e.health) > 0);
    if (!d) return;
    const pool = (state.lkGuests || []).filter((g) => {
      const loc = state.locations[g.location];
      return loc && loc.bystander && loc.bystander.key === g.key;
    }).sort((a, b) => (Number(state.locations[a.location].clues) || 0) - (Number(state.locations[b.location].clues) || 0));
    if (!pool.length) return;
    const target = pool[0].location;
    if (d.location === target) return;
    E.helpers.enterEnemyLocation(state, d, target);
    logAdd(state, '黛安娜在敌军阶段开始时移动到' + state.locations[target].name + '（线索最少的旁人处）。');
  };

  lk.hooks.enemySpawned = (state, payload) => {
    const e = payload && payload.enemy;
    if (!e) return;
    if (e.key === 'lkSeer') {
      const targetId = (e.engagedWith && e.engagedWith[0]) || (state.inv && state.inv.id);
      const inv = (state.players || []).find((p) => String(p.id) === String(targetId));
      if (!inv) return;
      E.helpers.takeDamage(state, inv, 1);
      E.helpers.damageEnemy(state, e, 1, { source: 'effect' });
      logAdd(state, '征兆先知交战：' + inv.name + ' 受到 1 伤害，征兆先知受到 1 伤害。');
      return;
    }
    if (e.key === 'lkPuppet') {
      const targetId = (e.engagedWith && e.engagedWith[0]) || (state.inv && state.inv.id);
      const choice = {
        id: 'lkPuppet', inv: targetId, invName: ((state.players || []).find((p) => String(p.id) === String(targetId)) || {}).name || '',
        title: '哈斯塔的傀儡', q: '它与你交战：受到 1 恐惧，还是让它直到调查阶段结束获得 +3 战斗？',
        options: [
          { key: 'horror', label: '受到 1 恐惧' },
          { key: 'fight', label: '它获得 +3 战斗' }
        ],
        data: { enemyId: e.id, resumeMythos: !!state.mythosCtx }
      };
      if (!E.helpers.queueChoice(state, choice)) {
        e.lkPuppetFight = true;
        logAdd(state, '哈斯塔的傀儡：选择窗口被占用，暂按 +3 战斗处理。');
      }
    }
  };

  lk.hooks.enemyDamaged = (state, payload) => {
    const e = payload && payload.enemy;
    if (!e || e.key !== 'lkHarukoE' || payload.source === 'attack') return;
    const inv = payload.inv || state.inv || lkLiving(state)[0];
    if (!inv) return;
    logAdd(state, '石丸春子受到非攻击效果伤害：抽取遭遇牌库顶 1 张。');
    E.helpers.drawEncounter(state, state.rng || Math.random, inv, {});
  };

  lk.hooks.enemyWouldAttack = (state, payload) => {
    if (payload && payload.enemy && payload.enemy.key === 'lkSebastienE') {
      payload.cancel = false;
      payload.redirectTo = null;
    }
  };

  lk.hooks.wouldGainClues = (state, ctx) => {
    if (!ctx || !ctx.location || !ctx.inv) return;
    if (lkDianaAt(state, ctx.location.id)) {
      ctx.handled = true;
      logAdd(state, '黛安娜在' + ctx.location.name + '：调查员不能发现或控制线索。');
    }
  };

  lk.upkeepDrawBlocked = (state, inv) => {
    return (state.enemies || []).some((e) => e && e.key === 'lkAshleighE'
      && Number(e.health) > 0 && e.location === inv.location);
  };

  lk.shroudModifier = (state, inv, loc, base) => base + (Number(state.flags && state.flags.lkOoze) || 0);

  lk.locationActionCost = (state, inv, loc, ab) => {
    return (ab && ab.parley && Number(state.flags && state.flags.lkToughCrowd) || 0);
  };

  lk.hooks.enterLocation = (state, payload) => {
    const to = payload && payload.to;
    const inv = payload && payload.inv;
    if (!to || to.id !== '03074' || !inv) return;
    const ec = state.encounter || {};
    if (!ec.deck || !ec.deck.length) {
      if (!ec.discard || !ec.discard.length) return;
      ec.deck = lkShuffle(ec.discard.splice(0), state.rng || Math.random);
    }
    const card = ec.deck.pop();
    if (!card) return;
    ec.discard = ec.discard || [];
    ec.discard.push(card);
    logAdd(state, '庭院：弃掉遭遇牌库顶牌“' + card.name + '”。');
    if (card.enemy || card.type === 'enemy') {
      logAdd(state, '庭院：弃牌是敌人，抽取它。');
      E.helpers.resolveEncounterCard(state, card, state.rng || Math.random, inv);
    }
  };

  lk.hooks.playerTurnEnd = (state, payload) => {
    const inv = payload && payload.inv;
    if (!inv || inv.location !== '03073' || state.flags.lkGalleryDone === state.round + ':' + inv.id) return;
    state.flags.lkGalleryDone = state.round + ':' + inv.id;
    E.helpers.runTestThen(state, 'will', 2, state.rng || Math.random, { inv: inv, label: '画廊的凝视' }, (ok) => {
      if (!ok) {
        const n = Math.min(1, Number(inv.clues) || 0);
        if (n) {
          inv.clues -= n;
          state.locations['03073'].clues = (Number(state.locations['03073'].clues) || 0) + n;
          logAdd(state, '画廊：意志检定失败，把 1 个线索放到画廊。');
        } else {
          logAdd(state, '画廊：意志检定失败，但你没有线索可放。');
        }
      }
      return { ok: true, state: state };
    });
    logAdd(state, '画廊：回合结束，必须进行意志(2)检定。');
  };

  lk.hooks.testResolved = (state, payload) => {
    if (!payload) return;
    const inv = payload.inv;
    if (!inv) return;
    const tokens = [];
    if (payload.token) tokens.push(payload.token);
    if (payload.token2 && payload.token2 !== payload.token) tokens.push(payload.token2);
    tokens.forEach((t) => lkTokenFailure(state, inv, t, !!payload.success));
  };

  function lkTokenFailure(state, inv, token, success) {
    const hard = lkIsHard(state);
    if (token === 'skull') {
      if (success) return;
      const pool = lkPossessed(state);
      if (!pool.length) return;
      let pick = pool[0];
      if (hard) {
        pick = pool.slice().sort((a, b) => (Number(b.health) || 0) - (Number(a.health) || 0))[0];
      }
      pick.doom = (Number(pick.doom) || 0) + 1;
      logAdd(state, '骷髅：在附身敌人 ' + pick.name + ' 上放置 1 毁灭。');
      return;
    }
    if (token === 'cultist') {
      if (hard || success) return;
      const n = Math.min(1, Number(inv.clues) || 0);
      if (!n) return;
      inv.clues -= n;
      const loc = state.locations[inv.location];
      if (loc) loc.clues = (Number(loc.clues) || 0) + n;
      logAdd(state, '信徒：把 1 个自己的线索放到' + (loc ? loc.name : '所在地点') + '。');
      return;
    }
    if (token === 'tablet') {
      if (hard || success) return;
      E.helpers.takeHorror(state, inv, 1);
      logAdd(state, '石碑：受到 1 恐惧。');
      return;
    }
    if (token === 'elder_thing') {
      if (hard && !success) {
        E.helpers.takeDamage(state, inv, 1);
        logAdd(state, '古神：困难/专家难度失败，受到 1 伤害。');
      }
    }
  }

  lk.hooks.choiceResolved = (state, payload) => {
    if (!payload) return;
    const inv = (state.players || []).find((p) => String(p.id) === String(payload.inv)) || state.inv;
    if (payload.id === 'lkFineDining') {
      const choice = String(payload.choice || '');
      if (choice.indexOf('lkFD:') === 0) {
        const loc = state.locations[choice.slice(5)];
        if (loc && loc.bystander && inv && Number(inv.clues) > 0) {
          inv.clues -= 1;
          loc.clues = (Number(loc.clues) || 0) + 1;
          if (loc.bystander) loc.bystander.clues = (Number(loc.bystander.clues) || 0) + 1;
          logAdd(state, '正式晚宴：把 1 个线索放到 ' + loc.bystander.name + ' 身上。');
          return;
        }
      }
      if (inv) {
        E.helpers.takeHorror(state, inv, 1);
        E.helpers.takeDamage(state, inv, 1);
        logAdd(state, '正式晚宴：受到 1 恐惧和 1 伤害。');
      }
      return;
    }
    if (payload.id === 'lkPuppet') {
      const e = (state.enemies || []).find((x) => String(x.id) === String((payload.data || {}).enemyId) || x.key === 'lkPuppet');
      if (!e) return;
      if (payload.choice === 'horror') {
        if (inv) E.helpers.takeHorror(state, inv, 1);
        logAdd(state, '哈斯塔的傀儡：你受到 1 恐惧。');
      } else {
        e.lkPuppetFight = true;
        logAdd(state, '哈斯塔的傀儡：直到调查阶段结束获得 +3 战斗。');
      }
      return;
    }
    if (payload.id === 'lkCorrosion') {
      lkCorrosionChoose(state, payload, inv);
    }
  };

  E.registerEncounterEffect('lkFineDining', function (state, card, rng, inv) {
    const options = [];
    LK_LOCS.forEach((id) => {
      const loc = state.locations[id];
      if (loc && loc.bystander && Number(inv.clues) > 0) {
        options.push({ key: 'lkFD:' + id, label: '把 1 线索放到 ' + loc.bystander.name + '（' + loc.name + '）' });
      }
    });
    if (!options.length) {
      E.helpers.takeHorror(state, inv, 1);
      E.helpers.takeDamage(state, inv, 1);
      logAdd(state, '正式晚宴：没有可用旁人，受到 1 恐惧和 1 伤害。');
      return;
    }
    options.push({ key: 'lkFD:self', label: '受到 1 恐惧和 1 伤害' });
    const choice = {
      id: 'lkFineDining', inv: inv.id, invName: inv.name,
      title: '正式晚宴', q: '你必须在旁人身上放 1 个自己的线索，或受到 1 恐惧和 1 伤害。',
      options: options, data: { resumeMythos: !!state.mythosCtx }
    };
    if (!E.helpers.queueChoice(state, choice)) {
      E.helpers.takeHorror(state, inv, 1);
      E.helpers.takeDamage(state, inv, 1);
      logAdd(state, '正式晚宴：选择窗口被占用，暂按受到 1 恐惧和 1 伤害结算。');
    }
  });

  E.registerEncounterEffect('lkToughCrowd', function (state, card, rng, inv) {
    state.flags = state.flags || {};
    state.flags.lkToughCrowd = (Number(state.flags.lkToughCrowd) || 0) + 1;
    logAdd(state, '难缠的客人进入场边：谈判额外花费 1 行动（本轮 ' + state.flags.lkToughCrowd + ' 张）。');
  });

  E.registerEncounterEffect('lkOoze', function (state, card, rng, inv) {
    state.flags = state.flags || {};
    state.flags.lkOoze = (Number(state.flags.lkOoze) || 0) + 1;
    logAdd(state, '黏液与污物进入场边：每个地点隐蔽 +' + state.flags.lkOoze + '。');
  });

  E.registerEncounterEffect('lkAncientEvils', function (state, card, rng, inv) {
    logAdd(state, '远古邪恶：在当前议程上放置 1 毁灭。');
    E.helpers.addDoom(state, 1);
  });

  E.registerEncounterEffect('lkDance', function (state, card, rng, inv) {
    const possessed = lkPossessed(state);
    if (!possessed.length) {
      logAdd(state, '黄衣之王的舞蹈：场上没有附身敌人，获得涌动。');
      E.helpers.drawEncounter(state, rng || state.rng || Math.random, inv, {});
      return;
    }
    E.helpers.runTestThen(state, 'will', 3, rng || state.rng || Math.random, { inv: inv, label: '黄衣之王的舞蹈' }, (ok) => {
      if (ok) {
        logAdd(state, '黄衣之王的舞蹈：意志检定成功。');
        return { ok: true, state: state };
      }
      let best = null;
      possessed.forEach((e) => {
        if (!e || Number(e.health) <= 0) return;
        const path = e.location === inv.location ? { dist: 0 } : E.helpers.nextStepToward(state, e.location, inv.location);
        if (!path) return;
        if (!best || path.dist < best.dist) best = { enemy: e, dist: path.dist };
      });
      if (!best) return { ok: true, state: state };
      const e = best.enemy;
      e.exhausted = false;
      let guard = 0;
      while (e.location !== inv.location && guard < 12) {
        guard++;
        const step = E.helpers.nextStepToward(state, e.location, inv.location);
        if (!step) break;
        E.helpers.enterEnemyLocation(state, e, step.step);
      }
      e.engaged = true;
      e.engagedWith = [inv.id];
      inv.engagedWith = inv.engagedWith || [];
      if (inv.engagedWith.indexOf(e.id) < 0) inv.engagedWith.push(e.id);
      logAdd(state, '黄衣之王的舞蹈：' + e.name + ' 移动到' + (state.locations[inv.location] || {}).name + '、与你交战并立即攻击。');
      E.helpers.enemyAttackNow(state, e, inv);
      return { ok: true, state: state };
    });
  });

  E.registerEncounterEffect('lkMarked', function (state, card, rng, inv) {
    const man = (state.enemies || []).find((e) => e && Number(e.health) > 0
      && (e.key === 'ccMan' || String(e.cardId || '') === '03059'));
    const diff = 2 + (man ? 2 : 0);
    E.helpers.runTestThen(state, 'will', diff, rng || state.rng || Math.random, { inv: inv, label: '被印记标记' }, (ok) => {
      if (ok) {
        logAdd(state, '被印记标记：意志检定成功。');
        return { ok: true, state: state };
      }
      E.helpers.takeHorror(state, inv, 2, { direct: !!man });
      logAdd(state, '被印记标记：受到 2 恐惧' + (man ? '（直接恐惧）' : '') + '。');
      return { ok: true, state: state };
    });
  });

  function lkFarthestLocation(state, from) {
    const dist = {};
    const queue = [from];
    dist[from] = 0;
    while (queue.length) {
      const cur = queue.shift();
      ((state.locations[cur] || {}).links || []).forEach((n) => {
        if (dist[n] == null && state.locations[n] && state.locations[n].inPlay !== false) {
          dist[n] = dist[cur] + 1;
          queue.push(n);
        }
      });
    }
    let best = from;
    let bestD = -1;
    Object.keys(dist).forEach((id) => {
      if (dist[id] > bestD && state.locations[id] && state.locations[id].inPlay !== false) {
        bestD = dist[id];
        best = id;
      }
    });
    return best;
  }

  E.registerEncounterEffect('lkPaleMask', function (state, card, rng, inv) {
    const man = (state.enemies || []).find((e) => e && Number(e.health) > 0
      && (e.key === 'ccMan' || String(e.cardId || '') === '03059'));
    if (man) {
      const order = lkLiving(state);
      for (let i = 0; i < order.length; i++) {
        if (state.phase === 'ended') break;
        E.helpers.enemyAttackNow(state, man, order[i]);
      }
      logAdd(state, '苍白面具在召唤：苍白面具下的男子按玩家顺序攻击每位调查员。');
      return;
    }
    let bearer = null;
    let from = null;
    (state.players || []).forEach((p) => {
      if (bearer) return;
      const di = (p.deck || []).indexOf('03059');
      if (di >= 0) { bearer = p; from = '牌库'; p.deck.splice(di, 1); return; }
      const ci = (p.discard || []).indexOf('03059');
      if (ci >= 0) { bearer = p; from = '弃牌堆'; p.discard.splice(ci, 1); }
    });
    if (!bearer) {
      logAdd(state, '苍白面具在召唤：没有找到苍白面具下的男子。');
      return;
    }
    lkShuffle(bearer.deck, rng || state.rng || Math.random);
    const loc = lkFarthestLocation(state, bearer.location);
    E.helpers.spawnEnemy(state, 'ccMan', loc);
    logAdd(state, '苍白面具在召唤：从' + bearer.name + '的' + from + '找到他，抽取并在' + state.locations[loc].name + '生成。');
  });

  function lkItemCards(inv) {
    const out = [];
    (inv.assetInstances || []).forEach((a) => {
      const card = E.CARDS[String(a && a.id)] || {};
      if (!/物品|道具|Item/.test(String(card.traits || ''))) return;
      out.push({ kind: 'asset', id: String(a.id), cost: Number(card.cost) || 0, label: '弃掉场上的 ' + (card.name || a.id) + '（费用 ' + (Number(card.cost) || 0) + '）' });
    });
    (inv.hand || []).forEach((id) => {
      const card = E.CARDS[String(id)] || {};
      if (!/物品|道具|Item/.test(String(card.traits || ''))) return;
      out.push({ kind: 'hand', id: String(id), cost: Number(card.cost) || 0, label: '弃掉手牌 ' + (card.name || id) + '（费用 ' + (Number(card.cost) || 0) + '）' });
    });
    return out;
  }

  function lkDiscardItem(state, inv, opt) {
    if (!inv || !opt) return false;
    if (opt.kind === 'hand') {
      const ix = (inv.hand || []).findIndex((id) => String(id) === opt.id);
      if (ix < 0) return false;
      const id = inv.hand.splice(ix, 1)[0];
      inv.discard.push(id);
      return true;
    }
    const ix = (inv.assetInstances || []).findIndex((a) => String(a && a.id) === opt.id);
    if (ix < 0) return false;
    inv.assetInstances.splice(ix, 1);
    const ai = (inv.assets || []).findIndex((id) => String(id) === opt.id);
    if (ai >= 0) inv.assets.splice(ai, 1);
    inv.discard.push(opt.id);
    return true;
  }

  function lkCorrosionPrompt(state, inv) {
    const data = state.flags && state.flags.lkCorrosion;
    if (!data) return;
    if (data.remaining <= 0) { lkCorrosionFinish(state, inv); return; }
    const items = lkItemCards(inv);
    if (!items.length) {
      if (Number(data.discarded) === 0) {
        logAdd(state, '腐蚀：没有可弃的物品，获得涌动。');
        E.helpers.drawEncounter(state, state.rng || Math.random, inv, {});
      } else {
        logAdd(state, '腐蚀：已弃掉印刷费用合计 ' + (data.need - data.remaining) + ' 的物品，但达不到 X=' + data.need + '。');
      }
      state.flags.lkCorrosion = null;
      return;
    }
    data.options = items.map((it, ix) => Object.assign({ key: 'lkC' + ix }, it));
    const choice = {
      id: 'lkCorrosion', inv: inv.id, invName: inv.name,
      title: '腐蚀', q: '还需弃掉印刷费用至少 ' + data.remaining + ' 的物品（X=' + data.need + '）。',
      options: data.options.map((o) => ({ key: o.key, label: o.label })),
      data: { resumeMythos: !!state.mythosCtx }
    };
    if (!E.helpers.queueChoice(state, choice)) {
      logAdd(state, '腐蚀：选择窗口被占用，保留 X=' + data.need + ' 的待结算状态。');
    }
  }

  function lkCorrosionFinish(state, inv) {
    const data = state.flags && state.flags.lkCorrosion;
    state.flags.lkCorrosion = null;
    if (!data) return;
    if (Number(data.discarded) > 0) {
      logAdd(state, '腐蚀：共弃掉印刷费用 ' + (data.need - Math.max(0, data.remaining)) + ' 的物品。');
    }
  }

  E.registerEncounterEffect('lkCorrosion', function (state, card, rng, inv) {
    const loc = state.locations[inv.location];
    const need = Number(E.helpers.effectiveLocationShroud(state, inv, loc)) || 0;
    state.flags = state.flags || {};
    state.flags.lkCorrosion = { invId: inv.id, need: need, remaining: need, discarded: 0, options: [] };
    logAdd(state, '腐蚀：需要弃掉印刷费用合计至少 ' + need + ' 的物品。');
    lkCorrosionPrompt(state, inv);
  });

  function lkCorrosionChoose(state, payload, inv) {
    const data = state.flags && state.flags.lkCorrosion;
    if (!data || !inv) return;
    const opt = (data.options || []).find((o) => o.key === payload.choice);
    if (!opt) return;
    if (!lkDiscardItem(state, inv, opt)) return;
    data.remaining -= Number(opt.cost) || 0;
    data.discarded = (Number(data.discarded) || 0) + 1;
    logAdd(state, '腐蚀：弃掉 ' + opt.label.replace(/^弃掉(场上的|手牌) /, '') + '。');
    if (data.remaining <= 0) lkCorrosionFinish(state, inv);
    else lkCorrosionPrompt(state, inv);
  }

  lk.hooks.roundEnd = (state) => {
    state.flags = state.flags || {};
    if (Number(state.flags.lkOoze) > 0) {
      logAdd(state, '轮末：弃掉“黏液与污物”，隐蔽加值结束。');
      state.flags.lkOoze = 0;
    }
    if (Number(state.flags.lkToughCrowd) > 0) {
      logAdd(state, '轮末：弃掉“难缠的客人”，谈判额外行动结束。');
      state.flags.lkToughCrowd = 0;
    }
  };

  lk.resignGuard = (state, inv) => inv && inv.location === '03070';
  lk.resignGuardText = '只能在门厅撤退。';

  lk.resignResolution = (state) => {
    lkApplyResolution(state, 'R1');
    return 'R1';
  };

  lk.onAllDefeated = (state) => {
    lkApplyResolution(state, 'R2');
    state.resolution = { key: 'R2', result: 'lose', text: (lk.resolutions && lk.resolutions.R2 && lk.resolutions.R2.text) || '全员被击败。' };
    E.helpers.endGame(state, 'lose', (lk.resolutions && lk.resolutions.R2 && lk.resolutions.R2.text) || '全员被击败。');
  };

  /* ---------------- 03120 往事回声 Echoes of the Past ---------------- */

  const EO_GROUND_HS = ['03128', '03129', '03130'];
  const EO_SECOND_HS = ['03132', '03133', '03134'];
  const EO_THIRD_HS = ['03136', '03137', '03138'];
  const EO_FLOOR_OF = {
    '03127': '地面层', '03128': '地面层', '03129': '地面层', '03130': '地面层',
    '03131': '二层', '03132': '二层', '03133': '二层', '03134': '二层',
    '03135': '三层', '03136': '三层', '03137': '三层', '03138': '三层'
  };

  function eoLiving(state) {
    return (state.players || []).filter((p) => p && !p.defeated && !p.resigned);
  }

  function eoPickOne(state, rng, list) {
    if (!list.length) return null;
    const r = typeof rng === 'function' ? rng() : Math.random();
    return list[Math.floor(r * list.length)] || list[0];
  }

  function eoHasTrait(obj, word) {
    return String((obj && obj.traits) || '').indexOf(word) >= 0;
  }

  function eoIsCultist(e) {
    return !!e && (e.cultist === true || eoHasTrait(e, '异教徒'));
  }

  function eoSebastienWasInterviewed(state) {
    const f = state.flags || {};
    if (Array.isArray(f.lkInterviewed)) return f.lkInterviewed.some((n) => String(n).indexOf('塞巴斯蒂安') >= 0);
    return !!f.lkSebastienInterviewed;
  }

  function eoSebastienWasSlain(state) {
    const f = state.flags || {};
    if (f.lkSebastienSlain) return true;
    if (Array.isArray(f.lkSlain)) return f.lkSlain.some((n) => String(n).indexOf('塞巴斯蒂安') >= 0);
    return false;
  }

  function eoMarkSebastienSlain(state) {
    state.flags = state.flags || {};
    state.flags.lkSebastienSlain = true;
    state.flags.lkSlain = state.flags.lkSlain || [];
    if (state.flags.lkSlain.indexOf('塞巴斯蒂安·莫罗') < 0) state.flags.lkSlain.push('塞巴斯蒂安·莫罗');
  }

  function eoRefreshLinks(state) {
    const locs = Object.keys(state.locations || {}).map((id) => state.locations[id])
      .filter((l) => l && l.inPlay !== false);
    const byFloor = (floor, selfId) => locs.filter((l) => l.id !== selfId && l.floor === floor).map((l) => l.id);
    Object.keys(state.locations || {}).forEach((id) => {
      const l = state.locations[id];
      if (!l) return;
      l.links = [];
      if (l.inPlay === false) return;
      if (id === '03127') l.links = byFloor('地面层', id);
      else if (id === '03131') l.links = byFloor('二层', id);
      else if (id === '03135') l.links = byFloor('三层', id);
    });
    const passages = locs.filter((l) => eoHasTrait(l, '通道'));
    passages.forEach((l) => {
      l.links = passages.filter((x) => x.id !== l.id).map((x) => x.id);
    });
  }

  function eoApplyLayout(state) {
    const slots = [[18, 20], [82, 20], [18, 50], [82, 50], [18, 80], [82, 80]];
    const hs = Object.keys(state.locations || {}).map((id) => state.locations[id])
      .filter((l) => l && l.inPlay !== false && String(l.name || '').indexOf('历史协会') >= 0)
      .sort((a, b) => String(a.id).localeCompare(String(b.id)));
    hs.forEach((l, i) => {
      const s = slots[i] || [50, 50];
      l.x = s[0];
      l.y = s[1];
    });
    if (state.locations['03131']) Object.assign(state.locations['03131'], { x: 50, y: 20 });
    if (state.locations['03135']) Object.assign(state.locations['03135'], { x: 50, y: 50 });
    if (state.locations['03127']) Object.assign(state.locations['03127'], { x: 50, y: 80 });
    if (state.locations['03139']) Object.assign(state.locations['03139'], { x: 94, y: 8 });
  }

  function eoClueCapOf(loc) {
    return Math.max(0, Number(loc && (loc.clueCap != null ? loc.clueCap : loc.clues0)) || 0);
  }

  function eoFlipEnemyCluesToDoom(state, e) {
    if (!e || (Number(e.clues) || 0) <= 0) return 0;
    const n = Number(e.clues) || 0;
    e.clues = 0;
    e.doom = (Number(e.doom) || 0) + n;
    logAdd(state, '埋藏的真相：' + e.name + ' 身上的 ' + n + ' 个线索翻面成为毁灭标记。');
    return n;
  }

  function eoPlaceClueOnEnemy(state, e, n) {
    if (!e) return 0;
    const amount = Math.max(0, Number(n) || 0);
    e.clues = (Number(e.clues) || 0) + amount;
    eoFlipEnemyCluesToDoom(state, e);
    return amount;
  }

  function eoTakeEnemyClues(state, inv, e) {
    if (!e) return 0;
    const n = Number(e.clues) || 0;
    if (n > 0 && inv) {
      inv.clues = (Number(inv.clues) || 0) + n;
      logAdd(state, inv.name + ' 控制 ' + e.name + ' 身上的 ' + n + ' 个线索。');
    }
    e.clues = 0;
    return n;
  }

  function eoNearestEnemy(state, fromId) {
    const enemies = (state.enemies || []).filter((e) => (Number(e.health) || 0) > 0);
    if (!enemies.length) return null;
    const dist = { [fromId]: 0 };
    const q = [fromId];
    while (q.length) {
      const id = q.shift();
      const loc = state.locations[id];
      (loc && loc.links || []).forEach((x) => {
        if (dist[x] == null && state.locations[x] && state.locations[x].inPlay !== false) {
          dist[x] = dist[id] + 1;
          q.push(x);
        }
      });
    }
    enemies.sort((a, b) => {
      const da = dist[a.location] == null ? 99 : dist[a.location];
      const db = dist[b.location] == null ? 99 : dist[b.location];
      return da - db;
    });
    return enemies[0];
  }

  function eoAddPeabody(state, inv) {
    if (!inv) return null;
    state.storyAssets = state.storyAssets || [];
    if (state.storyAssets.some((x) => x && x.key === 'eoPeabody')) return null;
    const sa = {
      id: 'eoPeabody', key: 'eoPeabody', card: '03141', cardId: '03141', code: '03141', name: '皮博迪先生',
      controller: inv.id, location: inv.location, health: 2, maxHealth: 2,
      sanity: 2, maxSanity: 2, exhausted: false, ally: true,
      text: '行动：横置皮博迪先生并选择你所在地点的一个地点，直到皮博迪先生准备：该地点隐蔽值 -1，并获得通道特征。'
    };
    state.storyAssets.push(sa);
    logAdd(state, inv.name + ' 控制了皮博迪先生。');
    return sa;
  }

  function eoPeabody(state) {
    return (state.storyAssets || []).find((x) => x && x.key === 'eoPeabody' && (Number(x.health) || 0) > 0);
  }

  function eoRestorePeabodyTarget(state) {
    const id = state.flags && state.flags.eoPeabodyLoc;
    const loc = id && state.locations[id];
    if (loc) {
      loc.eoPeabody = false;
      if (loc.eoOldTraits != null) loc.traits = loc.eoOldTraits;
      delete loc.eoOldTraits;
    }
    if (state.flags) delete state.flags.eoPeabodyLoc;
  }

  function eoPeabodyApply(state, locId) {
    const sa = eoPeabody(state);
    const loc = state.locations[locId];
    if (!sa || !loc) return false;
    eoRestorePeabodyTarget(state);
    sa.exhausted = true;
    loc.eoPeabody = true;
    loc.eoOldTraits = loc.traits || '';
    if (!eoHasTrait(loc, '通道')) loc.traits = (loc.traits ? loc.traits + ' ' : '') + '通道.';
    state.flags = state.flags || {};
    state.flags.eoPeabodyLoc = loc.id;
    eoRefreshLinks(state);
    logAdd(state, '皮博迪先生指向' + loc.name + '：隐蔽值 -1，获得通道特征。');
    return true;
  }

  function eoOathspeaker(state) {
    return (state.enemies || []).find((e) => e && (e.card === '03140' || e.cardId === '03140') && (Number(e.health) || 0) > 0);
  }

  function eoApplyR3(state) {
    state.flags = state.flags || {};
    state.flags.eoDestroyed = true;
    const choice = {
      id: 'eoR3Cloak', inv: state.inv && state.inv.id, invName: state.inv && state.inv.name,
      title: 'R3：褴褛披风', q: '任意一名调查员可将褴褛披风加入牌组，是否拿取？',
      options: [{ key: 'take', label: '拿取褴褛披风' }, { key: 'skip', label: '不拿取' }]
    };
    if (!E.helpers.queueChoice(state, choice)) {
      E.helpers.endGame(state, 'win', 'R3：你摧毁了附身宣誓者，夺走了它守护的秘密。');
    }
  }

  function eoApplyR4(state) {
    state.flags = state.flags || {};
    state.flags.eoR4 = true;
    E.helpers.endGame(state, 'win', 'R4：邪教已经找到了前进的道路。你们勉强逃出历史协会，每人获得 1 点额外经验。');
  }

  const eo = E.defineScenario({
    key: 'oa_03120',
    scenarioId: '03120',
    chapter: 'The Path to Carcosa · 第三章',
    name: '往事回声',
    subtitle: 'Echoes of the Past',
    order: 30003,
    next: 'oa_03159',
    start: '03127',
    map: [
      '03127>03128,03129,03130',
      '03131>03132,03133,03134',
      '03135>03136,03137,03138',
      '03128>03133,03136,03137,03139',
      '03133>03128,03136,03137,03139',
      '03136>03128,03133,03137,03139',
      '03137>03128,03133,03136,03139',
      '03139>03128,03133,03136,03137'
    ].join(';'),
    xp: 0,
    intro: '应卡斯泰涅夫人的请求，你们来到历史协会调查她失踪的丈夫。宅邸深处的秘密比你们想象的更加古老，而邪教徒已经在黑暗中点燃了第一支蜡烛。',
    how: '按官方规则收集 6 组遭遇牌，随机移除每层 1 个历史协会地点，按人数生成卡尔克萨探求者。历史协会地点背面会在敌人生成时揭示。第 1、2 幕不能伤害附身宣誓者；第 3 幕需在隐藏的图书馆内团队花费线索推进，随后选择 R1 或 R2。击败附身宣誓者进入 R3；议程 3 推进或全员撤退/被击败进入 R4。',
    clues: '调查历史协会与隐藏的图书馆；第 1、2 幕结束后每个已揭示的历史协会地点会补充线索。',
    agendaLabel: '埋藏的真相',
    actLabel: '追寻答案',
    locations: {
      '03127': { inPlay: true, revealed: true, shroud: 2, clues: 0, cluesPerInvestigator: true, traits: '地面层.', resign: true },
      '03128': { inPlay: false, shroud: 4, clues: 1, cluesPerInvestigator: true, traits: '地面层. 通道.' },
      '03129': { inPlay: false, shroud: 2, clues: 1, cluesPerInvestigator: true, traits: '地面层.', enemyFightBonus: 1, enemyEvadeBonus: 1 },
      '03130': { inPlay: false, shroud: 2, clues: 1, cluesPerInvestigator: true, traits: '地面层.', noIntBoost: true },
      '03131': { inPlay: false, shroud: 3, clues: 0, cluesPerInvestigator: true, traits: '二层.', quietHalls: true },
      '03132': { inPlay: false, shroud: 2, clues: 1, cluesPerInvestigator: true, traits: '二层.', noIntBoost: true },
      '03133': { inPlay: false, shroud: 3, clues: 2, cluesPerInvestigator: true, traits: '二层. 通道.', passageReaction: true },
      '03134': { inPlay: false, shroud: 5, clues: 1, cluesPerInvestigator: true, traits: '二层.', stealDoom: true },
      '03135': { inPlay: false, shroud: 3, clues: 0, cluesPerInvestigator: true, traits: '三层.', quietHalls: true },
      '03136': { inPlay: false, shroud: 3, clues: 2, cluesPerInvestigator: true, traits: '三层. 通道.', passageReaction: true },
      '03137': { inPlay: false, shroud: 4, clues: 2, cluesPerInvestigator: true, traits: '三层. 通道.' },
      '03138': { inPlay: false, shroud: 2, clues: 1, cluesPerInvestigator: true, traits: '三层.', enemyFightBonus: 1, enemyEvadeBonus: 1 },
      '03139': { inPlay: false, shroud: 4, clues: 3, cluesPerInvestigator: true, traits: '', victory: 2 }
    },
    enemies: {
      eoOathspeaker: {
        card: '03140', name: '附身宣誓者', fight: 4, evade: 3, health: 5, healthPerInvestigator: true,
        damage: 2, horror: 2, hunter: true, retaliate: true, elite: true, victory: 2,
        traits: '怪物. 仆从. 精英',
        text: '猎手。反击。精英。第 1、2 幕期间不能受到伤害。敌军阶段开始时，调查员必须选择：准备附身宣誓者，或在它身上放置 1 个毁灭标记。被击败后进入 R3。'
      },
      eoSeeker: {
        card: '03144', name: '卡尔克萨探求者', fight: 2, evade: 2, health: 3, damage: 0, horror: 1,
        aloof: true, cultist: true, traits: '类人. 异教徒',
        text: '冷淡。神话阶段结束时，将它所在地点的 1 个线索移动到它身上；若不能，在它身上放置 1 个毁灭标记。'
      },
      eoSebastien: {
        card: '03068b', name: '塞巴斯蒂安·莫罗', fight: 3, evade: 3, health: 5, damage: 2, horror: 2,
        hunter: true, retaliate: true, elite: true, victory: 0, traits: '怪物. 附身. 精英',
        text: '猎手。反击。精英。塞巴斯蒂安的攻击不能被取消。'
      },
      eoFanatic: {
        card: '03098', name: '狂徒', fight: 3, evade: 2, health: 2, damage: 1, horror: 0,
        cultist: true, traits: '类人. 异教徒', spawnAt: 'mostClues',
        text: '生成——线索最多的已揭示地点。生成时，将它所在地点的 1 个线索移动到它身上。被击败时，控制它身上的所有线索。'
      },
      eoAgent: {
        card: '03099', name: '王之特使', fight: 4, evade: 2, health: 4, damage: 1, horror: 2,
        hunter: true, cultist: true, victory: 1, traits: '类人. 异教徒',
        text: '猎手。攻击后，将目标身上的 1 个线索移动到它身上。被击败时，控制它身上的所有线索。'
      },
      eoAcolyte: {
        card: '01169', name: '侍僧', fight: 3, evade: 2, health: 1, damage: 1, horror: 0,
        cultist: true, spawnAnyEmpty: true, traits: '类人. 异教徒',
        text: '生成——任意空地点。生成时，在它身上放置 1 个毁灭标记。'
      },
      eoWizard: {
        card: '01170', name: '邪教巫师', fight: 4, evade: 2, health: 2, damage: 1, horror: 0,
        retaliate: true, cultist: true, spawnAnyEmpty: true, traits: '类人. 异教徒',
        text: '反击。神话阶段结束时，在它身上放置 1 个毁灭标记。'
      }
    },
    encounters: [
      { id: '03144#1', cardId: '03144', name: '卡尔克萨探求者', type: 'enemy', traits: '类人. 异教徒', cultist: true, effect: 'eoSeekerSpawn', quantity: 3 },
      { id: '03145#1', cardId: '03145', name: '引入歧途', type: 'treachery', traits: '阴谋', effect: 'eoLedAstray', peril: true, quantity: 3 },
      { id: '03146#1', cardId: '03146', name: '邪教的搜查', type: 'treachery', traits: '阴谋', effect: 'eoCultSearch', quantity: 2 },

      { id: '03098#1', cardId: '03098', name: '狂徒', type: 'enemy', traits: '类人. 异教徒', enemy: 'eoFanatic', quantity: 3 },
      { id: '03099#1', cardId: '03099', name: '王之特使', type: 'enemy', traits: '类人. 异教徒', enemy: 'eoAgent', quantity: 1 },
      { id: '03100#1', cardId: '03100', name: '王之法令', type: 'treachery', traits: '契约', effect: 'eoEdict', quantity: 2 },

      { id: '03084a#1', cardId: '03084a', name: '脑海中的低语（沮丧）', type: 'treachery', traits: '恐怖', effect: 'ccDismay', peril: true, quantity: 1 },
      { id: '03084b#1', cardId: '03084b', name: '脑海中的低语（恐惧）', type: 'treachery', traits: '恐怖', effect: 'ccDread', peril: true, quantity: 1 },
      { id: '03084c#1', cardId: '03084c', name: '脑海中的低语（焦虑）', type: 'treachery', traits: '恐怖', effect: 'ccAnxiety', peril: true, quantity: 1 },
      { id: '03084d#1', cardId: '03084d', name: '脑海中的低语（怀疑）', type: 'treachery', traits: '恐怖', effect: 'ccDoubt', peril: true, quantity: 1 },
      { id: '03085#1', cardId: '03085', name: '深陷疯狂', type: 'treachery', traits: '恐怖', effect: 'ccDescent', quantity: 2 },

      { id: '01135#1', cardId: '01135', name: '猎影', type: 'treachery', traits: '恐怖', effect: 'eoHuntingShadow', peril: true, quantity: 3 },
      { id: '01136#1', cardId: '01136', name: '错误线索', type: 'treachery', traits: '阴谋', effect: 'eoFalseLead', quantity: 2 },

      { id: '01174#1', cardId: '01174', name: '上锁的门', type: 'treachery', traits: '障碍', effect: 'om_locked_door', quantity: 2 },

      { id: '01169#1', cardId: '01169', name: '侍僧', type: 'enemy', traits: '类人. 异教徒', enemy: 'eoAcolyte', quantity: 3 },
      { id: '01170#1', cardId: '01170', name: '邪教巫师', type: 'enemy', traits: '类人. 异教徒', enemy: 'eoWizard', quantity: 1 },
      { id: '01171#1', cardId: '01171', name: '神秘的吟唱', type: 'treachery', traits: '诅咒', effect: 'om_mysterious_chanting_1to1', quantity: 2 }
    ],
    storyAssets: {
      eoPeabody: {
        card: '03141', name: '皮博迪先生', controller: null, location: '03127',
        health: 2, maxHealth: 2, sanity: 2, maxSanity: 2, ally: true,
        text: '行动：横置皮博迪先生并选择你所在地点的一个地点；直到它准备，该地点隐蔽值 -1 并获得通道特征。'
      }
    },
    act: [
      { id: '03124', label: '第一幕 · 追寻答案', clues: 2, cluesPerInvestigator: true },
      { id: '03125', label: '第二幕 · 昔日恶果', clues: 2, cluesPerInvestigator: true },
      { id: '03126', label: '第三幕 · 誓约', clues: 3, cluesPerInvestigator: true, groupClues: true, groupAt: '03139',
        resolutionChoices: ['R1', 'R2'] }
    ],
    agenda: [
      { id: '03121', label: '议程 1 · 埋藏的真相', doom: 2, onAdvance: [{ shuffleEncounterDiscard: true }] },
      { id: '03122', label: '议程 2 · 洗劫宅邸', doom: 2 },
      { id: '03123', label: '议程 3 · 不能揭开的秘密', doom: 3, resolution: 'R4',
        resolutionTitle: 'R4 · 无结局',
        resolutionText: '邪教已经找到了前进的道路。你们勉强逃出历史协会。记录：the followers of the sign have found the way forward；若塞巴斯蒂安·莫罗在胜利区，记入 VIPs Slain。' }
    ],
    resolutions: {
      R1: {
        label: 'R1 · 取走黑玛瑙扣环', result: 'win',
        text: '你取走了黑玛瑙扣环。记录：took onyx clasp，Mark 1 Conviction。一名调查员必须将黑玛瑙扣环加入牌组（不占牌组上限）。经验等于胜利区每张卡的胜利 X 之和。',
        flags: { tookClasp: true, eoClaspTaken: true }
      },
      R2: {
        label: 'R2 · 留下黑玛瑙扣环', result: 'win',
        text: '你把扣环留在原处。记录：left clasp behind，Mark 1 Doubt。经验等于胜利区每张卡的胜利 X 之和。',
        flags: { eoLeftClasp: true }
      },
      R3: {
        label: 'R3 · 摧毁附身宣誓者', result: 'win',
        text: '你摧毁了附身宣誓者。记录：destroyed oathspeaker。任意一名调查员可将褴褛披风加入牌组。经验等于胜利区每张卡的胜利 X 之和。',
        flags: { eoDestroyed: true, eoTatteredCloak: true }
      },
      R4: {
        label: 'R4 · 无结局', result: 'win',
        text: '邪教已经找到了前进的道路。记录：the followers of the sign have found the way forward。经验等于胜利区每张卡的胜利 X 之和，每名调查员额外获得 1 点经验。',
        flags: { eoR4: true }
      }
    },
    campaignFlags: ['lkInterviewed', 'lkSlain', 'lkEscaped', 'lkSebastienSlain', 'tookClasp', 'eoDestroyed', 'eoLeftClasp', 'eoR4', 'eoTatteredCloak'],
    canResign: true,
    resignAt: ['03127'],
    resignResolution: 'R4',
    skipMythosEncounter: (state) => Number(state.agenda && state.agenda.stage) === 1,
    cluesPerInvestigator: true,
    setup: [
      { op: 'inPlay', cards: ['03139'], value: false }
    ]
  });

  const eoBaseSetup = eo.hooks.setup;

  eo.hooks.setup = function (state, payload) {
    if (eoBaseSetup) eoBaseSetup(state, payload);
    state.flags = state.flags || {};
    const rng = (payload && payload.rng) || state.rng || Math.random;

    Object.keys(EO_FLOOR_OF).forEach((id) => {
      if (state.locations[id]) state.locations[id].floor = EO_FLOOR_OF[id];
    });
    Object.keys(state.locations || {}).forEach((id) => {
      const l = state.locations[id];
      if (!l) return;
      l.clueCap = Number(l.clues) || 0;
      if (id === '03139') l.inPlay = false;
    });

    state.gameRemoved = state.gameRemoved || [];
    const rmGround = eoPickOne(state, rng, EO_GROUND_HS);
    const rmSecond = eoPickOne(state, rng, EO_SECOND_HS);
    const rmThird = eoPickOne(state, rng, EO_THIRD_HS);
    const removedNow = [rmGround, rmSecond, rmThird].filter(Boolean);
    removedNow.forEach((id) => {
      const l = state.locations[id];
      if (!l) return;
      l.inPlay = false;
      l.revealed = false;
      if (state.gameRemoved.indexOf(id) < 0) state.gameRemoved.push(id);
    });

    ['03127', '03131', '03135'].forEach((id) => {
      const l = state.locations[id];
      if (l) { l.inPlay = true; l.revealed = id === '03127'; }
    });
    EO_GROUND_HS.concat(EO_SECOND_HS, EO_THIRD_HS).forEach((id) => {
      const l = state.locations[id];
      if (l && removedNow.indexOf(id) < 0) l.inPlay = true;
    });

    if (state.locations['03127']) {
      state.locations['03127'].clues = 0;
      if (eoSebastienWasInterviewed(state)) {
        state.locations['03127'].clues = 1;
        state.locations['03127'].clueCap = 1;
        logAdd(state, '塞巴斯蒂安·莫罗曾在晚宴上接受访谈：入口大厅放置 1 个线索。');
      }
    }

    const deck = (state.encounter && state.encounter.deck) || [];
    const nSeekers = Math.max(0, Math.min(3, eoLiving(state).length - 1));
    const thirdPool = EO_THIRD_HS.filter((id) => state.locations[id] && state.locations[id].inPlay !== false);
    const lowerPool = EO_SECOND_HS.concat(EO_THIRD_HS).filter((id) => state.locations[id] && state.locations[id].inPlay !== false);
    const chosen = [];
    for (let i = 0; i < nSeekers; i++) {
      const pool = (i === 2 ? lowerPool : thirdPool).filter((id) => chosen.indexOf(id) < 0);
      const at = eoPickOne(state, rng, pool);
      if (!at) break;
      chosen.push(at);
      const idx = deck.findIndex((c) => c && (c.cardId === '03144' || c.id === '03144#1'));
      if (idx >= 0) deck.splice(idx, 1);
      E.helpers.spawnEnemy(state, 'eoSeeker', at);
      if (state.locations[at]) state.locations[at].revealed = true;
    }
    if (nSeekers > 0) logAdd(state, '按 ' + eoLiving(state).length + ' 名调查员，在 ' + chosen.map((id) => state.locations[id].name).join('、') + ' 生成卡尔克萨探求者。');

    eoApplyLayout(state);
    eoRefreshLinks(state);

    if (state.flags.lkEscaped) {
      state.flags.eoFled = true;
      state.effects = state.effects || [];
      const living = eoLiving(state);
      living.forEach((p, i) => {
        if (i === 0) p.actions = (Number(p.actions) || 3) + 1;
        else state.effects.push({ kind: 'extraAction', scope: 'nextTurn', invId: p.id, value: 1, armed: true });
      });
      logAdd(state, '你们逃离了晚宴：每名调查员的第一个回合获得 1 个额外行动。');
    }
  };

  eo.hooks.actAdvanced = function (state, payload) {
    const stage = Number(payload && payload.stage) || state.act.stage;
    if (stage !== 2 && stage !== 3) return;
    const living = eoLiving(state);
    const per = Math.max(1, living.length);
    Object.keys(state.locations || {}).forEach((id) => {
      const l = state.locations[id];
      if (!l || l.revealed !== true || String(l.name || '').indexOf('历史协会') < 0 || l.inPlay === false) return;
      const cap = eoClueCapOf(l);
      if (cap > 0 && (Number(l.clues) || 0) < cap) {
        const add = Math.min(cap - (Number(l.clues) || 0), per);
        l.clues = (Number(l.clues) || 0) + add;
        logAdd(state, l.name + ' 补充 ' + add + ' 个线索（上限 ' + cap + '）。');
      }
    });
    if (stage === 3) {
      const lib = state.locations['03139'];
      if (lib && lib.inPlay === false) {
        lib.inPlay = true;
        lib.revealed = true;
        logAdd(state, '隐藏的图书馆进入游戏。');
      }
      const living2 = eoLiving(state);
      if (state.flags.eoPeabodyGranted) {
        eoRefreshLinks(state);
        return;
      }
      state.flags.eoPeabodyGranted = true;
      if (living2.length > 1) {
        const choice = {
          id: 'eoPeabodyOwner', inv: living2[0].id, invName: living2[0].name,
          title: '皮博迪先生', q: '选择一名调查员控制皮博迪先生',
          options: living2.map((p) => ({ key: String(p.id), label: p.name })),
          data: { resumeAct: true }
        };
        if (!E.helpers.queueChoice(state, choice)) {
          const first = living2[0];
          if (first) { first.location = first.location || '03127'; eoAddPeabody(state, first); }
        }
      } else if (living2[0]) {
        eoAddPeabody(state, living2[0]);
      }
      eoRefreshLinks(state);
    }
  };

  eo.hooks.agendaAdvanced = function (state, payload) {
    const stage = Number(payload && payload.stage) || state.agenda.stage;
    if (stage !== 2) return;
    if (!eoOathspeaker(state)) {
      E.helpers.spawnEnemy(state, 'eoOathspeaker', '03127');
      logAdd(state, '洗劫宅邸：附身宣誓者在入口大厅生成。');
    }
    if (!eoSebastienWasSlain(state) && !(state.enemies || []).some((e) => e && e.card === '03068b' && (Number(e.health) || 0) > 0)) {
      E.helpers.spawnEnemy(state, 'eoSebastien', '03127');
      logAdd(state, '塞巴斯蒂安·莫罗不在 VIPs Slain：他在入口大厅生成。');
    }
  };

  eo.hooks.enemyPhaseStart = function (state) {
    const oath = eoOathspeaker(state);
    if (!oath) return;
    const choice = {
      id: 'eoOathPhase', inv: state.inv.id, invName: state.inv.name,
      title: '附身宣誓者', q: '敌军阶段开始：准备附身宣誓者，或在它身上放置 1 个毁灭标记',
      options: [
        { key: 'ready', label: '准备附身宣誓者' },
        { key: 'doom', label: '放置 1 个毁灭标记' }
      ],
      data: { resumeEnemy: true }
    };
    if (!E.helpers.queueChoice(state, choice)) {
      oath.doom = (Number(oath.doom) || 0) + 1;
      logAdd(state, '附身宣誓者：放置 1 个毁灭标记。');
    }
  };

  eo.hooks.enemyPhaseEnd = function (state) {
    // 03139 的“通道”只在敌人移动期间成立，由 enemyMoving 钩子临时赋予。
  };

  eo.hooks.enemyMoving = function (state, payload) {
    const lib = state.locations['03139'];
    if (!lib || lib.inPlay === false || !payload || !payload.phase) return;
    if (payload.phase === 'before') {
      if (!lib.eoEnemyPass) {
        lib.eoEnemyPass = true;
        lib.eoOldTraits = lib.traits || '';
        if (!eoHasTrait(lib, '通道')) lib.traits = (lib.traits ? lib.traits + ' ' : '') + '通道.';
      }
    } else if (payload.phase === 'after' || payload.phase === 'cancel') {
      if (lib.eoEnemyPass) {
        lib.eoEnemyPass = false;
        if (lib.eoOldTraits != null) lib.traits = lib.eoOldTraits;
        delete lib.eoOldTraits;
      }
    }
    eoRefreshLinks(state);
  };

  eo.hooks.roundEnd = function (state) {
    const sa = eoPeabody(state);
    if (sa) sa.exhausted = false;
    eoRestorePeabodyTarget(state);
    eoRefreshLinks(state);
  };

  eo.hooks.afterInvestigate = function (state, payload) {
    if (!payload || !payload.success) return;
    const loc = payload.location;
    const inv = payload.inv || state.inv;
    if (!loc || !inv) return;
    if (loc.id !== '03133' && loc.id !== '03136') return;
    const key = 'eoReact_' + loc.id + '_' + (Number(state.round) || 1);
    if (state.flags[key]) return;
    state.flags[key] = true;
    const choice = {
      id: 'eoReaction', inv: inv.id, invName: inv.name,
      title: loc.name + '：古老的反应',
      q: '触发反应：承受 2 点恐惧，在此地额外发现 1 个线索？',
      options: [{ key: 'yes', label: '触发' }, { key: 'no', label: '不触发' }],
      data: { location: loc.id }
    };
    if (!E.helpers.queueChoice(state, choice)) state.flags[key] = false;
  };

  eo.hooks.investigate = function (state, payload) {
    if (!payload || !payload.success || !payload.location) return;
    const loc = payload.location;
    if (loc.id !== '03133' && loc.id !== '03136') return;
    // 反应在 afterInvestigate 中提示，避免与幕推进提示抢占。
  };

  eo.hooks.mythosPhaseEnd = function (state) {
    if (state.phase === 'ended') return;
    (state.enemies || []).forEach((e) => {
      if (!e || (Number(e.health) || 0) <= 0) return;
      if (e.card === '03144' || e.cardId === '03144') {
        const loc = state.locations[e.location];
        if (loc && (Number(loc.clues) || 0) > 0) {
          loc.clues -= 1;
          eoPlaceClueOnEnemy(state, e, 1);
        } else {
          e.doom = (Number(e.doom) || 0) + 1;
          logAdd(state, '卡尔克萨探求者：所在地点没有线索，放置 1 个毁灭标记。');
        }
      }
      if (e.card === '01170' || e.cardId === '01170') {
        e.doom = (Number(e.doom) || 0) + 1;
        logAdd(state, '邪教巫师：神话阶段结束时获得 1 个毁灭标记。');
      }
    });
  };

  eo.hooks.enemySpawned = function (state, payload) {
    const e = payload && payload.enemy;
    if (!e) return;
    const loc = state.locations[e.location];
    if (loc && String(loc.name || '').indexOf('历史协会') >= 0 && !loc.revealed) {
      loc.revealed = true;
      logAdd(state, loc.name + ' 因敌人生成而揭示。');
    }
    if (e.card === '03098' || e.cardId === '03098') {
      if (loc && (Number(loc.clues) || 0) > 0) {
        loc.clues -= 1;
        eoPlaceClueOnEnemy(state, e, 1);
      }
    }
    if (e.card === '01169' || e.cardId === '01169') {
      e.doom = (Number(e.doom) || 0) + 1;
      logAdd(state, '侍僧：生成时获得 1 个毁灭标记。');
    }
  };

  eo.hooks.enemyAttacked = function (state, payload) {
    const e = payload && payload.enemy;
    const target = payload && payload.target;
    if (!e || !target) return;
    if (!(e.card === '03099' || e.cardId === '03099')) return;
    if ((Number(target.clues) || 0) <= 0) return;
    target.clues -= 1;
    eoPlaceClueOnEnemy(state, e, 1);
    logAdd(state, '王之特使攻击后夺走 ' + target.name + ' 的 1 个线索。');
  };

  eo.hooks.enemyDefeated = function (state, payload) {
    const e = payload && payload.enemy;
    if (!e) return;
    const inv = state.inv;
    if (e.card === '03098' || e.cardId === '03098' || e.card === '03099' || e.cardId === '03099') {
      eoTakeEnemyClues(state, inv, e);
    }
    if (e.card === '03068b' || e.cardId === '03068b') {
      eoMarkSebastienSlain(state);
      state.victoryDisplay = state.victoryDisplay || [];
      if (!state.victoryDisplay.some((x) => x && (x.id === '03068b' || x.cardId === '03068b'))) {
        state.victoryDisplay.push({ id: '03068b', cardId: '03068b', name: '塞巴斯蒂安·莫罗', victory: 0 });
      }
      logAdd(state, '塞巴斯蒂安·莫罗被击败，记入 VIPs Slain。');
    }
    if (e.card === '03140' || e.cardId === '03140') {
      state.flags.eoOathDefeated = true;
      eoApplyR3(state);
    }
  };

  eo.hooks.enemyDamageBlocked = function (state, payload) {
    const e = payload && payload.enemy;
    if (!e || !(e.card === '03140' || e.cardId === '03140')) return;
    if (Number(state.act && state.act.stage) < 3) {
      payload.blocked = true;
      if (!state.flags.eoOathBlockLogged || state.flags.eoOathBlockLogged !== state.round) {
        state.flags.eoOathBlockLogged = state.round;
        logAdd(state, '附身宣誓者在第 1、2 幕期间不能受到伤害。');
      }
    }
  };

  eo.hooks.testResolved = function (state, payload) {
    if (!payload || state.phase === 'ended') return;
    const inv = payload.inv || state.inv;
    const token = payload.token;
    const success = !!payload.success;
    const hard = String(state.difficulty || '').indexOf('hard') >= 0 || String(state.difficulty || '').indexOf('expert') >= 0;
    if (token === 'cultist') {
      if (hard || !success) {
        const e = eoNearestEnemy(state, inv.location);
        if (e) {
          e.doom = (Number(e.doom) || 0) + 1;
          logAdd(state, '信徒标记：在最近的敌人 ' + e.name + ' 上放置 1 个毁灭标记。');
        }
      }
    }
    if (token === 'tablet') {
      if (hard || !success) {
        if (Array.isArray(inv.hand) && inv.hand.length) {
          const idx = Math.floor(Math.random() * inv.hand.length);
          const card = inv.hand.splice(idx, 1)[0];
          inv.discard = inv.discard || [];
          inv.discard.push(card);
          logAdd(state, '石碑标记：随机弃掉手牌 ' + (E.CARDS[card] && E.CARDS[card].name || card) + '。');
        }
      }
    }
    if (token === 'elder_thing' || token === 'elder') {
      if (hard || !success) {
        const here = (state.enemies || []).some((e) => e.location === inv.location && (Number(e.health) || 0) > 0);
        if (here) {
          E.helpers.takeHorror(state, inv, 1);
          logAdd(state, '古神印记：所在地点有敌人，' + inv.name + ' 承受 1 点恐惧。');
        }
      }
    }
  };

  eo.hooks.choiceResolved = function (state, payload) {
    if (!payload) return;
    const inv = (state.players || []).find((p) => p && (p.id === payload.inv || p.id === payload.invId)) || state.inv;
    const choice = payload.choice;
    const data = payload.data || {};
    if (payload.id === 'eoR3Cloak') {
      if (choice === 'take') {
        state.flags.eoTatteredCloak = true;
        logAdd(state, '褴褛披风已加入一名调查员的牌组。');
      }
      E.helpers.endGame(state, 'win', 'R3：你摧毁了附身宣誓者，夺走了它守护的秘密。');
      return;
    }
    if (payload.id === 'eoOathPhase') {
      const oath = eoOathspeaker(state);
      if (!oath) return;
      if (choice === 'doom') {
        oath.doom = (Number(oath.doom) || 0) + 1;
        logAdd(state, '附身宣誓者：放置 1 个毁灭标记。');
      } else {
        oath.exhausted = false;
        logAdd(state, '附身宣誓者准备了。');
      }
      return;
    }
    if (payload.id === 'eoPeabodyOwner') {
      const p = (state.players || []).find((x) => String(x.id) === String(choice));
      if (p) eoAddPeabody(state, p);
      eoRefreshLinks(state);
      return;
    }
    if (payload.id === 'eoPeabody') {
      const locId = String(choice);
      eoPeabodyApply(state, locId);
      return;
    }
    if (payload.id === 'eoStealDoom') {
      const e = (state.enemies || []).find((x) => String(x.id) === String(choice));
      if (e && (Number(e.doom) || 0) > 0) {
        e.doom -= 1;
        if (inv) inv.clues = (Number(inv.clues) || 0) + 1;
        logAdd(state, '从 ' + e.name + ' 取走 1 个毁灭标记，翻面成为线索放到 ' + (inv && inv.name || '调查员') + ' 身上。');
      }
      return;
    }
    if (payload.id === 'eoReaction') {
      if (choice !== 'yes') return;
      const loc = state.locations[data.location];
      if (inv) E.helpers.takeHorror(state, inv, 2);
      if (state.phase === 'ended') return;
      if (loc && (Number(loc.clues) || 0) > 0 && inv && !inv.defeated) {
        loc.clues -= 1;
        E.helpers.gainClues(state, inv, 1, loc);
        logAdd(state, '古老的反应：' + inv.name + ' 在 ' + loc.name + ' 额外发现 1 个线索。');
      }
      return;
    }
    if (payload.id === 'eoHuntingShadow') {
      if (choice === 'clue') {
        if (inv && (Number(inv.clues) || 0) > 0) inv.clues -= 1;
        logAdd(state, '猎影：花费 1 个线索。');
      } else if (inv) {
        E.helpers.takeDamage(state, inv, 2);
        logAdd(state, '猎影：' + inv.name + ' 承受 2 点伤害。');
      }
      return;
    }
    if (payload.id === 'eoLedAstray') {
      if (choice === 'doom') {
        E.helpers.addDoom(state, 1);
        logAdd(state, '引入歧途：在当前议程放置 1 个毁灭标记。');
      } else if (choice === 'clue' && inv) {
        const cultists = (state.enemies || []).filter((e) => eoIsCultist(e) && (Number(e.health) || 0) > 0);
        if (cultists.length <= 1) {
          const e = cultists[0];
          if (e && (Number(inv.clues) || 0) > 0) {
            inv.clues -= 1;
            eoPlaceClueOnEnemy(state, e, 1);
            logAdd(state, '引入歧途：在 ' + e.name + ' 上放置 1 个线索。');
          }
        } else {
          const next = {
            id: 'eoLedAstrayEnemy', inv: inv.id, invName: inv.name,
            title: '引入歧途', q: '选择要放置线索的异教徒敌人',
            options: cultists.map((e) => ({ key: String(e.id), label: e.name + ' @ ' + (state.locations[e.location] && state.locations[e.location].name || '') })),
            data: { resumeMythos: !!state.mythosCtx }
          };
          if (!E.helpers.queueChoice(state, next)) {
            const e = cultists[0];
            if ((Number(inv.clues) || 0) > 0) { inv.clues -= 1; eoPlaceClueOnEnemy(state, e, 1); }
          }
        }
      }
      return;
    }
    if (payload.id === 'eoLedAstrayEnemy') {
      const e = (state.enemies || []).find((x) => String(x.id) === String(choice));
      if (e && inv && (Number(inv.clues) || 0) > 0) {
        inv.clues -= 1;
        eoPlaceClueOnEnemy(state, e, 1);
        logAdd(state, '引入歧途：在 ' + e.name + ' 上放置 1 个线索。');
      }
      return;
    }
  };

  eo.hooks.end = function (state) {
    if (state.flags && state.flags.eoR4) {
      state.xpAward = (Number(state.xpAward) || 0) + 1;
      logAdd(state, 'R4：每名调查员额外获得 1 点经验。');
    }
    if ((state.victoryDisplay || []).some((x) => x && (x.id === '03068b' || x.cardId === '03068b')) || (state.flags && state.flags.eoOathDefeated)) {
      eoMarkSebastienSlain(state);
    }
  };

  eo.onAllDefeated = function (state) {
    eoApplyR4(state);
  };

  eo.storyAbilityFor = function (state, sa, inv) {
    if (!sa || sa.key !== 'eoPeabody') return null;
    return {
      label: '横置：选择地点（隐蔽 -1，获得通道）',
      can(s, i, asset) {
        if (String(asset.controller) !== String(i.id)) return '只有控制者可以使用皮博迪先生';
        if (asset.exhausted) return '皮博迪先生已横置';
        if (!(Number(asset.health) || 0)) return '皮博迪先生已受伤离场';
        return null;
      },
      use(s, i, asset, rng) {
        const pool = Object.keys(s.locations || {}).filter((id) => s.locations[id] && s.locations[id].inPlay !== false && s.locations[id].revealed);
        let moved = false;
        if (pool.length) {
          const choice = {
            id: 'eoPeabody', inv: i.id, invName: i.name,
            title: '皮博迪先生', q: '选择一个地点：直到皮博迪先生准备，该地点隐蔽值 -1 并获得通道特征',
            options: pool.map((id) => ({ key: id, label: s.locations[id].name }))
          };
          moved = E.helpers.queueChoice(s, choice);
          if (!moved && pool[0]) moved = eoPeabodyApply(s, pool[0]);
        }
        return { text: moved ? '皮博迪先生指出了一条隐秘的路径。' : '没有可选的地点。' };
      }
    };
  };

  eo.locationAbilitiesFor = function (state, loc, inv) {
    if (!loc || loc.inPlay === false) return [];
    const out = [];
    if (loc.id === '03128') {
      out.push({
        label: '横置一个盟友：发现 1 个线索（每轮一次）', oncePerRound: 'eo028',
        use(s, i, l) {
          const inst = (i.assetInstances || []).find((a) => {
            if (!a || a.exhausted) return false;
            const c = E.CARDS[a.id] || {};
            return c.type === 'asset' && (c.ally || c.isAlly || /Ally|盟友/i.test(String(c.slot || ''))
              || /盟友/i.test(String(c.traits || c.subtype || '')));
          });
          if (!inst) return { ok: false, msg: '没有可横置的盟友资产' };
          inst.exhausted = true;
          if ((Number(l.clues) || 0) > 0) {
            l.clues -= 1;
            E.helpers.gainClues(s, i, 1, l);
            return { text: '横置 ' + (E.CARDS[inst.id] && E.CARDS[inst.id].name || '盟友') + '，在' + l.name + '发现 1 个线索。' };
          }
          return { text: '横置 ' + (E.CARDS[inst.id] && E.CARDS[inst.id].name || '盟友') + '，但' + l.name + '没有线索。' };
        }
      });
    }
    if (loc.id === '03131' || loc.id === '03135') {
      out.push({
        label: '行动：若所有在场地点均已揭示且无线索，放置线索',
        use(s, i, l) {
          const all = Object.keys(s.locations || {}).map((id) => s.locations[id]).filter((x) => x && x.inPlay !== false);
          if (!all.length || all.some((x) => !x.revealed || (Number(x.clues) || 0) > 0)) {
            return { ok: false, msg: '所有在场地点必须均已揭示且没有线索' };
          }
          const n = Math.max(1, eoLiving(s).length);
          l.clues = (Number(l.clues) || 0) + n;
          return { text: l.name + ' 放置 ' + n + ' 个线索。' };
        }
      });
    }
    if (loc.id === '03134') {
      out.push({
        label: '调查（隐蔽 5）：成功改为从有毁灭的敌人取 1 毁灭作为线索（每轮一次）',
        oncePerRound: 'eo034',
        use(s, i, l, rng) {
          return E.helpers.runTestThen(s, 'int', 5, rng || Math.random, { inv: i }, (success) => {
            if (!success) {
              logAdd(s, '历史协会的档案没有给出答案。');
              return { text: '调查失败。' };
            }
            const pool = (s.enemies || []).filter((e) => (Number(e.doom) || 0) > 0 && (Number(e.health) || 0) > 0);
            if (!pool.length) {
              logAdd(s, '没有带有毁灭标记的敌人，无法把毁灭翻成线索。');
              return { text: '调查成功，但没有可夺取的毁灭标记。' };
            }
            const choice = {
              id: 'eoStealDoom', inv: i.id, invName: i.name,
              title: '历史协会的档案', q: '选择一名带有毁灭标记的敌人，取 1 个毁灭翻成线索',
              options: pool.map((e) => ({ key: String(e.id), label: e.name + '（毁灭 ' + (Number(e.doom) || 0) + '）' }))
            };
            if (!E.helpers.queueChoice(s, choice)) {
              const e = pool[0];
              if (e) {
                e.doom -= 1;
                i.clues = (Number(i.clues) || 0) + 1;
              }
            }
            return { text: '调查成功。' };
          });
        }
      });
    }
    return out;
  };

  eo.shroudModifier = function (state, inv, loc, base) {
    let v = Number(base) || 0;
    if (loc && loc.eoPeabody) v -= 1;
    if (loc && loc.id === '03137') {
      const sa = eoPeabody(state);
      const ctrl = sa && (state.players || []).find((p) => String(p.id) === String(sa.controller));
      if (sa && String(sa.location) === String(loc.id) && ctrl && String(ctrl.location) === String(loc.id) && !ctrl.defeated) v -= 2;
    }
    return Math.max(0, v);
  };

  eo.statModifier = function (state, inv, key) {
    const loc = inv && state.locations[inv.location];
    let mod = 0;
    const cloak = (inv && inv.assets || []).indexOf('03143') >= 0;
    if (cloak && ['will', 'combat', 'agi'].indexOf(key) >= 0) {
      const left = Math.max(0, (Number(inv.maxSanity) || 0) - (Number(inv.sanityPenalty) || 0) - (Number(inv.horror) || 0));
      if (left <= 3) mod += 1;
    }
    if (key !== 'int' || state.testAction !== 'investigate') return mod;
    if (!loc || (loc.id !== '03130' && loc.id !== '03132')) return mod;
    let boost = 0;
    (inv.assetInstances || []).forEach((a) => {
      const c = E.CARDS[a.id] || {};
      boost += Math.max(0, Number(c.int || c.intellect) || 0);
    });
    (state.storyAssets || []).forEach((sa) => {
      if (String(sa.controller) !== String(inv.id) || String(sa.location) !== String(inv.location)) return;
      boost += Math.max(0, Number(sa.buffs && sa.buffs.int) || 0);
    });
    return mod - boost;
  };

  eo.cardCostModifier = function (state, inv, c) {
    if (!inv || !c) return 0;
    if (c === E.CARDS['03142'] || String(c.id) === '03142' || String(c.name) === '黑玛瑙扣环') return 0;
    return (inv.hand || []).some((id) => String(id) === '03142') ? 1 : 0;
  };

  eo.campaignAfter = function (camp, state) {
    camp.flags = camp.flags || {};
    if (state.flags && state.flags.tookClasp && !camp.flags.eoClaspOwner) camp.flags.eoClaspOwner = state.inv && state.inv.id;
    if (state.flags && state.flags.eoTatteredCloak && !camp.flags.eoCloakOwner) camp.flags.eoCloakOwner = state.inv && state.inv.id;
    camp.flags.campaignChaosBag = (state.chaos || []).slice();
  };

  eo.afterCommit = function (state, inv, flow, entries) {
    const loc = inv && state.locations[inv.location];
    if (!loc || (loc.id !== '03130' && loc.id !== '03132')) return;
    if (!flow || flow.statKey !== 'int' || state.testAction !== 'investigate') return;
    let removed = 0;
    (entries || []).forEach((e) => {
      const c = E.CARDS[e && e.id] || {};
      removed += Math.max(0, Number(c.icons && c.icons.int) || 0);
    });
    if (removed) {
      flow.commitBonus = Math.max(0, (Number(flow.commitBonus) || 0) - removed);
      logAdd(state, loc.name + '：调查时智力不能被提高，投入卡的智力图标不生效。');
    }
    if (Number(flow.bonus)) {
      flow.bonus = 0;
      logAdd(state, loc.name + '：调查时智力不能被提高，临时检定加值不生效。');
    }
  };

  eo.encounterSurge = function (state, inv, card) {
    if (!card) return false;
    if (card.cardId === '03085') return true;
    if (card.cardId === '01136' && (Number(inv.clues) || 0) <= 0) return true;
    return false;
  };

  eo.tokenRules = {
    skull: (state) => {
      const hard = String(state.difficulty || '').indexOf('hard') >= 0 || String(state.difficulty || '').indexOf('expert') >= 0;
      if (hard) {
        const total = (state.enemies || []).reduce((n, e) => n + (Number(e.doom) || 0), 0);
        return -Math.max(0, total);
      }
      const max = (state.enemies || []).reduce((n, e) => Math.max(n, Number(e.doom) || 0), 0);
      return -Math.max(0, max);
    },
    cultist: (state) => (String(state.difficulty || '').indexOf('hard') >= 0 || String(state.difficulty || '').indexOf('expert') >= 0 ? -4 : -2),
    tablet: (state) => (String(state.difficulty || '').indexOf('hard') >= 0 || String(state.difficulty || '').indexOf('expert') >= 0 ? -4 : -2),
    elder_thing: (state) => (String(state.difficulty || '').indexOf('hard') >= 0 || String(state.difficulty || '').indexOf('expert') >= 0 ? -4 : -2)
  };

  eo.chaosBag = ['+1', '0', '0', '-1', '-1', '-1', '-2', '-2', '-3', '-4',
    'skull', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing'];

  // 经历牌效果
  E.registerEncounterEffect('eoSeekerSpawn', function (state, card, rng, inv) {
    const pool = Object.keys(state.locations || {}).filter((id) => {
      const l = state.locations[id];
      return l && l.inPlay !== false && String(l.name || '').indexOf('历史协会') >= 0
        && !(state.enemies || []).some((e) => e.location === id && (Number(e.health) || 0) > 0)
        && !(state.players || []).some((p) => !p.defeated && p.location === id);
    });
    const at = eoPickOne(state, rng, pool) || (inv && inv.location);
    const e = E.helpers.spawnEnemy(state, 'eoSeeker', at);
    if (e) {
      logAdd(state, '卡尔克萨探求者在' + (state.locations[at] && state.locations[at].name || '当前地点') + '生成。');
    }
  });

  E.registerEncounterEffect('eoHuntingShadow', function (state, card, rng, inv) {
    if ((Number(inv.clues) || 0) <= 0) {
      E.helpers.takeDamage(state, inv, 2);
      logAdd(state, '猎影：没有线索可花，' + inv.name + ' 承受 2 点伤害。');
      return;
    }
    const choice = {
      id: 'eoHuntingShadow', inv: inv.id, invName: inv.name,
      title: '猎影', q: '选择：花费 1 个线索，或承受 2 点伤害',
      options: [{ key: 'clue', label: '花费 1 个线索' }, { key: 'damage', label: '承受 2 点伤害' }],
      data: { resumeMythos: !!state.mythosCtx }
    };
    if (!E.helpers.queueChoice(state, choice)) {
      inv.clues -= 1;
    }
  });

  E.registerEncounterEffect('eoFalseLead', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'int', 4, rng || Math.random, { inv: inv }, function (success) {
      if (success) {
        logAdd(state, '错误线索：智力检定成功，没有放置线索。');
        return;
      }
      const by = Math.max(1, Number(state.lastTest && state.lastTest.by) || 1);
      const loc = state.locations[inv.location];
      let placed = 0;
      for (let k = 0; k < by; k++) {
        if ((Number(inv.clues) || 0) <= 0) break;
        inv.clues -= 1;
        if (loc) { loc.clues = (Number(loc.clues) || 0) + 1; placed++; }
      }
      logAdd(state, '错误线索：在' + (loc && loc.name || '当前地点') + '放置 ' + placed + ' 个线索。');
    });
  });

  E.registerEncounterEffect('eoEdict', function (state, card, rng, inv) {
    const cultists = (state.enemies || []).filter((e) => eoIsCultist(e) && (Number(e.health) || 0) > 0);
    const withDoom = cultists.filter((e) => (Number(e.doom) || 0) > 0);
    if (!withDoom.length) {
      E.helpers.addDoom(state, 1);
      logAdd(state, '王之法令：没有带毁灭的异教徒，在议程上放置 1 个毁灭标记。');
      return;
    }
    const total = withDoom.reduce((n, e) => n + (Number(e.doom) || 0), 0);
    withDoom.forEach((e) => { e.doom = 0; });
    E.helpers.addDoom(state, total);
    logAdd(state, '王之法令：把异教徒身上的 ' + total + ' 个毁灭标记移到议程。');
  });

  E.registerEncounterEffect('eoCultSearch', function (state, card, rng, inv) {
    const cultists = (state.enemies || []).filter((e) => eoIsCultist(e) && (Number(e.health) || 0) > 0);
    const withDoom = cultists.filter((e) => (Number(e.doom) || 0) > 0);
    if (withDoom.length) {
      const total = withDoom.reduce((n, e) => n + (Number(e.doom) || 0), 0);
      withDoom.forEach((e) => { e.doom = 0; });
      E.helpers.addDoom(state, total);
      logAdd(state, '邪教的搜查：把异教徒身上的 ' + total + ' 个毁灭标记移到当前议程。');
      return;
    }
    const ec = state.encounter || {};
    const all = [].concat(ec.deck || [], ec.discard || []);
    const idx = all.findIndex((c) => {
      if (!c || c.type !== 'enemy') return false;
      return eoIsCultist(c) || c.cultist === true || c.cardId === '03144' || c.cardId === '03098' || c.cardId === '03099' || c.cardId === '01169' || c.cardId === '01170';
    });
    if (idx < 0) {
      logAdd(state, '邪教的搜查：遭遇牌库和弃牌堆中没有异教徒敌人。');
      return;
    }
    const picked = all[idx];
    ['deck', 'discard'].forEach((k) => {
      const arr = ec[k] || [];
      const i2 = arr.indexOf(picked);
      if (i2 >= 0) arr.splice(i2, 1);
    });
    E.helpers.resolveEncounterCard(state, picked, rng || Math.random, inv);
    logAdd(state, '邪教的搜查：抽出 ' + (picked.name || '异教徒敌人') + '。');
  });

  // 官方牌面中的 Led Astray 需要保留抉择提示
  E.registerEncounterEffect('eoLedAstray', function (state, card, rng, inv) {
    const cultists = (state.enemies || []).filter((e) => eoIsCultist(e) && (Number(e.health) || 0) > 0);
    const canClue = (Number(inv.clues) || 0) > 0 && cultists.length > 0;
    if (!canClue) {
      E.helpers.addDoom(state, 1);
      logAdd(state, '引入歧途：没有线索或异教徒，在议程上放置 1 个毁灭标记。');
      return;
    }
    const choice = {
      id: 'eoLedAstray', inv: inv.id, invName: inv.name,
      title: '引入歧途', q: '选择：在异教徒敌人上放置 1 个线索，或在当前议程放置 1 个毁灭标记',
      options: [{ key: 'clue', label: '在异教徒敌人上放 1 个线索' }, { key: 'doom', label: '在议程上放 1 个毁灭标记' }],
      data: { resumeMythos: !!state.mythosCtx }
    };
    if (!E.helpers.queueChoice(state, choice)) {
      E.helpers.addDoom(state, 1);
    }
  });

  /* ----------------------------------------------------------------
   * 03274 黑星升起 Black Star Rises
   * ---------------------------------------------------------------- */

  const BS_LOCS = ['03283', '03284', '03285', '03286', '03287', '03288', '03289', '03290', '03291', '03292', '03293', '03294', '03295', '03296', '03297', '03298', '03299'];
  const BS_PAIRS = {
    north: ['03287', '03288'],
    outer: ['03285', '03286'],
    broken: ['03289', '03290'],
    choir: ['03292', '03293']
  };

  function bsPickPair(pair, rng) {
    return rng() < 0.5 ? pair[0] : pair[1];
  }

  function bsAside(state) {
    const f = state.flags || {};
    return [f.bsVarChoir || '03292', '03294', '03295', f.bsVarChapel || '03296', f.bsVarAbbey || '03298'];
  }

  E.defineScenario({
    key: 'oa_03274', scenarioId: '03274',
    chapter: 'The Path to Carcosa · 第七章',
    campaign: 'The Path to Carcosa',
    name: '黑星升起', subtitle: 'Black Star Rises',
    order: 30007, next: 'oa_03316', xp: 4,
    campaignFlags: ['bsConviction', 'bsDoubt'],
    skipMythosDoom: true,
    start: '03283', startLabel: '抵达修道院',
    intro: '山上的修道院像一块被黑星压住的石头。钟声每响一次，海就更近一分。',
    how: '官方流程：a/c 两条密谋牌库各自从 5 点毁灭推进到 8 点；哪一条先走完都会触发结局 3。调查员可在晋升之门用行动在两条密谋间移动毁灭，或在修道院教堂揭示时带出 5 个内院地点。找到向导/塔楼钥匙后分别前往圣奥伯特礼拜堂或修道院塔楼收尾。',
    map: '03283>03284;03284>03283,03285,03289;03291>03285,03292,03294,03289;03285>03284,03286,03287,03291;03289>03284,03290,03291;03287>03285,03288,03289;03286>03285;03288>03287;03290>03289;03292>03291,03294,03295;03294>03291,03292,03295;03295>03292,03294,03296;03296>03295,03298;03298>03296,03299;03297>03296;03299>03298',
    locations: {
      '03283': { clues: 1, shroud: 3, ability: { label: '[行动][行动]：在 a/c 密谋间移动 1 毁灭，然后在此放 2 线索', cost: 2, provokesAoO: true, ops: [{ log: '晋升之门。' }] } },
      '03284': { clues: 1, shroud: 1, onInvestigate: [{ flag: 'bsRingRoad' }, { log: '环山大道：检定至多超过难度 1 时，在毁灭最多的密谋上放置 1 毁灭。' }] },
      '03285': { name: '外城墙', clues: 2, shroud: 2, victory: 1, onDoom: [{ damage: 1 }, { log: '外城墙：a 密谋获得毁灭时，此处每位调查员受 1 伤害。' }] },
      '03286': { name: '外城墙', clues: 1, shroud: 4, victory: 1, onInvestigate: [{ log: '外城墙：c 密谋毁灭多于 a 时，投入卡牌技能图标翻倍。' }] },
      '03287': { name: '北部塔楼', clues: 2, shroud: 2, victory: 1, onDoom: [{ horror: 1 }, { log: '北部塔楼：c 密谋获得毁灭时，此处每位调查员受 1 恐惧。' }] },
      '03288': { name: '北部塔楼', clues: 1, shroud: 4, victory: 1, onInvestigate: [{ log: '北部塔楼：a 密谋毁灭多于 c 时，检定难度 -1。' }] },
      '03289': { name: '垮塌的台阶', clues: 0, shroud: 4, onEnter: [{ log: '垮塌的台阶：失去 1 行动，或抽征兆诡计。' }] },
      '03290': { name: '垮塌的台阶', clues: 0, shroud: 3, onEnter: [{ log: '垮塌的台阶：弃 1 支援，或抽异教徒敌人。' }] },
      '03291': { name: '修道院教堂', clues: 1, shroud: 3, victory: 1, enterCostGroupClues: 3, enterCostFrom: ['03289'], onReveal: [{ log: '修道院教堂：把哥特式唱诗台、回廊、骑士大厅、圣奥伯特礼拜堂、修道院塔楼放入场。' }] },
      '03292': { name: '哥特式唱诗台', clues: 1, shroud: 3, ability: { label: '[行动]：a 密谋 +1 毁灭，治愈自己 2 伤害（每场一次）', once: 'bsChoirHeal', provokesAoO: true, ops: [{ log: '哥特式唱诗台：a 密谋 +1 毁灭，治愈 2 伤害。' }] } },
      '03293': { name: '哥特式唱诗台', clues: 1, shroud: 3, ability: { label: '[行动]：c 密谋 +1 毁灭，治愈自己 2 恐惧（每场一次）', once: 'bsChoirFear', provokesAoO: true, ops: [{ log: '哥特式唱诗台：c 密谋 +1 毁灭，治愈 2 恐惧。' }] } },
      '03294': {
        name: '回廊', clues: 1, shroud: 2,
        ability: {
          label: '[行动]：回廊无线索时，意志(3)找向导', cost: 1,
          use(state, inv, loc, rng) {
            if (Number(loc.clues) > 0) return { ok: false, msg: '回廊还有线索，必须先取走线索' };
            return E.helpers.runTestThen(state, 'will', 3, rng || Math.random, { inv: inv }, (success) => {
              if (!success) {
                logAdd(state, '回廊：你没有找到愿意带路的人。');
                return { text: '找向导失败。' };
              }
              state.flags.bsGuide = true;
              logAdd(state, '回廊：你找到了一个向导。');
              return { text: '你找到了一个向导。' };
            });
          }
        }
      },
      '03295': {
        name: '骑士大厅', clues: 1, shroud: 2,
        ability: {
          label: '[行动]：骑士大厅无线索时，敏捷调查拿塔楼钥匙', cost: 1,
          use(state, inv, loc, rng) {
            if (Number(loc.clues) > 0) return { ok: false, msg: '骑士大厅还有线索，必须先取走线索' };
            return E.helpers.runTestThen(state, 'agi', Number(loc.shroud) || 2, rng || Math.random, { inv: inv }, (success) => {
              if (!success) {
                logAdd(state, '骑士大厅：你没有找到塔楼钥匙。');
                return { text: '找钥匙失败。' };
              }
              state.flags.bsKey = true;
              logAdd(state, '骑士大厅：你找到了塔楼的钥匙。');
              return { text: '你找到了塔楼的钥匙。' };
            });
          }
        }
      },
      '03296': { name: '圣奥伯特礼拜堂', clues: 2, shroud: 3, onReveal: [{ log: '圣奥伯特礼拜堂。' }] },
      '03297': { name: '圣奥伯特礼拜堂', clues: 3, shroud: 2, victory: 2 },
      '03298': { name: '修道院塔楼', clues: 2, shroud: 3, onReveal: [{ log: '修道院塔楼。' }] },
      '03299': { name: '修道院塔楼', clues: 3, shroud: 2, victory: 2 }
    },
    encounters: [
      /* Black Stars Rise：潮汐骇物与裂缝探求者各 2 张放一边，由 1a/1c 背面洗入；牌堆先放 6 张征兆。 */
      { id: '03302#1', cardId: '03302', name: '洪水肆虐', type: 'treachery', traits: '征兆', effect: 'bsFlood' },
      { id: '03302#2', cardId: '03302', name: '洪水肆虐', type: 'treachery', traits: '征兆', effect: 'bsFlood' },
      { id: '03302#3', cardId: '03302', name: '洪水肆虐', type: 'treachery', traits: '征兆', effect: 'bsFlood' },
      { id: '03303#1', cardId: '03303', name: '世界融合', type: 'treachery', traits: '征兆', effect: 'bsMerge' },
      { id: '03303#2', cardId: '03303', name: '世界融合', type: 'treachery', traits: '征兆', effect: 'bsMerge' },
      { id: '03303#3', cardId: '03303', name: '世界融合', type: 'treachery', traits: '征兆', effect: 'bsMerge' },
      /* Evil Portents ×6 */
      { id: '03090#1', cardId: '03090', name: '黑星升起', type: 'treachery', traits: '征兆', effect: 'bsStarRise' },
      { id: '03090#2', cardId: '03090', name: '黑星升起', type: 'treachery', traits: '征兆', effect: 'bsStarRise' },
      { id: '03091#1', cardId: '03091', name: '卡尔克萨尖塔', type: 'treachery', traits: '征兆', effect: 'bsSpires' },
      { id: '03091#2', cardId: '03091', name: '卡尔克萨尖塔', type: 'treachery', traits: '征兆', effect: 'bsSpires' },
      { id: '03092#1', cardId: '03092', name: '扭曲于他的意志', type: 'treachery', traits: '契约', effect: 'bsTwisted' },
      { id: '03092#2', cardId: '03092', name: '扭曲于他的意志', type: 'treachery', traits: '契约', effect: 'bsTwisted' },
      /* Byakhee ×4 */
      { id: '03086#1', cardId: '03086', name: '迅捷拜亚基', type: 'enemy', traits: '怪物. 拜亚基', enemy: 'bsSwift', key: 'bsSwift1' },
      { id: '03086#2', cardId: '03086', name: '迅捷拜亚基', type: 'enemy', traits: '怪物. 拜亚基', enemy: 'bsSwift', key: 'bsSwift2' },
      { id: '03087#1', cardId: '03087', name: '被拜亚基追猎', type: 'treachery', traits: '契约', effect: 'bsHunted' },
      { id: '03087#2', cardId: '03087', name: '被拜亚基追猎', type: 'treachery', traits: '契约', effect: 'bsHunted' },
      /* Inhabitants of Carcosa ×2（毕宿五的野兽放一边） */
      { id: '03089#1', cardId: '03089', name: '哈利的后代', type: 'enemy', traits: '怪物', enemy: 'bsHali', key: 'bsHali1' },
      { id: '03089#2', cardId: '03089', name: '哈利的后代', type: 'enemy', traits: '怪物', enemy: 'bsHali', key: 'bsHali2' },
      /* The Stranger ×3 */
      { id: '03104#1', cardId: '03104', name: '印记标记', type: 'treachery', traits: '契约', peril: true, effect: 'bsMarked' },
      { id: '03104#2', cardId: '03104', name: '印记标记', type: 'treachery', traits: '契约', peril: true, effect: 'bsMarked' },
      { id: '03105#1', cardId: '03105', name: '苍白面具召唤', type: 'treachery', traits: '征兆. 契约', effect: 'bsPaleMask' },
      /* Dark Cult ×6 */
      { id: '01169#1', cardId: '01169', name: '侍僧', type: 'enemy', traits: '人形. 教徒', enemy: 'bsAcolyte', key: 'bsAcolyte1', spawnAnyEmpty: true },
      { id: '01169#2', cardId: '01169', name: '侍僧', type: 'enemy', traits: '人形. 教徒', enemy: 'bsAcolyte', key: 'bsAcolyte2', spawnAnyEmpty: true },
      { id: '01169#3', cardId: '01169', name: '侍僧', type: 'enemy', traits: '人形. 教徒', enemy: 'bsAcolyte', key: 'bsAcolyte3', spawnAnyEmpty: true },
      { id: '01170#1', cardId: '01170', name: '修会巫师', type: 'enemy', traits: '人形. 教徒', enemy: 'bsWizard', key: 'bsWizard1', spawnAnyEmpty: true },
      { id: '01171#1', cardId: '01171', name: '神秘吟唱', type: 'treachery', traits: '诅咒', effect: 'bsChanting' },
      { id: '01171#2', cardId: '01171', name: '神秘吟唱', type: 'treachery', traits: '诅咒', effect: 'bsChanting' },
      /* Ancient Evils ×3 */
      { id: '01166#1', cardId: '01166', name: '远古恶灵', type: 'treachery', traits: '征兆', effect: 'bsAncientEvils' },
      { id: '01166#2', cardId: '01166', name: '远古恶灵', type: 'treachery', traits: '征兆', effect: 'bsAncientEvils' },
      { id: '01166#3', cardId: '01166', name: '远古恶灵', type: 'treachery', traits: '征兆', effect: 'bsAncientEvils' }
    ],
    enemies: {
      bsTide: { card: '03300', name: '潮汐骇物', fight: 4, evade: 2, health: 4, damage: 1, horror: 2, hunter: true, spawnAt: '03283', traits: '怪物' }, /* spawn: { enemy: 'bsTide', at: '03283' } */
      bsSeeker: { card: '03301', name: '裂缝探求者', fight: 3, evade: 4, health: 3, damage: 1, horror: 1, traits: '怪物. 拜亚基. 异教徒', parley: { custom: true, label: '谈判：在每个密谋放 1 毁灭并受 2 恐惧，弃掉裂缝探求者' } },
      bsBeast: { card: '03088', name: '毕宿五的野兽', fight: 3, evade: 5, health: 7, damage: 2, horror: 1, massive: true, assignMax: true, elite: true, victory: 1, traits: '怪物. 精英' },
      bsSwift: { card: '03086', name: '迅捷拜亚基', fight: 2, evade: 2, health: 3, damage: 1, horror: 1, hunter: true, retaliate: true, preySanity: true, byakheeTeleport: true, traits: '怪物. 拜亚基' },
      bsHali: { card: '03089', name: '哈利的后代', fight: 4, evade: 2, health: 4, damage: 1, horror: 2, retaliate: true, preyHorror: true, traits: '怪物' },
      bsAcolyte: { card: '01169', name: '侍僧', fight: 3, evade: 2, health: 1, damage: 1, horror: 0, doom: 1, spawnAnyEmpty: true, traits: '人形. 教徒' },
      bsWizard: { card: '01170', name: '修会巫师', fight: 4, evade: 2, health: 2, damage: 1, horror: 0, retaliate: true, spawnAnyEmpty: true, doomOnSelfAtMythosEnd: true, traits: '人形. 教徒' },
      bsMask: { card: '03059', name: '苍白面具之人', fight: 4, evade: 4, health: 3, damage: 0, horror: 1, aloof: true, elite: true, traits: '人形. 精英' },
      bsAshleigh: { card: '03069b', name: '阿什莉·克拉克', fight: 2, evade: 4, health: 5, damage: 0, horror: 2, hunter: true, elite: true, traits: '怪物. 附身. 精英' }
    },
    agenda: [
      { id: '03278', name: '仪式开始', doom: 5 },
      { id: '03280', name: '天空失陷', doom: 8, resolution: 'R3' },
      { id: '03275', name: '浪潮汹涌', doom: 5 },
      { id: '03277', name: '水漫金山', doom: 8, resolution: 'R3' }
    ],
    act: [
      { id: '03281', name: '浪破路现', clues: 0, target: '03296' },
      { id: '03282', name: '天开路现', clues: 0, target: '03298' }
    ],
    resolutions: [
      { id: 'R1', win: true, text: '圣奥伯特礼拜堂的钟声压住了海浪。黑星缓缓落下。' },
      { id: 'R2', win: true, text: '塔楼的门在你们身后合上。黑星没有升起来。' },
      { id: 'R3', win: false, text: '两条密谋都走完了。海水漫过修道院，黑星升起。' }
    ]
  });

  const bs = E.SCENARIOS.oa_03274;

  /* 03274 场景参考卡：
     简单/标准：skull -X（X=场上议程中最高的毁灭数）；cultist/tablet 再揭示一个；
       elder_thing -2。
     困难/专家：skull -X（X=场上议程毁灭总数）；cultist 所在地有带毁灭敌人即自动失败；
       tablet 未成功至少 1 即每个议程放 1 毁灭；elder_thing -3。
     后续失败效果在 testResolved 中结算。 */
  function bsHardMode(state) {
    const d = String((state && (state.difficulty || (state.flags && state.flags.difficulty))) || 'standard').toLowerCase();
    return d === 'hard' || d === 'expert';
  }
  bs.isHardMode = bsHardMode;
  bs.tokenRules = {
    skull(state) {
      const f = state.flags || {};
      if (bsHardMode(state)) {
        return -((Number(f.bsA) || 0) + (Number(f.bsC) || 0));
      }
      const x = Math.max(Number(f.bsA) || 0, Number(f.bsC) || 0);
      return -x;
    },
    cultist: 0,
    tablet: 0,
    elder_thing(state) { return bsHardMode(state) ? -3 : -2; }
  };
  bs.revealAnotherToken = (state, token) => token === 'cultist' || token === 'tablet';
  bs.forceFailToken = (state, token, inv) => {
    if (token !== 'cultist') return false;
    const flow = state.testFlow || {};
    const opts = flow.opts || {};
    const who = inv || (state.players || []).find((p) => p && p.id === flow.invId) || state.inv;
    if (bsHardMode(state)) {
      if (!who) return false;
      const here = (typeof E.helpers.enemiesAt === 'function')
        ? E.helpers.enemiesAt(state, who.location)
        : (state.enemies || []).filter((e) => e && e.location === who.location);
      return here.some((e) => e && (Number(e.doom) || 0) > 0);
    }
    const enemyId = opts.attackEnemyId || opts.evadeEnemyId;
    if (!enemyId) return false;
    const enemy = (state.enemies || []).find((e) => String(e.id) === String(enemyId));
    return !!(enemy && (Number(enemy.doom) || 0) > 0);
  };
  bs.hooks.setup = (state, payload) => {
    const rng = payload && typeof payload.rng === 'function' ? payload.rng : Math.random;
    const pile = rng() < 0.5 ? 'vortex' : 'flood';
    const north = bsPickPair(BS_PAIRS.north, rng);
    const outer = bsPickPair(BS_PAIRS.outer, rng);
    const broken = bsPickPair(BS_PAIRS.broken, rng);
    const choir = bsPickPair(BS_PAIRS.choir, rng);
    const chapel = pile === 'flood' ? '03296' : '03297';
    const abbey = pile === 'flood' ? '03299' : '03298';
    state.flags.bsVarPile = pile;
    state.flags.bsVarNorth = north;
    state.flags.bsVarOuter = outer;
    state.flags.bsVarBroken = broken;
    state.flags.bsVarChoir = choir;
    state.flags.bsVarChapel = chapel;
    state.flags.bsVarAbbey = abbey;

    const initial = ['03283', '03284', '03291', north, outer, broken];
    const keep = ['03283', '03284', '03291', north, outer, broken,
      choir, '03294', '03295', chapel, abbey];
    const removed = ['03285', '03286', '03287', '03288', '03289', '03290',
      '03292', '03293', '03296', '03297', '03298', '03299'].filter((id) => keep.indexOf(id) < 0);

    const links = {
      '03283': ['03284'],
      '03284': ['03283', outer, broken],
      '03291': [outer, broken, choir, '03294'],
      [outer]: ['03284', north, '03291'],
      [north]: [outer, broken],
      [broken]: ['03284', north, '03291'],
      [choir]: ['03291', '03294', '03295'],
      '03294': ['03291', choir, '03295'],
      '03295': [choir, '03294', chapel, abbey],
      [chapel]: ['03295', abbey],
      [abbey]: ['03295', chapel]
    };

    BS_LOCS.forEach((id) => {
      const loc = state.locations[id];
      if (!loc) return;
      loc.inPlay = initial.indexOf(id) >= 0;
      loc.revealed = initial.indexOf(id) >= 0;
      loc.links = keep.indexOf(id) >= 0 && links[id] ? links[id].slice() : [];
      loc.removed = removed.indexOf(id) >= 0;
    });
    if (state.locations['03291']) {
      state.locations['03291'].enterCostGroupClues = 3;
      state.locations['03291'].enterCostFrom = [broken];
    }

    state.flags.bsA = 0;
    state.flags.bsC = 0;
    state.flags.bsAStage = 1;
    state.flags.bsCStage = 1;
    state.flags.bsActPath = null;
    bsSyncTracks(state);
    /* 官方场景没有起始幕牌；3a/3c 放一边，只有 2a/2c 背面会把其中一张替换进场。 */
    state.act.none = true;
    state.act.cardId = null;
    state.act.target = null;
    state.act.label = '本场景没有幕牌';
    state.act.stage = 1;
    state.act.clues = 0;
  };

  bs.hooks.enterLocation = (state, payload) => {
    const loc = payload && payload.location;
    if (!loc) return;
    if (loc.id === '03289' && !state.pendingChoice) {
      const inv = payload.inv || state.inv;
      state.pendingChoice = {
        id: 'bs-stairs-omen', inv: inv && inv.id, invName: (inv && inv.name) || '',
        title: '垮塌的台阶', q: '进入垮塌的台阶：失去 1 个行动，或从遭遇弃牌堆顶抽 1 张「征兆」诡计。',
        options: [
          { key: 'action', label: '失去 1 个行动' },
          { key: 'omen', label: '抽 1 张「征兆」诡计' }
        ]
      };
      return;
    }
    if (loc.id === '03290' && !state.pendingChoice) {
      const inv = payload.inv || state.inv;
      const assets = ((inv && inv.assetInstances) || []).filter((a) => a && !a.faceDown);
      const options = assets.map((a, ix) => ({ key: 'asset:' + ix, label: '弃掉 ' + (a.name || a.id) }));
      options.push({ key: 'cultist', label: '抽 1 张「异教徒」敌人' });
      state.pendingChoice = {
        id: 'bs-stairs-cultist', inv: inv && inv.id, invName: (inv && inv.name) || '',
        title: '垮塌的台阶', q: '进入垮塌的台阶：弃掉 1 个你控制的支援，或从遭遇弃牌堆顶抽 1 张「异教徒」敌人。',
        options: options
      };
      return;
    }
    if (loc.id === '03291') {
      for (const id of bsAside(state)) if (state.locations[id]) {
        state.locations[id].inPlay = true;
        state.locations[id].revealed = true;
      }
      logAdd(state, '修道院教堂：5 个内院地点入场。');
    }
    if ((loc.id === (state.flags.bsVarChapel || '03296') || loc.id === (state.flags.bsVarAbbey || '03298'))
      && !Number(loc.clues)) bsCheckObjective(state);
  };

  function bsShuffle(state, arr) {
    const rng = (state && typeof state.rng === 'function') ? state.rng : Math.random;
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function bsTrackInfo(state, side, value, stage) {
    const a = side === 'a';
    const st = Math.max(1, Math.min(3, Number(stage) || 1));
    if (st >= 3) {
      return { side: side, cardId: a ? '03280' : '03277', name: a ? '天空失陷' : '水漫金山', doom: value, max: 8, stage: 3 };
    }
    if (st === 2) {
      const flood = state && state.flags.bsVarPile === 'flood';
      return { side: side, cardId: a ? (flood ? '03276b' : '03276a') : (flood ? '03279a' : '03279b'), name: a ? '风暴肆虐' : '悬空之物', doom: value, max: 6, stage: 2 };
    }
    return { side: side, cardId: a ? '03278' : '03275', name: a ? '仪式开始' : '浪潮汹涌', doom: value, max: 5, stage: 1 };
  }

  function bsSyncTracks(state) {
    const f = state.flags || {};
    const a = Math.max(0, Number(state.flags.bsA) || 0);
    const c = Math.max(0, Number(state.flags.bsC) || 0);
    const sa = Math.max(1, Math.min(3, Number(state.flags.bsAStage) || 1));
    const sc = Math.max(1, Math.min(3, Number(state.flags.bsCStage) || 1));
    const aClosed = !!f.bsAReplaced;
    const cClosed = !!f.bsCReplaced;
    const aLead = aClosed ? false : (cClosed ? true : (sa > sc || (sa === sc && a >= c)));
    state.agendaTracks = state.agendaTracks || {};
    state.agendaTracks.a = aClosed
      ? { side: 'a', cardId: '03281', name: '浪破路现', doom: 0, max: 0, stage: 3, replaced: true, act: true, lead: aLead }
      : Object.assign(bsTrackInfo(state, 'a', a, sa), { lead: aLead });
    state.agendaTracks.c = cClosed
      ? { side: 'c', cardId: '03282', name: '天开路现', doom: 0, max: 0, stage: 3, replaced: true, act: true, lead: !aLead }
      : Object.assign(bsTrackInfo(state, 'c', c, sc), { lead: !aLead });
    const lead = state.agendaTracks[aLead ? 'a' : 'c'];
    state.agenda.cardId = lead.cardId;
    state.agenda.name = lead.name;
    state.agenda.max = lead.max;
    state.agenda.doom = lead.doom;
    state.agenda.stage = lead.stage;
    return state.agendaTracks;
  }

  function bsOpenSides(state) {
    const f = state.flags || {};
    return ['a', 'c'].filter((s) => !f[s === 'a' ? 'bsAReplaced' : 'bsCReplaced']);
  }

  function bsDoomOnCards(state) {
    let n = 0;
    Object.keys(state.locations || {}).forEach((id) => {
      const l = state.locations[id];
      if (l && l.inPlay !== false && !l.removed) n += Number(l.doom) || 0;
    });
    (state.enemies || []).forEach((e) => { if (e.health > 0) n += Number(e.doom) || 0; });
    (state.assets || []).forEach((a) => { n += Number(a.doom) || 0; });
    (state.players || []).forEach((p) => {
      (p.assetInstances || []).forEach((a) => { n += Number(a.doom) || 0; });
    });
    return n;
  }

  function bsTotalDoom(state) {
    return (Number(state.flags.bsA) || 0) + (Number(state.flags.bsC) || 0) + bsDoomOnCards(state);
  }

  function bsCheckSpires(state) {
    const keep = [];
    (state.encounterAttachments || []).forEach((at) => {
      const loc = state.locations[at.location];
      if (!loc || (Number(loc.doom) || 0) <= 0) {
        if (loc) loc.spires = false;
        logAdd(state, '卡尔克萨尖塔：附属于地点已无毁灭，弃掉尖塔。');
      } else keep.push(at);
    });
    state.encounterAttachments = keep;
  }

  function bsClearCardDoom(state) {
    Object.keys(state.locations || {}).forEach((id) => {
      const l = state.locations[id];
      if (l && Number(l.doom)) l.doom = 0;
    });
    (state.enemies || []).forEach((e) => { if (Number(e.doom)) e.doom = 0; });
    (state.assets || []).forEach((a) => { if (Number(a.doom)) a.doom = 0; });
    (state.players || []).forEach((p) => {
      (p.assetInstances || []).forEach((a) => { if (Number(a.doom)) a.doom = 0; });
    });
    bsCheckSpires(state);
  }

  function bsSetAsideEncounter(state, key, cardId, name, extra, count) {
    if (!state.encounter || !state.encounter.deck) return 0;
    const n = Math.max(1, Number(count) || 1);
    state.encounter.deck = state.encounter.deck.concat(state.encounter.discard || []);
    state.encounter.discard = [];
    const have = state.encounter.deck.filter((c) => c && String(c.cardId) === String(cardId)).length;
    if (have >= n) {
      bsShuffle(state, state.encounter.deck);
      return 0;
    }
    const add = n - have;
    for (let i = 0; i < add; i++) {
      state.encounter.deck.push(Object.assign({
        id: cardId + '#setaside' + i,
        key: key,
        cardId: cardId,
        name: name,
        type: extra && extra.type ? extra.type : 'enemy',
        traits: extra && extra.traits ? extra.traits : ''
      }, extra || {}));
    }
    bsShuffle(state, state.encounter.deck);
    logAdd(state, '把 ' + add + ' 张「' + name + '」洗入遭遇牌堆。');
    return add;
  }

  function bsAshleighAtPorte(state) {
    if (state.flags.bsAshleighSlain || state.flags.lkAshleighSlain) return;
    if ((state.enemies || []).some((e) => e.key === 'bsAshleigh')) return;
    E.helpers.spawnEnemy(state, 'bsAshleigh', '03283');
    logAdd(state, '阿什莉·克拉克出现在晋升之门。');
  }

  function bsOpenActPath(state, side) {
    const s = side === 'c' ? 'c' : 'a';
    state.flags[s === 'a' ? 'bsAReplaced' : 'bsCReplaced'] = true;
    state.flags[s === 'a' ? 'bsA' : 'bsC'] = 0;
    state.flags.bsActPath = s === 'a' ? '03281' : '03282';
    state.act.cardId = state.flags.bsActPath;
    state.act.none = false;
    state.act.target = s === 'a' ? (state.flags.bsVarChapel || '03296') : (state.flags.bsVarAbbey || '03298');
    state.act.label = s === 'a' ? '第3幕 · 浪破路现' : '第3幕 · 天开路现';
    state.act.stage = s === 'a' ? 1 : 2;
    state.act.clues = 0;
    bsClearCardDoom(state);
    bsSyncTracks(state);
    logAdd(state, '本局第三幕为 ' + (s === 'a' ? '《浪破路现》' : '《天开路现》') + '，目标地点为 ' + state.act.target + '；' + s + ' 密谋牌库剩余部分被替换。');
    bsCheckObjective(state);
  }

  function bsMarkConvictionDoubt(state, side, stage, doom, cardId) {
    if (Number(stage) !== 1) return;
    const want = side === 'c' ? '03275' : '03278';
    if (String(cardId || '') !== want) return;
    if (Number(doom) <= 2) {
      state.flags.bsConviction = (Number(state.flags.bsConviction) || 0) + 1;
      logAdd(state, '1' + side + ' 背面：当前 ' + side + ' 议程毁灭不超过 2，战役日志记 1 个「确信」。');
    } else if (Number(doom) >= 3) {
      state.flags.bsDoubt = (Number(state.flags.bsDoubt) || 0) + 1;
      logAdd(state, '1' + side + ' 背面：当前 ' + side + ' 议程毁灭至少 3，战役日志记 1 个「疑惑」。');
    }
  }

  function bsAdvanceTrack(state, side) {
    const s = side === 'c' ? 'c' : 'a';
    const stage = Number(state.flags[s === 'a' ? 'bsAStage' : 'bsCStage']) || 1;
    const doom = Number(state.flags[s === 'a' ? 'bsA' : 'bsC']) || 0;
    const track = (state.agendaTracks || {})[s] || bsTrackInfo(state, s, doom, stage);
    if (stage >= 3) {
      if (!state.pendingResolution) {
        state.pendingResolution = { id: 'bs-r3', title: '黑星升起', text: '', choices: ['R3'] };
      }
      return;
    }
    const cardId = track.cardId;
    if (stage === 1) {
      bsMarkConvictionDoubt(state, s, stage, doom, cardId);
      if (s === 'a') {
        bsSetAsideEncounter(state, 'bsSeeker', '03301', '裂缝探求者', { key: 'bsSeeker', type: 'enemy', traits: '怪物. 拜亚基. 异教徒' }, 2);
        logAdd(state, '仪式开始推进：把弃牌堆与 2 张放一边的裂缝探求者洗入遭遇牌堆。');
      } else {
        bsSetAsideEncounter(state, 'bsTide', '03300', '潮汐骇物', { spawnAt: '03283', key: 'bsTide', type: 'enemy', traits: '怪物' }, 2);
        logAdd(state, '浪潮汹涌推进：把弃牌堆与 2 张放一边的潮汐骇物洗入遭遇牌堆。');
      }
    }
    if (stage === 2) {
      if (cardId === '03276a') {
        E.helpers.spawnEnemy(state, 'bsBeast', state.flags.bsVarAbbey || '03298');
        bsAshleighAtPorte(state);
        state.flags.bsAct3aRemoved = true;
        logAdd(state, '风暴肆虐背面：毕宿五的野兽出现在修道院塔楼，第三幕 3a 移出游戏。');
      } else if (cardId === '03276b') {
        bsOpenActPath(state, 'a');
        logAdd(state, '风暴肆虐背面：本局密谋牌库剩余部分替换为放一边的第三幕 3a。');
        return;
      } else if (cardId === '03279a') {
        E.helpers.spawnEnemy(state, 'bsBeast', state.flags.bsVarChapel || '03296');
        bsAshleighAtPorte(state);
        state.flags.bsAct3cRemoved = true;
        logAdd(state, '悬空之物背面：毕宿五的野兽出现在圣奥伯特礼拜堂，第三幕 3c 移出游戏。');
      } else if (cardId === '03279b') {
        bsOpenActPath(state, 'c');
        logAdd(state, '悬空之物背面：本局密谋牌库剩余部分替换为放一边的第三幕 3c。');
        return;
      }
    }
    state.flags[s === 'a' ? 'bsAStage' : 'bsCStage'] = stage + 1;
    state.flags[s === 'a' ? 'bsA' : 'bsC'] = 0;
    bsClearCardDoom(state);
    bsSyncTracks(state);
    logAdd(state, (s === 'a' ? 'a' : 'c') + ' 轨推进到阶段 ' + (stage + 1) + '（' + state.agendaTracks[s].cardId + '）。');
    if (state.pendingResolution || state.phase === 'ended') return;
    bsCheckAdvance(state);
  }

  function bsCheckAdvance(state) {
    if (state.pendingResolution || state.pendingChoice) return;
    const t = state.agendaTracks || bsSyncTracks(state);
    const f = state.flags || {};
    const aClosed = !!f.bsAReplaced;
    const cClosed = !!f.bsCReplaced;
    const other = bsDoomOnCards(state);
    const overA = !aClosed && Number(t.a.doom) + other >= Number(t.a.max);
    const overC = !cClosed && Number(t.c.doom) + other >= Number(t.c.max);
    if (!overA && !overC) { bsSyncTracks(state); bsCheckObjective(state); return; }
    if (overA && overC) {
      const inv = living(state)[0] || state.inv;
      state.pendingChoice = {
        id: 'bs-advance-side', inv: inv && inv.id, invName: (inv && inv.name) || '',
        title: '双密谋同时达到阈值',
        q: '两条密谋都达到毁灭阈值，先推进哪一条？',
        options: [
          { key: 'a', label: '推进 a 轨（' + t.a.name + '）' },
          { key: 'c', label: '推进 c 轨（' + t.c.name + '）' }
        ],
        data: { resumeMythos: !!state.mythosCtx }
      };
      return;
    }
    bsAdvanceTrack(state, overA ? 'a' : 'c');
  }

  bs.doomOnCards = bsDoomOnCards;
  bs.checkAdvance = bsCheckAdvance;
  bs.advanceTrack = bsAdvanceTrack;
  bs.farthestLocation = bsFarthestLocation;
  bs.farthestCandidates = bsFarthestCandidates;
  bs.checkObjective = bsCheckObjective;
  bs.openActPath = bsOpenActPath;
  bs.placeDoom = bsPlaceDoom;

  function bsPlaceDoom(state, side, n, opts) {
    opts = opts || {};
    const s = side === 'c' ? 'c' : 'a';
    if (bsOpenSides(state).indexOf(s) < 0) {
      logAdd(state, (s === 'a' ? 'a' : 'c') + ' 密谋牌库已被第三幕替换，不能再放置毁灭。');
      return;
    }
    const count = Math.max(1, Number(n) || 1);
    state.flags['bs' + (s === 'c' ? 'C' : 'A')] = (Number(state.flags['bs' + (s === 'c' ? 'C' : 'A')]) || 0) + count;
    if (opts.triggers !== false) {
      if (s === 'a') {
        if (state.flags.bsVarOuter === '03285') {
          living(state).forEach((p) => {
            if (p.location === '03285') E.helpers.takeDamage(state, p, 1);
          });
          logAdd(state, '有毁灭标记放置到 a 密谋：外城墙的调查员受到 1 点伤害。');
        }
      } else {
        if (state.flags.bsVarNorth === '03287') {
          living(state).forEach((p) => {
            if (p.location === '03287') E.helpers.takeHorror(state, p, 1);
          });
          logAdd(state, '有毁灭标记放置到 c 密谋：北部塔楼的调查员受到 1 点恐惧。');
        }
      }
    }
    bsSyncTracks(state);
    /* 只有卡面明写“此效果可能导致当前议程推进”的放毁灭才立即检查阈值。
       03292/03293 唱诗台、03284 环山大道、03283 晋升之门移动毁灭等不在此列。 */
    if (opts.advance) bsCheckAdvance(state);
  }


  function bsDoomToMost(state, inv) {
    const open = bsOpenSides(state);
    if (!open.length) return;
    if (open.length === 1) { bsPlaceDoom(state, open[0], 1); return; }
    const a = Number(state.flags.bsA) || 0;
    const c = Number(state.flags.bsC) || 0;
    if (a === c) {
      state.pendingChoice = {
        id: 'bs-doom', inv: inv && inv.id, invName: (inv && inv.name) || '',
        q: '两条密谋毁灭相同，选择在哪一条放置这 1 个毁灭？',
        options: [
          { key: 'a', label: '放在 a 密谋' },
          { key: 'c', label: '放在 c 密谋' }
        ]
      };
      return;
    }
    bsPlaceDoom(state, a > c ? 'a' : 'c');
  }

  function bsAddEncounter(state, key, cardId, name, extra) {
    return bsSetAsideEncounter(state, key, cardId, name, extra, 1);
  }

  function bsAdvance(state) {
    bsCheckAdvance(state);
  }

  function bsCheckObjective(state) {
    if (state.pendingResolution || !state.flags.bsActPath) return;
    const target = state.flags.bsActPath === '03281'
      ? (state.flags.bsVarChapel || '03296')
      : (state.flags.bsVarAbbey || '03298');
    if (!state.locations[target]) return;
    const allAt = living(state).length > 0
      && living(state).every((p) => p.location === target)
      && (!Number(state.locations[target].clues));
    if (!allAt) return;
    state.pendingResolution = state.flags.bsActPath === '03281'
      ? { id: 'bs-r1', title: '浪破路现', text: '', choices: ['R1'] }
      : { id: 'bs-r2', title: '天开路现', text: '', choices: ['R2'] };
  }

  bs.upkeepDrawBlocked = (state, inv, loc) => (state.enemies || []).some((e) => e
    && e.health > 0 && e.key === 'bsAshleigh' && e.location === inv.location);

  bs.hooks.testResolved = (state, payload) => {
    if (!payload) return;
    const hard = bsHardMode(state);
    const tokens = [payload.token, payload.token2];
    if (tokens.indexOf('tablet') >= 0
      && (!payload.success || (hard && Number(payload.successBy) < 1))) {
      const open = bsOpenSides(state);
      open.forEach((s) => bsPlaceDoom(state, s, 1));
      logAdd(state, '石碑标记：' + (payload.success
        ? '检定仅以 0 点成功，'
        : '检定失败，') + '在每个议程上放 1 个毁灭。');
    }
    if (!payload.success && tokens.indexOf('elder_thing') >= 0) {
      bsElderThingByakhee(state, payload.inv);
    }
  };

  function bsElderThingByakhee(state, inv) {
    const pool = (state.encounter && Array.isArray(state.encounter.deck) ? state.encounter.deck : [])
      .concat(state.encounter && Array.isArray(state.encounter.discard) ? state.encounter.discard : [])
      .filter((c) => c && c.type === 'enemy' && String(c.traits || '').indexOf('拜亚基') >= 0);
    if (!pool.length) {
      logAdd(state, '古神标记：遭遇牌堆和弃牌堆中没有拜亚基敌人。');
      return;
    }
    bsPause(state, inv, {
      id: 'bs-elder-byakhee', title: '古神标记',
      q: '从遭遇牌堆/弃牌堆中搜索并抽取 1 张拜亚基敌人：',
      options: pool.map((c, i) => ({ key: String(i), label: c.name })),
      data: { cards: pool }
    });
  }

  bs.hooks.investigate = (state, payload) => {
    const loc = (payload && payload.location) || {};
    if (!payload || !payload.success) return;
    if (loc.id === '03284' && (Number(state.flags.lastTestMargin) || 0) <= 1) {
      logAdd(state, '环山大道：检定成功且至多超过难度 1 点，在毁灭最多的密谋上放 1 毁灭。');
      bsDoomToMost(state, payload.inv);
    }
    if (!Number(loc.clues)) bsCheckObjective(state);
  };

  bs.hooks.moveAllowed = (state, inv, from, to) => {
    if (!to) return true;
    if (to.id === (state.flags.bsVarChapel || '03297') && !state.flags.bsGuide) {
      logAdd(state, '圣奥伯特礼拜堂：还没有找到向导，无法进入。');
      return false;
    }
    if (to.id === (state.flags.bsVarAbbey || '03298') && !state.flags.bsKey) {
      logAdd(state, '修道院塔楼：还没有找到塔楼钥匙，无法进入。');
      return false;
    }
    return true;
  };

  bs.investigateBlocked = () => '';

  /* 03296/03298 只限制“发现线索”，调查行动本身仍然可以进行；
     条件不满足时把本次线索量归零，检定/行动费用照常结算。 */
  bs.hooks.wouldGainClues = (state, ctx) => {
    if (!ctx || !ctx.location || !ctx.inv) return;
    ctx.reduce = Number(ctx.reduce) || 0;
    const loc = ctx.location;
    if (loc.id === '03296') {
      const sanity = (Number(ctx.inv.sanity) || 0) - (Number(ctx.inv.horror) || 0);
      if (sanity > 3) {
        ctx.reduce = Number(ctx.amount) || 0;
        logAdd(state, '圣奥伯特礼拜堂：剩余神智超过 3，本次不能发现线索。');
      }
    }
    if (loc.id === '03298' && (ctx.inv.hand || []).length > 0) {
      ctx.reduce = Number(ctx.amount) || 0;
      logAdd(state, '修道院塔楼：手牌不为空，本次不能发现线索。');
    }
  };

  bs.afterCommit = (state, inv, flow, entries, commit) => {
    if (!inv || inv.location !== '03286' || state.flags.bsVarOuter !== '03286') return;
    /* 卡面比较的是“当前 a 议程”和“当前 c 议程”。任一轨被第三幕替换后，
       那条轨已经没有议程，条件不成立。 */
    if (state.flags.bsAReplaced || state.flags.bsCReplaced) return;
    const a = Number(state.flags.bsA) || 0;
    const c = Number(state.flags.bsC) || 0;
    if (c <= a) return;
    flow.commitBonus *= 2;
    logAdd(state, '外城墙：c 密谋毁灭多于 a，投入卡牌技能图标翻倍。');
  };

  bs.testDifficultyModifier = (state, inv, stat, ctx) => {
    if (!inv || inv.location !== '03288' || state.flags.bsVarNorth !== '03288') return 0;
    if (state.flags.bsAReplaced || state.flags.bsCReplaced) return 0;
    return (Number(state.flags.bsA) || 0) > (Number(state.flags.bsC) || 0) ? -1 : 0;
  };

  bs.enemyFightBonus = (state, enemy) => {
    if (!enemy || String(enemy.traits || '').indexOf('怪物') < 0) return 0;
    const t = state.agendaTracks || {};
    const a = t.a || {};
    const c = t.c || {};
    /* 03280 天空失陷（a 3）与 03279a/b 悬空之物（c 2）让怪物战斗 +1。
       03277 水漫金山（c 3）不给战斗加成。 */
    return ((Number(a.stage) || 1) >= 3 || (Number(c.stage) || 1) === 2) ? 1 : 0;
  };

  bs.encounterSurge = (state, inv, card) => {
    if (!card || card.name !== '远古恶灵') return false;
    if (state.pendingChoice || state.testFlow) return false;
    const t = state.agendaTracks || {};
    const a = t.a || {};
    const c = t.c || {};
    /* 03276 风暴肆虐（a 2）与 03277 水漫金山（c 3）让每张远古恶灵获得涌动。 */
    if (!((Number(a.stage) || 1) === 2 || (Number(c.stage) || 1) >= 3)) return false;
    logAdd(state, '远古恶灵获得涌动。');
    return true;
  };

  bs.shroudModifier = (state, inv, loc, base) => {
    if (!loc || loc.id !== '03291') return base;
    const f = state.flags || {};
    /* 卡面：场上有两个议程且议程编号不同。a/c 两轨都未被第三幕替换时，
       编号必然不同（1a/1c、2a/2c…）；一旦一轨被替换成幕牌，就不再是“两个议程”。 */
    if (!f.bsAReplaced && !f.bsCReplaced) return base + 2;
    return base;
  };

  function bsChoirAbility(side, healKey, heal) {
    return (state, inv) => {
      if (!inv) return { ok: false, msg: '没有调查员' };
      if (state.flags[healKey]) return { ok: false, msg: '本场游戏已经使用过' };
      state.flags[healKey] = true;
      const done = Math.min(2, Number(inv[heal]) || 0);
      inv[heal] = Math.max(0, (Number(inv[heal]) || 0) - done);
      bsPlaceDoom(state, side, 1);
      logAdd(state, '哥特式唱诗台：在当前 ' + side + ' 密谋上放 1 毁灭，治愈 ' + done + ' 点' + (heal === 'damage' ? '伤害' : '恐惧') + '。');
      return { text: '哥特式唱诗台已使用（每场一次）' };
    };
  }
  bs.locationAbilities['03292'] = bs.locationAbilities['03292'] || {};
  bs.locationAbilities['03292'].use = bsChoirAbility('a', 'bsChoirHeal', 'damage');
  bs.locationAbilities['03292'].provokesAoO = true;
  bs.locationAbilities['03293'] = bs.locationAbilities['03293'] || {};
  bs.locationAbilities['03293'].use = bsChoirAbility('c', 'bsChoirFear', 'horror');
  bs.locationAbilities['03293'].provokesAoO = true;

  bs.hooks.mythosPhaseEnd = (state) => {
    if (state.pendingResolution || state.pendingChoice || state.phase === 'ended') return;
    const inv = living(state)[0];
    if (!inv) return;
    const open = bsOpenSides(state);
    if (!open.length) return;
    if (open.length === 1) {
      bsPlaceDoom(state, open[0], 1, { advance: true });
      logAdd(state, '神话阶段结束：' + open[0] + ' 密谋是唯一未被替换的议程，毁灭放在该轨。');
      return;
    }
    state.pendingChoice = {
      id: 'bs-doom',
      inv: inv.id,
      invName: inv.name,
      title: '神话阶段结束',
      q: '这 1 个毁灭标记放在哪条密谋上？',
      options: open.map((s) => ({
        key: s,
        label: '放在 ' + s + ' 密谋（' + ((state.agendaTracks || {})[s] || {}).name + '）'
      })),
      data: { resumeMythos: true }
    };
  };
  /* 引擎只在神话阶段末触发一次。 */

  bs.locationAbilities['03283'].use = (state, inv) => {    const a = Number(state.flags.bsA) || 0;
    const c = Number(state.flags.bsC) || 0;
    const options = [];
    if (a > 0 && !state.flags.bsCReplaced) options.push({ key: 'a2c', label: '从 a 密谋移 1 毁灭到 c' });
    if (c > 0 && !state.flags.bsAReplaced) options.push({ key: 'c2a', label: '从 c 密谋移 1 毁灭到 a' });
    if (!options.length) return { ok: false, msg: '没有可移动的毁灭标记（目标密谋可能已被第三幕替换）' };
    state.pendingChoice = { id: 'bs-shift', inv: inv.id, invName: inv.name, q: '把 1 个毁灭从哪条密谋移到哪条？', options };
    return { text: '晋升之门：选择要移动的毁灭标记' };
  };
  bs.locationAbilities['03283'].provokesAoO = true;

  bs.agendaFast = (state, inv, side) => {
    const s = side === 'c' ? 'c' : 'a';
    if (bsOpenSides(state).indexOf(s) < 0) return { ok: false, msg: '这条密谋牌库已被第三幕替换' };
    const track = (state.agendaTracks || {})[s] || {};
    const cardId = String(track.cardId || '');
    const fastCards = ['03278', '03275', '03276a', '03276b', '03279a', '03279b'];
    if (fastCards.indexOf(cardId) < 0) return { ok: false, msg: '当前密谋没有快速能力' };
    const fastKey = 'bsFastRound' + (s === 'c' ? 'C' : 'A');
    if (state.flags[fastKey] === state.round) return { ok: false, msg: '本轮的快速能力已经使用过' };
    const group = living(state);
    const need = Math.max(1, group.length);
    const sum = group.reduce((n, p) => n + (Number(p.clues) || 0), 0);
    if (sum < need) return { ok: false, msg: '团队需要共同花费 ' + need + ' 个线索' };
    let due = need;
    group.forEach((p) => {
      const take = Math.min(due, Number(p.clues) || 0);
      p.clues -= take;
      due -= take;
    });
    state.flags[fastKey] = state.round;
    bsPlaceDoom(state, s, 1, { advance: true });
    /* 1a 仪式开始：抽 1 张；1c 浪潮汹涌：2 资源。
       2a 风暴肆虐：2 资源；2c 悬空之物：抽 1 张。 */
    if (cardId === '03275' || cardId === '03276a' || cardId === '03276b') {
      group.forEach((p) => { p.resources = (Number(p.resources) || 0) + 2; });
      logAdd(state, track.name + '：团队花 ' + need + ' 线索，' + s + ' 密谋 +1 毁灭，每位调查员获得 2 资源。');
    } else {
      group.forEach((p) => E.helpers.drawCards(state, p, 1));
      logAdd(state, track.name + '：团队花 ' + need + ' 线索，' + s + ' 密谋 +1 毁灭，每位调查员抽 1 张牌。');
    }
    return { ok: true, state: state };
  };

  /* 03274 没有任何“移除议程毁灭”的官方能力；
     之前那枚每场一次按钮是误加的，不保留。 */

  bs.encounterSpawnGuard = (state, card, inv) => {
    if (!card || card.key !== 'bsTide') return false;
    const pool = ['03283', state.flags.bsVarChapel || '03296'].filter((id) => state.locations[id] && state.locations[id].inPlay !== false);
    if (pool.length <= 1) {
      E.helpers.spawnEnemy(state, 'bsTide', pool[0] || '03283');
      logAdd(state, '潮汐骇物出现在' + ((state.locations[pool[0]] || {}).name || '晋升之门') + '。');
      return true;
    }
    if (!state.pendingChoice) {
      state.pendingChoice = {
        id: 'bs-tide-spawn', inv: inv && inv.id, invName: (inv && inv.name) || '',
        title: '潮汐骇物', q: '潮汐骇物在晋升之门或圣奥伯特礼拜堂生成。选择生成地点：',
        options: pool.map((id) => ({ key: id, label: state.locations[id].name }))
      };
    }
    return true;
  };

  bs.parleyFor = (state, inv, enemy) => {
    if (!enemy || enemy.key !== 'bsSeeker') return false;
    bsPlaceDoom(state, 'a', 1);
    bsPlaceDoom(state, 'c', 1);
    E.helpers.takeHorror(state, inv, 2);
    state.enemies = (state.enemies || []).filter((e) => e.id !== enemy.id);
    logAdd(state, inv.name + ' 与裂缝探求者谈判：在每个密谋放 1 毁灭、受 2 恐惧，弃掉裂缝探求者。');
    return { ok: true, state: state };
  };

  bs.hooks.enemyAttacked = (state, payload) => {
    const enemy = payload && payload.enemy;
    const target = payload && payload.target;
    if (!enemy || enemy.key !== 'bsSeeker' || !target || target.defeated || state.pendingChoice) return;
    state.pendingChoice = {
      id: 'bs-rift', inv: target.id, invName: target.name, title: '裂缝探求者',
      q: '裂缝探求者攻击后：额外受 1 伤害和 1 恐惧，还是在每个密谋上放 1 毁灭？',
      options: [
        { key: 'extra', label: '额外受 1 伤害和 1 恐惧' },
        { key: 'doom', label: '在每个密谋上放 1 毁灭' }
      ]
    };
  };

  bs.hooks.choiceResolved = (state, payload) => {
    if (!payload) return;
    const owner = (state.players || []).find((p) => String(p.id) === String(payload.inv)) || state.inv;
    if (payload.id === 'bs-stairs-omen') {
      if (payload.choice === 'omen') {
        E.runOps(state, owner, [{ encounterDiscardTrait: '征兆' }]);
      } else if (owner) {
        owner.actions = Math.max(0, (Number(owner.actions) || 0) - 1);
        logAdd(state, owner.name + ' 在垮塌的台阶失去 1 个行动。');
      }
      return;
    }
    if (payload.id === 'bs-stairs-cultist') {
      if (payload.choice === 'cultist') {
        E.runOps(state, owner, [{ encounterDiscardTrait: '异教徒' }]);
      } else if (owner && /^asset:/.test(String(payload.choice))) {
        const ix = Number(String(payload.choice).split(':')[1]);
        const asset = (owner.assetInstances || [])[ix];
        if (asset && !asset.faceDown) {
          owner.assetInstances.splice(ix, 1);
          owner.discard.push(asset.id);
          logAdd(state, owner.name + ' 在垮塌的台阶弃掉支援「' + (asset.name || asset.id) + '」。');
        }
      }
      return;
    }
    if (payload.id === 'bs-tide-spawn') {
      const at = state.locations[payload.choice] ? payload.choice : '03283';
      E.helpers.spawnEnemy(state, 'bsTide', at);
      logAdd(state, '潮汐骇物出现在' + ((state.locations[at] || {}).name || at) + '。');
      return;
    }
    if (payload.id === 'bs-mask-farthest') {
      const pending = state.bsMaskSummon || {};
      const at = state.locations[payload.choice] ? payload.choice
        : ((pending.candidates || [])[0] || '03283');
      state.bsMaskSummon = null;
      bsSpawnMaskFrom(state, at, pending.where || 'out-of-play 区');
      return;
    }
    if (payload.id === 'bs-rift') {
      if (payload.choice === 'doom') {
        bsPlaceDoom(state, 'a', 1);
        bsPlaceDoom(state, 'c', 1);
        logAdd(state, '裂缝探求者攻击后：在每个密谋上放 1 毁灭。');
      } else if (owner) {
        E.helpers.takeDamage(state, owner, 1);
        E.helpers.takeHorror(state, owner, 1);
        logAdd(state, '裂缝探求者攻击后：' + owner.name + ' 额外受 1 伤害和 1 恐惧。');
      }
      return;
    }
    if (payload.id === 'bs-doom') {
      const side = payload.choice === 'c' ? 'c' : 'a';
      logAdd(state, '神话阶段结束：1 个毁灭放在 ' + side + ' 密谋。');
      bsPlaceDoom(state, side, 1, { advance: true });
      return;
    }
    if (payload.id === 'bs-advance-side') {
      const side = payload.choice === 'c' ? 'c' : 'a';
      logAdd(state, '两条密谋同时达到阈值：先推进 ' + side + ' 轨。');
      bsAdvanceTrack(state, side);
      bsCheckAdvance(state);
      return;
    }
    if (payload.id === 'bs-stars') {
      if (payload.choice === 'a' || payload.choice === 'c') {
        bsPlaceDoom(state, payload.choice, 1, { advance: true });
        logAdd(state, '黑星升起：1 个毁灭放在 ' + payload.choice + ' 密谋。');
      } else if (owner) {
        const by = Math.max(0, Number((payload.data || {}).by) || 0);
        if (by > 0) E.helpers.takeHorror(state, owner, by);
        logAdd(state, '黑星升起：' + owner.name + ' 受 ' + by + ' 点恐惧。');
      }
      return;
    }
    if (payload.id === 'bs-current-doom') {
      const side = payload.choice === 'c' ? 'c' : 'a';
      bsPlaceDoom(state, side, 1, { advance: true });
      logAdd(state, '远古恶灵：1 个毁灭放在 ' + side + ' 密谋。');
      return;
    }
    if (payload.id === 'bs-hunted') {
      const data = payload.data || {};
      const chosen = (data.revealed || [])[Number(payload.choice)] || null;
      const rest = (data.revealed || []).filter((c, i) => i !== Number(payload.choice));
      if (chosen) {
        E.helpers.resolveEncounterCard(state, chosen, state.rng || Math.random, owner || state.inv);
        logAdd(state, '被拜亚基追猎：抽取「' + chosen.name + '」。');
      }
      if (state.encounter && state.encounter.deck) {
        state.encounter.deck = state.encounter.deck.concat(rest);
        bsShuffle(state, state.encounter.deck);
      }
      return;
    }
    if (payload.id === 'bs-chanting') {
      const data = payload.data || {};
      const hit = (data.candidates || []).find((c) => String(c.id) === String(payload.choice));
      if (hit) {
        if (state.encounter && Array.isArray(state.encounter.deck)) {
          state.encounter.deck = state.encounter.deck.filter((c) => String(c.id) !== String(hit.id));
        }
        if (state.encounter && Array.isArray(state.encounter.discard)) {
          state.encounter.discard = state.encounter.discard.filter((c) => String(c.id) !== String(hit.id));
        }
        const enemyKey = String(hit.cardId) === '01170' ? 'bsWizard' : 'bsAcolyte';
        const playable = Object.assign({}, hit, { enemy: hit.enemy || enemyKey });
        E.helpers.resolveEncounterCard(state, playable, state.rng || Math.random, owner || state.inv);
        if (state.encounter && state.encounter.deck) bsShuffle(state, state.encounter.deck);
        logAdd(state, '神秘吟唱：抽出「' + hit.name + '」。');
      }
      return;
    }
    if (payload.id === 'bs-elder-byakhee') {
      const data = payload.data || {};
      const card = (data.cards || [])[Number(payload.choice)] || null;
      if (card) {
        if (state.encounter && Array.isArray(state.encounter.deck)) {
          state.encounter.deck = state.encounter.deck.filter((c) => String(c.id) !== String(card.id));
        }
        if (state.encounter && Array.isArray(state.encounter.discard)) {
          state.encounter.discard = state.encounter.discard.filter((c) => String(c.id) !== String(card.id));
        }
        E.helpers.resolveEncounterCard(state, card, state.rng || Math.random, owner || state.inv);
        logAdd(state, '古神标记：抽出「' + card.name + '」。');
      }
      return;
    }
    if (payload.id === 'bs-chapel-horror') {
      if (owner) {
        const n = Math.max(0, Math.min(3, Number(payload.choice) || 0));
        if (n > 0) E.helpers.takeHorror(state, owner, n);
        logAdd(state, '圣奥伯特礼拜堂：' + owner.name + ' 承受 ' + n + ' 点恐惧。');
      }
      return;
    }
    if (payload.id === 'bs-merge-discard') {
      if (!owner) return;
      const keys = Array.isArray(payload.choice) ? payload.choice : [payload.choice];
      const idx = keys.map((k) => Number(String(k).split(':')[1])).filter((n) => Number.isInteger(n)).sort((a, b) => b - a);
      idx.forEach((i) => {
        if (owner.hand && owner.hand[i] != null) owner.discard.push(owner.hand.splice(i, 1)[0]);
      });
      logAdd(state, '世界融合：' + owner.name + ' 弃掉 ' + idx.length + ' 张手牌。');
      return;
    }
    if (payload.id === 'bs-abbey-discard') {
      if (!owner) return;
      const keys = Array.isArray(payload.choice) ? payload.choice : [payload.choice];
      const idx = keys.map((k) => Number(String(k).split(':')[1])).filter((n) => Number.isInteger(n)).sort((a, b) => b - a);
      idx.forEach((i) => {
        if (owner.hand && owner.hand[i] != null) owner.discard.push(owner.hand.splice(i, 1)[0]);
      });
      logAdd(state, '修道院塔楼：' + owner.name + ' 弃掉 ' + idx.length + ' 张手牌。');
      return;
    }
    if (payload.id === 'bs-shift') {
      if (payload.choice === 'a2c') {
        state.flags.bsA = Math.max(0, (state.flags.bsA || 0) - 1);
        bsPlaceDoom(state, 'c', 1, { triggers: false });
      } else {
        state.flags.bsC = Math.max(0, (state.flags.bsC || 0) - 1);
        bsPlaceDoom(state, 'a', 1, { triggers: false });
      }
      const here = state.locations['03283'];
      if (here) here.clues = (Number(here.clues) || 0) + 2;
      logAdd(state, '晋升之门：移动 1 个毁灭（不是放置），并放置 2 个线索。');
    }
  };


  function bsPause(state, inv, choice) {
    if (!choice) return;
    choice.inv = inv && inv.id;
    choice.invName = (inv && inv.name) || '';
    choice.data = Object.assign({ resumeMythos: !!state.mythosCtx }, choice.data || {});
    state.pendingChoice = choice;
  }

  function bsFarthestCandidates(state, fallback) {
    const locs = Object.keys(state.locations || {}).filter((id) => {
      const l = state.locations[id];
      return l && l.inPlay !== false && !l.removed;
    });
    const starts = living(state).filter((p) => !p.resigned && state.locations[p.location])
      .map((p) => p.location);
    if (!locs.length || !starts.length) return [fallback || locs[0] || '03283'];
    const dist = {};
    const queue = [];
    starts.forEach((id) => {
      if (dist[id] === undefined) { dist[id] = 0; queue.push(id); }
    });
    while (queue.length) {
      const id = queue.shift();
      const loc = state.locations[id];
      if (!loc) continue;
      (loc.links || []).forEach((next) => {
        const nl = state.locations[next];
        if (!nl || nl.inPlay === false || nl.removed || dist[next] !== undefined) return;
        dist[next] = dist[id] + 1;
        queue.push(next);
      });
    }
    let bestDist = -1;
    const candidates = [];
    locs.forEach((id) => {
      const d = dist[id] === undefined ? 1000 : dist[id];
      if (d > bestDist) { bestDist = d; candidates.length = 0; candidates.push(id); }
      else if (d === bestDist) candidates.push(id);
    });
    return candidates.length ? candidates : [fallback || '03283'];
  }

  function bsFarthestLocation(state, fallback) {
    return bsFarthestCandidates(state, fallback)[0];
  }

  /* 官方规则 2.16：最远地点按“到任一调查员的最短移动距离”取最大值；
     平局由首席调查员选择。若首席已退出，则由仍在场的首位调查员选择。 */
  function bsLeadInvestigator(state) {
    const lead = (state.players || []).find((p) => p && String(p.id) === String(state.hostId));
    if (lead && !lead.defeated && !lead.resigned) return lead;
    return living(state).find((p) => !p.defeated && !p.resigned) || null;
  }

  function bsMaskInPlay(state) {
    return (state.enemies || []).some((e) => e && e.health > 0 && (e.key === 'bsMask' || String(e.cardId || '') === '03059'));
  }

  function bsTakeMask(list) {
    if (!Array.isArray(list)) return false;
    const ix = list.findIndex((x) => String(x) === '03059'
      || (x && (String(x.cardId || '') === '03059' || String(x.id || '') === '03059')));
    if (ix < 0) return false;
    list.splice(ix, 1);
    return true;
  }

  function bsSpawnMaskFrom(state, at, where) {
    E.helpers.spawnEnemy(state, 'bsMask', at);
    logAdd(state, '苍白面具之人从 ' + where + '被找出，按生成规则出现在最远地点 ' + ((state.locations[at] || {}).name || at) + '。');
  }

  function bsSummonMask(state, inv) {
    if (bsMaskInPlay(state)) return true;
    let bearer = null;
    let from = null;
    for (const p of (state.players || [])) {
      if (!p) continue;
      const di = (p.deck || []).indexOf('03059');
      if (di >= 0) { bearer = p; from = '牌库'; p.deck.splice(di, 1); break; }
      const ci = (p.discard || []).indexOf('03059');
      if (ci >= 0) { bearer = p; from = '弃牌堆'; p.discard.splice(ci, 1); break; }
      const hi = (p.hand || []).indexOf('03059');
      if (hi >= 0) { bearer = p; from = '手牌'; p.hand.splice(hi, 1); break; }
    }
    let outZone = null;
    if (!bearer) {
      const zones = [
        { key: 'setAside', name: '放一边区', list: state.setAsideCards },
        { key: 'outOfPlay', name: 'out-of-play 区', list: state.outOfPlay },
        { key: 'victory', name: '胜利区', list: state.victoryDisplay },
        { key: 'gameRemoved', name: '移除区', list: state.gameRemoved },
        { key: 'setAsideEnemies', name: '放一边敌人区', list: state.setAsideEnemies },
        { key: 'exploration', name: '探索放一边区', list: state.explorationSetAside }
      ];
      for (const z of zones) {
        if (bsTakeMask(z.list)) { outZone = z; break; }
      }
    }
    if (!bearer && !outZone) {
      logAdd(state, '苍白面具之人不在任何调查员的牌库、弃牌堆、手牌或 out-of-play 区域中。');
      return false;
    }
    if (bearer) bsShuffle(state, bearer.deck || []);
    const where = bearer
      ? ((bearer.name || '调查员') + ' 的' + from)
      : ((outZone && outZone.name) || 'out-of-play 区');
    const candidates = bsFarthestCandidates(state, (inv && inv.location) || '03283');
    if (candidates.length > 1) {
      const lead = bsLeadInvestigator(state);
      if (lead && !state.pendingChoice) {
        state.bsMaskSummon = { where: where, candidates: candidates };
        bsPause(state, lead, {
          id: 'bs-mask-farthest',
          title: '苍白面具之人的生成地点',
          q: '多个地点到最近调查员的距离相同，由首席调查员选择生成地点：',
          options: candidates.map((id) => ({ key: id, label: (state.locations[id] || {}).name || id })),
          data: { cardId: 'bsMaskFarthest' }
        });
        return true;
      }
    }
    bsSpawnMaskFrom(state, candidates[0], where);
    return true;
  }

  function bsSpiresAction() {
    return {
      label: '[行动] 调查卡尔克萨尖塔：智力(地点隐藏值+2)，成功移除 1 毁灭',
      cost: 1,
      can(state, inv, loc) {
        if (!loc || !loc.spires) return '这里没有卡尔克萨尖塔';
        return null;
      },
      use(state, inv, loc, rng) {
        const diff = Number(loc.shroud) || 0;
        E.helpers.runTestThen(state, 'int', diff, rng || Math.random, { inv: inv }, (ok) => {
          if (!ok) { logAdd(state, '卡尔克萨尖塔调查失败。'); return; }
          loc.doom = Math.max(0, (Number(loc.doom) || 0) - 1);
          bsCheckSpires(state);
          bsSyncTracks(state);
          logAdd(state, '调查卡尔克萨尖塔成功：移除此处 1 个毁灭（不发现线索）。');
        });
        return { text: '调查卡尔克萨尖塔' };
      }
    };
  }

  function bsChapelAction() {
    return {
      label: '[行动] 圣奥伯特礼拜堂：承受至多 3 点恐惧',
      cost: 1,
      provokesAoO: true,
      use(state, inv) {
        bsPause(state, inv, {
          id: 'bs-chapel-horror', title: '圣奥伯特礼拜堂',
          q: '选择承受多少点恐惧（0–3）：',
          options: [0, 1, 2, 3].map((n) => ({ key: String(n), label: n + ' 点恐惧' }))
        });
        return { text: '选择承受的恐惧数量' };
      }
    };
  }

  function bsAbbeyAction() {
    return {
      label: '[行动] 修道院塔楼：弃至多 3 张手牌',
      cost: 1,
      provokesAoO: true,
      use(state, inv) {
        const hand = inv.hand || [];
        if (!hand.length) return { text: '手牌为空，无法弃牌' };
        bsPause(state, inv, {
          id: 'bs-abbey-discard', title: '修道院塔楼',
          q: '选择要弃掉的手牌（0–3 张）：',
          options: hand.map((id, i) => ({ key: 'card:' + i, label: (E.CARDS[id] && E.CARDS[id].name) || id })),
          multi: { min: 0, max: Math.min(3, hand.length) }
        });
        return { text: '选择要弃掉的手牌' };
      }
    };
  }

  bs.locationAbilityFor = (state, loc, inv) => {
    if (!loc) return null;
    if (loc.spires) return bsSpiresAction();
    if (loc.id === '03296') return bsChapelAction();
    if (loc.id === '03298') return bsAbbeyAction();
    const ab = (loc.ability && typeof loc.ability.use === 'function')
      ? loc.ability
      : ((bs.locationAbilities || {})[loc.id] || loc.ability || null);
    if (!ab) return null;
    if (loc.id === '03294' || loc.id === '03295') {
      if (Number(loc.clues) > 0) {
        return Object.assign({}, ab, {
          can: () => (loc.id === '03294' ? '回廊还有线索，必须先取走线索' : '骑士大厅还有线索，必须先取走线索')
        });
      }
    }
    return ab;
  };

  bs.hooks.enemyEvaded = (state, payload) => {
    const enemy = payload && payload.enemy;
    const inv = payload && payload.inv;
    if (!enemy || enemy.key !== 'bsHali' || !inv) return;
    const margin = state.lastTest && (state.lastTest.margin != null)
      ? Number(state.lastTest.margin)
      : Math.max(0, (Number(state.lastTest && state.lastTest.total) || 0) - (Number(state.lastTest && state.lastTest.difficulty) || 0));
    if (margin <= 2) {
      E.helpers.takeHorror(state, inv, 1);
      logAdd(state, '成功闪避哈利的后代至多 2 点：' + inv.name + ' 受 1 点恐惧。');
    }
  };

  E.registerEncounterEffect('bsFlood', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'agi', 3, rng, { inv: inv }, (success) => {
      if (success) return;
      const stage = Number(state.flags.bsAStage) || 1;
      const n = state.flags.bsActPath === '03281' ? 3 : stage;
      E.helpers.takeDamage(state, inv, n);
      inv.actions = Math.max(0, (Number(inv.actions) || 0) - n);
      logAdd(state, '洪水肆虐：受 ' + n + ' 点伤害并失去 ' + n + ' 个行动。');
    });
  });

  E.registerEncounterEffect('bsMerge', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 3, rng, { inv: inv }, (success) => {
      if (success) return;
      const stage = Number(state.flags.bsCStage) || 1;
      const n = state.flags.bsActPath === '03282' ? 3 : stage;
      E.helpers.takeHorror(state, inv, n);
      if ((inv.hand || []).length <= n) {
        for (let i = 0; i < n && inv.hand.length; i++) inv.discard.push(inv.hand.pop());
      } else {
        bsPause(state, inv, {
          id: 'bs-merge-discard', title: '世界融合',
          q: '从手牌中选择弃掉 ' + n + ' 张：',
          options: inv.hand.map((id, i) => ({ key: 'card:' + i, label: (E.CARDS[id] && E.CARDS[id].name) || id })),
          multi: { min: n, max: n }
        });
      }
      logAdd(state, '世界融合：受 ' + n + ' 点恐惧并弃 ' + n + ' 张手牌。');
    });
  });

  /* 03088 毕宿五的野兽：分配伤害/恐惧时必须先尽量填满一张卡（assignMax）。 */
  bs.supportAssignmentOptions = function(state, enemy, target) {
    if (!enemy || enemy.key !== 'bsBeast' || !target || !Array.isArray(target.soakAssets)) return [];
    return target.soakAssets
      .map(function(sa, index) { return { index: index, asset: sa }; })
      .filter(function(x) { return x.asset && ((Number(x.asset.health) || 0) > 0 || (Number(x.asset.sanity) || 0) > 0); });
  };

  E.registerEncounterEffect('bsStarRise', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'int', 4, rng, { inv: inv }, (success) => {
      if (success) return;
      const by = Math.max(1, Number(state.lastTest && state.lastTest.by) || 1);
      bsPause(state, inv, {
        id: 'bs-stars', title: '黑星升起',
        q: '失败 ' + by + ' 点：在一条密谋放 1 毁灭，还是承受 ' + by + ' 点恐惧？',
        options: bsOpenSides(state).map((s) => ({ key: s, label: s + ' 密谋放 1 毁灭' }))
          .concat([{ key: 'horror', label: '承受 ' + by + ' 点恐惧' }]),
        data: { by: by }
      });
    });
  });

  E.registerEncounterEffect('bsSpires', (state, card, rng, inv) => {
    const loc = state.locations[inv.location];
    if (!loc) return;
    loc.spires = true;
    loc.doom = (Number(loc.doom) || 0) + 2;
    state.encounterAttachments = state.encounterAttachments || [];
    state.encounterAttachments.push({ cardId: '03091', name: '卡尔克萨尖塔', location: loc.id });
    logAdd(state, '卡尔克萨尖塔附属于' + loc.name + '，并放置 2 个毁灭。');
  });

  E.registerEncounterEffect('bsTwisted', (state, card, rng, inv) => {
    const total = bsTotalDoom(state);
    if (total <= 0) {
      logAdd(state, '扭曲于他的意志：场上没有毁灭，获得涌动。');
      E.helpers.drawEncounter(state, rng, inv);
      return;
    }
    E.helpers.runTestThen(state, 'will', total, rng, { inv: inv }, (success) => {
      if (!success) {
        E.runOps(state, inv, [{ discardHand: 2, random: true }]);
        logAdd(state, '扭曲于他的意志：随机弃掉 2 张手牌。');
      }
    });
  });

  E.registerEncounterEffect('bsHunted', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'agi', 6, rng, { inv: inv }, (success) => {
      if (success) return;
      const by = Math.max(1, Number(state.lastTest && state.lastTest.by) || 1);
      if (state.encounter.deck.length < by) {
        state.encounter.deck = state.encounter.deck.concat(state.encounter.discard || []);
        state.encounter.discard = [];
        bsShuffle(state, state.encounter.deck);
      }
      const n = Math.min(by, state.encounter.deck.length);
      const revealed = state.encounter.deck.splice(state.encounter.deck.length - n, n);
      const byakhee = revealed.filter((c) => c && (c.enemy === 'bsSwift' || String(c.traits || '').indexOf('拜亚基') >= 0));
      if (revealed.some((c) => String(c.traits || '').indexOf('征兆') >= 0)) {
        E.helpers.takeHorror(state, inv, 1);
        logAdd(state, '被拜亚基追猎：揭示到征兆，受 1 点恐惧。');
      }
      if (byakhee.length) {
        bsPause(state, inv, {
          id: 'bs-hunted', title: '被拜亚基追猎',
          q: '选择 1 张拜亚基敌人抽取：',
          options: byakhee.map((c) => ({ key: String(revealed.indexOf(c)), label: c.name })),
          data: { revealed: revealed }
        });
      } else {
        state.encounter.deck = state.encounter.deck.concat(revealed);
        bsShuffle(state, state.encounter.deck);
        logAdd(state, '被拜亚基追猎：没有揭示到拜亚基，洗回遭遇牌堆。');
      }
    });
  });

  E.registerEncounterEffect('bsMarked', (state, card, rng, inv) => {
    const mask = bsMaskInPlay(state);
    const diff = mask ? 4 : 2;
    E.helpers.runTestThen(state, 'will', diff, rng, { inv: inv, peril: true }, (success) => {
      if (success) return;
      E.helpers.takeHorror(state, inv, 2, mask ? { direct: true } : undefined);
      logAdd(state, '印记标记：受 2 点' + (mask ? '直接' : '') + '恐惧。');
    });
  });

  E.registerEncounterEffect('bsPaleMask', (state, card, rng, inv) => {
    const mask = (state.enemies || []).find((e) => e && e.health > 0 && (e.key === 'bsMask' || String(e.cardId || '') === '03059'));
    if (mask) {
      living(state).forEach((p) => {
        if (state.phase === 'ended' || p.defeated || p.resigned) return;
        E.helpers.enemyAttackNow(state, mask, p, Number(mask.damage) || 0, Number(mask.horror) || 0);
      });
      logAdd(state, '苍白面具召唤：苍白面具之人按玩家顺序攻击每名调查员。');
      return;
    }
    bsSummonMask(state, inv);
  });

  E.registerEncounterEffect('bsChanting', (state, card, rng, inv) => {
    const cultists = (state.enemies || []).filter((e) => e && e.health > 0 && String(e.traits || '').indexOf('教徒') >= 0);
    if (cultists.length) {
      let best = null;
      cultists.forEach((e) => {
        const route = e.location === inv.location
          ? { dist: 0, step: e.location }
          : E.helpers.nextStepToward(state, inv.location, e.location);
        if (route && (!best || route.dist < best.dist)) best = { enemy: e, dist: route.dist };
      });
      if (best) {
        best.enemy.doom = (Number(best.enemy.doom) || 0) + 2;
        logAdd(state, '神秘吟唱：最近的教徒敌人「' + best.enemy.name + '」获得 2 个毁灭。');
        return;
      }
    }
    const pool = (state.encounter.deck || []).concat(state.encounter.discard || [])
      .filter((c) => c && c.type === 'enemy' && String(c.traits || '').indexOf('教徒') >= 0);
    if (!pool.length) {
      logAdd(state, '神秘吟唱：遭遇牌堆与弃牌堆中没有教徒敌人。');
      return;
    }
    bsPause(state, inv, {
      id: 'bs-chanting', title: '神秘吟唱',
      q: '从遭遇牌堆/弃牌堆中搜索并抽取 1 名教徒敌人：',
      options: pool.map((c) => ({ key: String(c.id), label: c.name })),
      data: { candidates: pool }
    });
  });

  E.registerEncounterEffect('bsAncientEvils', (state, card, rng, inv) => {
    const open = bsOpenSides(state);
    if (!open.length) return;
    if (open.length === 1) {
      bsPlaceDoom(state, open[0], 1, { advance: true });
      logAdd(state, '远古恶灵：' + open[0] + ' 密谋是唯一未被替换的议程，毁灭放在该轨。');
      return;
    }
    bsPause(state, inv, {
      id: 'bs-current-doom', title: '远古恶灵',
      q: '在“当前密谋”上放置 1 个毁灭，选择密谋：',
      options: open.map((s) => ({
        key: s,
        label: s + ' 密谋（' + ((state.agendaTracks || {})[s] || {}).name + '）'
      }))
    });
  });



  const DC_GROUPS = {
    plains: ['03326a', '03326b', '03326c', '03326d'],
    ruins: ['03327a', '03327b', '03327c', '03327d', '03327e', '03327f'],
    streets: ['03328a', '03328b', '03328c', '03328d', '03328e', '03328f'],
    depths: ['03329a', '03329b', '03329c', '03329d'],
    shores: ['03325', '03325b'],
    spires: ['03330', '03330b'],
    palace: ['03331', '03331b']
  };
  const DC_GROUP_OF = {
    '03325': 'shores', '03330': 'spires', '03331': 'palace',
    '03326a': 'plains', '03326c': 'plains',
    '03327a': 'ruins', '03327c': 'ruins', '03327e': 'ruins',
    '03328a': 'streets', '03328c': 'streets', '03328e': 'streets',
    '03329a': 'depths', '03329c': 'depths'
  };
  const DC_STORY = {
    '03325b': { kind: 'hastur1exhaust', back: true, lock: true },
    '03326b': { kind: 'heal4', replace: 'plains' },
    '03326d': { kind: 'hastur2', back: true, lock: true },
    '03327b': { kind: 'heal3', replace: 'ruins' },
    '03327d': { kind: 'choice27d', replace: 'ruins' },
    '03327f': { kind: 'hastur1', back: true, lock: true },
    '03328b': { kind: 'maps', back: true, lock: true },
    '03328d': { kind: 'parade', replace: 'streets' },
    '03328f': { kind: 'archway', replace: 'streets' },
    '03329b': { kind: 'heal5', replace: 'depths' },
    '03329d': { kind: 'hastur1exhaust', back: true, lock: true },
    '03330b': { kind: 'choice30b', back: true },
    '03331b': { kind: 'secret', back: true, lock: true }
  };

  const DC_BASE_CHAOS = ['+1', '0', '0', '-1', '-1', '-1', '-2', '-2', '-3', '-3', '-4', '-5',
    'skull', 'skull', 'skull', 'cultist', 'cultist', 'tablet', 'elder_thing'];

  function dcLiving(state) {
    return living(state).filter((p) => !p.defeated);
  }

  function dcHastur(state) {
    return (state.enemies || []).find((e) => String(e.key).indexOf('dcHastur') === 0 && e.health > 0);
  }

  function dcAddDoom(state, n) {
    if (typeof E.helpers.addDoom === 'function') E.helpers.addDoom(state, Math.max(0, Number(n) || 0));
    else state.agenda.doom = (Number(state.agenda.doom) || 0) + Math.max(0, Number(n) || 0);
  }

  function dcGameRemove(state, cardId) {
    state.gameRemoved = state.gameRemoved || [];
    if (cardId && state.gameRemoved.indexOf(cardId) < 0) state.gameRemoved.push(cardId);
  }

  function dcRemoveMask(state) {
    const mask = (state.enemies || []).find((e) => e.key === 'dcMask');
    if (!mask) return null;
    state.enemies = (state.enemies || []).filter((e) => e !== mask);
    (state.players || []).forEach((p) => {
      p.engagedWith = (p.engagedWith || []).filter((x) => x !== mask.id && x !== mask.key);
    });
    dcGameRemove(state, '03059');
    return mask;
  }

  function dcConfigureHastur(state, e, version) {
    if (!e) return;
    const per = Math.max(1, dcLiving(state).length);
    e.elite = true;
    e.ancient = true;
    e.horrorOverflowDamage = true;
    e.cannotDefeat = true;
    e.healthPerInvestigator = Number(e.health) || 0;
    e.maxHealth = (Number(e.health) || 0) * per;
    e.health = e.maxHealth;
    e.damageTaken = 0;
    e.preyMostSanity = true;
    e.engagedWith = [];
    (state.players || []).forEach((p) => {
      p.engagedWith = (p.engagedWith || []).filter((x) => x !== e.id && x !== e.key);
    });
    if (version === 1) {
      e.cardId = '03334';
      e.noSanityAutoFail = true;
      e.hunter = true;
    } else if (version === 2) {
      e.cardId = '03332';
      e.notAtAnyLocation = true;
      e.anywhereAbility = true;
      e.attackAllAnywhere = true;
      e.immuneDamage = true;
      e.actionAbility = { label: '行动：意志(4)检定，成功横置哈斯塔', type: 'willExhaust', difficulty: 4 };
    } else {
      e.cardId = '03333';
      e.noSanityAutoFail = true;
      e.hunter = true;
      e.massive = true;
      e.preyMostSanity = true;
    }
    e.health = e.maxHealth;
  }

  function dcSpawnHastur(state, version, locId) {
    const key = ['dcHastur1', 'dcHastur2', 'dcHastur3'][version - 1];
    const e = E.helpers.spawnEnemy(state, key, locId || '03331');
    dcConfigureHastur(state, e, version);
    state.flags.dcHasturSpawned = true;
    state.flags.dcHasturVersion = version;
    return e;
  }

  function dcDamageHastur(state, n) {
    const h = dcHastur(state);
    const amount = Math.max(0, Number(n) || 0);
    if (!h || !amount) return;
    h.damageTaken = (Number(h.damageTaken) || 0) + amount;
    const canDie = !!(state.flags.dcSecret && state.agenda && Number(state.agenda.stage) >= 3);
    h.health = canDie ? Math.max(0, h.maxHealth - h.damageTaken) : Math.max(1, h.maxHealth - h.damageTaken);
    logAdd(state, '哈斯塔受到 ' + amount + ' 点剧情伤害（累计 ' + h.damageTaken + '/' + h.maxHealth + '）。');
    if (canDie && h.health <= 0) dcDefeatHastur(state);
    else dcCheckHastur(state);
  }

  function dcExhaustHastur(state) {
    const h = dcHastur(state);
    if (!h) return;
    h.exhausted = true;
    h.engagedWith = [];
    (state.players || []).forEach((p) => {
      p.engagedWith = (p.engagedWith || []).filter((x) => x !== h.id && x !== h.key);
    });
    logAdd(state, '哈斯塔被横置并解除与所有调查员的交战。');
  }

  function dcDefeatHastur(state) {
    const h = dcHastur(state);
    if (!h) return false;
    if (!state.flags.dcSecret) {
      h.health = 1;
      logAdd(state, '不知道秘密：哈斯塔不能被击败。');
      return false;
    }
    h.cannotDefeat = false;
    h.immuneDamage = false;
    h.immuneDamageUnlessFlag = null;
    h.health = 0;
    E.helpers.defeatEnemy(state, h);
    return true;
  }

  function dcCheckHastur(state) {
    const h = dcHastur(state);
    if (!h || state.phase === 'ended') return;
    const dmg = Number(h.damageTaken) || 0;
    const per = Math.max(1, dcLiving(state).length);
    const stage = Number(state.agenda && state.agenda.stage) || 1;
    if (stage === 1 && dmg >= 3 * per) dcOpenAgenda1Back(state);
    else if (stage === 2 && dmg >= 5 * per && !state.flags.dcAgenda2Triggered) {
      state.flags.dcAgenda2Triggered = true;
      state.flags.blockAgendaAdvance = false;
      logAdd(state, '哈斯塔已受伤 ' + dmg + ' 点（≥5×人数）：第二幕强制推进。');
      if (typeof E.helpers.advanceAgenda === 'function') E.helpers.advanceAgenda(state);
    }
  }

  function dcCluesToState(state, inv, loc, amount) {
    const n = Math.max(0, Math.min(Number(amount) || 0, Number(loc.clues) || 0));
    if (!n) return 0;
    loc.clues -= n;
    inv.clues = (Number(inv.clues) || 0) + n;
    return n;
  }

  function dcPickLocationWithMostClues(state, revealedOnly) {
    const locs = Object.keys(state.locations || {}).map((id) => state.locations[id]).filter((l) => l && l.inPlay !== false);
    const pool = locs.filter((l) => !revealedOnly || l.revealed);
    return pool.sort((a, b) => (Number(b.clues) || 0) - (Number(a.clues) || 0))[0] || null;
  }

  function dcMoveClueToEnemy(state, e, loc) {
    if (!e || !loc || !(Number(loc.clues) > 0)) return 0;
    loc.clues -= 1;
    e.clues = (Number(e.clues) || 0) + 1;
    return 1;
  }

  function dcTakeEnemyClues(state, inv, e) {
    const n = Number(e && e.clues) || 0;
    if (!n || !inv) return;
    inv.clues = (Number(inv.clues) || 0) + n;
    e.clues = 0;
    logAdd(state, inv.name + ' 击败' + e.name + '并控制其线索 ' + n + ' 个。');
  }

  function dcConviction(state) {
    const f = state.flags || {};
    if (typeof f.dcConviction === 'number') return f.dcConviction;
    if (typeof f.conviction === 'number') return f.conviction;
    return (f.pmConviction ? 1 : 0) + (Number(f.dcConvictionCount) || 0);
  }

  function dcDoubt(state) {
    const f = state.flags || {};
    if (typeof f.dcDoubt === 'number') return f.dcDoubt;
    if (typeof f.doubt === 'number') return f.doubt;
    return (f.pmDoubt ? 1 : 0) + (Number(f.dcDoubtCount) || 0);
  }

  function dcVersionFromCampaign(state) {
    const raw = Number(state.flags && (state.flags.dcVersion || state.flags.dcVariant)) || 0;
    if (raw >= 1 && raw <= 3) return raw;
    const conv = dcConviction(state);
    const doubt = dcDoubt(state);
    const total = conv + doubt;
    if (total <= 5) return 1;
    if (doubt > conv) return 2;
    if (conv > doubt) return 3;
    return 0;
  }

  function dcVersionLabel(v) {
    return v === 1 ? '版本一 · 褴褛之王（03334）' : v === 2 ? '版本二 · 黄衣之王（03332）' : '版本三 · 卡尔克萨之主（03333）';
  }

  function dcOpenVersionChoice(state) {
    if (state.pendingChoice) return;
    state.flags.dcVersion = 2;
    state.pendingChoice = {
      id: 'dc-version', inv: state.inv && state.inv.id, invName: state.inv && state.inv.name,
      q: '信念与疑虑相等：选择哈斯塔版本', options: [
        { key: '2', label: '版本二 · 黄衣之王' },
        { key: '3', label: '版本三 · 卡尔克萨之主' }
      ]
    };
  }

  function dcOpenAgenda1Back(state) {
    if (state.flags.dcAgenda1Back) return;
    state.flags.dcAgenda1Back = true;
    state.flags.blockAgendaAdvance = true;
    const opts = [];
    dcLiving(state).forEach((p) => {
      if (!state.flags.dcA1WillTried) opts.push({ key: 'will:' + p.id, label: p.name + '：意志(4)' });
      if (!state.flags.dcA1IntTried) opts.push({ key: 'int:' + p.id, label: p.name + '：智力(4)' });
    });
    opts.push({ key: 'horror', label: '全员承受 2 点恐惧' });
    opts.push({ key: 'faint', label: '全员昏厥，推进后放 1 毁灭' });
    state.pendingChoice = {
      id: 'dc-a1', inv: state.inv && state.inv.id, invName: state.inv && state.inv.name,
      q: '疯狂漩涡：选择一项结算', options: opts
    };
    logAdd(state, '议程一背面：调查员必须选择一项。');
  }

  function dcAdvanceAgenda1(state, extraDoom) {
    state.flags.blockAgendaAdvance = false;
    state.flags.dcAgenda1Back = false;
    state.pendingChoice = null;
    if (typeof E.helpers.advanceAgenda === 'function') E.helpers.advanceAgenda(state);
    if (extraDoom) dcAddDoom(state, extraDoom);
    dcCheckHastur(state);
  }

  function dcEnterAct3(state, version) {
    if (state.flags.dcAct3Started) return;
    state.flags.dcAct3Started = true;
    state.act.stage = 3;
    state.act.cardId = '03324';
    state.act.label = '第三幕 · 褴褛之王';
    state.act.clues = 0;
    dcLiving(state).forEach((p) => { p.clueLock = false; });
    const mask = dcRemoveMask(state);
    const maskLoc = (mask && mask.location) || '03331';
    if (version === 1) {
      const lead = dcLiving(state)[0] || state.inv;
      state.storyAssets = state.storyAssets || [];
      state.storyAssets.push({
        key: 'dcPallidMask', cardId: '03321b', name: '苍白面具', location: lead.location,
        controller: lead.id, cannotLeave: true
      });
      lead.sanityPenalty = (Number(lead.sanityPenalty) || 0) + 2;
      dcSpawnHastur(state, 1, '03331');
      logAdd(state, '版本一：队长获得苍白面具，哈斯塔（褴褛之王）在王之宫殿现身。');
    } else if (version === 2) {
      dcSpawnHastur(state, 2, '03331');
      logAdd(state, '版本二：哈斯塔（黄衣之王）被放在第三幕旁，视为在场但不在任何地点。');
    } else {
      dcSpawnHastur(state, 3, maskLoc);
      logAdd(state, '版本三：哈斯塔（卡尔克萨之主）在面具男子死亡的地点现身。');
    }
    logAdd(state, '第三幕开始：翻转地点，找出秘密并击败哈斯塔。');
  }

  function dcAct2Action() {
    return {
      label: '第二幕：搜寻陌生人', cost: 3,
      use(state, inv) {
        const version = Number(state.flags.dcVersion) || 1;
        if (version !== 1) return { ok: false, msg: '本版本要通过苍白面具男子的能力/伤害推进，而不是花 3 行动。' };
        const lead = dcLiving(state)[0];
        if (!lead || lead.id !== inv.id) return { ok: false, msg: '只有队长能花 3 行动推进。' };
        const mask = (state.enemies || []).find((e) => e.key === 'dcMask');
        if (!mask || mask.location !== inv.location) return { ok: false, msg: '队长必须与苍白面具下的男子同地点。' };
        dcEnterAct3(state, 1);
        return { text: '第二幕完成：面具落下，褴褛之王现身。' };
      }
    };
  }

  function dcAct3Action() {
    return {
      label: '快速：翻面你所在地点并结算另一面', cost: 0,
      use(state, inv) {
        const loc = state.locations[inv.location];
        if (!loc) return { ok: false, msg: '不在地点上。' };
        if (Number(loc.clues) > 0) return { ok: false, msg: '这里还有线索，不能翻面。' };
        if (loc.dcLocked) return { ok: false, msg: loc.name + ' 已经翻回并锁定。' };
        const card = loc.cardId || loc.id;
        const idx = (loc.dcChain || []).indexOf(card);
        const storyId = idx >= 0 ? loc.dcChain[idx + 1] : null;
        if (!storyId || !DC_STORY[storyId]) return { ok: false, msg: loc.name + ' 没有可结算的剧情面。' };
        if (loc.id === '03331') {
          const h = dcHastur(state);
          const need = 5 * Math.max(1, dcLiving(state).length);
          if (!h || (Number(h.damageTaken) || 0) < need) return { ok: false, msg: '哈斯塔至少要有 ' + need + ' 点伤害才能翻面王之宫殿。' };
        }
        (state.players || []).forEach((p) => { if (!p.defeated) p.clues = 0; });
        if (idx < 0 || !loc.dcChain[idx + 1]) return { ok: false, msg: '没有下一张剧情卡。' };
        loc.dcFace = idx + 1;
        loc.cardId = storyId;
        loc.flipSide = storyId;
        logAdd(state, '翻面' + loc.name + '，结算剧情卡 ' + storyId + '。');
        const r = dcApplyStory(state, loc, storyId);
        return { text: '翻面' + loc.name + '：' + r };
      }
    };
  }

  function dcNextReplacement(state, loc, group) {
    const chain = DC_GROUPS[group] || [];
    const used = loc.dcUsed || [];
    for (let i = 0; i < chain.length; i += 2) {
      const id = chain[i];
      if (!used.includes(i) && id !== loc.cardId) {
        used.push(i);
        loc.dcUsed = used;
        return id;
      }
    }
    return '';
  }

  function dcFinalizeStory(state, loc, storyId) {
    const s = DC_STORY[storyId] || {};
    state.dcPendingStory = null;
    if (loc) {
      if (s.replace) {
        const next = dcNextReplacement(state, loc, s.replace);
        if (next) {
          loc.cardId = next;
          loc.dcFace = (DC_GROUPS[s.replace] || []).indexOf(next);
          loc.flipSide = null;
          loc.clues = Math.max(Number(loc.clues) || 0, Number(loc.dcClueValue) || 0);
          loc.revealed = true;
          logAdd(state, loc.name + ' 替换为另一张同名地点（' + next + '），补满线索。');
        } else {
          loc.dcLocked = true;
          logAdd(state, loc.name + ' 已无可用副本，锁定在剧情面。');
        }
      } else if (s.back) {
        const prev = (DC_GROUPS[DC_GROUP_OF[loc.id]] || []).indexOf(loc.cardId || loc.id);
        const baseIdx = prev > 0 ? prev - 1 : 0;
        const baseId = (DC_GROUPS[DC_GROUP_OF[loc.id]] || [])[baseIdx] || loc.id;
        loc.cardId = baseId;
        loc.dcFace = baseIdx;
        loc.flipSide = null;
        loc.revealed = true;
        if (s.lock) loc.dcLocked = true;
        logAdd(state, loc.name + ' 翻回正面' + (s.lock ? '并锁定。' : '。'));
      }
      dcGameRemove(state, storyId);
    }
    if (loc) dcAfterFlip(state, loc);
  }

  function dcApplyStory(state, loc, storyId) {
    const s = DC_STORY[storyId];
    if (!s) return '没有对应的剧情结算。';
    const per = Math.max(1, dcLiving(state).length);
    if (s.kind === 'hastur1') dcDamageHastur(state, per);
    if (s.kind === 'hastur2') dcDamageHastur(state, 2 * per);
    if (s.kind === 'hastur1exhaust') { dcDamageHastur(state, per); dcExhaustHastur(state); }
    if (s.kind === 'heal3') dcLiving(state).forEach((p) => { p.horror = Math.max(0, (Number(p.horror) || 0) - 3); });
    if (s.kind === 'heal4') {
      dcLiving(state).forEach((p) => { p.horror = Math.max(0, (Number(p.horror) || 0) - 3); });
      const other = (state.enemies || []).find((e) => String(e.key).indexOf('dcHastur') !== 0 && e.health > 0);
      if (other) {
        other.health = Math.max(0, (Number(other.health) || 0) - 4);
        other.damageTaken = (Number(other.damageTaken) || 0) + 4;
        if (other.health <= 0) E.helpers.defeatEnemy(state, other);
        logAdd(state, '剧情对' + other.name + '造成 4 点伤害。');
      }
    }
    if (s.kind === 'heal5') dcLiving(state).forEach((p) => { p.horror = Math.max(0, (Number(p.horror) || 0) - 5); });
    if (s.kind === 'maps') {
      return E.helpers.runTestThen(state, 'int', 3, Math.random, {}, (ok) => {
        if (!ok) {
          const failBy = Math.max(0, 3 - (Number(state.lastTest && state.lastTest.total) || 0));
          dcLiving(state).forEach((p) => { p.horror = (Number(p.horror) || 0) + failBy; });
        }
        dcDamageHastur(state, per);
        dcFinalizeStory(state, loc, storyId);
      });
    }
    if (s.kind === 'parade') {
      return E.helpers.runTestThen(state, 'combat', 2, Math.random, {}, (ok) => {
        if (ok) dcExhaustHastur(state);
        dcFinalizeStory(state, loc, storyId);
      });
    }
    if (s.kind === 'archway') {
      return E.helpers.runTestThen(state, 'will', 1, Math.random, {}, (ok) => {
        if (ok) {
          const margin = Math.max(0, (Number(state.lastTest && state.lastTest.total) || 0) - 1);
          dcLiving(state).forEach((p) => { p.horror = Math.max(0, (Number(p.horror) || 0) - margin); });
        }
        dcFinalizeStory(state, loc, storyId);
      });
    }
    if (s.kind === 'secret') {
      state.flags.dcSecret = true;
      const h = dcHastur(state);
      if (h) { h.cannotDefeat = false; h.immuneDamageUnlessFlag = null; h.immuneHint = ''; }
      logAdd(state, '你记住了“知道了秘密”，哈斯塔现在可以被击败。');
    }
    if (s.kind === 'choice27d') {
      const enemies = (state.enemies || []).filter((e) => e.health > 0);
      const opts = enemies.map((e) => ({ key: 'exhaust:' + e.id, label: '横置' + e.name + '并解除交战' }));
      opts.push({ key: 'heal', label: '治愈 5 点恐惧' });
      state.dcPendingStory = { locId: loc.id, storyId: storyId };
      state.pendingChoice = { id: 'dc-27d', inv: state.inv && state.inv.id, invName: state.inv && state.inv.name, q: '短暂休憩：选择一项', options: opts };
      return '剧情卡要求选择。';
    }
    if (s.kind === 'choice30b') {
      state.dcPendingStory = { locId: loc.id, storyId: storyId };
      state.pendingChoice = { id: 'dc-30b', inv: state.inv && state.inv.id, invName: state.inv && state.inv.name, q: '坠落：选择一项', options: [
        { key: 'refuse', label: '下不了狠心，直接翻回' },
        { key: 'push', label: '推她下去：受 2 恐惧，对哈斯塔造成 2×人数伤害，然后翻面锁定' }
      ] };
      return '剧情卡要求选择。';
    }
    dcFinalizeStory(state, loc, storyId);
    return '剧情卡结算完成。';
  }

  function dcAfterFlip(state, loc) {
    if (!loc) return;
    const locId = loc.id;
    (state.enemies || []).forEach((e) => {
      if ((e.key === 'dcDemon' || e.key === 'dcDemonE') && !e.exhausted && e.health > 0
        && (e.location === locId || (loc.links || []).indexOf(e.location) >= 0)) {
        dcLiving(state).filter((p) => p.location === locId).forEach((p) => {
          e.attacksThisRound = (Number(e.attacksThisRound) || 0) + 1;
          E.helpers.enemyAttackNow(state, e, p, Number(e.damage) || 1, Number(e.horror) || 1);
        });
        logAdd(state, '迪蒙生物攻击翻面地点上的每位调查员。');
      }
      if ((e.key === 'dcWing' || e.key === 'dcWingE') && !e.exhausted && !(e.engagedWith || []).length && e.health > 0) {
        const links = (state.locations[e.location] && state.locations[e.location].links) || [];
        if (links.indexOf(locId) >= 0) {
          E.helpers.enterEnemyLocation(state, e, locId);
          logAdd(state, '长翼者朝翻面地点移动一次。');
        }
      }
    });
  }

  function dcSpawnMask(state, version) {
    const mask = E.helpers.spawnEnemy(state, 'dcMask', '03331');
    if (!mask) return null;
    mask.health = 3;
    mask.maxHealth = 3;
    mask.elite = true;
    mask.aloof = true;
    mask.cannotDefeat = version === 1;
    mask.immuneDamage = version === 2;
    mask.actionDefeatBlocked = version === 3;
    mask.actionDefeatFlag = version === 2 ? 'dcMaskByAction' : null;
    mask.actionAbility = {
      label: '行动：调查（地点隐蔽值 +2）', type: 'custom',
      custom(state, inv, e, action, rng) {
        const loc = state.locations[inv.location];
        if (!loc) return { ok: false, msg: '不在地点上。' };
        return E.helpers.runTestThen(state, 'int', (Number(loc.shroud) || 0) + 2, rng || Math.random, { commit: action.commit }, (ok) => {
          if (!ok) { logAdd(state, '面具男子的行动能力失败。'); return { ok: true, state: state }; }
          if (e.actionDefeatBlocked) {
            logAdd(state, '这个版本的面具男子只能被伤害击败，行动能力不会击败他。');
            return { ok: true, state: state };
          }
          if (e.actionDefeatFlag) state.flags[e.actionDefeatFlag] = true;
          E.helpers.defeatEnemy(state, e);
          return { ok: true, state: state };
        });
      }
    };
    return mask;
  }

  function dcEncounterDismalCurse(state, card, rng, inv) {
    const max = Math.max(1, (Number(inv.maxSanity) || 1) - (Number(inv.sanityPenalty) || 0));
    const remain = max - (Number(inv.horror) || 0);
    const diff = remain <= 0 ? 5 : 3;
    return E.helpers.runTestThen(state, 'will', diff, rng || Math.random, {}, (ok) => {
      if (!ok) {
        const dmg = (Number(inv.horror) || 0) > 2 * max ? 4 : 2;
        E.helpers.takeDamage(state, inv, dmg);
        logAdd(state, '阴郁诅咒失败：' + inv.name + ' 受到 ' + dmg + ' 点伤害。');
      }
      return { ok: true, state: state };
    });
  }

  function dcEncounterRealm(state, card, rng, inv) {
    const x = Math.max(0, Number(inv.horror) || 0);
    state.flags.dcRealm = { invId: inv.id, remaining: x, discarded: 0 };
    dcRealmStep(state);
    return { ok: true, state: state };
  }

  function dcPrintedCost(card) {
    if (!card) return 0;
    const n = Number(card.cost);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  function dcRealmStep(state) {
    const info = state.flags.dcRealm;
    if (!info) return;
    const inv = (state.players || []).find((p) => p.id === info.invId);
    if (!inv) { state.flags.dcRealm = null; return; }
    if (info.remaining <= 0) {
      if (!info.discarded) {
        E.helpers.takeHorror(state, inv, 2);
        logAdd(state, '疯狂领域：没有弃掉任何卡牌，' + inv.name + ' 受到 2 点恐惧。');
      } else {
        logAdd(state, '疯狂领域：已弃掉足够总费用的卡牌。');
      }
      state.flags.dcRealm = null;
      return;
    }
    if (!(inv.hand || []).length && !(inv.assets || []).length) {
      if (!info.discarded) {
        E.helpers.takeHorror(state, inv, 2);
        logAdd(state, '疯狂领域：没有弃掉任何卡牌，' + inv.name + ' 受到 2 点恐惧。');
      } else {
        logAdd(state, '疯狂领域：已弃掉卡牌但总费用不足，不再受到恐惧。');
      }
      state.flags.dcRealm = null;
      return;
    }
    state.pendingChoice = {
      id: 'dc-realm', inv: inv.id, invName: inv.name,
      q: '疯狂领域：弃掉总印刷费用至少 ' + info.remaining + ' 的卡牌',
      options: (inv.hand || []).map((id, i) => {
        const c = E.CARDS[id] || {};
        const cost = dcPrintedCost(c);
        return { key: 'h:' + i, label: '手牌 · ' + (c.name || id) + '（费用 ' + cost + '）' };
      }).concat((inv.assets || []).map((id, i) => {
        const c = E.CARDS[id] || {};
        const cost = dcPrintedCost(c);
        return { key: 'a:' + i, label: '在场 · ' + (c.name || id) + '（费用 ' + cost + '）' };
      }))
    };
  }

  function dcEncounterFinalAct(state, card, rng, inv) {
    const max = Math.max(1, (Number(inv.maxSanity) || 1) - (Number(inv.sanityPenalty) || 0));
    if (max - (Number(inv.horror) || 0) <= 0) dcAddDoom(state, 2);
    return { ok: true, state: state };
  }

  function dcPossessionMode(card) {
    const id = String((card && (card.key || card.id || card.cardId)) || '');
    if (id === '03340') return 'traitorous';
    if (id === '03341') return 'torturous';
    if (id === '03342') return 'murderous';
    return '';
  }

  function dcHiddenCards(inv) {
    return (inv.hand || []).map((id) => E.CARDS[id]).filter((c) => c && c.hidden);
  }

  function dcHiddenModes(inv) {
    return dcHiddenCards(inv).map((c) => c.hiddenMode);
  }

  function dcHandIndexOf(inv, cardId) {
    return (inv.hand || []).map((id) => String(id)).indexOf(String(cardId));
  }

  function dcDiscardHidden(state, inv, cardId) {
    const idx = dcHandIndexOf(inv, cardId);
    if (idx < 0) return false;
    const id = inv.hand.splice(idx, 1)[0];
    inv.discard.push(id);
    logAdd(state, inv.name + ' 从手牌弃掉 ' + ((E.CARDS[id] && E.CARDS[id].name) || id) + '。');
    return true;
  }

  function dcPossessionKillCheck(state, inv) {
    const max = Math.max(1, (Number(inv.maxSanity) || 1) - (Number(inv.sanityPenalty) || 0));
    if ((Number(inv.horror) || 0) <= 2 * max) return;
    if (!(inv.hand || []).some((id) => ['03340', '03341', '03342'].indexOf(String(id)) >= 0)) return;
    if (state.phase === 'ended' || inv.defeated) return;
    logAdd(state, '恶灵附身：' + inv.name + ' 的恐惧超过神智两倍，立即淘汰并死亡。');
    E.helpers.defeatInvestigator(state, inv, 'horror');
    inv.killed = true;
  }

  function dcEncounterPossession(state, card, rng, inv) {
    inv.hand = inv.hand || [];
    const cardId = String(card.key || card.id || '');
    inv.hand.push(cardId);
    logAdd(state, inv.name + ' 秘密将 ' + ((E.CARDS[cardId] && E.CARDS[cardId].name) || cardId) + ' 加入手牌。');
    dcPossessionKillCheck(state, inv);
    return { ok: true, state: state };
  }

  function dcEncounterWhispers(state, card, rng, inv) {
    inv.hand = inv.hand || [];
    const cardId = String(card.key || card.id || '');
    inv.hand.push(cardId);
    logAdd(state, inv.name + ' 秘密将 ' + ((E.CARDS[cardId] && E.CARDS[cardId].name) || cardId) + ' 加入手牌。');
    return { ok: true, state: state };
  }

  function dcEncounterDescent(state, card, rng, inv) {
    if ((Number(inv.horror) || 0) >= 3) {
      inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
      logAdd(state, '坠入疯狂：' + inv.name + ' 已受 3 点以上恐惧，失去 1 行动。');
    }
    return { ok: true, state: state };
  }

  function dcEncounterByakhee(state, card, rng, inv) {
    const e = E.helpers.spawnEnemy(state, 'dcByakhee', inv.location);
    if (e) e.engagedWith = [inv.id];
    if (e) inv.engagedWith = (inv.engagedWith || []).concat([e.id]);
    return { ok: true, state: state };
  }

  function dcEncounterSpawnHali(state, card, rng, inv) {
    const e = E.helpers.spawnEnemy(state, 'dcSpawnHali', inv.location);
    if (e) { e.engagedWith = [inv.id]; inv.engagedWith = (inv.engagedWith || []).concat([e.id]); }
    return { ok: true, state: state };
  }

  function dcEncounterFanatic(state, card, rng, inv) {
    const loc = dcPickLocationWithMostClues(state, true) || state.locations[inv.location];
    const e = E.helpers.spawnEnemy(state, 'dcFanatic', loc.id);
    if (e) {
      dcMoveClueToEnemy(state, e, loc);
      e.engagedWith = [inv.id];
      inv.engagedWith = (inv.engagedWith || []).concat([e.id]);
    }
    return { ok: true, state: state };
  }

  function dcEncounterAgent(state, card, rng, inv) {
    const e = E.helpers.spawnEnemy(state, 'dcAgent', inv.location);
    if (e) { e.engagedWith = [inv.id]; inv.engagedWith = (inv.engagedWith || []).concat([e.id]); }
    return { ok: true, state: state };
  }

  function dcEncounterEdict(state, card, rng, inv) {
    const cultists = (state.enemies || []).filter((e) => e.cultist && e.health > 0);
    let moved = 0;
    cultists.forEach((e) => {
      const loc = state.locations[e.location];
      if (loc) moved += dcMoveClueToEnemy(state, e, loc);
    });
    if (!moved) {
      state.flags.dcEdictSurge = true;
      logAdd(state, '国王的敕令：没有线索可移动，获得涌动。');
    } else {
      cultists.forEach((e) => {
        e.fight = (Number(e.fight) || 0) + (Number(e.clues) || 0) + (Number(e.doom) || 0);
        e.dcEdictBuff = true;
      });
      state.flags.dcEdictRound = Number(state.round) || 1;
    }
    return { ok: true, state: state };
  }

  function dcEncounterYellowSign(state, card, rng, inv) {
    return E.helpers.runTestThen(state, 'will', 4, rng || Math.random, {}, (ok) => {
      if (!ok) {
        E.helpers.takeHorror(state, inv, 2);
        const weakness = (state.cards || []).find((c) => c.type === 'weakness' && /疯狂|Madness/i.test(String(c.text || '')))
          || (state.cards || []).find((c) => c.type === 'weakness');
        if (weakness && inv.deck) {
          inv.deck.push(Object.assign({}, weakness));
          inv.deck.sort(() => Math.random() - 0.5);
          logAdd(state, '黄印：' + inv.name + ' 受到 2 点恐惧，并将一张疯狂弱点洗入牌库。');
        }
      }
      return { ok: true, state: state };
    });
  }

  function dcEncounterRotting(state, card, rng, inv) {
    return E.helpers.runTestThen(state, 'will', 3, rng || Math.random, {}, (ok) => {
      if (!ok) {
        const failBy = Math.max(1, 3 - (Number(state.lastTest && state.lastTest.total) || 0));
        E.helpers.takeHorror(state, inv, failBy);
      }
      return { ok: true, state: state };
    });
  }

  function dcEncounterFrozen(state, card, rng, inv) {
    inv.threats = inv.threats || [];
    inv.threats.push({ key: card.key, cardId: card.key, name: card.name, type: 'test', testStat: 'will', testDifficulty: 3, cost: 1, discardOnResolve: true, failLoseAction: true, extraActionFirst: true });
    return { ok: true, state: state };
  }

  function dcEncounterDissonant(state, card, rng, inv) {
    inv.threats = inv.threats || [];
    inv.threats.push({ key: card.key, cardId: card.key, name: card.name, type: 'roundEndDiscard', noAssetsEvents: true, text: '不能打出资产或事件。回合结束时弃掉。' });
    inv.noPlay = true;
    return { ok: true, state: state };
  }

  function dcEncounterDemon(state, card, rng, inv) {
    const e = E.helpers.spawnEnemy(state, 'dcDemon', '03329a');
    return { ok: true, state: state };
  }

  function dcEncounterWing(state, card, rng, inv) {
    const e = E.helpers.spawnEnemy(state, 'dcWing', '03326a');
    return { ok: true, state: state };
  }

  E.defineScenario({
    key: 'oa_03316', scenarioId: '03316',
    chapter: 'The Path to Carcosa · 第八章',
    campaign: 'The Path to Carcosa',
    name: '卡城幽影', subtitle: 'Dim Carcosa',
    order: 30008, xp: 5,
    start: '03325', startLabel: '哈利湖滨',
    intro: '哈利湖的水面倒映着那座本不该存在的城市。你听见黑星在唱歌。',
    how: '官方流程：随机选择四组同名地点各一张；第一幕收集 2 线索；第二幕按战役的信念/疑虑选择三种“搜寻陌生人”版本；第三幕翻转地点、记住秘密并击败对应版本的哈斯塔。',
    map: '03325>03326a,03330;03326a>03325,03327a,03328a;03327a>03326a,03328a,03329a;03328a>03326a,03327a,03330;03329a>03327a,03330;03330>03325,03328a,03329a,03331;03331>03330',
    locations: {
      '03325': { clues: 2, shroud: 3, text: '哈利湖滨。' },
      '03326a': { clues: 1, shroud: 4, noAllies: true, text: '位于荒凉平原时不能打出盟友支援。' },
      '03327a': { clues: 1, shroud: 2, onLastClue: [{ damage: 1 }, { log: '卡尔克萨废墟：发现最后线索后受 1 伤害。' }] },
      '03328a': { clues: 1, shroud: 2, onLastClue: [{ action: -1 }, { log: '幽暗街道：发现最后线索后失去 1 行动。' }] },
      '03329a': { clues: 1, shroud: 4, text: '位于迪蒙深渊时不能打出快速卡牌。' },
      '03330': { clues: 2, shroud: 3, text: '黑暗尖塔。' },
      '03331': { clues: 3, shroud: 2, text: '除非哈斯塔至少受到 5×调查员数伤害，王之宫殿不能翻面。' }
    },
    encounters: [
      { id: '03337', quantity: 3, effect: 'dcDismalCurse' },
      { id: '03338', quantity: 2, effect: 'dcRealm' },
      { id: '03339', quantity: 1, effect: 'dcFinalAct' },
      { id: '03340', quantity: 1, effect: 'dcPossession', peril: true },
      { id: '03341', quantity: 1, effect: 'dcPossession', peril: true },
      { id: '03342', quantity: 1, effect: 'dcPossession', peril: true },
      { id: '03084a', quantity: 1, effect: 'dcWhispers', peril: true },
      { id: '03084b', quantity: 1, effect: 'dcWhispers', peril: true },
      { id: '03084c', quantity: 1, effect: 'dcWhispers', peril: true },
      { id: '03084d', quantity: 1, effect: 'dcWhispers', peril: true },
      { id: '03085', quantity: 2, effect: 'dcDescent' },
      { id: '03098', quantity: 3, effect: 'dcFanatic' },
      { id: '03099', quantity: 1, effect: 'dcAgent' },
      { id: '03100', quantity: 2, effect: 'dcEdict' },
      { id: '03089', quantity: 2, effect: 'dcSpawnHali' },
      { id: '01175', quantity: 2, effect: 'dcByakhee' },
      { id: '01176', quantity: 2, effect: 'dcYellowSign' },
      { id: '01163', quantity: 3, effect: 'dcRotting' },
      { id: '01164', quantity: 2, effect: 'dcFrozen' },
      { id: '01165', quantity: 2, effect: 'dcDissonant' }
    ],
    enemies: {
      dcHastur1: { card: '03334', name: '哈斯塔（褴褛之王）', fight: 3, evade: 2, health: 8, damage: 0, horror: 4, elite: true, hunter: true, preyMostSanity: true, noSanityAutoFail: true, horrorOverflowDamage: true, cannotDefeat: true, spawnAt: '03331', traits: '古神. 精英' },
      dcHastur2: { card: '03332', name: '哈斯塔（黄衣之王）', fight: 4, evade: 2, health: 7, damage: 0, horror: 2, elite: true, attackAllAnywhere: true, notAtAnyLocation: true, anywhereAbility: true, immuneDamage: true, horrorOverflowDamage: true, cannotDefeat: true, spawnAt: '03331', traits: '古神. 精英' },
      dcHastur3: { card: '03333', name: '哈斯塔（卡尔克萨之主）', fight: 3, evade: 3, health: 9, damage: 0, horror: 2, elite: true, hunter: true, massive: true, preyMostSanity: true, noSanityAutoFail: true, horrorOverflowDamage: true, cannotDefeat: true, spawnAt: '03331', traits: '古神. 精英' },
      dcMask: { card: '03059', name: '苍白面具下的男子', fight: 4, evade: 4, health: 3, damage: 0, horror: 1, elite: true, aloof: true, traits: '类人. 化身. 精英', actionAbility: { label: '行动：调查', type: 'investigate', shroudBonus: 2 } },
      dcDemon: { card: '03335', name: '迪蒙生物', fight: 5, evade: 2, health: 4, damage: 1, horror: 1, massive: true, spawnAt: '03329a', traits: '怪物. 古神' },
      dcWing: { card: '03336', name: '长翼者', fight: 3, evade: 4, health: 3, damage: 3, horror: 1, retaliate: true, spawnAt: '03326a', traits: '怪物' },
      dcByakhee: { card: '01175', name: '尖啸拜亚基', fight: 3, evade: 3, health: 4, damage: 1, horror: 1, hunter: true, preyLowestSanity: true, victory: 1, traits: '怪物. 拜亚基' },
      dcSpawnHali: { card: '03089', name: '哈利的子嗣', fight: 4, evade: 2, health: 4, damage: 1, horror: 1, retaliate: true, preyMostHorror: true, traits: '怪物. 古神' },
      dcFanatic: { card: '03098', name: '狂信徒', fight: 3, evade: 3, health: 2, damage: 1, horror: 0, cultist: true, traits: '类人. 邪教徒' },
      dcAgent: { card: '03099', name: '国王的代理人', fight: 4, evade: 2, health: 4, damage: 1, horror: 2, hunter: true, cultist: true, preyMostClues: true, victory: 1, traits: '类人. 邪教徒' },
      dcBeast: { card: '03088', name: '阿尔德巴兰之兽', fight: 3, evade: 5, health: 7, damage: 2, horror: 1, massive: true, victory: 1, traits: '怪物. 古神' }
    },
    agenda: [
      { id: '03317', name: '疯狂漩涡', doom: 7, frontText: '哈斯塔受到 3×调查员数伤害时，翻到背面。', backText: '选择：任一调查员意志(4)；任一调查员智力(4)；全员 2 恐惧；全员昏厥并推进后在下一议程放 1 毁灭。' },
      { id: '03318', name: '疯狂沉溺', doom: 7, frontText: '哈斯塔受到 5×调查员数伤害时推进。', backText: '在王之宫殿生成阿尔德巴兰之兽，将遭遇弃牌堆洗回遭遇牌库。' },
      { id: '03319', name: '疯狂灭亡', doom: 9, terminal: true, frontText: '这是最后一张议程。', backText: '信念≥疑虑：R4；否则 R5。' }
    ],
    act: [
      { id: '03320', name: '失落的卡尔克萨', label: '第一幕 · 失落的卡尔克萨', clues: 2 },
      { id: '03321a', name: '搜寻陌生人', label: '第二幕 · 搜寻陌生人', clues: 0, action: dcAct2Action() },
      { id: '03324', name: '褴褛之王', label: '第三幕 · 褴褛之王', clues: 0, action: dcAct3Action(), resolutionByFlag: { dcHasturV1: 'R1', dcHasturV2: 'R2', dcHasturV3: 'R3' } }
    ],
    resolutions: {
      R1: { id: 'R1', win: true, text: '哈斯塔倒下，卡城像梦一样褪色。你们在哈利湖的岸边醒来，面具仍在手中。', trauma: { physical: 2, mental: 2 }, xp: 5, flags: { dcHasturEscaped: false } },
      R2: { id: 'R2', win: true, text: '黄衣之王在最后一声笛音中崩解，但你们知道这场梦还没有真正结束。', trauma: { mental: 2 }, xp: 5, flags: { dcHasturEscaped: false } },
      R3: { id: 'R3', win: true, text: '卡尔克萨之主倒在王座前，黑星熄灭，你们带着秘密回到现实。', trauma: { physical: 2 }, xp: 5, flags: { dcHasturEscaped: false } },
      R4: { id: 'R4', win: false, text: '你们没能阻止哈斯塔。卡城吞噬了所有人，疯狂成为唯一的王。', madnessWeakness: true, flags: { dcHasturEscaped: true } },
      R5: { id: 'R5', win: false, text: '面具落下，哈斯塔走进现实。所有调查员陷入永恒的疯狂。', madnessWeakness: true, flags: { dcHasturEscaped: true } }
    }
  });

  const dc = E.SCENARIOS.oa_03316;
  dc.chaosBag = DC_BASE_CHAOS.slice();
  dc.noHorrorDefeat = true;
  dc.clueLocked = (state) => Number(state.act && state.act.stage) === 2;
  dc.tokenRules = {
    skull(state, inv) {
      const max = Math.max(1, (Number(inv.maxSanity) || 1) - (Number(inv.sanityPenalty) || 0));
      return max - (Number(inv.horror) || 0) <= 0 ? -4 : -2;
    },
    cultist() { return 0; },
    tablet(state, inv, difficulty) { return Number(difficulty) >= 4 ? -5 : -3; },
    elder_thing(state, inv, difficulty) { return Number(difficulty) >= 4 ? -5 : -3; }
  };
  dc.revealAnotherToken = (state, token) => token === 'cultist';
  dc.actionCost = (state, inv, kind) => {
    if (!inv) return 0;
    const frozen = (inv.threats || []).some((t) => t && t.extraActionFirst);
    if (!frozen) return 0;
    inv.dcFrozenUsed = inv.dcFrozenUsed || {};
    return inv.dcFrozenUsed[kind] ? 0 : 1;
  };
  dc.actionCostPaid = (state, inv, kind) => {
    if (!inv) return;
    if ((inv.threats || []).some((t) => t && t.extraActionFirst)) {
      inv.dcFrozenUsed = inv.dcFrozenUsed || {};
      inv.dcFrozenUsed[kind] = true;
    }
  };
  dc.playBlocked = (state, inv, card) => {
    if (!card) return false;
    if (card.hidden) return true;
    const modes = dcHiddenModes(inv);
    if (modes.indexOf('doubt') >= 0 && card.type === 'event') return true;
    if (modes.indexOf('anxiety') >= 0 && card.fast) return true;
    return false;
  };
  dc.hooks.threatDiscarded = (state, payload) => {
    const t = payload && payload.threat;
    const inv = payload && payload.inv;
    if (!t || !inv) return;
    if (t.noAssetsEvents) inv.noPlay = false;
  };
  dc.encounterSurge = (state, inv, card) => {
    if (!card) return false;
    if (card.key === '03339' || card.key === '03085') return true;
    if (card.key === '03100' && state.flags.dcEdictSurge) { state.flags.dcEdictSurge = false; return true; }
    return false;
  };
  dc.agendaDoomGuard = (state) => {
    if (state.agenda.stage === 1 && !state.flags.dcAgenda1Back) { dcOpenAgenda1Back(state); return true; }
    return false;
  };

  E.registerEncounterEffect('dcDismalCurse', dcEncounterDismalCurse);
  E.registerEncounterEffect('dcRealm', dcEncounterRealm);
  E.registerEncounterEffect('dcFinalAct', dcEncounterFinalAct);
  E.registerEncounterEffect('dcPossession', dcEncounterPossession);
  E.registerEncounterEffect('dcWhispers', dcEncounterWhispers);
  E.registerEncounterEffect('dcDescent', dcEncounterDescent);
  E.registerEncounterEffect('dcByakhee', dcEncounterByakhee);
  E.registerEncounterEffect('dcSpawnHali', dcEncounterSpawnHali);
  E.registerEncounterEffect('dcFanatic', dcEncounterFanatic);
  E.registerEncounterEffect('dcAgent', dcEncounterAgent);
  E.registerEncounterEffect('dcEdict', dcEncounterEdict);
  E.registerEncounterEffect('dcYellowSign', dcEncounterYellowSign);
  E.registerEncounterEffect('dcRotting', dcEncounterRotting);
  E.registerEncounterEffect('dcFrozen', dcEncounterFrozen);
  E.registerEncounterEffect('dcDissonant', dcEncounterDissonant);
  E.registerEncounterEffect('dcDemon', dcEncounterDemon);
  E.registerEncounterEffect('dcWing', dcEncounterWing);

  dc.hooks.setup = (state) => {
    const version = dcVersionFromCampaign(state);
    state.flags.dcVersion = version || 2;
    if (!version) dcOpenVersionChoice(state);
    state.flags.dcSetAside = ['03059', '03332', '03333', '03334', '03088'];
    const rng = state.rng || Math.random;
    const pick = (group, pool) => {
      const chain = DC_GROUPS[group];
      const id = pool[Math.floor(rng() * pool.length)];
      const idx = chain.indexOf(id);
      return { id, idx };
    };
    const assign = (logical, group, pool) => {
      const loc = state.locations[logical];
      if (!loc) return;
      const p = pick(group, pool);
      loc.cardId = p.id;
      loc.dcGroup = group;
      loc.dcChain = DC_GROUPS[group].slice();
      loc.dcFace = p.idx;
      loc.dcUsed = [p.idx];
      loc.dcClueValue = Number(loc.clues) || 0;
      loc.dcLocked = false;
      loc.flipSide = null;
      loc.revealed = true;
      loc.inPlay = true;
    };
    assign('03326a', 'plains', ['03326a', '03326c']);
    assign('03327a', 'ruins', ['03327a', '03327c', '03327e']);
    assign('03328a', 'streets', ['03328a', '03328c', '03328e']);
    assign('03329a', 'depths', ['03329a', '03329c']);
    assign('03325', 'shores', ['03325']);
    assign('03330', 'spires', ['03330']);
    assign('03331', 'palace', ['03331']);
    Object.keys(state.locations || {}).forEach((id) => {
      const loc = state.locations[id];
      if (loc) { loc.revealed = true; loc.inPlay = true; }
    });
    if (state.locations['03329a']) state.locations['03329a'].noFast = true;
    const startUpper = !!(state.flags.dcUpperPath || state.flags.upperPath || state.flags.dcStartUpper);
    const start = startUpper ? '03330' : '03325';
    state.start = start;
    state.startLabel = startUpper ? '黑暗尖塔' : '哈利湖滨';
    (state.players || []).forEach((p) => { if (!p.defeated) p.location = start; });
    dcLiving(state).forEach((p) => {
      const max = Math.max(1, (Number(p.maxSanity) || 1) - (Number(p.sanityPenalty) || 0));
      E.helpers.takeHorror(state, p, Math.floor(max / 2), { direct: true });
    });
    const hunt = Number(state.flags.dcHuntingForStranger != null ? state.flags.dcHuntingForStranger
      : (state.flags.huntingForStranger != null ? state.flags.huntingForStranger : (state.flags.dcStrangerHunt || 3)));
    let startDoom = 3;
    if (hunt >= 9) startDoom = 0;
    else if (hunt >= 6) startDoom = 1;
    else if (hunt >= 3) startDoom = 2;
    state.agenda.stage = 1;
    state.agenda.cardId = '03317';
    state.agenda.max = 7;
    state.agenda.doom = startDoom;
    state.act.stage = 1;
    state.act.cardId = '03320';
    state.act.clues = 2;
    state.act.label = '第一幕 · 失落的卡尔克萨';
    state.chaos = DC_BASE_CHAOS.slice();
    state.chaos.push(startUpper ? 'cultist' : 'tablet');
    state.chaos.push(startUpper ? 'cultist' : 'tablet');
    state.flags.dcStartPath = startUpper ? 'upper' : 'lower';
    state.flags.dcHasturSpawned = false;
    state.flags.dcSecret = false;
    logAdd(state, '卡城幽影：哈斯塔' + dcVersionLabel(state.flags.dcVersion) + '；起点' + (startUpper ? '黑暗尖塔' : '哈利湖滨') + '；开局毁灭 ' + startDoom + '。');
  };

  dc.hooks.actAdvanced = (state, payload) => {
    if (!payload) return;
    if (payload.stage === 2) {
      const version = Number(state.flags.dcVersion) || 2;
      if (!(state.enemies || []).some((e) => e.key === 'dcMask')) dcSpawnMask(state, version);
      state.act.stage = 2;
      state.act.cardId = ['03321a', '03322a', '03323a'][version - 1];
      state.act.label = '第二幕 · 搜寻陌生人（' + dcVersionLabel(version) + '）';
      state.act.clues = 0;
      dcLiving(state).forEach((p) => { p.clueLock = true; });
      state.flags.dcActVariant = version;
      logAdd(state, '第二幕：' + dcVersionLabel(version) + '。');
    }
  };

  dc.hooks.agendaAdvanced = (state, payload) => {
    if (!payload) return;
    if (payload.stage === 2) {
      state.agenda.cardId = '03318';
      state.agenda.max = 7;
      state.agenda.doom = 0;
      const h = dcHastur(state);
      if (h && !state.flags.dcAgenda2Buff) {
        state.flags.dcAgenda2Buff = true;
        h.fight = (Number(h.fight) || 0) + 1;
        h.agendaFightBonus = 1;
      }
      logAdd(state, '议程二：哈斯塔战斗 +1，伤害达到 5×人数时进入议程三。');
    }
    if (payload.stage === 3) {
      state.agenda.cardId = '03319';
      state.agenda.max = 9;
      state.agenda.doom = 0;
      const h = dcHastur(state);
      if (h) {
        h.cannotDefeat = !state.flags.dcSecret;
        h.immuneDamageUnlessFlag = state.flags.dcSecret ? null : 'dcSecret';
        h.immuneHint = '调查员知道了秘密';
      }
      logAdd(state, '议程三：哈斯塔'+ (state.flags.dcSecret ? '可以被击败。' : '仍不能被击败，直到秘密被记住。'));
    }
    if (payload.from === 2 && !payload.terminal) {
      const beast = E.helpers.spawnEnemy(state, 'dcBeast', '03331');
      if (beast) logAdd(state, '议程二背面：阿尔德巴兰之兽在王之宫殿生成。');
      dcGameRemove(state, '03088');
      const discard = (state.encounter && state.encounter.discard) || [];
      state.encounter = state.encounter || {};
      state.encounter.deck = (state.encounter.deck || []).concat(discard);
      state.encounter.discard = [];
      state.encounter.deck.sort(() => Math.random() - 0.5);
      logAdd(state, '议程二背面：遭遇弃牌堆洗回遭遇牌库。');
    }
    if (payload.terminal) {
      const conv = dcConviction(state);
      const doubt = dcDoubt(state);
      state.pendingResolution = { id: 'dc-agenda3', title: '疯狂灭亡', text: '', choices: [conv >= doubt ? 'R4' : 'R5'] };
      logAdd(state, '议程三终点：进入 ' + (conv >= doubt ? 'R4' : 'R5') + '。');
    }
  };

  dc.hooks.doomPlaced = (state) => {
    if (state.agenda && state.agenda.stage === 1 && (Number(state.agenda.doom) || 0) >= Number(state.agenda.max || 7)) {
      dcOpenAgenda1Back(state);
    }
  };

  dc.hooks.enemyDamaged = (state) => { dcCheckHastur(state); };

  dc.hooks.enemyDefeated = (state, payload) => {
    if (!payload || !payload.enemy) return;
    const e = payload.enemy;
    if (e.key === 'dcMask') {
      const version = Number(state.flags.dcVersion) || 1;
      if (version === 2 && !state.flags.dcMaskByAction) return;
      if (version === 1) return;
      state.flags.dcMaskDefeated = true;
      state.flags.dcMaskDefeatedAt = e.location;
      logAdd(state, '面具男子被击败：');
      dcEnterAct3(state, version);
      return;
    }
    if (String(e.key).indexOf('dcHastur') === 0) {
      if (!state.flags.dcSecret) { e.health = 1; return; }
      state.flags.dcHasturDead = true;
      state.flags['dcHasturV' + (Number(state.flags.dcVersion) || 1)] = true;
      state.flags.dcSecretHeld = true;
      logAdd(state, '哈斯塔被击败：第三幕完成。');
      if (typeof E.helpers.advanceAct === 'function') E.helpers.advanceAct(state);
      return;
    }
    if (e.cultist) {
      const inv = state.inv;
      if (inv) dcTakeEnemyClues(state, inv, e);
    }
  };

  dc.hooks.enemyAttacked = (state, payload) => {
    const e = payload && payload.enemy;
    if (!e) return;
    if (e.key === 'dcAgent') {
      const loc = state.locations[e.location];
      if (loc) dcMoveClueToEnemy(state, e, loc);
    }
  };

  dc.hooks.evaded = (state, payload) => {
    const e = payload && payload.enemy;
    if (!e) return;
    if (e.key === 'dcSpawnHali') {
      const margin = Number(payload.margin);
      if (margin >= 0 && margin <= 2) E.helpers.takeHorror(state, payload.inv, 1);
    }
  };

  dc.fastBlocked = (state, inv) => !!(inv && dcHiddenModes(inv).indexOf('anxiety') >= 0);

  dc.commitBlocked = (state, inv, card) => (!!(card && card.hidden))
    || (!!(inv && dcHiddenModes(inv).indexOf('dismay') >= 0) && !!(card && card.type === 'skill'));

  dc.moveLimit = (state, inv) => (inv && dcHiddenModes(inv).indexOf('dread') >= 0 ? 1 : 0);

  dc.hiddenAction = (state, inv, action) => {
    const idx = Number(action && action.index);
    const cardId = (inv.hand || [])[idx];
    const c = cardId && E.CARDS[cardId];
    if (!c || !c.hidden) return { ok: false, msg: '这张隐藏卡不在手牌' };
    if (c.hiddenMode === 'traitorous') {
      return { ok: false, msg: '恶灵附身（叛变）只能在技能检定开始时投入' };
    }
    if (c.hiddenMode === 'torturous') {
      if ((Number(inv.actions) || 0) < 1) return { ok: false, msg: '行动点不够' };
      if ((Number(inv.resources) || 0) < 5) return { ok: false, msg: '资源不够 5 点' };
      inv.actions -= 1;
      inv.resources -= 5;
      dcDiscardHidden(state, inv, cardId);
      return { ok: true, state: state };
    }
    if (c.hiddenMode === 'murderous') {
      if ((Number(inv.actions) || 0) < 1) return { ok: false, msg: '行动点不够' };
      const targets = dcLiving(state).filter((p) => p.location === inv.location);
      if (!targets.length) return { ok: false, msg: '同地点没有调查员' };
      inv.actions -= 1;
      if (targets.length === 1) {
        E.helpers.takeDamage(state, targets[0], 2);
        dcDiscardHidden(state, inv, cardId);
        logAdd(state, inv.name + ' 对 ' + targets[0].name + ' 造成 2 点伤害。');
        return { ok: true, state: state };
      }
      state.pendingChoice = {
        id: 'dc-possess-target', inv: inv.id, invName: inv.name, cardId: cardId,
        data: { cardId: cardId, invId: inv.id },
        q: '恶灵附身（凶杀）：选择一名同地点调查员承受 2 点伤害',
        options: targets.map((p) => ({ key: String(p.id), label: p.name }))
      };
      return { ok: true, state: state };
    }
    if ((Number(inv.actions) || 0) < 2) return { ok: false, msg: '行动点不够（需要 2 行动）' };
    inv.actions -= 2;
    dcDiscardHidden(state, inv, cardId);
    return { ok: true, state: state };
  };

  dc.testStartOptions = (state, flow, inv) => {
    const here = String((inv && inv.location) || '');
    const owners = (state.players || []).filter((p) => p && String(p.location) === here && !p.defeated
      && (p.hand || []).some((id) => String(id) === '03340'));
    return owners.map((p) => ({
      key: 'dc:possess:' + p.id,
      label: p.name + '：投入恶灵附身（叛变），本次检定自动失败'
    }));
  };

  dc.hooks.horrorChanged = (state, payload) => {
    if (payload && payload.inv) dcPossessionKillCheck(state, payload.inv);
  };

  dc.hooks.testResolved = (state, payload) => {
    if (!payload) return;
    const token = payload.token;
    const inv = payload.inv;
    if (!inv) return;
    if (token === 'cultist' && !payload.success) {
      E.helpers.takeHorror(state, inv, Number(state.flags.dcDifficulty === 'hard' ? 2 : 1));
    }
    if (token === 'tablet' && !payload.success) {
      const h = dcHastur(state);
      const loc = state.locations[inv.location];
      if (h && loc && Number(loc.clues) >= 0) {
        loc.clues = (Number(loc.clues) || 0) + 1;
        logAdd(state, '石板：哈斯塔在场，所在地点获得 1 个线索。');
      }
    }
    if (token === 'elder_thing' && state.lastTest && (state.lastTest.actionKind === 'fight' || state.lastTest.actionKind === 'evade')) {
      const traits = String(state.lastTest.enemyTraits || '');
      if (/怪物|古神|Monster|Ancient/i.test(traits)) {
        inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
        logAdd(state, '古神印记：攻击/闪避怪物或古神后失去 1 行动。');
      }
    }
  };

  dc.hooks.choiceResolved = (state, payload) => {
    if (!payload) return;
    if (payload.id === 'dc-possess-target') {
      state.pendingChoice = null;
      const inv = (state.players || []).find((p) => String(p.id) === String(payload.inv));
      const target = (state.players || []).find((p) => String(p.id) === String(payload.choice));
      if (inv && target) {
        const hiddenCardId = payload.cardId || (payload.data && payload.data.cardId);
        dcDiscardHidden(state, inv, hiddenCardId);
        E.helpers.takeDamage(state, target, 2);
        logAdd(state, inv.name + ' 对 ' + target.name + ' 造成 2 点伤害。');
      }
      return;
    }
    if (payload.id === 'dc-version') {
      state.flags.dcVersion = Number(payload.choice) === 3 ? 3 : 2;
      state.pendingChoice = null;
      if (state.act && state.act.stage === 2) state.act.cardId = ['03321a', '03322a', '03323a'][state.flags.dcVersion - 1];
      logAdd(state, '哈斯塔版本确定为 ' + dcVersionLabel(state.flags.dcVersion) + '。');
      return;
    }
    if (payload.id === 'dc-a1') {
      const choice = String(payload.choice || '');
      if (choice.indexOf('will:') === 0 || choice.indexOf('int:') === 0) {
        const stat = choice.indexOf('will:') === 0 ? 'will' : 'int';
        const id = choice.split(':')[1];
        if (stat === 'will') state.flags.dcA1WillTried = true;
        else state.flags.dcA1IntTried = true;
        const p = (state.players || []).find((x) => String(x.id) === id) || state.inv;
        return E.helpers.runTestThen(state, stat, 4, Math.random, { inv: p }, (ok) => {
          state.pendingChoice = null;
          if (ok) dcAdvanceAgenda1(state, 0);
          else { logAdd(state, '议程一背面的检定失败，必须重新选择另一项。'); dcOpenAgenda1Back(state); }
          return { ok: true, state: state };
        });
      }
      state.pendingChoice = null;
      if (choice === 'horror') {
        dcLiving(state).forEach((p) => E.helpers.takeHorror(state, p, 2));
        dcAdvanceAgenda1(state, 0);
      } else if (choice === 'faint') {
        dcAdvanceAgenda1(state, 1);
      }
      return;
    }
    if (payload.id === 'dc-realm') {
      const info = state.flags.dcRealm;
      const inv = (state.players || []).find((p) => p.id === (info && info.invId));
      if (!info || !inv) { state.flags.dcRealm = null; return; }
      const key = String(payload.choice || '');
      if (key.indexOf('a:') === 0) {
        const idx = Number(key.slice(2));
        if ((inv.assets || [])[idx]) {
          const id = inv.assets.splice(idx, 1)[0];
          inv.discard.push(id);
          info.discarded = (Number(info.discarded) || 0) + 1;
          info.remaining -= dcPrintedCost(E.CARDS[id]);
        }
      }
      if (key.indexOf('h:') === 0) {
        const idx = Number(key.slice(2));
        if ((inv.hand || [])[idx]) {
          const id = inv.hand.splice(idx, 1)[0];
          inv.discard.push(id);
          info.discarded = (Number(info.discarded) || 0) + 1;
          info.remaining -= dcPrintedCost(E.CARDS[id]);
        }
      }
      state.pendingChoice = null;
      dcRealmStep(state);
      return;
    }
    if (payload.id === 'dc-27d' || payload.id === 'dc-30b') {
      const pending = state.dcPendingStory;
      state.pendingChoice = null;
      if (!pending) return;
      const loc = state.locations[pending.locId];
      if (payload.id === 'dc-27d') {
        if (String(payload.choice).indexOf('exhaust:') === 0) {
          const id = String(payload.choice).split(':')[1];
          const e = (state.enemies || []).find((x) => String(x.id) === id || String(x.key) === id);
          if (e) {
            e.exhausted = true;
            e.engagedWith = [];
            (state.players || []).forEach((p) => { p.engagedWith = (p.engagedWith || []).filter((x) => x !== e.id && x !== e.key); });
          }
        } else {
          dcLiving(state).forEach((p) => { p.horror = Math.max(0, (Number(p.horror) || 0) - 5); });
        }
        dcFinalizeStory(state, loc, pending.storyId);
      } else {
        if (payload.choice === 'push') {
          dcLiving(state).forEach((p) => E.helpers.takeHorror(state, p, 2));
          dcDamageHastur(state, 2 * Math.max(1, dcLiving(state).length));
          dcFinalizeStory(state, loc, pending.storyId);
          if (loc) loc.dcLocked = true;
        } else {
          dcFinalizeStory(state, loc, pending.storyId);
        }
      }
      return;
    }
    if (payload.id === 'dc-26b-target') {
      const pending = state.dcPendingStory;
      state.pendingChoice = null;
      if (!pending) return;
      const e = (state.enemies || []).find((x) => String(x.id) === String(payload.choice));
      if (e) {
        e.health = Math.max(0, (Number(e.health) || 0) - 4);
        e.damageTaken = (Number(e.damageTaken) || 0) + 4;
        if (e.health <= 0) E.helpers.defeatEnemy(state, e);
      }
      dcFinalizeStory(state, state.locations[pending.locId], pending.storyId);
    }
  };

  dc.hooks.roundEnd = (state) => {
    (state.players || []).forEach((p) => {
      if (!p.defeated) dcPossessionKillCheck(state, p);
    });
    (state.players || []).forEach((p) => {
      if (p.defeated) return;
      p.threats = (p.threats || []).filter((t) => {
        if (t && t.type === 'roundEndDiscard') {
          logAdd(state, p.name + ' 回合结束弃掉' + t.name + '。');
          if (t.noAssetsEvents) p.noPlay = false;
          return false;
        }
        return true;
      });
      if (p.dcMoveThisRound != null) delete p.dcMoveThisRound;
      if (p.dcFrozenUsed) delete p.dcFrozenUsed;
    });
    (state.enemies || []).forEach((e) => {
      if (e.dcEdictBuff && Number(state.flags.dcEdictRound) !== (Number(state.round) || 1)) {
        e.fight = Math.max(0, (Number(e.fight) || 0) - (Number(e.clues) || 0) - (Number(e.doom) || 0));
        e.dcEdictBuff = false;
      }
    });
  };
  /* ----------------------------------------------------------------
   * 03240 苍白面具 The Pallid Mask
   * ---------------------------------------------------------------- */

  const PM_LOCS = ['03247', '03248', '03249', '03250', '03251', '03252', '03253', '03254', '03255', '03256', '03257'];

  E.defineScenario({
    key: 'oa_03240', scenarioId: '03240',
    chapter: 'The Path to Carcosa · 第六章',
    campaign: 'The Path to Carcosa',
    name: '苍白面具', subtitle: 'The Pallid Mask',
    order: 30006, next: 'oa_03274', xp: 3,
    start: '03247', startLabel: '进入地下墓穴',
    intro: '巴黎地下的石阶一直向下。火把照出的墙壁上，影子比人多。',
    how: '官方流程：地狱之门揭示时带出 2 张地下墓穴，其他地点揭示时按卡面继续带出；暗影坟墓揭示即推进第二幕。第二幕可击败苍白面具下的男子（确信 +2，走逃出生天）或在暗影坟墓共同花 2 线索（疑惑 +2，走引领道路）。第三幕全员回到地狱之门/堵塞通道。议程 1 让所有地点彼此相邻，议程 2 走完全员被击败并受肉体创伤。',
    map: '03247',
    locations: {
      '03247': { revealDirs: ['up', 'down'] },
      '03248': { revealDirs: ['right'] },
      '03249': { investigateStat: 'will', revealDirs: ['up', 'right'] },
      '03250': { revealDirs: ['down', 'right'], handSlotPenalty: 1, text: '调查埋骨洞窟时少 1 个手部槽位。' },
      '03251': { revealDirs: ['up', 'down', 'right'], text: '回合结束受 1 直接恐惧，或随机弃 2 张手牌。' },
      '03252': { revealDirs: ['left', 'right'] },
      '03253': { revealDirs: ['up', 'down', 'right'] },
      '03254': { revealDirs: ['up', 'right'], preMoveTest: { stat: 'agi', difficulty: 3, damage: 1, onlyUnrevealed: true } },
      '03255': { revealDirs: ['down', 'right'], text: '回合结束受 1 直接伤害，或失去 5 资源。' },
      '03256': {},
      '03257': { onReveal: [{ flag: 'pmFoundShadow' }, { log: '暗影坟墓：苍白面具下的男子就在这里。' }] }
    },
    encounters: [
      { id: '03260', cardId: '03260', name: '墙中之眼', effect: 'pmEyes' },
      { id: '03261', cardId: '03261', name: '身后暗影', effect: 'pmShadow' },
      { id: '03262', cardId: '03262', name: '地下深坑', effect: 'pmPit' }
    ],
    enemies: {
      pmSpirit: {
        card: '03241b', name: '死亡鬼灵', fight: 3, evade: 3, health: 5, healthPerInvestigator: true,
        damage: 2, horror: 2, hunter: true, retaliate: true, elite: true, victory: 2,
        traits: '怪物. 灵怪. 精英'
      },
      pmTeacher: {
        card: '03258', name: '地下墓穴讲师', fight: 3, evade: 2, health: 2,
        damage: 0, horror: 1, spawnAny: true, traits: '类人. 附身'
      },
      pmHost: {
        card: '03259', name: '尸体寄居者', fight: 3, evade: 4, health: 5,
        damage: 2, horror: 1, hunter: true, retaliate: true, traits: '怪物'
      },
      pmHaruko: {
        card: '03069b', name: '石丸春子', fight: 2, evade: 4, health: 5,
        damage: 0, horror: 2, hunter: true, elite: true, traits: '怪物. 附身. 精英'
      },
      pmMask: {
        card: '03059', name: '苍白面具下的男子', fight: 4, evade: 4, health: 4,
        damage: 2, horror: 2, elite: true, aloof: true, traits: '类人. 化身. 精英',
        actionAbility: { label: '行动能力：调查', type: 'investigate', shroudBonus: 2 }
      }
    },
    agenda: [
      { id: '03241', doom: 6 },
      { id: '03242', doom: 12, resolution: 'R4' }
    ],
    act: [
      { id: '03243', clues: 0, autoAdvance: { flag: 'pmFoundShadow' } },
      {
        id: '03244', clues: 2, groupClues: 2, groupAt: '03257',
        resolutionChoices: null,
        onAdvance: [{ flag: 'pmDoubt' }, { log: '你选择研究墙上的图文：疑惑 +2。' }]
      },
      {
        id: '03245', clues: 0, autoAdvance: { allAt: '03247' }
      },
      {
        id: '03246', clues: 0, autoAdvance: { allAt: '03256' }
      }
    ],
    resolutions: {
      R1: { label: 'R1 · 从地狱之门逃出', text: '你们从地狱之门冲出地下墓穴。', result: 'win', flags: { pmHellGate: true } },
      R2: { label: 'R2 · 引领道路', text: '你们跟着墙上的图文走向堵塞通道。', result: 'win', flags: { pmLeadWay: true } },
      R4: { label: 'R4 · 亡灵帝国', text: '地下墓穴合拢，所有调查员被埋葬。', result: 'lose', defeatNonResigned: true, trauma: { physical: 1 } }
    },
    winText: '你们回到巴黎的夜色里，身后的石阶还在向下延伸。',
    loseText: '火把熄灭，地下墓穴里只剩下骨头摩擦的声音。'
  });

  const pm = E.SCENARIOS.oa_03240;
  E.registerEncounterEffect('pmEyes', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 3, rng, { inv: inv, label: '墙中之眼' }, (success) => {
      if (success) return;
      const t = state.lastTest || {};
      const failBy = Math.max(1, (Number(t.difficulty) || 3) - (Number(t.total) || 0));
      E.helpers.takeHorror(state, inv, failBy);
      logAdd(state, '墙中之眼：意志(3)失败 ' + failBy + ' 点，受 ' + failBy + ' 恐惧。');
    });
  });
  E.registerEncounterEffect('pmShadow', (state, card, rng, inv) => {
    inv.threats = inv.threats || [];
    if (inv.threats.some((t) => t.cardId === '03261')) {
      logAdd(state, '身后暗影：每名调查员限 1 张，已有副本则弃掉新的一张。');
      return;
    }
    const threat = {
      id: inv.threats.length + 1, cardId: '03261', name: '身后暗影', type: 'treachery', invId: inv.id,
      resolve: (s, who, t) => {
        who.threats = who.threats.filter((x) => x !== t);
        logAdd(state, '身后暗影：你回头看了一眼，暗影散去。');
        return { text: '你回头看了一眼。' };
      }
    };
    inv.threats.push(threat);
    logAdd(state, '身后暗影进入 ' + inv.name + ' 的威胁区。');
  });
  E.registerEncounterEffect('pmPit', (state, card, rng, inv) => {
    state.encounterAttachments = state.encounterAttachments || [];
    const old = state.encounterAttachments.find((a) => a.cardId === '03262');
    if (old) {
      const oldLoc = state.locations[old.location];
      if (oldLoc) oldLoc.shroud = Math.max(0, (Number(oldLoc.shroud) || 0) - 1);
      state.encounterAttachments = state.encounterAttachments.filter((a) => a !== old);
      logAdd(state, '地下深坑：已有副本，弃掉旧的一张并涌浪。');
      E.helpers.drawEncounter(state, rng, inv);
    }
    const loc = state.locations[inv.location];
    if (!loc) return;
    loc.shroud = (Number(loc.shroud) || 0) + 1;
    state.encounterAttachments.push({ cardId: '03262', name: '地下深坑', location: inv.location, ownerId: inv.id });
    logAdd(state, '地下深坑附属于' + loc.name + '，隐蔽 +1。');
  });

  const PM_DIR = { up: [0, -18], down: [0, 18], left: [-22, 0], right: [22, 0] };

  function pmShuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function pmFreeCoord(state, from, dir) {
    const d = PM_DIR[dir] || PM_DIR.right;
    let x = (Number(from.x) || 50) + d[0];
    let y = (Number(from.y) || 50) + d[1];
    const occupied = () => Object.keys(state.locations).some((k) => {
      const l = state.locations[k];
      return l && l.inPlay !== false && Number(l.x) === x && Number(l.y) === y;
    });
    let guard = 0;
    while (occupied() && guard < 8) {
      x += d[0] / 2;
      y += d[1] / 2;
      guard += 1;
    }
    return { x: Math.max(8, Math.min(92, x)), y: Math.max(8, Math.min(92, y)) };
  }

  function pmPlace(state, sourceId, dir) {
    const deck = state.flags.pmDeck || [];
    if (!deck.length) return null;
    const source = state.locations[sourceId];
    if (!source) return null;
    const id = deck.shift();
    state.flags.pmDeck = deck;
    const loc = state.locations[id];
    if (!loc) return null;
    const pos = pmFreeCoord(state, source, dir);
    loc.inPlay = true;
    loc.revealed = false;
    loc.x = pos.x;
    loc.y = pos.y;
    loc.links = [sourceId];
    source.links = (source.links || []).concat([id]);
    Object.keys(state.locations).forEach((otherId) => {
      if (otherId === id || otherId === sourceId) return;
      const o = state.locations[otherId];
      if (!o || o.inPlay === false) return;
      const dx = Math.abs((Number(o.x) || 0) - pos.x);
      const dy = Math.abs((Number(o.y) || 0) - pos.y);
      const adjacent = (dx <= 24 && dy < 1) || (dy <= 20 && dx < 1);
      if (adjacent) {
        loc.links.push(otherId);
        o.links = (o.links || []).concat([id]);
      }
    });
    logAdd(state, source.name + ' ' + dir + '：' + loc.name + ' 入场（未揭示）。');
    return id;
  }

  function pmRevealDraw(state, loc) {
    const dirs = (E.SCENARIOS.oa_03240._locSpec[loc.id] || {}).revealDirs || [];
    let n = 0;
    for (const dir of dirs) {
      if (!(state.flags.pmDeck || []).length) break;
      if (pmPlace(state, loc.id, dir)) n += 1;
    }
    return n;
  }

  const pmSetupBase = pm.hooks.setup;
  pm.hooks.setup = (state, payload) => {
    if (pmSetupBase) pmSetupBase(state, payload);
    PM_LOCS.forEach((id) => {
      const l = state.locations[id];
      if (!l) return;
      l.inPlay = false;
      l.links = [];
      l.revealed = false;
    });
    const startPool = PM_LOCS.filter((id) => id !== '03247' && id !== '03256' && id !== '03257');
    const start = state.flags.pmAwokeInCatacombs
      ? startPool[Math.floor(Math.random() * startPool.length)]
      : '03247';
    state.flags.pmStartId = start;
    const startLoc = state.locations[start];
    startLoc.inPlay = true;
    startLoc.revealed = true;
    startLoc.x = 50;
    startLoc.y = 50;
    const rest = PM_LOCS.filter((id) => id !== start && id !== '03256' && id !== '03257');
    const bottomExtra = pmShuffle(rest).slice(0, 3);
    const bottom = ['03256', '03257'].concat(bottomExtra);
    const top = rest.filter((id) => bottomExtra.indexOf(id) < 0);
    state.flags.pmDeck = pmShuffle(top).concat(bottom);
    for (const p of living(state)) p.location = start;
    state.inv.location = start;
    pmRevealDraw(state, startLoc);
    logAdd(state, '设置：起始地点为' + startLoc.name + '，地下墓穴牌库底部 5 张含暗影坟墓与堵塞通道。');
  };

  /* 揭示时按卡面方向从地下墓穴牌库顶放置地点。 */
  pm.hooks.enterLocation = (state, payload) => {
    if (!payload || !payload.location) return;
    const loc = payload.location;
    if (payload.wasRevealed === false) {
      const n = pmRevealDraw(state, loc);
      if (n) logAdd(state, loc.name + '：从地下墓穴牌库放置 ' + n + ' 个地点。');
    }
    if (loc.id === '03256' && payload.inv && state.act.cardId !== '03246') {
      if (payload.wasRevealed === false) {
        E.helpers.takeDamage(state, payload.inv, 2);
        logAdd(state, '堵塞通道：你受到 2 点伤害。');
      }
      payload.inv.moveLock = { loc: '03256', round: state.round };
      logAdd(state, '堵塞通道：本轮不能离开。');
    }
    if (loc.id === '03257' && state.act.stage === 1) {
      state.flags.pmFoundShadow = true;
      const mask = E.helpers.spawnEnemy(state, 'pmMask', '03257');
      if (mask) { const n = Math.max(1, living(state).length); mask.health += n; mask.maxHealth += n; mask.actionDefeatBlockedAt = '03257'; }
      logAdd(state, '暗影坟墓揭示：苍白面具下的男子现身，进入第二幕。');
      E.helpers.advanceAct(state);
    }
  };

  pm.hooks.playerTurnEnd = (state, payload) => {
    if (!payload || !payload.inv || state.pendingChoice) return;
    const inv = payload.inv;
    if (inv.location === '03251') {
      state.pendingChoice = {
        id: 'pm-well', inv: inv.id, invName: inv.name, q: '百魂之井：受 1 恐惧，或随机弃 2 张手牌',
        options: [{ key: 'horror', label: '受 1 直接恐惧' }, { key: 'discard', label: '随机弃 2 张手牌' }]
      };
    }
    if (inv.location === '03255') {
      state.pendingChoice = {
        id: 'pm-pool', inv: inv.id, invName: inv.name, q: '颤栗水池：受 1 伤害，或失去 5 资源',
        options: [{ key: 'damage', label: '受 1 直接伤害' }, { key: 'resources', label: '失去 5 资源' }]
      };
    }
  };

  pm.hooks.choiceResolved = (state, payload) => {
    if (!payload) return;
    const inv = (state.players || []).find((p) => p.id === payload.inv);
    if (!inv) return;
    if (payload.id === 'pm-shadow') {
      if (payload.choice === 'resources') {
        inv.resources = 0;
        logAdd(state, '身后暗影：弃掉全部资源。');
      } else {
        inv.hand.forEach((id) => inv.discard.push(id));
        inv.hand = [];
        logAdd(state, '身后暗影：弃掉全部手牌。');
      }
      inv.threats = (inv.threats || []).filter((t) => t.cardId !== '03261');
    }
    if (payload.id === 'pm-well') {
      if (payload.choice === 'horror') E.helpers.takeHorror(state, inv, 1);
      else {
        for (let i = 0; i < 2 && inv.hand.length; i++) {
          const idx = Math.floor(Math.random() * inv.hand.length);
          inv.discard.push(inv.hand[idx]);
          inv.hand.splice(idx, 1);
        }
      }
    }
    if (payload.id === 'pm-pool') {
      if (payload.choice === 'damage') E.helpers.takeDamage(state, inv, 1);
      else E.helpers.loseResources(state, inv, 5);
    }
    if (payload.id === 'pm-tunnel') {
      const id = payload.choice;
      logAdd(state, '烛光隧道：你查看了' + (state.locations[id] ? state.locations[id].name : id) + '的已揭示面。');
    }
  };

  pm.locationAbilities = pm.locationAbilities || {};
  pm.locationAbilities['03252'] = {
    label: '行动：智力(3)查看任意墓穴已揭示面（每场一次）', cost: 1,
    use: (state, inv, loc, rng) => {
      if (state.flags.pmTunnel) return { ok: false, msg: '烛光隧道本场游戏已经用过了' };
      return E.helpers.runTestThen(state, 'int', 3, rng || Math.random, { inv }, (ok) => {
      if (!ok) {
        logAdd(state, '烛光隧道：智力检定失败。');
        return { text: '烛光隧道：智力检定失败' };
      }
      state.flags.pmTunnel = true;
      const options = Object.keys(state.locations)
        .filter((id) => state.locations[id].inPlay !== false && state.locations[id].revealed)
        .map((id) => ({ key: id, label: state.locations[id].name }));
      if (!options.length) return { ok: false, msg: '没有已揭示的地下墓穴' };
      state.pendingChoice = { id: 'pm-tunnel', inv: inv.id, invName: inv.name, q: '查看哪个地下墓穴的已揭示面？', options };
      return { text: '烛光隧道：选择要查看的地点' };
      });
    }
  };

  /* 第二幕：击败男子 -> 确信 +2，走 03245；花线索 -> 疑惑 +2，走 03246。 */
  const pmActBase = pm.hooks.actAdvanced;
  pm.hooks.actAdvanced = (state, payload) => {
    if (pmActBase) pmActBase(state, payload);
    if (!payload) return;
    if (payload.stage === 2) {
      const harukoSlain = !!(state.flags.lkHarukoSlain || state.flags['VIPs Slain']);
      if (!harukoSlain) {
        E.helpers.spawnEnemy(state, 'pmHaruko', state.flags.pmStartId || '03247');
        logAdd(state, '第一幕后：石丸春子不在 VIPs Slain，她在起始地点生成。');
      }
      if (!(state.enemies || []).some((e) => e.key === 'pmMask')) {
        const mask = E.helpers.spawnEnemy(state, 'pmMask', '03257');
        if (mask) {
          const n = Math.max(1, living(state).length);
          mask.health += n;
          mask.maxHealth += n;
        }
      }
    }
    if (payload.stage === 3) {
      state.act.cardId = state.flags.pmConviction ? '03245' : '03246';
    }
    if (payload.stage === 4) {
      const target = state.act.cardId === '03245' ? '03247' : '03256';
      if (living(state).every((p) => p.location === target)) {
        state.pendingResolution = { id: state.scenario + '-act-resolution', title: '结局', text: '', choices: [state.act.cardId === '03245' ? 'R1' : 'R2'] };
      }
    }
  };
  pm.hooks.enemyDefeated = (state, payload) => {
    if (!payload || !payload.enemy) return;
    if (payload.enemy.key === 'pmTeacher') {
      E.helpers.spawnEnemy(state, 'pmHost', payload.enemy.location);
      logAdd(state, '地下墓穴讲师倒下后，尸体寄居者从它的躯壳里爬出。');
      return;
    }
    if (payload.enemy.key !== 'pmMask') return;
    if (state.act.stage === 2) {
      state.flags.pmConviction = true;
      state.act.stage = 3;
      state.act.cardId = '03245';
      logAdd(state, '你击败了苍白面具下的男子：确信 +2，进入逃出生天。');
    }
  };

  const pmAgendaBase = pm.hooks.agendaAdvanced;
  pm.hooks.agendaAdvanced = (state, payload) => {
    if (pmAgendaBase) pmAgendaBase(state, payload);
    if (!payload || payload.stage !== 2) return;
    const start = state.flags.pmStartId || '03247';
    if (!(state.enemies || []).some((e) => e.key === 'pmSpirit')) {
      E.helpers.spawnEnemy(state, 'pmSpirit', start);
      logAdd(state, '第一议程结束：死亡鬼灵在起始地点生成。');
    }
  };

  /* 第三幕：轮末地狱之门在场时弃掉最远地点；全员到位则推进。 */
  pm.hooks.playerTurnEnd = (state, payload) => {
    const inv = (payload && payload.inv) || state.inv;
    if (!inv || !(inv.threats || []).some((t) => t.cardId === '03261')) return;
    if (state.pendingChoice) return;
    state.pendingChoice = {
      id: 'pm-shadow', inv: inv.id, invName: inv.name,
      q: '身后暗影：回合结束前没有回头。弃掉全部资源，或弃掉全部手牌？',
      options: [{ key: 'resources', label: '弃掉全部资源' }, { key: 'hand', label: '弃掉全部手牌' }]
    };
  };

  pm.hooks.roundEnd = (state) => {
    const pits = (state.encounterAttachments || []).filter((a) => a.cardId === '03262');
    if (pits.length) {
      pits.forEach((at) => {
        const loc = state.locations[at.location];
        if (!loc) return;
        living(state).filter((p) => p.location === at.location).forEach((p) => E.helpers.takeDamage(state, p, 3));
        loc.shroud = Math.max(0, (Number(loc.shroud) || 0) - 1);
        logAdd(state, '地下深坑：' + loc.name + ' 的调查员各受 3 伤害，深坑弃掉。');
      });
      state.encounterAttachments = (state.encounterAttachments || []).filter((a) => a.cardId !== '03262');
    }
    if (state.act.stage !== 3) return;
    const target = state.act.cardId === '03245' ? '03247' : '03256';
    if (state.act.cardId === '03245' && state.locations['03247'] && state.locations['03247'].inPlay !== false) {
      let far = null;
      let farDist = -1;
      Object.keys(state.locations).forEach((id) => {
        if (id === '03247' || state.locations[id].inPlay === false) return;
        const route = E.helpers.nextStepToward(state, '03247', id);
        const dist = route ? route.dist : 0;
        if (dist > farDist) { far = id; farDist = dist; }
      });
      if (far) {
        const farLoc = state.locations[far];
        const links = (farLoc.links || []).filter((id) => state.locations[id]);
        const dest = links[0] || '03247';
        const movedPlayers = living(state).filter((p) => p.location === far);
        const movedEnemies = (state.enemies || []).filter((e) => e.location === far && e.health > 0);
        movedPlayers.forEach((p) => {
          p.location = dest;
          E.helpers.takeDamage(state, p, 2);
        });
        movedEnemies.forEach((e) => {
          e.location = dest;
          E.helpers.damageEnemy(state, e, 2);
        });
        Object.values(state.locations).forEach((l) => { l.links = (l.links || []).filter((x) => x !== far); });
        delete state.locations[far];
        logAdd(state, '逃出生天：最远的' + farLoc.name + '塌陷，其中调查员与敌人被移到' + (state.locations[dest] ? state.locations[dest].name : dest) + '并各受 2 伤害。');
      }
    }
    if (living(state).every((p) => p.location === target)) {
      state.pendingResolution = {
        id: state.scenario + '-act-resolution',
        title: '第三幕结束',
        text: '',
        choices: [state.act.cardId === '03245' ? 'R1' : 'R2']
      };
      logAdd(state, '全员抵达' + state.locations[target].name + '：第三幕结束。');
    }
  };


  E.defineScenario({
    key: 'oa_03200', scenarioId: '03200',
    chapter: 'The Path to Carcosa · 第五章',
    campaign: 'The Path to Carcosa',
    name: '真相幻影', subtitle: 'Phantom of Truth',
    order: 30005, next: 'oa_03240', xp: 3,
    start: '03214', startLabel: '在奥赛火车站开始',
    intro: '巴黎的夜雾里，风琴声从每一条街巷传来。你们追着那个穿黑衣的高个子，越走越深。',
    how: '官方流程：巴黎轨道沿线地点互通，剧院/公墓/运河为支线。第一幕可花 2 线索推进，也可在轮末场上毁灭≥3 时推进；两条路决定第二幕版本。第二幕「闻风追影」要把 3 线索放到风琴手上；「暗影缠身」改为熬过三个夜晚。风琴手不能受到伤害，只能靠线索/躲避推进。',
    map: '03208>03209,03210,03211;03209>03208,03211,03212;03210>03209,03211,03212;03211>03209,03210,03212;03212>03214,03217,03218;03213>03214;03214>03212,03213,03215,03216;03215>03214;03216>03214,03217;03217>03218,03219;03218>03217,03219;03219>03218,03220;03220>03219',
    locations: {
      '03208': { ability: { label: '快速：弃 1 张手牌，获得等同意志图标数的资源（每轮一次）', cost: 0, oncePerRound: 'poMontparnasse' } },
      '03209': { ability: { label: '行动：揭示每人牌库顶，可打出支援（每轮一次）', oncePerRound: 'poTopCard', ops: [{ draw: 1 }, { log: '你打出揭示的支援牌。' }] } },
      '03210': { ability: { label: '行动：花 1 资源放补给/子弹', ops: [{ resource: -1 }, { log: '你在控制的一张卡上放置 1 个补给或子弹。' }] } },
      '03211': {},
      '03212': { doubleCommitIcons: true },
      '03213': { doubleBase: true },
      '03214': { ability: { label: '行动：花 1 资源移动到任意轨道沿线地点', ops: [{ resource: -1 }, { log: '奥赛火车站。' }] } },
      '03215': {},
      '03216': {},
      '03217': {},
      '03218': {},
      '03219': { enemyDamageBonus: -1, enemyEvadeBonus: 1, ability: { label: '行动：意志(6)放置或移除 1 毁灭（每场一次）', once: 'poNotreDame', ops: [{ test: { stat: 'will', difficulty: 6 } }] } },
      '03220': { ability: { label: '拜亚基移动时视为与卢森堡公园连接', ops: [{ log: '卢森堡公园：拜亚基的移动被观测。' }] } }
    },
    enemies: {
      poOrganist: {
        card: '03221', name: '风琴手（神秘莫测）', fight: 5, evade: 3, health: 99,
        damage: 0, horror: 3, hunter: true, elite: true, immuneDamage: true,
        noAttackAfterHunterMove: true,
        traits: '类人. 化身. 精英'
      },
      poOrganist2: {
        card: '03221b', name: '风琴手（藐视绝望）', fight: 3, evade: 5, health: 99,
        damage: 0, horror: 1, aloof: true, elite: true, immuneDamage: true,
        traits: '类人. 化身. 精英'
      },
      poByakhee: {
        card: '03222', name: '潜行的拜亚基', fight: 5, evade: 3, health: 2,
        damage: 2, horror: 1, hunter: true, traits: '怪物. 拜亚基'
      },
      poJordan: {
        card: '03066b', name: '乔丹·佩里', fight: 2, evade: 2, health: 8,
        damage: 1, horror: 1, hunter: true, elite: true,
        traits: '怪物. 附身. 精英'
      }
    },
    agenda: [
      {
        id: '03201', doom: 6,
        onAdvance: [
          { disengageAll: true },
          { moveEnemyAway: { enemy: 'poOrganist' } },
          { log: '第一夜结束：所有人解除交战，风琴手退向没有人的地点。' }
        ]
      },
      {
        id: '03202', doom: 5,
        onAdvance: [
          { disengageAll: true },
          { moveEnemyAway: { enemy: 'poOrganist' } },
          { spawn: { enemy: 'poByakhee', at: '03220' } },
          { log: '第二夜结束：风琴手再次退去，潜行的拜亚基掠过卢森堡公园。' }
        ]
      },
      {
        id: '03203', doom: 5, terminal: true
      }
    ],
    act: [
      {
        id: '03204', cardIdsByFlag: { poActB: '03205' }, clues: 2,
        onAdvance: [{ flag: 'poCluePath' }]
      },
      {
        id: '03206', clues: 0, resolutionChoices: ['R1', 'R2']
      },
      {
        id: '03207', clues: 0,
        action: {
          label: '快速：团队花 1/人 线索，放置 1 毁灭或自动躲避风琴手（每轮一次）',
          cost: 0,
          can(state) {
            if (state.act.cardId !== '03207') return '当前不是「暗影缠身」';
            if (state.flags['__round:poFast'] === state.round) return '本团队本轮已经用过了';
            const players = living(state);
            const need = players.length;
            const total = players.reduce((n, p) => n + (Number(p.clues) || 0), 0);
            if (total < need) return '团队线索不够（需要 ' + need + '）';
            return null;
          },
          use(state, inv) {
            const players = living(state);
            let due = players.length;
            for (const p of players) {
              const take = Math.min(due, Number(p.clues) || 0);
              p.clues -= take;
              due -= take;
              if (!due) break;
            }
            state.flags['__round:poFast'] = state.round;
            state.pendingChoice = {
              id: 'po-fast', inv: inv.id, invName: inv.name,
              q: '暗影缠身：在当前议程放 1 毁灭，或自动躲避风琴手？',
              options: [{ key: 'doom', label: '放置 1 毁灭' }, { key: 'evade', label: '自动躲避风琴手' }]
            };
            return { text: '团队花费 ' + players.length + ' 个线索。' };
          }
        }
      }
    ],
    encounters: [
      { id: '03223', cardId: '03223', name: '双生太阳', effect: 'poTwinSuns' },
      { id: '03224', cardId: '03224', name: '致命运数', effect: 'poDeadlyFate' },
      { id: '03225', cardId: '03225', name: '折磨和弦', effect: 'poChords' },
      { id: '03226', cardId: '03226', name: '呆若木鸡', effect: 'poFrozen' },
      { id: '03227', cardId: '03227', name: '失魂落魄', effect: 'poLostSoul' }
    ],
    resolutions: {
      R1: { label: 'R1 · 没有闯入密会', text: '你们击退了风琴手的幻影，但巴黎的夜还没有结束。', result: 'win', flags: { poEnding1: true } },
      R2: { label: 'R2 · 闯入密会', text: '你们闯进圣巴拿波教堂的密会，看见黄衣之王的信徒。', result: 'win', flags: { poCrashedSecret: true } },
      R3: { label: 'R3 · 第三夜', text: '第三夜结束时，疑惑压过了确信，幻影吞没了巴黎。', result: 'lose' }
    },
    winText: '风琴手消失在晨雾里。',
    loseText: '巴黎的街道在雾中折叠，你们再也找不到回旅馆的路。'
  });

  const po = E.SCENARIOS.oa_03200;
  po.enemyFightBonus = (state, enemy) => {
    if (enemy && enemy.key === 'poByakhee' && enemy.exhausted) return -3;
    return 0;
  };

  E.registerEncounterEffect('poTwinSuns', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'int', 4, rng, { inv: inv, label: '双生太阳' }, (success) => {
      if (success) return;
      const t = state.lastTest || {};
      const failBy = Math.max(1, (Number(t.difficulty) || 4) - (Number(t.total) || 0));
      state.pendingChoice = {
        id: 'po-twin', inv: inv.id, invName: inv.name,
        q: '双生太阳失败 ' + failBy + ' 点：移除 1 个毁灭，或每失败 1 点受 1 恐惧',
        options: [{ key: 'doom', label: '移除 1 个毁灭' }, { key: 'horror', label: '受 ' + failBy + ' 点恐惧' }]
      };
    });
  });

  E.registerEncounterEffect('poDeadlyFate', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 3, rng, { inv: inv, label: '致命运数' }, (success) => {
      if (success) return;
      const found = E.helpers.searchEncounterEnemy(state, inv, 9, rng, { fallbackDraw: false });
      const enemy = state.flags && state.flags.lastSearchEnemy;
      if (!found || !enemy) {
        E.helpers.takeHorror(state, inv, 1);
        logAdd(state, '致命运数：遭遇牌库中没有敌人，受 1 恐惧。');
        return;
      }
      state.pendingChoice = {
        id: 'po-fate', inv: inv.id, invName: inv.name, data: { enemyId: enemy.id },
        q: '致命运数：抽取该敌人，或让它从弃牌堆攻击你',
        options: [{ key: 'draw', label: '抽取敌人' }, { key: 'attack', label: '让敌人攻击' }]
      };
    });
  });

  E.registerEncounterEffect('poLostSoul', (state, card, rng, inv) => {
    const conv = poConviction(state);
    const doubt = poDoubt(state);
    const stat = conv > doubt ? 'int' : 'will';
    const diff = conv > doubt ? (Number(inv.stats && inv.stats.will) || 3) : (Number(inv.stats && inv.stats.int) || 3);
    E.helpers.runTestThen(state, stat, diff, rng, { inv: inv, label: '失魂落魄' }, (success) => {
      if (success) return;
      E.helpers.takeDamage(state, inv, 2);
      logAdd(state, '失魂落魄：' + (stat === 'int' ? '智力' : '意志') + '(' + diff + ') 失败，受 2 伤害。');
    });
  });

  E.registerEncounterEffect('poChords', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 5, rng, { inv: inv, label: '折磨和弦' }, (success) => {
      if (success) return;
      const t = state.lastTest || {};
      const failBy = Math.max(0, (Number(t.difficulty) || 5) - (Number(t.total) || 0));
      inv.threats = inv.threats || [];
      if (failBy <= 0) {
        logAdd(state, '折磨和弦：失败差值为 0，弃掉。');
        return;
      }
      inv.threats.push({
        id: inv.threats.length + 1, cardId: '03225', name: '折磨和弦', type: 'treachery',
        invId: inv.id, resources: failBy,
        resolve: (s, who, th) => {
          who.threats = who.threats.filter((x) => x !== th);
          logAdd(state, '折磨和弦：你摆脱了这段刺耳的和弦。');
          return { text: '你摆脱了这段和弦。' };
        }
      });
      logAdd(state, '折磨和弦附身：带 ' + failBy + ' 个资源，之后每打出一张卡费用 +1 并移除 1 资源。');
    });
  });
  E.registerEncounterEffect('poFrozen', (state, card, rng, inv) => {
    inv.threats = inv.threats || [];
    if (inv.threats.some((t) => t.cardId === '03226')) return;
    inv.threats.push({
      id: inv.threats.length + 1, cardId: '03226', name: '呆若木鸡', type: 'treachery',
      invId: inv.id, extraActionFirst: true
    });
    logAdd(state, '呆若木鸡进入 ' + inv.name + ' 的威胁区：每轮首次移动/攻击/躲避多花 1 行动。');
  });
  po.cardCostModifier = (state, inv, card) => {
    if (!inv || !(inv.threats || []).some((t) => t.cardId === '03225' && (Number(t.resources) || 0) > 0)) return 0;
    return 1;
  };
  po.additionalPlayCost = (state, inv, card) => {
    const th = (inv && inv.threats || []).find((t) => t.cardId === '03225' && (Number(t.resources) || 0) > 0);
    if (!th) return null;
    th.resources = Math.max(0, (Number(th.resources) || 0) - 1);
    if (th.resources <= 0) {
      inv.threats = inv.threats.filter((x) => x !== th);
      logAdd(state, '折磨和弦：最后一个资源被移除，弃掉。');
    }
    return null;
  };
  po.hooks.playerTurnEnd = (state, payload) => {
    const inv = (payload && payload.inv) || state.inv;
    const th = (inv && inv.threats || []).find((t) => t.cardId === '03226');
    if (!th) return;
    E.helpers.runTestThen(state, 'will', 3, state.rng || Math.random, { inv: inv, label: '呆若木鸡' }, (success) => {
      if (!success) {
        logAdd(state, '呆若木鸡：意志(3)失败，本回合结束时未能挣脱。');
        return;
      }
      inv.threats = inv.threats.filter((x) => x !== th);
      logAdd(state, '呆若木鸡：意志(3)成功，弃掉。');
    });
  };

  function poConviction(state) {
    const f = state.flags || {};
    if (typeof f.poConviction === 'number') return f.poConviction;
    if (typeof f.convictionCount === 'number') return f.convictionCount;
    return (f.ccConviction ? 1 : 0) + (f.pmConviction ? 1 : 0) + (Number(f.conviction) || 0);
  }
  function poDoubt(state) {
    const f = state.flags || {};
    if (typeof f.poDoubt === 'number') return f.poDoubt;
    if (typeof f.doubtCount === 'number') return f.doubtCount;
    return (f.ccDoubt ? 1 : 0) + (f.pmDoubt ? 1 : 0) + (Number(f.doubt) || 0);
  }
  function poChooseVersion(state) {
    const conv = poConviction(state);
    const doubt = poDoubt(state);
    return conv > doubt ? 'II' : 'I';
  }
  function poStartLocation(state) {
    const f = state.flags || {};
    const interviewed = !!(f.lkInterviewed || f.lkJordanInterviewed || f['VIPs Interviewed']);
    const slain = !!(f.lkJordanSlain || f['VIPs Slain']);
    if (interviewed && !slain) {
      for (const p of living(state)) p.resources = (Number(p.resources) || 0) + 3;
      return '03208';
    }
    return '03214';
  }
  function poRemoveLocation(state, id) {
    if (!state.locations[id]) return;
    delete state.locations[id];
    Object.keys(state.locations).forEach((x) => {
      const l = state.locations[x];
      if (l && Array.isArray(l.links)) l.links = l.links.filter((y) => y !== id);
    });
  }

  /* 官方设置：按确信/疑惑选第一幕版本，三组双面地点各随机保留一张。 */
  po.hooks.setup = (state) => {
    state.flags = state.flags || {};
    state.flags.poActVersion = poChooseVersion(state);
    state.act.cardId = state.flags.poActVersion === 'II' ? '03205' : '03204';
    const pairs = [['03209', '03210'], ['03212', '03213'], ['03217', '03218']];
    for (const pair of pairs) {
      const keep = pair[Math.floor(Math.random() * pair.length)];
      pair.forEach((id) => { if (id !== keep) poRemoveLocation(state, id); });
    }
    const start = poStartLocation(state);
    for (const p of living(state)) p.location = start;
    state.inv.location = start;
    if (state.locations[start]) state.locations[start].revealed = true;
    logAdd(state, '设置：第一幕使用 v.' + state.flags.poActVersion + '，从' + state.locations[start].name + '开始。');
  };
  const poActBase = po.hooks.actAdvanced;
  po.hooks.actAdvanced = (state, payload) => {
    if (poActBase) poActBase(state, payload);
    if (!payload) return;
    if (payload.stage !== 2) return;
    const version = state.flags.poActVersion || 'I';
    const byDoom = !!state.flags.poDoomPath;
    const players = living(state);
    const lead = players[0] || state.inv;
    const far = Object.keys(state.locations)
      .filter((id) => state.locations[id] && state.locations[id].inPlay !== false && id !== (lead && lead.location))
      .sort((a, b) => {
        const dist = (id) => Math.min(...players.map((p) => (E.helpers.nextStepToward(state, id, p.location) || {}).dist || 999));
        return dist(b) - dist(a);
      })[0] || '03220';
    if (version === 'II') {
      state.act.cardId = '03207';
      const at = byDoom ? lead.location : far;
      E.helpers.spawnEnemy(state, 'poOrganist2', at);
      if (byDoom) {
        for (const p of players) E.helpers.takeHorror(state, p, 2);
        logAdd(state, 'v.II 毁灭推进：风琴手（藐视绝望）在队长所在地点现身，全员受 2 恐惧。');
      } else {
        logAdd(state, 'v.II 线索推进：风琴手（藐视绝望）在离全员最远的地点现身。');
      }
    } else {
      state.act.cardId = '03206';
      const at = byDoom ? far : lead.location;
      E.helpers.spawnEnemy(state, 'poOrganist', at);
      if (byDoom) {
        for (const p of players) E.helpers.takeHorror(state, p, 2);
        logAdd(state, 'v.I 毁灭推进：风琴手（神秘莫测）在最远地点现身，全员受 2 恐惧。');
      } else {
        logAdd(state, 'v.I 线索推进：风琴手（神秘莫测）在队长所在地点现身。');
      }
    }
  };

  /* 轮末：第一幕且毁灭≥3 -> 记录毁灭推进方式。 */
  po.hooks.roundEnd = (state) => {
    if (state.act.stage === 1 && (Number(state.agenda.doom) || 0) >= 3) {
      state.flags.poDoomPath = true;
      logAdd(state, '轮末毁灭达到 3：风琴手以毁灭方式推进第一幕。');
      E.helpers.advanceAct(state);
    }
  };

  /* 风琴手不能受伤，只能通过线索推进；这里补攻击提示。 */

  /* 第一夜/第二夜结束：解除交战，把风琴手朝远离最近调查员的方向移动 1 格。 */
  function poMoveOrganistAway(state) {
    const organist = (state.enemies || []).find((e) => e.key === 'poOrganist' || e.key === 'poOrganist2');
    if (!organist) return;
    const from = organist.location;
    const links = (state.locations[from] && state.locations[from].links) || [];
    if (!links.length) return;
    const players = living(state);
    const dist = (id) => Math.min(...players.map((p) => (E.helpers.nextStepToward(state, id, p.location) || {}).dist || 999));
    const empty = links.filter((id) => state.locations[id] && !players.some((p) => p.location === id));
    const pool = empty.length ? empty : links.filter((id) => state.locations[id]);
    if (!pool.length) return;
    pool.sort((a, b) => dist(b) - dist(a));
    organist.location = pool[0];
    organist.exhausted = false;
    logAdd(state, '风琴手退向' + state.locations[pool[0]].name + '。');
  }
  const poAgendaBase = po.hooks.agendaAdvanced;
  po.hooks.agendaAdvanced = (state, payload) => {
    if (poAgendaBase) poAgendaBase(state, payload);
    if (!payload) return;
    poMoveOrganistAway(state);
    if (payload.stage === 2) {
      const slain = !!(state.flags.lkJordanSlain || state.flags['VIPs Slain']);
      if (!slain && state.locations['03208']) {
        E.helpers.spawnEnemy(state, 'poJordan', '03208');
        logAdd(state, '第二夜结束：乔丹·佩里不在 VIPs Slain，他在蒙巴纳斯生成。');
      }
      living(state).forEach((p) => {
        const links = ((state.locations[p.location] || {}).links || []).filter((id) => state.locations[id] && state.locations[id].inPlay !== false && id !== p.location);
        if (!links.length) return;
        E.helpers.queueChoice(state, {
          id: 'po-back-move', inv: p.id, invName: p.name,
          q: '第二夜结束：你可以移动到连接地点',
          options: [{ key: 'stay', label: '留在原地' }].concat(links.map((id) => ({ key: id, label: state.locations[id].name })))
        });
      });
    }
    if (payload.stage === 3 && payload.terminal) {
      const conv = poConviction(state);
      const doubt = poDoubt(state);
      if (doubt >= conv) {
        state.pendingResolution = { id: state.scenario + '-agenda-resolution', title: '第三夜结束', text: '', choices: ['R3'] };
        logAdd(state, '第三夜结束：疑惑不少于确信，进入 R3。');
        return;
      }
      if (state.act.cardId === '03206') {
        state.act.cardId = '03207';
        state.act.label = '第2幕 · 暗影缠身';
        logAdd(state, '第三夜结束：确信多于疑惑，推进到第二幕「暗影缠身」。');
      }
      const choice = (state.flags.poCrashedSecret || state.flags.ccCrashedSecret) ? 'R2' : 'R1';
      state.pendingResolution = { id: state.scenario + '-act-resolution', title: '熬过三个夜晚', text: '', choices: [choice] };
      logAdd(state, '熬过三个夜晚：进入 ' + choice + '。');
    }
  };

  po.hooks.enemyMoved = (state, payload) => {
    if (!payload || !payload.enemy || state.phase !== 'enemy') return;
    const e = payload.enemy;
    if (e.key !== 'poOrganist' || !e.hunter || e.health <= 0) return;
    if ((e.engagedWith || []).length || e.engaged) return;
    if (state.flags['__round:poHunterExtra'] === state.round) return;
    if (e.skipAttackRound !== state.round) return;
    const players = living(state);
    if (!players.length) return;
    let best = null;
    for (const p of players) {
      const route = E.helpers.nextStepToward(state, e.location, p.location);
      if (route && (!best || route.dist < best.dist)) best = { step: route.step, dist: route.dist };
    }
    if (!best) return;
    state.flags['__round:poHunterExtra'] = state.round;
    E.helpers.enterEnemyLocation(state, e, best.step);
    e.skipAttackRound = state.round;
    logAdd(state, '风琴手（神秘莫测）因猎手移动后仍未交战，再次结算猎手移动。');
  };

  po.hooks.investigate = (state, payload) => {
    if (!payload || !payload.success || !payload.location) return;
    if (payload.location.id !== '03215') return;
    if (Number(payload.location.clues) > 0) return;
    payload.inv.moveLock = { loc: '03215', round: state.round };
    logAdd(state, '拉雪兹神父公墓：本轮结束前不能离开。');
  };

  po.hooks.enterLocation = (state, payload) => {
    if (!payload || !payload.location) return;
    if (payload.location.id === '03211' && payload.wasRevealed === false && !state.pendingChoice) {
      state.pendingChoice = {
        id: 'po-puppet', inv: payload.inv.id, invName: payload.inv.name,
        q: '大木偶剧场：受 2 恐惧，或把全部非弱点手牌洗回牌库再抽等量',
        options: [{ key: 'horror', label: '受 2 恐惧' }, { key: 'shuffle', label: '洗回手牌并重抽' }]
      };
    }
    if (payload.location.id !== '03218') return;
    if (!payload.inv) return;
    payload.inv.moveLock = { loc: '03218', round: state.round };
    logAdd(state, '玛黑区：本轮结束前不能离开。');
  };

  po.hooks.evade = (state, payload) => {
    if (!payload || !payload.success || !payload.enemy) return;
    if (payload.inv.location !== '03216') return;
    const key = '__round:poCanal';
    if (state.flags[key] === state.round) return;
    const e = payload.enemy;
    const links = (state.locations['03216'] && state.locations['03216'].links) || [];
    const free = links.filter((id) => state.locations[id] && !living(state).some((p) => p.location === id));
    if (!free.length) return;
    e.location = free[0];
    e.engaged = false;
    e.engagedWith = [];
    state.flags[key] = state.round;
    logAdd(state, '圣马丁运河：' + e.name + ' 被移到' + state.locations[free[0]].name + '。');
  };

  po.hooks.enemyAttackedByInvestigator = (state, payload) => {
    if (!payload || !payload.success || !payload.enemy) return;
    if (state.act.stage !== 2 || state.act.cardId !== '03206') return;
    if (!/^poOrganist/.test(String(payload.enemy.key || ''))) return;
    if (state.flags['__round:poClues'] == null && state.flags['__round:poCluesRound'] !== state.round) {
      state.flags['__round:poClues'] = 0;
      state.flags['__round:poCluesRound'] = state.round;
    }
    const used = state.flags['__round:poCluesRound'] === state.round ? (Number(state.flags['__round:poClues']) || 0) : 0;
    const limit = living(state).length;
    if (used >= limit) return;
    const eligible = living(state).filter((p) => p.location === payload.inv.location && (Number(p.clues) || 0) > 0);
    if (!eligible.length || state.pendingChoice) return;
    state.pendingChoice = {
      id: 'po-clue', inv: payload.inv.id, invName: payload.inv.name,
      q: '成功攻击风琴手：同地点一名调查员可放置 1 个线索到风琴手（团队本轮 ' + used + '/' + limit + '）',
      options: eligible.map((p) => ({ key: 'po-clue:' + p.id, label: p.name + '（线索 ' + p.clues + '）' }))
    };
  };

  po.hooks.turnStart = (state, payload) => {
    if (!payload || !payload.inv || payload.inv.location !== '03217') return;
    const key = '__round:poMarais';
    if (state.flags[key] === state.round) return;
    state.flags[key] = state.round;
    E.helpers.drawCards(state, payload.inv, 1);
    logAdd(state, '玛黑区：回合开始抽 1 张牌。');
  };

  function poWillIcons(card) {
    if (!card) return 0;
    if (card.icons && typeof card.icons.will === 'number') return card.icons.will;
    if (card.icons && typeof card.icons.willpower === 'number') return card.icons.willpower;
    return Number(card.will) || Number(card.willpower) || Number(card.skill_willpower) || 0;
  }
  po.locationAbilities['03208'].use = (state, inv) => {
    const key = '__round:poMontparnasse';
    if (state.flags[key] === state.round) return { ok: false, msg: '蒙巴纳斯本轮已经用过了' };
    if (!inv.hand || !inv.hand.length) return { ok: false, msg: '没有手牌可弃' };
    state.pendingChoice = {
      id: 'po-will-discard', inv: inv.id, invName: inv.name,
      q: '蒙巴纳斯：弃 1 张手牌，获得等同意志图标数的资源',
      options: inv.hand.map((id, i) => ({
        key: 'po-will:' + i,
        label: ((E.CARDS[id] && E.CARDS[id].name) || id) + '（意志 ' + poWillIcons(E.CARDS[id]) + '）'
      }))
    };
    return { text: '蒙巴纳斯：选择要弃掉的手牌' };
  };

  po.locationAbilities['03209'].use = (state, inv) => {
    const key = '__round:poTopCard';
    if (state.flags[key] === state.round) return { ok: false, msg: '蒙马特尔本轮已经用过了' };
    state.flags[key] = state.round;
    for (const p of (state.players || [])) {
      if (p.defeated) continue;
      const top = (p.deck || [])[p.deck.length - 1];
      if (top) logAdd(state, '蒙马特尔：' + p.name + ' 牌库顶是「' + ((E.CARDS[top] && E.CARDS[top].name) || top) + '」。');
    }
    const top = (inv.deck || [])[inv.deck.length - 1];
    const card = top && E.CARDS[top];
    if (card && card.type === 'asset' && (Number(inv.resources) || 0) >= (Number(card.cost) || 0)) {
      state.pendingTop = { invId: inv.id, cardId: top };
      state.pendingChoice = {
        id: 'po-top', inv: inv.id, invName: inv.name,
        q: '可以打出揭示的支援「' + (card.name || top) + '」（费用 ' + (Number(card.cost) || 0) + '）',
        options: [{ key: 'play', label: '支付费用打出' }, { key: 'skip', label: '不打出' }]
      };
      return { text: '蒙马特尔：揭示牌库顶，选择是否打出支援' };
    }
    (state.players || []).forEach((p) => {
      for (let i = (p.deck || []).length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = p.deck[i]; p.deck[i] = p.deck[j]; p.deck[j] = t;
      }
    });
    return { text: '蒙马特尔：揭示牌库顶，没有可打出的支援，牌库已混洗' };
  };

  po.locationAbilities['03214'].use = (state, inv, loc, rng) => {    if ((Number(inv.resources) || 0) < 1) return { ok: false, msg: '资源不足' };
    const options = Object.keys(state.locations)
      .filter((id) => state.locations[id].inPlay !== false && id !== inv.location
        && (/Rail|铁路/.test(String(state.locations[id].traits || ''))
          || ['03208', '03209', '03210', '03212', '03213', '03217', '03218', '03219'].indexOf(id) >= 0))
      .map((id) => ({ key: id, label: state.locations[id].name }));
    if (!options.length) return { ok: false, msg: '没有可前往的轨道沿线地点' };
    state.pendingChoice = { id: 'po-rail', inv: inv.id, invName: inv.name, q: '选择要前往的轨道沿线地点', options };
    return { text: '奥赛火车站：选择目的地' };
  };

  po.locationAbilities['03219'].use = (state, inv, loc, rng) => {
    if (state.flags.poNotreDameUsed) return { ok: false, msg: '巴黎圣母院每场只能使用一次' };
    state.flags.poNotreDameUsed = true;
    return E.helpers.runTestThen(state, 'will', 6, rng || Math.random, { inv }, (ok) => {
    if (!ok) {
      logAdd(state, '巴黎圣母院：意志检定失败。');
      return { text: '巴黎圣母院：意志检定失败' };
    }
    state.pendingChoice = {
      id: 'po-doom', inv: inv.id, invName: inv.name, q: '在当前密谋上放置还是移除 1 个毁灭？',
      options: [{ key: 'add', label: '放置 1 毁灭' }, { key: 'remove', label: '移除 1 毁灭' }]
    };
    return { text: '巴黎圣母院：意志检定成功，选择毁灭标记处理' };
    });
  };

  po.hooks.choiceResolved = (state, payload) => {
    if (!payload) return;
    const inv = (state.players || []).find((p) => p.id === payload.inv);
    if (!inv) return;
    if (payload.id === 'po-back-move') {
      if (payload.choice !== 'stay' && state.locations[payload.choice]) {
        inv.location = payload.choice;
        logAdd(state, inv.name + '在第二夜结束后移动到' + state.locations[payload.choice].name + '。');
      }
    }
    if (payload.id === 'po-twin') {
      if (payload.choice === 'doom') {
        state.agenda.doom = Math.max(0, (Number(state.agenda.doom) || 0) - 1);
        logAdd(state, '双生太阳：移除 1 个毁灭。');
      } else {
        const t = state.lastTest || {};
        const failBy = Math.max(1, (Number(t.difficulty) || 4) - (Number(t.total) || 0));
        E.helpers.takeHorror(state, inv, failBy);
        logAdd(state, '双生太阳：受 ' + failBy + ' 点恐惧。');
      }
    }
    if (payload.id === 'po-fate') {
      const e = (state.enemies || []).find((x) => String(x.id) === String(payload.data && payload.data.enemyId));
      if (e) {
        if (payload.choice === 'attack') {
          E.helpers.enemyAttackNow(state, e, inv, e.damage, e.horror);
          state.enemies = state.enemies.filter((x) => x !== e);
          logAdd(state, '致命运数：' + e.name + ' 从弃牌堆攻击后回到弃牌堆。');
        } else {
          e.location = inv.location;
          e.engaged = true;
          e.engagedWith = [inv.id];
          logAdd(state, '致命运数：抽取并交战 ' + e.name + '。');
        }
      }
    }
    if (payload.id === 'po-will-discard') {
      const m = /^po-will:(\d+)$/.exec(String(payload.choice || ''));
      const idx = m ? Number(m[1]) : -1;
      const cardId = idx >= 0 ? inv.hand[idx] : null;
      if (cardId) {
        const card = E.CARDS[cardId] || {};
        const gain = poWillIcons(card);
        inv.hand.splice(idx, 1);
        inv.discard.push(cardId);
        inv.resources = (Number(inv.resources) || 0) + gain;
        state.flags['__round:poMontparnasse'] = state.round;
        logAdd(state, '蒙巴纳斯：弃掉「' + (card.name || cardId) + '」，获得 ' + gain + ' 资源。');
      }
    }
    if (payload.id === 'po-fast') {
      if (payload.choice === 'doom') {
        E.helpers.addDoom(state, 1);
        logAdd(state, '暗影缠身：团队花费线索，在当前议程放置 1 个毁灭。');
      } else if (payload.choice === 'evade') {
        const organist = (state.enemies || []).find((e) => e.key === 'poOrganist' || e.key === 'poOrganist2');
        if (organist) {
          organist.exhausted = true;
          organist.engaged = false;
          organist.engagedWith = [];
          logAdd(state, '暗影缠身：风琴手被自动躲避并横置。');
        }
      }
    }
    if (payload.id === 'po-clue') {
      const who = (state.players || []).find((p) => 'po-clue:' + p.id === payload.choice);
      const organist = (state.enemies || []).find((e) => e.key === 'poOrganist');
      if (who && organist && (Number(who.clues) || 0) > 0) {
        who.clues -= 1;
        organist.clues = (Number(organist.clues) || 0) + 1;
        state.flags['__round:poClues'] = (Number(state.flags['__round:poClues']) || 0) + 1;
        logAdd(state, who.name + ' 把 1 个线索放到风琴手上（' + organist.clues + '/' + (3 * living(state).length) + '）。');
        if (organist.clues >= 3 * living(state).length) {
          logAdd(state, '风琴手身上的线索达到阈值，第二幕推进。');
          E.helpers.advanceAct(state);
        }
      }
    }
    if (payload.id === 'po-puppet') {
      if (payload.choice === 'horror') {
        E.helpers.takeHorror(state, inv, 2);
      } else {
        const n = inv.hand.length;
        inv.deck = (inv.deck || []).concat(inv.hand);
        inv.hand = [];
        for (let i = inv.deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const t = inv.deck[i]; inv.deck[i] = inv.deck[j]; inv.deck[j] = t;
        }
        E.helpers.drawCards(state, inv, n);
        logAdd(state, '大木偶剧场：洗手牌并重抽 ' + n + ' 张。');
      }
    }
    if (payload.id === 'po-top') {
      const top = state.pendingTop;
      state.pendingTop = null;
      if (top && payload.choice === 'play' && top.cardId) {
        const c = E.CARDS[top.cardId];
        const cost = Number(c && c.cost) || 0;
        if ((Number(inv.resources) || 0) >= cost) {
          const idx = (inv.deck || []).indexOf(top.cardId);
          if (idx >= 0) inv.deck.splice(idx, 1);
          inv.resources -= cost;
          inv.hand.push(top.cardId);
          logAdd(state, '蒙马特尔：打出揭示的支援「' + ((c && c.name) || top.cardId) + '」。');
        }
      }
      (state.players || []).forEach((p) => {
        for (let i = (p.deck || []).length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const t = p.deck[i]; p.deck[i] = p.deck[j]; p.deck[j] = t;
        }
      });
      logAdd(state, '蒙马特尔：所有调查员牌库已混洗。');
    }
    if (payload.id === 'po-rail') {
      if (!state.locations[payload.choice]) return;
      inv.resources -= 1;
      inv.location = payload.choice;
      state.locations[payload.choice].revealed = true;
      logAdd(state, '奥赛火车站：花 1 资源来到' + state.locations[payload.choice].name + '。');
    }
    if (payload.id === 'po-doom') {
      state.agenda.doom = Math.max(0, (Number(state.agenda.doom) || 0) + (payload.choice === 'add' ? 1 : -1));
      logAdd(state, '巴黎圣母院：当前密谋' + (payload.choice === 'add' ? '放置' : '移除') + ' 1 个毁灭。');
    }
  };

  /* 第二幕「暗影缠身」：第三夜结束前没有推进；这里只保留 R3。 */


  /* =========================================================
     03159 邪秽誓约（The Unspeakable Oath）官方 1:1 重写
     - 六组遭遇：The Unspeakable Oath / Hastur's Gift / Inhabitants of Carcosa
       / Delusions / Decay & Filth / Agents of Hastur
     - 7 个 Monster、7 个 Possessed 单独 set aside；Daniel 与 4 张病人拘禁室另行 set aside
     - Eastern / Western Asylum Halls 各随机移除 1 张
     - 第二幕按是否 tookClasp 使用 v.I / v.II
     - 三幕、四议程、R1/R2/R3，Investigator Defeat 先于结局处理
     ========================================================= */

  const UO_MONSTER_IDS = ['03183', '03183', '03089', '03089', '01175', '01175', '03088'];
  const UO_POSSESSED_IDS = ['03184', '03184', '03184', '03095', '03095', '03096', '03096'];
  const UO_ASYLUM_IDS = ['03168', '03169', '03170', '03171'];
  const UO_TASK_KEYS = ['uoTaskFire', 'uoTaskPatients', 'uoTaskDistract', 'uoTaskRelease', 'uoTaskPatrol', 'uoTaskWay'];

  function uoShuffle(state, cards) {
    const arr = cards || [];
    const rng = state.uoRng || Math.random;
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function uoCardIs(card, trait) {
    return !!(card && String(card.traits || '').indexOf(trait) >= 0);
  }

  function uoTakeCards(state, ids) {
    const deck = state.encounter && state.encounter.deck || [];
    const taken = [];
    ids.forEach((id) => {
      const idx = deck.findIndex((c) => String(c && c.cardId) === String(id));
      if (idx >= 0) taken.push(deck.splice(idx, 1)[0]);
    });
    return taken;
  }

  function uoPlaceMonsterBeneathAct(state, rng, why, opts) {
    const pile = state.uoMonsterPile || [];
    if (!pile.length) {
      logAdd(state, '没有可用的 set-aside 怪物。');
      return null;
    }
    state.uoRng = rng || state.uoRng || Math.random;
    const idx = Math.floor(state.uoRng() * pile.length);
    const card = pile.splice(idx, 1)[0];
    const forceShuffle = !!(opts && opts.shuffle);
    if (forceShuffle || (state.agenda.stage >= 3 && !(opts && opts.beneath))) {
      state.encounter.deck.push(card);
      uoShuffle(state, state.encounter.deck);
      logAdd(state, (why || '效果') + '：随机选择的怪物被洗入遭遇牌库（His Domain）。');
    } else {
      state.uoBeneathAct = state.uoBeneathAct || [];
      state.uoBeneathAct.push(card);
      logAdd(state, (why || '效果') + '：随机选择的怪物被置于幕牌库下（不查看）。');
    }
    return card;
  }

  function uoShuffleDiscardAndBeneath(state, rng) {
    state.uoRng = rng || state.uoRng || Math.random;
    const cards = [];
    if (state.encounter && state.encounter.discard) {
      cards.push(...state.encounter.discard.splice(0, state.encounter.discard.length));
    }
    if (state.uoBeneathAct) {
      cards.push(...state.uoBeneathAct.splice(0, state.uoBeneathAct.length));
    }
    state.encounter.deck.push(...cards);
    uoShuffle(state, state.encounter.deck);
    const monsters = cards.filter((c) => uoCardIs(c, '怪物')).length;
    logAdd(state, '遭遇弃牌堆与幕牌库下的 ' + cards.length + ' 张牌洗入遭遇牌库。');
    return monsters;
  }

  function uoShuffleSetAside(state, pileKey, rng, label) {
    const pile = state[pileKey] || [];
    if (!pile.length) return 0;
    state.uoRng = rng || state.uoRng || Math.random;
    state.encounter.deck.push(...pile.splice(0, pile.length));
    uoShuffle(state, state.encounter.deck);
    logAdd(state, (label || 'set-aside 牌') + ' 已洗入遭遇牌库。');
    return pile.length;
  }

  function uoApplyChaosBag(state, addType) {
    state.chaos = (state.chaos || []).filter((t) => ['cultist', 'tablet', 'elder_thing'].indexOf(String(t)) < 0);
    state.chaos.push(addType, addType);
    state.flags.uoChaosBagReset = addType;
    logAdd(state, '混沌袋：移除所有旧日支配者符号，加入 2 个 ' + addType + '。');
  }

  function uoConstanceSlain(state) {
    if (state.flags.lkConstanceSlain) return true;
    const list = state.flags.lkSlain;
    return Array.isArray(list) && list.some((n) => String(n).indexOf('康斯坦丝') >= 0);
  }

  function uoConstanceInterviewed(state) {
    const list = state.flags.lkInterviewed;
    return Array.isArray(list) && list.some((n) => String(n).indexOf('康斯坦丝') >= 0);
  }

  function uoTasks(state) {
    return UO_TASK_KEYS.filter((k) => !!state.flags[k]).length;
  }

  function uoMarkTask(state, key, text) {
    if (!state.flags[key]) {
      state.flags[key] = true;
      logAdd(state, text + '（出逃准备 ' + uoTasks(state) + '/6，需要 4 项）');
    }
    if (uoTasks(state) >= 4) E.helpers.checkAct(state);
  }

  function uoAddThreat(inv, cardId, type, name, extra) {
    inv.threats = inv.threats || [];
    if (type !== 'uoWhisper' && inv.threats.some((t) => t.type === type)) return null;
    const t = Object.assign({
      id: (Number(inv.nextThreatId) || 0) + 1,
      cardId: cardId, type: type, name: name, threat: true
    }, extra || {});
    inv.nextThreatId = t.id;
    inv.threats.push(t);
    return t;
  }

  function uoHiddenModes(inv) {
    return ((inv && inv.hand) || []).map((id) => E.CARDS[id]).filter((c) => c && c.hidden).map((c) => c.hiddenMode);
  }

  function uoDiscardHidden(state, inv, id) {
    const ix = (inv.hand || []).indexOf(id);
    if (ix < 0) return false;
    inv.hand.splice(ix, 1);
    const card = E.CARDS[id] || {};
    if (card.hidden && card.type === 'treachery' && state.encounter) {
      state.encounter.discard = state.encounter.discard || [];
      state.encounter.discard.push(id);
    } else {
      inv.discard = inv.discard || [];
      inv.discard.push(id);
    }
    return true;
  }

  function uoNearestPossessedLocation(state, fromId) {
    const seen = { [fromId]: true };
    let frontier = [fromId];
    while (frontier.length) {
      const next = [];
      for (const id of frontier) {
        const loc = state.locations[id];
        if (!loc) continue;
        if ((state.enemies || []).some((e) => e.health > 0 && e.location === id && uoCardIs(e, '附身'))) return id;
        (loc.links || []).forEach((to) => {
          if (!seen[to] && state.locations[to] && state.locations[to].inPlay) {
            seen[to] = true;
            next.push(to);
          }
        });
      }
      frontier = next;
    }
    return null;
  }

  function uoMovePossessedToInv(state, inv, rng) {
    const at = uoNearestPossessedLocation(state, inv.location);
    if (at == null) return null;
    let e = (state.enemies || []).find((x) => x.health > 0 && x.location === at && uoCardIs(x, '附身'));
    if (!e) return null;
    e.exhausted = false;
    let guard = 0;
    while (e.location !== inv.location && guard++ < 20) {
      const route = E.helpers.nextStepToward(state, e.location, inv.location);
      if (!route) break;
      E.helpers.enterEnemyLocation(state, e, route.step);
    }
    e.engaged = true;
    e.engagedWith = [inv.id];
    inv.engagedWith = inv.engagedWith || [];
    if (inv.engagedWith.indexOf(e.id) < 0) inv.engagedWith.push(e.id);
    logAdd(state, '黄衣之王的舞蹈：' + e.name + ' 重整并逐地点移动到 ' + inv.name + ' 身边交战。');
    E.helpers.enemyAttackNow(state, e, inv, Number(e.damage) || 0, Number(e.horror) || 0);
    return e;
  }

  function uoAddCourage(state) {
    (state.players || []).forEach((p) => {
      if (p.defeated) return;
      state.storyAssets = state.storyAssets || [];
      state.storyAssets.push({
        key: 'uoCourage' + String(p.id),
        name: '勇气', cardId: 'uoCourage', controller: p.id, location: p.location,
        asset: true, ally: false, cost: 0, sanity: 2, maxSanity: 2,
        text: '面朝下放在你的游戏区域，视为 0 费、无技能图标、2 神智的勇气资产；离场时弃掉。'
      });
    });
    logAdd(state, '康斯坦丝的信息：每位调查员获得一张「勇气」。');
  }

  function uoKeyActionCan(state, inv) {
    if (state.flags.uoKeysResolved) return '钥匙已经拿到了';
    if (state.act.stage !== 1) return '现在不是第一幕';
    if (!state.act.clues) return '取钥匙需要先收集线索';
    const here = E.helpers.livingPlayers(state).filter((p) => p.location === inv.location);
    const sum = here.reduce((n, p) => n + (Number(p.clues) || 0), 0);
    if (sum < Number(state.act.clues)) return '本地点线索不足（需要共同花费 ' + state.act.clues + '）';
    return false;
  }

  function uoOpenKeysChoice(state, inv, rng) {
    if (rng) state.uoRng = rng;
    const tried = state.flags.uoKeysTried || [];
    const choices = [
      { key: 'combat', label: '武力 4：把护士按在墙上抢钥匙' },
      { key: 'agi', label: '敏捷 4：从她腰间解下钥匙' },
      { key: 'int', label: '智力 4：找出备用钥匙' }
    ].filter((o) => tried.indexOf(o.key) < 0);
    choices.push({ key: 'force', label: '强行夺取（不检定，记录你袭击了她）' });
    E.helpers.queueChoice(state, {
      id: 'uoKeys', kind: 'custom', inv: inv.id, invName: inv.name,
      title: '取得钥匙', text: '失败过的选项本幕不能再次选择；也可以强行夺取。',
      options: choices, data: { cardId: '03163' }
    });
  }

  function uoChooseStartHall(state, inv, halls) {
    E.helpers.queueChoice(state, {
      id: 'uoStartHall', kind: 'custom', inv: inv.id, invName: inv.name,
      title: '选择起始地点', text: '从剩余的 Asylum Halls 中选择一个开始。',
      options: halls.map((id) => ({ key: id, label: state.locations[id].name + '（' + id + '）' })),
      data: { cardId: 'setup' }
    });
  }

  E.defineScenario({
    key: 'oa_03159', scenarioId: '03159',
    chapter: 'The Path to Carcosa · 第四章',
    campaign: 'The Path to Carcosa',
    name: '邪秽誓约', subtitle: 'The Unspeakable Oath',
    order: 30004, next: 'oa_03200', xp: 0,
    start: '03168', startLabel: '进入阿卡姆疯人院',
    canResign: true, resignAt: ['03176'], resignationTitle: '逃出疯人院', resignMark: true,
    cluesPerInvestigator: true,
    intro: '你们以探视的名义进入阿卡姆疯人院。铁门在身后锁上时，走廊尽头传来一声不属于病人的笑。',
    how: '官方 1:1：六组遭遇；7 个 Monster 与 7 个 Possessed 单独 set aside；东西两侧 Asylum Halls 各随机移除 1 张；第一幕共同花 3 线索/人取得钥匙；第二幕按是否携带黑玛瑙扣环使用 v.I/v.II；第三幕完成 6 项出逃准备中的 4 项；第四幕在花园撤退。',
    campaignFlags: ['tookClasp', 'lkInterviewed', 'lkSlain', 'lkConstanceSlain', 'uoR1', 'uoR2', 'uoR3', 'uoKingClaimed', 'uoNewInvestigatorWithClasp', 'uoChaosBagReset'],
    map: '03168>03169,03170,03171,03172,03173,03174,03175;03169>03168,03170,03171,03172,03173,03174,03175;03170>03168,03169,03171,03172,03173,03174,03175;03171>03168,03169,03170,03172,03173,03174,03175;03172>03168,03169,03170,03171,03173,03174;03173>03168,03169,03170,03171,03172,03174;03174>03168,03169,03170,03171,03172,03173;03175>03168,03169,03170,03171,03176,03177;03176>03175;03177>03175,03178,03179,03180,03181;03178>03177;03179>03177;03180>03177;03181>03177',
    locations: {
      '03168': { name: '疯人院大厅', clues: 0, shroud: 2, traits: '阿卡姆疯人院' },
      '03169': { name: '疯人院大厅', clues: 1, shroud: 3, traits: '阿卡姆疯人院', enemyHorrorBonus: 1 },
      '03170': { name: '疯人院大厅', clues: 0, shroud: 3, traits: '阿卡姆疯人院' },
      '03171': { name: '疯人院大厅', clues: 1, shroud: 2, traits: '阿卡姆疯人院' },
      '03172': { name: '厨房', clues: 1, shroud: 2, traits: '阿卡姆疯人院' },
      '03173': { name: '食堂', clues: 2, shroud: 2, victory: 1, traits: '阿卡姆疯人院' },
      '03174': { name: '医务室', clues: 1, shroud: 3, victory: 1, traits: '阿卡姆疯人院' },
      '03175': { name: '后院', clues: 1, shroud: 1, traits: '阿卡姆疯人院' },
      '03176': { name: '花园', clues: 1, shroud: 3, traits: '阿卡姆疯人院' },
      '03177': { name: '地下室走廊', clues: 1, shroud: 4, victory: 1, traits: '阿卡姆疯人院. 地下室' },
      '03178': { name: '病人拘禁室', clues: 1, shroud: 2, enterCostPersonalClues: 1, traits: '阿卡姆疯人院. 拘禁室' },
      '03179': { name: '病人拘禁室', clues: 1, shroud: 5, enterCostPersonalClues: 1, traits: '阿卡姆疯人院. 拘禁室' },
      '03180': { name: '病人拘禁室', clues: 1, shroud: 3, enterCostPersonalClues: 1, traits: '阿卡姆疯人院. 拘禁室' },
      '03181': { name: '病人拘禁室', clues: 1, shroud: 2, enterCostPersonalClues: 1, traits: '阿卡姆疯人院. 拘禁室' }
    },
    act: [
      {
        id: '03163', name: '阿卡姆疯人院', clues: 3, cluesPerInvestigator: true,
        requiresFlag: 'uoKeysResolved', requiresText: '取得钥匙',
        action: {
          label: '行动：取得钥匙（共同花费线索）', cost: 1,
          can: uoKeyActionCan,
          use: (state, inv, curDef, rng) => {
            if (uoKeyActionCan(state, inv)) return { ok: false, msg: uoKeyActionCan(state, inv) };
            const need = Number(state.act.clues) || 0;
            const here = E.helpers.livingPlayers(state).filter((p) => p.location === inv.location);
            let due = need;
            here.forEach((p) => {
              const take = Math.min(due, Number(p.clues) || 0);
              p.clues -= take;
              due -= take;
            });
            state.act.clues = 0;
            logAdd(state, '共同花费 ' + need + ' 个线索尝试取得钥匙。');
            uoOpenKeysChoice(state, inv, rng);
            return { text: '开始取得钥匙。' };
          }
        },
        backText: '任何调查员可以尝试以下一种方式取得钥匙（每种方式每幕只能尝试一次）。若失败，选择另一种；也可以强行夺取。'
      },
      {
        id: '03164', cardId: '03164', cardIdsByFlag: { uoNoClasp: '03165' },
        name: '真正可怕的人', autoAdvance: { flag: 'uoFoundDaniel' },
        backText: 'v.I（携带黑玛瑙扣环）：将丹尼尔作为盟友交给丹尼尔拘禁室的一位调查员，然后把遭遇弃牌堆与幕牌库下的敌人洗入遭遇牌库。v.II（未携带）：丹尼尔是敌人，在拘禁室生成。'
      },
      {
        id: '03166', name: '出逃计划', autoAdvance: { custom: (state) => uoTasks(state) >= 4 },
        backText: '将遭遇弃牌堆与幕牌库下的每张敌人洗入遭遇牌库。若以此法洗入至少 3 个 Monster 敌人，意志最低的调查员弃遭遇牌直到弃出一张 Monster 敌人，并抽出该敌人。'
      },
      {
        id: '03167', name: '告别疯人院', resolution: 'R3', resolutionByFlag: { uoKeysTakenByForce: 'R2' },
        backText: '调查员们从花园逃出疯人院。若强行夺取钥匙，进入 R2；否则进入 R3。'
      }
    ],
    agenda: [
      { id: '03160', name: '锁闭', doom: 2, backText: '将遭遇弃牌堆与所有 set-aside 的 Possessed 敌人洗入遭遇牌库。队长随机选择一个 set-aside 的 Monster 敌人置于幕牌库下，不查看。' },
      { id: '03161', name: '精神折磨', doom: 7, backText: '队长随机选择一个 set-aside 的 Monster 敌人洗入遭遇牌库，不查看。若康斯坦丝·杜梅因不在“VIPs Slain”，在花园生成她。' },
      { id: '03162', name: '他的领地', doom: 8, terminal: true, backText: '未撤退的调查员全部被击败。若有调查员已撤退，他们可以立即推进到第四幕 b。' }
    ],
    enemies: {
      uoGorger: {
        key: 'uoGorger', cardId: '03183', name: '疯人院暴食怪', englishName: 'Asylum Gorger',
        traits: '怪物. 憎恶', fight: 4, health: 5, evade: 4, damage: 3, horror: 3, victory: 0,
        hunter: true, noAoO: true, noAttackAfterHunterMove: true, spawnAt: '03177',
        text: '生成：地下室走廊。猎手。不能对收容所吞食者进行趁乱攻击。若它在猎手移动中移动，本阶段不能攻击。'
      },
      uoHaunted: {
        key: 'uoHaunted', cardId: '03184', name: '阴魂不散的病人', englishName: 'Haunted Patient',
        traits: '类人. 附身', fight: 2, health: 2, evade: 3, damage: 1, horror: 0, victory: 0,
        preyMostSanity: true, spawnNearestTrait: '阿卡姆疯人院',
        text: '生成：最近的阿卡姆疯人院地点。猎物：剩余神智最多的调查员。强制：当你攻击被附身的病人时，受到 1 点恐惧。'
      },
      uoSeer: {
        key: 'uoSeer', cardId: '03095', name: '印记的先知', englishName: 'Seer of the Sign',
        traits: '类人. 附身', fight: 3, health: 4, evade: 1, damage: 1, horror: 1, victory: 0,
        text: '强制：印记的先知与你交战后，你受到 1 点伤害，并对它造成 1 点伤害。'
      },
      uoPuppet: {
        key: 'uoPuppet', cardId: '03096', name: '哈斯塔的傀儡', englishName: 'Puppet of Hastur',
        traits: '类人. 附身', fight: 2, health: 2, evade: 3, damage: 1, horror: 1, victory: 0,
        text: '强制：哈斯塔的傀儡与你交战后，选择受到 1 点恐惧，或它得到 +3 武力直到调查阶段结束。'
      },
      uoByakhee: {
        key: 'uoByakhee', cardId: '01175', name: '尖叫的拜亚基', englishName: 'Screeching Byakhee',
        traits: '怪物. 拜亚基', fight: 3, health: 4, evade: 3, damage: 1, horror: 2, victory: 1,
        hunter: true, preySanity: true, bonusVsLowSanity: 1,
        text: '猎物：剩余神智最低的调查员。猎手。当它与剩余神智 4 或更少的调查员交战时，得到 +1 武力与 +1 敏捷。'
      },
      uoSpawn: {
        key: 'uoSpawn', cardId: '03089', name: '哈利的后裔', englishName: 'Spawn of Hali',
        traits: '怪物. 生物', fight: 4, health: 4, evade: 2, damage: 1, horror: 2, victory: 0,
        retaliate: true, preyHorror: true,
        text: '猎物：恐惧最多的调查员。反击。强制：当你以 2 点或更少的差值成功躲避哈利的后裔时，受到 1 点恐惧。'
      },
      uoBeast: {
        key: 'uoBeast', cardId: '03088', name: '毕宿五之兽', englishName: 'Beast of Aldebaran',
        traits: '怪物. 精英', fight: 3, health: 7, evade: 5, damage: 2, horror: 1, victory: 1,
        massive: true, elite: true, assignMax: true,
        text: '巨大。精英。当分配毕宿五之兽的攻击造成的伤害与恐惧时，必须尽可能将伤害与恐惧分配给同一张卡牌，然后才能分配给另一张卡牌。'
      },
      uoDaniel: {
        key: 'uoDaniel', cardId: '03182b', name: '丹尼尔·契斯特菲尔德', englishName: 'Daniel Chesterfield',
        traits: '类人. 附身. 精英', fight: 3, health: 4, evade: 3, damage: 1, horror: 1, victory: 1,
        preyStat: 'combat', elite: true, spawnAt: '03178',
        parley: { custom: true },
        text: '猎物：武力最高的调查员。精英。行动：若你控制黑玛瑙扣环，谈判。向丹尼尔展示扣环，他后退并倒成一具不动的躯壳；将他加入胜利区。'
      },
      uoConstance: {
        key: 'uoConstance', cardId: '03065b', name: '康斯坦丝·杜梅因', englishName: 'Constance Dumaine',
        traits: '怪物. 附身. 精英', fight: 4, health: 6, evade: 1, damage: 0, horror: 0, victory: 0,
        hunter: true, elite: true, spawnAt: '03176',
        text: '猎手。精英。若康斯坦丝·杜梅因已横置，她得到 +3 武力。胜利 0。'
      },
      uoRoach: {
        key: 'uoRoach', cardId: '03103', name: '蟑螂群', englishName: 'Roach Swarm',
        traits: '生物. 群体', fight: 0, health: 2, evade: 3, damage: 1, horror: 0, victory: 0,
        text: 'X 等于蟑螂群所在地点的隐蔽值。蟑螂群的武力值为 -X。'
      }
    },
    encounters: [
      { cardId: '03185', name: '约束衣', type: 'treachery', effect: 'uoStraitjacket', quantity: 2 },
      { cardId: '03186', name: '疯狂礼物（怜悯）', type: 'treachery', effect: 'uoGiftPity', quantity: 1 },
      { cardId: '03187', name: '疯狂礼物（悲惨）', type: 'treachery', effect: 'uoGiftMisery', quantity: 1 },
      { cardId: '03188', name: '危墙迫近', type: 'treachery', effect: 'uoWalls', quantity: 3 },
      { cardId: '03097', name: '黄衣之王的舞蹈', type: 'treachery', effect: 'uoDance', quantity: 2 },
      { cardId: '03084a', name: '脑海中的低语（沮丧）', type: 'treachery', effect: 'uoWhisperDismay', quantity: 1 },
      { cardId: '03084b', name: '脑海中的低语（恐惧）', type: 'treachery', effect: 'uoWhisperDread', quantity: 1 },
      { cardId: '03084c', name: '脑海中的低语（焦虑）', type: 'treachery', effect: 'uoWhisperAnxiety', quantity: 1 },
      { cardId: '03084d', name: '脑海中的低语（怀疑）', type: 'treachery', effect: 'uoWhisperDoubt', quantity: 1 },
      { cardId: '03085', name: '陷入疯狂', type: 'treachery', effect: 'uoDescent', quantity: 2, surge: true },
      { cardId: '03101', name: '腐蚀', type: 'treachery', effect: 'uoCorrosion', quantity: 2 },
      { cardId: '03102', name: '软泥', type: 'treachery', effect: 'uoOoze', quantity: 2 },
      { cardId: '01176', name: '黄衣之印', type: 'treachery', effect: 'uoYellowSign', quantity: 2 },
      { cardId: '03183', enemy: 'uoGorger', type: 'enemy', quantity: 2 },
      { cardId: '03184', enemy: 'uoHaunted', type: 'enemy', quantity: 3 },
      { cardId: '03095', enemy: 'uoSeer', type: 'enemy', quantity: 2 },
      { cardId: '03096', enemy: 'uoPuppet', type: 'enemy', quantity: 2 },
      { cardId: '01175', enemy: 'uoByakhee', type: 'enemy', quantity: 2 },
      { cardId: '03089', enemy: 'uoSpawn', type: 'enemy', quantity: 2 },
      { cardId: '03088', enemy: 'uoBeast', type: 'enemy', quantity: 1 },
      { cardId: '03182b', enemy: 'uoDaniel', type: 'enemy', quantity: 1 },
      { cardId: '03103', enemy: 'uoRoach', type: 'enemy', quantity: 2 }
    ],
    resolutions: {
      R1: {
        label: 'R1 · 国王取走了它的祭品', result: 'win',
        text: '记录：the King claimed its victims。所有调查员发疯，需要更换新调查员；若携带黑玛瑙扣环，新调查员继承它。移除所有 cultist/tablet/elder_thing 符号，加入 2 个 cultist，跳过 Interlude II 直接前往 Scenario V。',
        apply: (state) => {
          state.flags.uoR1 = true;
          state.flags.uoKingClaimed = true;
          (state.players || []).forEach((p) => { p.insane = true; p.defeated = true; p.defeatReason = '被国王取走'; });
          state.flags.uoNewInvestigatorWithClasp = !!state.flags.tookClasp;
          uoApplyChaosBag(state, 'cultist');
        }
      },
      R2: {
        label: 'R2 · 在逃离时遭到袭击', result: 'win',
        text: '记录：the investigators were attacked as they escaped the Asylum。每名调查员受到 1 点肉体创伤。经验等于胜利区。移除所有符号后加入 2 个 tablet，进入 Interlude II。',
        apply: (state) => {
          state.flags.uoR2 = true;
          E.helpers.livingPlayers(state).forEach((p) => {
            p.trauma = p.trauma || { physical: 0, mental: 0 };
            p.trauma.physical = (Number(p.trauma.physical) || 0) + 1;
            logAdd(state, p.name + ' 受到 1 点肉体创伤。');
          });
          uoApplyChaosBag(state, 'tablet');
        }
      },
      R3: {
        label: 'R3 · 逃出了疯人院', result: 'win',
        text: '记录：the investigators escaped the Asylum。经验等于胜利区。移除所有符号后加入 2 个 elder_thing，进入 Interlude II。',
        apply: (state) => { state.flags.uoR3 = true; uoApplyChaosBag(state, 'elder_thing'); }
      }
    }
  });

  const uo = E.SCENARIOS.oa_03159;

  /* 卡面混乱袋：Easy/Standard 与 Hard/Expert 两套。 */
  uo.tokenRules = {
    skull: (state, inv) => {
      const hard = state.difficulty === 'hard' || state.difficulty === 'expert';
      return hard ? 0 : -1;
    },
    cultist: (state, inv) => -(Number(inv && inv.horror) || 0),
    tablet: (state, inv) => {
      const loc = state.locations[inv && inv.location];
      return -(Number(loc && loc.shroud) || 0);
    },
    elder_thing: 0
  };

  /* Hard/Expert：skull 额外揭示 1 个标记；每检定限一次。 */
  uo.revealAnotherToken = (state, token, inv) => {
    const hard = state.difficulty === 'hard' || state.difficulty === 'expert';
    return !!(hard && token === 'skull');
  };

  /* elder_thing：0。选择随机怪物置于幕牌库下，或本次检定自动失败。 */
  uo.testTokenOptions = (state, flow) => {
    if (!flow || (flow.token !== 'elder_thing' && flow.token2 !== 'elder_thing')) return [];
    return [
      { key: 'scn:uo-elder-monster', label: '随机怪物置于幕牌库下' },
      { key: 'scn:uo-elder-fail', label: '本次检定自动失败' }
    ];
  };

  uo.testTokenChoice = (state, flow, inv, choice) => {
    if (!flow || (flow.token !== 'elder_thing' && flow.token2 !== 'elder_thing')) return;
    if (choice === 'scn:uo-elder-monster') {
      uoPlaceMonsterBeneathAct(state, state.uoRng, 'elder_thing');
      flow.uoElderChoice = 'monster';
    } else if (choice === 'scn:uo-elder-fail' || choice === 'tst:token-skip') {
      flow.uoElderChoice = 'fail';
    }
  };

  uo.adjustTestFlow = (state, flow) => {
    if (flow && flow.uoElderChoice === 'fail') flow.beginAutoFail = true;
  };

  uo.campaignAfter = function (camp, state) {
    camp.flags = camp.flags || {};
    camp.flags.campaignChaosBag = (state.chaos || []).slice();
    if (state.flags && state.flags.uoR1) {
      camp.flags.uoNewInvestigatorWithClasp = !!state.flags.tookClasp;
      camp.flags.uoR1NeedsNewRoster = true;
    }
  };

  uo.storyAbilityFor = function (state, sa, inv) {
    if (!sa || sa.key !== 'uoDanielAlly' || String(sa.controller) !== String(inv && inv.id)) return null;
    const targets = (state.players || []).filter((p) => p && !p.defeated && !p.resigned
      && String(p.id) !== String(inv.id) && String(p.location) === String(inv.location));
    return {
      label: '快速：移交丹尼尔', cost: 0,
      can: () => targets.length ? null : '同地点没有其他调查员',
      use: () => {
        if (targets.length === 1) {
          const target = targets[0];
          sa.controller = target.id;
          sa.location = target.location;
          return { text: inv.name + ' 将丹尼尔移交给 ' + target.name + '。' };
        }
        state.pendingChoice = {
          id: 'uoDanielPass', inv: inv.id, invName: inv.name,
          title: '移交丹尼尔', text: '选择同地点的一名调查员接管丹尼尔。',
          options: targets.map((p) => ({ key: String(p.id), label: p.name }))
        };
        return { text: '选择丹尼尔的接管者。' };
      }
    };
  };

  uo.encounterSurge = (state, card) => {
    if (!card) return false;
    if (String(card.cardId) === '03085') return true;
    if (String(card.cardId) === '03097') {
      return !(state.enemies || []).some((e) => e.health > 0 && uoCardIs(e, '附身'));
    }
    return false;
  };

  uo.canAdvanceAct = (state, def) => {
    if (def && def.id === '03166') {
      return uoTasks(state) >= 4 ? false : '还需要完成更多出逃准备（当前 ' + uoTasks(state) + '/6）';
    }
    return false;
  };

  /* Setup：按官方收集牌组、分组 set aside、移除两间大厅、选择起始地点、永久难度标记、Courage。 */
  const uoBaseSetup = uo.hooks.setup;
  uo.hooks.setup = (state, payload) => {
    if (uoBaseSetup) uoBaseSetup(state, payload);
    const rng = (payload && payload.rng) || state.uoRng || Math.random;
    state.uoRng = rng;
    state.flags = state.flags || {};

    state.uoMonsterPile = uoTakeCards(state, UO_MONSTER_IDS);
    state.uoPossessedPile = uoTakeCards(state, UO_POSSESSED_IDS);
    state.uoDanielAside = uoTakeCards(state, ['03182b']);
    state.uoBeneathAct = [];
    state.flags.uoMonsterSetAside = state.uoMonsterPile.length;
    state.flags.uoPossessedSetAside = state.uoPossessedPile.length;

    /* 两间大厅：西侧 03168/03169，东侧 03170/03171，各随机移除 1 张。 */
    const west = ['03168', '03169'];
    const east = ['03170', '03171'];
    const removeWest = west[Math.floor(rng() * west.length)];
    let removeEast = east[Math.floor(rng() * east.length)];
    if (removeEast === removeWest) removeEast = east[(east.indexOf(removeEast) + 1) % east.length];
    [removeWest, removeEast].forEach((id) => {
      state.locations[id].inPlay = false;
      state.locations[id].revealed = false;
      state.gameRemoved = state.gameRemoved || [];
      state.gameRemoved.push(id);
    });
    const halls = UO_ASYLUM_IDS.filter((id) => id !== removeWest && id !== removeEast);
    UO_ASYLUM_IDS.forEach((id) => {
      state.locations[id].inPlay = halls.indexOf(id) >= 0;
      state.locations[id].revealed = halls.indexOf(id) >= 0;
    });
    state.flags.uoHallsRemoved = [removeWest, removeEast];
    state.flags.uoStartHalls = halls;

    /* 六个公共地点入场；厨房/花园/地下室在第二幕前锁住。 */
    ['03172', '03173', '03174', '03175', '03176', '03177'].forEach((id) => {
      state.locations[id].inPlay = true;
      state.locations[id].revealed = false;
    });
    ['03172', '03176', '03177'].forEach((id) => { state.locations[id].sealed = true; });
    ['03178', '03179', '03180', '03181'].forEach((id) => {
      state.locations[id].inPlay = false;
      state.locations[id].revealed = false;
    });
    state.locations['03172'].noInvestigate = false;

    /* 永久战役 token。 */
    const perm = { easy: '-2', standard: '-3', hard: '-4', expert: '-5' }[state.difficulty || 'standard'] || '-3';
    state.chaos = state.chaos || [];
    state.chaos.push(perm);
    state.flags.uoPermanentToken = perm;

    /* 第二幕版本。 */
    if (!state.flags.tookClasp) state.flags.uoNoClasp = true;

    /* 起始地点：每人从剩余大厅中选择。 */
    (state.players || []).forEach((p) => { p.location = halls[0]; });
    state.start = halls[0];
    if ((state.players || []).length) {
      (state.players || []).forEach((p) => uoChooseStartHall(state, p, halls));
    }

    if (uoConstanceInterviewed(state)) uoAddCourage(state);
    logAdd(state, 'Setup：Monster ' + state.uoMonsterPile.length + ' / Possessed ' + state.uoPossessedPile.length + '，移除大厅 ' + removeWest + '、' + removeEast + '。');
  };

  /* 幕推进：第二幕解锁上锁地点；第二幕 b 处理 v.I/v.II；第三幕 b 洗回牌库。 */
  const uoBaseActAdvanced = uo.hooks.actAdvanced;
  uo.hooks.actAdvanced = (state, payload) => {
    if (uoBaseActAdvanced) uoBaseActAdvanced(state, payload);
    if (payload && payload.stage === 2) {
      ['03172', '03176', '03177'].forEach((id) => { state.locations[id].sealed = false; });
      logAdd(state, '第二幕：阿卡姆疯人院的锁与未揭示面文字不再阻止进入。');
    }
    if (payload && payload.stage === 3) {
      if (state.flags.uoNoClasp) {
        if (!(state.enemies || []).some((e) => e.key === 'uoDaniel' && e.health > 0)) {
          E.helpers.spawnEnemy(state, 'uoDaniel', '03178');
          logAdd(state, '第二幕 b（v.II）：丹尼尔在拘禁室以敌人身份出现。');
        }
      } else {
        const atCell = E.helpers.livingPlayers(state).filter((p) => p.location === '03178');
        const pick = atCell[0] || E.helpers.livingPlayers(state)[0];
        if (pick) {
          state.storyAssets = state.storyAssets || [];
          state.storyAssets.push({
            key: 'uoDanielAlly', name: '丹尼尔·契斯特菲尔德', cardId: '03182a',
            controller: pick.id, location: '03178', asset: true, ally: true,
            health: 1, maxHealth: 1, sanity: 3, maxSanity: 3,
            text: '盟友。快速：将丹尼尔移交给同地点的调查员。强制：你受到恐惧时，若未分配给丹尼尔，受到 1 点伤害。'
          });
          logAdd(state, '第二幕 b（v.I）：' + pick.name + ' 控制丹尼尔。');
        }
        const monsters = uoShuffleDiscardAndBeneath(state, (payload && payload.rng) || state.uoRng);
        state.flags.uoAct2ShuffledMonsters = monsters;
      }
    }
    if (payload && payload.stage === 4) {
      const monsters = uoShuffleDiscardAndBeneath(state, (payload && payload.rng) || state.uoRng);
      if (monsters >= 3) {
        const low = E.helpers.livingPlayers(state).sort((a, b) => E.helpers.totalStat(state, a, 'will') - E.helpers.totalStat(state, b, 'will'))[0];
        if (low) {
          let found = null;
          while (state.encounter.deck.length) {
            const card = state.encounter.deck.shift();
            state.encounter.discard.push(card);
            if (card.enemy && uoCardIs(E.CARDS[card.enemy] || {}, '怪物')) { found = card; break; }
          }
          if (found) E.helpers.resolveEncounterCard(state, found, (payload && payload.rng) || state.uoRng, low);
          logAdd(state, '第三幕 b：洗入了 ' + monsters + ' 个 Monster，意志最低的 ' + low.name + ' 抽到了怪物。');
        }
      }
    }
  };

  /* 议程推进 / 终局。 */
  const uoBaseAgendaAdvanced = uo.hooks.agendaAdvanced;
  uo.hooks.agendaAdvanced = (state, payload) => {
    if (uoBaseAgendaAdvanced) uoBaseAgendaAdvanced(state, payload);
    if (payload && payload.stage === 2) {
      if (state.encounter && state.encounter.discard && state.encounter.discard.length) {
        state.encounter.deck.push(...state.encounter.discard.splice(0, state.encounter.discard.length));
      }
      uoShuffleSetAside(state, 'uoPossessedPile', payload.rng || state.uoRng, 'set-aside Possessed');
      uoPlaceMonsterBeneathAct(state, payload.rng || state.uoRng, '议程 1b');
    }
    if (payload && payload.stage === 3 && !payload.terminal) {
      uoPlaceMonsterBeneathAct(state, payload.rng || state.uoRng, '议程 2b', { shuffle: true });
      if (!uoConstanceSlain(state)) {
        if (!(state.enemies || []).some((e) => e.key === 'uoConstance' && e.health > 0)) {
          E.helpers.spawnEnemy(state, 'uoConstance', '03176');
          logAdd(state, '议程 2b：康斯坦丝·杜梅因在花园出现。');
        }
      }
    }
    if (payload && payload.terminal && payload.stage === 3) {
      const resigned = (state.players || []).filter((p) => p.resigned && !p.defeated);
      (state.players || []).forEach((p) => {
        if (!p.resigned && !p.defeated) {
          p.defeated = true;
          p.insane = true;
          p.defeatReason = 'His Domain';
          logAdd(state, '议程 3b：未撤退的 ' + p.name + ' 被击败并发疯。');
        }
      });
      if (resigned.length) {
        state.act.stage = 4;
        state.act.cardId = '03167';
        state.act.label = '第四幕 · 告别疯人院';
        state.act.clues = 0;
        state.flags.uoAct4b = true;
        state.pendingResolution = {
          id: state.scenario + '-uo-terminal',
          title: '逃出疯人院',
          text: '已撤退的调查员立即推进到第四幕 b，并按是否强行夺钥匙选择 R2 或 R3。',
          choices: state.flags.uoKeysTakenByForce ? ['R2'] : ['R3']
        };
      } else {
        state.pendingResolution = {
          id: state.scenario + '-uo-r1', title: '国王取走了它的祭品',
          text: '所有调查员都被击败。进入 R1。', choices: ['R1']
        };
      }
    }
  };

  /* Investigator Defeat：先记录发疯；全员倒下时进入 R1。 */
  uo.hooks.investigatorDefeated = (state, payload) => {
    if (payload && payload.inv) {
      payload.inv.insane = true;
      logAdd(state, payload.inv.name + ' 发疯，等待 Investigator Defeat 处理。');
    }
  };
  uo.onAllDefeated = (state) => {
    state.pendingResolution = {
      id: state.scenario + '-uo-all-defeated', title: '国王取走了它的祭品',
      text: '所有调查员都被击败。进入 R1。', choices: ['R1']
    };
  };

  /* 加密/隐藏卡与地点、敌人被动。 */
  function uoChoiceInv(state, payload) {
    const raw = payload && (payload.inv && payload.inv.id != null ? payload.inv.id : payload.inv);
    return E.helpers.livingPlayers(state).find((p) => String(p.id) === String(raw)) || null;
  }

  uo.hooks.choiceResolved = (state, payload) => {
    const choice = payload && payload.choice;
    const data = (payload && payload.data) || {};
    if (payload && payload.id === 'uoStartHall') {
      const inv = uoChoiceInv(state, payload);
      if (inv && state.locations[choice] && state.locations[choice].inPlay) {
        inv.location = choice;
        logAdd(state, inv.name + ' 从 ' + state.locations[choice].name + ' 开始。');
      }
    }
    if (payload && payload.id === 'uoKeys') {
      const inv = uoChoiceInv(state, payload);
      if (!inv) return;
      if (choice === 'force') {
        state.flags.uoKeysResolved = true;
        state.flags.keysTaken = true;
        state.flags.uoKeysTakenByForce = true;
        logAdd(state, inv.name + ' 强行从护士手中夺走钥匙。');
        E.helpers.advanceAct(state);
        return;
      }
      const stat = choice === 'combat' ? 'combat' : choice === 'agi' ? 'agi' : 'int';
      E.helpers.runTestThen(state, stat, 4, state.uoRng || Math.random, { inv }, (success) => {
        if (success) {
          state.flags.uoKeysResolved = true;
          state.flags.keysTaken = true;
          state.flags.uoKeysTakenByForce = false;
          logAdd(state, inv.name + ' 成功取得钥匙。');
          E.helpers.advanceAct(state);
        } else {
          state.flags.uoKeysTried = (state.flags.uoKeysTried || []).concat([stat]);
          logAdd(state, '取得钥匙失败，本幕不能再选这个方式。');
          uoOpenKeysChoice(state, inv, state.uoRng);
        }
      });
    }
    if (payload && payload.id === 'uoDanielPass') {
      const daniel = (state.storyAssets || []).find((sa) => sa.key === 'uoDanielAlly');
      const target = (state.players || []).find((p) => String(p.id) === String(choice));
      if (daniel && target && String(target.location) === String(daniel.location)) {
        daniel.controller = target.id;
        logAdd(state, target.name + ' 接管了丹尼尔。');
      }
      return;
    }
    if (payload && payload.id === 'uoCorrosion') {
      const inv = uoChoiceInv(state, payload);
      if (!inv) return;
      const m = /^([ha]):(\d+)$/.exec(String(choice));
      const zone = m && m[1] === 'h' ? 'hand' : 'asset';
      const ix = m ? Number(m[2]) : -1;
      const list = inv[zone] || [];
      const id = list[ix];
      if (id == null) return;
      list.splice(ix, 1);
      inv.discard.push(id);
      const cost = Number((E.CARDS[id] || {}).cost) || 0;
      const total = (Number(data.total) || 0) + cost;
      logAdd(state, '腐蚀：' + inv.name + ' 弃掉「' + ((E.CARDS[id] || {}).name || id) + '」（费用 ' + cost + '，累计 ' + total + '）。');
      uoCorrosionOpen(state, inv, total, Number(data.need) || 0, true);
      return;
    }
    if (payload && payload.id === 'uoWalls') {
      const inv = uoChoiceInv(state, payload);
      if (!inv) return;
      if (choice === 'monster') {
        uoPlaceMonsterBeneathAct(state, state.uoRng, '墙在逼近');
      } else {
        const by = Number(data.by) || 0;
        if (by > 0) E.helpers.takeHorror(state, inv, by);
        logAdd(state, '墙在逼近：' + inv.name + ' 受到 ' + by + ' 点恐惧。');
      }
    }
    if (payload && payload.id === 'uoMessDiscard') {
      const inv = uoChoiceInv(state, payload);
      if (!inv) return;
      const ix = Number(choice);
      if (inv.hand[ix] != null) {
        const card = inv.hand.splice(ix, 1)[0];
        inv.discard.push(card);
        logAdd(state, '食堂：' + inv.name + ' 弃掉 ' + ((E.CARDS[card] || {}).name || card) + '。');
      }
    }
    if (payload && payload.id === 'uoPuppet') {
      const inv = uoChoiceInv(state, payload);
      const enemy = (state.enemies || []).find((e) => String(e.id) === String(data.enemyId));
      if (!inv) return;
      if (choice === 'boost' && enemy) {
        enemy.puppetBoost = true;
        logAdd(state, '哈斯塔的傀儡得到 +3 武力直到调查阶段结束。');
      } else {
        E.helpers.takeHorror(state, inv, 1);
        logAdd(state, '哈斯塔的傀儡：' + inv.name + ' 受到 1 点恐惧。');
      }
    }
    if (payload && payload.id === 'uoInfirmary') {
      const inv = uoChoiceInv(state, payload);
      if (!inv) return;
      if (choice === 'damage') {
        inv.damage = Math.max(0, (Number(inv.damage) || 0) - 1);
        E.helpers.takeHorror(state, inv, 1, { direct: true });
        logAdd(state, '医务室：' + inv.name + ' 治愈 1 点伤害，受 1 点直接恐惧。');
      } else {
        inv.horror = Math.max(0, (Number(inv.horror) || 0) - 1);
        E.helpers.takeDamage(state, inv, 1, { direct: true });
        logAdd(state, '医务室：' + inv.name + ' 治愈 1 点恐惧，受 1 点直接伤害。');
      }
    }
  };

  uo.hooks.enemyEngaged = (state, payload) => {
    const e = payload && payload.enemy;
    const inv = payload && payload.inv;
    if (!e || !inv) return;
    if (e.key === 'uoSeer') {
      E.helpers.takeDamage(state, inv, 1);
      E.helpers.damageEnemy(state, e, 1, { source: 'seer' });
      logAdd(state, '印记的先知：交战瞬间你受到 1 伤害，并对它造成 1 伤害。');
    }
    if (e.key === 'uoPuppet') {
      E.helpers.queueChoice(state, {
        id: 'uoPuppet', kind: 'custom', inv: inv.id, invName: inv.name,
        title: '哈斯塔的傀儡', text: '交战瞬间选择一项。',
        options: [
          { key: 'horror', label: '受到 1 点恐惧' },
          { key: 'boost', label: '它得到 +3 武力直到调查阶段结束' }
        ],
        data: { cardId: '03096', enemyId: e.id }
      });
    }
  };

  uo.hooks.enemyDefeated = (state, payload) => {
    const e = payload && payload.enemy;
    if (!e) return;
    if (e.key === 'uoHaunted' || uoCardIs(e, '附身')) {
      const inv = (payload && payload.inv) || invAt(state, e.location);
      if (inv && inv.location === '03168' && !inv.defeated) {
        E.helpers.drawCards(state, inv, 1);
        logAdd(state, '收容所大厅（西侧）：击败附身敌人后抽 1 张牌。');
      }
    }
    if (e.key === 'uoConstance') {
      state.flags.lkConstanceSlain = true;
      state.flags.lkSlain = state.flags.lkSlain || [];
      if (!state.flags.lkSlain.some((n) => String(n).indexOf('康斯坦丝') >= 0)) state.flags.lkSlain.push('康斯坦丝·杜梅因');
      state.victoryDisplay = state.victoryDisplay || [];
      if (!state.victoryDisplay.some((v) => String(v.name).indexOf('康斯坦丝') >= 0)) {
        state.victoryDisplay.push({ id: '03065b', name: '康斯坦丝·杜梅因', victory: 0, source: 'enemy' });
      }
      logAdd(state, '康斯坦丝被击败，记入 VIPs Slain 与胜利区。');
    }
  };

  function invAt(state, locId) {
    return E.helpers.livingPlayers(state).find((p) => p.location === locId) || null;
  }

  uo.hooks.enemyEvaded = (state, payload) => {
    const e = payload && payload.enemy;
    if (e && e.key === 'uoSpawn' && Number(state.lastTestMargin) <= 2) {
      E.helpers.takeHorror(state, state.inv, 1);
      logAdd(state, '哈利之后裔：以 2 点或更少成功躲避，受到 1 点恐惧。');
    }
  };

  uo.hooks.testResolved = (state, payload) => {
    const inv = state.inv;
    if (!inv) return;
    const hard = state.difficulty === 'hard' || state.difficulty === 'expert';
    const token = payload && payload.token;
    if (token === 'skull' && !(payload && payload.success)) {
      uoPlaceMonsterBeneathAct(state, state.uoRng, 'skull 失败');
    }
    if (hard && (token === 'cultist' || token === 'tablet') && !(payload && payload.success)) {
      E.helpers.takeHorror(state, inv, 1);
      logAdd(state, 'Hard/Expert：' + (token === 'cultist' ? 'cultist' : 'tablet') + ' 检定失败，额外受到 1 点恐惧。');
    }
    if (token === 'elder_thing') {
      logAdd(state, 'elder_thing：已按标记揭示时的选择结算。');
    }
    if (state.testAction === 'fight' && state.lastTestEnemyId) {
      const e = (state.enemies || []).find((x) => String(x.id) === String(state.lastTestEnemyId));
      if (e && e.key === 'uoHaunted') {
        E.helpers.takeHorror(state, inv, 1);
        logAdd(state, '被附身的病人：攻击它时受到 1 点恐惧。');
      }
    }
  };

  uo.hooks.horrorChanged = (state, payload) => {
    const inv = payload && payload.inv;
    if (!inv || !(Number(payload.amount) > 0) || inv.defeated || inv.uoDanielHorrorTrigger) return;
    const daniel = (state.storyAssets || []).find((sa) => sa.key === 'uoDanielAlly'
      && String(sa.controller) === String(inv.id));
    if (!daniel) return;
    inv.uoDanielHorrorTrigger = true;
    E.helpers.takeDamage(state, inv, 1);
    inv.uoDanielHorrorTrigger = false;
    logAdd(state, '丹尼尔：你没有把恐惧分配给他，改为受到 1 点伤害。');
  };

  uo.hooks.playerTurnEnd = (state, payload) => {
    const inv = payload && payload.inv;
    if (!inv || inv.defeated || inv.resigned) return;
    if (inv.location === '03171') {
      E.helpers.takeHorror(state, inv, 1);
      if (!inv.defeated) {
        inv.resources = (Number(inv.resources) || 0) + 2;
        logAdd(state, '收容所大厅（东侧）：回合结束受到 1 恐惧，获得 2 资源。');
      }
    }
  };

  uo.hooks.roundEnd = (state) => {
    if (state.flags.uoOoze) {
      state.flags.uoOoze = false;
      logAdd(state, '软泥干涸，所有地点隐蔽值恢复。');
    }
  };

  uo.hooks.enemyPhaseStart = (state) => {
    (state.enemies || []).forEach((e) => { e.puppetBoost = false; });
  };

  /* Act2 v.II 后丹尼尔可通过谈判加入胜利区。 */
  uo.parleyFor = (state, inv, enemy) => {
    if (!enemy || enemy.key !== 'uoDaniel') return { ok: false, msg: '这个敌人不能谈判' };
    if (!state.flags.tookClasp) return { ok: false, msg: '没有黑玛瑙扣环，丹尼尔不会相信你' };
    E.helpers.defeatEnemy(state, enemy);
    logAdd(state, inv.name + ' 出示黑玛瑙扣环，丹尼尔加入胜利区。');
    return { ok: true, state: state };
  };

  /* 地点行动。 */
  const uoAbility = (id, label, use) => {
    uo.locationAbilities = uo.locationAbilities || {};
    uo.locationAbilities[id] = [{ label: label, cost: 1, use: use }];
  };

  uoAbility('03170', '行动：受 1 恐惧，自动躲避本地点一个附身敌人', (state, inv) => {
    const e = (state.enemies || []).find((x) => x.health > 0 && x.location === inv.location && uoCardIs(x, '附身'));
    if (!e) return { ok: false, msg: '这里没有可躲避的附身敌人' };
    E.helpers.takeHorror(state, inv, 1);
    if (inv.defeated) return { text: '你承受恐惧后崩溃了。' };
    e.exhausted = true;
    e.engaged = false;
    e.engagedWith = [];
    inv.engagedWith = (inv.engagedWith || []).filter((id) => String(id) !== String(e.id));
    logAdd(state, inv.name + ' 受 1 恐惧，自动躲避了 ' + e.name + '。');
    return { text: '自动躲避 ' + e.name + '。' };
  });

  uoAbility('03172', '行动：厨房无线索时检定意志(2)：放火', (state, inv, loc, rng) => {
    if ((Number(loc.clues) || 0) > 0) return { ok: false, msg: '厨房还有线索，先调查干净' };
    return E.helpers.runTestThen(state, 'will', 2, rng, { inv }, (ok) => {
      if (!ok) return { text: '火没能点起来。' };
      uoMarkTask(state, 'uoTaskFire', '你在厨房放火');
      return { text: '厨房燃起大火。' };
    });
  });

  uoAbility('03173', null, null);
  delete uo.locationAbilities['03173'];

  uoAbility('03174', '行动：治愈 1 伤害并受 1 直接恐惧，或治愈 1 恐惧并受 1 直接伤害（每轮一次）', (state, inv) => {
    E.helpers.queueChoice(state, {
      id: 'uoInfirmary', kind: 'custom', inv: inv.id, invName: inv.name,
      title: '医务室', text: '选择一项。',
      options: [
        { key: 'damage', label: '治愈 1 点伤害，然后受 1 点直接恐惧' },
        { key: 'horror', label: '治愈 1 点恐惧，然后受 1 点直接伤害' }
      ]
    });
    return { text: '医务室处理了伤势。' };
  });
  uo.locationAbilities['03174'][0].oncePerRound = true;

  uoAbility('03175', '行动：庭院无线索时受 1 伤害：煽动病人', (state, inv, loc) => {
    if ((Number(loc.clues) || 0) > 0) return { ok: false, msg: '庭院还有线索，先调查干净' };
    E.helpers.takeDamage(state, inv, 1);
    if (inv.defeated) return { text: '你在混乱中倒下了。' };
    uoMarkTask(state, 'uoTaskPatients', '你煽动病人制造混乱');
    return { text: '病人暴动吸引了守卫。' };
  });

  uoAbility('03176', '行动：花园无线索时检定敏捷(2)：分散守卫', (state, inv, loc, rng) => {
    if ((Number(loc.clues) || 0) > 0) return { ok: false, msg: '花园还有线索，先调查干净' };
    return E.helpers.runTestThen(state, 'agi', 2, rng, { inv }, (ok) => {
      if (!ok) return { text: '守卫没有上当。' };
      uoMarkTask(state, 'uoTaskDistract', '你分散了守卫');
      return { text: '守卫被引开。' };
    });
  });

  uoAbility('03179', '行动：检定武力(2)：释放危险病人', (state, inv, loc, rng) => {
    return E.helpers.runTestThen(state, 'combat', 2, rng, { inv }, (ok) => {
      if (!ok) return { text: '铁门纹丝不动。' };
      uoMarkTask(state, 'uoTaskRelease', '你释放了危险病人');
      return { text: '危险病人冲出牢房。' };
    });
  });

  uoAbility('03180', '行动：检定智力(2)：与健谈病人交谈', (state, inv, loc, rng) => {
    return E.helpers.runTestThen(state, 'int', 2, rng, { inv }, (ok) => {
      if (!ok) return { text: '她只是重复同一句话。' };
      uoMarkTask(state, 'uoTaskPatrol', '你获知了守卫巡逻路线');
      return { text: '你记下了守卫的巡逻路线。' };
    });
  });

  uoAbility('03181', '行动：检定意志(当前恐惧)：想起出去的路', (state, inv, loc, rng) => {
    return E.helpers.runTestThen(state, 'will', Math.max(0, Number(inv.horror) || 0), rng, { inv }, (ok) => {
      if (!ok) return { text: '记忆仍然破碎。' };
      uoMarkTask(state, 'uoTaskWay', '你想起了出去的路');
      return { text: '你想起了通往花园的路。' };
    });
  });

  uo.locationAbilitiesFor = (state, loc) => (uo.locationAbilities || {})[loc.id] || [];

  /* 03177 揭示后把 4 张拘禁室放入场；03178 揭示即满足第二幕目标。 */
  uo.hooks.enterLocation = (state, payload) => {
    if (!payload) return;
    const to = payload.to || payload.location;
    const id = to && to.id;
    if (id === '03177' && !payload.wasRevealed) {
      ['03178', '03179', '03180', '03181'].forEach((x) => {
        state.locations[x].inPlay = true;
        state.locations[x].revealed = false;
      });
      logAdd(state, '地下室走廊揭示：4 间病人拘禁室进入游戏。');
    }
    if (id === '03178' && !payload.wasRevealed && state.act.stage === 2) {
      state.flags.uoFoundDaniel = true;
      logAdd(state, '丹尼尔·契斯特菲尔德的拘禁室被揭示。');
    }
  };

  /* 食堂：成功调查后弃 1 手牌。 */
  uo.hooks.afterInvestigate = (state, payload) => {
    const inv = payload && payload.inv;
    if (!inv || inv.location !== '03173' || !(payload && payload.success)) return;
    if (!inv.hand || !inv.hand.length) return;
    E.helpers.queueChoice(state, {
      id: 'uoMessDiscard', kind: 'custom', inv: inv.id, invName: inv.name,
      title: '食堂', text: '你成功调查食堂：弃 1 张手牌。',
      options: inv.hand.map((id, ix) => ({ key: String(ix), label: (E.CARDS[id] || {}).name || id }))
    });
  };

  /* 场景修正：庭院隐蔽值 + 当前恐惧；软泥 +1；哈斯塔傀儡 +3 武力。 */
  uo.shroudModifier = (state, inv, loc, base) => {
    let n = Number(base) || 0;
    if (state.flags.uoOoze) n += 1;
    if (loc && loc.id === '03175') n += Number(inv && inv.horror) || 0;
    return n;
  };

  E.registerHook('enemyStatModifiers', (state, payload) => {
    if (!state || state.scenario !== 'oa_03159' || !payload || !payload.enemy) return;
    const e = payload.enemy;
    if (e.key === 'uoRoach') {
      const loc = state.locations[e.location];
      payload.fight += -(Number(loc && loc.shroud) || 0);
    }
    if (e.key === 'uoConstance' && e.exhausted) payload.fight += 3;
    if (e.key === 'uoPuppet' && e.puppetBoost) payload.fight += 3;
    if (uoCardIs(e, '附身') && e.location === '03169') payload.horror += 1;
  });

  /* 遭遇牌效果。 */
  E.registerEncounterEffect('uoStraitjacket', (state, card, rng, inv) => {
    const t = uoAddThreat(inv, '03185', 'uoStraitjacket', '约束衣', { handSlotPenalty: 2 });
    if (!t) return;
    const returned = [];
    inv.assets = inv.assets || [];
    inv.assets.slice().forEach((id) => {
      const c = E.CARDS[id] || {};
      if (/身体|手部|手|Body|Hand/i.test(String(c.slot || ''))) {
        returned.push(id);
      }
    });
    returned.forEach((id) => {
      inv.assets = inv.assets.filter((x) => x !== id);
      inv.assetInstances = (inv.assetInstances || []).filter((x) => String(x && x.id) !== String(id));
      const returnedCard = E.CARDS[id] || {};
      if (Number(returnedCard.sanityPenalty)) {
        inv.sanityPenalty = Math.max(0, (Number(inv.sanityPenalty) || 0) - Number(returnedCard.sanityPenalty));
      }
      inv.hand.push(id);
    });
    inv.handSlotPenalty = (Number(inv.handSlotPenalty) || 0) + 2;
    inv.bodySlotPenalty = (Number(inv.bodySlotPenalty) || 0) + 2;
    logAdd(state, '约束衣：' + inv.name + ' 的手部与身体槽位被锁住，必须花 2 个行动摆脱。');
  });

  E.registerEncounterEffect('uoGiftPity', (state, card, rng, inv) => {
    inv.hand = inv.hand || [];
    inv.hand.push('03186');
    inv.uoGiftPity = true;
    logAdd(state, '疯狂的礼物（怜悯）：秘密加入 ' + inv.name + ' 的手牌；不能攻击附身敌人。');
  });

  E.registerEncounterEffect('uoGiftMisery', (state, card, rng, inv) => {
    inv.hand = inv.hand || [];
    inv.hand.push('03187');
    inv.uoGiftMisery = true;
    logAdd(state, '疯狂的礼物（悲惨）：秘密加入 ' + inv.name + ' 的手牌；不能触发地点行动。');
  });

  E.registerEncounterEffect('uoWalls', (state, card, rng, inv) => {
    const shroud = Number((state.locations[inv.location] || {}).shroud) || 0;
    E.helpers.runTestThen(state, 'will', Math.max(0, shroud), rng, { inv }, (success) => {
      if (success) return;
      const by = Math.max(0, Number(state.lastTest && state.lastTest.by) || 0);
      const options = [{ key: 'horror', label: '受到 ' + by + ' 点恐惧' }];
      if ((state.uoMonsterPile || []).length) options.push({ key: 'monster', label: '随机怪物置于幕牌库下' });
      E.helpers.queueChoice(state, {
        id: 'uoWalls', kind: 'custom', inv: inv.id, invName: inv.name,
        title: '墙在逼近', text: '选择一项。', options, data: { by: by }
      });
    });
  });

  E.registerEncounterEffect('uoDance', (state, card, rng, inv) => {
    if (!(state.enemies || []).some((e) => e.health > 0 && uoCardIs(e, '附身'))) {
      E.helpers.drawEncounter(state, rng, inv);
      logAdd(state, '黄衣之王的舞蹈：场上没有附身敌人，获得涌动。');
      return;
    }
    E.helpers.runTestThen(state, 'will', 3, rng, { inv }, (success) => {
      if (!success) uoMovePossessedToInv(state, inv, rng);
    });
  });

  function uoWhisper(state, inv, cardId, sub, key, text) {
    inv.hand = inv.hand || [];
    inv.hand.push(cardId);
    logAdd(state, '脑海中的低语（' + sub + '）：秘密加入 ' + inv.name + ' 的手牌；' + text);
  }
  E.registerEncounterEffect('uoWhisperDismay', (state, card, rng, inv) => uoWhisper(state, inv, '03084a', '沮丧', 'Dismay', '不能投入技能卡。'));
  E.registerEncounterEffect('uoWhisperDread', (state, card, rng, inv) => uoWhisper(state, inv, '03084b', '恐惧', 'Dread', '每轮最多移动 1 次。'));
  E.registerEncounterEffect('uoWhisperAnxiety', (state, card, rng, inv) => uoWhisper(state, inv, '03084c', '焦虑', 'Anxiety', '不能打出快速卡牌。'));
  E.registerEncounterEffect('uoWhisperDoubt', (state, card, rng, inv) => uoWhisper(state, inv, '03084d', '怀疑', 'Doubt', '不能打出事件。'));

  E.registerEncounterEffect('uoDescent', (state, card, rng, inv) => {
    if ((Number(inv.horror) || 0) >= 3) {
      inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
      logAdd(state, '陷入疯狂：' + inv.name + ' 至少有 3 点恐惧，失去 1 个行动。');
    } else {
      logAdd(state, '陷入疯狂：' + inv.name + ' 的恐惧不足 3 点，没有失去行动。');
    }
  });

  function uoCorrosionOpen(state, inv, total, need, discarded) {
    const isItem = (id) => /道具/i.test(String((E.CARDS[id] || {}).traits || ''));
    const items = [];
    (inv.hand || []).forEach((id, ix) => {
      if (isItem(id)) items.push({ zone: 'hand', ix: ix, id: id, cost: Number((E.CARDS[id] || {}).cost) || 0 });
    });
    (inv.assets || []).forEach((id, ix) => {
      if (isItem(id)) items.push({ zone: 'asset', ix: ix, id: id, cost: Number((E.CARDS[id] || {}).cost) || 0 });
    });
    if (total >= need || !items.length) {
      if (!items.length && !discarded) {
        E.helpers.drawEncounter(state, state.uoRng || Math.random, inv);
        logAdd(state, '腐蚀：没有道具可弃，获得涌动。');
      } else {
        logAdd(state, '腐蚀：弃掉总费用 ' + total + ' 的道具（需要 ' + need + '）。');
      }
      return;
    }
    E.helpers.queueChoice(state, {
      id: 'uoCorrosion', kind: 'custom', inv: inv.id, invName: inv.name,
      title: '腐蚀', text: '选择一张道具弃掉；已弃总费用 ' + total + '，需要至少 ' + need + '。',
      options: items.map((it) => ({
        key: (it.zone === 'hand' ? 'h:' : 'a:') + it.ix,
        label: ((E.CARDS[it.id] || {}).name || it.id) + '（费用 ' + it.cost + '）'
      })),
      data: { cardId: '03102', total: total, need: need, discarded: discarded }
    });
  }

  E.registerEncounterEffect('uoCorrosion', (state, card, rng, inv) => {
    state.uoRng = rng || state.uoRng || Math.random;
    const need = Number((state.locations[inv.location] || {}).shroud) || 0;
    uoCorrosionOpen(state, inv, 0, need, false);
  });

  E.registerEncounterEffect('uoOoze', (state, card, rng, inv) => {
    state.flags.uoOoze = true;
    logAdd(state, '软泥：所有地点隐蔽值 +1，直到回合结束。');
  });

  E.registerEncounterEffect('uoYellowSign', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 4, rng, { inv }, (success) => {
      if (success) return;
      E.helpers.takeHorror(state, inv, 2);
      const pool = (inv.deck || []).filter((id) => {
        const c = E.CARDS[id] || {};
        return /weakness/i.test(String(c.subtype || '')) && /疯狂/i.test(String(c.traits || ''));
      });
      if (pool.length) {
        const wid = pool[Math.floor((state.uoRng || Math.random)() * pool.length)];
        inv.deck = (inv.deck || []).filter((id) => id !== wid);
        inv.hand.push(wid);
        logAdd(state, '黄衣之印：你从牌库抽到疯狂弱点「' + (E.CARDS[wid] || {}).name + '」。');
      } else {
        logAdd(state, '黄衣之印：牌库中没有疯狂弱点可抽。');
      }
      if (inv.deck) uoShuffle(state, inv.deck);
      logAdd(state, '黄衣之印：受到 2 点恐惧。');
    });
  });

  uo.hiddenAction = (state, inv, action, rng) => {
    if (!inv || !action) return { ok: false, msg: '没有隐藏手牌可处理' };
    const idx = action.cardId != null ? (inv.hand || []).indexOf(String(action.cardId)) : Number(action.index);
    const id = (inv.hand || [])[idx];
    const card = id && E.CARDS[id];
    if (!card || !card.hidden) return { ok: false, msg: '这张隐藏卡不在手牌' };
    const need = Math.max(1, Number(card.hiddenActionActions) || 2);
    if ((Number(inv.actions) || 0) < need) return { ok: false, msg: '行动点不够（需要 ' + need + ' 行动）' };
    inv.actions -= need;
    if (card.hiddenMode === 'giftPity' || card.hiddenMode === 'giftMisery') {
      uoPlaceMonsterBeneathAct(state, rng || state.uoRng, '疯狂的礼物');
      if (card.hiddenMode === 'giftPity') inv.uoGiftPity = false;
      else inv.uoGiftMisery = false;
    }
    uoDiscardHidden(state, inv, id);
    logAdd(state, inv.name + ' 花费 ' + need + ' 行动弃掉 ' + card.name + '。');
    return { ok: true, state: state };
  };

  /* 威胁区结算：约束衣。 */
  uo.threatAction = (state, inv, threat, index, rng) => {
    if (!threat) return false;
    if (threat.type === 'uoStraitjacket') {
      if ((Number(inv.actions) || 0) < 2) return { ok: false, msg: '摆脱约束衣需要 2 个行动' };
      inv.actions -= 2;
      inv.handSlotPenalty = Math.max(0, (Number(inv.handSlotPenalty) || 0) - 2);
      inv.bodySlotPenalty = Math.max(0, (Number(inv.bodySlotPenalty) || 0) - 2);
      inv.threats.splice(index, 1);
      logAdd(state, inv.name + ' 花 2 个行动摆脱了约束衣。');
      return { ok: true, state: state };
    }
    if (threat.type === 'uoGiftPity' || threat.type === 'uoGiftMisery') {
      if ((Number(inv.actions) || 0) < 1) return { ok: false, msg: '需要 1 个行动' };
      inv.actions -= 1;
      inv.threats.splice(index, 1);
      if (threat.type === 'uoGiftPity') inv.uoGiftPity = false; else inv.uoGiftMisery = false;
      if (threat.type === 'uoGiftPity') uoPlaceMonsterBeneathAct(state, rng, '疯狂的礼物（怜悯）');
      logAdd(state, inv.name + ' 花 1 个行动弃掉了 ' + threat.name + '。');
      return { ok: true, state: state };
    }
    if (threat.type === 'uoWhisper') {
      if ((Number(inv.actions) || 0) < 2) return { ok: false, msg: '弃掉低语需要 2 个行动' };
      inv.actions -= 2;
      inv['uoWhisper' + threat.whisper] = false;
      inv.threats.splice(index, 1);
      logAdd(state, inv.name + ' 花 2 个行动压下了低语。');
      return { ok: true, state: state };
    }
    return false;
  };

  uo.commitBlocked = (state, inv, card) => {
    if (card && card.hidden) {
      logAdd(state, '隐藏手牌不能投入检定。');
      return true;
    }
    if (uoHiddenModes(inv).indexOf('dismay') >= 0 && card && card.type === 'skill') {
      logAdd(state, '脑海中的低语（沮丧）：不能投入技能卡。');
      return true;
    }
    return false;
  };

  uo.moveLimit = (state, inv) => (uoHiddenModes(inv).indexOf('dread') >= 0 ? 1 : 0);

  uo.fastBlocked = (state, inv) => uoHiddenModes(inv).indexOf('anxiety') >= 0;

  uo.playBlocked = (state, inv, card) => {
    if (!card) return false;
    if (card.hidden) return true;
    if (uoHiddenModes(inv).indexOf('doubt') >= 0 && card.type === 'event') {
      logAdd(state, '脑海中的低语（怀疑）：不能打出事件。');
      return true;
    }
    if (uoHiddenModes(inv).indexOf('anxiety') >= 0 && (card.fast || card.fastPlay)) {
      logAdd(state, '脑海中的低语（焦虑）：不能打出快速卡牌。');
      return true;
    }
    return false;
  };

  uo.locationActionCost = (state, inv, loc, ability) => {
    if (inv.uoGiftMisery && ability) {
      return 99;
    }
    return 0;
  };

  uo.damageBlocked = (state, inv, enemy) => {
    if (inv && inv.uoGiftPity && enemy && uoCardIs(enemy, '附身')) {
      return '疯狂的礼物（怜悯）：你不能攻击附身敌人。';
    }
    return false;
  };

  uo.enemyDamageBlocked = (state, payload) => {
    /* 攻击动作由 damageBlocked 拦截；这里不再把“不能攻击”扩大成“不能受到任何伤害”。 */
  };

  /* 第四幕：花园无敌人时才能撤退；强行夺钥匙走 R2，否则 R3。 */
  uo.resignGuard = (state, inv) => {
    if (state.act.stage < 4) return false;
    if (inv.location !== '03176') return false;
    return !(state.enemies || []).some((e) => e.health > 0 && e.location === '03176');
  };
  uo.resignGuardText = '第四幕、在花园且花园没有敌人时才能撤退。';
  uo.resignResolution = (state) => (state.flags.uoKeysTakenByForce ? 'R2' : 'R3');
})();
