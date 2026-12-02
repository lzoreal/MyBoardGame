/* 重返地点被动（第二批）：邓威治、卡城、TFA、TCU 共 97 张
 *
 * 依赖 arkham-official-return-to-locations.js 的事件分发骨架。
 * 本文件只追加卡面规格，不重复安装核心 17 张。
 */
(function () {
  var E = window.ArkhamEngine;
  var H = E && E.helpers;
  var BASE = E && E.returnToLocationSpecs;
  if (!E || !H || !BASE) return;

  function inv0(state) { return state.inv || state.players[0]; }
  function here(inv) { return stateLoc(inv); }
  function stateLoc(inv) { return null; }
  function supply(state, inv, key) {
    return !!((state.tfaSupplies && state.tfaSupplies[key])
      || (inv && inv.supplies && inv.supplies[key])
      || (state.flags && state.flags['supply_' + key]));
  }
  function addRes(inv, n) { inv.resources = (Number(inv.resources) || 0) + n; }
  function searchDrawCard(state, inv, matchName) {
    var pool = state.encounter;
    if (!pool || !H || !H.resolveEncounterCard) return null;
    var card = null;
    ['deck', 'discard'].some(function (k) {
      var list = pool[k] || [];
      for (var i = list.length - 1; i >= 0; i--) {
        if (String(list[i].name || '').indexOf(matchName) >= 0
          || String(list[i].key || '') === String(matchName)) {
          card = list.splice(i, 1)[0];
          return true;
        }
      }
      return false;
    });
    if (!card) { H.log(state, '遭遇牌库和弃牌堆里没有' + matchName); return null; }
    pool.discard = pool.discard || [];
    pool.discard.push(card);
    state.encounterCurrent = card;
    state.encounterCurrentFrom = 'standard';
    H.log(state, inv.name + ' 遭遇：' + card.name + '（检索）');
    for (var i = (pool.deck || []).length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = pool.deck[i]; pool.deck[i] = pool.deck[j]; pool.deck[j] = t;
    }
    H.resolveEncounterCard(state, card, Math.random, inv);
    return card;
  }
  function spendRes(inv, n) { inv.resources = Math.max(0, (Number(inv.resources) || 0) - n); }
  function addClue(inv, n, loc) { H.gainClues(null, null, 0); }
  function clue(state, inv, n) {
    var loc = state.locations[inv.location];
    inv.clues = (Number(inv.clues) || 0) + n;
    H.runScenarioHook(state, 'clueGained', { inv: inv, amount: n, location: loc });
  }
  function discardRandom(inv, n) {
    for (var i = 0; i < n; i++) {
      if (!(inv.hand || []).length) return;
      inv.discard.push(inv.hand.splice(Math.floor(Math.random() * inv.hand.length), 1)[0]);
    }
  }
  function discardTop(inv, n) {
    for (var i = 0; i < n && (inv.deck || []).length; i++) inv.discard.push(inv.deck.shift());
  }
  function test(state, inv, stat, diff, cb, opts) {
    H.runTestThen(state, stat, diff, Math.random, Object.assign({ inv: inv }, opts || {}), cb);
  }
  function doTest(state, inv, stat, diff, cb) { test(state, inv, stat, diff, cb); }
  function enemyInPlay(state, re) {
    return (state.enemies || []).filter(function (e) { return e.health > 0 && re.test(e.name || ''); })[0] || null;
  }
  function spawn(state, key, locId) {
    try { H.spawnEnemy(state, key, locId); return true; } catch (e) { return false; }
  }
  function currentLoc(state, inv) { return state.locations[inv.location]; }
  function reveal(state, names) {
    Object.keys(state.locations).forEach(function (id) {
      var l = state.locations[id];
      if (l && names.indexOf(l.name) >= 0) { l.inPlay = true; l.revealed = true; }
    });
  }
  function placePool(state, loc, cards) {
    var pool = (state.storyAssets || []).filter(function (a) {
      var l = a && state.locations[a.key];
      var card = String((l && (l.cardId || l.returnToCardId)) || (a && a.cardId) || '').split('_').pop();
      return l && l.inPlay === false && cards.indexOf(card) >= 0;
    });
    if (!pool.length) return null;
    var pick = pool[Math.floor(Math.random() * pool.length)];
    state.storyAssets = (state.storyAssets || []).filter(function (a) { return a !== pick; });
    var l = state.locations[pick.key];
    if (!l) return null;
    l.inPlay = true;
    l.revealed = true;
    link(state, loc.id, l.id);
    return l;
  }
  function revealOneUnrevealed(state, loc) {
    var ids = Object.keys(state.locations).filter(function (id) {
      var l = state.locations[id];
      return l && l.inPlay === false && l.id !== loc.id;
    });
    if (!ids.length) return null;
    var l = state.locations[ids[Math.floor(Math.random() * ids.length)]];
    l.inPlay = true; l.revealed = true;
    return l;
  }
  function link(state, a, b) {
    var la = state.locations[a], lb = state.locations[b];
    if (!la || !lb) return;
    la.links = la.links || []; lb.links = lb.links || [];
    if (la.links.indexOf(b) < 0) la.links.push(b);
    if (lb.links.indexOf(a) < 0) lb.links.push(a);
  }
  function once(state, key) {
    state.flags = state.flags || {};
    if (state.flags[key]) return false;
    state.flags[key] = true;
    return true;
  }
  function supplyAction(label, key, success) {
    return {
      kind: 'action', label: label,
      can: function (state, inv) { return supply(state, inv, key) ? null : '你的补给品里没有' + key; },
      use: function (state, inv) { return success(state, inv); }
    };
  }
  function exploreTop(state, inv, n) {
    var deck = state.explorationDeck || [];
    for (var i = 0; i < (n || 1); i++) {
      var e = deck.shift();
      if (!e) break;
      if (e.kind === 'location' && state.locations[e.id]) {
        state.locations[e.id].inPlay = true;
        state.locations[e.id].revealed = true;
        link(state, inv.location, e.id);
      }
    }
    H.log(state, '检查探索牌库顶 ' + (n || 1) + ' 张');
  }
  function moveBreach(state, fromId, toId, n) {
    var from = state.locations[fromId], to = state.locations[toId];
    if (!from || !to) return 0;
    var m = Math.min(Number(n) || 0, Number(from.breaches) || 0);
    from.breaches = (Number(from.breaches) || 0) - m;
    state.act.breaches = (Number(state.act.breaches) || 0) + m;
    return m;
  }
  function allKeys(state) { return state.keys || []; }
  function keyHeld(state, inv) { return allKeys(state).filter(function (k) { return k.holder === inv.id; }); }
  function heal(inv, d, h) {
    inv.damage = Math.max(0, (Number(inv.damage) || 0) - (d || 0));
    inv.horror = Math.max(0, (Number(inv.horror) || 0) - (h || 0));
  }

  var SPECS = {
    /* ---------------- 邓威治 ---------------- */
    '51013': { kind: 'on', on: { clueGained: function (state, p) {
      var n = Math.max(1, Number(p.amount) || 1);
      discardTop(p.inv, n * 3); H.log(state, '沃伦天文台：每发现 1 个线索，弃牌库顶 3 张（本次 ' + n * 3 + ' 张）');
    } } },
    '51016': { kind: 'enter', enter: function (state) { reveal(state, ['俱乐部舞台']); }, action: {
      label: '俱乐部大厅：查看牌库顶（场景 1，每轮一次）', cost: 1,
      can: function (state) { return state.act.stage === 1 ? null : '只在场景 1 可用'; },
      onceRound: true, use: function (state, inv) {
        var top = (inv.deck || [])[0];
        if (!top) return { ok: false, msg: '牌库空了' };
        var c = E.CARDS[top] || {};
        if (/盟友|Ally/i.test(String(c.type || '') + ' ' + String(c.traits || ''))) {
          inv.deck.shift(); inv.assets = inv.assets || []; inv.assets.push(top);
          return { text: '将牌库顶的盟友支援「' + (c.name || top) + '」放置入场' };
        }
        H.drawCards(state, inv, 1);
        return { text: '查看并抽取牌库顶 1 张' };
      } } },
    '51017': { kind: 'action', label: '俱乐部舞台：放 1 资源；满 1/人后团队取线索（每场一次）', cost: 1,
      use: function (state, inv, loc) {
        if ((Number(inv.resources) || 0) <= 0) return { ok: false, msg: '没有资源' };
        spendRes(inv, 1); loc._rtStageRes = (Number(loc._rtStageRes) || 0) + 1;
        var need = Math.max(1, H.livingPlayers(state).length);
        if (loc._rtStageRes >= need && !state.flags.rt51017) {
          state.flags.rt51017 = true;
          H.livingPlayers(state).forEach(function (p) { clue(state, p, 1); });
          return { text: '舞台资源达到 ' + need + '，每位调查员从供应堆获得 1 线索' };
        }
        return { text: '在舞台上放置 1 资源（' + loc._rtStageRes + '/' + need + '）' };
      } },
    '51021': { kind: 'investigateFail', note: '展厅调查失败受 1 伤害', fn: function (state, inv) { H.takeDamage(state, inv, 1); } },
    '51022': { kind: 'action', label: '展厅：2 行动取 2 线索并召出追猎恐魔', cost: 2,
      use: function (state, inv) {
        clue(state, inv, 2);
        if (enemyInPlay(state, /追猎恐魔/)) {
          if (H.shadowSpawned) H.shadowSpawned(state, 1);
        } else {
          var loc = Object.keys(state.locations).find(function (id) { return /博物馆大厅/.test(state.locations[id].name); }) || inv.location;
          spawn(state, 'dwlHuntingHorror', loc);
          H.log(state, '追猎恐魔在博物馆大厅生成');
        }
        return { text: '获得 2 线索；追猎恐魔已入场或暗影之子获得 1 资源' };
      } },
    '51028': { kind: 'enter', note: '车头不能被调查；揭示时火车机修工入场', enter: function (state, inv, loc) {
      loc.noInvestigate = true;
      var sa = (state.storyAssets || []).find(function (a) { return a && String(a.code) === '51031'; });
      if (!sa) {
        sa = { key: 'rt51031', code: '51031', name: '火车机修工', controller: null, exhausted: false, health: 2, maxHealth: 2, sanity: 2, maxSanity: 2 };
        state.storyAssets = state.storyAssets || [];
        state.storyAssets.push(sa);
      }
      sa.location = loc.id;
      sa.setAside = false;
      sa.controller = null;
      sa.exhausted = false;
      if (once(state, 'rt51028')) H.log(state, '车头揭示：火车机修工入场到车头。');
    } },
    '51029': { kind: 'on', on: { roundEnd: function (state, p, loc) {
      H.livingPlayers(state).filter(function (x) { return x.location === loc.id; }).forEach(function (x) {
        test(state, x, 'agi', 1, function (ok) {
          if (ok) return;
          test(state, x, 'agi', 1, function (ok2) {
            if (!ok2) { x.defeated = true; H.log(state, x.name + ' 被吸入空中旋涡，被击败'); }
          });
        });
      });
    } } },
    '51030': { kind: 'action', label: '行李车厢：弃 1 手牌，发现 1 线索', cost: 1,
      enter: function (state, inv, loc) { loc.noInvestigate = true; },
      can: function (state, inv) { return (inv.hand || []).length ? null : '没有手牌'; },
      use: function (state, inv) { inv.discard.push(inv.hand.pop()); clue(state, inv, 1); return { text: '弃 1 张手牌并发现 1 个线索' }; } },
    '51033': { kind: 'static', note: '不能抽取/拿资源；可撤退',
      enter: function (state, inv) { inv._rt51033 = [!!inv.noDrawActions, !!inv.noResourceActions]; inv.noDrawActions = true; inv.noResourceActions = true; },
      leave: function (state, inv) { if (inv._rt51033) { inv.noDrawActions = inv._rt51033[0]; inv.noResourceActions = inv._rt51033[1]; delete inv._rt51033; } },
      resign: true },
    '51034': { kind: 'enterTest', note: '毕晓普河揭示敏捷(4)失败受 2 伤害', test: function (state, inv) {
      test(state, inv, 'agi', 4, function (ok) { if (!ok) H.takeDamage(state, inv, 2); });
    }, action: { label: '毕晓普河：无线索时抽底下遭遇（每场一次）', cost: 0,
      can: function (state, inv, loc) { return (Number(loc.clues) || 0) === 0 && !state.flags.rt51034 ? null : '此处仍有线索或已用过'; },
      use: function (state, inv) { state.flags.rt51034 = true; H.drawEncounter(state, Math.random, inv); return { text: '抽取毕晓普河底下的遭遇卡' }; } } },
    '51035': { kind: 'investigateSuccess', note: '调查成功受 1 伤害', fn: function (state, inv) { H.takeDamage(state, inv, 1); },
      action: { label: '火灾废墟：无线索时抽底下遭遇（每场一次）', cost: 0,
        can: function (state, inv, loc) { return (Number(loc.clues) || 0) === 0 && !state.flags.rt51035 ? null : '此处仍有线索或已用过'; },
        use: function (state, inv) { state.flags.rt51035 = true; H.drawEncounter(state, Math.random, inv); return { text: '抽取火灾废墟底下的遭遇卡' }; } } },
    '51036': { kind: 'enter', note: '揭示获得 2 资源', enter: function (state, inv) { addRes(inv, 2); },
      action: { label: '奥斯本杂货店：无线索时抽底下遭遇（每场一次）', cost: 0,
        can: function (state, inv, loc) { return (Number(loc.clues) || 0) === 0 && !state.flags.rt51036 ? null : '此处仍有线索或已用过'; },
        use: function (state, inv) { state.flags.rt51036 = true; H.drawEncounter(state, Math.random, inv); return { text: '抽取奥斯本杂货店底下的遭遇卡' }; } } },
    '51037': { kind: 'enter', note: '揭示抽绑架！诡计', enter: function (state, inv) {
      searchDrawCard(state, inv, '绑架！'); H.log(state, '自治教堂：检索绑架！诡计并抽取');
      state.flags.rt51037 = true;
    }, action: { label: '自治教堂：无线索时抽底下遭遇（每场一次）', cost: 0,
      can: function (state, inv, loc) { return (Number(loc.clues) || 0) === 0 && !state.flags.rt51037b ? null : '此处仍有线索或已用过'; },
      use: function (state, inv) { state.flags.rt51037b = true; H.drawEncounter(state, Math.random, inv); return { text: '抽取自治教堂底下的遭遇卡' }; } } },
    '51038': { kind: 'static', note: '芦苇屋不能打出支援',
      enter: function (state, inv) { if (!inv._rt51038) inv._rt51038 = !!inv.noAssets; inv.noAssets = true; },
      leave: function (state, inv) { if (inv._rt51038 !== undefined) { inv.noAssets = inv._rt51038; delete inv._rt51038; } },
      action: { label: '芦苇屋：无线索时抽底下遭遇（每场一次）', cost: 0,
        can: function (state, inv, loc) { return (Number(loc.clues) || 0) === 0 && !state.flags.rt51038c ? null : '此处仍有线索或已用过'; },
        use: function (state, inv) { state.flags.rt51038c = true; H.drawEncounter(state, Math.random, inv); return { text: '抽取芦苇屋底下的遭遇卡' }; } } },
    '51039': { kind: 'on', on: { clueGained: function (state, p) {
      searchDrawCard(state, p.inv, '百口之物的仆人'); H.log(state, '学校：发现线索后检索百口之物的仆人');
    } }, action: { label: '学校：无线索时抽底下遭遇（每场一次）', cost: 0,
      can: function (state, inv, loc) { return (Number(loc.clues) || 0) === 0 && !state.flags.rt51039 ? null : '此处仍有线索或已用过'; },
      use: function (state, inv) { state.flags.rt51039 = true; H.drawEncounter(state, Math.random, inv); return { text: '抽取学校底下的遭遇卡' }; } } },
    '51048': { kind: 'on', on: { clueGained: function (state, p, loc) {
      var n = Math.max(1, Number(p.amount) || 1);
      p.inv.clues = Math.max(0, (Number(p.inv.clues) || 0) - n);
      for (var i = 0; i < n; i++) placePool(state, loc, ['02285', '02286', '02287', '02288', '51050']);
      H.log(state, '山脚：花费 ' + n + ' 个线索，随机放置 ' + n + ' 个分岔路地点');
    } }, resign: true },
    '51049': { kind: 'on', on: { clueGained: function (state, p, loc) {
      var n = Math.max(1, Number(p.amount) || 1);
      p.inv.clues = Math.max(0, (Number(p.inv.clues) || 0) - n);
      for (var i = 0; i < n; i++) placePool(state, loc, ['02289', '02290', '02291', '02292', '51051']);
      H.log(state, '上山道路：花费 ' + n + ' 个线索，随机放置 ' + n + ' 个迷幻小路地点');
    } } },
    '51050': { kind: 'enterTest', note: '揭示废弃营地后按已用行动失去资源', test: function (state, inv) {
      var used = Math.max(0, 3 - (Number(inv.actions) || 0));
      H.loseResources(state, inv, used * 2);
    } },
    '51051': { kind: 'enter', note: '揭示时仍有至少 2 行动则议程放 1 毁灭', enter: function (state, inv) {
      if ((Number(inv.actions) || 0) >= 2) H.addDoom(state, 1);
    } },
    '51057': { kind: 'static', note: '彼端领域：离开检定与犹格限制由 51053 安装函数处理' },
    '51058': { kind: 'static', note: '离开后的恐惧/弃地点选择由 51053 安装函数处理' },
    '51059': { kind: 'static', note: '本地检定失败后的选择由 51053 安装函数处理' },
    '51060': { kind: 'static', note: '回合结束的抽牌/洗回选择由 51053 安装函数处理' },

    /* ---------------- 卡城 ---------------- */
    '52018': { kind: 'enter', note: '揭示：洗回遭遇弃牌堆，秘密加入 2 张隐私卡', enter: function (state, inv) {
      if (state.encounter && state.encounter.discard && state.encounter.discard.length) {
        state.encounter.deck = (state.encounter.deck || []).concat(state.encounter.discard.splice(0));
      }
      inv.privacy = (Number(inv.privacy) || 0) + 2;
      H.log(state, '剧院休息室：秘密加入 2 张隐私卡（记为隐私标记）');
    } },
    '52019': { kind: 'investigateFail', note: '道具间隐藏值按恐惧降低；调查失败受 1 恐惧', fn: function (state, inv) { H.takeHorror(state, inv, 1); },
      shroudMod: function (state, inv, loc, base) { return base - (Number(inv.horror) || 0); } },
    '52029': { kind: 'action', label: '宁静的走廊：全场已揭示且无线索时放 1/人线索', cost: 1,
      can: function (state, inv, loc) {
        var all = Object.keys(state.locations).every(function (id) { return state.locations[id].inPlay !== false && state.locations[id].revealed; });
        var none = Object.keys(state.locations).every(function (id) { return (Number(state.locations[id].clues) || 0) === 0; });
        return all && none ? null : '必须全场已揭示且没有线索';
      },
      use: function (state, inv, loc) { loc.clues = (Number(loc.clues) || 0) + Math.max(1, H.livingPlayers(state).length); return { text: '在宁静的走廊放置 1/人线索' }; } },
    '52030': { kind: 'static', note: '持有隐私卡时不能调查历史协会', blocked: true },
    '52031': { kind: 'loreTest', note: '有异教徒时隐藏值 -3；符号把 1 线索移到异教徒', shroudMod: function (state, inv, loc, base) {
      return base - (enemyInPlay(state, /异教徒/) ? 3 : 0);
    }, fn: function (state, inv, loc, p) {
      var e = enemyInPlay(state, /异教徒/);
      if (e && /skull|cultist|tablet|elder_thing|auto/.test(String(p.token || '')) && (Number(loc.clues) || 0) > 0) {
        loc.clues -= 1; e.clues = (Number(e.clues) || 0) + 1;
      }
    } },
    '52032': { kind: 'on', on: { discoverClue: function (state, p, loc) { if (loc.clues === 0) return; H.log(state, '历史协会：发现线索后逐张抽取遭遇'); } },
      fn: function (state, inv, loc, p) { if (loc.clues === 0) H.drawEncounter(state, Math.random, inv); } },
    '52041': { kind: 'on', on: { clueGained: function (state, p) {
      var n = Number(p.amount) || 1, icons = 0;
      while (icons < n && (p.inv.hand || []).length) {
        var id = p.inv.hand[0]; p.inv.hand.shift(); p.inv.discard.push(id);
        icons += Number((E.CARDS[id] || {}).willpowerIcons) || 1;
      }
      if (icons < n) H.takeHorror(state, p.inv, 1);
    } } },
    '52042': { kind: 'action', label: '大木偶剧场：花 5 资源增减密谋毁灭（团队每场一次）', cost: 1,
      can: function (state) { return state.flags.rt52042 ? '本能力已经使用过' : null; },
      use: function (state, inv) {
        if ((Number(inv.resources) || 0) < 5) return { ok: false, msg: '需要 5 资源' };
        if (!once(state, 'rt52042')) return { ok: false, msg: '本能力已经使用过' };
        spendRes(inv, 5);
        if ((Number(state.agenda.doom) || 0) > 0) state.agenda.doom -= 1; else state.agenda.doom += 1;
        return { text: '花 5 资源：密谋毁灭 ' + state.agenda.doom };
      } },
    '52043': { kind: 'on', on: { enemyMoved: function (state, p, loc) {
      if (p.to === loc.id) { p.enemy.horror = (Number(p.enemy.horror) || 0) + 1; p.enemy._rtHorrorRound = state.round; H.log(state, p.enemy.name + ' 进入公墓，恐惧值 +1'); }
    } } },
    '52044': { kind: 'swapStats', note: '圣马丁运河：战斗与敏捷互换' },
    '52045': { kind: 'enemyBuff', note: '巴黎圣母院：本地敌人 +1 攻击、-1 躲避', fight: 1, evade: -1,
      evadeExtra: function (state, inv, p) { if (p.by >= 3 && !state.flags.rt52045) { state.flags.rt52045 = true; inv.actions += 1; H.log(state, '巴黎圣母院：额外获得 1 行动'); } } },
    '52046': { kind: 'enter', note: '有拜亚基时揭示标记，符号则全部重整移动到公园', enter: function (state, inv, loc) {
      var bs = (state.enemies || []).filter(function (e) { return e.health > 0 && /拜亚基/.test(e.name || ''); });
      if (!bs.length) return;
      var tok = H.revealChaosTokens(state, 1, Math.random)[0];
      if (/skull|cultist|tablet|elder_thing|auto/.test(String(tok || ''))) {
        bs.forEach(function (e) { e.exhausted = false; e.location = loc.id; });
        H.log(state, '卢森堡公园：所有拜亚基重整并移动到公园');
      }
    } },
    '52049': { kind: 'action', label: '秘密通道：黑玛瑙扣环开启通道', cost: 1,
      can: function (state, inv) { return (inv.assets || []).some(function (id) { return /黑玛瑙/.test((E.CARDS[id] || {}).name || ''); }) ? null : '你没有黑玛瑙扣环'; },
      use: function (state, inv, loc) {
        var deck = state.flags.pmDeck || []; var id = deck.shift(); state.flags.pmDeck = deck;
        if (!id) return { ok: false, msg: '地下墓穴牌库空了' };
        var l = state.locations[id]; if (l) { l.inPlay = true; l.revealed = true; link(state, loc.id, id); }
        return { text: '开启通道，揭示 ' + (l ? l.name : id) };
      },
      enter: function (state, inv, loc) {
        var deck = state.flags.pmDeck || []; var id = deck.shift(); state.flags.pmDeck = deck;
        if (id && state.locations[id]) { state.locations[id].inPlay = true; state.locations[id].revealed = true; link(state, loc.id, id); }
      } },
    '52050': { kind: 'enter', note: '揭示放 4 张地下墓穴；轮末生成畸形骸骨', enter: function (state, inv, loc) {
      var deck = state.flags.pmDeck || [];
      for (var i = 0; i < 4; i++) { var id = deck.shift(); if (id && state.locations[id]) { state.locations[id].inPlay = true; state.locations[id].revealed = true; link(state, loc.id, id); } }
      state.flags.pmDeck = deck;
    }, on: { roundEnd: function (state, p, loc) { spawn(state, 'oa_e_52048_52053', loc.id); H.log(state, '骸骨堆：畸形骸骨生成'); } } },
    '52051': { kind: 'enter', note: '揭示放 1 张地下墓穴；成功调查可揭示任意地下墓穴', enter: function (state, inv, loc) {
      var deck = state.flags.pmDeck || []; var id = deck.shift(); state.flags.pmDeck = deck;
      if (id && state.locations[id]) { state.locations[id].inPlay = true; state.locations[id].revealed = true; link(state, loc.id, id); }
    }, action: { label: '研究站点：成功调查后揭示任意地下墓穴（每场一次）', cost: 0,
      can: function (state) { return state.flags.rt52051 ? '本能力已经使用过' : null; },
      use: function (state, inv, loc) { once(state, 'rt52051'); var r = revealOneUnrevealed(state, loc); return { text: r ? '揭示 ' + r.name : '没有可揭示的地下墓穴' }; } } },
    '52052': { kind: 'enter', note: '揭示放 1 张地下墓穴到最远地点并放 1 恐惧', enter: function (state, inv, loc) {
      var deck = state.flags.pmDeck || []; var id = deck.shift(); state.flags.pmDeck = deck;
      if (id && state.locations[id]) { var l = state.locations[id]; l.inPlay = true; l.revealed = true; l.doom = 1; link(state, loc.id, id); }
    } },
    '52055': { kind: 'action', label: '回廊：无线索时谈判意志/智力(4)取塔楼钥匙', cost: 1,
      can: function (state, inv, loc) { return (Number(loc.clues) || 0) === 0 ? null : '回廊仍有线索'; },
      use: function (state, inv) { test(state, inv, 'will', 4, function (ok, diff) { if (!ok) test(state, inv, 'int', 4, function (ok2) { if (ok2) state.flags.rtTowerKey = true; }); else state.flags.rtTowerKey = true; }); return { text: '谈判检定塔楼的钥匙' }; } },
    '52056': { kind: 'action', label: '骑士大厅：无线索时谈判战斗/敏捷(3)找到向导', cost: 1,
      can: function (state, inv, loc) { return (Number(loc.clues) || 0) === 0 ? null : '骑士大厅仍有线索'; },
      use: function (state, inv) { test(state, inv, 'combat', 3, function (ok) { if (ok) state.flags.rtGuide = true; else test(state, inv, 'agi', 3, function (ok2) { if (ok2) state.flags.rtGuide = true; }); }); return { text: '谈判寻找向导' }; } },
    '52060': { kind: 'static', note: '哈斯塔生命高于 2/人时王之宫殿不能翻面' },
    '52061': { kind: 'willZero', note: '你的内心深处：意志基础值设为 0' },
    '52062': { kind: 'static', note: '哈斯塔不能离开王座之间、不能横置、不能趁乱攻击' },
    '52063': { kind: 'static', note: '哈斯塔移动时视与沃德剧院舞台连接；本地不能攻击哈斯塔' },

    /* ---------------- TFA ---------------- */
    '53019': { kind: 'static', note: '入口火把能力由 04344 章节地点能力实现', resign: true, anyLocation: true },
    '53020': supplyAction('封印通道：埃兹特里之钥开启时间石室（每场一次）', 'eztli', function (state, inv, loc) {
      if (!once(state, 'rt53020')) return { ok: false, msg: '本能力已经使用过' };
      reveal(state, ['时间石室']); link(state, loc.id, Object.keys(state.locations).find(function (id) { return /时间石室/.test(state.locations[id].name); }));
      if (state.act.stage === 1) H.advanceAct(state, { stage: 2 });
      return { text: '用埃兹特里之钥开启时间石室' };
    }),
    '53021': supplyAction('彩砖石室：供奉净水，移除 1 毁灭（每场一次）', 'water', function (state, inv) {
      if (!once(state, 'rt53021')) return { ok: false, msg: '本能力已经使用过' };
      var ids = Object.keys(state.locations).filter(function (id) { return (Number(state.locations[id].doom) || 0) > 0; });
      if (ids.length) state.locations[ids[0]].doom -= 1;
      else if ((Number(state.agenda.doom) || 0) > 0) state.agenda.doom -= 1;
      return { text: '供奉净水，移除 1 个毁灭标记' };
    }),
    '53022': supplyAction('古代墓穴：绳索移动到连接数不超过 3 的已揭示地点（每轮一次）', 'rope', function (state, inv, loc) {
      var dest = Object.keys(state.locations).filter(function (id) { var l = state.locations[id]; return id !== loc.id && l.revealed && (l.links || []).length <= 3; })[0];
      if (!dest) return { ok: false, msg: '没有合适地点' };
      H.moveInvestigator(state, inv, dest); link(state, loc.id, dest);
      return { text: '用绳索移动到 ' + state.locations[dest].name };
    }),
    '53023': { kind: 'action', label: '王座大厅：无线索/毁灭时记录神秘权杖（每场一次）', cost: 1,
      can: function (state, inv, loc) { return (!(Number(loc.clues) || 0) && !(Number(loc.doom) || 0) && !state.flags.rt53023) ? null : '条件不满足或已用过'; },
      use: function (state, inv) { once(state, 'rt53023'); state.flags.rtScepter = true; return { text: '记录“神秘权杖”' }; } },
    '53024': { kind: 'enter', note: '探索进入蛇洞时生成 1/人蝮蛇（最多 3，有双筒望远镜可不移动）', enter: function (state, inv, loc) {
      var n = Math.min(3, Math.max(1, H.livingPlayers(state).length));
      for (var i = 0; i < n; i++) spawn(state, 'tfaPitViper', loc.id);
      if (supply(state, inv, 'binoculars')) { var prev = state.flags.rt53024Prev; if (prev) H.moveInvestigator(state, inv, prev); }
    } },
    '53025': { kind: 'enter', note: '古代石厅入场带 1/人毁灭；行动翻回线索', enter: function (state, inv, loc) { loc.doom = (Number(loc.doom) || 0) + Math.max(1, H.livingPlayers(state).length); },
      action: { label: '古代石厅：把 1 个毁灭翻成线索', cost: 1, can: function (state, inv, loc) { return (Number(loc.doom) || 0) > 0 ? null : '没有毁灭标记'; },
        use: function (state, inv, loc) { loc.doom -= 1; loc.clues = (Number(loc.clues) || 0) + 1; return { text: '1 个毁灭翻成线索' }; } } },
    '53026': supplyAction('华美石室：地图且无线索时失去复仇 1、获得胜利 1（每场一次）', 'map', function (state, inv, loc) {
      if ((Number(loc.clues) || 0) > 0) return { ok: false, msg: '华美石室仍有线索' };
      if (!once(state, 'rt53026')) return { ok: false, msg: '本能力已经使用过' };
      loc.noVengeance = true; loc.victory = 1;
      return { text: '华美石室失去复仇 1，获得胜利 1' };
    }),
    '53027': { kind: 'enter', note: '时间石室入场：附属古代遗物并放 1 毁灭', enter: function (state, inv, loc) {
      loc.doom = (Number(loc.doom) || 0) + 1;
      state.storyAssets = state.storyAssets || [];
      state.storyAssets.push({ key: 'ancient_relic', name: '古代遗物', location: loc.id, controller: null });
    } },
    '53029b': supplyAction('黑斯廷斯庄园：划掉药品，发现所有线索', 'medicine', function (state, inv, loc) {
      if (!once(state, 'rt53029b')) return { ok: false, msg: '药品已经用过' };
      var n = Number(loc.clues) || 0; loc.clues = 0; clue(state, inv, n);
      return { text: '划掉药品，发现 ' + n + ' 个线索' };
    }),
    '53034b': { kind: 'enter', note: '装货码头：4 资源，推进场景 3g；轮末移除 1 资源', enter: function (state, inv, loc) {
      loc.resources = 4; loc.cluesLocked = true;
      if (Number(state.act.stage) < 3) H.advanceAct(state, { stage: 3 });
    }, on: { roundEnd: function (state, p, loc) { if ((Number(loc.resources) || 0) > 0) loc.resources -= 1; } } },
    '53039': { kind: 'investigateSuccess', note: '成功调查后探索牌库顶放上方替换', fn: function (state, inv, loc) { exploreTop(state, inv, 1); } },
    '53040': { kind: 'action', label: '大都会教堂：受 1 恐惧取 2 资源；10 资源可探索', cost: 1,
      use: function (state, inv) {
        if ((Number(inv.resources) || 0) >= 10) { exploreTop(state, inv, 1); return { text: '花 10 资源探索牌库顶' }; }
        H.takeHorror(state, inv, 1); addRes(inv, 2); return { text: '受 1 恐惧，获得 2 资源' };
      } },
    '53041': { kind: 'action', label: '查普尔特佩克公园：敏捷(3)探索', cost: 1,
      use: function (state, inv) { test(state, inv, 'agi', 3, function (ok) { if (ok) exploreTop(state, inv, 1); }); return { text: '敏捷检定探索' }; },
      on: { testResolved: function (state, p) { if (p.success === false && p.stat === 'agi') H.takeDamage(state, p.inv, 1); } } },
    '53042': { kind: 'action', label: '索卡洛广场：弃技能图标合计 4 张手牌后探索', cost: 1,
      can: function (state, inv) { return (inv.hand || []).length >= 2 ? null : '手牌不足'; },
      use: function (state, inv) { var icons = 0; while (icons < 4 && (inv.hand || []).length) { var id = inv.hand.shift(); inv.discard.push(id); icons += Number((E.CARDS[id] || {}).skillIcons) || 1; } exploreTop(state, inv, 1); return { text: '弃掉合计 ' + icons + ' 图标的牌并探索' }; } },
    '53043': { kind: 'on', on: { evade: function (state, p) { if (p.success) exploreTop(state, p.inv, 1); }, enemyDamaged: function (state, p) { if (p.enemy.health <= 0) exploreTop(state, p.inv, 1); } } },
    '53044': { kind: 'static', note: '科约阿坎区不能治愈伤害/恐惧', noHeal: true,
      action: { label: '科约阿坎区：5 点伤害/恐惧以上时探索', cost: 1,
        can: function (state, inv) { return ((Number(inv.damage) || 0) + (Number(inv.horror) || 0)) >= 5 ? null : '伤害和恐惧不足 5'; },
        use: function (state, inv) { exploreTop(state, inv, 1); return { text: '探索牌库顶' }; } } },
    '53049': { kind: 'action', label: '昆扬遗迹：指南针取 2 线索（每场一次）', cost: 2,
      can: function (state, inv) { return supply(state, inv, 'compass') && !state.flags.rt53049 ? null : '没有指南针或已用过'; },
      use: function (state, inv) { once(state, 'rt53049'); clue(state, inv, 2); return { text: '用指南针发现 2 个线索' }; } },
    '53050': supplyAction('地下沼泽：水壶放 1 毁灭并记录黏液团（每场一次）', 'water', function (state, inv, loc) {
      loc.doom = (Number(loc.doom) || 0) + 1; state.flags.rtSlime = true;
      return { text: '放置 1 毁灭，记录“黏液团”' };
    }),
    '53051': { kind: 'on', on: {
      clueGained: function (state, p, loc) {
        if (loc.clues === 0 && !H.livingPlayers(state).some(function (x) { return x.location === loc.id && supply(state, x, 'torch'); })) {
          loc.doom = (Number(loc.doom) || 0) + 1; H.log(state, '钻地魔虫深渊：最后线索被发现且没人带火把，放 1 毁灭');
        }
      },
      investigate: function (state, p, loc) {
        if (p.success === false && !supply(state, p.inv, 'knife')) {
          p.inv.actions = 0; H.log(state, '地下沼泽：没有折叠小刀，失去所有剩余行动');
        }
      }
    } },
    '53052': { kind: 'action', label: '险恶坡道：鹤嘴锄降低隐藏值 2（每场 3 次）', cost: 1,
      can: function (state, inv) { return supply(state, inv, 'pickaxe') && (state.flags.rt53052 || 0) < 3 ? null : '没有鹤嘴锄或次数用尽'; },
      use: function (state, inv, loc) { state.flags.rt53052 = (state.flags.rt53052 || 0) + 1; loc.shroud = Math.max(0, (Number(loc.shroud) || 0) - 2); return { text: '隐藏值降低 2' }; } },
    '53055': { kind: 'action', label: '纳克特廊道：弃 1 手牌移到另一廊道（每回合一次）', cost: 0,
      can: function (state, inv) { return (inv.hand || []).length && !inv._rt53055 ? null : '没有手牌或本回合已用'; },
      use: function (state, inv, loc) { var dest = Object.keys(state.locations).find(function (id) { return id !== loc.id && /纳克特廊道/.test(state.locations[id].name); }); if (!dest) return { ok: false, msg: '没有另一段廊道' }; inv.discard.push(inv.hand.pop()); inv._rt53055 = true; H.moveInvestigator(state, inv, dest); return { text: '弃 1 张手牌并移动到另一段廊道' }; } },
    '53056': { kind: 'action', label: '巨石密库：弃所有非弱点手牌；无手牌记录知识；花 2 行动补到 5 张', cost: 1,
      use: function (state, inv) {
        if ((inv.hand || []).length && (Number(inv.resources) || 0) >= 0) {
          var keep = []; inv.hand.forEach(function (id) { if ((E.CARDS[id] || {}).weakness) keep.push(id); else inv.discard.push(id); });
          inv.hand = keep; if (!keep.length) state.flags.rtEarthKnowledge = true;
          return { text: '弃掉所有非弱点手牌' + (keep.length ? '' : '，记录“阅读了关于地球的知识”') };
        }
        if ((inv.hand || []).length < 5) { H.drawCards(state, inv, 5 - inv.hand.length); return { text: '抽取到 5 张手牌' }; }
        return { ok: false, msg: '手牌已满' };
      } },
    '53057': { kind: 'static', note: '异星培育所：手牌上限 -2', handPenalty: 2,
      action: { label: '异星培育所：意志1→敏捷2→智力3 连锁', cost: 1,
        use: function (state, inv) {
          test(state, inv, 'will', 1, function (a) { if (!a) return; test(state, inv, 'agi', 2, function (b) { if (!b) return; test(state, inv, 'int', 3, function (c) { if (c) state.flags.rtSample = true; }); }); });
          return { text: '开始连锁检定' };
        } } },
    '53062': { kind: 'enter', note: '进入后放 1 毁灭并查看牌库顶可弃', enter: function (state, inv, loc) { loc.doom = (Number(loc.doom) || 0) + 1; if ((inv.deck || []).length) inv.discard.push(inv.deck.shift()); } },
    '53063': { kind: 'on', on: { mythosPhaseEnd: function (state, p, loc) { loc.doom = (Number(loc.doom) || 0) + 1; } },
      shroudMod: function (state, inv, loc, base) { return base - 2 * (Number(loc.doom) || 0); } },
    '53064': { kind: 'enter', note: '极北之地：封印长老标记', enter: function (state, inv, loc) { H.sealChaosToken(state, 'elder_sign', { scenario: state.scenario, targetId: loc.id }); } },

    /* ---------------- TCU ---------------- */
    '54019': { kind: 'action', label: '女巫作祟之林：受 1 伤害/恐惧治疗另一片林地（每轮一次）', cost: 0,
      can: function (state, inv) { return !state.flags.rt54019 ? null : '本回合已用过'; },
      use: function (state, inv, loc) { var other = H.livingPlayers(state).find(function (p) { return p !== inv && /女巫作祟之林/.test((state.locations[p.location] || {}).name || ''); }); if (!other) return { ok: false, msg: '另一片林地没有调查员' }; H.takeDamage(state, inv, 1, { direct: true }); H.takeHorror(state, inv, 1, { direct: true }); heal(other, 1, 1); state.flags.rt54019 = true; return { text: '治疗 ' + other.name + ' 1 伤害 1 恐惧' }; } },
    '54020': { kind: 'on', on: { clueGained: function (state, p, loc) { if (loc.clues === 0) H.drawEncounter(state, Math.random, p.inv); } } },
    '54021': { kind: 'static', note: '本地重整女巫敌人攻击每位调查员且不横置' },
    '54022': { kind: 'static', note: '本地不能取消/忽略效果，遭遇获得险境' },
    '54023': { kind: 'investigateSuccess', note: '成功调查按超过难度弃遭遇牌；牌库耗尽本地受 2 伤害', fn: function (state, inv, loc, p) {
      var n = Math.max(0, Number(p && p.diff) || 0);
      for (var i = 0; i < n && state.encounter && state.encounter.deck.length; i++) state.encounter.discard.push(state.encounter.deck.pop());
      if (!state.encounter || !state.encounter.deck.length) { H.livingPlayers(state).filter(function (x) { return x.location === loc.id; }).forEach(function (x) { H.takeDamage(state, x, 2); }); }
    } },
    '54027': { kind: 'action', label: '酒窖：弃遭遇至怪物敌人，放场外并取 2 线索（每场一次）', cost: 1,
      can: function (state) { return state.flags.rt54027 ? '本能力已经使用过' : null; },
      use: function (state, inv) { if (!once(state, 'rt54027')) return { ok: false, msg: '本能力已经使用过' }; for (var i = 0; i < 20 && state.encounter.deck.length; i++) { var c = state.encounter.deck.pop(); if (c && /怪物/.test(String(c.traits || c.type || ''))) { state.encounterSetAside = state.encounterSetAside || []; state.encounterSetAside.push(c); break; } state.encounter.discard.push(c); } clue(state, inv, 2); return { text: '弃到怪物敌人并放到场外，获得 2 线索' }; } },
    '54028': { kind: 'investigateSuccess', note: '成功调查额外发现 1 线索或移除异教徒毁灭；闹鬼放毁灭或受恐惧', fn: function (state, inv) {
      var cult = enemyInPlay(state, /银暮秘社/); if (cult && (Number(cult.doom) || 0) > 0) cult.doom -= 1; else clue(state, inv, 1);
    }, haunted: function (state, inv) { var cult = enemyInPlay(state, /银暮秘社/); if (cult) cult.doom = (Number(cult.doom) || 0) + 1; else H.takeHorror(state, inv, 1); } },
    '54030': { kind: 'enterTest', note: '揭示拉莱耶神庙意志(3)，失败抽遭遇且低 3 点获得涌动', test: function (state, inv) { test(state, inv, 'will', 3, function (ok, diff) { if (!ok) { H.drawEncounter(state, Math.random, inv); if (Number(diff) >= 3) state._rtPendingSurge = true; } }); } },
    '54031': { kind: 'action', label: '普莱斯庄园：战斗(5)移除那赫卜 1 毁灭（每场一次成功）', cost: 1,
      can: function (state) { return state.flags.rt54031 ? '已经成功过一次' : null; },
      use: function (state, inv) { test(state, inv, 'combat', 5, function (ok) { if (ok) { state.flags.rt54031 = true; var nah = enemyInPlay(state, /那赫卜/); if (nah) nah.doom = Math.max(0, (Number(nah.doom) || 0) - 1); else state.flags.rtNahabDoom = Math.max(0, (state.flags.rtNahabDoom || 0) - 1); } }); return { text: '检定战斗(5)推倒雕像' }; },
      haunted: function (state, inv) { var nah = enemyInPlay(state, /那赫卜/); if (nah) nah.doom = (Number(nah.doom) || 0) + 1; else state.flags.rtNahabDoom = (state.flags.rtNahabDoom || 0) + 1; } },
    '54032': { kind: 'action', label: '第九区：用敏捷调查，成功后移到异次元地点', cost: 1,
      use: function (state, inv, loc) { var n = Number(loc.clues) || 0; test(state, inv, 'agi', Number(loc.shroud) || 2, function (ok) { if (ok && n) { loc.clues = Math.max(0, loc.clues - 1); clue(state, inv, 1); var dest = Object.keys(state.locations).find(function (id) { return /异次元/.test((state.locations[id].traits || '')); }); if (dest) H.moveInvestigator(state, inv, dest); } }); return { text: '用敏捷调查第九区' }; },
      haunted: function (state, inv) { inv._rtNoLeaveRound = state.round; } },
    '54033': { kind: 'action', label: '埃勃拉图书馆：意志(5)对那赫卜造成 3 伤害（每场一次成功）', cost: 1,
      can: function (state) { return state.flags.rt54033 ? '已经成功过一次' : null; },
      use: function (state, inv) { test(state, inv, 'will', 5, function (ok) { if (ok) { state.flags.rt54033 = true; var nah = enemyInPlay(state, /那赫卜/); if (nah) H.damageEnemy(state, nah, 3, inv); else state.flags.rtNahabDamage = (state.flags.rtNahabDamage || 0) + 3; } }); return { text: '检定意志(5)搜寻奥术知识' }; } },
    '54037': { kind: 'resignOnly', note: '绞刑者河：撤退', resign: true },
    '54037b': { kind: 'resignOnly', note: '绞刑者河：撤退；闹鬼放 1 线索', resign: true,
      haunted: function (state, inv, loc) { loc.clues = (Number(loc.clues) || 0) + 1; } },
    '54043': { kind: 'enter', note: '揭示机密室和藏书室；共同花 1/人线索开秘密通道', enter: function (state) { reveal(state, ['机密室', '藏书室']); },
      action: { label: '休息室：共同花 1/人线索揭示秘密通道', cost: 1,
        use: function (state, inv, loc) { var need = Math.max(1, H.livingPlayers(state).length); var total = H.livingPlayers(state).reduce(function (s, p) { return s + (Number(p.clues) || 0); }, 0); if (total < need) return { ok: false, msg: '全队线索不足 ' + need }; var left = need; H.livingPlayers(state).forEach(function (p) { var x = Math.min(left, Number(p.clues) || 0); p.clues -= x; left -= x; }); reveal(state, ['秘密通道']); return { text: '共同花费 ' + need + ' 线索，秘密通道入场' }; } } },
    '54044': { kind: 'enter', note: '揭示随机 1 把钥匙放本地点；持颅骨钥匙时与秘社地下墓穴连接', enter: function (state) { var free = allKeys(state).filter(function (k) { return !k.holder && !k.location && !k.enemyId; })[0]; if (free) free.location = Object.keys(state.locations).find(function (id) { return /遗物储藏室/.test(state.locations[id].name); }) || null; } },
    '54045': { kind: 'action', label: '隐秘档案室：选择钥匙检定意志/智力(8)，难度按异教徒减', cost: 1,
      can: function (state) { return allKeys(state).length ? null : '场上没有钥匙'; },
      use: function (state, inv) { var cult = (state.enemies || []).filter(function (e) { return e.health > 0 && /银暮秘社/.test(e.name || ''); }).length; var diff = Math.max(1, 8 - cult); test(state, inv, 'will', diff, function (ok) { if (!ok) return test(state, inv, 'int', diff, function (ok2) { if (ok2) swapKeys(state); }); swapKeys(state); }); return { text: '检定钥匙（难度 ' + diff + '）' }; } },
    '54050': { kind: 'action', label: '法兰西山：把裂口移到当前场景，意志(X)失败受恐惧', cost: 1,
      use: function (state, inv, loc) { var n = moveBreach(state, loc.id, inv.location, Number(loc.breaches) || 0); test(state, inv, 'will', Math.max(0, n), function (ok, diff) { if (!ok) H.takeHorror(state, inv, Math.max(1, Number(diff) || 1)); }); return { text: '移动 ' + n + ' 个裂口' }; } },
    '54051': { kind: 'action', label: '河岸城：把裂口移到当前场景，智力(X+1)失败受伤/恐惧', cost: 1,
      use: function (state, inv, loc) { var n = moveBreach(state, loc.id, inv.location, Number(loc.breaches) || 0); test(state, inv, 'int', n + 1, function (ok, diff) { if (!ok) { H.takeDamage(state, inv, Math.max(1, Number(diff) || 1)); H.takeHorror(state, inv, 1); } }); return { text: '移动 ' + n + ' 个裂口' }; } },
    '54052': { kind: 'action', label: '南区：躲避场上/弃牌堆敌人；成功把裂口移入当前场景', cost: 1,
      use: function (state, inv, loc) { var e = (state.enemies || []).find(function (x) { return x.health > 0; }) || (state.encounter.discard || []).find(function (x) { return x.type === 'enemy'; }); if (!e) return { ok: false, msg: '没有可选敌人' }; test(state, inv, 'agi', Number(e.evade) || 2, function (ok) { if (ok) { var all = Number(loc.breaches) || 0; moveBreach(state, loc.id, inv.location, all); } else H.takeDamage(state, inv, 1); }); return { text: '躲避敌人' }; } },
    '54053': { kind: 'action', label: '住宅区：把裂口移到当前场景，敏捷(X)失败受伤', cost: 1,
      use: function (state, inv, loc) { var n = moveBreach(state, loc.id, inv.location, Number(loc.breaches) || 0); test(state, inv, 'agi', Math.max(0, n), function (ok, diff) { if (!ok) H.takeDamage(state, inv, Math.max(1, Number(diff) || 1)); }); return { text: '移动 ' + n + ' 个裂口' }; } },
    '54054': { kind: 'action', label: '南区教堂：2 行动移走所有裂口；另可撤退', cost: 2,
      use: function (state, inv, loc) { var n = moveBreach(state, loc.id, inv.location, Number(loc.breaches) || 0); return { text: '移动 ' + n + ' 个裂口' }; }, resign: true },
    '54055': { kind: 'action', label: '商人区：移动 1 个裂口，可花费支援标记追加', cost: 1,
      use: function (state, inv, loc) { var n = moveBreach(state, loc.id, inv.location, 1); return { text: '移动 ' + n + ' 个裂口' }; } },
    '54058': { kind: 'universe', note: '梦魇裂口：宇宙连接，移除虚空格子卡牌' },
    '54059': { kind: 'universe', note: '星际深渊：宇宙连接，不能花费线索' },
    '54060': { kind: 'universe', note: '曲折深壑：可不移动改为阿撒托斯放 1 毁灭；闹鬼受伤/恐惧',
      action: { label: '曲折深壑：不移动，改为放 1 毁灭', cost: 0,
        can: function (state, inv, loc) { return loc && loc.inPlay !== false ? null : '地点尚未在场'; },
        use: function (state, inv, loc) {
          state.flags = state.flags || {};
          state.flags.bbtDoom = (Number(state.flags.bbtDoom) || 0) + 1;
          H.log(state, '曲折深壑：不移动，改为在阿撒托斯上放 1 个毁灭标记（' + state.flags.bbtDoom + '/10）');
          return { text: '阿撒托斯获得 1 个毁灭标记' };
        } },
      haunted: function (state, inv) { H.takeDamage(state, inv, 1); H.takeHorror(state, inv, 1); } }
  };

  function swapKeys(state) {
    var ks = allKeys(state);
    if (ks.length < 2) return;
    var a = ks[0], b = ks[1], t = a.key; a.key = b.key; b.key = t;
    H.log(state, '隐秘档案室：交换两把钥匙');
  }

  Object.assign(BASE, SPECS);
  Object.keys(SPECS).forEach(function (k) { BASE[k]._extra = true; });
  E.returnToLocationSpecs = BASE;
  E.returnToLocationSpecCount = function () { return Object.keys(BASE).length; };

  function specFor(loc) { return loc && BASE[String(loc.returnToCardId || '')] || null; }
  function locFromPayload(state, p) {
    var l = p && p.location;
    if (typeof l === 'string') l = state.locations[l];
    if (l && l.id) return l;
    if (p && p.inv && state.locations[p.inv.location]) return state.locations[p.inv.location];
    if (p && p.enemy && state.locations[p.enemy.location]) return state.locations[p.enemy.location];
    if (p && p.to && state.locations[typeof p.to === 'string' ? p.to : p.to.id]) return state.locations[typeof p.to === 'string' ? p.to : p.to.id];
    return null;
  }
  var EVENTS = ['enterLocation', 'leaveLocation', 'investigate', 'discoverClue', 'clueGained',
    'testResolved', 'roundEnd', 'cardDrawn', 'doomPlaced', 'enemyMoved', 'enemyDefeated',
    'enemySpawned', 'playerTurnEnd', 'mythosPhaseEnd', 'turnStart', 'explore', 'evade',
    'enemyDamaged', 'agendaAdvanced', 'actAdvanced'];
  function wrap(sc, event) {
    var old = sc.hooks && sc.hooks[event];
    sc.hooks[event] = function (state, p) {
      if (old) old(state, p);
      if (!state || state.phase === 'ended') return;
      var loc = locFromPayload(state, p) || (p && p.enemy ? state.locations[p.enemy.location] : null);
      if (!loc && ['roundEnd', 'mythosPhaseEnd', 'doomPlaced', 'turnStart', 'agendaAdvanced', 'actAdvanced'].indexOf(event) >= 0) {
        Object.keys(state.locations || {}).forEach(function (id) {
          var l = state.locations[id], sp = specFor(l);
          if (sp && sp.on && sp.on[event]) {
            try { sp.on[event](state, p, l); } catch (e) { H.log(state, '重返地点全局钩子失败：' + l.name); }
          }
        });
        return;
      }
      var spec = specFor(loc);
      if (!spec) return;
      try {
        if (event === 'enterLocation') {
          if (spec._extra && spec.enter && ['action', 'on', 'resignOnly', 'enterChoice', 'swapStats', 'willZero', 'enemyBuff', 'universe', 'static', 'enter'].indexOf(spec.kind) >= 0) spec.enter(state, p.inv, loc, p);
          if (spec._extra && spec.kind === 'enterChoice') { loc.doom = (Number(loc.doom) || 0) + 1; }
        }
        if (event === 'investigate' && spec._extra) {
          if (spec.kind === 'investigateFail' && p && p.success === false && spec.fn) spec.fn(state, p.inv, loc, p);
          if (spec.kind === 'investigateSuccess' && p && p.success === true && spec.fn) spec.fn(state, p.inv, loc, p);
        }
        if (event === 'testResolved' && spec._extra) {
          if (spec.kind === 'testAnyFail' && p && p.success === false && p.inv && spec.fn) spec.fn(state, p.inv, loc, p);
          if (spec.kind === 'loreTest') spec.fn(state, p.inv, loc, p);
          if (spec.kind === 'enemyBuff' && spec.evadeExtra && p && p.inv && p.evade && p.success && p.by >= 3) spec.evadeExtra(state, p.inv, p);
        }
        if (spec.on && spec.on[event]) spec.on[event](state, p, loc);
      } catch (err) { H.log(state, '重返地点被动失败：' + (loc && loc.name)); }
    };
  }
  function installCardProps(sc, cardId, locId) {
    var loc = sc.locations[locId];
    if (!loc) return;
    if (cardId === '54022') loc.noCancel = true;
    if (cardId === '53044') loc.noHeal = true;
    if (cardId === '54021') loc.groupAttackTrait = '女巫';
    if (cardId === '54059') loc.noClueSpend = true;
    if (cardId === '52060') loc.flipBlockedByHastur = true;
    if (cardId === '52063') loc.hasturStageLinked = true;
    if (cardId === '54058' || cardId === '54059' || cardId === '54060') {
      loc.cosmos = true;
      loc.returnToCosmos = true;
    }
  }
  function installCosmosSetup(sc, key) {
    if (key !== 'oa_54056') return;
    var cosmosIds = Object.keys(sc.returnToLocationCards || {})
      .filter(function (cid) { return cid === '54058' || cid === '54059' || cid === '54060'; })
      .map(function (cid) { return sc.returnToLocationCards[cid]; });
    if (!cosmosIds.length) return;
    var oldSetup = sc.hooks && sc.hooks.setup;
    sc.hooks = sc.hooks || {};
    sc.hooks.setup = function (state, payload) {
      if (oldSetup) oldSetup(state, payload);
      state.flags = state.flags || {};
      state.flags.bbtCosmos = state.flags.bbtCosmos || [];
      cosmosIds.forEach(function (id) {
        var loc = state.locations[id];
        if (loc) { loc.inPlay = false; loc.revealed = false; loc.gx = null; loc.gy = null; loc.links = []; }
        if (state.flags.bbtCosmos.indexOf(id) < 0) state.flags.bbtCosmos.push(id);
      });
    };
  }
  function installActions(sc, key) {
    Object.keys(sc.returnToLocationCards || {}).forEach(function (cardId) {
      var locId = sc.returnToLocationCards[cardId], spec = BASE[cardId];
      if (!spec || !sc.locations[locId]) return;
      installCardProps(sc, cardId, locId);
      var a = spec.action || (spec.kind === 'action' ? spec : null);
      if (!a) return;
      sc.locationAbilities = sc.locationAbilities || {};
      var ids = spec.anyLocation ? Object.keys(sc.locations) : [locId];
      ids.forEach(function (targetId) {
      if (!sc.locations[targetId] || (sc.locationAbilities[targetId] && !spec._extra)) return;
      sc.locationAbilities[targetId] = {
        label: a.label || spec.note || '重返地点行动',
        cost: a.cost == null ? 1 : a.cost,
        can: function (state, inv, loc) {
          if (a.onceRound && inv._rtRoundUsed && inv._rtRoundUsed[cardId] === state.round) return '本轮已经使用过';
          if (a.can) return a.can(state, inv, loc || state.locations[targetId]);
          return null;
        },
        use: function (state, inv, loc, rng) {
          if (a.onceRound) { inv._rtRoundUsed = inv._rtRoundUsed || {}; if (inv._rtRoundUsed[cardId] === state.round) return { ok: false, msg: '本轮已经使用过' }; inv._rtRoundUsed[cardId] = state.round; }
          return a.use(state, inv, loc || state.locations[targetId], rng);
        }
      };
      });
    });
    var resignIds = Object.keys(sc.returnToLocationCards || {}).filter(function (cid) { return BASE[cid] && BASE[cid].resign; });
    if (resignIds.length) {
      sc.resignAt = sc.resignAt || [];
      resignIds.forEach(function (cid) { var id = sc.returnToLocationCards[cid]; if (sc.resignAt.indexOf(id) < 0) sc.resignAt.push(id); });
    }
  }
  function installMods(sc) {
    var oldShroud = sc.shroudModifier;
    sc.shroudModifier = function (state, inv, loc, shroud) {
      var n = oldShroud ? Number(oldShroud(state, inv, loc, shroud)) : shroud;
      var spec = specFor(loc);
      if (spec && spec.shroudMod) n = spec.shroudMod(state, inv, loc, n);
      if (spec && spec.kind === 'enemyBuff') n = n;
      return n;
    };
    var oldStat = sc.statModifier;
    sc.statModifier = function (state, inv, key) {
      var n = oldStat ? Number(oldStat(state, inv, key)) : 0;
      var loc = state.locations[inv.location], spec = specFor(loc);
      if (spec && spec.kind === 'swapStats') {
        if (key === 'combat') n += (Number(inv.stats.agi) || 0) - (Number(inv.stats.combat) || 0);
        if (key === 'agi') n += (Number(inv.stats.combat) || 0) - (Number(inv.stats.agi) || 0);
      }
      if (spec && spec.kind === 'willZero' && key === 'will') n -= Number(inv.stats.will) || 0;
      return n;
    };
    var oldLimit = sc.handLimitFor;
    sc.handLimitFor = function (state, inv) {
      var n = oldLimit ? Number(oldLimit(state, inv)) : 8;
      var loc = state.locations[inv.location], spec = specFor(loc);
      if (spec && spec.handPenalty) n -= spec.handPenalty;
      return n;
    };
    var oldBlocked = sc.investigateBlocked;
    sc.investigateBlocked = function (state, inv, loc) {
      var why = oldBlocked ? oldBlocked(state, inv, loc) : null;
      if (why) return why;
      var spec = specFor(loc);
      if (spec && loc.returnToCardId === '52030' && (Number(inv.privacy) || 0) > 0) return '你手牌中有隐私卡，不能调查历史协会';
      return null;
    };
    var oldH = sc.hooks && sc.hooks.leaveLocation;
    sc.hooks.leaveLocation = function (state, p) {
      if (oldH) oldH(state, p);
      var loc = state.locations[p.from], spec = specFor(loc);
      if (spec && spec.kind === 'static' && spec.leaveTest) {
        test(state, p.inv, 'will', 3, function (ok) { if (ok) return; test(state, p.inv, 'agi', 3, function (ok2) { if (!ok2) { H.moveInvestigator(state, p.inv, p.from); H.log(state, '彼端领域：检定失败，移动取消'); } }); });
      }
    };
    var oldHaunt = sc.resolveHaunted;
    if (oldHaunt) {
      sc.resolveHaunted = function (state, inv, loc) {
        oldHaunt(state, inv, loc);
        var spec = specFor(loc);
        if (spec && spec.haunted) spec.haunted(state, inv, loc);
      };
    }
  }

  var seen = {};
  Object.keys(E.returnToBaseMap || {}).forEach(function (key) {
    var sc = E.SCENARIOS[key];
    if (!sc || !sc.returnToLocationCards || seen[key]) return;
    /* 54017 的五张新地点、双第四幕与 R5 在 arkham-official-return-to.js 内逐条手工接入，
       不能再套用通用地点规格，否则 54019/54020/54023 会被通用占位覆盖。 */
    if (key === 'oa_54017' || key === 'oa_54024' || key === 'oa_54029' || key === 'oa_54034' || key === 'oa_54042' || key === 'oa_54046' || key === 'oa_54049' || key === 'oa_54056') return;
    seen[key] = true;
    sc.hooks = sc.hooks || {};
    EVENTS.forEach(function (e) { wrap(sc, e); });
    installActions(sc, key);
    installCosmosSetup(sc, key);
    installMods(sc);
  });

  E.cosmosPlaceReturn = function (state, inv, id) {
    var loc = state.locations[id];
    var spec = loc && BASE[String(loc.returnToCardId || '')];
    if (!loc || !spec) return false;
    var opts = { anyDirection: true };
    var anchor = inv.location;
    if (String(loc.returnToCardId) === '54058') {
      opts.voidOnly = true; opts.consumeVoid = true;
    }
    if (String(loc.returnToCardId) === '54059') {
      opts.toward = '05335';
    }
    if (String(loc.returnToCardId) === '54060') {
      var left = Object.keys(state.locations).map(function (k) { return state.locations[k]; })
        .filter(function (l) { return l && l.gx != null && l.inPlay !== false && !l.empty; })
        .sort(function (a, b) { return Number(a.gx) - Number(b.gx); })[0];
      if (left) anchor = left.id;
      opts.doNotMove = true;
    }
    var placed = E.cosmosPlace(state, id, anchor, opts);
    if (!placed) return false;
    state.flags = state.flags || {};
    state.flags.bbtCosmos = (state.flags.bbtCosmos || []).filter(function (x) { return x !== id; });
    if (opts.doNotMove) {
      state.flags.bbtDoom = (Number(state.flags.bbtDoom) || 0) + 1;
      H.log(state, '曲折深壑：选择不移动，改为在阿撒托斯上放 1 个毁灭标记（' + state.flags.bbtDoom + '/10）');
    } else {
      inv.location = id;
      H.runScenarioHook(state, 'enterLocation', { inv: inv, location: loc });
    }
    return true;
  };

  /* 全局敌人修正：巴黎圣母院、各地点静态限制。 */
  if (E.registerHook) E.registerHook('enemyStatModifiers', function (state, stats) {
    var e = stats.enemy; if (!e) return;
    var loc = state.locations[e.location], spec = specFor(loc);
    if (spec && spec.kind === 'enemyBuff') { stats.fight += 1; stats.evade -= 1; }
  });
  if (E.registerHook) E.registerHook('enemyWouldMove', function (state, req) {
    var e = req.enemy, loc = state.locations[e && e.location];
    if (e && /哈斯塔/.test(e.name || '') && loc && String(loc.returnToCardId) === '52062') {
      req.blocked = true; H.log(state, '哈斯塔不能离开王座之间');
    }
  });
})();








