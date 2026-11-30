/* 86001《外神之战》剧情资产：外域披风、口袋次元门、恐怖终结、阿卡特之剑、附魔头骨。
   卡面文本见 arkham-official-cards.js 86051/86052/86053/86054/86055。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var sc = E.SCENARIOS.oa_86001;
  if (!sc) return;
  var H = E.helpers || {};
  function log(st, s) { if (H.log) H.log(st, s); }
  function cardName(id) { return (E.CARDS[id] && E.CARDS[id].name) || String(id); }
  function isWog(st) { return st && st.scenario === 'oa_86001'; }
  var EFFECT_KEY = 'wogStoryAssets';

  ['86051', '86052', '86053', '86054', '86055'].forEach(function (id) {
    var c = E.CARDS && E.CARDS[id];
    if (c) c.usesStoryAsset = true;
  });

  /* ---------- 86051 外域披风：非精英敌人交战前，可选花费 1 充能将该敌人横置 ---------- */
  function cloakInst(inv) {
    return (inv.assetInstances || []).find(function (a) { return a.id === '86051' && Number(a.uses) > 0; });
  }
  function promptCloak(st) {
    var q = st.flags.wogCloakQueue || [];
    while (q.length) {
      var item = q[0];
      var inv = (st.players || []).find(function (p) { return String(p.id) === String(item.invId); });
      var e = (st.enemies || []).find(function (x) { return String(x.id) === String(item.enemyId); });
      if (!inv || !e || e.health <= 0 || !cloakInst(inv)) { q.shift(); continue; }
      st.pendingChoice = {
        id: 'wogCloakUse', inv: inv.id, invName: inv.name, title: '外域披风',
        text: e.name + ' 将要与你交战。是否花费 1 充能，改为横置该敌人？',
        options: [{ key: 'use', label: '花费 1 充能横置敌人' }, { key: 'skip', label: '不触发' }],
        data: { enemyId: e.id }
      };
      return;
    }
    st.flags.wogCloakQueue = null;
  }
  if (E.registerHook) {
    E.registerHook('investigatorWouldEngage', function (st, ctx) {
      if (!isWog(st) || !ctx || !ctx.enemy || !ctx.inv || ctx.blocked) return;
      if (Number(ctx.enemy.elite) || /Elite/i.test(String(ctx.enemy.traits || ''))) return;
      var inv = ctx.inv;
      if (!cloakInst(inv) || st.pendingChoice) return;
      st.flags.wogCloakQueue = st.flags.wogCloakQueue || [];
      var exists = st.flags.wogCloakQueue.some(function (x) {
        return String(x.enemyId) === String(ctx.enemy.id) && String(x.invId) === String(inv.id);
      });
      if (!exists) st.flags.wogCloakQueue.push({ enemyId: ctx.enemy.id, invId: inv.id });
      ctx.blocked = true;
      promptCloak(st);
    });
  }
  function resolveCloakUse(st, ctx) {
    var q = st.flags.wogCloakQueue || [];
    var item = q.shift();
    var inv = (st.players || []).find(function (p) { return String(p.id) === String(ctx.inv); });
    var e = (st.enemies || []).find(function (x) { return String(x.id) === String(ctx.data && ctx.data.enemyId); });
    if (!item || !inv || !e) { promptCloak(st); return; }
    if (String(ctx.choice) === 'use') {
      var inst = cloakInst(inv);
      if (inst) {
        inst.uses = Math.max(0, Number(inst.uses) - 1);
        e.exhausted = true;
        e.ready = false;
        log(st, inv.name + ' 使用外域披风：横置 ' + e.name + '（剩余充能 ' + inst.uses + '）。');
      }
    } else {
      e.engagedWith = e.engagedWith || [];
      if (e.engagedWith.indexOf(inv.id) < 0) e.engagedWith.push(inv.id);
      e.engaged = true;
      log(st, inv.name + ' 不触发外域披风，' + e.name + ' 与其交战。');
    }
    promptCloak(st);
  }

  /* ---------- 86054 阿卡特之剑：攻击时每资源 +1 战力，成功后可选消耗最多 3 资源加伤 ---------- */
  if (E.registerHook) {
    E.registerHook('attackModifiers', function (st, ctx) {
      if (!isWog(st) || !ctx || !ctx.inv) return;
      var inst = (ctx.inv.assetInstances || []).find(function (a) { return a.id === '86054'; });
      if (!inst) return;
      var res = Math.max(0, Number(inst.resources) || 0);
      ctx.blade = inst;
      ctx.bonus = (Number(ctx.bonus) || 0) + res;
    });
  }

  /* ---------- 86052 口袋次元门：入场后离开地点，下一回合开始选择已揭示地点 ---------- */
  if (E.registerHook) {
    E.registerHook('assetEnteredPlay', function (st, ctx) {
      if (!isWog(st) || !ctx || ctx.id !== '86052' || !ctx.inv) return;
      var inv = ctx.inv;
      inv.wogPortal = { from: inv.location };
      inv.location = null;
      inv.actions = 0;
      st.flags.endTurnAfter = true;
      log(st, inv.name + ' 的口袋次元门开启：调查员不位于任何地点，立即结束本回合。');
    });
  }

  sc.hooks.turnStart = (function (base) {
    return function (st, ctx) {
      if (base) base(st, ctx);
      if (!isWog(st) || !ctx || !ctx.inv) return;
      var inv = ctx.inv;
      if (!inv.wogPortal) return;
      var options = Object.keys(st.locations || {}).filter(function (id) {
        var l = st.locations[id];
        return l && l.revealed && l.inPlay !== false;
      }).map(function (id) { return { key: id, label: st.locations[id].name || id }; });
      if (!options.length) { inv.wogPortal = null; return; }
      st.pendingChoice = {
        id: 'wogPortalExit', inv: inv.id, invName: inv.name, title: '口袋次元门',
        text: '你的回合开始：丢弃口袋次元门，移动到任意已揭示的地点。',
        options: options, data: { kind: 'wogPortalExit' }
      };
    };
  })(sc.hooks.turnStart);

  var baseChoice = sc.hooks.choiceResolved;
  sc.hooks.choiceResolved = function (st, ctx) {
    if (!ctx) { if (baseChoice) baseChoice(st, ctx); return; }
    if (ctx.id === 'wogPortalExit') {
      var inv = (st.players || []).find(function (p) { return String(p.id) === String(ctx.inv); });
      if (inv && st.locations[ctx.choice]) {
        var idx = (inv.assetInstances || []).findIndex(function (a) { return a.id === '86052'; });
        if (idx >= 0) {
          inv.assetInstances.splice(idx, 1);
          inv.discard = inv.discard || [];
          inv.discard.push('86052');
        }
        inv.location = ctx.choice;
        inv.wogPortal = null;
        log(st, inv.name + ' 丢弃口袋次元门并移动到 ' + st.locations[ctx.choice].name + '。');
      }
      return;
    }
    if (ctx.id === 'wogCloakUse') { resolveCloakUse(st, ctx); return; }
    if (ctx.id === 'wogDreadedChoice') { dreadedChoice(st, ctx); return; }
    if (ctx.id === 'wogDreadedEnemy') { dreadedEnemy(st, ctx); return; }
    if (ctx.id === 'wogDreadedDiscard') { dreadedDiscard(st, ctx); return; }
    if (ctx.id === 'wogDreadedOrder') { dreadedOrder(st, ctx); return; }
    if (ctx.id === 'wogBladeExtra') { bladeExtra(st, ctx); return; }
    if (baseChoice) baseChoice(st, ctx);
  };

  /* ---------- 86053 恐怖终结 ---------- */
  function dreadedEnemies(st, inv) {
    return (st.enemies || []).filter(function (e) {
      return e.health > 0 && e.location === inv.location && !e.boss && !e.elite
        && !/Elite/i.test(String(e.traits || ''));
    });
  }
  function toEncounterTop(st, e) {
    st.enemies = (st.enemies || []).filter(function (x) { return x !== e; });
    e.engaged = false; e.engagedWith = [];
    var card = { key: e.key, code: e.cardId || String(e.key).split('_').pop(), name: e.name, type: 'enemy', enemy: e.key };
    st.encounter = st.encounter || { deck: [], discard: [], setAside: [] };
    st.encounter.deck.unshift(card);
    log(st, '恐怖终结：' + e.name + ' 被放到遭遇牌堆顶。');
  }
  function dreadedChoice(st, ctx) {
    var inv = (st.players || []).find(function (p) { return String(p.id) === String(ctx.inv); });
    if (!inv) return;
    if (ctx.choice === 'enemy') {
      var targets = dreadedEnemies(st, inv);
      if (targets.length === 1) { toEncounterTop(st, targets[0]); return; }
      if (!targets.length) { log(st, '没有可放回遭遇牌堆的非精英敌人。'); return; }
      st.pendingChoice = {
        id: 'wogDreadedEnemy', inv: inv.id, invName: inv.name, title: '恐怖终结',
        text: '选择你所在地点的一个非精英敌人放到遭遇牌堆顶。',
        options: targets.map(function (e) { return { key: String(e.id), label: e.name }; })
      };
      return;
    }
    var top = (st.encounter.deck || []).slice(0, 5);
    st.encounter.deck = (st.encounter.deck || []).slice(top.length);
    st.flags.wogDreaded = { cards: top, discard: [], remain: top.slice(), ordered: [] };
    promptDreadedDiscard(st, inv);
  }
  function promptDreadedDiscard(st, inv) {
    var d = st.flags.wogDreaded;
    if (!d) return;
    if (d.discard.length >= Math.min(2, d.cards.length)) { promptDreadedOrder(st, inv); return; }
    st.pendingChoice = {
      id: 'wogDreadedDiscard', inv: inv.id, invName: inv.name, title: '恐怖终结',
      text: '查看遭遇牌堆顶 ' + d.cards.length + ' 张，选择第 ' + (d.discard.length + 1) + ' 张丢弃。',
      options: d.remain.map(function (c) { return { key: String(c.code || c.key), label: c.name || c.code || c.key }; })
    };
  }
  function dreadedDiscard(st, ctx) {
    var inv = (st.players || []).find(function (p) { return String(p.id) === String(ctx.inv); });
    var d = st.flags.wogDreaded;
    if (!inv || !d) return;
    var i = d.remain.findIndex(function (c) { return String(c.code || c.key) === String(ctx.choice); });
    if (i < 0) return;
    var card = d.remain.splice(i, 1)[0];
    d.discard.push(card);
    st.encounter.discard.push(card);
    log(st, '恐怖终结：丢弃 ' + (card.name || card.code || card.key) + '。');
    promptDreadedDiscard(st, inv);
  }
  function promptDreadedOrder(st, inv) {
    var d = st.flags.wogDreaded;
    if (!d) return;
    if (!d.remain.length) {
      st.encounter.deck = d.ordered.concat(st.encounter.deck || []);
      st.flags.wogDreaded = null;
      log(st, '恐怖终结：其余卡牌按选择顺序放回遭遇牌堆顶。');
      return;
    }
    st.pendingChoice = {
      id: 'wogDreadedOrder', inv: inv.id, invName: inv.name, title: '恐怖终结',
      text: '选择下一张放回牌堆顶的卡（按顺序）。',
      options: d.remain.map(function (c, i) { return { key: String(i), label: c.name || c.code || c.key }; })
    };
  }
  function dreadedOrder(st, ctx) {
    var d = st.flags.wogDreaded;
    var i = Number(ctx.choice);
    if (!d || !Number.isInteger(i) || !d.remain[i]) return;
    d.ordered.push(d.remain.splice(i, 1)[0]);
    promptDreadedOrder(st, (st.players || []).find(function (p) { return String(p.id) === String(ctx.inv); }));
  }

  E.registerAssetEffect('wogDreadedEnd', function (st, inv, card, inst) {
    if (!isWog(st)) return;
    var hasEnemy = dreadedEnemies(st, inv).length > 0;
    st.pendingChoice = {
      id: 'wogDreadedChoice', inv: inv.id, invName: inv.name, title: '恐怖终结',
      text: '选择一项。',
      options: (hasEnemy ? [{ key: 'enemy', label: '把所在地点一个非精英敌人放到遭遇牌堆顶' }] : [])
        .concat([{ key: 'look', label: '查看遭遇牌堆顶5张，丢弃2张并按任意顺序放回其余' }])
    };
    log(st, inv.name + ' 花费 1 充能使用恐怖终结。');
  });
  if (E.CARDS && E.CARDS['86053']) {
    E.CARDS['86053'].actionEffect = 'wogDreadedEnd';
    E.CARDS['86053'].actionCost = 1;
    E.CARDS['86053'].exhaust = false;
  }

  /* ---------- 86054 阿卡特之剑 ---------- */
  E.registerAssetEffect('wogBladeCharge', function (st, inv, card, inst) {
    if (!isWog(st)) return;
    if ((Number(inv.resources) || 0) < 1) { log(st, '资源不足，无法为阿卡特之剑充能。'); return; }
    inv.resources = Number(inv.resources) - 1;
    inst.resources = Math.max(0, Number(inst.resources) || 0) + 1;
    log(st, inv.name + ' 为阿卡特之剑放置 1 个资源（剑上 ' + inst.resources + ' 个）。');
  });
  function bladeExtra(st, ctx) {
    var n = Math.max(0, Math.min(3, Number(ctx.choice) || 0));
    var inv = (st.players || []).find(function (p) { return String(p.id) === String(ctx.inv); });
    var e = (st.enemies || []).find(function (x) { return String(x.id) === String(ctx.data && ctx.data.enemyId); });
    var inst = inv && (inv.assetInstances || []).find(function (a) { return a.id === '86054'; });
    if (!inv || !inst || !e || n <= 0) {
      if (inv && inst) log(st, inv.name + ' 不消耗阿卡特之剑上的资源。');
      return;
    }
    var take = Math.min(n, Number(inst.resources) || 0, Number(e.health) || 0);
    inst.resources -= take;
    if (take > 0 && H.damageEnemy) H.damageEnemy(st, e, take);
    log(st, inv.name + ' 消耗阿卡特之剑 ' + take + ' 个资源，对 ' + e.name + ' 额外造成 ' + take + ' 点伤害（剩余 ' + inst.resources + '）。');
  }
  sc.hooks.attackDamageResolved = function (st, ctx) {
    if (!isWog(st) || !ctx || !ctx.enemy || !ctx.inv || !ctx.attackMods) return;
    var inst = ctx.attackMods.blade;
    var e = ctx.enemy;
    if (!inst || !e || e.health <= 0) return;
    var res = Math.min(3, Number(inst.resources) || 0, Number(e.health) || 0);
    if (res <= 0) return;
    var opts = [];
    for (var i = 0; i <= res; i++) opts.push({ key: String(i), label: i === 0 ? '不消耗资源' : '消耗 ' + i + ' 个资源，额外造成 ' + i + ' 点伤害' });
    st.pendingChoice = {
      id: 'wogBladeExtra', inv: ctx.inv.id, invName: ctx.inv.name, title: '阿卡特之剑',
      text: '攻击命中。是否移除剑上最多 ' + res + ' 个资源以造成等量额外伤害？',
      options: opts, data: { enemyId: e.id }
    };
  };
  if (E.CARDS && E.CARDS['86054']) {
    E.CARDS['86054'].actionEffect = 'wogBladeCharge';
    E.CARDS['86054'].actionCost = 0;
    E.CARDS['86054'].exhaust = true;
  }

  /* ---------- 86055 附魔头骨 ---------- */
  E.registerAssetEffect('wogSkullStash', function (st, inv, card, inst) {
    if (!isWog(st)) return;
    if (!(inv.deck || []).length) { log(st, '牌库为空，附魔头骨无法存放卡牌。'); return; }
    inst.under = inst.under || [];
    inst.under.push(inv.deck.shift());
    log(st, inv.name + ' 把牌库顶一张卡面朝下放到附魔头骨下（共 ' + inst.under.length + ' 张）。');
  });
  if (E.CARDS && E.CARDS['86055']) {
    E.CARDS['86055'].actionEffect = 'wogSkullStash';
    E.CARDS['86055'].actionCost = 0;
    E.CARDS['86055'].exhaust = true;
  }

  sc.testTokenOptions = function (st, flow, inv) {
    if (!isWog(st) || !inv) return [];
    var inst = (inv.assetInstances || []).find(function (a) { return a.id === '86055' && !a.exhausted; });
    if (!inst || !(inst.under || []).length) return [];
    var turnKey = String(st.round) + ':' + String(st.active);
    if (st.flags.wogSkullTurn === turnKey) return [];
    return [{ key: 'scn:wogSkull', label: '附魔头骨：检定 +' + inst.under.length + '，随机弃1张' }];
  };
  sc.testTokenChoice = function (st, flow, inv, choice) {
    if (choice !== 'scn:wogSkull' || !isWog(st) || !inv) return;
    var inst = (inv.assetInstances || []).find(function (a) { return a.id === '86055' && !a.exhausted; });
    if (!inst || !(inst.under || []).length) return;
    var n = inst.under.length;
    flow.bonus = (Number(flow.bonus) || 0) + n;
    inst.exhausted = true;
    st.flags.wogSkullTurn = String(st.round) + ':' + String(st.active);
    var rng = st.rng || Math.random;
    var i = Math.floor(rng() * inst.under.length);
    var gone = inst.under.splice(i, 1)[0];
    inv.discard = inv.discard || [];
    inv.discard.push(gone);
    log(st, '附魔头骨：本次检定 +' + n + '，随机弃掉 ' + cardName(gone) + '（剩 ' + inst.under.length + ' 张）。');
  };
})();
