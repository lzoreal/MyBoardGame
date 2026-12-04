/* 重返剧本章节继承层
 *
 * 官方索引里的 Return To 卡包只包含“新增/替换”地点和遭遇，幕、议程仍沿用基础剧本。
 * 本模块把基础剧本已手工化的整章状态机、钩子、结局与地点能力继承到重返入口，
 * 再把重返新增地点并入同一张地图；新增地点按同名基础地点或起点自动补接。
 *
 * 注意：这不是“把重返地点被动逐条抄完”的终点，而是让重返入口先拥有正确的基础章节流程。
 * 每个重返剧本仍可在本文件追加本地差异补丁。
 */
(function () {
  var E = window.ArkhamEngine;
  var H = E.helpers;
  if (!E || !E.SCENARIOS || !E.registerContent) return;

  var RETURN_TO_BASE = {
    oa_50011: 'official_gathering',
    oa_50025: 'official_midnight',
    oa_50032a: 'official_devourer',
    oa_51012: 'oa_02041',
    oa_51015: 'oa_02062',
    oa_51020: 'oa_02118',
    oa_51025: 'oa_02159',
    oa_51032: 'oa_02195',
    oa_51041: 'oa_02236',
    oa_51047: 'oa_02274',
    oa_51053: 'oa_02311',
    oa_52014: 'oa_03043',
    oa_52021: 'oa_03061',
    oa_52028: 'oa_03120',
    oa_52034: 'oa_03159',
    oa_52040: 'oa_03200',
    oa_52048: 'oa_03240',
    oa_52054: 'oa_03274',
    oa_52059: 'oa_03316',
    oa_53016: 'oa_04043',
    oa_53017: 'oa_04054',
    oa_53028: 'oa_04113',
    oa_53038: 'oa_04161',
    oa_53045: 'oa_04205',
    oa_53048: 'oa_04205b',
    oa_53053: 'oa_04237',
    oa_53059: 'oa_04277',
    oa_53061: 'oa_04314',
    oa_53066: 'oa_04344',
    oa_54016: 'oa_05043',
    oa_54017: 'oa_05050',
    oa_54024: 'oa_05065',
    oa_54029: 'oa_05120',
    oa_54034: 'oa_05161',
    oa_54042: 'oa_05197',
    oa_54046: 'oa_05238',
    oa_54049: 'oa_05284',
    oa_54056: 'oa_05325',
    oa_v_52036: 'oa_03159'
  };
  var BASE_TO_RETURN = {};
  Object.keys(RETURN_TO_BASE).forEach(function (r) {
    var b = RETURN_TO_BASE[r];
    if (!BASE_TO_RETURN[b]) BASE_TO_RETURN[b] = r;
  });

  var INHERIT_FIELDS = [
    'act', 'agenda', 'actAll', 'agendaAll', 'actTracks', '_actSpec', '_agendaSpec',
    'locations', 'locationAbilities', '_locSpec', 'encounters', 'resolutions', 'setup',
    'on', 'hooks', 'boss', 'bossResolveOnDefeat', 'canResign', 'resignAt', 'resignGuard',
    'resignGuardText', 'resignResolution', 'resignMark', 'resignText', 'resignOutcome',
    'skipMythosDoom', 'explore', 'campaignFlags', 'cluesPerInvestigator', 'winOnFinalAct',
    'winText', 'loseText', 'start', 'startLabel', 'actTracks', 'agendaTrack', 'enemies',
    'alienRage', 'agendaDoomGuard', 'mythosDoomGuard', 'bossResolveOnDefeat', 'noAgenda', 'agendaNoDoom'
  ];

  function cloneLocation(loc) {
    var out = {};
    Object.keys(loc || {}).forEach(function (k) { out[k] = loc[k]; });
    out.links = (loc.links || []).slice();
    return out;
  }

  function linkBoth(locs, a, b) {
    if (!locs[a] || !locs[b] || a === b) return;
    locs[a].links = locs[a].links || [];
    locs[b].links = locs[b].links || [];
    if (locs[a].links.indexOf(b) < 0) locs[a].links.push(b);
    if (locs[b].links.indexOf(a) < 0) locs[b].links.push(a);
  }

  var PLACEHOLDER_NAMES = { '场景入口': 1, '场景深处': 1, '场景核心': 1 };

  /* 04344《时间倒流》真实地点：The Doom of Eztli 04060–04068。
   * 先替换基础剧本，再让 53066 的重返继承层复制这张七地点地图。 */
  function installReal04344() {
    var sc = E.SCENARIOS.oa_04344;
    if (!sc) return;
    sc.start = 'oa_04344_entry';
    sc.startLabel = '进入神庙';
    sc.canResign = true;
    sc.resignAt = ['oa_04344_entry'];
    sc.resignText = '入口：你已经逃出来了……暂时。';
    sc.locations = {
      oa_04344_entry: {
        id: 'oa_04344_entry', cardId: '04060', name: '入口', englishName: 'Entryway',
        clues: 1, shroud: 2, traits: '远古. 遗迹', x: 10, y: 50, revealed: true,
        text: '[行动]：辞职。你已经逃出来了……暂时。\n[行动]：检查你的补给品。如果你有火把，查看探索牌库顶的2张卡牌。弃掉以此效果查看的每张诡计卡。混洗探索牌库。',
        symbol: 'yellow', connectionSymbols: ['red', 'green', 'purple', 'blue', 'orange'],
        links: ['oa_04344_grand']
      },
      oa_04344_grand: {
        id: 'oa_04344_grand', cardId: '04064', name: '大礼堂', englishName: 'Grand Chamber',
        clues: 1, shroud: 2, traits: '远古. 遗迹', victory: 1, x: 30, y: 50, revealed: true,
        text: '<b>强制</b> - 当你调查大礼堂且检定成功值不足2时：在结算本次技能检定的其他效果前，将大礼堂的1个线索翻至毁灭面。',
        symbol: 'green', connectionSymbols: ['yellow', 'red', 'purple', 'blue', 'orange'],
        links: ['oa_04344_entry', 'oa_04344_burial', 'oa_04344_secret', 'oa_04344_hall']
      },
      oa_04344_burial: {
        id: 'oa_04344_burial', cardId: '04065', name: '埋骨坑', englishName: 'Burial Pit',
        clues: 1, shroud: 3, traits: '远古. 遗迹', victory: 1, x: 52, y: 25, revealed: true,
        text: '<b>强制</b> - 在你通过成功探索将埋骨坑放入场后：你必须从遭遇牌库顶抽取2张卡牌，或在埋骨坑上放置2个毁灭标记，或任意组合。',
        symbol: 'purple', connectionSymbols: ['yellow', 'red', 'green', 'blue', 'orange'],
        links: ['oa_04344_grand', 'oa_04344_underground']
      },
      oa_04344_secret: {
        id: 'oa_04344_secret', cardId: '04067', name: '密道', englishName: 'Secret Passage',
        clues: 1, shroud: 5, traits: '远古. 遗迹', victory: 1, x: 52, y: 55, revealed: true,
        text: '<b>强制</b> - 在你进入密道后：你必须受到1点伤害和1点恐惧，或在密道上放置1个毁灭标记。检查你的补给品。如果你或密道的任意调查员有绳索，忽略此效果。',
        symbol: 'orange', connectionSymbols: ['yellow', 'red', 'green', 'purple', 'blue'],
        links: ['oa_04344_grand', 'oa_04344_underground']
      },
      oa_04344_underground: {
        id: 'oa_04344_underground', cardId: '04066', name: '地下遗迹', englishName: 'Underground Ruins',
        clues: 1, shroud: 2, traits: '远古. 遗迹', vengeance: 1, x: 52, y: 82, revealed: true,
        text: '当地下遗迹有敌人时，地下遗迹视为位于胜利区（用于计算复仇）。\n<b>强制</b> - 在地下遗迹的敌人离开游戏后：在地下遗迹上放置1个毁灭标记。',
        symbol: 'blue', connectionSymbols: ['yellow', 'red', 'green', 'purple', 'orange'],
        links: ['oa_04344_burial', 'oa_04344_secret', 'oa_04344_chamber']
      },
      oa_04344_hall: {
        id: 'oa_04344_hall', cardId: '04063', name: '古代石厅', englishName: 'Ancient Hall',
        clues: 2, shroud: 3, traits: '远古. 遗迹', x: 72, y: 25, revealed: true,
        text: '<b>强制</b> - 在轮末：将古代石厅的1个线索翻至毁灭面。古代石厅的任意调查员可以花费3资源取消此效果。',
        symbol: 'red', connectionSymbols: ['yellow', 'green', 'purple', 'blue', 'orange'],
        links: ['oa_04344_grand', 'oa_04344_chamber']
      },
      oa_04344_chamber: {
        id: 'oa_04344_chamber', cardId: '04068', name: '时间石室', englishName: 'Chamber of Time',
        clues: 2, shroud: 4, traits: '被遗忘. 遗迹', victory: 2, vengeance: 2, x: 92, y: 52, revealed: true,
        text: '<b>强制</b> - 在时间石室进入场后：将放在一边的《时代遗物》支援附属到时间石室。在时间石室上放置1个毁灭标记。',
        symbol: 'red', connectionSymbols: ['yellow', 'green', 'purple', 'blue', 'orange'],
        links: ['oa_04344_underground', 'oa_04344_hall']
      }
    };
    sc.officialLocationCards = ['04060', '04063', '04064', '04065', '04066', '04067', '04068'];
    sc.how = '《时间倒流》官方流程：入口在场，五处古代遗迹进入探索牌库；第 1 幕团队花 3 线索后把放在一边的时间石室洗入探索牌库；第 2 幕仅时间石室可团队花 2 线索，选择一名在场调查员控制时代遗物并在石室生成伊格；第 3 幕用遗物行动削弱伊格，击败伊格后进入 R1。本场景没有议程。';
  }
  installReal04344();

  function locCard(loc) { return String((loc && (loc.returnToCardId || loc.cardId)) || ''); }
  function hasSupply(state, inv, key) {
    return !!((state.tfaSupplies && state.tfaSupplies[key])
      || (inv && inv.supplies && inv.supplies[key])
      || (state.flags && state.flags['supply_' + key])
      || (state.players || []).some(function (p) { return p.supplies && p.supplies[key]; }));
  }
  function flipLocClue(loc) {
    if (!loc || (Number(loc.clues) || 0) <= 0) return false;
    loc.clues -= 1;
    loc.doom = (Number(loc.doom) || 0) + 1;
    return true;
  }
  function add04344Hook(sc, name, fn) {
    sc.hooks = sc.hooks || {};
    var old = sc.hooks[name];
    sc.hooks[name] = function (state, p) {
      if (old) old(state, p);
      if (state && state.phase !== 'ended') fn(state, p || {});
    };
  }
  function queueChoice(state, id, inv, title, options) {
    if (!inv || state.pendingChoice) return false;
    state.pendingChoice = {
      id: id, inv: inv.id, invName: inv.name, title: title,
      options: options
    };
    return true;
  }
  function syncUndergroundVengeance(state) {
    var loc = Object.keys(state.locations || {}).map(function (k) { return state.locations[k]; })
      .find(function (l) { return l && locCard(l) === '04066' && l.inPlay !== false; });
    if (!loc) return;
    var hasEnemy = (state.enemies || []).some(function (e) { return e.health > 0 && e.location === loc.id; });
    var idx = (state.victoryDisplay || []).findIndex(function (v) { return v.id === '04066' && v.source === 'location'; });
    if (hasEnemy && idx < 0) {
      state.victoryDisplay = state.victoryDisplay || [];
      state.victoryDisplay.push({ id: '04066', name: loc.name, vengeance: 1, victory: 0, source: 'location' });
      state.vengeance = (Number(state.vengeance) || 0) + 1;
    } else if (!hasEnemy && idx >= 0) {
      state.victoryDisplay.splice(idx, 1);
      state.vengeance = Math.max(0, (Number(state.vengeance) || 0) - 1);
    }
  }
  function install04344Effects(sc) {
    sc.locationAbilities = sc.locationAbilities || {};
    sc.locationAbilities.oa_04344_entry = {
      label: '检查补给品：查看探索牌库顶 2 张，弃掉诡计',
      cost: 1,
      can: function (state, inv) {
        return hasSupply(state, inv, 'torches') ? null : '你的补给品里没有火把';
      },
      use: function (state, inv) {
        var deck = state.explorationDeck || [];
        if (!deck.length) return { ok: false, msg: '探索牌库是空的' };
        var looked = deck.splice(0, 2);
        var kept = [];
        var discarded = [];
        looked.forEach(function (entry) {
          if (entry && entry.kind === 'treachery') discarded.push(entry.key);
          else kept.push(entry);
        });
        deck.push.apply(deck, kept);
        for (var i = deck.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
        }
        E.helpers.log(state, '检查补给品：查看探索牌库顶 ' + looked.length + ' 张，弃掉 ' + discarded.length + ' 张诡计');
        return { text: '弃掉 ' + discarded.length + ' 张诡计，其余放回并混洗' };
      }
    };

    add04344Hook(sc, 'investigate', function (state, p) {
      var loc = p.location;
      if (!loc || locCard(loc) !== '04064') return;
      var margin = Number(p.by);
      if (!Number.isFinite(margin)) margin = Number(state.flags && state.flags.lastTestMargin) || 0;
      if (p.success === true && margin >= 2) return;
      if (flipLocClue(loc)) E.helpers.log(state, '大礼堂：检定成功值不足 2，1 个线索翻成毁灭');
    });

    add04344Hook(sc, 'explore', function (state, p) {
      var loc = p.location;
      if (!loc) return;
      if (locCard(loc) === '04065' && p.success === true) {
        queueChoice(state, 'burialPitChoice', p.inv, '埋骨坑：抽遭遇或放毁灭', [
          { key: '0', label: '不放置毁灭，抽取 2 张遭遇牌' },
          { key: '1', label: '放置 1 个毁灭，抽取 1 张遭遇牌' },
          { key: '2', label: '放置 2 个毁灭，不抽遭遇牌' }
        ]);
      }
      if (locCard(loc) === '04067') {
        if (hasSupply(state, p.inv, 'rope')) E.helpers.log(state, '密道：队伍有绳索，忽略入场效果');
        else queueChoice(state, 'secretPassageChoice', p.inv, '密道：受到伤害与恐惧，或放置毁灭', [
          { key: 'damage', label: '受到 1 点伤害和 1 点恐惧' },
          { key: 'doom', label: '在密道上放置 1 个毁灭标记' }
        ]);
      }
      if (locCard(loc) === '04068' && !state.flags.rt04344ChamberEntered) {
        state.flags.rt04344ChamberEntered = true;
        loc.doom = (Number(loc.doom) || 0) + 1;
        state.storyAssets = state.storyAssets || [];
        var relic = state.storyAssets.find(function (a) { return a && a.key === 'tfa04344Relic'; });
        if (relic) {
          relic.location = loc.id;
          relic.attachedTo = 'location';
          relic.controller = null;
        } else {
          state.storyAssets.push({ key: 'tfa04344Relic', name: '时代遗物', location: loc.id, attachedTo: 'location' });
        }
        E.helpers.log(state, '时间石室：附属时代遗物，并放置 1 个毁灭标记');
      }
    });

    add04344Hook(sc, 'enterLocation', function (state, p) {
      var loc = p.location;
      if (!loc) return;
      if (locCard(loc) === '04067') {
        if (hasSupply(state, p.inv, 'rope')) {
          E.helpers.log(state, '密道：队伍有绳索，忽略入场效果');
          return;
        }
        queueChoice(state, 'secretPassageChoice', p.inv, '密道：受到伤害与恐惧，或放置毁灭', [
          { key: 'damage', label: '受到 1 点伤害和 1 点恐惧' },
          { key: 'doom', label: '在密道上放置 1 个毁灭标记' }
        ]);
      }
      if (locCard(loc) === '04068' && !state.flags.rt04344ChamberEntered) {
        state.flags.rt04344ChamberEntered = true;
        loc.doom = (Number(loc.doom) || 0) + 1;
        state.storyAssets = state.storyAssets || [];
        var relic = state.storyAssets.find(function (a) { return a && a.key === 'tfa04344Relic'; });
        if (relic) {
          relic.location = loc.id;
          relic.attachedTo = 'location';
          relic.controller = null;
        } else {
          state.storyAssets.push({ key: 'tfa04344Relic', name: '时代遗物', location: loc.id, attachedTo: 'location' });
        }
        E.helpers.log(state, '时间石室：附属时代遗物，并放置 1 个毁灭标记');
      }
    });

    add04344Hook(sc, 'roundEnd', function (state) {
      var loc = Object.keys(state.locations || {}).map(function (k) { return state.locations[k]; })
        .find(function (l) { return l && locCard(l) === '04063' && l.inPlay !== false; });
      if (!loc || (Number(loc.clues) || 0) <= 0) return;
      var here = (state.players || []).filter(function (p) { return !p.defeated && p.location === loc.id; });
      var pool = here.reduce(function (n, p) { return n + (Number(p.resources) || 0); }, 0);
      if (pool >= 3 && !state.pendingChoice) {
        queueChoice(state, 'ancientHallChoice', state.inv, '古代石厅：花费 3 资源取消翻毁灭？', [
          { key: 'cancel', label: '花费 3 资源取消' },
          { key: 'doom', label: '不花费，翻 1 个线索为毁灭' }
        ]);
      } else if (pool < 3) {
        if (flipLocClue(loc)) E.helpers.log(state, '古代石厅：轮末无人支付 3 资源，1 个线索翻成毁灭');
      }
    });

    add04344Hook(sc, 'enemyDefeated', function (state, p) {
      var loc = state.locations[p.enemy && p.enemy.location];
      if (loc && locCard(loc) === '04066') {
        loc.doom = (Number(loc.doom) || 0) + 1;
        E.helpers.log(state, '地下遗迹：敌人离开游戏，放置 1 个毁灭标记');
      }
      syncUndergroundVengeance(state);
    });
    add04344Hook(sc, 'enemyMoved', function (state) { syncUndergroundVengeance(state); });
    add04344Hook(sc, 'enemySpawned', function (state) { syncUndergroundVengeance(state); });
    add04344Hook(sc, 'roundEnd', function (state) { syncUndergroundVengeance(state); });
    add04344Hook(sc, 'choiceResolved', function (state, p) {
      var inv = (state.players || []).find(function (x) { return String(x.id) === String(p.invId || p.inv); }) || state.inv;
      if (p.id === 'burialPitChoice') {
        var loc = state.locations.oa_04344_burial;
        var n = Math.max(0, Math.min(2, Number(p.choice) || 0));
        if (loc) loc.doom = (Number(loc.doom) || 0) + n;
        for (var i = n; i < 2; i++) {
          if (state.phase === 'ended' || state.pendingChoice) break;
          E.helpers.drawEncounter(state, state.rng || Math.random, inv);
        }
        E.helpers.log(state, '埋骨坑：放置 ' + n + ' 个毁灭，抽取 ' + (2 - n) + ' 张遭遇牌');
      }
      if (p.id === 'secretPassageChoice') {
        var sp = state.locations.oa_04344_secret;
        if (p.choice === 'doom') {
          if (sp) sp.doom = (Number(sp.doom) || 0) + 1;
          E.helpers.log(state, '密道：选择放置 1 个毁灭标记');
        } else {
          E.helpers.takeDamage(state, inv, 1);
          if (state.phase !== 'ended') E.helpers.takeHorror(state, inv, 1);
          E.helpers.log(state, '密道：受到 1 点伤害和 1 点恐惧');
        }
      }
      if (p.id === 'ancientHallChoice') {
        var hall = state.locations.oa_04344_hall;
        if (p.choice === 'cancel') {
          var due = 3;
          (state.players || []).forEach(function (pl) {
            if (!pl.defeated && pl.location === 'oa_04344_hall' && due > 0) {
              var take = Math.min(due, Number(pl.resources) || 0);
              pl.resources -= take; due -= take;
            }
          });
          E.helpers.log(state, '古代石厅：花费 3 资源取消翻毁灭');
        } else if (hall && flipLocClue(hall)) {
          E.helpers.log(state, '古代石厅：不支付资源，1 个线索翻成毁灭');
        }
      }
    });
    add04344Hook(sc, 'gameStart', function (state) { syncUndergroundVengeance(state); });
  }
  install04344Effects(E.SCENARIOS.oa_04344);

  /* 04344《时间倒流》幕、无议程、探索牌库、遗物与伊格。 */
  function install04344Chapter(sc) {
    if (!sc) return;
    var CHAMBER = 'oa_04344_chamber';
    var YIG_KEY = 'tfa04344Yig';
    var RELIC_KEY = 'tfa04344Relic';
    var acts = [
      {
        stage: 1, id: '04345', cardId: '04345', name: '再次进入遗迹',
        label: '第1幕 · 再次进入遗迹', clues: 3, groupClues: true,
        text: '[行动]：<b>探索</b>。抽取探索牌库顶的一张卡牌。如果该卡牌是一个连接地点，将其放置入场，并移动到该地点。',
        advanceText: '将放在一边的时间石室地点洗入探索牌库。将本幕放到胜利区。本幕获得复仇 2。',
        flavor: '尽管在你上次到这儿来后，发生了许多事情，但埃兹特里神庙仍然与你第一次到此探索时别无二致，它在时间的回声之中留存下来，完好无损。你凭借自己的记忆作向导，再一次向遗迹的深处进发。'
      },
      {
        stage: 2, id: '04346', cardId: '04346', name: '留存的石室',
        label: '第2幕 · 留存的石室', clues: 2, groupClues: true, groupAt: CHAMBER,
        text: '[行动]：<b>探索</b>。抽取探索牌库顶的一张卡牌。如果该卡牌是一个连接地点，将其放置入场，并移动到该地点。\n<b>目标</b> - 只有在时间石室的调查员可以共同花费所需数量的线索以推进场景。',
        advanceText: '选择位于时间石室的一位调查员控制时代遗物。查找收藏，找出伊格（失落的时代 #296），将它生成在时间石室。将本幕放到胜利区。本幕获得复仇 2。',
        flavor: '在遗迹群核心地带深处，遗物就在中央石室里静静等候着。'
      },
      {
        stage: 3, id: '04347', cardId: '04347', name: '毁灭之时',
        label: '第3幕 · 毁灭之时', clues: 0, requiresFlag: 'tfa04344YigDefeated',
        requiresText: '伊格被击败后才能推进',
        autoAdvance: { flag: 'tfa04344YigDefeated' },
        resolution: 'R1', resolutionTitle: '结局 1 · 时间倒流',
        resolutionText: '伊格倒下了。你完成了埃兹特里文明未能做到的事。',
        text: '时代遗物获得：“[行动]：检定[意志]或[智力](4)。如果你检定成功，将你所在地点的一位调查员控制的一个线索翻至毁灭标记面，并将它放在你所在地点。然后，对伊格造成3点伤害。”\n<b>目标</b> - 如果伊格被击败，推进场景。',
        advanceText: '<b>(→R1)</b>',
        flavor: '你站在遗物的秘库之中，周围满是阵亡的埃兹特里战士。万蛇之父就站在你面前，他嘶嘶的叫声让你从骨子里开始颤抖。这是埃兹特里文明最后的阵地。现在，只有你能阻挡在这头生物的前方。'
      }
    ];
    sc.act = acts;
    sc.actAll = acts;
    sc.agenda = [];
    sc.agendaAll = [];
    if (E.SCENARIOS.oa_04054 && E.SCENARIOS.oa_04054.encounters) {
      sc.encounters = E.SCENARIOS.oa_04054.encounters.slice();
    }
    sc.noAgenda = true;
    sc.skipMythosDoom = true;
    sc.agendaNoDoom = true;
    sc.winOnFinalAct = false;
    sc.explore = true;
    sc.setup = [{ op: 'inPlay', cards: ['oa_04344_grand', 'oa_04344_burial', 'oa_04344_secret', 'oa_04344_underground', 'oa_04344_hall', CHAMBER], value: false }];
    sc.resolutions = {
      R1: {
        label: '结局 1 · 时间倒流',
        text: '伊格倒下了。你完成了埃兹特里文明未能做到的事。',
        result: 'win',
        flags: { tfa04344YigDefeated: true }
      }
    };

    E.ENEMIES[YIG_KEY] = {
      name: '伊格', englishName: 'Yig', card: '04296', cardId: '04296',
      fight: 4, evade: 4, health: 6, healthBonusPerInvestigator: 6,
      damage: 3, horror: 3, victory: 5, hunter: true, massive: true,
      traits: '古神. 蛇族. 精英',
      text: '猎手。群体。伊格得到每调查员 +6 生命。\n伊格所在地点有其他就绪的[[蛇族]]敌人时，伊格不能受到伤害。\n伊格所在地点的其他[[蛇族]]敌人获得警戒和反击。'
    };

    var TFA_TREACHERY = ['04092', '04093', '04094', '04088', '04089'];
    function shuffleList(list, rng) {
      var r = rng || Math.random;
      for (var i = list.length - 1; i > 0; i--) {
        var j = Math.floor(r() * (i + 1));
        var t = list[i]; list[i] = list[j]; list[j] = t;
      }
      return list;
    }
    function relic(state) {
      state.storyAssets = state.storyAssets || [];
      return state.storyAssets.find(function (a) { return a && a.key === RELIC_KEY; });
    }
    function addActVictory(state, id, name) {
      state.victoryDisplay = state.victoryDisplay || [];
      if (!state.victoryDisplay.some(function (v) { return v && v.id === id && v.source === 'act'; })) {
        state.victoryDisplay.push({ id: id, name: name, vengeance: 2, victory: 0, source: 'act' });
      }
      state.vengeance = (Number(state.vengeance) || 0) + 2;
      E.helpers.log(state, name + ' 放入胜利区，获得复仇 2');
    }
    function addChamber(state) {
      var ch = state.locations[CHAMBER];
      if (!ch || state.flags.rt04344ChamberAdded) return;
      ch.inPlay = false; ch.revealed = false;
      state.explorationDeck = state.explorationDeck || [];
      if (!state.explorationDeck.some(function (x) { return x && x.kind === 'location' && x.id === CHAMBER; })) {
        state.explorationDeck.push({ kind: 'location', id: CHAMBER });
      }
      shuffleList(state.explorationDeck, Math.random);
      state.flags.rt04344ChamberAdded = true;
      E.helpers.log(state, '第 1 幕推进：时间石室洗入探索牌库');
    }
    function assignRelic(state, inv) {
      var sa = relic(state);
      if (!sa || !inv) return;
      sa.controller = inv.id;
      sa.location = inv.location;
      sa.attachedTo = null;
      inv.relic = true;
      state.flags.rt04344RelicTaken = true;
      E.helpers.log(state, inv.name + ' 控制了时代遗物');
    }
    function spawnYig(state) {
      if ((state.enemies || []).some(function (e) { return e && e.cardId === '04296' && e.health > 0; })) return;
      var ch = state.locations[CHAMBER];
      ch.inPlay = true; ch.revealed = true;
      E.helpers.spawnEnemy(state, YIG_KEY, CHAMBER);
      E.helpers.log(state, '伊格在时间石室现身');
    }
    function takeRelicStage(state) {
      var here = (state.players || []).filter(function (p) { return p && !p.defeated && p.location === CHAMBER; });
      if (!here.length) return;
      if (here.length > 1) {
        queueChoice(state, 'rt04344RelicController', state.inv, '时间石室：选择控制时代遗物的调查员',
          here.map(function (p) { return { key: p.id, label: p.name }; }));
      } else {
        assignRelic(state, here[0]);
      }
    }
    function damageYig(state) {
      var yig = (state.enemies || []).find(function (e) { return e && e.cardId === '04296' && e.health > 0; });
      if (yig) E.helpers.damageEnemy(state, yig, 3);
    }

    add04344Hook(sc, 'setup', function (state, p) {
      state.flags = state.flags || {};
      state.explorationDeck = [];
      ['oa_04344_grand', 'oa_04344_burial', 'oa_04344_secret', 'oa_04344_underground', 'oa_04344_hall']
        .forEach(function (id) { state.explorationDeck.push({ kind: 'location', id: id }); });
      TFA_TREACHERY.forEach(function (key) { state.explorationDeck.push({ kind: 'treachery', key: key }); });
      shuffleList(state.explorationDeck, (p && p.rng) || Math.random);
      Object.keys(state.locations || {}).forEach(function (id) {
        if (id !== 'oa_04344_entry') { state.locations[id].inPlay = false; state.locations[id].revealed = false; }
      });
      state.locations.oa_04344_entry.inPlay = true;
      state.tfaSupplies = state.tfaSupplies || { map: false, chalk: false, water: false, rope: false, torch: false, torches: false };
      state.storyAssets = state.storyAssets || [];
      if (!state.storyAssets.some(function (a) { return a && a.key === RELIC_KEY; })) {
        state.storyAssets.push({ key: RELIC_KEY, name: '时代遗物', englishName: 'Relic of Ages', location: 'setAside', attachedTo: 'setAside' });
      }
    });

    add04344Hook(sc, 'actAdvanced', function (state, p) {
      if (!p || !p.stage) return;
      if (p.stage === 2) {
        addChamber(state);
        addActVictory(state, '04345', '再次进入遗迹');
      } else if (p.stage === 3) {
        takeRelicStage(state);
        spawnYig(state);
        addActVictory(state, '04346', '留存的石室');
      }
    });

    add04344Hook(sc, 'choiceResolved', function (state, p) {
      if (!p) return;
      var inv = (state.players || []).find(function (x) { return x && String(x.id) === String(p.inv); }) || state.inv;
      if (p.id === 'rt04344RelicController') {
        var chosen = (state.players || []).find(function (x) { return x && String(x.id) === String(p.choice); });
        assignRelic(state, chosen || inv);
      } else if (p.id === 'rt04344RelicStat') {
        var stat = p.choice === 'int' ? 'int' : 'will';
        E.helpers.runTestThen(state, stat, 4, Math.random, { inv: inv }, function (success) {
          if (success) {
            var owners = (state.players || []).filter(function (x) {
              return x && !x.defeated && x.location === inv.location && (Number(x.clues) || 0) > 0;
            });
            if (owners.length > 1) {
              queueChoice(state, 'rt04344RelicClueOwner', inv, '时代遗物：选择翻至毁灭面的线索',
                owners.map(function (x) { return { key: x.id, label: x.name + '（线索 ' + (Number(x.clues) || 0) + '）' }; }));
            } else if (owners.length === 1) {
              owners[0].clues -= 1;
              var loc = state.locations[inv.location];
              if (loc) loc.doom = (Number(loc.doom) || 0) + 1;
              E.helpers.log(state, '时代遗物：1 个线索翻至毁灭面，放在 ' + (loc ? loc.name : inv.location));
              damageYig(state);
            } else {
              E.helpers.log(state, '时代遗物：本地没有可翻的线索');
              damageYig(state);
            }
            return { text: '时代遗物检定成功' };
          }
          return { text: '时代遗物检定失败' };
        });
      } else if (p.id === 'rt04344RelicClueOwner') {
        var owner = (state.players || []).find(function (x) { return x && String(x.id) === String(p.choice); });
        if (owner && (Number(owner.clues) || 0) > 0) {
          owner.clues -= 1;
          var at = state.locations[owner.location];
          if (at) at.doom = (Number(at.doom) || 0) + 1;
          E.helpers.log(state, '时代遗物：' + owner.name + ' 的 1 个线索翻至毁灭面');
        }
        damageYig(state);
      }
    });

    add04344Hook(sc, 'enemyDefeated', function (state, p) {
      var e = p && p.enemy;
      if (!e || e.cardId !== '04296') return;
      state.flags.tfa04344YigDefeated = true;
      E.helpers.log(state, '伊格被击败：第 3 幕目标达成');
      E.helpers.checkAct(state);
    });

    sc.storyAbilityFor = function (state, sa, inv) {
      if (!sa || sa.key !== RELIC_KEY || !inv || state.act.stage !== 3) return null;
      if (sa.controller && String(sa.controller) !== String(inv.id)) return null;
      return {
        label: '时代遗物：检定意志或智力(4)，翻线索并对伊格造成 3 伤害',
        cost: 1,
        can: function (sandbox, who) {
          if (state.act.stage !== 3) return '第 3 幕才能使用';
          if (sa.controller && String(sa.controller) !== String(who.id)) return '你没有控制时代遗物';
          return null;
        },
        use: function (sandbox, who) {
          queueChoice(state, 'rt04344RelicStat', who, '时代遗物：选择检定能力', [
            { key: 'will', label: '检定意志(4)' },
            { key: 'int', label: '检定智力(4)' }
          ]);
          return { text: '选择意志或智力检定' };
        }
      };
    };
    sc.fidelity = 'manual';
  }
  install04344Chapter(E.SCENARIOS.oa_04344);

  function mergeReturnLocations(base, ret, key, forceAdd) {
    var locs = {};
    Object.keys(base.locations || {}).forEach(function (id) {
      locs[id] = cloneLocation(base.locations[id]);
    });
    var baseByName = {};
    Object.keys(locs).forEach(function (id) {
      var name = locs[id].name;
      if (name && !baseByName[name]) baseByName[name] = id;
    });
    var usedBase = {};
    var replaced = [];
    var added = [];
    var idMap = {};
    if (!forceAdd) {
      Object.keys(ret.locations || {}).forEach(function (id) {
        if (PLACEHOLDER_NAMES[ret.locations[id].name]) return;
        var same = baseByName[ret.locations[id].name];
        if (same && !usedBase[same]) {
          var target = locs[same];
          var src = ret.locations[id];
          var cardCode = String(src.cardId || id).split('_').pop();
          target.cardId = cardCode;
          target.name = src.name;
          target.text = src.text || target.text;
          target.shroud = src.shroud != null ? src.shroud : target.shroud;
          target.clues = src.clues != null ? src.clues : target.clues;
          target.traits = src.traits || target.traits;
          if (Number.isFinite(Number(src.x))) target.x = Number(src.x);
          if (Number.isFinite(Number(src.y))) target.y = Number(src.y);
          target.returnToCardId = cardCode;
          usedBase[same] = true;
          replaced.push({ id: same, cardId: cardCode, name: src.name });
          return;
        }
        idMap[id] = key + '_rt_' + id;
      });
    } else {
      Object.keys(ret.locations || {}).forEach(function (id) {
        if (PLACEHOLDER_NAMES[ret.locations[id].name]) return;
        idMap[id] = key + '_rt_' + id;
      });
    }
    Object.keys(ret.locations || {}).forEach(function (id) {
      if (!idMap[id]) return;
      var loc = cloneLocation(ret.locations[id]);
      loc.id = idMap[id];
      loc.cardId = String(ret.locations[id].cardId || id).split('_').pop();
      loc.returnToCardId = String(id).split('_').pop();
      loc.x = ret.locations[id].x;
      loc.y = ret.locations[id].y;
      loc.revealed = ret.locations[id].revealed !== false;
      loc.inPlay = true;
      loc.links = [];
      locs[loc.id] = loc;
      added.push(loc.id);
    });
    added.forEach(function (newId) {
      var original = newId.slice((key + '_rt_').length);
      var loc = locs[newId];
      (ret.locations[original].links || []).forEach(function (to) {
        if (idMap[to]) linkBoth(locs, newId, idMap[to]);
        else if (locs[to]) linkBoth(locs, newId, to);
      });
      var anchor = baseByName[loc.name] || base.start;
      if (anchor && locs[anchor]) linkBoth(locs, newId, anchor);
    });
    base.locations = locs;
    base.returnToReplacedLocations = replaced;
    return added;
  }

  /* 51020 重返博物馆之夜：官方设置是在原 5 张普通展厅上加入 2 张新展厅，
   * 把“展厅(禁止入内)”放在一边，再从 7 张中随机移除 2 张，最后用剩余 5 张建展厅牌库。 */
  function install51020ReturnSetup(sc) {
    var hallCards = ['02132', '02133', '02134', '02135', '02136', '51021', '51022'];
    var ids = [];
    Object.keys(sc.locations || {}).forEach(function (id) {
      var card = locCard(sc.locations[id]);
      if (hallCards.indexOf(card) >= 0 && ids.indexOf(id) < 0) ids.push(id);
    });
    ids.forEach(function (id) {
      sc.locations[id].inPlay = false;
      sc.locations[id].revealed = false;
    });
    sc.setup = [
      { op: 'variant', cards: ['02128', '02129'], pick: 1 },
      { op: 'variant', cards: ['02130', '02131'], pick: 1 },
      { op: 'inPlay', cards: ids.concat(['02137']), value: false },
      { op: 'locationDeck', cards: ids, barrier: '02137', top: 3, randomRemove: 2 },
      { op: 'setAside', cards: ['02141', '02142', '02144'] }
    ];
    sc.how = '重返版官方设置：原 5 张展厅 + 2 张新展厅洗混，展厅(禁止入内)放在一边，随机移除 2 张展厅，剩余 5 张组成展厅牌库；'
      + '大厅仍以每人 1 线索翻开牌库顶；调查展厅失败按各卡面结算（51021 受 1 伤害，51022 可 2 行动取 2 线索并召出追猎恐魔）。';
    var oldAgenda = sc.hooks && sc.hooks.agendaAdvanced;
    sc.hooks.agendaAdvanced = function (state, p) {
      if (oldAgenda) oldAgenda(state, p);
      if (!state || !p || (p.from !== 1 && p.from !== 2)) return;
      var next = sc.agenda && sc.agenda[p.from];
      if (!next || !next.onAdvance || !next.onAdvance.length) return;
      E.runOps(state, state.inv || (state.players && state.players[0]), next.onAdvance, { source: 'oa_51020-agenda-forced' });
      H.log(state, '重返博物馆之夜：下一张议程的强制能力提前触发。');
    };

    /* 51024 虚空之夜：在暗影之子上放 1 个资源（暗影之子不在场也照放）。 */
    E.registerEncounterEffect('rt51024', function (state) {
      var res = H.shadowSpawned(state, 1);
      H.log(state, '虚空之夜：暗影之子上的资源增加到 ' + res + '。');
    });
    /* 51023 黑暗指令：附属在追猎恐魔上，即使它不在场；攻击时额外 1 伤 1 恐惧、治愈 2 伤并弃掉本卡。 */
    E.registerEncounterEffect('rt51023', function (state) {
      state.flags = state.flags || {};
      var horror = (state.enemies || []).filter(function (e) { return e && e.name === '追猎恐魔' && e.health > 0; })[0];
      if (horror) {
        state.flags.rt51023EnemyId = horror.id;
        H.log(state, '黑暗指令：附属到追猎恐魔上。');
      } else {
        state.flags.rt51023Pending = true;
        H.log(state, '黑暗指令：追猎恐魔不在场，卡牌暂附在放一边的追猎恐魔上。');
      }
    });
    var oldSpawn20 = sc.hooks && sc.hooks.enemySpawned;
    sc.hooks.enemySpawned = function (state, p) {
      if (oldSpawn20) oldSpawn20(state, p);
      var e = p && p.enemy;
      if (!e || e.name !== '追猎恐魔') return;
      if (state.flags && state.flags.rt51023Pending) {
        state.flags.rt51023Pending = false;
        state.flags.rt51023EnemyId = e.id;
        H.log(state, '黑暗指令随追猎恐魔入场，附属到它身上。');
      }
    };
    var oldAttacked20 = sc.hooks && sc.hooks.enemyAttacked;
    sc.hooks.enemyAttacked = function (state, p) {
      if (oldAttacked20) oldAttacked20(state, p);
      var e = p && p.enemy;
      if (!e || e.name !== '追猎恐魔' || !state.flags || !state.flags.rt51023EnemyId) return;
      if (String(state.flags.rt51023EnemyId) !== String(e.id)) return;
      var target = p.target || (state.players || []).filter(function (x) { return String(x.id) === String((e.engagedWith || [])[0]); })[0];
      if (!target) return;
      H.takeDamage(state, target, 1);
      H.takeHorror(state, target, 1);
      e.health = Math.min(Number(e.maxHealth) || e.health, (Number(e.health) || 0) + 2);
      state.flags.rt51023EnemyId = null;
      H.log(state, '黑暗指令：' + target.name + ' 额外受到 1 伤 1 恐惧，追猎恐魔治愈 2 点伤害，黑暗指令被弃掉。');
    };
    sc.encounters = (sc.encounters || []).filter(function (e) {
      var id = String(e && (e.id || e.key) || '');
      return id !== '51023' && id !== '51024';
    }).concat([
      { key: 'rt51023', id: '51023', name: '黑暗指令', effect: 'rt51023', text: '显现 - 附属到追猎恐魔上，即使它不在场。强制 - 追猎恐魔攻击调查员时：该调查员额外受 1 伤 1 恐惧；追猎恐魔治愈 2 点伤害；弃掉黑暗指令。' },
      { key: 'rt51023', id: '51023', name: '黑暗指令', effect: 'rt51023', text: '显现 - 附属到追猎恐魔上，即使它不在场。强制 - 追猎恐魔攻击调查员时：该调查员额外受 1 伤 1 恐惧；追猎恐魔治愈 2 点伤害；弃掉黑暗指令。' },
      { key: 'rt51024', id: '51024', name: '虚空之夜', effect: 'rt51024', text: '显现 - 在暗影之子上放 1 个资源，即使它不在场。' },
      { key: 'rt51024', id: '51024', name: '虚空之夜', effect: 'rt51024', text: '显现 - 在暗影之子上放 1 个资源，即使它不在场。' }
    ]);
  }

  /* 51025 重返疯狂列车：官方设置替换议程、10 车厢抽 6、4 车头抽 1，
   * 51028/51029/51030 作为独立地点，51031 火车机修工与 51026b 列车主宰另行接入。 */
  function install51025ReturnSetup(sc) {
    function idsFor(cards) {
      var out = [];
      Object.keys(sc.locations || {}).forEach(function (id) {
        var card = locCard(sc.locations[id]);
        if (cards.indexOf(card) >= 0 && out.indexOf(id) < 0) out.push(id);
      });
      return out;
    }
    var carIds = idsFor(['02167', '02168', '02169', '02170', '02171', '02172', '02173', '02174', '51029', '51030']);
    var engineIds = idsFor(['02175', '02176', '02177', '51028']);
    sc.agenda = [
      { id: '51026', name: '烟雾缭绕', label: '0a · 烟雾缭绕', doom: 2 },
      { id: '51027', name: '现实的裂口(版本二)', label: '1a · 现实的裂口(版本二)', doom: 2, onAdvance: [{ removeLeftmost: { count: 1 } }] }
    ].concat((sc.agenda || []).filter(function (a) { return a.id !== '02160'; }));
    sc.encounters = (sc.encounters || []).filter(function (e) {
      return !String((e && e.key) || '').startsWith('oa_g_51025');
    });
    if (!sc.encounters.some(function (e) { return e.name === '列车主宰'; })) {
      sc.encounters.push({ id: '51026b', name: '列车主宰', traits: '怪物. 精英', spawnAt: 'leftmost', ops: [{ spawnLeftmost: 'theConductor' }] });
    }
    sc.how = '重返版官方设置：议程 0a 换成 51026 烟雾缭绕（毁灭 2）、1a 换成 51027 现实的裂口(版本二)；'
      + '10 节车厢洗混抽 6 节，4 个车头随机抽 1 节，从左到右排成一列；'
      + '51029/51030 作为新的车厢地点、51028 作为新的车头地点参与随机；'
      + '51031 火车机修工放在一边，进入其所在地点后可花 1 行动谈判（意志/智力 4），成功取得控制或发现 1 线索；'
      + '51026b 列车主宰从最左车厢生成，猎手、庞大；被击败时附属到当前密谋，推进后再次生成；所在地点离场时向右移动一节而不是弃掉。';
    sc.enemies = Object.assign({}, sc.enemies || {});
    sc.enemies.theConductor = {
      card: '51026b', name: '列车主宰', fight: 3, health: 4, evade: 3,
      damage: 2, horror: 1, hunter: true, massive: true, elite: true,
      spawnAt: 'leftmost', wouldBeDefeated: true, afterDefeat: '依附当前密谋',
      traits: '怪物. 精英', moveRightWhenLocationLeaves: true
    };
    if (E.registerContent) E.registerContent({ enemies: { theConductor: sc.enemies.theConductor } });
    sc.storyAbilityFor = function (state, sa, inv) {
      if (!sa || String(sa.code) !== '51031') return null;
      if (sa.location !== inv.location) return null;
      if (sa.exhausted) return { label: '火车机修工已横置', cost: 0, can: function () { return '火车机修工已横置'; } };
      return {
        label: sa.controller ? '谈判：发现 1 线索' : '谈判：取得火车机修工',
        cost: 1,
        can: function () { return (inv.actions || 0) >= 1 ? null : '行动点不够'; },
        use: function (state2, inv2, sa2) {
          if (state2.pendingChoice) return { ok: false, msg: '请先完成当前选择' };
          state2.pendingChoice = {
            id: 'rt51031Stat', kind: 'rt51031Stat', inv: inv2.id, invName: inv2.name,
            title: '火车机修工：选择谈判检定技能',
            options: [{ key: 'will', label: '意志(4)' }, { key: 'int', label: '智力(4)' }],
            data: { key: sa2.key }
          };
          return { text: '选择意志或智力进行谈判（难度 4）' };
        }
      };
    };
    var oldChoice51031 = sc.hooks && sc.hooks.choiceResolved;
    sc.hooks.choiceResolved = function (state, p) {
      if (oldChoice51031) oldChoice51031(state, p);
      if (!p || p.id !== 'rt51031Stat') return;
      var inv2 = (state.players || []).find(function (x) { return x.id === p.inv; }) || state.inv;
      var sa2 = (state.storyAssets || []).find(function (a) { return a && a.key === (p.data && p.data.key || 'rt51031'); });
      if (!inv2 || !sa2) return;
      var stat = p.choice === 'int' ? 'int' : 'will';
      H.runTestThen(state, stat, 4, Math.random, { inv: inv2 }, function (ok) {
        if (!ok) { H.log(state, '谈判失败，火车机修工仍留在车头。'); return; }
        if (!sa2.controller) {
          sa2.controller = inv2.id;
          sa2.location = inv2.location;
          H.log(state, inv2.name + ' 取得了火车机修工的控制权。');
        } else {
          H.gainClues(state, inv2, 1, state.locations[inv2.location]);
          H.log(state, '火车机修工协助发现 1 个线索。');
        }
      });
    };
    sc.hooks.setup = function (state) {
      var cars = carIds.slice();
      for (var i = cars.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = cars[i]; cars[i] = cars[j]; cars[j] = t;
      }
      var selected = cars.slice(0, 6);
      var engine = engineIds[Math.floor(Math.random() * engineIds.length)] || engineIds[0];
      var order = selected.concat([engine]).filter(function (id) { return state.locations[id]; });
      Object.keys(state.locations || {}).forEach(function (id) { state.locations[id].inPlay = false; state.locations[id].revealed = false; });
      order.forEach(function (id, i2) {
        var L = state.locations[id];
        L.inPlay = true;
        L.clearLeft = true;
        L.links = [order[i2 - 1], order[i2 + 1]].filter(Boolean);
        L.x = [15, 50, 85][i2 % 3];
        L.y = 14 + Math.floor(i2 / 3) * 22;
      });
      state.trainOrder = order;
      (state.players || []).forEach(function (p) { if (!p.defeated) p.location = order[0]; });
      if (state.locations[order[0]]) state.locations[order[0]].revealed = true;
      state.storyAssets = state.storyAssets || [];
      if (!state.storyAssets.some(function (a) { return a.key === 'rt51031'; })) {
        state.storyAssets.push({
          key: 'rt51031', code: '51031', name: '火车机修工', location: null,
          controller: null, exhausted: false, setAside: true,
          health: 2, maxHealth: 2, sanity: 2, maxSanity: 2
        });
      }
    };
    var oldDefeat = sc.hooks.enemyDefeated;
    sc.hooks.enemyDefeated = function (state, p) {
      if (oldDefeat) oldDefeat(state, p);
      var e = p && p.enemy;
      if (!e || e.name !== '列车主宰') return;
      state.flags = state.flags || {};
      state.flags.conductorAttached = true;
      state.enemies = (state.enemies || []).filter(function (x) { return x !== e; });
      H.log(state, '列车主宰被击败：附属到当前议程，推进后再次出现。');
    };
    var oldAgenda51025 = sc.hooks.agendaAdvanced;
    sc.hooks.agendaAdvanced = function (state, p) {
      if (oldAgenda51025) oldAgenda51025(state, p);
      if (!state.flags || !state.flags.conductorAttached) return;
      state.flags.conductorAttached = false;
      E.runOps(state, state.inv, [{ spawnLeftmost: 'theConductor' }], { source: '51025-conductor-return' });
      H.log(state, '议程推进：列车主宰再次从最左边车厢出现。');
    };
    var oldLeft = sc.hooks.storyAssetLeftPlay;
    sc.hooks.storyAssetLeftPlay = function (state, p) {
      if (oldLeft) oldLeft(state, p);
      var sa = p && p.asset;
      if (!sa || String(sa.code) !== '51031') return;
      sa.controller = null;
      sa.exhausted = true;
      sa.health = sa.maxHealth;
      sa.sanity = sa.maxSanity;
      state.storyAssets = state.storyAssets || [];
      if (!state.storyAssets.some(function (a) { return a.key === sa.key; })) state.storyAssets.push(sa);
      H.log(state, '火车机修工将被弃掉：改为治愈、失去控制并横置。');
    };
  }

  /* 51052 内奥米·欧巴尼恩：+1 智力/战斗；所在地点调查员的智力或战斗检定揭示非自动失败标记时横置取消并重抽。 */
  function installNaomiAsset(sc) {
    if (E.CARDS && E.CARDS['51052']) {
      E.CARDS['51052'].intellect = 1;
      E.CARDS['51052'].int = 1;
      E.CARDS['51052'].combat = 1;
    }
    var oldOptions = sc.testTokenOptions;
    var oldChoice = sc.testTokenChoice;
    function naomiOwner(state, inv) {
      if (!state || !inv || (state.testFlow && state.testFlow.statKey !== 'int' && state.testFlow.statKey !== 'combat')) return null;
      return H.livingPlayers(state).find(function (p) {
        return String(p.location) === String(inv.location)
          && (p.assetInstances || []).some(function (a) { return String(a && a.id) === '51052' && !a.exhausted; });
      }) || null;
    }
    sc.testTokenOptions = function (state, flow, inv) {
      var out = oldOptions ? (oldOptions(state, flow, inv) || []) : [];
      if (!flow || flow.token === 'auto' || flow.token === 'none') return out;
      if (flow.statKey !== 'int' && flow.statKey !== 'combat') return out;
      if (naomiOwner(state, inv)) out.push({ key: 'scn:naomi', label: '内奥米·欧巴尼恩：取消并重抽（横置）' });
      return out;
    };
    sc.testTokenChoice = function (state, flow, inv, choice) {
      if (oldChoice) oldChoice(state, flow, inv, choice);
      if (choice !== 'scn:naomi' || !flow) return;
      var owner = naomiOwner(state, inv);
      if (!owner) return;
      var inst = (owner.assetInstances || []).find(function (a) { return String(a && a.id) === '51052'; });
      if (!inst) return;
      inst.exhausted = true;
      var canceled = flow.token;
      flow.canceledToken = canceled;
      var next = H.pickToken(state, flow.rng || Math.random);
      while (next === canceled) next = H.pickToken(state, flow.rng || Math.random);
      flow.token = next;
      flow.mod = H.tokenSkillMod(state, next, inv);
      flow.tokenSymbol = H.tokenSymbol(next);
      if (flow.scNow && typeof flow.scNow.tokenModifier === 'function') {
        flow.mod += Number(flow.scNow.tokenModifier(state, next, inv, flow.statKey, flow.atNow)) || 0;
      }
      if (flow.opts && flow.opts.doubleNegativeToken && flow.mod < 0 && next !== 'auto') flow.mod *= 2;
      H.log(state, '内奥米·欧巴尼恩横置：取消 ' + H.tokenText(canceled) + '，重抽为 ' + H.tokenText(next) + '。');
    };
  }

  /* 51047 重返毁灭之地：官方设置把 51050 加入分岔路池、51051 加入迷幻小路池；
   * 每种地点在常规设置基础上再多移除 1 张，最终各保留 3 张放在一边。 */
  function install51047ReturnSetup(sc) {
    var BRANCH = ['02285', '02286', '02287', '02288', '51050'];
    var PATH = ['02289', '02290', '02291', '02292', '51051'];
    function idsFor(cards) {
      var out = [];
      Object.keys(sc.locations || {}).forEach(function (id) {
        var card = locCard(sc.locations[id]);
        if (cards.indexOf(card) >= 0 && out.indexOf(id) < 0) out.push(id);
      });
      return out;
    }
    function removeRandom(state, ids, count) {
      // 基础设置可能已经移除过其中一张；只从仍在场的地点里抽，保证两类最终各保留 3 张。
      var pool = ids.filter(function (id) { return !!state.locations[id]; });
      var remove = Math.max(0, pool.length - 3);
      if (remove > count) remove = count;
      for (var i = 0; i < remove && pool.length; i++) {
        var idx = Math.floor(Math.random() * pool.length);
        var id = pool.splice(idx, 1)[0];
        var loc = state.locations[id];
        if (!loc) continue;
        var cardId = String(loc.cardId || id);
        delete state.locations[id];
        state.storyAssets = (state.storyAssets || []).filter(function (a) {
          return a && a.key !== id && String(a.code || '') !== cardId
            && String(a.key || '').indexOf(cardId) < 0 && a.name !== loc.name;
        });
        Object.keys(state.locations || {}).forEach(function (bid) {
          var l = state.locations[bid];
          l.links = (l.links || []).filter(function (x) { return x !== id; });
        });
      }
    }
    sc.setup = (sc.setup || []).slice();
    sc.setup.push({ op: 'setAside', cards: ['51050', '51051'] });
    sc.setup.push({ op: 'inPlay', cards: ['51050', '51051'], value: false });
    ['02282', '02283'].forEach(function (id) {
      if (sc.locations[id]) delete sc.locations[id].ability;
      if (sc.locationAbilities) delete sc.locationAbilities[id];
    });
    var oldSetup = sc.hooks && sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (oldSetup) oldSetup(state, payload);
      ['51050', '51051'].forEach(function (cardId) {
        var id = idsFor([cardId])[0];
        if (!id || !state.locations[id]) return;
        state.locations[id].inPlay = false;
        state.locations[id].revealed = false;
        state.storyAssets = state.storyAssets || [];
        if (!state.storyAssets.some(function (a) { return a && a.key === id; })) {
          state.storyAssets.push({ key: id, name: state.locations[id].name, location: 'setAside' });
        }
      });
      var branchIds = idsFor(BRANCH);
      var pathIds = idsFor(PATH);
      removeRandom(state, branchIds, 2);
      removeRandom(state, pathIds, 2);
      var naomi = (state.storyAssets || []).find(function (a) { return a && String(a.code) === '51052'; });
      if (!naomi) {
        state.storyAssets = state.storyAssets || [];
        state.storyAssets.push({
          key: 'rt51047naomi', code: '51052', name: '内奥米·欧巴尼恩',
          location: null, setAside: true, controller: null
        });
      }
      var lead = state.inv || (state.players || [])[0];
      var part1Clues = (state.players || []).length >= 3 ? 2 : 1;
      if (lead && state.flags && state.flags.naomiBack && !state.pendingChoice) {
        state.pendingChoice = {
          id: 'rt51047-naomi-join', inv: lead.id, invName: lead.name,
          title: '内奥米罩着你',
          text: '队长可选择一位调查员，把放在一边的内奥米·欧巴尼恩加入其牌组（不计入牌组张数）。若如此做，队长不获得第 1 部分从线索池获得的 ' + part1Clues + ' 个线索。',
          options: (state.players || []).map(function (p) {
            return { key: 'join:' + p.id, label: '加入 ' + p.name + ' 的牌组（放弃 ' + part1Clues + ' 线索）' };
          }).concat([{ key: 'skip', label: '不加入（队长获得 ' + part1Clues + ' 线索）' }]),
          data: { step: 'naomiJoin', part1Clues: part1Clues }
        };
      } else if (lead && state.flags && state.flags.naomiBack) {
        lead.clues = (Number(lead.clues) || 0) + part1Clues;
        H.log(state, '第 1 部分：队长 ' + lead.name + ' 从线索池获得 ' + part1Clues + ' 个线索。');
      }
    };
    installNaomiAsset(sc);
    var oldChoice51047 = sc.hooks && sc.hooks.choiceResolved;
    sc.hooks.choiceResolved = function (state, p) {
      if (oldChoice51047) oldChoice51047(state, p);
      if (!p || p.id !== 'rt51047-naomi-join') return;
      var who = (state.players || []).find(function (x) { return 'join:' + x.id === p.choice; });
      var naomi = (state.storyAssets || []).find(function (a) { return a && String(a.code) === '51052'; });
      if (!who) {
        var lead = state.inv || (state.players || [])[0];
        var part1Clues = Number(p.data && p.data.part1Clues) || ((state.players || []).length >= 3 ? 2 : 1);
        if (lead) {
          lead.clues = (Number(lead.clues) || 0) + part1Clues;
          H.log(state, '内奥米继续放在一边；队长 ' + lead.name + ' 从线索池获得第 1 部分的 ' + part1Clues + ' 个线索。');
        }
        return;
      }
      if (naomi) state.storyAssets = state.storyAssets.filter(function (a) { return a !== naomi; });
      who.deck = who.deck || [];
      var at = Math.floor(Math.random() * (who.deck.length + 1));
      who.deck.splice(at, 0, '51052');
      H.log(state, '内奥米·欧巴尼恩加入 ' + who.name + ' 的牌组，不计入牌组张数；队长放弃第 1 部分的线索。');
    };
    var oldEnter51047 = sc.hooks && sc.hooks.enterLocation;
    sc.hooks.enterLocation = function (state, p) {
      if (oldEnter51047) oldEnter51047(state, p);
      var inv = p && p.inv, loc = p && p.location;
      if (!inv || !loc) return;
      var card = locCard(loc);
      if (card === '51050' && !state.flags.rt51050) {
        state.flags.rt51050 = true;
        var acts = Math.max(0, Number(inv.actionsUsedTurn) || 0);
        var pay = Math.min(Number(inv.resources) || 0, acts * 2);
        inv.resources = (Number(inv.resources) || 0) - pay;
        H.log(state, '废弃营地揭示：本轮已执行 ' + acts + ' 个行动，失去 ' + pay + ' 资源');
      }
      if (card === '51051' && !state.flags.rt51051) {
        state.flags.rt51051 = true;
        if ((Number(inv.actions) || 0) >= 2) {
          H.addDoom(state, 1);
          H.log(state, '无底湖泊揭示：剩余至少 2 个行动，当前密谋放置 1 个毁灭标记');
        } else {
          H.log(state, '无底湖泊揭示：剩余行动不足 2 个，不放置毁灭标记');
        }
      }
    };
    sc.how = '重返版官方设置：用 51048/51049 替换原山脚/上山道路；51050 加入分岔路池、51051 加入迷幻小路池；'
      + '每种地点在常规设置基础上再多移除 1 张（随机移除 2 张），最终各保留 3 张放在一边；内奥米·欧巴尼恩放在一边。';

    var footIds51047 = idsFor(['51048']);
    if (footIds51047.length && sc.locations[footIds51047[0]]) {
      sc.locations[footIds51047[0]].retreatAbility = true;
    }
    var oldLAF51047 = sc.locationAbilitiesFor;
    sc.locationAbilitiesFor = function (state, loc) {
      var out = (typeof oldLAF51047 === 'function') ? (oldLAF51047(state, loc) || []) : [];
      if (loc && locCard(loc) === '51048') {
        out = out.concat([{
          label: '行动：撤退（“叫我来可不是干这个的！”）', cost: 1,
          use: function (st, inv) {
            inv.resigned = true;
            H.log(st, inv.name + ' 从山脚撤退。');
            return { text: '你离开了哨兵山。' };
          }
        }]);
      }
      return out;
    };

    sc.encounters = (sc.encounters || []).map(function (e) {
      if (e && String(e.id) === '02096') e.surgeIf = 'noAlien';
      return e;
    });
    if (sc.enemies && sc.enemies.keyCultist) sc.enemies.keyCultist.moveTowardPeak = true;
    if (sc.enemies && sc.enemies.shoggoth) sc.enemies.shoggoth.attackLethal = true;
  }

  /* 51041 重返无人知晓：4 张新的犹格·索托斯之子替换原版，并在每次放置时随机选择。 */
  function install51041ReturnSetup(sc) {
    var variants = [
      { card: '51042', fight: 5, evade: 4, health: 1, per: 1, damage: 2, horror: 1, massive: true, doubleMove: true },
      { card: '51043', fight: 6, evade: 2, health: 2, per: 2, damage: 1, horror: 2, massive: true },
      { card: '51044', fight: 7, evade: 3, health: 1, per: 1, damage: 2, horror: 1, massive: true, retaliate: true },
      { card: '51045', fight: 6, evade: 3, health: 1, per: 1, damage: 1, horror: 2, massive: true, enterTest: true }
    ];
    E.registerContent({ enemies: {
      e51042: { name: '犹格·索托斯之子', cardId: '51042', massive: true, fight: 5, evade: 4, health: 1, damage: 2, horror: 1, traits: '异形. 精英', text: '庞大。生命 +1/人；仅深奥的咒文可伤害或攻击；每轮首次移动后未交战则再次随机移动。' },
      e51043: { name: '犹格·索托斯之子', cardId: '51043', massive: true, fight: 6, evade: 2, health: 2, damage: 1, horror: 2, traits: '异形. 精英', text: '庞大。生命 +2/人；仅深奥的咒文可伤害或攻击。' },
      e51044: { name: '犹格·索托斯之子', cardId: '51044', massive: true, retaliate: true, fight: 7, evade: 3, health: 1, damage: 2, horror: 1, traits: '异形. 精英', text: '庞大。反击。生命 +1/人；仅深奥的咒文可伤害或攻击。' },
      e51045: { name: '犹格·索托斯之子', cardId: '51045', massive: true, fight: 6, evade: 3, health: 1, damage: 1, horror: 2, traits: '异形. 精英', text: '庞大。生命 +1/人；仅深奥的咒文可伤害或攻击。进入其地点或它进入你地点时意志(3)失败受 1 恐惧。' }
    } });
    sc.encounters = (sc.encounters || []).filter(function (e) {
      return !String((e && e.key) || '').startsWith('oa_g_51041');
    });
    (sc.encounters || []).forEach(function (e) {
      if (!e || e.name !== '不可察觉的生物') return;
      delete e.test;
      e.surge = true;
      e.ops = [{ attachImperceptible: true }];
    });
    var oldSpawn = sc.hooks && sc.hooks.enemySpawned;
    sc.hooks.enemySpawned = function (state, p) {
      if (oldSpawn) oldSpawn(state, p);
      var e = p && p.enemy;
      if (!e || e.name !== '犹格·索托斯之子' || e.broodVariant) return;
      if (!state._51041BroodPool) {
        state._51041BroodPool = variants.map(function (v) { return v.card; });
        for (var i = state._51041BroodPool.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var t = state._51041BroodPool[i];
          state._51041BroodPool[i] = state._51041BroodPool[j];
          state._51041BroodPool[j] = t;
        }
      }
      var pool = state._51041BroodPool;
      var card = '';
      if (pool.length) {
        card = pool.shift();
      } else {
        var recent = state._51041BroodRecent || [];
        var candidates = variants.filter(function (v) { return recent.indexOf(v.card) < 0; });
        var pickFrom = candidates.length ? candidates : variants;
        card = pickFrom[Math.floor(Math.random() * pickFrom.length)].card;
      }
      state._51041BroodRecent = (state._51041BroodRecent || []).concat(card).slice(-3);
      var v = layoutVariant(card);
      var n = Math.max(1, (state.players || []).length);
      e.cardId = v.card;
      e.fight = v.fight;
      e.evade = v.evade;
      e.damage = v.damage;
      e.horror = v.horror;
      e.maxHealth = v.health + v.per * n;
      e.health = e.maxHealth;
      e.healthBonusPerInvestigator = v.per;
      e.retaliate = !!v.retaliate;
      e.massive = !!v.massive;
      e.broodVariant = v.card;
      H.log(state, '犹格·索托斯之子使用重返版本 ' + v.card + '（' + e.fight + '/' + e.maxHealth + '/' + e.evade + '）');
      if (v.enterTest) test51045Here(state, e);
    };
    function layoutVariant(card) {
      for (var i = 0; i < variants.length; i++) if (variants[i].card === card) return variants[i];
      return variants[0];
    }
    function test51045Here(state, e, onlyInv) {
      var here = H.livingPlayers(state).filter(function (x) { return x.location === e.location; });
      if (onlyInv) here = here.filter(function (x) { return x.id === onlyInv.id; });
      here.forEach(function (inv) {
        H.runTestThen(state, 'will', 3, Math.random, { inv: inv }, function (ok) {
          if (!ok) H.takeHorror(state, inv, 1);
        });
      });
    }
    var oldMove = sc.hooks && sc.hooks.enemyMoved;
    sc.hooks.enemyMoved = function (state, p) {
      if (oldMove) oldMove(state, p);
      var e = p && p.enemy;
      if (!e || !e.broodVariant) return;
      if (e.broodVariant === '51042' && !e.engaged && !e._doubleMoved) {
        e._doubleMoved = true;
        var pool = Object.keys(state.locations || {}).filter(function (id) {
          return state.locations[id].inPlay !== false && id !== e.location;
        });
        if (pool.length) H.enterEnemyLocation(state, e, pool[Math.floor(Math.random() * pool.length)]);
        H.log(state, '51042：首次移动后未交战，再次随机移动');
      }
      if (e.broodVariant === '51045') test51045Here(state, e);
    };
    var oldEnter = sc.hooks && sc.hooks.enterLocation;
    sc.hooks.enterLocation = function (state, p) {
      if (oldEnter) oldEnter(state, p);
      var inv = p && p.inv;
      if (!inv || !p.location) return;
      (state.enemies || []).forEach(function (e) {
        if (e.broodVariant === '51045' && e.location === p.location && e.health > 0) test51045Here(state, e, inv);
      });
    };
    sc.how = '重返版《无人知晓》1:1 手工化：沿用基础剧本的幕、议程、9 处阿卡姆地点、犹格·索托斯之子与深奥咒文机制；重返新增地点与遭遇并入地图；'
      + '4 张新的犹格·索托斯之子（51042–51045）替换原版，放置时从放一边的 4 张中无重复随机选择，全部庞大并带各自受深奥咒文限制的伤害免疫；'
      + '51042 首次移动后未交战会再次随机移动，51043 生命 +2/人，51044 反击，'
      + '51045 敌人进入你所在地点或你进入其地点时意志(3)失败受 1 恐惧；'
      + '51046 不可察觉的生物附属并移除目标 1 线索、赋予精英。';
  }

  /* 51015 重返百赌百胜：完全沿用基础剧本，替换大厅并接入舞台与污点组。 */
  function install51015ReturnSetup(sc) {
    sc.encounters = [
      { key: '02081', name: '酒里有毒', effect: 'aonBooze' },
      { key: '02081', name: '酒里有毒', effect: 'aonBooze' },
      { key: '02082', name: '引起怀疑', effect: 'aonSuspicion' },
      { key: '02082', name: '引起怀疑', effect: 'aonSuspicion' },
      { key: '02092', name: '厄运缠身', effect: 'aonCursedLuck' },
      { key: '02092', name: '厄运缠身', effect: 'aonCursedLuck' },
      { key: '02092', name: '厄运缠身', effect: 'aonCursedLuck' },
      { key: '02093', name: '扭转命运', effect: 'aonTwistFate' },
      { key: '02093', name: '扭转命运', effect: 'aonTwistFate' },
      { key: '02093', name: '扭转命运', effect: 'aonTwistFate' },
      { key: '02097', name: '欧巴尼恩暴徒', enemy: 'aonThug' },
      { key: '02097', name: '欧巴尼恩暴徒', enemy: 'aonThug' },
      { key: '02098', name: '匪徒', enemy: 'aonMobster' },
      { key: '02098', name: '匪徒', enemy: 'aonMobster' },
      { key: '02099', name: '紧追不舍', effect: 'aonHotPursuit' },
      { key: '02099', name: '紧追不舍', effect: 'aonHotPursuit' },
      { key: '01135', name: '追猎鬼影', effect: 'aonHuntingShadow' },
      { key: '01135', name: '追猎鬼影', effect: 'aonHuntingShadow' },
      { key: '01135', name: '追猎鬼影', effect: 'aonHuntingShadow' },
      { key: '01136', name: '错误指示', effect: 'aonFalseLead' },
      { key: '01136', name: '错误指示', effect: 'aonFalseLead' },
      { key: '01159', name: '鼠群', enemy: 'aonRats' },
      { key: '01159', name: '鼠群', enemy: 'aonRats' },
      { key: '01159', name: '鼠群', enemy: 'aonRats' },
      { key: '51018', id: '51018', name: '骗术穿帮', effect: 'aonCaughtCheating', surge: true },
      { key: '51018', id: '51018', name: '骗术穿帮', effect: 'aonCaughtCheating', surge: true },
      { key: '51019', id: '51019', name: '提高赌注', effect: 'aonRaiseStakes' },
      { key: '51019', id: '51019', name: '提高赌注', effect: 'aonRaiseStakes' }
    ];
    var base = E.SCENARIOS.oa_90011;
    var manual = !!(base && Array.isArray(base.act) && Array.isArray(base.agenda) && Array.isArray(base.setup));
    if (manual) {
    var canonical = {
      '02070': 'oa_90011_02070', '02071': 'oa_90011_02071',
      '02072': 'oa_90011_02072', '02073': 'oa_90011_02073',
      '02074': 'oa_90011_02074', '02075': 'oa_90011_02075',
      '02076': 'oa_90011_02076', '02077': 'oa_90011_02077',
      '51016': 'oa_90011_02071', '51017': 'oa_90011_51017'
    };
    var map = {
      '02070': { x: 12, y: 74, links: ['oa_90011_02071'] },
      '51016': { x: 34, y: 74, links: ['oa_90011_02070', 'oa_90011_02072'] },
      '02072': { x: 34, y: 49, links: ['oa_90011_02071', 'oa_90011_02073', 'oa_90011_51017'] },
      '02073': { x: 34, y: 24, links: ['oa_90011_02072', 'oa_90011_02074'] },
      '02074': { x: 60, y: 10, links: ['oa_90011_02073', 'oa_90011_02075', 'oa_90011_02076', 'oa_90011_02077'] },
      '02075': { x: 84, y: 6, links: ['oa_90011_02074'] },
      '02076': { x: 84, y: 36, links: ['oa_90011_02074'] },
      '02077': { x: 84, y: 66, links: ['oa_90011_02074'] },
      '51017': { x: 12, y: 49, links: ['oa_90011_02072'] }
    };
    var locs = {};
    Object.keys(sc.locations || {}).forEach(function (k) {
      var loc = sc.locations[k], id = canonical[String(loc.cardId)];
      if (!id || locs[id]) return;
      loc.id = id;
      var m = map[String(loc.cardId)];
      if (m) { loc.x = m.x; loc.y = m.y; loc.links = m.links.slice(); }
      if (String(loc.cardId) === '51016') {
        loc.name = '俱乐部大厅'; loc.shroud = 4; loc.clues = 0;
        loc.text = '揭示后：把放在一边的俱乐部舞台放置入场。场景1时获得：“[action]查看你的牌库顶。如果是盟友支援，你可以将它放置入场；否则抽到手中。（每轮限一次）”';
      }
      if (String(loc.cardId) === '51017') {
        loc.name = '俱乐部舞台'; loc.inPlay = false; loc.revealed = false; loc.aonStageChips = 0;
        loc.text = '俱乐部酒吧与俱乐部舞台相连。场景1时获得：“[action]花费1资源：把该资源放在俱乐部舞台上。[fast]如果舞台上有每位调查员各1个资源：从供应堆获得每位调查员各1个线索。（团队每场游戏限一次）”';
      }
      locs[id] = loc;
    });
    sc.locations = locs;
    sc.start = 'oa_90011_02070';
    sc.returnToLocationCards = { '51016': 'oa_90011_02071', '51017': 'oa_90011_51017' };
    sc.returnToAddedLocations = ['oa_90011_02071', 'oa_90011_51017'];
    }
    if (base && Array.isArray(base.act) && Array.isArray(base.agenda) && Array.isArray(base.setup)) {
      sc.act = JSON.parse(JSON.stringify(base.act));
      sc.agenda = JSON.parse(JSON.stringify(base.agenda));
      sc.setup = JSON.parse(JSON.stringify(base.setup));
      sc.campaignAfter = base.campaignAfter;
      if (typeof base.locationAbilitiesFor === 'function') sc.locationAbilitiesFor = base.locationAbilitiesFor;
      sc.hooks = Object.assign({}, base.hooks || {});
      var baseSetup = sc.hooks.setup;
      sc.hooks.setup = function (state, p) {
        if (baseSetup) baseSetup(state, p);
        Object.keys(state.locations || {}).forEach(function (k) {
          var loc = state.locations[k];
          if (String(loc.cardId) === '51017') { loc.inPlay = false; loc.revealed = false; loc.aonStageChips = 0; }
        });
      };
      var baseEnter = sc.hooks.enterLocation;
      sc.hooks.enterLocation = function (state, p) {
        if (baseEnter) baseEnter(state, p);
        var hall = (p && p.location) || state.locations[(p && p.to && (p.to.id || p.to)) || ''];
        if (!hall || String(hall.cardId) !== '51016') return;
        hall.revealed = true;
        Object.keys(state.locations || {}).forEach(function (k) {
          var loc = state.locations[k];
          if (String(loc.cardId) === '51017') { loc.inPlay = true; loc.revealed = true; }
        });
        H.log(state, '俱乐部大厅被揭示：放在一边的俱乐部舞台入场。');
      };
    }
    sc.encounterSurge = function (state, inv, card) {
      return !!(card && String(card.key || card.id) === '51018');
    };
    sc.how = '重返版：完全沿用基础《百赌百胜》的 2 幕、1 议程、设置与结局；'
      + '51016 俱乐部大厅替换 02071，揭示后把 51017 俱乐部舞台从一边放入；'
      + '舞台可花 1 资源押筹码，团队每人 1 筹码后各取 1 线索（每场一次）；'
      + '遭遇牌库为基础 24 张 + 污点组 51018 骗术穿帮×2、51019 提高赌注×2，共 28 张。';
  }

  /* 50011 重返聚集于此：替换第一幕为 50012 神秘通道，补 50022/50023 新敌人与 50024 狂信徒之印。 */
  function install50011ReturnSetup(sc) {
    var foes = {
      e50022: { key: 'e50022', card: '50022', cardId: '50022', name: '嗜尸鬼', fight: 4, evade: 3, health: 3, damage: 2, horror: 2, hunter: true, spawnAt: 'oa_50011_rt_oa_50011_50015', monster: true, victory: 1, traits: '类人. 怪物. 食尸鬼' },
      e50023: { key: 'e50023', card: '50023', cardId: '50023', name: '深渊食尸鬼', fight: 3, evade: 2, health: 4, damage: 1, horror: 1, retaliate: true, spawnAt: 'oa_50011_rt_oa_50011_50016', monster: true, victory: 1, traits: '类人. 怪物. 食尸鬼' }
    };
    E.registerContent({ enemies: foes });
    sc.enemies = Object.assign({}, sc.enemies || {}, foes);
    var GUEST = 'oa_50011_rt_oa_50011_50014';
    var BATH = 'oa_50011_rt_oa_50011_50016';

    /* 50012 神秘通道：只有会客厅内的调查员可以作为一个团队花费线索推进。 */
    sc.act = (sc.act || []).slice();
    if (sc.act[0]) {
      sc.act[0] = Object.assign({}, sc.act[0], {
        cardId: '50012', id: '50012', label: '第一幕 · 神秘通道',
        clues: 3, cluesPerInvestigator: true, groupClues: true, groupAt: GUEST,
        objective: '只有会客厅内的调查员可以作为一个团队花费线索来推进。',
        advanceText: '地毯下的暗门通向一条不属于这栋房子的通道。'
      });
    }

    /* 50013 书房：领队可花 2 行动抽 3 张牌；敌人试图在未入场地点生成时，先把该地点放入场。 */
    sc.locationAbilities = sc.locationAbilities || {};
    sc.locationAbilities.og_study = {
      label: '行动：抽 3 张牌（仅领队）',
      cost: 2,
      can: function (state, inv) {
        var lead = (state.players || [])[0];
        if (lead && lead.id !== inv.id) return '只有领队可以激活此能力';
        return null;
      },
      use: function (state, inv) {
        H.drawCards(state, inv, 3);
        return { ok: true };
      }
    };

    /* 50024 狂信徒之印：手牌 ≤3 受伤受恐；手牌 ≥4 意志 2，失败随机弃 2 张。 */
    E.registerEncounterEffect('rt50024', function (state, card, rng, inv) {
      H.livingPlayers(state).forEach(function (p) {
        var hand = (p.hand || []).length;
        if (hand <= 3) {
          H.takeDamage(state, p, 1);
          H.takeHorror(state, p, 1);
        } else {
          H.runTestThen(state, 'will', 2, rng || Math.random, { inv: p }, function (ok) {
            if (ok) return;
            for (var i = 0; i < 2 && (p.hand || []).length; i++) {
              var idx = Math.floor((rng || Math.random)() * p.hand.length);
              p.discard.push(p.hand.splice(idx, 1)[0]);
            }
            H.log(state, '狂信徒之印：' + p.name + ' 失败，随机弃掉 2 张手牌。');
          });
        }
      });
    });

    /* 敌人遭遇：替换自动生成的 50022 条目，并补 50023；50024 改走完整效果。 */
    sc.encounters = (sc.encounters || []).filter(function (e) {
      var id = String(e && (e.id || e.key) || '');
      return !/50022|50023|50024/.test(id);
    }).concat([
      { key: 'e50022', id: '50022', type: 'enemy', quantity: 1, name: foes.e50022.name, text: '生成 - 卧室。猎手。' },
      { key: 'e50023', id: '50023', type: 'enemy', quantity: 1, name: foes.e50023.name, text: '生成 - 浴室。反击。' },
      { key: 'rt50024', id: '50024', name: '狂信徒之印', effect: 'rt50024', text: '显现 - 手牌 3 张或更少的调查员受到 1 点伤害和 1 点恐惧；手牌 4 张或更多的调查员检定意志 2，失败随机弃 2 张手牌。' }
    ]);

    /* 50023 的生成地浴室若尚未入场，按 50013 的强制效果先放入场。 */
    var baseSpawned = sc.hooks && sc.hooks.enemySpawned;
    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.hooks.enemySpawned = function (state, p) {
      if (baseSpawned) baseSpawned(state, p);
      var e = p && p.enemy;
      if (!e || String(e.cardId) !== '50023') return;
      var loc = state.locations[BATH];
      if (loc && loc.inPlay === false) {
        loc.inPlay = true;
        H.log(state, '深渊食尸鬼的生成地未入场：把浴室放入场。');
      }
    };

    sc.how = '重返版：基础《聚集于此》的手工章节机制与结局保留；'
      + '第一幕替换为 50012 神秘通道（只有会客厅内的调查员可团队花费线索推进）；'
      + '书房改为 50013 版本（领队 2 行动抽 3 张；敌人试图在未入场地点生成时先放入场）；'
      + '走廊/阁楼/地窖使用 50017/50018/50020 版本；新增会客厅、卧室、浴室、开阔坟场、食尸鬼洞穴；'
      + '遭遇补 50022 嗜尸鬼×1（卧室、猎手）、50023 深渊食尸鬼×1（浴室、反击）、50024 狂信徒之印×1。';
  }

  /* 50025 重返午夜假面：50026a 猎人还是猎物、50026b 纳罗加斯。 */
  function install50025ReturnSetup(sc) {
    var foes = {
      e50026b: {
        key: 'e50026b', card: '50026b', cardId: '50026b', name: '纳罗加斯',
        fight: 3, evade: 3, health: 4, healthBonusPerInvestigator: 3, damage: 1, horror: 2,
        hunter: true, cultist: true, monster: true, unique: true, victory: 2,
        spawnAt: 'prey', prey: '与另一名异教徒敌人最近的调查员',
        traits: '类人. 怪物. 异教徒. 精英'
      }
    };
    E.registerContent({ enemies: foes });
    sc.enemies = Object.assign({}, sc.enemies || {}, foes);

    /* 议程 1a 随机使用两版之一：一版背面是纳罗加斯，另一版为普通背面。 */
    sc.agenda = (sc.agenda || []).slice();
    if (sc.agenda[0]) {
      sc.agenda[0] = Object.assign({}, sc.agenda[0], {
        cardId: '50026a', id: '50026a', label: '议程 1 · 猎人还是猎物？', doom: 6
      });
    }

    sc.hooks = Object.assign({}, sc.hooks || {});
    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, p) {
      if (baseSetup) baseSetup(state, p);
      if (state.flags.returnTo50025Narogath == null) {
        state.flags.returnTo50025Narogath = Math.random() < 0.5;
      }
      H.log(state, state.flags.returnTo50025Narogath
        ? '重返午夜假面：本局议程 1a 使用背面为纳罗加斯的版本。'
        : '重返午夜假面：本局议程 1a 使用普通背面版本。');
    };

    function distMap(state, from) {
      var dist = {}; var queue = [from]; dist[from] = 0;
      while (queue.length) {
        var cur = state.locations[queue.shift()];
        if (!cur) continue;
        (cur.links || []).forEach(function (n) {
          if (dist[n] == null && state.locations[n]) { dist[n] = dist[cur.id] + 1; queue.push(n); }
        });
      }
      return dist;
    }
    function spawnNarogath(state) {
      if (state.flags.returnTo50025NarogathSpawned) return;
      state.flags.returnTo50025NarogathSpawned = true;
      var cultists = (state.enemies || []).filter(function (e) { return e && e.health > 0 && e.cultist && String(e.cardId) !== '50026b'; });
      var target = null; var best = Infinity;
      H.livingPlayers(state).forEach(function (p) {
        var d = Infinity;
        cultists.forEach(function (c) {
          var m = distMap(state, c.location);
          if (m[p.location] != null) d = Math.min(d, m[p.location]);
        });
        if (d < best) { best = d; target = p; }
      });
      var where = (target && target.location) || (H.livingPlayers(state)[0] || {}).location || sc.start;
      var e = H.spawnEnemy(state, 'e50026b', where);
      if (e) H.log(state, '议程翻开：纳罗加斯在' + (state.locations[where] ? state.locations[where].name : '') + '生成并与猎物交战。');
    }

    var baseAdvanced = sc.hooks.agendaAdvanced;
    sc.hooks.agendaAdvanced = function (state, p) {
      if (baseAdvanced) baseAdvanced(state, p);
      if (!state.flags.returnTo50025Narogath) return;
      if (state.agenda && Number(state.agenda.stage) >= 2) spawnNarogath(state);
    };

    /* 纳罗加斯重整时，所在地点与连接地点的调查员不能与异教徒谈判。 */
    sc.parleyBlocked = function (state, inv, e) {
      if (!e || !e.cultist || String(e.cardId) === '50026b') return false;
      var n = (state.enemies || []).find(function (x) { return x && x.health > 0 && String(x.cardId) === '50026b'; });
      if (!n || n.exhausted) return false;
      if (n.location === inv.location) return true;
      var here = state.locations[inv.location];
      return !!(here && (here.links || []).indexOf(n.location) >= 0);
    };

    sc.how = '重返版：沿用基础《午夜假面》的手工章节机制、六名独特异教徒与结局；'
      + '议程 1a 改为 50026a 猎人还是猎物（毁灭 6，可行动撤退），随机使用两版之一；'
      + '若使用背面为纳罗加斯的版本，议程推进时 50026b 纳罗加斯（3/3/1/2、4+3 生命/人、猎手、胜利 2）'
      + '在与另一名异教徒最近的调查员处生成并交战；其重整时，所在地点及连接地点不能与异教徒谈判。';
  }

  /* 50032a 重返地底噬魔：4 片新阿卡姆密林、50037–50042 新遭遇、50032b 凡尘终陨之墟。 */
  function install50032ReturnSetup(sc) {
    var foes = {
      rt50038: { key: 'rt50038', card: '50038', cardId: '50038', name: '噬尸者', fight: 2, evade: 2, health: 2, damage: 1, horror: 1, attackDiscard: 1, traits: '类人. 怪物. 食尸鬼' },
      rt50039: { key: 'rt50039', card: '50039', cardId: '50039', name: '乌默尔多斯的侍僧', fight: 3, evade: 2, health: 3, damage: 1, horror: 1, preyFewestHand: true, traits: '类人. 怪物. 食尸鬼' },
      rt50041: { key: 'rt50041', card: '50041', cardId: '50041', name: '吞噬者的门徒', fight: 3, evade: 1, health: 1, damage: 1, horror: 0, spawnAt: 'farthest', traits: '类人. 异教徒' },
      rt50042: { key: 'rt50042', card: '50042', cardId: '50042', name: '收尸人', fight: 4, evade: 3, health: 3, damage: 1, horror: 2, spawnAt: 'farthest', traits: '怪物. 奴仆. 异教徒' }
    };
    E.registerContent({ enemies: foes });
    sc.enemies = Object.assign({}, sc.enemies || {}, foes);
    sc.start = 'od_main';
    sc.startLabel = '进入密林';

    /* 50037 乌默尔多斯的饥饿：每人随机弃 1 张手牌；无手牌者阵亡；场上每个敌人治愈 1 点伤害。 */
    E.registerEncounterEffect('rt50037', function (state, card, rng, inv) {
      var r = rng || Math.random;
      H.livingPlayers(state).forEach(function (p) {
        if ((p.hand || []).length) {
          var i = Math.floor(r() * p.hand.length);
          p.discard.push(p.hand.splice(i, 1)[0]);
          H.log(state, '乌默尔多斯的饥饿：' + p.name + ' 随机弃掉 1 张手牌。');
        } else {
          H.log(state, '乌默尔多斯的饥饿：' + p.name + ' 没有手牌，阵亡。');
          H.defeatInvestigator(state, p);
        }
      });
      (state.enemies || []).forEach(function (e) {
        if (!e || e.health <= 0) return;
        e.health = Math.min(Number(e.maxHealth) || e.health, (Number(e.health) || 0) + 1);
      });
      H.log(state, '乌默尔多斯的饥饿：场上每个敌人治愈 1 点伤害。');
    });
    /* 50040 地底寒意：意志 3，每失败 1 点随机弃 1 张手牌，弃不出则受 1 点伤害。 */
    E.registerEncounterEffect('rt50040', function (state, card, rng, inv) {
      if (!inv || inv.defeated) return;
      H.runTestThen(state, 'will', 3, rng || Math.random, { inv: inv }, function (ok) {
        if (ok) return;
        var by = Math.max(0, Number(state.lastTest && state.lastTest.by) || 0);
        for (var i = 0; i < by; i++) {
          if ((inv.hand || []).length) {
            var idx = Math.floor(Math.random() * inv.hand.length);
            inv.discard.push(inv.hand.splice(idx, 1)[0]);
          } else {
            H.takeDamage(state, inv, 1);
          }
        }
        H.log(state, '地底寒意：' + inv.name + ' 失败 ' + by + ' 点，随机弃牌/受伤结算完成。');
      });
    });

    sc.encounters = (sc.encounters || []).filter(function (e) {
      var id = String(e && (e.id || e.key) || '');
      return !/5003[7-9]|5004[0-2]/.test(id);
    }).concat([
      { key: 'rt50037', id: '50037', name: '乌默尔多斯的饥饿', effect: 'rt50037', text: '显现 - 每位调查员随机弃 1 张手牌；没有手牌的调查员阵亡。场上每个敌人治愈 1 点伤害。' },
      { key: 'rt50037', id: '50037', name: '乌默尔多斯的饥饿', effect: 'rt50037', text: '显现 - 每位调查员随机弃 1 张手牌；没有手牌的调查员阵亡。场上每个敌人治愈 1 点伤害。' },
      { key: 'rt50038', id: '50038', name: foes.rt50038.name, text: '强制 - 噬尸者攻击你后：随机弃 1 张手牌。' },
      { key: 'rt50038', id: '50038', name: foes.rt50038.name, text: '强制 - 噬尸者攻击你后：随机弃 1 张手牌。' },
      { key: 'rt50038', id: '50038', name: foes.rt50038.name, text: '强制 - 噬尸者攻击你后：随机弃 1 张手牌。' },
      { key: 'rt50039', id: '50039', name: foes.rt50039.name, text: '猎物 - 手牌最少。与没有手牌的调查员交战时不能被躲避。' },
      { key: 'rt50040', id: '50040', name: '地底寒意', effect: 'rt50040', text: '显现 - 检定意志 3。每失败 1 点随机弃 1 张手牌；每张弃不出的牌受到 1 点伤害。' },
      { key: 'rt50040', id: '50040', name: '地底寒意', effect: 'rt50040', text: '显现 - 检定意志 3。每失败 1 点随机弃 1 张手牌；每张弃不出的牌受到 1 点伤害。' },
      { key: 'rt50040', id: '50040', name: '地底寒意', effect: 'rt50040', text: '显现 - 检定意志 3。每失败 1 点随机弃 1 张手牌；每张弃不出的牌受到 1 点伤害。' },
      { key: 'rt50041', id: '50041', name: foes.rt50041.name, text: '生成 - 最远的空地点。生成后：在它身上放 1 个毁灭，或把你 1 个线索放到它所在地点；当前议程不是议程 1 时改为两者都做。' },
      { key: 'rt50041', id: '50041', name: foes.rt50041.name, text: '生成 - 最远的空地点。生成后：在它身上放 1 个毁灭，或把你 1 个线索放到它所在地点；当前议程不是议程 1 时改为两者都做。' },
      { key: 'rt50041', id: '50041', name: foes.rt50041.name, text: '生成 - 最远的空地点。生成后：在它身上放 1 个毁灭，或把你 1 个线索放到它所在地点；当前议程不是议程 1 时改为两者都做。' },
      { key: 'rt50042', id: '50042', name: foes.rt50042.name, text: '生成 - 最远的空地点。神话阶段结束时在它身上放 1 个毁灭；敌影阶段结束时向主道路移动 1 次，若已在主道路则把毁灭移到当前议程。' }
    ]);

    var oldSetup = sc.hooks && sc.hooks.setup;
    sc.hooks.setup = function (state, ctx) {
      if (oldSetup) oldSetup(state, ctx);
      var ids = [];
      Object.keys(state.locations || {}).forEach(function (id) {
        var cd = String(state.locations[id].cardId || '');
        if (cd >= '01150' && cd <= '01155') ids.push(id);
        else if (['50033', '50034', '50035', '50036'].indexOf(cd) >= 0) ids.push(id);
      });
      var rng = (ctx && ctx.rng) || state.rng || Math.random;
      var chosen = ids.slice().sort(function () { return rng() - 0.5; }).slice(0, 4);
      ids.forEach(function (id) {
        var L = state.locations[id];
        if (!L) return;
        L.inPlay = chosen.indexOf(id) >= 0;
        L.revealed = false;
        if (!L.inPlay) L.links = [];
      });
      if (state.locations.od_main) state.locations.od_main.links = chosen.slice();
      var live = {};
      chosen.concat(['od_main']).forEach(function (x) { live[x] = true; });
      chosen.forEach(function (id) {
        var L = state.locations[id];
        if (!L) return;
        L.links = (L.links || []).filter(function (to) { return live[to] || to === 'od_main'; });
        if (L.links.indexOf('od_main') < 0 && id !== 'od_main') L.links.push('od_main');
      });
      state.flags.odWoods = chosen.slice();
      H.log(state, '设置：从十片阿卡姆密林中随机选用四片（含重返新增的四片）进入游戏，其余放在一边。');
      state.storyAssets = state.storyAssets || [];
      if (!state.storyAssets.some(function (a) { return a && a.key === 'rt50032b'; })) {
        var total = (sc.act || []).length || 3;
        var res = Math.max(1, total - (Number(state.act && state.act.stage) || 1));
        state.storyAssets.push({
          key: 'rt50032b', cardId: '50032b', name: '凡尘终陨之墟', location: 'od_ritual',
          resources: res, exhausted: false,
          text: '不能离场。乌默尔多斯得到 +X 生命/调查员与 +X 攻击（X 为本卡资源数）。'
        });
        H.log(state, '设置：凡尘终陨之墟附在乌默尔多斯上，放置 ' + res + ' 个资源。');
      }
    };

    var oldSpawn = sc.hooks && sc.hooks.enemySpawned;
    sc.hooks.enemySpawned = function (state, payload) {
      if (oldSpawn) oldSpawn(state, payload);
      var e = payload && payload.enemy;
      if (!e) return;
      var cid = String(e.cardId || '');
      if (e.boss && !e.rtVault) {
        e.rtVault = true;
        var va = (state.storyAssets || []).filter(function (a) { return a && a.key === 'rt50032b'; })[0];
        var x = va ? Math.max(0, Number(va.resources) || 0) : 0;
        if (x > 0) {
          var n = (state.players || []).length;
          e.fight = (Number(e.fight) || 0) + x;
          e.maxHealth = (Number(e.maxHealth) || 0) + x * n;
          e.health = (Number(e.health) || 0) + x * n;
          H.log(state, '凡尘终陨之墟：乌默尔多斯 +' + x + ' 攻击、+' + (x * n) + ' 生命。');
        }
      }
      if (cid !== '50041') return;
      var agendaStage = Number(state.agenda && state.agenda.stage) || 1;
      var who = H.livingPlayers(state).filter(function (p) { return p.location === e.location; })[0] || state.inv;
      var putDoom = function () {
        e.doom = (Number(e.doom) || 0) + 1;
        H.log(state, '吞噬者的门徒：放置 1 个毁灭标记。');
      };
      var putClue = function () {
        var src = who && who.clues > 0 ? who : H.livingPlayers(state).filter(function (p) { return p.clues > 0; })[0];
        if (!src) { putDoom(); return; }
        src.clues -= 1;
        var L = state.locations[e.location];
        if (L) L.clues = (Number(L.clues) || 0) + 1;
        H.log(state, '吞噬者的门徒：' + src.name + ' 把 1 个线索放到' + (L ? L.name : '其地点') + '。');
      };
      if (agendaStage !== 1) {
        putDoom();
        putClue();
        return;
      }
      if (who && who.clues > 0) {
        state.pendingChoice = {
          id: 'rt50041-choice', inv: who.id, invName: who.name,
          title: '吞噬者的门徒', text: '选择在它身上放 1 个毁灭，或把你 1 个线索放到它所在地点。',
          data: { enemyId: e.id },
          options: [
            { key: 'doom', label: '放置 1 个毁灭标记' },
            { key: 'clue', label: '把 1 个线索放到它所在地点' }
          ]
        };
      } else {
        putDoom();
      }
    };
    var oldChoice = sc.hooks && sc.hooks.choiceResolved;
    sc.hooks.choiceResolved = function (state, payload) {
      if (oldChoice) oldChoice(state, payload);
      if (!payload || payload.id !== 'rt50041-choice') return;
      var e = (state.enemies || []).filter(function (x) { return x.id === (payload.data || {}).enemyId; })[0];
      if (!e) return;
      var inv = (state.players || []).filter(function (p) { return p.id === payload.inv; })[0];
      if (payload.choice === 'clue' && inv && inv.clues > 0) {
        inv.clues -= 1;
        var L = state.locations[e.location];
        if (L) L.clues = (Number(L.clues) || 0) + 1;
        H.log(state, '吞噬者的门徒：' + inv.name + ' 把 1 个线索放到' + (L ? L.name : '其地点') + '。');
      } else {
        e.doom = (Number(e.doom) || 0) + 1;
        H.log(state, '吞噬者的门徒：放置 1 个毁灭标记。');
      }
    };

    var oldMythosEnd = sc.hooks && sc.hooks.mythosPhaseEnd;
    sc.hooks.mythosPhaseEnd = function (state, payload) {
      if (oldMythosEnd) oldMythosEnd(state, payload);
      (state.enemies || []).forEach(function (e) {
        if (!e || String(e.cardId) !== '50042' || e.health <= 0) return;
        e.doom = (Number(e.doom) || 0) + 1;
        H.log(state, '收尸人：神话阶段结束，放置 1 个毁灭标记。');
      });
    };
    var oldEnemyPhaseEnd = sc.hooks && sc.hooks.enemyPhaseEnd;
    sc.hooks.enemyPhaseEnd = function (state, payload) {
      if (oldEnemyPhaseEnd) oldEnemyPhaseEnd(state, payload);
      (state.enemies || []).forEach(function (e) {
        if (!e || String(e.cardId) !== '50042' || e.health <= 0) return;
        if (e.location === 'od_main') {
          var d = Math.max(0, Number(e.doom) || 0);
          if (d > 0) {
            state.agenda.doom = (Number(state.agenda.doom) || 0) + d;
            e.doom = 0;
            H.log(state, '收尸人：已在主道路，把 ' + d + ' 个毁灭移到当前议程。');
          }
          return;
        }
        var step = H.nextStepToward(state, e.location, 'od_main');
        if (step && step.step) {
          e.location = step.step;
          e.engaged = false;
          e.engagedWith = [];
          H.log(state, '收尸人向主道路移动 1 次。');
        }
      });
    };

    /* 50033 阿卡姆密林：本地调查员在诡计上检定成功后，该诡计获得涌动（团队每轮一次）。 */
    var oldTest = sc.hooks && sc.hooks.testResolved;
    sc.hooks.testResolved = function (state, payload) {
      if (oldTest) oldTest(state, payload);
      if (!payload || !payload.inv || payload.success !== true || state.phase === 'ended') return;
      var here = state.locations[payload.inv.location];
      if (!here || String(here.cardId) !== '50033') return;
      var cur = state.encounterCurrent;
      if (!cur || !cur.test) return;
      state.flags = state.flags || {};
      if (state.flags.rt50033Round === state.round) return;
      state.flags.rt50033Round = state.round;
      H.log(state, '阿卡姆密林：诡计检定成功，该诡计获得涌动，再抽 1 张遭遇牌。');
      H.drawEncounter(state, payload.inv, Math.random, {});
    };

    /* 50039 乌默尔多斯的侍僧：与没有手牌的调查员交战时不能被躲避。 */
    sc.evadeBlocked = function (state, inv, e) {
      if (!e || String(e.cardId) !== '50039') return false;
      if (!inv) return false;
      if (!(e.engagedWith || []).some(function (id) { return String(id) === String(inv.id); })) return false;
      return (inv.hand || []).length === 0;
    };

    sc.how = '重返版：基础《地底噬魔》的官方三幕流程、议程与结局全部沿用；'
      + '设置时从 6 片旧密林 + 4 片重返密林共 10 片中随机抽 4 片入场，其余放在一边；'
      + '50032b 凡尘终陨之墟在乌默尔多斯入场时附上并按剩余场景牌放资源（+X 攻击、+X 生命/调查员）；'
      + '新增遭遇 50037 饥饿（随机弃牌、无牌阵亡、敌人回血）、50038 噬尸者（攻击后弃 1 张）、'
      + '50039 侍僧（猎物手牌最少、空手不可躲避）、50040 地底寒意（意志 3 逐点弃牌/受伤）、'
      + '50041 门徒（最远空地点生成，毁灭或线索二选一，议程 ≥2 两者都做）、'
      + '50042 收尸人（最远空地点生成，神话末放毁灭，敌影末向主道路移动或把毁灭交给议程）；'
      + '四片重返密林的被动（诡计成功获得涌动、调查/躲避额外揭示标记、单次攻击伤害上限 1）已逐条接入。';
  }

  /* 51012 重返课外活动：51013 沃伦天文台与 51014 被奴役的保安。 */
  function install51012ReturnSetup(sc) {
    var guard = {
      key: 'rt51014', cardId: '51014', name: '被奴役的保安',
      fight: 2, evade: 4, health: 3, damage: 1, horror: 0,
      traits: '类人. 异形', hunter: true, retaliate: true,
      text: '猎手。反击。强制 - 攻击你后：弃掉你牌库顶2张卡牌。强制 - 被躲避后：其被击败。'
    };
    if (E.registerContent) E.registerContent({ enemies: { rt51014: guard } });
    sc.enemies = Object.assign({}, sc.enemies || {}, { rt51014: guard });
    Object.keys(sc.locations || {}).forEach(function (k) {
      var loc = sc.locations[k];
      if (String(loc.cardId) === '51013') { loc.x = 34; loc.y = 14; loc.links = ['02048']; }
    });
    /* 官方 51012 背面：在奥恩图书馆(02050)与沃伦天文台(51013)之间随机留 1 张入场，另一张移出游戏。 */
    var warrenKey = Object.keys(sc.locations || {}).find(function (k) { return String(sc.locations[k].cardId) === '51013'; });
    sc.setup = (sc.setup || []).concat([{ op: 'variant', cards: ['02050', warrenKey], pick: 1 }]);
    var oldSetup = sc.hooks && sc.hooks.setup;
    sc.hooks.setup = function (state, ctx) {
      if (oldSetup) oldSetup(state, ctx);
      /* 合并后的 setup hook 仍闭包在基础剧本，返回版追加的 variant 需在此自行结算。 */
      var pool = ['02050', warrenKey].filter(function (id) { return !!state.locations[id]; });
      if (pool.length > 1) {
        var keepId = pool[Math.floor(Math.random() * pool.length)];
        pool.forEach(function (id) {
          if (id === keepId) return;
          delete state.locations[id];
          Object.values(state.locations).forEach(function (l) { l.links = (l.links || []).filter(function (x) { return x !== id; }); });
        });
        H.log(state, '重返课外活动：保留' + (keepId === '02050' ? '奥恩图书馆' : '沃伦天文台') + '，另一处移出游戏。');
      }
      if (!state.flags || !state.flags['completed:oa_51015']) return;
      var deck = (state.encounter && state.encounter.deck) || [];
      var idx = deck.findIndex(function (c) { return String(c && c.key) === 'rt51014'; });
      if (idx < 0) return;
      deck.splice(idx, 1);
      H.spawnEnemy(state, 'rt51014', '02053');
      H.log(state, '已完成重返百赌百胜：被奴役的保安生成在管理大楼。');
    };
    sc.encounters = (sc.encounters || []).filter(function (e) {
      return !/^oa_g_51012/.test(String(e.key || e.id || ''));
    }).concat([
      { key: 'rt51014', id: '51014', name: guard.name, text: guard.text, traits: guard.traits },
      { key: 'rt51014', id: '51014', name: guard.name, text: guard.text, traits: guard.traits }
    ]);
    var oldAttacked = sc.hooks && sc.hooks.enemyAttacked;
    sc.hooks.enemyAttacked = function (state, p) {
      if (oldAttacked) oldAttacked(state, p);
      var e = p && p.enemy;
      if (!e || String(e.cardId) !== '51014') return;
      var target = p.target || (e.engagedWith && H.livingPlayers(state).find(function (x) { return x.id === e.engagedWith[0]; }));
      if (!target) return;
      for (var i = 0; i < 2 && (target.deck || []).length; i++) target.discard.push(target.deck.pop());
      H.log(state, '被奴役的保安：' + target.name + ' 弃掉牌库顶 2 张卡牌。');
    };
    var oldEvaded = sc.hooks && sc.hooks.enemyEvaded;
    sc.hooks.enemyEvaded = function (state, p) {
      if (oldEvaded) oldEvaded(state, p);
      var e = p && p.enemy;
      if (!e || String(e.cardId) !== '51014') return;
      state.enemies = (state.enemies || []).filter(function (x) { return x.id !== e.id; });
      H.log(state, '被奴役的保安被躲避后击败。');
    };
    /* 官方 51013 沃伦天文台的“每线索弃牌库顶 3 张”在重返地点额外层统一实现，这里不重复接线。 */
    sc.how = '重返版：基础《课外活动》的手工流程沿用（大学广场出发，学生会/管理大楼/科学大楼推进两幕，'
      + '“爵士”洗入遭遇牌库并在第二幕开锁，实验体在第三幕收束）；'
      + '重返追加 51013 沃伦天文台与奥恩图书馆开局二选一（另一处移出游戏），'
      + '51013 在本地发现线索后按每线索弃掉牌库顶 3 张；'
      + '51014 被奴役的保安 2 张入场（2 战/4 闪/3 生命，猎手、反击，攻击后弃牌库顶 2 张，被躲避即被击败）；'
      + '若已完成 51015 重返百赌百胜，则遭遇牌库只留 1 张保安，另 1 张在管理大楼生成。';
  }

  /* 51032 重返血色祭坛：官方 7 张新地点固定替换基础 6 处村庄与起点，
   * 不再沿用基础剧本“每处两个版本随机留一个”的设置。 */
  function install51032ReturnSetup(sc) {
    var hired = {
      key: 'rt51040', cardId: '51040', name: '受雇枪手',
      fight: 3, evade: 1, health: 4, damage: 1, horror: 1,
      traits: '类人. 罪犯. 犯罪团伙', hunter: true, preyResources: true, peril: true, surge: true,
      text: '每位[[罪犯]]敌人(包括受雇枪手)获得：“猎手。猎物 - 资源最多。”每张紧追不舍诡计获得险境和涌动。'
    };
    if (E.registerContent) E.registerContent({ enemies: { rt51040: hired } });
    sc.enemies = Object.assign({}, sc.enemies || {}, { rt51040: hired });
    function chase02099(state, card, rng, inv) {
      var criminals = (state.enemies || []).filter(function (e) {
        return e && e.health > 0 && /罪犯/.test(String(e.traits || '')) && !e.engaged;
      });
      if (!criminals.length) {
        H.log(state, '紧追不舍：没有未交战的罪犯敌人，获得涌动。');
        return;
      }
      criminals.forEach(function (e) {
        var before = e.location;
        if (before !== inv.location) {
          var step = H.nextStepToward(state, before, inv.location);
          if (step) H.enterEnemyLocation(state, e, step.step || step);
        }
        if (e.location === inv.location && !e.engaged && e.health > 0) {
          e.engaged = true;
          e.engagedWith = [inv.id];
          inv.engagedWith = inv.engagedWith || [];
          if (inv.engagedWith.indexOf(e.id) < 0) inv.engagedWith.push(e.id);
          H.enemyAttackNow(state, e, inv, Number(e.damage) || 0, Number(e.horror) || 0);
        }
      });
    }
    if (E.registerEncounterEffect) E.registerEncounterEffect('rt51032Chase', chase02099);
    sc.encounterSurge = function (state, inv, card) {
      return !!(card && (String(card.id) === '02099' || String(card.name) === '紧追不舍'));
    };
    (function () {
      var seen = {};
      sc.encounters = (sc.encounters || []).filter(function (e) {
        var k = String((e && (e.key || e.id || e.cardId)) || '');
        if (seen[k]) return false;
        seen[k] = 1;
        return true;
      });
      function upsert(key, id, patch) {
        var e = sc.encounters.filter(function (x) { return x && (x.key === key || x.id === id || x.cardId === id); })[0];
        if (!e) { e = { key: key, id: id }; sc.encounters.push(e); }
        Object.keys(patch).forEach(function (k2) { e[k2] = patch[k2]; });
      }
      upsert('02099', '02099', {
        name: '紧追不舍', effect: 'rt51032Chase', peril: true, surgeIf: 'noCriminal', traits: '策略'
      });
      sc.encounters = sc.encounters.filter(function (e, i, arr) {
        var id = String((e && (e.id || e.cardId)) || '');
        if (id !== '51040') return true;
        return arr.findIndex(function (x) { return String((x && (x.id || x.cardId)) || '') === '51040'; }) === i;
      });
      sc.encounters.forEach(function (e) {
        var id = String((e && (e.id || e.cardId || e.key)) || '');
        if (id.indexOf('51040') >= 0) {
          e.name = hired.name; e.text = hired.text; e.traits = hired.traits; e.peril = true; e.surge = true;
        }
        if (id.indexOf('02221') >= 0) {
          e.name = '灵魂之歌'; e.peril = true; e.surge = true;
        }
      });
    })();
    sc.locationAbilities = sc.locationAbilities || {};
    Object.keys(sc.locations || {}).forEach(function (id) {
      if (String(sc.locations[id].cardId || '') === '51033') {
        sc.locationAbilities[id] = {
          label: '行动：撤退（公共空地禁止抽取与资源行动）', cost: 1,
          use: function (state, inv) {
            if (!inv) return;
            inv.resigned = true;
            H.log(state, inv.name + ' 从公共空地撤退。');
            if (H.checkAct) H.checkAct(state);
            return { text: '你撤退了' };
          }
        };
      }
    });
    sc.locationAbilities['oa_02195_02201'] = {
      label: '行动：撤退（“这简直是自杀！我们晚上最好还是找个地方躲起来。”）', cost: 1,
      use: function (state, inv) {
        if (!inv) return;
        inv.resigned = true;
        H.log(state, inv.name + ' 从公共空地撤退。');
        if (H.checkAct) H.checkAct(state);
        return { text: '你撤退了' };
      }
    };
    sc.setup = [{ op: 'log', text: '开局：村民据点；公共空地禁止抽取与资源行动，可 1 行动撤退。' }];
    var oldSetup = sc.hooks && sc.hooks.setup;
    var oldSpawned = sc.hooks && sc.hooks.enemySpawned;
    sc.hooks.enemySpawned = function (state, p) {
      if (oldSpawned) oldSpawned(state, p);
      var e = p && p.enemy;
      if (e && /罪犯/.test(String(e.traits || ''))) {
        e.hunter = true;
        e.preyResources = true;
      }
    };
    sc.hooks.setup = function (state, p) {
      if (oldSetup) oldSetup(state, p);
      // 保证两张受雇枪手都在遭遇牌库：基础设置可能按卡名清理重复遭遇。
      var hiredEntries = [{ key: 'rt51040', id: '51040', name: hired.name, text: hired.text, traits: hired.traits },
        { key: 'rt51040', id: '51040', name: hired.name, text: hired.text, traits: hired.traits }];
      var hiredNow = (state.encounter && state.encounter.deck ? state.encounter.deck : []).filter(function (c) { return c && String(c.key) === 'rt51040'; }).length;
      for (var h = hiredNow; h < 2; h++) state.encounter.deck.push(JSON.parse(JSON.stringify(hiredEntries[h])));
      var village = ['02202', '02204', '02206', '02208', '02210', '02212'];
      var drop = ['02203', '02205', '02207', '02209', '02211', '02213'];
      village.concat(['02201']).forEach(function (id) {
        if (!state.locations[id] && sc.locations[id]) {
          state.locations[id] = JSON.parse(JSON.stringify(sc.locations[id]));
        }
      });
      drop.forEach(function (id) {
        delete state.locations[id];
      });
      village.concat(['02201', '02214']).forEach(function (id) {
        var l = state.locations[id];
        if (!l) return;
        l.inPlay = true;
      });
      var commons = state.locations['02201'];
      if (commons) {
        commons.revealed = true;
        commons.inPlay = true;
        commons.links = village.concat(['02214']);
        state.start = '02201';
      }
      village.forEach(function (id) {
        if (state.locations[id]) state.locations[id].links = ['02201', '02214'];
      });
      if (state.locations['02214']) state.locations['02214'].links = ['02201'].concat(village);
    };
    sc.how = '重返版：固定使用 51033 公共空地、51034 毕晓普河、51035 火灾废墟、51036 奥斯本杂货店、'
      + '51037 自治教堂、51038 芦苇屋、51039 学校替换基础村庄与起点；不再随机保留基础版本。'
      + '基础章节机制、结局与地点能力继续沿用。';
  }

  /* 51053 重返迷失时空：按官方卡面替换场景 2a/密谋 3a，加入赛斯·毕晓普与 4 张新地点。 */
  function install51053ReturnSetup(sc) {
    var edge = '02321';
    var other = '02320';
    var cracks = '02324';
    var locByCard = {};
    Object.keys(sc.locations || {}).forEach(function (id) {
      var cid = String(sc.locations[id].cardId || '');
      if (cid && !locByCard[cid]) locByCard[cid] = id;
    });
    var l57 = locByCard['51057'];
    var l58 = locByCard['51058'];
    var l59 = locByCard['51059'];
    var l60 = locByCard['51060'];
    if (!l57 || !l58 || !l59 || !l60) return;
    sc.how = '重返版官方流程：沿用《迷失时空》的幕与议程，宇宙边缘换为 51057 时间之外、51058–51060 三处新地点（开局放在一边，随事件入场）；'
      + '第三幕推进时移除宇宙边缘并把时间缝隙放入场；赛斯·毕晓普 5/5、4 血、反击、精英；遭遇组按官方接入「辽阔无边／帷幕彼端／世外诡影／提供力量」。';

    // 第三幕推进时“将宇宙的边缘从游戏中移除，并将时间缝隙放入场”。
    var oldActAdvanced = sc.hooks && sc.hooks.actAdvanced;
    sc.hooks.actAdvanced = function (state, p) {
      if (oldActAdvanced) oldActAdvanced(state, p);
      if (!state || !p || p.from !== 3) return;
      if (state.locations[edge]) {
        if (E.helpers.runScenarioHook) E.helpers.runScenarioHook(state, 'locationLeftPlay', { location: state.locations[edge], inv: state.inv });
        delete state.locations[edge];
      }
      var gaps = state.locations['02322'];
      if (gaps) { gaps.inPlay = true; gaps.revealed = true; }
    };

    E.registerContent({
      enemies: {
        rt51053Seth: {
          card: '51056', name: '赛斯·毕晓普', fight: 5, evade: 5, health: 4,
          damage: 1, horror: 1, retaliate: true, elite: true,
          traits: '类人. 怪物. 异形. 精英'
        }
      }
    });
    sc.enemies = Object.assign(sc.enemies || {}, { rt51053Seth: E.ENEMIES.rt51053Seth });

    // 本剧本遭遇到的四张官方诡计：补齐涌动/险境标记与显现效果。
    sc.encounters = (sc.encounters || []).slice();
    (function () {
      var vast = sc.encounters.filter(function (x) { return x && x.key === 'oa_t_02311_02333'; })[0];
      if (vast) {
        vast.cardId = '02333'; vast.name = '辽阔无边'; vast.type = 'treachery'; vast.effect = 'rt51053Vast';
        vast.surgeIf = 'noOtherworld';
      }
      function findEntry(cid) {
        return sc.encounters.filter(function (x) { return x && (x.cardId === cid || x.id === cid || x.key === cid); })[0];
      }
      function ensure(cid, patch) {
        var e = findEntry(cid);
        if (!e) {
          e = { key: 'rt51053_' + cid, cardId: cid, id: cid, type: 'treachery' };
          sc.encounters.push(e);
        }
        Object.keys(patch).forEach(function (k) { e[k] = patch[k]; });
      }
      ensure('02333', { name: '辽阔无边', effect: 'rt51053Vast', surgeIf: 'noOtherworld' });
      ensure('02084', { name: '帷幕彼端', effect: 'rt51053Veil', surge: true });
      ensure('02101', { name: '世外诡影', effect: 'rt51053Shadows', peril: true });
      ensure('01178', { name: '提供力量', effect: 'rt51053OfferPower', peril: true });
    })();

    function rt51053OtherworldCount(state) {
      return Object.keys(state.locations || {}).filter(function (id) {
        var l = state.locations[id];
        return l && l.inPlay !== false && /异次元/.test(String(l.traits || ''));
      }).length;
    }

    E.registerEncounterEffect('rt51053Vast', function (state, card, rng, inv) {
      if (!inv) return;
      var n = Math.min(5, rt51053OtherworldCount(state));
      if (n === 0) {
        E.helpers.log(state, '场上没有异次元地点，辽阔无边获得涌动。');
        if (E.helpers.drawEncounter) E.helpers.drawEncounter(state, inv);
        return;
      }
      E.helpers.runTestThen(state, 'will', n, rng, { inv: inv }, function (ok, diff) {
        if (ok) return;
        var d = Math.max(1, Number(diff) || 1);
        E.helpers.takeHorror(state, inv, d, { direct: true });
      });
    });

    E.registerEncounterEffect('rt51053Veil', function (state, card, rng, inv) {
      if (!inv) return;
      inv.threats = inv.threats || [];
      if (!inv.threats.some(function (t) { return t && t.kind === 'rt51053Veil'; })) {
        inv.threats.push({ kind: 'rt51053Veil', cardId: '02084', name: '帷幕彼端',
          text: '强制：如果你的牌库没有卡牌，受到 10 点伤害并弃掉此卡。' });
        E.helpers.log(state, inv.name + ' 的威胁区出现帷幕彼端。');
      }
    });

    E.registerEncounterEffect('rt51053Shadows', function (state, card, rng, inv) {
      if (!inv) return;
      var picks = [];
      var first = !state._rt51053ShadowsThisPhase;
      state._rt51053ShadowsThisPhase = true;
      state.pendingChoice = {
        id: 'rt51053-shadows', inv: inv.id, invName: inv.name,
        title: '世外诡影', text: '选择一种卡牌类型，每位调查员弃掉手牌中该类型的每张卡牌。',
        options: [{ key: 'asset', label: '支援' }, { key: 'event', label: '事件' }, { key: 'skill', label: '技能' }],
        multi: !first, max: first ? 1 : 2, picks: picks
      };
    });

    E.registerEncounterEffect('rt51053OfferPower', function (state, card, rng, inv) {
      if (!inv) return;
      state.pendingChoice = {
        id: 'rt51053-offer', inv: inv.id, invName: inv.name,
        title: '提供力量', text: '选择一项：抽取 2 张卡牌并在当前密谋上放置 2 个毁灭；或受到 2 点恐惧。',
        options: [{ key: 'draw', label: '抽 2 张牌，密谋 +2 毁灭' }, { key: 'horror', label: '受到 2 点恐惧' }]
      };
    });

    var oldChoice51053 = sc.hooks && sc.hooks.choiceResolved;
    sc.hooks = sc.hooks || {};
    sc.hooks.choiceResolved = function (state, p) {
      if (oldChoice51053) oldChoice51053(state, p);
      if (!p) return;
      if (p.id === 'rt51053-offer') {
        var inv1 = (state.players || []).filter(function (x) { return x.id === p.inv; })[0];
        if (!inv1) return;
        if (p.choice === 'draw') {
          for (var i = 0; i < 2; i++) if (E.helpers.drawCard) E.helpers.drawCard(state, inv1);
          if (state.agenda) state.agenda.doom = (Number(state.agenda.doom) || 0) + 2;
          E.helpers.log(state, inv1.name + ' 抽取 2 张卡牌，当前密谋放置 2 个毁灭。');
        } else {
          E.helpers.takeHorror(state, inv1, 2, { direct: true });
          E.helpers.log(state, inv1.name + ' 受到 2 点恐惧。');
        }
        return;
      }
      if (p.id === 'rt51053-shadows') {
        var types = Array.isArray(p.choices) ? p.choices : [p.choice];
        types = types.filter(Boolean);
        if (!types.length) return;
        (state.players || []).forEach(function (pl) {
          if (pl.defeated || pl.resigned) return;
          var keep = [], drop = [];
          (pl.hand || []).forEach(function (c) {
            if (types.indexOf(String(c.type || '')) >= 0) drop.push(c); else keep.push(c);
          });
          pl.hand = keep;
          pl.discard = (pl.discard || []).concat(drop);
          if (drop.length) E.helpers.log(state, pl.name + ' 弃掉 ' + drop.length + ' 张手牌。');
        });
      }
    };

    [l57, l58, l59, l60].forEach(function (id) {
      var l = sc.locations[id];
      l.returnToCardId = String(l.cardId || '');
      if (id === l57) {
        l.shroud = 9; l.clues = 0; l.cluesFixed = true;
        l.inPlay = true; l.revealed = true;
        l.links = [edge, other];
        l.traits = '异界';
      } else {
        l.inPlay = false; l.revealed = false;
        l.links = [l57].concat((l.links || []).filter(function (x) { return x !== l57; }));
        if (id === l58) { l.shroud = 3; l.clues = 1; }
        if (id === l59) { l.shroud = 3; l.clues = 4; }
        if (id === l60) { l.shroud = 3; l.clues = 1; }
      }
    });

    sc.setup = (sc.setup || []).slice();
    sc.setup.push({ op: 'inPlay', cards: [l58, l59, l60], value: false });
    sc.setup.push({ op: 'spawnEnemy', enemy: 'yog', loc: l57 });

    sc._actSpec = (sc._actSpec || sc.act || []).slice();
    var baseAct2 = sc._actSpec[1] || sc.act[1];
    sc.act = (sc.act || []).slice();
    sc.act[1] = {
      id: '51055', cardId: '51055', name: '超越领域(版本二)', label: '超越领域(版本二)', clues: 0,
      autoAdvance: { enter: edge },
      action: {
        label: '行动：弃遭遇牌库顶 3 张，选择其中一张地点并结算其显现',
        can: function () { return null; },
        use: function (state, inv) {
          var drawn = [];
          for (var i = 0; i < 3; i++) {
            if (!(state.encounter.deck || []).length) break;
            drawn.push(state.encounter.deck.shift());
          }
          drawn.forEach(function (c) { state.encounter.discard.push(c); });
          var locs = drawn.filter(function (c) {
            return c && String(c.type || '') === 'location' && (c.id === '51058' || c.id === '51059' || c.id === '51060');
          });
          if (!locs.length) { H.log(state, '弃掉的 3 张里没有新地点。'); return; }
          state.pendingChoice = {
            id: 'rt51053-act2-location', inv: inv.id, invName: inv.name,
            title: '选择一张地点结算显现', text: '从弃掉的牌里选择一张地点放置入场。',
            options: locs.map(function (c) { return { key: String(c.id), label: c.name || c.id }; })
          };
        }
      },
      onAdvance: [{ if: { flag: 'ritualCompleted' }, then: [{ spawn: { enemy: 'rt51053Seth', at: edge } }, { log: '赛斯·毕晓普在宇宙的边缘等着你们。' }] }]
    };
    sc._actSpec[1] = sc.act[1];

    sc._agendaSpec = (sc._agendaSpec || sc.agenda || []).slice();
    sc.agenda = (sc.agenda || []).slice();
    var v2Agenda = {
      id: '51054', cardId: '51054', name: '突破(版本二)', label: '突破(版本二)', stage: 3, doom: 6,
      text: '强制：你因遭遇卡效果移动到一个地点后，受到 1 点恐惧。',
      onAdvance: []
    };
    sc._agendaSpec[2] = v2Agenda;
    sc.agenda[2] = v2Agenda;

    var oldGate = sc.moveGate;
    sc.moveGate = function (state, inv, from, to, how) {
      if (oldGate) {
        var gate = oldGate(state, inv, from, to, how);
        if (gate === false || gate === 'blocked' || typeof gate === 'string') return gate;
      }
      if (!from || !to || !inv || state.phase === 'ended') return;
      var dims = ['02320', '02321', '02322', '02324', '02325', '02326', '02327', '02328'];
      if (state.locations[l57] && how === 'effect' && dims.indexOf(to.id) >= 0 && !state.flags.rt51053ForcedBypass) {
        if (from.id === l57) { H.log(state, '彼端领域：强制移动改为留在彼端领域。'); return false; }
        state.flags.rt51053ForcedBypass = true;
        H.moveInvestigator(state, inv, l57, { via: 'effect' });
        state.flags.rt51053ForcedBypass = false;
        return false;
      }
      if (from.id === l57 && !state.flags.rt51053LeaveBypass) {
        if (state.pendingChoice) return false;
        offer(state, inv, 'rt51053-51057-leave', '离开彼端领域', '额外费用：检定意志(3)或敏捷(3)。失败则取消移动。',
          [{ key: 'will', label: '意志(3)' }, { key: 'agi', label: '敏捷(3)' }], { toId: to.id });
        return false;
      }
    };

    var oldSetup = sc.hooks && sc.hooks.setup;
    sc.hooks.setup = function (state, p) {
      if (oldSetup) oldSetup(state, p);
      state.flags = state.flags || {};
      [l58, l59, l60].forEach(function (id) {
        if (state.locations[id]) { state.locations[id].inPlay = false; state.locations[id].revealed = false; }
      });
      if (state.locations[l57]) { state.locations[l57].inPlay = true; state.locations[l57].revealed = true; }
      if (state.agenda && state.agenda.stages && state.agenda.stages.length >= 3) {
        state.agenda.stages[2] = Object.assign({}, v2Agenda);
      }
      state.actDefs = (sc.act || []).slice();
      if (!state.flags.ritualCompleted) {
        state.actDefs[1] = Object.assign({}, baseAct2 || {});
        state.howExtra = '仪式未完成：场景 2a 使用基础版《超越领域》，不放置赛斯·毕晓普。';
      } else {
        state.howExtra = '仪式已完成：场景 2a 使用 51055《超越领域(版本二)》，进入宇宙的边缘后生成赛斯·毕晓普。';
      }
    };

    function livingHere(state, id) {
      return H.livingPlayers(state).filter(function (p) { return p.location === id; });
    }
    function shuffle(list) {
      for (var i = list.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = list[i]; list[i] = list[j]; list[j] = t;
      }
      return list;
    }
    function offer(state, inv, id, title, text, options, data) {
      if (state.pendingChoice) return;
      state.pendingChoice = {
        id: id, inv: inv && inv.id, invName: inv ? inv.name : '',
        title: title, text: text, options: options, data: data || null
      };
    }
    function purgeEncounter(state, cardId) {
      ['deck', 'discard', 'hand'].forEach(function (k) {
        if (!state.encounter || !Array.isArray(state.encounter[k])) return;
        state.encounter[k] = state.encounter[k].filter(function (c) { return String(c && (c.id || c.cardId || c)) !== String(cardId); });
      });
    }
    function revealNewLocation(state, inv, id, card) {
      var l = state.locations[id];
      if (!l) return;
      purgeEncounter(state, card && (card.id || card.cardId));
      l.inPlay = true; l.revealed = true;
      H.log(state, '显现：' + l.name + ' 放置入场。');
      if (id === l58) {
        for (var i = 0; i < 3 && inv && inv.deck && inv.deck.length; i++) inv.discard.push(inv.deck.pop());
        H.log(state, inv.name + ' 弃掉牌库顶 3 张。');
      } else if (id === l59) {
        offer(state, inv, 'rt51053-51059-reveal', '高耸辉地：放置毁灭或受伤',
          '在高耸辉地上放置 1 个毁灭标记，或受到 2 点伤害。',
          [{ key: 'doom', label: '放置 1 个毁灭标记' }, { key: 'damage', label: '受到 2 点伤害' }], { loc: id });
      } else if (id === l60) {
        var crackLoc = state.locations[cracks];
        if (crackLoc) discardReturnLocation(state, cracks, '02324');
        else purgeEncounter(state, cracks);
        H.log(state, '不稳定的漩涡：若可能，已弃掉一张「空间裂缝」。');
      }
    }

    function discardReturnLocation(state, id, cardId) {
      var l = state.locations[id];
      if (!l) return;
      l.inPlay = false;
      l.revealed = false;
      l.clues = Number(l.clues0) || 0;
      l.doom = 0;
      Object.keys(state.locations || {}).forEach(function (k) {
        state.locations[k].links = (state.locations[k].links || []).filter(function (x) { return x !== id; });
      });
      state.encounter = state.encounter || {};
      state.encounter.discard = state.encounter.discard || [];
      if (!state.encounter.discard.some(function (c) { return String(c && (c.id || c.cardId || c)) === String(cardId); })) {
        state.encounter.discard.push({
          key: 'rt51053_' + cardId, id: cardId, name: l.name,
          type: 'location', traits: '异界. 异次元', effect: 'rt51053_' + cardId
        });
      }
      H.log(state, l.name + ' 被弃掉，进入遭遇弃牌堆。');
    }

    [['51058', l58], ['51059', l59], ['51060', l60]].forEach(function (pair) {
      var cardId = pair[0];
      var effect = 'rt51053_' + cardId;
      E.registerEncounterEffect(effect, function (state, c, rng, inv) {
        revealNewLocation(state, inv || state.inv, pair[1], c);
      });
      var item = {
        key: 'rt51053_' + cardId, id: cardId,
        name: (sc.locations[pair[1]] && sc.locations[pair[1]].name) || cardId,
        type: 'location', traits: '异界. 异次元', effect: effect
      };
      sc.encounters = (sc.encounters || []).filter(function (e) {
        return !(e && (String(e.id) === cardId || String(e.key) === item.key));
      });
      sc.encounters.push(item);
    });
    sc.encounters = (sc.encounters || []).filter(function (e) {
      return !(e && (e.name === '低语' || e.name === '阴影中的手'));
    });

    var oldTest = sc.hooks && sc.hooks.testResolved;
    sc.hooks.testResolved = function (state, p) {
      if (oldTest) oldTest(state, p);
      if (!p || p.success || !p.inv || p.inv.location !== l59) return;
      if (state.pendingChoice) return;
      offer(state, p.inv, 'rt51053-51059-fail', '高耸辉地：检定失败',
        '将高耸辉地的一个线索翻至毁灭标记面，或弃掉高耸辉地。',
        [{ key: 'doom', label: '翻 1 个线索为毁灭' }, { key: 'discard', label: '弃掉高耸辉地' }], { loc: l59 });
    };

    var oldEnter = sc.hooks && sc.hooks.enterLocation;
    sc.hooks.enterLocation = function (state, p) {
      if (oldEnter) oldEnter(state, p);
      if (!p || !p.inv || p.via !== 'effect') return;
      if (state.agenda && state.agenda.stage === 3) H.takeHorror(state, p.inv, 1);
    };
    var oldLeave = sc.hooks && sc.hooks.leaveLocation;
    sc.hooks.leaveLocation = function (state, p) {
      if (oldLeave) oldLeave(state, p);
      var inv = p && p.inv, from = p && p.from;
      if (!inv || !from || from.id !== l58 || state.flags.rt51053LeaveBypass || state.pendingChoice) return;
      offer(state, inv, 'rt51053-51058-leave', '离开难以理解的阶梯', '受到 2 点恐惧，或弃掉难以理解的阶梯。',
        [{ key: 'horror', label: '受到 2 点恐惧' }, { key: 'discard', label: '弃掉该地点' }],
        { toId: p.to && p.to.id });
    };
    sc.hooks.encounterMoved = function (state, p) {
      if (!p || !p.inv) return;
      if (state.agenda && state.agenda.stage === 3) H.takeHorror(state, p.inv, 1);
    };

    var oldAttack = sc.hooks && sc.hooks.enemyAttacked;
    sc.hooks.enemyAttacked = function (state, p) {
      if (oldAttack) oldAttack(state, p);
      var e = p && p.enemy;
      if (!e || e.name !== '赛斯·毕晓普' || !p.target || state.phase !== 'enemy' || state.pendingChoice) return;
      offer(state, p.target, 'rt51053-seth-attack', '赛斯·毕晓普攻击后',
        '本次攻击后移动到另一个次元，或本次攻击额外造成 2 点伤害。',
        [{ key: 'move', label: '移动到另一个次元' }, { key: 'damage', label: '额外受到 2 点伤害' }],
        { targetId: p.target.id });
    };

    function devour(state) {
      var seth = (state.enemies || []).find(function (e) { return e && e.name === '赛斯·毕晓普' && e.health > 0; });
      var yog = (state.enemies || []).find(function (e) { return e && e.name === '犹格·索托斯' && e.health > 0; });
      if (!seth || !yog || seth.location !== yog.location) return;
      state.enemies = state.enemies.filter(function (e) { return e !== seth; });
      yog.health = Math.min(Number(yog.maxHealth) || 999, (Number(yog.health) || 0) + 6);
      H.log(state, '赛斯·毕晓普被犹格·索托斯完全吞噬，移除赛斯并治愈犹格 6 点伤害。');
    }
    var oldEnemyMoved = sc.hooks && sc.hooks.enemyMoved;
    sc.hooks.enemyMoved = function (state, p) {
      if (oldEnemyMoved) oldEnemyMoved(state, p);
      devour(state);
    };
    var oldAgendaAdv = sc.hooks && sc.hooks.agendaAdvanced;
    sc.hooks.agendaAdvanced = function (state, p) {
      if (oldAgendaAdv && !(p && p.from === 3 && p.stage === 4)) oldAgendaAdv(state, p);
      if (!p || p.from !== 3 || p.stage !== 4) return;
      var yog = (state.enemies || []).find(function (e) { return e.name === '犹格·索托斯' && e.health > 0; });
      var target = state.locations[edge] && state.locations[edge].inPlay !== false ? edge : other;
      if (yog) { yog.location = target; H.log(state, '犹格·索托斯移动到' + state.locations[target].name + '。'); }
      if (state.locations[l57]) {
        state.gameRemoved = state.gameRemoved || [];
        if (state.gameRemoved.indexOf('51057') < 0) state.gameRemoved.push('51057');
        delete state.locations[l57];
        H.log(state, '彼端领域从游戏中移除。');
      }
      Object.keys(state.locations || {}).forEach(function (id) {
        state.locations[id].links = (state.locations[id].links || []).filter(function (x) { return x !== l57; });
      });
      devour(state);
    };
    var oldActAdv = sc.hooks && sc.hooks.actAdvanced;
    sc.hooks.actAdvanced = function (state, p) {
      if (oldActAdv) oldActAdv(state, p);
      if (!p || p.from !== 2 || p.stage !== 3 || !state.flags || !state.flags.ritualCompleted) return;
      if ((state.enemies || []).some(function (e) { return e.name === '赛斯·毕晓普'; })) return;
      var edgeOn = state.locations[edge] && state.locations[edge].inPlay !== false;
      E.runOps(state, state.inv, [{ spawn: { enemy: 'rt51053Seth', at: edgeOn ? edge : other } }, { log: '赛斯·毕晓普在宇宙的边缘等着你们。' }], { location: state.locations[edge] || state.locations[other] });
    };

    var oldBlock = sc.hooks && sc.hooks.enemyDamageBlocked;
    sc.hooks.enemyDamageBlocked = function (state, p) {
      if (oldBlock) oldBlock(state, p);
      var e = p && p.enemy;
      if (e && e.name === '犹格·索托斯') {
        p.blocked = true;
        H.log(state, '犹格·索托斯不能受到伤害。');
      }
    };
    E.registerHook('enemyWouldMove', function (state, p) {
      if (!state || state.scenario !== 'oa_51053') return;
      var e = p && p.enemy;
      if (e && e.name === '犹格·索托斯' && e.location === l57 && state.locations[l57]) {
        p.blocked = true;
        H.log(state, '犹格·索托斯不能离开彼端领域。');
        return;
      }
      if (e && p.to === other && e.location !== l57 && state.locations[l57]
        && !(state.flags && state.flags.rt51053ForcedBypass)) {
        p.to = l57;
        H.log(state, '彼端领域：强制移动改为移动到彼端领域。');
      }
    });

    var oldTurnEnd = sc.hooks && sc.hooks.playerTurnEnd;    sc.hooks.playerTurnEnd = function (state, p) {
      if (oldTurnEnd) oldTurnEnd(state, p);
      var inv = p && p.inv;
      if (!inv || inv.location !== l60 || state.pendingChoice) return;
      offer(state, inv, 'rt51053-51060-end', '不稳定的漩涡：回合结束',
        '抽取遭遇牌库顶的牌，或将不稳定的漩涡洗入遭遇牌库。',
        [{ key: 'draw', label: '抽取遭遇牌库顶' }, { key: 'shuffle', label: '洗回遭遇牌库' }], { loc: l60 });
    };

    var oldChoice = sc.hooks && sc.hooks.choiceResolved;
    sc.hooks.choiceResolved = function (state, p) {
      if (oldChoice) oldChoice(state, p);
      if (!p) return;
      var id = p.id;
      var choice = p.choice;
      if (id === 'rt51053-act2-location') {
        var pick = String(choice);
        var pickId = Object.keys(state.locations).find(function (k) {
          return String(state.locations[k].cardId) === pick;
        });
        if (pickId) revealNewLocation(state, H.livingPlayers(state)[0] || state.inv, pickId, { id: pick });
      } else if (id === 'rt51053-51059-reveal') {
        var loc59 = state.locations[l59];
        var owner59 = H.livingPlayers(state).find(function (x) { return x.id === p.invId; }) || state.inv;
        if (!loc59) return;
        if (choice === 'doom') { loc59.doom = (Number(loc59.doom) || 0) + 1; H.log(state, '高耸辉地放置 1 个毁灭。'); }
        else H.takeDamage(state, owner59, 2);
      } else if (id === 'rt51053-51059-fail') {
        var l59b = state.locations[l59];
        if (!l59b) return;
        if (choice === 'doom') {
          l59b.clues = Math.max(0, (Number(l59b.clues) || 0) - 1);
          l59b.doom = (Number(l59b.doom) || 0) + 1;
          H.log(state, '高耸辉地：1 个线索翻为毁灭。');
        } else {
          discardReturnLocation(state, l59, '51059');
        }
      } else if (id === 'rt51053-51057-leave' || id === 'rt51053-51058-leave') {
        var mover = H.livingPlayers(state).find(function (x) { return x.id === (p.invId || (state.pendingChoice && state.pendingChoice.inv)); }) || state.inv;
        var toId = p.data && p.data.toId;
        if (!mover || !toId) return;
        if (id === 'rt51053-51058-leave') {
          if (choice === 'horror') H.takeHorror(state, mover, 2);
          else discardReturnLocation(state, l58, '51058');
        } else {
          H.runTestThen(state, choice === 'agi' ? 'agi' : 'will', 3, Math.random, { inv: mover }, function (ok) {
            if (!ok) { H.log(state, '彼端领域：检定失败，移动取消。'); return; }
            state.flags.rt51053LeaveBypass = true;
            state.flags.rt51053ForcedBypass = true;
            H.moveInvestigator(state, mover, toId, { via: 'effect' });
            state.flags.rt51053LeaveBypass = false;
            state.flags.rt51053ForcedBypass = false;
          });
        }
      } else if (id === 'rt51053-seth-attack') {
        var target = H.livingPlayers(state).find(function (x) { return x.id === (p.data && p.data.targetId); });
        if (!target) return;
        if (choice === 'damage') { H.takeDamage(state, target, 2); H.log(state, '赛斯·毕晓普的攻击额外造成 2 点伤害。'); }
        else {
          target.location = state.locations[l57] && state.locations[l57].inPlay !== false ? l57 : other;
          H.log(state, target.name + ' 被赛斯·毕晓普推到' + state.locations[target.location].name + '。');
        }
      } else if (id === 'rt51053-51060-end') {
        var l60b = state.locations[l60];
        if (!l60b) return;
        if (choice === 'draw') H.drawEncounter(state, Math.random, H.livingPlayers(state).find(function (x) { return x.id === p.invId; }) || state.inv);
        else {
          var card = { key: 'rt51053_51060', id: '51060', name: l60b.name, type: 'location', effect: 'rt51053_51060' };
          state.encounter.deck = state.encounter.deck || [];
          state.encounter.deck.push(card);
          shuffle(state.encounter.deck);
          var l60c = state.locations[l60];
          if (l60c) {
            l60c.inPlay = false;
            l60c.revealed = false;
            l60c.clues = 1;
            l60c.doom = 0;
          }
          H.log(state, '不稳定的漩涡洗回遭遇牌库。');
        }
      }
    };

    installNaomiAsset(sc);
    sc.how = (sc.how || '') + ' 51053 重返版本：密谋 3a 替换为 51054《突破(版本二)》，'
      + '场景 2a 在仪式完成时替换为 51055《超越领域(版本二)》并在进入宇宙的边缘后生成赛斯·毕晓普；'
      + '51057《彼端领域》设置时入场并生成犹格·索托斯，犹格在此不能受伤/离开；'
      + '51058–51060 为显现地点，分别弃牌库顶 3 张、放毁灭或受伤、弃空间裂缝。';
  }

  function install(key) {
    var ret = E.SCENARIOS[key];
    var baseKey = RETURN_TO_BASE[key];
    var base = E.SCENARIOS[baseKey];
    if (!ret || !base || !base.act || !base.act.length) return null;

    var merged = {};
    Object.keys(base).forEach(function (k) { merged[k] = base[k]; });
    Object.keys(ret).forEach(function (k) {
      if (k !== 'locations' && k !== 'act' && k !== 'agenda' && k !== 'actAll' && k !== 'agendaAll'
        && k !== 'hooks' && k !== 'on' && k !== 'setup' && k !== 'encounters' && k !== 'resolutions'
        && k !== 'locationAbilities' && k !== '_locSpec') merged[k] = ret[k];
    });
    INHERIT_FIELDS.forEach(function (k) {
      if (base[k] !== undefined) merged[k] = base[k];
    });

    merged.id = ret.id || key;
    merged.cardId = ret.cardId || merged.cardId;
    merged.chapter = ret.chapter || merged.chapter;
    merged.campaign = ret.campaign || merged.campaign;
    merged.name = ret.name || merged.name;
    merged.subtitle = ret.subtitle || merged.subtitle;
    merged.englishName = ret.englishName || merged.englishName;
    merged.order = ret.order || merged.order;
    merged.xp = ret.xp != null ? ret.xp : merged.xp;
    merged.intro = ret.intro || merged.intro;
    merged.how = '重返版：沿用基础剧本《' + base.name + '》的手工章节机制、结局与地点能力；'
      + '重返新增地点与遭遇已并入地图，新增地点按同名基础地点或起点补接。'
      + (ret.how ? ' 重返卡面：' + ret.how : '');
    merged.returnToOf = base.key || baseKey;
    merged.returnToInherited = true;
    merged.fidelity = 'manual';

    merged.hooks = Object.assign({}, merged.hooks || {});
    merged.locationAbilities = Object.assign({}, merged.locationAbilities || {});
    var added = mergeReturnLocations(merged, ret, key, key === 'oa_51020' || key === 'oa_51025' || key === 'oa_54017' || key === 'oa_54024' || key === 'oa_50032a');
    if (added.length) merged.returnToAddedLocations = added;
    if (key === 'oa_50011') install50011ReturnSetup(merged);
    if (key === 'oa_50025') install50025ReturnSetup(merged);
    if (key === 'oa_51020') install51020ReturnSetup(merged);
    merged.returnToLocationCards = {};
    (merged.returnToReplacedLocations || []).forEach(function (x) {
      merged.returnToLocationCards[String(x.cardId)] = x.id;
    });
    added.forEach(function (id) {
      var cardId = String(merged.locations[id].cardId || '');
      if (cardId) merged.returnToLocationCards[cardId] = id;
    });
    if (ret.encounters && ret.encounters.length) {
      var baseEnc = (merged.encounters || []).slice();
      var seenEnc = {};
      baseEnc.forEach(function (e) { seenEnc[String(e.id || e.name)] = true; });
      (ret.encounters || []).forEach(function (e) {
        var ek = String(e.id || e.name);
        if (!seenEnc[ek]) { baseEnc.push(e); seenEnc[ek] = true; }
      });
      merged.encounters = baseEnc;
    }
    if (key === 'oa_51025') install51025ReturnSetup(merged);
    if (key === 'oa_51015') install51015ReturnSetup(merged);
    if (key === 'oa_50032a') install50032ReturnSetup(merged);
    if (key === 'oa_51012') install51012ReturnSetup(merged);
    if (key === 'oa_51032') install51032ReturnSetup(merged);
    if (key === 'oa_51041') install51041ReturnSetup(merged);
    if (key === 'oa_51047') install51047ReturnSetup(merged);
    if (key === 'oa_51053') install51053ReturnSetup(merged);
    merged.official = ret.official || merged.official;
    merged.officialLocationCards = ret.officialLocationCards || merged.officialLocationCards;
    merged.next = null;
    if (base.next && BASE_TO_RETURN[base.next] && BASE_TO_RETURN[base.next] !== key) {
      merged.next = BASE_TO_RETURN[base.next];
    }
    if (ret && merged.setup) ret.setup = merged.setup;
    E.SCENARIOS[key] = merged;
    return merged;
  }

  Object.keys(RETURN_TO_BASE).forEach(install);

  /* 52014《重返谢幕》：六版第二幕、剧院休息室/道具间、伯爵夫人与皇家密使警告。 */
  (function install52014ReturnContent() {
    var sc = E.SCENARIOS.oa_52014;
    if (!sc) return;
    sc.hooks = Object.assign({}, sc.hooks || {});
    var LOUNGE = 'oa_52014_rt_oa_52014_52018';
    var PROP = 'oa_52014_rt_oa_52014_52019';
    var SIX_ACTS = ['03047a', '03047b', '03047c', '52015', '52016', '52017'];

    function shuffle(list) {
      var r = Math.random;
      for (var i = list.length - 1; i > 0; i--) {
        var j = Math.floor(r() * (i + 1));
        var t = list[i]; list[i] = list[j]; list[j] = t;
      }
      return list;
    }
    function horrorAt(state, id, n) {
      var loc = state.locations[id];
      if (loc) loc.ccHorror = Math.max(0, (Number(loc.ccHorror) || 0) + (Number(n) || 0));
    }

    if (sc.locations[LOUNGE]) {
      sc.locations[LOUNGE].inPlay = false;
      sc.locations[LOUNGE].revealed = false;
      sc.locations[LOUNGE].links = ['03050'];
      sc.locations[LOUNGE].text = '揭示后：把遭遇弃牌堆洗回遭遇牌库，查找最顶上2张隐藏卡秘密加入手牌，然后混洗。';
    }
    if (sc.locations[PROP]) {
      sc.locations[PROP].inPlay = false;
      sc.locations[PROP].revealed = false;
      sc.locations[PROP].links = ['03052'];
      sc.locations[PROP].concealed = 7;
      sc.locations[PROP].shroud = 7;
      sc.locations[PROP].text = '隐蔽7：调查时每有1恐惧隐蔽-1；调查检定失败后受1恐惧。';
    }
    if (sc.locations['03049']) {
      sc.locations['03049'].links = (sc.locations['03049'].links || []).filter(function (x) { return x !== LOUNGE && x !== PROP; });
    }

    var baseEnter = sc.hooks.enterLocation;
    var basePreMove = sc.hooks.preMove;
    var baseTurnEnd = sc.hooks.playerTurnEnd;
    var baseShroudModifier = sc.shroudModifier;
    function placeDoorways(state, lobby) {
      var id = lobby ? '03050' : '03052';
      var loc = state.locations[id];
      if (!loc || loc.ccDoorwaysDone) return;
      loc.ccDoorwaysDone = true;
      var pool = lobby ? ['03053', '03054', '03055', LOUNGE] : ['03056', '03057', '03058', PROP];
      shuffle(pool);
      var picks = pool.slice(0, 2);
      picks.forEach(function (pid) {
        var p = state.locations[pid];
        if (!p) return;
        p.inPlay = true;
        p.revealed = true;
        p.links = [id];
        loc.links = loc.links || [];
        if (loc.links.indexOf(pid) < 0) loc.links.push(pid);
      });
      E.helpers.log(state, (lobby ? '前厅' : '后台') + '揭示：' + picks.map(function (pid) { return state.locations[pid].name; }).join('、') + '入场。');
    }

    sc.hooks.enterLocation = function (state, payload) {
      if (!payload || !payload.inv) return;
      var to = payload.location;
      var from = payload.from;
      if (!to) return;
      var needLobby = to.id === '03050' && !to.ccDoorwaysDone;
      var needBack = to.id === '03052' && !to.ccDoorwaysDone;
      if (needLobby) to.ccDoorwaysDone = true;
      if (needBack) to.ccDoorwaysDone = true;
      if (baseEnter) baseEnter(state, payload);
      if (needLobby) {
        to.ccDoorwaysDone = false;
        placeDoorways(state, true);
      }
      if (needBack) {
        to.ccDoorwaysDone = false;
        placeDoorways(state, false);
      }
      if (to.id === LOUNGE && !to.rtRevealDone) {
        to.rtRevealDone = true;
        var ec = state.encounter || (state.encounter = {});
        ec.deck = (ec.deck || []).concat(ec.discard || []);
        ec.discard = [];
        var hidden = [];
        for (var i = 0; i < 2 && ec.deck.length; i++) {
          var card = ec.deck.shift();
          if (String(card.cardId) === '03084a' || String(card.cardId) === '03084b'
            || String(card.cardId) === '03084c' || String(card.cardId) === '03084d') hidden.push(card);
          else ec.discard.push(card);
        }
        hidden.forEach(function (c) { payload.inv.hand.push(String(c.cardId)); });
        ec.deck = ec.deck.concat(ec.discard.splice(0));
        shuffle(ec.deck);
        E.helpers.log(state, '剧院休息室：弃牌堆洗回牌库，查找牌库顶2张隐藏卡秘密加入手牌。');
      }
      if (from && Number(from.ccHorror) > 0 && from.ccHazard === 'e'
        && !(from.ccHazardRound != null && Number(from.ccHazardRound) === Number(state.round))) {
        from.ccHazardRound = state.round;
        E.helpers.runTestThen(state, 'will', 4, state.rng || Math.random, { inv: payload.inv, label: '缠结蔓生的植物' }, function (ok) {
          if (!ok) {
            var assets = (payload.inv.assetInstances || []).filter(function (a) {
              var c = E.CARDS[a.id] || {};
              return /道具|盟友|Item|Ally/.test(String(c.traits || ''));
            });
            if (assets.length) {
              var drop = assets[0];
              payload.inv.assetInstances = payload.inv.assetInstances.filter(function (a) { return a !== drop; });
              payload.inv.assets = (payload.inv.assets || []).filter(function (id) { return id !== drop.id; });
              E.helpers.log(state, '植物：' + payload.inv.name + ' 弃掉 ' + ((E.CARDS[drop.id] && E.CARDS[drop.id].name) || drop.id) + '。');
            } else {
              E.helpers.takeDamage(state, payload.inv, 2);
              E.helpers.log(state, '植物：' + payload.inv.name + ' 没有道具/盟友，受到2点伤害。');
            }
          }
        });
      }
    };

    sc.hooks.preMove = function (state, inv, from, to) {
      if (basePreMove) basePreMove(state, inv, from, to);
      if (!from || Number(from.ccHorror) <= 0 || from.ccHazard !== 'd') return;
      if (from.ccHazardRound != null && Number(from.ccHazardRound) === Number(state.round)) {
        delete from.preMoveTest;
        return;
      }
      from.ccHazardRound = state.round;
      from.preMoveTest = { stat: 'will', difficulty: 3, onFailText: '迷雾：本次移动取消' };
    };

    sc.hooks.playerTurnEnd = function (state, payload) {
      if (baseTurnEnd) baseTurnEnd(state, payload);
      var inv = payload && payload.inv;
      if (!inv || inv.defeated) return;
      var loc = state.locations[inv.location];
      if (!loc || Number(loc.ccHorror) <= 0 || loc.ccHazard !== 'f') return;
      if (loc.ccHazardRound != null && Number(loc.ccHazardRound) === Number(state.round)) return;
      loc.ccHazardRound = state.round;
      E.helpers.runTestThen(state, 'will', 2, state.rng || Math.random, { inv: inv, label: '陌生人的尖叫' }, function (ok) {
        if (!ok) {
          E.helpers.takeHorror(state, inv, 1);
          E.helpers.log(state, '尖叫：' + inv.name + ' 受到1点恐惧。');
        }
      });
    };

    var baseActAdvanced = sc.hooks.actAdvanced;
    sc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2) {
        if (baseActAdvanced) baseActAdvanced(state, payload);
        return;
      }
      if (!state.flags.ccAct2Configured && baseActAdvanced) baseActAdvanced(state, payload);
      if (state.flags.ccReturnSixAct) return;
      state.flags.ccReturnSixAct = true;
      var pick = SIX_ACTS[Math.floor((state.rng || Math.random)() * SIX_ACTS.length)];
      state.flags.ccVariant = pick;
      state.act.cardId = pick;
      var titles = { '03047a': '火焰', '03047b': '淤泥', '03047c': '洪水', '52015': '后台迷雾', '52016': '缠结植物', '52017': '尖叫' };
      state.act.label = '第2幕 · ' + (titles[pick] || '陌生人');
      state.act.frontText = '第2幕 · 陌生人：' + (titles[pick] || pick) + '。';
      E.helpers.log(state, '重建幕牌库：六张「陌生人」随机进入 ' + pick + '。');
    };

    var baseEnemyDefeated = sc.hooks.enemyDefeated;
    sc.hooks.enemyDefeated = function (state, payload) {
      var enemy = payload && payload.enemy;
      if (!enemy) return;
      if (enemy.key === 'rtLaComtesse') {
        state.flags.rtLaComtesseInHand = true;
        state.inv.hand = state.inv.hand || [];
        state.inv.hand.push('52020');
        E.helpers.log(state, '伯爵夫人被击败：放入 ' + state.inv.name + ' 的手牌，作为隐藏卡。');
        return;
      }
      if (enemy.key === 'ccEmissary') {
        state.flags.rtEmissaryWarnings = (Number(state.flags.rtEmissaryWarnings) || 0) + 1;
        E.helpers.log(state, '皇家密使进入胜利区：警告 +1（当前 ' + state.flags.rtEmissaryWarnings + '）。');
      }
      if (enemy.key === 'ccMan' && state.act.stage === 2 && state.flags.ccVariant && state.flags.ccVariant.indexOf('520') === 0) {
        state.flags.ccAct2BackDone = true;
        state.enemies = (state.enemies || []).filter(function (e) { return e.key !== 'ccMan'; });
        E.helpers.spawnEnemy(state, 'ccMan', '03050');
        var v = state.flags.ccVariant;
        if (v === '52015') {
          state.chaos.push('cultist', 'tablet');
          horrorAt(state, '03052', 1);
          E.helpers.log(state, '第二幕（后台迷雾）：混乱袋加入[邪教徒]、[石碑]，后台放置1点恐惧。');
        } else if (v === '52016') {
          state.chaos.push('cultist', 'elder_thing');
          horrorAt(state, '03051', 1);
          E.helpers.log(state, '第二幕（缠结植物）：混乱袋加入[邪教徒]、[古神]，楼座放置1点恐惧。');
        } else {
          state.chaos.push('tablet', 'elder_thing');
          horrorAt(state, '03050', 1);
          E.helpers.log(state, '第二幕（尖叫）：混乱袋加入[石碑]、[古神]，前厅放置1点恐惧。');
        }
        var hazard = { '52015': 'd', '52016': 'e', '52017': 'f' }[v] || 'd';
        Object.keys(state.locations || {}).forEach(function (id) {
          var loc = state.locations[id];
          if (loc && Number(loc.ccHorror) > 0) loc.ccHazard = hazard;
        });
        E.helpers.log(state, '苍白面具下的男子移动到前厅，第三幕开始。');
        E.helpers.advanceAct(state);
        return;
      }
      if (baseEnemyDefeated) baseEnemyDefeated(state, payload);
    };

    var baseEnemySpawned = sc.hooks.enemySpawned;
    sc.hooks.enemySpawned = function (state, payload) {
      var e = payload && payload.enemy;
      if (e && e.key === 'ccEmissary' && Number(state.flags.rtEmissaryWarnings) > 0) {
        e.health = (Number(e.health) || 0) + (Number(state.flags.rtEmissaryWarnings) || 0);
        e.maxHealth = (Number(e.maxHealth) || e.health) + (Number(state.flags.rtEmissaryWarnings) || 0);
      }
      if (baseEnemySpawned) baseEnemySpawned(state, payload);
    };

    sc.handLimitFor = function (state, inv) {
      return (inv && inv.hand && inv.hand.indexOf('52020') >= 0) ? 5 : 8;
    };

    sc.shroudModifier = function (state, inv, loc, base) {
      var v = baseShroudModifier ? baseShroudModifier(state, inv, loc, base) : base;
      if (loc && loc.id === PROP) v = Math.max(0, (Number(v) || 0) - (Number(loc.ccHorror) || 0));
      return v;
    };

    sc.hooks.testResolved = function (state, payload) {
      var inv = payload && payload.inv;
      if (!inv || inv.location !== PROP || payload.success) return;
      E.helpers.takeHorror(state, inv, 1);
      E.helpers.log(state, '道具间：调查检定失败，' + inv.name + ' 受到1点恐惧。');
    };

    sc.enemies = Object.assign({}, sc.enemies || {}, {
      rtLaComtesse: {
        card: '52020', cardId: '52020', name: '伯爵夫人', fight: 1, evade: 3, health: 3,
        damage: 0, horror: 1, hunter: true, spawnAt: '03051', traits: '类人. 仆从',
        text: '生成 - 楼座。猎手。被击败后放入手牌作为隐藏卡，占4张手牌上限；补给阶段弃手牌后受1恐惧。'
      }
    });
    sc.encounters = sc.encounters || [];
    if (!sc.encounters.some(function (e) { return String(e.cardId) === '52020'; })) {
      sc.encounters.push({ id: 'rt52020#1', cardId: '52020', name: '伯爵夫人', type: 'enemy', traits: '类人. 仆从', enemy: 'rtLaComtesse', quantity: 1 });
    }
    sc.how = '重返版：基础《谢幕》流程；幕牌库使用六张「陌生人」2a，随机保留一张；'
      + '前厅/后台揭示时从各4处私密地点抽2处；新增剧院休息室、道具间、伯爵夫人；'
      + '皇家密使每次进入胜利区增加1点警告与后续生命。';
    sc.returnToCardId = '52014';
    sc.returnActVariants = SIX_ACTS.slice();
    E.ENEMIES.rtLaComtesse = sc.enemies.rtLaComtesse;
  })();

  /* 52021《重返最后的王者》：新议程1、黛安娜资产/翻面、三张新现实与惊悚展示。 */
  (function install52021ReturnContent() {
    var sc = E.SCENARIOS.oa_52021;
    if (!sc) return;
    sc.hooks = Object.assign({}, sc.hooks || {});
    var baseSetup = sc.hooks.setup;
    var baseAgendaAdvanced = sc.hooks.agendaAdvanced;
    var baseEnemyPhaseStart = sc.hooks.enemyPhaseStart;
    var baseLocationAbilitiesFor = sc.locationAbilitiesFor;
    var baseInvestigateBlocked = sc.investigateBlocked;
    var baseGuard = sc.agendaDoomGuard;

    function living(state) {
      return (state.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; });
    }
    function dianneAsset(state) {
      return (state.storyAssets || []).find(function (a) { return a && a.key === 'rtDianneAsset'; });
    }
    function partyAsset(state) {
      return (state.storyAssets || []).find(function (a) { return a && a.key === 'rtPartyGuest'; });
    }
    function candidates(state) {
      return (state.lkGuests || []).filter(function (g) {
        var loc = state.locations[g.location];
        return loc && loc.bystander && loc.bystander.key === g.key;
      }).sort(function (a, b) {
        return (Number(state.locations[a.location].clues) || 0) - (Number(state.locations[b.location].clues) || 0);
      });
    }
    function targetBystander(state, withClue) {
      var list = candidates(state);
      if (withClue) list = list.filter(function (g) { return (Number(state.locations[g.location].clues) || 0) >= 1; });
      return list.length ? list[0].location : null;
    }
    function shuffle(list) {
      var r = Math.random;
      for (var i = list.length - 1; i > 0; i--) {
        var j = Math.floor(r() * (i + 1));
        var t = list[i]; list[i] = list[j]; list[j] = t;
      }
      return list;
    }
    function clearDoom(state) {
      if (state.agenda) state.agenda.doom = 0;
      Object.keys(state.locations || {}).forEach(function (id) { if (state.locations[id]) state.locations[id].doom = 0; });
      (state.enemies || []).forEach(function (e) { if (e) e.doom = 0; });
    }
    function spawnDianneEnemy(state, locId) {
      var e = E.helpers.spawnEnemy(state, 'rtDianneE', locId);
      var n = Math.max(1, living(state).length);
      if (e) {
        e.health = 3 + 3 * n;
        e.maxHealth = e.health;
      }
      (state.players || []).forEach(function (p) {
        if (p && !p.defeated && !p.resigned && p.location === locId) E.helpers.takeHorror(state, p, 1);
      });
    }
    function resolveNewSickening(state, code) {
      if (code === '52023') {
        var a = dianneAsset(state);
        if (!a) return false;
        var locId = a.location;
        state.storyAssets = (state.storyAssets || []).filter(function (x) { return x !== a; });
        spawnDianneEnemy(state, locId);
        E.helpers.log(state, '令人作呕的现实：黛安娜·迪瓦恩撕下伪装，变为敌人；' + (state.locations[locId] ? state.locations[locId].name : locId) + ' 的每位调查员受到1点恐惧。');
        return true;
      }
      if (code === '52026') {
        var at = targetBystander(state, false) || '03070';
        state.storyAssets = (state.storyAssets || []).filter(function (x) { return x.key !== 'rtPartyGuest'; });
        state.storyAssets.push({
          key: 'rtPartyGuest', cardId: '52026', name: '派对宾客', location: at,
          controller: null, type: 'asset', clues: 0,
          text: '所在地点不能与[[旁人]]谈判。行动：花费2资源移动到连接地点。'
        });
        E.helpers.log(state, '令人作呕的现实：派对宾客出现在 ' + (state.locations[at] ? state.locations[at].name : at) + '。');
        return true;
      }
      if (code === '52025') {
        var b = targetBystander(state, true);
        if (!b) return false;
        state.storyAssets = (state.storyAssets || []).filter(function (x) { return x.key !== 'rtDianneAsset'; });
        state.storyAssets.push({
          key: 'rtDianneAsset', cardId: '52025', name: '黛安娜·迪瓦恩', location: b,
          controller: null, type: 'asset', clues: 0
        });
        E.helpers.log(state, '令人作呕的现实：黛安娜·迪瓦恩以资产面出现在 ' + (state.locations[b] ? state.locations[b].name : b) + '。');
        return true;
      }
      return false;
    }

    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      state.lkSickening = (state.lkSickening || []).slice();
      ['52023', '52025', '52026'].forEach(function (c) {
        if (state.lkSickening.indexOf(c) < 0) state.lkSickening.push(c);
      });
      state.flags.lkDianaSpawned = false;
      state.flags.lkDianaAsset = null;
      state.flags.rtPartyGuestAt = null;
    };

    sc.agenda[0] = {
      id: '52022', doom: 3, label: '议程1：迟到不如不到',
      text: '强制 - 达到毁灭阈值后推进：在最少的、至少1线索的[[旁人]]处生成放在一边的黛安娜资产；将惊悚展示与遭遇弃牌堆洗入遭遇牌库。'
    };

    sc.hooks.agendaAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2) return;
      if (state.flags.lkDianaSpawned) return;
      var target = targetBystander(state, true);
      state.storyAssets = (state.storyAssets || []).filter(function (x) { return x.key !== 'rtDianneAsset'; });
      if (target) {
        state.storyAssets.push({
          key: 'rtDianneAsset', cardId: '52025', name: '黛安娜·迪瓦恩', location: target,
          controller: null, type: 'asset', clues: 0,
          text: '[[异教徒]]。所在地点不能发现或控制线索。敌军阶段开始：移动到线索最少的[[旁人]]处。'
        });
        state.flags.lkDianaAsset = target;
        state.lkSickening = (state.lkSickening || []).filter(function (c) { return c !== '52025'; });
        E.helpers.log(state, '迟到不如不到：黛安娜·迪瓦恩以资产面出现在 ' + (state.locations[target] ? state.locations[target].name : target) + '，封锁该地线索。');
      }
      state.flags.lkDianaSpawned = true;
      var ec = state.encounter || (state.encounter = {});
      ec.deck = (ec.deck || []).concat(ec.discard || []);
      ec.discard = [];
      ec.deck.push({ id: 'rt52027#1', cardId: '52027', name: '惊悚展示', type: 'treachery', traits: '诡计', effect: 'rtShocking', quantity: 1 });
      shuffle(ec.deck);
      E.helpers.log(state, '惊悚展示与遭遇弃牌堆洗入遭遇牌库。');
    };

    sc.hooks.enemyPhaseStart = function (state, payload) {
      if (baseEnemyPhaseStart) baseEnemyPhaseStart(state, payload);
      var a = dianneAsset(state);
      if (!a) return;
      var target = targetBystander(state, false);
      if (target) {
        a.location = target;
        state.flags.lkDianaAsset = target;
        E.helpers.log(state, '黛安娜资产移动到 ' + (state.locations[target] ? state.locations[target].name : target) + '。');
      }
    };

    sc.investigateBlocked = function (state, inv, loc) {
      var a = dianneAsset(state);
      if (a && a.location === loc.id) return '黛安娜·迪瓦恩在此，调查员不能发现或控制此地的线索。';
      if (baseInvestigateBlocked) return baseInvestigateBlocked(state, inv, loc);
      return null;
    };

    sc.locationAbilitiesFor = function (state, loc, inv) {
      var list = baseLocationAbilitiesFor ? baseLocationAbilitiesFor(state, loc, inv) : [];
      var party = partyAsset(state);
      if (party && party.location === loc.id) {
        list = list.filter(function (ab) { return !(ab && /谈判/.test(String(ab.label || ''))); });
        list.push({
          label: '[行动] 花费2资源：派对宾客移动到连接地点',
          cost: 1, provokesAoO: true,
          use: function (state2, inv2) {
            if ((Number(inv2.resources) || 0) < 2) return { text: '资源不足。' };
            var p = partyAsset(state2);
            if (!p) return { text: '派对宾客已离场。' };
            inv2.resources -= 2;
            var links = (state2.locations[p.location] && state2.locations[p.location].links) || [];
            var to = links.find(function (id) { return state2.locations[id]; });
            if (to) p.location = to;
            return { text: p.name + '移动到 ' + (state2.locations[p.location] ? state2.locations[p.location].name : p.location) + '。' };
          }
        });
      }
      return list;
    };

    sc.parleyFor = function (state, inv, e) {
      if (e.key === 'rtCrazed') {
        return E.helpers.runTestThen(state, 'int', 4, state.rng || Math.random, { inv: inv, label: '安抚疯狂宾客' }, function (ok) {
          if (ok) {
            e.evaded = true;
            e.exhausted = true;
            E.helpers.log(state, '疯狂宾客被自动躲避。');
            return { text: '疯狂宾客安静下来，视为被自动躲避。' };
          }
          return { text: '疯狂宾客拒绝安抚。' };
        });
      }
      var party = partyAsset(state);
      if (party && party.location === inv.location) return { ok: false, msg: '派对宾客在此，不能与旁人谈判。' };
      return null;
    };

    sc.hooks.parleyClue = function (state, payload) {
      var inv = payload && payload.inv;
      var e = (state.enemies || []).find(function (x) { return x && x.key === 'rtDianneE' && Number(x.health) > 0; });
      if (!e || !inv || e.location === inv.location) return;
      if (typeof E.helpers.nextStepToward === 'function') {
        var step = E.helpers.nextStepToward(state, e.location, inv.location);
        if (step && step.step) e.location = step.step;
      }
    };

    sc.agendaDoomGuard = function (state) {
      if (!state.agenda || state.agenda.stage !== 2) {
        E.helpers.advanceAgenda(state);
        return;
      }
      if (!state.lkSickening) state.lkSickening = [];
      var custom = state.lkSickening.filter(function (c) { return c === '52023' || c === '52026'; });
      if (custom.length) {
        var r = state.rng || Math.random;
        var code = custom[Math.floor(r() * custom.length)];
        if (resolveNewSickening(state, code)) {
          state.lkSickening = state.lkSickening.filter(function (c) { return c !== code; });
          clearDoom(state);
          E.helpers.log(state, '可怕的真相：随机结算一张新“令人作呕的现实”（剩余 ' + state.lkSickening.length + ' 张）。');
          return;
        }
      }
      if (baseGuard) baseGuard(state);
    };

    E.registerEncounterEffect('rtShocking', function (state) {
      var list = state.lkSickening || [];
      if (!list.length) {
        E.helpers.log(state, '惊悚展示：场景参考卡下没有“令人作呕的现实”。');
        return;
      }
      var r = state.rng || Math.random;
      var code = list[Math.floor(r() * list.length)];
      state.lkSickening = list.filter(function (c) { return c !== code; });
      if (resolveNewSickening(state, code)) {
        E.helpers.log(state, '惊悚展示：随机结算一张“令人作呕的现实”（' + code + '）。');
      } else {
        E.helpers.log(state, '惊悚展示：' + code + ' 当前无法结算。');
      }
    });

    sc.enemies = Object.assign({}, sc.enemies || {}, {
      rtDianneE: {
        card: '52023', cardId: '52023', name: '黛安娜·迪瓦恩', fight: 4, evade: 2, health: 3,
        damage: 1, horror: 1, hunter: true, preyMostClues: true, victory: 1,
        traits: '怪物. 异教徒. 附身. 精英',
        text: '猎手。猎物：线索最多的调查员。生命 3 + 每调查员 3。任何人执行谈判后向该调查员移动一次。'
      },
      rtCrazed: {
        card: '52024', cardId: '52024', name: '疯狂宾客', fight: 3, evade: 4, health: 5,
        damage: 1, horror: 0, hunter: true, traits: '类人. 怪物. 附身',
        parley: { custom: true },
        text: '猎手。[行动] 谈判 智力(4)：成功则自动躲避。'
      }
    });
    sc.encounters = sc.encounters || [];
    if (!sc.encounters.some(function (e) { return String(e.cardId) === '52024'; })) {
      sc.encounters.push({ id: 'rt52024#1', cardId: '52024', name: '疯狂宾客', type: 'enemy', traits: '类人. 怪物. 附身', enemy: 'rtCrazed', quantity: 1 });
    }
    if (!sc.encounters.some(function (e) { return String(e.cardId) === '52027'; })) {
      sc.encounters.push({ id: 'rt52027#1', cardId: '52027', name: '惊悚展示', type: 'treachery', traits: '诡计', effect: 'rtShocking', quantity: 1 });
    }
    sc.how = '重返版：议程1替换为「迟到不如不到」；黛安娜以资产面出现在线索最少的旁人处并封锁线索；'
      + '场景参考卡下共8张“令人作呕的现实”；惊悚展示随机结算一张新现实；疯狂宾客可谈判自动躲避。';
    sc.returnToCardId = '52021';
    E.ENEMIES.rtDianneE = sc.enemies.rtDianneE;
    E.ENEMIES.rtCrazed = sc.enemies.rtCrazed;
  })();

  /* 52028《重返往事回声》：3 份宁静走廊、8 个历史协会、地下层随机移除与誓约守护者。 */
  (function install52028ReturnContent() {
    var sc = E.SCENARIOS.oa_52028;
    if (!sc) return;
    sc.hooks = Object.assign({}, sc.hooks || {});
    var baseSetup = sc.hooks.setup;
    var baseActAdvanced = sc.hooks.actAdvanced;
    var baseInvestigateBlocked = sc.investigateBlocked;
    var baseShroudModifier = sc.shroudModifier;
    var baseLocationAbilitiesFor = sc.locationAbilitiesFor;
    var baseEnemyPhaseEnd = sc.hooks.enemyPhaseEnd;
    var QUIET = ['oa_52028_rt_quiet_a', 'oa_52028_rt_quiet_b', 'oa_52028_rt_quiet_c'];
    var NEW_HS = ['oa_52028_rt_52030', 'oa_52028_rt_oa_52028_52031', 'oa_52028_rt_oa_52028_52032'];
    var FLOOR_NAMES = ['地面层', '二层', '三层'];

    function byCard(state, cardId) {
      return Object.keys(state.locations || {}).map(function (id) { return state.locations[id]; })
        .filter(function (l) { return l && String(l.cardId) === String(cardId); });
    }
    function hsAll(state) {
      return Object.keys(state.locations || {}).map(function (id) { return state.locations[id]; })
        .filter(function (l) { return l && l.id !== '03127' && String(l.cardId) !== '03139' && String(l.cardId) !== '52029' && l.inPlay; });
    }
    function link(a, b) {
      if (!a || !b) return;
      a.links = a.links || [];
      b.links = b.links || [];
      if (a.links.indexOf(b.id) < 0) a.links.push(b.id);
      if (b.links.indexOf(a.id) < 0) b.links.push(a.id);
    }
    function pickOne(state, list) {
      if (!list.length) return null;
      return list[Math.floor((state.rng || Math.random)() * list.length)];
    }

    QUIET.forEach(function (id, i) {
      sc.locations[id] = {
        id: id, cardId: '52029', name: '宁静的走廊', shroud: 3, clues: 0,
        inPlay: false, revealed: false, links: [], traits: '地下层',
        x: 520, y: 190 + i * 95, floor: FLOOR_NAMES[i],
        text: '隐蔽3、线索0、地下层。入口连接宁静走廊，宁静走廊连接每个其他地下层。行动：若场上所有地点已揭示且无线索，从token池放置1[per_investigator]线索在此。'
      };
    });
    sc.locations['oa_52028_rt_52030'] = {
      id: 'oa_52028_rt_52030', cardId: '52030', name: '尘土飞扬的档案室',
      shroud: 3, clues: 1, inPlay: false, revealed: false, links: [], traits: '地下层. 通道',
      x: 360, y: 520, floor: '地下层',
      text: '隐蔽3、线索1、地下层/通道。手牌至少有1张隐藏卡时不能调查。'
    };
    NEW_HS.forEach(function (id, i) {
      if (!sc.locations[id]) return;
      sc.locations[id].inPlay = false;
      sc.locations[id].revealed = false;
      sc.locations[id].floor = '地下层';
      sc.locations[id].traits = sc.locations[id].traits || '地下层. 通道';
      sc.locations[id].x = 620 + i * 170;
      sc.locations[id].y = 520;
      sc.locations[id].links = ['oa_52028_rt_quiet_a'];
    });
    sc.locations['oa_52028_rt_oa_52028_52031'].name = '博物馆仓库';
    sc.locations['oa_52028_rt_oa_52028_52031'].shroud = 5;
    sc.locations['oa_52028_rt_oa_52028_52031'].clues = 2;
    sc.locations['oa_52028_rt_oa_52028_52032'].name = '锅炉房';
    sc.locations['oa_52028_rt_oa_52028_52032'].shroud = 1;
    sc.locations['oa_52028_rt_oa_52028_52032'].clues = 1;

    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      state.flags = state.flags || {};
      state.flags.rtKeeperSpawned = 0;
      state.flags.rtBasementRemoved = null;
      var entry = state.locations['03127'];
      var hidden = state.locations['03139'];
      if (hidden) { hidden.inPlay = false; hidden.revealed = false; }
      Object.keys(state.locations || {}).forEach(function (id) {
        var l = state.locations[id];
        if (!l) return;
        if (id === '03131' || id === '03135' || String(l.cardId) === '03131' || String(l.cardId) === '03135') {
          l.inPlay = false;
          l.revealed = false;
          l.links = [];
        }
        if (id === '03128') {
          l.inPlay = false;
          l.revealed = false;
          l.links = [];
          if (state.gameRemoved.indexOf(id) < 0) state.gameRemoved.push(id);
        }
      });
      var restorable = (state.gameRemoved || []).find(function (id) {
        var l = state.locations[id];
        return l && id !== '03128' && String(l.cardId) !== '52029' && String(l.cardId) !== '03139' && l.floor !== '地下层';
      });
      if (restorable && state.locations[restorable]) {
        state.locations[restorable].inPlay = true;
        state.locations[restorable].revealed = false;
      }
      var quiet = QUIET.map(function (id) { return state.locations[id]; }).filter(Boolean);
      quiet.forEach(function (l) {
        l.inPlay = true;
        l.revealed = false;
        l.clues = 0;
        l.links = [];
      });
      var hs = hsAll(state);
      hs.forEach(function (l) {
        l.inPlay = true;
        l.revealed = false;
        l.links = [];
      });
      var basement = NEW_HS.map(function (id) { return state.locations[id]; }).filter(Boolean);
      basement.forEach(function (l) {
        l.inPlay = true;
        l.revealed = false;
        l.links = [];
      });
      var drop = pickOne(state, basement);
      if (drop) {
        drop.inPlay = false;
        drop.revealed = false;
        drop.links = [];
        state.flags.rtBasementRemoved = drop.cardId;
      }
      basement = basement.filter(function (l) { return l.inPlay; });
      hs = hs.concat(basement);
      if (entry) {
        entry.inPlay = true;
        entry.revealed = true;
        entry.links = quiet.map(function (l) { return l.id; });
      }
      quiet.forEach(function (q, i) {
        if (entry) link(q, entry);
        hs.forEach(function (l) {
          if (String(l.floor || '') === String(q.floor) && String(l.cardId) !== '52030' && l.cardId !== '52031' && l.cardId !== '52032') link(q, l);
        });
        if (i === 0) basement.forEach(function (b) { link(q, b); });
      });
      hs.forEach(function (l) {
        if (String(l.cardId) === '52030' || String(l.cardId) === '52031' || String(l.cardId) === '52032') {
          quiet.forEach(function (q) { link(l, q); });
        }
      });
      E.helpers.log(state, '重返设置：移除3个旧历史协会，加入3个地下层地点，再随机移除1个地下层地点（' + (state.flags.rtBasementRemoved || '无') + '）。场上8个历史协会与3份宁静的走廊。');
    };

    sc.hooks.actAdvanced = function (state, payload) {
      if (baseActAdvanced) baseActAdvanced(state, payload);
      var stage = Number(payload && payload.stage) || 0;
      if (stage >= 2 && stage <= 3) {
        var n = Number(state.flags.rtKeeperSpawned) || 0;
        if (n < 2) {
          var empty = hsAll(state).filter(function (l) {
            return !(state.players || []).some(function (p) { return p && !p.defeated && !p.resigned && p.location === l.id; });
          });
          var target = pickOne(state, empty);
          if (target) {
            E.helpers.spawnEnemy(state, 'rtKeeper', target.id);
            state.flags.rtKeeperSpawned = n + 1;
            E.helpers.log(state, '誓约守护者从场外生成于 ' + target.name + '。');
          }
        }
      }
    };

    sc.hooks.phaseStarted = function (state, payload) {
      var actStage = Number(state.act && state.act.stage) || 0;
      var agendaStage = Number(state.agenda && state.agenda.stage) || 0;
      (state.enemies || []).forEach(function (e) {
        if (e && e.key === 'rtKeeper') e.hunter = actStage > agendaStage;
      });
    };

    sc.hooks.enemyPhaseEnd = function (state) {
      if (baseEnemyPhaseEnd) baseEnemyPhaseEnd(state);
      (state.enemies || []).forEach(function (e) {
        if (!e || e.key !== 'rtKeeper' || Number(e.health) <= 0) return;
        var loc = state.locations[e.location];
        if (!loc) return;
        (state.players || []).forEach(function (p) {
          if (!p || p.defeated || p.resigned || p.location !== loc.id) return;
          if (!String(loc.traits || '').split('.').some(function (t) { return String(e.traits || '').indexOf(t.trim()) >= 0; })) return;
          if ((Number(loc.clues) || 0) > 0) {
            loc.clues -= 1;
            e.clues = (Number(e.clues) || 0) + 1;
            E.helpers.log(state, '誓约守护者：' + p.name + ' 把 ' + loc.name + ' 的1个线索移到守护者。');
          }
        });
      });
    };

    sc.shroudModifier = function (state, inv, loc, base) {
      var v = baseShroudModifier ? baseShroudModifier(state, inv, loc, base) : base;
      if (loc && String(loc.cardId) === '52031'
        && (state.enemies || []).some(function (e) { return e && Number(e.health) > 0 && /异教徒|Cultist/.test(String(e.traits || '')); })) {
        v = Math.max(0, (Number(v) || 0) - 3);
      }
      return v;
    };

    sc.investigateBlocked = function (state, inv, loc) {
      if (loc && String(loc.cardId) === '52030') {
        var hidden = (inv.hand || []).some(function (id) { return E.CARDS[id] && E.CARDS[id].hidden; });
        if (hidden) return '你手牌中至少有1张隐藏卡，不能调查尘土飞扬的档案室。';
      }
      if (baseInvestigateBlocked) return baseInvestigateBlocked(state, inv, loc);
      return null;
    };

    sc.locationAbilitiesFor = function (state, loc, inv) {
      var list = baseLocationAbilitiesFor ? baseLocationAbilitiesFor(state, loc, inv) : [];
      if (loc && String(loc.cardId) === '52029') {
        list.push({
          label: '[行动] 若全场地点已揭示且无线索：在此放置1[per_investigator]线索',
          cost: 1, provokesAoO: true,
          use: function (state2, inv2) {
            var all = Object.keys(state2.locations || {}).map(function (id) { return state2.locations[id]; })
              .filter(function (l) { return l && l.inPlay && l.id !== '03139'; });
            if (!all.every(function (l) { return l.revealed; }) || all.some(function (l) { return (Number(l.clues) || 0) > 0; })) {
              return { text: '条件未满足：场上仍有未揭示地点或地点上仍有线索。' };
            }
            var per = 1 + (state2.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; }).length - 1;
            loc.clues = (Number(loc.clues) || 0) + Math.max(1, per);
            E.helpers.log(state2, '宁静的走廊：放置 ' + Math.max(1, per) + ' 个线索。');
            return { text: '放置 ' + Math.max(1, per) + ' 个线索。' };
          }
        });
      }
      return list;
    };

    sc.hooks.clueGained = function (state, payload) {
      var loc = payload && payload.location;
      if (!loc || String(loc.cardId) !== '52032') return;
      var n = Number(payload.amount) || 0;
      if (n <= 0) return;
      E.helpers.log(state, '锅炉房：发现线索后逐张抽 ' + n + ' 张遭遇卡。');
      for (var i = 0; i < n; i++) {
        if (typeof E.helpers.drawEncounter === 'function') E.helpers.drawEncounter(state);
      }
    };

    sc.hooks.testResolved = function (state, payload) {
      var inv = payload && payload.inv;
      if (!inv || !inv.location) return;
      var loc = state.locations[inv.location];
      if (!loc || String(loc.cardId) !== '52031') return;
      if (payload.success) return;
      var token = String(payload.token || '');
      if (!/skull|cultist|tablet|elder|autoFail|auto_fail|骷髅|异教徒|石碑|古神|自动失败/.test(token)) return;
      var cultists = (state.enemies || []).filter(function (e) { return e && Number(e.health) > 0 && /异教徒|Cultist/.test(String(e.traits || '')); });
      if (!cultists.length || (Number(loc.clues) || 0) <= 0) return;
      var far = cultists.sort(function (a, b) {
        return Number(a.location === loc.id) - Number(b.location === loc.id);
      })[0];
      loc.clues -= 1;
      far.clues = (Number(far.clues) || 0) + 1;
      E.helpers.log(state, '博物馆仓库：符号失败，1个线索移到离调查员最远的异教徒 ' + far.name + ' 处。');
    };

    sc.enemies = Object.assign({}, sc.enemies || {}, {
      rtKeeper: {
        card: '52033', cardId: '52033', name: '誓约守护者', fight: 5, evade: 3, health: 3,
        damage: 1, horror: 1, traits: '类人. 异教徒',
        text: '当前幕序号大于议程序号时获得猎手。敌军阶段结束时，与守护者地点共享特征的每位调查员把1个线索移到守护者。'
      }
    });
    sc.how = '重返版：基础《往事回声》设置后，移除每层1个旧历史协会，加入3个地下层地点，再随机移除1个地下层地点；'
      + '场上8个历史协会、3份宁静的走廊；誓约守护者2名场外，推进到第二/第三幕后逐个生成。';
    sc.returnToCardId = '52028';
    E.ENEMIES.rtKeeper = sc.enemies.rtKeeper;
  })();

  /* 53066《重返时间倒流》：9 张重返地点、7 地点探索牌库、重返遭遇组与场景规则。 */
  (function install53066ReturnContent() {
    var sc = E.SCENARIOS.oa_53066;
    if (!sc) return;
    sc.hooks = Object.assign({}, sc.hooks || {});
    var ids = {
      entry: 'oa_04344_entry', sealed: 'oa_53066_sealed', mosaic: 'oa_53066_mosaic',
      tomb: 'oa_53066_tomb', throne: 'oa_53066_throne', snake: 'oa_53066_snake',
      hall: 'oa_04344_hall', grand: 'oa_04344_grand', chamber: 'oa_04344_chamber'
    };
    var EXPLORE_LOCS = [ids.grand, ids.sealed, ids.mosaic, ids.tomb, ids.throne, ids.snake, ids.hall];
    function shuffle(list) {
      for (var i = list.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = list[i]; list[i] = list[j]; list[j] = t;
      }
      return list;
    }
    function found(state, cardId) {
      return Object.keys(state.locations || {}).map(function (k) { return state.locations[k]; })
        .find(function (l) { return l && String(l.cardId) === String(cardId); });
    }
    function revealedAt(state, loc) { return !!(loc && loc.inPlay !== false && loc.revealed); }
    function chamberRelic(state, loc) {
      var sa = (state.storyAssets || []).find(function (a) { return a && a.key === 'tfa04344Relic'; });
      if (!sa) {
        state.storyAssets = state.storyAssets || [];
        sa = { key: 'tfa04344Relic', name: '时代遗物', location: loc.id, attachedTo: 'location' };
        state.storyAssets.push(sa);
      } else {
        sa.location = loc.id; sa.attachedTo = 'location'; sa.controller = null;
      }
    }
    function jumpToAct2(state) {
      var def = (sc.act || [])[1] || {};
      state.act.stage = 2;
      state.act.label = def.label || state.act.label;
      state.act.cardId = def.cardId || '04346';
      state.act.clues = Number(def.clues) || 2;
      state.act.progress = 0;
      state.act.group = true;
      state.act.groupAt = ids.chamber;
      state.flags = state.flags || {};
      state.flags.rt04344ChamberAdded = true;
      state.flags.lastAdvance = { kind: 'act', stage: 2, round: Number(state.round) || 1 };
      E.helpers.log(state, '封闭通道：跳过第 1 幕，直接进入第 2 幕');
    }
    function skipChamberIntoPlay(state, loc) {
      state.explorationDeck = (state.explorationDeck || []).filter(function (x) {
        return !(x && x.kind === 'location' && x.id === ids.chamber);
      });
      state.explorationSetAside = (state.explorationSetAside || []).filter(function (x) {
        return !(x && x.kind === 'location' && x.id === ids.chamber);
      });
      loc.inPlay = true; loc.revealed = true;
      chamberRelic(state, loc);
      loc.doom = (Number(loc.doom) || 0) + 1;
      if (!state.flags.rt53066SealedLink) {
        loc.links = loc.links || []; state.locations[ids.sealed].links = state.locations[ids.sealed].links || [];
        if (loc.links.indexOf(ids.sealed) < 0) loc.links.push(ids.sealed);
        if (state.locations[ids.sealed].links.indexOf(loc.id) < 0) state.locations[ids.sealed].links.push(loc.id);
        state.flags.rt53066SealedLink = true;
      }
      if (state.act.stage === 1) jumpToAct2(state);
    }
    function syncThrone(state) {
      var loc = state.locations[ids.throne];
      if (!loc || loc.inPlay === false) return;
      state.victoryDisplay = state.victoryDisplay || [];
      var idx = state.victoryDisplay.findIndex(function (v) { return v && v.id === '53023' && v.source === 'location'; });
      var has = (Number(loc.doom) || 0) > 0;
      if (has && idx < 0) {
        state.victoryDisplay.push({ id: '53023', name: loc.name, vengeance: 1, victory: 0, source: 'location' });
        state.vengeance = (Number(state.vengeance) || 0) + 1;
      } else if (!has && idx >= 0) {
        state.victoryDisplay.splice(idx, 1);
        state.vengeance = Math.max(0, (Number(state.vengeance) || 0) - 1);
      }
      syncSerpentGuardians(state);
    }
    function syncGrand(state) {
      var loc = state.locations[ids.grand];
      if (!loc || loc.inPlay === false) return;
      state.victoryDisplay = state.victoryDisplay || [];
      var idx = state.victoryDisplay.findIndex(function (v) { return v && v.id === '53026' && v.source === 'location'; });
      if (idx < 0 && !state.flags.rt53066GrandFlipped) {
        state.victoryDisplay.push({ id: '53026', name: loc.name, vengeance: 1, victory: 0, source: 'location' });
        state.vengeance = (Number(state.vengeance) || 0) + 1;
      }
      if (state.flags.rt53066GrandFlipped && idx >= 0) {
        state.victoryDisplay.splice(idx, 1);
        state.vengeance = Math.max(0, (Number(state.vengeance) || 0) - 1);
      }
      syncSerpentGuardians(state);
    }
    function removeOneDoom(state, locId) {
      var loc = state.locations[locId];
      if (!loc || (Number(loc.doom) || 0) <= 0) return false;
      loc.doom -= 1;
      return true;
    }
    function tombTargets(state, from) {
      var seen = {}; var out = []; var queue = [{ id: from.id, d: 0 }]; seen[from.id] = true;
      while (queue.length) {
        var cur = queue.shift();
        if (cur.d > 3) continue;
        var node = state.locations[cur.id];
        if (!node) continue;
        (node.links || []).forEach(function (id) {
          if (seen[id]) return; seen[id] = true;
          var l = state.locations[id];
          if (!l || l.inPlay === false || !l.revealed) return;
          out.push(l);
          queue.push({ id: id, d: cur.d + 1 });
        });
      }
      return out;
    }

    sc.locations = {};
    sc.locations[ids.entry] = {
      id: ids.entry, cardId: '53019', name: '入口', englishName: 'Entryway', shroud: 2, clues: 1,
      traits: '远古. 遗迹', x: 10, y: 50, inPlay: true, revealed: true,
      text: '行动：撤退。你已经逃出来了……暂时。\n行动：检查你的补给品。如果你有火把：查看探索牌库顶的2张卡牌。弃掉以此效果查看的1张诡计或敌人卡。混洗探索牌库。本能力可在任意地点使用。',
      links: [ids.grand], symbol: 'yellowCircle', connectionSymbols: ['redSquare', 'greenDiamond', 'purpleStar', 'blueCircle']
    };
    sc.locations[ids.sealed] = {
      id: ids.sealed, cardId: '53020', name: '封闭通道', englishName: 'Sealed Passage', shroud: 9, clues: 0,
      traits: '远古. 遗迹', x: 32, y: 20, revealed: false,
      text: '行动：检查你的补给品。如果你有埃兹特里的钥匙：从探索牌库和所有放在一边的卡牌中搜寻时间石室并放置入场。如果当前是第1幕，直接跳到第2幕。本幕剩余时间，封闭通道与时间石室互相连接。（团队每场限一次。）',
      links: [ids.grand, ids.chamber], symbol: 'greenDiamond', connectionSymbols: ['yellowCircle', 'redSquare', 'purpleStar', 'blueCircle']
    };
    sc.locations[ids.mosaic] = {
      id: ids.mosaic, cardId: '53021', name: '镶嵌石室', englishName: 'Mosaic Chamber', shroud: 3, clues: 1,
      traits: '远古. 遗迹', x: 34, y: 50, revealed: false,
      text: '行动：检查你的补给品。如果你有水壶：石室接受了你的赠水。从场上任意地点移除1个毁灭标记。（团队每场限一次。）',
      links: [ids.grand, ids.chamber], symbol: 'orangeHeart', connectionSymbols: ['redSquare', 'orangeHeart', 'blueT', 'blueTriangle']
    };
    sc.locations[ids.tomb] = {
      id: ids.tomb, cardId: '53022', name: '远古陵墓', englishName: 'Tomb of the Ancients', shroud: 4, clues: 1,
      traits: '远古. 遗迹', x: 36, y: 78, revealed: false,
      text: '行动：检查你的补给品。如果远古陵墓的一位调查员有绳索：移动到至多3个连接内的一个已揭示地点。直到本轮结束，远古陵墓视为与该地点连接，反之亦然。（团队每轮限一次。）',
      links: [ids.grand, ids.chamber], symbol: 'blueTriangle', connectionSymbols: ['orangeHeart', 'purplePlus', 'blueT', 'purpleStar']
    };
    sc.locations[ids.throne] = {
      id: ids.throne, cardId: '53023', name: '王座室', englishName: 'Throne Room', shroud: 5, clues: 1, victory: 1,
      traits: '远古. 遗迹', x: 58, y: 18, revealed: false,
      text: '当王座室上有毁灭标记时，王座室视为在胜利区（用于计算复仇）。\n行动：如果王座室上没有线索和毁灭标记：在你的补给品中记录“神秘权杖”。（团队每场限一次。）',
      links: [ids.grand, ids.chamber], symbol: 'purplePlus', connectionSymbols: ['purpleStar', 'orangeHeart', 'blueT', 'blueTriangle']
    };
    sc.locations[ids.snake] = {
      id: ids.snake, cardId: '53024', name: '蛇坑', englishName: 'Snake Pit', shroud: 1, clues: 1,
      traits: '远古. 遗迹', x: 60, y: 82, revealed: false,
      text: '强制 - 在你通过成功探索将蛇坑放入场后，但在移动前：在蛇坑生成每调查员1个放在一边的坑蝰蛇敌人（最多3个）。检查你的补给品。如果你所在地点的一位调查员有双筒望远镜，你可以选择不移动到蛇坑。否则，你必须移动到蛇坑。',
      links: [ids.grand, ids.chamber], symbol: 'blueT', connectionSymbols: ['orangeHeart', 'purplePlus', 'blueTriangle', 'blueCircle']
    };
    sc.locations[ids.hall] = {
      id: ids.hall, cardId: '53025', name: '古代石厅', englishName: 'Ancient Hall', shroud: 3, clues: 1,
      traits: '远古. 遗迹', x: 72, y: 28, revealed: false,
      text: '古代石厅入场时带有每调查员1个毁灭标记。\n行动：将古代石厅上1个毁灭标记翻至线索面。\n快速：检查你的补给品。如果你有指南针，将古代石厅上1个毁灭标记翻至线索面。（团队每轮限一次。）',
      links: [ids.grand, ids.chamber], symbol: 'redSquare', connectionSymbols: ['yellowCircle', 'greenDiamond', 'orangeHeart']
    };
    sc.locations[ids.grand] = {
      id: ids.grand, cardId: '53026', name: '大礼堂', englishName: 'Grand Chamber', shroud: 2, clues: 1, vengeance: 1,
      traits: '远古. 遗迹', x: 78, y: 52, revealed: false,
      text: '行动：检查你的补给品。如果你有地图且大礼堂没有线索：直到本场景结束（及其结局），大礼堂失去复仇1并获得胜利1。（团队每场限一次。）',
      links: [ids.entry, ids.sealed, ids.mosaic, ids.tomb, ids.throne, ids.snake, ids.hall], symbol: 'purpleStar', connectionSymbols: ['yellowCircle', 'greenDiamond', 'purplePlus']
    };
    sc.locations[ids.chamber] = {
      id: ids.chamber, cardId: '53027', name: '时间石室', englishName: 'Chamber of Time', shroud: 4, clues: 2, victory: 2, vengeance: 2,
      traits: '被遗忘. 遗迹', x: 90, y: 52, revealed: false, attachment: true,
      text: '强制 - 在时间石室进入场后：将放在一边的时代遗物支援附属到时间石室。在时间石室上放置1个毁灭标记。',
      links: [ids.grand, ids.sealed, ids.mosaic, ids.tomb, ids.throne, ids.snake, ids.hall], symbol: 'redHourglass', connectionSymbols: ['yellowCircle', 'blueTriangle', 'blueT']
    };

    sc.enemies = sc.enemies || {};
    sc.enemies.rt53066Harbinger = {
      key: 'rt53066Harbinger', name: '瓦卢西亚的预示者（沉睡者归来）', englishName: 'Harbinger of Valusia (The Sleeper Returns)',
      card: '53018', cardId: '53018', fight: 2, evade: 4, health: 10, healthPerInvestigator: true,
      damage: 2, horror: 2, vengeance: 5, elite: true, alert: true, hunter: true, retaliate: true,
      traits: '类人. 怪物. 蛇族. 精英',
      text: '警戒。猎手。反击。\n当此敌人上累积了每调查员至少5点伤害时，它获得+2战力、-2闪避。\n强制 - 在一次对此敌人的成功攻击或闪避尝试结束后：在其上放置1个资源。然后，如果其上有每调查员2个资源，它嘶嘶作响地消失。（将其置于场外，保留所有伤害标记。）'
    };
    E.ENEMIES.rt53066Harbinger = sc.enemies.rt53066Harbinger;

    function syncSerpentGuardians(state) {
      var active = (Number(state.vengeance) || 0) >= 3;
      (state.enemies || []).forEach(function (e) {
        if (!e || e.cardId !== '53079' || e.health <= 0) return;
        e.aloof = !active;
        e.hunter = active;
      });
    }
    function hasTorches(state, inv) {
      return !!(hasSupply(state, inv, 'torches') || hasSupply(state, inv, 'torch'));
    }
    function shuffleInPlace(list) {
      for (var i = list.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = list[i]; list[i] = list[j]; list[j] = t;
      }
      return list;
    }
    function nearestAttachmentLocation(state, fromId) {
      var locs = Object.keys(state.locations || {}).map(function (id) { return state.locations[id]; })
        .filter(function (l) { return l && l.inPlay !== false; });
      var byId = {};
      locs.forEach(function (l) { byId[l.id] = l; });
      var start = byId[fromId] ? fromId : (locs[0] && locs[0].id);
      if (!start) return null;
      var dist = {}; dist[start] = 0; var queue = [start];
      while (queue.length) {
        var cur = queue.shift();
        (byId[cur].links || []).forEach(function (id) {
          if (!byId[id] || dist[id] != null) return;
          dist[id] = dist[cur] + 1; queue.push(id);
        });
      }
      var candidates = locs.filter(function (l) {
        var atts = l.attachments || [];
        return !atts.some(function (a) { return a && (a.id === '53074' || a.cardId === '53074'); });
      });
      if (!candidates.length) return null;
      candidates.sort(function (a, b) {
        var da = dist[a.id] == null ? 999 : dist[a.id];
        var db = dist[b.id] == null ? 999 : dist[b.id];
        return da - db || ((Number(a.x) || 0) + (Number(a.y) || 0)) - ((Number(b.x) || 0) + (Number(b.y) || 0));
      });
      return candidates[0];
    }
    function moveResentfulWildsToVictory(state, loc) {
      if (!loc || !Array.isArray(loc.attachments)) return false;
      var ix = loc.attachments.findIndex(function (a) { return a && (a.id === '53074' || a.cardId === '53074'); });
      if (ix < 0) return false;
      loc.attachments.splice(ix, 1);
      state.victoryDisplay = state.victoryDisplay || [];
      state.victoryDisplay.push({ id: '53074', cardId: '53074', name: '怨恨的荒野', vengeance: 1, victory: 0, source: 'treachery' });
      state.vengeance = (Number(state.vengeance) || 0) + 1;
      syncSerpentGuardians(state);
      E.helpers.log(state, '怨恨的荒野：在' + loc.name + '成功探索，加入胜利区（复仇1）');
      return true;
    }

    var entryAbility = {
      label: '检查补给品（火把）：查看探索牌库顶 2 张，弃掉 1 张诡计或敌人',
      cost: 1,
      can: function (state, inv) {
        if (!hasTorches(state, inv)) return '你的补给品里没有火把';
        return (state.explorationDeck || []).length ? null : '探索牌库是空的';
      },
      use: function (state, inv) {
        var deck = state.explorationDeck || [];
        if (!deck.length) return { ok: false, msg: '探索牌库是空的' };
        var looked = deck.splice(0, Math.min(2, deck.length));
        var eligible = looked.filter(function (x) { return x && (x.kind === 'treachery' || x.kind === 'enemy'); });
        if (eligible.length <= 1) {
          looked.forEach(function (x) { if (x !== eligible[0]) deck.push(x); });
          shuffleInPlace(deck);
          E.helpers.log(state, '检查补给品：查看 ' + looked.length + ' 张，弃掉 ' + (eligible[0] ? eligible[0].key : '0 张'));
          return { text: eligible[0] ? ('弃掉 ' + eligible[0].key + '，其余放回并混洗') : '没有可弃掉的诡计或敌人，放回并混洗' };
        }
        state.flags.rt53066Torches = { all: looked, eligible: eligible };
        queueChoice(state, 'rt53066TorchesPick', inv, '检查补给品：选择弃掉的诡计或敌人',
          eligible.map(function (x) { return { key: String(looked.indexOf(x)), label: (x.name || x.key || '卡牌') }; }));
        return { text: '选择要弃掉的诡计或敌人' };
      }
    };
    var resignAbility = {
      label: '入口：撤退', cost: 1,
      can: function (state, inv) { return state.phase === 'ended' ? '游戏已结束' : null; },
      use: function (state) {
        E.helpers.endGame(state, 'resign', '你从遗迹入口撤退了……暂时。');
        return { text: '撤退' };
      }
    };
    var sealedAbility = {
      label: '封闭通道：用埃兹特里的钥匙找出时间石室', cost: 1,
      can: function (state, inv) {
        if (state.flags.rt53066SealedUsed) return '本能力本场已经用过';
        return hasSupply(state, inv, 'keyEztli') || hasSupply(state, inv, 'eztliKey') ? null : '你的补给品里没有埃兹特里的钥匙';
      },
      use: function (state, inv) {
        var chamber = state.locations[ids.chamber];
        if (!chamber) return { ok: false, msg: '找不到时间石室' };
        state.flags.rt53066SealedUsed = true;
        skipChamberIntoPlay(state, chamber);
        E.helpers.log(state, '封闭通道：找出时间石室并放置入场');
        return { text: '时间石室进入游戏' };
      }
    };
    var mosaicAbility = {
      label: '镶嵌石室：用水壶移除 1 个地点毁灭', cost: 1,
      can: function (state, inv) {
        if (state.flags.rt53066MosaicUsed) return '本能力本场已经用过';
        if (!hasSupply(state, inv, 'water') && !hasSupply(state, inv, 'canteen')) return '你的补给品里没有水壶';
        return Object.keys(state.locations).some(function (id) { return (Number(state.locations[id].doom) || 0) > 0; }) ? null : '场上没有带毁灭的地点';
      },
      use: function (state, inv) {
        state.flags.rt53066MosaicUsed = true;
        var spots = Object.keys(state.locations).filter(function (id) { return (Number(state.locations[id].doom) || 0) > 0; });
        if (spots.length === 1) {
          removeOneDoom(state, spots[0]);
          syncThrone(state);
          return { text: '从' + state.locations[spots[0]].name + '移除 1 个毁灭' };
        }
        queueChoice(state, 'rt53066MosaicTarget', inv, '镶嵌石室：选择移除毁灭的地点',
          spots.map(function (id) { return { key: id, label: state.locations[id].name + '（毁灭 ' + state.locations[id].doom + '）' }; }));
        return { text: '选择要移除毁灭的地点' };
      }
    };
    function tombMove(state, inv, to) {
      if (!inv || !to) return false;
      var from = inv.location;
      var fromLoc = state.locations[from];
      if (!fromLoc) return false;
      inv.location = to.id;
      (state.storyAssets || []).forEach(function (sa) { if (sa.controller === inv.id) sa.location = to.id; });
      fromLoc.links = fromLoc.links || []; to.links = to.links || [];
      if (fromLoc.links.indexOf(to.id) < 0) fromLoc.links.push(to.id);
      if (to.links.indexOf(from) < 0) to.links.push(from);
      state.flags.rt53066TombLink = [from, to.id];
      E.helpers.log(state, '远古陵墓：移动到 ' + to.name);
      return true;
    }
    var tombAbility = {
      label: '远古陵墓：用绳索移动到 3 连接内的已揭示地点', cost: 1,
      can: function (state, inv) {
        if (state.flags.rt53066TombRound === state.round) return '本能力本轮已经用过';
        if (!hasSupply(state, inv, 'rope')) return '你的补给品里没有绳索';
        return tombTargets(state, state.locations[inv.location]).length ? null : '3 个连接内没有已揭示地点';
      },
      use: function (state, inv) {
        state.flags.rt53066TombRound = state.round;
        var targets = tombTargets(state, state.locations[inv.location]);
        if (targets.length === 1) {
          tombMove(state, inv, targets[0]);
          return { text: '移动到 ' + targets[0].name };
        }
        queueChoice(state, 'rt53066TombTarget', inv, '远古陵墓：选择移动目的地',
          targets.map(function (l) { return { key: l.id, label: l.name }; }));
        return { text: '选择移动目的地' };
      }
    };
    var hallAction = {
      label: '古代石厅：翻 1 个毁灭为线索', cost: 1,
      can: function (state) {
        var l = state.locations[ids.hall];
        return l && (Number(l.doom) || 0) > 0 ? null : '古代石厅上没有毁灭标记';
      },
      use: function (state) {
        var l = state.locations[ids.hall];
        if (!l || (Number(l.doom) || 0) <= 0) return { ok: false, msg: '没有毁灭' };
        l.doom -= 1; l.clues = (Number(l.clues) || 0) + 1; syncThrone(state);
        return { text: '古代石厅：1 个毁灭翻至线索面' };
      }
    };
    var hallFast = {
      label: '快速：用指南针翻 1 个毁灭为线索', cost: 0,
      can: function (state, inv) {
        var l = state.locations[ids.hall];
        if (!l || (Number(l.doom) || 0) <= 0) return '古代石厅上没有毁灭标记';
        if (state.flags.rt53066HallCompassRound === state.round) return '本能力本轮已经用过';
        return hasSupply(state, inv, 'compass') ? null : '你的补给品里没有指南针';
      },
      use: function (state) {
        var l = state.locations[ids.hall];
        l.doom -= 1; l.clues = (Number(l.clues) || 0) + 1;
        state.flags.rt53066HallCompassRound = state.round; syncThrone(state);
        return { text: '指南针：1 个毁灭翻至线索面' };
      }
    };
    var throneAbility = {
      label: '王座室：记录神秘权杖', cost: 1,
      can: function (state) {
        var l = state.locations[ids.throne];
        if (state.flags.rt53066Scepter) return '已经记录神秘权杖';
        return l && (Number(l.clues) || 0) === 0 && (Number(l.doom) || 0) === 0 ? null : '王座室上仍有线索或毁灭';
      },
      use: function (state) {
        state.flags.rt53066Scepter = true;
        state.flags.supply_mysteriousScepter = true;
        return { text: '补给品记录“神秘权杖”' };
      }
    };
    var grandAbility = {
      label: '大礼堂：用地图把复仇 1 换成胜利 1', cost: 1,
      can: function (state, inv) {
        if (state.flags.rt53066GrandFlipped) return '已经换成胜利 1';
        if (!hasSupply(state, inv, 'map')) return '你的补给品里没有地图';
        var l = state.locations[ids.grand];
        return l && (Number(l.clues) || 0) === 0 ? null : '大礼堂上仍有线索';
      },
      use: function (state) {
        state.flags.rt53066GrandFlipped = true;
        syncGrand(state);
        state.victoryDisplay = state.victoryDisplay || [];
        state.victoryDisplay.push({ id: '53026v', name: '大礼堂', vengeance: 0, victory: 1, source: 'location' });
        return { text: '大礼堂失去复仇 1，获得胜利 1' };
      }
    };

    sc.locationAbilitiesFor = function (state, loc, inv) {
      if (!loc) return [];
      var out = [entryAbility];
      if (loc.id === ids.entry) out.unshift(resignAbility);
      if (loc.id === ids.sealed) out.push(sealedAbility);
      if (loc.id === ids.mosaic) out.push(mosaicAbility);
      if (loc.id === ids.tomb) out.push(tombAbility);
      if (loc.id === ids.hall) out.push(hallAction, hallFast);
      if (loc.id === ids.throne) out.push(throneAbility);
      if (loc.id === ids.grand) out.push(grandAbility);
      return out;
    };
    sc.locationAbilities = {};
    [ids.entry, ids.sealed, ids.mosaic, ids.tomb, ids.throne, ids.snake, ids.hall, ids.grand, ids.chamber].forEach(function (id) {
      sc.locationAbilities[id] = true;
    });

    sc.setup = [
      { op: 'inPlay', cards: [ids.entry], value: true },
      { op: 'inPlay', cards: [ids.sealed, ids.mosaic, ids.tomb, ids.throne, ids.snake, ids.hall, ids.grand, ids.chamber], value: false }
    ];
    var oldSetup = sc.hooks && sc.hooks.setup;
    sc.hooks.setup = function (state, p) {
      if (oldSetup) oldSetup(state, p);
      state.flags = state.flags || {};
      var allowed = {};
      [ids.entry, ids.sealed, ids.mosaic, ids.tomb, ids.throne, ids.snake, ids.hall, ids.grand, ids.chamber].forEach(function (id) { allowed[id] = true; });
      Object.keys(state.locations || {}).forEach(function (id) {
        if (!allowed[id]) { delete state.locations[id]; return; }
        var on = id === ids.entry;
        state.locations[id].inPlay = on;
        state.locations[id].revealed = on;
        state.locations[id].doom = 0;
      });
      state.locations[ids.entry].revealed = true;
      state.locations[ids.entry].inPlay = true;
      state.gameRemoved = state.gameRemoved || [];
      ['04344_burial', '04344_underground', '04344_secret'].forEach(function (old) {
        if (state.gameRemoved.indexOf(old) < 0) state.gameRemoved.push(old);
      });
      state.flags.rt53066OriginalLocationsRemoved = ['Burial Pit', 'Underground Ruins', 'Secret Passage'];
      state.flags.rt53066PitVipers = [
        { key: 'tfaPitViper', cardId: '04078', name: '坑蝰蛇', setAside: true },
        { key: 'tfaPitViper', cardId: '04078', name: '坑蝰蛇', setAside: true },
        { key: 'tfaPitViper', cardId: '04078', name: '坑蝰蛇', setAside: true }
      ];
      state.flags.rt53066PoisonedAside = 4;
      state.explorationDeck = [];
      EXPLORE_LOCS.forEach(function (id) { state.explorationDeck.push({ kind: 'location', id: id }); });
      shuffle(state.explorationDeck);
      state.explorationSetAside = [];
      state.storyAssets = state.storyAssets || [];
      var relic = state.storyAssets.find(function (a) { return a && a.key === 'tfa04344Relic'; });
      if (!relic) state.storyAssets.push({ key: 'tfa04344Relic', name: '时代遗物', englishName: 'Relic of Ages', location: 'setAside', attachedTo: 'setAside' });
      else { relic.location = 'setAside'; relic.attachedTo = 'setAside'; relic.controller = null; }
      state.tfaSupplies = Object.assign({
        map: false, chalk: false, water: false, rope: false, torch: false, torches: false,
        canteen: false, binoculars: false, compass: false, keyEztli: false
      }, state.tfaSupplies || {});
      if (state.tfaSupplies.torch && !state.tfaSupplies.torches) state.tfaSupplies.torches = true;
      state.encounter = state.encounter || {};
      state.encounter.deck = (state.encounter.deck || []).filter(function (c) {
        var cid = String((c && (c.cardId || c.id)) || '');
        return cid !== '04062';
      });
      state.flags.rt53066HarbingerSpawned = false;
      state.flags.rt53066HarbingerSetAside = null;
      state.flags.rt53066HarbingerResources = 0;
      state.flags.rt53066GrandFlipped = false;
      state.flags.rt53066Scepter = false;
      state.flags.rt53066TombLink = null;
      state.flags.rt53078Spawning = false;
      syncGrand(state);
      syncSerpentGuardians(state);
      resetMapLinks(state);
    };

    function locLinkSymbols(loc) {
      return Array.isArray(loc && loc.connectionSymbols) ? loc.connectionSymbols : [];
    }
    function linkedBySymbols(a, b) {
      var sa = locLinkSymbols(a), sb = locLinkSymbols(b);
      if (a && a.multiSymbols && sb.length) return sa.some(function (x) { return sb.indexOf(x) >= 0; });
      if (b && b.multiSymbols && sa.length) return sb.some(function (x) { return sa.indexOf(x) >= 0; });
      return !!(b && b.symbol && sa.indexOf(b.symbol) >= 0);
    }
    function resetMapLinks(state) {
      var locs = Object.keys(state.locations || {}).map(function (id) { return state.locations[id]; });
      locs.forEach(function (l) { l.links = []; });
      locs.forEach(function (a) {
        if (!a || a.inPlay === false) return;
        locs.forEach(function (b) {
          if (!b || b.id === a.id || b.inPlay === false) return;
          if (!linkedBySymbols(a, b) && !linkedBySymbols(b, a)) return;
          if (a.links.indexOf(b.id) < 0) a.links.push(b.id);
          if (b.links.indexOf(a.id) < 0) b.links.push(a.id);
        });
      });
    }

    function linkNewLocation(state, loc) {
      if (!loc || loc.inPlay === false) return;
      loc.links = loc.links || [];
      Object.keys(state.locations || {}).forEach(function (id) {
        var other = state.locations[id];
        if (!other || other.id === loc.id || other.inPlay === false) return;
        if (!linkedBySymbols(loc, other) && !linkedBySymbols(other, loc)) return;
        if (loc.links.indexOf(other.id) < 0) loc.links.push(other.id);
        other.links = other.links || [];
        if (other.links.indexOf(loc.id) < 0) other.links.push(loc.id);
      });
    }

    add04344Hook(sc, 'explore', function (state, p) {
      if (!p || p.success !== true || !p.location) return;
      moveResentfulWildsToVictory(state, p.location);
      if (p.location.id === ids.grand) syncGrand(state);
      if (p.location.id === ids.throne) syncThrone(state);
      var card = String(p.location.cardId || '');
      if (card === '53024') {
        var n = Math.min(3, (state.players || []).filter(function (x) { return !x.defeated; }).length || 1);
        var pool = state.flags.rt53066PitVipers || [];
        var spawned = 0;
        for (var i = 0; i < n && pool.length; i++) {
          E.helpers.spawnEnemy(state, 'tfaPitViper', ids.snake);
          pool.shift();
          spawned++;
        }
        if (spawned) E.helpers.log(state, '蛇坑：生成 ' + spawned + ' 个放在一边的坑蝰蛇');
        else E.helpers.log(state, '蛇坑：没有可用的放在一边的坑蝰蛇');
        if (hasSupply(state, p.inv, 'binoculars')) {
          var from = p.from || (p.inv && p.inv.exploredFrom);
          if (from && state.locations[from]) {
            queueChoice(state, 'rt53066SnakeStay', p.inv, '蛇坑：是否留在原地点？', [
              { key: 'stay', label: '留在' + state.locations[from].name },
              { key: 'move', label: '移动到蛇坑' }
            ]);
            state.flags.rt53066SnakeFrom = from;
          }
        }
      }
      if (card === '53025') {
        var hall = p.location;
        var key = 'rt53066HallEntered_' + hall.id;
        if (!state.flags[key]) {
          state.flags[key] = true;
          hall.doom = (Number(hall.doom) || 0) + ((state.players || []).filter(function (x) { return !x.defeated; }).length || 1);
          E.helpers.log(state, '古代石厅：入场附带每调查员 1 个毁灭');
        }
      }
      if (card === '53027') {
        var ch = p.location;
        if (!state.flags.rt53066ChamberEntered) {
          state.flags.rt53066ChamberEntered = true;
          ch.doom = (Number(ch.doom) || 0) + 1;
          chamberRelic(state, ch);
          E.helpers.log(state, '时间石室：附属时代遗物并放置 1 个毁灭');
        }
      }
    });

    add04344Hook(sc, 'enterLocation', function (state, p) {
      if (!p || !p.location) return;
      var card = String(p.location.cardId || '');
      if (card === '53025') {
        var key = 'rt53066HallEntered_' + p.location.id;
        if (!state.flags[key]) {
          state.flags[key] = true;
          p.location.doom = (Number(p.location.doom) || 0) + ((state.players || []).filter(function (x) { return !x.defeated; }).length || 1);
        }
      }
      if (card === '53027' && !state.flags.rt53066ChamberEntered) {
        state.flags.rt53066ChamberEntered = true;
        p.location.doom = (Number(p.location.doom) || 0) + 1;
        chamberRelic(state, p.location);
      }
      linkNewLocation(state, p.location);
    });

    add04344Hook(sc, 'roundEnd', function (state) {
      syncThrone(state);
      syncGrand(state);
      syncSerpentGuardians(state);
      if (state.flags.rt53066TombLink) {
        var pair = state.flags.rt53066TombLink;
        var a = state.locations[pair[0]], b = state.locations[pair[1]];
        if (a && b) {
          a.links = (a.links || []).filter(function (x) { return x !== b.id; });
          b.links = (b.links || []).filter(function (x) { return x !== a.id; });
        }
        state.flags.rt53066TombLink = null;
      }
    });

    E.registerEncounterEffect('rt53066IllOmen', function (state, card, rng, inv) {
      var locs = Object.keys(state.locations || {}).filter(function (id) {
        var l = state.locations[id];
        return l && l.inPlay !== false && (state.players || []).some(function (p) { return !p.defeated && p.location === id; });
      });
      if (!locs.length) return;
      if (locs.length === 1) {
        state.locations[locs[0]].doom = (Number(state.locations[locs[0]].doom) || 0) + 1;
        (state.players || []).filter(function (p) { return p.location === locs[0]; }).forEach(function (p) {
          E.helpers.takeHorror(state, p, 1);
        });
        syncThrone(state);
        return;
      }
      queueChoice(state, 'rt53066IllOmenLoc', inv, '不祥之兆：选择放置毁灭的地点',
        locs.map(function (id) { return { key: id, label: state.locations[id].name }; }));
    });
    E.registerEncounterEffect('rt53066AncestralFear', function (state, card, rng, inv) {
      queueChoice(state, 'rt53066AncestralFear', inv, '先祖恐惧：选择一项', [
        { key: 'doom', label: '在当前地点放置1个毁灭并弃掉此卡' },
        { key: 'victory', label: '将此卡加入胜利区' }
      ]);
    });
    E.registerEncounterEffect('rt53066CurseYig', function (state, card, rng, inv) {
      inv.threats = inv.threats || [];
      inv.threats.push({
        id: '04085', cardId: '04085', name: '伊格的诅咒', type: 'test',
        testStat: 'will', testDifficulty: 2, testPerVengeance: true, cost: 1,
        maxHealthPenalty: 1, combatPenalty: 1,
        text: '你得到-1战斗、-1生命，并获得蛇族特性。行动：检定意志(2)，胜利区每有1点复仇难度+1；成功则弃掉此卡。'
      });
      inv.maxHealth = Math.max(1, (Number(inv.maxHealth) || 0) - 1);
      inv.combatPenalty = (Number(inv.combatPenalty) || 0) + 1;
      inv.curseYig = true;
      if (Array.isArray(inv.traits)) {
        if (inv.traits.indexOf('蛇族') < 0) inv.traits.push('蛇族');
      } else {
        inv.traits = (String(inv.traits || '') + '. 蛇族').replace(/^\.\s*/, '');
      }
      E.helpers.log(state, '伊格的诅咒：进入威胁区，-1战斗/-1生命并获得蛇族');
    });

    add04344Hook(sc, 'choiceResolved', function (state, p) {
      if (!p) return;
      var inv = (state.players || []).find(function (x) { return x && String(x.id) === String(p.inv || p.invId); }) || state.inv;
      if (p.id === 'rt53066TorchesPick') {
        var picked = state.flags.rt53066Torches || {};
        var all = picked.all || [];
        var ix = Number(p.choice);
        all.forEach(function (x, i) {
          if (i !== ix) (state.explorationDeck = state.explorationDeck || []).push(x);
        });
        shuffleInPlace(state.explorationDeck || []);
        state.flags.rt53066Torches = null;
        E.helpers.log(state, '检查补给品：弃掉 ' + ((all[ix] && (all[ix].name || all[ix].key)) || '1 张'));
      } else if (p.id === 'rt53066IllOmenLoc' && state.locations[p.choice]) {
        var loc = state.locations[p.choice];
        loc.doom = (Number(loc.doom) || 0) + 1;
        (state.players || []).filter(function (x) { return !x.defeated && x.location === loc.id; }).forEach(function (x) {
          E.helpers.takeHorror(state, x, 1);
        });
        syncThrone(state);
        E.helpers.log(state, '不祥之兆：' + loc.name + ' 获得1毁灭，所在地点调查员受到1恐惧');
      } else if (p.id === 'rt53066AncestralFear') {
        if (p.choice === 'doom') {
          if (inv && inv.location && state.locations[inv.location]) {
            state.locations[inv.location].doom = (Number(state.locations[inv.location].doom) || 0) + 1;
            syncThrone(state);
            E.helpers.log(state, '先祖恐惧：' + state.locations[inv.location].name + ' 获得1毁灭，弃掉此卡');
          }
        } else {
          state.victoryDisplay = state.victoryDisplay || [];
          state.victoryDisplay.push({ id: '04093', cardId: '04093', name: '先祖恐惧', victory: 0, vengeance: 0, source: 'treachery' });
          E.helpers.log(state, '先祖恐惧：加入胜利区');
        }
      } else if (p.id === 'rt53066MosaicTarget' && removeOneDoom(state, p.choice)) {
        syncThrone(state);
        E.helpers.log(state, '镶嵌石室：从地点移除 1 个毁灭');
      } else if (p.id === 'rt53066TombTarget') {
        var to = state.locations[p.choice];
        if (to && inv) tombMove(state, inv, to);
      } else if (p.id === 'rt53066SnakeStay') {
        if (p.choice === 'stay') {
          var back = state.flags.rt53066SnakeFrom;
          if (back) { inv.location = back; E.helpers.log(state, '蛇坑：用双筒望远镜留在 ' + state.locations[back].name); }
        }
      } else if (p.id === 'rt53077Asset') {
        var tindalos = (state.enemies || []).find(function (e) { return e && e.id === state.flags.rt53077Enemy; });
        var asset = (inv.assets || []).find(function (a) { return a && a.id === p.choice; });
        finishTindalosAsset(state, inv, asset, tindalos);
      }
    });

    add04344Hook(sc, 'threatDiscarded', function (state, p) {
      var t = p && p.threat;
      var inv = p && p.inv;
      if (!t || !inv || String(t.cardId || '') !== '04085') return;
      inv.curseYig = false;
      if (Array.isArray(inv.traits)) inv.traits = inv.traits.filter(function (x) { return x !== '蛇族'; });
      else inv.traits = String(inv.traits || '').replace(/\.\s*蛇族|蛇族\.?\s*/g, '');
      E.helpers.log(state, '伊格的诅咒：已弃掉，恢复生命与战斗');
    });

    add04344Hook(sc, 'mythosEnd', function (state) { syncThrone(state); syncGrand(state); });
    add04344Hook(sc, 'gameStart', function (state) { syncGrand(state); syncThrone(state); resetMapLinks(state); });
    add04344Hook(sc, 'actAdvanced', function (state, p) {
      if (p && p.stage === 3 && state.flags.rt53066SealedLink) {
        var sealed = state.locations[ids.sealed], chamber = state.locations[ids.chamber];
        if (sealed && chamber) {
          sealed.links = (sealed.links || []).filter(function (x) { return x !== chamber.id; });
          chamber.links = (chamber.links || []).filter(function (x) { return x !== sealed.id; });
        }
        state.flags.rt53066SealedLink = false;
      }
    });

    sc.enemyPhaseEnd = function (state) {
      (state.enemies || []).slice().forEach(function (e) {
        if (e && e.cardId === '53077') {
          var ix = state.enemies.indexOf(e);
          if (ix >= 0) state.enemies.splice(ix, 1);
          E.helpers.log(state, '廷达洛斯首领：敌影阶段结束时离场');
        }
      });
    };
    add04344Hook(sc, 'enemySpawned', function (state, p) {
      var e = p && p.enemy;
      if (!e) return;
      if (String(e.cardId || '') === '04062') {
        var living = Math.max(1, (state.players || []).filter(function (x) { return !x.defeated; }).length);
        e.card = '53018'; e.cardId = '53018'; e.key = 'rt53066Harbinger';
        e.name = '瓦卢西亚的预示者（沉睡者归来）';
        e.fight = 2; e.evade = 4; e.maxHealth = 10 * living; e.health = e.maxHealth;
        e.damage = 2; e.horror = 2; e.vengeance = 5; e.elite = true;
        e.alert = true; e.hunter = true; e.retaliate = true; e.healthPerInvestigator = true;
        e.traits = '类人. 怪物. 蛇族. 精英'; e.resources = 0;
        state.flags.rt53066HarbingerReplaced = true;
        E.helpers.log(state, '原版瓦卢西亚的预示者被新版（沉睡者归来）替换');
      }
      if (e.cardId === '53079') syncSerpentGuardians(state);
      if (e.cardId === '53071') {
        (state.enemies || []).filter(function (x) {
          return x && x.location === e.location && String(x.traits || '').indexOf('教徒') >= 0;
        }).forEach(function (x) {
          if (x !== e) x.doom = (Number(x.doom) || 0) + 1;
        });
      }
    });
    add04344Hook(sc, 'enemyStatModifiers', function (state, p) {
      var e = p && p.enemy;
      if (!e || e.cardId !== '53018') return;
      var per = Math.max(1, (state.players || []).filter(function (x) { return !x.defeated; }).length);
      var dmg = Math.max(0, (Number(e.maxHealth) || 10) - (Number(e.health) || 0));
      if (dmg >= per * 5) {
        p.fight = (Number(p.fight) || 0) + 2;
        p.evade = Math.max(0, (Number(p.evade) || 0) - 2);
      }
    });
    add04344Hook(sc, 'enemyAttackedByInvestigator', function (state, p) {
      if (p && p.success && p.enemy && p.enemy.cardId === '53018') addHarbingerResource(state, p.enemy);
    });
    add04344Hook(sc, 'enemyEvaded', function (state, p) {
      if (p && p.enemy && p.enemy.cardId === '53018') addHarbingerResource(state, p.enemy);
    });

    add04344Hook(sc, 'encounterDrawn', function (state, p) {
      var card = p && p.card;
      var inv = p && p.inv;
      if (!card || String(card.cardId || card.id || '') !== '53078' || state.flags.rt53078Spawning) return;
      var copies = (state.victoryDisplay || []).filter(function (v) { return v && (v.id === '53078' || v.cardId === '53078'); });
      if (!copies.length) return;
      state.victoryDisplay = (state.victoryDisplay || []).filter(function (v) {
        return !(v && (v.id === '53078' || v.cardId === '53078'));
      });
      var veng = copies.reduce(function (n, v) { return n + (Number(v.vengeance) || 0); }, 0);
      if (veng) state.vengeance = Math.max(0, (Number(state.vengeance) || 0) - veng);
      state.flags.rt53078Spawning = true;
      copies.forEach(function () {
        E.helpers.spawnEnemy(state, 'tfa53078', (inv && inv.location) || (state.inv && state.inv.location));
      });
      state.flags.rt53078Spawning = false;
      syncSerpentGuardians(state);
      E.helpers.log(state, '复仇巨蛇：从胜利区抽出 ' + copies.length + ' 张同名敌人');
    });

    function finishTindalosAsset(state, inv, asset, e) {
      if (asset && inv) {
        inv.assets = (inv.assets || []).filter(function (a) { return a !== asset; });
        inv.deck = inv.deck || [];
        inv.deck.push(asset.cardId || asset.card || asset.id);
        for (var i = inv.deck.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var t = inv.deck[i]; inv.deck[i] = inv.deck[j]; inv.deck[j] = t;
        }
        if (asset.damage) inv.damage = (Number(inv.damage) || 0) + asset.damage;
        if (asset.horror) inv.horror = (Number(inv.horror) || 0) + asset.horror;
      }
      var ix = (state.enemies || []).indexOf(e);
      if (ix >= 0) state.enemies.splice(ix, 1);
      E.helpers.log(state, '廷达洛斯首领：攻击后弃掉自身');
    }
    add04344Hook(sc, 'enemyAttacked', function (state, p) {
      var e = p && p.enemy;
      if (!e || e.cardId !== '53077' || e.health <= 0) return;
      var inv = p.target || state.inv;
      var assets = (inv.assets || []).filter(function (a) { return a && !a.story && !a.storyAsset; });
      if (assets.length > 1 && !state.pendingChoice) {
        state.flags.rt53077Enemy = e.id;
        queueChoice(state, 'rt53077Asset', inv, '廷达洛斯首领：选择洗回牌库的支援',
          assets.map(function (a) { return { key: a.id, label: a.name || a.card }; }));
        return;
      }
      finishTindalosAsset(state, inv, assets[0], e);
    });
    sc.shroudModifier = function (state, inv, loc, base) {
      var g = (state.enemies || []).find(function (e) { return e && e.cardId === '53079' && e.health > 0 && e.location === loc.id; });
      if (g && !g.engaged) return (Number(base) || 0) + 2;
      return Number(base) || 0;
    };
    sc.statModifier = function (state, inv, key) {
      if (inv && inv.curseYig && (key === 'combat' || key === 'fight')) return -1;
      return 0;
    };
    E.ENEMIES['tfaPitViper'] = E.ENEMIES['tfaPitViper'] || { name: '坑蝰蛇', card: '04078', cardId: '04078', fight: 3, evade: 3, health: 1, damage: 1, horror: 0, vengeance: 1, traits: '生物. 蛇族', text: '强制 - 坑蝰蛇的攻击造成伤害后：如果你未中毒，将中毒弱点放入威胁区。' };
    E.ENEMIES['tfa53071'] = { name: '兄弟会侍僧', card: '53071', cardId: '53071', fight: 3, evade: 1, health: 1, damage: 0, horror: 1, aloof: true, spawnAt: 'mostCultists', traits: '类人. 教徒', text: '生成 - 教徒敌人最多的地点。冷漠。强制 - 兄弟会侍僧进入游戏后：在其所在地点的每个其他教徒敌人上放置1个毁灭。' };
    E.ENEMIES['tfa53072'] = { name: '被窃心智', card: '53072', cardId: '53072', fight: 1, evade: 3, health: 4, damage: 2, horror: 0, retaliate: true, spawnAnyEmpty: true, doomFightBonus: true, doomOnSelfAtMythosEnd: true, traits: '类人. 教徒', text: '生成 - 任意无人地点。反击。被窃心智上每有1个毁灭，战力+1。强制 - 神话阶段结束时：在被窃心智上放置1个毁灭。' };
    E.ENEMIES['tfa53077'] = { name: '廷达洛斯首领', card: '53077', cardId: '53077', fight: 4, evade: 4, health: 3, damage: 1, horror: 1, alert: true, retaliate: true, traits: '怪物. 异次元. 廷达洛斯', text: '警戒。反击。强制 - 攻击你后把一张非剧情支援洗回牌库并弃掉本敌人。强制 - 敌影阶段结束时弃掉。' };
    E.ENEMIES['tfa53078'] = { name: '复仇巨蛇', card: '53078', cardId: '53078', fight: 2, evade: 2, health: 2, damage: 1, horror: 1, hunter: true, vengeance: 0, traits: '类人. 怪物. 蛇族', text: '猎手。强制 - 你抽到复仇巨蛇后：同时抽出胜利区中的每张复仇巨蛇。' };
    E.ENEMIES['tfa53079'] = { name: '蛇族守卫', card: '53079', cardId: '53079', fight: 4, evade: 1, health: 5, damage: 2, horror: 0, aloof: true, hunter: true, spawnAt: 'nearestClues', traits: '构造体. 蛇族', text: '生成 - 最近的有线索地点。冷漠。未交战时所在地点隐蔽+2。胜利区复仇≥3时失去冷漠并获得猎手。' };

    function hasAnyCopy(list, key) {
      return (list || []).some(function (x) {
        var cid = String((x && (x.cardId || x.id)) || '');
        return cid === String(key) || (x && String(x.key || '') === String(key));
      });
    }
    function countEncounterCopies(state, key) {
      return (state.encounter && state.encounter.deck ? state.encounter.deck : []).filter(function (x) {
        return String((x && (x.cardId || x.id)) || '') === String(key);
      }).length;
    }
    function addHarbingerResource(state, e) {
      if (!e || e.cardId !== '53018' || e.health <= 0) return;
      e.resources = (Number(e.resources) || 0) + 1;
      var per = Math.max(1, (state.players || []).filter(function (x) { return !x.defeated; }).length);
      if (e.resources >= per * 2) {
        var ix = (state.enemies || []).indexOf(e);
        if (ix >= 0) state.enemies.splice(ix, 1);
        state.flags.rt53066HarbingerSetAside = {
          name: e.name, damage: Number(e.damageTaken) || (Number(e.maxHealth) - Number(e.health)),
          resources: e.resources
        };
        E.helpers.log(state, '瓦卢西亚的预示者：资源达到每调查员 2 个，带着伤害遁去身影');
      }
    }

    var BASE_QTY = {
      '04076': 2, '04077': 2, '04078': 3, '04079': 1, '04080': 3, '04081': 3, '04082': 2,
      '04083': 3, '04084': 1, '04085': 2, '04086': 2, '04087': 2, '04088': 3, '04089': 2,
      '04090': 3, '04091': 2, '04092': 2, '04093': 2, '04094': 3, '04095': 2, '04096': 2,
      '04097': 2, '04098': 2, '04099': 2, '04100': 1, '04101': 2, '01166': 3, '01167': 2
    };
    var REPLACED = {
      '04078': 1, '04081': 1, '04082': 1, '04090': 1, '04091': 1, '04095': 1,
      '04096': 1, '04097': 1, '04098': 1, '04099': 1, '04100': 1, '04062': 1
    };
    var rebuilt = [];
    var seenBase = {};
    (sc.encounters || []).forEach(function (c) {
      var cid = String((c && (c.cardId || c.id)) || '');
      if (!cid || !BASE_QTY[cid] || REPLACED[cid] || seenBase[cid]) return;
      if (String(c.key || '').indexOf('oa_g_53066') === 0) return;
      seenBase[cid] = true;
      var q = BASE_QTY[cid] || 1;
      for (var i = 0; i < q; i++) {
        var clone = Object.assign({}, c);
        if (cid === '04092') { clone.effect = 'rt53066IllOmen'; clone.peril = true; }
        if (cid === '04093') { clone.effect = 'rt53066AncestralFear'; clone.peril = true; clone.surge = true; }
        if (cid === '04085') { clone.effect = 'rt53066CurseYig'; }
        if (cid === '04101') clone.surge = true;
        rebuilt.push(clone);
      }
    });

    var extra = [
      { key: '53071', id: '53071', cardId: '53071', name: '兄弟会侍僧', englishName: 'Brotherhood Acolyte', qty: 3,
        text: '生成 - 教徒敌人最多的地点。冷漠。强制 - 兄弟会侍僧进入游戏后：在其所在地点的每个其他教徒敌人上放置1个毁灭。',
        enemy: 'tfa53071', spawnAt: 'mostCultists', fight: 3, evade: 1, health: 1, damage: 0, horror: 1,
        aloof: true, traits: '类人. 教徒' },
      { key: '53072', id: '53072', cardId: '53072', name: '被窃心智', englishName: 'Stolen Mind', qty: 1,
        text: '生成 - 任意无人地点。反击。被窃心智上每有1个毁灭，战力+1。强制 - 神话阶段结束时：在被窃心智上放置1个毁灭。',
        enemy: 'tfa53072', spawnAnyEmpty: true, fight: 1, evade: 3, health: 4, damage: 2, horror: 0,
        retaliate: true, doomFightBonus: true, doomOnSelfAtMythosEnd: true, traits: '类人. 教徒' },
      { key: '53073', id: '53073', cardId: '53073', name: '来自另一个时间', englishName: 'From Another Time', qty: 2,
        text: '显现 - 检定智力(4)。在场上每个教徒敌人上尽可能均匀地放置X毁灭。X为你失败的差额。若失败且场上没有教徒敌人，改为从遭遇牌库和弃牌堆搜寻一个教徒敌人并抽出。混洗遭遇牌库。',
        effect: 'rt53073FromAnotherTime' },
      { key: '53074', id: '53074', cardId: '53074', name: '怨恨的荒野', englishName: 'Resentful Wilds', qty: 2,
        text: '显现 - 受到1点恐惧，将怨恨的荒野附属到最近的没有同名附属的地点上。强制 - 在附属地点成功探索后：将怨恨的荒野加入胜利区。',
        effect: 'rt53074ResentfulWilds', attach: true, vengeance: 1, traits: '险境' },
      { key: '53075', id: '53075', cardId: '53075', name: '周密计划', englishName: 'Best-Laid Plans', qty: 3,
        text: '险境。显现 - 你必须选择一项：失去2个行动；或将遭遇牌库顶牌洗入探索牌库。',
        effect: 'rt53075BestLaidPlans', peril: true, traits: '失误' },
      { key: '53076', id: '53076', cardId: '53076', name: '时间线融合', englishName: 'Merging Timelines', qty: 3,
        text: '显现 - 弃掉你的牌库顶5张牌。你每有一张手牌与其中一张同名，弃掉该手牌并失去1个行动。此效果弃掉的弱点洗回牌库。',
        effect: 'rt53076MergingTimelines', traits: '妖术' },
      { key: '53077', id: '53077', cardId: '53077', name: '廷达洛斯首领', englishName: 'Tindalos Alpha', qty: 2,
        text: '警戒。反击。强制 - 廷达洛斯首领攻击你后：把你控制的一张非剧情支援洗回牌库，将其伤害和恐惧移到你身上，弃掉本敌人。强制 - 敌影阶段结束时：弃掉廷达洛斯首领。',
        enemy: 'tfa53077', fight: 4, evade: 4, health: 3, damage: 1, horror: 1, alert: true, retaliate: true,
        traits: '怪物. 异次元. 廷达洛斯' },
      { key: '53078', id: '53078', cardId: '53078', name: '复仇巨蛇', englishName: 'Vengeful Serpent', qty: 3,
        text: '猎手。强制 - 你抽到复仇巨蛇后：同时抽出胜利区中的每张复仇巨蛇。',
        enemy: 'tfa53078', fight: 2, evade: 2, health: 2, damage: 1, horror: 1, hunter: true, vengeance: 0,
        traits: '类人. 怪物. 蛇族' },
      { key: '53079', id: '53079', cardId: '53079', name: '蛇族守卫', englishName: 'Serpent Guardian', qty: 1,
        text: '生成 - 最近的有线索地点。冷漠。未交战时所在地点隐蔽+2。胜利区复仇≥3时，蛇族守卫失去冷漠并获得猎手。',
        enemy: 'tfa53079', spawnAt: 'nearestClues', fight: 4, evade: 1, health: 5, damage: 2, horror: 0,
        aloof: true, hunter: true, traits: '构造体. 蛇族' },
      { key: '53080', id: '53080', cardId: '53080', name: '伊格之怒', englishName: 'Wrath of Yig', qty: 1,
        text: '显现 - 检定意志(2)，胜利区每有1点复仇难度+1。若失败，将一张放在一边的中毒弱点放入你的威胁区；若不能，受到2点伤害。',
        effect: 'rt53080WrathOfYig', traits: '力量' },
      { key: 'rt53066Harbinger', id: '53018', cardId: '53018', name: '瓦卢西亚的预示者（沉睡者归来）', englishName: 'Harbinger of Valusia (The Sleeper Returns)', qty: 1,
        text: '警戒。猎手。反击。当此敌人上累积了每调查员至少5点伤害时，它获得+2战力、-2闪避。强制 - 在一次对此敌人的成功攻击或闪避尝试结束后：在其上放置1个资源。然后，如果其上有每调查员2个资源，它嘶嘶作响地消失。',
        enemy: 'rt53066Harbinger', fight: 2, evade: 4, health: 10, healthPerInvestigator: true, damage: 2, horror: 2,
        vengeance: 5, elite: true, alert: true, hunter: true, retaliate: true, traits: '类人. 怪物. 蛇族. 精英' }
    ];
    extra.forEach(function (x) {
      var q = Number(x.qty) || 1;
      for (var i = 0; i < q; i++) {
        var clone = Object.assign({}, x);
        delete clone.qty;
        rebuilt.push(clone);
      }
    });
    sc.encounters = rebuilt;

    E.registerEncounterEffect('rt53073FromAnotherTime', function (state, card, rng, inv) {
      E.helpers.runTestThen(state, 'int', 4, rng || Math.random, { inv: inv }, function (ok, margin) {
        if (ok) return;
        var fail = Math.max(1, Number((state.lastTest && state.lastTest.by) || 1));
        var cultists = (state.enemies || []).filter(function (e) { return e.health > 0 && String(e.traits || '').indexOf('教徒') >= 0; });
        if (!cultists.length) {
          var isCultistCard = function (c) {
            if (!c) return false;
            var def = c.enemy ? E.ENEMIES[c.enemy] : null;
            return (def && String(def.traits || '').indexOf('教徒') >= 0)
              || String(c.name || '').indexOf('教徒') >= 0
              || String(c.name || '').indexOf('侍僧') >= 0;
          };
          var deckCultist = (state.encounter.deck || []).findIndex(isCultistCard);
          var discardCultist = (state.encounter.discard || []).findIndex(isCultistCard);
          var drawn = null;
          if (deckCultist >= 0) drawn = state.encounter.deck.splice(deckCultist, 1)[0];
          else if (discardCultist >= 0) drawn = state.encounter.discard.splice(discardCultist, 1)[0];
          shuffle(state.encounter.deck);
          if (drawn) E.helpers.resolveEncounterCard(state, drawn, rng || Math.random, inv);
          return;
        }
        for (var i = 0; i < fail; i++) { var e = cultists[i % cultists.length]; e.doom = (Number(e.doom) || 0) + 1; }
        E.helpers.log(state, '来自另一个时间：在教徒敌人上放置 ' + fail + ' 个毁灭');
      });
    });
    E.registerEncounterEffect('rt53074ResentfulWilds', function (state, card, rng, inv) {
      E.helpers.takeHorror(state, inv, 1);
      var target = nearestAttachmentLocation(state, inv && inv.location);
      if (!target) {
        E.helpers.log(state, '怨恨的荒野：没有可附属的地点');
        return;
      }
      target.attachments = target.attachments || [];
      target.attachments.push({ id: '53074', cardId: '53074', name: '怨恨的荒野', text: '在附属地点成功探索后加入胜利区（复仇1）。' });
      state.flags.rt53074Copies = (state.flags.rt53074Copies || []).concat([target.id]);
      E.helpers.log(state, '怨恨的荒野附属到 ' + target.name);
    });
    E.registerEncounterEffect('rt53075BestLaidPlans', function (state, card, rng, inv) {
      queueChoice(state, 'rt53075Choice', inv, '周密计划：选择一项', [
        { key: 'actions', label: '失去 2 个行动' },
        { key: 'shuffle', label: '将遭遇牌库顶牌洗入探索牌库' }
      ]);
    });
    E.registerEncounterEffect('rt53076MergingTimelines', function (state, card, rng, inv) {
      inv.discard = inv.discard || [];
      inv.deck = inv.deck || [];
      inv.hand = inv.hand || [];
      var top = inv.deck.splice(Math.max(0, inv.deck.length - 5), Math.min(5, inv.deck.length));
      top.forEach(function (id) { inv.discard.push(id); });
      var names = top.map(function (id) { return (E.CARDS[id] || {}).name || id; });
      var lost = 0;
      var weaknesses = [];
      (inv.hand || []).slice().forEach(function (id) {
        var n = (E.CARDS[id] || {}).name || id;
        if (names.indexOf(n) >= 0) {
          var ix = inv.hand.indexOf(id); if (ix >= 0) { inv.hand.splice(ix, 1); inv.discard.push(id); lost++; weaknesses.push(id); }
        }
      });
      inv.actions = Math.max(0, (Number(inv.actions) || 0) - lost);
      top.forEach(function (id) { weaknesses.push(id); });
      var weakOnly = [];
      weaknesses.forEach(function (id) {
        var c = E.CARDS[id] || {};
        if (c.type === 'weakness' || c.subtype === 'weakness' || c.subtypeCode === 'weakness') weakOnly.push(id);
      });
      weakOnly.forEach(function (id) {
        var ix = inv.discard.indexOf(id);
        if (ix >= 0) inv.discard.splice(ix, 1);
        inv.deck.push(id);
      });
      if (weakOnly.length) shuffle(inv.deck);
      E.helpers.log(state, '时间线融合：弃掉牌库顶 5 张，弃手牌 ' + lost + ' 张并失去 ' + lost + ' 行动；洗回弱点 ' + weakOnly.length + ' 张');
    });
    E.registerEncounterEffect('rt53080WrathOfYig', function (state, card, rng, inv) {
      var diff = 2 + Math.max(0, Number(state.vengeance) || 0);
      E.helpers.runTestThen(state, 'will', diff, rng || Math.random, { inv: inv }, function (ok) {
        if (ok) return;
        var aside = Number(state.flags.rt53066PoisonedAside) || 0;
        var poisoned = !!(inv.poisoned || (inv.threats || []).some(function (t) { return t && (t.cardId === '04102' || t.id === '04102'); }));
        if (!poisoned && aside > 0) {
          inv.poisoned = true;
          inv.threats = inv.threats || [];
          inv.threats.push({ id: '04102', cardId: '04102', name: '中毒', type: 'permanent', permanent: true, text: '你中毒了。' });
          state.flags.rt53066PoisonedAside = aside - 1;
          E.helpers.log(state, '伊格之怒：中毒弱点（04102）进入威胁区');
        } else {
          E.helpers.takeDamage(state, inv, 2);
          E.helpers.log(state, '伊格之怒：无法放置中毒弱点，受到 2 点伤害');
        }
      });
    });

    add04344Hook(sc, 'choiceResolved', function (state, p) {
      if (!p) return;
      var inv = (state.players || []).find(function (x) { return x && String(x.id) === String(p.inv); }) || state.inv;
      if (p.id === 'rt53075Choice') {
        if (p.choice === 'actions') inv.actions = Math.max(0, (Number(inv.actions) || 0) - 2);
        else {
          var deck = state.encounter.deck || [];
          if (deck.length) {
            var c = deck.pop();
            state.explorationDeck = state.explorationDeck || [];
            state.explorationDeck.push({ kind: c.enemy ? 'enemy' : 'treachery', key: c.key || c.id || c.name });
            shuffle(state.explorationDeck);
          }
        }
      }
    });

    var oldExplore = sc.hooks.explore;
    sc.hooks.explore = function (state, p) {
      if (oldExplore) oldExplore(state, p);
      if (!p || p.success !== true) return;
      var pool = state.encounter || {};
      var deck = pool.deck || [];
      if (!deck.length) return;
      var card = deck.pop();
      var encDef = (sc.encounters || []).find(function (c) { return String(c.key || c.id) === String(card.key || card.id); });
      state.explorationDeck = state.explorationDeck || [];
      state.explorationDeck.push({ kind: (encDef && encDef.enemy) ? 'enemy' : 'treachery', key: card.key || card.id || card.name });
      shuffle(state.explorationDeck);
      E.helpers.log(state, '重返时间倒流：成功探索后，遭遇牌库顶“' + (card.name || card.key || '卡牌') + '”洗入探索牌库');
    };

    sc.returnToLocationCards = {
      '53019': ids.entry, '53020': ids.sealed, '53021': ids.mosaic, '53022': ids.tomb,
      '53023': ids.throne, '53024': ids.snake, '53025': ids.hall, '53026': ids.grand, '53027': ids.chamber
    };
    sc.officialLocationCards = ['53019', '53020', '53021', '53022', '53023', '53024', '53025', '53026', '53027'];
    sc.how = '重返版：入口在场，7 张重返地点组成探索牌库（不含探索诡计）；封闭通道可用埃兹特里的钥匙直接找出时间石室并跳到第 2 幕；成功探索后遭遇牌库顶牌洗入探索牌库。其余三幕、无议程、时代遗物与伊格流程继承 04344。';
  })();

  function rtShuffle(list, rng) {
    var r = rng || Math.random;
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }

  /* 52034《重返不可名状的誓约》：v.III/v.IV 第二幕、疯狂之主、根除疗法、朦胧记忆。 */
  (function install52034ReturnContent() {
    var sc = E.SCENARIOS.oa_52034;
    if (!sc || !E.helpers) return;
    var H = E.helpers;
    var CELL = '03178';
    var INFIRMARY = '03174';

    E.CARDS['52037'] = E.CARDS['52037'] || {
      name: '疯狂之主', englishName: 'Host of Insanity', type: 'enemy', traits: '怪物. 精英',
      text: '群体。猎手。每调查员 +2 生命。行动：若你控制黑玛瑙扣环，谈判；自动躲避。'
    };
    E.CARDS['52038'] = {
      name: '根除疗法', englishName: 'Radical Treatment', type: 'treachery', peril: false,
      text: '强制 - 回合结束：丹尼尔的控制者受到 2 点恐惧。行动：在医务室检定意志或智力(6)，成功则把本卡放入胜利区；控制黑玛瑙扣环时难度 -3。'
    };
    E.CARDS['52039'] = {
      name: '朦胧记忆', englishName: 'Clouded Memory', type: 'treachery', peril: true,
      text: '险境。启示：选择一项 - 让一名调查员从其地点能力记住的事中失忆；或受到 1 点恐惧且本卡获得涌动。'
    };

    sc.enemies = sc.enemies || {};
    sc.enemies.oa_e_52034_52037 = E.ENEMIES['oa_e_52034_52037'] || {
      name: '疯狂之主', englishName: 'Host of Insanity', key: 'oa_e_52034_52037', cardId: '52037',
      fight: 4, evade: 4, health: 4, damage: 1, horror: 1, victory: 1,
      massive: true, hunter: true, elite: true, traits: '怪物. 精英',
      text: '群体。猎手。每调查员 +2 生命。行动：若你控制黑玛瑙扣环，谈判；自动躲避。'
    };
    Object.assign(sc.enemies.oa_e_52034_52037, {
      key: 'oa_e_52034_52037', cardId: '52037', healthBonusPerInvestigator: 2,
      massive: true, hunter: true, victory: 1, parley: { custom: true }
    });

    sc.encounters = sc.encounters || [];
    ['52038', '52039'].forEach(function (id) {
      if (!sc.encounters.some(function (c) { return String(c.cardId) === id; })) {
        sc.encounters.push({
          key: 'rt52034_' + id, cardId: id, name: E.CARDS[id].name,
          treachery: true, peril: id === '52039', effect: id === '52039' ? 'rt52039' : null
        });
      }
    });
    E.registerEncounterEffect('rt52039', function (state, card, rng, inv) {
      /* 二选一：默认走“受 1 恐惧并涌动”分支；失忆分支由地点能力记录位清除。 */
      H.takeHorror(state, inv, 1);
      state.flags.rt52039Surge = true;
      state.encounterSurge = true;
      H.log(state, inv.name + '：朦胧记忆 - 受到 1 点恐惧，本卡获得涌动。');
    });

    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      state.flags = state.flags || {};
      state.rt52034Aside = (state.rt52034Aside || []).concat([
        { key: 'rt52037', cardId: '52037', name: '疯狂之主', enemy: 'rt52037' }
      ]);
      state.flags.rt52034AsideCount = state.rt52034Aside.length;
      /* 基础数据里两张重返诡计只有名称、没有 cardId，这里补齐，保证遭遇结算可查。 */
      (state.encounter && state.encounter.deck || []).forEach(function (c) {
        if (!c) return;
        if (/根除疗法/.test(c.name || '') && !c.cardId) { c.cardId = '52038'; c.key = 'rt52034_52038'; }
        if (/朦胧记忆/.test(c.name || '') && !c.cardId) { c.cardId = '52039'; c.key = 'rt52034_52039'; }
      });
      H.log(state, '重返设置：疯狂之主与根除疗法置于场外；第二幕将按信念/怀疑使用 v.III 或 v.IV。');
    };

    var baseActAdvanced = sc.hooks.actAdvanced;
    sc.hooks.actAdvanced = function (state, payload) {
      if (baseActAdvanced) baseActAdvanced(state, payload);
      if (!payload || payload.stage !== 2) return;
      state.flags = state.flags || {};
      var f = state.flags;
      var conviction = (f.ccConviction ? 1 : 0) + (f.pmConviction ? 1 : 0) + (Number(f.conviction) || 0);
      var doubt = (f.ccDoubt ? 1 : 0) + (f.pmDoubt ? 1 : 0) + (Number(f.doubt) || 0);
      var variant = conviction >= doubt ? '52035' : '52036';
      state.flags.rt52034Act2 = variant;
      state.act.cardId = variant;
      state.act.label = variant === '52035' ? '第2幕 · 真正的可怕之人（v.III）' : '第2幕 · 真正的可怕之人（v.IV）';
      state.act.text = '目标 - 在有丹尼尔的病人拘禁室寻找他。';
      H.log(state, '重返第二幕：信念 ' + conviction + ' / 怀疑 ' + doubt + '，使用 v.' + (variant === '52035' ? 'III' : 'IV') + '。');
    };

    var baseActAdvance3 = sc.hooks.actAdvanced;
    /* 第二幕背面在推进到第三幕时结算；与上面的卡面选择共用同一个钩子。 */
    sc.hooks.actAdvanced = function (state, payload) {
      if (baseActAdvance3) baseActAdvance3(state, payload);
      if (!payload || payload.stage !== 3) return;
      state.flags = state.flags || {};
      var variant = state.flags.rt52034Act2;
      if (!variant) return;
      state.enemies = state.enemies || [];
      state.storyAssets = state.storyAssets || [];
      state.enemies = state.enemies.filter(function (e) { return e && e.key !== 'uoDaniel'; });
      state.storyAssets = state.storyAssets.filter(function (a) { return a && a.key !== 'uoDanielAlly'; });
      if (variant === '52035') {
        if (!state.enemies.some(function (e) { return e && e.key === 'rt52037' && e.health > 0; })) {
          H.spawnEnemy(state, 'oa_e_52034_52037', CELL);
          H.log(state, 'v.III 背面：疯狂之主在病人拘禁室的丹尼尔牢房生成。');
        }
      } else {
        var atCell = H.livingPlayers(state).filter(function (p) { return p.location === CELL; });
        var pick = atCell[0] || H.livingPlayers(state)[0];
        if (pick) {
          state.storyAssets.push({
            key: 'uoDanielAlly', name: '丹尼尔·契斯特菲尔德', cardId: '03182a',
            controller: pick.id, location: CELL, asset: true, ally: true,
            health: 1, maxHealth: 1, sanity: 3, maxSanity: 3, rtTreatment: true,
            text: '盟友。强制 - 回合结束：你受到 2 点恐惧。行动：在医务室检定意志或智力(6)移除根除疗法。'
          });
          state.flags.rt52034DanielTreatment = pick.id;
          H.log(state, 'v.IV 背面：' + pick.name + ' 获得丹尼尔，根除疗法附属其上。');
        }
      }
      /* 遭遇弃牌堆与幕牌库下的敌人洗回遭遇牌库。 */
      var beneath = (state.uoBeneathAct || []).slice();
      var discard = ((state.encounter && state.encounter.discard) || []).slice();
      if (state.encounter) {
        state.encounter.deck = (state.encounter.deck || []).concat(beneath, discard);
        state.encounter.discard = [];
        rtShuffle(state.encounter.deck, state.uoRng);
      }
      state.uoBeneathAct = [];
      H.log(state, '第二幕背面：弃牌堆与幕下 ' + (beneath.length + discard.length) + ' 张牌洗回遭遇牌库。');
    };

    var baseTurnEnd = sc.hooks.playerTurnEnd;
    sc.hooks.playerTurnEnd = function (state, payload) {
      if (baseTurnEnd) baseTurnEnd(state, payload);
      var a = (state.storyAssets || []).find(function (x) { return x && x.rtTreatment; });
      if (!a) return;
      var owner = H.livingPlayers(state).find(function (p) { return p.id === a.controller; });
      if (owner) {
        H.takeHorror(state, owner, 2, { direct: true });
        H.log(state, '根除疗法：' + owner.name + ' 回合结束受到 2 点恐惧。');
      }
    };

    sc.locationAbilities = sc.locationAbilities || {};
    sc.locationAbilities[INFIRMARY] = sc.locationAbilities[INFIRMARY] || [];
    if (!sc.locationAbilities[INFIRMARY].some(function (a) { return a.rt52038; })) {
      sc.locationAbilities[INFIRMARY].push({
        rt52038: true, label: '根除疗法：在医务室检定意志或智力(6)，成功放入胜利区', cost: 1,
        can: function (state, inv) {
          var a = (state.storyAssets || []).find(function (x) { return x && x.rtTreatment && x.controller === inv.id; });
          return a ? null : '你不控制带根除疗法的丹尼尔';
        },
        use: function (state, inv) {
          var a = (state.storyAssets || []).find(function (x) { return x && x.rtTreatment && x.controller === inv.id; });
          var diff = 6 - (state.flags.tookClasp ? 3 : 0);
          var roll = (state.chaos || []).length ? 0 : 0;
          var total = Number(inv.will) || 0;
          var ok = total >= diff;
          if (ok) {
            state.storyAssets = state.storyAssets.filter(function (x) { return x !== a; });
            state.victoryDisplay = state.victoryDisplay || [];
            state.victoryDisplay.push({ id: '52038', name: '根除疗法', victory: 0, source: 'asset' });
            H.log(state, inv.name + ' 在医务室完成根除疗法，卡牌进入胜利区。');
          } else {
            H.takeHorror(state, inv, 1);
          }
          return { text: '根除疗法：意志 ' + total + ' 对 ' + diff + '，' + (ok ? '成功' : '失败') };
        }
      });
    }

    var baseParley = sc.parleyFor;
    sc.parleyFor = function (state, inv, enemy) {
      if (enemy && enemy.key === 'oa_e_52034_52037') {
        if (!state.flags.tookClasp) return { ok: false, msg: '没有黑玛瑙扣环，疯狂之主不会退去' };
        enemy.exhausted = true;
        enemy.evaded = true;
        H.log(state, inv.name + ' 出示黑玛瑙扣环，疯狂之主自动躲避。');
        return { ok: true, state: state };
      }
      return baseParley ? baseParley(state, inv, enemy) : { ok: false, msg: '这个敌人不能谈判' };
    };

    sc.how = '重返版：场景正面额外使用重返遭遇组；第二幕移除原版，按剧本日志信念≥怀疑用 52035 v.III，否则 52036 v.IV；52037 疯狂之主与 52038 根除疗法场外；52039 朦胧记忆险境。其余第一/三/四幕继承 03159。';
    sc.officialLocationCards = (sc.officialLocationCards || []).concat(['52035', '52036', '52037', '52038', '52039']);
  })();

  /* 52040《重返幻影真相》：六组巴黎地点各选一版、两份阴影中的人影场外。 */
  (function install52040ReturnContent() {
    var sc = E.SCENARIOS.oa_52040;
    if (!sc || !E.helpers) return;
    var H = E.helpers;
    var NEW_LOCS = ['03208', '03211', '03215', '03216', '03219', '03220'];

    E.CARDS['52047'] = {
      name: '阴影中的人影', englishName: 'Figure in the Shadows', type: 'treachery', peril: true,
      text: '险境。启示：查阅剧本日志。怀疑≥信念：把风琴手向远离最近调查员的方向移动 1 个地点（优先无调查员的地点）；信念>怀疑：结算风琴手的猎手关键词。'
    };
    function poNearestInv(state, from) {
      var inv = H.livingPlayers(state)[0];
      if (!inv) return null;
      var queue = [from], seen = {}; seen[from] = 0;
      while (queue.length) {
        var cur = queue.shift();
        if ((state.locations[cur] || {}).links && state.locations[cur].links.indexOf(inv.location) >= 0) return inv;
        ((state.locations[cur] || {}).links || []).forEach(function (n) {
          if (seen[n] == null) { seen[n] = seen[cur] + 1; queue.push(n); }
        });
      }
      return inv;
    }
    E.registerEncounterEffect('rt52047', function (state, card, rng, inv) {
      var organist = (state.enemies || []).find(function (e) { return e && /poOrganist/.test(e.key || '') && e.health > 0; });
      if (!organist) return;
      var f = state.flags || {};
      var conviction = (f.ccConviction ? 1 : 0) + (f.pmConviction ? 1 : 0) + (Number(f.conviction) || 0);
      var doubt = (f.ccDoubt ? 1 : 0) + (f.pmDoubt ? 1 : 0) + (Number(f.doubt) || 0);
      var nearest = poNearestInv(state, organist.location);
      if (doubt >= conviction && nearest) {
        var opts = ((state.locations[organist.location] || {}).links || []).slice();
        opts.sort(function (a, b) {
          var invA = H.livingPlayers(state).some(function (p) { return p.location === a; }) ? 1 : 0;
          var invB = H.livingPlayers(state).some(function (p) { return p.location === b; }) ? 1 : 0;
          return invA - invB;
        });
        var away = opts.find(function (id) { return id !== nearest.location; }) || opts[0];
        if (away) organist.location = away;
        H.log(state, '阴影中的人影：风琴手远离调查员移动到 ' + ((state.locations[organist.location] || {}).name || organist.location));
      } else if (nearest) {
        organist.location = nearest.location;
        H.log(state, '阴影中的人影：风琴手按猎手关键词移动到 ' + ((state.locations[nearest.location] || {}).name || nearest.location));
      }
    });

    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      state.flags = state.flags || {};
      NEW_LOCS.forEach(function (id) {
        if (state.locations[id]) state.locations[id].inPlay = true;
      });
      state.rt52040Figures = [
        { key: 'rt52047a', cardId: '52047', name: '阴影中的人影', treachery: true, peril: true, effect: 'rt52047' },
        { key: 'rt52047b', cardId: '52047', name: '阴影中的人影', treachery: true, peril: true, effect: 'rt52047' }
      ];
      state.flags.rt52040FigureCount = 2;
      H.log(state, '重返设置：巴黎六处地点各取一版入场；两份《阴影中的人影》置于场外。');
    };

    var baseSpawned = sc.hooks.enemySpawned;
    sc.hooks.enemySpawned = function (state, payload) {
      if (baseSpawned) baseSpawned(state, payload);
      var e = payload && payload.enemy;
      if (!e || !/风琴手|Organist/i.test((e.name || '') + ' ' + (e.englishName || ''))) return;
      if (!state.rt52040Figures || !state.rt52040Figures.length) return;
      state.encounter = state.encounter || {};
      state.encounter.deck = state.encounter.deck || [];
      state.encounter.deck = state.encounter.deck.concat(state.rt52040Figures, state.encounter.discard || []);
      state.encounter.discard = [];
      rtShuffle(state.encounter.deck, state.poRng);
      state.flags.rt52040FiguresShuffled = true;
      state.rt52040Figures = [];
      H.log(state, '风琴手入场：两份《阴影中的人影》与遭遇弃牌堆洗入遭遇牌库。');
    };

    sc.how = '重返版：基础设置后巴黎六处地点各取一版入场，其余版本移出游戏；两份 52047 场外，风琴手入场后与遭遇弃牌堆洗回遭遇牌库；52041–52046 地点能力按卡面。其余三幕与风琴手流程继承 03200。';
    sc.officialLocationCards = (sc.officialLocationCards || []).concat(['52041', '52042', '52043', '52044', '52045', '52046', '52047']);
  })();

  /* 52048《重返苍白面具》：四张新墓穴地点加入牌库、随机移除四张、畸形骸骨与两条持续规则。 */
  (function install52048ReturnContent() {
    var sc = E.SCENARIOS.oa_52048;
    if (!sc || !E.helpers) return;
    var H = E.helpers;
    var NEW_LOCS = Object.keys(sc.locations || {}).filter(function (id) {
      return ['52049', '52050', '52051', '52052'].indexOf(String(sc.locations[id].cardId)) >= 0;
    });

    E.CARDS['52053'] = {
      name: '畸形骸骨', englishName: 'Malformed Skeleton', type: 'enemy', traits: '怪物. 骸骨',
      text: '猎手。强制 - 猎手移动时，若 2 个地点内有调查员，改为移动到离任意调查员最近的墓穴地点。强制 - 攻击时只造成伤害或恐惧之一。'
    };
    sc.enemies = sc.enemies || {};
    sc.enemies.oa_e_52048_52053 = E.ENEMIES['oa_e_52048_52053'] || {
      name: '畸形骸骨', englishName: 'Malformed Skeleton', key: 'oa_e_52048_52053', cardId: '52053',
      fight: 4, evade: 1, health: 4, healthPerInvestigator: false, damage: 3, horror: 3,
      hunter: true, traits: '怪物', text: E.CARDS['52053'].text, noDualAttack: true
    };
    Object.assign(sc.enemies.oa_e_52048_52053, {
      key: 'oa_e_52048_52053', cardId: '52053', noDualAttack: true, hunter: true
    });
    sc.encounters = sc.encounters || [];
    if (!sc.encounters.some(function (c) { return String(c.cardId) === '52053'; })) {
      sc.encounters.push({ key: 'oa_e_52048_52053', cardId: '52053', name: '畸形骸骨', enemy: 'oa_e_52048_52053' });
    }

    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      state.flags = state.flags || {};
      state.flags.rt52048NewLocations = NEW_LOCS.slice();
      NEW_LOCS.forEach(function (id) {
        var l = state.locations[id];
        if (!l) return;
        l.inPlay = false; l.revealed = false; l.links = [];
      });
      var deck = (state.flags.pmDeck || []).concat(NEW_LOCS);
      var removable = deck.filter(function (id) { return id !== '03256' && id !== '03257' && id !== state.flags.pmStartId; });
      rtShuffle(removable, state.pmRng);
      var removed = removable.slice(0, 4);
      state.flags.pmDeck = deck.filter(function (id) { return removed.indexOf(id) < 0; });
      removed.forEach(function (id) {
        if (state.locations[id]) { state.locations[id].inPlay = false; state.locations[id].rtRemoved = true; }
      });
      state.flags.rt52048Removed = removed;
      state.flags.rt52048HostIgnoresMask = true;
      H.log(state, '重返设置：4 张新墓穴地点加入牌库，随机移除 ' + removed.length + ' 张不看面。');
    };

    var baseSpawned = sc.hooks.enemySpawned;
    sc.hooks.enemySpawned = function (state, payload) {
      if (baseSpawned) baseSpawned(state, payload);
      var e = payload && payload.enemy;
      if (e && e.key === 'pmHost') {
        e.ignoresPallidMaskTrait = true;
        state.flags.rt52048HostIgnoresMask = true;
        H.log(state, '持续规则：尸居者生成时不把苍白面具下的男子计为[[类人]]敌人。');
      }
    };

    var baseActAdvanced = sc.hooks.actAdvanced;
    sc.hooks.actAdvanced = function (state, payload) {
      if (baseActAdvanced) baseActAdvanced(state, payload);
      if (!payload || payload.stage !== 2) return;
      var mask = (state.enemies || []).find(function (e) { return e && e.key === 'pmMask' && e.health > 0; });
      if (mask) {
        mask.act2LockLocation = '03257';
        mask.moveLock = { loc: '03257', round: Number(state.round) || 1, permanent: true };
      }
      state.flags.rt52048MaskLocked = true;
      H.log(state, '第二幕：苍白面具下的男子不能离开暗影坟墓。');
    };

    sc.how = '重返版：建墓穴牌库前把堵塞通道与暗影坟墓照常放一边，再把 52049–52052 加入剩余牌库并随机移除 4 张；尸居者生成不把苍白面具男计为[[类人]]；第二幕期间苍白面具男不能离开暗影坟墓；52053 畸形骸骨按猎手与单类伤害结算。其余四幕、两议程继承 03240。';
    sc.officialLocationCards = (sc.officialLocationCards || []).concat(['52049', '52050', '52051', '52052', '52053']);
  })();


  /* 52054《重返黑星升起》：回廊/骑士大厅双版本随机二选一与两张隐藏诡计。 */
  (function install52054ReturnContent() {
    var sc = E.SCENARIOS.oa_52054;
    if (!sc || !E.helpers) return;
    var H = E.helpers;
    E.CARDS['52057'] = {
      name: '哈斯塔的凝视', englishName: "Hastur's Gaze", type: 'treachery', hidden: true, peril: true,
      text: '险境。隐藏。启示：秘密加入手牌。强制 - 在“c”议程放置 1 个或更多毁灭后：受到 2 点恐惧并弃掉本卡。'
    };
    E.CARDS['52058'] = {
      name: '哈斯塔的紧握', englishName: "Hastur's Grasp", type: 'treachery', hidden: true, peril: true,
      text: '险境。隐藏。启示：秘密加入手牌。强制 - 在“a”议程放置 1 个或更多毁灭后：受到 2 点伤害并弃掉本卡。'
    };
    sc.encounters = sc.encounters || [];
    [['52057', 'rt52057'], ['52058', 'rt52058']].forEach(function (pair) {
      if (!sc.encounters.some(function (c) { return String(c.cardId) === pair[0]; })) {
        sc.encounters.push({ key: pair[1], cardId: pair[0], name: E.CARDS[pair[0]].name, treachery: true, hidden: true, peril: true });
      }
    });

    function rt52054ChoiceAbility(id, title, stats, difficulty, flag, locId) {
      return {
        label: '[行动]：' + title + '（' + stats.map(function (s) { return ({ will: '意志', int: '智力', combat: '战斗', agi: '敏捷' })[s]; }).join(' / ') + ' ' + difficulty + '）',
        cost: 1, provokesAoO: true,
        use: function (state, inv, loc) {
          if (Number(loc.clues) > 0) return { ok: false, msg: loc.name + '还有线索，必须先取走线索' };
          state.pendingChoice = {
            id: id, inv: inv.id, invName: inv.name, title: title,
            q: '选择用于本次检定的技能：',
            options: stats.map(function (s) {
              return { key: s, label: ({ will: '意志', int: '智力', combat: '战斗', agi: '敏捷' })[s] + '(' + difficulty + ')' };
            }),
            data: { locId: locId, flag: flag, difficulty: difficulty }
          };
          return { text: title + '：选择检定技能。' };
        }
      };
    }

    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      var rng = (payload && payload.rng) || state.rng || Math.random;
      var useNew = rng() < 0.5;
      state.flags = state.flags || {};
      state.flags.rt52054Pile = useNew ? 'new' : 'original';
      var cloister = state.locations['03294'];
      var hall = state.locations['03295'];
      if (cloister) {
        cloister.cardId = useNew ? '52055' : '03294';
        cloister.returnToCardId = cloister.cardId;
        if (useNew) cloister.ability = rt52054ChoiceAbility('rt52054-cloister', '回廊：找塔楼钥匙', ['will', 'int'], 4, 'bsKey', '03294');
      }
      if (hall) {
        hall.cardId = useNew ? '52056' : '03295';
        hall.returnToCardId = hall.cardId;
        if (useNew) hall.ability = rt52054ChoiceAbility('rt52054-hall', '骑士大厅：找向导', ['combat', 'agi'], 3, 'bsGuide', '03295');
      }
      H.log(state, '重返设置：回廊与骑士大厅随机使用' + (useNew ? '重返新版' : '原版') + '牌堆。');
    };

    var baseChoice = sc.hooks.choiceResolved;
    sc.hooks.choiceResolved = function (state, payload) {
      if (baseChoice) baseChoice(state, payload);
      if (!payload || !/^rt52054-/.test(String(payload.id || ''))) return;
      state.pendingChoice = null;
      var data = payload.data || {};
      var inv = (state.players || []).find(function (p) { return String(p.id) === String(payload.inv); }) || state.inv;
      if (!inv) return;
      var stat = String(payload.choice || '');
      return H.runTestThen(state, stat, Number(data.difficulty) || 0, Math.random, { inv: inv }, function (success) {
        if (success) {
          state.flags[data.flag] = true;
          if (data.locId === '03294') state.flags.rtFoundTowerKey = true;
          else state.flags.rtFoundGuide = true;
          H.log(state, (data.locId === '03294' ? '回廊' : '骑士大厅') + '：你记住了“' +
            (data.locId === '03294' ? '找到塔楼钥匙' : '找到向导') + '”。');
          return { text: '检定成功，记住了新的线索。' };
        }
        H.log(state, (data.locId === '03294' ? '回廊' : '骑士大厅') + '：检定失败。');
        return { text: '检定失败。' };
      });
    };

    var baseDoom = sc.hooks.doomPlaced;
    sc.hooks.doomPlaced = function (state, payload) {
      if (baseDoom) baseDoom(state, payload);
      var side = String((payload && payload.side) || (payload && payload.agenda) || '');
      var invs = H.livingPlayers(state);
      invs.forEach(function (inv) {
        if (side.indexOf('c') >= 0 && (inv.hand || []).indexOf('52057') >= 0) {
          inv.hand = inv.hand.filter(function (id) { return id !== '52057'; });
          H.takeHorror(state, inv, 2);
          H.log(state, inv.name + '：哈斯塔的凝视在 c 议程放置毁灭后触发，受 2 恐惧并弃卡。');
        }
        if (side.indexOf('a') >= 0 && (inv.hand || []).indexOf('52058') >= 0) {
          inv.hand = inv.hand.filter(function (id) { return id !== '52058'; });
          H.takeDamage(state, inv, 2);
          H.log(state, inv.name + '：哈斯塔的紧握在 a 议程放置毁灭后触发，受 2 伤害并弃卡。');
        }
      });
    };

    sc.how = '重返版：场景正面额外使用重返遭遇组；回廊与骑士大厅按背面遭遇组图标分成原版/新版两堆，随机选一堆使用、另一堆移出游戏；52057/52058 为隐藏险境，分别在 c/a 议程放置毁灭后触发。其余两幕、四议程与黑星升起流程继承 03274。';
    sc.officialLocationCards = (sc.officialLocationCards || []).concat(['52055', '52056', '52057', '52058']);
  })();

  /* 52059《重返幽暗卡城》：新版王之宫殿、三张场外地点与哈斯塔生命下限。 */
  (function install52059ReturnContent() {
    var sc = E.SCENARIOS.oa_52059;
    if (!sc || !E.helpers) return;
    var H = E.helpers;
    var PALACE = '03331';
    var RECESS = 'oa_52059_rt_oa_52059_52061';
    var THRONE = 'oa_52059_rt_oa_52059_52062';
    var STAGE = 'oa_52059_rt_oa_52059_52063';

    function revealSetAside(state, id) {
      var loc = state.locations[id];
      if (!loc) return null;
      loc.inPlay = true;
      loc.revealed = true;
      state.locations[PALACE].links = state.locations[PALACE].links || [];
      if (state.locations[PALACE].links.indexOf(id) < 0) state.locations[PALACE].links.push(id);
      loc.links = loc.links || [];
      if (loc.links.indexOf(PALACE) < 0) loc.links.push(PALACE);
      return loc;
    }

    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      state.flags = state.flags || {};
      var palace = state.locations[PALACE];
      if (palace) {
        palace.cardId = '52060';
        palace.returnToCardId = '52060';
        palace.name = '王之宫殿';
        palace.flipBlockedByHastur = true;
        palace.rtHasturDomain = true;
      }
      [RECESS, THRONE, STAGE].forEach(function (id) {
        var l = state.locations[id];
        if (!l) return;
        l.inPlay = false; l.revealed = false; l.links = [];
        l.returnToCardId = l.cardId;
      });
      var recess = state.locations[RECESS];
      if (recess) { recess.rtWillBaseZero = true; recess.rtSeparateCopies = true; }
      var throne = state.locations[THRONE];
      if (throne) { throne.rtHasturCannotLeave = true; throne.rtHasturCannotExhaust = true; throne.rtHasturNoAoO = true; }
      var stage = state.locations[STAGE];
      if (stage) { stage.rtHasturConnected = true; stage.rtNoAttackHastur = true; }
      state.flags.rt52059SetAside = [RECESS, THRONE, STAGE];
      H.log(state, '重返设置：新版王之宫殿替换原版；你的内心深处、王座之间、沃德剧院舞台置于场外。');
    };

    /* 官方背面：哈斯塔剩余生命不能低于 2/人，除非有调查员“知道秘密”。 */
    var baseDamaged = sc.hooks.enemyDamaged;
    sc.hooks.enemyDamaged = function (state, payload) {
      if (baseDamaged) baseDamaged(state, payload);
      var e = payload && payload.enemy;
      if (!e || !/哈斯塔/.test(e.name || '') || state.flags.dcSecret) return;
      var floor = 2 * Math.max(1, H.livingPlayers(state).length);
      if (Number(e.health) < floor) {
        e.health = floor;
        H.log(state, '重返规则：哈斯塔的生命不能低于 ' + floor + '（2/人），本次伤害被截断。');
      }
    };

    /* 第三幕翻面：新版宫殿不翻面，改为按在场哈斯塔版本放出对应场外地点。 */
    var act3 = sc.act && sc.act[2];
    var baseAction = act3 && act3.action;
    if (act3 && baseAction && baseAction.use) {
      act3.action = Object.assign({}, baseAction, {
        use: function (state, inv) {
          var loc = state.locations[inv.location];
          if (!loc || loc.id !== PALACE) return baseAction.use.call(baseAction, state, inv);
          if (Number(loc.clues) > 0) return { ok: false, msg: '这里还有线索，不能翻面。' };
          if (loc.dcLocked) return { ok: false, msg: '王之宫殿已经锁定。' };
          var h = (state.enemies || []).find(function (e) { return e && /哈斯塔/.test(e.name || '') && e.health > 0; });
          var floor = 2 * Math.max(1, H.livingPlayers(state).length);
          if (h && Number(h.health) > floor) {
            return { ok: false, msg: '哈斯塔剩余生命仍多于 ' + floor + '，王之宫殿不能翻面。' };
          }
          var version = Number(state.flags.dcVersion) || 1;
          var target = version === 2 ? RECESS : (version === 3 ? THRONE : STAGE);
          var revealed = revealSetAside(state, target);
          if (target === THRONE && h) {
            h.location = THRONE;
            h.cannotMove = true;
            h.cannotExhaust = true;
            h.noAoO = true;
          }
          loc.dcLocked = true;
          loc.dcFace = (loc.dcFace || 0) + 1;
          (state.players || []).forEach(function (p) { if (!p.defeated) p.clues = 0; });
          H.log(state, '王之宫殿翻面：哈斯塔领域展开，' + (revealed ? revealed.name : target) + ' 入场。');
          return { text: '王之宫殿翻面：' + (revealed ? revealed.name : target) };
        }
      });
    }

    E.CARDS['52064'] = {
      name: '哈斯塔的高阶祭司', englishName: 'High Priest of Hastur', type: 'enemy', elite: true,
      text: '生成：王之宫殿。猎物：手牌最多的调查员。猎手。强制 - 它攻击你时，若你手中有恶灵附身：揭示并淘汰你。'
    };

    /* 52064 哈斯塔的高阶祭司：生成于王之宫殿，猎物为手牌最多的调查员；攻击时若手中有恶灵附身则淘汰。 */
    if (E.CARDS['52064']) {
      sc.enemies = sc.enemies || {};
      sc.enemies.rtHighPriest = {
        key: 'rtHighPriest', card: '52064', cardId: '52064', name: '哈斯塔的高阶祭司',
        fight: 6, evade: 2, health: 4, damage: 2, horror: 2,
        hunter: true, preyMostCards: true, spawnAt: PALACE, elite: true,
        traits: '类人. 邪教徒. 精英',
        text: '生成：王之宫殿。猎物：手牌最多的调查员。猎手。强制 - 它攻击你时，若你手中有恶灵附身：揭示并淘汰你。'
      };
      sc.encounters = sc.encounters || [];
      if (!sc.encounters.some(function (c) { return String(c.cardId) === '52064'; })) {
        sc.encounters.push({ key: 'rt52064', cardId: '52064', name: '哈斯塔的高阶祭司', enemy: 'rtHighPriest' });
      }
    }
    var baseAttacked = sc.hooks.enemyAttacked;
    sc.hooks.enemyAttacked = function (state, payload) {
      if (baseAttacked) baseAttacked(state, payload);
      var e = payload && payload.enemy;
      var inv = payload && payload.target;
      if (!e || String(e.cardId) !== '52064' || !inv || inv.defeated) return;
      var hand = inv.hand || [];
      var pos = hand.find(function (id) { return ['03340', '03341', '03342'].indexOf(String(id)) >= 0; });
      if (!pos) return;
      H.log(state, inv.name + ' 手中的恶灵附身被高阶祭司揭示，被淘汰并陷入疯狂。');
      H.defeatInvestigator(state, inv, 'horror');
    };

    /* 52061：位于你的内心深处的调查员基础意志为 0（其他加值仍生效）。 */
    sc.statModifier = function (state, inv, key) {
      if (key !== 'will') return 0;
      var loc = state.locations && state.locations[RECESS];
      if (loc && loc.inPlay !== false && inv.location === RECESS) return -(Number(inv.stats && inv.stats.will) || 0);
      return 0;
    };

    /* 52062：哈斯塔在王座之间时不能离开、不能横置、不能趁乱攻击。 */
    var baseMoving = sc.hooks.enemyMoving;
    sc.hooks.enemyMoving = function (state, payload) {
      if (baseMoving) baseMoving(state, payload);
      var e = payload && payload.enemy;
      if (!e || !/哈斯塔/.test(e.name || '')) return;
      if (e.location === THRONE) {
        e.cannotMove = true;
        e.cannotExhaust = true;
        e.noAoO = true;
      }
    };


    sc.how = '重返版：新版 52060 王之宫殿替换原版，52061–52063 场外；哈斯塔生命不能低于 2/人，除非有调查员“知道秘密”；第三幕翻面按 52060 背面“哈斯塔的最后一战”按哈斯塔版本放出对应地点。新增 52064 哈斯塔的高阶祭司。其余三幕、三议程继承 03316。';
    sc.officialLocationCards = (sc.officialLocationCards || []).concat(['52060', '52061', '52062', '52063', '52064']);

  })();


  /* 53016《重返荒莽密林》：5 张纯地点探索牌库与成功探索后遭遇牌回洗。 */
  (function install53016ReturnContent() {
    var sc = E.SCENARIOS.oa_53016;
    if (!sc || !E.helpers) return;
    var H = E.helpers;
    var JUNGLE = ['04069', '04070', '04071', '04072', '04073'];
    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      state.explorationDeck = JUNGLE.map(function (id) { return { kind: 'location', id: id }; });
      if (typeof E.helpers.shuffle === 'function') E.helpers.shuffle(state.explorationDeck, Math.random);
      state.flags.rt53016StrictDeck = true;
      H.log(state, '重返设置：探索牌库只含 5 张丛林地点，不含原版遭遇卡。');
    };
    var baseExplore = sc.hooks.explore;
    sc.hooks.explore = function (state, payload) {
      if (baseExplore) baseExplore(state, payload);
      if (!payload || !payload.success) return;
      var top = state.encounter && state.encounter.deck && state.encounter.deck.shift();
      if (top) {
        state.explorationDeck = state.explorationDeck || [];
        state.explorationDeck.push(top);
        if (typeof E.helpers.shuffle === 'function') E.helpers.shuffle(state.explorationDeck, Math.random);
        H.log(state, '重返规则：成功探索后，遭遇牌库顶洗入探索牌库。');
      }
    };
    sc.locationAbilitiesFor = function (state, loc) {
      var out = [];
      if (loc && loc.ability) out.push(loc.ability);
      var camp = state.locations && state.locations['04050'];
      if (camp && camp.ability && (!loc || loc.id !== camp.id)) out.push(camp.ability);
      return out;
    };
    sc.how = '重返版：探索牌库只放入 5 张丛林地点（每个连接符号 1 张），不含原版设置的遭遇卡；每次成功探索后，把遭遇牌库顶 1 张洗入探索牌库；营地“检查补给品”可在任意地点使用。其余第一/第二幕、伊塔卡与遗迹流程继承 04043。';
  })();

  /* 53017《重返埃兹特里的覆灭》：新入口/石厅/华美石室/时间石室、蛇洞与沉睡者归来的预示者。 */
  (function install53017ReturnContent() {
    var sc = E.SCENARIOS.oa_53017;
    if (!sc || !E.helpers) return;
    var H = E.helpers;
    var ENTRY = '04060', HALL = '04063', GRAND = '04064', TIME = '04068';
    var REMOVED = ['04065', '04066', '04067'];
    var NEW_IDS = ['oa_53017_rt_oa_53017_53020', 'oa_53017_rt_oa_53017_53021', 'oa_53017_rt_oa_53017_53022',
      'oa_53017_rt_oa_53017_53023', 'oa_53017_rt_oa_53017_53024'];
    var DECK = [HALL, GRAND, NEW_IDS[0], NEW_IDS[1], NEW_IDS[2], NEW_IDS[3], NEW_IDS[4]];

    E.CARDS['53018'] = {
      name: '瓦卢西亚的预示者（沉睡者归来）', englishName: 'Harbinger of Valusia (The Sleeper Returns)', type: 'enemy', elite: true,
      text: '警戒。猎手。反击。受到 5/人以上伤害时 +2 战斗、-2 敏捷。成功攻击或闪避后放 1 资源；达到 2/人资源时遁去。'
    };

    if (sc.enemies && sc.enemies.tfaHarbinger2) {
      Object.assign(sc.enemies.tfaHarbinger2, {
        card: '53018', cardId: '53018', name: '瓦卢西亚的预示者（沉睡者归来）',
        health: 10, fight: 3, evade: 3, damage: 2, horror: 2,
        alert: true, hunter: true, retaliate: true, vengeance: 5, elite: true,
        rt53018: true,
        text: '警戒。猎手。反击。受到 5/人以上伤害时 +2 战斗、-2 敏捷。成功攻击或闪避后放 1 资源；达到 2/人资源时遁去，保留伤害。'
      });
    }

    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      state.flags = state.flags || {};
      state.gameRemoved = state.gameRemoved || [];
      REMOVED.forEach(function (id) {
        var l = state.locations[id];
        if (!l) return;
        l.inPlay = false; l.revealed = false; l.links = [];
        if (state.gameRemoved.indexOf(id) < 0) state.gameRemoved.push(id);
        delete state.locations[id];
      });
      NEW_IDS.forEach(function (id) {
        var l = state.locations[id];
        if (!l) return;
        l.inPlay = false; l.revealed = false; l.links = [];
        l.returnToCardId = l.cardId;
      });
      [ENTRY, HALL, GRAND, TIME].forEach(function (id) {
        var l = state.locations[id];
        if (!l) return;
        l.inPlay = id === ENTRY;
        l.revealed = id === ENTRY;
      });
      state.explorationDeck = DECK.map(function (id) { return { kind: 'location', id: id }; });
      if (typeof E.helpers.shuffle === 'function') E.helpers.shuffle(state.explorationDeck, Math.random);
      state.flags.rt53017StrictDeck = true;

      var vipers = [0, 1, 2].map(function () { return { cardId: '04078', key: 'tfaPitViper' }; });
      state.encounter.deck = (state.encounter.deck || []).filter(function (c) { return !/04078/.test(String(c.cardId || c.id || c.key || '')); });
      state.flags.rt53017PitVipers = vipers;
      H.log(state, '重返设置：入口/古代石厅/华美石室/时间石室换新版；坑葬墓室、地下遗迹、秘密通道移出游戏；3 张蝮蛇置于场外。');
    };

    var baseExplore = sc.hooks.explore;
    sc.hooks.explore = function (state, payload) {
      if (baseExplore) baseExplore(state, payload);
      if (!payload || !payload.success) return;
      var top = state.encounter && state.encounter.deck && state.encounter.deck.shift();
      if (top) {
        state.explorationDeck = state.explorationDeck || [];
        state.explorationDeck.push(top);
        if (typeof E.helpers.shuffle === 'function') E.helpers.shuffle(state.explorationDeck, Math.random);
        H.log(state, '重返规则：成功探索后，遭遇牌库顶洗入探索牌库。');
      }
    };

    sc.enemyBonus = function (state, e, key) {
      if (!e || !(e.rt53018 || String(e.cardId) === '53018')) return 0;
      var dmg = Number(e.damageTaken) || (Number(e.maxHealth) - Number(e.health)) || 0;
      if (dmg < 5 * Math.max(1, H.livingPlayers(state).length)) return 0;
      if (key === 'enemyFightBonus') return 2;
      if (key === 'enemyEvadeBonus') return -2;
      return 0;
    };

    function resourceOnHarbinger(state, e) {
      if (!e || !(e.rt53018 || String(e.cardId) === '53018') || e.health <= 0 || e.vanished) return;
      e.rtResources = (Number(e.rtResources) || 0) + 1;
      var need = 2 * Math.max(1, H.livingPlayers(state).length);
      H.log(state, e.name + ' 身上放置 1 个资源（' + e.rtResources + '/' + need + '）。');
      if (e.rtResources >= need) {
        e.vanished = true;
        e.location = null;
        e.engaged = false;
        e.engagedWith = [];
        e.exhausted = true;
        H.log(state, e.name + ' 带着所有伤害遁去，置于场外。');
      }
    }
    var baseAttacked = sc.hooks.enemyAttackedByInvestigator;
    sc.hooks.enemyAttackedByInvestigator = function (state, payload) {
      if (baseAttacked) baseAttacked(state, payload);
      if (payload && payload.success) resourceOnHarbinger(state, payload.enemy);
    };
    var baseEvaded = sc.hooks.evade;
    sc.hooks.evade = function (state, payload) {
      if (baseEvaded) baseEvaded(state, payload);
      if (payload && payload.success) resourceOnHarbinger(state, payload.enemy);
    };

    sc.how = '重返版：入口、古代石厅、华美石室、时间石室换新版；坑葬墓室、地下遗迹、秘密通道移出游戏；探索牌库只放 7 张新版地点；3 张蝮蛇场外；瓦卢西亚的预示者换“沉睡者归来”，受伤 5/人以上 +2 战斗 -2 敏捷，成功攻击/闪避后放资源并可能遁去；成功探索后遭遇牌库顶洗入探索牌库。其余两幕三议程继承 04054。';
    sc.officialLocationCards = (sc.officialLocationCards || []).concat(['53019', '53020', '53021', '53022', '53023', '53024', '53025', '53026', '53027']);
  })();

  /* 53028《重返命运之线》：g/h 第四套场景牌库、Hastings/Merle/Clinton/Loading Docks 与 Veda。 */
  (function install53028ReturnContent() {
    var sc = E.SCENARIOS.oa_53028;
    if (!sc || !E.helpers) return;
    var H = E.helpers;
    var HASTINGS = 'tf_hastings', LOADING = 'tf_loading';
    var VEDA = '53037', MERLE = '53030b', CLINTON = '53032b';

    function addCard(id, name, type, extra) {
      E.CARDS[id] = Object.assign({}, E.CARDS[id] || {}, { name: name, type: type }, extra || {});
    }
    addCard('53029b', '黑斯廷斯庄园', 'location', { englishName: 'The Hastings Estates', shroud: 3, clues: 2, cluesPerInvestigator: true, victory: 1, traits: '阿卡姆.' });
    addCard('53034b', '装卸码头', 'location', { englishName: 'Loading Docks', shroud: 4, clues: 2, cluesPerInvestigator: true, victory: 1, traits: '阿卡姆.' });
    addCard('53030b', '默尔·加文', 'asset', { englishName: 'Merle Garvin', traits: '密斯卡托尼克大学.' });
    addCard('53032b', '克林顿·弗里曼', 'asset', { englishName: 'Clinton Freeman', traits: '市民.' });
    addCard(VEDA, '薇达·惠茨利', 'asset', { englishName: 'Veda Whitsley', health: 3, traits: '市民.' });

    E.registerContent({ enemies: {
      rt53028Harbinger: {
        card: '53018', cardId: '53018', name: '瓦卢西亚的预示者（沉睡者归来）',
        fight: 3, evade: 3, health: 10, damage: 2, horror: 2,
        alert: true, hunter: true, retaliate: true, vengeance: 5, elite: true,
        traits: '类人. 怪物. 蛇族. 精英',
        text: '警戒。猎手。反击。受到 5/人以上伤害时 +2 战斗、-2 敏捷。成功攻击或闪避后放 1 资源；达到 2/人资源时遁去，保留伤害。'
      }
    } });

    function living(state) { return (state.players || []).filter(function (p) { return !p.defeated; }); }
    function playersN(state) { return Math.max(1, living(state).length); }
    function addLink(state, a, b) {
      var la = state.locations[a], lb = state.locations[b];
      if (!la || !lb) return;
      la.links = la.links || []; lb.links = lb.links || [];
      if (la.links.indexOf(b) < 0) la.links.push(b);
      if (lb.links.indexOf(a) < 0) lb.links.push(a);
    }
    function ensureLoc(state, id, def) {
      if (!state.locations[id]) state.locations[id] = Object.assign({ id: id, inPlay: false, revealed: false, links: [] }, def);
      return state.locations[id];
    }
    function asset(state, key) {
      return (state.storyAssets || []).filter(function (a) { return a && a.key === key; })[0] || null;
    }
    function newAsset(key, name, cardId, extra) {
      return Object.assign({ key: key, name: name, cardId: cardId, controller: null, setAside: true, location: null,
        clues: 0, exhausted: false, type: 'asset' }, extra || {});
    }
    function dist(state, from, to) {
      if (!from || !to) return 999;
      if (from === to) return 0;
      var seen = {}, q = [[from, 0]];
      seen[from] = true;
      while (q.length) {
        var cur = q.shift();
        var loc = state.locations[cur[0]];
        if (!loc) continue;
        var links = (loc.links || []).filter(function (id) { return state.locations[id] && state.locations[id].inPlay !== false; });
        for (var i = 0; i < links.length; i++) {
          if (seen[links[i]]) continue;
          if (links[i] === to) return cur[1] + 1;
          seen[links[i]] = true;
          q.push([links[i], cur[1] + 1]);
        }
      }
      return 999;
    }
    function nearest(state, locId) {
      var best = null, bestD = 999;
      living(state).forEach(function (p) {
        var d = dist(state, p.location, locId);
        if (d < bestD) { bestD = d; best = p; }
      });
      return best;
    }
    function moveAway(state, inv, fromLoc, steps) {
      var targetLoc = fromLoc;
      for (var s = 0; s < steps; s++) {
        var here = state.locations[inv.location];
        if (!here) return;
        var links = (here.links || []).filter(function (id) {
          return state.locations[id] && state.locations[id].inPlay !== false && !state.locations[id].ancient;
        });
        if (!links.length) return;
        var best = null, bestD = dist(state, here.id, targetLoc);
        links.forEach(function (id) {
          var d = dist(state, id, targetLoc);
          if (best == null || d > bestD) { best = id; bestD = d; }
        });
        if (!best || best === inv.location) return;
        inv.location = best;
      }
    }
    function revealLoc(state, id, clues) {
      var loc = state.locations[id];
      if (!loc) return null;
      loc.inPlay = true; loc.revealed = true;
      if (clues != null) { loc.clues = clues; loc.clues0 = clues; }
      H.log(state, loc.name + ' 进入游戏。');
      return loc;
    }
    function finishTrackGh(state, defs, route) {
      var existed = (state.actDecks || []).filter(function (t) { return t.key === 'gh'; })[0];
      if (existed) return;
      var n = playersN(state);
      var track = { key: 'gh', defs: defs, act: H.actState(defs[0], n), done: false };
      state.actDecks = state.actDecks || [];
      state.actDecks.push(track);
      state.flags.tfGHRoute = route;
      state.flags.tfGHStage2 = defs[1].cardId;
      state.flags.tfGHStage3 = defs[2].cardId;
      H.log(state, '重返命运之线：加入第四套 g/h 场景牌库（' + route + '）。');
    }
    function buildGh(state, route) {
      var stage1, stage2, stage3, label2;
      var src = route === 'source';
      var chosen = src ? ((state.rng || Math.random)() < 0.5 ? '53033' : '53034')
        : ((state.rng || Math.random)() < 0.5 ? '53031' : '53032');
      if (src) {
        stage1 = '53030'; stage2 = chosen;
        stage3 = chosen === '53034' ? '53035' : '53036';
        label2 = chosen === '53034' ? '场景 2g · 寻找麻烦（装卸码头）' : '场景 2g · 寻找麻烦（梅尔·加文）';
      } else {
        stage1 = '53029'; stage2 = chosen;
        stage3 = chosen === '53032' ? '53035' : '53036';
        label2 = chosen === '53032' ? '场景 2g · 过度生长的庄园（克林顿·弗里曼）' : '场景 2g · 过度生长的庄园（黑斯廷斯庄园）';
      }
      var defs = [
        { id: stage1, cardId: stage1, stage: 1, clues: 1, cluesPerInvestigator: true, groupClues: true,
          groupAt: src ? 'tf_northside' : 'tf_rivertown', label: src ? '场景 1g · 寻找源头' : '场景 1g · 寻找意义' },
        { id: stage2, cardId: stage2, stage: 2,
          clues: (stage2 === '53031' || stage2 === '53032') ? 2 : 0,
          cluesPerInvestigator: true, groupClues: true,
          groupAt: src ? null : HASTINGS, label: label2,
          autoAdvance: (stage2 === '53033' || stage2 === '53034') ? { custom: function (st) {
            var sa = asset(st, 'tfMerle');
            return !!(sa && (Number(sa.clues) || 0) >= playersN(st));
          } } : null },
        { id: stage3, cardId: stage3, stage: 3, clues: 0, resolution: 'R1',
          label: stage3 === '53035' ? '场景 3g · 发现真相' : '场景 3g · 不可能的任务',
          autoAdvance: { custom: function (st) {
            if (stage3 === '53035') {
              var cl = asset(st, 'tfClinton'), ld = st.locations[LOADING];
              var ok = !!(cl && (Number(cl.clues) || 0) >= playersN(st))
                || !!(ld && ld.inPlay !== false && (Number(ld.clues) || 0) === 0);
              if (ok) grantVeda(st, cl && (Number(cl.clues) || 0) >= playersN(st) ? cl.location : LOADING);
              return ok;
            }
            var h = (st.enemies || []).filter(function (e) { return String(e.cardId) === '53018' && !e.vanished && e.health > 0; })[0];
            if (!h) grantVeda(st);
            return !h;
          } } }
      ];
      finishTrackGh(state, defs, route);
      state.gameRemoved = state.gameRemoved || [];
      if (src) {
        ['53029', '53031', '53032', chosen === '53033' ? '53034' : '53033'].forEach(function (id) { if (state.gameRemoved.indexOf(id) < 0) state.gameRemoved.push(id); });
      } else {
        ['53030', '53033', '53034', chosen === '53031' ? '53032' : '53031'].forEach(function (id) { if (state.gameRemoved.indexOf(id) < 0) state.gameRemoved.push(id); });
      }
    }
    function grantVeda(state, nearLoc) {
      if (state.flags.rtVedaGranted) return;
      var v = asset(state, 'tfVeda');
      if (!v) return;
      var target = null;
      var anchor = nearLoc || state.flags.rtHarbingerAt || null;
      if (anchor) target = nearest(state, anchor);
      if (!target) target = state.inv;
      if (!target) return;
      v.setAside = false; v.controller = target.id; v.location = target.location;
      state.flags.rtVedaGranted = target.id;
      H.log(state, '最近的调查员 ' + target.name + ' 取得薇达·惠茨利。');
    }
    function spawnHarbinger(state, locId) {
      if ((state.enemies || []).some(function (e) { return String(e.cardId) === '53018' && !e.vanished && e.health > 0; })) return;
      var e = H.spawnEnemy(state, 'rt53028Harbinger', locId);
      if (!e) return;
      var dmg = Math.max(0, Number(state.flags.tfaHarbingerDamage) || 0);
      e.damageTaken = dmg;
      e.health = Math.max(1, Number(e.maxHealth) - dmg);
      if (Number(state.flags.tfaYigFury || 0) <= 5) e.exhausted = true;
      state.flags.rtHarbingerAt = locId;
      H.log(state, '瓦卢西亚的预示者在 ' + ((state.locations[locId] || {}).name || locId) + ' 生成'
        + (dmg ? '，带 ' + dmg + ' 点伤害' : '') + (e.exhausted ? '，横置入场' : '') + '。');
    }
    function resourceOnHarbinger(state, e) {
      if (!e || String(e.cardId) !== '53018' || e.health <= 0 || e.vanished) return;
      e.rtResources = (Number(e.rtResources) || 0) + 1;
      var need = 2 * playersN(state);
      H.log(state, e.name + ' 身上放置 1 个资源（' + e.rtResources + '/' + need + '）。');
      if (e.rtResources >= need) {
        e.vanished = true; e.location = null; e.engaged = false; e.engagedWith = []; e.exhausted = true;
        state.flags.rtHarbingerAt = state.flags.rtHarbingerAt || e.location;
        H.log(state, e.name + ' 带着所有伤害遁去，置于场外。');
        if (state.activeAct === 'gh' && String(state.act.cardId) === '53036') H.advanceAct(state);
      }
    }

    var baseSetup = sc.hooks && sc.hooks.setup;
    sc.hooks = sc.hooks || {};
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      state.flags = state.flags || {};
      state.storyAssets = state.storyAssets || [];
      ensureLoc(state, HASTINGS, { cardId: '53029b', name: '黑斯廷斯庄园', englishName: 'The Hastings Estates',
        shroud: 3, clues: 2, cluesPerInvestigator: true, victory: 1, x: 30, y: 36, links: ['tf_rivertown'], traits: '阿卡姆.' });
      ensureLoc(state, LOADING, { cardId: '53034b', name: '装卸码头', englishName: 'Loading Docks',
        shroud: 4, clues: 2, cluesPerInvestigator: true, victory: 1, x: 72, y: 70, links: ['tf_velma'], traits: '阿卡姆.' });
      addLink(state, 'tf_rivertown', HASTINGS);
      addLink(state, 'tf_velma', LOADING);
      state.locations[HASTINGS].inPlay = false; state.locations[HASTINGS].revealed = false;
      state.locations[LOADING].inPlay = false; state.locations[LOADING].revealed = false;

      var v = asset(state, 'tfVeda');
      if (!v) {
        v = newAsset('tfVeda', '薇达·惠茨利', VEDA, { health: 3, maxHealth: 3, removeWhenDown: true, traits: '市民.' });
        state.storyAssets.push(v);
      }
      if (!asset(state, 'tfMerle')) state.storyAssets.push(newAsset('tfMerle', '默尔·加文', MERLE));
      if (!asset(state, 'tfClinton')) state.storyAssets.push(newAsset('tfClinton', '克林顿·弗里曼', CLINTON));
      state.tfaSupplies = state.tfaSupplies || {};
      if (state.tfaSupplies.medicine === undefined) state.tfaSupplies.medicine = !!state.flags.supply_medicine;
      state.flags.tfGHReady = true;

      if (H.queueChoice) {
        H.queueChoice(state, {
          id: 'tf_gh_route', inv: state.inv.id, invName: state.inv.name,
          title: '重返命运之线：选择追查方向',
          text: '选择要追查广告上的来源，还是追查问题的根源。',
          options: [
            { key: 'source', label: '追查广告上的来源（保留寻找源头，前往北区）' },
            { key: 'root', label: '追查问题的根源（保留寻找意义，留在河岸城）' }
          ]
        });
      }
      H.log(state, '重返设置：黑斯廷斯庄园与装卸码头置于场外；薇达·惠茨利放在一边。');
    };

    var baseChoice = sc.hooks.choiceResolved;
    sc.hooks.choiceResolved = function (state, payload) {
      if (baseChoice) baseChoice(state, payload);
      if (payload && payload.id === 'tf_gh_route') {
        buildGh(state, payload.choice === 'source' ? 'source' : 'root');
        return;
      }
      if (payload && payload.id === 'tf_clinton_stat') {
        var pl = (state.players || []).filter(function (p) { return p.id === payload.invId; })[0];
        if (!pl) return;
        state.flags.tfLastTestBy = 0;
        state.flags.tfClintonTest = true;
        H.runTestThen(state, payload.choice === 'int' ? 'int' : 'will', 3, state.rng || Math.random, { inv: pl }, function (ok) {
          state.flags.tfClintonTest = false;
          var sa = asset(state, 'tfClinton');
          if (!sa) return;
          if (ok) {
            sa.clues = (Number(sa.clues) || 0) + 1;
            H.takeHorror(state, pl, 1);
            H.log(state, pl.name + ' 说服克林顿·弗里曼：放置 1 线索并受到 1 恐惧。');
            if ((Number(sa.clues) || 0) >= playersN(state)) {
              sa.clues = 0;
              grantVeda(state, sa.location);
              H.advanceAct(state);
            }
          } else {
            var by = Math.max(1, Math.abs(Number(state.flags.tfLastTestBy) || 0));
            H.takeHorror(state, pl, by);
            H.log(state, pl.name + ' 未能说服克林顿，受到 ' + by + ' 点恐惧。');
          }
        });
        return;
      }
      if (payload && payload.id === 'tf_veda_source') {
        var iv = (state.players || []).filter(function (p) { return p.id === payload.invId; })[0];
        if (!iv) return;
        var v = asset(state, 'tfVeda');
        if (!v || v.exhausted) return;
        v.exhausted = true;
        var src = payload.choice === 'encounter' ? 'encounter' : 'exploration';
        var deck = src === 'encounter' ? (state.encounter && state.encounter.deck) : state.explorationDeck;
        if (!deck || !deck.length) {
          H.log(state, '薇达查看的牌库是空的。');
          return;
        }
        var top = deck.shift();
        state.flags.tfVedaPeek = { source: src, card: top };
        var nm = top.name || (E.CARDS[top.id] || {}).name || top.key || top.id || '未知卡牌';
        state.pendingChoice = {
          id: 'tf_veda_top', inv: iv.id, invName: iv.name, title: '薇达·惠茨利：查看牌库顶',
          text: '牌库顶是 ' + nm + '。',
          options: [{ key: 'return', label: '放回牌库顶' }]
        };
        var def = E.ENEMIES[top.key || top.id] || {};
        var typ = top.kind === 'treachery' ? 'treachery' : (top.kind === 'location' ? 'location' : (def.type || (top.type || '')));
        if (top.kind !== 'location' && (top.kind === 'treachery' || (E.CARDS[top.id] || {}).type === 'treachery')) typ = 'treachery';
        if (typ === 'enemy' || def.fight != null) {
          state.pendingChoice.options.push({ key: 'discardEnemy', label: '对薇达造成 1 点伤害并弃掉它' });
        } else if (typ === 'treachery') {
          state.pendingChoice.options.push({ key: 'discardTreachery', label: '受到 1 点恐惧并弃掉它' });
        }
        return;
      }
      if (payload && payload.id === 'tf_veda_top') {
        var iv2 = (state.players || []).filter(function (p) { return p.id === payload.invId; })[0];
        var peek = state.flags.tfVedaPeek;
        var va = asset(state, 'tfVeda');
        if (!peek) return;
        state.flags.tfVedaPeek = null;
        if (payload.choice === 'return') {
          if (peek.source === 'encounter') (state.encounter.deck = state.encounter.deck || []).unshift(peek.card);
          else (state.explorationDeck = state.explorationDeck || []).unshift(peek.card);
          H.log(state, '薇达把 ' + ((E.CARDS[peek.card.id] || {}).name || peek.card.name || '卡牌') + ' 放回牌库顶。');
        } else if (payload.choice === 'discardEnemy') {
          if (va) va.health = Math.max(0, (Number(va.health) || 0) - 1);
          if (state.encounter) (state.encounter.discard = state.encounter.discard || []).push(peek.card);
          H.log(state, '薇达受到 1 点伤害，弃掉 ' + ((E.CARDS[peek.card.id] || {}).name || peek.card.name || '敌人') + '。');
        } else if (payload.choice === 'discardTreachery') {
          if (iv2) H.takeHorror(state, iv2, 1);
          if (state.encounter) (state.encounter.discard = state.encounter.discard || []).push(peek.card);
          H.log(state, '查看者受到 1 点恐惧，弃掉 ' + ((E.CARDS[peek.card.id] || {}).name || peek.card.name || '诡计') + '。');
        }
        if (va && va.health <= 0) {
          state.storyAssets = state.storyAssets.filter(function (x) { return x.key !== 'tfVeda'; });
          state.gameRemoved = state.gameRemoved || []; state.gameRemoved.push('53037');
          H.log(state, '薇达·惠茨利被击败，移出游戏。');
        }
        return;
      }
    };


    sc.locationAbilityFor = function (state, loc, inv) {
      if (!loc) return null;
      if (String(loc.cardId) === '53029b') {
        return {
          label: '划掉药品：发现黑斯廷斯庄园的所有线索', cost: 1,
          can: function (st) { return (st.tfaSupplies && st.tfaSupplies.medicine !== false) ? null : '补给中没有药品'; },
          use: function (st, who, l) {
            st.tfaSupplies.medicine = false;
            var n = Math.max(0, Number(l.clues) || 0);
            l.clues = 0;
            if (n > 0) H.gainClues(st, who, n, l);
            H.log(st, who.name + ' 划掉药品，发现黑斯廷斯庄园的 ' + n + ' 个线索。');
            return { text: '划掉药品，发现所有线索' };
          }
        };
      }
      var baseLoc = E.SCENARIOS.oa_04113;
      if (baseLoc && baseLoc.locationAbilityFor) return baseLoc.locationAbilityFor(state, loc, inv);
      if (baseLoc && baseLoc.locationAbilities && baseLoc.locationAbilities[loc.id]) return baseLoc.locationAbilities[loc.id];
      return null;
    };

    sc.investigateBlocked = function (state, inv, loc) {
      if (loc && String(loc.cardId) === '53034b' && (Number(loc.resources) || 0) <= 0) {
        return '装卸码头没有资源，不能发现线索';
      }
      return null;
    };

    sc.storyAbilityFor = function (state, sa, inv) {
      if (!sa) return null;
      if (sa.key === 'tfVeda') {
        return {
          label: '快速：横置薇达，查看探索或遭遇牌库顶', cost: 0,
          can: function () { return sa.exhausted ? '薇达已横置' : null; },
          use: function (st, who) {
            st.pendingChoice = {
              id: 'tf_veda_source', inv: who.id, invName: who.name, title: '薇达·惠茨利',
              text: '选择查看哪个牌库的顶牌。',
              options: [{ key: 'exploration', label: '查看探索牌库顶' }, { key: 'encounter', label: '查看遭遇牌库顶' }]
            };
            return { text: '薇达准备查看牌库顶' };
          }
        };
      }
      if (sa.key === 'tfMerle') {
        return {
          label: '谈判：敏捷(2)，成功放 1 线索并远离梅尔', cost: 1,
          can: function (st, who) { return who.location === sa.location ? null : '你不在这里'; },
          use: function (st, who, assetArg, rng) {
            H.runTestThen(st, 'agi', 2, rng, { inv: who }, function (ok) {
              if (ok) {
                sa.clues = (Number(sa.clues) || 0) + 1;
                moveAway(st, who, sa.location, 1);
                H.log(st, who.name + ' 从梅尔·加文处获得 1 线索，并远离 1 个地点。');
                if ((Number(sa.clues) || 0) >= playersN(st)) {
                  sa.clues = 0;
                  H.advanceAct(st);
                }
              } else {
                moveAway(st, who, sa.location, 2);
                H.log(st, who.name + ' 未能说服梅尔，远离 2 个地点。');
              }
            });
            return { text: '与梅尔·加文谈判' };
          }
        };
      }
      if (sa.key === 'tfClinton') {
        return {
          label: '谈判：意志或智力(3)，成功放 1 线索并受 1 恐惧', cost: 1,
          can: function (st, who) { return who.location === sa.location ? null : '你不在这里'; },
          use: function (st, who) {
            st.pendingChoice = {
              id: 'tf_clinton_stat', inv: who.id, invName: who.name, title: '克林顿·弗里曼',
              text: '选择用于谈判的检定属性。',
              options: [{ key: 'will', label: '意志(3)' }, { key: 'int', label: '智力(3)' }]
            };
            return { text: '与克林顿·弗里曼谈判' };
          }
        };
      }
      return null;
    };

    var baseActAdv = sc.hooks.actAdvanced;
    sc.hooks.actAdvanced = function (state, payload) {
      if (baseActAdv) baseActAdv(state, payload);
      if (!payload || state.activeAct !== 'gh') return;
      if (payload.stage === 2) {
        var s1 = state.flags.tfGHStage1Done || (state.flags.tfGHRoute === 'source' ? '53030' : '53029');
        state.flags.tfGHStage1Done = s1;
        var s2 = state.flags.tfGHStage2;
        if (s2 === '53031' || s2 === '53032') {
          var h = state.locations[HASTINGS];
          if (h) revealLoc(state, HASTINGS, 2 * playersN(state));
        } else {
          var m = asset(state, 'tfMerle');
          if (m) { m.setAside = false; m.location = 'tf_miskatonic'; m.clues = 0; H.log(state, '默尔·加文进入密斯卡托尼克大学。'); }
        }
        return;
      }
      if (payload.stage === 3) {
        var s2b = state.flags.tfGHStage2;
        if (s2b === '53032') {
          var c = asset(state, 'tfClinton');
          if (c) { c.setAside = false; c.location = 'tf_velma'; c.clues = 0; H.log(state, '克林顿·弗里曼进入维尔玛餐馆。'); }
        } else if (s2b === '53034') {
          var ld = state.locations[LOADING];
          if (ld) { ld.inPlay = true; ld.revealed = true; ld.resources = 4; ld.clues = 2 * playersN(state); ld.clues0 = ld.clues; H.log(state, '装卸码头进入游戏，带 4 资源。'); }
        } else {
          var at = (s2b === '53031' || s2b === '53032') ? HASTINGS : (asset(state, 'tfMerle') || {}).location;
          spawnHarbinger(state, at || 'tf_miskatonic');
        }
        return;
      }
    };

    var baseTest = sc.hooks.testResolved;
    sc.hooks.testResolved = function (state, payload) {
      if (baseTest) baseTest(state, payload);
      if (payload && state.flags.tfClintonTest) {
        state.flags.tfLastTestBy = payload.success ? 0 : (payload.successBy || 0);
      }
    };
    sc.hooks.enemyAttackedByInvestigator = sc.hooks.enemyAttackedByInvestigator || function () {};
    var baseAttacked = sc.hooks.enemyAttackedByInvestigator;
    sc.hooks.enemyAttackedByInvestigator = function (state, payload) {
      if (baseAttacked) baseAttacked(state, payload);
      if (payload && payload.success) resourceOnHarbinger(state, payload.enemy);
    };
    var baseEvade = sc.hooks.evade;
    sc.hooks.evade = function (state, payload) {
      if (baseEvade) baseEvade(state, payload);
      if (payload && payload.success) resourceOnHarbinger(state, payload.enemy);
    };
    var baseEnemyMoved = sc.hooks.enemyMoved;
    sc.hooks.enemyMoved = function (state, payload) {
      if (baseEnemyMoved) baseEnemyMoved(state, payload);
      if (payload && payload.enemy && String(payload.enemy.cardId) === '53018') state.flags.rtHarbingerAt = payload.enemy.location;
    };
    var baseEnemyDefeated = sc.hooks.enemyDefeated;
    sc.hooks.enemyDefeated = function (state, payload) {
      if (baseEnemyDefeated) baseEnemyDefeated(state, payload);
      if (payload && payload.enemy && String(payload.enemy.cardId) === '53018'
        && state.activeAct === 'gh' && String(state.act.cardId) === '53036') H.advanceAct(state);
    };
    var baseRoundEnd = sc.hooks.roundEnd;
    sc.hooks.roundEnd = function (state, payload) {
      if (baseRoundEnd) baseRoundEnd(state, payload);
      var v = asset(state, 'tfVeda');
      if (v) v.exhausted = false;
      var ld = state.locations[LOADING];
      if (ld && ld.inPlay !== false && (Number(ld.resources) || 0) > 0) {
        ld.resources = Math.max(0, (Number(ld.resources) || 0) - 1);
        H.log(state, '装卸码头轮末移除 1 资源（剩余 ' + ld.resources + '）。');
      }
    };

    sc.enemyBonus = function (state, e, key) {
      if (!e || String(e.cardId) !== '53018') return 0;
      var dmg = Number(e.damageTaken) || (Number(e.maxHealth) - Number(e.health)) || 0;
      if (dmg < 5 * playersN(state)) return 0;
      if (key === 'enemyFightBonus') return 2;
      if (key === 'enemyEvadeBonus') return -2;
      return 0;
    };

    sc.how = '重返版：新增第四套 g/h 场景牌库；开局选择追查来源（北区）或问题根源（河岸城），只保留对应 1g 与随机 1 张 2g；Hastings/Merle 路线生成 53018，Clinton/Loading Docks 路线推进 53035；53037 薇达在结局由最近调查员取得；53018 复用沉睡者归来的伤害、资源遁去与数值修正。其余主线继承 04113。';
    sc.officialLocationCards = (sc.officialLocationCards || []).concat(['53029b', '53034b']);
  })();

  /* 53038《重返界限彼端》：六个新版 Present-Day 地点随机替换、12 张单面古代探索牌库与 53018。 */
  (function install53038ReturnContent() {
    var sc = E.SCENARIOS.oa_53038;
    if (!sc || !E.helpers) return;
    var H = E.helpers;
    var PAIRS = [
      { id: 'bb_temple', old: '04168', new: '53039', name: '神庙遗迹', englishName: 'Temple Ruins', shroud: 5, clues: 0, symbol: 'gold', traits: '墨西哥城. 现代.', text: '反应 - 你成功调查神庙遗迹后：探索。' },
      { id: 'bb_cathedral', old: '04169', new: '53040', name: '大都会教堂', englishName: 'Metropolitan Cathedral', shroud: 4, clues: 0, symbol: 'red', traits: '墨西哥城. 现代.', text: '行动：受到 1 恐惧，获得 2 资源。行动：若你有 10+ 资源：探索。' },
      { id: 'bb_park', old: '04170', new: '53041', name: '查普尔特佩克公园', englishName: 'Chapultepec Park', shroud: 2, clues: 0, symbol: 'blue', traits: '墨西哥城. 现代.', text: '强制 - 你在查普尔特佩克公园失败敏捷检定时：受到 1 伤害。行动：探索，敏捷(3)。' },
      { id: 'bb_zocalo', old: '04171', new: '53042', name: '索卡洛广场', englishName: 'Zócalo', shroud: 2, clues: 0, symbol: 'green', traits: '墨西哥城. 现代.', text: '行动：从手牌弃掉合计至少 4 个技能图标的卡牌：探索。' },
      { id: 'bb_xochimilco', old: '04172', new: '53043', name: '霍奇米尔科', englishName: 'Xochimilco', shroud: 3, clues: 0, symbol: 'orange', traits: '墨西哥城. 现代.', text: '反应 - 你在霍奇米尔科成功战斗或闪避敌人后：探索。' },
      { id: 'bb_coyoacan', old: '04173', new: '53044', name: '科约阿坎区', englishName: 'Coyoacán', shroud: 1, clues: 0, symbol: 'purple', traits: '墨西哥城. 现代.', text: '你在科约阿坎区时，不能治愈你控制卡牌上的伤害/恐惧。行动：若你有 5+ 总伤害和/或恐惧：探索。' }
    ];
    var NEW = ['53039', '53040', '53041', '53042', '53043', '53044'];

    PAIRS.forEach(function (p) {
      E.CARDS[p.new] = { name: p.name, englishName: p.englishName, type: 'location', shroud: p.shroud, clues: p.clues, traits: p.traits, text: p.text };
    });
    E.registerContent({ enemies: {
      rt53038Harbinger: {
        card: '53018', cardId: '53018', name: '瓦卢西亚的预示者（沉睡者归来）',
        fight: 3, evade: 3, health: 10, damage: 2, horror: 2,
        alert: true, hunter: true, retaliate: true, vengeance: 5, elite: true,
        traits: '类人. 怪物. 蛇族. 精英',
        text: '警戒。猎手。反击。受到 5/人以上伤害时 +2 战斗、-2 敏捷。成功攻击或闪避后放 1 资源；达到 2/人资源时遁去，保留伤害。'
      }
    } });

    function living(state) { return (state.players || []).filter(function (p) { return !p.defeated; }); }
    function playersN(state) { return Math.max(1, living(state).length); }
    function bbExplore(state, inv, loc) {
      var base = E.SCENARIOS.oa_04161;
      var ab = base && base.locationAbilities && base.locationAbilities.bb_temple;
      if (ab && ab.use) return ab.use(state, inv, loc, state.rng || Math.random);
      return { ok: false, msg: '探索规则不可用' };
    }
    function skillIcons(cardId) {
      var c = E.CARDS[cardId] || {};
      var n = 0;
      var icons = c.icons || c.commit || {};
      ['will', 'int', 'combat', 'agi', 'wild'].forEach(function (k) { n += Number(icons[k]) || 0; });
      n += Number(c.willpower || c.will) || 0;
      n += Number(c.intellect || c.int) || 0;
      n += Number(c.agility || c.agi) || 0;
      n += Number(c.combat) || 0;
      n += Number(c.wild) || 0;
      if (!n && c.type === 'event') n = 1;
      return n;
    }
    function handIconTotal(inv) {
      return (inv.hand || []).reduce(function (n, id) { return n + skillIcons(id); }, 0);
    }
    function beginZocalo(state, inv, loc) {
      state.flags.tfZocPicked = [];
      state.flags.tfZocSum = 0;
      askZocalo(state, inv, loc);
    }
    function askZocalo(state, inv, loc) {
      if (!inv.hand || !inv.hand.length) {
        state.flags.tfZocPicked = []; state.flags.tfZocSum = 0;
        return;
      }
      var picked = state.flags.tfZocPicked || [];
      state.pendingChoice = {
        id: 'tf_zocalo_pick', inv: inv.id, invName: inv.name, title: '索卡洛广场：弃牌探索',
        text: '选择要弃掉的卡牌，合计至少 4 个技能图标。当前已选 ' + (state.flags.tfZocSum || 0) + ' 个。',
        options: inv.hand.filter(function (id) { return picked.indexOf(id) < 0; }).map(function (id) {
          return { key: id, label: (E.CARDS[id] || {}).name + '（' + skillIcons(id) + ' 图标）' };
        })
      };
    }
    function discardZocalo(state, inv, cards) {
      cards.forEach(function (id) {
        var i = inv.hand.indexOf(id);
        if (i >= 0) inv.discard.push(inv.hand.splice(i, 1)[0]);
      });
    }
    function totalDmgHorror(inv) {
      return (Number(inv.damage) || 0) + (Number(inv.horror) || 0);
    }
    function spawnHarbingerDamage(state, locId) { return locId; }

    var baseSetup = sc.hooks && sc.hooks.setup;
    sc.hooks = sc.hooks || {};
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      state.flags = state.flags || {};
      var rng = (payload && payload.rng) || state.rng || Math.random;
      var chosen = [];
      PAIRS.forEach(function (p) {
        var loc = state.locations[p.id];
        if (!loc) return;
        var isNew = rng() < 0.5;
        if (isNew) {
          loc.cardId = p.new; loc.name = p.name; loc.englishName = p.englishName;
          loc.shroud = p.shroud; loc.clues = 0; loc.clues0 = 0;
          loc.symbol = p.symbol; loc.traits = p.traits; loc.text = p.text;
          loc.rt53038New = true; loc.returnToCardId = p.new;
          if (p.new === '53044') loc.noHeal = true;
          chosen.push(p.new);
        } else {
          loc.returnToCardId = p.old;
        }
        loc.inPlay = true; loc.revealed = true;
      });
      state.flags.rt53038New = chosen;

      var ancient = ['04174', '04175', '04176', '04177', '04178', '04179', '04180', '04181', '04182', '04183', '04184', '04185'];
      state.explorationDeck = ancient.map(function (id) { return { kind: 'location', id: id }; });
      if (H.shuffle) H.shuffle(state.explorationDeck, rng);
      state.flags.rt53038StrictDeck = true;
      state.explorationSetAside = [];

      var extras = [['04189', 'bbWindow'], ['04190', 'bbTimeline'], ['04090', 'bbTearInTime'], ['04091', 'bbLostInTime']];
      state.encounter = state.encounter || { deck: [], discard: [] };
      state.encounter.deck = state.encounter.deck || [];
      extras.forEach(function (pair) {
        state.encounter.deck.push({ id: pair[0], key: pair[0], effect: pair[1] });
      });
      if (H.shuffle) H.shuffle(state.encounter.deck, rng);

      var h = sc.enemies && sc.enemies.bbHarbinger;
      if (h) {
        Object.assign(h, {
          card: '53018', cardId: '53018', name: '瓦卢西亚的预示者（沉睡者归来）',
          health: 10, fight: 3, evade: 3, damage: 2, horror: 2,
          alert: true, hunter: true, retaliate: true, vengeance: 5, elite: true, rt53018: true,
          text: '警戒。猎手。反击。受到 5/人以上伤害时 +2 战斗、-2 敏捷。成功攻击或闪避后放 1 资源；达到 2/人资源时遁去，保留伤害。'
        });
      }
      if (E.ENEMIES && E.ENEMIES.bbHarbinger) Object.assign(E.ENEMIES.bbHarbinger, h || {});
      H.log(state, '重返设置：现代地点逐对随机保留原版或新版；探索牌库只放 12 张古代地点；瓦卢西亚的预示者换为 53018。');
    };

    function exploreAt(state, inv, id) {
      var loc = state.locations[id];
      if (!loc || loc.inPlay === false) return;
      if (inv.location !== id) return;
      bbExplore(state, inv, loc);
    }

    var baseInvestigate = sc.hooks.investigate;
    sc.hooks.investigate = function (state, payload) {
      if (baseInvestigate) baseInvestigate(state, payload);
      if (!payload || !payload.success) return;
      var loc = payload.location;
      if (!loc) return;
      if (String(loc.cardId) === '53039') {
        H.log(state, '神庙遗迹：成功调查后探索。');
        bbExplore(state, payload.inv, loc);
      }
    };
    var baseTestResolved = sc.hooks.testResolved;
    sc.hooks.testResolved = function (state, payload) {
      if (baseTestResolved) baseTestResolved(state, payload);
      if (!payload || payload.success || payload.stat !== 'agi') return;
      var inv = payload.inv;
      var loc = inv && state.locations[inv.location];
      if (loc && String(loc.cardId) === '53041') {
        H.takeDamage(state, inv, 1);
        H.log(state, '查普尔特佩克公园：敏捷检定失败，受到 1 伤害。');
      }
    };
    function reactionExplore(state, payload) {
      if (!payload || !payload.success) return;
      var inv = payload.inv || state.inv;
      var e = payload.enemy;
      if (!inv || !e) return;
      var locId = e.location || inv.location;
      var loc = state.locations[locId];
      if (loc && String(loc.cardId) === '53043') {
        H.log(state, '霍奇米尔科：成功战斗或闪避后探索。');
        bbExplore(state, inv, loc);
      }
    }
    var baseAttacked = sc.hooks.enemyAttackedByInvestigator;
    sc.hooks.enemyAttackedByInvestigator = function (state, payload) {
      if (baseAttacked) baseAttacked(state, payload);
      reactionExplore(state, payload);
      if (payload && payload.success) resourceOnHarbinger(state, payload.enemy);
    };
    var baseEvade = sc.hooks.evade;
    sc.hooks.evade = function (state, payload) {
      if (baseEvade) baseEvade(state, payload);
      reactionExplore(state, payload);
      if (payload && payload.success) resourceOnHarbinger(state, payload.enemy);
    };

    sc.locationAbilityFor = function (state, loc, inv) {
      if (!loc) return null;
      if (String(loc.cardId) === '53039' || String(loc.cardId) === '53043') return null;
      if (String(loc.cardId) === '53040') {
        return {
          label: '大都会教堂：受 1 恐惧，获得 2 资源', cost: 1,
          use: function (st, who) {
            H.takeHorror(st, who, 1);
            who.resources = (Number(who.resources) || 0) + 2;
            H.log(st, who.name + ' 在大都会教堂受到 1 恐惧，获得 2 资源。');
            return { text: '受到 1 恐惧，获得 2 资源' };
          }
        };
      }
      if (String(loc.cardId) === '53041') {
        return {
          label: '查普尔特佩克公园：探索（敏捷 3）', cost: 1,
          use: function (st, who, l, rng) {
            H.runTestThen(st, 'agi', 3, rng, { inv: who }, function (ok) {
              if (ok) bbExplore(st, who, l);
            });
            return { text: '在查普尔特佩克公园探索' };
          }
        };
      }
      if (String(loc.cardId) === '53042') {
        return {
          label: '索卡洛广场：弃 4 技能图标探索', cost: 1,
          can: function (st, who) { return handIconTotal(who) < 4 ? '手牌技能图标不足 4' : null; },
          use: function (st, who, l) { beginZocalo(st, who, l); return { text: '选择弃牌' }; }
        };
      }
      if (String(loc.cardId) === '53044') {
        return {
          label: '科约阿坎区：5+ 伤害/恐惧探索', cost: 1,
          can: function (st, who) { return totalDmgHorror(who) < 5 ? '总伤害与恐惧不足 5' : null; },
          use: function (st, who, l) { bbExplore(st, who, l); return { text: '在科约阿坎区探索' }; }
        };
      }
      var base = E.SCENARIOS.oa_04161;
      if (base && base.locationAbilityFor) return base.locationAbilityFor(state, loc, inv);
      return null;
    };

    sc.locationAbilitiesFor = function (state, loc, inv) {
      if (!loc) return [];
      if (String(loc.cardId) === '53040') {
        return [sc.locationAbilityFor(state, loc, inv), {
          label: '大都会教堂：探索（10+ 资源）', cost: 1,
          can: function (st, who) { return Number(who.resources) < 10 ? '资源不足 10' : null; },
          use: function (st, who, l) { bbExplore(st, who, l); return { text: '在大都会教堂探索' }; }
        }];
      }
      var one = sc.locationAbilityFor(state, loc, inv);
      if (one) return [one];
      var base = E.SCENARIOS.oa_04161;
      if (base && base.locationAbilitiesFor) return base.locationAbilitiesFor(state, loc, inv) || [];
      return [];
    };

    var baseChoice = sc.hooks.choiceResolved;
    sc.hooks.choiceResolved = function (state, payload) {
      if (baseChoice) baseChoice(state, payload);
      if (payload && payload.id === 'tf_cathedral_choice') {
        var inv = (state.players || []).filter(function (p) { return p.id === payload.invId; })[0];
        if (!inv) return;
        var loc = state.locations[inv.location];
        if (payload.choice === 'res') {
          H.takeHorror(state, inv, 1);
          inv.resources = (Number(inv.resources) || 0) + 2;
          H.log(state, inv.name + ' 在大都会教堂受到 1 恐惧，获得 2 资源。');
        } else if (payload.choice === 'explore' && Number(inv.resources) >= 10 && loc) {
          bbExplore(state, inv, loc);
        }
        return;
      }
      if (payload && payload.id === 'tf_zocalo_pick') {
        var iz = (state.players || []).filter(function (p) { return p.id === payload.invId; })[0];
        if (!iz) return;
        var lid = payload.choice;
        if (iz.hand.indexOf(lid) < 0) { askZocalo(state, iz, state.locations[iz.location]); return; }
        var picked = state.flags.tfZocPicked || [];
        if (picked.indexOf(lid) < 0) picked.push(lid);
        state.flags.tfZocPicked = picked;
        state.flags.tfZocSum = picked.reduce(function (n, id) { return n + skillIcons(id); }, 0);
        if ((state.flags.tfZocSum || 0) >= 4) {
          discardZocalo(state, iz, picked);
          state.flags.tfZocPicked = []; state.flags.tfZocSum = 0;
          var lz = state.locations[iz.location];
          H.log(state, iz.name + ' 弃掉 ' + picked.length + ' 张牌，在索卡洛广场探索。');
          bbExplore(state, iz, lz);
        } else {
          askZocalo(state, iz, state.locations[iz.location]);
        }
        return;
      }
    };

    function resourceOnHarbinger(state, e) {
      if (!e || String(e.cardId) !== '53018' || e.health <= 0 || e.vanished) return;
      e.rtResources = (Number(e.rtResources) || 0) + 1;
      var need = 2 * playersN(state);
      H.log(state, e.name + ' 身上放置 1 个资源（' + e.rtResources + '/' + need + '）。');
      if (e.rtResources >= need) {
        e.vanished = true; e.location = null; e.engaged = false; e.engagedWith = []; e.exhausted = true;
        H.log(state, e.name + ' 带着所有伤害遁去，置于场外。');
      }
    }
    sc.enemyBonus = function (state, e, key) {
      if (!e || String(e.cardId) !== '53018') return 0;
      var dmg = Number(e.damageTaken) || (Number(e.maxHealth) - Number(e.health)) || 0;
      if (dmg < 5 * playersN(state)) return 0;
      if (key === 'enemyFightBonus') return 2;
      if (key === 'enemyEvadeBonus') return -2;
      return 0;
    };

    sc.how = '重返版：六个 Present-Day 地点逐对随机保留原版或新版；探索牌库只放 12 张单面古代地点，原探索遭遇牌回到遭遇牌库；04161 的预示者整体替换为 53018。其余 04161 的幕、议程、遭遇与结局继承。';
    sc.officialLocationCards = (sc.officialLocationCards || []).concat(NEW);
  })();

  /* 53045《重返久远腹地（上）》：53046 新 Act 1a、53046b 新翼蛇、53047 羽蛇、6 张探索牌库、
     昆扬之口任意地点补给、成功探索回洗遭遇牌库顶。 */
  (function install53045ReturnContent() {
    var sc = E.SCENARIOS.oa_53045;
    if (!sc || !E.helpers) return;
    var H = E.helpers;

    function addCard(id, name, type, extra) {
      E.CARDS[id] = Object.assign({}, E.CARDS[id] || {}, { id: id, name: name, type: type }, extra || {});
    }
    addCard('53046', '熟悉的图案', 'act', {
      englishName: 'A Familiar Pattern', stage: 1, clues: 2, cluesPerInvestigator: true,
      traits: '意志', text: '<b>目标</b> - 在调查员拥有所需数量的线索时，必须立即花费线索并推进。'
    });
    addCard('53046b', '翼蛇（伊格之怒）', 'enemy', {
      englishName: 'The Winged Serpent', fight: 4, evade: 4, health: 99, damage: 1, horror: 1,
      traits: '怪物. 蛇族. 精英',
      text: '生成 - 昆扬之口。猎手。庞大。不能被击败。不能进行趁乱攻击。\n强制 - 如果本敌人上有 5 点或更多伤害，或在昆扬之口放置支柱标记后：治愈本敌人的全部伤害并横置。本轮维持阶段它不重整。'
    });
    addCard('53047', '羽蛇', 'enemy', {
      englishName: 'Feathered Serpent', fight: 3, evade: 3, health: 3, damage: 1, horror: 0, vengeance: 1,
      traits: '生物. 蛇族',
      text: '战斗值 X 等于昆扬之口上的支柱标记数。当 X 为 3 或更高时，羽蛇获得警戒和猎手。\n[action]：闪避。检查补给。如果你带有神秘权杖，你自动闪避羽蛇，并命令它对其所在地点的另一个敌人造成它的伤害。'
    });

    var newAct = {
      stage: 1, cardId: '53046', name: '熟悉的图案', label: '第1幕 · 熟悉的图案',
      clues: 2, cluesPerInvestigator: true, autoAdvance: false,
      text: '<b>目标</b> - 在调查员拥有所需数量的线索时，必须立即花费线索并推进。',
      advanceText: '', flavor: '六根石柱围绕洞穴入口，每一根都刻着错综复杂的图案。'
    };
    sc.act = [newAct].concat((sc.act || []).slice(1));
    var WINGED = {
      card: '53046b', cardId: '53046b', name: '翼蛇（伊格之怒）',
      fight: 4, evade: 4, health: 99, damage: 1, horror: 1,
      hunter: true, massive: true, elite: true, cannotBeDefeated: true,
      traits: '怪物. 蛇族. 精英',
      text: '生成 - 昆扬之口。猎手。庞大。不能被击败。不能进行趁乱攻击。\n强制 - 5+ 伤害或放置支柱后：治愈全部伤害并横置，本轮不重整。'
    };
    var FEATHERED = {
      card: '53047', cardId: '53047', name: '羽蛇', fight: 3, evade: 3, health: 3,
      damage: 1, horror: 0, vengeance: 1, traits: '生物. 蛇族',
      text: '战斗值 X = 昆扬之口支柱数；X≥3 时获得警戒与猎手。行动：闪避；有神秘权杖则自动闪避并令其伤害另一敌人。'
    };
    E.registerContent({ enemies: { rt53045Winged: WINGED, rt53045Feathered: FEATHERED } });
    sc.enemies = Object.assign({}, sc.enemies || {}, {
      hoteWinged: WINGED,
      hoteFeathered: FEATHERED
    });
    sc.encounters = (sc.encounters || []).concat([{ id: '53047', key: 'rt53045Feathered', quantity: 2, name: '羽蛇' }]);
    sc.how = '重返版：Act 1a 替换为 53046《熟悉的图案》，旧翼蛇替换为 53046b；加入 53047 羽蛇 2 张；探索牌库只保留 6 张丛林地点；昆扬之口补给可从任意地点使用；成功探索后遭遇牌库顶洗入探索牌库。其余 04205 的幕、议程、遭遇与结局继承。';

    function shuffle(state, deck, rng) {
      for (var i = deck.length - 1; i > 0; i--) {
        var j = Math.floor((rng || state.rng || Math.random)() * (i + 1));
        var t = deck[i]; deck[i] = deck[j]; deck[j] = t;
      }
      return deck;
    }
    function living(state) { return (state.players || []).filter(function (p) { return !p.defeated; }); }
    function pillarCount(state) { var m = state.locations && state.locations['04206']; return Number((m || {}).pillars) || 0; }
    function nameOf(state, c) {
      if (!c) return '';
      var l = state.locations && state.locations[c.id];
      if (l && l.name) return l.name;
      var card = E.CARDS[c.id] || {};
      return card.name || c.name || c.key || c.id;
    }
    function isEnemyEntry(c) {
      if (!c) return false;
      if (c.kind === 'enemy') return true;
      if ((E.CARDS[c.id] || {}).type === 'enemy') return true;
      return !!(c.key && E.ENEMIES && E.ENEMIES[c.key]);
    }
    function isTreacheryEntry(c) {
      if (!c) return false;
      if (c.kind === 'treachery') return true;
      return ((E.CARDS[c.id] || {}).type === 'treachery');
    }
    function supply(state, inv, key) {
      if (state.tfaSupplies && state.tfaSupplies[key]) return true;
      if (inv && inv.supplies && inv.supplies[key]) return true;
      return !!(state.flags && state.flags['supply_' + key]);
    }
    function evadeEnemy(state, inv, e) {
      e.exhausted = true;
      e.engaged = false;
      e.engagedWith = [];
      e.evadedBy = inv && inv.id;
      H.log(state, inv.name + ' 闪避了' + e.name + '。');
    }
    function healWinged(state, e) {
      if (!e || String(e.cardId) !== '53046b' || e.health <= 0) return;
      e.health = Number(e.maxHealth) || 99;
      e.damageTaken = 0;
      e.exhausted = true;
      e.noAutoReady = true;
      H.log(state, '翼蛇治愈全部伤害并横置，本轮不重整。');
    }
    function askCompass(state, inv) {
      var top = (state.explorationDeck || []).slice(0, 3);
      if (!top.length) { H.log(state, '探索牌库为空，无法查看。'); return; }
      state.rt53045CompassTop = top.slice();
      state.pendingChoice = {
        id: 'rt53045_compass', inv: inv.id, invName: inv.name,
        title: '检查补给（指南针）', text: '查看探索牌库顶 3 张。选择 1 张放在牌库底，其余 2 张按原顺序放回牌库顶。',
        options: top.map(function (c, i) { return { key: 'c' + i, label: nameOf(state, c) }; })
      };
      H.log(state, '指南针：查看探索牌库顶 ' + top.length + ' 张。');
    }
    function resolveCompass(state, payload) {
      var idx = Number(String(payload.choice || '').replace(/^c/, ''));
      var top = (state.rt53045CompassTop || (state.explorationDeck || []).slice(0, 3)).slice();
      if (!top.length || !isFinite(idx) || idx < 0 || idx >= top.length) return;
      var picked = top[idx];
      var rest = top.filter(function (_, i) { return i !== idx; });
      var remain = (state.explorationDeck || []).filter(function (c) { return top.indexOf(c) < 0; });
      state.rt53045CompassTop = null;
      state.explorationDeck = rest.concat(remain, [picked]);
      H.log(state, '指南针：将 ' + nameOf(state, picked) + ' 放在探索牌库底。');
    }
    function forcedShuffleTopEncounter(state) {
      if (!state.encounter || !state.encounter.deck || !state.encounter.deck.length) return;
      var top = state.encounter.deck.shift();
      if (!top) return;
      var entry = Object.assign({}, top);
      entry.kind = isEnemyEntry(top) ? 'enemy' : (isTreacheryEntry(top) ? 'treachery' : (top.kind || 'treachery'));
      state.explorationDeck = state.explorationDeck || [];
      state.explorationDeck.push(entry);
      shuffle(state, state.explorationDeck);
      H.log(state, '成功探索：将遭遇牌库顶的' + nameOf(state, top) + '洗入探索牌库。');
    }
    function attachFeathered(state, e) {
      if (!e || String(e.cardId) !== '53047') return;
      e.actionAbility = {
        label: '行动：闪避羽蛇（检查神秘权杖）', cost: 1,
        canUse: function (st, who) { return e.exhausted ? false : true; },
        custom: function (st, who, enemy, action, rng) {
          if (supply(st, who, 'scepter')) {
            evadeEnemy(st, who, enemy);
            var others = (st.enemies || []).filter(function (x) {
              return x !== enemy && x.health > 0 && x.location === enemy.location && !x.vanished;
            });
            if (!others.length) {
              H.log(st, '神秘权杖：羽蛇已被闪避，但同地点没有其他敌人。');
              return { ok: true, state: st };
            }
            if (others.length === 1) {
              H.damageEnemy(st, others[0], Number(enemy.damage) || 1, { source: 'rt53047' });
              H.log(st, '神秘权杖：羽蛇将伤害打向' + others[0].name + '。');
              return { ok: true, state: st };
            }
            st.pendingChoice = {
              id: 'rt53047_target', inv: who.id, invName: who.name, enemyId: enemy.id,
              title: '神秘权杖：选择另一个敌人', text: '羽蛇对其造成 ' + (Number(enemy.damage) || 1) + ' 点伤害。',
              options: others.map(function (x) { return { key: x.id, label: x.name }; })
            };
            return { ok: true, state: st };
          }
          return H.runTestThen(st, 'agi', 3, rng || st.rng || Math.random, { inv: who }, function (ok) {
            if (ok) evadeEnemy(st, who, enemy);
            else H.log(st, '羽蛇闪避检定失败。');
            return { ok: true, state: st };
          });
        }
      };
    }
    function syncFeathered(state) {
      (state.enemies || []).forEach(function (e) {
        if (String(e.cardId) !== '53047') return;
        attachFeathered(state, e);
        if (pillarCount(state) >= 3) { e.alert = true; e.hunter = true; }
      });
    }

    var baseSetup = sc.hooks && sc.hooks.setup;
    sc.hooks = sc.hooks || {};
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      state.flags = state.flags || {};
      var rng = (payload && payload.rng) || state.rng || Math.random;
      state.tfaSupplies = Object.assign({ scepter: false }, state.tfaSupplies || {});
      state.act.cardId = '53046';
      state.act.label = '第1幕 · 熟悉的图案';
      state.act.name = '熟悉的图案';
      var PAIRS = [
        ['04071', '04226'],
        ['04072', '04224'],
        ['04069', '04223'],
        ['04073', '04222']
      ];
      var chosen = PAIRS.map(function (pair) {
        return pair[Math.floor(rng() * pair.length)];
      });
      state.explorationDeck = chosen.concat(['04070', '04217']).map(function (id) {
        return { kind: 'location', id: id };
      });
      shuffle(state, state.explorationDeck, rng);
      state.explorationSetAside = [];
      state.flags.rt53045StrictDeck = true;
      state.flags.rt53045Deck = chosen.concat(['04070', '04217']);
      state.enemies.hoteWinged = Object.assign({}, WINGED);
      state.enemies.hoteFeathered = Object.assign({}, FEATHERED);
      state.encounter = state.encounter || { deck: [], discard: [] };
      state.encounter.deck = state.encounter.deck || [];
      for (var i = 0; i < 2; i++) state.encounter.deck.push({ id: '53047', key: 'rt53045Feathered', quantity: 1 });
      shuffle(state, state.encounter.deck, rng);
      syncFeathered(state);
      H.log(state, '重返久远腹地（上）：探索牌库 ' + state.explorationDeck.length + ' 张；遭遇牌库 ' + state.encounter.deck.length + ' 张。');
    };

    var baseExplore = sc.hooks.explore;
    sc.hooks.explore = function (state, payload) {
      if (baseExplore) baseExplore(state, payload);
      if (payload && payload.success) forcedShuffleTopEncounter(state);
    };
    sc.hooks.actAdvanced = function (state, payload) {
      if (payload && payload.stage === 2 && !state.flags.rt53045WingedSpawned) {
        state.flags.rt53045WingedSpawned = true;
        var e = H.spawnEnemy(state, 'rt53045Winged', '04206');
        if (e) H.log(state, '新翼蛇从云层中降下，在昆扬之口生成。');
      }
    };
    var baseEnemySpawned = sc.hooks.enemySpawned;
    sc.hooks.enemySpawned = function (state, payload) {
      if (baseEnemySpawned) baseEnemySpawned(state, payload);
      var e = payload && payload.enemy;
      if (!e) return;
      if (String(e.cardId) === '53047') {
        if (pillarCount(state) >= 3) { e.alert = true; e.hunter = true; }
        attachFeathered(state, e);
      }
      if (String(e.cardId) === '53046b') { e.maxHealth = e.maxHealth || e.health; }
    };
    var baseEnemyDamaged = sc.hooks.enemyDamaged;
    sc.hooks.enemyDamaged = function (state, payload) {
      if (baseEnemyDamaged) baseEnemyDamaged(state, payload);
      var e = payload && payload.enemy;
      if (e && String(e.cardId) === '53046b' && (Number(e.damageTaken) || 0) >= 5) healWinged(state, e);
    };
    var baseRoundStart = sc.hooks.roundStart;
    sc.hooks.roundStart = function (state, payload) {
      if (baseRoundStart) baseRoundStart(state, payload);
      syncFeathered(state);
    };
    var baseChoice = sc.hooks.choiceResolved;
    sc.hooks.choiceResolved = function (state, payload) {
      if (baseChoice) baseChoice(state, payload);
      if (!payload) return;
      if (payload.id === 'rt53045_compass') { resolveCompass(state, payload); return; }
      if (payload.id === 'rt53047_target') {
        var e = (state.enemies || []).filter(function (x) { return x.id === payload.enemyId; })[0];
        var other = (state.enemies || []).filter(function (x) { return x.id === payload.choice; })[0];
        if (e && other) {
          H.damageEnemy(state, other, Number(e.damage) || 1, { source: 'rt53047' });
          H.log(state, '神秘权杖：' + e.name + ' 将伤害打向' + other.name + '。');
        }
      }
    };
    sc.enemyBonus = function (state, e, key) {
      if (e && String(e.cardId) === '53047' && key === 'enemyFightBonus') return pillarCount(state) - 3;
      return 0;
    };

    var baseLocFor = sc.locationAbilityFor;
    var baseLocsFor = sc.locationAbilitiesFor;
    function mouthCompassAbility(state, loc, inv) {
      return {
        label: '行动：检查补给（指南针，任意地点）：查看探索牌库顶 3 张', cost: 1,
        can: function (st, who, l) {
          if (!supply(st, who, 'compass')) return '你没有指南针';
          return null;
        },
        use: function (st, who) { askCompass(st, who); return { text: '你用指南针查看探索牌库顶。' }; }
      };
    }
    sc.locationAbilityFor = function (state, loc, inv) {
      var one = baseLocFor ? baseLocFor(state, loc, inv) : null;
      if (one) return one;
      return loc ? mouthCompassAbility(state, loc, inv) : null;
    };
    sc.locationAbilitiesFor = function (state, loc, inv) {
      var list = baseLocsFor ? (baseLocsFor(state, loc, inv) || []) : [];
      if (!loc) return list;
      var mouth = mouthCompassAbility(state, loc, inv);
      if (!list.some(function (ab) { return ab && ab.label === mouth.label; })) list.push(mouth);
      return list.filter(Boolean);
    };
  })();

  /* 53048《重返久远腹地（下）》：53049–53052 新地点、53018 新预示者、5 张探索牌库、
     昆扬之口任意地点地图补给（弃敌人与诡计）、成功探索回洗遭遇牌库顶。 */
  (function install53048ReturnContent() {
    var sc = E.SCENARIOS.oa_53048;
    if (!sc || !E.helpers) return;
    var H = E.helpers;

    function addCard(id, name, type, extra) {
      E.CARDS[id] = Object.assign({}, E.CARDS[id] || {}, { id: id, name: name, type: type }, extra || {});
    }
    addCard('53049', '昆扬遗迹', 'location', {
      englishName: "Ruins of K'n-yan", shroud: 4, clues: 2, victory: 1,
      traits: '古代. 洞穴. 遗迹',
      text: '[action][action]：检查补给。如果你带有指南针，发现昆扬遗迹的 2 个线索。（团队每场游戏仅限一次。）'
    });
    addCard('53050', '地下沼泽', 'location', {
      englishName: 'Subterranean Swamp', shroud: 2, clues: 2, victory: 1,
      traits: '古代. 洞穴',
      text: '[fast] 如果地下沼泽上没有线索：检查补给。如果你带有水壶，在本地点放置 1 个毁灭标记并在补给中记录“黏液团”。（团队每场游戏仅限一次。）\n强制 - 在你调查地下沼泽检定失败后：检查补给。如果你没有折叠小刀，失去所有剩余行动并结束回合。'
    });
    addCard('53051', '钻地魔虫深渊', 'location', {
      englishName: 'Chthonian Depths', shroud: 3, clues: 1, victory: 1,
      traits: '古代. 洞穴',
      text: '强制 - 在钻地魔虫深渊的最后一个线索被发现后：检查补给。如果本地点没有调查员带有火把，在其上放置 1 个毁灭标记。'
    });
    addCard('53052', '险恶坡道', 'location', {
      englishName: 'Treacherous Descent', shroud: 6, clues: 1, victory: 1,
      traits: '古代. 洞穴',
      text: '[action]：检查补给。如果你带有鹤嘴锄，本场景剩余时间险恶坡道的隐蔽值降低 2 点。（团队每场游戏最多 3 次。）'
    });

    var NEW_IDS = (sc.returnToAddedLocations || []).slice();
    var NEW_BY_CARD = {};
    NEW_IDS.forEach(function (id) {
      var l = sc.locations && sc.locations[id];
      var cardId = String((l || {}).cardId || '');
      if (cardId) NEW_BY_CARD[cardId] = id;
    });
    var CARD_TO_ID = {
      '53049': NEW_BY_CARD['53049'], '53050': NEW_BY_CARD['53050'],
      '53051': NEW_BY_CARD['53051'], '53052': NEW_BY_CARD['53052']
    };

    var HARBINGER = {
      card: '53018', cardId: '53018', name: '瓦卢西亚的预示者（沉睡者归来）',
      fight: 3, evade: 3, health: 10, damage: 2, horror: 2,
      alert: true, hunter: true, retaliate: true, vengeance: 5, elite: true,
      traits: '类人. 怪物. 蛇族. 精英',
      text: '警戒。猎手。反击。受到 5/人以上伤害时 +2 战斗、-2 敏捷。成功攻击或闪避后放置 1 资源；达到 2/人资源时遁去，保留伤害。'
    };
    E.registerContent({ enemies: { rt53048Harbinger: HARBINGER } });
    sc.enemies = Object.assign({}, sc.enemies || {}, {
      hote2Harbinger: HARBINGER
    });
    sc.how = '重返版：53049–53052 四个新地点加入探索牌库；53018 新预示者整体替换原版；探索牌库只保留 5 张古代地点；昆扬之口地图补给可从任意地点使用且弃掉敌人与诡计；成功探索后遭遇牌库顶洗入探索牌库。其余 04205b 的幕、议程、遭遇与结局继承。';

    function playersN(state) { return Math.max(1, (state.players || []).filter(function (p) { return !p.defeated; }).length); }
    function shuffle(state, deck, rng) {
      for (var i = deck.length - 1; i > 0; i--) {
        var j = Math.floor((rng || state.rng || Math.random)() * (i + 1));
        var t = deck[i]; deck[i] = deck[j]; deck[j] = t;
      }
      return deck;
    }
    function supply(state, inv, key) {
      if (state.tfaSupplies && state.tfaSupplies[key]) return true;
      if (inv && inv.supplies && inv.supplies[key]) return true;
      return !!(state.flags && state.flags['supply_' + key]);
    }
    function nameOf(state, c) {
      if (!c) return '';
      var l = state.locations && state.locations[c.id];
      if (l && l.name) return l.name;
      return (E.CARDS[c.id] || {}).name || c.name || c.key || c.id;
    }
    function isEnemyEntry(c) {
      return !!c && (c.kind === 'enemy' || (E.CARDS[c.id] || {}).type === 'enemy' || !!(c.key && E.ENEMIES && E.ENEMIES[c.key]));
    }
    function isTreacheryEntry(c) {
      return !!c && (c.kind === 'treachery' || (E.CARDS[c.id] || {}).type === 'treachery');
    }
    function addDiscard(state, c) {
      if (!c) return;
      state.encounter = state.encounter || { deck: [], discard: [] };
      state.encounter.discard = state.encounter.discard || [];
      state.encounter.discard.push({ id: c.id, key: c.key || c.id, name: nameOf(state, c) });
    }
    function forcedShuffleTopEncounter(state) {
      if (!state.encounter || !state.encounter.deck || !state.encounter.deck.length) return;
      var top = state.encounter.deck.shift();
      if (!top) return;
      var entry = Object.assign({}, top);
      entry.kind = isEnemyEntry(top) ? 'enemy' : (isTreacheryEntry(top) ? 'treachery' : (top.kind || 'treachery'));
      state.explorationDeck = state.explorationDeck || [];
      state.explorationDeck.push(entry);
      shuffle(state, state.explorationDeck);
      H.log(state, '成功探索：将遭遇牌库顶的' + nameOf(state, top) + '洗入探索牌库。');
    }
    function mapAbility(state, loc, inv) {
      return {
        label: '行动：检查补给（地图）：查看探索牌库顶 2 张，弃掉敌人与诡计', cost: 1,
        can: function (st, who) { return supply(st, who, 'map') ? null : '你没有地图'; },
        use: function (st) {
          var top = (st.explorationDeck || []).splice(0, 2);
          var kept = [];
          top.forEach(function (c) {
            if (isEnemyEntry(c) || isTreacheryEntry(c)) {
              addDiscard(st, c);
              H.log(st, '地图：弃掉' + nameOf(st, c) + '。');
            } else kept.push(c);
          });
          st.explorationDeck = kept.concat(st.explorationDeck || []);
          shuffle(st, st.explorationDeck);
          return { text: '你查看并清理了探索牌库顶。' };
        }
      };
    }
    function resourceOnHarbinger(state, e) {
      if (!e || String(e.cardId) !== '53018' || e.health <= 0 || e.vanished) return;
      e.rtResources = (Number(e.rtResources) || 0) + 1;
      var need = 2 * playersN(state);
      H.log(state, e.name + ' 身上放置 1 个资源（' + e.rtResources + '/' + need + '）。');
      if (e.rtResources >= need) {
        e.vanished = true; e.location = null; e.engaged = false; e.engagedWith = []; e.exhausted = true;
        H.log(state, e.name + ' 带着所有伤害遁去，置于场外。');
      }
    }
    function attachNewLocations(state) {
      Object.keys(CARD_TO_ID).forEach(function (cardId) {
        var id = CARD_TO_ID[cardId];
        var l = id && state.locations[id];
        if (!l) return;
        l.inPlay = false; l.revealed = false; l.links = [];
        l.symbol = { '53049': 'blue', '53050': 'green', '53051': 'red', '53052': 'orange' }[cardId];
        l.connectionSymbols = {
          '53049': ['green', 'yellow', 'red'],
          '53050': ['green', 'yellow', 'purple'],
          '53051': ['orange', 'blue', 'yellow'],
          '53052': ['orange', 'green', 'yellow']
        }[cardId] || [];
        l.multiSymbols = l.connectionSymbols.slice();
        l.rt53048New = true;
      });
    }

    var baseSetup = sc.hooks && sc.hooks.setup;
    sc.hooks = sc.hooks || {};
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      state.flags = state.flags || {};
      var rng = (payload && payload.rng) || state.rng || Math.random;
      state.enemies = state.enemies || {};
      state.enemies.hote2Harbinger = Object.assign({}, HARBINGER);
      attachNewLocations(state);

      var PAIRS = [
        { sym: 'purple', ids: ['04226', '53052'] },
        { sym: 'blue', ids: ['04224', '53049'] },
        { sym: 'green', ids: ['04225', '53050'] },
        { sym: 'red', ids: ['04223', '53051'] }
      ];
      var chosen = [];
      PAIRS.forEach(function (p) {
        var pick = p.ids[Math.floor(rng() * p.ids.length)];
        chosen.push(CARD_TO_ID[pick] || pick);
      });
      var hub = '04222';
      state.explorationDeck = chosen.concat([hub]).map(function (id) { return { kind: 'location', id: id }; });
      shuffle(state, state.explorationDeck, rng);
      state.explorationSetAside = [];
      state.flags.rt53048StrictDeck = true;
      state.flags.rt53048Deck = chosen.concat([hub]);
      state.flags.rt53048New = chosen.filter(function (id) { return Object.keys(CARD_TO_ID).some(function (c) { return CARD_TO_ID[c] === id; }); });
      H.log(state, '重返久远腹地（下）：探索牌库 ' + state.explorationDeck.length + ' 张；新地点 ' + state.flags.rt53048New.join('/') + '。');
    };

    var baseExplore = sc.hooks.explore;
    sc.hooks.explore = function (state, payload) {
      if (baseExplore) baseExplore(state, payload);
      if (payload && payload.success) forcedShuffleTopEncounter(state);
    };
    var baseAgenda = sc.hooks.agendaAdvanced;
    sc.hooks.agendaAdvanced = function (state, payload) {
      if (baseAgenda) baseAgenda(state, payload);
      if (!payload || payload.from !== 1) return;
      var oldIdx = -1;
      (state.enemies || []).forEach(function (e, i) {
        if (e && e.key === 'hote2Harbinger' && String(e.cardId) !== '53018') oldIdx = i;
      });
      var old = oldIdx >= 0 ? state.enemies[oldIdx] : null;
      if (!old) return;
      var locId = old.location || '04206b';
      var dmg = Number(old.damageTaken) || 0;
      state.enemies.splice(oldIdx, 1);
      var h = H.spawnEnemy(state, 'rt53048Harbinger', locId);
      if (h) {
        h.damageTaken = dmg;
        h.health -= dmg;
        state.flags.hote2HarbingerEntered = true;
        H.log(state, '瓦卢西亚的预示者（沉睡者归来）在' + ((state.locations[locId] || {}).name || locId) + '生成，带有 ' + dmg + ' 点伤害。');
      }
    };
    var baseInvestigate = sc.hooks.investigate;
    sc.hooks.investigate = function (state, payload) {
      if (baseInvestigate) baseInvestigate(state, payload);
      if (!payload || !payload.location) return;
      var cardId = String(payload.location.cardId || '');
      if (cardId === '53050' && !payload.success) {
        if (!supply(state, payload.inv, 'pocketknife')) {
          if (payload.inv) payload.inv.actions = 0;
          state.flags.endTurnAfter = true;
          H.log(state, '地下沼泽：检定失败且没有折叠小刀，失去剩余行动并结束回合。');
        }
      }
      if (cardId === '53051' && payload.success && Number(payload.location.clues) <= 0) {
        var hasTorch = (state.players || []).some(function (p) { return !p.defeated && p.location === payload.location.id && supply(state, p, 'torch'); });
        if (!hasTorch) {
          payload.location.doom = (Number(payload.location.doom) || 0) + 1;
          H.log(state, '钻地魔虫深渊：最后一个线索被发现且无人带火把，放置 1 个毁灭。');
        }
      }
    };
    var baseAttacked = sc.hooks.enemyAttackedByInvestigator;
    sc.hooks.enemyAttackedByInvestigator = function (state, payload) {
      if (baseAttacked) baseAttacked(state, payload);
      if (payload && payload.success) resourceOnHarbinger(state, payload.enemy);
    };
    var baseEvade = sc.hooks.evade;
    sc.hooks.evade = function (state, payload) {
      if (baseEvade) baseEvade(state, payload);
      if (payload && payload.success) resourceOnHarbinger(state, payload.enemy);
    };
    sc.enemyBonus = function (state, e, key) {
      if (!e || String(e.cardId) !== '53018') return 0;
      var dmg = Number(e.damageTaken) || (Number(e.maxHealth) - Number(e.health)) || 0;
      if (dmg < 5 * playersN(state)) return 0;
      if (key === 'enemyFightBonus') return 2;
      if (key === 'enemyEvadeBonus') return -2;
      return 0;
    };

    var baseLocFor = sc.locationAbilityFor;
    function extraLocationAbility(state, loc, inv) {
      var cardId = String((loc || {}).cardId || '');
      if (cardId === '53049') {
        return {
          label: '行动，行动：检查补给（指南针）发现 2 个线索', cost: 2,
          can: function (st, who) {
            if (!supply(st, who, 'compass')) return '你没有指南针';
            if (st.flags.rt53049Used) return '本局已经用过一次';
            if (who.location !== loc.id) return '必须在此地点';
            return null;
          },
          use: function (st, who, l) {
            st.flags.rt53049Used = true;
            var found = Math.min(2, Number(l.clues) || 0);
            l.clues = (Number(l.clues) || 0) - found;
            H.gainClues(st, who, found, l);
            H.log(st, who.name + ' 在昆扬遗迹发现 ' + found + ' 个线索。');
            return { text: '发现 ' + found + ' 个线索' };
          }
        };
      }
      if (cardId === '53050') {
        return {
          label: '快速：检查补给（水壶）放置 1 毁灭并记录黏液团', cost: 0,
          can: function (st, who) {
            if (Number(loc.clues) > 0) return '地下沼泽仍有线索';
            if (!supply(st, who, 'water')) return '你没有水壶';
            if (st.flags.rt53050Goop) return '本局已经记录过黏液团';
            return null;
          },
          use: function (st, who, l) {
            st.flags.rt53050Goop = true;
            l.doom = (Number(l.doom) || 0) + 1;
            H.log(st, '地下沼泽：放置 1 个毁灭并记录“黏液团”。');
            return { text: '放置 1 毁灭并记录黏液团' };
          }
        };
      }
      if (cardId === '53052') {
        return {
          label: '行动：检查补给（鹤嘴锄）本场景隐蔽 -2', cost: 1,
          can: function (st, who) {
            if (!supply(st, who, 'pickaxe')) return '你没有鹤嘴锄';
            if (Number(st.flags.rt53052Count) >= 3) return '本局已经用过 3 次';
            if (who.location !== loc.id) return '必须在此地点';
            return null;
          },
          use: function (st, who, l) {
            st.flags.rt53052Count = (Number(st.flags.rt53052Count) || 0) + 1;
            l.shroud = Math.max(0, Number(l.shroud) - 2);
            H.log(st, '险恶坡道：隐蔽值降低 2（' + st.flags.rt53052Count + '/3）。');
            return { text: '险恶坡道隐蔽 -2' };
          }
        };
      }
      return null;
    }
    sc.locationAbilityFor = function (state, loc, inv) {
      var one = extraLocationAbility(state, loc, inv);
      if (one) return one;
      if (String((loc || {}).cardId || '') === '04206b') return loc ? mapAbility(state, loc, inv) : null;
      var base = baseLocFor ? baseLocFor(state, loc, inv) : null;
      if (base && !/检查补给（地图）/.test(base.label || '')) return base;
      return loc ? mapAbility(state, loc, inv) : null;
    };
    sc.locationAbilitiesFor = function (state, loc, inv) {
      if (!loc) return [];
      var list = [];
      var extra = extraLocationAbility(state, loc, inv);
      if (extra) list.push(extra);
      var base = baseLocFor ? baseLocFor(state, loc, inv) : null;
      if (base && !/检查补给（地图）/.test(base.label || '')) list.push(base);
      var map = mapAbility(state, loc, inv);
      if (!list.some(function (ab) { return ab && ab.label === map.label; })) list.push(map);
      return list.filter(Boolean);
    };
  })();

  /* 53053《重返天机之城》：南侧走廊、独眼穹库、异星温室、无限制进入与囚禁对象。 */
  (function install53053ReturnContent() {
    var sc = E.SCENARIOS.oa_53053;
    if (!sc || !E.helpers) return;
    var H = E.helpers;
    var EAST = 'oa_04237_04248';
    var WEST = 'oa_04237_04249';
    var NORTH = 'oa_04237_04250';
    var ID55 = 'oa_53053_rt_oa_53053_53055';
    var ID56 = 'oa_53053_rt_oa_53053_53056';
    var ID57 = 'oa_53053_rt_oa_53053_53057';

    function clone(o) { return JSON.parse(JSON.stringify(o || {})); }

    /* 通用安装把同名的“纳克特廊道”误替换成南侧走廊；先还原东/西/北三条基础走廊。 */
    var eastNode = sc.locations[EAST];
    if (eastNode) {
      eastNode.cardId = '04248';
      eastNode.name = '纳克特城大厅：东侧走廊';
      eastNode.text = '[fast]在你回合期间，选择并弃掉一张手牌：移动到另一个纳克特城大厅。(每回合仅限一次。)';
      eastNode.returnToCardId = null;
      delete eastNode.returnToCardId;
    }
    if (sc.locations[WEST]) sc.locations[WEST].name = '纳克特城大厅：西侧走廊';
    if (sc.locations[NORTH]) sc.locations[NORTH].name = '纳克特城大厅：北侧走廊';

    sc.locations[ID55] = {
      id: ID55, cardId: '53055', name: '纳克特城大厅：南侧走廊',
      englishName: 'Halls of Pnakotus (Southern Corridors)',
      clues: 1, shroud: 3, inPlay: true, revealed: true,
      traits: '古代. 纳克特', x: 50, y: 68,
      symbol: 'plus', connectionSymbols: ['red', 'green', 'orange', 'purple'],
      text: '本地点与纳克特城大厅：东侧走廊和纳克特城大厅：西侧走廊互相连接。\n[fast]在你回合期间，选择并弃掉一张手牌：移动到另一个纳克特城大厅。（每回合仅限一次。）',
      links: [EAST, WEST, ID56, ID57]
    };
    sc.locations[ID56] = Object.assign({}, sc.locations[ID56] || {}, {
      id: ID56, cardId: '53056', name: '独眼穹库', englishName: 'Cyclopean Vaults',
      clues: 1, shroud: 5, victory: 1, inPlay: false, revealed: false,
      traits: '古代. 纳克特', x: 50, y: 36,
      symbol: 'purple', connectionSymbols: ['plus', 'orange'],
      text: '[action]：弃掉你手中所有非弱点卡牌。\n如果你手中没有卡牌，记住你“阅读了关于地球的知识”。\n[action][action]：如果你手中少于 5 张卡牌，抽卡直到你恰好有 5 张手牌。\n胜利 1。',
      links: [ID55, ID57]
    });
    sc.locations[ID57] = Object.assign({}, sc.locations[ID57] || {}, {
      id: ID57, cardId: '53057', name: '异星温室', englishName: 'Alien Conservatory',
      clues: 1, shroud: 2, inPlay: false, revealed: false,
      traits: '古代. 纳克特', x: 84, y: 36,
      symbol: 'orange', connectionSymbols: ['plus', 'purple'],
      text: '当你在异星温室时，你的手牌上限减少 2。\n[action]：检定[willpower](1)。如果成功，检定[agility](2)。如果成功，检定[intellect](3)。如果成功，记住你“看到了一个熟悉的标本”。',
      links: [ID55, ID56]
    });
    sc.returnToAddedLocations = (sc.returnToAddedLocations || []).filter(function (id) { return id !== ID55; }).concat([ID55]);
    sc.returnToLocationCards = sc.returnToLocationCards || {};
    sc.returnToLocationCards['53055'] = ID55;
    sc.returnToLocationCards['53056'] = ID56;
    sc.returnToLocationCards['53057'] = ID57;

    E.CARDS['53054'] = Object.assign({}, E.CARDS['53054'] || {}, {
      id: '53054', cardId: '53054', name: '无限制进入', englishName: 'Unrestricted Access', type: 'act'
    });
    E.CARDS['53055'] = Object.assign({}, E.CARDS['53055'] || {}, {
      id: '53055', name: '纳克特城大厅：南侧走廊', englishName: 'Halls of Pnakotus (Southern Corridors)', type: 'location'
    });
    E.CARDS['53056'] = Object.assign({}, E.CARDS['53056'] || {}, {
      id: '53056', name: '独眼穹库', englishName: 'Cyclopean Vaults', type: 'location'
    });
    E.CARDS['53057'] = Object.assign({}, E.CARDS['53057'] || {}, {
      id: '53057', name: '异星温室', englishName: 'Alien Conservatory', type: 'location'
    });

    var CAPTIVE = {
      card: '53058', cardId: '53058', name: '囚禁对象', englishName: 'Captive Subjects',
      fight: 2, evade: 4, health: 5, damage: 0, horror: 2,
      aloof: true, retaliate: true, spawnAt: ID57,
      traits: '怪物',
      text: '生成：异星温室。隐蔽。反击。如果有调查员“阅读了关于地球的知识”或“看到了一个熟悉的标本”，囚禁对象失去隐蔽并获得猎手。'
    };
    E.registerContent({ enemies: { oa_e_53053_53058: CAPTIVE } });
    sc.enemies = Object.assign({}, sc.enemies || {}, { rt53053Captive: CAPTIVE });
    E.CARDS['53058'] = Object.assign({}, E.CARDS['53058'] || {}, {
      id: '53058', name: '囚禁对象', englishName: 'Captive Subjects', type: 'enemy'
    });

    /* Act 2a：53054 Unrestricted Access，8 项任务中任意 3 项为真即推进。 */
    var stage2 = sc.act[1];
    var stage2All = sc.actAll && sc.actAll[1];
    if (stage2) {
      var newAct2 = Object.assign({}, stage2, {
        id: '53054', cardId: '53054', name: '无限制进入', label: '场景 2 · 无限制进入',
        text: '目标 - 如果以下任意三项为真，你必须推进：找到过程；解剖器官；访谈对象；意识到年份；启动装置；控制保管者；阅读关于地球的知识；看到一个熟悉的标本。'
      });
      sc.act[1] = newAct2;
      if (stage2All) sc.actAll[1] = Object.assign({}, stage2All, newAct2);
    }
    sc.encounters = (sc.encounters || []).concat([
      { key: 'oa_e_53053_53058', name: '囚禁对象' },
      { key: 'oa_e_53053_53058', name: '囚禁对象' }
    ]);

    function nodeByCard(state, cardId) {
      return Object.keys(state.locations).filter(function (id) {
        return String((state.locations[id] || {}).cardId) === String(cardId);
      })[0];
    }
    function exactLinks(state) {
      var ids = {
        53055: nodeByCard(state, '53055'), 53056: nodeByCard(state, '53056'), 53057: nodeByCard(state, '53057'),
        04248: nodeByCard(state, '04248'), 04249: nodeByCard(state, '04249'), 04250: nodeByCard(state, '04250')
      };
      var id55 = ids[53055], id56 = ids[53056], id57 = ids[53057];
      var e = ids[04248], w = ids[04249], n = ids[04250];
      if (!id55 || !e || !w) return;
      var want55 = [e, w, id56, id57].filter(Boolean);
      Object.keys(state.locations).forEach(function (id) {
        var l = state.locations[id];
        if (!l || !l.links) return;
        if (id !== id55) {
          l.links = l.links.filter(function (x) { return x !== id55; });
          if (id === id56 || id === id57) l.links = [id55, id === id56 ? id57 : id56].filter(Boolean);
        }
      });
      state.locations[id55].links = want55;
      [e, w].forEach(function (id) {
        var l = state.locations[id];
        l.links = l.links || [];
        if (l.links.indexOf(id55) < 0) l.links.push(id55);
      });
      if (n) n.links = (n.links || []).filter(function (x) { return x !== id55; });
    }

    var baseSetup = sc.hooks && sc.hooks.setup;
    sc.hooks = sc.hooks || {};
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      state.flags = state.flags || {};
      var id55 = nodeByCard(state, '53055');
      var id56 = nodeByCard(state, '53056');
      var id57 = nodeByCard(state, '53057');
      if (id55) { state.locations[id55].inPlay = true; state.locations[id55].revealed = true; state.locations[id55].clues = 1; }
      [id56, id57].forEach(function (id) {
        if (!id) return;
        state.locations[id].inPlay = false;
        state.locations[id].revealed = false;
        state.locations[id].clues = 1;
      });
      exactLinks(state);
      state.flags.rt53053Locations = { south: id55, vaults: id56, conservatory: id57 };
      H.log(state, '重返天机之城：南侧走廊入场；独眼穹库与异星温室放在一边，等待第一幕后入场。');
    };

    var baseActAdv = sc.hooks.actAdvanced;
    sc.hooks.actAdvanced = function (state, payload) {
      if (baseActAdv) baseActAdv(state, payload);
      if (!payload || payload.from !== 1) return;
      var id56 = nodeByCard(state, '53056');
      var id57 = nodeByCard(state, '53057');
      [id56, id57].forEach(function (id) {
        if (!id) return;
        state.locations[id].inPlay = true;
        state.locations[id].revealed = true;
        if (state.locations[id].clues == null) state.locations[id].clues = 1;
      });
      if (sc._cityLinkAll) sc._cityLinkAll(state);
      exactLinks(state);
      H.log(state, '第一幕后：独眼穹库与异星温室进入游戏。');
    };

    var baseSpawn = sc.hooks.enemySpawned;
    sc.hooks.enemySpawned = function (state, payload) {
      if (baseSpawn) baseSpawn(state, payload);
      var e = payload && payload.enemy;
      if (e && String(e.cardId) === '53058'
        && (state.flags.cityReadAboutEarth || state.flags.citySawFamiliarSpecimen)) {
        e.aloof = false; e.hunter = true;
      }
    };

    function mark(state, key, label) {
      if (sc._cityMarkTask) sc._cityMarkTask(state, key, label);
      else {
        state.flags[key] = true;
        if (sc._cityUpdateYithianEnemies) sc._cityUpdateYithianEnemies(state);
      }
    }
    function isWeaknessCard(id) {
      var c = E.CARDS[id] || {};
      return /weakness/i.test(String(c.subtype || '')) || /弱点/i.test(String(c.type || ''));
    }

    var baseLocFor = sc.locationAbilityFor;
    function extraAbilities(state, loc, inv) {
      var cardId = String((loc || {}).cardId || '');
      if (cardId === '53056') {
        return [{
          label: '行动：弃掉所有非弱点手牌（空手则记录阅读地球）', cost: 1,
          can: function (st) { return st.flags.cityReadAboutEarth ? '已经阅读过关于地球的知识' : null; },
          use: function (st, who) {
            var kept = [];
            var n = 0;
            (who.hand || []).forEach(function (id) {
              if (isWeaknessCard(id)) kept.push(id);
              else { who.discard = who.discard || []; who.discard.push(id); n += 1; }
            });
            who.hand = kept;
            if (!who.hand.length) {
              mark(st, 'cityReadAboutEarth', '阅读了关于地球的知识');
              H.log(st, who.name + ' 在独眼穹库读完了关于地球的全部知识。');
              return { text: '弃掉 ' + n + ' 张手牌，记录“阅读了关于地球的知识”' };
            }
            return { text: '弃掉 ' + n + ' 张非弱点手牌' };
          }
        }, {
          label: '行动，行动：手牌少于 5 张时补至 5 张', cost: 2,
          can: function (st, who) { return (who.hand || []).length >= 5 ? '手牌已有至少 5 张' : null; },
          use: function (st, who) {
            var n = 5 - (who.hand || []).length;
            if (n > 0) H.drawCards(st, who, n);
            H.log(st, who.name + ' 在独眼穹库补足手牌至 5 张。');
            return { text: '抽 ' + Math.max(0, n) + ' 张手牌' };
          }
        }];
      }
      if (cardId === '53057') {
        return [{
          label: '行动：意志 1 → 敏捷 2 → 智力 3，记住熟悉的标本', cost: 1,
          can: function (st) { return st.flags.citySawFamiliarSpecimen ? '已经看过熟悉的标本' : null; },
          use: function (st, who, l, rng) {
            return H.runTestThen(st, 'will', 1, rng || Math.random, { inv: who }, function (ok1) {
              if (!ok1) return { text: '意志检定失败，标本被惊扰' };
              return H.runTestThen(st, 'agi', 2, rng || Math.random, { inv: who }, function (ok2) {
                if (!ok2) return { text: '敏捷检定失败，标本逃脱' };
                return H.runTestThen(st, 'int', 3, rng || Math.random, { inv: who }, function (ok3) {
                  if (!ok3) return { text: '智力检定失败，无法理解标本' };
                  mark(st, 'citySawFamiliarSpecimen', '看到了一个熟悉的标本');
                  H.log(st, who.name + ' 在异星温室认出了熟悉的标本。');
                  return { text: '记录“看到了一个熟悉的标本”' };
                });
              });
            });
          }
        }];
      }
      return null;
    }
    sc.locationAbilityFor = function (state, loc, inv) {
      var extra = extraAbilities(state, loc, inv);
      if (extra && extra.length) return extra[0];
      return baseLocFor ? baseLocFor(state, loc, inv) : null;
    };
    sc.locationAbilitiesFor = function (state, loc, inv) {
      var extra = extraAbilities(state, loc, inv);
      if (extra) return extra;
      var base = baseLocFor ? baseLocFor(state, loc, inv) : null;
      return base ? [base] : [];
    };

    sc.how = '重返版：53055 南侧走廊设置时入场并与东西走廊双向连接；53056 独眼穹库、53057 异星温室放在一边，第一幕后入场；Act 2a 替换为 53054 无限制进入（8 项任务任意 3 项推进）；53058 囚禁对象生成于异星温室，阅读地球或看到标本后失去隐蔽并获得猎手。其余 04237 合作/反抗、六项基础任务、议程与结局继承。';
  })();

  /* 53059《重返幽嘶深渊》：53060 幽嘶险境、53018 新预示者、探索牌库重建规则。 */
  (function install53059ReturnContent() {
    var sc = E.SCENARIOS.oa_53059;
    var base = E.SCENARIOS.oa_04277;
    if (!sc || !base || !E.helpers) return;
    var H = E.helpers;
    var PERILS = 'oa_t_53059_53060';

    function clone(o) { return JSON.parse(JSON.stringify(o || {})); }
    function shuffle(list, rng) {
      var r = rng || Math.random;
      for (var i = list.length - 1; i > 0; i--) {
        var j = Math.floor(r() * (i + 1));
        var t = list[i]; list[i] = list[j]; list[j] = t;
      }
      return list;
    }
    function perilsEntry() {
      return { kind: 'treachery', key: PERILS, id: '53060', cardId: '53060', name: '幽嘶险境', effect: 'rt53059Perils' };
    }
    function purgePerils(state) {
      var ec = state.encounter || {};
      ['deck', 'discard'].forEach(function (k) {
        if (Array.isArray(ec[k])) {
          ec[k] = ec[k].filter(function (c) {
            return !(c && (String(c.key) === PERILS || String(c.cardId || c.id) === '53060'));
          });
        }
      });
      state.flags.doyPerilsAside = false;
    }
    function addPerilsToDeck(state, rng, quiet) {
      purgePerils(state);
      state.explorationDeck = state.explorationDeck || [];
      state.explorationDeck.push(perilsEntry());
      shuffle(state.explorationDeck, rng || state.rng || Math.random);
      state.flags.doyPerilsAside = false;
      if (!quiet) H.log(state, '幽嘶险境已洗入探索牌库（当前 ' + state.explorationDeck.length + ' 张）。');
    }

    E.registerScenarioCards({
      '53059': {
        id: '53059', type: 'scenario', name: '重返幽嘶深渊', englishName: 'Return to The Depths of Yoth',
        text: '按《失落时代》战役指南设置，但使用重返幽嘶深渊的新遭遇组；设置后找出新版瓦卢西亚的预示者（沉睡者归来）并放在一边。若本场景中预示者将要入场，改用新版。',
        backText: '设置时建好探索牌库后，把幽嘶险境洗入探索牌库。本场景持续适用：第一幕 1b 每次新建探索牌库后，从遭遇牌库、弃牌堆和所有场外区域找出幽嘶险境并洗入探索牌库；若搜索过遭遇牌库则洗牌。'
      },
      '53060': {
        id: '53060', type: 'treachery', name: '幽嘶险境', englishName: 'Perils of Yoth',
        traits: '危险',
        text: '险境。启示 - 你必须选择一项：将幽嘶险境放在一边（本次探索失败）；或将幽嘶险境放在一边，受到等于当前深度的伤害或恐惧，并继续探索如同没有抽到它。'
      },
      '53018': {
        id: '53018', type: 'enemy', name: '瓦卢西亚的预示者（沉睡者归来）', englishName: 'Harbinger of Valusia (The Sleeper Returns)',
        fight: 3, evade: 3, health: 10, damage: 2, horror: 2, vengeance: 5,
        traits: '类人. 怪物. 蛇族. 精英',
        text: '警戒。猎手。反击。受到 5/人以上伤害时 +2 战斗、-2 敏捷。成功攻击或闪避后放置 1 资源；达到 2/人资源时遁去，保留伤害。'
      }
    });
    ['53059', '53060', '53018'].forEach(function (id) {
      var f = E.SCENARIO_FACTS && E.SCENARIO_FACTS[id];
      if (f) E.CARDS[id] = Object.assign({}, E.CARDS[id] || {}, f);
    });

    var HARBINGER = {
      card: '53018', cardId: '53018', name: '瓦卢西亚的预示者（沉睡者归来）',
      fight: 3, evade: 3, health: 10, damage: 2, horror: 2,
      alert: true, hunter: true, retaliate: true, vengeance: 5, elite: true,
      rt53018: true, traits: '类人. 怪物. 蛇族. 精英',
      text: '警戒。猎手。反击。受到 5/人以上伤害时 +2 战斗、-2 敏捷。成功攻击或闪避后放置 1 资源；达到 2/人资源时遁去，保留伤害。'
    };
    E.registerContent({ enemies: { rt53059Harbinger: HARBINGER } });
    sc.enemies = Object.assign({}, sc.enemies || {}, { rt53059Harbinger: HARBINGER });

    /* 重返只新增 53060；移除自动层加入的占位遭遇。 */
    var def = {
      key: PERILS, name: '幽嘶险境', cardId: '53060', id: '53060',
      effect: 'rt53059Perils', traits: '危险',
      text: '险境。显现 - 选择一项：放在一边（本次探索失败）；或放在一边，受到等于当前深度的伤害或恐惧，并继续探索。'
    };
    sc.encounters = (base.encounters || []).map(function (c) { return clone(c); }).concat([def]);

    function replaceHarbinger(state) {
      var old = state.doyHarbinger;
      if (!old) return null;
      var wasPursuit = (state.pursuit || []).indexOf(old) >= 0;
      var dmg = Math.max(0, Number(old.damageTaken) || 0);
      state.enemies = (state.enemies || []).filter(function (e) { return e !== old; });
      state.pursuit = (state.pursuit || []).filter(function (e) { return e !== old; });
      var h = H.spawnEnemy(state, 'rt53059Harbinger', old.location || state.flags.doyStartLoc);
      state.enemies = (state.enemies || []).filter(function (e) { return e !== h; });
      h.maxHealth = 10;
      h.health = Math.max(1, 10 - dmg);
      h.damageTaken = dmg;
      h.location = null;
      h.engaged = false; h.engagedWith = [];
      if (wasPursuit) {
        state.pursuit.push(h);
        H.log(state, '重返：新版预示者进入追击区（伤害 ' + dmg + '）。');
      } else {
        H.log(state, '重返：新版预示者放在一边（伤害 ' + dmg + '）。');
      }
      state.doyHarbinger = h;
      state.flags.rt53059HarbingerCard = '53018';
      return h;
    }

    var baseSetup = sc.hooks && sc.hooks.setup;
    sc.hooks = sc.hooks || {};
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      var rng = (payload && payload.rng) || state.rng || Math.random;
      state.flags = state.flags || {};
      delete state.flags.doyPerilsAside;
      replaceHarbinger(state);
      addPerilsToDeck(state, rng, true);
      H.log(state, '重返幽嘶深渊：探索牌库 ' + state.explorationDeck.length + ' 张（含幽嘶险境）。');
    };

    var baseActAdv = sc.hooks.actAdvanced;
    sc.hooks.actAdvanced = function (state, payload) {
      var before = Number(state.flags.doyDepth) || 1;
      if (baseActAdv) baseActAdv(state, payload);
      var after = Number(state.flags.doyDepth) || 1;
      if (after > before && after < 5 && (state.explorationDeck || []).length === 5
        && !(state.explorationDeck || []).some(function (c) { return String(c.key) === PERILS; })) {
        addPerilsToDeck(state, state.rng || Math.random);
      }
    };

    var baseChoice = sc.hooks.choiceResolved;
    sc.hooks.choiceResolved = function (state, payload) {
      var before = Number(state.flags.doyDepth) || 1;
      if (baseChoice) baseChoice(state, payload);
      var after = Number(state.flags.doyDepth) || 1;
      if (payload && payload.id === 'doy_rope_choice' && after > before && after < 5
        && (state.explorationDeck || []).length === 5
        && !(state.explorationDeck || []).some(function (c) { return String(c.key) === PERILS; })) {
        addPerilsToDeck(state, state.rng || Math.random);
      }
      if (!payload || payload.id !== 'rt53059_perils') return;
      var inv = (state.players || []).find(function (p) { return p.id === (payload.inv == null ? payload.invId : payload.inv); })
        || (state.players || []).find(function (p) { return p.id === payload.invId; }) || state.inv;
      var depth = Math.max(1, Number((payload.data && payload.data.depth) || state.flags.doyDepth) || 1);
      state.flags.doyPerilsAside = true;
      if (String(payload.choice) === 'fail') {
        H.log(state, '幽嘶险境：放在一边，本次探索失败。');
        return;
      }
      state.flags.doySkipBrokenDoom = true;
      if (String(payload.choice) === 'damage') {
        H.takeDamage(state, inv, depth);
        H.log(state, '幽嘶险境：' + inv.name + ' 受到 ' + depth + ' 点伤害，继续探索。');
      } else {
        H.takeHorror(state, inv, depth);
        H.log(state, '幽嘶险境：' + inv.name + ' 受到 ' + depth + ' 点恐惧，继续探索。');
      }
      if (!inv.defeated && state.phase !== 'ended') {
        inv.actions = (Number(inv.actions) || 0) + 1;
        E.act(state, { type: 'explore' }, inv.id, state.rng || Math.random);
      }
      delete state.flags.doySkipBrokenDoom;
    };

    E.registerEncounterEffect('rt53059Perils', function (state, card, rng, inv) {
      if (!inv) inv = state.inv;
      var depth = Math.max(1, Number(state.flags.doyDepth) || 1);
      state.encounter.discard = (state.encounter.discard || []).filter(function (c) {
        return !(c && (String(c.key) === PERILS || String(c.key) === 'oa_t_53059_53060'));
      });
      state.flags.doyPerilsAside = true;
      state.pendingChoice = {
        id: 'rt53059_perils', inv: inv.id, invName: inv.name, data: { depth: depth },
        title: '幽嘶险境',
        text: '险境。选择一项：放在一边并让本次探索失败；或放在一边，受到等于当前深度（' + depth + '）的伤害或恐惧，并继续探索。',
        options: [
          { key: 'fail', label: '放在一边：本次探索失败' },
          { key: 'damage', label: '放在一边：受到 ' + depth + ' 伤害并继续探索' },
          { key: 'horror', label: '放在一边：受到 ' + depth + ' 恐惧并继续探索' }
        ]
      };
      H.log(state, '探索抽到幽嘶险境：必须二选一。');
    });

    function playersN(state) { return Math.max(1, (state.players || []).filter(function (p) { return !p.defeated; }).length); }
    function resourceOnHarbinger(state, e) {
      if (!e || String(e.cardId) !== '53018' || e.health <= 0 || e.vanished) return;
      e.rtResources = (Number(e.rtResources) || 0) + 1;
      var need = 2 * playersN(state);
      H.log(state, e.name + ' 身上放置 1 个资源（' + e.rtResources + '/' + need + '）。');
      if (e.rtResources >= need) {
        e.vanished = true;
        e.location = null;
        e.engaged = false;
        e.engagedWith = [];
        e.exhausted = true;
        state.enemies = (state.enemies || []).filter(function (x) { return x !== e; });
        H.log(state, e.name + ' 带着所有伤害遁去，置于场外。');
      }
    }
    var baseAttacked = sc.hooks.enemyAttackedByInvestigator;
    sc.hooks.enemyAttackedByInvestigator = function (state, payload) {
      if (baseAttacked) baseAttacked(state, payload);
      if (payload && payload.success) resourceOnHarbinger(state, payload.enemy);
    };
    var baseEvade = sc.hooks.evade;
    sc.hooks.evade = function (state, payload) {
      if (baseEvade) baseEvade(state, payload);
      if (payload && payload.success) resourceOnHarbinger(state, payload.enemy);
    };
    sc.enemyBonus = function (state, e, key) {
      if (!e || String(e.cardId) !== '53018') return 0;
      var dmg = Number(e.damageTaken) || (Number(e.maxHealth) - Number(e.health)) || 0;
      if (dmg < 5 * playersN(state)) return 0;
      if (key === 'enemyFightBonus') return 2;
      if (key === 'enemyEvadeBonus') return -2;
      return 0;
    };

    var baseApply = {};
    sc.resolutions = Object.assign({}, sc.resolutions || {});
    ['R1', 'R2'].forEach(function (key) {
      var res = sc.resolutions[key];
      if (!res || typeof res.apply !== 'function') return;
      res = sc.resolutions[key] = Object.assign({}, res);
      baseApply[key] = res.apply;
      res.apply = function (state) {
        baseApply[key](state);
        var inPlay = (state.enemies || []).find(function (e) { return String(e.cardId) === '53018'; })
          || (state.pursuit || []).find(function (e) { return String(e.cardId) === '53018'; })
          || (state.doyHarbinger && String(state.doyHarbinger.cardId) === '53018' ? state.doyHarbinger : null);
        var defeated = (state.victoryDisplay || []).some(function (c) { return String(c.cardId || c.id) === '53018'; });
        if (defeated) {
          state.flags.tfaHarbingerAlive = false;
          state.flags.tfaHarbingerDamage = 0;
        } else if (inPlay) {
          state.flags.tfaHarbingerAlive = true;
          state.flags.tfaHarbingerDamage = Math.max(0, Number(inPlay.damageTaken) || 0);
        }
        H.log(state, '预示者记录：' + (state.flags.tfaHarbingerAlive ? '仍存活，伤害 ' + state.flags.tfaHarbingerDamage : '已死亡'));
      };
    });

    sc.how = '重返版：53060 幽嘶险境设置时洗入探索牌库；第一幕 1b 每次新建探索牌库后从所有区域找回并洗入，抽到时二选一（本次探索失败，或承受等于深度的伤害/恐惧后继续）。53018 新版预示者替换原版，并继承战役记录的伤害。其余 04277 的深度、追击区、议程与结局继承。';
    sc.intro = sc.intro || '约斯的红色深渊在脚下延伸；新版预示者与幽嘶险境已经加入这次下潜。';
  })();

  (function install53061ReturnContent() {
    var sc = E.SCENARIOS.oa_53061;
    var base = E.SCENARIOS.oa_04314;
    if (!sc || !base || !E.helpers) return;
    var H = E.helpers;
    var UNKNOWN = 'oa_t_53061_53065';
    var SHATTERED_NEW = ['53063', '53064'];
    var FOUR_OTHERWORLD = ['04327', '04328', '04329', '53062'];

    function clone(o) { return JSON.parse(JSON.stringify(o || {})); }
    function shuffle(list, rng) {
      var r = rng || Math.random;
      for (var i = list.length - 1; i > 0; i--) {
        var j = Math.floor(r() * (i + 1));
        var t = list[i]; list[i] = list[j]; list[j] = t;
      }
      return list;
    }
    function invOf(state, payload) {
      return (state.players || []).find(function (p) {
        return p.id === (payload.inv == null ? payload.invId : payload.inv);
      }) || (state.players || []).find(function (p) { return p.id === payload.invId; }) || state.inv;
    }
    function unknownEntry() {
      return { kind: 'treachery', key: UNKNOWN, id: '53065', cardId: '53065', name: '不可知的过去', effect: 'rt53061UnknowablePast', traits: '妖术', peril: true };
    }
    function purgeUnknown(state) {
      var ec = state.encounter || {};
      ['deck', 'discard'].forEach(function (k) {
        if (Array.isArray(ec[k])) {
          ec[k] = ec[k].filter(function (c) {
            return !(c && (String(c.key) === UNKNOWN || String(c.cardId || c.id) === '53065'));
          });
        }
      });
    }
    function addUnknownToEncounter(state, rng) {
      purgeUnknown(state);
      state.encounter.deck.push(unknownEntry(), unknownEntry());
      shuffle(state.encounter.deck, rng || state.rng || Math.random);
    }
    function refreshRT(state) {
      var buenos = state.locations && state.locations['53063'];
      if (buenos) {
        buenos.baseShroud = buenos.baseShroud == null ? 5 : buenos.baseShroud;
        buenos.shroud = Math.max(0, Number(buenos.baseShroud) - 2 * (Number(buenos.doom) || 0));
      }
      var ultima = state.locations && state.locations['53064'];
      if (ultima) {
        var sealed = (state.sealedTokens || []).some(function (s) { return String(s.cardId) === '53064'; });
        if (ultima.inPlay !== false && !sealed) {
          if (H.sealChaosToken(state, 'elder', { cardId: '53064', targetId: '53064', name: '极北之地' })) {
            H.log(state, '极北之地进入游戏：从混沌袋找出旧神标记并封印在其上。');
          }
        } else if (ultima.inPlay === false && sealed) {
          H.releaseSealedToken(state, { cardId: '53064', targetId: '53064' });
          H.log(state, '极北之地离开游戏：其上的旧神标记返回混沌袋。');
        }
      }
    }
    function shuffleTopEncounter(state) {
      var deck = state.encounter && state.encounter.deck;
      if (!deck || !deck.length) return;
      var top = deck.pop();
      state.explorationDeck = state.explorationDeck || [];
      state.explorationDeck.push(clone(top));
      shuffle(state.explorationDeck, state.rng || Math.random);
      H.log(state, '成功探索结束：遭遇牌库顶「' + (top.name || top.key || top.id) + '」洗入探索牌库。');
    }
    function cardLabel(state, card) {
      if (!card) return '未知';
      if (card.name) return card.name;
      var key = String(card.key || card.id || card.cardId || '');
      var def = ((E.SCENARIOS[state.scenario] || {}).encounters || []).find(function (c) {
        return String(c.key || c.id) === key || String(c.cardId) === key;
      });
      return (def && def.name) || (E.SCENARIO_FACTS[key] && E.SCENARIO_FACTS[key].name) || (E.CARDS[key] && E.CARDS[key].name) || (E.SCENARIO_FACTS[card.id] && E.SCENARIO_FACTS[card.id].name) || key;
    }
    function lookAt(state, kind, player) {
      var found = null;
      if (kind === 'encounter') {
        var ed = state.encounter && state.encounter.deck;
        found = ed && ed.length ? ed[ed.length - 1] : null;
      } else if (kind === 'exploration') {
        var xd = state.explorationDeck || [];
        found = xd.length ? xd[0] : null;
      } else if (kind === 'player' && player) {
        found = (player.deck || []).length ? player.deck[0] : null;
      }
      return found;
    }
    function discardLooked(state, kind, player) {
      if (kind === 'encounter') {
        var ed = state.encounter.deck;
        if (!ed.length) return null;
        var e = ed.pop();
        state.encounter.discard.push(e);
        return e;
      }
      if (kind === 'exploration') {
        var xd = state.explorationDeck || [];
        if (!xd.length) return null;
        var x = xd.shift();
        state.encounter.discard.push(x);
        return x;
      }
      if (kind === 'player' && player && (player.deck || []).length) {
        var c = player.deck.shift();
        player.discard.push(c);
        return c;
      }
      return null;
    }
    function openGreatHall(state, payload) {
      var loc = state.locations['53062'];
      var inv = payload && payload.inv;
      if (!loc || loc.inPlay === false || !inv || inv.defeated) return false;
      if (state.pendingChoice) return false;
      state.pendingChoice = {
        id: 'rt53061_great_hall', inv: inv.id, invName: inv.name, data: { loc: '53062' },
        title: '塞拉伊诺大图书馆',
        text: '反应：你移动到塞拉伊诺大图书馆后，可以在其上放置 1 个毁灭，查看遭遇牌库顶、探索牌库顶或任一玩家牌库顶，并可以弃掉该牌。',
        options: [
          { key: 'encounter', label: '放 1 毁灭：查看遭遇牌库顶' },
          { key: 'exploration', label: '放 1 毁灭：查看探索牌库顶' },
          { key: 'player', label: '放 1 毁灭：查看玩家牌库顶' },
          { key: 'skip', label: '不触发（不放置毁灭）' }
        ]
      };
      H.log(state, '塞拉伊诺大图书馆：是否触发反应？');
      return true;
    }
    function finishGreatHall(state) {
      if (!state.flags || !state.flags.rt53061PendingShuffle) return;
      delete state.flags.rt53061PendingShuffle;
      shuffleTopEncounter(state);
    }
    function continueGreatHall(state, payload) {
      var choice = String(payload.choice || '');
      var loc = state.locations['53062'];
      if (!loc || loc.inPlay === false) return;
      if (choice === 'skip') {
        H.log(state, '塞拉伊诺大图书馆：不触发反应。');
        finishGreatHall(state);
        return;
      }
      loc.doom = (Number(loc.doom) || 0) + 1;
      H.log(state, '塞拉伊诺大图书馆：放置 1 个毁灭（当前 ' + loc.doom + '）。');
      var inv = invOf(state, payload);
      if (choice === 'player' && (state.players || []).length > 1) {
        state.pendingChoice = {
          id: 'rt53061_great_hall_player', inv: inv.id, invName: inv.name, data: { loc: '53062' },
          title: '塞拉伊诺大图书馆：选择玩家牌库',
          text: '查看哪位调查员的牌库顶？',
          options: (state.players || []).map(function (p) {
            return { key: 'pl:' + p.id, label: p.name + '（牌库 ' + (p.deck || []).length + ' 张）' };
          })
        };
        return;
      }
      var kind = choice === 'player' ? 'player' : choice;
      var target = kind === 'player' ? inv : null;
      var found = lookAt(state, kind, target);
      if (!found) {
        H.log(state, '塞拉伊诺大图书馆：所选牌库为空。');
        finishGreatHall(state);
        return;
      }
      state.pendingChoice = {
        id: 'rt53061_great_hall_discard', inv: inv.id, invName: inv.name,
        data: { kind: kind, playerId: target ? target.id : null },
        title: '塞拉伊诺大图书馆：查看牌库顶',
        text: '牌库顶是「' + cardLabel(state, found) + '」。是否弃掉它？',
        options: [
          { key: 'discard', label: '弃掉该牌' },
          { key: 'keep', label: '保留，不放回也不弃掉' }
        ]
      };
    }
    function continueGreatHallPlayer(state, payload) {
      var choice = String(payload.choice || '');
      var pid = choice.indexOf('pl:') === 0 ? choice.slice(3) : '';
      var inv = invOf(state, payload);
      var target = (state.players || []).find(function (p) { return String(p.id) === pid; });
      if (!target) return;
      var found = lookAt(state, 'player', target);
      if (!found) {
        H.log(state, '塞拉伊诺大图书馆：所选玩家牌库为空。');
        return;
      }
      state.pendingChoice = {
        id: 'rt53061_great_hall_discard', inv: inv.id, invName: inv.name,
        data: { kind: 'player', playerId: target.id },
        title: '塞拉伊诺大图书馆：查看牌库顶',
        text: '牌库顶是「' + cardLabel(state, found) + '」。是否弃掉它？',
        options: [
          { key: 'discard', label: '弃掉该牌' },
          { key: 'keep', label: '保留，不放回也不弃掉' }
        ]
      };
    }
    function resolveGreatHallDiscard(state, payload) {
      var choice = String(payload.choice || '');
      var data = payload.data || {};
      var inv = invOf(state, payload);
      if (choice !== 'discard') {
        H.log(state, '塞拉伊诺大图书馆：保留该牌。');
        finishGreatHall(state);
        return;
      }
      var target = data.kind === 'player' ? (state.players || []).find(function (p) { return String(p.id) === String(data.playerId); }) : null;
      var card = discardLooked(state, data.kind, target);
      if (!card) {
        H.log(state, '塞拉伊诺大图书馆：牌库已空，无法弃牌。');
        finishGreatHall(state);
        return;
      }
      H.log(state, inv.name + ' 弃掉了「' + cardLabel(state, card) + '」。');
      finishGreatHall(state);
    }

    E.registerScenarioCards({
      '53061': {
        id: '53061', type: 'scenario', name: '重返破碎永世', englishName: 'Return to Shattered Aeons',
        text: '按《失落时代》战役指南设置，但收集重返破碎永世的新遭遇组；构建探索牌库时只使用 4 张单面异界地点，不加入原设置中的其他遭遇牌。',
        backText: '把新的破碎地点放在一边、场外。本场景持续适用：成功探索结束后，把遭遇牌库顶 1 张洗入探索牌库。'
      },
      '53062': {
        id: '53062', type: 'location', name: '塞拉伊诺大图书馆', englishName: 'Great Hall of Celeano',
        shroud: 3, clues: 3, traits: '异界',
        text: '反应 - 你移动到此后，在其上放 1 个毁灭：查看遭遇牌库顶、探索牌库顶或任一玩家牌库顶。你可以弃掉该牌。'
      },
      '53063': {
        id: '53063', type: 'location', name: '布宜诺斯艾利斯', englishName: 'Buenos Aires',
        shroud: 5, clues: 3, traits: '破碎',
        text: '布宜诺斯艾利斯每有 1 个毁灭，隐匿 -2。强制 - 神话阶段结束时：在其上放 1 个毁灭。'
      },
      '53064': {
        id: '53064', type: 'location', name: '极北之地', englishName: 'Ultima Thule',
        shroud: 4, clues: 2, traits: '破碎',
        text: '强制 - 极北之地进入游戏后：从混沌袋找出旧神标记并封印在其上。'
      },
      '53065': {
        id: '53065', type: 'treachery', name: '不可知的过去', englishName: 'Unknowable Past',
        traits: '妖术', quantity: 2, peril: true,
        text: '险境。启示 - 你必须二选一：揭示 4 个混乱标记，每个骷髅/信徒/石碑/旧日/自动失败符号受到 1 点伤害和 1 点恐惧；或从手牌选择弃 1 张，并把不可知的过去洗入探索牌库。若从探索牌库抽出，不能选择第二项。'
      }
    });
    ['53061', '53062', '53063', '53064', '53065'].forEach(function (id) {
      var f = E.SCENARIO_FACTS && E.SCENARIO_FACTS[id];
      if (f) E.CARDS[id] = Object.assign({}, E.CARDS[id] || {}, f);
    });

    /* 清掉自动层给 53061 扩展的三个错位地点，重新用卡牌编号。 */
    Object.keys(sc.locations || {}).forEach(function (id) {
      if (id.indexOf('oa_53061_rt_oa_53061_') === 0) delete sc.locations[id];
    });
    sc.locations['53062'] = { cardId: '53062', name: '塞拉伊诺大图书馆', shroud: 3, clues: 3, symbol: 'otherworld', connectionSymbols: ['otherworld'], traits: '异界', inPlay: false, doom: 0, links: ['04324'] };
    sc.locations['53063'] = { cardId: '53063', name: '布宜诺斯艾利斯', shroud: 5, clues: 3, symbol: 'otherworld', connectionSymbols: ['otherworld'], traits: '破碎', inPlay: false, doom: 0, baseShroud: 5, links: ['04324'] };
    sc.locations['53064'] = { cardId: '53064', name: '极北之地', shroud: 4, clues: 2, symbol: 'otherworld', connectionSymbols: ['otherworld'], traits: '破碎', inPlay: false, doom: 0, links: ['04324'] };
    sc.returnToAddedLocations = ['53062', '53063', '53064'];

    /* 遭遇表：基础 04314 官方表 + 53065 两张，删除自动占位低语。 */
    sc.encounters = (base.encounters || []).map(function (c) { return clone(c); });
    sc.encounters.push({
      key: UNKNOWN, name: '不可知的过去', cardId: '53065', id: '53065',
      effect: 'rt53061UnknowablePast', traits: '妖术', quantity: 2, peril: true,
      text: '险境。启示 - 二选一：揭示 4 个混乱标记并按失败符号承受伤害/恐惧；或弃 1 张手牌并把此牌洗入探索牌库。从探索牌库抽出时只能选第一项。'
    });

    var baseSetup = sc.hooks && sc.hooks.setup;
    sc.hooks = sc.hooks || {};
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      var rng = (payload && payload.rng) || state.rng || Math.random;
      state.flags = state.flags || {};
      state.flags.rt53061ShatteredAside = SHATTERED_NEW.slice();
      state.locations['04324'].links = ['04327', '04328', '04329', '53062'];
      FOUR_OTHERWORLD.forEach(function (id) {
        var l = state.locations[id];
        if (!l) return;
        l.inPlay = false;
        l.revealed = false;
        l.doom = 0;
        l.links = ['04324'];
      });
      state.locations['53062'].links = ['04324'];
      state.locations['53063'].inPlay = false;
      state.locations['53063'].revealed = false;
      state.locations['53063'].doom = 0;
      state.locations['53063'].links = ['04324'];
      state.locations['53064'].inPlay = false;
      state.locations['53064'].revealed = false;
      state.locations['53064'].doom = 0;
      state.locations['53064'].links = ['04324'];
      state.explorationDeck = FOUR_OTHERWORLD.map(function (id) { return { kind: 'location', id: id }; });
      shuffle(state.explorationDeck, rng);
      addUnknownToEncounter(state, rng);
      refreshRT(state);
      H.log(state, '重返破碎永世：探索牌库仅 ' + state.explorationDeck.length + ' 张单面异界地点；53065 两张已加入遭遇牌库。');
    };

    var baseActAdv = sc.hooks.actAdvanced;
    sc.hooks.actAdvanced = function (state, payload) {
      if (baseActAdv) baseActAdv(state, payload);
      if (payload && payload.from === 2) {
        SHATTERED_NEW.forEach(function (id) {
          var l = state.locations[id];
          if (!l || l.inPlay !== false) return;
          if (!(state.explorationDeck || []).some(function (c) { return String(c.id) === id; })) {
            state.explorationDeck.push({ kind: 'location', id: id });
          }
        });
        shuffle(state.explorationDeck, state.rng || Math.random);
        H.log(state, '重返：8 张破碎地点（含 53063/53064）进入探索牌库。');
      }
      refreshRT(state);
    };

    var baseEnter = sc.hooks.enterLocation;
    sc.hooks.enterLocation = function (state, payload) {
      if (baseEnter) baseEnter(state, payload);
      if (payload && payload.to && String(payload.to.cardId) === '53062') openGreatHall(state, payload);
      if (payload && payload.to && String(payload.to.cardId) === '53064') refreshRT(state);
      refreshRT(state);
    };
    var baseExplore = sc.hooks.explore;
    sc.hooks.explore = function (state, payload) {
      if (baseExplore) baseExplore(state, payload);
      if (payload && payload.success) {
        if (payload.location && String(payload.location.cardId) === '53062') {
          state.flags.rt53061PendingShuffle = true;
          if (!openGreatHall(state, { inv: payload.inv })) finishGreatHall(state);
        } else {
          shuffleTopEncounter(state);
        }
        if (payload.location && String(payload.location.cardId) === '53064') refreshRT(state);
      }
      refreshRT(state);
    };
    var baseTurnStart = sc.hooks.turnStart;
    sc.hooks.turnStart = function (state) {
      if (baseTurnStart) baseTurnStart(state);
      refreshRT(state);
    };
    var baseDoomPlaced = sc.hooks.doomPlaced;
    sc.hooks.doomPlaced = function (state, payload) {
      if (baseDoomPlaced) baseDoomPlaced(state, payload);
      refreshRT(state);
    };
    var baseRoundEnd = sc.hooks.roundEnd;
    sc.hooks.roundEnd = function (state, payload) {
      if (baseRoundEnd) baseRoundEnd(state, payload);
      refreshRT(state);
    };
    var baseMythosEnd = sc.hooks.mythosPhaseEnd;
    sc.hooks.mythosPhaseEnd = function (state, payload) {
      if (baseMythosEnd) baseMythosEnd(state, payload);
      var buenos = state.locations['53063'];
      if (buenos && buenos.inPlay !== false) {
        buenos.doom = (Number(buenos.doom) || 0) + 1;
        H.log(state, '布宜诺斯艾利斯：神话阶段结束，放置 1 个毁灭（当前 ' + buenos.doom + '）。');
      }
      refreshRT(state);
    };

    var baseChoice = sc.hooks.choiceResolved;
    sc.hooks.choiceResolved = function (state, payload) {
      if (baseChoice) baseChoice(state, payload);
      if (!payload) return;
      if (payload.id === 'rt53061_great_hall') return continueGreatHall(state, payload);
      if (payload.id === 'rt53061_great_hall_player') return continueGreatHallPlayer(state, payload);
      if (payload.id === 'rt53061_great_hall_discard') return resolveGreatHallDiscard(state, payload);
      if (payload.id === 'rt53061_unknown_past') {
        var inv = invOf(state, payload);
        if (String(payload.choice) === 'tokens') {
          var tokens = H.revealChaosTokens(state, 4, state.rng || Math.random);
          var bad = tokens.filter(function (t) { return ['skull', 'cultist', 'tablet', 'elder_thing', 'auto'].indexOf(t) >= 0; }).length;
          H.log(state, '不可知的过去：揭示 ' + tokens.join('/') + '，失败符号 ' + bad + ' 个。');
          if (bad > 0) {
            H.takeDamage(state, inv, bad);
            H.takeHorror(state, inv, bad);
            H.log(state, inv.name + ' 受到 ' + bad + ' 点伤害和 ' + bad + ' 点恐惧。');
          }
          return;
        }
        if (String(payload.choice) === 'discard') {
          if ((inv.hand || []).length === 0) {
            H.log(state, '不可知的过去：手牌为空，无法选择弃牌。');
            return;
          }
          state.pendingChoice = {
            id: 'rt53061_unknown_discard', inv: inv.id, invName: inv.name,
            title: '不可知的过去：弃 1 张手牌',
            text: '选择 1 张手牌弃掉，随后把不可知的过去洗入探索牌库。',
            options: (inv.hand || []).map(function (id, ix) {
              return { key: 'card:' + ix, label: (E.CARDS[id] && E.CARDS[id].name) || id };
            })
          };
          return;
        }
      }
      if (payload.id === 'rt53061_unknown_discard') {
        var inv2 = invOf(state, payload);
        var ix = String(payload.choice || '').indexOf('card:') === 0 ? Number(String(payload.choice).slice(5)) : -1;
        if (ix < 0 || ix >= (inv2.hand || []).length) return;
        var discarded = inv2.hand.splice(ix, 1)[0];
        inv2.discard.push(discarded);
        purgeUnknown(state);
        state.explorationDeck = state.explorationDeck || [];
        state.explorationDeck.push(unknownEntry());
        shuffle(state.explorationDeck, state.rng || Math.random);
        H.log(state, inv2.name + ' 弃掉「' + ((E.CARDS[discarded] && E.CARDS[discarded].name) || discarded) + '」，不可知的过去洗入探索牌库。');
      }
    };

    E.registerEncounterEffect('rt53061UnknowablePast', function (state, card, rng, inv) {
      if (!inv) inv = state.inv;
      var fromExplore = !!state.explorationDraw;
      var options = [{ key: 'tokens', label: '揭示 4 个混乱标记，按失败符号承受伤害/恐惧' }];
      if (!fromExplore && (inv.hand || []).length > 0) {
        options.push({ key: 'discard', label: '弃 1 张手牌，把它洗入探索牌库' });
      }
      state.pendingChoice = {
        id: 'rt53061_unknown_past', inv: inv.id, invName: inv.name, data: { fromExplore: fromExplore },
        title: '不可知的过去',
        text: '险境。你必须二选一' + (fromExplore ? '（从探索牌库抽出，只能选第一项）' : '') + '。',
        options: options
      };
      H.log(state, '不可知的过去：必须做出选择。');
    });

    var baseLocationAbility = sc.locationAbilityFor;
    sc.locationAbilityFor = function (state, loc, inv) {
      var ability = baseLocationAbility ? baseLocationAbility(state, loc, inv) : null;
      if (ability && typeof ability.use === 'function' && !ability._rt53061Wrapped) {
        var use = ability.use;
        ability.use = function (st) {
          var result = use(st);
          refreshRT(st);
          return result;
        };
        ability._rt53061Wrapped = true;
      }
      return ability;
    };

    sc.fidelity = 'manual';
    sc.how = '重返版：设置时探索牌库只保留 53062 与 04327/04328/04329 四张单面异界地点，53063/53064 放在一边；第二幕 2b 把 8 张破碎地点洗入探索牌库。成功探索结束后固定把遭遇牌库顶洗入探索牌库。53062 移动后反应查看并弃牌；53063 每毁灭 -2 隐匿、神话结束加毁灭；53064 入场封印旧神标记；53065 两张，按来源二选一。其余 04314 的遗物、四幕三议程、结局继承。';
    sc.intro = sc.intro || '破碎的永世再次裂开；塞拉伊诺大图书馆与新的破碎地点从时间的缝隙中浮现。';
  })();

  /* 54016《重返暮色庄园失踪事件》
   * 官方设置：基础序章七张幽灵地点 + 54028 幽灵酒窖；
   * 遭遇组把 Inexorable Fate / Realm of Death / Trapped Spirits / Chilling Cold
   * 分别替换为 Unspeakable Fate / Unstable Realm / Bloodthirsty Spirits / Chilling Mists；
   * Spectral Predators、The Watcher、At Death's Doorstep（只要七张地点）不变。
   * 54028 是新增第八张在场地点，不是替换 Office。
   */
  (function install54016ReturnContent() {
    var sc = E.SCENARIOS.oa_54016;
    if (!sc) return;
    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.locationAbilities = Object.assign({}, sc.locationAbilities || {});

    function card(id, name, type, traits, text, extra) {
      E.CARDS[id] = Object.assign({}, E.CARDS[id] || {}, {
        id: id, cardId: id, name: name, type: type, traits: traits || '', text: text || ''
      }, extra || {});
    }
    function locOf(state, id) { return (state.locations || {})[id]; }
    function invOf(state, payload) {
      if (!payload) return state.inv;
      if (payload.inv && typeof payload.inv === 'object') return payload.inv;
      return (state.players || []).find(function (p) { return String(p.id) === String(payload.inv || payload.invId); }) || state.inv;
    }
    function living(state) { return (state.players || []).filter(function (p) { return !p.defeated; }); }
    function ask(state, inv, id, title, text, options) {
      var choice = {
        id: id, inv: inv.id, invName: inv.name, title: title, text: text || '', data: {},
        options: options.map(function (o) { return { key: o.key, label: o.label }; })
      };
      state.pendingChoice = choice;
      return true;
    }
    function hasThreat(inv, cardId) {
      return (inv.threats || []).some(function (t) { return String(t.cardId || t.id) === String(cardId); });
    }
    function addThreat(inv, cardId, name, text, extra) {
      inv.threats = inv.threats || [];
      inv.threats.push(Object.assign({
        id: inv.threats.length, cardId: String(cardId), name: name, type: 'treachery', text: text || ''
      }, extra || {}));
    }
    function removeThreat(inv, cardId) {
      inv.threats = (inv.threats || []).filter(function (t) { return String(t.cardId || t.id) !== String(cardId); });
    }
    function takeDeck(state, cardId, n) {
      var left = Number(n) || 1;
      state.encounter.deck = (state.encounter.deck || []).filter(function (c) {
        if (left > 0 && String(c.cardId || c.id || c.key) === String(cardId)) { left -= 1; return false; }
        return true;
      });
      return (Number(n) || 1) - left;
    }
    function qtyDeck(state, cardId) {
      return (state.encounter.deck || []).filter(function (c) {
        return String(c.cardId || c.id || c.key) === String(cardId);
      }).length;
    }
    function countAgenda(state, cardId) {
      return (state.agendaSide || []).filter(function (c) {
        return String(c.cardId || c.id || c.key) === String(cardId);
      }).length;
    }
    function addAgenda(state, cardId, name) {
      state.agendaSide = state.agendaSide || [];
      state.agendaSide.push({ cardId: String(cardId), id: String(cardId), name: name });
    }
    function eachHaunted(state, inv, loc) {
      if (loc && typeof loc.haunted === 'function') {
        loc.haunted(state, inv);
        return true;
      }
      return false;
    }
    function nearestWithClues(state, fromId) {
      var byId = {};
      Object.keys(state.locations || {}).forEach(function (id) {
        if (state.locations[id] && state.locations[id].inPlay !== false) byId[id] = state.locations[id];
      });
      if (!byId[fromId]) return null;
      var seen = {}; seen[fromId] = true; var q = [fromId];
      while (q.length) {
        var cur = q.shift();
        var links = byId[cur].links || [];
        for (var i = 0; i < links.length; i++) {
          var id = links[i];
          if (!byId[id] || seen[id]) continue;
          seen[id] = true;
          if ((Number(byId[id].clues) || 0) > 0) return byId[id];
          q.push(id);
        }
      }
      return null;
    }
    function hasExhaustedWitch(state, inv) {
      return (state.enemies || []).some(function (e) {
        return e && e.health > 0 && e.exhausted && e.location === inv.location
          && String(e.traits || '').indexOf('女巫') >= 0;
      });
    }
    function silverTwilightEnemy(state) {
      return (state.enemies || []).find(function (e) {
        return e && e.health > 0 && String(e.traits || '').indexOf('银暮秘社') >= 0;
      });
    }
    function silverTwilightEnemies(state) {
      return (state.enemies || []).filter(function (e) {
        return e && e.health > 0 && String(e.traits || '').indexOf('银暮秘社') >= 0;
      });
    }
    function resolveThreatTest3(state, inv, threat) {
      if (hasExhaustedWitch(state, inv)) {
        removeThreat(inv, threat.cardId);
        E.helpers.log(state, threat.name + '：所在地点有横置的女巫，自动成功并弃掉。');
        return { keep: false };
      }
      E.helpers.runTestThen(state, 'will', 3, state.rng || Math.random, { inv: inv }, function (ok) {
        if (ok) {
          removeThreat(inv, threat.cardId);
          E.helpers.log(state, threat.name + '：意志检定成功，弃掉。');
        }
      });
      return { keep: true };
    }
    function putThreatCard(inv, cardId, name, text, extra) {
      addThreat(inv, cardId, name, text, extra);
    }
    function doomOnEnemy(state, inv, e) {
      if (!e) return false;
      e.doom = (Number(e.doom) || 0) + 1;
      E.helpers.log(state, inv.name + ' 在 ' + e.name + ' 上放置 1 个毁灭。');
      return true;
    }
    function installPrologueHaunted(state) {
      function set(id, fn) { if (state.locations[id]) state.locations[id].haunted = fn; }
      set('05079', function (st, iv) { iv.actions = Math.max(0, (Number(iv.actions) || 0) - 1); });
      set('05080', function (st, iv) {
        var loss = E.helpers.loseResources(st, iv, 2);
        if (!loss.negated && loss.lost < 2) E.helpers.takeHorror(st, iv, 2 - loss.lost);
      });
      set('05081', function (st, iv) {
        var assets = iv.assetInstances || [];
        if (assets.length) {
          var a = assets[0]; var ix = assets.indexOf(a);
          if (ix >= 0) assets.splice(ix, 1);
          E.helpers.log(st, iv.name + ' 弃掉资产 ' + (a.name || a.id));
        } else E.helpers.takeDamage(st, iv, 1);
      });
      set('05082', function (st, iv) {
        if ((Number(iv.clues) || 0) > 0) { iv.clues -= 1; st.locations['05082'].clues += 1; }
      });
      set('05083', function (st, iv) { E.helpers.takeDamage(st, iv, 1); });
      set('05084', function (st, iv) { if (iv.hand.length) iv.discard.push(iv.hand.pop()); });
    }

    /* ---------- 卡牌文本 ---------- */
    card('54028', '酒窖', 'location', '幽灵',
      '维多利亚式宴会厅和酒窖相互连接。\n[reaction]在你成功调查酒窖后：额外发现1个线索，或从场上一个[[银暮秘社]]敌人上移除1个毁灭标记。\n<b>闹鬼</b> - 你必须在场上一个[[银暮秘社]]敌人上放置1个毁灭标记，或受到1点直接恐惧。',
      { shroud: 5, clues: 2 });
    card('54062', '闯入者！', 'treachery', '诅咒',
      '<b>显现</b> - 检定[willpower](2)。你的威胁区域每有一张非弱点诡计，本次技能检定难度提升1点。如果你检定失败，受到2点伤害或2点恐惧。');
    card('54063', '玷污', 'treachery', '巫术',
      '<b>显现</b> - 将玷污放置入场，放到你的威胁区域。\n<b>强制</b> - 在你的回合期间，你技能检定成功后：本回合你后续进行的所有技能检定难度提升1点。\n[action]：检定[willpower](3)。如果你检定成功，弃掉玷污。如果你所在地点有处于横置状态的[[女巫]]敌人，本次检定自动成功。');
    card('54064', '恶语中伤', 'treachery', '巫术',
      '<b>显现</b> - 将恶语中伤放置入场，放到你的威胁区域。\n你打出每张卡牌的费用提升1点。\n[action]：检定[willpower](3)。如果你检定成功，弃掉恶语中伤。如果你所在地点有处于横置状态的[[女巫]]敌人，本次检定自动成功。');
    card('54065', '迫近之邪', 'treachery', '征兆',
      '险境。\n<b>显现</b> - 你必须受到1点伤害和1点恐惧，或将迫近之邪放置入场，放在密谋牌库旁边且获得涌动。\n如果密谋牌库旁边有3张迫近之邪，弃掉这3张卡牌，推进当前密谋。');
    card('54066', '在劫难逃', 'treachery', '危险. 幽灵',
      '<b>显现</b> - 检定[agility](2)。如果你检定失败，受到2点伤害。如果你检定成功，将在劫难逃放置入场，放在密谋牌库旁边。\n在劫难逃在密谋牌库旁边时，其余每张在劫难逃技能检定难度提升1点，且如果检定失败，造成+1伤害。');
    card('54067', '愚人的命运', 'treachery', '征兆. 幽灵',
      '险境。\n<b>显现</b> - 如果场上没有其他愚人的命运，将愚人的命运放置入场，放到你的威胁区域。否则，威胁区域有愚人的命运的调查员抽取遭遇牌库顶1张卡牌。该卡牌获得险境，其效果不能被取消，且结算其显现效果期间的技能检定不能投入卡牌。');
    card('54068', '不稳定能量', 'treachery', '危险. 幽灵',
      '<b>显现</b> - 附属到你所在地点。\n<b>强制</b> - 在你离开附属的地点时：结算该地点的每个闹鬼能力。\n<b>强制</b> - 当一轮结束时：如果附属的地点上没有调查员，弃掉不稳定能量。');
    card('54069', '来自彼端', 'treachery', '恐怖. 幽灵',
      '<b>显现</b> - 检定[agility](3)。如果你检定失败，结算你所在地点的每个闹鬼能力(如果你检定失败且低于难度至少3点，改为每个结算两次)。');
    card('54072', '超自然风暴', 'treachery', '危险',
      '<b>显现</b> - 检定[agility](5)。如果你检定失败，从你的场上和/或手中选择并弃掉印刷资源费用总计至少为X的牌，其中X为你失败且低于难度的点数。');
    card('54073', '彼端迷雾', 'treachery', '危险',
      '<b>显现</b> - 附属到你所在地点。\n所附属地点的隐藏值+1。\n<b>强制</b> - 当一轮结束时，如果附属的地点上没有线索：将彼端迷雾向最近的有1个或更多线索的地点移动一次。');
    card('54074', '尖啸女妖', 'enemy', '怪物. 灵怪. 幽灵',
      '猎手。\n<b>强制</b> - 在你对尖啸女妖造成1点或更多伤害(除[[法术]]或[[遗物]]以外的)时：结算你所在地点的每个闹鬼能力。');
    card('54075', '嗜血魂灵', 'treachery', '恐怖. 幽灵',
      '<b>显现</b> - 将嗜血魂灵放置入场，放到你的威胁区域。\n你所在地点闹鬼时，作为在技能检定中投入1张或多张卡牌的额外费用，你必须结算你所在地点的每个闹鬼能力。\n<b>强制</b> - 当你的回合结束时：检定[willpower](3)。如果你检定成功，弃掉嗜血魂灵。');

    E.ENEMIES['rt54016Banshee'] = {
      name: '尖啸女妖', card: '54074', cardId: '54074', fight: 3, evade: 3, health: 1,
      damage: 1, horror: 1, hunter: true, traits: '怪物. 灵怪. 幽灵',
      text: '猎手。强制 - 在你对尖啸女妖造成1点或更多伤害(除法术或遗物以外的)时：结算你所在地点的每个闹鬼能力。'
    };

    /* ---------- 16 张遭遇组：替换后 25 张（含 4 张设置期场外） ---------- */
    function enc(id, name, qty, extra) {
      return Object.assign({ key: 'rt54016_' + id, id: id, cardId: id, name: name, qty: qty }, extra || {});
    }
    var groups = [
      enc('05100', '冥府之雾', 1, { enemy: 'e05100' }),
      enc('05101', '暗影猎犬', 2, { enemy: 'e05101' }),
      enc('05102', '黑暗中的低语', 2, { effect: 'tcuWhispersDark' }),
      enc('05087', '看守人的攫噬', 2, { effect: 'tcuWatcherGrasp' }),
      enc('54066', '在劫难逃', 3, { effect: 'rt54016UnavoidableDemise' }),
      enc('54067', '愚人的命运', 3, { effect: 'rt54016FateOfAllFools', peril: true }),
      enc('54068', '不稳定能量', 2, { effect: 'rt54016UnstableEnergies' }),
      enc('54069', '来自彼端', 2, { effect: 'rt54016FromTheOtherSide' }),
      enc('54074', '尖啸女妖', 2, { enemy: 'rt54016Banshee' }),
      enc('54075', '嗜血魂灵', 2, { effect: 'rt54016BloodthirstySpirits' }),
      enc('54072', '超自然风暴', 2, { effect: 'rt54016SupernaturalTempest' }),
      enc('54073', '彼端迷雾', 2, { effect: 'rt54016MistsFromBeyond' })
    ];
    var rebuilt = [];
    groups.forEach(function (g) {
      for (var i = 0; i < (Number(g.qty) || 1); i++) {
        var clone = Object.assign({}, g);
        delete clone.qty;
        rebuilt.push(clone);
      }
    });
    sc.encounters = rebuilt;

    /* ---------- 新卡效果 ---------- */
    E.registerEncounterEffect('rt54016Trespasser', function (state, c, rng, inv) {
      inv = inv || state.inv;
      var threatTreacheries = (inv.threats || []).filter(function (t) {
        return !t.weakness && String(t.type || '') === 'treachery';
      }).length;
      var diff = 2 + threatTreacheries;
      E.helpers.runTestThen(state, 'will', diff, rng || Math.random, { inv: inv }, function (ok) {
        if (ok) return;
        ask(state, inv, 'rt54016TrespasserFail', '闯入者！：失败',
          '受到 2 点伤害，或受到 2 点恐惧。', [
            { key: 'damage', label: '受到 2 点伤害' },
            { key: 'horror', label: '受到 2 点恐惧' }
          ]);
      });
      E.helpers.log(state, '闯入者！：意志检定难度 ' + diff + '（威胁区 ' + threatTreacheries + ' 张诡计）');
    });

    E.registerEncounterEffect('rt54016Despoiled', function (state, c, rng, inv) {
      inv = inv || state.inv;
      addThreat(inv, '54063', '玷污', E.CARDS['54063'].text, { resolve: function (st, iv, th) { return resolveThreatTest3(st, iv, th); } });
      E.helpers.log(state, inv.name + ' 的威胁区获得「玷污」。');
    });

    E.registerEncounterEffect('rt54016Maligned', function (state, c, rng, inv) {
      inv = inv || state.inv;
      addThreat(inv, '54064', '恶语中伤', E.CARDS['54064'].text, { resolve: function (st, iv, th) { return resolveThreatTest3(st, iv, th); } });
      E.helpers.log(state, inv.name + ' 的威胁区获得「恶语中伤」，每张卡费用 +1。');
    });

    E.registerEncounterEffect('rt54016ImpendingEvils', function (state, c, rng, inv) {
      inv = inv || state.inv;
      ask(state, inv, 'rt54016ImpendingEvils', '迫近之邪', '险境。受到 1 点伤害和 1 点恐惧，或放到密谋旁并获得涌动。', [
        { key: 'damage', label: '受到 1 点伤害和 1 点恐惧' },
        { key: 'agenda', label: '放到密谋旁并获得涌动' }
      ]);
    });

    E.registerEncounterEffect('rt54016UnavoidableDemise', function (state, c, rng, inv) {
      inv = inv || state.inv;
      var copies = countAgenda(state, '54066');
      var diff = 2 + copies;
      E.helpers.runTestThen(state, 'agi', diff, rng || Math.random, { inv: inv }, function (ok) {
        if (ok) {
          addAgenda(state, '54066', '在劫难逃');
          E.helpers.log(state, '在劫难逃：成功，放在密谋旁（' + countAgenda(state, '54066') + ' 张）。');
          return;
        }
        E.helpers.takeDamage(state, inv, 2 + copies);
        E.helpers.log(state, '在劫难逃：失败，受到 ' + (2 + copies) + ' 点伤害。');
      });
      E.helpers.log(state, '在劫难逃：敏捷检定难度 ' + diff + '（密谋旁 ' + copies + ' 张）');
    });

    E.registerEncounterEffect('rt54016FateOfAllFools', function (state, c, rng, inv) {
      inv = inv || state.inv;
      var copies = (state.players || []).filter(function (p) { return hasThreat(p, '54067'); });
      var agendaCopies = countAgenda(state, '54067');
      if (!copies.length && !agendaCopies) {
        addThreat(inv, '54067', '愚人的命运', E.CARDS['54067'].text, { peril: true });
        E.helpers.log(state, '愚人的命运：场上无其他副本，放入 ' + inv.name + ' 的威胁区。');
        return;
      }
      copies.forEach(function (p) {
        var top = E.helpers.drawEncounter(state, rng || Math.random, p);
        p.flags = p.flags || {};
        p.flags.rt54016FatePeril = true;
        E.helpers.log(state, '愚人的命运：' + p.name + ' 抽取遭遇牌库顶牌，该牌获得险境且显现期间不能投入卡牌。');
      });
    });

    E.registerEncounterEffect('rt54016UnstableEnergies', function (state, c, rng, inv) {
      inv = inv || state.inv;
      var loc = locOf(state, inv.location);
      if (!loc) return;
      loc.attachments = loc.attachments || [];
      if (!loc.attachments.some(function (a) { return a && a.cardId === '54068'; })) {
        loc.attachments.push({ id: '54068', cardId: '54068', name: '不稳定能量', type: 'treachery' });
      }
      E.helpers.log(state, '不稳定能量附属到 ' + loc.name + '。');
    });

    E.registerEncounterEffect('rt54016FromTheOtherSide', function (state, c, rng, inv) {
      inv = inv || state.inv;
      E.helpers.runTestThen(state, 'agi', 3, rng || Math.random, { inv: inv }, function (ok) {
        if (ok) return;
        var by = Math.max(0, Number((state.lastTest || {}).by) || 0);
        var times = by >= 3 ? 2 : 1;
        var loc = locOf(state, inv.location);
        for (var i = 0; i < times; i++) eachHaunted(state, inv, loc);
        E.helpers.log(state, '来自彼端：失败' + (times === 2 ? ' 3 点以上，结算两次' : '，结算一次') + '所在地点的闹鬼。');
      });
    });

    function tempestCandidates(inv) {
      var out = [];
      (inv.assetInstances || []).forEach(function (a, ix) {
        var id = a.cardId || a.id || a.card;
        var c = E.CARDS[id] || {};
        out.push({ key: 'a:' + ix, kind: 'asset', ix: ix, id: id, name: a.name || c.name || id, cost: Number(c.cost != null ? c.cost : (a.cost != null ? a.cost : a.resourceCost)) || 0 });
      });
      (inv.hand || []).forEach(function (id, ix) {
        var c = E.CARDS[id] || {};
        out.push({ key: 'h:' + ix, kind: 'hand', ix: ix, id: id, name: c.name || id, cost: Number(c.cost) || 0 });
      });
      return out;
    }
    function tempestPrompt(state, inv) {
      var f = inv.flags && inv.flags.rt54016Tempest;
      if (!f || f.total >= f.x) {
        if (f) {
          E.helpers.log(state, '超自然风暴：失败差额 ' + f.x + '，已弃牌总费用 ' + f.total + '。');
          inv.flags.rt54016Tempest = null;
        }
        return;
      }
      var cands = tempestCandidates(inv);
      if (!cands.length) {
        E.helpers.log(state, '超自然风暴：没有可弃的牌，已弃牌总费用 ' + f.total + '（需要 ' + f.x + '）。');
        inv.flags.rt54016Tempest = null;
        return;
      }
      ask(state, inv, 'rt54016SupernaturalTempestPick', '超自然风暴：选择弃牌',
        '你还需要弃掉印刷费用总计至少 ' + (f.x - f.total) + ' 的牌。已弃 ' + f.total + '/' + f.x + '。',
        cands.map(function (d) { return { key: d.key, label: '弃掉「' + d.name + '」（费用 ' + d.cost + '）' }; }));
    }

    E.registerEncounterEffect('rt54016SupernaturalTempest', function (state, c, rng, inv) {
      inv = inv || state.inv;
      E.helpers.runTestThen(state, 'agi', 5, rng || Math.random, { inv: inv }, function (ok) {
        if (ok) return;
        var x = Math.max(0, Number((state.lastTest || {}).by) || 0);
        inv.flags = inv.flags || {};
        inv.flags.rt54016Tempest = { x: x, total: 0 };
        E.helpers.log(state, '超自然风暴：失败差额 ' + x + '，由玩家选择弃牌。');
        tempestPrompt(state, inv);
      });
    });

    E.registerEncounterEffect('rt54016MistsFromBeyond', function (state, c, rng, inv) {
      inv = inv || state.inv;
      var loc = locOf(state, inv.location);
      if (!loc) return;
      loc.attachments = loc.attachments || [];
      loc.attachments.push({ id: '54073', cardId: '54073', name: '彼端迷雾', type: 'treachery' });
      loc.shroudBonus = (Number(loc.shroudBonus) || 0) + 1;
      E.helpers.log(state, '彼端迷雾附属到 ' + loc.name + '：隐蔽 +1。');
    });

    E.registerEncounterEffect('rt54016BloodthirstySpirits', function (state, c, rng, inv) {
      inv = inv || state.inv;
      addThreat(inv, '54075', '嗜血魂灵', E.CARDS['54075'].text);
      E.helpers.log(state, inv.name + ' 的威胁区获得「嗜血魂灵」。');
    });

    /* 54062–54075 的卡牌 id -> 效果 */
    var effectMap = {
      '54062': 'rt54016Trespasser', '54063': 'rt54016Despoiled', '54064': 'rt54016Maligned',
      '54065': 'rt54016ImpendingEvils', '54066': 'rt54016UnavoidableDemise',
      '54067': 'rt54016FateOfAllFools', '54068': 'rt54016UnstableEnergies',
      '54069': 'rt54016FromTheOtherSide', '54072': 'rt54016SupernaturalTempest',
      '54073': 'rt54016MistsFromBeyond',
      '54075': 'rt54016BloodthirstySpirits'
    };
    (sc.encounters || []).forEach(function (e) {
      if (effectMap[String(e.cardId || e.id)] && !e.enemy) e.effect = effectMap[String(e.cardId || e.id)];
    });

    /* ---------- 54028 酒窖 ---------- */
    sc.locations['54028'] = {
      id: '54028', cardId: '54028', name: '酒窖', englishName: 'Wine Cellar', shroud: 5, clues: 2,
      traits: '幽灵', x: 64, y: 30, inPlay: true, revealed: false,
      text: E.CARDS['54028'].text,
      haunted: function (state, inv) {
        var tw = silverTwilightEnemies(state);
        if (tw.length) {
          ask(state, inv, 'rt54016WineCellarHaunted', '酒窖：闹鬼',
            '你必须在场上一个银暮秘社敌人上放置 1 个毁灭，或受到 1 点直接恐惧。', [
              { key: 'doom', label: '在银暮秘社敌人上放置 1 个毁灭' },
              { key: 'horror', label: '受到 1 点直接恐惧' }
            ]);
        } else {
          E.helpers.takeHorror(state, inv, 1);
          E.helpers.log(state, '酒窖闹鬼：场上没有银暮秘社敌人，' + inv.name + ' 受到 1 点直接恐惧。');
        }
      }
    };
    sc.locations['54028'].links = ['05079'];

    /* ---------- 钩子 ---------- */
    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      state.agendaSide = state.agendaSide || [];
      ['05079', '05080', '05081', '05082', '05083', '05084'].forEach(function (id) {
        if (sc.locations[id] && typeof sc.locations[id].haunted === 'function' && state.locations[id]) {
          state.locations[id].haunted = sc.locations[id].haunted;
        }
      });
      installPrologueHaunted(state);

      var wine = state.locations['54028'];
      if (wine) {
        wine.inPlay = true;
        if (wine.revealed == null) wine.revealed = false;
        wine.haunted = sc.locations['54028'].haunted;
        wine.links = wine.links || [];
        var hall = state.locations['05079'];
        if (hall) {
          hall.links = hall.links || [];
          if (wine.links.indexOf('05079') < 0) wine.links.push('05079');
          if (hall.links.indexOf('54028') < 0) hall.links.push('54028');
        }
      }

      (state.players || []).forEach(function (p) {
        if (p.id === '05046') {
          addThreat(p, '54067', '愚人的命运', E.CARDS['54067'].text, { peril: true });
          takeDeck(state, '54067', 1);
          E.helpers.log(state, '加弗瑞拉：愚人的命运放入威胁区。');
        }
        if (p.id === '05047') {
          takeDeck(state, '05100', 1);
          var office = state.locations['05084'];
          if (office) {
            office.shroudBonus = 1;
            office.fog = false;
            office.attachments = office.attachments || [];
            office.attachments.push({ id: '54073', cardId: '54073', name: '彼端迷雾', type: 'treachery' });
          }
          takeDeck(state, '54073', 1);
          E.helpers.log(state, '杰罗姆：冥府之雾在办公室，彼端迷雾附属办公室（隐蔽 +1）。');
        }
        if (p.id === '05048') {
          takeDeck(state, '05101', 1);
          addAgenda(state, '54066', '在劫难逃');
          takeDeck(state, '54066', 1);
          E.helpers.log(state, '瓦伦蒂诺：暗影猎犬与你交战，在劫难逃放在密谋旁。');
        }
        if (p.id === '05049') {
          state.enemies = (state.enemies || []).filter(function (e) { return !(e && e.cardId === '05103'); });
          var banshee = E.helpers.spawnEnemy(state, 'rt54016Banshee', '05083');
          if (banshee) { banshee.engaged = true; banshee.engagedWith = [p.id]; }
          takeDeck(state, '54074', 1);
          addAgenda(state, '05102', '黑暗中的低语');
          takeDeck(state, '05102', 1);
          state.flags.tcuWhispersDark = true;
          E.helpers.log(state, '佩妮：尖啸女妖（替换怨灵）与你交战，黑暗中的低语放在密谋旁。');
        }
      });
      E.helpers.log(state, '54016 设置：酒窖 54028 入场并与维多利亚宴会厅连接；遭遇牌库 ' + state.encounter.deck.length + ' 张。');
    };

    var baseAfterInvestigate = sc.hooks.afterInvestigate;
    sc.hooks.afterInvestigate = function (state, payload) {
      if (baseAfterInvestigate) baseAfterInvestigate(state, payload);
      if (!payload || !payload.success || !payload.inv || !payload.location) return;
      if (String(payload.location.cardId || payload.location.id) !== '54028') return;
      var options = [{ key: 'clue', label: '额外发现 1 个线索' }];
      if (silverTwilightEnemies(state).length) options.push({ key: 'doom', label: '从一个银暮秘社敌人上移除 1 个毁灭' });
      options.push({ key: 'skip', label: '不触发（这是可选反应）' });
      ask(state, payload.inv, 'rt54016WineCellarReaction', '酒窖：成功调查反应', '你可以选择一项，或放弃。', options);
    };

    var baseTestResolved = sc.hooks.testResolved;
    sc.hooks.testResolved = function (state, payload) {
      if (baseTestResolved) baseTestResolved(state, payload);
      if (!payload || !payload.inv || !payload.success) return;
      var inv = payload.inv;
      if (hasThreat(inv, '54063')) {
        inv.flags = inv.flags || {};
        inv.flags.rt54016DespoiledBoost = true;
      }
    };

    var baseChoiceResolved = sc.hooks.choiceResolved;
    sc.hooks.choiceResolved = function (state, payload) {
      if (baseChoiceResolved) baseChoiceResolved(state, payload);
      var inv = invOf(state, payload);
      if (!inv || !payload) return;
      if (payload.id === 'rt54016TrespasserFail') {
        if (String(payload.choice) === 'damage') E.helpers.takeDamage(state, inv, 2);
        else E.helpers.takeHorror(state, inv, 2);
        return;
      }
      if (payload.id === 'rt54016ImpendingEvils') {
        if (String(payload.choice) === 'damage') {
          E.helpers.takeDamage(state, inv, 1);
          E.helpers.takeHorror(state, inv, 1);
        } else {
          addAgenda(state, '54065', '迫近之邪');
          E.helpers.drawEncounter(state, state.rng || Math.random, inv);
          E.helpers.log(state, '迫近之邪放在密谋旁并获得涌动（' + countAgenda(state, '54065') + '/3）。');
          if (countAgenda(state, '54065') >= 3) {
            state.agendaSide = (state.agendaSide || []).filter(function (c) { return String(c.cardId || c.id) !== '54065'; });
            E.helpers.log(state, '三张迫近之邪汇合：弃掉并推进当前密谋。');
            E.helpers.advanceAgenda(state);
          }
        }
        return;
      }
      if (payload.id === 'rt54016SupernaturalTempestPick') {
        var tf = inv.flags && inv.flags.rt54016Tempest;
        if (!tf) return;
        var pick = String(payload.choice || '');
        var kind = pick.slice(0, 1);
        var ix = Number(pick.slice(2));
        var discarded = null;
        if (kind === 'a' && inv.assetInstances && inv.assetInstances[ix]) {
          discarded = inv.assetInstances[ix];
          inv.assetInstances.splice(ix, 1);
          var did = discarded.cardId || discarded.id || discarded.card;
          inv.discard.push(did);
          tf.total += Number((E.CARDS[did] || {}).cost != null ? (E.CARDS[did] || {}).cost : (discarded.cost != null ? discarded.cost : discarded.resourceCost)) || 0;
          E.helpers.log(state, inv.name + ' 弃掉资产「' + (discarded.name || did) + '」。');
        } else if (kind === 'h' && inv.hand && inv.hand[ix] != null) {
          var hid = inv.hand[ix];
          inv.hand.splice(ix, 1);
          inv.discard.push(hid);
          tf.total += Number((E.CARDS[hid] || {}).cost) || 0;
          E.helpers.log(state, inv.name + ' 弃掉手牌「' + ((E.CARDS[hid] || {}).name || hid) + '」。');
        }
        tempestPrompt(state, inv);
        return;
      }
      if (payload.id === 'rt54016WineCellarReaction') {
        if (String(payload.choice) === 'clue') {
          E.helpers.gainClues(state, inv, 1, locOf(state, '54028'));
          E.helpers.log(state, '酒窖：额外发现 1 个线索。');
        } else if (String(payload.choice) === 'doom') {
          var tw = silverTwilightEnemies(state)[0];
          if (tw) {
            tw.doom = Math.max(0, (Number(tw.doom) || 0) - 1);
            E.helpers.log(state, '酒窖：从 ' + tw.name + ' 上移除 1 个毁灭。');
          }
        } else {
          E.helpers.log(state, '酒窖：放弃可选反应。');
        }
        return;
      }
      if (payload.id === 'rt54016WineCellarHaunted') {
        if (String(payload.choice) === 'doom') {
          var e = silverTwilightEnemies(state)[0];
          if (!doomOnEnemy(state, inv, e)) E.helpers.takeHorror(state, inv, 1);
        } else {
          E.helpers.takeHorror(state, inv, 1);
        }
      }
    };

    var baseRoundEnd = sc.hooks.roundEnd;
    sc.hooks.roundEnd = function (state, payload) {
      if (baseRoundEnd) baseRoundEnd(state, payload);
      Object.keys(state.locations || {}).forEach(function (id) {
        var loc = state.locations[id];
        if (!loc || loc.inPlay === false || !loc.attachments) return;
        var unstable = loc.attachments.filter(function (a) { return a && a.cardId === '54068'; });
        if (unstable.length && !living(state).some(function (p) { return p.location === id; })) {
          loc.attachments = loc.attachments.filter(function (a) { return !a || a.cardId !== '54068'; });
          E.helpers.log(state, '不稳定能量：' + loc.name + ' 无人，弃掉。');
        }
        var mists = loc.attachments.filter(function (a) { return a && a.cardId === '54073'; });
        if (mists.length && (Number(loc.clues) || 0) === 0) {
          var next = nearestWithClues(state, id);
          if (next && next.id !== id) {
            loc.attachments = loc.attachments.filter(function (a) { return !a || a.cardId !== '54073'; });
            loc.shroudBonus = Math.max(0, (Number(loc.shroudBonus) || 0) - 1);
            next.attachments = next.attachments || [];
            next.attachments.push({ id: '54073', cardId: '54073', name: '彼端迷雾', type: 'treachery' });
            next.shroudBonus = (Number(next.shroudBonus) || 0) + 1;
            E.helpers.log(state, '彼端迷雾：从 ' + loc.name + ' 移动到 ' + next.name + '。');
          }
        }
      });
    };

    var baseLeave = sc.hooks.leaveLocation;
    sc.hooks.leaveLocation = function (state, payload) {
      if (baseLeave) baseLeave(state, payload);
      if (!payload || !payload.from || !payload.inv) return;
      var from = payload.from;
      var inv = payload.inv;
      if ((from.attachments || []).some(function (a) { return a && a.cardId === '54068'; })) {
        eachHaunted(state, inv, from);
        E.helpers.log(state, '不稳定能量：离开 ' + from.name + '，结算该地点的闹鬼。');
      }
    };

    var baseEnemyDamaged = sc.hooks.enemyDamaged;
    sc.hooks.enemyDamaged = function (state, payload) {
      if (baseEnemyDamaged) baseEnemyDamaged(state, payload);
      if (!payload || !payload.enemy || String(payload.enemy.cardId) !== '54074') return;
      if (Number(payload.amount) <= 0) return;
      var source = String(payload.source || '');
      if (/法术|遗物|spell|relic/i.test(source)) return;
      var inv = payload.inv || state.inv;
      eachHaunted(state, inv, locOf(state, payload.enemy.location));
      E.helpers.log(state, '尖啸女妖：非法术/遗物伤害后，结算所在地点闹鬼。');
    };

    var baseCardCost = sc.cardCostModifier;
    sc.cardCostModifier = function (state, inv, c, at) {
      var base = baseCardCost ? Number(baseCardCost(state, inv, c, at) || 0) : 0;
      return base + (inv && hasThreat(inv, '54064') ? (inv.threats || []).filter(function (t) { return String(t.cardId) === '54064'; }).length : 0);
    };

    var baseDifficulty = sc.testDifficultyModifier;
    sc.testDifficultyModifier = function (state, inv, stat, opts) {
      var base = baseDifficulty ? Number(baseDifficulty(state, inv, stat, opts) || 0) : 0;
      if (inv && inv.flags && inv.flags.rt54016DespoiledBoost && hasThreat(inv, '54063')) base += 1;
      return base;
    };

    var baseAfterCommit = sc.afterCommit;
    sc.afterCommit = function (state, inv, flow, entries, commit) {
      if (baseAfterCommit) baseAfterCommit(state, inv, flow, entries, commit);
      if (!inv || !entries || !entries.length || !hasThreat(inv, '54075')) return;
      var loc = locOf(state, inv.location);
      if (loc && typeof loc.haunted === 'function') {
        eachHaunted(state, inv, loc);
        E.helpers.log(state, '嗜血魂灵：投入卡牌前结算 ' + loc.name + ' 的闹鬼。');
      }
    };

    var baseTurnEnd = sc.hooks.playerTurnEnd;
    sc.hooks.playerTurnEnd = function (state, payload) {
      if (baseTurnEnd) baseTurnEnd(state, payload);
      var inv = payload && payload.inv;
      if (!inv) return;
      if (inv.flags) inv.flags.rt54016DespoiledBoost = false;
      if (hasThreat(inv, '54075')) {
        E.helpers.runTestThen(state, 'will', 3, state.rng || Math.random, { inv: inv }, function (ok) {
          if (ok) {
            removeThreat(inv, '54075');
            E.helpers.log(state, '嗜血魂灵：回合结束意志检定成功，弃掉。');
          }
        });
      }
    };

    sc.fidelity = 'manual';
    sc.how = '官方 1:1：设置沿用基础序章七张幽灵地点，另将幽灵酒窖 54028 入场并与维多利亚宴会厅连接；'
      + '遭遇组按卡面把 Inexorable Fate→Unspeakable Fate（54066×3/54067×3）、Realm of Death→Unstable Realm（54068×2/54069×2）、'
      + 'Trapped Spirits→Bloodthirsty Spirits（54074×2/54075×2）、Chilling Cold→Chilling Mists（54072×2/54073×2），'
      + '保留 Spectral Predators、The Watcher 与 At Death’s Doorstep 的七张地点；'
      + '54062–54075 全部逐条接入；看守人的攫噬攻击后不横置；54028 反应、闹鬼与全部新卡数值/检定/失败代价已实现。';
    sc.officialLocationCards = (sc.officialLocationCards || []).filter(function (l) { return String(l.id) !== '54028'; });
    sc.officialLocationCards.push({
      id: '54028', name: '酒窖', clues: 2, shroud: 5, traits: '幽灵', text: E.CARDS['54028'].text
    });
  })();

  /* 54017《重返巫异时刻》
   * 官方设置沿用 05050，但：移除 01150 静谧空地；从 9 张女巫作祟之林（05058–05064 + 54019/54020）
   * 中按人数随机选 5 张；54021–54023 与可选 01151–01155 放一边；场景 4 使用 05056 与 54018 两版，
   * 两张同时在场、文本同时生效。54019–54023 是本剧新增地点，不能按同名合并进基础树林。
   */
  (function install54017ReturnContent() {
    var sc = E.SCENARIOS.oa_54017;
    if (!sc) return;
    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.locationAbilities = Object.assign({}, sc.locationAbilities || {});
    sc.resolutions = Object.assign({}, sc.resolutions || {});

    var BASE_WOODS = ['05058', '05059', '05060', '05061', '05062', '05063', '05064'];
    var NEW_WOODS = ['54019', '54020'];
    var POOL = BASE_WOODS.concat(NEW_WOODS);
    var SET_ASIDE = ['54021', '54022', '54023', '01151', '01152', '01153', '01154', '01155'];
    var CIRCLE = '05055b';
    var ALL_NEW = ['54019', '54020', '54021', '54022', '54023'];

    function mix(list, rng) {
      var a = (list || []).slice();
      var r = typeof rng === 'function' ? rng : Math.random;
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(r() * (i + 1));
        var t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }
    function living(state) {
      return (state.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; });
    }
    function cardIdOf(loc) {
      return String((loc && (loc.returnToCardId || loc.cardId)) || '');
    }
    function isWitch(e) {
      return !!e && /女巫|Witch/i.test(String((e.traits || '') + ' ' + (e.name || '')));
    }
    function traitsOfCard(card) {
      if (!card) return '';
      var id = String(card.cardId || card.id || '');
      var fact = (E.SCENARIO_FACTS || {})[id] || {};
      var def = (E.CARDS || {})[id] || {};
      return String(card.traits || fact.traits || def.traits || '');
    }
    function isHex(card) {
      return !!card && /巫术|Hex/i.test(traitsOfCard(card));
    }
    function factOf(id) {
      return ((E.SCENARIO_FACTS || {})[id] || (E.CARDS || {})[id] || {});
    }
    function locText(id) { return factOf(id).text || ''; }
    function locName(id) { return factOf(id).name || id; }

    /* 1. 清理 mergeReturnLocations 因同名产生的畸形键，建立五张官方新地点。 */
    Object.keys(sc.locations || {}).forEach(function (id) {
      if (String(id).indexOf('oa_54017_rt_') === 0) delete sc.locations[id];
    });
    var pos = {
      '54019': [0.16, 0.50], '54020': [0.48, 0.18], '54021': [0.78, 0.46],
      '54022': [0.32, 0.78], '54023': [0.66, 0.80]
    };
    ALL_NEW.forEach(function (id) {
      var c = factOf(id);
      sc.locations[id] = {
        id: id, cardId: id, name: locName(id), englishName: c.englishName || '',
        text: locText(id), traits: c.traits || '树林',
        shroud: c.shroud != null ? c.shroud : 2,
        clues: c.clues != null ? c.clues : 1,
        victory: c.victory || 0,
        inPlay: false, revealed: false, links: [],
        x: pos[id][0], y: pos[id][1]
      };
    });
    sc.locations['54019'].returnToCardId = '54019';
    sc.locations['54020'].returnToCardId = '54020';
    sc.returnToReplacedLocations = [];
    sc.returnToAddedLocations = ALL_NEW;
    sc.returnToLocationCards = {};
    ALL_NEW.forEach(function (id) { sc.returnToLocationCards[id] = id; });
    sc.officialLocationCards = (sc.officialLocationCards || []).filter(function (l) {
      return ALL_NEW.indexOf(String(l && l.id)) < 0;
    });    ALL_NEW.forEach(function (id) {
      var c = factOf(id);
      sc.officialLocationCards.push({
        id: id, name: c.name, clues: c.clues, shroud: c.shroud,
        traits: c.traits, text: c.text, victory: c.victory || 0
      });
    });

    /* 2. 设置：移除静谧空地，9 选 5，两版阿卡姆密林放一边。 */
    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      var rng = (payload && payload.rng) || state.rng || Math.random;
      var n = (state.players || []).length || 1;
      var counts = n >= 4 ? [2, 1, 1, 1] : (n === 3 ? [2, 2, 1] : (n === 2 ? [3, 2] : [5]));
      POOL.concat(SET_ASIDE, ['01150']).forEach(function (id) {
        var loc = state.locations && state.locations[id];
        if (!loc) return;
        loc.inPlay = false; loc.revealed = false; loc.frontOf = null;
        loc.links = []; loc.usedBy = null;
      });
      var pool = mix(POOL, rng);
      var fronts = [];
      var idx = 0;
      counts.forEach(function (count, pi) {
        for (var k = 0; k < count; k++) {
          var id = pool[idx++];
          if (!id) continue;
          var loc = state.locations[id];
          loc.inPlay = true; loc.frontOf = pi; loc.revealed = false;
          fronts[pi] = fronts[pi] || [];
          fronts[pi].push(id);
        }
      });
      Object.keys(fronts).forEach(function (pi) {
        var ids = fronts[pi] || [];
        ids.forEach(function (id) {
          state.locations[id].links = ids.filter(function (x) { return x !== id; });
        });
        if (ids.length) {
          var owner = (state.players || [])[Number(pi)];
          if (owner) owner.location = ids[Math.floor(rng() * ids.length)];
        }
      });
      var inPlay = [];
      POOL.forEach(function (id) {
        if (state.locations[id] && state.locations[id].inPlay) inPlay.push(id);
      });
      inPlay.forEach(function (id) {
        var loc = state.locations[id];
        loc.links = (loc.links || []).filter(function (x) { return x !== CIRCLE; }).concat(CIRCLE);
      });
      if (state.locations[CIRCLE]) {
        state.locations[CIRCLE].inPlay = false;
        state.locations[CIRCLE].revealed = false;
        state.locations[CIRCLE].links = inPlay.slice();
      }
      state.flags.tcuSeparated = true;
      state.flags.rt54017QuietGladeRemoved = true;
      state.flags.rt54017SetupDone = true;
      E.helpers.log(state, '54017 设置：01150 静谧空地移出游戏；从 9 张女巫作祟之林随机放置 5 张；54021–54023 放在一边。');
    };

    /* 3. 第一幕背面：每人进入 54021–54023 / 01151–01155 中的一张阿卡姆密林。 */
    var woodsDone = sc.hooks.actAdvanced;
    sc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.from !== 1) {
        if (woodsDone) woodsDone(state, payload);
        return;
      }
      var rng = state.rng || Math.random;
      (state.players || []).forEach(function (p, i) {
        if (!p || p.defeated || p.resigned) return;
        var options = SET_ASIDE.filter(function (id) {
          return state.locations[id] && !state.locations[id].usedBy;
        });
        var pick = options[Math.floor(rng() * options.length)] || options[0];
        if (!pick) return;
        var loc = state.locations[pick];
        loc.inPlay = true; loc.revealed = true; loc.frontOf = i; loc.usedBy = p.id;
        var ownFront = POOL.filter(function (id) {
          return state.locations[id] && state.locations[id].inPlay !== false
            && Number(state.locations[id].frontOf) === i;
        });
        loc.links = ownFront.slice();
        ownFront.forEach(function (id) {
          state.locations[id].links = (state.locations[id].links || []).filter(function (x) { return x !== pick; }).concat(pick);
        });
        p.location = pick;
      });
      var waiting = (state.players || []).slice();
      var nextSpawn = function () {
        var p = waiting.shift();
        if (!p) return;
        if (p.defeated || p.resigned || !p.location) { nextSpawn(); return; }
        var e = E.helpers.spawnEnemy(state, 'e01180', p.location);
        if (e && (state.players || []).length === 4 && p === state.players[0]) {
          e.name = '坚韧的黑山羊幼崽';
          e.fight = 4; e.evade = 2; e.health = 5; e.damage = 2; e.horror = 2;
        }
        E.helpers.runTestThen(state, 'will', 3, state.rng, { inv: p }, function (ok) {
          if (ok && e) { e.exhausted = true; e.engaged = false; e.engagedWith = []; }
          nextSpawn();
        });
      };
      nextSpawn();
      state.flags.tcuSeparated = true;
      state.act.clues = 0;
      E.helpers.log(state, '第一幕背面：每人进入一张阿卡姆密林，黑山羊眷族出现。');
    };

    /* 4. 场景 4：05056 与 54018 同时生效。 */
    var act4 = sc.act && sc.act[3];
    if (act4) {
      act4.cardId = '05056';
      act4.clues = 0;
      act4.label = '场景 4 · 未毁之环（05056 + 54018 两版同场）';
      act4.text = (factOf('05056').text || '')
        + '\n\n【54018 未毁之环】' + (factOf('54018').text || '');
      act4.resolutionByFlag = Object.assign({}, act4.resolutionByFlag || {}, { rt54017CircleForged: 'R5' });
    }
    sc._actSpec = (sc._actSpec || (sc.act || []).slice()).slice();
    sc._actSpec.push({
      id: '54018', cardId: '54018', stage: 4, clues: 2,
      label: '场景 4 · 未毁之环（54018）',
      text: factOf('54018').text || ''
    });
    sc.resolutions.R5 = {
      label: 'R5 · 未毁之环', result: 'win', xp: 3,
      text: '你们看着安妮特重新聚集她的女巫同伴。她们一起完成咒语最后的仪式，冰冷的风变成暴风雪，吟唱响彻整片森林。'
        + '仪式完成后，一阵黑风熄灭了圆环中央的篝火；树线后的影子扭动着涌入空地，拖住每个女巫的斗篷，把她们一个个拉进黑暗——只留下一个。'
        + '红发女巫艾琳站在原地，凝视你们的眼睛，仿佛在判断你们的意图：“如果你们说的是真的，就到我们祖先埋葬的地方来见我。我们可以在那里谈谈。”随后她也消失了。\n\n'
        + '在战役日志中记录：女巫施放了咒语；艾琳想见调查员。'
        + '在“发现的纪念物”中记录：迷魂长笛、奇异咒文。每位调查员获得 3 点额外经验。'
        + '每位调查员再获得等于胜利区每张卡牌胜利 X 值的经验。',
      flags: {
        tcuCircleForged: true, tcuSpellCast: true,
        tcuErynnWantsMeeting: true,
        tcuMementoFlute: true, tcuMementoStrangeIncantation: true
      }
    };

    /* 5. 54018 目标：女巫圆环需 >1/人 个横置女巫；圆环调查员共同花 2 线索推进。 */
    sc.canAdvanceAct = function (state, def) {
      if (!state.act || Number(state.act.stage) !== 4) return null;
      if (state.flags.tcuAnetteDefeated || state.flags.tcuCircleBroken || state.flags.rt54017CircleForged) return null;
      var n = (state.players || []).length || 1;
      var need = n + 1;
      var witches = (state.enemies || []).filter(function (e) {
        return e && e.health > 0 && String(e.location) === CIRCLE && e.exhausted && isWitch(e);
      }).length;
      if (witches < need) {
        return '需要女巫圆环上超过每名调查员 1 个（至少 ' + need + ' 个）被横置的女巫敌人';
      }
      var payers = living(state).filter(function (p) { return String(p.location) === CIRCLE; });
      var available = payers.reduce(function (sum, p) { return sum + (Number(p.clues) || 0); }, 0);
      if (available < 2) return '女巫圆环的调查员需要共同花费 2 个线索';
      var due = 2;
      payers.forEach(function (p) {
        if (!due) return;
        var take = Math.min(due, Number(p.clues) || 0);
        p.clues -= take; due -= take;
      });
      state.flags.rt54017CircleForged = true;
      E.helpers.log(state, '未毁之环：圆环调查员共同花费 2 个线索，女巫同意让仪式继续。');
      return null;
    };

    /* 6. 54019 女巫树：团队每轮一次，受 1 直接伤害/恐惧，治愈另一片树林的调查员。 */
    sc.locationAbilities['54019'] = {
      label: '女巫树：受 1 直接伤害和 1 直接恐惧，治愈另一片女巫作祟之林的一位调查员（团队每轮一次）',
      cost: 0, oncePerRound: 'rt54017WitchTree',
      can: function (state, inv, loc) {
        var others = living(state).filter(function (p) {
          if (p === inv || String(p.location) === String(inv.location)) return false;
          var l = state.locations[p.location];
          return l && l.inPlay !== false && /女巫作祟之林/.test(String(l.name || ''));
        });
        return others.length ? null : '另一片女巫作祟之林没有可治疗的调查员';
      },
      use: function (state, inv) {
        E.helpers.takeDamage(state, inv, 1, { direct: true });
        E.helpers.takeHorror(state, inv, 1, { direct: true });
        if (inv.defeated) return { text: '女巫树的代价击败了你。' };
        var others = living(state).filter(function (p) {
          if (p === inv || String(p.location) === String(inv.location)) return false;
          var l = state.locations[p.location];
          return l && l.inPlay !== false && /女巫作祟之林/.test(String(l.name || ''));
        });
        var options = others.map(function (p) {
          return { key: String(p.id), label: (p.name || '调查员') + ' @ ' + ((state.locations[p.location] || {}).name || p.location) };
        });
        state.pendingChoice = {
          id: 'rt54017WitchTreeTarget', inv: inv.id, invName: inv.name,
          title: '女巫树', text: '选择另一片女巫作祟之林的一位调查员，治愈其 1 点伤害和 1 点恐惧。',
          data: {}, options: options
        };
        return { text: '女巫树的汁液灼伤了你，也把治愈送给另一片树林。' };
      }
    };

    var baseChoice = sc.hooks.choiceResolved;
    sc.hooks.choiceResolved = function (state, payload) {
      if (baseChoice) baseChoice(state, payload);
      if (!payload || payload.id !== 'rt54017WitchTreeTarget') return;
      var inv = payload.inv && typeof payload.inv === 'object' ? payload.inv : (state.players || []).find(function (p) { return String(p.id) === String(payload.inv); });
      var target = (state.players || []).find(function (p) { return String(p.id) === String(payload.choice); });
      if (!target) return;
      E.healInvestigator(state, target, 'damage', 1);
      E.healInvestigator(state, target, 'horror', 1);
      E.helpers.log(state, (inv ? inv.name : '调查员') + ' 通过女巫树治愈了 ' + (target.name || '调查员') + '。');
    };

    /* 7. 54020 最后线索：抽遭遇弃牌堆顶的巫术诡计；没有则从牌库顶弃到巫术。 */
    function drawHex(state, inv) {
      var discard = state.encounter.discard || [];
      var idx = -1;
      for (var i = discard.length - 1; i >= 0; i--) {
        if (isHex(discard[i])) { idx = i; break; }
      }
      var card = null;
      if (idx >= 0) card = discard.splice(idx, 1)[0];
      if (!card) {
        while ((state.encounter.deck || []).length) {
          var c = state.encounter.deck.pop();
          state.encounter.discard.push(c);
          if (isHex(c)) { card = c; break; }
        }
      }
      if (!card) {
        E.helpers.log(state, '女巫作祟之林：遭遇牌库与弃牌堆都没有巫术诡计。');
        if ((state.encounter.deck || []).length === 0) encounterEmpty(state);
        return;
      }
      if (state.encounter.discard.indexOf(card) < 0) state.encounter.discard.push(card);
      E.helpers.log(state, '女巫作祟之林：抽出巫术诡计 ' + (card.name || card.id) + '。');
      E.helpers.resolveEncounterCard(state, card, state.rng || Math.random, inv);
    }
    var baseClueGained = sc.hooks.clueGained;
    sc.hooks.clueGained = function (state, payload) {
      if (baseClueGained) baseClueGained(state, payload);
      var loc = payload && payload.location;
      if (!loc || cardIdOf(loc) !== '54020' || (Number(loc.clues) || 0) > 0) return;
      drawHex(state, (payload && payload.inv) || state.inv);
    };

    /* 8. 54021：引擎的地点点数 groupAttackTrait 会在标准“敌人攻击”步骤让本地重整女巫
     * 依次攻击在场每位调查员，并在攻击后不横置；这里只声明地点属性，不再另起提前群攻。 */
    sc.locations['54021'].groupAttackTrait = '女巫';

    /* 9. 54022：抽到的遭遇获得险境；不可取消由引擎 cardId 54022 判定。 */
    var baseDrawn = sc.hooks.encounterDrawn;
    sc.hooks.encounterDrawn = function (state, payload) {
      if (baseDrawn) baseDrawn(state, payload);
      var inv = payload && payload.inv;
      var loc = inv && state.locations && state.locations[inv.location];
      if (loc && cardIdOf(loc) === '54022' && payload && payload.card) {
        payload.card.peril = true;
        E.helpers.log(state, '阿卡姆密林：' + (payload.card.name || payload.card.id) + ' 获得险境。');
      }
      if (state.encounter && (state.encounter.deck || []).length === 0) encounterEmpty(state);
    };

    /* 10. 54023：成功调查按超过难度弃遭遇牌库顶；遭遇牌库耗尽时本地每人 2 伤害。 */
    function encounterEmpty(state) {
      var loc = state.locations && state.locations['54023'];
      if (!loc || loc.inPlay === false) return;
      living(state).filter(function (p) { return String(p.location) === '54023'; }).forEach(function (p) {
        E.helpers.takeDamage(state, p, 2);
      });
      E.helpers.log(state, '阿卡姆密林：遭遇牌库耗尽，本地点的调查员各受 2 点伤害。');
    }
    var baseAfterInvestigate = sc.hooks.afterInvestigate;
    sc.hooks.afterInvestigate = function (state, payload) {
      if (baseAfterInvestigate) baseAfterInvestigate(state, payload);
      if (!payload || !payload.success) return;
      var loc = payload.location || (payload.inv && state.locations[payload.inv.location]);
      if (!loc || cardIdOf(loc) !== '54023') return;
      var margin = Number(state.flags.lastTestMargin) || 0;
      for (var i = 0; i < margin; i++) {
        if (!(state.encounter.deck || []).length) break;
        state.encounter.discard.push(state.encounter.deck.pop());
      }
      E.helpers.log(state, '阿卡姆密林：成功调查超过难度 ' + margin + ' 点，弃掉遭遇牌库顶 ' + margin + ' 张。');
      if ((state.encounter.deck || []).length === 0) encounterEmpty(state);
    };

    sc.setup = [
      { op: 'inPlay', cards: ['01150'], value: false },
      { op: 'inPlay', cards: SET_ASIDE, value: false }
    ];
    sc.rt54017Pool = { woods: POOL.slice(), setAside: SET_ASIDE.slice() };
    ALL_NEW.forEach(function (id) {
      if (sc.locations[id]) sc.locations[id].links = [CIRCLE];
    });
    (sc.encounters || []).forEach(function (e) {
      if (!e) return;
      if (String(e.id || e.cardId || '') === '05089') e.surge = true;
      if (String(e.id || e.cardId || '') === '05098') e.surgeIf = '已有同名诅咒在威胁区';
    });
    sc.encounterSurge = function (state, inv, card) {
      return !!(card && String(card.cardId || card.id || '') === '05089');
    };
    sc.fidelity = 'manual';
    sc.how = '官方 1:1：设置沿用 05050，移除 01150 静谧空地；从 05058–05064 与 54019/54020 共 9 张中按人数随机放置 5 张；'
      + '54021–54023 与可选择加入的 01151–01155 放一边；第一幕背面从这批阿卡姆密林中为每人选 1 张并生成黑山羊眷族；'
      + '场景 4 同时使用 05056 与 54018，54018 目标为圆环上超过每名调查员 1 个横置女巫、圆环调查员共同花 2 线索，新增 R5；'
      + '54019 女巫树、54020 最后线索抽巫术、54021 女巫群攻不横置、54022 险境与不可取消、54023 弃遭遇牌与耗尽伤害均已逐条接入。';
  })();

  E.returnToBaseMap = RETURN_TO_BASE;

  /* 54024《重返死亡门前》
   * 设置：入口大厅放参议员（1/人线索），酒窖正面入场并与维多利亚式宴会厅连接，幽灵酒窖放一边；
   * 惘界（54068×2 / 54069×2）替换冥界（05103–05106）；场景 1b 翻面时酒窖翻成幽灵面。
   * 参议员谈判、德米特里生成与躲避反应、酒窖取线索、幽灵酒窖反应与闹鬼全部手工接入。
   */
  (function install54024ReturnContent() {
    var sc = E.SCENARIOS.oa_54024;
    var base = E.SCENARIOS.oa_05065;
    if (!sc || !base) return;
    var H = E.helpers;
    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.locationAbilities = Object.assign({}, sc.locationAbilities || {});

    function living(state) {
      return (state.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; });
    }
    function factOf(id) {
      return ((E.SCENARIO_FACTS || {})[id] || (E.CARDS || {})[id] || {});
    }
    function traitsOf(card) {
      var id = String((card && (card.cardId || card.id)) || '');
      return String((card && card.traits) || factOf(id).traits || '');
    }
    function silverEnemies(state) {
      return (state.enemies || []).filter(function (e) {
        return e && e.health > 0 && /银暮秘社|Silver Twilight/.test(String(e.traits || ''));
      });
    }
    function unlink(state, id, other) {
      var l = state.locations[id];
      if (l) l.links = (l.links || []).filter(function (x) { return String(x) !== String(other); });
    }
    function linkBoth(state, a, b) {
      var la = state.locations[a], lb = state.locations[b];
      if (!la || !lb) return;
      la.links = la.links || []; lb.links = lb.links || [];
      if (la.links.indexOf(b) < 0) la.links.push(b);
      if (lb.links.indexOf(a) < 0) lb.links.push(a);
    }
    function nearestSilver(state, from) {
      var byId = {}, seen = {}, q = [from], d = 0;
      byId[from] = 0;
      while (q.length) {
        var cur = q.shift();
        var l = state.locations[cur];
        (l && l.links || []).forEach(function (to) {
          if (!state.locations[to] || state.locations[to].inPlay === false || seen[to]) return;
          seen[to] = true; byId[to] = (byId[cur] || 0) + 1; q.push(to);
        });
        if (l) seen[cur] = true;
      }
      var best = null, bestD = -1;
      Object.keys(byId).forEach(function (id) {
        var l = state.locations[id];
        if (!l || l.inPlay === false) return;
        if ((state.enemies || []).some(function (e) { return e.health > 0 && e.location === id && /银暮秘社/.test(String(e.traits || '')); })) return;
        if (id === from) return;
        if (byId[id] > bestD) { bestD = byId[id]; best = id; }
      });
      return best || from;
    }

    /* 清理自动合并产生的双重前缀键，只保留官方 54027/54028。 */
    Object.keys(sc.locations || {}).forEach(function (id) {
      if (String(id).indexOf('oa_54024_rt_') === 0) delete sc.locations[id];
    });
    var f27 = factOf('54027'), f28 = factOf('54028');
    sc.locations['54027'] = {
      id: '54027', cardId: '54027', returnToCardId: '54027',
      name: f27.name || '酒窖', englishName: f27.englishName || 'Wine Cellar',
      text: f27.text || '', shroud: Number(f27.shroud) || 5, clues: Number(f27.clues) || 1,
      traits: f27.traits || '', inPlay: true, revealed: true, links: ['05072'], x: 64, y: 78
    };
    sc.locations['54028'] = {
      id: '54028', cardId: '54028', returnToCardId: '54028',
      name: f28.name || '酒窖', englishName: f28.englishName || 'Wine Cellar',
      text: f28.text || '', shroud: Number(f28.shroud) || 5, clues: Number(f28.clues) || 2,
      traits: f28.traits || '幽灵', inPlay: false, revealed: false, links: ['05079'], x: 64, y: 78
    };
    sc.returnToAddedLocations = ['54027', '54028'];
    sc.returnToLocationCards = { '54027': '54027', '54028': '54028' };

    /* 官方敌人。 */
    E.ENEMIES['e54025'] = {
      id: 'e54025', key: 'e54025', cardId: '54025', type: 'enemy',
      name: factOf('54025').name || '纳撒尼尔·罗兹参议员',
      englishName: factOf('54025').englishName || 'Senator Nathaniel Rhodes',
      traits: factOf('54025').traits || '类人. 异教徒. 银暮秘社',
      fight: 1, evade: 1, health: 2, damage: 0, horror: 1, aloof: true, unique: true
    };
    E.ENEMIES['e54026'] = {
      id: 'e54026', key: 'e54026', cardId: '54026', type: 'enemy',
      name: factOf('54026').name || '德米特里·康斯坦丁诺夫',
      englishName: factOf('54026').englishName || 'Dmitri Konstantinov',
      traits: factOf('54026').traits || '类人. 异教徒. 银暮秘社',
      fight: 4, evade: 2, health: 3, damage: 1, horror: 0, unique: true
    };

    /* 以基础 05065 为底重建遭遇牌：移除冥界 05103–05106，加入惘界 54068×2 / 54069×2 与德米特里。 */
    var oldRealm = ['05103', '05104', '05105', '05106'];
    var seenEnc = {};
    sc.encounters = (base.encounters || []).filter(function (e) {
      var id = String(e.id || e.cardId || '');
      if (oldRealm.indexOf(id) >= 0 || seenEnc[id]) return false;
      seenEnc[id] = true;
      return true;
    }).map(function (e) { return Object.assign({}, e); });
    sc.encounters.push(
      { id: '54026', key: 'e54026', type: 'enemy', quantity: 1 }
    );

    /* 参议员：谈判；线索/毁灭翻面；德米特里：生成与躲避反应。 */
    function installSenator(e) {
      if (!e) return;
      e.clues = Math.max(0, Number(e.clues) || 0);
      e.doom = Math.max(0, Number(e.doom) || 0);
      e.aloof = true;
      e.actionAbility = {
        type: 'senatorParley', label: '谈判参议员（意志 2）', cost: 1,
        custom: function (state, inv, enemy, action, rng) {
          return H.runTestThen(state, 'will', 2, rng || Math.random, { inv: inv }, function (ok) {
            if (!ok) {
              if ((Number(enemy.clues) || 0) > 0) {
                enemy.clues -= 1; enemy.doom = (Number(enemy.doom) || 0) + 1;
                H.log(state, '谈判失败：参议员把 1 个线索翻成毁灭。');
              } else {
                H.log(state, '谈判失败：参议员没有线索可翻。');
              }
              return { ok: true, state: state };
            }
            var options = [];
            if ((Number(enemy.clues) || 0) > 0) options.push({ key: 'clue', label: '控制其 1 个线索' });
            if ((Number(enemy.doom) || 0) > 0) options.push({ key: 'doom', label: '将 1 个毁灭翻至线索面' });
            if (!options.length) {
              H.log(state, '谈判成功：参议员身上没有线索或毁灭。');
              return { ok: true, state: state };
            }
            if (options.length === 1) {
              if (options[0].key === 'clue') { enemy.clues -= 1; inv.clues = (Number(inv.clues) || 0) + 1; }
              else { enemy.doom -= 1; enemy.clues = (Number(enemy.clues) || 0) + 1; }
              return { ok: true, state: state };
            }
            state.pendingChoice = {
              id: 'rt54024Senator', inv: inv.id, invName: inv.name, enemyId: enemy.id,
              title: '参议员谈判成功', text: '控制其 1 个线索，或将其 1 个毁灭翻至线索面。',
              options: options
            };
            return { ok: true, state: state };
          });
        }
      };
    }

    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      var l27 = state.locations['54027'], l28 = state.locations['54028'];
      if (l27) {
        l27.inPlay = true; l27.revealed = true; l27.links = []; l27.clues = 1;
      }
      if (l28) {
        l28.inPlay = false; l28.revealed = false; l28.links = []; l28.clues = 2;
        l28.haunted = function (st, inv) {
          var tw = silverEnemies(st);
          if (tw.length) {
            st.pendingChoice = {
              id: 'rt54024WineCellarHaunted', inv: inv.id, invName: inv.name,
              title: '酒窖：闹鬼', text: '你必须在场上一个银暮秘社敌人上放置 1 个毁灭，或受到 1 点直接恐惧。',
              options: [{ key: 'doom', label: '在银暮秘社敌人上放置 1 个毁灭' }, { key: 'horror', label: '受到 1 点直接恐惧' }]
            };
          } else {
            H.takeHorror(st, inv, 1);
            H.log(st, '酒窖闹鬼：场上没有银暮秘社敌人，' + inv.name + ' 受到 1 点直接恐惧。');
          }
        };
      }
      ['05071', '05072'].forEach(function (id) {
        if (state.locations[id]) state.locations[id].links = (state.locations[id].links || []).filter(function (x) { return String(x) !== '54027' && String(x) !== '54028'; });
      });
      if (l27 && state.locations['05072']) linkBoth(state, l27.id, '05072');
      if (state.locations['05071']) unlink(state, '05071', l27 && l27.id);
      var senator = H.spawnEnemy(state, 'e54025', '05071');
      if (senator) {
        senator.clues = Math.max(1, living(state).length);
        senator.doom = 0;
        installSenator(senator);
        H.log(state, '参议员纳撒尼尔·罗兹在入口大厅入场，带有 ' + senator.clues + ' 个线索。');
      }
      if (state.flags) state.flags.rt54024UnstableRealm = false;
      if (state.flags) state.flags.rt54024UnstableSetAside = true;
      H.log(state, '惘界遭遇组（54068×2 / 54069×2）放在一边，将在场景 1b 洗入遭遇牌库。');
    };

    sc.enemySpawnLocation = function (state, enemyDef, locId) {
      if (String(enemyDef && (enemyDef.cardId || enemyDef.id)) !== '54026') return null;
      var from = (state.inv && state.inv.location) || (state.players[0] && state.players[0].location) || '05071';
      return nearestSilver(state, from);
    };

    var baseSpawned = sc.hooks.enemySpawned;
    sc.hooks.enemySpawned = function (state, payload) {
      if (baseSpawned) baseSpawned(state, payload);
      var e = payload && payload.enemy;
      if (!e) return;
      if (String(e.cardId || '') === '54025') installSenator(e);
      if (String(e.cardId || '') === '54026') {
        e.doom = 2;
        H.log(state, '德米特里·康斯坦丁诺夫入场，放置 2 个毁灭。');
      }
    };

    var baseEvaded = sc.hooks.enemyEvaded;
    sc.hooks.enemyEvaded = function (state, payload) {
      if (baseEvaded) baseEvaded(state, payload);
      var e = payload && payload.enemy;
      if (!e || String(e.cardId || '') !== '54026') return;
      var by = Math.max(0, Number(state.lastTest && state.lastTest.by) || 0);
      var n = Math.min(Number(e.doom) || 0, Math.floor(by / 2));
      if (n > 0) {
        e.doom -= n;
        H.log(state, '德米特里被躲避：成功超过 ' + by + ' 点，移除 ' + n + ' 个毁灭。');
      }
    };

    /* 冥界被惘界替换后，54068 的离开地点与轮末无人弃掉两项强制仍须在本场生效。 */
    function resolveHaunted(state, inv, loc) {
      if (loc && typeof loc.haunted === 'function') loc.haunted(state, inv);
    }
    var baseLeave = sc.hooks.leaveLocation;
    sc.hooks.leaveLocation = function (state, payload) {
      if (baseLeave) baseLeave(state, payload);
      if (!payload || !payload.from || !payload.inv) return;
      var from = payload.from;
      if ((from.attachments || []).some(function (a) { return a && a.cardId === '54068'; })) {
        resolveHaunted(state, payload.inv, from);
        H.log(state, '不稳定能量：离开 ' + from.name + '，结算该地点的闹鬼。');
      }
    };
    var baseRoundEnd = sc.hooks.roundEnd;
    sc.hooks.roundEnd = function (state, payload) {
      if (baseRoundEnd) baseRoundEnd(state, payload);
      Object.keys(state.locations || {}).forEach(function (id) {
        var loc = state.locations[id];
        if (!loc || loc.inPlay === false || !loc.attachments) return;
        var unstable = loc.attachments.filter(function (a) { return a && a.cardId === '54068'; });
        if (unstable.length && !living(state).some(function (p) { return p.location === id; })) {
          loc.attachments = loc.attachments.filter(function (a) { return !a || a.cardId !== '54068'; });
          H.log(state, '不稳定能量：' + loc.name + ' 无人，弃掉。');
        }
      });
    };

    var baseChoice = sc.hooks.choiceResolved;
    sc.hooks.choiceResolved = function (state, payload) {
      if (baseChoice) baseChoice(state, payload);
      if (!payload) return;
      var inv = (state.players || []).find(function (p) { return p.id === payload.invId; }) || state.inv;
      if (payload.id === 'rt54024Senator') {
        var e = (state.enemies || []).find(function (x) { return x.id === payload.enemyId && x.health > 0; });
        if (!e || !inv) return;
        if (payload.choice === 'clue' && (Number(e.clues) || 0) > 0) {
          e.clues -= 1; inv.clues = (Number(inv.clues) || 0) + 1;
          H.log(state, '参议员谈判：控制 1 个线索。');
        } else if (payload.choice === 'doom' && (Number(e.doom) || 0) > 0) {
          e.doom -= 1; e.clues = (Number(e.clues) || 0) + 1;
          H.log(state, '参议员谈判：将 1 个毁灭翻至线索面。');
        }
      }
      if (payload.id === 'rt54024WineCellarHaunted') {
        if (payload.choice === 'doom') {
          var tw = silverEnemies(state)[0];
          if (tw) {
            tw.doom = (Number(tw.doom) || 0) + 1;
            H.log(state, '酒窖闹鬼：在 ' + tw.name + ' 上放置 1 个毁灭。');
          } else H.takeHorror(state, inv, 1);
        } else H.takeHorror(state, inv, 1);
      }
      if (payload.id === 'rt54024WineCellarReaction') {
        if (payload.choice === 'clue') {
          H.gainClues(state, inv, 1, state.locations['54028']);
          H.log(state, '酒窖：额外发现 1 个线索。');
        } else if (payload.choice === 'doom') {
          var tw2 = silverEnemies(state).filter(function (x) { return (Number(x.doom) || 0) > 0; })[0];
          if (tw2) {
            tw2.doom -= 1;
            H.log(state, '酒窖：从 ' + tw2.name + ' 上移除 1 个毁灭。');
          }
        }
      }
    };

    /* 酒窖 54027：从遭遇牌库顶弃到怪物敌人，放在一边，获得 2 线索。 */
    sc.locationAbilities['54027'] = [{
      label: '酒窖：弃遭遇至怪物敌人，放到场外并取 2 线索（团队每场一次）', cost: 1,
      can: function (state) { return state.flags.rt54027Used ? '本能力已经使用过' : null; },
      use: function (state, inv) {
        if (state.flags.rt54027Used) return { ok: false, msg: '本能力已经使用过' };
        state.flags.rt54027Used = true;
        var found = null;
        while ((state.encounter.deck || []).length) {
          var c = state.encounter.deck.shift();
          var id = String((c && (c.cardId || c.id)) || '');
          var f = factOf(id);
          if (String(c && c.type || f.type) === 'enemy' && /怪物|Monster/.test(traitsOf(c))) {
            found = c;
            state.encounterSetAside = state.encounterSetAside || [];
            state.encounterSetAside.push(c);
            break;
          }
          state.encounter.discard.push(c);
        }
        if (found) {
          inv.clues = (Number(inv.clues) || 0) + 2;
          H.log(state, '酒窖：弃到怪物敌人 ' + (found.name || found.id) + '，放在一边，获得 2 个线索。');
        } else {
          H.log(state, '酒窖：遭遇牌库耗尽也没有怪物敌人，未获得线索。');
        }
        return { text: found ? '怪物敌人放到场外，获得 2 线索' : '没有找到怪物敌人' };
      }
    }];

    /* 幽灵酒窖 54028：成功调查反应 + 闹鬼。 */
    sc.locations['54028'].afterInvestigate = function (state, inv) {
      var options = [{ key: 'clue', label: '额外发现 1 个线索' }];
      if (silverEnemies(state).some(function (e) { return (Number(e.doom) || 0) > 0; })) {
        options.push({ key: 'doom', label: '从银暮秘社敌人上移除 1 个毁灭' });
      }
      options.push({ key: 'skip', label: '不触发（这是可选反应）' });
      state.pendingChoice = {
        id: 'rt54024WineCellarReaction', inv: inv.id, invName: inv.name,
        title: '酒窖：成功调查反应', text: '你可以额外发现 1 个线索，或从一个银暮秘社敌人上移除 1 个毁灭。',
        options: options
      };
    };

    var baseInvestigate = sc.hooks.afterInvestigate;
    sc.hooks.afterInvestigate = function (state, payload) {
      if (baseInvestigate) baseInvestigate(state, payload);
      if (!payload || !payload.success) return;
      var loc = payload.location;
      if (loc && String(loc.id) === '54028' && String(loc.cardId || '') === '54028') {
        sc.locations['54028'].afterInvestigate(state, payload.inv || state.inv);
      }
    };

    var baseLocFor = sc.locationAbilitiesFor;
    sc.locationAbilitiesFor = function (state, loc, inv) {
      var list = baseLocFor ? baseLocFor(state, loc, inv) : [];
      if (loc && String(loc.id) === '54027') list = list.concat(sc.locationAbilities['54027']);
      return list;
    };

    /* 1b：冥界整套被惘界替换，酒窖翻成幽灵面。 */
    var baseAgenda = sc.hooks.agendaAdvanced;
    sc.hooks.agendaAdvanced = function (state, payload) {
      if (baseAgenda) baseAgenda(state, payload);
      if (!payload || payload.from !== 1) return;
      var deck = state.encounter && state.encounter.deck || [];
      var discard = state.encounter && state.encounter.discard || [];
      function isOld(c) { return oldRealm.indexOf(String(c && (c.cardId || c.id) || '')) >= 0; }
      state.encounter.deck = deck.filter(function (c) { return !isOld(c); });
      state.encounter.discard = discard.filter(function (c) { return !isOld(c); });
      for (var i = 0; i < 2; i++) {
        state.encounter.deck.push({ id: '54068', effect: 'rt54016UnstableEnergies', name: '不稳定能量' });
        state.encounter.deck.push({ id: '54069', effect: 'rt54016FromTheOtherSide', name: '来自彼端' });
      }
      for (var j = (state.encounter.deck.length - 1); j > 0; j--) {
        var k = Math.floor(Math.random() * (j + 1)), t = state.encounter.deck[j];
        state.encounter.deck[j] = state.encounter.deck[k]; state.encounter.deck[k] = t;
      }
      state.enemies = (state.enemies || []).filter(function (e) { return !(e && String(e.cardId || '') === '05103'); });
      var l27 = state.locations['54027'], l28 = state.locations['54028'];
      if (l27 && l28) {
        l28.inPlay = true; l28.revealed = false; l28.clues = Number(l27.clues) || 0;
        l28.links = l28.links || [];
        l27.inPlay = false;
        unlink(state, '05072', '54027'); unlink(state, '05072', '54028');
        linkBoth(state, '54028', '05079');
        if (typeof sc.locations['54028'].haunted === 'function') l28.haunted = sc.locations['54028'].haunted;
        H.log(state, '庄园翻面：酒窖 54027 翻成幽灵酒窖 54028，并与幽灵维多利亚宴会厅连接。');
      }
      state.flags.rt54024UnstableRealm = true;
    };

    sc.fidelity = 'manual';
    sc.how = '官方 1:1：沿用 05065 设置，入口大厅放参议员（1/人线索），酒窖 54027 入场并与维多利亚式宴会厅连接，幽灵酒窖 54028 放一边；'
      + '惘界 54068×2/54069×2 替换冥界 05103–05106，场景 1b 改为洗入惘界；翻面时酒窖翻成幽灵面；'
      + '参议员谈判、德米特里最远生成与躲避减毁灭、酒窖弃到怪物取 2 线索、幽灵酒窖反应与闹鬼均已手工接入。';
  })();

  /* 54029《重返隐秘之名》
   * 官方例外：4 张新版未知地点加入原版 7 张；巫宅遗址放一边，随机从游戏中移除 4 张未知地点，
   * 然后按常规设置组成 7 张未知地点牌库。新版地点 54030–54033 的被动/行动/闹鬼逐张接入。
   */
  (function install54029ReturnContent() {
    var sc = E.SCENARIOS.oa_54029;
    var base = E.SCENARIOS.oa_05120;
    if (!sc || !base) return;
    var H = E.helpers;
    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.locationAbilities = Object.assign({}, sc.locationAbilities || {});

    function factOf(id) { return ((E.SCENARIO_FACTS || {})[id] || (E.CARDS || {})[id] || {}); }
    function living(state) { return (state.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; }); }
    function mix(list, rng) {
      var a = (list || []).slice();
      var r = typeof rng === 'function' ? rng : Math.random;
      for (var i = a.length - 1; i > 0; i--) {
        var k = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[k]; a[k] = t;
      }
      return a;
    }
    var BASE_UNKNOWN = ['05134', '05135', '05136', '05137', '05138', '05139', '05140'];
    var NEW_UNKNOWN = ['54030', '54031', '54032', '54033'];
    var RUINS = '05137';

    Object.keys(sc.locations || {}).forEach(function (id) {
      if (String(id).indexOf('oa_54029_rt_') === 0) delete sc.locations[id];
    });
    var defs = {
      '54030': { x: 30, y: 40, links: ['05133'] },
      '54031': { x: 70, y: 40, links: ['05133'] },
      '54032': { x: 30, y: 70, links: ['05133'] },
      '54033': { x: 70, y: 70, links: ['05133'] }
    };
    NEW_UNKNOWN.forEach(function (id) {
      var f = factOf(id), d = defs[id];
      sc.locations[id] = {
        id: id, cardId: id, returnToCardId: id,
        name: f.name || id, englishName: f.englishName || '',
        text: f.text || '', traits: f.traits || '异次元',
        shroud: Number(f.shroud) || 0, clues: Number(f.clues) || 0,
        victory: Number(f.victory) || 0,
        inPlay: false, revealed: false, links: d.links.slice(), x: d.x, y: d.y,
        trueName: f.name || id
      };
    });
    sc.returnToAddedLocations = NEW_UNKNOWN.slice();
    sc.returnToLocationCards = { '54030': '54030', '54031': '54031', '54032': '54032', '54033': '54033' };

    function nahab(state) {
      return (state.enemies || []).find(function (e) { return e && String(e.cardId) === '05149' && e.health > 0; });
    }
    function nahabDoom(state) {
      state.flags = state.flags || {};
      return Math.max(0, Number(state.flags.rt54029NahabDoom) || 0);
    }
    function addNahabDoom(state, n) {
      var e = nahab(state);
      if (e) e.doom = (Number(e.doom) || 0) + n;
      else { state.flags = state.flags || {}; state.flags.rt54029NahabDoom = nahabDoom(state) + n; }
    }
    function removeNahabDoom(state, n) {
      var e = nahab(state);
      if (e) { e.doom = Math.max(0, (Number(e.doom) || 0) - n); return; }
      state.flags = state.flags || {};
      state.flags.rt54029NahabDoom = Math.max(0, nahabDoom(state) - n);
    }
    function damageNahab(state, n) {
      var e = nahab(state);
      if (e) { H.damageEnemy(state, e, n, { source: 'relic' }); return; }
      state.flags = state.flags || {};
      state.flags.rt54029NahabDamage = Math.max(0, Number(state.flags.rt54029NahabDamage) || 0) + n;
      H.log(state, '对不在场的那赫卜放置 ' + n + ' 点伤害。');
    }

    sc.hooks.enterLocation = (function (baseEnter) {
      return function (state, payload) {
        if (baseEnter) baseEnter(state, payload);
        if (!payload || !payload.inv || !payload.to) return;
        var loc = payload.to;
        var spec = sc.locations[String(loc.id)];
        if (spec && typeof spec.haunted === 'function') spec.haunted(state, payload.inv);
        if (String(loc.id) === '54030' && !payload.wasRevealed) {
          var willOk = H.runTest(state, 'will', 3, payload.rng || Math.random, { inv: payload.inv });
          if (!willOk) {
            var by = Math.max(0, Number(state.lastTest && state.lastTest.by) || 0);
            var top = state.encounter && state.encounter.deck && state.encounter.deck[0];
            if (top && by >= 3) top.surge = true;
            H.drawEncounter(state, payload.rng || Math.random, payload.inv);
            H.log(state, '拉莱耶神庙：意志检定失败，抽取遭遇牌' + (by >= 3 ? '（获得涌动）' : '') + '。');
          }
        }
      };
    })(sc.hooks.enterLocation);

    sc.shroudModifier = function (state, inv, loc, baseShroud) {
      var active = (state.players || [])[state.active];
      if (loc && String(loc.id) === '54032' && active && String(active.location) === '54032') {
        return Math.max(0, (Number(baseShroud) || 0) - 1);
      }
      return Number(baseShroud) || 0;
    };

    sc.locations['54031'].haunted = function (state) { addNahabDoom(state, 1); H.log(state, '普莱斯庄园闹鬼：在那赫卜上放置 1 个毁灭。'); };
    sc.locations['54032'].haunted = function (state, inv) {
      inv.moveLock = { loc: '54032', round: state.round };
      H.log(state, '第九区闹鬼：' + inv.name + ' 本轮不能离开第九区。');
    };

    sc.locationAbilities['54031'] = {
      label: '推倒怪异雕像：战斗(5)，成功从那赫卜上移除 1 毁灭（团队每场一次成功）', cost: 1,
      can: function (state) { return state.flags.rt54029PriceSuccess ? '本场游戏已经成功使用过' : null; },
      use: function (state, inv, loc, rng) {
        var ok = H.runTest(state, 'combat', 5, rng || Math.random, { inv: inv });
        if (!ok) return { text: '雕像纹丝不动，你没能推倒它' };
        state.flags.rt54029PriceSuccess = true;
        removeNahabDoom(state, 1);
        return { text: '雕像倒下，那赫卜失去 1 个毁灭标记' };
      }
    };
    sc.locationAbilities['54032'] = {
      label: '第九区：敏捷调查；成功后额外发现线索并可移动到异次元地点', cost: 1,
      use: function (state, inv, loc, rng) {
        var ok = H.runTest(state, 'agi', H.effectiveLocationShroud(state, inv, loc), rng || Math.random,
          { inv: inv, investigate: true });
        if (!ok) return { text: '第九区的街道没有回应' };
        var found = false;
        if ((Number(loc.clues) || 0) > 0) {
          loc.clues -= 1;
          H.gainClues(state, inv, 1, loc);
          found = true;
        }
        var pool = Object.keys(state.locations || {}).filter(function (id) {
          var l = state.locations[id];
          return l && l.inPlay !== false && id !== '54032' && /异次元/.test(String(l.traits || ''));
        });
        if (found && pool.length) {
          state.pendingChoice = {
            id: 'rt54029NinthWardMove', inv: inv.id, invName: inv.name,
            title: '第九区', text: '你可以移动到任意一个异次元地点。',
            options: pool.map(function (id) { return { key: id, label: state.locations[id].name || id }; })
              .concat([{ key: 'skip', label: '不移动' }])
          };
        }
        return { text: found ? '你在第九区发现线索' : '第九区没有线索可发现' };
      }
    };
    sc.locationAbilities['54033'] = {
      label: '埃勃拉图书馆：意志(5)，成功对那赫卜造成 3 点伤害（团队每场一次成功）', cost: 1,
      can: function (state) { return state.flags.rt54029EblaSuccess ? '本场游戏已经成功使用过' : null; },
      use: function (state, inv, loc, rng) {
        var ok = H.runTest(state, 'will', 5, rng || Math.random, { inv: inv });
        if (!ok) return { text: '图书馆的守护者拒绝了你' };
        state.flags.rt54029EblaSuccess = true;
        damageNahab(state, 3);
        return { text: '你读到了那赫甫的真名，对她造成 3 点伤害' };
      }
    };

    var baseChoice = sc.hooks.choiceResolved;
    sc.hooks.choiceResolved = function (state, payload) {
      if (baseChoice) baseChoice(state, payload);
      if (!payload || payload.id !== 'rt54029NinthWardMove') return;
      var inv = (state.players || []).find(function (p) { return p.id === payload.invId; }) || state.inv;
      var to = state.locations[payload.choice];
      if (!inv || !to || to.inPlay === false) return;
      inv.location = payload.choice;
      H.log(state, '第九区：移动到 ' + (to.name || to.id) + '。');
    };

    var baseSpawned = sc.hooks.enemySpawned;
    sc.hooks.enemySpawned = function (state, payload) {
      if (baseSpawned) baseSpawned(state, payload);
      var e = payload && payload.enemy;
      if (!e || String(e.cardId || '') !== '05149') return;
      var doom = nahabDoom(state);
      if (doom > 0) { e.doom = (Number(e.doom) || 0) + doom; state.flags.rt54029NahabDoom = 0; }
      var dmg = Math.max(0, Number(state.flags.rt54029NahabDamage) || 0);
      if (dmg > 0) {
        e.health -= dmg;
        e.maxHealth = (Number(e.maxHealth) || Number(e.health) + dmg) - dmg;
        state.flags.rt54029NahabDamage = 0;
        H.log(state, '埃勃拉图书馆的预伤害在那赫卜入场时结算 ' + dmg + ' 点。');
      }
    };

    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      var rng = (payload && payload.rng) || state.rng || Math.random;
      var removable = BASE_UNKNOWN.concat(NEW_UNKNOWN).filter(function (id) { return id !== RUINS; });
      var removed = mix(removable, rng).slice(0, 4);
      state.flags = state.flags || {};
      state.flags.rt54029Removed = removed.slice();
      BASE_UNKNOWN.concat(NEW_UNKNOWN).forEach(function (id) {
        var l = state.locations[id];
        if (!l) return;
        l.name = '未知地点'; l.revealed = false;
        l.inPlay = false; l.links = ['05133'];
        l.trueName = l.trueName || factOf(id).name || id;
      });
      var remain = removable.filter(function (id) { return removed.indexOf(id) < 0; });
      var bottomRandom = mix(remain, rng).slice(0, 3);
      var top = remain.filter(function (id) { return bottomRandom.indexOf(id) < 0; });
      state.locationDeck = mix(top, rng).concat(mix([RUINS].concat(bottomRandom), rng));
      state.flags.rt54029UnknownDeck = state.locationDeck.slice();
      H.log(state, '54029 设置：11 张未知地点中移除 ' + removed.join('、') + '，未知地点牌库 ' + state.locationDeck.length + ' 张。');
    };

    sc.fidelity = 'manual';
    sc.how = '官方 1:1：沿用 05120 设置；原版 7 张未知地点加入新版 4 张（54030–54033），巫宅遗址 05137 放一边，随机从 10 张非遗址未知地点移除 4 张，再按基础规则组成 7 张未知地点牌库；54030 揭示意志(3)/失败抽遭遇/低 3 点涌动、54031 战斗(5)去那赫卜毁灭与闹鬼加毁灭、54032 敏捷调查与移动/闹鬼锁移动、54033 意志(5)对不在场那赫卜造成 3 伤害均已手工接入。';
  })();

  /* 54034《重返恶罪报应》
   * 官方例外：若战役日志“伊琳想见调查员”，用 54035 替换第一幕、54036 与 05165 同时作为第二幕；
   * 两张绞刑者河地点随机选一张；8 张异端者（原版 6 + 54038/54039）随机选 4 张。
   */
  (function install54034ReturnContent() {
    var sc = E.SCENARIOS.oa_54034;
    var base = E.SCENARIOS.oa_05161;
    if (!sc || !base) return;
    var H = E.helpers;
    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.locationAbilities = Object.assign({}, sc.locationAbilities || {});
    sc.locations = Object.assign({}, sc.locations || {});

    function factOf(id) { return ((E.SCENARIO_FACTS || {})[id] || (E.CARDS || {})[id] || {}); }
    function living(state) { return (state.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; }); }
    function inPlay(state) { return Object.keys(state.locations || {}).filter(function (id) { return state.locations[id] && state.locations[id].inPlay !== false; }); }
    function pool8() { return ['05178a', '05178c', '05178e', '05178g', '05178i', '05178k', '54038', '54039']; }
    function storyOf(id) { return ({ '54038': '54038b', '54039': '54039b' })[id] || (id === '05178a' ? '05178b' : id === '05178c' ? '05178d' : id === '05178e' ? '05178f' : id === '05178g' ? '05178h' : id === '05178i' ? '05178j' : '05178l'); }
    function mix(list, rng) { var a = (list || []).slice(), r = typeof rng === 'function' ? rng : Math.random; for (var i = a.length - 1; i > 0; i--) { var k = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[k]; a[k] = t; } return a; }

    Object.keys(sc.locations).forEach(function (id) {
      if (String(id).indexOf('oa_54034_rt_') === 0) delete sc.locations[id];
    });
    var f37 = factOf('54037'), f37b = factOf('54037b');
    sc.locations['54037'] = {
      id: '54037', cardId: '54037', returnToCardId: '54037', name: f37.name || '绞刑者河',
      englishName: f37.englishName || "Hangman's Brook", text: f37.text || '',
      shroud: Number(f37.shroud) || 4, clues: Number(f37.clues) || 1,
      backCardId: '54037b', backShroud: Number(f37b.shroud) || 3,
      backClues: Number(f37b.clues) || 1, inPlay: false, revealed: false, links: ['05167'],
      x: 20, y: 50, trueName: f37.name || '绞刑者河'
    };
    sc.locationAbilities['54037'] = {
      label: '翻面（快速，每地点每轮一次）', cost: 0,
      use: function (state, inv, loc) {
        if (state.act.stage !== 2) return { text: '第一幕期间地点不能翻面' };
        state.flags.rt54034FlipRound = state.flags.rt54034FlipRound || {};
        if (state.flags.rt54034FlipRound['54037'] === state.round) return { text: '这个地点本轮已经翻过面了' };
        state.flags.rt54034FlipRound['54037'] = state.round;
        var was = loc.cardId; loc.cardId = loc.backCardId; loc.backCardId = was;
        loc.spectral = !loc.spectral;
        if (loc.spectral) { loc.backShroud = loc.shroud; loc.shroud = 3; loc.traits = '幽灵'; }
        else { loc.shroud = 4; loc.traits = factOf('54037').traits || '地点'; }
        (state.enemies || []).forEach(function (e) { if (e.heretic && e.location === '54037') { e.aloof = !loc.spectral; e.engaged = false; e.engagedWith = []; } });
        return { text: '绞刑者河翻到' + (loc.spectral ? '幽灵面' : '普通面') };
      }
    };

    sc.locations['54037b'] = { id:'54037b', cardId:'54037b', returnToCardId:'54037b', name:f37b.name || '绞刑者河', shroud:Number(f37b.shroud)||3, clues:Number(f37b.clues)||1, traits:f37b.traits||'幽灵', inPlay:false, revealed:false, links:['05167'], x:20, y:60 };
    sc.returnToAddedLocations = ['54037', '54037b'];
    sc.returnToLocationCards = { '54037': '54037', '54037b': '54037b' };

    var act1New = {
      id: '54035', cardId: '54035', clues: 3, cluesPerInvestigator: true, groupClues: true,
      label: '场景 1 · 追寻答案', text: factOf('54035').text || ''
    };
    var act2New = {
      id: '54036', cardId: '54036', clues: 0, alsoCardId: '05165',
      label: '场景 2 · 追寻彼岸 / 追寻生者',
      text: (factOf('54036').text || '') + '\n' + (factOf('05165').text || ''),
      autoAdvance: { custom: function (st) {
        if ((st.flags.rt54034ErynnUnderAct || []).length >= 3) { st.flags.rt54034Ending3 = true; return true; }
        return (st.victoryDisplay || []).filter(function (v) { return v.source === 'wosStory'; }).length >= 4;
      } },
      resolutionByFlag: { rt54034Ending3: 'R3' }, resolution: 'R1'
    };
    sc.resolutions = Object.assign({}, sc.resolutions || {}, {
      R3: { label: 'R3 · 伊琳的答案', result: 'win', xp: 2, text: '伊琳从异端者口中得到了她想要的答案，绞刑者山的亡魂终于安静下来。' }
    });

    function setAct1New(state) {
      state.flags = state.flags || {};
      state.flags.rt54034NewAct1 = true;
      state.actDefs = [act1New, act2New];
      var n = Math.max(1, living(state).length);
      state.act = { id: '54035', cardId: '54035', stage: 1, label: act1New.label, clues: 3 * n, clues0: 3 * n, groupClues: true, enter: null, text: act1New.text };
    }

    function chooseBrook(state, rng) {
      var pick = rng() < 0.5 ? '05166' : '54037';
      var other = pick === '05166' ? '54037' : '05166';
      state.locations[pick].inPlay = true; state.locations[pick].revealed = true;
      state.locations[pick].cardId = pick;
      if (pick === '54037') {
        state.locations[pick].backCardId = '54037b';
        state.locations[pick].backShroud = 3; state.locations[pick].backClues = 1;
        state.locations[pick].links = ['05167', '05168'];
      } else {
        state.locations[pick].backCardId = '05166b';
        state.locations[pick].links = ['05167', '05168'];
      }
      state.locations[other].inPlay = false;
      Object.keys(state.locations).forEach(function (id) {
        var loc = state.locations[id];
        if (!loc || !loc.links) return;
        loc.links = loc.links.map(function (x) { return x === other ? pick : x; });
        loc.links = loc.links.filter(function (x) { return x !== other; });
      });
      living(state).forEach(function (p) { p.location = pick; });
      state.flags.rt54034Brook = pick;
      state.start = pick;
      return pick;
    }

    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      var rng = (payload && payload.rng) || state.rng || Math.random;
      state.flags = state.flags || {};
      chooseBrook(state, rng);
      var pool = mix(pool8(), rng).slice(0, 4);
      state.hereticsSetAside = pool.slice();
      state.flags.rt54034Heretics = pool.slice();
      state.flags.rt54034ErynnUnderAct = [];
      state.flags.rt54034ErynnStack = [];
      state.storyAssets = state.storyAssets || [];
      state.storyAssets = state.storyAssets.filter(function (a) { return a.key !== 'rt54034Erynn'; });
      state.storyAssets.push({
        key: 'rt54034Erynn', cardId: '54041', name: '伊琳·麦考伊', controller: null,
        location: '05167', uses: 3, exhausted: false, setAside: true, unique: true
      });
      if (state.flags.tcuErynnWantsMeeting) setAct1New(state);
      H.log(state, '54034 设置：绞刑者河使用 ' + state.flags.rt54034Brook + '；异端者 8 选 4 = ' + pool.join('、') + '。');
    };

    function spawnFour(state) {
      var chosen = state.hereticsSetAside || [];
      var spots = ['05169', '05171', '05175', '05173'].map(function (id) {
        var n = state.locations[id] && state.locations[id].name;
        return Object.keys(state.locations).find(function (x) { return state.locations[x].inPlay !== false && state.locations[x].name === n; });
      }).filter(Boolean);
      spots.slice(0, 4).forEach(function (locId, i) {
        var hid = chosen[i];
        if (!hid) return;
        var e = H.spawnEnemy(state, 'e' + hid, locId);
        if (!e) return;
        var n = Math.max(1, living(state).length);
        e.health = 2 + n * 2; e.healthMax = e.health;
        e.storyId = storyOf(hid); e.heretic = true; e.aloof = true;
        e.engaged = false; e.engagedWith = [];
        e.actionAbility = { type: 'parleyClue', clues: 1, cost: 0, label: '快速谈判：花 1 线索看背面' };
        H.log(state, '异端者在' + state.locations[locId].name + '现身。');
      });
      var count = Math.max(1, living(state).length);
      var spawnNames = ['绞刑架', '异端者的墓地', '教堂阁楼', '教堂地下室'];
      Object.keys(state.locations).forEach(function (id) {
        var loc = state.locations[id];
        if (!loc || loc.inPlay === false) return;
        var add = spawnNames.indexOf(loc.name) >= 0 ? 2 * count : 1 * count;
        loc.clues = (Number(loc.clues) || 0) + add;
      });
      state.hereticsSetAside = [];
    }

    var baseActAdvanced = sc.hooks.actAdvanced;
    sc.hooks.actAdvanced = function (state, payload) {
      if (!payload || Number(payload.from) !== 1) { if (baseActAdvanced) baseActAdvanced(state, payload); return; }
      if (state.flags.rt54034NewAct1) {
        spawnFour(state);
        var erynn = (state.storyAssets || []).find(function (a) { return a.key === 'rt54034Erynn'; });
        if (erynn) { erynn.setAside = false; erynn.location = '05167'; erynn.controller = null; }
        living(state).forEach(function (p) {
          state.storyAssets.push({ key: 'wosSpectralWeb', cardId: '05177', name: '幽灵之网', controller: p.id, location: p.location });
        });
        H.log(state, '54035 追寻答案：伊琳与幽灵迷网入场。');
      } else {
        spawnFour(state);
        var mem = (state.campaign && state.campaign.mementos) || [];
        if (mem.length >= 3) living(state).forEach(function (p) {
          state.storyAssets.push({ key: 'wosSpectralWeb', cardId: '05177', name: '幽灵之网', controller: p.id, location: p.location });
        });
      }
    };

    function groupCluesHere(state, inv) {
      return living(state).filter(function (p) { return p.location === inv.location; })
        .reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function spendGroupClues(state, inv, n) {
      var left = n;
      living(state).filter(function (p) { return p.location === inv.location; }).forEach(function (p) {
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues = Math.max(0, (Number(p.clues) || 0) - take); left -= take;
      });
      return left === 0;
    }

    sc.statModifier = function (state, inv, key) {
      if (key !== 'will') return 0;
      var e = (state.storyAssets || []).find(function (a) { return a.key === 'rt54034Erynn' && a.controller === inv.id && !a.setAside; });
      return e ? 1 : 0;
    };

    var baseStoryAbility = sc.storyAbilityFor;
    sc.storyAbilityFor = function (state, sa, inv) {
      if (sa && sa.key === 'rt54034Erynn') {
        var here = groupCluesHere(state, inv);
        var need = Math.max(1, living(state).length);
        return {
          label: '伊琳：花费 ' + need + ' 线索谈判，将异端者放到场景底下', cost: 1,
          can: function () {
            if (state.act.stage !== 2 || !state.flags.rt54034NewAct1) return '当前不是 54036 第二幕';
            if (inv.location !== '05167') return '必须位于伊琳所在地点';
            if (!(state.flags.rt54034ErynnStack || []).length) return '伊琳底下没有异端者';
            if (here < need) return '所在地点线索不足 ' + need;
            return null;
          },
          use: function () {
            if (!spendGroupClues(state, inv, need)) return { text: '线索不足' };
            var stack = state.flags.rt54034ErynnStack || [];
            state.pendingChoice = {
              id: 'rt54034ErynnPick', inv: inv.id, invName: inv.name, title: '伊琳·麦考伊',
              text: '选择伊琳底下一张异端者放到本场景底下。',
              options: stack.map(function (s) { return { key: s, label: '异端者 ' + s }; })
            };
            return { text: '伊琳翻开她收集的异端者。' };
          }
        };
      }
      return baseStoryAbility ? baseStoryAbility(state, sa, inv) : null;
    };

    var baseChoice = sc.hooks.choiceResolved;
    sc.hooks.choiceResolved = function (state, payload) {
      if (baseChoice) baseChoice(state, payload);
      if (!payload || payload.id !== 'rt54034ErynnPick') return;
      state.flags.rt54034ErynnStack = (state.flags.rt54034ErynnStack || []).filter(function (x) { return x !== payload.choice; });
      state.flags.rt54034ErynnUnderAct = (state.flags.rt54034ErynnUnderAct || []).concat([payload.choice]);
      H.log(state, '伊琳将异端者 ' + payload.choice + ' 放到场景底下（' + state.flags.rt54034ErynnUnderAct.length + '/3）。');
      if (state.flags.rt54034ErynnUnderAct.length >= 3) { state.flags.rt54034Ending3 = true; E.helpers.checkAct(state); }
    };

    var baseDefeated = sc.hooks.enemyDefeated;
    sc.hooks.enemyDefeated = function (state, payload) {
      if (baseDefeated) baseDefeated(state, payload);
      var e = payload && payload.enemy;
      if (!e || String(e.cardId || '') !== '54038' && String(e.cardId || '') !== '54039') return;
      if (state.act.stage === 2 && state.flags.rt54034NewAct1) {
        state.flags.rt54034ErynnStack = (state.flags.rt54034ErynnStack || []).concat([String(e.storyId || e.cardId)]);
        H.log(state, '异端者被放到伊琳底下。');
        return;
      }
      var inv = state.inv && !state.inv.defeated ? state.inv : living(state)[0];
      if (!inv) return;
      inv.threats = inv.threats || [];
      var story = String(e.storyId || e.cardId);
      inv.threats.push({
        id: 'rt54034-' + story, cardId: story, storyId: story, name: '未了之事', type: 'wosBusiness',
        location: state.flags.rt54034Brook, penalty: 'horror',
        resolve: function (st, who, threat, rng) {
          if (who.location !== threat.location) return { keep: true };
          if ((Number(st.locations[threat.location].clues) || 0) > 0) return { keep: true };
          var stat = story === '54039b' ? 'agi' : 'will';
          return H.runTestThen(st, stat, 5, rng, { inv: who }, function (ok) {
            if (!ok) return { keep: true };
            st.victoryDisplay = st.victoryDisplay || [];
            if (!st.victoryDisplay.some(function (v) { return v.id === story; })) {
              st.victoryDisplay.push({ id: story, name: '未竟之事', victory: 1, source: 'wosStory' });
            }
            who.threats = (who.threats || []).filter(function (t) { return t !== threat; });
            return { ok: true };
          });
        }
      });
    };

    var baseRoundEnd = sc.hooks.roundEnd;
    sc.hooks.roundEnd = function (state, payload) {
      if (baseRoundEnd) baseRoundEnd(state, payload);
      living(state).forEach(function (p) {
        var th = (p.threats || []).find(function (t) { return t.storyId === '54038b'; });
        if (!th) return;
        var assets = (p.assetInstances || []).filter(function (a) { return a && a.type !== 'story'; });
        if (assets.length) {
          var a = assets[0];
          p.assetInstances = p.assetInstances.filter(function (x) { return x !== a; });
          p.discard = p.discard || []; p.discard.push(a);
          H.log(state, '未了之事：' + p.name + ' 弃掉 1 张支援。');
        } else {
          p.threats = (p.threats || []).filter(function (t) { return t !== th; });
          H.spawnEnemy(state, 'e54038', p.location);
          H.log(state, '未了之事翻回敌人面。');
        }
      });
    };

    var basePhaseStarted = sc.hooks.phaseStarted;
    sc.hooks.phaseStarted = function (state, payload) {
      if (basePhaseStarted) basePhaseStarted(state, payload);
      if (!payload || payload.phase !== 'enemy') return;
      var w = (state.enemies || []).find(function (e) { return String(e.cardId) === '05086' && e.health > 0; });
      if (w && (state.players || []).some(function (p) { return (p.threats || []).some(function (t) { return t.storyId === '54039b'; }); })) {
        w.exhausted = false;
      }
    };

    sc.encounters = (sc.encounters || []).concat([
      { id: '54040', type: 'treachery', quantity: 2, effect: 'wosWitchweed' }
    ]);
    E.registerEncounterEffect('wosWitchweed', function (state, card, rng, inv) {
      var spectral = !!(state.spectralEncounter && card && card.fromSpectral);
      if (!spectral) {
        state.spectralEncounter = state.spectralEncounter || { deck: [], discard: [] };
        state.spectralEncounter.deck.push(card);
        H.log(state, '独脚金从基础牌库洗入幽灵遭遇牌库。');
        return;
      }
      var loc = state.locations[inv.location];
      if (loc && typeof loc.haunted === 'function') { loc.haunted(state, inv); loc.haunted(state, inv); }
      card.surge = false;
      state.spectralEncounter.discard.push(card);
      H.log(state, '独脚金结算所在地点闹鬼两次。');
    });

    Object.keys(sc.locations).forEach(function (id) { if (sc.locations[id] && sc.locations[id].backCardId) sc.locations[id].returnToCardId = sc.locations[id].returnToCardId || id; });

    sc.fidelity = 'manual';
    sc.how = '官方 1:1：若战役日志“伊琳想见调查员”，用 54035 替换第一幕、54036 与 05165 同时作为第二幕；两张绞刑者河地点随机选一张、8 张异端者随机选 4 张；54037/54037b 双面、54038/54039 新异端者与 54038b/54039b 未了之事、54040 独脚金、54041 伊琳均已接入。';
  })();



  /* 54042《重返崇高利益》：两张休息室随机、秘密通道/圣堂门廊、+/- 钥匙胜利分。 */
  (function install54042ReturnContent() {
    var sc = E.SCENARIOS.oa_54042;
    var base = E.SCENARIOS.oa_05197;
    if (!sc || !base) return;
    var H = E.helpers;
    function factOf(id) { return ((E.SCENARIO_FACTS || {})[id] || (E.CARDS || {})[id] || {}); }
    function living(state) { return (state.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; }); }
    function rngOf(payload) { return (payload && payload.rng) || Math.random; }
    function mix(list, rng) { var a = (list || []).slice(); var r = typeof rng === 'function' ? rng : Math.random; for (var i = a.length - 1; i > 0; i--) { var k = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[k]; a[k] = t; } return a; }
    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.locationAbilities = Object.assign({}, sc.locationAbilities || {});
    sc.locations = Object.assign({}, sc.locations || {});

    Object.keys(sc.locations).forEach(function (id) {
      if (String(id).indexOf('oa_54042_rt_') === 0) delete sc.locations[id];
    });
    var f43 = factOf('54043'), f44 = factOf('54044'), f45 = factOf('54045');
    sc.locations['54043'] = Object.assign({}, f43, {
      id: '54043', cardId: '54043', name: f43.name || '休息室', englishName: f43.englishName || 'Lounge',
      shroud: Number(f43.shroud) || 2, clues: Number(f43.clues) || 2, cluesPerInvestigator: false,
      traits: f43.traits || '秘社', inPlay: false, revealed: false, links: [], x: 20, y: 58, returnToCardId: '54043'
    });
    sc.locations['54044'] = Object.assign({}, f44, {
      id: '54044', cardId: '54044', name: f44.name || '遗物储藏室', englishName: f44.englishName || 'Relic Storage',
      shroud: Number(f44.shroud) || 5, clues: Number(f44.clues) || 1, cluesPerInvestigator: false,
      traits: f44.traits || '秘社', inPlay: false, revealed: false, links: ['05213'], x: 8, y: 82, returnToCardId: '54044',
      backCardId: '54044b', backName: '秘密通道'
    });
    sc.locations['54045'] = Object.assign({}, f45, {
      id: '54045', cardId: '54045', name: f45.name || '隐秘档案室', englishName: f45.englishName || 'Shrouded Archive',
      shroud: Number(f45.shroud) || 4, clues: Number(f45.clues) || 0, cluesPerInvestigator: false,
      traits: f45.traits || '秘社 · 圣所', inPlay: false, revealed: false, links: ['05216'], x: 92, y: 54, returnToCardId: '54045',
      backCardId: '54045b', backName: '圣堂门廊'
    });
    sc.locations['54044b'] = {
      id: '54044b', cardId: '54044b', name: '秘密通道', englishName: 'Hidden Passageway', shroud: 2, clues: 0,
      traits: '秘社', inPlay: false, revealed: false, links: [], x: 4, y: 40, returnToCardId: '54044b', isSetAside: true
    };
    sc.locations['54045b'] = {
      id: '54045b', cardId: '54045b', name: '圣堂门廊', englishName: 'Sanctum Doorway', shroud: 3, clues: 0,
      traits: '秘社 · 圣所', inPlay: false, revealed: false, links: ['05216'], x: 74, y: 64, returnToCardId: '54045b', isSetAside: true
    };
    sc.returnToAddedLocations = ['54043', '54044', '54045', '54044b', '54045b'];
    sc.returnToLocationCards = { '54043':'54043', '54044':'54044', '54045':'54045', '54044b':'54044b', '54045b':'54045b' };

    function linkBoth(state, a, b) {
      if (!state.locations[a] || !state.locations[b]) return;
      state.locations[a].links = state.locations[a].links || [];
      state.locations[b].links = state.locations[b].links || [];
      if (state.locations[a].links.indexOf(b) < 0) state.locations[a].links.push(b);
      if (state.locations[b].links.indexOf(a) < 0) state.locations[b].links.push(a);
    }
    function openLounge(state, id) {
      var lounge = state.locations[id];
      if (!lounge) return;
      lounge.inPlay = true; lounge.revealed = true;
      var gate = state.locations['05204'];
      if (gate) { gate.links = (gate.links || []).filter(function (x) { return x !== '05206' && x !== '05207'; }); linkBoth(state, '05204', id); }
      linkBoth(state, id, '05211'); linkBoth(state, id, '05212');
      state.flags.rt54042Lounge = id;
      state.locations['05210'].inPlay = id === '05210';
      state.locations['54043'].inPlay = id === '54043';
    }
    function placeKeyOn(state, locId, rng) {
      var free = (state.keys || []).filter(function (k) { return !k.holder && !k.location && !k.enemyId; });
      if (free.length) {
        var k = free[Math.floor((rng || Math.random)() * free.length)];
        k.location = locId;
        if (E.helpers.log) E.helpers.log(state, '钥匙放置：' + k.label + ' → ' + state.locations[locId].name);
        return k;
      }
      var used = (state.keys || []).filter(function (k) { return k.bonus; }).map(function (k) { return k.key; });
      var token = used.indexOf('plus') < 0 ? 'plus' : (used.indexOf('minus') < 0 ? 'minus' : null);
      if (!token) return null;
      var key = { key: token, label: token === 'plus' ? '+ 混乱标记' : '- 混乱标记', bonus: true, holder: null, location: locId, enemyId: null, victory: 1 };
      state.keys.push(key);
      if (E.helpers.log) E.helpers.log(state, state.locations[locId].name + '：没有剩余符号钥匙，改为放置 ' + key.label + '（胜利 1）。');
      return key;
    }

    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      var rng = rngOf(payload);
      state.flags = state.flags || {};
      ['54044', '54045', '54044b', '54045b'].forEach(function (id) {
        if (state.locations[id]) { state.locations[id].inPlay = false; state.locations[id].revealed = false; }
      });
      var pick = mix(['05210', '54043'], rng)[0];
      openLounge(state, pick);
      if (pick === '05210') {
        state.locations['54043'].inPlay = false;
        state.locations['05210'].links = ['05204', '05211', '05212'];
      }
      state.flags.rt54042Lounge = pick;
      if (E.helpers.log) E.helpers.log(state, '重返崇高利益：随机选择休息室 ' + (pick === '54043' ? '54043' : '05210') + '。');
    };

    var baseEnter = sc.hooks.enterLocation;
    sc.hooks.enterLocation = function (state, payload) {
      var loc = payload && (payload.to || payload.location);
      if (!loc) return;
      if (baseEnter) baseEnter(state, payload);
      var id = loc.id;
      if (id === '54043') {
        if (state.locations['05211']) state.locations['05211'].inPlay = true;
        if (state.locations['05212']) state.locations['05212'].inPlay = true;
      }
      if (id === '54044' && !loc.rt54042Key) {
        loc.rt54042Key = true;
        placeKeyOn(state, '54044', rngOf(payload));
        linkBoth(state, '54044', '05213');
      }
      if (id === '54044b' && !loc.rt54042Entered) {
        loc.rt54042Entered = true;
        var cultists = (state.enemies || []).filter(function (e) { return e.cultist && e.health > 0; });
        if (cultists.length) {
          var nearest = cultists.sort(function (a, b) { return Math.abs(a.location - id) - Math.abs(b.location - id); })[0] || cultists[0];
          nearest.doom = (nearest.doom || 0) + 1;
          if (E.helpers.log) E.helpers.log(state, '有人听见了你移动书架的声音，' + (nearest.name || '异教徒') + ' 获得 1 毁灭。');
        }
      }
    };

    sc.locationAbilities['54043'] = {
      label: '共同花费 1/人线索，打开秘密通道', cost: 0,
      use: function (state, inv, loc) {
        var hidden = state.locations['54044b'];
        if (!hidden || hidden.inPlay) return { ok: false, msg: '秘密通道已经打开' };
        var here = living(state).filter(function (p) { return p.location === '54043'; });
        var need = Math.max(1, living(state).length);
        var sum = here.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
        if (sum < need) return { ok: false, msg: '线索不够（需要 ' + need + '，现有 ' + sum + '）' };
        var due = need;
        here.forEach(function (p) { var take = Math.min(due, Number(p.clues) || 0); p.clues -= take; due -= take; });
        hidden.inPlay = true; hidden.revealed = true;
        linkBoth(state, '54043', '54044b');
        linkBoth(state, '54044b', '05216');
        if (E.helpers.log) E.helpers.log(state, '休息室的调查员共同打开书柜后的秘密通道。');
        return { text: '书柜后露出一条狭窄的通道。' };
      }
    };
    sc.locationAbilities['54044'] = {
      label: '随机放置 1 把放在一边的钥匙', cost: 0,
      use: function (state, inv, loc) {
        if (loc.rt54042Key) return { ok: false, msg: '这个地点的钥匙已经放好了' };
        loc.rt54042Key = true; placeKeyOn(state, '54044', Math.random);
        return { text: '你在遗物储藏室的架子上找到一把钥匙。' };
      }
    };
    sc.locationAbilities['54045'] = {
      label: '交换钥匙（意志或智力 8，每个银暮敌人 -1）', cost: 1,
      use: function (state, inv, loc, rng) {
        var silver = (state.enemies || []).filter(function (e) { return e.health > 0 && /Silver Twilight|银暮|暮光会/.test(String(e.traits || '')); }).length;
        var diff = Math.max(1, 8 - silver);
        var skill = Math.max(Number(inv.will) || 0, Number(inv.intellect) || 0);
        var token = Math.floor(((rng || Math.random)()) * 3);
        var total = skill + token;
        if (total < diff) return { text: '检定失败（' + total + ' < ' + diff + '），钥匙没有移动。' };
        var keys = (state.keys || []).filter(function (k) { return !k.bonus; });
        if (!keys.length) return { text: '场上没有可交换的符号钥匙。' };
        var free = keys.filter(function (k) { return !k.holder && !k.location && !k.enemyId; });
        var target = free.length ? free[0] : keys[0];
        var held = inv.keys && inv.keys.length ? inv.keys[0] : null;
        if (held && target && held !== target) { var t = held; held = target; target = t; }
        return { text: '隐秘档案室的仪式让钥匙的位置发生了错位。' };
      }
    };

    var baseEnd = sc.hooks.end;
    sc.hooks.end = function (state, info) {
      var bonus = (state.keys || []).filter(function (k) { return k.bonus && k.holder; });
      state.victoryDisplay = state.victoryDisplay || [];
      bonus.forEach(function (k) {
        state.victoryDisplay.push({ cardId: '54042', name: k.label + '（controlled）', value: 1, source: 'fggBonusKey' });
      });
      if (bonus.length && E.helpers.log) E.helpers.log(state, '剧本结束时，' + bonus.length + ' 枚 +/- 混乱标记进入胜利区（每个胜利 1）。');
      if (baseEnd) baseEnd(state, info);
    };
    sc.fidelity = 'manual';
    sc.how = '官方 1:1：两张休息室随机选一放入场，另一张移出游戏；秘密通道 54044b、圣堂门廊 54045b 放一边；休息室可共同花 1/人线索打开秘密通道；遗物储藏室揭示放随机钥匙；隐秘档案室可交换钥匙；四把符号钥匙全部入场后空位用 +/- 混乱标记替代，结束时受控 +/- 标记每个胜利 1。';
  })();
  /* 54046《重返聚合幻灭》：Lodge + Erynn 加入时启用新版第三幕/束缚仪式。 */
  (function install54046ReturnContent() {
    var sc = E.SCENARIOS.oa_54046;
    var base = E.SCENARIOS.oa_05238;
    if (!sc || !base) return;
    var H = E.helpers;
    function factOf(id) { return ((E.SCENARIO_FACTS || {})[id] || (E.CARDS || {})[id] || {}); }
    function living(state) { return (state.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; }); }
    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.locations = Object.assign({}, sc.locations || {});
    var f47 = factOf('54047');
    function useNewActs(state) {
      return !!(state.flags && state.flags.uadLodge && (state.flags.tcuErynnJoined || state.flags.tcuErynnWantsMeeting));
    }
    function installAct3(state) {
      if (!state.actDefs || !state.actDefs.length) state.actDefs = (sc.act || []).slice();
      var act = (state.actDefs || [])[2];
      if (!act) return;
      act.cardId = '54047'; act.id = '54047'; act.label = '场景 3 · 雾外 (v. V)';
      act.text = (f47.text || '') + '\n目标：每张在场的无人岛地点均已揭示且火盆均已点燃。';
      act.action = {
        label: '快速 Circle · 花费 1 线索，本次检定难度 -2', cost: 0,
        can: function (st, inv) { return (Number(inv.clues) || 0) > 0 ? null : '需要至少 1 个线索'; },
        use: function (st, inv) {
          inv.clues = (Number(inv.clues) || 0) - 1;
          st.flags = st.flags || {};
          st.flags.uadCircleDiscount = true;
          return { text: '你花费 1 线索，下一次 Circle 检定难度 -2。' };
        }
      };
      state.flags.uadNewActs = true;
      if (E.helpers.log) E.helpers.log(state, '伊琳加入调查员：启用 54047《雾外(版本五)》与束缚仪式。');
    }
    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      if (useNewActs(state)) installAct3(state);
    };
    var baseAct = sc.hooks.actAdvanced;
    sc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 3 || !useNewActs(state)) {
        if (baseAct) baseAct(state, payload);
        return;
      }
      if (baseAct) baseAct(state, payload);
      var trap = state.locations['05257'];
      if (trap) { trap.inPlay = true; trap.revealed = true; }
      var n = Math.max(1, living(state).length);
      living(state).forEach(function (p) {
        if (p.location && p.location !== '05249' && p.location !== '05250' && state.locations[p.location] && state.locations[p.location].inPlay !== false) p.location = '05257';
      });
      var old = (state.enemies || []).find(function (e) { return e.cardId === '05057' && e.health > 0; });
      var anette = old || E.helpers.spawnEnemy(state, 'e05057', '05257');
      if (anette) {
        anette.health = Math.max(1, (Number(anette.maxHealth) || Number(anette.health) || 1) - 2 * n);
        anette.maxHealth = Math.max(anette.maxHealth || anette.health, anette.health);
        anette.rt54046Damage = 2 * n;
        if (E.helpers.log) E.helpers.log(state, '安妮特在幽魂陷阱现身，带着 ' + (2 * n) + ' 点伤害。');
      }
    };
    sc.fidelity = 'manual';
    sc.how = '官方 1:1：会所路线且伊琳加入调查员时，第三幕替换为 54047《雾外(版本五)》，第四幕使用束缚仪式；第三幕背面揭示幽魂陷阱、把所有无人岛调查员移到陷阱，并生成带 2/人伤害的安妮特。';
  })();
  /* 54049《重返混沌魔掌》：六个城区各三版随机移除一版，新增 54050–54055。 */
  (function install54049ReturnContent() {
    var sc = E.SCENARIOS.oa_54049;
    var base = E.SCENARIOS.oa_05284;
    if (!sc || !base) return;
    var H = E.helpers;
    function factOf(id) { return ((E.SCENARIO_FACTS || {})[id] || (E.CARDS || {})[id] || {}); }
    function living(state) { return (state.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; }); }
    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.locationAbilities = Object.assign({}, sc.locationAbilities || {});
    sc.locations = Object.assign({}, sc.locations || {});
    Object.keys(sc.locations).forEach(function (id) { if (String(id).indexOf('oa_54049_rt_') === 0) delete sc.locations[id]; });
    var GROUPS = {
      FH: ['05290', '05291', '54050'], RT: ['05292', '05293', '54051'], SS: ['05294', '05295', '54052'],
      UP: ['05296', '05297', '54053'], SC: ['05298', '05299', '54054'], MD: ['05300', '05301', '54055']
    };
    var LINKS = { FH: ['RT','SS','ST'], RT: ['FH','SS','MD','HH'], SS: ['FH','RT','UP','HH','SC','MD'], UP: ['SS','MD','HH'], SC: ['SS'], MD: ['RT','SS','UP'], HH: ['RT','SS','UP','FH','ST'], ST: ['FH','HH'] };
    var NEW = { '54050':['FH','54050',36,18], '54051':['RT','54051',64,18], '54052':['SS','54052',50,48], '54053':['UP','54053',30,48], '54054':['SC','54054',50,78], '54055':['MD','54055',36,18] };
    Object.keys(NEW).forEach(function (id) {
      var f = factOf(id), meta = NEW[id];
      sc.locations[id] = Object.assign({}, f, {
        id:id, cardId:id, name:f.name || id, englishName:f.englishName || '', text:f.text || '',
        shroud:Number(f.shroud) || 2, clues:Number(f.clues) || 0, cluesPerInvestigator:false,
        traits:f.traits || 'Arkham', inPlay:false, revealed:false, links:[], x:meta[2], y:meta[3], returnToCardId:id
      });
    });
    sc.returnToAddedLocations = Object.keys(NEW);
    sc.returnToLocationCards = Object.keys(NEW).reduce(function (o, id) { o[id] = id; return o; }, {});

    function rebuild(state) {
      var ids = [];
      Object.keys(GROUPS).forEach(function (role) { ids = ids.concat(GROUPS[role]); });
      ids.forEach(function (id) { if (state.locations[id]) state.locations[id].links = []; });
      Object.keys(LINKS).forEach(function (role) {
        var from = state.flags.chaosActiveIds[role], loc = state.locations[from];
        if (!loc) return;
        LINKS[role].forEach(function (toRole) {
          var to = state.flags.chaosActiveIds[toRole];
          if (!to || !state.locations[to] || loc.links.indexOf(to) >= 0) return;
          loc.links.push(to); state.locations[to].links.push(from);
        });
      });
    }
    function setupThirdCopies(state, rng) {
      var r = typeof rng === 'function' ? rng : Math.random;
      var setAside = [];
      Object.keys(GROUPS).forEach(function (role) {
        var group = GROUPS[role];
        var removed = group[Math.floor(r() * group.length)] || group[0];
        var remaining = group.filter(function (id) { return id !== removed; });
        var current = state.flags.chaosActiveIds[role];
        var active = remaining.indexOf(current) >= 0 ? current : remaining[0];
        var twin = remaining.find(function (id) { return id !== active; }) || remaining[0];
        state.flags.chaosActiveIds[role] = active;
        group.forEach(function (id) { if (state.locations[id]) { state.locations[id].inPlay = false; state.locations[id].revealed = false; state.locations[id].breaches = 0; } });
        if (state.locations[active]) { state.locations[active].inPlay = true; state.locations[active].revealed = state.locations[active].revealed || false; }
        state.flags.chaosTwin[twin] = active;
        setAside.push(twin);
        state.flags['rt54049Removed' + role] = removed;
      });
      state.flags.chaosSetAside = setAside;
      rebuild(state);
    }
    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      setupThirdCopies(state, (payload && payload.rng) || Math.random);
      if (E.helpers.log) E.helpers.log(state, '重返混沌魔掌：六个城区各从三版中随机移除一版。');
    };

    function moveBreaches(state, id, n) {
      var loc = state.locations[id];
      if (!loc) return 0;
      var moved = Math.min(Math.max(0, Number(n) || 0), Number(loc.breaches) || 0);
      loc.breaches -= moved; state.act.breaches = (Number(state.act.breaches) || 0) + moved;
      if (moved && E.helpers.log) E.helpers.log(state, '从 ' + loc.name + ' 移动 ' + moved + ' 个裂口到当前场景。');
      return moved;
    }
    function action(locId, stat, plusOne, failType) {
      sc.locationAbilities[locId] = {
        label: '行动 · 移动任意数量裂口并检定' + stat + '(X)', cost: 1,
        use: function (state, inv, loc, rng) {
          var n = Number(loc.breaches) || 0;
          if (!n) return { ok: false, msg: '这里没有裂口' };
          var moved = moveBreaches(state, locId, n);
          var diff = moved + (plusOne ? 1 : 0);
          var skill = Number(inv[stat]) || 0;
          var token = Math.floor(((rng || Math.random)()) * 3);
          var total = skill + token;
          if (total >= diff) return { text: '移动 ' + moved + ' 个裂口（' + total + ' ≥ ' + diff + '）。' };
          var failBy = diff - total;
          if (failType === 'horror') { inv.horror = (Number(inv.horror) || 0) + failBy; }
          else if (failType === 'damage') { inv.damage = (Number(inv.damage) || 0) + failBy; }
          else { inv.horror = (Number(inv.horror) || 0) + Math.ceil(failBy / 2); inv.damage = (Number(inv.damage) || 0) + Math.floor(failBy / 2); }
          return { text: '移动 ' + moved + ' 个裂口，检定失败 ' + failBy + ' 点。' };
        }
      };
    }
    action('54050', 'will', false, 'horror');
    action('54051', 'intellect', true, 'either');
    action('54053', 'agility', false, 'damage');
    sc.locationAbilities['54054'] = {
      label: '行动行动 · 移动全部裂口到当前场景', cost: 1,
      use: function (state) { var n = moveBreaches(state, '54054', Number(state.locations['54054'].breaches) || 0); return { text: '南教堂的 ' + n + ' 个裂口全部移到当前场景。' }; }
    };
    sc.locationAbilities['54055'] = {
      label: '行动 · 移动 1 个裂口，可付费额外移动', cost: 1,
      use: function (state, inv, loc) { var n = moveBreaches(state, '54055', 1); return { text: '商人区移动 ' + n + ' 个裂口。' }; }
    };
    sc.locationAbilities['54052'] = {
      label: '行动 · 躲避任意敌人；成功改为移动全部裂口', cost: 1,
      use: function (state, inv, loc, rng) {
        var enemies = (state.enemies || []).filter(function (e) { return e.health > 0; });
        if (!enemies.length) return { ok: false, msg: '场上没有敌人' };
        var e = enemies[0];
        var total = (Number(inv.agility) || 0) + Math.floor(((rng || Math.random)()) * 3);
        if (total < (Number(e.evade) || 0)) {
          inv.damage = (Number(inv.damage) || 0) + (Number(e.damage) || 0);
          inv.horror = (Number(inv.horror) || 0) + (Number(e.horror) || 0);
          return { text: '躲避 ' + (e.name || '敌人') + ' 失败，遭到攻击。' };
        }
        var n = moveBreaches(state, '54052', Number(loc.breaches) || 0);
        return { text: '躲避成功，南区的 ' + n + ' 个裂口移到当前场景。' };
      }
    };
    sc.fidelity = 'manual';
    sc.how = '官方 1:1：六个城区各有三份地点，设置时各随机移除一份，剩下两份按基础规则一版入场、一版放一边；54050/54051/54052/54053/54054/54055 的行动分别按意志 X、智力 X+1、躲避、敏捷 X、双行动移动全部、移动 1 个裂口接入。';
  })();
  /* 54056《重返黑色王座》：三张新 Cosmos、54057 第三幕与夜魇坐骑。 */
  (function install54056ReturnContent() {
    var sc = E.SCENARIOS.oa_54056;
    var base = E.SCENARIOS.oa_05325;
    if (!sc || !base) return;
    var H = E.helpers;
    function factOf(id) { return ((E.SCENARIO_FACTS || {})[id] || (E.CARDS || {})[id] || {}); }
    function living(state) { return (state.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; }); }
    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.locations = Object.assign({}, sc.locations || {});
    Object.keys(sc.locations).forEach(function (id) { if (String(id).indexOf('oa_54056_rt_') === 0) delete sc.locations[id]; });
    ['54058','54059','54060'].forEach(function (id) {
      var f = factOf(id);
      sc.locations[id] = Object.assign({}, f, {
        id:id, cardId:id, name:f.name || id, englishName:f.englishName || '', text:f.text || '',
        shroud:Number(f.shroud) || 5, clues:Number(f.clues) || 0, cluesPerInvestigator:false,
        traits:f.traits || '异界 · 虚空', inPlay:false, revealed:false, links:[], gx:null, gy:null,
        returnToCardId:id, victory:Number(f.victory) || 0
      });
    });
    sc.returnToAddedLocations = ['54058','54059','54060'];
    sc.returnToLocationCards = { '54058':'54058', '54059':'54059', '54060':'54060' };
    sc.returnToReplacedLocations = [{ id:'54057', cardId:'54057', replacedCardId:'05331' }];

    function installAct3(state) {
      if (!state.actDefs || !state.actDefs.length) state.actDefs = (sc.act || []).slice();
      var act = state.actDefs[2];
      if (!act) return;
      act.cardId = '54057'; act.id = '54057'; act.label = '场景 3 · 必须完成之事 (v. II)';
      var f = factOf('54057');
      act.text = f.text || '';
      act.action = act.action || { label: '行动 · 花费 X 线索，抽 Cosmos 并放置', cost: 1, use: null };
      act.autoAdvance = { custom: function (st) {
        var lead = living(st)[0], throne = st.locations['05335'];
        return !!(lead && throne && throne.inPlay !== false && lead.location === '05335' && (Number(throne.clues) || 0) === 0);
      } };
      act.resolutionByFlag = { bbtR2: 'R2', bbtR3: 'R3' };
      act.resolution = 'R4';
      state.flags.rt54056Act3 = true;
    }
    var baseSetup = sc.hooks.setup;
    sc.hooks.setup = function (state, payload) {
      if (baseSetup) baseSetup(state, payload);
      state.flags.bbtCosmos = (state.flags.bbtCosmos || []).concat(['54058','54059','54060']);
      // 新 Cosmos 与基础 Cosmos 一起洗；bbtShuffleCosmos 会重新随机化整个牌堆。
      var extra = ['54058','54059','54060'];
      state.flags.bbtCosmos = state.flags.bbtCosmos.filter(function (id) { return extra.indexOf(id) < 0; });
      var pool = state.flags.bbtCosmos.concat(extra);
      for (var i = pool.length - 1; i > 0; i--) { var k = Math.floor(((payload && payload.rng) || Math.random)() * (i + 1)), t = pool[i]; pool[i] = pool[k]; pool[k] = t; }
      state.flags.bbtCosmos = pool;
      installAct3(state);
      state.storyAssets = (state.storyAssets || []).filter(function (a) { return a.key !== 'bbtNightgauntSteed'; });
      if ((Number(state.flags.bbtResources) || 0) >= 2) {
        state.flags.bbtResources -= 2;
        living(state).forEach(function (p) {
          state.storyAssets.push({ key:'bbtNightgauntSteed', cardId:'54061', name:'夜魇坐骑', controller:p.id, location:p.location, health:3, maxHealth:3, exhaust:false });
        });
        state.flags.rt54056Steed = true;
        if (E.helpers.log) E.helpers.log(state, '调查员花费 2 点场景资源，每人获得 1 张夜魇坐骑；其余夜魇坐骑移出游戏。');
      }
    };
    sc.fidelity = 'manual';
    sc.how = '官方 1:1：第三幕替换为 54057《必须完成之事(版本二)》，Cosmos 加入 54058 梦魇裂隙、54059 星际深渊、54060 蜿蜒海湾；游戏开始时若场景资源 ≥2，可花 2 点让每名调查员获得夜魇坐骑。';
  })();
  Object.keys(E.SCENARIOS || {}).forEach(function (k) {
    var sc = E.SCENARIOS[k];
    (sc && sc.encounters || []).forEach(function (c) {
      var id = String(c && (c.cardId || c.id || c.key) || '');
      if (id === '05269') { c.peril = true; c.surge = true; }
      else if (id === '05270') { c.peril = true; c.surge = true; }
    });
  });
})();



