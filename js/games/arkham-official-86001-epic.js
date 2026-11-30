/* 86001《外神之战》Epic Multiplayer（多组史诗多人）容器。
   官方规则书 p.14-17：各组独立游玩、可独立推进回合与议程；三色议程各有
   全局毁灭阈值 6/组，外神有全局生命 8/8/7 每人（按全部组调查员总数），
   均由“事件组织者”统一记录。本实现用本地同屏 A/B/C 组与全局计数器模拟。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var H = E.helpers || {};
  var sc = E.SCENARIOS.oa_86001;
  if (!sc || !sc.hooks) return;
  var ALL = ['A', 'B', 'C'];
  var BOSS_KEY = { blue: 'oa_86001_e_86035', green: 'oa_86001_e_86041', red: 'oa_86001_e_86047' };
  var BOSS_COLOR = {};
  Object.keys(BOSS_KEY).forEach(function (c) { BOSS_COLOR[BOSS_KEY[c]] = c; });
  var RES = { blue: 'R6', green: 'R7', red: 'R5' };

  function groupOf(st) { return st && st.flags && st.flags.wogEpicGroup; }
  function epicOf(st) { return st && st.epic; }
  function groupsOf(ep) { return ep && ep.groups ? Object.keys(ep.groups) : []; }
  function gs(ep, g) { return ep && ep.groups && ep.groups[g]; }
  function living(st) { return (st.players || []).filter(function (p) { return !p.defeated && !p.killed; }); }
  function allGroups(ep, fn) { return groupsOf(ep).every(function (g) { return fn(gs(ep, g), g); }); }
  function bossIn(st, color) {
    var key = BOSS_KEY[color];
    return (st.enemies || []).find(function (e) { return e.key === key; });
  }
  function log(st, s) { if (H.log) H.log(st, s); }

  function refreshAgenda(ep) {
    groupsOf(ep).forEach(function (g) {
      var st = gs(ep, g);
      if (!st || st.flags.wogFinal || st.phase === 'ended') return;
      var lead = sc.leadFaction(st);
      if (typeof sc.updateAgendaDisplay === 'function') sc.updateAgendaDisplay(st);
      st.agenda = st.agenda || {};
      st.agenda.max = ep.threshold;
      st.agenda.doom = Number(ep.doom[lead]) || 0;
    });
  }

  function initEpic(st) {
    if (st.epic) return st.epic;
    var ids = (st.players || []).map(function (p) { return p.id; });
    if (ids.length < 2) return null;
    var count = Math.min(3, ids.length);
    var names = ALL.slice(0, count);
    var base = Math.floor(ids.length / count), extra = ids.length % count;
    var split = {}, at = 0;
    names.forEach(function (g, i) {
      var size = base + (i < extra ? 1 : 0);
      split[g] = ids.slice(at, at + size);
      at += size;
    });
    var deckMap = {}, traumas = {};
    st.players.forEach(function (p) {
      deckMap[p.id] = (p.deck || []).concat(p.hand || []);
      traumas[p.id] = p.trauma || { physical: 0, mental: 0 };
    });
    var aIds = split.A || [];
    st.players = st.players.filter(function (p) { return aIds.indexOf(p.id) >= 0; });
    st.players.forEach(function (p, i) { p.lead = i === 0; });
    st.active = 0;
    st.inv = st.players[0];
    st.hostId = st.inv.id;
    st.flags.wogEpicMode = true;
    st.flags.wogEpicGroup = 'A';
    var sizeA = Math.max(1, living(st).length);
    Object.keys(st.locations || {}).forEach(function (id) {
      var l = st.locations[id];
      if (l && l.clues0 != null) l.clues = (Number(l.clues0) || 0) * sizeA;
    });
    if (st.act && st.act.stage === 1) {
      st.act.clues = 3 * sizeA;
      st.act.max = st.act.clues;
    }
    var groups = { A: st };
    names.slice(1).forEach(function (g) {
      groups[g] = E.createInitial([], st.rng, {
        scenario: st.scenario,
        investigators: split[g],
        decks: deckMap,
        traumas: traumas,
        flags: { wogEpicGroup: g, wogEpicMode: true }
      });
    });
    var totalPlayers = Math.max(1, ids.length);
    var ep = {
      mode: 'epic', groups: groups, active: 'A', groupCount: count, totalPlayers: totalPlayers,
      threshold: 6 * count, finalThreshold: 9 * count,
      doom: { green: 0, blue: 0, red: 0 }, finalDoom: { green: 0, blue: 0, red: 0 },
      bossHealth: { green: 8 * totalPlayers, blue: 8 * totalPlayers, red: 7 * totalPlayers },
      bossDefeated: false, bossResolved: false, finalizing: false,
      defeated: {}, won: {}, sealed: {}, rng: st.rng
    };
    names.forEach(function (g) {
      var x = groups[g];
      x.epic = ep;
      x.flags.wogEpicMode = true;
      x.flags.wogEpicGroup = g;
      x.players.forEach(function (p, i) { p.lead = i === 0; });
      if (x.players[0]) { x.inv = x.players[0]; x.hostId = x.inv.id; }
      x.active = 0;
      x.subtitle = g + ' 组 · 史诗多人';
      x.chapterLabel = x.chapterLabel || '外神之战 · 史诗多人';
      log(x, '史诗多人：' + g + ' 组 ' + x.players.length + ' 人。全局毁灭阈值每色 ' + ep.threshold + '。');
    });
    refreshAgenda(ep);
    return ep;
  }

  sc.epicDoom = function (st, color, n) {
    var ep = epicOf(st);
    if (!ep || !color) return;
    n = Number(n) || 0;
    if (n <= 0) return;
    st.flags.wogWards = st.flags.wogWards || { green: 0, blue: 0, red: 0 };
    var ward = Number(st.flags.wogWards[color]) || 0;
    if (ward > 0) {
      var prevented = Math.min(ward, n);
      st.flags.wogWards[color] = ward - prevented;
      n -= prevented;
      log(st, '界护抵消 ' + prevented + ' 点毁灭（剩余 ' + st.flags.wogWards[color] + '）。');
      if (n <= 0) return;
    }
    if (st.flags.wogFinal) {
      ep.finalDoom[color] = (Number(ep.finalDoom[color]) || 0) + n;
      log(st, '终局议程累计 ' + ep.finalDoom[color] + '/' + ep.finalThreshold + ' 毁灭。');
      groupsOf(ep).forEach(function (g) {
        var x = gs(ep, g);
        if (x && x.agenda) x.agenda.doom = ep.finalDoom[color];
      });
      if (ep.finalDoom[color] >= ep.finalThreshold && !ep.failing) {
        ep.failing = true;
        groupsOf(ep).forEach(function (g) {
          var x = gs(ep, g);
          if (x && x.phase !== 'ended') sc.hooks.agendaAdvanced(x, { terminal: true });
        });
      }
      return;
    }
    ep.doom[color] = (Number(ep.doom[color]) || 0) + n;
    log(st, (color === 'blue' ? '蓝' : color === 'green' ? '绿' : '红') + '色议程全局毁灭 ' + ep.doom[color] + '/' + ep.threshold + '。');
    while (ep.doom[color] >= ep.threshold) {
      ep.doom[color] -= ep.threshold;
      log(st, '全局毁灭达到阈值：三组同步推进' + (color === 'blue' ? '蓝' : color === 'green' ? '绿' : '红') + '色议程。');
      groupsOf(ep).forEach(function (g) {
        var x = gs(ep, g);
        if (!x || x.phase === 'ended' || x.flags.wogFinal) return;
        sc.forceAgendaAdvance(x, color);
      });
    }
    refreshAgenda(ep);
  };

  sc.epicCheckSeal = function (st) {
    var ep = epicOf(st), g = groupOf(st);
    if (!ep || !g) return false;
    var h = (st.storyAssets || []).find(function (a) { return a.key === 'wogHub'; });
    if (!h || !h.inPlay) return false;
    var need = 6 * Math.max(1, living(st).length);
    if ((Number(h.clues) || 0) < need) return false;
    h.sealed = true;
    ep.sealed[g] = true;
    if (st.act && st.act.stage === 2) {
      st.flags.wogSealAdvance = true;
      if (H.advanceAct) H.advanceAct(st);
      delete st.flags.wogSealAdvance;
      log(st, g + ' 组封印了自己的次元枢纽，第二幕推进到「关闭所有次元门」。');
    }
    var active = groupsOf(ep).filter(function (x) { return gs(ep, x) && gs(ep, x).phase !== 'ended'; });
    if (!active.length || !active.every(function (x) { return ep.sealed[x]; })) {
      log(st, '等待所有组封印各自的次元枢纽（' + active.filter(function (x) { return ep.sealed[x]; }).length + '/' + active.length + '）。');
      return true;
    }
    /* 官方第二幕背面：所有组都封印自己的枢纽后，每张议程放 2 个界护，推进到第三幕。 */
    active.forEach(function (x) {
      var y = gs(ep, x);
      if (y.act && y.act.stage < 3) {
        y.flags.wogSealAdvance = true;
        if (H.advanceAct) H.advanceAct(y);
        delete y.flags.wogSealAdvance;
      }
      y.flags.wogWards = y.flags.wogWards || { green: 0, blue: 0, red: 0 };
      ['green', 'blue', 'red'].forEach(function (c) { y.flags.wogWards[c] = (Number(y.flags.wogWards[c]) || 0) + 2; });
      log(y, x + ' 组：次元枢纽入口已封印。每张议程放置 2 个界护，第三幕开始。');
    });
    return true;
  };

  /* 官方第三幕：在仪式地检定意志3或智力3，成功把1个线索放到另一个组的枢纽周围；
     所有组的枢纽都达到 6/人线索后共同 R1。 */
  function portalGroups(ep, self) {
    return groupsOf(ep).filter(function (g) {
      var x = gs(ep, g);
      return g !== self && x && x.phase !== 'ended' && !x.flags.wogFinal;
    });
  }
  function portalSealNeed(st) { return 6 * Math.max(1, living(st).length); }
  sc.epicCheckPortalSeal = function (st) {
    var ep = epicOf(st);
    if (!ep) return false;
    var active = groupsOf(ep).filter(function (g) {
      var x = gs(ep, g);
      return x && x.phase !== 'ended' && !x.flags.wogFinal;
    });
    var done = 0;
    active.forEach(function (g) {
      var x = gs(ep, g);
      var h = (x.storyAssets || []).find(function (a) { return a.key === 'wogHub'; });
      if (h && h.inPlay && (Number(h.clues) || 0) >= portalSealNeed(x)) { h.portalSealed = true; done++; }
      else if (h) h.portalSealed = false;
    });
    if (done < active.length) {
      log(st, '第三幕：已封住 ' + done + '/' + active.length + ' 个组的次元枢纽入口。');
      return true;
    }
    active.forEach(function (g) {
      var x = gs(ep, g);
      if (x.phase !== 'ended') sc.finishScenario(x, true, 'R1', '所有组的次元枢纽入口都被封住，地球暂时远离了外神之战。');
    });
    return true;
  };
  function epicSealPortal(st, inv, stat, targetGroup) {
    var ep = epicOf(st);
    if (!ep || !inv || (Number(inv.clues) || 0) < 1) return false;
    var tg = targetGroup;
    if (!tg) {
      var others = portalGroups(ep, groupOf(st));
      if (!others.length) { log(st, '没有其他可协助封印的组。'); return false; }
      if (others.length === 1) tg = others[0];
      else {
        st.pendingChoice = {
          id: 'wogEpicPortalTarget', inv: inv.id, invName: inv.name, title: '关闭所有次元门',
          text: '成功。选择另一个组的枢纽放置 1 个线索。', data: { stat: stat },
          options: others.map(function (g) { return { key: g, label: g + ' 组的次元枢纽' }; })
        };
        return true;
      }
    }
    var x = gs(ep, tg);
    var h = x && (x.storyAssets || []).find(function (a) { return a.key === 'wogHub'; });
    if (!h || !h.inPlay) { log(st, '目标组的次元枢纽不在场。'); return false; }
    inv.clues = Number(inv.clues) - 1;
    h.clues = (Number(h.clues) || 0) + 1;
    log(st, inv.name + ' 把 1 个线索放到 ' + tg + ' 组的次元枢纽周围（' + h.clues + '/' + portalSealNeed(x) + '）。');
    sc.epicCheckPortalSeal(st);
    return true;
  }
  sc.epicSealPortal = epicSealPortal;
  var baseAbilities = sc.locationAbilitiesFor;
  sc.locationAbilitiesFor = function (st, l, inv) {
    var list = baseAbilities ? baseAbilities(st, l, inv) : [];
    var ep = epicOf(st);
    if (!ep || !st.act || st.act.stage !== 3 || !l || !inv) return list;
    if (!/oa_86001_86016|oa_86001_86020|oa_86001_86022/.test(String(l.id))) return list;
    if (!portalGroups(ep, groupOf(st)).length) return list;
    list.push({
      label: '封印另一个组的次元门（花费1线索，检定意志3或智力3）', cost: 0,
      can: function (s, iv) { return (Number(iv.clues) || 0) < 1 ? '至少需要1个线索' : null; },
      use: function (s, iv) {
        s.pendingChoice = {
          id: 'wogEpicPortalStat', inv: iv.id, invName: iv.name, title: '关闭所有次元门',
          text: '选择检定：意志 3 或智力 3。',
          options: [{ key: 'will', label: '检定意志 3' }, { key: 'int', label: '检定智力 3' }]
        };
        return { text: '选择检定属性。' };
      }
    });
    return list;
  };
  var baseChoice = sc.hooks.choiceResolved;
  sc.hooks.choiceResolved = function (st, ctx) {
    if (ctx && ctx.id === 'wogEpicPortalStat') {
      var inv = (st.players || []).find(function (p) { return String(p.id) === String(ctx.inv); });
      if (!inv) return;
      H.runTestThen(st, ctx.choice === 'int' ? 'int' : 'will', 3, st.rng || Math.random, { inv: inv }, function (ok) {
        if (!ok) { log(st, '封印失败，未放置线索。'); return; }
        epicSealPortal(st, inv, ctx.choice, null);
      });
      return;
    }
    if (ctx && ctx.id === 'wogEpicPortalTarget') {
      var iv = (st.players || []).find(function (p) { return String(p.id) === String(ctx.inv); });
      if (iv) epicSealPortal(st, iv, ctx.data && ctx.data.stat, ctx.choice);
      return;
    }
    if (baseChoice) baseChoice(st, ctx);
  };

  sc.epicBossHealthFor = function (st, color) {    var ep = epicOf(st);
    if (!ep) return 1;
    return Math.max(0, Number(ep.bossHealth[color]) || 0);
  };

  sc.epicEnterFinal = function (st, color) {
    var ep = epicOf(st);
    if (!ep || ep.finalizing) return;
    ep.finalizing = true;
    groupsOf(ep).forEach(function (g) {
      var x = gs(ep, g);
      if (!x || x === st || x.phase === 'ended' || x.flags.wogFinal) return;
      sc.enterFinal(x, color);
    });
    ep.finalizing = false;
    refreshAgenda(ep);
  };

  function finalResolution(st) {
    var c = st.flags.wogFinal;
    return RES[c] || 'R7';
  }

  sc.epicOnAllDefeated = function (st) {
    var ep = epicOf(st), g = groupOf(st);
    if (!ep || !g) return;
    ep.defeated[g] = true;
    if (st.act && Number(st.act.stage) <= 2 && !st.flags.wogFinal) {
      var lead = sc.leadFaction(st);
      var amount = Math.max(1, (st.players || []).length);
      log(st, '本组在幕间全灭：' + amount + ' 点毁灭加到领先阵营议程。');
      sc.epicDoom(st, lead, amount);
    }
    var others = groupsOf(ep).filter(function (x) { return x !== g && gs(ep, x) && gs(ep, x).phase !== 'ended'; });
    if (others.length) {
      st.phase = 'ended';
      st.pendingResolution = {
        choices: ['等待其他组'], title: '本组全灭',
        text: '本组调查员已全部倒下。其他组仍在战斗；他们抵达结局时，本组共享其结局。'
      };
      return;
    }
    if (allGroups(ep, function (x) { return !x || x.phase === 'ended' && x.flags.wogWin; })) return;
    var anyWin = groupsOf(ep).some(function (x) { return gs(ep, x) && gs(ep, x).flags.wogWin; });
    if (anyWin) return;
    var lead = sc.leadFaction(gs(ep, 'A') || st);
    var res = RES[lead] || 'R7';
    groupsOf(ep).forEach(function (x) {
      var y = gs(ep, x);
      if (!y) return;
      y.phase = 'ended';
      y.pendingResolution = {
        choices: [res], title: res + ' · 世界沦陷',
        text: '所有组都已全灭，' + (lead === 'blue' ? '西勒诺斯' : lead === 'green' ? '梅根-阿卡特' : '艾泽尔-赞-雷兹尔') + ' 的阵营笑到最后。'
      };
    });
    log(st, '所有组全灭：共享 ' + res + '。');
  };

  sc.epicOnGroupFinish = function (st, win, res, text) {
    var ep = epicOf(st), g = groupOf(st);
    if (!ep || !g) return;
    if (win) ep.won[g] = true;
    st.flags.wogWin = !!win;
    if (win) {
      groupsOf(ep).forEach(function (x) {
        var y = gs(ep, x);
        if (!y || y === st || y.phase !== 'ended' || y.flags.wogWin) return;
        y.flags.wogWin = true;
        y.pendingResolution = { choices: [res], title: res + ' · 外神之战落幕', text: text || '' };
      });
    }
  };

  var baseDamaged = sc.hooks.enemyDamaged;
  sc.hooks.enemyDamaged = function (st, ctx) {
    if (baseDamaged) baseDamaged(st, ctx);
    var e = ctx && ctx.enemy, ep = epicOf(st);
    if (!e || !ep || ep.bossDefeated) return;
    var color = BOSS_COLOR[e.key];
    if (!color) return;
    var amount = Number(ctx.amount) || 0;
    if (amount <= 0) return;
    ep.bossHealth[color] = Math.max(0, (Number(ep.bossHealth[color]) || 0) - amount);
    groupsOf(ep).forEach(function (g) {
      var b = bossIn(gs(ep, g) || {}, color);
      if (b) { b.health = ep.bossHealth[color]; b.maxHealth = Number(b.maxHealth) || ep.bossHealth[color]; }
    });
    log(st, '外神全局生命剩余 ' + ep.bossHealth[color] + '。');
    if (ep.bossHealth[color] <= 0) ep.bossDefeated = true;
  };

  var baseDefeated = sc.hooks.enemyDefeated;
  sc.hooks.enemyDefeated = function (st, ctx) {
    var e = ctx && ctx.enemy, ep = epicOf(st);
    var color = e && BOSS_COLOR[e.key];
    if (!ep || !color) { if (baseDefeated) baseDefeated(st, ctx); return; }
    if (!ep.bossDefeated) {
      ep.bossHealth[color] = 0;
      ep.bossDefeated = true;
    }
    if (ep.bossResolved) return;
    ep.bossResolved = true;
    groupsOf(ep).forEach(function (g) {
      var x = gs(ep, g);
      if (!x) return;
      var b = bossIn(x, color);
      if (b) b.health = 0;
      if (x.phase !== 'ended') baseDefeated(x, { enemy: b || e });
    });
    log(st, '外神全局生命归零：所有仍在战斗的组共同获胜。');
  };

  var baseGroupChoice = sc.hooks.choiceResolved;
  sc.hooks.choiceResolved = function (st, ctx) {
    if (ctx && ctx.id === 'wogGroup') {
      if (String(ctx.choice) === 'EPIC') {
        initEpic(st);
        log(st, '本局为 Epic Multiplayer Mode：各组独立游玩，共享三色议程全局阈值与外神全局生命。');
      } else {
        log(st, '本局为 Single Group Mode。');
      }
      return;
    }
    if (baseGroupChoice) baseGroupChoice(st, ctx);
  };
  sc.initEpic = initEpic;
  sc.epicMode = true;
})();
