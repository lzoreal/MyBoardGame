/* 73001《无迹可寻》手工实现。
   依据：Traces to Nowhere 官方卡面 73001–73059。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var sc = E.SCENARIOS.oa_73001;
  if (!sc) return;
  var H = E.helpers || {};
  var SRC = sc;
  var P = function (x) { return 'oa_73001_' + x; };
  var L = { office: P('73008'), merchant: P('73009'), french: P('73010'), south: P('73011'), hist: P('73012'),
    advert: P('73027'), station: P('73028'), club: P('73029'), funeral: P('73030'), estate: P('73032'),
    portal: P('73050'), perch: P('73051'), pit: P('73052') };
  var CULPRIT = { lina: 'oa_e_73001_73021', peel: 'oa_e_73001_73020', albrecht: 'oa_e_73001_73019' };
  var SHAMBLER = 'oa_e_73001_73053';
  var SYMBOLS = ['skull', 'cultist', 'tablet', 'elder_thing'];
  function living(st) { return (st.players || []).filter(function (p) { return !p.defeated && !p.resigned; }); }
  function countP(st) { return Math.max(1, living(st).length); }
  function log(st, s) { if (H.log) H.log(st, s); }
  function loc(st, id) { return (st.locations || {})[id] || null; }
  function totalClues(st) { return living(st).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0); }
  function payGroup(st, n) {
    var left = Math.max(0, Number(n) || 0);
    living(st).forEach(function (p) { if (left > 0) { var t = Math.min(left, Number(p.clues) || 0); p.clues -= t; left -= t; } });
    return left <= 0;
  }
  function addStory(st, code, name, kind, lid, stat) {
    st.storyAssets = st.storyAssets || [];
    if (st.storyAssets.some(function (a) { return a.code === code; })) return;
    st.storyAssets.push({ key: 'p73_' + code, code: code, name: name, kind: kind, location: lid, stat: stat || 'will', controller: null, traits: kind === 'witness' ? '证人' : '嫌疑人' });
  }
  function makeDeck(st) {
    var cards = [
      { code: '73034', name: '约瑟芬·胡塞尔', kind: 'witness', loc: L.hist, stat: 'will' },
      { code: '73035', name: '阿黛尔·胡塞尔', kind: 'witness', loc: L.merchant, stat: 'int' },
      { code: '73036', name: '格拉迪斯·华盛顿', kind: 'witness', loc: L.funeral, stat: 'agi' },
      { code: '73037', name: '查尔斯·塔姆', kind: 'witness', loc: L.office, stat: 'will' },
      { code: '73013', name: '阿尔布雷希特·胡塞尔', kind: 'suspect', loc: L.club, stat: 'will' },
      { code: '73014', name: '小埃利亚斯·胡塞尔', kind: 'suspect', loc: L.station, stat: 'int' },
      { code: '73015', name: '尤金·皮尔', kind: 'suspect', loc: L.station, stat: 'will' },
      { code: '73016', name: '莉娜·胡塞尔', kind: 'suspect', loc: L.merchant, stat: 'will' },
      { code: '73017', name: '玛蒂尔德·科雷亚', kind: 'suspect', loc: L.advert, stat: 'int' },
      { code: '73018', name: '杨牧师', kind: 'suspect', loc: L.south, stat: 'will' }
    ];
    var rng = st.rng || Math.random;
    for (var i = cards.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = cards[i]; cards[i] = cards[j]; cards[j] = t; }
    st.flags.p73Deck = cards;
  }
  function seal(st) {
    st.flags.p73Seals = st.flags.p73Seals || [];
    var sym = SYMBOLS[st.flags.p73Seals.length % SYMBOLS.length];
    st.flags.p73Seals.push(sym);
    log(st, '一个混乱标记被封印到剧本参考卡上：' + sym + '。');
    return sym;
  }
  function advanceSeal(st) {
    if (st.act.stage === 1 && st.flags.p73Seals.length >= 1) { H.advanceAct(st); return true; }
    if (st.act.stage === 2 && st.flags.p73Seals.length >= 2) { H.advanceAct(st); return true; }
    return false;
  }

  E.ENEMIES[SHAMBLER] = Object.assign(E.ENEMIES[SHAMBLER] || {}, { name: '维度蹒跚者', fight: 5, evade: 3, health: 8, damage: 2, horror: 2, cannotDefeat: true, traits: '怪物. 异界. 精英' });

  sc.fidelity = 'manual';
  sc.how = '手工化 73001：Steer 办公室开局、线索牌堆、证人 Parley 与封存标记、三幕调查、真凶分支与异界终幕。';
  sc.start = L.office;
  sc.startLabel = '从斯蒂尔办公室开始调查';
  sc.act = [
    { stage: 1, cardId: '73005', name: '接管搜索', label: '第1幕 · 接管搜索', clues: 0, autoAdvance: false, text: '目标：第一个混乱标记被封存后推进。轮末若无证人在场且线索牌堆为空，全员被击败。' },
    { stage: 2, cardId: '73006', name: '超出预期', label: '第2幕 · 超出预期', clues: 0, autoAdvance: false, text: '目标：第二个混乱标记被封存后推进。' },
    { stage: 3, cardId: '73007', name: '罪魁祸首', label: '第3幕 · 罪魁祸首', clues: 0, autoAdvance: false, text: '目标：追查线索，指认真凶。' },
    { stage: 4, cardId: '73024', name: '真凶的噩梦', label: '第4幕 · 真凶的噩梦', clues: 0, autoAdvance: false, text: '目标：击败真凶；维度蹒跚者进入胜利区且真凶位于阿卡姆时推进。' }
  ];
  sc.actAll = JSON.parse(JSON.stringify(sc.act));
  sc.boss = null;
  sc.winOnFinalAct = false;
  sc.winText = '你揭开了胡塞尔家族与维度蹒跚者的秘密。';
  sc.loseText = '线索断了，阿卡姆又多了一批失踪者。';

  sc.hooks = {};
  sc.hooks.setup = function (st) {
    st.flags = st.flags || {};
    st.flags.p73Deck = []; st.flags.p73Seals = []; st.flags.p73Parleys = 0;
    st.flags.p73Culprit = null; st.flags.p73ShamblerVictory = false;
    st.locations = JSON.parse(JSON.stringify(SRC.locations || {}));
    Object.keys(st.locations).forEach(function (id) { st.locations[id].inPlay = false; st.locations[id].revealed = false; });
    [L.office, L.merchant, L.french, L.south, L.hist, L.advert, L.station, L.club, L.funeral, L.estate].forEach(function (id) {
      if (st.locations[id]) { st.locations[id].inPlay = true; st.locations[id].revealed = true; }
    });
    var other = {
      [L.portal]: ['异界之门', 3, 1], [L.perch]: ['空灵栖木', 4, 1], [L.pit]: ['骸骨深坑', 5, 2]
    };
    Object.keys(other).forEach(function (id) {
      var m = other[id];
      st.locations[id] = { id: id, cardId: id.slice(-5), name: m[0], clues: m[1], shroud: m[2], traits: '异界', x: 80, y: 50, revealed: false, inPlay: false, links: [] };
    });
    st.start = L.office;
    living(st).forEach(function (p) { p.location = L.office; });
    makeDeck(st);
    addStory(st, '73049', '阿齐扎·斯蒂尔', 'ally', L.office, 'will');
    var ab = H.spawnEnemy ? H.spawnEnemy(st, SHAMBLER, L.portal) : null;
    if (ab) { ab.inPlay = false; ab.location = 'out'; ab.cannotDefeat = true; }
    if (H.buildEncounter) H.buildEncounter(st);
  };

  sc.locationAbilitiesFor = function (st, l, inv) {
    var out = [];
    if (!l || !inv) return out;
    if (String(l.id) !== L.office) return out;
    out.push({
      label: '翻阅阿齐扎的笔记：放置 1 条线索', cost: 1,
      can: function (state) { return state.flags.p73StudyUsed ? '本局已使用过' : ''; },
      use: function (state) {
        state.flags.p73StudyUsed = true;
        var target = Object.values(state.locations).filter(function (x) { return x.inPlay && x.revealed && /阿卡姆|圣堂|犯罪现场/.test(x.traits || ''); })[0];
        if (target) { target.clues = (Number(target.clues) || 0) + 1; log(state, '阿齐扎的笔记指出 ' + target.name + ' 还有线索。'); }
      }
    });
    out.push({
      label: '花费线索抽取线索牌堆顶牌', cost: 1,
      can: function (state, who) {
        if (!(Number(who.clues) >= countP(state))) return '需要 ' + countP(state) + ' 条线索';
        return state.flags.p73Deck && state.flags.p73Deck.length ? '' : '线索牌堆已空';
      },
      use: function (state, who) { if (payGroup(state, countP(state))) drawLead(state); }
    });
    return out;
  };

  function drawLead(st) {
    var card = (st.flags.p73Deck || []).shift();
    if (!card) return null;
    addStory(st, card.code, card.name, card.kind, card.loc, card.stat);
    log(st, '线索牌堆顶：' + card.name + ' 在 ' + ((loc(st, card.loc) || {}).name || '阿卡姆') + '。');
    if (card.kind === 'witness') { seal(st); advanceSeal(st); }
    return card;
  }

  sc.storyAbilityFor = function (st, sa, inv) {
    if (!sa || !inv || !/证人|嫌疑人/.test(sa.traits || '')) return null;
    if (String(sa.location) !== String(inv.location)) return null;
    return {
      label: '谈判：' + sa.name, cost: 1,
      can: function (state, who) { return ''; },
      use: function (state, who) {
        var diff = 4;
        if ((Number(who.clues) || 0) >= 1) { who.clues -= 1; diff = 1; }
        H.runTestThen(state, sa.stat || 'will', diff, state.rng || Math.random, { inv: who }, function (ok) {
          if (!ok) { log(state, sa.name + ' 拒绝开口。'); return; }
          state.flags.p73Parleys = (Number(state.flags.p73Parleys) || 0) + 1;
          seal(state);
          log(state, sa.name + ' 提供了关键证词。');
          advanceSeal(state);
        });
      }
    };
  };

  sc.hooks.roundEnd = function (st) {
    if (!st || st.phase === 'ended') return;
    if (st.act.stage === 4) {
      var boss = (st.enemies || []).filter(function (e) { return e.key === CULPRIT[st.flags.p73Culprit]; })[0];
      if (st.flags.p73ShamblerVictory && boss && boss.health > 0 && st.locations[boss.location] && /阿卡姆/.test(st.locations[boss.location].traits || '')) {
        var res = st.flags.p73Culprit === 'lina' ? 'R1' : st.flags.p73Culprit === 'peel' ? 'R2' : 'R3';
        if (H.endGame) H.endGame(st, 'win', res + '：' + sc.winText);
      }
      return;
    }
    var wit = (st.storyAssets || []).filter(function (a) { return a.kind === 'witness'; });
    if (!wit.length && (!st.flags.p73Deck || !st.flags.p73Deck.length)) { log(st, '没有任何证人，也没有线索了。'); living(st).forEach(function (p) { p.defeated = true; }); if (H.endGame) H.endGame(st, 'lose', sc.loseText); }
  };

  sc.hooks.actAdvanced = function (st, payload) {
    var stage = payload && Number(payload.stage);
    if (stage === 3) {
      [L.portal, L.perch, L.pit].forEach(function (id) { if (st.locations[id]) { st.locations[id].inPlay = true; st.locations[id].revealed = true; } });
      log(st, '维度裂隙打开，异界地点进入游戏。');
    }
    if (stage === 4) {
      var key = CULPRIT[st.flags.p73Culprit] || CULPRIT.lina;
      var at = st.flags.p73Culprit === 'peel' ? L.station : st.flags.p73Culprit === 'albrecht' ? L.estate : L.merchant;
      var boss = H.spawnEnemy ? H.spawnEnemy(st, key, at) : null;
      if (boss) {
        boss.boss = true; boss.name = st.flags.p73Culprit === 'peel' ? '尤金·皮尔' : st.flags.p73Culprit === 'albrecht' ? '阿尔布雷希特·胡塞尔' : '莉娜·胡塞尔';
        boss.health = 6 + 2 * countP(st); boss.maxHealth = boss.health;
      }
      var sham = (st.enemies || []).filter(function (e) { return e.key === SHAMBLER; })[0];
      if (sham) { sham.inPlay = true; sham.location = L.portal; sham.health = 8; sham.maxHealth = 8; }
      log(st, '真凶在阿卡姆现身，维度蹒跚者从异界之门爬出。');
    }
  };

  sc.hooks.enemyDefeated = function (st, payload) {
    var e = payload && payload.enemy;
    if (!e) return;
    if (e.key === SHAMBLER || String(e.name).indexOf('维度蹒跚者') >= 0) { st.flags.p73ShamblerVictory = true; log(st, '维度蹒跚者被放逐到胜利区。'); return; }
    if (st.act.stage === 4 && Object.values(CULPRIT).some(function (k) { return k === e.key; })) {
      if (H.endGame) H.endGame(st, 'win', 'R4：你抓住了真凶。');
    }
  };

  sc.accuse = function (st, inv, key) {
    if (!st || st.act.stage !== 3) return '只有在第3幕才能指认';
    if (!CULPRIT[key]) return '未知真凶';
    st.flags.p73Culprit = key;
    log(st, '你指认了真凶。');
    H.advanceAct(st);
  };

  // 第3幕：任意地点花 2 线索指认真凶（线索来自调查；UI 通过地点能力菜单进入）。
  var oldAbilities = sc.locationAbilitiesFor;
  sc.locationAbilitiesFor = function (st, l, inv) {
    var out = oldAbilities(st, l, inv) || [];
    if (st.act.stage === 3 && l && l.inPlay && !st.flags.p73Culprit) {
      out.push({
        label: '指认真凶（2 线索）', cost: 1,
        can: function (state, who) { return (Number(who.clues) >= 2) ? '' : '需要 2 条线索'; },
        use: function (state, who, ...rest) {
          if (!payGroup(state, 2)) return;
          state.pendingChoice = { id: 'p73Accuse', inv: who.id, invName: who.name, title: '指认真凶', text: '选择你认为的真凶。', options: [
            { key: 'lina', label: '莉娜·胡塞尔' }, { key: 'peel', label: '尤金·皮尔' }, { key: 'albrecht', label: '阿尔布雷希特·胡塞尔' }] };
        }
      });
    }
    return out;
  };

  sc.hooks.choiceResolved = function (st, p) {
    var c = st.pendingChoice;
    if (!c || c.id !== 'p73Accuse') return false;
    st.pendingChoice = null;
    sc.accuse(st, st.inv, String(c.choice));
    return true;
  };
})();
