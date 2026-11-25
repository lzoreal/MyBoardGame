/* The Grand Vault（11587）手工化：大秘库 */
(function () {
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var H = E.helpers;

  var L = {
    stair: '11593', platform: '11594', core: '11595', cisternA: '11596', cisternB: '11597',
    recL: '11598', recM: '11599', mechA: '11600', mechB: '11601', mechC: '11602', mechD: '11603',
    sealed: '11604'
  };
  var FLEX = [L.cisternA, L.cisternB, L.recL, L.recM, L.mechA, L.mechB, L.mechC, L.mechD];
  var MECH = [L.mechA, L.mechB, L.mechC, L.mechD];
  var MECH_COST = { 11600: 'hand3', 11601: 'hurt', 11602: 'res5', 11603: 'deck3' };
  var RUNE_LABEL = { l: '臂', m: '地', n: '毁灭', o: '力量', p: '气候' };

  function log(state, text) { H.log(state, text); }
  function shuffle(list, rng) { var a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor((rng || Math.random)() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function living(state) { return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; }); }
  function locOf(state, id) { return (state.locations || {})[id]; }
  function isVault(loc) { return loc && /秘库/.test(String(loc.traits || '')); }
  function flood(loc) { return Number(loc && loc.flood) || 0; }
  function setFlood(loc, n) { loc.flood = Math.max(0, Math.min(2, Number(n) || 0)); }
  function canFlood(loc) { return loc && !/宏伟台阶|移动平台|秘库核心|碑匾室|封印穴室/.test(String(loc.name || '')) && loc.id !== L.sealed; }
  function raiseFlood(state, loc, n) {
    if (!canFlood(loc)) return false;
    setFlood(loc, flood(loc) + (n == null ? 1 : n));
    offerTabletMove(state, loc);
    return true;
  }
  function lowerFlood(loc, n) {
    if (!canFlood(loc) || loc.id === L.cisternA || loc.id === L.cisternB) return false;
    setFlood(loc, flood(loc) - (n == null ? 1 : n)); return true;
  }
  function activated(loc) { return !!(loc && loc.activated); }
  function activate(state, loc) {
    if (!loc || activated(loc)) return false;
    loc.activated = true; loc.resources = 1;
    log(state, '激活 ' + loc.name + '。');
    if (allVaultActivated(state)) revealCore(state);
    return true;
  }
  function deactivate(state, loc) {
    if (!loc || !activated(loc)) return false;
    loc.activated = false; loc.resources = 0;
    log(state, '关闭 ' + loc.name + '。');
    return true;
  }
  function vaultLocations(state) { return Object.keys(state.locations).map(function (id) { return state.locations[id]; }).filter(isVault); }
  function allVaultActivated(state) {
    var list = vaultLocations(state).filter(function (l) { return l.inPlay !== false && l.id !== L.core; });
    return list.length > 0 && list.every(function (l) { return activated(l); });
  }
  function revealCore(state) {
    var core = locOf(state, L.core);
    if (!core || core.revealed) return;
    core.revealed = true; core.clues = 3; core.sealed = false; core.name = '秘库核心';
    core.text = '秘库核心不能淹没。行动行动：共同花费3/人线索研究机械。';
    log(state, '所有秘库地点均已激活：揭示秘库核心。');
  }
  function runeCount(state) {
    var runes = state.flags.vaultRunes || {};
    return Object.keys(runes).filter(function (k) { return runes[k]; }).length;
  }
  function translated(state, rune) {
    state.flags.vaultRunes = state.flags.vaultRunes || {};
    if (state.flags.vaultRunes[rune]) return false;
    state.flags.vaultRunes[rune] = true;
    state.flags.vaultRuneLog = state.flags.vaultRuneLog || {};
    state.flags.vaultRuneLog[rune] = RUNE_LABEL[rune];
    log(state, '字符 ' + rune + ' 已被翻译，记录「' + RUNE_LABEL[rune] + '」。');
    if (runeCount(state) >= 3) revealSealed(state);
    return true;
  }
  function revealSealed(state) {
    var sealed = locOf(state, L.sealed);
    if (!sealed || sealed.revealed) return;
    sealed.revealed = true; sealed.inPlay = true; sealed.sealed = false; sealed.name = '碑匾室';
    sealed.clues = 2; sealed.shroud = 3;
    sealed.text = '碑匾室与其左边的地点相互连接。反应：碑匾室最后的线索被发现后，一位调查员控制潮汐碑匾。';
    log(state, '任意3个字符已翻译：封印穴室开启，翻至碑匾室。');
  }
  function tabletAsset(state) {
    return (state.storyAssets || []).find(function (a) { return a.key === 'vaultTidalTablet'; });
  }
  function hasTablet(state) { return !!tabletAsset(state); }
  function offerTabletMove(state, loc) {
    var tab = tabletAsset(state);
    if (!tab || tab.location !== loc.id || state.pendingChoice) return;
    var targets = (loc.links || []).map(function (id) { return state.locations[id]; }).filter(function (l) { return l && l.inPlay !== false; });
    if (!targets.length) return;
    state.pendingChoice = {
      id: 'vaultTabletMove', inv: state.inv && state.inv.id, invName: state.inv && state.inv.name,
      title: '潮汐碑匾', text: '本地淹没等级提升。可将潮汐碑匾移动到一处连接地点，或留在原地。',
      options: [{ key: 'stay', label: '留在原地' }].concat(targets.map(function (l) { return { key: 'move:' + l.id, label: '移动到 ' + l.name }; })),
      data: {}
    };
    log(state, '潮汐碑匾：本地淹没提升，可选择移动到连接地点。');
  }
  function giveTablet(state, inv, loc) {
    if (tabletAsset(state)) return;
    state.storyAssets = state.storyAssets || [];
    state.storyAssets.push({
      key: 'vaultTidalTablet', cardId: '11611', name: '潮汐碑匾',
      location: loc.id, controller: inv.id, exhausted: false, face: 'front', uses: 0, usesMax: 0
    });
    state.flags.vaultHasTablet = true;
    log(state, inv.name + ' 控制了潮汐碑匾。');
  }
  function hasRuneAt(state, loc, rune) { return !!(loc && loc.ancientRune === rune); }
  function addStillBehind(state) {
    state.victoryDisplay = state.victoryDisplay || [];
    state.victoryDisplay.push({ cardId: '11745', name: '还在身后' });
    state.flags.vaultStillBehind = (Number(state.flags.vaultStillBehind) || 0) + 1;
    log(state, '「还在身后」加入胜利区。');
  }
  function spawn(state, key, loc, inv) {
    var e = H.spawnEnemy(state, key, loc);
    if (e && inv) { e.engagedWith = [inv.id]; e.engaged = true; }
    return e;
  }
  function nearestFlooded(state, from) {
    var cur = from, seen = {};
    while (cur && !seen[cur]) {
      seen[cur] = 1;
      if (locOf(state, cur) && flood(locOf(state, cur)) > 0) return cur;
      var links = (locOf(state, cur) || {}).links || [];
      cur = links[0];
    }
    return from;
  }
  function removeFrom(state, collection, id) {
    state[collection] = (state[collection] || []).filter(function (x) { return String(x.id || x.key) !== String(id); });
  }

  var s = E.defineScenario({
    key: 'oa_11587', scenarioId: '11587',
    chapter: 'The Drowned City Campaign Expansion',
    campaign: 'The Drowned City · 官方剧本',
    name: '大秘库', subtitle: 'The Grand Vault', englishName: 'The Grand Vault',
    order: 110500, xp: 4, fidelity: 'manual',
    start: L.stair, startLabel: '进入宏伟台阶',
    canResign: true, resignAt: [L.stair], resignationTitle: '撤退',
    intro: '拉莱耶跳动的心脏就在这座大秘库深处。你们必须找到字符、开启封印穴室，并带着潮汐碑匾离开。',
    how: '官方战役指南 setup：遭遇组为「大秘库」「异界机械」「洪水」「穷途异魔」「拉莱耶」「星之眷族」；宏伟台阶、移动平台、封印穴室与秘库核心在场，其余 7 个 Sala de la cámara 地点随机放置为 5×3 布局；随机移出 1 张异界装置；底层 3 个地点提升 1 级淹没；若未被引开能量，左下、右下、右上 3 个地点已激活，否则只有左下。第1幕翻译任意 3 个字符后开启封印穴室，取得潮汐碑匾并在轮末推进；第2幕全员从宏伟台阶撤退。',
    locations: {},
    act: [
      {
        stage: 1, cardId: '11591', name: '小心前行', label: '第1幕 · 小心前行', clues: 0,
        autoAdvance: false, manualAdvance: false, requiresText: '轮末有调查员控制潮汐碑匾时推进',
        text: '反应：任意3个字符被翻译后，揭示封印穴室。目标：轮末有调查员控制潮汐碑匾时推进。',
        advanceText: '提升可提升地点的淹没等级，并在已揭示的无胜利秘库地点补满线索。'
      },
      {
        stage: 2, cardId: '11592', name: '回穿机械', label: '第2幕 · 回穿机械', clues: 0,
        autoAdvance: false, manualAdvance: false, requiresText: '所有幸存调查员撤退',
        resolution: 'R1', resolutionTitle: 'R1 · 向西',
        resolutionText: '你们从大秘库撤出，与另一半探险队在峭壁会合；探险队向西进发。',
        text: '目标：如果所有幸存的调查员都撤退，推进。'
      }
    ],
    agenda: [
      {
        cardId: '11588', name: '城市深处', label: '议程1 · 城市深处', doom: 3,
        text: '强制：回合开始时若你在完全淹没地点，回合结束时若未进入未/部分淹没地点且未降低本地淹没，受到5点直接伤害。背面生成穷途异魔并检定敏捷4。',
        backText: '在队长所在地生成穷途异魔；敏捷4成功则解除交战并横置。将「还在身后」与随机星之眷族洗入遭遇牌库。'
      },
      {
        cardId: '11589', name: '机械中的恶魔', label: '议程2 · 机械中的恶魔', doom: 5,
        text: '穷途异魔 +1/人生命；猎手移动时相邻地点彼此连接。淹没窒息强制同上。',
        backText: '找出全部「还在身后」，与放在一边的星之眷族和遭遇弃牌堆洗回；未交战构造物移到移动平台并横置；治疗穷途异魔 1/人并朝最近调查员移动。'
      },
      {
        cardId: '11590', name: '变换不休的墙壁', label: '议程3 · 变换不休的墙壁', doom: 8, terminal: true,
        text: '穷途异魔 +2/人生命；猎手移动时相邻地点彼此连接。淹没窒息强制同上。',
        backText: '每位没有撤退的幸存调查员被击败并承受1点肉体创伤。'
      }
    ],
    enemies: {
      vaultSlitherer: {
        card: '11605', cardId: '11605', name: '黑暗滑行者',
        fight: 3, evade: 4, health: 5, damage: 2, horror: 1, victory: 1, elite: true,
        traits: '怪物. 偷渡虫. 精英',
        text: '生成：最近的已淹没地点。不能进入未淹没地点。敌军阶段开始时若本地无调查员，攻击连接地点战力最低者；否则移到离移动平台最近的已淹没地点。'
      },
      vaultAttendant: {
        card: '11606', cardId: '11606', name: '秘库随从',
        fight: 2, evade: 4, health: 2, damage: 2, horror: 0, hunter: true, prey: 'clues',
        traits: '怪物. 看守',
        text: '猎手。生成：与猎物交战。猎物：线索最多。猎手移动时视为与每个已激活地点连接。'
      },
      vaultInescapable: {
        card: '11744', cardId: '11744', name: '穷途异魔',
        fight: 4, evade: 2, health: 6, damage: 2, horror: 0, hunter: true, relentless: true, elite: true,
        traits: '怪物. 星之眷族. 精英',
        text: '猎手。无情。每轮第一次揭示旧日支配者时重整并结算猎手（不攻击）。'
      },
      vaultStarMonstrous: {
        card: '11725', cardId: '11725', name: '骇人的星之眷族',
        fight: 2, evade: 2, health: 6, damage: 1, horror: 1, victory: 1, hunter: true, relentless: true, elite: true,
        traits: '怪物. 星之眷族. 精英', text: '猎手。庞大。无情。猎物：战力最高。攻击/躲避时揭示旧日支配者则治愈1伤害。'
      },
      vaultStarInfected: {
        card: '11726', cardId: '11726', name: '感染的星之眷族',
        fight: 2, evade: 4, health: 3, damage: 0, horror: 1, victory: 1, hunter: true, relentless: true, elite: true,
        traits: '怪物. 星之眷族. 精英', text: '猎手。无情。猎物：敏捷最高。首次将被击败时治愈全部伤害并重整。'
      },
      vaultStarCoral: {
        card: '11727', cardId: '11727', name: '珊瑚星之眷族',
        fight: 3, evade: 3, health: 5, damage: 1, horror: 0, victory: 1, hunter: true, relentless: true, elite: true,
        traits: '怪物. 星之眷族. 精英', text: '猎手。无情。猎物：意志最高。有伤害时获得警戒与反击。'
      },
      vaultStarObserver: {
        card: '11728', cardId: '11728', name: '星之眷族观测者',
        fight: 4, evade: 3, health: 4, damage: 1, horror: 1, victory: 1, hunter: true, aloof: true, elite: true,
        traits: '怪物. 星之眷族. 精英', text: '冷漠。猎手。猎物：智力最高。调查其地点揭示旧日支配者时与其交战并攻击。'
      }
    },
    encounters: [
      { key: 'vaultDeadly', cardId: '11607', name: '致命机制', quantity: 2, effect: 'vaultDeadly' },
      { key: 'vaultRuneO', cardId: '11608', name: '古代秘库[o]', quantity: 1, effect: 'vaultRuneO' },
      { key: 'vaultRuneN', cardId: '11609', name: '古代秘库[n]', quantity: 1, effect: 'vaultRuneN' },
      { key: 'vaultRuneP', cardId: '11610', name: '古代秘库[p]', quantity: 1, effect: 'vaultRuneP' },
      { key: 'vaultAttendantCard', cardId: '11606', name: '秘库随从', quantity: 3, effect: 'vaultAttendantCard' },
      { key: 'vaultSlithererCard', cardId: '11605', name: '黑暗滑行者', quantity: 1, effect: 'vaultSlithererCard' },
      { key: 'vaultStillBehind', cardId: '11745', name: '还在身后', quantity: 3, effect: 'vaultStillBehind' }
    ],
    resolutions: {
      R1: { result: 'win', title: 'R1 · 向西', text: '你们从大秘库撤出，探险队向西进发。' },
      R2: { result: 'win', title: 'R2 · 向东', text: '你们从大秘库撤出，探险队向东进发。' }
    },
    winText: '你们带着潮汐碑匾和大秘库的秘密撤出。',
    loseText: '黑水与穷途异魔吞没了探险队。'
  });

  function buildLocation(id, name, clues, shroud, traits, text) {
    var l = {
      id: id, cardId: id, name: name, clues: clues, shroud: shroud, traits: traits, text: text,
      inPlay: true, revealed: id !== L.sealed && id !== L.core, links: []
    };
    return l;
  }

  s.locations = {
    [L.stair]: buildLocation(L.stair, '宏伟台阶', 2, 2, '拉莱耶', '宏伟台阶不能被淹没。行动：撤退。'),
    [L.platform]: buildLocation(L.platform, '移动平台', 2, 2, '拉莱耶', '移动平台不能被淹没，与每个相邻地点相互连接。快速：共同花费1/人线索，与一个相邻秘库地点交换。'),
    [L.core]: buildLocation(L.core, '封印的秘库核心', 0, 3, '拉莱耶.圣堂.字符', '秘库核心不能被淹没，调查员不能进入。一轮结束时若每个秘库地点都已激活，揭示核心。'),
    [L.cisternA]: buildLocation(L.cisternA, '隐藏水池', 2, 3, '拉莱耶.秘库', '本地点的淹没等级不能被降低。揭示后提升淹没等级。行动：激活，然后提升另一个秘库地点淹没。'),
    [L.cisternB]: buildLocation(L.cisternB, '隐藏水池', 2, 3, '拉莱耶.秘库', '本地点的淹没等级不能被降低。揭示后提升淹没等级。行动：激活，然后提升另一个秘库地点淹没。'),
    [L.recL]: buildLocation(L.recL, '记录室[臂]', 1, 4, '拉莱耶.秘库.字符', '行动：激活。最后线索被发现后翻译字符[臂]。'),
    [L.recM]: buildLocation(L.recM, '记录室[地]', 1, 4, '拉莱耶.秘库.字符', '行动：激活。最后线索被发现后翻译字符[地]。'),
    [L.mechA]: buildLocation(L.mechA, '异界装置', 2, 2, '拉莱耶.秘库', '揭示时抽取1张字符诡计。行动弃3张手牌：激活。'),
    [L.mechB]: buildLocation(L.mechB, '异界装置', 3, 1, '拉莱耶.秘库', '揭示时抽取1张字符诡计。行动受1伤害和1恐惧：激活。'),
    [L.mechC]: buildLocation(L.mechC, '异界装置', 1, 3, '拉莱耶.秘库', '揭示时抽取1张字符诡计。行动花5资源：激活。'),
    [L.mechD]: buildLocation(L.mechD, '异界装置', 1, 4, '拉莱耶.秘库', '揭示时抽取1张字符诡计。行动揭示牌库顶3张：抽取弱点，其余移除；激活。'),
    [L.sealed]: buildLocation(L.sealed, '封印穴室', 0, 3, '拉莱耶', '封印穴室不能被淹没，调查员不能进入。3个字符翻译后翻至碑匾室。')
  };
  s.locations[L.sealed].revealed = false;
  s.locations[L.core].revealed = false;

  function coords(l) {
    if (!l) return;
    l.x = 11 + (Number(l.gx) - 1) * 19.5;
    l.y = 18 + (Number(l.gy) - 1) * 31;
  }
  function linkMap(state) {
    var ids = Object.keys(state.locations || {});
    ids.forEach(function (id) { state.locations[id].links = []; });
    ids.forEach(function (a) {
      ids.forEach(function (b) {
        if (a === b) return;
        var A = state.locations[a], B = state.locations[b];
        if (!A || !B || A.gx == null || B.gx == null) return;
        if (Math.abs(A.gx - B.gx) + Math.abs(A.gy - B.gy) === 1) {
          if (A.links.indexOf(b) < 0) A.links.push(b);
          if (B.links.indexOf(a) < 0) B.links.push(a);
        }
      });
    });
  }

  function startOfRoundAir(state) {
    living(state).forEach(function (inv) {
      if (flood(locOf(state, inv.location)) >= 2) {
        inv.flags = inv.flags || {};
        inv.flags.vaultAirStart = true;
        inv.flags.vaultAirSafe = false;
      } else {
        inv.flags = inv.flags || {};
        inv.flags.vaultAirStart = false;
      }
    });
  }
  function endOfTurnAir(state) {
    living(state).forEach(function (inv) {
      if (!(inv.flags && inv.flags.vaultAirStart)) return;
      if (inv.flags.vaultAirSafe || (Number(inv.flags.vaultFloodLowered) || 0) > 0) return;
      if (flood(locOf(state, inv.location)) >= 2) {
        H.takeDamage(state, inv, 5, { direct: true });
        log(state, inv.name + ' 在完全淹没的地点耗尽空气，受到5点直接伤害。');
      }
    });
  }

  s.hooks.setup = function (state) {
    var players = state.players || [];
    var rng = state.rng || Math.random;
    [L.stair, L.platform, L.core, L.sealed].forEach(function (id) {
      var l = state.locations[id]; if (!l) return;
      l.inPlay = true; l.revealed = id !== L.core && id !== L.sealed;
      l.gx = id === L.stair ? 1 : id === L.platform ? 2 : id === L.core ? 3 : 5;
      l.gy = 2;
      coords(l);
      l.baseClues = l.clues;
    });
    FLEX.forEach(function (id) {
      if (!state.locations[id]) return;
      state.locations[id].inPlay = true;
      state.locations[id].revealed = false;
      state.locations[id].baseClues = state.locations[id].clues;
    });
    var removedMech = MECH[Math.floor(rng() * MECH.length)];
    if (state.locations[removedMech]) { state.locations[removedMech].inPlay = false; state.locations[removedMech].revealed = false; }
    state.flags.vaultRemovedMech = removedMech;

    var slots = [[2, 1], [3, 1], [4, 1], [4, 2], [2, 3], [3, 3], [4, 3]];
    var deck = shuffle(FLEX.filter(function (id) { return id !== removedMech; }), rng);
    deck.forEach(function (id, i) {
      if (!state.locations[id]) return;
      state.locations[id].gx = slots[i][0]; state.locations[id].gy = slots[i][1];
      coords(state.locations[id]);
    });
    linkMap(state);

    var sealed = state.locations[L.sealed];
    sealed.name = '封印穴室'; sealed.clues = 0; sealed.shroud = 3; sealed.revealed = false; sealed.sealed = true;
    var core = state.locations[L.core];
    core.name = '封印的秘库核心'; core.clues = 0; core.revealed = false; core.sealed = true;
    players.forEach(function (p) { p.location = L.stair; });

    state.flags.vaultRunes = { l: false, m: false, n: false, o: false };
    state.flags.vaultStarPool = ['vaultStarMonstrous', 'vaultStarInfected', 'vaultStarCoral', 'vaultStarObserver'];
    state.flags.vaultStarPool = shuffle(state.flags.vaultStarPool, rng).slice(0, 2);
    state.flags.vaultTabletAside = true;
    state.flags.vaultRuneDeck = shuffle(['o', 'n', 'p'], rng);
    state.flags.vaultExpedition = 'west';
    state.flags.vaultCoreStudied = false;
    state.flags.vaultEnergyDiverted = false;

    var bottom = FLEX.filter(function (id) { var l = state.locations[id]; return l && l.gy === 3; });
    bottom.forEach(function (id) { var l = state.locations[id]; if (l) setFlood(l, 1); });
    var leftBottom = bottom.filter(function (id) { return state.locations[id].gx === 2; })[0];
    var rightBottom = bottom.filter(function (id) { return state.locations[id].gx === 4; })[0];
    var rightTop = FLEX.filter(function (id) { var l = state.locations[id]; return l && l.gy === 1 && l.gx === 4; })[0];
    [leftBottom, rightBottom, rightTop].forEach(function (id) { if (id) activate(state, state.locations[id]); });

    var deckCards = state.encounter.deck || [];
    var aside = deckCards.filter(function (c) { return /11608|11609|11610|11606|11745|古代秘库|秘库随从|还在身后/.test(String(c.cardId || '') + ' ' + String(c.name || '')); });
    state.encounter.deck = deckCards.filter(function (c) { return aside.indexOf(c) < 0; });
    state.flags.vaultAside = aside.map(function (c) { return c.cardId || c.name; });
    log(state, 'setup：大秘库 5×3 布局；移出 ' + removedMech + '；底层 3 地点淹没1；左下、右下、右上已激活；全员从宏伟台阶出发。');
  };

  s.hooks.enterLocation = function (state, info) {
    if (!info || !info.location || info.wasRevealed) return;
    var loc = info.location;
    if (MECH.indexOf(loc.id) < 0 || loc.ancientRune) return;
    var runes = state.flags.vaultRuneDeck || [];
    if (!runes.length) return;
    var rune = runes.shift();
    state.flags.vaultRuneDeck = runes;
    attachRune(state, rune, info.inv || (state.players || [])[0], loc);
  };

  s.locationAbilitiesFor = function (state, loc, inv) {
    var out = [];
    if (!loc || loc.inPlay === false || loc.revealed === false) return out;
    if (loc.id === L.platform) {
      out.push({
        label: '快速：共同花费 ' + Math.max(1, living(state).length) + ' 线索，与相邻秘库地点交换',
        cost: 0,
        can: function (s) {
          var need = Math.max(1, living(s).length);
          var total = living(s).filter(function (p) { return p.location === L.platform; }).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
          return total >= need ? '' : '需要 ' + need + ' 线索';
        },
        use: function (s) {
          var need = Math.max(1, living(s).length);
          spendGroup(s, need);
          var adj = (loc.links || []).map(function (id) { return s.locations[id]; }).find(isVault);
          if (!adj) return { ok: false, msg: '没有相邻秘库地点' };
          var tmp = { name: adj.name, clues: adj.clues, shroud: adj.shroud, text: adj.text, traits: adj.traits, activated: adj.activated, resources: adj.resources, flood: adj.flood, revealed: adj.revealed, victory: adj.victory };
          ['name', 'clues', 'shroud', 'text', 'traits', 'activated', 'resources', 'flood', 'revealed', 'victory'].forEach(function (k) { adj[k] = loc[k]; });
          ['name', 'clues', 'shroud', 'text', 'traits', 'activated', 'resources', 'flood', 'revealed', 'victory'].forEach(function (k) { if (tmp[k] === undefined) delete loc[k]; else loc[k] = tmp[k]; });
          log(s, '移动平台与 ' + adj.name + ' 交换位置。');
          return { ok: true, text: '平台已交换。' };
        }
      });
    }
    if (loc.id === L.core) {
      if (!state.flags.vaultCoreStudied) out.push({
        label: '行动行动：共同花费 ' + Math.max(3, 3 * living(state).length) + ' 线索，研究机械',
        cost: 2,
        can: function (s) {
          var need = Math.max(3, 3 * living(s).length);
          var total = living(s).filter(function (p) { return p.location === L.core; }).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
          return total >= need ? '' : '需要 ' + need + ' 线索';
        },
        use: function (s) {
          var need = Math.max(3, 3 * living(s).length); spendGroup(s, need);
          s.flags.vaultCoreStudied = true;
          s.inv = inv;
          s.pendingChoice = {
            id: 'vaultCoreChoice', inv: inv.id, invName: inv.name, title: '幕间故事：秘库核心',
            text: '控制台的小红灯似乎在等待按下。按下它会打开内部圣所；也可以保持原状。',
            options: [
              { key: 'press', label: '按下按钮：打开内部圣所' },
              { key: 'leave', label: '保持原状：每位调查员获得1点经验' }
            ], data: {}
          };
          return { ok: true, text: '已研究机械。' };
        }
      });
    }
    if (loc.id === L.cisternA || loc.id === L.cisternB) out.push({
      label: '行动：激活，并提升另一个秘库地点淹没',
      cost: 1,
      can: function (s) { return activated(loc) ? '已激活' : ''; },
      use: function (s) {
        activate(s, loc);
        var other = vaultLocations(s).find(function (x) { return x.id !== loc.id && x.inPlay !== false && canFlood(x); });
        if (other) raiseFlood(s, other);
        return { ok: true, text: '已激活并提升 ' + (other ? other.name : '') + '。' };
      }
    });
    if (loc.id === L.recL || loc.id === L.recM) out.push({
      label: '行动：激活记录室',
      cost: 1,
      can: function () { return activated(loc) ? '已激活' : ''; },
      use: function (s) { activate(s, loc); return { ok: true, text: '已激活。' }; }
    });
    if (MECH.indexOf(loc.id) >= 0 && loc.revealed) {
      var cost = MECH_COST[loc.id];
      out.push({
        label: '行动：' + (cost === 'hand3' ? '弃3张手牌' : cost === 'hurt' ? '受1伤害和1恐惧' : cost === 'res5' ? '花5资源' : '揭示牌库顶3张') + '，激活',
        cost: 1,
        can: function (s, p) { return activated(loc) ? '已激活' : (cost === 'res5' && (p.resources || 0) < 5 ? '需要5资源' : ''); },
        use: function (s, p) {
          if (cost === 'res5') p.resources -= 5;
          if (cost === 'hurt') { H.takeDamage(s, p, 1); H.takeHorror(s, p, 1); }
          if (cost === 'hand3') p.hand = (p.hand || []).slice(3);
          if (cost === 'deck3') s.gameRemoved = (s.gameRemoved || []).concat((p.deck || []).slice(0, 3)), p.deck = (p.deck || []).slice(3);
          activate(s, loc);
          return { ok: true, text: '已激活 ' + loc.name + '。' };
        }
      });
    }
    if (loc.ancientRune) {
      var rune = loc.ancientRune;
      out.push({
        label: '行动：支付代价翻面古代秘库[' + rune + ']',
        cost: 1,
        can: function () { return loc.runeDone ? '已翻面' : ''; },
        use: function (s, p) {
          if (!loc.runeDone) {
            if (rune === 'o') p.assets = (p.assets || []).slice(1);
            if (rune === 'p') p.hand = (p.hand || []).slice(Math.max(0, Number(loc.shroud) || 0));
            if (rune === 'n') { var x = Math.max(0, Number(loc.shroud) || 0); H.takeDamage(s, p, Math.ceil(x / 2)); H.takeHorror(s, p, Math.floor(x / 2)); }
            loc.runeDone = true;
          }
          translated(s, rune);
          s.victoryDisplay = s.victoryDisplay || [];
          s.victoryDisplay.push({ cardId: '1161' + (rune === 'o' ? '0' : rune === 'n' ? '1' : '2') + 'b', name: '古代秘库[' + rune + ']' });
          return { ok: true, text: '字符[' + rune + ']已翻面。' };
        }
      });
    }
    return out;
  };

  function spendGroup(state, need) {
    var players = living(state);
    if (!players.length) return;
    var total = players.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    var left = Math.min(total, need);
    players.forEach(function (p) {
      var take = Math.min(Number(p.clues) || 0, left);
      p.clues -= take; left -= take;
    });
  }

  s.hooks.clueGained = function (state, info) {
    var inv = info && info.inv, loc = info && info.location;
    if (!inv || !loc || (Number(loc.clues) || 0) > 0) return;
    if (loc.id === L.recL) translated(state, 'l');
    if (loc.id === L.recM) translated(state, 'm');
    if (loc.id === L.sealed && !tabletAsset(state)) giveTablet(state, inv, loc);
  };

  s.hooks.roundEnd = function (state) {
    if (state.phase === 'ended' || state.pendingResolution) return;
    if (allVaultActivated(state)) revealCore(state);
    if (state.act.stage === 1 && hasTablet(state) && !state.pendingResolution) H.advanceAct(state);
    if (state.act.stage === 2 && living(state).length === 0 && !state.pendingResolution) H.advanceAct(state);
  };

  s.hooks.turnStart = function (state, info) {
    var inv = info && info.inv;
    if (!inv) return;
    inv.flags = inv.flags || {};
    inv.flags.vaultFloodLowered = 0;
    inv.flags.vaultAirSafe = flood(locOf(state, inv.location)) === 0;
    if (flood(locOf(state, inv.location)) >= 2) startOfRoundAir(state);
  };
  s.hooks.playerTurnEnd = function (state, info) {
    if (info && info.inv) endOfTurnAir(state);
  };

  s.hooks.actAdvanced = function (state, info) {
    if (!info) return;
    if ((info.from === 1 || info.stage === 2) && !state.flags.vaultAct1BackDone) {
      state.flags.vaultAct1BackDone = true;
      vaultLocations(state).forEach(function (l) { if (canFlood(l)) raiseFlood(state, l); });
      vaultLocations(state).forEach(function (l) {
        if (l.revealed && !l.victory) l.clues = Math.max(Number(l.clues) || 0, Number(l.baseClues) || 3);
      });
      log(state, '第1幕背面：所有可淹没地点提升1级，已揭示秘库地点补满线索。');
    }
  };

  s.hooks.choiceResolved = function (state, info) {
    if (!info) return;
    if (info.id === 'vaultCoreChoice') {
      if (info.choice === 'press') {
        state.flags.vaultInnerSanctum = true;
        log(state, '按下按钮：调查员打开内部圣所。');
      } else {
        (state.players || []).forEach(function (p) { p.xp = (Number(p.xp) || 0) + 1; });
        state.flags.vaultInnerSanctum = false;
        log(state, '保持原状：每位调查员获得1点经验。');
      }
    }
    if (info.id === 'vaultTabletMove') {
      var tab = tabletAsset(state);
      if (tab && String(info.choice || '').indexOf('move:') === 0) {
        var to = String(info.choice).slice(5);
        if (locOf(state, to)) {
          tab.location = to;
          log(state, '潮汐碑匾移动到 ' + locOf(state, to).name + '。');
        }
      }
    }
    if (info.id === 'vaultDeadlyChoice') {
      if (info.choice === 'deactivate') {
        var active = vaultLocations(state).find(activated);
        if (active) deactivate(state, active);
      } else if (info.choice === 'attendant') {
        spawn(state, 'vaultAttendant', state.inv.location, state.inv);
      } else if (info.choice === 'move') {
        var inv = state.inv, links = (locOf(state, inv.location) || {}).links || [];
        var to = links.map(function (id) { return state.locations[id]; }).find(function (l) { return flood(l) > 0; }) || locOf(state, links[0]);
        if (to) inv.location = to.id;
      }
    }
  };

  s.hooks.testResolved = function (state, info) {
    if (!info) return;
    if (info.token === 'cultist' && !info.success) {
      var loc = locOf(state, state.inv && state.inv.location);
      if (loc && activated(loc)) deactivate(state, loc);
      else if (state.inv) { H.takeDamage(state, state.inv, 1); H.takeHorror(state, state.inv, 1); }
    }
    if (info.token === 'elder_thing' && !info.success) addStillBehind(state);
    if (info.token === 'elder_thing') {
      state.enemies.forEach(function (e) { if (e.key === 'vaultInescapable' && !e.exhausted) { e.exhausted = true; } });
    }
  };

  s.hooks.agendaAdvanced = function (state, info) {
    if (!info) return;
    var inv = living(state)[0] || state.players[0];
    if (info.from === 1 && !state.flags.vaultAgenda1BackDone) {
      state.flags.vaultAgenda1BackDone = true;
      var loc = inv ? inv.location : L.stair;
      var e = spawn(state, 'vaultInescapable', loc, null);
      if (e) { e.engaged = false; e.engagedWith = []; }
      H.runTestThen(state, 'agi', 4, state.rng || Math.random, { inv: inv }, function (ok) {
        if (ok && e) { e.exhausted = true; e.engaged = false; e.engagedWith = []; }
        return { ok: true, state: state };
      });
      var added = [];
      for (var i = 0; i < 3; i++) added.push({ cardId: '11745', name: '还在身后', effect: 'vaultStillBehind' });
      var starCard = (state.flags.vaultStarPool || [])[0];
      if (starCard) added.push({ cardId: { vaultStarMonstrous: '11725', vaultStarInfected: '11726', vaultStarCoral: '11727', vaultStarObserver: '11728' }[starCard], name: '星之眷族', effect: 'vaultStarCard' });
      state.encounter.deck = shuffle((state.encounter.deck || []).concat(added), state.rng || Math.random);
      log(state, '议程1背面：穷途异魔在 ' + (locOf(state, loc) || {}).name + ' 登场；「还在身后」与星之眷族洗入遭遇牌库。');
    }
    if (info.from === 2 && !state.flags.vaultAgenda2BackDone) {
      state.flags.vaultAgenda2BackDone = true;
      var ines = (state.enemies || []).find(function (e) { return e.key === 'vaultInescapable'; });
      if (ines) {
        var heal = Math.max(1, living(state).length);
        ines.health = Math.min(ines.maxHealth, ines.health + heal);
        if (inv) ines.location = inv.location;
      }
      var star = (state.flags.vaultStarPool || [])[0];
      if (star) {
        var st = spawn(state, star, L.platform, null);
        if (st) { st.exhausted = true; st.engaged = false; st.engagedWith = []; }
      }
      state.encounter.deck = shuffle((state.encounter.deck || []).concat(state.encounter.discard || []), state.rng || Math.random);
      state.encounter.discard = [];
      log(state, '议程2背面：洗回「还在身后」，穷途异魔治疗并移动，星之眷族在移动平台出现。');
    }
    if (info.terminal) {
      living(state).forEach(function (p) {
        p.trauma = p.trauma || { physical: 0, mental: 0 };
        p.trauma.physical += 1;
        H.defeatInvestigator(state, p);
        log(state, p.name + ' 被击败并承受1点肉体创伤。');
      });
      H.endGame(state, 'lose', s.loseText || '黑水吞没了探险队。');
    }
  };

  s.hooks.enemyDefeated = function (state, info) {
    var e = info && info.enemy;
    if (!e) return;
    if (e.key === 'vaultInescapable' && state.inv && state.inv.location === L.core) {
      state.victoryDisplay = (state.victoryDisplay || []).filter(function (v) { return v.name !== '还在身后'; });
      state.flags.vaultInescapableDefeated = true;
      log(state, '穷途异魔在秘库核心被击败；所有「还在身后」从游戏中移除。');
    }
  };

  s.tokenRules = {
    skull: function (state) { return -Math.floor(vaultLocations(state).filter(activated).length / 2); },
    cultist: -3,
    tablet: function (state) {
      var l = locOf(state, state.inv && state.inv.location);
      return flood(l) >= 2 ? -4 : flood(l) >= 1 ? -3 : -2;
    },
    elder_thing: -4,
    elder_sign: 1
  };
  s.chaosBag = ['+1', '0', '0', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto', 'elder_sign'];

  s.actProgress = function (state) {
    if (state.act.stage === 1) return { label: '字符 ' + runeCount(state) + ' / 3', value: runeCount(state), max: 3 };
    return { label: '撤退 ' + (hasTablet(state) ? '已取得碑匾' : '未取得'), value: hasTablet(state) ? 1 : 0, max: 1 };
  };
  s.statusFor = function (state) {
    return ['秘库地点已激活 ' + vaultLocations(state).filter(activated).length + ' / 7', '翻译字符 ' + runeCount(state) + ' / 3', '潮汐碑匾 ' + (hasTablet(state) ? '已控制' : '在封印穴室')];
  };

  s.encounterEffects = {
    vaultDeadly: function (state, card, rng, inv) {
      H.runTestThen(state, 'will', 3, rng || Math.random, { inv: inv }, function (ok) {
        if (!ok) {
          state.pendingChoice = {
            id: 'vaultDeadlyChoice', inv: inv.id, invName: inv.name, title: '致命机制',
            text: '选择一项：关闭最近的已激活秘库地点；抽取秘库随从；移动到相邻淹没地点。',
            options: [
              { key: 'deactivate', label: '关闭最近的已激活秘库地点' },
              { key: 'attendant', label: '抽取秘库随从' },
              { key: 'move', label: '移动到相邻地点' }
            ], data: {}
          };
        }
        return { ok: true, state: state };
      });
    },
    vaultRuneO: function (state, card, rng, inv) { attachRune(state, 'o', inv); },
    vaultRuneN: function (state, card, rng, inv) { attachRune(state, 'n', inv); },
    vaultRuneP: function (state, card, rng, inv) { attachRune(state, 'p', inv); },
    vaultAttendantCard: function (state, card, rng, inv) { spawn(state, 'vaultAttendant', inv.location, inv); },
    vaultSlithererCard: function (state, card, rng, inv) {
      var loc = nearestFlooded(state, inv.location);
      spawn(state, 'vaultSlitherer', loc, null);
    },
    vaultStillBehind: function (state, card, rng, inv) {
      var diff = 2 + (Number(state.flags.vaultStillBehind) || 0);
      H.runTestThen(state, 'agi', diff, rng || Math.random, { inv: inv }, function (ok) {
        if (!ok) {
          var ines = (state.enemies || []).find(function (e) { return e.key === 'vaultInescapable'; });
          if (ines) { ines.location = inv.location; ines.engagedWith = [inv.id]; ines.engaged = true; }
          else { spawn(state, 'vaultInescapable', inv.location, inv); }
          addStillBehind(state);
        }
        return { ok: true, state: state };
      });
    },
    vaultStarCard: function (state, card, rng, inv) {
      var key = { '11725': 'vaultStarMonstrous', '11726': 'vaultStarInfected', '11727': 'vaultStarCoral', '11728': 'vaultStarObserver' }[String(card && card.cardId)] || (state.flags.vaultStarPool || [])[0];
      if (key) spawn(state, key, inv.location, null);
    }
  };
  function attachRune(state, rune, inv, atLoc) {
    var loc = atLoc || locOf(state, inv && inv.location);
    if (!loc) return;
    loc.ancientRune = rune;
    loc.runeDone = false;
    log(state, '古代秘库[' + rune + '] 附属到 ' + loc.name + '。');
  }

  s.storyAbilityFor = function (state, sa, inv) {
    if (!sa || sa.key !== 'vaultTidalTablet') return null;
    return {
      label: '快速：提升本地淹没，再降低另一处',
      cost: 0,
      can: function () {
        if (sa.exhausted) return '已横置';
        var here = locOf(state, sa.location);
        if (!here || !canFlood(here)) return '本地不能提升淹没';
        return lowerTarget(state, here) ? '' : '没有可降低的另一处';
      },
      use: function () {
        var here = locOf(state, sa.location);
        var other = lowerTarget(state, here);
        if (!here || !other) return { ok: false, msg: '没有合适的水位目标' };
        sa.exhausted = true;
        raiseFlood(state, here);
        lowerFlood(other);
        return { ok: true, text: '潮汐碑匾：' + here.name + ' 淹没提升，' + other.name + ' 淹没降低。' };
      }
    };
  };
  function lowerTarget(state, except) {
    if (!except) return null;
    return vaultLocations(state).find(function (l) {
      return l.id !== except.id && l.inPlay !== false && canFlood(l) && flood(l) > 0 && l.id !== L.cisternA && l.id !== L.cisternB;
    });
  }
  s.enemyBonus = function (state, e, key) {
    if (e && e.key === 'vaultInescapable' && /health|maxHealth/.test(String(key || ''))) {
      var stage = Number(state.agenda && state.agenda.stage) || 1;
      return Math.max(0, stage - 1) * Math.max(1, living(state).length);
    }
    return 0;
  };

  if (E.registerContent) E.registerContent({ scenarios: { oa_11587: s } });
})();
