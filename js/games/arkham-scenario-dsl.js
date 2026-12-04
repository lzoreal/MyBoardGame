/* 诡镇奇谈 · 剧本 DSL
 *
 * 设计原则：
 * 1. 卡面事实（名称、遮蔽、线索、卡面文本、敌人数值）来自官方数据包，不在剧本里重复抄写；
 * 2. 剧本只声明“这一章怎么玩”：地图连接、阈值、触发器、结局；
 * 3. 触发器用统一的 ops 词表表达，不再每个剧本写一段 hooks/use 代码；
 * 4. 坐标由地图图结构自动排版，不手填 x/y。
 *
 * 用法：E.defineScenario({ key, scenarioId, meta, map, act, agenda, ... })
 */
(function () {
  const E = window.ArkhamEngine;
  if (!E) return;

  const FACTS = Object.assign({}, (window.ArkhamScenarioCards || {}).cards || {});
  const PLAYER_FACTS = (window.ArkhamCardsPack || {}).cards || {};
  E.SCENARIO_FACTS = FACTS;
  function traitsOf(id) {
    const f = FACTS[id] || PLAYER_FACTS[id] || {};
    return String(f.traits || '');
  }
  E.registerScenarioCards = function (cards) {
    Object.assign(FACTS, cards || {});
    E.SCENARIO_FACTS = FACTS;
  };

  const TOKEN_ZH = {
    action: '行动', fast: '快速', reaction: '反应', free: '免费',
    willpower: '意志', intellect: '智力', agility: '敏捷', combat: '武力', wild: '万能',
    per_investigator: '每调查员', auto_fail: '自动失败', elder_sign: '古神印记',
    skull: '骷髅', cultist: '邪教徒', tablet: '石板', elder_thing: '旧日'
  };
  function fmt(text) {
    return String(text == null ? '' : text)
      .replace(/<b>/g, '').replace(/<\/b>/g, '').replace(/<i>/g, '').replace(/<\/i>/g, '')
      .replace(/<hr>/g, '\n').replace(/<blockquote>/g, '').replace(/<\/blockquote>/g, '')
      .replace(/\[([a-z_]+)\]/g, (m, k) => TOKEN_ZH[k] || m)
      .replace(/&nbsp;/g, ' ')
      .trim();
  }
  const fact = (id) => FACTS[id] || (E.CARDS && E.CARDS[id]) || {};
  const num = (v, d) => (v == null || v === '' || !Number.isFinite(Number(v)) ? d : Number(v));
  const list = (v) => (v == null ? [] : (Array.isArray(v) ? v : [v]));

  /* ---------------- 地图与自动排版 ---------------- */

  function parseMap(map) {
    const out = {};
    if (!map) return out;
    if (typeof map === 'string') {
      map.split(/[;\n]+/).forEach((line) => {
        const m = line.split('>');
        if (m.length < 2) return;
        const from = m[0].trim();
        const tos = m[1].split(',').map((s) => s.trim()).filter(Boolean);
        out[from] = (out[from] || []).concat(tos);
      });
    } else {
      Object.keys(map).forEach((k) => { out[k] = list(map[k]).slice(); });
    }
    // 无向图：补反向边
    Object.keys(out).forEach((from) => {
      out[from].forEach((to) => {
        out[to] = out[to] || [];
        if (out[to].indexOf(from) < 0) out[to].push(from);
      });
    });
    return out;
  }

  function layout(sc, graph) {
    const placed = {};
    const fixed = {};
    Object.keys(sc.locations || {}).forEach((id) => {
      const L = sc.locations[id];
      if (Number.isFinite(L.x) && Number.isFinite(L.y)) fixed[id] = { x: L.x, y: L.y };
    });
    const queue = [{ id: sc.start, dist: 0 }];
    const seen = { [sc.start]: 0 };
    while (queue.length) {
      const cur = queue.shift();
      (graph[cur.id] || []).forEach((nxt) => {
        if (seen[nxt] != null) return;
        seen[nxt] = cur.dist + 1;
        queue.push({ id: nxt, dist: cur.dist + 1 });
      });
    }
    let orphan = 1;
    Object.keys(sc.locations).forEach((id) => {
      if (seen[id] == null) seen[id] = Object.keys(sc.locations).length + orphan++;
    });
    const rings = {};
    Object.keys(seen).forEach((id) => { (rings[seen[id]] = rings[seen[id]] || []).push(id); });
    Object.keys(rings).forEach((distKey) => {
      const dist = Number(distKey);
      const ids = rings[dist].sort();
      if (dist === 0) {
        ids.forEach((id) => { placed[id] = { x: 50, y: 50 }; });
        return;
      }
      const radius = Math.min(42, 15 + dist * 13);
      const step = (Math.PI * 2) / Math.max(1, ids.length);
      ids.forEach((id, i) => {
        const a = -Math.PI / 2 + step * i + (dist % 2 ? 0 : step / 2);
        placed[id] = {
          x: Math.round(50 + radius * Math.cos(a)),
          y: Math.round(50 + radius * 0.8 * Math.sin(a))
        };
      });
    });
    Object.keys(sc.locations).forEach((id) => {
      const p = fixed[id] || placed[id] || { x: 50, y: 50 };
      sc.locations[id].x = p.x;
      sc.locations[id].y = p.y;
    });
    relax(sc, graph, fixed);
  }

  /* 简易力导向排版：卡片有实际尺寸，纯环形会叠在一起，这里做一次去重叠。 */
  function relax(sc, graph, fixed) {
    const ids = Object.keys(sc.locations);
    if (ids.length < 2) return;
    fixed = fixed || {};
    const pos = {};
    ids.forEach((id) => { pos[id] = { x: sc.locations[id].x, y: sc.locations[id].y }; });
    const edges = [];
    ids.forEach((a) => (graph[a] || []).forEach((b) => { if (pos[b] && a < b) edges.push([a, b]); }));
    const clampX = (v) => Math.max(20, Math.min(80, v));
    const clampY = (v) => Math.max(11, Math.min(89, v));
    for (let iter = 0; iter < 220; iter++) {
      const fx = {}, fy = {};
      ids.forEach((id) => { fx[id] = 0; fy[id] = 0; });
      for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
          const a = pos[ids[i]], b = pos[ids[j]];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const ox = 34 - Math.abs(dx);
          const oy = 21 - Math.abs(dy);
          if (ox <= 0 || oy <= 0) continue;
          if (oy * 1.6 < ox) {
            const dir = dy === 0 ? (i % 2 ? 1 : -1) : Math.sign(dy);
            fy[ids[i]] -= dir * oy * 0.5; fy[ids[j]] += dir * oy * 0.5;
          } else {
            const dir = dx === 0 ? (j % 2 ? 1 : -1) : Math.sign(dx);
            fx[ids[i]] -= dir * ox * 0.5; fx[ids[j]] += dir * ox * 0.5;
          }
        }
      }
      edges.forEach(([a, b]) => {
        const dx = pos[b].x - pos[a].x;
        const dy = pos[b].y - pos[a].y;
        const d = Math.sqrt(dx * dx + dy * dy) || 0.01;
        const f = (d - 30) * 0.03;
        fx[a] += dx / d * f; fy[a] += dy / d * f;
        fx[b] -= dx / d * f; fy[b] -= dy / d * f;
      });
      ids.forEach((id) => {
        if (fixed[id]) return;
        fx[id] += (50 - pos[id].x) * 0.01;
        fy[id] += (50 - pos[id].y) * 0.01;
        pos[id].x = clampX(pos[id].x + Math.max(-4, Math.min(4, fx[id])));
        pos[id].y = clampY(pos[id].y + Math.max(-4, Math.min(4, fy[id])));
      });
    }
    ids.forEach((id) => {
      if (fixed[id]) return;
      sc.locations[id].x = Math.round(pos[id].x);
      sc.locations[id].y = Math.round(pos[id].y);
    });
  }

  /* ---------------- 卡面事实合成 ---------------- */

  const LOC_KEYS = ['investigateCost', 'victory', 'lockedBy', 'cluesPerInvestigator', 'concealed', 'noInvestigate',
    'noInvestigateIfEnemy', 'investigateUnless', 'noResources', 'resign', 'groupAt', 'perRound', 'ability',
    'onEnter', 'onReveal', 'onInvestigateFail', 'onTestFail', 'onLeave', 'inPlay', 'traits', 'clearLeft',
    'exclusive', 'enemyHorrorBonus', 'enemyEvadeBonus', 'enemyDamageBonus', 'noEvents', 'noSkillCommit', 'noClueOutsideInvestigate',
    'void',
    'enterCostClues', 'enterCostGroupClues', 'enterCostPersonalClues', 'enterCostFrom', 'enterMinClues', 'noDrawOnUpkeep', 'noResourceOnUpkeep', 'doubleBase', 'doubleCommitIcons', 'investigateBonusFlat',
    'preMoveTest', 'revealDirs', 'investigateStat', 'noAllies', 'handSlotPenalty', 'symbol', 'connectionSymbols', 'clueValue', 'explore', 'noExplore', 'onExploreFail', 'vengeance', 'shroudPerVengeance', 'shroudPerDoom', 'investigateDoomAsClue', 'investigateNoClues', 'noEnter', 'noLeave', 'noEnterLeave', 'nobe'];

  function buildLocation(sc, id, graph, ov) {
    const f = fact(id);
    const out = {
      id: id,
      cardId: ov.cardId || f.cardId || id,
      name: ov.name || f.name || id,
      shroud: num(ov.shroud, num(f.shroud, 2)),
      clues: num(ov.clues, num(f.clues, 0)),
      traits: ov.traits || f.traits || '',
      text: fmt(ov.text || f.text),
      flavor: fmt(f.flavor),
      links: (graph[id] || []).slice(),
      revealed: ov.revealed === true || (ov.revealed !== false && id === sc.start)
    };
    LOC_KEYS.forEach((k) => { if (ov[k] !== undefined) out[k] = ov[k]; });
    if (ov.links) out.links = ov.links.slice();
    if (ov.inPlay === false) out.revealed = false;
    return out;
  }

  function buildAct(sc, def, index) {
    const f = fact(def.id);
    const count = 1;
    const act = {
      stage: index + 1,
      id: def.id,
      cardId: def.cardId || def.id,
      cardIdsByFlag: def.cardIdsByFlag || null,
      textsByFlag: def.textsByFlag || null,
      advanceTextsByFlag: def.advanceTextsByFlag || null,
      cluesByFlag: def.cluesByFlag || null,
      label: def.label || ('第' + (index + 1) + '幕 · ' + (def.name || f.name || '')),
      labelsByFlag: def.labelsByFlag || null,
      clues: num(def.clues, num(f.clues, 0)) * count,
      cluesPerInvestigator: !!(def.perInvestigator || def.cluesPerInvestigator),
      enter: def.enter || null,
      groupClues: !!def.groupClues,
      groupAt: def.groupAt || null,
      groupAvoidTrait: def.groupAvoidTrait || null,
      enterAll: !!def.enterAll,
      payAtEnter: !!def.payAtEnter,
      spendAtEnter: !!def.spendAtEnter,
      requiresFlag: def.requiresFlag || null,
      requiresText: def.requiresText || null,
      skipIfFlag: def.skipIfFlag || null,
      autoAdvance: def.autoAdvance || null,
      actTest: def.actTest || null,
      resolution: def.resolution || null,
      resolutionByFlag: def.resolutionByFlag || null,
      resolutionTitle: def.resolutionTitle || null,
      resolutionText: def.resolutionText || null,
      resolutionChoices: def.resolutionChoices || null,
      advanceText: fmt(def.advanceText || f.backText),
      text: fmt(def.text || f.text),
      flavor: fmt(f.flavor)
    };
    if (def.action) {
      act.action = {
        label: def.action.label,
        cost: num(def.action.cost, 1),
        can: def.action.can || null,
        use: def.action.use || function use(state, inv, _curDef, rng) {
          const ctx = { location: state.locations[inv.location], rng: rng || Math.random };
          runOps(state, inv, def.action.ops, ctx);
          if (ctx.fail) return { ok: false, msg: ctx.fail };
          return { text: def.action.text || def.action.label };
        }
      };
    }
    return act;
  }

  function buildAgenda(def, index) {
    const f = fact(def.id);
    const a = {
      stage: index + 1,
      id: def.id,
      cardId: def.cardId || def.id,
      label: def.label || ('议程 · ' + (def.name || f.name || '')),
      doom: num(def.doom, num(f.doom, 5)),
      terminal: !!def.terminal,
      loop: !!def.loop,
      loopDoom: def.loopDoom == null ? 2 : num(def.loopDoom, 2),
      resolution: def.resolution || null,
      resolutionTitle: def.resolutionTitle || null,
      resolutionText: def.resolutionText || null,
      frontText: fmt(def.frontText || f.text),
      backText: fmt(def.backText || f.backText),
      flavor: fmt(f.flavor)
    };
    return a;
  }

  /* ---------------- 条件与 ops 执行 ---------------- */

  function living(state) { return E.helpers.livingPlayers(state); }
  function log(state, text) { if (text) E.helpers.log ? E.helpers.log(state, text) : state.logs.push(text); }
  function scale(state, n, per) { return per ? Number(n) * Math.max(1, living(state).length) : Number(n) || 0; }
  function enemyBonus(state, e, key) {
    const l = state.locations[e.location];
    let n = l ? (Number(l[key]) || 0) : 0;
    if (state.agenda.stage >= 3 && String(e.traits || '').indexOf('异形') >= 0
      && (key === 'enemyDamageBonus' || key === 'enemyEvadeBonus')) n += 1;
    return n;
  }

  function runOps(state, inv, ops, ctx) {
    list(ops).forEach((op) => { if (op) runOp(state, inv, op, ctx || {}); });
  }

  function cond(state, inv, c, ctx) {
    if (c == null) return true;
    if (typeof c === 'boolean') return c;
    if (typeof c === 'string') return !!state.flags[c];
    if (Array.isArray(c.any)) return c.any.some((x) => cond(state, inv, x, ctx));
    if (Array.isArray(c.all)) return c.all.every((x) => cond(state, inv, x, ctx));
    if (c.flag) return !!state.flags[c.flag];
    if (c.invFlag) return !!(inv && inv.flags && inv.flags[c.invFlag]);
    if (c.notFlag) return !state.flags[c.notFlag];
    if (c.actStage != null) return state.act.stage === c.actStage;
    if (c.agendaStage != null) return state.agenda.stage === c.agendaStage;
    if (c.loc) {
      const at = ctx.location || (inv && state.locations[inv.location]) || null;
      if (!at || at.id !== c.loc) return false;
    }
    if (c.locClues != null) {
      const at = ctx.location || (inv && state.locations[inv.location]) || null;
      return !!at && Number(at.clues) <= Number(c.locClues);
    }
    if (c.allRevealedNoClues) {
      const ids = Object.keys(state.locations || {});
      return ids.length > 0 && ids.every((id) => {
        const l = state.locations[id];
        return l && l.inPlay !== false && l.revealed && (Number(l.clues) || 0) <= 0;
      });
    }
    if (c.cluesAtLeast != null) return (Number(inv && inv.clues) || 0) >= Number(c.cluesAtLeast);
    if (c.players != null) return living(state).length === Number(c.players);
    if (c.playersAtMost != null) return living(state).length <= Number(c.playersAtMost);
    if (c.noReserve) {
      const key = String(c.noReserve) + 'Reserve';
      return !(state.storyAssets || []).some((a) => a.key === key);
    }
    if (c.noActions) return (Number(inv && inv.actions) || 0) <= 0;
    if (c.poisoned != null) return !!((inv && inv.poisoned) === c.poisoned);
    if (c.cluesAtLeast != null) return (Number(inv && inv.clues) || 0) >= Number(c.cluesAtLeast);
    if (c.resourcesAtLeast != null) return (Number(inv && inv.resources) || 0) >= Number(c.resourcesAtLeast);
    if (c.hereDimension) {
      const who = inv || (state && state.inv) || {};
      const loc = state.locations[who.location] || {};
      return /次元|异次元|虚空/.test(loc.traits || '');
    }
    if (c.atLocation) {
      const who = inv || (state && state.inv) || {};
      const here = who.location;
      return Array.isArray(c.atLocation) ? c.atLocation.indexOf(here) >= 0 : here === c.atLocation;
    }
    if (c.enemyPresent) return !!findEnemy(state, c.enemyPresent);
    if (c.noEnemy) return !findEnemy(state, c.noEnemy);
    if (c.locationInPlay) {
      const l = state.locations[c.locationInPlay];
      return !!l && l.inPlay !== false;
    }
    return true;
  }

  function eachLiving(state, fn) { living(state).forEach(fn); }

  function addStoryAsset(state, spec) {
    state.storyAssets = state.storyAssets || [];
    if (state.storyAssets.some((a) => a.key === spec.key)) return;
    state.storyAssets.push(Object.assign({ name: spec.name || spec.key, location: 'setAside' }, spec));
  }

  function placeLocation(state, id) {
    const loc = state.locations[id];
    if (!loc) return null;
    loc.inPlay = true;
    loc.revealed = false;
    log(state, loc.name + ' 进入游戏');
    return loc;
  }

  function revealLocation(state, id) {
    const loc = state.locations[id];
    if (!loc) return;
    loc.revealed = true;
    loc.inPlay = true;
  }

  function spawnAt(state, key, at, ctx) {
    let locId = at;
    if (!locId || locId === 'here') locId = (ctx.location && ctx.location.id) || state.inv.location;
    if (locId === 'lead') locId = (state.players && state.players[0] && state.players[0].location) || state.inv.location;
    if (locId === 'random') {
      const pool = Object.keys(state.locations).filter((k) => state.locations[k].inPlay !== false);
      const sc = E.SCENARIOS && E.SCENARIOS[state.scenario];
      locId = pool[Math.floor(Math.random() * pool.length)] || state.inv.location;
      if (sc && typeof sc.chooseRandomLocation === 'function') {
        const picked = sc.chooseRandomLocation(state, pool, ctx || {}, locId);
        if (picked && state.locations[picked]) locId = picked;
      }
    } else if (locId === 'anyEmpty' || locId === 'empty') {
      const pool = Object.keys(state.locations).filter((k) => state.locations[k].inPlay !== false
        && !(state.enemies || []).some((e) => e.location === k && e.health > 0)
        && !(state.players || []).some((p) => !p.defeated && p.location === k));
      locId = pool[Math.floor(Math.random() * pool.length)]
        || Object.keys(state.locations).find((k) => state.locations[k].inPlay !== false)
        || state.inv.location;
    } else if (typeof locId === 'object' && locId && locId.trait) {
      const pool = Object.keys(state.locations).filter((k) => state.locations[k].inPlay !== false
        && String(state.locations[k].traits || '').indexOf(locId.trait) >= 0);
      locId = pool[Math.floor(Math.random() * pool.length)] || state.inv.location;
    }
    const e = E.helpers.spawnEnemy(state, key, locId);
    if (e) {
      state.flags = state.flags || {};
      state.flags.lastSpawnedEnemyId = e.id;
      state.flags.lastSpawnedEnemyKey = e.key;
      log(state, e.name + ' 出现在' + (state.locations[locId] ? state.locations[locId].name : locId));
    }
    return e;
  }

  function findEnemy(state, spec) {
    if (typeof spec === 'string' && spec === 'boss') {
      return (state.enemies || []).filter((e) => e.health > 0).find((e) => e.boss);
    }
    const key = typeof spec === 'string' ? spec : spec.enemy;
    return (state.enemies || []).filter((e) => e.health > 0)
      .find((e) => (key ? (e.key === key || e.name === key) : (!spec.tag || String(e.traits || '').indexOf(spec.tag) >= 0)));
  }

  function runOp(state, inv, op, ctx) {
    if (typeof inv === 'string') inv = (state.players || []).find((p) => p.id === inv) || state.inv;
    if (typeof op === 'string') { log(state, op); return; }
    if (op.if != null) {
      if (cond(state, inv, op.if, ctx)) runOps(state, inv, op.then, ctx);
      else runOps(state, inv, op.else, ctx);
      return;
    }
    if (op.once) {
      if (state.flags[op.once]) { ctx.fail = op.onceText || '这个行动本场游戏已经用过了'; return; }
      state.flags[op.once] = true;
    }
    const at = ctx.location || (inv && state.locations[inv.location]) || null;

    if (op.locationClueAdd != null) {
      const at = ctx.location || (inv && state.locations[inv.location]) || null;
      if (!at) return;
      const spec = op.locationClueAdd;
      const n = typeof spec === 'object' ? num(spec.n, 1) * (spec.perInvestigator ? Math.max(1, living(state).length) : 1) : num(op.locationClueAdd, 1);
      at.clues = (Number(at.clues) || 0) + n;
      log(state, '在' + at.name + '放置 ' + n + ' 个线索');
      return;
    }
    if (op.stealDoomAsClue) {
      const at = ctx.location || (inv && state.locations[inv.location]) || null;
      if (!at || !inv) return;
      const e = (state.enemies || []).find((x) => x.health > 0 && x.location === at.id && Number(x.doom) > 0);
      if (!e) { log(state, '这里没有带毁灭标记的敌人'); return; }
      e.doom -= 1;
      E.helpers.gainClues(state, inv, 1, at);
      log(state, '从' + e.name + '上拿走 1 个毁灭标记，翻成线索');
      return;
    }
    if (op.shuffleEncounterDiscard) {
      const ec = state.encounter || {};
      ec.deck = (ec.deck || []).concat(ec.discard || []);
      ec.discard = [];
      for (let i = ec.deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = ec.deck[i]; ec.deck[i] = ec.deck[j]; ec.deck[j] = t;
      }
      log(state, '遭遇弃牌堆洗回遭遇牌库');
      return;
    }
    if (op.locationClue != null) {
      const at = ctx.location || (inv && state.locations[inv.location]) || null;
      if (!at || !inv) return;
      const n = Math.min(Number(op.locationClue) || 0, Number(at.clues) || 0);
      if (n <= 0) { log(state, at.name + '没有可拿的线索'); return; }
      at.clues -= n;
      E.helpers.gainClues(state, inv, n, at);
      log(state, '从' + at.name + '拿走 ' + n + ' 个线索');
      return;
    }
    if (op.clue != null) {
      const at = ctx.location || (inv && state.locations[inv.location]) || null;
      if (at && at.noClueOutsideInvestigate && !ctx.investigate) {
        log(state, at.name + '的线索只能通过调查发现');
        return;
      }
      const n = scale(state, op.clue, op.per);
      if (op.each) eachLiving(state, (p) => { E.helpers.gainClues(state, p, n, state.locations[p.location]); });
      else if (inv) E.helpers.gainClues(state, inv, n, at);
      log(state, (op.log || ('获得 ' + n + ' 个线索')));
      return;
    }
    if (op.resource != null) { if (inv) inv.resources = Math.max(0, (inv.resources || 0) + scale(state, op.resource, op.per)); return; }
    if (op.poison) {
      if (inv) { inv.poisoned = true; log(state, inv.name + ' 中毒了'); }
      return;
    }
    if (op.eachInvestigator) {
      living(state).forEach((p) => runOps(state, p, op.eachInvestigator, { location: state.locations[p.location] }));
      return;
    }
    if (op.addExploration) {
      (op.addExploration || []).forEach((id) => {
        if (!state.locations[id]) return;
        state.locations[id].inPlay = false;
        state.explorationDeck = state.explorationDeck || [];
        if (!state.explorationDeck.some((x) => x.kind === 'location' && x.id === id)) {
          state.explorationDeck.push({ kind: 'location', id: id });
        }
      });
      const r = ctx.rng || Math.random;
      for (let i = (state.explorationDeck || []).length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        const t = state.explorationDeck[i]; state.explorationDeck[i] = state.explorationDeck[j]; state.explorationDeck[j] = t;
      }
      return;
    }
    if (op.vengeanceAdd) { state.vengeance = (Number(state.vengeance) || 0) + Number(op.vengeanceAdd); return; }
    if (op.actClues != null) { state.act.clues = Number(op.actClues); return; }
    if (op.assignRelic) {
      if (inv) { inv.relic = true; log(state, inv.name + ' 控制了古代遗物'); }
      return;
    }
    if (op.linearizeByDoom) {
      const ids = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false && state.locations[id].revealed);
      ids.sort((a, b) => (Number(state.locations[a].doom) || 0) - (Number(state.locations[b].doom) || 0));
      ids.forEach((id, i) => {
        const l = state.locations[id];
        l.links = [];
        if (i > 0) l.links.push(ids[i - 1]);
        if (i + 1 < ids.length) l.links.push(ids[i + 1]);
      });
      state.flags.linearMap = true;
      return;
    }
    if (op.clearPoison) { if (inv) inv.poisoned = false; return; }
    if (op.horror != null) { if (inv) E.helpers.takeHorror(state, inv, scale(state, op.horror, op.per)); return; }
    if (op.resign) {
      if (inv) {
        inv.resigned = true;
        log(state, inv.name + ' 撤退');
        if (E.helpers && typeof E.helpers.checkAct === 'function') E.helpers.checkAct(state);
      }
      return;
    }
    if (op.damage != null) { if (inv) E.helpers.takeDamage(state, inv, scale(state, op.damage, op.per)); return; }
    if (op.doom != null) { state.agenda.doom += Number(op.doom) || 0; return; }
    if (op.action != null) { if (inv) inv.actions = Math.max(0, (inv.actions || 0) + Number(op.action)); return; }
    if (op.actionAllHere != null) {
      const here = (ctx.location && ctx.location.id) || (inv && inv.location);
      living(state).filter((p) => p.location === here).forEach((p) => { p.actions = Math.max(0, (p.actions || 0) + Number(op.actionAllHere)); });
      return;
    }
    if (op.defeatAll) { living(state).forEach((p) => { p.defeated = true; p.defeatReason = op.defeatAll === true ? '被击败' : op.defeatAll; }); return; }
    if (op.lose) { E.helpers.endGame(state, 'lose', op.lose === true ? '' : op.lose); return; }
    if (op.win) { E.helpers.endGame(state, 'win', op.win === true ? '' : op.win); return; }
    if (op.moveLock) {
      if (!inv) return;
      inv.moveLock = { loc: inv.location, round: state.round };
      log(state, (inv.name || '调查员') + ' 本轮不能离开' + (state.locations[inv.location] ? state.locations[inv.location].name : '这里'));
      return;
    }
    if (op.discardAssetIfDamaged) {
      const spec = op.discardAssetIfDamaged;
      const need = num(spec.damage, 4);
      living(state).filter((p) => p.location === ((ctx.location && ctx.location.id) || (inv && inv.location)))
        .filter((p) => (Number(p.damage) || 0) >= need)
        .forEach((p) => {
          if ((p.assets || []).length) p.assets.splice(0, num(spec.count, 1));
          log(state, p.name + ' 伤势过重，弃掉 1 个支援');
        });
      return;
    }
    if (op.discardHandGainResources) {
      if (!inv || !inv.hand.length) return;
      inv.hand.splice(0, 1);
      inv.resources = (Number(inv.resources) || 0) + num(op.discardHandGainResources, 2);
      log(state, inv.name + ' 弃掉 1 张手牌换资源');
      return;
    }
    if (op.spawnLeftmost) {
      const order = state.trainOrder || [];
      const target = order[0] || Object.keys(state.locations)[0];
      spawnAt(state, op.spawnLeftmost.enemy || op.spawnLeftmost, target, { location: { id: target } });
      return;
    }
    if (op.spawnRight) {
      const here = (ctx.location && ctx.location.id) || (inv && inv.location);
      const order = state.trainOrder || [];
      const idx = order.indexOf(here);
      const target = idx >= 0 && order[idx + 1] ? order[idx + 1] : here;
      spawnAt(state, op.spawnRight.enemy || op.spawnRight, target, { location: { id: target } });
      const e = (state.enemies || []).slice(-1)[0];
      if (e && e.location === target) e.exhausted = true;
      return;
    }
    if (op.drawEncounter != null) {
      const count = num(op.drawEncounter, 1);
      for (let i = 0; i < count; i++) {
        if (!inv) break;
        E.helpers.drawEncounter(state, (ctx && ctx.rng) || Math.random, inv);
      }
      return;
    }
    if (op.searchEncounterCard) {
      const spec = op.searchEncounterCard;
      const wanted = String(spec.id || spec.key || spec.name || '');
      let picked = null;
      for (const pool of [state.encounter && state.encounter.deck, state.encounter && state.encounter.discard]) {
        if (!pool) continue;
        const idx = pool.findIndex((c) => c && (String(c.id) === wanted || String(c.key) === wanted || String(c.name) === wanted));
        if (idx >= 0) { picked = { pool: pool, idx: idx, card: pool[idx] }; break; }
      }
      if (picked) {
        picked.pool.splice(picked.idx, 1);
        const enemy = spec.enemy || picked.card.key || picked.card.id;
        E.helpers.spawnEnemy(state, enemy, spec.at || (ctx.location && ctx.location.id) || inv.location);
        log(state, '查找遭遇牌库/弃牌堆：找到并生成 ' + (picked.card.name || wanted));
      } else {
        log(state, '遭遇牌库和弃牌堆中没有 ' + (spec.name || wanted));
      }
      if (spec.shuffleDeck) {
        const a = (state.encounter.deck || []).slice();
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
        state.encounter.deck = a;
        log(state, '遭遇牌库已混洗');
      }
      return;
    }
    if (op.draw != null) { if (inv) E.helpers.drawCards ? E.helpers.drawCards(state, inv, op.draw) : null; return; }
    if (op.discardTop != null) {
      const targets = op.each ? living(state) : (inv ? [inv] : []);
      targets.forEach((p) => {
        for (let i = 0; i < Number(op.discardTop); i++) {
          const c = p.deck.pop();
          if (c) p.discard.push(c);
        }
      });
      return;
    }
    if (op.discardHand != null) {
      if (inv) for (let i = 0; i < Number(op.discardHand) && inv.hand.length; i++) {
        const idx = op.random ? Math.floor(Math.random() * inv.hand.length) : 0;
        inv.discard.push(inv.hand.splice(idx, 1)[0]);
      }
      return;
    }
    if (op.discardTopHorror) {
      if (inv) {
        const n = Math.min(Number(inv.horror) || 0, (inv.deck || []).length);
        for (let i = 0; i < n; i++) { const c = inv.deck.pop(); if (c) inv.discard.push(c); }
        if (n) log(state, '弃掉牌库顶 ' + n + ' 张牌');
      }
      return;
    }
    if (op.endTurn) { if (inv) { inv.actions = 0; inv.turnDone = true; } return; }
    if (op.flag) {
      if (typeof op.flag === 'string') state.flags[op.flag] = op.value === undefined ? true : op.value;
      else Object.assign(state.flags, op.flag);
      return;
    }
    if (op.test) {
      const t = op.test;
      E.helpers.runTestThen(state, t.stat || 'will', num(t.difficulty, 3), (ctx && ctx.rng) || Math.random, { inv: inv }, (ok) => {
      log(state, (t.label || '检定') + (ok ? '成功' : '失败'));
      runOps(state, inv, ok ? t.onSuccess : t.onFail, ctx);
      });
      return;
    }
    if (op.searchEncounterSpawnTrait) {
      const spec = op.searchEncounterSpawnTrait;
      const trait = String(spec.trait || '类人');
      const pools = [state.encounter.deck || [], state.encounter.discard || []];
      let picked = null;
      for (const pool of pools) {
        const idx = pool.findIndex((c) => {
          const key = c.key || c.id;
          const def = (E.ENEMIES && (E.ENEMIES[key] || E.ENEMIES[c.key])) || {};
          const traits = String(c.traits || def.traits || '');
          return traits.indexOf(trait) >= 0;
        });
        if (idx >= 0) { picked = { pool: pool, idx: idx, card: pool[idx] }; break; }
      }
      if (picked) {
        picked.pool.splice(picked.idx, 1);
        spawnAt(state, picked.card.key || picked.card.id, spec.at || 'here', ctx);
        log(state, '查找遭遇牌库/弃牌堆，找到「' + trait + '」敌人：' + (picked.card.name || picked.card.key));
      } else if (spec.fallback) {
        spawnAt(state, spec.fallback, spec.at || 'here', ctx);
        log(state, '没有找到「' + trait + '」敌人，改为生成备用敌人。');
      }
      return;
    }
    if (op.controlStory) {
      const key = typeof op.controlStory === 'string' ? op.controlStory : op.controlStory.key;
      state.storyAssets = state.storyAssets || [];
      const sa = state.storyAssets.find((a) => a.key === key);
      if (sa && inv) {
        sa.controller = inv.id;
        if (sa.location === 'setAside') sa.location = inv.location;
        log(state, inv.name + ' 控制了 ' + (sa.name || key));
      }
      return;
    }
    if (op.spawnAtMaxDoom) {
      const spec = op.spawnAtMaxDoom;
      const pool = Object.keys(state.locations).filter((k) => state.locations[k].inPlay !== false);
      pool.sort((a, b) => (Number(state.locations[b].doom) || 0) - (Number(state.locations[a].doom) || 0));
      spawnAt(state, spec.enemy || spec.key, pool[0], ctx);
      return;
    }
    if (op.spawn) {
      const spec = op.spawn;
      const e = spawnAt(state, spec.enemy || spec.key, spec.at, ctx);
      if (e && spec.damage != null) {
        const pre = scale(state, spec.damage, spec.per);
        e.health = Math.max(1, (Number(e.health) || 0) - pre);
        log(state, e.name + ' 入场时已带有 ' + pre + ' 点伤害');
      }
      return;
    }
    if (op.madnessFromDiscard) {
      const actor = inv || state.inv;
      if (!actor) return;
      const pile = actor.discard || [];
      for (let i = pile.length - 1; i >= 0; i--) {
        if (traitsOf(pile[i]).indexOf('疯狂') >= 0) {
          const card = pile.splice(i, 1)[0];
          actor.hand.push(card);
          log(state, actor.name + ' 从弃牌堆抽回疯狂卡 ' + card);
          return;
        }
      }
      log(state, actor.name + ' 的弃牌堆里没有疯狂卡');
      return;
    }
    if (op.encounterDiscardTrait) {
      const trait = String(op.encounterDiscardTrait);
      const pile = (state.encounter && state.encounter.discard) || [];
      for (let i = pile.length - 1; i >= 0; i--) {
        const card = pile[i];
        const id = typeof card === 'string' ? card : (card.id || card.key);
        const traits = String((typeof card === 'object' && card.traits) || '') + traitsOf(id);
        if (traits.indexOf(trait) >= 0) {
          pile.splice(i, 1);
          state.encounterCurrent = card;
          log(state, '从遭遇弃牌堆抽出「' + trait + '」卡：' + (card.name || id));
          const effect = card.effect;
          if (effect && E.helpers.runEncounterEffect) {
            E.helpers.runEncounterEffect(effect, state, card, Math.random, inv);
          } else if ((typeof card === 'object') && (card.type === 'enemy' || card.enemy || card.key) && E.helpers.resolveEncounterCard) {
            E.helpers.resolveEncounterCard(state, card, Math.random, inv);
          }
          return;
        }
      }
      log(state, '遭遇弃牌堆里没有「' + trait + '」卡');
      return;
    }
    if (op.reveal) {
      if (op.reveal === 'all') Object.keys(state.locations).forEach((k) => revealLocation(state, k));
      else list(op.reveal).forEach((k) => revealLocation(state, k));
      return;
    }
    if (op.place) { list(op.place).forEach((k) => placeLocation(state, k)); return; }
    if (op.removeLoc) {
      list(op.removeLoc).forEach((id) => {
        delete state.locations[id];
        Object.values(state.locations).forEach((l) => { l.links = (l.links || []).filter((x) => x !== id); });
      });
      return;
    }
    if (op.putIntoPlay) {
      list(op.putIntoPlay).forEach((id) => {
        const loc = state.locations[id];
        if (!loc) return;
        loc.inPlay = true;
        loc.revealed = true;
        log(state, loc.name + ' 进入游戏。');
      });
      return;
    }
    if (op.moveAllAt) {
      const spec = op.moveAllAt || {};
      (state.players || []).forEach((p) => {
        if (!p.defeated && p.location === spec.from && state.locations[spec.to]) {
          p.location = spec.to;
          p.movedThisTurn = true;
          log(state, p.name + ' 被移到' + state.locations[spec.to].name + '。');
        }
      });
      return;
    }
    if (op.removeLocation) {
      const spec = typeof op.removeLocation === 'object' ? op.removeLocation : { ids: list(op.removeLocation) };
      list(spec.ids || spec.id).forEach((id) => {
        const loc = state.locations[id];
        if (!loc || loc.inPlay === false) return;
        if (E.helpers.runScenarioHook) E.helpers.runScenarioHook(state, 'locationLeftPlay', { location: loc, inv: inv });
        loc.inPlay = false;
        loc.revealed = false;
        if (spec.removeFromGame) {
          loc.removedFromGame = true;
          Object.values(state.locations).forEach((l) => {
            l.links = (l.links || []).filter((x) => x !== id);
          });
          log(state, loc.name + ' 从游戏中移除。');
        } else {
          log(state, loc.name + ' 离开场地，进入弃牌堆。');
        }
      });
      return;
    }
    if (op.shuffleLocationIntoEncounter) {
      const id = op.shuffleLocationIntoEncounter;
      const loc = state.locations[id];
      if (!loc) return;
      if (E.helpers.runScenarioHook) E.helpers.runScenarioHook(state, 'locationLeftPlay', { location: loc, inv: inv });
      loc.inPlay = false;
      loc.revealed = false;
      const card = { key: id, id: id, name: loc.name, type: 'location', locationCard: true };
      state.encounter.deck.push(card);
      const a = state.encounter.deck;
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = a[i]; a[i] = a[j]; a[j] = t;
      }
      log(state, loc.name + ' 被洗回遭遇牌库。');
      return;
    }
    if (op.discardLocationHere) {
      const loc = (ctx.location && ctx.location.id) ? ctx.location : (inv && state.locations[inv.location]);
      if (!loc || loc.inPlay === false) return;
      if (E.helpers.runScenarioHook) E.helpers.runScenarioHook(state, 'locationLeftPlay', { location: loc, inv: inv });
      loc.inPlay = false;
      loc.revealed = false;
      log(state, loc.name + ' 被弃掉。');
      return;
    }
    if (op.discardTopChooseLocation) {
      const spec = op.discardTopChooseLocation;
      const n = Number(spec.count) || 3;
      const seen = {};
      const allowed = [];
      for (let i = 0; i < n; i++) {
        const card = (state.encounter.deck || []).pop();
        if (!card) break;
        state.encounter.discard.push(card);
        if ((card.type === 'location' || card.locationCard) && state.locations[card.key || card.id]) {
          const id = card.key || card.id;
          if (!seen[id]) { seen[id] = true; allowed.push(id); }
        }
      }
      if (!allowed.length) {
        log(state, '弃掉的 ' + n + ' 张遭遇牌里没有地点，无法显现。');
        return;
      }
      state.pendingChoice = {
        id: state.scenario + '-' + (spec.id || 'discardedLocation'),
        kind: 'discardedLocation',
        inv: inv && inv.id, invName: inv && inv.name,
        title: spec.title || '选择被弃掉的地点',
        text: spec.text || '从本次弃掉的地点中选择一个，结算其 Revelation。',
        options: allowed.map((id) => ({ key: id, label: state.locations[id].name })),
        data: { allowed: allowed }
      };
      return;
    }
    if (op.discardUntilLocation) {
      const spec = op.discardUntilLocation === true ? {} : (op.discardUntilLocation || {});
      let picked = null;
      while ((state.encounter.deck || []).length) {
        const card = state.encounter.deck.pop();
        state.encounter.discard.push(card);
        if (card && (card.type === 'location' || card.locationCard)) {
          const id = card.key || card.id;
          if (state.locations[id]) { picked = id; break; }
        }
      }
      if (!picked) { log(state, '遭遇牌库中没有翻到地点。'); return; }
      const loc = state.locations[picked];
      loc.inPlay = true;
      loc.revealed = true;
      log(state, '遭遇牌翻出地点：' + loc.name + ' 进入游戏并结算显现。');
      const scNow = (E.SCENARIOS || {})[state.scenario] || {};
      const onReveal = (scNow._locSpec && scNow._locSpec[picked] && scNow._locSpec[picked].onReveal) || null;
      const who = inv || (state.players && state.players.find((p) => !p.defeated)) || state.inv;
      if (onReveal) runOps(state, who, onReveal, { location: loc });
      if (!state.pendingChoice && spec.thenMove && who) {
        const from = who.location;
        who.location = picked;
        who.movedThisTurn = true;
        log(state, who.name + ' 被卷到 ' + loc.name);
        if (E.helpers.runScenarioHook) E.helpers.runScenarioHook(state, 'encounterMoved', { inv: who, from: from, to: picked, location: loc, card: state.encounterCurrent });
      }
      return;
    }
    if (op.attackAllAnywhere) {
      const key = typeof op.attackAllAnywhere === 'string' ? op.attackAllAnywhere : op.attackAllAnywhere.enemy;
      const e = findEnemy(state, op.attackAllAnywhere)
        || (state.enemies || []).filter((x) => x.health > 0).find((x) => String(x.cardId) === String(key));
      if (!e) return;
      const players = living(state).slice();
      for (let i = 0; i < players.length; i++) {
        if (state.pendingChoice || state.phase === 'ended') break;
        const target = players[i];
        const dmg = Number(e.damage) || 0;
        const hor = Number(e.horror) || 0;
        E.helpers.enemyAttackNow(state, e, target, dmg, hor, { fromAnywhere: true });
      }
      return;
    }
    if (op.join) {
      const spec = Object.assign({}, op.join, { location: op.join.at === 'here' ? (at && at.id) : (op.join.at || 'setAside') });
      if (spec.controller === 'active') spec.controller = (inv && inv.id) || (state.inv && state.inv.id) || null;
      addStoryAsset(state, spec);
      return;
    }
    if (op.resolve) {
      state.pendingResolution = {
        id: state.scenario + '-' + (op.resolve.id || 'res'),
        title: op.resolve.title || '结局', text: op.resolve.text || '',
        choices: list(op.resolve.choices)
      };
      return;
    }
    if (op.moveToward) {
      const e = findEnemy(state, op.moveToward.enemy || 'boss');
      if (!e) return;
      const path = nextStep(state, e.location, op.moveToward.to);
      if (path && path !== e.location) {
        e.location = path;
        log(state, e.name + ' 移动到' + (state.locations[path] ? state.locations[path].name : path));
      }
      if (e.location === op.moveToward.to && op.moveToward.reach) runOps(state, inv, op.moveToward.reach, ctx);
      return;
    }
    if (op.moveEnemy) {
      const e = findEnemy(state, op.moveEnemy.enemy);
      if (!e) return;
      if (op.moveEnemy.to === 'random') {
        const pool = Object.keys(state.locations).filter((k) => state.locations[k].inPlay !== false);
        e.location = pool[Math.floor(Math.random() * pool.length)];
      } else e.location = op.moveEnemy.to;
      return;
    }
    if (op.disengageAll) {
      (state.enemies || []).forEach((e) => {
        e.engaged = false;
        e.engagedWith = [];
      });
      log(state, '所有敌人与调查员解除交战');
      return;
    }
    if (op.moveEnemyAway) {
      const e = findEnemy(state, op.moveEnemyAway.enemy);
      if (!e) return;
      const occupied = new Set((state.players || []).filter((p) => !p.defeated).map((p) => p.location));
      const pool = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false && !occupied.has(id));
      if (!pool.length) return;
      let best = e.location;
      let dist = -1;
      const d = (start, target) => {
        const q = [[start, 0]];
        const seen = new Set([start]);
        while (q.length) {
          const [id, n] = q.shift();
          if (id === target) return n;
          ((state.locations[id] || {}).links || []).forEach((next) => {
            if (!seen.has(next) && state.locations[next]) { seen.add(next); q.push([next, n + 1]); }
          });
        }
        return 999;
      };
      pool.forEach((id) => {
        const n = d(e.location, id);
        if (n > dist) { dist = n; best = id; }
      });
      e.location = best;
      log(state, e.name + ' 退向' + (state.locations[best] ? state.locations[best].name : best));
      return;
    }
    if (op.findEncounter) {
      const f = op.findEncounter;
      const pool = (state.encounter.deck || []).concat(state.encounter.discard || []);
      const idx = pool.findIndex((c) => (f.key ? c.key === f.key : (!f.enemy || (E.ENEMIES[c.key] && !E.ENEMIES[c.key].boss))));
      if (idx >= 0) {
        const card = pool[idx];
        state.encounter.deck = state.encounter.deck.filter((c) => c !== card);
        state.encounter.discard = state.encounter.discard.filter((c) => c !== card);
        if (f.to === 'hand' && inv) inv.hand.push(card.key);
        else spawnAt(state, card.key, f.at, ctx);
      } else if (f.fallback) spawnAt(state, f.fallback, f.at, ctx);
      return;
    }
    if (op.shuffleEncounter) {
      const deck = state.encounter.deck || [];
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = deck[i]; deck[i] = deck[j]; deck[j] = t;
      }
      log(state, '遭遇牌库已混洗');
      return;
    }
    if (op.shuffleDiscard) {
      state.encounter.deck = state.encounter.deck.concat(state.encounter.discard || []);
      state.encounter.discard = [];
      for (let i = state.encounter.deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = state.encounter.deck[i]; state.encounter.deck[i] = state.encounter.deck[j]; state.encounter.deck[j] = t;
      }
      log(state, '遭遇弃牌堆洗回遭遇牌库');
      return;
    }
    if (op.searchDeck) {
      const s = op.searchDeck;
      if (!inv) return;
      const found = [];
      const take = num(s.take, 99);
      for (let i = 0; i < num(s.count, 5) && inv.deck.length; i++) {
        const c = inv.deck.pop();
        const cd = (E.CARDS || {})[c] || {};
        const matchKey = s.key ? c === s.key : true;
        const matchTrait = s.trait ? String(cd.traits || '').indexOf(s.trait) >= 0 : true;
        if (matchKey && matchTrait && found.length < take) found.push(c);
        else inv.discard.push(c);
      }
      found.forEach((c) => inv.hand.push(c));
      log(state, (s.label || '查找牌库') + '：找到 ' + found.length + ' 张');
      return;
    }
    if (op.drawLocation) {
      const deck = state.locationDeck || [];
      const id = deck.shift();
      if (!id) { log(state, '展厅牌库已经空了'); return; }
      placeLocation(state, id);
      log(state, (state.locations[id] ? state.locations[id].name : id) + ' 被放到场上');
      return;
    }
    if (op.cluesToLocation) {
      const n = Number(op.cluesToLocation) || 0;
      if (inv) { const take = Math.min(n, Number(inv.clues) || 0); inv.clues -= take; if (state.locations[op.to]) state.locations[op.to].clues += take; }
      return;
    }
    if (op.tokenReady) {
      const spec = op.tokenReady;
      const token = E.helpers.pickToken(state, Math.random);
      const symbols = spec.symbols || ['skull', 'cultist', 'tablet', 'elder_thing', 'auto_fail'];
      log(state, '揭示混乱标记：' + E.helpers.tokenText(token));
      if (symbols.indexOf(token) >= 0) {
        if (spec.enemy) (state.enemies || []).forEach((e) => { if (e.key === spec.enemy) e.exhausted = false; });
        if (spec.clue && inv) inv.clues += Number(spec.clue) || 0;
        if (spec.resource && inv) inv.resources += Number(spec.resource) || 0;
        if (spec.ops) runOps(state, inv, spec.ops, ctx);
      }
      return;
    }
    if (op.retreatTo) {
      living(state).forEach((p) => { p.location = op.retreatTo.loc; });
      (state.enemies || []).forEach((e) => { if (!e.engagedWith || !e.engagedWith.length) e.location = op.retreatTo.loc; });
      log(state, '所有调查员被赶回' + (state.locations[op.retreatTo.loc] ? state.locations[op.retreatTo.loc].name : op.retreatTo.loc));
      return;
    }
    if (op.collectAllCluesTo) {
      const to = state.locations[op.collectAllCluesTo];
      if (!to) return;
      Object.keys(state.locations).forEach((id) => {
        if (id === to.id) return;
        to.clues = (Number(to.clues) || 0) + (Number(state.locations[id].clues) || 0);
        state.locations[id].clues = 0;
      });
      living(state).forEach((p) => { to.clues = (Number(to.clues) || 0) + (Number(p.clues) || 0); p.clues = 0; });
      log(state, '所有线索被集中到' + to.name);
      return;
    }
    if (op.gatherCluesTo) {
      const to = state.locations[op.gatherCluesTo];
      if (!to) return;
      living(state).forEach((p) => { to.clues = (Number(to.clues) || 0) + (Number(p.clues) || 0); p.clues = 0; });
      log(state, '所有线索被移到' + to.name);
      return;
    }
    if (op.payClues != null) {
      const need = op.payClues * (op.per ? Math.max(1, living(state).length) : 1);
      if ((Number(inv && inv.clues) || 0) < need) { ctx.fail = '线索不够（需要 ' + need + '）'; return; }
      inv.clues -= need;
      return;
    }
    if (op.groupPayClues != null) {
      const here = living(state).filter((p) => !op.at || p.location === op.at);
      const need = op.groupPayClues * (op.per ? Math.max(1, living(state).length) : 1);
      const sum = here.reduce((n, p) => n + (Number(p.clues) || 0), 0);
      if (!here.length || sum < need) { ctx.fail = '这一组调查员的线索不够（需要 ' + need + '）'; return; }
      let due = need;
      here.forEach((p) => { const take = Math.min(due, Number(p.clues) || 0); p.clues -= take; due -= take; });
      return;
    }
    if (op.discardEncounterTop != null) {
      for (let i = 0; i < Number(op.discardEncounterTop) && state.encounter.deck.length; i++) {
        const card = state.encounter.deck.pop();
        state.encounter.discard.push(card);
        log(state, '遭遇：' + card.name);
        if (card.effect) E.helpers.runEncounterEffect(card.effect, state, card, Math.random, inv);
      }
      return;
    }
    if (op.shuffleIntoEncounter) {
      const extra = list(op.shuffleIntoEncounter.cards);
      const keys = list(op.shuffleIntoEncounter.keys);
      const pool = (state.encounter.deck || []).concat(state.encounter.discard || [], extra);
      keys.forEach((k) => { if (!pool.some((c) => c.key === k)) pool.push({ key: k, name: fact(k).name || k }); });
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
      state.encounter.deck = pool;
      state.encounter.discard = [];
      log(state, '遭遇牌库重新洗牌');
      return;
    }
    if (op.readyEnemy) { const e = findEnemy(state, op.readyEnemy); if (e) e.exhausted = false; return; }
    if (op.doomReset) {
      state.agenda.doom = 0;
      Object.keys(state.locations || {}).forEach((id) => { state.locations[id].doom = 0; });
      (state.enemies || []).forEach((e) => { e.doom = 0; });
      return;
    }
    if (op.retreatAll) { living(state).forEach((p) => { p.resigned = true; }); return; }
    if (op.advanceAct) {
      const r = E.helpers.advanceAct(state);
      if (r && r.ok === false) log(state, r.msg || '密谋无法推进');
      return;
    }
    if (op.advanceAgenda) {
      E.helpers.advanceAgenda(state);
      return;
    }
    if (op.label) { state.act.label = op.label; return; }
    if (op.heal) {
      if (inv) {
        if (op.heal.damage) inv.damage = Math.max(0, (Number(inv.damage) || 0) - Number(op.heal.damage));
        if (op.heal.horror) inv.horror = Math.max(0, (Number(inv.horror) || 0) - Number(op.heal.horror));
      }
      return;
    }
    if (op.discardAsset != null) {
      if (inv) {
        const n = Number(op.discardAsset) || 1;
        for (let i = 0; i < n && inv.assets.length; i++) {
          const id = inv.assets.pop();
          inv.discard.push(id);
          log(state, '弃掉支援：' + ((E.CARDS[id] || {}).name || id));
        }
      }
      return;
    }
    if (op.discardAlly != null) {
      if (inv) {
        const idx = (inv.hand || []).findIndex((id) => {
          const c = E.CARDS[id] || {};
          return c.type === 'asset' && /盟友|Ally/.test(String(c.traits || c.subtype || ''));
        });
        if (idx < 0) { ctx.fail = '手里没有盟友支援'; return; }
        inv.discard.push(inv.hand.splice(idx, 1)[0]);
      }
      return;
    }
    if (op.attackAll) {
      const e = findEnemy(state, op.attackAll.enemy || op.attackAll);
      if (!e) return;
      living(state).filter((p) => p.location === e.location).forEach((p) => {
        log(state, e.name + ' 攻击' + p.name);
        E.helpers.takeDamage(state, p, e.damage);
        if (state.phase !== 'ended') E.helpers.takeHorror(state, p, e.horror);
      });
      return;
    }
    if (op.discardPileHorror) {
      const rule = op.discardPileHorror;
      eachLiving(state, (p) => {
        const n = (p.discard || []).length;
        let amount = 0;
        if (n >= num(rule.at10, 10)) amount = num(rule.value10, 2);
        else if (n >= num(rule.at5, 5)) amount = num(rule.value5, 1);
        if (amount) E.helpers.takeHorror(state, p, amount);
      });
      return;
    }
    if (op.peekLocationDeck) {
      const id = (state.locationDeck || [])[0];
      log(state, id ? ('展厅牌库顶：' + (state.locations[id] ? state.locations[id].name : id)) : '展厅牌库是空的');
      return;
    }
    if (op.removeLeftmost) {
      const spec = op.removeLeftmost === true ? {} : op.removeLeftmost;
      const count = num(spec.count, 1);
      for (let i = 0; i < count && state.trainOrder && state.trainOrder.length; i++) {
        const id = state.trainOrder.shift();
        const loc = state.locations[id];
        if (!loc) continue;
        if (spec.defeat !== false) {
          living(state).filter((p) => p.location === id).forEach((p) => { p.defeated = true; p.defeatReason = '车厢被裂缝吞没'; });
        }
        if (spec.discardAssets !== false) {
          (state.players || []).filter((p) => p.location === id).forEach((p) => {
            p.discard = p.discard || [];
            (p.assets || []).forEach((a) => p.discard.push(a));
            p.assets = [];
          });
        }
        if (spec.discardEnemies !== false) {
          const nextId = state.trainOrder[0] || null;
          state.enemies.forEach((e) => {
            if (!e || e.location !== id || e.health <= 0) return;
            if ((e.moveRightWhenLocationLeaves || e.name === '列车主宰') && nextId) {
              e.location = nextId;
              e.engaged = false;
              log(state, e.name + ' 随车厢离场：向右移动到下一个地点。');
            }
          });
          state.enemies = (state.enemies || []).filter((e) => e.location !== id || e.health <= 0);
        }
        if (spec.discardClues !== false) {
          (state.players || []).forEach((p) => { p.clues = 0; });
        }
        const leavingStory = (state.storyAssets || []).filter((sa) => sa && sa.location === id && !sa.setAside);
        leavingStory.forEach((sa) => {
          if (sa.health != null && sa.maxHealth != null) sa.health = 0;
          if (typeof runScenarioHook === 'function') runScenarioHook(state, 'storyAssetLeftPlay', { asset: sa, inv: null });
        });
        state.storyAssets = (state.storyAssets || []).filter((sa) => leavingStory.indexOf(sa) < 0);
        if ((Number(loc.clues) || 0) === 0 && loc.victory) {
          state.victoryDisplay = state.victoryDisplay || [];
          var vId = loc.cardId || loc.id;
          if (!state.victoryDisplay.some((v) => v.id === vId && v.source === 'location')) {
            state.victoryDisplay.push({ id: vId, name: loc.name, victory: Number(loc.victory) || 0, source: 'location' });
          }
          state.flags.trainVictory = true;
        }
        delete state.locations[id];
        Object.values(state.locations).forEach((l) => { l.links = (l.links || []).filter((x) => x !== id); });
        log(state, loc.name + ' 被裂缝吞没，从游戏中移除。');
      }
      return;
    }
    if (op.discardIcons) {
      const spec = op.discardIcons;
      const stat = spec.stat || 'wild';
      const need = num(spec.count, 2);
      const hand = (inv && inv.hand) || [];
      const val = (c) => Number((c.icons || {})[stat] || (c.icons || {}).wild || 0);
      let have = hand.reduce((n, c) => n + val(c), 0);
      if (have >= need) {
        while (have >= need && hand.length) {
          let idx = 0;
          hand.forEach((c, i) => { if (val(c) < val(hand[idx])) idx = i; });
          have -= val(hand[idx]);
          hand.splice(idx, 1);
        }
        log(state, (inv.name || '调查员') + ' 弃掉手牌以支付图标费用');
      } else {
        if (spec.damage) E.helpers.takeDamage(state, inv, spec.damage);
        if (spec.horror) E.helpers.takeHorror(state, inv, spec.horror);
        log(state, (inv.name || '调查员') + ' 手牌图标不足，改为承受伤害');
      }
      return;
    }
    if (op.discardAllClues) { living(state).forEach((p) => { p.clues = 0; }); return; }
    if (op.flipClueToDoom) {
      const at = ctx.location || (inv && state.locations[inv.location]);
      if (!at) return;
      if ((Number(at.clues) || 0) > 0) { at.clues -= 1; state.agenda.doom = (Number(state.agenda.doom) || 0) + 1; }
      log(state, at.name + ' 的 1 个线索被翻成毁灭标记');
      return;
    }
    if (op.sacrificeAlly) {
      const ally = (inv && (inv.assets || []).find((a) => {
        const card = (E.CARDS || {})[a] || a;
        return (card.traits || '').indexOf('盟友') >= 0 || (card.type === 'asset' && (card.slot || '').indexOf('盟友') >= 0);
      }));
      if (ally) {
        const card = (E.CARDS || {})[ally] || {};
        inv.assets = inv.assets.filter((a) => a !== ally);
        state.sacrificePool = state.sacrificePool || [];
        state.sacrificePool.push({ key: ally, name: card.name || '盟友' });
        log(state, (card.name || '一名盟友') + ' 被拖走，放进了潜在牺牲池');
      } else {
        E.helpers.takeDamage(state, inv, num(op.sacrificeAlly.damage, 2));
        log(state, '没有盟友可以牺牲，改为承受伤害');
      }
      return;
    }
    if (op.sinkSacrifice) {
      const need = num(op.sinkSacrifice.min, 1);
      state.sacrificePool = state.sacrificePool || [];
      if (state.sacrificePool.length >= need) {
        const idx = Math.floor(Math.random() * state.sacrificePool.length);
        const gone = state.sacrificePool.splice(idx, 1)[0];
        const name = (gone && (gone.name || gone)) || '一名村民';
        state.agendaSacrifices = state.agendaSacrifices || [];
        state.agendaSacrifices.push({ name: name, reason: 'agenda' });
        state.flags = state.flags || {};
        state.flags.sacrificedToYog = state.flags.sacrificedToYog || [];
        state.flags.sacrificedToYog.push(name);
        log(state, name + ' 被放到密谋牌库底下');
      } else {
        log(state, '潜在牺牲还不够，密谋没有吞掉任何人');
      }
      return;
    }
    if (op.sinkAllSacrifice) {
      state.sacrificePool = state.sacrificePool || [];
      state.agendaSacrifices = state.agendaSacrifices || [];
      state.flags = state.flags || {};
      state.flags.sacrificedToYog = state.flags.sacrificedToYog || [];
      while (state.sacrificePool.length) {
        const gone = state.sacrificePool.splice(Math.floor(Math.random() * state.sacrificePool.length), 1)[0];
        const name = (gone && (gone.name || gone)) || '一名村民';
        state.agendaSacrifices.push({ name: name, reason: 'no-resolution' });
        state.flags.sacrificedToYog.push(name);
        log(state, name + ' 被放到密谋牌库底下');
      }
      return;
    }
    if (op.arcane != null) {
      const n = num(op.arcane, 1);
      const grant = (p) => {
        p.arcaneSpells = (Number(p.arcaneSpells) || 0) + n;
        state.storyAssets = state.storyAssets || [];
        let sa = state.storyAssets.find((a) => a && a.cardId === '02254'
          && String(a.location) === 'setAside' && !a.controller);
        if (!sa) {
          sa = { key: '02254:' + p.id + ':' + Math.random().toString(36).slice(2, 7), cardId: '02254', code: '02254', name: '深奥的咒文', controller: null, location: 'setAside' };
          state.storyAssets.push(sa);
        }
        sa.controller = p.id;
        sa.location = p.location;
        sa.setAside = false;
        log(state, p.name + ' 将「深奥的咒文」放置入场');
      };
      if (op.each) living(state).forEach(grant);
      else if (inv) grant(inv);
      return;
    }
    if (op.spawnReserve) {
      state.storyAssets = state.storyAssets || [];
      const spec = op.spawnReserve;
      const key = spec.enemy || 'brood';
      if (spec.setup) {
        for (let i = 0; i < num(spec.count, 4); i++) state.storyAssets.push({ key: key + 'Reserve', name: '放在一边的子嗣' });
        return;
      }
      const idx = state.storyAssets.findIndex((a) => a.key === key + 'Reserve');
      if (idx < 0) {
        state.flags = state.flags || {};
        state.flags.lastSpawnedEnemyId = null;
        log(state, '没有放在一边的子嗣了');
        return;
      }
      state.storyAssets.splice(idx, 1);
      const at = spec.at || 'random';
      const e = spawnAt(state, key, at, ctx);
      if (e) log(state, e.name + ' 从一边现身');
      return;
    }
    if (op.moveSpawnsRandom) {
      const key = op.moveSpawnsRandom.enemy || 'brood';
      const sc = E.SCENARIOS && E.SCENARIOS[state.scenario];
      (state.enemies || []).filter((e) => e.key === key && e.health > 0).forEach((e) => {
        const pool = Object.keys(state.locations).filter((k) => state.locations[k].inPlay !== false);
        if (!pool.length) return;
        let target = pool[Math.floor(Math.random() * pool.length)];
        if (sc && typeof sc.chooseRandomLocation === 'function') {
          target = sc.chooseRandomLocation(state, pool, {}, target) || target;
        }
        const route = E.helpers.nextStepToward(state, e.location, target);
        const to = (route && (route.step || (typeof route === 'string' ? route : null))) || e.location;
        if (!to || to === e.location) return;
        if (E.helpers.enterEnemyLocation) E.helpers.enterEnemyLocation(state, e, to);
        else e.location = to;
        log(state, e.name + ' 朝' + (state.locations[target] ? state.locations[target].name : target)
          + '的方向移动到' + (state.locations[to] ? state.locations[to].name : to));
      });
      return;
    }
    if (op.clueToEnemy) {
      const spec = op.clueToEnemy;
      const at = (ctx.location && ctx.location.id) || (inv && inv.location);
      const e = (state.enemies || []).find((x) => x.location === at && (x.key === (spec.enemy || 'brood') || /异形/.test(String(x.traits || ''))) && x.health > 0);
      if (!e || !inv) return;
      const n = Math.min(num(spec.upTo, 1), Number(inv.clues) || 0);
      inv.clues -= n;
      e.clues = (Number(e.clues) || 0) + n;
      log(state, n + ' 个线索被放到' + e.name + '身上');
      return;
    }
    if (op.testEachHere) {
      const spec = op.testEachHere;
      const here = (ctx.location && ctx.location.id) || (inv && inv.location);
      const rng = Math.random;
      const waiting = living(state).filter((p) => p.location === here).slice();
      const nextEach = () => {
        const p = waiting.shift();
        if (!p) return;
        let diff = num(spec.difficulty, 3);
        if (spec.difficulty === 'dimensionCount') {
          diff = Object.keys(state.locations).filter((k) => {
            const loc = state.locations[k];
            return loc && loc.inPlay !== false && /次元|异次元|虚空/.test(String(loc.traits || ''));
          }).length;
          diff = Math.min(5, Math.max(0, diff));
        }
        E.helpers.runTestThen(state, spec.stat || 'agility', diff, rng, { inv: p }, (ok) => {
          if (!ok) {
            if (spec.damage) E.helpers.takeDamage(state, p, num(spec.damage, 1));
            if (spec.horror) E.helpers.takeHorror(state, p, num(spec.horror, 0));
            log(state, p.name + ' 检定失败');
          }
          nextEach();
        });
      };
      nextEach();
      return;
    }
    if (op.attachToBrood) {
      const spec = op.attachToBrood;
      const e = (state.enemies || []).find((x) => x.key === (spec.enemy || 'brood') && x.health > 0);
      if (!e) { log(state, '场上没有可以附属的子嗣'); return; }
      e.attached = (e.attached || []).concat([spec.name || '高耸的野兽']);
      e.damage += num(spec.damage, 1);
      e.health += num(spec.health, 1);
      e.maxHealth += num(spec.health, 1);
      log(state, spec.name || '高耸的野兽' + ' 附属到' + e.name);
      if (inv && e.location === inv.location && spec.hitDamage) E.helpers.takeDamage(state, inv, num(spec.hitDamage, 1));
      return;
    }
    if (op.attachImperceptible) {
      const e = (state.enemies || []).find((x) => x.key === 'brood' && x.health > 0 && !x.imperceptible);
      if (!e) { log(state, '场上没有可附属的犹格·索托斯之子'); return; }
      e.imperceptible = true;
      e.elite = true;
      e.clues = Math.max(0, (Number(e.clues) || 0) - 1);
      e.attached = (e.attached || []).concat(['不可察觉的生物']);
      log(state, '不可察觉的生物附属到' + e.name + '，移除 1 线索并获得精英');
      return;
    }
    if (op.testAndAttack) {
      const spec = op.testAndAttack;
      let e = null;
      if (spec.lastSpawned) {
        const id = state.flags && state.flags.lastSpawnedEnemyId;
        e = (state.enemies || []).find((x) => String(x.id) === String(id) && x.health > 0);
        if (!e) log(state, '没有新生成子嗣：仍进行检定，但失败不会被攻击');
      }
      const leadLoc = (state.players && state.players[0] && state.players[0].location) || (state.inv && state.inv.location);
      const here = spec.at === 'lead' ? leadLoc
        : ((e && e.location) || (ctx.location && ctx.location.id) || (inv && inv.location));
      if (!spec.lastSpawned) {
        e = (state.enemies || []).find((x) => x.key === (spec.enemy || 'brood') && x.location === here && x.health > 0);
      }
      const waitAttack = living(state).filter((p) => p.location === here).slice();
      const nextAttack = () => {
        const p = waitAttack.shift();
        if (!p) return;
        E.helpers.runTestThen(state, spec.stat || 'agility', num(spec.difficulty, 4), Math.random, { inv: p }, (ok) => {
          if (!ok) {
            if (e) {
              E.helpers.takeDamage(state, p, e.damage + enemyBonus(state, e, 'enemyDamageBonus'));
              E.helpers.takeHorror(state, p, e.horror);
            }
            log(state, p.name + ' 被' + (e ? e.name : '子嗣') + '攻击');
          }
          nextAttack();
        });
      };
      nextAttack();
      return;
    }
    if (op.endTurnNow) {
      if (inv) { inv.actions = 0; log(state, inv.name + ' 立刻结束回合'); }
      return;
    }
    if (op.moveSpawnsToMe) {
      const key = op.moveSpawnsToMe === true ? 'brood' : op.moveSpawnsToMe.enemy;
      const dest = (inv && inv.location) || (ctx.location && ctx.location.id);
      (state.enemies || []).filter((e) => e.key === key && e.health > 0).forEach((e) => {
        const step = nextStep(state, e.location, dest);
        if (step && step !== e.location) {
          if (E.helpers.enterEnemyLocation) E.helpers.enterEnemyLocation(state, e, step);
          else e.location = step;
          log(state, e.name + ' 朝你移动到' + (state.locations[step] ? state.locations[step].name : step));
        }
      });
      return;
    }
    if (op.discardPerAction) {
      const left = Number(inv && inv.actions) || 0;
      for (let i = 0; i < left * num(op.discardPerAction, 1); i++) {
        if (inv && inv.deck.length) inv.discard.push(inv.deck.pop());
      }
      log(state, '按剩余行动弃掉 ' + left * num(op.discardPerAction, 1) + ' 张牌');
      return;
    }
    if (op.horrorPerAction) {
      const left = Number(inv && inv.actions) || 0;
      if (inv) E.helpers.takeHorror(state, inv, left * num(op.horrorPerAction, 1));
      return;
    }
    if (op.discardUntilEnemy) {
      let e = null;
      for (let i = 0; i < 12 && state.encounter.deck.length; i++) {
        const c = state.encounter.deck.shift();
        state.encounter.discard.push(c);
        if (c.type === 'enemy') { e = c; break; }
      }
      if (e) {
        log(state, '弃到敌人：' + (e.name || e.id) + '，直接在本地点生成');
        spawnAt(state, e.key || e.id, (ctx.location && ctx.location.id) || (inv && inv.location), ctx);
      } else log(state, '遭遇牌库没有弃出敌人');
      return;
    }
    if (op.removeDoom != null) {
      state.agenda.doom = Math.max(0, (Number(state.agenda.doom) || 0) - Number(op.removeDoom));
      return;
    }
    if (op.locationDoom != null) {
      const loc = (ctx.location && ctx.location.id) ? state.locations[ctx.location.id] : (inv && state.locations[inv.location]);
      if (loc) {
        const add = scale(state, op.locationDoom, op.per);
        loc.doom = Math.max(0, (Number(loc.doom) || 0) + add);
        log(state, loc.name + ' 放置 ' + add + ' 个毁灭标记');
      }
      return;
    }
    if (op.removeLocationDoom != null) {
      const loc = (ctx.location && ctx.location.id) ? state.locations[ctx.location.id] : (inv && state.locations[inv.location]);
      if (loc) {
        const n = Math.max(1, Number(op.removeLocationDoom) || 1);
        loc.doom = Math.max(0, (Number(loc.doom) || 0) - n);
        log(state, loc.name + ' 移除 ' + n + ' 个毁灭标记');
      }
      return;
    }
    if (op.clearAllLocationClues) {
      Object.keys(state.locations).forEach((id) => {
        const loc = state.locations[id];
        if (!loc || loc.inPlay === false) return;
        loc.clues = 0;
      });
      log(state, '所有地点的线索被移除');
      return;
    }
    if (op.placeRandomPath) {
      const spec = op.placeRandomPath;
      const pool = (state.storyAssets || []).filter((a) => a.key && (spec.keys
        ? spec.keys.indexOf(a.key) >= 0
        : a.key.indexOf(spec.prefix || '0228') === 0));
      if (!pool.length) { log(state, '没有可放置的分岔路'); return; }
      const pick = pool[Math.floor(Math.random() * pool.length)];
      state.storyAssets = state.storyAssets.filter((a) => a.key !== pick.key);
      const loc = placeLocation(state, pick.key);
      if (loc) {
        loc.revealed = false;
        loc.links = (spec.links || []).filter((id) => state.locations[id]);
        (loc.links || []).forEach((id) => { state.locations[id].links = (state.locations[id].links || []).concat([pick.key]); });
        log(state, loc.name + ' 被放置入场');
      }
      return;
    }
    if (op.removeEnemy) {
      const e = findEnemy(state, op.removeEnemy);
      if (e) {
        state.enemies = state.enemies.filter((x) => x.id !== e.id);
        if (inv && inv.engagedWith) inv.engagedWith = inv.engagedWith.filter((id) => id !== e.id);
        log(state, e.name + ' 离场');
      }
      return;
    }
    if (op.shuffleWeaknessAtTrait) {
      const cards = E.CARDS || {};
      (state.players || []).forEach((p) => {
        const loc = state.locations[p.location];
        if (!loc || String(loc.traits || '').indexOf(op.shuffleWeaknessAtTrait) < 0) return;
        const weak = (p.discard || []).filter((id) => {
          const c = cards[id] || {};
          return c.weakness || c.type === 'weakness' || c.subtype === 'weakness' || c.subtype === 'basicweakness';
        });
        if (!weak.length) return;
        p.discard = p.discard.filter((id) => weak.indexOf(id) < 0);
        p.deck = (p.deck || []).concat(weak);
        for (let i = p.deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const t = p.deck[i]; p.deck[i] = p.deck[j]; p.deck[j] = t;
        }
        log(state, p.name + ' 把 ' + weak.length + ' 张弱点洗回牌库');
      });
      return;
    }
    if (op.shuffleWeakness) {
      const cards = E.CARDS || {};
      (state.players || []).forEach((p) => {
        const weak = (p.discard || []).filter((id) => {
          const c = cards[id] || {};
          return c.weakness || c.type === 'weakness' || c.subtype === 'weakness' || c.subtype === 'basicweakness';
        });
        if (!weak.length) return;
        p.discard = p.discard.filter((id) => weak.indexOf(id) < 0);
        p.deck = (p.deck || []).concat(weak);
        for (let i = p.deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const t = p.deck[i]; p.deck[i] = p.deck[j]; p.deck[j] = t;
        }
        log(state, p.name + ' 把 ' + weak.length + ' 张弱点洗回牌库');
      });
      return;
    }
    if (op.attackAllEnemy) {
      const e = findEnemy(state, op.attackAllEnemy);
      if (e) {
        living(state).forEach((p) => {
          if (p.defeated) return;
          E.helpers.takeDamage(state, p, Number(e.damage) || 0);
          if (state.phase !== 'ended') E.helpers.takeHorror(state, p, Number(e.horror) || 0);
          log(state, e.name + ' 攻击 ' + p.name);
        });
      }
      return;
    }
    if (op.flipAllLocations) {
      const peak = op.flipAllLocations.peak || '02284';
      Object.keys(state.locations).forEach((k) => {
        if (k === peak) return;
        const l = state.locations[k];
        l.revealed = false;
        l.clues = 0;
      });
      (state.players || []).forEach((p) => { if (!p.defeated && p.location && state.locations[p.location]) p.location = peak; });
      (state.enemies || []).forEach((e) => { if (e.location && state.locations[e.location]) e.location = peak; });
      if (state.locations[peak]) state.locations[peak].revealed = true;
      log(state, '所有地点翻回未揭示面，调查员与敌人被卷向 ' + (state.locations[peak] || {}).name);
      return;
    }
    if (op.wormhole) {
      const pool = Object.keys(state.locations).filter((k) => state.locations[k].inPlay !== false && k !== (inv && inv.location));
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick && inv) {
        const l = state.locations[pick];
        l.revealed = true;
        const from = inv.location;
        inv.location = pick;
        log(state, '虫洞把 ' + inv.name + ' 卷到 ' + l.name);
        if (typeof runScenarioHook === 'function') runScenarioHook(state, 'encounterMoved', { inv: inv, from: from, to: pick, location: l, card: state.encounterCurrent });
      }
      return;
    }
    if (op.discardRandomHand) {
      const n = num(op.discardRandomHand, 1);
      for (let i = 0; i < n && inv && inv.hand.length; i++) {
        const idx = Math.floor(Math.random() * inv.hand.length);
        const card = inv.hand.splice(idx, 1)[0];
        inv.discard.push(card);
        log(state, inv.name + ' 随机弃掉 ' + ((E.CARDS && E.CARDS[card] && E.CARDS[card].name) || card));
      }
      return;
    }
    if (op.revealRandomDimension) {
      const spec = op.revealRandomDimension || {};
      const pool = (spec.cards || []).filter((id) => state.locations[id] && !state.locations[id].revealed);
      if (!pool.length) { log(state, '没有未揭示的次元地点'); return; }
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const loc = state.locations[pick];
      loc.revealed = true;
      loc.inPlay = true;
      log(state, '显现 ' + loc.name);
      const scNow = (E.SCENARIOS || {})[state.scenario] || {};
      const onReveal = (scNow._locSpec && scNow._locSpec[pick] && scNow._locSpec[pick].onReveal) || null;
      const who = inv || (ctx.payload && state.players && state.players.find((p) => p.id === ctx.payload.invId)) || state.inv;
      if (onReveal) runOps(state, who, onReveal, { location: loc });
      return;
    }
    if (op.damageEach) {
      living(state).forEach((p) => E.helpers.takeDamage(state, p, Number(op.damageEach) || 1));
      log(state, '每位调查员受到 ' + (Number(op.damageEach) || 1) + ' 点伤害');
      return;
    }
    if (op.horrorEach) {
      living(state).forEach((p) => E.helpers.takeHorror(state, p, Number(op.horrorEach) || 1));
      log(state, '每位调查员受到 ' + (Number(op.horrorEach) || 1) + ' 点恐惧');
      return;
    }
    if (op.testEachByFlag) {
      const spec = op.testEachByFlag;
      const raw = state.flags && state.flags[spec.flag || 'sacrificedToYog'];
      const n = Array.isArray(raw) ? raw.length : (Number(raw) || 0);
      if (n <= 0) { log(state, '没有需要结算的名单记录。'); return; }
      const damagePer = Number(spec.damage) || 1;
      living(state).forEach((p) => {
        E.helpers.runTestThen(state, spec.stat || 'will', n, Math.random, { inv: p }, (ok) => {
          if (!ok) {
            const by = Math.max(1, Number(state.lastTest && state.lastTest.by) || 1);
            E.helpers.takeDamage(state, p, by * damagePer);
            log(state, p.name + ' 意志检定失败 ' + by + ' 点，受到 ' + (by * damagePer) + ' 点伤害。');
          }
          return { ok: true, state: state };
        });
      });
      return;
    }
    if (op.teleport) {
      if (inv && state.locations[op.teleport]) {
        const from = inv.location;
        inv.location = op.teleport;
        log(state, inv.name + ' 被移到' + state.locations[op.teleport].name);
        if (typeof runScenarioHook === 'function') runScenarioHook(state, 'encounterMoved', { inv: inv, from: from, to: op.teleport, location: state.locations[op.teleport] });
      }
      return;
    }
    if (op.nextDamage) {
      if (inv) inv.nextDamage = (Number(inv.nextDamage) || 0) + Number(op.nextDamage);
      log(state, (inv && inv.name) + ' 下一次受伤 +' + op.nextDamage);
      return;
    }
    if (op.presentLocations) {
      const pool = list(op.presentLocations.cards || op.presentLocations).filter((id) => state.locations[id] && !state.locations[id].revealed);
      if (!pool.length) { log(state, '没有可显现的地点'); return; }
      state.pendingChoice = {
        id: state.scenario + '-' + (op.presentLocations.id || 'pickLoc'),
        title: op.presentLocations.title || '选择要显现的地点',
        text: op.presentLocations.text || '',
        inv: inv && inv.id,
        invName: inv && inv.name,
        options: pool.map((id) => ({ key: id, label: state.locations[id].name }))
      };
      return;
    }
    if (op.revealChosen) {
      const pick = ctx.payload && ctx.payload.choice;
      const loc = state.locations[pick];
      if (!loc) return;
      loc.revealed = true;
      loc.inPlay = true;
      log(state, '显现 ' + loc.name);
      const scNow = (E.SCENARIOS || {})[state.scenario] || {};
      const onReveal = (scNow._locSpec && scNow._locSpec[pick] && scNow._locSpec[pick].onReveal) || null;
      const who = inv || (ctx.payload && state.players && state.players.find((p) => p.id === ctx.payload.invId)) || state.inv;
      if (onReveal) runOps(state, who, onReveal, { location: loc });
      return;
    }
    if (op.log) { log(state, op.log); return; }
  }

  function nextStep(state, from, to) {
    if (!from || !to || from === to) return from;
    const seen = { [from]: true };
    const queue = [[from]];
    while (queue.length) {
      const path = queue.shift();
      const here = path[path.length - 1];
      for (const nxt of ((state.locations[here] || {}).links || [])) {
        if (seen[nxt] || !state.locations[nxt]) continue;
        if (nxt === to) return path.length > 1 ? path[1] : nxt;
        seen[nxt] = true;
        queue.push(path.concat(nxt));
      }
    }
    return from;
  }

  /* ---------------- 触发器装配 ---------------- */

  const EVENTS = {
    setup: 'setup',
    enter: 'enterLocation',
    leave: 'leaveLocation',
    investigate: 'investigate',
    test: 'testResolved',
    actAdvance: 'actAdvanced',
    agendaAdvance: 'agendaAdvanced',
    enemyDefeat: 'enemyDefeated',
    enemyDamaged: 'enemyDamaged',
    roundEnd: 'roundEnd',
    enemyPhase: 'enemyPhaseStart',
    enemyPhaseEnd: 'enemyPhaseEnd',
    choice: 'choiceResolved'
  };

  function compileTriggers(sc) {
    const triggers = { setup: [], enter: [], leave: [], investigate: [], test: [], actAdvance: [], agendaAdvance: [], enemyDefeat: [], enemyDamaged: [], roundEnd: [], enemyPhase: [], enemyPhaseEnd: [], choice: [] };
    const push = (event, when, ops) => { if (ops && list(ops).length) triggers[event].push({ when: when || undefined, ops: list(ops) }); };

    Object.keys(sc.locations).forEach((id) => {
      const ov = (sc._locSpec || {})[id] || {};
      push('enter', { loc: id, revealOnly: !!ov.revealOnly }, ov.onEnter);
      push('enter', { loc: id, revealOnly: true }, ov.onReveal);
      push('investigate', { loc: id, success: false }, ov.onInvestigateFail);
      push('test', { loc: id, success: false }, ov.onTestFail);
      push('leave', { from: id }, ov.onLeave);
    });
    (sc._actSpec || []).forEach((a, i) => push('actAdvance', { stage: i + 2 }, a && a.onAdvance));
    (sc._agendaSpec || []).forEach((a, i) => {
      push('agendaAdvance', { stage: i + 2 }, a && a.onAdvance);
      if (i === (sc._agendaSpec || []).length - 1) push('agendaAdvance', { stage: i + 1, terminal: true }, a && a.onAdvance);
    });
    Object.keys(sc.enemies || {}).forEach((key) => push('enemyDefeat', { enemy: key }, (sc.enemies[key] || {}).onDefeat));
    ['enter', 'leave', 'investigate', 'test', 'actAdvance', 'agendaAdvance', 'enemyDefeat', 'enemyDamaged', 'roundEnd', 'enemyPhase', 'enemyPhaseEnd', 'choice'].forEach((name) => {
      (sc.on && sc.on[name] ? list(sc.on[name]) : []).forEach((entry) => {
        if (entry && (entry.when || entry.ops)) push(name, entry.when, entry.ops);
        else push(name, null, entry);
      });
    });
    return triggers;
  }

  function matches(state, payload, when) {
    if (!when) return true;
    const p = payload || {};
    const locId = (p.location && p.location.id) || (p.to && p.to.id) || (p.inv && p.inv.location) || null;
    if (when.id && p.id !== when.id) return false;
    if (when.loc && locId !== when.loc) return false;
    if (when.to && (!p.to || p.to.id !== when.to)) return false;
    if (when.from && (!p.from || p.from.id !== when.from)) return false;
    if (when.stage != null && p.stage !== when.stage) return false;
    if (when.terminal != null && !!p.terminal !== !!when.terminal) return false;
    if (when.success != null && !!p.success !== !!when.success) return false;
    if (when.stat && p.stat !== when.stat) return false;
    if (when.enemy && (!p.enemy || p.enemy.key !== when.enemy)) return false;
    if (when.flag && !state.flags[when.flag]) return false;
    if (when.noFlag && state.flags[when.noFlag]) return false;
    if (when.actStage != null && state.act.stage !== when.actStage) return false;
    if (when.agendaStage != null && state.agenda.stage !== when.agendaStage) return false;
    if (when.locClues != null) {
      const loc = p.location || (p.to && state.locations[p.to.id]);
      if (!loc || Number(loc.clues) > Number(when.locClues)) return false;
    }
    if (when.revealOnly) {
      if (p.wasRevealed) return false;
      if (!p.to || p.wasRevealed) return false;
    }
    if (when.choice && p.choice !== when.choice) return false;
    return true;
  }

  function installHooks(sc) {
    const triggers = compileTriggers(sc);
    sc.hooks = sc.hooks || {};
    Object.keys(EVENTS).forEach((name) => {
      const hookName = EVENTS[name];
      const entries = triggers[name];
      if (!entries || !entries.length) return;
      sc.hooks[hookName] = (state, payload) => {
        entries.forEach((entry) => {
          if (!matches(state, payload, entry.when)) return;
          const inv = (payload && payload.inv) || state.inv;
          runOps(state, inv, entry.ops, { location: (payload && payload.location) || (inv && state.locations[inv.location]), payload: payload, investigate: name === 'investigate' });
        });
      };
    });
  }

  /* ---------------- 对外入口 ---------------- */

  function applySetupExtras(state, sc, rng) {
    (sc.setup || []).forEach((op) => {
      if (!op || !op.op) return;
      if (op.op === 'setAside') (op.cards || []).forEach((id) => addStoryAsset(state, { key: id, name: fact(id).name || id, location: 'setAside' }));
      if (op.op === 'variant') {
        const pool = (op.cards || []).slice();
        const keep = num(op.pick, 1);
        for (let i = 0; i < keep && pool.length; i++) {
          const idx = Math.floor(Math.random() * pool.length);
          pool.splice(idx, 1);
        }
        pool.forEach((id) => {
          delete state.locations[id];
          Object.values(state.locations).forEach((l) => { l.links = (l.links || []).filter((x) => x !== id); });
        });
      }
      if (op.op === 'shadowSpawned') {
        if (E.helpers && E.helpers.shadowSpawned) E.helpers.shadowSpawned(state, Number(op.shadowSpawned) || 0);
      }
      if (op.op === 'locationDeck') {
        const inner = (op.cards || []).slice();
        const remove = Math.max(0, num(op.randomRemove, 0));
        for (let i = 0; i < remove && inner.length; i++) {
          inner.splice(Math.floor(Math.random() * inner.length), 1);
        }
        const shuffled = [];
        while (inner.length) shuffled.push(inner.splice(Math.floor(Math.random() * inner.length), 1)[0]);
        const top = shuffled.slice(0, num(op.top, 3));
        const bottom = shuffled.slice(num(op.top, 3)).concat(op.barrier ? [op.barrier] : []);
        state.locationDeck = top.concat(bottom);
      }
      if (op.op === 'inPlay') (op.cards || []).forEach((id) => { if (state.locations[id]) state.locations[id].inPlay = op.value !== false; });
      if (op.op === 'startAtAny') {
        const id = (op.cards || []).find((x) => state.locations[x]);
        if (id) {
          living(state).forEach((p) => { p.location = id; });
          state.locations[id].revealed = true;
          state.start = id;
        }
      }
      if (op.op === 'spawnReserve') {
        state.storyAssets = state.storyAssets || [];
        const key = op.enemy || 'brood';
        for (let i = 0; i < num(op.count, 4); i++) state.storyAssets.push({ key: key + 'Reserve', name: '放在一边的子嗣' });
      }
      if (op.op === 'train') {
        const cars = (op.cars || []).slice();
        for (let i = cars.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [cars[i], cars[j]] = [cars[j], cars[i]];
        }
        const pick = op.pick == null ? cars.length : Math.max(1, Math.min(cars.length, num(op.pick, cars.length)));
        const selected = cars.slice(0, pick);
        const engines = (op.engines || []).slice();
        const engine = engines[Math.floor(Math.random() * engines.length)] || engines[0];
        const order = selected.concat([engine]).filter((id) => state.locations[id]);
        order.forEach((id, i) => {
          const L = state.locations[id];
          L.inPlay = true;
          L.clearLeft = true;
          L.links = [order[i - 1], order[i + 1]].filter(Boolean);
          L.x = [15, 50, 85][i % 3];
          L.y = 14 + Math.floor(i / 3) * 22;
        });
        engines.filter((x) => x !== engine).forEach((id) => {
          if (!state.locations[id]) return;
          if (op.keepUnused) state.locations[id].inPlay = false;
          else delete state.locations[id];
          Object.values(state.locations).forEach((l) => { l.links = (l.links || []).filter((x) => x !== id); });
        });
        Object.keys(state.locations).filter((id) => order.indexOf(id) < 0).forEach((id) => {
          if (op.keepUnused) { state.locations[id].inPlay = false; return; }
          state.locations[id].inPlay = false;
          state.locations[id].removedFromGame = true;
        });
        Object.values(state.locations).forEach((l) => { l.links = (l.links || []).filter((x) => order.indexOf(x) >= 0); });
        state.trainOrder = order;
        living(state).forEach((p) => { p.location = order[0]; });
        if (state.locations[order[0]]) state.locations[order[0]].revealed = true;
      }
    });
  }

  E.defineScenario = function (spec) {
    const key = spec.key;
    const graph = parseMap(spec.map);
    const sid = spec.scenarioId || key.replace(/^oa_/, '');
    const meta = spec.meta || {};
    const sc = {
      id: key,
      cardId: sid,
      chapter: spec.chapter || meta.chapter,
      campaign: spec.campaign || meta.campaign || 'The Dunwich Legacy',
      fidelity: spec.fidelity || 'manual',
      name: spec.name || fact(sid).name || meta.name,
      subtitle: spec.subtitle || spec.englishName || fact(sid).englishName || meta.subtitle,
      englishName: spec.englishName || fact(sid).englishName,
      order: spec.order || meta.order,
      next: spec.next || meta.next || null,
      xp: num(spec.xp, 3),
      campaignFlags: spec.campaignFlags || null,
      start: spec.start,
      startLabel: spec.startLabel || ('进入' + (fact(spec.start).name || '起点')),
      canResign: spec.canResign !== false,
      bossResolveOnDefeat: !!spec.bossResolveOnDefeat,
      resignAt: spec.resignAt || null,
      resignResolution: spec.resignResolution || null,
      resignMark: !!spec.resignMark,
      cluesPerInvestigator: !!spec.cluesPerInvestigator,
      how: spec.how || '',
      intro: spec.intro || fmt(fact(sid).flavor) || '',
      locations: {},
      act: [],
      agenda: [],
      encounters: spec.encounters || [],
      resolutions: spec.resolutions || {},
      skipMythosDoom: !!spec.skipMythosDoom,
      skipMythosEncounter: spec.skipMythosEncounter || false,
      explore: !!spec.explore,
      winText: spec.winText || '',
      loseText: spec.loseText || ''
    };
    Object.keys(graph).forEach((id) => { if (!sc.locations[id]) sc.locations[id] = null; });
    (spec.locations ? Object.keys(spec.locations) : []).forEach((id) => { if (!sc.locations[id]) sc.locations[id] = null; });
    if (spec.start) sc.locations[spec.start] = null;
    const locSpec = spec.locations || {};
    Object.keys(sc.locations).forEach((id) => {
      sc.locations[id] = buildLocation(sc, id, graph, locSpec[id] || {});
      if (Number.isFinite(locSpec[id] && locSpec[id].x) && Number.isFinite(locSpec[id] && locSpec[id].y)) {
        sc.locations[id].x = locSpec[id].x;
        sc.locations[id].y = locSpec[id].y;
      }
    });
    sc._locSpec = locSpec;
    layout(sc, graph);

    sc.act = (spec.act || []).map((a, i) => buildAct(sc, a, i));
    sc.agenda = (spec.agenda || []).map((a, i) => buildAgenda(a, i));
    sc.actTracks = (spec.actTracks || []).map((t) => Object.assign({}, t, {
      defs: (t.act || []).map((a, i) => buildAct(sc, a, i))
    }));
    sc.actAll = sc.act.slice();
    sc.actTracks.forEach((t) => t.defs.forEach((a) => {
      if (!sc.actAll.some((x) => x.cardId === a.cardId && x.stage === a.stage)) sc.actAll.push(a);
    }));
    sc._actSpec = spec.act || [];
    sc._agendaSpec = spec.agenda || [];

    if (spec.enemies && E.registerContent) {
      const enemies = {};
      Object.keys(spec.enemies).forEach((k) => {
        const def = spec.enemies[k];
        const f = fact(def.card || '');
        enemies[k] = Object.assign({
          name: def.name || f.name || k,
          fight: num(def.fight, num(f.fight, 3)),
          evade: num(def.evade, num(f.evade, 3)),
          health: num(def.health, num(f.health, 3)),
          healthPerInvestigator: !!(def.healthPerInvestigator || f.healthPerInvestigator),
          damage: num(def.damage, num(f.damage, 1)),
          horror: num(def.horror, num(f.horror, 1)),
          traits: def.traits || f.traits || '',
          text: fmt(f.text)
        }, def, { cardId: def.card || null, card: undefined });
      });
      E.registerContent({ enemies: enemies });
      sc.enemies = enemies;
    }

    if (spec.encounters) {
      const cards = [];
      spec.encounters.forEach((card, i) => {
        if (typeof card === 'string') {
          const f = fact(card);
          cards.push({ key: card, name: f.name || card, text: fmt(f.text) });
          return;
        }
        const f = fact(card.id || card.key || '');
        const item = Object.assign({ key: card.key || card.id || ('enc' + i), name: card.name || f.name, text: fmt(card.text || f.text) }, card);
        if (card.ops) {
          const effect = 'sc_' + key + '_' + (card.id || card.key || i);
          E.registerEncounterEffect(effect, (state, c, rng, inv) => runOps(state, inv, card.ops, { location: state.locations[inv.location] }));
          item.effect = effect;
        }
        const copies = Math.max(1, Number(card.quantity) || 1);
        for (let q = 0; q < copies; q++) cards.push(item);
      });
      sc.encounters = cards;
    }

    // 地点能力：声明式 {label, cost, ops}
    const abilities = {};
    Object.keys(locSpec).forEach((id) => {
      if (!locSpec[id] || !locSpec[id].ability) return;
      const ab = locSpec[id].ability;
      abilities[id] = {
        label: ab.label,
        cost: num(ab.cost, 1),
        use(state, inv, loc, rng) {
          if (ab.once && state.flags[ab.once]) return { ok: false, msg: ab.onceText || '这个行动本场游戏已经用过了' };
          const roundKey = ab.oncePerRound ? ('__round:' + ab.oncePerRound) : null;
          if (roundKey && state.flags[roundKey] === state.round) {
            return { ok: false, msg: ab.roundText || '这个行动本轮已经用过了' };
          }
          if (ab.resources && (inv.resources || 0) < ab.resources) return { ok: false, msg: '资源不足' };
          if (typeof ab.use === 'function') {
            const custom = ab.use(state, inv, state.locations[inv.location], rng);
            if (custom && custom.ok === false) return custom;
            if (ab.once) state.flags[ab.once] = true;
            if (roundKey) state.flags[roundKey] = state.round;
            return custom || { text: ab.text || ab.label };
          }
          if (ab.resources) inv.resources -= ab.resources;
          if (ab.once) state.flags[ab.once] = true;
          if (roundKey) state.flags[roundKey] = state.round;
          const ctx = { location: loc };
          runOps(state, inv, ab.ops, ctx);
          if (ctx.fail) return { ok: false, msg: ctx.fail };
          return { text: ab.text || ab.label };
        }
      };
    });
    if (Object.keys(abilities).length) sc.locationAbilities = abilities;

    sc.setup = spec.setup || [];
    sc.on = spec.on || {};
    sc.alienRage = !!spec.alienRage;
    if (spec.agendaDoomGuard) {
      sc.agendaDoomGuard = (state) => runOps(state, state.inv, spec.agendaDoomGuard, { location: state.locations[state.inv.location] });
    }
    installHooks(sc);
    const baseSetup = sc.hooks && sc.hooks.setup;
    sc.hooks = sc.hooks || {};
    sc.hooks.setup = (state, payload) => {
      applySetupExtras(state, sc);
      if (baseSetup) baseSetup(state, payload);
    };
    E.registerContent({ scenarios: { [key]: sc } });
    return sc;
  };

  E.runOps = runOps;
})();
