/* 平行调查员剧本手工化：Relics of the Past (90065) */
(function () {
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var s = E.SCENARIOS.oa_90065;
  if (!s) return;

  var L = {
    hall: 'oa_90065_90072',
    passage: 'oa_90065_90070',
    chamber: 'oa_90065_90071'
  };

  Object.assign(s, {
    fidelity: 'manual',
    how: '官方卡面手工化：探索牌堆、三处遗迹地点、四件古代遗物、坑洞原住民与复仇往昔均已接入；补给品检查按简化选项处理。',
    start: L.hall,
    startLabel: '进入古代石厅',
    canResign: true,
    winOnFinalAct: false,
    resignAt: [L.hall],
    resignMark: true,
    resignResolution: 'R1',
    winText: '你带着古代遗物逃出了崩塌的遗迹。',
    resolutions: {
      R1: { win: true, text: '你带着尽可能多的古代遗物逃出了遗迹。' },
      R2: { win: false, text: '遗迹吞没了你们，遗物仍留在黑暗里。' }
    }
  });

  s.locations = {
    [L.hall]: {
      id: L.hall, cardId: '90072', name: '古代石厅', clues: 2, shroud: 3,
      traits: '古代. 遗迹', x: 50, y: 50, revealed: true, inPlay: true,
      text: '<b>强制</b> - 当毁灭标记被放置在古代石厅上时：将遭遇牌库顶的牌洗入探索牌库。位于该地点的调查员可以花费3资源来取消该效果。',
      links: [L.passage]
    },
    [L.passage]: {
      id: L.passage, cardId: '90070', name: '秘密通道', clues: 1, shroud: 5,
      traits: '古代. 遗迹', x: 22, y: 50, revealed: false, inPlay: false,
      text: '<b>显现</b> - 如果秘密通道与你的所在地点相连，则将本卡牌和放在一旁的内部密室放置入场。否则将此牌洗回探索牌库。<br><b>强制</b> - 当你进入秘密通道时：如果你带有指南针，发现秘密通道的1个线索。',
      links: [L.hall, L.chamber]
    },
    [L.chamber]: {
      id: L.chamber, cardId: '90071', name: '内部密室', clues: 2, shroud: 4,
      traits: '失落. 遗迹', x: 84, y: 50, revealed: false, inPlay: false,
      text: '[action]花费X个线索：揭示探索牌库顶的X张牌。抽取其中一张非地点卡牌；如果你带有粉笔，可以再抽取一张非地点卡牌。将其余卡牌洗回探索牌库。',
      links: [L.passage]
    }
  };

  s.enemies = {
    relicDweller: {
      card: '90066b', name: '坑洞原住民', fight: 3, evade: 3, health: 6, healthBonusPerInvestigator: 1,
      damage: 2, horror: 1, hunter: true, retaliate: true, elite: true,
      traits: '生物. 精英',
      text: '猎手。反击。生成：与蒙特雷·杰克交战。生命 +1/人。胜利区每有1点复仇，攻击 +1（最多+3）。'
    }
  };
  if (E.registerContent) E.registerContent({ enemies: s.enemies });

  s.encounters = [
    {
      key: 'oa_t_90065_90077', name: '复仇往昔', cardId: '90077',
      text: '险境。显现：每个古代支援的控制者选择受到1点伤害或1点恐惧，或将该支援洗回探索牌库。结算后洗回探索牌库。',
      ops: [{ k: 'relicCurse' }]
    },
    { key: 'oa_g_90065_1', name: '低语', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } } }
  ];

  var RELICS = {
    '90073': { name: '玉石鳄鱼', trait: '道具. 遗物. 古代', cost: '受到2点伤害或放1毁灭' },
    '90074': { name: '黑曜石虎', trait: '道具. 遗物. 古代', cost: '最近敌人攻击或放1毁灭' },
    '90075': { name: '黄水晶蛇', trait: '道具. 遗物. 古代', cost: '中毒则1直接伤害' },
    '90076': { name: '绿松石鹰', trait: '道具. 遗物. 古代', cost: '受到2点恐惧或放1毁灭' }
  };

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function groupPay(state, need) {
    var left = Number(need) || 0;
    var ps = (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    for (var i = 0; i < ps.length && left > 0; i++) {
      var take = Math.min(left, Number(ps[i].clues) || 0);
      ps[i].clues = (Number(ps[i].clues) || 0) - take;
      left -= take;
    }
    return left === 0;
  }

  function totalClues(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; })
      .reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
  }

  function placeLocation(state, id) {
    var loc = state.locations[id];
    if (!loc) return;
    loc.inPlay = true;
    loc.revealed = true;
    if (id === L.passage) {
      state.locations[L.chamber].inPlay = true;
      state.locations[L.chamber].revealed = true;
    }
    loc.links = id === L.passage ? [L.hall, L.chamber] : [L.passage];
  }

  function explore(state, inv) {
    var deck = state.flags.relicDeck || [];
    var cardId = deck.shift();
    state.flags.relicDeck = deck;
    if (!cardId) {
      E.helpers.log(state, '探索牌库已经空了。');
      return { text: '探索牌库已经空了' };
    }
    if (cardId === '90070' || cardId === '90071') {
      placeLocation(state, cardId === '90070' ? L.passage : L.chamber);
      inv.location = cardId === '90070' ? L.passage : L.chamber;
      state.locations[inv.location].revealed = true;
      if (cardId === '90070' && state.flags.relicCompass) inv.clues = (inv.clues || 0) + 1;
      E.helpers.log(state, '你发现了' + state.locations[inv.location].name + '。');
      return { text: '发现地点：' + state.locations[inv.location].name };
    }
    if (RELICS[cardId]) {
      var rel = RELICS[cardId];
      state.storyAssets.push({
        key: 'relic_' + cardId, cardId: cardId, name: rel.name, controller: inv.id,
        location: inv.location, traits: rel.trait, victory: true, relic: true
      });
      if (cardId === '90073') { E.helpers.takeDamage(state, inv, 2, { direct: true }); }
      else if (cardId === '90076') { E.helpers.takeHorror(state, inv, 2, { direct: true }); }
      else if (cardId === '90075' && state.flags.relicPoisoned) { E.helpers.takeDamage(state, inv, 1, { direct: true }); }
      E.helpers.log(state, inv.name + ' 取得了' + rel.name + '。');
      return { text: '取得遗物：' + rel.name };
    }
    if (cardId === '90066b') {
      E.helpers.spawnEnemy(state, 'relicDweller', inv.location);
      E.helpers.log(state, '坑洞原住民从黑暗中爬出。');
      return { text: '坑洞原住民出现' };
    }
    if (cardId === '90077') {
      (state.storyAssets || []).forEach(function (sa) {
        if (!sa.relic) return;
        var owner = (state.players || []).filter(function (p) { return p.id === sa.controller; })[0];
        if (owner) E.helpers.takeHorror(state, owner, 1, { direct: true });
      });
      state.flags.relicDeck.push('90077');
      E.helpers.log(state, '复仇往昔：每件古代遗物的控制者受到1点恐惧。');
      return { text: '复仇往昔' };
    }
    return { text: '探索没有结果' };
  }

  s.hooks = s.hooks || {};
  s.hooks.setup = function (state) {
    state.flags.relicDeck = shuffle(['90070', '90071', '90073', '90074', '90075', '90076', '90066b', '90077']);
    state.flags.relicCompass = true;
    state.flags.relicPoisoned = false;
    state.locations[L.hall].inPlay = true;
    state.locations[L.hall].links = [L.passage];
    state.locations[L.passage].inPlay = false;
    state.locations[L.chamber].inPlay = false;
    state.locations[L.passage].links = [L.hall, L.chamber];
    state.locations[L.chamber].links = [L.passage];
    state.players.forEach(function (p) { p.location = L.hall; });
    state.agenda.max = 4 + (state.players || []).length;
    state.act.clues = 4;
    state.act.stage = 1;
  };

  s.hooks.explore = function (state, payload) {
    return explore(state, payload.inv || state.inv);
  };

  s.act[0] = Object.assign(s.act[0], {
    cardId: '90068', name: '崩塌的遗迹', clues: 4, autoAdvance: false,
    text: '[action]如果所在地点没有线索：探索，抽取探索牌堆顶一张牌。目标：全员位于内部密室后，共同花费4线索推进。',
    action: {
      label: '探索遗迹',
      cost: 1,
      can: function (state, inv) {
        var alive = (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
        var atChamber = alive.length && alive.every(function (p) { return p.location === L.chamber; });
        if (atChamber && totalClues(state) >= 4) return null;
        var loc = state.locations[inv.location] || {};
        if (loc.clues) return '本地点的线索尚未发现完';
        if (!(state.flags.relicDeck || []).length) return '探索牌库已经空了';
        return null;
      },
      use: function (state, inv) {
        var alive = (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
        var atChamber = alive.length && alive.every(function (p) { return p.location === L.chamber; });
        if (atChamber && totalClues(state) >= 4) {
          groupPay(state, 4);
          state.flags.relicInnerReady = true;
          E.helpers.log(state, '你们在内部密室合力破解了遗迹的机关。');
          E.helpers.advanceAct(state);
          return { text: '推进到逃出生天' };
        }
        return explore(state, inv);
      }
    }
  });

  s.act[1] = Object.assign(s.act[1], {
    cardId: '90069', name: '逃出生天', autoAdvance: false,
    text: '目标：带上尽可能多的古代遗物，所有存活调查员撤退后推进。'
  });

  s.agenda[0] = Object.assign(s.agenda[0], {
    cardId: '90066a', name: '别的什么正在苏醒……', doom: 4,
    text: '*毁灭阈值 +1/人。强制：本密谋推进时不移除地点上的毁灭。'
  });
  s.agenda[1] = Object.assign(s.agenda[1], {
    cardId: '90067', name: '遗物守卫', doom: 12,
    text: '*毁灭阈值 +1/人。强制：调查员被击败时，其古代支援洗回探索牌库。'
  });

  E.helpers.log = E.helpers.log || function () {};

  /* ------------------------------------------------------------------ */
  /* Core 2026 · 烈火渐起 (12105)                                        */
  /* ------------------------------------------------------------------ */
  var sf = E.SCENARIOS.oa_12105;
  if (!sf) return;

  var FL = {
    friend: 'oa_12105_12113',
    dorm: 'oa_12105_12117',
    square: 'oa_12105_12116',
    orne: 'oa_12105_12120',
    science: 'oa_12105_12118',
    observatory: 'oa_12105_12119'
  };

  var FLAME_ENEMIES = {
    flameServant: {
      card: '12114', name: '烈焰仆从', fight: 4, evade: 4, health: 5,
      damage: 2, horror: 2, hunter: true, retaliate: true, elite: true, boss: true,
      preyStat: 'agility', traits: '类人. 精英',
      text: '猎手。猎物（敏捷最低）。反击。'
    },
    flameChanter: {
      card: '12121', name: '烈焰领唱', fight: 2, evade: 2, health: 2,
      damage: 1, horror: 0, retaliate: true, traits: '类人. 异教徒',
      text: '反击。'
    },
    hellHound: {
      card: '12122', name: '地狱猎犬', fight: 2, evade: 4, health: 3,
      damage: 1, horror: 1, hunter: true, traits: '生物. 怪物',
      text: '猎手。攻击后弃掉目标控制的一张支援。'
    },
    bystander: {
      card: '12123', name: '旁人', fight: 1, evade: 1, health: 1,
      damage: 1, horror: 0, traits: '类人. 平民',
      text: '厄运降临：被击败时在当前议程放置 1 个毁灭标记。'
    },
    mutant: {
      card: '12132', name: '突变实验体', fight: 3, evade: 3, health: 3,
      damage: 1, horror: 1, traits: '生物. 突变',
      text: '被击败时，其所在地点的每位调查员受到 1 点恐惧。'
    }
  };
  if (E.registerContent) E.registerContent({ enemies: FLAME_ENEMIES });

  function living(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
  }

  function groupClues(state) {
    return living(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
  }

  function payGroup(state, need) {
    var left = Math.max(0, Number(need) || 0);
    living(state).forEach(function (p) {
      if (left <= 0) return;
      var take = Math.min(left, Number(p.clues) || 0);
      p.clues = (Number(p.clues) || 0) - take;
      left -= take;
    });
    return left === 0;
  }

  function fireList(state) {
    state.attachments = state.attachments || [];
    return state.attachments.filter(function (a) {
      return a && a.cardId === '12129' && a.targetType === 'location';
    });
  }

  function firesAt(state, locId) {
    return fireList(state).filter(function (a) { return String(a.targetId) === String(locId); }).length;
  }

  function nearestNoFire(state, from) {
    var seen = {};
    var queue = [from];
    while (queue.length) {
      var id = queue.shift();
      if (!id || seen[id]) continue;
      seen[id] = true;
      if (!firesAt(state, id)) return id;
      var loc = state.locations[id];
      loc.links.forEach(function (nid) {
        var nl = state.locations[nid];
        if (nl && nl.inPlay !== false) queue.push(nid);
      });
    }
    return from;
  }

  function addFire(state, locId) {
    var target = nearestNoFire(state, locId || FL.friend);
    state.attachments = state.attachments || [];
    state.attachments.push({
      cardId: '12129', name: '着火了！', targetType: 'location', targetId: target
    });
    E.helpers.log(state, '「着火了！」附属到' + (state.locations[target] ? state.locations[target].name : target));
    return target;
  }

  function removeFires(state, count) {
    var fires = fireList(state);
    var removed = 0;
    while (removed < count && fires.length) {
      var a = fires.pop();
      state.attachments = state.attachments.filter(function (x) { return x !== a; });
      removed += 1;
    }
    return removed;
  }

  function fireDamage(state) {
    Object.keys(state.locations || {}).forEach(function (id) {
      var loc = state.locations[id];
      if (!loc || loc.inPlay === false || !firesAt(state, id)) return;
      (state.players || []).forEach(function (p) {
        if (!p.defeated && !p.resigned && p.location === id) {
          E.helpers.takeDamage(state, p, 1, { direct: true });
        }
      });
      (state.enemies || []).forEach(function (e) {
        if (e.health > 0 && e.location === id && !e.elite) E.helpers.damageEnemy(state, e, 1);
      });
    });
  }

  function place(state, id) {
    var loc = state.locations[id];
    if (!loc) return;
    loc.inPlay = true;
    loc.revealed = true;
  }

  sf.fidelity = 'manual';
  sf.how = '官方卡面手工化：朋友的房间开局，三幕逐个放出校园地点；烈焰仆从按幕生成/移出/再生成，着火了！以地点附属结算调查阶段末伤害，旁人/突变实验体/地狱猎犬/烈焰领唱与议程背面均已接入。场景卡难度按简化检定处理。';
  sf.start = FL.friend;
  sf.startLabel = '进入朋友的房间';
  sf.boss = {
    key: 'flameServant', loc: FL.dorm, spawnStage: 2,
    spawnText: '烈焰仆从在宿舍现身'
  };
  sf.bossResolveOnDefeat = true;
  sf.winOnFinalAct = false;
  sf.canResign = false;
  sf.resignMark = false;
  sf.winText = '烈焰仆从倒下，校园的火势终于被压住。';
  sf.loseText = '火焰吞没了校园，你们没能救出阿米蒂奇博士。';

  sf.locations[FL.friend].clues = 2;
  sf.locations[FL.friend].inPlay = true;
  sf.locations[FL.friend].revealed = true;
  sf.locations[FL.friend].links = [FL.dorm];
  sf.locations[FL.dorm].links = [FL.friend, FL.square];
  sf.locations[FL.square].links = [FL.dorm, FL.orne];
  sf.locations[FL.orne].links = [FL.square, FL.science];
  sf.locations[FL.science].links = [FL.orne, FL.observatory];
  sf.locations[FL.observatory].links = [FL.science];
  [FL.dorm, FL.square, FL.orne, FL.science, FL.observatory].forEach(function (id) {
    sf.locations[id].inPlay = false;
    sf.locations[id].revealed = false;
  });

  sf.encounters = [
    { key: 'flameFire', cardId: '12129', name: '着火了！', type: 'treachery', effect: 'flameFire',
      text: '显现：将着火了！附属到最近且没有着火了！的地点。' },
    { key: 'flameSmoke', cardId: '12130', name: '有毒烟雾', type: 'treachery',
      test: { stat: 'will', difficulty: 3, failPerPoint: { damage: 1 } } },
    { key: 'flameMutation', cardId: '12131', name: '突变！', type: 'treachery', effect: 'flameMutation',
      text: '显现：意志(2)；本地有敌人则难度 +2。失败受到 2 点伤害，或本地每人 1 点恐惧。' },
    { key: 'flameChanter', cardId: '12121', name: '烈焰领唱', type: 'enemy' },
    { key: 'hellHound', cardId: '12122', name: '地狱猎犬', type: 'enemy' },
    { key: 'bystander', cardId: '12123', name: '旁人', type: 'enemy' },
    { key: 'mutant', cardId: '12132', name: '突变实验体', type: 'enemy' }
  ];

  if (E.registerEncounterEffect) {
    E.registerEncounterEffect('flameFire', function (state, card, rng, inv) {
      addFire(state, inv.location);
    });
    E.registerEncounterEffect('flameMutation', function (state, card, rng, inv) {
      var diff = 2 + (E.helpers.enemiesAt(state, inv.location).length ? 2 : 0);
      E.helpers.runTestThen(state, 'will', diff, rng, { inv: inv }, (ok) => {
      if (ok) return;
      if ((Number(inv.damage) || 0) + 2 < inv.maxHealth) {
        E.helpers.takeDamage(state, inv, 2, { direct: true });
      } else {
        living(state).filter(function (p) { return p.location === inv.location; })
          .forEach(function (p) { E.helpers.takeHorror(state, p, 1, { direct: true }); });
      }
      });
    });
  }

  sf.act[0] = Object.assign(sf.act[0], {
    cardId: '12109', name: '有烟处……', clues: 2, autoAdvance: false,
    text: '一轮结束时，调查员可以共同花费 2 线索推进。',
    action: {
      label: '共同花费2线索：放出宿舍与广场', cost: 1,
      can: function (state) { return groupClues(state) < 2 ? '全队线索不足 2' : null; },
      use: function (state) {
        payGroup(state, 2);
        E.helpers.log(state, '你们循着烟味冲出朋友的房间。');
        E.helpers.advanceAct(state);
        return { text: '发现宿舍与大学广场' };
      }
    }
  });

  sf.act[1] = Object.assign(sf.act[1], {
    cardId: '12110', name: '逃出宿舍', clues: 0,
    autoAdvance: {
      custom: function (state) {
        var alive = living(state);
        return alive.length > 0 && alive.every(function (p) { return p.location === FL.square; });
      }
    },
    text: '目标：每位未被击败的调查员都在大学广场时推进。'
  });

  sf.act[2] = Object.assign(sf.act[2], {
    cardId: '12111', name: '寻找阿米蒂奇博士', clues: 3, autoAdvance: false,
    text: '一轮结束时，位于奥恩图书馆的调查员可以共同花费 3 线索推进。',
    action: {
      label: '在奥恩图书馆共同花费3线索', cost: 1,
      can: function (state, inv) {
        if (inv.location !== FL.orne) return '必须位于奥恩图书馆';
        return groupClues(state) < 3 ? '全队线索不足 3' : null;
      },
      use: function (state) {
        payGroup(state, 3);
        E.helpers.log(state, '你们在奥恩图书馆找到了阿米蒂奇博士留下的笔记。');
        E.helpers.advanceAct(state);
        return { text: '找到阿米蒂奇博士的线索' };
      }
    }
  });

  sf.act[3] = Object.assign(sf.act[3], {
    cardId: '12112', name: '炽热辉煌', clues: 0, autoAdvance: false,
    text: '快速：共同花费 1/人线索，对你所在地点的一个敌人造成 1/人伤害。目标：击败烈焰仆从。',
    action: {
      label: '快速：花线索灼伤所在地点的敌人', cost: 0,
      can: function (state, inv) {
        var boss = (state.enemies || []).filter(function (e) {
          return e.key === 'flameServant' && e.health > 0 && e.location === inv.location;
        })[0];
        if (!boss) return '烈焰仆从不在你所在地点';
        return groupClues(state) < living(state).length ? '全队线索不足 1/人' : null;
      },
      use: function (state, inv) {
        var per = living(state).length;
        payGroup(state, per);
        var boss = (state.enemies || []).filter(function (e) {
          return e.key === 'flameServant' && e.health > 0 && e.location === inv.location;
        })[0];
        if (boss) E.helpers.damageEnemy(state, boss, per);
        return { text: '线索化作火焰，灼伤了烈焰仆从' };
      }
    }
  });

  sf.agenda[0] = Object.assign(sf.agenda[0], {
    cardId: '12106', name: '宵禁时分', label: '议程 · 宵禁时分', doom: 3, terminal: false, lose: false,
    text: '[action] 谈判：智力(2)；成功弃掉本地一个旁人。'
  });
  sf.agenda[1] = Object.assign(sf.agenda[1], {
    cardId: '12107', name: '火起', label: '议程 · 火起', doom: 5, terminal: false, lose: false,
    text: '[action] 谈判：智力(2)；成功弃掉本地一个旁人。'
  });
  sf.agenda[2] = Object.assign(sf.agenda[2], {
    cardId: '12108', name: '野火遍地', label: '议程 · 野火遍地', doom: 10, terminal: true, lose: true,
    text: '强制：毁灭放置后，队长抽取遭遇牌库顶的着火了！'
  });

  sf.hooks = sf.hooks || {};

  sf.enemies = Object.assign(sf.enemies || {}, { flameServant: FLAME_ENEMIES.flameServant });

  function flameCurfewParley(state, inv) {
    var here = (state.enemies || []).filter(function (e) {
      return e && e.health > 0 && e.location === inv.location && /旁人/.test(String(e.name || ''));
    });
    if (!here.length) return { ok: false, msg: '你所在地点没有旁人' };
    var target = here[0];
    E.helpers.runTestThen(state, 'int', 2, Math.random, { inv: inv }, function (ok) {
      if (!ok) return;
      if (target.health > 0) E.helpers.defeatEnemy(state, target);
      E.helpers.log(state, inv.name + ' 谈判成功，弃掉了 ' + target.name + '。');
    });
    return { ok: true };
  }

  [sf.agenda[0], sf.agenda[1]].forEach(function (a) {
    a.action = {
      label: '行动：谈判（智力 2）弃掉本地一个旁人', cost: 1,
      can: function (state, inv) {
        return (state.enemies || []).some(function (e) {
          return e && e.health > 0 && e.location === inv.location && /旁人/.test(String(e.name || ''));
        }) ? null : '你所在地点没有旁人';
      },
      use: function (state, inv) { return flameCurfewParley(state, inv); }
    };
  });

  sf.locationAbilities = sf.locationAbilities || {};
  sf.locationAbilities[FL.friend] = {
    label: '行动：交战一个连接地点的敌人，将其拉到这里', cost: 1, provokesAoO: false,
    can: function (state, inv) {
      var loc = state.locations[inv.location];
      var links = (loc && loc.links) || [];
      return (state.enemies || []).some(function (e) {
        return e && e.health > 0 && links.indexOf(e.location) >= 0;
      }) ? null : '连接地点没有敌人';
    },
    use: function (state, inv) {
      var loc = state.locations[inv.location];
      var links = (loc && loc.links) || [];
      var list = (state.enemies || []).filter(function (e) {
        return e && e.health > 0 && links.indexOf(e.location) >= 0;
      });
      state.pendingChoice = {
        id: 'flame-friend-engage', inv: inv.id, invName: inv.name,
        title: '朋友的房间：交战', text: '选择一个连接地点的敌人，移动到本地点并与你交战。',
        options: list.map(function (e) { return { key: e.id, label: e.name }; })
      };
      return { text: '选择一个连接地点的敌人' };
    }
  };

  sf.hooks.choiceResolved = function (state, p) {
    if (!p || p.id !== 'flame-friend-engage') return;
    var inv = (state.players || []).filter(function (x) { return x.id === p.inv; })[0] || state.inv;
    var e = (state.enemies || []).filter(function (x) { return x.id === p.choice; })[0];
    if (!inv || !e || e.health <= 0) return;
    e.location = inv.location;
    e.exhausted = false;
    e.engaged = true;
    e.engagedWith = [inv.id];
    inv.engagedWith = (inv.engagedWith || []).filter(function (id) { return id !== e.id; }).concat([e.id]);
    E.helpers.log(state, e.name + ' 被拖进朋友的房间，与 ' + inv.name + ' 交战。');
  };

  sf.setup = [
    { op: 'log', text: '开局：全员在朋友的房间；宿舍、大学广场、奥恩图书馆、科技馆、沃伦天文台放在一边；烈焰仆从放在一边，第 3 幕结束时才登场。' }
  ];
  sf.how = '官方流程：从朋友的房间出发，第一幕在朋友的房间凑 2 线索；第二幕开放宿舍与大学广场，朋友的房间起火；'
    + '第三幕烈焰仆从退入暗处，开放奥恩图书馆、科技馆与沃伦天文台；'
    + '第四幕阿米蒂奇博士加入，烈焰仆从在大学广场现身、广场燃起大火，击败他即胜利。'
    + '议程 1/2 各可用 1 行动谈判（智力 2）弃掉所在地点的一个旁人；「着火了！」附属地点在回合末烧伤调查员与非精英敌人。';

  sf.hooks.setup = function (state) {
    state.flags.flameBossAside = false;
    state.flags.flameOrneDraw = false;
    state.flags.flameDormHeal = false;
    state.flags.flameObsRound = 0;
    state.flags.flameSquareRound = 0;
    state.attachments = (state.attachments || []).filter(function (a) { return a.cardId !== '12129'; });
    state.players.forEach(function (p) { p.location = FL.friend; });
    Object.keys(state.locations).forEach(function (id) {
      state.locations[id].inPlay = id === FL.friend;
      state.locations[id].revealed = id === FL.friend;
      if (state.locations[id].links) state.locations[id].links = state.locations[id].links.slice();
    });
    state.locations[FL.friend].clues = 2;
    state.act.stage = 1;
    state.act.clues = 2;
    state.act.cardId = '12109';
    state.act.label = sf.act[0].label;
    state.agenda.stage = 1;
    state.agenda.doom = 0;
    state.agenda.max = 3;
    state.agenda.label = sf.agenda[0].label;
    state.agenda.cardId = '12106';
    sf.canResign = false;
  };

  sf.hooks.actAdvanced = function (state, payload) {
    if (!payload || !payload.stage) return;
    if (payload.stage === 2) {
      place(state, FL.dorm);
      place(state, FL.square);
      addFire(state, FL.friend);
      E.helpers.log(state, '宿舍与大学广场进入游戏；朋友的房间起火。');
    } else if (payload.stage === 3) {
      state.enemies = (state.enemies || []).filter(function (e) { return e.key !== 'flameServant'; });
      state.flags.flameBossAside = true;
      state.enemies = [];
      state.attachments = (state.attachments || []).filter(function (a) {
        return !(a.cardId === '12129' && String(a.targetId) === FL.friend);
      });
      state.locations[FL.friend].inPlay = false;
      state.locations[FL.friend].revealed = false;
      place(state, FL.orne);
      place(state, FL.science);
      place(state, FL.observatory);
      E.helpers.log(state, '烈焰仆从退入暗处；剩下的三处校园地点开放。');
    } else if (payload.stage === 4) {
      var lead = living(state)[0] || state.players[0];
      state.storyAssets.push({
        key: 'flameHenry', cardId: '12115', name: '亨利·阿米蒂奇', controller: lead.id,
        location: lead.location, ally: true, noSlot: true, story: true,
        text: '剧情支援。本场冒险期间不占据盟友槽位。'
      });
      E.helpers.spawnEnemy(state, 'flameServant', FL.square);
      state.flags.flameBossAside = false;
      state.locations[FL.square].clues = 3 * Math.max(1, living(state).length);
      for (var i = 0; i < Math.max(1, living(state).length); i++) addFire(state, FL.square);
      sf.canResign = true;
      E.helpers.log(state, '阿米蒂奇博士加入你们；烈焰仆从在大学广场现身，广场燃起大火。');
    }
  };

  sf.hooks.agendaAdvanced = function (state, payload) {
    if (!payload) return;
    if (payload.stage === 2 && payload.from === 1) {
      const waitCurfew = living(state).slice();
      const nextCurfew = () => {
        const p = waitCurfew.shift();
        if (!p) return;
        E.helpers.runTestThen(state, 'will', 3, Math.random, { inv: p }, (ok) => {
          if (!ok) E.helpers.takeHorror(state, p, 1, { direct: true });
          nextCurfew();
        });
      };
      nextCurfew();
      E.helpers.log(state, '宵禁时分背面：每位调查员意志(3)，失败受到 1 点恐惧。');
    } else if (payload.stage === 3 && payload.from === 2) {
      removeFires(state, 4);
      const waitFire = living(state).slice();
      const nextFire = () => {
        const p = waitFire.shift();
        if (!p) return;
        E.helpers.runTestThen(state, 'agility', 3, Math.random, { inv: p }, (ok) => {
          if (!ok) E.helpers.takeDamage(state, p, 1, { direct: true });
          nextFire();
        });
      };
      nextFire();
      E.helpers.log(state, '火起背面：弃掉 4 张着火了！；每位调查员敏捷(3)，失败受到 1 点伤害。');
    } else if (payload.terminal) {
      living(state).forEach(function (p) {
        E.helpers.takeDamage(state, p, 99, { direct: true });
        if (p.trauma) p.trauma.physical = (Number(p.trauma.physical) || 0) + 1;
      });
      E.helpers.endGame(state, 'lose', sf.loseText);
    }
  };

  sf.hooks.enemyPhaseStart = function (state) {
    if (state.phase === 'ended') return;
    fireDamage(state);
    if (state.phase !== 'ended') E.helpers.log(state, '调查阶段结束：着火了！的地点结算火焰伤害。');
  };

  sf.hooks.enemyDefeated = function (state, payload) {
    var e = payload && payload.enemy;
    if (!e) return;
    if (e.key === 'bystander') {
      E.helpers.addDoom(state, 1);
      E.helpers.log(state, '旁人倒下，厄运降临：议程 +1 毁灭。');
    } else if (e.key === 'mutant') {
      living(state).filter(function (p) { return p.location === e.location; })
        .forEach(function (p) { E.helpers.takeHorror(state, p, 1, { direct: true }); });
    } else if (e.key === 'flameServant' && state.act.stage === 4 && state.phase !== 'ended') {
      state.enemies = (state.enemies || []).filter(function (x) { return x !== e; });
      E.helpers.endGame(state, 'win', sf.winText);
    }
  };

  sf.hooks.investigate = function (state, payload) {
    if (!payload || !payload.success || !payload.location) return;
    var inv = payload.inv || state.inv;
    if (!inv) return;
    if (payload.location.id === FL.science) {
      var hand = inv.hand || [];
      if (hand.length) {
        var ix = Math.floor(Math.random() * hand.length);
        var card = hand.splice(ix, 1)[0];
        if (inv.discard) inv.discard.push(card);
        E.helpers.log(state, inv.name + ' 在科技馆被迫弃掉 1 张手牌。');
      }
    } else if (payload.location.id === FL.observatory) {
      var r = Number(state.round) || 1;
      if (state.flags.flameObsRound !== r) {
        state.flags.flameObsRound = r;
        E.helpers.drawCards(state, inv, 1);
        E.helpers.log(state, inv.name + ' 在天文台观测星图，抽取 1 张卡。');
      }
    }
  };

  sf.hooks.roundEnd = function (state) {
    state.flags.flameObsRound = 0;
  };

  sf.locationAbilitiesFor = function (state, loc, inv) {
    if (!loc || !inv) return [];
    var list = [];
    if (firesAt(state, loc.id) > 0) {
      list.push({
        label: '行动：扑灭着火了！（敏捷3）', cost: 1,
        use: function (st, iv, lc) {
          E.helpers.runTestThen(st, 'agility', 3, Math.random, { inv: iv }, (ok) => {
if (ok) {
            var a = fireList(st).filter(function (x) { return String(x.targetId) === String(lc.id); })[0];
            if (a) st.attachments = st.attachments.filter(function (x) { return x !== a; });
            return { text: '扑灭了' + lc.name + '的火焰' };
          }
          return { text: '没能扑灭火焰' };
        
});}
      });
    }
    if (loc.id === FL.dorm && !state.flags.flameDormHeal && ((Number(inv.damage) || 0) > 0 || (Number(inv.horror) || 0) > 0)) {
      list.push({
        label: '行动：在宿舍治愈1伤害和1恐惧（每场一次）', cost: 1,
        use: function (st, iv) {
          iv.damage = Math.max(0, (Number(iv.damage) || 0) - 1);
          iv.horror = Math.max(0, (Number(iv.horror) || 0) - 1);
          st.flags.flameDormHeal = true;
          return { text: '在宿舍里喘了口气' };
        }
      });
    }
    if (loc.id === FL.square && living(state).length <= 2 && state.flags.flameSquareRound !== (Number(state.round) || 1)) {
      list.push({
        label: '快速：移动至宿舍（团队每轮一次）', cost: 0,
        use: function (st, iv) {
          st.flags.flameSquareRound = Number(st.round) || 1;
          E.helpers.moveInvestigator(st, iv, FL.dorm, {});
          return { text: '穿过广场回到宿舍' };
        }
      });
    }
    if (loc.id === FL.orne && !state.flags.flameOrneDraw) {
      list.push({
        label: '行动×2：在奥恩图书馆抽取3张卡（每场一次）', cost: 2,
        use: function (st, iv) {
          st.flags.flameOrneDraw = true;
          E.helpers.drawCards(st, iv, 3);
          return { text: '翻阅奥恩图书馆的旧档案' };
        }
      });
    }
    if (loc.id === FL.friend && loc.inPlay !== false) {
      var linked = (loc.links || []).filter(function (id) {
        return (state.enemies || []).some(function (e) { return e.location === id && e.health > 0; });
      });
      if (linked.length) {
        list.push({
          label: '行动：把连接地点的敌人拉进朋友的房间并交战', cost: 1,
          use: function (st, iv, lc) {
            var enemy = (st.enemies || []).filter(function (e) { return e.location === lc.links[0]; })[0]
              || (st.enemies || [])[0];
            if (!enemy) return { text: '没有可拉过来的敌人' };
            enemy.location = lc.id;
            enemy.engagedWith = [iv.id];
            enemy.engaged = true;
            return { text: enemy.name + '被拖进朋友的房间' };
          }
        });
      }
    }
    return list.slice(0, 2);
  };

  sf.storyAbilityFor = function () { return null; };

  /* ------------------------------------------------------------------ */
  /* Core 2026 · 灰烬女王 (12168)                                        */
  /* ------------------------------------------------------------------ */
  var sa = E.SCENARIOS.oa_12168;
  if (!sa) return;

  var AL = {
    res: 'oa_12168_12174',
    control: 'oa_12168_12175',
    culvert: 'oa_12168_12182',
    t1: 'oa_12168_12183',
    t2: 'oa_12168_12184',
    t3: 'oa_12168_12185'
  };

  var ASH_ENEMIES = {
    ashOrne: {
      card: '12179', name: '俄洛寇斯', fight: 5, evade: 5, health: 5, healthBonusPerInvestigator: 5,
      damage: 3, horror: 3, massive: true, retaliate: true, elite: true, boss: true, noAoO: true,
      traits: '古神. 植物. 精英',
      text: '庞大。反击。不能移动。生命 +5/人。[fast]花 1/人线索：在俄洛寇斯上放 1 线索；累计 5 个进入结局2。'
    },
    ashKnight: {
      card: '12177', name: '女王的骑士', fight: 2, evade: 2, health: 5,
      damage: 2, horror: 0, hunter: true, traits: '类人. 异教徒',
      text: '猎手。受到伤害时对俄洛寇斯造成 1 点伤害。'
    },
    ashHerald: {
      card: '12178', name: '烈焰兆使', fight: 4, evade: 2, health: 5,
      damage: 0, horror: 2, hunter: true, traits: '怪物',
      text: '猎手。攻击后治愈其所在地点每个敌人 1 点伤害。'
    },
    ashServant: {
      card: '12180', name: '烈焰仆从', fight: 4, evade: 4, health: 5,
      damage: 2, horror: 2, hunter: true, retaliate: true, traits: '类人. 异教徒. 精英',
      text: '猎手。反击。'
    }
  };
  if (E.registerContent) E.registerContent({ enemies: ASH_ENEMIES });

  function ashLiving(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
  }

  function ashGroupClues(state) {
    return ashLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
  }

  function ashPayGroup(state, need) {
    var left = Math.max(0, Number(need) || 0);
    ashLiving(state).forEach(function (p) {
      if (left <= 0) return;
      var take = Math.min(left, Number(p.clues) || 0);
      p.clues = (Number(p.clues) || 0) - take;
      left -= take;
    });
    return left === 0;
  }

  function ashFires(state, locId) {
    return (state.attachments || []).filter(function (a) {
      return a && a.cardId === '12129' && a.targetType === 'location'
        && String(a.targetId) === String(locId);
    });
  }

  function ashAddFire(state, from) {
    var pool = Object.keys(state.locations).filter(function (id) {
      return state.locations[id].inPlay !== false && !ashFires(state, id).length;
    });
    var target = pool.indexOf(from) >= 0 ? from : (pool[0] || from);
    state.attachments = state.attachments || [];
    state.attachments.push({ cardId: '12129', name: '着火了！', targetType: 'location', targetId: target });
    E.helpers.log(state, '「着火了！」附属到' + state.locations[target].name);
    return target;
  }

  function ashFireDamage(state) {
    Object.keys(state.locations || {}).forEach(function (id) {
      var loc = state.locations[id];
      if (!loc || loc.inPlay === false || !ashFires(state, id).length) return;
      (state.players || []).forEach(function (p) {
        if (!p.defeated && !p.resigned && p.location === id) E.helpers.takeDamage(state, p, 1, { direct: true });
      });
      (state.enemies || []).forEach(function (e) {
        if (e.health > 0 && e.location === id && !e.elite) E.helpers.damageEnemy(state, e, 1);
      });
    });
  }

  function ashLoc(id, cardId, name, clues, shroud, text, traits, x, y) {
    return {
      id: id, cardId: cardId, name: name, clues: clues, shroud: shroud, text: text, traits: traits,
      x: x, y: y, revealed: true, inPlay: true, links: []
    };
  }

  sa.fidelity = 'manual';
  sa.how = '官方流程：从地下水库开局，第一幕用 1 行动搜查水库进入仪式现场；俄洛寇斯在第二幕于地下水库生成，5/5、+5 生命/人、庞大、反击、不能移动；'
    + '水闸控制台在第一幕开放，可用 1 行动检定敏捷或战力(5)，成功击败所有敌人但每位未撤退调查员阵亡（结局3）；'
    + '下水道涵洞可撤退；三条下水道隧道各有进入/结束回合强制；「着火了！」烧伤地点上的调查员与非精英敌人；'
    + '在俄洛寇斯上累计 5 个线索进入结局2，击败他进入结局1。';
  sa.start = AL.res;
  sa.startLabel = '搜索地下水库';
  sa.boss = { key: 'ashOrne', loc: AL.res, spawnStage: 2, spawnText: '俄洛寇斯在地下水库现身' };
  sa.bossResolveOnDefeat = true;
  sa.winOnFinalAct = false;
  sa.canResign = true;
  sa.resignAt = [AL.culvert];
  sa.resignMark = false;
  sa.winText = '俄洛寇斯倒下，灰烬同袍会的仪式被彻底打断。';
  sa.win2Text = '五个线索封住了俄洛寇斯，灰烬女王重新沉入水底。';
  sa.loseText = '下水道的火焰吞没了你们，仪式完成了。';

  sa.enemies = Object.assign(sa.enemies || {}, {
    ashOrne: ASH_ENEMIES.ashOrne,
    ashOrneB: {
      card: '12179b', name: '俄洛寇斯', fight: 5, evade: 5, health: 5, healthBonusPerInvestigator: 5,
      damage: 3, horror: 3, massive: true, retaliate: true, hunter: true, elite: true, boss: true,
      traits: '古神. 植物. 精英',
      text: '猎手。庞大。反击。生命 +5/人。强制—你躲避她后：重整她，她本轮剩余时间不能攻击你。'
    }
  });

  sa.setup = [
    { op: 'log', text: '开局：全员在地下水库；水闸控制台放在一边，第一幕推进后入场；下水道涵洞与三条隧道入场；俄洛寇斯放在一边，第二幕生成。' }
  ];

  sa.locationAbilities = sa.locationAbilities || {};
  sa.locationAbilities[AL.control] = {
    label: '行动：敏捷或战力(5)，成功击败所有敌人但全员阵亡（结局3）', cost: 1,
    use: function (state, inv) {
      state.pendingChoice = {
        id: 'ash-control-stat', inv: inv.id, invName: inv.name,
        title: '水闸控制台：选择检定', text: '选择敏捷或战力进行难度 5 的检定。',
        options: [{ key: 'agi', label: '敏捷(5)' }, { key: 'combat', label: '战力(5)' }]
      };
      return { text: '选择敏捷或战力' };
    }
  };
  sa.hooks = sa.hooks || {};
  sa.hooks.choiceResolved = function (state, p) {
    if (!p || p.id !== 'ash-control-stat') return;
    var inv = (state.players || []).filter(function (x) { return x.id === p.inv; })[0] || state.inv;
    if (!inv) return;
    var stat = p.choice === 'combat' ? 'combat' : 'agi';
    E.helpers.runTestThen(state, stat, 5, Math.random, { inv: inv }, function (ok) {
      if (!ok) {
        E.helpers.log(state, '水闸控制台检定失败。');
        return;
      }
      (state.enemies || []).forEach(function (e) {
        if (e.health > 0) E.helpers.defeatEnemy(state, e);
      });
      (state.players || []).forEach(function (x) {
        if (!x.resigned) x.defeated = true;
      });
      state.pendingResolution = {
        id: 'ash-end3', title: '结局 3 · 水闸关闭', text: '水闸合拢，你们与俄洛寇斯一起被埋进黑暗。'
      };
      E.helpers.log(state, '水闸控制台：所有敌人被击败，未撤退的调查员阵亡（结局3）。');
    });
  };

  sa.locations = {};
  sa.locations[AL.res] = ashLoc(AL.res, '12174', '地下水库', 2, 4,
    '强制：如果地下水库没有线索，补满至线索值。调查阶段结束时弃掉本地点每个重整的非精英异教徒，每弃一个议程 +1 毁灭。',
    '仪式地', 50, 50);
  sa.locations[AL.control] = ashLoc(AL.control, '12175', '水闸控制台', 2, 4,
    '行动：敏捷或战力(5)。成功则击败所有敌人，每位未撤退的调查员阵亡（结局3）。',
    '下水道', 50, 18);
  sa.locations[AL.culvert] = ashLoc(AL.culvert, '12182', '下水道涵洞', 0, 1,
    '与每个下水道隧道相连。行动：撤退，结束本章。', '下水道. 中心', 22, 50);
  sa.locations[AL.t1] = ashLoc(AL.t1, '12183', '下水道隧道', 1, 1,
    '强制：进入后从遭遇牌库弃牌直到弃出敌人，并将其抽取。', '下水道', 10, 82);
  sa.locations[AL.t2] = ashLoc(AL.t2, '12184', '下水道隧道', 1, 2,
    '强制：进入后失去 1 个行动。', '下水道', 22, 84);
  sa.locations[AL.t3] = ashLoc(AL.t3, '12185', '下水道隧道', 1, 4,
    '强制：在本地点结束回合时受到 1 点恐惧。', '下水道', 36, 80);

  sa.locations[AL.res].links = [AL.culvert, AL.control];
  sa.locations[AL.control].links = [AL.res];
  sa.locations[AL.culvert].links = [AL.res, AL.t1, AL.t2, AL.t3];
  [AL.t1, AL.t2, AL.t3].forEach(function (id) { sa.locations[id].links = [AL.culvert]; });
  sa.locations[AL.control].inPlay = false;
  sa.locations[AL.control].revealed = false;

  sa.encounters = [
    { key: 'ashRebirth', cardId: '12176', name: '灰烬重生', type: 'treachery', effect: 'ashRebirth',
      text: '显现：意志(4)。失败受到 2 点直接伤害或 2 点直接恐惧（取你已有更多的一项）。' },
    { key: 'ashFire', cardId: '12129', name: '着火了！', type: 'treachery', effect: 'ashFire' },
    { key: 'ashKnight', cardId: '12177', name: '女王的骑士', type: 'enemy' },
    { key: 'ashHerald', cardId: '12178', name: '烈焰兆使', type: 'enemy' },
    { key: 'ashServant', cardId: '12180', name: '烈焰仆从', type: 'enemy' }
  ];

  if (E.registerEncounterEffect) {
    E.registerEncounterEffect('ashRebirth', function (state, card, rng, inv) {
      E.helpers.runTestThen(state, 'will', 4, rng, { inv: inv }, (ok) => {
if (ok) return;
      if ((Number(inv.damage) || 0) >= (Number(inv.horror) || 0)) {
        E.helpers.takeDamage(state, inv, 2, { direct: true });
      } else {
        E.helpers.takeHorror(state, inv, 2, { direct: true });
      }
    
});});
    E.registerEncounterEffect('ashFire', function (state, card, rng, inv) {
      ashAddFire(state, inv.location);
    });
  }

  sa.act[0] = Object.assign(sa.act[0], {
    cardId: '12172', name: '搜查下水道', clues: 0, autoAdvance: false,
    text: '目标：搜查地下水库，找到仪式现场。',
    action: {
      label: '搜查地下水库：进入仪式现场', cost: 1,
      can: function (state, inv) { return inv.location !== AL.res ? '必须在地下水库' : null; },
      use: function (state) {
        E.helpers.advanceAct(state);
        return { text: '你们找到了灰烬同袍会的祭坛' };
      }
    }
  });

  sa.act[1] = Object.assign(sa.act[1], {
    cardId: '12173', name: '阻止仪式', clues: 0, autoAdvance: false,
    text: '快速：共同花费 1/人线索，在俄洛寇斯上放 1 个线索；5 个线索即结局2。目标：击败俄洛寇斯。',
    action: {
      label: '快速：花1/人线索封住俄洛寇斯', cost: 0,
      can: function (state, inv) {
        var boss = (state.enemies || []).filter(function (e) { return e.key === 'ashOrne' && e.health > 0; })[0];
        if (!boss) return '俄洛寇斯不在场上';
        if (ashGroupClues(state) < ashLiving(state).length) return '全队线索不足 1/人';
        return (Number(state.flags.ashOrneClues) || 0) >= 5 ? '已经 5 个线索' : null;
      },
      use: function (state) {
        ashPayGroup(state, ashLiving(state).length);
        state.flags.ashOrneClues = (Number(state.flags.ashOrneClues) || 0) + 1;
        E.helpers.log(state, '俄洛寇斯身上已有 ' + state.flags.ashOrneClues + ' 个线索。');
        if (state.flags.ashOrneClues >= 5) {
          state.enemies = (state.enemies || []).filter(function (e) { return e.key !== 'ashOrne'; });
          E.helpers.endGame(state, 'win', sa.win2Text);
        }
        return { text: '线索锁住了灰烬女王' };
      }
    }
  });

  sa.agenda[0] = Object.assign(sa.agenda[0], {
    cardId: '12169', name: '聚集于此', label: '议程 · 聚集于此', doom: 6, terminal: false, lose: false
  });
  sa.agenda[1] = Object.assign(sa.agenda[1], {
    cardId: '12170', name: '重生', label: '议程 · 重生', doom: 10, terminal: false, lose: false
  });
  sa.agenda[2] = Object.assign(sa.agenda[2] || {}, {
    cardId: '12171', name: '灰烬同袍会', label: '议程 · 灰烬同袍会', doom: 5, terminal: true, lose: true
  });

  sa.hooks = sa.hooks || {};

  sa.hooks.setup = function (state) {
    state.flags.ashOrneClues = 0;
    state.flags.ashEntered = false;
    state.attachments = (state.attachments || []).filter(function (a) { return a.cardId !== '12129'; });
    state.players.forEach(function (p) { p.location = AL.res; });
    Object.keys(state.locations).forEach(function (id) {
      state.locations[id].inPlay = id !== AL.control;
      state.locations[id].revealed = id !== AL.control;
      if (state.locations[id].links) state.locations[id].links = state.locations[id].links.slice();
    });
    state.locations[AL.res].clues = 2;
    state.act.stage = 1;
    state.act.clues = 0;
    state.act.cardId = '12172';
    state.act.label = sa.act[0].label;
    state.agenda.stage = 1;
    state.agenda.doom = 0;
    state.agenda.max = 6;
    state.agenda.cardId = '12169';
    state.agenda.label = sa.agenda[0].label;
  };

  sa.hooks.actAdvanced = function (state, payload) {
    if (!payload || !payload.stage) return;
    if (payload.stage === 2) {
      state.locations[AL.control].inPlay = true;
      state.locations[AL.control].revealed = true;
      ashAddFire(state, AL.res);
      E.helpers.log(state, '水闸控制台进入游戏；地下水库起火。');
    }
  };

  sa.hooks.enemyPhaseStart = function (state) {
    if (state.phase === 'ended') return;
    ashFireDamage(state);
    if (state.locations[AL.res] && state.locations[AL.res].inPlay !== false
      && (Number(state.locations[AL.res].clues) || 0) <= 0) {
      state.locations[AL.res].clues = 2;
      E.helpers.log(state, '地下水库的线索被补满。');
    }
    var exhaustedCultists = (state.enemies || []).filter(function (e) {
      return e.location === AL.res && e.exhausted && !e.elite && /异教徒/.test(String(e.traits || ''));
    });
    if (exhaustedCultists.length) {
      state.enemies = (state.enemies || []).filter(function (e) { return exhaustedCultists.indexOf(e) < 0; });
      exhaustedCultists.forEach(function () { E.helpers.addDoom(state, 1); });
      E.helpers.log(state, '弃掉 ' + exhaustedCultists.length + ' 个重整的异教徒，议程获得等量毁灭。');
    }
  };

  sa.hooks.enterLocation = function (state, payload) {
    if (!payload || !payload.inv || payload.inv.defeated) return;
    var inv = payload.inv;
    if (payload.to === AL.t1) {
      E.helpers.searchEncounterEnemy(state, inv, 9, Math.random, { fallbackDraw: false });
      E.helpers.log(state, inv.name + ' 在下水道隧道惊动了敌人。');
    } else if (payload.to === AL.t2) {
      inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
      E.helpers.log(state, inv.name + ' 在狭窄隧道里失去 1 个行动。');
    }
  };

  sa.hooks.turnEnd = function (state, payload) {
    if (!payload || !payload.inv) return;
    if (payload.inv.location === AL.t3 && !payload.inv.defeated) {
      E.helpers.takeHorror(state, payload.inv, 1, { direct: true });
    }
  };

  sa.hooks.enemyDefeated = function (state, payload) {
    var e = payload && payload.enemy;
    if (!e) return;
    if (e.key === 'ashOrne' && state.act.stage === 2 && state.phase !== 'ended') {
      state.enemies = (state.enemies || []).filter(function (x) { return x !== e; });
      E.helpers.endGame(state, 'win', sa.winText);
    }
  };

  sa.hooks.agendaAdvanced = function (state, payload) {
    if (!payload) return;
    if (payload.stage === 2 && payload.from === 1) {
      if (!(state.enemies || []).some(function (e) { return e.key === 'ashServant'; })) {
        E.helpers.spawnEnemy(state, 'ashServant', AL.res);
      }
      const waitAsh = ashLiving(state).slice();
      const nextAsh = () => {
        const p = waitAsh.shift();
        if (!p) return;
        E.helpers.runTestThen(state, 'will', 4, Math.random, { inv: p }, (ok) => {
          if (!ok) E.helpers.takeHorror(state, p, 1, { direct: true });
          nextAsh();
        });
      };
      nextAsh();
      E.helpers.log(state, '聚集于此背面：烈焰仆从生成，每位调查员意志(4)失败受 1 点直接恐惧。');
    } else if (payload.stage === 3 && payload.from === 2) {
      var boss = (state.enemies || []).filter(function (e) { return e.key === 'ashOrne'; })[0];
      if (boss) {
        boss.health = boss.maxHealth || boss.health;
        boss.phase2 = true;
      }
      ['ashKnight', 'ashHerald'].forEach(function (k) {
        if (!(state.enemies || []).some(function (e) { return e.key === k; })) E.helpers.spawnEnemy(state, k, AL.res);
      });
      E.helpers.log(state, '重生背面：俄洛寇斯翻至烈焰主母面，女王骑士与烈焰兆使现身。');
    } else if (payload.terminal) {
      ashLiving(state).forEach(function (p) {
        E.helpers.takeDamage(state, p, 99, { direct: true });
        if (p.trauma) p.trauma.physical = (Number(p.trauma.physical) || 0) + 1;
      });
      E.helpers.endGame(state, 'lose', sa.loseText);
    }
  };

  if (E.registerHook) {
    E.registerHook('enemyWouldMove', function (state, req) {
      if (state.scenario !== 'oa_12168' || !req || !req.enemy) return;
      if (req.enemy.key === 'ashOrne') req.blocked = true;
    });
  }

  sa.locationAbilitiesFor = function (state, loc, inv) {
    if (!loc || !inv) return [];
    var list = [];
    if (ashFires(state, loc.id).length) {
      list.push({
        label: '行动：扑灭着火了！（敏捷3）', cost: 1,
        use: function (st, iv, lc) {
          E.helpers.runTestThen(st, 'agility', 3, Math.random, { inv: iv }, (ok) => {
if (ok) {
            var a = ashFires(st, lc.id)[0];
            st.attachments = st.attachments.filter(function (x) { return x !== a; });
            return { text: '扑灭了火焰' };
          }
          return { text: '没能扑灭火焰' };
        
});}
      });
    }
    if (loc.id === AL.control && loc.inPlay !== false) {
      list.push({
        label: '行动：打开水闸（敏捷5；结局3）', cost: 1,
        use: function (st, iv) {
          E.helpers.runTestThen(st, 'agility', 5, Math.random, { inv: iv }, (ok) => {
if (!ok) return { text: '阀门纹丝不动' };
          st.enemies = [];
          ashLiving(st).forEach(function (p) {
            E.helpers.takeDamage(st, p, 99, { direct: true });
            if (p.trauma) p.trauma.physical = (Number(p.trauma.physical) || 0) + 1;
          });
          if (st.phase !== 'ended') E.helpers.endGame(st, 'lose', '水闸打开，洪水与火焰一起吞没了下水道。');
          return { text: '你打开了水闸' };
        
});}
      });
    }
    return list.slice(0, 2);
  };

  /* ------------------------------------------------------------------ */
  /* Curse of the Rougarou · 狼人诅咒 (81001)                            */
  /* ------------------------------------------------------------------ */
  var sw = E.SCENARIOS.oa_81001;
  if (!sw) return;

  var WL = {
    bank: 'oa_81001_81007', garden: 'oa_81001_81008', brodmore: 'oa_81001_81009',
    beach: 'oa_81001_81010', park: 'oa_81001_81011', marigny: 'oa_81001_81012',
    wetland: 'oa_81001_81013', lodge: 'oa_81001_81014', thicket: 'oa_81001_81015',
    swamp: 'oa_81001_81016', ritual: 'oa_81001_81017', stones: 'oa_81001_81018'
  };

  var WOLF_ENEMIES = {
    wolf81028: {
      card: '81028', name: '狼人', fight: 3, evade: 3, health: 5,
      damage: 2, horror: 2, aloof: true, retaliate: true, elite: true, boss: true,
      traits: '怪物. 生物. 精英',
      text: '冷漠。反击。受到 1/人伤害后移动到离所有调查员最远的地点。'
    },
    gator81022: {
      card: '81022', name: '沼泽短吻鳄', fight: 2, evade: 2, health: 2,
      damage: 1, horror: 1, preyStat: 'agility', traits: '生物. 怪物',
      text: '猎物（敏捷最低）。位于河口地点时 +2 攻击、+2 躲避。'
    },
    leech81023: {
      card: '81023', name: '沼泽魔蛭', fight: 4, evade: 99, health: 1,
      damage: 1, horror: 0, traits: '生物. 怪物', spawnAnyTrait: '河口',
      text: '生成于任意河口地点。不能躲避。进入非河口地点时丢弃。'
    }
  };
  if (E.registerContent) E.registerContent({ enemies: WOLF_ENEMIES });

  function wolfLiving(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
  }

  function wolfClues(state) {
    return wolfLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
  }

  function wolfPay(state, need) {
    var left = Math.max(0, Number(need) || 0);
    wolfLiving(state).forEach(function (p) {
      if (left <= 0) return;
      var take = Math.min(left, Number(p.clues) || 0);
      p.clues = (Number(p.clues) || 0) - take;
      left -= take;
    });
    return left === 0;
  }

  function wolfBoss(state) {
    return (state.enemies || []).filter(function (e) { return e.key === 'wolf81028' && e.health > 0; })[0];
  }

  function moveWolfToFewestClues(state) {
    var b = wolfBoss(state);
    if (!b) return;
    var pool = Object.keys(state.locations).filter(function (id) {
      var l = state.locations[id];
      return l && l.inPlay !== false && String(l.traits || '').indexOf('河口') < 0;
    });
    pool.sort(function (a, b2) {
      return (Number(state.locations[a].clues) || 0) - (Number(state.locations[b2].clues) || 0);
    });
    if (!pool.length) return;
    b.location = pool[0];
    b.engaged = false;
    b.engagedWith = [];
    E.helpers.log(state, '狼人循着血气移动到' + state.locations[b.location].name);
  }

  sw.fidelity = 'manual';
  sw.how = '官方卡面手工化：12 个河口/荒野地点全部入场；第一幕在河口共同花 1 线索找到埃斯普利特；第二幕可击败狼人（结局2），或集齐 4/人线索、1 张陷阱、1/人伤害并交战后解除诅咒（结局3）。议程翻面移动狼人，第三议程在狼人未交战时累积毁灭。';
  sw.enemyFightBonus = function (state, e) {
    if (!e || e.key !== 'gator81022') return 0;
    var loc = state.locations[e.location] || {};
    return String(loc.traits || '').indexOf('河口') >= 0 ? 2 : 0;
  };
  sw.enemyEvadeBonus = function (state, e) {
    if (!e || e.key !== 'gator81022') return 0;
    var loc = state.locations[e.location] || {};
    return String(loc.traits || '').indexOf('河口') >= 0 ? 2 : 0;
  };
  sw.start = WL.bank;
  sw.startLabel = '进入诅咒河岸';
  sw.boss = { key: 'wolf81028', loc: WL.stones, spawnStage: 2, spawnText: '狼人在杂草丛生的石堆现身' };
  sw.bossResolveOnDefeat = true;
  sw.winOnFinalAct = false;
  sw.canResign = true;
  sw.resignAt = [WL.brodmore, WL.marigny];
  sw.resignMark = true;
  sw.winText = '狼人倒下，河口的诅咒暂时平息。';
  sw.win2Text = '狼人倒下，河口的诅咒暂时平息。';
  sw.win3Text = '你们用陷阱与约束之石压住了狼人，诅咒被解除。';
  sw.loseText = '狼人撕碎了你们，河口的诅咒继续蔓延。';

  Object.keys(sw.locations).forEach(function (id) {
    sw.locations[id].inPlay = true;
    sw.locations[id].revealed = true;
  });
  sw.locations[WL.bank].links = [WL.garden];
  sw.locations[WL.garden].links = [WL.bank, WL.brodmore];
  sw.locations[WL.brodmore].links = [WL.garden, WL.beach];
  sw.locations[WL.beach].links = [WL.brodmore, WL.park];
  sw.locations[WL.park].links = [WL.beach, WL.marigny];
  sw.locations[WL.marigny].links = [WL.park, WL.wetland];
  sw.locations[WL.wetland].links = [WL.marigny, WL.lodge];
  sw.locations[WL.lodge].links = [WL.wetland, WL.thicket];
  sw.locations[WL.thicket].links = [WL.lodge, WL.swamp];
  sw.locations[WL.swamp].links = [WL.thicket, WL.ritual];
  sw.locations[WL.ritual].links = [WL.swamp, WL.stones];
  sw.locations[WL.stones].links = [WL.ritual];

  sw.encounters = [
    { key: 'wolfMarsh', cardId: '81024', name: '诅咒沼泽', type: 'treachery',
      test: { stat: 'will', difficulty: 3, failPerPoint: { damage: 1 } } },
    { key: 'wolfRipple', cardId: '81027', name: '水面涟漪', type: 'treachery',
      test: { stat: 'will', difficulty: 3, failPerPoint: { horror: 1 } } },
    { key: 'wolfDrag', cardId: '81026', name: '拖入水底', type: 'treachery',
      test: { stat: 'agi', difficulty: 3, fail: { damage: 1, horror: 1 } } },
    { key: 'gator81022', cardId: '81022', name: '沼泽短吻鳄', type: 'enemy' },
    { key: 'leech81023', cardId: '81023', name: '沼泽魔蛭', type: 'enemy' }
  ];

  sw.act[0] = Object.assign(sw.act[0], {
    cardId: '81005', name: '寻找埃斯普利特', clues: 1, autoAdvance: false,
    text: '目标：只有位于河口地点的调查员可以共同花费 1 个线索推进。',
    action: {
      label: '在河口共同花费1线索：找到埃斯普利特', cost: 1,
      can: function (state, inv) {
        if (String((state.locations[inv.location] || {}).traits || '').indexOf('河口') < 0) return '必须位于河口地点';
        return wolfClues(state) < 1 ? '全队线索不足 1' : null;
      },
      use: function (state) {
        wolfPay(state, 1);
        E.helpers.advanceAct(state);
        return { text: '你们在雾气里找到了埃斯普利特的小屋' };
      }
    }
  });

  sw.act[1] = Object.assign(sw.act[1], {
    cardId: '81006', name: '狩猎狼人', clues: 0, autoAdvance: false,
    text: '击败狼人：结局2。集齐 4/人线索、1 张陷阱、1/人伤害并与狼人交战：可解除诅咒（结局3）。',
    action: {
      label: '尝试解除诅咒（结局3）', cost: 1,
      can: function (state, inv) {
        var b = wolfBoss(state);
        if (!b) return '狼人不在场上';
        if (!b.engaged && !(b.engagedWith || []).length) return '必须先与狼人交战';
        if (!(state.storyAssets || []).some(function (a) { return a.wolfTrap; })) return '需要一张陷阱';
        if ((Number(b.maxHealth) - Number(b.health)) < wolfLiving(state).length) return '狼人受到的伤害不足 1/人';
        return wolfClues(state) < 4 * wolfLiving(state).length ? '全队线索不足 4/人' : null;
      },
      use: function (state) {
        E.helpers.endGame(state, 'win', sw.win3Text);
        return { text: '陷阱与约束之石压住了狼人' };
      }
    }
  });

  sw.agenda[0] = Object.assign(sw.agenda[0], {
    cardId: '81002', name: '河口生物', label: '议程 · 河口生物', doom: 5, terminal: false, lose: false
  });
  sw.agenda[1] = Object.assign(sw.agenda[1], {
    cardId: '81003', name: '狼人饿了', label: '议程 · 狼人饿了', doom: 6, terminal: false, lose: false
  });
  sw.agenda[2] = Object.assign(sw.agenda[2], {
    cardId: '81004', name: '诅咒蔓延', label: '议程 · 诅咒蔓延', doom: 8, terminal: true, lose: true
  });

  sw.hooks = sw.hooks || {};

  sw.hooks.setup = function (state) {
    state.flags.wolfTrap = false;
    state.players.forEach(function (p) { p.location = WL.bank; });
    Object.keys(state.locations).forEach(function (id) {
      state.locations[id].inPlay = true;
      state.locations[id].revealed = true;
    });
    state.act.stage = 1;
    state.act.clues = 1;
    state.act.cardId = '81005';
    state.act.label = sw.act[0].label;
    state.agenda.stage = 1;
    state.agenda.doom = 0;
    state.agenda.max = 5;
    state.agenda.cardId = '81002';
    state.agenda.label = sw.agenda[0].label;
  };

  sw.hooks.actAdvanced = function (state, payload) {
    if (!payload || !payload.stage) return;
    if (payload.stage === 2) {
      var lead = wolfLiving(state)[0] || state.players[0];
      if (!(state.storyAssets || []).some(function (a) { return a.key === 'wolfEsplrit'; })) {
        state.storyAssets.push({
          key: 'wolfEsplrit', cardId: '81030', name: '埃斯普利特女士', controller: lead.id,
          location: lead.location, story: true, ally: false,
          text: '她声称狼人是被莎布-尼古拉斯诅咒的人，并愿意帮你们解除诅咒。'
        });
      }
      E.helpers.log(state, '埃斯普利特女士加入你们，狼人在石堆现身。');
    }
  };

  sw.hooks.enemyPhaseStart = function (state) {
    if (state.phase === 'ended') return;
    if (state.act.stage === 2 && state.agenda.stage >= 3) {
      var b = wolfBoss(state);
      if (b && !b.engaged && !(b.engagedWith || []).length) {
        E.helpers.addDoom(state, 1);
        E.helpers.log(state, '诅咒蔓延：狼人未与调查员交战，议程 +1 毁灭。');
      }
    }
  };

  sw.hooks.enemyDefeated = function (state, payload) {
    var e = payload && payload.enemy;
    if (!e) return;
    if (e.key === 'wolf81028' && state.phase !== 'ended') {
      state.enemies = (state.enemies || []).filter(function (x) { return x !== e; });
      E.helpers.endGame(state, 'win', sw.win2Text);
    }
  };

  sw.hooks.agendaAdvanced = function (state, payload) {
    if (!payload) return;
    if ((payload.stage === 2 && payload.from === 1) || (payload.stage === 3 && payload.from === 2)) {
      moveWolfToFewestClues(state);
      E.helpers.log(state, '议程翻面：遭遇弃牌堆洗回，狼人移动。');
    } else if (payload.terminal) {
      wolfLiving(state).forEach(function (p) {
        E.helpers.takeDamage(state, p, 99, { direct: true });
        if (p.trauma) p.trauma.physical = (Number(p.trauma.physical) || 0) + 1;
      });
      E.helpers.endGame(state, 'lose', sw.loseText);
    }
  };

  sw.hooks.turnEnd = function (state, payload) {
    if (!payload || !payload.inv || payload.inv.defeated) return;
    if (payload.inv.location === WL.ritual) {
      E.helpers.drawCards(state, payload.inv, 1);
      E.helpers.takeHorror(state, payload.inv, 1, { direct: true });
    }
  };

  sw.locationAbilitiesFor = function (state, loc, inv) {
    if (!loc || !inv) return [];
    var list = [];
    if (loc.id === WL.lodge && !(state.storyAssets || []).some(function (a) { return a.wolfTrap; })) {
      list.push({
        label: '行动+5资源：向老猎人买捕熊陷阱（智力3）', cost: 1,
        can: function (st, iv) { return (Number(iv.resources) || 0) < 5 ? '资源不足 5' : null; },
        use: function (st, iv) {
          E.helpers.runTestThen(st, 'intellect', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) return { text: '老猎人拒绝了' };
          iv.resources = (Number(iv.resources) || 0) - 5;
          st.storyAssets.push({
            key: 'wolfTrap', cardId: '81031', name: '捕熊陷阱', controller: iv.id,
            location: iv.location, wolfTrap: true, story: true,
            text: '可附属到狼人身上，用于解除诅咒。'
          });
          st.flags.wolfTrap = true;
          var b = wolfBoss(st);
          if (b) {
            st.storyAssets[st.storyAssets.length - 1].attachedTo = b.id;
            E.helpers.log(st, '捕熊陷阱已布置在狼人身上。');
          }
          return { text: '你买下了捕熊陷阱' };
        
});}
      });
    }
    if (loc.id === WL.stones && !state.flags.wolfStoneHeal) {
      list.push({
        label: '行动+2资源：在石堆治愈2恐惧（每场一次）', cost: 1,
        use: function (st, iv) {
          if ((Number(iv.resources) || 0) < 2) return { text: '资源不足' };
          iv.resources = (Number(iv.resources) || 0) - 2;
          iv.horror = Math.max(0, (Number(iv.horror) || 0) - 2);
          st.flags.wolfStoneHeal = true;
          return { text: '石堆旁的仪式让你冷静下来' };
        }
      });
    }
    if (loc.id === WL.thicket && state.agenda.stage >= 2 && !state.flags.wolfThicketResource) {
      list.push({
        label: '行动：在扭曲灌木获得2资源并受到1恐惧（每场一次）', cost: 1,
        use: function (st, iv) {
          st.flags.wolfThicketResource = true;
          iv.resources = (Number(iv.resources) || 0) + 2;
          E.helpers.takeHorror(st, iv, 1, { direct: true });
          return { text: '灌木丛里挂着死人的钱袋' };
        }
      });
    }
    return list.slice(0, 2);
  };

  /* ------------------------------------------------------------------ */
  /* The Drowned City · 绝望深坑 (07041)                                 */
  /* ------------------------------------------------------------------ */
  var pit = E.SCENARIOS.oa_07041;
  if (!pit) return;

  var PL = {
    start: 'oa_07041_07047', bone: 'oa_07041_07048', fish: 'oa_07041_07049',
    altar: 'oa_07041_07050', idol: 'oa_07041_07051', exit: 'oa_07041_07052'
  };
  var KEY_NAMES = { red: '红色钥匙', yellow: '黄色钥匙', blue: '蓝色钥匙', purple: '紫色钥匙', green: '绿色钥匙' };

  function pitLiving(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
  }

  function pitKeys(inv) {
    if (!Array.isArray(inv.keys)) inv.keys = [];
    return inv.keys;
  }

  function pitGiveKey(state, inv, color, fromLoc) {
    if (!KEY_NAMES[color]) return false;
    if (pitKeys(inv).indexOf(color) >= 0) return false;
    inv.keys.push(color);
    if (fromLoc) delete fromLoc.keyOn;
    state.flags.pitKeysFound = (Number(state.flags.pitKeysFound) || 0) + 1;
    E.helpers.log(state, inv.name + '取得' + KEY_NAMES[color]);
    return true;
  }

  function pitFlood(loc) {
    if (!loc) return 0;
    return Number(loc.flood) || 0;
  }

  function pitRaiseAll(state, amount) {
    Object.keys(state.locations).forEach(function (id) {
      var l = state.locations[id];
      l.flood = Math.min(2, pitFlood(l) + amount);
    });
  }

  function pitBoss(state) {
    return (state.enemies || []).filter(function (e) { return e.key === 'oa_e_07041_07053' && e.health > 0; })[0];
  }

  pit.fidelity = 'manual';
  pit.how = '官方卡面手工化：五色钥匙散落在洞室，达贡祭坛用蓝钥匙或三把钥匙换绿钥匙；三线索唤醒混生畸物；水位议程逐级淹没洞室；带绿钥匙从封印出口撤退。';
  pit.start = PL.start;
  pit.startLabel = '在陌生洞室醒来';
  pit.canResign = true;
  pit.resignAt = [PL.exit];
  pit.resignMark = true;
  pit.winOnFinalAct = false;
  pit.resignGuardText = '需要绿色钥匙才能打开封印出口。';
  pit.resignGuard = function (state, inv) {
    return pitKeys(inv).indexOf('green') >= 0;
  };
  pit.resignResolution = 'R1';
  pit.resolutions = { R1: { text: '你打开顶盖游出隧道，重获自由。深坑的记忆仍纠缠着你。', result: 'resign' } };
  pit.loseText = '潮水灌满洞室，你们被深海的黑暗吞没。';

  Object.keys(pit.locations).forEach(function (id) {
    var l = pit.locations[id];
    l.flood = 0;
    l.revealed = true;
    l.inPlay = true;
  });
  pit.locations[PL.start].keyOn = 'purple';
  pit.locations[PL.bone].keyOn = 'yellow';
  pit.locations[PL.fish].keyOn = 'red';
  pit.locations[PL.idol].keyOn = 'blue';
  pit.locations[PL.exit].flood = 2;

  pit.act[0].autoAdvance = false;
  pit.act[0].text = '目标：在洞室中集齐 3 个线索，唤醒深坑底下的东西。';
  pit.act[1].autoAdvance = false;
  pit.act[1].allResigned = true;

  pit.setup = (pit.setup || []).concat([
    { op: 'log', text: '开局：全员在陌生洞室醒来；五色钥匙分布在洞室，绿色钥匙在达贡祭坛；封印出口初始完全淹没。' }
  ]);

  pit.hooks = pit.hooks || {};
  pit.hooks.setup = function (state) {
    state.flags.pitKeysFound = 0;
    state.flags.pitBossDepth = true;
    state.pitBossDepth = { health: 3, doom: 0 };
    Object.keys(state.locations).forEach(function (id) { state.locations[id].flood = 0; });
    state.locations[PL.exit].flood = 2;
  };

  pit.hooks.roundEnd = function (state) {
    if (state.phase === 'ended' || !state.act) return;
    if (state.act.stage === 1) {
      var total = pitLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
      if (total >= 3) {
        E.helpers.log(state, '三个线索拼出记忆碎片，深坑里的东西醒了。');
        E.helpers.advanceAct(state);
      }
    }
  };

  pit.hooks.actAdvanced = function (state, payload) {
    if (!payload || payload.stage !== 2) return;
    var lead = pitLiving(state)[0] || state.players[0];
    var b = pitBoss(state);
    if (!b && lead) {
      b = pitReleaseBoss(state, lead, false);
    }
    E.helpers.log(state, '混生畸物从淤泥里爬出，堵住了退路。');
  };

  pit.hooks.agendaAdvanced = function (state, payload) {
    if (!payload) return;
    if (payload.terminal) {
      pitLiving(state).forEach(function (p) {
        E.helpers.takeDamage(state, p, 99, { direct: true });
        if (p.trauma) p.trauma.physical = (Number(p.trauma.physical) || 0) + 1;
      });
      if (state.phase !== 'ended') E.helpers.endGame(state, 'lose', pit.loseText);
      return;
    }
    if (payload.stage === 2) {
      pitRaiseAll(state, 1);
      E.helpers.log(state, '水位上涨，所有洞室被淹到膝盖。');
    } else if (payload.stage === 3) {
      pitRaiseAll(state, 2);
      E.helpers.log(state, '潮水彻底灌满洞室，空气开始不够。');
    }
  };

  pit.hooks.turnStart = function (state, payload) {
    if (payload && payload.inv) payload.inv.flags = payload.inv.flags || {};
    if (payload && payload.inv) payload.inv.flags.pitAir = false;
  };

  pit.hooks.enterLocation = function (state, payload) {
    if (!payload || !payload.inv || !payload.location) return;
    if (pitFlood(payload.location) < 2) {
      payload.inv.flags = payload.inv.flags || {};
      payload.inv.flags.pitAir = true;
    }
  };

  pit.hooks.turnEnd = function (state, payload) {
    if (!payload || !payload.inv || payload.inv.defeated || payload.inv.resigned) return;
    var here = state.locations[payload.inv.location];
    if (here && pitFlood(here) >= 2 && !(payload.inv.flags && payload.inv.flags.pitAir)) {
      E.helpers.takeDamage(state, payload.inv, 5, { direct: true });
      E.helpers.log(state, payload.inv.name + '在完全淹没的洞室里呛水。');
    }
  };

  pit.hooks.enemyEvaded = function (state, payload) {
    var e = payload && payload.enemy;
    var inv = payload && payload.inv;
    var margin = Number(payload && payload.margin) || 0;
    if (!e || !inv || e.key !== 'oa_e_07041_07053') return;
    if (margin >= 2) {
      var colors = ['yellow', 'red', 'blue', 'purple'];
      var color = colors.filter(function (c) { return pitKeys(inv).indexOf(c) < 0; })[0];
      if (color) {
        pitGiveKey(state, inv, color);
        E.helpers.log(state, '混生畸物在挣扎中掉出一把钥匙。');
      }
    }
    if (pitKeys(inv).length && e.health > 0) {
      // 交战且有钥匙时，它抢走一把或攻击；这里选择抢钥匙，避免额外攻击判定。
      var lost = inv.keys.pop();
      e.keys = e.keys || [];
      e.keys.push(lost);
      E.helpers.log(state, '混生畸物夺走了' + KEY_NAMES[lost]);
    }
  };

  pit.locationAbilitiesFor = function (state, loc, inv) {    if (!loc || !inv) return [];
    var list = [];
    if (loc.keyOn && !(Number(loc.clues) || 0) && !loc.revealedKeyTaken) {
      list.push({
        label: '快速：从' + (KEY_NAMES[loc.keyOn] || '钥匙') + '藏身处取出钥匙（无线索时）', cost: 0,
        can: function (st, iv) {
          return (Number(st.locations[loc.id].clues) || 0) > 0 ? '先调查完这里的线索' : null;
        },
        use: function (st, iv) {
          var color = loc.keyOn;
          if (!pitGiveKey(st, iv, color, loc)) return { text: '这里已经没有钥匙了' };
          loc.revealedKeyTaken = true;
          return { text: '你从缝隙里摸出了' + KEY_NAMES[color] };
        }
      });
    }
    if (loc.id === PL.altar && !state.flags.pitGreenTaken) {
      list.push({
        label: '行动：在达贡祭坛用蓝钥匙或三把钥匙换绿钥匙', cost: 1,
        can: function (st, iv) {
          if (st.flags.pitGreenTaken) return '绿钥匙已被取走';
          if (pitKeys(iv).indexOf('blue') < 0 && pitKeys(iv).length < 3) return '需要蓝钥匙或至少三把钥匙';
          if (pitKeys(iv).indexOf('green') >= 0) return '你已经有绿钥匙';
          return null;
        },
        use: function (st, iv) {
          var payers = pitLiving(st).filter(function (p) { return p.location === loc.id; });
          var total = payers.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
          if (total < 2 * Math.max(1, payers.length)) return { text: '线索不足，祭坛没有回应' };
          var need = 2 * Math.max(1, payers.length);
          payers.forEach(function (p) {
            var take = Math.min(need, Number(p.clues) || 0);
            p.clues -= take;
            need -= take;
          });
          pitGiveKey(st, iv, 'green');
          st.flags.pitGreenTaken = true;
          E.helpers.log(st, '祭坛下的暗格打开了，绿色钥匙泛着冷光。');
          return { text: '你拿到了绿色钥匙' };
        }
      });
    }
    if (loc.id === PL.bone && pitKeys(inv).indexOf('yellow') >= 0 && !state.flags.pitBoneMemory) {
      list.push({
        label: '快速：用黄色钥匙比对骨坑缺口', cost: 0,
        use: function (st, iv) {
          st.flags.pitBoneMemory = true;
          E.helpers.gainClues(st, iv, 1);
          return { text: '记忆闪回：黄色钥匙正好补上遗骨缺失的一块' };
        }
      });
    }
    if (loc.id === PL.fish && pitKeys(inv).indexOf('red') >= 0 && !state.flags.pitFishMemory) {
      list.push({
        label: '快速：用红色钥匙打开鱼坟里的雕像', cost: 0,
        use: function (st, iv) {
          st.flags.pitFishMemory = true;
          iv.resources = (Number(iv.resources) || 0) + 2;
          return { text: '记忆闪回：雕像与红色钥匙严丝合缝' };
        }
      });
    }
    return list.slice(0, 2);
  };

  pit.locationAbilityFor = pit.locationAbilitiesFor;

  function pitStashBoss(state) {
    var b = pitBoss(state);
    if (!b) return false;
    state.pitBossDepth = { health: Math.max(1, Number(b.health) || 3), doom: Number(b.doom) || 0 };
    state.enemies = (state.enemies || []).filter(function (e) { return e !== b; });
    state.flags.pitBossDepth = true;
    E.helpers.log(state, '混生畸物沉回深渊。');
    return true;
  }

  function pitReleaseBoss(state, inv, immediateAttack) {
    if (!state || !inv) return null;
    var b = pitBoss(state);
    if (!b) {
      b = E.helpers.spawnEnemy(state, 'oa_e_07041_07053', inv.location);
      if (b && state.pitBossDepth) {
        b.health = Math.max(1, Number(state.pitBossDepth.health) || b.health);
        b.doom = Number(state.pitBossDepth.doom) || 0;
      }
    }
    state.pitBossDepth = null;
    state.flags.pitBossDepth = false;
    if (!b) return null;
    b.location = inv.location;
    b.engaged = true;
    b.engagedWith = [inv.id];
    b.exhausted = false;
    E.helpers.log(state, '混生畸物从深渊中爬出，与' + inv.name + '交战。');
    if (immediateAttack) E.helpers.enemyAttackNow(state, b, inv, Number(b.damage) || 0, Number(b.horror) || 0);
    return b;
  }

  pit.encounterSurge = function (state, inv, card) {
    if (card && card.key === 'oa_t_07041_07055' && state.flags.pitDepthsSurge) {
      state.flags.pitDepthsSurge = false;
      return true;
    }
    return false;
  };

  E.registerEncounterEffect('pitEyeless', function (state, card, rng, inv) {
    if (!inv) inv = state.inv;
    E.helpers.runTestThen(state, 'agi', 3, rng || Math.random, { inv: inv }, function (ok) {
      if (ok) return;
      if (pitBoss(state)) {
        var b = pitBoss(state);
        b.exhausted = false;
        b.location = inv.location;
        b.engaged = true;
        b.engagedWith = [inv.id];
        E.helpers.log(state, '有眼无珠：混生畸物循声扑向' + inv.name + '。');
        E.helpers.enemyAttackNow(state, b, inv, Number(b.damage) || 0, Number(b.horror) || 0);
      } else {
        pitReleaseBoss(state, inv, true);
      }
    });
  });

  E.registerEncounterEffect('pitFromDepths', function (state, card, rng, inv) {
    if (!inv) inv = state.inv;
    if (pitStashBoss(state)) {
      state.flags.pitDepthsSurge = true;
      E.helpers.log(state, '来自深渊：混生畸物沉入深渊，这张卡获得涌动。');
      return;
    }
    pitReleaseBoss(state, inv, false);
  });

  (pit.encounters || []).forEach(function (c) {
    var id = String(c.cardId || c.id || c.key || '');
    if (id.indexOf('07054') >= 0) {
      c.effect = 'pitEyeless';
      delete c.test;
    } else if (id.indexOf('07055') >= 0) {
      c.effect = 'pitFromDepths';
      c.surgeIf = 'pitBossInPlay';
      delete c.test;
    }
  });

  /* ------------------------------------------------------------------ */
  /* The Drowned City · 溺亡城区 (11536)                                 */
  /* ------------------------------------------------------------------ */
  var drowned = E.SCENARIOS.oa_11536;
  if (!drowned) return;

  var DL = {
    core: 'oa_11536_11540', coreOn: 'oa_11536_11540b', trench: 'oa_11536_11541',
    acropolis1: 'oa_11536_11542', acropolis2: 'oa_11536_11543',
    ruins1: 'oa_11536_11544', ruins2: 'oa_11536_11545',
    reef1: 'oa_11536_11546', reef2: 'oa_11536_11547', vault: 'oa_11536_11548'
  };
  var DROWNED_SEABED = [DL.trench, DL.acropolis1, DL.acropolis2, DL.ruins1, DL.ruins2, DL.reef1, DL.reef2, DL.vault];

  function drownedLiving(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
  }
  function drownedFlood(loc) { return Number(loc && loc.flood) || 0; }
  function drownedCoreActive(state) {
    return DROWNED_SEABED.filter(function (id) {
      var l = state.locations[id];
      return l && l.revealed && drownedFlood(l) === 0;
    }).length >= 6;
  }
  function drownedPayGroup(state, locId, need) {
    var payers = drownedLiving(state).filter(function (p) { return p.location === locId; });
    var total = payers.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    if (total < need) return false;
    payers.forEach(function (p) {
      var take = Math.min(need, Number(p.clues) || 0);
      p.clues -= take;
      need -= take;
    });
    return true;
  }
  function drownedSetCore(state) {
    var active = drownedCoreActive(state);
    if (!!state.flags.drownedCoreOn === active) return;
    state.flags.drownedCoreOn = active;
    var from = state.locations[active ? DL.core : DL.coreOn];
    var to = state.locations[active ? DL.coreOn : DL.core];
    if (from) from.inPlay = false;
    if (to) {
      to.inPlay = true;
      to.revealed = true;
      to.clues = Number(to.clues) || 0;
    }
    drownedLiving(state).forEach(function (p) {
      if (p.location === (active ? DL.core : DL.coreOn)) p.location = active ? DL.coreOn : DL.core;
    });
    E.helpers.log(state, active ? '六处海床露出水面，屏障核心重新激活。' : '海水重新漫过海床，屏障核心熄灭。');
  }
  function drownedRaise(loc, n) {
    if (!loc) return;
    loc.flood = Math.min(2, drownedFlood(loc) + (Number(n) || 1));
  }
  function drownedLower(loc, n) {
    if (!loc) return;
    loc.flood = Math.max(0, drownedFlood(loc) - (Number(n) || 1));
  }

  drowned.fidelity = 'manual';
  drowned.how = '官方卡面手工化：8 处海床用 0/1/2 级淹没表示；共同花线索抽水，六处完全抽干后屏障核心翻面；在激活的核心花 2/人线索取走屏障节点；全员在核心结束一轮即结算结局。';
  drowned.start = DL.core;
  drowned.startLabel = '潜入屏障核心';
  drowned.startStage = 1;
  drowned.winOnFinalAct = false;
  drowned.winText = '你拆下屏障节点，海底穹顶开始崩塌。';
  drowned.win2Text = '核心重新运转，但你们没能带走屏障节点。';
  drowned.loseText = '穹顶崩塌，海水吞没了所有人。';

  Object.keys(drowned.locations).forEach(function (id) {
    var l = drowned.locations[id];
    l.inPlay = true;
    l.revealed = true;
    l.flood = 0;
    l.depth = 0;
  });
  drowned.locations[DL.coreOn].inPlay = false;
  // 深处先被海水灌满，浅处尚可呼吸。
  [DL.trench, DL.acropolis1, DL.acropolis2].forEach(function (id) { drowned.locations[id].flood = 2; });
  [DL.ruins1, DL.ruins2].forEach(function (id) { drowned.locations[id].flood = 1; });
  drowned.locations[DL.core].links = [DL.coreOn];
  drowned.locations[DL.coreOn].links = [DL.core, DL.trench];

  drowned.act[0].autoAdvance = false;
  drowned.act[0].text = '目标：抽干海床，让屏障核心重新激活；全员位于已激活的核心时，在轮结束时推进。';
  drowned.act[0].action = {
    label: '快速：共同花 1/人线索，降低本地淹没等级', cost: 0,
    can: function (state, inv) {
      var here = state.locations[inv.location];
      if (!here) return '不在地点';
      if (!state.flags.drownedCoreOn && inv.location === DL.core) return '核心尚未激活';
      if ((Number(here.flood) || 0) <= 0) return '这里已经抽干';
      if (!drownedPayGroup(state, inv.location, drownedLiving(state).filter(function (p) { return p.location === inv.location; }).length)) return '线索不足';
      return null;
    },
    use: function (state, inv) {
      var here = state.locations[inv.location];
      drownedLower(here, 1);
      inv.flags = inv.flags || {};
      inv.flags.drownedAir = true;
      drownedSetCore(state);
      E.helpers.log(state, here.name + '的淹没等级降到 ' + drownedFlood(here));
      return { text: '你们合力抽走了一部分海水' };
    }
  };

  drowned.hooks = drowned.hooks || {};
  drowned.hooks.setup = function (state) {
    state.flags.drownedCoreOn = false;
    state.flags.drownedNodeTaken = false;
    DROWNED_SEABED.forEach(function (id) { state.locations[id].flood = 0; });
    [DL.trench, DL.acropolis1, DL.acropolis2].forEach(function (id) { state.locations[id].flood = 2; });
    [DL.ruins1, DL.ruins2].forEach(function (id) { state.locations[id].flood = 1; });
    state.locations[DL.coreOn].inPlay = false;
    drownedSetCore(state);
  };

  drowned.hooks.enterLocation = function (state, payload) {
    if (!payload || !payload.inv || !payload.location) return;
    if (drownedFlood(payload.location) < 2) {
      payload.inv.flags = payload.inv.flags || {};
      payload.inv.flags.drownedAir = true;
    }
  };

  drowned.hooks.turnStart = function (state, payload) {
    if (payload && payload.inv) {
      payload.inv.flags = payload.inv.flags || {};
      payload.inv.flags.drownedAir = false;
    }
    drownedSetCore(state);
  };

  drowned.hooks.turnEnd = function (state, payload) {
    if (!payload || !payload.inv || payload.inv.defeated || payload.inv.resigned) return;
    var inv = payload.inv;
    var here = state.locations[inv.location];
    if (!here) return;
    if (here.id === DL.acropolis1) drownedRaise(here, 1);
    else if (here.id === DL.acropolis2) {
      var next = state.locations[here.links[0]];
      drownedRaise(next || here, 1);
    } else if (here.id === DL.ruins1 || here.id === DL.ruins2) drownedRaise(here, 1);
    if (drownedFlood(here) >= 2 && !(inv.flags && inv.flags.drownedAir)) {
      E.helpers.takeDamage(state, inv, 5, { direct: true });
      E.helpers.log(state, inv.name + '在完全淹没的地点耗尽空气。');
    }
  };

  drowned.hooks.enemyPhaseStart = function (state) {
    (state.enemies || []).forEach(function (e) {
      if (e.health <= 0) return;
      var at = state.locations[e.location];
      if (!at) return;
      if (e.key === 'oa_e_11536_11537b' || e.key === 'oa_e_11536_11551') {
        if (!e.exhausted) drownedRaise(at, 1);
      }
    });
    drownedSetCore(state);
  };

  drowned.hooks.agendaAdvanced = function (state, payload) {
    if (!payload) return;
    if (payload.terminal) {
      drownedLiving(state).forEach(function (p) {
        E.helpers.takeDamage(state, p, 99, { direct: true });
        if (p.trauma) p.trauma.physical = (Number(p.trauma.physical) || 0) + 1;
      });
      if (state.phase !== 'ended') E.helpers.endGame(state, 'lose', drowned.loseText);
      return;
    }
    if (payload.stage === 2) {
      DROWNED_SEABED.forEach(function (id) { drownedRaise(state.locations[id], 1); });
      E.helpers.log(state, '水位继续上涨，海床又被淹回去一层。');
      drownedSetCore(state);
    }
  };

  drowned.hooks.roundEnd = function (state) {
    if (state.phase === 'ended') return;
    drownedSetCore(state);
    var living = drownedLiving(state);
    if (!living.length) return;
    if (!state.flags.drownedCoreOn) return;
    var coreId = state.flags.drownedCoreOn ? DL.coreOn : DL.core;
    if (living.every(function (p) { return p.location === coreId; })) {
      E.helpers.log(state, '所有幸存者在屏障核心汇合。');
      E.helpers.endGame(state, 'win', state.flags.drownedNodeTaken ? drowned.winText : drowned.win2Text);
    }
  };

  drowned.locationAbilitiesFor = function (state, loc, inv) {
    if (!loc || !inv) return [];
    var list = [];
    if (loc.id === DL.coreOn && !state.flags.drownedNodeTaken) {
      list.push({
        label: '行动：共同花 2/人线索，取走屏障节点', cost: 1,
        can: function (st, iv) {
          if (st.flags.drownedNodeTaken) return '节点已经被取走';
          var n = drownedLiving(st).filter(function (p) { return p.location === iv.location; }).length;
          if (!drownedPayGroup(st, iv.location, 2 * Math.max(1, n))) return '线索不足';
          return null;
        },
        use: function (st, iv) {
          st.flags.drownedNodeTaken = true;
          st.storyAssets = st.storyAssets || [];
          st.storyAssets.push({
            key: 'drownedBarrierNode', cardId: '11539b', name: '屏障节点', controller: iv.id,
            location: iv.location, story: true,
            text: '支撑穹顶的唯一能源。带它离开就能关闭这片海底城区。'
          });
          E.helpers.log(st, '你拆下屏障节点，穹顶开始剧烈震动。');
          return { text: '屏障节点到手' };
        }
      });
    }
    if (loc.id === DL.core && state.flags.drownedCoreOn) {
      list.push({
        label: '行动：降低核心淹没并让相邻地点 +3/人线索（每轮一次）', cost: 1,
        can: function (st, iv) {
          if (st.flags.drownedCoreDrainRound === st.round) return '本轮已经用过';
          return null;
        },
        use: function (st, iv) {
          st.flags.drownedCoreDrainRound = st.round;
          drownedLower(loc, 1);
          var adj = st.locations[loc.links[0]];
          if (adj) adj.clues = (Number(adj.clues) || 0) + 3 * Math.max(1, drownedLiving(st).length);
          return { text: '核心把水排出，相邻海床露出新的线索' };
        }
      });
    }
    if (loc.id === DL.acropolis1 || loc.id === DL.acropolis2) {
      list.push({
        label: '行动：提升本地点淹没，降低任意地点淹没（每场两次）', cost: 1,
        can: function (st, iv) {
          if ((Number(st.flags.drownedAcropolisUses) || 0) >= 2) return '每场最多两次';
          return null;
        },
        use: function (st, iv) {
          st.flags.drownedAcropolisUses = (Number(st.flags.drownedAcropolisUses) || 0) + 1;
          drownedRaise(loc, 1);
          var best = Object.keys(st.locations).map(function (id) { return st.locations[id]; })
            .filter(function (l) { return drownedFlood(l) > 0; })
            .sort(function (a, b) { return drownedFlood(b) - drownedFlood(a); })[0];
          if (best) drownedLower(best, 1);
          drownedSetCore(st);
          return { text: '你把水引向卫城，另一处地点露了出来' };
        }
      });
    }
    if (loc.id === DL.ruins1 && !state.flags.drownedRuinRes) {
      list.push({
        label: '行动：共同花 5 资源，降低本地或相邻淹没（每轮一次）', cost: 1,
        can: function (st, iv) {
          if (st.flags.drownedRuinRound === st.round) return '本轮已经用过';
          var payers = drownedLiving(st).filter(function (p) { return p.location === loc.id; });
          var total = payers.reduce(function (n, p) { return n + (Number(p.resources) || 0); }, 0);
          return total < 5 ? '资源不足 5' : null;
        },
        use: function (st, iv) {
          st.flags.drownedRuinRound = st.round;
          st.flags.drownedRuinRes = true;
          var payers = drownedLiving(st).filter(function (p) { return p.location === loc.id; });
          var need = 5;
          payers.forEach(function (p) {
            var take = Math.min(need, Number(p.resources) || 0);
            p.resources -= take;
            need -= take;
          });
          drownedLower(loc, 1);
          drownedSetCore(st);
          return { text: '你们用撬棍和绳索排掉了遗迹里的水' };
        }
      });
    }
    if (loc.id === DL.reef1 && !state.flags.drownedReefReward) {
      list.push({
        label: '行动×2：抽 2 张牌、得 2 资源，并生成海底寄生虫（每场一次）', cost: 2,
        use: function (st, iv) {
          st.flags.drownedReefReward = true;
          E.helpers.drawCards(st, iv, 2);
          iv.resources = (Number(iv.resources) || 0) + 2;
          E.helpers.spawnEnemy(st, 'oa_e_11536_11549', loc.id);
          return { text: '珊瑚礁里既有补给，也有寄生虫' };
        }
      });
    }
    if (loc.id === DL.vault && !state.flags.drownedRelicTaken) {
      list.push({
        label: '行动：弃 2 张手牌，取得黑曜石遗物（每场一次）', cost: 1,
        can: function (st, iv) { return (iv.hand || []).length < 2 ? '手牌不足 2 张' : null; },
        use: function (st, iv) {
          st.flags.drownedRelicTaken = true;
          iv.hand.splice(0, 2);
          st.storyAssets = st.storyAssets || [];
          st.storyAssets.push({
            key: 'drownedObsidian', cardId: '11552', name: '黑曜石遗物', controller: iv.id,
            location: iv.location, story: true, relic: true,
            text: '古代珍馆里的黑曜石遗物，能在深水中保持干燥。'
          });
          return { text: '你取走了黑曜石遗物' };
        }
      });
    }
    return list.slice(0, 2);
  };

  /* ------------------------------------------------------------------ */
  /* The Drowned City · 西墙 (11517)                                     */
  /* ------------------------------------------------------------------ */
  var west = E.SCENARIOS.oa_11517;
  if (!west) return;

  var WLL = {
    road1: 'oa_11517_11521', road2: 'oa_11517_11522', road3: 'oa_11517_11523',
    road4: 'oa_11517_11524', road5: 'oa_11517_11525', stair: 'oa_11517_11526',
    hut: 'oa_11517_11527', ruins: 'oa_11517_11528', obsidian: 'oa_11517_11529',
    wall: 'oa_11517_11530', vault: 'oa_11517_11532'
  };

  function westLiving(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
  }
  function westFlood(loc) { return Number(loc && loc.flood) || 0; }
  function westPay(state, locId, need) {
    var payers = westLiving(state).filter(function (p) { return p.location === locId; });
    var total = payers.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    if (total < need) return false;
    payers.forEach(function (p) {
      var take = Math.min(need, Number(p.clues) || 0);
      p.clues -= take;
      need -= take;
    });
    return true;
  }
  function westLower(loc, n) { if (loc) loc.flood = Math.max(0, westFlood(loc) - (Number(n) || 1)); }
  function westRaise(loc, n) { if (loc) loc.flood = Math.min(2, westFlood(loc) + (Number(n) || 1)); }

  west.fidelity = 'manual';
  west.how = '官方卡面手工化：11 层西墙按深度设置淹没等级，可从任意地点花线索抽水；第一幕全员抵达黑曜石基层，第二幕全员返回西墙；完全淹没且未换气会受 5 点直接伤害。';
  west.start = WLL.road1;
  west.startLabel = '沿危险道路下潜';
  west.startStage = 1;
  west.winOnFinalAct = false;
  west.winText = '你们从西墙浮出水面，带回了海底秘库的坐标。';
  west.loseText = '海水与时间一起耗尽了你们。';

  var WEST_FLOOD = {
    11521: 0, 11522: 1, 11523: 1, 11524: 2, 11525: 2, 11526: 2,
    11527: 2, 11528: 2, 11529: 2, 11530: 2, 11532: 2
  };
  Object.keys(west.locations).forEach(function (id) {
    var card = id.split('_').pop();
    var l = west.locations[id];
    l.flood = Number(WEST_FLOOD[card]) || 0;
    l.depth = Number(card) >= 11530 ? 9 : (Number(card) >= 11529 ? 8 : Math.max(1, Number(card) - 11520));
    l.inPlay = true;
    l.revealed = true;
  });

  west.act[0].autoAdvance = false;
  west.act[0].text = '目标：全员抵达黑曜石基层，在轮结束时推进。';
  west.act[1].autoAdvance = false;
  west.act[1].text = '目标：全员返回西墙，在轮结束时推进。';
  west.act[1].name = '浮出城墙';
  west.act[1].label = '第2幕 · 浮出城墙';

  west.act[0].action = {
    label: '快速：共同花 1/人线索，降低本地淹没等级', cost: 0,
    can: function (state, inv) {
      var here = state.locations[inv.location];
      if (!here) return '不在地点';
      if (westFlood(here) <= 0) return '这里已经抽干';
      var n = westLiving(state).filter(function (p) { return p.location === inv.location; }).length;
      if (!westPay(state, inv.location, n)) return '线索不足';
      return null;
    },
    use: function (state, inv) {
      var here = state.locations[inv.location];
      westLower(here, 1);
      inv.flags = inv.flags || {};
      inv.flags.westAir = true;
      return { text: here.name + '的水位降到 ' + westFlood(here) };
    }
  };

  west.hooks = west.hooks || {};
  west.hooks.setup = function (state) {
    Object.keys(state.locations).forEach(function (id) {
      var card = id.split('_').pop();
      state.locations[id].flood = Number(WEST_FLOOD[card]) || 0;
    });
  };

  west.hooks.turnStart = function (state, payload) {
    if (payload && payload.inv) {
      payload.inv.flags = payload.inv.flags || {};
      payload.inv.flags.westAir = false;
    }
  };

  west.hooks.enterLocation = function (state, payload) {
    if (!payload || !payload.inv || !payload.location) return;
    if (westFlood(payload.location) < 2) {
      payload.inv.flags = payload.inv.flags || {};
      payload.inv.flags.westAir = true;
    }
    if (payload.location.id === WLL.road1 && payload.location.depth > 1) {
      E.helpers.takeDamage(state, payload.inv, 1, { direct: true });
    }
  };

  west.hooks.turnEnd = function (state, payload) {
    if (!payload || !payload.inv || payload.inv.defeated) return;
    var inv = payload.inv;
    var here = state.locations[inv.location];
    if (!here) return;
    if (westFlood(here) >= 2 && !(inv.flags && inv.flags.westAir)) {
      E.helpers.takeDamage(state, inv, 5, { direct: true });
      E.helpers.log(state, inv.name + '在完全淹没的西墙里窒息。');
    }
  };

  west.hooks.roundEnd = function (state) {
    if (state.phase === 'ended' || !state.act) return;
    var living = westLiving(state);
    if (!living.length) return;
    if (state.act.stage === 1) {
      if (living.every(function (p) { return p.location === WLL.obsidian; })) {
        E.helpers.log(state, '你们抵达黑曜石基层，发现通往海底秘库的通道。');
        E.helpers.advanceAct(state);
      }
    } else if (state.act.stage === 2) {
      if (living.every(function (p) { return p.location === WLL.wall; })) {
        E.helpers.endGame(state, 'win', west.winText);
      }
    }
  };

  west.hooks.agendaAdvanced = function (state, payload) {
    if (payload && payload.terminal && state.phase !== 'ended') {
      westLiving(state).forEach(function (p) {
        E.helpers.takeDamage(state, p, 99, { direct: true });
        if (p.trauma) p.trauma.horror = (Number(p.trauma.horror) || 0) + 1;
      });
      E.helpers.endGame(state, 'lose', west.loseText);
    }
  };

  west.locationAbilitiesFor = function (state, loc, inv) {
    if (!loc || !inv) return [];
    var list = [];
    if (loc.id === WLL.ruins && !state.flags.westRune) {
      list.push({
        label: '行动：翻译破碎遗迹上的符文（每场一次）', cost: 1,
        use: function (st, iv) {
          st.flags.westRune = true;
          E.helpers.gainClues(st, iv, 1);
          return { text: '你在石壁上读出“陌客”这个名字' };
        }
      });
    }
    if (loc.id === WLL.wall && !state.flags.westDraw) {
      list.push({
        label: '行动×2：在西墙抽 3 张牌（每场一次）', cost: 2,
        use: function (st, iv) {
          st.flags.westDraw = true;
          E.helpers.drawCards(st, iv, 3);
          return { text: '你在西墙的壁龛里找到可用的装备' };
        }
      });
    }
    if (loc.id === WLL.obsidian && !state.flags.westStairSpawn) {
      list.push({
        label: '行动：检定智力 3，取出海床壁缘（每场一次）', cost: 1,
        can: function () { return null; },
        use: function (st, iv) {
          st.flags.westStairSpawn = true;
          E.helpers.runTestThen(st, 'intellect', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
            E.helpers.takeDamage(st, iv, 1, { direct: true });
            return { text: '石壁崩落，你被碎屑砸伤' };
          }
          iv.resources = (Number(iv.resources) || 0) + 2;
          return { text: '你取出一块带符文的壁缘' };
        
});}
      });
    }
    if (loc.id === WLL.vault && !state.flags.westVaultOpen) {
      list.push({
        label: '行动：检定智力（深度 9），打开海底秘库', cost: 1,
        use: function (st, iv) {
          E.helpers.runTestThen(st, 'intellect', 9, Math.random, { inv: iv }, (ok) => {
if (!ok) {
            return { text: '秘库的门纹丝不动' };
          }
          st.flags.westVaultOpen = true;
          st.storyAssets = st.storyAssets || [];
          st.storyAssets.push({
            key: 'westVaultMap', cardId: '11532b', name: '海底秘库海图', controller: iv.id,
            location: iv.location, story: true,
            text: '记录着西墙深处另一条通往海面的路线。'
          });
          return { text: '你打开了海底秘库' };
        
});}
      });
    }
    return list.slice(0, 2);
  };

  /* ------------------------------------------------------------------ */
  /* Dark Revelations · 夜之乱臣 (83016)                                 */
  /* ------------------------------------------------------------------ */
  var night = E.SCENARIOS.oa_83016;
  if (!night) return;

  var NL = {
    dream: 'oa_83016_83022a', abyss: 'oa_83016_83023a', tunnel: 'oa_83016_83024a',
    stair: 'oa_83016_83025a', cave: 'oa_83016_83026a', entrance: 'oa_83016_83028'
  };
  var NIGHT_CHAIN = [NL.abyss, NL.tunnel, NL.stair, NL.cave];

  function nightLiving(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
  }
  function nightClues(state) {
    return nightLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
  }
  function nightPay(state, need) {
    var left = Number(need) || 0;
    nightLiving(state).forEach(function (p) {
      if (left <= 0) return;
      var take = Math.min(left, Number(p.clues) || 0);
      p.clues -= take;
      left -= take;
    });
    return left === 0;
  }
  function nightForce(state) { return Number(state.flags.deepForce) || 1; }
  function nightBoost(state, n) {
    state.flags.deepForce = Math.max(0, nightForce(state) + (Number(n) || 1));
    E.helpers.log(state, '深渊之力变为 ' + state.flags.deepForce);
  }
  function nightIthagra(state) {
    return (state.enemies || []).filter(function (e) { return e.key === 'oa_e_83016_83027a' && e.health > 0; })[0];
  }
  function nightRevealNext(state) {
    var next = NIGHT_CHAIN.filter(function (id) { return state.locations[id] && state.locations[id].inPlay === false; })[0];
    if (!next) return null;
    state.locations[next].inPlay = true;
    state.locations[next].revealed = true;
    return state.locations[next];
  }

  night.fidelity = 'manual';
  night.how = '官方卡面手工化：从惊悚入口逐层探索幻梦境；第二幕全员带线索进入梦境之间并面对伊扎法拉；第三幕消耗/谈判伊扎法拉后推进；深渊之力随议程增长并调整谈判难度。';
  night.start = NL.entrance;
  night.startLabel = '抵达惊悚入口';
  night.startStage = 1;
  night.winOnFinalAct = false;
  night.winText = '伊扎法拉被拖回深渊，沉梦者终于醒来。';
  night.loseText = '伊扎法拉吞掉最后的灵魂，梦境彻底沉入深渊。';

  Object.keys(night.locations).forEach(function (id) {
    night.locations[id].inPlay = id === NL.entrance;
    night.locations[id].revealed = id === NL.entrance;
  });
  night.locations[NL.entrance].links = [NL.cave];
  night.locations[NL.dream].links = [NL.abyss];

  night.act[0].autoAdvance = false;
  night.act[0].action = '探索：抽取探索牌堆顶牌，若是连接地点则放置入场并移动';
  night.act[0].text = '目标：在惊悚入口集齐 2 个线索，找到通往梦境深处的入口。';
  night.act[1].autoAdvance = false;
  night.act[1].action = '探索：抽取探索牌堆顶牌，若是连接地点则放置入场并移动';
  night.act[1].text = '目标：全员位于惊悚入口并共同花 1 个线索，进入梦境之间。';
  night.act[2].autoAdvance = false;
  night.act[2].text = '目标：伊扎法拉被消耗后，在他所在地点行动推进。';

  night.hooks = night.hooks || {};
  E.ENEMIES['oa_e_83016_83027a'] = Object.assign(E.ENEMIES['oa_e_83016_83027a'] || {}, {
    key: 'oa_e_83016_83027a', cardId: '83027a', name: '伊札法拉',
    hunter: true, retaliate: true,
    healthBonusPerInvestigator: 5,
    cannotBeDefeatedByDamage: true,
    actionAbility: {
      type: 'parleyIthagra', label: '行动：谈判（意志或智力，难度=深渊之力）', cost: 1,
      custom: function (state, inv, enemy, action, rng) {
        var diff = Math.max(1, nightForce(state));
        var stat = (E.helpers.totalStat && E.helpers.totalStat(state, inv, 'int') > E.helpers.totalStat(state, inv, 'will')) ? 'int' : 'will';
        return E.helpers.runTestThen(state, stat, diff, rng || Math.random, { inv: inv }, function (ok) {
          if (!ok) {
            enemy.engaged = true; enemy.engagedWith = [inv.id];
            if (E.helpers.enemyAttackNow) E.helpers.enemyAttackNow(state, enemy, inv, enemy.damage, enemy.horror);
            return { ok: true, state: state };
          }
          enemy.flipped = true; enemy.exhausted = true;
          state.flags.nightNegotiated = true;
          E.helpers.log(state, '伊札法拉被翻面，逆乱暗夜显露。');
          return { ok: true, state: state };
        });
      }
    }
  });
  night.hooks.setup = function (state) {
    state.flags.deepForce = 1;
    state.flags.nightEntered = false;
    state.flags.nightNegotiated = false;
  };

  night.setup = [
    { op: 'log', text: '惊悚入口入场；梦境之间放在一边，探索牌堆洗混，深渊之力设为1。' },
    { op: 'log', text: '每位调查员从惊悚入口开始；伊札法拉在梦境之间揭示时生成，健康为5/人。' }
  ];
  night.hooks.roundEnd = function (state) {
    if (state.phase === 'ended' || !state.act) return;
    var living = nightLiving(state);
    if (!living.length) return;
    if (state.act.stage === 1) {
      if (nightClues(state) >= 2) {
        if (nightPay(state, 2)) {
          E.helpers.log(state, '两个线索指向入口下的裂隙。');
          E.helpers.advanceAct(state);
        }
      }
    } else if (state.act.stage === 2) {
      if (living.every(function (p) { return p.location === NL.entrance; }) && nightPay(state, 1)) {
        nightEnterDream(state);
        E.helpers.advanceAct(state);
      }
    }
  };

  function nightEnterDream(state) {
    if (state.flags.nightEntered) return;
    state.flags.nightEntered = true;
    Object.keys(state.locations).forEach(function (id) {
      state.locations[id].inPlay = id === NL.dream;
      state.locations[id].revealed = id === NL.dream;
    });
    state.locations[NL.dream].links = [NL.abyss];
    nightLiving(state).forEach(function (p) { p.location = NL.dream; });
    var existing = nightIthagra(state);
    if (!existing) {
      existing = E.helpers.spawnEnemy(state, 'oa_e_83016_83027a', NL.dream);
      if (existing) {
        existing.health = 5 + 5 * Math.max(1, nightLiving(state).length);
        existing.maxHealth = existing.health;
      }
    }
    E.helpers.log(state, '你们踏进梦境之间，伊扎法拉正在那里等候。');
  }
  night.enterDream = nightEnterDream;

  night.hooks.enterLocation = function (state, payload) {
    if (!payload || !payload.location) return;
    if (state.act && state.act.stage === 2 && payload.location.id === NL.entrance) {
      // 进入入口只是到达，不自动进梦。
    }
  };

  night.hooks.agendaAdvanced = function (state, payload) {
    if (!payload) return;
    if (payload.terminal) {
      nightLiving(state).forEach(function (p) {
        E.helpers.takeDamage(state, p, 99, { direct: true });
        if (p.trauma) p.trauma.horror = (Number(p.trauma.horror) || 0) + 1;
      });
      if (state.phase !== 'ended') E.helpers.endGame(state, 'lose', night.loseText);
      return;
    }
    if (payload.stage === 2) {
      nightBoost(state, 1);
      var lead = nightLiving(state)[0];
      if (lead) {
        var e = E.helpers.spawnEnemy(state, 'oa_e_83016_83030', lead.location);
        if (e) {
          e.engaged = true;
          e.engagedWith = [lead.id];
        }
      }
      if (state.act && state.act.stage === 1) E.helpers.advanceAct(state);
    }
  };

  night.hooks.doomPlaced = function (state, payload) {
    if (!payload) return;
    var total = Number(payload.doom);
    if (total === 4 && !state.flags.nightDoom4) {
      state.flags.nightDoom4 = true;
      nightBoost(state, 1);
    } else if (total === 8 && !state.flags.nightDoom8) {
      state.flags.nightDoom8 = true;
      nightBoost(state, 1);
    }
  };

  night.hooks.enemyPhaseStart = function (state) {
    (state.enemies || []).forEach(function (e) {
      if (e.health <= 0) return;
      if (e.key === 'oa_e_83016_83030' && nightForce(state) <= 2) e.hunter = true;
    });
  };

  night.locationAbilitiesFor = function (state, loc, inv) {
    if (!loc || !inv) return [];
    var list = [];
    if (state.act && state.act.stage === 1 && loc.id === NL.entrance) {
      list.push({
        label: '行动：探索惊悚入口，翻开下一层梦境', cost: 1,
        can: function () {
          var next = NIGHT_CHAIN.filter(function (id) { return state.locations[id].inPlay === false; })[0];
          return next ? null : '所有梦境地点都已翻开';
        },
        use: function (st, iv) {
          var next = nightRevealNext(st);
          if (!next) return { text: '已经没有更深的梦境了' };
          E.helpers.moveInvestigator(st, iv, next.id);
          return { text: '你穿过裂隙，来到' + next.name };
        }
      });
    }
    if (loc.id === NL.dream && nightIthagra(state) && !state.flags.nightNegotiated) {
      list.push({
        label: '行动：与伊扎法拉谈判（意志，难度=深渊之力）', cost: 1,
        can: function () {
          var b = nightIthagra(state);
          if (!b) return '伊扎法拉不在场';
          return null;
        },
        use: function (st, iv) {
          var b = nightIthagra(st);
          var diff = Math.max(1, nightForce(st));
          E.helpers.runTestThen(st, 'will', diff, Math.random, { inv: iv }, (ok) => {
if (!ok) {
            if (b) {
              b.engaged = true;
              b.engagedWith = [iv.id];
              E.helpers.log(st, '谈判失败，伊扎法拉扑了上来。');
            }
            return { text: '谈判破裂' };
          }
          st.flags.nightNegotiated = true;
          if (b) {
            b.exhausted = true;
            b.flipped = true;
            E.helpers.log(st, '伊扎法拉被你的话语拖住，退回阴影里。');
          }
          return { text: '伊扎法拉暂时退却' };
        
});}
      });
    }
    if (loc.id === NL.dream && state.flags.nightNegotiated && state.act && state.act.stage === 3) {
      list.push({
        label: '行动：趁伊扎法拉被消耗，推进结局', cost: 1,
        use: function (st) {
          E.helpers.endGame(st, 'win', night.winText);
          return { text: '你们阻止了伊扎法拉' };
        }
      });
    }
    var DREAM_ACTS = {
      'oa_83016_83023a': { stat: 'will', diff: 3, flag: 'nightAbyssFate', label: '行动：直面沉梦者的命运（意志 3）' },
      'oa_83016_83024a': { stat: 'int', diff: 2, flag: 'nightTunnelSigns', label: '行动：在犬牙交错的隧道中寻找生命迹象（智力 2）' },
      'oa_83016_83025a': { stat: 'will', diff: 3, flag: 'nightStairClimb', label: '行动：通过反重力阶梯（意志 3）' },
      'oa_83016_83026a': { stat: 'agi', diff: 4, flag: 'nightCaveMist', label: '行动：穿过迷雾（敏捷 4）' }
    };
    var actInfo = DREAM_ACTS[loc.id];
    if (actInfo && !state.flags[actInfo.flag]) {
      list.push({
        label: actInfo.label, cost: 1,
        use: function (st, iv) {
          E.helpers.runTestThen(st, actInfo.stat, actInfo.diff, Math.random, { inv: iv }, function (ok) {
            if (!ok) { E.helpers.takeHorror(st, iv, 1, { direct: true }); return { text: '你没能撑过去' }; }
            st.flags[actInfo.flag] = true;
            E.helpers.log(st, loc.name + ' 的故事面被翻开。');
            return { text: '故事面已翻开' };
          });
          return { text: '尝试翻开故事面' };
        }
      });
    }
    if (loc.id === NL.dream && !state.flags.nightDreamFlipped) {
      list.push({
        label: '反应：成功调查梦境之间后翻面', cost: 0,
        use: function (st, iv) {
          st.flags.nightDreamFlipped = true;
          NIGHT_CHAIN.forEach(function (id) { if (st.locations[id]) { st.locations[id].inPlay = true; st.locations[id].revealed = true; } });
          if (E.helpers.moveInvestigator) E.helpers.moveInvestigator(st, iv, NL.abyss);
          E.helpers.log(st, '梦境之间翻面：幻梦境诸地点全部入场。');
          return { text: '前往幻梦境' };
        }
      });
    }
    return list;
  };
  night.locationAbilityFor = night.locationAbilitiesFor;

  /* ------------------------------------------------------------------ */
  /* The Eternal Slumber · 永恒沉睡 (83001)                              */
  /* ------------------------------------------------------------------ */
  var slumber = E.SCENARIOS.oa_83001;
  if (!slumber) return;

  var SL = {
    street: 'oa_83001_83008', bazaar: 'oa_83001_83009', museum: 'oa_83001_83010',
    suburb: 'oa_83001_83011', temple: 'oa_83001_83012', desert: 'oa_83001_83028'
  };
  var CAIRO = [SL.street, SL.bazaar, SL.museum, SL.suburb, SL.temple];

  function slumberLiving(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
  }
  function slumberClues(state) {
    return slumberLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
  }
  function slumberPay(state, need) {
    var left = Number(need) || 0;
    slumberLiving(state).forEach(function (p) {
      if (left <= 0) return;
      var take = Math.min(left, Number(p.clues) || 0);
      p.clues -= take;
      left -= take;
    });
    return left === 0;
  }
  function slumberForce(state) { return Number(state.flags.abyssForce) || 0; }
  function slumberBoost(state, n) {
    state.flags.abyssForce = Math.max(0, slumberForce(state) + (Number(n) || 1));
    E.helpers.log(state, '深渊之力变为 ' + state.flags.abyssForce);
  }
  function slumberBoss(state) {
    return (state.enemies || []).filter(function (e) { return e.key === 'oa_e_83001_83013' && e.health > 0; })[0];
  }

  slumber.fidelity = 'manual';
  slumber.how = '官方卡面手工化：第一幕把开罗 6 条线索当作 6 张证据；第二幕在惊悚入口探索并花 3 线索；第三幕把沉梦者逐个移给奈斯当伤害，清空其生命即胜利。深渊之力提高叫醒难度。';
  slumber.start = SL.street;
  slumber.startLabel = '在开罗街头开始调查';
  slumber.startStage = 1;
  slumber.winOnFinalAct = false;
  slumber.winText = '奈斯的躯体消散，开罗的沉梦者一个接一个醒来。';
  slumber.loseText = '影之园吞没了开罗，所有沉睡者都堕入深渊。';

  if (!slumber.locations[SL.desert]) {
    slumber.locations[SL.desert] = {
      id: SL.desert, cardId: '83028', name: '惊悚入口', clues: 3, shroud: 4,
      traits: '探险. 沙漠. 遗迹', revealed: false, inPlay: false,
      text: '沙漠深处的石制入口。这里可以探索兄弟会的遗迹。',
      links: [SL.temple], x: 50, y: 92
    };
  }
  Object.keys(slumber.locations).forEach(function (id) {
    slumber.locations[id].revealed = id !== SL.desert;
    slumber.locations[id].inPlay = id !== SL.desert;
  });
  slumber.locations[SL.temple].links = [SL.suburb, SL.desert];
  slumber.locations[SL.desert].links = [SL.temple];

  slumber.act[0].autoAdvance = false;
  slumber.act[0].text = '目标：在开罗找到 6 张证据（以线索计数），在轮结束时推进。';
  slumber.act[1].autoAdvance = false;
  slumber.act[1].text = '目标：在惊悚入口共同花 3 个线索，进入沙漠遗迹。';
  slumber.act[2].autoAdvance = false;
  slumber.act[2].text = '目标：叫醒沉梦者，把每个沉梦者作为 1 点伤害放到奈斯身上；奈斯生命归零即胜利。';

  slumber.hooks = slumber.hooks || {};
  slumber.hooks.setup = function (state) {
    state.flags.abyssForce = 0;
    state.flags.slumberDreamers = 0;
    state.flags.slumberAct2 = false;
  };

  slumber.hooks.roundEnd = function (state) {
    if (state.phase === 'ended' || !state.act) return;
    var living = slumberLiving(state);
    if (!living.length) return;
    if (state.act.stage === 1) {
      if (slumberClues(state) >= 6 && slumberPay(state, 6)) {
        E.helpers.log(state, '六张证据拼成完整的诅咒记录。');
        E.helpers.advanceAct(state);
      }
    } else if (state.act.stage === 2) {
      if (living.every(function (p) { return p.location === SL.desert; }) && slumberPay(state, 3)) {
        E.helpers.log(state, '你们在入口下找到通往遗迹的通道。');
        E.helpers.advanceAct(state);
      }
    } else if (state.act.stage === 3) {
      var b = slumberBoss(state);
      if (!b || b.health <= 0) E.helpers.endGame(state, 'win', slumber.winText);
    }
  };

  slumber.hooks.actAdvanced = function (state, payload) {
    if (!payload) return;
    var living = slumberLiving(state);
    if (payload.stage === 2) {
      CAIRO.forEach(function (id) {
        state.locations[id].inPlay = false;
        state.locations[id].clues = 0;
      });
      state.locations[SL.desert].inPlay = true;
      state.locations[SL.desert].revealed = true;
      state.locations[SL.desert].clues = 3;
      living.forEach(function (p) { p.location = SL.desert; });
      state.flags.slumberAct2 = true;
      E.helpers.log(state, '你们离开开罗，进入西边的沙漠。');
    } else if (payload.stage === 3) {
      state.locations[SL.desert].inPlay = false;
      CAIRO.forEach(function (id) {
        var l = state.locations[id];
        l.inPlay = true;
        l.revealed = true;
        l.dreamers = Math.max(1, living.length);
      });
      living.forEach(function (p) { p.location = SL.street; });
      var b = slumberBoss(state);
      if (!b) b = E.helpers.spawnEnemy(state, 'oa_e_83001_83013', SL.street);
      if (b) {
        b.location = SL.street;
        b.health = 5;
        b.maxHealth = 5;
        b.engaged = true;
        b.engagedWith = living.map(function (p) { return p.id; });
      }
      state.flags.slumberDreamers = 5 * Math.max(1, living.length);
      E.helpers.log(state, '奈斯在开罗街头现身，整座城的沉梦者都成了她的护盾。');
    }
  };

  slumber.hooks.agendaAdvanced = function (state, payload) {
    if (!payload) return;
    if (payload.terminal) {
      slumberLiving(state).forEach(function (p) {
        E.helpers.takeDamage(state, p, 99, { direct: true });
        if (p.trauma) p.trauma.horror = (Number(p.trauma.horror) || 0) + 1;
      });
      if (state.phase !== 'ended') E.helpers.endGame(state, 'lose', slumber.loseText);
      return;
    }
    if (payload.stage === 2) {
      slumberBoost(state, 1);
      var lead = slumberLiving(state)[0];
      if (lead) {
        var e = E.helpers.spawnEnemy(state, 'oa_e_83001_83014', lead.location);
        if (e) {
          e.engaged = true;
          e.engagedWith = [lead.id];
        }
      }
      if (state.act && state.act.stage === 1) E.helpers.advanceAct(state);
    }
  };

  slumber.hooks.doomPlaced = function (state, payload) {
    if (payload && Number(payload.doom) === 4 && !state.flags.slumberDoom4) {
      state.flags.slumberDoom4 = true;
      slumberBoost(state, 1);
    }
  };

  slumber.hooks.turnEnd = function (state, payload) {
    if (!payload || !payload.inv || payload.inv.defeated) return;
    var here = state.locations[payload.inv.location];
    if (!here || !here.dreamers) return;
    // 沉梦者不会主动伤害，但奈斯在场时此地危险；保留给叫醒行动。
  };

  slumber.locationAbilitiesFor = function (state, loc, inv) {
    if (!loc || !inv) return [];
    var list = [];
    if (state.act && state.act.stage === 3 && (Number(loc.dreamers) || 0) > 0) {
      list.push({
        label: '行动：叫醒一名沉梦者，移到奈斯身上作为 1 点伤害', cost: 1,
        can: function (st) {
          var b = slumberBoss(st);
          if (!b) return '奈斯不在场';
          if (!(Number(loc.dreamers) || 0)) return '这里没有沉梦者';
          return null;
        },
        use: function (st, iv) {
          var b = slumberBoss(st);
          var diff = Math.max(1, slumberForce(st));
          E.helpers.runTestThen(st, 'will', diff, Math.random, { inv: iv }, (ok) => {
if (!ok) {
            E.helpers.takeHorror(st, iv, 1, { direct: true });
            return { text: '你没能叫醒他，反而被梦魇反噬' };
          }
          loc.dreamers = Math.max(0, (Number(loc.dreamers) || 0) - 1);
          st.flags.slumberDreamers = Math.max(0, (Number(st.flags.slumberDreamers) || 0) - 1);
          if (b) {
            b.health -= 1;
            E.helpers.log(st, '一名沉梦者醒来，奈斯失去 1 点生命。');
            if (b.health <= 0) {
              st.enemies = (st.enemies || []).filter(function (x) { return x !== b; });
              E.helpers.endGame(st, 'win', slumber.winText);
            }
          }
          return { text: '沉梦者睁开了眼睛' };
        
});}
      });
    }
    if (state.act && state.act.stage === 2 && loc.id === SL.desert && !state.flags.slumberExploreUsed) {
      list.push({
        label: '行动：探索沙漠遗迹，获得 1 个线索（每场一次）', cost: 1,
        use: function (st, iv) {
          st.flags.slumberExploreUsed = true;
          E.helpers.gainClues(st, iv, 1);
          if (slumberForce(st) <= 2) slumberBoost(st, 1);
          return { text: '你在沙砾下挖出一块刻满咒文的石板' };
        }
      });
    }
    return list.slice(0, 2);
  };

  /* ------------------------------------------------------------------ */
  /* Film Fatale · 致命片场 (72001)                                      */
  /* ------------------------------------------------------------------ */
  var film = E.SCENARIOS.oa_72001;
  if (!film) return;

  var FILMLOC = {
    center: 'oa_72001_72008', space: 'oa_72001_72009', jungle: 'oa_72001_72010',
    gothic: 'oa_72001_72011', central: 'oa_72001_72008b',
    fortress: 'oa_72001_72027', passage: 'oa_72001_72028', ritual: 'oa_72001_72029'
  };
  var FILM_BASE = [FILMLOC.center, FILMLOC.space, FILMLOC.jungle, FILMLOC.gothic, FILMLOC.central];
  var FILM_SPACE = [FILMLOC.central, FILMLOC.fortress, FILMLOC.passage, FILMLOC.ritual];

  if (!E.ENEMIES || !E.ENEMIES.filmSaturnKing) {
    E.registerContent({
      enemies: {
        filmSaturnKing: {
          card: '72032b', name: '土星君主', fight: 3, evade: 2, health: 6,
          damage: 2, horror: 2, hunter: true, alert: true, massive: true,
          boss: true, elite: true, traits: '怪物. 土星人. 精英',
          text: '警戒。猎手。巨型。场上每有另一个敌人，土星君主 +1 攻击值（最多 +3）。'
        },
        filmSaturnMinion: {
          card: '72033', name: '土星人杂兵', fight: 2, evade: 2, health: 2,
          damage: 1, horror: 1, retaliate: true, traits: '怪物. 土星人',
          text: '逃逸。反击。'
        }
      }
    });
  }

  function filmLiving(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
  }
  function filmPay(state, need) {
    var left = Number(need) || 0;
    filmLiving(state).forEach(function (p) {
      if (left <= 0) return;
      var take = Math.min(left, Number(p.clues) || 0);
      p.clues -= take;
      left -= take;
    });
    return left === 0;
  }
  function filmTelescope(state) {
    return (state.storyAssets || []).filter(function (a) { return a.filmTelescope; })[0];
  }
  function filmShards(state) {
    var a = filmTelescope(state);
    return Number(a && a.shards) || 0;
  }
  function filmAddShard(state, n) {
    var a = filmTelescope(state);
    if (!a) return false;
    a.shards = Math.max(0, (Number(a.shards) || 0) + (Number(n) || 1));
    E.helpers.log(state, '望远镜上的碎片变为 ' + a.shards);
    return true;
  }
  function filmBoss(state) {
    return (state.enemies || []).filter(function (e) { return e.key === 'filmSaturnKing' && e.health > 0; })[0];
  }

  film.fidelity = 'manual';
  film.how = '官方卡面手工化：第一幕在中心片场逐件取出三件被诅咒的拍摄道具；第二幕进入宇宙，靠堡垒/提坦通道与初始碎片重组望远镜；第三幕返回片场，击败土星君主或耗尽碎片。';
  film.enemyFightBonus = function (state, e) {
    if (!e || e.key !== 'filmSaturnKing') return 0;
    var others = (state.enemies || []).filter(function (x) {
      return x !== e && x.health > 0;
    }).length;
    return Math.min(3, others);
  };
  film.start = FILMLOC.center;
  film.startLabel = '进入中心片场';
  film.startStage = 1;
  film.winOnFinalAct = false;
  film.winText = '土星君主倒下，望远镜的光束把土星人送回了老家。';
  film.win2Text = '你们抢在君主之前启动了望远镜。';
  film.loseText = '君主夺走望远镜，片场彻底沦陷。';

  if (!film.locations[FILMLOC.fortress]) {
    film.locations[FILMLOC.fortress] = {
      id: FILMLOC.fortress, cardId: '72027', name: '高阶领主的堡垒', clues: 1, shroud: 4,
      traits: '宇宙', revealed: false, inPlay: false,
      text: '轮结束时若无线索，补满线索。土星君主被击败后，可在此为望远镜加 1 碎片（每场一次）。',
      links: [FILMLOC.central], x: 22, y: 18
    };
  }
  if (!film.locations[FILMLOC.passage]) {
    film.locations[FILMLOC.passage] = {
      id: FILMLOC.passage, cardId: '72028', name: '提坦通道', clues: 1, shroud: 4,
      traits: '宇宙', revealed: false, inPlay: false,
      text: '无线索时可为望远镜加 1 碎片（每场一次）。',
      links: [FILMLOC.central], x: 50, y: 10
    };
  }
  if (!film.locations[FILMLOC.ritual]) {
    film.locations[FILMLOC.ritual] = {
      id: FILMLOC.ritual, cardId: '72029', name: '提坦仪式地', clues: 1, shroud: 3,
      traits: '仪式地', revealed: false, inPlay: false,
      text: '献上祭品：意志+敏捷 5，成功可把至多两张支援压到提坦通道下。',
      links: [FILMLOC.central], x: 78, y: 18
    };
  }

  FILM_BASE.forEach(function (id, i) {
    var l = film.locations[id];
    l.inPlay = i < 4;
    l.revealed = i < 4;
  });
  FILM_SPACE.forEach(function (id) {
    if (film.locations[id]) {
      film.locations[id].inPlay = false;
      film.locations[id].revealed = false;
    }
  });
  film.locations[FILMLOC.center].links = [FILMLOC.space, FILMLOC.jungle, FILMLOC.gothic];
  film.locations[FILMLOC.space].links = [FILMLOC.center];
  film.locations[FILMLOC.jungle].links = [FILMLOC.center];
  film.locations[FILMLOC.gothic].links = [FILMLOC.center];
  film.locations[FILMLOC.central].links = [FILMLOC.fortress, FILMLOC.passage, FILMLOC.ritual];
  film.locations[FILMLOC.fortress].links = [FILMLOC.central];
  film.locations[FILMLOC.passage].links = [FILMLOC.central];
  film.locations[FILMLOC.ritual].links = [FILMLOC.central];

  film.act[0].autoAdvance = false;
  film.act[0].text = '目标：在中心片场共同花线索，把至少 2 件拍摄道具放入胜利区。';
  film.act[1].autoAdvance = false;
  film.act[1].name = '宇宙之旅';
  film.act[1].label = '第2幕 · 宇宙之旅';
  film.act[1].text = '目标：让煦日望远镜拥有 3 个碎片。';
  film.act[2] = film.act[2] || {};
  film.act[2].stage = 3;
  film.act[2].cardId = '72026';
  film.act[2].name = '哪来的回哪去';
  film.act[2].label = '第3幕 · 哪来的回哪去';
  film.act[2].clues = 0;
  film.act[2].autoAdvance = false;
  film.act[2].text = '目标：击败土星君主；若望远镜碎片归零则失败。';

  film.hooks = film.hooks || {};
  film.hooks.setup = function (state) {
    state.flags.filmProps = 0;
    state.flags.filmStage = 1;
    state.flags.filmTelescope = false;
    state.flags.filmSpaceShard1 = false;
    state.flags.filmSpaceShard2 = false;
    state.flags.filmRitualUsed = false;
    state.flags.filmShardAction = false;
  };

  film.hooks.roundEnd = function (state) {
    if (state.phase === 'ended' || !state.act) return;
    if (state.act.stage === 1) {
      if ((Number(state.flags.filmProps) || 0) >= 2) {
        E.helpers.log(state, '两件拍摄道具已经回收。');
        E.helpers.advanceAct(state);
      }
    } else if (state.act.stage === 2) {
      if (filmShards(state) >= 3) {
        E.helpers.log(state, '望远镜重新拼合，空间开始扭曲。');
        E.helpers.advanceAct(state);
      }
    } else if (state.act.stage === 3) {
      if (filmShards(state) <= 0) {
        E.helpers.endGame(state, 'lose', film.loseText);
      } else {
        var b = filmBoss(state);
        if (!b) E.helpers.endGame(state, 'win', film.winText);
      }
    }
  };

  film.hooks.actAdvanced = function (state, payload) {
    if (!payload) return;
    var living = filmLiving(state);
    if (payload.stage === 2) {
      FILM_BASE.forEach(function (id) { state.locations[id].inPlay = false; });
      FILM_SPACE.forEach(function (id) {
        state.locations[id].inPlay = true;
        state.locations[id].revealed = true;
      });
      living.forEach(function (p) { p.location = FILMLOC.central; });
      state.flags.filmStage = 2;
      state.storyAssets = state.storyAssets || [];
      if (!filmTelescope(state)) {
        state.storyAssets.push({
          key: 'filmTelescope', cardId: '72005', name: '煦日望远镜', controller: null,
          location: FILMLOC.central, story: true, filmTelescope: true, shards: 1,
          text: '从片场带出的诅咒道具。需要 3 个碎片才能重组。'
        });
      }
      if (!state.storyAssets.some(function (a) { return a.key === 'filmAndre'; })) {
        state.storyAssets.push({
          key: 'filmAndre', cardId: '72024', name: '安德烈·帕特尔', controller: living[0] ? living[0].id : null,
          location: FILMLOC.central, story: true, ally: true,
          text: '不占用盟友槽位；你可以让他帮你多做一个行动。'
        });
      }
      E.helpers.log(state, '你们被望远镜带进了宇宙，安德烈也跟了上来。');
    } else if (payload.stage === 3) {
      FILM_SPACE.forEach(function (id) { state.locations[id].inPlay = false; });
      FILM_BASE.forEach(function (id) {
        state.locations[id].inPlay = true;
        state.locations[id].revealed = true;
      });
      living.forEach(function (p) { p.location = FILMLOC.center; });
      state.flags.filmStage = 3;
      var b = E.helpers.spawnEnemy(state, 'filmSaturnKing', FILMLOC.center);
      if (b) {
        b.engaged = true;
        b.engagedWith = living.map(function (p) { return p.id; });
      }
      for (var i = 0; i < Math.max(1, living.length); i++) {
        var m = E.helpers.spawnEnemy(state, 'filmSaturnMinion', FILMLOC.center);
        if (m) {
          m.engaged = true;
          m.engagedWith = living.map(function (p) { return p.id; });
        }
      }
      E.helpers.log(state, '你们回到片场，土星君主已经在中心片场等候。');
    }
  };

  film.hooks.agendaAdvanced = function (state, payload) {
    if (!payload) return;
    if (payload.terminal) {
      filmLiving(state).forEach(function (p) {
        E.helpers.takeDamage(state, p, 99, { direct: true });
        if (p.trauma) p.trauma.horror = (Number(p.trauma.horror) || 0) + 1;
      });
      if (state.phase !== 'ended') E.helpers.endGame(state, 'lose', '每位调查员都被击败并承受 1 点精神创伤。');
      return;
    }
    if (payload.stage === 2) {
      filmLiving(state).forEach(function (p) {
        E.helpers.takeDamage(state, p, 1, { direct: true });
        E.helpers.takeHorror(state, p, 1, { direct: true });
      });
      E.helpers.log(state, '现实碰撞：所有人受到 1 伤害和 1 恐惧。');
    }
  };

  film.hooks.enemyDefeated = function (state, payload) {
    var e = payload && payload.enemy;
    if (e && e.key === 'filmSaturnKing' && state.phase !== 'ended') {
      state.enemies = (state.enemies || []).filter(function (x) { return x !== e; });
      E.helpers.endGame(state, 'win', film.winText);
    }
  };

  film.locationAbilitiesFor = function (state, loc, inv) {
    if (!loc || !inv) return [];
    var list = [];
    if (loc.id === FILMLOC.center && state.act && state.act.stage === 1 && !state.flags.filmCenterEmpty) {
      list.push({
        label: '行动：共同花 1/人线索，取出一件拍摄道具', cost: 1,
        can: function (st, iv) {
          if ((Number(st.flags.filmProps) || 0) >= 3) return '三件道具都已取出';
          var n = filmLiving(st).filter(function (p) { return p.location === loc.id; }).length;
          if (!filmPay(st, loc.id, n)) return '线索不足';
          return null;
        },
        use: function (st, iv) {
          var props = [
            { key: 'filmTelescopeProp', name: '煦日望远镜', cardId: '72005' },
            { key: 'filmSerpentProp', name: '蛇杖', cardId: '72006' },
            { key: 'filmCloakProp', name: '受诅斗篷', cardId: '72007' }
          ];
          var prop = props[Number(st.flags.filmProps) || 0];
          if (!prop) return { text: '中心片场底下已经没有道具了' };
          st.flags.filmProps = (Number(st.flags.filmProps) || 0) + 1;
          st.storyAssets = st.storyAssets || [];
          st.storyAssets.push({
            key: prop.key, cardId: prop.cardId, name: prop.name, controller: iv.id,
            location: loc.id, story: true, victory: true, filmProp: true,
            text: '被诅咒的拍摄道具，已放入胜利区。'
          });
          if (st.flags.filmProps >= 2) st.locations[loc.id].clues = 0;
          E.helpers.log(st, '你们把' + prop.name + '从布景底下拖了出来。');
          return { text: '获得拍摄道具：' + prop.name };
        }
      });
    }
    if (state.act && state.act.stage === 2 && (loc.id === FILMLOC.fortress || loc.id === FILMLOC.passage)) {
      var usedKey = loc.id === FILMLOC.fortress ? 'filmSpaceShard1' : 'filmSpaceShard2';
      list.push({
        label: '快速：望远镜 +1 碎片（本地无线索，限一次）', cost: 0,
        can: function (st) {
          if (st.flags[usedKey]) return '这里已经用过';
          if ((Number(loc.clues) || 0) > 0) return '先调查完这里的线索';
          return null;
        },
        use: function (st) {
          st.flags[usedKey] = true;
          filmAddShard(st, 1);
          return { text: '你从' + loc.name + '收集到一块望远镜碎片' };
        }
      });
    }
    if (state.act && state.act.stage === 2 && loc.id === FILMLOC.ritual && !state.flags.filmRitualUsed) {
      list.push({
        label: '行动：在仪式地献上祭品（意志+敏捷 5，限一次）', cost: 1,
        use: function (st, iv) {
          st.flags.filmRitualUsed = true;
          E.helpers.runTestThen(st, 'will', 5, Math.random, { inv: iv }, (ok) => {
if (!ok) {
            E.helpers.takeHorror(st, iv, 1, { direct: true });
            return { text: '祭品被拒绝，你受到 1 点恐惧' };
          }
          filmAddShard(st, 1);
          return { text: '岩浆吞下祭品，望远镜多了一块碎片' };
        
});}
      });
    }
    if (state.act && state.act.stage === 3) {
      list.push({
        label: '行动：共同花 1/人线索，望远镜 +1 碎片（每场一次）', cost: 1,
        can: function (st) {
          if (st.flags.filmShardAction) return '本场已经用过';
          var n = filmLiving(st).filter(function (p) { return p.location === loc.id; }).length;
          if (!filmPay(st, loc.id, n)) return '线索不足';
          return null;
        },
        use: function (st) {
          st.flags.filmShardAction = true;
          filmAddShard(st, 1);
          return { text: '你们把一块碎片装回望远镜' };
        }
      });
    }
    return list.slice(0, 2);
  };

  /* ------------------------------------------------------------------ */
  /* Devil Reef · 魔鬼礁石 (07163)                                       */
  /* ------------------------------------------------------------------ */
  var reef = E.SCENARIOS.oa_07163;
  if (reef) {
    var RL = {
      whirl: 'oa_07163_07168', island: 'oa_07163_07169', cove: 'oa_07163_07170',
      islet: 'oa_07163_07171', marsh: 'oa_07163_07172', black: 'oa_07163_07173',
      stash: 'oa_07163_07174a', grotto: 'oa_07163_07175a',
      ruin: 'oa_07163_07176a', temple: 'oa_07163_07177a'
    };
    function reefLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function reefKeys(state) {
      return state.flags.reefKeys || (state.flags.reefKeys = {});
    }
    function reefPay(state, inv, need) {
      var here = reefLiving(state).filter(function (p) { return p.location === inv.location; });
      var have = here.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
      if (have < need) return false;
      var left = need;
      here.forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return true;
    }
    reef.fidelity = 'manual';
    reef.how = '官方卡面手工化：14 个海洋/洞穴地点入场；在四处岛礁搜寻红/蓝/黄/绿钥匙，再按卡面组合在岩洞/废墟/神庙共同花线索取得紫/白/黑钥匙；集齐三把目标钥匙后从急涡水域撤退。淹没与深海追猎按议程简化结算。';
    reef.start = RL.whirl;
    reef.startLabel = '进入急涡水域';
    reef.startStage = 1;
    reef.winOnFinalAct = false;
    reef.canResign = false;
    reef.winText = '三把钥匙打开伊哈·恩斯雷的门，你们带着真相离开魔鬼礁石。';
    reef.loseText = '潮水吞没了渔船，深海把你们永远留在了礁石下。';
    reef.act[0] = Object.assign(reef.act[0], {
      cardId: '07167', name: '谜之礁石', clues: 0, autoAdvance: false,
      text: '目标：取得紫色、白色、黑色三把钥匙后，在轮结束时推进。'
    });
    reef.act[1] = Object.assign(reef.act[1], {
      cardId: '07167b', name: '魔鬼礁石 · 收束', clues: 0, autoAdvance: false,
      text: '目标：所有幸存调查员回到急涡水域的渔船上，带着三把钥匙撤离。'
    });
    Object.keys(reef.locations).forEach(function (id) {
      reef.locations[id].inPlay = true;
      reef.locations[id].revealed = true;
    });
    reef.locations[RL.island].links = [RL.whirl, RL.cove, RL.islet];
    reef.locations[RL.cove].links = [RL.island, RL.marsh, RL.stash];
    reef.locations[RL.islet].links = [RL.island, RL.black, RL.grotto];
    reef.locations[RL.marsh].links = [RL.cove, RL.black, RL.ruin];
    reef.locations[RL.black].links = [RL.islet, RL.marsh, RL.temple];
    reef.locations[RL.stash].links = [RL.cove, RL.grotto, RL.ruin];
    reef.locations[RL.grotto].links = [RL.islet, RL.stash, RL.temple];
    reef.locations[RL.ruin].links = [RL.marsh, RL.stash, RL.temple];
    reef.locations[RL.temple].links = [RL.black, RL.grotto, RL.ruin];
    reef.locations[RL.whirl].links = [RL.island];

    reef.hooks = reef.hooks || {};
    reef.hooks.setup = function (state) {
      state.flags.reefKeys = {};
      state.flags.reefSearch = {};
      state.flags.reefBossSpawned = false;
    };
    reef.hooks.roundEnd = function (state) {
      if (state.phase === 'ended') return;
      var keys = reefKeys(state);
      if (state.act.stage === 1 && keys.purple && keys.white && keys.black) {
        E.helpers.log(state, '三把伊哈·恩斯雷钥匙在潮声中同时发亮。');
        E.helpers.advanceAct(state);
      }
      if (state.act.stage >= 2) {
        var living = reefLiving(state);
        if (living.length && living.every(function (p) { return p.location === RL.whirl; })) {
          E.helpers.endGame(state, 'win', reef.winText);
        }
      }
    };
    reef.hooks.agendaAdvanced = function (state, payload) {
      if (!payload || payload.terminal) return;
      if (!state.flags.reefBossSpawned) {
        var b = E.helpers.spawnEnemy(state, 'oa_e_07163_07165b', RL.whirl);
        if (b) {
          b.health = 6 + 3 * Math.max(1, reefLiving(state).length);
          b.maxHealth = b.health;
          state.flags.reefBossSpawned = true;
          E.helpers.log(state, '魔鬼礁石的骇物从渔船下方浮出。');
        }
      }
    };
    reef.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      var colorMap = {};
      colorMap[RL.island] = 'red'; colorMap[RL.cove] = 'blue';
      colorMap[RL.islet] = 'yellow'; colorMap[RL.marsh] = 'green';
      if (loc && colorMap[loc.id] && !(state.flags.reefSearch || {})[loc.id]) {
        list.push({
          label: '行动：搜寻' + ({ red: '红色', blue: '蓝色', yellow: '黄色', green: '绿色' })[colorMap[loc.id]] + '钥匙', cost: 1,
          use: function (st, iv) {
            st.flags.reefSearch = st.flags.reefSearch || {};
            st.flags.reefSearch[loc.id] = true;
            E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '礁石下的暗流冲走了你的判断' };
            }
            reefKeys(st)[colorMap[loc.id]] = true;
            E.helpers.log(st, '你们找到了一把' + ({ red: '红色', blue: '蓝色', yellow: '黄色', green: '绿色' })[colorMap[loc.id]] + '钥匙。');
            return { text: '湿冷的钥匙握在手里' };
          
});}
        });
      }
      var keySpecs = {};
      keySpecs[RL.grotto] = { key: 'purple', name: '紫色钥匙', combo: ['red', 'blue'], need: 2 };
      keySpecs[RL.ruin] = { key: 'white', name: '白色钥匙', combo: ['red', 'yellow'], need: 2 };
      keySpecs[RL.temple] = { key: 'black', name: '黑色钥匙', combo: ['red', 'green'], need: 2 };
      var spec = loc && keySpecs[loc.id];
      if (spec && !reefKeys(state)[spec.key]) {
        list.push({
          label: '行动：共同花 ' + spec.need + '/人线索，取得' + spec.name, cost: 1,
          can: function (st, iv) {
            var keys = reefKeys(st);
            if (!spec.combo.every(function (k) { return keys[k]; })) return '缺少组合钥匙';
            var n = spec.need * Math.max(1, reefLiving(st).filter(function (p) { return p.location === loc.id; }).length);
            var have = reefLiving(st).filter(function (p) { return p.location === loc.id; })
              .reduce(function (s, p) { return s + (Number(p.clues) || 0); }, 0);
            return have < n ? '线索不足' : null;
          },
          use: function (st, iv) {
            var n = spec.need * Math.max(1, reefLiving(st).filter(function (p) { return p.location === loc.id; }).length);
            if (!reefPay(st, iv, n)) return { text: '线索不足' };
            reefKeys(st)[spec.key] = true;
            E.helpers.log(st, '组合钥匙与线索解开了' + spec.name + '的封印。');
            return { text: spec.name + '到手' };
          }
        });
      }
      if (state.act.stage >= 2 && loc && loc.id === RL.whirl) {
        list.push({
          label: '行动：全队带着三把钥匙撤离', cost: 1,
          can: function (st) {
            var living = reefLiving(st);
            if (!living.every(function (p) { return p.location === RL.whirl; })) return '全队必须都在急涡水域';
            return null;
          },
          use: function (st) {
            var keys = reefKeys(st);
            if (!(keys.purple && keys.white && keys.black)) return { text: '三把钥匙还不齐' };
            E.helpers.endGame(st, 'win', reef.winText);
            return { text: '渔船冲出了潮涡' };
          }
        });
      }
      return list.slice(0, 2);
    };
  }

  /* ------------------------------------------------------------------ */
  /* Carnevale of Horrors · 恐怖狂欢节 (82001)                           */
  /* ------------------------------------------------------------------ */
  var carn = E.SCENARIOS.oa_82001;
  if (carn) {
    var CL = {
      gondola: 'oa_82001_82006b', basilica: 'oa_82001_82008', canal: 'oa_82001_82009',
      street: 'oa_82001_82010', bridge: 'oa_82001_82011', garden: 'oa_82001_82012',
      sighs: 'oa_82001_82013', flooded: 'oa_82001_82014', academy: 'oa_82001_82015',
      lions: 'oa_82001_82016'
    };
    var CARN_CITY = [CL.basilica, CL.canal, CL.street, CL.bridge, CL.garden, CL.sighs, CL.flooded, CL.academy, CL.lions];
    function carnLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function carnPay(state, need) {
      var living = carnLiving(state);
      var left = need;
      living.forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left === 0;
    }
    function carnMaskCount(state) { return Number(state.flags.carnMaskCount) || 0; }
    function carnBoss(state) {
      return (state.enemies || []).filter(function (e) { return e.key === 'oa_e_82001_82027' && e.health > 0; })[0];
    }
    carn.fidelity = 'manual';
    carn.how = '官方卡面手工化：圣马可大教堂开局，9 个威尼斯地点按顺时针连接；第一幕逐张揭面具、救出 3 名无辜者；第二幕全员撤到运河畔，奈达斯奎现身；第三幕登上贡多拉，靠划船资源 4/人撤离。';
    carn.start = CL.basilica;
    carn.startLabel = '进入圣马可大教堂';
    carn.startStage = 1;
    carn.winOnFinalAct = false;
    carn.canResign = false;
    carn.winText = '贡多拉冲出潟湖，奈达斯奎的触手在晨雾中沉回水底。';
    carn.loseText = '奈达斯奎吞没了整座威尼斯，狂欢节成为它的盛宴。';
    carn.act[0] = Object.assign(carn.act[0], { clues: 0, autoAdvance: false, text: '目标：翻出 3 张“无辜的狂欢者”，在轮结束时推进。' });
    carn.act[1] = Object.assign(carn.act[1], { clues: 0, autoAdvance: false, text: '目标：所有幸存调查员位于运河畔，在轮结束时推进。' });
    carn.act[2] = Object.assign(carn.act[2], { clues: 0, autoAdvance: false, text: '目标：在贡多拉上积累 4/人资源，随后撤离。' });
    Object.keys(carn.locations).forEach(function (id) {
      carn.locations[id].inPlay = id !== CL.gondola;
      carn.locations[id].revealed = id !== CL.gondola;
    });
    for (var ci = 0; ci < CARN_CITY.length; ci++) {
      var cid = CARN_CITY[ci];
      carn.locations[cid].links = [CARN_CITY[(ci + 1) % CARN_CITY.length]];
      carn.locations[cid].carnMask = true;
      carn.locations[cid].carnMaskOpen = false;
    }
    carn.locations[CL.gondola].resources = 0;
    carn.hooks = carn.hooks || {};
    carn.hooks.setup = function (state) {
      state.flags.carnMaskCount = 0;
      state.flags.carnMaskIndex = 0;
      state.flags.carnBossSpawned = false;
      state.flags.carnGondola = false;
      state.flags.carnInnocents = 0;
    };
    carn.hooks.roundEnd = function (state) {
      if (state.phase === 'ended') return;
      if (state.act.stage === 1 && state.flags.carnInnocents >= 3) {
        E.helpers.advanceAct(state);
      } else if (state.act.stage === 2) {
        var living = carnLiving(state);
        if (living.length && living.every(function (p) { return p.location === CL.canal; })) {
          E.helpers.advanceAct(state);
        }
      }
    };
    carn.hooks.actAdvanced = function (state, payload) {
      if (!payload || !payload.stage) return;
      var living = carnLiving(state);
      if (payload.stage === 2 && !state.flags.carnBossSpawned) {
        var b = E.helpers.spawnEnemy(state, 'oa_e_82001_82027', CL.canal);
        if (b) {
          b.location = CL.canal;
          state.flags.carnBossSpawned = true;
          E.helpers.log(state, '奈达斯奎从运河中升起，整座城市都在它的触手阴影下。');
        }
      }
      if (payload.stage === 3) {
        Object.keys(state.locations).forEach(function (id) { state.locations[id].inPlay = false; });
        state.locations[CL.gondola].inPlay = true;
        state.locations[CL.gondola].revealed = true;
        state.locations[CL.gondola].resources = 0;
        living.forEach(function (p) { p.location = CL.gondola; });
        state.flags.carnGondola = true;
        E.helpers.log(state, '你们跳上贡多拉，向潟湖外拼命划去。');
      }
    };
    carn.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (state.act.stage === 1 && loc && loc.carnMaskOpen === false) {
        list.push({
          label: '行动：共同花 1/人线索，揭开面具', cost: 1,
          can: function (st) {
            var n = Math.max(1, carnLiving(st).length);
            var have = carnLiving(st).reduce(function (s, p) { return s + (Number(p.clues) || 0); }, 0);
            return have < n ? '线索不足' : null;
          },
          use: function (st) {
            var n = Math.max(1, carnLiving(st).length);
            if (!carnPay(st, n)) return { text: '线索不足' };
            loc.carnMaskOpen = true;
            st.flags.carnMaskCount = carnMaskCount(st) + 1;
            var idx = Number(st.flags.carnMaskIndex) || 0;
            st.flags.carnMaskIndex = idx + 1;
            if (idx % 2 === 0) {
              st.flags.carnInnocents = (Number(st.flags.carnInnocents) || 0) + 1;
              E.helpers.log(st, '面具下是无辜的狂欢者，你们把他护送到大教堂。');
              return { text: '又救下一位无辜者' };
            }
            var villain = idx === 1 ? 'oa_e_82001_82017' : (idx === 3 ? 'oa_e_82001_82020' : 'oa_e_82001_82029');
            var e = E.helpers.spawnEnemy(st, villain, loc.id);
            if (e) {
              e.engaged = true;
              e.engagedWith = [inv.id];
            }
            E.helpers.log(st, '面具下露出獠牙，一名仆从扑向人群。');
            return { text: '面具下不是人' };
          }
        });
      }
      if (state.act.stage === 3 && loc && loc.id === CL.gondola) {
        list.push({
          label: '行动：划船，向贡多拉放 1 资源', cost: 1,
          can: function (st) {
            if (!st.flags.carnGondola) return '还没上船';
            return null;
          },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'agi', 2, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeDamage(st, iv, 1, { direct: true });
              return { text: '浪头打偏了船桨' };
            }
            var g = st.locations[CL.gondola];
            g.resources = (Number(g.resources) || 0) + 1;
            if (g.resources >= 4 * Math.max(1, carnLiving(st).length)) {
              E.helpers.endGame(st, 'win', carn.winText);
            }
            return { text: '贡多拉又前进了一段' };
          
});}
        });
      }
      return list.slice(0, 2);
    };
  }

  /* ------------------------------------------------------------------ */
  /* Blood Money · 血钱 (13068)                                          */
  /* ------------------------------------------------------------------ */
  var blood = E.SCENARIOS.oa_13068;
  if (blood) {
    var BL = {
      foyer: 'oa_13068_13076', dining: 'oa_13068_13077', study: 'oa_13068_13078',
      bedroom: 'oa_13068_13079', kitchen: 'oa_13068_13080', office: 'oa_13068_13081',
      balcony: 'oa_13068_13082'
    };
    function bloodLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function bloodBoss(state) {
      return (state.enemies || []).filter(function (e) { return e.key === 'oa_e_13068_13084' && e.health > 0; })[0];
    }
    blood.fidelity = 'manual';
    blood.how = '官方卡面手工化：门厅开局，7 个宅邸地点；第一幕在餐厅与普莉希拉谈判或击败她；第二幕进入主卧室引出霍华德·威尔克斯；第三幕击败霍华德或全队从门厅撤退。';
    blood.start = BL.foyer;
    blood.startLabel = '进入门厅';
    blood.startStage = 1;
    blood.winOnFinalAct = false;
    blood.canResign = true;
    blood.resignAt = [BL.foyer];
    blood.resignMark = true;
    blood.winText = '霍华德·威尔克斯倒在自己的宴会厅里，血色之夜终于结束。';
    blood.win2Text = '你们带着幸存宾客逃出宅邸，把血腥派对留在身后。';
    blood.loseText = '宅邸的大门合上，血色月光下再没有人能离开。';
    blood.act[0] = Object.assign(blood.act[0], { clues: 0, autoAdvance: false, text: '目标：让普莉希拉·托马斯离开游戏，在轮结束时推进。' });
    blood.act[1] = Object.assign(blood.act[1], { clues: 0, autoAdvance: false, text: '目标：进入主卧室，找到霍华德·威尔克斯。' });
    blood.act[2] = Object.assign(blood.act[2], { clues: 0, autoAdvance: false, text: '目标：击败霍华德·威尔克斯，或全员从门厅撤退。' });
    Object.keys(blood.locations).forEach(function (id) {
      blood.locations[id].inPlay = true;
      blood.locations[id].revealed = true;
    });
    blood.hooks = blood.hooks || {};
    blood.hooks.setup = function (state) {
      state.flags.bloodHostess = true;
      state.flags.bloodBedroom = false;
      state.flags.bloodBossSpawned = false;
      var p = E.helpers.spawnEnemy(state, 'oa_e_13068_13083', BL.dining);
      if (p) {
        p.aloof = true;
        p.engaged = false;
        p.engagedWith = [];
      }
    };
    blood.hooks.roundEnd = function (state) {
      if (state.phase === 'ended') return;
      var pris = (state.enemies || []).filter(function (e) { return e.key === 'oa_e_13068_13083' && e.health > 0; })[0];
      if (state.act.stage === 1 && !pris) E.helpers.advanceAct(state);
    };
    blood.hooks.enterLocation = function (state, payload) {
      if (!payload || !payload.to || payload.to.id !== BL.bedroom) return;
      if (state.act.stage >= 2 && !state.flags.bloodBossSpawned) {
        state.flags.bloodBedroom = true;
        var b = E.helpers.spawnEnemy(state, 'oa_e_13068_13084', BL.bedroom);
        if (b) {
          b.health = 4 + 2 * Math.max(1, bloodLiving(state).length);
          b.maxHealth = b.health;
          b.engaged = true;
          b.engagedWith = [payload.inv.id];
          state.flags.bloodBossSpawned = true;
          E.helpers.log(state, '霍华德·威尔克斯从主卧室的阴影里走出来。');
        }
        if (state.act.stage === 2) E.helpers.advanceAct(state);
      }
    };
    blood.hooks.enemyDefeated = function (state, payload) {
      var e = payload && payload.enemy;
      if (e && e.key === 'oa_e_13068_13084' && state.phase !== 'ended') {
        state.enemies = (state.enemies || []).filter(function (x) { return x !== e; });
        E.helpers.endGame(state, 'win', blood.winText);
      }
    };
    blood.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (loc && loc.id === BL.dining && state.act.stage === 1) {
        list.push({
          label: '行动：与普莉希拉谈判（1/人线索）', cost: 1,
          can: function (st) {
            var n = Math.max(1, bloodLiving(st).length);
            var have = bloodLiving(st).filter(function (p) { return p.location === BL.dining; })
              .reduce(function (s, p) { return s + (Number(p.clues) || 0); }, 0);
            if (!(st.enemies || []).some(function (e) { return e.key === 'oa_e_13068_13083' && e.health > 0; })) return '普莉希拉已经离开';
            return have < n ? '线索不足' : null;
          },
          use: function (st) {
            var n = Math.max(1, bloodLiving(st).length);
            var here = bloodLiving(st).filter(function (p) { return p.location === BL.dining; });
            var left = n;
            here.forEach(function (p) {
              if (left <= 0) return;
              var take = Math.min(left, Number(p.clues) || 0);
              p.clues -= take;
              left -= take;
            });
            if (left > 0) return { text: '线索不足' };
            st.enemies = (st.enemies || []).filter(function (e) { return e.key !== 'oa_e_13068_13083'; });
            E.helpers.log(st, '普莉希拉接受谈判，离开了宴会。');
            return { text: '主人终于退场' };
          }
        });
      }
      if (loc && loc.id === BL.foyer) {
        list.push({
          label: '行动：在门厅放置 1 个线索', cost: 1,
          use: function (st) {
            var n = 0;
            Object.keys(st.locations).forEach(function (id) {
              var l = st.locations[id];
              if (l.inPlay !== false && !l.winX) n += 1;
            });
            Object.keys(st.locations).forEach(function (id) {
              var l = st.locations[id];
              if (l.inPlay !== false && !l.winX) l.clues = Math.max(Number(l.clues) || 0, 1);
            });
            return { text: '宾客的闲谈拼出了宅邸的线索' };
          }
        });
      }
      if (loc && loc.id === BL.balcony && state.act.stage >= 3) {
        list.push({
          label: '行动：把一名类人敌人打下阳台（每场一次）', cost: 1,
          can: function (st) { return st.flags.bloodBalconyUsed ? '本场已经用过' : null; },
          use: function (st, iv) {
            st.flags.bloodBalconyUsed = true;
            return E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: iv }, (ok) => {
              if (!ok) return { text: '你没能抓住他' };
              return E.helpers.runTestThen(st, 'agi', 4, Math.random, { inv: iv }, (ok2) => {
                if (!ok2) return { text: '他挣脱了' };
                return E.helpers.runTestThen(st, 'combat', 5, Math.random, { inv: iv }, (ok3) => {
                  if (!ok3) return { text: '最后一击落空' };
                  var e = (st.enemies || []).filter(function (x) { return x.location === BL.balcony && x.health > 0 && /类人/.test(x.traits || ''); })[0];
                  if (!e) e = (st.enemies || []).filter(function (x) { return x.location === BL.balcony && x.health > 0; })[0];
                  if (e) E.helpers.damageEnemy(st, e, e.health);
                  return { text: '黑影翻过栏杆坠下' };
                });
              });
            });
          }
        });
      }
      return list.slice(0, 2);
    };
  }

  /* ------------------------------------------------------------------ */
  /* New Views · 新视野 (13031)                                          */
  /* ------------------------------------------------------------------ */
  var nview = E.SCENARIOS.oa_13031;
  if (nview) {
    var NVL = {
      day1: 'oa_13031_13039', day2: 'oa_13031_13040', managerDay: 'oa_13031_13041',
      dockDay: 'oa_13031_13042', storageDay: 'oa_13031_13043',
      night1: 'oa_13031_13044', night2: 'oa_13031_13045', managerNight: 'oa_13031_13046',
      dockNight: 'oa_13031_13047', storageNight: 'oa_13031_13048', cave1: 'oa_13031_13049',
      cave2: 'oa_13031_13050', lair: 'oa_13031_13051', lab1: 'oa_13031_13052',
      locked1: 'oa_13031_13053', secret1: 'oa_13031_13054', lab2: 'oa_13031_13055',
      locked2: 'oa_13031_13056', secret2: 'oa_13031_13057'
    };
    function nviewLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function nviewBoss(state) {
      return (state.enemies || []).filter(function (e) { return e.key === 'oa_e_13031_13060' && e.health > 0; })[0];
    }
    nview.fidelity = 'manual';
    nview.how = '官方卡面手工化：19 个仓库/洞穴地点分日夜两段连接；第一幕在储藏室共同花 2/人线索前往新视野；第二幕在隐藏实验室找出 2 条答案；第三幕兹布拉莫阿特在密室现身，击败它结案。';
    nview.start = NVL.day1;
    nview.startLabel = '进入工厂车间';
    nview.startStage = 1;
    nview.winOnFinalAct = false;
    nview.canResign = true;
    nview.resignAt = [NVL.day1, NVL.night1];
    nview.resignMark = true;
    nview.winText = '兹布拉莫阿特倒下，新视野的枯萎工人终于停止呼吸。';
    nview.win2Text = '你们带着证据撤出新视野，把洞穴留给警察和火焰。';
    nview.loseText = '仓库与洞穴连成一片，兹布拉莫阿特把你们永远留在了地下。';
    nview.act[0] = Object.assign(nview.act[0], { clues: 0, autoAdvance: false, text: '目标：在储藏室共同花 2/人线索，或全员撤退。' });
    nview.act[1] = Object.assign(nview.act[1], { clues: 0, autoAdvance: false, text: '目标：在隐藏实验室找出 2 条答案，在轮结束时推进。' });
    nview.act[2] = Object.assign(nview.act[2], { clues: 0, autoAdvance: false, text: '目标：击败兹布拉莫阿特。' });
    Object.keys(nview.locations).forEach(function (id) {
      nview.locations[id].inPlay = true;
      nview.locations[id].revealed = true;
    });
    nview.hooks = nview.hooks || {};
    nview.hooks.setup = function (state) {
      state.flags.nviewAnswers = 0;
      state.flags.nviewBossSpawned = false;
    };
    nview.hooks.roundEnd = function (state) {
      if (state.phase === 'ended') return;
      if (state.act.stage === 2 && (Number(state.flags.nviewAnswers) || 0) >= 2) E.helpers.advanceAct(state);
    };
    nview.hooks.actAdvanced = function (state, payload) {
      if (!payload || !payload.stage || payload.stage !== 3) return;
      if (state.flags.nviewBossSpawned) return;
      var living = nviewLiving(state);
      var b = nviewBoss(state) || E.helpers.spawnEnemy(state, 'oa_e_13031_13060', NVL.secret2);
      if (b) {
        b.health = 8 + 3 * Math.max(1, living.length);
        b.maxHealth = b.health;
        b.engaged = true;
        b.engagedWith = living.map(function (p) { return p.id; });
        state.flags.nviewBossSpawned = true;
        E.helpers.log(state, '兹布拉莫阿特从密室的地面下挤了出来。');
      }
      var j = E.helpers.spawnEnemy(state, 'oa_e_13031_13061', NVL.lab2);
      if (j) {
        j.engaged = true;
        j.engagedWith = living.map(function (p) { return p.id; });
      }
    };
    nview.hooks.enemyAttacked = function (state, payload) {
      var e = payload && payload.enemy;
      if (e && e.key === 'oa_e_13031_13060' && e.health > 0) {
        e.health = Math.min(Number(e.maxHealth) || e.health, Number(e.health) + 4);
      }
    };
    nview.hooks.enemyDefeated = function (state, payload) {
      var e = payload && payload.enemy;
      if (e && e.key === 'oa_e_13031_13060' && state.phase !== 'ended') {
        state.enemies = (state.enemies || []).filter(function (x) { return x !== e; });
        E.helpers.endGame(state, 'win', nview.winText);
      }
    };
    nview.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (loc && loc.id === NVL.storageDay && state.act.stage === 1) {
        list.push({
          label: '行动：共同花 2/人线索，打开去新视野的路', cost: 1,
          can: function (st) {
            var n = 2 * Math.max(1, nviewLiving(st).length);
            var have = nviewLiving(st).filter(function (p) { return p.location === NVL.storageDay; })
              .reduce(function (s, p) { return s + (Number(p.clues) || 0); }, 0);
            return have < n ? '线索不足' : null;
          },
          use: function (st) {
            var n = 2 * Math.max(1, nviewLiving(st).length);
            var here = nviewLiving(st).filter(function (p) { return p.location === NVL.storageDay; });
            var left = n;
            here.forEach(function (p) {
              if (left <= 0) return;
              var take = Math.min(left, Number(p.clues) || 0);
              p.clues -= take;
              left -= take;
            });
            if (left > 0) return { text: '线索不足' };
            E.helpers.advanceAct(st);
            return { text: '储藏室的门后露出一条向下的通道' };
          }
        });
      }
      if (loc && (loc.id === NVL.lab1 || loc.id === NVL.lab2) && state.act.stage === 2) {
        list.push({
          label: '行动：在实验室寻找答案', cost: 1,
          can: function (st) { return (Number(st.flags.nviewAnswers) || 0) >= 2 ? '已经找齐答案' : null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '标本罐里的东西动了' };
            }
            st.flags.nviewAnswers = (Number(st.flags.nviewAnswers) || 0) + 1;
            E.helpers.log(st, '你们拼出了第 ' + st.flags.nviewAnswers + ' 条关于新视野的答案。');
            return { text: '答案又清晰了一分' };
          
});}
        });
      }
      if (state.act.stage === 3 && loc && loc.id === NVL.day1) {
        list.push({
          label: '行动：全员从工厂车间撤退', cost: 1,
          can: function (st) { return nviewLiving(st).every(function (p) { return p.location === NVL.day1; }) ? null : '全员必须在此'; },
          use: function (st) {
            E.helpers.endGame(st, 'win', nview.win2Text);
            return { text: '你们冲出仓库大门' };
          }
        });
      }
      return list.slice(0, 2);
    };
  }

  /* ------------------------------------------------------------------ */
  /* The Feast of Hemlock Vale · 岩间密语 (10501 / 10502)                */
  /* ------------------------------------------------------------------ */
  function configureMine(sc, prefix, startId) {
    if (!sc) return;
    var ML = {
      control: startId, exit: prefix + '_10509',
      turnL: prefix + '_10510a', turnR: prefix + '_10511a', alkali: prefix + '_10512',
      twist: prefix + '_10513', sunken: prefix + '_10514', fork: prefix + '_10515', bridge: prefix + '_10516'
    };
    function mineLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function mineVisited(state) {
      return state.flags.mineVisited || (state.flags.mineVisited = {});
    }
    sc.fidelity = 'manual';
    sc.how = '官方卡面手工化：控制站开局，11 个轨道地点连成环线；第一幕探索至少 3 处轨道地点后回到控制站；第二幕推动矿车 4 段抵达轨道出口，途中地下野兽现身；出口抵达即胜利。';
    sc.start = startId;
    sc.startLabel = '进入控制站';
    sc.startStage = 1;
    sc.winOnFinalAct = false;
    sc.canResign = false;
    sc.winText = '矿车冲出轨道出口，你们把北岬矿井的黑暗甩在身后。';
    sc.loseText = '矿车停在隧道深处，黑暗里的东西围了上来。';
    sc.act[0] = Object.assign(sc.act[0], { clues: 0, autoAdvance: false, text: '目标：探索至少 3 处轨道地点，并在轮结束时全员回到控制站。' });
    sc.act[1] = Object.assign(sc.act[1], { clues: 0, autoAdvance: false, text: '目标：在控制站推动矿车 4 段，抵达轨道出口。' });
    Object.keys(sc.locations).forEach(function (id) {
      sc.locations[id].inPlay = true;
      sc.locations[id].revealed = true;
    });
    sc.hooks = sc.hooks || {};
    sc.hooks.setup = function (state) {
      state.flags.mineVisited = {};
      state.flags.mineCartStep = 0;
      state.flags.mineBossSpawned = false;
    };
    sc.hooks.enterLocation = function (state, payload) {
      if (!payload || !payload.to) return;
      var l = payload.to;
      if (String(l.traits || '').indexOf('轨道沿线') >= 0) {
        mineVisited(state)[l.id] = true;
      }
    };
    sc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended') return;
      var living = mineLiving(state);
      var visited = Object.keys(mineVisited(state)).filter(function (id) {
        return String((state.locations[id] || {}).traits || '').indexOf('轨道沿线') >= 0;
      }).length;
      if (state.act.stage === 1 && visited >= 3
        && living.every(function (p) { return p.location === startId; })) {
        E.helpers.advanceAct(state);
      }
    };
    sc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2 || state.flags.mineBossSpawned) return;
      var b = E.helpers.spawnEnemy(state, prefix.replace('oa_', 'oa_e_') + '_10517', ML.alkali);
      if (b) {
        b.health = 4 + 3 * Math.max(1, mineLiving(state).length);
        b.maxHealth = b.health;
        state.flags.mineBossSpawned = true;
        E.helpers.log(state, '地下野兽在碱性轨道上撞碎了矿灯。');
      }
    };
    sc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (state.act.stage === 2 && loc && loc.id === startId) {
        list.push({
          label: '行动：推动矿车一段', cost: 1,
          can: function (st) { return (Number(st.flags.mineCartStep) || 0) >= 4 ? '矿车已经到出口' : null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'agi', 2, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeDamage(st, iv, 1, { direct: true });
              return { text: '矿车猛地一顿，你撞在车框上' };
            }
            st.flags.mineCartStep = (Number(st.flags.mineCartStep) || 0) + 1;
            E.helpers.log(st, '矿车沿着轨道前进了第 ' + st.flags.mineCartStep + ' 段。');
            if (st.flags.mineCartStep >= 4) E.helpers.endGame(st, 'win', sc.winText);
            return { text: '矿车继续向前' };
          
});}
        });
      }
      if (state.act.stage === 1 && loc && loc.id === startId) {
        list.push({
          label: '行动：查看控制站仪表（每场一次）', cost: 1,
          can: function (st) { return st.flags.mineControlUsed ? '已经查看过' : null; },
          use: function (st) {
            st.flags.mineControlUsed = true;
            E.helpers.gainClues(st, inv, 1);
            return { text: '仪表盘标出了三条安全轨道' };
          }
        });
      }
      return list.slice(0, 2);
    };
  }
  configureMine(E.SCENARIOS.oa_10501, 'oa_10501', 'oa_10501_10508');
  configureMine(E.SCENARIOS.oa_10502, 'oa_10502', 'oa_10502_10508');
  /* ------------------------------------------------------------------ */
  /* Horror in High Gear · 全速恐惧 (07198)                              */
  /* ------------------------------------------------------------------ */
  var chaseSc = E.SCENARIOS.oa_07198;
  if (chaseSc) {
    var CH_LOC = {
      start: 'oa_07198_07203', final: 'oa_07198_07210'
    };
    var CH_CHAIN = [
      'oa_07198_07203', 'oa_07198_07204a', 'oa_07198_07204b', 'oa_07198_07204c',
      'oa_07198_07205a', 'oa_07198_07205b', 'oa_07198_07206a', 'oa_07198_07206b',
      'oa_07198_07207a', 'oa_07198_07207b', 'oa_07198_07208a', 'oa_07198_07208b',
      'oa_07198_07208c', 'oa_07198_07209a', 'oa_07198_07209b', 'oa_07198_07210'
    ];
    E.ENEMIES.p1ChaseHunter = {
      key: 'p1ChaseHunter', cardId: '07198', name: '追击快车',
      fight: 4, evade: 3, health: 5, damage: 1, horror: 1,
      hunter: true, traits: '载具. 猎手', text: '猎手。追兵不会放弃。'
    };
    function chaseLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function chasePos(state) {
      return Math.max(0, Number(state.flags.chaseIndex) || 0);
    }
    function chaseClamp(state, pos) {
      state.flags.chaseIndex = Math.max(0, Math.min(CH_CHAIN.length - 1, Number(pos) || 0));
      return state.flags.chaseIndex;
    }
    chaseSc.fidelity = 'manual';
    chaseSc.how = '官方卡面手工化：从猎鹰岬通路一路开到蜿蜒长路；每次驾驶做敏捷检定，失败撞车受伤并拉高追兵压力；追兵压力到 8 或追兵追上即失败，抵达终点即胜利。';
    chaseSc.start = CH_LOC.start;
    chaseSc.startLabel = '发动汽车';
    chaseSc.startStage = 1;
    chaseSc.winOnFinalAct = false;
    chaseSc.boss = null;
    chaseSc.winText = '汽车冲进猎鹰岬的雾气，追兵的车灯终于落在身后。';
    chaseSc.loseText = '追兵撞上你的车尾，猎鹰岬的道路在这里结束。';
    chaseSc.act[0] = Object.assign(chaseSc.act[0], { clues: 0, autoAdvance: false, text: '目标：沿道路一路驾驶到猎鹰岬；追兵压力到 8 前抵达终点。' });
    chaseSc.act[1] = Object.assign(chaseSc.act[1], { clues: 0, autoAdvance: false, text: '目标：抵达蜿蜒长路，摆脱追兵。' });
    Object.keys(chaseSc.locations).forEach(function (id) {
      chaseSc.locations[id].inPlay = true;
      chaseSc.locations[id].revealed = true;
    });
    chaseSc.hooks = chaseSc.hooks || {};
    chaseSc.hooks.setup = function (state) {
      state.flags.chaseHeat = 0;
      state.flags.chaseIndex = 0;
      state.flags.chaseHunterSpawned = false;
      chaseClamp(state, 0);
    };
    chaseSc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended' || state.act.stage !== 1) return;
      state.flags.chaseHeat = (Number(state.flags.chaseHeat) || 0) + 1;
      if (!state.flags.chaseHunterSpawned && state.flags.chaseHeat >= 4) {
        var back = CH_CHAIN[Math.max(0, chasePos(state) - 2)];
        var hunter = E.helpers.spawnEnemy(state, 'p1ChaseHunter', back);
        if (hunter) {
          hunter.health = 5 + Math.max(1, chaseLiving(state).length);
          hunter.maxHealth = hunter.health;
          state.flags.chaseHunterSpawned = true;
          E.helpers.log(state, '追击快车从后视镜里出现。');
        }
      }
      if (state.flags.chaseHeat >= 8) {
        E.helpers.endGame(state, 'lose', chaseSc.loseText);
      }
    };
    chaseSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv || state.act.stage !== 1) return list;
      if (String(loc.traits || '').indexOf('道路') < 0) return list;
      var idx = CH_CHAIN.indexOf(loc.id);
      if (idx < 0 || idx >= CH_CHAIN.length - 1) return list;
      list.push({
        label: '行动：全速驾驶（敏捷2）', cost: 1,
        can: function (st) {
          return st.phase === 'ended' ? '本局已结束' : (st.flags.chaseHeat >= 8 ? '追兵已经追上' : null);
        },
        use: function (st, iv) {
          E.helpers.runTestThen(st, 'agi', 2, Math.random, { inv: iv }, (ok) => {
if (!ok) {
            E.helpers.takeDamage(st, iv, 1, { direct: true });
            st.flags.chaseHeat = (Number(st.flags.chaseHeat) || 0) + 1;
            return { text: '汽车擦上护栏，你被甩得头晕眼花' };
          }
          var next = CH_CHAIN[idx + 1];
          E.helpers.moveInvestigator(st, iv, next, { via: 'effect' });
          chaseClamp(st, idx + 1);
          if (next === CH_LOC.final) {
            E.helpers.endGame(st, 'win', chaseSc.winText);
            return { text: '猎鹰岬出现在前方' };
          }
          return { text: '汽车继续向猎鹰岬前进' };
        
});}
      });
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* A Trade in Secrets · 暗中交易 (09566)                              */
  /* ------------------------------------------------------------------ */
  var istSc = E.SCENARIOS.oa_09566;
  if (istSc) {
    var IST_LOC = {
      dock: 'oa_09566_09572', obelisk: 'oa_09566_09574',
      bazaar: ['oa_09566_09577', 'oa_09566_09579', 'oa_09566_09582'],
      last: 'oa_09566_09583'
    };
    E.ENEMIES.p1IstCultist = {
      key: 'p1IstCultist', cardId: '09566', name: '邪恶野心家',
      fight: 3, evade: 2, health: 4, damage: 1, horror: 1,
      hunter: true, traits: '异教徒. 教派', text: '猎手。教派在抢在你之前寻找护身符。'
    };
    E.ENEMIES.p1IstLeader = {
      key: 'p1IstLeader', cardId: '09566', name: '教派首领',
      fight: 4, evade: 3, health: 6, damage: 2, horror: 2,
      boss: true, traits: '异教徒. 精英. 教派', text: '精英。击败他才能夺回扭曲反棱镜。'
    };
    function istLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function istClues(state) {
      return istLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function istPayClues(state, need) {
      var left = Number(need) || 0;
      istLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function istLeader(state) {
      return (state.enemies || []).filter(function (e) { return e.key === 'p1IstLeader' && e.health > 0; })[0];
    }
    function istSpawnLeader(state) {
      if (istLeader(state)) return istLeader(state);
      var b = E.helpers.spawnEnemy(state, 'p1IstLeader', IST_LOC.obelisk);
      if (b) {
        b.health = 6 + 2 * Math.max(1, istLiving(state).length);
        b.maxHealth = b.health;
        b.relic = true;
        state.flags.istBossSpawned = true;
        E.helpers.log(state, '教派首领把扭曲反棱镜带上了狄奥多西方尖碑。');
      }
      return b;
    }
    istSc.fidelity = 'manual';
    istSc.how = '官方卡面手工化：教派与调查员抢线索；先拿到 4 线索者进入第二幕。调查员在方尖碑花 8 线索解读手稿取得护身符，或击败持棱镜的教派首领夺回；带护身符回到加拉塔码头即胜利。';
    istSc.start = IST_LOC.dock;
    istSc.startLabel = '进入加拉塔码头';
    istSc.startStage = 1;
    istSc.winOnFinalAct = false;
    istSc.boss = null;
    istSc.bossResolveOnDefeat = true;
    istSc.winText = '你带着扭曲反棱镜登上离开伊斯坦布尔的船，教派的呼喊被海峡的风吹散。';
    istSc.loseText = '教派带着护身符消失在巴扎的人群里。';
    istSc.act[0] = Object.assign(istSc.act[0], { clues: 4, autoAdvance: false, text: '目标：抢在教派之前找到 4 条线索，进入第二幕。' });
    istSc.act[1] = Object.assign(istSc.act[1], { clues: 8, autoAdvance: false, text: '目标：在方尖碑花 8 线索解读手稿，或夺回教派首领的棱镜，再回到加拉塔码头。' });
    Object.keys(istSc.locations).forEach(function (id) {
      istSc.locations[id].inPlay = true;
      istSc.locations[id].revealed = true;
    });
    istSc.hooks = istSc.hooks || {};
    istSc.hooks.setup = function (state) {
      state.flags.istCultClues = 0;
      state.flags.istRelic = 'none';
      state.flags.istBossSpawned = false;
      [IST_LOC.bazaar[1], IST_LOC.bazaar[2]].forEach(function (id) {
        E.helpers.spawnEnemy(state, 'p1IstCultist', id);
      });
    };
    istSc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended' || state.act.stage !== 1) return;
      if (istClues(state) >= 4) {
        state.flags.istRelic = 'investigators';
        E.helpers.log(state, '你们先找到手稿，教派还堵在巴扎里。');
        E.helpers.advanceAct(state);
        return;
      }
      state.flags.istCultClues = (Number(state.flags.istCultClues) || 0) + 1;
      E.helpers.log(state, '教派已经掌握 ' + state.flags.istCultClues + ' 条线索。');
      if (state.flags.istCultClues === 2 && !(state.enemies || []).some(function (e) { return e.key === 'p1IstCultist' && e.location === IST_LOC.obelisk; })) {
        E.helpers.spawnEnemy(state, 'p1IstCultist', IST_LOC.obelisk);
      }
      if (state.flags.istCultClues >= 4) {
        state.flags.istRelic = 'cult';
        E.helpers.log(state, '教派抢先找到手稿。');
        E.helpers.advanceAct(state);
        istSpawnLeader(state);
      }
    };
    istSc.hooks.enemyDefeated = function (state, payload) {
      var e = payload && payload.enemy;
      if (e && e.key === 'p1IstLeader' && state.phase !== 'ended') {
        state.flags.istRelic = 'carried';
        E.helpers.log(state, '教派首领倒下，你夺回了扭曲反棱镜。');
      }
    };
    istSc.hooks.agendaAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2 || state.phase === 'ended') return;
      if (!(state.enemies || []).some(function (e) { return e.key === 'p1IstCultist' && e.location === IST_LOC.bazaar[1]; })) {
        E.helpers.spawnEnemy(state, 'p1IstCultist', IST_LOC.bazaar[1]);
        E.helpers.log(state, '追逐开始，教派又在巴扎里集结。');
      }
    };
    istSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 2 && loc.id === IST_LOC.obelisk && state.flags.istRelic === 'investigators') {
        list.push({
          label: '行动：解读手稿（共同 8 线索）', cost: 1,
          can: function (st) { return istClues(st) < 8 ? '线索不足 8' : null; },
          use: function (st, iv) {
            istPayClues(st, 8);
            st.flags.istRelic = 'carried';
            E.helpers.log(st, '手稿指向扭曲反棱镜的藏处，你把它拿到手。');
            return { text: '你读懂了手稿' };
          }
        });
      }
      if (state.act.stage === 2 && loc.id === IST_LOC.dock && state.flags.istRelic === 'carried') {
        list.push({
          label: '行动：带着护身符离开伊斯坦布尔', cost: 1,
          can: function (st) { return st.flags.istRelic === 'carried' ? null : '还没拿到护身符'; },
          use: function (st) {
            E.helpers.endGame(st, 'win', istSc.winText);
            return { text: '船驶离码头' };
          }
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* Icebound · 亡命冰原 (08501)                                        */
  /* ------------------------------------------------------------------ */
  var iceSc = E.SCENARIOS.oa_08501;
  if (iceSc) {
    var ICE_LOC = {
      crash: 'oa_08501_08502', campA: 'oa_08501_08512',
      campB: 'oa_08501_08513', cave: 'oa_08501_08514'
    };
    function iceLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function iceExplored(state) {
      return state.flags.iceExplored || (state.flags.iceExplored = {});
    }
    iceSc.fidelity = 'manual';
    iceSc.how = '官方卡面手工化：坠机点开局，13 个冰原/山脉/冰川地点；第一幕在未勘之地勘探 3 处后进入第二幕；第二幕每轮在野外受严寒伤害，营地和遗址可避寒；在水晶洞穴完成意志检定即获救。';
    iceSc.start = ICE_LOC.crash;
    iceSc.startLabel = '从坠机点出发';
    iceSc.startStage = 1;
    iceSc.winOnFinalAct = false;
    iceSc.boss = null;
    iceSc.winText = '你们钻进水晶洞穴，找到了莱克营地留下的信标，救援队终于收到信号。';
    iceSc.loseText = '暴风雪抹去你们的脚印，冰原把队伍留在了白色尽头。';
    iceSc.act[0] = Object.assign(iceSc.act[0], { clues: 0, autoAdvance: false, text: '目标：在 3 处未勘之地完成勘探，进入第二幕。' });
    iceSc.act[1] = Object.assign(iceSc.act[1], { clues: 0, autoAdvance: false, text: '目标：抵达水晶洞穴并完成意志检定，发出求救信号。' });
    Object.keys(iceSc.locations).forEach(function (id) {
      iceSc.locations[id].inPlay = true;
      iceSc.locations[id].revealed = true;
    });
    iceSc.hooks = iceSc.hooks || {};
    iceSc.hooks.setup = function (state) {
      state.flags.iceExplored = {};
      state.flags.iceCold = 0;
    };
    iceSc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended') return;
      if (state.act.stage === 1) {
        var explored = Object.keys(iceExplored(state)).length;
        if (explored >= 3) {
          E.helpers.log(state, '三处未勘之地已经连成一条通往水晶洞穴的路。');
          E.helpers.advanceAct(state);
        }
        return;
      }
      state.flags.iceCold = (Number(state.flags.iceCold) || 0) + 1;
      var coldDamage = state.flags.iceCold >= 5 ? 2 : 1;
      iceLiving(state).forEach(function (p) {
        var outside = p.location !== ICE_LOC.campA && p.location !== ICE_LOC.campB;
        if (outside) E.helpers.takeDamage(state, p, coldDamage, { direct: true });
      });
      E.helpers.log(state, '严寒等级升到 ' + state.flags.iceCold + '。');
    };
    iceSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1 && String(loc.traits || '').indexOf('未勘之地') >= 0) {
        list.push({
          label: '行动：勘探冰原（智力2）', cost: 1,
          can: function (st) { return iceExplored(st)[loc.id] ? '这里已经勘探过' : null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'int', 2, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '风雪让你辨不清方向' };
            }
            iceExplored(st)[loc.id] = true;
            E.helpers.gainClues(st, iv, 1);
            E.helpers.log(st, '你们在' + loc.name + '立下勘探标记。');
            return { text: '勘探完成' };
          
});}
        });
      }
      if (state.act.stage === 2 && loc.id === ICE_LOC.cave) {
        list.push({
          label: '行动：进入水晶洞穴（意志4）', cost: 1,
          can: function (st) { return st.act.stage === 2 ? null : '还没到第二幕'; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'will', 4, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 2, { direct: true });
              return { text: '洞穴里的回声把你逼退' };
            }
            E.helpers.endGame(st, 'win', iceSc.winText);
            return { text: '信标启动了' };
          
});}
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* The Vanishing of Elina Harper · 艾莲娜·哈珀失踪案 (07056)          */
  /* ------------------------------------------------------------------ */
  var missSc = E.SCENARIOS.oa_07056;
  if (missSc) {
    var MISS_LOC = {
      start: 'oa_07056_07063', lair1: 'oa_07056_07072', lair2: 'oa_07056_07073',
      lair3: 'oa_07056_07074', kidnap: 'oa_07056_07075'
    };
    E.ENEMIES.p1MissSuspect = {
      key: 'p1MissSuspect', cardId: '07056', name: '嫌犯',
      fight: 3, evade: 3, health: 3, damage: 1, horror: 1,
      traits: '类人. 嫌犯', text: '击败后控制其身上的线索。'
    };
    E.ENEMIES.p1MissKidnapper = {
      key: 'p1MissKidnapper', cardId: '07056', name: '绑架犯',
      fight: 4, evade: 4, health: 5, damage: 2, horror: 2,
      boss: true, aloof: true, traits: '类人. 绑架犯. 精英', text: '冷漠。第二幕后失去冷漠并获得 +1/人生命。'
    };
    function missLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function missClues(state) {
      return missLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function missPay(state, need) {
      var left = Number(need) || 0;
      missLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function missKidnapper(state) {
      return (state.enemies || []).filter(function (e) { return e.key === 'p1MissKidnapper' && e.health > 0; })[0];
    }
    missSc.fidelity = 'manual';
    missSc.how = '官方卡面手工化：13 个印斯茅斯地点；第一幕共同花 3 线索发起指控并推进；第二幕绑架犯失去冷漠、获得 +1/人生命；击败绑架犯即营救成功；击败其他嫌犯可夺取其线索。';
    missSc.start = MISS_LOC.start;
    missSc.startLabel = '进入马什精炼厂';
    missSc.startStage = 1;
    missSc.winOnFinalAct = false;
    missSc.boss = null;
    missSc.bossResolveOnDefeat = true;
    missSc.canResign = false;
    missSc.winText = '绑架犯倒在码头的阴影里，艾莲娜·哈珀从货仓后面走出来。';
    missSc.loseText = '线索断在印斯茅斯的雨里，艾莲娜再也没有出现。';
    missSc.act[0] = Object.assign(missSc.act[0], { clues: 0, autoAdvance: false, text: '目标：共同花 3 线索发起指控，在轮末推进。' });
    missSc.act[1] = Object.assign(missSc.act[1], { clues: 0, autoAdvance: false, text: '目标：击败绑架犯，救出艾莲娜·哈珀。' });
    Object.keys(missSc.locations).forEach(function (id) {
      missSc.locations[id].inPlay = true;
      missSc.locations[id].revealed = true;
    });
    missSc.hooks = missSc.hooks || {};
    missSc.hooks.setup = function (state) {
      state.flags.missAccused = false;
      state.flags.missBossSpawned = true;
      var b = E.helpers.spawnEnemy(state, 'p1MissKidnapper', MISS_LOC.kidnap);
      if (b) {
        b.aloof = true;
        b.engaged = false;
        b.engagedWith = [];
        b.health = 5 + Math.max(1, missLiving(state).length);
        b.maxHealth = b.health;
      }
      [MISS_LOC.lair1, MISS_LOC.lair2, MISS_LOC.lair3].forEach(function (id, i) {
        var s = E.helpers.spawnEnemy(state, 'p1MissSuspect', id);
        if (s) s.clues = i === 1 ? 2 : 1;
      });
    };
    missSc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2) return;
      var b = missKidnapper(state);
      if (b) {
        b.aloof = false;
        b.health = 5 + Math.max(1, missLiving(state).length);
        b.maxHealth = b.health;
        b.engaged = true;
        b.engagedWith = missLiving(state).filter(function (p) { return p.location === b.location; }).map(function (p) { return p.id; });
        E.helpers.log(state, '绑架犯撕掉伪装，艾莲娜就在他身后。');
      }
    };
    missSc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended' || state.act.stage !== 1) return;
      if (state.flags.missAccused) {
        E.helpers.log(state, '指控成立，你们开始收网。');
        E.helpers.advanceAct(state);
      }
    };
    missSc.hooks.enemyDefeated = function (state, payload) {
      var e = payload && payload.enemy;
      if (!e || state.phase === 'ended') return;
      if (e.key === 'p1MissKidnapper') {
        E.helpers.endGame(state, 'win', missSc.winText);
        return;
      }
      if (e.key === 'p1MissSuspect' && Number(e.clues) > 0) {
        var inv = state.inv || missLiving(state)[0];
        if (inv) E.helpers.gainClues(state, inv, Number(e.clues));
        E.helpers.log(state, '你从倒下的嫌犯身上搜出 ' + e.clues + ' 条线索。');
      }
    };
    missSc.hooks.agendaAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2 || state.phase === 'ended') return;
      E.helpers.log(state, '印斯茅斯开始注意你们，新的嫌犯出现在窝点。');
      if (!(state.enemies || []).some(function (e) { return e.key === 'p1MissSuspect'; })) {
        var s = E.helpers.spawnEnemy(state, 'p1MissSuspect', MISS_LOC.lair3);
        if (s) s.clues = 1;
      }
    };
    missSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv || state.act.stage !== 1) return list;
      list.push({
        label: '行动：发起指控（共同 3 线索）', cost: 1,
        can: function (st) {
          if (st.flags.missAccused) return '已经发起指控';
          return missClues(st) < 3 ? '线索不足 3' : null;
        },
        use: function (st) {
          if (!missPay(st, 3)) return { text: '线索不足，指控站不住脚' };
          st.flags.missAccused = true;
          E.helpers.log(st, '你们把三条线索拍在桌上，道森特工开始申请搜查令。');
          return { text: '指控已经提交' };
        }
      });
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* The Breeding Grounds · 养育场 (11553)                              */
  /* ------------------------------------------------------------------ */
  var pitSc = E.SCENARIOS.oa_11553;
  if (pitSc) {
    var PIT_LOC = {
      start: 'oa_11553_11559', saint1: 'oa_11553_11567', saint2: 'oa_11553_11571',
      last: 'oa_11553_11579',
      heretic: ['oa_11553_11565', 'oa_11553_11569', 'oa_11553_11570']
    };
    E.ENEMIES.p1PitHeretic = {
      key: 'p1PitHeretic', cardId: '11553', name: '异教徒',
      fight: 3, evade: 2, health: 4, damage: 1, horror: 1,
      traits: '类人. 异教徒', text: '第二幕可谈判移动；击败后计入胜利区。', heresy: true
    };
    E.ENEMIES.p1PitParasite = {
      key: 'p1PitParasite', cardId: '11553', name: '带鳞寄生虫',
      fight: 2, evade: 2, health: 2, damage: 1, horror: 0,
      traits: '生物. 寄生虫', text: '第二议程会在无人地点生成。'
    };
    function pitLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function pitHere(state) {
      return (state.enemies || []).filter(function (e) { return e.heresy && e.health > 0; })[0];
    }
    pitSc.fidelity = 'manual';
    pitSc.how = '官方卡面手工化：15 个养育场地点；第一幕全队进入圣堂并共同花 2 线索；第二幕与异教徒谈判移位或击败，胜利区累计 5 个异教徒即胜利；第二议程在无普通敌人时生成带鳞寄生虫。';
    pitSc.start = PIT_LOC.start;
    pitSc.startLabel = '进入养育场入口';
    pitSc.startStage = 1;
    pitSc.winOnFinalAct = false;
    pitSc.boss = null;
    pitSc.winText = '第五个异教徒倒下，养育场的墙壁终于停止蠕动。';
    pitSc.loseText = '养育场把你们吞进更深的腔室。';
    pitSc.act[0] = Object.assign(pitSc.act[0], { clues: 2, autoAdvance: false, text: '目标：全队在一个圣堂地点共同花 2 线索。' });
    pitSc.act[1] = Object.assign(pitSc.act[1], { clues: 0, autoAdvance: false, text: '目标：让 5 个异教徒进入胜利区。' });
    Object.keys(pitSc.locations).forEach(function (id) {
      pitSc.locations[id].inPlay = true;
      pitSc.locations[id].revealed = true;
    });
    pitSc.hooks = pitSc.hooks || {};
    pitSc.hooks.setup = function (state) {
      state.flags.pitHeresy = 2;
      state.flags.pitDoom = 0;
      PIT_LOC.heretic.forEach(function (id) {
        var h = E.helpers.spawnEnemy(state, 'p1PitHeretic', id);
        if (h) h.heresy = true;
      });
    };
    pitSc.hooks.enemyDefeated = function (state, payload) {
      var e = payload && payload.enemy;
      if (!e || !e.heresy || state.phase === 'ended') return;
      state.flags.pitHeresy = (Number(state.flags.pitHeresy) || 0) + 1;
      E.helpers.log(state, '胜利区里的异教徒增加到 ' + state.flags.pitHeresy + ' 个。');
      if (state.flags.pitHeresy >= 5) E.helpers.endGame(state, 'win', pitSc.winText);
    };
    pitSc.hooks.agendaAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2 || state.phase === 'ended') return;
      var plain = (state.enemies || []).filter(function (e) { return e.health > 0 && !e.boss; });
      if (plain.length > 0) return;
      var empty = Object.keys(state.locations).filter(function (id) {
        var l = state.locations[id];
        return l.inPlay !== false && !(state.enemies || []).some(function (e) { return e.location === id && e.health > 0; })
          && !pitLiving(state).some(function (p) { return p.location === id; });
      })[0] || PIT_LOC.last;
      E.helpers.spawnEnemy(state, 'p1PitParasite', empty);
      E.helpers.log(state, '带鳞寄生虫从' + (state.locations[empty] || {}).name + '的缝里钻出来。');
    };
    pitSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1 && String(loc.traits || '').indexOf('圣堂') >= 0) {
        list.push({
          label: '行动：完成朝圣（全队共同 2 线索）', cost: 1,
          can: function (st) {
            var living = pitLiving(st);
            if (!living.length || !living.every(function (p) { return p.location === loc.id; })) return '全队必须都在此圣堂';
            var have = living.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
            return have < 2 ? '线索不足 2' : null;
          },
          use: function (st) {
            var left = 2;
            pitLiving(st).forEach(function (p) {
              if (left <= 0) return;
              var take = Math.min(left, Number(p.clues) || 0);
              p.clues -= take;
              left -= take;
            });
            E.helpers.log(st, '朝圣完成，养育场深处的腔室打开了。');
            E.helpers.advanceAct(st);
            return { text: '你们完成了朝圣' };
          }
        });
      }
      if (state.act.stage === 2 && pitHere(state) && pitHere(state).location === loc.id) {
        list.push({
          label: '行动：谈判异教徒（智力2）', cost: 1,
          can: function () { return null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'int', 2, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '异教徒没有理会你' };
            }
            var h = pitHere(st);
            var next = (loc.links || []).filter(function (id) { return st.locations[id] && st.locations[id].inPlay !== false; })[0] || loc.id;
            if (h) h.location = next;
            E.helpers.log(st, '异教徒被谈判引向' + (st.locations[next] || {}).name + '。');
            return { text: '异教徒暂时退开' };
          
});}
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* Hemlock Manor · 汉洛克庄园 (10523)                                 */
  /* ------------------------------------------------------------------ */
  var manorSc = E.SCENARIOS.oa_10523;
  if (manorSc) {
    var MANOR_LOC = {
      start: 'oa_10523_10532', last: 'oa_10523_10543'
    };
    E.ENEMIES.p1ManorWall = {
      key: 'p1ManorWall', cardId: '10523', name: '墙外奇物',
      fight: 4, evade: 3, health: 5, damage: 1, horror: 2,
      hunter: true, traits: '怪物. 庄园', text: '猎手。庄园活过来后从墙里现身。'
    };
    function manorLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function manorSeals(state) {
      return state.flags.manorSeals || (state.flags.manorSeals = {});
    }
    function manorCount(state) {
      return Object.keys(manorSeals(state)).filter(function (id) { return state.locations[id]; }).length;
    }
    function manorRemaining(state) {
      return Object.keys(state.locations).filter(function (id) { return state.locations[id].inPlay !== false; });
    }
    manorSc.fidelity = 'manual';
    manorSc.how = '官方卡面手工化：卧室开局，12 个房间地点；第一幕在每个沉寂房间共同花 1/人线索封印，累计 7 个封印后进入第二幕；第二幕逐间拆除房间，场上没有地点即胜利。';
    manorSc.start = MANOR_LOC.start;
    manorSc.startLabel = '进入卧室';
    manorSc.startStage = 1;
    manorSc.winOnFinalAct = false;
    manorSc.boss = null;
    manorSc.canResign = false;
    manorSc.winText = '最后一堵墙倒下，汉洛克庄园在晨光里变成一堆普通的木板。';
    manorSc.loseText = '庄园把你们关进新的房间，门后再也没有出口。';
    manorSc.act[0] = Object.assign(manorSc.act[0], { clues: 0, autoAdvance: false, text: '目标：封印 7 个房间，在轮末推进。' });
    manorSc.act[1] = Object.assign(manorSc.act[1], { clues: 0, autoAdvance: false, text: '目标：拆除所有房间；场上没有地点时胜利。' });
    Object.keys(manorSc.locations).forEach(function (id) {
      manorSc.locations[id].inPlay = true;
      manorSc.locations[id].revealed = true;
    });
    manorSc.hooks = manorSc.hooks || {};
    manorSc.hooks.setup = function (state) {
      state.flags.manorSeals = {};
      state.flags.manorWallSpawned = false;
    };
    manorSc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended' || state.act.stage !== 1) return;
      if (manorCount(state) >= 7) {
        E.helpers.log(state, '七个房间被封印，庄园开始移动。');
        E.helpers.advanceAct(state);
      }
    };
    manorSc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2 || state.flags.manorWallSpawned) return;
      var inv = manorLiving(state)[0];
      if (!inv) return;
      var w = E.helpers.spawnEnemy(state, 'p1ManorWall', inv.location);
      if (w) {
        w.health = 5 + Math.max(1, manorLiving(state).length);
        w.maxHealth = w.health;
        state.flags.manorWallSpawned = true;
        E.helpers.log(state, '墙壁活了，墙外奇物从卧室的墙纸里挤出来。');
      }
    };
    manorSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1 && loc.inPlay !== false && !manorSeals(state)[loc.id]) {
        list.push({
          label: '行动：封印房间（共同 1/人线索）', cost: 1,
          can: function (st) {
            var n = Math.max(1, manorLiving(st).length);
            var have = manorLiving(st).filter(function (p) { return p.location === loc.id; })
              .reduce(function (s, p) { return s + (Number(p.clues) || 0); }, 0);
            return have < n ? '线索不足 ' + n : null;
          },
          use: function (st) {
            var n = Math.max(1, manorLiving(st).length), left = n;
            manorLiving(st).filter(function (p) { return p.location === loc.id; }).forEach(function (p) {
              if (left <= 0) return;
              var take = Math.min(left, Number(p.clues) || 0);
              p.clues -= take;
              left -= take;
            });
            manorSeals(st)[loc.id] = true;
            E.helpers.log(st, loc.name + '被封印（' + manorCount(st) + ' / 7）。');
            return { text: '房间被钉死了' };
          }
        });
      }
      if (state.act.stage === 2 && loc.inPlay !== false) {
        list.push({
          label: '行动：拆除房间（2 行动）', cost: 2,
          can: function (st) { return st.act.stage === 2 ? null : '还没到第二幕'; },
          use: function (st, iv) {
            var remaining = manorRemaining(st).filter(function (id) { return id !== loc.id; });
            if (iv.location === loc.id) {
              if (remaining.length) E.helpers.moveInvestigator(st, iv, remaining[0], { via: 'effect' });
            }
            st.locations[loc.id].inPlay = false;
            E.helpers.log(st, '你们拆掉了' + loc.name + '。');
            if (remaining.length === 0) {
              E.helpers.endGame(st, 'win', manorSc.winText);
              return { text: '庄园倒塌了' };
            }
            return { text: '房间被拆掉' };
          }
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* In Too Deep · 深陷危局 (07123)                                     */
  /* ------------------------------------------------------------------ */
  var p4DeepSc = E.SCENARIOS.oa_07123;
  if (p4DeepSc) {
    var P4_DEEP = {
      start: 'oa_07123_07129',
      station: 'oa_07123_07142',
      chain: [
        'oa_07123_07129', 'oa_07123_07130', 'oa_07123_07131', 'oa_07123_07132',
        'oa_07123_07133', 'oa_07123_07134', 'oa_07123_07135', 'oa_07123_07136',
        'oa_07123_07137', 'oa_07123_07138', 'oa_07123_07139', 'oa_07123_07140',
        'oa_07123_07141', 'oa_07123_07142', 'oa_07123_07143'
      ],
      barriers: [
        ['oa_07123_07130', 'oa_07123_07131'],
        ['oa_07123_07134', 'oa_07123_07135'],
        ['oa_07123_07138', 'oa_07123_07139'],
        ['oa_07123_07141', 'oa_07123_07142']
      ],
      keySpots: [
        'oa_07123_07130', 'oa_07123_07131', 'oa_07123_07133', 'oa_07123_07136',
        'oa_07123_07137', 'oa_07123_07138', 'oa_07123_07143'
      ]
    };
    function p4DeepLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p4DeepTotalClues(state) {
      return p4DeepLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p4DeepPay(state, need) {
      var left = Number(need) || 0;
      p4DeepLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function p4DeepEdge(a, b) {
      return a < b ? a + '|' + b : b + '|' + a;
    }
    function p4DeepBars(state) {
      return state.flags.p4DeepBars || (state.flags.p4DeepBars = []);
    }
    function p4DeepBarAt(state, locId) {
      var bars = p4DeepBars(state);
      for (var i = 0; i < bars.length; i++) {
        var parts = String(bars[i]).split('|');
        if (parts[0] === locId || parts[1] === locId) return bars[i];
      }
      return null;
    }
    function p4DeepHere(state) {
      return p4DeepLiving(state).length > 0 && p4DeepLiving(state).every(function (p) {
        return p.location === P4_DEEP.station;
      });
    }
    function p4DeepKeyTotal(state) {
      return p4DeepLiving(state).reduce(function (n, p) {
        return n + (Number(p.p4DeepKeys) || 0);
      }, 0);
    }
    function p4DeepReady(state) {
      return p4DeepHere(state) && p4DeepKeyTotal(state) >= 7;
    }
    function p4DeepFlooded(locId, stage) {
      if (stage < 3) return false;
      if (locId === P4_DEEP.start || locId === P4_DEEP.station) return false;
      var idx = P4_DEEP.chain.indexOf(locId);
      return idx >= 5;
    }
    p4DeepSc.fidelity = 'manual';
    p4DeepSc.how = '官方卡面手工化：15 个印斯茅斯地点；第一幕共同花 1/人+1 线索移除路障和洪水屏障，七把钥匙散落在城中；第二幕洪水漫城，完全淹没地点轮末造成伤害/恐惧；全员抵达火车站撤离。';
    p4DeepSc.start = P4_DEEP.start;
    p4DeepSc.startLabel = '从达贡密教出发';
    p4DeepSc.startStage = 1;
    p4DeepSc.winOnFinalAct = false;
    p4DeepSc.boss = null;
    p4DeepSc.canResign = false;
    p4DeepSc.winText = '最后一班列车鸣笛进站，你们穿过积水冲上月台，印斯茅斯在身后沉入黑水。';
    p4DeepSc.loseText = '洪水封住所有去路，路障后的枪声越来越近。';
    p4DeepSc.act[0] = Object.assign(p4DeepSc.act[0], {
      clues: 0, autoAdvance: false,
      text: '目标：清除路障、穿过被洪水切断的印斯茅斯，找到七把钥匙，所有幸存者抵达火车站。'
    });
    p4DeepSc.act[1] = Object.assign(p4DeepSc.act[1], {
      clues: 0, autoAdvance: false,
      text: '目标：携七把钥匙，所有幸存者都在月台上即可撤离。'
    });
    Object.keys(p4DeepSc.locations).forEach(function (id) {
      p4DeepSc.locations[id].inPlay = true;
      p4DeepSc.locations[id].revealed = true;
    });
    p4DeepSc.hooks = p4DeepSc.hooks || {};
    p4DeepSc.hooks.setup = function (state) {
      state.flags.p4DeepBars = P4_DEEP.barriers.map(function (e) { return p4DeepEdge(e[0], e[1]); });
      state.flags.p4DeepKeys = {};
      P4_DEEP.keySpots.forEach(function (id) { state.flags.p4DeepKeys[id] = true; });
      state.flags.p4DeepFound = {};
    };
    p4DeepSc.hooks.moveAllowed = function (state, inv, from, to) {
      var fromId = from && from.id ? from.id : from;
      var toId = to && to.id ? to.id : to;
      if (p4DeepBars(state).indexOf(p4DeepEdge(fromId, toId)) >= 0) {
        E.helpers.log(state, '路障和洪水切断了这条街，必须先清除屏障。');
        return false;
      }
    };
    p4DeepSc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended') return;
      if (state.act.stage === 1 && p4DeepHere(state)) {
        if (p4DeepKeyTotal(state) >= 7) E.helpers.advanceAct(state);
        else E.helpers.log(state, '月台的门锁着：你们只找到 ' + p4DeepKeyTotal(state) + ' 把钥匙，还差 ' + (7 - p4DeepKeyTotal(state)) + ' 把。');
      }
      if (state.act.stage === 2 && p4DeepHere(state)) {
        if (p4DeepKeyTotal(state) < 7) {
          E.helpers.log(state, '列车长要求七把钥匙才肯开门，你们还差 ' + (7 - p4DeepKeyTotal(state)) + ' 把。');
        } else {
          E.helpers.endGame(state, 'win', p4DeepSc.winText);
          return;
        }
      }
      var stage = Number(state.agenda.stage) || 1;
      if (stage >= 3) {
        p4DeepLiving(state).forEach(function (p) {
          if (p4DeepFlooded(p.location, stage)) {
            E.helpers.takeDamage(state, p, 1, { direct: true });
            E.helpers.takeHorror(state, p, 1, { direct: true });
            if (stage >= 4 && Array.isArray(p.hand) && p.hand.length) {
              p.hand.splice(0, Math.min(2, p.hand.length));
            }
          }
        });
      }
    };
    p4DeepSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1) {
        var bar = p4DeepBarAt(state, loc.id);
        if (bar) {
          var need = 1 + p4DeepLiving(state).length;
          list.push({
            label: '行动：清除一处屏障（共同 ' + need + ' 线索）', cost: 1,
            can: function (st) {
              return p4DeepTotalClues(st) < need ? '线索不足 ' + need : null;
            },
            use: function (st) {
              if (!p4DeepPay(st, need)) return { text: '线索不够' };
              var bars = p4DeepBars(st);
              bars.splice(bars.indexOf(bar), 1);
              E.helpers.log(st, '路障被推开，街道重新连上了。');
              return { text: '屏障已清除' };
            }
          });
        }
        if (state.flags.p4DeepKeys && state.flags.p4DeepKeys[loc.id]
          && !(state.flags.p4DeepFound && state.flags.p4DeepFound[loc.id])) {
          list.push({
            label: '行动：搜查钥匙（智力3）', cost: 1,
            can: function () { return null; },
            use: function (st, iv) {
              E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
                E.helpers.takeHorror(st, iv, 1, { direct: true });
                return { text: '钥匙不在显眼的地方' };
              }
              state.flags.p4DeepFound[loc.id] = true;
              iv.p4DeepKeys = (Number(iv.p4DeepKeys) || 0) + 1;
              E.helpers.gainClues(st, iv, 1);
              E.helpers.log(st, '找到一把钥匙（' + iv.p4DeepKeys + ' 把）。');
              return { text: '找到钥匙' };
            
});}
          });
        }
      }
      if (state.act.stage === 2 && loc.id === P4_DEEP.station) {
        list.push({
          label: '行动：登上列车（需要 7 把钥匙）', cost: 1,
          can: function (st) {
            if (!p4DeepHere(st)) return '还有幸存者没到月台';
            if (p4DeepKeyTotal(st) < 7) return '还差 ' + (7 - p4DeepKeyTotal(st)) + ' 把钥匙';
            return null;
          },
          use: function (st) {
            E.helpers.endGame(st, 'win', p4DeepSc.winText);
            return { text: '列车开动了' };
          }
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* A Light in the Fog · 雾中之光 (07231)                              */
  /* ------------------------------------------------------------------ */
  var p4FogSc = E.SCENARIOS.oa_07231;
  if (p4FogSc) {
    var P4_FOG = {
      start: 'oa_07231_07239', light: 'oa_07231_07241', cliff: 'oa_07231_07242',
      cave: 'oa_07231_07244', altar: 'oa_07231_07247', cell: 'oa_07231_07252b'
    };
    function p4FogLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p4FogTotal(state) {
      return p4FogLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p4FogPay(state, need) {
      var left = Number(need) || 0;
      p4FogLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function p4FogKeys(inv) {
      if (!inv.p4FogKeys) inv.p4FogKeys = {};
      return inv.p4FogKeys;
    }
    function p4FogAllAt(state, locId) {
      return p4FogLiving(state).length > 0 && p4FogLiving(state).every(function (p) {
        return p.location === locId;
      });
    }
    function p4FogHeldKeys(state) {
      var held = { white: false, red: false, black: false };
      p4FogLiving(state).forEach(function (p) {
        var k = p.p4FogKeys || {};
        if (k.white) held.white = true;
        if (k.red) held.red = true;
        if (k.black) held.black = true;
      });
      return held;
    }
    function p4FogKeyCount(state) {
      var held = p4FogHeldKeys(state);
      return (held.white ? 1 : 0) + (held.red ? 1 : 0) + (held.black ? 1 : 0);
    }
    function p4FogTryEnd(state) {
      if (state.phase === 'ended') return true;
      if (p4FogKeyCount(state) < 3) {
        E.helpers.log(state, '三色钥匙没有集齐，灯塔下的门仍然封着。');
        return false;
      }
      E.helpers.endGame(state, 'win', p4FogSc.winText);
      return true;
    }
    p4FogSc.fidelity = 'manual';
    p4FogSc.how = '官方卡面手工化：14 个猎鹰岬/沉没岩洞地点；第一幕共同花 3 线索点亮灯塔；第二幕深入地下、在海德拉祭坛进入灯塔地下室；第三幕取得白/黑/红钥匙，击败奥赛罗思·马什或全员从门房撤退。';
    p4FogSc.start = P4_FOG.start;
    p4FogSc.startLabel = '从猎鹰岬门房进入';
    p4FogSc.startStage = 1;
    p4FogSc.winOnFinalAct = false;
    p4FogSc.bossResolveOnDefeat = true;
    p4FogSc.canResign = false;
    p4FogSc.winText = '灯塔的灯柱重新亮起，雾里那艘船终于失去方向，你们带着钥匙离开猎鹰岬。';
    p4FogSc.loseText = '潮水灌满岩洞，灯塔的光被深海吞没。';
    p4FogSc.act[0] = Object.assign(p4FogSc.act[0], {
      clues: 3, autoAdvance: false,
      text: '目标：在密谋推进前，在灯光室共同花费 3 个线索点亮灯塔。'
    });
    p4FogSc.act[1] = Object.assign(p4FogSc.act[1], {
      clues: 0, autoAdvance: false,
      text: '目标：进入沉没岩洞深处，在海德拉祭坛找到灯塔地下室。'
    });
    p4FogSc.act[2] = Object.assign(p4FogSc.act[2], {
      clues: 0, autoAdvance: false,
      text: '目标：取得黑/红/白钥匙，击败奥赛罗思·马什，或全员从门房撤退。'
    });
    Object.keys(p4FogSc.locations).forEach(function (id) {
      p4FogSc.locations[id].inPlay = true;
      p4FogSc.locations[id].revealed = true;
    });
    p4FogSc.hooks = p4FogSc.hooks || {};
    p4FogSc.hooks.setup = function (state) {
      state.flags.p4FogStage = 1;
      state.flags.p4FogKeysTaken = {};
    };
    p4FogSc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended' || state.act.stage !== 3) return;
      p4FogLiving(state).forEach(function (p) {
        var idx = Object.keys(p4FogSc.locations).indexOf(p.location);
        var inCave = String(( p4FogSc.locations[p.location] || {}).traits || '').indexOf('洞穴') >= 0;
        if (inCave && !p.movedThisTurn) {
          E.helpers.takeDamage(state, p, 2, { direct: true });
          E.helpers.takeHorror(state, p, 1, { direct: true });
          E.helpers.log(state, p.name + '在灌满海水的岩洞里险些窒息。');
        }
      });
    };
    p4FogSc.hooks.agendaAdvanced = function (state, payload) {
      if (!payload || state.phase === 'ended') return;
      state.flags.p4FogStage = payload.stage;
      if (payload.stage === 2) E.helpers.log(state, '海水开始倒灌，沉没岩洞变得更危险。');
    };
    p4FogSc.hooks.enemyDefeated = function (state, payload) {
      var e = payload && payload.enemy;
      if (e && e.boss && state.phase !== 'ended') {
        p4FogTryEnd(state);
      }
    };
    p4FogSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1 && loc.id === P4_FOG.light) {
        list.push({
          label: '行动：点亮灯塔（共同 3 线索）', cost: 1,
          can: function (st) { return p4FogTotal(st) < 3 ? '线索不足 3' : null; },
          use: function (st) {
            if (!p4FogPay(st, 3)) return { text: '线索不够' };
            E.helpers.log(st, '灯塔重新亮起，雾中的航道显出一条细线。');
            E.helpers.advanceAct(st);
            return { text: '灯塔点亮了' };
          }
        });
        list.push({
          label: '行动：取下白钥匙', cost: 1,
          can: function (st) {
            return st.flags.p4FogKeysTaken.white ? '白钥匙已被取走' : null;
          },
          use: function (st, iv) {
            st.flags.p4FogKeysTaken.white = true;
            p4FogKeys(iv).white = true;
            E.helpers.log(st, '你从灯座上取下白钥匙。');
            return { text: '取得白钥匙' };
          }
        });
      }
      if (loc.id === P4_FOG.cliff) {
        list.push({
          label: '行动：搜寻红钥匙（意志3）', cost: 1,
          can: function (st) { return st.flags.p4FogKeysTaken.red ? '红钥匙已被取走' : null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'will', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '崖边的风声盖过了你的判断' };
            }
            st.flags.p4FogKeysTaken.red = true;
            p4FogKeys(iv).red = true;
            E.helpers.log(st, '你在崖缝里找到红钥匙。');
            return { text: '取得红钥匙' };
          
});}
        });
      }
      if (loc.id === P4_FOG.cave) {
        list.push({
          label: '行动：搜寻黑钥匙（敏捷3）', cost: 1,
          can: function (st) { return st.flags.p4FogKeysTaken.black ? '黑钥匙已被取走' : null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'agi', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeDamage(st, iv, 1, { direct: true });
              return { text: '暗流把你推回洞口' };
            }
            st.flags.p4FogKeysTaken.black = true;
            p4FogKeys(iv).black = true;
            E.helpers.log(st, '你在沉没岩洞底找到黑钥匙。');
            return { text: '取得黑钥匙' };
          
});}
        });
      }
      if (state.act.stage === 2 && loc.id === P4_FOG.altar) {
        list.push({
          label: '行动：进入灯塔地下室（意志4）', cost: 1,
          can: function (st) { return st.act.stage === 2 ? null : '还没到第二幕'; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'will', 4, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 2, { direct: true });
              return { text: '祭坛后的门纹丝不动' };
            }
            E.helpers.log(st, '祭坛后的暗门打开，露出灯塔地下室的石阶。');
            E.helpers.advanceAct(st);
            return { text: '进入地下室' };
          
});}
        });
      }
      if (state.act.stage === 3 && loc.id === P4_FOG.start) {
        list.push({
          label: '行动：带着三色钥匙撤退', cost: 1,
          can: function (st) {
            if (!p4FogAllAt(st, P4_FOG.start)) return '所有幸存者都要回到门房';
            if (p4FogKeyCount(st) < 3) return '还缺 ' + (3 - p4FogKeyCount(st)) + ' 把钥匙';
            return null;
          },
          use: function (st) {
            p4FogTryEnd(st);
            return { text: p4FogKeyCount(st) >= 3 ? '你们退回了树林' : '钥匙不全' };
          }
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* The Thing in the Sink · 深沼之物 (10588)                           */
  /* ------------------------------------------------------------------ */
  var p4BogSc = E.SCENARIOS.oa_10588;
  if (p4BogSc) {
    var P4_BOG = {
      start: 'oa_10588_10593a',
      north: ['oa_10588_10593a', 'oa_10588_10594a', 'oa_10588_10595a'],
      pairs: {
        'oa_10588_10593a': 'oa_10588_10593b', 'oa_10588_10594a': 'oa_10588_10594b',
        'oa_10588_10595a': 'oa_10588_10595b', 'oa_10588_10596a': 'oa_10588_10596b',
        'oa_10588_10597a': 'oa_10588_10597b', 'oa_10588_10598a': 'oa_10588_10598b',
        'oa_10588_10599a': 'oa_10588_10599b'
      },
      marsh: [
        'oa_10588_10593a', 'oa_10588_10594a', 'oa_10588_10595a', 'oa_10588_10596a',
        'oa_10588_10597a', 'oa_10588_10598a', 'oa_10588_10599a'
      ]
    };
    function p4BogLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p4BogTotal(state) {
      return p4BogLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p4BogPay(state, need) {
      var left = Number(need) || 0;
      p4BogLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function p4BogSinks(state) {
      return state.flags.p4BogSinks || (state.flags.p4BogSinks = {});
    }
    function p4BogBeast(state) {
      return (state.enemies || []).filter(function (e) {
        return e.key === 'oa_e_10588_10601' && e.health > 0;
      })[0];
    }
    function p4BogAdjacent(state, locId) {
      var beast = p4BogBeast(state);
      if (!beast || !beast.location) return false;
      var a = P4_BOG.marsh.indexOf(locId), b = P4_BOG.marsh.indexOf(beast.location);
      if (a >= 0 && b >= 0 && Math.abs(a - b) === 1) return true;
      return (state.locations[locId].links || []).indexOf(beast.location) >= 0;
    }
    function p4BogSpawnBeast(state) {
      if (p4BogBeast(state)) return p4BogBeast(state);
      var beast = E.helpers.spawnEnemy(state, 'oa_e_10588_10601', P4_BOG.start);
      if (beast) {
        beast.health = 6 + 2 * Math.max(1, p4BogLiving(state).length);
        beast.maxHealth = beast.health;
        beast.boss = true;
        beast.aloof = true;
        beast.patrol = true;
        beast.p4BogBeast = true;
        E.helpers.log(state, '鳄龟混种从腐臭池塘里抬起头，整片沼地都开始下沉。');
      }
      return beast;
    }
    p4BogSc.fidelity = 'manual';
    p4BogSc.how = '官方卡面手工化：14 个沼地/开阔水域地点；沼地每轮堆积渗坑，3 个渗坑后翻面成沉没水域；第一幕在北岸共同花 3 线索完成勘察；第二幕鳄龟混种入场，可在相邻地点用线索诱导其巡逻，也可在起始沼泽将其困住。';
    p4BogSc.start = P4_BOG.start;
    p4BogSc.startLabel = '从泥淖沼泽进入';
    p4BogSc.startStage = 1;
    p4BogSc.winOnFinalAct = false;
    p4BogSc.bossResolveOnDefeat = true;
    p4BogSc.canResign = false;
    p4BogSc.winText = '鳄龟混种沉回泥里，沼地停止了下陷，你们带着样本离开。';
    p4BogSc.loseText = '整片沼地合拢，最后一条路也被黑水吞没。';
    p4BogSc.act[0] = Object.assign(p4BogSc.act[0], {
      clues: 3, autoAdvance: false,
      text: '目标：在北岸地点共同花费 3 个线索，完成植物勘察。'
    });
    p4BogSc.act[1] = Object.assign(p4BogSc.act[1], {
      clues: 0, autoAdvance: false,
      text: '目标：把鳄龟混种引回起始沼泽并困住，或将其击败。'
    });
    Object.keys(p4BogSc.locations).forEach(function (id) {
      p4BogSc.locations[id].inPlay = true;
      p4BogSc.locations[id].revealed = true;
    });
    p4BogSc.hooks = p4BogSc.hooks || {};
    p4BogSc.hooks.setup = function (state) {
      state.flags.p4BogSinks = {};
      state.flags.p4BogFlipped = {};
      Object.keys(P4_BOG.pairs).forEach(function (a) {
        var b = P4_BOG.pairs[a];
        if (state.locations[b]) {
          state.locations[b].inPlay = false;
          state.locations[b].revealed = false;
        }
      });
    };
    p4BogSc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended') return;
      var add = p4BogLiving(state).length <= 2 ? 2 : 1;
      p4BogLiving(state).forEach(function (p) {
        if (p.location === P4_BOG.start) return;
        if (String((state.locations[p.location] || {}).traits || '').indexOf('沼地') < 0) return;
        var sinks = p4BogSinks(state);
        sinks[p.location] = (Number(sinks[p.location]) || 0) + add;
        E.helpers.log(state, p.location === P4_BOG.start ? '泥淖沼泽' : (state.locations[p.location].name) + '出现渗坑（' + sinks[p.location] + '）。');
        if (sinks[p.location] >= 3) {
          var b = P4_BOG.pairs[p.location];
          if (b && state.locations[b]) {
            state.locations[p.location].inPlay = false;
            state.locations[b].inPlay = true;
            state.locations[b].revealed = true;
            p4BogLiving(state).forEach(function (q) {
              if (q.location === p.location) E.helpers.moveInvestigator(state, q, b, { via: 'sinkhole' });
            });
            state.flags.p4BogFlipped[p.location] = true;
            E.helpers.log(state, '渗坑连成一片，' + state.locations[p.location].name + '塌进开阔水域。');
          }
        }
      });
      var beast = p4BogBeast(state);
      if (beast && Number(state.act.stage) === 2) {
        var aliens = (state.enemies || []).filter(function (e) {
          return e.location === beast.location && e.health > 0 && String(e.traits || '').indexOf('异形') >= 0;
        });
        if (aliens.length) {
          E.helpers.log(state, '鳄龟混种被周围的异形拖住，受到 ' + aliens.length + ' 点伤害。');
          E.helpers.damageEnemy(state, beast, aliens.length);
        }
      }
    };
    p4BogSc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2 || state.phase === 'ended') return;
      var beast = p4BogSpawnBeast(state);
      var tendril = E.helpers.spawnEnemy(state, 'oa_e_10588_10602', P4_BOG.start);
      if (tendril) {
        tendril.health = 2;
        tendril.maxHealth = 2;
        tendril.p4BogTendril = true;
      }
      if (beast) E.helpers.log(state, '鳄龟混种开始在沼地巡逻。');
    };
    p4BogSc.hooks.enemyDefeated = function (state, payload) {
      var e = payload && payload.enemy;
      if (e && e.p4BogBeast && state.phase !== 'ended') {
        E.helpers.endGame(state, 'win', p4BogSc.winText);
      }
    };
    p4BogSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1 && P4_BOG.north.indexOf(loc.id) >= 0) {
        list.push({
          label: '行动：完成北岸植物勘察（共同 3 线索）', cost: 1,
          can: function (st) { return p4BogTotal(st) < 3 ? '线索不足 3' : null; },
          use: function (st) {
            if (!p4BogPay(st, 3)) return { text: '线索不够' };
            E.helpers.log(st, '北岸的植物样本拼成一张完整的沼泽地图。');
            E.helpers.advanceAct(st);
            return { text: '勘察完成' };
          }
        });
      }
      if (state.act.stage === 2 && p4BogAdjacent(state, loc.id)) {
        var lure = 1 + p4BogLiving(state).length;
        list.push({
          label: '行动：诱导鳄龟混种（共同 ' + lure + ' 线索）', cost: 1,
          can: function (st) { return p4BogTotal(st) < lure ? '线索不足 ' + lure : null; },
          use: function (st) {
            if (!p4BogPay(st, lure)) return { text: '线索不够' };
            var beast = p4BogBeast(st);
            if (!beast) return { text: '沼地里已经没有它的踪迹' };
            beast.location = loc.id;
            beast.engaged = false;
            beast.patrol = true;
            E.helpers.log(st, '你们把气味引到' + loc.name + '，鳄龟混种跟了过来。');
            return { text: '诱导成功' };
          }
        });
      }
      if (state.act.stage === 2 && loc.id === P4_BOG.start && p4BogBeast(state)) {
        list.push({
          label: '行动：在起始沼泽困住鳄龟混种（共同 3 线索）', cost: 1,
          can: function (st) {
            var beast = p4BogBeast(st);
            if (!beast || beast.location !== P4_BOG.start) return '它不在起始沼泽';
            return p4BogTotal(st) < 3 ? '线索不足 3' : null;
          },
          use: function (st) {
            if (!p4BogPay(st, 3)) return { text: '线索不够' };
            E.helpers.endGame(st, 'win', p4BogSc.winText);
            return { text: '巨兽被困住了' };
          }
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* Lost Peak · 失落之峰 (08596)                                      */
  /* ------------------------------------------------------------------ */
  var p4PeakSc = E.SCENARIOS.oa_08596;
  if (p4PeakSc) {
    var P4_PEAK = {
      chain: [
        'oa_08596_08600', 'oa_08596_08601', 'oa_08596_08602', 'oa_08596_08603',
        'oa_08596_08604', 'oa_08596_08605', 'oa_08596_08606', 'oa_08596_08607'
      ]
    };
    function p4PeakLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p4PeakHeight(id) {
      return P4_PEAK.chain.indexOf(id) + 1;
    }
    function p4PeakAllAt(state, locId) {
      return p4PeakLiving(state).length > 0 && p4PeakLiving(state).every(function (p) {
        return p.location === locId;
      });
    }
    p4PeakSc.fidelity = 'manual';
    p4PeakSc.how = '官方卡面手工化：8 个山脉高度地点；第一幕每次移动后丢失全部线索，在各处搜寻探险支援；第二幕恐怖降临，向上移动受冻；携带探险支援抵达山顶并完成登顶检定即胜利。';
    p4PeakSc.start = P4_PEAK.chain[0];
    p4PeakSc.startLabel = '从深厚积雪出发';
    p4PeakSc.startStage = 1;
    p4PeakSc.winOnFinalAct = false;
    p4PeakSc.boss = null;
    p4PeakSc.canResign = false;
    p4PeakSc.winText = '你们把最后一段绳索钉进山顶的黑色岩石，风暴在脚下裂开。';
    p4PeakSc.loseText = '雪崩把队伍从山腰抹掉，山峰重新归于寂静。';
    p4PeakSc.enemies = Object.assign(p4PeakSc.enemies || {}, {
      'oa_e_08596_08609': {
        key: 'oa_e_08596_08609', cardId: '08608', card: '08608', name: '星之恐怖',
        fight: 4, evade: 4, health: 3, healthPerInvestigator: true, damage: 2, horror: 2,
        hunter: true, massive: true, traits: '怪物. 古老者',
        text: '猎手。庞大。生命 +3/人。X 等于所在地点高度（至少 1）。强制—每轮结束时：把本地点所有调查员移到下方紧挨着的地点。'
      }
    });
    p4PeakSc.setup = [
      { op: 'log', text: '开局：全员在深厚积雪，按链条向上共 8 个高度地点；第一幕搜寻探险支援，第二幕星之恐怖在岩架生成。' }
    ];
    p4PeakSc.act[0] = Object.assign(p4PeakSc.act[0], {
      clues: 0, autoAdvance: false,
      text: '目标：取得探险支援，沿山脉向上移动，抵达山顶并完成登顶。',
      action: {
        label: '行动：控制本地点的探险支援', cost: 1,
        can: function (state, inv) { return inv && inv.p4PeakExpedition ? '你已经控制探险支援' : null; },
        use: function (state, inv) {
          inv.p4PeakExpedition = true;
          state.flags.p4PeakSupply = (Number(state.flags.p4PeakSupply) || 0) + 1;
          E.helpers.log(state, inv.name + ' 控制了本地点的探险支援。');
          return { text: '取得探险支援' };
        }
      }
    });
    p4PeakSc.act[1] = Object.assign(p4PeakSc.act[1], {
      clues: 0, autoAdvance: false,
      text: '目标：所有幸存者抵达山顶，或从山顶撤退。'
    });
    Object.keys(p4PeakSc.locations).forEach(function (id) {
      p4PeakSc.locations[id].inPlay = true;
      p4PeakSc.locations[id].revealed = true;
    });
    p4PeakSc.hooks = p4PeakSc.hooks || {};
    p4PeakSc.hooks.setup = function (state) {
      state.flags.p4PeakSupply = 0;
      state.flags.p4PeakAscent = {};
    };
    p4PeakSc.hooks.enterLocation = function (state, payload) {
      var inv = payload && payload.inv;
      var to = payload && payload.to;
      var from = payload && payload.from;
      if (!inv || !to || state.phase === 'ended') return;
      if (from && from !== to) {
        if (Number(inv.clues) > 0) {
          E.helpers.log(state, inv.name + '在雪坡上丢失了所有线索。');
          inv.clues = 0;
        }
        var h = p4PeakHeight(to);
        if (from && P4_PEAK.chain.indexOf(to) > P4_PEAK.chain.indexOf(from)) {
          if (to === 'oa_08596_08601') {
            E.helpers.runTestThen(state, 'agi', h, Math.random, { inv: inv }, (ok) => {
              if (!ok) {
                E.helpers.takeDamage(state, inv, 1, { direct: true });
                inv.p4PeakExpedition = false;
                E.helpers.log(state, '断崖上的冰面碎了，探险支援滑进深谷。');
              }
            });
          } else if (to === 'oa_08596_08602') {
            E.helpers.takeDamage(state, inv, 1, { direct: true });
          }
        }
        if (Number(state.agenda.stage) >= 2) {
          E.helpers.takeHorror(state, inv, 1, { direct: true });
        }
      }
    };
    p4PeakSc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2 || state.phase === 'ended') return;
      var spawn = E.helpers.spawnEnemy(state, 'oa_e_08596_08609', 'oa_08596_08604');
      if (spawn) {
        spawn.health = p4PeakHeight(spawn.location);
        spawn.maxHealth = spawn.health;
        E.helpers.log(state, '拘束型古老者在岩架上方醒来。');
      }
    };
    p4PeakSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1 && !inv.p4PeakExpedition) {
        list.push({
          label: '行动：搜寻探险支援（敏捷3）', cost: 1,
          can: function () { return null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'agi', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeDamage(st, iv, 1, { direct: true });
              return { text: '风雪里找不到能用的装备' };
            }
            iv.p4PeakExpedition = true;
            st.flags.p4PeakSupply = (Number(st.flags.p4PeakSupply) || 0) + 1;
            E.helpers.log(st, '你们整理出一套可用的登山装备。');
            return { text: '取得探险支援' };
          
});}
        });
      }
      if (state.act.stage === 1 && loc.id === P4_PEAK.chain[7]) {
        list.push({
          label: '行动：登顶（敏捷4）', cost: 1,
          can: function (st) {
            return inv.p4PeakExpedition ? null : '需要探险支援才能从最后一段岩壁上去';
          },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'agi', 4, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeDamage(st, iv, 2, { direct: true });
              return { text: '峰顶的横风把你吹了回来' };
            }
            E.helpers.endGame(st, 'win', p4PeakSc.winText);
            return { text: '登顶成功' };
          
});}
        });
      }
      return list;
    };
    p4PeakSc.locationAbilities = p4PeakSc.locationAbilities || {};
    p4PeakSc.locationAbilities[P4_PEAK.chain[7]] = {
      label: '行动：撤退，把探险支援加入胜利区并清空线索', cost: 1,
      use: function (state, inv) {
        if (!inv) return;
        if (inv.p4PeakExpedition) {
          state.victory = state.victory || [];
          state.victory.push({ cardId: 'expedition', name: '探险支援', count: 1 });
        }
        inv.clues = 0;
        inv.resigned = true;
        E.helpers.log(state, inv.name + ' 从山顶撤退，带着探险支援离开。');
        var alive = (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
        if (!alive.length) E.helpers.endGame(state, 'win', p4PeakSc.winText);
        return { text: '从山顶撤退' };
      }
    };
    p4PeakSc.hooks.agendaAdvanced = function (state, payload) {
      if (!payload || state.phase === 'ended') return;
      E.helpers.log(state, '恐怖降临：山脉上方更加寒冷，向上移动时受到 1 点恐惧。');
    };
    (p4PeakSc.encounters || []).forEach(function (e) {
      var cid = String((e && (e.cardId || e.id || e.key)) || '');
      if (cid.indexOf('08611') < 0) return;
      e.cardId = '08611';
      e.effect = 'p4PeakAvalanche';
      e.surgeIf = 'noMove';
    });
    E.registerEncounterEffect('p4PeakAvalanche', function (state, card, rng, inv) {
      if (!inv) return;
      var idx = P4_PEAK.chain.indexOf(inv.location);
      var height = idx + 1;
      if (height < 1 || height > 4) {
        E.helpers.log(state, '雪崩没有推动你，获得涌动。');
        if (E.helpers.drawEncounter) E.helpers.drawEncounter(state, inv);
        return;
      }
      var down = P4_PEAK.chain[idx - 1];
      E.helpers.moveInvestigator(state, inv, down);
      E.helpers.runTestThen(state, 'will', Math.max(1, p4PeakHeight(down)), rng, { inv: inv }, function (ok) {
        if (!ok) E.helpers.takeDamage(state, inv, 1, { direct: true });
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* The Grand Palace · 远古宫廷 (11612)                               */
  /* ------------------------------------------------------------------ */
  var p4RoySc = E.SCENARIOS.oa_11612;
  if (p4RoySc) {
    var P4_ROY = {
      start: 'oa_11612_11619', foyer2: 'oa_11612_11620', narrow: 'oa_11612_11621',
      lift: 'oa_11612_11622', glyph1: 'oa_11612_11628', glyph2: 'oa_11612_11629'
    };
    E.ENEMIES.p4RoyWingedGuard = {
      key: 'p4RoyWingedGuard', cardId: '11612', name: '有翼看守',
      fight: 3, evade: 3, health: 3, damage: 1, horror: 1,
      alert: true, traits: '异形. 看守', text: '警戒。从没有调查员的高处俯冲。'
    };
    function p4RoyLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p4RoyTotal(state) {
      return p4RoyLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p4RoyPay(state, need) {
      var left = Number(need) || 0;
      p4RoyLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function p4RoyAllAt(state, locId) {
      return p4RoyLiving(state).length > 0 && p4RoyLiving(state).every(function (p) {
        return p.location === locId;
      });
    }
    function p4RoyFlooded(locId) {
      var idx = P4_ROY.glyph1 ? Object.keys(p4RoySc.locations).indexOf(locId) : -1;
      return idx >= 5;
    }
    p4RoySc.fidelity = 'manual';
    p4RoySc.how = '官方卡面手工化：12 个拉莱耶宫廷地点；第一幕在前厅共同花 2 线索操作大升降机，开启后进入第二幕；第二幕从扭曲窄道撤退；第二、三幕档案馆被淹，大升降机移动触发敏捷检定。';
    p4RoySc.start = P4_ROY.start;
    p4RoySc.startLabel = '从西前厅进入';
    p4RoySc.startStage = 1;
    p4RoySc.winOnFinalAct = false;
    p4RoySc.boss = null;
    p4RoySc.canResign = false;
    p4RoySc.winText = '大升降机在身后坠落，你们从扭曲窄道爬出高塔，拉莱耶在脚下重新闭合。';
    p4RoySc.loseText = '海水漫过档案馆，宫廷的台阶永远沉入黑暗。';
    p4RoySc.act[0] = Object.assign(p4RoySc.act[0], {
      clues: 0, autoAdvance: false,
      text: '目标：在西/东前厅共同花费 2 个线索操作大升降机，将其开启。'
    });
    p4RoySc.act[1] = Object.assign(p4RoySc.act[1], {
      clues: 0, autoAdvance: false,
      text: '目标：所有幸存者抵达扭曲窄道，从高塔撤退。'
    });
    Object.keys(p4RoySc.locations).forEach(function (id) {
      p4RoySc.locations[id].inPlay = true;
      p4RoySc.locations[id].revealed = true;
    });
    p4RoySc.hooks = p4RoySc.hooks || {};
    p4RoySc.hooks.setup = function (state) {
      state.flags.p4RoyElevatorOpen = false;
      state.flags.p4RoyGlyphs = 0;
      state.flags.p4RoyFloodStage = 1;
    };
    p4RoySc.hooks.agendaAdvanced = function (state, payload) {
      if (!payload || state.phase === 'ended') return;
      state.flags.p4RoyFloodStage = payload.stage;
      if (payload.stage === 2) {
        var g = E.helpers.spawnEnemy(state, 'p4RoyWingedGuard', 'oa_11612_11626');
        if (g) E.helpers.log(state, '有翼看守从崇高步道的阴影里落下。');
        E.helpers.log(state, '海水开始漫进环形藏书室和荧光档案库。');
      }
      if (payload.stage === 3) {
        E.helpers.log(state, '地基震动，整座宫廷像电梯一样倾斜。');
      }
    };
    p4RoySc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended' || Number(state.flags.p4RoyFloodStage) < 2) return;
      p4RoyLiving(state).forEach(function (p) {
        if (p4RoyFlooded(p.location)) {
          E.helpers.takeDamage(state, p, 1, { direct: true });
          E.helpers.takeHorror(state, p, 1, { direct: true });
          E.helpers.log(state, p.name + '在灌满海水的档案库里挣扎。');
        }
      });
    };
    p4RoySc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1 && (loc.id === P4_ROY.start || loc.id === P4_ROY.foyer2)) {
        list.push({
          label: '行动：操作大升降机（共同 2 线索）', cost: 1,
          can: function (st) { return p4RoyTotal(st) < 2 ? '线索不足 2' : null; },
          use: function (st) {
            if (!p4RoyPay(st, 2)) return { text: '线索不够' };
            st.flags.p4RoyElevatorOpen = true;
            p4RoyLiving(st).forEach(function (p) {
              if (p.location === P4_ROY.start || p.location === P4_ROY.foyer2) {
                E.helpers.moveInvestigator(st, p, P4_ROY.lift, { via: 'elevator' });
              }
            });
            E.helpers.log(st, '大升降机发出低沉的转动声，栅门打开了。');
            E.helpers.advanceAct(st);
            if (Number(st.agenda.stage) >= 3) {
              const waitLift = p4RoyLiving(st).filter(function (p) { return p.location === P4_ROY.lift; });
              const nextLift = function () {
                const p = waitLift.shift();
                if (!p) return;
                E.helpers.runTestThen(st, 'agi', 2, Math.random, { inv: p }, function (ok) {
                  if (!ok) E.helpers.takeDamage(st, p, 1, { direct: true });
                  nextLift();
                });
              };
              nextLift();
            }
            return { text: '升降机开启' };
          }
        });
      }
      if (state.act.stage === 2 && loc.id === P4_ROY.narrow) {
        list.push({
          label: '行动：从扭曲窄道撤退', cost: 1,
          can: function (st) { return p4RoyAllAt(st, P4_ROY.narrow) ? null : '所有幸存者都要到扭曲窄道'; },
          use: function (st) {
            E.helpers.endGame(st, 'win', p4RoySc.winText);
            return { text: '你们逃出了高塔' };
          }
        });
      }
      if (loc.id === P4_ROY.glyph1 || loc.id === P4_ROY.glyph2) {
        list.push({
          label: '行动：翻译字符（智力3）', cost: 1,
          can: function () { return null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '字符在你眼前游动' };
            }
            st.flags.p4RoyGlyphs = (Number(st.flags.p4RoyGlyphs) || 0) + 1;
            E.helpers.gainClues(st, iv, 1);
            E.helpers.log(st, '你翻译了一个字符（' + st.flags.p4RoyGlyphs + ' 个）。');
            return { text: '字符被翻译' };
          
});}
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* Mirage · 致命幻景 (08549)                                         */
  /* ------------------------------------------------------------------ */
  var p4MiraSc = E.SCENARIOS.oa_08549;
  if (p4MiraSc) {
    var P4_MIRA = {
      prison: 'oa_08549_08556',
      memories: [
        'oa_08549_08557', 'oa_08549_08558', 'oa_08549_08559', 'oa_08549_08560',
        'oa_08549_08561', 'oa_08549_08562', 'oa_08549_08563', 'oa_08549_08564',
        'oa_08549_08565', 'oa_08549_08566', 'oa_08549_08567', 'oa_08549_08568',
        'oa_08549_08569', 'oa_08549_08570', 'oa_08549_08571', 'oa_08549_08572',
        'oa_08549_08573', 'oa_08549_08574'
      ],
      goals: {
        'oa_08549_08557': { title: '大本营', act: '整理行装', skill: 'will', diff: 2, extra: 0 },
        'oa_08549_08558': { title: '菲奥多西亚号甲板', act: '顶住海风', skill: 'agi', diff: 3, extra: 0 },
        'oa_08549_08559': { title: '大学礼堂', act: '找回演讲声', skill: 'will', diff: 3, extra: 0 },
        'oa_08549_08560': { title: '树篱迷宫', act: '走出迷径', skill: 'agi', diff: 3, extra: 0 },
        'oa_08549_08561': { title: '荒废车站', act: '等一班车', skill: 'will', diff: 2, extra: 0 },
        'oa_08549_08562': { title: '沿海水域', act: '潜过暗流', skill: 'agi', diff: 3, extra: 0 },
        'oa_08549_08563': { title: '古老者厅室', act: '读完碑文', skill: 'int', diff: 4, extra: 1 },
        'oa_08549_08564': { title: '河景剧院', act: '认出演员', skill: 'will', diff: 3, extra: 0 },
        'oa_08549_08565': { title: '耸立岩石', act: '攀上岩顶', skill: 'agi', diff: 4, extra: 0 },
        'oa_08549_08566': { title: '飞机场', act: '修好螺旋桨', skill: 'int', diff: 3, extra: 0 },
        'oa_08549_08567': { title: '阿拉斯加荒野', act: '找到篝火', skill: 'will', diff: 3, extra: 0 },
        'oa_08549_08568': { title: '凌乱宿舍', act: '收拾旧物', skill: 'int', diff: 2, extra: 0 },
        'oa_08549_08569': { title: '戴尔的教室', act: '解开算式', skill: 'int', diff: 3, extra: 0 },
        'oa_08549_08570': { title: '医务室', act: '缝合记忆', skill: 'will', diff: 3, extra: 1 },
        'oa_08549_08571': { title: '肯斯勒博士的办公室', act: '翻开档案', skill: 'int', diff: 4, extra: 0 },
        'oa_08549_08572': { title: '摩艾石像', act: '直面石像', skill: 'will', diff: 4, extra: 0 },
        'oa_08549_08573': { title: '奥斯曼前线', act: '越过战壕', skill: 'agi', diff: 3, extra: 1 },
        'oa_08549_08574': { title: '黑色岩石', act: '熄灭余烬', skill: 'will', diff: 3, extra: 0 }
      }
    };
    E.ENEMIES.p4MemoryShade = {
      key: 'p4MemoryShade', cardId: '08549', name: '记忆阴影',
      fight: 3, evade: 3, health: 4, damage: 1, horror: 1,
      hunter: true, traits: '虚灵. 记忆', text: '猎手。被击败时化为一段可面对的记忆。'
    };
    function p4MiraLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p4MiraTotal(state) {
      return p4MiraLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p4MiraPay(state, need) {
      var left = Number(need) || 0;
      p4MiraLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function p4MiraClear(state) {
      return state.flags.p4MiraClear || (state.flags.p4MiraClear = {});
    }
    function p4MiraResolve(state) {
      return Number(state.flags.p4MiraResolve) || 0;
    }
    function p4MiraNeed(state) {
      return state.act.stage === 1 ? 3 : (state.act.stage === 2 ? 5 : 7);
    }
    p4MiraSc.fidelity = 'manual';
    p4MiraSc.how = '官方卡面手工化：19 个幻景地点；每处可共同花费 1/人线索并检定意志破除幻景，获得 1 点决心；在记忆囚笼按 3/5/7 点决心逐幕直面内心恶魔；第二、三幕生成记忆阴影。';
    p4MiraSc.start = P4_MIRA.prison;
    p4MiraSc.startLabel = '在记忆囚笼醒来';
    p4MiraSc.startStage = 1;
    p4MiraSc.winOnFinalAct = false;
    p4MiraSc.boss = null;
    p4MiraSc.canResign = false;
    p4MiraSc.winText = '你终于看清记忆囚笼的栅栏只是旧日的影子，推开门，幻景在身后碎成光。';
    p4MiraSc.loseText = '幻景一层层叠回来，你再也分不清哪一段记忆是真的。';
    p4MiraSc.act[0] = Object.assign(p4MiraSc.act[0], {
      clues: 0, autoAdvance: false,
      text: '目标：破除 3 处幻景，在记忆囚笼直面内心恶魔。'
    });
    p4MiraSc.act[1] = Object.assign(p4MiraSc.act[1], {
      clues: 0, autoAdvance: false,
      text: '目标：将决心积累到 5 点，再次面对更深的记忆。'
    });
    p4MiraSc.act[2] = Object.assign(p4MiraSc.act[2], {
      clues: 0, autoAdvance: false,
      text: '目标：将决心积累到 7 点，彻底走出记忆囚笼。'
    });
    Object.keys(p4MiraSc.locations).forEach(function (id) {
      p4MiraSc.locations[id].inPlay = true;
      p4MiraSc.locations[id].revealed = true;
    });
    p4MiraSc.hooks = p4MiraSc.hooks || {};
    p4MiraSc.hooks.setup = function (state) {
      state.flags.p4MiraClear = {};
      state.flags.p4MiraResolve = 0;
      state.flags.p4MiraSpawned = {};
    };
    p4MiraSc.hooks.agendaAdvanced = function (state, payload) {
      if (!payload || state.phase === 'ended') return;
      var spots = payload.stage === 2 ? ['oa_08549_08558', 'oa_08549_08566'] : ['oa_08549_08574'];
      spots.forEach(function (id) {
        if (state.flags.p4MiraSpawned[id]) return;
        var e = E.helpers.spawnEnemy(state, 'p4MemoryShade', id);
        if (e) {
          state.flags.p4MiraSpawned[id] = true;
          E.helpers.log(state, '一段没有脸的记忆在' + state.locations[id].name + '里站了起来。');
        }
      });
    };
    p4MiraSc.hooks.enemyDefeated = function (state, payload) {
      var e = payload && payload.enemy;
      if (e && e.key === 'p4MemoryShade' && state.phase !== 'ended') {
        state.flags.p4MiraResolve = p4MiraResolve(state) + 1;
        E.helpers.log(state, '记忆阴影散去，决心增加到 ' + state.flags.p4MiraResolve + '。');
      }
    };
    p4MiraSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      var goal = P4_MIRA.goals[loc.id];
      if (goal && loc.id !== P4_MIRA.prison && !p4MiraClear(state)[loc.id]) {
        var need = 1 + p4MiraLiving(state).length + (Number(goal.extra) || 0);
        var skillName = goal.skill === 'int' ? '智力' : (goal.skill === 'agi' ? '敏捷' : '意志');
        list.push({
          label: '行动：破除幻景·' + goal.title + '·' + goal.act + '（共同 ' + need + ' 线索，' + skillName + goal.diff + '）', cost: 1,
          can: function (st) { return p4MiraTotal(st) < need ? '线索不足 ' + need : null; },
          use: function (st, iv) {
            if (!p4MiraPay(st, need)) return { text: '线索不够' };
            E.helpers.runTestThen(st, goal.skill, goal.diff, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: goal.title + '的幻景重新合拢' };
            }
            p4MiraClear(st)[loc.id] = true;
            st.flags.p4MiraResolve = p4MiraResolve(st) + 1;
            E.helpers.log(st, '你在' + goal.title + '完成了“' + goal.act + '”，决心增加到 ' + st.flags.p4MiraResolve + '。');
            return { text: '幻景破除' };
          
});}
        });
      }
      if (loc.id === P4_MIRA.prison) {
        var req = p4MiraNeed(state);
        list.push({
          label: '行动：直面内心恶魔（意志4，需要 ' + req + ' 决心）', cost: 1,
          can: function (st) {
            return p4MiraResolve(st) < p4MiraNeed(st) ? '决心不足 ' + p4MiraNeed(st) : null;
          },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'will', 4, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 2, { direct: true });
              return { text: '你还没准备好面对它' };
            }
            if (st.act.stage < 3) {
              E.helpers.log(st, '记忆的栅栏退后一层，前路更深了。');
              E.helpers.advanceAct(st);
              return { text: '进入更深的记忆' };
            }
            E.helpers.endGame(st, 'win', p4MiraSc.winText);
            return { text: '走出记忆囚笼' };
          
});}
        });
      }
      return list;
    };
  }



  /* ------------------------------------------------------------------ */
  /* The Blood-Red River · 血河 (13001)                                 */
  /* ------------------------------------------------------------------ */
  var p5BloodSc = E.SCENARIOS.oa_13001;
  if (p5BloodSc) {
    var P5_BLOOD = {
      start: 'oa_13001_13008',
      pairs: [
        ['oa_13001_13008', 'oa_13001_13009'],
        ['oa_13001_13010', 'oa_13001_13011'],
        ['oa_13001_13012', 'oa_13001_13013'],
        ['oa_13001_13014', 'oa_13001_13015'],
        ['oa_13001_13016', 'oa_13001_13017'],
        ['oa_13001_13018', 'oa_13001_13019'],
        ['oa_13001_13020', 'oa_13001_13021'],
        ['oa_13001_13022', 'oa_13001_13023']
      ],
      lairs: ['oa_13001_13018', 'oa_13001_13020', 'oa_13001_13022']
    };
    E.ENEMIES.p5BloodJulia = {
      key: 'p5BloodJulia', cardId: '13001', name: '朱莉娅·斯特恩',
      fight: 3, evade: 3, health: 6, damage: 2, horror: 2,
      hunter: false, aloof: true, traits: '人类. 女巫', text: '潜行。巡逻（最近的平民）。捕食者。被击败或被困住时离开游戏。'
    };
    function p5BloodLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p5BloodTotal(state) {
      return p5BloodLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p5BloodPay(state, need) {
      var left = Number(need) || 0;
      p5BloodLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function p5BloodJulia(state) {
      return (state.enemies || []).filter(function (e) {
        return e.key === 'p5BloodJulia' && e.health > 0;
      })[0];
    }
    function p5BloodSetSide(state, day) {
      P5_BLOOD.pairs.forEach(function (pair) {
        var active = day ? pair[0] : pair[1];
        var hidden = day ? pair[1] : pair[0];
        if (state.locations[active]) {
          state.locations[active].inPlay = true;
          state.locations[active].revealed = true;
        }
        if (state.locations[hidden]) state.locations[hidden].inPlay = false;
      });
      p5BloodLiving(state).forEach(function (p) {
        if (state.locations[p.location] && !state.locations[p.location].inPlay) {
          var pair = P5_BLOOD.pairs.filter(function (x) { return x[0] === p.location || x[1] === p.location; })[0];
          if (pair) {
            var to = day ? pair[0] : pair[1];
            p.location = to;
            E.helpers.log(state, '昼夜交替，' + p.name + '沿同一条街走到' + state.locations[to].name + '。');
          }
        }
      });
      state.flags.p5BloodDay = !!day;
    }
    function p5BloodAdvance(state) {
      if (state.act.stage === 1) E.helpers.advanceAct(state);
    }
    function p5BloodSpawn(state, locId) {
      var e = E.helpers.spawnEnemy(state, 'p5BloodJulia', locId);
      if (e) {
        e.health = 6 + 2 * Math.max(1, p5BloodLiving(state).length);
        e.maxHealth = e.health;
        e.boss = true;
        e.hunter = true;
        e.aloof = true;
        e.p5BloodJulia = true;
        state.flags.p5BloodFound = true;
        E.helpers.log(state, '朱莉娅·斯特恩从' + state.locations[locId].name + '的阴影里走出来。');
      }
      return e;
    }
    p5BloodSc.fidelity = 'manual';
    p5BloodSc.how = '官方卡面手工化：16 个黎明/黄昏双面阿卡姆地点，按议程昼夜交替；第一幕在巢穴地点搜寻朱莉娅；第二幕在她的地点布置三处诱饵将其逼出，或直接击败她。';
    p5BloodSc.start = P5_BLOOD.start;
    p5BloodSc.startLabel = '从水街的黎明面进入';
    p5BloodSc.startStage = 1;
    p5BloodSc.winOnFinalAct = false;
    p5BloodSc.boss = null;
    p5BloodSc.canResign = false;
    p5BloodSc.winText = '朱莉娅被逼到河岸尽头，血河上的雾散了，阿卡姆的街道重新安静下来。';
    p5BloodSc.loseText = '你们在黎明与黄昏之间跟丢了朱莉娅，血河吞没了最后一条线索。';
    p5BloodSc.act[0] = Object.assign(p5BloodSc.act[0], {
      clues: 0, autoAdvance: false,
      text: '目标：在巢穴地点搜寻朱莉娅·斯特恩，找到她的藏身处。'
    });
    p5BloodSc.act[1] = Object.assign(p5BloodSc.act[1], {
      clues: 0, autoAdvance: false,
      text: '目标：在朱莉娅所在地点布置三处诱饵，把她逼出来，或直接击败她。'
    });
    Object.keys(p5BloodSc.locations).forEach(function (id) {
      p5BloodSc.locations[id].inPlay = true;
      p5BloodSc.locations[id].revealed = true;
    });
    p5BloodSc.hooks = p5BloodSc.hooks || {};
    p5BloodSc.hooks.setup = function (state) {
      state.flags.p5BloodBait = 0;
      state.flags.p5BloodFound = false;
      p5BloodSetSide(state, true);
    };
    p5BloodSc.hooks.agendaAdvanced = function (state, payload) {
      if (!payload || state.phase === 'ended') return;
      var day = (Number(payload.stage) || 1) % 2 === 1;
      p5BloodSetSide(state, day);
      var julia = p5BloodJulia(state);
      if (julia && state.locations[julia.location] && !state.locations[julia.location].inPlay) {
        var pair = P5_BLOOD.pairs.filter(function (x) { return x[0] === julia.location || x[1] === julia.location; })[0];
        julia.location = pair ? (day ? pair[0] : pair[1]) : P5_BLOOD.lairs[0];
      }
      E.helpers.log(state, day ? '天亮了，阿卡姆换回黎明面。' : '夜幕落下，阿卡姆换回黄昏面。');
    };
    p5BloodSc.hooks.enemyDefeated = function (state, payload) {
      var e = payload && payload.enemy;
      if (e && e.key === 'p5BloodJulia' && state.phase !== 'ended') {
        E.helpers.endGame(state, 'win', p5BloodSc.winText);
      }
    };
    p5BloodSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1 && P5_BLOOD.lairs.indexOf(loc.id) >= 0 && !state.flags.p5BloodFound) {
        list.push({
          label: '行动：搜寻朱莉娅（共同 2 线索，智力3）', cost: 1,
          can: function (st) { return p5BloodTotal(st) < 2 ? '线索不足 2' : null; },
          use: function (st, iv) {
            if (!p5BloodPay(st, 2)) return { text: '线索不够' };
            E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '这里只有被血浸透的旧家具' };
            }
            p5BloodSpawn(st, loc.id);
            p5BloodAdvance(st);
            return { text: '找到朱莉娅' };
          
});}
        });
      }
      var julia = p5BloodJulia(state);
      if (state.act.stage === 2 && julia && julia.location === loc.id) {
        var need = 1 + p5BloodLiving(state).length;
        list.push({
          label: '行动：布置诱饵（共同 ' + need + ' 线索）', cost: 1,
          can: function (st) {
            if (p5BloodTotal(st) < need) return '线索不足 ' + need;
            return null;
          },
          use: function (st) {
            if (!p5BloodPay(st, need)) return { text: '线索不够' };
            st.flags.p5BloodBait = (Number(st.flags.p5BloodBait) || 0) + 1;
            E.helpers.log(st, '诱饵布下，朱莉娅被逼得更近（' + st.flags.p5BloodBait + '/3）。');
            if (st.flags.p5BloodBait >= 3) {
              E.helpers.damageEnemy(st, julia, 99);
              return { text: '朱莉娅被逼出藏身处' };
            }
            return { text: '布下一处诱饵' };
          }
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* City of the Ancients · 古老者之城 (08621)                           */
  /* ------------------------------------------------------------------ */
  var p5OldSc = E.SCENARIOS.oa_08621;
  if (p5OldSc) {
    var P5_OLD = {
      start: 'oa_08621_08630', temple: 'oa_08621_08640',
      keySpots: {
        'oa_08621_08631': 'elder', 'oa_08621_08633': 'elder',
        'oa_08621_08635': 'tablet', 'oa_08621_08637': 'tablet',
        'oa_08621_08639': 'cultist', 'oa_08621_08640': 'cultist'
      }
    };
    function p5OldLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p5OldTotal(state) {
      return p5OldLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p5OldPayClues(state, need) {
      var left = Number(need) || 0;
      p5OldLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function p5OldKeys(state) {
      return state.flags.p5OldKeys || (state.flags.p5OldKeys = { elder: 0, tablet: 0, cultist: 0 });
    }
    function p5OldKeyCount(state, type) {
      return Number(p5OldKeys(state)[type]) || 0;
    }
    function p5OldPayKey(state, type, n) {
      var keys = p5OldKeys(state);
      if ((Number(keys[type]) || 0) < n) return false;
      keys[type] -= n;
      return true;
    }
    function p5OldAllAt(state, locId) {
      return p5OldLiving(state).length > 0 && p5OldLiving(state).every(function (p) { return p.location === locId; });
    }
    function p5OldVariant(state) {
      return String((state.act && state.act.cardId) || '');
    }
    function p5OldTryAdvance(state) {
      if (state.act.stage !== 1) return;
      var v = p5OldVariant(state);
      var needHistory = v === '08625' || v === '08624' || !v;
      var needShugs = v === '08626' || v === '08624' || !v;
      var needHidden = v === '08625' || v === '08626';
      if ((!needHistory || state.flags.p5OldHistory)
        && (!needShugs || state.flags.p5OldShugs)
        && (!needHidden || state.flags.p5OldHidden)) {
        E.helpers.advanceAct(state);
      }
    }
    p5OldSc.fidelity = 'manual';
    p5OldSc.how = '官方卡面手工化：11 个古老者城市地点；在六处地点找到古老者/石板/教徒钥匙，在古老者之庙花费两枚古老者钥匙研究历史、两枚石板钥匙研究修格斯起源；第二幕回到隐秘隧道并清空线索撤离。';
    p5OldSc.start = P5_OLD.start;
    p5OldSc.startLabel = '从隐秘隧道进入';
    p5OldSc.startStage = 1;
    p5OldSc.winOnFinalAct = false;
    p5OldSc.bossResolveOnDefeat = true;
    p5OldSc.canResign = false;
    p5OldSc.winText = '你们带着古老者的历史与修格斯的秘密穿过隐秘隧道，城市在身后重新沉入地底。';
    p5OldSc.loseText = '古老者之庙的穹顶闭合，你们被永远留在了这座城。';
    p5OldSc.act[0] = Object.assign(p5OldSc.act[0], {
      clues: 0, autoAdvance: false,
      text: '目标：收集钥匙，在古老者之庙研究古老者历史与修格斯起源。'
    });
    p5OldSc.act[1] = Object.assign(p5OldSc.act[1], {
      clues: 0, autoAdvance: false,
      text: '目标：所有幸存者回到隐秘隧道，并清空该地点的线索。'
    });
    Object.keys(p5OldSc.locations).forEach(function (id) {
      p5OldSc.locations[id].inPlay = true;
      p5OldSc.locations[id].revealed = true;
    });
    p5OldSc.hooks = p5OldSc.hooks || {};
    p5OldSc.hooks.setup = function (state) {
      state.flags.p5OldKeys = { elder: 0, tablet: 0, cultist: 0 };
      state.flags.p5OldFound = {};
      state.flags.p5OldHistory = false;
      state.flags.p5OldShugs = false;
      state.flags.p5OldHidden = false;
      state.flags.p5OldTakkeliWeaknesses = [];
    };
    function p5OldIsElder(e) {
      var t = ((Array.isArray(e.traits) ? e.traits.join(' ') : (e.traits || '')) + ' ' + (e.name || ''));
      return /古老者|Elder Thing/i.test(t);
    }
    function p5OldIsShoggoth(e) {
      var t = ((Array.isArray(e.traits) ? e.traits.join(' ') : (e.traits || '')) + ' ' + (e.name || ''));
      return /修格斯|Shoggoth/i.test(t);
    }
    function p5OldCrushElders(state, enemy) {
      if (state.phase === 'ended' || !enemy || !enemy.location) return;
      if (p5OldVariant(state) !== '08629' || state.act.stage !== 2) return;
      if (!(p5OldIsShoggoth(enemy) || enemy.elite || enemy.boss)) return;
      var locId = enemy.location;
      (E.helpers.enemiesAt(state, locId) || []).slice().forEach(function (e) {
        if (p5OldIsElder(e)) {
          E.helpers.damageEnemy(state, e, Math.max(1, Number(e.health) || 1));
          E.helpers.log(state, '修格斯或精英敌人进入，' + (e.name || '古老者') + ' 被击败。');
        }
      });
    }
    p5OldSc.hooks.enemySpawned = function (state, payload) {
      p5OldCrushElders(state, payload && payload.enemy);
    };
    p5OldSc.hooks.enemyMoved = function (state, payload) {
      p5OldCrushElders(state, payload && payload.enemy);
    };
    p5OldSc.hooks.agendaAdvanced = function (state, payload) {
      if (!payload || state.phase === 'ended' || payload.stage !== 2) return;
      var e = E.helpers.spawnEnemy(state, 'oa_e_08621_08643', 'oa_08621_08640');
      if (e) {
        e.health = 5 + p5OldLiving(state).length;
        e.maxHealth = e.health;
        e.hunter = true;
        E.helpers.log(state, '复苏的古老者在庙中醒来。');
      }
    };
    p5OldSc.hooks.enemyDefeated = function (state, payload) {
      var e = payload && payload.enemy;
      if (e && e.boss && state.phase !== 'ended') {
        E.helpers.log(state, '星之恐怖倒下了，但城市仍在崩塌，必须立刻撤离。');
      }
    };
    p5OldSc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended' || state.act.stage !== 2) return;
      if (p5OldAllAt(state, P5_OLD.start) && Number(state.locations[P5_OLD.start].clues) <= 0) {
        E.helpers.endGame(state, 'win', p5OldSc.winText);
      }
    };
    p5OldSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      var type = P5_OLD.keySpots[loc.id];
      if (type && !(state.flags.p5OldFound && state.flags.p5OldFound[loc.id])) {
        var names = { elder: '古老者', tablet: '石板', cultist: '教徒' };
        list.push({
          label: '行动：搜寻' + names[type] + '钥匙（智力3）', cost: 1,
          can: function () { return null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '钥匙被压在这座城的砖石下' };
            }
            st.flags.p5OldFound[loc.id] = true;
            p5OldKeys(st)[type] = (Number(p5OldKeys(st)[type]) || 0) + 1;
            E.helpers.log(st, '取得一把' + names[type] + '钥匙。');
            return { text: '取得钥匙' };
          
});}
        });
      }
      if (loc.id === P5_OLD.temple && state.act.stage === 1) {
        var variant = p5OldVariant(state);
        if (variant !== '08626') {
          list.push({
            label: '行动：研究古老者历史（2 枚古老者钥匙）', cost: 1,
            can: function (st) {
              if (p5OldKeyCount(st, 'elder') < 2) return '需要 2 枚古老者钥匙';
              return null;
            },
            use: function (st) {
              if (!p5OldPayKey(st, 'elder', 2)) return { text: '钥匙不够' };
              st.flags.p5OldHistory = true;
              E.helpers.log(st, '你读懂了古老者留下的星图。');
              p5OldTryAdvance(st);
              return { text: '历史被解读' };
            }
          });
        }
        if (variant !== '08625') {
          list.push({
            label: '行动：研究修格斯起源（2 枚石板钥匙）', cost: 1,
            can: function (st) {
              if (p5OldKeyCount(st, 'tablet') < 2) return '需要 2 枚石板钥匙';
              return null;
            },
            use: function (st) {
              if (!p5OldPayKey(st, 'tablet', 2)) return { text: '钥匙不够' };
              st.flags.p5OldShugs = true;
              E.helpers.log(st, '石板拼出了修格斯被制造出来的那一天。');
              p5OldTryAdvance(st);
              return { text: '起源被解读' };
            }
          });
        }
        if (variant === '08625' || variant === '08626') {
          list.push({
            label: '行动：发现隐藏的力量（2 枚教徒钥匙）', cost: 1,
            can: function (st) {
              if (p5OldKeyCount(st, 'cultist') < 2) return '需要 2 枚教徒钥匙';
              return null;
            },
            use: function (st) {
              if (!p5OldPayKey(st, 'cultist', 2)) return { text: '钥匙不够' };
              st.flags.p5OldHidden = true;
              E.helpers.log(st, '教徒留下的符号指向了城市深处隐藏的力量。');
              p5OldTryAdvance(st);
              return { text: '发现隐藏力量' };
            }
          });
        }
      }
      if (loc.id === P5_OLD.start && state.act.stage === 2) {
        var lateVariant = p5OldVariant(state);
        if (lateVariant === '08628') {
          list.push({
            label: '行动：将忒咳哩-哩弱点混入其牌库（2 枚石板钥匙）', cost: 1,
            can: function (st) {
              if (p5OldKeyCount(st, 'tablet') < 2) return '需要 2 枚石板钥匙';
              return null;
            },
            use: function (st) {
              if (!p5OldPayKey(st, 'tablet', 2)) return { text: '钥匙不够' };
              (st.players || []).forEach(function (p) {
                var moved = [];
                p.deck = (p.deck || []).filter(function (id) {
                  var c = (E.CARDS && E.CARDS[id]) || {};
                  if (c.type === 'weakness' || /weakness/.test(String(c.subtype || ''))) {
                    moved.push(id);
                    return false;
                  }
                  return true;
                });
                st.flags.p5OldTakkeliWeaknesses = (st.flags.p5OldTakkeliWeaknesses || []).concat(moved);
              });
              E.helpers.log(st, '所有忒咳哩-哩弱点被混入忒咳哩-哩牌库。');
              return { text: '弱点已移入忒咳哩-哩牌库' };
            }
          });
        }
        if (lateVariant === '08629') {
          list.push({
            label: '行动：从混乱袋移除所有古老者标记（2 枚古老者钥匙）', cost: 1,
            can: function (st) {
              if (p5OldKeyCount(st, 'elder') < 2) return '需要 2 枚古老者钥匙';
              return null;
            },
            use: function (st) {
              if (!p5OldPayKey(st, 'elder', 2)) return { text: '钥匙不够' };
              st.chaos = (st.chaos || []).filter(function (x) { return x !== 'elder_thing' && x !== 'elder'; });
              E.helpers.log(st, '混乱袋中的古老者标记被移除。');
              return { text: '古老者标记已移除' };
            }
          });
        }
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* The Dagon Lair · 达贡巢穴 (07274)                                  */
  /* ------------------------------------------------------------------ */
  var p5LairSc = E.SCENARIOS.oa_07274;
  if (p5LairSc) {
    var P5_LAIR = {
      start: 'oa_07274_07283', entrance: 'oa_07274_07283',
      abyssDoor: 'oa_07274_07290', nest: 'oa_07274_07291',
      keySpots: {
        'oa_07274_07284': 'blue', 'oa_07274_07285': 'red',
        'oa_07274_07287': 'white', 'oa_07274_07289': 'yellow'
      },
      barriers: ['oa_07274_07285|oa_07274_07286', 'oa_07274_07288|oa_07274_07289', 'oa_07274_07289|oa_07274_07290']
    };
    function p5LairLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p5LairTotal(state) {
      return p5LairLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p5LairPayClues(state, need) {
      var left = Number(need) || 0;
      p5LairLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function p5LairKeys(state) {
      return state.flags.p5LairKeys || (state.flags.p5LairKeys = { blue: false, red: false, white: false, yellow: false });
    }
    function p5LairKeyCount(state) {
      var k = p5LairKeys(state);
      return (k.blue ? 1 : 0) + (k.red ? 1 : 0) + (k.white ? 1 : 0) + (k.yellow ? 1 : 0);
    }
    function p5LairTakeKey(state, color) {
      var k = p5LairKeys(state);
      if (!k[color]) return false;
      k[color] = false;
      return true;
    }
    function p5LairEdge(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
    function p5LairBars(state) {
      return state.flags.p5LairBars || (state.flags.p5LairBars = []);
    }
    function p5LairBarAt(state, locId) {
      var bars = p5LairBars(state);
      for (var i = 0; i < bars.length; i++) {
        var parts = String(bars[i]).split('|');
        if (parts[0] === locId || parts[1] === locId) return bars[i];
      }
      return null;
    }
    function p5LairAllAt(state, locId) {
      return p5LairLiving(state).length > 0 && p5LairLiving(state).every(function (p) { return p.location === locId; });
    }
    function p5LairRitual(state) {
      return Number(state.flags.p5LairRitual) || 0;
    }
    p5LairSc.fidelity = 'manual';
    p5LairSc.how = '官方卡面手工化：9 个一楼/二楼/三楼/洞穴地点；四色钥匙散落在厅堂中，用钥匙清除屏障；第一幕解锁入口，第二幕解锁深渊门扉，第三幕在达贡巢穴破坏仪式。';
    p5LairSc.start = P5_LAIR.start;
    p5LairSc.startLabel = '从宏伟入口进入';
    p5LairSc.startStage = 1;
    p5LairSc.winOnFinalAct = false;
    p5LairSc.canResign = false;
    p5LairSc.winText = '仪式的最后一道波纹散去，达贡重新沉入深渊，你们从巢穴里退了出来。';
    p5LairSc.loseText = '达贡的梦压垮了你们，巢穴的门再也没打开。';
    p5LairSc.act[0] = Object.assign(p5LairSc.act[0], {
      clues: 0, autoAdvance: false,
      text: '目标：取得蓝钥匙，所有幸存者在宏伟入口解锁洞穴入口。'
    });
    p5LairSc.act[1] = Object.assign(p5LairSc.act[1], {
      clues: 0, autoAdvance: false,
      text: '目标：取得红钥匙，在深渊门扉解锁通往巢穴的路。'
    });
    p5LairSc.act[2] = Object.assign(p5LairSc.act[2], {
      clues: 0, autoAdvance: false,
      text: '目标：在达贡巢穴放置 3/人线索，破坏唤醒达贡的仪式。'
    });
    Object.keys(p5LairSc.locations).forEach(function (id) {
      p5LairSc.locations[id].inPlay = true;
      p5LairSc.locations[id].revealed = true;
    });
    p5LairSc.hooks = p5LairSc.hooks || {};
    p5LairSc.hooks.setup = function (state) {
      state.flags.p5LairKeys = { blue: false, red: false, white: false, yellow: false };
      state.flags.p5LairFound = {};
      state.flags.p5LairBars = P5_LAIR.barriers.map(function (e) { return p5LairEdge(e.split('|')[0], e.split('|')[1]); });
      state.flags.p5LairRitual = 0;
    };
    p5LairSc.hooks.moveAllowed = function (state, inv, from, to) {
      var fromId = from && from.id ? from.id : from;
      var toId = to && to.id ? to.id : to;
      if (p5LairBars(state).indexOf(p5LairEdge(fromId, toId)) >= 0) {
        E.helpers.log(state, '一扇由四色钥匙封住的屏障挡住了去路。');
        return false;
      }
    };
    p5LairSc.hooks.agendaAdvanced = function (state, payload) {
      if (!payload || state.phase === 'ended' || payload.stage !== 2) return;
      var e = E.helpers.spawnEnemy(state, 'oa_e_07274_07293', 'oa_07274_07287');
      if (e) {
        e.health = 4 + p5LairLiving(state).length;
        e.maxHealth = e.health;
        e.hunter = true;
        E.helpers.log(state, '达贡宣教士在笃忠厅堂开始了新的布道。');
      }
    };
    p5LairSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      var color = P5_LAIR.keySpots[loc.id];
      if (color && !(state.flags.p5LairFound && state.flags.p5LairFound[loc.id])) {
        var cn = { blue: '蓝', red: '红', white: '白', yellow: '黄' };
        list.push({
          label: '行动：取得' + cn[color] + '钥匙（智力3）', cost: 1,
          can: function () { return null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '钥匙在祭坛的阴影里' };
            }
            st.flags.p5LairFound[loc.id] = true;
            p5LairKeys(st)[color] = true;
            E.helpers.log(st, '取得' + cn[color] + '钥匙。');
            return { text: '取得钥匙' };
          
});}
        });
      }
      var bar = p5LairBarAt(state, loc.id);
      if (bar) {
        list.push({
          label: '行动：清除屏障（消耗 1 把任意钥匙）', cost: 1,
          can: function (st) { return p5LairKeyCount(st) < 1 ? '没有钥匙' : null; },
          use: function (st) {
            var colors = ['blue', 'red', 'white', 'yellow'];
            for (var i = 0; i < colors.length; i++) {
              if (p5LairTakeKey(st, colors[i])) {
                var bars = p5LairBars(st);
                bars.splice(bars.indexOf(bar), 1);
                E.helpers.log(st, '钥匙嵌进屏障，石墙向两侧退开。');
                return { text: '屏障清除' };
              }
            }
            return { text: '没有钥匙' };
          }
        });
      }
      if (state.act.stage === 1 && loc.id === P5_LAIR.entrance) {
        list.push({
          label: '行动：解锁洞穴入口（3 线索 + 蓝钥匙）', cost: 1,
          can: function (st) {
            if (!p5LairAllAt(st, P5_LAIR.entrance)) return '所有幸存者都要在宏伟入口';
            if (p5LairTotal(st) < 3) return '线索不足 3';
            if (!p5LairKeys(st).blue) return '需要蓝钥匙';
            return null;
          },
          use: function (st) {
            if (!p5LairPayClues(st, 3) || !p5LairTakeKey(st, 'blue')) return { text: '条件不足' };
            E.helpers.log(st, '蓝钥匙转动，宏伟入口后的石阶向下展开。');
            E.helpers.advanceAct(st);
            return { text: '入口解锁' };
          }
        });
      }
      if (state.act.stage === 2 && loc.id === P5_LAIR.abyssDoor) {
        list.push({
          label: '行动：解锁深渊门扉（4 线索 + 红钥匙）', cost: 1,
          can: function (st) {
            if (!p5LairAllAt(st, P5_LAIR.abyssDoor)) return '所有幸存者都要在深渊门扉';
            if (p5LairTotal(st) < 4) return '线索不足 4';
            if (!p5LairKeys(st).red) return '需要红钥匙';
            return null;
          },
          use: function (st) {
            if (!p5LairPayClues(st, 4) || !p5LairTakeKey(st, 'red')) return { text: '条件不足' };
            E.helpers.log(st, '红钥匙打开深渊门扉，达贡巢穴的黑水漫了上来。');
            E.helpers.advanceAct(st);
            return { text: '深渊门扉打开' };
          }
        });
      }
      if (state.act.stage === 3 && loc.id === P5_LAIR.nest) {
        list.push({
          label: '行动：破坏仪式（1 线索）', cost: 1,
          can: function (st) { return p5LairTotal(st) < 1 ? '线索不足 1' : null; },
          use: function (st) {
            if (!p5LairPayClues(st, 1)) return { text: '线索不够' };
            st.flags.p5LairRitual = p5LairRitual(st) + 1;
            var need = 3 * Math.max(1, p5LairLiving(st).length);
            E.helpers.log(st, '仪式被削弱（' + st.flags.p5LairRitual + '/' + need + '）。');
            if (st.flags.p5LairRitual >= need) {
              E.helpers.endGame(st, 'win', p5LairSc.winText);
              return { text: '仪式被破坏' };
            }
            return { text: '仪式被削弱' };
          }
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* The Vanished Sister · 消失的姐妹 (10569)                            */
  /* ------------------------------------------------------------------ */
  var p5SisterSc = E.SCENARIOS.oa_10569;
  if (p5SisterSc) {
    var P5_SISTER = {
      start: 'oa_10569_10575', beach: 'oa_10569_10578',
      coast: 'oa_10569_10579', cave: 'oa_10569_10582',
      boss: 'oa_e_10569_10583b'
    };
    function p5SisterLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p5SisterAllAt(state, locId) {
      return p5SisterLiving(state).length > 0 && p5SisterLiving(state).every(function (p) { return p.location === locId; });
    }
    function p5SisterBoss(state) {
      return (state.enemies || []).filter(function (e) {
        return e.key === P5_SISTER.boss && e.health > 0;
      })[0];
    }
    function p5SisterTryAdvance(state) {
      if (state.act.stage !== 1) return;
      if (state.flags.p5SisterChain && state.flags.p5SisterFoot) E.helpers.advanceAct(state);
    }
    p5SisterSc.fidelity = 'manual';
    p5SisterSc.how = '官方卡面手工化：8 个海岸/洞穴地点；第一幕在乱藻海滩找到狗链、在嶙峋海岸发现足迹；第二幕追踪到真菌洞穴；第三幕在洞穴中击败鳖类混种。';
    p5SisterSc.start = P5_SISTER.start;
    p5SisterSc.startLabel = '从阿克望海岸进入';
    p5SisterSc.startStage = 1;
    p5SisterSc.winOnFinalAct = false;
    p5SisterSc.bossResolveOnDefeat = true;
    p5SisterSc.canResign = false;
    p5SisterSc.winText = '鳖类混种在真菌洞穴里断气，你们找到了失踪姐妹的遗物，潮水开始退去。';
    p5SisterSc.loseText = '洞穴深处只剩甲壳摩擦岩石的声音，你们再也没找到出口。';
    p5SisterSc.act[0] = Object.assign(p5SisterSc.act[0], {
      clues: 0, autoAdvance: false,
      text: '目标：在乱藻海滩找到狗链，在嶙峋海岸发现足迹。'
    });
    p5SisterSc.act[1] = Object.assign(p5SisterSc.act[1], {
      clues: 0, autoAdvance: false,
      text: '目标：跟随踪迹进入真菌洞穴。'
    });
    p5SisterSc.act[2] = Object.assign(p5SisterSc.act[2], {
      clues: 0, autoAdvance: false,
      text: '目标：在真菌洞穴击败鳖类混种。'
    });
    Object.keys(p5SisterSc.locations).forEach(function (id) {
      p5SisterSc.locations[id].inPlay = true;
      p5SisterSc.locations[id].revealed = true;
    });
    p5SisterSc.hooks = p5SisterSc.hooks || {};
    p5SisterSc.hooks.setup = function (state) {
      state.flags.p5SisterChain = false;
      state.flags.p5SisterFoot = false;
    };
    p5SisterSc.hooks.enterLocation = function (state, payload) {
      var to = payload && payload.to;
      if (state.phase === 'ended' || !to) return;
      if (state.act.stage === 2 && to === P5_SISTER.cave) {
        E.helpers.log(state, '你们钻进真菌洞穴，空气里全是湿冷的孢子。');
        E.helpers.advanceAct(state);
      }
    };
    p5SisterSc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 3) return;
      var boss = p5SisterBoss(state);
      if (boss) {
        boss.health = 5 + 3 * Math.max(1, p5SisterLiving(state).length);
        boss.maxHealth = boss.health;
        boss.boss = true;
        E.helpers.log(state, '鳖类混种在真菌洞穴里现身。');
      }
    };
    p5SisterSc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended' || state.act.stage !== 2) return;
      if (p5SisterAllAt(state, P5_SISTER.cave)) E.helpers.advanceAct(state);
    };
    p5SisterSc.hooks.enemyDefeated = function (state, payload) {
      var e = payload && payload.enemy;
      if (e && e.key === P5_SISTER.boss && state.phase !== 'ended') {
        E.helpers.endGame(state, 'win', p5SisterSc.winText);
      }
    };
    p5SisterSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1 && loc.id === P5_SISTER.beach && !state.flags.p5SisterChain) {
        list.push({
          label: '行动：找到磨损的狗链（智力3）', cost: 1,
          can: function () { return null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '海藻缠住了你的手' };
            }
            st.flags.p5SisterChain = true;
            E.helpers.log(st, '你从乱藻里拽出一截磨得发亮的狗链。');
            p5SisterTryAdvance(st);
            return { text: '找到狗链' };
          
});}
        });
      }
      if (state.act.stage === 1 && loc.id === P5_SISTER.coast && !state.flags.p5SisterFoot) {
        list.push({
          label: '行动：发现一串足迹（敏捷3）', cost: 1,
          can: function () { return null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'agi', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeDamage(st, iv, 1, { direct: true });
              return { text: '碎石坡让你滑了一跤' };
            }
            st.flags.p5SisterFoot = true;
            E.helpers.log(st, '嶙峋海岸的湿泥里留下一串向洞穴去的足迹。');
            p5SisterTryAdvance(st);
            return { text: '发现足迹' };
          
});}
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* Dead Heat · 死亡酷暑 (09520)                                      */
  /* ------------------------------------------------------------------ */
  var p5HotSc = E.SCENARIOS.oa_09520;
  if (p5HotSc) {
    var P5_HOT = {
      start: 'oa_09520_09526', ritual: 'oa_09520_09530',
      square: 'oa_09520_09527', oldTown: 'oa_09520_09528',
      amaranth: 'oa_e_09520_09537', rasin: 'oa_e_09520_09538'
    };
    function p5HotLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p5HotTotal(state) {
      return p5HotLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p5HotPay(state, need) {
      var left = Number(need) || 0;
      p5HotLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function p5HotEnemy(state, key) {
      return (state.enemies || []).filter(function (e) { return e.key === key && e.health > 0; })[0];
    }
    function p5HotSpawnAmaranth(state) {
      if (p5HotEnemy(state, P5_HOT.amaranth)) return p5HotEnemy(state, P5_HOT.amaranth);
      var e = E.helpers.spawnEnemy(state, P5_HOT.amaranth, P5_HOT.ritual);
      if (e) {
        e.health = 6 + 2 * Math.max(1, p5HotLiving(state).length);
        e.maxHealth = e.health;
        e.boss = true;
        e.hunter = true;
        e.p5HotAmaranth = true;
        E.helpers.log(state, '苋从巴希尔宫花园的热浪里现身。');
      }
      return e;
    }
    function p5HotSpawnRasin(state) {
      if (p5HotEnemy(state, P5_HOT.rasin)) return p5HotEnemy(state, P5_HOT.rasin);
      var e = E.helpers.spawnEnemy(state, P5_HOT.rasin, P5_HOT.oldTown);
      if (e) {
        e.health = 7 + p5HotLiving(state).length;
        e.maxHealth = e.health;
        e.boss = true;
        e.hunter = true;
        e.alert = true;
        e.p5HotRasin = true;
        E.helpers.log(state, '拉辛·法瑞在萨阿德王陵前挡住了街道。');
      }
      return e;
    }
    function p5HotTryEnd(state) {
      if (state.phase === 'ended') return;
      if (!p5HotEnemy(state, P5_HOT.amaranth) && !p5HotEnemy(state, P5_HOT.rasin)) {
        E.helpers.endGame(state, 'win', p5HotSc.winText);
      }
    }
    p5HotSc.fidelity = 'manual';
    p5HotSc.how = '官方卡面手工化：10 个马拉喀什地点（正常/废弃双面）；第一幕在巴希尔宫花园找到苋；第二幕每轮有平民被杀害，四轮后进入第三幕，或击败苋提前推进；第三幕击败苋与拉辛·法瑞。';
    p5HotSc.start = P5_HOT.start;
    p5HotSc.startLabel = '从马拉喀什火车站进入';
    p5HotSc.startStage = 1;
    p5HotSc.winOnFinalAct = false;
    p5HotSc.bossResolveOnDefeat = true;
    p5HotSc.canResign = false;
    p5HotSc.winText = '苋和拉辛·法瑞都倒在干裂的街道上，热浪退去，马拉喀什的钟声重新响起。';
    p5HotSc.loseText = '酷暑吞没了整座城，你们也成了仪式的一部分。';
    p5HotSc.act[0] = Object.assign(p5HotSc.act[0], {
      clues: 2, autoAdvance: false,
      text: '目标：在巴希尔宫花园找到苋。'
    });
    p5HotSc.act[1] = Object.assign(p5HotSc.act[1], {
      clues: 0, autoAdvance: false,
      text: '目标：撑过四轮平民被害，或击败苋，进入生与死的仪式。'
    });
    p5HotSc.act[2] = Object.assign(p5HotSc.act[2], {
      clues: 0, autoAdvance: false,
      text: '目标：击败苋与拉辛·法瑞。'
    });
    Object.keys(p5HotSc.locations).forEach(function (id) {
      p5HotSc.locations[id].inPlay = true;
      p5HotSc.locations[id].revealed = true;
    });
    p5HotSc.hooks = p5HotSc.hooks || {};
    p5HotSc.hooks.setup = function (state) {
      state.flags.p5HotCivilians = 0;
      state.flags.p5HotAmaranthDead = false;
      state.flags.p5HotRasinDead = false;
    };
    p5HotSc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2 || state.phase === 'ended') return;
      p5HotSpawnRasin(state);
    };
    p5HotSc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended' || state.act.stage !== 2) return;
      state.flags.p5HotCivilians = (Number(state.flags.p5HotCivilians) || 0) + Math.max(1, p5HotLiving(state).length);
      var need = 4 * Math.max(1, p5HotLiving(state).length);
      E.helpers.log(state, '街道上又少了一个平民（' + state.flags.p5HotCivilians + '/' + need + '）。');
      if (state.flags.p5HotCivilians >= need) {
        E.helpers.log(state, '四轮过去，仪式已经开始，虚无的女王在热浪中现身。');
        E.helpers.advanceAct(state);
      }
    };
    p5HotSc.hooks.enemyDefeated = function (state, payload) {
      var e = payload && payload.enemy;
      if (!e || state.phase === 'ended') return;
      if (e.key === P5_HOT.amaranth) {
        state.flags.p5HotAmaranthDead = true;
        if (state.act.stage === 2) E.helpers.advanceAct(state);
      }
      if (e.key === P5_HOT.rasin) state.flags.p5HotRasinDead = true;
      p5HotTryEnd(state);
    };
    p5HotSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1 && loc.id === P5_HOT.ritual && !p5HotEnemy(state, P5_HOT.amaranth)) {
        list.push({
          label: '行动：在花园里找到苋（共同 2 线索，意志3）', cost: 1,
          can: function (st) { return p5HotTotal(st) < 2 ? '线索不足 2' : null; },
          use: function (st, iv) {
            if (!p5HotPay(st, 2)) return { text: '线索不够' };
            E.helpers.runTestThen(st, 'will', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 2, { direct: true });
              return { text: '热浪让你看不清花园深处' };
            }
            p5HotSpawnAmaranth(st);
            E.helpers.advanceAct(st);
            return { text: '找到苋' };
          
});}
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* The Obsidian Canyon · 黑曜石峡谷 (11639)                           */
  /* ------------------------------------------------------------------ */
  var p5SkySc = E.SCENARIOS.oa_11639;
  if (p5SkySc) {
    var P5_SKY = {
      start: 'oa_11639_11648', spire: 'oa_11639_11649', dome: 'oa_11639_11652',
      tops: [
        'oa_11639_11653', 'oa_11639_11654', 'oa_11639_11655', 'oa_11639_11656',
        'oa_11639_11657', 'oa_11639_11658', 'oa_11639_11659', 'oa_11639_11660',
        'oa_11639_11661', 'oa_11639_11662'
      ]
    };
    function p5SkyLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p5SkyTotal(state) {
      return p5SkyLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p5SkyPay(state, need) {
      var left = Number(need) || 0;
      p5SkyLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function p5SkyAllAt(state, locId) {
      return p5SkyLiving(state).length > 0 && p5SkyLiving(state).every(function (p) { return p.location === locId; });
    }
    function p5SkyHiddenTop(state) {
      for (var i = 0; i < P5_SKY.tops.length; i++) {
        if (state.locations[P5_SKY.tops[i]] && !state.locations[P5_SKY.tops[i]].inPlay) return P5_SKY.tops[i];
      }
      return null;
    }
    p5SkySc.fidelity = 'manual';
    p5SkySc.how = '官方卡面手工化：15 个拉莱耶/顶端地点；中央尖塔与古代穹顶构成主链，顶端地点需要逐处搜寻天空才入场；第二议程风暴降临；第三幕全员撤回拉莱耶街道。';
    p5SkySc.start = P5_SKY.start;
    p5SkySc.startLabel = '从拉莱耶街道进入';
    p5SkySc.startStage = 1;
    p5SkySc.winOnFinalAct = false;
    p5SkySc.canResign = false;
    p5SkySc.winText = '风暴在身后闭合，你们沿着拉莱耶街道回到海岸，黑曜石峡谷重新沉入云海。';
    p5SkySc.loseText = '风暴把你们卷进顶端，黑曜石峡谷再没有出口。';
    p5SkySc.act[0] = Object.assign(p5SkySc.act[0], {
      clues: 0, autoAdvance: false,
      text: '目标：所有幸存者抵达中心尖塔。'
    });
    p5SkySc.act[1] = Object.assign(p5SkySc.act[1], {
      clues: 0, autoAdvance: false,
      text: '目标：所有幸存者抵达古代穹顶。'
    });
    p5SkySc.act[2] = Object.assign(p5SkySc.act[2], {
      clues: 0, autoAdvance: false,
      text: '目标：所有幸存者撤回拉莱耶街道。'
    });
    Object.keys(p5SkySc.locations).forEach(function (id) {
      p5SkySc.locations[id].inPlay = true;
      p5SkySc.locations[id].revealed = true;
    });
    P5_SKY.tops.forEach(function (id) {
      if (p5SkySc.locations[id]) {
        p5SkySc.locations[id].inPlay = false;
        p5SkySc.locations[id].revealed = false;
      }
    });
    p5SkySc.hooks = p5SkySc.hooks || {};
    p5SkySc.hooks.setup = function (state) {
      state.flags.p5SkyFound = 0;
      state.flags.p5SkyStorm = false;
    };
    p5SkySc.hooks.agendaAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2 || state.phase === 'ended') return;
      state.flags.p5SkyStorm = true;
      var spot = state.locations['oa_11639_11657'].inPlay ? 'oa_11639_11657' : P5_SKY.spire;
      var e = E.helpers.spawnEnemy(state, 'oa_e_11639_11670', spot);
      if (e) {
        e.health = 5 + p5SkyLiving(state).length;
        e.maxHealth = e.health;
        e.hunter = false;
        e.patrol = true;
        E.helpers.log(state, '异界风暴压过黑曜石峡谷，原始恐怖从顶端滑了下来。');
      }
    };
    p5SkySc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended') return;
      if (state.act.stage === 1 && p5SkyAllAt(state, P5_SKY.spire)) E.helpers.advanceAct(state);
      if (state.act.stage === 2 && p5SkyAllAt(state, P5_SKY.dome)) E.helpers.advanceAct(state);
      if (state.act.stage === 3 && p5SkyAllAt(state, P5_SKY.start)) {
        E.helpers.endGame(state, 'win', p5SkySc.winText);
      }
    };
    p5SkySc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      var hidden = p5SkyHiddenTop(state);
      if (hidden) {
        list.push({
          label: '行动：搜寻天空（共同 1 线索，智力3）', cost: 1,
          can: function (st) { return p5SkyTotal(st) < 1 ? '线索不足 1' : null; },
          use: function (st, iv) {
            if (!p5SkyPay(st, 1)) return { text: '线索不够' };
            E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '云层遮住了顶端' };
            }
            var next = p5SkyHiddenTop(st);
            if (next && st.locations[next]) {
              st.locations[next].inPlay = true;
              st.locations[next].revealed = true;
              st.flags.p5SkyFound = (Number(st.flags.p5SkyFound) || 0) + 1;
              E.helpers.log(st, '云层裂开，' + st.locations[next].name + '出现在峡谷上方。');
            }
            return { text: '发现顶端地点' };
          
});}
        });
      }
      return list;
    };
  }


  /* ------------------------------------------------------------------ */
  /* Under the Dark Tide · 暗潮之下 (07311)                             */
  /* ------------------------------------------------------------------ */
  var p6TideSc = E.SCENARIOS.oa_07311;
  if (p6TideSc) {
    var P6_TIDE = {
      start: 'oa_07311_07319', gate: 'oa_07311_07320', vault: 'oa_07311_07322',
      targets: ['oa_07311_07322', 'oa_07311_07328', 'oa_07311_07329'],
      keySpots: {
        'oa_07311_07321': 'blue', 'oa_07311_07323': 'red',
        'oa_07311_07325': 'yellow', 'oa_07311_07327': 'green'
      }
    };
    function p6TideLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p6TideTotal(state) {
      return p6TideLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p6TidePay(state, need) {
      var left = Number(need) || 0;
      p6TideLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function p6TideKeys(state) {
      return state.flags.p6TideKeys || (state.flags.p6TideKeys = { blue: false, red: false, yellow: false, green: false });
    }
    function p6TideKeyCount(state) {
      var k = p6TideKeys(state);
      return (k.blue ? 1 : 0) + (k.red ? 1 : 0) + (k.yellow ? 1 : 0) + (k.green ? 1 : 0);
    }
    function p6TideAllAt(state, locId) {
      return p6TideLiving(state).length > 0 && p6TideLiving(state).every(function (p) { return p.location === locId; });
    }
    function p6TideForeignGods(state) {
      return (state.enemies || []).filter(function (e) { return e.p6TideGod && e.health > 0; });
    }
    p6TideSc.actAll = (p6TideSc.actAll || p6TideSc.act || []).slice();
    p6TideSc.fidelity = 'manual';
    p6TideSc.how = '官方卡面手工化：11 个伊哈·恩斯雷地点；四处取得蓝/红/黄/绿钥匙，全员在门扉集合后进入深海之城；第二幕清空财富宝库、达贡巢穴、海德拉巢穴的线索，同时被淹没地点轮末造成伤害。';
    p6TideSc.start = P6_TIDE.start;
    p6TideSc.startLabel = '从黑暗深渊下潜';
    p6TideSc.startStage = 1;
    p6TideSc.winOnFinalAct = false;
    p6TideSc.boss = null;
    p6TideSc.canResign = false;
    p6TideSc.winText = '三处巢穴的线索被清空，深潜者的财富重归黑暗，你们顺着上升的潮汐回到海面。';
    p6TideSc.loseText = '潮水封死了门扉，伊哈·恩斯雷把你们留在深海。';
    p6TideSc.act = [
      { stage: 1, name: '回到深海', label: '回到深海', clues: 0, autoAdvance: false, cardId: '07315', text: '目标：取得蓝、红、黄、绿四把钥匙，所有幸存者在伊哈·恩斯雷门扉集合。' },
      { stage: 2, name: '深海之城(版本一)', label: '深海之城(版本一)', clues: 0, autoAdvance: false, cardId: '07316', text: '目标：清空财富宝库、达贡巢穴与海德拉巢穴的线索。' }
    ];
    Object.keys(p6TideSc.locations).forEach(function (id) {
      p6TideSc.locations[id].inPlay = true;
      p6TideSc.locations[id].revealed = true;
    });
    p6TideSc.hooks = p6TideSc.hooks || {};
    p6TideSc.hooks.setup = function (state) {
      state.flags.p6TideKeys = { blue: false, red: false, yellow: false, green: false };
      state.flags.p6TideFound = {};
      state.flags.p6TideGodsSpawned = false;
    };
    p6TideSc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2 || state.flags.p6TideGodsSpawned) return;
      state.flags.p6TideGodsSpawned = true;
      [['oa_e_07311_07330a', 'oa_07311_07328'], ['oa_e_07311_07331a', 'oa_07311_07329']].forEach(function (pair) {
        var e = E.helpers.spawnEnemy(state, pair[0], pair[1]);
        if (e) {
          e.health = 8 + 2 * Math.max(1, p6TideLiving(state).length);
          e.maxHealth = e.health;
          e.aloof = true;
          e.p6TideGod = true;
          E.helpers.log(state, e.name + '在' + state.locations[pair[1]].name + '沉睡。');
        }
      });
    };
    p6TideSc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended') return;
      var stage = Number(state.agenda.stage) || 1;
      if (stage >= 2) {
        p6TideLiving(state).forEach(function (p) {
          var idx = Object.keys(state.locations).sort().indexOf(p.location);
          if (idx >= 5 && p.location !== P6_TIDE.gate) {
            E.helpers.takeDamage(state, p, 1, { direct: true });
            E.helpers.log(state, p.name + '在完全淹没的厅堂里呛了一口海水。');
          }
        });
      }
      var variant = String((state.act && state.act.cardId) || '');
      if (state.act.stage === 2 && variant === '07318') {
        var need = 4 * Math.max(1, p6TideLiving(state).length);
        var gods = (state.enemies || []).filter(function (e) { return e.p6TideGod; });
        var dagonOk = gods.some(function (e) {
          return e.location === 'oa_07311_07328' && (Number(e.damage) || 0) >= need;
        });
        var hydraOk = gods.some(function (e) {
          return e.location === 'oa_07311_07329' && (Number(e.damage) || 0) >= need;
        });
        if (dagonOk && hydraOk) {
          E.helpers.endGame(state, 'win', '你将伊哈·恩斯雷的财富连同两位深潜者古神一起沉回深海。');
          return;
        }
      }
      if (state.act.stage === 2
        && P6_TIDE.targets.every(function (id) { return Number(state.locations[id].clues) <= 0; })) {
        E.helpers.endGame(state, 'win', p6TideSc.winText);
      }
    };
    p6TideSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      var color = P6_TIDE.keySpots[loc.id];
      if (color && !(state.flags.p6TideFound && state.flags.p6TideFound[loc.id])) {
        var cn = { blue: '蓝', red: '红', yellow: '黄', green: '绿' };
        list.push({
          label: '行动：取得' + cn[color] + '钥匙（智力3）', cost: 1,
          can: function () { return null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '钥匙藏在沉没的雕像后' };
            }
            st.flags.p6TideFound[loc.id] = true;
            p6TideKeys(st)[color] = true;
            E.helpers.log(st, '取得' + cn[color] + '钥匙。');
            return { text: '取得钥匙' };
          
});}
        });
      }
      if (state.act.stage === 1 && loc.id === P6_TIDE.gate) {
        list.push({
          label: '行动：穿过伊哈·恩斯雷门扉（需要四色钥匙）', cost: 1,
          can: function (st) {
            if (!p6TideAllAt(st, P6_TIDE.gate)) return '所有幸存者都要在门扉';
            if (p6TideKeyCount(st) < 4) return '还缺 ' + (4 - p6TideKeyCount(st)) + ' 把钥匙';
            return null;
          },
          use: function (st) {
            E.helpers.log(st, '四把钥匙同时转动，门扉后升起一条通往深海之城的台阶。');
            E.helpers.advanceAct(st);
            return { text: '门扉打开' };
          }
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* The Time Trap · 时间骗局 (87001)                                   */
  /* ------------------------------------------------------------------ */
  var p6TimeSc = E.SCENARIOS.oa_87001;
  if (p6TimeSc) {
    var P6_TIME = {
      start: 'oa_87001_87007',
      scientists: [
        { loc: 'oa_87001_87010', name: '过去的科学家' },
        { loc: 'oa_87001_87019', name: '现在的科学家' },
        { loc: 'oa_87001_87028', name: '未来的科学家' },
        { loc: 'oa_87001_87029', name: '科里根工业的科学家' }
      ]
    };
    function p6TimeLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p6TimeAllAt(state, locId) {
      return p6TimeLiving(state).length > 0 && p6TimeLiving(state).every(function (p) { return p.location === locId; });
    }
    function p6TimeRescued(state) {
      return Number(state.flags.p6TimeRescued) || 0;
    }
    p6TimeSc.fidelity = 'manual';
    p6TimeSc.how = '官方卡面手工化：15 个过去/现在/未来阿卡姆地点；四位科学家分别藏在三个时代，逐位营救后带他们回到阿卡姆公报；第二议程廷达洛斯猎犬开始巡逻。';
    p6TimeSc.start = P6_TIME.start;
    p6TimeSc.startLabel = '从阿卡姆公报进入时间门';
    p6TimeSc.startStage = 1;
    p6TimeSc.winOnFinalAct = false;
    p6TimeSc.boss = null;
    p6TimeSc.canResign = false;
    p6TimeSc.winText = '四位科学家被带回阿卡姆公报，时间门在你们身后合拢，报纸上的日期终于不再跳动。';
    p6TimeSc.loseText = '时间门把你们甩进虚空，阿卡姆的四个年代同时熄灯。';
    p6TimeSc.act[0] = Object.assign(p6TimeSc.act[0], {
      clues: 0, autoAdvance: false,
      text: '目标：在过去、现在、未来营救四位科学家，并带他们回到阿卡姆公报。'
    });
    Object.keys(p6TimeSc.locations).forEach(function (id) {
      p6TimeSc.locations[id].inPlay = true;
      p6TimeSc.locations[id].revealed = true;
    });
    p6TimeSc.hooks = p6TimeSc.hooks || {};
    p6TimeSc.hooks.setup = function (state) {
      state.flags.p6TimeRescued = 0;
      state.flags.p6TimeFound = {};
    };
    p6TimeSc.hooks.agendaAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2 || state.phase === 'ended') return;
      var e = E.helpers.spawnEnemy(state, 'oa_e_87001_87045', 'oa_87001_87017');
      if (e) {
        e.health = 5 + p6TimeLiving(state).length;
        e.maxHealth = e.health;
        e.hunter = true;
        E.helpers.log(state, '廷达洛斯猎犬从滴答俱乐部的钟声里钻了出来。');
      }
    };
    p6TimeSc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended') return;
      if (p6TimeRescued(state) >= 4 && p6TimeAllAt(state, P6_TIME.start)) {
        E.helpers.endGame(state, 'win', p6TimeSc.winText);
      }
    };
    p6TimeSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      var target = P6_TIME.scientists.filter(function (s) { return s.loc === loc.id; })[0];
      if (target && !(state.flags.p6TimeFound && state.flags.p6TimeFound[loc.id])) {
        list.push({
          label: '行动：营救' + target.name + '（智力3）', cost: 1,
          can: function () { return null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '时间线在你眼前折叠' };
            }
            st.flags.p6TimeFound[loc.id] = true;
            st.flags.p6TimeRescued = p6TimeRescued(st) + 1;
            E.helpers.log(st, '营救了' + target.name + '（' + st.flags.p6TimeRescued + '/4）。');
            return { text: '科学家获救' };
          
});}
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* Fortune and Folly · 时运与愚行 (88001)                              */
  /* ------------------------------------------------------------------ */
  var p6FortuneSc = E.SCENARIOS.oa_88001;
  if (p6FortuneSc) {
    var P6_FORTUNE = {
      start: 'oa_88001_88009', backstage: 'oa_88001_88016',
      relic: 'oa_88001_88022', exit: 'oa_88001_88009', boss: 'oa_e_88001_88034b'
    };
    function p6FortuneLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p6FortuneTotal(state) {
      return p6FortuneLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p6FortunePay(state, need) {
      var left = Number(need) || 0;
      p6FortuneLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function p6FortuneAllAt(state, locId) {
      return p6FortuneLiving(state).length > 0 && p6FortuneLiving(state).every(function (p) { return p.location === locId; });
    }
    function p6FortuneRelicHolder(state) {
      return p6FortuneLiving(state).filter(function (p) { return p.p6FortuneRelic; })[0];
    }
    p6FortuneSc.fidelity = 'manual';
    p6FortuneSc.how = '官方卡面手工化：17 个赌场/管制区地点；第一幕从员工通道潜入管制区，第二幕在遗物室取得时运泉源，第三幕带着泉源从赌场大厅撤离。';
    p6FortuneSc.start = P6_FORTUNE.start;
    p6FortuneSc.startLabel = '从赌场大厅进入';
    p6FortuneSc.startStage = 1;
    p6FortuneSc.winOnFinalAct = false;
    p6FortuneSc.bossResolveOnDefeat = true;
    p6FortuneSc.canResign = false;
    p6FortuneSc.winText = '时运泉源被带出赌场，阿里戈里亚加的牌局终于散场。';
    p6FortuneSc.loseText = '赌场的灯一盏盏熄灭，你们被留在管制区的走廊里。';
    p6FortuneSc.act[0] = Object.assign(p6FortuneSc.act[0], {
      clues: 0, autoAdvance: false,
      text: '目标：从员工通道潜入管制区。'
    });
    p6FortuneSc.act[1] = Object.assign(p6FortuneSc.act[1], {
      clues: 0, autoAdvance: false,
      text: '目标：在遗物室取得时运泉源。'
    });
    p6FortuneSc.act[2] = Object.assign(p6FortuneSc.act[2], {
      clues: 0, autoAdvance: false,
      text: '目标：带着时运泉源从赌场大厅撤离。'
    });
    Object.keys(p6FortuneSc.locations).forEach(function (id) {
      p6FortuneSc.locations[id].inPlay = true;
      p6FortuneSc.locations[id].revealed = true;
    });
    p6FortuneSc.hooks = p6FortuneSc.hooks || {};
    p6FortuneSc.hooks.setup = function (state) {
      state.flags.p6FortuneRelicTaken = false;
      state.flags.p6FortuneGuardSpawned = false;
    };
    p6FortuneSc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2 || state.flags.p6FortuneGuardSpawned) return;
      state.flags.p6FortuneGuardSpawned = true;
      var e = E.helpers.spawnEnemy(state, 'oa_e_88001_88035a', 'oa_88001_88018');
      if (e) {
        e.health = 5 + p6FortuneLiving(state).length;
        e.maxHealth = e.health;
        e.aloof = true;
        e.patrol = true;
        E.helpers.log(state, '赌场警卫在守卫室开始逆时针巡逻。');
      }
    };
    p6FortuneSc.hooks.enemyDefeated = function (state, payload) {
      var e = payload && payload.enemy;
      if (e && e.key === P6_FORTUNE.boss && state.phase !== 'ended') {
        E.helpers.log(state, '阿里戈里亚加倒下了，但泉源还在赌场里，必须带出去。');
      }
    };
    p6FortuneSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1 && loc.id === P6_FORTUNE.backstage) {
        list.push({
          label: '行动：潜入管制区（共同 2 线索，敏捷3）', cost: 1,
          can: function (st) {
            if (!p6FortuneAllAt(st, P6_FORTUNE.backstage)) return '所有幸存者都要在员工通道';
            if (p6FortuneTotal(st) < 2) return '线索不足 2';
            return null;
          },
          use: function (st, iv) {
            if (!p6FortunePay(st, 2)) return { text: '线索不够' };
            E.helpers.runTestThen(st, 'agi', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeDamage(st, iv, 1, { direct: true });
              return { text: '警卫的手电扫过走廊' };
            }
            E.helpers.log(st, '员工通道的门锁被打开，管制区出现在眼前。');
            E.helpers.advanceAct(st);
            return { text: '潜入管制区' };
          
});}
        });
      }
      if (state.act.stage === 2 && loc.id === P6_FORTUNE.relic) {
        list.push({
          label: '行动：取得时运泉源（共同 3 线索，智力3）', cost: 1,
          can: function (st) {
            if (!p6FortuneAllAt(st, P6_FORTUNE.relic)) return '所有幸存者都要在遗物室';
            if (p6FortuneTotal(st) < 3) return '线索不足 3';
            return null;
          },
          use: function (st, iv) {
            if (!p6FortunePay(st, 3)) return { text: '线索不够' };
            E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '遗物室的机关没有解开' };
            }
            st.flags.p6FortuneRelicTaken = true;
            iv.p6FortuneRelic = true;
            E.helpers.log(st, '时运泉源落入' + iv.name + '手中。');
            E.helpers.advanceAct(st);
            return { text: '取得时运泉源' };
          
});}
        });
      }
      if (state.act.stage === 3 && loc.id === P6_FORTUNE.exit) {
        list.push({
          label: '行动：带着时运泉源撤离', cost: 1,
          can: function (st) {
            if (!p6FortuneAllAt(st, P6_FORTUNE.exit)) return '所有幸存者都要在赌场大厅';
            if (!p6FortuneRelicHolder(st)) return '时运泉源不在队伍中';
            return null;
          },
          use: function (st) {
            E.helpers.endGame(st, 'win', p6FortuneSc.winText);
            return { text: '撤出赌场' };
          }
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* 88001《时运与愚行》官方 1:1 修正层                                   */
  /* 覆盖自动数据：警戒等级、任务、议程/幕强制、16 张遭遇、地点能力。      */
  /* ------------------------------------------------------------------ */
  if (E.SCENARIOS.oa_88001) {
    var P6F = E.SCENARIOS.oa_88001;
    var P6FL = {
      /* 第二部分「劫案」官方设置使用忙碌之夜面（88009b/88014b/88015b）作为主厅，平静之夜面仅第一部分使用。 */
      floor: 'oa_88001_88009b', floorB: 'oa_88001_88009', poker: 'oa_88001_88010',
      roulette: 'oa_88001_88011', baccarat: 'oa_88001_88012', slots: 'oa_88001_88013',
      high: 'oa_88001_88014b', highB: 'oa_88001_88014', lounge: 'oa_88001_88015b',
      loungeB: 'oa_88001_88015', staff: 'oa_88001_88016', security: 'oa_88001_88017',
      guard: 'oa_88001_88018', owner: 'oa_88001_88019', counting: 'oa_88001_88020',
      vault: 'oa_88001_88021', relic: 'oa_88001_88022'
    };
    var P6F_PUBLIC = [P6FL.floor, P6FL.poker, P6FL.roulette, P6FL.baccarat,
      P6FL.slots, P6FL.high, P6FL.lounge];
    var P6F_RESTRICTED = [P6FL.staff, P6FL.security, P6FL.guard, P6FL.owner,
      P6FL.counting, P6FL.vault, P6FL.relic];
    var P6F_GAME = [P6FL.poker, P6FL.roulette, P6FL.baccarat, P6FL.slots, P6FL.high];
    /* 官方双环（顺时针顺序，按规则书第 15 / 26 页印刷排布）。 */
    var P6F_RING_PUB = [P6FL.high, P6FL.lounge, P6FL.roulette, P6FL.slots,
      P6FL.floor, P6FL.poker, P6FL.baccarat];
    var P6F_RING_RES = [P6FL.owner, P6FL.vault, P6FL.counting, P6FL.guard,
      P6FL.staff, P6FL.security];
    /* 劫案从忙碌之夜的主厅开局。 */
    P6F.start = P6FL.floor;
    function p6fLiving(st) {
      return (st.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p6fClues(st) {
      return p6fLiving(st).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p6fRes(st) {
      return p6fLiving(st).reduce(function (n, p) { return n + (Number(p.resources) || 0); }, 0);
    }
    function p6fPayClues(st, need) {
      var left = Number(need) || 0;
      p6fLiving(st).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take; left -= take;
      });
      return left <= 0;
    }
    function p6fPayRes(st, need) {
      var left = Number(need) || 0;
      p6fLiving(st).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.resources) || 0);
        p.resources -= take; left -= take;
      });
      return left <= 0;
    }
    function p6fAllAt(st, id) {
      var list = p6fLiving(st);
      return list.length > 0 && list.every(function (p) { return p.location === id; });
    }
    function p6fAt(st, id) {
      return p6fLiving(st).filter(function (p) { return p.location === id; });
    }
    /* 「每回合一次」判定键：轮次 + 当前行动者。多人局里一轮包含每人各一个回合。 */
    function p6fTurnKey(st) {
      var act = (st && st.active != null) ? st.active : 0;
      return String(Number(st && st.round) || 0) + '#' + String(act);
    }
    /* 只在某地点的一组调查员共同支付线索（如老板办公室的私人纠葛）。 */
    function p6fPayCluesAt(st, locId, need) {
      var left = Number(need) || 0;
      p6fAt(st, locId).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take; left -= take;
      });
      return left <= 0;
    }
    function p6fBoss(st) {
      return (st.enemies || []).filter(function (e) { return /88034[ab]/.test(String(e.key || '')); })[0];
    }
    function p6fCasino(e) {
      return !!e && (/赌场/.test(String(e.traits || '')) || e.casino === true);
    }
    function p6fNonUniqueCasino(st) {
      return (st.enemies || []).filter(function (e) { return p6fCasino(e) && !e.unique && (Number(e.health) || 0) > 0; });
    }
    /* ---------- 队伍角色卡：88028 面孔 / 88029 肌肉 / 88030 盗贼 / 88031 骗子 / 88032b 伊莎玛拉 ---------- */
    var P6F_ROLE_CARDS = {
      '88028': {
        name: '“面孔” The Face', traits: '角色. 未习练', faction: '神话', level: 0,
        text: '不可弃置。行动 谈判：选择你所在地点的一名赌场敌人，检定意志或智力（3）。若成功，横置本卡，使任一调查员的警戒降低 1。',
        actionEffect: 'p6fRoleFace', actionCost: 1, exhaust: false
      },
      '88029': {
        name: '“肌肉” The Muscle', traits: '角色. 未习练', faction: '神话', level: 0,
        text: '不可弃置。反应：在你击败一名赌场敌人后，横置本卡，使你的警戒降低 1（若你所在地点及相邻地点没有其他赌场敌人，则降低 2）。'
      },
      '88030': {
        name: '“盗贼” The Thief', traits: '角色. 未习练', faction: '神话', level: 0,
        text: '不可弃置。反应：当一个 2 个地点以内的赌场敌人结算巡逻时，横置本卡，把该敌人本次巡逻的方向由顺时针改为逆时针（或反之）。'
      },
      '88031': {
        name: '“骗子” The Grifter', traits: '角色. 未习练', faction: '神话', level: 0,
        text: '不可弃置。反应：当你在游戏地点能力中检查游戏图标时，横置本卡，选择一项：你的警戒 +1，改变一张已弃置图标的点数、花色或颜色；或你的警戒 -1。'
      },
      '88032': {
        name: '伊莎玛拉·奥多涅斯 Isamara Ordoñez', traits: '盟友. 歌手', faction: '中立', level: 0,
        text: '行动 谈判：取得伊莎玛拉·奥多涅斯的控制权。'
      },
      '88032b': {
        name: '伊莎玛拉·奥多涅斯 Isamara Ordoñez', traits: '盟友. 歌手', faction: '中立', level: 0,
        text: '行动：若你控制伊莎玛拉·奥多涅斯，谈判：自动逃逸你所在地点的所有赌场敌人，然后检定意志（3）。若失败，失去 2 个行动。若此效果逃逸了至少 1 名位于管制区地点的敌人，记住「伊莎玛拉用歌声迷住了守卫」（组限每局一次）。',
        actionEffect: 'p6fIsamaraSong', actionCost: 1, exhaust: true
      }
    };
    (function () {
      var cards = {};
      Object.keys(P6F_ROLE_CARDS).forEach(function (id) {
        cards[id] = Object.assign({ id: id, type: 'asset', cost: 0, slot: '', cannotDiscard: true }, P6F_ROLE_CARDS[id]);
      });
      E.registerContent({ cards: cards });
    })();
    var P6F_ROLE_IDS = ['88028', '88029', '88030', '88031'];
    /* 角色卡的「已习练」面（88028b–88031b）：第一部分结算时用盯梢线索翻面。 */
    var P6F_ROLE_PRACTICED = {
      '88028': {
        id: '88028b', name: '“面孔” The Face', traits: '角色. 已习练',
        text: '不可弃置。行动 谈判：选择你所在地点或相邻地点的一名赌场敌人，检定意志或智力（2）。若成功，横置本卡，使任一调查员的警戒降低 1。'
      },
      '88029': {
        id: '88029b', name: '“肌肉” The Muscle', traits: '角色. 已习练',
        text: '不可弃置。反应：在你击败一名赌场敌人后，横置本卡，使你的警戒降低 1（若你所在地点没有其他赌场敌人，则降低 2）。'
      },
      '88030': {
        id: '88030b', name: '“盗贼” The Thief', traits: '角色. 已习练',
        text: '不可弃置。反应：当 2 个地点以内的一名赌场敌人结算巡逻时，横置本卡，把该敌人本次巡逻的方向由顺时针改为逆时针（或反之）。'
      },
      '88031': {
        id: '88031b', name: '“骗子” The Grifter', traits: '角色. 已习练',
        text: '不可弃置。反应：当你在游戏地点能力中检查游戏图标时，横置本卡，选择一项：你的警戒 +1，改变至多两张已弃置图标的点数、花色或颜色；或你的警戒 -1。'
      }
    };
    function p6fRolePracticed(inv, id) {
      return !!((inv && inv.p6PracticedRoles) || []).some(function (x) { return String(x) === String(id); });
    }
    function p6fFlipRolePracticed(st, inv, id) {
      if (!inv || P6F_ROLE_IDS.indexOf(String(id)) < 0 || p6fRolePracticed(inv, id)) return false;
      inv.p6PracticedRoles = inv.p6PracticedRoles || [];
      inv.p6PracticedRoles.push(String(id));
      var face = P6F_ROLE_PRACTICED[String(id)];
      var inst = p6fRoleInst(inv, id);
      if (inst && face) { inst.name = face.name; inst.text = face.text; inst.traits = face.traits; inst.practiced = true; }
      E.helpers.log(st, (inv.name || '调查员') + ' 的' + (face ? face.name : id) + '翻到「已习练」面。');
      return true;
    }
    (function () {
      var cards = {};
      Object.keys(P6F_ROLE_PRACTICED).forEach(function (base) {
        var face = P6F_ROLE_PRACTICED[base];
        cards[face.id] = {
          id: face.id, name: face.name, type: 'asset', cost: 0, slot: '', cannotDiscard: true,
          traits: face.traits, text: face.text, level: 0
        };
      });
      E.registerContent({ cards: cards });
    })();
    function p6fRoleInst(inv, id) {
      return ((inv && inv.assetInstances) || []).filter(function (a) { return a.id === id; })[0] || null;
    }
    function p6fRoleOf(st, inv) {
      var key = String((inv && inv.p6fRole) || '');
      return key ? p6fRoleInst(inv, key) : null;
    }
    E.registerAssetEffect('p6fRoleFace', function (st, inv, card, inst, rng) {
      var practiced = p6fRolePracticed(inv, '88028');
      var pool = (st.enemies || []).filter(function (e) {
        if (!e || !p6fCasino(e) || (Number(e.health) || 0) <= 0) return false;
        if (e.location === inv.location) return true;
        return practiced && p6fDist(st, inv.location, e.location) === 1;
      });
      if (!pool.length) { E.helpers.log(st, '“面孔”：此处没有赌场敌人，无法谈判。'); return; }
      var stat = (E.helpers.totalStat(st, inv, 'int') > E.helpers.totalStat(st, inv, 'will')) ? 'int' : 'will';
      E.helpers.runTestThen(st, stat, practiced ? 2 : 3, rng || Math.random, { inv: inv }, function (ok) {
        if (!ok) { E.helpers.log(st, '“面孔”的谈判失败。'); return; }
        inst.exhausted = true;
        var best = null;
        (st.players || []).forEach(function (p) {
          if (!p || p.defeated || p.resigned) return;
          if (!best || (Number(p.alarmLevel) || 0) > (Number(best.alarmLevel) || 0)) best = p;
        });
        if (best) E.helpers.reduceAlarm(st, best, 1);
      });
    });
    E.registerAssetEffect('p6fIsamaraSong', function (st, inv, card, inst, rng) {
      var evaded = 0, restricted = 0;
      (st.enemies || []).forEach(function (e) {
        if (!e || e.location !== inv.location || !p6fCasino(e) || (Number(e.health) || 0) <= 0) return;
        e.exhausted = true;
        e.engaged = false;
        if (e.engagedWith) e.engagedWith = [];
        evaded += 1;
        if (P6F_RESTRICTED.indexOf(e.location) >= 0) restricted += 1;
        E.helpers.runScenarioHook(st, 'enemyEvaded', { enemy: e, inv: inv });
      });
      E.helpers.log(st, '伊莎玛拉的歌声让 ' + evaded + ' 名赌场敌人自动逃逸。');
      E.helpers.runTestThen(st, 'will', 3, rng || Math.random, { inv: inv }, function (ok) {
        if (!ok) {
          inv.actions = Math.max(0, (Number(inv.actions) || 0) - 2);
          E.helpers.log(st, '伊莎玛拉的歌没能镇住场面：失去 2 个行动。');
          return;
        }
        if (restricted > 0 && !st.flags.p6IsamaraMesmerized) {
          st.flags.p6IsamaraMesmerized = true;
          E.helpers.log(st, '记住：「伊莎玛拉用歌声迷住了守卫」。');
        }
      });
    });
    /* ---------- 88033 现金车（剧情支援，3 血）；88044 伊莎玛拉玩家卡；88045 泉源钥匙 ---------- */
    E.registerContent({
      cards: {
        '88033': {
          id: '88033', name: '现金车 Cash Cart', type: 'asset', cost: 0, slot: '', traits: '赌场',
          text: '快速：把现金车移动到相邻地点。反应：当一个敌人将与你交战或进入你的地点时，对现金车造成 1 点伤害；直到本回合结束，此地的敌人不能与你交战。强制：当现金车被击败时，记住你「避开了视线」，并把现金车移出游戏。'
        },
        '88044': {
          id: '88044', name: '伊莎玛拉·奥多涅斯（火炬歌手）', type: 'asset', cost: 3, slot: 'Ally',
          unique: true, healthSoak: 1, sanitySoak: 3, will: 1, traits: '盟友. 表演者',
          actionEffect: 'p6fIsamaraHold', actionCost: 0, exhaust: true, fast: true, actionLabel: '快速：锁定一名敌人',
          text: '你得到 +1 意志。维持阶段你可以选择不让伊莎玛拉就绪。快速：横置伊莎玛拉并受到 1 点恐惧伤害——选择你所在地点或相邻地点的一名非精英敌人，该敌人直到伊莎玛拉就绪或离场前不能移动。'
        },
        '88045': {
          id: '88045', name: '命运的泉源 The Wellspring of Fortune', type: 'asset', cost: 0, slot: '',
          traits: '稳定', text: 'Shift——本回合下一次技能检定中，进行检定的调查员额外揭示一枚混沌标记，择一结算并忽略另一枚。然后将这把钥匙翻到不稳定面。'
        },
        '88043': {
          id: '88043', name: '可能性牌堆 Deck of Possibilities', type: 'asset', cost: 0, slot: '',
          permanent: true, unique: true, traits: '道具. 遗物',
          text: '永久。每局一次，快速：翻开可能性牌堆顶的一张牌并结算其效果，然后把那张牌移出游戏。'
        }
      }
    });
    function p6fCashCart(st) {
      return (st.storyAssets || []).filter(function (a) { return a && a.key === 'p6CashCart'; })[0] || null;
    }
    function p6fWellspringKey(st) {
      return (st.storyAssets || []).filter(function (a) { return a && a.key === 'p6WellspringKey'; })[0] || null;
    }
    function p6fCashDamage(st, n) {
      var cart = p6fCashCart(st);
      if (!cart) return false;
      cart.health = Math.max(0, (Number(cart.health) || 0) - (Number(n) || 0));
      E.helpers.log(st, '现金车受到 ' + n + ' 点伤害（剩余 ' + cart.health + '）。');
      if (cart.health <= 0) {
        cart.health = 0;
        st.flags.p6OutOfSight = true;
        st.flags.p6CampaignRemoved = (st.flags.p6CampaignRemoved || []).concat(['88033']);
        st.storyAssets = (st.storyAssets || []).filter(function (a) { return a !== cart; });
        E.helpers.log(st, '现金车被击毁：记住「你避开了视线」，把现金车移出游戏。');
      }
      return true;
    }
    function p6fIsamaraInst(inv) {
      return ((inv && inv.assetInstances) || []).filter(function (a) { return a.id === '88044'; })[0] || null;
    }
    function p6fReleaseHeld(st, holderKey) {
      (st.enemies || []).forEach(function (e) {
        if (!e || e.p6HeldBy !== holderKey) return;
        e.cannotMove = false;
        delete e.p6HeldBy;
        E.helpers.log(st, e.name + ' 恢复行动。');
      });
    }
    E.registerAssetEffect('p6fIsamaraHold', function (st, inv, card, inst, rng) {
      var soak = ((inv.soakAssets || []).filter(function (s) { return s.id === '88044'; })[0]) || null;
      if (soak && (Number(soak.sanity) || 0) <= 0) {
        E.helpers.log(st, '伊莎玛拉已经没有恐惧可承受了。');
        return;
      }
      if (soak) soak.sanity = Math.max(0, (Number(soak.sanity) || 0) - 1);
      var cands = (st.enemies || []).filter(function (e) {
        if (!e || e.elite || (Number(e.health) || 0) <= 0) return false;
        if (e.location === inv.location) return true;
        return p6fDist(st, inv.location, e.location) === 1;
      });
      if (!cands.length) {
        E.helpers.log(st, '附近没有非精英敌人可锁定。');
        return;
      }
      var picked = false;
      if (cands.length === 1) picked = true;
      if (picked) {
        cands[0].cannotMove = true;
        cands[0].p6HeldBy = '88044';
        E.helpers.log(st, castLock(st, inv, cands[0]));
        return;
      }
      E.helpers.queueChoice(st, {
        id: 'p6isa-' + inv.id, kind: 'custom', inv: inv.id, invName: inv.name,
        title: '伊莎玛拉的注视', text: '选择一名非精英敌人，直到伊莎玛拉就绪前不能移动。',
        options: cands.map(function (e) { return { key: 'p6isa:' + e.id, label: e.name }; }),
        data: { kind: 'p6IsamaraHold', invId: inv.id, holder: '88044' }
      });
    });
    function castLock(st, inv, e) {
      return '伊莎玛拉锁定 ' + e.name + '：它直到她准备好前不能移动。';
    }
    /* 现金车反应：敌人将与你交战时，挡下并停用本地交战。 */
    P6F.hooks.investigatorWouldEngage = function (st, req) {
      if (!req || !req.inv || !req.enemy) return;
      var inv = req.inv, e = req.enemy;
      var cart = p6fCashCart(st);
      if (!cart || (Number(cart.health) || 0) <= 0) return;
      if (String(cart.location) !== String(inv.location)) return;
      if (String(e.location) !== String(inv.location)) return;
      if (Number(inv.p6CashWardRound) === Number(st.round) && String(inv.p6CashWardLoc) === String(inv.location)) {
        req.blocked = true;
        return;
      }
      req.blocked = true;
      E.helpers.queueChoice(st, {
        id: 'p6cart-' + e.id, kind: 'custom', inv: inv.id, invName: inv.name,
        title: '现金车', text: e.name + ' 即将与你交战。是否让现金车挡下（受 1 点伤害，本轮此地敌人不能与你交战）？',
        options: [{ key: 'p6cart:yes', label: '挡下（现金车受 1 伤）' }, { key: 'p6cart:no', label: '不用，正常交战' }],
        data: { kind: 'p6CartWard', invId: inv.id, enemyId: e.id }
      });
    };
    /* 伊莎玛拉就绪时解除锁定。 */
    P6F.hooks.investigatorUpkeepReady = function (st, payload) {
      var inv = payload && payload.inv;
      if (!inv) return;
      var inst = p6fIsamaraInst(inv);
      if (inst && !inst.exhausted) p6fReleaseHeld(st, '88044');
    };
    /* 混沌袋与标记规则（Easy/Standard 面）：[骷髅] -X（X=半个警戒进位）、
       [邪教徒] 额外揭示一枚，失败警戒 +1、[石板] -3 失败最近敌人靠近、
       [古神] -5 可提高警戒 1 自动成功。 */
    P6F.chaosBag = ['+1', '0', '0', '-1', '-1', '-1', '-2', '-2', '-3', '-4',
      'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto', 'elder_sign'];
    P6F.tokenRules = {
      skull: function (st, inv) {
        var alarm = Number(inv && inv.alarmLevel) || 0;
        var hard = st.difficulty === 'hard' || st.difficulty === 'expert';
        return -(hard ? alarm : Math.max(0, Math.ceil(alarm / 2)));
      },
      cultist: 0,
      tablet: function (st) { return (st.difficulty === 'hard' || st.difficulty === 'expert') ? -4 : -3; },
      elder_thing: function (st) { return (st.difficulty === 'hard' || st.difficulty === 'expert') ? -6 : -5; }
    };
    /* 泉源钥匙 Shift：稳定面择一，不稳定面同时结算。 */
    P6F.revealAnotherToken = function (st, token, inv) {
      if (String(token) === 'cultist') {
        E.helpers.log(st, '[邪教徒]：额外揭示一枚标记。');
        return true;
      }
      var shift = st.flags.p6Shift;
      if (!shift || shift.mode !== 'both') return false;
      if (Number(shift.round) !== Number(st.round)) { st.flags.p6Shift = null; return false; }
      st.flags.p6Shift = null;
      var key = p6fWellspringKey(st);
      if (key) key.side = 'stable';
      E.helpers.log(st, '泉源钥匙（不稳定面）：本次检定额外揭示一枚并同时结算。');
      return true;
    };
    P6F.testTokenOptions = function (st, flow, inv) {
      var list = [];
      if (flow && String(flow.token) === 'elder_thing') {
        list.push({ key: 'scn:p6elf:auto', label: '[古神]：警戒 +1 自动成功' });
      }
      var shift = st.flags.p6Shift;
      if (shift && shift.mode === 'choose' && Number(shift.round) === Number(st.round)) {
        var tk2 = E.helpers.pickToken(st, (flow && flow.rng) || Math.random);
        var mod2 = E.helpers.tokenSkillMod(st, tk2, inv);
        shift.second = tk2;
        shift.secondMod = mod2;
        list.push({ key: 'scn:p6shift:second', label: '改用新标记 ' + E.helpers.tokenText(tk2) });
        list.push({ key: 'scn:p6shift:keep', label: '保留原标记 ' + E.helpers.tokenText((flow && flow.token) || 'none') });
      } else if (shift && shift.mode !== 'choose') {
        /* 不稳定面无需选择 */
      }
      return list.length ? list : null;
    };
    P6F.testTokenChoice = function (st, flow, inv, choice) {
      if (choice === 'scn:p6elf:auto') {
        flow.forceAtDifficulty = true;
        flow.total = flow.difficulty;
        E.helpers.raiseAlarm(st, inv, 1);
        E.helpers.log(st, '[古神]：警戒等级 +1，本次检定自动成功。');
        return;
      }
      var shift = st.flags.p6Shift;
      if (!shift) return;
      if (choice === 'scn:p6shift:second' && shift.second) {
        flow.token = shift.second;
        flow.mod = Number(shift.secondMod) || 0;
        flow.tokenSymbol = flow.token;
        E.helpers.log(st, '泉源钥匙：改用 ' + E.helpers.tokenText(shift.second) + ' 结算。');
      } else if (choice === 'scn:p6shift:keep') {
        E.helpers.log(st, '泉源钥匙：保留原标记。');
      } else {
        return;
      }
      st.flags.p6Shift = null;
    };
    P6F.storyAbilityFor = function (st, sa, inv) {
      if (!sa || !inv) return null;
      if (sa.key === 'p6UnlikelyInjuries') {
        return {
          label: '快速：受到 1 伤或 1 恐，本回合忽略你的伤势（每回合一次，任一调查员可触发）', cost: 0,
          can: function (s) {
            if (!inv.p6fInjury) return '你没有不幸伤势';
            if (s.flags.p6InjuryIgnoreTurn === p6fTurnKey(s)) return '本回合已用过';
            return null;
          },
          use: function (s, iv) {
            s.flags.p6InjuryIgnoreTurn = p6fTurnKey(s);
            s.pendingChoice = {
              id: 'p6inj-ignore', kind: 'custom', inv: iv.id, invName: iv.name,
              title: '忽略伤势', text: '选择承受 1 点伤害或 1 点恐惧。',
              options: [{ key: 'p6inj:damage', label: '受到 1 点伤害' }, { key: 'p6inj:horror', label: '受到 1 点恐惧' }],
              data: { kind: 'p6InjuryIgnore', invId: iv.id }
            };
            return { text: '选择代价' };
          }
        };
      }
      if (sa.key === 'p6CashCart') {
        if (String(sa.location) !== String(inv.location)) return null;
        return {
          label: '快速：移到相邻地点', cost: 0,
          can: function () { return null; },
          use: function (s) {
            var links = ((s.locations[sa.location] || {}).links || []).slice();
            if (!links.length) return { text: '没有相邻地点' };
            E.helpers.queueChoice(s, {
              id: 'p6cartmove', kind: 'custom', inv: inv.id, invName: inv.name,
              title: '现金车', text: '把现金车移动到哪一个相邻地点？',
              options: links.map(function (id) { return { key: 'p6cartmv:' + id, label: (s.locations[id] || {}).name || id }; }),
              data: { kind: 'p6CartMove', key: 'p6CashCart' }
            });
            return { text: '现金车准备移动' };
          }
        };
      }
      if (sa.key === 'p6Possibilities') {
        return {
          label: '行动：翻开可能性牌堆顶（每局一次）', cost: 1,
          can: function (s) { return s.flags.p6PossUsed ? '本局已经用过' : null; },
          use: function (s, iv) {
            s.flags.p6PossUsed = true;
            var deck = s.flags.p6PossDeck || [];
            var top = deck.shift();
            s.flags.p6PossDeck = deck;
            if (!top) return { text: '可能性牌堆已空' };
            /* 卡面「结算后把那张牌移出游戏」：写入战役移除记录。 */
            s.flags.p6CampaignRemoved = (s.flags.p6CampaignRemoved || []).concat(['88043:' + top.key]);
            p6fResolvePossibility(s, iv, top);
            return { text: '翻开可能性：' + top.name };
          }
        };
      }
      if (sa.key === 'p6WellspringKey') {
        var stable = sa.side !== 'unstable';
        return {
          label: stable ? 'Shift：下一次检定多揭示一枚并择一' : 'Shift：下一次检定同时结算两枚',
          cost: 0,
          can: function (s) {
            if (Number(s.flags.p6ShiftRound) === Number(s.round)) return '本轮已经触发过 Shift';
            return null;
          },
          use: function (s) {
            s.flags.p6ShiftRound = s.round;
            s.flags.p6Shift = { mode: stable ? 'choose' : 'both', round: s.round };
            sa.side = stable ? 'unstable' : 'stable';
            E.helpers.log(s, stable ? '泉源钥匙翻到不稳定面：下一次检定多揭示一枚并择一。' : '泉源钥匙翻到稳定面：下一次检定同时结算两枚。');
            return { text: 'Shift' };
          }
        };
      }
      return null;
    };
    function p6fMuscleReaction(st, inv, dead) {
      var inst = p6fRoleInst(inv, '88029');
      if (!inst || inst.exhausted) return;
      var practiced = p6fRolePracticed(inv, '88029');
      var others = (st.enemies || []).some(function (x) {
        if (!x || x === dead || (Number(x.health) || 0) <= 0 || !p6fCasino(x)) return false;
        if (x.location === inv.location) return true;
        /* 未习练面：所在地点「或相邻地点」还有其他赌场敌人才只降 1。 */
        return !practiced && p6fDist(st, inv.location, x.location) === 1;
      });
      inst.exhausted = true;
      var cut = others ? 1 : 2;
      E.helpers.reduceAlarm(st, inv, cut);
      E.helpers.log(st, '“肌肉”：击败赌场敌人，' + (inv.name || '调查员') + ' 的警戒降低 ' + cut + '。');
    }
    function p6fThiefPatrol(st) {
      var thief = null, inst = null;
      p6fLiving(st).forEach(function (p) {
        var i = p6fRoleInst(p, '88030');
        if (!thief && i && !i.exhausted) { thief = p; inst = i; }
      });
      if (!thief) return;
      /* 未习练面只能改相邻地点的巡逻；已习练面扩到 2 个地点以内。 */
      var range = p6fRolePracticed(thief, '88030') ? 2 : 1;
      var target = null;
      (st.enemies || []).forEach(function (e) {
        if (target || !e || !p6fCasino(e) || e.exhausted || (Number(e.health) || 0) <= 0) return;
        if (typeof e.patrolTarget !== 'function') return;
        if (p6fDist(st, thief.location, e.location) > range) return;
        target = e;
      });
      if (!target) return;
      inst.exhausted = true;
      target.p6fPatrolBack = Number(target.patrolDir) || 1;
      target.patrolDir = -(Number(target.patrolDir) || 1);
      E.helpers.log(st, '“盗贼”：' + target.name + ' 本次巡逻改为相反方向。');
    }
    function p6fDist(st, a, b) {
      if (!a || !b) return 99;
      if (a === b) return 0;
      var seen = {}, q = [[a, 0]];
      seen[a] = true;
      while (q.length) {
        var cur = q.shift();
        var loc = st.locations[cur[0]];
        if (!loc) continue;
        var links = (loc.links || []).slice();
        if (st.flags.p6VentOpen && (cur[0] === P6FL.lounge || cur[0] === P6FL.loungeB)) links.push(P6FL.guard);
        if (st.flags.p6VentOpen && cur[0] === P6FL.guard) links.push(P6FL.lounge);
        for (var i = 0; i < links.length; i++) {
          if (links[i] === b) return cur[1] + 1;
          if (!seen[links[i]]) { seen[links[i]] = true; q.push([links[i], cur[1] + 1]); }
        }
      }
      return 99;
    }
    function p6fNearest(st, locId, list) {
      var best = null, bd = 99;
      (list || []).forEach(function (e) {
        var d = p6fDist(st, locId, e.location);
        if (d < bd) { bd = d; best = e; }
      });
      return best;
    }
    function p6fTask(st, key, value) {
      st.flags.p6Tasks = st.flags.p6Tasks || {};
      if (value === false) delete st.flags.p6Tasks[key];
      else if (value === true) st.flags.p6Tasks[key] = true;
      return !!st.flags.p6Tasks[key];
    }
    function p6fTaskCount(st, keys) {
      var t = st.flags.p6Tasks || {};
      return keys.filter(function (k) { return t[k]; }).length;
    }
    var P6F_TASK1 = ['vent', 'highRoller', 'isamara', 'uniform', 'keys', 'cleaned'];
    var P6F_TASK2 = ['medallion', 'observed', 'sigil', 'schematic', 'guard', 'outOfSight', 'decoy', 'mesmerized'];
    function p6fAlarm(st, inv, n) {
      var l = E.helpers.raiseAlarm(st, inv, n);
      p6fRefreshAloof(st);
      return l;
    }
    /* 官方：警戒 ≥6 的调查员所在地点的每名赌场敌人失去冷漠（降回 5 会恢复）。 */
    function p6fRefreshAloof(st) {
      (st.enemies || []).forEach(function (e) {
        if (!e || !p6fCasino(e)) return;
        if (e.p6BaseAloof === undefined) e.p6BaseAloof = !!e.aloof;
        if (!e.p6BaseAloof) { e.aloof = false; return; }
        /* 88038 失败效果：非独特赌场敌人本回合内失去冷漠，不受警戒回落影响。 */
        if (e.aloofUntilRoundEnd === Number(st.round)) { e.aloof = false; return; }
        var loud = (st.players || []).some(function (p) {
          return !p.defeated && !p.resigned && p.location === e.location && (Number(p.alarmLevel) || 0) >= 6;
        });
        e.aloof = !loud;
      });
    }
    /* 88023 强制：调查员被淘汰（击败或撤退）时，其线索改放在「盯梢」上。 */
    function p6fStakeoutClues(st, inv) {
      var sa = (st.storyAssets || []).filter(function (a) { return a.key === 'p6Stakeout'; })[0];
      if (!sa || !inv || !(Number(inv.clues) > 0)) return;
      sa.clues = (Number(sa.clues) || 0) + (Number(inv.clues) || 0);
      E.helpers.log(st, (inv.name || '调查员') + ' 的 ' + inv.clues + ' 点线索放在「盯梢」上。');
      inv.clues = 0;
    }
    P6F.hooks.investigatorDefeated = function (st, payload) {
      var p = payload && (payload.inv || payload.investigator);
      if (p) p6fStakeoutClues(st, p);
    };
    function p6fWellspringClues(st) {
      return Math.max(0, Number(st.flags.p6WellspringClues) || 0);
    }
    /* 88022 强制：遗物室被翻开后，把时运泉源上的线索全部移到遗物室。 */
    function p6fMoveWellspringClues(st) {
      var n = p6fWellspringClues(st);
      var loc = st.locations && st.locations[P6FL.relic];
      if (!loc || !n) return;
      loc.clues = (Number(loc.clues) || 0) + n;
      st.flags.p6WellspringClues = 0;
      E.helpers.log(st, '时运泉源上的 ' + n + ' 线索移到遗物室。');
    }
    /* 幕/议程背面通用：未撤退者全部被击败并各受 1 点物理创伤。 */
    function p6fUnresignedPunish(st) {
      var hit = 0;
      p6fLiving(st).forEach(function (p) {
        if (p.resigned) return;
        p.defeated = true;
        p.trauma = p.trauma || { physical: 0, mental: 0 };
        p.trauma.physical = (Number(p.trauma.physical) || 0) + 1;
        hit += 1;
        E.helpers.log(st, (p.name || '调查员') + ' 没来得及撤退：被击败并受 1 点物理创伤。');
      });
      return hit;
    }
    function p6fTakeWellspring(st, inv) {
      st.flags.p6WellspringTaken = true;
      st.flags.p6WellspringHolder = inv.id;
      inv.p6FortuneRelic = true;
      st.storyAssets = st.storyAssets || [];
      if (!p6fWellspringKey(st)) {
        st.storyAssets.push({
          key: 'p6WellspringKey', cardId: '88045', name: '命运的泉源', global: true, side: 'stable',
          controller: inv.id, traits: '稳定'
        });
      }
      E.helpers.log(st, inv.name + ' 控制了时运泉源，并取得钥匙「命运的泉源」。');
    }
    /* ---------- 88021 金库门：翻牌决定去向，有图纸可重抽至多两次 ---------- */
    function p6fVaultDest(suit) {
      return (suit === 'c' || suit === 's') ? P6FL.guard : (suit === 'h' ? P6FL.lounge : P6FL.baccarat);
    }
    function p6fVaultResolve(st, inv, suit, rerolls) {
      if (rerolls > 0) {
        st.pendingChoice = {
          id: 'p6vault', kind: 'custom', inv: inv.id, invName: inv.name,
          title: '金库门（图纸：可重抽 ' + rerolls + ' 次）', text: '当前图标：' + p6fIconText({ suit: suit, rank: 0 }) + '，去向 ' + ((st.locations[p6fVaultDest(suit)] || {}).name || ''),
          options: [{ key: 'p6vault:keep', label: '保持这个图标' }, { key: 'p6vault:again', label: '重抽一次' }],
          data: { kind: 'p6Vault', invId: inv.id, suit: suit, rerolls: rerolls }
        };
        return;
      }
      var dest = p6fVaultDest(suit);
      inv.location = dest;
      E.helpers.log(st, inv.name + ' 穿过金库门，来到 ' + ((st.locations[dest] || {}).name || dest) + '。');
    }
    /* ---------- 88043 可能性牌堆：9 张图标，翻开后按背面列表结算 ---------- */
    var P6F_POSS = [
      { key: 'Js', suit: 's', rank: 11, name: '祈愿 The Prayer' },
      { key: 'Jh', suit: 'h', rank: 11, name: '风 The Wind' },
      { key: 'Jd', suit: 'd', rank: 11, name: '宝箱 The Chest' },
      { key: 'Jc', suit: 'c', rank: 11, name: '书卷 The Tome' },
      { key: 'Qd', suit: 'd', rank: 12, name: '斗士 The Champion' },
      { key: 'Qs', suit: 's', rank: 12, name: '利剑 The Sword' },
      { key: 'Kh', suit: 'h', rank: 13, name: '生命之血 The Lifeblood' },
      { key: 'Kc', suit: 'c', rank: 13, name: '灯 The Lamp' },
      { key: 'As', suit: 's', rank: 14, name: '恶魔之眼 The Evil Eye' }
    ];
    function p6fResolvePossibility(st, inv, card) {
      E.helpers.log(st, '可能性牌堆翻开：' + card.name + '。');
      if (card.key === 'Jh') {
        inv.actions = (Number(inv.actions) || 0) + 3;
        E.helpers.log(st, '本轮额外获得 3 个行动。');
        return;
      }
      if (card.key === 'Jd') {
        inv.resources = (Number(inv.resources) || 0) + 10;
        E.helpers.log(st, '获得 10 资源。');
        return;
      }
      if (card.key === 'Jc') {
        var pairs = [['will', 'int'], ['will', 'combat'], ['will', 'agi'], ['int', 'combat'], ['int', 'agi'], ['combat', 'agi']];
        var names = { will: '意志', int: '智力', combat: '战斗', agi: '敏捷' };
        E.helpers.queueChoice(st, {
          id: 'p6poss-tome', kind: 'custom', inv: inv.id, invName: inv.name,
          title: '书卷', text: '选择 2 项不同的技能，本局各 +1。',
          options: pairs.map(function (p) { return { key: 'p6poss:skill:' + p[0] + ':' + p[1], label: names[p[0]] + ' + ' + names[p[1]] }; }),
          data: { kind: 'p6Possibility', invId: inv.id }
        });
        return;
      }
      if (card.key === 'Qd' || card.key === 'Qs') {
        var want = card.key === 'Qd' ? /盟友/ : /道具/;
        var pool = (inv.hand || []).filter(function (id) {
          var c = E.CARDS[id];
          return c && c.type === 'asset' && want.test(String(c.traits || ''));
        });
        if (!pool.length) {
          E.helpers.log(st, '手牌里没有符合条件的支援，本效果无牌可选。');
          return;
        }
        E.helpers.queueChoice(st, {
          id: 'p6poss-pick', kind: 'custom', inv: inv.id, invName: inv.name,
          title: card.name, text: '选择一张手牌支援，本局放入场。',
          options: pool.map(function (id) { return { key: 'p6poss:play:' + id, label: (E.CARDS[id] || {}).name || id }; }),
          data: { kind: 'p6Possibility', invId: inv.id }
        });
        return;
      }
      if (card.key === 'Kh') {
        inv.damage = 0;
        inv.horror = 0;
        E.helpers.log(st, '治愈你身上所有伤害与恐惧。');
        return;
      }
      if (card.key === 'Kc') {
        var targets = [];
        (st.enemies || []).forEach(function (e) {
          if (e && !e.elite && (Number(e.health) || 0) > 0) targets.push({ key: 'p6poss:kill:' + e.id, label: '消灭 ' + e.name });
        });
        (inv.threats || []).forEach(function (t) {
          if (t && t.id) targets.push({ key: 'p6poss:threat:' + t.id, label: '移出威胁 ' + (t.name || t.id) });
        });
        if (!targets.length) {
          E.helpers.log(st, '场上没有非精英敌人或诡计可移出游戏。');
          return;
        }
        E.helpers.queueChoice(st, {
          id: 'p6poss-lamp', kind: 'custom', inv: inv.id, invName: inv.name,
          title: '灯', text: '选择一张非精英敌人或诡计，移出游戏。',
          options: targets, data: { kind: 'p6Possibility', invId: inv.id }
        });
        return;
      }
      if (card.key === 'As') {
        inv.p6EvilEye = true;
        E.helpers.log(st, '恶魔之眼：本局中你揭示的 [古神] 标记视为自动失败。');
        return;
      }
      E.helpers.log(st, '什么都没有发生。');
    }

    /* ---------- 敌人：数值、关键词与巡逻方向（顺时针 +1 / 逆时针 -1） ---------- */
    var P6F_ENEMY = {
      'oa_e_88001_88034a': { fight: 3, evade: 3, health: 3, damage: 1, horror: 1, aloof: true, patrol: true, patrolDir: 1, unique: true, traits: '人形. 赌场. 秘社. 精英' },
      'oa_e_88001_88034b': { fight: 4, evade: 3, health: 4, healthPerInvestigator: true, damage: 2, horror: 2, victory: 1, unique: true, hostileBoss: true, alarmScaling: 5, traits: '人形. 赌场. 秘社. 精英' },
      'oa_e_88001_88035a': { fight: 3, evade: 2, health: 3, damage: 2, horror: 0, aloof: true, patrol: true, patrolDir: -1, traits: '人形. 赌场' },
      'oa_e_88001_88035b': { fight: 3, evade: 2, health: 3, damage: 2, horror: 0, aloof: true, patrol: true, patrolDir: -1, traits: '人形. 赌场' },
      'oa_e_88001_88035c': { fight: 3, evade: 2, health: 3, damage: 2, horror: 0, aloof: true, patrol: true, patrolDir: 1, traits: '人形. 赌场' },
      'oa_e_88001_88036a': { fight: 2, evade: 2, health: 1, damage: 0, horror: 1, aloof: true, patrol: true, patrolDir: 1, extraActionOnReady: true, traits: '人形. 赌场' },
      'oa_e_88001_88036b': { fight: 2, evade: 2, health: 1, damage: 0, horror: 1, aloof: true, patrol: true, patrolDir: -1, extraActionOnReady: true, traits: '人形. 赌场' },
      'oa_e_88001_88037a': { fight: 3, evade: 3, health: 2, damage: 1, horror: 0, aloof: true, patrol: true, patrolDir: 1, traits: '人形. 赌场' },
      'oa_e_88001_88037b': { fight: 3, evade: 3, health: 2, damage: 1, horror: 0, aloof: true, patrol: true, patrolDir: 1, traits: '人形. 赌场' },
      'oa_e_88001_88037c': { fight: 3, evade: 3, health: 2, damage: 1, horror: 0, aloof: true, patrol: true, patrolDir: -1, traits: '人形. 赌场' }
    };
    Object.keys(P6F_ENEMY).forEach(function (k) {
      var base = E.ENEMIES[k];
      if (!base) return;
      Object.assign(base, P6F_ENEMY[k]);
      if (base.patrol) {
        base.patrolTarget = function (st, e) {
          var ring = P6F_RESTRICTED.indexOf(e.location) >= 0 ? P6F_RING_RES : P6F_RING_PUB;
          var i = ring.indexOf(e.location);
          if (i < 0) return [];
          var j = (i + (Number(e.patrolDir) < 0 ? -1 : 1) + ring.length) % ring.length;
          return [ring[j]];
        };
      }
    });

    /* ---------- 附加遭遇组：Fortune's Chosen / Plan in Shambles ---------- */
    var P6F_EXTRA = {
      'oa_e_88001_88046a': { name: '幸运之盾', fight: 2, evade: 3, health: 4, damage: 1, horror: 1, retaliate: true, patrol: true, patrolDir: -1, traits: '人形. 赌场. 秘社' },
      'oa_e_88001_88046b': { name: '幸运之盾', fight: 2, evade: 3, health: 4, damage: 1, horror: 1, retaliate: true, patrol: true, patrolDir: -1, traits: '人形. 赌场. 秘社' },
      'oa_e_88001_88047a': { name: '幸运匕首', fight: 4, evade: 2, health: 3, damage: 1, horror: 1, retaliate: true, patrol: true, patrolDir: -1, traits: '人形. 赌场. 秘社' },
      'oa_e_88001_88047b': { name: '幸运匕首', fight: 4, evade: 2, health: 3, damage: 1, horror: 1, retaliate: true, patrol: true, patrolDir: -1, traits: '人形. 赌场. 秘社' },
      'oa_e_88001_88048': { name: '次元暗影爬行者', fight: 6, evade: 2, health: 5, damage: 2, horror: 2, victory: 1, hunter: true, traits: '怪物. 超维度. 精英' },
      'oa_e_88001_88049a': { name: '次元复制体', fight: 3, evade: 3, health: 3, damage: 1, horror: 1, hunter: true, traits: '怪物. 超维度' },
      'oa_e_88001_88049b': { name: '次元复制体', fight: 3, evade: 3, health: 3, damage: 1, horror: 1, hunter: true, traits: '怪物. 超维度' },
      'oa_e_88001_88050a': { name: '次元置换者', fight: 5, evade: 3, health: 2, damage: 0, horror: 2, hunter: true, retaliate: true, traits: '怪物. 超维度' },
      'oa_e_88001_88050b': { name: '次元置换者', fight: 5, evade: 3, health: 2, damage: 0, horror: 2, hunter: true, retaliate: true, traits: '怪物. 超维度' }
    };
    Object.keys(P6F_EXTRA).forEach(function (k) {
      var def = P6F_EXTRA[k];
      E.ENEMIES[k] = Object.assign({}, def);
      if (def.patrol) {
        E.ENEMIES[k].patrolTarget = function (st, e) {
          var ring = P6F_RESTRICTED.indexOf(e.location) >= 0 ? P6F_RING_RES : P6F_RING_PUB;
          var i = ring.indexOf(e.location);
          if (i < 0) return [];
          var j = (i + (Number(e.patrolDir) < 0 ? -1 : 1) + ring.length) % ring.length;
          return [ring[j]];
        };
      }
    });

    /* ---------- 地点：类别、胜利点、线索按人数、进入成本 ---------- */
    P6F.locations[P6FL.floor].traits = '公共场所. 赌场';
    P6F.locations[P6FL.floorB].traits = '公共场所. 赌场';
    [P6FL.poker, P6FL.roulette, P6FL.baccarat, P6FL.slots, P6FL.high, P6FL.highB].forEach(function (id) {
      if (P6F.locations[id]) P6F.locations[id].traits = '公共场所. 赌场. 游戏';
    });
    [P6FL.lounge, P6FL.loungeB].forEach(function (id) {
      if (P6F.locations[id]) P6F.locations[id].traits = '公共场所. 赌场';
    });
    P6F_RESTRICTED.forEach(function (id) {
      if (P6F.locations[id]) P6F.locations[id].traits = '管制区. 赌场';
    });
    if (P6F.locations[P6FL.lounge]) P6F.locations[P6FL.lounge].victory = 1;
    if (P6F.locations[P6FL.security]) P6F.locations[P6FL.security].victory = 1;
    if (P6F.locations[P6FL.owner]) P6F.locations[P6FL.owner].victory = 1;
    if (P6F.locations[P6FL.relic]) P6F.locations[P6FL.relic].victory = 1;
    if (P6F.locations[P6FL.staff]) P6F.locations[P6FL.staff].noEnterFromLinks = true;

    /* ---------- 议程：4 段，forced 与背面结算 ---------- */
    P6F.agenda = [
      { id: '88002', cardId: '88002', doom: 8, stage: 1, label: '议程 1 · 赌场总在看着' },
      { id: '88003', cardId: '88003', doom: 5, stage: 2, label: '议程 2 · 开局手牌' },
      { id: '88004', cardId: '88004', doom: 3, stage: 3, label: '议程 3 · 转捩点' },
      { id: '88005', cardId: '88005', doom: 12, stage: 4, label: '议程 4 · 梭哈' }
    ];
    /* ---------- 幕：3 段，目标按官方 ---------- */
    P6F.act = [
      { stage: 1, cardId: '88006', name: '编织计划', label: '编织计划', clues: 0, autoAdvance: false, text: '目标：尽可能完成任务；所有未击败调查员撤退后推进。' },
      { stage: 2, cardId: '88007', name: '好戏上场', label: '好戏上场', clues: 0, autoAdvance: false, text: '目标：有调查员控制时运泉源时推进。' },
      { stage: 3, cardId: '88008', name: '出口', label: '出口', clues: 0, autoAdvance: false, text: '目标：控制时运泉源的调查员撤退后推进。' }
    ];

    /* 遭遇牌库：主组 16 张（原自动数据缺 88039c/88040a-c/88041a-c/88042a-c）。 */
    var P6F_ICON = {
      '88038a': ['s', 9], '88038b': ['d', 9], '88038c': ['s', 8], '88038d': ['d', 8],
      '88039a': ['s', 12], '88039b': ['s', 11], '88039c': ['d', 10],
      '88040a': ['d', 12], '88040b': ['d', 11], '88040c': ['d', 10],
      '88041a': ['c', 8], '88041b': ['c', 7], '88041c': ['c', 7],
      '88042a': ['c', 8], '88042b': ['c', 7], '88042c': ['c', 7]
    };
    P6F.encounters = [
      { id: '88038a', effect: 'p6fQuestioning', quantity: 1, conditionalSurge: true },
      { id: '88038b', effect: 'p6fQuestioning', quantity: 1, conditionalSurge: true },
      { id: '88038c', effect: 'p6fQuestioning', quantity: 1, conditionalSurge: true },
      { id: '88038d', effect: 'p6fQuestioning', quantity: 1, conditionalSurge: true },
      { id: '88039a', effect: 'p6fSpotlight', quantity: 1 },
      { id: '88039b', effect: 'p6fSpotlight', quantity: 1 },
      { id: '88039c', effect: 'p6fSpotlight', quantity: 1 },
      { id: '88040a', effect: 'p6fAvarice', quantity: 1 },
      { id: '88040b', effect: 'p6fAvarice', quantity: 1 },
      { id: '88040c', effect: 'p6fAvarice', quantity: 1 },
      { id: '88041a', effect: 'p6fSuspicious', quantity: 1 },
      { id: '88041b', effect: 'p6fSuspicious', quantity: 1 },
      { id: '88041c', effect: 'p6fSuspicious', quantity: 1 },
      { id: '88042a', effect: 'p6fGambler', quantity: 1 },
      { id: '88042b', effect: 'p6fGambler', quantity: 1 },
      { id: '88042c', effect: 'p6fGambler', quantity: 1 },
      { key: 'oa_e_88001_88034a', id: '88034a', quantity: 1 },
      { key: 'oa_e_88001_88035a', id: '88035a', quantity: 1 },
      { key: 'oa_e_88001_88035b', id: '88035b', quantity: 1 },
      { key: 'oa_e_88001_88035c', id: '88035c', quantity: 1 },
      { key: 'oa_e_88001_88036a', id: '88036a', quantity: 1 },
      { key: 'oa_e_88001_88036b', id: '88036b', quantity: 1 },
      { key: 'oa_e_88001_88037a', id: '88037a', quantity: 1 },
      { key: 'oa_e_88001_88037b', id: '88037b', quantity: 1 },
      { key: 'oa_e_88001_88037c', id: '88037c', quantity: 1 }
    ];
    /* 牌库顺序随机，但同一张卡必须有稳定的花色点数。 */
    function p6fIconOf(card) {
      var id = String((card && (card.id || card.cardId || card.key)) || '').replace('oa_t_88001_', '').replace('oa_e_88001_', '');
      var m = /^(880\d\d[a-d]?)$/.exec(id);
      if (m && P6F_ICON[m[1]]) return { suit: P6F_ICON[m[1]][0], rank: P6F_ICON[m[1]][1] };
      if (/88035[a-c]/.test(id)) return { suit: 'c', rank: id.slice(-1) === 'a' ? 12 : (id.slice(-1) === 'b' ? 11 : 10) };
      if (/88036/.test(id)) return { suit: 'c', rank: 9 };
      if (/88037/.test(id)) return { suit: 'h', rank: id.slice(-1) === 'a' ? 12 : (id.slice(-1) === 'b' ? 11 : 10) };
      if (/88034/.test(id)) return { suit: 'd', rank: 14 };
      return null;
    }
    function p6fDrawIcons(st, n) {
      var out = [];
      for (var i = 0; i < n; i++) {
        var card = (st.encounter.deck || []).shift();
        if (!card) break;
        st.encounter.discard = st.encounter.discard || [];
        st.encounter.discard.push(card);
        out.push({ card: card, icon: p6fIconOf(card) });
      }
      return out;
    }

    /* ---------- 遭遇效果 ---------- */
    E.registerEncounterEffect('p6fQuestioning', function (st, card, rng, inv) {
      if (!inv) return;
      var list = p6fNonUniqueCasino(st);
      if (!list.length) {
        E.helpers.log(st, '麻烦的质问：场上没有非独特赌场敌人，涌动。');
        return E.helpers.drawEncounter(st, rng, inv);
      }
      var target = p6fNearest(st, inv.location, list);
      if (target) {
        var step = E.helpers.nextStepToward(st, target.location, inv.location);
        if (step && step.step) E.helpers.enterEnemyLocation(st, target, step.step);
      }
      E.helpers.runTestThen(st, 'int', 3, rng, { inv: inv }, function (ok) {
        if (ok) return;
        /* 先记「本回合失去冷漠」，再做警戒刷新，避免刷新把冷漠又恢复。 */
        (st.enemies || []).forEach(function (e) {
          if (e.location === inv.location && p6fCasino(e) && !e.unique) e.aloofUntilRoundEnd = Number(st.round);
        });
        p6fAlarm(st, inv, 1);
      });
    });
    E.registerEncounterEffect('p6fSpotlight', function (st, card, rng, inv) {
      if (!inv) return;
      var cands = P6F_PUBLIC.concat(P6F_RESTRICTED).filter(function (id) {
        return !(st.flags.p6Spotlight || {})[id];
      });
      var best = null, bd = 99;
      cands.forEach(function (id) {
        var d = p6fDist(st, inv.location, id);
        if (d < bd) { bd = d; best = id; }
      });
      if (!best) return;
      st.flags.p6Spotlight = st.flags.p6Spotlight || {};
      st.flags.p6Spotlight[best] = true;
      E.helpers.log(st, '秘法聚光灯附到 ' + ((st.locations[best] || {}).name || best) + '。');
    });
    E.registerEncounterEffect('p6fAvarice', function (st, card, rng, inv) {
      if (!inv) return;
      st.pendingChoice = {
        id: 'p6f-avarice', kind: 'p6fAvarice', inv: inv.id, invName: inv.name,
        title: '贪得无厌', text: '你必须二选一：受到 2 点恐惧，或进行意志检定换取 2 资源。',
        options: [
          { key: 'fear', label: '受到 2 点恐惧' },
          { key: 'test', label: '意志检定（X=半个警戒等级）' }
        ],
        data: { kind: 'p6fAvarice', invId: inv.id }
      };
    });
    E.registerEncounterEffect('p6fSuspicious', function (st, card, rng, inv) {
      if (!inv) return;
      E.helpers.runTestThen(st, 'agi', 3, rng, { inv: inv }, function (ok) {
        if (ok) return;
        st.pendingChoice = {
          id: 'p6f-suspicious', kind: 'p6fSuspicious', inv: inv.id, invName: inv.name,
          title: '怀疑的目光', text: '检定失败：受到等于半个警戒等级的伤害，或警戒等级 +1。',
          options: [
            { key: 'damage', label: '受到 ' + Math.ceil((Number(inv.alarmLevel) || 0) / 2) + ' 点伤害' },
            { key: 'alarm', label: '警戒等级 +1' }
          ],
          data: { kind: 'p6fSuspicious', invId: inv.id }
        };
      });
    });
    E.registerEncounterEffect('p6fGambler', function (st, card, rng, inv) {
      if (!inv) return;
      inv.threats = inv.threats || [];
      if (inv.threats.some(function (t) { return t.cardId === '88042'; })) return;
      st.threatSeq = (Number(st.threatSeq) || 0) + 1;
      inv.threats.push({
        id: st.threatSeq, cardId: '88042', name: '赌博成瘾',
        text: '回合结束：本回合未获得资源则受到 1 点恐惧；意志 3 成功弃掉。',
        p6fGambler: true
      });
    });
    /* Plan in Shambles：次元催眠附到最近无副本的地点。 */
    E.registerEncounterEffect('p6fHypnosis', function (st, card, rng, inv) {
      if (!inv) return;
      var best = null, bd = 999;
      Object.keys(st.locations || {}).forEach(function (id) {
        var loc = st.locations[id];
        if (!loc || loc.inPlay === false) return;
        if ((st.flags.p6Hypnosis || {})[id]) return;
        var d = p6fDist(st, inv.location, id);
        if (d < bd) { bd = d; best = id; }
      });
      if (!best) return;
      st.flags.p6Hypnosis = st.flags.p6Hypnosis || {};
      st.flags.p6Hypnosis[best] = true;
      E.helpers.log(st, '次元催眠附在' + (st.locations[best].name || best) + '。');
    });
    /* 时运之选遭遇组：四张敌人卡按卡面在调查员所在地生成。 */
    var P6F_CHOSEN_KEYS = {
      '88046a': 'oa_e_88001_88046a', '88046b': 'oa_e_88001_88046b',
      '88047a': 'oa_e_88001_88047a', '88047b': 'oa_e_88001_88047b'
    };
    Object.keys(P6F_CHOSEN_KEYS).forEach(function (id) {
      E.registerEncounterEffect('p6fChosen_' + id, function (st, card, rng, inv) {
        var key = P6F_CHOSEN_KEYS[(card && card.id) || id] || P6F_CHOSEN_KEYS[id];
        var at = (inv && inv.location) || (p6fLiving(st)[0] || {}).location || P6FL.floor;
        E.helpers.spawnEnemy(st, key, at);
      });
    });
    /* 超越之握：进入威胁区，回合末结算。 */
    E.registerEncounterEffect('p6fGrip', function (st, card, rng, inv) {
      if (!inv) return;
      inv.threats = inv.threats || [];
      st.threatSeq = (Number(st.threatSeq) || 0) + 1;
      inv.threats.push({ id: st.threatSeq, cardId: '88052', name: '超越之握', text: '回合末：受到 2 点伤害，本回合每移动一次减 1，然后弃掉。', p6fGrip: true });
      inv.p6fMoveCount = 0;
    });
    /* 猎手之饥：Peril 二选一。 */
    E.registerEncounterEffect('p6fHunger', function (st, card, rng, inv) {
      if (!inv) return;
      st.pendingChoice = {
        id: 'p6f-hunger', kind: 'p6fHunger', inv: inv.id, invName: inv.name,
        title: '猎手之饥',
        text: '二选一：弃掉你控制的一个盟友（其他调查员各受 1 点恐惧），或敏捷 3，失败受 1 直接伤与 1 直接恐。',
        data: { kind: 'p6fHunger' },
        options: [{ key: 'ally', label: '弃掉盟友（其他人各 1 恐）' }, { key: 'test', label: '敏捷 3（失败 1 伤 1 恐）' }]
      };
    });

    /* ---------- 钩子 ---------- */
    P6F.hooks = P6F.hooks || {};
    /* 官方双环连接表（规则书第 15 / 26 页）。 */
    var P6F_LINKS = {};
    P6F_LINKS[P6FL.high] = [P6FL.lounge, P6FL.baccarat];
    P6F_LINKS[P6FL.lounge] = [P6FL.roulette, P6FL.high, P6FL.staff];
    P6F_LINKS[P6FL.roulette] = [P6FL.slots, P6FL.lounge];
    P6F_LINKS[P6FL.slots] = [P6FL.floor, P6FL.roulette];
    P6F_LINKS[P6FL.floor] = [P6FL.poker, P6FL.slots];
    P6F_LINKS[P6FL.poker] = [P6FL.baccarat, P6FL.floor];
    P6F_LINKS[P6FL.baccarat] = [P6FL.high, P6FL.poker];
    P6F_LINKS[P6FL.staff] = [P6FL.security, P6FL.guard, P6FL.lounge];
    P6F_LINKS[P6FL.security] = [P6FL.owner, P6FL.staff];
    P6F_LINKS[P6FL.owner] = [P6FL.vault, P6FL.security];
    P6F_LINKS[P6FL.vault] = [P6FL.counting, P6FL.owner, P6FL.relic];
    P6F_LINKS[P6FL.counting] = [P6FL.guard, P6FL.vault];
    P6F_LINKS[P6FL.guard] = [P6FL.staff, P6FL.counting];
    P6F_LINKS[P6FL.relic] = [P6FL.vault];
    P6F.hooks.setup = function (st) {
      if (st.flags.p6Part1) return p6fSetupPart1(st);
      return p6fSetupPart2(st, null);
    };
    function p6fSetupPart2(st, carryIn) {
      var carry = carryIn || st.flags.p6Carry || null;
      var keepTasks = carryIn ? (st.flags.p6Tasks || {}) : {};
      st.flags.p6Tasks = keepTasks;
      /* 第一部分的「取得员工制服」属于承接项，不在第二部分现场取得。 */
      if (carry && carry.uniform) st.flags.p6Tasks.uniform = true;
      st.flags.p6WellspringClues = carry ? (Number(carry.wellspringClues) || 0) : 7;
      st.flags.p6WellspringTaken = false;
      st.flags.p6WellspringHolder = null;
      st.flags.p6BossUnleashed = false;
      st.flags.p6BossSetAside = true;
      st.flags.p6FortuneCard = null;
      st.flags.p6Spotlight = {};
      st.flags.p6VentOpen = false;
      st.flags.p6VaultOpen = false;
      st.flags.p6RelicRevealed = false;
      st.flags.p6RelicEntered = false;
      /* 时运之选遭遇组：从零设置时整组放在一旁（员工通道翻开后才洗入）；检查点承接沿用原状态。 */
      if (!carry && !st.flags.p6ChosenShuffled) {
        st.flags.p6SetAsideChosen = ['88046a', '88046b', '88047a', '88047b'];
      }
      /* 三张「命运的恶意」故事卡同样放在一旁（第一部分设置过就沿用，未打过第一部分则此处补上）。 */
      if (!st.flags.p6SetAsideDisfavor || !st.flags.p6SetAsideDisfavor.length) {
        st.flags.p6SetAsideDisfavor = ['p6fLightsOut', 'p6fInjuries', 'p6fEntanglement'];
      }
      (st.players || []).forEach(function (p) {
        p.alarmLevel = carry ? (Number(carry.alarm) || 0) : 1;
      });
      var n = Math.max(1, (st.players || []).length);
      [P6FL.poker, P6FL.roulette, P6FL.baccarat, P6FL.slots, P6FL.high, P6FL.highB, P6FL.lounge, P6FL.loungeB,
        P6FL.security, P6FL.guard, P6FL.owner, P6FL.counting, P6FL.relic].forEach(function (id) {
        var l = st.locations[id];
        if (!l) return;
        if (id === P6FL.owner) { l.shroud = 0; return; }
        if (l.cluesFixed !== true) l.clues = Number(l.baseClues || l.clues || 0) * (id === P6FL.high || id === P6FL.highB || id === P6FL.lounge || id === P6FL.loungeB || id === P6FL.security || id === P6FL.guard ? n : 1);
      });
      /* 官方从零设置：主厅用忙碌之夜面，其余地点全部入场；平静之夜面移出。 */
      [P6FL.floorB, P6FL.highB, P6FL.loungeB].forEach(function (id) {
        if (st.locations[id]) { st.locations[id].inPlay = false; st.locations[id].revealed = false; }
      });
      Object.keys(P6FL).forEach(function (k) {
        var id = P6FL[k];
        var l = st.locations[id];
        if (!l || [P6FL.floorB, P6FL.highB, P6FL.loungeB].indexOf(id) >= 0) return;
        l.inPlay = true;
        l.revealed = true;
      });
      Object.keys(P6F_LINKS).forEach(function (id) {
        if (st.locations[id]) st.locations[id].links = P6F_LINKS[id].slice();
      });
      /* 遗物室需由金库门能力揭露，开局不在地图上。 */
      if (st.locations[P6FL.relic]) { st.locations[P6FL.relic].inPlay = false; st.locations[P6FL.relic].revealed = false; }
      /* 官方设置：1 张赌场警卫生成在高注赌桌，1 张保安队生成在赌场交谊厅；阿巴兰放在一旁。 */
      if (!(st.enemies || []).some(function (e) { return /88035a/.test(String(e.key || '')); })) {
        E.helpers.spawnEnemy(st, 'oa_e_88001_88035a', P6FL.high);
        st.flags.p6FortuneGuardSpawned = true;
      }
      if (!(st.enemies || []).some(function (e) { return /88037a/.test(String(e.key || '')); })) {
        E.helpers.spawnEnemy(st, 'oa_e_88001_88037a', P6FL.lounge);
      }
      /* 队伍角色卡：按座位轮转发放面孔/肌肉/盗贼/骗子（不可弃置、不计手牌）。 */
      p6fLiving(st).forEach(function (p, i) {
        var id = P6F_ROLE_IDS[i % P6F_ROLE_IDS.length];
        p.p6fRole = id;
        if (E.enterAssetInPlay) E.enterAssetInPlay(st, p, id, { free: true, source: 'role' });
        E.helpers.log(st, (p.name || '调查员') + ' 的角色：' + P6F_ROLE_CARDS[id].name);
      });
      st.flags.p6IsamaraTaken = false;
      st.flags.p6IsamaraMesmerized = false;
      st.flags.p6OutOfSight = false;
      st.flags.p6ShiftRound = 0;
      st.flags.p6Shift = null;
      st.storyAssets = (st.storyAssets || []).filter(function (a) { return a.key !== 'p6CashCart'; });
      /* 官方设置：只有「清空赌场」时现金车才在高注赌桌入场，否则放在一旁。 */
      var cleaned = !!(carry ? carry.cleaned : st.flags.p6CleanedHouse);
      if (cleaned) {
        st.flags.p6CleanedHouse = true;
        st.storyAssets.push({
          key: 'p6CashCart', cardId: '88033', name: '现金车', location: P6FL.high,
          health: 3, maxHealth: 3, traits: '赌场', story: true
        });
      }
      /* 88043 可能性牌堆：永久卡，牌堆 9 张洗混后置于本局。 */
      st.flags.p6PossUsed = false;
      st.flags.p6PossDeck = P6F_POSS.slice().sort(function () { return (st.rng || Math.random)() - 0.5; });
      st.storyAssets = (st.storyAssets || []).filter(function (a) { return a.key !== 'p6Possibilities'; });
      st.storyAssets.push({
        key: 'p6Possibilities', cardId: '88043', name: '可能性牌堆', global: true, story: true,
        remaining: st.flags.p6PossDeck.length
      });
    }
    /* ---------- 第一部分《盯梢》：只放公共区、平静之夜面、只跑第 1 幕 ---------- */
    function p6fSetupPart1(st) {
      var n = Math.max(1, (st.players || []).length);
      st.flags.p6Tasks = {};
      st.flags.p6Part1Done = false;
      st.flags.p6WellspringClues = 7;
      st.flags.p6WellspringTaken = false;
      st.flags.p6WellspringHolder = null;
      st.flags.p6BossUnleashed = false;
      st.flags.p6BossSetAside = false;
      st.flags.p6FortuneCard = null;
      st.flags.p6Spotlight = {};
      st.flags.p6VentOpen = false;
      st.flags.p6VaultOpen = false;
      st.flags.p6RelicRevealed = false;
      st.flags.p6RelicEntered = false;
      /* 时运之选遭遇组：第一部分开局整组放在一旁，员工通道翻开后洗入。 */
      st.flags.p6ChosenShuffled = false;
      st.flags.p6SetAsideChosen = ['88046a', '88046b', '88047a', '88047b'];
      /* 官方第一部分设置：三张「命运的恶意 / 时运不济」故事卡放在一旁（88025 / 88026 / 88027）。 */
      st.flags.p6SetAsideDisfavor = ['p6fLightsOut', 'p6fInjuries', 'p6fEntanglement'];
      (st.players || []).forEach(function (p) { p.alarmLevel = 1; });
      /* 公共区线索按人数。 */
      [P6FL.poker, P6FL.roulette, P6FL.baccarat, P6FL.slots, P6FL.highB, P6FL.loungeB].forEach(function (id) {
        var l = st.locations[id];
        if (!l) return;
        if (l.cluesFixed !== true) l.clues = Number(l.baseClues || l.clues || 0) * (id === P6FL.highB || id === P6FL.loungeB ? n : 1);
      });
      var calmPublic = [P6FL.floorB, P6FL.highB, P6FL.loungeB, P6FL.poker, P6FL.roulette, P6FL.baccarat, P6FL.slots];
      Object.keys(P6FL).forEach(function (k) {
        var id = P6FL[k];
        if (st.locations[id]) { st.locations[id].inPlay = false; st.locations[id].revealed = false; }
      });
      calmPublic.forEach(function (id) {
        if (!st.locations[id]) return;
        st.locations[id].inPlay = true;
        st.locations[id].revealed = true;
      });
      var calmLinks = {};
      calmLinks[P6FL.highB] = [P6FL.loungeB, P6FL.baccarat];
      calmLinks[P6FL.loungeB] = [P6FL.roulette, P6FL.highB];
      calmLinks[P6FL.roulette] = [P6FL.slots, P6FL.loungeB];
      calmLinks[P6FL.slots] = [P6FL.floorB, P6FL.roulette];
      calmLinks[P6FL.floorB] = [P6FL.poker, P6FL.slots];
      calmLinks[P6FL.poker] = [P6FL.baccarat, P6FL.floorB];
      calmLinks[P6FL.baccarat] = [P6FL.highB, P6FL.poker];
      Object.keys(calmLinks).forEach(function (id) { if (st.locations[id]) st.locations[id].links = calmLinks[id].slice(); });
      (st.players || []).forEach(function (p) { if (!p.defeated && !p.resigned) p.location = P6FL.floorB; });
      /* 官方：阿巴兰（红宝石戒指）在高注赌桌；赌场警卫在轮盘赌桌并附上 88024 正面。 */
      if (!p6fBoss(st)) E.helpers.spawnEnemy(st, 'oa_e_88001_88034a', P6FL.highB);
      if (!(st.enemies || []).some(function (e) { return /88035a/.test(String(e.key || '')); })) {
        var ug = E.helpers.spawnEnemy(st, 'oa_e_88001_88035a', P6FL.roulette);
        if (ug) ug.p6UniformCard = true;
        st.flags.p6FortuneGuardSpawned = true;
      }
      /* 队伍角色：单人拿 2 个，多人各 1 个。 */
      p6fLiving(st).forEach(function (p, i) {
        var id = P6F_ROLE_IDS[i % P6F_ROLE_IDS.length];
        p.p6fRole = id;
        if (E.enterAssetInPlay) E.enterAssetInPlay(st, p, id, { free: true, source: 'role' });
        if (n === 1 && E.enterAssetInPlay) {
          var extra = P6F_ROLE_IDS[(i + 1) % P6F_ROLE_IDS.length];
          if (extra !== id) E.enterAssetInPlay(st, p, extra, { free: true, source: 'role' });
        }
      });
      /* 伊莎玛拉（驻唱）在百家乐，不显眼面；「盯梢」放在赌场大厅旁。 */
      st.storyAssets = (st.storyAssets || []).filter(function (a) { return a.key !== 'p6IsamaraLounge' && a.key !== 'p6Stakeout'; });
      st.storyAssets.push({ key: 'p6IsamaraLounge', cardId: '88032', name: '伊莎玛拉·奥多涅斯（驻唱）', location: P6FL.baccarat, clues: 0, story: true });
      st.storyAssets.push({ key: 'p6Stakeout', cardId: '88023', name: '盯梢 The Stakeout', location: P6FL.floorB, clues: 0, story: true, global: true });
      st.flags.p6IsamaraConvinced = false;
      st.flags.p6IsamaraTaken = false;
      st.flags.p6IsamaraMesmerized = false;
      st.flags.p6OutOfSight = false;
      st.flags.p6ShiftRound = 0;
      st.flags.p6Shift = null;
      st.flags.p6Stash = [];
      st.flags.p6PackageUsed = false;
      st.flags.p6PackageAsset = null;
      st.flags.p6PackageAtVault = false;
      st.storyAssets = (st.storyAssets || []).filter(function (a) { return a.key !== 'p6CashCart' && a.key !== 'p6Possibilities'; });
      E.helpers.log(st, '第一部分《盯梢》：公共区已布置，阿巴兰在高注赌桌，警卫带着可偷的制服在轮盘赌桌。');
    }
    /* 第一部分结束 → 按「从 Checkpoint」布置第二部分。 */
    P6F.enterPart2 = function (st) {
      if (st.flags.p6Part1Done) return;
      st.flags.p6Part1Done = true;
      var alarmById = {};
      (st.players || []).forEach(function (p) { alarmById[p.id] = Number(p.alarmLevel) || 0; });
      /* 第一部分撤退时团队资源 ≥10/人 → 记住「清空赌场」。 */
      var teamRes = (st.players || []).reduce(function (n, p) { return n + (Number(p.resources) || 0); }, 0);
      st.flags.p6CleanedHouse = teamRes >= 10 * Math.max(1, (st.players || []).length);
      /* 检查点重排：第一部分留在场上的阿巴兰与带制服的警卫都收回，按第二部分设置重摆。 */
      st.enemies = (st.enemies || []).filter(function (e) {
        return !(/88034/.test(String(e.key || '')) || e.p6UniformCard);
      });
      p6fSetupPart2(st, { wellspringClues: Number(st.flags.p6WellspringClues) || 7, cleaned: st.flags.p6CleanedHouse });
      (st.players || []).forEach(function (p) { p.alarmLevel = E.helpers.clampAlarm ? E.helpers.clampAlarm(alarmById[p.id] || 1) : (Number(alarmById[p.id]) || 1); });
      /* 检查点：说服过她 → 翻到船员面放交谊厅；否则放在一旁。 */
      st.storyAssets = (st.storyAssets || []).filter(function (a) {
        return a.key !== 'p6IsamaraLounge' && a.key !== 'p6IsamaraCrew';
      });
      if (st.flags.p6IsamaraConvinced || (st.flags.p6Tasks || {}).isamara) {
        st.flags.p6IsamaraConvinced = true;
        p6fTask(st, 'isamara', true);
        st.storyAssets.push({ key: 'p6IsamaraCrew', cardId: '88032b', name: '伊莎玛拉（船员）', location: P6FL.lounge, story: true });
      }
      /* 官方结算：盯梢上的每 1 点线索 → 团队三选一（警戒 / 角色翻面 / 取回藏匿资产）。
         未花在线索上的藏匿资产随赌场大厅翻面留在原地，第二部分拿不到。 */
      var stake = (st.storyAssets || []).filter(function (a) { return a.key === 'p6Stakeout'; })[0];
      st.flags.p6PlanDone = false;
      st.flags.p6PlanLeft = stake ? Math.max(0, Number(stake.clues) || 0) : 0;
      if (st.flags.p6PlanLeft > 0) p6fQueuePlanChoice(st);
      else p6fFinishPlan(st);
    };
    /* 可选「翻面」的角色卡：仍在某名调查员控制下、且还没翻到已习练面。 */
    function p6fPlanRoleCands(st) {
      var out = [];
      (st.players || []).forEach(function (p) {
        if (!p || p.defeated) return;
        (p.assetInstances || []).forEach(function (a) {
          if (!a || P6F_ROLE_IDS.indexOf(String(a.id)) < 0) return;
          if (p6fRolePracticed(p, a.id)) return;
          out.push({ inv: p, id: String(a.id) });
        });
      });
      return out;
    }
    function p6fPlanChoiceObj(st) {
      var opts = [{ key: 'p6plan:alarm', label: '所有调查员警戒 -1' }];
      if (p6fPlanRoleCands(st).length) opts.push({ key: 'p6plan:role', label: '把一张角色卡翻到「已习练」面' });
      if ((st.flags.p6Stash || []).length) opts.push({ key: 'p6plan:stash', label: '取回赌场大厅下的藏匿资产（共 ' + st.flags.p6Stash.length + ' 件，一次性）' });
      var first = (p6fLiving(st)[0] || (st.players || [])[0] || {});
      return {
        id: 'p6plan', kind: 'custom', inv: first.id, invName: '团队',
        title: '盯梢结算',
        text: '盯梢上还剩 ' + (Number(st.flags.p6PlanLeft) || 0) + ' 点线索：团队选择一项。',
        options: opts,
        data: { kind: 'p6fPlan' }
      };
    }
    function p6fQueuePlanChoice(st) {
      var choice = p6fPlanChoiceObj(st);
      var ok = E.helpers.queueChoice(st, choice);
      if (!ok) {
        st.choiceQueue = st.choiceQueue || [];
        st.choiceQueue.push(choice);
      }
    }
    function p6fPlanStep(st) {
      st.flags.p6PlanLeft = Math.max(0, (Number(st.flags.p6PlanLeft) || 0) - 1);
      var stake = (st.storyAssets || []).filter(function (a) { return a.key === 'p6Stakeout'; })[0];
      if (stake) stake.clues = st.flags.p6PlanLeft;
      if (st.flags.p6PlanLeft > 0) p6fQueuePlanChoice(st);
      else p6fFinishPlan(st);
    }
    function p6fFinishPlan(st) {
      if (st.flags.p6PlanDone) return;
      st.flags.p6PlanDone = true;
      var stake = (st.storyAssets || []).filter(function (a) { return a.key === 'p6Stakeout'; })[0];
      if (stake) {
        stake.key = 'p6Heist';
        stake.cardId = '88023b';
        stake.name = '劫案 The Heist';
        stake.clues = 0;
      }
      (st.flags.p6Stash || []).forEach(function (s) {
        E.helpers.log(st, '「' + ((E.CARDS[s.card] || {}).name || s.card) + '」仍压在赌场大厅底下，这一夜没能取出来。');
      });
      st.flags.p6Stash = [];
      /* 任一调查员创伤合计 ≥6 → 需要休息，第二部分议程 2a 放 1 点毁灭。 */
      var rest = (st.players || []).some(function (p) {
        return ((Number(p.damage) || 0) + (Number(p.horror) || 0)) >= 6;
      });
      if (rest) {
        st.flags.p6NeedRest = true;
        E.helpers.addDoom(st, 1);
        E.helpers.log(st, '记住：「调查员需要时间休息」——议程 2a 放 1 点毁灭。');
      }
      (st.players || []).forEach(function (p) { p.location = P6FL.floor; });
      E.helpers.log(st, '检查点：赌场换成忙碌之夜，管制区入场，金库门与遗物室开放。');
    };
    /* 恶魔之眼 A♠：本局中该调查员揭示的古神标记视为自动失败。 */
    P6F.forceFailToken = function (st, token, inv) {
      return !!(inv && inv.p6EvilEye && (token === 'elder' || token === 'elder_sign'));
    };
    /* 88026 不幸受伤：本局每人限一次对应急行动（♥移动/♦调查/♣战斗/♠激活）。 */
    var P6F_INJURY_ACTION = { h: 'move', d: 'investigate', c: 'fight', s: 'useAsset' };
    P6F.actionGate = function (st, inv, action) {
      if (!inv || !inv.p6fInjury || !action) return null;
      /* 「直到你的回合结束」：按回合粒度忽略，而不是整轮。 */
      if (inv.p6fInjuryIgnoredTurn && inv.p6fInjuryIgnoredTurn === p6fTurnKey(st)) return null;
      var limitType = P6F_INJURY_ACTION[inv.p6fInjury];
      if (!limitType || action.type !== limitType) return null;
      var used = (inv.actionTypesThisTurn || []).filter(function (t) { return t === limitType; }).length;
      if (used < 1) return null;
      return ({ move: '移动', investigate: '调查', fight: '战斗', useAsset: '激活' })[limitType]
        + '：本回合只能进行 1 次（不幸受伤）';
    };
    /* 员工通道 88016：相邻地点的调查员作为团队一次性花费 4 线索；金库门需完成 ≥4 项劫案任务；遗物室需先被揭露。 */
    P6F.moveGate = function (st, inv, from, to, how) {
      if (!to) return null;
      var toId = String(to.id);
      if (toId === P6FL.staff) {
        /* 88016 背面：相邻地点的调查员作为团队花费「每人 4 点」线索。 */
        var need = 4 * Math.max(1, p6fLiving(st).length);
        var atDoor = p6fLiving(st).filter(function (p) { return String(p.location) === String(from && from.id); });
        var pool = atDoor.reduce(function (s, p) { return s + (Number(p.clues) || 0); }, 0);
        if (pool < need) return '进入员工通道需要相邻地点的调查员共同花费 ' + need + ' 线索（每人 4，当前 ' + pool + '）';
        var left = need;
        atDoor.forEach(function (p) {
          if (left <= 0) return;
          var take = Math.min(left, Number(p.clues) || 0);
          p.clues -= take; left -= take;
        });
        if (left > 0) p6fPayClues(st, left);
        E.helpers.log(st, '进入员工通道：共同花费 ' + need + ' 线索。');
        return null;
      }
      if (toId === P6FL.owner && !st.flags.p6Keys) {
        /* 88019 背面：除「偷到阿巴兰的钥匙」，相邻地点调查员作为团队花「每人 2 点」线索。 */
        var needO = 2 * Math.max(1, p6fLiving(st).length);
        var atDoorO = p6fLiving(st).filter(function (p) { return String(p.location) === String(from && from.id); });
        var poolO = atDoorO.reduce(function (s, p) { return s + (Number(p.clues) || 0); }, 0);
        if (poolO < needO) return '进入老板办公室需要相邻地点的调查员共同花费 ' + needO + ' 线索（每人 2，当前 ' + poolO + '）；或先偷到钥匙';
        var leftO = needO;
        atDoorO.forEach(function (p) {
          if (leftO <= 0) return;
          var takeO = Math.min(leftO, Number(p.clues) || 0);
          p.clues -= takeO; leftO -= takeO;
        });
        if (leftO > 0) p6fPayClues(st, leftO);
        E.helpers.log(st, '进入老板办公室：共同花费 ' + needO + ' 线索。');
        return null;
      }
      if (toId === P6FL.vault && p6fTaskCount(st, P6F_TASK2) < 4) {
        return '金库门打不开：需先完成至少 4 项劫案任务（当前 ' + p6fTaskCount(st, P6F_TASK2) + '）';
      }
      if (toId === P6FL.relic && !st.flags.p6RelicRevealed) {
        return '遗物室尚未揭露：需先在金库门通过检定并花费 4 线索';
      }
      /* 88051 次元催眠：离开附着的 Security 前必须过意志 3；失败取消移动并弃置。 */
      var fromId = String(from && from.id);
      if (how === 'p6Hypno' || !fromId) return null;
      if (!(st.flags.p6Hypnosis || {})[fromId]) return null;
      if (inv._p6HypnoRunning) return null;
      inv._p6HypnoRunning = true;
      E.helpers.log(st, '离开' + ((from.name) || fromId) + '前必须通过意志 3 检定（次元催眠）。');
      E.helpers.runTestThen(st, 'will', 3, st.rng || Math.random, { inv: inv }, function (ok) {
        inv._p6HypnoRunning = false;
        if (ok) {
          E.helpers.moveInvestigator(st, inv, to.id, { via: 'p6Hypno' });
          E.helpers.log(st, '你挣脱了次元催眠，顺利离开。');
          return;
        }
        delete st.flags.p6Hypnosis[fromId];
        var ex = (st.enemies || []).filter(function (e) {
          return /超维度/.test(String(e.traits || '')) && (Number(e.health) || 0) > 0;
        });
        if (ex.length) {
          ex.sort(function (a, b) { return p6fDist(st, inv.location, a.location) - p6fDist(st, inv.location, b.location); });
          var step = E.helpers.nextStepToward(st, inv.location, ex[0].location);
          if (step && step.step) E.helpers.enterEnemyLocation(st, ex[0], step.step);
        }
        E.helpers.log(st, '意志检定失败：移动取消，次元催眠被弃置' + (ex.length ? '，' + ex[0].name + ' 向你靠近。' : '。'));
      });
      return '次元催眠：离开前先结算意志 3 检定';
    };
    /* 进入地点：记录移动次数（88052 超越之握按移动次数递减伤害）。 */
    P6F.hooks.enterLocation = function (st, payload) {
      var inv = payload && payload.inv;
      if (!inv) return;
      inv.p6fMoveCount = (Number(inv.p6fMoveCount) || 0) + 1;
      /* 88039 秘法聚光灯强制：你进入附着地点后，警戒 +1。 */
      if ((st.flags.p6Spotlight || {})[inv.location]) {
        p6fAlarm(st, inv, 1);
        E.helpers.log(st, '你走进秘法聚光灯的光圈，警戒 +1。');
      }
    };
    /* 员工通道被揭露：把放在一旁的阿巴兰（失控面）生成到老板办公室，并将遭遇弃牌堆与「时运之选」遭遇组洗入牌堆。 */
    P6F.hooks.locationRevealed = function (st, payload) {
      var loc = payload && (payload.location || payload.loc);
      var id = String((loc && loc.id) || (payload && payload.id) || '');
      if (id === P6FL.relic) { p6fMoveWellspringClues(st); return; }
      if (id !== P6FL.staff) return;
      if (!p6fBoss(st)) {
        st.flags.p6BossSetAside = false;
        E.helpers.spawnEnemy(st, 'oa_e_88001_88034a', P6FL.owner);
        E.helpers.log(st, '员工通道被揭露：阿巴兰（失控）在老板办公室现身。');
      }
      if (st.flags.p6ChosenShuffled) return;
      st.flags.p6ChosenShuffled = true;
      st.encounter = st.encounter || {};
      var deck = st.encounter.deck = st.encounter.deck || [];
      var disc = st.encounter.discard || [];
      st.encounter.deck = deck.concat(disc);
      st.encounter.discard = [];
      /* 从「放在一旁的时运之选」取牌，而不是凭空生成。 */
      var aside = st.flags.p6SetAsideChosen;
      if (!aside || !aside.length) aside = ['88046a', '88046b', '88047a', '88047b'];
      var named = { '88046a': '幸运之盾', '88046b': '幸运之盾', '88047a': '幸运匕首', '88047b': '幸运匕首' };
      aside.forEach(function (code) {
        st.encounter.deck.push({ id: code, effect: 'p6fChosen_' + code, name: named[code] || code });
      });
      st.flags.p6SetAsideChosen = [];
      if (E.helpers.shuffle) E.helpers.shuffle(st.encounter.deck);
      E.helpers.log(st, '遭遇弃牌堆与放在一旁的时运之选遭遇组已洗入遭遇牌堆。');
    };
    /* 警戒 ≥6 的即时效果：每名赌场敌人在「警戒 6+ 调查员所在地点」失去冷漠。 */
    /* 88048 次元暗影爬行者：同一阶段内同一调查员连续两次同类型行动后，
       ready 且未交战时朝该调查员移动一步（每回合一次）。 */
    P6F.hooks.actionPerformed = function (st, payload) {
      var inv = payload && payload.inv;
      if (!inv || !payload.type) return;
      var same = inv.p6ActType === payload.type && inv.p6ActPhase === st.phase;
      inv.p6ActType = payload.type;
      inv.p6ActPhase = st.phase;
      if (!same) return;
      var sh = (st.enemies || []).filter(function (e) { return /88048/.test(String(e.key || '')); })[0];
      if (!sh || sh.exhausted || sh.engaged || sh.health <= 0) return;
      if (sh.p6ShamblerRound === Number(st.round)) return;
      var step = E.helpers.nextStepToward(st, sh.location, inv.location);
      if (!step || !step.step) return;
      sh.p6ShamblerRound = Number(st.round);
      E.helpers.enterEnemyLocation(st, sh, step.step);
      E.helpers.log(st, sh.name + ' 循着重复的动作气息靠近 ' + inv.name + '。');
    };
    /* 议程强制：敌人阶段开始，与 ready 赌场敌人同地点 → +1；击败赌场敌人 → +1。 */
    P6F.hooks.enemyPhaseStart = function (st) {
      if (st.phase === 'ended') return;
      p6fRefreshAloof(st);
      (st.enemies || []).forEach(function (e) {
        if (!p6fCasino(e) || e.exhausted) return;
        p6fAt(st, e.location).forEach(function (p) { p6fAlarm(st, p, 1); });
      });
      p6fThiefPatrol(st);
    };
    P6F.hooks.enemyDefeated = function (st, payload) {
      var e = payload && payload.enemy;
      if (!e || st.phase === 'ended') return;
      var who = (st.players || []).filter(function (p) { return p.id === (payload && payload.inv); })[0];
      if (who && p6fCasino(e)) p6fMuscleReaction(st, who, e);
      if (p6fCasino(e)) {
        if (who) p6fAlarm(st, who, 1);
      }
      if (/88034a/.test(String(e.key || '')) && !st.flags.p6BossUnleashed) {
        st.flags.p6BossUnleashed = true;
        E.helpers.spawnEnemy(st, 'oa_e_88001_88034b', P6FL.relic);
        E.helpers.log(st, '阿巴兰撕下伪装，在遗物室现出真身。');
      }
    };
    /* 议程推进背面。 */
    P6F.hooks.agendaAdvanced = function (st, payload) {
      if (!payload || st.phase === 'ended') return;
      var stage = Number(payload.stage) || 0;
      if (stage === 1) {
        if (st.flags.p6Part1 && !st.flags.p6Part1Done) {
          /* 第一部分议程 1 翻面 = 结算 1：没撤退的人警戒 +2，直接进检查点。 */
          st.flags.p6Resolution = 1;
          (st.players || []).forEach(function (p) { if (p && !p.resigned) p6fAlarm(st, p, 2); });
          E.helpers.log(st, '你们被“请”出了赌场：没撤退的人警戒 +2。');
          P6F.enterPart2(st);
          return;
        }
        if (p6fRes(st) >= 10 * Math.max(1, p6fLiving(st).length)) {
          st.flags.p6CleanedHouse = true;
          p6fTask(st, 'cleaned', true);
          E.helpers.endGame(st, 'win', '你们把赌场赢了个精光，带着情报离开。');
        }
      } else if (stage === 2) {
        if (E.ENEMIES['oa_e_88001_88048']) E.helpers.spawnEnemy(st, 'oa_e_88001_88048', P6FL.roulette);
        /* 洗入 Plan in Shambles 三张诡计。 */
        st.encounter = st.encounter || {};
        st.encounter.deck = st.encounter.deck || [];
        [['88051a', 'p6fHypnosis', '次元催眠'], ['88052a', 'p6fGrip', '超越之握'], ['88053a', 'p6fHunger', '猎手之饥']].forEach(function (x) {
          st.encounter.deck.push({ id: x[0], effect: x[1], name: x[2] });
        });
        if (E.helpers.shuffle) E.helpers.shuffle(st.encounter.deck);
        (st.players || []).forEach(function (p) { if (!p.defeated) p6fAlarm(st, p, 1); });
        E.helpers.log(st, '轮盘连续三次红 19，Plan in Shambles 混入遭遇牌库，次元暗影爬行者出现在轮盘赌桌。');
      } else if (stage === 3) {
        /* 88004 背面：把放在一旁的三张「命运的恶意」洗混，随机抽 1 张结算。 */
        var picks = (st.flags.p6SetAsideDisfavor || []).slice();
        if (!picks.length) picks = ['p6fLightsOut', 'p6fInjuries', 'p6fEntanglement'];
        var pick = picks[Math.floor((st.rng || Math.random)() * picks.length) % picks.length];
        st.flags.p6FortuneCard = pick;
        st.flags.p6SetAsideDisfavor = (st.flags.p6SetAsideDisfavor || []).filter(function (k) { return k !== pick; });
        E.helpers.log(st, '命运的恶意降临：' + ({ p6fLightsOut: '灯火熄灭', p6fInjuries: '不幸受伤', p6fEntanglement: '私人纠葛' })[pick]);
        st.storyAssets = (st.storyAssets || []).filter(function (a) {
          return a.key !== 'p6LightsOutCard' && a.key !== 'p6UnlikelyInjuries' && a.key !== 'p6EntangleCard';
        });
        if (pick === 'p6fLightsOut') {
          st.flags.p6LightsOut = true;
          P6F_PUBLIC.concat(P6F_RESTRICTED).forEach(function (id) {
            var gl = st.locations[id];
            if (!gl || gl.inPlay === false) return;
            gl.lightsOut = true;
            /* 官方：每个地点放 1 个伤害标记；有标记的地点没有灯。 */
            gl.damage = (Number(gl.damage) || 0) + 1;
          });
          st.storyAssets.push({ key: 'p6LightsOutCard', cardId: '88025', name: '灯火熄灭 · 命运的恶意', global: true, story: true });
        } else if (pick === 'p6fInjuries') {
          st.flags.p6LightsOut = false;
          var suits = { h: '移动', d: '调查', c: '战斗', s: '激活' };
          (st.players || []).forEach(function (p) {
            if (p.defeated) return;
            var d = st.encounter.deck.pop();
            var suit = d && d.icon && d.icon.suit ? d.icon.suit : 'h';
            p.p6fInjury = suit;
            p.p6fInjuryIgnoredTurn = null;
            E.helpers.log(st, p.name + ' 的不幸伤势：每回合只能进行 1 次' + suits[suit] + '行动。');
          });
          st.storyAssets.push({
            key: 'p6UnlikelyInjuries', cardId: '88026', name: '不幸受伤 · 命运的恶意', global: true, story: true
          });
        } else {
          st.flags.p6LightsOut = false;
          st.flags.p6Entangled = { on: true, horror: 0 };
          st.storyAssets.push({
            key: 'p6EntangleCard', cardId: '88027', name: '私人纠葛 · 命运的恶意',
            location: P6FL.owner, horror: 0, story: true
          });
          E.helpers.log(st, '私人纠葛附在老板办公室：敌人阶段结束时累积恐惧，满 6 点爆发。');
        }
        (st.players || []).forEach(function (p) { if (!p.defeated) p6fAlarm(st, p, 1); });
      } else if (stage === 4) {
        p6fUnresignedPunish(st);
        E.helpers.endGame(st, 'lose', '赌场清场，你们被押进后巷。（→R3）');
      }
    };
    /* 幕推进背面。 */
    P6F.hooks.actAdvanced = function (st, payload) {
      if (!payload || st.phase === 'ended') return;
      var stage = Number(payload.stage) || 0;
      if (st.flags.p6Part1 && !st.flags.p6Part1Done && (stage === 1 || Number(payload.from) === 1)) {
        st.flags.p6Resolution = st.flags.p6Resolution || 2;
        P6F.enterPart2(st); return;
      }
      if (stage === 1) {
        (st.players || []).forEach(function (p) { if (p.defeated) p6fAlarm(st, p, 2); });
        if (p6fRes(st) >= 10 * Math.max(1, p6fLiving(st).length)) {
          st.flags.p6CleanedHouse = true;
          p6fTask(st, 'cleaned', true);
          E.helpers.endGame(st, 'win', '你们满载而归。');
        }
      } else if (stage === 2) {
        var boss = p6fBoss(st);
        if (boss && /88034a/.test(String(boss.key || ''))) {
          st.flags.p6BossUnleashed = true;
          E.helpers.spawnEnemy(st, 'oa_e_88001_88034b', P6FL.relic);
          st.enemies = (st.enemies || []).filter(function (x) { return x !== boss; });
          E.helpers.log(st, '阿巴兰翻面，出现在遗物室。');
        } else if (boss && /88034b/.test(String(boss.key || ''))) {
          boss.location = P6FL.relic;
          E.helpers.log(st, '失控的阿巴兰被引到遗物室。');
        } else if (!boss && (st.victoryDisplay || []).some(function (v) { return /88034/.test(String(v.id || '')); })) {
          /* 阿巴兰已在胜利展示区：天花板塌落，每人敏捷 3，失败 2 伤害。 */
          p6fLiving(st).forEach(function (p) {
            E.helpers.runTestThen(st, 'agi', 3, st.rng || Math.random, { inv: p }, function (ok) {
              if (!ok) E.helpers.takeDamage(st, p, 2, { direct: true });
            });
          });
        }
      } else if (stage === 3) {
        /* 88008 正面：所有赌场敌人失去冷漠与巡逻，获得猎手与「猎物：控制时运泉源者」。 */
        (st.enemies || []).forEach(function (e) {
          if (!e || !p6fCasino(e)) return;
          e.aloof = false;
          e.patrol = false;
          e.hunter = true;
          e.p6PreyHolder = true;
        });
        E.helpers.log(st, '赌场里的敌人不再装作若无其事，全部朝泉源持有者扑来。');
        p6fUnresignedPunish(st);
        E.helpers.endGame(st, 'win', '你带着时运泉源冲出了赌场；没撤退的人被留在了里面。（→R1）');
      }
    };
    P6F.hooks.investigatorResigned = function (st, payload) {
      var p = payload && payload.inv;
      if (!p || st.phase === 'ended') return;
      p6fStakeoutClues(st, p);
      if (st.act.stage === 1 && p6fLiving(st).length === 0) {
        E.helpers.advanceAct(st);
      } else if (st.act.stage === 2 && st.flags.p6WellspringHolder === p.id) {
        E.helpers.advanceAct(st);
      } else if (st.act.stage === 3 && st.flags.p6WellspringHolder === p.id) {
        /* 88008 背面：泉源持有者撤退 → 其余未撤退者被击败并各受 1 点物理创伤（→R1）。 */
        p6fUnresignedPunish(st);
        E.helpers.endGame(st, 'win', '你带着时运泉源冲出了赌场；没撤退的人被留在了里面。（→R1）');
      }
    };
    /* 触发游戏地点能力后：从时运泉源移除线索（得资源则 2）。 */
    P6F.hooks.resourceGained = function (st, payload) {
      var inv = payload && payload.inv;
      if (!inv || !payload.fromGame) return;
      if (!st.flags.p6WellspringTaken) {
        st.flags.p6WellspringClues = Math.max(0, p6fWellspringClues(st) - 2);
      }
    };
    /* 幸运之盾取消 1 伤；幸运匕首按 ♣ 加伤。 */
    P6F.hooks.enemyWouldDamage = function (st, payload) {
      var e = payload && payload.enemy;
      var amount = Number(payload && payload.amount) || 0;
      if (!e || amount <= 0) return;
      if (/88046/.test(String(e.key || ''))) {
        var top = (st.encounter.deck || []).pop();
        var suit = top && top.icon && top.icon.suit;
        if (suit === 'h') {
          E.helpers.log(st, '幸运之盾借红桃护身，取消 1 点伤害。');
          return { cancel: 1 };
        }
        return;
      }
      if (/88047/.test(String(e.key || '')) && payload.source === 'attack') {
        var bonus = 0;
        for (var i = 0; i < 2; i++) {
          var c = (st.encounter.deck || []).pop();
          if (c && c.icon && c.icon.suit === 'c') bonus += 1;
        }
        if (bonus > 0) {
          E.helpers.log(st, '幸运匕首的诅咒：本次攻击 +' + bonus + ' 伤害。');
          return { bonus: bonus };
        }
      }
    };
    P6F.hooks.alarmRaised = function (st, payload) {
      var inv = payload && payload.inv;
      if (!inv) return;
      p6fRefreshAloof(st);
      var boss = p6fBoss(st);
      if (boss && Number(inv.alarmLevel) >= 5) boss.hunter = true;
      (st.enemies || []).forEach(function (e) {
        if (/88035[abc]/.test(String(e.key || ''))) {
          if (e.location === inv.location) E.helpers.takeDamage(st, inv, 1, { direct: true });
        }
      });
    };
    P6F.hooks.playerTurnEnd = function (st, payload) {
      var inv = payload && payload.inv;
      if (!inv) return;
      (inv.threats || []).slice().forEach(function (t) {
        if (!t.p6fGambler) return;
        if (!inv.p6fGainedResource) E.helpers.takeHorror(st, inv, 1);
        E.helpers.runTestThen(st, 'will', 3, st.rng || Math.random, { inv: inv }, function (ok) {
          if (ok) inv.threats = (inv.threats || []).filter(function (x) { return x !== t; });
        });
        inv.p6fGainedResource = false;
      });
      /* 超越之握：本回合每移动一次减 1 伤。 */
      (inv.threats || []).slice().forEach(function (t) {
        if (!t.p6fGrip) return;
        var dmg = Math.max(0, 2 - (Number(inv.p6fMoveCount) || 0));
        if (dmg > 0) E.helpers.takeDamage(st, inv, dmg, { direct: true });
        inv.threats = inv.threats.filter(function (x) { return x !== t; });
        inv.p6fMoveCount = 0;
        E.helpers.log(st, '超越之握收紧后消散。');
      });
    };
    /* 混沌标记副作用：[邪教徒] 失败警戒 +1、[石板] 失败最近敌人向你靠近一次。 */
    P6F.hooks.testResolved = function (st, payload) {
      if (!payload || !payload.inv) return;
      var inv = payload.inv;
      var tokens = [payload.token, payload.token2];
      var hard = st.difficulty === 'hard' || st.difficulty === 'expert';
      if (!payload.success && tokens.indexOf('cultist') >= 0) {
        E.helpers.raiseAlarm(st, inv, 1);
        E.helpers.log(st, '[邪教徒]：检定失败，' + (inv.name || '调查员') + ' 的警戒等级 +1。');
      }
      /* 标准面：失败才移动；困难/专家面：无论成败都移动。 */
      if (tokens.indexOf('tablet') >= 0 && (hard || !payload.success)) {
        var list = (st.enemies || []).filter(function (e) { return e && (Number(e.health) || 0) > 0; });
        if (!list.length) return;
        list.sort(function (a, b) { return p6fDist(st, inv.location, a.location) - p6fDist(st, inv.location, b.location); });
        var step = E.helpers.nextStepToward(st, inv.location, list[0].location);
        if (step && step.step) {
          E.helpers.enterEnemyLocation(st, list[0], step.step);
          E.helpers.log(st, '[石板]：' + list[0].name + ' 向你靠近一次。');
        }
      }
      /* 88020 反应：成功调查会计室并超过难度 2 点以上 → 获得 2 资源（每回合一次）。 */
      if (payload.stat === 'int' && payload.success && Number(payload.successBy) >= 2
        && String(inv.location) === P6FL.counting && inv.p6CountRound !== Number(st.round)) {
        inv.p6CountRound = Number(st.round);
        inv.resources = (Number(inv.resources) || 0) + 2;
        if (E.helpers.log) E.helpers.log(st, inv.name + ' 在会计室多找到了 2 资源。');
      }
    };
    /* 次元复制体：受到伤害后牌库顶面朝下成为 1/1/1/1/1 敌人。 */
    P6F.hooks.enemyDamaged = function (st, payload) {
      var e = payload && payload.enemy;
      if (!e || !/88049/.test(String(e.key || ''))) return;
      var inv = payload.inv || (st.players || [])[0];
      if (!inv || !(inv.deck || []).length) return;
      inv.deck.pop();
      st.enemies = st.enemies || [];
      st.enemySeq = (Number(st.enemySeq) || 0) + 1;
      st.enemies.push({
        id: 'p6fshadow' + st.enemySeq, key: 'oa_e_88001_shadow', name: '次元投影',
        fight: 1, evade: 1, health: 1, maxHealth: 1, damage: 1, horror: 1,
        location: inv.location, engaged: true, engagedWith: inv.id, exhausted: false,
        traits: '怪物. 超维度'
      });
      E.helpers.log(st, '一张面朝下的牌从次元复制体中分裂出来。');
    };
    /* 次元置换者：生成时弃掉最近无遭遇卡的非独特赌场敌人并顶替。 */
    P6F.hooks.enemySpawned = function (st, payload) {
      var e = payload && payload.enemy;
      if (!e || !/88050/.test(String(e.key || ''))) return;
      var cands = p6fNonUniqueCasino(st).filter(function (x) {
        return x !== e && !(x.attachments && x.attachments.length);
      });
      if (!cands.length) { e.surge = true; return; }
      var base = (st.inv && st.inv.location) || (st.players[0] && st.players[0].location);
      cands.sort(function (a, b) { return p6fDist(st, base, a.location) - p6fDist(st, base, b.location); });
      var target = cands[0];
      e.location = target.location;
      st.enemies = (st.enemies || []).filter(function (x) { return x !== target; });
      E.helpers.log(st, '次元置换者顶替了' + (target.name || '赌场敌人') + '。');
    };
    /* 包裹投递：携带包裹的敌人进入金库门 → 选一名调查员从牌库找一张盟友/道具，面朝下压在金库门下。 */
    P6F.hooks.enemyEnterLocation = function (st, payload) {
      var e = payload && payload.enemy;
      if (!e || !e.p6Package) return;
      if (String(payload.to) !== P6FL.vault) return;
      e.p6Package = false;
      st.enemies = (st.enemies || []).filter(function (x) { return x !== e; });
      st.flags.p6PackageAtVault = true;
      var pools = p6fLiving(st).filter(function (p) {
        return (p.deck || []).some(function (cid) {
          var c = E.CARDS[cid] || {};
          return c.type === 'asset' && /盟友|道具|Ally|Item/.test(String(c.traits || c.real_traits || ''));
        });
      });
      if (!pools.length) {
        E.helpers.log(st, '包裹已送达金库门，但无人带着可用的盟友/道具。');
        return;
      }
      st.pendingChoice = {
        id: 'p6f-package', kind: 'p6fPackage', inv: (st.inv && st.inv.id) || pools[0].id,
        invName: (st.inv && st.inv.name) || pools[0].name,
        title: '包裹已送达', text: '选择一名调查员，从其牌库找一张盟友或道具，面朝下压在金库门下。',
        data: { kind: 'p6fPackage' },
        options: pools.map(function (p) { return { key: p.id, label: p.name || p.id }; })
      };
      E.helpers.log(st, '诱饵包裹送达金库门，包裹已被取走。');
    };
    /* 选择结算：恢复供电 / 猎手之饥。 */
    P6F.hooks.choiceResolved = function (st, payload) {
      var data = payload && payload.data;
      if (!data || !data.kind) return;
      var pick = Array.isArray(payload.choice) ? payload.choice[0] : payload.choice;
      if (data.kind === 'p6fPlan') {
        if (pick === 'p6plan:alarm') {
          (st.players || []).forEach(function (p) { if (!p.defeated) E.helpers.reduceAlarm(st, p, 1); });
          E.helpers.log(st, '盯梢线索：所有调查员的警戒降低 1。');
          p6fPlanStep(st);
          return;
        }
        if (pick === 'p6plan:role') {
          var cands = p6fPlanRoleCands(st);
          if (!cands.length) { p6fPlanStep(st); return; }
          var ropts = cands.map(function (c, i) {
            return { key: 'p6plan:role:' + i, label: (c.inv.name || c.inv.id) + '：' + ((E.CARDS[c.id] || {}).name || c.id) };
          });
          var roleChoice = {
            id: 'p6plan-role', kind: 'custom', inv: data.inv, invName: '团队',
            title: '把角色翻到「已习练」面',
            text: '选择一名调查员控制下的一张角色卡。',
            options: ropts,
            data: { kind: 'p6fPlanRole', cands: cands.map(function (c) { return { invId: c.inv.id, id: c.id }; }) }
          };
          if (!E.helpers.queueChoice(st, roleChoice)) {
            st.choiceQueue = st.choiceQueue || [];
            st.choiceQueue.push(roleChoice);
          }
          return;
        }
        if (pick === 'p6plan:stash') {
          (st.flags.p6Stash || []).forEach(function (s) {
            var owner = (st.players || []).filter(function (p) { return p.id === s.owner; })[0];
            if (!owner || !s.card) return;
            owner.hand = owner.hand || [];
            if (owner.hand.indexOf(s.card) < 0) owner.hand.push(s.card);
          });
          E.helpers.log(st, '盯梢线索：你们从赌场大厅底下取出面朝下的藏匿资产，各自的资产放回主人起始手牌。');
          st.flags.p6Stash = [];
          p6fPlanStep(st);
          return;
        }
        p6fPlanStep(st);
        return;
      }
      if (data.kind === 'p6fPlanRole') {
        var rm = /^p6plan:role:(\d+)$/.exec(String(pick || ''));
        var rc = rm && (data.cands || [])[Number(rm[1])];
        if (rc) {
          var ri = (st.players || []).filter(function (p) { return p.id === rc.invId; })[0];
          if (ri && p6fFlipRolePracticed(st, ri, rc.id)) {
            E.helpers.log(st, '盯梢线索：' + (ri.name || '调查员') + ' 的角色卡翻到「已习练」面。');
          }
        }
        p6fPlanStep(st);
        return;
      }
      if (data.kind === 'p6Stash') {
        var si = (st.players || []).filter(function (p) { return p.id === data.invId; })[0];
        var m = /^p6stash:(\d+)$/.exec(String(pick || ''));
        if (!si || !m) return;
        var c = (data.cands || [])[Number(m[1])];
        if (!c) return;
        p6fStashTake(st, si, c);
        return;
      }
      if (data.kind === 'p6fPower') {
        var pub = pick === 'public';
        var cleared = 0;
        var group = pub ? P6F_PUBLIC : P6F_RESTRICTED;
        group.forEach(function (lid) {
          var gl = st.locations[lid];
          if (!gl) return;
          if (gl.lightsOut) gl.lightsOut = false;
          if (Number(gl.damage) > 0) { gl.damage = Math.max(0, Number(gl.damage) - 1); cleared++; }
        });
        if (!Object.keys(st.locations || {}).some(function (id) { return st.locations[id] && st.locations[id].lightsOut; })) {
          st.flags.p6LightsOut = false;
        }
        E.helpers.log(st, (pub ? '主厅' : '员工区') + '恢复供电，移除 ' + cleared + ' 个地点伤害标记。');
      } else if (data.kind === 'p6fPackage') {
        var carrier = (st.players || []).filter(function (p) { return p.id === pick; })[0];
        if (!carrier) return;
        var foundId = (carrier.deck || []).filter(function (cid) {
          var c = E.CARDS[cid] || {};
          return c.type === 'asset' && /盟友|道具|Ally|Item/.test(String(c.traits || c.real_traits || ''));
        })[0];
        if (!foundId) { E.helpers.log(st, '这名调查员的牌库没有盟友或道具。'); return; }
        carrier.deck = (carrier.deck || []).filter(function (cid) { return cid !== foundId; });
        st.flags.p6PackageAsset = { invId: carrier.id, cardId: foundId };
        p6fTask(st, 'decoy', true);
        E.helpers.log(st, (E.CARDS[foundId] && E.CARDS[foundId].name) || foundId + ' 已面朝下压在金库门下。');
      } else if (data.kind === 'p6fHunger') {
        var inv = (st.players || []).filter(function (p) { return p.id === payload.invId || p.id === payload.inv; })[0];
        if (!inv) return;
        if (pick === 'ally') {
          var ally = (inv.assets || []).filter(function (a) { return /盟友/.test(String(a.type || a.traits || '')); })[0];
          if (ally) inv.assets = inv.assets.filter(function (a) { return a !== ally; });
          (st.players || []).forEach(function (p) { if (p !== inv && !p.defeated) E.helpers.takeHorror(st, p, 1); });
          E.helpers.log(st, '弃掉盟友，其他人各自承受 1 点恐惧。');
        } else {
          E.helpers.runTestThen(st, 'agi', 3, st.rng || Math.random, { inv: inv }, function (ok) {
            if (ok) return;
            E.helpers.takeDamage(st, inv, 1, { direct: true });
            E.helpers.takeHorror(st, inv, 1, { direct: true });
          });
        }
      } else if (data.kind === 'p6fAvarice') {
        var av = (st.players || []).filter(function (p) { return p.id === data.invId; })[0];
        if (!av) return;
        if (pick === 'fear') {
          E.helpers.takeHorror(st, av, 2, { direct: true });
          return;
        }
        var diff = Math.ceil((Number(av.alarmLevel) || 0) / 2);
        E.helpers.runTestThen(st, 'will', diff, st.rng || Math.random, { inv: av }, function (ok) {
          if (ok) {
            av.resources = (Number(av.resources) || 0) + 2;
            E.helpers.log(st, '你顶住了诱惑：获得 2 资源。');
            return;
          }
          E.helpers.takeHorror(st, av, 2, { direct: true });
          E.helpers.raiseAlarm(st, av, 1);
        });
      } else if (data.kind === 'p6fSuspicious') {
        var sg = (st.players || []).filter(function (p) { return p.id === data.invId; })[0];
        if (!sg) return;
        if (pick === 'damage') {
          var dmg = Math.ceil((Number(sg.alarmLevel) || 0) / 2);
          E.helpers.log(st, '怀疑的目光：受到 ' + dmg + ' 点伤害。');
          E.helpers.takeDamage(st, sg, dmg, { direct: true });
        } else {
          E.helpers.raiseAlarm(st, sg, 1);
        }
      } else if (data.kind === 'p6CartWard') {
        var cw = (st.players || []).filter(function (p) { return p.id === data.invId; })[0];
        var foe = (st.enemies || []).filter(function (e) { return e.id === data.enemyId; })[0];
        if (!cw) return;
        if (pick === 'p6cart:yes') {
          p6fCashDamage(st, 1);
          cw.p6CashWardRound = Number(st.round);
          cw.p6CashWardLoc = cw.location;
          E.helpers.log(st, '现金车挡下了交战：本轮此地的敌人不能与' + (cw.name || '调查员') + '交战。');
        } else if (foe && foe.location === cw.location) {
          foe.engagedWith = (foe.engagedWith || []).concat([cw.id]);
          foe.engaged = true;
          E.helpers.log(st, foe.name + ' 与' + (cw.name || '调查员') + '正常交战。');
        }
      } else if (data.kind === 'p6IsamaraHold') {
        var held = (st.enemies || []).filter(function (e) { return 'p6isa:' + e.id === pick; })[0];
        if (!held) return;
        held.cannotMove = true;
        held.p6HeldBy = data.holder || '88044';
        E.helpers.log(st, '伊莎玛拉锁定 ' + held.name + '：直到她就绪前不能移动。');
      } else if (data.kind === 'p6CartMove') {
        var mt = /^p6cartmv:(.+)$/.exec(String(pick || ''));
        var cart = p6fCashCart(st);
        if (!cart || !mt) return;
        if (st.locations[mt[1]]) {
          cart.location = mt[1];
          E.helpers.log(st, '现金车移动到 ' + ((st.locations[mt[1]] || {}).name || mt[1]) + '。');
        }
      } else if (data.kind === 'p6Grifter') {
        var gi = (st.players || []).filter(function (p) { return p.id === data.invId; })[0];
        if (!gi) return;
        if (pick === 'p6grit:skip') { p6fGameSettle(st, gi, data.baseGain); return; }
        var ginst = p6fRoleInst(gi, '88031');
        if (ginst) ginst.exhausted = true;
        if (pick === 'p6grit:calm') {
          E.helpers.reduceAlarm(st, gi, 1);
          p6fGameSettle(st, gi, data.baseGain);
          return;
        }
        p6fAlarm(st, gi, 1);
        if (pick === 'p6grit:pair' && data.pair && data.pair.length === 2) {
          E.helpers.log(st, '“骗子”：把两张已弃置图标改为 ' + data.pair.map(p6fIconText).join(' / ') + '。');
          p6fGameSettle(st, gi, data.pairGain);
          return;
        }
        var chIcon = { suit: data.suit, rank: Number(data.rank) || 0 };
        E.helpers.log(st, '“骗子”：把一张已弃置图标改为 ' + p6fIconText(chIcon) + '。');
        p6fGameSettle(st, gi, data.bestGain);
      } else if (data.kind === 'p6Possibility') {
        var pi = (st.players || []).filter(function (p) { return p.id === data.invId; })[0];
        if (!pi) return;
        var sk = /^p6poss:skill:(will|int|combat|agi):(will|int|combat|agi)$/.exec(String(pick || ''));
        if (sk) {
          pi.stats = pi.stats || {};
          [sk[1], sk[2]].forEach(function (k) { pi.stats[k] = (Number(pi.stats[k]) || 0) + 1; });
          E.helpers.log(st, '书卷：本局技能 +1（' + sk[1] + ' / ' + sk[2] + '）。');
          return;
        }
        var pl = /^p6poss:play:(.+)$/.exec(String(pick || ''));
        if (pl) {
          var playId = pl[1];
          var hand = pi.hand || [];
          var hidx = hand.indexOf(playId);
          if (hidx >= 0) hand.splice(hidx, 1);
          E.helpers.enterAssetInPlay(st, pi, playId, { free: true });
          E.helpers.log(st, '可能性：' + ((E.CARDS[playId] || {}).name || playId) + ' 直接入场。');
          return;
        }
        var kl = /^p6poss:kill:(.+)$/.exec(String(pick || ''));
        if (kl) {
          var kf = (st.enemies || []).filter(function (e) { return e.id === kl[1]; })[0];
          if (!kf) return;
          st.enemies = (st.enemies || []).filter(function (e) { return e !== kf; });
          E.helpers.log(st, '灯：' + kf.name + ' 被移出游戏。');
          return;
        }
        var th = /^p6poss:threat:(.+)$/.exec(String(pick || ''));
        if (th) {
          pi.threats = (pi.threats || []).filter(function (t) { return !t || t.id !== th[1]; });
          E.helpers.log(st, '灯：一张诡计被移出游戏。');
        }
      } else if (data.kind === 'p6Observe') {
        var oi = (st.players || []).filter(function (p) { return p.id === data.invId; })[0];
        var on = Math.max(1, Math.min(3, Number(String(pick || '').split(':')[1]) || 1));
        var od = p6fDrawIcons(st, on);
        var oranks = p6fRanks(od);
        var enemyRanks2 = (st.enemies || []).map(function (e) { return p6fIconOf(e) ? p6fIconOf(e).rank : 0; });
        if (oranks.some(function (r) { return enemyRanks2.indexOf(r) >= 0; })) p6fTask(st, 'observed', true);
        var osum = oranks.reduce(function (a, b) { return a + b; }, 0);
        if (osum >= 19) {
          var otop = (st.encounter.discard || []).pop();
          if (otop) { st.encounter.deck = st.encounter.deck || []; st.encounter.deck.push(otop); }
          if (E.helpers.log) E.helpers.log(st, '监视记录异常：从遭遇弃牌堆取回 1 张。');
        }
        if (oi && E.helpers.log) E.helpers.log(st, oi.name + ' 监视员工：弃 ' + on + ' 张，图标点数合计 ' + osum + '。');
      } else if (data.kind === 'p6Mulligan') {
        var mi = (st.players || []).filter(function (p) { return p.id === data.invId; })[0];
        if (!mi) return;
        if (pick === 'p6mull:reroll') {
          var md = p6fDrawIcons(st, Number(data.count) || 5);
          E.helpers.log(st, mi.name + ' 重调一次。');
          p6fSettleDrawn(st, mi, md, p6fHighRollerGain);
        } else {
          p6fSettleDrawn(st, mi, data.drawn || [], p6fHighRollerGain);
        }
      } else if (data.kind === 'p6Vault') {
        var vi = (st.players || []).filter(function (p) { return p.id === data.invId; })[0];
        if (!vi) return;
        if (pick === 'p6vault:keep') {
          p6fVaultResolve(st, vi, data.suit, 0);
          return;
        }
        var one2 = p6fDrawIcons(st, 1)[0];
        var suit2 = one2 && one2.icon ? one2.icon.suit : 's';
        p6fVaultResolve(st, vi, suit2, Math.max(0, Number(data.rerolls) - 1));
      } else if (data.kind === 'p6InjuryIgnore') {
        var ii = (st.players || []).filter(function (p) { return p.id === data.invId; })[0];
        if (!ii || !ii.p6fInjury) return;
        if (pick === 'p6inj:damage') E.helpers.takeDamage(st, ii, 1, { direct: true });
        else E.helpers.takeHorror(st, ii, 1, { direct: true });
        ii.p6fInjuryIgnoredTurn = p6fTurnKey(st);
        E.helpers.log(st, ii.name + ' 在你本回合结束前忽略不幸伤势。');
      }
    };
    /* 私人纠葛 88027：敌人阶段结束时累积，满 6 点爆发。 */
    P6F.hooks.enemyPhaseEnd = function (st) {
      (st.enemies || []).forEach(function (e) {
        if (e && e.p6fPatrolBack != null) { e.patrolDir = e.p6fPatrolBack; delete e.p6fPatrolBack; }
      });
      var ent = st.flags.p6Entangled;
      if (!ent || !ent.on || st.phase === 'ended') return;
      var here = (st.enemies || []).filter(function (e) { return e.location === P6FL.owner && (Number(e.health) || 0) > 0; }).length;
      var card = (st.storyAssets || []).filter(function (a) { return a.key === 'p6EntangleCard'; })[0];
      ent.horror = (Number(ent.horror) || 0) + (here ? 2 : 1);
      if (card) card.horror = ent.horror;
      E.helpers.log(st, '私人纠葛累积到 ' + ent.horror + ' 点恐惧。');
      if (ent.horror < 6) return;
      ent.on = false;
      st.storyAssets = (st.storyAssets || []).filter(function (a) { return a.key !== 'p6EntangleCard'; });
      /* 官方：主调查员受到 1 点精神创伤，每名调查员受到 2 点直接恐惧，然后把这张卡移出游戏。 */
      var lead = p6fLiving(st)[0];
      if (lead) {
        lead.trauma = lead.trauma || { physical: 0, mental: 0 };
        lead.trauma.mental = (Number(lead.trauma.mental) || 0) + 1;
        lead.maxSanity = Math.max(1, (Number(lead.maxSanity) || 1) - 1);
      }
      p6fLiving(st).forEach(function (p) { E.helpers.takeHorror(st, p, 2, { direct: true }); });
      E.helpers.log(st, '私人纠葛爆发：主调查员受到 1 点精神创伤，所有人受到 2 点直接恐惧；这张卡移出游戏。');
    };
    P6F.hooks.roundEnd = function (st) {
      if (st.phase === 'ended') return;
      (st.enemies || []).forEach(function (e) { if (e) delete e.aloofUntilRoundEnd; });
      Object.keys(st.flags.p6Spotlight || {}).forEach(function (id) {
        if (!st.flags.p6Spotlight[id]) return;
        p6fAt(st, id).forEach(function (p) { p6fAlarm(st, p, 1); });
        st.flags.p6Spotlight[id] = false;
        E.helpers.log(st, '秘法聚光灯熄灭。');
      });
    };
    /* 老板办公室：X = 该地点最高警戒等级；88025 停电：有伤害标记的地点 +1 隐匿。 */
    P6F.shroudModifier = function (st, inv, loc, shroud) {
      var base = shroud;
      if (loc && loc.id === P6FL.owner) base = E.helpers.highestAlarm(st, P6FL.owner);
      if (loc && loc.lightsOut && st.flags.p6LightsOut) base = Number(base || 0) + 1;
      return base;
    };
    /* 88025 灯火熄灭：停电地点上发动能力，额外付 1 个行动或受 1 点恐惧。 */
    P6F.locationActionCost = function (st, inv, loc, ab) {
      if (!st.flags.p6LightsOut || !loc || !loc.lightsOut) return 0;
      var acts = Number(inv && inv.actions) || 0;
      var extra = ab && ab.cost != null ? Math.max(0, Number(ab.cost) || 0) : 1;
      if (acts >= extra + 1) {
        E.helpers.log(st, '灯火熄灭：为发动这里的能力额外支付 1 个行动。');
        return 1;
      }
      E.helpers.takeHorror(st, inv, 1, { direct: true });
      E.helpers.log(st, '灯火熄灭：行动不足以支付额外费用，改为承受 1 点恐惧。');
      return 0;
    };

    /* ---------- 地点能力 ---------- */
    function p6fGameResult(st, inv, cost, count, check, allowMull) {
      if ((Number(inv.resources) || 0) < cost) return { text: '资源不足' };
      inv.resources -= cost;
      var drawn = p6fDrawIcons(st, count);
      if (allowMull) {
        var gain0 = check(drawn, st, inv);
        /* 官方「可重调一次」：先看清这手，再决定要不要重抽。 */
        var queuedM = E.helpers.queueChoice(st, {
          id: 'p6mull-' + inv.id, kind: 'custom', inv: inv.id, invName: inv.name,
          title: '重调一次',
          text: '这手牌当前可赢 ' + gain0 + ' 资源。是否弃掉这 5 张、重抽一次？',
          options: [{ key: 'p6mull:keep', label: '保留这手' }, { key: 'p6mull:reroll', label: '重调一次' }],
          data: { kind: 'p6Mulligan', invId: inv.id, drawn: drawn, count: count }
        });
        if (queuedM) return { text: '翻 5 张，可选择重调一次' };
      }
      return p6fSettleDrawn(st, inv, drawn, check);
    }
    function p6fSettleDrawn(st, inv, drawn, check) {
      var gain = check(drawn, st, inv);
      /* 88031「骗子」：检查游戏图标时横置，可 +1 警戒改写图标（已习练面至多两张），或 -1 警戒。 */
      var grit = p6fRoleInst(inv, '88031');
      if (grit && !grit.exhausted) {
        var best = p6fGrifterBest(drawn, check, st, inv);
        var practiced = p6fRolePracticed(inv, '88031');
        var pair = practiced ? p6fGrifterBestPair(drawn, check, st, inv, best) : null;
        var opts = [];
        if (pair && pair.picks.length === 2) {
          opts.push({
            key: 'p6grit:pair',
            label: '警戒 +1，把两张图标改为 ' + pair.picks.map(p6fIconText).join(' / ') + (pair.gain > gain ? '（可赢 ' + pair.gain + '）' : '')
          });
        }
        opts.push({ key: 'p6grit:change', label: '警戒 +1，把一张图标改为 ' + p6fIconText(best.icon) + (best.gain > gain ? '（可赢 ' + best.gain + '）' : '') });
        opts.push({ key: 'p6grit:calm', label: '警戒 -1' });
        opts.push({ key: 'p6grit:skip', label: '不用' });
        var queued = E.helpers.queueChoice(st, {
          id: 'p6grit-' + inv.id, kind: 'custom', inv: inv.id, invName: inv.name,
          title: '“骗子”',
          text: '本手牌当前赢得 ' + gain + ' 资源。是否横置「骗子」改写图标，或调整警戒？',
          options: opts,
          data: {
            kind: 'p6Grifter', invId: inv.id, baseGain: gain, bestGain: best.gain,
            idx: best.idx, suit: best.icon.suit, rank: best.icon.rank,
            pair: pair ? pair.picks : null, pairGain: pair ? pair.gain : 0
          }
        });
        if (queued) return { text: '检查游戏图标，等待「骗子」结算' };
      }
      return p6fGameSettle(st, inv, gain);
    }
    /* 高注赌桌的成手判定：全同花 / 顺子 / 同点数 4 张。 */
    function p6fHighRollerGain(drawn) {
      var ranks = p6fRanks(drawn);
      return p6fSameSuit(drawn) || (ranks.length === 5 && p6fSequential(ranks)) || p6fSameRankCount(ranks, 4) ? 8 : 0;
    }
    function p6fGameSettle(st, inv, gain) {
      var g = Number(gain) || 0;
      var medallionGame = !!st.flags.p6GameMedallion;
      if (medallionGame) delete st.flags.p6GameMedallion;
      if (!g) return { text: '这手牌没有赢' };
      inv.resources += g;
      inv.p6fGainedResource = true;
      E.helpers.log(st, inv.name + ' 赢得 ' + g + ' 资源。');
      /* 88014b：赢得 8 资源即记住「赢得邪教徒徽章」。 */
      if (medallionGame) p6fTask(st, 'medallion', true);
      return { text: '赢得 ' + g + ' 资源', gained: g };
    }
    function p6fIconText(icon) {
      var suit = { h: '♥', d: '♦', c: '♣', s: '♠' }[(icon && icon.suit) || ''] || '?';
      var rank = Number((icon && icon.rank) || 0);
      var label = rank === 14 ? 'A' : rank === 13 ? 'K' : rank === 12 ? 'Q' : rank === 11 ? 'J' : String(rank);
      return label + suit;
    }
    /* 88009「藏匿资产」的候选：场上资产 + 手牌里的资产卡。 */
    function p6fStashCands(inv) {
      var out = [];
      (inv.assets || []).forEach(function (a) { out.push({ where: 'play', card: a }); });
      (inv.hand || []).forEach(function (h) {
        var cd = E.CARDS[h];
        if (cd && cd.type === 'asset') out.push({ where: 'hand', card: h });
      });
      return out;
    }
    /* 面朝下压到赌场大厅底下：记下主人与来源，结算时可原样取回。 */
    function p6fStashTake(st, inv, cand) {
      if (!cand) return false;
      if (cand.where === 'play') inv.assets = (inv.assets || []).filter(function (a) { return a !== cand.card; });
      else inv.hand = (inv.hand || []).filter(function (h) { return h !== cand.card; });
      st.flags.p6Stash = st.flags.p6Stash || [];
      st.flags.p6Stash.push({ owner: inv.id, card: cand.card, where: cand.where, faceDown: true });
      inv.p6fStashTurn = p6fTurnKey(st);
      E.helpers.log(st, (inv.name || '调查员') + ' 把 1 件资产面朝下藏进赌场大厅底下（大厅底下现有 ' + st.flags.p6Stash.length + ' 件）。');
      return true;
    }
    function p6fGrifterBest(drawn, check, st, inv) {
      var best = { gain: check(drawn, st, inv), idx: -1, icon: (drawn[0] && drawn[0].icon) || { suit: 'c', rank: 10 } };
      var suits = ['h', 'd', 'c', 's'];
      drawn.forEach(function (d, ix) {
        if (!d.icon) return;
        suits.forEach(function (suit) {
          for (var rank = 2; rank <= 14; rank++) {
            var alt = drawn.map(function (x, j) { return j === ix ? { card: x.card, icon: { suit: suit, rank: rank } } : x; });
            var g = check(alt, st, inv);
            if (g > best.gain) best = { gain: g, idx: ix, icon: { suit: suit, rank: rank } };
          }
        });
      });
      return best;
    }
    /* 「骗子」已习练面：至多改写两张图标，取能赢最多的那组。 */
    function p6fGrifterBestPair(drawn, check, st, inv, single) {
      var best = { gain: single.gain, picks: (single.idx >= 0 ? [{ idx: single.idx, suit: single.icon.suit, rank: single.icon.rank }] : []) };
      var suits = ['h', 'd', 'c', 's'];
      for (var i = 0; i < drawn.length; i++) {
        if (!drawn[i].icon) continue;
        for (var j = i + 1; j < drawn.length; j++) {
          if (!drawn[j].icon) continue;
          suits.forEach(function (s1) {
            for (var r1 = 2; r1 <= 14; r1++) {
              suits.forEach(function (s2) {
                for (var r2 = 2; r2 <= 14; r2++) {
                  var alt = drawn.map(function (x, k) {
                    if (k === i) return { card: x.card, icon: { suit: s1, rank: r1 } };
                    if (k === j) return { card: x.card, icon: { suit: s2, rank: r2 } };
                    return x;
                  });
                  var g = check(alt, st, inv);
                  if (g > best.gain) {
                    best = { gain: g, picks: [{ idx: i, suit: s1, rank: r1 }, { idx: j, suit: s2, rank: r2 }] };
                  }
                }
              });
            }
          });
        }
      }
      return best;
    }
    function p6fRanks(drawn) {      return drawn.map(function (d) { return d.icon ? d.icon.rank : 0; }).filter(function (n) { return n > 0; });
    }
    function p6fSameRankCount(ranks, n) {
      var counts = {};
      ranks.forEach(function (r) { counts[r] = (counts[r] || 0) + 1; });
      return Object.keys(counts).some(function (k) { return counts[k] >= n; });
    }
    function p6fSequential(ranks) {
      if (ranks.length < 2) return false;
      var s = ranks.slice().sort(function (a, b) { return a - b; });
      for (var i = 1; i < s.length; i++) if (s[i] !== s[i - 1] + 1) return false;
      return true;
    }
    function p6fSameSuit(drawn) {
      var suits = drawn.map(function (d) { return d.icon && d.icon.suit; });
      return suits.length > 0 && suits.every(function (s) { return s && s === suits[0]; });
    }
    P6F.locationAbilitiesFor = function (st, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      var id = loc.id;
      /* 88024 正面「如果制服合身……」：附着的员工只能在此地以战斗 3 击倒。 */
      var uniformFoe = (st.enemies || []).filter(function (e) { return e && e.p6UniformCard && e.location === id && (Number(e.health) || 0) > 0; })[0];
      if (uniformFoe) {
        list.push({
          label: '行动：战斗 3 击倒带制服的员工（仅对该敌人）', cost: 1,
          can: function () { return null; },
          use: function (s, iv) {
            E.helpers.runTestThen(s, 'com', 3, s.rng || Math.random, { inv: iv }, function (ok) {
              if (!ok) { p6fAlarm(s, iv, 1); E.helpers.log(s, '没能击倒员工，警戒 +1。'); return; }
              p6fTask(s, 'uniform', true);
              var others = (s.enemies || []).filter(function (x) {
                if (!x || x === uniformFoe || (Number(x.health) || 0) <= 0) return false;
                if (x.location === id) return true;
                var l = s.locations[id];
                return !!(l && (l.links || []).indexOf(x.location) >= 0);
              });
              if (others.length) p6fAlarm(s, iv, 1);
              s.enemies = (s.enemies || []).filter(function (x) { return x !== uniformFoe; });
              s.storyAssets = (s.storyAssets || []).filter(function (a) { return a.key !== 'p6UniformCard'; });
              E.helpers.log(s, '你击倒了员工，取得了合身的制服。');
            });
            return { text: '击倒员工取制服' };
          }
        });
      }
      if (id === P6FL.floor || id === P6FL.floorB) {
        list.push({
          label: '行动：撤退（Resign）', cost: 1,
          can: function () { return null; },
          use: function (s, iv) {
            iv.resigned = true;
            E.helpers.log(s, iv.name + ' 离开赌场。');
            runHooksSafe(s, 'investigatorResigned', { inv: iv });
            return { text: '撤退' };
          }
        });
        if (id === P6FL.floorB) {
          /* 88009 平静之夜：把「手牌或场上」的一件资产面朝下藏到赌场大厅底下（每回合一次）。 */
          list.push({
            label: '行动：把一件资产面朝下藏进赌场大厅（手牌或场上，每回合一次）', cost: 1,
            can: function (s, iv) {
              if (iv.p6fStashTurn === p6fTurnKey(s)) return '本回合已藏过';
              if (!p6fStashCands(iv).length) return '没有可藏的资产';
              return null;
            },
            use: function (s, iv) {
              var cands = p6fStashCands(iv);
              if (!cands.length) return { text: '没有可藏的资产' };
              if (cands.length === 1) {
                p6fStashTake(s, iv, cands[0]);
                return { text: '资产已藏好' };
              }
              var queued = E.helpers.queueChoice(s, {
                id: 'p6stash-' + iv.id, kind: 'custom', inv: iv.id, invName: iv.name,
                title: '藏匿资产', text: '选一件手牌或场上的资产，面朝下藏进赌场大厅。',
                options: cands.slice(0, 6).map(function (c, i) {
                  var nm = (E.CARDS[c.card] || {}).name || String(c.card);
                  return { key: 'p6stash:' + i, label: nm + (c.where === 'hand' ? '（手牌）' : '（场上）') };
                }),
                data: { kind: 'p6Stash', invId: iv.id, cands: cands.slice(0, 6) }
              });
              return { text: queued ? '选择要藏的资产' : '资产已藏好' };
            }
          });
        }
        if (id === P6FL.floor && p6fTask(st, 'highRoller')) {
          /* 88009b 忙碌之夜：把放在一旁的包裹交给自己找来的赌场敌人（每局一次）。 */
          list.push({
            label: '行动：递送诱饵包裹（扮演高额赌客，花 2 资源，每局一次）', cost: 1,
            can: function (s, iv) {
              if (s.flags.p6PackageUsed) return '诱饵包裹已经送出';
              if (!p6fTask(s, 'highRoller')) return '需要先「扮演高额赌客」';
              if ((Number(iv.alarmLevel) || 0) > 6) return '警戒等级必须为 6 或更低';
              if ((Number(iv.resources) || 0) < 2) return '资源不足 2';
              return null;
            },
            use: function (s, iv) {
              if ((Number(iv.resources) || 0) < 2) return { text: '资源不足' };
              iv.resources -= 2;
              s.flags.p6PackageUsed = true;
              /* 从遭遇牌堆 / 弃牌堆找一张赌场敌人。 */
              var pool = [].concat(s.encounter.deck || [], s.encounter.discard || []);
              var idx = -1;
              for (var i = 0; i < pool.length; i++) {
                if (/^(88034a|88035[abc]|88036[ab]|88037[abc])$/.test(String(pool[i] && pool[i].id))) { idx = i; break; }
              }
              var key = 'oa_e_88001_88035b';
              if (idx >= 0) {
                var cardId = String(pool[idx].id);
                key = 'oa_e_88001_' + (/^8803[67]/.test(cardId) ? cardId : cardId);
                s.encounter.deck = (s.encounter.deck || []).filter(function (c) { return c !== pool[idx]; });
                s.encounter.discard = (s.encounter.discard || []).filter(function (c) { return c !== pool[idx]; });
              }
              var e = E.helpers.spawnEnemy(s, key, P6FL.floor);
              if (!e) return { text: '没有可用的赌场敌人' };
              e.p6Package = true;
              e.traits = String(e.traits || '').replace(/赌场/g, '').trim();
              e.patrolTarget = function () { return [P6FL.vault]; };
              s.flags.p6PackageEnemyId = e.id;
              E.helpers.log(s, '你把包裹交给' + (e.name || '一名员工') + '：他改往金库门走去。');
              return { text: '递送包裹' };
            }
          });
        }
      }
      if (id === P6FL.poker) {
        list.push({
          label: '行动：扑克（花 2 资源，翻 5 张）', cost: 1,
          can: function (s, iv) { return (Number(iv.resources) || 0) < 2 ? '资源不足 2' : null; },
          use: function (s, iv) {
            return p6fGameResult(s, iv, 2, 5, function (drawn) {
              var ranks = p6fRanks(drawn);
              return (ranks.length === 5 && p6fSequential(ranks)) || p6fSameRankCount(ranks, 3) ? 5 : 0;
            });
          }
        });
      }
      if (id === P6FL.roulette) {
        list.push({
          label: '行动：轮盘（花 1 资源，猜颜色与点数）', cost: 1,
          can: function (s, iv) { return (Number(iv.resources) || 0) < 1 ? '资源不足 1' : null; },
          use: function (s, iv) {
            if ((Number(iv.resources) || 0) < 1) return { text: '资源不足' };
            iv.resources -= 1;
            var color = ['red', 'black'][Math.floor(st.rng ? st.rng() * 2 : Math.random() * 2) % 2];
            var rank = 1 + Math.floor((st.rng ? st.rng() : Math.random()) * 13) % 13;
            var one = p6fDrawIcons(s, 1)[0];
            var hit = one && one.icon && one.icon.rank === rank
              && (one.icon.suit === 'h' || one.icon.suit === 'd' ? 'red' : 'black') === color;
            if (hit) { iv.resources += 5; iv.p6fGainedResource = true; }
            return { text: hit ? '轮盘命中，获得 5 资源' : '轮盘未中' };
          }
        });
      }
      if (id === P6FL.baccarat) {
        list.push({
          label: '行动：百家乐（花 2 资源，猜玩家/庄家/和）', cost: 1,
          can: function (s, iv) { return (Number(iv.resources) || 0) < 2 ? '资源不足 2' : null; },
          use: function (s, iv) {
            if ((Number(iv.resources) || 0) < 2) return { text: '资源不足' };
            iv.resources -= 2;
            var picked = ['player', 'banker', 'tie'][Math.floor((st.rng ? st.rng() : Math.random()) * 3) % 3];
            var two = p6fDrawIcons(s, 2);
            var sum = p6fRanks(two).reduce(function (a, b) { return a + b; }, 0);
            var result = sum > 18 ? 'player' : (sum < 18 ? 'banker' : 'tie');
            if (result === picked) { iv.resources += 4; iv.p6fGainedResource = true; }
            return { text: result === picked ? '押中，获得 4 资源' : '庄家收走赌注' };
          }
        });
      }
      if (id === P6FL.slots) {
        list.push({
          label: '行动：拉霸（花 1 资源，翻 3 张）', cost: 1,
          can: function (s, iv) { return (Number(iv.resources) || 0) < 1 ? '资源不足 1' : null; },
          use: function (s, iv) {
            return p6fGameResult(s, iv, 1, 3, function (drawn) {
              var suits = drawn.map(function (d) { return d.icon && d.icon.suit; });
              var ranks = p6fRanks(drawn);
              return (suits.length === 3 && suits.every(function (x) { return x && x === suits[0]; })) || p6fSameRankCount(ranks, 3) ? 3 : 0;
            });
          }
        });
      }
      if (id === P6FL.highB) {
        /* 88014 平静之夜：若此处无线索，花 4 资源——记住「扮演高额赌客」，再翻 5 张（可重调一次）。 */
        list.push({
          label: '行动：扮演高额赌客（若此处无线索，花 4 资源，翻 5 张）', cost: 1,
          can: function (s, iv) {
            if ((Number(loc.clues) || 0) > 0) return '这里还有线索';
            if ((Number(iv.resources) || 0) < 4) return '资源不足 4';
            return null;
          },
          use: function (s, iv) {
            if ((Number(loc.clues) || 0) > 0) return { text: '这里还有线索' };
            p6fTask(s, 'highRoller', true);
            return p6fGameResult(s, iv, 4, 5, p6fHighRollerGain, true);
          }
        });
      }
      if (id === P6FL.high) {
        /* 88014b 忙碌之夜：花 4 资源翻 5 张（可重调一次）；成手则得 8 资源并记住「赢得邪教徒徽章」。 */
        list.push({
          label: '行动：高注赌桌（花 4 资源，翻 5 张，可重调一次）', cost: 1,
          can: function (s, iv) { return (Number(iv.resources) || 0) < 4 ? '资源不足 4' : null; },
          use: function (s, iv) {
            s.flags.p6GameMedallion = true;
            var r = p6fGameResult(s, iv, 4, 5, p6fHighRollerGain, true);
            if (r.gained) delete s.flags.p6GameMedallion;
            return r;
          }
        });
      }
      if (id === P6FL.loungeB) {
        /* 88015 平静之夜：若这里没有线索，检定敏捷 3，成功记住「找到通风口」。 */
        list.push({
          label: '行动：在交谊厅找通风口（若无线索，敏捷 3）', cost: 1,
          can: function (s) {
            if ((Number(loc.clues) || 0) > 0) return '这里还有线索';
            return s.flags.p6VentFound ? '已找到通风口' : null;
          },
          use: function (s, iv) {
            if ((Number(loc.clues) || 0) > 0) return { text: '这里还有线索' };
            E.helpers.runTestThen(s, 'agi', 3, s.rng || Math.random, { inv: iv }, function (ok) {
              if (!ok) return;
              s.flags.p6VentFound = true;
              p6fTask(s, 'vent', true);
              E.helpers.log(s, '找到了通往守卫室的通风口。');
            });
            return { text: '寻找通风口' };
          }
        });
      }
      if (id === P6FL.baccarat) {
        /* 88032 驻唱面：谈判，检定意志 X（X=在场调查员的最高警戒），成功放 1 线索在她身上。 */
        var isaLounge = (st.storyAssets || []).filter(function (a) { return a.key === 'p6IsamaraLounge'; })[0];
        if (isaLounge) {
          list.push({
            label: '行动 谈判：说服伊莎玛拉参与劫案（意志 X）', cost: 1,
            can: function (s, iv) {
              var need = Math.max(1, p6fLiving(s).length);
              if (s.flags.p6IsamaraConvinced) return '她已经答应了';
              if ((Number(isaLounge.clues) || 0) >= need) return '线索已足够';
              return null;
            },
            use: function (s, iv) {
              var x = Math.max(1, E.helpers.highestAlarm(s, null) || 1);
              E.helpers.runTestThen(s, 'will', x, s.rng || Math.random, { inv: iv }, function (ok) {
                if (!ok) { E.helpers.log(s, '伊莎玛拉不愿冒险：谈判失败。'); return; }
                isaLounge.clues = (Number(isaLounge.clues) || 0) + 1;
                var need = Math.max(1, p6fLiving(s).length);
                E.helpers.log(s, '伊莎玛拉身上有 ' + isaLounge.clues + ' / ' + need + ' 线索。');
                if ((Number(isaLounge.clues) || 0) >= need) {
                  s.flags.p6IsamaraConvinced = true;
                  p6fTask(s, 'isamara', true);
                  E.helpers.log(s, '记住：「伊莎玛拉同意参与劫案」。');
                }
              });
              return { text: '与伊莎玛拉谈判' };
            }
          });
        }
      }
      if (id === P6FL.lounge) {
        /* 88032b 船员面：谈判取得控制权。 */
        var isaCrew = (st.storyAssets || []).filter(function (a) { return a.key === 'p6IsamaraCrew'; })[0];
        if (isaCrew && !st.flags.p6IsamaraTaken) {
          list.push({
            label: '行动 谈判：取得伊莎玛拉·奥多涅斯的控制权', cost: 1,
            can: function (s) {
              if (!(s.storyAssets || []).some(function (a) { return a.key === 'p6IsamaraCrew'; })) return '伊莎玛拉不在交谊厅';
              return s.flags.p6IsamaraTaken ? '已经控制她' : null;
            },
            use: function (s, iv) {
              s.flags.p6IsamaraTaken = true;
              if (E.enterAssetInPlay) E.enterAssetInPlay(s, iv, '88032b', { free: true, source: 'parley' });
              s.storyAssets = (s.storyAssets || []).filter(function (a) { return a.key !== 'p6IsamaraCrew'; });
              E.helpers.log(s, (iv.name || '调查员') + ' 以谈判取得了伊莎玛拉·奥多涅斯的控制权。');
              return { text: '取得伊莎玛拉' };
            }
          });
        }
        if (st.flags.p6VentFound) {
          list.push({
            label: '行动：通风口潜入守卫室（共同 2/人线索，每局一次）', cost: 1,
            can: function (s) {
              if (s.flags.p6VentOpen) return '通风口已打开';
              var need = 2 * Math.max(1, p6fLiving(s).filter(function (p) { return p.location === P6FL.lounge; }).length);
              return p6fClues(s) < need ? '线索不足 ' + need : null;
            },
            use: function (s) {
              var need = 2 * Math.max(1, p6fLiving(s).filter(function (p) { return p.location === P6FL.lounge; }).length);
              if (!p6fPayClues(s, need)) return { text: '线索不足' };
              s.flags.p6VentOpen = true;
              p6fLiving(s).forEach(function (p) { if (p.location === P6FL.lounge) p.location = P6FL.guard; });
              if (s.locations[P6FL.staff]) { s.locations[P6FL.staff].inPlay = true; s.locations[P6FL.staff].revealed = true; }
              var g = s.locations[P6FL.guard];
              if (g && g.links && g.links.indexOf(P6FL.lounge) < 0) g.links.push(P6FL.lounge);
              if (s.locations[P6FL.lounge].links.indexOf(P6FL.guard) < 0) s.locations[P6FL.lounge].links.push(P6FL.guard);
              E.helpers.log(s, '通风口打开：交谊厅与守卫室相通。');
              return { text: '从通风口潜入' };
            }
          });
        }
      }
      if (id === P6FL.guard) {
        /* 88018 守卫室：无敌人、无线索、且有员工制服时，可记住「伪装成守卫」。 */
        list.push({
          label: '行动：伪装成守卫（需无敌人、无线索、有制服）', cost: 1,
          can: function (s) {
            if (p6fTask(s, 'guard')) return '已经伪装过守卫';
            if ((s.enemies || []).some(function (e) { return e && e.location === P6FL.guard && (Number(e.health) || 0) > 0; })) return '守卫室里还有敌人';
            if ((Number(loc.clues) || 0) > 0) return '守卫室还有线索';
            if (!p6fTask(s, 'uniform')) return '还没有员工制服';
            return null;
          },
          use: function (s) {
            p6fTask(s, 'guard', true);
            E.helpers.log(s, '穿上制服，守卫室的人不再多看你一眼。');
            return { text: '伪装成守卫' };
          }
        });
      }
      if (id === P6FL.security) {
        list.push({
          label: '行动：监视员工（选择 1/2/3 张）', cost: 1,
          can: function () { return null; },
          use: function (s, iv) {
            var q = E.helpers.queueChoice(s, {
              id: 'p6obs-' + iv.id, kind: 'custom', inv: iv.id, invName: iv.name,
              title: '监视员工',
              text: '选择要从遭遇牌堆顶弃掉几张（1、2 或 3）？',
              options: [{ key: 'p6obs:1', label: '1 张' }, { key: 'p6obs:2', label: '2 张' }, { key: 'p6obs:3', label: '3 张' }],
              data: { kind: 'p6Observe', invId: iv.id }
            });
            return q ? { text: '监视员工：等待选择张数' } : { text: '监视员工' };
          }
        });
        list.push({
          label: '行动：恢复供电（花 1/人线索）', cost: 1,
          can: function (s) { return s.flags.p6LightsOut ? null : '现在没有停电'; },
          use: function (s) {
            var need = Math.max(1, p6fLiving(s).length);
            if (!p6fPayClues(s, need)) return { text: '线索不足' };
            s.pendingChoice = {
              id: 'p6f-power', kind: 'p6fPower', inv: inv.id, invName: inv.name,
              title: '恢复供电', text: '选择恢复主厅或员工区。',
              data: { kind: 'p6fPower' },
              options: [{ key: 'public', label: '主厅（公共场所）' }, { key: 'restricted', label: '员工区（管制区）' }]
            };
            return { text: '选择恢复区域' };
          }
        });
      }
      if (id === P6FL.guard) {
        list.push({
          label: '行动：伪装成守卫（需无敌人、无线索、已有制服）', cost: 1,
          can: function (s) {
            var e = (s.enemies || []).filter(function (x) { return x.location === P6FL.guard; });
            if (e.length) return '守卫室还有敌人';
            if ((Number(loc.clues) || 0) > 0) return '守卫室还有线索';
            if (!p6fTask(s, 'uniform')) return '还没有员工制服';
            return null;
          },
          use: function (s, iv) {
            p6fTask(s, 'guard', true);
            E.helpers.log(s, '你穿上制服，大摇大摆地走过守卫室。');
            return { text: '伪装成守卫' };
          }
        });
      }
      if (id === P6FL.owner) {
        /* 88027 私人纠葛：在场者作为团队花 1/人线索，把人救出来（把卡移出游戏）。 */
        var entCard = (st.storyAssets || []).filter(function (a) { return a.key === 'p6EntangleCard'; })[0];
        if (entCard) {
          list.push({
            label: '行动：花 1/人线索移出「私人纠葛」（营救）', cost: 1,
            can: function (s) {
              var need = Math.max(1, p6fLiving(s).length);
              var have = p6fAt(s, P6FL.owner).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
              return have >= need ? null : '在场者线索不足 ' + need;
            },
            use: function (s) {
              var need = Math.max(1, p6fLiving(s).length);
              if (!p6fPayCluesAt(s, P6FL.owner, need)) return { text: '线索不足' };
              s.flags.p6Entangled = { on: false, horror: 0 };
              s.storyAssets = (s.storyAssets || []).filter(function (a) { return a.key !== 'p6EntangleCard'; });
              E.helpers.log(s, '你们在老板办公室找到了那个人，赶在一切太迟之前把他救了出来。');
              return { text: '救出人质' };
            }
          });
        }
        list.push({
          label: '行动：取得阿巴兰的印记（无线索时）', cost: 1,
          can: function () { return (Number(loc.clues) || 0) > 0 ? '这里还有线索' : (st.flags.p6Sigil ? '已取得' : null); },
          use: function (s) {
            s.flags.p6Sigil = true;
            p6fTask(s, 'sigil', true);
            return { text: '取得印记' };
          }
        });
        if (!st.flags.p6Keys) {
          list.push({
            label: '行动：偷阿巴兰的钥匙（敏捷 3，翻红牌）', cost: 1,
            can: function () { return null; },
            use: function (s, iv) {
              E.helpers.runTestThen(s, 'agi', 3, s.rng || Math.random, { inv: iv }, function (ok) {
                if (!ok) { p6fAlarm(s, iv, 1); return; }
                var one = p6fDrawIcons(s, 1)[0];
                if (one && one.icon && (one.icon.suit === 'h' || one.icon.suit === 'd')) {
                  s.flags.p6Keys = true;
                  p6fTask(s, 'keys', true);
                  E.helpers.log(s, '你摸到了阿巴兰的钥匙。');
                }
              });
              return { text: '尝试偷钥匙' };
            }
          });
        }
      }
      if (id === P6FL.counting) {
        list.push({
          label: '行动：取得金库图纸（会计室的调查员共同 10/人资源，有通风口则 5/人）', cost: 1,
          can: function (s) {
            var room = p6fLiving(s).filter(function (p) { return String(p.location) === String(loc.id); });
            var pool = room.reduce(function (n, p) { return n + (Number(p.resources) || 0); }, 0);
            var need = (s.flags.p6VentFound ? 5 : 10) * Math.max(1, p6fLiving(s).length);
            return pool < need ? '会计室里的资源不足 ' + need + '（当前 ' + pool + '）' : null;
          },
          use: function (s) {
            var room = p6fLiving(s).filter(function (p) { return String(p.location) === String(loc.id); });
            var need = (s.flags.p6VentFound ? 5 : 10) * Math.max(1, p6fLiving(s).length);
            var left = need;
            room.forEach(function (p) {
              if (left <= 0) return;
              var take = Math.min(left, Number(p.resources) || 0);
              p.resources -= take; left -= take;
            });
            if (left > 0) return { text: '资源不足' };
            p6fTask(s, 'schematic', true);
            s.flags.p6Schematic = true;
            return { text: '取得图纸' };
          }
        });
      }
      if (id === P6FL.vault) {
        list.push({
          label: '行动：金库门（翻牌决定去向，有图纸可重抽两次）', cost: 1,
          can: function (s) {
            return p6fTaskCount(s, P6F_TASK2) >= 4 ? null : '任务不足 4 项，金库门打不开';
          },
          use: function (s, iv) {
            if (p6fTaskCount(s, P6F_TASK2) < 4) return { text: '任务不足 4 项，金库门打不开' };
            var one = p6fDrawIcons(s, 1)[0];
            var suit = one && one.icon ? one.icon.suit : 's';
            p6fVaultResolve(s, iv, suit, s.flags.p6Schematic ? 2 : 0);
            return { text: '翻牌决定去向' };
          }
        });
        if (st.flags.p6PackageAsset) {
          list.push({
            label: '行动：取回面朝下压在金库门下的资产', cost: 1,
            can: function () { return null; },
            use: function (s, iv) {
              var pack = s.flags.p6PackageAsset;
              if (!pack) return { text: '没有可取回的资产' };
              var owner = (s.players || []).filter(function (p) { return p.id === pack.invId; })[0] || iv;
              if (E.enterAssetInPlay) E.enterAssetInPlay(s, owner, pack.cardId, { free: true, source: 'package' });
              s.flags.p6PackageAsset = null;
              s.flags.p6PackageAtVault = false;
              E.helpers.log(s, '从金库门下取回资产。');
              return { text: '取回资产' };
            }
          });
        }
        [['int', '智力'], ['agi', '敏捷']].forEach(function (pair) {
          list.push({
            label: '行动：开启遗物室（' + pair[1] + ' 4，成功后共同花费每人 4 线索）', cost: 1,
            can: function (s) {
              if (s.flags.p6RelicRevealed) return '遗物室已揭露';
              var needR = 4 * Math.max(1, p6fLiving(s).length);
              return p6fClues(s) < needR ? '线索不足（需共同 ' + needR + '）' : null;
            },
            use: function (s, iv) {
              var needR = 4 * Math.max(1, p6fLiving(s).length);
              if (!s.flags.p6Sigil) {
                E.helpers.takeDamage(s, iv, 1, { direct: true });
                E.helpers.takeHorror(s, iv, 1, { direct: true });
              }
              E.helpers.runTestThen(s, pair[0], 4, s.rng || Math.random, { inv: iv }, function (ok) {
                if (!ok) { E.helpers.log(s, '检定失败，遗物室依旧紧闭。'); return; }
                if (!p6fPayClues(s, needR)) { E.helpers.log(s, '线索不足 ' + needR + '，无法开启遗物室。'); return; }
                s.flags.p6RelicRevealed = true;
                if (s.locations[P6FL.relic]) { s.locations[P6FL.relic].inPlay = true; s.locations[P6FL.relic].revealed = true; }
                p6fMoveWellspringClues(s);
                E.helpers.log(s, '遗物室的门开了。');
              });
              return { text: '开启遗物室' };
            }
          });
        });
      }
      if (id === P6FL.relic) {
        list.push({
          label: '行动：取得时运泉源（无线索时）', cost: 1,
          can: function (s) { return (Number(loc.clues) || 0) > 0 ? '这里还有线索' : (s.flags.p6WellspringTaken ? '已被取走' : null); },
          use: function (s, iv) {
            p6fTakeWellspring(s, iv);
            if (s.act.stage === 1 || s.act.stage === 2) E.helpers.advanceAct(s);
            return { text: '取得时运泉源' };
          }
        });
      }
      return list;
    };
    /* 幕推进时也要跑剧本钩子（撤离时的 investigatorResigned）。 */
    function runHooksSafe(st, name, payload) {
      if (E.helpers && E.helpers.runScenarioHook) return E.helpers.runScenarioHook(st, name, payload);
      return null;
    }
  }

  /* ------------------------------------------------------------------ */
  /* The Key Council · 钥匙议会 (09694)                                  */
  /* ------------------------------------------------------------------ */
  var p6CouncilSc = E.SCENARIOS.oa_09694;
  if (p6CouncilSc) {
    var P6_COUNCIL = {
      start: 'oa_09694_09704', chamber: 'oa_09694_09706',
      stairs: 'oa_09694_09713', summit: 'oa_09694_09714', boss: 'oa_e_09694_09715'
    };
    function p6CouncilLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p6CouncilTotal(state) {
      return p6CouncilLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p6CouncilPay(state, need) {
      var left = Number(need) || 0;
      p6CouncilLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function p6CouncilAllAt(state, locId) {
      return p6CouncilLiving(state).length > 0 && p6CouncilLiving(state).every(function (p) { return p.location === locId; });
    }
    p6CouncilSc.actAll = (p6CouncilSc.actAll || p6CouncilSc.act || []).slice();
    p6CouncilSc.fidelity = 'manual';
    p6CouncilSc.how = '官方卡面手工化：11 个圣堂/巢穴/异界地点；第一幕在议会室共同花费 3 线索召集钥匙议会；第二幕进入悖逆重力之阶，第三幕进入睥睨众生之巅，第四幕击败拟态克星。';
    p6CouncilSc.start = P6_COUNCIL.start;
    p6CouncilSc.startLabel = '从猩红走廊进入';
    p6CouncilSc.startStage = 1;
    p6CouncilSc.winOnFinalAct = false;
    p6CouncilSc.boss = null;
    p6CouncilSc.bossResolveOnDefeat = true;
    p6CouncilSc.canResign = false;
    p6CouncilSc.winText = '拟态克星在睥睨众生之巅崩解，钥匙议会把红色因果重新锁回高塔。';
    p6CouncilSc.loseText = '克星学会了你们的形状，猩红走廊再也找不到出口。';
    p6CouncilSc.act = [
      { stage: 1, name: '秘密与谎言(版本一)', label: '秘密与谎言(版本一)', clues: 0, autoAdvance: false, cardId: '09698', text: '目标：所有幸存者在议会室共同花费 3 线索，召集钥匙议会。' },
      { stage: 2, name: '登塔', label: '登塔', clues: 0, autoAdvance: false, cardId: '09701', text: '目标：进入悖逆重力之阶。' },
      { stage: 3, name: '登顶', label: '登顶', clues: 0, autoAdvance: false, cardId: '09702', text: '目标：进入睥睨众生之巅。' },
      { stage: 4, name: '最后的疏忽', label: '最后的疏忽', clues: 0, autoAdvance: false, cardId: '09703', text: '目标：击败拟态克星。' }
    ];
    Object.keys(p6CouncilSc.locations).forEach(function (id) {
      p6CouncilSc.locations[id].inPlay = true;
      p6CouncilSc.locations[id].revealed = true;
    });
    p6CouncilSc.hooks = p6CouncilSc.hooks || {};
    p6CouncilSc.hooks.setup = function (state) {
      state.flags.p6CouncilBossSpawned = false;
    };
    p6CouncilSc.hooks.enterLocation = function (state, payload) {
      var to = payload && payload.to;
      if (!to || state.phase === 'ended') return;
      if (state.act.stage === 2 && to === P6_COUNCIL.stairs) {
        E.helpers.log(state, '悖逆重力之阶在脚下倒转，塔顶变得近在咫尺。');
        E.helpers.advanceAct(state);
      }
      if (state.act.stage === 3 && to === P6_COUNCIL.summit) {
        E.helpers.log(state, '你们踏上睥睨众生之巅。');
        E.helpers.advanceAct(state);
      }
    };
    p6CouncilSc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 4 || state.flags.p6CouncilBossSpawned) return;
      state.flags.p6CouncilBossSpawned = true;
      var e = E.helpers.spawnEnemy(state, P6_COUNCIL.boss, P6_COUNCIL.summit);
      if (e) {
        e.health = 8 + 3 * Math.max(1, p6CouncilLiving(state).length);
        e.maxHealth = e.health;
        e.boss = true;
        e.hunter = true;
        E.helpers.log(state, '拟态克星在睥睨众生之巅现身。');
      }
    };
    p6CouncilSc.hooks.enemyDefeated = function (state, payload) {
      var e = payload && payload.enemy;
      if (e && e.key === P6_COUNCIL.boss && state.phase !== 'ended') {
        E.helpers.endGame(state, 'win', p6CouncilSc.winText);
      }
    };
    p6CouncilSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1 && loc.id === P6_COUNCIL.chamber) {
        list.push({
          label: '行动：召集钥匙议会（共同 3 线索）', cost: 1,
          can: function (st) {
            if (!p6CouncilAllAt(st, P6_COUNCIL.chamber)) return '所有幸存者都要在议会室';
            if (p6CouncilTotal(st) < 3) return '线索不足 3';
            return null;
          },
          use: function (st) {
            if (!p6CouncilPay(st, 3)) return { text: '线索不够' };
            E.helpers.log(st, '议会室的红门打开，通往高塔的路显现。');
            E.helpers.advanceAct(st);
            return { text: '议会已召集' };
          }
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* Murder at the Excelsior Hotel · 艾肖希尔酒店谋杀案 (84001)          */
  /* ------------------------------------------------------------------ */
  var p6HotelSc = E.SCENARIOS.oa_84001;
  if (p6HotelSc) {
    var P6_HOTEL = {
      start: 'oa_84001_84010',
      scenes: ['oa_84001_84010', 'oa_84001_84011', 'oa_84001_84016', 'oa_84001_84017', 'oa_84001_84019']
    };
    function p6HotelLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p6HotelTotal(state) {
      return p6HotelLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p6HotelPay(state, need) {
      var left = Number(need) || 0;
      p6HotelLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function p6HotelEvidence(state) {
      return Number(state.flags.p6HotelEvidence) || 0;
    }
    p6HotelSc.fidelity = 'manual';
    p6HotelSc.how = '官方卡面手工化：10 个酒店房间/犯罪现场地点；第一幕在五个犯罪现场调查迹象，取得两处迹象后推进；第二幕在两处迹象上各放置 1/人线索，轮末完成推理。';
    p6HotelSc.start = P6_HOTEL.start;
    p6HotelSc.startLabel = '从225房间犯罪现场开始';
    p6HotelSc.startStage = 1;
    p6HotelSc.winOnFinalAct = false;
    p6HotelSc.boss = null;
    p6HotelSc.canResign = false;
    p6HotelSc.winText = '两处迹象拼成了完整的谋杀现场，你们在警察封锁酒店前指出了真凶。';
    p6HotelSc.loseText = '酒店的清场铃响了，所有证据都被装进黑色厢车。';
    p6HotelSc.act[0] = Object.assign(p6HotelSc.act[0], {
      clues: 0, autoAdvance: false,
      text: '目标：在犯罪现场调查迹象，取得两处迹象后推进。'
    });
    p6HotelSc.act[1] = Object.assign(p6HotelSc.act[1], {
      clues: 0, autoAdvance: false,
      text: '目标：在两处迹象上各放置 1/人线索，轮末完成推理。'
    });
    Object.keys(p6HotelSc.locations).forEach(function (id) {
      p6HotelSc.locations[id].inPlay = true;
      p6HotelSc.locations[id].revealed = true;
    });
    p6HotelSc.hooks = p6HotelSc.hooks || {};
    p6HotelSc.hooks.setup = function (state) {
      state.flags.p6HotelEvidence = 0;
      state.flags.p6HotelFound = {};
      state.flags.p6HotelPlaced = {};
      state.flags.p6HotelPoliceSpawned = false;
    };
    p6HotelSc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2 || state.flags.p6HotelPoliceSpawned) return;
      state.flags.p6HotelPoliceSpawned = true;
      var e = E.helpers.spawnEnemy(state, 'oa_e_84001_84009', 'oa_84001_84018');
      if (e) {
        e.health = 4 + p6HotelLiving(state).length;
        e.maxHealth = e.health;
        e.aloof = true;
        e.patrol = true;
        E.helpers.log(state, '阿卡姆警官来到酒店，开始封锁现场。');
      }
    };
    p6HotelSc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended' || state.act.stage !== 2) return;
      var found = Object.keys(state.flags.p6HotelFound || {}).filter(function (id) { return state.flags.p6HotelFound[id]; });
      var need = 1 * Math.max(1, p6HotelLiving(state).length);
      if (found.length >= 2 && found.every(function (id) { return (Number(state.flags.p6HotelPlaced[id]) || 0) >= need; })) {
        E.helpers.endGame(state, 'win', p6HotelSc.winText);
      }
    };
    p6HotelSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1 && P6_HOTEL.scenes.indexOf(loc.id) >= 0 && !(state.flags.p6HotelFound && state.flags.p6HotelFound[loc.id])) {
        list.push({
          label: '行动：调查犯罪现场（共同 1 线索，智力3）', cost: 1,
          can: function (st) { return p6HotelTotal(st) < 1 ? '线索不足 1' : null; },
          use: function (st, iv) {
            if (!p6HotelPay(st, 1)) return { text: '线索不够' };
            E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '现场被酒店员工清理过' };
            }
            st.flags.p6HotelFound[loc.id] = true;
            st.flags.p6HotelEvidence = p6HotelEvidence(st) + 1;
            E.helpers.log(st, '取得一处迹象（' + st.flags.p6HotelEvidence + '/2）。');
            if (st.flags.p6HotelEvidence >= 2) E.helpers.advanceAct(st);
            return { text: '取得迹象' };
          
});}
        });
      }
      if (state.act.stage === 2 && P6_HOTEL.scenes.indexOf(loc.id) >= 0
        && state.flags.p6HotelFound && state.flags.p6HotelFound[loc.id]
        && (Number(state.flags.p6HotelPlaced[loc.id]) || 0) < 1 * Math.max(1, p6HotelLiving(state).length)) {
        var need = 1 * Math.max(1, p6HotelLiving(state).length);
        list.push({
          label: '行动：在迹象上放线索（共同 ' + need + ' 线索）', cost: 1,
          can: function (st) { return p6HotelTotal(st) < need ? '线索不足 ' + need : null; },
          use: function (st) {
            if (!p6HotelPay(st, need)) return { text: '线索不够' };
            st.flags.p6HotelPlaced[loc.id] = need;
            E.helpers.log(st, loc.name + '的迹象被线索补全。');
            return { text: '迹象补全' };
          }
        });
      }
      return list;
    };
  }

  /* ------------------------------------------------------------------ */
  /* Heart of Madness · 疯狂之心 (08648)                                */
  /* ------------------------------------------------------------------ */
  var p6HeartSc = E.SCENARIOS.oa_08648;
  if (p6HeartSc) {
    var P6_HEART = {
      start: 'oa_08648_08649', seal: 'oa_08648_08656',
      samples: ['oa_08648_08649', 'oa_08648_08651', 'oa_08648_08653', 'oa_08648_08655']
    };
    E.ENEMIES.p6HeartShade = {
      key: 'p6HeartShade', cardId: '08648', name: '疯狂之心的投影',
      fight: 3, evade: 3, health: 4, damage: 1, horror: 1,
      hunter: true, traits: '异界. 投影', text: '猎手。被击败时不会离开游戏，除非疯狂之心被封印。'
    };
    function p6HeartLiving(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function p6HeartTotal(state) {
      return p6HeartLiving(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function p6HeartPay(state, need) {
      var left = Number(need) || 0;
      p6HeartLiving(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function p6HeartSamples(state) {
      return Number(state.flags.p6HeartSamples) || 0;
    }
    p6HeartSc.fidelity = 'manual';
    p6HeartSc.how = '官方卡面手工化：8 个伊夸遗迹地点；第一幕在四处遗迹采集异常样本，集齐四处后推进；第二幕在拱形走廊共同花费 3/人线索并完成意志检定，封印疯狂之心。';
    p6HeartSc.start = P6_HEART.start;
    p6HeartSc.startLabel = '从伊夸之门进入';
    p6HeartSc.startStage = 1;
    p6HeartSc.winOnFinalAct = false;
    p6HeartSc.boss = null;
    p6HeartSc.canResign = false;
    p6HeartSc.winText = '疯狂之心在拱形走廊里停止跳动，伊夸的遗迹重新沉入黑暗。';
    p6HeartSc.loseText = '原生质池漫过通道，你们成了疯狂之心的一部分。';
    p6HeartSc.act[0] = Object.assign(p6HeartSc.act[0], {
      clues: 0, autoAdvance: false,
      text: '目标：在四处遗迹采集异常样本。'
    });
    p6HeartSc.act[1] = Object.assign(p6HeartSc.act[1], {
      clues: 0, autoAdvance: false,
      text: '目标：在拱形走廊共同花费 3/人线索并完成意志检定，封印疯狂之心。'
    });
    Object.keys(p6HeartSc.locations).forEach(function (id) {
      p6HeartSc.locations[id].inPlay = true;
      p6HeartSc.locations[id].revealed = true;
    });
    p6HeartSc.hooks = p6HeartSc.hooks || {};
    p6HeartSc.hooks.setup = function (state) {
      state.flags.p6HeartSamples = 0;
      state.flags.p6HeartFound = {};
      state.flags.p6HeartShadeSpawned = false;
    };
    p6HeartSc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 2 || state.flags.p6HeartShadeSpawned) return;
      state.flags.p6HeartShadeSpawned = true;
      var e = E.helpers.spawnEnemy(state, 'p6HeartShade', 'oa_08648_08654');
      if (e) {
        e.health = 4 + 2 * Math.max(1, p6HeartLiving(state).length);
        e.maxHealth = e.health;
        e.hunter = true;
        E.helpers.log(state, '疯狂之心的投影从无光之海大厅里站起来。');
      }
    };
    p6HeartSc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1 && P6_HEART.samples.indexOf(loc.id) >= 0 && !(state.flags.p6HeartFound && state.flags.p6HeartFound[loc.id])) {
        list.push({
          label: '行动：采集异常样本（智力3）', cost: 1,
          can: function () { return null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 1, { direct: true });
              return { text: '样本在你手里活了过来' };
            }
            st.flags.p6HeartFound[loc.id] = true;
            st.flags.p6HeartSamples = p6HeartSamples(st) + 1;
            E.helpers.log(st, '取得异常样本（' + st.flags.p6HeartSamples + '/4）。');
            if (st.flags.p6HeartSamples >= 4) E.helpers.advanceAct(st);
            return { text: '取得样本' };
          
});}
        });
      }
      if (state.act.stage === 2 && loc.id === P6_HEART.seal) {
        var need = 3 * Math.max(1, p6HeartLiving(state).length);
        list.push({
          label: '行动：封印疯狂之心（共同 ' + need + ' 线索，意志4）', cost: 1,
          can: function (st) { return p6HeartTotal(st) < need ? '线索不足 ' + need : null; },
          use: function (st, iv) {
            if (!p6HeartPay(st, need)) return { text: '线索不够' };
            E.helpers.runTestThen(st, 'will', 4, Math.random, { inv: iv }, (ok) => {
if (!ok) {
              E.helpers.takeHorror(st, iv, 2, { direct: true });
              return { text: '疯狂之心还在跳动' };
            }
            E.helpers.endGame(st, 'win', p6HeartSc.winText);
            return { text: '疯狂之心被封印' };
          
});}
        });
      }
      return list;
    };
  }

})();

