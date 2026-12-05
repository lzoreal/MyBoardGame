/* 荒野盛宴（The Feast of Hemlock Vale）剩余章节：10605 扭曲空洞、10626 最长一夜。
   10549 寂静荒野已拆分到 arkham-official-10549.js。按官方卡面与战役指南手工实现。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS || !E.ENEMIES) return;
  var H = E.helpers || {};
  var SC = E.SCENARIOS;

  function clone(x) { return JSON.parse(JSON.stringify(x || {})); }
  function players(st) { return (st.players || []).filter(function (p) { return !p.defeated; }); }
  function alive(st) { return players(st).filter(function (p) { return !p.resigned; }); }
  function loc(st, id) { return st.locations[id] || null; }
  function here(st, p) { return loc(st, p && p.location); }
  function inPlay(st, id) { var l = loc(st, id); return l && l.inPlay !== false; }
  function log(st, t) { if (H.log) H.log(st, t); }
  function has(st, l, trait) { return !!(l && String(l.traits || '').indexOf(trait) >= 0); }
  function countP(st) { return Math.max(1, players(st).length); }
  function rng() { return Math.random(); }

  function addLocation(st, id, def) {
    var l = Object.assign({ id: id, clues: 0, clues0: 0, revealed: true, inPlay: true, links: [] }, def || {});
    l.clues = (Number(l.clues) || 0) * (l.cluesPerInvestigator ? countP(st) : 1);
    l.clues0 = l.clues;
    st.locations[id] = l;
    return l;
  }
  function link(st, a, b) {
    var la = loc(st, a), lb = loc(st, b);
    if (!la || !lb) return;
    la.links = la.links || []; lb.links = lb.links || [];
    if (la.links.indexOf(b) < 0) la.links.push(b);
    if (lb.links.indexOf(a) < 0) lb.links.push(a);
  }
  function unlink(st, a, b) {
    var la = loc(st, a), lb = loc(st, b);
    if (la && la.links) la.links = la.links.filter(function (x) { return x !== b; });
    if (lb && lb.links) lb.links = lb.links.filter(function (x) { return x !== a; });
  }
  function groupPay(st, ids, amount) {
    var ps = players(st).filter(function (p) { return !p.resigned && ids.indexOf(p.location) >= 0; });
    var total = ps.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    if (total < amount) return false;
    var due = amount;
    ps.forEach(function (p) {
      if (!due) return;
      var take = Math.min(due, Number(p.clues) || 0);
      p.clues -= take; due -= take;
    });
    return true;
  }
  function addDoom(st, n) { if (H.addDoom) H.addDoom(st, n); else st.agenda.doom = (Number(st.agenda.doom) || 0) + (Number(n) || 0); }
  function test(st, inv, stat, diff, cb, opts) { H.runTestThen(st, stat, diff, rng, Object.assign({ inv: inv }, opts || {}), cb); }
  function attack(st, e, inv, times) {
    if (!e || !inv) return;
    for (var i = 0; i < (times || 1); i++) if (H.enemyAttackNow) H.enemyAttackNow(st, e, inv);
  }
  function nearest(st, from, pred) {
    var seen = {}, q = [from], best = null;
    while (q.length) {
      var id = q.shift();
      if (!id || seen[id]) continue;
      seen[id] = true;
      var l = loc(st, id);
      if (l && l.inPlay !== false && pred(l, id)) { best = l; break; }
      (l && l.links || []).forEach(function (x) { if (!seen[x]) q.push(x); });
    }
    return best;
  }
  function distance(st, a, b) {
    if (a === b) return 0;
    var seen = {}, q = [[a, 0]];
    while (q.length) {
      var cur = q.shift(), id = cur[0], d = cur[1];
      if (!id || seen[id]) continue; seen[id] = true;
      var l = loc(st, id);
      (l && l.links || []).forEach(function (x) { if (x === b) q = [[x, d + 1]]; else if (!seen[x]) q.push([x, d + 1]); });
      if (q.length === 1 && q[0][0] === b) return d + 1;
    }
    return 99;
  }
  function nearestTo(st, ids, target) {
    return ids.filter(function (id) { return inPlay(st, id); }).sort(function (a, b) { return distance(st, a, target) - distance(st, b, target); })[0] || null;
  }
  function spawn(st, key, at, engagedWith) {
    if (!H.spawnEnemy) return null;
    return H.spawnEnemy(st, key, at, engagedWith || null);
  }

  /* =====================================================================
     10605 扭曲空洞 / The Twisted Hollow
     ===================================================================== */
  (function twistedHollow() {
    var sc = SC.oa_10605; if (!sc) return;
    var P = 'oa_10605_';
    function L(x) { return P + x; }
    var START = L('10612'), HOLLOW = L('10621');
    // 官方 Western Woods 是同一张地点牌的背面；按卡牌数量补齐实体副本。
    var WOOD_COPIES = [
      ['10612', 1], ['10613', 2], ['10614', 2], ['10615', 1], ['10616', 2],
      ['10617', 1], ['10618', 3], ['10619', 1], ['10620', 1]
    ];
    var ALL = [], WOOD_DEF = {};
    WOOD_COPIES.forEach(function (pair) {
      var code = pair[0], qty = pair[1];
      for (var c = 0; c < qty; c++) {
        var id = L(code) + (c === 0 ? '' : String.fromCharCode(97 + c));
        ALL.push(id);
        WOOD_DEF[id] = { code: code, copy: c + 1 };
      }
    });
    ALL.push(HOLLOW);
    var LAIRS = [L('10617'), L('10619'), L('10620')];
    var NAMES = {
      '10612': ['荧光草地', 0, 2, '森林. 黑暗'],
      '10613': ['枯疫空地', 1, 2, '森林. 枯疫. 黑暗'],
      '10614': ['毒沼', 1, 3, '森林. 枯疫. 黑暗'],
      '10615': ['茂盛灌丛', 1, 6, '森林. 黑暗'],
      '10616': ['蘑菇园', 1, 2, '森林. 黑暗'],
      '10617': ['月光空地', 1, 1, '森林. 巢穴. 黑暗'],
      '10618': ['扭曲小路', 1, 2, '森林. 黑暗'],
      '10619': ['尸林', 1, 3, '森林. 巢穴. 黑暗'],
      '10620': ['熊穴', 1, 3, '森林. 巢穴. 黑暗'],
      '10621': ['扭曲空洞', 1, 4, '森林. 黑暗']
    };

    E.ENEMIES.oa_e_10605_10607b = {
      name: '类熊混种', cardId: '10607b', health: 5, fight: 5, evade: 3, damage: 3, horror: 2,
      victory: 2, traits: '生物. 怪物. 突变. 精英', hunter: true, retaliate: true, elite: true,
      healthBonusPerInvestigator: 2, spawn: 'codex',
      text: '生成—[codex]（第37页）。猎手。反击。+2 生命/人。强制—在场景2将要被击败时：不放入胜利区，改为治愈全部伤害并放进追击区。',
      wouldBeDefeated: 'scene2-returnToPursuit'
    };
    E.ENEMIES.oa_e_10605_10625 = {
      name: '猎踪混种', cardId: '10625', health: 2, fight: 3, evade: 3, damage: 1, horror: 1,
      traits: '生物. 怪物. 突变', hunter: true, alert: true, prey: 'lantern'
    };
    E.ENEMIES.oa_e_10605_10732 = {
      name: '毒花', cardId: '10732', health: 3, fight: 2, evade: 1, damage: 0, horror: 1,
      traits: '生物. 植物. 突变', retaliate: true
    };
    E.ENEMIES.oa_e_10605_10733 = {
      name: '森林守望者', cardId: '10733', health: 2, fight: 1, evade: 3, damage: 1, horror: 0,
      traits: '生物. 植物. 突变', aloof: true, elusiveNight: true
    };
    E.ENEMIES.oa_e_10605_10734 = {
      name: '螺壳鹿', cardId: '10734', health: 5, fight: 3, evade: 4, damage: 2, horror: 1,
      traits: '生物. 怪物. 植物. 突变', elusive: true, hunterNight: true
    };
    E.ENEMIES.oa_e_10605_10738 = {
      name: '黑鹅膏', cardId: '10738', health: 2, fight: 2, evade: 3, damage: 0, horror: 1,
      traits: '植物. 突变', aloofDay: true, massiveNight: true
    };
    E.ENEMIES.oa_e_10605_10739 = {
      name: '尸衣地衣', cardId: '10739', health: 4, fight: 4, evade: 3, damage: 1, horror: 1,
      traits: '人形. 怪物. 植物. 突变', cannotMoveDay: true, hunterNight: true, alertNight: true
    };

    sc.name = '扭曲空洞';
    sc.start = START;
    sc.intro = '伯蒂在荧光草地深处走失。提灯照不透的黑暗里，树木正一株株挪动位置。';
    sc.act = [
      Object.assign(sc.act[0] || {}, {
        cardId: '10607a', name: '冥思苦想', label: '第一幕：冥思苦想', clues: 3,
        cluesPerInvestigator: true, groupClues: true, groupAt: LAIRS,
        manualAdvance: false, text: '没有生成指示的敌人获得“生成 - 从遭遇牌库抽出时：放入追击区”。\n目标：回合结束时，若所有调查员位于同一个巢穴地点，可共同花费每名调查员3条线索推进。'
      }),
      Object.assign(sc.act[1] || {}, {
        cardId: '10608', name: '伯蒂在哪儿？', label: '第二幕：伯蒂在哪儿？', clues: 0,
        manualAdvance: false, text: '快速：花费1条线索：查看一个相邻地点的已揭示面。\n目标：找到伯蒂·马斯格雷夫。'
      }),
      { cardId: '10609', name: '回到山谷！', label: '第三幕：回到山谷！', clues: 0, manualAdvance: false, text: '目标：每名未击败调查员都已撤退。' }
    ];
    sc.agenda = [{
      cardId: '10606', name: '黑暗渐深', label: '黑暗渐深', doom: 3,
      loop: true, loopDoom: 0,
      text: '强制 - 地点被揭示后：从树林牌库顶把地点置于该地点上、下、左、右。\n强制 - 调查阶段结束时：位于黑暗地点的每名调查员必须选择抽出闪避值最高的追击敌人，或受到1点不可取消的恐惧。\n背面：黑暗等级+1；若达到6且战役模式，所有调查员被击败并受1点物理创伤。否则重置追击区与黑暗地点，并让提灯持有者意志(X)检定。'
    }, {
      cardId: '10609', name: '回到山谷', label: '议程二：回到山谷', doom: 3, terminal: true,
      text: '目标：每名未被击败的调查员都已撤退。'
    }];
    sc.locationAbilities = sc.locationAbilities || {};
    sc.locationAbilities[L('10612')] = {
      label: '行动：撤退（找到伯蒂后）；或治愈 1 点恐惧（每轮一次）', cost: 1,
      use: function (st, iv) {
        if (!st.flags.twFinal) return { ok: false, msg: '找到伯蒂之前不能撤退' };
        iv.resigned = true;
        if (H.checkAct) H.checkAct(st);
        return { text: '你从荧光草地撤退' };
      }
    };
    sc.locationAbilities[L('10618')] = {
      label: '反应：发现线索后查看一个连接地点的已揭示面，并可移动过去', cost: 0, reactionHook: 'investigate',
      use: function (st, iv) {
        return { text: '本地点反应已接入调查流程' };
      }
    };
    sc.canResign = false;
    sc.resignMark = true;
    sc.resignGuard = function (st) { return !!st.flags.twFinal; };
    sc.resignGuardText = '找到伯蒂之前不能撤退。';
    sc.resignResolution = function (st) { return 'R1'; };
    sc.resolutions = { R1: { text: '你们走出森林，伯蒂获救。在战役日志中记录：伯蒂获救。' }, R2: { text: '黑暗吞没了山谷。在战役日志中记录：伯蒂迷失在树林中。' } };
    sc.chaosBag = ['+1', '0', '0', '-1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto', 'elder_sign'];
    sc.tokenRules = {
      skull: function (st) { return -darkness(st); },
      cultist: -1,
      tablet: -3,
      elder_thing: -4
    };

    sc.setup = function (st) {
      st.flags = st.flags || {};
      st.flags.twNight = st.flags.fhvNight !== false;
      st.flags.twDarkness = 1;
      st.flags.twPursuit = [];
      st.flags.twWoods = [];
      st.flags.twFinal = false;
      st.flags.twGrid = {};
      sc.locations = {};
      ALL.forEach(function (id) {
        var d = WOOD_DEF[id] || { code: '10621', copy: 1 };
        var n = NAMES[d.code];
        addLocation(st, id, {
          name: n[0], code: d.code, cardCode: d.code, copy: d.copy,
          clues: n[1], shroud: n[2], traits: n[3],
          cluesPerInvestigator: true, revealed: false, inPlay: false, x: 50, y: 50
        });
        st.locations[id].inPlay = false; st.locations[id].revealed = false;
      });
      var rest = ALL.filter(function (id) { return id !== START && id !== HOLLOW; }).sort(function () { return rng() - 0.5; });
      var removeN = countP(st) <= 2 ? 2 : 1;
      st.flags.twRemoved = rest.splice(0, removeN);
      var startId = START;
      if (st.flags.fhvLostPath) {
        startId = rest.splice(0, 1)[0] || START;
        rest.push(START);
      }
      sc.start = startId;
      st.flags.twStart = startId;
      st.flags.twWoods = rest.concat([HOLLOW]);
      st.flags.twGrid['50,50'] = startId;
      var start = st.locations[startId];
      start.inPlay = true; start.revealed = true; start.x = 50; start.y = 50;
      for (var k = 0; k < 4; k++) drawWood(st, startId, k);
      st.players.forEach(function (p) { p.location = startId; });
      st.inv.location = startId;
      st.storyAssets = st.storyAssets || [];
      var asset = { key: 'twLantern', cardId: '10610a', name: '山谷提灯', controller: st.inv.id, location: startId, story: true, lit: true, text: '所在地点及连接地点失去黑暗特性。\n反应：同地点调查员进入并揭示森林地点时，横置提灯：忽略其强制效果。' };
      st.storyAssets.push(asset);
      var rosaOwner = (st.players || []).slice().sort(function (a, b) { return (Number(b.stats && b.stats.int) || 0) - (Number(a.stats && a.stats.int) || 0); })[0] || st.inv;
      st.storyAssets.push({ key: 'twRosa', cardId: '10702', name: '罗莎·马奎兹博士', controller: rosaOwner.id, location: startId, story: true, text: '你得到+1智力和+1敏捷。\n反应：你发现所在地点最后一条线索后：将罗莎横置，结算Codex Θ。' });
      log(st, st.flags.fhvLostPath ? '你们在黑暗中迷路，误入一片陌生的树林。提灯还亮着。' : '你们在荧光草地醒来，提灯还亮着。树林深处传来伯蒂的口哨声。');
    };

    function gridPlace(st, parent, dir) {
      var p = loc(st, parent); if (!p) return null;
      var dx = [0, 24, 0, -24][dir] || 0;
      var dy = [-22, 0, 22, 0][dir] || 0;
      var x = (Number(p.x) || 50) + dx, y = (Number(p.y) || 50) + dy;
      st.flags.twGrid = st.flags.twGrid || {};
      while (st.flags.twGrid[x + ',' + y]) { x += dx; y += dy; }
      return { x: x, y: y, key: x + ',' + y };
    }
    function drawWood(st, parent, dir) {
      st.flags.twWoods = st.flags.twWoods || [];
      var id = st.flags.twWoods.shift();
      if (!id) return null;
      var pos = gridPlace(st, parent, dir);
      var l = st.locations[id];
      l.inPlay = true; l.revealed = false; l.links = l.links || [];
      if (pos) { l.x = pos.x; l.y = pos.y; st.flags.twGrid[pos.key] = id; }
      link(st, id, parent);
      return l;
    }
    function litAt(st, id) {
      var a = (st.storyAssets || []).find(function (x) { return x.key === 'twLantern' && x.lit; });
      if (!a) return false;
      var l = loc(st, id);
      return a.location === id || !!(l && (l.links || []).indexOf(a.location) >= 0);
    }
    function isDark(st, id) {
      var l = loc(st, id);
      return !!l && l.inPlay !== false && l.revealed && has(st, l, '黑暗') && !litAt(st, id);
    }
    function darkness(st) { return Number(st.flags.twDarkness) || 1; }
    function isNight(st) { return st.flags.twNight !== false; }
    function lantern(st) { return (st.storyAssets || []).find(function (a) { return a.key === 'twLantern'; }) || null; }
    function lanternHolder(st) {
      var a = lantern(st);
      return a ? (st.players || []).find(function (p) { return p.id === a.controller; }) || st.inv : st.inv;
    }
    function extinguishLantern(st, at) {
      var a = lantern(st);
      if (!a) return;
      a.lit = false;
      a.location = at || a.location;
      if (at) log(st, '山谷提灯熄灭，被放到' + ((loc(st, at) || {}).name || at) + '。');
      else log(st, '山谷提灯熄灭。');
    }
    function addTrauma(st, n) {
      var m = Number(st.flags.campaignTrauma) || 0;
      st.flags.campaignTrauma = m + (Number(n) || 0);
    }
    sc.statModifier = function (st, inv, key) {
      var rosa = (st.storyAssets || []).find(function (a) { return a.key === 'twRosa'; });
      if (rosa && inv && String(rosa.controller) === String(inv.id) && (key === 'int' || key === 'agi')) return 1;
      return 0;
    };
    sc.shroudModifier = function (st, inv, l, base) {
      var code = l && (l.cardCode || String(l.id).slice(-5));
      if (code === '10615') return base - darkness(st);
      if (code === '10618') return darkness(st);
      if (code === '10616' && !isDark(st, l.id)) return base + 2;
      return base;
    };

    function pursue(st, e) {
      if (!e) return;
      st.enemies = (st.enemies || []).filter(function (x) { return x.id !== e.id; });
      e.engaged = false; e.engagedWith = [];
      st.flags.twPursuit = st.flags.twPursuit || [];
      if (!st.flags.twPursuit.some(function (x) { return x.id === e.id; })) st.flags.twPursuit.push(e);
      log(st, e.name + '退入树影，进入追击区。');
    }
    function pickPursuit(st, metric, low) {
      var list = (st.flags.twPursuit || []);
      if (!list.length) return null;
      var best = list.slice().sort(function (a, b) {
        var va = Number(a[metric] == null ? a.maxHealth : a[metric]) || 0;
        var vb = Number(b[metric] == null ? b.maxHealth : b[metric]) || 0;
        return low ? va - vb : vb - va;
      })[0];
      st.flags.twPursuit = list.filter(function (x) { return x.id !== best.id; });
      return best;
    }
    function spawnPursuit(st, metric, at, inv, engaged, low, attackNow) {
      var e = pickPursuit(st, metric, low);
      if (!e) return null;
      st.enemies.push(e);
      e.location = at; e.engaged = !!engaged;
      e.engagedWith = engaged && inv ? [inv.id] : [];
      if (engaged && inv) { inv.engagedWith = inv.engagedWith || []; inv.engagedWith.push(e.id); }
      log(st, e.name + '从追击区现身于' + (loc(st, at) ? loc(st, at).name : at) + '。');
      if (engaged && inv && attackNow) attack(st, e, inv);
      return e;
    }
    function emptyLocationFarthest(st) {
      var ps = players(st).filter(function (p) { return !p.resigned; });
      var cands = Object.keys(st.locations).filter(function (id) {
        var l = st.locations[id];
        return l && l.inPlay !== false && l.revealed && !ps.some(function (p) { return p.location === id; });
      });
      cands.sort(function (a, b) {
        var da = Math.min.apply(null, ps.map(function (p) { return distance(st, p.location, a); }).concat([99]));
        var db = Math.min.apply(null, ps.map(function (p) { return distance(st, p.location, b); }).concat([99]));
        return db - da;
      });
      return cands[0] || null;
    }

    function revealTw(st, id, inv) {
      var l = loc(st, id); if (!l || l.revealed) return;
      l.revealed = true; l.inPlay = true;
      log(st, '揭示' + l.name + '。');
      // 议程强制：在该地点四周放置树林牌库顶地点。
      if (!st.flags.twPlacing && !st.flags.twFinal) {
        st.flags.twPlacing = true;
        st.flags.twWoods = (st.flags.twWoods || []).filter(function (x) { return x !== id; });
        for (var d = 0; d < 4; d++) drawWood(st, id, d);
        st.flags.twPlacing = false;
      }
      if (st.flags.twSkipForced) { st.flags.twSkipForced = false; return; }
      var code = l.cardCode || id.slice(-5);
      if (code === '10613') spawnPursuit(st, 'fight', id, inv, false, true);
      else if (code === '10614') {
        st.pendingChoice = {
          id: 'twPoisonedMarsh', inv: inv.id, invName: inv.name, title: '毒沼',
          text: '选择一项：受到1点直接伤害；或对你控制的每个盟友支援各造成1点伤害。',
          options: [{ key: 'damage', label: '受到1点直接伤害' }, { key: 'allies', label: '对每个盟友各造成1点伤害' }]
        };
      } else if (code === '10615') {
        test(st, inv, 'agi', darkness(st), function (ok) {
          if (!ok) spawnPursuit(st, 'maxHealth', id, inv, false);
        });
      } else if (code === '10616') {
        test(st, inv, 'int', darkness(st), function (ok) {
          if (!ok) spawnPursuit(st, 'evade', id, inv, true, false, true);
        });
      } else if (code === '10617') {
        test(st, inv, 'will', darkness(st), function (ok) {
          if (!ok) spawnPursuit(st, 'fight', id, inv, false);
        });
      } else if (code === '10619') H.takeHorror(st, inv, 1);
      else if (code === '10620') {
        var bear = spawnPursuit(st, 'fight', id, inv, true);
        if (!bear) H.drawEncounter(st, rng, inv);
      }
    }

    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.hooks.discoverClue = function (st, p) {
      if (!p || !p.inv || !p.location) return;
      var inv = p.inv, locId = p.location.id || p.location, l = loc(st, locId);
      if (!l) return;
      var code = l.cardCode || String(locId).slice(-5);
      // 黑鹅膏：在它所在地点或连接地点发现线索后，若重整，受1点直接恐惧。
      (st.enemies || []).forEach(function (e) {
        if (!e || e.cardId !== '10738' || e.defeated || e.health <= 0) return;
        if (e.location === locId || (l.links || []).indexOf(e.location) >= 0) H.takeHorror(st, inv, 1, { direct: true });
      });
      var rosa = (st.storyAssets || []).find(function (a) { return a.key === 'twRosa'; });
      if (rosa && rosa.controller === inv.id && (Number(l.clues) || 0) <= 0 && !rosa.exhausted) {
        rosa.exhausted = true;
        st.pendingChoice = {
          id: 'twCodexTheta', inv: inv.id, invName: inv.name, title: 'Codex Θ：罗莎·马奎兹博士',
          text: '选择场上任意一个地点，你可以揭示它并忽略其强制效果。',
          options: Object.keys(st.locations).filter(function (id) {
            var x = st.locations[id]; return x && x.inPlay !== false && !x.revealed;
          }).map(function (id) { return { key: id, label: st.locations[id].name }; })
        };
      }
    };
    sc.hooks.investigate = function (st, p) {
      if (!p || !p.success || !p.inv || !p.location) return;
      var l = p.location, code = l.cardCode || String(l.id || p.location).slice(-5);
      if (code === '10618') {
        var seen = (l.links || []).filter(function (id) { return st.locations[id] && st.locations[id].inPlay !== false; });
        if (seen.length) {
          st.flags.twPeek = seen;
          log(st, '你们从扭曲小路望见相邻的' + seen.map(function (id) { return st.locations[id].name; }).join('、') + '。');
        }
      }
      if (code === '10619') H.takeHorror(st, p.inv, 1);
    };
    sc.hooks.enemySpawned = function (st, p) {
      var e = p && p.enemy;
      if (!e || st.flags.twFinal || st.act.stage !== 1) return;
      if (e.hasSpawnInstruction || e.cardId === '10607b') return;
      pursue(st, e);
    };
    sc.hooks.turnStart = function (st) {
      if (st.flags.twPeek) st.flags.twPeek = null;
      var a = lantern(st); if (a) a.exhausted = false;
    };
    sc.hooks.cardDrawn = function (st, p) {
      if (!p || !p.inv) return;
      var inv = p.inv;
      if (!(inv.threats || []).some(function (t) { return t.id === 'twSpores'; })) return;
      if (Number(st.flags.twSporeRound) === Number(st.round)) return;
      st.flags.twSporeRound = st.round;
      H.takeHorror(st, inv, 1, { direct: true });
    };
    sc.hooks.testResolved = function (st, p) {
      if (!p || !p.inv) return;
      var inv = p.inv;
      if (p.token === 'cultist') {
        inv.damage = Math.max(0, (Number(inv.damage) || 0) - 1);
        log(st, '教徒标记：治愈' + inv.name + '1点伤害。');
      }
      if (!p.success && p.token === 'tablet') {
        spawnPursuit(st, 'evade', inv.location, inv, false);
      }
      if (!p.success && p.token === 'elder_thing') H.takeHorror(st, inv, 1);
    };

    sc.hooks.enterLocation = function (st, p) {
      if (!p || !p.to || p.wasRevealed) return;
      var to = loc(st, p.to); if (!to) return;
      // 山谷提灯反应：从提灯所在地点进入并揭示森林地点时，可横置提灯忽略其强制效果。
      var a = lantern(st);
      if (a && a.lit && !a.exhausted && a.location === (p.from && (p.from.id || p.from)) && /森林/.test(String(to.traits || ''))) {
        st.pendingChoice = {
          id: 'twLanternForced', inv: p.inv.id, invName: p.inv.name, title: '山谷提灯',
          text: '横置山谷提灯，忽略' + to.name + '的强制效果？',
          data: { to: p.to },
          options: [{ key: 'yes', label: '横置提灯并忽略' }, { key: 'no', label: '如常结算' }]
        };
        return;
      }
      // 荆棘墙：黄昏移动进入时受2伤害并弃掉；夜间进入或离开时受1伤害。
      if (p.from) {
        var from = loc(st, p.from && (p.from.id || p.from));
        if (isNight(st) && from && from.wallThorns) H.takeDamage(st, p.inv, 1, { direct: true });
      }
      if (to.wallThorns) {
        H.takeDamage(st, p.inv, isNight(st) ? 1 : 2, { direct: true });
        if (!isNight(st)) { to.wallThorns = false; log(st, '荆棘墙在你们穿过时崩散。'); }
      }
      revealTw(st, p.to, p.inv);
    };
    sc.hooks.investigationEnded = function (st) {
      if (st.phase === 'ended' || st.flags.twFinal) return;
      players(st).filter(function (p) { return !p.resigned; }).forEach(function (p) {
        if (!isDark(st, p.location)) return;
        var e = spawnPursuit(st, 'evade', p.location, p, true);
        if (!e) H.takeHorror(st, p, 1, { direct: true, noCancel: true });
      });
    };
    sc.hooks.agendaAdvanced = function (st, p) {
      if (!p || !p.loop) return;
      st.flags.twDarkness = darkness(st) + 1;
      log(st, '黑暗等级升至' + st.flags.twDarkness + '。');
      if (st.flags.twDarkness >= 6) {
        alive(st).forEach(function (x) { x.defeated = true; });
        addTrauma(st, 1);
        H.endGame(st, 'lose', '黑暗达到6级，森林吞没了所有人。每位幸存调查员被击败并承受1点肉体创伤。');
        return;
      }
      if (st.flags.twFinal) {
        // 回到山谷！背面：按玩家顺序选择追击敌人，生成在最近的黑暗地点。
        st.agenda.doom = 0; st.agenda.stage = 1;
        var queue = alive(st).map(function (x) { return { inv: x }; });
        function spawnFromEncounter(x, darkAt) {
          var guard = 0;
          while ((st.encounter && st.encounter.deck || []).length && guard++ < 40) {
            var card = st.encounter.deck.shift();
            if (card && (card.enemy || card.type === '敌人')) {
              var e = card.enemy ? Object.assign({}, card.enemy) : card;
              e.id = e.id || ('twBack_' + (st.enemies.length + 1));
              e.location = darkAt.id; e.engaged = false; e.engagedWith = [];
              st.enemies.push(e);
              log(st, e.name + '在' + darkAt.name + '现身。');
              return e;
            }
          }
          return null;
        }
        function next() {
          if (!queue.length) return;
          var x = queue.shift().inv;
          var darkAt = nearest(st, x.location, function (l) { return isDark(st, l.id); });
          if (!darkAt) return next();
          if (!st.flags.twPursuit || !st.flags.twPursuit.length) {
            spawnFromEncounter(x, darkAt);
            return next();
          }
          st.pendingChoice = {
            id: 'twBackChoice', inv: x.id, invName: x.name, title: '回到山谷！',
            text: '选择1个追击区敌人，将其生成在最近的黑暗地点（' + darkAt.name + '）。',
            data: { at: darkAt.id, queue: queue.map(function (q) { return q.inv.id; }) },
            options: (st.flags.twPursuit || []).map(function (e) { return { key: e.id, label: e.name }; })
          };
        }
        next();
        return;
      }
      // 黑暗渐深背面。
      (st.enemies || []).forEach(function (e) {
        if (e && !e.engaged && isDark(st, e.location)) pursue(st, e);
      });
      // 未揭示的黑暗地点与树林牌库顶2张混洗，放回牌库顶。
      var top2 = (st.flags.twWoods || []).splice(0, 2);
      var unrevealed = Object.keys(st.locations).filter(function (id) {
        var l = st.locations[id];
        return l && l.inPlay !== false && !l.revealed && has(st, l, '黑暗');
      });
      unrevealed.forEach(function (id) {
        var l = st.locations[id];
        (l.links || []).slice().forEach(function (x) { unlink(st, id, x); });
        l.inPlay = false; l.links = []; delete st.flags.twGrid[(Number(l.x) || 50) + ',' + (Number(l.y) || 50)];
      });
      var shuffleDeck = unrevealed.concat(top2);
      shuffleDeck.sort(function () { return rng() - 0.5; });
      st.flags.twWoods = shuffleDeck.concat(st.flags.twWoods || []);
      // 已揭示且无人的黑暗地点翻回未揭示面并弃掉标记。
      Object.keys(st.locations).forEach(function (id) {
        var l = st.locations[id];
        if (!l || l.inPlay === false || !l.revealed || !has(st, l, '黑暗')) return;
        if (players(st).some(function (x) { return x.location === id; })) return;
        l.revealed = false; l.clues = l.clues0; l.doom = 0;
      });
      players(st).filter(function (x) { return !x.resigned; }).forEach(function (x) {
        for (var d = 0; d < 4; d++) drawWood(st, x.location, d);
      });
      var holder = lanternHolder(st);
      if (holder) {
        test(st, holder, 'will', darkness(st), function (ok) {
          if (ok) return;
          if (!st.flags.twPursuit || !st.flags.twPursuit.length) return;
          st.pendingChoice = {
            id: 'twLanternWill', inv: holder.id, invName: holder.name, title: '山谷提灯：意志检定失败',
            text: '选择1个追击区敌人，将其生成并与你交战。',
            options: st.flags.twPursuit.map(function (e) { return { key: e.id, label: e.name }; })
          };
        });
      }
      st.agenda.doom = 0; st.agenda.stage = 1;
    };
    sc.hooks.roundEnd = function (st) {
      if (st.phase === 'ended') return;
      (st.enemies || []).forEach(function (e) {
        if (e && e.cardId === '10732' && !e.defeated && Number(e.health) > 0) {
          e.overgrowth = (Number(e.overgrowth) || 0) + 1;
          tuneEnemy(st, e);
          log(st, '毒花积累1个超生长。');
        }
      });
      if (st.flags.twFinal) return;
      if (st.act.stage === 1) {
        var lair = LAIRS.filter(function (id) { return alive(st).every(function (p) { return p.location === id; }); })[0];
        if (!lair) return;
        var need = 3 * countP(st);
        if (!groupPay(st, [lair], need)) return;
        log(st, '你们在' + loc(st, lair).name + '共同花费' + need + '条线索，拼出伯蒂的路线。');
        H.advanceAct(st);
        return;
      }
      if (st.act.stage === 2) {
        var allThere = alive(st).length && alive(st).every(function (p) { return p.location === HOLLOW; });
        if (!allThere) return;
        var cost = 2 * countP(st);
        if (!groupPay(st, [HOLLOW], cost)) return;
        log(st, '你们在扭曲空洞中央找到伯蒂留下的外套。');
        enterFinal(st);
      }
    };
    function enterFinal(st) {
      var carriedDoom = Number(st.agenda.doom) || 0;
      st.flags.twFinal = true; sc.canResign = true;
      st.act.stage = 3; st.act.clues = 0; st.act.cardId = '10609'; st.act.label = '第三幕：回到山谷！';
      st.agenda.stage = 1; st.agenda.doom = carriedDoom; st.agenda.max = 3;
      st.agenda.cardId = '10609'; st.agenda.label = '回到山谷！';
      st.agenda.stages[0].label = '回到山谷！';
      st.agenda.stages[0].cardId = '10609';
      st.storyAssets.push({ key: 'twBertie', cardId: '10701', name: '伯蒂·马斯格雷夫', controller: st.inv.id, location: st.inv.location, story: true, text: '你得到+1生命和+1理智。\n快速：受到1点伤害或1点恐惧并横置伯蒂：谈判，抽1张卡（Codex Ω）。' });
      (st.enemies || []).forEach(function (e) { if (e && !e.engaged) pursue(st, e); });
      // 除扭曲空洞与设置时移出游戏的副本外，全部 Western Woods 收回牌库，按第36页示意图铺开。
      var removed = st.flags.twRemoved || [];
      var others = Object.keys(st.locations).filter(function (id) { return id !== HOLLOW && removed.indexOf(id) < 0; });
      others.forEach(function (id) {
        var l = st.locations[id];
        l.inPlay = false; l.revealed = false; l.clues = l.clues0;
        l.links.forEach(function (x) { unlink(st, id, x); });
      });
      var need = countP(st) <= 2 ? 12 : 13;
      st.flags.twWoods = others.slice().sort(function () { return rng() - 0.5; });
      st.flags.twGrid = {}; st.flags.twGrid['50,50'] = HOLLOW;
      var h = st.locations[HOLLOW];
      h.inPlay = true; h.revealed = true; h.x = 50; h.y = 50; h.links = [];
      var offsets13 = [
        [0, -56],
        [-48, -28], [-24, -28], [0, -28], [24, -28], [48, -28],
        [-24, 0], [24, 0],
        [-48, 28], [-24, 28], [0, 28], [24, 28], [48, 28]
      ];
      var offsets = need === 13 ? offsets13 : offsets13.slice(1);
      var spots = offsets.slice();
      spots.forEach(function (o) {
        var id = st.flags.twWoods.shift(); if (!id) return;
        var l = st.locations[id]; if (!l) return;
        l.inPlay = true; l.revealed = false; l.x = 50 + o[0]; l.y = 50 + o[1];
        st.flags.twGrid[l.x + ',' + l.y] = id;
        link(st, id, HOLLOW);
      });
      var urs = spawn(st, 'oa_e_10605_10607b', st.inv.location);
      if (urs) {
        urs.defeatHealsFully = true;
        urs.exhausted = true;
        urs.health = Math.max(1, Number(urs.health) - 1);
      }
      st.flags.twOmegaQueue = (st.players || []).filter(function (p) { return !p.defeated; }).map(function (p) { return p.id; });
      processOmegaQueue(st);
      log(st, '伯蒂找到了。你们必须在天亮前回到山谷边缘。');
    }

    function processOmegaQueue(st) {
      var q = st.flags.twOmegaQueue || [];
      if (!q.length) return;
      var inv = (st.players || []).find(function (p) { return String(p.id) === String(q[0]); }) || st.inv;
      st.pendingChoice = {
        id: 'twOmega', inv: inv.id, invName: inv.name, title: 'Codex Ω：伯蒂的地图',
        text: '选择一项：获得1条线索，或获得1点资源。',
        options: [{ key: 'clue', label: '获得1条线索' }, { key: 'resource', label: '获得1点资源' }]
      };
    }

    function processBackQueue(st, queue, at) {
      while (queue.length) {
        var inv = (st.players || []).find(function (p) { return String(p.id) === String(queue[0]); });
        if (!inv) { queue.shift(); continue; }
        if (!st.flags.twPursuit || !st.flags.twPursuit.length) {
          // 弃遭遇牌直到弃出敌人，生成在最近的黑暗地点。
          var guard = 0;
          while ((st.encounter && st.encounter.deck || []).length && guard++ < 30) {
            var card = st.encounter.deck.shift();
            if (card && (card.enemy || card.type === '敌人')) {
              var e = card.enemy ? Object.assign({}, card.enemy) : card;
              e.location = at; e.engaged = false; e.engagedWith = [];
              st.enemies.push(e);
              break;
            }
          }
          queue.shift();
          continue;
        }
        st.pendingChoice = {
          id: 'twBackChoice', inv: inv.id, invName: inv.name, title: '回到山谷！',
          text: '选择1个追击区敌人，将其生成在最近的黑暗地点。',
          data: { at: at, queue: queue.slice(1) },
          options: st.flags.twPursuit.map(function (e) { return { key: e.id, label: e.name }; })
        };
        return;
      }
    }

    sc.hooks.choiceResolved = function (st, payload) {
      var c = st.pendingChoice || {};
      if (!c.id && payload && payload.id) { c = { id: payload.id, data: payload.data, inv: payload.inv }; }
      if (!c.id) return false;
      var choice = String((payload && payload.choice) || c.choice || '');
      st.pendingChoice = null;
      var inv = (st.players || []).filter(function (p) { return String(p.id) === String(c.inv); })[0] || st.inv;
      if (c.id === 'twOmega') {
        if (choice === 'clue') inv.clues = (Number(inv.clues) || 0) + 1;
        else inv.resources = (Number(inv.resources) || 0) + 1;
        st.flags.twOmegaQueue = (st.flags.twOmegaQueue || []).slice(1);
        processOmegaQueue(st);
        return true;
      }
      if (c.id === 'twPoisonedMarsh') {
        if (choice === 'allies') {
          (inv.assets || []).forEach(function (a) {
            if (a && (a.ally || /盟友/.test(String(a.type || '')))) a.health = (Number(a.health) || 0) - 1;
          });
          log(st, '毒沼腐蚀了' + inv.name + '的所有盟友。');
        } else H.takeDamage(st, inv, 1, { direct: true });
        return true;
      }
      if (c.id === 'twLanternForced') {
        var ln = lantern(st);
        if (choice === 'yes' && ln) { ln.exhausted = true; st.flags.twSkipForced = true; }
        revealTw(st, c.data.to, inv);
        return true;
      }
      if (c.id === 'twCodexTheta') {
        if (choice) { st.flags.twSkipForced = true; revealTw(st, choice, inv); }
        return true;
      }
      if (c.id === 'twActPeek') {
        if (choice && choice !== 'stay' && H.moveInvestigator) H.moveInvestigator(st, inv, choice, { via: 'effect' });
        return true;
      }
      if (c.id === 'twLanternWill' || c.id === 'twBackChoice') {
        var target = (st.flags.twPursuit || []).find(function (e) { return e.id === choice; });
        if (target) {
          st.flags.twPursuit = (st.flags.twPursuit || []).filter(function (e) { return e.id !== choice; });
          st.enemies.push(target);
          target.location = c.id === 'twLanternWill' ? inv.location : (c.data && c.data.at) || inv.location;
          target.engaged = c.id === 'twLanternWill';
          target.engagedWith = target.engaged ? [inv.id] : [];
          if (target.engaged) { inv.engagedWith = inv.engagedWith || []; inv.engagedWith.push(target.id); }
          log(st, target.name + '从追击区现身于' + ((loc(st, target.location) || {}).name || target.location) + '。');
        }
        if (c.id === 'twBackChoice' && c.data && c.data.queue && c.data.queue.length) {
          processBackQueue(st, c.data.queue, c.data.at);
        }
        return true;
      }
      if (c.id === 'twDeepShadows') {
        if (choice === 'horror') H.takeHorror(st, inv, 2);
        else {
          var dest = (loc(st, inv.location) || {}).links || [];
          extinguishLantern(st, dest[0] || inv.location);
        }
        return true;
      }
      if (c.id === 'twLurkingFear') {
        if (choice === 'damage') H.takeDamage(st, inv, 2);
        else spawnPursuit(st, 'fight', inv.location, inv, true);
        return true;
      }
      if (c.id === 'twStolenLight') {
        if (choice === 'doom') addDoom(st, 1);
        else extinguishLantern(st, emptyLocationFarthest(st));
        return true;
      }
      if (c.id === 'twSwarm') {
        var n = Number(st.flags.twSwarmLeft) || 0;
        if (choice === 'resource') inv.resources = Math.max(0, (Number(inv.resources) || 0) - 1);
        else H.takeDamage(st, inv, 1);
        n--;
        st.flags.twSwarmLeft = n;
        if (n > 0) {
          st.pendingChoice = {
            id: 'twSwarm', inv: inv.id, invName: inv.name, title: '虫群',
            text: '还剩' + n + '点失败差值：失去1资源或受到1点伤害。',
            options: [{ key: 'resource', label: '失去1资源' }, { key: 'damage', label: '受到1点伤害' }]
          };
        }
        return true;
      }
      return false;
    };

    sc.locationAbilitiesFor = function (st, l, inv) {
      var list = []; if (!l) return list;
      var code = l.cardCode || l.id.slice(-5);
      if (st.act.stage === 2) {
        list.push({
          label: '快速：花费1线索查看相邻地点的已揭示面，并可移动', cost: 0,
          can: function (s, iv) { return (Number(iv.clues) || 0) >= 1 ? '' : '需要1条线索'; },
          use: function (s, iv) {
            if ((Number(iv.clues) || 0) < 1) return { ok: false, msg: '需要1条线索' };
            iv.clues -= 1;
            var seen = (l.links || []).filter(function (id) { return s.locations[id] && s.locations[id].inPlay !== false; });
            if (!seen.length) return { ok: false, msg: '没有相邻地点' };
            s.pendingChoice = {
              id: 'twActPeek', inv: iv.id, invName: iv.name, title: '伯蒂在哪儿？',
              text: '查看一个相邻地点的已揭示面，然后你可以移动到那里。',
              options: seen.map(function (id) { return { key: id, label: s.locations[id].name }; }).concat([{ key: 'stay', label: '留在原地' }])
            };
          }
        });
      }
      if (code === '10612') {
        list.push({ label: '行动：撤退（“伯蒂肯定没事！”）', cost: 1, can: function () { return st.flags.twFinal ? '' : '找到伯蒂之前不能撤退'; }, use: function (s, iv) { iv.resigned = true; log(s, iv.name + '从荧光草地撤退。'); if (H.checkAct) H.checkAct(s); return { text: '你撤退了' }; } });
        list.push({
          label: '行动：治愈1点恐惧（每轮一次）', cost: 1,
          can: function () { return Number(st.flags.twGlimmerHealRound) === Number(st.round) ? '本地点本轮已使用' : ''; },
          use: function (s, iv) {
            if (Number(s.flags.twGlimmerHealRound) === Number(s.round)) return { ok: false, msg: '本轮已使用' };
            s.flags.twGlimmerHealRound = s.round;
            iv.horror = Math.max(0, (Number(iv.horror) || 0) - 1);
            return { text: '林地微光让你稍感安宁' };
          }
        });
      }
      if (code === '10618') {
        (st.flags.twPeek || []).forEach(function (id) {
          var to = st.locations[id]; if (!to || to.inPlay === false) return;
          list.push({
            label: '快速：移动到相邻的' + to.name + '（本回合刚查看）', cost: 0,
            use: function (s, iv) { if (!H.moveInvestigator(s, iv, id)) return { ok: false, msg: '无法移动' }; return { text: '你走进' + to.name }; }
          });
        });
      }
      var spores = (inv.threats || []).find(function (t) { return t.id === 'twSpores'; });
      if (spores) {
        list.push({
          label: '行动：检定智力(3)，丢弃精神孢子', cost: 1,
          use: function (s, iv) {
            H.runTestThen(s, 'int', 3, s.rng || Math.random, { inv: iv }, function (ok) {
              if (ok) iv.threats = (iv.threats || []).filter(function (t) { return t.id !== 'twSpores'; });
            });
          }
        });
        list.push({
          label: '行动：受1点直接恐惧，自动通过并丢弃精神孢子', cost: 1,
          use: function (s, iv) {
            H.takeHorror(s, iv, 1, { direct: true });
            iv.threats = (iv.threats || []).filter(function (t) { return t.id !== 'twSpores'; });
          }
        });
      }
      if (st.flags.twFinal) {
        list.push({ label: '行动：撤退（回到山谷边缘）', cost: 1, use: function (s, iv) {
          iv.resigned = true; log(s, iv.name + '撤出森林。');
          if (H.checkAct) H.checkAct(s);
          if (alive(s).length === 0) {
            H.endGame(s, 'win', sc.resolutions.R1.text);
            s.resolution.key = 'R1'; s.resolution.text = sc.resolutions.R1.text;
          }
          return { text: '你撤退了' };
        } });
      }
      return list;
    };

    function tuneEnemy(st, e) {
      if (!e) return e;
      var night = isNight(st);
      if (e.cardId === '10625') {
        e.maxHealth = darkness(st); e.health = Math.min(Number(e.health) || e.maxHealth, e.maxHealth);
        e.preyId = (lantern(st) || {}).controller || null;
      }
      if (e.cardId === '10732') {
        e.overgrowth = Number(e.overgrowth) || 0;
        if (e.baseFight == null) e.baseFight = Number(e.fight) || 2;
        if (e.baseDamage == null) e.baseDamage = Number(e.damage) || 0;
        if (e.baseHealth == null) e.baseHealth = Number(e.maxHealth) || 3;
        e.fight = e.baseFight; e.damage = e.baseDamage;
        if (night) e.fight += e.overgrowth;
        else { e.maxHealth = e.baseHealth + e.overgrowth; e.health = Math.min(e.health, e.maxHealth); }
        e.damage += e.overgrowth;
      }
      if (e.cardId === '10733' && night) e.elusive = true;
      if (e.cardId === '10734' && night) e.hunter = true;
      if (e.cardId === '10738') {
        if (night) { e.massive = true; e.aloof = false; }
        else { e.aloof = true; e.massive = false; }
      }
      if (e.cardId === '10739') {
        if (night) { e.hunter = true; e.alert = true; }
        else e.cannotMove = true;
      }
      return e;
    }
    function spawnAt(st, key, at, inv, engage) {
      var e = spawn(st, key, at, engage && inv ? inv.id : null);
      return tuneEnemy(st, e);
    }
    function hasFlora(e) { return e && /植物/.test(String(e.traits || '')) && !e.defeated && Number(e.health) > 0; }

    E.registerEncounterEffect && E.registerEncounterEffect('twStalker', function (st, card, r, inv) {
      var e = spawnAt(st, 'oa_e_10605_10625', inv.location, inv, true);
      if (e && (st.act.stage === 1 || !st.flags.twFinal)) pursue(st, e);
      else if (e) { e.engaged = true; e.engagedWith = [inv.id]; }
    });
    E.registerEncounterEffect && E.registerEncounterEffect('twPoisonblossom', function (st, card, r, inv) {
      spawnAt(st, 'oa_e_10605_10732', inv.location, inv, true);
    });
    E.registerEncounterEffect && E.registerEncounterEffect('twForestWatcher', function (st, card, r, inv) {
      var empties = Object.keys(st.locations).filter(function (id) {
        var l = st.locations[id];
        return l && l.inPlay !== false && !players(st).some(function (p) { return p.location === id; });
      });
      var at = empties[Math.floor(r() * empties.length)] || inv.location;
      var e = spawnAt(st, 'oa_e_10605_10733', at, inv, false);
      if (e) e.hasSpawnInstruction = true;
      if (e) e.doom = (Number(e.doom) || 0) + 1;
    });
    E.registerEncounterEffect && E.registerEncounterEffect('twCochlealStag', function (st, card, r, inv) {
      spawnAt(st, 'oa_e_10605_10734', inv.location, inv, true);
    });
    E.registerEncounterEffect && E.registerEncounterEffect('twBloom', function (st, card, r, inv) {
      var list = (st.enemies || []).filter(hasFlora);
      list.sort(function (a, b) { return distance(st, inv.location, a.location) - distance(st, inv.location, b.location); });
      var e = list[0];
      var healed = 0;
      if (e) {
        healed = Number(e.maxHealth) - Number(e.health);
        if (e.elite) healed = Math.max(healed, 2 * countP(st));
        e.health = Math.min(Number(e.maxHealth), Number(e.health) + (e.elite ? 2 * countP(st) : healed));
      }
      if (!healed) {
        var guard = 0;
        while ((st.encounter && st.encounter.deck || []).length && guard++ < 30) {
          var c = st.encounter.deck.shift();
          if (c && (hasFlora(c.enemy || c) || /植物/.test(String(c.traits || '')))) {
            if (c.enemy) { st.enemies.push(tuneEnemy(st, Object.assign({}, c.enemy, { location: inv.location, engaged: true, engagedWith: [inv.id] }))); }
            else H.runEncounterEffect(c.effect, st, c, r, inv);
            break;
          }
        }
      }
    });
    E.registerEncounterEffect && E.registerEncounterEffect('twWallOfThorns', function (st, card, r, inv) {
      var cands = Object.keys(st.locations).filter(function (id) {
        var l = st.locations[id]; return l && l.inPlay !== false && !l.wallThorns;
      });
      cands.sort(function (a, b) { return distance(st, inv.location, a) - distance(st, inv.location, b); });
      var at = cands[0] || inv.location;
      if (st.locations[at]) { st.locations[at].wallThorns = true; log(st, '荆棘墙附着在' + st.locations[at].name + '。'); }
    });
    E.registerEncounterEffect && E.registerEncounterEffect('twCallOfTheWild', function (st, card, r, inv) {
      test(st, inv, 'agi', 3, function (ok) {
        if (ok) return;
        var list = (st.enemies || []).filter(function (e) { return e && !e.defeated && Number(e.health) > 0; });
        list.sort(function (a, b) { return distance(st, inv.location, a.location) - distance(st, inv.location, b.location); });
        if (list[0]) attack(st, list[0], inv);
        else H.takeDamage(st, inv, 2);
      });
    });
    E.registerEncounterEffect && E.registerEncounterEffect('twBlackAmanita', function (st, card, r, inv) {
      var e = spawnAt(st, 'oa_e_10605_10738', inv.location, inv, !isNight(st) ? false : true);
      if (e && e.massive) { e.engaged = false; e.engagedWith = []; }
    });
    E.registerEncounterEffect && E.registerEncounterEffect('twCorpseLichen', function (st, card, r, inv) {
      spawnAt(st, 'oa_e_10605_10739', inv.location, inv, true);
    });
    E.registerEncounterEffect && E.registerEncounterEffect('twSpores', function (st, card, r, inv) {
      inv.threats = inv.threats || [];
      inv.threats.push({ id: 'twSpores', name: '精神孢子', text: '每轮首次抽1张以上卡牌时，受1点直接恐惧。' });
    });
    E.registerEncounterEffect && E.registerEncounterEffect('twSwarm', function (st, card, r, inv) {
      test(st, inv, 'agi', 3, function (ok, margin) {
        if (ok) return;
        var failBy = Math.max(1, Number((st.lastTest || {}).by) || 1);
        st.flags.twSwarmLeft = failBy;
        st.pendingChoice = {
          id: 'twSwarm', inv: inv.id, invName: inv.name, title: '虫群',
          text: '每点失败差值：失去1资源或受到1点伤害。',
          options: [{ key: 'resource', label: '失去1资源' }, { key: 'damage', label: '受到1点伤害' }]
        };
      });
    });
    sc.encounters = [
      { key: 'oa_t_10605_10622', name: '暗影深深', effect: 'twDeepShadows', text: '意志(3，黑暗+2)：失败须选择受2恐惧，或提灯熄灭并放到连接地点。' },
      { key: 'oa_t_10605_10623', name: '惊惧潜伏', effect: 'twLurkingFear', text: '敏捷(3，黑暗+2)：失败须选择受2伤害，或最高攻击追击敌人现身交战。' },
      { key: 'oa_t_10605_10624', name: '光明遭窃', effect: 'twStolenLight', peril: true, text: '险境：选择在议程放1毁灭，或提灯熄灭并放到最远无人地点。' },
      { key: 'oa_e_10605_10625', name: '猎踪混种', effect: 'twStalker' },
      { key: 'oa_t_10605_10676', name: '虫群', effect: 'twSwarm', text: '敏捷(3)：每差1点，失去1资源或受1点伤害。' },
      { key: 'oa_e_10605_10732', name: '毒花', effect: 'twPoisonblossom' },
      { key: 'oa_e_10605_10733', name: '森林守望者', effect: 'twForestWatcher' },
      { key: 'oa_e_10605_10734', name: '螺壳鹿', effect: 'twCochlealStag' },
      { key: 'oa_t_10605_10735', name: '绽放', effect: 'twBloom', text: '治愈最近植物敌人全部伤害；未治愈则弃遭遇牌直到弃出植物牌并结算。' },
      { key: 'oa_t_10605_10736', name: '荆棘墙', effect: 'twWallOfThorns', text: '附着到最近未附着的地点；黄昏进入受2伤害并弃掉，夜间进入或离开受1伤害。' },
      { key: 'oa_t_10605_10737', name: '荒野呼唤', effect: 'twCallOfTheWild', text: '敏捷(3)：失败最近敌人攻击你；无敌人则受2伤害。' },
      { key: 'oa_e_10605_10738', name: '黑鹅膏', effect: 'twBlackAmanita' },
      { key: 'oa_e_10605_10739', name: '尸衣地衣', effect: 'twCorpseLichen' },
      { key: 'oa_t_10605_10740', name: '精神孢子', effect: 'twSpores', text: '放入威胁区；每轮首次抽牌受1直接恐惧；行动智力(3)丢弃。' }
    ];
    E.registerEncounterEffect && E.registerEncounterEffect('twDeepShadows', function (st, card, r, inv) {
      test(st, inv, 'will', 3 + (isDark(st, inv.location) ? 2 : 0), function (ok) {
        if (ok) return;
        st.pendingChoice = {
          id: 'twDeepShadows', inv: inv.id, invName: inv.name, title: '暗影深深',
          text: '选择一项：受到2点恐惧；或提灯熄灭并放到一个连接地点。',
          options: [{ key: 'horror', label: '受到2点恐惧' }, { key: 'lantern', label: '提灯熄灭并放到连接地点' }]
        };
      });
    });
    E.registerEncounterEffect && E.registerEncounterEffect('twLurkingFear', function (st, card, r, inv) {
      test(st, inv, 'agi', 3 + (isDark(st, inv.location) ? 2 : 0), function (ok) {
        if (ok) return;
        st.pendingChoice = {
          id: 'twLurkingFear', inv: inv.id, invName: inv.name, title: '惊惧潜伏',
          text: '选择一项：受到2点伤害；或最高攻击追击敌人生成并与你交战。',
          options: [{ key: 'damage', label: '受到2点伤害' }, { key: 'enemy', label: '让追击敌人现身交战' }]
        };
      });
    });
    E.registerEncounterEffect && E.registerEncounterEffect('twStolenLight', function (st, card, r, inv) {
      st.pendingChoice = {
        id: 'twStolenLight', inv: inv.id, invName: inv.name, title: '光明遭窃',
        text: '选择一项：在议程放1毁灭；或提灯熄灭并放到最远无人地点。',
        options: [{ key: 'doom', label: '在议程放1毁灭' }, { key: 'lantern', label: '提灯熄灭并放到最远无人地点' }]
      };
    });

    sc.hooks.enemyWouldBeDefeated = function (st, req) {
      if (!req || !req.enemy || st.act.stage !== 2 || st.flags.twFinal) return;
      if (req.enemy.cardId === '10607b') {
        req.prevented = true;
        req.enemy.health = req.enemy.maxHealth;
        pursue(st, req.enemy);
      }
    };
    sc.hooks.enemyAttacked = function (st, req) {
      if (!req || !req.enemy || !req.target) return;
      if (req.enemy.cardId === '10625') {
        var a = lantern(st);
        if (a && !a.lit) { /* already unlit */ }
        else if (a && a.controller === req.target.id) { extinguishLantern(st, req.target.location); }
      }
      if (req.enemy.cardId === '10739') {
        req.enemy.health = Math.min(Number(req.enemy.maxHealth), Number(req.enemy.health) + 1);
        log(st, '尸衣地衣在攻击后治愈1点伤害。');
      }
    };
    sc.adjustTestFlow = function (st, flow) {
      if (st.phase !== 'mythos' || !flow || !flow.invId) return;
      var inv = (st.players || []).find(function (p) { return p.id === flow.invId; });
      if (!inv) return;
      var stag = (st.enemies || []).find(function (e) { return e.cardId === '10734' && !e.defeated && Number(e.health) > 0; });
      if (!stag) return;
      var l = loc(st, inv.location);
      if (inv.location === stag.location || (l && (l.links || []).indexOf(stag.location) >= 0)) flow.mod -= 2;
    };
    sc._revealTw = revealTw;
    sc._tuneEnemy = tuneEnemy;
  })();

  (function longestNight() {
    var sc = SC.oa_10626; if (!sc) return;
    var P = 'oa_10626_';
    function L(x) { return P + x; }
    var FH = L('10630');
    var FARM = { 10631: '牛奶房', 10632: '葡萄园', 10633: '鸡笼', 10634: '谷仓', 10635: '牧场' };
    var AF = {};
    Object.keys(FARM).forEach(function (k) { AF[L(k)] = FARM[k]; });
    var FIELD_CODES = ['10636', '10637', '10638', '10639', '10640'];
    var ENEMY_DEFS = {
      '10643': ['类熊混种', 6, 5, 3, 3, 2, '生物. 怪物. 突变. 精英', { hunter: 1, massive: 1, retaliate: 1, elite: 1, prey: 'lead', healthBonusPerInvestigator: 3 }],
      '10644a': ['易羽混种 A', 3, 2, 4, 0, 1, '生物. 怪物. 突变', { aloof: 1, patrol: 1 }],
      '10644b': ['易羽混种 B', 3, 2, 4, 0, 1, '生物. 怪物. 突变', { aloof: 1, patrol: 1 }],
      '10644c': ['易羽混种 C', 3, 2, 4, 0, 1, '生物. 怪物. 突变', { aloof: 1, patrol: 1 }],
      '10645a': ['狼形混种 A', 4, 3, 1, 1, 1, '生物. 怪物. 突变. 精英', { retaliate: 1, patrol: 1, elite: 1 }],
      '10645b': ['狼形混种 B', 4, 3, 1, 1, 1, '生物. 怪物. 突变. 精英', { retaliate: 1, patrol: 1, elite: 1 }],
      '10645c': ['狼形混种 C', 4, 3, 1, 1, 1, '生物. 怪物. 突变. 精英', { retaliate: 1, patrol: 1, elite: 1 }],
      '10646': ['羊角混种', 5, 3, 3, 1, 2, '生物. 怪物. 突变. 精英', { alert: 1, patrol: 1, elite: 1 }],
      '10647a': ['马形混种 A', 3, 2, 2, 2, 0, '生物. 怪物. 突变', { patrol: 1 }],
      '10647b': ['马形混种 B', 3, 2, 2, 2, 0, '生物. 怪物. 突变', { patrol: 1 }],
      '10647c': ['马形混种 C', 3, 2, 2, 2, 0, '生物. 怪物. 突变', { patrol: 1 }],
      '10648': ['蜿蜒混种', 2, 3, 2, 0, 2, '生物. 怪物. 突变', { aloof: 1, patrol: 1 }]
    };
    var ENEMY_KEYS = Object.keys(ENEMY_DEFS);
    var SPAWN_TEXT = {
      '10644a': 'Outer Fields (east)', '10644b': 'Outer Fields (south)', '10644c': 'Outer Fields (west)',
      '10645a': 'Outer Fields (north)', '10645b': 'Outer Fields (east)', '10645c': 'Outer Fields (south)',
      '10646': 'Outer Fields location with the fewest enemies',
      '10647a': 'Outer Fields (north)', '10647b': 'Outer Fields (east)', '10647c': 'Outer Fields (west)',
      '10648': 'Outer Fields location with the most enemies'
    };
    Object.keys(ENEMY_DEFS).forEach(function (code) {
      var d = ENEMY_DEFS[code], kw = d[7];
      E.ENEMIES[P + 'e_' + code] = {
        name: d[0], cardId: code, health: d[1], fight: d[2], evade: d[3], damage: d[4], horror: d[5],
        traits: d[6], hunter: !!kw.hunter, massive: !!kw.massive, retaliate: !!kw.retaliate,
        elite: !!kw.elite, aloof: !!kw.aloof, alert: !!kw.alert,
        unique: code === '10643', victory: code === '10643' ? 2 : 0,
        spawn: SPAWN_TEXT[code] || null,
        healthBonusPerInvestigator: kw.healthBonusPerInvestigator || 0, prey: kw.prey || null,
        patrolTarget: function () { return [FH]; }
      };
    });
    /* 让审计/页面看到与 E.ENEMIES 完全一致的官方卡面数据。 */
    sc.enemies = {};
    Object.keys(ENEMY_DEFS).forEach(function (code) { sc.enemies[code] = E.ENEMIES[P + 'e_' + code]; });

    sc.name = '最长一夜';
    sc.start = FH;
    sc.intro = '阿特伍德农场被外围农田环绕。病俘挤在农舍里，屋外是整夜都不会停下的脚步。';
    sc.act = [
      Object.assign(sc.act[0] || {}, {
        cardId: '10629', name: '最长一夜', label: '第一幕：最长一夜', clues: 0,
        manualAdvance: false, text: '快速：你的回合内花费1条线索：在你所在地点放置1个屏障、诱饵或陷阱。\n行动：撤退。然后若每名未击败调查员都已撤退，(→R3)。\n目标：撑过这一夜，尽量保护病俘。'
      }),
      { cardId: '10629', name: '最长一夜', label: '第一幕：最长一夜', clues: 0, manualAdvance: false, text: '目标：撑到天亮。' }
    ];
    sc.agenda = [{
      cardId: '10628', name: '猛攻', label: '猛攻', doom: 10, terminal: true,
      text: '检定毁灭阈值时，其他卡牌上的毁灭标记从总毁灭中减去。\n强制 - 当卡牌效果要在议程上放置毁灭标记时：改为放置在病俘上。\n强制 - 议程上放置毁灭标记后：按调查员顺序，每名调查员抽取敌方牌库顶牌。'
    }];
    sc.canResign = true;
    sc.resignMark = true;
    sc.resignResolution = function () { return 'R3'; };
    sc.actProgress = function () { return { text: '撑过这一夜', value: 0, max: 1 }; };
    sc.chaosBag = ['+1', '0', '0', '-1', '-1', '-2', '-2', '-3', '-3', '-5', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto', 'elder_sign'];
    sc.tokenRules = {
      skull: function (st) {
        var other = (st.enemies || []).reduce(function (n, e) { return n + (Number(e.doom) || 0); }, 0);
        return -Math.ceil(((Number(st.agenda.doom) || 0) + other) / 2);
      },
      cultist: -2, tablet: -1, elder_thing: -4
    };
    sc.resolutions = {
      R1: { text: '天亮时病俘大多还活着。罗莎·马奎兹恳求他们接受治疗，但塔德带头拒绝。你们带着病俘获救的记录离开农场。' },
      R2: { text: '农场成了屠宰场。塔德在血污中又哭又笑，半数病俘只剩残骸。天亮时你们只救下了少数人。' },
      R3: { text: '你们没能守住农场。病俘全部丧生，负罪感将长久纠缠你们；每名调查员获得一张随机基础疯狂弱点。' }
    };

    sc.setup = function (st) {
      st.flags = st.flags || {};
      st.flags.lnBarriers = []; st.flags.lnDecoys = []; st.flags.lnTraps = []; st.flags.lnFire = [];
      st.flags.lnFieldDirs = {}; st.flags.lnEnemyDeck = []; st.flags.lnEnemyDiscard = [];
      st.flags.lnAjax = false; st.flags.lnNightOver = false; st.flags.lnFireSetAside = 5;
      st.flags.lnSetupQueue = [];
      st.locations = {};
      sc.locations = {};
      var locStats = {
        '10630': [2, 4], '10631': [1, 3], '10632': [1, 3], '10633': [1, 4],
        '10634': [1, 3], '10635': [1, 3], '10636': [3, 2], '10637': [3, 2],
        '10638': [2, 3], '10639': [2, 3], '10640': [2, 3]
      };
      addLocation(st, FH, { name: '农舍', clues: 2, shroud: 4, traits: '圣所', x: 58, y: 50, cluesPerInvestigator: true, attachments: { playerCards: false, traps: false, decoys: false } });
      var afPos = {};
      afPos[L('10635')] = { x: 58, y: 28 };
      afPos[L('10631')] = { x: 25, y: 50 };
      afPos[L('10632')] = { x: 42, y: 50 };
      afPos[L('10633')] = { x: 75, y: 50 };
      afPos[L('10634')] = { x: 58, y: 72 };
      Object.keys(AF).forEach(function (id) {
        var code = id.slice(-5), s = locStats[code] || [1, 3];
        addLocation(st, id, { name: AF[id], clues: s[0], shroud: s[1], traits: '农场', x: afPos[id].x, y: afPos[id].y, cluesPerInvestigator: true });
      });
      link(st, FH, L('10632')); link(st, L('10632'), L('10631'));
      link(st, FH, L('10635'));
      link(st, FH, L('10633'));
      link(st, FH, L('10634'));
      var dirs = { n: { x: 58, y: 8 }, e: { x: 92, y: 50 }, s: { x: 58, y: 92 }, w: { x: 8, y: 50 } };
      var chosen = FIELD_CODES.slice().sort(function () { return rng() - 0.5; }).slice(0, 4);
      var order = ['n', 'e', 's', 'w'];
      order.forEach(function (d, i) {
        var id = L(chosen[i]), code = chosen[i], s = locStats[code] || [1, 2];
        addLocation(st, id, { name: '外围农田', clues: s[0], shroud: s[1], traits: '农田. 枯萎', x: dirs[d].x, y: dirs[d].y, fieldCode: code, cluesPerInvestigator: true });
        st.flags.lnFieldDirs[d] = id;
      });
      link(st, st.flags.lnFieldDirs.n, L('10635'));
      link(st, st.flags.lnFieldDirs.e, L('10633'));
      link(st, st.flags.lnFieldDirs.s, L('10634'));
      link(st, st.flags.lnFieldDirs.w, L('10631'));
      // 病俘、罗莎、阿贾克斯（阿贾克斯先放在一边，谷仓揭示后入场）。
      st.storyAssets.push({ key: 'lnCaptives', cardId: '10641', name: '病俘', controller: null, location: FH, story: true, health: 10, maxHealth: 10, removeWhenDown: false, text: '敌军阶段，农舍里每名重整且未交战的敌人如同与病俘交战般攻击它；恐惧也改为伤害。被击败时(→R3)。' });
      st.storyAssets.push({ key: 'lnRosa', cardId: null, name: '罗莎·马奎兹博士', controller: st.inv.id, location: st.inv.location || FH, story: true, ally: true, noAllySlot: true, text: '不占盟友槽。战役关系与 Codex 由战役日志决定。' });
      st.storyAssets.push({ key: 'lnAjax', cardId: '10642', name: '阿贾克斯', controller: null, location: null, story: true, ally: true, noAllySlot: true, inPlay: false, health: 2, maxHealth: 2, text: '你的每轮第一个行动不会引发趁乱攻击。行动：横置阿贾克斯移动两次，或移动到任意[[农田]]地点。' });
      st.flags.lnAjax = false;
      // 开局奖励：每名调查员从标记池获得2条线索（独自面对最长一夜为3条）。
      var startClues = st.flags.fhvLongestNightAlone ? 3 : 2;
      st.players.forEach(function (p) { p.clues = (Number(p.clues) || 0) + startClues; p.location = FH; });
      st.inv.location = FH;
      // 防线：1诱饵、1陷阱、每名调查员1屏障，由团队自行分配。
      st.flags.lnSetupQueue = st.players.map(function (p) { return { kind: 'start', inv: p.id }; });
      st.flags.lnSetupQueue.push({ kind: 'decoy', inv: st.inv.id });
      st.flags.lnSetupQueue.push({ kind: 'trap', inv: st.inv.id });
      var barriers = Math.max(1, st.players.length);
      for (var b = 0; b < barriers; b++) st.flags.lnSetupQueue.push({ kind: 'barrier', inv: st.inv.id });
      st.flags.lnEnemyDeck = ['10644a','10644b','10644c','10645a','10645b','10645c','10646','10646','10646','10647a','10647b','10647c','10648','10648'];
      var urs = spawn(st, P + 'e_10643', st.flags.lnFieldDirs.w);
      if (urs) {
        urs.cardId = '10643'; urs.ignoreBarrier = true; urs.ignoreDecoy = true; urs.fieldConnected = true;
        if (st.flags.fhvBearWounded) { urs.health = Math.max(1, urs.health - 2); urs.exhausted = true; }
      }
      processSetupQueue(st);
      log(st, '夜幕落下。类熊混种出现在西面农田，农舍里的病俘开始哭泣。');
    };
    /* 10630 农舍：不能有玩家卡牌附属、陷阱、诱饵（静态声明供审计与页面读取）。 */
    if (sc.locations && sc.locations[FH]) {
      sc.locations[FH].attachments = { playerCards: false, traps: false, decoys: false };
    }
    /* 10643 类熊混种：移动时所有[[外围农田]]彼此视为相连。 */
    sc.hooks = sc.hooks || {};
    sc.hooks.enemyWouldMove = function (st, req) {
      if (!req || !req.enemy || String(req.enemy.cardId) !== '10643' || !req.enemy.fieldConnected) return;
      var from = loc(st, req.from);
      if (!from || !from.fieldCode) return;
      var cands = (st.players || []).filter(function (p) {
        var here = p && !p.defeated && !p.resigned && p.location && loc(st, p.location);
        return here && loc(st, p.location).fieldCode;
      });
      if (!cands.length) return;
      cands.sort(function (a, b) { return distance(st, req.from, a.location) - distance(st, req.from, b.location); });
      if (cands[0].location !== req.from) req.to = cands[0].location;
    };

    function offerEnemyPeek(st, cards) {
      cards = cards || [];
      if (!cards.length) { st.pendingChoice = null; return; }
      st.pendingChoice = {
        id: 'lnEnemyPeek', inv: st.inv.id, invName: st.inv.name, title: '外围农田：敌方牌库顶',
        text: '弃掉任意数量；其余卡牌以任意顺序放回牌库顶。',
        data: { cards: cards.slice() },
        options: cards.map(function (code, idx) {
          var e = E.ENEMIES[P + 'e_' + code] || {};
          return { key: 'discard:' + code + ':' + idx, label: '弃掉 ' + (e.name || code) };
        }).concat([{ key: 'keep', label: '其余全部保留' }])
      };
    }
    function offerMoveToken(st, kind, inv) {
      var arr = kind === 'barrier' ? st.flags.lnBarriers : kind === 'trap' ? st.flags.lnTraps : st.flags.lnDecoys;
      if (!arr || !arr.length) return false;
      st.pendingChoice = {
        id: 'lnMoveToken', inv: inv.id, invName: inv.name, title: '移动' + (kind === 'barrier' ? '屏障' : kind === 'trap' ? '陷阱' : '诱饵'),
        text: '选择另一个地点，将该标记移动过去。',
        data: { kind: kind },
        options: Object.keys(st.locations).filter(function (id) { return st.locations[id] && st.locations[id].inPlay !== false; })
          .map(function (id) { return { key: id, label: st.locations[id].name }; })
      };
      return true;
    }
    function defenseTarget(st, kind, locId) {
      var to = loc(st, locId); if (!to) return null;
      if (locId === L('10631') && (kind === 'decoy' || kind === 'trap')) return (to.links || [])[0] || null;
      return locId;
    }
    function addDefense(st, kind, locId) {
      var id = defenseTarget(st, kind, locId), to = loc(st, id);
      if (!id || !to) return { ok: false, msg: '地点不存在' };
      if ((kind === 'decoy' || kind === 'trap') && id === FH) return { ok: false, msg: '农舍不能放置诱饵或陷阱' };
      if (kind === 'decoy' && hasToken(st, st.flags.lnDecoys, id)) return { ok: false, msg: '该地点已有诱饵' };
      if (kind === 'trap' && hasToken(st, st.flags.lnTraps, id)) return { ok: false, msg: '该地点已有陷阱' };
      if ((kind === 'decoy' || kind === 'trap') && (hasToken(st, st.flags.lnDecoys, id) || hasToken(st, st.flags.lnTraps, id))) return { ok: false, msg: '该地点已有防线' };
      if (kind === 'decoy') st.flags.lnDecoys.push({ loc: id });
      else if (kind === 'trap') st.flags.lnTraps.push({ loc: id });
      else st.flags.lnBarriers.push({ loc: id });
      return { ok: true, loc: id, text: (kind === 'decoy' ? '诱饵' : kind === 'trap' ? '陷阱' : '屏障') + '已放置在' + ((loc(st, id) || {}).name || id) };
    }
    function processSetupQueue(st) {
      var q = st.flags.lnSetupQueue || [];
      if (!q.length) { st.pendingChoice = null; var ds=(st.flags.lnDecoys||[]).map(function(x){return (loc(st,x.loc)||{}).name||x.loc;}); var ts=(st.flags.lnTraps||[]).map(function(x){return (loc(st,x.loc)||{}).name||x.loc;}); var bs=(st.flags.lnBarriers||[]).map(function(x){return (loc(st,x.loc)||{}).name||x.loc;}); log(st,'防线部署：诱饵在'+ds.join('、')+'；陷阱在'+ts.join('、')+'；屏障在'+bs.join('、')+'。'); return; }
      var item = q[0], inv = (st.players || []).find(function (p) { return String(p.id) === String(item.inv); }) || st.inv;
      var label = item.kind === 'start' ? '选择你的开局地点' : item.kind === 'decoy' ? '放置1个诱饵' : item.kind === 'trap' ? '放置1个陷阱' : '放置1个屏障';
      st.pendingChoice = {
        id: 'lnSetup', inv: inv.id, invName: inv.name, title: '准备防线：' + label,
        text: item.kind === 'start' ? '每名调查员可选择任意一个在场地点开局。' : '团队自行分配防线；诱饵和陷阱每处限1个，农舍不能放诱饵或陷阱。',
        data: { item: item },
        options: Object.keys(st.locations).filter(function (id) {
          var l = st.locations[id];
          if (!l || l.inPlay === false) return false;
          if (item.kind === 'start') return true;
          var dest = defenseTarget(st, item.kind, id);
          if (!dest || dest === FH) return false;
          if (item.kind === 'decoy' && hasToken(st, st.flags.lnDecoys, dest)) return false;
          if (item.kind === 'trap' && hasToken(st, st.flags.lnTraps, dest)) return false;
          if ((item.kind === 'decoy' || item.kind === 'trap') && (hasToken(st, st.flags.lnDecoys, dest) || hasToken(st, st.flags.lnTraps, dest))) return false;
          return true;
        }).map(function (id) { return { key: id, label: st.locations[id].name }; })
      };
    }

    function dirLoc(st, dir) { return st.flags.lnFieldDirs[dir] || FH; }
    function captives(st) { return (st.storyAssets || []).find(function (a) { return a.key === 'lnCaptives'; }); }
    function damageCaptives(st, n) {
      var c = captives(st); if (!c) return;
      c.health = Math.max(0, (Number(c.health) || 0) - (Number(n) || 0));
      log(st, '病俘受到' + n + '点伤害（剩余' + c.health + '）。');
      if (c.health <= 0) finishNight(st, 'R3');
    }
    function enemyAtDir(st, dir) {
      var list = (st.enemies || []).filter(function (e) { return e && e.location === dirLoc(st, dir); });
      return list;
    }
    function pickDir(st, mode) {
      var ds = ['n', 'e', 's', 'w'];
      if (mode === 'fewest') ds.sort(function (a, b) { return enemyAtDir(st, a).length - enemyAtDir(st, b).length; });
      else if (mode === 'most') ds.sort(function (a, b) { return enemyAtDir(st, b).length - enemyAtDir(st, a).length; });
      return ds[0];
    }
    function spawnFromDeck(st, inv) {
      st.flags.lnEnemyDeck = st.flags.lnEnemyDeck || [];
      if (!st.flags.lnEnemyDeck.length) {
        st.flags.lnEnemyDeck = (st.flags.lnEnemyDiscard || []).slice();
        st.flags.lnEnemyDiscard = [];
        st.flags.lnEnemyDeck.sort(function () { return rng() - 0.5; });
      }
      var code = st.flags.lnEnemyDeck.shift();
      if (!code) return null;
      var dir = 'e';
      if (code === '10644a' || code === '10645b' || code === '10647b') dir = 'e';
      else if (code === '10644b' || code === '10645c') dir = 's';
      else if (code === '10644c' || code === '10647c') dir = 'w';
      else if (code === '10645a' || code === '10647a') dir = 'n';
      else if (code === '10646') dir = pickDir(st, 'fewest');
      else if (code === '10648') dir = pickDir(st, 'most');
      var e = spawn(st, P + 'e_' + code, dirLoc(st, dir));
      if (e) {
        e.cardId = code;
        if ('10644a10644b10644c'.indexOf(code) >= 0) { e.damageCap = 1; e.ignoreBarrier = true; }
        if (code === '10646') e.ignoreDecoy = true;
        if ('10647a10647b10647c'.indexOf(code) >= 0) { e.damageCap = 1; e.ignoreTrap = true; }
        if (code === '10648') e.ignoreBarrier = true, e.ignoreDecoy = true, e.ignoreTrap = true, e.ignoreFire = true;
      }
      log(st, (e ? e.name : code) + '从' + (loc(st, dirLoc(st, dir)) ? loc(st, dirLoc(st, dir)).name : '外围') + '冲来。');
      return e;
    }
    function doEnemyDraw(st, inv) {
      var e = spawnFromDeck(st, inv);
      return e;
    }
    function finishNight(st, key) {
      if (st.flags.lnNightOver) return;
      st.flags.lnNightOver = true;
      var c = captives(st);
      if (c && (Number(c.health) || 0) <= 0) key = 'R3';
      var dmg = c ? (10 - (Number(c.health) || 0)) : 99;
      if (!key) key = dmg <= 4 ? 'R1' : 'R2';
      var xp = 0;
      if (key === 'R1') xp = dmg === 0 ? 5 : dmg <= 2 ? 4 : 3;
      else if (key === 'R2') xp = dmg <= 6 ? 3 : dmg <= 8 ? 2 : 1;
      if (key === 'R3') st.flags.fhvRandomMadness = true;
      else st.flags.campaignBonusXp = (Number(st.flags.campaignBonusXp) || 0) + xp;
      H.endGame(st, key === 'R1' ? 'win' : key === 'R2' ? 'lose' : 'resign', sc.resolutions[key].text);
      st.resolution.key = key;
      st.resolution.bonusXp = xp;
      st.resolution.text = sc.resolutions[key].text;
      st.xpAward = xp;
      st.flags.fhvCaptiveOutcome = key === 'R1' ? 'saved' : key === 'R2' ? 'manyLost' : 'allLost';
    }
    function hasToken(st, arr, id) { return arr.some(function (x) { return x.loc === id; }); }
    function removeToken(st, arr, id) {
      for (var i = 0; i < arr.length; i++) if (arr[i].loc === id) { arr.splice(i, 1); return true; }
      return false;
    }
    function tokenAt(st, id) {
      if (hasToken(st, st.flags.lnDecoys, id)) return 'decoy';
      if (hasToken(st, st.flags.lnTraps, id)) return 'trap';
      if (hasToken(st, st.flags.lnBarriers, id)) return 'barrier';
      return null;
    }

    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.hooks.choiceResolved = function (st, payload) {
      var c = st.pendingChoice || {};
      if (!c.id && payload && payload.id) { c = { id: payload.id, data: payload.data, inv: payload.inv }; }
      if (!c.id) return false;
      var choice = String((payload && payload.choice) || c.choice || '');
      st.pendingChoice = null;
      if (c.id === 'lnSetup') {
        var item = (c.data && c.data.item) || {};
        var inv = (st.players || []).find(function (p) { return String(p.id) === String(item.inv); }) || st.inv;
        if (item.kind === 'start') {
          if (st.locations[choice] && st.locations[choice].inPlay !== false) inv.location = choice;
        } else {
          var r = addDefense(st, item.kind, choice);
          if (!r.ok) {
            // 非法选择：保留该步骤，等待重新选择。
            processSetupQueue(st);
            return true;
          }
        }
        st.flags.lnSetupQueue.shift();
        processSetupQueue(st);
        return true;
      }
      if (c.id === 'lnAgendaBack') {
        if (choice === 'trauma') {
          players(st).filter(function (p) { return !p.defeated; }).forEach(function (p) { p.mentalTrauma = (Number(p.mentalTrauma) || 0) + 1; });
          st.flags.campaignMentalTrauma = (Number(st.flags.campaignMentalTrauma) || 0) + 1;
          log(st, '你们带着满心愧疚迎来天亮。每位幸存调查员承受1点精神创伤。');
        } else {
          st.flags.fhvResidentSacrificed = true;
          log(st, '一位居民挡在你们与怪物之间，牺牲了自己。');
        }
        finishNight(st);
        return true;
      }
      if (c.id === 'lnMoveToken') {
        var kind = c.data && c.data.kind, arr = kind === 'barrier' ? st.flags.lnBarriers : kind === 'trap' ? st.flags.lnTraps : st.flags.lnDecoys;
        var tok = (arr || []).find(function (x) { return x.loc !== choice; });
        if (tok && st.locations[choice] && st.locations[choice].inPlay !== false) tok.loc = choice;
        return true;
      }
      if (c.id === 'lnEnemyPeek') {
        var cards = (c.data && c.data.cards) || [];
        if (choice === 'keep') return true;
        var parts = choice.split(':'), code = parts[1], idx = Number(parts[2]) || 0;
        var pos = st.flags.lnEnemyDeck.indexOf(code);
        if (pos >= 0) { st.flags.lnEnemyDeck.splice(pos, 1); st.flags.lnEnemyDiscard.push(code); }
        var remaining = cards.filter(function (x, i) { return i !== idx; });
        offerEnemyPeek(st, remaining);
        return true;
      }
      if (c.id === 'lnEndlessNight') {
        if (choice === 'doom') st.agenda.doom = Math.max(0, (Number(st.agenda.doom) || 0) - 1);
        else if (choice === 'captives') damageCaptives(st, 2);
        else { H.takeDamage(st, inv, 3, { direct: true }); H.takeHorror(st, inv, 3, { direct: true }); }
        return true;
      }
      return false;
    };
    sc.hooks.discoverClue = function (st, p) {
      if (!p || !p.inv || !p.location) return;
      var l = loc(st, p.location.id || p.location);
      if (!l || !l.fieldCode || (Number(l.clues) || 0) > 0) return;
      st.flags.lnFieldDone = st.flags.lnFieldDone || {};
      var code = l.fieldCode;
      if (code === '10636' && !st.flags.lnFieldDone['10636']) {
        st.flags.lnFieldDone['10636'] = true;
        var c = captives(st);
        if (c) { c.health = Math.min(Number(c.maxHealth) || 10, (Number(c.health) || 0) + 2); log(st, '外围农田的最后线索指向病俘的藏身处，病俘治愈2点伤害。'); }
      } else if (code === '10638' && !st.flags.lnFieldDone['10638']) {
        st.flags.lnFieldDone['10638'] = true;
        st.flags.lnBarriers.push({ loc: l.id });
        log(st, '在这片农田架起1个屏障。');
      } else if (code === '10639' && !st.flags.lnFieldDone['10639']) {
        st.flags.lnFieldDone['10639'] = true;
        st.flags.lnTraps.push({ loc: l.id });
        log(st, '在这片农田埋下1个陷阱。');
      } else if (code === '10640' && !st.flags.lnFieldDone['10640']) {
        st.flags.lnFieldDone['10640'] = true;
        st.flags.lnDecoys.push({ loc: l.id });
        log(st, '在这片农田布置1个诱饵。');
      }
    };
    sc.hooks.testResolved = function (st, p) {
      if (!p || !p.inv) return;
      var inv = p.inv;
      if (p.token === 'cultist' && p.success) {
        st.flags.lnBarriers.push({ loc: inv.location });
        log(st, '教徒标记：在' + ((loc(st, inv.location) || {}).name || inv.location) + '放置1个屏障。');
      }
      if (p.token === 'tablet' && !p.success) {
        var e = (st.enemies || []).filter(function (x) { return x && x.health > 0; }).sort(function (a, b) {
          return distance(st, inv.location, a.location) - distance(st, inv.location, b.location);
        })[0];
        if (e) {
          e.exhausted = false; e.location = inv.location; e.engaged = true; e.engagedWith = [inv.id];
          attack(st, e, inv);
          log(st, '石板标记：最近的' + e.name + '重整、移动并攻击。');
        }
      }
      if (p.token === 'elder_thing' && !p.success) {
        var removed = false;
        ['lnBarriers', 'lnDecoys', 'lnTraps'].forEach(function (k) {
          if (removed) return;
          var idx = (st.flags[k] || []).findIndex(function (x) { return x.loc === inv.location; });
          if (idx >= 0) { st.flags[k].splice(idx, 1); removed = true; }
        });
        if (removed) log(st, '古神标记：移除了所在地点的一个屏障、诱饵或陷阱。');
      }
    };
    sc.hooks.doomPlaced = function (st, p) {
      if (st.phase === 'ended' || st.flags.lnNightOver) return;
      if (p && p.noAgenda) return;
      var n = Number(p && p.amount) || 0;
      if (n <= 0) return;
      // 这是“卡牌效果”放置毁灭；自然毁灭仍进入议程。强制改为对病俘造成等量伤害。
      st.agenda.doom = Math.max(0, Number(st.agenda.doom) - n);
      damageCaptives(st, n);
    };
    sc.hooks.mythosPhaseEnd = function (st) {
      if (st.phase === 'ended' || st.flags.lnNightOver || st.flags.lnSetupQueue && st.flags.lnSetupQueue.length) return;
      // 议程强制：毁灭放置后，按玩家顺序每名调查员抽取敌方牌库顶牌。
      players(st).filter(function (x) { return !x.resigned && !x.defeated; }).forEach(function (x) { doEnemyDraw(st, x); });
    };
    sc.hooks.agendaAdvanced = function (st, p) {
      if (!p || !p.terminal || st.flags.lnNightOver) return;
      if (st.pendingChoice) return;
      st.pendingChoice = {
        id: 'lnAgendaBack', inv: st.inv.id, invName: st.inv.name, title: '猛攻：天亮之前',
        text: '调查员队长必须选择一项：每位未被击败的调查员承受1点精神创伤；或牺牲一位由调查员控制的居民。',
        options: [{ key: 'trauma', label: '全员承受1点精神创伤' }, { key: 'resident', label: '牺牲一位居民' }]
      };
    };
    sc.hooks.enemyPhaseEnd = function (st) {
      if (st.phase === 'ended' || st.flags.lnNightOver) return;
      var c = captives(st);
      if (!c || c.health <= 0) return;
      (st.enemies || []).forEach(function (e) {
        if (!e || e.exhausted || e.engaged || e.location !== FH) return;
        var dmg = (Number(e.damage) || 0) + (Number(e.horror) || 0);
        damageCaptives(st, dmg);
      });
    };
    sc.hooks.enterLocation = function (st, p) {
      if (!p || p.to !== L('10634') || st.flags.lnAjax) return;
      st.flags.lnAjax = true;
      st.storyAssets.forEach(function (a) {
        if (a.key === 'lnAjax') { a.location = L('10634'); a.inPlay = true; a.controller = p.inv.id; }
      });
      log(st, '谷仓里的阿贾克斯抬起头。它不占盟友槽，可由同地点调查员取得控制。');
    };
    sc.hooks.roundEnd = function (st) {
      if (st.phase === 'ended' || st.flags.lnNightOver) return;
      (st.flags.lnFire || []).forEach(function (id) {
        var enemies = (st.enemies || []).filter(function (e) { return e.location === id && !e.ignoreFire; });
        enemies.forEach(function (x) { if (x && x.health > 0) H.damageEnemy(st, x, 1); });
        (st.players || []).filter(function (p) { return !p.defeated && p.location === id; }).forEach(function (p) {
          H.takeDamage(st, p, 1, { direct: true });
          (p.assets || []).forEach(function (a) { if (a && Number(a.health) > 0) a.health = Number(a.health) - 1; });
        });
        var c = captives(st);
        if (c && c.location === id && c.health > 0) damageCaptives(st, 1);
      });
      (st.enemies || []).forEach(function (e) {
        if (e && e.noReadyRound === st.round) { e.noAutoReady = false; e.noReadyRound = null; }
      });
    };

    sc.shroudModifier = function (st, inv, l, base) {
      if (!l) return base;
      if (l.id === L('10633') && hasToken(st, st.flags.lnDecoys, l.id)) return base - 2;
      return base;
    };
    if (E.registerHook) E.registerHook('enemyStatModifiers', function (st, p) {
      if (st.scenario !== 'oa_10626' || !p || !p.enemy) return;
      if (p.enemy.location === L('10633')) { p.fight += 1; p.evade += 1; }
      if (p.enemy.location === L('10634')) p.damage = (Number(p.damage) || 0) + 1;
    });
    sc.modifyEnemyDamage = function (st, inv, e, dmg) {
      if (!e || !e.damageCap) return dmg;
      return Math.min(1, dmg);
    };

    E.registerHook && E.registerHook('enemyWouldMove', function (st, req) {
      if (st.scenario !== 'oa_10626' || !req || !req.enemy) return;
      var e = req.enemy;
      if (e.ignoreBarrier || e.cardId === '10643') return;
      if (hasToken(st, st.flags.lnBarriers, req.from) || hasToken(st, st.flags.lnBarriers, req.to)) {
        var id = hasToken(st, st.flags.lnBarriers, req.from) ? req.from : req.to;
        removeToken(st, st.flags.lnBarriers, id);
        req.blocked = true;
        log(st, '屏障挡住了' + e.name + '，屏障被撞碎。');
      }
    });
    E.registerHook && E.registerHook('enemyEnterLocation', function (st, p) {
      if (st.scenario !== 'oa_10626' || !p || !p.enemy) return;
      var e = p.enemy, id = p.to;
      if (hasToken(st, st.flags.lnDecoys, id) && !e.ignoreDecoy && e.cardId !== '10643') {
        removeToken(st, st.flags.lnDecoys, id);
        H.damageEnemy(st, e, 1);
        e.engaged = false; e.engagedWith = []; e.exhausted = true; e.noAutoReady = true; e.noReadyRound = st.round;
        log(st, '诱饵引开了' + e.name + '，它被钉在原地。');
      }
      if (hasToken(st, st.flags.lnTraps, id) && !e.ignoreTrap) {
        removeToken(st, st.flags.lnTraps, id);
        H.damageEnemy(st, e, 2);
        log(st, '陷阱咬住了' + e.name + '。');
      }
      if (id === L('10632')) { e.health = Math.min(e.maxHealth, (Number(e.health) || 0) + 1); log(st, '葡萄园让' + e.name + '恢复了1点生命。'); }
    });
    E.registerHook && E.registerHook('enemyDefeated', function (st, p) {
      if (st.scenario !== 'oa_10626' || !p || !p.enemy) return;
      var code = String(p.enemy.cardId || '');
      if (/^1064[3-8]/.test(code)) {
        st.flags.lnEnemyDiscard = st.flags.lnEnemyDiscard || [];
        st.flags.lnEnemyDiscard.push(code);
      }
    });
    E.registerHook && E.registerHook('enemyAttacked', function (st, req) {
      if (st.scenario !== 'oa_10626' || !req || !req.enemy) return;
      if (/10645/.test(req.enemy.cardId || '') && req.enemy.health > 0) req.enemy.health = Math.min(req.enemy.maxHealth, req.enemy.health + 1);
    });
    E.registerHook && E.registerHook('enemyWouldAttack', function (st, p) {
      if (st.scenario !== 'oa_10626' || !p || !p.enemy) return;
      if (p.enemy.location === FH && !p.enemy.engaged && p.enemy.exhausted === false && p.target) {
        p.cancel = true;
        var c = captives(st);
        if (c && c.health > 0) damageCaptives(st, (Number(p.enemy.damage) || 0) + (Number(p.enemy.horror) || 0));
      }
    });

    sc.locationAbilitiesFor = function (st, l, inv) {
      var list = []; if (!l) return list;
      if (l.id === FH) {
        list.push({
          label: '快速：花费每名调查员1资源，移动到连接地点', cost: 0,
          can: function (s, iv) { return (Number(iv.resources) || 0) >= Math.max(1, s.players.length) ? '' : '资源不足'; },
          use: function (s, iv) {
            var cost = Math.max(1, s.players.length);
            if ((Number(iv.resources) || 0) < cost) return { ok: false, msg: '资源不足' };
            var to = (l.links || [])[0]; if (!to) return { ok: false, msg: '没有连接地点' };
            iv.resources -= cost;
            if (H.moveInvestigator) H.moveInvestigator(s, iv, to);
            else iv.location = to;
            return { text: '你们举着灯离开农舍，走进' + loc(s, to).name };
          }
        });
        list.push({
          label: '行动：从标记池获得1条线索（每组每轮一次）', cost: 1,
          can: function (s) { return s.flags.lnPoolRound === s.round ? '本轮已经获得过' : ''; },
          use: function (s, iv) { if (s.flags.lnPoolRound === s.round) return { ok: false, msg: '本轮已经获得过' }; s.flags.lnPoolRound = s.round; H.gainClues ? H.gainClues(s, iv, 1) : iv.clues = (Number(iv.clues) || 0) + 1; return { text: '你们从标记池获得1条线索' }; }
        });
      }
      if (l.id === L('10631') || l.id === L('10633')) {
        list.push({
          label: '行动：抽1张放置一边的“着火了！”，并洗1张进遭遇牌库（每轮一次）', cost: 1,
          can: function (s) { return (s.flags.lnFireSetAside || 0) > 0 ? ((s.flags.lnFireRound || {})[l.id] === s.round ? '本轮已经抽过' : '') : '放置一边的“着火了！”已经用完'; },
          use: function (s) {
            if (!(s.flags.lnFireSetAside || 0)) return { ok: false, msg: '没有可抽的“着火了！”' };
            s.flags.lnFireRound = s.flags.lnFireRound || {};
            if (s.flags.lnFireRound[l.id] === s.round) return { ok: false, msg: '本轮已经抽过' };
            s.flags.lnFireRound[l.id] = s.round;
            s.flags.lnFireSetAside -= 1;
            s.flags.lnFire.push(l.id);
            s.encounter.deck.push('oa_t_fire');
            s.encounter.deck.sort(function () { return rng() - 0.5; });
            log(s, '火焰从' + l.name + '里窜起，另一张“着火了！”被洗进遭遇牌库。');
            return { text: '“着火了！”已附着在' + l.name };
          }
        });
      }
      if (l.id === L('10632')) list.push({
        label: '快速：与葡萄园的敌人交战（每回合一次）', cost: 0,
        can: function (s) { return s.flags.lnGrapeTurn === (s.round + ':' + inv.id) ? '本回合已经交战过' : ''; },
        use: function (s, iv) { if (s.flags.lnGrapeTurn === (s.round + ':' + iv.id)) return { ok: false, msg: '本回合已经交战过' }; var e = (s.enemies || []).find(function (x) { return x.location === l.id && !x.defeated && x.health > 0; }); if (!e) return { ok: false, msg: '这里没有敌人' }; s.flags.lnGrapeTurn = s.round + ':' + iv.id; e.engaged = true; e.engagedWith = [iv.id]; iv.engagedWith = iv.engagedWith || []; iv.engagedWith.push(e.id); return { text: '你与' + e.name + '交战' }; }
      });
      if (st.flags.lnFire.indexOf(l.id) >= 0) list.push({ label: '行动：敏捷(4)扑灭着火了！', cost: 1, use: function (s, iv) { return H.runTestThen(s, 'agility', 4, rng, { inv: iv }, function (ok) { if (ok) { s.flags.lnFire = s.flags.lnFire.filter(function (x) { return x !== l.id; }); return { text: '火焰被扑灭' }; } return { text: '火势未减' }; }); } });
      if (l.id !== FH && st.flags.lnNightOver === false) {
        list.push({ label: '快速：花费1条线索，在此放置屏障', cost: 0, can: function (s, iv) { return (Number(iv.clues) || 0) >= 1 ? '' : '需要1条线索'; }, use: function (s, iv) { var r = addDefense(s, 'barrier', l.id); if (!r.ok) return { ok: false, msg: r.msg }; iv.clues -= 1; return { text: r.text }; } });
        list.push({ label: '快速：花费1条线索，在此放置诱饵', cost: 0, can: function (s, iv) { return (Number(iv.clues) || 0) >= 1 ? (hasToken(s, s.flags.lnDecoys, l.id) ? '此处已有诱饵' : '') : '需要1条线索'; }, use: function (s, iv) { var r = addDefense(s, 'decoy', l.id); if (!r.ok) return { ok: false, msg: r.msg }; iv.clues -= 1; return { text: r.text }; } });
        list.push({ label: '快速：花费1条线索，在此放置陷阱', cost: 0, can: function (s, iv) { return (Number(iv.clues) || 0) >= 1 ? (hasToken(s, s.flags.lnTraps, l.id) ? '此处已有陷阱' : '') : '需要1条线索'; }, use: function (s, iv) { var r = addDefense(s, 'trap', l.id); if (!r.ok) return { ok: false, msg: r.msg }; iv.clues -= 1; return { text: r.text }; } });
      }
      if (l.id === L('10635') && hasToken(st, st.flags.lnTraps, l.id)) {
        list.push({
          label: '快速：牧场有陷阱，移动到连接地点', cost: 0,
          use: function (s, iv) { var to = (l.links || [])[0]; if (!to) return { ok: false, msg: '没有连接地点' }; if (H.moveInvestigator) H.moveInvestigator(s, iv, to); else iv.location = to; return { text: '你借牧场陷阱的掩护转移了' }; }
        });
      }
      var code = l.fieldCode;
      if (code === '10636') {
        list.push({
          label: '行动：把一个敌人移到连接地点（每组每局一次）', cost: 1,
          can: function (s) { return s.flags.lnField36Used ? '本局已经使用过' : ''; },
          use: function (s) { if (s.flags.lnField36Used) return { ok: false, msg: '本局已经使用过' }; var e = (s.enemies || []).find(function (x) { return x.location === l.id; }); if (!e) return { ok: false, msg: '这里没有敌人' }; var to = (l.links || [])[0]; if (!to) return { ok: false, msg: '没有连接地点' }; s.flags.lnField36Used = true; e.location = to; return { text: e.name + '被赶到了' + loc(s, to).name }; }
        });
      }
      if (code === '10637') {
        list.push({
          label: '快速：查看敌方牌库顶，弃掉任意数量（每组每局一次）', cost: 0,
          can: function (s) { return s.flags.lnField37Used ? '本局已经使用过' : ''; },
          use: function (s) {
            if (s.flags.lnField37Used) return { ok: false, msg: '本局已经使用过' };
            s.flags.lnField37Used = true;
            var n = Math.max(1, (s.players || []).length);
            var cards = (s.flags.lnEnemyDeck || []).slice(0, n);
            offerEnemyPeek(s, cards);
            return { text: '你们看清了黑暗里逼近的东西' };
          }
        });
      }
      if (code === '10638' || code === '10639' || code === '10640') {
        var kind = code === '10638' ? 'barrier' : code === '10639' ? 'trap' : 'decoy';
        var flag = 'lnMove' + kind + 'Round';
        list.push({
          label: '快速：移动任意' + (kind === 'barrier' ? '屏障' : kind === 'trap' ? '陷阱' : '诱饵') + '到另一地点（每回合一次）', cost: 0,
          can: function (s) { return (kind === 'barrier' ? s.flags.lnBarriers : kind === 'trap' ? s.flags.lnTraps : s.flags.lnDecoys).length ? (s.flags[flag] === s.round ? '本回合已经移动过' : '') : '场上没有该类标记'; },
          use: function (s, iv) {
            if (s.flags[flag] === s.round) return { ok: false, msg: '本回合已经移动过' };
            var arr = kind === 'barrier' ? s.flags.lnBarriers : kind === 'trap' ? s.flags.lnTraps : s.flags.lnDecoys;
            if (!arr.length) return { ok: false, msg: '场上没有该类标记' };
            s.flags[flag] = s.round;
            offerMoveToken(s, kind, iv);
            return { text: '选择要移动到的地点' };
          }
        });
      }
      if (l.id === L('10630')) list.push({ label: '行动：撤退；若全员撤退则(→R3)', cost: 1, use: function (s, iv) { iv.resigned = true; log(s, iv.name + '撤出农舍。'); if (H.checkAct) H.checkAct(s); if (alive(s).length === 0) finishNight(s, 'R3'); return { text: '你撤退了' }; } });
      return list;
    };

    E.registerEncounterEffect && E.registerEncounterEffect('lnEndlessNight', function (st, card, r, inv) {
      st.pendingChoice = {
        id: 'lnEndlessNight', inv: inv.id, invName: inv.name, title: '无尽夜晚',
        text: '险境。选择一项：从议程移除1个毁灭；对病俘造成2点伤害；或承受3点直接伤害与3点直接恐惧。',
        options: [{ key: 'doom', label: '移除1个毁灭' }, { key: 'captives', label: '病俘受2点伤害' }, { key: 'self', label: '承受3伤害与3恐惧' }]
      };
    });
    E.registerEncounterEffect && E.registerEncounterEffect('lnIncursion', function (st, card, r, inv) {
      var doom = Number(st.agenda.doom) || 0;
      test(st, inv, 'agi', Math.ceil(doom / 2), function (ok, res) {
        if (ok) return;
        var failBy = Math.max(1, Math.ceil(doom / 2) - (Number(res && res.total) || 0));
        var muts = (st.enemies || []).filter(function (e) {
          return e && e.health > 0 && e.cardId !== '10643' && /^1064[4-8]/.test(e.cardId || '');
        }).sort(function (a, b) { return distance(st, FH, a.location) - distance(st, FH, b.location); });
        for (var i = 0; i < failBy && i < muts.length; i++) {
          var e = muts[i];
          if (!e) continue;
          e.exhausted = false; e.location = inv.location; e.engaged = true; e.engagedWith = [inv.id];
          attack(st, e, inv);
          log(st, e.name + '应声从黑暗里冲出，扑向' + inv.name + '。');
        }
      });
    });
    E.registerEncounterEffect && E.registerEncounterEffect('lnFire', function (st, card, r, inv) {
      var near = nearest(st, inv.location, function (l) {
        return l && l.inPlay !== false && (st.flags.lnFire || []).indexOf(l.id) < 0;
      });
      var target = near ? near.id : inv.location;
      st.flags.lnFire.push(target);
      log(st, '着火了！火焰附着在' + (loc(st, target) ? loc(st, target).name : target) + '。');
    });
    sc.encounters = [
      { key: 'oa_t_10626_10649', name: '无尽夜晚', effect: 'lnEndlessNight', peril: true, text: '险境。选择一项：从议程移除1个毁灭；对病俘造成2点伤害；或承受3点直接伤害与3点直接恐惧。' },
      { key: 'oa_t_10626_10650', name: '入侵', effect: 'lnIncursion', text: '敏捷(X=毁灭一半)：每差1点，依次重整离农庄最近的突变敌人并令其移动交战攻击。' },
      { key: 'oa_t_fire', name: '着火了！', effect: 'lnFire', text: '显现：附着到最近没有火焰的地点。回合结束时此地每张有生命的卡受到1点直接伤害。行动：敏捷(4)丢弃。' }
    ];
  })();
})();

/* 页面剧本菜单元数据：三章已手工化，不再显示“自动生成/近似”。 */
(function applyFhvMenuMeta() {
  var SC = (window.ArkhamEngine && window.ArkhamEngine.SCENARIOS) || {};
  var meta = {
    oa_10605: {
      startLabel: '走进微光林地',
      how: '按官方战役指南第34–39页与卡面手工化：荧光草地/迷路开局、树林四向铺场、黑暗等级、追击区、全部14张遭遇牌、罗莎与伯蒂、两幕与结局12/13个树林位。'
    },
    oa_10626: {
      startLabel: '守住农舍',
      how: '按官方战役指南第50页与卡面手工化：农场与四向农田、独立敌方牌库、屏障/诱饵/陷阱、着火了！与病俘结局均已接入。'
    }
  };
  Object.keys(meta).forEach(function (id) {
    var sc = SC[id]; if (!sc) return;
    Object.assign(sc, meta[id], { fidelity: 'manual', campaign: 'The Feast of Hemlock Vale · 官方剧本' });
  });
})();
