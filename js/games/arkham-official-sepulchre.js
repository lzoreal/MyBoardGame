/* Sepulchre of the Sleeper（11673）手工化：沉睡者之陵 */
(function () {
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var H = E.helpers;

  var L = {
    rest: '11676',
    ambition: '11677',
    resilience: '11678',
    infinity: '11679',
    defiance: '11680',
    voyage: '11681'
  };
  var ALCOVES = [L.ambition, L.resilience, L.infinity, L.defiance, L.voyage];
  var ARTIFACTS = [
    { key: 'sepBarrier', cardId: '11552', name: '屏障节点' },
    { key: 'sepMask', cardId: '11582', name: '骇人“面具”' },
    { key: 'sepTablet', cardId: '11611', name: '潮汐碑匾' },
    { key: 'sepShard', cardId: '11638', name: '伊库勒刻特碎片' },
    { key: 'sepClaw', cardId: '11672a', name: '黑曜石之爪' }
  ];
  var ALCOVE_ART = {
    '11677': 'sepClaw',
    '11678': 'sepBarrier',
    '11679': 'sepTablet',
    '11680': 'sepMask',
    '11681': 'sepShard'
  };
  var ALCOVE_TEST = { '11677': 'will', '11678': 'combat', '11679': 'intellect', '11680': 'agility' };
  var LOC_NAMES = {
    '11676': '入梦者之墓', '11677': '咒刻凹室', '11678': '咒刻凹室',
    '11679': '咒刻凹室', '11680': '咒刻凹室', '11681': '咒刻凹室'
  };

  function log(state, text) { H.log(state, text); }
  function living(state) { return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; }); }
  function locOf(state, id) { return (state.locations || {})[id]; }
  function cthulhu(state) { return (state.enemies || []).find(function (e) { return String(e.cardId) === '11674b'; }); }
  function isAwake(state) { return !!(state.agenda && Number(state.agenda.stage) >= 2); }
  function threshold(state) { return (state.players || []).length <= 2 ? 8 : 6; }
  function disturbance(state) { return Number(state.agenda && state.agenda.doom) || 0; }
  function artifact(state, key) { return (state.storyAssets || []).find(function (a) { return a.key === key; }); }
  function curInv(state) { return state.inv || (state.players || [])[0]; }
  function hasAttachment(state, id, inv) {
    return (state.attachments || []).some(function (a) {
      return a && String(a.cardId) === String(id) && a.targetType === 'player'
        && (!inv || String(a.targetId) === String(inv.id));
    });
  }
  function removeAttachment(state, id, inv) {
    state.attachments = (state.attachments || []).filter(function (a) {
      return !(a && String(a.cardId) === String(id) && a.targetType === 'player'
        && (!inv || String(a.targetId) === String(inv.id)));
    });
  }
  function randomDiscard(state, inv, n) {
    var hand = inv.hand || [];
    for (var i = 0; i < (n || 1) && hand.length; i++) {
      var idx = Math.floor((state.rng || Math.random)() * hand.length);
      hand.splice(idx, 1);
    }
    inv.hand = hand;
  }
  function artifactAt(state, locId) {
    var keys = Object.keys(ALCOVE_ART);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i] === String(locId)) return artifact(state, ALCOVE_ART[keys[i]]);
    }
    return null;
  }
  function addArtifactDoom(state, sa, n) {
    if (!sa) return;
    sa.doom = Math.max(0, (Number(sa.doom) || 0) + (n == null ? 1 : n));
    log(state, sa.name + ' 上放置 ' + (n == null ? 1 : n) + ' 个毁灭标记（当前 ' + sa.doom + '）。');
  }
  function groupClues(state, atLoc) {
    return living(state).filter(function (p) { return !atLoc || p.location === atLoc; })
      .reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
  }
  function spendGroup(state, need, atLoc) {
    var players = living(state).filter(function (p) { return !atLoc || p.location === atLoc; });
    var left = Math.min(need, players.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0));
    players.forEach(function (p) {
      var take = Math.min(Number(p.clues) || 0, left);
      p.clues -= take; left -= take;
    });
  }
  function addDisturbance(state, n) {
    if (!state.agenda || state.agenda.none) return;
    state.agenda.doom = (Number(state.agenda.doom) || 0) + (Number(n) || 0);
    log(state, '扰动指数提升到 ' + disturbance(state) + '。');
    if (state.agenda.stage === 1 && disturbance(state) >= threshold(state)) H.advanceAgenda(state);
  }
  function spawnCthulhu(state) {
    if (cthulhu(state)) return cthulhu(state);
    var e = H.spawnEnemy(state, 'sepCthulhu', L.rest);
    if (e) {
      e.exhausted = false; e.engaged = false; e.engagedWith = [];
      e.boss = true;
      log(state, '克苏鲁从入梦者之墓中苏醒。');
    }
    return e;
  }
  function artifactCommon(state, sa, inv) {
    if (!isAwake(state) || !cthulhu(state) || (Number(sa.doom) || 0) <= 0) return null;
    if (Number(sa.doomUsedRound) === Number(state.round)) return null;
    return {
      label: '快速：移除1毁灭，克苏鲁本轮 -1攻击/-1躲避',
      cost: 0,
      can: function () { return cthulhu(state) ? '' : '克苏鲁不在场'; },
      use: function (s) {
        sa.doom = Math.max(0, (Number(sa.doom) || 0) - 1);
        sa.doomUsedRound = s.round;
        var e = cthulhu(s);
        if (e) {
          s.flags.sepCthulhuDebuff = (Number(s.flags.sepCthulhuDebuff) || 0) + 1;
          s.flags.sepCthulhuDebuffRound = s.round;
          e.relentless = false;
        }
        log(s, '从 ' + sa.name + ' 移除1个毁灭标记；克苏鲁本轮失去无情并获得 -1 攻击/-1 躲避。');
        return { ok: true, text: sa.name + '：克苏鲁被削弱。' };
      }
    };
  }
  function printedArtifact(state, sa, inv) {
    if (sa.key === 'sepClaw') return {
      label: '快速：横置黑曜石之爪，移动到至多2连接外的地点',
      cost: 0,
      can: function () { return sa.exhausted ? '已横置' : ''; },
      use: function (s) {
        var here = locOf(s, inv.location);
        var targets = ALCOVES.filter(function (id) { return String(id) !== String(inv.location); });
        sa.exhausted = true;
        s.pendingChoice = {
          id: 'sepClawMove', inv: inv.id, invName: inv.name, title: '黑曜石之爪',
          text: '选择一处至多2个连接外的地点。',
          options: targets.map(function (id) { return { key: 'move:' + id, label: '移动到 ' + locOf(s, id).name }; }),
          data: {}
        };
        return { ok: true, text: '黑曜石之爪启动。' };
      }
    };
    if (sa.key === 'sepMask') return {
      label: '快速：受1点直接恐惧，对本地一个敌人造成2点伤害',
      cost: 0,
      can: function () { return sa.exhausted ? '已横置' : ''; },
      use: function (s) {
        var here = locOf(s, inv.location);
        var e = (s.enemies || []).find(function (x) { return x.location === here.id && Number(x.health) > 0; });
        if (!e) return { ok: false, msg: '本地没有敌人' };
        sa.exhausted = true;
        H.takeHorror(s, inv, 1, { direct: true });
        H.damageEnemy(s, e, 2);
        return { ok: true, text: '骇人“面具”对 ' + e.name + ' 造成2点伤害。' };
      }
    };
    return null;
  }

  var s = E.defineScenario({
    key: 'oa_11673', scenarioId: '11673',
    chapter: 'The Drowned City Campaign Expansion',
    campaign: 'The Drowned City · 官方剧本',
    name: '沉睡者之陵', subtitle: 'Sepulchre of the Sleeper', englishName: 'Sepulchre of the Sleeper',
    order: 110600, xp: 10, fidelity: 'manual',
    start: L.rest, startLabel: '进入入梦者之墓',
    canResign: false,
    intro: '黑水之下，克苏鲁在拉莱耶的入梦者之墓中沉睡。你们带着五件神器走进最后的墓室。',
    how: '官方战役指南：入梦者之墓居中，五张咒刻凹室环绕；每位调查员从入梦者之墓开始。将已获得的五件神器剧情支援分配给调查员。第1幕「城市之下」没有毁灭阈值，所有本应放在非剧情支援上的毁灭改为扰动指数；扰动达到6（1–2人时为8）后克苏鲁苏醒。第2幕击败克苏鲁即获胜。',
    locations: {
      [L.rest]: { x: 50, y: 49, clues: 5, shroud: 1, revealed: true, traits: '拉莱耶.巢穴', text: '强制：调查员在本地点检定失败后，扰动指数+1。' },
      [L.ambition]: { x: 50, y: 15, clues: 1, shroud: 4, revealed: true, traits: '拉莱耶.字符', text: '强制：克苏鲁进入本地时，每位调查员随机弃1张手牌。行动：意志(5)成功，在黑曜石之爪上放1毁灭。' },
      [L.resilience]: { x: 84, y: 34, clues: 1, shroud: 4, revealed: true, traits: '拉莱耶.字符', text: '强制：克苏鲁进入本地时，每位调查员受1点直接伤害。行动：武力(5)成功，在屏障节点上放1毁灭。' },
      [L.infinity]: { x: 71, y: 79, clues: 1, shroud: 4, revealed: true, traits: '拉莱耶.字符', text: '强制：克苏鲁进入本地时，每位调查员受1点直接恐惧。行动：智力(5)成功，在潮汐碑匾上放1毁灭。' },
      [L.defiance]: { x: 29, y: 79, clues: 1, shroud: 4, revealed: true, traits: '拉莱耶.字符', text: '强制：克苏鲁进入本地时，每位调查员失去2资源。行动：敏捷(5)成功，在骇人“面具”上放1毁灭。' },
      [L.voyage]: { x: 16, y: 34, clues: 1, shroud: 4, revealed: true, traits: '拉莱耶.字符', text: '强制：克苏鲁进入本地时，每位调查员将牌库顶卡牌移出游戏。行动共同花费1/人线索：在伊库勒刻特碎片上放1毁灭。' }
    },
    act: [
      {
        stage: 1, cardId: '11673a', name: '准备神器', label: '本场景没有幕 · 准备神器', clues: 0,
        autoAdvance: false, manualAdvance: false,
        text: '本场景没有幕。准备神器，等待克苏鲁苏醒；在扰动达到阈值后进入第2议程。'
      }
    ],
    agenda: [
      {
        cardId: '11674', name: '城市之下', label: '议程1 · 城市之下', doom: 8,
        text: '强制：毁灭标记将要放到非剧情支援时，改为在冒险参考卡上放1资源作为扰动。扰动达到6（1–2人时8）立即推进。',
        backText: '克苏鲁苏醒；将克苏鲁生成在入梦者之墓。'
      },
      {
        cardId: '11675', name: '克苏鲁苏醒', label: '议程2 · 克苏鲁苏醒', doom: 100,
        text: '强制：毁灭放到本议程时，每位调查员受1点直接恐惧。快速：从你控制的神器上移除1毁灭，克苏鲁失去无情并 -1攻击/-1躲避直到本轮结束（每件每轮一次）。目标：击败克苏鲁（→R1）。',
        backText: '每位幸存调查员发疯，战役失败。'
      }
    ],
    enemies: {
      sepCthulhu: {
        card: '11674b', cardId: '11674b', name: '克苏鲁', fight: 5, evade: 5,
        health: 20, healthPerInvestigator: true, damage: 3, horror: 3, victory: 5,
        hunter: true, massive: true, boss: true, elite: true,
        traits: '古神. 精英',
        text: '猎手。庞大。无情。生成：入梦者之墓。强制：克苏鲁被躲避后，重整他，或克苏鲁所在地点的每位调查员受1点直接伤害。'
      },
      sepStarMonstrous: {
        card: '11725', cardId: '11725', name: '骇人的星之眷族', fight: 2, evade: 2, health: 6,
        damage: 1, horror: 1, victory: 1, hunter: true, massive: true, relentless: true,
        traits: '怪物.星之眷族.精英',
        text: '猎手。庞大。无情。猎物——战力最高。强制：攻击或躲避时揭示旧日印记，治愈其1点伤害。'
      },
      sepStarInfected: {
        card: '11726', cardId: '11726', name: '感染的星之眷族', fight: 2, evade: 4, health: 3,
        damage: 0, horror: 1, victory: 1, hunter: true, relentless: true,
        defeatHealsFully: true,
        traits: '怪物.星之眷族.精英',
        text: '猎手。无情。猎物——敏捷最高。第一次将被击败时治愈全部伤害并重整。旧日印记：受1点恐惧。'
      },
      sepStarCoral: {
        card: '11727', cardId: '11727', name: '珊瑚星之眷族', fight: 3, evade: 3, health: 5,
        damage: 1, horror: 0, victory: 1, hunter: true, relentless: true,
        traits: '怪物.星之眷族.精英',
        text: '猎手。无情。猎物——意志最高。有伤害时获得警戒和反击。旧日印记：受1点伤害。'
      },
      sepStarObserver: {
        card: '11728', cardId: '11728', name: '星之眷族观测者', fight: 4, evade: 3, health: 4,
        damage: 1, horror: 1, victory: 1, hunter: true, aloof: true,
        traits: '怪物.星之眷族.精英',
        text: '冷漠。猎手。猎物——智力最高。调查其地点时揭示旧日印记：它与你交战并立即攻击。'
      }
    },
    encounters: [
      { key: 'sepFhtagn1', cardId: '11741', name: '“克苏鲁·弗塔根！”', effect: 'sepFhtagn' },
      { key: 'sepFhtagn2', cardId: '11741', name: '“克苏鲁·弗塔根！”', effect: 'sepFhtagn' },
      { key: 'sepOppressive1', cardId: '11742', name: '压迫影响', effect: 'sepOppressive' },
      { key: 'sepOppressive2', cardId: '11742', name: '压迫影响', effect: 'sepOppressive' },
      { key: 'sepDomination', cardId: '11743', name: '统御主宰', effect: 'sepDomination' },
      { key: 'sepTortured1', cardId: '11749', name: '折磨幻象', effect: 'sepTortured' },
      { key: 'sepTortured2', cardId: '11749', name: '折磨幻象', effect: 'sepTortured' },
      { key: 'sepTortured3', cardId: '11749', name: '折磨幻象', effect: 'sepTortured' },
      { key: 'sepDrawnDark1', cardId: '11750', name: '拖入黑暗', effect: 'sepDrawnDark' },
      { key: 'sepDrawnDark2', cardId: '11750', name: '拖入黑暗', effect: 'sepDrawnDark' },
      { key: 'sepDrawnDark3', cardId: '11750', name: '拖入黑暗', effect: 'sepDrawnDark' },
      { key: 'sepArchitecture1', cardId: '11739', name: '恢弘楼宇', effect: 'sepArchitecture' },
      { key: 'sepArchitecture2', cardId: '11739', name: '恢弘楼宇', effect: 'sepArchitecture' },
      { key: 'sepMasonry1', cardId: '11740', name: '石楼坍圮', effect: 'sepMasonry' },
      { key: 'sepMasonry2', cardId: '11740', name: '石楼坍圮', effect: 'sepMasonry' },
      { key: 'sepStarMonstrous', cardId: '11725', name: '骇人的星之眷族', enemy: 'sepStarMonstrous' },
      { key: 'sepStarInfected', cardId: '11726', name: '感染的星之眷族', enemy: 'sepStarInfected' },
      { key: 'sepStarCoral', cardId: '11727', name: '珊瑚星之眷族', enemy: 'sepStarCoral' },
      { key: 'sepStarObserver', cardId: '11728', name: '星之眷族观测者', enemy: 'sepStarObserver' },
      { key: 'sepRotten1', cardId: '01163', name: '腐烂的尸体', effect: 'sepRotten' },
      { key: 'sepRotten2', cardId: '01163', name: '腐烂的尸体', effect: 'sepRotten' },
      { key: 'sepRotten3', cardId: '01163', name: '腐烂的尸体', effect: 'sepRotten' },
      { key: 'sepFrozen1', cardId: '01164', name: '呆若木鸡', effect: 'sepFrozen' },
      { key: 'sepFrozen2', cardId: '01164', name: '呆若木鸡', effect: 'sepFrozen' },
      { key: 'sepDissonant1', cardId: '01165', name: '刺耳之声', effect: 'sepDissonant' },
      { key: 'sepDissonant2', cardId: '01165', name: '刺耳之声', effect: 'sepDissonant' },
      { key: 'sepAncients1', cardId: '01166', name: '远古恶魔', effect: 'sepAncients' },
      { key: 'sepAncients2', cardId: '01166', name: '远古恶魔', effect: 'sepAncients' },
      { key: 'sepAncients3', cardId: '01166', name: '远古恶魔', effect: 'sepAncients' }
    ],
    resolutions: {
      R1: { result: 'win', title: 'R1 · 克苏鲁沉入黑水', text: '克苏鲁倒退回中央水池，拉莱耶开始下沉。你们带着神器离开，阻止了古神的苏醒。' }
    },
    winText: '克苏鲁沉入黑水，沉睡者之陵重新闭合。',
    loseText: '克苏鲁苏醒，探险队被黑水与疯狂吞没。'
  });

  s.hooks.setup = function (state) {
    Object.keys(LOC_NAMES).forEach(function (id) {
      var l = locOf(state, id);
      if (l) l.name = LOC_NAMES[id];
    });
    ALCOVES.forEach(function (id) {
      var l = locOf(state, id);
      if (!l) return;
      l.inPlay = true; l.revealed = true; l.links = [L.rest];
      l.baseClues = Number(l.clues) || 1;
    });
    var rest = locOf(state, L.rest);
    if (rest) { rest.inPlay = true; rest.revealed = true; rest.links = ALCOVES.slice(); }
    (state.players || []).forEach(function (p) { p.location = L.rest; });

    state.storyAssets = [];
    ARTIFACTS.forEach(function (a, i) {
      var owner = (state.players || [])[i % Math.max(1, (state.players || []).length)];
      state.storyAssets.push({
        key: a.key, cardId: a.cardId, name: a.name, controller: owner.id,
        location: owner.location, exhausted: false, doom: 0
      });
    });
    state.flags.sepArtifacts = ARTIFACTS.map(function (a) { return a.key; });
    state.flags.sepCthulhuDebuff = 0;
    state.flags.sepCthulhuDebuffRound = 0;
    state.flags.sepDisturbance = 0;
    state.agenda.max = threshold(state);
    log(state, 'setup：入梦者之墓居中，5 张咒刻凹室环绕；全员从入梦者之墓开始；5 件神器已分配。扰动阈值 ' + threshold(state) + '。');
  };

  s.actionCost = function (state, inv, kind) {
    if (!inv || !hasAttachment(state, '01164', inv)) return 0;
    if (['move', 'fight', 'evade'].indexOf(String(kind)) < 0) return 0;
    return inv.sepFrozenExtraPaid ? 0 : 1;
  };
  s.actionCostPaid = function (state, inv, kind) {
    if (!inv || !hasAttachment(state, '01164', inv)) return;
    if (['move', 'fight', 'evade'].indexOf(String(kind)) < 0) return;
    inv.sepFrozenExtraPaid = true;
  };
  s.playBlocked = function (state, inv, card) {
    if (!inv || !card || !hasAttachment(state, '01165', inv)) return false;
    return card.type === 'asset' || card.type === 'event';
  };
  s.hooks.turnStart = function (state, payload) {
    var who = payload && payload.inv;
    if (who) who.sepFrozenExtraPaid = false;
  };
  s.hooks.playerTurnEnd = function (state, payload) {
    var who = payload && payload.inv;
    if (!who || state.phase === 'ended' || !hasAttachment(state, '01164', who)) return;
    H.runTestThen(state, 'will', 3, state.rng || Math.random, { inv: who }, function (ok) {
      if (ok) {
        removeAttachment(state, '01164', who);
        log(state, who.name + ' 摆脱了呆若木鸡。');
      } else {
        log(state, who.name + ' 仍呆若木鸡，回合结束意志(3)检定失败。');
      }
      return { ok: true, state: state };
    });
  };
  s.hooks.roundEnd = function (state) {
    var found = false;
    (state.players || []).forEach(function (p) {
      if (hasAttachment(state, '01165', p)) {
        removeAttachment(state, '01165', p);
        found = true;
      }
    });
    if (found) log(state, '轮末：刺耳之声从所有威胁区弃掉。');
  };

  s.locationAbilitiesFor = function (state, loc, inv) {
    var out = [];
    if (!loc || loc.inPlay === false || !loc.revealed) return out;
    var art = artifactAt(state, loc.id);
    if (!art) return out;

    function extraDoom(s, baseText) {
      var need = Math.max(1, living(s).length);
      if (groupClues(s, loc.id) < need) return { ok: true, text: baseText };
      s.pendingChoice = {
        id: 'sepExtraDoom', inv: inv.id, invName: inv.name, title: '咒刻凹室',
        text: '可共同花费 ' + need + ' 线索，再放置1个毁灭标记。',
        options: [
          { key: 'spend', label: '花费 ' + need + ' 线索，额外放1毁灭' },
          { key: 'skip', label: '不额外支付' }
        ], data: { key: art.key, loc: loc.id }
      };
      return { ok: true, text: baseText };
    }

    if (loc.id === L.voyage) {
      out.push({
        label: '行动：共同花费 ' + Math.max(1, living(state).length) + ' 线索，放1毁灭',
        cost: 1,
        can: function () { return groupClues(state, loc.id) >= Math.max(1, living(state).length) ? '' : '线索不足'; },
        use: function (s) {
          var need = Math.max(1, living(s).length);
          spendGroup(s, need, loc.id);
          addArtifactDoom(s, art, 1);
          return extraDoom(s, '伊库勒刻特碎片获得1毁灭。');
        }
      });
    } else {
      out.push({
        label: '行动：' + ({ will: '意志', combat: '武力', intellect: '智力', agility: '敏捷' }[ALCOVE_TEST[loc.id]]) + '(5) 成功，放1毁灭',
        cost: 1,
        can: function () { return ''; },
        use: function (s) {
          H.runTestThen(s, ALCOVE_TEST[loc.id], 5, s.rng || Math.random, { inv: inv }, function (ok) {
            if (ok) {
              addArtifactDoom(s, art, 1);
              return extraDoom(s, art.name + '获得1毁灭。');
            }
            log(s, '检定失败，未放置毁灭标记。');
            return { ok: true, state: s };
          });
          return { ok: true, text: '进行检定。' };
        }
      });
    }
    return out;
  };

  s.hooks.testResolved = function (state, info) {
    if (!info || !state.inv) return;
    var here = locOf(state, state.inv.location);
    if (here && here.id === L.rest && !info.success) addDisturbance(state, 1);
    var by = Number(state.lastTest && state.lastTest.by) || 0;
    if (info.token === 'cultist' && !info.success) {
      log(state, '邪教徒标记：抽取遭遇牌库顶卡牌。' + (by >= 3 ? '失败至少3点，该卡获得险境和涌动。' : ''));
      if (!state.pendingEncounter && !state.pendingChoice) H.drawEncounter(state, state.rng || Math.random, state.inv, { reaction: true });
      if (by >= 3 && !state.pendingEncounter && !state.pendingChoice) H.drawEncounter(state, state.rng || Math.random, state.inv, { reaction: true });
    }
    if (info.token === 'tablet' && !info.success) {
      var n = Math.max(1, by);
      for (var i = 0; i < n; i++) {
        if ((state.inv.hand || []).length) randomDiscard(state, state.inv, 1);
        else H.takeHorror(state, state.inv, 1, { direct: true });
      }
      log(state, '石板标记：失败 ' + by + ' 点，受恐惧或弃手牌。');
    }
    if (info.token === 'elder_thing' && !info.success) {
      log(state, '旧日印记：再揭示一个混乱标记。');
      H.revealChaosTokens(state, 1, state.rng || Math.random);
    }
    if (info.token === 'elder_thing') {
      var star = null;
      if (info.evadeEnemyId) {
        star = (state.enemies || []).find(function (e) { return String(e.id) === String(info.evadeEnemyId); });
      } else if (info.stat === 'combat' && state.inv) {
        star = (state.enemies || []).find(function (e) {
          return e.location === state.inv.location
            && ['11725', '11726', '11727', '11728'].indexOf(String(e.cardId)) >= 0;
        });
      }
      if (star && String(star.cardId) === '11725') {
        star.health = Math.min(Number(star.maxHealth) || 6, (Number(star.health) || 0) + 1);
        log(state, '骇人的星之眷族：旧日印记触发，治愈1点伤害。');
      } else if (star && String(star.cardId) === '11726') {
        H.takeHorror(state, state.inv, 1);
        log(state, '感染的星之眷族：旧日印记触发，受到1点恐惧。');
      } else if (star && String(star.cardId) === '11727') {
        H.takeDamage(state, state.inv, 1);
        log(state, '珊瑚星之眷族：旧日印记触发，受到1点伤害。');
      }
    }
    if (info.token === 'skull') log(state, '骷髅标记：扰动 ' + disturbance(state) + '。');
  };

  s.hooks.doomPlaced = function (state, info) {
    if (!isAwake(state) || !info || Number(info.amount) <= 0) return;
    living(state).forEach(function (p) { H.takeHorror(state, p, 1, { direct: true }); });
    log(state, '毁灭放到克苏鲁苏醒议程：每位调查员受1点直接恐惧。');
  };
  s.agendaDoomGuard = function (state) {
    if (state.agenda && state.agenda.stage === 1 && disturbance(state) >= threshold(state)) H.advanceAgenda(state);
  };

  s.hooks.agendaAdvanced = function (state, info) {
    if (!info || info.from !== 1) return;
    state.agenda.doom = 0;
    spawnCthulhu(state);
    log(state, '议程1推进：克苏鲁在入梦者之墓苏醒，第2幕开始。');
  };

  s.hooks.enemyMoved = function (state, info) {
    var e = info && info.enemy, to = info && info.to;
    if (!e || String(e.cardId) !== '11674b' || !to) return;
    var here = locOf(state, to);
    if (!here || ALCOVES.indexOf(String(here.id)) < 0) return;
    living(state).forEach(function (p) {
      if (here.id === L.ambition) {
        var hand = p.hand || [];
        if (hand.length) { p.hand = hand.slice(0, hand.length - 1); }
      } else if (here.id === L.resilience) H.takeDamage(state, p, 1, { direct: true });
      else if (here.id === L.infinity) H.takeHorror(state, p, 1, { direct: true });
      else if (here.id === L.defiance) p.resources = Math.max(0, (Number(p.resources) || 0) - 2);
      else if (here.id === L.voyage) {
        var deck = p.deck || [];
        if (deck.length) { state.gameRemoved = (state.gameRemoved || []).concat(deck.slice(0, 1)); p.deck = deck.slice(1); }
      }
    });
    log(state, '克苏鲁进入 ' + here.name + '，结算该凹室的强制效果。');
  };

  s.hooks.enemyEvaded = function (state, info) {
    var e = info && info.enemy;
    if (!e || String(e.cardId) !== '11674b') return;
    state.pendingChoice = {
      id: 'sepEvadeCthulhu', inv: state.inv && state.inv.id, invName: state.inv && state.inv.name,
      title: '克苏鲁被躲避', text: '选择：重整克苏鲁，或克苏鲁所在地点的每位调查员受1点直接伤害。',
      options: [{ key: 'ready', label: '重整克苏鲁' }, { key: 'damage', label: '每人受1点直接伤害' }],
      data: {}
    };
  };

  s.hooks.choiceResolved = function (state, info) {
    if (!info) return;
    if (info.id === 'sepExtraDoom') {
      var art = artifact(state, info.data && info.data.key);
      if (art && info.choice === 'spend') {
        var need = Math.max(1, living(state).length);
        if (groupClues(state, info.data.loc) >= need) {
          spendGroup(state, need, info.data.loc);
          addArtifactDoom(state, art, 1);
        }
      }
    }
    if (info.id === 'sepClawMove') {
      var locId = String(info.choice || '').replace(/^move:/, '');
      if (state.inv && locOf(state, locId)) {
        state.inv.location = locId;
        log(state, '黑曜石之爪将 ' + state.inv.name + ' 移动到 ' + locOf(state, locId).name + '。');
      }
    }
    if (info.id === 'sepFhtagnChoice') {
      var who = (state.players || []).find(function (p) { return String(p.id) === String(info.inv); });
      if (!who) return;
      if (info.choice === 'horror') H.takeHorror(state, who, 2);
      else {
        var at = living(state).filter(function (p) { return p.location === info.data.loc; });
        if (at[0]) H.takeDamage(state, at[0], 1, { direct: true });
      }
    }
    if (info.id === 'sepDominationChoice') {
      if (info.choice === 'doom') H.addDoom(state, 1);
      else if (info.choice === 'discard') living(state).forEach(function (p) { randomDiscard(state, p, 2); });
      else living(state).forEach(function (p) { p.actions = Math.max(0, (Number(p.actions) || 0) - 1); });
      log(state, '统御主宰：' + info.choice + '。');
    }
    if (info.id === 'sepEvadeCthulhu') {
      var e = cthulhu(state);
      if (!e) return;
      if (info.choice === 'ready') { e.exhausted = false; log(state, '克苏鲁重整。'); }
      else {
        var here = locOf(state, e.location);
        living(state).filter(function (p) { return here && p.location === here.id; })
          .forEach(function (p) { H.takeDamage(state, p, 1, { direct: true }); });
      }
    }
  };

  s.hooks.enemyWouldBeDefeated = function (state, info) {
    var e = info && info.enemy;
    if (!e || String(e.cardId) !== '11726' || e.sepStarRevived) return;
    e.sepStarRevived = true;
    e.health = Number(e.maxHealth) || 3;
    e.exhausted = false;
    e.engaged = false;
    if (info) info.prevented = true;
    log(state, '感染的星之眷族第一次将被击败：治愈全部伤害并重整。');
  };

  s.hooks.enemyDamaged = function (state, info) {
    var e = info && info.enemy;
    if (!e || String(e.cardId) !== '11727') return;
    if (Number(e.health) > 0) e.alert = true;
    if (Number(e.health) > 0) e.retaliate = true;
  };

  s.hooks.investigate = function (state, info) {
    if (!info || !info.inv || !info.location) return;
    var obs = (state.enemies || []).find(function (e) {
      return String(e.cardId) === '11728' && e.location === info.location.id && Number(e.health) > 0;
    });
    if (!obs) return;
    var tok = H.revealChaosTokens(state, 1, state.rng || Math.random)[0];
    if (String(tok) !== 'elder_thing') return;
    obs.engaged = true;
    obs.engagedWith = [info.inv.id];
    obs.exhausted = false;
    log(state, '星之眷族观测者：旧日印记触发，与你交战并立即攻击。');
    H.takeDamage(state, info.inv, Number(obs.damage) || 1);
    H.takeHorror(state, info.inv, Number(obs.horror) || 1);
  };

  s.hooks.enemyDefeated = function (state, info) {
    var e = info && info.enemy;
    if (!e || String(e.cardId) !== '11674b') return;
    state.victoryDisplay = state.victoryDisplay || [];
    state.victoryDisplay.push({ cardId: '11674b', name: '克苏鲁' });
    log(state, '克苏鲁被击败，沉回入梦者之墓的黑水。');
    var survivors = living(state);
    var fallen = (state.players || []).filter(function (p) { return p.defeated; });
    if (!survivors.length) {
      H.endGame(state, 'lose', 'R1：克苏鲁沉入黑水，但所有调查员都已被击败。');
      return;
    }
    if (fallen.length) {
      H.endGame(state, 'win', 'R1：克苏鲁沉入黑水，幸存者带着神器离开；被击败的调查员按战役记录结算创伤。');
      return;
    }
    H.endGame(state, 'win', s.winText);
  };

  s.hooks.roundStart = function (state) {
    if (state.flags.sepCthulhuDebuffRound !== state.round) {
      state.flags.sepCthulhuDebuff = 0;
    }
    var e = cthulhu(state);
    if (e) e.relentless = true;
  };

  s.storyAbilityFor = function (state, sa, inv) {
    return artifactCommon(state, sa, inv) || printedArtifact(state, sa, inv);
  };

  s.handLimitFor = function (state, inv) {
    return 8 - (hasAttachment(state, '11750', inv) ? 3 : 0);
  };

  s.enemyBonus = function (state, e, key) {
    if (e && String(e.cardId) === '11674b' && (key === 'enemyFightBonus' || key === 'enemyEvadeBonus')) {
      var debuff = Number(state.flags.sepCthulhuDebuff) || 0;
      if (Number(state.flags.sepCthulhuDebuffRound) === Number(state.round)) return -debuff;
    }
    return 0;
  };

  s.tokenRules = {
    skull: function (state) {
      var d = disturbance(state);
      return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -d : -Math.min(6, d);
    },
    cultist: function (state) { return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -6 : -4; },
    tablet: function (state) { return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -6 : -4; },
    elder_thing: function (state) { return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -4 : -3; },
    elder_sign: 1
  };
  s.chaosBag = ['+1', '0', '0', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'skull', 'cultist', 'cultist', 'tablet', 'tablet', 'tablet', 'elder_thing', 'elder_sign'];

  s.statusFor = function (state) {
    return [
      '扰动 ' + disturbance(state) + ' / ' + threshold(state),
      '克苏鲁 ' + (cthulhu(state) ? (Math.max(0, Number(cthulhu(state).health) || 0) + ' / ' + cthulhu(state).maxHealth + ' 生命') : '沉睡')
    ];
  };
  s.actProgress = function (state) {
    return { label: '扰动 ' + disturbance(state) + ' / ' + threshold(state), value: Math.min(disturbance(state), threshold(state)), max: threshold(state) };
  };

  function testEncounter(state, stat, diff, rng, who, onFail) {
    H.runTestThen(state, stat, diff, rng || Math.random, { inv: who }, function (ok) {
      if (!ok) onFail(state, who, Math.max(1, Number(state.lastTest && state.lastTest.by) || 1));
      return { ok: true, state: state };
    });
  }
  E.registerEncounterEffect('sepFhtagn', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    testEncounter(state, 'combat', 3, rng, who, function (s, w) {
      s.pendingChoice = {
        id: 'sepFhtagnChoice', inv: w.id, invName: w.name, title: '“克苏鲁·弗塔根！”',
        text: '选择一项：受到2点恐惧，或对本地一位调查员造成1点直接伤害。',
        options: [{ key: 'horror', label: '受到2点恐惧' }, { key: 'damage', label: '本地调查员受1点直接伤害' }],
        data: { loc: w.location }
      };
    });
  });
  E.registerEncounterEffect('sepOppressive', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    var shroud = Number((locOf(state, who.location) || {}).shroud) || 2;
    testEncounter(state, 'will', shroud, rng, who, function (s, w) { H.takeHorror(s, w, 2); });
  });
  E.registerEncounterEffect('sepDomination', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    state.pendingChoice = {
      id: 'sepDominationChoice', inv: who.id, invName: who.name, title: '统御主宰',
      text: '选择一项：在当前议程放1毁灭；每位调查员弃2张手牌；每位调查员失去1个行动。',
      options: [
        { key: 'doom', label: '议程 +1 毁灭' },
        { key: 'discard', label: '每人弃2张手牌' },
        { key: 'action', label: '每人失去1个行动' }
      ], data: {}
    };
  });
  E.registerEncounterEffect('sepTortured', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    var diff = (who.hand || []).length <= 3 ? 5 : 3;
    testEncounter(state, 'will', diff, rng, who, function (s, w) {
      H.takeHorror(s, w, 1, { direct: true });
      randomDiscard(s, w, 1);
    });
  });
  E.registerEncounterEffect('sepDrawnDark', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    if (!hasAttachment(state, '11750', who)) {
      state.attachments = state.attachments || [];
      state.attachments.push({ cardId: '11750', name: '拖入黑暗', targetType: 'player', targetId: who.id, ownerId: who.id });
    }
    log(state, who.name + ' 的手牌上限减少3（最少1）。');
  });
  E.registerEncounterEffect('sepArchitecture', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    var shroud = Number((locOf(state, who.location) || {}).shroud) || 2;
    testEncounter(state, 'intellect', shroud, rng, who, function (s, w) {
      for (var i = 0; i < 3 && (w.hand || []).length; i++) randomDiscard(s, w, 1);
    });
  });
  E.registerEncounterEffect('sepMasonry', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    var shroud = Number((locOf(state, who.location) || {}).shroud) || 2;
    testEncounter(state, 'agility', shroud, rng, who, function (s, w) { H.takeDamage(s, w, 2); });
  });
  E.registerEncounterEffect('sepRotten', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    testEncounter(state, 'will', 3, rng, who, function (s, w, by) { H.takeHorror(s, w, by); });
  });
  E.registerEncounterEffect('sepFrozen', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    if (!hasAttachment(state, '01164', who)) {
      state.attachments = state.attachments || [];
      state.attachments.push({ cardId: '01164', name: '呆若木鸡', targetType: 'player', targetId: who.id, ownerId: who.id });
    }
    log(state, who.name + ' 每轮第一次移动/攻击/躲避须额外支付1行动；回合末意志(3)可弃掉。');
  });
  E.registerEncounterEffect('sepDissonant', function (state, card, rng, inv) {
    var who = inv || curInv(state);
    if (!hasAttachment(state, '01165', who)) {
      state.attachments = state.attachments || [];
      state.attachments.push({ cardId: '01165', name: '刺耳之声', targetType: 'player', targetId: who.id, ownerId: who.id });
    }
    log(state, who.name + ' 本轮不能打出支援或事件。');
  });
  E.registerEncounterEffect('sepAncients', function (state) {
    H.addDoom(state, 1);
    log(state, '远古恶魔：在当前议程放置1个毁灭标记。');
  });

  if (E.registerContent) E.registerContent({ scenarios: { oa_11673: s } });
})();
