/* The Doom of Arkham Pt I（11682）手工化：诡镇末日·第Ⅰ部分 */
(function () {
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var H = E.helpers;

  var L = {
    rivertown: '01125',
    southA: '01126',
    southB: '01127',
    hospital: '01128',
    university: '01129',
    downtownA: '01130',
    downtownB: '01131',
    easttown: '01132',
    northside: '01134',
    cemetery: '01133',
    shop: '11685'
  };
  var ARTIFACTS = [
    { key: 'sepBarrier', cardId: '11552', name: '屏障节点' },
    { key: 'sepMask', cardId: '11582', name: '骇人“面具”' },
    { key: 'sepTablet', cardId: '11611', name: '潮汐碑匾' },
    { key: 'sepShard', cardId: '11638', name: '伊库勒刻特碎片' },
    { key: 'sepClaw', cardId: '11672a', name: '黑曜石之爪' }
  ];
  var UNDER_CARDS = [
    { cardId: '11685', name: '蒂林哈斯特密所', kind: 'location', effect: 'sepShopReveal' },
    { cardId: '01135', name: '追猎鬼影', kind: 'treachery', effect: 'sep1HuntingShadow' },
    { cardId: '01135', name: '追猎鬼影', kind: 'treachery', effect: 'sep1HuntingShadow' },
    { cardId: '01135', name: '追猎鬼影', kind: 'treachery', effect: 'sep1HuntingShadow' },
    { cardId: '01136', name: '错误指示', kind: 'treachery', effect: 'sep1FalseLead' },
    { cardId: '01136', name: '错误指示', kind: 'treachery', effect: 'sep1FalseLead' }
  ];

  function log(state, text) { H.log(state, text); }
  function living(state) { return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; }); }
  function locOf(state, id) { return (state.locations || {})[id]; }
  function playerCount(state) { return Math.max(1, (state.players || []).length); }
  function artifactLimit(state) {
    var n = Number(state.flags && (state.flags.tdcArtifactCount || state.flags.sepArtifacts));
    if (!n) return ARTIFACTS.length;
    return Math.max(1, Math.min(ARTIFACTS.length, n));
  }
  function stackCount(state) { return (state.flags.sepShopStack || []).length; }
  function shopOpen(state) {
    var shop = locOf(state, L.shop);
    return !!(shop && shop.inPlay !== false && shop.revealed);
  }
  function isArtifact(sa) { return !!(sa && sa.isArtifact); }
  function recovered(state) {
    return (state.storyAssets || []).filter(isArtifact).length;
  }
  function randall(state) {
    return (state.enemies || []).find(function (e) { return String(e.cardId) === '11686'; });
  }
  function groupClues(state, atLoc) {
    return living(state).filter(function (p) { return !atLoc || p.location === atLoc; })
      .reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
  }
  function spendGroup(state, need, atLoc) {
    var players = living(state).filter(function (p) { return !atLoc || p.location === atLoc; });
    var left = Math.min(need, players.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0));
    players.forEach(function (p) {
      var take = Math.min(Number(p.clues) || 0, left);
      p.clues -= take; left -= take;
    });
  }
  function shuffled(arr, rng) {
    var a = arr.slice();
    var r = rng || Math.random;
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function curInv(state) { return state.inv || (state.players || [])[0]; }
  function hasAttachment(state, id, inv) {
    return (state.attachments || []).some(function (a) {
      return a && String(a.cardId) === String(id) && a.targetType === 'player'
        && (!inv || String(a.targetId) === String(inv.id));
    });
  }
  function randomDiscard(state, inv, n) {
    var hand = inv.hand || [];
    for (var i = 0; i < (n || 1) && hand.length; i++) {
      var idx = Math.floor((state.rng || Math.random)() * hand.length);
      hand.splice(idx, 1);
    }
    inv.hand = hand;
  }
  function syncRandall(state) {
    var e = randall(state);
    if (!e) return;
    var stack = stackCount(state);
    var n = playerCount(state);
    var oldMax = Number(e.maxHealth) || 1;
    e.fight = 1 + stack;
    e.maxHealth = 1 + stack * n;
    e.health = Math.min(Number(e.health) || e.maxHealth, e.maxHealth);
    if (oldMax !== e.maxHealth) log(state, '兰道尔·蒂林哈斯特的生命值调整为 ' + e.maxHealth + '，攻击值 ' + e.fight + '。');
  }
  function revealShop(state, inv) {
    var here = locOf(state, inv.location);
    if (!here) return;
    var shop = locOf(state, L.shop);
    if (!shop) return;
    if (shopOpen(state)) {
      log(state, '蒂林哈斯特密所已经在场，遭遇牌没有额外效果。');
      return;
    }
    shop.inPlay = true;
    shop.revealed = true;
    shop.clues = 3;
    shop.shroud = 4;
    shop.traits = '圣堂.异次元';
    var x = Number(here.x) || 50;
    var y = Number(here.y) || 50;
    shop.x = Math.max(8, Math.min(92, x >= 50 ? x - 26 : x + 26));
    shop.y = Math.max(16, Math.min(84, y >= 50 ? y - 18 : y + 18));
    shop.links = [here.id];
    shop.under = stackCount(state);
    here.links = here.links || [];
    if (here.links.indexOf(shop.id) < 0) here.links.push(shop.id);
    state.flags.sepShopOpen = true;
    log(state, '蒂林哈斯特密所显现，与 ' + here.name + ' 相互连接。');

    var e = H.spawnEnemy(state, 'sepRandall', shop.id);
    if (e) {
      e.cardId = '11686';
      e.name = '兰道尔·蒂林哈斯特';
      e.retaliate = true;
      e.relentless = true;
      e.cannotMove = true;
      e.engaged = false;
      e.engagedWith = [];
      syncRandall(state);
      e.health = e.maxHealth;
      log(state, '兰道尔·蒂林哈斯特在密所出现；密所底下有 ' + stackCount(state) + ' 张卡牌。');
    }
    if (inv) log(state, inv.name + ' 遭遇了蒂林哈斯特密所。');
  }
  function drawArtifact(state, inv) {
    var stack = state.flags.sepShopStack || [];
    if (!stack.length) {
      log(state, '密所底下已经没有卡牌。');
      return null;
    }
    var def = stack.pop();
    state.flags.sepShopStack = stack;
    var shop = locOf(state, L.shop);
    if (shop) shop.under = stack.length;
    var sa = {
      key: def.key, cardId: def.cardId, name: def.name,
      controller: inv.id, location: L.shop, exhausted: false, doom: 0,
      isArtifact: true, traits: '神器', text: '剧情支援：神器。被回收后可用于后续剧本。'
    };
    state.storyAssets = state.storyAssets || [];
    state.storyAssets.push(sa);
    log(state, inv.name + ' 从密所底下抽取并控制了《' + def.name + '》。密所底下剩余 ' + stack.length + ' 张。');
    syncRandall(state);
    return sa;
  }
  function finishScenario(state, advance) {
    if (!state || state.phase === 'ended') return;
    var n = recovered(state);
    if (!advance) return;
    if (n >= 5) {
      state.flags.sepArkhamEnding = 1;
      H.endGame(state, 'win', 'R1 · 五件神器归位，蒂林哈斯特密所的幻影被驱散。');
      return;
    }
    state.flags.sepArkhamEnding = 1;
    state.flags.sepCthulhuAwakens = true;
    state.xpAwardOverride = 1;
    H.endGame(state, 'win', 'R1 · 密所崩塌，你们带着 ' + n + ' 件神器撤离；克苏鲁在阿卡姆的河底苏醒。');
  }

  var s = E.defineScenario({
    key: 'oa_11682', scenarioId: '11682',
    chapter: 'The Drowned City Campaign Expansion',
    campaign: 'The Drowned City · 官方剧本',
    name: '诡镇末日·第Ⅰ部分', subtitle: 'The Doom of Arkham Pt I', englishName: 'The Doom of Arkham Pt I',
    order: 110650, xp: 0, fidelity: 'manual',
    start: L.rivertown, startLabel: '进入河岸城',
    canResign: true,
    intro: '大雨中的阿卡姆。蒂林哈斯特的“幻影商店”藏在城市街巷之间，兰道尔·蒂林哈斯特正在把你们寻回的神器一件件吞进密所深处。',
    how: '官方指南第45页：使用阿卡姆城市地图。商业区与南区各随机选用一个版本；北区、东城区、河岸城、圣玛丽医院、米斯卡塔尼克大学固定入场，全员从河岸城开始。遭遇牌库包含蒂林哈斯特密所；密所显现时放到抽取者所在地点旁并与之连接，生成兰道尔，把放在一边的神器混洗后置于密所底下。幕1可在轮末由控制至少1件神器的密所调查员推进。',
    locations: {
      [L.rivertown]: {
        x: 50, y: 68, clues: 2, shroud: 2, revealed: true, inPlay: true, traits: '阿卡姆. 中心',
        text: '这里是码头、仓库与小店聚集的河岸。'
      },
      [L.northside]: {
        x: 50, y: 10, clues: 2, shroud: 2, revealed: true, inPlay: true, traits: '阿卡姆',
        text: '行动 花费5资源：从供应堆获得2个线索。（每场游戏团队仅限一次）'
      },
      [L.downtownA]: {
        x: 50, y: 34, clues: 2, shroud: 2, revealed: true, inPlay: true, traits: '阿卡姆',
        text: '行动：获得3资源。（每场游戏仅限一次）'
      },
      [L.downtownB]: {
        x: 50, y: 34, clues: 2, shroud: 2, revealed: false, inPlay: false, traits: '阿卡姆',
        text: '行动：治愈3点恐惧。（每场游戏仅限一次）'
      },
      [L.easttown]: {
        x: 84, y: 34, clues: 2, shroud: 2, revealed: true, inPlay: true, traits: '阿卡姆',
        text: '你位于东城区时，你打出每张[[盟友]]支援的费用-2。'
      },
      [L.university]: {
        x: 16, y: 34, clues: 2, shroud: 3, revealed: true, inPlay: true, traits: '阿卡姆',
        text: '行动：查看你牌库顶的6张卡牌，找出1张[[书籍]]或[[法术]]卡牌加入手牌。混洗你的牌库。'
      },
      [L.southA]: {
        x: 18, y: 84, clues: 2, shroud: 2, revealed: true, inPlay: true, traits: '阿卡姆',
        text: '行动：抽取3张卡牌。（每场游戏仅限一次）'
      },
      [L.southB]: {
        x: 18, y: 84, clues: 2, shroud: 2, revealed: false, inPlay: false, traits: '阿卡姆',
        text: '行动：查找你的牌库，找出一张[[盟友]]支援加入手牌。混洗你的牌库。（每场游戏仅限一次）'
      },
      [L.hospital]: {
        x: 84, y: 84, clues: 2, shroud: 2, revealed: true, inPlay: true, traits: '阿卡姆',
        text: '行动：治愈3点伤害。（每场游戏仅限一次）'
      },
      [L.cemetery]: {
        x: 84, y: 58, clues: 2, shroud: 3, revealed: false, inPlay: false, traits: '阿卡姆',
        text: '强制：你进入墓地后，检定意志(3)。失败则受到2点恐惧或移动到河岸城。'
      },
      [L.shop]: {
        name: '蒂林哈斯特密所', x: 50, y: 50, clues: 3, shroud: 4, revealed: false, inPlay: false, traits: '圣堂.异次元',
        text: '显现：放置入场，与抽取它的地点相邻；在密所生成兰道尔·蒂林哈斯特；把放在一边的每张[[神器]]支援混洗成牌堆放在密所底下；密所与被抽取地点相互连接。快速：在本地点放置线索直至等于线索值。'
      }
    },
    act: [
      {
        stage: 1, cardId: '11684', name: '幻影商店', label: '幕1 · 幻影商店', clues: 0,
        autoAdvance: false, manualAdvance: false,
        text: '行动：本地调查员共同花费1[每调查员]个线索：抽取密所底下最顶上的卡牌。若是支援，控制它。目标：轮末时，若在密所的调查员控制至少1张[[神器]]支援，可推进。',
        backText: '若控制5个或更多[[神器]]支援：进入结局1并停止苏醒。否则：每位调查员获得1点奖励经验，仍进入结局1。'
      }
    ],
    agenda: [
      {
        cardId: '11683', name: '风暴欲来', label: '议程1 · 风暴欲来', doom: 14,
        text: '行动：撤退，放弃搜寻。强制：毁灭放到本议程时，提升队长所在地点的淹没等级。',
        backText: '每位没有退场的调查员立即撤退。'
      }
    ],
    enemies: {
      sepRandall: {
        card: '11686', cardId: '11686', name: '兰道尔·蒂林哈斯特',
        fight: 1, evade: 3, health: 1, damage: 1, horror: 1,
        retaliate: true, relentless: true, cannotMove: true, elite: true,
        traits: '类人.法师.精英',
        text: '无情。反击。兰道尔·蒂林哈斯特不能移动，且蒂林哈斯特密所底下每有一张卡牌，就得到+1攻击值和+1[每调查员]生命值。'
      },
      sepDeepThrall: {
        card: '11746', cardId: '11746', name: '深潜者奴仆', fight: 3, evade: 3, health: 2,
        damage: 1, horror: 1, traits: '类人.怪物.深潜者',
        text: '强制：深潜者奴仆与你交战后，随机弃掉你1张手牌。'
      },
      sepDeepElder: {
        card: '11747', cardId: '11747', name: '古老深潜者', fight: 3, evade: 4, health: 4,
        damage: 2, horror: 0, hunter: true, retaliate: true, traits: '类人.怪物.深潜者',
        text: '猎手。反击。每个其他[[深潜者]]敌人获得无情。强制：与你交战后，治愈其他每个深潜者1点伤害。'
      },
      sepYoungDeep: {
        card: '01181', cardId: '01181', name: '年幼的深潜者', fight: 3, evade: 3, health: 3,
        damage: 1, horror: 1, hunter: true, traits: '类人.怪物.深潜者',
        text: '猎物——战力最低。猎手。强制：与你交战后，受到1点恐惧。'
      },
      sepStarMonstrous: {
        card: '11725', cardId: '11725', name: '骇人的星之眷族', fight: 2, evade: 2, health: 6,
        damage: 1, horror: 1, victory: 1, hunter: true, massive: true, relentless: true,
        traits: '怪物.星之眷族.精英',
        text: '猎手。庞大。无情。猎物——战力最高。旧日印记：治愈其1点伤害。'
      },
      sepStarInfected: {
        card: '11726', cardId: '11726', name: '感染的星之眷族', fight: 2, evade: 4, health: 3,
        damage: 0, horror: 1, victory: 1, hunter: true, relentless: true,
        traits: '怪物.星之眷族.精英',
        text: '猎手。无情。猎物——敏捷最高。第一次将被击败时治愈全部伤害并重整。旧日印记：受1点恐惧。'
      },
      sepStarCoral: {
        card: '11727', cardId: '11727', name: '珊瑚星之眷族', fight: 3, evade: 3, health: 5,
        damage: 1, horror: 0, victory: 1, hunter: true, relentless: true,
        traits: '怪物.星之眷族.精英',
        text: '猎手。无情。猎物——意志最高。有伤害时获得警戒和反击。旧日印记：受1点伤害。'
      },
      sepStarObserver: {
        card: '11728', cardId: '11728', name: '星之眷族观测者', fight: 4, evade: 3, health: 4,
        damage: 1, horror: 1, victory: 1, hunter: true, aloof: true,
        traits: '怪物.星之眷族.精英',
        text: '冷漠。猎手。猎物——智力最高。调查其地点时揭示旧日印记：它与你交战并立即攻击。'
      }
    },
    encounters: [
      { key: 'sep1DeepThrall1', cardId: '11746', name: '深潜者奴仆', enemy: 'sepDeepThrall' },
      { key: 'sep1DeepThrall2', cardId: '11746', name: '深潜者奴仆', enemy: 'sepDeepThrall' },
      { key: 'sep1DeepElder', cardId: '11747', name: '古老深潜者', enemy: 'sepDeepElder' },
      { key: 'sep1DeepAmbush1', cardId: '11748', name: '深潜者埋伏', effect: 'sep1DeepAmbush' },
      { key: 'sep1DeepAmbush2', cardId: '11748', name: '深潜者埋伏', effect: 'sep1DeepAmbush' },
      { key: 'sep1DomFhtagn1', cardId: '11741', name: '“克苏鲁·弗塔根！”', effect: 'sep1Fhtagn' },
      { key: 'sep1DomFhtagn2', cardId: '11741', name: '“克苏鲁·弗塔根！”', effect: 'sep1Fhtagn' },
      { key: 'sep1DomOppress1', cardId: '11742', name: '压迫影响', effect: 'sep1Oppressive' },
      { key: 'sep1DomOppress2', cardId: '11742', name: '压迫影响', effect: 'sep1Oppressive' },
      { key: 'sep1Domination', cardId: '11743', name: '统御主宰', effect: 'sep1Domination' },
      { key: 'sep1Tortured', cardId: '11749', name: '折磨幻象', effect: 'sep1Tortured' },
      { key: 'sep1Tortured2', cardId: '11749', name: '折磨幻象', effect: 'sep1Tortured' },
      { key: 'sep1Tortured3', cardId: '11749', name: '折磨幻象', effect: 'sep1Tortured' },
      { key: 'sep1DrawnDark', cardId: '11750', name: '拖入黑暗', effect: 'sep1DrawnDark' },
      { key: 'sep1DrawnDark2', cardId: '11750', name: '拖入黑暗', effect: 'sep1DrawnDark' },
      { key: 'sep1DrawnDark3', cardId: '11750', name: '拖入黑暗', effect: 'sep1DrawnDark' },
      { key: 'sep1StarMonstrous', cardId: '11725', name: '骇人的星之眷族', enemy: 'sepStarMonstrous' },
      { key: 'sep1StarInfected', cardId: '11726', name: '感染的星之眷族', enemy: 'sepStarInfected' },
      { key: 'sep1StarCoral', cardId: '11727', name: '珊瑚星之眷族', enemy: 'sepStarCoral' },
      { key: 'sep1StarObserver', cardId: '11728', name: '星之眷族观测者', enemy: 'sepStarObserver' },
      { key: 'sep1YoungDeep1', cardId: '01181', name: '年幼的深潜者', enemy: 'sepYoungDeep' },
      { key: 'sep1YoungDeep2', cardId: '01181', name: '年幼的深潜者', enemy: 'sepYoungDeep' },
      { key: 'sep1RlyehDreams1', cardId: '01182', name: '拉莱耶之梦', effect: 'sep1RlyehDreams' },
      { key: 'sep1RlyehDreams2', cardId: '01182', name: '拉莱耶之梦', effect: 'sep1RlyehDreams' }
    ],
    resolutions: {
      R1: { result: 'win', title: 'R1 · 幻影商店', text: '你们从密所底下夺回了神器，兰道尔的幻影在雨里散开。阿卡姆的街道暂时安静下来。' }
    },
    winText: '你们带着神器离开幻影商店。',
    winBig: '幻影商店',
    loseText: '风暴吞没阿卡姆，搜寻被迫中止。'
  });

  s.winBig = '幻影商店';
  E.registerEncounterEffect('sepShopReveal', function (state, card, rng, inv) {
    revealShop(state, inv || state.inv);
  });

  s.hooks.setup = function (state) {
    var rng = state.rng || Math.random;
    var dt = rng() < 0.5 ? L.downtownA : L.downtownB;
    var so = rng() < 0.5 ? L.southA : L.southB;
    Object.keys(state.locations || {}).forEach(function (id) {
      var l = locOf(state, id);
      if (!l) return;
      l.inPlay = false;
      l.revealed = false;
    });
    [L.rivertown, L.northside, L.easttown, L.university, L.hospital, dt, so].forEach(function (id) {
      var l = locOf(state, id);
      if (!l) return;
      l.inPlay = true; l.revealed = true;
      l.clues = Number(l.clues) || 2;
    });
    var under = shuffled(UNDER_CARDS, rng);
    [L.northside, L.easttown, L.university, L.hospital, dt, so].forEach(function (id) {
      var l = locOf(state, id);
      if (!l) return;
      l.underCards = l.underCards || [];
      l.underCards.length = 0;
      if (under.length) l.underCards.push(under.shift());
    });
    Object.keys(state.locations || {}).forEach(function (id) {
      var l = state.locations[id];
      if (l && l.inPlay === false) l.underCards = [];
    });
    var shop = locOf(state, L.shop);
    if (shop) { shop.inPlay = false; shop.revealed = false; shop.links = []; }
    var north = locOf(state, L.northside);
    var down = locOf(state, dt);
    var east = locOf(state, L.easttown);
    var uni = locOf(state, L.university);
    var river = locOf(state, L.rivertown);
    var south = locOf(state, so);
    var hospital = locOf(state, L.hospital);
    if (north) north.links = [dt];
    if (down) down.links = [L.northside, L.easttown, L.university, L.rivertown];
    if (east) east.links = [dt, L.rivertown];
    if (uni) uni.links = [dt, L.rivertown];
    if (river) river.links = [dt, L.easttown, L.university, so, L.hospital];
    if (south) south.links = [L.rivertown];
    if (hospital) hospital.links = [L.rivertown];

    (state.players || []).forEach(function (p) { p.location = L.rivertown; });

    state.storyAssets = [];
    state.flags.sepShopStack = shuffled(ARTIFACTS.slice(0, artifactLimit(state)).map(function (a) { return { key: a.key, cardId: a.cardId, name: a.name }; }), rng);
    state.flags.sepShopOpen = false;
    state.flags.sepArtifactsRecovered = 0;
    state.flags.sepCthulhuAwakens = false;
    state.flags.sepFloodLead = 0;
    state.setAsideCards = ['11688'];

    var lead = (state.players || [])[0];
    if (lead) {
      state.storyAssets.push({
        key: 'sepLegrasse', cardId: '11687', name: '约翰·雷蒙德·勒格拉斯',
        controller: lead.id, location: lead.location, exhausted: false,
        isArtifact: false, traits: '盟友.警探',
        text: '你与[[深潜者]]或[[星之眷族]]敌人战斗时+1技能值。你与克苏鲁战斗或躲避时，可横置他获得等于克苏鲁之怒的技能值。'
      });
    }
    state.agenda.doom = playerCount(state);
    state.agenda.max = 14;
    log(state, 'setup：阿卡姆城市地图 7 个地点；商业区选中 ' + (locOf(state, dt) || {}).name + ' / 南区选中 ' + (locOf(state, so) || {}).name + '；全员从河岸城开始；议程已有 ' + state.agenda.doom + ' 毁灭；' + stackCount(state) + ' 件神器放在一边。');
  };

  s.locationAbilitiesFor = function (state, loc, inv) {
    var out = [];
    if (!loc || loc.inPlay === false || !loc.revealed) return out;
    var under = loc.underCards || [];
    if (String(loc.id) !== L.shop && under.length) {
      var need = playerCount(state);
      out.push({
        label: '行动：共同花费 ' + need + ' 线索，抽取本地底下的卡牌',
        cost: 1,
        can: function () {
          if (state.phase === 'ended') return '游戏已结束';
          if (!(loc.underCards || []).length) return '本地没有卡牌';
          return groupClues(state, loc.id) >= need ? '' : '线索不足';
        },
        use: function (st) {
          if (!(loc.underCards || []).length) return { ok: false, msg: '本地没有卡牌' };
          spendGroup(st, need, loc.id);
          var def = loc.underCards.pop();
          if (String(def.cardId) === '11685') {
            revealShop(st, inv);
            return { ok: true, text: '蒂林哈斯特密所显现。' };
          }
          H.runEncounterEffect(def.effect, st, def, st.rng || Math.random, inv);
          return { ok: true, text: '抽取并结算《' + def.name + '》。' };
        }
      });
    }
    if (String(loc.id) !== L.shop) return out;
    var need = playerCount(state);
    out.push({
      label: '行动：共同花费 ' + need + ' 线索，抽取密所底下的卡牌',
      cost: 1,
      can: function () {
        if (state.phase === 'ended') return '游戏已结束';
        if (stackCount(state) <= 0) return '密所底下没有卡牌';
        return groupClues(state, loc.id) >= need ? '' : '线索不足';
      },
      use: function (st) {
        if (stackCount(st) <= 0) return { ok: false, msg: '密所底下没有卡牌' };
        spendGroup(st, need, loc.id);
        var sa = drawArtifact(st, inv);
        return { ok: true, text: sa ? inv.name + ' 控制了《' + sa.name + '》。' : '密所底下没有卡牌。' };
      }
    });
    out.push({
      label: '快速：把密所线索补到 3',
      cost: 0,
      can: function () { return Number(loc.clues) < 3 ? '' : '线索已满'; },
      use: function (st) {
        st.locations[L.shop].clues = 3;
        log(st, '蒂林哈斯特密所的线索补充到 3。');
        return { ok: true, text: '密所线索补满。' };
      }
    });
    return out;
  };

  s.hooks.enterLocation = function (state, payload) {
    var who = payload && payload.inv;
    var locId = payload && (payload.location || payload.locId || payload.to);
    if (!who || String(locId) !== '01133' || state.phase === 'ended') return;
    H.runTestThen(state, 'will', 3, state.rng || Math.random, { inv: who }, function (ok) {
      if (ok) {
        log(state, '墓地：' + who.name + ' 意志(3)检定成功，没有被墓地缠住。');
        return { ok: true, state: state };
      }
      state.pendingChoice = {
        id: 'sep1GraveyardFail', inv: who.id, invName: who.name, title: '墓地',
        text: '意志(3)检定失败：你必须受到2点恐惧，或移动到河岸城。',
        options: [
          { key: 'horror', label: '受到2点恐惧' },
          { key: 'move', label: '移动到河岸城' }
        ], data: { loc: '01133' }
      };
      return { ok: true, state: state };
    });
  };

  s.hooks.roundEnd = function (state) {
    if (state.phase === 'ended' || state.pendingChoice) return;
    if (!shopOpen(state)) return;
    var shop = locOf(state, L.shop);
    var has = living(state).some(function (p) {
      if (!shop || p.location !== shop.id) return false;
      return (state.storyAssets || []).some(function (sa) {
        return isArtifact(sa) && String(sa.controller) === String(p.id);
      });
    });
    if (!has) return;
    state.pendingChoice = {
      id: 'sepAdvanceAct', inv: state.inv && state.inv.id, invName: state.inv && state.inv.name,
      title: '幻影商店', text: '轮末：你在密所控制着神器。要推进幕1吗？',
      options: [
        { key: 'advance', label: '推进幕1，结算结局1' },
        { key: 'stay', label: '暂不推进，继续搜寻' }
      ],
      data: {}
    };
  };

  s.hooks.choiceResolved = function (state, info) {
    if (!info) return;
    if (info.id === 'sep1FhtagnChoice') {
      var who = (state.players || []).find(function (p) { return String(p.id) === String(info.inv); });
      if (!who) return;
      if (info.choice === 'horror') H.takeHorror(state, who, 2);
      else {
        var at = living(state).filter(function (p) { return p.location === info.data.loc; });
        if (at[0]) H.takeDamage(state, at[0], 1, { direct: true });
      }
    }
    if (info.id === 'sep1DominationChoice') {
      if (info.choice === 'doom') H.addDoom(state, 1);
      else if (info.choice === 'discard') living(state).forEach(function (p) { randomDiscard(state, p, 2); });
      else living(state).forEach(function (p) { p.actions = Math.max(0, (Number(p.actions) || 0) - 1); });
      log(state, '统御主宰：' + info.choice + '。');
    }
    if (info.id === 'sep1GraveyardFail') {
      var gy = (state.players || []).find(function (p) { return String(p.id) === String(info.inv); });
      if (!gy) return;
      if (info.choice === 'horror') H.takeHorror(state, gy, 2);
      else {
        gy.location = '01125';
        log(state, '墓地：' + gy.name + ' 被墓地缠住，移动到河岸城。');
      }
    }
    if (info.id !== 'sepAdvanceAct') return;
    if (info.choice === 'advance') finishScenario(state, true);
  };

  s.handLimitFor = function (state, inv) {
    return 8 - (hasAttachment(state, '11750', inv) ? 3 : 0);
  };

  s.hooks.doomPlaced = function (state, info) {
    if (!state.agenda || state.agenda.stage !== 1) return;
    if (!info || Number(info.amount) <= 0) return;
    var lead = living(state)[0] || (state.players || [])[0];
    var l = lead && locOf(state, lead.location);
    if (l) {
      l.flood = Math.min(3, (Number(l.flood) || 0) + Number(info.amount));
      state.flags.sepFloodLead = (Number(state.flags.sepFloodLead) || 0) + Number(info.amount);
      log(state, '风暴欲来：' + (lead.name || '队长') + ' 所在地点 ' + l.name + ' 淹没等级提升到 ' + l.flood + '。');
    }
  };

  s.agendaDoomGuard = function (state) {
    if (!state.agenda || state.agenda.stage !== 1) return;
    if ((Number(state.agenda.doom) || 0) >= (Number(state.agenda.max) || 14)) {
      living(state).forEach(function (p) { p.resigned = true; });
      H.endGame(state, 'resign', '风暴欲来：阿卡姆的街道被洪水吞没，所有未退场的调查员立即撤退。');
    }
  };

  s.hooks.testResolved = function (state, info) {
    if (!info || info.success) return;
    var inv = info.inv || state.inv;
    if (!inv) return;
    if (info.token === 'cultist') {
      var enemies = state.enemies || [];
      var best = null;
      var order = [inv.location].concat((locOf(state, inv.location) || {}).links || []);
      order.some(function (id) {
        return enemies.some(function (e) {
          if (Number(e.health) <= 0) return false;
          if (e.location !== id) return false;
          if (Number(e.doom) > 0) return false;
          best = e; return true;
        });
      });
      if (best) {
        best.doom = (Number(best.doom) || 0) + 1;
        log(state, '邪教徒标记：在最近的 ' + best.name + ' 上放置1个毁灭标记。');
      } else log(state, '邪教徒标记：附近没有无毁灭的敌人。');
    }
    if (info.token === 'tablet') {
      var here = locOf(state, inv.location);
      if (here) {
        here.clues = (Number(here.clues) || 0) + 1;
        log(state, '石板标记：在 ' + here.name + ' 放置1个线索。');
      }
    }
    if (info.token === 'elder_thing') {
      var cur = locOf(state, state.inv.location);
      if (cur && Number(cur.flood) > 0) {
        log(state, '旧日标记：所在地点已淹没，揭示另一个标记（本实现仅记录，不重复掷袋）。');
      }
    }
  };

  s.storyAbilityFor = function (state, sa, inv) {
    if (!sa || sa.key !== 'sepLegrasse' || sa.exhausted) return null;
    return {
      label: '快速：横置勒格拉斯，本次与克苏鲁交互使用克苏鲁之怒的技能值',
      cost: 0,
      can: function () { return sa.exhausted ? '已横置' : ''; },
      use: function (st) {
        sa.exhausted = true;
        log(st, '约翰·雷蒙德·勒格拉斯横置：与克苏鲁交互时使用克苏鲁之怒的技能值。');
        return { ok: true, text: '勒格拉斯已横置。' };
      }
    };
  };

  s.tokenRules = {
    skull: function (state) {
      var noCards = Object.keys(state.locations || {}).filter(function (id) {
        var l = state.locations[id];
        if (!l || l.inPlay === false) return false;
        return !(l.underCards && l.underCards.length);
      }).length;
      return -(state.difficulty === 'hard' || state.difficulty === 'expert' ? noCards : Math.ceil(noCards / 2));
    },
    cultist: function (state) { return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -5 : -3; },
    tablet: function (state) { return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -5 : -3; },
    elder_thing: function (state) { return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -4 : -2; },
    elder_sign: 1
  };
  s.chaosBag = ['+1', '0', '0', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'skull', 'cultist', 'cultist', 'tablet', 'tablet', 'tablet', 'elder_thing', 'elder_sign'];

  s.statusFor = function (state) {
    var shop = locOf(state, L.shop);
    return [
      '神器 ' + recovered(state) + ' / 5',
      '密所 ' + (shopOpen(state) ? '在场（底下 ' + stackCount(state) + ' 张）' : '未显现'),
      '兰道尔 ' + (randall(state) ? (Math.max(0, Number(randall(state).health) || 0) + ' / ' + randall(state).maxHealth + ' 生命') : '未出现')
    ];
  };
  s.actProgress = function (state) {
    return { label: '神器 ' + recovered(state) + ' / 5', value: recovered(state), max: 5 };
  };

  function testEncounter(state, stat, diff, rng, who, onFail) {
    H.runTestThen(state, stat, diff, rng || Math.random, { inv: who }, function (ok) {
      if (!ok) onFail(state, who, Math.max(1, Number(state.lastTest && state.lastTest.by) || 1));
      return { ok: true, state: state };
    });
  }
  E.registerEncounterEffect('sep1HuntingShadow', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    if ((Number(who.clues) || 0) > 0) {
      who.clues -= 1;
      log(state, who.name + ' 花费1线索，避开追猎鬼影。');
    } else H.takeDamage(state, who, 2);
  });
  E.registerEncounterEffect('sep1FalseLead', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    if ((Number(who.clues) || 0) <= 0) {
      log(state, '错误指示涌动，再抽取1张遭遇。');
      H.drawEncounter(state, rng || Math.random, who, { reaction: true });
      return;
    }
    testEncounter(state, 'intellect', 4, rng, who, function (s, w, by) {
      var here = locOf(s, w.location);
      if (here) here.clues = (Number(here.clues) || 0) + by;
    });
  });
  E.registerEncounterEffect('sep1DeepAmbush', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    if (!hasAttachment(state, '11748', who)) {
      state.attachments = state.attachments || [];
      state.attachments.push({ cardId: '11748', name: '深潜者埋伏', targetType: 'player', targetId: who.id, ownerId: who.id });
    }
    log(state, who.name + ' 被深潜者埋伏。');
  });
  E.registerEncounterEffect('sep1Fhtagn', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    testEncounter(state, 'combat', 3, rng, who, function (s, w) {
      s.pendingChoice = {
        id: 'sep1FhtagnChoice', inv: w.id, invName: w.name, title: '“克苏鲁·弗塔根！”',
        text: '选择一项：受到2点恐惧，或对本地一位调查员造成1点直接伤害。',
        options: [{ key: 'horror', label: '受到2点恐惧' }, { key: 'damage', label: '本地调查员受1点直接伤害' }],
        data: { loc: w.location }
      };
    });
  });
  E.registerEncounterEffect('sep1Oppressive', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    var shroud = Number((locOf(state, who.location) || {}).shroud) || 2;
    testEncounter(state, 'will', shroud, rng, who, function (s, w) { H.takeHorror(s, w, 2); });
  });
  E.registerEncounterEffect('sep1Domination', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    state.pendingChoice = {
      id: 'sep1DominationChoice', inv: who.id, invName: who.name, title: '统御主宰',
      text: '选择一项：在当前议程放1毁灭；每位调查员弃2张手牌；每位调查员失去1个行动。',
      options: [
        { key: 'doom', label: '议程 +1 毁灭' },
        { key: 'discard', label: '每人弃2张手牌' },
        { key: 'action', label: '每人失去1个行动' }
      ], data: {}
    };
  });
  E.registerEncounterEffect('sep1Tortured', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    var diff = (who.hand || []).length <= 3 ? 5 : 3;
    testEncounter(state, 'will', diff, rng, who, function (s, w) {
      H.takeHorror(s, w, 1, { direct: true });
      randomDiscard(s, w, 1);
    });
  });
  E.registerEncounterEffect('sep1DrawnDark', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    if (!hasAttachment(state, '11750', who)) {
      state.attachments = state.attachments || [];
      state.attachments.push({ cardId: '11750', name: '拖入黑暗', targetType: 'player', targetId: who.id, ownerId: who.id });
    }
    log(state, who.name + ' 的手牌上限减少3（最少1）。');
  });
  E.registerEncounterEffect('sep1RlyehDreams', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    if (!hasAttachment(state, '01182', who)) {
      state.attachments = state.attachments || [];
      state.attachments.push({ cardId: '01182', name: '拉莱耶之梦', targetType: 'player', targetId: who.id, ownerId: who.id });
    }
    log(state, who.name + ' 得到 -1 意志和 -1 神智；行动意志(3)可弃掉。');
  });

  if (E.registerContent) E.registerContent({ scenarios: { oa_11682: s } });
})();
