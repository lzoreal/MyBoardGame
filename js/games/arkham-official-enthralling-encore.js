/* Enthralling Encore / 迷魂返场（90094）手工化
 * 官方：挑战剧本，使用《谢幕》的沃德剧院四地点；平行洛拉·海耶斯。
 * 卡文来源：90094–90097 官方卡面与 Rules Insert。
 */
(function () {
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;

  var START = '03049';
  var LOBBY = '03050';
  var BALCONY = '03051';
  var BACKSTAGE = '03052';
  var SOLOIST = 'encoreSoloist';

  var CLASSES = ['guardian', 'seeker', 'rogue', 'mystic', 'survivor'];
  var CLASS_CN = {
    guardian: '守护者', seeker: '探求者', rogue: '流浪者',
    mystic: '秘术师', survivor: '生存者'
  };
  /* 官方建议的 15 张道具（每职业 3 张 0 级非盟友资产）。 */
  var PROPS = [
    '01017', '01019', '01020',
    '01031', '01034', '01035',
    '01045', '01046', '01049',
    '01059', '01061', '01062',
    '01074', '01075', '01077'
  ];

  function log(state, text) { E.helpers.log(state, text); }
  function living(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
  }
  function shuffle(list, rng) {
    var r = rng || Math.random;
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }
  function card(id) { return (E.CARDS && E.CARDS[id]) || {}; }
  function soloist(state) {
    return (state.enemies || []).find(function (e) { return e.key === SOLOIST && e.health > 0; });
  }
  function isBlank(state, e) {
    return !!(e && e.textBlankRound === state.round);
  }
  function factionOf(id) {
    var c = card(id);
    return c && c.faction ? String(c.faction) : '';
  }
  function classCards(inv, klass) {
    return (inv.hand || []).filter(function (id) { return factionOf(id) === klass; });
  }
  function hasAllClasses(inv) {
    return CLASSES.every(function (k) { return classCards(inv, k).length > 0; });
  }
  function ownedClassCount(inv) {
    var seen = {};
    (inv.assetInstances || []).forEach(function (a) {
      var c = card(a.cardId || a.id);
      if (c.faction && c.faction !== 'neutral') seen[c.faction] = true;
    });
    (inv.assets || []).forEach(function (id) {
      var c = card(id);
      if (c.faction && c.faction !== 'neutral') seen[c.faction] = true;
    });
    return Object.keys(seen).length;
  }
  function addVictorySoloist(state, e) {
    state.victoryDisplay = state.victoryDisplay || [];
    if (!state.victoryDisplay.some(function (x) { return String(x.id) === '90097'; })) {
      state.victoryDisplay.push({
        id: '90097', name: e.name || '险恶独奏者', victory: Number(e.victory) || 2,
        elite: true, source: 'enemy'
      });
    }
  }

  /* ---------------- 独奏者文本空白 / 自动躲避 / 难以捉摸 ---------------- */

  function applyBlank(state, e) {
    if (!e) return;
    if (!e.encoreSavedText) {
      e.encoreSavedText = {
        text: e.text, alert: !!e.alert, aloof: !!e.aloof,
        elusive: !!e.elusive, hunter: !!e.hunter
      };
    }
    e.textBlankRound = state.round;
    e.alert = false;
    e.aloof = false;
    e.elusive = false;
    e.hunter = false;
    e.text = '（文本框空白，仅保留[[特性]]）';
  }
  function restoreBlank(state) {
    (state.enemies || []).forEach(function (e) {
      if (!e.encoreSavedText || e.textBlankRound !== state.round) return;
      var saved = e.encoreSavedText;
      e.text = saved.text;
      e.alert = saved.alert;
      e.aloof = saved.aloof;
      e.elusive = saved.elusive;
      e.hunter = saved.hunter;
      delete e.textBlankRound;
      delete e.encoreSavedText;
    });
  }
  function autoEvade(state, e) {
    if (!e) return;
    e.exhausted = true;
    e.engaged = false;
    e.engagedWith = [];
    (state.players || []).forEach(function (p) {
      p.engagedWith = (p.engagedWith || []).filter(function (id) { return String(id) !== String(e.id); });
    });
  }
  function elusiveMove(state, e) {
    if (!e || e.health <= 0 || e.exhausted || !e.elusive || isBlank(state, e)) return;
    var from = e.location;
    var links = ((state.locations[from] || {}).links || []).filter(function (id) { return state.locations[id]; });
    var empty = links.filter(function (id) { return !living(state).some(function (p) { return p.location === id; }); });
    var dest = empty.length ? empty[0] : links[0];
    e.engaged = false;
    e.engagedWith = [];
    (state.players || []).forEach(function (p) {
      p.engagedWith = (p.engagedWith || []).filter(function (id) { return String(id) !== String(e.id); });
    });
    if (dest) {
      e.location = dest;
      log(state, '难以捉摸：' + e.name + ' 从' + (state.locations[from] || {}).name + '移动到' + (state.locations[dest] || {}).name + '并横置。');
    } else {
      log(state, '难以捉摸：' + e.name + ' 没有可移动的连接地点，横置。');
    }
    e.exhausted = true;
  }

  /* ---------------- 道具牌堆 ---------------- */

  function revealProps(state) {
    if (!state.encoreProps || !state.encoreProps.length) { log(state, '道具牌堆已经空了。'); return []; }
    var n = Math.min(3, state.encoreProps.length);
    var top = state.encoreProps.splice(0, n);
    state.encoreRevealed = top;
    log(state, '揭示道具牌堆顶 ' + n + ' 张：' + top.map(function (id) { return card(id).name || id; }).join('、'));
    return top;
  }
  function askWhoDraws(state) {
    var list = living(state);
    if (!list.length) return;
    if (list.length === 1) {
      askWhichProp(state, list[0], state.encoreRevealed || []);
      return;
    }
    state.pendingChoice = {
      id: 'encoreDrawWho', inv: null, invName: '道具牌堆',
      title: '揭示道具牌堆', text: '选择一位调查员，由他从揭示的卡牌中抽取 1 张。',
      options: list.map(function (p) { return { key: String(p.id), label: p.name }; }),
      data: { revealed: (state.encoreRevealed || []).slice() }
    };
  }
  function askWhichProp(state, inv, revealed) {
    if (!revealed || !revealed.length) return;
    state.pendingChoice = {
      id: 'encoreDrawCard', inv: String(inv.id), invName: inv.name,
      title: '选择一张道具', text: '从揭示的 ' + revealed.length + ' 张卡牌中选择 1 张加入手牌。',
      options: revealed.map(function (id) {
        return { key: id, label: (card(id).name || id) + '（' + (CLASS_CN[card(id).faction] || card(id).faction || '中立') + '）' };
      }),
      data: { revealed: revealed.slice() }
    };
  }
  function finishPropDraw(state, inv, chosen) {
    var revealed = state.encoreRevealed || [];
    if (revealed.indexOf(chosen) < 0) return;
    inv.hand = inv.hand || [];
    inv.hand.push(chosen);
    log(state, inv.name + ' 从道具牌堆抽取「' + (card(chosen).name || chosen) + '」。');
    var rest = revealed.filter(function (id) { return id !== chosen; });
    shuffle(rest, state.rng || Math.random);
    state.encoreProps = (state.encoreProps || []).concat(rest);
    state.encoreRevealed = null;
  }

  /* ---------------- 议程 1a 的快速谈判 ---------------- */

  function askParleyClass(state) {
    var info = state.encoreParley;
    if (!info || state.pendingChoice) return;
    var inv = (state.players || []).find(function (p) { return String(p.id) === String(info.invId); });
    if (!inv) { state.encoreParley = null; return; }
    var left = CLASSES.filter(function (k) { return info.chosen.indexOf(k) < 0; });
    if (!left.length) { finishParley(state); return; }
    var klass = left[0];
    var ids = classCards(inv, klass);
    if (!ids.length) { finishParley(state); return; }
    state.pendingChoice = {
      id: 'encoreParleyClass', inv: String(inv.id), invName: inv.name,
      title: '与险恶独奏者谈判', text: '弃掉 1 张' + CLASS_CN[klass] + '卡牌（第 ' + (info.chosen.length + 1) + ' / 5 张）。',
      options: ids.map(function (id) { return { key: id, label: card(id).name || id }; }),
      data: { klass: klass }
    };
  }
  function startParley(state, inv) {
    state.encoreParley = {
      invId: String(inv.id), chosen: []
    };
    askParleyClass(state);
    return { ok: true, text: '与独奏者谈判：弃掉五个职业各 1 张手牌。' };
  }
  function finishParley(state) {
    var info = state.encoreParley;
    var inv = info && (state.players || []).find(function (p) { return String(p.id) === String(info.invId); });
    state.encoreParley = null;
    var e = soloist(state);
    if (!e) return;
    autoEvade(state, e);
    applyBlank(state, e);
    log(state, (inv ? inv.name : '调查员') + ' 与独奏者谈判成功：自动躲避独奏者，文本框在本轮结束前视为空白。');
  }

  /* ---------------- 议程 1b 背面 ---------------- */

  function eligibleAssets(inv) {
    return (inv.assetInstances || []).filter(function (a) {
      if (!a || a.story || a.permanent) return false;
      var c = card(a.cardId || a.id);
      if (c.type === 'weakness' || /弱点/.test(String(c.subtype || c.type || ''))) return false;
      return c.type === 'asset' || a.type === 'asset';
    });
  }
  function askCultistDebt(state) {
    if (state.pendingChoice || state.testFlow) return false;
    var queue = state.encoreCultistQueue || [];
    if (!queue.length) return false;
    var invId = queue[0];
    var inv = (state.players || []).find(function (p) { return String(p.id) === String(invId); });
    if (!inv || inv.defeated || inv.resigned) {
      queue.shift();
      return askCultistDebt(state);
    }
    if ((Number(inv.clues) || 0) <= 0) {
      queue.shift();
      E.helpers.takeDamage(state, inv, 1);
      log(state, '邪教徒标记：' + inv.name + ' 失败且无线索，受到 1 点伤害。');
      return askCultistDebt(state);
    }
    state.pendingChoice = {
      id: 'encoreCultist', inv: String(inv.id), invName: inv.name,
      title: '邪教徒标记', text: '检定失败：花费 1 个线索，或受到 1 点伤害。',
      options: [
        { key: 'clue', label: '花费 1 个线索' },
        { key: 'damage', label: '受到 1 点伤害' }
      ],
      data: { inv: String(inv.id) }
    };
    return true;
  }
  function processAfterTest(state) {
    if (state.pendingChoice || state.testFlow || state.pendingResolution) return;
    if (askCultistDebt(state)) return;
    var pending = state.encorePendingSetAside || [];
    if (pending.length) {
      var invId = pending.shift();
      var inv = (state.players || []).find(function (p) { return String(p.id) === String(invId); });
      if (inv && !inv.defeated && !inv.resigned) { askSetAside(state, inv); return; }
    }
    if (state.encoreAgenda) nextAgendaTest(state);
  }
  function nextAgendaTest(state) {
    var ag = state.encoreAgenda;
    if (!ag || state.pendingChoice || state.testFlow || state.pendingResolution) return;
    if (ag.index >= ag.queue.length) { finishAgendaBack(state); return; }
    var inv = (state.players || []).find(function (p) { return String(p.id) === String(ag.queue[ag.index]); });
    ag.index += 1;
    if (!inv || inv.defeated || inv.resigned) { nextAgendaTest(state); return; }
    E.helpers.runTestThen(state, 'will', 3, state.rng || Math.random, { inv: inv }, function (ok) {
      if (ok) {
        ag.successes += 1;
        log(state, inv.name + ' 抵抗住了迪尔杰的旋律。');
      } else {
        ag.failures += 1;
        ag.failed.push(String(inv.id));
        log(state, inv.name + ' 意志检定失败：受到 1 点恐惧。');
        E.helpers.takeHorror(state, inv, 1);
        if (state.phase === 'ended') return;
        if (!inv.defeated && !inv.resigned) {
          state.encorePendingSetAside = state.encorePendingSetAside || [];
          if (state.encorePendingSetAside.indexOf(String(inv.id)) < 0) {
            state.encorePendingSetAside.push(String(inv.id));
          }
        }
      }
      /* 检定完成后的后续统一由 testFlowFinished 钩子处理，
         保证邪教徒标记的选择、失败后的资产搁置与下一名调查员按顺序结算。 */
    });
  }
  function askSetAside(state, inv) {
    var list = eligibleAssets(inv);
    if (!list.length) {
      log(state, inv.name + ' 没有可搁置的非永久、非弱点资产。');
      processAfterTest(state);
      return;
    }
    state.encoreSetAsideAssets = state.encoreSetAsideAssets || {};
    state.encoreSetAsideAssets[String(inv.id)] = list;
    state.pendingChoice = {
      id: 'encoreSetAside', inv: String(inv.id), invName: inv.name,
      title: '搁置资产', text: '选择 1 张你控制的非永久、非弱点资产，搁置并洗入道具牌堆。',
      options: list.map(function (a, i) {
        return { key: String(i), label: (a.name || card(a.cardId || a.id).name || '资产') };
      }),
      data: { inv: String(inv.id) }
    };
  }
  function takeSetAside(state, inv, index) {
    var list = (state.encoreSetAsideAssets || {})[String(inv.id)] || [];
    var a = list[index];
    if (!a) return false;
    var cardId = a.cardId || a.id;
    inv.assetInstances = (inv.assetInstances || []).filter(function (x) { return x !== a; });
    inv.assets = (inv.assets || []).filter(function (id) { return String(id) !== String(cardId); });
    state.encoreProps.push(cardId);
    log(state, inv.name + ' 将「' + (a.name || card(cardId).name || cardId) + '」搁置，洗入道具牌堆。');
    delete state.encoreSetAsideAssets[String(inv.id)];
    return true;
  }
  function fillClues(state) {
    Object.keys(state.locations || {}).forEach(function (id) {
      var l = state.locations[id];
      if (!l || !l.revealed || l.inPlay === false) return;
      var max = Number(l.clues0 != null ? l.clues0 : (l.clueValue != null ? l.clueValue : l.clues)) || 0;
      if (max > (Number(l.clues) || 0)) {
        l.clues = max;
        log(state, l.name + ' 补充线索至 ' + max + '。');
      }
    });
  }
  function finishAgendaBack(state) {
    if (state.pendingResolution) { state.encoreAgenda = null; return; }
    var ag = state.encoreAgenda || { queue: [], failures: 0, failed: [] };
    var tested = ag.queue.length;
    var e = soloist(state);
    if (e && tested > 0 && ag.failures >= tested) {
      e.health = Math.min(Number(e.maxHealth) || Number(e.health) || 0, (Number(e.health) || 0) + tested);
      log(state, '所有调查员都失败：从独奏者身上移除 ' + tested + ' 点伤害。');
    }
    fillClues(state);
    state.encounter = state.encounter || { deck: [], discard: [] };
    state.encounter.deck = shuffle((state.encounter.deck || []).concat(state.encounter.discard || []), state.rng || Math.random);
    state.encounter.discard = [];
    state.agenda.stage = 1;
    state.agenda.doom = 0;
    state.agenda.max = 4;
    state.agenda.cardId = '90095';
    state.agenda.label = '议程1a · 沃德剧院闹鬼';
    state.encoreAgenda = null;
    log(state, '议程 1b 结算完毕，重置为议程 1a。');
  }
  function beginAgendaBack(state) {
    if (state.encoreAgenda || state.pendingResolution) return;
    state.encoreMeasures = (Number(state.encoreMeasures) || 0) + 1;
    log(state, '在剧本参考卡上放置 1 个资源作为“小节”（当前 ' + state.encoreMeasures + '）。');
    if (state.encoreMeasures >= 5) {
      (state.players || []).forEach(function (p) {
        p.defeated = true;
        p.defeatReason = '小节达到 5';
        p.trauma = p.trauma || { physical: 0, mental: 0 };
        p.trauma.mental = (Number(p.trauma.mental) || 0) + 1;
      });
      state.pendingResolution = {
        id: 'encore-measures', title: '小节已满',
        text: '小节达到 5 个：每位调查员被击败并受到 1 点精神创伤。',
        choices: ['R2']
      };
      log(state, '小节达到 5：全体调查员被击败并受到 1 点精神创伤。');
      return;
    }
    var list = living(state);
    if (!list.length) {
      s.onAllDefeated(state);
      return;
    }
    state.encoreAgenda = {
      queue: list.map(function (p) { return String(p.id); }),
      index: 0, successes: 0, failures: 0, failed: []
    };
    log(state, '每位调查员检定意志(3)。');
    nextAgendaTest(state);
  }

  /* ---------------- 剧本 ---------------- */

  var s = {
    id: 'oa_90094', scenarioId: '90094',
    chapter: 'Enthralling Encore', campaign: 'Parallel · 官方剧本',
    name: '迷魂返场', subtitle: 'Enthralling Encore',
    order: 900080, xp: 2, fidelity: 'manual',
    start: START, startLabel: '在沃德剧院醒来',
    intro: '独奏者站在舞台上，瘦长的手臂以机械般的精确演奏小提琴。他们的脸藏在阴影中，但他们的歌声在整座剧院里跟随着你。',
    how: '手工化：沃德剧院四地点全部视为[[私密]]；道具牌堆 15 张；每轮议程 1b 会增加小节；独奏者从后台登场。击败独奏者进入 R1，小节达到 5 或全员被击败进入 R2。',
    locations: {
      '03049': {
        id: '03049', cardId: '03049', name: '剧院', clues: 0, shroud: 2,
        text: '用一团乱麻来形容剧院简直太保守了。之前擦得锃亮的墙壁和座椅现在严重开裂，沾满了泥土。幕布破碎烂烂，舞台上拖着陈旧的血污。',
        traits: '私密', x: 50, y: 50, revealed: true, links: [LOBBY, BALCONY, BACKSTAGE]
      },
      '03050': {
        id: '03050', cardId: '03050', name: '前厅', clues: 1, shroud: 4,
        text: '<b>强制</b> - 在前厅揭示时：将放在一边的前厅走廊门口地点中的随机2张放置入场。 [行动][行动]：抽取3张卡牌。',
        traits: '私密', x: 84, y: 50, revealed: true, links: ['03049', BALCONY]
      },
      '03051': {
        id: '03051', cardId: '03051', name: '楼座', clues: 1, shroud: 2,
        text: '<b>强制</b> - 你执行移动行动从楼座移动到剧院后：受到2点伤害。',
        traits: '私密', x: 76, y: 76, revealed: true, links: ['03049', LOBBY]
      },
      '03052': {
        id: '03052', cardId: '03052', name: '后台', clues: 1, shroud: 3,
        text: '<b>强制</b> - 在后台揭示时：将放在一边的后台走廊门口地点中的随机2张放置入场。你位于后台时，在计算你的手牌上限的时候，你手牌中每张隐私诡计改为视为3张卡牌而不是1张。',
        traits: '私密', x: 52, y: 84, revealed: true, links: ['03049']
      }
    },
    encounters: [
      { key: 'encoreWhispers', name: '低语', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } } },
      { key: 'encoreHands', name: '阴影中的手', test: { stat: 'agi', difficulty: 3, fail: { damage: 1 } } }
    ],
    enemies: {
      encoreSoloist: {
        card: '90097', cardId: '90097', name: '险恶独奏者',
        subname: '卡爾克薩的吟游诗人',
        fight: 4, evade: 5, health: 6, healthPerInvestigator: true,
        damage: 2, horror: 2, victory: 2,
        alert: true, aloof: true, hunter: true,
        elite: true, unique: true, monster: true,
        traits: '怪物. 精英. 独特',
        text: '警戒。冷漠。难以捉摸。猎手。\n在你于险恶独奏者所在地点打出非中立卡牌时，你必须额外受到 1 点恐惧。\n强制 - 在敌人阶段结束时，如果险恶独奏者处于重整状态：其所在地点及每个连接地点的每名调查员受到 1 点直接恐惧。'
      }
    },
    act: [{
      id: '90096', cardId: '90096', name: '摆脱过去', label: '第1幕 · 摆脱过去',
      clues: 0, resolution: 'R1', resolutionTitle: 'R1 · 最后一曲',
      text: '[快速] 位于同一[[私密]]地点的调查员作为一个群体花费1[per_investigator]个线索：<b>谈判</b>。揭示道具牌堆顶的3张卡牌，并选择一位调查员抽取其中1张。将剩余卡牌混洗后放到道具牌堆底部。\n<b>目标</b> - 当险恶独奏者在胜利区时，推进。',
      advanceText: '<b>（→R1）</b>',
      flavor: '独奏者站在舞台上，瘦长的手臂以机械般的精确演奏小提琴。他们的脸藏在阴影中，但他们的歌声在整座剧院里跟随着你。',
      autoAdvance: {
        custom: function (state) {
          var e = soloist(state);
          if (e && e.health > 0) return false;
          return (state.victoryDisplay || []).some(function (x) { return String(x.id) === '90097'; });
        }
      },
      action: {
        label: '快速（组队）：谈判 · 揭示道具牌堆顶3张',
        cost: 0,
        can: function (state, inv) {
          if (state.act.stage !== 1) return '第一幕已经结束';
          if (state.encoreRevealed && state.encoreRevealed.length) return '正在结算上一次揭示';
          var loc = state.locations[inv.location] || {};
          if (String(loc.traits || '').indexOf('私密') < 0) return '必须在私密地点';
          var group = living(state).filter(function (p) { return p.location === inv.location; });
          if (!group.length) return '这里没有调查员';
          var total = group.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
          if (total < group.length) return '需要 ' + group.length + ' 个线索（每名调查员1个）';
          return '';
        },
        use: function (state, inv) {
          var group = living(state).filter(function (p) { return p.location === inv.location; });
          var need = group.length;
          group.forEach(function (p) {
            var take = Math.min(need, Number(p.clues) || 0);
            p.clues -= take;
            need -= take;
          });
          log(state, '调查员们作为群体花费 ' + group.length + ' 个线索。');
          var top = revealProps(state);
          if (!top.length) return { ok: true, text: '道具牌堆是空的。' };
          askWhoDraws(state);
          return { ok: true, text: '揭示道具牌堆顶3张。' };
        }
      }
    }],
    agenda: [
      {
        id: '90095', cardId: '90095', name: '沃德剧院闹鬼', label: '议程1a · 沃德剧院闹鬼',
        doom: 4,
        text: '[快速] 位于险恶独奏者所在地点时，从你的手牌中弃掉每个职业各1张卡牌（[守护者]、[探求者]、[流浪者]、[秘术师]和[生存者]）：<b>谈判</b>。自动躲避险恶独奏者。直到本轮结束，将险恶独奏者的文本框视为空白（[[特性]]除外）。',
        backText: '在剧本参考卡上放置1个资源，作为小节。然后，如果有5个或更多小节，每位调查员都被击败并受到1点精神创伤。否则，每位调查员必须检定[意志](3)。每位失败的调查员受到1点恐惧，并搁置其控制的一个非永久、非弱点资产。然后，将因此效果搁置的每个资产混洗入道具牌堆。如果所有调查员都失败，从险恶独奏者身上移除1[每调查员]点伤害。在每个已揭示地点放置线索，最多至其线索值。将遭遇弃牌堆混洗入遭遇牌库。议程重置为议程1a。'
      },
      {
        id: '90095b', name: '迪尔杰的挽歌', label: '议程1b · 迪尔杰的挽歌',
        doom: 4, text: '', backText: ''
      }
    ],
    resolutions: {
      R1: {
        label: 'R1 · 最后一曲', result: 'win',
        text: '独奏者在你面前崩解为一团黑色烟雾与余烬。剧院重新安静下来，你们终于可以把沃德剧院抛在身后。',
        flags: { encoreR1: true }
      },
      R2: {
        label: 'R2 · 无法承受', result: 'lose',
        text: '旋律淹没了你的意识。你倒下，再醒来时已在剧院外；那首歌仍在脑中回响。',
        flags: { encoreR2: true }
      }
    },
    winText: '独奏者被击败，沃德剧院的旋律终于停止。',
    loseText: '你没能撑过独奏者的演出。',
    chaosBag: ['+1', '0', '0', '-1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto', 'elder_sign'],
    tokenRules: {
      skull: function (state) { return -(Number(state.encoreMeasures) || 0); },
      cultist: function () { return -2; },
      tablet: function (state) {
        var inv = state.inv;
        if (!inv) return -3;
        return ownedClassCount(inv) >= 3 ? -5 : -3;
      },
      elder_thing: function () { return -2; },
      elder_sign: function () { return 1; }
    }
  };

  s.actProgress = function (state, inv) {
    if (!inv) inv = state.players[0];
    var group = living(state).filter(function (p) { return p.location === inv.location; });
    var clues = group.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    return {
      text: '本地点线索 ' + clues + ' / ' + Math.max(1, group.length)
        + ' · 小节 ' + (Number(state.encoreMeasures) || 0)
        + ' · 道具 ' + ((state.encoreProps || []).length),
      value: clues, max: Math.max(1, group.length)
    };
  };
  s.statusFor = function (state) {
    var lines = [];
    lines.push('道具牌堆 ' + ((state.encoreProps || []).length) + ' 张');
    lines.push('小节 ' + (Number(state.encoreMeasures) || 0) + ' / 5');
    if ((state.enemies || []).some(function (e) { return e.key === SOLOIST && isBlank(state, e); })) {
      lines.push('独奏者文本框空白（本轮）');
    }
    return lines;
  };

  /* ---------------- 地点能力 ---------------- */

  s.locationAbilitiesFor = function (state, loc, inv) {
    var list = [];
    if (loc.id === LOBBY) {
      list.push({
        label: '行动×2：抽取3张卡牌', cost: 2,
        use: function (st, who) {
          E.helpers.drawCards(st, who, 3);
          return { ok: true, text: '前厅：抽取3张卡牌。' };
        }
      });
    }
    var e = soloist(state);
    if (e && e.location === loc.id) {
      list.push({
        label: '快速：与独奏者谈判（弃5职业各1张）', cost: 0,
        can: function (st, who) {
          if (!who) return '没有调查员';
          if (!hasAllClasses(who)) return '手牌不足：需要守护者/探求者/流浪者/秘术师/生存者各1张';
          if (st.encoreParley) return '谈判正在进行';
          return '';
        },
        use: function (st, who) {
          return startParley(st, who);
        }
      });
    }
    return list;
  };

  /* ---------------- 钩子 ---------------- */

  s.hooks = s.hooks || {};
  s.hooks.setup = function (state, payload) {
    var rng = (payload && payload.rng) || state.rng || Math.random;
    state.flags = state.flags || {};
    state.encoreMeasures = 0;
    state.encoreProps = shuffle(PROPS.slice(), rng);
    state.encoreRevealed = null;
    state.encoreAgenda = null;
    state.encoreParley = null;
    state.encoreBlankRound = null;
    state.encoreSetAsideAssets = {};
    state.encoreCultistQueue = [];
    state.encorePendingSetAside = [];
    state.start = START;
    state.players.forEach(function (p) { p.location = START; });
    Object.keys(state.locations || {}).forEach(function (id) {
      var l = state.locations[id];
      if (!l) return;
      l.inPlay = true;
      l.revealed = true;
      l.clues = Number(l.clues0 != null ? l.clues0 : (l.clueValue != null ? l.clueValue : l.clues)) || 0;
    });
    state.agenda.cardId = '90095';
    state.agenda.label = '议程1a · 沃德剧院闹鬼';
    state.agenda.max = 4;
    state.agenda.doom = 0;
    var e = E.helpers.spawnEnemy(state, SOLOIST, BACKSTAGE);
    if (e) {
      e.elusive = true;
      e.subname = '卡爾克薩的吟游诗人';
      e.unique = true;
      e.elite = true;
      e.monster = true;
      e.health = (Number(e.health) || 6);
      e.maxHealth = e.health;
    }
    log(state, '沃德剧院四地点入场；险恶独奏者在后台登场。');
  };

  s.hooks.leaveLocation = function (state, payload) {
    if (!payload || !payload.inv) return;
    var from = payload.from && payload.from.id ? payload.from.id : payload.from;
    var to = payload.to && payload.to.id ? payload.to.id : payload.to;
    if (from === BALCONY && to === START) {
      E.helpers.takeDamage(state, payload.inv, 2);
      log(state, '楼座：跳回剧院，受到 2 点伤害。');
    }
  };

  s.hooks.enemyAttacked = function (state, payload) {
    if (!payload || !payload.enemy || payload.enemy.key !== SOLOIST) return;
    if (state.phase === 'ended') return;
    elusiveMove(state, payload.enemy);
  };
  s.hooks.enemyAttackedByInvestigator = function (state, payload) {
    if (!payload || !payload.enemy || payload.enemy.key !== SOLOIST) return;
    if (state.phase === 'ended') return;
    elusiveMove(state, payload.enemy);
  };

  s.hooks.enemyPhaseEnd = function (state) {
    var e = soloist(state);
    if (!e || e.exhausted || isBlank(state, e)) return;
    var ids = [e.location].concat(((state.locations[e.location] || {}).links || []));
    ids.filter(function (id, i) { return id && ids.indexOf(id) === i; }).forEach(function (id) {
      living(state).filter(function (p) { return p.location === id; }).forEach(function (p) {
        if (state.phase === 'ended') return;
        E.helpers.takeHorror(state, p, 1, { direct: true });
        log(state, '独奏者的强迫旋律：' + p.name + ' 受到 1 点直接恐惧。');
      });
    });
  };

  s.hooks.enemyDefeated = function (state, payload) {
    var e = payload && payload.enemy;
    if (!e || e.key !== SOLOIST) return;
    addVictorySoloist(state, e);
    log(state, '险恶独奏者进入胜利区。');
    if (state.act && state.act.stage === 1) E.helpers.checkAct(state);
  };

  s.hooks.agendaAdvanced = function (state, payload) {
    if (!payload || payload.stage !== 2 || payload.terminal || payload.loop) return;
    beginAgendaBack(state);
  };

  s.hooks.roundEnd = function (state) {
    restoreBlank(state);
  };

  s.hooks.choiceResolved = function (state, payload) {
    if (!payload) return;
    if (payload.id === 'encoreDrawWho') {
      var inv = (state.players || []).find(function (p) { return String(p.id) === String(payload.choice); });
      if (!inv) return;
      askWhichProp(state, inv, (payload.data && payload.data.revealed) || state.encoreRevealed || []);
      return;
    }
    if (payload.id === 'encoreDrawCard') {
      var owner = (state.players || []).find(function (p) { return String(p.id) === String(payload.inv); });
      if (!owner) return;
      finishPropDraw(state, owner, payload.choice);
      return;
    }
    if (payload.id === 'encoreParleyClass') {
      var par = state.encoreParley;
      if (!par) return;
      var who = (state.players || []).find(function (p) { return String(p.id) === String(par.invId); });
      if (!who) { state.encoreParley = null; return; }
      var ix = (who.hand || []).indexOf(payload.choice);
      if (ix >= 0) {
        who.hand.splice(ix, 1);
        who.discard = who.discard || [];
        who.discard.push(payload.choice);
      }
      var klass = (payload.data && payload.data.klass) || '';
      if (klass && par.chosen.indexOf(klass) < 0) par.chosen.push(klass);
      log(state, who.name + ' 为谈判弃掉一张' + (CLASS_CN[klass] || klass) + '卡牌。');
      askParleyClass(state);
      return;
    }
    if (payload.id === 'encoreSetAside') {
      var owner2 = (state.players || []).find(function (p) { return String(p.id) === String(payload.inv); });
      if (!owner2) return;
      takeSetAside(state, owner2, Number(payload.choice) || 0);
      processAfterTest(state);
      return;
    }
    if (payload.id === 'encoreCultist') {
      var taxed = (state.players || []).find(function (p) { return String(p.id) === String(payload.inv); });
      if (taxed) {
        if (payload.choice === 'clue') {
          taxed.clues = Math.max(0, (Number(taxed.clues) || 0) - 1);
          log(state, '邪教徒标记：' + taxed.name + ' 花费 1 个线索。');
        } else {
          E.helpers.takeDamage(state, taxed, 1);
          log(state, '邪教徒标记：' + taxed.name + ' 受到 1 点伤害。');
        }
      }
      (state.encoreCultistQueue || []).shift();
      processAfterTest(state);
    }
  };

  s.hooks.testFlowFinished = function (state) {
    processAfterTest(state);
  };

  s.additionalPlayCost = function (state, inv, c, at) {
    var e = soloist(state);
    if (!e || e.location !== inv.location || isBlank(state, e)) return null;
    if (!c || c.type === 'weakness') return null;
    if (!c.faction || c.faction === 'neutral') return null;
    return { horror: 1, text: '险恶独奏者：在它所在地点打出非中立卡牌，额外受到 1 点恐惧。' };
  };

  s.revealAnotherToken = function (state, token, inv) {
    var e = soloist(state);
    return token === 'elder_thing' && !!e && e.location === inv.location && !isBlank(state, e);
  };

  s.testResolved = function (state, payload) {
    if (!payload || payload.success) return;
    var inv = payload.inv;
    if (!inv || inv.defeated) return;
    var n = (payload.token === 'cultist' ? 1 : 0) + (payload.token2 === 'cultist' ? 1 : 0);
    for (var i = 0; i < n; i++) {
      state.encoreCultistQueue = state.encoreCultistQueue || [];
      state.encoreCultistQueue.push(String(inv.id));
    }
  };

  s.onAllDefeated = function (state) {
    if (state.pendingResolution) return;
    state.pendingResolution = {
      id: 'encore-all-defeated', title: '全员倒下',
      text: '所有调查员都被击败：跳到结局 2。', choices: ['R2']
    };
  };

  if (E.registerContent) E.registerContent({
    enemies: s.enemies,
    scenarios: { oa_90094: s }
  });
})();
