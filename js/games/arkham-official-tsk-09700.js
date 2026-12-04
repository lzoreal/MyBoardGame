/* 09700《秘密与谎言（版本三）》手工实现。
   依据：官方 Act 09700 正反面、Congress of the Keys Setup v.III、卡面 09518/09715。
   核心：4 个 Sanctum 开局、红手套男人隐匿且不能受伤、轮末同地点共同花线索、三塔与异界阴影、
   City of Remnants 按左→中→右揭露、红手套男人与拟态克星交换。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var sc = E.SCENARIOS.oa_v_09700;
  if (!sc) return;
  var SRC = E.SCENARIOS.oa_09694 || {};
  var H = E.helpers || {};
  var P = function (x) { return 'oa_09700_' + x; };
  var L = {
    halls: P('09704'), chamber: P('09706'), library: P('09708'), reliquary: P('09710'),
    knot: P('09712'), climb: P('09713'), vertex: P('09714')
  };
  var RED = 'oa_e_09700_red', BOSS = 'oa_e_09694_09715', COTERIE = 'oa_e_09700_coterie';
  var OTHERWORLD = ['09747a', '09747b', '09747c', '09748a', '09748b', '09749a', '09749b', '09750a', '09750b'];
  var CITY = ['09747a', '09747b', '09747c'];
  var POS = ['L', 'M', 'R', 'U', 'D'];

  function living(st) { return (st.players || []).filter(function (p) { return !p.defeated && !p.resigned; }); }
  function countP(st) { return Math.max(1, living(st).length); }
  function loc(st, id) { return (st.locations || {})[id] || null; }
  function log(st, s) { if (H.log) H.log(st, s); }
  function pget(st, id) { return (st.players || []).filter(function (p) { return String(p.id) === String(id); })[0] || null; }
  function enemyByKey(st, key) { return (st.enemies || []).filter(function (e) { return String(e.key) === String(key); })[0] || null; }
  function totalClues(st) { return living(st).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0); }
  function payClues(st, need) {
    var left = Math.max(0, Number(need) || 0);
    living(st).forEach(function (p) {
      if (left <= 0) return;
      var take = Math.min(left, Number(p.clues) || 0);
      p.clues -= take; left -= take;
    });
    return left <= 0;
  }
  function allAt(st, lid) {
    return living(st).length > 0 && living(st).every(function (p) { return String(p.location) === String(lid); });
  }

  E.ENEMIES = E.ENEMIES || {};
  E.ENEMIES[RED] = Object.assign(E.ENEMIES[RED] || {}, {
    name: '戴红手套的男子', fight: 5, evade: 5, health: 2, damage: 1, horror: 1,
    retaliate: true, concealed: 1, concealedPerInvestigator: true, traits: '类人. 同志会. 精英'
  });
  E.ENEMIES[COTERIE] = Object.assign(E.ENEMIES[COTERIE] || {}, {
    name: '同志会特工', fight: 1, evade: 1, health: 1, damage: 1, horror: 1,
    concealed: 2, traits: '类人. 同志会'
  });

  function baseLoc(id, cardId, name, clues, shroud, traits) {
    return { id: id, cardId: cardId, name: name, clues: clues, shroud: shroud, traits: traits || '圣堂',
      x: 50, y: 50, revealed: true, inPlay: false, links: [] };
  }
  function setupLocations() {
    var out = {};
    out[L.halls] = baseLoc(L.halls, '09704', '猩红走廊', 0, 2, '圣堂');
    out[L.chamber] = baseLoc(L.chamber, '09706', '议会室', 1, 3, '圣堂');
    out[L.library] = baseLoc(L.library, '09708', '同志会藏书室', 1, 3, '圣堂');
    out[L.reliquary] = baseLoc(L.reliquary, '09710', '藏钥馆', 1, 4, '圣堂');
    out[L.knot] = baseLoc(L.knot, '09712', '万千纠结之塔', 0, 4, '异界. 塔');
    out[L.climb] = baseLoc(L.climb, '09713', '悖逆重力之阶', 0, 5, '异界. 塔');
    out[L.vertex] = baseLoc(L.vertex, '09714', '睥睨众生之巅', 0, 6, '异界. 塔');
    var meta = {
      '09747a': ['蜿蜒小径', 1, 2], '09747b': ['蜿蜒小径', 1, 2], '09747c': ['蜿蜒小径', 1, 2],
      '09748a': ['异星边境', 1, 3], '09748b': ['异星边境', 1, 3],
      '09749a': ['雕像荒原', 1, 4], '09749b': ['雕像荒原', 1, 4],
      '09750a': ['疯狂悬崖', 2, 3], '09750b': ['疯狂悬崖', 2, 3]
    };
    OTHERWORLD.forEach(function (code) {
      var m = meta[code];
      out[P(code)] = baseLoc(P(code), code, m[0], m[1], m[2], '异界');
    });
    return out;
  }

  sc.fidelity = 'manual';
  sc.how = '手工化 09700 版本三：4 个 Sanctum 开局、红手套男人隐匿且不能受伤、轮末同地点共同花线索、三塔转换、异界阴影、City of Remnants 左中右揭露、拟态克星交换。';
  sc.start = L.halls;
  sc.startLabel = '从猩红走廊进入';
  sc.startStage = 1;
  // 09703 第4幕：[action] 将你控制的一张稳定面钥匙翻到不稳定面：把一个已揭露的诱饵移出游戏。
  var finalActAction = {
    cost: 1,
    label: '翻稳定钥匙：移出已揭露的诱饵',
    can: function (st, inv) {
      var k = (st.keys || []).filter(function (x) { return String(x.holder) === String(inv.id) && x.side === 'stable'; })[0];
      if (!k) return '没有你控制且处于稳定面的钥匙';
      var any = minisAt(st, L.vertex).some(function (m) { return m.kind === 'decoy' && m.exposed; });
      return any ? null : '睥睨众生之巅没有已揭露的诱饵';
    },
    use: function (st, inv) {
      var k = (st.keys || []).filter(function (x) { return String(x.holder) === String(inv.id) && x.side === 'stable'; })[0];
      if (!k) return { ok: false, text: '没有可翻面的钥匙' };
      var m = minisAt(st, L.vertex).filter(function (x) { return x.kind === 'decoy' && x.exposed; })[0];
      if (!m) return { ok: false, text: '没有已揭露的诱饵' };
      k.side = 'unstable';
      st.flags.p7Minis = (st.flags.p7Minis || []).filter(function (x) { return x !== m; });
      log(st, inv.name + '把' + (k.label || k.name || '钥匙') + '翻到不稳定面，把一个已揭露的诱饵移出游戏。');
      return { ok: true, text: '钥匙翻面，诱饵移出游戏。' };
    }
  };
  sc.act = [
    { stage: 1, cardId: '09700', name: '秘密与谎言(版本三)', label: '第1幕 · 秘密与谎言(版本三)', clues: 2, autoAdvance: false, text: '目标：轮末全员与戴红手套的男子同地点，共同花费所需线索推进。' },
    { stage: 2, cardId: '09701', name: '前往高塔', label: '第2幕 · 前往高塔', clues: 0, autoAdvance: false, text: '目标：进入悖逆重力之阶。' },
    { stage: 3, cardId: '09702', name: '攀登', label: '第3幕 · 攀登', clues: 0, autoAdvance: false, text: '目标：按左→中→右揭露残骸之城后进入睥睨众生之巅。' },
    { stage: 4, cardId: '09703', name: '最后的疏忽', label: '第4幕 · 最后的疏忽', clues: 0, autoAdvance: false, action: finalActAction, text: '目标：击败拟态克星。' }
  ];
  sc.actAll = sc.act.slice();
  sc.boss = null;
  sc.winOnFinalAct = false;
  sc.canResign = false;
  sc.winText = '拟态克星在睥睨众生之巅崩解，红手套男子的秘密被带回人间。';
  sc.loseText = '异界吞没了同志会的最后一条走廊。';

  sc.hooks = {};
  sc.hooks.setup = function (st) {
    st.flags = st.flags || {};
    st.flags.p7Seq = 0; st.flags.p7Minis = []; st.flags.p7MiniSeq = 0;
    st.flags.p7Shadows = []; st.flags.p7Deck = []; st.flags.p7Boss = false;
    st.locations = setupLocations();
    st.start = L.halls;
    st.act.clues = 2 * countP(st);
    st.actAll = JSON.parse(JSON.stringify(sc.act));
    st.actAll[0].clues = 2 * countP(st);
    [L.halls, L.chamber, L.library, L.reliquary].forEach(function (id) { st.locations[id].inPlay = true; st.locations[id].revealed = true; });
    living(st).forEach(function (p) { p.location = L.halls; });
    var red = H.spawnEnemy ? H.spawnEnemy(st, RED, L.chamber) : null;
    if (red) { red.health = 2 * countP(st); red.maxHealth = red.health; red.immuneDamage = true; red.cannotDefeat = true; red.concealed = countP(st); }
    var sanctums = [L.halls, L.chamber, L.library, L.reliquary];
    for (var i = 0; i < countP(st); i++) {
      var e = H.spawnEnemy ? H.spawnEnemy(st, COTERIE, sanctums[i % sanctums.length]) : null;
      if (e) e.concealed = 2;
    }
  };

  sc.hooks.actAdvanced = function (st, payload) {
    var stage = payload && Number(payload.stage);
    if (stage === 2) {
      Object.keys(st.locations).forEach(function (id) { st.locations[id].inPlay = false; st.locations[id].revealed = false; });
      [L.knot, L.climb, L.vertex].forEach(function (id) { st.locations[id].inPlay = true; st.locations[id].revealed = true; });
      st.locations[L.knot].x = 50; st.locations[L.knot].y = 82;
      st.locations[L.climb].x = 50; st.locations[L.climb].y = 50;
      st.locations[L.vertex].x = 50; st.locations[L.vertex].y = 18;
      st.locations[L.knot].links = [L.climb]; st.locations[L.climb].links = [L.knot, L.vertex]; st.locations[L.vertex].links = [L.climb];
      living(st).forEach(function (p) { p.location = L.knot; });
      var red = enemyByKey(st, RED); if (red) { red.location = L.vertex; red.engaged = false; }
      st.flags.p7Shadows = (st.flags.p7Deck || []).slice(0, 3);
      ['L', 'M', 'R'].forEach(function (pos) { addMini(st, 'city', pos, L.knot); });
      log(st, '你们踏入万千纠结之塔，戴红手套的男子在塔顶等待。');
    }
    if (stage === 3) {
      st.flags.p7Seq = 0;
      var red2 = enemyByKey(st, RED); if (red2) red2.location = L.vertex;
      st.flags.p7Minis = [];
      ['L', 'M', 'R'].forEach(function (pos) { addMini(st, 'city', pos, L.climb); });
      for (var i = 0; i < countP(st); i++) addMini(st, 'decoy', POS[(i + 1) % 3], L.climb);
      log(st, '残骸之城环绕悖逆重力之阶，必须按左→中→右揭露。');
    }
    if (stage === 4) {
      var red3 = enemyByKey(st, RED); if (red3) { red3.location = 'out'; red3.health = 0; red3.defeated = true; red3.inPlay = false; }
      st.flags.p7Minis = [];
      var boss = H.spawnEnemy ? H.spawnEnemy(st, BOSS, L.vertex) : null;
      if (boss) {
        // 09715：基础 3 生命，+3[每人]；庞大，不能进行趁乱攻击。
        boss.health = 3 + 3 * countP(st); boss.maxHealth = boss.health; boss.boss = true;
        boss.massive = true; boss.noAoO = true; boss.engaged = false; boss.engagedWith = [];
        boss.name = '拟态克星'; st.flags.p7Boss = true; st.flags.p7BossKey = boss.key || boss.id;
      }
      addMini(st, 'nemesis', 'L', L.vertex);
      for (var j = 0; j < 2 * countP(st); j++) addMini(st, 'decoy', ['L', 'R', 'U', 'D'][j % 4], L.vertex);
      log(st, '戴红手套的男子撕下人皮，拟态克星在塔顶现身。');
    }
  };

  sc.hooks.enterLocation = function (st, payload) {
    var to = payload && (payload.to && payload.to.id ? payload.to.id : payload.to);
    if (!to || st.phase === 'ended') return;
    if (st.act.stage === 2 && to === L.climb) { log(st, '你们攀上悖逆重力之阶。'); H.advanceAct(st); return; }
    if (st.act.stage === 3 && to === L.vertex) { log(st, '你们抵达睥睨众生之巅。'); H.advanceAct(st); return; }
  };

  sc.moveGate = function (st, inv, from, to, how) {
    var toId = to && to.id ? to.id : to;
    var fromId = from && from.id ? from.id : from;
    if (toId === L.vertex && st.act.stage === 3 && Number(st.flags.p7Seq) < 3) {
      return '必须按左→中→右揭露残骸之城后才能进入睥睨众生之巅';
    }
    // 09713 背面：进入悖逆重力之阶的额外代价 —— 万千纠结之塔的调查员共同花费 4[每人] 线索。
    if (toId === L.climb && fromId === L.knot) {
      var already = living(st).filter(function (p) { return String(p.location) === String(L.climb); }).length > 0;
      if (!already) {
        var need = 4 * countP(st);
        if (cluesAt(st, L.knot) < need) return '进入悖逆重力之阶需在万千纠结之塔共同花费 ' + need + ' 条线索';
        payCluesAt(st, L.knot, need);
        log(st, '共同花费 ' + need + ' 条线索，封死的门在你们面前打开。');
      }
    }
    return true;
  };

  sc.hooks.roundEnd = function (st) {
    if (!st || st.phase === 'ended' || st.act.stage !== 1) return;
    var red = enemyByKey(st, RED); if (!red) return;
    if (!allAt(st, red.location)) return;
    var need = 2 * countP(st);
    if (totalClues(st) < need) return;
    var first = living(st)[0]; if (!first) return;
    st.pendingChoice = {
      id: 'p7PayClues', inv: first.id, invName: first.name,
      title: '共同花费线索推进', text: '全员与戴红手套的男子同地点。共同花费 ' + need + ' 条线索？',
      data: { need: need }, options: [{ key: 'pay', label: '支付 ' + need + ' 线索' }, { key: 'skip', label: '暂不支付' }]
    };
  };

  sc.hooks.choiceResolved = function (st, ctx) {
    var id = ctx && ctx.id;
    var choice = ctx && ctx.choice;
    var data = (ctx && ctx.data) || {};
    if (id === 'p7PayClues') {
      if (String(choice) === 'pay' && payClues(st, data.need)) {
        log(st, '线索拼出了红手套男子的去向，传送门开启。');
        H.advanceAct(st);
      }
      return true;
    }
    // 09713：正确的残骸之城揭露后「可以再揭露一张」。
    if (id === 'p7ExtraExpose') {
      if (String(choice) === 'stop') return true;
      var who = pget(st, ctx.inv);
      if (who && data.lid) sc.exposeConcealedMini(st, who, data.lid, choice);
      return true;
    }
    // 09715 强制：伤害前揭示迷你卡，诱饵取消伤害，否则如常受伤并洗回所有已揭示的卡。
    if (id === 'p7BossGamble') {
      var lid = data.lid || L.vertex;
      var m = minisAt(st, lid).filter(function (x) { return String(x.uid) === String(choice); })[0];
      var boss = bossOf(st);
      if (!m || !boss) return true;
      if (m.kind === 'decoy') {
        m.exposed = true;
        log(st, '揭到诱饵：' + boss.name + ' 这次不受伤害，诱饵留在场上保持正面。');
        return true;
      }
      var amount = Math.max(0, Number(data.amount) || 0);
      minisAt(st, lid).forEach(function (x) { x.exposed = false; });
      shufflePositions(minisAt(st, lid));
      boss.health = Math.max(0, boss.health - amount);
      boss.damageTaken = (Number(boss.damageTaken) || 0) + amount;
      log(st, '揭开的不是诱饵：' + boss.name + ' 受到 ' + amount + ' 点伤害，所有迷你卡翻回背面并混洗。');
      if (boss.health <= 0) { boss.defeated = true; if (H.endGame) H.endGame(st, 'win', sc.winText); }
      return true;
    }
    return false;
  };

  sc.hooks.enemyWouldDamage = function (st, ctx) {
    var e = ctx && ctx.enemy;
    if (!e || !bossOf(st) || e !== bossOf(st)) return null;
    if (st.pendingChoice) return null;
    var src = String((ctx && ctx.source) || '');
    if (src === 'enemy' || src === 'mythos' || src === 'treachery') return null;
    if (Number(ctx && ctx.amount) <= 0) return null;
    if (!concealedAt(st, L.vertex).length) return null;
    if (openBossGamble(st, ctx.inv || st.inv, Number(ctx.amount), L.vertex)) return { prevented: true };
    return null;
  };

  sc.hooks.enemyDefeated = function (st, payload) {
    var e = payload && payload.enemy;
    if (e && st.act.stage === 4 && st.phase !== 'ended') {
      if (e.key === BOSS || String(e.name).indexOf('拟态克星') >= 0) { if (H.endGame) H.endGame(st, 'win', sc.winText); }
    }
  };

  function addMini(st, kind, pos, locId) {
    st.flags.p7Minis = st.flags.p7Minis || [];
    st.flags.p7Minis.push({ uid: 'p7' + (st.flags.p7MiniSeq = (Number(st.flags.p7MiniSeq) || 0) + 1), kind: kind, pos: pos, loc: locId });
  }
  function minisAt(st, lid) { return (st.flags.p7Minis || []).filter(function (m) { return String(m.loc) === String(lid); }); }
  function bossOf(st) { return (st.enemies || []).filter(function (e) { return e.health > 0 && (String(e.key) === BOSS || String(e.name).indexOf('拟态克星') >= 0); })[0] || null; }
  function concealedAt(st, lid) { return minisAt(st, lid).filter(function (m) { return !m.exposed; }); }
  function cluesAt(st, lid) { return living(st).filter(function (p) { return String(p.location) === String(lid); }).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0); }
  function payCluesAt(st, lid, need) {
    var left = Math.max(0, Number(need) || 0);
    living(st).filter(function (p) { return String(p.location) === String(lid); }).forEach(function (p) {
      if (left <= 0) return;
      var take = Math.min(left, Number(p.clues) || 0);
      p.clues -= take; left -= take;
    });
    return left <= 0;
  }
  // 官方「翻至正面朝下并混洗」：只改变哪张卡在哪个位置，不改变卡面。
  function shufflePositions(list) {
    var pos = list.map(function (m) { return m.pos; });
    for (var i = pos.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = pos[i]; pos[i] = pos[j]; pos[j] = t; }
    list.forEach(function (m, i) { m.pos = pos[i]; });
  }
  function flipAllFacedown(st, lid, shuffle) {
    var list = concealedAt(st, lid);
    list.forEach(function (m) { m.exposed = false; });
    if (shuffle) shufflePositions(list);
    return list.length;
  }
  // 拟态克星的强制：受到攻击/卡牌伤害前，选择并揭示一张隐匿迷你卡。
  function openBossGamble(st, inv, amount, lid) {
    var list = concealedAt(st, lid);
    if (!list.length) return false;
    st.pendingChoice = {
      id: 'p7BossGamble', inv: inv && inv.id, invName: inv && inv.name,
      title: '拟态克星', text: '选择并揭示一张隐匿迷你卡：揭到诱饵则取消这次 ' + amount + ' 点伤害。',
      data: { amount: amount, lid: lid },
      options: list.map(function (m, i) { return { key: m.uid, label: '隐瞒迷你卡 ' + (m.pos || (i + 1)) }; })
    };
    return true;
  }
  sc.minisAt = function (st, lid) { return minisAt(st, lid); };
  sc.hasConcealedMiniAt = function (st, lid) { return minisAt(st, lid).length > 0; };
  sc.concealedMiniOptions = function (st, lid) {
    // 官方允许揭露任意一张隐匿迷你卡；揭错由 09713 的强制翻回背面处理，不在此处限制。
    var list = concealedAt(st, lid);
    return list.map(function (m, i) {
      return { uid: m.uid, label: '隐藏迷你卡 ' + (m.pos || (i + 1)) };
    });
  };
  sc.exposeConcealedMini = function (st, inv, lid, uid) {
    var m = minisAt(st, lid).filter(function (x) { return String(x.uid) === String(uid); })[0];
    if (!m || m.exposed) return false;
    // 09713：按顺序揭露正确 → 留在场上保持正面，并可继续揭露下一张。
    if (m.kind === 'city' && st.act.stage === 3 && lid === L.climb) {
      var want = POS[Number(st.flags.p7Seq) || 0];
      if (m.pos !== want) {
        m.exposed = false;
        log(st, '揭露的不是下一段残骸之城，' + m.pos + ' 翻回背面（不洗乱）。');
        return true;
      }
      st.flags.p7Seq = (Number(st.flags.p7Seq) || 0) + 1;
      m.exposed = true;
      log(st, '揭露残骸之城 ' + m.pos + '，它留在场上保持正面，路径向前推进。');
      if (Number(st.flags.p7Seq) < 3) openExtraExpose(st, inv, lid);
      return true;
    }
    // 09714：揭露拟态克星的迷你卡 → 3 点伤害，然后所有隐匿迷你卡翻回背面并洗乱。
    if (m.kind === 'nemesis') {
      var boss = bossOf(st);
      if (boss) {
        boss.health = Math.max(0, boss.health - 3);
        boss.damageTaken = (Number(boss.damageTaken) || 0) + 3;
        log(st, '拟态克星的迷你卡被揭露，受到 3 点伤害。');
      }
      m.exposed = true;
      var flipped = flipAllFacedown(st, lid, true);
      log(st, '其余 ' + flipped + ' 张隐匿迷你卡翻回背面并混洗。');
      if (boss && boss.health <= 0) { boss.defeated = true; boss.health = 0; if (H.endGame) H.endGame(st, 'win', sc.winText); }
      return true;
    }
    // 09714：顶点揭到诱饵 → 留在场上保持正面（需用第4幕行动才能移出游戏）。
    if (m.kind === 'decoy') {
      if (lid === L.vertex) {
        m.exposed = true;
        log(st, '揭到诱饵：它留在场上，保持正面朝上。');
        return true;
      }
      m.exposed = false;
      log(st, '揭露的是诱饵，翻回背面（不洗乱）。');
      return true;
    }
    m.exposed = false;
    return true;
  };
  // 「你可以再揭露一张隐匿迷你卡」——可选，不会强制。
  function openExtraExpose(st, inv, lid) {
    var list = concealedAt(st, lid);
    if (!list.length) return;
    st.pendingChoice = {
      id: 'p7ExtraExpose', inv: inv && inv.id, invName: inv && inv.name,
      title: '攀登', text: '你揭到了正确的下一段。可以再揭露一张隐匿迷你卡。',
      data: { lid: lid },
      options: list.map(function (m, i) { return { key: m.uid, label: '再揭露 ' + (m.pos || (i + 1)) }; })
        .concat([{ key: 'stop', label: '到此为止' }])
    };
  }
})();

