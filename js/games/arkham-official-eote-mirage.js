/* 08549《致命幻景 / Fatal Mirage》官方 1:1 手工实现。
   依据 Campaign Guide 第 23–26 页、ArkhamDB 08549–08586 卡面。
   核心：记忆囚笼为起点，19 个幻景地点按照“幻景 X”逐层翻开；
   每层背面选择一段记忆，放入下一层地点；最终层生成九张“记忆”精英；
   击败后翻面成为 Resolute 队员并放入胜利区，调查员可选择推进当前幕离场。
   本文件在 arkham-official-eote-ice.js 之后加载，整体替换旧采样实现。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var sc = E.SCENARIOS.oa_08549;
  if (!sc) return;
  var H = E.helpers || {};
  var P = function (x) { return 'oa_08549_' + x; };
  function living(st) { return (st.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; }); }
  function loc(st, id) { return (st.locations || {})[id] || null; }
  function log(st, s) { if (H.log) H.log(st, s); }
  function playersAt(st, id) {
    return (st.players || []).filter(function (p) { return p && !p.defeated && !p.resigned && p.location === id; });
  }
  function cluesAt(st, id) {
    return playersAt(st, id).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
  }
  function payAt(st, id, need) {
    var left = Number(need) || 0, paid = {};
    playersAt(st, id).forEach(function (p) {
      if (left <= 0) return;
      var take = Math.min(left, Number(p.clues) || 0);
      if (take > 0) { p.clues -= take; paid[p.id] = take; left -= take; }
    });
    return left <= 0 ? paid : null;
  }
  function byId(st, id) { return (st.players || []).filter(function (p) { return String(p.id) === String(id); })[0]; }
  function storyCount(st) {
    return (st.victoryDisplay || []).filter(function (x) { return x && (x.story || x.type === 'story'); }).length;
  }
  function addVictory(st, cardId, name, victory) {
    if (!st.victoryDisplay) st.victoryDisplay = [];
    if (st.victoryDisplay.some(function (x) { return x && x.cardId === cardId && (x.story || x.type === 'story'); })) return;
    st.victoryDisplay.push({ id: 'fm_story_' + cardId, cardId: cardId, name: name, type: 'story', story: true, victory: Number(victory) || 1 });
    st.victoryXp = (Number(st.victoryXp) || 0) + (Number(victory) || 1);
  }

  /* 官方地点：卡号、名称、隐藏、每名调查员线索、幻景值、下一层卡号。 */
  var LOCS = {
    '08556': { name: '记忆囚笼', shroud: 0, clues: 3, mirage: 1, next: ['08557', '08558', '08559'] },
    '08557': { name: '大本营', shroud: 4, clues: 3, mirage: 1, next: ['08562', '08561', '08564'] },
    '08558': { name: '菲奥多西亚号甲板', shroud: 1, clues: 3, mirage: 1, next: ['08562', '08560', '08565'] },
    '08559': { name: '大学礼堂', shroud: 2, clues: 3, mirage: 1, next: ['08563', '08564', '08565'] },
    '08560': { name: '树篱迷宫', shroud: 2, clues: 2, mirage: 2, next: ['08572'] },
    '08561': { name: '荒废车站', shroud: 3, clues: 2, mirage: 2, next: ['08567'] },
    '08562': { name: '沿海水域', shroud: 2, clues: 4, mirage: 2, next: ['08566', '08573'] },
    '08563': { name: '古老者厅室', shroud: 1, clues: 2, mirage: 2, next: ['08568'] },
    '08564': { name: '河景剧院', shroud: 1, clues: 4, mirage: 2, next: ['08571', '08570'] },
    '08565': { name: '耸立岩石', shroud: 2, clues: 4, mirage: 2, next: ['08574', '08569'] },
    '08566': { name: '飞机场', shroud: 4, clues: 2, mirage: 2, next: [], enemy: '08577', partner: '高田弘子' },
    '08567': { name: '阿拉斯加荒野', shroud: 3, clues: 2, mirage: 2, next: [], enemy: '08575', partner: '伊里亚·阿什瓦克' },
    '08568': { name: '凌乱宿舍', shroud: 4, clues: 2, mirage: 2, next: [], enemy: '08580', partner: '丹佛斯' },
    '08569': { name: '戴尔的教室', shroud: 5, clues: 2, mirage: 2, next: [], enemy: '08579', partner: '威廉·戴尔教授' },
    '08570': { name: '医务室', shroud: 4, clues: 2, mirage: 2, next: [], enemy: '08576', partner: '玛拉·辛哈医生' },
    '08571': { name: '肯斯勒博士的办公室', shroud: 3, clues: 2, mirage: 2, next: [], enemy: '08583', partner: '艾米·肯斯勒博士' },
    '08572': { name: '摩艾石像', shroud: 5, clues: 2, mirage: 2, next: [], enemy: '08582', partner: '罗尔德·埃尔斯沃思' },
    '08573': { name: '奥斯曼前线', shroud: 4, clues: 2, mirage: 2, next: [], enemy: '08578', partner: '詹姆斯·“曲奇”·弗雷德里克斯' },
    '08574': { name: '黑色岩石', shroud: 4, clues: 2, mirage: 2, next: [], enemy: '08581', partner: '艾弗里·克莱普尔' }
  };

  var ENEMY = {
    '08575': { key: 'oa_e_08549_08575', name: '狩猎失败之记忆', fight: 5, evade: 2, health: 3, damage: 1, horror: 1, alert: true, retaliate: true, prey: '伊里亚·阿什瓦克', custom: 'fmMemory', afterDefeat: true, victory: 1, partner: '伊里亚·阿什瓦克', text: '警戒。反击。猎物 - 拥有伊里亚·阿什瓦克的调查员。在你成功躲避本敌人且超过难度至少3点后：对其造成3点伤害。被击败时翻面。' },
    '08576': { key: 'oa_e_08549_08576', name: '去世病人之记忆', fight: 3, evade: 4, health: 4, damage: 1, horror: 1, retaliate: true, prey: '玛拉·辛哈医生', custom: 'fmMemory', afterDefeat: true, victory: 1, partner: '玛拉·辛哈医生', text: '反击。猎物 - 拥有玛拉·辛哈医生的调查员。本敌人横置时，在你治愈伤害后：对其造成等量伤害。被击败时翻面。' },
    '08577': { key: 'oa_e_08549_08577', name: '失踪父亲之记忆', fight: 3, evade: 4, health: 4, damage: 1, horror: 1, retaliate: true, prey: '高田弘子', custom: 'fmMemory', afterDefeat: true, victory: 1, partner: '高田弘子', text: '反击。猎物 - 拥有高田弘子的调查员。本敌人横置时，在你获得资源后：对其造成1点伤害。被击败时翻面。' },
    '08578': { key: 'oa_e_08549_08578', name: '饱经战乱的国家之记忆', fight: 5, evade: 3, health: 3, damage: 2, horror: 1, retaliate: true, prey: '詹姆斯·“曲奇”·弗雷德里克斯', custom: 'fmMemory', afterDefeat: true, victory: 1, partner: '詹姆斯·“曲奇”·弗雷德里克斯', text: '反击。猎物 - 拥有曲奇的调查员。本敌人攻击你后：对其造成1点伤害。被击败时翻面。' },
    '08579': { key: 'oa_e_08549_08579', name: '悔恨航程之记忆', fight: 2, evade: 5, health: 5, damage: 1, horror: 1, retaliate: true, prey: '威廉·戴尔教授', custom: 'fmMemory', afterDefeat: true, victory: 1, partner: '威廉·戴尔教授', text: '反击。猎物 - 拥有威廉·戴尔教授的调查员。本敌人横置时，在你抽牌后：对其造成等量伤害。被击败时翻面。' },
    '08580': { key: 'oa_e_08549_08580', name: '无法述说的恶魔之记忆', fight: 4, evade: 4, health: 3, damage: 1, horror: 2, alert: true, retaliate: true, prey: '丹佛斯', parley: true, custom: 'fmMemory', afterDefeat: true, victory: 1, partner: '丹佛斯', text: '警戒。反击。猎物 - 拥有丹佛斯的调查员。将忒咳哩-哩牌库顶3张混洗入牌库：谈判，对其造成3点伤害。被击败时翻面。' },
    '08581': { key: 'oa_e_08549_08581', name: '可怕发现之记忆', fight: 3, evade: 3, health: 4, damage: 1, horror: 1, alert: true, prey: '艾弗里·克莱普尔', parley: true, custom: 'fmMemory', afterDefeat: true, victory: 1, partner: '艾弗里·克莱普尔', text: '警戒。猎物 - 拥有艾弗里·克莱普尔的调查员。在混乱袋加入1个冰霜标记：谈判，对其造成4点伤害。被击败时翻面。' },
    '08582': { key: 'oa_e_08549_08582', name: '翻译异星文字之记忆', fight: 3, evade: 5, health: 4, damage: 1, horror: 1, alert: true, prey: '罗尔德·埃尔斯沃思', custom: 'fmMemory', afterDefeat: true, victory: 1, partner: '罗尔德·埃尔斯沃思', text: '警戒。猎物 - 拥有罗尔德·埃尔斯沃思的调查员。本敌人横置后，如其所在地点有附属：对其造成4点伤害。被击败时翻面。' },
    '08583': { key: 'oa_e_08549_08583', name: '单恋之记忆', fight: 4, evade: 3, health: 3, damage: 1, horror: 1, alert: true, prey: '艾米·肯斯勒博士', custom: 'fmMemory', afterDefeat: true, victory: 1, partner: '艾米·肯斯勒博士', text: '警戒。猎物 - 拥有艾米·肯斯勒博士的调查员。在你发现本敌人所在地点的线索后：对其造成等量伤害。被击败时翻面。' },
    '08584': { key: 'oa_e_08549_08584', name: '恐怖阴影', fight: 3, evade: 3, health: 3, damage: 1, horror: 1, aloof: true, hunter: true, custom: 'fmShadow', text: '冷漠。猎手。恐怖阴影位于破除幻景的地点时失去冷漠。你发现或控制其所在地点线索后：在其上放置等量毁灭。' }
  };
  Object.keys(ENEMY).forEach(function (id) { E.ENEMIES[ENEMY[id].key] = Object.assign({ cardId: id }, ENEMY[id]); });

  var ENCOUNTERS = Object.keys(ENEMY).map(function (id) {
    return { id: ENEMY[id].key, cardId: id, key: ENEMY[id].key, name: ENEMY[id].name };
  }).concat([
    { id: 'oa_t_08549_08585', cardId: '08585', key: 'oa_t_08549_08585', name: '易散之雾', effect: 'fmMist', attach: true, custom: 'fmMist', text: '显现：附属到尚未破除幻景的最近地点，在其上放置2个线索。翻面额外费用2线索或各受2伤害。' },
    { id: 'oa_t_08549_08586', cardId: '08586', key: 'oa_t_08549_08586', name: '回首往事', effect: 'fmAnamnesis', peril: true, custom: 'fmAnamnesis', text: '险境。显现：受到2点伤害，或在当前密谋上放置1个毁灭。' }
  ]);

  sc.fidelity = 'manual';
  sc.how = '官方卡面手工化：19 个幻景地点按卡面“幻景 X”逐层翻开；每次翻面共同花费 X/人线索并选择一段记忆；九张记忆精英被击败后翻面为 Resolute 队员并进入胜利区，调查员可选择推进当前幕离场。';
  sc.cluesPerInvestigator = true;
  sc.start = P('08556');
  sc.startLabel = '在记忆囚笼醒来';
  sc.startStage = 1;
  sc.winOnFinalAct = false;
  sc.boss = null;
  sc.canResign = false;
  sc.winText = '你推开记忆尽头的门，幻景在身后碎成无数片反光。';
  sc.loseText = '虚灵纠缠吞没了最后一点自我，你被困在不断膨胀的记忆里。';
  sc.encounters = ENCOUNTERS;
  sc.enemies = {};
  Object.keys(ENEMY).forEach(function (id) { sc.enemies[ENEMY[id].key] = E.ENEMIES[ENEMY[id].key]; });
  sc.act = [
    { stage: 1, cardId: '08553', label: '第一幕 · 旧事阴影', clues: 0, autoAdvance: false, text: '目标：直面内心的恶魔，坚定你的决心。击败一张“记忆”精英，或翻开一位已阵亡队员的最终记忆后，可选择推进本幕离场。' },
    { stage: 2, cardId: '08554', label: '第二幕 · 旧事阴影', clues: 0, autoAdvance: false, text: '目标：直面内心的恶魔，坚定你的决心。' },
    { stage: 3, cardId: '08555', label: '第三幕 · 旧事阴影', clues: 0, autoAdvance: false, text: '目标：直面内心的恶魔，坚定你的决心。' }
  ];
  sc.agenda = [
    { stage: 1, cardId: '08550', label: '第一议程 · 虚灵纠缠', doom: 15, text: '[快速]受到1点恐惧：移动到记忆囚笼。' },
    { stage: 2, cardId: '08551', label: '第二议程 · 虚灵纠缠', doom: 13, text: '[快速]受到1点恐惧：移动到记忆囚笼。' },
    { stage: 3, cardId: '08552', label: '第三议程 · 虚灵纠缠', doom: 11, text: '[快速]受到1点恐惧：移动到记忆囚笼。' }
  ];

  Object.keys(LOCS).forEach(function (id) {
    var def = LOCS[id], key = P(id), l = sc.locations[key];
    if (!l) return;
    l.cardId = id; l.name = def.name; l.clues = def.clues; l.shroud = def.shroud;
    l.mirage = def.mirage; l.mirageLinks = def.next.map(P);
    l.memoryEnemy = def.enemy || null; l.partner = def.partner || null;
    l.inPlay = false; l.revealed = false; l.links = [];
    l.attachment = (id === '08561' || id === '08572');
    if (id === '08556') l.clues0 = 3;
  });
  sc.locations[P('08556')].inPlay = true;
  sc.locations[P('08556')].revealed = true;

  function linkAvailable(st, id) {
    var l = loc(st, id);
    if (l && l.inPlay) return false;
    return !(st.victoryDisplay || []).some(function (x) { return x && x.cardId === id; });
  }
  function mirageReduction(st, id) {
    var l = loc(st, id);
    if (!l) return 0;
    var n = 0;
    (l.mirageLinks || []).forEach(function (x) {
      var target = loc(st, x);
      if ((target && target.inPlay) || (st.victoryDisplay || []).some(function (v) { return v && v.cardId === x; })) n++;
    });
    return n;
  }
  function spawnLocation(st, cardId, origin) {
    var l = loc(st, P(cardId));
    if (!l || l.inPlay) return false;
    var players = Math.max(1, living(st).length);
    l.inPlay = true; l.revealed = true;
    var total = Math.max(0, (Number(l.clues) || 0) * players - (Number(l.mirage) || 0) * players * mirageReduction(st, P(cardId)));
    l.clues = total; l.clues0 = total;
    l.links = [];
    if (origin && origin !== l.id) { l.links.push(origin); var o = loc(st, origin); if (o && o.links.indexOf(l.id) < 0) o.links.push(l.id); }
    var prison = P('08556');
    if (l.id !== prison && l.links.indexOf(prison) < 0) l.links.push(prison);
    var p = loc(st, prison); if (p && p.id !== l.id && p.links.indexOf(l.id) < 0) p.links.push(l.id);
    log(st, '一段记忆展开：' + l.name + '进入幻景。');
    return true;
  }

  function partnerDead(st, partner) {
    if (st.flags.fmPartnerDead && st.flags.fmPartnerDead[partner]) return true;
    var ps = st.flags.icePartners || [];
    return ps.some(function (x) { return x && (x.name === partner || partner.indexOf(x.name) >= 0) && (x.status === 'dead' || x.crossed); });
  }
  function flipOptions(st, l) {
    var out = [];
    (l.mirageLinks || []).forEach(function (x) {
      if (linkAvailable(st, x)) out.push({ key: 'loc:' + x, label: loc(st, x).name, detail: '放入下一段记忆地点' });
    });
    if (l.memoryEnemy) {
      var eid = l.memoryEnemy;
      if (partnerDead(st, l.partner)) {
        if (!(st.victoryDisplay || []).some(function (x) { return x && x.cardId === l.cardId; })) {
          out.push({ key: 'victory', label: '直面已失去的' + l.partner, detail: '将本地点加入胜利区，所有调查员与敌人移回记忆囚笼' });
        }
      } else if (!st.flags.fmSpawned[l.cardId] && !(st.enemies || []).some(function (e) { return e.cardId === eid && e.health > 0; })) {
        out.push({ key: 'enemy', label: '生成' + ENEMY[eid].name, detail: '在其上生成记忆精英' });
      }
    }
    return out;
  }

  function promptAdvance(st, why) {
    st.pendingChoice = {
      id: 'fmAdvance', inv: st.inv && st.inv.id, invName: st.inv && st.inv.name,
      q: (why || '记忆已平息') + '。现在推进当前幕并离开幻景，还是继续探索？',
      options: [
        { key: 'advance', label: '推进当前幕并离开', detail: '结算结局1，返回现实' },
        { key: 'stay', label: '继续探索', detail: '留在幻景中寻找更多记忆' }
      ],
      data: {}
    };
  }

  function resolveOption(st, l, choice, paid) {
    if (choice === 'enemy') {
      var e = H.spawnEnemy ? H.spawnEnemy(st, ENEMY[l.memoryEnemy].key, l.id) : null;
      if (e) {
        e.custom = 'fmMemory'; e.cardId = l.memoryEnemy; e.partner = l.partner;
        st.flags.fmSpawned[l.cardId] = true;
        log(st, ENEMY[l.memoryEnemy].name + '在' + l.name + '中成形。');
      }
      return { ok: true, text: '记忆精英出现' };
    }
    if (choice === 'victory') {
      addVictory(st, l.cardId, l.name, 2);
      l.inPlay = false;
      living(st).forEach(function (p) { p.location = P('08556'); });
      (st.enemies || []).forEach(function (e) { if (e.location === l.id && e.health > 0) e.location = P('08556'); });
      st.flags.fmMist = null;
      log(st, l.name + '的记忆被收入胜利区，众人回到记忆囚笼。');
      promptAdvance(st, l.partner + '的记忆已经安息');
      return { ok: true, text: '记忆收入胜利区' };
    }
    if (choice && choice.indexOf('loc:') === 0) {
      var target = loc(st, choice.slice(4));
      spawnLocation(st, target && target.cardId, l.id);
      return { ok: true, text: '深入下一段记忆' };
    }
    return { ok: false, text: '没有可深入的记忆' };
  }

  function flipMirage(st, l, inv) {
    var opts = flipOptions(st, l);
    if (!opts.length) return { ok: false, text: '这里已经没有可深入的记忆' };
    var players = Math.max(1, living(st).length);
    var need = (Number(l.mirage) || 1) * players + (st.flags.fmMist === l.id ? 2 : 0);
    var paid = payAt(st, l.id, need);
    if (!paid) return { ok: false, text: '线索不足 ' + need };
    if (l.cardId === '08559') {
      Object.keys(paid).forEach(function (pid) {
        var p = byId(st, pid); if (!p) return;
        var n = 3 * paid[pid];
        for (var i = 0; i < n && p.deck && p.deck.length; i++) {
          var c = p.deck.shift();
          if (c && /忒咳哩|Tekeli/i.test(String(c.name || c))) p.hand.push(c);
          else p.discard.push(c);
        }
        log(st, p.name + '因大学礼堂翻面弃掉 ' + n + ' 张牌库顶卡牌。');
      });
    }
    if (opts.length > 1) {
      st.pendingChoice = {
        id: 'fmLink', inv: inv && inv.id, invName: inv && inv.name,
        q: l.name + '的背面：选择要深入的一段记忆。',
        options: opts, data: { loc: l.id, paid: paid }
      };
      return { ok: true, text: '选择记忆' };
    }
    return resolveOption(st, l, opts[0].key, paid);
  }

  sc.hooks = sc.hooks || {};
  sc.hooks.setup = function (st) {
    var play = Number(st.flags.fmPlay) || 1;
    st.flags.fmPlay = play;
    st.flags.fmSpawned = {};
    st.flags.fmResolute = st.flags.fmResolute || [];
    st.flags.fmPartnerDead = st.flags.fmPartnerDead || {};
    st.flags.fmPartnerAt = st.flags.fmPartnerAt || {};
    st.flags.fmMist = null;
    st.start = P('08556');
    st.act.cardId = ['08553', '08554', '08555'][Math.min(2, play - 1)];
    st.act.label = '第' + ['一', '二', '三'][Math.min(2, play - 1)] + '幕 · 旧事阴影';
    st.agenda.cardId = ['08550', '08551', '08552'][Math.min(2, play - 1)];
    st.agenda.max = [15, 13, 11][Math.min(2, play - 1)];
    st.agenda.label = '第' + ['一', '二', '三'][Math.min(2, play - 1)] + '议程 · 虚灵纠缠';
    var players = Math.max(1, living(st).length);
    Object.keys(sc.locations).forEach(function (id) {
      var l = st.locations[id], base = LOCS[l.cardId];
      l.inPlay = false; l.revealed = false; l.links = []; l.clues = 0; l.clues0 = 0;
      if (base) { l.clues = base.clues * players; l.clues0 = l.clues; l.mirageLinks = base.next.map(P); }
    });
    var prison = st.locations[P('08556')];
    prison.inPlay = true; prison.revealed = true;
    prison.clues = 3 * players; prison.clues0 = prison.clues;
    if (st.chaos && st.chaos.indexOf('frost') < 0) st.chaos.push('frost');
    living(st).forEach(function (p) { p.location = P('08556'); });
    log(st, '你在记忆囚笼中醒来。第' + play + '次幻景：议程 ' + st.agenda.max + ' 毁灭。');
  };

  sc.hooks.choiceResolved = function (st, payload) {
    var pend = st.pendingChoice;
    var id = (payload && payload.id) || (pend && pend.id);
    var choice = (payload && payload.choice) || (pend && pend.choice);
    if (id === 'fmLink') {
      var l = loc(st, (pend && pend.data && pend.data.loc) || (payload && payload.data && payload.data.loc));
      var paid = (pend && pend.data && pend.data.paid) || (payload && payload.data && payload.data.paid);
      st.pendingChoice = null;
      if (l && choice) resolveOption(st, l, choice, paid);
      return;
    }
    if (id === 'fmAdvance') {
      st.pendingChoice = null;
      if (choice === 'advance') {
        if (H.endGame) H.endGame(st, 'win', sc.winText);
      } else {
        log(st, '你决定继续在幻景中探索。');
      }
    }
  };

  sc.hooks.enterLocation = function (st, ctx) {
    var target = ctx && (ctx.to && (ctx.to.id || ctx.to) || ctx.location);
    var id = typeof target === 'string' ? target : (target && target.id);
    if (!id) return;
    var l = loc(st, id); if (!l) return;
    if (id === P('08567')) {
      if ((Number(st.inv.actions) || 0) >= 1) {
        st.inv.actions -= 1;
        log(st, '阿拉斯加荒野：额外花费 1 个行动踏入记忆。');
      } else {
        st.flags.fmTekeli = (Number(st.flags.fmTekeli) || 0) + 1;
        log(st, '阿拉斯加荒野：将忒咳哩-哩牌库顶 1 张混洗入牌库。');
      }
    }
    if (id === P('08570') && !st.flags.fmWardVisited) {
      st.flags.fmWardVisited = true;
      var maxHealth = Number(st.inv.maxHealth) || 7;
      var left = maxHealth - (Number(st.inv.damage) || 0);
      if (left > 6) {
        var dmg = left - 6;
        if (H.takeDamage) H.takeDamage(st, st.inv, dmg, { direct: true });
        log(st, '医务室：伤势被强行稳定到剩余 6 点生命。');
      } else if (H.takeDamage) {
        H.takeDamage(st, st.inv, 1, { direct: true });
        log(st, '医务室：旧日的病痛造成 1 点伤害。');
      }
    }
  };

  sc.hooks.enemyDefeated = function (st, payload) {
    var e = payload && payload.enemy;
    if (!e || e.custom !== 'fmMemory' || st.phase === 'ended') return;
    var info = ENEMY[e.cardId] || {};
    var partner = info.partner || e.partner || e.name;
    if (st.flags.fmResolute.indexOf(partner) < 0) st.flags.fmResolute.push(partner);
    if (st.flags.icePartners) {
      st.flags.icePartners.forEach(function (x) {
        if (x && (x.name === partner || partner.indexOf(x.name) >= 0)) x.status = 'resolute';
      });
    }
    if (st.storyAssets) st.storyAssets.push({ id: 'fm_resolute_' + e.cardId, name: '坚决的' + partner, cardId: e.cardId, type: 'story' });
    addVictory(st, e.cardId, '坚决的' + partner, 1);
    st.flags.fmSpawned[e.cardId] = true;
    log(st, '记忆翻面：' + partner + ' confronts their demons，成为坚决的队员并进入胜利区。');
    promptAdvance(st, partner + '已经直面内心的恶魔');
  };

  sc.shroudModifier = function (st, inv, l, shroud) {
    var base = Number(shroud) || 0;
    if (l.id === P('08556')) return Math.max(base, Number(st.agenda.stage) || 1);
    if (l.id === P('08561') && st.flags.fmMist === l.id) return base + 3;
    var partnerMap = { '08566': '高田弘子', '08567': '伊里亚·阿什瓦克', '08568': '丹佛斯', '08569': '威廉·戴尔教授', '08570': '玛拉·辛哈医生', '08571': '艾米·肯斯勒博士', '08572': '罗尔德·埃尔斯沃思', '08573': '詹姆斯·“曲奇”·弗雷德里克斯', '08574': '艾弗里·克莱普尔' };
    var partner = partnerMap[l.cardId];
    if (partner && st.flags.fmPartnerAt[partner] === l.id) base -= 2;
    if (l.id === P('08558') && !(inv && inv.fmDeckPaid)) base += 2;
    if (l.id === P('08560') && st.flags.fmHedge && st.flags.fmHedge.inv === (inv && inv.id) && st.flags.fmHedge.round === st.round) base += 1;
    return base;
  };

  sc.investigateBonus = function (st, inv, l) {
    if (l.id === P('08557') && inv.fmBaseBoost) return 1;
    return 0;
  };

  sc.investigateExtraCost = function (st, inv, l) {
    if (l.id === P('08566') && (Number(inv.resources) || 0) >= 1) {
      inv.resources -= 1;
      log(st, '飞机场：调查额外花费 1 资源。');
    }
    return null;
  };

  sc.hooks.investigate = function (st, ctx) {
    if (!ctx || !ctx.location) return;
    var l = ctx.location, inv = ctx.inv || st.inv;
    if (inv && inv.fmDeckPaid) { inv.fmDeckPaid = false; }
    if (inv && inv.fmBaseBoost) { inv.fmBaseBoost = false; }
    if (!ctx.success) return;
    if (l.id === P('08557') && inv && inv.fmHedge === false) { /* noop */ }
    if (l.id === P('08560') && inv) {
      st.flags.fmHedge = { inv: inv.id, round: st.round };
      l.noLeave = true;
      log(st, '树篱迷宫：本回合隐藏值 +1，且你本回合不能离开。');
    }
    if (l.id === P('08562') || l.id === P('08565')) {
      if (st.flags.fmFrostThisTest) {
        if (l.id === P('08562') && H.takeHorror) H.takeHorror(st, inv, 1, { direct: true });
        if (l.id === P('08565') && H.takeDamage) H.takeDamage(st, inv, 1, { direct: true });
      }
      if ((Number(l.clues) || 0) > 0 && H.gainClues) {
        l.clues -= 1; H.gainClues(st, inv, 1, l);
        log(st, l.name + '：本次调查额外发现 1 个线索。');
      }
    }
    if (l.id === P('08571') && H.takeHorror) {
      H.takeHorror(st, inv, 1, { direct: true });
      log(st, '肯斯勒博士的办公室：成功调查后受到 1 点恐惧。');
    }
  };

  sc.hooks.turnStart = function (st, ctx) {
    if (st.flags.fmHedge && ctx && ctx.inv && st.flags.fmHedge.inv === ctx.inv.id) {
      var hl = loc(st, P('08560')); if (hl) hl.noLeave = false;
      st.flags.fmHedge = null;
    }
  };

  sc.hooks.testResolved = function (st, ctx) {
    if (!ctx) return;
    st.flags.fmFrostThisTest = ctx.token === 'frost';
    if (ctx.success) return;
    var inv = ctx.inv || st.inv;
    if (ctx.token === 'cultist' && inv && H.locationOf) {
      var l = H.locationOf(st, inv); if (l) { l.clues = (Number(l.clues) || 0) + 1; log(st, '邪教徒：将 1 个线索放到你所在地点。'); }
    }
    if (ctx.token === 'tablet' && inv) {
      if (H.takeHorror) H.takeHorror(st, inv, 1, { direct: true });
      inv.location = P('08556');
      log(st, '石板：你被送回记忆囚笼。');
    }
    if (ctx.token === 'elder_thing') {
      var target = (st.enemies || []).filter(function (e) { return e.custom === 'fmMemory' && e.health > 0; })[0];
      if (target) { target.doom = (Number(target.doom) || 0) + 1; log(st, '旧日支配者：在' + target.name + '上放置 1 个毁灭。'); }
    }
  };

  sc.tokenRules = {
    skull: function (st) { return -storyCount(st); },
    cultist: -2,
    tablet: -3,
    elder_thing: -4,
    frost: -2
  };
  sc.tokenModifier = function () { return 0; };

  sc.locationAbilitiesFor = function (st, l, inv) {
    var out = [];
    if (!l || !inv) return out;
    var opts = flipOptions(st, l);
    if (opts.length) {
      var need = (Number(l.mirage) || 1) * Math.max(1, living(st).length) + (st.flags.fmMist === l.id ? 2 : 0);
      out.push({
        label: '行动：深入幻景·' + l.name + '（共同 ' + need + ' 线索）', cost: 1,
        can: function () { return cluesAt(st, l.id) < need ? '线索不足 ' + need : null; },
        use: function (state, who) { return flipMirage(state, l, who); }
      });
    }
    if (l.id !== P('08556')) {
      var key = (Number(st.round) || 0) + ':' + inv.id;
      out.push({
        label: '快速：受到 1 点恐惧，移动到记忆囚笼', cost: 0,
        can: function () { return st.flags.fmWarp === key ? '本回合已经使用' : null; },
        use: function (state, who) {
          if (H.takeHorror) H.takeHorror(state, who, 1, { direct: true });
          who.location = P('08556'); state.flags.fmWarp = key;
          log(state, '你沿着记忆的裂缝退回记忆囚笼。');
          return { ok: true, text: '回到记忆囚笼' };
        }
      });
    }
    if (l.id === P('08557')) {
      out.push({
        label: '反应：受到 1 点恐惧，本次调查 +1（大本营）', cost: 0,
        can: function (stt) { return cluesAt(stt, l.id) > 0 ? null : '这里没有线索'; },
        use: function (state, who) {
          if (H.takeHorror) H.takeHorror(state, who, 1, { direct: true });
          who.fmBaseBoost = true;
          return { ok: true, text: '决心支撑着你' };
        }
      });
    }
    if (l.id === P('08558')) {
      out.push({
        label: '额外花费 1 行动：本次调查忽略甲板的 +2 隐藏', cost: 1,
        can: function (stt) { return cluesAt(stt, l.id) > 0 ? null : '这里没有线索'; },
        use: function (state, who) { who.fmDeckPaid = true; return { ok: true, text: '你稳住脚步' }; }
      });
    }
    if (l.id === P('08574')) {
      out.push({
        label: '快速：加入 1 个冰霜标记，发现黑色岩石 2 个线索（每场一次）', cost: 0,
        can: function (stt) { return stt.flags.fmBlackRockUsed ? '已经使用' : ((Number(l.clues) || 0) > 0 ? null : '这里没有线索'); },
        use: function (state, who) {
          if (state.flags.fmBlackRockUsed) return { ok: false, text: '已经使用' };
          state.flags.fmBlackRockUsed = true;
          if (state.chaos && state.chaos.indexOf('frost') < 0) state.chaos.push('frost');
          var n = Math.min(2, Number(l.clues) || 0);
          l.clues -= n;
          if (H.gainClues) H.gainClues(state, who, n, l);
          log(state, '黑色岩石：加入 1 个冰霜标记，额外发现 ' + n + ' 个线索。');
          return { ok: true, text: '发现了埋藏的记录' };
        }
      });
    }
    return out;
  };
  sc.locationAbilityFor = sc.locationAbilitiesFor;

  E.registerEncounterEffect('fmMist', function (st, card, rng, inv) {
    var best = null, bd = 999;
    Object.keys(st.locations).forEach(function (id) {
      var l = st.locations[id];
      if (!l || !l.inPlay || id === P('08556')) return;
      var d = Math.abs((Number(l.x) || 0) - (Number(inv.location && st.locations[inv.location] && st.locations[inv.location].x) || 0));
      if (d < bd) { bd = d; best = l; }
    });
    if (!best) best = st.locations[P('08556')];
    best.clues = (Number(best.clues) || 0) + 2;
    st.flags.fmMist = best.id;
    log(st, '易散之雾笼罩' + best.name + '，其上放置 2 个线索；翻面需额外 2 线索或各受 2 点伤害。');
  });
  E.registerEncounterEffect('fmAnamnesis', function (st, card, rng, inv) {
    st.pendingChoice = {
      id: 'fmAnamnesis', inv: inv && inv.id, q: '回首往事：受到 2 点伤害，或在当前密谋上放置 1 个毁灭。',
      options: [
        { key: 'damage', label: '受到 2 点伤害', detail: '承受伤害' },
        { key: 'doom', label: '放置 1 个毁灭', detail: '可能推进议程' }
      ], data: {}
    };
  });
  var prevChoice = sc.hooks.choiceResolved;
  sc.hooks.choiceResolved = function (st, payload) {
    var pend = st.pendingChoice;
    var id = (payload && payload.id) || (pend && pend.id);
    var choice = (payload && payload.choice) || (pend && pend.choice);
    if (id === 'fmAnamnesis') {
      st.pendingChoice = null;
      if (choice === 'doom') {
        if (H.addDoom) H.addDoom(st, 1);
        log(st, '回首往事：1 个毁灭被放到当前密谋上。');
      } else if (H.takeDamage) {
        H.takeDamage(st, st.inv, 2, { direct: true });
        log(st, '回首往事：你受到 2 点伤害。');
      }
      return;
    }
    prevChoice(st, payload);
  };
})();
