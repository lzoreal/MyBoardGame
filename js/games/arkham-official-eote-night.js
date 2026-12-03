/* 83016《夜之乱臣 / The Night's Usurper》官方手工实现。
   依据 ArkhamDB 83016–83045 卡面与剧本流程。
   开罗 8 地点探索牌堆、六名兄弟会成员谈判取证、深渊之力、双面伊札法拉与三幕两议程。
   本文件在 arkham-official-parallel.js 之后加载，整体替换旧的线性幻梦境链。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var sc = E.SCENARIOS.oa_83016;
  if (!sc) return;
  var H = E.helpers || {};
  var P = function (x) { return 'oa_83016_' + x; };

  function living(st) { return (st.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; }); }
  function loc(st, id) { return (st.locations || {})[id] || null; }
  function log(st, s) { if (H.log) H.log(st, s); }
  function force(st) { return Number(st.flags.nightForce) || 0; }
  function boost(st, n) { st.flags.nightForce = Math.max(0, force(st) + (Number(n) || 1)); log(st, '深渊之力变为 ' + st.flags.nightForce + '。'); }
  function cluesAt(st, id) {
    return (st.players || []).filter(function (p) { return !p.defeated && !p.resigned && p.location === id; })
      .reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
  }
  function payAt(st, id, need) {
    var left = Number(need) || 0;
    (st.players || []).filter(function (p) { return !p.defeated && !p.resigned && p.location === id; }).forEach(function (p) {
      if (left <= 0) return;
      var take = Math.min(left, Number(p.clues) || 0); p.clues -= take; left -= take;
    });
    return left <= 0;
  }
  function allAt(st, id) { var ls = living(st); return ls.length && ls.every(function (p) { return p.location === id; }); }
  function facts(id) { return (E.CARDS || {})[id] || (E.SCENARIO_FACTS || {})[id] || {}; }

  var CAMP = P('83037'), ENTRANCE = P('83028');
  var CAIRO = ['83037', '83038', '83039', '83040', '83041', '83042', '83043', '83044'].map(P);
  var DREAM = ['83022a', '83023a', '83024a', '83025a', '83026a'].map(P);
  var OTHER = [ENTRANCE];
  var BROTHER = {
    '83031a': { spawn: '83039', name: '莱拉·艾尔·马斯瑞博士', test: null, stat: null, diff: 0, discardStat: 'will', cards: 4 },
    '83032a': { spawn: '83040', name: '温特沃斯·摩尔博士', test: null, stat: null, diff: 0, discardStat: 'int', cards: 4 },
    '83033a': { spawn: '83041', name: '纳迪娅·尼姆尔', test: 'will', diff: 7, horrorReduce: true },
    '83034a': { spawn: '83042', name: '法利得', test: 'int', diff: 7, resourceReduce: true },
    '83035a': { spawn: '83043', name: '纳赛尔', test: null, retaliate: true },
    '83036a': { spawn: '83044', name: '纳撒尼尔·泰勒教授', test: null, stat: null, diff: 0, discardStat: 'int', cards: 4 }
  };
  var LOC_SPEC = {
    '83037': ['探险营地', 0, 2, '探险. 开罗. 沙漠', '[行动]：谈判。智力(2)；成功则查看探索牌堆或遭遇牌堆顶 X 张，X 为超出难度点数，最多 2 张放牌堆底。'],
    '83038': ['尼罗河', 1, 2, '探险. 沙漠', '强制 - 进入后：受到 1 点恐惧或随机弃 1 张手牌。'],
    '83039': ['代赫舒尔沙漠', 0, 7, '探险. 沙漠', '在此探索时额外花费 2 资源。'],
    '83040': ['撒哈拉沙丘', 1, 3, '探险. 沙漠', '强制 - 进入后：受到 1 点伤害或失去 1 次行动。'],
    '83041': ['避世墓穴', 1, 4, '探险. 遗迹', '此地点的怪物敌人 +2 攻击、+1 伤害。[行动] 若本轮有怪物在此被击败：深渊之力减弱 1（每场一次）。'],
    '83042': ['狮身无面像', 1, -2, '探险. 沙漠. 遗迹', '[行动] 若你有至少 2 线索：把 2 线索放在此处，深渊之力减弱 1（每场一次）。'],
    '83043': ['沙漠绿洲', 1, 5, '探险. 沙漠', '[行动]：治愈 1 伤害和 1 恐惧（每场一次）。[行动][行动] 若无恐惧：受到 3 恐惧，深渊之力减弱 1（每场一次）。'],
    '83044': ['沙尘遗迹', 1, 3, '探险. 沙漠. 遗迹', '调查时若你有 5 张或更多手牌，隐藏值 +3。[行动][行动] 若你有 8 张或更多手牌：随机弃 3 张手牌，深渊之力减弱 1（每场一次）。'],
    '83028': ['惊悚入口', 1, 4, '探险. 沙漠. 遗迹', '通往幻梦境的入口。'],
    '83022a': ['梦境之间', 0, 4, '异界. 异次元', '强制 - 若深渊之力为 0，设为 1。[反应] 成功调查后：翻面，所有幻梦境地点入场。'],
    '83023a': ['大深渊', 1, 5, '异界. 幻梦境', '[反应] 发现最后线索后：翻面。选择深渊之力减弱 2 或增强 2。'],
    '83024a': ['恩格拉内克山下的隧道', 1, 2, '异界. 幻梦境', '[行动]：智力(2)找生命迹象；成功翻面。'],
    '83025a': ['通往萨尔科曼德的阶梯', 1, 3, '异界. 幻梦境', '[行动]：意志(3)通过反重力阶梯；成功翻面。'],
    '83026a': ['充满迷雾的洞穴', 1, 1, '异界. 幻梦境', '[行动]：敏捷(4)穿过迷雾；成功翻面。']
  };
  function mk(id, cardId) {
    var s = LOC_SPEC[cardId];
    return { id: id, cardId: cardId, name: s[0], clues: s[1], shroud: s[2], traits: s[3], text: s[4],
      inPlay: cardId === '83037', revealed: cardId === '83037', links: [], x: 0, y: 0 };
  }
  function buildLocations() {
    var L = {};
    CAIRO.forEach(function (id) { L[id] = mk(id, String(id).split('_').pop()); });
    DREAM.forEach(function (id) { L[id] = mk(id, String(id).split('_').pop()); });
    OTHER.forEach(function (id) { L[id] = mk(id, '83028'); });
    // 开罗地图：营地为中心，向外两条链，再汇入入口。
    var cx = 18, cy = 50;
    L[CAMP].x = cx; L[CAMP].y = cy;
    var ring = CAIRO.slice(1);
    ring.forEach(function (id, i) {
      var ang = -Math.PI / 2 + i * Math.PI * 2 / 7;
      L[id].x = cx + 10 + Math.cos(ang) * 12;
      L[id].y = cy + Math.sin(ang) * 30;
      L[CAMP].links.push(id); L[id].links.push(CAMP);
    });
    // 入口接在沙尘遗迹外。
    L[P('83044')].links.push(ENTRANCE); L[ENTRANCE].links.push(P('83044'));
    L[ENTRANCE].x = 50; L[ENTRANCE].y = 86;
    // 幻梦境为右侧独立环。
    DREAM.forEach(function (id, i) {
      var ang = -Math.PI / 2 + i * Math.PI * 2 / DREAM.length;
      L[id].x = 76 + Math.cos(ang) * 15; L[id].y = 50 + Math.sin(ang) * 28;
      if (i === 0) { L[id].links.push(ENTRANCE); L[ENTRANCE].links.push(id); }
      L[id].links.push(DREAM[(i + 1) % DREAM.length], DREAM[(i + DREAM.length - 1) % DREAM.length]);
    });
    return L;
  }
  var LOCS = buildLocations();
  sc.locations = LOCS;
  sc.start = CAMP; sc.startLabel = '在探险营地开始'; sc.fidelity = 'manual';
  sc.how = '官方卡面手工化：开罗 8 地点与探索牌堆；六名兄弟会成员谈判取证并降低深渊之力；三幕从搜寻入口、踏进入口到夜之乱臣；伊札法拉双面，按深渊之力谈判翻面，满足三条证据与深渊之力 5+ 才能进入结局3。';
  sc.act = [
    { stage: 1, cardId: '83019', name: '搜寻入口', label: '第1幕 · 搜寻入口', clues: 2, autoAdvance: false, action: '探索：抽取探索牌堆顶卡牌，若是连接地点则放置入场并移动', text: '目标：找到惊悚入口。' },
    { stage: 2, cardId: '83020', name: '踏进入口', label: '第2幕 · 踏进入口', clues: 1, autoAdvance: false, action: '探索：抽取探索牌堆顶卡牌；轮末全员在惊悚入口时花线索推进', text: '目标：当一轮结束时，如果每位未被击败的调查员都位于惊悚入口，花费所需线索推进。' },
    { stage: 3, cardId: '83021', name: '夜之乱臣', label: '第3幕 · 夜之乱臣', clues: 0, autoAdvance: false, action: '伊札法拉消耗后，其所在地点的调查员推进', text: '目标：如果伊札法拉已消耗，一位其所在地点的调查员可以选择推进场景。' }
  ];
  sc.agenda = [
    { stage: 1, doom: 6, cardId: '83017', name: '兄弟会等候时机', label: '议程1 · 兄弟会等候时机' },
    { stage: 2, doom: 12, cardId: '83018', name: '黑暗彼端的阴谋', label: '议程2 · 黑暗彼端的阴谋', terminal: true, lose: true }
  ];
  sc.encounters = [
    { id: '83045', cardId: '83045', key: '83045', name: '深渊亡魂', enemy: 'e83045' },
    { id: '83029', cardId: '83029', key: '83029', name: '骇人的夏塔克鸟', enemy: 'e83029', surge: true },
    { id: '83030', cardId: '83030', key: '83030', name: '黑法老的信使', enemy: 'e83030' }
  ];
  sc.winText = '伊札法拉被拖回深渊，沉梦者终于在黎明前醒来。';
  sc.loseText = '黑暗彼端的阴谋完成，开罗沉入永恒的梦魇。';

  Object.keys(BROTHER).forEach(function (cardId) {
    var b = BROTHER[cardId], f = facts(cardId);
    E.ENEMIES['e' + cardId] = Object.assign(E.ENEMIES['e' + cardId] || {}, {
      key: 'e' + cardId, cardId: cardId, name: b.name || f.name,
      fight: Number(f.fight) || 3, evade: Number(f.evade) || 2, health: Number(f.health) || 4,
      damage: Number(f.damage) || 1, horror: Number(f.horror) || 0,
      traits: f.traits || '类人. 异教徒. 兄弟会', unique: true,
      actionAbility: { type: 'parleyBrother', label: '行动：谈判兄弟会成员' }
    });
  });
  E.ENEMIES['e83027a'] = Object.assign(E.ENEMIES['e83027a'] || {}, {
    key: 'e83027a', cardId: '83027a', name: '伊札法拉', fight: 5, evade: 4, health: 5, damage: 2, horror: 2,
    hunter: true, retaliate: true, healthBonusPerInvestigator: 5, cannotDefeat: true, cannotBeDefeatedByDamage: true,
    traits: '类人. 异教徒. 兄弟会. 精英',
    actionAbility: {
      type: 'parleyIthagra',
      label: '行动：谈判伊札法拉（意志或智力，难度=深渊之力）',
      custom: function (state, who, e, action, rng) {
        var diff = Math.max(1, force(state));
        return H.runTestThen(state, 'will', diff, rng || state.rng || state.rng || Math.random, { inv: who }, function (ok) {
          if (!ok) {
            log(state, '谈判失败：伊札法拉拒绝了你，深渊之力增强 1。');
            boost(state, 1);
            return { ok: true, text: '谈判失败，伊札法拉冷笑。' };
          }
          e.flipped = true;
          state.flags.nightNegotiated = true;
          e.exhausted = true;
          log(state, '谈判成功：伊札法拉翻面，逆乱暗夜显露。');
          return { ok: true, text: '伊札法拉翻面。' };
        });
      }
    }
  });
  E.ENEMIES['e83045'] = Object.assign(E.ENEMIES['e83045'] || {}, {
    key: 'e83045', cardId: '83045', name: '深渊亡魂', fight: 4, evade: 2, health: 4, damage: 1, horror: 1,
    hunter: true, traits: '怪物. 幻梦境', text: '生成在最远的沙漠或异界地点；敌军阶段攻击时改为造成等同于深渊之力的伤害。'
  });
  E.ENEMIES['e83029'] = Object.assign(E.ENEMIES['e83029'] || {}, {
    key: 'e83029', cardId: '83029', name: '骇人的夏塔克鸟', fight: 3, evade: 3, health: 4, damage: 1, horror: 1,
    hunter: true, massive: true, traits: '怪物. 幻梦境'
  });
  E.ENEMIES['e83030'] = Object.assign(E.ENEMIES['e83030'] || {}, {
    key: 'e83030', cardId: '83030', name: '黑法老的信使', fight: 4, evade: 4, health: 6, damage: 1, horror: 1,
    traits: '类人. 兄弟会', text: '深渊之力为 2 或更低时获得猎手；被击败后若深渊之力为 3+，所在地点每位调查员受到 1 点伤害。'
  });
  sc.enemies = {
    '83027a': E.ENEMIES['e83027a'],
    '83045': E.ENEMIES['e83045'],
    '83029': E.ENEMIES['e83029'],
    '83030': E.ENEMIES['e83030']
  };
  Object.keys(BROTHER).forEach(function (cardId) { sc.enemies[cardId] = E.ENEMIES['e' + cardId]; });

  sc.hooks = {};
  sc.hooks.setup = function (st) {
    st.flags = st.flags || {};
    st.flags.nightForce = 0;
    st.flags.nightEntered = false;
    st.flags.nightNegotiated = false;
    st.flags.nightEvidence = [];
    st.flags.nightBrotherFlipped = {};
    st.flags.nightScars = {};
    st.locations = JSON.parse(JSON.stringify(LOCS));
    st.start = CAMP; living(st).forEach(function (p) { p.location = CAMP; });
    var deck = CAIRO.slice(1).concat([ENTRANCE], DREAM).filter(function (id) { return id !== CAMP; });
    for (var i = deck.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
    st.flags.nightExplore = deck;
    log(st, '探险营地：开罗与幻梦境的探索牌堆已洗混，深渊之力从 0 开始。');
  };
  sc.setup = [
    { op: 'log', text: '探险营地入场；其余开罗、惊悚入口与幻梦境地点洗成探索牌堆，逐步探索放置。' },
    { op: 'log', text: '六名兄弟会成员埋伏在对应开罗地点；伊札法拉放在一边，进入梦境之间后生成。' }
  ];

  function revealLocation(st, id) {
    var l = loc(st, id); if (!l) return null;
    l.inPlay = true; l.revealed = true;
    if (Number(l.clues) === 0 && Number(l.maxClues) > 0) l.clues = l.maxClues;
    Object.keys(BROTHER).forEach(function (cardId) {
      var b = BROTHER[cardId];
      if (l.cardId !== b.spawn) return;
      if ((st.enemies || []).some(function (e) { return e.cardId === cardId; })) return;
      var e = H.spawnEnemy ? H.spawnEnemy(st, 'e' + cardId, id) : null;
      if (e) log(st, b.name + ' 在 ' + l.name + ' 现身。');
    });
    return l;
  }
  function explore(st, inv) {
    var deck = st.flags.nightExplore || [];
    if (!deck.length) return null;
    var id = deck.shift();
    var l = revealLocation(st, id);
    if (!l) return null;
    var from = loc(st, inv.location);
    if (from && from.links.indexOf(id) < 0) { from.links.push(id); l.links.push(from.id); }
    if (H.moveInvestigator) H.moveInvestigator(st, inv, id);
    if (id === ENTRANCE && st.act.stage === 1 && H.advanceAct) H.advanceAct(st);
    log(st, '探索发现：' + l.name + '。');
    return l;
  }

  sc.hooks.enterLocation = function (st, ctx) {
    var l = loc(st, ctx && ctx.to); if (!l) return;
    l.revealed = true;
    if (l.id === ENTRANCE && st.act.stage === 1 && H.advanceAct) H.advanceAct(st);
    if (l.id === P('83022a') && !st.flags.nightEntered) { st.flags.nightEntered = true; log(st, '你们踏进梦境之间。'); }
    if (l.id === P('83038')) {
      var p = st.inv; if (p && H.takeHorror) H.takeHorror(st, p, 1);
    }
    if (l.id === P('83040')) {
      var q = st.inv; if (q) { if (H.takeDamage) H.takeDamage(st, q, 1); }
    }
  };

  sc.locationAbilitiesFor = function (st, l, inv) {
    if (!l || !inv) return [];
    var out = [], id = String(l.id || '');
    if (st.act.stage <= 2) {
      // 探索动作在任意已入场地点可用。
      out.push({
        label: '行动：探索（抽取探索牌堆顶）', cost: 1,
        can: function () { return (st.flags.nightExplore || []).length ? '' : '探索牌堆已空'; },
        use: function (state, who) {
          var l2 = explore(state, who);
          if (!l2) return { ok: false, text: '探索牌堆已空' };
          return { ok: true, text: '探索到 ' + l2.name };
        }
      });
    }
    if (st.act.stage === 2 && id === ENTRANCE) {
      out.push({
        label: '行动：全员踏进入口（共同花费 1/人线索）', cost: 1,
        can: function () { return allAt(st, ENTRANCE) && cluesAt(st, ENTRANCE) >= living(st).length ? '' : '需全员在惊悚入口并共同花费 1/人线索'; },
        use: function (state) {
          if (!payAt(state, ENTRANCE, living(state).length)) return { ok: false, text: '线索不足' };
          DREAM.forEach(function (d) { revealLocation(state, d); });
          living(state).forEach(function (p) { p.location = P('83022a'); });
          if (H.advanceAct) H.advanceAct(state);
          if (H.spawnEnemy) {
            var b = H.spawnEnemy(state, 'e83027a', P('83022a'));
            if (b) { b.health = 5 + 5 * Math.max(1, living(state).length); b.maxHealth = b.health; log(state, '伊札法拉在梦境之间现身。'); }
          }
          return { ok: true, text: '你们踏进梦境。' };
        }
      });
    }
    if (st.act.stage === 3) {
      var boss = (st.enemies || []).filter(function (e) { return e.key === 'e83027a' && e.health > 0; })[0];
      if (boss && boss.flipped && boss.location === id) {
        out.push({
          label: '行动：趁伊札法拉被消耗，推进结局', cost: 1,
          use: function (state) {
            var ev = state.flags.nightEvidence || [];
            if (force(state) >= 5 && ev.indexOf('killedNightmare') >= 0 && ev.indexOf('cutRetreat') >= 0 && ev.indexOf('angeredLord') >= 0) {
              if (H.endGame) H.endGame(state, 'win', sc.winText);
              return { ok: true, text: '结局3：你们前往黑暗彼端。' };
            }
            log(state, '条件不足：需要深渊之力 5+ 与三条证据；调查员可接受仁慈撤退。');
            return { ok: true, text: '伊札法拉提出仁慈，你们可以选择撤退。' };
          }
        });
      }
    }
    // 兄弟会谈判。
    Object.keys(BROTHER).forEach(function (cardId) {
      var b = BROTHER[cardId];
      var e = (st.enemies || []).filter(function (x) { return x.cardId === cardId && x.health > 0; })[0];
      if (!e || e.location !== id || st.flags.nightBrotherFlipped[cardId]) return;
      out.push({
        label: '行动：谈判 ' + b.name, cost: 1,
        can: function () { return (st.agenda.stage >= 2) ? '第二议程期间不能谈判兄弟会' : ''; },
        use: function (state, who) {
          function succeed() {
            state.flags.nightBrotherFlipped[cardId] = true;
            state.flags.nightEvidence = state.flags.nightEvidence || [];
            state.flags.nightEvidence.push(cardId);
            e.flipped = true; e.exhausted = true;
            boost(state, -1);
            log(state, '谈判成功：' + b.name + ' 提供证据，深渊之力减弱 1。');
            return { ok: true, text: b.name + ' 加入胜利区' };
          }
          if (b.test) {
            var diff = b.diff;
            var stat = b.test;
            if (b.horrorReduce) {
              var reduce = Math.min(3, Math.floor((Number(who.horror) || 0)));
              // 可选承受最多 3 恐惧来降低难度：这里自动承受可承受的恐惧。
              if (reduce > 0) { if (H.takeHorror) H.takeHorror(state, who, reduce); diff -= reduce * 2; }
            }
            if (b.resourceReduce) {
              var pay = Math.min(5, Number(who.resources) || 0);
              who.resources -= pay; diff -= pay;
            }
            return H.runTestThen(state, stat, Math.max(1, diff), state.rng || state.rng || Math.random, { inv: who }, function (ok) {
              if (!ok) { if (e && H.enemyAttackNow) H.enemyAttackNow(state, e, who, e.damage, e.horror); return { ok: true, text: '谈判失败，敌人攻击你。' }; }
              return succeed();
            });
          }
          if (b.discardStat) {
            var need = b.cards, have = 0;
            (who.hand || []).forEach(function (cid) {
              var c = (E.CARDS || {})[cid] || {};
              var icons = Number(c[b.discardStat + '_icons'] || c['skill_' + b.discardStat] || 0);
              if (icons > 0) have += icons;
            });
            if (have < need) return { ok: false, text: '手牌技能图标不足 ' + need };
            var left = need;
            who.hand = (who.hand || []).filter(function (cid) {
              if (left <= 0) return true;
              var c = (E.CARDS || {})[cid] || {};
              var icons = Number(c[b.discardStat + '_icons'] || c['skill_' + b.discardStat] || 0);
              if (icons > 0) { left -= icons; return false; }
              return true;
            });
            return succeed();
          }
          if (b.retaliate) {
            if (H.enemyAttackNow) H.enemyAttackNow(state, e, who, e.damage, e.horror);
            boost(state, 1);
            return { ok: true, text: '纳赛尔攻击你，深渊之力增强 1。' };
          }
          return succeed();
        }
      });
    });

    // 开罗地点被动/主动。
    if (l.cardId === '83037') {
      out.push({
        label: '行动：谈判营地研究者（智力 2，查看牌堆顶）', cost: 1,
        use: function (state, who) {
          return H.runTestThen(state, 'int', 2, state.rng || state.rng || Math.random, { inv: who }, function (ok) {
            if (!ok) return { ok: true, text: '研究者没有理你。' };
            var deck = state.flags.nightExplore || [];
            log(state, '查看探索牌堆顶：' + deck.slice(0, 2).map(function (x) { return (loc(state, x) || {}).name; }).join('、'));
            return { ok: true, text: '查看了探索牌堆顶。' };
          });
        }
      });
    }
    if (l.cardId === '83041') {
      out.push({
        label: '行动：凝视怪物死眼（本轮有怪物在此被击败时，深渊之力 -1）', cost: 1,
        can: function () { return st.flags.nightTombKillRound === st.round ? '' : '本轮尚未在此击败怪物'; },
        use: function (state) {
          boost(state, -1);
          return { ok: true, text: '深渊之力减弱 1。' };
        }
      });
    }
    if (l.cardId === '83042') {
      out.push({
        label: '行动：用 2 个线索凝视狮身无面像（深渊之力 -1，每场一次）', cost: 1,
        can: function () { return ((Number(inv.clues) || 0) >= 2 && !st.flags.nightSphinxUsed) ? '' : '需要 2 线索且每场一次'; },
        use: function (state, who) {
          who.clues -= 2; state.flags.nightSphinxUsed = true; boost(state, -1);
          return { ok: true, text: '深渊之力减弱 1。' };
        }
      });
    }
    if (l.cardId === '83043') {
      out.push({
        label: '行动：在绿洲治愈 1 伤害和 1 恐惧（每场一次）', cost: 1,
        can: function () { return st.flags.nightOasisHeal ? '本场已使用' : ''; },
        use: function (state, who) {
          st.flags.nightOasisHeal = true;
          who.damage = Math.max(0, (Number(who.damage) || 0) - 1);
          who.horror = Math.max(0, (Number(who.horror) || 0) - 1);
          return { ok: true, text: '治愈 1 伤害和 1 恐惧。' };
        }
      });
      out.push({
        label: '行动：凝视倒影（受 3 恐惧，深渊之力 -1，每场一次）', cost: 2,
        can: function () { return st.flags.nightOasisGaze ? '本场已使用' : ''; },
        use: function (state, who) {
          st.flags.nightOasisGaze = true; if (H.takeHorror) H.takeHorror(state, who, 3); boost(state, -1);
          return { ok: true, text: '深渊之力减弱 1。' };
        }
      });
    }
    if (l.cardId === '83044') {
      out.push({
        label: '行动：弃 3 张手牌凝视沙丘（深渊之力 -1，每场一次）', cost: 2,
        can: function () { return ((who.hand || []).length >= 8 && !st.flags.nightRuinsGaze) ? '' : '需要 8 张手牌'; },
        use: function (state, who) {
          st.flags.nightRuinsGaze = true;
          for (var i = 0; i < 3 && who.hand.length; i++) { var ix = Math.floor(Math.random() * who.hand.length); who.hand.splice(ix, 1); }
          boost(state, -1);
          return { ok: true, text: '深渊之力减弱 1。' };
        }
      });
    }

    // 幻梦境故事面。
    if (l.cardId === '83022a') {
      out.push({
        label: '反应：成功调查梦境之间后翻面', cost: 0,
        use: function (state, who) {
          if (!state.flags.nightDreamFlipped) {
            state.flags.nightDreamFlipped = true;
            DREAM.forEach(function (d) { revealLocation(state, d); });
            if (H.moveInvestigator) H.moveInvestigator(state, who, P('83023a'));
            log(state, '梦境之间翻面：幻梦境全部入场，移动到大深渊。');
          }
          return { ok: true, text: '前往幻梦境' };
        }
      });
    }
    var story = {
      '83023a': { stat: 'will', diff: 3, flag: 'nightAbyssFate', label: '行动：面对沉梦者的命运（意志 3）' },
      '83024a': { stat: 'int', diff: 2, flag: 'nightTunnelSigns', label: '行动：寻找生命迹象（智力 2）' },
      '83025a': { stat: 'will', diff: 3, flag: 'nightStairClimb', label: '行动：通过反重力阶梯（意志 3）' },
      '83026a': { stat: 'agi', diff: 4, flag: 'nightCaveMist', label: '行动：穿过迷雾（敏捷 4）' }
    }[l.cardId];
    if (story && !st.flags[story.flag]) {
      out.push({
        label: story.label, cost: 1,
        use: function (state, who) {
          return H.runTestThen(state, story.stat, story.diff, state.rng || state.rng || Math.random, { inv: who }, function (ok) {
            if (!ok) { if (H.takeHorror) H.takeHorror(state, who, 1); return { ok: true, text: '检定失败。' }; }
            state.flags[story.flag] = true;
            log(state, l.name + ' 故事面翻开。');
            return { ok: true, text: '故事面已翻开' };
          });
        }
      });
    }
    // 第二幕其余地点不能探索？统一探索已在上面。
    return out;
  };
  sc.locationAbilityFor = sc.locationAbilitiesFor;

  sc.tokenModifier = function (st, token) {
    if (token === 'skull') return -force(st);
    if (token === 'cultist') return -1;
    if (token === 'tablet') return -1;
    if (token === 'elder_thing') return -4;
    return 0;
  };

  sc.hooks.roundEnd = function (st) {
    if (st.phase === 'ended') return;
    if (st.act.stage === 2 && allAt(st, ENTRANCE) && cluesAt(st, ENTRANCE) >= living(st).length) {
      if (payAt(st, ENTRANCE, living(st).length)) {
        DREAM.forEach(function (d) { revealLocation(st, d); });
        living(st).forEach(function (p) { p.location = P('83022a'); });
        if (H.advanceAct) H.advanceAct(st);
        if (H.spawnEnemy) {
          var b = H.spawnEnemy(st, 'e83027a', P('83022a'));
          if (b) { b.health = 5 + 5 * Math.max(1, living(st).length); b.maxHealth = b.health; }
        }
        log(st, '你们踏进入口，来到梦境之间。');
      }
    }
    if (st.flags.nightTombKillRound === undefined) st.flags.nightTombKillRound = -1;
  };

  sc.hooks.agendaAdvanced = function (st, ctx) {
    if (!ctx) return;
    if (ctx.stage === 2) {
      boost(st, 1);
      var lead = living(st)[0];
      if (lead) {
        var e = H.spawnEnemy ? H.spawnEnemy(st, 'e83030', lead.location) : null;
        if (e) { e.engaged = true; e.engagedWith = [lead.id]; }
      }
    }
  };
  sc.hooks.doomPlaced = function (st, ctx) {
    var total = Number(ctx && ctx.doom) || 0;
    if (total === 4 && !st.flags.nightDoom4) { st.flags.nightDoom4 = true; boost(st, 1); }
    if (total === 8 && !st.flags.nightDoom8) { st.flags.nightDoom8 = true; boost(st, 1); }
  };
  sc.hooks.enemyDefeated = function (st, ctx) {
    var e = ctx && ctx.enemy; if (!e) return;
    if (e.cardId === '83030' && force(st) >= 3 && e.location) {
      (st.players || []).filter(function (p) { return !p.defeated && p.location === e.location; }).forEach(function (p) { if (H.takeDamage) H.takeDamage(st, p, 1); });
    }
    if (/怪物/.test(String(e.traits || '')) && e.location) st.flags.nightTombKillRound = st.round;
    if (e.key === 'e83027a') { e.flipped = true; log(st, '伊札法拉被翻面，逆乱暗夜显露。'); }
  };
  sc.hooks.enemyPhaseStart = function (st) {
    var msg = (st.enemies || []).filter(function (e) { return e.key === 'e83030'; })[0];
    if (msg) msg.hunter = force(st) <= 2;
  };

  E.registerEncounterEffect && E.registerEncounterEffect('nightWraith', function (st, card, rng, inv) {});
})();
