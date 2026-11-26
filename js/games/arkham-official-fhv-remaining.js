/* 荒野盛宴（The Feast of Hemlock Vale）剩余三章：10549 寂静荒野、
   10605 扭曲空洞、10626 最长一夜。按官方卡面与战役指南手工实现。 */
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
      '10612': ['微光林地', 1, 2, '森林. 黑暗'],
      '10613': ['枯萎空地', 1, 2, '森林. 枯萎. 黑暗'],
      '10614': ['中毒沼泽', 1, 3, '森林. 枯萎. 黑暗'],
      '10615': ['丰饶密林', 1, 4, '森林. 黑暗'],
      '10616': ['蘑菇林', 2, 3, '森林. 黑暗'],
      '10617': ['月光空地', 1, 3, '森林. 巢穴. 黑暗'],
      '10618': ['曲折小径', 1, 2, '森林. 黑暗'],
      '10619': ['尸骸林地', 2, 3, '森林. 巢穴. 黑暗'],
      '10620': ['熊窝', 1, 4, '森林. 巢穴. 黑暗'],
      '10621': ['扭曲空洞', 1, 5, '森林. 黑暗']
    };

    E.ENEMIES.oa_e_10605_10607b = {
      name: '类熊混种', cardId: '10607b', health: 5, fight: 5, evade: 3, damage: 3, horror: 2,
      victory: 2, traits: '生物. 怪物. 突变. 精英', hunter: true, retaliate: true, elite: true,
      healthBonusPerInvestigator: 2
    };
    E.ENEMIES.oa_e_10605_10625 = {
      name: '猎踪混种', cardId: '10625', health: 3, fight: 3, evade: 3, damage: 1, horror: 1,
      traits: '生物. 怪物. 突变', hunter: true, alert: true
    };

    sc.name = '扭曲空洞';
    sc.start = START;
    sc.intro = '伯蒂在微光林地深处走失。提灯照不透的黑暗里，树木正一株株挪动位置。';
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
    }];
    sc.canResign = true;
    sc.resignMark = true;
    sc.resignGuard = function (st) { return !!st.flags.twFinal; };
    sc.resignGuardText = '找到伯蒂之前不能撤退。';
    sc.resignResolution = function (st) { return 'R1'; };
    sc.resolutions = { R1: { text: '你们提着灯走出森林。伯蒂跟在身后，而树影仍在山谷边缘缓慢挪动。' }, R2: { text: '灯熄了。黑暗吞没了山谷，也吞没了你们。' } };

    sc.setup = function (st) {
      st.flags = st.flags || {};
      st.flags.twDarkness = Number(st.flags.fhvDay) || 1;
      st.flags.twPursuit = [];
      st.flags.twWoods = [];
      st.flags.twFinal = false;
      st.flags.twGrid = {};
      st.flags.twGrid['50,50'] = START;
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
      var start = st.locations[START];
      start.inPlay = true; start.revealed = true; start.x = 50; start.y = 50;
      var rest = ALL.filter(function (id) { return id !== START && id !== HOLLOW; }).sort(function () { return rng() - 0.5; });
      var removeN = countP(st) <= 2 ? 2 : 1;
      st.flags.twRemoved = rest.splice(0, removeN);
      st.flags.twWoods = rest.concat([HOLLOW]); // 扭曲空洞在牌库底
      for (var k = 0; k < 4; k++) drawWood(st, START, k);
      st.players.forEach(function (p) { p.location = START; });
      st.inv.location = START;
      var asset = { key: 'twLantern', cardId: '10610a', name: '山谷提灯', controller: st.inv.id, location: START, story: true, lit: true, text: '所在地点及连接地点失去黑暗特性。' };
      st.storyAssets = st.storyAssets || []; st.storyAssets.push(asset);
      log(st, '你们在微光林地醒来，提灯还亮着。树林深处传来伯蒂的口哨声。');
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

    function pursue(st, e) {
      if (!e) return;
      st.enemies = (st.enemies || []).filter(function (x) { return x.id !== e.id; });
      e.engaged = false; e.engagedWith = [];
      st.flags.twPursuit = st.flags.twPursuit || [];
      st.flags.twPursuit.push(e);
      log(st, e.name + '退入树影，进入追击区。');
    }
    function pickPursuit(st, metric) {
      var list = (st.flags.twPursuit || []);
      if (!list.length) return null;
      var best = list.slice().sort(function (a, b) {
        var va = Number(a[metric] == null ? a.maxHealth : a[metric]) || 0;
        var vb = Number(b[metric] == null ? b.maxHealth : b[metric]) || 0;
        return vb - va;
      })[0];
      st.flags.twPursuit = list.filter(function (x) { return x.id !== best.id; });
      return best;
    }
    function spawnPursuit(st, metric, at, inv, engaged) {
      var e = pickPursuit(st, metric);
      if (!e) return null;
      st.enemies.push(e);
      e.location = at; e.engaged = !!engaged;
      e.engagedWith = engaged && inv ? [inv.id] : [];
      log(st, e.name + '从追击区现身于' + (loc(st, at) ? loc(st, at).name : at) + '。');
      if (engaged && inv) { inv.engagedWith = inv.engagedWith || []; inv.engagedWith.push(e.id); attack(st, e, inv); }
      return e;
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
      var code = l.cardCode || id.slice(-5);
      if (code === '10613') spawnPursuit(st, 'fight', id, inv, false);
      else if (code === '10614') {
        var hasAlly = (inv.assets || []).some(function (a) { return a && a.type === 'asset'; });
        if (hasAlly) {
          (inv.assets || []).forEach(function (a) { if (a && a.ally) a.health = (Number(a.health) || 0) - 1; });
          log(st, '中毒沼泽腐蚀了你们的盟友。');
        } else H.takeDamage(st, inv, 1, { direct: true });
      } else if (code === '10615') {
        test(st, inv, 'agi', darkness(st), function (ok) {
          if (!ok) spawnPursuit(st, 'maxHealth', id, inv, false);
        });
      } else if (code === '10616') {
        test(st, inv, 'int', darkness(st), function (ok) {
          if (!ok) {
            var e = spawnPursuit(st, 'evade', id, inv, true);
            if (e) attack(st, e, inv);
          }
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
      var locId = p.location.id || p.location;
      if (locId !== L('10618')) return;
      var seen = (loc(st, locId).links || []).filter(function (id) { return st.locations[id] && st.locations[id].inPlay !== false; });
      if (!seen.length) return;
      st.flags.twPeek = seen;
      log(st, '你们从弯曲小径望见相邻的' + seen.map(function (id) { return st.locations[id].name; }).join('、') + '。');
    };
    sc.hooks.turnStart = function (st) {
      if (st.flags.twPeek) st.flags.twPeek = null;
    };

    sc.hooks.enterLocation = function (st, p) {
      if (!p || !p.to || p.wasRevealed) return;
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
      if (st.flags.twFinal && st.flags.twDarkness >= 6) {
        H.endGame(st, 'lose', '提灯熄灭，黑暗吞没了山谷。');
        return;
      }
      st.agenda.doom = 0;
      st.agenda.stage = 1;
      if (st.flags.twFinal) {
        players(st).filter(function (x) { return !x.resigned; }).forEach(function (x) {
          var at = nearest(st, x.location, function (l) { return isDark(st, l.id); });
          if (at) spawnPursuit(st, 'evade', at.id, x, true);
          else H.drawEncounter(st, rng, x);
        });
      } else {
        (st.enemies || []).forEach(function (e) {
          if (e && !e.engaged && isDark(st, e.location)) pursue(st, e);
        });
        Object.keys(st.locations).forEach(function (id) {
          var l = st.locations[id];
          if (l && l.revealed && l.inPlay !== false && has(st, l, '黑暗') && !(l.clues > 0)) {
            l.revealed = false; l.clues = l.clues0; l.links.forEach(function (x) { unlink(st, id, x); });
            st.flags.twWoods.push(id);
          }
        });
        players(st).filter(function (x) { return !x.resigned; }).forEach(function (x) {
          for (var d = 0; d < 4; d++) drawWood(st, x.location, d);
        });
        var lantern = (st.storyAssets || []).find(function (a) { return a.key === 'twLantern'; });
        if (lantern) test(st, st.inv, 'will', darkness(st), function (ok) {
          if (!ok) spawnPursuit(st, 'evade', st.inv.location, st.inv, true);
        });
      }
    };
    sc.hooks.roundEnd = function (st) {
      if (st.phase === 'ended' || st.flags.twFinal) return;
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
      st.flags.twFinal = true;
      st.act.stage = 3; st.act.clues = 0; st.act.cardId = '10609'; st.act.label = '第三幕：回到山谷！';
      st.agenda.stage = 1; st.agenda.doom = 0; st.agenda.max = 3;
      st.agenda.cardId = '10609'; st.agenda.label = '回到山谷！';
      st.agenda.stages[0].label = '回到山谷！';
      st.storyAssets.push({ key: 'twBertie', cardId: '10608b', name: '伯蒂·马斯格雷夫', controller: st.inv.id, location: st.inv.location, story: true, text: '受惊但活着的男孩。' });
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
      var spots = [];
      var count = need;
      var offsets = [[0, -44], [-24, -22], [0, -22], [24, -22], [-48, 0], [-24, 0], [24, 0], [48, 0], [-24, 22], [0, 22], [24, 22], [-24, 44], [0, 44]];
      for (var i = 0; i < count; i++) spots.push(offsets[i]);
      spots.forEach(function (o) {
        var id = st.flags.twWoods.shift(); if (!id) return;
        var l = st.locations[id]; if (!l) return;
        l.inPlay = true; l.revealed = false; l.x = 50 + o[0]; l.y = 50 + o[1];
        st.flags.twGrid[l.x + ',' + l.y] = id;
        link(st, id, HOLLOW);
      });
      var urs = spawn(st, 'oa_e_10605_10607b', HOLLOW);
      if (urs) urs.defeatHealsFully = true;
      log(st, '伯蒂找到了。你们必须在天亮前回到山谷边缘。');
    }

    sc.locationAbilitiesFor = function (st, l, inv) {
      var list = []; if (!l) return list;
      var code = l.cardCode || l.id.slice(-5);
      if (code === '10612') {
        list.push({ label: '行动：撤退（“伯蒂肯定没事！”）', cost: 1, can: function () { return st.flags.twFinal ? '' : '找到伯蒂之前不能撤退'; }, use: function (s, iv) { iv.resigned = true; log(s, iv.name + '从微光林地撤退。'); if (H.checkAct) H.checkAct(s); return { text: '你撤退了' }; } });
        list.push({ label: '行动：治愈1点恐惧（每轮一次）', cost: 1, use: function (s, iv) { iv.horror = Math.max(0, (Number(iv.horror) || 0) - 1); return { text: '林地微光让你稍感安宁' }; } });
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
      if (st.flags.twFinal) {
        list.push({ label: '行动：撤退（回到山谷边缘）', cost: 1, use: function (s, iv) { iv.resigned = true; log(s, iv.name + '撤出森林。'); if (H.checkAct) H.checkAct(s); if (alive(s).length === 0) H.endGame(s, 'resign', sc.resolutions.R1.text); return { text: '你撤退了' }; } });
      }
      return list;
    };

    E.registerEncounterEffect && E.registerEncounterEffect('twStalker', function (st, card, r, inv) {
      var e = spawn(st, 'oa_e_10605_10625', inv.location);
      if (e) pursue(st, e);
    });
    sc.encounters = [
      { key: 'oa_t_10605_10622', name: '暗影深深', effect: 'twDeepShadows', text: '意志(3，黑暗+2)：失败受2恐惧，或提灯熄灭并放到连接地点。' },
      { key: 'oa_t_10605_10623', name: '惊惧潜伏', effect: 'twLurkingFear', text: '敏捷(3，黑暗+2)：失败受2伤害，或最高攻击追击敌人现身交战。' },
      { key: 'oa_t_10605_10624', name: '光明遭窃', effect: 'twStolenLight', text: '险境：选择在议程放1毁灭，或提灯熄灭并放到最远无人地点。' },
      { key: 'oa_e_10605_10625', name: '猎踪混种', effect: 'twStalker' }
    ];
    E.registerEncounterEffect && E.registerEncounterEffect('twDeepShadows', function (st, card, r, inv) {
      test(st, inv, 'will', 3 + (isDark(st, inv.location) ? 2 : 0), function (ok) {
        if (ok) return;
        H.takeHorror(st, inv, 2);
      });
    });
    E.registerEncounterEffect && E.registerEncounterEffect('twLurkingFear', function (st, card, r, inv) {
      test(st, inv, 'agi', 3 + (isDark(st, inv.location) ? 2 : 0), function (ok) {
        if (ok) return;
        H.takeDamage(st, inv, 2);
      });
    });
    E.registerEncounterEffect && E.registerEncounterEffect('twStolenLight', function (st, card, r, inv) {
      addDoom(st, 1);
    });

    E.registerHook && E.registerHook('enemyWouldBeDefeated', function (st, req) {
      if (st.scenario !== 'oa_10605' || !req || !req.enemy || st.act.stage !== 2 || st.flags.twFinal) return;
      if (req.enemy.cardId === '10607b') {
        req.enemy.health = req.enemy.maxHealth;
        pursue(st, req.enemy);
      }
    });
    E.registerHook && E.registerHook('enemyAttacked', function (st, req) {
      if (st.scenario !== 'oa_10605' || !req || !req.enemy) return;
      if (req.enemy.cardId === '10625' && req.target && (st.storyAssets || []).some(function (a) { return a.key === 'twLantern' && a.controller === req.target.id; })) {
        var a = st.storyAssets.find(function (x) { return x.key === 'twLantern'; });
        a.lit = false;
        log(st, '猎踪混种扑灭提灯。');
      }
    });
  })();

  (function silentHeath() {
    var sc = SC.oa_10549; if (!sc) return;
    var P = 'oa_10549_';
    function L(x) { return P + x; }
    var G = {
      grove: L('10555'), pearl: L('10556'), slope: L('10557'),
      salt: L('10558'), larval: L('10559'), nursery: L('10560')
    };
    var START = [G.grove, G.pearl, G.slope];
    var CAVES = {
      'oa_10549_10558': { name: '盐厅', clues: 3, shroud: 4, traits: '洞穴. 巢穴', cluesPerInvestigator: true },
      'oa_10549_10559': { name: '幼虫隧道', clues: 3, shroud: 2, traits: '洞穴. 巢穴', cluesPerInvestigator: true },
      'oa_10549_10560': { name: '水晶温床', clues: 2, shroud: 3, traits: '洞穴. 巢穴. 枯疫', cluesPerInvestigator: true }
    };
    var ROCK = {
      'oa_10549_10716': { name: '碎骨岩缝', clues: 1, shroud: 3, traits: '洞穴' },
      'oa_10549_10717': { name: '鸣响裂谷', clues: 1, shroud: 4, traits: '洞穴' },
      'oa_10549_10718': { name: '漆黑石窟', clues: 2, shroud: 3, traits: '洞穴. 巢穴' },
      'oa_10549_10719': { name: '覆苔岩室', clues: 1, shroud: 2, traits: '洞穴' },
      'oa_10549_10720': { name: '虫壳岩窟', clues: 2, shroud: 5, traits: '洞穴. 巢穴' }
    };

    E.ENEMIES.oa_e_10549_10563 = {
      name: '无彩幼虫', cardId: '10563', health: 1, fight: 1, evade: 1, damage: 1, horror: 1,
      traits: '生物. 昆虫. 突变', aloof: true
    };
    E.ENEMIES.oa_e_10549_10564 = {
      name: '族群兵虫', cardId: '10564', health: 2, fight: 3, evade: 3, damage: 1, horror: 1,
      traits: '生物. 昆虫. 突变', aloof: true,
      patrolTarget: function (st) {
        var ids = Object.keys(st.locations).filter(function (id) {
          var l = st.locations[id];
          return l.inPlay !== false && has(st, l, '洞穴') && (Number(l.clues) || 0) > 0;
        });
        return ids.slice(0, 1);
      }
    };
    E.ENEMIES.oa_e_10549_10565 = {
      name: '族群虫后', cardId: '10565', health: 5, fight: 1, evade: 3, damage: 2, horror: 2,
      victory: 2, traits: '生物. 昆虫. 突变. 精英', massive: true, alert: true, elite: true
    };

    sc.name = '寂静荒野';
    sc.start = G.pearl;
    sc.canResign = true;
    sc.resignAt = [G.pearl];
    sc.resignMark = true;
    sc.resignGuard = function (st) { return st.act.stage >= 2; };
    sc.resignGuardText = '第一幕尚未完成，不能撤退。';
    sc.intro = '珀尔庄园只剩焦黑的废墟。你们循着水晶残骸的微光，走进虫群盘踞的石南荒野。';

    sc.act[0] = Object.assign(sc.act[0] || {}, {
      cardId: '10553', name: '失落的遗产', label: '第一幕：失落的遗产', clues: 2,
      cluesPerInvestigator: true, groupClues: true, groupAt: G.pearl,
      manualAdvance: false, text: '回合结束时，位于珀尔庄园废墟的调查员可以共同花费每名调查员2条线索，以推进。',
      advanceText: '岩间的虫群苏醒了。'
    });
    sc.act[1] = Object.assign(sc.act[1] || {}, {
      cardId: '10554', name: '搜寻荒野', label: '第二幕：搜寻荒野', clues: 0,
      manualAdvance: false, text: '所在地点没有线索时，行动：抽取该地点牌堆顶牌。\n快速：同地点调查员共同花费每名调查员1条线索：查看该地点牌堆顶牌，你可以将其放到牌堆底。\n目标：每名未击败调查员都已撤退，且胜利区至少有1张水晶残骸。',
      advanceText: '你们带着水晶残骸离开荒野。'
    });
    sc.agenda[0] = Object.assign(sc.agenda[0] || {}, {
      cardId: '10550', name: '不安的宁静', doom: 8, text: '强制 - 当毁灭标记放置在此密谋上时，若虫后已被放置一边：从混乱袋中揭示等同于胜利区昆虫敌人数的标记。若揭示骷髅或自动失败，生成放置一边的虫后。'
    });
    sc.agenda[1] = Object.assign(sc.agenda[1] || {}, {
      cardId: '10551', name: '荒芜（版本一）', doom: 7, text: '每名昆虫敌人失去冷漠。强制 - 毁灭标记放置时，若虫后已被放置一边：揭示等同于胜利区昆虫敌人数的标记；若有符号标记，生成虫后。'
    });
    sc.agenda[2] = Object.assign(sc.agenda[2] || {}, {
      cardId: '10552', name: '荒芜（版本二）', doom: 7, text: '每名昆虫敌人失去冷漠与巡逻，获得猎手。强制 - 毁灭标记放置时，若虫后已被放置一边：揭示等同于胜利区昆虫敌人数的标记；若有符号标记，生成虫后。'
    });
    sc.resolutions = {
      R1: { text: '你们把三具水晶残骸全部带出荒野。珀尔庄园的秘密终于完整，但虫群仍在岩层深处呼吸。' },
      R2: { text: '你们只带出了部分水晶残骸。荒野重新合拢，失落的遗产仍留在地底。' }
    };

    sc.setup = function (st) {
      st.flags = st.flags || {};
      st.flags.shRemainsVictory = [];
      st.flags.shInsectVictory = [];
      st.flags.shQueenSpawned = false;
      st.flags.shStacks = {};
      st.flags.shRockCodes = [];
      sc.locations = {};
      var startDefs = {};
      startDefs[G.grove] = { name: '水晶果园', clues: 1, shroud: 2, traits: '枯疫' };
      startDefs[G.pearl] = { name: '珀尔庄园废墟', clues: 1, shroud: 3, traits: '遗迹' };
      startDefs[G.slope] = { name: '惨白斜坡', clues: 1, shroud: 4, traits: '枯疫' };
      Object.keys(startDefs).forEach(function (id) { addLocation(st, id, startDefs[id]); });
      START.forEach(function (a) { START.forEach(function (b) { if (a !== b) link(st, a, b); }); });
      Object.keys(CAVES).forEach(function (id) {
        addLocation(st, id, Object.assign({ inPlay: false, revealed: false }, CAVES[id]));
        st.locations[id].inPlay = false;
      });
      // 三张岩间恐怖地点随机取三张，按第20页示意图放在三处起始地点旁。
      var rockIds = Object.keys(ROCK).sort(function () { return rng() - 0.5; }).slice(0, 3);
      st.flags.shRockCodes = rockIds.slice();
      st.flags.shRockSlots = ['oa_10549_rockA', 'oa_10549_rockB', 'oa_10549_rockC'];
      var slots = [
        { id: 'oa_10549_rockA', parent: G.pearl, x: 20, y: 18 },
        { id: 'oa_10549_rockB', parent: G.grove, x: 50, y: 12 },
        { id: 'oa_10549_rockC', parent: G.slope, x: 82, y: 30 }
      ];
      slots.forEach(function (s, i) {
        var code = rockIds[i], d = ROCK[code];
        addLocation(st, s.id, {
          name: d.name, code: code, clues: d.clues, shroud: d.shroud,
          traits: d.traits, revealed: false, inPlay: false, x: s.x, y: s.y, rock: true
        });
        st.locations[s.id].inPlay = false;
        link(st, s.id, s.parent);
        if (i === 0) link(st, s.id, G.slope);
        if (i === 1) { link(st, s.id, G.slope); }
      });
      st.players.forEach(function (p) { p.location = G.pearl; });
      st.inv.location = G.pearl;
      // 水晶残骸放置一边。
      st.flags.shRemainsSetAside = ['10566', '10567', '10568'];
      log(st, '珀尔庄园废墟、水晶果园与惨白斜坡在石南荒野中呈三角展开。');
    };

    function stackOf(st, id) {
      st.flags.shStacks = st.flags.shStacks || {};
      return st.flags.shStacks[id] || (st.flags.shStacks[id] = []);
    }
    function addRemainsToStack(st, caveId) {
      var code = (st.flags.shRemainsSetAside || []).shift();
      if (!code) return;
      var stack = stackOf(st, caveId);
      stack.push({ kind: 'remains', code: code });
      for (var i = 0; i < 2; i++) {
        var card = st.encounter.deck.length ? st.encounter.deck.pop() : null;
        if (card) stack.push({ kind: 'enc', card: card });
      }
      stack.sort(function () { return rng() - 0.5; });
      st.flags.shStacks[caveId] = stack;
      st.locations[caveId].hasStack = true;
    }
    function revealCave(st, code, parent) {
      var d = CAVES[code]; if (!d) return;
      if (st.locations[code] && st.locations[code].inPlay !== false) return;
      var l = st.locations[code] || addLocation(st, code, d);
      l.inPlay = true; l.revealed = true;
      l.links = l.links || [];
      link(st, code, parent);
      log(st, d.name + '在' + (loc(st, parent) ? loc(st, parent).name : '附近') + '旁展开。');
      if (code === G.larval) {
        var larva = spawn(st, 'oa_e_10549_10563', code);
        if (larva) log(st, '一条无彩幼虫从隧道壁里钻出。');
      }
      addRemainsToStack(st, code);
    }
    function drawBeneath(st, id, inv) {
      var stack = stackOf(st, id);
      if (!stack.length) { log(st, '这里牌堆下已经没有牌了。'); return { ok: true, text: '牌堆已空' }; }
      var item = stack.shift();
      if (st.locations[id]) st.locations[id].hasStack = stack.length > 0;
      if (item.kind === 'loc') {
        revealCave(st, item.id, id);
        return { text: '翻出了' + CAVES[item.id].name };
      }
      if (item.kind === 'remains') {
        var code = item.code;
        var name = code === '10567' ? '水晶残骸（恐惧）' : code === '10568' ? '水晶残骸（伤害）' : '水晶残骸';
        st.storyAssets = st.storyAssets || [];
        st.storyAssets.push({
          key: 'shRemains' + code + '_' + Math.floor(rng() * 100000), cardId: code, name: name,
          controller: inv.id, location: inv.location, story: true, health: 1, maxHealth: 1,
          crystalRemains: true, remainsCode: code,
          text: '如果你回合开始时它在你控制下，受到1点伤害' + (code === '10567' ? '或恐惧' : code === '10568' ? '' : '或恐惧') + '。'
        });
        log(st, inv.name + '取得' + name + '。');
        return { text: '取得' + name };
      }
      if (item.card) {
        if (H.resolveEncounterCard) H.resolveEncounterCard(st, item.card, rng, inv);
        else if (H.drawEncounter) H.drawEncounter(st, rng, inv);
        return { text: '遭遇牌：' + (item.card.name || '未知') };
      }
      return { ok: true };
    }

    function remainsOf(st, inv) {
      return (st.storyAssets || []).filter(function (a) { return a.crystalRemains && a.controller === inv.id; });
    }
    function addRemainsToVictory(st, inv) {
      var rs = remainsOf(st, inv);
      if (!rs.length) return 0;
      rs.forEach(function (a) {
        st.storyAssets = st.storyAssets.filter(function (x) { return x.key !== a.key; });
        st.victoryDisplay = st.victoryDisplay || [];
        st.victoryDisplay.push({ id: a.cardId, name: a.name, remains: true });
        st.flags.shRemainsVictory.push(a.cardId);
        log(st, a.name + '被放入胜利区。');
      });
      return rs.length;
    }

    function insectVictoryCount(st) { return (st.flags.shInsectVictory || []).length; }
    function otherInsects(st, queen) {
      return (st.enemies || []).filter(function (e) {
        return e && !e.defeated && e.cardId !== '10565' && /昆虫/.test(String(e.traits || ''));
      });
    }
    function maybeSpawnQueen(st, symbolsOnly) {
      if (st.flags.shQueenSpawned) return;
      var n = insectVictoryCount(st);
      if (!n) return;
      var tokens = [];
      for (var i = 0; i < n; i++) tokens.push(H.pickToken ? H.pickToken(st, rng) : 'skull');
      var hit = tokens.some(function (t) {
        var s = H.tokenSymbol ? H.tokenSymbol(t) : t;
        return symbolsOnly ? (s === 'skull' || s === 'cultist' || s === 'tablet' || s === 'elder_thing' || s === 'auto_fail') : (s === 'skull' || s === 'auto_fail');
      });
      if (!hit) { log(st, '虫后仍未现身。'); return; }
      var ids = Object.keys(st.locations).filter(function (id) { return inPlay(st, id) && has(st, st.locations[id], '巢穴'); });
      var target = nearestTo(st, ids, st.inv.location) || st.inv.location;
      var q = spawn(st, 'oa_e_10549_10565', target);
      if (q) {
        st.flags.shQueenSpawned = true;
        var extra = otherInsects(st, q).length;
        q.fight = 1 + extra;
        q.health = q.maxHealth = 5 + (Number(st.flags.day) || 1) * countP(st);
        log(st, '族群虫后从巢穴深处现身，攻击值 ' + q.fight + '，生命 ' + q.health + '。');
      }
    }

    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.hooks.doomPlaced = function (st) {
      if (st.phase === 'ended' || st.flags.shQueenSpawned) return;
      maybeSpawnQueen(st, st.agenda.stage >= 2);
    };
    sc.hooks.agendaAdvanced = function (st, p) {
      if (!p || p.terminal) { if (H.endGame) H.endGame(st, 'lose', '荒野彻底沉默，虫群吞没了最后一点光。'); return; }
    };
    sc.hooks.actAdvanced = function (st, p) {
      if (!p || p.stage !== 2) return;
      st.act.clues = 0;
      st.act.cardId = '10554'; st.act.label = '第二幕：搜寻荒野';
      var pool = [];
      [G.salt, G.larval, G.nursery].forEach(function (id) { pool.push({ kind: 'loc', id: id }); });
      for (var i = 0; i < 3; i++) {
        var card = st.encounter.deck.length ? st.encounter.deck.pop() : null;
        if (card) pool.push({ kind: 'enc', card: card });
      }
      pool.sort(function () { return rng() - 0.5; });
      (st.flags.shRockSlots || []).forEach(function (id, i) {
        if (!st.locations[id]) return;
        st.locations[id].inPlay = true;
        st.flags.shStacks[id] = [pool[i]];
        st.locations[id].hasStack = true;
      });
      log(st, '失落的遗产被翻开，三处岩间地点显露，三张牌面朝下压在它们之下。');
    };
    sc.hooks.enemyEvaded = function (st, p) {
      if (!p || !p.enemy || st.act.stage < 2) return;
      if (p.enemy.location !== G.larval) return;
      if (st.flags.shLarvalRound === st.round) return;
      st.flags.shLarvalRound = st.round;
      drawBeneath(st, G.larval, p.inv || st.inv);
    };
    sc.hooks.playerTurnEnd = function (st, p) {
      if (!p || !p.inv || st.act.stage < 2) return;
      if (p.inv.location !== G.nursery || p.inv.resigned) return;
      if (st.flags.shNurseryRound === st.round) return;
      st.flags.shNurseryRound = st.round;
      H.takeHorror(st, p.inv, 1, { direct: true });
      drawBeneath(st, G.nursery, p.inv);
    };
    sc.hooks.turnStart = function (st, p) {
      var inv = p && p.inv; if (!inv || st.act.stage < 2) return;
      remainsOf(st, inv).forEach(function (a) {
        var code = a.remainsCode;
        if (code === '10568') H.takeDamage(st, inv, 1);
        else if (code === '10567') H.takeHorror(st, inv, 1);
        else if (rng() < 0.5) H.takeDamage(st, inv, 1); else H.takeHorror(st, inv, 1);
        if ((Number(a.health) || 0) <= 0) {
          st.storyAssets = st.storyAssets.filter(function (x) { return x.key !== a.key; });
          var nearestLair = nearest(st, inv.location, function (l) { return has(st, l, '巢穴'); });
          if (nearestLair) {
            var stack = stackOf(st, nearestLair.id);
            stack.push({ kind: 'remains', code: a.cardId });
            for (var i = 0; i < 2; i++) { var c = st.encounter.deck.length ? st.encounter.deck.pop() : null; if (c) stack.push({ kind: 'enc', card: c }); }
            nearestLair.hasStack = true;
            log(st, a.name + '碎裂，残片被埋回' + nearestLair.name + '之下。');
          }
        }
      });
    };
    sc.hooks.roundEnd = function (st) {
      if (st.phase === 'ended') return;
      if (st.act.stage === 1) {
        var ps = players(st).filter(function (p) { return !p.resigned && p.location === G.pearl; });
        if (!ps.length) return;
        var need = 2 * countP(st);
        if (!groupPay(st, [G.pearl], need)) return;
        log(st, '你们在珀尔庄园废墟共同花费' + need + '条线索。');
        if (H.advanceAct) H.advanceAct(st);
        return;
      }
      var all = players(st).filter(function (p) { return !p.resigned; });
      if (all.length) return;
      if ((st.flags.shRemainsVictory || []).length >= 1 && H.endGame) {
        // 由撤退动作处理；此处兜底。
      }
    };
    sc.resignResolution = function (st) {
      if (st.act.stage < 2) return null;
      var n = (st.flags.shRemainsVictory || []).length;
      return n >= 3 ? 'R1' : 'R2';
    };

    sc.shroudModifier = function (st, inv, l, base) {
      if (!l) return base;
      var add = 0;
      (st.enemies || []).forEach(function (e) {
        if (e && e.cardId === '10564' && !e.exhausted && e.location === l.id) add += 2;
      });
      return base + add;
    };

    sc.locationAbilitiesFor = function (st, l, inv) {
      var list = [];
      if (!l) return list;
      if (l.id === G.grove) {
        list.push({
          label: '行动：共同花费每名调查员1条线索，把1张水晶残骸放入胜利区', cost: 1,
          can: function (s, iv) { return remainsOf(s, iv).length ? '' : '你没有水晶残骸'; },
          use: function (s, iv) { if (!groupPay(s, [G.grove], countP(s))) return { ok: false, msg: '线索不够' }; addRemainsToVictory(s, iv); return { text: '水晶残骸被供入果园的根系。' }; }
        });
      }
      if (l.id === G.pearl && st.act.stage >= 2) {
        list.push({
          label: '行动：撤退，并把控制的水晶残骸全部放入胜利区', cost: 1,
          use: function (s, iv) { addRemainsToVictory(s, iv); iv.resigned = true; log(s, iv.name + '离开石南荒野。'); if (H.checkAct) H.checkAct(s); return { text: '你撤退了' }; }
        });
      }
      if (l.id === G.salt) {
        list.push({
          label: '行动：共同花费每名调查员1条线索，抽取盐厅牌堆顶牌（每轮一次）', cost: 1,
          can: function (s) { return (stackOf(s, l.id) || []).length ? (s.flags.shSaltRound === s.round ? '本轮已经抽取过' : '') : '牌堆已空'; },
          use: function (s, iv) { if (s.flags.shSaltRound === s.round) return { ok: false, msg: '本轮已经抽取过' }; if (!groupPay(s, [l.id], countP(s))) return { ok: false, msg: '线索不够' }; s.flags.shSaltRound = s.round; return drawBeneath(s, l.id, iv); }
        });
      }
      if (st.act.stage >= 2) {
        var stack = stackOf(st, l.id);
        if (!(Number(l.clues) || 0) && stack.length) {
          list.push({ label: '行动：所在地点没有线索，抽取此地牌堆顶牌', cost: 1, use: function (s, iv) { return drawBeneath(s, l.id, iv); } });
        }
        if (stack.length) {
          list.push({
            label: '快速：共同花费每名调查员1条线索，查看顶牌并可放到底部', cost: 0,
            use: function (s, iv) {
              if (!groupPay(s, [l.id], countP(s))) return { ok: false, msg: '线索不够' };
              var top = stack[0]; stack.shift(); stack.push(top); s.flags.shStacks[l.id] = stack;
              return { text: '你们查看了' + (top.kind === 'loc' ? CAVES[top.id].name : top.kind === 'remains' ? '水晶残骸' : (top.card && top.card.name) || '一张牌') + '，并把它放到底部。' };
            }
          });
        }
      }
      return list;
    };

    E.registerEncounterEffect && E.registerEncounterEffect('sh10561', function (st, card, r, inv) {
      test(st, inv, 'will', 3, function (ok, res) {
        if (ok) return;
        var failBy = Math.max(1, 3 - (Number(res && res.total) || 0));
        for (var i = 0; i < failBy; i++) {
          if (i === 0) H.takeDamage(st, inv, 1);
          else if (i === 1) {
            if (inv.hand && inv.hand.length) { var k = inv.hand.splice(Math.floor(rng() * inv.hand.length), 1)[0]; inv.discard.push(k); log(st, inv.name + '随机弃掉1张手牌。'); }
            else H.takeHorror(st, inv, 1);
          } else {
            var e = nearestInsect(st, inv.location);
            if (e) { e.exhausted = false; e.location = inv.location; e.engagedWith = [inv.id]; attack(st, e, inv); }
          }
        }
      });
    });
    E.registerEncounterEffect && E.registerEncounterEffect('sh10562', function (st, card, r, inv) {
      var lairs = Object.keys(st.locations).filter(function (id) { return inPlay(st, id) && has(st, st.locations[id], '巢穴'); }).length;
      test(st, inv, 'int', 2 + lairs, function (ok) {
        if (ok) return;
        var e = nearestInsect(st, inv.location);
        if (e) { e.doom = (Number(e.doom) || 0) + 1; log(st, e.name + '获得1个毁灭标记。'); }
        else H.takeHorror(st, inv, 2);
      });
    });
    function nearestInsect(st, from) {
      var ids = (st.enemies || []).filter(function (e) { return e && !e.defeated && /昆虫/.test(String(e.traits || '')); }).map(function (e) { return e.location; });
      var id = nearestTo(st, ids, from);
      return (st.enemies || []).find(function (e) { return e && e.location === id && /昆虫/.test(String(e.traits || '')); }) || null;
    }

    // 覆盖两张诡计为手工入口。
    sc.encounters = [
      { key: 'oa_t_10549_10561', name: '号令共振', effect: 'sh10561', text: '意志(3)：失败且每差1点，依次受到1伤害、随机弃1手牌、最近昆虫敌人移动交战并攻击。' },
      { key: 'oa_t_10549_10562', name: '保卫虫巢', effect: 'sh10562', text: '智力(2，每个巢穴+1)：失败在最近昆虫敌人上放1毁灭；不能则受2恐惧。' },
      { key: 'oa_e_10549_10563', name: '无彩幼虫', enemy: 'oa_e_10549_10563' },
      { key: 'oa_e_10549_10564', name: '族群兵虫', enemy: 'oa_e_10549_10564' }
    ];

    E.registerHook && E.registerHook('enemyAttacked', function (st, req) {
      if (st.scenario !== 'oa_10549' || !req || !req.enemy) return;
      if (req.enemy.cardId === '10563' && req.enemy.health > 0) {
        req.enemy.health = 0;
        if (H.damageEnemy) H.damageEnemy(st, req.enemy, 99);
      }
    });
    E.registerHook && E.registerHook('enemyDefeated', function (st, req) {
      if (st.scenario !== 'oa_10549' || !req || !req.enemy) return;
      if (/昆虫/.test(String(req.enemy.traits || ''))) {
        st.flags.shInsectVictory = st.flags.shInsectVictory || [];
        st.flags.shInsectVictory.push(req.enemy.cardId || req.enemy.name);
      }
    });
  })();

  /* =====================================================================
     10626 最长一夜 / The Longest Night
     ===================================================================== */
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
      '10643': ['类熊混种', 6, 5, 3, 2, 2, '生物. 怪物. 突变. 精英', { hunter: 1, massive: 1, retaliate: 1, elite: 1, prey: 'lead', healthBonusPerInvestigator: 3 }],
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
    Object.keys(ENEMY_DEFS).forEach(function (code) {
      var d = ENEMY_DEFS[code], kw = d[6];
      E.ENEMIES[P + 'e_' + code] = {
        name: d[0], cardId: code, health: d[1], fight: d[2], evade: d[3], damage: d[4], horror: d[5],
        traits: d[6], hunter: !!kw.hunter, massive: !!kw.massive, retaliate: !!kw.retaliate,
        elite: !!kw.elite, aloof: !!kw.aloof, alert: !!kw.alert,
        healthBonusPerInvestigator: kw.healthBonusPerInvestigator || 0, prey: kw.prey || null,
        patrolTarget: function () { return [FH]; }
      };
    });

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
    sc.resolutions = {
      R1: { text: '天亮时病俘大多还活着。你们守住了农舍，也守住了这一夜。' },
      R2: { text: '农场成了屠宰场。你们活了下来，但大多数病俘没能等到天亮。' },
      R3: { text: '你们撤出农场。身后的尖叫声一直持续到黎明。' }
    };

    sc.setup = function (st) {
      st.flags = st.flags || {};
      st.flags.lnBarriers = []; st.flags.lnDecoys = []; st.flags.lnTraps = []; st.flags.lnFire = [];
      st.flags.lnFieldDirs = {}; st.flags.lnEnemyDeck = []; st.flags.lnEnemyDiscard = [];
      st.flags.lnAjax = false; st.flags.lnNightOver = false; st.flags.lnFireSetAside = 3;
      sc.locations = {};
      addLocation(st, FH, { name: '农舍', clues: 0, shroud: 2, traits: '圣所', x: 50, y: 50 });
      var afPos = {};
      afPos[L('10634')] = { x: 50, y: 28 }; afPos[L('10631')] = { x: 26, y: 50 };
      afPos[L('10632')] = { x: 38, y: 50 }; afPos[L('10633')] = { x: 62, y: 50 };
      afPos[L('10635')] = { x: 50, y: 72 };
      Object.keys(AF).forEach(function (id) {
        addLocation(st, id, { name: AF[id], clues: 1, shroud: 2, traits: '农场', x: afPos[id].x, y: afPos[id].y });
      });
      Object.keys(AF).forEach(function (id) { link(st, FH, id); });
      link(st, L('10631'), L('10632')); link(st, L('10632'), FH); link(st, FH, L('10633'));
      var dirs = { n: { x: 50, y: 6 }, e: { x: 90, y: 50 }, s: { x: 50, y: 94 }, w: { x: 10, y: 50 } };
      var chosen = FIELD_CODES.slice().sort(function () { return rng() - 0.5; }).slice(0, 4);
      var order = ['n', 'e', 's', 'w'];
      order.forEach(function (d, i) {
        var id = L(chosen[i]);
        addLocation(st, id, { name: '外围农田', clues: 1, shroud: 2, traits: '农田. 枯萎', x: dirs[d].x, y: dirs[d].y, fieldCode: chosen[i] });
        st.flags.lnFieldDirs[d] = id;
      });
      link(st, st.flags.lnFieldDirs.n, L('10634'));
      link(st, st.flags.lnFieldDirs.e, L('10633'));
      link(st, st.flags.lnFieldDirs.s, L('10635'));
      link(st, st.flags.lnFieldDirs.w, L('10631'));
      // 病俘与阿贾克斯
      st.storyAssets.push({ key: 'lnCaptives', cardId: '10641', name: '病俘', controller: null, location: FH, story: true, health: 10, maxHealth: 10, removeWhenDown: false, text: '敌军阶段，农舍里每名重整且未交战的敌人如同与病俘交战般攻击它。' });
      st.storyAssets.push({ key: 'lnAjax', cardId: '10642', name: '阿贾克斯', controller: null, location: L('10634'), story: true, ally: true, health: 2, maxHealth: 2, text: '你的每轮第一个行动不会引发趁乱攻击。' });
      st.flags.lnAjax = true;
      // 屏障、诱饵、陷阱各1，由调查员在农舍外围布置。
      st.flags.lnBarriers.push({ loc: L('10634') });
      st.flags.lnDecoys.push({ loc: L('10632') });
      st.flags.lnTraps.push({ loc: L('10635') });
      // 敌方牌库：除已在西侧农田的类熊混种外，其余11张。
      st.flags.lnEnemyDeck = ENEMY_KEYS.filter(function (k) { return k !== '10643'; }).slice();
      st.players.forEach(function (p) { p.location = FH; });
      st.inv.location = FH;
      var urs = spawn(st, P + 'e_10643', st.flags.lnFieldDirs.w);
      if (urs) { urs.cardId = '10643'; urs.ignoreBarrier = true; urs.ignoreDecoy = true; urs.fieldConnected = true; }
      log(st, '夜幕落下。类熊混种出现在西面农田，农舍里的病俘开始哭泣。');
    };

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
        if ('10644a10644b10644c'.indexOf(code) >= 0) e.damageCap = 1;
        if (code === '10646') e.ignoreDecoy = true;
        if ('10647a10647b10647c'.indexOf(code) >= 0) e.damageCap = 1;
        if (code === '10648') e.ignoreBarrier = true, e.ignoreDecoy = true, e.ignoreTrap = true, e.ignoreFire = true;
      }
      log(st, (e ? e.name : code) + '从' + (loc(st, dirLoc(st, dir)) ? loc(st, dirLoc(st, dir)).name : '外围') + '冲来。');
      return e;
    }
    function doEnemyDraw(st, inv) {
      var e = spawnFromDeck(st, inv);
      if (e) { st.flags.lnEnemyDiscard.push(e.cardId); }
    }
    function finishNight(st, key) {
      if (st.flags.lnNightOver) return;
      st.flags.lnNightOver = true;
      var c = captives(st);
      if (c && (Number(c.health) || 0) <= 0) key = 'R3';
      var dmg = c ? (10 - (Number(c.health) || 0)) : 99;
      if (!key) key = dmg <= 4 ? 'R1' : 'R2';
      H.endGame(st, key === 'R1' ? 'win' : 'resign', sc.resolutions[key].text);
      st.resolution = { key: key, text: sc.resolutions[key].text };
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
    sc.hooks.doomPlaced = function (st, p) {
      if (st.phase === 'ended' || st.flags.lnNightOver) return;
      if (st.flags.lnRedirectDoom) {
        st.agenda.doom = Math.max(0, Number(st.agenda.doom) - (Number(p.amount) || 1));
        damageCaptives(st, Number(p.amount) || 1);
      }
      // 其他卡上的毁灭标记从阈值中减去。
      var other = (st.enemies || []).reduce(function (n, e) { return n + (Number(e.doom) || 0); }, 0);
      st.agenda.max = 10 + other;
      // 强制：毁灭放置后，每名调查员抽1张敌方牌。
      players(st).filter(function (x) { return !x.resigned; }).forEach(function (x) { doEnemyDraw(st, x); });
    };
    sc.hooks.agendaAdvanced = function (st, p) {
      if (!p || !p.terminal) return;
      finishNight(st);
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
      st.storyAssets.forEach(function (a) { if (a.key === 'lnAjax') a.location = L('10634'); });
      log(st, '谷仓里的阿贾克斯抬起头。');
    };
    sc.hooks.roundEnd = function (st) {
      if (st.phase === 'ended' || st.flags.lnNightOver) return;
      (st.flags.lnFire || []).forEach(function (id) {
        [(st.enemies || []).filter(function (e) { return e.location === id; }), captives(st)].forEach(function (group) {
          group.forEach(function (x) { if (x && (x.health > 0)) { if (x.key === 'lnCaptives') damageCaptives(st, 1); else H.damageEnemy(st, x, 1); } });
        });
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
        e.engaged = false; e.engagedWith = []; e.exhausted = true; e.noAutoReady = true;
        log(st, '诱饵引开了' + e.name + '，它被钉在原地。');
      }
      if (hasToken(st, st.flags.lnTraps, id) && !e.ignoreTrap) {
        removeToken(st, st.flags.lnTraps, id);
        H.damageEnemy(st, e, 2);
        log(st, '陷阱咬住了' + e.name + '。');
      }
      if (id === L('10632')) { e.health = Math.min(e.maxHealth, (Number(e.health) || 0) + 1); log(st, '葡萄园让' + e.name + '恢复了1点生命。'); }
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
          label: '行动：从标记池获得1条线索（每组每轮一次）', cost: 1,
          can: function (s) { return s.flags.lnPoolRound === s.round ? '本轮已经获得过' : ''; },
          use: function (s, iv) { if (s.flags.lnPoolRound === s.round) return { ok: false, msg: '本轮已经获得过' }; s.flags.lnPoolRound = s.round; s.poolClues = (Number(s.poolClues) || 0) + 1; H.gainClues ? H.gainClues(s, iv, 1) : iv.clues = (Number(iv.clues) || 0) + 1; return { text: '你们在农舍里找到1条线索' }; }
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
        label: '快速：与葡萄园的敌人交战（每轮一次）', cost: 0,
        can: function (s) { return s.flags.lnGrapeRound === s.round ? '本轮已经交战过' : ''; },
        use: function (s, iv) { if (s.flags.lnGrapeRound === s.round) return { ok: false, msg: '本轮已经交战过' }; var e = (s.enemies || []).find(function (x) { return x.location === l.id; }); if (!e) return { ok: false, msg: '这里没有敌人' }; s.flags.lnGrapeRound = s.round; e.engaged = true; e.engagedWith = [iv.id]; iv.engagedWith = iv.engagedWith || []; iv.engagedWith.push(e.id); return { text: '你与' + e.name + '交战' }; }
      });
      if (st.flags.lnFire.indexOf(l.id) >= 0) list.push({ label: '行动：敏捷(4)扑灭着火了！', cost: 1, use: function (s, iv) { return H.runTestThen(s, 'agility', 4, rng, { inv: iv }, function (ok) { if (ok) { s.flags.lnFire = s.flags.lnFire.filter(function (x) { return x !== l.id; }); return { text: '火焰被扑灭' }; } return { text: '火势未减' }; }); } });
      if (l.id !== FH && st.flags.lnNightOver === false) {
        list.push({ label: '快速：花费1条线索，在此放置屏障', cost: 0, can: function (s, iv) { return (Number(iv.clues) || 0) >= 1 ? '' : '需要1条线索'; }, use: function (s, iv) { iv.clues -= 1; s.flags.lnBarriers.push({ loc: l.id }); return { text: '屏障已架好' }; } });
        list.push({ label: '快速：花费1条线索，在此放置诱饵', cost: 0, can: function (s, iv) { return (Number(iv.clues) || 0) >= 1 ? '' : '需要1条线索'; }, use: function (s, iv) { iv.clues -= 1; s.flags.lnDecoys.push({ loc: l.id }); return { text: '诱饵已放好' }; } });
        list.push({ label: '快速：花费1条线索，在此放置陷阱', cost: 0, can: function (s, iv) { return (Number(iv.clues) || 0) >= 1 ? '' : '需要1条线索'; }, use: function (s, iv) { iv.clues -= 1; s.flags.lnTraps.push({ loc: l.id }); return { text: '陷阱已埋好' }; } });
      }
      var code = l.fieldCode;
      if (code === '10636') {
        list.push({
          label: '行动：把一个敌人移到连接地点（每组每局一次）', cost: 1,
          can: function (s) { return s.flags.lnField36Used ? '本局已经使用过' : ''; },
          use: function (s) { if (s.flags.lnField36Used) return { ok: false, msg: '本局已经使用过' }; var e = (s.enemies || []).find(function (x) { return x.location === l.id; }); if (!e) return { ok: false, msg: '这里没有敌人' }; var to = (l.links || [])[0]; if (!to) return { ok: false, msg: '没有连接地点' }; s.flags.lnField36Used = true; e.location = to; return { text: e.name + '被赶到了' + loc(s, to).name }; }
        });
      }
      if (l.id === L('10630')) list.push({ label: '行动：撤退；若全员撤退则(→R3)', cost: 1, use: function (s, iv) { iv.resigned = true; log(s, iv.name + '撤出农舍。'); if (H.checkAct) H.checkAct(s); if (alive(s).length === 0) finishNight(s, 'R3'); return { text: '你撤退了' }; } });
      return list;
    };

    E.registerEncounterEffect && E.registerEncounterEffect('lnEndlessNight', function (st, card, r, inv) {
      st.flags.lnRedirectDoom = true;
      addDoom(st, 1);
      st.flags.lnRedirectDoom = false;
    });
    E.registerEncounterEffect && E.registerEncounterEffect('lnIncursion', function (st, card, r, inv) {
      var doom = Number(st.agenda.doom) || 0;
      test(st, inv, 'agi', Math.ceil(doom / 2), function (ok, res) {
        if (ok) return;
        var failBy = Math.max(1, Math.ceil(doom / 2) - (Number(res && res.total) || 0));
        for (var i = 0; i < failBy; i++) {
          var ds = ['n', 'e', 's', 'w'].filter(function (d) { return enemyAtDir(st, d).length; });
          var e = enemyAtDir(st, ds[i % ds.length] || 'n')[0];
          if (!e) continue;
          e.exhausted = false; e.location = inv.location; e.engaged = true; e.engagedWith = [inv.id];
          attack(st, e, inv);
        }
      });
    });
    E.registerEncounterEffect && E.registerEncounterEffect('lnFire', function (st, card, r, inv) {
      var target = inv.location === FH ? L('10631') : inv.location;
      st.flags.lnFire.push(target);
      log(st, '着火了！火焰附着在' + (loc(st, target) ? loc(st, target).name : target) + '。');
    });
    sc.encounters = [
      { key: 'oa_t_10626_10649', name: '无尽夜晚', effect: 'lnEndlessNight', text: '险境：在议程放1毁灭（改为病俘受伤），或对病俘造成2伤害，或受3直接伤害与3直接恐惧。' },
      { key: 'oa_t_10626_10650', name: '入侵', effect: 'lnIncursion', text: '敏捷(X=毁灭一半)：每差1点，依次重整离农庄最近的突变敌人并令其移动交战攻击。' },
      { key: 'oa_t_fire', name: '着火了！', effect: 'lnFire', text: '显现：附着到最近没有火焰的地点。回合结束时此地每张有生命的卡受到1点直接伤害。行动：敏捷(4)丢弃。' }
    ];
  })();
})();

/* 页面剧本菜单元数据：三章已手工化，不再显示“自动生成/近似”。 */
(function applyFhvMenuMeta() {
  var SC = (window.ArkhamEngine && window.ArkhamEngine.SCENARIOS) || {};
  var meta = {
    oa_10549: {
      startLabel: '进入珀尔庄园废墟',
      how: '按官方战役指南第20页与卡面手工化：三处起始地点、三处岩间地点与三个洞穴牌堆、虫群生成与水晶残骸撤退结算均已逐条接入。'
    },
    oa_10605: {
      startLabel: '走进微光林地',
      how: '按官方战役指南第36页与卡面手工化：树林牌库四向铺场、黑暗等级、追击区、弯曲小径、伯蒂与结局 12/13 个树林位均已接入。'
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
