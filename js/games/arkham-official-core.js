/* 诡镇奇谈 · 官方核心战役（第一批：第一章《聚集于此》）
   官方卡牌数据在本内容包内以本地中文数据重排为引擎剧本配置。
   这不是官方原文的完整复刻：地点连接、setup 与结局按引擎现有能力改写；
   未注册的卡牌效果仍只显示文本。 */
(function () {
  const E = window.ArkhamEngine;
  if (!E) return;

  const G = 'official_gathering';

  // 官方核心基础弱点里的“疯狂”牌。引擎卡池此前没有载入这四张，
  // 导致 01144b 的“随机基础疯狂弱点”只能从其它扩展开的牌里取。
  [
    { id: '01096', name: '失忆', traits: '疯狂', text: '<b>显现</b> - 选择并弃掉你的手牌，只剩 1 张。' },
    { id: '01097', name: '妄想症', traits: '疯狂', text: '<b>显现</b> - 弃掉你全部资源。' },
    { id: '01099', name: '神经紊乱', traits: '疯狂', text: '<b>显现</b> - 将神经紊乱加入你的威胁区域。\n<b>强制</b> - 你受到恐惧后：受到 1 点直接伤害。\n[action][action]：弃掉神经紊乱。' },
    { id: '01100', name: '忧郁症', traits: '疯狂', text: '<b>显现</b> - 将忧郁症加入你的威胁区域。\n<b>强制</b> - 你受到伤害后：受到 1 点直接恐惧。\n[action][action]：弃掉忧郁症。' }
  ].forEach((c) => {
    if (!E.CARDS[c.id]) {
      E.CARDS[c.id] = Object.assign({ type: 'treachery', subtype: 'basicweakness', faction: 'neutral' }, c);
    }
  });

  function addBasicWeakness(state, inv) {
    const all = Object.keys(E.CARDS || {}).filter((id) => {
      const c = E.CARDS[id] || {};
      return String(c.subtype || '').toLowerCase().includes('basicweakness');
    });
    const madness = all.filter((id) => /疯狂/.test(String((E.CARDS[id] || {}).traits || '')));
    const pool = madness.length ? madness : all;
    if (!pool.length) return;
    const key = pool[Math.floor((state.rng ? state.rng() : Math.random()) * pool.length)];
    if (!key) return;
    inv.hand.push(key);
    const c = E.CARDS[key];
    state.logs.push('仪式开始：' + inv.name + ' 意志检定失败，基础弱点「' + (c ? c.name : key) + '」加入手牌。');
  }

  function drawN(state, inv, n) {
    for (let i = 0; i < n; i++) {
      if (!inv.deck.length) {
        inv.deck = (inv.discard || []).slice();
        inv.discard = [];
      }
      const id = inv.deck.pop();
      if (id) inv.hand.push(id);
    }
  }

  function devourerAttachment(state, inv, cardId) {
    return (state.attachments || []).find(function (a) {
      return a && String(a.cardId) === String(cardId)
        && a.targetType === 'investigator' && String(a.targetId) === String(inv.id);
    });
  }

  function encounterEnemyKey(card) {
    if (!card) return null;
    const key = card.enemyKey || card.enemy || card.key;
    return key && E.ENEMIES[key] ? key : null;
  }

  function pullEncounterEnemy(state, predicate, rng) {
    state.encounter = state.encounter || { deck: [], discard: [] };
    state.encounter.deck = state.encounter.deck || [];
    state.encounter.discard = state.encounter.discard || [];
    let guard = 0;
    while (guard++ < 100) {
      if (!state.encounter.deck.length) {
        if (!state.encounter.discard.length) return null;
        state.encounter.deck = shuffleList(state.encounter.discard.splice(0), rng || Math.random);
      }
      const card = state.encounter.deck.pop();
      if (!card) return null;
      const key = encounterEnemyKey(card);
      if (key && predicate(key, card)) {
        return { card: card, key: key };
      }
      state.encounter.discard.push(card);
    }
    return null;
  }

  function attachDevourerCard(state, inv, cardId, name) {
    state.attachments = state.attachments || [];
    state.flags = state.flags || {};
    state.attachments.push({
      id: 'odatt' + (state.flags.odAttSeq = (Number(state.flags.odAttSeq) || 0) + 1),
      cardId: cardId, name: name, targetType: 'investigator', targetId: inv.id, ownerId: inv.id
    });
    return true;
  }

  function devourerAttachmentCount(state, inv, cardId) {
    return (state.attachments || []).filter(function (a) {
      return a && String(a.cardId) === String(cardId)
        && a.targetType === 'investigator' && String(a.targetId) === String(inv.id);
    }).length;
  }

  function detachDevourerCard(state, inv, cardId) {
    state.attachments = (state.attachments || []).filter(function (a) {
      return !(a && String(a.cardId) === String(cardId)
        && a.targetType === 'investigator' && String(a.targetId) === String(inv.id));
    });
  }

  function detachOneDevourerCard(state, inv, cardId) {
    let removed = false;
    state.attachments = (state.attachments || []).filter(function (a) {
      if (removed) return true;
      if (a && String(a.cardId) === String(cardId)
        && a.targetType === 'investigator' && String(a.targetId) === String(inv.id)) {
        removed = true;
        return false;
      }
      return true;
    });
    return removed;
  }

  function rep(card, n) {
    const out = [];
    for (let i = 0; i < n; i++) out.push(Object.assign({}, card));
    return out;
  }

  function shuffleList(list, rng) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor((rng ? rng() : Math.random()) * (i + 1));
      const t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }

  const CORE_AGENT_SETS = {
    'agents_of_hastur': [
      { key: 'omByakhee', id: '01175', name: '尖啸拜亚基' },
      { id: '01176', name: '黄印', effect: 'om_yellow_sign' }
    ],
    'agents_of_yog': [
      { key: 'omYithian', id: '01177', name: '伊斯观测者' },
      { id: '01178', name: '力量的诱惑', effect: 'om_offer_power' }
    ],
    'agents_of_shub': [
      { key: 'omDarkYoung', id: '01179', name: '无情黑山羊幼崽' },
      { key: 'omGoatSpawn', id: '01180', name: '山羊子嗣' }
    ],
    'agents_of_cthulhu': [
      { key: 'omDeepOne', id: '01181', name: '年轻深潜者' },
      { id: '01182', name: "拉莱耶之梦", effect: 'om_dreams' }
    ]
  };

  E.registerEncounterEffect('om_mysterious_chanting', (state, card, rng, inv) => {
    const target = nearestEnemy(state, inv.location, (e) => e.cultist && !e.boss);
    if (target) {
      target.doom = (Number(target.doom) || 0) + 2;
      state.logs.push('神秘吟唱：最近的邪教徒获得 2 个毁灭标记。');
      return;
    }
    const e = E.helpers.spawnEnemy(state, 'omAcolyte', inv.location);
    if (e) {
      e.doom = 1;
      state.logs.push('神秘吟唱：没有邪教徒在场，生成 1 名侍僧并放置 1 个毁灭标记。');
    }
  });

  E.registerEncounterEffect('om_hunting_shadow', (state, card, rng, inv) => {
    if ((Number(inv.clues) || 0) > 0) {
      inv.clues -= 1;
      state.logs.push('追猎之影：花费 1 个线索。');
    } else {
      E.helpers.takeDamage(state, inv, 2);
      state.logs.push('追猎之影：没有线索，受到 2 点伤害。');
    }
  });

  E.registerEncounterEffect('om_offer_power', (state, card, rng, inv) => {
    state.pendingChoice = {
      id: 'om-offer-power',
      title: '力量的诱惑',
      text: '选择一项：抽 2 张牌并在当前议程上放置 2 个毁灭标记（可能导致议程推进），或者承受 2 点恐惧。',
      choices: ['draw', 'horror'],
      inv: inv.id
    };
    state.logs.push('力量的诱惑：等待调查员选择。');
  });

  E.registerEncounterEffect('om_dreams', (state, card, rng, inv) => {
    inv.threats = inv.threats || [];
    if (inv.threats.some((t) => t.cardId === '01182')) {
      state.logs.push('拉莱耶之梦已在威胁区。');
      return;
    }
    inv.threats.push({
      id: inv.threats.length,
      cardId: '01182',
      name: '拉莱耶之梦',
      willPenalty: 1,
      sanityPenalty: 1
    });
    inv.willPenalty = (Number(inv.willPenalty) || 0) + 1;
    inv.sanityPenalty = (Number(inv.sanityPenalty) || 0) + 1;
    state.logs.push('拉莱耶之梦进入 ' + inv.name + ' 的威胁区：意志 -1、理智 -1。');
  });

  E.registerEncounterEffect('om_yellow_sign', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 4, rng, { inv: inv }, (success) => {
      if (success) return;
      E.helpers.takeHorror(state, inv, 2);
      const madness = (inv.deck || []).findIndex((id) => {
        const c = (E.CARDS || {})[id] || {};
        return /weak/i.test(String(c.subtype || '')) && /疯狂|madness/i.test(String(c.traits || '') + ' ' + String(c.name || ''));
      });
      if (madness < 0) {
        state.logs.push('黄印检定失败：牌库中没有疯狂弱点可找出。');
        return;
      }
      const id = inv.deck.splice(madness, 1)[0];
      inv.hand.push(id);
      inv.deck = shuffleList(inv.deck, rng);
      const c = (E.CARDS || {})[id];
      state.logs.push('黄印检定失败：从牌库找出疯狂弱点「' + (c ? c.name : id) + '」并洗牌。');
    });
  });

  function nearestEnemy(state, from, predicate) {    if (!from) return null;
    const seen = new Set([from]);
    const queue = [from];
    while (queue.length) {
      const cur = queue.shift();
      const here = (state.enemies || []).filter((e) => e.location === cur && e.health > 0 && predicate(e));
      if (here.length) return here[0];
      ((state.locations[cur] || {}).links || []).forEach((next) => {
        if (!seen.has(next) && state.locations[next]) { seen.add(next); queue.push(next); }
      });
    }
    return null;
  }

  E.registerContent({
    enemies: {
      ogGhoulPriest: { card: '01116', name: '食尸鬼祭司', fight: 4, evade: 4, health: 5, damage: 2, horror: 2, boss: true, hunter: true, retaliate: true, preyStat: 'combat', monster: true, victory: 2, traits: '怪物. 精英' },
      ogFleshEater: { card: '01118', name: '食肉者', fight: 4, evade: 1, health: 4, damage: 1, horror: 2, spawnAt: 'og_attic', monster: true, traits: '怪物. 食尸鬼' },
      ogIcyGhoul: { card: '01119', name: '冰封食尸鬼', fight: 3, evade: 4, health: 4, damage: 2, horror: 1, spawnAt: 'og_cellar', monster: true, traits: '怪物. 食尸鬼' },
      ogGhoulMinion: { card: '01160', name: '食尸鬼爪牙', fight: 2, evade: 2, health: 2, damage: 1, horror: 1, monster: true, traits: '类人. 怪物. 食尸鬼' },
      ogRats: { card: '01159', name: '鼠群', fight: 1, evade: 3, health: 1, damage: 1, horror: 0, hunter: true, monster: true, traits: '生物' },
      ogRavenousGhoul: { card: '01161', name: '饥饿的食尸鬼', fight: 3, evade: 3, health: 3, damage: 1, horror: 1, monster: true, preyFewestHealth: true, traits: '类人. 怪物. 食尸鬼' },
      ogGhoulPriestEncounter: { card: '01116', name: '食尸鬼祭司', fight: 4, evade: 4, health: 5, damage: 2, horror: 2, hunter: true, retaliate: true, preyStat: 'combat', monster: true, victory: 2, traits: '怪物. 精英' },
      omNightgaunt: { card: '01172', name: '狩猎中的夜魇', fight: 3, evade: 1, health: 4, damage: 1, horror: 1, hunter: true, monster: true, doubleEvadePenalty: true, traits: '怪物. 夜魇' },
      omAcolyte: { card: '01169', name: '祭司', fight: 3, evade: 2, health: 1, damage: 1, horror: 0, cultist: true, doom: 1, traits: '人形. 邪教徒' },
      omWizard: { card: '01170', name: '密会巫师', fight: 4, evade: 2, health: 2, damage: 1, horror: 0, cultist: true, retaliate: true, doomOnSelfAtMythosEnd: true, traits: '人形. 邪教徒' },
      omByakhee: { card: '01175', name: '尖啸拜亚基', fight: 3, evade: 3, health: 4, damage: 1, horror: 2, hunter: true, monster: true, preySanity: true, bonusVsLowSanity: 1, traits: '怪物. 拜亚基' },
      omYithian: { card: '01177', name: '伊斯观测者', fight: 4, evade: 3, health: 4, damage: 1, horror: 1, monster: true, preyFewestHand: true, attackDiscard: 1, traits: '怪物. 伊斯' },
      omDarkYoung: { card: '01179', name: '无情黑山羊幼崽', fight: 4, evade: 2, health: 5, damage: 2, horror: 1, monster: true, preyStat: 'agi', healAtRoundEnd: 2, traits: '怪物. 黑山羊幼崽' },
      omGoatSpawn: { card: '01180', name: '山羊子嗣', fight: 3, evade: 2, health: 3, damage: 1, horror: 0, hunter: true, retaliate: true, monster: true, defeatHorror: 1, traits: '怪物. 类人' },
      omDeepOne: { card: '01181', name: '年轻深潜者', fight: 3, evade: 3, health: 3, damage: 1, horror: 1, hunter: true, monster: true, preyStat: 'combat', engageHorror: 1, traits: '怪物. 深潜者' },
      ogWolfMan: { card: '01137', name: '“狼人”德鲁', fight: 4, evade: 2, health: 4, damage: 2, horror: 0, cultist: true, uniqueCultist: true, victory: 1, spawn: 'om_downtown1', spawnFromFlag: 'midnightDowntown', onAttackHeal: 1, traits: '人形. 邪教徒' },
      ogHerman: { card: '01138', name: '赫尔曼·柯林斯', fight: 3, evade: 4, health: 4, damage: 1, horror: 1, cultist: true, uniqueCultist: true, victory: 1, spawn: 'om_graveyard', parley: { discard: 4 }, traits: '人形. 邪教徒' },
      ogPeter: { card: '01139', name: '彼得·沃伦', fight: 2, evade: 3, health: 3, damage: 1, horror: 0, cultist: true, uniqueCultist: true, victory: 1, spawn: 'om_miskatonic', parley: { clues: 2 }, traits: '人形. 邪教徒. 密斯卡托尼克' },
      ogVictoria: { card: '01140', name: '维多利亚·德佛罗', fight: 3, evade: 2, health: 3, damage: 1, horror: 0, cultist: true, uniqueCultist: true, victory: 1, spawn: 'om_northside', parley: { resources: 5 }, traits: '人形. 邪教徒' },
      ogRuth: { card: '01141', name: '露丝·特纳', fight: 2, evade: 5, health: 4, damage: 1, horror: 0, cultist: true, uniqueCultist: true, victory: 1, spawn: 'om_stmary', onEvade: 'victory', traits: '人形. 邪教徒' },
      ogMaskedHunter: { card: '01121b', name: '假面猎手', fight: 4, evade: 2, health: 4, healthBonusPerInvestigator: 2, damage: 2, horror: 1, cultist: true, uniqueCultist: true, hunter: true, prey: 'clues', clueLock: true, victory: 2, traits: '人形. 邪教徒. 精英' },
      ogUmordhoth: {
        card: '01157', name: '乌默尔多斯', fight: 5, evade: 6, health: 6, damage: 3, horror: 3,
        boss: true, massive: true, hunter: true, healthBonusPerInvestigator: 4, traits: '古神. 精英',
        actionAbility: {
          label: '控制丽塔：把她交给乌默尔多斯（→R3）',
          cost: 1,
          canUse(state, inv) {
            return (state.storyAssets || []).some((a) => a && a.key === 'lita' && String(a.controller) === String(inv.id));
          },
          disabledText: '你必须控制丽塔·钱德勒才能使用这个行动',
          custom(state, inv) {
            state.pendingResolution = {
              id: 'core-devourer-r3',
              title: '把丽塔交给它',
              text: '你把丽塔·钱德勒推向巨影，换来了其他人的生路。',
              choices: ['R3']
            };
            state.logs.push('丽塔被推向乌默尔多斯。');
            return { ok: true, state: state };
          }
        }
      }
    },
    scenarios: {
      [G]: {
        id: G,
        chapter: '官方·第一章',
        campaign: '官方核心战役',
        fidelity: 'manual',
        name: '聚集于此',
        subtitle: '官方核心战役 · 第一章',
        order: 101,
        next: 'official_midnight',
        xp: 2,
        campaignFlags: ['houseBurned', 'ghoulPriestAlive'],
        start: 'og_study',
        startLabel: '进入书房',
        canResign: true,
        resignAt: ['og_parlor'],
        resignMark: true,
        resignResolution: 'R3_FAIL',
        how: '这是官方核心战役第一章《聚集于此》的引擎版。开局被关在书房，先调查出 2 个线索打开离开书房的门；进入走廊后，阁楼、地窖和客厅会展开。第二幕需要 3 个线索，推进后会放出食尸鬼祭司；击败他完成本章。议程会在 3 / 7 / 10 点毁灭标记时逐段推进，第三段爆掉即失败。',
        intro: '夜色已深。你埋头书房，研究最近在本地区发生的数起血腥失踪案件。数个小时过去了，突然从走廊另一头的客厅里传来怪异的吟唱。',
        setup(state) {
          state.locations.og_study.inPlay = true;
          state.locations.og_study.revealed = true;
          state.locations.og_study.links = [];
          ['og_hallway', 'og_attic', 'og_cellar', 'og_parlor'].forEach((id) => {
            const loc = state.locations[id];
            if (!loc) return;
            loc.inPlay = false;
            loc.revealed = false;
          });
        },
        locations: {
          og_study: { cardId: '01111', name: '书房', shroud: 2, clues: 2, cluesPerInvestigator: true, x: 18, y: 52, links: [], text: '书房的门消失了。你被困在书房之中，必须另寻出路。' },
          og_hallway: { cardId: '01112', name: '走廊', shroud: 1, clues: 0, cluesPerInvestigator: true, x: 42, y: 52, links: ['og_attic', 'og_cellar', 'og_parlor'], text: '墙壁上沾满泥土，地板被一条泥土小路取代。' },
          og_attic: { cardId: '01113', name: '阁楼', shroud: 1, clues: 2, cluesPerInvestigator: true, x: 42, y: 20, links: ['og_hallway'], text: '灰尘和旧箱子堆在一起，头顶传来抓挠声。' },
          og_cellar: { cardId: '01114', name: '地窖', shroud: 4, clues: 2, cluesPerInvestigator: true, x: 42, y: 84, links: ['og_hallway'], text: '潮气逼人，石阶通向更深的黑暗。' },
          og_parlor: { cardId: '01115', name: '客厅', shroud: 2, clues: 0, cluesPerInvestigator: true, x: 80, y: 48, links: ['og_hallway'], text: '壁炉早已熄灭，吟唱声却从房间深处传来。' }
        },
        encounters: [
          ...rep({ key: 'ogRats', id: '01159', name: '鼠群涌动', text: '猎手。' }, 3),
          ...rep({ key: 'ogGhoulMinion', id: '01160', name: '食尸鬼仆从' }, 3),
          ...rep({ key: 'ogRavenousGhoul', id: '01161', name: '贪食食尸鬼', text: '猎物 - 剩余生命最低。' }, 1),
          ...rep({ id: '01162', name: '抓握之手', test: { stat: 'agi', difficulty: 3, failPerPoint: 'damage' } }, 3),
          ...rep({ id: '01163', name: '腐烂遗骸', test: { stat: 'will', difficulty: 3, failPerPoint: 'horror' } }, 3),
          ...rep({ id: '01164', name: '冻结的恐惧', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } } }, 2),
          ...rep({ id: '01165', name: '不和谐之声', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } } }, 2),
          ...rep({ id: '01166', name: '远古的邪恶', doom: 1, text: '在当前的议程上放置 1 个毁灭标记。' }, 3),
          ...rep({ id: '01167', name: '地穴寒意', test: { stat: 'will', difficulty: 4, fail: { damage: 2 } } }, 2),
          ...rep({ id: '01168', name: '朦胧之雾', effect: 'om_obscuring_fog', text: '显现：附属到你的地点，每地点限 1。该地点隐蔽 +2；该地点被成功调查后弃掉。' }, 2),
          ...rep({ key: 'ogFleshEater', id: '01118', name: '食肉者' }, 1),
          ...rep({ key: 'ogIcyGhoul', id: '01119', name: '冰封食尸鬼' }, 1)
        ],
        act: [
          { stage: 1, cardId: '01108', label: '第一幕 · 被困于此', clues: 2, cluesPerInvestigator: true, advanceText: '你找到了地毯下离开书房的门。' },
          { stage: 2, cardId: '01109', label: '第二幕 · 灼热屏障', clues: 3, cluesPerInvestigator: true, groupClues: true, groupAt: 'og_hallway', advanceText: '阻挡客厅的屏障消失了。' },
          { stage: 3, cardId: '01110', label: '第三幕 · 瞧瞧你们做的好事！' }
        ],
        agenda: [
          { label: '议程 · 到底发生了什么？！', doom: 3, cardId: '01105' },
          { label: '议程 · 食尸鬼崛起', doom: 7, cardId: '01106' },
          { label: '议程 · 他们爬出来了！', doom: 10, terminal: true, cardId: '01107' }
        ],
        agendaDoomGuard(state) {
          if (state.agenda.stage === 3 && state.agenda.doom >= state.agenda.max) {
            const early = (state.act.stage || 1) < 3;
            state.pendingResolution = {
              id: 'core-gathering-agenda-fail',
              title: early ? '被撕成碎片' : '逃到街上',
              text: early
                ? '食尸鬼冲进屋子，你们还没找到离开的路，就被撕成了碎片。'
                : '你们逃到街上，但没能撤走的人被食尸鬼拖回了屋里。',
              choices: [early ? 'R1_FAIL' : 'R3_FAIL']
            };
            state.logs.push('议程三走完：按当前幕数进入失败分支。');
            return;
          }
          E.helpers.advanceAgenda(state);
        },
        shroudModifier(state, inv, loc, base) {
          if (!loc) return base;
          const n = (state.attachments || []).filter((a) => a && a.cardId === '01168'
            && a.targetType === 'location' && String(a.targetId) === String(loc.id)).length;
          return Number(base) + 2 * n;
        },
        storyAbilityFor(state, sa, inv) {
          if (!sa || sa.key !== 'lita' || !inv) return null;
          if (sa.controller) return null;
          if (sa.location !== inv.location) return null;
          return {
            label: '行动：与丽塔·钱德勒谈判（智力 4）', cost: 1,
            can: () => null,
            use: () => E.helpers.runTestThen(state, 'int', 4, state.rng || Math.random, { inv }, (ok) => {
              if (!ok) return;
              sa.controller = inv.id;
              sa.buffs = { combat: 1 };
              state.logs.push(inv.name + ' 与丽塔·钱德勒谈判成功，取得控制；丽塔提供 +1 战斗。');
            })
          };
        },
        boss: {
          key: 'ogGhoulPriest',
          loc: 'og_hallway',
          spawnStage: 3,
          spawnText: '食尸鬼祭司从走廊的泥土里站起来',
          resolveOnDefeat: true
        },
        hooks: {
          end(state, payload) {
            const alive = (payload.result !== 'win')
              || (state.enemies || []).some((e) => e.key === 'ogGhoulPriest' && e.health > 0);
            state.flags = state.flags || {};
            state.flags.ghoulPriestAlive = alive;
          },
          enterLocation(state, payload) {
            if (!payload || !payload.inv || !payload.location) return;
            if (payload.location.id === 'og_attic') {
              E.helpers.takeHorror(state, payload.inv, 1);
              state.logs.push('阁楼强制：' + payload.inv.name + ' 受到 1 点恐惧。');
            } else if (payload.location.id === 'og_cellar') {
              E.helpers.takeDamage(state, payload.inv, 1);
              state.logs.push('地窖强制：' + payload.inv.name + ' 受到 1 点伤害。');
            }
          },
          investigate(state, payload) {
            if (!payload || !payload.success || !payload.location) return;
            const locId = payload.location.id;
            const fog = (state.attachments || []).filter((a) => a && a.cardId === '01168'
              && a.targetType === 'location' && String(a.targetId) === String(locId));
            if (!fog.length) return;
            state.attachments = state.attachments.filter((a) => fog.indexOf(a) < 0);
            state.logs.push('朦胧之雾：' + payload.location.name + ' 被成功调查，弃掉朦胧之雾。');
          },
          actAdvanced(state, payload) {
            const nextStage = payload && payload.stage != null
              ? Number(payload.stage)
              : (Number(payload && payload.from) || 0) + 1;
            if (nextStage === 2) {
              state.locations.og_study.revealed = false;
              state.locations.og_study.links = [];
              state.locations.og_hallway.inPlay = true;
              state.locations.og_hallway.revealed = true;
              state.locations.og_hallway.links = ['og_attic', 'og_cellar', 'og_parlor'];
              state.locations.og_attic.inPlay = true;
              state.locations.og_attic.revealed = true;
              state.locations.og_cellar.inPlay = true;
              state.locations.og_cellar.revealed = true;
              state.locations.og_parlor.inPlay = true;
              state.locations.og_parlor.revealed = true;
              state.enemies = (state.enemies || []).filter((e) => e.location !== 'og_study');
              (state.players || []).forEach((p) => { p.location = 'og_hallway'; });
              if (state.inv) state.inv.location = 'og_hallway';
              state.logs.push('第一幕推进：书房的门打开，走廊、阁楼、地窖和客厅进入游戏。');
            }
            if (payload.stage === 3) {
              state.locations.og_parlor.revealed = true;
              state.storyAssets.push({
                key: 'lita', name: '丽塔·钱德勒', location: 'og_parlor',
                controller: null,
                health: 3, maxHealth: 3, sanity: 3, maxSanity: 3, exhausted: false,
                buffs: null
              });
              state.logs.push('第二幕推进：客厅的屏障消失，丽塔·钱德勒进入客厅，食尸鬼祭司现身。');
            }
          },
          agendaAdvanced(state, payload) {
            if (payload.stage === 2) {
              state.pendingChoice = {
                id: 'gathering-agenda-1',
                title: '黑暗逼近：队长必须选择',
                text: '每名调查员随机弃 1 张手牌，或者队长承受 2 点恐惧。',
                options: [
                  { key: 'discard', label: '每名调查员随机弃 1 张手牌' },
                  { key: 'horror', label: '队长承受 2 点恐惧' }
                ]
              };
            }
            if (payload.stage === 3) {
              const lead = state.players[0];
              if (lead) {
                E.helpers.spawnEnemy(state, 'ogGhoulMinion', lead.location);
                state.logs.push('议程推进：一只食尸鬼从遭遇牌库扑向 ' + lead.name + '。');
              }
            }
          },
          enemyPhaseEnd(state) {
            (state.enemies || []).filter((e) => e.health > 0
              && /食尸鬼/.test(String(e.traits || ''))
              && !(e.engagedWith || []).length
              && e.location !== 'og_parlor').forEach((e) => {
              const step = E.helpers.nextStepToward(state, e.location, 'og_parlor');
              if (step && step.step) {
                e.location = step.step;
                state.logs.push('敌军阶段结束：' + e.name + ' 向客厅移动一格到' + (state.locations[step.step] ? state.locations[step.step].name : step.step) + '。');
              }
            });
          },
          roundEnd(state) {
            const count = (state.enemies || []).filter((e) => e.health > 0
              && /食尸鬼/.test(String(e.traits || ''))
              && (e.location === 'og_hallway' || e.location === 'og_parlor')).length;
            if (count > 0) {
              state.logs.push('轮末：走廊/客厅有 ' + count + ' 只食尸鬼，议程放置 ' + count + ' 个毁灭标记。');
              E.helpers.addDoom(state, count);
            }
          },
          choiceResolved(state, payload) {
            if (payload.id !== 'gathering-agenda-1') return;
            if (payload.choice === 'discard') {
              (state.players || []).forEach((p) => {
                if (!p.hand || !p.hand.length) return;
                const idx = Math.floor((state.rng ? state.rng() : Math.random()) * p.hand.length);
                const card = p.hand.splice(idx, 1)[0];
                p.discard.push(card);
                state.logs.push('议程推进：' + p.name + ' 随机弃掉 1 张手牌。');
              });
            } else {
              const lead = (state.players || [])[0];
              if (lead) {
                E.helpers.takeHorror(state, lead, 2);
                state.logs.push('议程推进：队长 ' + lead.name + ' 承受 2 点恐惧。');
              }
            }
          },
          bossDefeated(state, payload) {
            state.pendingResolution = {
              id: 'core-gathering-ending',
              title: '烧掉这座房子吗？',
              text: '食尸鬼祭司倒下了。丽塔·钱德勒举起火炬，要求你立刻做出决定。',
              choices: ['R1', 'R2']
            };
            state.logs.push('食尸鬼祭司倒下，等待调查员队长选择结局。');
          }
        },
        resolutions: {
          R1: {
            label: '烧掉它 · 这从来不是什么家',
            text: '火焰吞没了宅邸。你们走进雨夜，身后的低语终于停下。',
            result: 'win',
            flags: { houseBurned: true },
            traumaLeader: { mental: 1 },
            xpBonus: 2
          },
          R2: {
            label: '不烧 · 这里是我的家',
            text: '你拒绝烧掉房子。食尸鬼暂时退去，但这座宅邸会永远留在噩梦里。',
            result: 'win',
            flags: { houseBurned: false },
            xpLeader: 1,
            xpBonus: 2
          },
          R1_FAIL: {
            label: '被撕成碎片',
            text: '食尸鬼冲进屋子，你们还没找到离开的路，就被撕成了碎片。',
            result: 'lose'
          },
          R3_FAIL: {
            label: '逃到街上',
            text: '你们逃到街上，但没能撤走的人被食尸鬼拖回了屋里。',
            result: 'win',
            flags: { gatheringEscaped: true },
            defeatNonResigned: true,
            trauma: { physical: 1 },
            traumaNonResigned: true
          }
        },
        winText: '食尸鬼祭司倒下了。你把火柴丢进书房，火焰吞没了这座房子；你们走进雨夜，身后的低语终于停下。',
        loseText: '食尸鬼撕开了房子的墙壁。黑暗吞没了整栋房子，你们没能撑到天亮。',
        winBig: '火焰吞没宅邸'
      },
      official_midnight: {
        id: 'official_midnight',
        chapter: '官方·第二章',
        campaign: '官方核心战役',
        fidelity: 'engine',
        name: '午夜假面',
        subtitle: '官方核心战役 · 第二章',
        order: 102,
        next: 'official_devourer',
        xp: 0,
        campaignFlags: ['cultistsEscaped', 'pastMidnight', 'ghoulPriestAlive', 'midnightCultistsFound', 'midnightCultistsEscaped', 'midnightMaskedHunterFound', 'midnightMaskedHunterEscaped'],
        start: 'om_house',
        startLabel: '走上午夜街头',
        canResign: true,
        resignMark: true,
        winCultists: 6,
        uniqueCultistsOnly: true,
        winResolution: 'R1',
        winResolutionTitle: '阴谋被揭开',
        winResolutionText: '六名独特邪教徒都已落网。你带着他们的名字离开阿卡姆，午夜的钟声停在最后一秒。',
        resignResolution: 'R1',
        cultistDeck: ['ogWolfMan', 'ogHerman', 'ogPeter', 'ogVictoria', 'ogRuth'],
        cultistCostPerInvestigator: 2,
        cultistSpawnFallback: 'om_rivertown',
        cluesPerInvestigator: true,
        how: '第二章《午夜假面》按官方主流程手工配置。开局没有邪教徒在场上；第一幕可以组队花费每名调查员 2 个线索，从邪教徒牌库顶抽牌，按卡面生成点放置。假面猎手不在牌库，会在第一段议程推进时按“线索最多者”猎物现身。找齐 6 名独特邪教徒推进 R1；未找齐时撤退、被击败读 R1；第二段议程走完读 R2。R1/R2 都进入第三章。',
        intro: '午夜前，邪教徒的阴谋藏在阿卡姆的街区里。你必须在天亮前找到他们；如果撑不住，可以带着已知的线索撤退。',
        locations: {
          om_house: { cardId: '01124', name: '你的房子', shroud: 2, clues: 1, traits: '阿卡姆', x: 18, y: 82, links: ['om_rivertown'], text: '你仍然觉得回到这里让人不安。' },
          om_rivertown: { cardId: '01125', name: '河岸城', shroud: 1, clues: 1, traits: '阿卡姆. 中心', x: 18, y: 18, links: ['om_house', 'om_easttown', 'om_miskatonic', 'om_southside1', 'om_graveyard'], text: '河水拍着石阶，雾里有船桨的声音。' },
          om_southside1: { cardId: '01126', name: '南区', shroud: 3, clues: 1, traits: '阿卡姆', x: 50, y: 50, links: ['om_rivertown', 'om_stmary', 'om_miskatonic'], text: '狭窄的街道两侧都是关紧的店门。' },
          om_southside2: { cardId: '01127', name: '南区', shroud: 2, clues: 1, traits: '阿卡姆', x: 50, y: 50, links: ['om_rivertown', 'om_stmary', 'om_miskatonic'], text: '同一片街区，另一条更潮湿的巷子。' },
          om_stmary: { cardId: '01128', name: '圣玛丽医院', shroud: 2, clues: 1, traits: '阿卡姆', x: 82, y: 82, links: ['om_southside1', 'om_southside2', 'om_miskatonic'], text: '急诊室的灯在雾里发白。' },
          om_miskatonic: { cardId: '01129', name: '米斯卡塔尼克大学', shroud: 4, clues: 2, victory: 1, traits: '阿卡姆', x: 50, y: 18, links: ['om_southside1', 'om_southside2', 'om_stmary', 'om_rivertown', 'om_downtown1', 'om_downtown2'], text: '图书馆的窗里还亮着灯，门缝里透出纸页翻动的声音。' },
          om_downtown1: { cardId: '01130', name: '商业区', shroud: 3, clues: 1, traits: '阿卡姆', x: 82, y: 50, links: ['om_easttown', 'om_northside'], text: '午夜前的最后一批行人匆匆走过十字路口。' },
          om_downtown2: { cardId: '01131', name: '商业区', shroud: 4, clues: 2, victory: 1, traits: '阿卡姆', x: 82, y: 50, links: ['om_easttown', 'om_northside'], text: '更深的商业街，橱窗里的人体模型像在看你。' },
          om_easttown: { cardId: '01132', name: '东城区', shroud: 2, clues: 1, traits: '阿卡姆', allyDiscount: 2, x: 82, y: 18, links: ['om_rivertown', 'om_downtown1', 'om_downtown2'], text: '你在此地打出盟友支援的费用 -2。' },
          om_graveyard: { cardId: '01133', name: '墓地', shroud: 1, clues: 2, victory: 1, traits: '阿卡姆', x: 50, y: 82, links: ['om_rivertown'], text: '墓碑间的泥地被人翻过。' },
          om_northside: { cardId: '01134', name: '北区', shroud: 3, clues: 2, victory: 1, traits: '阿卡姆', x: 18, y: 50, links: ['om_miskatonic', 'om_downtown1', 'om_downtown2'], text: '湿漉漉的街道，煤气灯在雾里发黄。' }
        },
        encounters: [
          ...rep({ id: '01135', name: '追猎鬼影', effect: 'om_hunting_shadow', peril: true, text: '险境。显现：你必须选择花 1 线索或受 2 伤害。' }, 3),
          ...rep({ id: '01136', name: '错误指示', test: { stat: 'int', difficulty: 4, failPerPoint: { cluesToLocation: 1 } }, surgeIfNoClues: true }, 2),
          ...rep({ id: '01167', name: '地窖寒风', effect: 'om_crypt_chill', text: '显现：意志 4。失败时选择弃 1 个自己控制的支援；不能弃则受 2 伤害。' }, 2),
          ...rep({ id: '01168', name: '朦胧之雾', effect: 'om_obscuring_fog', text: '显现：附属到你的地点，每地点限 1。该地点隐蔽 +2；该地点被成功调查后弃掉。' }, 2),
          ...rep({ key: 'omNightgaunt', id: '01172', name: '狩猎中的夜魇', text: '猎手。躲避时每个揭示的混沌标记负值修正翻倍。' }, 2),
          ...rep({ id: '01173', name: '乘着黑暗之翼', effect: 'om_wings_of_darkness', text: '显现：敏捷 4。失败受到 1 恐惧和 1 伤害，然后与所有非夜魇敌人解除交战并移动到中心地点。' }, 2),
          ...rep({ key: 'omAcolyte', id: '01169', name: '祭司', effect: 'om_spawn_any_empty', enemyKey: 'omAcolyte', text: '生成 - 任意空地点。进入 play 后放置 1 个毁灭标记。' }, 3),
          ...rep({ key: 'omWizard', id: '01170', name: '密会巫师', effect: 'om_spawn_any_empty', enemyKey: 'omWizard', text: '生成 - 任意空地点。反击。神话阶段结束时放置 1 个毁灭标记。' }, 1),
          ...rep({ id: '01171', name: '神秘咏唱', effect: 'om_mysterious_chanting_1to1', text: '在最近的异教徒敌人上放置 2 个毁灭标记；若没有，从遭遇牌库/弃牌堆检索并抽取 1 个异教徒敌人，混洗遭遇牌库。' }, 2),
          ...rep({ id: '01174', name: '上锁的门', effect: 'om_locked_door', text: '显现：附属到线索最多且没有上锁的门的地点。该地点不能调查；武力 4 破门或敏捷 4 撬锁成功后弃掉。' }, 2)
        ],
        locationAbilities: {
          om_house: {
            label: '抽 1 张牌并拿 1 资源（每回合一次）',
            use(state, inv) {
              state.flags.houseDrawRound = state.flags.houseDrawRound || 0;
              if (state.flags.houseDrawRound === state.round) return { ok: false, msg: '本回合已经用过这个行动' };
              state.flags.houseDrawRound = state.round;
              drawN(state, inv, 1);
              inv.resources += 1;
              return { text: '你的房子：抽 1 张牌并拿 1 资源' };
            }
          },
          om_southside1: {
            label: '抽 3 张牌（每场游戏一次）',
            use(state, inv) {
              if (state.flags.southsideDraw) return { ok: false, msg: '这个行动已经用过' };
              state.flags.southsideDraw = true;
              drawN(state, inv, 3);
              return { text: '南区：抽 3 张牌' };
            }
          },
          om_southside2: {
            label: '从牌库找 1 张盟友（每场游戏一次）',
            use(state, inv) {
              if (state.flags.southsideAlly) return { ok: false, msg: '这个行动已经用过' };
              state.flags.southsideAlly = true;
              const idx = inv.deck.findIndex((id) => {
                const c = E.CARDS[id] || {};
                return c.type === 'asset' && /盟友|Ally/.test(String(c.traits || c.subtype || ''));
              });
              if (idx >= 0) {
                const id = inv.deck.splice(idx, 1)[0];
                inv.hand.push(id);
                inv.deck = shuffleList(inv.deck, state.rng || Math.random);
                return { text: '南区：从牌库找到 1 张盟友加入手牌，牌库已混洗' };
              }
              inv.deck = shuffleList(inv.deck, state.rng || Math.random);
              return { text: '南区：牌库里没有盟友，牌库已混洗' };
            }
          },
          om_stmary: {
            label: '治愈 3 点伤害（每场游戏一次）',
            use(state, inv) {
              if (state.flags.stMaryHeal) return { ok: false, msg: '这个行动已经用过' };
              state.flags.stMaryHeal = true;
              E.healInvestigator(state, inv, 'damage', 3);
              return { text: '圣玛丽医院：治愈 3 点伤害' };
            }
          },
          om_miskatonic: {
            label: '查找牌库顶 6 张中的书籍/法术，加入手牌并洗牌',
            use(state, inv) {
              const top = inv.deck.slice(-6);
              const idx = top.findIndex((id) => {
                const c = E.CARDS[id] || {};
                return /书|法术|Tome|Spell/.test(String(c.traits || c.subtype || ''));
              });
              if (idx >= 0) {
                const id = top[idx];
                inv.deck.splice(inv.deck.lastIndexOf(id), 1);
                inv.hand.push(id);
                inv.deck = shuffleList(inv.deck, state.rng || Math.random);
                return { text: '米斯卡塔尼克大学：找到 1 张书/法术卡，牌库已混洗' };
              }
              inv.deck = shuffleList(inv.deck, state.rng || Math.random);
              return { text: '米斯卡塔尼克大学：牌库顶 6 张里没有书/法术，牌库已混洗' };
            }
          },
          om_downtown1: {
            label: '获得 3 资源（每场游戏一次）',
            use(state, inv) {
              if (state.flags.downtownResources) return { ok: false, msg: '这个行动已经用过' };
              state.flags.downtownResources = true;
              inv.resources += 3;
              return { text: '商业区：获得 3 资源' };
            }
          },
          om_downtown2: {
            label: '治愈 3 点恐惧（每场游戏一次）',
            use(state, inv) {
              if (state.flags.downtownHorror) return { ok: false, msg: '这个行动已经用过' };
              state.flags.downtownHorror = true;
              E.healInvestigator(state, inv, 'horror', 3);
              return { text: '商业区：治愈 3 点恐惧' };
            }
          },
          om_northside: {
            label: '花 5 资源，获得 2 线索（每场游戏一次）',
            use(state, inv) {
              if (state.flags.northsideClues) return { ok: false, msg: '这个行动已经用过' };
              if (inv.resources < 5) return { ok: false, msg: '资源不够 5' };
              state.flags.northsideClues = true;
              inv.resources -= 5;
              inv.clues += 2;
              return { text: '北区：花 5 资源获得 2 线索' };
            }
          }
        },
        act: [
          { stage: 1, cardId: '01123', label: '第一幕 · 揭露阴谋', clues: 0, cultists: 6 }
        ],
        agenda: [
          { label: '议程 · 猎人还是猎物？', doom: 6, cardId: '01121a' },
          { label: '议程 · 时间飞逝', doom: 8, resolution: 'R2', resolutionTitle: '时间到了', cardId: '01122' }
        ],
        setup: [],
        tokenRules: {
          skull(state) {
            const hard = state.difficulty === 'hard' || state.difficulty === 'expert';
            const cultists = (state.enemies || []).filter((e) => e.cultist && e.health > 0);
            if (hard) return -cultists.reduce((n, e) => n + (Number(e.doom) || 0), 0);
            return -cultists.reduce((n, e) => Math.max(n, Number(e.doom) || 0), 0);
          },
          cultist: -2,
          tablet(state) { return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -4 : -3; }
        },
        hooks: {
          end(state) {
            const found = Math.max(0, Number(state.cultistsFound) || 0);
            state.flags = state.flags || {};
            const foundNames = (state.cultistVictoryNames || []).slice();
            const escapedNames = [];
            (state.cultistDeck || []).forEach((key) => {
              const def = E.ENEMIES[key];
              if (def && foundNames.indexOf(def.name) < 0 && escapedNames.indexOf(def.name) < 0) escapedNames.push(def.name);
            });
            (state.enemies || []).forEach((e) => {
              if (e.uniqueCultist && !e.inVictory && foundNames.indexOf(e.name) < 0 && escapedNames.indexOf(e.name) < 0) escapedNames.push(e.name);
            });
            if (foundNames.indexOf('假面猎手') < 0 && escapedNames.indexOf('假面猎手') < 0) escapedNames.push('假面猎手');
            state.flags.cultistsEscaped = escapedNames.length;
            state.flags.midnightCultistsFound = foundNames;
            state.flags.midnightCultistsEscaped = escapedNames;
            state.flags.midnightMaskedHunterFound = foundNames.indexOf('假面猎手') >= 0;
            state.flags.midnightMaskedHunterEscaped = !state.flags.midnightMaskedHunterFound;
            state.flags.pastMidnight = !!(state.flags.midnightResigned || state.resolution && state.resolution.key === 'R2');
            if ((state.enemies || []).some((e) => (e.card === '01116' || e.cardId === '01116') && e.inVictory)) {
              state.flags.ghoulPriestAlive = false;
            }
            state.logs.push('已找到 ' + found + ' 名独特邪教徒；逃脱 ' + escapedNames.length + ' 名。');
          },
          setup(state, payload) {
            const rng = (payload && payload.rng) || Math.random;
            const downtown = shuffleList(['om_downtown1', 'om_downtown2'], rng)[0];
            const southside = shuffleList(['om_southside1', 'om_southside2'], rng)[0];
            const dropped = ['om_downtown1', 'om_downtown2', 'om_southside1', 'om_southside2']
              .filter((id) => id !== downtown && id !== southside);
            dropped.forEach((id) => {
              const L = state.locations[id];
              if (!L) return;
              L.inPlay = false;
              L.revealed = false;
              L.links = [];
            });
            Object.values(state.locations).forEach((L) => {
              if (!Array.isArray(L.links)) return;
              L.links = L.links.map((id) => {
                if (id === 'om_downtown1' || id === 'om_downtown2') return downtown;
                if (id === 'om_southside1' || id === 'om_southside2') return southside;
                return id;
              }).filter((id, i, arr) => arr.indexOf(id) === i && id !== L.id);
            });
            Object.keys(state.locations).forEach((id) => {
              const L = state.locations[id];
              if (L.inPlay !== false) L.revealed = true;
            });
            state.flags.midnightDowntown = downtown;
            state.flags.midnightSouthside = southside;
            const count = Math.max(0, (state.players || []).length - 1);
            const spawnAt = [southside, downtown, 'om_graveyard'];
            for (let i = 0; i < count; i++) {
              const e = E.helpers.spawnEnemy(state, 'omAcolyte', spawnAt[i]);
              if (e) e.doom = 1;
            }
            state.logs.push('设置：随机选用 ' + state.locations[downtown].name + ' 与 ' + state.locations[southside].name + '，其余版本移出游戏。');
            if (state.flags.houseBurned) {
              const house = state.locations.om_house;
              if (house) {
                house.inPlay = false;
                house.revealed = false;
                house.links = [];
              }
              Object.values(state.locations).forEach((L) => {
                if (Array.isArray(L.links)) L.links = L.links.filter((id) => id !== 'om_house');
              });
              state.players.forEach((p) => { if (!p.defeated) p.location = 'om_rivertown'; });
              state.logs.push('设置：你的房子已被烧毁，移出游戏；调查员从河岸城开始。');
            }
            if (state.flags.ghoulPriestAlive) {
              state.encounter.deck.push({ key: 'ogGhoulPriestEncounter', id: '01116', name: '食尸鬼祭司' });
              state.encounter.deck = shuffleList(state.encounter.deck, rng);
              state.logs.push('设置：食尸鬼祭司仍然存活，已洗入遭遇牌库。');
            }
          },
          agendaAdvanced(state, payload) {
            if (payload.stage !== 2) return;
            state.flags = state.flags || {};
            state.flags.midnightMaskedHunterFound = (state.cultistVictoryNames || []).indexOf('假面猎手') >= 0;
            if ((state.enemies || []).some((e) => e.key === 'ogMaskedHunter' && e.health > 0)) return;
            const prey = state.players.filter((p) => !p.defeated)
              .sort((a, b) => (Number(b.clues) || 0) - (Number(a.clues) || 0))[0];
            const loc = prey ? prey.location : 'om_house';
            const h = E.helpers.spawnEnemy(state, 'ogMaskedHunter', loc);
            if (!h) return;
            state.logs.push('议程推进：假面猎手缠上了线索最多的 ' + (prey ? prey.name : '调查员') + '。');
            h.engagedWith = prey ? [prey.id] : h.engagedWith;
            h.engaged = !!prey;
          },
          enterLocation(state, payload) {
            const inv = payload.inv || state.players.find((p) => p.location === payload.to.id);
            if (!inv || payload.to.id !== 'om_graveyard') return;
            const ok = E.helpers.runTestThen(state, 'will', 3, Math.random, { inv: inv }, (ok) => {
              if (ok) {
                state.logs.push(inv.name + ' 在墓地保持了镇定（意志 3 成功）。');
                return;
              }
              state.pendingChoice = {
                id: 'midnight-graveyard',
                inv: inv.id,
                invName: inv.name,
                title: '墓地：你听见泥土在动',
                text: '意志检定失败。你受到 2 点恐惧，或者立刻退回河岸城。',
                options: [
                  { key: 'horror', label: '承受 2 点恐惧' },
                  { key: 'back', label: '退回河岸城' }
                ]
              };
            });
          },
          choiceResolved(state, payload) {
            const inv = state.players.find((p) => p.id === payload.inv || p.id === payload.invId) ||
              state.players.find((p) => p.name === payload.invName);
            if (!inv) return;
            if (payload.id === 'midnight-graveyard') {
              if (payload.choice === 'horror') {
                E.helpers.takeHorror(state, inv, 2);
                state.logs.push(inv.name + ' 在墓地承受了 2 点恐惧。');
              } else {
                inv.location = 'om_rivertown';
                state.logs.push(inv.name + ' 退回河岸城，避开了墓地的低语。');
              }
              return;
            }
            if (payload.id === 'om-spawn-empty') {
              const key = (payload.data || {}).enemyKey;
              const loc = payload.choice;
              if (!key || !state.locations[loc]) return;
              const e = E.helpers.spawnEnemy(state, key, loc);
              if (e && key === 'omAcolyte') e.doom = 1;
              state.logs.push('任意空地点：' + (e ? e.name : key) + ' 生成在' + state.locations[loc].name + '。');
              return;
            }
            if (payload.id === 'om-hunting-shadow') {
              if (payload.choice === 'clue') {
                inv.clues = Math.max(0, (Number(inv.clues) || 0) - 1);
                state.logs.push(inv.name + ' 花 1 线索避开了追猎鬼影。');
              } else {
                E.helpers.takeDamage(state, inv, 2);
                state.logs.push(inv.name + ' 被追猎鬼影撕咬，受到 2 点伤害。');
              }
              return;
            }
            if (payload.id === 'om-crypt-chill') {
              const idx = Number(String(payload.choice || '').replace(/^asset:/, ''));
              const assetId = ((payload.data || {}).assetIds || [])[idx];
              if (!assetId) return;
              inv.assetInstances = (inv.assetInstances || []).filter((a) => String(a.id) !== String(assetId));
              inv.discard = inv.discard || [];
              inv.discard.push(assetId);
              state.logs.push(inv.name + ' 因地窖寒风弃掉了支援 ' + ((E.CARDS[assetId] || {}).name || assetId) + '。');
              return;
            }
          },
          testResolved(state, payload) {
            const inv = payload.inv;
            if (!inv) return;
            const hard = state.difficulty === 'hard' || state.difficulty === 'expert';
            if (payload.token === 'cultist') {
              const cultists = (state.enemies || []).filter((e) => e.cultist && e.health > 0);
              if (hard) {
                cultists.forEach((e) => { e.doom = (Number(e.doom) || 0) + 1; });
                state.logs.push('困难/专家信徒标记：每个异教徒各获得 1 点毁灭。');
              } else {
                const nearest = nearestEnemy(state, inv.location, (e) => e.cultist);
                if (nearest) {
                  nearest.doom = (Number(nearest.doom) || 0) + 1;
                  state.logs.push('信徒标记：' + nearest.name + ' 获得 1 点毁灭（' + nearest.doom + '）。');
                }
              }
            }
            if (payload.token === 'tablet' && !payload.success && (Number(inv.clues) || 0) > 0) {
              const loc = state.locations[inv.location];
              const amount = hard ? (Number(inv.clues) || 0) : 1;
              inv.clues -= amount;
              if (loc) loc.clues = (Number(loc.clues) || 0) + amount;
              state.logs.push('石碑标记失败：' + inv.name + ' 把 ' + amount + ' 个线索放回' + (loc ? loc.name : '所在地点') + '。');
            }
          },
          investigate(state, payload) {
            if (!payload || !payload.success || !payload.location) return;
            const locId = payload.location.id;
            const fog = (state.attachments || []).filter((a) => a && a.cardId === '01168'
              && a.targetType === 'location' && String(a.targetId) === String(locId));
            if (!fog.length) return;
            state.attachments = state.attachments.filter((a) => fog.indexOf(a) < 0);
            state.logs.push('朦胧之雾：' + payload.location.name + ' 被成功调查，弃掉朦胧之雾。');
          },
          doorOpened(state, payload) {
            if (!payload || !payload.location) return;
            const locId = payload.location.id;
            const door = (state.attachments || []).filter((a) => a && a.cardId === '01174'
              && a.targetType === 'location' && String(a.targetId) === String(locId));
            if (!door.length) return;
            state.attachments = state.attachments.filter((a) => door.indexOf(a) < 0);
            state.logs.push('上锁的门：' + payload.location.name + ' 的门被打开，弃掉上锁的门。');
          }
        },
        shroudModifier(state, inv, loc, base) {
          if (!loc) return base;
          const n = (state.attachments || []).filter((a) => a && a.cardId === '01168'
            && a.targetType === 'location' && String(a.targetId) === String(loc.id)).length;
          return Number(base) + 2 * n;
        },
        enemySpawnLocation(state, base) {
          if (!base || base.card !== '01116') return null;
          const house = state.locations && state.locations.om_house;
          if (!house || house.inPlay === false || (state.flags && state.flags.houseBurned)) return null;
          return 'om_house';
        },
        onAllDefeated(state) {
          const r = (E.SCENARIOS.official_midnight.resolutions || {}).R1 || {};
          state.flags = state.flags || {};
          state.flags.midnightAllDefeated = true;
          state.logs.push('所有调查员都已撤退或被击败：按 R1 结算并继续第三章。');
          E.helpers.endGame(state, 'win', r.text || '所有调查员都已倒下，但已知的名字被带了回来。');
          state.resolution.key = 'R1';
        },
        resolutions: {
          R1: {
            label: 'R1 · 阴谋被揭开',
            text: '午夜结束。你们带着已经查到的名字离开阿卡姆；未落网的邪教徒仍藏在城里。',
            result: 'win',
            flags: { midnightResolution: 'R1' }
          },
          R2: {
            label: 'R2 · 时间到了',
            text: '天亮了，你还是没能找齐所有人。你带着已知的名字撤出阿卡姆，阴谋仍在继续。',
            result: 'resign',
            advance: true,
            flags: { midnightResigned: true, midnightResolution: 'R2' }
          }
        },
        resignText(state) {
          const found = state.cultistsFound || 0;
          return '你带着 ' + found + ' 名邪教徒的战果撤出了阿卡姆。仪式仍在继续，但你已经知道了他们的名字。';
        },
        winText: '六名邪教徒都被揭下面具。你把他们的名字排成一排，午夜的钟声停在最后一秒。',
        loseText: '午夜的钟声敲完，整座城市在雾里安静下来。',
        winBig: '午夜之前'
      },
      official_devourer: {
        id: 'official_devourer',
        chapter: '官方·第三章',
        campaign: '官方核心战役',
        fidelity: 'engine',
        name: '地底噬魔',
        subtitle: '官方核心战役 · 第三章',
        order: 103,
        next: null,
        xp: 0,
        campaignFlags: ['litaSacrificed', 'umordhothDefeated', 'chainAdded'],
        start: 'od_main',
        startLabel: '进入密林',
        canResign: true,
        resignMark: true,
        resignAt: ['od_main'],
        resignResolution(state) {
          (state.players || []).forEach((p) => {
            if (!p.defeated) {
              p.defeated = true;
              p.defeatReason = '乌默尔多斯的复仇';
            }
          });
          state.flags = state.flags || {};
          state.flags.arkhamSuccumbed = true;
          return 'R0';
        },
        onAllDefeated(state) {
          state.pendingResolution = {
            id: 'core-devourer-no-resolution',
            title: '无人阻止仪式',
            text: '所有调查员都已倒下，阿卡姆的密林里只剩下乌默尔多斯的低语。',
            choices: ['R0']
          };
          state.logs.push('全员倒下：没有达成任何结局，进入 R0。');
        },
        actionCost(state, inv, kind) {
          if (['move', 'fight', 'evade'].indexOf(String(kind)) < 0) return 0;
          const count = devourerAttachmentCount(state, inv, '01164');
          if (!count) return 0;
          inv.flags = inv.flags || {};
          return inv.flags.frozenFearPaidRound === state.round ? 0 : count;
        },
        actionCostPaid(state, inv, kind) {
          if (['move', 'fight', 'evade'].indexOf(String(kind)) < 0) return;
          if (!devourerAttachmentCount(state, inv, '01164')) return;
          inv.flags = inv.flags || {};
          inv.flags.frozenFearPaidRound = state.round;
        },
        playBlocked(state, inv, card) {
          if (!devourerAttachment(state, inv, '01165')) return false;
          return !!card && (card.type === 'asset' || card.type === 'event');
        },
        how: '第三章《地底噬魔》严格按官方卡面配置：设置时主道路与随机 4 片未翻面的阿卡姆密林入场，仪式地与乌默尔多斯放在一边；按“逃脱的邪教徒”数量给议程 1a 放 0–3 毁灭，加 1 个 [chain] 标记，过午夜弃 2 张起始手牌，食尸鬼祭司仍存活则洗入遭遇牌库，每人 2 点精神创伤。第一幕 3 线索/调查员，背面放置仪式地并按记录生成逃脱的邪教徒；第二幕进入仪式地即推进，背面从遭遇牌库弃牌至 1 个敌人（3–4 人改为 2 个）并生成在仪式地；第三幕花 1 线索检定意志 3 或敏捷 3，成功放 1 线索，目标为 2 线索/调查员。议程 1 背面从遭遇牌库弃牌至 1 个怪物并放在主道路、加 1 毁灭；议程 2 使所有敌人 +1 战/+1 闪，背面每人意志 6，失败随机获得 1 张基础疯狂弱点；议程 3 强制在仪式地生成乌默尔多斯。主道路可以撤退。',
        intro: '你沿着主道路走进阿卡姆南边的树林。仪式就在林子深处，潮水一样的低语从地底往上涌。',
        locations: {
          od_main: { cardId: '01149', name: '主道路', shroud: 2, clues: 0, x: 18, y: 55, revealed: true, links: ['od_woods1', 'od_woods2', 'od_woods3', 'od_woods4', 'od_woods5', 'od_woods6'], text: '主道路与其他每个树林地点连接。\n[action]：撤退。' },
          od_woods1: { cardId: '01150', name: '阿卡姆密林', subname: '邪恶之地', shroud: 4, clues: 1, x: 34, y: 28, revealed: false, links: ['od_main', 'od_woods3', 'od_woods4'], text: '强制 - 进入后检定意志 4；失败受到 1 伤和 1 恐惧。' },
          od_woods2: { cardId: '01151', name: '阿卡姆密林', subname: '扭曲的道路', shroud: 3, clues: 1, x: 48, y: 20, revealed: false, links: ['od_main', 'od_woods3', 'od_woods5'], preMoveTest: { stat: 'int', difficulty: 3 }, text: '强制 - 离开时检定智力 3；失败取消本次移动。' },
          od_woods3: { cardId: '01152', name: '阿卡姆密林', subname: '老屋', shroud: 2, clues: 1, x: 62, y: 28, revealed: false, investigateStat: 'will', links: ['od_main', 'od_woods1', 'od_woods2'], text: '在本地点调查改为使用意志。' },
          od_woods4: { cardId: '01153', name: '阿卡姆密林', subname: '悬崖边', shroud: 2, clues: 1, x: 30, y: 72, revealed: false, investigateStat: 'agi', links: ['od_main', 'od_woods1', 'od_woods6'], text: '在本地点调查改为使用敏捷。' },
          od_woods5: { cardId: '01154', name: '阿卡姆密林', subname: '一团乱麻', shroud: 2, clues: 1, x: 48, y: 82, revealed: false, investigateStat: 'combat', links: ['od_main', 'od_woods2', 'od_woods6'], text: '在本地点调查改为使用武力。' },
          od_woods6: { cardId: '01155', name: '阿卡姆密林', subname: '静谧空地', shroud: 1, clues: 0, x: 62, y: 72, revealed: false, links: ['od_main', 'od_woods4', 'od_woods5'], text: '[action]：治愈 1 点伤害或 1 点恐惧（每回合仅限一次）。' },
          od_ritual: { cardId: '01156', name: '仪式地', shroud: 3, clues: 2, x: 82, y: 55, revealed: false, inPlay: false, links: ['od_main'], text: '强制 - 当一轮结束时，如果仪式地上的线索少于 2×调查员：补足到 2×调查员。' }
        },
        locationAbilities: {
          od_woods6: {
            label: '行动：治愈 1 点伤害或 1 点恐惧（每回合一次）',
            use(state, inv) {
              inv.flags = inv.flags || {};
              if (inv.flags.woodsHealRound === state.round) return { ok: false, msg: '本回合已经用过这个行动' };
              if (!inv.damage && !inv.horror) return { ok: false, msg: '你没有需要治愈的伤害或恐惧' };
              inv.flags.woodsHealRound = state.round;
              if (inv.damage && inv.horror) {
                state.pendingChoice = {
                  id: 'od-woods-heal', inv: inv.id, invName: inv.name,
                  title: '静谧空地', text: '选择治愈 1 点伤害或 1 点恐惧。',
                  data: {},
                  options: [
                    { key: 'damage', label: '治愈 1 点伤害' },
                    { key: 'horror', label: '治愈 1 点恐惧' }
                  ]
                };
                return { text: '静谧空地：选择治愈伤害或恐惧。' };
              }
              if (inv.damage) inv.damage -= 1; else inv.horror -= 1;
              return { text: '在这片密林里处理了伤口。' };
            }
          }
        },
        encounters: [
          ...rep({ id: '01158', name: '乌默尔多斯的愤怒', effect: 'od_umordhoths_wrath' }, 2),
          ...rep({ id: '01166', name: '远古恶魔', doom: 1 }, 3),
          ...rep({ id: '01163', name: '腐烂的尸体', test: { stat: 'will', difficulty: 3, failPerPoint: 'horror' } }, 3),
          ...rep({ id: '01164', name: '呆若木鸡', effect: 'od_frozen_fear' }, 2),
          ...rep({ id: '01165', name: '刺耳之声', effect: 'od_unearthly_sound' }, 2),
          ...rep({ key: 'ogGhoulMinion', id: '01160', name: '食尸鬼爪牙' }, 3),
          ...rep({ key: 'ogRavenousGhoul', id: '01161', name: '饥饿的食尸鬼' }, 1),
          ...rep({ key: 'ogRats', id: '01159', name: '鼠群' }, 3),
          ...rep({ id: '01162', name: '攫噬之手', test: { stat: 'agi', difficulty: 3, failPerPoint: 'damage' } }, 3),
          ...rep({ key: 'omAcolyte', id: '01169', name: '祭司', effect: 'om_spawn_any_empty', enemyKey: 'omAcolyte', text: '生成 - 任意空地点。进入 play 后放置 1 个毁灭标记。' }, 3),
          ...rep({ key: 'omWizard', id: '01170', name: '密会巫师', effect: 'om_spawn_any_empty', enemyKey: 'omWizard', text: '生成 - 任意空地点。反击。神话阶段结束时放置 1 个毁灭标记。' }, 1),
          ...rep({ id: '01171', name: '神秘咏唱', effect: 'om_mysterious_chanting_1to1' }, 2)
        ],
        act: [
          { stage: 1, cardId: '01146', label: '第一幕 · 顺藤摸瓜', clues: 3, cluesPerInvestigator: true, advanceText: '仪式地在密林深处显露出来。' },
          { stage: 2, cardId: '01147', label: '第二幕 · 深入黑暗', enter: 'od_ritual', autoAdvance: { enter: 'od_ritual' }, advanceText: '你踏进了仪式地。' },
          {
            stage: 3,
            cardId: '01148',
            label: '第三幕 · 阻止计划',
            clues: 2,
            cluesPerInvestigator: true,
            actTest: { clueCost: 1, stats: ['will', 'agi'], difficulty: 3, perSuccess: 1 },
            resolution: 'R1',
            resolutionTitle: '仪式被打断',
            resolutionText: '你们在石阵中央完成了最后的破坏。乌默尔多斯的声音从地底断掉。'
          }
        ],
        agenda: [
          { label: '议程 · 阿卡姆密林', doom: 4, cardId: '01143' },
          { label: '议程 · 仪式开始', doom: 5, cardId: '01144' },
          { label: '议程 · 复仇开始', doom: 5, terminal: true, cardId: '01145' }
        ],
        boss: {
          key: 'ogUmordhoth',
          loc: 'od_ritual',
          spawnStage: 0,
          spawnText: '仪式地从泥里张开，乌默尔多斯爬了出来',
          resolveOnDefeat: true,
          massive: true
        },
        hooks: {
          choiceResolved(state, payload) {
            if (payload.id === 'om-spawn-empty') {
              const key = (payload.data || {}).enemyKey;
              const loc = payload.choice;
              if (!key || !state.locations[loc]) return;
              const e = E.helpers.spawnEnemy(state, key, loc);
              if (e && key === 'omAcolyte') e.doom = 1;
              state.logs.push('任意空地点：' + (e ? e.name : key) + ' 生成在' + state.locations[loc].name + '。');
              return;
            }
            if (payload.id === 'od-woods-heal') {
              const inv = (state.players || []).find((p) => p.id === payload.inv);
              if (!inv) return;
              if (payload.choice === 'horror' && inv.horror > 0) inv.horror -= 1;
              else if (inv.damage > 0) inv.damage -= 1;
              state.logs.push('静谧空地：' + inv.name + ' 治愈 1 点' + (payload.choice === 'horror' ? '恐惧' : '伤害') + '。');
              return;
            }
            if (payload.id === 'od-wrath') {
              const inv = (state.players || []).find((p) => p.id === payload.inv);
              if (!inv) return;
              const remaining = Math.max(0, Number((payload.data || {}).remaining) || 0);
              if (String(payload.choice || '').indexOf('card:') === 0) {
                const idx = Number(String(payload.choice).slice(5));
                if (inv.hand && inv.hand[idx] != null) {
                  const cardId = inv.hand.splice(idx, 1)[0];
                  inv.discard.push(cardId);
                  state.logs.push('乌默尔多斯的愤怒：' + inv.name + ' 弃掉「' + ((E.CARDS[cardId] || {}).name || cardId) + '」。');
                }
              } else {
                E.helpers.takeDamage(state, inv, 1);
                if (state.phase !== 'ended') E.helpers.takeHorror(state, inv, 1);
                state.logs.push('乌默尔多斯的愤怒：' + inv.name + ' 受到 1 点伤害和 1 点恐惧。');
              }
              if (remaining > 1 && state.phase !== 'ended') {
                state.pendingChoice = {
                  id: 'od-wrath', inv: inv.id, invName: inv.name,
                  title: '乌默尔多斯的愤怒', text: '还可选择 ' + (remaining - 1) + ' 次：弃 1 张手牌，或受到 1 点伤害和 1 点恐惧。',
                  data: { remaining: remaining - 1 },
                  options: (inv.hand || []).map((id, i) => ({ key: 'card:' + i, label: '弃掉「' + ((E.CARDS[id] || {}).name || id) + '」' }))
                    .concat([{ key: 'hurt', label: '受到 1 点伤害和 1 点恐惧' }])
                };
              }
              return;
            }
            if (payload.id !== 'om-offer-power') return;
            const inv2 = (state.players || []).find((p) => p.id === payload.inv)
              || (state.inv && state.inv.id === payload.inv ? state.inv : null);
            if (!inv2) return;
            if (payload.choice === 'draw') {
              E.helpers.drawCards(state, inv2, 2);
              E.helpers.addDoom(state, 2);
              state.logs.push('力量的诱惑：' + inv2.name + ' 抽 2 张牌，议程获得 2 个毁灭标记。');
            } else {
              E.helpers.takeHorror(state, inv2, 2);
              state.logs.push('力量的诱惑：' + inv2.name + ' 承受 2 点恐惧。');
            }
          },
          enemySpawned(state, payload) {
            if (state.agenda.stage !== 2 || !state.flags.agenda2Buff) return;
            const e = payload && payload.enemy;
            if (!e || e.agendaBuff) return;
            e.fight = (Number(e.fight) || 0) + 1;
            e.evade = (Number(e.evade) || 0) + 1;
            e.agendaBuff = true;
          },
          setup(state, payload) {
            if (!state.chaos.includes('chain')) state.chaos.unshift('chain');
            state.flags = state.flags || {};
            state.flags.chainAdded = true;
            state.logs.push('设置：按官方加入 1 个 [chain] 混沌标记，并写入战役记录。');
            (state.players || []).forEach((p) => {
              p.trauma.mental += 2;
            });
            state.logs.push('设置：每位调查员承受 2 点精神创伤。');
            state.storyAssets = state.storyAssets || [];
            if (!state.flags.litaSacrificed && !state.storyAssets.some((a) => a && a.key === 'lita')) {
              const controller = (state.players[0] || {}).id;
              state.storyAssets.push({
                key: 'lita', name: '丽塔·钱德勒', location: 'od_main', controller: controller,
                health: 3, maxHealth: 3, sanity: 3, maxSanity: 3, exhausted: false,
                buffs: { combat: 1 }
              });
              state.logs.push('设置：丽塔·钱德勒仍然存活，由 ' + ((state.players[0] || {}).name || '第一名调查员') + ' 控制。');
            }
            const ids = ['od_woods1', 'od_woods2', 'od_woods3', 'od_woods4', 'od_woods5', 'od_woods6'];
            const chosen = shuffleList(ids, payload && payload.rng).slice(0, 4);
            ids.forEach((id) => {
              const L = state.locations[id];
              if (!L) return;
              L.inPlay = chosen.indexOf(id) >= 0;
              L.revealed = false;
              if (!L.inPlay) L.links = [];
            });
            if (state.locations.od_main) state.locations.od_main.links = chosen.slice();
            const liveWoods = new Set(chosen.concat(['od_main']));
            chosen.forEach((id) => {
              const L = state.locations[id];
              if (L && Array.isArray(L.links)) L.links = L.links.filter((to) => liveWoods.has(to));
            });
            state.flags.odWoods = chosen.slice();
            state.logs.push('设置：从六片阿卡姆密林中随机选用四片进入游戏，其余放在一边；四片密林入场时不看背面。');
            const agentKey = shuffleList(Object.keys(CORE_AGENT_SETS), (payload && payload.rng))[0];
            const counts = { agents_of_hastur: [2, 2], agents_of_yog: [2, 2], agents_of_shub: [1, 3], agents_of_cthulhu: [2, 2] };
            const agentCounts = counts[agentKey] || [1, 1];
            CORE_AGENT_SETS[agentKey].forEach((c, i) => {
              for (let n = 0; n < (agentCounts[i] || 1); n++) {
                state.encounter.deck.push(Object.assign({}, c));
              }
            });
            state.flags.odAgentSet = agentKey;
            state.logs.push('设置：随机加入遭遇组 ' + agentKey + '，其余三组移出游戏。');
            const escaped = Math.max(0, Math.min(6, Number(state.flags.cultistsEscaped) || 0));
            if (escaped >= 1 && escaped <= 2) state.agenda.doom += 1;
            else if (escaped >= 3 && escaped <= 4) state.agenda.doom += 2;
            else if (escaped >= 5) state.agenda.doom += 3;
            if (escaped > 0) state.logs.push('设置：' + escaped + ' 名邪教徒逃脱，议程起始毁灭 +' + (escaped <= 2 ? 1 : escaped <= 4 ? 2 : 3) + '。');
            if (state.flags.pastMidnight) {
              state.players.forEach((p) => {
                for (let n = 0; n < 2 && p.hand && p.hand.length; n++) {
                  p.hand.splice(Math.floor(((payload && payload.rng) ? payload.rng() : Math.random()) * p.hand.length), 1);
                }
              });
              state.logs.push('设置：已经过了午夜，每位调查员随机弃掉起始手牌 2 张。');
            }
            if (state.flags.ghoulPriestAlive) {
              state.encounter.deck.push({ key: 'ogGhoulPriestEncounter', id: '01116', name: '食尸鬼祭司' });
              state.logs.push('设置：食尸鬼祭司仍然存活，已洗入遭遇牌库。');
            }
            state.encounter.deck = shuffleList(state.encounter.deck, (payload && payload.rng));
          },
          enterLocation(state, payload) {
            if (!payload || !payload.location || payload.location.id !== 'od_woods1') return;
            const inv = payload.inv;
            if (!inv || inv.defeated) return;
            E.helpers.runTestThen(state, 'will', 4, state.rng || Math.random, { inv: inv }, (ok) => {
              if (!ok) {
                E.helpers.takeDamage(state, inv, 1);
                E.helpers.takeHorror(state, inv, 1);
                state.logs.push(inv.name + ' 进入密林时被树影撕伤：1 伤 1 恐惧。');
              }
            });
          },
          leaveLocation(state, payload) {
            if (!payload || !payload.location || payload.location.id !== 'od_woods2') return;
            const inv = payload.inv;
            if (!inv || inv.defeated) return;
            state.logs.push(inv.name + ' 离开密林。');
          },
          playerTurnEnd(state, payload) {
            const boss = (state.enemies || []).find((e) => e.boss && e.health > 0);
            if (boss && boss.exhausted) {
              boss.exhausted = false;
              state.logs.push('回合结束：乌默尔多斯重整。');
            }
            const inv = payload && payload.inv;
            if (!inv || state.phase === 'ended') return;
            const frozenCount = devourerAttachmentCount(state, inv, '01164');
            if (!frozenCount) return;
            const testOne = (left) => {
              E.helpers.runTestThen(state, 'will', 3, state.rng || Math.random, { inv: inv }, (ok) => {
                if (ok) {
                  detachOneDevourerCard(state, inv, '01164');
                  state.logs.push('呆若木鸡：' + inv.name + ' 意志检定成功，弃掉 1 张呆若木鸡。');
                } else {
                  state.logs.push('呆若木鸡：' + inv.name + ' 意志检定失败，卡牌留在威胁区域。');
                }
                if (left > 1 && state.phase !== 'ended') testOne(left - 1);
              });
            };
            testOne(frozenCount);
          },
          actAdvanced(state, payload) {
            if (state.flags.actLocked) return;
            const nextStage = payload && payload.stage != null
              ? Number(payload.stage)
              : (Number(payload && payload.from) || 0) + 1;
            if (nextStage === 2) {
              const site = state.locations.od_ritual;
              if (site) {
                site.inPlay = true;
                site.revealed = false;
              }
              if (!state.locations.od_main.links.includes('od_ritual')) state.locations.od_main.links.push('od_ritual');
              const map = {
                '赫尔曼·柯林斯': 'ogHerman', '彼得·沃伦': 'ogPeter', '维多利亚·德佛罗': 'ogVictoria',
                '露丝·特纳': 'ogRuth', '假面猎手': 'ogMaskedHunter', '“狼人”德鲁': 'ogWolfMan'
              };
              const escaped = (state.flags.midnightCultistsEscaped || []).slice();
              escaped.forEach((name) => {
                const key = map[name];
                if (!key) return;
                if ((state.enemies || []).some((e) => e.key === key && e.health > 0)) return;
                E.helpers.spawnEnemy(state, key, 'od_main');
                state.logs.push('第一幕背面：逃脱的邪教徒「' + name + '」在主道路出现。');
              });
              state.logs.push('第一幕推进：仪式地进入游戏；逃脱的邪教徒按记录生成在主道路。');
              return;
            }
            if (nextStage === 3) {
              state.encounter.deck = shuffleList((state.encounter.deck || []).concat(state.encounter.discard || []), state.rng || Math.random);
              state.encounter.discard = [];
              const count = state.players.length >= 3 ? 2 : 1;
              for (let n = 0; n < count; n++) {
                const found = pullEncounterEnemy(state, function (key) { return true; }, state.rng || Math.random);
                if (found) {
                  E.helpers.spawnEnemy(state, found.key, 'od_ritual');
                  state.logs.push('第二幕背面：从遭遇牌库弃牌至敌人「' + ((E.ENEMIES[found.key] || {}).name || found.key) + '」，生成在仪式地。');
                } else {
                  state.logs.push('第二幕背面：遭遇牌库没有可生成的敌人。');
                }
              }
            }
          },
          agendaAdvanced(state, payload) {
            if (payload.stage === 2 && !payload.terminal) {
              state.encounter.deck = shuffleList((state.encounter.deck || []).concat(state.encounter.discard || []), state.rng || Math.random);
              state.encounter.discard = [];
              const found = pullEncounterEnemy(state, function (key) {
                return /怪物/.test(String((E.ENEMIES[key] || {}).traits || ''));
              }, state.rng || Math.random);
              if (found) {
                const beast = E.helpers.spawnEnemy(state, found.key, 'od_main');
                beast.doom = (Number(beast.doom) || 0) + 1;
                state.logs.push('议程 1 背面：从遭遇牌库弃牌至怪物「' + ((E.ENEMIES[found.key] || {}).name || found.key) + '」，生成在主道路并放置 1 个毁灭标记。');
              } else {
                state.logs.push('议程 1 背面：遭遇牌库没有怪物敌人。');
              }
              state.enemies.filter((e) => e.health > 0).forEach((e) => {
                if (e.agendaBuff) return;
                e.fight = (Number(e.fight) || 0) + 1;
                e.evade = (Number(e.evade) || 0) + 1;
                e.agendaBuff = true;
              });
              state.flags.agenda2Buff = true;
              state.logs.push('议程推进：进入「仪式开始」，每个敌人 +1 战/+1 闪。');
              return;
            }
            if (payload.stage === 3 && !payload.terminal) {
              state.enemies.filter((e) => e.agendaBuff).forEach((e) => {
                e.fight = Math.max(0, (Number(e.fight) || 0) - 1);
                e.evade = Math.max(0, (Number(e.evade) || 0) - 1);
                e.agendaBuff = false;
              });
              state.flags.agenda2Buff = false;
              state.players.filter((p) => !p.defeated).forEach((p) => {
                E.helpers.runTestQueue(state, 'will', 6, state.rng || Math.random, { inv: p }, (ok) => {
                  if (!ok) addBasicWeakness(state, p);
                });
              });
              state.logs.push('议程 2 背面：以玩家顺序每人检定意志 6，失败者随机获得 1 张基础疯狂弱点。');
              return;
            }
            if (!payload.terminal) return;
            state.enemies.filter((e) => e.agendaBuff).forEach((e) => {
              e.fight = Math.max(0, (Number(e.fight) || 0) - 1);
              e.evade = Math.max(0, (Number(e.evade) || 0) - 1);
              e.agendaBuff = false;
            });
            state.flags.agenda2Buff = false;
            const site = state.locations.od_ritual;
            if (state.act.stage === 1) {
              if (site) {
                site.inPlay = true;
                site.revealed = false;
              }
              if (!state.locations.od_main.links.includes('od_ritual')) state.locations.od_main.links.push('od_ritual');
            } else if (site) {
              const discarded = (state.enemies || []).filter((e) => e.location === 'od_ritual' && !e.boss && e.health > 0);
              discarded.forEach((e) => {
                if ((state.attachments || []).some((a) => a && a.targetType === 'enemy' && String(a.targetId) === String(e.id))) {
                  E.detachEnemyAttachments(state, e);
                }
              });
              state.enemies = (state.enemies || []).filter((e) => !(e.location === 'od_ritual' && !e.boss && e.health > 0));
              if (discarded.length) state.logs.push('议程 3 背面：弃掉仪式地上的 ' + discarded.length + ' 个敌人。');
            }
            if (!state.enemies.some((e) => e.boss && e.health > 0)) {
              E.helpers.spawnEnemy(state, 'ogUmordhoth', 'od_ritual');
              state.logs.push('议程 3 背面：乌默尔多斯在仪式地现身。');
            }
            state.flags.devourerFinal = true;
            state.flags.actLocked = true;
            state.agenda.none = true;
            state.agenda.label = '地底噬魔 · 最终密谋';
            state.act.stage = 3;
            state.act.label = '地底噬魔 · 最终场景';
            state.act.cardId = '01145';
            state.act.enter = null;
            state.act.clues = 0;
            state.act.progress = 0;
            state.logs.push('01145 背面结算：以「地底噬魔」替代当前场景与密谋，只能用击败乌默尔多斯或献祭丽塔结束。');
          },
          roundEnd(state) {
            (state.attachments || []).filter((a) => a && String(a.cardId) === '01165').forEach((a) => {
              const owner = (state.players || []).find((p) => String(p.id) === String(a.targetId));
              state.logs.push('刺耳之声：' + (owner ? owner.name + ' 的' : '') + '卡牌在轮末被弃掉。');
            });
            state.attachments = (state.attachments || []).filter((a) => !(a && String(a.cardId) === '01165'));
            const site = state.locations.od_ritual;
            if (!site || site.inPlay === false) return;
            const need = 2 * (state.players || []).length;
            if (site.clues < need) {
              state.logs.push('仪式地在本轮结束时补足线索：' + site.clues + ' → ' + need);
              site.clues = need;
            }
          },
          bossDefeated(state) {
            state.pendingResolution = {
              id: 'core-devourer-ending',
              title: '乌默尔多斯沉回地底',
              text: '巨影崩解成泥。仪式石还在发亮，你必须决定怎么处理这片林子。',
              choices: ['R2']
            };
            state.logs.push('乌默尔多斯被击败，等待结局结算。');
          }
        },
        resolutions: {
          R0: {
            label: '阿卡姆沦陷',
            text: '你没能阻止仪式。乌默尔多斯的复仇吞没了阿卡姆，幸存者也未能逃脱。',
            result: 'lose',
            flags: { arkhamSuccumbed: true },
            defeatSurvivors: true,
            defeatReason: '乌默尔多斯的复仇'
          },
          R1: {
            label: '打断仪式',
            text: '仪式被打断，乌默尔多斯没能完全降临。阿卡姆的树林安静下来。',
            result: 'win',
            flags: { ritualBroken: true },
            trauma: { mental: 2 },
            xpBonus: 5
          },
          R2: {
            label: '击败乌默尔多斯',
            text: '你把乌默尔多斯打回地底。树林里只剩下被踩碎的仪式石。',
            result: 'win',
            flags: { umordhothDefeated: true },
            trauma: { physical: 2, mental: 2 },
            xpBonus: 10
          },
          R3: {
            label: '把丽塔交给它',
            text: '你把丽塔·钱德勒推向巨影，换来了其他人的生路。',
            result: 'win',
            flags: { litaSacrificed: true },
            trauma: { physical: 2, mental: 2 },
            madnessWeakness: true,
            apply(state) {
              state.storyAssets = (state.storyAssets || []).filter((a) => !a || a.key !== 'lita');
            }
          }
        },
        winText: '乌默尔多斯沉回地底。你把最后一块仪式石砸碎，林中的低语终于停了。',
        loseText: '泥水漫过主道路，乌默尔多斯在阿卡姆的街道上站了起来。',
        resignText: '你从主道路撤出了密林。仪式还在继续，阿卡姆的夜晚更冷了。',
        winBig: '地底沉寂'
      }
    }
  });

  E.registerEncounterEffect('om_hunting_shadow', function (state, card, rng, inv) {
    const canClue = (Number(inv.clues) || 0) > 0;
    state.pendingChoice = {
      id: 'om-hunting-shadow', inv: inv.id, invName: inv.name,
      title: card.name || '追猎鬼影',
      text: '险境。你必须选择：花 1 线索，或受 2 伤害。',
      data: {},
      options: (canClue ? [{ key: 'clue', label: '花 1 线索' }] : []).concat([{ key: 'damage', label: '受 2 伤害' }])
    };
  });

  E.registerEncounterEffect('om_crypt_chill', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'will', 4, rng || Math.random, { inv: inv }, function (success) {
      if (success) {
        state.logs.push(card.name + '：意志检定成功，地窖寒风没有造成影响。');
        return { ok: true, state: state };
      }
      const assets = (inv.assetInstances || []).filter((a) => a && !a.story);
      if (!assets.length) {
        E.helpers.takeDamage(state, inv, 2);
        state.logs.push(card.name + '：没有可弃掉的支援，受到 2 点伤害。');
        return { ok: true, state: state };
      }
      state.pendingChoice = {
        id: 'om-crypt-chill', inv: inv.id, invName: inv.name,
        title: card.name || '地窖寒风',
        text: '意志检定失败。选择并弃掉 1 个自己控制的支援。',
        data: { assetIds: assets.map((a) => String(a.id)) },
        options: assets.map((a, i) => ({
          key: 'asset:' + i,
          label: (E.CARDS[a.id] || {}).name || a.name || a.id
        }))
      };
      return { ok: true, state: state };
    });
  });

  E.registerEncounterEffect('om_obscuring_fog', function (state, card, rng, inv) {
    state.flags = state.flags || {};
    const locId = inv.location;
    const loc = state.locations[locId];
    if (!loc) return;
    state.attachments = state.attachments || [];
    if (state.attachments.some((a) => a && a.cardId === '01168' && String(a.targetId) === String(locId))) {
      state.logs.push(card.name + '：' + loc.name + ' 已经有朦胧之雾，不能再次附属。');
      return;
    }
    state.attachments.push({
      id: 'omfog' + (state.flags.omFogSeq = (Number(state.flags.omFogSeq) || 0) + 1),
      cardId: '01168', name: '朦胧之雾', targetType: 'location', targetId: locId, ownerId: inv.id
    });
    state.logs.push(card.name + ' 附属到' + loc.name + '，该地点隐蔽 +2。');
  });

  E.registerEncounterEffect('om_wings_of_darkness', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'agi', 4, rng || Math.random, { inv: inv }, function (success) {
      if (success) {
        state.logs.push(card.name + '：敏捷检定成功，你挣脱了夜魇。');
        return { ok: true, state: state };
      }
      E.helpers.takeHorror(state, inv, 1);
      if (state.phase === 'ended') return { ok: true, state: state };
      E.helpers.takeDamage(state, inv, 1);
      if (state.phase === 'ended') return { ok: true, state: state };
      (state.enemies || []).forEach((e) => {
        if (!e || e.key === 'omNightgaunt' || e.health <= 0) return;
        e.engaged = false;
        e.engagedWith = (e.engagedWith || []).filter((id) => String(id) !== String(inv.id));
      });
      inv.engagedWith = (inv.engagedWith || []).filter((id) => {
        const e = (state.enemies || []).find((x) => String(x.id) === String(id));
        return e && e.key === 'omNightgaunt';
      });
      const central = E.helpers.nearestLocationWithTrait(state, inv.location, '中心');
      if (central) {
        E.helpers.moveInvestigator(state, inv, central, { via: 'effect' });
        state.logs.push(card.name + '：与所有非夜魇敌人解除交战，并移动到' + state.locations[central].name + '。');
      }
      return { ok: true, state: state };
    });
  });

  E.registerEncounterEffect('om_spawn_any_empty', function (state, card, rng, inv) {
    const key = card.enemyKey || card.enemy || card.key;
    const empty = Object.keys(state.locations).filter((id) => {
      const l = state.locations[id];
      return l && l.inPlay !== false
        && !(state.enemies || []).some((e) => e && e.health > 0 && String(e.location) === String(id))
        && !(state.players || []).some((p) => !p.defeated && String(p.location) === String(id));
    });
    if (!empty.length) {
      state.logs.push(card.name + '：没有空地点，无法生成。');
      return;
    }
    state.pendingChoice = {
      id: 'om-spawn-empty', inv: inv.id, invName: inv.name,
      title: card.name + ' · 选择空地点',
      text: '生成 - 任意空地点。请选择一个没有敌人和调查员的地点。',
      data: { enemyKey: key },
      options: empty.map((id) => ({ key: id, label: state.locations[id].name }))
    };
  });

  E.registerEncounterEffect('om_mysterious_chanting_1to1', function (state, card, rng, inv) {
    const nearest = nearestEnemy(state, inv.location, (e) => e.cultist);
    if (nearest) {
      nearest.doom = (Number(nearest.doom) || 0) + 2;
      state.logs.push(card.name + '：' + nearest.name + ' 获得 2 点毁灭（' + nearest.doom + '）。');
      return;
    }
    let found = null;
    for (const pile of ['deck', 'discard']) {
      const list = state.encounter && state.encounter[pile];
      if (!Array.isArray(list)) continue;
      const idx = list.findIndex((c) => {
        const key = c && (c.enemy || c.key);
        return key && E.ENEMIES[key] && E.ENEMIES[key].cultist;
      });
      if (idx >= 0) { found = list.splice(idx, 1)[0]; break; }
    }
    if (found) {
      E.helpers.resolveEncounterCard(state, found, rng || Math.random, inv);
      state.logs.push(card.name + '：从遭遇牌库/弃牌堆检索并抽取 1 个异教徒敌人。');
    } else {
      state.logs.push(card.name + '：遭遇牌库和弃牌堆里没有异教徒敌人。');
    }
    state.encounter.deck = shuffleList(state.encounter.deck, rng || Math.random);
    state.logs.push(card.name + '：遭遇牌库已混洗。');
  });

  E.registerEncounterEffect('om_locked_door', function (state, card, rng, inv) {
    state.flags = state.flags || {};
    const candidates = Object.keys(state.locations).filter((id) => {
      const l = state.locations[id];
      return l && l.inPlay !== false && !(state.attachments || []).some((a) => a && a.cardId === '01174'
        && a.targetType === 'location' && String(a.targetId) === String(id));
    }).sort((a, b) => (Number(state.locations[b].clues) || 0) - (Number(state.locations[a].clues) || 0));
    const best = candidates[0];
    if (!best) {
      state.logs.push(card.name + '：没有可附属的地点。');
      return;
    }
    const l = state.locations[best];
    state.attachments = state.attachments || [];
    state.attachments.push({
      id: 'omdoor' + (state.flags.omDoorSeq = (Number(state.flags.omDoorSeq) || 0) + 1),
      cardId: '01174', name: '上锁的门', targetType: 'location', targetId: best, ownerId: inv.id
    });
    l.noInvestigate = true;
    l.lockedDoor = true;
    state.logs.push(card.name + ' 附属到' + l.name + '（当前线索最多且没有上锁的门）；该地点不能被调查。');
  });

  E.registerEncounterEffect('od_umordhoths_wrath', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'will', 5, rng || Math.random, { inv: inv }, function (ok) {
      if (ok) {
        state.logs.push(card.name + '：意志检定成功。');
        return;
      }
      const by = Math.max(1, Number(state.lastTest && state.lastTest.by) || 1);
      state.pendingChoice = {
        id: 'od-wrath', inv: inv.id, invName: inv.name,
        title: card.name || '乌默尔多斯的愤怒',
        text: '意志检定失败 ' + by + ' 点。每低于难度 1 点，选择弃 1 张手牌，或受到 1 点伤害和 1 点恐惧。',
        data: { remaining: by },
        options: (inv.hand || []).map(function (id, i) {
          return { key: 'card:' + i, label: '弃掉「' + ((E.CARDS[id] || {}).name || id) + '」' };
        }).concat([{ key: 'hurt', label: '受到 1 点伤害和 1 点恐惧' }])
      };
      return { ok: true, state: state };
    });
  });

  E.registerEncounterEffect('od_frozen_fear', function (state, card, rng, inv) {
    if (attachDevourerCard(state, inv, '01164', '呆若木鸡')) {
      state.logs.push(card.name + ' 附属到' + inv.name + '的威胁区域；每轮第一次移动、攻击或躲避须额外支付 1 个行动。');
    } else {
      state.logs.push(card.name + '：你已经有一张呆若木鸡在威胁区域。');
    }
  });

  E.registerEncounterEffect('od_unearthly_sound', function (state, card, rng, inv) {
    if (attachDevourerCard(state, inv, '01165', '刺耳之声')) {
      state.logs.push(card.name + ' 附属到' + inv.name + '的威胁区域；不能打出支援或事件，轮末弃掉。');
    } else {
      state.logs.push(card.name + '：你已经有一张刺耳之声在威胁区域。');
    }
  });

})();



