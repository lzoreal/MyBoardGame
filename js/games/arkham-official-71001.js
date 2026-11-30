/* 71001《仲冬晚会 / The Midwinter Gala》手工实现。
   依据官方规则书、ArkhamDB 71001–71060 卡面。
   核心：联络阵营、对手阵营、宾客谈判与控制、咒缚、无血之人/苍白提灯、
   宝石与阵营目标、三张密谋与终局计分。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var SC = E.SCENARIOS, sc = SC.oa_71001;
  if (!sc) return;
  var H = E.helpers || {};
  var SRC = sc;
  var P = function (x) { return 'oa_71001_' + x; };
  var L = {
    lobby: P('71007'), lantern: P('71008'), gallery: P('71009'), ballroom: P('71010'),
    bar: P('71011'), bedroom: P('71012'), library: P('71013'), parlor: P('71014')
  };
  var SECOND = [L.bedroom, L.library, L.parlor];
  var GROUND = [L.gallery, L.ballroom, L.bar];
  var ALL = [L.lobby, L.lantern].concat(GROUND, SECOND);
  var BLOODLESS = P('e_71045'), DECLAN = P('e_71051'), JEWEL = 'tmgJewel', LANTERN = 'tmgPaleLantern';
  var STORY = 'tmgStory', RIVAL_STORY = 'tmgRivalStory';
  var ICONS = ['will', 'int', 'combat', 'agi'];
  var ICON_LABEL = { will: '意志', int: '智力', combat: '战斗', agi: '敏捷' };

  var FACTIONS = {
    foundation: { key: 'foundation', name: '基金会', stat: 'combat', leader: '71016', guests: ['71017', '71018', '71019'], story: '71015', rival: '71020', rivalEnemy: '71020', treachery: null },
    miskatonic: { key: 'miskatonic', name: '米斯卡塔尼克大学', stat: 'int', leader: '71022', guests: ['71023', '71024', '71025'], story: '71021', rival: '71026', rivalEnemy: '71022b', treachery: '71026' },
    syndicate: { key: 'syndicate', name: '辛迪加', stat: 'agi', leader: '71028', guests: ['71029', '71030', '71031'], story: '71027', rival: '71032', rivalEnemy: '71028b', treachery: '71032' },
    silver: { key: 'silver', name: '银暮结社', stat: 'will', leader: '71034', guests: ['71035', '71036', '71037'], story: '71033', rival: '71038', rivalEnemy: '71034b', treachery: '71038' },
    kingsport: { key: 'kingsport', name: '金斯波特乡民', stat: 'will', leader: '71040', guests: ['71041', '71042', '71043'], story: '71039', rival: '71044', rivalEnemy: '71040b', treachery: '71044' }
  };
  var FACTION_ORDER = ['foundation', 'miskatonic', 'syndicate', 'silver', 'kingsport'];

  /* 宾客卡面：生命/恐惧/技能图标；被动与主动在 guestAbility 中逐张实现。 */
  var GUESTS = {
    '71016': { name: '瓦列里娅·安东诺娃', faction: 'foundation', leader: true, health: 2, sanity: 3, icons: ['will', 'int', 'combat'], traits: '领袖. 宾客. 机构.' },
    '71017': { name: '阿奇博尔德·哈德森', faction: 'foundation', health: 2, sanity: 2, icons: ['will', 'int'], traits: '盟友. 宾客. 机构.' },
    '71018': { name: '特别探员卡拉汉', faction: 'foundation', health: 3, sanity: 1, icons: ['int', 'combat'], traits: '盟友. 宾客. 机构.' },
    '71019': { name: '霍拉西奥·马丁内斯', faction: 'foundation', health: 4, sanity: 1, icons: ['combat', 'agi'], traits: '盟友. 宾客. 机构.' },
    '71022': { name: '考德威尔·菲利普斯', faction: 'miskatonic', leader: true, health: 2, sanity: 3, icons: ['will', 'int', 'agi'], traits: '领袖. 宾客. 米斯卡塔尼克.' },
    '71023': { name: '米娅·巴德里博士', faction: 'miskatonic', health: 2, sanity: 2, icons: ['int', 'agi'], traits: '盟友. 宾客. 米斯卡塔尼克.' },
    '71024': { name: '卢卡斯·泰特洛', faction: 'miskatonic', health: 3, sanity: 1, icons: ['int', 'combat'], traits: '盟友. 宾客. 米斯卡塔尼克.' },
    '71025': { name: '伊丽莎白·康拉德', faction: 'miskatonic', health: 1, sanity: 3, icons: ['will', 'agi'], traits: '盟友. 宾客. 米斯卡塔尼克.' },
    '71028': { name: '约翰尼·瓦隆', faction: 'syndicate', leader: true, health: 3, sanity: 2, icons: ['int', 'combat', 'agi'], traits: '领袖. 宾客. 辛迪加.' },
    '71029': { name: '米兰达·基珀', faction: 'syndicate', health: 2, sanity: 2, icons: ['int', 'combat'], traits: '盟友. 宾客. 辛迪加.' },
    '71030': { name: '阿尔塞纳·勒纳尔', faction: 'syndicate', health: 1, sanity: 3, icons: ['int', 'agi'], traits: '盟友. 宾客. 辛迪加.' },
    '71031': { name: '诺娃·马龙', faction: 'syndicate', health: 3, sanity: 1, icons: ['will', 'combat'], traits: '盟友. 宾客. 辛迪加.' },
    '71034': { name: '卡尔·桑福德', faction: 'silver', leader: true, health: 3, sanity: 3, icons: ['will', 'int', 'combat'], traits: '领袖. 宾客. 银暮结社.' },
    '71035': { name: '普鲁登斯·道格拉斯', faction: 'silver', health: 2, sanity: 2, icons: ['will', 'agi'], traits: '盟友. 宾客. 法师. 银暮结社.' },
    '71036': { name: '莎拉·范·肖', faction: 'silver', health: 3, sanity: 1, icons: ['combat', 'agi'], traits: '盟友. 宾客. 银暮结社.' },
    '71037': { name: '雷蒙德·洛金斯', faction: 'silver', health: 1, sanity: 2, icons: ['will', 'int'], traits: '盟友. 宾客. 法师. 银暮结社.' },
    '71040': { name: '威廉·贝恩', faction: 'kingsport', leader: true, health: 4, sanity: 4, icons: ['will', 'combat', 'agi'], traits: '领袖. 宾客. 金斯波特.' },
    '71041': { name: '德洛丽丝·加德林', faction: 'kingsport', health: 1, sanity: 3, icons: ['combat', 'agi'], traits: '盟友. 宾客. 金斯波特.' },
    '71042': { name: '托马斯·奥尔尼', faction: 'kingsport', health: 3, sanity: 1, icons: ['will', 'int'], traits: '盟友. 宾客. 旅人.' },
    '71043': { name: '克莱尔·威尔逊', faction: 'kingsport', health: 2, sanity: 2, icons: ['will', 'agi'], traits: '盟友. 宾客. 金斯波特.' }
  };

  function log(st, s) { if (H.log) H.log(st, s); }
  function living(st) { return (st.players || []).filter(function (p) { return !p.defeated && !p.killed; }); }
  function lead(st) { return (st.players || []).find(function (p) { return p.lead; }) || (st.players || [])[0]; }
  function pget(st, id) { return (st.players || []).find(function (p) { return String(p.id) === String(id); }); }
  function loc(st, id) { return (st.locations || {})[id] || null; }
  function guests(st) { return (st.storyAssets || []).filter(function (a) { return a.guest; }); }
  function controlledGuests(st, inv) { return guests(st).filter(function (a) { return a.controller === inv.id && !a.spellbound; }); }
  sc.ignoreAttackOfOpportunity = function (st, inv, e) {
    return controlledGuests(st, inv).some(function (g) { return g.code === '71041'; })
      && hasTrait(e, 'Humanoid|类人') && !e.elite;
  };
  function horacioForTarget(st, target) {
    if (!target) return null;
    var other = living(st).find(function (p) { return p.id !== target.id && p.location === target.location; });
    if (!other) return null;
    return controlledGuests(st, other).find(function (g) { return g.code === '71019' && Number(g.health) > 0; }) || null;
  }
  sc.damageRedirect = function () { return 0; };
  // 非敌人攻击来源：伤害已放置后、击败结算前，询问是否把伤害分配给奥拉西奥。
  sc.damageReactionOptions = function (st, target, amount) {
    var h = horacioForTarget(st, target);
    if (!h) return [];
    var n = Math.min(Number(amount) || 0, Number(h.health) || 0, Number(target.damage) || 0);
    if (n <= 0) return [];
    return [{
      key: 'tmgHoracioMove:' + h.key, guestKey: h.key, amount: n,
      label: '把 ' + n + ' 点伤害分配给奥拉西奥'
    }];
  };
  sc.resolveDamageReaction = function (st, target, pick) {
    var h = guests(st).find(function (g) { return g.key === (pick && pick.guestKey) && Number(g.health) > 0; });
    if (!h || !target) return 0;
    var n = Math.min(Number(pick.amount) || 0, Number(h.health) || 0, Number(target.damage) || 0);
    target.damage -= n;
    h.health -= n;
    log(st, '奥拉西奥·马丁内斯替 ' + target.name + ' 分配 ' + n + ' 点伤害。');
    if (Number(h.health) <= 0) {
      st.storyAssets = (st.storyAssets || []).filter(function (x) { return x !== h; });
      log(st, h.name + ' 被击败并离场。');
    }
    return n;
  };
  // 敌人攻击：奥拉西奥的伤害分配由玩家在攻击窗口逐次决定。
  sc.attackAssignmentOptions = function (st, e, target) {
    var h = horacioForTarget(st, target);
    if (!h) return [];
    var dmg = Number(st.pendingAttack && st.pendingAttack.dmg) || Number(e && e.damage) || 0;
    if (dmg <= 0) return [];
    return [{
      key: 'tmgHoracio:' + h.key,
      guestKey: h.key,
      label: '把这次攻击的伤害分配给奥拉西奥（最多 ' + Math.min(dmg, Number(h.health)) + ' 点）'
    }];
  };
  sc.resolveAttackAssignment = function (st, e, target, pick) {
    var h = guests(st).find(function (g) { return g.key === (pick && pick.guestKey) && Number(g.health) > 0; });
    if (!h) return { damage: 0 };
    var dmg = Number(st.pendingAttack && st.pendingAttack.dmg) || Number(e && e.damage) || 0;
    var n = Math.min(dmg, Number(h.health));
    h.health -= n;
    log(st, '奥拉西奥·马丁内斯替 ' + target.name + ' 分配 ' + n + ' 点攻击伤害。');
    if (Number(h.health) <= 0) {
      st.storyAssets = (st.storyAssets || []).filter(function (x) { return x !== h; });
      log(st, h.name + ' 被击败并离场。');
    }
    return { damage: n };
  };
  sc.handLimitFor = function (st, inv) {
    return 8 + (controlledGuests(st, inv).some(function (g) { return g.code === '71023'; }) ? 2 : 0);
  };
  function guestAt(st, id) { return guests(st).filter(function (a) { return String(a.location) === String(id); }); }
  function guestDeck(st) { return st.flags.tmgGuestDeck || []; }
  function shuffle(a, rng) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor((rng || Math.random)() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function totalClues(st) { return living(st).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0); }
  function spendClues(st, need) {
    var left = Math.max(0, Number(need) || 0);
    living(st).forEach(function (p) { var t = Math.min(left, Number(p.clues) || 0); p.clues -= t; left -= t; });
    return left === 0;
  }
  function link(a, b) {
    var x = stLoc(a), y = stLoc(b);
    if (!x || !y) return;
    x.links = x.links || []; y.links = y.links || [];
    if (x.links.indexOf(b) < 0) x.links.push(b);
    if (y.links.indexOf(a) < 0) y.links.push(a);
  }
  function stLoc(id) { return SRC.locations[id]; }
  function hasTrait(card, t) { return new RegExp(t, 'i').test(String(card && (card.traits || card.trait) || '')); }
  function bloodless(st) { return (st.enemies || []).find(function (e) { return e.key === BLOODLESS && Number(e.health) > 0; }); }
  function declan(st) { return (st.enemies || []).find(function (e) { return e.key === DECLAN && Number(e.health) > 0; }); }
  function jewel(st) { return (st.storyAssets || []).find(function (a) { return a.key === JEWEL; }); }
  function lanternAsset(st) { return (st.storyAssets || []).find(function (a) { return a.key === LANTERN; }); }
  function groupLimit(st, key, n) {
    st.flags = st.flags || {}; st.flags.tmgLimits = st.flags.tmgLimits || {};
    var used = Number(st.flags.tmgLimits[key]) || 0;
    if (used >= n) return false;
    st.flags.tmgLimits[key] = used + 1;
    return true;
  }
  function resetRoundLimits(st) { st.flags.tmgLimits = {}; }

  function addGuest(st, code, faction, where, controller, faceDown) {
    var g = GUESTS[code];
    if (!g) return null;
    var sa = {
      key: 'tmgG_' + code, cardId: code, code: code, name: g.name, guest: true,
      faction: faction || g.faction, leader: !!g.leader, story: true,
      controller: controller == null ? null : controller,
      location: where || L.lobby, health: g.health, maxHealth: g.health,
      sanity: g.sanity, maxSanity: g.sanity,
      icons: g.icons.slice(), traits: g.traits, exhausted: !!faceDown,
      spellbound: !!faceDown, faceDown: !!faceDown, text: ''
    };
    st.storyAssets = st.storyAssets || [];
    st.storyAssets.push(sa);
    if (g.leader) sa.buffs = buffForFaction(sa.faction);
    if (sa.code === '71029') sa.supplies = 3;
    if (sa.code === '71035') sa.portents = 3;
    if (sa.code === '71037') sa.truths = 4;
    return sa;
  }
  function buffForFaction(f) {
    var stat = FACTIONS[f] && FACTIONS[f].stat;
    if (!stat) return null;
    var b = {}; b[stat] = 1; return b;
  }
  function findGuest(st, key) { return guests(st).find(function (a) { return a.key === key; }); }
  function removeGuestFromGame(st, sa) {
    st.storyAssets = (st.storyAssets || []).filter(function (a) { return a !== sa; });
    st.gameRemoved = st.gameRemoved || [];
    st.gameRemoved.push({ cardId: sa.cardId, name: sa.name, guest: true });
    if (sa.leader) return;
    spellboundGuest(st, sa);
  }
  function spellboundGuest(st, sa) {
    if (!sa || !sa.guest) return;
    if (sa.leader) { removeGuestFromGame(st, sa); return; }
    sa.spellbound = true; sa.faceDown = true; sa.exhausted = true;
    sa.controller = null; sa.health = sa.maxHealth; sa.sanity = sa.maxSanity;
    log(st, (sa.name || '宾客') + '受咒缚。');
  }
  function flipSpellbound(st, sa) {
    if (!sa || !sa.spellbound) return false;
    sa.spellbound = false; sa.faceDown = false; sa.exhausted = false;
    log(st, (sa.name || '宾客') + '翻回正面并重整。');
    return true;
  }
  function drawGuest(st, where) {
    var deck = guestDeck(st);
    if (!deck.length) { log(st, '宾客牌堆已空。'); return null; }
    var code = deck.shift();
    var sa = addGuest(st, code, (GUESTS[code] || {}).faction, where || L.lobby, null, false);
    log(st, '宾客牌堆顶的 ' + ((GUESTS[code] || {}).name || code) + ' 进入 ' + ((loc(st, where) || {}).name || where) + '。');
    return sa;
  }
  function lucasSearch(st, inv) {
    var deck = inv.deck || [], top = deck.slice(0, 9), found = -1;
    for (var i = 0; i < top.length; i++) {
      var def = E.CARDS[top[i]] || {};
      if (def.type === 'asset' && hasTrait(def, 'Item|物品')) { found = i; break; }
    }
    if (found < 0) { log(st, '卢卡斯：前9张没有物品资产。'); return; }
    var id = deck.splice(found, 1)[0]; inv.hand = inv.hand || []; inv.hand.push(id);
    var def = E.CARDS[id] || {};
    if (hasTrait(def, 'Relic|遗物')) inv.resources = (Number(inv.resources) || 0) + 2;
    if (hasTrait(def, 'Tool|工具')) { var l = loc(st, inv.location); if (l && l.links && l.links.length) H.gainClues(st, inv, 1, l.links[0]); }
    log(st, '卢卡斯找到 ' + (def.name || id) + ' 并加入手牌。');
  }
  function attachJewelTo(st, target, locId) {
    var j = jewel(st);
    if (!j) {
      j = { key: JEWEL, cardId: '71052', name: '萨尔纳特宝石', story: true, global: false, tokens: 0, damage: 0, doom: 0, controller: null, location: locId || L.lantern };
      st.storyAssets = st.storyAssets || []; st.storyAssets.push(j);
    }
    j.attachedTo = target && target.key ? target.key : null;
    j.location = target && target.location ? target.location : (locId || L.lantern);
    j.controller = null;
    return j;
  }
  function addPaleLantern(st, enemy) {
    var a = lanternAsset(st);
    if (!a) {
      a = { key: LANTERN, cardId: '71046', name: '苍白提灯', story: true, global: true, attachedTo: enemy && enemy.key, location: enemy && enemy.location, tokens: 0, text: '催眠辉光：附属于无血之人。' };
      st.storyAssets.push(a);
    }
    a.attachedTo = enemy && enemy.key;
    a.location = enemy && enemy.location;
  }
  function removeRivalFromDeck(st, code) {
    if (!st.encounter || !st.encounter.deck) return;
    st.encounter.deck = st.encounter.deck.filter(function (c) { return String(c.code || '') !== String(code); });
  }

  function setFaction(st, faction) {
    var f = FACTIONS[faction] || FACTIONS.foundation;
    st.flags.tmgFaction = f.key;
    st.flags.tmgRival = FACTION_ORDER.filter(function (x) { return x !== f.key; })[Math.floor((st.rng || Math.random)() * 4)];
    st.flags.tmgGuestDeck = [];
    st.flags.tmgMysteries = {};
    st.flags.tmgSilverUses = 0;
    st.flags.tmgAct1Done = false;
    st.flags.tmgAct2Done = false;
    st.flags.tmgScore = 0;
    st.storyAssets = st.storyAssets || [];
    // 联络阵营故事卡放在一边，幕1推进后进场。
    var story = { key: STORY, cardId: f.story, name: '阵营故事 · ' + f.name, story: true, global: false, factionStory: true, faction: f.key, allied: true, controller: null, location: null };
    st.storyAssets.push(story);
    // 领袖由任一调查员控制。
    var l = lead(st);
    addGuest(st, f.leader, f.key, L.lobby, l && l.id, false);
    // 盟友三张宾客随机放到三个一层地点。
    var gs = f.guests.slice();
    shuffle(gs, st.rng || Math.random);
    GROUND.forEach(function (id, i) { addGuest(st, gs[i], f.key, id, null, false); });
    // 对手故事与对手敌人放在一边；对手敌人由对手故事 Setup 放入。
    var r = FACTIONS[st.flags.tmgRival];
    st.storyAssets.push({ key: RIVAL_STORY, cardId: r.story, name: '对手故事 · ' + r.name, story: true, global: false, factionStory: true, faction: r.key, allied: false, rival: true, controller: null });
    // 其余三阵营：故事/领袖/对手移除，宾客进宾客牌堆（对手阵营三张也进入）。
    FACTION_ORDER.forEach(function (k) {
      if (k === f.key || k === r.key) return;
      var x = FACTIONS[k];
      st.gameRemoved = st.gameRemoved || [];
      st.gameRemoved.push({ cardId: x.story, name: '阵营故事 · ' + x.name }, { cardId: x.leader, name: (GUESTS[x.leader] || {}).name }, { cardId: x.rival, name: '对手' });
      x.guests.forEach(function (code) { st.flags.tmgGuestDeck.push(code); });
    });
    // 对手阵营的三张宾客进入宾客牌堆，领袖/对手移除。
    r.guests.forEach(function (code) { st.flags.tmgGuestDeck.push(code); });
    st.gameRemoved = st.gameRemoved || [];
    st.gameRemoved.push({ cardId: r.leader, name: (GUESTS[r.leader] || {}).name }, { cardId: r.rival, name: '对手' });
    shuffle(st.flags.tmgGuestDeck, st.rng || Math.random);
    GROUND.forEach(function (id) { drawGuest(st, id); });
    // 无血之人在提灯室，苍白提灯附属。
    var b = spawnDef(st, BLOODLESS, L.lantern, { exhausted: true, silent: true });
    if (b) addPaleLantern(st, b);
    removeRivalFromDeck(st, '71045');
    if (r.rivalEnemy) removeRivalFromDeck(st, r.rivalEnemy);
    if (f.treachery) removeRivalFromDeck(st, f.treachery);
    // 第二层三地点在一边。
    SECOND.forEach(function (id) { var l2 = loc(st, id); if (l2) { l2.inPlay = false; l2.revealed = false; } });
    log(st, '联络阵营：' + f.name + '；对手阵营：' + r.name + '。');
  }

  function spawnDef(st, key, location, extra) {
    var e = H.spawnEnemy ? H.spawnEnemy(st, key, location) : null;
    if (e && extra) { if (extra.exhausted) { e.exhausted = true; e.ready = false; } }
    return e;
  }

  /* 战斗/闪避/伤害数值的剧本修正。 */
  sc.enemyFightBonus = function (st, e) {
    if (!e) return 0;
    if (e.key === P('e_71049')) return guestAt(st, e.location).length;
    return 0;
  };
  sc.enemyEvadeBonus = function (st, e) {
    if (!e) return 0;
    if (e.key === P('e_71049')) return guestAt(st, e.location).length;
    return 0;
  };
  sc.statModifier = function (st, inv, key) {
    var n = 0;
    if (inv.flags && Number(inv.flags.tmgNextBonus) > 0) n += Number(inv.flags.tmgNextBonus);
    // 德洛丽丝：调查/谈判时按所在地点类人敌人加智力（含精英）。
    var testOpts = (st.testFlow && st.testFlow.opts) || {};
    var deloresContext = !!(testOpts.investigate || st.testAction === 'parley');
    controlledGuests(st, inv).forEach(function (g) {
      if (g.code === '71041' && key === 'int' && deloresContext) {
        n += (st.enemies || []).filter(function (e) { return e.location === inv.location && hasTrait(e, 'Humanoid|类人'); }).length;
      }
      if (g.code === '71040' && inv.commitForTest) n += 1;
      if (g.code === '71016' && key === 'combat') n += 1;
      if (g.code === '71022' && key === 'int') n += 1;
      if (g.code === '71028' && key === 'agi') n += 1;
      if (g.code === '71034' && key === 'will') n += 1;
    });
    return n;
  };
  sc.testFlowFinished = function (st, flow) {
    if (!flow || !flow.invId) return;
    var p = (st.players || []).find(function (x) { return x.id === flow.invId; });
    if (p && p.flags) p.flags.tmgNextBonus = 0;
  };

  sc.locations = JSON.parse(JSON.stringify(SRC.locations));
  Object.keys(sc.locations).forEach(function (id) { var l = sc.locations[id]; l.clues0 = l.clues; l.under = []; });
  sc.locations[L.lobby].links = [L.lantern];
  sc.locations[L.lantern].links = [L.lobby, L.gallery];
  link(L.gallery, L.ballroom); link(L.ballroom, L.bar); link(L.bar, L.bedroom);
  link(L.bedroom, L.library); link(L.library, L.parlor);

  sc.fidelity = 'manual';
  sc.how = '手工化 71001：五阵营联络/对手、20 张宾客、谈判与控制、咒缚、无血之人与苍白提灯、萨尔纳特宝石、三张密谋、阵营目标与终局计分。';
  sc.start = L.lobby;
  sc.startLabel = '进入仲冬晚会';
  sc.intro = '你注意到宝石已经不在舞厅里了。也许有宾客看到有人移动了它？';
  sc.cluesPerInvestigator = false;
  sc.xp = 0;
  sc.winOnFinalAct = false;
  sc.loseText = '晚会以所有人的死亡收场。';

  sc.act = [
    { stage: 1, cardId: '71005', name: '见面寒暄', label: '第1幕 · 见面寒暄', clues: 3, cluesPerInvestigator: true, autoAdvance: { custom: function (st) {
      if (!st.agenda || st.agenda.stage < 2) return false;
      var alive = living(st);
      if (!alive.length || !alive.every(function (p) { return controlledGuests(st, p).length > 0; })) return false;
      var need = 3 * Math.max(1, alive.length);
      if (totalClues(st) < need) return false;
      var paid = spendClues(st, need);
      if (paid) st.flags.tmgAct1Paid = true;
      return paid;
    } }, text: '目标：每位未击败调查员控制一张宾客，且当前密谋为2a/3a；群体花费3线索推进。' },
    { stage: 2, cardId: '71006', name: '寻找宝石', label: '第2幕 · 寻找宝石', clues: 0, autoAdvance: false, text: '目标：完成联络阵营故事卡上的目标。' }
  ];
  sc.actAll = JSON.parse(JSON.stringify(sc.act));
  sc.agenda = [
    { cardId: '71002', stage: 1, name: '戴面具的狂欢者', label: '议程1 · 戴面具的狂欢者', doom: 4, text: '提灯会所敌人不能受到伤害；毁灭不能通过卡牌效果移除。' },
    { cardId: '71003', stage: 2, name: '不速之客', label: '议程2 · 不速之客', doom: 6, text: '提灯会所敌人的谈判不能触发；毁灭不能通过卡牌效果移除。' },
    { cardId: '71004', stage: 3, name: '致命派对', label: '议程3 · 致命派对', doom: 6, terminal: true, text: '提灯会所敌人的谈判不能触发。' }
  ];

  function addEnemyDef(key, def) { E.ENEMIES[key] = Object.assign(E.ENEMIES[key] || {}, def); }
  addEnemyDef(BLOODLESS, { name: '无血之人', fight: 2, evade: 3, health: 6, damage: 1, horror: 1, traits: '类人. 提灯会所. 精英.', text: '冷漠。巡逻（最近的宾客）。强制：被击败时翻面、横置并治愈至多3/人伤害。调查阶段结束时若重整：所在地点每位调查员与宾客受到1恐惧；若附属提灯，宾客受咒缚。', hunter: true, aloof: true, elite: true, patrolGuest: true });
  addEnemyDef(P('e_71045b'), { name: '无血之人·释放', fight: 3, evade: 3, health: 6, damage: 2, horror: 1, traits: '怪物. 提灯会所. 精英.', text: '猎手。庞大。攻击后：移除你控制的一张宾客。', hunter: true, massive: true, elite: true });
  addEnemyDef(DECLAN, { name: '德克兰·皮尔斯', fight: 2, evade: 2, health: 2, healthBonusPerInvestigator: 2, damage: 1, horror: 2, traits: '类人. 提灯会所.', text: '猎手。+2/人生命。与你交战时你每回合少1行动。敌军阶段结束时若重整：治愈场上每个敌人1伤害。', hunter: true });
  addEnemyDef('71020', { name: '新手警察', fight: 2, evade: 2, health: 2, damage: 1, horror: 0, traits: '类人. 警察. 对手.', text: '涌动。冷漠。猎手。调查员攻击同地点另一个敌人后：该调查员受到1伤害。', hunter: true, aloof: true, surge: true });
  addEnemyDef('71022b', { name: '考德威尔·菲利普斯', fight: 2, evade: 3, health: 1, damage: 1, horror: 0, traits: '类人. 对手.', text: '冷漠。猎手。不能受到伤害。回合结束时你在本地点：弃1张非弱点手牌。', hunter: true, aloof: true, invulnerable: true });
  addEnemyDef('71028b', { name: '约翰尼·瓦隆', fight: 3, evade: 2, health: 1, damage: 1, horror: 0, traits: '类人. 对手.', text: '冷漠。猎手。不能受到伤害。回合结束时你在本地点：失去2资源。', hunter: true, aloof: true, invulnerable: true });
  addEnemyDef('71034b', { name: '卡尔·桑福德', fight: 3, evade: 3, health: 1, damage: 1, horror: 0, traits: '类人. 对手.', text: '冷漠。猎手。不能受到伤害。本地点调查员-1意志。', hunter: true, aloof: true, invulnerable: true });
  addEnemyDef('71040b', { name: '威廉·贝恩', fight: 4, evade: 4, health: 1, damage: 1, horror: 0, traits: '类人. 对手.', text: '冷漠。猎手。不能受到伤害。本地点调查员不能投入卡牌。', hunter: true, aloof: true, invulnerable: true });
  addEnemyDef('71047', { name: '暴怒古格', fight: 3, evade: 2, health: 3, damage: 1, horror: 1, traits: '怪物. 幻梦境. 古格.', text: '警戒。猎手。恐惧必须尽量分给宾客。', hunter: true, alert: true });
  addEnemyDef('71048', { name: '可憎月兽', fight: 2, evade: 4, health: 3, damage: 1, horror: 1, traits: '怪物. 幻梦境. 仆从.', text: '猎手。反击。伤害必须尽量分给宾客。', hunter: true, retaliate: true });
  addEnemyDef('71049', { name: '野蛮夏塔克', fight: 1, evade: 1, health: 4, damage: 2, horror: 1, traits: '怪物. 幻梦境. 夏塔克.', text: '猎手。每有一个宾客在本地点，+1战斗/+1闪避。', hunter: true });
  addEnemyDef('71053', { name: '提灯会所成员', fight: 3, evade: 2, health: 2, damage: 0, horror: 1, traits: '类人. 提灯会所.', text: '行动，花费1资源：谈判，自动闪避；可再花2资源改为弃掉。', club: true });
  addEnemyDef('71051', { name: '德克兰·皮尔斯', fight: 2, evade: 2, health: 2, damage: 1, horror: 2, traits: '类人. 提灯会所.', text: '同德克兰。', hunter: true });

  var ENC = [];
  function enc(key, code, name, effect, extra) { ENC.push(Object.assign({ key: key, code: code, name: name, type: 'treachery', effect: effect }, extra || {})); }
  function enemy(code, name, count) { for (var i = 0; i < (count || 1); i++) ENC.push({ key: code, code: code, name: name, type: 'enemy', enemy: code }); }
  enc('oa_t_71054', '71054', '流血的墙', 'tmgBleeding', {});
  enc('oa_t_71054b', '71054', '流血的墙', 'tmgBleeding', {});
  enc('oa_t_71055', '71055', '诱捕', 'tmgEntrap', {});
  enc('oa_t_71055b', '71055', '诱捕', 'tmgEntrap', {});
  enc('oa_t_71055c', '71055', '诱捕', 'tmgEntrap', {});
  enc('oa_t_71056', '71056', '莫名寒冷', 'tmgCold', {});
  enc('oa_t_71057', '71057', '心灵抽取', 'tmgMind', {});
  enc('oa_t_71057b', '71057', '心灵抽取', 'tmgMind', {});
  enc('oa_t_71057c', '71057', '心灵抽取', 'tmgMind', {});
  enc('oa_t_71058', '71058', '有毒烟雾', 'tmgFumes', {});
  enc('oa_t_71059', '71059', '推入彼岸', 'tmgBeyond', {});
  enc('oa_t_71060', '71060', '暗门', 'tmgSecret', {});
  enc('oa_t_71060b', '71060', '暗门', 'tmgSecret', {});
  for (var gi = 0; gi < 4; gi++) enc('oa_t_71061' + (gi ? String(gi) : ''), '71061', '恐惧之门', 'tmgGate', {});
  enc('oa_t_71062', '71062', '暴力指令', 'tmgCommands', {});
  enc('oa_t_71062b', '71062', '暴力指令', 'tmgCommands', {});
  enemy('71053', '提灯会所成员', 4);
  sc.encounters = ENC;
  sc.initialEncounterCount = 23;

  E.registerEncounterEffect('tmgGate', function (st, card, rng, inv) {
    var rival = (st.enemies || []).some(function (e) { return e.health > 0 && /对手/i.test(String(e.traits || '')); });
    H.runTestThen(st, 'will', rival ? 4 : 2, rng, { inv: inv }, function (ok) {
      if (ok) return;
      var f = st.flags.tmgFaction;
      if (f === 'foundation') { H.takeDamage(st, inv, 2); log(st, '恐惧之门：基金会联络，受到2伤害。'); }
      else if (f === 'miskatonic') {
        var rem = (inv.hand || []).slice(0, 2); inv.hand = (inv.hand || []).filter(function (c) { return rem.indexOf(c) < 0; });
        inv.discard = (inv.discard || []).concat(rem); log(st, '恐惧之门：米斯卡塔尼克联络，弃2张手牌。');
      }
      else if (f === 'syndicate') { inv.resources = Math.max(0, (Number(inv.resources) || 0) - 3); log(st, '恐惧之门：辛迪加联络，失去3资源。'); }
      else if (f === 'silver') { H.takeHorror(st, inv, 2); log(st, '恐惧之门：银暮结社联络，受到2恐惧。'); }
      else if (f === 'kingsport') { inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1); log(st, '恐惧之门：金斯波特联络，失去1行动。'); }
    });
  });

  E.registerEncounterEffect('tmgCommands', function (st, card, rng, inv) {
    inv.threats = inv.threats || [];
    inv.threats.push({
      cardId: '71062', name: '暴力指令', treachery: true,
      resolve: function (s, p, t) {
        var targets = living(s).filter(function (x) { return x.location === p.location; });
        s.pendingChoice = {
          id: 'tmgCommandsTarget', inv: p.id, invName: p.name, title: '暴力指令', text: '选择一名你所在地点的调查员受到2伤害，然后弃掉暴力指令。',
          options: targets.map(function (x) { return { key: x.id, label: x.name }; }),
          data: { cardId: '71062' }
        };
        return { keep: true };
      }
    });
    log(st, inv.name + ' 的威胁区放入暴力指令。');
  });

  E.registerEncounterEffect('tmgConfusion', function (st, card, rng, inv) {
    var l = loc(st, inv.location); var n = 0;
    if (l) {
      var place = Math.min(2, Number(inv.clues) || 0);
      inv.clues -= place; l.clues = (Number(l.clues) || 0) + place; n = 2 - place;
      log(st, inv.name + ' 将 ' + place + ' 个线索放到 ' + l.name + '。');
    } else n = 2;
    if (n) H.takeHorror(st, inv, n);
    H.drawEncounter(st, rng, inv);
  });
  E.registerEncounterEffect('tmgColdStreak', function (st, card, rng, inv) {
    var lose = Math.min(4, Number(inv.resources) || 0); inv.resources -= lose;
    var n = 4 - lose;
    for (var i = 0; i < n; i++) { if (i % 2) H.takeHorror(st, inv, 1); else H.takeDamage(st, inv, 1); }
    H.drawEncounter(st, rng, inv);
  });
  E.registerEncounterEffect('tmgWard', function (st, card, rng, inv) {
    inv.threats = inv.threats || [];
    if (!inv.threats.some(function (t) { return t.id === 'tmgWard'; })) inv.threats.push({ id: 'tmgWard', name: '保全结界', type: 'threat', text: '当你打出一张事件卡：取消效果并受到1恐惧，然后弃掉。', tmgWard: true });
    H.drawEncounter(st, rng, inv);
  });
  E.registerEncounterEffect('tmgUnlucky', function (st, card, rng, inv) {
    inv.threats = inv.threats || [];
    if (!inv.threats.some(function (t) { return t.id === 'tmgUnlucky'; })) inv.threats.push({ id: 'tmgUnlucky', name: '不幸', type: 'threat', text: '你的每项技能-2。轮末弃掉。', tmgUnlucky: true });
    H.drawEncounter(st, rng, inv);
  });
  E.registerEncounterEffect('tmgBleeding', function (st, card, rng, inv) {
    var l = loc(st, inv.location); H.runTestThen(st, 'will', l ? l.shroud : 3, rng, { inv: inv }, function (ok) {
      if (!ok) { inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1); H.takeHorror(st, inv, 1); }
    });
  });
  E.registerEncounterEffect('tmgEntrap', function (st, card, rng, inv) {
    var b = bloodless(st);
    H.runTestThen(st, 'agi', 3, rng, { inv: inv }, function (ok) {
      if (ok) return;
      if (b && b.location === inv.location) {
        var g = controlledGuests(st, inv)[0]; if (g) spellboundGuest(st, g);
      } else if (b) {
        b.exhausted = false; b.ready = true; moveEnemyToward(st, b, inv.location); b.engaged = true; b.engagedWith = [inv.id]; inv.engagedWith = inv.engagedWith || []; if (inv.engagedWith.indexOf(b.id) < 0) inv.engagedWith.push(b.id);
      } else { H.drawEncounter(st, rng, inv); }
    });
  });
  E.registerEncounterEffect('tmgCold', function (st, card, rng, inv) {
    H.runTestThen(st, 'agi', 4, rng, { inv: inv }, function (ok) {
      if (ok) return;
      var by = Math.max(1, Number(st.lastTest && st.lastTest.by) || 1);
      // 每个失败点三选一；自动选择伤害，余下玩家可在日志中看到。
      H.takeDamage(st, inv, by);
    });
  });
  E.registerEncounterEffect('tmgMind', function (st, card, rng, inv) {
    var x = 1 + (Number(st.agenda && st.agenda.stage) || 1);
    H.runTestThen(st, 'will', x, rng, { inv: inv }, function (ok) {
      if (ok) return;
      H.takeHorror(st, inv, 2);
      var b = bloodless(st), p = lanternAsset(st);
      if (b && p && p.attachedTo !== b.key && inv.storyAssets && inv.storyAssets.some(function (a) { return a.key === LANTERN; })) { p.attachedTo = b.key; p.controller = null; p.location = b.location; }
    });
  });
  E.registerEncounterEffect('tmgFumes', function (st, card, rng, inv) {
    H.runTestThen(st, 'agi', 3, rng, { inv: inv }, function (ok) {
      if (ok) {
        var l = loc(st, inv.location); if (l && l.links && l.links.length) { inv.location = l.links[0]; H.log(st, inv.name + ' 逃离毒烟。'); }
      } else H.takeDamage(st, inv, 2);
    });
  });
  E.registerEncounterEffect('tmgBeyond', function (st, card, rng, inv) {
    var a = (inv.assetInstances || [])[0];
    if (a) {
      inv.assetInstances = inv.assetInstances.filter(function (x) { return x !== a; });
      var id = a.id || a.cardId; inv.deck = inv.deck || []; inv.deck.push(id); shuffle(inv.deck, rng);
      var top = [inv.deck.pop(), inv.deck.pop(), inv.deck.pop()];
      if (top.some(function (x) { return String(x) === String(id); })) H.takeHorror(st, inv, 2);
    } else H.takeHorror(st, inv, 1);
  });
  E.registerEncounterEffect('tmgSecret', function (st, card, rng, inv) {
    var best = null;
    Object.keys(st.locations).forEach(function (id) {
      var l = st.locations[id]; if (!l || !l.inPlay || l.secretDoor) return;
      var n = living(st).filter(function (p) { return p.location === id; }).length;
      if (!best || n > best.n) best = { id: id, n: n };
    });
    if (best) { st.locations[best.id].secretDoor = true; H.log(st, '暗门附属于 ' + st.locations[best.id].name + '。'); }
  });
  E.registerEncounterEffect('tmgAmbush', function (st, card, rng, inv) {
    var mons = (st.enemies || []).filter(function (e) { return /怪物|Monster/i.test(String(e.traits || '')) && e.health > 0; });
    if (!mons.length) { H.drawEncounter(st, rng, inv); return; }
    var m = mons.sort(function (a, b) { return dist(st, a.location, inv.location) - dist(st, b.location, inv.location); })[0];
    m.exhausted = false; m.ready = true; moveEnemyToward(st, m, inv.location); m.engaged = true; m.engagedWith = [inv.id]; inv.engagedWith = inv.engagedWith || []; if (inv.engagedWith.indexOf(m.id) < 0) inv.engagedWith.push(m.id);
    H.enemyAttackNow(st, m, inv);
  });

  function dist(st, a, b) {
    if (a === b) return 0;
    var q = [a], seen = {}, d = 0;
    while (q.length && d < 8) {
      var n = [];
      for (var i = 0; i < q.length; i++) {
        var id = q[i]; if (seen[id]) continue; seen[id] = true;
        if (id === b) return d;
        var l = loc(st, id); (l && l.links || []).forEach(function (x) { n.push(x); });
      }
      q = n; d++;
    }
    return 9;
  }
  function moveEnemyToward(st, e, target) {
    if (!e || !target) return;
    var l = loc(st, e.location); if (!l) { e.location = target; return; }
    if (!l.links || !l.links.length) return;
    var best = l.links.slice().sort(function (a, b) { return dist(st, a, target) - dist(st, b, target); })[0];
    if (best) e.location = best;
  }

  sc.hooks = {};
  sc.hooks.setup = function (st) {
    st.flags = st.flags || {};
    st.flags.tmgFactionChoices = FACTION_ORDER.slice();
    // 所有预设地点复制，初始只有大厅/提灯室/一层。
    st.locations = JSON.parse(JSON.stringify(sc.locations));
    ALL.forEach(function (id) {
      var l = st.locations[id]; if (!l) return;
      l.inPlay = id === L.lobby || id === L.lantern || GROUND.indexOf(id) >= 0;
      l.revealed = l.inPlay;
      l.clues = (Number(l.clues0) || 0) * Math.max(1, living(st).length) * (sc.cluesPerInvestigator ? 1 : 0) || (Number(l.clues0) || 0);
    });
    living(st).forEach(function (p) { p.location = L.lobby; p.flags = p.flags || {}; });
    st.start = L.lobby;
    setFaction(st, st.flags.tmgFaction || FACTION_ORDER[Math.floor((st.rng || Math.random)() * 5)]);
    var l = lead(st);
    st.pendingChoice = {
      id: 'tmgFaction', inv: l.id, invName: l.name,
      title: '选择你的联络阵营',
      text: '阵营决定第2幕目标与终局计分。对手阵营从其余四方中随机产生。',
      options: FACTION_ORDER.map(function (k) { return { key: k, label: FACTIONS[k].name + '（' + ICON_LABEL[FACTIONS[k].stat] + '）' }; }),
      data: { kind: 'tmgFaction' }
    };
  };

  sc.hooks.choiceResolved = function (st, ctx) {
    if (!ctx) return;
    if (ctx.id === 'tmgFaction' && FACTIONS[ctx.choice]) {
      // 重新按所选阵营布置。
      st.storyAssets = []; st.enemies = []; st.gameRemoved = [];
      setFaction(st, ctx.choice);
      st.flags.tmgFaction = ctx.choice;
      log(st, '联络阵营确定为 ' + FACTIONS[ctx.choice].name + '。');
      return;
    }
    if (ctx.id === 'tmgCommandsTarget') {
      var cp = pget(st, ctx.inv), targetP = pget(st, ctx.choice);
      if (targetP) H.takeDamage(st, targetP, 2);
      if (cp) cp.threats = (cp.threats || []).filter(function (t) { return t.cardId !== '71062'; });
      log(st, '暴力指令结算：' + (targetP && targetP.name || '调查员') + ' 受到2伤害，暴力指令弃掉。');
      return;
    }
    if (ctx.id === 'tmgGuestIcon') {
      var g = findGuest(st, st.flags.tmgParleyGuest);
      if (g) resolveParley(st, pget(st, ctx.inv), g, ctx.choice);
      return;
    }
    if (ctx.id === 'tmgLizMove') {
      var liz = findGuest(st, st.flags.tmgLizGuest);
      if (liz && ctx.choice && ctx.choice.indexOf('skip') !== 0) {
        var parts = String(ctx.choice).split('|'), p3 = pget(st, parts[0]);
        if (p3 && parts[1] && st.locations[parts[1]]) { p3.location = parts[1]; log(st, p3.name + ' 移动到 ' + st.locations[parts[1]].name + '。'); }
      }
      if (liz) { liz.exhausted = true; liz.ready = false; }
      return;
    }
    if (ctx.id === 'tmgHoracio') {
      var he = (st.enemies || []).find(function (x) { return String(x.id) === String((ctx.data || {}).enemyId); });
      var hp = pget(st, ctx.inv);
      if (ctx.choice === 'yes' && he) { he.exhausted = true; he.ready = false; he.noReadyRound = st.round; log(st, he.name + ' 被奥拉西奥横置，本轮不能重整。'); }
      if (hp) { var hg = controlledGuests(st, hp).find(function (x) { return x.code === '71019'; }); if (hg) { hg.exhausted = true; hg.ready = false; } }
      return;
    }
    if (ctx.id === 'tmgPrudenceDiscard') { prudenceDiscard(st, ctx.choice); return; }
    if (ctx.id === 'tmgPrudenceOrder') { prudenceOrder(st, ctx.choice); return; }
    if (ctx.id === 'tmgArchibaldMode') {
      var ap = pget(st, ctx.inv), ag = findGuest(st, st.flags.tmgArchibaldGuest);
      if (!ap || !ag) return;
      if (ctx.choice === 'fast') { log(st, archibaldFast(st, ag, ap)); return; }
      if (ctx.choice === 'move') {
        if (Number(ap.resources) <= 0) { log(st, '资源不足。'); return; }
        ap.resources -= 1;
        log(st, archibaldMove(st, ag, ap));
      }
      return;
    }
    if (ctx.id === 'tmgArseneMode') {
      var rp = pget(st, ctx.inv), rg = findGuest(st, st.flags.tmgArseneGuest);
      if (!rp || !rg) return;
      log(st, ctx.choice === 'place' ? arsenePlace(st, rg, rp) : arseneSpend(st, rg, rp, ctx.choice));
      return;
    }
    if (ctx.id === 'tmgCallahanTarget') {
      var cp18 = pget(st, ctx.inv), cg18 = cp18 && controlledGuests(st, cp18).find(function (x) { return x.code === '71018'; });
      if (ctx.choice !== 'skip' && cg18) {
        var ce18 = (st.enemies || []).find(function (e) { return String(e.id) === String(ctx.choice); });
        cg18.exhausted = true; cg18.ready = false;
        if (ce18) H.damageEnemy(st, ce18, 1);
        log(st, '卡拉汉：对 ' + (ce18 && ce18.name || '敌人') + ' 造成1伤害。');
      }
      return;
    }
    if (ctx.id === 'tmgThomasTrait') {
      var tp = pget(st, ctx.inv), tg = findGuest(st, st.flags.tmgThomasGuest);
      if (!tp || !tg) return;
      tg.exhausted = true; tg.ready = false;
      var tc = (st.encounter.deck || []).shift();
      if (!tc) { log(st, '遭遇牌堆已空。'); return; }
      st.encounter.discard.push(tc);
      var hit = String((tc.traits || '')).split(/[\.。,\/、]+/).some(function (t) { return String(t || '').trim() === ctx.choice; });
      if (hit) tp.resources = (Number(tp.resources) || 0) + 2;
      log(st, '托马斯命名「' + ctx.choice + '」，弃掉 ' + (tc.name || tc.key) + (hit ? '，特性命中，获得2资源。' : '。'));
      return;
    }
    if (ctx.id === 'tmgTransfer') {
      var g2 = findGuest(st, st.flags.tmgTransferGuest);
      var p2 = pget(st, ctx.choice);
      if (g2 && p2) { g2.controller = p2.id; log(st, g2.name + ' 的控制权交给 ' + p2.name + '。'); }
      return;
    }
    if (ctx.id === 'tmgAct2Advance' && ctx.choice === 'yes') {
      if (canFactionAdvance(st, true)) {
        var r = H.advanceAct(st);
        if (r && r.ok) log(st, '阵营目标完成，第2幕推进。');
      }
      return;
    }
    if (ctx.id === 'tmgRivalParley') {
      var rs = (st.storyAssets || []).find(function (a) { return a.key === RIVAL_STORY; });
      if (rs) {
        rs.clues = (Number(rs.clues) || 0) + 1;
        var need = 1 + Math.max(1, living(st).length);
        if (rs.clues >= need) {
          st.victoryDisplay = st.victoryDisplay || []; st.victoryDisplay.push({ cardId: rs.cardId, name: rs.name });
          var re = FACTIONS[rs.faction] && FACTIONS[rs.faction].rivalEnemy;
          var e = (st.enemies || []).find(function (x) { return x.key === re; });
          if (e) { st.enemies = st.enemies.filter(function (x) { return x !== e; }); st.victoryDisplay.push({ cardId: re, name: e.name }); }
          st.storyAssets = st.storyAssets.filter(function (a) { return a !== rs; });
          log(st, '对手故事卡与对手进入胜利区。');
        }
      }
      return;
    }
  };

  function resolveParley(st, inv, g, icon) {
    if (!inv || !g) return;
    H.runTestThen(st, icon, 3, st.rng || Math.random, { inv: inv }, function (ok) {
      if (!ok) { log(st, inv.name + ' 未能说服 ' + g.name + '。'); return; }
      g.controller = inv.id; g.location = inv.location;
      log(st, inv.name + ' 取得 ' + g.name + ' 的控制权。');
    });
  }

  function parleyOption(st, inv, g) {
    return {
      label: '谈判：' + g.name, cost: 1,
      can: function (s, iv) {
        if (g.spellbound) return '受咒缚的宾客不能互动';
        if (g.controller) return '已被控制';
        if (g.location !== iv.location) return '不在此地点';
        return null;
      },
      use: function (s, iv) {
        s.flags.tmgParleyGuest = g.key;
        var opts = (g.icons || []).map(function (k) { return { key: k, label: '检定' + ICON_LABEL[k] + '(3)' }; });
        if (!opts.length) opts = [{ key: 'will', label: '检定意志(3)' }];
        s.pendingChoice = { id: 'tmgGuestIcon', inv: iv.id, invName: iv.name, title: '谈判 · ' + g.name, text: '选择要检定的技能图标。', options: opts };
        return { text: '选择谈判检定图标。' };
      }
    };
  }
  function transferOption(st, inv, g) {
    return {
      label: '转移 ' + g.name, cost: 1,
      can: function (s, iv) {
        if (g.controller !== iv.id) return '你不控制这张宾客';
        if (living(s).filter(function (p) { return p.location === iv.location && p.id !== iv.id; }).length === 0) return '同地点没有其他调查员';
        return null;
      },
      use: function (s, iv) {
        s.flags.tmgTransferGuest = g.key;
        s.pendingChoice = { id: 'tmgTransfer', inv: iv.id, invName: iv.name, title: '转移控制权', text: '选择同地点的另一位调查员。', options: living(s).filter(function (p) { return p.location === iv.location && p.id !== iv.id; }).map(function (p) { return { key: p.id, label: p.name }; }) };
        return { text: '选择转移对象。' };
      }
    };
  }

  sc.locationAbilitiesFor = function (st, l, inv) {
    var list = [];
    if (!l || !inv) return list;
    guestAt(st, l.id).forEach(function (g) {
      if (!g.controller) list.push(parleyOption(st, inv, g));
      else if (g.controller === inv.id) list.push(transferOption(st, inv, g));
    });
    if (l.id === L.lobby) {
      list.push({ label: '迟到宾客（花费1/人资源）', cost: 0, can: function (s, iv) {
        if (!s.agenda || s.agenda.stage < 2) return '当前密谋不是2a或3a';
        if (!groupLimit(s, 'tmgLate', 1)) return '本组本轮已使用';
        if ((Number(iv.resources) || 0) < Math.max(1, living(s).length)) return '资源不够';
        return null;
      }, use: function (s, iv) {
        iv.resources -= Math.max(1, living(s).length); drawGuest(s, L.lobby);
        return { text: '一位迟到宾客进入大厅。' };
      } });
    }
    if (l.id === L.lantern) {
      list.push({ label: '翻面一张受咒缚卡', cost: 1, can: function (s, iv) {
        if ((Number(l.clues) || 0) > 0) return '提灯室还有线索';
        if (!guests(s).some(function (g) { return g.spellbound; })) return '没有受咒缚宾客';
        return null;
      }, use: function (s, iv) {
        var g = guests(s).filter(function (x) { return x.spellbound; })[0];
        flipSpellbound(s, g); return { text: (g && g.name || '宾客') + ' 翻面。' };
      } });
      list.push({ label: '神话预判：弃遭遇顶牌', cost: 1, can: function (s, iv) {
        if (!groupLimit(s, 'tmgLantern', 1)) return '本组本回合已使用';
        return null;
      }, use: function (s, iv) {
        var c = s.encounter && s.encounter.deck && s.encounter.deck.shift();
        if (c) { s.encounter.discard = s.encounter.discard || []; s.encounter.discard.push(c); H.log(s, '提灯室弃掉遭遇牌 ' + (c.name || c.key) + '。'); }
        if (s.inv === iv) { iv.clues = (Number(iv.clues) || 0) + 1; }
        return { text: '弃掉遭遇牌顶牌并发现1线索。' };
      } });
    }
    if (l.id === L.gallery) {
      list.push({ label: '发现画廊的藏品', cost: 1, can: function (s, iv) { return groupLimit(s, 'tmgGallery', 1) ? null : '本组本轮已使用'; }, use: function (s, iv) {
        l.clues = (Number(l.clues) || 0) + 2; iv.resources = (Number(iv.resources) || 0) + 2;
        return { text: '画廊放置2线索，获得2资源。' };
      } });
    }
    if (l.id === L.ballroom) {
      list.push({ label: '让两位宾客跳舞', cost: 1, can: function (s, iv) {
        return guestAt(s, l.id).length >= 2 ? null : '需要至少2张宾客';
      }, use: function (s, iv) {
        guestAt(s, l.id).slice(0, 2).forEach(function (g) { g.exhausted = true; g.sanity = Math.min(g.maxSanity, (Number(g.sanity) || 0) + 1); });
        return { text: '两位宾客横置并各恢复1恐惧。' };
      } });
    }
    if (l.id === L.bar) {
      list.push({ label: '买杯酒（花费1资源）', cost: 0, can: function (s, iv) {
        if ((Number(iv.resources) || 0) < 1) return '资源不够';
        if (!groupLimit(s, 'tmgBar', 1)) return '本组本轮已使用';
        return null;
      }, use: function (s, iv) {
        iv.resources -= 1;
        var g = guestAt(s, l.id).find(function (x) { return x.health < x.maxHealth || x.sanity < x.maxSanity; });
        if (g) { if (g.health < g.maxHealth) g.health++; else g.sanity = Math.min(g.maxSanity, g.sanity + 1); }
        else if (iv.damage > 0) iv.damage -= 1; else iv.horror = Math.max(0, (iv.horror || 0) - 1);
        return { text: '恢复1伤害或1恐惧。' };
      } });
    }
    if (l.id === L.bedroom) {
      list.push({ label: '隔墙攻击二层敌人', cost: 1, can: function (s, iv) {
        if (!groupLimit(s, 'tmgBedroom', 1)) return '本回合已使用';
        return (s.enemies || []).some(function (e) { return SECOND.indexOf(e.location) >= 0 && e.health > 0; }) ? null : '二层没有敌人';
      }, use: function (s, iv) {
        var e = (s.enemies || []).find(function (x) { return SECOND.indexOf(x.location) >= 0 && x.health > 0; });
        H.runTestThen(s, 'agi', e.evade, s.rng || Math.random, { inv: iv }, function (ok) {
          if (ok) H.damageEnemy(s, e, 1 + (iv.clues > 0 && (iv.clues--, 2)));
        });
        return { text: '隔墙攻击 ' + e.name + '。' };
      } });
    }
    if (l.id === L.library) {
      list.push({ label: '宝石检定：去1标记或1伤害', cost: 0, can: function (s, iv) {
        var j = jewel(s); if (!j || j.location !== l.id) return '宝石不在此处';
        if (!groupLimit(s, 'tmgLibrary', 1)) return '本组本局已使用';
        return null;
      }, use: function (s, iv) {
        H.runTestThen(s, 'int', 3, s.rng || Math.random, { inv: iv }, function (ok) {
          var j = jewel(s); if (!ok || !j) return;
          if (j.tokens > 0) j.tokens--; else j.damage = (Number(j.damage) || 0) + 1;
        });
        return { text: '检定宝石。' };
      } });
    }
    if (l.id === L.parlor) {
      list.push({ label: '横置任意地点一个敌人', cost: 0, can: function (s, iv) {
        var j = jewel(s); if (!j || j.controller !== iv.id) return '你不控制宝石';
        if (!groupLimit(s, 'tmgParlor', 1)) return '本组本局已使用';
        return (s.enemies || []).some(function (e) { return e.health > 0; }) ? null : '场上没有敌人';
      }, use: function (s, iv) {
        var e = (s.enemies || []).find(function (x) { return x.health > 0; });
        if (e) { e.exhausted = true; e.ready = false; }
        return { text: '横置 ' + (e && e.name || '敌人') + '。' };
      } });
    }
    return list;
  };

  function prudenceBegin(st, g, inv) {
    g.portents = Math.max(0, (Number(g.portents) || 0) - 1);
    g.exhausted = true; g.ready = false;
    var deck = st.encounter.deck || [];
    st.flags.tmgPrudence = { inv: inv.id, invName: inv.name, top: deck.slice(0, 4), rest: deck.slice(4), dropped: 0, ordered: [] };
    prudenceDiscardPrompt(st);
    return '查看遭遇牌堆顶4张。';
  }
  function prudenceDiscardPrompt(st) {
    var p = st.flags.tmgPrudence;
    if (!p) return;
    if (p.dropped >= 2) { prudenceOrderPrompt(st); return; }
    var opts = [];
    p.top.forEach(function (c, i) {
      if (c && !(c.elite || /精英/.test(String(c.text || '')))) opts.push({ key: String(i), label: '弃掉 ' + (c.name || c.key) });
    });
    if (!opts.length) { prudenceOrderPrompt(st); return; }
    opts.push({ key: 'skip', label: '停止弃牌，按当前顺序放回' });
    st.pendingChoice = { id: 'tmgPrudenceDiscard', inv: p.inv, invName: p.invName, title: '普鲁登斯·道格拉斯', text: '最多弃掉2张非精英牌。', options: opts };
  }
  function prudenceOrderPrompt(st) {
    var p = st.flags.tmgPrudence;
    if (!p) return;
    if (p.top.length <= 1) { prudenceCommit(st); return; }
    st.pendingChoice = { id: 'tmgPrudenceOrder', inv: p.inv, invName: p.invName, title: '普鲁登斯·道格拉斯', text: '选择下一张放回牌堆顶的牌。', options: p.top.map(function (c, i) { return { key: String(i), label: (c && (c.name || c.key)) || ('卡牌' + i) }; }) };
  }
  function prudenceCommit(st) {
    var p = st.flags.tmgPrudence;
    if (!p) return;
    st.encounter.deck = p.ordered.concat(p.top).concat(p.rest);
    delete st.flags.tmgPrudence;
    log(st, '普鲁登斯·道格拉斯：放回剩余遭遇牌。');
  }
  function prudenceDiscard(st, choice) {
    var p = st.flags.tmgPrudence;
    if (!p) return;
    if (choice !== 'skip') {
      var c = p.top.splice(Number(choice), 1)[0];
      if (c) { st.encounter.discard.push(c); p.dropped += 1; log(st, '普鲁登斯弃掉 ' + (c.name || c.key) + '。'); }
    }
    if (choice !== 'skip' && p.dropped < 2) prudenceDiscardPrompt(st);
    else prudenceOrderPrompt(st);
  }
  function prudenceOrder(st, choice) {
    var p = st.flags.tmgPrudence;
    if (!p) return;
    var c = p.top.splice(Number(choice), 1)[0];
    if (c) p.ordered.push(c);
    if (p.top.length > 1) prudenceOrderPrompt(st); else prudenceCommit(st);
  }

  function archibaldFast(st, g, inv) {
    var deck = st.encounter.deck, found = -1;
    for (var i = 0; i < Math.min(9, deck.length); i++) { var c = deck[i]; if (c && (c.type === 'enemy' || c.kind === 'enemy' || c.enemy)) { found = i; break; } }
    if (found < 0) return '前9张没有敌人。';
    var card = deck.splice(found, 1)[0];
    H.resolveEncounterCard(st, card, st.rng || Math.random, inv);
    (st.enemies || []).forEach(function (e) { if (e.location === inv.location && !e.exhausted) { e.exhausted = true; e.ready = false; } });
    inv.resources = (Number(inv.resources) || 0) + 3;
    g.exhausted = true; g.ready = false;
    return '抽出 ' + (card.name || card.key) + ' 并横置，获得3资源。';
  }
  function archibaldMove(st, g, inv) {
    var assets = guests(st).filter(function (a) { return a.location === inv.location && Number(a.health) < Number(a.maxHealth); })
      .concat((inv.assets || []).filter(function (a) { return a && typeof a === 'object' && Number(a.health) < Number(a.healthMax); }));
    var a = assets[0];
    var e = (st.enemies || []).filter(function (x) { return x.location === inv.location && x.health > 0 && !x.elite; })[0];
    if (!a || !e) return '没有可移动的伤害或目标敌人。';
    a.health += 1;
    H.damageEnemy(st, e, 1);
    return '从 ' + (a.name || a.key || '支援') + ' 移动1伤害到 ' + e.name + '。';
  }
  function arsenePlace(st, g, inv) {
    if (!groupLimit(st, 'tmgArsene', 1)) return '本组本局已使用。';
    Object.keys(st.locations).forEach(function (id) { var l = st.locations[id]; if (l && l.inPlay !== false) l.antiquity = (Number(l.antiquity) || 0) + 1; });
    return '在每个在场地点放置1个古董。';
  }
  function arseneSpend(st, g, inv, reward) {
    var l = loc(st, inv.location);
    if (!l || !(Number(l.antiquity) > 0)) return '此地没有古董。';
    l.antiquity -= 1;
    if (reward === 'draw') H.drawCards(st, inv, 1);
    else inv.resources = (Number(inv.resources) || 0) + 2;
    return reward === 'draw' ? '移除1个古董并抽1张牌。' : '移除1个古董并获得2资源。';
  }

  function guestActiveAbility(st, sa, inv) {
    var code = sa.code;
    if (!code || sa.exhausted) return null;
    var enemyHere = function (s, iv) { return (s.enemies || []).filter(function (e) { return e.location === iv.location && e.health > 0 && !e.elite; })[0]; };
    var finish = function (g) { g.exhausted = true; g.ready = false; };
    if (code === '71016') {
      return { label: '瓦列里娅：准备另一名宾客', cost: 0, can: function (s, iv) {
        return controlledGuests(s, iv).filter(function (g) { return g !== sa && g.exhausted; }).length ? null : '没有横置的宾客';
      }, use: function (s, iv) {
        var other = controlledGuests(s, iv).filter(function (g) { return g !== sa && g.exhausted; })[0];
        if (other) { other.exhausted = false; other.ready = true; }
        iv.flags = iv.flags || {}; iv.flags.tmgNextBonus = controlledGuests(s, iv).length;
        finish(sa); return { text: '准备 ' + (other && other.name || '宾客') + '，本轮下一次检定 +' + (controlledGuests(s, iv).length) + '。' };
      } };
    }
    if (code === '71017') {
      var fastOk = st.encounter.deck.some(function (c) { return c && (c.type === 'enemy' || c.kind === 'enemy' || c.enemy); });
      var moveOk = !!(Number(inv.resources) > 0 && enemyHere(st, inv) && (guests(st).some(function (a) { return a.location === inv.location && Number(a.health) < Number(a.maxHealth); })
        || (inv.assets || []).some(function (a) { return a && typeof a === 'object' && Number(a.health) < Number(a.healthMax); })));
      if (fastOk && moveOk) {
        return { label: '阿奇博尔德：选择能力', cost: 0, can: function () { return null; }, use: function (s, iv) {
          s.flags.tmgArchibaldGuest = sa.key;
          s.pendingChoice = { id: 'tmgArchibaldMode', inv: iv.id, invName: iv.name, title: '阿奇博尔德·哈德森', text: '选择要结算的能力。', options: [
            { key: 'fast', label: '检索遭遇敌人、横置并得3资源' },
            { key: 'move', label: '花1资源把1伤害移到敌人' }
          ] };
          return { text: '选择能力。' };
        } };
      }
      if (moveOk && !fastOk) {
        return { label: '阿奇博尔德：移动1伤害到敌人', cost: 1, can: function () { return null; }, use: function (s, iv) {
          iv.resources = Math.max(0, (Number(iv.resources) || 0) - 1);
          return { text: archibaldMove(s, sa, iv) };
        } };
      }
      return { label: '阿奇博尔德：检索遭遇敌人', cost: 0, can: function (s) {
        return s.encounter.deck.some(function (c) { return c && (c.type === 'enemy' || c.kind === 'enemy' || c.enemy); }) ? null : '遭遇牌堆没有敌人';
      }, use: function (s, iv) {
        return { text: archibaldFast(s, sa, iv) };
      } };
    }
    if (code === '71018') {
      return { label: '卡拉汉：战斗（难度-1）', cost: 1, can: function (s, iv) { return enemyHere(s, iv) ? null : '所在地点没有非精英敌人'; }, use: function (s, iv) {
        var e = enemyHere(s, iv);
        H.runTestThen(s, 'combat', Math.max(0, (Number(e.fight) || 2) - 1), s.rng || Math.random, { inv: iv }, function (ok) { if (ok) H.damageEnemy(s, e, 1); });
        return { text: '对 ' + e.name + ' 发起战斗，难度-1。' };
      } };
    }
    if (code === '71023') {
      return { label: '迈娅：用手牌数调查', cost: 1, can: function (s, iv) {
        var l = loc(s, iv.location); return l && l.clues > 0 ? null : '此地无线索';
      }, use: function (s, iv) {
        var l = loc(s, iv.location); var hand = (iv.hand || []).length; var bonus = Math.max(0, hand - (Number(iv.int) || 0));
        H.runTestThen(s, 'int', 3, s.rng || Math.random, { inv: iv, bonus: bonus }, function (ok) { if (ok) H.gainClues(s, iv, 1, l.id); });
        finish(sa); return { text: '以手牌数（' + hand + '）调查。' };
      } };
    }
    if (code === '71029') {
      return { label: '米兰达：消耗1补给放置古董', cost: 0, can: function (s, iv) { return (Number(sa.supplies) || 0) > 0 ? null : '没有补给'; }, use: function (s, iv) {
        sa.supplies = Math.max(0, (Number(sa.supplies) || 0) - 1);
        var l = loc(s, iv.location); l.antiquity = (Number(l.antiquity) || 0) + 1;
        iv.flags = iv.flags || {}; iv.flags.tmgNextBonus = (Number(iv.flags.tmgNextBonus) || 0) + 2;
        return { text: '在 ' + l.name + ' 放置1个古董，下一次检定+2。' };
      } };
    }
    if (code === '71030') {
      var placeOk = (Number((st.flags.tmgLimits || {}).tmgArsene) || 0) < 1;
      var spendOk = !!(st.enemies || []).some(function (e) { return e.location === inv.location && e.exhausted && e.health > 0; }) && Number((loc(st, inv.location) || {}).antiquity) > 0;
      if (placeOk && spendOk) {
        return { label: '阿尔塞纳：选择能力', cost: 0, can: function () { return null; }, use: function (s, iv) {
          s.flags.tmgArseneGuest = sa.key;
          s.pendingChoice = { id: 'tmgArseneMode', inv: iv.id, invName: iv.name, title: '阿尔塞纳·勒纳尔', text: '选择要结算的能力。', options: [
            { key: 'place', label: '每个地点放1个古董（本组每局一次）' },
            { key: 'draw', label: '移除1个古董并抽1张牌' },
            { key: 'resource', label: '移除1个古董并获得2资源' }
          ] };
          return { text: '选择能力。' };
        } };
      }
      if (placeOk) {
        return { label: '阿尔塞纳：每个地点放置1古董', cost: 0, can: function () { return null; }, use: function (s, iv) {
          return { text: arsenePlace(s, sa, iv) };
        } };
      }
      return { label: '阿尔塞纳：古董换抽牌或资源', cost: 0, can: function (s, iv) {
        return (Number((loc(s, iv.location) || {}).antiquity) > 0 && (s.enemies || []).some(function (e) { return e.location === iv.location && e.exhausted && e.health > 0; })) ? null : '需要此地有已疲惫敌人和古董';
      }, use: function (s, iv) {
        s.flags.tmgArseneGuest = sa.key;
        s.pendingChoice = { id: 'tmgArseneMode', inv: iv.id, invName: iv.name, title: '阿尔塞纳·勒纳尔', text: '选择奖励。', options: [
          { key: 'draw', label: '抽1张牌' },
          { key: 'resource', label: '获得2资源' }
        ] };
        return { text: '选择奖励。' };
      } };
    }
    if (code === '71031') {
      return { label: '诺娃：以资源战斗（+1伤害）', cost: 1, can: function (s, iv) { return enemyHere(s, iv) ? null : '所在地点没有非精英敌人'; }, use: function (s, iv) {
        var e = enemyHere(s, iv); var res = Math.min(7, Number(iv.resources) || 0); var bonus = Math.max(0, res - (Number(iv.combat) || 0));
        H.runTestThen(s, 'combat', e.fight, s.rng || Math.random, { inv: iv, bonus: bonus }, function (ok) { if (ok) H.damageEnemy(s, e, 2); });
        finish(sa); return { text: '以 ' + res + ' 点资源发起战斗。' };
      } };
    }
    if (code === '71035') {
      return { label: '普鲁登斯：查看遭遇顶4弃2', cost: 0, can: function (s, iv) { return (Number(sa.portents) || 0) > 0 ? null : '没有预兆'; }, use: function (s, iv) {
        return { text: prudenceBegin(s, sa, iv) };
      } };
    }
    if (code === '71036') {
      return { label: '莎拉：战斗（意志加值，可多花资源）', cost: 1, can: function (s, iv) { return enemyHere(s, iv) ? null : '所在地点没有非精英敌人'; }, use: function (s, iv) {
        var e = enemyHere(s, iv); var spend = Math.min(2, Number(iv.resources) || 0); iv.resources -= spend;
        var bonus = (Number(iv.will) || 0) + spend;
        H.runTestThen(s, 'combat', e.fight, s.rng || Math.random, { inv: iv, bonus: bonus }, function (ok) { if (ok) H.damageEnemy(s, e, 1 + spend); });
        finish(sa); return { text: '花费 ' + spend + ' 资源，以意志加值战斗。' };
      } };
    }
    if (code === '71042') {
      return { label: '托马斯：命名特性并弃遭遇顶牌', cost: 0, can: function (s, iv) { return s.encounter.deck.length ? null : '遭遇牌堆已空'; }, use: function (s, iv) {
        var seen = {}, opts = [];
        (s.encounter.deck || []).concat(s.encounter.discard || [], s.encounter.setAside || []).forEach(function (c) {
          String((c && c.traits) || '').split(/[\.。,\/、]+/).forEach(function (t) {
            t = String(t || '').trim();
            if (!t || seen[t]) return;
            seen[t] = true; opts.push({ key: t, label: t });
          });
        });
        if (!opts.length) opts = [{ key: '类人', label: '类人' }, { key: '怪物', label: '怪物' }, { key: '教徒', label: '教徒' }];
        s.flags.tmgThomasGuest = sa.key;
        s.pendingChoice = { id: 'tmgThomasTrait', inv: iv.id, invName: iv.name, title: '托马斯·奥尔尼', text: '命名一个特性，然后弃遭遇牌堆顶牌。', options: opts };
        return { text: '选择特性。' };
      } };
    }
    if (code === '71043') {
      return { label: '克莱尔：本次检定+1', cost: 0, can: function () { return null; }, use: function (s, iv) {
        iv.flags = iv.flags || {}; iv.flags.tmgNextBonus = Math.max(Number(iv.flags.tmgNextBonus) || 0, 1);
        finish(sa); return { text: '下一次检定 +1。' };
      } };
    }
    return null;
  }

  sc.storyAbilityFor = function (st, sa, inv) {
    if (!sa) return null;
    if (sa.key === STORY) {
      var f = FACTIONS[sa.faction]; if (!f || !sa.allied) return null;
      if (sa.faction === 'foundation') {
        return { label: '取得宝石（基金会）', cost: 1, can: function (s, iv) {
          var j = jewel(s); if (!j || j.location !== iv.location) return '宝石不在此地点';
          if (bloodless(s)) return '无血之人仍在场';
          return null;
        }, use: function (s, iv) {
          var j = jewel(s); j.controller = iv.id; j.location = iv.location; j.damage = (Number(j.damage) || 0) + 1;
          return { text: '取得萨尔纳特宝石并放置1伤害。' };
        } };
      }
      if (sa.faction === 'miskatonic') {
        return { label: '说服德克兰（放置线索）', cost: 1, can: function (s, iv) {
          var d = declan(s); var j = jewel(s);
          if (!d || !j || j.attachedTo !== d.key) return '德克兰不在此处或宝石不在他身上';
          if (d.location !== iv.location) return '不在此地点';
          return null;
        }, use: function (s, iv) {
          var d = declan(s), j = jewel(s);
          d.tmgClues = (Number(d.tmgClues) || 0) + Math.min(2, Number(iv.clues) || 0);
          var take = Math.min(2, Number(iv.clues) || 0); iv.clues -= take;
          if (d.tmgClues >= 3) { j.controller = iv.id; j.attachedTo = null; j.location = iv.location; s.enemies = s.enemies.filter(function (x) { return x !== d; }); s.victoryDisplay = s.victoryDisplay || []; s.victoryDisplay.push({ cardId: '71051', name: d.name }); }
          return { text: '在德克兰身上放置线索（' + (d.tmgClues || 0) + '/3）。' };
        } };
      }
      if (sa.faction === 'syndicate') {
        return { label: '查看地点下的秘密', cost: 1, can: function (s, iv) {
          var l = loc(s, iv.location); return l && l.mystery ? null : '此地点没有秘密';
        }, use: function (s, iv) {
          var l = loc(s, iv.location); if (!l || !l.mystery) return { ok: false, msg: '没有秘密' };
          var m = l.mystery; l.mystery = null; s.flags.tmgMysteries[iv.location] = null;
          if (m.type === 'jewel') { var j = jewel(s); j.location = iv.location; j.controller = null; }
          else if (m.type === 'declan') spawnDef(s, DECLAN, iv.location);
          else if (m.card) { s.encounter.deck.unshift(m.card); }
          return { text: '揭示 ' + l.name + ' 下的秘密。' };
        } };
      }
      if (sa.faction === 'silver') {
        return { label: '感知宝石（弃遭遇顶牌）', cost: 1, can: function (s, iv) {
          return groupLimit(s, 'tmgSilver', 2) ? null : '本组本轮已使用两次';
        }, use: function (s, iv) {
          var c = s.encounter.deck.shift(); if (!c) return { text: '遭遇牌堆已空。' };
          s.encounter.discard.push(c);
          return { text: '弃掉 ' + (c.name || c.key) + '；你可以再抽1张遭遇牌。' };
        } };
      }
      if (sa.faction === 'kingsport') {
        return { label: '净化宝石', cost: 1, can: function (s, iv) {
          var j = jewel(s); if (!j || j.location !== iv.location) return '宝石不在此地点';
          return null;
        }, use: function (s, iv) {
          H.runTestThen(s, 'will', 3, s.rng || Math.random, { inv: iv }, function (ok) {
            if (!ok) return; var j = jewel(s); if (j) { j.tokens = Math.max(0, (Number(j.tokens) || 0) - 1); j.controller = iv.id; }
          });
          return { text: '尝试净化宝石。' };
        } };
      }
    }
    if (sa.key === JEWEL) {
      return { label: '转移宝石标记给敌人', cost: 0, can: function (s, iv) {
        if (sa.controller !== iv.id) return '你不控制宝石';
        if (!sa.exhausted && sa.ready !== false) return null;
        return '宝石已横置';
      }, use: function (s, iv) {
        H.runTestThen(s, 'will', 1, s.rng || Math.random, { inv: iv }, function (ok) {
          if (!ok) return;
          var e = (s.enemies || []).find(function (x) { return x.location === iv.location && x.health > 0; });
          if (e) { e.doom = (Number(e.doom) || 0) + 1; sa.tokens = Math.max(0, (Number(sa.tokens) || 0) - 1); }
        });
        sa.exhausted = true; return { text: '横置宝石并尝试转移1标记。' };
      } };
    }
    if (sa.key === RIVAL_STORY && sa.rival && inv.location === (lead(st) && lead(st).location)) {
      return { label: '与对手谈判', cost: 1, can: function (s, iv) {
        var re = FACTIONS[sa.faction] && FACTIONS[sa.faction].rivalEnemy;
        var e = (s.enemies || []).find(function (x) { return x.key === re; });
        var locId = e ? e.location : iv.location;
        if (!e || e.location !== iv.location) return '对手不在你所在地点';
        return null;
      }, use: function (s, iv) {
        H.runTestThen(s, FACTIONS[sa.faction].stat === 'combat' ? 'combat' : 'will', 3, s.rng || Math.random, { inv: iv }, function (ok) {
          if (ok) { s.pendingChoice = { id: 'tmgRivalParley', inv: iv.id, invName: iv.name, title: '对手谈判', text: '成功：在对手故事卡上放置1线索。', options: [{ key: 'ok', label: '放置1线索' }] }; }
        });
        return { text: '尝试与对手谈判。' };
      } };
    }
    if (sa.guest) {
      if (sa.spellbound) return null;
      if (!sa.controller || sa.controller !== inv.id) return { label: '谈判 ' + sa.name, cost: 1, can: function (s, iv) {
        return sa.location === iv.location ? null : '不在此地点';
      }, use: function (s, iv) {
        s.flags.tmgParleyGuest = sa.key;
        s.pendingChoice = { id: 'tmgGuestIcon', inv: iv.id, invName: iv.name, title: '谈判 · ' + sa.name, text: '选择谈判检定图标。', options: (sa.icons || ['will']).map(function (k) { return { key: k, label: ICON_LABEL[k] + '(3)' }; }) };
        return { text: '选择谈判图标。' };
      } };
      var act = guestActiveAbility(st, sa, inv);
      if (act) return act;
      return { label: '转移 ' + sa.name, cost: 1, can: function (s, iv) {
        if (sa.controller !== iv.id) return '你不控制该宾客';
        return living(s).some(function (p) { return p.id !== iv.id && p.location === iv.location; }) ? null : '没有其他调查员';
      }, use: function (s, iv) {
        s.flags.tmgTransferGuest = sa.key;
        s.pendingChoice = { id: 'tmgTransfer', inv: iv.id, invName: iv.name, title: '转移控制权', text: '选择目标调查员。', options: living(s).filter(function (p) { return p.id !== iv.id && p.location === iv.location; }).map(function (p) { return { key: p.id, label: p.name }; }) };
        return { text: '选择转移对象。' };
      } };
    }
    return null;
  };

  sc.canAdvanceAct = function (st, cur) {
    if (st.act.stage === 1) {
      if (st.flags.tmgAct1Paid) return null;
      if (!st.agenda || st.agenda.stage < 2) return '密谋还需推进到2a/3a';
      if (!living(st).every(function (p) { return controlledGuests(st, p).length > 0; })) return '仍有调查员未控制宾客';
      if (totalClues(st) < 3) return '线索不足3';
    }
    return null;
  };

  function canFactionAdvance(st, pay) {
    var f = st.flags.tmgFaction, j = jewel(st);
    if (!j || j.controller == null) return false;
    var cost = f === 'foundation' ? 2 : f === 'miskatonic' ? 0 : f === 'syndicate' ? 4 : f === 'silver' ? 5 : 3;
    if (f === 'kingsport' && (Number(j.tokens) || 0) > 0) return false;
    if (f === 'syndicate') {
      var ctrl = living(st).find(function (p) { return j.controller === p.id; });
      if (!ctrl || ctrl.location !== L.lobby) return false;
    }
    if (pay) {
      if (!spendClues(st, cost)) return false;
    } else if (totalClues(st) < cost) return false;
    return true;
  }

  function act2Prompt(st) {
    if (st.act.stage !== 2 || st.pendingChoice || !canFactionAdvance(st, false)) return;
    var l = lead(st);
    st.pendingChoice = { id: 'tmgAct2Advance', inv: l.id, invName: l.name, title: '阵营目标完成', text: '是否作为群体花费线索推进第2幕？', options: [{ key: 'yes', label: '推进' }, { key: 'no', label: '暂不推进' }] };
  }

  sc.hooks.actAdvanced = function (st, ctx) {
    if (!ctx) return;
    if (ctx.from === 1 && !st.flags.tmgAct1Done) {
      st.flags.tmgAct1Done = true;
      // 随机一张二层地点放在大厅正上方并连接大厅，另两张向右排开。
      var order = SECOND.slice(); shuffle(order, st.rng || Math.random);
      order.forEach(function (id) {
        var l = loc(st, id); l.inPlay = true; l.revealed = true; l.clues = (Number(l.clues0) || 0);
      });
      link(L.lobby, order[0]); link(order[0], order[1]); link(order[1], order[2]);
      // 阵营故事与对手故事进场。
      var story = (st.storyAssets || []).find(function (a) { return a.key === STORY; });
      var rival = (st.storyAssets || []).find(function (a) { return a.key === RIVAL_STORY; });
      if (story) { story.allied = true; story.global = true; }
      if (rival) rival.global = true;
      var f = FACTIONS[st.flags.tmgFaction], r = FACTIONS[st.flags.tmgRival];
      if (f.key === 'foundation') {
        var b = bloodless(st); var j = attachJewelTo(st, b, L.lantern);
        if (!b) j.location = L.lantern;
        spawnDef(st, DECLAN, L.lantern);
      } else if (f.key === 'miskatonic') {
        var d = spawnDef(st, DECLAN, order[2]); if (d) attachJewelTo(st, d, order[2]);
      } else if (f.key === 'syndicate') {
        var top = st.encounter.deck.shift();
        var m = (st.rng || Math.random)();
        [top, { type: 'jewel' }, { type: 'declan' }].forEach(function (x, i) {
          var l = st.locations[order[i]];
          l.mystery = x && x.code ? { type: 'card', card: x } : x;
          if (x && x.type === 'jewel') { attachJewelTo(st, null, order[i]); }
        });
      } else if (f.key === 'silver') {
        st.encounter.deck = (st.encounter.deck || []).concat(st.encounter.discard || []); st.encounter.discard = []; shuffle(st.encounter.deck, st.rng || Math.random);
        var bottom = st.encounter.deck.splice(0, 7).concat([{ type: 'jewel' }, { type: 'declan' }]); shuffle(bottom, st.rng || Math.random); st.encounter.deck = st.encounter.deck.concat(bottom);
        attachJewelTo(st, null, null);
      } else {
        var dd = spawnDef(st, DECLAN, L.lantern); if (dd) attachJewelTo(st, dd, L.lantern);
        var jj = jewel(st); if (jj) { jj.damage = 1; jj.doom = 1; }
        drawGuest(st, L.lobby);
      }
      if (r && r.rivalEnemy) {
        var e = spawnDef(st, r.rivalEnemy, lead(st).location);
        if (e) removeRivalFromDeck(st, r.rivalEnemy);
      }
      // 第2幕目标完成时在轮末询问。
      st.pendingChoice = null;
      log(st, '幕间：法贝尔宝石。二层进入游戏，阵营故事与对手故事进场。');
    }
    if (ctx.from === 2) {
      st.flags.tmgAct2Done = true;
      st.flags.tmgScore = score(st);
      st.victoryDisplay = st.victoryDisplay || [];
      st.victoryXp = (Number(st.victoryXp) || 0) + (st.victoryDisplay.length ? 0 : 0);
      finish(st, true);
    }
  };

  function finish(st, win) {
    if (win) {
      var bonus = score(st) >= 50 ? 5 : score(st) >= 40 ? 4 : score(st) >= 30 ? 3 : score(st) >= 20 ? 2 : score(st) >= 10 ? 1 : 0;
      st.pendingResolution = { choices: ['R1'], title: 'R1 · 晚会结束', text: '你们带着萨尔纳特宝石走进冷夜。终局得分 ' + score(st) + '，额外经验 ' + bonus + '。' };
      st.phase = 'ended';
    } else {
      st.pendingResolution = { choices: ['R7'], title: 'R7 · 晚会覆灭', text: '你们在雪地中醒来，宅邸已死寂。' };
      st.phase = 'ended';
    }
  }

  function score(st) {
    var pts = 0;
    Object.keys(st.locations || {}).forEach(function (id) { var l = st.locations[id]; if (l && l.inPlay && l.revealed && (Number(l.clues) || 0) === 0) pts++; });
    pts += guests(st).filter(function (g) { return g.controller != null && !g.spellbound; }).length;
    if (!guests(st).some(function (g) { return g.spellbound; })) pts += 4;
    if (st.agenda && (st.agenda.stage === 1 || st.agenda.stage === 2)) pts += 5;
    var vd = st.victoryDisplay || [];
    if (vd.some(function (x) { return x.cardId === '71045'; })) pts += 4;
    if (vd.some(function (x) { return x.cardId === '71046'; })) pts += 3;
    if (vd.some(function (x) { return x.cardId === '71051'; })) pts += 3;
    if (vd.some(function (x) { return (st.storyAssets || []).some(function (a) { return a.key === RIVAL_STORY && a.cardId === x.cardId; }) || false; })) pts += 4;
    var alive = living(st);
    if (alive.length === (st.players || []).length) {
      var dmg = alive.reduce(function (n, p) { return n + (Number(p.damage) || 0); }, 0);
      var hor = alive.reduce(function (n, p) { return n + (Number(p.horror) || 0); }, 0);
      if (dmg <= 2) pts += 3;
      if (hor <= 2) pts += 3;
    }
    var f = st.flags.tmgFaction;
    if (f === 'foundation') {
      var enemies = (st.enemies || []).filter(function (e) { return e.health > 0 && !e.weakness; });
      if (!enemies.length) pts += 4; else if (enemies.length === 1) pts += 2;
    } else if (f === 'miskatonic') {
      var hand = living(st).reduce(function (n, p) { return n + (p.hand || []).length; }, 0);
      pts += Math.min(4, Math.floor(hand / 2));
    } else if (f === 'syndicate') {
      var res = living(st).reduce(function (n, p) { return n + (Number(p.resources) || 0); }, 0);
      pts += Math.min(4, Math.floor(res / 3));
    } else if (f === 'silver') {
      var tre = (st.encounter && st.encounter.discard || []).filter(function (c) { return c.type === 'treachery' && !(c.victory > 0); }).length;
      pts += Math.min(4, tre);
    } else if (f === 'kingsport') {
      pts += Math.max(0, 4 - guestDeck(st).length);
    }
    return pts;
  }
  sc.score = score;

  sc.hooks.agendaAdvanced = function (st, ctx) {
    if (!ctx) return;
    if (ctx.stage === 2) {
      (st.enemies || []).filter(function (e) { return false; });
      // 议程1b：所有怪物、两张恶毒伏击、遭遇弃牌洗回。
      var adds = [];
      ['71047', '71048', '71049'].forEach(function (k) { adds.push({ key: k, code: k, name: (E.ENEMIES[k] || {}).name, type: 'enemy', enemy: k }); });
      adds.push({ key: 'oa_t_71050', code: '71050', name: '恶毒伏击', type: 'treachery', effect: 'tmgAmbush' });
      adds.push({ key: 'oa_t_71050b', code: '71050', name: '恶毒伏击', type: 'treachery', effect: 'tmgAmbush' });
      st.encounter.deck = (st.encounter.deck || []).concat(st.encounter.discard || [], adds);
      st.encounter.discard = []; shuffle(st.encounter.deck, st.rng || Math.random);
      log(st, '怪物与伏击洗入遭遇牌堆。');
    }
    if (ctx.stage === 3) {
      var b = bloodless(st);
      if (b) { st.enemies = st.enemies.filter(function (e) { return e !== b; }); var u = spawnDef(st, P('e_71045b'), b.location); if (u) u.tmgUnleashed = true; log(st, '无血之人翻面为释放形态。'); }
      else living(st).forEach(function (p) { p.horror = Math.max(0, (Number(p.horror) || 0) - 1); });
    }
    if (ctx.terminal) finish(st, false);
  };

  sc.hooks.playerTurnEnd = function (st, payload) {
    var inv = payload && payload.inv;
    if (!inv || !(inv.threats || []).some(function (t) { return t.cardId === '71062'; })) return;
    H.runTestQueue(st, 'will', 3, st.rng || Math.random, { inv: inv }, function (ok) {
      if (!ok) H.takeHorror(st, inv, 1);
    });
  };

  sc.hooks.roundEnd = function (st) {
    resetRoundLimits(st);
    living(st).forEach(function (p) { p.flags = p.flags || {}; p.flags.tmgNextBonus = 0; p.threats = (p.threats || []).filter(function (t) { return !t.tmgUnlucky; }); });
    act2Prompt(st);
  };

  sc.hooks.storyAssetLeftPlay = function (st, payload) {
    var a = payload && payload.asset;
    if (!a || !a.guest) return;
    if (['71016', '71022', '71034', '71040'].indexOf(a.code) >= 0) {
      st.storyAssets = (st.storyAssets || []).filter(function (x) { return x !== a; });
      st.gameRemoved = st.gameRemoved || []; st.gameRemoved.push({ cardId: a.cardId, name: a.name });
      log(st, a.name + ' 离开游戏。');
      return;
    }
    if (!a.spellbound) spellboundGuest(st, a);
  };

  sc.hooks.clueGained = function (st, payload) {
    var inv = payload && payload.inv; if (!inv) return;
    var gained = Math.max(1, Number(payload && payload.amount) || 1);
    controlledGuests(st, inv).forEach(function (g) {
      if (g.code === '71022' && !g.exhausted) {
        H.drawCards(st, inv, Math.min(3, gained));
        g.exhausted = true; g.ready = false;
      }
      if (g.code === '71024' && !g.exhausted && payload.location && Number(payload.location.clues) <= 0) {
        lucasSearch(st, inv); g.exhausted = true; g.ready = false;
      }
    });
  };
  sc.hooks.resourceGained = function (st, payload) {
    var inv = payload && payload.inv;
    if (!inv || Number(payload.amount) <= 0) return;
    var g = controlledGuests(st, inv).find(function (x) { return x.code === '71028' && !x.exhausted; });
    if (!g) return;
    g.exhausted = true; g.ready = false;
    H.drawCards(st, inv, 1);
    inv.resources = (Number(inv.resources) || 0) + 1;
    log(st, '约翰尼·瓦隆：获得资源后抽1张牌并再获得1资源。');
  };
  sc.hooks.assetActionUsed = function (st, payload) {
    var inv = payload && payload.inv, card = payload && payload.card;
    if (!inv || !card) return;
    var kind = String(card.traits || '') + ' ' + String(card.subtype || '') + ' ' + String(card.type || '');
    if (!/盟友|Ally|武器|Weapon/i.test(kind)) return;
    var g = controlledGuests(st, inv).find(function (x) { return x.code === '71018' && !x.exhausted; });
    if (!g || st.pendingChoice) return;
    var es = (st.enemies || []).filter(function (e) { return e.health > 0 && e.location === inv.location; });
    if (!es.length) return;
    st.pendingChoice = {
      id: 'tmgCallahanTarget', inv: inv.id, invName: inv.name, title: '特别探员卡拉汉',
      text: '是否横置卡拉汉，对所在地点一个敌人造成1伤害？',
      options: [{ key: 'skip', label: '不结算' }].concat(es.map(function (e) { return { key: e.id, label: e.name }; }))
    };
  };
  sc.hooks.testFinished = function (st, payload) {
    var inv = (st.players || []).find(function (p) { return String(p.id) === String(payload && payload.inv); });
    if (!inv || !payload || !payload.success || Number(payload.successBy) < 2) return;
    var g = controlledGuests(st, inv).find(function (x) { return x.code === '71029'; });
    var l = loc(st, inv.location);
    if (!g || !l || !(Number(l.antiquity) > 0)) return;
    l.antiquity -= 1;
    inv.resources = (Number(inv.resources) || 0) + 2;
    log(st, '米兰达·基珀：检定成功2点以上，移除1个古董并获得2资源。');
  };
  sc.hooks.cardDrawn = function (st, payload) {
    var inv = payload && payload.inv; if (!inv || st.pendingChoice || st.testFlow) return;
    controlledGuests(st, inv).forEach(function (g) {
      if (g.code !== '71025' || g.exhausted) return;
      var l = loc(st, inv.location); if (!l || !l.links || !l.links.length) return;
      st.flags.tmgLizGuest = g.key;
      st.pendingChoice = { id: 'tmgLizMove', inv: inv.id, invName: inv.name, title: '伊丽莎白·康拉德', text: '选择一名位于此地的调查员移动到连接地点。', options: [{ key: 'skip', label: '不移动' }].concat(l.links.reduce(function (acc, id) {
        living(st).filter(function (p) { return p.location === inv.location; }).forEach(function (p) {
          acc.push({ key: p.id + '|' + id, label: p.name + ' → ' + ((loc(st, id) || {}).name || id) });
        });
        return acc;
      }, [])) };
    });
  };
  sc.hooks.encounterCanceled = function (st, payload) {
    var inv = payload && payload.inv, card = payload && payload.card;
    if (!inv || !card) return;
    var carl = controlledGuests(st, inv).find(function (g) { return g.code === '71034' && !g.exhausted; });
    if (!carl) return;
    st.victoryDisplay = st.victoryDisplay || [];
    st.victoryDisplay.push({ cardId: card.code, name: card.name });
    carl.exhausted = true; carl.ready = false;
    H.drawCards(st, inv, 1);
    log(st, '卡尔·桑福德：把 ' + (card.name || '遭遇牌') + ' 放入胜利区并抽1张牌。');
  };
  sc.testTokenOptions = function (st, flow, inv) {
    var g = controlledGuests(st, inv).find(function (x) { return x.code === '71042' && !x.exhausted; });
    if (!g || !(inv.deck || []).length) return [];
    return [{ key: 'scn:tmgThomas', label: '托马斯：弃牌库顶牌并投入' }];
  };
  sc.testTokenChoice = function (st, flow, inv, choice) {
    if (choice !== 'scn:tmgThomas') return;
    var g = controlledGuests(st, inv).find(function (x) { return x.code === '71042' && !x.exhausted; });
    if (!g || !(inv.deck || []).length) return;
    var id = inv.deck.shift(), def = E.CARDS[id];
    g.exhausted = true; g.ready = false;
    inv.discard = inv.discard || []; inv.discard.push(id);
    var value = def ? (def.icons && typeof def.icons[flow.statKey] === 'number' ? def.icons[flow.statKey]
      : (def.commit && typeof def.commit[flow.statKey] === 'number' ? def.commit[flow.statKey] : (def.type === 'event' ? 1 : 0))) : 0;
    if (value > 0) {
      flow.committedEntries.push({ id: id, name: (def && def.name) || id, value: value });
      flow.commitBonus += value;
      log(st, '托马斯·奥尔尼：弃牌库顶并投入《' + ((def && def.name) || id) + '》（+' + value + '）。');
    } else {
      log(st, '托马斯·奥尔尼：弃掉牌库顶《' + ((def && def.name) || id) + '》，无法投入。');
    }
  };
  sc.hooks.enemyAttacked = function (st, payload) {
    var e = payload && payload.enemy, target = payload && payload.target;
    if (!e || !target || e.elite) return;
    var g = controlledGuests(st, target).find(function (x) { return x.code === '71019' && !x.exhausted; });
    if (!g || st.pendingChoice) return;
    st.pendingChoice = { id: 'tmgHoracio', inv: target.id, invName: target.name, title: '奥拉西奥·马丁内斯', text: '是否横置奥拉西奥，横置攻击者并令其本轮不能重整？', options: [{ key: 'yes', label: '横置 ' + e.name }, { key: 'skip', label: '不横置' }], data: { enemyId: e.id } };
  };
  sc.afterCommit = function (st, inv, flow, entries) {
    if (!entries || !entries.length) return;
    controlledGuests(st, inv).forEach(function (g) {
      if (g.exhausted) return;
      if (g.code === '71043') { flow.commitBonus += 1; g.exhausted = true; g.ready = false; log(st, '克莱尔·威尔逊：本次检定 +1。'); }
      if (g.code === '71040' && Number(inv.resources) > 0) {
        inv.resources -= 1; g.exhausted = true; g.ready = false;
        drawGuest(st, L.lobby);
      }
    });
  };
  sc.hooks.enemyDefeated = function (st, payload) {
    var e = payload && payload.enemy; if (!e) return;
    if (e.key === BLOODLESS) {
      // 翻面而不是离场：简化处理为进入胜利区并生成释放形态。
      st.victoryDisplay = st.victoryDisplay || []; st.victoryDisplay.push({ cardId: '71045', name: '无血之人' });
      st.enemies = (st.enemies || []).filter(function (x) { return x !== e; });
      spawnDef(st, P('e_71045b'), e.location);
      var p = lanternAsset(st); if (p) p.attachedTo = null;
    }
    var novaInv = st.inv && pget(st, st.inv.id);
    if (novaInv && controlledGuests(st, novaInv).some(function (g) { return g.code === '71031'; })
      && Number(st.flags.tmgNovaRound) !== Number(st.round)) {
      st.flags.tmgNovaRound = Number(st.round);
      novaInv.resources = (Number(novaInv.resources) || 0) + 1;
      log(st, '诺娃·马龙：击败敌人后获得1资源。');
    }
  };
  sc.hooks.turnStart = function (st, payload) {
    var inv = payload && payload.inv; if (!inv) return;
    (st.enemies || []).forEach(function (e) {
      if (e.key && e.key.indexOf('b') > 0 && [ '71022b', '71028b', '71034b', '71040b' ].indexOf(e.key) >= 0 && e.location === inv.location) {
        if (e.key === '71022b') { if ((inv.hand || []).length) inv.hand.pop(); }
        if (e.key === '71028b') inv.resources = Math.max(0, (Number(inv.resources) || 0) - 2);
      }
    });
  };

  sc.resolutions = {
    R1: { title: 'R1 · 晚会结束', text: '你们带着萨尔纳特宝石走进冷夜。' },
    R7: { title: 'R7 · 晚会覆灭', text: '你们在雪地中醒来，宅邸已死寂。' }
  };
  sc.winText = '你们从仲冬晚会中带走了萨尔纳特宝石。';
  sc.loseText = '晚会以所有人的死亡收场。';

  // 记录本次手工化覆盖的宾客/遭遇数量，供完整性测试读取。
  sc.manualCoverage = { guests: Object.keys(GUESTS).length, factions: FACTION_ORDER.length, agenda: 3, act: 2, encounters: ENC.length };
})();
