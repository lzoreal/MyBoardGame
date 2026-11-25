/* The Doom of Arkham Pt II（11688a）1:1 手工化 */
(function () {
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var H = E.helpers;

  var N = {
    north: '01134', downA: '01130', downB: '01131', east: '01132',
    uni: '01129', river: '11696', hosp: '01128',
    southA: '01126', southB: '01127', westRoof: '11699', eastRoof: '11700'
  };
  var R = { north: '11692', down: '11693', east: '11694', uni: '11695', hosp: '11697', south: '11698' };
  var CORE_NORMAL = [N.north, N.downA, N.downB, N.east, N.uni, N.hosp, N.southA, N.southB];
  var RUIN_IDS = [R.north, R.down, R.east, R.uni, R.hosp, R.south];
  var RID = { '01134': R.north, '01130': R.down, '01131': R.down, '01132': R.east, '01129': R.uni, '01128': R.hosp, '01126': R.south, '01127': R.south };
  var ROOFS = [N.westRoof, N.eastRoof];
  var CTH_IDS = ['11702', '11703', '11704'];
  var CTH = [
    { key: 'sep2Wings', cardId: '11702', name: '克苏鲁（陈腐之翼）', damage: 1, horror: 1, alert: true, retaliate: false, victory: 2 },
    { key: 'sep2Face', cardId: '11703', name: '克苏鲁（凶狠之面）', damage: 0, horror: 1, alert: true, retaliate: true, victory: 5 },
    { key: 'sep2Claw', cardId: '11704', name: '克苏鲁（邪恶之爪）', damage: 1, horror: 0, alert: false, retaliate: true, victory: 2 }
  ];
  var CTHULHU_DECK = [
    '11705', '11705', '11706', '11706', '11707', '11707', '11708', '11708',
    '11709', '11710', '11711', '11711', '11712', '11712', '11713',
    '11714', '11714', '11715'
  ];
  var ARTIFACTS = [
    { key: 'sepBarrier', cardId: '11552', name: '屏障节点' },
    { key: 'sepMask', cardId: '11582', name: '骇人“面具”' },
    { key: 'sepTablet', cardId: '11611', name: '潮汐碑匾' },
    { key: 'sepShard', cardId: '11638', name: '伊库勒刻特碎片' },
    { key: 'sepClaw', cardId: '11672a', name: '黑曜石之爪' }
  ];

  function log(state, text) { H.log(state, text); }
  function living(state) { return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; }); }
  function locOf(state, id) { return (state.locations || {})[id]; }
  function playersAt(state, id) { return living(state).filter(function (p) { return p.location === id; }); }
  function playerCount(state) { return Math.max(1, (state.players || []).length); }
  function artifactLimit(state) {
    var n = Number(state.flags && (state.flags.tdcArtifactCount || state.flags.sep2Artifacts));
    if (!n) return ARTIFACTS.length;
    return Math.max(1, Math.min(ARTIFACTS.length, n));
  }
  function wrath(state) { return Math.max(1, Number(state.flags.sep2Wrath) || 2); }
  function cthLoc(state) { return state.flags.sep2CthulhuLoc || N.river; }
  function cthulhu(state) {
    return (state.enemies || []).filter(function (e) {
      return CTH_IDS.indexOf(String(e.cardId)) >= 0 && Number(e.health) > 0;
    });
  }
  function cthulhuAll(state) {
    return (state.enemies || []).filter(function (e) { return CTH_IDS.indexOf(String(e.cardId)) >= 0; });
  }
  function victoryCthulhu(state) {
    return (state.victoryDisplay || []).filter(function (v) { return CTH_IDS.indexOf(String(v.cardId)) >= 0; }).length;
  }
  function sigilCount(state) {
    return Object.keys(state.locations || {}).filter(function (id) {
      var l = state.locations[id];
      return l && l.inPlay !== false && (Number(l.sigilCount) || (l.sigil ? 1 : 0)) > 0;
    }).length;
  }
  function ruinedCount(state) {
    return Object.keys(state.locations || {}).filter(function (id) {
      var l = state.locations[id]; return l && l.inPlay !== false && l.ruined === true;
    }).length;
  }
  function shuffled(arr, rng) {
    var a = arr.slice(); var r = rng || Math.random;
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function randomDiscard(state, p) {
    if (!p || !p.hand || !p.hand.length) return null;
    var ix = Math.floor((state.rng || Math.random)() * p.hand.length);
    var id = p.hand.splice(ix, 1)[0];
    p.discard = p.discard || []; p.discard.push(id);
    log(state, p.name + ' 随机弃掉1张手牌。');
    return id;
  }
  function storyArtifact(state, inv) {
    return (state.storyAssets || []).find(function (a) {
      return a.isArtifact && String(a.controller) === String(inv.id);
    });
  }
  function locAttachment(state, cardId, locId) {
    return (state.attachments || []).find(function (a) {
      return String(a.cardId) === String(cardId) && a.targetType === 'location'
        && String(a.targetId) === String(locId);
    });
  }
  function playerAttachment(state, cardId, inv) {
    return (state.attachments || []).find(function (a) {
      return String(a.cardId) === String(cardId) && a.targetType === 'player'
        && String(a.targetId) === String(inv.id);
    });
  }
  function removePlayerAttachment(state, cardId, inv) {
    state.attachments = (state.attachments || []).filter(function (a) {
      return !(String(a.cardId) === String(cardId) && a.targetType === 'player'
        && String(a.targetId) === String(inv.id));
    });
  }
  function syncCthulhu(state) {
    var w = wrath(state);
    cthulhuAll(state).forEach(function (e) {
      e.fight = w; e.evade = w;
      e.maxHealth = 2 * playerCount(state);
      e.health = Math.min(Number(e.health) || e.maxHealth, e.maxHealth);
    });
  }
  function inPlayLocs(state) {
    return Object.keys(state.locations || {}).filter(function (id) {
      var l = state.locations[id]; return l && l.inPlay !== false;
    }).map(function (id) { return state.locations[id]; });
  }
  function bfs(state, fromId, predicate) {
    var q = [fromId], seen = {}; seen[fromId] = 0;
    while (q.length) {
      var id = q.shift(), l = locOf(state, id); if (!l) continue;
      if (id !== fromId && predicate(l)) return l;
      (l.links || []).forEach(function (nx) {
        var nl = locOf(state, nx);
        if (!nl || nl.inPlay === false || seen[nx] != null) return;
        seen[nx] = seen[id] + 1; q.push(nx);
      });
    }
    return null;
  }
  function nearestFloodable(state, fromId) {
    var hit = bfs(state, fromId, function (l) {
      return ROOFS.indexOf(String(l.id)) < 0 && (Number(l.flood) || 0) < 2;
    });
    return hit && hit.id;
  }
  function nearestRoof(state, fromId) {
    var best = null, bestD = 999;
    ROOFS.forEach(function (id) {
      var l = locOf(state, id); if (!l || l.inPlay === false) return;
      var d = distance(state, fromId, id);
      if (d >= 0 && d < bestD) { bestD = d; best = l; }
    });
    return best;
  }
  function distance(state, from, to) {
    var q = [[from, 0]], seen = {}; seen[from] = 1;
    while (q.length) {
      var cur = q.shift(), id = cur[0], d = cur[1];
      if (id === to) return d;
      var l = locOf(state, id); if (!l) continue;
      (l.links || []).forEach(function (nx) {
        if (seen[nx] || !locOf(state, nx)) return;
        seen[nx] = 1; q.push([nx, d + 1]);
      });
    }
    return -1;
  }
  function moveCthulhu(state, to) {
    state.flags.sep2CthulhuLoc = to;
    (state.enemies || []).filter(function (e) { return CTH_IDS.indexOf(String(e.cardId)) >= 0 || String(e.cardId) === '11701'; }).forEach(function (e) { e.location = to; });
    log(state, '克苏鲁移动到 ' + (locOf(state, to) || {}).name + '。');
  }
  function cthulhuPatrol(state) {
    var to = nearestFloodable(state, cthLoc(state));
    if (to && String(to) !== String(cthLoc(state))) {
      moveCthulhu(state, to); state.flags.sep2MovedThisRound = true;
    }
  }
  function spawnCthulhu(state, enraged) {
    CTH.forEach(function (c) {
      var e = H.spawnEnemy(state, c.key, cthLoc(state));
      if (!e) return;
      e.cardId = c.cardId; e.name = c.name; e.victory = c.victory;
      e.damage = c.damage; e.horror = c.horror;
      e.alert = c.alert; e.retaliate = c.retaliate;
      e.massive = true; e.noAoO = true; e.cannotMove = true;
      e.enraged = !!enraged;
      e.cannotDefeat = !enraged;
      e.health = 2 * playerCount(state); e.maxHealth = 2 * playerCount(state);
      e.patrolTarget = function (st) {
        var id = nearestFloodable(st, cthLoc(st));
        return id ? [id] : [];
      };
      e.patrolChoice = false;
    });
    syncCthulhu(state);
  }
  function clearCthulhu(state) {
    var vic = (state.victoryDisplay || []).filter(function (v) { return CTH_IDS.indexOf(String(v.cardId)) >= 0; });
    vic.forEach(function (v) { state.victoryXp = Math.max(0, (Number(state.victoryXp) || 0) - (Number(v.victory) || 0)); });
    state.victoryDisplay = (state.victoryDisplay || []).filter(function (v) { return CTH_IDS.indexOf(String(v.cardId)) < 0; });
    state.enemies = (state.enemies || []).filter(function (e) { return CTH_IDS.indexOf(String(e.cardId)) < 0; });
  }
  function returnCthulhu(state, enraged, ignoreForced) {
    clearCthulhu(state);
    state.flags.sep2IgnoreFlipForced = !!ignoreForced;
    spawnCthulhu(state, !!enraged);
    state.flags.sep2IgnoreFlipForced = false;
  }
  function flipCthulhu(state, e, inv, ignoreForced) {
    if (!e || e.enraged) return;
    e.enraged = true; e.cannotDefeat = false;
    e.health = 2 * playerCount(state); e.maxHealth = 2 * playerCount(state);
    syncCthulhu(state);
    log(state, e.name + ' 翻至狂怒面。');
    if (ignoreForced || state.flags.sep2IgnoreFlipForced) return;
    if (String(e.cardId) === '11702') {
      log(state, '陈腐之翼的强制：抽取克苏鲁牌库顶。');
      drawCthulhuCard(state);
    } else if (String(e.cardId) === '11703') {
      if (inv) randomDiscard(state, inv);
    } else if (String(e.cardId) === '11704') {
      e.doom = (Number(e.doom) || 0) + 1;
      log(state, '邪恶之爪的强制：在自身上放置1个毁灭标记。');
    }
  }
  function refillClues(state) {
    inPlayLocs(state).forEach(function (l) {
      if (l.revealed && !l.victory) {
        l.clues = Math.max(Number(l.clues) || 0, Number(l.baseClues) || Number(l.clues) || 1);
      }
    });
  }
  function checkFinal(state) {
    if (!state.flags.sep2FinalSeal || state.phase === 'ended') return;
    if (victoryCthulhu(state) >= 3 && sigilCount(state) >= 5) {
      var ruined = ruinedCount(state);
      state.flags.tdcTraumaPhysical = ruined <= 5 ? 1 : 2;
      state.flags.tdcTraumaMental = ruined <= 5 ? 1 : 2;
      if (ruined > 5) state.xpAwardOverride = 5;
      H.endGame(state, 'win', ruined <= 5
        ? 'R2：克苏鲁被驱除，阿卡姆大部分街区幸存。每位调查员承受1点物理创伤和1点精神创伤。'
        : 'R3：克苏鲁被驱除，但阿卡姆几乎全毁。每位调查员承受2点物理创伤和2点精神创伤，并额外获得5点经验。');
    }
  }
  function beginFinalSeal(state) {
    state.flags.sep2FinalSeal = true;
    state.flags.sep2Wrath = playerCount(state) <= 2 ? 4 : 5;
    clearCthulhu(state);
    state.flags.sep2IgnoreFlipForced = true;
    spawnCthulhu(state, true);
    state.flags.sep2IgnoreFlipForced = false;
    // 每位调查员可以控制1张放在一边的盟友剧情支援，本场景不占盟友槽。
    var allies = (state.storyAssets || []).filter(function (a) { return !a.isArtifact; });
    allies.forEach(function (a, i) {
      var p = state.players[i];
      if (p) { a.controller = p.id; a.location = p.location; a.noSlot = true; }
    });
    refillClues(state);
    state.act = H.actState({
      stage: 3, cardId: '11691b', name: '最后的封印', label: '幕2 · 最后的封印', clues: 0,
      text: '行动：花费1[每调查员]个线索并将你控制的一个[[神器]]支援放入胜利区：在你的地点放置1个咒印。目标：每个[[克苏鲁]]敌人都在胜利区，且有5个地点有咒印。'
    });
    state.agenda.stage = 2; state.agenda.cardId = '11691b';
    state.agenda.label = '议程2 · 最后的封印'; state.agenda.name = '最后的封印';
    state.agenda.max = 10; state.agenda.doom = playerCount(state);
    state.agenda.text = '强制：敌军阶段结束时抽取克苏鲁牌库顶。目标：每个[[克苏鲁]]敌人都在胜利区且有5个地点有咒印。';
    if (state.flags.sep2HopeFades) {
      state.flags.sep2HopeFades = false;
      H.releaseSealedToken(state, { cardId: '11715', targetId: 'sep2Hope' });
      log(state, '希望破灭被弃掉，封印的标记释放。');
    }
    log(state, '进入最后的封印：克苏鲁之怒设为 ' + wrath(state) + '，3个克苏鲁敌人翻至狂怒面（忽略翻面强制）。');
  }
  function resolveActBack(state) {
    if (victoryCthulhu(state) < 3 || state.phase === 'ended') return;
    var f = wrath(state) + 1;
    state.flags.sep2Wrath = f;
    if (state.act.cardId === '11690') {
      if (f >= 5) {
        state.flags.tdcTraumaPhysical = 3; state.flags.tdcTraumaMental = 3;
        H.endGame(state, 'win', 'R1：历经苦战，克苏鲁退回密斯卡托尼克河。阿卡姆暂时获救；每位调查员承受3点物理创伤和3点精神创伤。');
        return;
      }
      returnCthulhu(state, false);
      log(state, '回击：胜利区克苏鲁返回版图非狂怒面，克苏鲁之怒提升到 ' + f + '；翻回幕1。');
      state.act = H.actState({
        stage: 1, cardId: '11690', name: '回击！', label: '幕1 · 回击！', clues: 0,
        text: '快速：你地点的攻击期间花费1线索，该攻击+1伤害（每次攻击一次）。目标：轮末胜利区有3个克苏鲁敌人时推进。'
      });
      return;
    }
    if (f <= 3) {
      returnCthulhu(state, false);
      log(state, '驱除他：克苏鲁之怒为 ' + f + '，翻回幕1并继续。');
      return;
    }
    beginFinalSeal(state);
  }
  function agendaBack(state) {
    var target = bfs(state, cthLoc(state), function (l) {
      return l.inPlay !== false && l.ruined !== true && (Number(l.flood) || 0) >= 2 && ROOFS.indexOf(String(l.id)) < 0;
    });
    var swapped = false;
    if (target) {
      var oldId = String(target.id), newId = RID[oldId] || null;
      var lowered = Math.max(0, (Number(target.flood) || 0) - 1);
      if (newId && locOf(state, newId)) {
        var old = locOf(state, oldId), neu = locOf(state, newId);
        neu.inPlay = true; neu.revealed = false; neu.ruined = true;
        neu.flood = lowered; neu.clues = 0; neu.sigilCount = 0; neu.sigil = false;
        neu.x = old.x; neu.y = old.y; neu.name = old.name;
        neu.links = (old.links || []).map(function (x) { return x === oldId ? newId : x; });
        neu.baseClues = 1;
        Object.keys(state.locations || {}).forEach(function (id) {
          var l = state.locations[id];
          if (l && l.links) l.links = l.links.map(function (x) { return x === oldId ? newId : x; });
        });
        old.inPlay = false; old.revealed = false;
        moveCthulhu(state, newId);
        swapped = true;
        log(state, '诡镇末日：' + old.name + ' 被替换为毁坏版本并翻至未揭示面。');
      }
    }
    if (ruinedCount(state) >= 7) {
      living(state).forEach(function (p) { p.defeated = true; });
      H.endGame(state, 'lose', '阿卡姆的7个地点全部被毁，全体调查员阵亡。');
      return;
    }
    if (!swapped) drawCthulhuCard(state);
    refillClues(state);
    var aside = state.flags.sep2StarSpawnSetAside || [];
    if (aside.length) {
      var ss = aside.splice(Math.floor((state.rng || Math.random)() * aside.length), 1)[0];
      var defs = (s.enemies || {})[ss] || {};
      state.encounter = state.encounter || { deck: [], discard: [] };
      state.encounter.deck.push({ key: ss, cardId: defs.cardId, name: defs.name, enemy: ss });
      state.encounter.deck = shuffled((state.encounter.deck || []).concat(state.encounter.discard || []), state.rng || Math.random);
      state.encounter.discard = [];
      log(state, '诡镇末日：1张星之眷族敌人与遭遇弃牌堆混洗回遭遇牌库。');
    }
    state.flags.sep2StarSpawnReturned = true;
    state.agenda.stage = 3; state.agenda.label = '议程1背面 · 诡镇末日'; state.agenda.name = '诡镇末日';
    state.agenda.max = 0; state.agenda.doom = 0;
    state.agenda.text = '本议程已翻面。克苏鲁继续在阿卡姆行动。';
    log(state, '诡镇末日翻面，遭遇弃牌堆与星之眷族敌人混洗回遭遇牌库。');
  }
  function drawCthulhuCard(state) {
    var deck = state.flags.sep2CthulhuDeck || [];
    if (!deck.length) {
      deck = shuffled(state.flags.sep2CthulhuDiscard || [], state.rng || Math.random);
      state.flags.sep2CthulhuDiscard = [];
    }
    if (!deck.length) return null;
    var key = deck.pop();
    state.flags.sep2CthulhuDeck = deck;
    var disc = state.flags.sep2CthulhuDiscard = state.flags.sep2CthulhuDiscard || [];
    disc.push(key);
    var names = {
      '11705': '无情冲锋', '11706': '飓风之力', '11707': '骇人狂风', '11708': '惊骇目光',
      '11709': '毁灭殆尽', '11710': '第五只眼', '11711': '地震践踏', '11712': '惊悚呼唤',
      '11713': '心灵呵斥', '11714': '潮起', '11715': '希望破灭'
    };
    log(state, '克苏鲁牌库：' + (names[key] || key) + '。');
    resolveCthulhuStory(state, key, disc);
    return key;
  }
  function resolveCthulhuStory(state, key, disc) {
    var at = locOf(state, cthLoc(state));
    var here = playersAt(state, cthLoc(state));
    function has(cardId) { return cthulhu(state).some(function (e) { return String(e.cardId) === cardId; }); }
    function enemy(cardId) { return cthulhu(state).find(function (e) { return String(e.cardId) === cardId; }); }
    function high(stat, list) { return (list || living(state)).slice().sort(function (a, b) { return (Number(b.stats[stat]) || 0) - (Number(a.stats[stat]) || 0); })[0]; }
    if (key === '11705') {
      if (has('11702')) here.forEach(function (p) { randomDiscard(state, p); });
      if (has('11703')) {
        var hi = high('will', here);
        if (hi) H.enemyAttackNow(state, enemy('11703'), hi);
        else {
          var hwAll = high('will');
          if (hwAll) H.drawEncounter(state, state.rng || Math.random, hwAll);
        }
      }
      if (has('11704')) {
        var hc = high('combat', here);
        if (hc) H.runTestQueue(state, 'combat', wrath(state), state.rng || Math.random, { inv: hc }, function (ok) {
          if (!ok) H.enemyAttackNow(state, enemy('11704'), hc);
        });
      }
    } else if (key === '11706') {
      if (has('11702')) cthulhuPatrol(state);
      if (has('11703')) {
        var near = living(state).slice().sort(function (a, b) {
          return distance(state, a.location, cthLoc(state)) - distance(state, b.location, cthLoc(state));
        })[0];
        if (near) H.runTestQueue(state, 'will', wrath(state), state.rng || Math.random, { inv: near }, function (ok) {
          if (!ok) H.enemyAttackNow(state, enemy('11703'), near);
        });
      }
      if (has('11704') && here.length) {
        var pick = here[0];
        H.runTestQueue(state, 'agility', wrath(state), state.rng || Math.random, { inv: pick }, function (ok) {
          if (!ok) H.takeDamage(state, pick, 1);
        });
      }
    } else if (key === '11707') {
      if (has('11702')) { here.forEach(function (p) { randomDiscard(state, p); }); cthulhuPatrol(state); }
      if (has('11703')) {
        var hw = high('will');
        if (hw) H.runTestQueue(state, 'will', wrath(state), state.rng || Math.random, { inv: hw }, function (ok) {
          if (!ok) H.takeHorror(state, hw, 1);
        });
      }
      if (has('11704') && !state.flags.sep2MovedThisRound) {
        here.forEach(function (p) { H.enemyAttackNow(state, enemy('11704'), p); });
      }
    } else if (key === '11708') {
      if (has('11702')) {
        var ha = high('agility');
        if (ha) H.runTestQueue(state, 'agility', wrath(state), state.rng || Math.random, { inv: ha }, function (ok) {
          if (!ok) H.takeDamage(state, ha, 1);
        });
      }
      if (has('11703')) here.forEach(function (p) { p.resources = Math.max(0, (Number(p.resources) || 0) - 2); });
      if (has('11704')) {
        state.pendingChoice = {
          id: 'sep2DreadsightChoice', inv: (here[0] && here[0].id) || (living(state)[0] && living(state)[0].id), invName: '调查员们',
          title: '惊骇目光', text: '作为团队选择一项：每人下回合失去1行动；邪恶之爪攻击本地每人；每人受1直接恐惧。',
          options: [
            { key: 'actions', label: '每人下回合失去1行动' },
            { key: 'attack', label: '邪恶之爪攻击本地每人' },
            { key: 'horror', label: '每人受1直接恐惧' }
          ], data: {}
        };
      }
    } else if (key === '11709') {
      var roof = nearestRoof(state, cthLoc(state));
      if (roof) {
        roof.ruin = (Number(roof.ruin) || 0) + 1;
        log(state, '毁灭殆尽：' + roof.name + ' 增加1个毁坏标记（' + roof.ruin + '）。');
        if (roof.ruin >= 2) {
          playersAt(state, roof.id).forEach(function (p) { p.defeated = true; });
          (state.enemies || []).filter(function (e) { return e.location === roof.id; }).forEach(function (e) { e.health = 0; });
          roof.inPlay = false;
          (state.flags.sep2CthulhuDiscard || []).slice().forEach(function (k) {
            if (k === '11709') state.flags.sep2CthulhuDiscard = state.flags.sep2CthulhuDiscard.filter(function (x) { return x !== '11709'; });
          });
          log(state, roof.name + ' 坍塌并从游戏中移除。');
          if (living(state).length === 0) H.endGame(state, 'lose', '屋顶坍塌，调查员全员阵亡。');
        } else {
          var dd = state.flags.sep2CthulhuDiscard = state.flags.sep2CthulhuDiscard || [];
          var ix = dd.lastIndexOf('11709'); if (ix >= 0) dd.splice(ix, 1);
          state.flags.sep2CthulhuDeck = state.flags.sep2CthulhuDeck || [];
          state.flags.sep2CthulhuDeck.push('11709');
          state.flags.sep2CthulhuDeck = shuffled(state.flags.sep2CthulhuDeck, state.rng || Math.random);
        }
      }
    } else if (key === '11710') {
      state.flags.sep2FifthEye = true;
      log(state, '第五只眼放置入场，等待调查阶段结束时结算。');
    } else if (key === '11711') {
      if (!here.length) { drawCthulhuCard(state); return; }
      here.forEach(function (p) {
        var st = ((Number(p.stats.will) || 0) > (Number(p.stats.agility) || 0)) ? 'will' : 'agility';
        H.runTestQueue(state, st, wrath(state), state.rng || Math.random, { inv: p }, function (ok) {
          if (!ok) {
            if (p.hand && p.hand.length) randomDiscard(state, p);
            else H.takeDamage(state, p, 1);
          }
        });
      });
    } else if (key === '11712') {
      if (!here.length) { drawCthulhuCard(state); return; }
      var failed = false;
      here.forEach(function (p) {
        H.runTestQueue(state, 'will', wrath(state), state.rng || Math.random, { inv: p }, function (ok) { if (!ok) failed = true; });
      });
      if (failed) {
        var en = H.searchEncounterEnemy(state, here[0], 9, state.rng || Math.random, {});
        var spawned = state.flags && state.flags.lastSearchEnemy;
        if (spawned) { spawned.location = cthLoc(state); spawned.engaged = false; }
        if (en) log(state, '惊悚呼唤：在克苏鲁所在地点生成遭遇敌人。');
      }
    } else if (key === '11713') {
      if (victoryCthulhu(state) === 0) { drawCthulhuCard(state); return; }
      var who = living(state)[0];
      if (who) H.runTestQueue(state, 'will', wrath(state), state.rng || Math.random, { inv: who }, function (ok) {
        if (!ok) {
          var v = (state.victoryDisplay || []).find(function (x) { return CTH_IDS.indexOf(String(x.cardId)) >= 0; });
          if (v) {
            state.victoryXp = Math.max(0, (Number(state.victoryXp) || 0) - (Number(v.victory) || 0));
            state.victoryDisplay = state.victoryDisplay.filter(function (x) { return x !== v; });
            var c = CTH.find(function (x) { return x.cardId === String(v.cardId); });
            if (c) {
              var e = H.spawnEnemy(state, c.key, cthLoc(state));
              if (e) { e.cardId = c.cardId; e.name = c.name; e.victory = c.victory; e.enraged = true; e.cannotDefeat = false; e.massive = true; e.noAoO = true; e.health = 2 * playerCount(state); e.maxHealth = 2 * playerCount(state); syncCthulhu(state); }
            }
            log(state, '心灵呵斥：' + v.name + ' 以狂怒面返回版图。');
          }
        }
      });
    } else if (key === '11714') {
      if (at) at.flood = Math.max(0, (Number(at.flood) || 0) - 1);
      var cand = inPlayLocs(state).filter(function (l) { return ROOFS.indexOf(String(l.id)) < 0 && (Number(l.flood) || 0) < 2; });
      var withP = cand.find(function (l) { return playersAt(state, l.id).length; });
      var inc = withP || cand[0];
      if (inc) inc.flood = Math.min(2, (Number(inc.flood) || 0) + 1);
      var fully = [];
      inPlayLocs(state).filter(function (l) { return (Number(l.flood) || 0) >= 2; }).forEach(function (l) {
        playersAt(state, l.id).forEach(function (p) { fully.push(p); });
      });
      fully.forEach(function (p, ix) {
        H.runTestQueue(state, 'agility', wrath(state), state.rng || Math.random, { inv: p }, function (ok) {
          if (!ok) {
            if (ix === 0) {
              state.pendingChoice = {
                id: 'sep2TidesChoice', inv: p.id, invName: p.name, title: '潮起',
                text: '选择：受1伤害，或弃1件非剧情资产。',
                options: [{ key: 'damage', label: '受1伤害' }, { key: 'asset', label: '弃1件非剧情资产' }], data: {}
              };
            } else H.takeDamage(state, p, 1);
          }
        });
      });
    } else if (key === '11715') {
      state.flags.sep2HopeFades = true;
      H.sealChaosToken(state, 'elder_sign', { cardId: '11715', targetId: 'sep2Hope' });
      log(state, '希望破灭放置入场，古神印记被封印。');
    }
  }

  var s = E.defineScenario({
    key: 'oa_11688a', scenarioId: '11688a',
    chapter: 'The Drowned City Campaign Expansion',
    campaign: 'The Drowned City · 官方剧本',
    name: '诡镇末日·第Ⅱ部分', subtitle: 'The Doom of Arkham Pt II', englishName: 'The Doom of Arkham Pt II',
    order: 110700, xp: 0, fidelity: 'manual',
    start: N.river, startLabel: '进入河岸城',
    canResign: true,
    intro: '克苏鲁踏上阿卡姆。洪水、火焰和梦魇同时吞没街区。你们必须把他引出来，替安迪争取完成封印的时间。',
    how: '官方指南第47–51页。阿卡姆地点使用《午夜面具》地点；4个固定街区、随机1个商业区、随机1个南区、毁坏的河岸城与2个屋顶。克苏鲁由3张双面敌人卡共享地点和特性；克苏鲁牌库18张。',
    locations: {
      [N.north]: { name: '北区', x: 50, y: 8, clues: 2, shroud: 3, revealed: false, inPlay: false, traits: '阿卡姆', text: '行动 花费5资源：从供应堆获得2个线索。（每场游戏团队仅限一次）' },
      [N.downA]: { name: '商业区', x: 50, y: 32, clues: 1, shroud: 3, revealed: false, inPlay: false, traits: '阿卡姆', text: '行动：获得3资源。（每场游戏仅限一次）' },
      [N.downB]: { name: '商业区', x: 50, y: 32, clues: 2, shroud: 4, revealed: false, inPlay: false, traits: '阿卡姆', text: '行动：治愈3点恐惧。（每场游戏仅限一次）' },
      [N.east]: { name: '东城区', x: 84, y: 32, clues: 1, shroud: 2, revealed: false, inPlay: false, traits: '阿卡姆', text: '你位于东城区时，打出每张[[盟友]]支援的费用-2。' },
      [N.uni]: { name: '米斯卡塔尼克大学', x: 16, y: 32, clues: 2, shroud: 4, revealed: false, inPlay: false, traits: '阿卡姆', text: '行动：查看你牌库顶6张卡牌，找1张[[书籍]]或[[法术]]加入手牌，混洗牌库。（每场游戏仅限一次）' },
      [N.hosp]: { name: '圣玛丽医院', x: 84, y: 84, clues: 1, shroud: 2, revealed: false, inPlay: false, traits: '阿卡姆', text: '行动：治愈3点伤害。（每场游戏仅限一次）' },
      [N.southA]: { name: '南区', x: 18, y: 84, clues: 1, shroud: 3, revealed: false, inPlay: false, traits: '阿卡姆', text: '行动：抽3张卡牌。（每场游戏仅限一次）' },
      [N.southB]: { name: '南区', x: 18, y: 84, clues: 1, shroud: 2, revealed: false, inPlay: false, traits: '阿卡姆', text: '行动：查找你的牌库，找1张[[盟友]]支援加入手牌，混洗牌库。（每场游戏仅限一次）' },
      [N.river]: { name: '河岸城', x: 50, y: 68, clues: 1, shroud: 2, revealed: true, inPlay: true, traits: '阿卡姆.中心.毁坏', text: '行动：敏捷(3)或智力(3)成功，降低本地或相邻地点的淹没等级。（团队每场游戏仅限一次）' },
      [N.westRoof]: { name: '西部屋顶', x: 15, y: 8, clues: 1, shroud: 3, revealed: true, inPlay: true, traits: '阿卡姆.屋顶', enterCostClues: 1, text: '不能被淹没，不能放置咒印。北区、大学、医院与西部屋顶相互连接。位于西部屋顶时，可以攻击/躲避连接地点的敌人。' },
      [N.eastRoof]: { name: '东部屋顶', x: 85, y: 8, clues: 1, shroud: 3, revealed: true, inPlay: true, traits: '阿卡姆.屋顶', enterCostClues: 1, text: '不能被淹没，不能放置咒印。东城区、河岸城、南区与东部屋顶相互连接。位于东部屋顶时，可以攻击/躲避连接地点的敌人。' },
      [R.north]: { name: '北区', x: 50, y: 8, clues: 1, shroud: 4, revealed: false, inPlay: false, ruined: true, traits: '阿卡姆.毁坏', text: '北区不能被完全淹没。行动：意志(3)成功，揭示克苏鲁牌库顶3张，弃1张，其余任意顺序放回。团队每轮一次。' },
      [R.down]: { name: '商业区', x: 50, y: 32, clues: 1, shroud: 4, revealed: false, inPlay: false, ruined: true, traits: '阿卡姆.毁坏', text: '反应：[[星之眷族]]敌人进入商业区时，花费3资源自动躲避。' },
      [R.east]: { name: '东城区', x: 84, y: 32, clues: 1, shroud: 3, revealed: false, inPlay: false, ruined: true, traits: '阿卡姆.毁坏', text: '东城区不能被完全淹没。行动：弃1张[[盟友]]，降低本地淹没并抽3张。团队每场游戏一次。' },
      [R.uni]: { name: '米斯卡塔尼克大学', x: 16, y: 32, clues: 1, shroud: 5, revealed: false, inPlay: false, ruined: true, traits: '阿卡姆.毁坏', text: '大学不能被完全淹没。行动：弃最多3张带智力图标的卡，治愈等量恐惧。每场游戏一次。' },
      [R.hosp]: { name: '圣玛丽医院', x: 84, y: 84, clues: 1, shroud: 3, revealed: false, inPlay: false, ruined: true, traits: '阿卡姆.毁坏', text: '医院不能被完全淹没。反应：克苏鲁进入后，放最多3线索，每放1点对本地点敌人1伤害。团队每场游戏一次。' },
      [R.south]: { name: '南区', x: 18, y: 84, clues: 1, shroud: 3, revealed: false, inPlay: false, ruined: true, traits: '阿卡姆.毁坏', text: '行动：从弃牌堆选1张[[道具]]加入手牌。团队每场游戏一次。' }
    },
    act: [
      { stage: 1, cardId: '11690', name: '回击！', label: '幕1 · 回击！', clues: 0, autoAdvance: false, manualAdvance: false, text: '快速：你地点的攻击期间花费1线索，该攻击+1伤害（每次攻击一次）。目标：轮末胜利区有3个[[克苏鲁]]敌人时推进。', backText: '胜利区每个克苏鲁敌人返回版图非狂怒面；克苏鲁之怒+1。若≤4翻回幕1；若≥5进入结局1。' },
      { stage: 2, cardId: '11691a', name: '驱除他！', label: '幕1 · 驱除他！', clues: 0, autoAdvance: false, manualAdvance: false, text: '快速：你地点的攻击期间花费1线索，该攻击+1伤害（每次攻击一次）。目标：轮末胜利区有3个[[克苏鲁]]敌人时推进。', backText: '胜利区每个克苏鲁敌人返回版图非狂怒面；克苏鲁之怒+1。若≤3翻回幕1；若≥4进入最后的封印。' },
      { stage: 3, cardId: '11691b', name: '最后的封印', label: '幕2 · 最后的封印', clues: 0, autoAdvance: false, manualAdvance: false, text: '行动：花费1[每调查员]线索并将1件[[神器]]放入胜利区，在本地放1个咒印。目标：全部[[克苏鲁]]敌人在胜利区且有5个地点有咒印。' }
    ],
    agenda: [
      { cardId: '11689', name: '诡镇末日', label: '议程1 · 诡镇末日', doom: 3, text: '强制：敌军阶段结束时提升克苏鲁所在地点淹没并抽取克苏鲁牌库顶。强制：轮末完全淹没地点每位调查员受1伤害/恐惧。', backText: '克苏鲁移动到最近完全淹没非毁坏地点并降低其淹没；弃线索/附属，替换为毁坏版本。无替换则抽牌。7个毁坏地点则全员阵亡。' },
      { cardId: '11691b', name: '最后的封印', label: '议程2 · 最后的封印', doom: 10, text: '行动：放咒印。强制：敌军阶段结束时抽克苏鲁牌库顶。目标：全部克苏鲁敌人在胜利区 + 5地点咒印。', backText: '若因毁灭阈值推进，每位调查员被击败；否则按毁坏地点数进入结局2/3。' }
    ],
    enemies: {
      sep2Wings: { cardId: '11702', name: '克苏鲁（陈腐之翼）', fight: 1, evade: 1, health: 4, damage: 1, horror: 1, alert: true, massive: true, noAoO: true, elite: true, victory: 2, traits: '克苏鲁.狂怒.精英', text: '警戒。猎物—敏捷最高。X为克苏鲁之怒。不能被横置。反应：成功攻击或躲避后翻至狂怒面。' },
      sep2Face: { cardId: '11703', name: '克苏鲁（凶狠之面）', fight: 1, evade: 1, health: 4, horror: 1, alert: true, retaliate: true, massive: true, noAoO: true, elite: true, victory: 5, traits: '克苏鲁.狂怒.精英', text: '警戒。反击。猎物—意志最高。不能被横置。反应：成功攻击或躲避后翻至狂怒面。' },
      sep2Claw: { cardId: '11704', name: '克苏鲁（邪恶之爪）', fight: 1, evade: 1, health: 4, damage: 1, retaliate: true, massive: true, noAoO: true, elite: true, victory: 2, traits: '克苏鲁.狂怒.精英', text: '反击。猎物—战力最高。不能被横置。反应：成功攻击或躲避后翻至狂怒面。' },
      starMonstrous: { cardId: '11725', name: '畸变星之眷族', fight: 2, evade: 2, health: 6, damage: 1, horror: 1, hunter: true, massive: true, relentless: true, victory: 1, traits: '怪物.星之眷族.精英' },
      starInfected: { cardId: '11726', name: '感染星之眷族', fight: 2, evade: 4, health: 3, horror: 1, hunter: true, relentless: true, victory: 1, traits: '怪物.星之眷族.精英' },
      starCoral: { cardId: '11727', name: '珊瑚星之眷族', fight: 3, evade: 3, health: 5, damage: 1, hunter: true, relentless: true, victory: 1, traits: '怪物.星之眷族.精英' },
      starObserver: { cardId: '11728', name: '星之眷族观察者', fight: 4, evade: 3, health: 4, damage: 1, horror: 1, aloof: true, hunter: true, victory: 1, traits: '怪物.星之眷族.精英' },
      sep2Ancient: { cardId: '11701', name: '克苏鲁（远古之恶）', fight: 3, evade: 3, health: 3, damage: 0, horror: 0, massive: true, noAoO: true, elite: true, victory: 0, traits: '古神.精英', text: '巨型。巡逻（最近的可被淹没地点）。不能进行借机攻击。' },
      youngDeep: { cardId: '01181', name: '年幼深潜者', fight: 3, evade: 3, health: 3, damage: 1, horror: 1, hunter: true, traits: '类人.怪物.深潜者' }
    },
    encounters: [
      { key: 'sep2LayWaste1', cardId: '11716', name: '损毁', effect: 'sep2LayWaste' },
      { key: 'sep2LayWaste2', cardId: '11716', name: '损毁', effect: 'sep2LayWaste' },
      { key: 'sep2Eyes1', cardId: '11717', name: '伊库勒刻特之眼', effect: 'sep2Eyes' },
      { key: 'sep2Eyes2', cardId: '11717', name: '伊库勒刻特之眼', effect: 'sep2Eyes' },
      { key: 'sep2Plastic1', cardId: '11719', name: '肥硕身躯', effect: 'sep2Plasticity' },
      { key: 'sep2Plastic2', cardId: '11719', name: '肥硕身躯', effect: 'sep2Plasticity' },
      { key: 'sep2Assault1', cardId: '11720', name: '阿卡姆遇袭', effect: 'sep2Assault' },
      { key: 'sep2Assault2', cardId: '11720', name: '阿卡姆遇袭', effect: 'sep2Assault' },
      { key: 'sep2DomFhtagn1', cardId: '11741', name: '“克苏鲁·弗塔根！”', effect: 'sep2Fhtagn' },
      { key: 'sep2DomFhtagn2', cardId: '11741', name: '“克苏鲁·弗塔根！”', effect: 'sep2Fhtagn' },
      { key: 'sep2DomOppress1', cardId: '11742', name: '压迫性影响', effect: 'sep2Oppressive' },
      { key: 'sep2DomOppress2', cardId: '11742', name: '压迫性影响', effect: 'sep2Oppressive' },
      { key: 'sep2Domination', cardId: '11743', name: '支配', effect: 'sep2Domination' },
      { key: 'sep2ElderMist1', cardId: '11731', name: '远古迷雾', effect: 'sep2ElderMist' },
      { key: 'sep2ElderMist2', cardId: '11731', name: '远古迷雾', effect: 'sep2ElderMist' },
      { key: 'sep2Corrosive1', cardId: '11732', name: '腐蚀之雾', effect: 'sep2CorrosiveFog' },
      { key: 'sep2Corrosive2', cardId: '11732', name: '腐蚀之雾', effect: 'sep2CorrosiveFog' },
      { key: 'sep2Torrent1', cardId: '11736', name: '致命洪流', effect: 'sep2DeadlyTorrent' },
      { key: 'sep2Torrent2', cardId: '11736', name: '致命洪流', effect: 'sep2DeadlyTorrent' },
      { key: 'sep2Water1', cardId: '11737', name: '水中有物', effect: 'sep2SomethingWater' },
      { key: 'sep2Water2', cardId: '11737', name: '水中有物', effect: 'sep2SomethingWater' },
      { key: 'sep2Silence1', cardId: '11738', name: '不祥的寂静', effect: 'sep2OminousSilence' },
      { key: 'sep2Silence2', cardId: '11738', name: '不祥的寂静', effect: 'sep2OminousSilence' },
      { key: 'youngDeep1', cardId: '01181', name: '年幼深潜者', enemy: 'youngDeep' },
      { key: 'youngDeep2', cardId: '01181', name: '年幼深潜者', enemy: 'youngDeep' },
      { key: 'sep2Dreams1', cardId: '01182', name: '拉莱耶之梦', effect: 'sep2Dreams' },
      { key: 'sep2Dreams2', cardId: '01182', name: '拉莱耶之梦', effect: 'sep2Dreams' }
    ],
    resolutions: {
      R1: { result: 'win', title: 'R1 · 克苏鲁退回河中', text: '克苏鲁退回密斯卡托尼克河，阿卡姆暂时得救。' },
      R2: { result: 'win', title: 'R2 · 封印完成', text: '克苏鲁被封印，阿卡姆大部分街区幸存。' },
      R3: { result: 'win', title: 'R3 · 废墟中的封印', text: '克苏鲁被封印，但阿卡姆几乎全毁。' }
    },
    winText: '克苏鲁暂时离开了阿卡姆。',
    loseText: '阿卡姆沦陷，克苏鲁的怒火吞没城市。'
  });
  s.winBig = '克苏鲁的末日';

  s.hooks.setup = function (state) {
    var rng = state.rng || Math.random;
    Object.keys(state.locations || {}).forEach(function (id) {
      var l = state.locations[id];
      l.inPlay = false; l.revealed = false; l.sigil = false; l.sigilCount = 0;
      l.ruined = RUIN_IDS.indexOf(String(id)) >= 0;
      l.flood = 0; l.ruin = 0;
      l.clues = Number(l.clues) || 1; l.baseClues = l.clues;
    });
    var downId = rng() < 0.5 ? N.downA : N.downB;
    var southId = rng() < 0.5 ? N.southA : N.southB;
    [N.north, downId, N.east, N.uni, N.river, N.hosp, southId, N.westRoof, N.eastRoof].forEach(function (id) {
      var l = locOf(state, id); if (l) { l.inPlay = true; l.revealed = true; l.ruined = String(id) === N.river; if (String(id) === N.river) l.flood = 1; }
    });
    var north = locOf(state, N.north), down = locOf(state, downId), east = locOf(state, N.east);
    var uni = locOf(state, N.uni), river = locOf(state, N.river), south = locOf(state, southId);
    var hosp = locOf(state, N.hosp), wr = locOf(state, N.westRoof), er = locOf(state, N.eastRoof);
    if (north) north.links = [downId, N.westRoof];
    if (down) down.links = [N.north, N.east, N.uni, N.river];
    if (east) east.links = [downId, N.river, N.eastRoof];
    if (uni) uni.links = [downId, N.river, N.westRoof];
    if (river) river.links = [downId, N.east, N.uni, southId, N.hosp, N.eastRoof];
    if (south) south.links = [N.river, N.eastRoof];
    if (hosp) hosp.links = [N.river, N.westRoof];
    if (wr) wr.links = [N.north, N.uni, N.hosp];
    if (er) er.links = [N.east, N.river, southId];
    (state.players || []).forEach(function (p) { p.location = N.river; });

    state.flags.sep2Branch = state.flags.tdcFightBack === true ? 'fight' : 'seal';
    state.flags.sep2Wrath = playerCount(state) <= 2 ? 2 : 1;
    state.flags.sep2CthulhuLoc = N.river;
    state.flags.sep2FinalSeal = false;
    state.flags.sep2MovedThisRound = false;
    state.flags.sep2CthulhuDeck = shuffled(CTHULHU_DECK, rng);
    state.flags.sep2CthulhuDiscard = [];
    state.flags.sep2StarSpawnSetAside = ['starMonstrous', 'starInfected', 'starCoral', 'starObserver'];
    state.flags.sep2RuinedCount = 1;
    state.flags.tdcTraumaPhysical = 0; state.flags.tdcTraumaMental = 0;
    state.enemies = [];

    var useSeal = state.flags.sep2Branch === 'seal';
    state.act = H.actState(useSeal ? s.act[1] : s.act[0]);
    state.agenda.stage = 1; state.agenda.cardId = '11689';
    state.agenda.label = '议程1 · 诡镇末日'; state.agenda.name = '诡镇末日';
    state.agenda.max = 3; state.agenda.doom = 0;
    state.agenda.text = s.agenda[0].text;

    state.storyAssets = [];
    var players = state.players || [];
    ARTIFACTS.slice(0, artifactLimit(state)).forEach(function (a, i) {
      var owner = players[i % players.length];
      state.storyAssets.push({ key: a.key, cardId: a.cardId, name: a.name, controller: owner.id, location: owner.location, exhausted: false, doom: 0, isArtifact: true, traits: '神器' });
    });
    ['约翰·雷蒙德·勒格拉斯', '露比·斯坦迪什', '安迪·范诺威克'].forEach(function (name, i) {
      var owner = players[i % players.length];
      state.storyAssets.push({ key: 'sep2Ally' + i, name: name, controller: owner.id, location: owner.location, exhausted: false, isArtifact: false, noSlot: true, traits: '盟友.剧情' });
    });
    var setAsideAllyIndex = players.length;
    if (setAsideAllyIndex < 3) {
      state.flags.sep2SetAsideAlly = 'sep2Ally' + setAsideAllyIndex;
    }
    // 11701 是克苏鲁的共享参考卡，不单独作为敌人入场；其特性/文本框/地点由 11702–11704 共享。
    state.referenceCards = (state.referenceCards || []).concat([{ cardId: '11701', name: '克苏鲁（远古之恶）', role: 'shared-reference' }]);
    spawnCthulhu(state, false);
    log(state, 'setup：' + (useSeal ? '盟友有方案（幕1 驱除他！）' : '调查员共同抵抗（幕1 回击！）') + '；克苏鲁之怒 ' + wrath(state) + '；18张克苏鲁牌库；3个克苏鲁敌人以非狂怒面出现在河岸城。');
  };

  s.statModifier = function (state, inv, key) {
    if (!inv) return 0;
    var mod = 0;
    if (playerAttachment(state, '01182', inv) && key === 'will') mod -= 1;
    if (locAttachment(state, '11731', inv.location)
      && ['will', 'int', 'combat', 'agi'].indexOf(String(key)) >= 0) mod -= 1;
    return mod;
  };

  s.additionalPlayCost = function (state, inv, card) {
    if (!inv || !card || !playerAttachment(state, '11738', inv)) return null;
    if ((Number(inv.resources) || 0) > 0) {
      return { resource: 1, text: '不祥静寂：打出卡牌的额外费用，花费1资源。' };
    }
    return { horror: 1, text: '不祥静寂：打出卡牌的额外费用，受到1点恐惧。' };
  };

  s.cardCostModifier = function (state, inv, card) {
    if (!inv || !card) return 0;
    var east = locOf(state, N.east);
    if (east && east.inPlay !== false && inv.location === N.east && (card.type === 'ally' || String(card.traits || '').indexOf('盟友') >= 0)) return -2;
    return 0;
  };

  s.locationAbilitiesFor = function (state, loc, inv) {
    var out = [];
    if (!loc || loc.inPlay === false || !loc.revealed) return out;
    var id = String(loc.id);
    function once(key) { return !state.flags[key]; }
    function setOnce(key) { state.flags[key] = true; }

    if (!state.flags.sep2FinalSeal) {
      out.push({
        label: '快速：花费1线索，本次攻击+1伤害（每次攻击限一次）',
        cost: 0,
        can: function () {
          if (inv.location !== loc.id) return '不在此地点';
          if (inv.sep2ClueDamage) return '本次攻击已强化';
          return (Number(inv.clues) || 0) >= 1 ? '' : '线索不足';
        },
        use: function (st) {
          if ((Number(inv.clues) || 0) < 1) return { ok: false, msg: '线索不足' };
          inv.clues -= 1;
          inv.sep2ClueDamage = true;
          log(st, inv.name + ' 花费1线索：下一次攻击+1伤害。');
          return { ok: true, text: '下一次攻击+1伤害。' };
        }
      });
    }

    if (playerAttachment(state, '11738', inv)) {
      out.push({
        label: '行动：敏捷(3)弃掉不祥静寂',
        cost: 1,
        can: function () { return inv.location === loc.id ? '' : '不在此地点'; },
        use: function (st) {
          H.runTestThen(st, 'agi', 3, st.rng || Math.random, { inv: inv }, function (ok) {
            if (ok) {
              removePlayerAttachment(st, '11738', inv);
              log(st, '不祥静寂：敏捷(3)成功，弃掉附属。');
            }
            return { ok: true, state: st };
          });
          return { ok: true, text: '进行敏捷(3)检定。' };
        }
      });
    }
    if (playerAttachment(state, '01182', inv)) {
      out.push({
        label: '行动：意志(3)弃掉拉莱耶之梦',
        cost: 1,
        can: function () { return inv.location === loc.id ? '' : '不在此地点'; },
        use: function (st) {
          H.runTestThen(st, 'will', 3, st.rng || Math.random, { inv: inv }, function (ok) {
            if (ok) {
              removePlayerAttachment(st, '01182', inv);
              if (inv.flags && inv.flags.sep2DreamSan) {
                inv.maxSanity = (Number(inv.maxSanity) || 0) + 1;
                inv.flags.sep2DreamSan = false;
              }
              log(st, '拉莱耶之梦：意志(3)成功，弃掉附属并恢复神智上限。');
            }
            return { ok: true, state: st };
          });
          return { ok: true, text: '进行意志(3)检定。' };
        }
      });
    }

    if (state.flags.sep2FinalSeal && ROOFS.indexOf(id) < 0) {
      out.push({
        label: '行动：花费 ' + playerCount(state) + ' 线索 + 1 神器，放置咒印',
        cost: 1,
        can: function () {
          if (inv.location !== loc.id) return '不在此地点';
          if (!storyArtifact(state, inv)) return '没有可放入胜利区的神器';
          var pool = playersAt(state, loc.id).reduce(function(a,p){return a + (Number(p.clues)||0);},0); return pool >= playerCount(state) ? '' : '本地点团队线索不足';
        },
        use: function (st) {
          if (inv.location !== loc.id) return { ok: false, msg: '不在此地点' };
          var art = storyArtifact(st, inv);
          if (!art) return { ok: false, msg: '没有神器' };
          var payers = playersAt(st, loc.id); var need = playerCount(st); var pool = payers.reduce(function(a,p){return a + (Number(p.clues)||0);},0); if (pool < need) return { ok: false, msg: '本地点团队线索不足' }; var left = need; payers.forEach(function(p){ var take = Math.min(left, Number(p.clues)||0); p.clues -= take; left -= take; });
          st.storyAssets = st.storyAssets.filter(function (a) { return a !== art; });
          st.victoryDisplay = st.victoryDisplay || [];
          st.victoryDisplay.push({ cardId: art.cardId, name: art.name, artifact: true });
          st.locations[loc.id].sigil = true;
          st.locations[loc.id].sigilCount = (Number(st.locations[loc.id].sigilCount) || 0) + 1;
          log(st, inv.name + ' 在 ' + loc.name + ' 放置1个咒印；' + art.name + ' 进入胜利区。咒印地点 ' + sigilCount(st) + '/5。');
          checkFinal(st);
          return { ok: true, text: '咒印已放置。' };
        }
      });
    }

    if (id === N.north || id === R.north) {
      if (id === N.north) out.push({
        label: '行动：花费5资源，从供应堆获得2线索（团队每场一次）', cost: 1,
        can: function () { return once('sep2NorthNormal') ? '' : '本场已使用'; },
        use: function (st) {
          if ((Number(inv.resources) || 0) < 5) return { ok: false, msg: '资源不足' };
          inv.resources -= 5;
          living(st).forEach(function (p) { p.clues = (Number(p.clues) || 0) + 2; });
          setOnce('sep2NorthNormal'); log(st, '北区：全队获得2线索。'); return { ok: true, text: '获得2线索。' };
        }
      });
      if (id === R.north) out.push({
        label: '行动：意志(3)，揭示克苏鲁牌库顶3张，弃1张（团队每轮一次）', cost: 1,
        can: function () { return state.flags.sep2NorthRuinRound === state.round ? '本回合已使用' : ''; },
        use: function (st) {
          H.runTestThen(st, 'will', 3, st.rng || Math.random, { inv: inv }, function (ok) {
            if (!ok) return;
            var deck = st.flags.sep2CthulhuDeck || [];
            var top = [];
            for (var i = 0; i < 3 && deck.length; i++) top.push(deck.pop());
            st.flags.sep2NorthRuinRound = st.round;
            st.flags.sep2NorthReveal = top;
            st.flags.sep2NorthDeck = deck;
            if (!top.length) return;
            st.pendingChoice = {
              id: 'sep2NorthDiscard', inv: inv.id, invName: inv.name, title: '北区',
              text: '可以弃掉其中1张，其余按原顺序放回牌库顶。',
              options: top.map(function (k) { return { key: 'card:' + k, label: k }; }).concat([{ key: 'none', label: '不弃' }]),
              data: { top: top }
            };
            return { ok: true, state: st };
          });
          return { ok: true, text: '检定意志。' };
        }
      });
    }

    if (id === N.downA) out.push({
      label: '行动：获得3资源（每场一次）', cost: 1,
      can: function () { return once('sep2DownResources') ? '' : '本场已使用'; },
      use: function (st) { inv.resources = (Number(inv.resources) || 0) + 3; setOnce('sep2DownResources'); return { ok: true, text: '获得3资源。' }; }
    });
    if (id === N.downB) out.push({
      label: '行动：治愈3恐惧（每场一次）', cost: 1,
      can: function () { return once('sep2DownHorror') ? '' : '本场已使用'; },
      use: function (st) { inv.horror = Math.max(0, (Number(inv.horror) || 0) - 3); setOnce('sep2DownHorror'); return { ok: true, text: '治愈3恐惧。' }; }
    });
    if (id === N.uni) out.push({
      label: '行动：查看牌库顶6张，找1张书籍/法术（每场一次）', cost: 1,
      can: function () { return once('sep2UniSearch') ? '' : '本场已使用'; },
      use: function (st) {
        var deck = inv.deck || [], top = deck.splice(0, 6), found = null;
        found = top.find(function (cid) {
          var c = (E.CARDS || {})[cid] || (window.CARDS || {})[cid] || {};
          return /书籍|法术|Tome|Spell/i.test(String(c.traits || '') + ' ' + String(c.type || ''));
        });
        if (found) { inv.hand.push(found); top = top.filter(function (x) { return x !== found; }); }
        inv.deck = top.concat(deck); setOnce('sep2UniSearch');
        return { ok: true, text: found ? '找到并加入1张卡。' : '没有找到。' };
      }
    });
    if (id === N.hosp) out.push({
      label: '行动：治愈3伤害（每场一次）', cost: 1,
      can: function () { return once('sep2HospHeal') ? '' : '本场已使用'; },
      use: function (st) { inv.damage = Math.max(0, (Number(inv.damage) || 0) - 3); setOnce('sep2HospHeal'); return { ok: true, text: '治愈3伤害。' }; }
    });
    if (id === N.southA) out.push({
      label: '行动：抽3张卡牌（每场一次）', cost: 1,
      can: function () { return once('sep2SouthDraw') ? '' : '本场已使用'; },
      use: function (st) { H.drawCards(st, inv, 3); setOnce('sep2SouthDraw'); return { ok: true, text: '抽3张。' }; }
    });
    if (id === N.southB) out.push({
      label: '行动：查找1张盟友（每场一次）', cost: 1,
      can: function () { return once('sep2SouthAlly') ? '' : '本场已使用'; },
      use: function (st) {
        var found = (inv.deck || []).find(function (cid) {
          var c = (E.CARDS || {})[cid] || (window.CARDS || {})[cid] || {};
          return /盟友|Ally/i.test(String(c.traits || '') + ' ' + String(c.type || ''));
        });
        if (found) { inv.deck = inv.deck.filter(function (x) { return x !== found; }); inv.hand.push(found); }
        setOnce('sep2SouthAlly'); return { ok: true, text: found ? '找到1张盟友。' : '没有找到。' };
      }
    });
    if (id === N.river) {
      out.push({
        label: '行动：敏捷(3) 开启应急水泵（团队每场一次）', cost: 1,
        can: function () { return once('sep2Pump') ? '' : '本场已使用'; },
        use: function (st) {
          H.runTestThen(st, 'agility', 3, st.rng || Math.random, { inv: inv }, function (ok) {
            if (!ok) return;
            st.pendingChoice = { id: 'sep2Pump', inv: inv.id, invName: inv.name, title: '应急水泵', text: '降低本地或相邻地点的淹没。', options: [loc.id].concat(loc.links || []).map(function (x) { var l = locOf(st, x); return { key: 'flood:' + x, label: l.name + '（淹没' + (l.flood || 0) + '）' }; }), data: {} };
            return { ok: true, state: st };
          });
          setOnce('sep2Pump'); return { ok: true, text: '检定敏捷。' };
        }
      });
      out.push({
        label: '行动：智力(3) 开启应急水泵（团队每场一次）', cost: 1,
        can: function () { return once('sep2PumpInt') ? '' : '本场已使用'; },
        use: function (st) {
          H.runTestThen(st, 'int', 3, st.rng || Math.random, { inv: inv }, function (ok) {
            if (!ok) return;
            st.pendingChoice = { id: 'sep2Pump', inv: inv.id, invName: inv.name, title: '应急水泵', text: '降低本地或相邻地点的淹没。', options: [loc.id].concat(loc.links || []).map(function (x) { var l = locOf(st, x); return { key: 'flood:' + x, label: l.name + '（淹没' + (l.flood || 0) + '）' }; }), data: {} };
            return { ok: true, state: st };
          });
          setOnce('sep2PumpInt'); return { ok: true, text: '检定智力。' };
        }
      });
    }
    if (id === R.east) out.push({
      label: '行动：弃1盟友，降低本地淹没并抽3张（团队每场一次）', cost: 1,
      can: function () { return once('sep2EastRuin') ? '' : '本场已使用'; },
      use: function (st) {
        var ally = (inv.assets || []).find(function (cid) {
          var c = (E.CARDS || {})[cid] || (window.CARDS || {})[cid] || {};
          return /盟友|Ally/i.test(String(c.traits || '') + ' ' + String(c.type || ''));
        });
        if (!ally) return { ok: false, msg: '没有盟友资产' };
        inv.assets = inv.assets.filter(function (x) { return x !== ally; }); inv.discard.push(ally);
        loc.flood = Math.max(0, (Number(loc.flood) || 0) - 1); H.drawCards(st, inv, 3); setOnce('sep2EastRuin');
        return { ok: true, text: '完成东城区行动。' };
      }
    });
    if (id === R.uni) out.push({
      label: '行动：弃最多3张智力卡，治愈等量恐惧（每场一次）', cost: 1,
      can: function () { return once('sep2UniRuin') ? '' : '本场已使用'; },
      use: function (st) {
        var ints = (inv.hand || []).filter(function (cid) {
          var c = (E.CARDS || {})[cid] || (window.CARDS || {})[cid] || {};
          return /智力|intellect/i.test(String(c.text || '') + ' ' + String(c.traits || ''));
        }).slice(0, 3);
        ints.forEach(function (cid) { inv.hand = inv.hand.filter(function (x) { return x !== cid; }); inv.discard.push(cid); });
        living(st).filter(function (p) { return p.location === loc.id; }).forEach(function (p) {
          p.horror = Math.max(0, (Number(p.horror) || 0) - ints.length);
        });
        setOnce('sep2UniRuin'); return { ok: true, text: '弃' + ints.length + '张，治愈等量恐惧。' };
      }
    });
    if (id === R.south) out.push({
      label: '行动：从弃牌堆选1张道具加入手牌（团队每场一次）', cost: 1,
      can: function () { return once('sep2SouthRuin') ? '' : '本场已使用'; },
      use: function (st) {
        var items = (inv.discard || []).filter(function (cid) {
          var c = (E.CARDS || {})[cid] || (window.CARDS || {})[cid] || {};
          return /道具|Item/i.test(String(c.traits || '') + ' ' + String(c.type || ''));
        });
        if (!items.length) return { ok: false, msg: '弃牌堆没有道具' };
        var cid = items[0];
        inv.discard = inv.discard.filter(function (x) { return x !== cid; }); inv.hand.push(cid); setOnce('sep2SouthRuin');
        return { ok: true, text: '道具回到手牌。' };
      }
    });
    return out;
  };

  s.hooks.investigationEnded = function (state) {
    if (!state.flags.sep2FifthEye) return;
    var target = cthulhu(state).find(function (e) { return !(Number(e.doom) > 0); });
    if (target) { target.doom = 1; log(state, '第五只眼：在 ' + target.name + ' 上放1毁灭。'); }
    state.flags.sep2FifthEye = false;
  };

  s.hooks.enemyPhaseEnd = function (state) {
    if (state.phase === 'ended') return;
    syncCthulhu(state);
    var here = locOf(state, cthLoc(state));
    if (state.agenda.stage === 1 && here) {
      here.flood = Math.min(2, (Number(here.flood) || 0) + 1);
      log(state, '诡镇末日：' + here.name + ' 淹没提升到 ' + here.flood + '。');
    }
    drawCthulhuCard(state);
    cthulhuPatrol(state);
  };

  s.hooks.roundEnd = function (state) {
    if (state.phase === 'ended') return;
    living(state).forEach(function (p) {
      var l = locOf(state, p.location);
      if (l && Number(l.flood) >= 2) { H.takeDamage(state, p, 1); H.takeHorror(state, p, 1); }
    });
    state.flags.sep2NorthRuinRound = 0;
    state.flags.sep2MovedThisRound = false;
    if (state.flags.sep2FinalSeal) { checkFinal(state); return; }
    if (victoryCthulhu(state) >= 3) resolveActBack(state);
  };

  s.hooks.enemyMoved = function (state, info) {
    var e = info && info.enemy;
    if (!e || (CTH_IDS.indexOf(String(e.cardId)) < 0 && String(e.cardId) !== '11701')) return;
    if (info.to && String(info.to) !== String(cthLoc(state))) {
      state.flags.sep2CthulhuLoc = info.to;
      cthulhuAll(state).forEach(function (x) { x.location = info.to; });
      state.flags.sep2MovedThisRound = true;
    }
    if (String(info.to) === R.hosp && !state.flags.sep2HospRuin) {
      var p = playersAt(state, R.hosp).find(function (x) { return (Number(x.clues) || 0) > 0; });
      if (p) {
        state.pendingChoice = {
          id: 'sep2Hospital', inv: p.id, invName: p.name, title: '圣玛丽医院',
          text: '放最多3个线索到本地点，每放1个对本地一个敌人造成1伤害。',
          options: [0, 1, 2, 3].map(function (n) { return { key: 'n' + n, label: '放' + n + '个线索' }; }), data: {}
        };
      }
    }
  };

  s.hooks.attackModifiers = function (state, mods) {
    if (!mods || !mods.inv || !mods.inv.sep2ClueDamage) return;
    mods.damage = (Number(mods.damage) || 0) + 1;
    mods.inv.sep2ClueDamage = false;
    log(state, '花费线索的强化攻击：本次攻击+1伤害。');
  };

  s.hooks.enemyDamaged = function (state, info) {
    var e = info && info.enemy;
    if (!e || CTH_IDS.indexOf(String(e.cardId)) < 0 || e.enraged) return;
    flipCthulhu(state, e, info.inv, false);
  };
  s.hooks.enemyEvaded = function (state, info) {
    var e = info && info.enemy;
    if (!e || CTH_IDS.indexOf(String(e.cardId)) < 0) return;
    if (!e.enraged) flipCthulhu(state, e, info.inv, false);
    H.damageEnemy(state, e, 1);
    e.exhausted = false;
  };
  s.hooks.enemyDefeated = function (state, info) {
    var e = info && info.enemy;
    if (!e || CTH_IDS.indexOf(String(e.cardId)) < 0) return;
    state.victoryDisplay = state.victoryDisplay || [];
    state.victoryDisplay.push({ cardId: e.cardId, name: e.name, victory: e.victory, cthulhu: true });
    log(state, e.name + ' 被击败并进入胜利区（' + victoryCthulhu(state) + '/3）。');
    checkFinal(state);
  };

  s.agendaDoomGuard = function (state) {
    if (state.phase === 'ended') return;
    if (state.agenda.stage === 2 && (Number(state.agenda.doom) || 0) >= 10) {
      living(state).forEach(function (p) { p.defeated = true; });
      H.endGame(state, 'lose', '最后的封印失控：每位调查员被击败。');
      return;
    }
    if (state.agenda.stage === 1 && (Number(state.agenda.doom) || 0) >= 3) agendaBack(state);
  };

  s.damageZeroed = function (state, inv, e) {
    return !!e && CTH_IDS.indexOf(String(e.cardId)) >= 0 && !e.enraged;
  };

  s.hooks.choiceResolved = function (state, info) {
    if (!info) return;
    if (info.id === 'sep2NorthDiscard') {
      var top = state.flags.sep2NorthReveal || [];
      var chosen = String(info.choice || '').replace(/^card:/, '');
      var deck = state.flags.sep2NorthDeck || [];
      var rest = top.filter(function (k) { return k !== chosen; });
      if (chosen && chosen !== 'none') (state.flags.sep2CthulhuDiscard = state.flags.sep2CthulhuDiscard || []).push(chosen);
      state.flags.sep2CthulhuDeck = rest.concat(deck);
      state.flags.sep2NorthReveal = null; state.flags.sep2NorthDeck = null;
      return;
    }
    if (info.id === 'sep2Pump') {
      var lid = String(info.choice || '').replace(/^flood:/, '');
      var l = locOf(state, lid);
      if (l) l.flood = Math.max(0, (Number(l.flood) || 0) - 1);
      return;
    }
    if (info.id === 'sep2PlasticityChoice') {
      var c = String(info.choice || '');
      if (c === 'doom') {
        state.agenda.doom = (Number(state.agenda.doom) || 0) + 1;
        log(state, '肥硕身躯：在议程上放1毁灭。');
        s.agendaDoomGuard(state);
      } else if (c === 'flood') {
        var l0 = locOf(state, info.invLoc || (state.inv && state.inv.location));
        if (l0) l0.flood = Math.min(2, (Number(l0.flood) || 0) + 1);
      } else {
        living(state).forEach(function (p) { H.takeDamage(state, p, 1); });
      }
      return;
    }
    if (info.id === 'sep2DominationChoice') {
      var c2 = String(info.choice || '');
      if (c2 === 'doom') {
        state.agenda.doom = (Number(state.agenda.doom) || 0) + 1;
        s.agendaDoomGuard(state);
      } else if (c2 === 'discard') {
        living(state).forEach(function (p) { (p.hand || []).slice(0, 2).forEach(function (cid) { p.hand = p.hand.filter(function (x) { return x !== cid; }); (p.discard = p.discard || []).push(cid); }); });
      } else {
        living(state).forEach(function (p) { p.actions = Math.max(0, (Number(p.actions) || 0) - 1); });
      }
      return;
    }
    if (info.id === 'sep2FhtagnChoice') {
      var c3 = String(info.choice || '');
      if (c3 === 'horror') H.takeHorror(state, state.inv, 2);
      else {
        var at = playersAt(state, state.inv && state.inv.location);
        var other = at.find(function (p) { return p !== state.inv; }) || state.inv;
        if (other) H.takeDamage(state, other, 1);
      }
      return;
    }
    if (info.id === 'sep2TorrentChoice') {
      var c4 = String(info.choice || '');
      var inv4 = state.players.find(function (p) { return String(p.id) === String(info.inv); }) || state.inv;
      if (c4 === 'swim') {
        H.runTestThen(state, 'agility', 4, state.rng || Math.random, { inv: inv4 }, function (ok) {
          if (ok) {
            var l4 = locOf(state, inv4.location);
            if (l4 && l4.links && l4.links.length) inv4.location = l4.links[0];
          } else { H.takeDamage(state, inv4, 1); H.takeHorror(state, inv4, 1); }
        });
      } else {
        H.runTestThen(state, 'combat', 4, state.rng || Math.random, { inv: inv4 }, function (ok) {
          if (!ok) {
            H.takeDamage(state, inv4, 1);
            var aid = (inv4.assets || [])[0];
            if (aid) { inv4.assets = inv4.assets.filter(function (x) { return x !== aid; }); (inv4.discard = inv4.discard || []).push(aid); }
          }
        });
      }
      return;
    }
    if (info.id === 'sep2DreadsightChoice') {
      var d0 = String(info.choice || '');
      var locD = locOf(state, cthLoc(state));
      if (d0 === 'actions') living(state).forEach(function (p) { p.flags = p.flags || {}; p.flags.sep2LoseActionNext = 1; });
      else if (d0 === 'attack') playersAt(state, locD && locD.id).forEach(function (p) { H.enemyAttackNow(state, cthulhu(state).find(function (e) { return String(e.cardId) === '11704'; }), p); });
      else living(state).forEach(function (p) { H.takeHorror(state, p, 1); });
      return;
    }
    if (info.id === 'sep2TidesChoice') {
      var p0 = state.players.find(function (p) { return String(p.id) === String(info.inv); }) || state.inv;
      if (String(info.choice) === 'asset' && p0) {
        var aid = (p0.assets || []).find(function (x) { return !String(x).startsWith('story'); });
        if (aid) { p0.assets = p0.assets.filter(function (x) { return x !== aid; }); (p0.discard = p0.discard || []).push(aid); }
        else H.takeDamage(state, p0, 1);
      } else if (p0) H.takeDamage(state, p0, 1);
      return;
    }
    if (info.id === 'sep2Hospital') {
      var n = Math.max(0, Math.min(3, Number(String(info.choice).replace('n', '')) || 0));
      var p = state.players.find(function (x) { return String(x.id) === String(info.inv); });
      var loc = locOf(state, R.hosp);
      if (p && loc) {
        var take = Math.min(n, Number(p.clues) || 0);
        p.clues -= take; loc.clues = (Number(loc.clues) || 0) + take;
        var e = (state.enemies || []).find(function (x) { return x.location === R.hosp; });
        if (e) H.damageEnemy(state, e, take);
        state.flags.sep2HospRuin = true;
      }
    }
  };

  s.hooks.testResolved = function (state, info) {
    if (!info || !info.inv) return;
    var inv = info.inv, loc = locOf(state, inv.location), token = String(info.token || '');
    if (token === 'cultist' && !info.success && loc && (Number(loc.flood) || 0) >= 2) {
      H.takeDamage(state, inv, 1);
      log(state, '邪教徒标记：失败且地点已淹没，受到1点伤害。');
    }
    if (token === 'tablet' && !info.success && loc && (Number(inv.clues) || 0) > 0) {
      inv.clues = Math.max(0, (Number(inv.clues) || 0) - 1);
      loc.clues = (Number(loc.clues) || 0) + 1;
      log(state, '石板标记：失败，把1个线索放到 ' + loc.name + '。');
    }
    if (token === 'elder_thing' && !info.success) {
      var rd = Number(state.round) || 0;
      if (state.flags.sep2ElderThingRound !== rd) {
        state.flags.sep2ElderThingRound = rd;
        drawCthulhuCard(state);
      }
    }
    if (info.success && locAttachment(state, '11731', inv.location)
      && Number(info.successBy || 0) >= 2) {
      state.attachments = (state.attachments || []).filter(function (a) {
        return !(String(a.cardId) === '11731' && a.targetType === 'location'
          && String(a.targetId) === String(inv.location));
      });
      log(state, '古老迷雾：检定成功且超过难度至少2点，弃掉附属。');
    }
  };

  s.tokenRules = {
    skull: function (state) {
      var w = wrath(state);
      return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -(w + 2) : -w;
    },
    cultist: function (state) { return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -5 : -3; },
    tablet: function (state) { return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -5 : -3; },
    elder_thing: function (state) { return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -3 : -1; }
  };
  s.chaosBag = ['+1', '0', '0', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'skull', 'cultist', 'cultist', 'tablet', 'tablet', 'elder_thing', 'elder_sign'];

  s.statusFor = function (state) {
    var ch = locOf(state, cthLoc(state));
    return [
      '克苏鲁之怒 ' + wrath(state),
      '克苏鲁在 ' + (ch ? ch.name : '—'),
      state.flags.sep2FinalSeal ? ('咒印地点 ' + sigilCount(state) + '/5') : ('胜利区 ' + victoryCthulhu(state) + '/3'),
      '毁坏 ' + ruinedCount(state) + '/7'
    ];
  };
  s.actProgress = function (state) {
    if (state.flags.sep2FinalSeal) return { label: '咒印 ' + sigilCount(state) + '/5', value: sigilCount(state), max: 5 };
    return { label: '克苏鲁 ' + victoryCthulhu(state) + '/3', value: victoryCthulhu(state), max: 3 };
  };

  function curInv(state) { return state.inv || (state.players || [])[0]; }
  function testAt(state, stat, diff, rng, inv, fail) {
    H.runTestThen(state, stat, diff, rng || Math.random, { inv: inv || curInv(state) }, function (ok) {
      if (!ok && fail) fail(state, inv || curInv(state));
    });
  }
  E.registerEncounterEffect('sep2LayWaste', function (state, card, rng, inv) {
    testAt(state, 'agility', wrath(state), rng, inv, function (st, who) { H.takeDamage(st, who, 2); });
  });
  E.registerEncounterEffect('sep2Eyes', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    H.runTestThen(state, 'will', wrath(state), rng || Math.random, { inv: who }, function (ok) {
      if (!ok) { H.takeHorror(state, who, 1); randomDiscard(state, who); }
    });
  });
  E.registerEncounterEffect('sep2Plasticity', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    state.pendingChoice = {
      id: 'sep2PlasticityChoice', inv: who.id, invName: who.name, title: '肥硕身躯', invLoc: who.location,
      text: '选择一项：在议程放1毁灭；提升本地淹没；每位调查员受1伤害或1恐惧。',
      options: [
        { key: 'doom', label: '放1毁灭' },
        { key: 'flood', label: '提升本地淹没' },
        { key: 'damage', label: '全体受1伤害' }
      ], data: {}
    };
  });
  E.registerEncounterEffect('sep2Assault', function (state, card, rng, inv) {
    var failed = false;
    living(state).forEach(function (p) {
      H.runTestQueue(state, 'will', wrath(state), rng || Math.random, { inv: p }, function (ok) { if (!ok) failed = true; });
    });
    if (failed) drawCthulhuCard(state);
  });
  E.registerEncounterEffect('sep2Fhtagn', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    H.runTestThen(state, 'combat', 3, rng || Math.random, { inv: who }, function (ok) {
      if (!ok) {
        state.pendingChoice = {
          id: 'sep2FhtagnChoice', inv: who.id, invName: who.name, title: '“克苏鲁·弗塔根！”',
          text: '选择：受2恐惧，或对你地点的1名调查员造成1点直接伤害。',
          options: [{ key: 'horror', label: '受2恐惧' }, { key: 'damage', label: '对1名调查员造成1伤害' }], data: {}
        };
      }
    });
  });
  E.registerEncounterEffect('sep2Oppressive', function (state, card, rng, inv) {
    var who = inv || curInv(state), loc = locOf(state, who.location);
    testAt(state, 'will', Number(loc && loc.shroud) || 2, rng, who, function (st, p) { H.takeHorror(st, p, 2); });
  });
  E.registerEncounterEffect('sep2Domination', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    state.pendingChoice = {
      id: 'sep2DominationChoice', inv: who.id, invName: who.name, title: '支配',
      text: '选择一项：在议程放1毁灭；每位调查员弃2张手牌；每位调查员失去1个行动。',
      options: [
        { key: 'doom', label: '放1毁灭' },
        { key: 'discard', label: '全体弃2张手牌' },
        { key: 'action', label: '全体失去1行动' }
      ], data: {}
    };
  });
  E.registerEncounterEffect('sep2ElderMist', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    var target = bfs(state, who.location, function (l) { return !(state.attachments || []).some(function (a) { return a.targetType === 'location' && String(a.targetId) === String(l.id); }); });
    if (target) {
      state.attachments = state.attachments || [];
      state.attachments.push({ targetType: 'location', targetId: target.id, cardId: '11731', name: '远古迷雾', traits: '雾' });
      log(state, '远古迷雾附着在 ' + target.name + '。');
    }
  });
  E.registerEncounterEffect('sep2CorrosiveFog', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    var stat = (Number(who.stats.int) || 0) >= (Number(who.stats.combat) || 0) ? 'int' : 'combat';
    H.runTestThen(state, stat, 4, rng || Math.random, { inv: who }, function (ok) {
      if (ok) return;
      var margin = Number(state.lastTest && state.lastTest.margin) || 0;
      H.takeDamage(state, who, 1);
      if (margin >= 3) {
        (who.assets || []).forEach(function (aid) {
          var c = (E.CARDS || {})[aid] || (window.CARDS || {})[aid] || {};
          if (Number(c.health) > 0) { who.assets = who.assets.filter(function (x) { return x !== aid; }); (who.discard = who.discard || []).push(aid); }
        });
      }
    });
  });
  E.registerEncounterEffect('sep2DeadlyTorrent', function (state, card, rng, inv) {
    var who = inv || curInv(state), loc = locOf(state, who.location);
    if (!loc || (Number(loc.flood) || 0) === 0) { H.drawEncounter(state, rng || Math.random, who); return; }
    state.pendingChoice = {
      id: 'sep2TorrentChoice', inv: who.id, invName: who.name, title: '致命洪流',
      text: '选择：敏捷(4)游到安全处；或战力(4)站稳。',
      options: [{ key: 'swim', label: '敏捷(4)游走' }, { key: 'stand', label: '战力(4)站稳' }], data: {}
    };
  });
  E.registerEncounterEffect('sep2SomethingWater', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    var to = nearestFloodable(state, who.location);
    if (to) { var l = locOf(state, to); l.flood = Math.min(2, (Number(l.flood) || 0) + 1); }
    H.drawEncounter(state, rng || Math.random, who);
  });
  E.registerEncounterEffect('sep2OminousSilence', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    state.attachments = state.attachments || [];
    state.attachments.push({ targetType: 'player', targetId: who.id, cardId: '11738', name: '不祥的寂静', traits: '预兆' });
    who.flags = who.flags || {}; who.flags.sep2Ominous = true;
  });
  E.registerEncounterEffect('sep2Dreams', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    state.attachments = state.attachments || [];
    state.attachments.push({ targetType: 'player', targetId: who.id, cardId: '01182', name: '拉莱耶之梦', traits: '预兆' });
    who.flags = who.flags || {};
    who.flags.sep2Dreams = true;
    if (!who.flags.sep2DreamSan) {
      who.flags.sep2DreamSan = true;
      who.maxSanity = Math.max(1, (Number(who.maxSanity) || 1) - 1);
      who.sanity = Math.min(Number(who.sanity) || 0, who.maxSanity);
    }
    log(state, who.name + ' 得到-1意志和-1神智上限。');
  });

  E.registerContent({ scenarios: { oa_11688a: s } });
})();
