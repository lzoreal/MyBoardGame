/* 重返地点被动：核心包 17 张
 *
 * 只接入有明确落点的地点卡。复杂且依赖尚未建模的子系统（钥匙、补给、裂口、
 * 地下墓穴牌库、宇宙地图等）会在后续批次单列，不在这里伪装成已实现。
 */
(function () {
  var E = window.ArkhamEngine;
  var H = E && E.helpers;
  if (!E || !H) return;

  var SPECS = {
    '50013': {
      kind: 'action',
      label: '队长行动：抽 3 张（2 行动）',
      cost: 2,
      can: function (state, inv) { return inv === state.players[0] ? null : '只有调查员队长可以执行'; },
      use: function (state, inv) { H.drawCards(state, inv, 3); return { text: inv.name + ' 在书房抽了 3 张牌' }; }
    },
    '50014': {
      kind: 'static',
      note: '位于会客厅时不能执行抽取行动',
      enter: function (state, inv) {
        if (!inv._rtNoDraw) inv._rtNoDraw = !!inv.noDrawActions;
        inv.noDrawActions = true;
      },
      leave: function (state, inv) {
        if (inv._rtNoDraw !== undefined) { inv.noDrawActions = !!inv._rtNoDraw; delete inv._rtNoDraw; }
      }
    },
    '50015': {
      kind: 'investigateFail',
      note: '调查卧室失败后随机弃 1 张手牌',
      fn: function (state, inv) {
        if (!(inv.hand || []).length) return H.log(state, '卧室：手牌为空，没有可弃的牌');
        var i = Math.floor(Math.random() * inv.hand.length);
        var id = inv.hand.splice(i, 1)[0];
        inv.discard.push(id);
        H.log(state, '卧室：' + inv.name + ' 随机弃掉 1 张手牌');
      }
    },
    '50016': {
      kind: 'testToken',
      note: '调查浴室检定失败并揭示符号标记时，失去剩余行动',
      fn: function (state, inv, payload) {
        var sym = String(payload.token || '');
        if (!/skull|cultist|tablet|auto|auto_fail/i.test(sym)) return;
        inv.actions = 0;
        H.log(state, '浴室：' + inv.name + ' 失去所有剩余行动，结束回合');
      }
    },
    '50017': {
      kind: 'enter',
      note: '走廊揭示后放置阁楼、地窖、会客厅',
      fn: function (state) { revealNamed(state, ['阁楼', '地窖', '会客厅']); }
    },
    '50018': {
      kind: 'enter',
      note: '阁楼揭示后放置远在房屋之上',
      fn: function (state) { revealNamed(state, ['远在房屋之上']); }
    },
    '50019': {
      kind: 'enterTest',
      note: '揭示开阔坟场后检定意志(4)，失败按差值逐人弃手牌',
      test: function (state, inv, rng) {
        H.runTestThen(state, 'will', 4, rng, { inv: inv }, function (success, diff, flow) {
          if (success) return H.log(state, '开阔坟场：意志检定通过');
          var n = Math.max(1, Number(flow && flow.diff) || (4 - (Number(flow && flow.total) || 0)));
          H.livingPlayers(state).forEach(function (p) { discardRandom(p, n); });
          H.log(state, '开阔坟场：检定失败，每位调查员随机弃掉 ' + n + ' 张手牌');
        });
      }
    },
    '50020': {
      kind: 'enter',
      note: '地窖揭示后放置远在房屋之下',
      fn: function (state) { revealNamed(state, ['远在房屋之下']); }
    },
    '50021': {
      kind: 'enterTest',
      note: '揭示食尸鬼洞穴后检定敏捷(3)，失败生成鼠群',
      test: function (state, inv, rng) {
        H.runTestThen(state, 'agi', 3, rng, { inv: inv }, function (success) {
          if (success) return H.log(state, '食尸鬼洞穴：敏捷检定通过');
          var pos = state.enemies.length;
          H.spawnEnemy(state, 'rats', inv.location);
          H.log(state, '食尸鬼洞穴：检定失败，鼠群生成并交战');
          if (state.enemies[pos]) state.enemies[pos].engaged = true;
        });
      }
    },
    '50027': {
      kind: 'action',
      label: '东城区：给支援放 2 个补给/子弹（每场一次）',
      once: 'rt50027',
      can: function (state, inv) { return (inv.assetInstances || []).length ? null : '你没有在场支援'; },
      use: function (state, inv) {
        var a = inv.assetInstances[0];
        a.uses = (Number(a.uses) || 0) + 2;
        return { text: (a.name || '支援') + ' 获得 2 个补给/子弹标记' };
      }
    },
    '50028': {
      kind: 'action',
      label: '北区：移动到任意阿卡姆地点（每场一次）',
      once: 'rt50028',
      use: function (state, inv) {
        var dest = Object.keys(state.locations).map(function (id) { return state.locations[id]; }).filter(function (l) {
          return l && l.id !== inv.location && (l.traits || '').indexOf('阿卡姆') >= 0;
        })[0];
        if (!dest) return { ok: false, msg: '场上没有其他阿卡姆地点' };
        H.moveInvestigator(state, inv, dest.id);
        return { text: inv.name + ' 从北区移动到 ' + dest.name };
      }
    },
    '50029': {
      kind: 'action',
      label: '米斯卡塔尼克大学：受 2 恐惧，获得 1 线索（每场一次）',
      once: 'rt50029',
      use: function (state, inv) {
        H.takeHorror(state, inv, 2);
        inv.clues = (Number(inv.clues) || 0) + 1;
        return { text: inv.name + ' 受到 2 点恐惧，从供应堆获得 1 个线索' };
      }
    },
    '50030': {
      kind: 'action',
      label: '河岸城：弃手牌，移除异教徒毁灭（团队每场一次）',
      once: 'rt50030',
      can: function (state, inv) { return (inv.hand || []).length ? null : '你没有手牌'; },
      use: function (state, inv) {
        var idx = 0, best = -1;
        (inv.hand || []).forEach(function (id, i) {
          var icons = (E.CARDS[id] && E.CARDS[id].willpowerIcons) || 0;
          if (icons > best) { best = icons; idx = i; }
        });
        var id = inv.hand.splice(idx, 1)[0];
        inv.discard.push(id);
        var n = Math.max(1, best);
        var cultist = state.enemies.filter(function (e) { return (e.traits || '').indexOf('异教徒') >= 0; })[0];
        if (cultist) { cultist.doom = Math.max(0, (Number(cultist.doom) || 0) - n); }
        return { text: '河岸城：弃掉 1 张手牌，移除异教徒 ' + n + ' 个毁灭标记' };
      }
    },
    '50033': {
      kind: 'testSuccess',
      note: '本地调查员结算诡计检定成功时获得涌动（团队每轮一次）',
      fn: function (state) {
        if (state._rtSurgeRound === state.round) return;
        state._rtSurgeRound = state.round;
        state._rtPendingSurge = true;
        H.log(state, '阿卡姆密林：下一次诡计获得涌动');
      }
    },
    '50034': {
      kind: 'extraToken',
      note: '调查本地时额外揭示并结算一个混乱标记',
      mode: 'investigate'
    },
    '50035': { kind: 'damageCap', note: '本地每个敌人每次被攻击受到的伤害不能超过 1 点' },
    '50036': {
      kind: 'extraToken',
      note: '在本地躲避时额外揭示并结算一个混乱标记',
      mode: 'evade'
    }
  };
  E.returnToLocationSpecs = SPECS;

  function discardRandom(inv, n) {
    for (var i = 0; i < n; i++) {
      if (!(inv.hand || []).length) return;
      var idx = Math.floor(Math.random() * inv.hand.length);
      inv.discard.push(inv.hand.splice(idx, 1)[0]);
    }
  }

  function revealNamed(state, names) {
    Object.keys(state.locations).forEach(function (id) {
      var loc = state.locations[id];
      if (loc && names.indexOf(loc.name) >= 0) {
        loc.inPlay = true;
        loc.revealed = true;
      }
    });
  }

  function specFor(loc) {
    return loc && SPECS[String(loc.returnToCardId || '')] || null;
  }

  function withMatch(sc, event, fn) {
    var old = sc.hooks && sc.hooks[event];
    sc.hooks[event] = function (state, payload) {
      if (old) old(state, payload);
      if (!state || state.phase === 'ended') return;
      var loc = payload && payload.location;
      if (typeof loc === 'string') loc = state.locations[loc];
      var spec = specFor(loc);
      if (!spec) return;
      if (spec._extra) return; // 第二批规格由 extra 模块统一分发，避免重复结算
      try { fn(spec, state, loc, payload); } catch (e) {
        if (H && H.log) H.log(state, '重返地点被动执行失败：' + loc.name);
      }
    };
  }

  function install(key) {
    var sc = E.SCENARIOS[key];
    if (!sc || !sc.returnToLocationCards) return;
    if (sc._rtLocationPassives) return;
    sc._rtLocationPassives = true;
    sc.hooks = sc.hooks || {};

    withMatch(sc, 'enterLocation', function (spec, state, loc, payload) {
      if (spec === SPECS['50014'] && spec.enter && payload.inv) spec.enter(state, payload.inv);
      if (spec.kind === 'enter') spec.fn(state, payload.inv, loc, payload);
      if (spec.kind === 'enterTest' && payload.inv) spec.test(state, payload.inv, Math.random);
    });
    withMatch(sc, 'leaveLocation', function (spec, state, loc, payload) {
      if (spec === SPECS['50014'] && spec.leave && payload.inv) spec.leave(state, payload.inv);
      if (spec.kind === 'leave' && payload.inv) spec.fn(state, payload.inv, loc, payload);
    });
    withMatch(sc, 'investigate', function (spec, state, loc, payload) {
      if (!payload || !payload.inv) return;
      if (spec.kind === 'investigateFail' && payload.success === false) spec.fn(state, payload.inv, loc, payload);
      if (spec.kind === 'investigateSuccess' && payload.success === true) spec.fn(state, payload.inv, loc, payload);
      if (spec.kind === 'enterTest') return;
    });
    withMatch(sc, 'testResolved', function (spec, state, loc, payload) {
      if (!payload || !payload.inv) return;
      if (spec.kind === 'testToken' && payload.success === false) spec.fn(state, payload.inv, payload);
      if (spec.kind === 'testSuccess' && payload.success === true) spec.fn(state, payload.inv, payload);
    });

    Object.keys(sc.returnToLocationCards || {}).forEach(function (cardId) {
      var locId = sc.returnToLocationCards[cardId];
      var spec = SPECS[cardId];
      if (!spec || spec.kind !== 'action' || !sc.locations[locId]) return;
      sc.locationAbilities = sc.locationAbilities || {};
      sc.locationAbilities[locId] = {
        label: spec.label,
        cost: spec.cost == null ? 1 : spec.cost,
        can: function (state, inv) {
          if (spec.once && state.flags && state.flags[spec.once]) return '本能力已经使用过';
          return spec.can ? spec.can(state, inv) : null;
        },
        use: function (state, inv, loc, rng) {
          if (spec.once) {
            state.flags = state.flags || {};
            state.flags[spec.once] = true;
          }
          return spec.use(state, inv, loc, rng);
        }
      };
    });

    // 额外混乱标记：引擎在 testFlow 中调用 revealAnotherToken。
    var oldExtra = sc.revealAnotherToken;
    sc.revealAnotherToken = function (state, token, inv) {
      if (oldExtra && oldExtra(state, token, inv)) return true;
      var here = inv && state.locations[inv.location];
      var spec = specFor(here);
      if (!spec || spec.kind !== 'extraToken') return false;
      var flow = state.testFlow;
      if (!flow || flow.rtExtraToken) return false;
      var opts = flow.opts || {};
      if (spec.mode === 'investigate' && !opts.investigate) return false;
      if (spec.mode === 'evade' && !opts.evade) return false;
      flow.rtExtraToken = true;
      return true;
    };

    // 本地敌人单次伤害上限。
    var oldMod = sc.modifyEnemyDamage;
    sc.modifyEnemyDamage = function (state, inv, enemy, damage) {
      var n = oldMod ? oldMod(state, inv, enemy, damage) : damage;
      var here = enemy && state.locations[enemy.location];
      var spec = specFor(here);
      if (spec && spec.kind === 'damageCap') n = Math.min(Number(n) || 0, 1);
      return n;
    };
  }

  Object.keys(E.returnToBaseMap || {}).forEach(install);
  E.returnToLocationPassiveCount = function () {
    var n = 0;
    Object.keys(E.SCENARIOS).forEach(function (k) { if (E.SCENARIOS[k]._rtLocationPassives) n++; });
    return n;
  };
})();

