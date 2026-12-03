/* Smoke and Mirrors / 迷烟重重（12133）手工化：Where There's Smoke, There's Fire */
(function () {
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;

  var START = 'smoke_miskatonic_quiet';
  var EAST = 'smoke_easttown';
  var ALL_IN_PLAY = ['smoke_miskatonic_quiet', 'smoke_downtown1', 'smoke_downtown2',
    'smoke_uptown1', 'smoke_uptown2', 'smoke_northside', 'smoke_easttown',
    'smoke_merchant', 'smoke_waterfront', 'smoke_southside', 'smoke_french'];
  var DOWNTOWNS = ['smoke_downtown1', 'smoke_downtown2'];
  var UPTOWNS = ['smoke_uptown1', 'smoke_uptown2'];
  var SUSPECTS = ['smokeDavid', 'smokeCornelia', 'smokeNaomi', 'smokeEarl', 'smokeAbigail', 'smokeMargaret'];

  function log(state, text) { E.helpers.log(state, text); }
  function living(state) { return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; }); }
  function shuffle(list, rng) {
    var r = rng || Math.random;
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }
  function loc(state, id) { return state.locations[id]; }
  function inPlayHeat(state, id) { var l = loc(state, id); return !!(l && l.inPlay !== false); }
  function underAct(state) {
    state.smokeUnderAct = state.smokeUnderAct || [];
    return state.smokeUnderAct;
  }
  function eliteVictory(state) {
    return (state.victoryDisplay || []).filter(function (x) { return x && x.elite; });
  }
  function eliteTotal(state) {
    return underAct(state).filter(function (x) { return x.elite; }).length + eliteVictory(state).length;
  }
  function checkSix(state) {
    if (state.phase === 'ended' || state.pendingResolution) return false;
    if (eliteTotal(state) < 6) return false;
    var r = E.helpers.advanceAct(state);
    if (r && r.ok) log(state, '六名精英已落网或在幕下：案件的线索已经足够。');
    return !!(r && r.ok);
  }
  function addVictoryElite(state, e) {
    if (!e || !e.elite) return;
    state.victoryDisplay = state.victoryDisplay || [];
    if (!state.victoryDisplay.some(function (x) { return x.id === (e.cardId || e.key) && x.name === e.name; })) {
      state.victoryDisplay.push({ id: e.cardId || e.key, name: e.name, victory: Number(e.victory) || 1, elite: true, source: 'enemy' });
    }
  }
  function placeUnderAct(state, e, why) {
    if (!e) return;
    e.health = 0;
    e.engaged = false;
    e.engagedWith = [];
    e.underAct = true;
    state.enemies = (state.enemies || []).filter(function (x) { return x !== e; });
    (state.players || []).forEach(function (p) {
      if (p.engagedWith) p.engagedWith = p.engagedWith.filter(function (id) { return id !== e.id; });
    });
    underAct(state).push({ key: e.key, name: e.name, cardId: e.cardId, elite: !!e.elite, victory: Number(e.victory) || 0, why: why || '' });
    state.enemies = (state.enemies || []).filter(function (x) { return x !== e; });
    (state.players || []).forEach(function (p) {
      p.engagedWith = (p.engagedWith || []).filter(function (id) { return String(id) !== String(e.id); });
    });
    log(state, e.name + ' ' + (why || '被安置在幕下') + '（精英 ' + eliteTotal(state) + ' / 6）。');
    checkOmega(state);
    checkSix(state);
  }
  function addLead(e) {
    e.smokeLead = (Number(e.smokeLead) || 0) + 1;
    return e.smokeLead;
  }
  function hasUnder(state, key) {
    return underAct(state).some(function (x) { return x.key === key; });
  }
  function suspectByKey(state, key) {
    return (state.enemies || []).find(function (e) { return e.key === key && e.health > 0; });
  }
  function addMark(state, inv) {
    inv.threats = inv.threats || [];
    if (inv.threats.some(function (t) { return t.smokeMark; })) return;
    inv.threats.push({ id: 'smokeMark-' + inv.id, cardId: '12137', name: '俄洛寇斯印记', smokeMark: true, text: '强制 - 你的回合结束时：受到1点伤害，如可能分配给一个支援。' });
    log(state, inv.name + ' 成为俄洛寇斯印记的持有者。');
  }
  function removeMark(state, inv) {
    if (!inv || !inv.threats) return false;
    var before = inv.threats.length;
    inv.threats = inv.threats.filter(function (t) { return !t.smokeMark; });
    if (inv.threats.length !== before) { log(state, inv.name + ' 弃掉俄洛寇斯印记。'); return true; }
    return false;
  }
  function enemyNoDoomNear(state, from) {
    var candidates = (state.enemies || []).filter(function (e) { return e.health > 0 && (Number(e.doom) || 0) === 0; });
    if (!candidates.length) return null;
    return candidates.slice().sort(function (a, b) {
      return distanceBetween(state, from, a.location) - distanceBetween(state, from, b.location);
    })[0];
  }
  function emptyLocations(state, from) {
    var ids = Object.keys(state.locations || {}).filter(function (id) { return inPlayHeat(state, id) && id !== from; });
    var empty = ids.filter(function (id) { return !living(state).some(function (p) { return p.location === id; }); });
    if (empty.length) ids = empty;
    return ids.sort(function (a, b) {
      return distanceBetween(state, from, a) - distanceBetween(state, from, b);
    });
  }
  function nearestOpenLocation(state, from) {
    var ids = emptyLocations(state, from);
    if (!ids.length) return from;
    return ids[0];
  }
  function distanceBetween(state, from, to) {
    if (from === to) return 0;
    var seen = {}, q = [[from, 0]];
    while (q.length) {
      var cur = q.shift();
      if (!cur[0] || seen[cur[0]]) continue;
      seen[cur[0]] = true;
      if (cur[0] === to) return cur[1];
      var l = state.locations[cur[0]];
      (l && l.links || []).forEach(function (id) { if (!seen[id]) q.push([id, cur[1] + 1]); });
    }
    var a = state.locations[from], b = state.locations[to];
    return (a && b) ? Math.abs((a.x || 0) - (b.x || 0)) + Math.abs((a.y || 0) - (b.y || 0)) : 999;
  }
  function fireDest(state, inv) {
    var list = fireDestList(state, inv);
    return list.length ? list[0] : null;
  }
  function fireDestList(state, inv) {
    var from = (inv || state.inv) ? (inv || state.inv).location : null;
    var ids = Object.keys(state.locations || {}).filter(function (id) {
      var l = state.locations[id];
      return l && l.inPlay !== false && !l.smokeFire;
    });
    if (!ids.length) return [];
    if (!from || !state.locations[from]) return ids.slice(0, 1);
    var distance = {};
    ids.forEach(function (id) { distance[id] = distanceBetween(state, from, id); });
    var min = Math.min.apply(null, ids.map(function (id) { return distance[id]; }));
    return ids.filter(function (id) { return distance[id] === min; })
      .sort(function (a, b) { return String(a) < String(b) ? -1 : 1; });
  }
  function attachFireAt(state, to, inv) {
    if (!to || !state.locations[to]) return;
    state.locations[to].smokeFire = true;
    addLocAttachment(state, to, '12129', '火焰！');
    log(state, '火焰！附着在' + state.locations[to].name + '。');
  }
  function cardDef(state, id) {
    return (E.CARDS && E.CARDS[id]) || {};
  }
  function addLocAttachment(state, locId, cardId, name) {
    state.attachments = state.attachments || [];
    if (state.attachments.some(function (a) {
      return a.targetType === 'location' && String(a.targetId) === String(locId) && a.cardId === cardId;
    })) return;
    state.attachments.push({ cardId: cardId, name: name, targetType: 'location', targetId: locId });
  }
  function removeLocAttachment(state, locId, cardId) {
    state.attachments = (state.attachments || []).filter(function (a) {
      return !(a.targetType === 'location' && String(a.targetId) === String(locId) && a.cardId === cardId);
    });
  }
  function askEastAlly(state, inv) {
    var allies = (inv.deck || []).filter(function (id) {
      var c = cardDef(state, id);
      return c.type === 'asset' && /盟友|Ally/.test(String(c.traits || '')) && (Number(c.cost) || 0) <= (Number(inv.resources) || 0);
    });
    if (!allies.length) { log(state, '东城区：牌库中没有可支付的盟友资产。'); return; }
    state.pendingChoice = {
      id: 'smokeEastAlly', inv: inv.id, invName: inv.name,
      title: '东城区', text: '选择1张盟友资产并支付其费用打出。',
      options: allies.slice(0, 12).map(function (id) { return { key: id, label: (cardDef(state, id).name || id) + '（' + cardDef(state, id).cost + '资源）' }; }),
      data: { source: 'smokeEastAlly' }
    };
  }
  function askQuiet(state, inv) {
    var cards = (inv.discard || []).filter(function (id) {
      var c = cardDef(state, id);
      return c.type === 'asset' && /书籍|法术|Tome|Spell/.test(String(c.traits || ''));
    });
    if (!cards.length) return;
    state.pendingChoice = {
      id: 'smokeQuiet', inv: inv.id, invName: inv.name,
      title: '安静的校园', text: '从弃牌堆选择1张书籍/法术资产，费用-2打出。',
      options: cards.slice(0, 12).map(function (id) {
        var c = cardDef(state, id), cost = Math.max(0, (Number(c.cost) || 0) - 2);
        return { key: id, label: (c.name || id) + '（' + cost + '资源）' };
      }),
      data: { source: 'smokeQuiet' }
    };
  }

  /* ---------------- 敌方数据 ---------------- */
  var enemies = {
    smokeElokoss: {
      card: '12179', name: '俄洛寇斯', subname: '余烬', fight: 5, evade: 5, health: 5,
      healthBonusPerInvestigator: 5, damage: 3, horror: 3, massive: true, retaliate: true,
      noAoO: true, hunter: false, cannotMove: true, elite: true, victory: 5, traits: '古神. 植物. 精英',
      text: '庞大。反击。俄洛寇斯获得 +5[per_investigator] 生命，不能移动，且不能进行趁乱攻击。\n[快速]花费每名调查员1个线索：在俄洛寇斯上放置1个线索。如果俄洛寇斯上有5个线索，(→R2)。'
    },
    smokeDavid: { card: '12139', name: '大卫·伦菲尔德', subname: '幻灭的末世论者', fight: 1, evade: 4, health: 5, horror: 1, aloof: true, elite: true, victory: 1, traits: '人形. 银暮会. 精英', text: '冷漠。\n[反应]在你成功调查大卫·伦菲尔德所在地点后：([codex] 1)。' },
    smokeCornelia: { card: '12140', name: '科妮莉亚·阿克利', subname: '精疲力竭的工头', fight: 3, evade: 3, health: 4, damage: 1, alert: true, elite: true, victory: 1, traits: '人形. 工人. 精英', text: '警觉。\n[反应]在你成功闪避科妮莉亚·阿克利后：重整她。([codex] 2)。' },
    smokeNaomi: { card: '12141', name: '娜奥米·奥班尼恩', subname: '掌控这座城市', fight: 4, evade: 2, health: 5, damage: 1, horror: 1, retaliate: true, elite: true, victory: 1, parley: { custom: true, label: '花费每名调查员1资源：谈判' }, traits: '人形. 辛迪加. 精英', text: '反击。\n[行动]花费每名调查员1资源：谈判。([codex] 3)。' },
    smokeEarl: { card: '12142', name: '厄尔·门罗警佐', subname: '腐败警察', fight: 3, evade: 3, health: 4, damage: 1, horror: 1, elite: true, victory: 1, parley: { custom: true, label: '谈判：战斗(4)' }, traits: '人形. 警察. 精英', text: '难以捉摸。\n[行动]：谈判。检定[combat](4)，门罗身上每点伤害使难度-1。成功则([codex] 4)。' },
    smokeAbigail: { card: '12143', name: '阿比盖尔·福尔曼', subname: '警惕的图书管理员', fight: 2, evade: 4, health: 4, horror: 1, aloof: true, elite: true, victory: 1, parley: { custom: true, label: '谈判：智力(X)' }, traits: '人形. 米斯卡塔尼克. 精英', text: '冷漠。\n[行动]：谈判。检定[intellect](X)，X为阿比盖尔所在地点的线索数。成功则在该地点放置1个线索。([codex] 5)。' },
    smokeMargaret: { card: '12144', name: '玛格丽特·刘', subname: '诱人的驻唱女歌手', fight: 1, evade: 5, health: 3, horror: 1, aloof: true, elite: true, victory: 1, traits: '人形. 社交名流. 精英', text: '冷漠。\n[反应]在你于玛格丽特·刘所在地点以2点或以上成功进行技能检定后：([codex] 6)。' },
    smokeServantRun: { card: '12138', name: '火焰仆从', subname: '在逃', fight: 4, evade: 4, health: 5, damage: 2, horror: 2, hunter: true, retaliate: true, elusive: true, elite: true, victory: 1, traits: '人形. 邪教徒. 精英', text: '难以捉摸。猎手。反击。\n强制 - 火焰仆从被击败时：([codex] Φ)。' },
    smokeServantSac: { card: '12180', name: '火焰仆从', subname: '自愿的祭品', fight: 4, evade: 4, health: 5, damage: 2, horror: 2, hunter: true, retaliate: true, elite: true, victory: 2, traits: '人形. 邪教徒. 精英', text: '猎手。反击。\n强制 - 火焰仆从被击败时：([codex] Φ)。' },
    smokeKnight: { card: '12177', name: '女王骑士', fight: 2, evade: 2, health: 5, damage: 2, hunter: true, victory: 1, traits: '人形. 邪教徒', text: '猎手。\n强制 - 女王骑士受到1点或以上伤害时：对俄洛寇斯造成1点伤害。' },
    smokeHerald: { card: '12178', name: '火焰先驱', fight: 4, evade: 2, health: 5, horror: 2, hunter: true, victory: 1, traits: '怪物', text: '猎手。\n强制 - 此敌人攻击后：治愈其所在地点每个敌人1点伤害。' },
    smokeRogue: { card: '12164', name: '流氓帮派分子', fight: 3, evade: 3, health: 3, damage: 1, hunter: true, retaliate: true, preyResources: true, traits: '人形. 辛迪加', text: '猎手。猎物-资源最多。反击。\n强制 - 流氓帮派分子与你交战后：失去1资源。若不能，它攻击你。' },
    smokeCantor: { card: '12121', name: '火焰唱诗班', fight: 2, evade: 2, health: 2, damage: 1, retaliate: true, traits: '人形. 邪教徒', text: '反击。' },
    smokeHellhound: { card: '12122', name: '地狱犬', fight: 2, evade: 4, health: 3, damage: 1, horror: 1, hunter: true, traits: '生物. 怪物', text: '猎手。\n强制 - 地狱犬在敌人阶段攻击你后：选择并弃掉你控制的一个支援。' },
    smokeBat: { card: '12162', name: '蝙蝠恐魔', fight: 3, evade: 4, health: 4, damage: 1, horror: 1, hunter: true, elusive: true, traits: '怪物', text: '难以捉摸。猎手。' },
    smokeWhippoorwill: { card: '12166', name: '夜鹰', fight: 2, evade: 4, health: 1, horror: 1, aloof: true, hunter: true, traits: '生物', text: '冷漠。猎手。\n夜鹰所在地点的每名调查员得到-1[willpower]、-1[intellect]、-1[combat]、-1[agility]。' },
    smokeZealot: { card: '12188', name: '狂信徒', fight: 2, evade: 2, health: 1, damage: 1, aloof: true, doom: 1, traits: '人形. 邪教徒', text: '冷漠。\n强制 - 此敌人入场后：在其上放置1个毁灭标记。' },
    smokeMagician: { card: '12189', name: '黑暗魔术师', fight: 4, evade: 2, health: 4, damage: 1, horror: 1, hunter: true, retaliate: true, victory: 1, traits: '人形. 邪教徒', text: '猎手。反击。\n强制 - 轮末：在最近的没有毁灭标记的敌人上放置1个毁灭标记。' }
  };

  /* ---------------- 地点 ---------------- */
  var locations = {
    smoke_miskatonic_quiet: { cardId: '12156', name: '米斯卡塔尼克大学', subname: '安静的校园', clues: 1, shroud: 2, x: 50, y: 18, reveal: true, victory: 1,
      links: ['smoke_northside', 'smoke_uptown1', 'smoke_easttown', 'smoke_french'], traits: '阿卡姆',
      text: '[行动]：从弃牌堆打出1张[[书籍]]或[[法术]]资产，费用-2。（每场游戏仅限一次）' },
    smoke_miskatonic_fire: { cardId: '12155', name: '米斯卡塔尼克大学', subname: '燃烧中', clues: 1, shroud: 4, x: 50, y: 18, victory: 1,
      links: ['smoke_northside', 'smoke_uptown1', 'smoke_easttown', 'smoke_french'], traits: '阿卡姆',
      text: '强制 - 调查阶段结束时：对米斯卡塔尼克大学的每张有生命的玩家卡造成1点直接伤害。' },
    smoke_downtown1: { cardId: '12145', name: '商业区', subname: '阿卡姆第一银行', clues: 2, shroud: 4, x: 50, y: 50, victory: 1,
      links: ['smoke_uptown1', 'smoke_merchant', 'smoke_easttown', 'smoke_southside'], traits: '阿卡姆',
      text: '[反应]在你于本地点发现1个或更多线索后：获得1资源。' },
    smoke_downtown2: { cardId: '12146', name: '商业区', subname: '阿卡姆疗养院', clues: 2, shroud: 4, x: 50, y: 50,
      links: ['smoke_uptown1', 'smoke_merchant', 'smoke_easttown', 'smoke_southside'], traits: '阿卡姆',
      text: '[反应]在你于本地点发现1个或更多线索后：治愈本地点1名调查员或[[盟友]]资产的1点恐惧。' },
    smoke_uptown1: { cardId: '12147', name: '住宅区', subname: '圣玛丽医院', clues: 2, shroud: 2, x: 28, y: 32,
      links: ['smoke_miskatonic_quiet', 'smoke_northside', 'smoke_downtown1', 'smoke_french'], traits: '阿卡姆',
      text: '[行动]：在本地点调查员和/或[[盟友]]资产之间治愈至多2点伤害。（每场游戏仅限一次）' },
    smoke_uptown2: { cardId: '12148', name: '住宅区', subname: '老式魔法商店', clues: 2, shroud: 3, x: 28, y: 32,
      links: ['smoke_miskatonic_quiet', 'smoke_northside', 'smoke_downtown1', 'smoke_french'], traits: '阿卡姆',
      text: '[行动]：从牌库顶9张中查找1张[[法术]]或[[仪式]]资产并加入手牌。混洗牌库。若没有加入任何卡，抽1张。' },
    smoke_northside: { cardId: '12149', name: '北区', clues: 2, shroud: 3, x: 22, y: 18,
      links: ['smoke_miskatonic_quiet', 'smoke_uptown1', 'smoke_merchant'], traits: '阿卡姆',
      text: '[行动]花费5资源：从任意已揭示的[[阿卡姆]]地点发现1个线索。（每轮仅限一次）' },
    smoke_easttown: { cardId: '12150', name: '东城区', clues: 1, shroud: 2, x: 72, y: 32,
      links: ['smoke_miskatonic_quiet', 'smoke_downtown1', 'smoke_merchant', 'smoke_waterfront'], traits: '阿卡姆',
      text: '[反应]在你发现东城区的最后一个线索后：从牌库查找1张[[盟友]]资产并打出（支付其费用）。混洗牌库。（每场游戏仅限一次）' },
    smoke_merchant: { cardId: '12151', name: '商人区', clues: 1, shroud: 3, x: 72, y: 50, traits: '阿卡姆. 中心',
      links: ['smoke_northside', 'smoke_downtown1', 'smoke_easttown', 'smoke_waterfront'],
      text: '[快速]在你的回合期间，如果游戏中正好有1或2名调查员：移动到一个连接地点。（每轮仅限一次）' },
    smoke_waterfront: { cardId: '12152', name: '河岸区', clues: 1, shroud: 1, x: 78, y: 72, investigateCost: 2, victory: 1, traits: '阿卡姆',
      links: ['smoke_easttown', 'smoke_merchant', 'smoke_southside'], text: '作为调查河岸区的额外费用，你必须花费1个行动。' },
    smoke_southside: { cardId: '12153', name: '南区', clues: 2, shroud: 2, x: 50, y: 76, traits: '阿卡姆',
      links: ['smoke_downtown1', 'smoke_waterfront', 'smoke_french'],
      text: '[行动][行动]：本地点调查员合计抽3张牌，自行分配。（团队每轮仅限一次）' },
    smoke_french: { cardId: '12154', name: '法国山', clues: 2, shroud: 4, x: 24, y: 64, victory: 1, traits: '阿卡姆',
      links: ['smoke_miskatonic_quiet', 'smoke_uptown1', 'smoke_southside'],
      text: '[行动]选择并弃掉你手中的1张牌：在你控制的一个资产上放置1个充能或秘密。（每轮仅限一次）' }
  };

  /* ---------------- 遭遇效果 ---------------- */
  E.registerEncounterEffect('smokeFire', function (state, card, rng, inv) {
    var list = fireDestList(state, inv);
    if (!list.length) return;
    if (list.length === 1) { attachFireAt(state, list[0], inv); return; }
    var lead = state.players[0] || inv;
    state.pendingChoice = {
      id: 'smokeFireTie', inv: lead.id, invName: lead.name,
      title: '火焰！', text: '多个地点距离相同，选择最近的附着地点。',
      options: list.slice(0, 12).map(function (id) { return { key: id, label: state.locations[id].name }; }),
      data: { source: 'smokeFireTie' }
    };
  });
  E.registerEncounterEffect('smokeNoxiousSmoke', function (state, card, rng, inv) {
    state.pendingChoice = {
      id: 'smokeNoxious', inv: inv.id, invName: inv.name,
      title: '有毒浓烟', text: '选择检定属性：意志或敏捷(3)。',
      options: [
        { key: 'will', label: '意志(3)' },
        { key: 'agi', label: '敏捷(3)' }
      ],
      data: { source: 'smokeNoxious' }
    };
  });
  E.registerEncounterEffect('smokeFlashFlood', function (state, card, rng, inv) {
    var l = state.locations[inv.location];
    if (!l) return;
    l.smokeFlood = 4;
    l.shroud = (Number(l.shroud) || 0) + 4;
    addLocAttachment(state, inv.location, '12159', '山洪');
    log(state, '山洪附着在' + l.name + '：隐蔽 +4。');
  });
  E.registerEncounterEffect('smokeArcaneLock', function (state, card, rng, inv) {
    var l = state.locations[inv.location];
    if (!l || l.smokeLock) return;
    l.smokeLock = true;
    addLocAttachment(state, inv.location, '12157', '奥术锁');
    log(state, '奥术锁附着在' + l.name + '。');
  });
  function askDownpour(state, inv, remaining) {
    if (!inv || remaining <= 0) { delete state.smokeDownpour; return; }
    state.smokeDownpour = { invId: inv.id, remaining: remaining };
    state.pendingChoice = {
      id: 'smokeDownpour', inv: inv.id, invName: inv.name,
      title: '暴雨', text: '还有 ' + remaining + ' 点失败：失去1个行动，或把1个线索放到当前地点。',
      options: [
        { key: 'action', label: '失去1个行动' },
        { key: 'clue', label: '放1个线索到当前地点' }
      ],
      data: { source: 'smokeDownpour' }
    };
  }
  E.registerEncounterEffect('smokeDownpour', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'agi', 3, rng, { inv: inv }, function (ok) {
      if (!ok) askDownpour(state, inv, Math.max(1, Number(state.lastTest && state.lastTest.by) || 1));
      return { ok: true, state: state };
    });
  });
  E.registerEncounterEffect('smokeExtraplanar', function (state, card, rng, inv) {
    var x = Math.max(1, (inv.hand || []).length);
    state.pendingChoice = {
      id: 'smokeExtraplanarAttr', inv: inv.id, invName: inv.name,
      title: '异界幻象', text: '选择检定属性：意志或智力（难度 X=' + x + '）。',
      options: [
        { key: 'will', label: '意志(' + x + ')' },
        { key: 'int', label: '智力(' + x + ')' }
      ],
      data: { source: 'smokeExtraplanarAttr', x: x }
    };
  });
  function resolveExtraplanar(state, inv, stat, x) {
    E.helpers.runTestThen(state, stat, x, Math.random, { inv: inv }, function (ok) {
      if (ok) return { ok: true, state: state };
      E.helpers.takeDamage(state, inv, 1);
      if (inv.hand && inv.hand.length) {
        var i = Math.floor(Math.random() * inv.hand.length);
        inv.discard.push(inv.hand[i]); inv.hand.splice(i, 1);
        log(state, '异界幻象：随机弃掉1张手牌。');
      }
      return { ok: true, state: state };
    });
  }
  E.registerEncounterEffect('smokeWildCompulsion', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'will', 3, rng, { inv: inv }, function (ok, res) {
      if (!ok) askWild(state, inv, Math.max(1, Number(res && res.failBy) || 1));
      return { ok: true, state: state };
    });
  });
  function askWild(state, inv, left) {
    if (left <= 0) { delete state.smokeWild; return; }
    var opts = [];
    if ((inv.hand || []).length) opts.push({ key: 'discard', label: '随机弃掉1张手牌' });
    if ((Number(inv.resources) || 0) > 0) opts.push({ key: 'resource', label: '失去1资源' });
    if (!opts.length) { delete state.smokeWild; return; }
    state.smokeWild = { inv: inv.id, left: left };
    state.pendingChoice = {
      id: 'smokeWild', inv: inv.id, invName: inv.name,
      title: '狂乱冲动', text: '还剩 ' + left + ' 次：随机弃1张手牌，或失去1资源。',
      options: opts,
      data: { source: 'smokeWild' }
    };
  }
  E.registerEncounterEffect('smokeUnnaturalDecay', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'will', 4, rng, { inv: inv }, function (ok) {
      if (!ok) {
        var assets = (inv.assetInstances || []).filter(function (x) { return !x.story; });
        if (assets.length) {
          state.pendingChoice = {
            id: 'smokeUnnatural', inv: inv.id, invName: inv.name,
            title: '不自然的衰败', text: '选择：在一个资产上放置1个毁灭标记，或受到2点伤害。',
            options: [
              { key: 'damage', label: '受到2点伤害' },
              { key: 'doom', label: '在资产上放1个毁灭标记' }
            ],
            data: { source: 'smokeUnnatural' }
          };
        } else E.helpers.takeDamage(state, inv, 2);
      }
      return { ok: true, state: state };
    });
  });
  E.registerEncounterEffect('smokePutridVapors', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'agi', 3, rng, { inv: inv }, function (ok) {
      if (!ok) {
        E.helpers.takeHorror(state, inv, 1);
        var assets = (inv.assetInstances || []).filter(function (x) { return !x.story; });
        if (assets.length) {
          state.pendingChoice = {
            id: 'smokePutrid', inv: inv.id, invName: inv.name,
            title: '腐臭蒸气', text: '选择并弃掉一个非剧情资产。',
            options: assets.slice(0, 10).map(function (a) { var c = cardDef(state, a.id); return { key: String(a.id), label: (c.name || a.name || a.id) }; }),
            data: { source: 'smokePutrid' }
          };
        }
      }
      return { ok: true, state: state };
    });
  });
  E.registerEncounterEffect('smokeRedHerring', function (state, card, rng, inv) {
    var diff = 2 + ((Number(inv.clues) || 0) >= 2 ? 2 : 0);
    E.helpers.runTestThen(state, 'int', diff, rng, { inv: inv }, function (ok) {
      if (!ok) {
        E.helpers.takeHorror(state, inv, 1);
        if ((Number(inv.clues) || 0) > 0) { inv.clues -= 1; state.locations[inv.location].clues += 1; }
      }
      return { ok: true, state: state };
    });
  });
  E.registerEncounterEffect('smokeCrossfire', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'agi', 3, rng, { inv: inv }, function (ok) {
      if (!ok) living(state).filter(function (p) { return p.location === inv.location; }).forEach(function (p) {
        E.helpers.takeDamage(state, p, 1);
      });
      return { ok: true, state: state };
    });
  });
  E.registerEncounterEffect('smokeEagerDeath', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'will', 2 + (Number(inv.damage) || 0), rng, { inv: inv }, function (ok) {
      if (!ok) E.helpers.takeHorror(state, inv, 2);
      return { ok: true, state: state };
    });
  });
  E.registerEncounterEffect('smokeAshenRebirth', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'will', 4, rng, { inv: inv }, function (ok) {
      if (!ok) {
        if ((Number(inv.damage) || 0) >= (Number(inv.horror) || 0)) E.helpers.takeDamage(state, inv, 2, { direct: true });
        else E.helpers.takeHorror(state, inv, 2, { direct: true });
      }
      return { ok: true, state: state };
    });
  });
  E.registerEncounterEffect('smokeRaising', function (state, card, rng, inv) {
    var e = enemyNoDoomNear(state, inv.location);
    if (e) { e.doom = (Number(e.doom) || 0) + 1; log(state, '疑心渐起：在' + e.name + '上放置1个毁灭标记。'); }
    else E.helpers.drawEncounter(state, rng, inv);
  });
  E.registerEncounterEffect('smokeAerial', function (state, card, rng, inv) {
    var candidates = (state.enemies || []).filter(function (e) { return e.health > 0 && !e.elite; });
    if (!candidates.length) return;
    var e = candidates.slice().sort(function (a, b) {
      return distanceBetween(state, a.location, inv.location) - distanceBetween(state, b.location, inv.location);
    })[0];
    var stepRes = E.helpers.nextStepToward(state, e.location, inv.location);
    var step = stepRes && stepRes.step;
    if (step && E.helpers.enterEnemyLocation(state, e, step) === false) return;
    if (step) {
      var targets = living(state).filter(function (p) { return p.location === e.location; });
      if (targets.length) {
        var target = targets.some(function (p) { return p.id === inv.id; }) ? inv : targets[0];
        e.engaged = true;
        e.engagedWith = [target.id];
        target.engagedWith = target.engagedWith || [];
        if (target.engagedWith.indexOf(e.id) < 0) target.engagedWith.push(e.id);
        E.helpers.enemyAttackNow(state, e, target, Number(e.damage) || 0, Number(e.horror) || 0);
        e.exhausted = true;
        log(state, '空中追逐：' + e.name + '移动到' + target.location + '并与' + target.name + '交战，立即攻击。');
      }
    }
    log(state, '空中追逐：' + e.name + '向' + (state.locations[e.location] || {}).name + '移动。');
  });
  E.registerEncounterEffect('smokeBlasphemous', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'will', 3, rng, { inv: inv }, function (ok, res) {
      if (!ok) {
        var n = Math.max(1, Number(res && res.failBy) || 1);
        var cult = (state.enemies || []).filter(function (e) { return e.cultist && (Number(e.doom) || 0) === 0; })[0];
        if (cult) cult.doom = (Number(cult.doom) || 0) + n;
        else E.helpers.drawEncounter(state, rng, inv);
      }
      return { ok: true, state: state };
    });
  });
  E.registerEncounterEffect('smokeTorment', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'will', 3, rng, { inv: inv }, function (ok) {
      if (!ok) {
        state.pendingChoice = {
          id: 'smokeTorment', inv: inv.id, invName: inv.name,
          peril: true,
          title: '折磨', text: 'Peril：仅由抽到本卡的调查员选择。选择一种卡牌类型：每名调查员弃掉1张该类型手牌。',
          options: [
            { key: 'asset', label: '支援' },
            { key: 'event', label: '事件' },
            { key: 'skill', label: '技能' }
          ],
          data: { source: 'smokeTorment' }
        };
      }
      return { ok: true, state: state };
    });
  });
  E.registerEncounterEffect('smokeDissonance', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'will', 3, rng, { inv: inv }, function (ok) {
      if (!ok) {
        inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
        state.pendingChoice = {
          id: 'smokeDissonance', inv: inv.id, invName: inv.name,
          title: '不谐之音', text: '选择一种卡牌类型：弃掉手中所有该类型的非弱点卡。',
          options: [
            { key: 'asset', label: '支援' },
            { key: 'event', label: '事件' },
            { key: 'skill', label: '技能' }
          ],
          data: { source: 'smokeDissonance' }
        };
      }
      return { ok: true, state: state };
    });
  });
  E.registerEncounterEffect('smokeMark', function (state, card, rng, inv) {
    addMark(state, inv);
  });
  E.registerEncounterEffect('smokeLangour', function (state, card, rng, inv) {
    inv.threats = inv.threats || [];
    if (!inv.threats.some(function (t) { return t.smokeLangour; })) {
      inv.threats.push({ id: 'smokeLangour-' + inv.id, cardId: '12193', name: '倦怠', smokeLangour: true, text: '强制 - 你的回合开始时：弃牌库顶牌。' });
    }
  });

  /* ---------------- 剧本 ---------------- */
  var s = {
    id: 'oa_12133', chapter: 'Core Set (2026)', campaign: 'Core (2026) · 官方剧本',
    name: '迷烟重重', subtitle: 'Smoke and Mirrors', order: 120030, xp: 3,
    fidelity: 'manual', start: START, startLabel: '进入米斯卡塔尼克大学',
    intro: '阿卡姆正在燃烧。你和朋友调查“灰烬教团”召唤古神俄洛寇斯的阴谋；朋友失踪了，只留下一份名单。',
    how: '手工化：9 个阿卡姆地点，随机商业区/住宅区各 1 个；2 张面朝下嫌疑人卡；俄洛寇斯在河岸区；6 名精英进入胜利区/幕下即推进 R1。',
    canResign: true,
    locations: locations,
    setup: [{ op: 'log', text: '设置：从商业区与住宅区各随机选 1 个地点入场，俄洛寇斯在河岸区生成。' }],
    enemies: enemies,
    encounters: [
      { key: 'smokeFireCard', id: '12129', name: '火焰！', quantity: 5, effect: 'smokeFire' },
      { key: 'smokeNoxious', id: '12130', name: '有毒浓烟', quantity: 2, effect: 'smokeNoxiousSmoke' },
      { key: 'smokeCantorCard', id: '12121', name: '火焰唱诗班', quantity: 2, enemy: 'smokeCantor' },
      { key: 'smokeHellhound', id: '12122', name: '地狱犬', quantity: 2, enemy: 'smokeHellhound' },
      { key: 'smokeExtraplanarCard', id: '12127', name: '异界幻象', quantity: 2, effect: 'smokeExtraplanar' },
      { key: 'smokeWildCard', id: '12128', name: '狂乱冲动', quantity: 2, effect: 'smokeWildCompulsion' },
      { key: 'smokeDownpourCard', id: '12158', name: '暴雨', quantity: 2, effect: 'smokeDownpour' },
      { key: 'smokeFlashCard', id: '12159', name: '山洪', quantity: 2, effect: 'smokeFlashFlood' },
      { key: 'smokeAshenCard', id: '12176', name: '灰烬重生', quantity: 2, effect: 'smokeAshenRebirth' },
      { key: 'smokeDecayCard', id: '12191', name: '不自然的衰败', quantity: 2, effect: 'smokeUnnaturalDecay' },
      { key: 'smokeVaporsCard', id: '12192', name: '腐臭蒸气', quantity: 2, effect: 'smokePutridVapors' },
      { key: 'smokeMarkCard', id: '12137', name: '俄洛寇斯印记', quantity: 4, effect: 'smokeMark' }
    ],
    act: [{
      id: '12136', cardId: '12136', name: '火焰预兆', label: '第1幕 · 火焰预兆',
      clues: 0, resolution: 'R1', resolutionTitle: 'R1 · 案件告破',
      autoAdvance: { custom: function (state) { return eliteTotal(state) >= 6; } },
      text: '[行动]组队花费每名调查员2个线索：翻开你所在地点下的面朝下卡。\n目标 - 如果胜利区和/或幕下合计有6名[[精英]]敌人，推进。'
    }],
    agenda: [
      { id: '12134', cardId: '12134', name: '阿卡姆仍在燃烧', label: '议程1 · 阿卡姆仍在燃烧', doom: 10,
        text: '[行动]：撤退。你回去与阿米蒂奇博士核对笔记。\n背面：每名调查员抽取1张俄洛寇斯印记弱点。' },
      { id: '12135', cardId: '12135', name: '浮现的邪恶', label: '议程2 · 浮现的邪恶', doom: 8, terminal: true,
        text: '[行动]：撤退。你回去与阿米蒂奇博士核对笔记。\n背面：每名调查员立即撤退。' }
    ],
    resolutions: {
      R1: { label: 'R1 · 永远切断连接', result: 'win', text: '实体容器被摧毁，连接被切断。阿卡姆得救，你的朋友作为英雄被铭记。' },
      R2: { label: 'R2 · 新仪式成功', result: 'win', text: '新仪式成功，俄洛寇斯的连接消退。阿卡姆得救。' },
      R3: { label: 'R3 · 阿卡姆化为灰烬', result: 'lose', text: '火焰又烧了三天，阿卡姆被烧成灰烬。' },
      R4: { label: 'R4 · 大半阿卡姆被烧毁', result: 'lose', text: '火焰又烧了两天，大半阿卡姆被烧毁。' },
      R5: { label: 'R5 · 半座阿卡姆被烧毁', result: 'lose', text: '火焰又烧了一天，半座阿卡姆被烧毁。' }
    },
    resignResolution: function (state) {
      var n = underAct(state).filter(function (x) { return x.elite; }).length;
      return n <= 1 ? 'R3' : n <= 3 ? 'R4' : 'R5';
    },
    winText: '六名精英已落网，你带着名单上的线索回到了阿米蒂奇博士那里。',
    loseText: '火焰吞没了阿卡姆。',
    chaosBag: ['+1', '0', '0', '-1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto', 'elder_sign'],
    tokenRules: {
      skull: function (state) { return -Math.min(5, eliteTotal(state)); },
      cultist: function () { return -1; },
      tablet: function () { return -3; },
      elder_thing: function () { return -1; },
      elder_sign: function () { return 1; }
    }
  };

  s.actProgress = function (state) {
    var n = Math.min(6, eliteTotal(state));
    return { text: '精英 ' + n + ' / 6', value: n, max: 6 };
  };

  /* ---------------- 开局 ---------------- */
  s.hooks = s.hooks || {};
  s.hooks.setup = function (state, payload) {
    var rng = (payload && payload.rng) || Math.random;
    state.flags = state.flags || {};
    state.smokeUnderAct = [];
    state.smokeOmega = false;
    state.smokeRallied = [];
    var downtown = shuffle(DOWNTOWNS.slice(), rng)[0];
    var uptown = shuffle(UPTOWNS.slice(), rng)[0];
    var fixed = [START, 'smoke_northside', 'smoke_easttown', 'smoke_merchant', 'smoke_waterfront', 'smoke_southside', 'smoke_french'];
    Object.keys(state.locations || {}).forEach(function (id) {
      var l = state.locations[id];
      if (!l) return;
      l.inPlay = (id === downtown || id === uptown || fixed.indexOf(id) >= 0);
      if (id === 'smoke_miskatonic_fire') l.inPlay = false;
      l.revealed = true;
      l.smokeUnder = null;
      l.links = (l.links || []).map(function (x) {
        if (x === 'smoke_downtown1' || x === 'smoke_downtown2') return downtown;
        if (x === 'smoke_uptown1' || x === 'smoke_uptown2') return uptown;
        return x;
      }).filter(function (x) { return x !== id; });
    });
    state.flags.downtownId = downtown;
    state.flags.uptownId = uptown;
    state.start = START;

    var e = E.helpers.spawnEnemy(state, 'smokeElokoss', EAST);
    if (e) {
      e.side = 'mother';
      e.subname = '烈焰之母';
      e.text = '猎手。庞大。反击。\n俄洛寇斯获得 +5[per_investigator] 生命。\n强制 - 在你闪避俄洛寇斯后：重整她。本轮剩余时间内她不能攻击你。';
      e.hunter = true;
      e.noAoO = false;
      e.cannotMove = false;
      e.clues = 0;
      log(state, '俄洛寇斯（烈焰之母）在' + state.locations[EAST].name + '登场。');
    }
    var armitage = { id: '12115', key: 'armitage12115', name: '亨利·阿米蒂奇博士', cardId: '12115', story: true, permanent: true, slot: null, controller: state.players[0].id };
    state.players[0].assetInstances = state.players[0].assetInstances || [];
    state.players[0].assetInstances.push(armitage);
    state.players.forEach(function (p) { p.stats.will += 1; p.stats.int += 1; });

    var clues = living(state).length === 1 ? 3 : living(state).length === 2 ? 2 : 0;
    if (clues) { state.players[0].clues += clues; log(state, state.players[0].name + ' 获得 ' + clues + ' 个线索。'); }
    if (living(state).length >= 4) state.agenda.doom += 1;

    var pool = ['smokeEarl', 'smokeAbigail', 'smokeCornelia'];
    shuffle(pool, rng);
    state.locations[downtown].smokeUnder = { key: pool[0], name: enemies[pool[0]].name };
    state.locations['smoke_southside'].smokeUnder = { key: pool[1], name: enemies[pool[1]].name };
    state.flags.smokeRemainingSuspects = [pool[2], 'smokeNaomi', 'smokeDavid', 'smokeMargaret'];
  };

  /* ---------------- 剧情辅助 ---------------- */
  function spawnOmegaRun(state, locId) {
    state.smokeOmega = true;
    state.smokeOmegaPending = false;
    E.helpers.spawnEnemy(state, 'smokeServantRun', locId);
    log(state, '[codex Ω] 在' + (state.locations[locId] ? state.locations[locId].name : '空地点') + '生成“火焰仆从（在逃）”，带2点伤害。');
    var s1 = (state.enemies || []).find(function (x) { return x.key === 'smokeServantRun'; });
    if (s1) s1.health = Math.max(1, (Number(s1.health) || 0) - 2);
  }
  function checkOmega(state) {
    if (state.smokeOmega || state.smokeOmegaPending || underAct(state).filter(function (x) { return x.elite; }).length < 4 || state.phase === 'ended') return;
    if ((state.victoryDisplay || []).some(function (x) { return x.id === '12179'; })) {
      var spots = emptyLocations(state, EAST);
      if (spots.length > 1 && !state.pendingChoice) {
        state.smokeOmegaPending = true;
        state.pendingChoice = {
          id: 'smokeOmegaLoc', inv: state.players[0].id, invName: state.players[0].name,
          title: '火焰仆从（在逃）', text: '选择一个空地点，生成带2点伤害的火焰仆从。',
          options: spots.slice(0, 12).map(function (id) { return { key: id, label: state.locations[id].name + ' · ' + (state.locations[id].subname || '') }; }),
          data: { source: 'smokeOmegaLoc' }
        };
        return;
      }
      spawnOmegaRun(state, spots[0] || nearestOpenLocation(state, EAST));
      return;
    }
    state.smokeOmega = true;
    var s2 = E.helpers.spawnEnemy(state, 'smokeServantSac', state.players[0].location);
    if (s2) { s2.exhausted = true; s2.health = Math.max(1, (Number(s2.health) || 0) - 2); }
    (state.enemies || []).forEach(function (x) { if (x.key === 'smokeElokoss') x.exhausted = true; });
    log(state, '[codex Ω] 在主导调查员地点生成“火焰仆从（自愿的祭品）”，带2点伤害。');
  }

  function codexDavid(state, inv, e) {
    if (!e || e.health <= 0) return;
    if (!e.first) {
      e.first = true;
      var misLoc = (state.locations.smoke_miskatonic_fire && state.locations.smoke_miskatonic_fire.inPlay)
        ? 'smoke_miskatonic_fire' : 'smoke_miskatonic_quiet';
      var herald = E.helpers.spawnEnemy(state, 'smokeHerald', misLoc);
      if (herald) { herald.exhausted = true; log(state, '[codex 1] 火焰先驱在米斯卡塔尼克大学横置登场。'); }
    }
    if ((Number(inv.clues) || 0) > 0) { inv.clues -= 1; e.smokeClues = (Number(e.smokeClues) || 0) + 1; }
    else { log(state, '[codex 1] 你没有线索可以放在大卫身上。'); return; }
    if (e.smokeClues < 2 && !state.pendingChoice) {
      state.smokeDavidExtra = { inv: inv.id, enemy: e.key };
      state.pendingChoice = {
        id: 'smokeDavidExtra', inv: inv.id, invName: inv.name,
        title: '大卫·伦菲尔德', text: '抽1张遭遇卡，在大卫身上再放1个线索？',
        options: [
          { key: 'yes', label: '抽取遭遇卡' },
          { key: 'no', label: '不抽取' }
        ],
        data: { source: 'smokeDavidExtra' }
      };
      return;
    }
    finishDavid(state, e);
  }
  function finishDavid(state, e) {
    if (!e || e.health <= 0) return;
    if ((Number(e.smokeClues) || 0) >= 2) {
      placeUnderAct(state, e, '[codex 1] 翻译手稿');
      log(state, '[codex 1] 每名调查员可以治愈2点伤害和2点恐惧。');
      queueMay(state, 'david');
    }
  }
  function queueMay(state, kind) {
    state.smokeMayQueue = state.smokeMayQueue || [];
    state.smokeMayQueue.push({ kind: kind, idx: 0 });
    runMayQueue(state);
  }
  function runMayQueue(state) {
    if (state.pendingChoice || state.pendingResolution || state.pendingInterrogation) return;
    var q = state.smokeMayQueue || [];
    if (!q.length) return;
    var task = q[0];
    var list = living(state);
    if (task.idx >= list.length) { q.shift(); state.smokeMayActive = null; return runMayQueue(state); }
    var p = list[task.idx];
    var options = [];
    var text = '';
    if (task.kind === 'david') {
      text = p.name + '：治愈2点伤害和2点恐惧？';
      options = [{ key: 'yes', label: '治愈' }, { key: 'no', label: '不治愈' }];
    } else if (task.kind === 'naomi') {
      text = p.name + '：获得至多3资源。';
      options = [0, 1, 2, 3].map(function (n) { return { key: String(n), label: n === 0 ? '不获得' : '获得' + n + '资源' }; });
    } else if (task.kind === 'margaret') {
      text = p.name + '：抽至多2张牌。';
      options = [0, 1, 2].map(function (n) { return { key: String(n), label: n === 0 ? '不抽牌' : '抽' + n + '张' }; });
    }
    state.smokeMayActive = { kind: task.kind, idx: task.idx, inv: p.id };
    state.pendingChoice = {
      id: 'smokeMay', inv: p.id, invName: p.name,
      title: 'Codex 收益', text: text, options: options,
      data: { source: 'smokeMay', kind: task.kind }
    };
  }
  function codexCornelia(state, inv, e) {
    if (!e || e.health <= 0) return;
    if (!e.smokeLead) addLead(e);
    placeUnderAct(state, e, '[codex 2] 民众的信任');
    var uptown = state.flags.uptownId || 'smoke_uptown1';
    state.locations[uptown].smokeUnder = state.locations[uptown].smokeUnder || { key: 'smokeMargaret', name: '玛格丽特·刘' };
    log(state, '[codex 2] 把玛格丽特·刘面朝下放在住宅区。');
  }
  function codexNaomi(state, inv, e) {
    if (!e || e.health <= 0) return;
    if (!e.smokeLead) {
      addLead(e);
      living(state).forEach(function (p) { p.clues += 1; });
      e.exhausted = true;
      e.engaged = false;
      e.engagedWith = [];
      log(state, '[codex 3] 每名调查员获得1个线索；娜奥米横置并解除交战。');
    }
    var places = ['smoke_northside', 'smoke_waterfront', 'smoke_french'];
    var haveAll = places.every(function (id) { var l = state.locations[id]; return l && l.smokeUnder; });
    if (!haveAll) {
      log(state, '[codex 3] 还需找回北区、河岸区与法国山的面朝下碎片。');
      return;
    }
    placeUnderAct(state, e, '[codex 3] 仪式斧');
    log(state, '[codex 3] 每名调查员可以获得至多3资源。');
    queueMay(state, 'naomi');
  }
  function codexEarl(state, inv, e) {
    if (!e || e.health <= 0) return;
    if (!e.smokeLead) addLead(e);
    placeUnderAct(state, e, '[codex 4] 信使');
    living(state).forEach(function (p) { p.clues += 2; });
    log(state, '[codex 4] 每名调查员获得2个线索。');
    var places = ['smoke_northside', 'smoke_waterfront', 'smoke_french'];
    var pool = ['smokeNaomi', 'smokeRogue', 'smokeRogue'];
    shuffle(pool, null);
    places.forEach(function (id, i) {
      var l = state.locations[id];
      if (l && !l.smokeUnder && pool[i]) l.smokeUnder = { key: pool[i], name: enemies[pool[i]] && enemies[pool[i]].name || '流氓帮派分子' };
    });
    log(state, '[codex 4] 把娜奥米与2名流氓帮派分子面朝下放在北区、河岸区和法国山。');
  }
  function codexAbigail(state, inv, e) {
    if (!e || e.health <= 0) return;
    if (!e.smokeLead) addLead(e);
    placeUnderAct(state, e, '[codex 5] 亚历山大的手稿');
    state.locations['smoke_miskatonic_quiet'].inPlay = false;
    state.locations['smoke_miskatonic_fire'].inPlay = true;
    state.locations['smoke_miskatonic_fire'].revealed = true;
    state.locations['smoke_miskatonic_fire'].clues = (Number(state.locations['smoke_miskatonic_quiet'].clues) || 0) + 2;
    (state.attachments || []).forEach(function (a) {
      if (a.targetType === 'location' && String(a.targetId) === 'smoke_miskatonic_quiet') a.targetId = 'smoke_miskatonic_fire';
    });
    state.locations['smoke_miskatonic_fire'].smokeUnder = { key: 'smokeDavid', name: '大卫·伦菲尔德' };
    (state.players || []).forEach(function (p) { if (p.location === 'smoke_miskatonic_quiet') p.location = 'smoke_miskatonic_fire'; });
    log(state, '[codex 5] 米斯卡塔尼克大学换成燃烧中版本，并放入大卫·伦菲尔德。');
  }
  function codexMargaret(state, inv, e) {
    if (!e || e.health <= 0) return;
    if (!e.smokeLead) { e.smokeLead = 1; var k = E.helpers.spawnEnemy(state, 'smokeKnight', state.flags.uptownId || 'smoke_uptown1'); if (k) k.exhausted = true; log(state, '[codex 6] 女王骑士在住宅区横置登场。'); }
    var here = state.locations[e.location];
    if (!here || !here.smokeRally) {
      if (here) here.smokeRally = true;
      state.smokeRallied = state.smokeRallied || [];
      if (state.smokeRallied.indexOf(e.location) < 0) state.smokeRallied.push(e.location);
      log(state, '[codex 6] 在' + (here ? here.name : '地点') + '聚集民众。');
    }
    var dests = ((here && here.links) || []).filter(function (id) { return inPlayHeat(state, id); });
    if (dests.length && !state.pendingChoice) {
      state.smokeMargaretMove = { enemy: e.key, inv: inv.id };
      state.pendingChoice = {
        id: 'smokeMargaretMove', inv: inv.id, invName: inv.name,
        title: '玛格丽特·刘', text: '你可以将玛格丽特移动到任意连接地点。',
        options: dests.map(function (id) { return { key: id, label: state.locations[id].name }; }).concat([{ key: 'stay', label: '留在原地' }]),
        data: { source: 'smokeMargaretMove' }
      };
      return;
    }
    finishMargaret(state, e);
  }
  function finishMargaret(state, e) {
    if (!e) return;
    if ((state.smokeRallied || []).length >= 2) {
      placeUnderAct(state, e, '[codex 6] 阿卡姆团结');
      log(state, '[codex 6] 每名调查员可以抽至多2张牌。');
      queueMay(state, 'margaret');
    }
  }
  function codexServant(state, e) {
    placeUnderAct(state, e, '[codex Φ] 遗物');
    var elokoss = (state.enemies || []).find(function (x) { return x.key === 'smokeElokoss'; });
    if ((state.victoryDisplay || []).some(function (x) { return x.id === '12179'; })) {
      if (!state.pendingResolution) state.pendingResolution = { id: 'smoke-r1', title: 'R1 · 永远切断连接', text: '仪式完成，连接被切断。', choices: ['R1'] };
      return;
    }
    if (elokoss) {
      elokoss.side = 'embers';
      elokoss.subname = '余烬';
      elokoss.text = '庞大。反击。\n俄洛寇斯获得 +5[per_investigator] 生命，不能移动，且不能进行趁乱攻击。\n[快速]花费每名调查员1个线索：在俄洛寇斯上放置1个线索。如果俄洛寇斯上有5个线索，(→R2)。';
      elokoss.hunter = false;
      elokoss.noAoO = true;
      elokoss.cannotMove = true;
      elokoss.clues = 3;
      log(state, '[codex Φ] 俄洛寇斯翻至“余烬”面，保留伤害，并放置3个线索。');
    }
  }

  s.parleyFor = function (state, inv, e) {
    if (!e || e.health <= 0) return { ok: false, msg: '这个敌人已经不在场' };
    if (e.key === 'smokeNaomi') {
      var need = Math.max(1, living(state).length);
      if ((Number(inv.resources) || 0) < need) return { ok: false, msg: '需要 ' + need + ' 资源' };
      inv.resources -= need;
      log(state, inv.name + ' 花费 ' + need + ' 资源与娜奥米谈判。');
      codexNaomi(state, inv, e);
      return { ok: true, state: state };
    }
    if (e.key === 'smokeEarl') {
      var diff = Math.max(0, 4 - (Number(e.maxHealth) - Number(e.health)));
      return E.helpers.runTestThen(state, 'combat', diff, Math.random, { inv: inv }, function (ok) {
        if (ok) codexEarl(state, inv, e);
        else log(state, '厄尔·门罗拒绝合作。');
        return { ok: true, state: state };
      });
    }
    if (e.key === 'smokeAbigail') {
      var l = state.locations[e.location] || {};
      var x = Math.max(1, Number(l.clues) || 0);
      return E.helpers.runTestThen(state, 'int', x, Math.random, { inv: inv }, function (ok) {
        if (ok) {
          l.clues = (Number(l.clues) || 0) + 1;
          codexAbigail(state, inv, e);
        } else log(state, '阿比盖尔·福尔曼无法集中精神。');
        return { ok: true, state: state };
      });
    }
    return { ok: false, msg: '这个敌人没有可用的谈判。' };
  };

  /* ---------------- 地点行动 ---------------- */
  function askSouthside(state, loc, left) {
    var here = living(state).filter(function (p) { return p.location === loc; });
    if (!here.length || left <= 0) { delete state.smokeSouth; return; }
    if (here.length === 1) {
      E.helpers.drawCards(state, here[0], left);
      log(state, '南区：' + here[0].name + ' 抽 ' + left + ' 张牌。');
      delete state.smokeSouth;
      return;
    }
    state.smokeSouth = { loc: loc, left: left };
    state.pendingChoice = {
      id: 'smokeSouthside', inv: state.inv && state.inv.id, invName: '南区',
      title: '南区', text: '还剩 ' + left + ' 张牌，选择本地点的一名调查员抽取。',
      options: here.map(function (p) { return { key: p.id, label: p.name + '（手牌 ' + (p.hand || []).length + '）' }; }),
      data: { source: 'smokeSouthside' }
    };
  }

  function askUptownHeal(state, inv, loc, left) {
    var pool = [];
    living(state).filter(function (p) { return p.location === loc.id; }).forEach(function (p) {
      if ((Number(p.damage) || 0) > 0) pool.push({ key: 'inv:' + p.id, owner: p.id, label: p.name + '（伤害 ' + p.damage + '）' });
      (p.assetInstances || []).forEach(function (a) {
        if (a.story || (Number(a.damage) || 0) <= 0) return;
        var c = cardDef(state, a.id);
        if (a.slot === 'ally' || /盟友/.test(String(c.traits || ''))) {
          pool.push({ key: 'asset:' + p.id + ':' + a.id, owner: p.id, assetId: a.id, label: (c.name || a.name || a.id) + '（伤害 ' + a.damage + '）' });
        }
      });
    });
    if (!pool.length || left <= 0) { delete state.smokeUptown; return; }
    state.smokeUptown = { loc: loc.id, left: left, pool: pool };
    state.pendingChoice = {
      id: 'smokeUptownHeal', inv: inv.id, invName: inv.name,
      title: '圣玛丽医院', text: '治愈1点伤害（还可治愈 ' + left + ' 点）。',
      options: pool.map(function (x) { return { key: x.key, label: x.label }; }),
      data: { source: 'smokeUptownHeal' }
    };
  }

  s.locationAbilitiesFor = function (state, l, inv) {
    var out = [];
    if (!l || !inv) return out;
    if (l.smokeUnder) {
      out.push({
        label: '行动：组队花每名调查员2线索，翻开本地点面朝下卡',
        cost: 1,
        can: function (st, who, at) {
          var here = living(st).filter(function (p) { return p.location === at.id; });
          if (!here.length) return '本地点没有调查员';
          if (here.some(function (p) { return (Number(p.clues) || 0) < 2; })) return '每名调查员需要各 2 个线索';
          return null;
        },
        use: function (st, who, at) {
          var here = living(st).filter(function (p) { return p.location === at.id; });
          here.forEach(function (p) { p.clues -= 2; });
          var u = at.smokeUnder;
          at.smokeUnder = null;
          if (!u) return { ok: false, msg: '这里没有面朝下的卡' };
          var e = E.helpers.spawnEnemy(st, u.key, at.id);
          if (e) {
            if (e.aloof) { e.engaged = false; e.engagedWith = []; }
            else {
              e.engaged = true; e.engagedWith = [who.id];
              who.engagedWith = who.engagedWith || [];
              if (who.engagedWith.indexOf(e.id) < 0) who.engagedWith.push(e.id);
            }
            log(st, '翻开 ' + e.name + '，在' + at.name + '登场。');
          }
          return { ok: true, text: '翻开 ' + u.name };
        }
      });
    }
    if (l.smokeFire) {
      out.push({
        label: '行动：敏捷(3)扑灭火焰！',
        cost: 1,
        can: function () { return null; },
        use: function (st, who, at) {
          return E.helpers.runTestThen(st, 'agi', 3, Math.random, { inv: who }, function (ok) {
            if (ok) { at.smokeFire = false; removeLocAttachment(st, at.id, '12129'); log(st, at.name + '的火焰被扑灭。'); }
            return { ok: true, state: st };
          });
        }
      });
    }
    if (l.smokeLock) {
      ['will', 'int'].forEach(function (stat) {
        out.push({
          label: '行动：' + (stat === 'will' ? '意志' : '智力') + '(4)破解奥术锁',
          cost: 1,
          can: function () { return null; },
          use: function (st, who, at) {
            return E.helpers.runTestThen(st, stat, 4, Math.random, { inv: who }, function (ok) {
              if (ok) { at.smokeLock = false; removeLocAttachment(st, at.id, '12157'); log(st, at.name + '的奥术锁被破解。'); }
              return { ok: true, state: st };
            });
          }
        });
      });
    }
    if (inv.threats && inv.threats.some(function (t) { return t.smokeMark; })) {
      out.push({
        label: '行动×2：弃掉俄洛寇斯印记',
        cost: 2,
        can: function () { return null; },
        use: function (st, who) { removeMark(st, who); return { ok: true, text: '弃掉俄洛寇斯印记' }; }
      });
    }
    if (inv.threats && inv.threats.some(function (t) { return t.smokeLangour; })) {
      out.push({
        label: '行动×2：弃掉倦怠',
        cost: 2,
        can: function () { return null; },
        use: function (st, who) {
          who.threats = (who.threats || []).filter(function (t) { return !t.smokeLangour; });
          return { ok: true, text: '弃掉倦怠' };
        }
      });
    }
    if (l.id === 'smoke_miskatonic_quiet') {
      out.push({
        label: '行动：从弃牌堆打出书籍/法术资产，费用-2（每场一次）',
        cost: 1,
        can: function (st, who) {
          if (st.flags.smokeQuietUsed) return '本场已用过';
          var hits = (who.discard || []).filter(function (id) {
            var c = cardDef(st, id);
            return c.type === 'asset' && /书籍|法术|Tome|Spell/.test(String(c.traits || ''));
          });
          if (!hits.length) return '弃牌堆没有书籍/法术资产';
          var min = Math.min.apply(null, hits.map(function (id) { return Math.max(0, (Number(cardDef(st, id).cost) || 0) - 2); }));
          if ((Number(who.resources) || 0) < min) return '资源不够';
          return null;
        },
        use: function (st, who) { askQuiet(st, who); return { ok: true, text: '选择弃牌堆中的书籍/法术资产' }; }
      });
    }
    if (l.id === EAST) {
      var el = (state.enemies || []).find(function (e) { return e.key === 'smokeElokoss' && e.health > 0; });
      if (el && el.side === 'embers') {
        out.push({
          label: '快速：花每名调查员1线索，在俄洛寇斯上放1线索',
          cost: 0,
          can: function (st, who, at) {
            var need = Math.max(1, living(st).length);
            if ((Number(who.clues) || 0) < need) return '线索不足 ' + need;
            if ((Number(el.clues) || 0) >= 5) return '俄洛寇斯已有5个线索';
            return null;
          },
          use: function (st, who) {
            var need = Math.max(1, living(st).length);
            who.clues -= need;
            el.clues = (Number(el.clues) || 0) + 1;
            log(st, '在俄洛寇斯上放置1个线索（' + el.clues + ' / 5）。');
            if (el.clues >= 5 && !st.pendingResolution) {
              st.pendingResolution = { id: 'smoke-r2', title: 'R2 · 新仪式成功', text: '五段线索拼合，仪式完成。', choices: ['R2'] };
            }
            return { ok: true, text: '俄洛寇斯线索 ' + el.clues + ' / 5' };
          }
        });
      }
    }
    if (l.id === 'smoke_northside') {
      out.push({
        label: '行动：花5资源，从任意已揭示阿卡姆地点发现1线索',
        cost: 1,
        can: function (st, who) {
          if ((Number(who.resources) || 0) < 5) return '资源不足 5';
          if (!st.flags.smokeNorthRound || st.flags.smokeNorthRound !== st.round) return null;
          return '本轮已经用过';
        },
        use: function (st, who) {
          who.resources -= 5;
          st.flags.smokeNorthRound = st.round;
          var pool = Object.keys(st.locations).filter(function (id) {
            var x = st.locations[id];
            return x && x.inPlay !== false && x.revealed && (Number(x.clues) || 0) > 0;
          });
          if (!pool.length) return { ok: true, text: '没有可发现线索的地点' };
          st.pendingChoice = { id: 'smokeNorthside', inv: who.id, title: '北区：选择地点', text: '从任意已揭示的阿卡姆地点发现1个线索。', options: pool.map(function (id) { return { key: id, label: st.locations[id].name + '（' + st.locations[id].clues + '）' }; }) };
          return { ok: true, text: '选择地点' };
        }
      });
    }
    if (l.id === 'smoke_uptown1') {
      out.push({
        label: '行动：治愈至多2点伤害（每场一次）',
        cost: 1,
        can: function (st, who) { return who.smokeUptownHeal ? '本场已用过' : null; },
        use: function (st, who, at) {
          who.smokeUptownHeal = true;
          askUptownHeal(st, who, at, 2);
          return { ok: true, text: '选择治愈目标' };
        }
      });
    }
    if (l.id === 'smoke_uptown2') {
      out.push({
        label: '行动：检索牌库顶9张法术/仪式资产',
        cost: 1,
        can: function (st, who) { return (who.deck || []).length ? null : '牌库为空'; },
        use: function (st, who) {
          var top = (who.deck || []).slice(0, 9);
          var hits = top.filter(function (id) { var c = cardDef(st, id); return /法术|仪式/.test(String(c.traits || '')) && c.type === 'asset'; });
          if (!hits.length) { E.helpers.drawCards(st, who, 1); return { ok: true, text: '没有找到，抽1张' }; }
          if (hits.length === 1) {
            var ix = (who.deck || []).indexOf(hits[0]);
            if (ix >= 0) who.deck.splice(ix, 1);
            who.hand.push(hits[0]);
            who.deck = shuffle(who.deck, Math.random);
            return { ok: true, text: '加入 ' + (cardDef(st, hits[0]).name || hits[0]) };
          }
          st.smokeShop = { hits: hits.slice() };
          st.pendingChoice = {
            id: 'smokeShop', inv: who.id, invName: who.name,
            title: '老式魔法商店', text: '从牌库顶9张中选择1张法术或仪式资产加入手牌。',
            options: hits.map(function (id) { return { key: id, label: (cardDef(st, id).name || id) + '（' + (cardDef(st, id).cost || 0) + '资源）' }; }),
            data: { source: 'smokeShop' }
          };
          return { ok: true, text: '选择要加入的资产' };
        }
      });
    }
    if (l.id === 'smoke_merchant') {
      out.push({
        label: '快速：移动到一个连接地点',
        cost: 0,
        can: function (st) {
          if (living(st).length > 2) return '需要1或2名调查员';
          if (st.flags.smokeMerchantRound === st.round) return '本轮已经用过';
          return null;
        },
        use: function (st, who, at) {
          st.flags.smokeMerchantRound = st.round;
          var dest = (at.links || []).filter(function (id) { return inPlayHeat(st, id); });
          if (!dest.length) return { ok: false, msg: '没有连接地点' };
          st.pendingChoice = { id: 'smokeMerchantMove', inv: who.id, title: '商人区：选择目的地', text: '快速移动到一个连接地点。', options: dest.map(function (id) { return { key: id, label: st.locations[id].name }; }) };
          return { ok: true, text: '选择目的地' };
        }
      });
    }
    if (l.id === 'smoke_southside') {
      out.push({
        label: '行动×2：本地点调查员合计抽3张',
        cost: 2,
        can: function (st) { return st.flags.smokeSouthRound === st.round ? '本轮已经用过' : null; },
        use: function (st, who, at) {
          st.flags.smokeSouthRound = st.round;
          askSouthside(st, at.id, 3);
          return { ok: true, text: '合计抽3张，逐张分配' };
        }
      });
    }
    if (l.id === 'smoke_french') {
      out.push({
        label: '行动：弃1张手牌，在资产上放充能/秘密',
        cost: 1,
        can: function (st, who) {
          if (st.flags.smokeFrenchRound === st.round) return '本轮已经用过';
          if (!(who.hand || []).length) return '没有手牌';
          if (!(who.assetInstances || []).some(function (x) { return !x.story; })) return '没有可放置的资产';
          return null;
        },
        use: function (st, who) {
          st.flags.smokeFrenchRound = st.round;
          st.pendingChoice = {
            id: 'smokeFrench', inv: who.id, invName: who.name,
            title: '法国山', text: '选择并弃掉1张手牌，然后在你控制的一个资产上放置1个充能或秘密。',
            options: (who.hand || []).slice(0, 20).map(function (id) { return { key: id, label: (cardDef(st, id).name || id) + '（弃掉）' }; }),
            data: { source: 'smokeFrench' }
          };
          return { ok: true, text: '选择要弃掉的手牌' };
        }
      });
    }
    return out;
  };

  s.statModifier = function (state, inv, key) {
    if (!inv) return 0;
    var has = (state.enemies || []).some(function (e) {
      return e.health > 0 && e.key === 'smokeWhippoorwill' && e.location === inv.location;
    });
    return has && ['will', 'int', 'combat', 'agi'].indexOf(key) >= 0 ? -1 : 0;
  };

  s.hooks.enemyDamageBlocked = function (state, payload) {
    var e = payload && payload.enemy;
    if (!e) return;
    var l = state.locations[e.location];
    if (l && l.smokeFire) payload.blocked = true;
  };

  s.cardTypeBlocked = function (state, inv, card) {
    if (!inv || !card) return false;
    if (inv.smokeLockType && inv.smokeLockRound === state.round) return String(card.type) === String(inv.smokeLockType);
    return false;
  };

  s.moveActionCost = function (state, inv, from, to) {
    return (from && from.smokeLock) || (to && to.smokeLock) ? 1 : 0;
  };

  /* ---------------- 选择结算 ---------------- */
  function resolveChoice(state, payload) {
    if (!payload) return;
    var who = (state.players || []).find(function (p) { return p.id === payload.inv; }) || state.inv;
    if (payload.id === 'smokeUptownHeal' && payload.choice) {
      var up = state.smokeUptown;
      if (!up) return;
      var item = (up.pool || []).find(function (x) { return x.key === payload.choice; });
      if (item) {
        var owner = living(state).find(function (p) { return p.id === item.owner; });
        if (owner && item.key.indexOf('inv:') === 0) owner.damage = Math.max(0, (Number(owner.damage) || 0) - 1);
        if (owner && item.assetId) {
          var al = (owner.assetInstances || []).find(function (a) { return String(a.id) === String(item.assetId); });
          if (al) al.damage = Math.max(0, (Number(al.damage) || 0) - 1);
        }
        up.left -= 1;
      }
      if (up.left > 0) askUptownHeal(state, who, state.locations[up.loc] || { id: up.loc }, up.left);
      else delete state.smokeUptown;
      return;
    }
    if (payload.id === 'smokeFireTie' && payload.choice) {
      attachFireAt(state, payload.choice, who);
      return;
    }
    if (payload.id === 'smokeHellhound' && payload.choice) {
      who.assetInstances = (who.assetInstances || []).filter(function (a) { return String(a.id) !== String(payload.choice); });
      who.discard.push(payload.choice);
      log(state, '地狱犬：弃掉支援 ' + (cardDef(state, payload.choice).name || payload.choice) + '。');
      return;
    }
    if (payload.id === 'smokeShop' && payload.choice) {
      var shopIx = (who.deck || []).indexOf(payload.choice);
      if (shopIx >= 0) who.deck.splice(shopIx, 1);
      who.hand.push(payload.choice);
      who.deck = shuffle(who.deck || [], Math.random);
      delete state.smokeShop;
      log(state, '老式魔法商店：加入 ' + (cardDef(state, payload.choice).name || payload.choice) + '。');
      return;
    }
    if (payload.id === 'smokeSouthside' && payload.choice) {
      var sp = (state.players || []).find(function (p) { return p.id === payload.choice; });
      var leftSouth = Number(state.smokeSouth && state.smokeSouth.left) || 0;
      if (sp) {
        E.helpers.drawCards(state, sp, 1);
        log(state, '南区：' + sp.name + ' 抽 1 张牌。');
      }
      leftSouth -= 1;
      if (leftSouth > 0) askSouthside(state, (state.smokeSouth || {}).loc || who.location, leftSouth);
      else delete state.smokeSouth;
      return;
    }
    if (payload.id === 'smokeNorthside' && payload.choice) {
      var l = state.locations[payload.choice];
      if (l && (Number(l.clues) || 0) > 0) {
        l.clues -= 1;
        E.helpers.gainClues(state, who, 1, l);
        clueDiscoveryReactions(state, l, who);
        log(state, '北区：从' + l.name + '发现1个线索。');
      }
      return;
    }
    if (payload.id === 'smokeMerchantMove' && payload.choice) {
      var dest = state.locations[payload.choice];
      if (dest && who) { E.helpers.moveInvestigator(state, who, payload.choice); log(state, '商人区：快速移动到' + dest.name + '。'); }
      return;
    }
    if (payload.id === 'smokeFrench' && payload.choice) {
      var handIx = (who.hand || []).indexOf(payload.choice);
      if (handIx >= 0) { who.discard.push(who.hand[handIx]); who.hand.splice(handIx, 1); }
      var frAssets = (who.assetInstances || []).filter(function (x) { return !x.story; });
      if (frAssets.length) {
        state.smokeFrenchAsset = who.id;
        state.pendingChoice = {
          id: 'smokeFrenchAsset', inv: who.id, invName: who.name,
          title: '法国山', text: '选择放置充能/秘密的资产。',
          options: frAssets.slice(0, 12).map(function (x, i) { return { key: String(i), label: (cardDef(state, x.id).name || x.name || x.id) + ' #' + (i + 1) }; }),
          data: { source: 'smokeFrenchAsset' }
        };
      }
      return;
    }
    if (payload.id === 'smokeFrenchAsset' && payload.choice) {
      var frAsset = (who.assetInstances || []).filter(function (x) { return !x.story; })[Number(payload.choice)];
      if (frAsset) { frAsset.uses = (Number(frAsset.uses) || 0) + 1; log(state, '法国山：在' + (cardDef(state, frAsset.id).name || frAsset.id) + '上放置1个充能/秘密。'); }
      delete state.smokeFrenchAsset;
      return;
    }
    if (payload.id === 'smokeUnnatural' && payload.choice) {
      if (payload.choice === 'damage') E.helpers.takeDamage(state, who, 2);
      else {
        var uaPool = (who.assetInstances || []).filter(function (x) { return !x.story; });
        if (uaPool.length) {
          state.pendingChoice = {
            id: 'smokeUnnaturalDoomAsset', inv: who.id, invName: who.name,
            title: '不自然的衰败', text: '选择在其上放置1个毁灭标记的资产。',
            options: uaPool.slice(0, 12).map(function (x, i) { return { key: String(i), label: (cardDef(state, x.id).name || x.name || x.id) + ' #' + (i + 1) }; }),
            data: { source: 'smokeUnnaturalDoomAsset' }
          };
        }
      }
      return;
    }
    if (payload.id === 'smokeUnnaturalDoomAsset' && payload.choice) {
      var ua = (who.assetInstances || []).filter(function (x) { return !x.story; })[Number(payload.choice)];
      if (ua) ua.doom = (Number(ua.doom) || 0) + 1;
      return;
    }
    if (payload.id === 'smokePutrid' && payload.choice) {
      who.assetInstances = (who.assetInstances || []).filter(function (a) { return String(a.id) !== String(payload.choice); });
      who.discard.push(payload.choice);
      log(state, '腐臭蒸气：弃掉资产 ' + (cardDef(state, payload.choice).name || payload.choice) + '。');
      return;
    }
    if (payload.id === 'smokeOmegaLoc' && payload.choice) {
      spawnOmegaRun(state, payload.choice);
      return;
    }
    if (payload.id === 'smokeMargaretMove' && payload.choice) {
      var mg = state.smokeMargaretMove || {};
      var me = (state.enemies || []).find(function (x) { return x.key === mg.enemy; });
      if (me && payload.choice !== 'stay') E.helpers.enterEnemyLocation(state, me, payload.choice);
      delete state.smokeMargaretMove;
      finishMargaret(state, me);
      return;
    }
    if (payload.id === 'smokeDavidExtra' && payload.choice) {
      var dx = state.smokeDavidExtra || {};
      var de = (state.enemies || []).find(function (x) { return x.key === dx.enemy; });
      if (payload.choice === 'yes') {
        E.helpers.drawEncounter(state, Math.random, who);
        if (de) { de.smokeClues = (Number(de.smokeClues) || 0) + 1; log(state, '[codex 1] 抽取遭遇卡，在大卫身上再放1个线索。'); }
      }
      delete state.smokeDavidExtra;
      finishDavid(state, de);
      return;
    }
    if (payload.id === 'smokeWild' && payload.choice) {
      var wl = state.smokeWild;
      if (!wl) return;
      if (payload.choice === 'discard' && (who.hand || []).length) {
        var wk = Math.floor(Math.random() * who.hand.length);
        who.discard.push(who.hand[wk]); who.hand.splice(wk, 1);
        log(state, '狂乱冲动：随机弃掉1张手牌。');
      } else if (payload.choice === 'resource') {
        who.resources = Math.max(0, (Number(who.resources) || 0) - 1);
        log(state, '狂乱冲动：失去1资源。');
      }
      wl.left -= 1;
      if (wl.left > 0) askWild(state, who, wl.left); else delete state.smokeWild;
      return;
    }
    if (payload.id === 'smokeExtraplanarAttr' && payload.choice) {
      var exX = Number(payload.data && payload.data.x) || Math.max(1, (who.hand || []).length);
      resolveExtraplanar(state, who, payload.choice, exX);
      return;
    }
    if (payload.id === 'smokeNoxious' && payload.choice) {
      return E.helpers.runTestThen(state, payload.choice, 3, Math.random, { inv: who }, function (ok) {
        if (!ok) E.helpers.takeDamage(state, who, Math.max(1, Number(state.lastTest && state.lastTest.by) || 1));
        return { ok: true, state: state };
      });
    }
    if (payload.id === 'smokeDownpour' && payload.choice) {
      var left = Number(state.smokeDownpour && state.smokeDownpour.remaining) || 0;
      if (payload.choice === 'action' && (Number(who.actions) || 0) > 0) {
        who.actions -= 1;
      } else if (payload.choice === 'clue' && (Number(who.clues) || 0) > 0) {
        who.clues -= 1;
        state.locations[who.location].clues = (Number(state.locations[who.location].clues) || 0) + 1;
      } else if ((Number(who.actions) || 0) > 0) {
        who.actions -= 1;
      } else if ((Number(who.clues) || 0) > 0) {
        who.clues -= 1;
        state.locations[who.location].clues = (Number(state.locations[who.location].clues) || 0) + 1;
      }
      left -= 1;
      if (left > 0) askDownpour(state, who, left);
      else delete state.smokeDownpour;
      return;
    }
    if (payload.id === 'smokeDissonance' && payload.choice) {
      var keep = [];
      (who.hand || []).forEach(function (id) {
        var c = cardDef(state, id);
        if (c.type === payload.choice && c.type !== 'weakness') who.discard.push(id);
        else keep.push(id);
      });
      who.hand = keep;
      log(state, '不谐之音：弃掉所有' + payload.choice + '手牌。');
      return;
    }
    if (payload.id === 'smokeMay' && payload.choice) {
      var may = state.smokeMayActive;
      if (!may) return;
      var mp = (state.players || []).find(function (p) { return p.id === may.inv; });
      if (mp && may.kind === 'david' && payload.choice === 'yes') {
        mp.damage = Math.max(0, (Number(mp.damage) || 0) - 2);
        mp.horror = Math.max(0, (Number(mp.horror) || 0) - 2);
        log(state, '[codex 1] ' + mp.name + ' 治愈2点伤害和2点恐惧。');
      } else if (mp && may.kind === 'naomi') {
        var gain = Math.max(0, Math.min(3, Number(payload.choice) || 0));
        mp.resources += gain;
        log(state, '[codex 3] ' + mp.name + ' 获得' + gain + '资源。');
      } else if (mp && may.kind === 'margaret') {
        var draw = Math.max(0, Math.min(2, Number(payload.choice) || 0));
        if (draw) E.helpers.drawCards(state, mp, draw);
        log(state, '[codex 6] ' + mp.name + ' 抽' + draw + '张牌。');
      }
      var mq = state.smokeMayQueue || [];
      if (mq[0]) mq[0].idx = may.idx + 1;
      delete state.smokeMayActive;
      runMayQueue(state);
      return;
    }
    if (payload.id === 'smokeTorment' && payload.choice) {
      living(state).forEach(function (p) {
        var ix = (p.hand || []).findIndex(function (id) { return cardDef(state, id).type === payload.choice; });
        if (ix >= 0) { p.discard.push(p.hand[ix]); p.hand.splice(ix, 1); }
      });
      log(state, '折磨：每名调查员弃掉1张' + payload.choice + '手牌。');
      return;
    }
    if (payload.id === 'smokeLangour' && payload.choice) {
      who.smokeLockType = payload.choice;
      who.smokeLockRound = state.round;
      log(state, '倦怠：本轮不能打出或投入' + payload.choice + '卡牌。');
      return;
    }
    if (payload.id === 'smokeEastAlly' && payload.choice) {
      var played = E.playAssetFrom(state, who, payload.choice, { source: 'deck', actionCost: 0 });
      if (played && played.ok) log(state, '东城区：打出盟友 ' + (cardDef(state, payload.choice).name || payload.choice) + '。');
      else log(state, '东城区：无法打出该盟友（' + (played && played.msg || '未知') + '）。');
      return;
    }
    if (payload.id === 'smokeQuiet' && payload.choice) {
      var qp = E.playAssetFrom(state, who, payload.choice, { source: 'discard', actionCost: 0, discount: 2 });
      if (qp && qp.ok) {
        state.flags.smokeQuietUsed = true;
        log(state, '安静的校园：从弃牌堆打出 ' + (cardDef(state, payload.choice).name || payload.choice) + '。');
      } else log(state, '安静的校园：无法打出（' + (qp && qp.msg || '未知') + '）。');
      return;
    }
  }
  s.choiceResolved = function (state, payload) {
    resolveChoice(state, payload);
    runMayQueue(state);
  };

  /* ---------------- 钩子 ---------------- */
  function clueDiscoveryReactions(state, l, inv) {
    if (!l || !inv) return;
    if (l.id === 'smoke_downtown1') { inv.resources += 1; log(state, '商业区：获得1资源。'); }
    if (l.id === 'smoke_downtown2') {
      var ally = (inv.assetInstances || []).find(function (a) { return /盟友/.test(String(cardDef(state, a.id).traits || '')) && (Number(a.damage) || 0) > 0; });
      if (ally) ally.damage -= 1; else if ((Number(inv.horror) || 0) > 0) inv.horror -= 1;
      log(state, '商业区：治愈1点恐惧。');
    }
    if (l.id === 'smoke_easttown' && (Number(l.clues) || 0) <= 0 && !state.flags.smokeEastAlly) {
      state.flags.smokeEastAlly = true;
      askEastAlly(state, inv);
    }
  }

  s.hooks.investigate = function (state, payload) {
    if (!payload || !payload.success) return;
    var l = payload.location;
    var inv = payload.inv || state.inv;
    clueDiscoveryReactions(state, l, inv);
    if (l && (state.enemies || []).some(function (e) { return e.key === 'smokeDavid' && e.location === l.id; })) {
      var d = (state.enemies || []).find(function (e) { return e.key === 'smokeDavid' && e.location === l.id; });
      codexDavid(state, inv, d);
    }
  };

  s.hooks.enemyDefeated = function (state, payload) {
    var e = payload && payload.enemy;
    if (!e) return;
    if (e.key === 'smokeElokoss') {
      addVictoryElite(state, e);
      log(state, '俄洛寇斯被击败，进入胜利区。');
      checkSix(state);
      return;
    }
    if (e.elite && (e.key === 'smokeServantRun' || e.key === 'smokeServantSac')) {
      codexServant(state, e);
      return;
    }
    if (e.elite && SUSPECTS.indexOf(e.key) >= 0) {
      addVictoryElite(state, e);
      log(state, e.name + ' 被击败，进入胜利区（精英 ' + eliteTotal(state) + ' / 6）。');
      checkSix(state);
      return;
    }
    if (e.elite) {
      addVictoryElite(state, e);
      log(state, e.name + ' 进入胜利区（精英 ' + eliteTotal(state) + ' / 6）。');
      checkSix(state);
    }
  };

  s.hooks.enemyEvaded = function (state, payload) {
    var e = payload && payload.enemy;
    if (!e) return;
    if (e.key === 'smokeElokoss') {
      e.exhausted = false;
      e.noAttackRound = state.round;
      e.noAttackInv = payload.inv && payload.inv.id;
      log(state, '俄洛寇斯被闪避：重整，本轮不能攻击闪避者。');
      return;
    }
    if (e.key === 'smokeCornelia') {
      e.exhausted = false;
      codexCornelia(state, payload.inv || state.inv, e);
      return;
    }
    if (e.elusive && e.health > 0) {
      var l = state.locations[e.location];
      var dest = ((l && l.links) || []).filter(function (id) { return inPlayHeat(state, id); });
      if (dest.length) {
        e.location = dest[0];
        log(state, e.name + ' 难以捉摸：闪避后移动到' + state.locations[dest[0]].name + '。');
      }
    }
  };

  s.hooks.enemyDamaged = function (state, payload) {
    var e = payload && payload.enemy;
    if (!e || e.key !== 'smokeKnight') return;
    var el = (state.enemies || []).find(function (x) { return x.key === 'smokeElokoss' && x.health > 0; });
    if (el) {
      var wasEngaged = el.engaged;
      var wasWith = (el.engagedWith || []).slice();
      E.helpers.damageEnemy(state, el, 1);
      if (el.massive) { el.engaged = wasEngaged; el.engagedWith = wasWith; }
      log(state, '女王骑士受伤：对俄洛寇斯造成1点伤害。');
    }
  };

  s.hooks.enemyAttacked = function (state, payload) {
    var e = payload && payload.enemy;
    if (!e) return;
    if (e.key === 'smokeHellhound') {
      if (state.phase !== 'enemy') return;
      var target = payload.target || state.inv;
      var assets = ((target && target.assetInstances) || []).filter(function (a) { return !a.story; });
      if (assets.length) {
        state.pendingChoice = {
          id: 'smokeHellhound', inv: target.id, invName: target.name,
          title: '地狱犬', text: '选择并弃掉你控制的一个支援。',
          options: assets.slice(0, 10).map(function (a) { return { key: String(a.id), label: (a.name || cardDef(state, a.id).name || a.id) }; }),
          data: { source: 'smokeHellhound' }
        };
      }
      return;
    }
    if (e.key !== 'smokeHerald') return;
    (state.enemies || []).forEach(function (x) {
      if (x.health > 0 && x.location === e.location) x.health = Math.min(x.maxHealth, x.health + 1);
    });
    log(state, '火焰先驱攻击后：治愈同地点每个敌人1点伤害。');
  };

  s.hooks.enemyEngaged = function (state, payload) {
    var e = payload && payload.enemy;
    var p = payload && payload.inv;
    if (!e || !p || e.key !== 'smokeRogue' || e.health <= 0) return;
    if ((Number(p.resources) || 0) > 0) {
      p.resources -= 1;
      log(state, '流氓帮派分子交战：' + p.name + '失去1资源。');
    } else {
      E.helpers.enemyAttackNow(state, e, p, Number(e.damage) || 0, Number(e.horror) || 0);
      e.exhausted = true;
      log(state, '流氓帮派分子交战：' + p.name + '没有资源，敌人立即攻击。');
    }
  };

  s.hooks.testResolved = function (state, payload) {
    var inv = payload && payload.inv;
    if (!inv || !payload.success || (Number(payload.successBy) || 0) < 2) return;
    var e = (state.enemies || []).find(function (x) { return x.key === 'smokeMargaret' && x.location === inv.location && x.health > 0; });
    if (e) codexMargaret(state, inv, e);
  };

  s.hooks.playerTurnEnd = function (state, payload) {
    var inv = payload && payload.inv;
    if (!inv) return;
    (inv.threats || []).forEach(function (t) {
      if (t.smokeMark) {
        var a = (inv.assetInstances || []).find(function (x) { return !x.story && x.slot !== null; });
        if (a) { a.damage = (Number(a.damage) || 0) + 1; log(state, '俄洛寇斯印记：对 ' + (a.name || a.id) + ' 造成1点伤害。'); }
        else E.helpers.takeDamage(state, inv, 1);
      }
    });
  };

  s.hooks.turnStart = function (state, payload) {
    var inv = payload && payload.inv;
    if (!inv) return;
    if (inv.smokeLockType && inv.smokeLockRound !== state.round) inv.smokeLockType = null;
    var hasLanguor = (inv.threats || []).some(function (t) { return t.smokeLangour; });
    if (hasLanguor && inv.smokeLangourRound !== state.round) {
      inv.smokeLangourRound = state.round;
      var top = (inv.deck || [])[0];
      if (top) {
        inv.deck.shift();
        var c = cardDef(state, top);
        if (c.type === 'weakness') {
          inv.hand.push(top);
          log(state, '倦怠：抽到弱点。');
        } else {
          inv.discard.push(top);
          log(state, '倦怠：弃掉牌库顶的' + (c.name || top) + '，选择本轮不能打出/投入的类型。');
          state.pendingChoice = {
            id: 'smokeLangour', inv: inv.id, invName: inv.name,
            title: '倦怠', text: '选择一种类型：本轮不能打出或投入该类型卡牌。',
            options: [
              { key: 'asset', label: '支援' },
              { key: 'event', label: '事件' },
              { key: 'skill', label: '技能' }
            ],
            data: { source: 'smokeLangour' }
          };
        }
      }
    }
  };

  s.hooks.agendaAdvanced = function (state, payload) {
    if (!payload) return;
    if (payload.stage === 2 && !payload.terminal) {
      living(state).forEach(function (p) { addMark(state, p); });
      log(state, '议程1背面：每名调查员获得俄洛寇斯印记。');
      return;
    }
    if (payload.terminal) {
      var n = underAct(state).filter(function (x) { return x.elite; }).length;
      var r = n <= 1 ? 'R3' : n <= 3 ? 'R4' : 'R5';
      if (!state.pendingResolution) state.pendingResolution = { id: 'smoke-agenda', title: '时间到了', text: '每名调查员撤退；阿卡姆继续燃烧。', choices: [r] };
      living(state).forEach(function (p) { p.resigned = true; });
      log(state, '议程2背面：每名调查员立即撤退。');
    }
  };

  s.hooks.investigationEnded = function (state) {
    Object.keys(state.locations).forEach(function (id) {
      var l = state.locations[id];
      if (!l) return;
      var burning = l.smokeFire || l.id === 'smoke_miskatonic_fire';
      if (!burning) return;
      living(state).filter(function (p) { return p.location === id; }).forEach(function (p) {
        if (l.id === 'smoke_miskatonic_fire') {
          (p.assetInstances || []).forEach(function (a) {
            var c = cardDef(state, a.id);
            if ((Number(a.health) || Number(c.health) || 0) > 0) a.damage = (Number(a.damage) || 0) + 1;
          });
          log(state, '燃烧中的米斯卡塔尼克大学：对该地点的每张有生命的玩家卡造成1点伤害。');
          return;
        }
        E.helpers.takeDamage(state, p, 1, { direct: true });
        (p.assetInstances || []).forEach(function (a) {
          var c = cardDef(state, a.id);
          if ((Number(a.health) || Number(c.health) || 0) > 0 && !/精英|Elite/.test(String(c.traits || a.traits || '')))
            a.damage = (Number(a.damage) || 0) + 1;
        });
        log(state, '火焰！在' + l.name + '对每张非精英、有生命的玩家卡造成1点直接伤害。');
      });
    });
  };

  s.hooks.roundEnd = function (state) {
    Object.keys(state.locations).forEach(function (id) {
      var l = state.locations[id];
      if (!l) return;
      if (l.smokeFlood) { l.shroud = Math.max(0, (Number(l.shroud) || 0) - 4); l.smokeFlood = 0; removeLocAttachment(state, id, '12159'); log(state, '山洪退去：' + l.name + '隐蔽恢复。'); }
    });
    if ((state.enemies || []).some(function (e) { return e.key === 'smokeMagician'; })) {
      var m = (state.enemies || []).find(function (e) { return e.key === 'smokeMagician'; });
      var n = (state.enemies || []).find(function (e) { return e.health > 0 && (Number(e.doom) || 0) === 0; });
      if (n) n.doom = (Number(n.doom) || 0) + 1;
    }
  };

  s.hooks.end = function (state) {
    var n = underAct(state).length;
    var victory = Number(state.victoryXp) || 0;
    state.xpAward = victory + n;
    state.xpAwardNote = '胜利区每张卡的胜利点 + 幕下每名敌人1点经验。';
    if (state.resolution && (state.resolution.key === 'R1' || state.resolution.key === 'R2' || state.resolution.key === 'R5')) {
      living(state).forEach(function (p) { removeMark(state, p); });
    }
  };

  if (E.registerContent) E.registerContent({
    cards: {
      '12115': { id: '12115', name: '亨利·阿米蒂奇博士', type: 'asset', cost: 0, slot: null, unique: true, story: true, traits: '盟友. 米斯卡塔尼克', text: '你得到+1[willpower]和+1[intellect]。每轮你执行的第一个行动不会引发趁乱攻击。' }
    },
    enemies: enemies, scenarios: { oa_12133: s }
  });
})();
