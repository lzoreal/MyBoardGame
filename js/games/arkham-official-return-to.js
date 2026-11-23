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
    oa_53048: 'oa_04205',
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
  }
  install04344Chapter(E.SCENARIOS.oa_04344);

  function mergeReturnLocations(base, ret, key) {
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

    var added = mergeReturnLocations(merged, ret, key);
    if (added.length) merged.returnToAddedLocations = added;
    merged.returnToLocationCards = {};
    (merged.returnToReplacedLocations || []).forEach(function (x) {
      merged.returnToLocationCards[String(x.cardId)] = x.id;
    });
    added.forEach(function (id) {
      var cardId = String(merged.locations[id].cardId || '');
      if (cardId) merged.returnToLocationCards[cardId] = id;
    });
    if (ret.encounters && ret.encounters.length) merged.encounters = ret.encounters;
    merged.official = ret.official || merged.official;
    merged.officialLocationCards = ret.officialLocationCards || merged.officialLocationCards;
    merged.next = null;
    if (base.next && BASE_TO_RETURN[base.next] && BASE_TO_RETURN[base.next] !== key) {
      merged.next = BASE_TO_RETURN[base.next];
    }
    E.SCENARIOS[key] = merged;
    return merged;
  }

  Object.keys(RETURN_TO_BASE).forEach(install);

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
      if (!loc) return;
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
    }
    function syncGrand(state) {
      var loc = state.locations[ids.grand];
      if (!loc) return;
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
      traits: '被遗忘. 遗迹', x: 90, y: 52, revealed: false,
      text: '强制 - 在时间石室进入场后：将放在一边的时代遗物支援附属到时间石室。在时间石室上放置1个毁灭标记。',
      links: [ids.grand, ids.sealed, ids.mosaic, ids.tomb, ids.throne, ids.snake, ids.hall], symbol: 'redHourglass', connectionSymbols: ['yellowCircle', 'blueTriangle', 'blueT']
    };

    var entryAbility = {
      label: '检查补给品（火把）：查看探索牌库顶 2 张，弃掉 1 张诡计或敌人',
      cost: 1,
      can: function (state, inv) { return hasSupply(state, inv, 'torches') ? null : '你的补给品里没有火把'; },
      use: function (state) {
        var deck = state.explorationDeck || [];
        if (!deck.length) return { ok: false, msg: '探索牌库是空的' };
        var looked = deck.splice(0, 2);
        var ix = looked.findIndex(function (x) { return x && (x.kind === 'treachery' || x.kind === 'enemy'); });
        var discarded = null;
        if (ix >= 0) discarded = looked.splice(ix, 1)[0];
        deck.push.apply(deck, looked);
        shuffle(deck);
        E.helpers.log(state, '检查补给品：查看 ' + (looked.length + (discarded ? 1 : 0)) + ' 张，弃掉 ' + (discarded ? discarded.key : '0 张'));
        return { text: discarded ? ('弃掉 ' + discarded.key + '，其余放回并混洗') : '没有可弃掉的诡计或敌人，放回并混洗' };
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
      if (loc.id === ids.sealed) out.push(sealedAbility);
      if (loc.id === ids.mosaic) out.push(mosaicAbility);
      if (loc.id === ids.tomb) out.push(tombAbility);
      if (loc.id === ids.hall) out.push(hallAction, hallFast);
      if (loc.id === ids.throne) out.push(throneAbility);
      if (loc.id === ids.grand) out.push(grandAbility);
      return out;
    };

    sc.setup = [];
    var oldSetup = sc.hooks && sc.hooks.setup;
    sc.hooks.setup = function (state, p) {
      if (oldSetup) oldSetup(state, p);
      state.flags = state.flags || {};
      Object.keys(state.locations || {}).forEach(function (id) {
        var on = id === ids.entry;
        state.locations[id].inPlay = on;
        state.locations[id].revealed = on;
      });
      state.locations[ids.entry].revealed = true;
      state.explorationDeck = [];
      EXPLORE_LOCS.forEach(function (id) { state.explorationDeck.push({ kind: 'location', id: id }); });
      shuffle(state.explorationDeck);
      state.explorationSetAside = [];
      state.storyAssets = state.storyAssets || [];
      var relic = state.storyAssets.find(function (a) { return a && a.key === 'tfa04344Relic'; });
      if (!relic) state.storyAssets.push({ key: 'tfa04344Relic', name: '时代遗物', englishName: 'Relic of Ages', location: 'setAside', attachedTo: 'setAside' });
      else { relic.location = 'setAside'; relic.attachedTo = 'setAside'; relic.controller = null; }
      state.tfaSupplies = state.tfaSupplies || { map: false, chalk: false, water: false, rope: false, torch: false, torches: false };
      syncGrand(state);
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

    add04344Hook(sc, 'explore', function (state, p) {
      if (!p || p.success !== true || !p.location) return;
      var card = String(p.location.cardId || '');
      if (card === '53024') {
        var n = Math.min(3, (state.players || []).filter(function (x) { return !x.defeated; }).length || 1);
        for (var i = 0; i < n; i++) E.helpers.spawnEnemy(state, 'tfaPitViper', ids.snake);
        E.helpers.log(state, '蛇坑：生成 ' + n + ' 个坑蝰蛇');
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
    });

    add04344Hook(sc, 'roundEnd', function (state) {
      syncThrone(state);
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

    add04344Hook(sc, 'choiceResolved', function (state, p) {
      if (!p) return;
      var inv = (state.players || []).find(function (x) { return x && String(x.id) === String(p.inv); }) || state.inv;
      if (p.id === 'rt53066MosaicTarget' && removeOneDoom(state, p.choice)) {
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
      if (e.cardId === '53079' && (Number(state.vengeance) || 0) >= 3) {
        e.aloof = false; e.hunter = true;
        E.helpers.log(state, '蛇族守卫：复仇 ≥3，失去冷漠并获得猎手');
      }
      if (e.cardId === '53078' && !state.flags.rt53078Spawning) {
        var copies = (state.victoryDisplay || []).filter(function (v) { return v && (v.id === '53078' || v.cardId === '53078'); }).length;
        if (copies > 0) {
          state.flags.rt53078Spawning = true;
          for (var i = 0; i < copies; i++) E.helpers.spawnEnemy(state, 'tfa53078', e.location);
          state.flags.rt53078Spawning = false;
          E.helpers.log(state, '复仇巨蛇：额外抽出胜利区的 ' + copies + ' 张同名敌人');
        }
      }
      if (e.cardId === '53071') {
        (state.enemies || []).filter(function (x) {
          return x && x.location === e.location && String(x.traits || '').indexOf('教徒') >= 0;
        }).forEach(function (x) {
          if (x !== e) x.doom = (Number(x.doom) || 0) + 1;
        });
      }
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
      if (key !== 'fight') return 0;
      var e = (state.enemies || []).find(function (x) { return x && x.cardId === '53072' && x.health > 0 && x.engagedWith && x.engagedWith.indexOf(inv.id) >= 0; });
      return e ? (Number(e.doom) || 0) : 0;
    };

    E.ENEMIES['tfaPitViper'] = E.ENEMIES['tfaPitViper'] || { name: '坑蝰蛇', card: '04078', cardId: '04078', fight: 3, evade: 3, health: 1, damage: 1, horror: 0, vengeance: 1, traits: '生物. 蛇族', text: '强制 - 坑蝰蛇的攻击造成伤害后：如果你未中毒，将中毒弱点放入威胁区。' };
    E.ENEMIES['tfa53071'] = { name: '兄弟会侍僧', card: '53071', cardId: '53071', fight: 3, evade: 1, health: 1, damage: 2, horror: 1, aloof: true, traits: '类人. 教徒', text: '生成 - 教徒敌人最多的地点。冷漠。进入游戏后：在其所在地点的每个其他教徒敌人上放 1 毁灭。' };
    E.ENEMIES['tfa53072'] = { name: '被窃心智', card: '53072', cardId: '53072', fight: 1, evade: 3, health: 4, damage: 2, horror: 0, retaliate: true, doomFightBonus: true, doomAtMythosEnd: true, traits: '类人. 教徒', text: '生成 - 任意无人地点。反击。其上每有 1 毁灭，战力 +1。神话阶段结束时放 1 毁灭。' };
    E.ENEMIES['tfa53077'] = { name: '廷达洛斯首领', card: '53077', cardId: '53077', fight: 4, evade: 4, health: 3, damage: 1, horror: 1, alert: true, retaliate: true, traits: '怪物. 异次元. 廷达洛斯', text: '警戒。反击。攻击后把一张非剧情支援洗回牌库并弃掉本敌人。敌影阶段结束时弃掉。' };
    E.ENEMIES['tfa53078'] = { name: '复仇巨蛇', card: '53078', cardId: '53078', fight: 2, evade: 2, health: 2, damage: 1, horror: 1, hunter: true, traits: '类人. 怪物. 蛇族', text: '猎手。抽到时同时抽出胜利区中的每张复仇巨蛇。' };
    E.ENEMIES['tfa53079'] = { name: '蛇族守卫', card: '53079', cardId: '53079', fight: 4, evade: 1, health: 5, damage: 2, horror: 0, aloof: true, traits: '构造体. 蛇族', text: '生成 - 最近的有线索地点。冷漠。未交战时所在地点隐蔽 +2。胜利区复仇 ≥3 时失去冷漠并获得猎手。' };

    var extra = [
      { key: '53071', id: '53071', name: '兄弟会侍僧', text: '生成 - 教徒敌人最多的地点。冷漠。进入游戏后：在其所在地点的每个其他教徒敌人上放 1 毁灭。', enemy: 'tfa53071', spawnAt: 'mostCultists' },
      { key: '53072', id: '53072', name: '被窃心智', text: '生成 - 任意无人地点。反击。其上每有 1 毁灭，战力 +1。神话阶段结束时放 1 毁灭。', enemy: 'tfa53072', spawnAnyEmpty: true },
      { key: '53073', id: '53073', name: '来自另一个时间', text: '显现 - 检定智力(4)。在场上每个教徒敌人上尽可能均匀地放置 X 毁灭。X 为你失败的差额。若失败且场上没有教徒敌人，改为从遭遇牌库和弃牌堆搜寻一个教徒敌人并抽出。', effect: 'rt53073FromAnotherTime' },
      { key: '53074', id: '53074', name: '怨恨的荒野', text: '显现 - 受到 1 点恐惧，将怨恨的荒野附属到最近的没有同名附属的地点上。在附属地点成功探索后：将其放入胜利区。', effect: 'rt53074ResentfulWilds' },
      { key: '53075', id: '53075', name: '周密计划', text: '险境。显现 - 你必须选择一项：失去 2 个行动；或将遭遇牌库顶牌洗入探索牌库。', effect: 'rt53075BestLaidPlans' },
      { key: '53076', id: '53076', name: '时间线融合', text: '显现 - 弃掉你的牌库顶 5 张牌。你每有一张手牌与其中一张同名，弃掉该手牌并失去 1 个行动。此效果弃掉的弱点洗回牌库。', effect: 'rt53076MergingTimelines' },
      { key: '53077', id: '53077', name: '廷达洛斯首领', text: '警戒。反击。攻击你后：把你控制的一张非剧情支援洗回牌库，将其伤害和恐惧移到你身上，弃掉本敌人。敌影阶段结束时弃掉本敌人。', enemy: 'tfa53077' },
      { key: '53078', id: '53078', name: '复仇巨蛇', text: '猎手。抽到此卡时：同时抽出胜利区中的每张复仇巨蛇。', enemy: 'tfa53078' },
      { key: '53079', id: '53079', name: '蛇族守卫', text: '生成 - 最近的有线索地点。冷漠。未交战时所在地点隐蔽 +2。胜利区复仇 ≥3 时失去冷漠并获得猎手。', enemy: 'tfa53079', spawnAt: 'nearestClues' },
      { key: '53080', id: '53080', name: '伊格之怒', text: '显现 - 检定意志(2)，胜利区每有 1 点复仇难度 +1。失败则放置一张放在一边的中毒弱点到你的威胁区；若不能，受到 2 点伤害。', effect: 'rt53080WrathOfYig' }
    ];
    var existing = (sc.encounters || []).filter(function (c) { return extra.every(function (x) { return x.key !== c.key; }); });
    sc.encounters = existing.concat(extra);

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
          if (drawn) E.helpers.resolveEncounterCard(state, drawn, rng || Math.random, inv);
          return;
        }
        for (var i = 0; i < fail; i++) { var e = cultists[i % cultists.length]; e.doom = (Number(e.doom) || 0) + 1; }
        E.helpers.log(state, '来自另一个时间：在教徒敌人上放置 ' + fail + ' 个毁灭');
      });
    });
    E.registerEncounterEffect('rt53074ResentfulWilds', function (state, card, rng, inv) {
      E.helpers.takeHorror(state, inv, 1);
      var copy = 0; var placed = state.flags.rt53074Copies || [];
      var pool = Object.keys(state.locations).filter(function (id) {
        var l = state.locations[id];
        return l && placed.indexOf(id) < 0;
      });
      pool.sort(function (a, b) {
        var A = state.locations[a], B = state.locations[b];
        return (A.inPlay === false ? 1 : 0) - (B.inPlay === false ? 1 : 0);
      });
      if (pool.length) {
        placed.push(pool[0]); state.flags.rt53074Copies = placed;
        E.helpers.log(state, '怨恨的荒野附属到 ' + state.locations[pool[0]].name);
      }
    });
    E.registerEncounterEffect('rt53075BestLaidPlans', function (state, card, rng, inv) {
      queueChoice(state, 'rt53075Choice', inv, '周密计划：选择一项', [
        { key: 'actions', label: '失去 2 个行动' },
        { key: 'shuffle', label: '将遭遇牌库顶牌洗入探索牌库' }
      ]);
    });
    E.registerEncounterEffect('rt53076MergingTimelines', function (state, card, rng, inv) {
      var top = (inv.deck || []).splice(0, 5);
      var names = top.map(function (id) { return (E.CARDS[id] || {}).name || id; });
      var lost = 0;
      (inv.hand || []).slice().forEach(function (id) {
        var n = (E.CARDS[id] || {}).name || id;
        if (names.indexOf(n) >= 0) {
          var ix = inv.hand.indexOf(id); if (ix >= 0) { inv.hand.splice(ix, 1); inv.discard.push(id); lost++; }
        }
      });
      inv.actions = Math.max(0, (Number(inv.actions) || 0) - lost);
      top.forEach(function (id) { if ((E.CARDS[id] || {}).type === 'weakness') inv.deck.push(id); });
      E.helpers.log(state, '时间线融合：弃掉牌库顶 5 张，弃手牌 ' + lost + ' 张并失去 ' + lost + ' 行动');
    });
    E.registerEncounterEffect('rt53080WrathOfYig', function (state, card, rng, inv) {
      var diff = 2 + Math.min(9, (Number(state.vengeance) || 0));
      E.helpers.runTestThen(state, 'will', diff, rng || Math.random, { inv: inv }, function (ok) {
        if (ok) return;
        inv.threats = inv.threats || [];
        if (!inv.threats.some(function (t) { return t && t.id === '53080b'; })) {
          inv.threats.push({ id: '53080b', name: '中毒', type: 'weakness', text: '显现 - 受到 1 点伤害。' });
          E.helpers.log(state, '伊格之怒：中毒弱点进入威胁区');
        } else {
          E.helpers.takeDamage(state, inv, 2);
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

  E.returnToBaseMap = RETURN_TO_BASE;
})();
