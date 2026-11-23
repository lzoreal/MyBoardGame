/* 诡镇奇谈 · TDE 06168《万千骇形 / A Thousand Shapes of Horror》
 * 官方 2-B 章：无名之屋 -> 无尽阶梯。
 * 与 06039 / 06063 / 06119 共用 oa_ 官方剧本注册表。
 */
(function () {
  const E = window.ArkhamEngine;
  if (!E) return;
  const FACTS = (window.ArkhamTdeCards || {}).cards || {};
  const STAIRS = ['06183', '06184', '06185', '06186', '06187', '06188'];
  const HOUSE = ['06174', '06175', '06176', '06177', '06178', '06179', '06180', '06181', '06182'];

  function at(state, id) { return state.locations[id]; }
  function living(state) { return (state.players || []).filter((p) => !p.defeated && !p.resigned); }
  function allAlive(state) { return (state.players || []).filter((p) => !p.defeated); }
  function pc(state) { return (state.players || []).length; }
  function log(state, text) { E.helpers.log(state, text); }
  function factName(id, fallback) { return (FACTS[id] && FACTS[id].name) || fallback || id; }
  function spawn(state, key, loc, n) {
    for (let i = 0; i < (n || 1); i++) {
      const e = E.helpers.spawnEnemy(state, key, loc);
      if (e) log(state, e.name + '出现在' + at(state, loc).name + '。');
    }
  }
  function addStory(state, spec) {
    state.storyAssets = state.storyAssets || [];
    if (state.storyAssets.some((a) => a.key === spec.key)) return;
    state.storyAssets.push(Object.assign({ location: 'setAside', exhausted: false }, spec));
  }
  function unnamable(state) {
    return (state.enemies || []).find((e) => e.cardId === '06169b' && e.health > 0);
  }
  function unnamableDamage(state) {
    const e = unnamable(state);
    if (!e) return 0;
    return Math.max(0, Number(e.damageTaken) || (Number(e.maxHealth) - Number(e.health)) || 0);
  }
  function memories(state) {
    return ['tdeMirror', 'tdePortrait', 'tdeBones'].filter((k) => state.flags[k]).length;
  }
  function place(state, id, revealed) {
    const l = at(state, id);
    if (!l) return;
    l.inPlay = true;
    l.revealed = revealed !== false;
    l.clues = Number(l.baseClues || 0);
    l.storyDone = l.storyDone || false;
  }
  function reveal(state, id) {
    const l = at(state, id);
    if (!l) return;
    l.inPlay = true;
    if (!l.revealed) {
      l.revealed = true;
      l.name = factName(id, l.name);
      log(state, '揭示了' + l.name + '。');
    }
  }
  function groupClues(state, id) {
    return (state.players || []).filter((p) => !p.defeated && !p.resigned && p.location === id)
      .reduce((n, p) => n + (Number(p.clues) || 0), 0);
  }
  function payGroup(state, id, need) {
    if (groupClues(state, id) < need) return false;
    let due = need;
    (state.players || []).filter((p) => !p.defeated && !p.resigned && p.location === id).forEach((p) => {
      if (!due) return;
      const take = Math.min(due, Number(p.clues) || 0);
      p.clues -= take;
      due -= take;
    });
    return due === 0;
  }
  function noFast(state) {
    return Number(state.flags.tdeAtticSecrets) > 0
      ? '阁楼的秘密在密谋牌库旁：地点上的快速能力不能触发。'
      : null;
  }
  function horror(state, inv, n, why) {
    if (!inv || inv.defeated) return;
    E.helpers.takeHorror(state, inv, n);
    log(state, inv.name + (why || '') + '受到 ' + n + ' 点恐惧。');
  }
  function damage(state, inv, n, why) {
    if (!inv || inv.defeated) return;
    E.helpers.takeDamage(state, inv, n);
    log(state, inv.name + (why || '') + '受到 ' + n + ' 点伤害。');
  }
  function discardOne(inv) {
    if (!inv || !inv.hand || !inv.hand.length) return null;
    const id = inv.hand.shift();
    inv.discard = inv.discard || [];
    inv.discard.push(id);
    return id;
  }
  function cardIconCounts(id) {
    const c = (E.CARDS && E.CARDS[id]) || {};
    const counts = {};
    const bump = (k, v) => {
      const n = Number(v) || 0;
      if (n > 0 && ['will', 'int', 'combat', 'agi', 'wild'].indexOf(k) >= 0) counts[k] = (counts[k] || 0) + n;
    };
    if (Array.isArray(c.icons)) c.icons.forEach((k) => bump(k, 1));
    else if (c.icons && typeof c.icons === 'object') Object.keys(c.icons).forEach((k) => bump(k, c.icons[k]));
    ['will', 'int', 'combat', 'agi', 'wild'].forEach((k) => bump(k, c[k]));
    return counts;
  }
  function doubleIconCards(inv) {
    const singles = {};
    for (const id of (inv.hand || [])) {
      const counts = cardIconCounts(id);
      const pair = Object.keys(counts).filter((k) => counts[k] >= 2);
      if (pair.length) return [id];
      for (const k of Object.keys(counts)) {
        if (singles[k] && singles[k] !== id) return [singles[k], id];
        if (!singles[k]) singles[k] = id;
      }
    }
    return null;
  }
  function stairBlock(state, loc, inv) {
    if (!loc || STAIRS.indexOf(loc.id) < 0) return null;
    if (loc.id === '06184' && (Number(loc.clues) || 0) > 0) return '阶梯上有线索，不能移动或撤退。';
    if (loc.id === '06185' && (state.enemies || []).some((e) => e.location === loc.id && e.health > 0 && !e.exhausted)) {
      return '阶梯上有重整状态的敌人，不能移动或撤退。';
    }
    if (loc.id === '06186' && (Number(loc.resources) || 0) > 0) return '阶梯上还有资源，不能移动或撤退。';
    const u = unnamable(state);
    if (loc.id === '06187' && u && u.location === loc.id && unnamableDamage(state) < pc(state)) {
      return '不可名状之物挡在阶梯上，伤害不足，不能移动或撤退。';
    }
    if (loc.id === '06188' && inv && !doubleIconCards(inv)) {
      return '必须弃掉 1 张有至少 2 个相同技能图标的手牌，才能移动或撤退。';
    }
    return null;
  }
  function arrangeStairs(state) {
    const order = state.flags.tdeStairOrder || [];
    STAIRS.forEach((id) => {
      const l = at(state, id);
      l.inPlay = false;
      l.revealed = false;
      l.links = [];
      l.resources = 0;
    });
    order.forEach((id, idx) => {
      const l = at(state, id);
      l.inPlay = true;
      l.revealed = idx === 0 ? true : false;
      l.clues = 0;
      l.resources = 0;
      l.x = 50;
      l.y = 12 + idx * 19;
      l.links = [];
      if (idx > 0) l.links.push(order[idx - 1]);
      if (idx < order.length - 1) l.links.push(order[idx + 1]);
    });
    state.flags.tdeStairTop = order[0] || null;
    state.flags.tdeStairBottom = order[order.length - 1] || null;
  }
  function shuffle(a) {
    const out = a.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }
  function placeAtTop(state, inv) {
    const top = state.flags.tdeStairTop || '06183';
    inv.location = top;
    inv.engagedWith = [];
    inv.engaged = false;
    return top;
  }
  function encounterCard(key, name, text, effect) {
    return { key: key, name: name || factName(key, key), text: text || (FACTS[key] && FACTS[key].text) || '', effect: effect || 'tde06168Encounter' };
  }
  function initialDeck() {
    return [
      encounterCard('apparition', '难以描述的鬼魅'),
      encounterCard('apparition', '难以描述的鬼魅'),
      encounterCard('glowing', '发光的眼睛'),
      encounterCard('glowing', '发光的眼睛'),
      encounterCard('deceptive', '欺骗性记忆'),
      encounterCard('deceptive', '欺骗性记忆'),
      encounterCard('secrets', '阁楼的秘密'),
      encounterCard('secrets', '阁楼的秘密'),
      encounterCard('ghoul', '食尸鬼'),
      encounterCard('ghoul', '食尸鬼'),
      encounterCard('rats', '鼠群涌动'),
      encounterCard('rats', '鼠群涌动'),
      encounterCard('fear', '恐惧侵袭'),
      encounterCard('hands', '抓握之手')
    ];
  }
  function pullEncounter(state, key) {
    const enc = state.encounter || {};
    let card = null;
    let idx = (enc.deck || []).findIndex((c) => c && c.key === key);
    if (idx >= 0) card = enc.deck.splice(idx, 1)[0];
    if (!card) {
      idx = (enc.discard || []).findIndex((c) => c && c.key === key);
      if (idx >= 0) {
        card = enc.discard.splice(idx, 1)[0];
        enc.deck = (enc.deck || []).concat(enc.discard || []);
        enc.discard = [];
      }
    }
    const deck = enc.deck || [];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = deck[i]; deck[i] = deck[j]; deck[j] = t;
    }
    return card;
  }
  function addThreat(state, inv, key, name, extra) {
    if (!inv) return null;
    const hasDeceptive = (inv.threats || []).some((t) => t.key === 'deceptive');
    inv.threats = inv.threats || [];
    const t = Object.assign({
      id: state.nextThreatId = (state.nextThreatId || 100) + 1,
      key: key,
      cardId: key,
      name: name,
      permanent: true
    }, extra || {});
    inv.threats.push(t);
    if (key !== 'deceptive' && hasDeceptive) {
      const d = discardOne(inv);
      if (d) log(state, inv.name + '因欺骗性记忆弃掉 1 张手牌。');
    }
    return t;
  }
  function noOutcome(state) {
    if (state.pendingResolution) return;
    const key = !!state.flags.tdeKeyFound;
    state.pendingResolution = {
      id: 'oa_06168-no-outcome',
      title: key ? '钥匙回来了' : '伦道夫没有回来',
      text: key
        ? '你们没能全部走出无尽阶梯，但那把银色钥匙跟着你们回到了地面。伦道夫·卡特活着讲述了他的经历。'
        : '伦道夫·卡特被无尽阶梯吞没。你们只带回了他的故事。',
      choices: [key ? 'R3' : 'R4']
    };
    log(state, '本场没有达成完全解决，进入' + (key ? 'R3' : 'R4') + '。');
  }

  const ENEMY_DEFS = {
    e06169b: {
      name: '不可名状之物', card: '06169b', cardId: '06169b',
      fight: 5, evade: 5, health: 99, damage: 2, horror: 2,
      traits: '怪物. 憎恶. 精英', text: '生成 - 阁楼或楼上的走廊。冷漠。猎手。不能被击败。每找到一种记忆，攻击值与躲避值各 -1。',
      hunter: true, aloof: true, cannotDefeat: true, hideHealth: true
    }
  };
  E.registerContent({ enemies: ENEMY_DEFS });

  const sc = E.defineScenario({
    key: 'oa_06168',
    scenarioId: '06168',
    name: '万千骇形',
    englishName: 'A Thousand Shapes of Horror',
    campaign: 'The Dream-Eaters · 官方剧本',
    chapter: '第3章 · 万千骇形',
    order: 4,
    start: '06174',
    startLabel: '进入坟地',
    xp: 0,
    intro: '伦道夫·卡特带你们来到这幢没有名字的老屋。坟地里的无名墓、屋里散落的镜子、肖像和骨头，都是通往幻梦境的记忆。屋中还有一个没有名字、没有形状的东西。',
    map: [
      '06174 > 06175,06182',
      '06175 > 06176,06177,06178',
      '06176 > 06175',
      '06177 > 06175',
      '06178 > 06175,06179,06180,06181',
      '06179 > 06178',
      '06180 > 06178',
      '06181 > 06178',
      '06182 > 06174',
      '06183 > 06184',
      '06184 > 06183,06185',
      '06185 > 06184,06186',
      '06186 > 06185,06187',
      '06187 > 06186,06188',
      '06188 > 06187'
    ].join('\n'),
    locations: {
      '06174': { x: 50, y: 76 },
      '06175': { x: 50, y: 58 },
      '06176': { x: 31, y: 58 },
      '06177': { x: 69, y: 58 },
      '06178': { x: 50, y: 40 },
      '06179': { x: 31, y: 22 },
      '06180': { x: 69, y: 22 },
      '06181': { x: 50, y: 6 },
      '06182': { x: 72, y: 76 },
      '06183': { x: 12, y: 8 },
      '06184': { x: 12, y: 25 },
      '06185': { x: 12, y: 42 },
      '06186': { x: 12, y: 59 },
      '06187': { x: 12, y: 76 },
      '06188': { x: 12, y: 92 }
    },
    agenda: [
      { id: '06169a', name: '无名之屋', doom: 5, cardId: '06169a' },
      { id: '06170', name: '无名之物', doom: 6, cardId: '06170' },
      { id: '06171', name: '无名之死', doom: 7, terminal: true, cardId: '06171' }
    ],
    act: [
      {
        id: '06172', name: '搜寻不可名状之物', cardId: '06172', clues: 0,
        objective: '探索房子，找到通往幻梦境的钥匙。'
      },
      {
        id: '06173', name: '无尽阶梯', cardId: '06173', clues: 0,
        objective: '抵达阶梯最底端，然后撤退。'
      }
    ],
    resolutions: {
      R1: {
        result: 'win', title: '逃离无尽阶梯',
        text: '你们抵达了阶梯的最底端并成功撤退。伦道夫·卡特活着回到地面，你们带回了那把银色钥匙。'
      },
      R2: {
        result: 'lose', title: '没有解决',
        text: '楼梯没有尽头，你们最终没能带着答案离开。'
      },
      R3: {
        result: 'lose', title: '钥匙回来了',
        text: '你们没能全部走出阶梯，但银色钥匙回到了地面。伦道夫·卡特活着讲述了他的经历。'
      },
      R4: {
        result: 'lose', title: '伦道夫没有回来',
        text: '伦道夫·卡特没能从无尽阶梯中回来。你们只带回了他的故事。'
      }
    },
    canResign: false,
    winText: '你们逃出了无名之屋。'
  });

  function wrapHook(name, fn) {
    const base = sc.hooks[name];
    sc.hooks[name] = function (state, payload, a, b) {
      if (base) base(state, payload, a, b);
      if (!state || state.phase === 'ended') return undefined;
      return fn(state, payload || {}, a, b);
    };
  }

  wrapHook('setup', (state) => {
    state.flags.tdeMirror = false;
    state.flags.tdePortrait = false;
    state.flags.tdeBones = false;
    state.flags.tdeKeyFound = false;
    state.flags.tdeStairsStarted = false;
    state.flags.tdeAtticSecrets = 0;
    state.flags.tdeRandolphSurvived = false;
    state.flags.tdeSilverKey = false;
    state.flags.tdeStairOrder = [];
    state.flags.tdeStairTop = null;
    state.flags.tdeStairBottom = null;
    state.enemies = [];
    state.encounter = { deck: initialDeck(), discard: [] };
    state.victoryDisplay = state.victoryDisplay || [];
    Object.keys(state.locations || {}).forEach((id) => {
      const l = state.locations[id];
      if (!l) return;
      l.baseClues = Number(l.clues) || 0;
      l.clues = l.baseClues;
      l.inPlay = false;
      l.revealed = false;
      l.resources = 0;
      l.links = l.links || [];
      l.storyDone = false;
    });
    ['06174', '06175', '06176', '06177', '06178', '06179', '06180'].forEach((id) => place(state, id, id === '06174'));
    at(state, '06175').name = '前廊';
    at(state, '06176').name = '楼下门口';
    at(state, '06177').name = '楼下门口';
    at(state, '06179').name = '楼上门';
    at(state, '06180').name = '楼上门';
    at(state, '06178').name = '楼上的走廊';
    at(state, '06174').revealed = true;
    addStory(state, {
      key: 's06079', name: '伦道夫·卡特', cardId: '06079',
      controller: state.inv.id, location: state.inv.location,
      buffs: { will: 1, int: 1 }
    });
    spawn(state, 'e06169b', '06178', 1);
    log(state, '开局：调查员从坟地进入无名之屋；不可名状之物在楼上的走廊。');
  });

  wrapHook('enterLocation', (state, payload) => {
    const inv = payload.inv;
    const l = payload.location || at(state, payload.id);
    if (!l) return;
    if (['06175', '06176', '06177', '06179', '06180'].indexOf(l.id) >= 0 && !payload.wasRevealed) {
      l.name = factName(l.id, l.name);
      log(state, inv.name + '揭示并进入了' + l.name + '。');
    }
    if (l.id === '06183' && state.act.stage === 2 && inv) {
      inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
      log(state, inv.name + '进入神秘阶梯，失去 1 个行动。');
    }
    if (l.id === '06185' && state.act.stage === 2 && !payload.wasRevealed) {
      const found = pullEncounter(state, 'ghoul');
      spawn(state, 'ghoul', l.id, 1);
      log(state, found ? '06185 揭示：从遭遇牌库找出食尸鬼，生成在本地点。' : '06185 揭示：遭遇牌库没有食尸鬼，改为生成 1 只食尸鬼。');
    }
  });

  wrapHook('investigate', (state, payload) => {
    if (!payload.success || !payload.inv) return;
    const l = payload.location;
    if (!l) return;
    if (l.id === '06176' && (payload.inv.hand || []).length) {
      state.pendingChoice = {
        id: 'oa_06168-den', inv: payload.inv.id, invName: payload.inv.name,
        q: '休息间的发现：弃掉 1 张手牌，在本地点额外发现 1 条线索？',
        options: [
          { key: 'discard', label: '弃 1 张手牌换线索', detail: '随机弃掉 1 张手牌，获得 1 条线索' },
          { key: 'skip', label: '不弃牌', detail: '保留手牌，不获得额外线索' }
        ]
      };
    }
  });

  wrapHook('choiceResolved', (state, payload) => {
    if (!payload || payload.id !== 'oa_06168-den') return;
    const inv = state.players.find((p) => p.id === payload.inv || p.name === payload.invName) || state.inv;
    if (payload.choice !== 'discard') return;
    const id = discardOne(inv);
    if (id) {
      E.helpers.gainClues(state, inv, 1, payload.location || at(state, inv.location));
      log(state, inv.name + '弃掉 1 张手牌，在休息间额外发现 1 条线索。');
    }
  });

  wrapHook('mythosPhaseEnd', (state) => {
    if (Number(state.flags.tdeAtticSecrets) > 0) {
      state.flags.tdeAtticSecrets = Math.max(0, Number(state.flags.tdeAtticSecrets) - 1);
      log(state, '阁楼的秘密被翻过一页（剩余 ' + state.flags.tdeAtticSecrets + '）。');
    }
  });

  wrapHook('turnStart', (state, payload) => {
    const inv = payload.inv || state.inv;
    if (!inv || state.agenda.stage < 2) return;
    const u = unnamable(state);
    if (!u || u.exhausted || u.location !== inv.location) return;
    E.helpers.runTestThen(state, 'will', 2, Math.random, { inv: inv }, (ok) => {
    if (!ok) {
      damage(state, inv, u.damage, '被不可名状之物抓住，');
      horror(state, inv, u.horror, '目睹不可名状之物，');
      log(state, '不可名状之物跨越空间攻击了' + inv.name + '。');
    } else {
      log(state, inv.name + '稳住了心神，不可名状之物没有现身。');
    }
    });
  });

  wrapHook('roundEnd', (state) => {
    (state.players || []).forEach((p) => {
      if (p.defeated || !(p.threats || []).some((t) => t.key === 'glowing')) return;
      const n = Math.min(3, (p.threats || []).length);
      horror(state, p, n, '被发光的眼睛注视，');
      p.threats = (p.threats || []).filter((t) => t.key !== 'glowing');
      log(state, p.name + '摆脱了发光的眼睛。');
    });
    const u = unnamable(state);
    if (state.act.stage === 1 && !state.pendingResolution && state.flags.tdeKeyFound && at(state, '06182').inPlay) {
      const here = living(state);
      if (here.length && here.every((p) => p.location === '06182')) {
        log(state, '所有未被击败的调查员都在无名坟墓，并且找到了银色钥匙。');
        E.helpers.advanceAct(state);
      }
    }
  });

  wrapHook('actAdvanced', (state, payload) => {
    if (payload.from === 1) {
      const u = unnamable(state);
      HOUSE.forEach((id) => {
        const l = at(state, id);
        if (!l) return;
        if (l.inPlay && (Number(l.clues) || 0) === 0 && (Number(l.victory) || 0) > 0) state.victoryDisplay.push(id);
        l.inPlay = false;
        l.revealed = false;
      });
      (state.enemies || []).forEach((e) => {
        if (e === u) return;
        (state.players || []).forEach((p) => { p.engagedWith = (p.engagedWith || []).filter((id) => id !== e.id); });
      });
      state.enemies = u ? [u] : [];
      if (u) {
        u.aloof = true;
        u.engaged = false;
        u.engagedWith = [];
      }
      state.flags.tdeStairsStarted = true;
      const five = shuffle(STAIRS).slice(0, 5);
      state.flags.tdeStairOrder = five;
      arrangeStairs(state);
      const top = five[0];
      state.players.forEach((p) => placeAtTop(state, p));
      if (u) {
        u.location = top;
        u.engaged = false;
        u.engagedWith = [];
      }
      (state.storyAssets || []).forEach((a) => { if (a.controller) a.location = state.players.find((p) => p.id === a.controller)?.location || top; });
      log(state, '将 5 张神秘阶梯放入场中；调查员与不可名状之物被放在最上方。');
      log(state, '移除遭遇牌库与弃牌堆中的锁门和阁楼的秘密；4 张无尽深入混入遭遇牌库。');
      state.encounter.deck = (state.encounter.deck || []).filter((c) => c.key !== 'secrets');
      state.encounter.discard = (state.encounter.discard || []).filter((c) => c.key !== 'secrets');
      state.encounter.deck = shuffle(state.encounter.deck.concat([
        encounterCard('descent', '无尽深入'), encounterCard('descent', '无尽深入'),
        encounterCard('descent', '无尽深入'), encounterCard('descent', '无尽深入')
      ]).concat(state.encounter.discard || []));
      state.encounter.discard = [];
      state.flags.tdeAtticSecrets = 0;
    }
  });

  wrapHook('enemySpawned', (state, payload) => {
    if (state.act.stage !== 1) return;
    const e = payload.enemy;
    if (!e || !/食尸鬼|Ghoul/i.test(String(e.name + ' ' + e.traits))) return;
    if (at(state, '06174').inPlay) {
      e.location = '06174';
      e.engaged = false;
      e.engagedWith = [];
      log(state, '坟地牵引着食尸鬼：' + e.name + '改为在坟地生成。');
    }
  });

  wrapHook('agendaAdvanced', (state, payload) => {
    if (payload.stage === 2 && payload.from === 1) {
      state.encounter.deck = (state.encounter.deck || []).concat(state.encounter.discard || []);
      state.encounter.discard = [];
      log(state, '无名之物：遭遇弃牌堆混洗回遭遇牌库。');
    }
    if (payload.stage === 3 && payload.from === 2) {
      const u = unnamable(state);
      if (u) {
        u.aloof = false;
        u.massive = true;
        log(state, '无名之死：不可名状之物失去冷漠并获得庞大。');
      }
    }
    if (payload.terminal) {
      state.players.forEach((p) => { if (!p.defeated) p.defeated = true; });
      noOutcome(state);
    }
  });

  wrapHook('moveAllowed', (state, inv, from, to) => {
    if (state.act.stage !== 2 || !from) return true;
    return !stairBlock(state, from, inv);
  });

  wrapHook('leaveLocation', (state, payload) => {
    if (state.act.stage !== 2 || !payload.from || payload.from.id !== '06188') return;
    const ids = doubleIconCards(payload.inv);
    if (!ids) return;
    ids.forEach((id) => {
      payload.inv.hand = payload.inv.hand.filter((x) => x !== id);
      payload.inv.discard = payload.inv.discard || [];
      payload.inv.discard.push(id);
    });
    log(state, payload.inv.name + '为离开神秘阶梯弃掉 ' + ids.length + ' 张双同图标手牌。');
  });

  wrapHook('investigatorDefeated', (state) => {
    if (!allAlive(state).length) noOutcome(state);
  });

  // 藏书室 06179：调查的额外费用——失去 1 个行动或受到 1 点恐惧。
  sc.investigateExtraCost = (state, inv, loc) => {
    if (!loc || loc.id !== '06179') return null;
    const canAction = (Number(inv.actions) || 0) >= 1;
    const options = [];
    if (canAction) options.push({ key: 'action', label: '失去 1 个行动', detail: '再花 1 个行动完成调查' });
    options.push({ key: 'horror', label: '受到 1 点恐惧', detail: '保留行动，承受 1 点恐惧' });
    return {
      id: 'oa_06168-library-cost',
      q: '调查藏书室的额外费用：失去 1 个行动，或受到 1 点恐惧。',
      options: options
    };
  };

  // 剧本卡 06168 的混乱标记效果。
  sc.tokenModifier = (state, token, inv) => {
    if (token === 'skull') return inv && inv.location === '06174' ? -3 : -1;
    if (token === 'cultist') return 2;
    if (token === 'elder_thing') return -2;
    return 0;
  };
  sc.revealAnotherToken = (state, token) => token === 'tablet';
  wrapHook('testResolved', (state, payload) => {
    const inv = payload.inv;
    if (!inv) return;
    if (payload.token === 'tablet' && !payload.success) {
      const u = unnamable(state);
      if (u) {
        damage(state, inv, u.damage, '石板标记失败，不可名状之物跨越空间，');
        horror(state, inv, u.horror, '石板标记失败，不可名状之物跨越空间，');
        log(state, '石板：检定失败，不可名状之物攻击' + inv.name + '（无论其位置）。');
      }
      return;
    }
    if (payload.token === 'cultist' && payload.success) {
      const last = state.lastTest || {};
      const margin = Math.max(0, (Number(last.total) || 0) - (Number(last.difficulty) || 0));
      const pool = (state.enemies || []).filter((e) => e.health > 0 && !e.exhausted && (Number(e.fight) || 0) <= margin);
      if (pool.length) {
        const e = pool.sort((a, b) => (Number(a.fight) || 0) - (Number(b.fight) || 0))[0];
        e.exhausted = true;
        e.engaged = false;
        e.engagedWith = [];
        log(state, '邪教徒标记：成功差额 ' + margin + '，自动躲避' + e.name + '。');
      }
      return;
    }
    if (payload.token === 'elder_thing' && !payload.success) {
      if (state.pendingChoice || !(Number(inv.clues) || 0)) {
        damage(state, inv, 1, '旧日标记失败，');
      } else {
        state.pendingChoice = {
          id: 'oa_06168-elder-thing', inv: inv.id, invName: inv.name,
          q: '旧日标记失败：在所在地点放置 1 个线索，或受到 1 点伤害？',
          options: [
            { key: 'clue', label: '放置 1 个线索', detail: '从你身上拿 1 个线索放到所在地点' },
            { key: 'damage', label: '受到 1 点伤害', detail: '保留线索，承受伤害' }
          ]
        };
      }
    }
  });
  wrapHook('choiceResolved', (state, payload) => {
    if (payload && payload.id === 'oa_06168-library-cost') {
      const inv = state.players.find((p) => p.id === payload.inv) || state.inv;
      if (payload.choice === 'action' && (Number(inv.actions) || 0) >= 1) {
        inv.actions -= 1;
        log(state, inv.name + '为调查藏书室失去 1 个行动。');
      } else {
        horror(state, inv, 1, '为调查藏书室');
      }
      const loc = at(state, (payload.data && payload.data.location) || '06179');
      if (!loc || (Number(loc.clues) || 0) <= 0) return;
      E.helpers.runTestThen(state, loc.investigateStat || 'int', Number(loc.shroud) || 0, Math.random,
        { inv: inv, commit: (payload.data && payload.data.commit) || [], investigate: true }, (okTest) => {
      if (okTest) {
        loc.clues -= 1;
        E.helpers.gainClues(state, inv, 1, loc);
        log(state, inv.name + '在藏书室找到一篇古怪的日志。');
      }
      E.helpers.runScenarioHook(state, 'investigate', { location: loc, success: okTest, inv: inv });
      });
      return;
    }
    if (payload && payload.id === 'oa_06168-elder-thing') {
      const inv = state.players.find((p) => p.id === payload.inv) || state.inv;
      const loc = at(state, inv.location);
      if (payload.choice === 'damage') damage(state, inv, 1, '旧日标记失败，');
      else if (loc) {
        inv.clues = Math.max(0, (Number(inv.clues) || 0) - 1);
        loc.clues = (Number(loc.clues) || 0) + 1;
        log(state, inv.name + '把 1 个线索留在了' + loc.name + '。');
      }
    }
  });

  sc.locationAbilityFor = (state, loc, inv) => {
    if (!loc) return null;
    if (state.act.stage === 1) {
      if (loc.id === '06175') {
        if (!at(state, '06182').inPlay && unnamableDamage(state) >= pc(state)) {
          return {
            label: '循着烟雾找到无名坟墓', cost: 0,
            can: () => null,
            use: () => {
              place(state, '06182', true);
              log(state, '入口的烟雾指向坟地中央：无名坟墓入场。');
              return { text: '无名坟墓进入游戏。' };
            }
          };
        }
        if (!at(state, '06178').revealed) {
          return {
            label: '花费 ' + pc(state) + ' 线索揭示楼上的走廊', cost: 0,
            can: () => (noFast(state) || (payable(state, '06175', pc(state)) ? null : '线索不足。')),
            use: () => {
              if (!payGroup(state, '06175', pc(state))) return { ok: false, msg: '线索不足。' };
              reveal(state, '06178');
              return { text: '楼上的走廊已揭示。' };
            }
          };
        }
      }
      if (loc.id === '06174') {
        return {
          label: '花费 ' + pc(state) + ' 线索记住缺失的尸骨', cost: 0,
          can: () => (state.flags.tdeBones ? '已经记住了缺失的尸骨。' : (noFast(state) || (payable(state, '06174', pc(state)) ? null : '线索不足。'))),
          use: () => {
            if (!payGroup(state, '06174', pc(state))) return { ok: false, msg: '线索不足。' };
            state.flags.tdeBones = true;
            log(state, '调查员记住了缺失的尸骨。');
            return { text: '记住了缺失的尸骨。' };
          }
        };
      }
      if (loc.id === '06176') {
        return {
          label: '花费 ' + pc(state) + ' 线索研究被亵渎的肖像', cost: 0,
          can: () => (state.flags.tdePortrait ? '已经记住了被亵渎的肖像。' : (noFast(state) || (payable(state, '06176', pc(state)) ? null : '线索不足。'))),
          use: () => {
            if (!payGroup(state, '06176', pc(state))) return { ok: false, msg: '线索不足。' };
            state.flags.tdePortrait = true;
            log(state, '调查员研究了被亵渎的肖像。');
            return { text: '记住了被亵渎的肖像。' };
          }
        };
      }
      if (loc.id === '06177') {
        return {
          label: '镜子闪光：记住找到的钥匙', cost: 0,
          can: () => (state.flags.tdeKeyFound ? '已经找到了奇怪的钥匙。' : (unnamableDamage(state) >= 2 * pc(state) ? null : '不可名状之物上的伤害不足 ' + (2 * pc(state)) + '。')),
          use: () => {
            state.flags.tdeKeyFound = true;
            log(state, '客厅的镜子里露出银光：调查员找到了奇怪的钥匙。');
            return { text: '找到了奇怪的钥匙。' };
          }
        };
      }
      if (loc.id === '06178') {
        if (!at(state, '06181').inPlay) {
          return {
            label: '花费 ' + pc(state) + ' 线索把阁楼放置入场', cost: 0,
            can: () => (noFast(state) || (payable(state, '06178', pc(state)) ? null : '线索不足。')),
            use: () => {
              if (!payGroup(state, '06178', pc(state))) return { ok: false, msg: '线索不足。' };
              place(state, '06181', true);
              log(state, '阁楼进入游戏。');
              return { text: '阁楼进入游戏。' };
            }
          };
        }
      }
      if (loc.id === '06179') {
        if (!at(state, '06182').inPlay) {
          return {
            label: '花费 ' + pc(state) + ' 线索从藏书中找出无名坟墓', cost: 0,
            can: () => (noFast(state) || (payable(state, '06179', pc(state)) ? null : '线索不足。')),
            use: () => {
              if (!payGroup(state, '06179', pc(state))) return { ok: false, msg: '线索不足。' };
              place(state, '06182', true);
              log(state, '藏书室的旧图指向无名坟墓。');
              return { text: '无名坟墓进入游戏。' };
            }
          };
        }
      }
      if (loc.id === '06180') {
        if (!state.flags.tdeMirror) {
          return {
            label: '花费 ' + pc(state) + ' 线索记住破碎的镜子', cost: 0,
            can: () => (noFast(state) || (payable(state, '06180', pc(state)) ? null : '线索不足。')),
            use: () => {
              if (!payGroup(state, '06180', pc(state))) return { ok: false, msg: '线索不足。' };
              state.flags.tdeMirror = true;
              log(state, '调查员记住了破碎的镜子。');
              return { text: '记住了破碎的镜子。' };
            }
          };
        }
        return {
          label: '2 行动：弃掉威胁区域的非弱点诡计', cost: 2,
          can: () => ((inv.threats || []).filter((t) => !t.weakness).length ? null : '威胁区域没有非弱点诡计。'),
          use: () => {
            const n = (inv.threats || []).filter((t) => !t.weakness).length;
            inv.threats = (inv.threats || []).filter((t) => t.weakness);
            log(state, inv.name + '在卧室里整理思绪，弃掉 ' + n + ' 张诡计。');
            return { text: '弃掉了 ' + n + ' 张诡计。' };
          }
        };
      }
      if (loc.id === '06181') {
        return {
          label: '花费 ' + pc(state) + ' 线索在尸骨下找到钥匙', cost: 0,
          can: () => (state.flags.tdeKeyFound ? '已经找到了奇怪的钥匙。' : (noFast(state) || (payable(state, '06181', pc(state)) ? null : '线索不足。'))),
          use: () => {
            if (!payGroup(state, '06181', pc(state))) return { ok: false, msg: '线索不足。' };
            state.flags.tdeKeyFound = true;
            log(state, '阁楼的尸骨下露出银光：调查员找到了奇怪的钥匙。');
            return { text: '找到了奇怪的钥匙。' };
          }
        };
      }
      return null;
    }
    if (state.act.stage === 2) {
      const bottom = state.flags.tdeStairBottom;
      if (loc.id === '06186' && (Number(loc.resources) || 0) > 0) {
        return {
          label: '检定最低技能(2)，移除 1 个资源', cost: 1,
          can: () => null,
          use: () => {
            const low = ['will', 'int', 'combat', 'agi'].sort((a, b) => E.helpers.totalStat(state, inv, a) - E.helpers.totalStat(state, inv, b))[0];
            return E.helpers.runTestThen(state, low, 2, Math.random, { inv: inv }, (ok) => {
            if (ok) {
              loc.resources = Math.max(0, (Number(loc.resources) || 0) - 1);
              log(state, inv.name + '移除了阶梯上的 1 个资源。');
              return { text: '移除了 1 个资源。' };
            }
            log(state, inv.name + '没能移开阶梯上的资源。');
            return { text: '检定失败。' };
            });
          }
        };
      }
      if (loc.id === bottom) {
        return {
          label: '撤退：抵达阶梯底部', cost: 1,
          can: () => {
            if (state.act.stage !== 2) return '还没有进入无尽阶梯。';
            const why = stairBlock(state, loc, inv);
            if (why) return why;
            return null;
          },
          use: () => {
            const ids = loc.id === '06188' ? doubleIconCards(inv) : null;
            if (loc.id === '06188' && !ids) return { ok: false, msg: '需要弃掉双同图标手牌才能撤退。' };
            if (ids) {
              ids.forEach((id) => {
                inv.hand = inv.hand.filter((x) => x !== id);
                inv.discard = inv.discard || [];
                inv.discard.push(id);
              });
            }
            inv.resigned = true;
            inv.actions = 0;
            log(state, inv.name + '抵达无尽阶梯底部并撤退。');
            if (state.players.filter((p) => !p.defeated).every((p) => p.resigned)) {
              state.pendingResolution = {
                id: 'oa_06168-act2-resolution', title: '阶梯的尽头',
                text: '所有未被击败的调查员都抵达了阶梯底部。你们逃出了无名之屋。',
                choices: ['R1']
              };
            }
            return { text: '已撤退。' };
          }
        };
      }
    }
    return null;
  };
  function payable(state, id, need) { return groupClues(state, id) >= need; }

  sc.shroudModifier = (state, inv, loc) => {
    if (!loc || loc.id !== '06177') return 0;
    return (state.players || []).filter((p) => !p.defeated && !p.resigned && p.location === '06177').length;
  };
  sc.statModifier = (state, inv, key) => {
    const u = unnamable(state);
    if (!u || !inv) return 0;
    if (!(inv.threats || []).some((t) => t.key === 'apparition')) return 0;
    if (u.location !== inv.location) return 0;
    return ['will', 'int', 'combat', 'agi'].indexOf(key) >= 0 ? -1 : 0;
  };
  sc.enemyFightBonus = (state, e) => (e && e.cardId === '06169b' ? -memories(state) : 0);
  sc.enemyEvadeBonus = (state, e) => (e && e.cardId === '06169b' ? -memories(state) : 0);
  sc.actProgress = (state) => {
    if (state.act.stage === 1) {
      const n = memories(state) + (state.flags.tdeKeyFound ? 1 : 0);
      return { text: '记忆 ' + n + ' / 4' + (state.flags.tdeKeyFound ? ' · 钥匙已找到' : ''), value: n, max: 4 };
    }
    const alive = allAlive(state);
    const out = alive.filter((p) => p.resigned).length;
    return { text: '已撤退 ' + out + ' / ' + alive.length, value: out, max: alive.length };
  };
  sc.statusFor = (state) => {
    const lines = [];
    if (state.act.stage === 1) {
      lines.push('记忆 ' + (memories(state) + (state.flags.tdeKeyFound ? 1 : 0)) + ' / 4');
      lines.push(state.flags.tdeKeyFound ? '银色钥匙：已找到' : '银色钥匙：未找到');
    } else {
      const order = state.flags.tdeStairOrder || [];
      lines.push('神秘阶梯 ' + order.length + ' 层');
      const out = allAlive(state).filter((p) => p.resigned).length;
      lines.push('已撤退 ' + out + ' / ' + allAlive(state).length);
    }
    lines.push('不可名状之物伤害 ' + unnamableDamage(state));
    if (Number(state.flags.tdeAtticSecrets) > 0) lines.push('阁楼的秘密 ×' + state.flags.tdeAtticSecrets);
    return lines;
  };

  E.registerEncounterEffect('tde06168Encounter', (state, card, rng, inv) => {
    const key = card && card.key;
    if (!inv) inv = state.inv;
    if (key === 'apparition') {
      addThreat(state, inv, 'apparition', '难以描述的鬼魅', {
        type: 'discardActions', cost: 2, actionLabel: '2 行动摆脱'
      });
      log(state, inv.name + '的威胁区域出现了难以描述的鬼魅。');
      return;
    }
    if (key === 'glowing') {
      addThreat(state, inv, 'glowing', '发光的眼睛', { noAction: true, permanent: true });
      log(state, inv.name + '的威胁区域出现了发光的眼睛。');
      return;
    }
    if (key === 'deceptive') {
      addThreat(state, inv, 'deceptive', '欺骗性记忆', {
        type: 'test', testStat: 'will', testDifficulty: 3, cost: 1, actionLabel: '意志(3)摆脱'
      });
      log(state, inv.name + '的威胁区域出现了欺骗性记忆。');
      return;
    }
    if (key === 'secrets') {
      E.helpers.runTestThen(state, 'will', 3, rng || Math.random, { inv: inv }, (ok) => {
      if (!ok) {
        horror(state, inv, 1, '阁楼的秘密，');
        state.flags.tdeAtticSecrets = (Number(state.flags.tdeAtticSecrets) || 0) + 1;
        log(state, '阁楼的秘密被放在密谋牌库旁（地点快速能力被封锁）。');
      } else {
        log(state, inv.name + '看穿了阁楼的秘密。');
      }
      });
      return;
    }
    if (key === 'ghoul') {
      const loc = at(state, '06174').inPlay ? '06174' : inv.location;
      spawn(state, 'ghoul', loc, 1);
      return;
    }
    if (key === 'rats') {
      spawn(state, 'rats', inv.location, state.agenda.stage >= 3 ? 2 : 1);
      return;
    }
    if (key === 'descent') {
      const order = state.flags.tdeStairOrder || [];
      if (state.act.stage !== 2 || order.length < 2) {
        state.encounter.discard = (state.encounter.discard || []).concat([card]);
        return;
      }
      const top = order[0];
      const below = order[1];
      const topLoc = at(state, top);
      (state.players || []).forEach((p) => {
        if (p.location === top) { p.location = below; p.engagedWith = []; p.engaged = false; }
      });
      (state.enemies || []).forEach((e) => {
        if (e.location === top) { e.location = below; e.engagedWith = []; e.engaged = false; }
      });
      topLoc.revealed = false;
      topLoc.clues = 0;
      topLoc.resources = 0;
      state.flags.tdeStairOrder = order.slice(1).concat([top]);
      arrangeStairs(state);
      at(state, below).revealed = true;
      state.victoryDisplay.push(top);
      log(state, '无尽深入：最上方阶梯被移到最下方，众人被迫向下。');
      return;
    }
    if (key === 'fear') {
      E.helpers.runTestThen(state, 'will', 4, rng || Math.random, { inv: inv }, (ok) => {
      if (!ok) horror(state, inv, 2, '恐惧侵袭，');
      });
      return;
    }
    if (key === 'hands') {
      E.helpers.runTestThen(state, 'will', 3, rng || Math.random, { inv: inv }, (ok) => {
      if (!ok) damage(state, inv, 1, '抓握之手，');
      });
      return;
    }
  });

  /* 第一幕目标：一轮结束时全队在无名坟墓并找到钥匙。已由 roundEnd 触发。 */
  sc.next = 'oa_06206';
  if (E.SCENARIOS.oa_06119) E.SCENARIOS.oa_06119.next = 'oa_06168';
})();
