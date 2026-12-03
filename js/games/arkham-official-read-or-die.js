/* Read or Die（90004）手工化：黛西·沃克与死书之灵 */
(function () {
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;

  var DAISY = 'scholar';
  var TOMES = ['01031', '01035', '01042', '01070'];
  var daisy = E.INVESTIGATORS.find(function (x) { return x.id === DAISY; });
  if (daisy) {
    TOMES.forEach(function (id) {
      if ((daisy.deck || []).indexOf(id) < 0) daisy.deck.push(id);
    });
  }

  E.CARDS.rodNecronomicon = {
    type: 'treachery', name: '死灵之书（进阶）', subtype: 'weakness', traits: '道具. 书籍',
    text: '进阶。显现：将死灵之书放置入场，放到你的威胁区域，带有3点恐惧。其上有恐惧时不能离场。其在场时，将你揭示的每个[elder_sign]视为[cultist]、[tablet]、[elder_thing]（三者全部结算）。行动：将1点恐惧移到黛西身上；若其上没有恐惧，弃掉它。'
  };

  var L = {
    quad: '02048', humanities: '02049', orne: '02050', union: '02051',
    dorm: '02052', admin: '02053', faculty: '02054', science: '02056'
  };
  var LOCS = [L.quad, L.humanities, L.orne, L.union, L.dorm, L.admin, L.faculty, L.science];

  function living(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
  }
  function log(state, text) { E.helpers.log(state, text); }
  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }
  function isTome(id) {
    var c = E.CARDS[id] || {};
    return /书籍|Tome/i.test(String(c.traits || ''));
  }
  function tomesInPlay(inv) {
    return (inv.assets || []).filter(function (id) { return isTome(id); });
  }
  function isDaisy(inv) { return inv && inv.id === DAISY; }
  function encDamage(state, inv, n) {
    return E.helpers.takeDamage(state, inv, n, { direct: !!state.flags.rodAforgomon });
  }
  function encHorror(state, inv, n) {
    return E.helpers.takeHorror(state, inv, n, { direct: !!state.flags.rodAforgomon });
  }
  function hiddenAt(state, locId) {
    state.flags.rodHidden = state.flags.rodHidden || {};
    return state.flags.rodHidden[locId] || (state.flags.rodHidden[locId] = []);
  }
  function bfsDistances(state, from) {
    var dist = {}; dist[from] = 0; var q = [from];
    while (q.length) {
      var id = q.shift();
      var loc = state.locations[id] || {};
      (loc.links || []).forEach(function (n) {
        if (dist[n] == null) { dist[n] = dist[id] + 1; q.push(n); }
      });
    }
    return dist;
  }
  function groupSpendClues(state, inv, locId, need) {
    var group = living(state).filter(function (p) { return p.location === locId; });
    var left = Number(need) || 0;
    var total = group.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    if (total < left) return false;
    group.forEach(function (p) {
      var take = Math.min(left, Number(p.clues) || 0);
      p.clues -= take; left -= take;
    });
    return left === 0;
  }
  function cardDrawnEffect(state, inv) {
    if (!inv.threats) inv.threats = [];
    var existing = inv.threats.find(function (t) { return t.rodNecronomicon; });
    if (existing) return;
    inv.threats.push({
      id: 'rodNecronomicon', name: '死灵之书（进阶）', rodNecronomicon: true,
      horror: 3, permanent: true, cost: 1, actionLabel: '行动：移1恐惧到自己',
      text: '其上有恐惧时不能离场；揭示古神印记时同时结算邪教徒、石板、旧日。',
      resolve: function (st, who, threat) {
        threat.horror -= 1;
        E.helpers.takeHorror(st, who, 1);
        if (threat.horror <= 0) {
          threat.discardOnResolve = true;
          log(st, '死灵之书上的恐惧已清空，弃掉它。');
        } else {
          threat.discardOnResolve = false;
          log(st, '将1点恐惧从死灵之书移到' + who.name + '。');
        }
        return { ok: true, state: st };
      }
    });
    log(state, '死灵之书（进阶）进入' + inv.name + '的威胁区域，带3点恐惧。');
  }

  /* ---------------- 遭遇牌效果 ---------------- */

  E.registerEncounterEffect('rodVisions', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'will', 5, rng || Math.random, { inv: inv }, function (success) {
      if (!success) {
        var by = Math.max(0, Number(state.lastTest && state.lastTest.by) || 0);
        for (var i = 0; i < by && (inv.deck || []).length; i++) inv.discard.push(inv.deck.shift());
        log(state, '未来的幻象：失败 ' + by + ' 点，弃掉牌库顶 ' + by + ' 张。');
      }
      return { ok: true, state: state };
    });
  });
  E.registerEncounterEffect('rodBeyondVeil', function (state, card, rng, inv) {
    if (!(inv.threats || []).some(function (t) { return t.rodBeyondVeil; })) {
      inv.threats = inv.threats || [];
      inv.threats.push({
        id: 'rodBeyondVeil', name: '帷幕之外', rodBeyondVeil: true, noAction: true,
        text: '牌库为空时：受到10点伤害并弃掉本卡。'
      });
    }
    E.helpers.drawEncounter(state, rng || Math.random, inv);
    log(state, '帷幕之外：获得涌动，再抽1张遭遇牌。');
  });
  E.registerEncounterEffect('rodPushedBeyond', function (state, card, rng, inv) {
    var assets = (inv.assets || []).filter(function (id) {
      var c = E.CARDS[id] || {};
      return c.type === 'asset' && !/剧情/.test(String(c.traits || ''));
    });
    if (!assets.length) { log(state, '被推入彼岸：没有可洗回的支援。'); return; }
    var id = assets[Math.floor((rng || Math.random)() * assets.length)];
    inv.assets.splice(inv.assets.indexOf(id), 1);
    inv.deck.push(id); shuffle(inv.deck);
    var top = inv.deck.splice(0, 3);
    top.forEach(function (x) { inv.discard.push(x); });
    var horror = top.indexOf(id) >= 0 ? 2 : 0;
    if (horror) encHorror(state, inv, horror);
    log(state, '被推入彼岸：将' + (E.CARDS[id] ? E.CARDS[id].name : id) + '洗回牌库，弃3张' + (horror ? '，弃到同名牌，受2恐惧。' : '。'));
  });
  E.registerEncounterEffect('rodTerrorBeyond', function (state, card, rng, inv) {
    state.flags.rodTerrorCount = (Number(state.flags.rodTerrorCount) || 0) + 1;
    state.pendingChoice = {
      id: 'rodTerrorType', inv: inv.id, invName: inv.name, title: '彼岸的恐惧：选择卡牌类型', text: '', data: {},
      options: [
        { key: 'asset', label: '支援' }, { key: 'event', label: '事件' }, { key: 'skill', label: '技能' }
      ]
    };
    state.pendingChoice.data.resumeMythos = true;
  });
  E.registerEncounterEffect('rodArcaneBarrier', function (state, card, rng, inv) {
    var loc = state.locations[inv.location];
    if (loc) {
      loc.rodBarrier = true;
      log(state, '奥术屏障附在' + loc.name + '。');
    }
  });
  E.registerEncounterEffect('rodAforgomon', function (state, card, rng, inv) {
    state.flags.rodAforgomon = true;
    log(state, '阿福戈蒙之光附在当前议程/计划：本剧本伤害与恐惧改为直接伤害/直接恐惧。');
  });
  E.registerEncounterEffect('rodThrall', function (state, card, rng, inv) {
    var best = L.quad, n = -1;
    LOCS.forEach(function (id) {
      var loc = state.locations[id]; if (!loc || loc.inPlay === false) return;
      if ((Number(loc.clues) || 0) > n) { n = Number(loc.clues) || 0; best = id; }
    });
    E.helpers.spawnEnemy(state, 'rodThrall', best);
    log(state, '教徒在' + state.locations[best].name + '生成。');
  });
  E.registerEncounterEffect('rodWizardOfYog', function (state, card, rng, inv) {
    E.helpers.spawnEnemy(state, 'rodWizard', inv.location);
    log(state, '犹格-索托斯巫师在' + state.locations[inv.location].name + '生成并开始猎手。');
  });
  E.registerEncounterEffect('rodWhippoorwill', function (state, card, rng, inv) {
    E.helpers.spawnEnemy(state, 'rodWhippoorwill', inv.location);
    log(state, '夜鹰在' + state.locations[inv.location].name + '生成。');
  });
  E.registerEncounterEffect('rodEagerDeath', function (state, card, rng, inv) {
    var diff = 2 + (Number(inv.damage) || 0);
    E.helpers.runTestThen(state, 'will', diff, rng || Math.random, { inv: inv }, function (success) {
      if (!success) encHorror(state, inv, 2);
      return { ok: true, state: state };
    });
  });
  E.registerEncounterEffect('rodAncientEvils', function (state) {
    state.agenda.doom = (Number(state.agenda.doom) || 0) + 1;
    log(state, '远古的邪恶：当前议程 +1 毁灭。');
    E.helpers.checkAct ? null : null;
  });
  E.registerEncounterEffect('rodLockedDoor', function (state, card, rng, inv) {
    var best = null, n = -1;
    LOCS.forEach(function (id) {
      var loc = state.locations[id];
      if (!loc || loc.inPlay === false || loc.rodLocked) return;
      if ((Number(loc.clues) || 0) > n) { n = Number(loc.clues) || 0; best = id; }
    });
    if (!best) best = inv.location;
    state.locations[best].rodLocked = true;
    state.locations[best].noInvestigate = true;
    log(state, '锁住的门附在' + state.locations[best].name + '，该地点不能调查；可用地点行动破门或撬锁。');
  });
  E.registerEncounterEffect('rodYithian', function (state, card, rng, inv) {
    E.helpers.spawnEnemy(state, 'rodYithian', inv.location);
    log(state, '伊斯观测者在' + state.locations[inv.location].name + '生成。');
  });
  E.registerEncounterEffect('rodOfferPower', function (state, card, rng, inv) {
    state.pendingChoice = {
      id: 'rodOfferPower', inv: inv.id, invName: inv.name, title: '力量的献礼：选择一项', text: '', data: {},
      options: [
        { key: 'draw', label: '抽2张牌，议程+2毁灭' },
        { key: 'horror', label: '承受2点恐惧' }
      ]
    };
    state.pendingChoice.data.resumeMythos = true;
  });

  /* ---------------- 剧本本体 ---------------- */

  var s = E.defineScenario({
    key: 'oa_90004', scenarioId: '90004',
    chapter: 'Parallel Investigators · 独立剧本',
    campaign: 'Parallel · 官方剧本',
    name: '死亡阅读', subtitle: 'Read or Die',
    englishName: 'Read or Die',
    order: 900040, xp: 3,
    fidelity: 'manual',
    start: L.orne, startLabel: '进入奥恩图书馆',
    canResign: false,
    intro: '又一副尸体被发现在黑窟。你循着线索追查，认为幕后主使是国会议员格雷先生。这是你从未遇过的案子——你能扳倒这样一位有权势的政客和他的同谋圈吗？',
    how: '官方挑战剧本手工化：8 个米斯卡塔尼克校园地点开局，黛西从奥恩图书馆出发；所有非弱点书籍从牌组取出，面朝下分置在离奥恩最远的各地点。黛西可花费每调查员1线索把所在地点1张面朝下玩家卡洗回牌库。凑齐4张书籍后用死书之灵的谈判（意志18，每张书籍-2）推进第1幕；议程12毁灭进入R2。',
    map: '02048>02049,02050,02051,02053,02056;02049>02050;02051>02052;02053>02054',
    locations: {
      [L.quad]: { clues: 0, shroud: 3, inPlay: true, revealed: true, traits: '米斯卡塔尼克', text: '[行动]：撤退。你离开校园，希望阿米蒂奇会原谅你。' },
      [L.humanities]: { clues: 2, shroud: 3, inPlay: true, revealed: true, traits: '米斯卡塔尼克', text: '强制 - 在你的回合结束时，如果你在人文学大楼：弃掉你牌库顶 X 张牌，X 等于你身上的恐惧。' },
      [L.orne]: { clues: 1, shroud: 3, inPlay: true, revealed: true, victory: 1, investigateCost: 2, traits: '米斯卡塔尼克', text: '调查奥恩图书馆必须额外花费1个行动。' },
      [L.union]: { clues: 2, shroud: 1, inPlay: true, revealed: true, traits: '米斯卡塔尼克', text: '强制 - 学生会揭示后：将放在一边的宿舍放置入场。（本剧本中宿舍已开局在场，忽略此条。）[行动][行动]：治愈1点伤害和1点恐惧。' },
      [L.dorm]: { clues: 3, shroud: 1, inPlay: true, revealed: true, victory: 1, traits: '米斯卡塔尼克', text: '目标 - 如果宿舍的调查员们共同花费3[每调查员]个线索：（→R2）。（本剧本忽略所有地点目标。）' },
      [L.admin]: { clues: 1, shroud: 4, inPlay: true, revealed: true, traits: '米斯卡塔尼克', text: '强制 - 行政大楼揭示后：将放在一边的教员办公室放置入场。强制 - 在你的回合结束时，如果你在行政大楼：弃掉你牌库顶1张牌。' },
      [L.faculty]: { clues: 2, shroud: 2, inPlay: true, revealed: true, victory: 1, traits: '米斯卡塔尼克', text: '强制 - 教员办公室揭示后：从遭遇牌库和弃牌堆查找一个[[类人]]敌人并生成在此，然后混洗遭遇牌库。目标 - 共同花费2[每调查员]个线索：（→R1）。（本剧本忽略地点目标。）' },
      [L.science]: { clues: 1, shroud: 2, inPlay: true, revealed: true, traits: '米斯卡塔尼克', text: '强制 - 科学大楼揭示后：将放在一边的炼金实验室放置入场。强制 - 当你在科学大楼进行[意志]检定失败时：受到1点伤害。' }
    },
    setup: [
      { op: 'inPlay', cards: LOCS, value: true }
    ],
    act: [{
      id: '90006', cardId: '90006', name: '快速阅读', label: '第1幕 · 快速阅读',
      clues: 0, resolution: 'R1', resolutionTitle: '多读一章',
      resolutionText: '你找到了封印死书之灵的咒文。图书馆的地板在一阵纸页旋风中裂开，死书之灵被重新锁回死灵之书。',
      text: '忽略所有地点上的目标。快速：如果你是黛西·沃克，你所在地点的调查员共同花费1[每调查员]个线索：将此地点下方的一张玩家卡洗入你的牌库。目标 - 在一切都太迟之前，找到驱逐死书之灵的方法。',
      advanceText: '（→R1）'
    }],
    agenda: [{
      id: '90005', cardId: '90005', name: '凡人求索', label: '议程1 · 凡人求索',
      doom: 12, terminal: true, resolution: 'R2', resolutionTitle: '阅读可能致命',
      resolutionText: '你保住了死灵之书，却只能希望被释放的存在不会再造成更多伤害。',
      frontText: '亨利·阿米蒂奇博士不占用盟友槽位，并获得“你拥有2个额外手槽，只能用于书籍支援”。‘爵士’马利根获得“[行动]：移动到一个至多3个连接距离的米斯卡塔尼克地点”。'
    }],
    enemies: {
      rodNamer: {
        card: '90007', name: '死书之灵', fight: 2, evade: 2, health: 3, damage: 1, horror: 1,
        hunter: true, elite: true, victory: 0, cannotDefeat: true, parley: { custom: true }, preyId: 'scholar', prey: '黛西·沃克',
        traits: '怪物. 幽灵. 精英',
        text: '猎手。猎物 - 仅黛西·沃克。强制 - 当死书之灵将要被击败时：改为将其完全治愈、横置并移动到奥恩图书馆。[行动]如果你是黛西·沃克且控制至少4个非弱点书籍支援：谈判。检定[意志](18)，每张书籍支援使难度-2。成功则推进计划。'
      },
      rodThrall: { card: '02086', name: '教徒', fight: 2, evade: 2, health: 2, damage: 1, horror: 1, retaliate: true, traits: '类人. 怪物. 憎恶', text: '生成 - 线索最多的地点。反击。' },
      rodWizard: { card: '02087', name: '犹格-索托斯的巫师', fight: 4, evade: 3, health: 3, damage: 1, horror: 1, hunter: true, victory: 1, traits: '类人. 巫师', text: '猎物 - 手牌最少。猎手。强制 - 当与其交战的调查员抽出[[咒术]]或[[契约]]卡时，它攻击该调查员。' },
      rodWhippoorwill: { card: '02090', name: '夜鹰', fight: 2, evade: 4, health: 1, damage: 1, horror: 1, aloof: true, hunter: true, traits: '生物', text: '冷漠。猎手。夜鹰所在地点的每名调查员得到-1[意志]、-1[智力]、-1[武力]、-1[敏捷]。' },
      rodYithian: { card: '01177', name: '伊斯观测者', fight: 4, evade: 3, health: 4, damage: 1, horror: 1, victory: 1, traits: '怪物. 伊斯', text: '猎物 - 手牌最少。强制 - 当伊斯观测者攻击你时：从你手中随机弃1张牌；若不能，本次攻击改为+1伤害和+1恐惧。' }
    },
    encounters: [
      { key: '02083', name: '未来的幻象', quantity: 3, effect: 'rodVisions' },
      { key: '02084', name: '帷幕之外', quantity: 3, effect: 'rodBeyondVeil' },
      { key: '02100', name: '被推入彼岸', quantity: 2, effect: 'rodPushedBeyond' },
      { key: '02101', name: '彼岸的恐惧', quantity: 2, effect: 'rodTerrorBeyond' },
      { key: '02102', name: '奥术屏障', quantity: 2, effect: 'rodArcaneBarrier' },
      { key: '02085', name: '阿福戈蒙之光', quantity: 2, effect: 'rodAforgomon' },
      { key: '02086', name: '教徒', quantity: 3, effect: 'rodThrall' },
      { key: '02087', name: '犹格-索托斯的巫师', quantity: 1, effect: 'rodWizardOfYog' },
      { key: '02090', name: '夜鹰', quantity: 3, effect: 'rodWhippoorwill' },
      { key: '02091', name: '渴望死亡', quantity: 2, effect: 'rodEagerDeath' },
      { key: '01166', name: '远古的邪恶', quantity: 3, effect: 'rodAncientEvils' },
      { key: '01174', name: '锁住的门', quantity: 2, effect: 'rodLockedDoor' },
      { key: '01177', name: '伊斯观测者', quantity: 2, effect: 'rodYithian' },
      { key: '01178', name: '力量的献礼', quantity: 2, effect: 'rodOfferPower' }
    ],
    resolutions: {
      R1: { label: 'R1 · 多读一章', text: '你找到了封印咒文，死书之灵被重新锁回死灵之书。', result: 'win', flags: { rodSealed: true } },
      R2: { label: 'R2 · 阅读可能致命', text: '你保住了死灵之书，却只能希望被释放的存在不会再造成更多伤害。', result: 'lose', flags: { rodEscaped: true } }
    },
    winText: '死书之灵被重新锁回死灵之书。',
    loseText: '死书之灵逃出了图书馆，校园被纸页与低语淹没。'
  });

  s.fidelity = 'manual';
  s.canResign = false;
  s.chaosBag = ['+1', '0', '0', '-1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto', 'elder_sign'];
  s.forceDirect = function (state) { return !!state.flags.rodAforgomon; };
  s.tokenRules = {
    skull: function (state) {
      var inv = state.inv;
      return -Math.max(1, isDaisy(inv) ? tomesInPlay(inv).length : 0);
    },
    tablet: -2, elder_thing: -3, elder_sign: 1
  };

  /* ---------------- 开局 ---------------- */

  s.hooks.setup = function (state) {
    var players = state.players || [];
    var daisyInv = players.find(function (p) { return p.id === DAISY; });
    players.forEach(function (p) {
      p.location = p === daisyInv ? L.orne : L.quad;
    });

    LOCS.forEach(function (id) {
      var loc = state.locations[id];
      if (!loc) return;
      loc.inPlay = true;
      loc.revealed = true;
    });

    if (daisyInv) {
      daisyInv.handSlots = (Number(daisyInv.handSlots) || 2) + 2;
      var hidden = {};
      LOCS.forEach(function (id) { hidden[id] = []; });
      var handTomes = (daisyInv.hand || []).filter(isTome);
      var tom = (daisyInv.deck || []).filter(isTome).concat(handTomes);
      daisyInv.deck = (daisyInv.deck || []).filter(function (id) { return !isTome(id); });
      daisyInv.hand = (daisyInv.hand || []).filter(function (id) { return !isTome(id); });
      var dist = bfsDistances(state, L.orne);
      var order = LOCS.filter(function (id) { return id !== L.quad; })
        .sort(function (a, b) { return (dist[b] || 0) - (dist[a] || 0); });
      order.forEach(function (id) {
        var card = tom.shift();
        if (card) hidden[id].push(card);
      });
      if (tom.length) hidden[L.orne] = hidden[L.orne].concat(tom);
      state.flags.rodHidden = hidden;
      state.flags.rodTomesSetAside = order.reduce(function (n, id) { return n + hidden[id].length; }, 0)
        + hidden[L.orne].length;
      log(state, '书籍分置完成：' + order.map(function (id) {
        return state.locations[id].name + ' ' + hidden[id].length;
      }).filter(function (x) { return !/ 0$/.test(x); }).join('、') + '。');
      if (state.flags.rodTomesSetAside < 4) {
        log(state, '警告：黛西牌组中的非弱点书籍少于4张，无法完成谈判前置。');
      }
      if (handTomes.length && (daisyInv.deck || []).length) {
        E.helpers.drawCards(state, daisyInv, handTomes.length);
      }
      state.storyAssets = state.storyAssets || [];
      state.storyAssets.push({
        key: 'rodArmitage', name: '亨利·阿米蒂奇博士', controller: daisyInv.id,
        location: daisyInv.location, maxHealth: 2, health: 2, maxSanity: 3, sanity: 3,
        text: '不占用盟友槽位；你拥有2个额外手槽，只能用于书籍支援。'
      });
      state.storyAssets.push({
        key: 'rodJazz', name: '“爵士”马利根', controller: null, location: L.science,
        maxHealth: 2, health: 2, maxSanity: 2, sanity: 2,
        actionLabel: '谈判（智力3）：取得控制',
        text: '未控制时：[行动]谈判，检定[智力](3)，成功取得控制。控制时：忽略未揭示米斯卡塔尼克地点的文本。'
      });
    }

    var namer = E.helpers.spawnEnemy(state, 'rodNamer', L.orne);
    if (namer) {
      namer.exhausted = true;
      namer.engaged = false;
      namer.engagedWith = [];
      namer.health = 3;
      log(state, '死书之灵在奥恩图书馆生成，横置且未交战。');
    }
  };

  s.locationAbilitiesFor = function (state, loc, inv) {
    if (!loc || !isDaisy(inv)) return [];
    var out = [];
    var cards = hiddenAt(state, loc.id);
    var need = Math.max(1, living(state).length);
    if (cards.length) out.push({
      label: '快速：共同花 ' + need + ' 线索，洗回1张面朝下玩家卡',
      cost: 0,
      can: function (st, who, at) {
        if (!isDaisy(who)) return '只有黛西·沃克能使用';
        if (!hiddenAt(st, at.id).length) return '此地点没有面朝下玩家卡';
        var total = living(st).filter(function (p) { return p.location === at.id; })
          .reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
        if (total < need) return '本地点线索不足 ' + need;
        return null;
      },
      use: function (st, who, at) {
        if (!isDaisy(who) || !groupSpendClues(st, who, at.id, need)) {
          return { ok: false, msg: '本地点线索不足 ' + need };
        }
        var hid = hiddenAt(st, at.id);
        var card = hid.pop();
        who.deck.push(card); shuffle(who.deck);
        log(st, who.name + '从' + at.name + '取回一张面朝下玩家卡并洗入牌库。');
        return { ok: true, text: '取回一张面朝下玩家卡' };
      }
    });
    if (loc.rodLocked) out.push({
      label: '行动：破门（武力4）或撬锁（敏捷4）', cost: 1,
      can: function (st, who, at) {
        if (!at.rodLocked) return '门已经被打开';
        if (st.pendingChoice) return '先处理当前选择';
        return null;
      },
      use: function (st, who, at) {
        st.pendingChoice = {
          id: 'rodPickLock', inv: who.id, invName: who.name, title: '锁住的门：选择检定', text: '', data: { loc: at.id },
          options: [
            { key: 'combat', label: '破门：武力4' },
            { key: 'agility', label: '撬锁：敏捷4' }
          ]
        };
        return { ok: true, text: '选择破门或撬锁' };
      }
    });
    return out;
  };

  s.storyAbilityFor = function (state, sa, inv) {
    if (!sa || sa.key !== 'rodJazz') return null;
    if (sa.controller !== inv.id) {
      return {
        label: '谈判（智力3）：取得控制', cost: 1,
        can: function (st, who, a) {
          if (a.controller && a.controller !== who.id) return '已被其他调查员控制';
          if (who.location !== a.location) return '必须与“爵士”马利根同处一地';
          if (who.id !== DAISY) return '只有黛西·沃克可以谈判';
          return null;
        },
        use: function (st, who, a) {
          E.helpers.runTestThen(st, 'int', 3, Math.random, { inv: who }, function (success) {
            if (success) {
              a.controller = who.id;
              log(st, who.name + '取得“爵士”马利根的控制权。');
            } else {
              log(st, '“爵士”马利根拒绝跟随。');
            }
            return { ok: true, state: st };
          });
          return { ok: true, text: '与“爵士”马利根谈判' };
        }
      };
    }
    return {
      label: '行动：移动至多3个连接', cost: 1,
      can: function (st, who, a) {
        if (who.location !== a.location) return '“爵士”马利根不在你所在地点';
        if (st.pendingChoice) return '先处理当前选择';
        return null;
      },
      use: function (st, who, a) {
        var dist = bfsDistances(st, who.location);
        var opts = Object.keys(dist).filter(function (id) { return id !== who.location && dist[id] <= 3; });
        if (!opts.length) return { ok: false, msg: '3个连接内没有可移动地点' };
        st.pendingChoice = {
          id: 'rodJazzMove', inv: who.id, invName: who.name, title: '“爵士”马利根：选择目的地', text: '', data: { sa: a.key },
          options: opts.map(function (id) { return { key: id, label: st.locations[id].name }; })
        };
        return { ok: true, text: '选择移动目的地' };
      }
    };
  };

  s.parleyFor = function (state, inv, enemy, rng) {
    if (!enemy || enemy.key !== 'rodNamer') return null;
    if (!isDaisy(inv)) return { ok: false, msg: '只有黛西·沃克能与死书之灵谈判' };
    var tomes = tomesInPlay(inv);
    if (tomes.length < 4) return { ok: false, msg: '需要控制至少4个非弱点书籍支援（当前 ' + tomes.length + '）' };
    var diff = Math.max(1, 18 - 2 * tomes.length);
    E.helpers.runTestThen(state, 'will', diff, rng || Math.random, { inv: inv }, function (success) {
      if (success) {
        log(state, '死书之灵的谈判成功，推进第1幕。');
        E.helpers.advanceAct(state);
      } else {
        log(state, '死书之灵的谈判失败。');
      }
      return { ok: true, state: state };
    });
    return { ok: true, state: state };
  };

  s.hooks.preMove = function (state, inv, cur, toLoc) {
    if (!cur || !cur.rodBarrier) return null;
    var pass = state.flags.rodBarrierPass;
    if (pass && pass.inv === inv.id && pass.to === toLoc.id) return null;
    if ((Number(inv.actions) || 0) < 1) return { block: true, msg: '行动点不够' };
    if (state.pendingTest) return { block: true, msg: '先完成奥术屏障检定' };
    E.helpers.runTestThen(state, 'will', 4, Math.random, { inv: inv }, function (success) {
      var pay = function () {
        inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
        inv.actionsUsedTurn = (Number(inv.actionsUsedTurn) || 0) + 1;
      };
      if (success) {
        cur.rodBarrier = false;
        pay();
        state.flags.rodBarrierPass = { inv: inv.id, to: toLoc.id };
        E.helpers.moveInvestigator(state, inv, toLoc.id);
        state.flags.rodBarrierPass = null;
        log(state, '奥术屏障：意志检定成功，弃掉屏障并继续移动。');
      } else {
        var n = Math.min(5, (inv.deck || []).length);
        for (var i = 0; i < n; i++) inv.discard.push(inv.deck.shift());
        pay();
        state.flags.rodBarrierPass = { inv: inv.id, to: toLoc.id };
        E.helpers.moveInvestigator(state, inv, toLoc.id);
        state.flags.rodBarrierPass = null;
        log(state, '奥术屏障：意志检定失败，选择弃掉牌库顶5张并继续移动（本次实际弃 ' + n + ' 张）。');
      }
      return { ok: true, state: state };
    });
    return { block: true, handled: true, msg: '奥术屏障：先通过意志4' };
  };

  s.hooks.enemyAttacked = function (state, payload) {
    var e = payload && payload.enemy;
    var inv = payload && payload.target;
    if (!e || !inv || e.key !== 'rodYithian') return;
    if ((inv.hand || []).length) {
      var idx = Math.floor(Math.random() * inv.hand.length);
      var card = inv.hand.splice(idx, 1)[0];
      inv.discard.push(card);
      log(state, '伊斯观测者：' + inv.name + '随机弃掉' + (E.CARDS[card] ? E.CARDS[card].name : card) + '。');
    } else {
      E.helpers.takeDamage(state, inv, 1, { direct: true });
      E.helpers.takeHorror(state, inv, 1, { direct: true });
      log(state, '伊斯观测者：' + inv.name + '没有手牌，攻击额外 +1 伤害和 +1 恐惧。');
    }
  };

  s.hooks.enemyWouldBeDefeated = function (state, payload) {
    var e = payload && payload.enemy;
    if (!e || e.key !== 'rodNamer' || Number(e.health) > 0) return;
    var max = Number(e.maxHealth) || 3;
    e.health = max;
    e.exhausted = true;
    e.engaged = false;
    e.engagedWith = [];
    e.location = L.orne;
    (state.players || []).forEach(function (p) {
      if (p.engagedWith) p.engagedWith = p.engagedWith.filter(function (x) { return x !== e.id; });
    });
    log(state, '死书之灵将要被击败：改为完全治愈、横置并移回奥恩图书馆。');
  };

  s.hooks.cardDrawn = function (state, payload) {
    if (payload && payload.cardId === 'rodNecronomicon') cardDrawnEffect(state, payload.inv);
    if (payload && payload.inv && payload.inv.deck && payload.inv.deck.length === 0) {
      var beyond = (payload.inv.threats || []).find(function (t) { return t.rodBeyondVeil; });
      if (beyond) {
        encDamage(state, payload.inv, 10);
        payload.inv.threats = payload.inv.threats.filter(function (t) { return t !== beyond; });
        log(state, '帷幕之外：牌库为空，受到10点伤害并弃掉本卡。');
      }
    }
  };

  s.hooks.roundEnd = function (state) {
    living(state).forEach(function (inv) {
      var loc = state.locations[inv.location];
      if (loc && loc.id === L.humanities && (Number(inv.horror) || 0) > 0) {
        var n = Math.min(Number(inv.horror), (inv.deck || []).length);
        for (var i = 0; i < n; i++) inv.discard.push(inv.deck.shift());
        if (n) log(state, '人文学大楼：' + inv.name + '因' + inv.horror + '点恐惧弃掉牌库顶' + n + '张。');
      }
      if (loc && loc.id === L.admin && (inv.deck || []).length) {
        inv.discard.push(inv.deck.shift());
        log(state, '行政大楼：' + inv.name + '弃掉牌库顶1张。');
      }
      var beyond = (inv.threats || []).find(function (t) { return t.rodBeyondVeil; });
      if (beyond && (inv.deck || []).length === 0) {
        encDamage(state, inv, 10);
        inv.threats = inv.threats.filter(function (t) { return t !== beyond; });
        log(state, '帷幕之外：牌库为空，受到10点伤害。');
      }
    });
  };

  s.hooks.testResolved = function (state, payload) {
    if (!payload) return;
    var inv = payload.inv;
    var loc = inv && state.locations[inv.location];
    if (!inv || !loc) return;
    if (!payload.success) {
      if (payload.token === 'cultist') {
        var n = Math.min(2, (inv.deck || []).length);
        for (var i = 0; i < n; i++) inv.discard.push(inv.deck.shift());
        log(state, '邪教徒：检定失败，弃掉牌库顶' + n + '张。');
      }
      if (payload.token === 'elder_thing' && isDaisy(inv)) {
        E.helpers.takeHorror(state, inv, 1);
        log(state, '旧日：检定失败，黛西受到1点恐惧。');
      }
      if (loc.id === L.science && payload.stat === 'will') {
        E.helpers.takeDamage(state, inv, 1);
        log(state, '科学大楼：意志检定失败，受到1点伤害。');
      }
    }
    if (payload.token === 'tablet' && payload.evade) {
      var margin = payload.success ? (Number(payload.successBy) || 0) : 0;
      if (margin < 2) {
        var e = (state.enemies || []).find(function (x) { return x.key === 'rodNamer' && x.health > 0; });
        if (e) {
          E.helpers.takeDamage(state, inv, Number(e.damage) || 0);
          if (state.phase !== 'ended') E.helpers.takeHorror(state, inv, Number(e.horror) || 0);
          log(state, '石板：对死书之灵的躲避未超过2点，死书之灵攻击' + inv.name + '。');
        }
      }
    }
    if (loc.rodBarrier) log(state, '奥术屏障仍在' + loc.name + '。');
  };

  s.statModifier = function (state, inv, key) {
    var pen = (state.enemies || []).some(function (e) {
      return e.health > 0 && e.key === 'rodWhippoorwill' && e.location === inv.location;
    });
    return pen ? -1 : 0;
  };

  s.hooks.choiceResolved = function (state, payload) {
    if (!payload || !payload.id) return;
    if (payload.id === 'rodTerrorType') {
      var type = payload.choice;
      var n = state.flags.rodTerrorCount > 1 ? 2 : 1;
      var choices = n > 1 ? [type, type === 'event' ? 'asset' : 'event'] : [type];
      living(state).forEach(function (p) {
        (p.hand || []).slice().forEach(function (id) {
          var c = E.CARDS[id] || {};
          if (choices.indexOf(c.type) >= 0) {
            p.hand.splice(p.hand.indexOf(id), 1);
            p.discard.push(id);
          }
        });
      });
      log(state, '彼岸的恐惧：所有调查员弃掉所选类型的牌。');
    }
    if (payload.id === 'rodOfferPower') {
      var inv = state.players.find(function (p) { return p.id === payload.inv; });
      if (!inv) return;
      if (payload.choice === 'draw') {
        E.helpers.drawCards(state, inv, 2);
        state.agenda.doom = (Number(state.agenda.doom) || 0) + 2;
        log(state, '力量的献礼：抽2张牌，议程+2毁灭。');
      } else {
        encHorror(state, inv, 2);
        log(state, '力量的献礼：受到2点恐惧。');
      }
    }
    if (payload.id === 'rodPickLock') {
      var lockedLoc = state.locations[(payload.data && payload.data.loc) || ''];
      if (lockedLoc) {
        E.helpers.runTestThen(state, payload.choice, 4, Math.random, { inv: state.players.find(function (x) { return x.id === payload.inv; }) }, function (success) {
          if (success) {
            lockedLoc.rodLocked = false;
            lockedLoc.noInvestigate = false;
            log(state, '锁住的门被打开：' + lockedLoc.name + '可以调查了。');
          } else {
            log(state, '破门/撬锁失败，' + lockedLoc.name + '仍然不能调查。');
          }
          return { ok: true, state: state };
        });
      }
    }
    if (payload.id === 'rodJazzMove') {
      var who = state.players.find(function (p) { return p.id === payload.inv; });
      if (who && state.locations[payload.choice]) {
        E.helpers.moveInvestigator(state, who, payload.choice);
        log(state, '“爵士”马利根把' + who.name + '带到' + state.locations[payload.choice].name + '。');
      }
    }
  };

  s.hooks.end = function (state) {
    if (state.resolution && state.resolution.result === 'win') {
      var daisyInv = state.players.find(function (p) { return p.id === DAISY; });
      var xp = Math.max(Number(state.victoryPoints) || 0, daisyInv ? tomesInPlay(daisyInv).length : 0);
      state.xpAward = xp;
      state.rodXPNote = 'R1：黛西的经验等于胜利区总值与场上书籍数中的较高者。';
    }
  };

  if (E.registerContent) {
    E.registerContent({ scenarios: { oa_90004: s } });
  }
})();
