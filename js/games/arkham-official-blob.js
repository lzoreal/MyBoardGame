/* Arkham Horror LCG · The Blob That Ate Everything / 吞噬万物 (oa_85001)
 *
 * 手工化依据：
 * - 官方规则书 The Blob That Ate Everything Scenario Pack（Single Group Mode）
 * - 官方卡文 85001–85053
 * - ArkhamDB: https://arkhamdb.com/set/blob
 *
 * 本文件只实现单组模式（1–4 人），不实现 Epic Multiplayer 的跨桌共享。
 * 核心结构：随机地点图、总线索目标、总生命池、对策、心脏暴露循环、
 * Blob X 伤害转化、三张议程吞噬地点、四条第一章故事。
 */
(function () {
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var H = E.helpers;

  var CRATER = '85010';
  var RESEARCH = '85011';
  var HQ = '85012';
  var FUNGUS = '85013';
  var SILT = '85018';
  var SLIPPERY = '85019';
  var DRY = '85020';
  var HEART = 'blobHeart';

  var QZ = ['85014', '85015', '85016', '85017', '85018', '85019', '85020'];
  var STORY_IDS = ['85021', '85022', '85023', '85024'];
  var STORY_NAMES = { '85021': '营救化学家', '85022': '取回样本', '85023': '击退米戈', '85024': '清除炸弹' };

  function log(state, text) { H.log(state, text); }
  function per(state) { return Math.max(1, (state.players || []).length); }
  function living(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
  }
  function shuffle(list, rng) {
    var r = rng || Math.random;
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }
  function activeLocs(state) {
    return Object.keys(state.locations || {}).filter(function (id) {
      return state.locations[id] && state.locations[id].inPlay !== false;
    });
  }
  function oozified(loc) {
    return !!loc && String(loc.traits || '').indexOf('软泥污染') >= 0;
  }
  function isOoze(e) {
    return !!e && String(e.traits || '').indexOf('软泥') >= 0;
  }
  function heart(state) {
    return (state.enemies || []).find(function (e) { return e.key === HEART && e.health > 0; });
  }
  function playerAt(state, locId) {
    return living(state).filter(function (p) { return p.location === locId; });
  }
  function nearest(state, from, trait, filter) {
    var seen = {}; var q = [from]; var first = null;
    while (q.length) {
      var id = q.shift(); if (!id || seen[id]) continue; seen[id] = true;
      var l = state.locations[id];
      if (!l || l.inPlay === false) continue;
      if (id !== from && String(l.traits || '').indexOf(trait) >= 0 && (!filter || filter(l))) { first = id; break; }
      (l.links || []).forEach(function (x) { if (!seen[x]) q.push(x); });
    }
    return first;
  }
  function farthestFromParty(state, trait) {
    var pool = activeLocs(state).filter(function (id) {
      var l = state.locations[id];
      return String(l.traits || '').indexOf(trait) >= 0;
    });
    var best = null; var bestD = -1;
    pool.forEach(function (id) {
      var d = 999;
      living(state).forEach(function (p) {
        var dist = distance(state, p.location, id);
        if (dist >= 0 && dist < d) d = dist;
      });
      if (d > bestD) { bestD = d; best = id; }
    });
    return best;
  }
  function distance(state, from, to) {
    if (!from || !to) return -1;
    var seen = {}; var q = [[from, 0]];
    while (q.length) {
      var cur = q.shift(); var id = cur[0]; var d = cur[1];
      if (id === to) return d;
      if (seen[id]) continue; seen[id] = true;
      ((state.locations[id] && state.locations[id].links) || []).forEach(function (x) {
        if (!seen[x]) q.push([x, d + 1]);
      });
    }
    return -1;
  }
  function nextStep(state, from, goal) {
    if (!from || !goal || from === goal) return null;
    var seen = {}; var q = [[from, null]];
    while (q.length) {
      var cur = q.shift(); var id = cur[0]; var first = cur[1];
      if (seen[id]) continue; seen[id] = true;
      var links = ((state.locations[id] && state.locations[id].links) || []);
      for (var i = 0; i < links.length; i++) {
        var n = links[i];
        if (n === goal) return first || n;
        if (!seen[n]) q.push([n, first || n]);
      }
    }
    return null;
  }
  function addVictory(state, rec) {
    state.victoryDisplay = state.victoryDisplay || [];
    var key = String(rec.id || rec.cardId || rec.name);
    if (!state.victoryDisplay.some(function (x) { return String(x.id || x.cardId || x.name) === key; })) {
      state.victoryDisplay.push(rec);
    }
  }
  function defeatVictoryEnemy(state, e) {
    if (!e) return;
    addVictory(state, {
      id: e.cardId || e.key, cardId: e.cardId, name: e.name,
      victory: Number(e.victory) || 1, elite: !!e.elite, source: 'enemy'
    });
  }
  function damageBlob(state, n, reason) {
    if (!n || state.phase === 'ended') return;
    state.blobHealth = Math.max(0, (Number(state.blobHealth) || 0) - Number(n));
    state.blobDamageTotal = (Number(state.blobDamageTotal) || 0) + Number(n);
    log(state, '个体代号8L-08 受到 ' + n + ' 点伤害（剩余 ' + state.blobHealth + '）' + (reason ? '：' + reason : ''));
    if (state.blobHealth <= 0 && !state.pendingResolution) {
      state.pendingResolution = {
        id: 'blob-victory', title: 'R2 · 异常被收容',
        text: '个体代号8L-08 被彻底击溃，黑水镇的异常终于停止扩张。',
        choices: ['R2']
      };
    }
  }
  function devourCard(state, inv, cardId, from) {
    if (!inv || !cardId) return false;
    var removed = false;
    [inv.hand || [], inv.discard || [], inv.deck || []].forEach(function (list) {
      var ix = list.indexOf(cardId);
      if (ix >= 0) { list.splice(ix, 1); removed = true; }
    });
    inv.assetInstances = (inv.assetInstances || []).filter(function (a) {
      if (String(a.cardId || a.id) !== String(cardId)) return true;
      removed = true; return false;
    });
    inv.assets = (inv.assets || []).filter(function (id) {
      if (String(id) !== String(cardId)) return true;
      removed = true; return false;
    });
    if (removed) {
      state.blobDevoured = state.blobDevoured || [];
      state.blobDevoured.push({ cardId: cardId, from: from || 'unknown', inv: inv.id });
      state.blobConsumedCount = (Number(state.blobConsumedCount) || 0) + 1;
      log(state, '个体代号8L-08 吞噬了 ' + inv.name + ' 的「' + ((E.CARDS[cardId] && E.CARDS[cardId].name) || cardId) + '」。');
    }
    return removed;
  }
  function addSetAsideEncounter(state, cardId, effect, name) {
    state.encounter = state.encounter || { deck: [], discard: [] };
    state.encounter.deck.push({ key: 'blobEnc_' + cardId, cardId: cardId, name: name, effect: effect });
  }
  function spawnEnemy(state, key, loc, opts) {
    var e = H.spawnEnemy(state, key, loc);
    if (!e) return null;
    e.blobValue = Number((opts && opts.blobValue) || 0);
    e.ignoreAlarmBelow = 0;
    if (opts && opts.exhausted) { e.exhausted = true; e.engaged = false; e.engagedWith = []; }
    if (state.act.stage === 3 && isOoze(e)) { e.retaliate = true; e.blobValue = 0; }
    if (state.blobMiGoBuff && String(e.cardId) === '85033') {
      e.maxHealth = (Number(e.maxHealth) || 1) + 2;
      e.health = e.maxHealth;
      e.evade = (Number(e.evade) || 0) + 2;
    }
    return e;
  }
  function spawnOoze(state, cardId, loc) {
    var defs = {
      '85039': { key: 'blobSmallOoze', blob: 1 },
      '85040': { key: 'blobGraspingOoze', blob: 3 },
      '85041': { key: 'blobCubicOoze', blob: 2 },
      '85042': { key: 'blobOozewraith', blob: 5 }
    };
    var d = defs[cardId]; if (!d) return null;
    return spawnEnemy(state, d.key, loc, { blobValue: d.blob });
  }
  function spawnMiGo(state, cardId, loc) {
    var defs = {
      '85027': 'blobMiGoLeader', '85033': 'blobMiGoEngineer',
      '85034': 'blobMiGoHarvester', '85035': 'blobMiGoInterceptor',
      '85036': 'blobMiGoAbductor'
    };
    return spawnEnemy(state, defs[cardId], loc, {});
  }
  function addStoryAsset(state, key, cardId, name, loc, controller, opts) {
    state.storyAssets = state.storyAssets || [];
    var a = {
      key: key, cardId: cardId, name: name, location: loc || null,
      controller: controller || null, exhausted: false, face: 'front',
      text: (opts && opts.text) || '', uses: (opts && opts.uses) || 0,
      usesMax: (opts && opts.usesMax) || 0, health: (opts && opts.health) || 0,
      maxHealth: (opts && opts.maxHealth) || 0, sanity: (opts && opts.sanity) || 0,
      maxSanity: (opts && opts.maxSanity) || 0, removeWhenDown: !!(opts && opts.removeWhenDown),
      damage: 0, horror: 0
    };
    state.storyAssets.push(a);
    return a;
  }
  function storyAsset(state, key) {
    return (state.storyAssets || []).find(function (a) { return a.key === key; });
  }
  function removeStoryAsset(state, key) {
    state.storyAssets = (state.storyAssets || []).filter(function (a) { return a.key !== key; });
  }
  function blobStoryAsset(state) {
    return state.blobStoryCard ? (E.CARDS[state.blobStoryCard] || {}) : null;
  }
  function addBomb(state, locId) {
    if (!locId || !state.locations[locId]) return;
    state.blobBombs = state.blobBombs || [];
    if (state.blobBombs.indexOf(locId) < 0) state.blobBombs.push(locId);
    state.locations[locId].blobBomb = true;
  }
  function removeBomb(state, locId) {
    state.blobBombs = (state.blobBombs || []).filter(function (id) { return id !== locId; });
    if (state.locations[locId]) delete state.locations[locId].blobBomb;
  }
  function allBombsGone(state) { return !(state.blobBombs || []).length; }
  function consumeLocation(state, locId) {
    var loc = state.locations[locId];
    if (!loc || loc.inPlay === false || locId === CRATER) return false;
    if (heart(state) && heart(state).location === locId) return false;
    var before = (Number(loc.clues) || 0);
    state.blobConsumedLocations = state.blobConsumedLocations || [];
    state.blobConsumedLocations.push(locId);
    state.blobConsumedCount = (Number(state.blobConsumedCount) || 0) + 1 + before;
    (state.enemies || []).forEach(function (e) {
      if (e.location !== locId) return;
      if (isOoze(e)) e.health = 0;
      else e.health = 0;
    });
    state.enemies = (state.enemies || []).filter(function (e) { return e.health > 0; });
    state.storyAssets = (state.storyAssets || []).filter(function (a) { return a.location !== locId; });
    playerAt(state, locId).forEach(function (p) {
      H.takeDamage(state, p, 99, { direct: true, event: 'devoured' });
    });
    Object.keys(state.locations).forEach(function (id) {
      var l = state.locations[id];
      l.links = (l.links || []).filter(function (x) { return x !== locId; });
    });
    loc.inPlay = false;
    loc.revealed = false;
    log(state, '个体代号8L-08 吞噬了 ' + loc.name + '。');
    return true;
  }
  function devourTwoLocations(state) {
    var candidates = activeLocs(state).filter(function (id) {
      return id !== CRATER && oozified(state.locations[id]) && !(heart(state) && heart(state).location === id);
    });
    // 优先吞噬边缘地点，避免一次移除后地图断开。
    candidates.sort(function (a, b) {
      return (state.locations[a].links || []).length - (state.locations[b].links || []).length;
    });
    var n = 0;
    while (candidates.length && n < 2) {
      var id = candidates.shift();
      if (consumeLocation(state, id)) n++;
    }
    if (!living(state).length && !state.pendingResolution) {
      state.pendingResolution = { id: 'blob-all-devoured', title: 'R1 · 吞噬宇宙', text: '所有调查员都被吞噬。', choices: ['R1'] };
    }
  }
  function fillOozifiedClues(state) {
    activeLocs(state).forEach(function (id) {
      var l = state.locations[id];
      if (!oozified(l)) return;
      var cap = Number(l.clues0 != null ? l.clues0 : l.clues) || 0;
      var add = Math.min(per(state), Math.max(0, cap - (Number(l.clues) || 0)));
      if (add > 0) { l.clues += add; log(state, l.name + ' 补充 ' + add + ' 个线索。'); }
    });
  }

  /* ---------------- 随机地点布局 ---------------- */

  var BASE = {
    '85010': { cardId: '85010', name: '陨石坑', clues: 2, shroud: 1, traits: '软泥污染', text: '[行动]花费1对策：对“个体代号8L-08”或任意地点的1个[[复体]]敌人造成3点伤害。\n强制 - 当一轮结束时：位于陨石坑上的每位调查员受到1点伤害。' },
    '85011': { cardId: '85011', name: '研究营地', clues: 0, shroud: 2, traits: '', text: '[行动]花费2线索：获得1对策。\n[行动]花费1对策：在研究营地上放置2个线索。' },
    '85012': { cardId: '85012', name: '临时指挥部', clues: 0, shroud: 2, traits: '', text: '[行动]花费1对策：选择一项：治愈3点伤害；治愈3点恐惧；获得5个资源；抽取3张卡牌。' },
    '85013': { cardId: '85013', name: '真菌坟林', clues: 0, shroud: 5, traits: '', text: '[行动]花费1对策：选择任意地点上的1个[[米戈]]敌人并检定[智力](0)。每超过难度1点造成1点伤害，最多5点。' },
    '85014': { cardId: '85014', name: '阴沟', clues: 1, shroud: 5, traits: '软泥污染', text: '[行动]：检定[智力](1)。成功则移动到最多X次连接的地点，X为超过难度的点数。' },
    '85015': { cardId: '85015', name: '廊桥', clues: 1, shroud: 3, traits: '软泥污染', text: '[快速]：选择位于廊桥的1个消耗状态的[[复体]]敌人，检定[智力](X)，X为其躲避值。成功则击败它。每场游戏最多成功一次。' },
    '85016': { cardId: '85016', name: '水塔', clues: 1, shroud: 4, traits: '软泥污染', text: '[行动]如果水塔没有线索：检定[智力](3)。成功则对水塔和所有连接地点的每个[[软泥]]敌人造成3点伤害。每场游戏最多成功一次。' },
    '85017': { cardId: '85017', name: '教堂', clues: 1, shroud: 4, traits: '软泥污染', text: '[行动]如果教堂没有线索：选择教堂或连接地点的1个[[软泥]]敌人，将其朝远离教堂方向移动1地点并自动躲避。每场游戏一次。' },
    '85018': { cardId: '85018', name: '淤泥河床', clues: 0, shroud: 2, traits: '软泥污染', text: '强制 - 在1个[[复体]]敌人生成在淤泥河床后：在此放置1个线索。该敌人本轮不能受到伤害。' },
    '85019': { cardId: '85019', name: '黏滑街道', clues: 2, shroud: 3, traits: '软泥污染', text: '强制 - 在你发现黏滑街道的线索后：抽等量混乱标记。每抽出1个[骷髅]或[自动失败]，受到1点伤害或1点恐惧。' },
    '85020': { cardId: '85020', name: '干枯农地', clues: 1, shroud: 3, traits: '软泥污染', text: '你位于干枯农地时，不能获得资源。强制 - 你在干枯农地结束自己的回合后：失去1资源。' }
  };

  var SLOT_ADJ = {
    center: ['innerN', 'innerE', 'innerS', 'innerW'],
    innerN: ['center', 'outerNE', 'outerNW'],
    innerE: ['center', 'outerNE', 'outerSE'],
    innerS: ['center', 'outerSE', 'outerSW'],
    innerW: ['center', 'outerSW', 'outerNW'],
    outerNE: ['innerN', 'innerE'],
    outerSE: ['innerE', 'innerS', 'extra'],
    outerSW: ['innerS', 'innerW', 'extra'],
    outerNW: ['innerW', 'innerN'],
    extra: ['outerSE', 'outerSW']
  };
  var SLOT_POS = {
    center: [50, 50], innerN: [50, 20], innerE: [82, 50], innerS: [50, 80], innerW: [18, 50],
    outerNE: [82, 20], outerSE: [82, 80], outerSW: [18, 80], outerNW: [18, 20], extra: [50, 96]
  };

  function layout(state, rng) {
    var qz = QZ.slice();
    shuffle(qz, rng);
    var removed = qz.pop();
    var innerQ = qz.splice(0, 2);
    var outerQ = qz.splice(0, 3);
    var extraQ = qz[0];
    var bySlot = {
      center: CRATER, innerN: RESEARCH, innerE: HQ,
      innerS: innerQ[0], innerW: innerQ[1],
      outerNE: FUNGUS, outerSE: outerQ[0], outerSW: outerQ[1], outerNW: outerQ[2],
      extra: extraQ
    };
    var cards = {};
    Object.keys(state.locations || {}).forEach(function (id) {
      var l = state.locations[id];
      l.inPlay = false; l.revealed = false; l.links = [];
      cards[id] = l;
    });
    Object.keys(bySlot).forEach(function (slot) {
      var id = bySlot[slot];
      var l = cards[id]; if (!l) return;
      l.x = SLOT_POS[slot][0]; l.y = SLOT_POS[slot][1];
      l.inPlay = true; l.revealed = true;
    });
    Object.keys(SLOT_ADJ).forEach(function (slot) {
      var id = bySlot[slot];
      SLOT_ADJ[slot].forEach(function (nslot) {
        var other = bySlot[nslot];
        if (!cards[id] || !cards[other]) return;
        if (cards[id].links.indexOf(other) < 0) cards[id].links.push(other);
        if (cards[other].links.indexOf(id) < 0) cards[other].links.push(id);
      });
    });
    state.blobRemovedLocation = removed;
    cards[removed].inPlay = false;
    state.start = HQ;
    state.players.forEach(function (p) { p.location = HQ; });
    return bySlot;
  }

  /* ---------------- 总生命池 / 心脏 ---------------- */

  function exposeWeakness(state) {
    var candidates = activeLocs(state).filter(function (id) {
      return oozified(state.locations[id]) && id !== CRATER;
    });
    if (!candidates.length) {
      state.pendingResolution = { id: 'blob-no-heart', title: 'R1 · 吞噬宇宙', text: '已经没有可以暴露心脏的软泥污染地点。', choices: ['R1'] };
      return;
    }
    var loc = candidates[Math.floor((state.rng || Math.random)() * candidates.length)];
    var e = spawnEnemy(state, HEART, loc, {});
    if (e) {
      e.massive = true; e.retaliate = true; e.cannotDefeat = true; e.noAutoEvade = true;
      e.noAoO = true; e.evade = 99; e.fight = -2; e.damage = 2; e.horror = 2;
      e.health = 15; e.maxHealth = 15; e.damageTaken = 0; e.blobAppliedDamage = 0;
      e.elite = true; e.traits = '怪物. 软泥. 精英. 庞大';
      e.text = '庞大。反击。X为其上的伤害。不能被躲避，也不会进行趁乱攻击。伤害不能超过15。';
    }
    state.act.stage = 2;
    state.act.cardId = '85007';
    state.act.label = '第2幕 · 外星生理';
    state.act.clues = 0;
    state.act.progress = 0;
    state.blobActClues = 0;
    log(state, '脆弱心脏在' + state.locations[loc].name + '暴露。它在软泥表层下搏动。');
  }
  function finishHeartRound(state) {
    var e = heart(state);
    if (!e) {
      // 没有心脏时仍然推进，避免剧本卡住。
      state.act.stage = 3; state.act.cardId = '85008'; state.act.label = '第3幕 · 黑水之祸';
      log(state, '第2幕结束：心脏不在场，仍进入黑水之祸。');
      return;
    }
    var x = Number(e.damageTaken) || 0;
    state.enemies = (state.enemies || []).filter(function (x) { return x !== e; });
    log(state, '第2幕结束：从脆弱心脏移除 ' + x + ' 点伤害。');
    if (x >= 1) {
      var spawned = 0;
      var pool = activeLocs(state).filter(function (id) { return oozified(state.locations[id]); });
      var needHealth = x;
      var seq = ['85039', '85041', '85040'];
      var idx = 0;
      while (needHealth > 0 && idx < 20 && pool.length) {
        var cardId = seq[idx % seq.length]; idx++;
        var d = spawnOoze(state, cardId, pool[Math.floor((state.rng || Math.random)() * pool.length)]);
        spawned++;
        needHealth -= (d && (cardId === '85040' ? 5 : cardId === '85039' ? 3 : 4)) || 3;
      }
      log(state, '心脏爆裂：生成 ' + spawned + ' 个复体软泥。');
    }
    state.act.stage = 3; state.act.cardId = '85008'; state.act.label = '第3幕 · 黑水之祸';
    state.act.clues = 0; state.act.progress = 0;
    log(state, '第3幕：黑水之祸。本轮结束时必须推进；本幕会循环回第1幕。');
  }
  function finishBlackWater(state) {
    fillOozifiedClues(state);
    (state.enemies || []).forEach(function (e) {
      if (isOoze(e) && state.act.stage === 3) e.retaliate = true;
    });
    // 第3幕背面：第一次推进时，把米戈工兵洗入遭遇牌堆。
    if (!state.blobMiGoAdded) {
      state.blobMiGoAdded = true;
      ['85033', '85033', '85033'].forEach(function (id) {
        addSetAsideEncounter(state, id, 'blobSpawnEngineer', '米戈工兵');
      });
      state.encounter.deck = shuffle((state.encounter.deck || []).concat(state.encounter.discard || []), state.rng || Math.random);
      state.encounter.discard = [];
      log(state, '第3幕：米戈工兵加入遭遇牌堆。');
    }
    if (!state.blobStoryCard) startStory(state);
    state.act.stage = 1; state.act.cardId = '85006';
    state.act.label = '第1幕 · 暴露弱点'; state.act.clues = 0; state.act.progress = 0;
    state.blobActClues = 0;
    state.blobHeartSpawned = false;
    log(state, '黑水之祸退去。场景重置为第1幕 · 暴露弱点。');
  }
  function cleanupStory(state) {
    ['chemist', 'sample', 'armyPlans', 'blobStory'].forEach(function (k) { removeStoryAsset(state, k); });
    state.enemies = (state.enemies || []).filter(function (e) {
      return ['85027', '85034', '85035', '85036'].indexOf(String(e.cardId)) < 0;
    });
    (state.blobBombs || []).forEach(function (locId) { removeBomb(state, locId); });
    state.blobBombs = [];
  }
  function startStory(state) {
    cleanupStory(state);
    state.blobStoryDeck = state.blobStoryDeck || [];
    if (!state.blobStoryDeck.length) {
      var discard = state.blobStoryDiscard || [];
      if (discard.length) {
        state.blobStoryDeck = shuffle(discard.slice(), state.rng || Math.random);
        state.blobStoryDiscard = [];
        log(state, '故事牌库耗尽：将已结算的4个第一章洗回故事牌库。');
      } else {
        state.blobStoryDeck = shuffle(STORY_IDS.slice(), state.rng || Math.random);
      }
    }
    var id = state.blobStoryDeck.shift();
    if (!id) return;
    state.blobStoryCard = id;
    state.blobStoryFlags = {};
    state.blobMiGoBuffThisStory = false;
    state.blobStoryHistory = state.blobStoryHistory || [];
    state.blobStoryHistory.push(id);
    if (id === '85021') {
      spawnMiGo(state, '85036', FUNGUS);
      var chemistLoc = farthestFromParty(state, '软泥污染') || FUNGUS;
      addStoryAsset(state, 'chemist', '85025', '大学化学家', chemistLoc, null, {
        text: '行动：谈判。检定意志或智力(3)。成功则从供应堆放置1资源；达到每调查员1个后由你控制。',
        health: 3, maxHealth: 3, removeWhenDown: true
      });
      addStoryAsset(state, 'blobStory', id, '营救化学家', null, null, { text: '第一章：救出化学家，获得万用溶剂。', story: true });
      log(state, '第一章「营救化学家」：米戈诱拐者在真菌坟林，化学家在' + state.locations[chemistLoc].name + '。');
    } else if (id === '85022') {
      spawnMiGo(state, '85034', FUNGUS);
      addStoryAsset(state, 'sample', '85026', '陨石样本', CRATER, null, {
        text: '若所在地点无线索：行动，检定意志或敏捷(6)，成功则取得控制。'
      });
      addStoryAsset(state, 'blobStory', id, '取回样本', null, null, { text: '第一章：把陨石样本带到研究营地。', story: true });
      log(state, '第一章「取回样本」：米戈收割者在真菌坟林，陨石样本在陨石坑。');
    } else if (id === '85023') {
      spawnMiGo(state, '85027', FUNGUS);
      state.locations[FUNGUS].clues = (Number(state.locations[FUNGUS].clues) || 0) + per(state);
      addStoryAsset(state, 'blobStory', id, '击退米戈', null, null, { text: '第一章：击败米戈统领，或守住真菌坟林。', story: true });
      log(state, '第一章「击退米戈」：米戈统领在真菌坟林，坟林获得 ' + per(state) + ' 个线索。');
    } else if (id === '85024') {
      spawnMiGo(state, '85035', FUNGUS);
      var plans = addStoryAsset(state, 'armyPlans', '85028', '军队计划', null, null, {
        text: '地点上的恐惧标记表示炸弹。强制：轮末移除本卡1点伤害。', health: 5, maxHealth: 5
      });
      var bombs = activeLocs(state).filter(function (x) { return oozified(state.locations[x]) && x !== CRATER; });
      bombs.sort(function (a, b) {
        return distance(state, CRATER, b) - distance(state, CRATER, a);
      });
      bombs.slice(0, per(state)).forEach(function (x) { addBomb(state, x); });
      addStoryAsset(state, 'blobStory', id, '清除炸弹', null, null, { text: '第一章：拆除所有炸弹，或让军队计划被打空。', story: true });
      log(state, '第一章「清除炸弹」：米戈干预者在真菌坟林，军队计划有5点伤害，' + (state.blobBombs || []).length + ' 个炸弹。');
    }
  }
  function finishStory(state, flag, text) {
    if (!state.blobStoryCard) return;
    state.blobStoryFlags = state.blobStoryFlags || {};
    state.blobStoryFlags[flag] = true;
    log(state, '第一章「' + ((E.CARDS[state.blobStoryCard] && E.CARDS[state.blobStoryCard].name) || state.blobStoryCard) + '」：' + text);
    var id = state.blobStoryCard;
    var storyMarker = storyAsset(state, 'blobStory');
    if (storyMarker) { storyMarker.face = 'back'; storyMarker.text = text; }
    if (id === '85021') {
      if (flag === 'chemistRescued') {
        removeStoryAsset(state, 'chemist');
        addStoryAsset(state, 'solvent', '85029', '万用溶剂', null, living(state)[0] && living(state)[0].id, { uses: 4, usesMax: 4, text: '使用(4补给)。行动：花费1补给，检定智力(1)丢弃屏障；或对非精英敌人检定智力(X)。' });
        var ab = (state.enemies || []).find(function (e) { return String(e.cardId) === '85036'; });
        if (ab) { defeatVictoryEnemy(state, ab); ab.health = 0; state.enemies = state.enemies.filter(function (e) { return e !== ab; }); }
        var oz = (state.enemies || []).find(isOoze);
        if (oz) damageBlob(state, 3, '万用溶剂');
        log(state, '化学家获救：获得万用溶剂。');
      } else {
        removeStoryAsset(state, 'chemist');
        state.enemies = (state.enemies || []).filter(function (e) { return String(e.cardId) !== '85036'; });
        living(state).forEach(function (p) { H.takeHorror(state, p, 1); });
        state.blobCountermeasures = Math.max(0, (Number(state.blobCountermeasures) || 0) - 1);
        log(state, '公式未完成：失去1对策。');
      }
    } else if (id === '85022') {
      if (flag === 'sampleLost') {
        removeStoryAsset(state, 'sample');
        state.enemies = (state.enemies || []).filter(function (e) { return String(e.cardId) !== '85034'; });
        state.blobCountermeasures = Math.max(0, (Number(state.blobCountermeasures) || 0) - 2);
        log(state, '样本已丢失：失去2对策。');
      } else {
        removeStoryAsset(state, 'sample');
        addStoryAsset(state, 'pet', '85030', '软泥宠物', null, living(state)[0] && living(state)[0].id, { text: '快速：击败所在地点1个剩余生命值不超过2的非精英敌人。' });
        var har = (state.enemies || []).find(function (e) { return String(e.cardId) === '85034'; });
        if (har) { defeatVictoryEnemy(state, har); har.health = 0; state.enemies = state.enemies.filter(function (e) { return e !== har; }); }
        state.blobCountermeasures = (Number(state.blobCountermeasures) || 0) + 2;
        log(state, '样本已取回：获得软泥宠物与2对策。');
      }
    } else if (id === '85023') {
      if (flag === 'miGoSecretStolen') {
        state.enemies = (state.enemies || []).filter(function (e) { return String(e.cardId) !== '85027'; });
        state.blobMiGoBuff = true;
        state.blobMiGoBuffThisStory = true;
        (state.enemies || []).forEach(function (e) {
          if (String(e.cardId) === '85033') { e.maxHealth = (Number(e.maxHealth) || 1) + 2; e.health = e.maxHealth; e.evade = (Number(e.evade) || 0) + 2; }
        });
        log(state, '米戈窃取了软泥的秘密：米戈工兵 +2 生命、+2 躲避。');
      } else {
        removeStoryAsset(state, 'blobStory');
        addStoryAsset(state, 'miGoWeapon', '85031', '米戈武器', null, living(state)[0] && living(state)[0].id, { uses: 3, usesMax: 3, text: '使用(3子弹)。行动：花费1子弹攻击，+2战斗、+1伤害。' });
        var leader = (state.enemies || []).find(function (e) { return String(e.cardId) === '85027'; });
        if (leader) { defeatVictoryEnemy(state, leader); leader.health = 0; state.enemies = state.enemies.filter(function (e) { return e !== leader; }); }
        state.enemies = (state.enemies || []).filter(function (e) { return String(e.cardId) !== '85033'; });
        state.blobCountermeasures = (Number(state.blobCountermeasures) || 0) + 1;
        log(state, '米戈被击退：获得米戈武器与1对策。');
      }
    } else if (id === '85024') {
      if (flag === 'bombsDetonated') {
        (state.blobBombs || []).forEach(function (locId) {
          playerAt(state, locId).forEach(function (p) { H.takeDamage(state, p, 3, { direct: true }); });
          removeBomb(state, locId);
        });
        removeStoryAsset(state, 'armyPlans');
        state.enemies = (state.enemies || []).filter(function (e) { return String(e.cardId) !== '85035'; });
        state.blobHealth = Math.min(state.blobMaxHealth || 999, (Number(state.blobHealth) || 0) + 5);
        log(state, '炸弹引爆：军队计划被摧毁，个体代号8L-08 治愈5点伤害。');
      } else {
        (state.blobBombs || []).forEach(function (locId) { removeBomb(state, locId); });
        removeStoryAsset(state, 'armyPlans');
        addStoryAsset(state, 'wilson', '85032', '威尔逊·斯图尔特中尉', null, living(state)[0] && living(state)[0].id, { text: '快速：消耗，弃1张手牌或牌堆顶1张；按图标获得意志/智力/战斗/敏捷效果。', health: 3, maxHealth: 3, sanity: 3, maxSanity: 3 });
        var inter = (state.enemies || []).find(function (e) { return String(e.cardId) === '85035'; });
        if (inter) { defeatVictoryEnemy(state, inter); inter.health = 0; state.enemies = state.enemies.filter(function (e) { return e !== inter; }); }
        living(state).forEach(function (p) { p.horror = Math.max(0, (Number(p.horror) || 0) - 1); });
        state.blobCountermeasures = (Number(state.blobCountermeasures) || 0) + 1;
        log(state, '炸弹已清除：获得威尔逊中尉与1对策。');
      }
    }
    state.blobStoryDiscard = state.blobStoryDiscard || [];
    state.blobStoryDiscard.push(id);
    removeStoryAsset(state, 'blobStory');
    state.blobStoryCard = null;
  }
  function checkStoryTriggers(state) {
    if (!state.blobStoryCard) return;
    var id = state.blobStoryCard;
    var flags = state.blobStoryFlags = state.blobStoryFlags || {};
    if (id === '85021') {
      var chemist = storyAsset(state, 'chemist');
      if (chemist) {
        if (chemist.controller && state.players.some(function (p) { return p.id === chemist.controller && p.location === HQ; })) {
          return finishStory(state, 'chemistRescued', '化学家获救。');
        }
        if (chemist.health != null && chemist.health <= 0) return finishStory(state, 'formulaIncomplete', '化学家被击败。');
      }
    }
    if (id === '85022') {
      var sample = storyAsset(state, 'sample');
      if (sample && sample.controller && state.players.some(function (p) { return p.id === sample.controller && p.location === RESEARCH; })) {
        return finishStory(state, 'sampleRetrieved', '样本已取回。');
      }
      var reaper = (state.enemies || []).find(function (e) { return String(e.cardId) === '85034' && e.attachedSample && e.location === FUNGUS; });
      if (reaper) return finishStory(state, 'sampleLost', '样本已丢失。');
    }
    if (id === '85023' && !state.blobMiGoBuffThisStory) {
      var leader2 = (state.enemies || []).find(function (e) { return String(e.cardId) === '85027' && e.health > 0; });
      if (!leader2) return finishStory(state, 'miGoRepelled', '米戈被击退。');
      if ((Number(state.locations[FUNGUS].clues) || 0) >= 4 * per(state)) return finishStory(state, 'miGoSecretStolen', '软泥的秘密被窃取。');
      if ((Number(state.locations[FUNGUS].clues) || 0) <= 0) return finishStory(state, 'miGoRepelled', '米戈被击退。');
    }
    if (id === '85024') {
      var plans = storyAsset(state, 'armyPlans');
      if (!plans || (Number(plans.health) || 0) <= 0) return finishStory(state, 'bombsDetonated', '炸弹已引爆。');
      if (allBombsGone(state)) return finishStory(state, 'bombsDefused', '炸弹已被清除。');
    }
  }

  /* ---------------- 地点能力 ---------------- */

  function spendMeasure(state, n) {
    if ((Number(state.blobCountermeasures) || 0) < n) return false;
    state.blobCountermeasures -= n;
    log(state, '花费 ' + n + ' 个对策（剩余 ' + state.blobCountermeasures + '）。');
    return true;
  }
  function chooseTargets(state, inv, title, options, id, data) {
    if (!options.length) return false;
    state.pendingChoice = { id: id, inv: inv.id, invName: inv.name, title: title, text: '', options: options, data: data || {} };
    return true;
  }
  function enemyOptions(state, filter, prefix) {
    return (state.enemies || []).filter(function (e) { return e.health > 0 && (!filter || filter(e)); }).map(function (e) {
      return { key: (prefix || 'e:') + e.id, label: e.name + '（' + (state.locations[e.location] ? state.locations[e.location].name : '？') + '）' };
    });
  }
  function locationAbilitiesFor(state, loc, inv) {
    var out = [];
    if (!loc || loc.inPlay === false) return out;
    if (loc.id === CRATER) {
      out.push({ label: '行动：花费1对策，对8L-08或任意复体敌人造成3伤害', cost: 1, can: function (s) { return (Number(s.blobCountermeasures) || 0) > 0 ? '' : '没有对策'; }, use: function (s, who) {
        if (!spendMeasure(s, 1)) return { ok: false, msg: '没有对策' };
        var opts = [{ key: 'blob', label: '个体代号8L-08' }].concat(enemyOptions(s, function (e) { return isOoze(e) && String(e.traits || '').indexOf('复体') >= 0; }));
        chooseTargets(s, who, '陨石坑', opts, 'blobCraterTarget');
        return { ok: true, text: '选择陨石坑的目标。' };
      }});
    }
    if (loc.id === RESEARCH) {
      out.push({ label: '行动：花费2线索，获得1对策', cost: 1, can: function (s, who) { return (Number(who.clues) || 0) >= 2 ? '' : '需要2线索'; }, use: function (s, who) { who.clues -= 2; s.blobCountermeasures = (Number(s.blobCountermeasures) || 0) + 1; log(s, '研究营地：2线索换1对策。'); return { ok: true, text: '获得1对策。' }; } });
      out.push({ label: '行动：花费1对策，在研究营地放2线索', cost: 1, can: function (s) { return (Number(s.blobCountermeasures) || 0) > 0 ? '' : '没有对策'; }, use: function (s) { if (!spendMeasure(s, 1)) return { ok: false, msg: '没有对策' }; s.locations[RESEARCH].clues = Math.min(2, (Number(s.locations[RESEARCH].clues) || 0) + 2); log(s, '研究营地获得2线索。'); return { ok: true, text: '放置2线索。' }; } });
    }
    if (loc.id === HQ) {
      out.push({ label: '行动：临时指挥部花费1对策，选择治愈/资源/抽牌', cost: 1, can: function (s) { return (Number(s.blobCountermeasures) || 0) > 0 ? '' : '没有对策'; }, use: function (s, who) {
        if (!spendMeasure(s, 1)) return { ok: false, msg: '没有对策' };
        chooseTargets(s, who, '临时指挥部', [
          { key: 'heal', label: '治愈3点伤害' }, { key: 'horror', label: '治愈3点恐惧' },
          { key: 'res', label: '获得5个资源' }, { key: 'draw', label: '抽取3张卡牌' }
        ], 'blobHQ');
        return { ok: true, text: '选择临时指挥部的效果。' };
      }});
    }
    if (loc.id === FUNGUS) {
      out.push({ label: '行动：花费1对策，对任意米戈敌人检定智力(0)', cost: 1, can: function (s) { return (Number(s.blobCountermeasures) || 0) > 0 ? '' : '没有对策'; }, use: function (s, who) {
        if (!spendMeasure(s, 1)) return { ok: false, msg: '没有对策' };
        var opts = enemyOptions(s, function (e) { return String(e.traits || '').indexOf('米戈') >= 0; });
        chooseTargets(s, who, '真菌坟林', opts, 'blobFungusTarget');
        return { ok: true, text: '选择米戈敌人。' };
      }});
    }
    if (loc.id === '85014') {
      out.push({ label: '行动：检定智力(1)，按差值穿过阴沟', cost: 1, use: function (s, who) {
        return H.runTestThen(s, 'int', 1, s.rng || Math.random, { inv: who }, function (ok) {
          if (!ok) return { ok: true, state: s };
          var by = Number((s.lastTest && (s.lastTest.total - s.lastTest.difficulty)) || 0);
          by = Math.max(0, by);
          if (by === 0) { log(s, '阴沟：刚好达到难度，不移动。'); return { ok: true, state: s }; }
          var reach = {};
          var q = [[loc.id, 0]];
          while (q.length) {
            var cur = q.shift();
            if (cur[1] >= by) continue;
            ((s.locations[cur[0]] && s.locations[cur[0]].links) || []).forEach(function (x) {
              if (!reach[x] && s.locations[x] && s.locations[x].inPlay !== false) { reach[x] = cur[1] + 1; q.push([x, cur[1] + 1]); }
            });
          }
          var opts = Object.keys(reach).map(function (id) { return { key: id, label: s.locations[id].name }; });
          if (!opts.length) { log(s, '阴沟：没有可到达的地点。'); return { ok: true, state: s }; }
          chooseTargets(s, who, '阴沟', opts, 'blobTrenchMove');
          return { ok: true, state: s };
        });
      }});
    }
    if (loc.id === '85015') {
      out.push({ label: '快速：击败廊桥的消耗复体敌人（每场一次）', cost: 0, can: function (s) { return s.flags.blobBridgeUsed ? '本场已经成功过一次' : ''; }, use: function (s, who) {
        var opts = enemyOptions(s, function (e) { return isOoze(e) && e.location === '85015' && e.exhausted; });
        if (!opts.length) return { ok: false, msg: '廊桥没有消耗状态的复体敌人' };
        chooseTargets(s, who, '廊桥', opts, 'blobBridgeTarget');
        return { ok: true, text: '选择要击败的消耗敌人。' };
      }});
    }
    if (loc.id === '85016') {
      out.push({ label: '行动：水塔无线索时检定智力(3)，范围伤害', cost: 1, can: function (s) { return (Number(loc.clues) || 0) === 0 && !s.flags.blobTowerUsed ? '' : ((Number(loc.clues) || 0) ? '水塔还有线索' : '本场已经成功过一次'); }, use: function (s, who) {
        return H.runTestThen(s, 'int', 3, s.rng || Math.random, { inv: who }, function (ok) {
          if (ok) {
            s.flags.blobTowerUsed = true;
            var ids = [loc.id].concat(loc.links || []);
            (s.enemies || []).forEach(function (e) { if (isOoze(e) && ids.indexOf(e.location) >= 0) H.damageEnemy(s, e, 3); });
            log(s, '水塔：对水塔与连接地点的软泥敌人各造成3点伤害。');
          }
          return { ok: true, state: s };
        });
      }});
    }
    if (loc.id === '85017') {
      out.push({ label: '行动：教堂无线索时推走并躲避软泥（每场一次）', cost: 1, can: function (s) { return (Number(loc.clues) || 0) === 0 && !s.flags.blobChurchUsed ? '' : ((Number(loc.clues) || 0) ? '教堂还有线索' : '本场已经用过'); }, use: function (s, who) {
        var opts = enemyOptions(s, function (e) { return isOoze(e) && (e.location === '85017' || (loc.links || []).indexOf(e.location) >= 0); });
        if (!opts.length) return { ok: false, msg: '教堂与连接地点没有软泥敌人' };
        chooseTargets(s, who, '教堂', opts, 'blobChurchTarget');
        return { ok: true, text: '选择要推走的软泥敌人。' };
      }});
    }
    var hAt = heart(state);
    if (hAt && hAt.location === loc.id && loc.id !== CRATER) {
      out.push({ label: '快速：花费1线索，本次攻击心脏 +2 战斗', cost: 0, can: function (s, who) {
        return (Number(who.clues) || 0) > 0 ? '' : '需要1个线索';
      }, use: function (s, who) {
        if ((Number(who.clues) || 0) <= 0) return { ok: false, msg: '需要1个线索' };
        who.clues -= 1; who.blobHeartBoost = true;
        log(s, who.name + ' 花费1线索：本次攻击脆弱心脏 +2 战斗。');
        return { ok: true, text: '本次攻击心脏 +2 战斗。' };
      }});
    }
    if (loc.blobBomb) {      out.push({ label: '行动：拆除炸弹（智力或敏捷 3）', cost: 1, use: function (s, who) {
        return H.runTestThen(s, 'int', 3, s.rng || Math.random, { inv: who }, function (ok) {
          if (ok) { removeBomb(s, loc.id); log(s, '拆除炸弹：' + loc.name + '。'); checkStoryTriggers(s); }
          return { ok: true, state: s };
        });
      }});
    }
    if (loc.blobBlocked) {
      out.push({ label: '行动：花费1对策，丢弃寸步难行', cost: 1, can: function (s) { return (Number(s.blobCountermeasures) || 0) > 0 ? '' : '没有对策'; }, use: function (s) {
        if (!spendMeasure(s, 1)) return { ok: false, msg: '没有对策' };
        delete loc.blobBlocked; log(s, '丢弃寸步难行。'); return { ok: true, text: '障碍已清除。' };
      }});
    }
    return out;
  }

  /* ---------------- 遭遇 ---------------- */

  function testFailBy(state) {
    var last = state.lastTest || {};
    return Math.max(0, -Number(last.by || 0));
  }
  function spawnSmall(state, inv) {
    var pool = activeLocs(state).filter(function (id) { return oozified(state.locations[id]); });
    var empties = pool.filter(function (id) { return playerAt(state, id).length === 0; });
    var loc = (empties.length ? empties : pool)[Math.floor((state.rng || Math.random)() * (empties.length ? empties.length : pool.length))] || inv.location;
    spawnOoze(state, '85039', loc);
  }
  function spawnGrasping(state, inv) {
    var loc = nearest(state, inv.location, '软泥污染') || inv.location;
    spawnOoze(state, '85040', loc);
  }
  function spawnOozewraith(state, inv) {
    var pool = activeLocs(state).filter(function (id) { return oozified(state.locations[id]); });
    var loc = pool.map(function (id) { return { id: id, d: distance(state, inv.location, id) }; })
      .sort(function (a, b) { return b.d - a.d; })[0];
    spawnOoze(state, '85042', loc ? loc.id : inv.location);
  }
  function encounterEffect(name, fn) {
    if (E.registerEncounterEffect) E.registerEncounterEffect('blob_' + name, fn);
  }

  encounterEffect('small', function (state, card, rng, inv) { spawnSmall(state, inv); });
  encounterEffect('grasping', function (state, card, rng, inv) { spawnGrasping(state, inv); });
  encounterEffect('wraith', function (state, card, rng, inv) { spawnOozewraith(state, inv); });
  encounterEffect('engineer', function (state, card, rng, inv) {
    var pool = activeLocs(state).filter(function (id) { return id !== FUNGUS; });
    pool.sort(function (a, b) { return (Number(state.locations[b].clues) || 0) - (Number(state.locations[a].clues) || 0); });
    spawnMiGo(state, '85033', pool[0] || inv.location);
  });
  encounterEffect('cubic', function (state, card, rng, inv) {
    H.runTestThen(state, 'agi', 4, rng || state.rng || Math.random, { inv: inv }, function (ok) {
      var e = spawnOoze(state, '85041', inv.location);
      if (ok) {
        if (e) { e.exhausted = true; e.engaged = false; e.engagedWith = []; }
        log(state, '方体软泥：躲避成功，它横置在你的地点。');
      } else {
        if (e) { e.engaged = true; e.engagedWith = [inv.id]; H.enemyAttackNow(state, e, inv, Number(e.damage) || 0, Number(e.horror) || 0); }
        log(state, '方体软泥：躲避失败，它与你交战并攻击。');
      }
      return { ok: true, state: state };
    });
  });
  function cardTraits(cardId) {
    var c = E.CARDS[cardId] || {};
    return String(c.traits || '') + ' ' + String(c.type || '');
  }
  function assetDef(a) { return E.CARDS[(a && (a.cardId || a.id))] || {}; }
  function assetTraitList(inv) { return (inv.assetInstances || []); }
  function devourAssetMatching(state, inv, pred) {
    var list = assetTraitList(inv).filter(function (a) {
      var def = assetDef(a);
      return pred(def, a);
    });
    if (!list.length) return 0;
    var n = 0;
    list.forEach(function (a) { if (devourCard(state, inv, a.cardId || a.id, '现实溶蚀')) n++; });
    return n;
  }
  function devourHandMatching(state, inv, pred) {
    var ids = (inv.hand || []).slice();
    var n = 0;
    ids.forEach(function (id) {
      var def = E.CARDS[id] || {};
      if (pred(def, id) && devourCard(state, inv, id, '现实溶蚀')) n++;
    });
    return n;
  }
  function devourDeckTop(state, inv, count) {
    var n = 0;
    for (var i = 0; i < count; i++) {
      var id = (inv.deck || [])[0];
      if (!id) break;
      if (devourCard(state, inv, id, '现实溶蚀')) n++;
      else { inv.deck.shift(); }
    }
    return n;
  }
  function devourDiscardTop(state, inv, count) {
    var n = 0;
    for (var i = 0; i < count; i++) {
      var id = (inv.discard || [])[(inv.discard || []).length - 1];
      if (!id) break;
      if (devourCard(state, inv, id, '现实溶蚀')) n++;
      else { inv.discard.pop(); }
    }
    return n;
  }
  function nearestEnemyTo(state, inv) {
    var list = (state.enemies || []).filter(function (e) { return e.health > 0 && !e.elite; });
    return list.sort(function (a, b) {
      return distance(state, inv.location, a.location) - distance(state, inv.location, b.location);
    })[0] || null;
  }
  function devourEnemy(state, e) {
    if (!e) return false;
    e.health = 0;
    state.enemies = (state.enemies || []).filter(function (x) { return x !== e; });
    state.blobDevoured = state.blobDevoured || [];
    state.blobDevoured.push({ name: e.name, cardId: e.cardId || e.key, from: '现实溶蚀', enemy: true });
    state.blobConsumedCount = (Number(state.blobConsumedCount) || 0) + 1;
    log(state, '现实溶蚀吞噬了敌人 ' + e.name + '。');
    return true;
  }
  function stateBlock(state, inv, key, untilRound) {
    inv.blobZeroStats = inv.blobZeroStats || {};
    inv.blobZeroStats[key] = untilRound;
    log(state, inv.name + ' 的基础' + ({ will: '意志', int: '智力', combat: '战力', agi: '敏捷' }[key] || key) + '降为0，持续到第 ' + untilRound + ' 回合结束。');
  }
  function tokenRank(t) {
    var raw = String(t);
    var sym = H.tokenSymbol(t);
    if (raw === 'elder_sign' || raw === 'elder' || sym === 'elder' || sym === 'elder_sign') return 0;
    if (raw.indexOf('auto') >= 0 || sym === 'auto' || sym === 'auto_fail') return 1;
    var n = Number(t);
    if (String(t) === '+1') return 2;
    if (!isNaN(n) && n === 0) return 3;
    if (!isNaN(n) && n === -1) return 4;
    if (!isNaN(n) && n === -2) return 5;
    if (!isNaN(n) && n === -3) return 6;
    if (!isNaN(n) && n <= -4) return 7;
    if (sym === 'skull') return 8;
    if (sym === 'cultist') return 9;
    if (sym === 'tablet') return 10;
    if (sym === 'elder_thing') return 11;
    return 12;
  }
  function isElderT(t) { var s = H.tokenSymbol(t); return String(t) === 'elder_sign' || String(t) === 'elder' || s === 'elder' || s === 'elder_sign'; }
  function isAutoT(t) { var s = H.tokenSymbol(t); return String(t).indexOf('auto') >= 0 || s === 'auto' || s === 'auto_fail'; }
  function isNegT(t) { var n = Number(t); return !isNaN(n) && n <= -1; }
  function isNeg1to8(t) { var n = Number(t); return !isNaN(n) && n <= -1 && n >= -8; }
  function isNeg4to8(t) { var n = Number(t); return !isNaN(n) && n <= -4 && n >= -8; }
  function isPos1(t) { return String(t) === '+1' || Number(t) === 1; }
  function isZero(t) { var n = Number(t); return String(t) === '0' || (!isNaN(n) && n === 0); }
  function isSym(t, name) { var s = H.tokenSymbol(t); return t === name || s === name || (name === 'elder_thing' && String(t) === 'elder_thing'); }
  function both(fn) { return function (a, b) { return fn(a) && fn(b); }; }

  function realityRow(t1, t2) {
    var toks = [t1, t2].sort(function (a, b) { return tokenRank(a) - tokenRank(b); });
    var A = toks[0], B = toks[1];
    function row(key, text, apply, noRetry) { return { key: key, text: text, apply: apply, noRetry: !!noRetry }; }
    var sym = function (t, name) { return isSym(t, name); };
    if (isElderT(A) && (sym(B, 'skull') || sym(B, 'cultist'))) {
      return row('elder-skull', '…距离你最近的1个非精英敌人', function (state, inv) {
        var e = nearestEnemyTo(state, inv);
        if (!e) return false;
        return devourEnemy(state, e);
      });
    }
    if (isElderT(A) && (sym(B, 'tablet') || sym(B, 'elder_thing'))) {
      return row('elder-tablet', '…你所在地点的1张诡计卡', function (state) {
        state.blobRealityTreachery = true;
        log(state, '现实溶蚀吞噬了你所在地点的一张诡计。');
        return true;
      }, true);
    }
    if (isElderT(A) && isNeg1to8(B)) {
      return row('elder-neg', '…你调查员卡上的1点恐惧与1点伤害', function (state, inv) {
        H.takeHorror(state, inv, 1); H.takeDamage(state, inv, 1); return true;
      });
    }
    if (isElderT(A) && (isZero(B) || isPos1(B))) {
      return row('elder-zero', '…你最大的缺陷：牌库中的1张弱点', function (state, inv) {
        var w = (inv.deck || []).find(function (id) { var c = E.CARDS[id] || {}; return /弱点|Weakness/i.test(String(c.type || '') + ' ' + String(c.traits || '')); });
        return w ? devourCard(state, inv, w, '现实溶蚀') : false;
      });
    }
    if (isElderT(A) && isAutoT(B)) {
      return row('elder-auto', '…刚才抽出的古神印记标记', function (state) {
        var ix = (state.chaos || []).indexOf('elder_sign');
        if (ix < 0) ix = (state.chaos || []).indexOf('elder');
        if (ix >= 0) state.chaos.splice(ix, 1);
        state.blobElderDevoured = true;
        return ix >= 0;
      });
    }
    if (isPos1(A) && (sym(B, 'skull') || sym(B, 'cultist'))) {
      return row('plus1-skull', '…你的谨慎：再结算现实溶蚀3次（忽略此结果）', function (state, inv, rng, depth, resolve) {
        for (var i = 0; i < 3; i++) resolve(state, inv, rng, (depth || 0) + 1);
        return true;
      }, true);
    }
    if (isPos1(A) && (sym(B, 'tablet') || sym(B, 'elder_thing'))) {
      return row('plus1-tablet', '…你的无知：在你所在地点发现1个线索', function (state, inv) {
        var loc = state.locations[inv.location];
        if (!loc || !(Number(loc.clues) > 0)) return false;
        H.gainClues(state, inv, 1, loc); return true;
      });
    }
    if (isPos1(A) && isNeg1to8(B)) {
      return row('plus1-neg', '…友情：本轮调查员不能互相投入卡牌', function (state) {
        state.blobNoCrossCommitRound = state.round; log(state, '本轮调查员不能互相投入卡牌。'); return true;
      }, true);
    }
    if (isPos1(A) && isZero(B)) {
      return row('plus1-zero', '…你的玩家参考卡', function (state) { log(state, '现实溶蚀吞噬了玩家参考卡。'); return true; }, true);
    }
    if (isZero(A) && isZero(B)) {
      return row('zero-zero', '…你所在地点的1个线索', function (state, inv) {
        var loc = state.locations[inv.location];
        if (!loc || !(Number(loc.clues) > 0)) return false;
        loc.clues -= 1; return true;
      });
    }
    if (isZero(A) && sym(B, 'skull')) {
      return row('zero-skull', '…你的声音', function (state) { state.blobNoVoiceRound = state.round; return true; }, true);
    }
    if (isZero(A) && sym(B, 'cultist')) {
      return row('zero-cultist', '…你组的食物和饮料', function (state) { state.blobNoFood = true; return true; }, true);
    }
    if (isZero(A) && sym(B, 'tablet')) {
      return row('zero-tablet', '…语言的概念', function (state) { state.blobNoLanguagePhase = state.phase; return true; }, true);
    }
    if (isZero(A) && sym(B, 'elder_thing')) {
      return row('zero-elder', '…光', function (state) { state.blobNoLightRound = state.round; return true; }, true);
    }
    if (isZero(A) && (Number(B) === -1 || Number(B) === -2)) {
      return row('zero-neg1', '…它自己，然后把自己吐出来：对8L-08造成1点伤害', function (state) { damageBlob(state, 1, '现实溶蚀'); return true; }, true);
    }
    if (isZero(A) && Number(B) === -3) {
      return row('zero-neg3', '…每个Manifold敌人的全部伤害', function (state) { state.blobNoManifoldDamage = true; return true; }, true);
    }
    if (isZero(A) && isNeg4to8(B)) {
      return row('zero-neg4', '…你控制的所有支援上的补给、弹药、充能和秘密', function (state, inv) {
        var n = 0;
        assetTraitList(inv).forEach(function (a) { if (a.uses || a.ammo || a.charges || a.secrets) { a.uses = 0; a.ammo = 0; a.charges = 0; a.secrets = 0; n++; } });
        return n > 0;
      });
    }
    if (Number(A) === -1 && sym(B, 'skull')) { return row('-1-skull', '…你的希望：到下个神秘阶段结束，基础意志为0', function (state, inv) { stateBlock(state, inv, 'will', state.round + 1); return true; }, true); }
    if (Number(A) === -1 && sym(B, 'cultist')) { return row('-1-cultist', '…你的好奇心：到下个神秘阶段结束，基础智力为0', function (state, inv) { stateBlock(state, inv, 'int', state.round + 1); return true; }, true); }
    if (Number(A) === -1 && sym(B, 'tablet')) { return row('-1-tablet', '…你的精准：到下个神秘阶段结束，基础战力为0', function (state, inv) { stateBlock(state, inv, 'combat', state.round + 1); return true; }, true); }
    if (Number(A) === -1 && sym(B, 'elder_thing')) { return row('-1-elder', '…你的专注：到下个神秘阶段结束，基础敏捷为0', function (state, inv) { stateBlock(state, inv, 'agi', state.round + 1); return true; }, true); }
    if (Number(A) === -1 && Number(B) === -1) { return row('-1-1', '…你的多才多艺：本轮不能打出/使用非本职业卡', function (state, inv) { inv.blobNoOffClassRound = state.round; return true; }, true); }
    if (Number(A) === -1 && Number(B) === -2) { return row('-1-2', '…你的手机', function (state) { log(state, '现实溶蚀吞噬了手机。'); return true; }, true); }
    if (Number(A) === -1 && Number(B) === -3) { return row('-1-3', '…混乱袋（换一个容器）', function (state) { state.blobChaosMoved = true; return true; }, true); }
    if (Number(A) === -1 && isNeg4to8(B)) {
      return row('-1-4', '…你牌库、弃牌堆、手牌和场上的总等级至少5的1–5级卡', function (state, inv) {
        var total = 0; var n = 0;
        var ids = (inv.hand || []).concat(inv.deck || []).concat(inv.discard || []);
        for (var i = 0; i < ids.length && total < 5; i++) {
          var c = E.CARDS[ids[i]] || {}; var xp = Number(c.xp) || 0;
          if (xp >= 1 && xp <= 5 && devourCard(state, inv, ids[i], '现实溶蚀')) { total += xp; n++; }
        }
        return n > 0 || total >= 5;
      });
    }
    if (Number(A) === -2 && (sym(B, 'skull') || sym(B, 'cultist'))) {
      return row('-2-skull', '…你牌库顶3张牌', function (state, inv) { return devourDeckTop(state, inv, 3) > 0; });
    }
    if (Number(A) === -2 && (sym(B, 'tablet') || sym(B, 'elder_thing'))) {
      return row('-2-tablet', '…你弃牌堆顶3张牌', function (state, inv) { return devourDiscardTop(state, inv, 3) > 0; });
    }
    if (Number(A) === -2 && Number(B) === -2) { return row('-2-2', '…你装牌的牌盒', function (state) { log(state, '现实溶蚀吞噬了牌盒。'); return true; }, true); }
    if (Number(A) === -2 && Number(B) === -3) { return row('-2-3', '…你调查员卡的牌套', function (state) { log(state, '现实溶蚀吞噬了牌套。'); return true; }, true); }
    if (Number(A) === -2 && isNeg4to8(B)) {
      return row('-2-4', '…队伍的合作：每位调查员失去1个行动', function (state) {
        living(state).forEach(function (p) { p.actions = Math.max(0, (Number(p.actions) || 0) - 1); });
        return true;
      }, true);
    }
    if (Number(A) === -3 && (sym(B, 'skull') || sym(B, 'cultist') || sym(B, 'tablet') || sym(B, 'elder_thing'))) {
      return row('-3-symbol', '…你控制的1张才能/关系/状态支援', function (state, inv) {
        return devourAssetMatching(state, inv, function (def) { return /才能|关系|状态|Talent|Connection|Condition/i.test(cardTraits(def.id)); }) > 0;
      });
    }
    if (Number(A) === -3 && isNeg4to8(B)) { return row('-3-4', '…你的时间感', function (state) { state.blobNoTime = true; return true; }, true); }
    if (isNeg4to8(A) && (sym(B, 'skull') || sym(B, 'cultist'))) { return row('-4-skull', '…你的调查员小卡', function (state) { state.blobNoMiniCard = true; return true; }, true); }
    if (isNeg4to8(A) && (sym(B, 'tablet') || sym(B, 'elder_thing'))) { return row('-4-tablet', '…你的房子', function (state) { state.blobNoHouse = true; return true; }, true); }
    if (isNeg4to8(A) && isNeg4to8(B)) { return row('-4-4', '…你的灵魂', function (state) { state.blobNoSoul = true; return true; }, true); }
    if (sym(A, 'skull') && sym(B, 'skull')) {
      return row('skull-skull', '…你控制的费用最高的盟友支援', function (state, inv) {
        var list = assetTraitList(inv).filter(function (a) { return /盟友|Ally/i.test(cardTraits(a.cardId || a.id)); });
        list.sort(function (a, b) { return (Number(assetDef(b).cost) || 0) - (Number(assetDef(a).cost) || 0); });
        return list[0] ? devourCard(state, inv, list[0].cardId || list[0].id, '现实溶蚀') : false;
      });
    }
    if (sym(A, 'skull') && sym(B, 'cultist')) {
      return row('skull-cultist', '…你手中的所有事件卡', function (state, inv) { return devourHandMatching(state, inv, function (def) { return def.type === '事件' || /事件|Event/i.test(cardTraits(def.id)); }) > 0; });
    }
    if (sym(A, 'skull') && sym(B, 'tablet')) { return row('skull-tablet', '…你的所有资源', function (state, inv) { inv.resources = 0; return true; }, true); }
    if (sym(A, 'skull') && sym(B, 'elder_thing')) {
      return row('skull-elder', '…你手中的所有技能卡', function (state, inv) { return devourHandMatching(state, inv, function (def) { return def.type === '技能' || /技能|Skill/i.test(cardTraits(def.id)); }) > 0; });
    }
    if (sym(A, 'cultist') && sym(B, 'cultist')) { return row('cultist-cultist', '…所有被流放的卡', function (state) { state.blobExiledDevoured = true; return true; }, true); }
    if (sym(A, 'cultist') && sym(B, 'tablet')) { return row('cultist-tablet', '…你的身份：本轮调查员文本框和特性视为空白', function (state, inv) { inv.blobBlankTextRound = state.round; return true; }, true); }
    if (sym(A, 'cultist') && sym(B, 'elder_thing')) { return row('cultist-elder', '…速度的概念：本轮不能获得或采取额外行动', function (state, inv) { inv.blobNoExtraActionsRound = state.round; return true; }, true); }
    if (sym(A, 'tablet') && sym(B, 'tablet')) { return row('tablet-tablet', '…你的紧迫感：本轮不能移动', function (state, inv) { inv.moveLock = { loc: inv.location, round: state.round }; return true; }, true); }
    if (sym(A, 'tablet') && sym(B, 'elder_thing')) { return row('tablet-elder', '…你的潜力：本轮技能值不能增加', function (state, inv) { inv.blobNoSkillIncreaseRound = state.round; return true; }, true); }
    if (sym(A, 'elder_thing') && sym(B, 'elder_thing')) { return row('elder-elder', '…你的耐心：在议程上放置1毁灭', function (state) { H.addDoom(state, 1); return true; }, true); }
    if (isAutoT(A) && (sym(B, 'skull') || sym(B, 'cultist'))) {
      return row('auto-skull', '…你控制的所有法术/仪式支援', function (state, inv) { return devourAssetMatching(state, inv, function (def) { return /法术|仪式|Spell|Ritual/i.test(cardTraits(def.id)); }) > 0; });
    }
    if (isAutoT(A) && (sym(B, 'tablet') || sym(B, 'elder_thing'))) {
      return row('auto-tablet', '…你控制的所有道具支援', function (state, inv) { return devourAssetMatching(state, inv, function (def) { return /道具|Item/i.test(cardTraits(def.id)); }) > 0; });
    }
    if (isAutoT(A) && isPos1(B)) { return row('auto-plus1', '…弃牌堆的概念', function (state) { state.blobNoDiscardUntil = state.round + 1; return true; }, true); }
    if (isAutoT(A) && isZero(B)) { return row('auto-zero', '…你的一只手：本局少1个手槽', function (state, inv) { inv.handSlotPenalty = (Number(inv.handSlotPenalty) || 0) + 1; return true; }, true); }
    if (isAutoT(A) && Number(B) === -1) { return row('auto-neg1', '…成功的概念', function (state, inv) { inv.flags.nextSuccessFail = true; return true; }, true); }
    if (isAutoT(A) && (Number(B) === -2 || Number(B) === -3)) { return row('auto-neg2', '…1个对策', function (state) { spendMeasure(state, 1); return true; }, true); }
    if (isAutoT(A) && isNeg4to8(B)) { return row('auto-neg4', '…轻松的概念：本局翻到困难/专家面', function (state) { state.blobHardMode = true; return true; }, true); }
    return null;
  }

  function resolveReality(state, inv, rng, depth) {
    depth = Number(depth) || 0;
    if (depth > 5) { log(state, '现实溶蚀：递归过深，停止。'); return; }
    var r = rng || state.rng || Math.random;
    var toks = H.revealChaosTokens(state, 2, r);
    log(state, '现实溶蚀：抽出 ' + toks.join(' / ') + '。');
    var row = realityRow(toks[0], toks[1]);
    if (!row) {
      log(state, '现实溶蚀：该组合不在表中，重抽两个标记。');
      return resolveReality(state, inv, r, depth + 1);
    }
    log(state, '现实溶蚀吞噬' + row.text + '。');
    var ok = false;
    if (typeof row.apply === 'function') ok = row.apply(state, inv, r, depth, resolveReality);
    if (!ok && !row.noRetry) {
      log(state, '现实溶蚀：该具象无法被吞噬，重抽两个标记。');
      return resolveReality(state, inv, r, depth + 1);
    }
    state.blobRealityRows = state.blobRealityRows || [];
    state.blobRealityRows.push({ key: row.key, text: row.text, tokens: toks });
  }

  encounterEffect('realityAcid', function (state, card, rng, inv) {
    resolveReality(state, inv, rng || state.rng || Math.random, 0);
  });
  encounterEffect('devourAsset', function (state, card, rng, inv) {
    H.runTestThen(state, 'agi', 4, rng || state.rng || Math.random, { inv: inv }, function (ok) {
      if (ok) return { ok: true, state: state };
      var list = (inv.assetInstances || []).filter(function (a) {
        var c = E.CARDS[a.cardId || a.id] || {};
        return /盟友|道具|Ally|Item/i.test(String(c.traits || c.type || ''));
      });
      if (!list.length) { H.takeDamage(state, inv, 2); return { ok: true, state: state }; }
      state.pendingChoice = {
        id: 'blobDevourAsset', inv: inv.id, invName: inv.name,
        title: '吞噬软泥', text: '选择1张你控制的盟友或道具支援，个体代号8L-08 会吞噬它。',
        options: list.map(function (a, i) { return { key: String(i), label: (a.name || (E.CARDS[a.cardId] || {}).name || '支援') }; }),
        data: { inv: inv.id }
      };
      return { ok: true, state: state };
    });
  });
  encounterEffect('corrosive', function (state, card, rng, inv) {
    H.runTestThen(state, 'will', 4, rng || state.rng || Math.random, { inv: inv }, function (ok) {
      if (!ok) {
        var n = testFailBy(state);
        for (var i = 0; i < n; i++) {
          if ((Number(inv.resources) || 0) > 0) { inv.resources -= 1; state.blobConsumedCount = (Number(state.blobConsumedCount) || 0) + 1; }
          else if ((inv.hand || []).length) devourCard(state, inv, inv.hand[Math.floor((state.rng || Math.random)() * inv.hand.length)], '腐蚀黏液');
        }
        log(state, '腐蚀黏液：吞噬 ' + n + ' 个资源或手牌。');
      }
      return { ok: true, state: state };
    });
  });
  encounterEffect('maw', function (state, card, rng, inv) {
    H.runTestThen(state, 'agi', 3, rng || state.rng || Math.random, { inv: inv }, function (ok) {
      if (!ok) { var n = testFailBy(state); H.takeDamage(state, inv, n); log(state, '吞食巨口：受到 ' + n + ' 点伤害。'); }
      return { ok: true, state: state };
    });
  });
  encounterEffect('wave', function (state, card, rng, inv) {
    H.runTestThen(state, 'will', 3, rng || state.rng || Math.random, { inv: inv }, function (ok) {
      if (!ok) { var n = testFailBy(state); H.takeHorror(state, inv, n); log(state, '软泥波涛：受到 ' + n + ' 点恐惧。'); }
      return { ok: true, state: state };
    });
  });
  encounterEffect('acid', function (state, card, rng, inv) { state.blobAcidSpread = (Number(state.blobAcidSpread) || 0) + 1; log(state, '酸蚀扩散已放入场。'); });
  encounterEffect('block', function (state, card, rng, inv) {
    var id = nearest(state, inv.location, '软泥污染') || inv.location;
    state.locations[id].blobBlocked = true;
    log(state, '寸步难行叠加到 ' + state.locations[id].name + '。');
  });
  encounterEffect('duplicate', function (state, card, rng, inv) {
    var list = (state.enemies || []).filter(isOoze);
    if (!list.length) { log(state, '复制分身：场上没有复体敌人，获得涌动。'); H.drawEncounter(state, rng || state.rng || Math.random, inv); return; }
    var src = list.slice().sort(function (a, b) { return (Number(b.damageTaken) || 0) - (Number(a.damageTaken) || 0); })[0];
    var pool = (state.enemies || []).filter(function (e) { return isOoze(e) && e !== src && Number(e.maxHealth) <= Number(src.maxHealth); });
    var copy = pool.length ? pool[Math.floor((state.rng || Math.random)() * pool.length)] : null;
    if (copy) {
      var e = spawnOoze(state, String(copy.cardId), src.location);
      if (e) { e.damageTaken = Math.floor((Number(src.damageTaken) || 0) / 2); e.health = Math.max(1, e.maxHealth - e.damageTaken); }
      log(state, '复制分身：在' + state.locations[src.location].name + '生成另一个复体软泥。');
    } else {
      log(state, '复制分身：没有合适目标，获得涌动。'); H.drawEncounter(state, rng || state.rng || Math.random, inv);
    }
  });
  encounterEffect('infected', function (state, card, rng, inv) {
    inv.blobInfection = { resources: 0 };
    log(state, '“我中招了！”放入 ' + inv.name + ' 的威胁区域。');
  });
  encounterEffect('foodChain', function (state, card, rng, inv) {
    var list = (state.enemies || []).filter(isOoze);
    if (!list.length) { log(state, '外星食物链：没有复体敌人，获得涌动。'); H.drawEncounter(state, rng || state.rng || Math.random, inv); return; }
    var e = list.slice().sort(function (a, b) { return (Number(a.health) || 0) - (Number(b.health) || 0); })[0];
    e.health = e.maxHealth; e.attachedFoodChain = true; e.hunter = true;
    e.damage = (Number(e.damage) || 0) + 1; e.evade = (Number(e.evade) || 0) + 1;
    log(state, '外星食物链叠加到 ' + e.name + '，它被治愈并获得+1攻击、+1躲避、猎手。');
  });

  /* ---------------- 场景 ---------------- */

  var s = {
    id: 'oa_85001', scenarioId: '85001',
    name: '吞噬万物', subtitle: 'The Blob That Ate Everything',
    chapter: 'The Blob That Ate Everything', campaign: 'Side Stories · 官方剧本',
    order: 850010, xp: 2, fidelity: 'manual',
    start: HQ, startLabel: '进入临时指挥部',
    intro: '陨石在布莱克沃特郊外裂开。先是一团绿色软泥，然后整座镇子开始被吞噬。隔离区已经挡不住它了。',
    how: '1–4 人单组模式。随机放置 10 个地点并移除 1 个隔离区地点；场景有总分线索目标（2/人）与总生命池（15/人）。第1幕用线索暴露心脏，第2幕攻击心脏并把伤害双倍传给8L-08，第3幕循环回第1幕直到击杀8L-08。议程每推进一次吞噬两个软泥污染地点。',
    winText: '个体代号8L-08 被彻底击溃，布莱克沃特的软泥停止扩张。',
    loseText: '软泥吞噬了隔离区，也吞噬了所有仍在里面的人。',
    cluesPerInvestigator: true,
    chaosBag: ['+1', '0', '0', '0', '-1', '-2', '-2', '-3', '-4', '-5', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto', 'elder_sign'],
    tokenLabels: { skull: '骷髅', cultist: '邪教徒', tablet: '石板', elder_thing: '旧日支配者', auto: '自动失败', elder_sign: '古神印记' },
    locations: BASE,
    act: [
      {
        cardId: '85006', name: '暴露弱点', label: '第1幕 · 暴露弱点', clues: 0,
        text: '本场景具有总线索目标值（2/人）。只有放在本场景卡上的线索才计入。快速：每轮最多一次，放置你最多3个线索。目标：当一轮开始时，如果达到总线索目标值，必须推进。',
        action: {
          label: '快速：放置线索到场景（最多3，每轮一次）', cost: 0,
          can: function (state, inv) {
            if (state.act.stage !== 1) return '现在不是第1幕';
            if (inv.blobActPlaceRound === state.round) return '本轮已经放置过';
            if ((Number(inv.clues) || 0) <= 0) return '你没有线索';
            return '';
          },
          use: function (state, inv) {
            var max = Math.min(3, Number(inv.clues) || 0);
            var opts = [];
            for (var i = 1; i <= max; i++) opts.push({ key: String(i), label: i + ' 个线索' });
            state.pendingChoice = {
              id: 'blobActClues', inv: inv.id, invName: inv.name,
              title: '暴露弱点', text: '放置多少个线索到场景卡上？', options: opts, data: {}
            };
            return { ok: true, text: '选择放置的线索数量。' };
          }
        }
      },
      { cardId: '85007', name: '外星生理', label: '第2幕 · 外星生理', clues: 0, text: '强制：任意伤害放到脆弱心脏后，在8L-08上放置双倍伤害。快速：攻击心脏时花1线索，+2战斗。目标：本轮结束时必须推进。' },
      { cardId: '85008', name: '黑水之祸', label: '第3幕 · 黑水之祸', clues: 0, text: '每个软泥敌人获得反击，失去团块X。目标：本轮结束时必须推进；本幕推进不结束冒险，重置为第1幕。' }
    ],
    agenda: [
      { cardId: '85002', name: '怪物扩张', label: '议程1 · 怪物扩张', doom: 6, backText: '吞噬2个非陨石坑的软泥污染地点；加入1张方体软泥、1张紧噬软泥。' },
      { cardId: '85003', name: '怪物蔓延', label: '议程2 · 怪物蔓延', doom: 6, backText: '吞噬2个非陨石坑的软泥污染地点；加入2张软泥幽灵。' },
      { cardId: '85004', name: '怪物胀大', label: '议程3 · 怪物胀大', doom: 8, resolution: 'R1', resolutionTitle: 'R1 · 吞噬宇宙' }
    ],
    resolutions: {
      R1: { result: 'lose', text: 'R1 · 吞噬宇宙：软泥吞掉了隔离区，接着是马萨诸塞、新英格兰，最后是整个宇宙。' },
      R2: { result: 'win', text: 'R2 · 异常被收容：个体代号8L-08 被击溃，军队和研究员收拾残局。' }
    },
    encounters: [
      { key: 'blobSmall1', cardId: '85039', name: '小软泥', effect: 'blob_small' },
      { key: 'blobSmall2', cardId: '85039', name: '小软泥', effect: 'blob_small' },
      { key: 'blobGrasping', cardId: '85040', name: '紧噬软泥', effect: 'blob_grasping' },
      { key: 'blobCubic', cardId: '85041', name: '方体软泥', effect: 'blob_cubic' },
      { key: 'blobRealityAcid', cardId: '85044', name: '现实溶蚀', effect: 'blob_realityAcid' },
      { key: 'blobDevourAsset', cardId: '85045', name: '吞噬软泥', effect: 'blob_devourAsset' },
      { key: 'blobCorrosive', cardId: '85046', name: '腐蚀黏液', effect: 'blob_corrosive' },
      { key: 'blobMaw', cardId: '85047', name: '吞食巨口', effect: 'blob_maw' },
      { key: 'blobWave', cardId: '85048', name: '软泥波涛', effect: 'blob_wave' },
      { key: 'blobAcid', cardId: '85049', name: '酸蚀扩散', effect: 'blob_acid' },
      { key: 'blobBlock', cardId: '85050', name: '寸步难行', effect: 'blob_block' },
      { key: 'blobDuplicate', cardId: '85051', name: '复制分身', effect: 'blob_duplicate' },
      { key: 'blobInfected', cardId: '85052', name: '“我中招了！”', effect: 'blob_infected' },
      { key: 'blobFoodChain', cardId: '85053', name: '外星食物链', effect: 'blob_foodChain' }
    ],
    enemies: {
      blobSmallOoze: { card: '85039', cardId: '85039', name: '小软泥', fight: 2, evade: 2, health: 3, damage: 1, horror: 0, traits: '怪物. 软泥. 复体', text: '生成：任意软泥污染无人地点。团块1。' },
      blobGraspingOoze: { card: '85040', cardId: '85040', name: '紧噬软泥', fight: 3, evade: 3, health: 5, damage: 0, horror: 2, hunter: true, traits: '怪物. 软泥. 复体', text: '生成：最近的软泥污染地点。猎手。团块3。' },
      blobCubicOoze: { card: '85041', cardId: '85041', name: '方体软泥', fight: 1, evade: 4, health: 4, damage: 2, horror: 0, traits: '怪物. 软泥. 复体', text: '显现：立即尝试躲避；失败则交战并攻击。团块2。' },
      blobOozewraith: { card: '85042', cardId: '85042', name: '软泥幽灵', fight: 4, evade: 2, health: 7, damage: 1, horror: 1, alert: true, hunter: true, retaliate: true, traits: '怪物. 软泥. 复体', text: '生成：最远的软泥污染地点。警戒。猎手。反击。团块5。' },
      blobHeart: { card: '85043', cardId: '85043', name: '脆弱心脏', fight: -2, evade: 99, health: 15, damage: 2, horror: 2, massive: true, retaliate: true, cannotDefeat: true, noAutoEvade: true, noAoO: true, traits: '怪物. 软泥. 精英', text: '庞大。反击。X为其上的伤害。不能被躲避，也不会进行趁乱攻击。伤害不能超过15。' },
      blobMiGoLeader: { card: '85027', cardId: '85027', name: '米戈统领', fight: 5, evade: 2, health: 4, damage: 1, horror: 1, hunter: true, traits: '怪物. 仆从. 米戈. 精英', text: '猎手。强制：米戈统领攻击你后，将你的1个线索移动到真菌坟林。' },
      blobMiGoEngineer: { card: '85033', cardId: '85033', name: '米戈工兵', fight: 3, evade: 1, health: 1, damage: 0, horror: 1, traits: '怪物. 米戈', text: '生成：最多线索的地点（真菌坟林除外）。涌动。强制：敌军阶段开始时若准备，移动所在地点1线索到真菌坟林。' },
      blobMiGoHarvester: { card: '85034', cardId: '85034', name: '米戈收割者', fight: 2, evade: 4, health: 2, damage: 1, horror: 1, traits: '怪物. 米戈. 精英', text: '准备时：敌军阶段开始向陨石样本/真菌坟林移动，并叠加样本。' },
      blobMiGoInterceptor: { card: '85035', cardId: '85035', name: '米戈干预者', fight: 3, evade: 4, health: 2, damage: 1, horror: 0, traits: '怪物. 米戈. 精英', text: '准备时：敌军阶段开始拆除炸弹或向最近炸弹移动。' },
      blobMiGoAbductor: { card: '85036', cardId: '85036', name: '米戈诱拐者', fight: 4, evade: 2, health: 2, damage: 1, horror: 1, traits: '怪物. 米戈. 精英', text: '准备时：敌军阶段开始伤害大学化学家或向她移动。' }
    },
    storyAssetText: {},
    setup: setup,
    locationAbilitiesFor: locationAbilitiesFor,
    storyAbilityFor: storyAbilityFor,
    actProgress: function (state) {
      if (state.act.stage === 1) {
        return { label: '总线索 ' + (Number(state.blobActClues) || 0) + ' / ' + (Number(state.blobClueTarget) || 0), value: Number(state.blobActClues) || 0, max: Number(state.blobClueTarget) || 1 };
      }
      if (state.act.stage === 2) {
        var h = heart(state);
        return { label: '心脏伤害 ' + (h ? Number(h.damageTaken) || 0 : 0) + ' / 15 · 双倍传给8L-08', value: h ? Number(h.damageTaken) || 0 : 0, max: 15 };
      }
      return { label: '本轮结束推进，循环回第1幕', value: 1, max: 1 };
    },
    statusFor: function (state) {
      return [
        '8L-08 生命 ' + (Number(state.blobHealth) || 0) + ' / ' + (Number(state.blobMaxHealth) || 0),
        '总线索 ' + (Number(state.blobActClues) || 0) + ' / ' + (Number(state.blobClueTarget) || 0),
        '对策 ' + (Number(state.blobCountermeasures) || 0),
        '被吞噬地点 ' + ((state.blobConsumedLocations || []).length) + ' · 卡牌 ' + (Number(state.blobConsumedCount) || 0),
        '第一章 ' + (state.blobStoryCard ? (STORY_NAMES[state.blobStoryCard] || ((E.CARDS[state.blobStoryCard] || {}).name || state.blobStoryCard)) : '未触发')
      ];
    },
    hooks: {
      setup: function (state, payload) { return setup(state, payload); },
      roundEnd: function (state) {
        if (state.phase === 'ended' || state.pendingResolution) return;
        if (state.blobAcidSpread) {
          var n = Number(state.blobAcidSpread) || 0;
          for (var k = 0; k < n; k++) {
            living(state).forEach(function (p) {
              var l = state.locations[p.location];
              if (oozified(l)) { H.takeDamage(state, p, 1); H.takeHorror(state, p, 1); }
            });
          }
          state.blobAcidSpread = Math.max(0, n - 1);
          log(state, '酸蚀扩散：软泥污染地点上的调查员受到1伤害与1恐惧。');
        }
        living(state).forEach(function (p) {
          if (p.blobInfection) {
            p.blobInfection.resources = (Number(p.blobInfection.resources) || 0) + 1;
            if (p.blobInfection.resources >= 6) {
              log(state, '“我中招了！”：' + p.name + ' 被8L-08吞噬。');
              H.defeatInvestigator(state, p, 'devoured');
            }
          }
          var here = state.locations[p.location];
          if (here && here.blobBomb) H.takeDamage(state, p, 0);
        });
        var plans = storyAsset(state, 'armyPlans');
        if (plans && plans.health > 0) plans.health -= 1;
        checkStoryTriggers(state);
        if (state.pendingResolution || state.phase === 'ended') return;
        if (state.act.stage === 1 && (Number(state.blobActClues) || 0) >= (Number(state.blobClueTarget) || 0)) {
          exposeWeakness(state);
        } else if (state.act.stage === 2) {
          finishHeartRound(state);
        } else if (state.act.stage === 3) {
          finishBlackWater(state);
        }
        var crater = state.locations[CRATER];
        if (crater && crater.inPlay !== false) {
          playerAt(state, CRATER).forEach(function (p) { H.takeDamage(state, p, 1); });
        }
      },
      roundStart: function (state) {
        (state.storyAssets || []).forEach(function (a) { a.exhausted = false; });
      },
      enemySpawned: function (state, ctx) {
        var e = ctx && ctx.enemy; if (!e) return;
        if (state.act.stage === 3 && isOoze(e)) { e.retaliate = true; e.blobValue = 0; }
        if (e.location === SILT && isOoze(e)) {
          state.locations[SILT].clues = (Number(state.locations[SILT].clues) || 0) + 1;
          e.blobImmuneRound = state.round;
          log(state, '淤泥河床：' + e.name + ' 生成后放置1线索，本轮不能受伤。');
        }
      },
      enemyDamageBlocked: function (state, req) {
        var e = req && req.enemy;
        if (e && e.blobImmuneRound === state.round) { req.blocked = true; log(state, e.name + ' 本轮不能受到伤害。'); }
      },
      enemyDamaged: function (state, ctx) {
        var e = ctx && ctx.enemy; if (!e) return;
        if (e.key === HEART) {
          var total = Number(e.damageTaken) || 0;
          var applied = Number(e.blobAppliedDamage) || 0;
          var delta = Math.max(0, total - applied);
          e.blobAppliedDamage = total;
          if (delta > 0) damageBlob(state, delta * 2, '脆弱心脏');
        }
      },
      enemyDefeated: function (state, ctx) {
        var e = ctx && ctx.enemy; if (!e) return;
        if (e.blobValue && state.act.stage !== 3) damageBlob(state, e.blobValue, e.name + '（团块' + e.blobValue + '）');
        if (String(e.cardId) === '85027') checkStoryTriggers(state);
      },
      enemyAttacked: function (state, ctx) {
        var e = ctx && ctx.enemy; var target = ctx && ctx.target;
        if (String(e.cardId) === '85027' && target && (Number(target.clues) || 0) > 0 && state.locations[FUNGUS]) {
          target.clues -= 1; state.locations[FUNGUS].clues = (Number(state.locations[FUNGUS].clues) || 0) + 1;
          log(state, '米戈统领：' + target.name + ' 的1个线索被移到真菌坟林。');
        }
      },
      enemyAttackedByInvestigator: function (state, ctx) {
        var e = ctx && ctx.enemy; var inv = ctx && ctx.inv;
        if (String(e.cardId) === '85040' && ctx && ctx.success && inv) {
          var melee = (inv.assetInstances || []).find(function (a) { return /近战|Melee/i.test(String((E.CARDS[a.cardId] || {}).text || '')); });
          if (melee) devourCard(state, inv, melee.cardId || melee.id, '紧噬软泥');
        }
      },
      enemyPhaseStart: function (state) {
        (state.enemies || []).forEach(function (e) {
          if (e.health <= 0 || e.exhausted) return;
          if (String(e.cardId) === '85033') {
            var l = state.locations[e.location];
            if (l && (Number(l.clues) || 0) > 0 && state.locations[FUNGUS].inPlay !== false) {
              l.clues -= 1; state.locations[FUNGUS].clues = (Number(state.locations[FUNGUS].clues) || 0) + 1;
              log(state, '米戈工兵：从' + l.name + '移动1线索到真菌坟林。');
            }
          }
          if (String(e.cardId) === '85034') {
            var sample = storyAsset(state, 'sample');
            if (e.attachedSample) {
              var n1 = nextStep(state, e.location, FUNGUS);
              if (n1) e.location = n1;
            } else if (sample && sample.location) {
              var n2 = nextStep(state, e.location, sample.location);
              if (n2) e.location = n2;
              if (e.location === sample.location) { e.attachedSample = true; removeStoryAsset(state, 'sample'); log(state, '米戈收割者叠加了陨石样本。'); }
            }
          }
          if (String(e.cardId) === '85035') {
            if ((state.blobBombs || []).indexOf(e.location) >= 0) {
              var plans = storyAsset(state, 'armyPlans');
              if (plans) plans.health = Math.max(0, (Number(plans.health) || 0) - 1);
            } else {
              var targetBomb = (state.blobBombs || [])[0];
              if (targetBomb) { var n3 = nextStep(state, e.location, targetBomb); if (n3) e.location = n3; }
            }
          }
          if (String(e.cardId) === '85036') {
            var chemist = storyAsset(state, 'chemist');
            if (chemist && chemist.location === e.location) {
              chemist.health = Math.max(0, (Number(chemist.health) || 3) - 1);
              log(state, '米戈诱拐者伤害大学化学家。');
            } else if (chemist && chemist.location) {
              var n4 = nextStep(state, e.location, chemist.location); if (n4) e.location = n4;
            }
          }
        });
        checkStoryTriggers(state);
      },
      enterLocation: function (state, ctx) {
        var inv = ctx && ctx.inv; var to = ctx && (ctx.to || (ctx.location && ctx.location.id));
        if (!inv || !to) return;
        var chemist = storyAsset(state, 'chemist');
        if (chemist && chemist.controller === inv.id && to === HQ) checkStoryTriggers(state);
        var sample = storyAsset(state, 'sample');
        if (sample && sample.controller === inv.id && to === RESEARCH) checkStoryTriggers(state);
        if (to === DRY) log(state, '干枯农地：这里不能获得资源。');
      },
      playerTurnEnd: function (state, ctx) {
        var inv = ctx && ctx.inv;
        if (inv && inv.location === DRY) { inv.resources = Math.max(0, (Number(inv.resources) || 0) - 1); log(state, '干枯农地：' + inv.name + ' 失去1资源。'); }
      },
      investigate: function (state, ctx) {
        if (!ctx || !ctx.success || !ctx.location) return;
        if (ctx.location.id === SLIPPERY) {
          var tok = H.revealChaosTokens(state, 1, state.rng || Math.random)[0];
          if (H.tokenSymbol(tok) === 'skull' || H.tokenSymbol(tok) === 'auto' || H.tokenSymbol(tok) === 'auto_fail') {
            if ((Number(ctx.inv.clues) || 0) > 0) H.takeDamage(state, ctx.inv, 1); else H.takeHorror(state, ctx.inv, 1);
            log(state, '黏滑街道：抽出 ' + tok + '，受到1伤害或1恐惧。');
          }
        }
        var loc = ctx.location;
        if (loc.id === FUNGUS) checkStoryTriggers(state);
      },
      agendaAdvanced: function (state, ctx) {
        if (!ctx || ctx.terminal) return;
        if (ctx.stage === 2) {
          devourTwoLocations(state);
          addSetAsideEncounter(state, '85041', 'blob_cubic', '方体软泥');
          addSetAsideEncounter(state, '85040', 'blob_grasping', '紧噬软泥');
          var a = (state.encounter.deck || []).length;
          state.encounter.deck = shuffle((state.encounter.deck || []).concat(state.encounter.discard || []), state.rng || Math.random);
          state.encounter.discard = [];
          log(state, '议程1b：吞噬2个地点，方体软泥与紧噬软泥加入遭遇牌堆。');
        } else if (ctx.stage === 3) {
          devourTwoLocations(state);
          addSetAsideEncounter(state, '85042', 'blob_wraith', '软泥幽灵');
          addSetAsideEncounter(state, '85042', 'blob_wraith', '软泥幽灵');
          state.encounter.deck = shuffle((state.encounter.deck || []).concat(state.encounter.discard || []), state.rng || Math.random);
          state.encounter.discard = [];
          log(state, '议程2b：吞噬2个地点，两张软泥幽灵加入遭遇牌堆。');
        }
      },
      choiceResolved: function (state, ctx) { return onChoice(state, ctx); },
      testResolved: function (state, ctx) { /* 由遭遇回调自行处理 */ }
    },
    resourceGainBlocked: function (state, inv) {
      return inv && inv.location === DRY;
    },
    moveActionCost: function (state, inv, from, to) {
      var l = state.locations[from] || state.locations[to];
      return l && l.blobBlocked ? 1 : 0;
    },
    onAllDefeated: function (state) {
      if (state.pendingResolution) return;
      state.pendingResolution = { id: 'blob-all-defeated', title: 'R1 · 吞噬宇宙', text: '所有调查员都倒下了。', choices: ['R1'] };
    }
  };

  function setup(state, payload) {
    var rng = (payload && payload.rng) || state.rng || Math.random;
    state.flags = state.flags || {};
    state.flags.blobBridgeUsed = false;
    state.flags.blobTowerUsed = false;
    state.flags.blobChurchUsed = false;
    state.blobHealth = 15 * per(state);
    state.blobMaxHealth = state.blobHealth;
    state.blobClueTarget = 2 * per(state);
    state.blobActClues = 0;
    state.blobCountermeasures = per(state) >= 3 ? 2 : 1;
    state.blobConsumedLocations = [];
    state.blobConsumedCount = 0;
    state.blobDevoured = [];
    state.blobStoryDeck = shuffle(STORY_IDS.slice(), rng);
    state.blobStoryDiscard = [];
    state.blobStoryHistory = [];
    state.blobMiGoBuffThisStory = false;
    state.blobStoryCard = null;
    state.blobStoryFlags = {};
    state.blobBombs = [];
    state.blobAcidSpread = 0;
    state.agenda.cardId = '85002';
    state.agenda.label = '议程1 · 怪物扩张';
    state.agenda.max = 6;
    state.agenda.doom = 0;
    state.act.stage = 1;
    state.act.cardId = '85006';
    state.act.label = '第1幕 · 暴露弱点';
    state.act.clues = 0;
    state.act.progress = 0;
    var layoutInfo = layout(state, rng);
    var removed = state.blobRemovedLocation;
    log(state, '地点布局：陨石坑居中；内环为研究营地、临时指挥部与2个隔离区；外环为真菌坟林与3个隔离区；' + (removed ? state.locations[removed].name : '1个地点') + ' 被移出游戏。');
    log(state, '调查员从临时指挥部开始。对策：' + state.blobCountermeasures + '。8L-08 总生命：' + state.blobMaxHealth + '。');
    return layoutInfo;
  }

  /* 伤害上限与攻击修正。 */
  s.modifyEnemyDamage = function (state, inv, enemy, dmg) {
    if (enemy && enemy.key === HEART) {
      var remain = Math.max(0, 15 - (Number(enemy.damageTaken) || 0));
      return Math.min(Number(dmg) || 0, remain);
    }
    return dmg;
  };
  s.enemyBonus = function (state, e, key) {
    if (!e) return 0;
    if (e.attachedFoodChain) {
      if (key === 'enemyEvadeBonus' || key === 'enemyDamageBonus') return 1;
    }
    if (state.blobMiGoBuff && String(e.cardId) === '85033' && key === 'enemyEvadeBonus') return 2;
    return 0;
  };
  s.statModifier = function (state, inv, key) {
    if (!inv || !inv.blobZeroStats) return 0;
    var until = Number(inv.blobZeroStats[key]);
    if (!until || state.round > until) {
      if (until) delete inv.blobZeroStats[key];
      return 0;
    }
    return -(Number(inv.stats && inv.stats[key]) || 0);
  };

  function applyWilsonCard(state, inv, sa, cardId) {
    var c = E.CARDS[cardId] || {};
    var icons = c.icons || {};
    var will = Number(icons.will) || 0;
    var int = Number(icons.int) || 0;
    var combat = Number(icons.combat) || 0;
    var agi = Number(icons.agi) || 0;
    if (will) { inv.nextTestBonus = (Number(inv.nextTestBonus) || 0) + will; inv.nextTestBonusRound = state.round; }
    if (int) H.drawCards(state, inv, int);
    if (combat) {
      if (Number(sa.health) < Number(sa.maxHealth || sa.health)) sa.health = Math.min(Number(sa.maxHealth), Number(sa.health) + combat);
      else if (Number(sa.sanity) < Number(sa.maxSanity || sa.sanity)) sa.sanity = Math.min(Number(sa.maxSanity), Number(sa.sanity) + combat);
    }
    if (agi) inv.resources = (Number(inv.resources) || 0) + agi;
    inv.discard = inv.discard || [];
    inv.discard.push(cardId);
    log(state, '威尔逊弃掉 ' + (c.name || cardId) + '：意志+' + will + '，智力+' + int + '，战斗+' + combat + '，敏捷+' + agi + '。');
  }
  s.applyWilsonCard = applyWilsonCard;

  function storyAbilityFor(state, sa, inv) {
    if (!sa || !inv) return null;
    if (sa.key === 'chemist' && !sa.controller && sa.location === inv.location) {
      return {
        label: '行动：与大学化学家谈判（意志/智力 3）', cost: 1,
        can: function (s, who) { return who.location === sa.location ? '' : '不在此地'; },
        use: function (s, who) {
          return H.runTestThen(s, 'will', 3, s.rng || Math.random, { inv: who }, function (ok) {
            if (ok) {
              sa.resources = (Number(sa.resources) || 0) + 1;
              if (sa.resources >= per(s)) { sa.controller = who.id; sa.location = null; log(s, who.name + ' 控制了大学化学家。'); }
              log(s, '化学家：谈判成功，放置1资源（' + (sa.resources || 0) + '/' + per(s) + '）。');
            }
            return { ok: true, state: s };
          });
        }
      };
    }
    if (sa.key === 'sample' && !sa.controller) {
      var loc = state.locations[sa.location];
      return {
        label: '行动：检定意志/敏捷(6)取得陨石样本', cost: 1,
        can: function (s, who) { return who.location === sa.location && (Number(loc.clues) || 0) === 0 ? '' : '需在样本所在地且该地点无线索'; },
        use: function (s, who) {
          return H.runTestThen(s, 'will', 6, s.rng || Math.random, { inv: who }, function (ok) {
            if (ok) { sa.controller = who.id; sa.location = null; log(s, who.name + ' 取得陨石样本。'); }
            return { ok: true, state: s };
          });
        }
      };
    }
    if (sa.key === 'solvent' && sa.controller === inv.id) {
      return {
        label: '行动：花费1补给使用万用溶剂', cost: 1,
        can: function (s, who) { return (Number(sa.uses) || 0) > 0 ? '' : '没有补给'; },
        use: function (s, who) {
          sa.uses -= 1;
          var enemy = (s.enemies || []).find(function (e) { return e.location === who.location && !e.elite && e.health > 0; });
          if (enemy) { H.damageEnemy(s, enemy, 99); log(s, '万用溶剂溶解了 ' + enemy.name + '。'); }
          else log(s, '万用溶剂：所在地点没有非精英敌人。');
          return { ok: true, text: '使用万用溶剂。' };
        }
      };
    }
    if (sa.key === 'pet' && sa.controller === inv.id) {
      return {
        label: '快速：软泥宠物吞噬弱敌', cost: 0,
        can: function (s, who) { return (s.enemies || []).some(function (e) { return e.location === who.location && !e.elite && e.health <= 2; }) ? '' : '没有剩余生命值不超过2的非精英敌人'; },
        use: function (s, who) {
          var e = (s.enemies || []).find(function (x) { return x.location === who.location && !x.elite && x.health <= 2; });
          if (!e) return { ok: false, msg: '没有目标' };
          H.damageEnemy(s, e, 99);
          sa.resources = (Number(sa.resources) || 0) + 1;
          var tok = H.revealChaosTokens(s, 1, s.rng || Math.random)[0];
          if (H.tokenSymbol(tok) === 'auto' || H.tokenSymbol(tok) === 'auto_fail') {
            H.defeatInvestigator(s, who, 'pet');
            log(s, '软泥宠物：抽出自动失败，' + who.name + ' 被击败。');
          }
          return { ok: true, text: '软泥宠物吞噬敌人。' };
        }
      };
    }
    if (sa.key === 'miGoWeapon' && sa.controller === inv.id) {
      return {
        label: '行动：花费1子弹，米戈武器攻击', cost: 1,
        can: function (s, who) { return (Number(sa.uses) || 0) > 0 && (s.enemies || []).some(function (e) { return e.location === who.location; }) ? '' : '没有子弹或目标'; },
        use: function (s, who) {
          sa.uses -= 1;
          var e = (s.enemies || []).find(function (x) { return x.location === who.location && x.health > 0; });
          if (!e) return { ok: false, msg: '没有目标' };
          return H.runTestThen(s, 'combat', Number(e.fight) || 0, s.rng || Math.random, { inv: who, bonus: 2 }, function (ok) {
            if (ok) {
              H.damageEnemy(s, e, 2 + (Number(s.lastTest && s.lastTest.by) >= 3 ? 1 : 0));
              log(s, '米戈武器命中 ' + e.name + '。');
            } else H.takeDamage(s, who, 1);
            return { ok: true, state: s };
          });
        }
      };
    }
    if (sa.key === 'wilson' && sa.controller === inv.id) {
      return {
        label: '快速：消耗威尔逊·斯图尔特中尉，弃1张牌并按图标结算', cost: 0,
        can: function (s, who) {
          if (sa.exhausted) return '威尔逊已消耗';
          if (!(who.hand || []).length && !(who.deck || []).length) return '没有可弃的牌';
          return '';
        },
        use: function (s, who) {
          sa.exhausted = true;
          if ((who.hand || []).length && (who.deck || []).length) {
            s.pendingChoice = {
              id: 'blobWilsonSource', inv: who.id, invName: who.name,
              title: '威尔逊·斯图尔特中尉', text: '弃1张手牌，或弃牌堆顶1张牌？',
              options: [{ key: 'hand', label: '弃1张手牌' }, { key: 'deck', label: '弃牌堆顶1张' }],
              data: { asset: 'wilson' }
            };
            return { ok: true, text: '选择弃牌来源。' };
          }
          if ((who.hand || []).length) {
            s.pendingChoice = {
              id: 'blobWilsonCard', inv: who.id, invName: who.name,
              title: '威尔逊·斯图尔特中尉', text: '选择1张手牌弃掉。',
              options: (who.hand || []).map(function (id, i) { return { key: String(i), label: (E.CARDS[id] || {}).name || id }; }),
              data: { asset: 'wilson' }
            };
            return { ok: true, text: '选择要弃掉的手牌。' };
          }
          var top = (who.deck || [])[0];
          if (!top) return { ok: false, msg: '牌堆没有牌' };
          who.deck.shift();
          applyWilsonCard(s, who, sa, top);
          return { ok: true, text: '从牌堆顶弃1张牌。' };
        }
      };
    }
    return null;
  }

  function onChoice(state, ctx) {
    var inv = (state.players || []).find(function (p) { return String(p.id) === String(ctx.inv || ctx.invId); });
    if (!inv) return;
    if (ctx.id === 'blobActClues') {
      var n = Math.max(1, Math.min(3, Number(ctx.choice) || 1));
      n = Math.min(n, Number(inv.clues) || 0);
      if (n > 0) {
        inv.clues -= n;
        state.blobActClues = (Number(state.blobActClues) || 0) + n;
        state.act.progress = state.blobActClues;
        inv.blobActPlaceRound = state.round;
        log(state, inv.name + ' 把 ' + n + ' 个线索放到场景卡（总 ' + state.blobActClues + '/' + state.blobClueTarget + '）。');
      }
      return;
    }
    if (ctx.id === 'blobCraterTarget') {
      if (ctx.choice === 'blob') damageBlob(state, 3, '陨石坑');
      else {
        var e = (state.enemies || []).find(function (x) { return 'e:' + x.id === ctx.choice; });
        if (e) H.damageEnemy(state, e, 3);
      }
      return;
    }
    if (ctx.id === 'blobHQ') {
      if (ctx.choice === 'heal') inv.damage = Math.max(0, (Number(inv.damage) || 0) - 3);
      else if (ctx.choice === 'horror') inv.horror = Math.max(0, (Number(inv.horror) || 0) - 3);
      else if (ctx.choice === 'res') inv.resources = (Number(inv.resources) || 0) + 5;
      else if (ctx.choice === 'draw') H.drawCards(state, inv, 3);
      log(state, '临时指挥部：' + ctx.choice + '。');
      return;
    }
    if (ctx.id === 'blobFungusTarget') {
      var me = (state.enemies || []).find(function (x) { return 'e:' + x.id === ctx.choice; });
      if (me) {
        return H.runTestThen(state, 'int', 0, state.rng || Math.random, { inv: inv }, function (ok) {
          if (ok) {
            var by = Math.max(0, Number((state.lastTest && (state.lastTest.total - state.lastTest.difficulty)) || 0));
            H.damageEnemy(state, me, Math.min(5, by || 1));
            log(state, '真菌坟林：对 ' + me.name + ' 造成 ' + Math.min(5, by || 1) + ' 点伤害。');
          }
          return { ok: true, state: state };
        });
      }
      return;
    }
    if (ctx.id === 'blobTrenchMove') {
      var dest = state.locations[ctx.choice];
      if (dest) { H.moveInvestigator(state, inv, dest.id, { via: 'blobTrench' }); log(state, '阴沟：移动到 ' + dest.name + '。'); }
      return;
    }
    if (ctx.id === 'blobBridgeTarget') {
      var be = (state.enemies || []).find(function (x) { return 'e:' + x.id === ctx.choice; });
      if (be) {
        return H.runTestThen(state, 'int', Number(be.evade) || 0, state.rng || Math.random, { inv: inv }, function (ok) {
          if (ok && !state.flags.blobBridgeUsed) { state.flags.blobBridgeUsed = true; H.damageEnemy(state, be, 999); log(state, '廊桥：击败 ' + be.name + '。'); }
          return { ok: true, state: state };
        });
      }
      return;
    }
    if (ctx.id === 'blobChurchTarget') {
      var ce = (state.enemies || []).find(function (x) { return 'e:' + x.id === ctx.choice; });
      if (ce) {
        state.flags.blobChurchUsed = true;
        var away = (state.locations[ce.location] || {}).links || [];
        var dest2 = away.map(function (id) { return { id: id, d: distance(state, id, '85017') }; }).sort(function (a, b) { return b.d - a.d; })[0];
        if (dest2) ce.location = dest2.id;
        ce.exhausted = true; ce.engaged = false; ce.engagedWith = [];
        log(state, '教堂：' + ce.name + ' 被推离并自动躲避。');
      }
      return;
    }
    if (ctx.id === 'blobDevourAsset') {
      var list = (inv.assetInstances || []);
      var ix = Number(ctx.choice) || 0;
      if (list[ix]) devourCard(state, inv, list[ix].cardId || list[ix].id, '吞噬软泥');
      return;
    }
    if (ctx.id === 'blobWilsonSource') {
      if (ctx.choice === 'deck') {
        var top = (inv.deck || [])[0];
        if (!top) return;
        inv.deck.shift();
        applyWilsonCard(state, inv, storyAsset(state, 'wilson'), top);
      } else if ((inv.hand || []).length) {
        state.pendingChoice = {
          id: 'blobWilsonCard', inv: inv.id, invName: inv.name,
          title: '威尔逊·斯图尔特中尉', text: '选择1张手牌弃掉。',
          options: (inv.hand || []).map(function (id, i) { return { key: String(i), label: (E.CARDS[id] || {}).name || id }; }),
          data: { asset: 'wilson' }
        };
      }
      return;
    }
    if (ctx.id === 'blobWilsonCard') {
      var ix2 = Number(ctx.choice);
      if (isNaN(ix2) || !(inv.hand || [])[ix2]) return;
      var cid = inv.hand.splice(ix2, 1)[0];
      applyWilsonCard(state, inv, storyAsset(state, 'wilson'), cid);
      return;
    }
  }

  /* 注册遭遇效果。 */
  s.spawnOoze = spawnOoze;
  s.spawnMiGo = spawnMiGo;
  s.damageBlob = damageBlob;
  s.realityRow = realityRow;
  s.resolveReality = resolveReality;
  s.startStory = startStory;
  s.finishStory = finishStory;
  s.checkStoryTriggers = checkStoryTriggers;
  s.storyAbilityFor = storyAbilityFor;
  s.encounterEffects = {
    blob_small: function (state, card, rng, inv) { spawnSmall(state, inv); },
    blob_grasping: function (state, card, rng, inv) { spawnGrasping(state, inv); },
    blob_wraith: function (state, card, rng, inv) { spawnOozewraith(state, inv); },
    blob_cubic: function (state, card, rng, inv) {
      H.runTestThen(state, 'agi', 4, rng || state.rng || Math.random, { inv: inv }, function (ok) {
        var e = spawnOoze(state, '85041', inv.location);
        if (ok) { if (e) { e.exhausted = true; e.engaged = false; e.engagedWith = []; } }
        else if (e) { e.engaged = true; e.engagedWith = [inv.id]; H.enemyAttackNow(state, e, inv, e.damage, e.horror); }
        return { ok: true, state: state };
      });
    },
    blob_engineer: function (state, card, rng, inv) {
      var pool = activeLocs(state).filter(function (id) { return id !== FUNGUS; });
      pool.sort(function (a, b) { return (Number(state.locations[b].clues) || 0) - (Number(state.locations[a].clues) || 0); });
      spawnMiGo(state, '85033', pool[0] || inv.location);
    }
  };

  if (E.registerHook) E.registerHook('attackModifiers', function (state, ctx) {
    if (!state || state.scenario !== 'oa_85001' || !ctx || !ctx.inv || !ctx.enemy) return;
    if (ctx.enemy.key === HEART && ctx.inv.blobHeartBoost) {
      ctx.bonus = (Number(ctx.bonus) || 0) + 2;
      ctx.inv.blobHeartBoost = false;
      log(state, '脆弱心脏：快速能力使本次攻击 +2 战斗。');
    }
  });

  if (E.registerContent) E.registerContent({
    enemies: s.enemies,
    scenarios: { oa_85001: s }
  });
})();
