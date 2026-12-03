/* 荒野盛宴（The Feast of Hemlock Vale）序章：10704 欢迎来到毒堇谷 / Welcome to Hemlock Vale（第一天）。
   按官方战役指南第 22–39 页手工实现：仅使用 Day 面的 8 个地点、按连接图标连图、
   每处地点一个 Codex 9–16、居民从 set-aside 入场，解决全部 8 个 Codex 后进入 R1。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var H = E.helpers || {};
  var sc = E.SCENARIOS.oa_10704;
  if (!sc) return;

  var P = 'oa_10704_';
  function L(x) { return P + x; }
  function log(st, t) { if (H.log) H.log(st, t); }
  function players(st) { return (st.players || []).filter(function (p) { return !p.defeated; }); }

  sc.fidelity = 'manual';
  sc.how = '按官方战役指南第 22–39 页手工化：第一天序章仅使用 The Vale 的 8 个 Day 面地点，按连接图标连图；每处地点一个 Codex 9–16，居民从 set-aside 入场；解决全部 8 个 Codex 后进入 R1。';
  sc.intro = '你们抵达毒堇谷。马奎兹博士让你们分头向当地人打听这座岛，一小时后在十字路口集合。';
  sc.start = L('10706a');
  sc.startLabel = '十字路口';
  sc.next = null;
  sc.winOnFinalAct = false;
  sc.encounters = [];
  sc.act = [{
    stage: 1, cardId: '10704a1', name: '欢迎来到毒堇谷', label: '第1幕 · 欢迎来到毒堇谷', clues: 8, autoAdvance: false,
    text: '解决全部 8 个地点的 Codex 9–16 后，序章完成。', flavor: '“Willkommen.”'
  }];
  sc.agenda = [{
    name: '第一天', label: '议程 · 第一天', doom: 5, lose: false,
    text: '毒堇谷在节庆前一片安宁。没有遭遇牌库。', backText: '入夜。'
  }];

  var VALE = {
    '10705a': ['寄宿公寓', 0, 3, [L('10709a'), L('10707a')], 78, 12],
    '10706a': ['十字路口', 0, 2, [L('10707a'), L('10709a'), L('10708a'), L('10711a'), L('10710a')], 50, 44],
    '10707a': ['毒堇教堂', 0, 3, [L('10705a'), L('10706a')], 50, 12],
    '10708a': ['老磨坊', 1, 2, [L('10705a'), L('10706a'), L('10712a')], 82, 42],
    '10709a': ['阿特伍德宅', 0, 4, [L('10705a'), L('10706a'), L('10710a')], 12, 32],
    '10710a': ['泰德杂货店', 0, 2, [L('10709a'), L('10706a'), L('10711a')], 18, 70],
    '10711a': ['山谷学校', 0, 3, [L('10706a'), L('10710a'), L('10712a')], 50, 82],
    '10712a': ['集会厅', 0, 1, [L('10708a'), L('10711a')], 82, 70]
  };
  sc.locations = {};
  Object.keys(VALE).forEach(function (code) {
    var d = VALE[code];
    sc.locations[L(code)] = {
      id: L(code), cardId: code, name: d[0], clues: d[1], shroud: d[2], links: d[3],
      x: d[4], y: d[5], revealed: true, traits: '毒堇谷' + (code === '10706a' ? '. 中心' : ''),
      text: ''
    };
  });

  var CODEX = {
    '10705a': { code: 9, resident: '10697', resName: '里弗·霍桑' },
    '10706a': { code: 10, resident: '10700', resName: '西奥·彼得斯' },
    '10707a': { code: 11, resident: '10693', resName: '瑞秋妈妈' },
    '10708a': { code: 12, resident: '10694', resName: '莉亚·阿特伍德' },
    '10709a': { code: 13, resident: '10695', resName: '西蒙·阿特伍德' },
    '10710a': { code: 14, resident: '10699', resName: '朱迪思·帕克' },
    '10711a': { code: 15, resident: '10696', resName: '威廉·海姆洛克' },
    '10712a': { code: 16, resident: '10698', resName: '基甸·米兹拉' }
  };

  sc.setup = (sc.setup || []).concat([
    { op: 'log', text: '开局：仅使用毒堇谷 8 个 Day 面地点；全员在十字路口集合；居民在对应 Codex 解决时加入。' }
  ]);

  function codexDone(st, code) { return !!(st.flags.fvCodexDone && st.flags.fvCodexDone[code]); }
  function markCodex(st, code) {
    st.flags.fvCodexDone = st.flags.fvCodexDone || {};
    st.flags.fvCodexDone[code] = true;
  }
  function doneCount(st) { return Object.keys(st.flags.fvCodexDone || {}).length; }
  function putResident(st, info, locId) {
    st.storyAssets = st.storyAssets || [];
    if (st.storyAssets.some(function (a) { return a.cardId === info.resident; })) return;
    st.storyAssets.push({
      key: 'fvPreludeResident' + info.resident, cardId: info.resident, name: info.resName,
      controller: st.inv.id, story: true, ally: true, location: locId, slot: true,
      text: '居民支援。序章期间与调查员一同行动。'
    });
  }
  function maybeFinish(st) {
    if (doneCount(st) < 8 || st.pendingResolution) return;
    st.pendingResolution = {
      id: 'oa_10704-r1', title: '序章完成 · 准备第一次调查',
      text: '你们回到十字路口。马奎兹博士摊开毒堇岛地图，安排下一次调查。保留手牌、资源、1 张非常规入场的资产和全部线索；随后选择调查区域。',
      choices: ['R1']
    };
    log(st, '八处地点的 Codex 全部解决，第一天序章完成。');
  }

  function openReward(st, inv, info) {
    putResident(st, info, inv.location);
    st.pendingChoice = {
      id: 'fvPreludeReward', inv: inv.id, invName: inv.name,
      title: 'Codex ' + info.code,
      text: '你与' + info.resName + '交谈。选择一项奖励。',
      data: { code: info.code },
      options: [{ key: 'draw', label: '抽 1 张卡牌' }, { key: 'resource', label: '获得 1 资源' }]
    };
    return { text: 'Codex ' + info.code + '：' + info.resName + '加入队伍' };
  }

  function deckCards(inv) {
    return (inv.deck || []).map(function (c) {
      if (typeof c !== 'string') return c;
      var d = (E.CARDS && E.CARDS[c]) || {};
      return { id: c, name: d.name || c, type: d.type, traits: d.traits };
    });
  }

  function specialCodex(st, inv, info) {
    if (info.code === 14) {
      if ((Number(inv.resources) || 0) < 1) return { ok: false, msg: '需要 1 资源' };
      inv.resources -= 1;
      putResident(st, info, inv.location);
      var items = deckCards(inv).filter(function (c) {
        return c && /资产|asset/i.test(String(c.type || '')) && /道具|item/i.test(String(c.traits || ''));
      });
      st.flags.fvCodexDeck = inv.deck;
      st.pendingChoice = {
        id: 'fvCodexItem', inv: inv.id, invName: inv.name, title: 'Codex 14 · 泰德杂货店',
        text: '查找牌库中的道具资产，免费打出。',
        options: items.slice(0, 8).map(function (c, i) { return { key: String(i), label: c.name }; })
          .concat([{ key: 'skip', label: '不查找' }])
      };
      st.flags.fvCodexItems = items.slice(0, 8);
      return { text: 'Codex 14：朱迪思加入队伍' };
    }
    if (info.code === 16) {
      putResident(st, info, inv.location);
      var allies = deckCards(inv).slice(0, 9).filter(function (c) { return c && /支援|asset/i.test(String(c.type || '')) && /盟友|ally/i.test(String(c.traits || '')); });
      st.flags.fvCodexDeck = inv.deck;
      st.pendingChoice = {
        id: 'fvCodexAlly', inv: inv.id, invName: inv.name, title: 'Codex 16 · 集会厅',
        text: '查找牌库顶 9 张，找出一张盟友支援并加入手牌。',
        options: allies.slice(0, 8).map(function (c, i) { return { key: String(i), label: c.name }; })
          .concat([{ key: 'skip', label: '不查找' }])
      };
      st.flags.fvCodexAllies = allies.slice(0, 8);
      return { text: 'Codex 16：基甸加入队伍' };
    }
    return openReward(st, inv, info);
  }

  sc.locationAbilitiesFor = function (st, l, inv) {
    var list = [];
    if (!l) return list;
    var info = CODEX[l.cardId];
    if (info) {
      list.push({
        label: '行动：' + ({
          9: '你在山谷中四处询问', 10: '你向当地人打听山谷', 11: '你走向山丘上的教堂',
          12: '你调查老磨坊', 13: '你接近这座老宅', 14: '谈判：与当地人讨价还价',
          15: '你翻阅学校的图书馆', 16: '你检查集会厅'
        }[info.code] || '阅读 Codex') + '（Codex ' + info.code + '）',
        cost: 1,
        can: function (s) {
          if (codexDone(s, info.code)) return '本序章已解决过该 Codex';
          if (info.code === 14 && (Number(inv.resources) || 0) < 1) return '需要 1 资源';
          return '';
        },
        use: function (s, iv) {
          if (codexDone(s, info.code)) return { ok: false, msg: '本序章已解决过该 Codex' };
          markCodex(s, info.code);
          var r = specialCodex(s, iv, info);
          return r;
        }
      });
    }
    if (l.cardId === '10705a') {
      list.push({ label: '行动：治愈 1 点伤害或恐惧（每场游戏一次）', cost: 1, use: function (s, iv) {
        if (s.flags.fvPreludeHeal) return { ok: false, msg: '已经用过' };
        s.flags.fvPreludeHeal = true;
        if ((Number(iv.damage) || 0) > 0) iv.damage -= 1; else if ((Number(iv.horror) || 0) > 0) iv.horror -= 1;
        return { text: '治愈 1 点伤害或恐惧' };
      } });
    }
    if (l.cardId === '10706a') {
      list.push({ label: '快速：移动至连接地点（1–2 人，每轮一次）', cost: 0, use: function (s, iv) {
        if (s.flags.fvPreludeMoveRound === s.round) return { ok: false, msg: '本轮已经用过' };
        s.flags.fvPreludeMoveRound = s.round;
        var dest = l.links[0];
        if (dest) { iv.location = dest; s.inv.location = dest; }
        return { text: '移动到' + ((s.locations[dest] || {}).name || '连接地点') };
      } });
    }
    return list;
  };

  sc.locationAbilityFor = sc.locationAbilitiesFor;

  sc.hooks = sc.hooks || {};
  sc.hooks.choiceResolved = function (st, payload) {
    var c = st.pendingChoice || {};
    if (!c.id && payload && payload.id) c = { id: payload.id, data: payload.data, inv: payload.inv };
    if (!c.id) return false;
    var choice = String((payload && payload.choice) || c.choice || '');
    st.pendingChoice = null;
    var inv = (st.players || []).find(function (p) { return String(p.id) === String(c.inv); }) || st.inv;
    if (c.id === 'fvPreludeReward') {
      if (choice === 'resource') inv.resources = (Number(inv.resources) || 0) + 1;
      else if (H.drawCards) H.drawCards(st, inv, 1);
      else if ((inv.deck || []).length) inv.hand.push(inv.deck.shift());
      maybeFinish(st);
      return true;
    }
    if (c.id === 'fvCodexItem' || c.id === 'fvCodexAlly') {
      var pick = null;
      if (choice !== 'skip') {
        var arr = c.id === 'fvCodexItem' ? (st.flags.fvCodexItems || []) : (st.flags.fvCodexAllies || []);
        pick = arr[Number(choice) || 0];
      }
      if (pick) {
        inv.deck = (inv.deck || []).filter(function (x) { return x !== pick && x !== pick.id; });
        if (c.id === 'fvCodexItem' && E.enterAssetInPlay) {
          E.enterAssetInPlay(st, inv, pick.id, { free: true, source: 'deck' });
          log(st, inv.name + '免费打出' + pick.name + '。');
        } else {
          inv.hand.push(pick.id || pick);
          log(st, inv.name + '获得' + pick.name + '。');
        }
      }
      st.flags.fvCodexItems = null; st.flags.fvCodexAllies = null;
      maybeFinish(st);
      return true;
    }
    return false;
  };

  sc.hooks.roundEnd = function (st) {
    if (!st || st.phase === 'ended') return;
    maybeFinish(st);
  };

  sc.hooks.setup = function (st) {
    st.doom = players(st).length;
    if (st.agenda) st.agenda.doom = players(st).length;
    st.flags.fvCodexDone = {};
    st.flags.fvCodexItems = null;
    st.flags.fvCodexAllies = null;
  };

  sc.resolutions = {
    R1: {
      text: '你们回到十字路口。马奎兹博士安排下一次调查：可保留手牌、资源、1 张非常规入场的资产和全部线索；然后从北方的矿坑、南方的毒堇宅、西北的珍珠岭、东北的阿卡万或东南的东叉沼泽中选择一处。',
      bonusXp: 0
    }
  };
  sc._fvCodexDone = doneCount;
})();

