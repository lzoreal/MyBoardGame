/* 70001《疯狂迷宫》Epic Multiplayer（三组史诗多人）容器。
   官方规则书 p.6-7：三组各自独立游玩，轮末必须三组都到达后才结算“轮末”能力；
   三组都准备好前，任何一组不能推进幕/议程；跨组只允许故事卡与卡面明确允许的效果。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var H = E.helpers || {};
  var sc = E.SCENARIOS.oa_70001;
  if (!sc || !sc.hooks) return;
  var P = 'oa_70001_';
  var G = ['A', 'B', 'C'];

  var STORY = {
    '70033': { name: '秘术符文', act: 1, type: 'location' },
    '70034': { name: '裂隙', act: 1, type: 'act' },
    '70035': { name: '通风井', act: 1, type: 'location' },
    '70036': { name: '两难抉择', act: 2, type: 'act' },
    '70037': { name: '门扉', act: 2, type: 'location' },
    '70038': { name: '加密符文', act: 2, type: 'location' }
  };
  var STORY_DECK = { 1: ['70033', '70034', '70035'], 2: ['70036', '70037', '70038'] };
  var EPIC_DIAGRAM = { A: '70042', B: '70044', C: '70046' };
  var GATE_LOC = { A: '70030', B: '70028', C: '70029' };

  function lead(st) { return st.players && (st.players.find(function (p) { return p.lead; }) || st.players[0]); }
  function living(st) { return (st.players || []).filter(function (p) { return !p.defeated && !p.killed; }); }
  function epicOf(st) { return st && st.epic; }
  function groupOf(st) { return st && st.flags && st.flags.lolGroup; }
  function gs(ep, g) { return ep && ep.groups && ep.groups[g]; }
  function all(groups, fn) { return G.every(function (g) { return fn(gs(groups, g), g); }); }
  function findStory(st, cardId) {
    return (st.storyAssets || []).find(function (a) { return a.epicStory && a.cardId === cardId; });
  }
  function storyAnchor(st) {
    if (st.locations[P + '70016']) return P + '70016';
    var known = Object.keys(st.locations || {}).find(function (id) {
      return /7001[6-9]|7002[1-4]/.test(String(st.locations[id].cardId || ''));
    });
    return known || st.start;
  }
  function storyName(id) { return (STORY[id] && STORY[id].name) || ''; }

  function riftTradeOptions(st, who) {
    var ep = epicOf(st);
    var entries = (ep.story.riftEntries || []).filter(function (e) { return e.invId !== who.id; });
    var opts = [];
    entries.forEach(function (e) {
      var target = gs(ep, e.group);
      var tinv = target && (target.players || []).find(function (p) { return p.id === e.invId; });
      if (!tinv) return;
      var tag = e.group + ' 组 ' + tinv.name;
      if ((Number(who.clues) || 0) > 0) opts.push({ key: 'clue:' + e.group + ':' + tinv.id, label: '给 ' + tag + ' 1 线索' });
      if ((Number(who.resources) || 0) > 0) opts.push({ key: 'resource:' + e.group + ':' + tinv.id, label: '给 ' + tag + ' 1 资源' });
      (who.hand || []).forEach(function (cid, idx) {
        var c = E.CARDS[cid] || {};
        opts.push({ key: 'hand:' + e.group + ':' + tinv.id + ':' + idx,
          label: '给 ' + tag + ' 手牌「' + (c.name || cid) + '」' });
      });
      (st.storyAssets || []).filter(function (a) { return a.controller === who.id && a.cardId !== '70034'; }).forEach(function (a) {
        opts.push({ key: 'story:' + e.group + ':' + tinv.id + ':' + a.key,
          label: '给 ' + tag + ' 剧情资产「' + (a.name || (E.CARDS[a.cardId] && E.CARDS[a.cardId].name) || a.cardId) + '」' });
      });
    });
    opts.push({ key: 'return', label: '交易完成，返回本组' });
    return opts;
  }

  function isItemAsset(id) {
    var c = E.CARDS && E.CARDS[id];
    if (!c) return false;
    return /Item|道具/i.test(String(c.traits || c.real_traits || '')) || /Item|道具/i.test(String(c.real_traits || ''));
  }

  function ventStoreOptions(sa, inv) {
    var opts = [];
    var clues = Number(inv.clues) || 0;
    var resources = Number(inv.resources) || 0;
    for (var i = 1; i <= clues; i++) opts.push({ key: 'clue:' + i, label: '存放 ' + i + ' 线索（共 ' + clues + '）' });
    for (var r = 1; r <= resources; r++) opts.push({ key: 'resource:' + r, label: '存放 ' + r + ' 资源（共 ' + resources + '）' });
    (inv.assets || []).filter(isItemAsset).forEach(function (id) {
      var c = E.CARDS[id] || {};
      opts.push({ key: 'item:' + id, label: '放入 Item 资产「' + (c.name || id) + '」' });
    });
    if (!(sa.notes || []).length) opts.push({ key: 'note', label: '放入一张书面笔记' });
    opts.push({ key: 'done', label: '完成存放' });
    return opts;
  }

  function placeKey(st, atLocation) {
    if (!st || !st.flags) return false;
    if ((st.storyAssets || []).some(function (a) { return a.cardId === '70040'; })) return false;
    var loc = atLocation || storyAnchor(st);
    st.flags.lolKey = { location: loc, controlled: false, controller: null, setAside: false };
    st.storyAssets = st.storyAssets || [];
    st.storyAssets.push({ key: 'epicKey:' + groupOf(st), cardId: '70040', name: '神秘之钥',
      controller: null, location: loc, story: true });
    if (H.log) H.log(st, '神秘之钥进入 ' + ((st.locations[loc] || {}).name || '扭曲地点') + '。');
    return true;
  }

  function makeStory(st, id) {
    var def = STORY[id] || {};
    var l = lead(st);
    var sa = {
      key: 'epicStory:' + groupOf(st) + ':' + id,
      cardId: id, name: def.name, controller: l ? l.id : null,
      story: true, epicStory: true, epicGroup: groupOf(st),
      side: 'front', damage: 0, horror: 0, resources: 0, clues: 0,
      attachAct: def.type === 'act'
    };
    if (def.type === 'location') sa.location = storyAnchor(st);
    else sa.location = null;
    return sa;
  }

  function addStoryToGroup(st, id) {
    var sa = makeStory(st, id);
    st.storyAssets = st.storyAssets || [];
    st.storyAssets.push(sa);
    return sa;
  }

  function applyRevelation(st, id, sa) {
    if ((id === '70034' || id === '70035') && st.act.stage === 1 && groupOf(st) !== 'A') {
      placeKey(st, storyAnchor(st));
    }
  }

  function drawSameStory(ep, id) {
    if (!STORY[id] || (ep.story.copies[id] && Object.keys(ep.story.copies[id]).length)) return;
    ep.story.copies[id] = {};
    G.forEach(function (g) {
      var st = gs(ep, g);
      if (!st) return;
      var sa = addStoryToGroup(st, id);
      ep.story.copies[id][g] = sa;
      applyRevelation(st, id, sa);
      if (H.log) H.log(st, '故事卡“' + STORY[id].name + '”进入本组。');
    });
    ep.story.last = id;
    if (H.log) {
      var a = gs(ep, 'A');
      if (a) H.log(a, 'A 组主调查员抽取并公布故事卡“' + STORY[id].name + '”；B、C 组各抽取同一张。');
    }
  }

  function triggerRoundStory(st) {
    var ep = epicOf(st);
    if (!ep || ep.releasing) return;
    var a = gs(ep, 'A');
    if (!a || a.phase === 'ended') return;
    var stage = Number(a.agenda && a.agenda.stage) || 1;
    if (stage === 1 && !ep.story.act1Done && (Number(a.agenda.doom) || 0) >= 1) {
      ep.story.act1Done = true;
      var deck = STORY_DECK[1];
      var pick = deck[Math.floor((ep.rng || a.rng || Math.random)() * deck.length)] || deck[0];
      drawSameStory(ep, pick);
      return;
    }
    if (stage === 2 && !ep.story.act2Done && (Number(a.agenda.doom) || 0) >= 1) {
      ep.story.act2Done = true;
      var deck2 = STORY_DECK[2];
      var pick2 = deck2[Math.floor((ep.rng || a.rng || Math.random)() * deck2.length)] || deck2[0];
      drawSameStory(ep, pick2);
    }
  }

  function allDoomAtLeast(ep, n) {
    return all(ep, function (st) {
      if (!st || st.phase === 'ended') return true;
      return (Number(st.agenda && st.agenda.doom) || 0) >= n;
    });
  }

  function riftEntryFor(ep, g) {
    return (ep.story.riftEntries || []).find(function (e) { return e.group === g; });
  }

  function addRiftEntry(ep, g, inv) {
    if (!ep.story.riftEntries) ep.story.riftEntries = [];
    if (!inv) return null;
    if (ep.story.riftEntries.some(function (e) { return e.invId === inv.id; })) return null;
    var entry = { group: g, invId: inv.id, invName: inv.name };
    ep.story.riftEntries.push(entry);
    ep.story.riftOpen = true;
    var sa = ep.story.copies['70034'] && ep.story.copies['70034'][g];
    if (sa) sa.side = 'back';
    return entry;
  }

  function openRiftIfReady(ep) {
    if (ep.story.riftDone) return;
    if (!allDoomAtLeast(ep, 3)) return;
    G.forEach(function (g) {
      var st = gs(ep, g);
      if (!st || st.phase === 'ended') return;
      var copy = st.storyAssets && st.storyAssets.find(function (a) { return a.cardId === '70034'; });
      if (!copy) return;
      living(st).forEach(function (inv) { addRiftEntry(ep, g, inv); });
    });
    if (ep.story.riftEntries && ep.story.riftEntries.length) {
      var a = gs(ep, 'A');
      if (H.log) H.log(a, '三组议程都有至少 3 个毁灭：各组主调查员进入裂隙，可以自由交换线索、资源、手牌与剧情资产。');
    }
  }

  function transferVents(ep) {
    var sends = [];
    G.forEach(function (g) {
      var st = gs(ep, g);
      var sa = findStory(st, '70035');
      if (sa && ((Number(sa.clues) || 0) > 0 || (Number(sa.resources) || 0) > 0 || (sa.items || []).length || (sa.notes || []).length)) {
        sends.push({ g: g, sa: sa });
      }
    });
    if (!sends.length) return;
    sends.forEach(function (rec) {
      var next = G[(G.indexOf(rec.g) + 1) % G.length];
      var target = gs(ep, next);
      var ta = findStory(target, '70035');
      var cards = { clues: Number(rec.sa.clues) || 0, resources: Number(rec.sa.resources) || 0,
        items: (rec.sa.items || []).slice(), notes: (rec.sa.notes || []).slice() };
      if (ta) {
        ta.clues = (Number(ta.clues) || 0) + cards.clues;
        ta.resources = (Number(ta.resources) || 0) + cards.resources;
        ta.items = (ta.items || []).concat(cards.items);
        if (cards.notes.length) ta.notes = (ta.notes || []).concat(cards.notes);
        rec.sa.clues = 0; rec.sa.resources = 0; rec.sa.items = []; rec.sa.notes = [];
        rec.sa.side = 'front';
        if (H.log) H.log(gs(ep, rec.g), '通风井把 ' + (cards.clues || 0) + ' 线索、' + (cards.resources || 0) + ' 资源、' + cards.items.length + ' 件 Item 资产' + (cards.notes.length ? '与 ' + cards.notes.length + ' 张笔记' : '') + '送往 ' + next + ' 组。');
      }
    });
  }

  function grantDiagram(st, forcedId, forcedInv) {
    var id = forcedId || EPIC_DIAGRAM[groupOf(st)];
    var l = forcedInv || lead(st);
    if (!id || !l) return;
    st.storyAssets = st.storyAssets || [];
    if (!st.storyAssets.some(function (a) { return a.cardId === id; })) {
      st.storyAssets.push({ key: 'epicDiagram:' + id + ':' + l.id, cardId: id,
        name: (E.CARDS[id] && E.CARDS[id].name) || '图表', controller: l.id, story: true, epicDiagram: true });
    }
    if (H.log) H.log(st, l.name + '取得了“' + ((E.CARDS[id] && E.CARDS[id].name) || id) + '”。');
  }

  function grantGlyphDiagram(st, sa) {
    if (!sa || sa.side === 'back') return;
    if ((Number(sa.damage) || 0) < Math.max(1, living(st).length) || (Number(sa.horror) || 0) < 1) return;
    sa.side = 'back';
    if (H.log) H.log(st, '加密符文翻面：由本组一名调查员取得图表。');
  }

  function flipArcane(st, sa, inv) {
    sa.side = 'back';
    var g = groupOf(st);
    if (g === 'A') {
      placeKey(st, P + '70016');
    } else if (g === 'B') {
      sa.bTrade = true;
      if (H.log) H.log(st, '秘术符文揭示：本组调查员可以互相交易线索，并在雨之室/悲伤之室之间移动任意数量线索。');
    } else if (g === 'C') {
      var a = gs(st.epic, 'A');
      st.flags.lolSecretCard = a && a.flags.lolSecretCard || st.flags.lolSecretCard;
      st.flags.lolSecretFlavor = a && a.flags.lolSecretFlavor || st.flags.lolSecretFlavor;
      if (H.log) H.log(st, '秘术符文揭示：A 组秘密之室墙上写的是“' + (st.flags.lolSecretFlavor || '?') + '”。');
    }
    sa.side = 'front';
    if (H.log) H.log(st, '秘术符文翻面并结算。');
  }

  function addDoorLocation(st) {
    var g = groupOf(st);
    var code = GATE_LOC[g];
    if (!code || !sc.epicAddLocation) return null;
    sc.epicAddLocation(st, code);
    var loc = st.locations[P + code];
    if (loc) {
      loc.revealed = true;
      loc.inPlay = true;
      loc.gateLockedDoom = 5;
      if (!loc.gateLinks) loc.gateLinks = (loc.links || []).slice();
      if ((Number(st.agenda && st.agenda.doom) || 0) < 5) loc.links = [];
    }
    return loc;
  }

  function unlockGates(st) {
    if (!st || (Number(st.agenda && st.agenda.doom) || 0) < 5) return;
    Object.keys(st.locations || {}).forEach(function (id) {
      var loc = st.locations[id];
      if (loc && loc.gateLinks && loc.gateLinks.length && !(loc.links || []).length) {
        loc.links = loc.gateLinks.slice();
        if (H.log) H.log(st, loc.name + '与迷宫重新建立连接。');
      }
    });
  }

  function enterGate(st, inv, sa) {
    if (!inv || (Number(inv.clues) || 0) < 1) return { text: '需要 1 个线索。' };
    inv.clues -= 1;
    var loc = addDoorLocation(st);
    (st.enemies || []).forEach(function (e) { e.engaged = false; e.engagedWith = []; });
    if (loc) inv.location = loc.id;
    st.storyAssets = (st.storyAssets || []).filter(function (a) { return a !== sa; });
    if (H.log) H.log(st, inv.name + '穿过门扉，进入 ' + ((loc && loc.name) || '新地点') + '。');
    return { text: '你穿过门扉。' };
  }

  function finishDilemma(st, inv, sa) {
    var doom = Math.max(1, Number(st.agenda && st.agenda.doom) || 1);
    inv.resources = Math.min(Number(inv.resources) || 0, doom);
    sa.side = 'back';
    sa.removed = true;
    G.forEach(function (g) {
      var target = gs(st.epic, g);
      if (target) {
        grantDiagram(target);
        target.storyAssets = (target.storyAssets || []).filter(function (a) { return a.cardId !== '70036'; });
      }
    });
    st.epic.story.dilemmaDone = true;
    if (H.log) H.log(st, inv.name + '选择牺牲；三组各取得对应图表，并移除各自的“两难抉择”。');
  }

  function dilemmaDiscardOptions(st, inv) {
    var opts = [];
    (inv.hand || []).forEach(function (cid, idx) {
      var c = E.CARDS[cid] || {};
      opts.push({ key: 'discard:' + idx, label: '弃掉「' + (c.name || cid) + '」' });
    });
    return opts;
  }

  function sacrificeDilemma(st, inv, sa) {
    var doom = Math.max(1, Number(st.agenda && st.agenda.doom) || 1);
    if ((inv.hand || []).length > doom) {
      st.pendingChoice = { id: 'epicDilemmaDiscard', inv: inv.id, invName: inv.name,
        title: '两难抉择', text: '选择并弃掉手牌，直到只剩 ' + doom + ' 张。',
        options: dilemmaDiscardOptions(st, inv), data: { kind: 'epicDilemmaDiscard', assetKey: sa.key } };
      return { text: '' };
    }
    finishDilemma(st, inv, sa);
    return { text: '你写下了“我选择死亡”。' };
  }

  function checkEpicBosses(st, atRoundEnd, opts) {
    var ep = epicOf(st);
    if (!ep) return;
    if (!atRoundEnd) return;
    var survivors = G.filter(function (g) {
      var x = gs(ep, g);
      return x && x.phase !== 'ended';
    });
    var me = groupOf(st);
    var mine = (st.enemies || []).find(function (e) { return e.cardId === '70048'; });
    if (!mine || (Number(mine.health) || 0) > 0) return;
    if (!(opts && opts.skipOverflow) && !st.flags.lolBossOverflowDone) {
      var targets = survivors.filter(function (g) {
        if (g === me) return false;
        var x = gs(ep, g);
        var b = (x.enemies || []).find(function (e) { return e.cardId === '70048'; });
        return b && (Number(b.health) || 0) > 0;
      });
      var over = Math.max(0, Number(st.flags.lolBossOverflow) || 0);
      if (over > 0 && targets.length) {
        st.pendingChoice = { id: 'epicBossOverflow', inv: st.inv.id, invName: st.inv.name,
          title: '第3幕 · 逃脱', text: '艾克索多隆已无剩余生命；可把 ' + over + ' 点溢出伤害移到另一组的副本。',
          options: targets.map(function (g) { return { key: g, label: '移到 ' + g + ' 组' }; }).concat([{ key: 'skip', label: '不转移' }]),
          data: { kind: 'epicBossOverflow', overflow: over } };
        return;
      }
    }
    var allDead = survivors.every(function (g) {
      var x = gs(ep, g);
      var boss = (x.enemies || []).find(function (e) { return e.cardId === '70048'; });
      return !!boss && (Number(boss.health) || 0) <= 0;
    });
    if (!allDead || !survivors.length) {
      if (H.log) H.log(st, '另一组的艾克索多隆仍有生命；第3幕翻回正面，继续战斗。');
      return;
    }
    var res = survivors.length >= 3 ? 'R4' : survivors.length === 2 ? 'R3' : 'R2';
    survivors.forEach(function (g) {
      var x = gs(ep, g);
      x.pendingResolution = {
        choices: [res], title: res + ' · 逃出迷宫',
        text: (sc.resolutions[res] && sc.resolutions[res].text) || sc.resolutions.R2.text
      };
    });
    if (H.log) H.log(st, '三组各自击败艾克索多隆：共同进入 ' + res + '。');
  }

  sc.resolutions = sc.resolutions || {};
  sc.resolutions.R3 = { title: 'R3 · 两人幸存', text: '主脑倒下，但他的话仍在回响：“我无处不在。”你们砸开仓库铁门，米斯卡托尼克河的冷风扑面而来。逃出来了，但另外那组人是否还活着，你们无从得知。' };
  sc.resolutions.R4 = { title: 'R4 · 三组幸存', text: '主脑倒下，他的身体在时空里扭曲、崩解。你们砸开仓库铁门，三组人在同一片木码头重逢。冷风、河水与鸭群的叫声都真实得不像话——这是你们一起赢来的自由。' };

  function noteAbility(st, inv) {
    var jailor = (st.enemies || []).find(function (e) { return e.cardId === '70051' && !e.aside; });
    if (!jailor || !inv) return null;
    return { label: '行动：与狱卒战斗（意志或战斗）', cost: 1,
      use: function (s, who) {
        s.pendingChoice = { id: 'epicJailorFight', inv: who.id, invName: who.name,
          title: '艾克索多隆的笔记', text: '选择用意志或战斗与狱卒战斗。',
          options: [{ key: 'will', label: '意志 3' }, { key: 'combat', label: '战斗 3' }],
          data: { kind: 'epicJailorFight' } };
        return { text: '' };
      }
    };
  }

  function moveJailor(ep) {
    var rec = ep.story.jailorMove;
    if (!rec) return;
    var toGroup = G[(G.indexOf(rec.from) + 1) % G.length];
    var target = gs(ep, toGroup);
    if (target) {
      var jailor = rec.enemy || { cardId: '70051', name: '狱卒', health: 12, maxHealth: 12 };
      jailor.aside = false; jailor.engaged = false; jailor.location = P + '70025';
      target.enemies = target.enemies || [];
      target.enemies.push(jailor);
      if (H.log) H.log(target, '狱卒从另一组走进本组的迷宫走廊。');
    }
    ep.story.jailorMove = null;
  }

  function epicStoryAbility(st, sa, inv) {
    if (!sa || !inv) return null;
    var groupShared = sa.cardId === '70034' && sa.side === 'back';
    if (sa.controller !== inv.id && !groupShared) return null;
    if (sa.cardId === '70039') return noteAbility(st, inv);
    if (sa.epicDiagram) return diagramAbility(st, sa, inv);
    if (!sa.epicStory) return null;
    var card = sa.cardId;
    if (card === '70033') {
      if (sa.bTrade && groupOf(st) === 'B') {
        var mates = living(st).filter(function (p) { return p.id !== inv.id && (Number(inv.clues) || 0) > 0; });
        if (mates.length) {
          return { label: '快速：把 1 线索交易给本组另一名调查员', cost: 0,
            use: function (s, who) {
              s.pendingChoice = { id: 'epicBTrade', inv: who.id, invName: who.name,
                title: '秘术符文 · 线索交易', text: '选择接收 1 线索的调查员。',
                options: mates.map(function (p) { return { key: p.id, label: p.name + '（' + (Number(p.clues) || 0) + ' 线索）' }; }),
                data: { kind: 'epicBTrade' } };
              return { text: '' };
            }
          };
        }
      }
      if (sa.side === 'back') {
        if (sa.bTrade && groupOf(st) === 'B') {
          var rain = st.locations[P + '70019'];
          var sorrow = st.locations[P + '70021'];
          var rainN = rain ? (Number(rain.clues) || 0) : 0;
          var sorrowN = sorrow ? (Number(sorrow.clues) || 0) : 0;
          if (rainN > 0 || sorrowN > 0) {
            var moveOpts = [];
            for (var ri = 1; ri <= rainN; ri++) moveOpts.push({ key: 'rain:' + ri, label: '雨之室 → 悲伤之室：' + ri + ' 线索' });
            for (var si = 1; si <= sorrowN; si++) moveOpts.push({ key: 'sorrow:' + si, label: '悲伤之室 → 雨之室：' + si + ' 线索' });
            moveOpts.push({ key: 'done', label: '完成移动' });
            return { label: '快速：在雨之室与悲伤之室之间移动任意数量线索', cost: 0,
              use: function (s, who) {
                s.pendingChoice = { id: 'epicBClueMove', inv: who.id, invName: who.name,
                  title: '秘术符文 · B 组', text: '选择要移动的线索数量。', options: moveOpts,
                  data: { kind: 'epicBClueMove' } };
                return { text: '' };
              }
            };
          }
        }
        return null;
      }
      if (!sa.firstResolved) {
        return { label: '行动：检定智力(3)，解读秘术符文', cost: 1,
          use: function (s, who) {
            return H.runTestThen(s, 'int', 3, Math.random, { inv: who }, function (ok) {
              if (!ok) return { text: '符文在你眼前重新排列，无法解读' };
              sa.resources = (Number(sa.resources) || 0) + 1;
              sa.firstResolved = true;
              return { text: '你在秘术符文上放置了 1 个资源' };
            });
          }
        };
      }
      var runeNeed = Math.max(1, living(st).length);
      if ((Number(sa.resources) || 0) >= runeNeed) {
        return { label: '快速：翻面并结算秘术符文（需 ' + runeNeed + ' 资源）', cost: 0,
          use: function (s, who) { flipArcane(s, sa, who); return { text: '秘术符文翻面' }; }
        };
      }
      if (sa.firstResolved && !sa.crossDone) {
        var others = G.filter(function (g) { return g !== groupOf(st); });
        return { label: '行动：检定智力(3)，把 1 资源放到另一组符文', cost: 1,
          use: function (s, who) {
            return H.runTestThen(s, 'int', 3, Math.random, { inv: who }, function (ok) {
              if (!ok) return { text: '无法把资源送到另一组' };
              s.pendingChoice = { id: 'epicRuneTarget', inv: who.id, invName: who.name,
                title: '另一组符文', text: '选择接收 1 个资源的组。',
                options: others.map(function (g) { return { key: g, label: g + ' 组' }; }),
                data: { kind: 'epicRuneTarget' } };
              return { text: '' };
            });
          }
        };
      }
      return null;
    }
    if (card === '70034') {
      if (sa.side === 'front' && !st.epic.story.riftDone && allDoomAtLeast(st.epic, 3)) {
        return { label: '强制：进入裂隙', cost: 0,
          use: function (s, who) {
            addRiftEntry(s.epic, groupOf(s), who);
            sa.side = 'back';
            if (H.log) H.log(s, who.name + '进入裂隙。');
            return { text: '你踏入裂隙。' };
          }
        };
      }
      if (sa.side === 'back') {
        return { label: '行动：在裂隙中交换线索/资源/手牌/剧情资产', cost: 0,
          use: function (s, who) {
            s.pendingChoice = { id: 'epicRiftTrade', inv: who.id, invName: who.name,
              title: '裂隙交易', text: '与同一裂隙中的其他调查员自由交换任意数量物品。', options: riftTradeOptions(s, who),
              data: { kind: 'epicRiftTrade', assetKey: sa.key } };
            return { text: '' };
          }
        };
      }
      return null;
    }
    if (card === '70035') {
      if (sa.side !== 'front') return null;
      var itemIds = (inv.assets || []).filter(isItemAsset);
      if ((Number(inv.clues) || 0) > 0 || (Number(inv.resources) || 0) > 0 || itemIds.length || !(sa.notes || []).length) {
        return { label: '快速：存放任意数量线索/资源/Item 资产/笔记', cost: 0,
          use: function (s, who) {
            s.pendingChoice = { id: 'epicVentStore', inv: who.id, invName: who.name,
              title: '通风井', text: '选择要放进通风井的物品；可多次选择。', options: ventStoreOptions(sa, who),
              data: { kind: 'epicVentStore', assetKey: sa.key } };
            return { text: '' };
          }
        };
      }
      if ((Number(sa.clues) || 0) + (Number(sa.resources) || 0) + (sa.items || []).length + (sa.notes || []).length > 0) {
        return { label: '行动：取回通风井中的全部物品', cost: 1,
          use: function (s, who) {
            who.clues = (Number(who.clues) || 0) + (Number(sa.clues) || 0);
            who.resources = (Number(who.resources) || 0) + (Number(sa.resources) || 0);
            (sa.items || []).forEach(function (id) { who.assets = who.assets || []; who.assets.push(id); });
            if ((sa.notes || []).length) { who.notes = who.notes || []; who.notes.push.apply(who.notes, sa.notes); sa.notes = []; }
            sa.clues = 0; sa.resources = 0; sa.items = [];
            return { text: '你取回了通风井中的全部物品' };
          }
        };
      }
      return null;
    }
    if (card === '70036') {
      if (sa.side === 'front' && (Number(st.agenda.doom) || 0) > 0) {
        return { label: '轮末反应：选择牺牲自己', cost: 0,
          use: function (s, who) { return sacrificeDilemma(s, who, sa); }
        };
      }
      return null;
    }
    if (card === '70037') {
      if (sa.side === 'front') {
        return { label: '行动：花费 1 线索进入门扉', cost: 0,
          can: function (s, who) { return (Number(who.clues) || 0) < 1 ? '需要 1 个线索' : null; },
          use: function (s, who) { return enterGate(s, who, sa); }
        };
      }
      return null;
    }
    if (card === '70038') {
      var glyphDamageNeed = Math.max(1, living(st).length);
      if (sa.side === 'back' || ((Number(sa.damage) || 0) >= glyphDamageNeed && (Number(sa.horror) || 0) >= 1)) {
        var glyphCandidates = living(st);
        return { label: '行动：选择本组一名调查员取得史诗图表', cost: 0,
          can: function () { return glyphCandidates.length ? null : '本组没有可取得图表的调查员'; },
          use: function (s, who) {
            if (!glyphCandidates.length) return { text: '本组没有可取得图表的调查员。' };
            s.pendingChoice = { id: 'epicGlyphDiagram', inv: who.id, invName: who.name,
              title: '加密符文 · 图表', text: '选择取得本组图表的调查员。',
              options: glyphCandidates.map(function (p) { return { key: p.id, label: p.name }; }),
              data: { kind: 'epicGlyphDiagram', assetKey: sa.key } };
            return { text: '' };
          }
        };
      }
      if ((Number(sa.damage) || 0) < glyphDamageNeed || (Number(sa.horror) || 0) < 1) {
        var opts = [];
        if ((Number(sa.damage) || 0) < glyphDamageNeed) opts.push({ key: 'int', label: '智力 2：成功放置 1 伤害（需 ' + glyphDamageNeed + '）' });
        if ((Number(sa.horror) || 0) < 1) opts.push({ key: 'will', label: '意志 4：成功给三组各放 1 恐惧' });
        return { label: '行动：解读加密符文（智力2 / 意志4）', cost: 1,
          use: function (s, who) {
            s.pendingChoice = { id: 'epicGlyphChoose', inv: who.id, invName: who.name,
              title: '加密符文', text: '选择要进行的检定。', options: opts,
              data: { kind: 'epicGlyphChoose', assetKey: sa.key } };
            return { text: '' };
          }
        };
      }
      return null;
    }
    return null;
  }

  function diagramAbility(st, sa, inv) {
    var g = groupOf(st);
    var loc = st.locations[inv.location] || {};
    if (sa.cardId === '70042' && loc.cardId === '70029') {
      return { label: '行动：在腐朽图表上放置 1 毁灭，并可翻转线索', cost: 1,
        use: function (s, who) {
          var max = Math.max(0, Number(who.clues) || 0);
          var opts = [];
          for (var i = 0; i <= max; i++) opts.push({ key: 'epicDiagram:' + i, label: i ? '翻转 ' + i + ' 个线索' : '不翻转线索' });
          s.pendingChoice = { id: 'epicDiagram', inv: who.id, invName: who.name, title: '腐朽图表',
            text: '放置 1 个毁灭；可额外把任意数量线索翻为毁灭。', options: opts,
            data: { kind: 'epicDiagram', assetKey: sa.key } };
          return { text: '' };
        }
      };
    }
    if (sa.cardId === '70044' && loc.cardId === '70030') {
      return { label: '行动：调查（难度 ' + (Number(loc.shroud) || 0) + '），夺取神秘注射器', cost: 1,
        use: function (s, who) {
          return H.runTestThen(s, 'int', Number(loc.shroud) || 0, Math.random, { inv: who }, function (ok) {
            if (!ok) return { text: '你没能取到注射器' };
            if (!s.storyAssets.some(function (a) { return a.cardId === '70041'; })) {
              s.storyAssets.push({ key: 'epicSyringe', cardId: '70041', name: '神秘注射器', controller: who.id, story: true });
            }
            return { text: '你取得了神秘注射器' };
          });
        }
      };
    }
    if (sa.cardId === '70046' && loc.cardId === '70028' && st.flags.lolPet && st.flags.lolPet.locked) {
      return { label: '行动：花费 1 线索，对锁住的宠物造成 4 伤害', cost: 1,
        can: function (s, who) { return (Number(who.clues) || 0) < 1 ? '没有线索' : null; },
        use: function (s, who) {
          who.clues -= 1;
          s.flags.lolPet.health = Math.max(0, (Number(s.flags.lolPet.health) || 0) - 4);
          if (s.flags.lolPet.health <= 0) s.flags.lolPetDefeated = true;
          return { text: '宠物在玻璃槽中剧烈抽搐' };
        }
      };
    }
    return null;
  }

  function initEpic(st) {
    if (st.epic) return st.epic;
    var ids = (st.players || []).map(function (p) { return p.id; });
    if (ids.length < 3) return null;
    var split = ids.length === 3 ? [ids.slice(0, 1), ids.slice(1, 2), ids.slice(2, 3)]
      : [ids.slice(0, 2), ids.slice(2, 3), ids.slice(3, 4)];
    var deckMap = {}, traumas = {};
    st.players.forEach(function (p) {
      deckMap[p.id] = (p.deck || []).concat(p.hand || []);
      traumas[p.id] = p.trauma || { physical: 0, mental: 0 };
    });
    var aIds = split[0];
    st.players = st.players.filter(function (p) { return aIds.indexOf(p.id) >= 0; });
    st.players.forEach(function (p, i) { p.lead = i === 0; });
    st.active = 0;
    st.inv = st.players[0];
    st.hostId = st.inv.id;
    st.act.clues = 2 * Math.max(1, st.players.length);
    st.flags.lolEpicMode = true;
    var groups = { A: st };
    ['B', 'C'].forEach(function (g) {
      groups[g] = E.createInitial([], st.rng, {
        scenario: st.scenario,
        investigators: split[G.indexOf(g)],
        decks: deckMap,
        traumas: traumas,
        flags: { lolEpicGroup: g, lolEpicMode: true }
      });
    });
    var ep = {
      mode: 'epic', groups: groups, active: 'A', roundReady: {}, agendaReady: {},
      releasing: false, story: { copies: {}, last: null }, rng: st.rng
    };
    G.forEach(function (g) {
      var x = groups[g];
      x.epic = ep;
      x.flags.lolEpicMode = true;
      x.chapterLabel = x.chapterLabel || '三组史诗多人';
      x.subtitle = g + ' 组 · 三组史诗多人';
      x.flags.lolEpicGroup = g;
    });
    groups.C.flags.lolSecretCard = groups.A.flags.lolSecretCard;
    groups.C.flags.lolSecretFlavor = groups.A.flags.lolSecretFlavor;
    // Epic 模式下神秘之钥是 set-aside，不在 A 组开局；由故事卡放入。
    groups.A.storyAssets = (groups.A.storyAssets || []).filter(function (a) { return a.cardId !== '70040'; });
    groups.A.flags.lolKey = { location: null, controlled: false, controller: null, setAside: true };
    G.forEach(function (g) {
      var x = groups[g];
      if (H.log) H.log(x, '史诗多人：A 组 ' + groups.A.players.length + ' 人，B 组 ' + groups.B.players.length + ' 人，C 组 ' + groups.C.players.length + ' 人。');
    });
    return ep;
  }

  function releaseRoundEnd(ep, current) {
    triggerRoundStory(current);
    openRiftIfReady(ep);
    transferVents(ep);
    moveJailor(ep);
    checkEpicBosses(current, true);
    ep.releasing = true;
    G.forEach(function (g) {
      var x = gs(ep, g);
      if (!x || x === current) return;
      if (x.pendingChoice && x.pendingChoice.id === 'lolEpicRoundHold') {
        E.act(x, { type: 'choose', choice: 'epicHold' }, x.inv.id, x.rng || Math.random);
      }
    });
    ep.roundReady = {};
    ep.releasing = false;
  }

  function allRoundReady(ep) {
    return G.every(function (g) {
      var st = gs(ep, g);
      return !st || st.phase === 'ended' || ep.roundReady[g];
    });
  }

  function releaseAgenda(ep) {
    ep.releasing = true;
    G.forEach(function (g) {
      var st = gs(ep, g);
      if (!st || st.phase === 'ended') return;
      if ((Number(st.agenda.doom) || 0) >= (Number(st.agenda.max) || 1)) H.advanceAgenda(st);
    });
    ep.agendaReady = {};
    ep.releasing = false;
  }

  sc.agendaDoomGuard = function (st) {
    var ep = epicOf(st);
    if (!ep) { H.advanceAgenda(st); return; }
    if (ep.releasing) return;
    var g = groupOf(st);
    ep.agendaReady[g] = true;
    if (H.log) H.log(st, '本组议程已满，等待其他组同步推进。');
    if (G.every(function (x) { return !gs(ep, x) || gs(ep, x).phase === 'ended' || ep.agendaReady[x]; })) releaseAgenda(ep);
  };

  function nearestLabyrinth(st, fromId) {
    var labs = Object.keys(st.locations || {}).filter(function (id) {
      var l = st.locations[id];
      return l && (l.cardId === '70025' || l.cardId === '70026');
    });
    if (!labs.length) return null;
    if (!fromId || !st.locations[fromId]) return labs[0];
    var q = [fromId], seen = {};
    seen[fromId] = true;
    while (q.length) {
      var cur = q.shift();
      if (labs.indexOf(cur) >= 0) return cur;
      ((st.locations[cur] || {}).links || []).forEach(function (n) {
        if (!seen[n] && st.locations[n]) { seen[n] = true; q.push(n); }
      });
    }
    return labs[0];
  }

  var baseSpawned = sc.hooks.enemySpawned;
  sc.hooks.enemySpawned = function (st, data) {
    if (baseSpawned) baseSpawned(st, data);
    var e = data && data.enemy;
    if (!e || (e.cardId !== '70051' && e.code !== '70051')) return;
    var at = nearestLabyrinth(st, st.inv && st.inv.location);
    if (!at) return;
    e.location = at;
    e.engaged = false; e.engagedWith = [];
    if (H.log) H.log(st, '狱卒在最近的迷宫走廊生成。');
  };

  var baseMythos = sc.hooks.mythosStart;
  sc.hooks.mythosStart = function (st, data) {
    if (baseMythos) baseMythos(st, data);
    var ep = epicOf(st);
    if (ep) openRiftIfReady(ep);
  };

  var baseDoomPlaced = sc.hooks.doomPlaced;
  sc.hooks.doomPlaced = function (st, data) {
    if (baseDoomPlaced) baseDoomPlaced(st, data);
    unlockGates(st);
  };

  var baseActAdvanced = sc.hooks.actAdvanced;
  sc.hooks.actAdvanced = function (st, data) {
    if (baseActAdvanced) baseActAdvanced(st, data);
    var ep = epicOf(st);
    if (!ep || ep.story.jailorAssigned) return;
    if (!data || Number(data.stage) < 2) return;
    var jailor = E.CARDS && (E.CARDS['70051'] || E.CARDS[70051]);
    if (!jailor) return;
    var roll = (ep.rng || Math.random)();
    var g = G[Math.floor(roll * G.length)] || 'A';
    var target = gs(ep, g);
    if (!target) return;
    target.encounter = target.encounter || { deck: [], discard: [] };
    if (!target.encounter.deck.some(function (c) { return c && c.code === '70051'; })) target.encounter.deck.push(jailor);
    ep.story.jailorAssigned = g;
    if (H.log) H.log(target, '三组随机选中 ' + g + ' 组：狱卒加入其遭遇牌库。');
  };

  var baseDamaged = sc.hooks.enemyDamaged;
  sc.hooks.enemyDamaged = function (st, ctx) {
    if (baseDamaged) baseDamaged(st, ctx);
    var e = ctx && ctx.enemy;
    if (e && e.cardId === '70048') {
      st.flags.lolBossOverflow = Math.max(0, (Number(e.damageTaken) || 0) - (Number(e.maxHealth) || 0));
    }
  };

  var baseDefeated = sc.hooks.investigatorDefeated;
  sc.hooks.investigatorDefeated = function (st, data) {
    if (baseDefeated) baseDefeated(st, data);
    var inv = data && data.inv;
    if (!epicOf(st) || !inv) return;
    var chart = (st.storyAssets || []).find(function (a) { return a.epicDiagram && a.controller === inv.id; });
    var note = (st.storyAssets || []).find(function (a) { return a.cardId === '70039' && a.controller === inv.id; });
    var other = (st.players || []).find(function (p) { return p !== inv && !p.defeated && !p.killed; });
    if (chart) {
      chart.controller = other ? other.id : null;
      if (H.log) H.log(st, '调查员被击败：' + (chart.name || '史诗图表') + '转交给 ' + (other ? other.name : '无人') + '。');
    }
    if (note) {
      note.controller = other ? other.id : null;
      if (H.log) H.log(st, '调查员被击败：艾克索多隆的笔记转交给 ' + (other ? other.name : '无人') + '。');
    }
  };

  var baseRoundEnd = sc.hooks.roundEnd;
  sc.hooks.roundEnd = function (st) {
    if (baseRoundEnd) baseRoundEnd(st);
    var ep = epicOf(st);
    if (!ep || ep.releasing) return;
    ep.roundReady[groupOf(st)] = true;
    if (allRoundReady(ep)) {
      releaseRoundEnd(ep, st);
      return;
    }
    if (!st.pendingChoice) {
      st.roundEndHold = true;
      st.pendingChoice = {
        id: 'lolEpicRoundHold', inv: st.inv.id, invName: st.inv.name,
        title: '轮末同步', text: '本组已到达轮末。等待 A/B/C 三组都到达轮末后，一起进入下一轮。',
        options: [{ key: 'epicHold', label: '等待其他组' }],
        data: { kind: 'lolEpicRoundHold', holdRoundEnd: true, group: groupOf(st) }
      };
    }
  };

  var baseChoice = sc.hooks.choiceResolved;
  sc.hooks.choiceResolved = function (st, ctx) {
    if (ctx && ctx.id === 'lolGroup' && String(ctx.choice) === 'EPIC') {
      initEpic(st);
      if (H.log) H.log(st, '本局为三组史诗多人；A/B/C 各自独立游玩。');
      return;
    }
    if (baseChoice) baseChoice(st, ctx);
    var ep = epicOf(st);
    if (!ep) return;
    if (ctx && ctx.id === 'lolEpicRoundHold' && !ep.releasing) {
      st.pendingChoice = {
        id: 'lolEpicRoundHold', inv: st.inv.id, invName: st.inv.name,
        title: '轮末同步', text: '仍在等待其他组到达轮末。',
        options: [{ key: 'epicHold', label: '等待其他组' }],
        data: { kind: 'lolEpicRoundHold', holdRoundEnd: true, group: groupOf(st) }
      };
      return;
    }
    if (ctx && ctx.id === 'epicBossOverflow') {
      var over = Number((ctx.data || {}).overflow) || 0;
      st.flags.lolBossOverflowDone = true;
      if (String(ctx.choice) !== 'skip') {
        var targetG = gs(ep, ctx.choice);
        var targetBoss = targetG && (targetG.enemies || []).find(function (e) { return e.cardId === '70048'; });
        if (targetBoss) {
          targetBoss.health = Math.max(0, (Number(targetBoss.health) || 0) - over);
          targetBoss.damageTaken = (Number(targetBoss.damageTaken) || 0) + over;
          if (H.log) H.log(st, '把 ' + over + ' 点溢出伤害移到 ' + ctx.choice + ' 组的艾克索多隆。');
        }
      }
      checkEpicBosses(st, true, { skipOverflow: true });
      return;
    }
    if (ctx && ctx.id === 'epicBClueMove') {
      if (String(ctx.choice) !== 'done') {
        var bp = String(ctx.choice || '').split(':');
        var n = Math.max(0, Number(bp[1]) || 0);
        var rain = st.locations[P + '70019'];
        var sorrow = st.locations[P + '70021'];
        if (bp[0] === 'rain' && rain && sorrow) {
          n = Math.min(n, Number(rain.clues) || 0);
          rain.clues -= n; sorrow.clues = (Number(sorrow.clues) || 0) + n;
        } else if (bp[0] === 'sorrow' && rain && sorrow) {
          n = Math.min(n, Number(sorrow.clues) || 0);
          sorrow.clues -= n; rain.clues = (Number(rain.clues) || 0) + n;
        }
        var left = (rain ? Number(rain.clues) || 0 : 0) + (sorrow ? Number(sorrow.clues) || 0 : 0);
        if (left > 0) {
          var opts = [];
          for (var ri = 1; ri <= (rain ? Number(rain.clues) || 0 : 0); ri++) opts.push({ key: 'rain:' + ri, label: '雨之室 → 悲伤之室：' + ri + ' 线索' });
          for (var si = 1; si <= (sorrow ? Number(sorrow.clues) || 0 : 0); si++) opts.push({ key: 'sorrow:' + si, label: '悲伤之室 → 雨之室：' + si + ' 线索' });
          opts.push({ key: 'done', label: '完成移动' });
          st.pendingChoice = { id: 'epicBClueMove', inv: ctx.inv, invName: ctx.invName,
            title: '秘术符文 · B 组', text: '继续移动线索，或完成。', options: opts, data: { kind: 'epicBClueMove' } };
        }
      }
      return;
    }
    if (ctx && ctx.id === 'epicBTrade') {
      var bt = (st.players || []).find(function (p) { return p.id === ctx.inv; });
      var receiver = (st.players || []).find(function (p) { return p.id === ctx.choice; });
      if (bt && receiver && (Number(bt.clues) || 0) > 0) {
        bt.clues -= 1; receiver.clues = (Number(receiver.clues) || 0) + 1;
        if (H.log) H.log(st, bt.name + '把 1 线索交易给 ' + receiver.name + '。');
      }
      return;
    }
    if (ctx && ctx.id === 'epicRuneTarget') {
      var target = gs(ep, ctx.choice);
      var sa = target && ep.story.copies['70033'] && ep.story.copies['70033'][ctx.choice];
      if (sa) sa.resources = (Number(sa.resources) || 0) + 1;
      var own = ep.story.copies['70033'] && ep.story.copies['70033'][groupOf(st)];
      if (own) own.crossDone = true;
      if (H.log) H.log(st, '1 个资源通过秘术符文送到 ' + ctx.choice + ' 组。');
      return;
    }
    if (ctx && ctx.id === 'epicVentStore') {
      var vent = (st.storyAssets || []).find(function (a) { return a.key === (ctx.data || {}).assetKey; });
      var who = (st.players || []).find(function (p) { return p.id === ctx.inv; });
      if (!vent || !who || ctx.choice === 'done') return;
      var parts = String(ctx.choice || '').split(':');
      if (parts[0] === 'clue') {
        var cn = Math.min(Number(parts[1]) || 0, Number(who.clues) || 0);
        who.clues -= cn; vent.clues = (Number(vent.clues) || 0) + cn;
      } else if (parts[0] === 'resource') {
        var rn = Math.min(Number(parts[1]) || 0, Number(who.resources) || 0);
        who.resources -= rn; vent.resources = (Number(vent.resources) || 0) + rn;
      } else if (parts[0] === 'item') {
        var idx = (who.assets || []).indexOf(parts.slice(1).join(':'));
        if (idx >= 0) {
          var moved = who.assets.splice(idx, 1)[0];
          vent.items = vent.items || []; vent.items.push(moved);
        }
      } else if (parts[0] === 'note') {
        vent.notes = vent.notes || [];
        vent.notes.push('手写笔记：给下一组调查员的留言');
        if (H.log) H.log(st, who.name + '把一张书面笔记放进通风井。');
      }
      st.pendingChoice = { id: 'epicVentStore', inv: ctx.inv, invName: ctx.invName,
        title: '通风井', text: '继续存放，或完成。', options: ventStoreOptions(vent, who),
        data: { kind: 'epicVentStore', assetKey: vent.key } };
      return;
    }
    if (ctx && ctx.id === 'epicGlyphDiagram') {
      var glyphCard = (st.storyAssets || []).find(function (a) { return a.key === (ctx.data || {}).assetKey; });
      var chosen = (st.players || []).find(function (p) { return p.id === ctx.choice; });
      if (!glyphCard || !chosen) return;
      grantDiagram(st, EPIC_DIAGRAM[groupOf(st)], chosen);
      glyphCard.side = 'back';
      glyphCard.removed = true;
      if (H.log) H.log(st, chosen.name + '取得本组史诗图表，加密符文移出游戏。');
      return;
    }
    if (ctx && ctx.id === 'epicDilemmaDiscard') {
      var dilemma = (st.storyAssets || []).find(function (a) { return a.key === (ctx.data || {}).assetKey; });
      var di = (st.players || []).find(function (p) { return p.id === ctx.inv; });
      if (!dilemma || !di) return;
      var idx = Number(String(ctx.choice || '').split(':')[1]);
      if (idx >= 0 && idx < (di.hand || []).length) {
        di.discard = di.discard || [];
        di.discard.push(di.hand.splice(idx, 1)[0]);
      }
      var need = Math.max(1, Number(st.agenda && st.agenda.doom) || 1);
      if ((di.hand || []).length > need) {
        st.pendingChoice = { id: 'epicDilemmaDiscard', inv: di.id, invName: di.name,
          title: '两难抉择', text: '继续弃牌，直到只剩 ' + need + ' 张。',
          options: dilemmaDiscardOptions(st, di), data: { kind: 'epicDilemmaDiscard', assetKey: dilemma.key } };
      } else {
        finishDilemma(st, di, dilemma);
      }
      return;
    }
    if (ctx && ctx.id === 'epicJailorFight') {
      var jw = (st.players || []).find(function (p) { return p.id === ctx.inv; });
      var jailor = (st.enemies || []).find(function (e) { return e.cardId === '70051' && !e.aside; });
      if (!jw || !jailor) return;
      return H.runTestThen(st, ctx.choice === 'will' ? 'will' : 'combat', 3, Math.random, { inv: jw }, function (ok) {
        if (!ok) return { text: '你没能制服狱卒' };
        jailor.aside = true;
        st.enemies = (st.enemies || []).filter(function (e) { return e !== jailor; });
        st.epic.story.jailorMove = { from: groupOf(st), enemy: jailor, round: st.round || 1 };
        if (H.log) H.log(st, jw.name + '击退了狱卒；它将在轮末前往另一组。');
        return { text: '狱卒被击退并搁置。' };
      });
    }
    if (ctx && ctx.id === 'epicGlyphChoose') {
      var glyph = (st.storyAssets || []).find(function (a) { return a.key === (ctx.data || {}).assetKey; });
      var gw = (st.players || []).find(function (p) { return p.id === ctx.inv; });
      if (!glyph || !gw) return;
      if (ctx.choice === 'will') {
        return H.runTestThen(st, 'will', 4, Math.random, { inv: gw }, function (ok) {
          if (ok) {
            var ep = epicOf(st);
            G.forEach(function (g) {
              var other = gs(ep, g);
              var copy = other && (other.storyAssets || []).find(function (a) { return a.cardId === '70038'; });
              if (copy) copy.horror = (Number(copy.horror) || 0) + 1;
              if (copy) grantGlyphDiagram(other, copy);
            });
          }
          return { text: ok ? '三组加密符文各放置了 1 恐惧' : '你没能承受这段低语' };
        });
      }
      return H.runTestThen(st, 'int', 2, Math.random, { inv: gw }, function (ok) {
        if (ok) {
          glyph.damage = (Number(glyph.damage) || 0) + 1;
          grantGlyphDiagram(st, glyph);
        }
        return { text: ok ? '符文上放置了 1 伤害' : '你没能解开这一行符文' };
      });
    }
    if (ctx && ctx.id === 'epicRiftTrade') {
      var riftCard = (st.storyAssets || []).find(function (a) { return a.cardId === '70034'; });
      if (String(ctx.choice) === 'return') {
        ep.story.riftEntries = (ep.story.riftEntries || []).filter(function (e) { return e.invId !== ctx.inv; });
        var stillHere = (ep.story.riftEntries || []).some(function (e) { return e.group === groupOf(st); });
        if (riftCard && !stillHere) riftCard.side = 'front';
        if (!ep.story.riftEntries.length) {
          ep.story.riftOpen = false;
          ep.story.riftDone = true;
          G.forEach(function (g) {
            var x = gs(ep, g);
            var c = x && (x.storyAssets || []).find(function (a) { return a.cardId === '70034'; });
            if (c) c.side = 'front';
          });
        }
        if (H.log) H.log(st, '裂隙交易结束，调查员返回本组。');
        return;
      }
      var rp = String(ctx.choice || '').split(':');
      var verb = rp[0], targetGroup = rp[1], targetId = rp[2], rest = rp.slice(3).join(':');
      var targetSt = gs(ep, targetGroup);
      var targetInv = targetSt && (targetSt.players || []).find(function (p) { return p.id === targetId; });
      var rw = (st.players || []).find(function (p) { return p.id === ctx.inv; });
      if (!targetSt || !targetInv || !rw) return;
      if (verb === 'clue' && (Number(rw.clues) || 0) > 0) {
        rw.clues -= 1; targetInv.clues = (Number(targetInv.clues) || 0) + 1;
      } else if (verb === 'resource' && (Number(rw.resources) || 0) > 0) {
        rw.resources -= 1; targetInv.resources = (Number(targetInv.resources) || 0) + 1;
      } else if (verb === 'hand') {
        var hi = Number(rest);
        if ((rw.hand || []).length > hi) {
          targetInv.hand = targetInv.hand || [];
          targetInv.hand.push(rw.hand.splice(hi, 1)[0]);
        }
      } else if (verb === 'story') {
        var si = (st.storyAssets || []).findIndex(function (a) { return a.key === rest; });
        if (si >= 0) {
          var moved = st.storyAssets.splice(si, 1)[0];
          moved.controller = targetInv.id;
          moved.location = null;
          targetSt.storyAssets = targetSt.storyAssets || [];
          targetSt.storyAssets.push(moved);
          if (ep.story.copies && moved.epicStory) {
            Object.keys(ep.story.copies).forEach(function (id) {
              if (ep.story.copies[id][groupOf(st)] === moved) ep.story.copies[id][groupOf(st)] = null;
              if (ep.story.copies[id][targetGroup] == null) ep.story.copies[id][targetGroup] = moved;
            });
          }
        }
      }
      st.pendingChoice = { id: 'epicRiftTrade', inv: ctx.inv, invName: ctx.invName,
        title: '裂隙交易', text: '继续交换，或交易完成返回。', options: riftTradeOptions(st, rw),
        data: { kind: 'epicRiftTrade', assetKey: riftCard && riftCard.key } };
      return;
    }
    if (ctx && ctx.id === 'epicDiagram') {
      var n = Number(String(ctx.choice || '').split(':')[1]) || 0;
      var who = (st.players || []).find(function (p) { return p.id === ctx.inv; });
      if (who) { n = Math.min(n, Number(who.clues) || 0); who.clues -= n; }
      st.flags.lolDiagramDoom = (Number(st.flags.lolDiagramDoom) || 0) + 1 + n;
      var chart = (st.storyAssets || []).find(function (a) { return a.key === (ctx.data || {}).assetKey; });
      if (chart) chart.doom = (Number(chart.doom) || 0) + 1 + n;
      if (H.log) H.log(st, '图表上放置了 ' + (1 + n) + ' 个毁灭。');
    }
  };

  var baseLocations = sc.locationAbilitiesFor;
  sc.locationAbilitiesFor = function (st, l, inv) {
    var list = baseLocations ? (baseLocations(st, l, inv) || []) : [];
    if (!st.epic || !l || !inv) return list;
    var pet = st.flags && st.flags.lolPet;
    if (pet && pet.locked && pet.health > 0 && l.cardId === '70028') {
      var petNeed = Math.max(1, living(st).length);
      list.push({ label: '行动：花费 ' + petNeed + ' 线索，把宠物送往另一组', cost: 1,
        can: function (s, who) {
          var at = (s.players || []).filter(function (p) { return !p.defeated && !p.killed && p.location === l.id; });
          var total = at.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
          if (total < petNeed) return '饥饿之室的调查员合计只有 ' + total + ' 线索';
          return null;
        },
        use: function (s, who) {
          var at = (s.players || []).filter(function (p) { return !p.defeated && !p.killed && p.location === l.id; });
          var left = petNeed;
          at.forEach(function (p) {
            var take = Math.min(left, Number(p.clues) || 0);
            p.clues -= take; left -= take;
          });
          s.flags.lolPetSent = true;
          s.flags.lolPetFromEpic = groupOf(s);
          s.flags.lolPet = null;
          s.epic.story.petSent = { from: groupOf(s), round: s.round || 1 };
          if (H.log) H.log(s, '调查员们合力把艾克索多隆的宠物送往另一组，宠物被搁置出场。');
          return { text: '宠物被送往另一组。' };
        }
      });
    }
    var key = st.flags && st.flags.lolKey;
    if (key && key.location === l.id && !key.controlled && !list.some(function (a) { return /控制神秘之钥/.test(a.label); })) {
      list.push({ label: '行动：调查（智力3），控制神秘之钥', cost: 1,
        use: function (s, who) {
          return H.runTestThen(s, 'int', 3, Math.random, { inv: who }, function (ok) {
            if (!ok) return { text: '钥匙仍卡在墙缝里' };
            key.controlled = true;
            key.controller = who.id;
            var asset = (s.storyAssets || []).find(function (a) { return a.cardId === '70040'; });
            if (asset) { asset.controller = who.id; asset.location = null; }
            if (H.log) H.log(s, who.name + '控制了神秘之钥。');
            return { text: '你控制了神秘之钥' };
          });
        }
      });
    }
    return list;
  };

  var baseStory = sc.storyAbilityFor;
  sc.storyAbilityFor = function (st, sa, inv) {    var epicAb = epicStoryAbility(st, sa, inv);
    if (epicAb) return epicAb;
    return baseStory ? baseStory(st, sa, inv) : null;
  };

  sc.statusFor = function (st, inv) {
    var ep = epicOf(st);
    if (!ep) return [];
    var lines = [];
    lines.push('A ' + (ep.groups.A.phase === 'ended' ? '结束' : (ep.roundReady.A ? '轮末✓' : '进行中')) +
      ' · B ' + (ep.groups.B.phase === 'ended' ? '结束' : (ep.roundReady.B ? '轮末✓' : '进行中')) +
      ' · C ' + (ep.groups.C.phase === 'ended' ? '结束' : (ep.roundReady.C ? '轮末✓' : '进行中')));
    if (ep.agendaReady[groupOf(st)]) lines.push('本组议程已满 · 等待三组同步');
    if (st.flags.lolKey && st.flags.lolKey.setAside) lines.push('神秘之钥 未入手');
    if (ep.story.last) lines.push('故事 ' + storyName(ep.story.last));
    if (ep.story.riftOpen) lines.push('裂隙已开启');
    return lines;
  };

  sc.canAdvanceAct = function (st) {
    if (epicOf(st)) return '史诗模式：幕与议程同步推进，等待三组都满足后自动推进。';
    return null;
  };
  sc.epicCheckBosses = checkEpicBosses;

  // 给页面和测试使用的最小控制面。
  sc.epic = {
    groups: G,
    init: initEpic,
    drawSameStory: drawSameStory,
    triggerRoundStory: triggerRoundStory,
    openRiftIfReady: openRiftIfReady,
    transferVents: transferVents,
    releaseRoundEnd: releaseRoundEnd,
    releaseAgenda: releaseAgenda,
    allRoundReady: allRoundReady,
    story: STORY,
    deck: STORY_DECK,
    diagram: EPIC_DIAGRAM
  };
})();
