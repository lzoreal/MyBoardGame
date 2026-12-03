/* 诡镇奇谈 · TDE 06206《月之暗面 / Dark Side of the Moon》
 * 官方 2-B 章：月面潜行 -> 月核 -> 白船。
 * 与 06039 / 06063 / 06119 / 06168 共用 oa_ 官方剧本注册表。
 */
(function () {
  const E = window.ArkhamEngine;
  if (!E) return;
  const FACTS = (window.ArkhamTdeCards || {}).cards || {};
  const ALL_LOCS = ['06214', '06215', '06216', '06217', '06218', '06219', '06220', '06221', '06222', '06223'];
  const SURFACE = ['06215', '06216', '06217', '06218'];
  const CAVES = ['06219', '06220', '06221'];

  function at(state, id) { return state.locations[id]; }
  function living(state) { return (state.players || []).filter((p) => !p.defeated && !p.resigned); }
  function allAlive(state) { return (state.players || []).filter((p) => !p.defeated); }
  function pc(state) { return (state.players || []).length; }
  function log(state, text) { E.helpers.log(state, text); }
  function factName(id, fallback) { return (FACTS[id] && FACTS[id].name) || fallback || id; }
  function alarmOf(inv) { return Math.max(0, Number(inv && inv.alarmLevel) || 0); }
  function maxAlarm(state) { return Math.max(0, ...living(state).map(alarmOf)); }
  function place(state, id, revealed) {
    const l = at(state, id);
    if (!l) return;
    l.inPlay = true;
    l.revealed = revealed !== false;
    l.clues = Number(l.baseClues || 0);
    l.resources = 0;
  }
  function storyAsset(state, key) { return (state.storyAssets || []).find((s) => s.key === key); }
  function addStory(state, spec) {
    state.storyAssets = state.storyAssets || [];
    if (state.storyAssets.some((a) => a.key === spec.key)) return;
    state.storyAssets.push(Object.assign({ location: 'setAside', exhausted: false }, spec));
  }
  function spawn(state, key, loc, n) {
    for (let i = 0; i < (n || 1); i++) {
      const e = E.helpers.spawnEnemy(state, key, loc);
      if (e) log(state, e.name + '出现在' + (at(state, loc) ? at(state, loc).name : loc) + '。');
    }
  }
  function damage(state, inv, n, why) {
    if (!inv || inv.defeated || !n) return;
    E.helpers.takeDamage(state, inv, n);
    log(state, inv.name + (why || '') + '受到 ' + n + ' 点伤害。');
  }
  function horror(state, inv, n, why) {
    if (!inv || inv.defeated || !n) return;
    E.helpers.takeHorror(state, inv, n);
    log(state, inv.name + (why || '') + '受到 ' + n + ' 点恐惧。');
  }
  function discardOne(inv) {
    if (!inv || !inv.hand || !inv.hand.length) return null;
    const id = inv.hand.shift();
    inv.discard = inv.discard || [];
    inv.discard.push(id);
    return id;
  }
  function offerVirgil(state, inv) {
    const v = storyAsset(state, 's06224');
    if (!v || v.controller !== inv.id || state.pendingChoice) return;
    v.reactionPending = true;
    state.pendingChoice = {
      id: 'oa_06206-virgil', inv: inv.id, invName: inv.name,
      q: '维吉尔·格雷的反应：警报等级提高后，选择一项。',
      options: [
        { key: 'draw', label: '抽取 1 张卡牌', detail: '然后若有多位调查员，交出维吉尔的控制权' },
        { key: 'resource', label: '获得 1 个资源', detail: '然后若有多位调查员，交出维吉尔的控制权' },
        { key: 'heal', label: '治愈维吉尔的 1 点恐惧', detail: '然后若有多位调查员，交出维吉尔的控制权' },
        { key: 'skip', label: '不触发反应', detail: '保留维吉尔的控制权' }
      ]
    };
  }
  function raiseAlarm(state, invs, why) {
    const list = (Array.isArray(invs) ? invs : [invs]).filter(Boolean);
    list.forEach((inv) => {
      if (!inv || inv.defeated) return;
      inv.alarmLevel = alarmOf(inv) + 1;
      log(state, inv.name + '的警报等级提高到 ' + inv.alarmLevel + '。' + (why ? '（' + why + '）' : ''));
      offerVirgil(state, inv);
    });
  }
  function lowerAlarm(state, inv, n, why) {
    if (!inv || inv.defeated) return;
    const amount = Math.min(alarmOf(inv), Math.max(0, Number(n) || 0));
    if (!amount) return;
    inv.alarmLevel = alarmOf(inv) - amount;
    log(state, inv.name + '的警报等级降低到 ' + inv.alarmLevel + '。' + (why ? '（' + why + '）' : ''));
  }
  function depth(state) { return Math.max(0, Number(at(state, '06220') && at(state, '06220').resources) || 0); }
  function doomInPlay(state) {
    let n = Math.max(0, Number(state.agenda && state.agenda.doom) || 0);
    (state.enemies || []).forEach((e) => { n += Math.max(0, Number(e.doom) || 0); });
    (state.storyAssets || []).forEach((a) => { n += Math.max(0, Number(a.doom) || 0); });
    return n;
  }
  function falseAwakeningDoom(state) { return Math.max(0, Number(state.flags.tdeFalseAwakeningDoom) || 0); }
  function addThreat(state, inv, key, name, extra) {    if (!inv) return null;
    inv.threats = inv.threats || [];
    const t = Object.assign({
      id: state.nextThreatId = (state.nextThreatId || 100) + 1,
      key: key, cardId: key, name: name, permanent: false
    }, extra || {});
    inv.threats.push(t);
    return t;
  }
  function noOutcome(state) {
    if (state.pendingResolution) return;
    state.flags.tdeRandolphSurvived = false;
    state.pendingResolution = {
      id: 'oa_06206-no-outcome', title: '被带往寒冷荒原',
      text: '你们没能登上白船。月兽把你们拖向月球边缘的寒冷荒原，伦道夫·卡特没能撑过这趟旅程。',
      choices: ['R0']
    };
    log(state, '本场没有达成解决，进入 R0。');
  }
  function shuffleDeck(deck) {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = deck[i]; deck[i] = deck[j]; deck[j] = t;
    }
  }
  function encounterCard(key, name, text, effect) {
    return { key: key, name: name || factName(key, key), text: text || (FACTS[key] && FACTS[key].text) || '', effect: effect || 'tde06206Encounter' };
  }
  function initialDeck() {
    const d = [];
    const add = (key, n, name) => { for (let i = 0; i < n; i++) d.push(encounterCard(key, name)); };
    add('e06226', 1, '月蜥');
    add('e06227', 2, '月之拜亚基');
    add('e06228', 3, '土星猫');
    add('e06229', 2, '月兽');
    add('closeWatch', 3, '严密监视');
    add('forcedHiding', 3, '被迫藏身');
    add('lunarPatrol', 2, '月球巡逻');
    add('dreamersCurse', 2, '入梦者诅咒');
    add('somniphobia', 2, '睡眠恐惧');
    add('deeperSlumber', 2, '沉眠不醒');
    add('huntedCorsairs', 2, '海盗追猎');
    add('e06105', 2, '冷原海盗');
    add('ancientEvils', 3, '远古邪恶');
    return d;
  }

  const ENEMY_DEFS = {
    e06226: {
      name: '月蜥', card: '06226', cardId: '06226',
      fight: -2, evade: -2, health: 4, damage: 2, horror: 2,
      traits: '怪物. 精英', text: '猎手。月蜥只能进入洞穴地点。与调查员交战时，X 为该调查员的警报等级；否则 X 为 5。',
      hunter: true, onlyTraits: ['洞穴']
    },
    e06227: {
      name: '月之拜亚基', card: '06227', cardId: '06227',
      fight: 3, evade: 3, health: 3, damage: 3, horror: 1,
      traits: '怪物. 拜亚基', text: '生成 - 最近的月面地点。猎物 - 警报等级最高（至少为 3）。警戒。猎手。移动或交战时忽略警报等级小于等于 2 的调查员。',
      hunter: true, alert: true, spawnNearestTrait: '月面', preyMaxAlarm: true, preyMinAlarm: 3, ignoreAlarmBelow: 2
    },
    e06228: {
      name: '土星猫', card: '06228', cardId: '06228',
      fight: 2, evade: 2, health: 2, damage: 1, horror: 0,
      traits: '生物. 怪物', text: '猎手。蜂拥 X。X 为你的警报等级。头领移动或被躲避后，弃掉其 1 张蜂拥卡牌。',
      hunter: true, swarm: true
    },
    e06229: {
      name: '月兽', card: '06229', cardId: '06229',
      fight: 5, evade: 1, health: 5, damage: 1, horror: 1,
      traits: '怪物. 仆从', text: '反击。入场后：每位调查员的警报等级提高 1 级。击败后：每位调查员的警报等级降低 1 级。',
      retaliate: true
    },
    e06105: {
      name: '冷原海盗', card: '06105', cardId: '06105',
      fight: 2, evade: 5, health: 4, damage: 1, horror: 1,
      traits: '人形. 海盗', text: '生成 - 最近的城市或月面地点。警戒。通过警戒攻击后，本阶段躲避值 -3。',
      alert: true, spawnNearestTrait: '月面'
    }
  };
  E.registerContent({ enemies: ENEMY_DEFS });

  const sc = E.defineScenario({
    key: 'oa_06206',
    scenarioId: '06206',
    name: '月之暗面',
    englishName: 'Dark Side of the Moon',
    campaign: 'The Dream-Eaters · 官方剧本',
    chapter: '第4章 · 月之暗面',
    order: 5,
    start: '06218',
    startLabel: '走进月之森林',
    xp: 4,
    campaignFlags: ['tdeForcedIntoTemple', 'tdeCaptured', 'tdeCapturedIds', 'tdeRandolphCaptured'],
    intro: '这里是月球背向地球的一面。没有风，没有声音，只有月兽的城市、漆黑的月核和无声巡行的帆船。你们必须保持安静，找到维吉尔·格雷，然后想办法离开这颗卫星。',
    map: [
      '06215 > 06217,06216',
      '06216 > 06215,06218,06219',
      '06217 > 06218,06215',
      '06218 > 06216,06217,06219',
      '06219 > 06218,06216,06220',
      '06220 > 06219,06221',
      '06221 > 06220,06222',
      '06222 > 06221,06223',
      '06223 > 06222'
    ].join('\n'),
    locations: {
      '06214': { x: 86, y: 12 },
      '06215': { x: 50, y: 8 },
      '06216': { x: 50, y: 27 },
      '06217': { x: 50, y: 46 },
      '06218': { x: 50, y: 65 },
      '06219': { x: 14, y: 78 },
      '06220': { x: 14, y: 61 },
      '06221': { x: 14, y: 44 },
      '06222': { x: 14, y: 27 },
      '06223': { x: 14, y: 10 }
    },
    agenda: [
      { id: '06207', name: '无声暗涌', doom: 5, cardId: '06207' },
      { id: '06208', name: '警报响起', doom: 5, cardId: '06208' },
      { id: '06209', name: '它们是冲着你来的！', doom: 4, cardId: '06209', loop: true, loopDoom: 2 }
    ],
    act: [
      { id: '06210', name: '月兽腹地', cardId: '06210', clues: 3, groupClues: true, groupAt: '06215' },
      { id: '06211', name: '月上探索', cardId: '06211', clues: 1, groupClues: true, groupAt: '06217' },
      {
        id: '06212', name: '月之核心', cardId: '06212', clues: 0,
        autoAdvance: { custom: (state) => living(state).length > 0
          && living(state).every((p) => p.location === '06220')
          && (Number(at(state, '06220').clues) || 0) <= 0 }
      },
      { id: '06213', name: '意外救援', cardId: '06213', clues: 0, resolution: 'R1', requiresFlag: 'tdeMoonShipReady', requiresText: '必须先在白船说服船长启航。' }
    ],
    resolutions: {
      R0: {
        result: 'lose', title: '被带往寒冷荒原',
        text: '你们没能登上白船。月兽把你们拖向寒冷荒原，伦道夫·卡特没能活下来。',
        flags: { tdeRandolphSurvived: false, tdeEvidenceOfKadath: 0 }
      },
      R1: {
        result: 'win', title: '白船启航',
        text: '白船载着你们离开月球。伦道夫·卡特活了下来，你们还带回了卡达斯的证据。',
        flags: { tdeRandolphSurvived: true, tdeEvidenceOfKadath: 3 }
      }
    },
    canResign: false,
    winText: '白船驶入虚空，月球在你们身后缩小。'
  });

  sc.encounters = (sc.encounters || []).concat([
    { key: 'closeWatch', id: '06230', cardId: '06230', name: '严密监视', type: 'treachery', effect: 'tde06206Encounter', attach: 'investigator' },
    { key: 'forcedHiding', id: '06231', cardId: '06231', name: '被迫藏身', type: 'treachery', effect: 'tde06206Encounter' },
    { key: 'lunarPatrol', id: '06232', cardId: '06232', name: '月球巡逻', type: 'treachery', effect: 'tde06206Encounter', attach: 'location' },
    { key: 'falseAwakening', id: '06233', cardId: '06233', name: '梦中苏醒', type: 'treachery', effect: 'tdeFalseAwakening', doom: 1 }
  ]);
  sc.setup = (sc.setup || []).concat([
    { op: 'log', text: '开局：梦中苏醒放在密谋旁并放 1 毁灭；全员警报等级 1，从月之森林开始；月兽帆船按被俘情况决定是否入场。' }
  ]);

  function wrapHook(name, fn) {
    const base = sc.hooks[name];
    sc.hooks[name] = function (state, payload, a, b) {
      if (base) base(state, payload, a, b);
      if (!state || state.phase === 'ended') return undefined;
      return fn(state, payload || {}, a, b);
    };
  }

  wrapHook('setup', (state) => {
    state.flags.tdeCaptured = !!state.flags.tdeCaptured;
    state.flags.tdeCapturedIds = state.flags.tdeCapturedIds || [];
    state.flags.tdeFalseAwakening = true;
    state.flags.tdeFalseAwakeningDoom = 1;
    state.flags.tdeCorsairsHunter = false;
    state.flags.tdeCraterHide = false;
    state.flags.tdeTempleHide = false;
    state.flags.tdeForestHide = false;
    state.flags.tdeForestFastRound = 0;
    state.flags.tdeLightHideRound = 0;
    state.flags.tdeCraterFound = false;
    state.flags.tdeRandolphSurvived = false;
    state.enemies = [];
    state.encounter = { deck: initialDeck(), discard: [] };
    state.victoryDisplay = state.victoryDisplay || [];
    state.storyAssets = [];
    state.actDefs = (sc.act || []).map((d) => Object.assign({}, d));
    Object.keys(state.locations || {}).forEach((id) => {
      const l = state.locations[id];
      if (!l) return;
      l.baseClues = Number(l.clues) || 0;
      l.clues = l.baseClues;
      l.inPlay = false;
      l.revealed = false;
      l.resources = 0;
      l.tempShroudDown = 0;
      l.storyDone = false;
    });
    SURFACE.forEach((id) => place(state, id, true));
    if (at(state, '06219')) at(state, '06219').name = '月下洞穴（暗面）';
    if (at(state, '06221')) at(state, '06221').name = '月下洞穴（亮面）';
    if (at(state, '06220')) at(state, '06220').noNonInvestigateClues = true;
    at(state, '06214').baseClues = 1;
    at(state, '06214').noCardMove = true;
    addStory(state, {
      key: 's06224', name: '维吉尔·格雷', cardId: '06224', location: 'setAside',
      subname: '文思涌泉', controller: null, type: 'asset', health: 1, maxHealth: 1, sanity: 3, maxSanity: 3,
      removeWhenDown: true
    });
    addStory(state, {
      key: 's06225', name: '船长', cardId: '06225', location: 'setAside',
      subname: '幻梦境的领航员', controller: null, actionLabel: '谈判：说服船长启航', actionCost: 1
    });
    addStory(state, {
      key: 's06233', name: '梦中苏醒', cardId: '06233', location: 'anywhere', global: true,
      subname: '密谋旁', controller: null, actionLabel: '处理梦中苏醒', actionCost: 1
    });
    const captured = (state.flags.tdeCapturedIds || []).filter((id) => state.players.some((p) => p.id === id));
    if (state.flags.tdeCaptured || captured.length) {
      place(state, '06214', true);
      at(state, '06214').clues = 2;
      (captured.length ? captured : state.players.map((p) => p.id)).forEach((id) => {
        const p = state.players.find((x) => x.id === id);
        if (p) { p.location = '06214'; p.engaged = false; p.engagedWith = []; }
      });
    }
    living(state).forEach((p) => {
      p.alarmLevel = 1;
      if (!p.location || p.location === '06218') p.location = '06218';
    });
    if (state.inv && state.inv.defeated) state.inv = living(state)[0] || state.players[0];
  });

  wrapHook('enterLocation', (state, payload) => {
    const l = payload.location;
    if (!l) return;
    if (l.id === '06220' && !payload.wasRevealed) {
      l.resources = 3 + 3 * Math.max(1, living(state).length);
      log(state, '黑暗月核揭示：放置 ' + l.resources + ' 个深度标记。');
    }
    if (l.id === '06223' && !payload.wasRevealed) {
      const cap = storyAsset(state, 's06225');
      if (cap) { cap.location = '06223'; cap.controller = null; }
      log(state, '白船揭示：船长在甲板上等着你们。');
    }
  });

  wrapHook('moveAllowed', (state, inv, from, to) => {
    if (!to) return true;
    if (to.id === '06220' && (Number(at(state, '06219').clues) || 0) > 0) {
      log(state, '月下洞穴（暗面）上还有线索，不能进入黑暗月核。');
      return false;
    }
    if (to.id === '06222' && (Number(at(state, '06221').clues) || 0) > 0) {
      log(state, '月下洞穴（亮面）上还有线索，不能进入月之亮面。');
      return false;
    }
    if (to.id === '06223' && inv && alarmOf(inv) >= 5) {
      log(state, inv.name + '的警报等级达到 5，白船不允许他登船。');
      return false;
    }
    return true;
  });

  wrapHook('leaveLocation', (state, payload) => {
    const from = payload.from;
    const inv = payload.inv;
    if (from && from.lunarPatrol && inv) raiseAlarm(state, inv, '月球巡逻');
  });

  wrapHook('investigate', (state, payload) => {
    const inv = payload.inv;
    const l = payload.location;
    if (!inv || !l) return;
    if (!payload.success) {
      if (l.id === '06219' || l.id === '06221') {
        l.tempShroudDown = 2;
        l.tempShroudDownInv = inv.id;
        log(state, l.name + '调查失败：隐藏值 -2，直到本回合结束。');
      }
      return;
    }
    if (l.id === '06216') inv.tdeCraterFound = true;
  });

  wrapHook('clueGained', (state, payload) => {
    if (!payload.inv || !payload.location) return;
    if (payload.location.id === '06216') payload.inv.tdeCraterFound = true;
    if (payload.location.id !== '06217' || !payload.amount) return;
    if (state.pendingChoice) return;
    state.pendingChoice = {
      id: 'oa_06206-temple', inv: payload.inv.id, invName: payload.inv.name,
      q: '发现月蜥神庙的线索：受到 ' + payload.amount + ' 点恐惧，或弃掉 ' + payload.amount + ' 张手牌。',
      options: [
        { key: 'horror', label: '受到恐惧', detail: '按发现数量受到恐惧' },
        { key: 'discard', label: '弃掉手牌', detail: '按发现数量弃牌' }
      ],
      data: { amount: payload.amount }
    };
  });

  wrapHook('playerTurnEnd', (state, payload) => {
    const inv = payload.inv;
    if (inv && inv.location === '06216' && inv.tdeCraterFound) {
      E.helpers.runTestThen(state, 'will', 3, Math.random, { inv: inv }, (ok) => {
        if (!ok) raiseAlarm(state, inv, '漆黑深坑');
      });
    }
    if (inv) inv.tdeCraterFound = false;
    Object.keys(state.locations || {}).forEach((id) => {
      const l = state.locations[id];
      if (l.tempShroudDownInv && inv && l.tempShroudDownInv === inv.id) {
        l.tempShroudDown = 0;
        l.tempShroudDownInv = null;
      }
    });
  });

  wrapHook('roundEnd', (state) => {
    const city = at(state, '06215');
    if (city && city.inPlay) {
      living(state).filter((p) => p.location === '06215').forEach((p) => {
        E.helpers.runTestThen(state, 'agi', 2, Math.random, { inv: p }, (ok) => {
if (!ok) raiseAlarm(state, p, '月兽之城');
      
});});
    }
    state.flags.tdeCraterFound = false;
    Object.keys(state.locations || {}).forEach((id) => { state.locations[id].tempShroudDown = 0; state.locations[id].tempShroudDownInv = null; });
    const galley = at(state, '06214');
    if (galley && galley.inPlay && doomInPlay(state) >= 3) flipGalley(state);
    if (at(state, '06222').inPlay) {
      const l = at(state, '06222');
      if (Number(l.clues) > 0) log(state, '月之亮面的线索仍在，月兽不会停止搜索。');
    }
  });

  function flipGalley(state) {
    const galley = at(state, '06214');
    if (!galley || !galley.inPlay) return;
    const here = living(state).filter((p) => p.location === '06214');
    (state.enemies || []).forEach((e) => {
      if (e.location === '06214') {
        e.health = 0;
        e.engaged = false;
        e.engagedWith = [];
      }
    });
    if ((Number(galley.clues) || 0) <= 0) {
      here.forEach((p) => { p.location = '06218'; p.engaged = false; p.engagedWith = []; });
      log(state, '月兽帆船翻面：下船。调查员们跳进救生艇，抵达月之森林。');
    } else {
      here.forEach((p) => { p.location = '06215'; p.engaged = false; p.engagedWith = []; raiseAlarm(state, p, '帆船靠岸'); });
      log(state, '月兽帆船翻面：调查员们被带进月兽之城。');
    }
    galley.inPlay = false;
    galley.revealed = false;
    state.locations['06214'].removed = true;
  }

  function attachCorsairsAction(state) {
    const defs = state.actDefs || sc.act || [];
    const def = defs[state.act.stage - 1];
    if (!def) return;
    def.action = {
      label: '智取海盗 / 潜行避开（智力 4 / 敏捷 4）', cost: 1,
      can: () => (state.flags.tdeCorsairsHunter ? null : '当前密谋没有海盗追猎。'),
      use: (st, who) => {
        const actor = who || state.inv;
        const stat = E.helpers.totalStat(st, actor, 'agi') >= E.helpers.totalStat(st, actor, 'int') ? 'agi' : 'int';
        E.helpers.runTestThen(st, stat, 4, Math.random, { inv: actor }, (ok) => {
if (ok) {
          state.flags.tdeCorsairsHunter = false;
          if (state.act) state.act.corsairsHunter = false;
          delete def.action;
          log(st, actor.name + '摆脱了海盗的追猎。');
          return { text: '海盗追猎被弃掉。' };
        }
        log(st, actor.name + '没能摆脱海盗。');
        return { text: '检定失败。' };
      
});}
    };
  }

  wrapHook('agendaAdvanced', (state, payload) => {
    if (payload.stage === 2) {
      state.encounter.deck = (state.encounter.deck || []).concat(state.encounter.discard || []);
      state.encounter.discard = [];
      shuffleDeck(state.encounter.deck);
      living(state).forEach((p) => raiseAlarm(state, p, '警报响起'));
    }
    if (payload.stage === 3 && !payload.loop) {
      state.encounter.deck = (state.encounter.deck || []).concat(state.encounter.discard || []);
      state.encounter.discard = [];
      shuffleDeck(state.encounter.deck);
      living(state).forEach((p) => raiseAlarm(state, p, '警报响起'));
      if (state.flags.tdeForcedIntoTemple) {
        const lead = living(state)[0];
        if (lead) {
          let cat = null;
          [state.encounter.deck, state.encounter.discard].forEach((pile) => {
            if (cat || !pile) return;
            const ix = pile.findIndex((c) => c.key === 'e06228');
            if (ix >= 0) cat = pile.splice(ix, 1)[0];
          });
          if (cat) spawn(state, 'e06228', lead.location, 1);
        }
      }
      log(state, '警报响起：遭遇弃牌堆混回牌库，所有调查员警报 +1。');
    }
    if (payload.loop) {
      living(state).forEach((p) => {
        raiseAlarm(state, p, '它们是冲着你来的');
        horror(state, p, Math.ceil(alarmOf(p) / 2), '它们是冲着你来的，');
      });
      state.agenda.doom = 2;
      log(state, '密谋重置到第 3 幕，并放置 2 个毁灭标记。');
    }
  });

  wrapHook('actAdvanced', (state, payload) => {
    (state.actDefs || []).forEach((d) => { delete d.action; });
    if (state.flags.tdeCorsairsHunter) {
      living(state).forEach((p) => damage(state, p, 2, '海盗追猎，'));
      state.flags.tdeCorsairsHunter = false;
      const cur = state.act;
      if (cur) cur.corsairsHunter = false;
    }
    if (payload.stage === 2) {
      const v = storyAsset(state, 's06224');
      if (v) {
        const pick = living(state).find((p) => p.location === '06215') || living(state)[0];
        v.controller = pick ? pick.id : null;
        v.location = pick ? pick.location : '06215';
        log(state, (pick ? pick.name : '调查员') + '控制了维吉尔·格雷。');
      }
      if (state.flags.tdeRandolphCaptured) {
        const owner = living(state).find((p) => p.saveRandolph) || living(state)[0];
        if (owner) { owner.hand = owner.hand || []; owner.hand.push('06079'); }
      }
    }
    if (payload.stage === 3) {
      place(state, '06219', true);
      place(state, '06220', true);
      spawn(state, 'e06226', '06220', 1);
      if (state.enemies.length && state.enemies[state.enemies.length - 1].cardId === '06226') {
        state.enemies[state.enemies.length - 1].exhausted = true;
      }
      at(state, '06220').resources = 3 + 3 * Math.max(1, living(state).length);
      state.encounter.deck = (state.encounter.deck || []).concat(state.encounter.discard || []);
      state.encounter.discard = [];
      shuffleDeck(state.encounter.deck);
      log(state, '月上探索：月下洞穴（暗面）与黑暗月核入场，月蜥在黑暗月核横置生成。');
    }
    if (payload.stage === 4) {
      place(state, '06221', true);
      place(state, '06222', true);
      place(state, '06223', true);
      const cap = storyAsset(state, 's06225');
      if (cap) { cap.location = '06223'; cap.controller = null; }
      log(state, '月之核心：月下洞穴（亮面）、月之亮面与白船入场。');
    }
  });

  wrapHook('enemySpawned', (state, payload) => {
    const e = payload.enemy;
    if (!e) return;
    if (e.cardId === '06229') living(state).forEach((p) => raiseAlarm(state, p, '月兽入场'));
    if (e.cardId !== '06228' || e.isSwarmCard || state.flags.tdeSwarmSpawning) return;
    // 蜂拥 X：将调查员牌库顶 X 张牌面朝下置于头领下方作为蜂拥卡。
    const owner = state.inv && state.inv.deck ? state.inv : (state.players || []).find((p) => p.alive !== false);
    if (!owner) return;
    const x = state.phase === 'investigation' ? alarmOf(owner) : maxAlarm(state);
    e.swarmCards = [];
    e.swarmOwner = owner.id;
    state.flags.tdeSwarmSpawning = true;
    for (let i = 0; i < x; i++) {
      const card = owner.deck && owner.deck.length ? owner.deck.shift() : null;
      const c = E.helpers.spawnEnemy(state, 'e06228', e.location);
      if (!c) break;
      c.isSwarmCard = true;
      c.swarmHostId = e.id;
      c.swarmOwner = owner.id;
      c.swarmCardId = card ? card.id : null;
      c.name = '土星猫（蜂拥）';
      c.swarm = false;
      c.health = 2;
      c.maxHealth = 2;
      e.swarmCards.push(c.id);
    }
    state.flags.tdeSwarmSpawning = false;
    e.cannotDefeat = e.swarmCards.length > 0;
    log(state, e.name + '以蜂拥 ' + e.swarmCards.length + ' 入场。');
  });

  function discardSwarm(state, host) {
    if (!host || !host.swarmCards || !host.swarmCards.length) return;
    const id = host.swarmCards.shift();
    const c = (state.enemies || []).find((x) => x.id === id);
    if (c) {
      const owner = (state.players || []).find((p) => p.id === c.swarmOwner);
      if (owner && owner.deck) owner.deck.push({ id: c.swarmCardId || 'unknown' });
      c.health = 0;
      c.engaged = false;
      c.location = 'setAside';
    }
    if (!host.swarmCards.length) host.cannotDefeat = false;
    log(state, host.name + '弃掉 1 张蜂拥卡牌（剩余 ' + host.swarmCards.length + '）。');
  }

  wrapHook('enemyMoved', (state, payload) => {
    const host = payload.enemy;
    if (!host || host.isSwarmCard || host.cardId !== '06228') return;
    if (!host.swarmCards || !host.swarmCards.length) return;
    discardSwarm(state, host);
    // 头领与剩余的蜂拥卡作为单一实体移动。
    host.swarmCards.forEach((id) => {
      const c = (state.enemies || []).find((x) => x.id === id);
      if (c) c.location = host.location;
    });
  });

  wrapHook('enemyEvaded', (state, payload) => {
    const host = payload.enemy;
    if (!host || host.isSwarmCard || host.cardId !== '06228') return;
    discardSwarm(state, host);
    host.swarmCards.forEach((id) => {
      const c = (state.enemies || []).find((x) => x.id === id);
      if (c) { c.exhausted = true; c.engaged = false; c.engagedWith = []; }
    });
  });

  wrapHook('enemyDefeated', (state, payload) => {
    const e = payload.enemy;
    if (e && e.isSwarmCard) {
      const owner = (state.players || []).find((p) => p.id === e.swarmOwner);
      if (owner && owner.deck) owner.deck.push({ id: e.swarmCardId || 'unknown' });
      const host = (state.enemies || []).find((x) => x.id === e.swarmHostId);
      if (host && host.swarmCards) {
        host.swarmCards = host.swarmCards.filter((id) => id !== e.id);
        if (!host.swarmCards.length) host.cannotDefeat = false;
        log(state, host.name + '的蜂拥卡牌被击败，剩余 ' + host.swarmCards.length + '。');
      }
      return;
    }
    if (e && e.cardId === '06229') living(state).forEach((p) => lowerAlarm(state, p, 1, '月兽被击败'));
    if (!living(state).length) noOutcome(state);
  });

  wrapHook('investigatorDefeated', (state) => {
    if (!living(state).length) noOutcome(state);
  });

  // 剧本卡 06206 的混乱标记效果。
  sc.tokenModifier = (state, token, inv) => {
    if (token === 'skull') return -Math.ceil(alarmOf(inv) / 2);
    if (token === 'tablet') return -1;
    if (token === 'elder_thing') return 1;
    return 0;
  };
  sc.revealAnotherToken = (state, token) => token === 'cultist';

  wrapHook('testResolved', (state, payload) => {
    const inv = payload.inv;
    if (!inv) return;
    const last = state.lastTest || {};
    if (payload.token === 'cultist' && !payload.success) {
      const modSkill = (Number(last.base) || 0) + (Number(last.bonus) || 0) + (Number(last.commitBonus) || 0);
      if (alarmOf(inv) > modSkill) {
        log(state, inv.name + '检定失败，警报等级高于修正技能值：抽取 1 张遭遇牌。');
        E.helpers.drawEncounter(state, Math.random, inv);
      }
      return;
    }
    if (payload.token === 'tablet' && !payload.success) raiseAlarm(state, inv, '石板标记');
    if (payload.token === 'elder_thing' && payload.success && payload.evade) {
      const e = (state.enemies || []).find((x) => x.id === last.evadeEnemyId && x.health > 0);
      if (e) {
        E.helpers.damageEnemy(state, e, 2);
        log(state, '黑猫帮忙：对' + e.name + '造成 2 点伤害。');
      }
    }
  });

  wrapHook('choiceResolved', (state, payload) => {
    const inv = state.players.find((p) => p.id === payload.inv) || state.inv;
    if (payload.id === 'oa_06206-virgil') {
      const v = storyAsset(state, 's06224');
      if (v) {
        if (payload.choice === 'draw') E.helpers.drawCards(state, inv, 1);
        else if (payload.choice === 'resource') inv.resources = (Number(inv.resources) || 0) + 1;
        else if (payload.choice === 'heal') v.sanity = Math.min(v.maxSanity || 3, (Number(v.sanity) || 0) + 1);
        if (payload.choice !== 'skip' && living(state).length > 1) {
          const next = living(state).find((p) => p.id !== inv.id);
          if (next) {
            v.controller = next.id;
            v.location = next.location;
            log(state, '维吉尔·格雷的控制权交给了' + next.name + '。');
          }
        }
      }
      return;
    }
    if (payload.id === 'oa_06206-temple') {
      const n = Math.max(1, Number(payload.data && payload.data.amount) || 1);
      if (payload.choice === 'horror') horror(state, inv, n, '月蜥神庙，');
      else for (let i = 0; i < n; i++) discardOne(inv);
      return;
    }
    if (payload.id === 'oa_06206-close-watch') {
      if (payload.choice === 'alarm') raiseAlarm(state, inv, '严密监视');
      else if (payload.choice === 'asset') {
        const id = payload.data && payload.data.asset;
        if (id) {
          inv.assets = (inv.assets || []).filter((x) => x !== id);
          inv.discard = inv.discard || [];
          inv.discard.push(id);
          log(state, inv.name + '弃掉了' + ((E.CARDS[id] || {}).name || id) + '。');
        }
      }
    }
  });

  // 地点能力。
  sc.locationAbilityFor = (state, loc, inv) => {
    if (!loc) return null;
    if (loc.id === '06214') {
      return {
        label: '下船：翻面', cost: 0,
        can: () => (Number(loc.clues) > 0 ? '有线索时不能快速翻面。' : null),
        use: () => { flipGalley(state); return { text: '月兽帆船已翻面。' }; }
      };
    }
    if (loc.id === '06216') {
      return {
        label: '躲进漆黑深坑（智力 5）', cost: 1,
        can: () => (state.flags.tdeCraterHide ? '本场游戏已经成功躲藏过。' : null),
        use: () => {
          E.helpers.runTestThen(state, 'int', 5, Math.random, { inv: inv }, (ok) => {
if (ok) {
            state.flags.tdeCraterHide = true;
            lowerAlarm(state, inv, 1, '漆黑深坑');
            return { text: '你藏进了深坑，警报等级降低 1 级。' };
          }
          log(state, inv.name + '没能藏好。');
          return { text: '躲藏失败。' };
        
});}
      };
    }
    if (loc.id === '06217') {
      return {
        label: '躲进月蜥神庙（意志 5）', cost: 1,
        can: () => (state.flags.tdeTempleHide ? '本场游戏已经成功躲藏过。' : null),
        use: () => {
          E.helpers.runTestThen(state, 'will', 5, Math.random, { inv: inv }, (ok) => {
if (ok) {
            state.flags.tdeTempleHide = true;
            lowerAlarm(state, inv, 1, '月蜥神庙');
            return { text: '你躲进了神庙，警报等级降低 1 级。' };
          }
          log(state, inv.name + '没能躲好。');
          return { text: '躲藏失败。' };
        
});}
      };
    }
    if (loc.id === '06218') {
      return {
        label: '藏身月之森林（敏捷 5）', cost: 1,
        can: () => (state.flags.tdeForestHide ? '本场游戏已经成功躲藏过。' : null),
        use: () => {
          E.helpers.runTestThen(state, 'agi', 5, Math.random, { inv: inv }, (ok) => {
if (ok) {
            state.flags.tdeForestHide = true;
            lowerAlarm(state, inv, 1, '月之森林');
            return { text: '你藏进怪异的森林，警报等级降低 1 级。' };
          }
          log(state, inv.name + '没能藏好。');
          return { text: '躲藏失败。' };
        
});}
      };
    }
    if (loc.id === '06220') {
      return {
        label: '游过黑水湖（意志 2 / 战力 2）', cost: 1,
        can: () => (depth(state) > 0 ? null : '深度标记已经全部移除。'),
        use: () => {
          const stat = E.helpers.totalStat(state, inv, 'will') >= E.helpers.totalStat(state, inv, 'combat') ? 'will' : 'combat';
          return E.helpers.runTestThen(state, stat, 2, Math.random, { inv: inv }, (ok) => {
          const over = ok ? Math.max(0, (Number(state.lastTest.total) || 0) - 2) : 0;
          const removed = Math.min(depth(state), over);
          if (removed) {
            loc.resources -= removed;
            log(state, inv.name + '游过黑水湖，移除 ' + removed + ' 个深度标记。');
            return { text: '移除 ' + removed + ' 个深度标记。' };
          }
          log(state, inv.name + '没能游过黑水湖。');
          return { text: '检定失败。' };
          });
        }
      };
    }
    if (loc.id === '06222') {
      return {
        label: '藏身废墟（智力 1 / 敏捷 1）', cost: 1,
        can: () => (state.flags.tdeLightHideRound === state.round ? '本回合已经成功藏身。' : null),
        use: () => {
          const stat = E.helpers.totalStat(state, inv, 'agi') >= E.helpers.totalStat(state, inv, 'int') ? 'agi' : 'int';
          return E.helpers.runTestThen(state, stat, 1, Math.random, { inv: inv }, (ok) => {
          if (ok) {
            const over = Math.max(0, (Number(state.lastTest.total) || 0) - 1);
            const lower = Math.floor(over / 3);
            lowerAlarm(state, inv, lower, '月之亮面');
            state.flags.tdeLightHideRound = state.round;
            return { text: '你藏身废墟，警报等级降低。' };
          }
          log(state, inv.name + '没能藏好。');
          return { text: '藏身失败。' };
          });
        }
      };
    }
    if (loc.lunarPatrol) {
      return {
        label: '避开月球巡逻（敏捷 3）', cost: 1,
        can: () => null,
        use: () => {
          E.helpers.runTestThen(state, 'agi', 3, Math.random, { inv: inv }, (ok) => {
if (ok) {
            loc.lunarPatrol = false;
            log(state, '月球巡逻被避开了。');
            return { text: '月球巡逻被弃掉。' };
          }
          log(state, inv.name + '没能避开巡逻。');
          return { text: '检定失败。' };
        
});}
      };
    }
    return null;
  };

  sc.locationAbilitiesFor = (state, loc, inv) => {
    if (!loc) return [];
    const out = [];
    const base = sc.locationAbilityFor(state, loc, inv);
    if (base && !/避开月球巡逻/.test(base.label || '')) out.push(base);
    if (loc.lunarPatrol) {
      out.push({
        label: '避开月球巡逻（敏捷 3）', cost: 1,
        can: () => null,
        use: () => {
          E.helpers.runTestThen(state, 'agi', 3, Math.random, { inv: inv }, (ok) => {
if (ok) {
            loc.lunarPatrol = false;
            log(state, '月球巡逻被避开了。');
            return { text: '月球巡逻被弃掉。' };
          }
          log(state, inv.name + '没能避开巡逻。');
          return { text: '检定失败。' };
        
});}
      });
    }
    if (loc.id === '06218') {
      out.push({
        label: '快速躲避（敏捷 5，不耗行动）', cost: 0,
        can: () => (state.flags.tdeForestFastRound === state.round ? '本回合已经快速躲避过。' : null),
        use: () => {
          state.flags.tdeForestFastRound = state.round;
          E.helpers.runTestThen(state, 'agi', 5, Math.random, { inv: inv }, (ok) => {
if (ok) {
            log(state, inv.name + '在森林里快速躲开了追踪。');
            return { text: '快速躲避成功。' };
          }
          raiseAlarm(state, inv, '月之森林快速躲避');
          return { text: '快速躲避失败，警报 +1。' };
        
});}
      });
    }
    return out;
  };

  sc.storyAbilityFor = (state, sa, inv) => {
    if (!sa) return null;
    if (sa.key === 's06233') {
      return {
        label: '处理梦中苏醒', cost: 1,
        can: () => (state.flags.tdeFalseAwakening ? null : '梦中苏醒已经处理过了。'),
        use: () => {
          const stats = ['will', 'int', 'combat', 'agi'];
          const best = stats.slice().sort((a, b) => E.helpers.totalStat(state, inv, b) - E.helpers.totalStat(state, inv, a))[0];
          const diff = 2 + living(state).length;
          E.helpers.runTestThen(state, best, diff, Math.random, { inv: inv }, (ok) => {
if (ok) {
            state.flags.tdeFalseAwakening = false;
            state.flags.tdeFalseAwakeningDoom = 0;
            state.storyAssets = (state.storyAssets || []).filter((x) => x.key !== 's06233');
            log(state, inv.name + '唤醒了梦境，梦中苏醒被移除。');
            return { text: '梦中苏醒被移除。' };
          }
          log(state, inv.name + '没能摆脱梦中苏醒。');
          return { text: '检定失败。' };
        
});}
      };
    }
    if (sa.key !== 's06225') return null;
    return {
      label: '谈判：说服船长启航', cost: 1,
      can: () => {
        if (state.act.stage !== 4) return '现在还不是离开月球的时候。';
        const alive = living(state);
        if (!alive.length || !alive.every((p) => p.location === '06223')) return '所有未被击败的调查员都必须位于白船。';
        return null;
      },
      use: () => {
        const diff = Math.max(1, maxAlarm(state));
        const stat = E.helpers.totalStat(state, inv, 'int') >= E.helpers.totalStat(state, inv, 'will') ? 'int' : 'will';
        return E.helpers.runTestThen(state, stat, diff, Math.random, { inv: inv }, (ok) => {
if (ok) {
          state.flags.tdeMoonShipReady = true;
          log(state, inv.name + '说服了船长，白船启航。');
          E.helpers.advanceAct(state);
          return { text: '船长同意启航。' };
        }
        log(state, inv.name + '没能说服船长。');
        return { text: '谈判失败。' };
      });
      }
    };
  };

  sc.shroudModifier = (state, inv, loc, shroud) => {
    if (!loc) return 0;
    if (loc.id === '06215') return maxAlarm(state);
    if (loc.id === '06220') return depth(state);
    if (loc.tempShroudDown) return -2;
    return 0;
  };

  sc.enemyFightBonus = (state, e) => {
    if (!e) return 0;
    if (e.cardId === '06226') {
      if (e.engaged && e.engagedWith && e.engagedWith.length) {
        const p = state.players.find((x) => x.id === e.engagedWith[0]);
        return alarmOf(p) + 2;
      }
      return 7;
    }
    if (e.cardId === '06228') {
      return 0;
    }
    return 0;
  };
  sc.enemyEvadeBonus = (state, e) => {
    if (!e) return 0;
    if (e.cardId === '06226') {
      if (e.engaged && e.engagedWith && e.engagedWith.length) {
        const p = state.players.find((x) => x.id === e.engagedWith[0]);
        return alarmOf(p) + 2;
      }
      return 7;
    }
    if (e.cardId === '06228') {
      return 0;
    }
    return 0;
  };

  sc.actProgress = (state) => {
    if (state.act.stage === 1) {
      const have = living(state).filter((p) => p.location === '06215').reduce((n, p) => n + (Number(p.clues) || 0), 0);
      return { text: '月兽之城线索 ' + have + ' / 3', value: have, max: 3 };
    }
    if (state.act.stage === 2) {
      const have = living(state).filter((p) => p.location === '06217').reduce((n, p) => n + (Number(p.clues) || 0), 0);
      return { text: '月蜥神庙线索 ' + have + ' / 1', value: have, max: 1 };
    }
    if (state.act.stage === 3) {
      const here = living(state).filter((p) => p.location === '06220').length;
      return { text: '黑暗月核 ' + here + ' / ' + living(state).length + ' · 深度 ' + depth(state), value: here, max: living(state).length || 1 };
    }
    return { text: '在白船与船长谈判', value: 0, max: 1 };
  };

  sc.statusFor = (state) => {
    const lines = [];
    lines.push('警报等级 ' + living(state).map((p) => p.name + ' ' + alarmOf(p)).join(' · '));
    lines.push('最高警报 ' + maxAlarm(state));
    if (state.flags.tdeFalseAwakening) lines.push('梦中苏醒毁灭 ' + falseAwakeningDoom(state));
    if (at(state, '06214').inPlay) lines.push('月兽帆船线索 ' + (Number(at(state, '06214').clues) || 0));
    if (at(state, '06220').inPlay) lines.push('黑暗月核深度 ' + depth(state));
    if (state.flags.tdeCorsairsHunter) lines.push('海盗追猎：挂在当前密谋上');
    return lines;
  };

  sc.handLimitFor = (state, inv) => {
    const slumber = (inv.threats || []).some((t) => t.key === 'deeperSlumber');
    return 8 - (slumber ? 3 : 0);
  };

  E.registerEncounterEffect('tde06206Encounter', (state, card, rng, inv) => {
    const key = card && card.key;
    if (!inv) inv = state.inv;
    if (key === 'closeWatch') {
      if (!(inv.assets || []).length) {
        raiseAlarm(state, inv, '严密监视');
        return;
      }
      const top = (inv.assets || []).slice().sort((a, b) => (Number((E.CARDS[b] || {}).cost) || 0) - (Number((E.CARDS[a] || {}).cost) || 0))[0];
      state.pendingChoice = {
        id: 'oa_06206-close-watch', inv: inv.id, invName: inv.name,
        q: '严密监视失败：弃掉最高印刷费用的支援，或将警报等级提高 1 级？',
        options: [
          { key: 'asset', label: '弃掉 ' + ((E.CARDS[top] || {}).name || top), detail: '警报等级不变' },
          { key: 'alarm', label: '警报等级 +1', detail: '保留支援' }
        ],
        data: { asset: top }
      };
      return;
    }
    if (key === 'forcedHiding') {
      const diff = Math.max(0, alarmOf(inv));
      E.helpers.runTestThen(state, 'will', diff, rng || Math.random, { inv: inv }, (ok) => {
      if (!ok) {
        const by = Math.max(0, Number((state.lastTest || {}).by) || 0);
        const lose = by >= 5 ? 3 : (by >= 3 ? 2 : 1);
        inv.actions = Math.max(0, (Number(inv.actions) || 0) - lose);
        log(state, inv.name + '被迫藏身，失去 ' + lose + ' 个行动。');
      }
      });
      return;
    }
    if (key === 'lunarPatrol') {
      const l = at(state, inv.location);
      if (l) {
        l.lunarPatrol = true;
        log(state, '月球巡逻附属在' + l.name + '。');
      }
      return;
    }
    if (key === 'dreamersCurse' || key === 'somniphobia') {
      E.helpers.runTestThen(state, 'will', 5, rng || Math.random, { inv: inv }, (ok) => {
      if (!ok) {
        const by = Math.max(0, Math.min(3, Number((state.lastTest || {}).by) || 0));
        if (key === 'dreamersCurse') damage(state, inv, by, '入梦者诅咒，');
        else horror(state, inv, by, '睡眠恐惧，');
      }
      });
      return;
    }
    if (key === 'deeperSlumber') {
      addThreat(state, inv, 'deeperSlumber', '沉眠不醒', {
        type: 'discardActions', cost: 2, actionLabel: '2 行动摆脱'
      });
      log(state, inv.name + '的威胁区域出现了沉眠不醒。');
      return;
    }
    if (key === 'huntedCorsairs') {
      state.flags.tdeCorsairsHunter = true;
      state.act.corsairsHunter = true;
      attachCorsairsAction(state);
      log(state, '海盗追猎附属在当前密谋上。');
      return;
    }
    if (key === 'ancientEvils') {
      E.helpers.addDoom(state, 1);
      return;
    }
    if (key === 'e06229') {
      spawn(state, 'e06229', inv.location, 1);
      return;
    }
    if (key === 'e06227') {
      const loc = nearestTrait(state, inv.location, '月面') || inv.location;
      spawn(state, 'e06227', loc, 1);
      return;
    }
    if (key === 'e06228') {
      spawn(state, 'e06228', inv.location, 1);
      return;
    }
  });

  function nearestTrait(state, from, trait) {
    const ids = Object.keys(state.locations || {}).filter((id) => {
      const l = state.locations[id];
      return l && l.inPlay !== false && String(l.traits || '').indexOf(trait) >= 0;
    });
    if (!ids.length) return null;
    const graph = {};
    Object.keys(state.locations || {}).forEach((id) => { graph[id] = state.locations[id].links || []; });
    const dist = { [from]: 0 };
    const q = [from];
    while (q.length) {
      const cur = q.shift();
      (graph[cur] || []).forEach((n) => {
        if (dist[n] == null) { dist[n] = dist[cur] + 1; q.push(n); }
      });
    }
    let best = null, d = Infinity;
    ids.forEach((id) => { if (dist[id] != null && dist[id] < d) { d = dist[id]; best = id; } });
    return best || ids[0];
  }
})();
