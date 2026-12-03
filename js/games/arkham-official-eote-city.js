/* 08621《古老者之城 / City of the Elder Things》官方 1:1 手工实现。
   依据 Campaign Guide 第 36–41 页与 ArkhamDB 08621–08647 卡面。
   16 张城市景观组成 4×4 地图，每张放 1 把钥匙；第一幕用两对钥匙完成两项研究，
   翻开隐秘隧道并生成星之恐怖；第二幕全员进入隧道并清空其线索，进入结局 1。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var sc = E.SCENARIOS.oa_08621;
  if (!sc) return;
  var H = E.helpers || {};
  var P = function (x) { return 'oa_08621_' + x; };
  function living(st) { return (st.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; }); }
  function loc(st, id) { return (st.locations || {})[id] || null; }
  function log(st, s) { if (H.log) H.log(st, s); }
  function byId(st, id) { return (st.players || []).filter(function (p) { return String(p.id) === String(id); })[0]; }
  function held(st, key) {
    return (st.keys || []).filter(function (k) { return k.holder && k.key === key; });
  }
  function keysAt(st, locId) {
    return (st.keys || []).filter(function (k) { return !k.holder && k.location === locId; });
  }
  function countHeld(st, inv) {
    return (st.keys || []).filter(function (k) { return k.holder === (inv && inv.id); }).length;
  }
  function spendKeys(st, key, n) {
    var pool = held(st, key).slice(0, n);
    if (pool.length < n) return false;
    pool.forEach(function (k) { k.holder = null; k.location = null; k.spent = true; });
    return true;
  }
  function takeKey(st, locId, inv) {
    var k = keysAt(st, locId)[0];
    if (!k) return false;
    k.holder = inv.id; k.location = null;
    return true;
  }
  function inRowCol(st, l, includeSelf) {
    return Object.values(st.locations).filter(function (x) {
      return x.inPlay && x.grid && (x === l ? !!includeSelf : (x.row === l.row || x.col === l.col));
    });
  }

  /* 16 张城市景观：10 个不同卡名，按官方数量复制石桥 ×3、迷宫 ×2、破败街道 ×2、埋没通路 ×2、古老者之庙 ×2。 */
  var GRID = [
    ['08631', '08632a', '08633', '08634a'],
    ['08635', '08636', '08637a', '08638'],
    ['08639a', '08640a', '08632b', '08634b'],
    ['08637b', '08639b', '08640b', '08632c']
  ];
  var CARD = {
    '08631': { cardId: '08631', name: '古代天文馆', shroud: 2, clues: 1, text: '行动：花费2个“0”钥匙，将其中一个加入混乱袋，记录拍摄天文图。' },
    '08632': { cardId: '08632', name: '石桥', shroud: 3, clues: 1, text: '行动：战斗(4)或敏捷(4)，成功发现1线索；行动：移动到另一座石桥。' },
    '08633': { cardId: '08633', name: '圆柱塔', shroud: 2, clues: 1, text: '行动：花费2个“-2”钥匙，抽2张、得2资源、移除2个冰霜，记录研究壁画。' },
    '08634': { cardId: '08634', name: '迷宫房间', shroud: 3, clues: 2, text: '本地点的技能检定中，与本地或本地调查员钥匙一致的混乱标记修正值翻倍。' },
    '08635': { cardId: '08635', name: '地图资料室', shroud: 2, clues: 1, text: '行动：花费2个“-3”钥匙，选择3个非隧道地点各发现1线索，记录查看地图。' },
    '08636': { cardId: '08636', name: '无顶堡垒', shroud: 2, clues: 1, text: '行动：花费2个“-1”钥匙，移除1毁灭或弃掉1个非精英敌人/诡计，记录发现古墓。' },
    '08637': { cardId: '08637', name: '破败街道', shroud: 4, clues: 1, text: '强制：在此检定揭示冰霜后受到1伤害。反应：发现最后线索后，在连接地点发现1线索。' },
    '08638': { cardId: '08638', name: '巨大尖顶', shroud: 3, clues: 1, text: '行动：将本行另一地点的1把钥匙移到此处（团队每场一次）。' },
    '08639': { cardId: '08639', name: '埋没通路', shroud: 5, clues: 1, text: '行动：将本地1线索移到本行或本列一个未揭示地点。' },
    '08640': { cardId: '08640', name: '古老者之庙', shroud: 4, clues: 1, text: '强制：在此检定揭示冰霜后受到1恐惧。行动：本地无线索时，交换两个有钥匙地点的全部钥匙（团队每场一次）。' }
  };
  var LOC_IDS = [];
  var gridMap = [];
  sc.locations = {};
  GRID.forEach(function (row, r) {
    row.forEach(function (id, c) {
      var key = P(id), base = CARD[id.slice(0, 5)];
      var dup = id.slice(5);
      var name = base.name + (dup ? '（' + ({ a: '甲', b: '乙', c: '丙' }[dup] || dup) + '）' : '');
      sc.locations[key] = {
        id: key, cardId: base.cardId, name: name, shroud: base.shroud, clues: base.clues,
        text: base.text, traits: '城市', x: 14 + c * 23, y: 14 + r * 22,
        row: r, col: c, grid: true, links: [], inPlay: true, revealed: false,
        clues0: base.clues
      };
      LOC_IDS.push(key); gridMap.push(key);
    });
  });
  gridMap.forEach(function (id, i) {
    var l = sc.locations[id], r = Math.floor(i / 4), c = i % 4, links = [];
    if (r > 0) links.push(gridMap[(r - 1) * 4 + c]);
    if (r < 3) links.push(gridMap[(r + 1) * 4 + c]);
    if (c > 0) links.push(gridMap[r * 4 + c - 1]);
    if (c < 3) links.push(gridMap[r * 4 + c + 1]);
    l.links = links;
  });
  var TUNNEL = P('08630');
  sc.locations[TUNNEL] = {
    id: TUNNEL, cardId: '08630', name: '隐秘隧道', shroud: 0, clues: 2, clues0: 2,
    text: '本地线索不能被发现或移走。行动：任选技能(4)，可花费骷髅钥匙 +5；成功返回1线索（花费骷髅则2）。',
    traits: '城市', x: 50, y: 50, inPlay: false, revealed: false, investigateNoClues: true,
    links: LOC_IDS.slice()
  };

  var ENEMY = {
    '08641': { key: 'oa_e_08621_08641', name: '星之恐怖', fight: 4, evade: 3, health: 3, healthBonusPerInvestigator: 3, damage: 2, horror: 2, massive: true, hunter: true, custom: 'cityTerror', text: '猎手。庞大。+3生命/人。重整时，其地点调查员不能花费或控制钥匙。' },
    '08642': { key: 'oa_e_08621_08642', name: '和蔼的古老者', fight: 1, evade: 1, health: 1, damage: 1, horror: 1, doom: 1, spawn: 'anyEmpty', parley: { custom: true }, customAction: 'cityBenign', text: '生成：任意无人地点。入场带1毁灭。被击败时在当前议程放1毁灭。行动：谈判意志(3)，成功移出游戏。' },
    '08643': { key: 'oa_e_08621_08643', name: '复苏的古老者', fight: 2, evade: 1, health: 3, damage: 1, horror: 1, hunter: true, custom: 'cityReawakened', text: '猎手。与你交战时取走1钥匙；其地点有调查员控制钥匙时重整、交战并攻击。' }
  };
  Object.keys(ENEMY).forEach(function (id) { E.ENEMIES[ENEMY[id].key] = Object.assign({ cardId: id }, ENEMY[id]); });

  var ENCOUNTERS = [
    { id: 'oa_e_08621_08641', cardId: '08641', key: 'oa_e_08621_08641', name: '星之恐怖' },
    { id: 'oa_e_08621_08642', cardId: '08642', key: 'oa_e_08621_08642', name: '和蔼的古老者' },
    { id: 'oa_e_08621_08643', cardId: '08643', key: 'oa_e_08621_08643', name: '复苏的古老者' },
    { id: 'oa_t_08621_08644', cardId: '08644', key: 'oa_t_08621_08644', name: '真相开端', effect: 'cityTruth', custom: 'cityTruth', text: '显现：意志(2)+本地与控制的钥匙数，失败受2/3恐惧。' },
    { id: 'oa_t_08621_08645', cardId: '08645', key: 'oa_t_08621_08645', name: '崩塌废墟', effect: 'cityRuins', custom: 'cityRuins', text: '显现：敏捷(3)，钥匙匹配的标记自动失败，每低1点受1伤害。' },
    { id: 'oa_t_08621_08646', cardId: '08646', key: 'oa_t_08621_08646', name: '冻伤', effect: 'cityFrostbitten', custom: 'cityFrostbitten', text: '显现：放到你的威胁区，可当作1伤害治愈；揭示冰霜时受伤或自动失败。' },
    { id: 'oa_t_08621_08647', cardId: '08647', key: 'oa_t_08621_08647', name: '附身', effect: 'cityPossessed', custom: 'cityPossessed', text: '显现：放到你的威胁区，可当作1恐惧治愈；揭示冰霜时受恐惧或自动失败。' }
  ];

  sc.fidelity = 'manual';
  sc.how = '官方卡面手工化：16 张城市景观按 4×4 行/列相邻，16 把钥匙各放一处；第一幕花费两对指定钥匙完成两项研究，翻开隐秘隧道并生成星之恐怖；第二幕全员进入隐秘隧道并清空线索，进入结局1。';
  sc.start = gridMap[0];
  sc.startLabel = '从城市外缘进入';
  sc.startStage = 1;
  sc.winOnFinalAct = false;
  sc.boss = null;
  sc.canResign = false;
  sc.winText = '你们穿过隐秘隧道，地下城市的风从更深处吹来，古老者的秘密在黑暗中等待。';
  sc.loseText = '自下而来的毁灭吞没了城市，你们没能找到通往地下城市的道路。';
  sc.encounters = ENCOUNTERS;
  sc.enemies = {};
  Object.keys(ENEMY).forEach(function (id) { sc.enemies[ENEMY[id].key] = E.ENEMIES[ENEMY[id].key]; });
  sc.act = [
    { stage: 1, cardId: '08624', label: '第一幕 · 错综复杂之城（版本一）', clues: 0, autoAdvance: false, text: '目标：花费2个旧日支配者钥匙记录“研究了古老者的历史”，并花费2个石板钥匙记录“了解了修格斯的起源”。' },
    { stage: 1, cardId: '08625', label: '第一幕 · 错综复杂之城（版本二）', clues: 0, autoAdvance: false, text: '目标：研究古老者的历史，并发现隐藏的力量。' },
    { stage: 1, cardId: '08626', label: '第一幕 · 错综复杂之城（版本三）', clues: 0, autoAdvance: false, text: '目标：了解修格斯的起源，并发现隐藏的力量。' },
    { stage: 2, cardId: '08627', label: '第二幕 · 追寻未知（版本一）', clues: 0, autoAdvance: false, text: '目标：每位未被击败的调查员都在隐秘隧道，且隐秘隧道没有线索。' },
    { stage: 2, cardId: '08628', label: '第二幕 · 追寻未知（版本二）', clues: 0, autoAdvance: false, text: '目标：每位未被击败的调查员都在隐秘隧道，且隐秘隧道没有线索。' },
    { stage: 2, cardId: '08629', label: '第二幕 · 追寻未知（版本三）', clues: 0, autoAdvance: false, text: '目标：每位未被击败的调查员都在隐秘隧道，且隐秘隧道没有线索。' }
  ];
  sc.setup = [{ op: 'log', text: '08621：4×4 城市景观、16 把钥匙与版本起始点由 scenario hooks.setup 布置。' }];
  function actStatus(st, inv) {
    if (Number(st.act.stage) === 1) {
      var need = researchNeeded(version(st));
      var done = need.filter(function (k) { return st.flags.cityResearch[k]; });
      return { ok: true, text: '研究进度 ' + done.length + '/2：' + need.map(function (k) { return researchName(k); }).join('、') };
    }
    checkActTwo(st);
    return { ok: true, text: '第二幕目标：全员进入隐秘隧道，并清空隧道线索。' };
  }
  sc.act.forEach(function (a) { a.action = { can: function () { return null; }, use: actStatus }; });
  sc.agenda = [
    { cardId: '08622', label: '议程一 · 恐惧潜伏', doom: 6, text: '[快速]花费1线索：查看同行/列一个城市景观；[快速]花费3线索：移动到同行/列任意地点。（各每轮一次）' },
    { cardId: '08623', label: '议程二 · 自下而来的毁灭', doom: 10, text: '同上。', lose: true, resolution: 2 }
  ];

  function version(st) { return Math.max(1, Math.min(3, Number(st.flags.cityVersion) || 1)); }
  function startFor(st) {
    var v = version(st);
    if (v === 1) {
      var pick = st.flags && st.flags.cityStart;
      var outer = LOC_IDS.filter(function (id) { var l = st.locations[id]; return l && l.grid && (l.row === 0 || l.row === 3 || l.col === 0 || l.col === 3); });
      if (pick && outer.indexOf(pick) >= 0) return pick;
      return gridMap[0];
    }
    return v === 2 ? gridMap[15] : gridMap[0];
  }
  function act1Card(v) { return ['08624', '08625', '08626'][v - 1]; }
  function act2Card(v) { return ['08627', '08628', '08629'][v - 1]; }
  function researchNeeded(v) {
    return v === 1 ? ['elder_thing', 'tablet'] : (v === 2 ? ['elder_thing', 'cultist'] : ['tablet', 'cultist']);
  }
  function researchName(key) {
    return key === 'elder_thing' ? '研究了古老者的历史' : (key === 'tablet' ? '了解了修格斯的起源' : '发现了隐藏的力量');
  }

  function enterActTwo(st) {
    var v = version(st);
    st.act.stage = 2; st.act.cardId = act2Card(v);
    st.act.label = '第二幕 · 追寻未知（版本' + ['一', '二', '三'][v - 1] + '）';
    var tun = loc(st, TUNNEL);
    tun.inPlay = true; tun.revealed = true; tun.clues = 2; tun.clues0 = 2;
    tun.links = LOC_IDS.slice();
    LOC_IDS.forEach(function (id) { var l = loc(st, id); if (l && l.links.indexOf(TUNNEL) < 0) l.links.push(TUNNEL); });
    if (v === 1 && H.spawnEnemy) {
      var e = H.spawnEnemy(st, ENEMY['08641'].key, TUNNEL);
      if (e) { e.exhausted = true; e.custom = 'cityTerror'; e.cardId = '08641'; log(st, '星之恐怖在隐秘隧道中横置出现。'); }
    }
    if (v === 2 && st.chaos && st.chaos.indexOf('frost') < 0) st.chaos.push('frost');
    if (v === 3) living(st).forEach(function (p) { if (H.drawEncounter) H.drawEncounter(st, p); });
    log(st, '隐秘隧道被揭示。第二幕开始：全员进入隧道并清空其线索。');
  }

  function checkActTwo(st) {
    if (!st.act || Number(st.act.stage) !== 2 || st.phase === 'ended') return;
    var tun = loc(st, TUNNEL);
    var ls = living(st);
    if (tun && tun.clues <= 0 && ls.length && ls.every(function (p) { return p.location === TUNNEL; })) {
      if (H.endGame) H.endGame(st, 'win', sc.winText);
    }
  }

  sc.hooks = sc.hooks || {};
  sc.hooks.setup = function (st) {
    st.flags = st.flags || {};
    var v = version(st);
    st.flags.cityVersion = v;
    st.flags.cityResearch = {};
    st.flags.cityPeekRound = 0;
    st.flags.cityMoveRound = 0;
    st.keys = st.keys || [];
    st.keys.length = 0;
    var pool = ['skull', 'skull', 'cultist', 'cultist', 'tablet', 'tablet', 'elder_thing', 'elder_thing', '0', '0', '-1', '-1', '-2', '-2', '-3', '-3'];
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor((st.rng || Math.random)() * (i + 1));
      var t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    LOC_IDS.forEach(function (id, idx) {
      var l = st.locations[id];
      l.inPlay = true; l.revealed = false; l.clues = Number(l.clues0) || 1;
      l.clues0 = l.clues;
      st.keys.push({ id: 'citykey' + idx, key: pool[idx], label: ({ skull: '骷髅', cultist: '邪教徒', tablet: '石板', elder_thing: '旧日支配者' }[pool[idx]] || pool[idx]), location: id, holder: null });
    });
    var tun = st.locations[TUNNEL];
    tun.inPlay = false; tun.revealed = false; tun.clues = 2; tun.clues0 = 2;
    Object.values(st.locations).forEach(function (l) { if (l.grid) l.links = l.links.filter(function (x) { return !!st.locations[x]; }); });
    st.start = startFor(st);
    st.locations[st.start].revealed = true;
    st.act.stage = 1; st.act.cardId = act1Card(v);
    st.act.label = '第一幕 · 错综复杂之城（版本' + ['一', '二', '三'][v - 1] + '）';
    st.agenda.cardId = '08622'; st.agenda.max = 6; st.agenda.label = '议程一 · 恐惧潜伏';
    living(st).forEach(function (p) { p.location = st.start; });
    if (st.chaos && st.chaos.indexOf('frost') < 0) st.chaos.push('frost');
    log(st, '城市景观 4×4 展开，16 把钥匙各放一处。队伍选择版本' + ['一', '二', '三'][v - 1] + '。');
  };

  sc.hooks.enterLocation = function (st, ctx) {
    var target = ctx && (ctx.to && (ctx.to.id || ctx.to) || ctx.location);
    var id = typeof target === 'string' ? target : (target && target.id);
    if (id === TUNNEL) checkActTwo(st);
  };

  sc.hooks.enemyDefeated = function (st, payload) {
    var e = payload && payload.enemy;
    if (!e) return;
    if (e.cardId === '08642' && !e.cityDoomAdded && H.addDoom) {
      e.cityDoomAdded = true; H.addDoom(st, 1);
      log(st, '和蔼的古老者被击败：当前议程放置 1 毁灭。');
    }
    if (e.cardId === '08643' && e.stolenKeys && e.stolenKeys.length) {
      e.stolenKeys.forEach(function (k) { k.holder = null; k.location = e.location; });
      log(st, '复苏的古老者被击败：它夺走的钥匙掉落在' + (st.locations[e.location] ? st.locations[e.location].name : e.location) + '。');
    }
  };
  sc.hooks.enemySpawned = function (st, payload) {
    var e = payload && payload.enemy;
    if (e && e.cardId === '08642' && !e.citySpawnDoom) {
      e.citySpawnDoom = true;
      if (H.addDoom) H.addDoom(st, 1);
      log(st, '和蔼的古老者入场：当前议程放置 1 毁灭。');
    }
  };
  sc.hooks.enemyEngaged = function (st, payload) {
    var e = payload && payload.enemy, inv = payload && payload.inv;
    if (!e || !inv || e.cardId !== '08643') return;
    var k = (st.keys || []).filter(function (x) { return x.holder === inv.id; })[0];
    if (!k) return;
    k.holder = null; k.location = e.location;
    e.stolenKeys = e.stolenKeys || []; e.stolenKeys.push(k);
    log(st, inv.name + '与复苏的古老者交战时，它夺走了 1 把钥匙。');
  };

  sc.parleyFor = function (st, inv, e) {
    if (!e || e.cardId !== '08642') return null;
    return H.runTestThen(st, 'will', 3, Math.random, { inv: inv }, function (ok) {
      if (ok) {
        st.enemies = st.enemies.filter(function (x) { return x !== e; });
        log(st, inv.name + '与和蔼的古老者谈判成功，它从游戏中移除。');
      } else if (H.takeHorror) H.takeHorror(st, inv, 1, { direct: true });
      return { ok: true };
    });
  };

  sc.tokenRules = {
    skull: function (st, inv) { return -countHeld(st, inv) - ((st.difficulty === 'hard' || st.difficulty === 'expert') ? 2 : 0); },
    cultist: -2,
    tablet: function (st) { return (st.difficulty === 'hard' || st.difficulty === 'expert') ? -4 : -3; },
    elder_thing: function (st) { return (st.difficulty === 'hard' || st.difficulty === 'expert') ? -5 : -4; },
    frost: -2
  };
  sc.tokenModifier = function (st, token, inv) {
    var here = inv && st.locations[inv.location];
    if (here && here.cardId === '08634' && ['-1', '-2', '-3'].indexOf(token) >= 0) {
      var match = keysAt(st, here.id).some(function (k) { return k.key === token; })
        || (st.keys || []).some(function (k) { return k.holder === (inv && inv.id) && k.key === token; });
      if (match) return Number(token) || 0;
    }
    return 0;
  };

  sc.hooks.testResolved = function (st, ctx) {
    if (!ctx) return;
    var inv = ctx.inv || st.inv, l = inv && st.locations[inv.location];
    if (ctx.token === 'frost' && l) {
      if (l.cardId === '08637' && H.takeDamage) { H.takeDamage(st, inv, 1, { direct: true }); log(st, '破败街道：冰霜造成 1 点伤害。'); }
      if (l.cardId === '08640' && H.takeHorror) { H.takeHorror(st, inv, 1, { direct: true }); log(st, '古老者之庙：冰霜造成 1 点恐惧。'); }
    }
    if (ctx.success) return;
    if (ctx.token === 'cultist' && inv) {
      var k = (st.keys || []).filter(function (x) { return x.holder === inv.id; })[0];
      if (k) { k.holder = null; k.location = inv.location; log(st, '邪教徒：将 1 把钥匙放到你所在地点。'); }
    }
    if (ctx.token === 'elder_thing' && inv) {
      var es = (st.enemies || []).filter(function (e) { return e.health > 0; });
      if (es.length) {
        es.sort(function (a, b) { return Math.abs((st.locations[a.location] && st.locations[a.location].x) || 0) - Math.abs((st.locations[b.location] && st.locations[b.location].x) || 0); });
        var e = es[0]; e.location = inv.location;
        if (H.enemyAttackNow) H.enemyAttackNow(st, e, inv);
        log(st, '旧日支配者：最近的敌人向你移动并攻击。');
      }
    }
  };

  sc.hooks.investigate = function (st, ctx) {
    if (!ctx || !ctx.success || !ctx.location) return;
    var l = ctx.location, inv = ctx.inv || st.inv;
    if (l.cardId === '08637' && l.clues === 0) {
      var to = (l.links || []).map(function (x) { return loc(st, x); }).filter(function (x) { return x && x.inPlay && x.clues > 0; })[0];
      if (to && H.gainClues) { to.clues -= 1; H.gainClues(st, inv, 1, to); log(st, '破败街道：在连接地点额外发现 1 线索。'); }
    }
  };

  sc.locationAbilitiesFor = function (st, l, inv) {
    var out = [];
    if (!l || !inv) return out;
    var hard = st.difficulty === 'hard' || st.difficulty === 'expert';
    // 取走本地钥匙：地点无线索时的快速能力。
    if (l.grid && l.clues <= 0 && keysAt(st, l.id).length) {
      out.push({
        label: '快速：取走' + l.name + '的钥匙（本地无线索）', cost: 0,
        can: function () {
          var terror = (st.enemies || []).filter(function (e) { return e.cardId === '08641' && e.location === l.id && !e.exhausted && e.health > 0; })[0];
          return terror ? '星之恐怖重整时不能取钥匙' : null;
        },
        use: function (state, who) { takeKey(state, l.id, who); return { ok: true, text: '取得钥匙' }; }
      });
    }
    // 议程快速：查看同行/列；移动同行/列。
    if (l.grid) {
      out.push({
        label: '快速：花费1线索，查看同行/列一个城市景观（每轮一次）', cost: 0,
        can: function () {
          if (st.flags.cityPeekRound === st.round) return '本轮已经查看';
          return (Number(inv.clues) || 0) >= 1 ? null : '线索不足 1';
        },
        use: function (state, who) {
          if ((Number(who.clues) || 0) < 1) return { ok: false, text: '线索不足' };
          who.clues -= 1; state.flags.cityPeekRound = state.round;
          var target = inRowCol(state, l, false).filter(function (x) { return !x.revealed; })[0]
            || inRowCol(state, l, false)[0];
          if (target) {
            state.flags.cityPeek = { id: target.id, name: target.name, shroud: target.shroud, clues: target.clues };
            log(state, '你查看了' + target.name + '的已揭示面（不改变其揭示状态）。');
          }
          return { ok: true, text: '查看了城市景观' };
        }
      });
      out.push({
        label: '快速：花费3线索，移动到同行/列任意地点（每轮一次）', cost: 0,
        can: function () {
          if (st.flags.cityMoveRound === st.round) return '本轮已经移动';
          return (Number(inv.clues) || 0) >= 3 ? null : '线索不足 3';
        },
        use: function (state, who) {
          if ((Number(who.clues) || 0) < 3) return { ok: false, text: '线索不足' };
          var options = inRowCol(state, l, false).map(function (x) { return { key: 'loc:' + x.id, label: x.name, detail: '移动到该地点' }; });
          if (!options.length) return { ok: false, text: '没有可移动的地点' };
          who.clues -= 3;
          state.pendingChoice = { id: 'cityMove', inv: who.id, invName: who.name, q: '选择同行或同列的目的地。', options: options, data: {} };
          return { ok: true, text: '选择目的地' };
        }
      });
    }
    // 第一幕研究：任意地点可使用。
    if (Number(st.act.stage) === 1) {
      researchNeeded(version(st)).forEach(function (key) {
        if (st.flags.cityResearch[key]) return;
        out.push({
          label: '行动：花费2个' + ({ elder_thing: '旧日支配者', tablet: '石板', cultist: '邪教徒' }[key]) + '钥匙，' + researchName(key), cost: 1,
          can: function () { return held(st, key).length >= 2 ? null : '需要2把' + key + '钥匙'; },
          use: function (state) {
            if (!spendKeys(state, key, 2)) return { ok: false, text: '钥匙不足' };
            state.flags.cityResearch[key] = true;
            log(state, '研究完成：' + researchName(key) + '。');
            var need = researchNeeded(version(state));
            if (need.every(function (x) { return state.flags.cityResearch[x]; })) enterActTwo(state);
            return { ok: true, text: researchName(key) };
          }
        });
      });
    }
    // 第二幕特殊行动。
    if (Number(st.act.stage) === 2 && version(st) === 1) {
      out.push({
        label: '行动：花费2个邪教徒钥匙，每位调查员治愈1伤害/1恐惧/1创伤', cost: 1,
        can: function () { return held(st, 'cultist').length >= 2 ? null : '需要2把邪教徒钥匙'; },
        use: function (state) {
          if (!spendKeys(state, 'cultist', 2)) return { ok: false, text: '钥匙不足' };
          living(state).forEach(function (p) { p.damage = Math.max(0, (Number(p.damage) || 0) - 1); p.horror = Math.max(0, (Number(p.horror) || 0) - 1); });
          log(state, '第二幕：全队各治愈 1 伤害、1 恐惧与 1 创伤。');
          return { ok: true, text: '治愈' };
        }
      });
    }
    // 地点卡面能力。
    if (l.cardId === '08630') {
      out.push({
        label: '行动：隐秘隧道·意志(4)，成功返回1线索（骷髅钥匙+5则2）', cost: 1,
        can: function () { return l.clues > 0 ? null : '隧道已清空'; },
        use: function (state, who) { return tunnelAction(state, who, 'will'); }
      });
      out.push({
        label: '行动：隐秘隧道·智力(4)，成功返回1线索（骷髅钥匙+5则2）', cost: 1,
        can: function () { return l.clues > 0 ? null : '隧道已清空'; },
        use: function (state, who) { return tunnelAction(state, who, 'int'); }
      });
      out.push({
        label: '行动：隐秘隧道·敏捷(4)，成功返回1线索（骷髅钥匙+5则2）', cost: 1,
        can: function () { return l.clues > 0 ? null : '隧道已清空'; },
        use: function (state, who) { return tunnelAction(state, who, 'agi'); }
      });
      out.push({
        label: '行动：隐秘隧道·战斗(4)，成功返回1线索（骷髅钥匙+5则2）', cost: 1,
        can: function () { return l.clues > 0 ? null : '隧道已清空'; },
        use: function (state, who) { return tunnelAction(state, who, 'combat'); }
      });
      return out;
    }
    if (l.cardId === '08632') {
      out.push({
        label: '行动：石桥·战斗(4)，成功发现1线索', cost: 1,
        can: function () { return l.clues > 0 ? null : '这里没有线索'; },
        use: function (state, who) {
          return H.runTestThen(state, 'combat', 4, Math.random, { inv: who }, function (ok) {
            if (ok && l.clues > 0) { l.clues -= 1; if (H.gainClues) H.gainClues(state, who, 1, l); }
            return { ok: true };
          });
        }
      });
      out.push({
        label: '行动：石桥·敏捷(4)，成功发现1线索', cost: 1,
        can: function () { return l.clues > 0 ? null : '这里没有线索'; },
        use: function (state, who) {
          return H.runTestThen(state, 'agi', 4, Math.random, { inv: who }, function (ok) {
            if (ok && l.clues > 0) { l.clues -= 1; if (H.gainClues) H.gainClues(state, who, 1, l); }
            return { ok: true };
          });
        }
      });
      var bridges = Object.values(st.locations).filter(function (x) { return x.cardId === '08632' && x.inPlay && x.id !== l.id; });
      if (bridges.length) {
        out.push({
          label: '行动：移动到另一座石桥', cost: 1,
          use: function (state, who) {
            state.pendingChoice = { id: 'cityBridge', inv: who.id, q: '选择另一座石桥。', options: bridges.map(function (x) { return { key: 'loc:' + x.id, label: x.name, detail: '移动' }; }), data: {} };
            return { ok: true, text: '选择石桥' };
          }
        });
      }
    }
    if (l.cardId === '08631') {
      out.push({
        label: '古代天文馆：行动：花费2个“0”钥匙，将其中一个加入混乱袋并记录天文图', cost: 1,
        can: function () { return held(st, '0').length >= 2 ? null : '需要2把“0”钥匙'; },
        use: function (state) {
          if (!spendKeys(state, '0', 2)) return { ok: false, text: '钥匙不足' };
          state.chaos.push('0'); state.flags.cityPhotos = true;
          log(state, '古代天文馆：一张天文图被拍下，“0”钥匙加入混乱袋。');
          return { ok: true, text: '拍摄天文图' };
        }
      });
    }
    if (l.cardId === '08633') {
      out.push({
        label: '圆柱塔：行动：花费2个“-2”钥匙，抽2得2移除2冰霜并记录壁画', cost: 1,
        can: function () { return held(st, '-2').length >= 2 ? null : '需要2把“-2”钥匙'; },
        use: function (state, who) {
          if (!spendKeys(state, '-2', 2)) return { ok: false, text: '钥匙不足' };
          if (H.drawCards) H.drawCards(state, who, 2);
          who.resources = (Number(who.resources) || 0) + 2;
          state.chaos = state.chaos.filter(function (t, i) { return !(t === 'frost' && i < 2); });
          state.flags.cityCarvings = true;
          log(state, '圆柱塔：抽取2张、获得2资源、移除2个冰霜，记录壁画雕刻。');
          return { ok: true, text: '研究壁画' };
        }
      });
    }
    if (l.cardId === '08635') {
      out.push({
        label: '地图资料室：行动：花费2个“-3”钥匙，3个地点各发现1线索并记录地图', cost: 1,
        can: function () { return held(st, '-3').length >= 2 ? null : '需要2把“-3”钥匙'; },
        use: function (state, who) {
          if (!spendKeys(state, '-3', 2)) return { ok: false, text: '钥匙不足' };
          var targets = Object.values(state.locations).filter(function (x) { return x.inPlay && x.cardId !== '08630' && x.clues > 0; }).slice(0, 3);
          targets.forEach(function (x) { x.revealed = true; x.clues -= 1; if (H.gainClues) H.gainClues(state, who, 1, x); });
          state.flags.cityMaps = true;
          log(state, '地图资料室：选择 ' + targets.length + ' 个地点各发现 1 线索。');
          return { ok: true, text: '查看地图' };
        }
      });
    }
    if (l.cardId === '08636') {
      out.push({
        label: '无顶堡垒：行动：花费2个“-1”钥匙，移除1毁灭或弃掉1非精英敌人/诡计', cost: 1,
        can: function () { return held(st, '-1').length >= 2 ? null : '需要2把“-1”钥匙'; },
        use: function (state) {
          if (!spendKeys(state, '-1', 2)) return { ok: false, text: '钥匙不足' };
          if (Number(state.agenda.doom) > 0) state.agenda.doom -= 1;
          else {
            var e = (state.enemies || []).filter(function (x) { return !x.elite && !x.boss; })[0];
            if (e) state.enemies = state.enemies.filter(function (x) { return x !== e; });
          }
          state.flags.cityTomb = true;
          log(state, '无顶堡垒：移除 1 毁灭或弃掉 1 个非精英敌人，记录古代墓穴。');
          return { ok: true, text: '探索古墓' };
        }
      });
    }
    if (l.cardId === '08638') {
      out.push({
        label: '巨大尖顶：行动：将本行另一地点的1把钥匙移到此处（每场一次）', cost: 1,
        can: function () { return st.flags.citySpireUsed ? '已经使用' : (inRowCol(st, l, false).some(function (x) { return keysAt(st, x.id).length; }) ? null : '本行没有其他钥匙'); },
        use: function (state) {
          state.flags.citySpireUsed = true;
          var from = inRowCol(state, l, false).filter(function (x) { return keysAt(state, x.id).length; })[0];
          if (from) { var k = keysAt(state, from.id)[0]; k.location = l.id; log(state, from.name + '的钥匙被移到巨大尖顶。'); }
          return { ok: true, text: '移动钥匙' };
        }
      });
    }
    if (l.cardId === '08639') {
      out.push({
        label: '埋没通路：行动：将本地1线索移到本行/列未揭示地点', cost: 1,
        can: function () { return l.clues > 0 ? null : '本地没有线索'; },
        use: function (state, who) {
          var target = inRowCol(state, l, false).filter(function (x) { return !x.revealed; })[0];
          if (!target) return { ok: false, text: '没有未揭示地点' };
          l.clues -= 1; target.clues += 1;
          log(state, '埋没通路：1 个线索被移到' + target.name + '。');
          return { ok: true, text: '移动线索' };
        }
      });
    }
    if (l.cardId === '08640') {
      out.push({
        label: '古老者之庙：行动：本地无线索时，交换两个有钥匙地点的全部钥匙（每场一次）', cost: 1,
        can: function () { return st.flags.cityTempleUsed ? '已经使用' : (l.clues === 0 ? null : '本地仍有线索'); },
        use: function (state) {
          state.flags.cityTempleUsed = true;
          var withKeys = Object.values(state.locations).filter(function (x) { return keysAt(state, x.id).length; });
          if (withKeys.length >= 2) {
            var a = keysAt(state, withKeys[0].id), b = keysAt(state, withKeys[1].id);
            a.forEach(function (k) { k.location = withKeys[1].id; });
            b.forEach(function (k) { k.location = withKeys[0].id; });
            log(state, withKeys[0].name + '与' + withKeys[1].name + '的钥匙互换。');
          }
          return { ok: true, text: '交换钥匙' };
        }
      });
    }
    return out;
  };
  sc.locationAbilityFor = sc.locationAbilitiesFor;

  function tunnelAction(st, inv, stat) {
    if (held(st, 'skull').length) {
      st.pendingChoice = {
        id: 'cityTunnel', inv: inv.id, invName: inv.name,
        q: '是否花费 1 把骷髅钥匙，使本次检定 +5，并在成功时额外返回 1 线索？',
        options: [
          { key: 'yes', label: '花费骷髅钥匙', detail: '+5，成功返回 2 线索' },
          { key: 'no', label: '不花费', detail: '正常检定，成功返回 1 线索' }
        ], data: { stat: stat }
      };
      return { ok: true, text: '选择是否花费骷髅钥匙' };
    }
    return tunnelTest(st, inv, stat, false);
  }

  function tunnelTest(st, inv, stat, useSkull) {
    var tun = loc(st, TUNNEL), skull = held(st, 'skull')[0];
    var bonus = 0, two = false;
    if (useSkull && skull) { skull.holder = null; skull.location = null; skull.spent = true; bonus = 5; two = true; }
    return H.runTestThen(st, stat, 4, Math.random, { inv: inv, bonus: bonus }, function (ok) {
      if (ok) {
        var n = Math.min(two ? 2 : 1, tun.clues);
        tun.clues -= n;
        log(st, '隐秘隧道：返回 ' + n + ' 个线索到供应堆。');
        checkActTwo(st);
      }
      return { ok: true };
    });
  }

  sc.hooks.choiceResolved = function (st, payload) {
    var pend = st.pendingChoice;
    var id = (payload && payload.id) || (pend && pend.id);
    var choice = (payload && payload.choice) || (pend && pend.choice);
    if (id === 'cityTunnel') {
      st.pendingChoice = null;
      var whoT = byId(st, (payload && (payload.inv || payload.invId)) || (pend && pend.inv));
      var stat = (payload && payload.data && payload.data.stat) || (pend && pend.data && pend.data.stat) || 'will';
      if (whoT) tunnelTest(st, whoT, stat, choice === 'yes');
      return;
    }
    if (id === 'cityMove') {
      st.pendingChoice = null;
      var l = loc(st, String(choice).replace('loc:', ''));
      var inv = byId(st, (pend && pend.inv) || (payload && payload.inv));
      if (l && inv) { inv.location = l.id; if (!l.revealed) l.revealed = true; log(st, inv.name + '沿记忆的街道移动到' + l.name + '。'); }
      checkActTwo(st);
      return;
    }
    if (id === 'cityBridge') {
      st.pendingChoice = null;
      var b = loc(st, String(choice).replace('loc:', ''));
      var who = byId(st, (pend && pend.inv) || (payload && payload.inv));
      if (b && who) { who.location = b.id; log(st, who.name + '从一座石桥走到另一座石桥。'); }
    }
  };

  E.registerEncounterEffect('cityTruth', function (st, card, rng, inv) {
    var l = inv && st.locations[inv.location];
    var diff = 2 + (l ? keysAt(st, l.id).length : 0) + countHeld(st, inv);
    H.runTestThen(st, 'will', diff, Math.random, { inv: inv }, function (ok, by) {
      if (!ok) H.takeHorror(st, inv, by <= -3 ? 3 : 2, { direct: true });
      return { ok: true };
    });
  });
  E.registerEncounterEffect('cityRuins', function (st, card, rng, inv) {
    H.runTestThen(st, 'agi', 3, Math.random, { inv: inv }, function (ok, by) {
      if (!ok) H.takeDamage(st, inv, Math.max(1, Math.abs(by)), { direct: true });
      return { ok: true };
    });
  });
  E.registerEncounterEffect('cityFrostbitten', function (st, card, rng, inv) {
    inv.threats = inv.threats || [];
    inv.threats.push({ name: '冻伤', type: 'injury', custom: 'cityFrostbitten' });
    log(st, inv.name + '被冻伤附着：可当作 1 点伤害治愈。');
  });
  E.registerEncounterEffect('cityPossessed', function (st, card, rng, inv) {
    inv.threats = inv.threats || [];
    inv.threats.push({ name: '附身', type: 'madness', custom: 'cityPossessed' });
    log(st, inv.name + '被附身附着：可当作 1 点恐惧治愈。');
  });
})();
