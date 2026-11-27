/* 10549《寂静荒野 / The Silent Heath》手工实现。
   依据官方卡面 10549–10568、石中骇物 10716–10723。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var sc = E.SCENARIOS.oa_10549;
  if (!sc) return;
  var H = E.helpers || {};
  var SRC = sc;
  var P = function (x) { return 'oa_10549_' + x; };
  var L = {
    grove: P('10555'), ruins: P('10556'), slope: P('10557'), salt: P('10558'), larval: P('10559'), nursery: P('10560'),
    dry: P('10716'), alkaline: P('10717'), iridescent: P('10718'), overgrown: P('10719'), mineral: P('10720')
  };
  var REMAINS = {
    '10566': { name: '水晶残骸：孩子', health: 1, sanity: 1, forced: 'child', victory: 1 },
    '10567': { name: '水晶残骸：父亲', health: 0, sanity: 1, forced: 'horror', victory: 1 },
    '10568': { name: '水晶残骸：母亲', health: 1, sanity: 0, forced: 'damage', victory: 1 }
  };
  var INSECTS = [P('10563'), P('10564'), P('10565'), P('10721')];
  var LARVA = P('10563'), SOLDIER = P('10564'), QUEEN = P('10565');
  var DAY = 2;

  function living(st) { return (st.players || []).filter(function (p) { return !p.defeated && !p.resigned; }); }
  function countP(st) { return Math.max(1, living(st).length); }
  function at(st, locId) { return living(st).filter(function (p) { return String(p.location) === String(locId); }); }
  function log(st, s) { if (H.log) H.log(st, s); }
  function isInsect(e) { return e && INSECTS.indexOf(String(e.key)) >= 0 && !e.defeated && Number(e.health) > 0 && e.inPlay !== false; }
  function insects(st) { return (st.enemies || []).filter(isInsect); }
  function shuffle(a, rng) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor((rng || Math.random)() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function links(a, b) {
    var x = SRC.locations[a], y = SRC.locations[b];
    if (!x || !y) return;
    if (!x.links) x.links = [];
    if (!y.links) y.links = [];
    if (x.links.indexOf(b) < 0) x.links.push(b);
    if (y.links.indexOf(a) < 0) y.links.push(a);
  }
  function payAt(st, locId, nPer) {
    var people = at(st, locId);
    var need = Math.max(0, (Number(nPer) || 0) * people.length);
    var have = people.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    if (have < need) return false;
    var left = need;
    people.forEach(function (p) {
      var take = Math.min(left, Number(p.clues) || 0);
      p.clues -= take; left -= take;
    });
    return true;
  }
  function allCluesAt(st, locId) {
    return at(st, locId).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
  }
  function nearest(from, targets, allLocations) {
    var seen = {}; var q = [from]; var steps = 0;
    while (q.length) {
      var next = [];
      for (var i = 0; i < q.length; i++) {
        var id = q[i];
        if (!id || seen[id]) continue;
        seen[id] = true;
        if (targets.indexOf(id) >= 0) return id;
        var l = allLocations[id];
        (l && l.links || []).forEach(function (x) { if (!seen[x]) next.push(x); });
      }
      q = next; steps += 1;
      if (steps > 8) break;
    }
    return null;
  }
  function nearestInsectLoc(st, fromId) {
    return nearest(fromId, insects(st).map(function (e) { return String(e.location); }), st.locations || {});
  }
  function nearestLair(st, fromId) {
    var lairs = Object.keys(st.locations || {}).filter(function (id) {
      var l = st.locations[id];
      return l && l.inPlay !== false && /巢穴|Lair/.test(String(l.traits || ''));
    });
    return nearest(fromId, lairs, st.locations || {}) || fromId;
  }
  function moveToward(st, e, destId) {
    if (!e || !destId || e.location === destId) return;
    var seen = {}; var q = [[e.location]];
    while (q.length) {
      var path = q.shift(); var id = path[path.length - 1];
      if (seen[id]) continue; seen[id] = true;
      var l = st.locations[id];
      if (!l) continue;
      var nexts = (l.links || []).filter(function (x) { return !seen[x]; });
      for (var i = 0; i < nexts.length; i++) {
        var np = path.concat([nexts[i]]);
        if (nexts[i] === destId) {
          e.location = np[1] || destId;
          if (H.log) H.log(st, e.name + ' 移动到 ' + ((st.locations[e.location] || {}).name || e.location));
          return;
        }
        q.push(np);
      }
    }
  }
  function attackNearestInsect(st, inv) {
    var l = nearestInsectLoc(st, inv.location);
    if (!l) return false;
    var e = insects(st).filter(function (x) { return String(x.location) === String(l); })[0];
    if (!e) return false;
    e.exhausted = false;
    moveToward(st, e, inv.location);
    if (String(e.location) !== String(inv.location)) return false;
    if (!e.engagedWith) e.engagedWith = [];
    if (e.engagedWith.indexOf(inv.id) < 0 && !e.massive) e.engagedWith.push(inv.id);
    e.engaged = !e.massive;
    if (H.enemyAttackNow) H.enemyAttackNow(st, e, inv, e.damage, e.horror, {});
    return true;
  }
  function addRemains(st, code, inv) {
    var data = REMAINS[code];
    if (!data) return null;
    st.storyAssets = st.storyAssets || [];
    var key = 'p10549_rem_' + code;
    if (st.storyAssets.some(function (a) { return a.key === key; })) return null;
    var sa = {
      key: key, code: code, name: data.name, kind: 'remains', traits: '人形. 枯疫',
      controller: inv.id, location: inv.location, health: data.health, healthMax: data.health,
      sanity: data.sanity, sanityMax: data.sanity, victory: 1, forced: data.forced,
      text: '显现：放置在你的玩家区域。若被击败，与遭遇牌库顶2张牌混洗后放在最近巢穴地点下。'
    };
    st.storyAssets.push(sa);
    log(st, inv.name + ' 取得 ' + sa.name + '。');
    return sa;
  }
  function controlledRemains(st, inv) {
    return (st.storyAssets || []).filter(function (a) { return a.kind === 'remains' && a.controller === inv.id; });
  }
  function addRemainsToVictory(st, sa) {
    if (!sa || sa.kind !== 'remains') return;
    st.flags.p10549RemainsV = st.flags.p10549RemainsV || [];
    if (st.flags.p10549RemainsV.indexOf(sa.code) < 0) st.flags.p10549RemainsV.push(sa.code);
    st.storyAssets = (st.storyAssets || []).filter(function (x) { return x.key !== sa.key; });
    if (st.victoryDisplay) st.victoryDisplay.push({ id: sa.code, name: sa.name, victory: 1, source: 'asset' });
    st.victoryXp = (Number(st.victoryXp) || 0) + 1;
    log(st, sa.name + ' 被放入胜利区。');
  }
  function buryRemains(st, sa, inv) {
    st.storyAssets = (st.storyAssets || []).filter(function (x) { return x.key !== sa.key; });
    var lair = nearestLair(st, (inv && inv.location) || sa.location || L.grove);
    var l = st.locations[lair];
    if (!l) return;
    var cards = [{ kind: 'remains', code: sa.code, name: sa.name }];
    for (var i = 0; i < 2 && st.encounter && st.encounter.deck && st.encounter.deck.length; i++) cards.push(st.encounter.deck.shift());
    shuffle(cards, st.rng || Math.random);
    l.under = (l.under || []).concat(cards);
    log(st, sa.name + ' 与遭遇牌库顶2张牌被放到 ' + l.name + ' 下。');
  }
  function drawUnder(st, l, inv) {
    if (!l || !l.under || !l.under.length) { log(st, (l && l.name || '这里') + ' 下已经没有卡牌。'); return null; }
    var card = l.under.shift();
    log(st, inv.name + ' 抽取 ' + (l.name || '地点') + ' 下的 ' + (card.name || card.key || '卡牌') + '。');
    if (card.kind === 'location') {
      var nl = st.locations[card.id];
      if (nl) {
        nl.inPlay = true; nl.revealed = true; nl.under = nl.under || [];
        if (nl.links.indexOf(l.id) < 0) nl.links.push(l.id);
        if (!l.links) l.links = [];
        if (l.links.indexOf(nl.id) < 0) l.links.push(nl.id);
        log(st, nl.name + ' 在 ' + l.name + ' 旁进入游戏。');
        if (String(nl.id) === L.larval && H.spawnEnemy) {
          var larva = H.spawnEnemy(st, LARVA, nl.id);
          if (larva) log(st, '幼虫隧道中生成无彩幼虫。');
        }
      }
      return card;
    }
    if (card.kind === 'asset' && REMAINS[card.code]) {
      addRemains(st, card.code, inv); return card;
    }
    if (H.resolveEncounterCard) H.resolveEncounterCard(st, card, st.rng || Math.random, inv);
    return card;
  }
  function countRemainsVictory(st) { return (st.flags.p10549RemainsV || []).length; }
  function finish(st) {
    var n = countRemainsVictory(st);
    if (st.phase === 'ended') return;
    if (n === 3) { st.xpAwardOverride = 0; if (H.endGame) H.endGame(st, 'win', 'R1：你把珀尔一家三口全部安葬，寂静荒野重归安宁。'); }
    else { if (H.endGame) H.endGame(st, 'resign', 'R2：你带着 ' + n + ' 具水晶残骸离开了荒野，但珀尔家仍未安息。'); }
  }
  function placeCave(st, id, sourceId, rng) {
    var l = st.locations[id];
    if (!l || l.inPlay !== false) return;
    l.inPlay = true; l.revealed = false;
    if (sourceId) { if (l.links.indexOf(sourceId) < 0) l.links.push(sourceId); var s = st.locations[sourceId]; if (s && s.links.indexOf(id) < 0) s.links.push(id); }
    log(st, l.name + ' 在 ' + ((st.locations[sourceId] || {}).name || '荒野') + ' 旁进入游戏（未揭示）。');
  }
  function placeHiddenLocation(st, id, sourceId) {
    var l = st.locations[id];
    if (!l) return;
    l.inPlay = true; l.revealed = true;
    if (sourceId) { if (l.links.indexOf(sourceId) < 0) l.links.push(sourceId); var s = st.locations[sourceId]; if (s && s.links.indexOf(id) < 0) s.links.push(id); }
    log(st, l.name + ' 在 ' + ((st.locations[sourceId] || {}).name || '荒野') + ' 旁进入游戏。');
    if (id === L.larval && H.spawnEnemy) H.spawnEnemy(st, LARVA, l.id);
  }
  function ensureNursery(st) {
    var l = st.locations[L.nursery];
    if (l && l.inPlay === false) {
      var src = L.slope;
      l.inPlay = true; l.revealed = true;
      if (l.links.indexOf(src) < 0) l.links.push(src);
      if (st.locations[src] && st.locations[src].links.indexOf(L.nursery) < 0) st.locations[src].links.push(L.nursery);
      log(st, '水晶温床在水晶果园旁出现。');
    }
    return st.locations[L.nursery];
  }
  function spawnQueen(st) {
    if (!st.flags.p10549QueenSetAside) return null;
    ensureNursery(st);
    var q = (st.enemies || []).filter(function (e) { return String(e.key) === QUEEN && e.inPlay === false; })[0];
    if (!q) q = H.spawnEnemy ? H.spawnEnemy(st, QUEEN, L.nursery) : null;
    if (!q) return null;
    q.inPlay = true; q.location = L.nursery; q.boss = false; q.elite = true;
    q.exhausted = false; q.engaged = false; q.engagedWith = [];
    q.health = 5 + DAY; q.maxHealth = q.health;
    st.flags.p10549QueenSetAside = false;
    log(st, '族群虫后在水晶温床现身！');
    return q;
  }

  E.ENEMIES[LARVA] = Object.assign(E.ENEMIES[LARVA] || {}, {
    name: '无彩幼虫', fight: 1, evade: 1, health: 1, damage: 0, horror: 1,
    aloof: true, traits: '生物. 昆虫. 变异', victory: 0,
    text: '冷漠。 强制 - 无彩幼虫攻击后：击败它。'
  });
  E.ENEMIES[SOLDIER] = Object.assign(E.ENEMIES[SOLDIER] || {}, {
    name: '族群兵虫', fight: 3, evade: 3, health: 2, damage: 1, horror: 1,
    aloof: true, traits: '生物. 昆虫. 变异', victory: 0,
    text: '冷漠。巡逻（有线索的洞穴地点）。族群兵虫为重整状态时，其地点得到+2隐藏值。',
    patrolTarget: function (st, e) {
      return Object.keys(st.locations || {}).filter(function (id) {
        var l = st.locations[id];
        return l && l.inPlay !== false && /洞穴|Cave/.test(String(l.traits || '')) && (Number(l.clues) || 0) > 0;
      });
    }
  });
  E.ENEMIES[QUEEN] = Object.assign(E.ENEMIES[QUEEN] || {}, {
    name: '族群虫后', subtitle: '垂死的母亲', fight: 1, evade: 3, health: 5 + DAY, damage: 2, horror: 2,
    massive: true, alert: true, elite: true, victory: 2, traits: '生物. 昆虫. 变异. 精英',
    text: '生成 - (Σ)。庞大。警戒。虫后所在地点的昆虫敌人失去冷漠。虫后每有一个其他昆虫敌人，+1攻击值；+X生命值，X为当前天数。胜利2。'
  });

  sc.fidelity = 'manual';
  sc.how = '手工化 10549：三处起始荒野、第1幕翻开岩间洞穴、六处地点各藏一张牌、水晶残骸、虫后与两幕两结局。';
  sc.start = L.grove;
  sc.startLabel = '进入水晶果园';
  sc.intro = '珀尔山上的遗产对当地人而言可是一桩大事。珀尔一家在1906年的一场奇异事故中完全消失。这里到底发生了什么？';
  sc.cluesPerInvestigator = true;
  sc.canResign = false;
  sc.resignAt = [L.ruins];
  sc.resignGuard = function (st, inv) {
    if (!st.act || st.act.stage < 2) return false;
    controlledRemains(st, inv).forEach(function (a) { addRemainsToVictory(st, a); });
    log(st, inv.name + ' 撤退，将控制的水晶残骸加入胜利区。');
    return true;
  };
  sc.xp = 3;
  sc.winOnFinalAct = false;
  sc.boss = null;
  sc.winText = '寂静荒野恢复了平静。';
  sc.loseText = '荒野吞没了你们，虫群继续繁衍。';

  sc.locations = {
    [L.grove]: { id: L.grove, cardId: '10555', name: '水晶果园', clues: 1, cluesPerInvestigator: true, shroud: 2, traits: '枯疫', x: 18, y: 50, links: [L.ruins], revealed: true, inPlay: true, text: '调查员在水晶果园共同花费1[per_investigator]个线索：将一张你控制的水晶残骸加入胜利区。' },
    [L.ruins]: { id: L.ruins, cardId: '10556', name: '珀尔庄园废墟', clues: 1, cluesPerInvestigator: true, shroud: 3, traits: '遗迹', x: 42, y: 50, links: [L.grove, L.slope], revealed: true, inPlay: true, text: '[action]：撤退。将所有你控制的水晶残骸加入胜利区。' },
    [L.slope]: { id: L.slope, cardId: '10557', name: '惨白斜坡', clues: 1, cluesPerInvestigator: true, shroud: 4, traits: '枯疫', x: 42, y: 84, links: [L.ruins], revealed: true, inPlay: true, text: '强制 - 在你揭示惨白斜坡时：检定[agility](4)。如果失败，受到2点伤害。' },
    [L.salt]: { id: L.salt, cardId: '10558', name: '盐厅', clues: 3, cluesPerInvestigator: true, shroud: 4, traits: '洞穴. 巢穴', x: 66, y: 30, links: [], revealed: false, inPlay: false, text: '显现 - 放到抽取它的地点旁。在盐厅的调查员共同花费1[per_investigator]个线索：抽取盐厅下堆叠顶牌。（团队每轮仅限一次。）' },
    [L.larval]: { id: L.larval, cardId: '10559', name: '幼虫隧道', clues: 3, cluesPerInvestigator: true, shroud: 2, traits: '洞穴. 巢穴', x: 66, y: 50, links: [], revealed: false, inPlay: false, text: '显现 - 放到抽取它的地点旁，并生成一张无彩幼虫。你成功躲避这里的敌人后：抽取本地点下的顶牌。' },
    [L.nursery]: { id: L.nursery, cardId: '10560', name: '水晶温床', clues: 2, cluesPerInvestigator: true, shroud: 3, traits: '洞穴. 巢穴. 枯疫', x: 66, y: 70, links: [], revealed: false, inPlay: false, text: '显现 - 放到抽取它的地点旁。你在水晶温床结束回合后，受到1点直接恐惧：抽取本地点下的顶牌。' },
    [L.dry]: { id: L.dry, cardId: '10716', name: '干枯洞穴', clues: 1, cluesPerInvestigator: true, shroud: 2, traits: '洞穴. 黑暗', x: 18, y: 18, links: [], revealed: false, inPlay: false, text: '（白天）[fast]移动至连接地点。（团队每轮仅限一次。）' },
    [L.alkaline]: { id: L.alkaline, cardId: '10717', name: '碱性森林', clues: 2, cluesPerInvestigator: true, shroud: 2, traits: '洞穴. 黑暗', x: 42, y: 18, links: [], revealed: false, inPlay: false, text: '强制 - 在你揭示碱性森林后：受到1点直接恐惧，或随机弃掉2张手牌。' },
    [L.iridescent]: { id: L.iridescent, cardId: '10718', name: '虹彩通道', clues: 2, cluesPerInvestigator: true, shroud: 3, traits: '洞穴', x: 66, y: 18, links: [], revealed: false, inPlay: false, text: '强制 - 你在虹彩通道调查检定失败后：选择并弃掉1张手牌。' },
    [L.overgrown]: { id: L.overgrown, cardId: '10719', name: '蔓生隧道', clues: 1, cluesPerInvestigator: true, shroud: 3, traits: '洞穴. 黑暗', x: 84, y: 30, links: [], revealed: false, inPlay: false, text: '蔓生隧道有线索时，离开它需要额外1个行动。' },
    [L.mineral]: { id: L.mineral, cardId: '10720', name: '矿物隧道', clues: 1, cluesPerInvestigator: true, shroud: 2, traits: '洞穴. 黑暗', x: 84, y: 66, links: [], revealed: false, inPlay: false, text: '调查矿物隧道时，你每有1张手牌，它+1隐藏值（最高+6）。' }
  };
  Object.keys(sc.locations).forEach(function (id) { sc.locations[id].under = []; });
  links(L.grove, L.ruins); links(L.ruins, L.slope);

  sc.act = [
    { stage: 1, cardId: '10553', name: '失落的遗产', label: '第1幕 · 失落的遗产', clues: 2, cluesPerInvestigator: true, autoAdvance: false, text: '目标 - 在一轮结束时，位于珀尔庄园废墟的调查员可以共同花费所需数量的线索以推进。', advanceText: '将三张放在一边的石中骇物地点随机放到三处起始地点旁，未揭示。把盐厅、幼虫隧道、水晶温床与遭遇牌库顶3张牌混洗，随机在每处地点下各放1张。' },
    { stage: 2, cardId: '10554', name: '搜寻荒野', label: '第2幕 · 搜寻荒野', clues: 0, autoAdvance: false, text: '你所在地点没有线索时：抽取地点下的顶牌。你所在地点的调查员共同花费1[per_investigator]个线索：查看地点下的顶牌，可将其放到最底下。目标 - 所有未击败的调查员都撤退，且胜利区至少有1张水晶残骸。' }
  ];
  sc.actAll = JSON.parse(JSON.stringify(sc.act));

  sc.agenda = [
    { cardId: '10550', stage: 1, name: '不安的宁静', label: '议程 1 · 不安的宁静', doom: 8, text: '强制 - 当毁灭标记放到本密谋时，如果族群虫后放在一边：从混乱袋揭示等同于胜利区昆虫敌人数的标记。若揭示[skull]或[auto_fail]，生成族群虫后。', backText: '从遭遇牌库顶弃牌，直到弃掉一个昆虫敌人。调查员队长抽取该敌人。将遭遇弃牌堆混洗回牌库。' },
    { cardId: '10551', stage: 2, name: '荒芜(版本一)', label: '议程 2 · 荒芜(版本一)', doom: 7, terminal: true, text: '每个昆虫敌人失去冷漠。 强制 - 当毁灭标记放到本密谋时，如果族群虫后放在一边：从混乱袋揭示等同于胜利区昆虫敌人数的标记。若揭示有符号标记，生成族群虫后。', backText: '每位没有退场的调查员被击败并承受1点肉体创伤。' }
  ];

  var ENCOUNTER_DECK = [];
  function addEnc(key, name, extra) {
    ENCOUNTER_DECK.push(Object.assign({ key: key, name: name, type: 'treachery' }, extra || {}));
  }
  function addEnemy(key, name) { ENCOUNTER_DECK.push({ key: key, name: name, enemy: key, type: 'enemy' }); }
  addEnc('oa_t_10549_10561', '号令共振', { effect: 'p10549Resonance' });
  addEnc('oa_t_10549_10561', '号令共振', { effect: 'p10549Resonance' });
  addEnc('oa_t_10549_10562', '保卫虫巢', { effect: 'p10549Nest' });
  addEnc('oa_t_10549_10562', '保卫虫巢', { effect: 'p10549Nest' });
  addEnemy(LARVA, '无彩幼虫'); addEnemy(LARVA, '无彩幼虫'); addEnemy(LARVA, '无彩幼虫');
  addEnemy(SOLDIER, '族群兵虫'); addEnemy(SOLDIER, '族群兵虫'); addEnemy(SOLDIER, '族群兵虫');
  addEnc('oa_a_10549_10566', '水晶残骸：孩子', { type: 'asset', effect: 'p10549RemainsChild', code: '10566' });
  addEnc('oa_a_10549_10567', '水晶残骸：父亲', { type: 'asset', effect: 'p10549RemainsFather', code: '10567' });
  addEnc('oa_a_10549_10568', '水晶残骸：母亲', { type: 'asset', effect: 'p10549RemainsMother', code: '10568' });
  [L.overgrown, L.mineral].forEach(function (id) {
    ENCOUNTER_DECK.push({ key: 'oa_l_' + id.slice(-5), name: sc.locations[id].name, type: 'location', id: id, effect: 'p10549PlaceLoc' });
  });
  addEnemy(P('10721'), '水晶寄生物'); addEnemy(P('10721'), '水晶寄生物');
  addEnc('oa_t_10722', '彩光枯萎', { effect: 'p10549Chroma' });
  addEnc('oa_t_10722', '彩光枯萎', { effect: 'p10549Chroma' });
  addEnc('oa_t_10723', '钙化', { effect: 'p10549Calcification' });
  addEnc('oa_t_10723', '钙化', { effect: 'p10549Calcification' });
  sc.encounters = ENCOUNTER_DECK;

  E.ENEMIES[P('10721')] = Object.assign(E.ENEMIES[P('10721')] || {}, {
    name: '水晶寄生物', fight: 2, evade: 2, health: 6, damage: 1, horror: 1,
    hunter: true, retaliate: true, victory: 1, traits: '怪物. 昆虫. 枯疫',
    text: '猎手。反击。（白天）强制 - 水晶寄生物攻击后：治愈它2点伤害。'
  });

  E.registerEncounterEffect('p10549RemainsChild', function (st, card, rng, inv) { addRemains(st, '10566', inv); });
  E.registerEncounterEffect('p10549RemainsFather', function (st, card, rng, inv) { addRemains(st, '10567', inv); });
  E.registerEncounterEffect('p10549RemainsMother', function (st, card, rng, inv) { addRemains(st, '10568', inv); });
  E.registerEncounterEffect('p10549PlaceLoc', function (st, card, rng, inv) {
    placeHiddenLocation(st, card.id, inv.location);
    if (card.id === L.overgrown) st.flags.p10549Overgrown = true;
  });
  E.registerEncounterEffect('p10549Chroma', function (st, card, rng, inv) {
    inv.threats = inv.threats || [];
    if (inv.threats.some(function (t) { return t.id === 'p10549Chroma'; })) return;
    inv.threats.push({ id: 'p10549Chroma', name: '彩光枯萎', type: 'threat', traits: '力量. 枯疫', brilliance: 0, text: '强制 - 你从牌库抽取1张或更多牌后：放置1个辉煌标记。若共6个，在所在地点生成水晶寄生物并移除本卡。' });
    log(st, inv.name + ' 的威胁区放置彩光枯萎。');
  });
  E.registerEncounterEffect('p10549Calcification', function (st, card, rng, inv) {
    inv.threats = inv.threats || [];
    if (inv.threats.some(function (t) { return t.id === 'p10549Calc'; })) return;
    inv.threats.push({ id: 'p10549Calc', name: '钙化', type: 'threat', traits: '灾祸. 枯疫', text: '强制 - 你每轮第一次移动后：受到1点直接伤害。[action]：检定[willpower](3)。成功则弃掉本卡；也可受到1点直接伤害自动成功。' });
    log(st, inv.name + ' 的威胁区放置钙化。');
  });
  E.registerEncounterEffect('p10549Nest', function (st, card, rng, inv) {
    var lairs = Object.keys(st.locations || {}).filter(function (id) {
      var l = st.locations[id]; return l && l.inPlay !== false && /巢穴|Lair/.test(String(l.traits || ''));
    }).length;
    H.runTestThen(st, 'int', 2 + lairs, rng || Math.random, { inv: inv }, function (ok) {
      if (ok) return;
      var e = insects(st).sort(function (a, b) {
        return String(a.location) === String(inv.location) ? -1 : 1;
      })[0];
      if (e) { e.doom = (Number(e.doom) || 0) + 1; log(st, '保卫虫巢失败：' + e.name + ' 上放置1个毁灭标记。'); }
      else { if (H.takeHorror) H.takeHorror(st, inv, 2); }
    });
  });
  E.registerEncounterEffect('p10549Resonance', function (st, card, rng, inv) {
    H.runTestThen(st, 'will', 3, rng || Math.random, { inv: inv }, function (ok) {
      if (ok) return;
      var by = Math.max(1, Number(st.lastTest && st.lastTest.by) || 1);
      st.flags.p10549ResFail = by;
      st.flags.p10549ResUsed = [];
      st.flags.p10549ResInv = inv.id;
      promptResonance(st, inv);
    });
  });
  function promptResonance(st, inv) {
    var left = Number(st.flags.p10549ResFail) || 0;
    var used = st.flags.p10549ResUsed || [];
    if (left <= 0) { st.pendingChoice = null; return; }
    var opts = [];
    if (used.indexOf('damage') < 0) opts.push({ key: 'damage', label: '受到1点伤害' });
    if (used.indexOf('discard') < 0) opts.push({ key: 'discard', label: '随机弃掉1张手牌' });
    if (used.indexOf('insect') < 0 && insects(st).length) opts.push({ key: 'insect', label: '最近的昆虫敌人移动到你的地点并攻击' });
    if (!opts.length) { st.flags.p10549ResFail = 0; return; }
    st.pendingChoice = {
      id: 'p10549Resonance', inv: inv.id, invName: inv.name,
      title: '号令共振', text: '你还需选择 ' + left + ' 个不同选项。',
      options: opts
    };
  }

  sc.hooks = {};
  sc.hooks.setup = function (st) {
    st.flags = st.flags || {};
    st.flags.p10549QueenSetAside = true;
    st.flags.p10549RemainsV = [];
    st.flags.p10549Act1Done = false;
    st.flags.p10549InsectVictory = 0;
    st.locations = JSON.parse(JSON.stringify(SRC.locations));
    Object.keys(st.locations).forEach(function (id) {
      var l = st.locations[id];
      l.inPlay = false; l.revealed = false; l.under = [];
      l.clues = (Number(l.clues0) || Number(l.clues) || 0) * countP(st);
      l.clues0 = l.clues;
    });
    [L.grove, L.ruins, L.slope].forEach(function (id) {
      var l = st.locations[id]; l.inPlay = true; l.revealed = true;
    });
    // 三张起始地点按剧本示意图相连。
    links(L.grove, L.ruins); links(L.ruins, L.slope);
    living(st).forEach(function (p) {
      p.location = L.grove;
      p.threats = p.threats || [];
      p.flags = p.flags || {};
    });
    st.start = L.grove;
    st.encounter = { deck: shuffle(ENCOUNTER_DECK.map(function (c) { return Object.assign({}, c); }), st.rng || Math.random), discard: [] };
    st.agenda.doom = 0;
    st.agenda.max = 8;
    var q = H.spawnEnemy ? H.spawnEnemy(st, QUEEN, L.nursery) : null;
    if (q) { q.inPlay = false; q.location = 'out'; q.health = 5 + DAY; q.maxHealth = q.health; }
    log(st, '寂静荒野：三处起始地点入场，岩间洞穴与水晶残骸放在一边。');
  };

  sc.shroudModifier = function (st, inv, l, base) {
    var add = 0;
    if (l && String(l.id) === L.mineral) add += Math.min(6, (inv && inv.hand ? inv.hand.length : 0));
    (st.enemies || []).forEach(function (e) {
      if (String(e.key) === SOLDIER && String(e.location) === String(l.id) && !e.exhausted && !e.defeated) add += 2;
    });
    return base + add;
  };
  sc.enemyBonus = function (st, e, key) {
    if (key === 'enemyFightBonus' && String(e.key) === QUEEN) {
      return insects(st).filter(function (x) { return x !== e; }).length;
    }
    return 0;
  };
  sc.moveActionCost = function (st, inv, from, to) {
    if (from && String(from.id) === L.overgrown && (Number(from.clues) || 0) > 0) return 1;
    return 0;
  };

  sc.locationAbilitiesFor = function (st, l, inv) {
    var out = [];
    if (!l || !inv || l.inPlay === false) return out;

    if (String(l.id) === L.grove) {
      out.push({
        label: '安葬水晶残骸（共同花费线索）', cost: 1,
        can: function (state, who) {
          var mine = controlledRemains(state, who);
          if (!mine.length) return '你没有控制水晶残骸';
          var people = at(state, L.grove).length;
          return allCluesAt(state, L.grove) >= people ? '' : '需要 ' + people + ' 条线索';
        },
        use: function (state, who) {
          if (!payAt(state, L.grove, 1)) return;
          var mine = controlledRemains(state, who);
          if (mine.length === 1) { addRemainsToVictory(state, mine[0]); return; }
          state.pendingChoice = {
            id: 'p10549AddRemain', inv: who.id, invName: who.name, title: '安葬水晶残骸',
            text: '选择一张你控制的水晶残骸放入胜利区。',
            options: mine.map(function (a) { return { key: a.code, label: a.name }; })
          };
        }
      });
    }

    if (String(l.id) === L.salt) {
      out.push({
        label: '抽取盐厅下堆叠的顶牌（共同花费线索）', cost: 1,
        can: function (state) {
          if (Number(state.flags.p10549SaltRound) === Number(state.round)) return '本地点本轮已使用';
          if (!l.under || !l.under.length) return '盐厅下没有卡牌';
          var people = at(state, L.salt).length;
          return allCluesAt(state, L.salt) >= people ? '' : '需要 ' + people + ' 条线索';
        },
        use: function (state, who) {
          if (Number(state.flags.p10549SaltRound) === Number(state.round)) return;
          if (!payAt(state, L.salt, 1)) return;
          state.flags.p10549SaltRound = state.round;
          drawUnder(state, l, who);
        }
      });
    }

    if (String(l.id) === L.dry) {
      out.push({
        label: '穿过干枯洞穴（快速移动）', cost: 0,
        can: function (state) {
          if (Number(state.flags.p10549DryRound) === Number(state.round)) return '本地点本轮已使用';
          return (l.links || []).some(function (id) { return state.locations[id] && state.locations[id].inPlay !== false; }) ? '' : '没有可移动的连接地点';
        },
        use: function (state, who) {
          if (Number(state.flags.p10549DryRound) === Number(state.round)) return;
          state.flags.p10549DryRound = state.round;
          state.pendingChoice = {
            id: 'p10549DryMove', inv: who.id, invName: who.name, title: '干枯洞穴',
            text: '快速移动到一处连接地点。',
            options: (l.links || []).filter(function (id) { return state.locations[id] && state.locations[id].inPlay !== false; })
              .map(function (id) { return { key: id, label: state.locations[id].name }; })
          };
        }
      });
    }

    if (st.act.stage >= 2) {
      if ((Number(l.clues) || 0) <= 0 && l.under && l.under.length) {
        out.push({
          label: '搜寻地点下的卡牌', cost: 1,
          can: function () { return ''; },
          use: function (state, who) { drawUnder(state, l, who); }
        });
      }
      if (l.under && l.under.length) {
        out.push({
          label: '查看地点下的顶牌（共同花费线索）', cost: 1,
          can: function (state) {
            var people = at(state, l.id).length;
            return allCluesAt(state, l.id) >= people ? '' : '需要 ' + people + ' 条线索';
          },
          use: function (state, who) {
            if (!payAt(state, l.id, 1)) return;
            var card = l.under[0];
            if (!card) return;
            state.pendingChoice = {
              id: 'p10549Peek', inv: who.id, invName: who.name, title: '查看地点下的卡牌',
              text: '顶牌是「' + (card.name || card.key) + '」。你可以把它放回最底下。',
              data: { locId: l.id },
              options: [{ key: 'keep', label: '保持原样' }, { key: 'bottom', label: '放到最底下' }]
            };
          }
        });
      }
    }

    if (inv.threats && inv.threats.some(function (t) { return t.id === 'p10549Calc'; })) {
      out.push({
        label: '凿除钙化：检定意志(3)', cost: 1,
        can: function () { return ''; },
        use: function (state, who) {
          H.runTestThen(state, 'will', 3, state.rng || Math.random, { inv: who }, function (ok) {
            if (!ok) return;
            who.threats = (who.threats || []).filter(function (t) { return t.id !== 'p10549Calc'; });
            log(state, '钙化被凿除。');
          });
        }
      });
      out.push({
        label: '以1点直接伤害强行凿除钙化', cost: 1,
        can: function () { return ''; },
        use: function (state, who) {
          H.takeDamage(state, who, 1, { direct: true });
          who.threats = (who.threats || []).filter(function (t) { return t.id !== 'p10549Calc'; });
          log(state, '你以1点伤害强行凿除了钙化。');
        }
      });
    }
    return out;
  };

  sc.hooks.turnStart = function (st, payload) {
    var inv = payload && payload.inv;
    if (!inv || st.phase === 'ended') return;
    controlledRemains(st, inv).forEach(function (a) {
      if (a.forced === 'horror') { if (H.takeHorror) H.takeHorror(st, inv, 1); }
      else if (a.forced === 'damage') { if (H.takeDamage) H.takeDamage(st, inv, 1); }
      else if (a.forced === 'child') {
        st.pendingChoice = {
          id: 'p10549RemainPain', inv: inv.id, invName: inv.name, title: a.name + '：回合开始',
          text: '你受到1点伤害或1点恐惧。', data: { assetKey: a.key },
          options: [{ key: 'damage', label: '受到1点伤害' }, { key: 'horror', label: '受到1点恐惧' }]
        };
      }
    });
  };
  sc.hooks.preMove = function (st, inv, from, to) {
    if (inv.threats && inv.threats.some(function (t) { return t.id === 'p10549Calc'; })
      && Number(inv.flags && inv.flags.p10549CalcRound) !== Number(st.round)) {
      inv.flags.p10549CalcRound = st.round;
      H.takeDamage(st, inv, 1, { direct: true });
      log(st, '钙化：你本轮第一次移动受到1点直接伤害。');
    }
    return null;
  };
  sc.hooks.enterLocation = function (st, payload) {
    if (!payload || !payload.location || payload.wasRevealed) return;
    var l = payload.location, inv = payload.inv;
    if (!l || !inv) return;
    if (String(l.id) === L.slope) {
      H.runTestThen(st, 'agi', 4, st.rng || Math.random, { inv: inv }, function (ok) {
        if (!ok && H.takeDamage) H.takeDamage(st, inv, 2);
      });
    }
    if (String(l.id) === L.alkaline) {
      st.pendingChoice = {
        id: 'p10549Alkaline', inv: inv.id, invName: inv.name, title: '碱性森林',
        text: '你受到1点直接恐惧，或随机弃掉2张手牌。',
        options: [{ key: 'horror', label: '受到1点直接恐惧' }, { key: 'discard', label: '随机弃掉2张手牌' }]
      };
    }
  };
  sc.hooks.investigate = function (st, payload) {
    if (!payload || payload.success) return;
    var l = payload.location, inv = payload.inv;
    if (l && String(l.id) === L.iridescent && inv && inv.hand && inv.hand.length) {
      var i = Math.floor((st.rng || Math.random)() * inv.hand.length);
      var card = inv.hand.splice(i, 1)[0];
      inv.discard.push(card);
      log(st, '虹彩通道的倒影：' + inv.name + ' 弃掉1张手牌。');
    }
  };
  sc.hooks.cardDrawn = function (st, payload) {
    var inv = payload && payload.inv;
    if (!inv || !inv.threats) return;
    var t = inv.threats.filter(function (x) { return x.id === 'p10549Chroma'; })[0];
    if (!t) return;
    t.brilliance = (Number(t.brilliance) || 0) + 1;
    if (t.brilliance >= 6) {
      inv.threats = inv.threats.filter(function (x) { return x.id !== 'p10549Chroma'; });
      if (H.spawnEnemy) H.spawnEnemy(st, P('10721'), inv.location);
      log(st, '彩光枯萎达到6个辉煌标记：水晶寄生物在 ' + ((st.locations[inv.location] || {}).name || '此地') + ' 生成。');
    }
  };
  sc.hooks.enemySpawned = function (st, payload) {
    var e = payload && payload.enemy;
    if (e && INSECTS.indexOf(String(e.key)) >= 0 && Number(st.agenda.stage) >= 2) e.aloof = false;
  };
  sc.hooks.enemyAttacked = function (st, payload) {
    if (!payload || !payload.enemy) return;
    var e = payload.enemy;
    if (String(e.key) === LARVA && !e._p10549Done) {
      e._p10549Done = true;
      if (H.damageEnemy) H.damageEnemy(st, e, 99);
    }
    if (String(e.key) === P('10721') && Number(e.health) > 0) {
      e.health = Math.min(Number(e.maxHealth) || e.health, Number(e.health) + 2);
      log(st, '水晶寄生物在白天攻击后治愈2点伤害。');
    }
  };
  sc.hooks.enemyDefeated = function (st, payload) {
    var e = payload && payload.enemy;
    if (!e) return;
    if (INSECTS.indexOf(String(e.key)) >= 0) {
      st.flags.p10549InsectVictory = (Number(st.flags.p10549InsectVictory) || 0) + 1;
    }
    if (String(e.key) === QUEEN) log(st, '族群虫后倒下了，但荒野并不因此安宁。');
  };
  sc.hooks.storyAssetLeftPlay = function (st, payload) {
    var a = payload && payload.asset;
    if (!a || a.kind !== 'remains') return;
    buryRemains(st, a, payload.inv);
  };
  sc.hooks.doomPlaced = function (st, payload) {
    if (st.phase === 'ended' || !st.flags.p10549QueenSetAside) return;
    var n = Number(st.flags.p10549InsectVictory) || 0;
    if (n <= 0) return;
    var tokens = H.revealChaosTokens ? H.revealChaosTokens(st, n, st.rng || Math.random, {}) : [];
    var hit = false;
    tokens.forEach(function (t) {
      if (Number(st.agenda.stage) === 1 && (t === 'skull' || t === 'auto')) hit = true;
      if (Number(st.agenda.stage) >= 2 && H.tokenSymbol && H.tokenSymbol(t)) hit = true;
    });
    if (hit) spawnQueen(st);
  };
  sc.hooks.agendaAdvanced = function (st, payload) {
    var stage = payload && Number(payload.stage);
    if (stage === 2 && !payload.terminal) {
      (st.enemies || []).forEach(function (e) {
        if (INSECTS.indexOf(String(e.key)) >= 0) e.aloof = false;
      });
      // 议程 1 背面：弃遭遇牌直到昆虫敌人，队长抽取它，再混洗弃牌堆。
      var lead = living(st)[0];
      if (lead && st.encounter) {
        var guard = 0;
        while (guard++ < 40 && st.encounter.deck.length) {
          var card = st.encounter.deck.shift();
          if (card.type === 'enemy' && (String(card.key) === LARVA || String(card.key) === SOLDIER)) {
            if (H.resolveEncounterCard) H.resolveEncounterCard(st, card, st.rng || Math.random, lead);
            break;
          }
          st.encounter.discard.push(card);
        }
        st.encounter.deck = shuffle(st.encounter.deck.concat(st.encounter.discard), st.rng || Math.random);
        st.encounter.discard = [];
        log(st, '不安的宁静背面：虫群从黑暗中涌出，遭遇牌库重新混洗。');
      }
    }
    if (payload && payload.terminal) {
      living(st).forEach(function (p) {
        p.defeated = true;
        if (p.trauma) p.trauma.physical = (Number(p.trauma.physical) || 0) + 1;
      });
      if (H.endGame) H.endGame(st, 'lose', '荒芜：你们被虫群击倒，每位调查员额外承受1点肉体创伤。');
    }
  };
  sc.hooks.roundEnd = function (st) {
    if (st.phase === 'ended' || st.pendingChoice) return;
    if (st.act.stage === 1 && !st.flags.p10549Act1Done) {
      var people = at(st, L.ruins);
      var need = 2 * people.length;
      if (people.length && allCluesAt(st, L.ruins) >= need && Number(st.flags.p10549Act1AskedRound) !== Number(st.round)) {
        st.flags.p10549Act1AskedRound = st.round;
        st.pendingChoice = {
          id: 'p10549Act1', inv: people[0].id, invName: people[0].name, title: '失落的遗产',
          text: '你们在珀尔庄园废墟共同花费 ' + need + ' 条线索推进第1幕吗？',
          options: [{ key: 'yes', label: '花费线索并推进' }, { key: 'no', label: '暂不推进' }]
        };
      }
    }
    if (st.act.stage === 2) {
      var alive = (st.players || []).filter(function (p) { return !p.defeated; });
      if (alive.length && alive.every(function (p) { return p.resigned; }) && countRemainsVictory(st) >= 1) finish(st);
    }
  };
  sc.hooks.choiceResolved = function (st, payload) {
    var c = st.pendingChoice;
    if (!c) return false;
    var choice = String((payload && payload.choice) || c.choice || '');
    st.pendingChoice = null;

    if (c.id === 'p10549Act1') {
      if (choice === 'yes') {
        var people = at(st, L.ruins);
        if (people.length && payAt(st, L.ruins, 2)) {
          st.flags.p10549Act1Done = true;
          if (H.advanceAct) H.advanceAct(st);
        }
      }
      return true;
    }
    if (c.id === 'p10549AddRemain') {
      var mine = controlledRemains(st, st.inv || { id: c.inv });
      var pick = mine.filter(function (a) { return a.code === choice; })[0];
      if (pick) addRemainsToVictory(st, pick);
      return true;
    }
    if (c.id === 'p10549Peek') {
      var lid = c.data && c.data.locId;
      var l = st.locations[lid];
      if (l && l.under && l.under.length && choice === 'bottom') {
        l.under.push(l.under.shift());
        log(st, '你把 ' + l.name + ' 下的顶牌放到了最底下。');
      }
      return true;
    }
    if (c.id === 'p10549DryMove') {
      var mover = st.players.filter(function (p) { return String(p.id) === String(c.inv); })[0];
      if (mover && choice && H.moveInvestigator) H.moveInvestigator(st, mover, choice, { via: 'effect' });
      return true;
    }
    if (c.id === 'p10549Alkaline') {
      var inv = st.players.filter(function (p) { return String(p.id) === String(c.inv); })[0] || st.inv;
      if (choice === 'horror') { if (H.takeHorror) H.takeHorror(st, inv, 1, { direct: true }); }
      else {
        for (var i = 0; i < 2 && inv && inv.hand && inv.hand.length; i++) {
          var ix = Math.floor((st.rng || Math.random)() * inv.hand.length);
          var disc = inv.hand.splice(ix, 1)[0];
          inv.discard.push(disc);
        }
        log(st, inv.name + ' 随机弃掉最多2张手牌。');
      }
      return true;
    }
    if (c.id === 'p10549RemainPain') {
      var who = st.players.filter(function (p) { return String(p.id) === String(c.inv); })[0];
      if (!who) return true;
      if (choice === 'damage') { if (H.takeDamage) H.takeDamage(st, who, 1); }
      else { if (H.takeHorror) H.takeHorror(st, who, 1); }
      return true;
    }
    if (c.id === 'p10549Resonance') {
      var target = st.players.filter(function (p) { return String(p.id) === String(st.flags.p10549ResInv); })[0] || st.inv;
      st.flags.p10549ResUsed = st.flags.p10549ResUsed || [];
      st.flags.p10549ResUsed.push(choice);
      st.flags.p10549ResFail = Math.max(0, (Number(st.flags.p10549ResFail) || 0) - 1);
      if (choice === 'damage') { if (H.takeDamage) H.takeDamage(st, target, 1); }
      else if (choice === 'discard') {
        if (target && target.hand && target.hand.length) {
          var di = Math.floor((st.rng || Math.random)() * target.hand.length);
          target.discard.push(target.hand.splice(di, 1)[0]);
          log(st, target.name + ' 随机弃掉1张手牌。');
        }
      } else if (choice === 'insect') attackNearestInsect(st, target);
      promptResonance(st, target);
      return true;
    }
    return false;
  };

  sc.hooks.actAdvanced = function (st, payload) {
    var stage = payload && Number(payload.stage);
    if (stage === 2) sc.canResign = true;
    if (stage === 2 && !st.flags.p10549PlacedCaves) {
      st.flags.p10549PlacedCaves = true;
      var caves = [L.dry, L.alkaline, L.iridescent].slice();
      shuffle(caves, st.rng || Math.random);
      var starts = [L.grove, L.ruins, L.slope];
      caves.forEach(function (id, i) { placeCave(st, id, starts[i], st.rng); });
      var six = [L.grove, L.ruins, L.slope].concat(caves);
      var under = [
        { kind: 'location', id: L.salt, code: '10558', name: sc.locations[L.salt].name },
        { kind: 'location', id: L.larval, code: '10559', name: sc.locations[L.larval].name },
        { kind: 'location', id: L.nursery, code: '10560', name: sc.locations[L.nursery].name }
      ];
      for (var i = 0; i < 3 && st.encounter.deck.length; i++) under.push(st.encounter.deck.shift());
      shuffle(under, st.rng || Math.random);
      six.forEach(function (id, idx) {
        var l = st.locations[id];
        if (l) l.under = [under[idx]];
      });
      log(st, '六处地点各自藏下1张牌：盐厅、幼虫隧道与水晶温床可能在任何一处。');
    }
  };

  // 场景卡片标记（由页面脚本读取）。
  sc.manual = { code: '10549', module: 'arkham-official-10549.js', day: DAY };
})();

