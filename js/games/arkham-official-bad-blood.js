/* Bad Blood（90020）：艾格尼丝·贝克、九处记忆与艾尔丝佩丝·鲍丁 */
(function () {
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;

  var VELMA = 'tf_velma';
  var CURIO = 'tf_curiositie';
  var AGNES = 'medium';
  var AGNES_P = 'mediumP';
  if (E.INVESTIGATORS && !E.INVESTIGATORS.some(function (x) { return x.id === AGNES_P; })) {
    E.INVESTIGATORS.push({
      id: AGNES_P, name: '艾格尼丝·贝克', role: '侍应', color: '#e2564a', faction: 'mystic',
      stats: { will: 5, int: 2, combat: 2, agi: 3 }, health: 8, sanity: 6, elderSignBonus: 1,
      ability: 'agnesP',
      abilityText: '作为打出一张法术事件的额外费用，你可以受到1点伤害。若你如此做，该事件费用-2，并且你可以将它洗回牌库。古神印记：+1，可治愈1点伤害。',
      deck: ['90018', '90019', 'rosary', 'rosary', 'charm', 'charm', '01060', '01060',
        '01061', '01061', 'medkit', 'medkit', 'knife', 'flashlight', 'ally', 'calm', 'calm',
        'vicious', 'smash', 'insight', 'insight', 'dash', 'dash', 'windfall', 'windfall',
        '01066', '01066']
    });
  }
  E.registerHook('testResolved', function (state, payload) {
    if (!payload || payload.token !== 'elder' || !payload.inv || payload.inv.ability !== 'agnesP') return;
    if (Number(payload.inv.damage) > 0) {
      E.helpers.healInvestigator(state, payload.inv, 'damage', 1);
      log(state, '艾格尼丝·贝克古神印记：治愈 1 点伤害。');
    }
  });
  E.registerHook('turnEnd', function (state, payload) {
    var inv = payload && payload.inv;
    if (!inv || inv.ability !== 'agnesP' || inv.defeated) return;
    var idx = (inv.hand || []).indexOf('90019');
    if (idx < 0) return;
    inv.hand.splice(idx, 1);
    inv.discard.push('90019');
    log(state, '黑暗回忆：回合结束时仍在手牌，揭示并受到 2 点恐惧。');
    E.helpers.takeHorror(state, inv, 2, { playerCard: true });
  });
  var ELSPETH = '艾尔丝佩丝·鲍丁';
  var FIXED = ['tf_rivertown', 'tf_downtown', 'tf_easttown', 'tf_miskatonic',
    'tf_northside', VELMA, CURIO, 'tf_townhall'];
  var RANDOM = ['tf_exhibit', 'tf_blackcave', 'tf_tracks', 'tf_police'];
  var SYMBOLS = {
    tf_rivertown: ['moon', 'diamond', 'square', 'leaf', 'hourglass'],
    tf_downtown: ['moon', 'train'],
    tf_easttown: ['sun', 'triangle'],
    tf_miskatonic: ['train', 'cross', 'sun', 'square'],
    tf_northside: ['diamond', 'triangle'],
    tf_velma: ['moon'],
    tf_curiositie: ['train'],
    tf_townhall: ['triangle'],
    tf_exhibit: ['diamond'],
    tf_blackcave: ['sun'],
    tf_tracks: ['train'],
    tf_police: ['moon']
  };
  var TEXT_LINKS = { tf_tracks: ['tf_northside'], tf_police: ['tf_easttown'] };

  function linkGraph(locations) {
    var ids = Object.keys(SYMBOLS).filter(function (id) {
      return locations[id] && locations[id].inPlay !== false;
    });
    var graph = {};
    ids.forEach(function (id) { graph[id] = []; });
    function add(a, b) {
      if (!graph[a] || !graph[b] || a === b) return;
      if (graph[a].indexOf(b) < 0) graph[a].push(b);
      if (graph[b].indexOf(a) < 0) graph[b].push(a);
    }
    ids.forEach(function (a, i) {
      ids.slice(i + 1).forEach(function (b) {
        var common = SYMBOLS[a].some(function (s) { return SYMBOLS[b].indexOf(s) >= 0; });
        if (common) add(a, b);
      });
    });
    Object.keys(TEXT_LINKS).forEach(function (id) {
      TEXT_LINKS[id].forEach(function (n) { add(id, n); });
    });
    return graph;
  }

  function log(state, text) { E.helpers.log(state, text); }
  function living(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
  }
  function agnesOf(state) {
    return living(state).filter(function (p) { return p.id === AGNES || /艾格尼丝|Agnes/.test(p.name || ''); })[0] || null;
  }
  function isElspeth(e) { return !!e && (e.elspeth || e.cardId === '90023' || e.name === ELSPETH); }
  function elspethOf(state) { return (state.enemies || []).filter(isElspeth)[0] || null; }
  function memoryLocations(state) {
    return Object.keys(state.locations).filter(function (id) {
      var L = state.locations[id];
      return L && L.inPlay !== false && Number(L.memory) > 0;
    });
  }
  function totalMemories(state) {
    return (Number(state.agnesMemories) || 0) + (Number(state.elspethMemories) || 0);
  }
  function groupSpendClues(state, locId, need) {
    var group = living(state).filter(function (p) { return p.location === locId; });
    var total = group.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    if (total < need) return false;
    var left = need;
    group.forEach(function (p) {
      var take = Math.min(left, Number(p.clues) || 0);
      p.clues -= take;
      left -= take;
    });
    return left === 0;
  }
  function drawBagToken(state, rng) {
    var token = E.helpers.pickToken(state, rng || Math.random);
    var ix = (state.chaos || []).indexOf(token);
    if (ix >= 0) state.chaos.splice(ix, 1);
    return token;
  }
  function returnTokens(state, loc) {
    if (!loc || !Array.isArray(loc.bbTokens)) return;
    loc.bbTokens.forEach(function (t) { state.chaos.push(t); });
    loc.bbTokens = [];
  }
  function tokenMagnitude(state, token) {
    if (token === 'skull') return Math.min(9, Number(state.agnesMemories) || 0);
    if (token === 'cultist') return 2;
    if (token === 'tablet') return 3;
    if (token === 'elder_thing') return 6;
    if (token === 'auto' || token === 'elder' || token === 'elder_sign') return 6;
    var n = Number(token);
    return Number.isFinite(n) ? Math.abs(n) : 0;
  }
  function tokensTotal(state, loc) {
    return (loc && loc.bbTokens ? loc.bbTokens : []).reduce(function (n, t) {
      return n + tokenMagnitude(state, t);
    }, 0);
  }
  function placeMemoryToken(state, loc, rng) {
    if (!loc) return null;
    var token = drawBagToken(state, rng);
    loc.bbTokens = loc.bbTokens || [];
    loc.bbTokens.push(token);
    log(state, '在' + loc.name + '放置混沌标记 ' + token + '（合计强度 ' + tokensTotal(state, loc) + '）。');
    return token;
  }
  function collectMemory(state, who, loc, rng) {
    if (!loc || Number(loc.memory) <= 0) return false;
    loc.memory = 0;
    returnTokens(state, loc);
    if (who === 'agnes') {
      state.agnesMemories = (Number(state.agnesMemories) || 0) + 1;
      log(state, '艾格尼丝从' + loc.name + '收集了 1 个记忆（艾格尼丝 ' + state.agnesMemories + '）。');
    } else {
      state.elspethMemories = (Number(state.elspethMemories) || 0) + 1;
      log(state, '艾尔丝佩丝从' + loc.name + '收集了 1 个记忆（艾尔丝佩丝 ' + state.elspethMemories + '）。');
    }
    checkMemories(state, rng);
    return true;
  }
  function finishBadBlood(state, rng) {
    if (state.phase === 'ended' || state.flags.bbFinished) return;
    state.flags.bbFinished = true;
    var a = Number(state.agnesMemories) || 0;
    var e = Number(state.elspethMemories) || 0;
    if (a > e) {
      state.flags.bbResolution = 'R1';
      E.helpers.endGame(state, 'win',
        'R1 · 血债血偿：艾格尼丝收集了 ' + a + ' 个记忆，艾尔丝佩丝只收集了 ' + e + ' 个。你们夺回了属于她的过去。');
    } else {
      state.flags.bbResolution = 'R2';
      E.helpers.endGame(state, 'lose',
        'R2 · 记忆尽失：艾尔丝佩丝收集了 ' + e + ' 个记忆，艾格尼丝只有 ' + a + ' 个。你们的过去被永远夺走了。');
    }
  }
  function checkMemories(state, rng) {
    if (totalMemories(state) >= 9) {
      state.flags.bbAllMemories = true;
      finishBadBlood(state, rng);
    }
  }

  function elspethPatrolTargets(state) {
    return memoryLocations(state);
  }

  function elspethFrontStats(state, e) {
    if (!isElspeth(e)) return null;
    var n = Math.min(8, Number(state.elspethMemories) || 0);
    return { fight: Math.max(0, 8 - n), evade: Math.max(0, 8 - n) };
  }

  function runElspethBack(state) {
    var e = elspethOf(state);
    if (!e) return;
    log(state, '艾尔丝佩丝翻至背面《胜利与征服》：她无视所在地点，攻击每位调查员。');
    var order = (state.players || []).slice();
    order.forEach(function (p) {
      if (state.phase === 'ended' || p.defeated || p.resigned) return;
      log(state, '艾尔丝佩丝攻击' + p.name + '（伤害 ' + e.damage + '，恐惧 ' + e.horror + '）。');
      E.helpers.takeDamage(state, p, Number(e.damage) || 0);
      if (state.phase === 'ended') return;
      E.helpers.takeHorror(state, p, Number(e.horror) || 0);
    });
    e.exhausted = true;
    e.engaged = false;
    e.engagedWith = [];
    (state.players || []).forEach(function (p) {
      if (p.engagedWith) p.engagedWith = p.engagedWith.filter(function (id) { return id !== e.id; });
    });
    if (state.phase !== 'ended') {
      var agnes = agnesOf(state);
      if (agnes) {
        var canTake = (Number(state.elspethMemories) || 0) > 0;
        state.pendingChoice = {
          id: 'bb-elspeth-back',
          inv: null, invName: '艾格尼丝·贝克',
          title: '胜利与征服',
          text: '选择一项：从艾尔丝佩丝手中夺回 1 个记忆' + (canTake ? '' : '（她还没有记忆，不可选）') + '，或从供应堆获得 2 个线索。',
          options: (canTake
            ? [{ key: 'takeMemory', label: '艾格尼丝夺回 1 个记忆' }]
            : []).concat([{ key: 'gainClues', label: '艾格尼丝获得 2 个线索' }]),
          data: { bbBack: true }
        };
      }
      log(state, '艾尔丝佩丝翻回正面，横置且未交战。');
    }
  }

  /* 遭遇牌：直接复用 TFA 遭遇的二十张，另补 Bad Blood 自带的十张。 */
  E.registerEncounterEffect('bbBloodRitual', function (state, card, rng, inv) {
    if (!inv) return;
    E.helpers.runTestThen(state, 'will', 4, rng, { inv }, function (ok) {
      if (ok) return;
      var e = elspethOf(state);
      if (e) {
        e.doom = (Number(e.doom) || 0) + 1;
        log(state, '血之仪式失败：艾尔丝佩丝获得 1 个毁灭。');
      } else {
        E.helpers.takeHorror(state, inv, 1);
      }
    });
  });
  E.registerEncounterEffect('bbMemoryFog', function (state, card, rng, inv) {
    if (!inv) return;
    var loc = state.locations[inv.location];
    if (!loc || !Number(loc.memory)) {
      E.helpers.takeHorror(state, inv, 2);
      log(state, '记忆之雾：所在地点没有记忆，你受到 2 点恐惧。');
      return;
    }
    if (!loc.bbFog) {
      loc.bbFog = true;
      loc.investigateCost = (Number(loc.investigateCost) || 1) + 1;
      log(state, '记忆之雾笼罩' + loc.name + '：调查多花 1 个行动。');
    }
  });
  E.registerEncounterEffect('bbOldDebt', function (state, card, rng, inv) {
    if (!inv) return;
    var n = Math.min(3, Number(inv.resources) || 0);
    inv.resources -= n;
    if (n < 3) E.helpers.takeHorror(state, inv, 3 - n);
    log(state, '旧日血债：弃掉 ' + n + ' 个资源' + (n < 3 ? '，受到 ' + (3 - n) + ' 点恐惧' : '') + '。');
  });

  var s = {
    id: 'oa_90020',
    cardId: '90020',
    chapter: 'Parallel Investigators · 独立剧本',
    campaign: 'Parallel · 官方剧本',
    name: '血海深仇', subtitle: 'Bad Blood', englishName: 'Bad Blood',
    order: 900200, xp: 0,
    fidelity: 'manual',
    start: VELMA, startLabel: '进入维尔玛小餐馆',
    intro: '阿卡姆的街道之下埋着一段不属于你的记忆。艾尔丝佩丝·鲍丁也记得它，而且她绝不会让给你。',
    how: '官方挑战剧本手工化：艾格尼丝·贝克强制参战，不能撤退。8 个固定地点 + 1 个从 TFA 计划背面随机选出的地点，共 9 处记忆。每位在场地点的调查员以 2 线索/人的组队费用让艾格尼丝收集当地记忆；艾尔丝佩丝则在敌军阶段结束时用混沌标记争夺记忆。9 个记忆全部归属后按 艾格尼丝/艾尔丝佩丝 的数量进入 R1/R2。',
    locations: {
      tf_rivertown: { cardId: '01125', name: '河岸城', shroud: 1, clues: 1, x: 50, y: 82, inPlay: true, memory: 1, traits: '阿卡姆. 中心' },
      tf_downtown: { cardId: '01130', name: '商业区', shroud: 3, clues: 1, x: 30, y: 62, inPlay: true, memory: 1, traits: '阿卡姆' },
      tf_easttown: { cardId: '01132', name: '东城区', shroud: 2, clues: 1, x: 72, y: 62, inPlay: true, memory: 1, traits: '阿卡姆' },
      tf_miskatonic: { cardId: '01129', name: '米斯卡塔尼克大学', shroud: 4, clues: 2, x: 27, y: 34, inPlay: true, memory: 1, traits: '阿卡姆' },
      tf_northside: { cardId: '01134', name: '北区', shroud: 3, clues: 2, x: 52, y: 22, inPlay: true, memory: 1, traits: '阿卡姆' },
      tf_velma: { cardId: '04141', name: '维尔玛小餐馆', shroud: 2, clues: 0, x: 12, y: 50, inPlay: true, memory: 1, traits: '阿卡姆',
        ability: { label: '打听消息', cost: 3, once: 'tfVelmaUsed', text: '从供应堆获得 2 个线索。', ops: [{ clue: 2, fromPool: true }] } },
      tf_curiositie: { cardId: '04142', name: '珍品店', shroud: 2, clues: 2, x: 45, y: 48, inPlay: true, memory: 1, traits: '阿卡姆' },
      tf_townhall: { cardId: '04143', name: '市政厅', shroud: 4, clues: 1, x: 52, y: 8, inPlay: true, memory: 1, traits: '阿卡姆' },
      tf_exhibit: { cardId: '04117b', name: '埃兹特里展厅', shroud: 2, clues: 2, x: 10, y: 28, inPlay: false, memory: 1, traits: '米斯卡塔尼克. 展览' },
      tf_blackcave: { cardId: '04133b', name: '幽暗洞穴', shroud: 2, clues: 3, x: 18, y: 8, inPlay: false, memory: 1, traits: '洞穴' },
      tf_tracks: { cardId: '04128b', name: '火车轨道', shroud: 1, clues: 3, x: 84, y: 14, inPlay: false, memory: 1, traits: '阿卡姆' },
      tf_police: { cardId: '04126b', name: '阿卡姆警察局', shroud: 2, clues: 3, x: 82, y: 44, inPlay: false, memory: 1, traits: '阿卡姆' }
    },
    enemies: {
      tfCultist: { card: '04095', name: '兄弟会异教徒', fight: 2, evade: 2, health: 3, damage: 1, horror: 1, hunter: true, cultist: true, doomStatBonus: true, doomOnAttack: true, traits: '人形. 邪教徒' },
      tfAcolyte: { card: '01169', name: '祭司', fight: 3, evade: 2, health: 1, damage: 1, horror: 0, cultist: true, doom: 1, spawn: '任意无人地点', traits: '人形. 邪教徒' },
      tfWizard: { card: '01170', name: '密会巫师', fight: 4, evade: 2, health: 2, damage: 1, horror: 0, cultist: true, retaliate: true, spawn: '任意无人地点', doomOnSelfAtMythosEnd: true, traits: '人形. 邪教徒' },
      tfNightgaunt: { card: '01172', name: '狩猎中的夜魇', fight: 3, evade: 1, health: 4, damage: 1, horror: 1, hunter: true, monster: true, doubleEvadePenalty: true, traits: '怪物. 夜魇' },
      bbElspeth: {
        card: '90023', name: ELSPETH, fight: 8, evade: 8, health: 4, damage: 2, horror: 2,
        alert: true, retaliate: true, noAutoEvade: true, defeatHealsFully: true, unique: true, elite: true,
        victory: 0, patrolTarget: elspethPatrolTargets, patrolChoice: true, traits: '人形. 女巫. 精英',
        text: '警戒。反击。巡逻（最近的记忆地点，若多个由主调查员选择）。不能被自动躲避。每收集 1 个记忆：-1 战/-1 闪。将被击败时：改为完全治愈、翻至背面结算《胜利与征服》，然后翻回正面、横置且未交战。'
      }
    },
    encounters: [
      { id: '04144', effect: 'tfSecretKept', quantity: 3, peril: true },
      { id: '04145', effect: 'tfNobodysHome', quantity: 2, surgeIfNoClues: true },
      { id: '04146', effect: 'tfConspiracy', quantity: 2 },
      { key: 'tfCultist', id: '04095', quantity: 2 },
      { id: '04096', effect: 'tfShadowed', quantity: 2, surgeIf: 'noCultistInPlay' },
      { id: '04097', effect: 'tfWordsOfPower', quantity: 2 },
      { id: '01135', effect: 'tfHuntingShadow', quantity: 3, peril: true },
      { id: '01136', effect: 'tfFalseLead', quantity: 2, surgeIfNoClues: true },
      { key: 'tfAcolyte', id: '01169', quantity: 3 },
      { key: 'tfWizard', id: '01170', quantity: 1 },
      { id: '01171', effect: 'tfMysteriousChanting', quantity: 2 },
      { key: 'tfNightgaunt', id: '01172', quantity: 2 },
      { id: '01173', effect: 'tfOnWings', quantity: 2 },
      { id: '01174', effect: 'tfLockedDoor', quantity: 2 }
    ],
    act: [{
      id: '90022', cardId: '90022', name: '回忆之路', label: '第1幕 · 回忆之路',
      clues: 0, requiresFlag: 'bbAllMemories', requiresText: '必须收集全部 9 个记忆',
      text: '[快速]调查员们组队花费每调查员2个线索：艾格尼丝收集所在地点的一个记忆。\n目标 - 收集的记忆比艾尔丝佩丝多。当所有9个记忆都被收集后，推进。'
    }],
    agenda: [{
      id: '90021', cardId: '90021', name: '希波波瑞恩之血', label: '议程1 · 希波波瑞恩之血',
      doom: 8, terminal: true, resolution: 'R2', resolutionTitle: '记忆尽失',
      text: '强制 - 敌军阶段结束时：重整艾尔丝佩丝。如果她在有记忆的地点：揭示1个随机混沌标记并放在该地点。没有记忆地点上的标记回到袋中。若该地点标记的绝对值合计至少为6：标记回到袋中，艾尔丝佩丝收集该记忆并翻至背面结算《胜利与征服》，然后翻回正面。\n强制 - 如果艾格尼丝·贝克被击败：进入R2。'
    }],
    resolutions: {
      R1: { label: 'R1 · 血债血偿', result: 'win', text: '艾格尼丝夺回了比艾尔丝佩丝更多的记忆。过去重新属于她。', flags: { bbBloodPaid: true } },
      R2: { label: 'R2 · 记忆尽失', result: 'lose', text: '艾尔丝佩丝夺走了更多记忆。艾格尼丝只记得空白。', flags: { bbMemoryLost: true } }
    },
    canResign: false,
    chaosBag: ['+1', '0', '0', '-1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto', 'elder'],
    tokenRules: {
      skull: function (state) { return -(Number(state.agnesMemories) || 0); },
      cultist: -2,
      tablet: -3,
      elder_thing: -6,
      elder: 1
    },
    agnesMemories: 0,
    elspethMemories: 0
  };
  s.setup = (s.setup || []).concat([
    { op: 'log', text: '开局：8 个固定地点入场，并从 TFA 计划背面随机加入第 9 个记忆地点；艾格尼丝·贝克必须参战且不能撤退。' }
  ]);

  s.enemyFightBonus = function (state, e) {
    var f = elspethFrontStats(state, e);
    return f ? f.fight - (Number(e.fight) || 0) : 0;
  };
  s.enemyEvadeBonus = function (state, e) {
    var f = elspethFrontStats(state, e);
    return f ? f.evade - (Number(e.evade) || 0) : 0;
  };

  /* ---------------- 开局 ---------------- */
  s.hooks = s.hooks || {};
  s.hooks.setup = function (state, payload) {
    var rng = (payload && payload.rng) || Math.random;
    var candidates = RANDOM.slice();
    for (var i = candidates.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = candidates[i]; candidates[i] = candidates[j]; candidates[j] = t;
    }
    var picked = candidates[0];
    state.flags.bbRandomLocation = picked;
    Object.keys(state.locations).forEach(function (id) {
      var L = state.locations[id];
      if (!L) return;
      L.memory = 1;
      L.bbTokens = [];
      L.inPlay = FIXED.indexOf(id) >= 0 || id === picked;
      L.revealed = L.inPlay;
      L.clues0 = Number(L.clues) || 0;
      L.links = [];
    });

    var graph = linkGraph(state.locations);
    Object.keys(graph).forEach(function (id) {
      var L = state.locations[id];
      if (!L || L.inPlay === false) return;
      L.links = graph[id].slice();
    });
    Object.keys(graph).forEach(function (id) {
      var L = state.locations[id];
      if (!L || L.inPlay === false) return;
      L.links.forEach(function (n) {
        var N = state.locations[n];
        if (!N || N.inPlay === false) return;
        if (!Array.isArray(N.links)) N.links = [];
        if (N.links.indexOf(id) < 0) N.links.push(id);
      });
    });

    living(state).forEach(function (p) { p.location = VELMA; });
    state.agnesMemories = 0;
    state.elspethMemories = 0;
    state.flags.bbFinished = false;
    state.flags.bbResolution = null;

    var e = E.helpers.spawnEnemy(state, 'bbElspeth', CURIO);
    if (e) {
      e.elspeth = true;
      e.fight = 8;
      e.evade = 8;
      log(state, '艾尔丝佩丝·鲍丁在珍品店开始巡逻。');
    }
    if (!agnesOf(state)) log(state, '警告：本剧本要求艾格尼丝·贝克参战，当前队伍中没有艾格尼丝。');
    log(state, '设置：9 处记忆分别位于 8 个固定地点与随机选出的' + state.locations[picked].name + '。');
  };

  /* ---------------- 记忆行动 ---------------- */
  s.locationAbilitiesFor = function (state, loc, inv) {
    if (!loc || !inv || Number(loc.memory) <= 0 || state.act.stage !== 1 || state.flags.bbFinished) return [];
    var agnes = agnesOf(state);
    if (!agnes || agnes.location !== loc.id) return [];
    var group = living(state).filter(function (p) { return p.location === loc.id; });
    var need = Math.max(1, group.length * 2);
    return [{
      label: '快速：组队花 ' + need + ' 线索，艾格尼丝收集本地点的记忆',
      cost: 0,
      can: function (st, who, at) {
        if (st.pendingChoice) return '先处理当前选择';
        var total = living(st).filter(function (p) { return p.location === at.id; })
          .reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
        if (total < need) return '本地点线索不足 ' + need;
        return null;
      },
      use: function (st, who, at) {
        if (!groupSpendClues(st, at.id, need)) return { ok: false, msg: '本地点线索不足 ' + need };
        var ok = collectMemory(st, 'agnes', at, st.rng || Math.random);
        return ok ? { ok: true, text: '艾格尼丝收集了' + at.name + '的记忆' } : { ok: false, msg: '这里没有记忆' };
      }
    }];
  };

  /* ---------------- 敌军阶段结束：艾尔丝佩丝争夺 ---------------- */
  s.hooks.enemyPhaseEnd = function (state) {
    if (state.flags.bbFinished || state.phase === 'ended') return;
    Object.keys(state.locations).forEach(function (id) {
      var L = state.locations[id];
      if (L && L.inPlay !== false && Number(L.memory) <= 0) returnTokens(state, L);
    });
    var e = elspethOf(state);
    if (!e) return;
    e.exhausted = false;
    var loc = state.locations[e.location];
    if (!loc || Number(loc.memory) <= 0) {
      log(state, '艾尔丝佩丝所在地点没有记忆，她的争夺没有进展。');
      return;
    }
    placeMemoryToken(state, loc, state.rng || Math.random);
    if (tokensTotal(state, loc) >= 6) {
      log(state, '标记合计达到 6：艾尔丝佩丝收集了' + loc.name + '的记忆。');
      collectMemory(state, 'elspeth', loc, state.rng || Math.random);
      if (state.phase !== 'ended') runElspethBack(state);
      checkMemories(state, state.rng || Math.random);
    }
  };

  /* ---------------- elder_thing：艾格尼丝可选承伤 ---------------- */
  s.testTokenOptions = function (state, flow, inv) {
    if (!flow || flow.token !== 'elder_thing' || !inv) return [];
    if (!(inv.id === AGNES || /艾格尼丝|Agnes/.test(inv.name || ''))) return [];
    if (flow.bbElderThingDone) return [];
    var out = [];
    for (var n = 1; n <= 3; n++) {
      out.push({ key: 'scn:bbElder:' + n, label: '承受 ' + n + ' 点伤害，本次检定 +' + (n * 2) });
    }
    return out;
  };
  s.testTokenChoice = function (state, flow, inv, choice) {
    var m = /^scn:bbElder:(\d+)$/.exec(String(choice || ''));
    if (!m || !flow || !inv) return;
    var n = Math.max(0, Math.min(3, Number(m[1]) || 0));
    if (!n || flow.bbElderThingDone) return;
    flow.bbElderThingDone = true;
    flow.bonus = (Number(flow.bonus) || 0) + n * 2;
    log(state, '古神之物：艾格尼丝承受 ' + n + ' 点伤害，本次检定 +' + (n * 2) + '。');
    E.helpers.takeDamage(state, inv, n);
  };

  /* ---------------- 检定标记 ---------------- */
  s.hooks.testResolved = function (state, payload) {
    if (!payload || !payload.inv) return;
    var e = elspethOf(state);
    if (!e) return;
    if (payload.token === 'cultist' && !e.exhausted) {
      e.exhausted = false;
      log(state, '异教徒标记：艾尔丝佩丝重整。');
    }
    if (payload.token === 'tablet' && !payload.success) {
      var loc = state.locations[e.location];
      if (loc && Number(loc.memory) > 0) {
        log(state, '石板标记检定失败：艾尔丝佩丝所在地点有记忆，在那里放置 1 个混沌标记。');
        placeMemoryToken(state, loc, state.rng || Math.random);
        if (tokensTotal(state, loc) >= 6) {
          collectMemory(state, 'elspeth', loc, state.rng || Math.random);
          if (state.phase !== 'ended') runElspethBack(state);
        }
      }
    }
  };

  /* ---------------- 艾尔丝佩丝背面：玩家二选一 ---------------- */
  s.hooks.choiceResolved = function (state, payload) {
    if (!payload || !payload.data || !payload.data.bbBack) return;
    var agnes = agnesOf(state);
    if (!agnes) return;
    if (payload.choice === 'takeMemory' && (Number(state.elspethMemories) || 0) > 0) {
      state.elspethMemories -= 1;
      state.agnesMemories = (Number(state.agnesMemories) || 0) + 1;
      log(state, '背面结算：艾格尼丝从艾尔丝佩丝手中夺回 1 个记忆（艾格尼丝 ' + state.agnesMemories
        + '，艾尔丝佩丝 ' + state.elspethMemories + '）。');
    } else {
      E.helpers.gainClues(state, agnes, 2);
      log(state, '背面结算：艾格尼丝从供应堆获得 2 个线索。');
    }
    checkMemories(state, state.rng || Math.random);
  };

  /* ---------------- 艾尔丝佩丝被击败：翻面 ---------------- */
  s.hooks.enemyWouldBeDefeated = function (state, payload) {
    var e = payload && payload.enemy;
    if (!isElspeth(e)) return;
    payload.prevented = true;
    e.health = e.maxHealth;
    e.exhausted = true;
    e.engaged = false;
    e.engagedWith = [];
    log(state, '艾尔丝佩丝将被击败：改为完全治愈并翻至背面《胜利与征服》。');
    runElspethBack(state);
  };

  /* ---------------- 艾格尼丝被击败：R2 ---------------- */
  s.hooks.investigatorDefeated = function (state, payload) {
    var inv = payload && payload.inv;
    if (!inv || state.flags.bbFinished) return;
    if (inv.id === AGNES || /艾格尼丝|Agnes/.test(inv.name || '')) {
      state.flags.bbResolution = 'R2';
      state.flags.bbFinished = true;
      E.helpers.endGame(state, 'lose', 'R2 · 记忆尽失：艾格尼丝·贝克被击败，她的过去再也无法找回。');
    }
  };

  /* ---------------- 经验 ---------------- */
  s.hooks.end = function (state) {
    var a = Number(state.agnesMemories) || 0;
    var victory = Number(state.victoryPoints) || 0;
    if (a > 0 || (state.players || []).some(function (p) { return p.id === AGNES; })) {
      state.xpAward = Math.max(state.xpAward || 0, victory, a);
      state.xpAwardNote = '艾格尼丝获得胜利区与已收集记忆中的较高者（' + Math.max(victory, a) + '）。';
    }
  };

  /* ---------------- 界面状态 ---------------- */
  s.requiredInvestigators = [AGNES, AGNES_P];
  s.actProgress = function (state) {
    var total = Math.min(9, totalMemories(state));
    return { text: '记忆 ' + total + ' / 9', value: total, max: 9 };
  };
  s.statusFor = function (state) {
    var a = Number(state.agnesMemories) || 0;
    var e = Number(state.elspethMemories) || 0;
    var tokens = Object.keys(state.locations || {}).reduce(function (n, id) {
      var L = state.locations[id];
      return n + (L && L.inPlay !== false && L.bbTokens ? L.bbTokens.length : 0);
    }, 0);
    return [
      '艾格尼丝记忆 ' + a + '/9',
      '艾尔丝佩丝记忆 ' + e + '/9',
      '记忆合计 ' + (a + e) + '/9',
      '地点混沌标记 ' + tokens
    ];
  };

  E.registerContent({
    enemies: s.enemies,
    scenarios: { oa_90020: s }
  });
})();

