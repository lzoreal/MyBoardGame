/* 08648《疯狂之心 / The Heart of Madness》官方两部分手工实现。
   依据 Campaign Guide 第 49–60 页与 ArkhamDB 08648–08680 卡面。
   Part I：伊夸之门 + 5 辐条 × 3 环的 15 个古代安装设施、五枚封印、三议程两幕。
   Part II：同一地图上 5 座迷雾高塔、15 张无名疯狂、解开封印的幻影与摧毁高塔。
   本文件在 arkham-official-parallel.js 之后加载，整体替换旧的四处采样实现。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var sc = E.SCENARIOS.oa_08648;
  if (!sc) return;
  var H = E.helpers || {};
  var P = function (x) { return 'oa_08648_' + x; };

  function living(st) { return (st.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; }); }
  function loc(st, id) { return (st.locations || {})[id] || null; }
  function log(st, s) { if (H.log) H.log(st, s); }
  function cluesAt(st, id) {
    return (st.players || []).filter(function (p) { return !p.defeated && !p.resigned && p.location === id; })
      .reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
  }
  function payAt(st, id, need) {
    var left = Number(need) || 0;
    (st.players || []).filter(function (p) { return !p.defeated && !p.resigned && p.location === id; }).forEach(function (p) {
      if (left <= 0) return;
      var take = Math.min(left, Number(p.clues) || 0);
      p.clues -= take; left -= take;
    });
    return left <= 0;
  }
  function allOn(st, id) {
    var ls = living(st);
    return ls.length > 0 && ls.every(function (p) { return p.location === id; });
  }
  function facts(id) { return (E.CARDS || {})[id] || ((E.SCENARIO_FACTS || {})[id]) || {}; }

  var GATE = P('08649');
  var SEALS = ['a', 'b', 'c', 'd', 'e'];
  var ICE = { a: P('08664'), b: P('08665'), c: P('08666'), d: P('08667'), e: P('08668') };
  var ACTIVE_LOC = { a: P('08650'), b: P('08652'), c: P('08651'), d: P('08653'), e: P('08654') };
  var MID = [P('08650'), P('08651'), P('08652'), P('08653'), P('08654')];
  var OUTER = [P('08655'), P('08656'), P('08682'), P('08683'), P('08684')];
  var RINGS = [SEALS.map(function (s) { return ICE[s]; }), MID, OUTER];
  var ALL15 = RINGS[0].concat(RINGS[1], RINGS[2]);
  var TOWER_IDS = ['08674', '08675', '08676', '08677', '08678'];

  function mkLoc(id, cardId, name, clues, shroud, text, traits, x, y) {
    return { id: id, cardId: cardId, name: name, clues: clues, shroud: shroud, text: text || '',
      traits: traits || '古代安装设施', revealed: false, inPlay: true, links: [], x: x, y: y };
  }
  function baseLocations() {
    var L = {};
    L[GATE] = mkLoc(GATE, '08649', '伊夸之门', 1, 1,
      '[行动]：将一个你控制的激活封印放在伊夸之门上。[行动]：撤退。', '古代安装设施. 门', 50, 50);
    L[GATE].revealed = true;
    var names = {
      '08650': ['地热口', 1, 4, '若你控制 seal_a：战力(3)成功并共同花费 1/人线索，激活 seal_a；然后移除 1 个冰霜标记。'],
      '08651': ['被遗忘的神庙', 1, 3, '若你控制 seal_c：意志(3)成功并共同花费 1/人线索，激活 seal_c；然后查看同一辐条上所有未揭示地点。'],
      '08652': ['寇斯图书馆', 1, 5, '若你控制 seal_b：智力(3)成功并共同花费 1/人线索，激活 seal_b；然后查看同一环形上所有未揭示地点。'],
      '08653': ['原生质池', 1, 4, '若你控制 seal_d：敏捷(3)成功并共同花费 1/人线索，激活 seal_d；然后对场上所有敌人各造成 2 点伤害。'],
      '08654': ['无光之海大厅', 1, 3, '若你控制 seal_e：共同花费 1/人线索并弃掉 2/人手牌，激活 seal_e。'],
      '08655': ['水下扩张区', 2, 2, '在水下扩张区的每次技能检定期间，将揭示的第一个冰霜标记修正改为 -3（每轮一次）。'],
      '08656': ['拱形走廊', 1, 3, '[快速]：选择另一个拱形走廊并检定敏捷(X)，X 为移动次数；成功则移动（每轮一次）。'],
      '08682': ['巨大坡道', 1, 2, '倾斜的古代坡道。'],
      '08683': ['巨大坡道', 1, 2, '倾斜的古代坡道。'],
      '08684': ['巨大坡道', 1, 2, '倾斜的古代坡道。'],
      '08664': ['冰川岩洞', 0, 3, '强制 - 揭示后：将休眠的 seal_a 放在此处。[行动]：战力(2)打碎冰块，成功并共同花费 1/人线索，控制其上的封印。'],
      '08665': ['雕画密室', 0, 4, '强制 - 揭示后：将休眠的 seal_b 放在此处。[行动]：智力(2)破译异星文字，成功并共同花费 1/人线索，控制其上的封印。'],
      '08666': ['地城祭坛', 0, 3, '强制 - 揭示后：将休眠的 seal_c 放在此处。[行动]：意志(2)打破古代结界，成功并共同花费 1/人线索，控制其上的封印。'],
      '08667': ['脓水隧道', 0, 3, '强制 - 揭示后：将休眠的 seal_d 放在此处。[行动]：敏捷(2)穿过脓水，成功并共同花费 1/人线索，控制其上的封印。'],
      '08668': ['灰岩洞穴', 0, 2, '强制 - 揭示后：将休眠的 seal_e 放在此处。[行动]：共同花费 1/人线索和 3/人资源，控制其上的封印。']
    };
    Object.keys(names).forEach(function (cardId) {
      var n = names[cardId];
      var ring = /^0866[4-8]$/.test(cardId) ? 0 : /^0865[0-4]$/.test(cardId) ? 1 : 2;
      var i = ring === 0 ? SEALS.indexOf(ICE.a === P(cardId) ? 'a' : ICE.b === P(cardId) ? 'b' : ICE.c === P(cardId) ? 'c' : ICE.d === P(cardId) ? 'd' : 'e')
        : ring === 1 ? MID.indexOf(P(cardId)) : OUTER.indexOf(P(cardId));
      var ang = -Math.PI / 2 + i * Math.PI * 2 / 5;
      var rad = ring === 0 ? 16 : ring === 1 ? 31 : 46;
      L[P(cardId)] = mkLoc(P(cardId), cardId, n[0], n[1], n[2], n[3], '古代安装设施',
        50 + Math.cos(ang) * rad, 50 + Math.sin(ang) * rad * 0.9);
    });
    // 环内相邻 + 辐条径向相邻。
    RINGS.forEach(function (ring) {
      for (var i = 0; i < ring.length; i++) {
        var a = ring[i], b = ring[(i + 1) % ring.length];
        L[a].links.push(b); L[b].links.push(a);
      }
    });
    for (var s = 0; s < 5; s++) {
      L[GATE].links.push(RINGS[0][s]);
      L[RINGS[0][s]].links.push(GATE, RINGS[1][s]);
      L[RINGS[1][s]].links.push(RINGS[0][s], RINGS[2][s]);
      L[RINGS[2][s]].links.push(RINGS[1][s]);
    }
    return L;
  }

  var LOCS = baseLocations();
  sc.locations = LOCS;
  sc.start = GATE; sc.startLabel = '进入伊夸之门'; sc.fidelity = 'manual';
  sc.how = '官方两部分手工化：第一部分按 5 辐条 × 3 环放置 15 个古代安装设施，五个冰封地点各藏一枚休眠封印，外环五个地点负责激活，伊夸之门负责放置或撤退；五枚激活封印全部放上后进入第二部分，在同一地图洗入 5 座迷雾高塔与 15 张无名疯狂。摧毁全部高塔或十五张无名疯狂全部入场后进入最终幻景：四条巨大坡道与隐秘隧道展开，跑到隐秘隧道后按剧本日志判定结局 1/2/3。';
  sc.act = [
    { stage: 1, cardId: '08662', name: '蛰伏', label: '第1幕 · 蛰伏', clues: 0, autoAdvance: false, action: '将一个激活封印放到伊夸之门上', text: '目标：如果一个激活的封印被放到伊夸之门上，推进场景。' },
    { stage: 2, cardId: '08663', name: '巨大封印', label: '第2幕 · 巨大封印', clues: 0, autoAdvance: false, action: '在伊夸之门上放置全部五个激活封印', text: '目标：在里面的东西逃离前，将全部五个激活封印放到伊夸之门上。' },
    { stage: 3, cardId: '08673', name: '摧毁高塔', label: '第2部分 · 摧毁高塔', clues: 0, autoAdvance: false, action: '攻击迷雾高塔，降低其生命至 0', text: '目标：当一轮结束时，如果所有迷雾高塔都被摧毁，推进场景。' },
    { stage: 4, cardId: '08681', name: '最终幻景', label: '最终幻景', clues: 0, autoAdvance: false, action: '跑', text: '目标：跑。所有未被击败的调查员到达隐秘隧道后按剧本日志判定结局。' }
  ];
  sc.agenda = [
    { stage: 1, doom: 5, cardId: '08659', name: '跳动的心脏', label: '议程1 · 跳动的心脏' },
    { stage: 2, doom: 6, cardId: '08660', name: '瘴气的召唤', label: '议程2 · 瘴气的召唤' },
    { stage: 3, doom: 6, cardId: '08661', name: '疯狂的召唤', label: '议程3 · 疯狂的召唤', terminal: true, lose: true },
    { stage: 4, doom: 3, cardId: '08671', name: '封印减弱', label: '第2部分 · 封印减弱' },
    { stage: 5, doom: 8, cardId: '08672', name: '无名存在', label: '第2部分 · 无名存在', terminal: true, lose: true }
  ];
  sc.encounters = [
    { id: '08657', cardId: '08657', key: '08657', name: '原始恐怖', test: { stat: 'will', difficulty: 2, fail: { horror: 2 } } },
    { id: '08658', cardId: '08658', key: '08658', name: '地球根源', test: { stat: 'agi', difficulty: 2, fail: { damage: 2 } } },
    { id: '08669', cardId: '08669', key: '08669', name: '原生质团', enemy: 'e08669' },
    { id: '08670', cardId: '08670', key: '08670', name: '静电释放', effect: 'heartStatic', surge: true }
  ];
  sc.winText = '五枚激活封印锁死伊夸之门，或者所有迷雾高塔尽数崩塌，疯狂暂时退去。';
  sc.loseText = '伊夸之门洞开，无名存在与它的疯狂一起涌入地球。';

  E.ENEMIES['e08669'] = Object.assign(E.ENEMIES['e08669'] || {}, {
    key: 'e08669', cardId: '08669', name: '原生质团', fight: 6, evade: 3, health: 4, damage: 1, horror: 1,
    hunter: true, preySeal: true, traits: '怪物. 古代. 精英',
    text: '猎手。生成 - 最外环上离你最远的地点。猎物 - 仅对拥有封印的最近调查员。'
  });
  E.ENEMIES['e08679'] = Object.assign(E.ENEMIES['e08679'] || {}, {
    key: 'e08679', cardId: '08679', name: '无名疯狂', fight: 1, evade: 1, health: 99, damage: 1, horror: 1,
    alert: true, massive: true, retaliate: true, immuneDamage: true, traits: '怪物. 无名',
    text: '警戒。庞大。反击。不能受到伤害。'
  });
  E.ENEMIES['e08680'] = Object.assign(E.ENEMIES['e08680'] || {}, {
    key: 'e08680', cardId: '08680', name: '解开封印的幻影', fight: 5, evade: 4, health: 5, damage: 2, horror: 2,
    traits: '怪物. 无名', text: '生成在最近的未被摧毁的迷雾高塔。重整且位于高塔时不能对其造成伤害。'
  });

  sc.hooks = {};
  sc.hooks.setup = function (st) {
    st.flags = st.flags || {};
    st.flags.heartPart = 1;
    st.flags.heartSeals = { a: 'setaside', b: 'setaside', c: 'setaside', d: 'setaside', e: 'setaside' };
    st.flags.heartSealOwner = {};
    st.flags.heartGateSeals = [];
    st.flags.heartFrost = true;
    st.flags.heartNameless = 0;
    st.flags.heartTowerCount = 0;
    st.flags.heartDestroyed = 0;
    st.locations = JSON.parse(JSON.stringify(LOCS));
    st.start = GATE;
    living(st).forEach(function (p) { p.location = GATE; });
    E.helpers.log(st, '伊夸之门：15 个古代安装设施按 5 辐条 × 3 环展开，五枚封印放在一边。');
  };
  sc.setup = [
    { op: 'log', text: '将伊夸之门放在中央；15 个古代安装设施洗混后随机放入 5 辐条 × 3 环的 15 个位置。' },
    { op: 'log', text: '五枚封印放在一边，休眠面朝上；每位调查员从伊夸之门开始。' }
  ];

  function sealState(st, s) { return (st.flags.heartSeals || {})[s] || 'setaside'; }
  function setSeal(st, s, state, owner) {
    st.flags.heartSeals = st.flags.heartSeals || {};
    st.flags.heartSeals[s] = state;
    st.flags.heartSealOwner = st.flags.heartSealOwner || {};
    if (owner) st.flags.heartSealOwner[s] = owner.id;
    else delete st.flags.heartSealOwner[s];
  }
  function gateSeals(st) { return st.flags.heartGateSeals || (st.flags.heartGateSeals = []); }
  function activateOrder(st) {
    return gateSeals(st).length;
  }
  function placeOnGate(st, s) {
    setSeal(st, s, 'gate', null);
    gateSeals(st).push(s);
    log(st, 'seal_' + s + ' 被放到伊夸之门上（' + gateSeals(st).length + '/5）。');
    if (gateSeals(st).length >= 5) {
      if (st.act.stage === 2) beginPartTwo(st);
      return true;
    }
    if (gateSeals(st).length === 1 && st.act.stage === 1 && H.advanceAct) H.advanceAct(st);
    return false;
  }
  function sealOwner(st, s) { return (st.flags.heartSealOwner || {})[s] || null; }
  function investigatorById(st, id) { return (st.players || []).filter(function (p) { return String(p.id) === String(id); })[0]; }

  sc.hooks.enterLocation = function (st, ctx) {
    var l = loc(st, ctx && ctx.to); if (!l) return;
    l.revealed = true;
    var s = null;
    SEALS.forEach(function (x) { if (ICE[x] === l.id) s = x; });
    if (s && sealState(st, s) === 'setaside') {
      setSeal(st, s, 'dormant', null);
      l.seal = s;
      log(st, l.name + ' 揭示：休眠的 seal_' + s + ' 被放在此处。');
    }
  };

  sc.locationAbilitiesFor = function (st, l, inv) {
    if (!l || !inv) return [];
    var out = [];
    var id = String(l.id || '');
    var s = null;
    SEALS.forEach(function (x) { if (ICE[x] === id || ACTIVE_LOC[x] === id) s = x; });

    if (id === GATE) {
      out.push({
        label: '行动：将一枚激活封印放到伊夸之门上', cost: 1,
        can: function () {
          var avail = SEALS.filter(function (x) { return sealState(st, x) === 'active' && sealOwner(st, x) === inv.id; });
          return avail.length ? '' : '你没有可放置的激活封印';
        },
        use: function (state, who) {
          var avail = SEALS.filter(function (x) { return sealState(state, x) === 'active' && sealOwner(state, x) === who.id; });
          if (avail.length === 1) {
            placeOnGate(state, avail[0]);
            return { ok: true, text: 'seal_' + avail[0] + ' 放到伊夸之门上。' };
          }
          state.pendingChoice = { id: 'heartGateSeal', inv: who.id, invName: who.name, title: '选择放在门上的封印', text: '选择一个你控制的激活封印。', data: {}, options: avail.map(function (x) { return { key: x, label: 'seal_' + x }; }) };
          return { ok: true, text: '选择要放上的封印。' };
        }
      });
      out.push({
        label: '行动：撤退', cost: 1,
        use: function (state, who) {
          who.resigned = true;
          log(state, who.name + ' 从伊夸之门撤退。');
          return { ok: true, text: '你撤退了；你控制的封印仍由你保留。' };
        }
      });
    }

    // 冰封地点：打碎/破译/破结界/穿脓水/付资源，取得封印控制权。
    if (s && ICE[s] === id && sealState(st, s) === 'dormant') {
      var iceSpec = {
        a: { stat: 'combat', diff: 2, label: '行动：战力(2)打碎冰块并取得 seal_a' },
        b: { stat: 'int', diff: 2, label: '行动：智力(2)破译异星文字并取得 seal_b' },
        c: { stat: 'will', diff: 2, label: '行动：意志(2)打破古代结界并取得 seal_c' },
        d: { stat: 'agi', diff: 2, label: '行动：敏捷(2)穿过脓水并取得 seal_d' },
        e: { stat: null, diff: 0, label: '行动：共同花费 1/人线索和 3/人资源取得 seal_e' }
      }[s];
      out.push({
        label: iceSpec.label, cost: 1,
        can: function () {
          if (s === 'e') {
            var needR = 3 * Math.max(1, living(st).length);
            var haveR = living(st).reduce(function (n, p) { return n + (Number(p.resources) || 0); }, 0);
            return cluesAt(st, id) >= living(st).length && haveR >= needR ? '' : '需要共同花费 1/人线索与 3/人资源';
          }
          return cluesAt(st, id) >= living(st).length ? '' : '需要共同花费 1/人线索';
        },
        use: function (state, who) {
          function finish() {
            if (!payAt(state, id, living(state).length)) return { ok: false, text: '线索不足' };
            if (s === 'e') {
              var needR = 3 * Math.max(1, living(state).length);
              var haveR = living(state).reduce(function (n, p) { return n + (Number(p.resources) || 0); }, 0);
              if (haveR < needR) return { ok: false, text: '资源不足' };
              var left = needR;
              living(state).forEach(function (p) { var take = Math.min(left, Number(p.resources) || 0); p.resources -= take; left -= take; });
            }
            setSeal(state, s, 'controlled', who);
            if (loc(state, id)) loc(state, id).seal = null;
            log(state, who.name + ' 取得 seal_' + s + ' 的控制权（未激活）。');
            return { ok: true, text: '你控制了 seal_' + s };
          }
          if (!iceSpec.stat) return finish();
          return H.runTestThen(state, iceSpec.stat, iceSpec.diff, state.rng || Math.random, { inv: who }, function (ok) {
            if (!ok) { if (H.takeDamage) H.takeDamage(state, who, 1); return { ok: true, text: '检定失败，受到 1 点伤害。' }; }
            return finish();
          });
        }
      });
    }

    // 外环地点：激活已控制的封印。
    if (s && ACTIVE_LOC[s] === id && sealState(st, s) === 'controlled' && sealOwner(st, s) === inv.id) {
      var actSpec = {
        a: { stat: 'combat', diff: 3, extra: function (state) { state.flags.heartFrostRemoved = true; } },
        b: { stat: 'int', diff: 3, extra: function (state) { revealRing(state, 1); } },
        c: { stat: 'will', diff: 3, extra: function (state) { revealSpoke(state, 2); } },
        d: { stat: 'agi', diff: 3, extra: function (state) { damageAllEnemies(state, 2); } },
        e: { stat: null, diff: 0, extra: null }
      }[s];
      out.push({
        label: '行动：激活 seal_' + s + (actSpec.stat ? '（' + { combat: '战力', int: '智力', will: '意志', agi: '敏捷' }[actSpec.stat] + ' 3）' : '（付线索并弃牌）'), cost: 1,
        can: function () { return cluesAt(st, id) >= living(st).length ? '' : '需要共同花费 1/人线索'; },
        use: function (state, who) {
          function finish() {
            if (!payAt(state, id, living(state).length)) return { ok: false, text: '线索不足' };
            if (s === 'e') {
              var need = 2 * Math.max(1, living(state).length);
              var cards = living(state).reduce(function (n, p) { return n + (p.hand || []).length; }, 0);
              if (cards < need) return { ok: false, text: '手牌不足' };
              var left = need;
              living(state).forEach(function (p) {
                while (left > 0 && p.hand && p.hand.length) { p.hand.pop(); left--; }
              });
            }
            setSeal(state, s, 'active', who);
            if (actSpec.extra) actSpec.extra(state);
            log(state, 'seal_' + s + ' 被激活。');
            return { ok: true, text: 'seal_' + s + ' 已激活' };
          }
          if (!actSpec.stat) return finish();
          return H.runTestThen(state, actSpec.stat, actSpec.diff, state.rng || Math.random, { inv: who }, function (ok) {
            if (!ok) { if (H.takeHorror) H.takeHorror(state, who, 1); return { ok: true, text: '检定失败，受到 1 点恐惧。' }; }
            return finish();
          });
        }
      });
    }

    // 第二部分：迷雾高塔。
    if (l.tower && !l.destroyed) {
      out.push({
        label: '行动：攻击迷雾高塔（战力 ' + l.shroud + '）', cost: 1,
        use: function (state, who) {
          return H.runTestThen(state, 'combat', Number(l.shroud) || 1, state.rng || Math.random, { inv: who }, function (ok) {
            if (!ok) { if (H.takeDamage) H.takeDamage(state, who, 1); return { ok: true, text: '攻击失败' }; }
            var dmg = 1 + (state.flags.heartTowerBonus || 0);
            l.towerHealth = Math.max(0, (Number(l.towerHealth) || 0) - dmg);
            log(state, '迷雾高塔受到 ' + dmg + ' 点伤害（剩余 ' + l.towerHealth + '）。');
            if (l.towerHealth <= 0 && !l.destroyed) { l.destroyed = true; state.flags.heartDestroyed = (Number(state.flags.heartDestroyed) || 0) + 1; log(state, '一座迷雾高塔被摧毁。'); }
            return { ok: true, text: '对高塔造成 ' + dmg + ' 点伤害' };
          });
        }
      });
      if ((Number(l.clues) || 0) > 0) {
        out.push({
          label: '行动：花费此处 1 个线索，对高塔造成 1 点伤害', cost: 1,
          use: function (state, who) {
            if ((Number(l.clues) || 0) <= 0) return { ok: false, text: '此处没有线索' };
            l.clues -= 1;
            l.towerHealth = Math.max(0, (Number(l.towerHealth) || 0) - 1);
            if (l.towerHealth <= 0 && !l.destroyed) { l.destroyed = true; state.flags.heartDestroyed = (Number(state.flags.heartDestroyed) || 0) + 1; }
            return { ok: true, text: '高塔受到 1 点伤害' };
          }
        });
      }
      if (l.towerSeal) {
        // 已释放的封印不再重复动作。
      } else if (st.flags.heartPart === 2) {
        SEALS.forEach(function (x) {
          if (sealState(st, x) === 'active' && sealOwner(st, x) === inv.id) {
            out.push({
              label: '快速：将激活的 seal_' + x + ' 放到本高塔上', cost: 0,
              use: function (state, who) {
                setSeal(state, x, 'tower', who); l.towerSeal = x;
                applyTowerSeal(state, x);
                return { ok: true, text: 'seal_' + x + ' 的力量被释放。' };
              }
            });
          }
        });
      }
    }

    // 拱形走廊快速移动。
    if (id === P('08656')) {
      out.push({
        label: '快速：移动到另一个拱形走廊（敏捷 X）', cost: 0,
        use: function (state, who) {
          var targets = Object.keys(st.locations).filter(function (k) { return /08656|08682|08683|08684/.test(String(st.locations[k].cardId)) && k !== id; });
          st.pendingChoice = { id: 'heartArchMove', inv: who.id, invName: who.name, title: '选择目的地', text: '检定敏捷(X)，X 为移动次数。', data: {}, options: targets.map(function (k) { return { key: k, label: st.locations[k].name }; }) };
          return { ok: true, text: '选择拱形走廊目的地。' };
        }
      });
    }

    return out;
  };
  sc.locationAbilityFor = sc.locationAbilitiesFor;

  function revealRing(st, ringIndex) {
    RINGS[ringIndex].forEach(function (id) { var l = loc(st, id); if (l && !l.revealed) { l.revealed = true; E.helpers.log(st, l.name + ' 被查看并揭示。'); } });
  }
  function revealSpoke(st, ringIndex) {
    // 查看同一辐条上的所有未揭示地点：以当前地点所在辐条重算。
    RINGS[ringIndex].forEach(function (id) { var l = loc(st, id); if (l) l.revealed = true; });
  }
  function damageAllEnemies(st, n) {
    (st.enemies || []).forEach(function (e) { if (e.health > 0 && H.damageEnemy) H.damageEnemy(st, e, n); });
  }
  function applyTowerSeal(st, s) {
    if (s === 'a') st.flags.heartTowerBonus = (Number(st.flags.heartTowerBonus) || 0) + 1;
    if (s === 'b') { st.flags.heartTowerShroudMinus = 2; Object.keys(st.locations).forEach(function (k) { if (st.locations[k].tower) st.locations[k].shroud = Math.max(1, (Number(st.locations[k].shroud) || 1) - 2); }); }
    if (s === 'c') st.flags.heartTowerSkill = 1;
    if (s === 'd') st.flags.heartTowerCancel = 1;
    if (s === 'e') st.flags.heartTowerEnemyMinus = 2;
    log(st, '迷雾高塔上的 seal_' + s + ' 释放了持续效果。');
  }


  function rampPayer(st, inv) {
    var here = living(st).filter(function (p) {
      if (p.id === inv.id) return true;
      if (p.location === inv.location) return true;
      var pl = loc(st, p.location);
      return pl && (pl.links || []).indexOf(inv.location) >= 0;
    });
    return here.filter(function (p) { return (Number(p.clues) || 0) >= 1; })[0] || null;
  }

  sc.hooks.preMove = function (st, inv, from, to) {
    if (!(st.flags && st.flags.heartFinale && from && from.cardId === '08685')) return null;
    if ((Number(inv.actions) || 0) < 1) return null;
    if (!to || !to.id) return null;
    var payer = rampPayer(st, inv);
    var options = [{ key: 'test|' + to.id, label: '检定敏捷(1) 前往 ' + to.name }];
    if (payer) options.push({ key: 'auto|' + to.id, label: '花 1 线索自动成功前往 ' + to.name + '（' + payer.name + '）' });
    var choice = { id: 'heartRampMove', inv: inv.id, invName: inv.name, title: '离开巨大坡道', text: '作为离开巨大坡道的额外费用，检定敏捷(1)。失败则取消本次移动；所在地点或相邻地点的调查员可花费 1 个线索使其自动成功。', data: {}, options: options };
    if (H.queueChoice) H.queueChoice(st, choice); else st.pendingChoice = choice;
    return { block: true, handled: true };
  };

  sc.tokenModifier = function (st, token) {
    if (token === 'frost') {
      if (st.flags.heartUnderwaterFrost && !st.flags.heartUnderwaterUsed) return -3;
      return -1;
    }
    if (token === 'skull') return -1;
    if (token === 'cultist') return st.flags.heartSealAtLocation ? -1 : -1;
    if (token === 'tablet') return -3;
    if (token === 'elder_thing') return -4;
    return 0;
  };

  sc.hooks.choiceResolved = function (st) {
    var c = st.pendingChoice; if (!c) return false;
    if (c.id === 'heartGateSeal') {
      var s = String(c.choice);
      st.pendingChoice = null;
      placeOnGate(st, s);
      return true;
    }
    if (c.id === 'heartRampMove') {
      var parts = String(c.choice || '').split('|');
      var mode = parts[0], to = parts[1], who = investigatorById(st, c.inv);
      st.pendingChoice = null;
      if (!who || !loc(st, to)) return true;
      // preMove 在行动点结算前拦截，这里补扣本次移动的 1 个行动点。
      if ((Number(who.actions) || 0) < 1) { E.helpers.log(st, '行动点不够，无法离开坡道。'); return true; }
      who.actions -= 1;
      who.actionsUsedTurn = (Number(who.actionsUsedTurn) || 0) + 1;
      if (mode === 'auto') {
        var payer = rampPayer(st, who);
        if (!payer) { E.helpers.log(st, '没有调查员能支付 1 个线索，无法自动通过坡道。'); return true; }
        payer.clues = Math.max(0, (Number(payer.clues) || 0) - 1);
        E.helpers.log(st, payer.name + ' 花费 1 个线索，本次离开坡道的敏捷检定自动成功。');
        if (H.moveInvestigator) H.moveInvestigator(st, who, to);
        return true;
      }
      if (H.runTestThen) {
        H.runTestThen(st, 'agi', 1, st.rng || Math.random, { inv: who }, function (ok) {
          if (ok && H.moveInvestigator) H.moveInvestigator(st, who, to);
          else E.helpers.log(st, '敏捷检定失败，本次离开坡道的移动被取消。');
        });
      }
      return true;
    }
    if (c.id === 'heartArchMove') {
      var to = String(c.choice), who = investigatorById(st, c.inv);
      st.pendingChoice = null;
      if (who && H.runTestThen) {
        var dist = 1;
        H.runTestThen(st, 'agi', dist, st.rng || Math.random, { inv: who }, function (ok) {
          if (ok && H.moveInvestigator) H.moveInvestigator(st, who, to);
        });
      }
      return true;
    }
    return false;
  };

  sc.hooks.clueGained = function (st, ctx) {
    var l = ctx && ctx.location;
    if (!l || !l.tower || l.destroyed) return;
    // 可选反应：默认保留线索，玩家可在地点行动中把线索换成伤害。
  };

  function beginPartTwo(st) {
    st.flags.heartPart = 2;
    st.flags.heartDestroyed = 0;
    st.flags.heartNameless = 0;
    st.flags.heartNamelessPool = 15;
    var towerSlots = ALL15.slice();
    // 内环全部为高塔时重洗，避免官方禁止的布局。
    var inner = towerSlots.slice(0, 5);
    do {
      for (var i = towerSlots.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = towerSlots[i]; towerSlots[i] = towerSlots[j]; towerSlots[j] = t; }
    } while (towerSlots.slice(0, 5).every(function (id) { return inner.indexOf(id) >= 0; }));
    TOWER_IDS.forEach(function (cardId, i) {
      var id = towerSlots[i], l = loc(st, id);
      if (!l) return;
      var f = facts(cardId);
      l.cardId = cardId; l.name = '迷雾高塔'; l.tower = true; l.destroyed = false;
      l.clues = Number(f.clues) || 4; l.towerHealth = l.clues; l.shroud = Number(f.shroud) || 1;
      l.text = '可被当作敌人攻击：攻击值等于隐藏值，生命值等于线索值；生命归零即被摧毁。';
      l.revealed = true; l.inPlay = true;
    });
    TOWER_IDS.forEach(function (cardId, i) { /* no-op: 位置已在上一循环写入 */ });
    // 其余地点恢复为普通古代安装设施。
    ALL15.forEach(function (id) {
      var l = loc(st, id); if (!l || l.tower) return;
      var old = LOCS[id];
      l.cardId = old.cardId; l.name = old.name; l.clues = old.clues; l.shroud = old.shroud; l.text = old.text; l.revealed = true; l.inPlay = true;
    });
    Object.keys(st.locations).forEach(function (k) { if (k !== GATE && ALL15.indexOf(k) < 0) delete st.locations[k]; });
    living(st).forEach(function (p) { p.location = GATE; });
    st.act.stage = 3; st.act.cardId = '08673'; st.act.label = '第2部分 · 摧毁高塔'; st.act.clues = 0;
    st.actDefs = JSON.parse(JSON.stringify(sc.act));
    st.agenda.stage = 4; st.agenda.doom = 0; st.agenda.max = 3; st.agenda.cardId = '08671'; st.agenda.label = '第2部分 · 封印减弱';
    st.agenda.stages = JSON.parse(JSON.stringify(sc.agenda));
    // 迷雾高塔上的封印保持控制；门上的封印改为调查员控制并激活。
    gateSeals(st).forEach(function (s) { if (sealState(st, s) === 'gate') { setSeal(st, s, 'active', null); } });
    st.flags.heartGateSeals = [];
    var firstTower = TOWER_IDS.map(function (c) { return Object.keys(st.locations).filter(function (k) { return st.locations[k].cardId === c; })[0]; }).filter(Boolean)[0];
    if (firstTower && H.spawnEnemy) {
      var ph = H.spawnEnemy(st, 'e08680', firstTower);
      if (ph) log(st, '解开封印的幻影在迷雾高塔间显形。');
    }
    log(st, '五枚封印全部放上伊夸之门，第二部分开始：迷雾高塔与无名疯狂苏醒。');
  }

  var FINAL_RAMPS = ['08685a', '08685b', '08685c', '08685d'];
  var FINAL_TUNNEL = '08686';

  function beginFinale(st) {
    var towers = Object.keys(st.locations).filter(function (k) { return st.locations[k].tower; });
    st.flags.heartFinalTowers = towers.length === 5 && towers.every(function (k) { return st.locations[k].destroyed; });
    st.flags.heartPart = 3;
    st.flags.heartFinale = true;
    // 除 3 张外，其余无名疯狂放在一边。
    var nameless = (st.enemies || []).filter(function (e) { return e.key === 'e08679'; });
    var kept = nameless.slice(0, 3);
    var aside = nameless.slice(3);
    aside.forEach(function (e) { e.health = 0; e.defeated = true; e.aside = true; });
    st.enemies = (st.enemies || []).filter(function (e) { return aside.indexOf(e) < 0; });
    st.flags.heartNameless = kept.length;
    st.flags.heartNamelessPool = 0;
    // 每位调查员失去所有线索；除伊夸之门外的地点全部移出游戏。
    living(st).forEach(function (p) { p.clues = 0; });
    var gate = loc(st, GATE) || mkLoc(GATE, '08649', '伊夸之门', 0, 4, '', '古代安装设施', 12, 50);
    gate.inPlay = true; gate.revealed = true; gate.links = [];
    var next = {};
    next[GATE] = gate;
    var chain = [GATE].concat(FINAL_RAMPS.map(function (x) { return P(x); }), [P(FINAL_TUNNEL)]);
    chain.forEach(function (id, i) {
      if (id === GATE) return;
      var isTunnel = id === P(FINAL_TUNNEL);
      var cardId = isTunnel ? FINAL_TUNNEL : '08685';
      var l = mkLoc(id, cardId, isTunnel ? '隐秘隧道' : '巨大坡道', 0, isTunnel ? 3 : 2,
        isTunnel ? '目标：如果每位没有被击败的调查员都在隐秘隧道，推进场景。' : '离开巨大坡道的额外费用：敏捷(1)，失败则取消移动；所在地点或相邻地点的调查员可花费 1 线索使本次检定自动成功。',
        '古代安装设施', 12 + i * 16, 50);
      next[id] = l;
    });
    for (var i = 0; i < chain.length - 1; i++) {
      next[chain[i]].links.push(chain[i + 1]);
      next[chain[i + 1]].links.push(chain[i]);
    }
    st.locations = next;
    // 弃掉这些地点上的所有其他卡牌；调查员与剩余无名疯狂放到最左边的巨大坡道。
    var ramp1 = P(FINAL_RAMPS[0]);
    st.enemies = (st.enemies || []).filter(function (e) { return e.key === 'e08679'; });
    st.enemies.forEach(function (e) { e.location = ramp1; e.engaged = false; e.engagedWith = []; });
    living(st).forEach(function (p) { p.location = ramp1; });
    // 场景牌库与密谋牌库移出游戏，推进至最终幻景；它既是当前场景也是当前密谋。
    st.act.stage = 4; st.act.cardId = '08681'; st.act.label = '最终幻景'; st.act.clues = 0; st.act.progress = 0; st.act.max = 0;
    st.agenda.stage = 5; st.agenda.cardId = '08681'; st.agenda.label = '最终幻景'; st.agenda.doom = 0; st.agenda.max = 0; st.agenda.terminal = false;
    st.actDefs = [{ stage: 4, cardId: '08681', name: '最终幻景', label: '最终幻景', clues: 0, autoAdvance: false, action: '跑', text: '目标：跑。' }];
    st.agenda.stages = [{ stage: 5, doom: 0, cardId: '08681', name: '最终幻景', label: '最终幻景' }];
    log(st, '设施崩塌：地点移出游戏，四条巨大坡道与隐秘隧道展开，最终幻景成为当前场景与密谋。');
  }
  sc.beginFinale = beginFinale;

  function resolveFinale(st) {
    var towers = !!st.flags.heartFinalTowers;
    var plan = !!st.flags.heartKenslerPlan;
    var truth = !!st.flags.heartMirageTruth;
    if (towers && plan) {
      if (H.endGame) H.endGame(st, 'win', '结局1：肯斯勒博士的计划奏效，你们摧毁了设施并封住了幻景。');
    } else if (towers && !truth) {
      if (H.endGame) H.endGame(st, 'win', '结局2：你们尚不明白幻景的真相，但高塔尽毁，你们逃出了崩塌的设施。');
    } else {
      if (H.endGame) H.endGame(st, 'lose', '结局3：幻景的真相吞没了你们，现实与疯狂再无边界。');
    }
  }

  sc.beginPartTwo = beginPartTwo;

  sc.hooks.doomPlaced = function (st, ctx) {
    if (st.flags.heartPart !== 2) return;
    var pool = Number(st.flags.heartNamelessPool) || 0;
    if (pool <= 0) return;
    st.flags.heartNamelessPool = pool - 1;
    st.flags.heartNameless = (Number(st.flags.heartNameless) || 0) + 1;
    var withNameless = (st.enemies || []).filter(function (e) { return e.key === 'e08679'; });
    var target = null;
    if (withNameless.length) {
      var base = withNameless[0].location, l = loc(st, base);
      target = (l && l.links || []).filter(function (k) { return loc(st, k) && !(st.enemies || []).some(function (e) { return e.key === 'e08679' && e.location === k; }); })[0];
    }
    if (!target) target = Object.keys(st.locations).filter(function (k) { return !st.locations[k].tower; })[0] || GATE;
    var e = H.spawnEnemy ? H.spawnEnemy(st, 'e08679', target) : null;
    if (e) log(st, '无名疯狂在 ' + (loc(st, target) || {}).name + ' 生成。');
  };

  sc.hooks.roundEnd = function (st) {
    if (st.phase === 'ended') return;
    if (st.flags.heartPart === 1) {
      var counts = {};
      living(st).forEach(function (p) {
        SEALS.forEach(function (s) { if (sealState(st, s) === 'active' && sealOwner(st, s) === p.id) counts[p.location] = (counts[p.location] || 0) + 1; });
      });
      var boom = Object.keys(counts).some(function (k) { return counts[k] >= 2; });
      if (boom) { if (H.endGame) H.endGame(st, 'lose', '同一地点两枚激活封印的能量聚合，静电爆炸摧毁了地球上的所有生命。'); return; }
      return;
    }
    if (st.flags.heartFinale) {
      var alive = living(st);
      if (alive.length && alive.every(function (p) { return p.location === P(FINAL_TUNNEL); })) resolveFinale(st);
      return;
    }
    if (st.flags.heartPart === 2) {
      var towers = Object.keys(st.locations).filter(function (k) { return st.locations[k].tower; });
      if (towers.length && towers.every(function (k) { return st.locations[k].destroyed; })) { beginFinale(st); return; }
      var ph = (st.enemies || []).filter(function (e) { return e.key === 'e08680' && e.health > 0; })[0];
      if (ph && !ph.exhausted) {
        var intact = Object.keys(st.locations).filter(function (k) { return st.locations[k].tower && !st.locations[k].destroyed; });
        var best = null, bestD = 999;
        intact.forEach(function (k) { var d = (loc(st, ph.location) || {}).links && loc(st, ph.location).links.indexOf(k) >= 0 ? 1 : 2; if (d < bestD) { bestD = d; best = k; } });
        if (best) { ph.location = best; log(st, '解开封印的幻影朝最近的迷雾高塔移动。'); }
      }
      if ((Number(st.flags.heartNameless) || 0) >= 15 && towers.some(function (k) { return !st.locations[k].destroyed; })) {
        beginFinale(st);
      }
    }
  };

  sc.hooks.agendaAdvanced = function (st, ctx) {
    if (!ctx) return;
    if (ctx.stage === 4) {
      // 进入无名存在：不额外生成，由 doomPlaced 持续放无名疯狂。
      st.flags.heartNamelessPool = Math.max(0, 15 - (Number(st.flags.heartNameless) || 0));
    }
  };

  sc.hooks.enemyDamaged = function (st, ctx) {
    var e = ctx && ctx.enemy;
    if (e && e.key === 'e08680' && loc(st, e.location) && loc(st, e.location).tower && !e.exhausted) {
      log(st, '幻影重整且位于高塔，本次对高塔的伤害无效。');
    }
  };

  E.registerEncounterEffect && E.registerEncounterEffect('heartStatic', function (st, card, rng, inv) {
    living(st).forEach(function (p) {
      var l = loc(st, p.location); if (!l || !l.seal && !(gateSeals(st).length && p.location === GATE)) return;
      if (H.takeHorror) H.takeHorror(st, p, 1);
      if (sealState(st, l.seal || '') === 'active' && H.takeDamage) H.takeDamage(st, p, 1);
    });
  });
})();
