/* 诡镇奇谈 · The Dream-Eaters / 梦境 eater
 *
 * 官方顺序第一章：06039 梦境门外 / Beyond the Gates of Sleep（序章）
 * 卡面事实来自 arkham-official-tde-cards.js。
 */
(function () {
  const E = window.ArkhamEngine;
  if (!E || !E.defineScenario || !E.registerScenarioCards) return;
  E.registerScenarioCards((window.ArkhamTdeCards || {}).cards || {});

  const F = () => E.SCENARIO_FACTS || {};
  const fact = (id) => F()[id] || E.CARDS[id] || {};
  const living = (state) => E.helpers.livingPlayers(state);
  const log = (state, text) => E.helpers.log(state, text);
  const at = (state, id) => state.locations[id];
  const has = (state, id) => !!(state.locations[id] && state.locations[id].inPlay !== false);
  const playerCount = (state) => Math.max(1, living(state).length);

  function wrapHook(sc, name, fn) {
    const base = sc.hooks[name];
    sc.hooks[name] = function (state, payload) {
      if (base) base(state, payload);
      if (!state || state.phase === 'ended') return;
      fn(state, payload || {});
    };
  }

  function allAtLocationAttack(state, e) {
    living(state).filter((p) => p.location === e.location).forEach((p) => {
      log(state, e.name + '攻击' + p.name);
      E.helpers.takeDamage(state, p, Math.max(0, Number(e.damage) || 0));
      if (state.phase !== 'ended') {
        E.helpers.takeHorror(state, p, Math.max(0, Number(e.horror) || 0) + (Number(at(state, e.location) && at(state, e.location).enemyHorrorBonus) || 0));
      }
    });
  }

  const ENEMY_DEFS = {
    e06057: { name: '卡曼塔', card: '06057', cardId: '06057', fight: 2, evade: 2, health: 3, damage: 1, horror: 0, traits: '幻梦境. 监守. 精英', text: '冷漠。反击。谈判：检定意志或智力(2)，每调查员难度+1。', aloof: true, retaliate: true, parley: { custom: true } },
    e06058: { name: '纳什特', card: '06058', cardId: '06058', fight: 2, evade: 2, health: 3, damage: 0, horror: 1, traits: '幻梦境. 监守. 精英', text: '冷漠。反击。谈判：检定战力或敏捷(2)，每调查员难度+1。', aloof: true, retaliate: true, parley: { custom: true } },
    e06060: { name: '辛劳的古革巨人', card: '06060', cardId: '06060', fight: 5, evade: 2, health: 5, damage: 3, horror: 1, traits: '怪物. 古革巨人', text: '猎手。辛劳的古革巨人不能进入魔幻小路。', hunter: true },
    e06061: { name: '远古祖格鼠', card: '06061', cardId: '06061', fight: 3, evade: 3, health: 3, damage: 1, horror: 1, traits: '生物. 祖格鼠. 精英', text: '生成：任意魔幻森林。冷漠。敌军阶段开始时若重整，给每个祖格鼠蜂拥敌人加 1 张蜂拥卡。', aloof: true, spawnAnyTrait: '魔幻森林' }
  };
  E.registerContent({ enemies: ENEMY_DEFS });

  E.registerEncounterEffect('tde06039ForestLost', (state, card, rng, inv) => {
    if (!inv || !state.locations[inv.location] || String(state.locations[inv.location].traits || '').indexOf('魔幻森林') < 0) {
      log(state, '森林迷途：不在魔幻森林，没有效果。');
      return;
    }
    E.helpers.runTestThen(state, 'will', 3, rng, { inv: inv }, (ok) => {
    if (!ok) {
      inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
      E.helpers.takeHorror(state, inv, 1);
      log(state, inv.name + '在森林中迷路：失去 1 个行动并受到 1 点恐惧。');
    }
    });
  });

  const FORESTS = ['06050', '06051', '06052', '06053', '06054', '06055', '06056'];
  const STEP_LOCS = ['06045', '06046', '06047', '06048'];

  const sc = E.defineScenario({
    key: 'oa_06039',
    scenarioId: '06039',
    name: '梦境门外',
    englishName: 'Beyond the Gates of Sleep',
    campaign: 'The Dream-Eaters · 官方剧本',
    chapter: '序章 · 梦境门外',
    order: 1,
    start: '06045',
    startLabel: '踏上七十级台阶',
    xp: 2,
    next: 'oa_06063',
    setup: [
      { op: 'log', text: '设置：七十级台阶已入场，其余台阶与魔幻森林放在一边；按官方移除遭遇牌库，第三幕后再用冒险卡牌组成遭遇牌库。' }
    ],
    intro: '你从离开最初梦境的那扇门走出，来到一条石质阶梯。成千上万条楼梯在此相互连接，所有楼梯交汇之处形成了一条螺旋通道，向下深入幻梦境。',
    map: '06045 > 06046\n06046 > 06047\n06047 > 06048\n06048 > 06049\n06049 > 06050,06051,06052,06053,06054,06055,06056',
    locations: {
      '06045': { x: 50, y: 88 },
      '06046': { x: 50, y: 72 },
      '06047': { x: 50, y: 56, revealed: true },
      '06048': { x: 50, y: 40, revealed: true },
      '06049': { x: 50, y: 24, revealed: true, inPlay: false },
      '06050': { x: 18, y: 10 },
      '06051': { x: 40, y: 8 },
      '06052': { x: 62, y: 8 },
      '06053': { x: 84, y: 10 },
      '06054': { x: 20, y: 34 },
      '06055': { x: 64, y: 34 },
      '06056': { x: 86, y: 34 },
      '06049': {
        x: 50, y: 24, revealed: true, inPlay: false,
        ability: { label: '遵照嘱咐（3 行动）：在魔幻小路上放置 1 个线索', cost: 3, ops: [{ locationClueAdd: 1 }] }
      },
      '06050': {
        x: 18, y: 10,
        onEnter: [{ if: { actStage: 4 }, then: [{ flag: 'tdeDreamersOffPath' }, '入梦者偏离了道路。'] }]
      },
      '06051': {
        x: 40, y: 8,
        onReveal: [{
          if: { enemyPresent: 'e06061' },
          then: [{ log: '蜂拥：远古祖格鼠额外获得 1 张蜂拥卡。' }]
        }]
      },
      '06052': {
        x: 62, y: 8,
        onReveal: [{ spawn: { enemy: 'e06060', at: '06052' } }]
      },
      '06054': { x: 20, y: 34 },
      '06056': {
        x: 86, y: 34,
        onReveal: [{ flag: 'tde06056Pending' }, '若本轮结束前未离开，将在议程上放置 1 个毁灭标记。']
      }
    },
    agenda: [{
      id: '06040',
      name: '穿越门扉之旅',
      doom: 19,
      terminal: true
    }],
    act: [
      { id: '06041', name: '进入幻梦境', autoAdvance: { enter: '06046' }, advanceText: '每位调查员失去其所有线索。将放在一边的纳什特和卡曼塔敌人放置入场，放到火焰洞穴。你越睡越沉。在混乱袋里加入 1 个骷髅标记，直到剧本结束。' },
      {
        id: '06042', name: '纳什特和卡曼塔的考验',
        autoAdvance: { custom: (st) => !(st.enemies || []).some((e) => e.health > 0 && (e.cardId === '06057' || e.cardId === '06058')) },
        advanceText: '每位调查员失去其所有线索。将七百级台阶、楼梯底部和魔幻小路地点放置入场。你越睡越沉。在混乱袋里加入 1 个骷髅标记，直到剧本结束。'
      },
      { id: '06043', name: '最后一阶', autoAdvance: { custom: (st) => living(st).length > 0 && living(st).every((p) => p.location === '06049') }, advanceText: '每位调查员失去其所有线索。将每个台阶地点从游戏中移除。随机从放在一边的魔幻森林地点中选择 6 张放置入场，剩余的移出游戏。将冒险卡牌混洗组成遭遇牌库。' },
      {
        id: '06044', name: '通路', clues: 5, groupClues: true, groupAt: '06049',
        resolutionTitle: '猫与鼠',
        resolutionText: '你终于来到魔幻森林的边缘。鼠群与猫群对峙，一个金发年轻人站在猫群之前。',
        resolutionChoices: ['R1', 'R2']
      }
    ],
    enemies: ENEMY_DEFS,
    encounters: [
      { key: '06060', id: '06060', name: '辛劳的古革巨人' },
      { key: '06061', id: '06061', name: '远古祖格鼠' },
      { key: '06062', id: '06062', name: '森林迷途', effect: 'tde06039ForestLost', surge: true },
      { key: '06062', id: '06062', name: '森林迷途', effect: 'tde06039ForestLost', surge: true }
    ],
    resolutions: {
      R1: { label: 'R1 · 后退并观察', result: 'win', xp: 2, text: '你后退并观察这离奇的一幕。金发年轻人安抚了鼠群，猫群也退入森林。你仍走在道路之上。', flags: { tdeDreamersOnPath: true }, next: 'oa_06063' },
      R2: { label: 'R2 · 打断那只猫', result: 'win', xp: 2, text: '你打断那只猫的发言，自己来处理此事。鼠群暂时退去，但你已离开道路；幻梦境记住了你的选择。', flags: { tdeDreamersOffPath: true }, next: 'oa_06063' },
      A1: { label: 'A1 · 楼梯崩塌', result: 'lose', xp: 0, text: '台阶像苏醒的蛇一样扭曲翻转。你从梦中惊醒，伤痕却留了下来。' }
    }
  });

  sc.skipMythosDoom = false;

  // 起始布置：台阶已入场但不可越过；森林全部放在一边。
  wrapHook(sc, 'setup', (state) => {
    ['06046', '06047', '06048'].forEach((id) => { at(state, id).inPlay = true; at(state, id).revealed = false; });
    at(state, '06049').inPlay = false;
    FORESTS.forEach((id) => { at(state, id).inPlay = false; at(state, id).revealed = false; });
    state.encounter = { deck: [], discard: [] };
  });

  /* 06045 / 06047 的 [fast]：选择并弃掉你 1 张手牌。 */
  sc.locationAbilities = Object.assign({}, sc.locationAbilities || {});
  ['06045', '06047'].forEach((locId) => {
    sc.locationAbilities[locId] = {
      label: '快速：选择并弃掉你 1 张手牌',
      cost: 0,
      can: (state, inv) => ((inv.hand || []).length ? null : '没有手牌可以弃掉'),
      use: (state, inv) => {
        state.pendingChoice = {
          id: 'tde-stair-discard', inv: inv.id, invName: inv.name,
          q: '选择并弃掉 1 张手牌（' + at(state, locId).name + '）',
          options: (inv.hand || []).map((c, i) => ({ key: String(i), label: (c && (c.name || c.id)) || String(c) }))
        };
        return { ok: true };
      }
    };
  });
  wrapHook(sc, 'choiceResolved', (state, p) => {
    if (!p || p.id !== 'tde-stair-discard') return;
    const inv = (state.players || []).find((x) => x.id === p.inv || x.id === p.invId);
    const idx = Number(p.choice);
    if (inv && inv.hand && inv.hand[idx] != null) {
      inv.discard.push(inv.hand.splice(idx, 1)[0]);
      log(state, inv.name + '弃掉 1 张手牌。');
    }
  });

  // 线索清空后解锁下一段台阶；在火焰洞穴进入火焰洞穴时 act1 自动推进。
  wrapHook(sc, 'investigate', (state, payload) => {
    if (!payload.success) return;
    const l = payload.location || at(state, payload.inv && payload.inv.location);
    if (!l) return;
    if (l.id === '06045' && (Number(l.clues) || 0) <= 0) log(state, '七十级台阶的线索已找齐，可以进入火焰洞穴。');
    if (l.id === '06047' && (Number(l.clues) || 0) <= 0) log(state, '七百级台阶的线索已找齐，可以进入楼梯底部。');
    if (l.id === '06048' && (Number(l.clues) || 0) <= 0) log(state, '楼梯底部的线索已找齐，可以进入魔幻小路。');
  });

  sc.hooks.moveAllowed = (state, inv, from, to) => {
    if (to.id === '06046') return (Number(at(state, '06045').clues) || 0) <= 0;
    if (to.id === '06047') return (Number(at(state, '06045').clues) || 0) <= 0;
    if (to.id === '06048') return (Number(at(state, '06047').clues) || 0) <= 0;
    if (to.id === '06049') return (Number(at(state, '06048').clues) || 0) <= 0;
    return true;
  };

  // 离开七十/七百级台阶的手牌惩罚，以及离开魔幻森林的弃牌费用。
  wrapHook(sc, 'leaveLocation', (state, payload) => {
    const from = payload.from && payload.from.id;
    const inv = payload.inv;
    if (!inv || !from) return;
    if (from === '06045') {
      const over = Math.max(0, (inv.hand || []).length - 5);
      for (let i = 0; i < over; i++) {
        if (state.phase !== 'ended') E.helpers.takeHorror(state, inv, 1);
      }
      if (over) log(state, inv.name + '离开七十级台阶：手牌超出 5 张 ' + over + ' 张，受到 ' + over + ' 点恐惧。');
    }
    if (from === '06047') {
      const over = Math.max(0, (inv.hand || []).length - 3);
      for (let i = 0; i < over; i++) {
        if (state.phase !== 'ended') E.helpers.takeHorror(state, inv, 1);
      }
      if (over) log(state, inv.name + '离开七百级台阶：手牌超出 3 张 ' + over + ' 张，受到 ' + over + ' 点恐惧。');
    }
    if (from === '06050' || from === '06053') {
      const n = Number(at(state, from).clues) || 0;
      for (let i = 0; i < n && (inv.hand || []).length; i++) {
        const idx = Math.floor(Math.random() * inv.hand.length);
        inv.discard.push(inv.hand.splice(idx, 1)[0]);
      }
      if (n) log(state, inv.name + '离开' + at(state, from).name + '：弃掉 ' + Math.min(n, (inv.hand || []).length + n) + ' 张手牌。');
    }
    if (from === '06056') state.flags.tde06056Pending = false;
  });

  // 进入楼梯底部：按手牌数检定意志。
  wrapHook(sc, 'enterLocation', (state, payload) => {
    const to = payload.to && payload.to.id;
    const inv = payload.inv;
    if (!inv) return;
    if (to === '06048') {
      const n = Math.max(1, (inv.hand || []).length);
      E.helpers.runTestThen(state, 'will', n, Math.random, { inv: inv }, (ok) => {
        if (!ok) {
          const cards = (inv.hand || []).length;
          if (cards > 0) {
            inv.hand.forEach((c) => { inv.discard.push(c); });
            inv.hand = [];
            log(state, inv.name + '在楼梯底部失去方向：弃掉全部手牌（' + cards + ' 张）。');
          } else {
            E.helpers.takeHorror(state, inv, 1);
          }
        }
      });
      return;
    }
    if (to === '06054') {
      E.helpers.takeHorror(state, inv, 2);
      log(state, inv.name + '进入魔幻森林：受到 2 点恐惧（或失去剩余行动，按受伤结算）。');
    }
  });

  // 回合开始时 06055 的混乱标记惩罚。
  wrapHook(sc, 'turnStart', (state, payload) => {
    const inv = payload.inv;
    if (!inv || inv.location !== '06055') return;
    const token = E.helpers.pickToken(state, Math.random);
    if (['skull', 'cultist', 'tablet', 'elder_thing', 'auto_fail'].indexOf(token) >= 0) {
      E.helpers.takeDamage(state, inv, 1);
      if (state.phase !== 'ended') inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
      log(state, inv.name + '在魔幻森林中看到不祥标记：受到 1 点伤害并失去 1 个行动。');
    }
  });

  // 神话阶段结束时，台阶上的调查员使议程额外 +1 毁灭。
  wrapHook(sc, 'mythosPhaseEnd', (state) => {
    if (living(state).some((p) => /台阶/.test(String((at(state, p.location) || {}).traits || '')))) {
      E.helpers.addDoom(state, 1);
      log(state, '有调查员仍在台阶上：议程额外放置 1 个毁灭标记。');
    }
  });

  // 回合结束：06056 未离开则议程 +1 毁灭。
  wrapHook(sc, 'roundEnd', (state) => {
    if (state.flags.tde06056Pending) {
      state.flags.tde06056Pending = false;
      E.helpers.addDoom(state, 1);
      log(state, '有人在魔幻森林中停留太久：议程放置 1 个毁灭标记。');
    }
  });

  // 幕推进：act2→3 放置地点与敌人；act3→4 随机森林与遭遇牌库。
  wrapHook(sc, 'actAdvanced', (state, payload) => {
    if (payload.stage === 2) {
      at(state, '06046').revealed = true;
      at(state, '06046').inPlay = true;
      ['e06057', 'e06058'].forEach((key) => {
        const e = E.helpers.spawnEnemy(state, key, '06046');
        if (e) log(state, e.name + '出现在火焰洞穴。');
      });
      state.chaos.push('skull');
      log(state, '纳什特和卡曼塔在火焰洞穴现身；混乱袋加入 1 个骷髅标记。');
    }
    if (payload.stage === 3) {
      at(state, '06049').inPlay = true;
      at(state, '06049').revealed = true;
      log(state, '七百级台阶、楼梯底部与魔幻小路进入游戏。');
    }
    if (payload.stage === 4) {
      const pool = FORESTS.slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
      }
      const keep = pool.slice(0, 6);
      const remove = pool.slice(6);
      STEP_LOCS.forEach((id) => {
        if (!at(state, id)) return;
        at(state, id).inPlay = false;
        at(state, id).links = [];
      });
      FORESTS.forEach((id) => { at(state, id).inPlay = keep.indexOf(id) >= 0; });
      remove.forEach((id) => {
        delete state.locations[id];
        Object.values(state.locations).forEach((l) => { l.links = (l.links || []).filter((x) => x !== id); });
      });
      const deck = sc.encounters.slice();
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = deck[i]; deck[i] = deck[j]; deck[j] = t;
      }
      state.encounter = { deck: deck, discard: [] };
      log(state, '随机 6 个魔幻森林进入游戏，冒险卡牌组成遭遇牌库。');
    }
  });

  // 谈判：两名守门人。成功则翻面并离场；失败攻击同地点所有调查员。
  sc.parleyFor = (state, inv, e) => {
    if (!e || (e.cardId !== '06057' && e.cardId !== '06058')) return null;
    const isK = e.cardId === '06057';
    const stat = isK ? 'will' : 'combat';
    const diff = 2 + playerCount(state);
    log(state, inv.name + '尝试与' + e.name + '谈判（' + (isK ? '意志' : '战力') + ' ' + diff + '）。');
    return E.helpers.runTestThen(state, stat, diff, Math.random, { inv: inv }, (ok) => {
    if (ok) {
      state.victoryDisplay = state.victoryDisplay || [];
      state.victoryDisplay.push({ id: isK ? '06057b' : '06058b', name: isK ? '卡曼塔的考验' : '纳什特的考验' });
      state.enemies = (state.enemies || []).filter((x) => x.id !== e.id);
      if (inv.engagedWith) inv.engagedWith = inv.engagedWith.filter((id) => id !== e.id);
      state.flags[isK ? 'tdeKamanThahParleyed' : 'tdeNashtParleyed'] = true;
      log(state, inv.name + '通过了' + e.name + '的考验。' + e.name + '翻面并加入胜利区。');
      E.helpers.checkAct(state);
      return { ok: true, text: '谈判成功：' + e.name + '翻面并离场。' };
    }
    allAtLocationAttack(state, e);
    log(state, '谈判失败：' + e.name + '攻击所在地点的每位调查员。');
    return { ok: true, text: '谈判失败：' + e.name + '发起攻击。' };
    });
  };

  // 击败守门人：翻面加入胜利区，并立刻检查第二幕目标。
  wrapHook(sc, 'enemyDefeated', (state, payload) => {
    const e = payload.enemy;
    if (!e || (e.cardId !== '06057' && e.cardId !== '06058')) return;
    state.victoryDisplay = state.victoryDisplay || [];
    state.victoryDisplay.push({ id: e.cardId === '06057' ? '06057b' : '06058b', name: e.cardId === '06057' ? '卡曼塔的考验' : '纳什特的考验' });
    log(state, e.name + '被击败：翻面并加入胜利区。');
    E.helpers.checkAct(state);
  });

  // 议程走完：场景失败，幸存者被击败并获得创伤；成功记住这是梦的人改为精神创伤。
  wrapHook(sc, 'agendaAdvanced', (state, payload) => {
    if (!payload.terminal) return;
    const waiting = living(state).slice();
    const finishWake = () => {
      state.pendingResolution = {
        id: 'oa_06039-agenda-failure',
        title: '楼梯崩塌',
        text: '台阶开始扭曲，像一条从睡眠中苏醒的蛇。你从梦中惊醒，但有些东西留在了楼梯上。',
        choices: ['A1']
      };
    };
    const nextWake = () => {
      const p = waiting.shift();
      if (!p) { finishWake(); return; }
      E.helpers.runTestThen(state, 'will', 3, Math.random, { inv: p }, (remembered) => {
        p.trauma = p.trauma || {};
        p.trauma[remembered ? 'mental' : 'physical'] = (Number(p.trauma[remembered ? 'mental' : 'physical']) || 0) + 1;
        p.defeated = true;
        p.defeatReason = remembered ? '从梦中惊醒（精神创伤）' : '楼梯崩塌（肉体创伤）';
        log(state, p.name + (remembered ? '记住了这是一场梦：被击败并获得 1 点精神创伤。' : '没能醒来：被击败并获得 1 点肉体创伤。'));
        nextWake();
      });
    };
    nextWake();
  });
})();

/* 诡镇奇谈 · The Dream-Eaters
 * 官方顺序第二章：06063 清醒噩梦 / Waking Nightmare
 * 卡面事实来自 arkham-official-tde-cards.js。
 */
(function () {
  const E = window.ArkhamEngine;
  if (!E || !E.defineScenario) return;

  const living = (state) => E.helpers.livingPlayers(state);
  const log = (state, text) => E.helpers.log(state, text);
  const at = (state, id) => state.locations[id];
  const playerCount = (state) => Math.max(1, living(state).length);
  const DOORS = ['06075', '06076', '06077'];
  const BASEMENT = ['06075', '06076', '06077'];

  function wrapHook(sc, name, fn) {
    const base = sc.hooks[name];
    sc.hooks[name] = function (state, payload) {
      if (base) base(state, payload);
      if (!state || state.phase === 'ended') return;
      fn(state, payload || {});
    };
  }

  const ENEMY_DEFS = {
    e06081: {
      name: '可疑的护工', card: '06081', cardId: '06081',
      fight: 0, evade: 2, health: 99, damage: 0, horror: 0,
      traits: '类人. 职工', hunter: true,
      text: '猎手。可疑的护工不能攻击，不能被攻击，也不能受到伤害。与你交战时你不能调查。'
    },
    e06082: {
      name: '堕落的护工', card: '06082', cardId: '06082',
      fight: 2, evade: 2, health: 2, damage: 1, horror: 1,
      traits: '类人. 职工. 蜘蛛', hunter: true, damageReduceAtWeb: 1,
      text: '猎手。位于蛛巢地点时受到至少 1 点伤害，取消其中 1 点。'
    }
  };
  E.registerContent({ enemies: ENEMY_DEFS });

  function inPlayLocs(state) {
    return Object.keys(state.locations || {})
      .map((id) => state.locations[id])
      .filter((l) => l && l.inPlay !== false);
  }
  function infestedLocs(state) {
    return inPlayLocs(state).filter((l) => !!l.infested);
  }
  function markInfested(state, loc, why) {
    if (!loc || loc.inPlay === false || loc.infested) return;
    loc.infested = true;
    loc.infestMarker = 1;
    log(state, (why || '蛛群蔓延') + '：' + loc.name + ' 变成蛛巢。');
    if (loc.id === '06074') {
      log(state, '梯井变成蛛巢：立即进行一次蛛群滋生检定。');
      infestTest(state, state.inv, { source: '梯井' });
    }
  }
  function uninfest(state, loc) {
    loc.infested = false;
    loc.infestMarker = 0;
    loc.horrorMarker = 1;
  }
  function chooseNearestInfested(state, fromId) {
    const list = infestedLocs(state);
    if (!list.length) return null;
    let best = list[0];
    let bestD = Infinity;
    list.forEach((l) => {
      const d = Number(E.helpers.distance ? E.helpers.distance(state, fromId, l.id) : 0) || 0;
      if (d < bestD) { bestD = d; best = l; }
    });
    return best;
  }
  function spiderFromDeck(state) {
    const deck = (state.encounter && state.encounter.deck) || [];
    const idx = deck.findIndex((c) => String(c.key) === '06082' || String(c.key) === 'e06082');
    if (idx < 0) return null;
    const card = deck.splice(idx, 1)[0];
    return card.key;
  }
  function spawnSpiderAtInfested(state) {
    const inf = infestedLocs(state)[0];
    if (!inf) { log(state, '蛛群滋生：场上没有蛛巢，什么也没有发生。'); return; }
    const key = spiderFromDeck(state);
    if (!key) { log(state, '蛛群滋生：遭遇牌库中没有[[蜘蛛]]敌人可以生成。'); return; }
    const e = E.helpers.spawnEnemy(state, 'e06082', inf.id);
    if (e) log(state, '蛛群滋生：一只堕落的护工出现在 ' + inf.name + '。');
  }
  function doctorAssetAt(state, inv) {
    return (state.storyAssets || []).find((sa) => sa.key === 's06080'
      && sa.location === (inv && inv.location) && sa.controller
      && (Number(sa.health == null ? 1 : sa.health) > 0));
  }
  function infestTest(state, inv, ctx) {
    if (!state.infestBag || !state.infestBag.length) {
      log(state, '蛛群滋生袋是空的。');
      return null;
    }
    const idx = Math.floor(Math.random() * state.infestBag.length);
    let token = state.infestBag.splice(idx, 1)[0];
    log(state, '蛛群滋生检定（' + ((ctx && ctx.source) || '蛛群') + '）：揭示 ' + token + '。');
    const doc = doctorAssetAt(state, inv);
    if (doc && (token === 'tablet' || token === 'cultist')) {
      state.infestBag.push(token);
      doc.location = 'removed';
      doc.controller = null;
      log(state, '马斯沃伦医生移除出游戏，取消该标记并放回蛛群滋生袋。');
      return token;
    }
    if (token === 'skull') {
      spawnSpiderAtInfested(state);
    } else if (token === 'tablet') {
      state.infestAside.push(token);
    } else if (token === 'cultist') {
      state.infestAside.push(token);
      const source = infestedLocs(state)[0];
      const target = source && (source.links || []).find((id) => state.locations[id]
        && state.locations[id].inPlay !== false && !state.locations[id].infested);
      if (target) markInfested(state, at(state, target), 'cultist 标记蔓延');
      else log(state, 'cultist 标记：没有可蔓延的连接地点。');
      if (state.infestAside.filter((x) => x === 'cultist').length >= 2) {
        state.infestBag = state.infestBag.concat(state.infestAside);
        state.infestAside = [];
        log(state, '已有至少 2 个 cultist 标记放在一边：所有蛛群滋生标记放回袋中。');
      }
    }
    return token;
  }

  function addStoryAsset(state, spec) {
    state.storyAssets = state.storyAssets || [];
    if (state.storyAssets.some((a) => a.key === spec.key)) return;
    state.storyAssets.push(Object.assign({ location: 'setAside' }, spec));
  }
  function controlRandolph(state, inv) {
    const sa = (state.storyAssets || []).find((x) => x.key === 's06079');
    if (!sa) return;
    sa.location = inv.location;
    sa.controller = inv.id;
    log(state, inv.name + '获得了伦道夫·卡特的协助（意志 +1、智力 +1）。');
    E.helpers.checkAct(state);
  }
  function cluesAt(state, locId) {
    return living(state).filter((p) => p.location === locId && !p.resigned)
      .reduce((n, p) => n + (Number(p.clues) || 0), 0);
  }
  function payAt(state, locId, need) {
    const ps = living(state).filter((p) => p.location === locId && !p.resigned);
    if (ps.reduce((n, p) => n + (Number(p.clues) || 0), 0) < need) return false;
    let due = need;
    ps.forEach((p) => {
      if (!due) return;
      const take = Math.min(due, Number(p.clues) || 0);
      p.clues -= take;
      due -= take;
    });
    return due === 0;
  }

  const sc = E.defineScenario({
    key: 'oa_06063',
    scenarioId: '06063',
    name: '清醒噩梦',
    englishName: 'Waking Nightmare',
    campaign: 'The Dream-Eaters · 官方剧本',
    chapter: '第1章 · 清醒噩梦',
    order: 2,
    start: '06070',
    startLabel: '进入圣玛丽医院',
    xp: 3,
    intro: '你的同伴们沉睡不醒。医院记录显示，一位症状相似的病人今早突然苏醒，被隔离在东区病房地下室。你决定亲自调查。',
    map: '06070 > 06071,06072,06073\n06071 > 06070,06072\n06072 > 06070,06071,06074\n06073 > 06070\n06074 > 06072,06075,06076,06077\n06075 > 06074\n06076 > 06074\n06077 > 06074',
    locations: {
      '06070': { x: 50, y: 10, clues: 1, victory: 0 },
      '06071': { x: 16, y: 42, clues: 1, victory: 1 },
      '06072': { x: 84, y: 42, clues: 2, victory: 2 },
      '06073': { x: 50, y: 26, clues: 2, victory: 2 },
      '06074': { x: 50, y: 58, clues: 1, victory: 1, inPlay: false, revealed: false },
      '06075': { x: 18, y: 66, name: '地下室门', text: '进入后翻面为太平间。', clues: 1, shroud: 5, traits: '圣玛丽医院. 地下室', inPlay: false, revealed: false, victory: 2 },
      '06076': { x: 50, y: 66, name: '地下室门', text: '进入后翻面为手术室。', clues: 1, shroud: 2, traits: '圣玛丽医院. 地下室', inPlay: false, revealed: false, victory: 2 },
      '06077': { x: 82, y: 66, name: '地下室门', text: '进入后翻面为私人病房。', clues: 0, shroud: 4, traits: '圣玛丽医院. 地下室', inPlay: false, revealed: false, victory: 0 }
    },
    agenda: [
      { id: '06064', name: '圣玛丽医院的走廊', doom: 2, cardId: '06064' },
      { id: '06065', name: '蛛巢蔓延', doom: 6, cardId: '06065' },
      { id: '06066', name: '恐怖医院', doom: 8, terminal: true, cardId: '06066' }
    ],
    act: [
      {
        id: '06067', name: '寻求答案', clues: 4, cardId: '06067',
        advanceText: '将放在一边的梯井和地下室的门地点放置入场。检查当前密谋：如果是密谋 2 或 3，进行一次蛛群滋生检定；如果是密谋 1，立即推进到密谋 2。'
      },
      {
        id: '06068', name: '寻找病人', clues: 0, cardId: '06068',
        autoAdvance: {
          custom: (state) => (state.storyAssets || []).some((a) => a.key === 's06079' && a.controller)
        },
        advanceText: '将遭遇弃牌堆混洗入遭遇牌库。'
      },
      {
        id: '06069', name: '阻止爆发', clues: 0, cardId: '06069',
        autoAdvance: { custom: (state) => infestedLocs(state).length === 0 },
        resolutionChoices: (state) => {
          const docJoined = !!state.flags.tdeMaheswaranJoined;
          const docPresent = (state.storyAssets || []).some((a) => a.key === 's06080' && a.controller && a.location !== 'removed');
          if (docJoined) return [docPresent ? 'R1' : 'R2'];
          return ['R3'];
        },
        resolutionTitle: '封上最后的裂缝',
        resolutionText: '蛛群消散，医院恢复了正常。伦道夫说，这件事值得进一步调查。',
        advanceText: '检查剧本日志：如果马斯沃伦医生与你一同调查，她在场上则 R1，不在则 R2；如果她留在病人身边，则 R3。'
      }
    ],
    resolutions: {
      R1: {
        label: 'R1 · 医生与我们一同离开', result: 'win',
        text: '你封上了所有裂缝。马斯沃伦医生与你们一同离开医院，伦道夫·卡特也决定加入调查。',
        flags: { tdeMaheswaranAlive: true, tdeRandolphEscapedWithInvestigators: true, tdeDreamersGrowWeaker: true }
      },
      R2: {
        label: 'R2 · 医生失踪了', result: 'win',
        text: '裂缝封闭了，但马斯沃伦医生不见了。你们只能希望她还活着。伦道夫与你们一同离开。',
        flags: { tdeMaheswaranMissing: true, tdeRandolphEscapedWithInvestigators: true, tdeDreamersGrowWeaker: true }
      },
      R3: {
        label: 'R3 · 医生留在病人身边', result: 'win',
        text: '你封上了所有裂缝。马斯沃伦医生留在病人身边，伦道夫·卡特与你们一同离开。',
        flags: { tdeMaheswaranAlive: true, tdeRandolphEscapedWithInvestigators: true }
      },
      R4: {
        label: 'R4 · 医院沦陷', result: 'lose',
        text: '蛛群吞没了圣玛丽医院。你们没能阻止这场爆发。',
        apply: (state) => {
          state.flags.tdeBridgeSteps = (Number(state.flags.tdeBridgeSteps) || 0) + infestedLocs(state).length;
        }
      },
      R5: {
        label: 'R5 · 撤退', result: 'resign',
        text: '你逃出了这所医院，把同伴留在里面。蛛群仍在蔓延。',
        apply: (state) => {
          state.flags.tdeBridgeSteps = (Number(state.flags.tdeBridgeSteps) || 0) + infestedLocs(state).length;
          state.flags.tdeMaheswaranFateUnknown = true;
          state.flags.tdeRandolphEscapedOnHisOwn = true;
        }
      }
    },
    campaignFlags: ['tdeMaheswaranJoined', 'tdeMaheswaranAlive', 'tdeMaheswaranMissing', 'tdeBridgeSteps', 'tdeRandolphEscapedWithInvestigators'],
    canResign: true,
    resignAt: ['06070'],
    resignResolution: 'R5',
    resignGuard: (state, inv) => {
      const loc = state.locations[inv.location];
      return !!loc && loc.id === '06070' && !loc.infested;
    },
    resignGuardText: '只能在尚未变成蛛巢的候诊室撤退。'
  });

  sc.resignResolution = function (state) {
    state.flags.tdeBridgeSteps = (Number(state.flags.tdeBridgeSteps) || 0) + infestedLocs(state).length;
    return 'R5';
  };
  sc.encounters = (sc.encounters || []).concat([
    { key: 'e06082', id: '06082', cardId: '06082', name: '堕落的护工', type: 'enemy' },
    { key: '06083', id: '06083', cardId: '06083', name: '爆发', type: 'treachery', effect: 'tde06063Outbreak' }
  ]);
  sc.setup = (sc.setup || []).concat([
    { op: 'log', text: '开局：全员在圣玛丽医院候诊室；地下室门放在一边，第一幕推进后入场；蛛群滋生检定按地点标记执行。' }
  ]);

  E.registerEncounterEffect('tde06063Outbreak', (state, card, rng, inv) => {
    if (!inv) return;
    log(state, inv.name + '遭遇爆发。');
    infestTest(state, inv, { source: '爆发' });
  });

  wrapHook(sc, 'setup', (state) => {
    state.flags.tdeBridgeSteps = Number(state.flags.tdeBridgeSteps) || 0;
    state.infestBag = ['skull', 'tablet', 'tablet', 'tablet', 'tablet', 'cultist', 'cultist'];
    state.infestAside = [];
    state.infestStarted = false;
    state.encounter = { deck: [], discard: [] };
    ['06074', '06075', '06076', '06077'].forEach((id) => {
      at(state, id).inPlay = false;
      at(state, id).revealed = false;
    });
    addStoryAsset(state, { key: 's06079', name: '伦道夫·卡特', cardId: '06079', location: 'setAside', buffs: { will: 1, int: 1 } });
    addStoryAsset(state, { key: 's06080', name: '马斯沃伦医生', cardId: '06080', location: 'setAside', health: 1, sanity: 3, exhausted: false });
    if (state.flags.tdeMaheswaranJoined !== undefined) {
      if (state.flags.tdeMaheswaranJoined) {
        const lead = state.inv;
        const doc = (state.storyAssets || []).find((a) => a.key === 's06080');
        if (doc) { doc.location = lead.location; doc.controller = lead.id; }
      }
    } else {
      state.pendingChoice = {
        id: 'tde-doctor-choice', inv: state.inv.id, invName: state.inv.name,
        q: '马斯沃伦医生要留在病人身边，还是与你们一同调查？',
        options: [
          { key: 'join', label: '带上马斯沃伦医生（她加入调查，若被移除则 R2）' },
          { key: 'stay', label: '让她留在病人身边（结局 R3）' }
        ]
      };
    }
    ['06070', '06071', '06072', '06073'].forEach((id) => {
      const l = at(state, id);
      if (l) { l.revealed = id === '06070' ? true : !!l.revealed; }
    });
  });

  wrapHook(sc, 'choiceResolved', (state, payload) => {
    if (!payload || payload.id !== 'tde-doctor-choice') return;
    const join = payload.choice === 'join';
    state.flags.tdeMaheswaranJoined = join;
    const doc = (state.storyAssets || []).find((a) => a.key === 's06080');
    if (join) {
      doc.location = state.inv.location;
      doc.controller = state.inv.id;
      log(state, '马斯沃伦医生加入了调查。');
    } else {
      doc.location = 'setAside';
      doc.controller = null;
      log(state, '马斯沃伦医生留在病人身边。');
    }
  });

  function applyAgendaAdvance(state, from) {
    if (from === 1) {
      state.infestStarted = true;
      state.infestBag = ['skull', 'tablet', 'tablet', 'tablet', 'tablet', 'cultist', 'cultist'];
      state.infestAside = [];
      const locs = inPlayLocs(state);
      const max = Math.max.apply(null, locs.map((l) => Number(l.clues) || 0));
      const marked = locs.filter((l) => (Number(l.clues) || 0) === max);
      const count = playerCount(state) >= 3 ? 2 : 1;
      marked.slice(0, count).forEach((l) => markInfested(state, l, '蛛群入侵'));
      state.encounter.deck = (state.encounter.deck || []).concat([
        { key: '06083', name: '爆发', effect: 'tde06063Outbreak' },
        { key: '06083', name: '爆发', effect: 'tde06063Outbreak' },
        { key: '06081', name: '可疑的护工' },
        { key: '06081', name: '可疑的护工' }
      ]);
      log(state, '蛛群入侵：地点上的伤害标记表示蔓延路线，并建立蛛群滋生袋。');
    }
    if (from === 2) {
      state.enemyReplacement = true;
      const deck = (state.encounter && state.encounter.deck) || [];
      const filtered = [];
      deck.forEach((c) => {
        if (String(c.key) === '06081' || String(c.key) === 'e06081') return;
        filtered.push(c);
      });
      filtered.push({ key: '06082', name: '堕落的护工' });
      filtered.push({ key: '06082', name: '堕落的护工' });
      filtered.push({ key: '06083', name: '爆发', effect: 'tde06063Outbreak' });
      state.encounter.deck = filtered;
      (state.enemies || []).forEach((e) => {
        if (e.cardId === '06081') {
          e.cardId = '06082'; e.key = 'e06082'; e.name = '堕落的护工';
          e.fight = 2; e.evade = 2; e.health = Math.max(2, Number(e.health) || 0); e.damage = 1; e.horror = 1;
          log(state, '可疑的护工翻面成为堕落的护工。');
        }
      });
      state.infestBag.push('skull');
      state.infestBag.push('cultist');
      log(state, '蛛巢蔓延：护工堕落；蛛群滋生袋加入 1 个 skull 和 1 个 cultist。');
    }
  }

  wrapHook(sc, 'agendaAdvanced', (state, payload) => {
    if (payload.terminal) {
      state.flags.tdeBridgeSteps = (Number(state.flags.tdeBridgeSteps) || 0) + infestedLocs(state).length;
      state.pendingResolution = {
        id: 'oa_06063-agenda-terminal', title: '恐怖医院',
        text: '蛛群彻底吞没了医院。桥梁进度记录 ' + (state.flags.tdeBridgeSteps || 0) + ' 次。',
        choices: ['R4']
      };
      return;
    }
    if (payload.from) applyAgendaAdvance(state, payload.from);
  });

  wrapHook(sc, 'actAdvanced', (state, payload) => {
    if (payload.stage === 2) {
      state.flags.tdeInfestationStarted = true;
    }
    if (payload.from === 1) {
      ['06074', '06075', '06076', '06077'].forEach((id) => {
        const l = at(state, id);
        if (l) { l.inPlay = true; l.revealed = false; }
      });
      log(state, '梯井与三扇地下室的门进入游戏。');
      if (state.agenda.stage === 1) {
        state.agenda.stage = 2;
        state.agenda.doom = 0;
        state.agenda.max = 6;
        state.agenda.label = '蛛巢蔓延';
        state.agenda.cardId = '06065';
        log(state, '密谋 1 立即推进到密谋 2。');
        applyAgendaAdvance(state, 1);
      } else {
        infestTest(state, state.inv, { source: '第一幕背面' });
      }
    }
    if (payload.from === 2) {
      state.encounter = state.encounter || { deck: [], discard: [] };
      state.encounter.deck = (state.encounter.deck || []).concat(state.encounter.discard || []);
      state.encounter.discard = [];
      log(state, '遭遇弃牌堆混洗入遭遇牌库。');
    }
  });

  // 地下室门翻面成房间。
  wrapHook(sc, 'enterLocation', (state, payload) => {
    const loc = payload.location || at(state, payload.to);
    if (!loc || payload.wasRevealed) return;
    if (loc.id === '06075') {
      loc.name = '太平间'; loc.shroud = 5; loc.clues = 1; loc.victory = 2;
      loc.text = '行动：检定意志(3)发现 1 个线索；失败受到 1 点恐惧。最后的线索被发现后进行一次蛛群滋生检定。';
      log(state, '地下室门翻面：这里是太平间。');
    } else if (loc.id === '06076') {
      loc.name = '手术室'; loc.shroud = 2; loc.clues = 1; loc.victory = 2;
      loc.text = '行动行动：选择一位调查员检定智力(4)，成功治愈 3 点伤害，失败造成 1 点伤害。';
      log(state, '地下室门翻面：这里是手术室。');
    } else if (loc.id === '06077') {
      loc.name = '私人病房'; loc.shroud = 4; loc.clues = 0; loc.victory = 0;
      loc.text = '行动：谈判。检定意志(2)，再检定智力(2)，然后共同花费 1/每调查员线索获得伦道夫·卡特。';
      log(state, '地下室门翻面：这里是私人病房。');
    }
  });

  wrapHook(sc, 'investigate', (state, payload) => {
    if (!payload.success) return;
    const l = payload.location || at(state, payload.inv && payload.inv.location);
    if (!l) return;
    if (l.id === '06072') log(state, '实验疗法病房：你可以受到 1 点恐惧，使本次调查隐藏值 -2（本页按提示记录）。');
    if (l.id === '06075' && l.infested && (Number(l.clues) || 0) <= 0) {
      log(state, '太平间最后的线索被发现：进行一次蛛群滋生检定。');
      infestTest(state, payload.inv, { source: '太平间' });
    }
  });

  wrapHook(sc, 'mythosPhaseEnd', (state) => {
    if (state.agenda.stage >= 2) {
      log(state, '神话阶段结束：进行一次蛛群滋生检定。');
      infestTest(state, state.inv, { source: '神话阶段' });
    }
  });

  wrapHook(sc, 'turnStart', (state, payload) => {
    const doc = (state.storyAssets || []).find((a) => a.key === 's06080');
    if (doc && doc.lastRound !== state.round) {
      doc.exhausted = false;
      doc.lastRound = state.round;
    }
  });

  sc.damageBlocked = (state, inv, e) => {
    if (e && e.cardId === '06081') return '可疑的护工不能攻击，也不能被攻击或受到伤害。';
    return null;
  };
  sc.investigateBlocked = (state, inv, loc) => {
    const engaged = (state.enemies || []).some((e) => e.health > 0 && e.cardId === '06081'
      && e.location === inv.location && e.engaged);
    return engaged ? '与可疑的护工交战时不能调查。' : null;
  };
  sc.modifyEnemyDamage = (state, inv, e, dmg) => {
    if (!e || e.cardId !== '06082') return dmg;
    const l = state.locations[e.location];
    if (l && l.infested && dmg >= 1) {
      log(state, '堕落的护工在蛛巢受到伤害：取消 1 点。');
      return dmg - 1;
    }
    return dmg;
  };
  sc.testDifficultyModifier = (state, inv, statKey, ctx) => {
    const l = state.locations[inv.location];
    if (l && l.id === '06071' && ctx && Array.isArray(ctx.commit)) return ctx.commit.length;
    return 0;
  };
  sc.enemyFightBonus = (state, e) => {
    if (state.agenda.stage < 3 || !e || String(e.traits || '').indexOf('蜘蛛') < 0) return 0;
    const l = state.locations[e.location];
    return l && l.infested ? 1 : 0;
  };
  sc.enemyBonus = (state, e, key) => {
    if (key === 'enemyEvadeBonus' && state.agenda.stage >= 3 && e && String(e.traits || '').indexOf('蜘蛛') >= 0) {
      const l = state.locations[e.location];
      return l && l.infested ? 1 : 0;
    }
    return 0;
  };

  sc.storyAbilityFor = (state, sa, inv) => {
    if (!sa || sa.key !== 's06080' || sa.location !== inv.location || sa.location === 'removed') return null;
    return {
      label: '横置马斯沃伦医生：自动躲避交战中的可疑护工',
      cost: 0,
      can: () => (sa.exhausted ? '马斯沃伦医生已横置。' : null),
      use: () => {
        const e = (state.enemies || []).find((x) => x.cardId === '06081' && x.location === inv.location && x.engaged);
        if (!e) return { ok: false, msg: '这里没有与你交战的可疑护工。' };
        e.exhausted = true;
        e.engaged = false;
        e.engagedWith = [];
        inv.engagedWith = (inv.engagedWith || []).filter((id) => id !== e.id);
        sa.exhausted = true;
        log(state, '马斯沃伦医生自动躲避了' + e.name + '。');
        return { text: '可疑的护工被自动躲避。' };
      }
    };
  };

  sc.locationAbilityFor = (state, loc, inv) => {
    if (!loc) return null;
    if (state.act.stage === 3 && loc.infested) {
      const per = playerCount(state);
      const need = per * 1;
      const enough = cluesAt(state, loc.id) >= need;
      return {
        label: enough
          ? '弥合裂痕（1 行动）：共同花费 ' + need + ' 线索，自动成功'
          : '弥合裂痕（1 行动）：检定意志(' + (Number(loc.shroud) || 0) + ')',
        cost: 1,
        use: () => {
          if (enough) {
            payAt(state, loc.id, need);
            uninfest(state, loc);
            log(state, inv.name + '花费 ' + need + ' 个线索弥合了' + loc.name + '的裂痕。');
            E.helpers.checkAct(state);
            return { text: '裂痕已弥合。' };
          }
          return E.helpers.runTestThen(state, 'will', Number(loc.shroud) || 0, Math.random, { inv: inv }, (ok) => {
          if (ok) {
            uninfest(state, loc);
            log(state, inv.name + '检定成功，' + loc.name + '的裂痕被弥合。');
            E.helpers.checkAct(state);
          } else {
            log(state, inv.name + '没能弥合' + loc.name + '的裂痕。');
          }
          return { text: ok ? '裂痕已弥合。' : '检定失败。' };
          });
          return { text: ok ? '裂痕已弥合。' : '检定失败。' };
        }
      };
    }
    if (loc.id === '06075') {
      return {
        label: '查验尸体（1 行动）：检定意志(3)发现 1 个线索',
        cost: 1,
        can: () => (loc.clues > 0 ? null : '太平间没有线索了。'),
        use: () => {
          return E.helpers.runTestThen(state, 'will', 3, Math.random, { inv: inv }, (ok) => {
          if (ok) {
            E.helpers.gainClues(state, inv, 1, loc);
            log(state, inv.name + '在太平间发现 1 个线索。');
          } else {
            E.helpers.takeHorror(state, inv, 1);
            log(state, inv.name + '在太平间受到 1 点恐惧。');
          }
          return { text: ok ? '发现了 1 个线索。' : '受到 1 点恐惧。' };
          });
          return { text: ok ? '发现 1 个线索。' : '受到 1 点恐惧。' };
        }
      };
    }
    if (loc.id === '06076') {
      return {
        label: '手术（2 行动）：检定智力(4)治愈 3 点伤害，失败造成 1 点伤害',
        cost: 2,
        use: () => {
          const target = inv;
          return E.helpers.runTestThen(state, 'int', 4, Math.random, { inv: inv }, (ok) => {
          if (ok) {
            target.damage = Math.max(0, (Number(target.damage) || 0) - 3);
            log(state, inv.name + '在手术室治愈了 3 点伤害。');
          } else {
            E.helpers.takeDamage(state, target, 1);
            log(state, inv.name + '的手术失败，受到 1 点伤害。');
          }
          return { text: ok ? '治愈了 3 点伤害。' : '受到 1 点伤害。' };
          });
        }
      };
    }
    if (loc.id === '06077') {
      return {
        label: '与病人谈判（1 行动）：意志(2) → 智力(2) → 花费线索获得伦道夫·卡特',
        cost: 1,
        can: () => ((state.storyAssets || []).some((a) => a.key === 's06079' && a.controller) ? '伦道夫·卡特已经加入。' : null),
        use: () => {
          return E.helpers.runTestThen(state, 'will', 2, Math.random, { inv: inv }, (ok1) => {
          if (!ok1) { log(state, '病人不愿开口（意志检定失败）。'); return { text: '意志检定失败。' }; }
          return E.helpers.runTestThen(state, 'int', 2, Math.random, { inv: inv }, (ok2) => {
          if (!ok2) { log(state, '你没能理解病人的话（智力检定失败）。'); return { text: '智力检定失败。' }; }
          const need = playerCount(state);
          if (cluesAt(state, inv.location) < need) {
            log(state, '需要共同花费 ' + need + ' 个线索才能获得伦道夫·卡特。');
            return { text: '线索不够。' };
          }
          payAt(state, inv.location, need);
          controlRandolph(state, inv);
          return { text: '伦道夫·卡特加入。' };
          });
          });
        }
      };
    }
    if (loc.id === '06070' && !loc.infested) {
      return {
        label: '撤退（1 行动）：逃出医院，结束本章',
        cost: 1,
        use: () => {
          inv.resigned = true;
          log(state, inv.name + '逃出了医院。');
          const still = living(state).filter((p) => !p.resigned && !p.defeated);
          if (!still.length) {
            state.pendingResolution = {
              id: 'oa_06063-resign', title: '撤退', text: '你逃出了这所医院，把同伴留在里面。',
              choices: ['R5']
            };
          }
          return { text: '已撤退。' };
        }
      };
    }
    return null;
  };
})();

/* 诡镇奇谈 · The Dream-Eaters
 * 官方顺序第三章：06119 寻觅卡达斯 / The Search for Kadath
 * 卡面事实来自 arkham-official-tde-cards.js。
 */
(function () {
  const E = window.ArkhamEngine;
  if (!E || !E.defineScenario) return;

  const living = (state) => E.helpers.livingPlayers(state);
  const log = (state, text) => E.helpers.log(state, text);
  const at = (state, id) => state.locations[id];
  const playerCount = (state) => Math.max(1, living(state).length);

  function wrapHook(sc, name, fn) {
    const base = sc.hooks[name];
    sc.hooks[name] = function (state, payload) {
      if (base) base(state, payload);
      if (!state || state.phase === 'ended') return;
      fn(state, payload || {});
    };
  }

  const ENEMY_DEFS = {
    e06145: { name: '乌撒之猫', card: '06145', cardId: '06145', fight: 1, evade: 1, health: 1, damage: 1, horror: 0, traits: '生物. 精英', text: '蜂拥2。躲避时额外揭示一个混乱标记。首次击败时给头领增加3张蜂拥卡。' },
    e06146: { name: '跟踪的蝎狮', card: '06146', cardId: '06146', fight: 4, evade: 2, health: 3, damage: 2, horror: 1, traits: '生物. 怪物. 精英', text: '猎手。成功躲避后与其解除交战但不横置，本阶段不能再交战。', hunter: true },
    e06147: { name: '夜色怪群', card: '06147', cardId: '06147', fight: 1, evade: 1, health: 1, damage: 1, horror: 1, traits: '怪物. 精英', text: '庞大。蜂拥1/每调查员。蜂拥卡不能攻击；头领不能被击败，改为横置。' },
    e06148: { name: '伊伯生物', card: '06148', cardId: '06148', fight: 4, evade: 4, health: 1, damage: 0, horror: 1, traits: '怪物. 精英', text: '猎物：仅限遗迹。冷漠。猎手。蜂拥1/每调查员。攻击时攻击所在地点每位调查员。', hunter: true, aloof: true },
    e06149: { name: '千面祭司', card: '06149', cardId: '06149', fight: 2, evade: 2, health: 2, damage: 0, horror: 1, traits: '类人. 异教徒', text: '神迹达到2/4/6个时，分别获得战力与躲避+1、生命+2、伤害+1与反击。' },
    e06150: { name: '黑暗夜魇', card: '06150', cardId: '06150', fight: 4, evade: 1, health: 4, damage: 1, horror: 1, traits: '怪物. 夜魇', text: '猎手。因场景设置离场时放在一边；设置完成后回到任一城市。', hunter: true },
    e06151: { name: '一群乌尼斯', card: '06151', cardId: '06151', fight: 1, evade: 1, health: 2, damage: 1, horror: 1, traits: '生物. 怪物', text: '蜂拥1。头领没有蜂拥卡时战力+2、躲避+2。' },
    e06152: { name: '夜骑', card: '06152', cardId: '06152', fight: 2, evade: 5, health: 2, damage: 0, horror: 1, traits: '生物. 怪物', text: '蜂拥1。头领没有蜂拥卡时躲避-3。成功躲避后弃掉。' },
    e06119corsair: { name: '冷原海盗', card: '06119corsair', cardId: '06119corsair', fight: 3, evade: 3, health: 3, damage: 1, horror: 1, traits: '类人. 海盗', text: '猎手。', hunter: true }
  };
  E.registerContent({ enemies: ENEMY_DEFS });

  const REGION_ORDER = ['Oriab', 'Mnar', 'ForbiddenLands', 'TimelessRealm'];
  const REGIONS = {
    Oriab: { name: '奥瑞巴岛', card: '06123', port: '06136', nodes: ['06136', '06137', '06138'] },
    Mnar: { name: '米纳尔', card: '06124', port: '06130', nodes: ['06130', '06132', '06131'] },
    ForbiddenLands: { name: '禁闭之地', card: '06125', port: '06133', nodes: ['06133', '06134', '06135'] },
    TimelessRealm: { name: '永恒王国', card: '06126', port: '06139', nodes: ['06139', '06140', '06141'] }
  };
  const REGION_LABELS = {
    Oriab: '前往南边的奥瑞巴岛',
    Mnar: '前往西边的古老米纳尔',
    ForbiddenLands: '前往北边的禁闭之地',
    TimelessRealm: '前往东边的永恒王国'
  };
  const CITY_LOCS = ['06127', '06129', '06130', '06133', '06135', '06136', '06139', '06140', '06141', '06142', '06143'];
  const STORY_SIGN = {
    '06129': 1, '06130': 1, '06131': 1, '06134': 1, '06135': 1, '06137': 1,
    '06138': 1, '06140': 1, '06143': 2
  };

  function addStoryAsset(state, spec) {
    state.storyAssets = state.storyAssets || [];
    if (state.storyAssets.some((a) => a.key === spec.key)) return;
    state.storyAssets.push(Object.assign({ location: 'setAside', exhausted: false }, spec));
  }

  function signs(state) { return Number(state.flags.tdeSigns) || 0; }
  function encounterCard(key, name) {
    return { key: key, name: name, effect: 'tde06119Encounter' };
  }
  function baseEncounterDeck() {
    return [
      encounterCard('cats', '乌撒之猫'),
      encounterCard('cats', '乌撒之猫'),
      encounterCard('manticore', '跟踪的蝎狮'),
      encounterCard('nightHorde', '夜色怪群'),
      encounterCard('beingsOfIb', '伊伯生物'),
      encounterCard('priest', '千面祭司'),
      encounterCard('nightgaunt', '黑暗夜魇'),
      encounterCard('vooniths', '一群乌尼斯'),
      encounterCard('nightriders', '夜骑'),
      encounterCard('birds', '麦格鸟之歌'),
      encounterCard('plains', '奇妙平原'),
      encounterCard('plains', '奇妙平原')
    ];
  }
  function pickEncounter(state, key, inv) {
    const deck = state.encounter && state.encounter.deck;
    if (!deck) return;
    const idx = deck.findIndex((c) => String(c.key).indexOf(key) === 0);
    if (idx >= 0) {
      const [card] = deck.splice(idx, 1);
      if (state.encounter.discard) state.encounter.discard.push(card);
    }
  }

  function moveAllTo(state, id) {
    living(state).forEach((p) => {
      p.location = id;
      p.engagedWith = [];
      p.clues = 0;
    });
    (state.enemies || []).forEach((e) => { e.engaged = false; e.engagedWith = []; });
  }
  function clearEnemies(state, keepNightgaunt) {
    const keep = keepNightgaunt ? (state.enemies || []).filter((e) => e.cardId === '06150') : [];
    (state.enemies || []).forEach((e) => {
      living(state).forEach((p) => { p.engagedWith = (p.engagedWith || []).filter((id) => id !== e.id); });
    });
    state.enemies = keep;
    keep.forEach((e) => { e.engaged = false; e.engagedWith = []; });
  }
  function resetLocation(l) {
    if (!l) return;
    l.clues = Number(l.baseClues != null ? l.baseClues : l.clues) || 0;
    l.revealed = false;
    l.inPlay = true;
    l.signFound = false;
    l.templePlaced = false;
    l.cityPlaced = false;
    l.tdePlains = false;
  }
  function spawn(state, key, loc, n) {
    for (let i = 0; i < (n || 1); i++) {
      const e = E.helpers.spawnEnemy(state, key, loc);
      if (e) log(state, e.name + '出现在' + at(state, loc).name + '。');
    }
    return null;
  }
  function firstCity(state, except) {
    return Object.keys(state.locations || {}).find((id) => id !== except
      && at(state, id).inPlay !== false && String(at(state, id).traits || '').indexOf('城市') >= 0);
  }

  function gainSign(state, loc, n) {
    if (!loc || loc.signFound) return;
    loc.signFound = true;
    const add = Number(n == null ? (STORY_SIGN[loc.id] || 0) : n) || 0;
    if (!add) return;
    state.flags.tdeSigns = signs(state) + add;
    log(state, loc.name + '揭示神迹：神迹 ' + signs(state) + ' / 10。');
    if (signs(state) >= 10 && !state.flags.tdeSignsComplete) {
      state.flags.tdeSignsComplete = true;
      state.pendingResolution = {
        id: 'oa_06119-ten-signs',
        title: '卡达斯的位置',
        text: '十道神迹在你心中连成一条路线。卡达斯就在幻梦境最深处。',
        choices: ['R1']
      };
      log(state, '已发现 10 个神迹：进入结局 1。');
    }
  }

  function placeTemple(state) {
    const t = at(state, '06142');
    if (!t) return;
    t.inPlay = true;
    t.revealed = false;
    log(state, '无以达愿之庙出现在哈祖斯-克列格之外。');
  }
  function placeCity(state) {
    const c = at(state, '06143');
    if (!c) return;
    c.inPlay = true;
    c.revealed = false;
    log(state, '无以达愿之庙的深处显露出地图未见之城。');
  }

  function revealStory(state, loc, inv) {
    if (!loc || loc.storyDone) return;
    if (loc.id === '06131' && !state.flags.tdeKnowsWhatHappenedInIb) {
      loc.revealed = false;
      log(state, '萨尔纳斯仍被掩藏：调查员尚不知道伊伯发生的事情。');
      return;
    }
    if (loc.id === '06131') loc.revealed = true;
    loc.storyDone = true;
    loc.revealedText = true;
    if (loc.id === '06127') {
      if (state.flags.tdeCatsReceivedTribute) {
        if (inv) inv.actions = 0;
        log(state, '乌撒的猫群围住你索要爱抚：失去所有剩余行动。');
      }
      if (state.flags.tdeForcedIntoTemple) {
        spawn(state, 'e06145', loc.id, 1);
        log(state, '猫群从四面八方逼近，乌撒之猫与你交战。');
      }
      return;
    }
    if (loc.id === '06128') return;
    if (loc.id === '06129') { gainSign(state, loc); return; }
    if (loc.id === '06130') {
      gainSign(state, loc);
      const deck = state.encounter && state.encounter.deck;
      if (deck) deck.push(encounterCard('nightgaunt', '黑暗夜魇'));
      log(state, '卡达瑟隆之柱：黑暗夜魇混入遭遇牌库。');
      return;
    }
    if (loc.id === '06131') { gainSign(state, loc); return; }
    if (loc.id === '06132') {
      state.flags.tdeKnowsWhatHappenedInIb = true;
      log(state, '你知道了伊伯发生的事情，萨尔纳斯现在可以被翻面。');
      return;
    }
    if (loc.id === '06133') {
      living(state).forEach((p) => {
        if (p.location !== '06133') return;
        p.horror = Math.max(0, (Number(p.horror) || 0) - 2);
        E.helpers.drawCards(state, p, 2);
      });
      log(state, '彩虹宫殿：伊莱克-瓦达的每位调查员治愈 2 点恐惧并抽取 2 张卡牌。');
      return;
    }
    if (loc.id === '06134') {
      gainSign(state, loc);
      if (state.encounter && state.encounter.deck) state.encounter.deck.push(encounterCard('nightgaunt', '黑暗夜魇'));
      return;
    }
    if (loc.id === '06135') {
      gainSign(state, loc);
      state.victoryDisplay = state.victoryDisplay || [];
      state.victoryDisplay.push({ id: '06147', name: '夜色怪群' });
      log(state, '祖兰-提克的地穴：神迹被发现，夜色怪群加入胜利区。');
      return;
    }
    if (loc.id === '06136') {
      state.flags.tdeSuppliesAtBaharna = true;
      log(state, '巴哈那港的货物：调查员获取了补给。');
      return;
    }
    if (loc.id === '06137') {
      gainSign(state, loc);
      if (inv && !state.flags.tdeSuppliesAtBaharna) {
        E.helpers.runTestThen(state, 'combat', 3, Math.random, { inv: inv }, (ok1) => {
          if (ok1) return;
          E.helpers.runTestThen(state, 'agility', 3, Math.random, { inv: inv }, (ok2) => {
            if (ok2) return;
            inv.actions = 0;
            log(state, inv.name + '没有补给，在恩格拉尼克山脉失去所有剩余行动。');
          });
        });
      }
      return;
    }
    if (loc.id === '06138') { gainSign(state, loc); return; }
    if (loc.id === '06139') {
      state.flags.tdeAskedKingForHelp = true;
      if (state.encounter && state.encounter.deck) state.encounter.deck.push(encounterCard('nightgaunt', '黑暗夜魇'));
      log(state, '王之良言：调查员向王祈求帮助，黑暗夜魇混入遭遇牌库。');
      return;
    }
    if (loc.id === '06140') {
      living(state).forEach((p) => {
        if (p.location !== '06140') return;
        p.damage = Math.max(0, (Number(p.damage) || 0) - 2);
        p.resources = (Number(p.resources) || 0) + 2;
      });
      gainSign(state, loc);
      log(state, '永恒美景：塞拉尼安的调查员治愈 2 点伤害并获得 2 资源。');
      return;
    }
    if (loc.id === '06141') { placeTemple(state); return; }
    if (loc.id === '06142') { placeCity(state); return; }
    if (loc.id === '06143') {
      gainSign(state, loc, 2);
      (state.enemies || []).filter((e) => e.location === '06143').forEach((e) => {
        state.enemies = state.enemies.filter((x) => x.id !== e.id);
      });
      state.victoryDisplay = state.victoryDisplay || [];
      state.victoryDisplay.push({ id: '06143b', name: '凶星' });
      moveAllTo(state, '06142');
      log(state, '凶星：你发现两个神迹，所有调查员被带到无以达愿之庙。');
      return;
    }
  }

  function applyRegion(state, region) {
    const meta = REGIONS[region];
    if (!meta) return;
    clearEnemies(state, false);
    Object.keys(state.locations || {}).forEach((id) => {
      const l = at(state, id);
      if (l) { l.inPlay = false; l.revealed = false; }
    });
    state.encounter = state.encounter || { deck: [], discard: [] };
    state.encounter.deck = (state.encounter.deck || []).concat(state.encounter.discard || []);
    state.encounter.discard = [];
    meta.nodes.forEach((id) => {
      const l = at(state, id);
      resetLocation(l);
    });
    moveAllTo(state, meta.port);
    const port = at(state, meta.port);
    port.revealed = true;
    revealStory(state, port, state.inv);

    if (region === 'Oriab') {
      spawn(state, 'e06152', '06137', playerCount(state) >= 3 ? 2 : 1);
      spawn(state, 'e06152', '06138', playerCount(state) >= 3 ? 2 : 1);
    } else if (region === 'Mnar') {
      spawn(state, 'e06148', '06132', playerCount(state) >= 3 ? 2 : 1);
      log(state, '伊伯遗迹中出现了伊伯生物。');
    } else if (region === 'ForbiddenLands') {
      spawn(state, 'e06146', '06134', 1);
      spawn(state, 'e06147', '06135', 1);
    } else if (region === 'TimelessRealm') {
      spawn(state, 'e06149', '06141', playerCount(state) >= 3 ? 2 : 1);
      spawn(state, 'e06149', '06139', playerCount(state) >= 3 ? 2 : 1);
      const deck = state.encounter.deck;
      deck.push(encounterCard('nightgaunt', '黑暗夜魇'));
    }
    const city = firstCity(state);
    if (city) spawn(state, 'e06150', city, 1);
    log(state, '进入' + meta.name + '：调查员抵达' + port.name + '，失去全部线索；除夜魇外的敌人离场。');
  }

  function payPortClues(state, need) {
    const port = state.flags.tdeRegion ? REGIONS[state.flags.tdeRegion].port : '06129';
    const ps = living(state).filter((p) => p.location === port && !p.defeated && !p.resigned);
    if (ps.reduce((n, p) => n + (Number(p.clues) || 0), 0) < need) return false;
    let due = need;
    ps.forEach((p) => {
      if (!due) return;
      const take = Math.min(due, Number(p.clues) || 0);
      p.clues -= take;
      due -= take;
    });
    return due === 0;
  }

  const sc = E.defineScenario({
    key: 'oa_06119',
    scenarioId: '06119',
    name: '寻觅卡达斯',
    englishName: 'The Search for Kadath',
    campaign: 'The Dream-Eaters · 官方剧本',
    chapter: '第2章 · 寻觅卡达斯',
    order: 3,
    start: '06127',
    startLabel: '从乌撒启程',
    xp: 0,
    intro: '你循着维吉尔·格雷的笔记来到幻梦境，试图从散落各地的神迹中拼出卡达斯的位置。乌撒的猫群、斯凯河与狄拉斯-利恩是你最初的线索。',
    map: '06127 > 06128\n06128 > 06127,06129\n06129 > 06128\n06130 > 06131,06132\n06131 > 06130,06132\n06132 > 06130,06131\n06133 > 06134\n06134 > 06133,06135\n06135 > 06134\n06136 > 06137,06138\n06137 > 06136,06138\n06138 > 06136,06137\n06139 > 06140,06141\n06140 > 06139\n06141 > 06139,06142\n06142 > 06141,06143\n06143 > 06142',
    locations: {
      '06127': { x: 39, y: 8 },
      '06128': { x: 39, y: 30 },
      '06129': { x: 56, y: 30 },
      '06130': { x: 56, y: 52 },
      '06131': { x: 39, y: 52 },
      '06132': { x: 39, y: 74 },
      '06133': { x: 39, y: 92 },
      '06134': { x: 22, y: 92 },
      '06135': { x: 5, y: 92 },
      '06136': { x: 90, y: 8 },
      '06137': { x: 22, y: 30 },
      '06138': { x: 5, y: 30 },
      '06139': { x: 73, y: 30 },
      '06140': { x: 73, y: 8 },
      '06141': { x: 73, y: 52 },
      '06142': { x: 90, y: 52 },
      '06143': { x: 90, y: 30 },
      '06127': { x: 39, y: 8, inPlay: true, revealed: true },
      '06128': { x: 39, y: 30, inPlay: true, revealed: false },
      '06129': { x: 56, y: 30, inPlay: true, revealed: false }
    },
    agenda: [
      { id: '06120', name: '穿过幻梦境的旅程', doom: 7, cardId: '06120' },
      { id: '06121', name: '外神的使徒', doom: 9, terminal: true, cardId: '06121' }
    ],
    act: [
      {
        id: '06122', name: '斯凯王国', clues: 0, cardId: '06122',
        action: {
          label: '区域移动在回合结束时结算',
          cost: 0,
          can: () => '请在结束回合时选择是否启航。',
          use: () => ({ ok: false, msg: '请在结束回合时选择是否启航。' })
        },
        advanceText: '离开斯凯王国时，移除乌撒之猫、所有一群乌尼斯与祖格鼠遭遇组。'
      },
      {
        id: '06123', name: '奥瑞巴岛', clues: 0, cardId: '06123',
        action: {
          label: '区域移动在回合结束时结算',
          cost: 0,
          can: () => '请在结束回合时选择是否起航。',
          use: () => ({ ok: false, msg: '请在结束回合时选择是否起航。' })
        }
      },
      {
        id: '06124', name: '昔日厄运', clues: 0, cardId: '06124',
        action: {
          label: '区域移动在回合结束时结算',
          cost: 0,
          can: () => '请在结束回合时选择是否起航。',
          use: () => ({ ok: false, msg: '请在结束回合时选择是否起航。' })
        }
      },
      {
        id: '06125', name: '找寻黑夜', clues: 0, cardId: '06125',
        action: {
          label: '区域移动在回合结束时结算',
          cost: 0,
          can: () => '请在结束回合时选择是否起航。',
          use: () => ({ ok: false, msg: '请在结束回合时选择是否起航。' })
        }
      },
      {
        id: '06126', name: '王之判决', clues: 0, cardId: '06126',
        action: {
          label: '区域移动在回合结束时结算',
          cost: 0,
          can: () => '请在结束回合时选择是否起航。',
          use: () => ({ ok: false, msg: '请在结束回合时选择是否起航。' })
        },
        resolutionChoices: ['R1']
      }
    ],
    resolutions: {
      R1: {
        label: 'R1 · 找到卡达斯', result: 'win',
        text: '十道神迹指向卡达斯。维吉尔·格雷与调查员一同看见了那座藏在地图之外的城市。',
        flags: { tdeFoundKadath: true, tdeVirgilEscaped: true }
      },
      R2: {
        label: 'R2 · 维吉尔被俘', result: 'lose',
        text: '外神的使徒先一步抓住了维吉尔·格雷。调查员被逐出幻梦境。',
        flags: { tdeVirgilCaptured: true }
      }
    },
    campaignFlags: ['tdeSigns', 'tdeVisitedOriab', 'tdeVisitedMnar', 'tdeVisitedForbiddenLands', 'tdeVisitedTimelessRealm', 'tdeKnowsWhatHappenedInIb', 'tdeAskedKingForHelp', 'tdeSuppliesAtBaharna', 'tdeForcedIntoTemple'],
    canResign: true,
    resignAt: ['06129', '06130', '06133', '06136', '06139'],
    resignResolution: 'R1'
  });

  wrapHook(sc, 'setup', (state) => {
    state.flags.tdeSigns = 0;
    state.flags.tdeVisited = [];
    REGION_ORDER.forEach((key) => { state.flags['tdeVisited' + key] = false; });
    state.flags.tdeRegion = null;
    state.flags.tdeSignsComplete = false;
    state.encounter = { deck: baseEncounterDeck(), discard: [] };
    state.victoryDisplay = state.victoryDisplay || [];
    Object.keys(state.locations || {}).forEach((id) => {
      const l = state.locations[id];
      if (!l) return;
      l.baseClues = Number(l.clues) || 0;
      l.inPlay = id === '06127' || id === '06128' || id === '06129';
      if (!l.inPlay) l.revealed = false;
      l.signFound = false;
      l.storyDone = false;
    });
    at(state, '06127').revealed = true;
    at(state, '06127').storyDone = true;
    addStoryAsset(state, { key: 's06144', name: '维吉尔·格雷', cardId: '06144', controller: state.inv.id, location: state.inv.location, buffs: { will: 1, int: 1 } });
    spawn(state, 'e06151', '06128', 1);
    if (playerCount(state) >= 3) spawn(state, 'e06151', '06129', 1);
    log(state, '开局：乌撒、斯凯河、狄拉斯-利恩进入游戏；一群乌尼斯出现在斯凯河。');
  });

  wrapHook(sc, 'choiceResolved', (state, payload) => {
    if (!payload || payload.id !== 'tde06119-sail') return;
    if (payload.choice === 'stay') {
      log(state, '调查员选择留在当前区域。');
      return;
    }
    const region = payload.choice;
    if (!REGIONS[region]) return;
    if (state.act.stage === 1 && !payPortClues(state, 2)) {
      log(state, '启航失败：港口线索不足 2 个。');
      return;
    }
    const idx = REGION_ORDER.indexOf(region);
    state.flags['tdeVisited' + region] = true;
    state.flags.tdeRegion = region;
    if (!Array.isArray(state.flags.tdeVisited)) state.flags.tdeVisited = [];
    if (state.flags.tdeVisited.indexOf(region) < 0) state.flags.tdeVisited.push(region);
    const prevStage = state.act.stage;
    state.act.stage = idx + 2;
    state.act.id = REGIONS[region].card;
    state.act.cardId = REGIONS[region].card;
    state.act.label = '第' + (idx + 2) + '幕 · ' + REGIONS[region].name;
    state.act.clues = 0;
    state.act.progress = 0;
    if (prevStage < 2) log(state, '斯凯王国结束，调查员登船离开。');
    applyRegion(state, region);
    log(state, '当前区域：' + REGIONS[region].name + '；已发现神迹 ' + signs(state) + ' / 10。');
  });

  wrapHook(sc, 'enterLocation', (state, payload) => {
    const loc = payload.location || at(state, payload.to && payload.to.id);
    if (!loc || payload.wasRevealed) return;
    loc.revealed = true;
    if (loc.id === '06140' && payload.inv && (payload.inv.hand || []).length) {
      const idx = Math.floor(Math.random() * payload.inv.hand.length);
      payload.inv.discard.push(payload.inv.hand.splice(idx, 1)[0]);
      log(state, payload.inv.name + '进入塞拉尼安：弃掉 1 张手牌。');
    }
    revealStory(state, loc, payload.inv || state.inv);
  });

  wrapHook(sc, 'leaveLocation', (state, payload) => {
    const from = payload.from || payload.location;
    const inv = payload.inv;
    if (!from || !inv) return;
    if (from.id === '06128' && !from.storyDone) {
      E.helpers.runTestThen(state, 'will', 2, Math.random, { inv: inv }, (ok1) => {
        if (ok1) return;
        E.helpers.runTestThen(state, 'agility', 2, Math.random, { inv: inv }, (ok2) => {
          if (ok2) return;
          from.revealed = true;
          from.storyDone = true;
          log(state, '如梦恐惧：' + inv.name + '未能离开斯凯河。');
        });
      });
    }
    if (state.tdeBirds && state.tdeBirds.location === from.id) {
      E.helpers.takeHorror(state, inv, 1);
      E.helpers.addDoom(state, 1);
      state.tdeBirds = null;
      log(state, '麦格鸟之歌：你离开时受到 1 点恐惧并放置 1 个毁灭标记。');
    }
    if (from.id === '06140' && (inv.hand || []).length) {
      const idx = Math.floor(Math.random() * inv.hand.length);
      inv.discard.push(inv.hand.splice(idx, 1)[0]);
      log(state, inv.name + '离开塞拉尼安：弃掉 1 张手牌。');
    }
  });

  wrapHook(sc, 'investigate', (state, payload) => {
    const loc = payload.location || at(state, payload.inv && payload.inv.location);
    if (!loc) return;
    if (!payload.success) {
      if (loc.id === '06143') spawn(state, 'e06149', '06143', 1);
      return;
    }
    if (loc.id === '06131' && !state.flags.tdeKnowsWhatHappenedInIb) {
      log(state, '萨尔纳斯被掩藏，必须先知道伊伯发生的事情。');
      return;
    }
    if (loc.tdePlains) {
      E.helpers.takeHorror(state, payload.inv, 1);
      E.helpers.addDoom(state, 1);
      loc.tdePlains = false;
      loc.shroud = Number(loc.baseShroud != null ? loc.baseShroud : loc.shroud);
      log(state, '奇妙平原：成功调查后受到 1 点恐惧并放置 1 个毁灭标记。');
    }
  });

  wrapHook(sc, 'agendaAdvanced', (state, payload) => {
    if (payload.from === 1 && !payload.terminal) {
      state.encounter = state.encounter || { deck: [], discard: [] };
      state.encounter.deck.push(encounterCard('corsair', '冷原海盗'));
      state.encounter.deck.push(encounterCard('corsair', '冷原海盗'));
      log(state, '穿过幻梦境的旅程：2 张冷原海盗与遭遇弃牌堆混洗入遭遇牌库。');
    }
    if (payload.terminal) {
      living(state).forEach((p) => {
        p.defeated = true;
        p.defeatReason = '外神的使徒';
        log(state, p.name + '被外神的使徒击败。');
      });
      state.flags.tdeVirgilCaptured = true;
      state.pendingResolution = {
        id: 'oa_06119-agenda-terminal', title: '外神的使徒',
        text: '九枚毁灭标记落下。外神的使徒抓住了维吉尔·格雷，调查员被逐出幻梦境。',
        choices: ['R2']
      };
    }
  });

  wrapHook(sc, 'roundEnd', (state) => {
    const zulan = at(state, '06135');
    if (zulan && zulan.inPlay !== false && living(state).some((p) => p.location === '06135')) {
      const n = living(state).filter((p) => p.location === '06135').length;
      for (let i = 0; i < n; i++) {
        const h = (state.enemies || []).find((e) => e.cardId === '06147' && e.location === '06135');
        if (h) h.health += 1;
      }
      log(state, '祖兰-提克：每有一位调查员在场，夜色怪群获得 1 张蜂拥卡。');
    }
    if (state.pendingChoice || state.pendingResolution) return;
    if (state.act.stage === 1) {
      const atPort = living(state).filter((p) => p.location === '06129' && !p.resigned);
      const allAtPort = living(state).filter((p) => !p.resigned && !p.defeated).every((p) => p.location === '06129');
      const clues = atPort.reduce((n, p) => n + (Number(p.clues) || 0), 0);
      if (!allAtPort || clues < 2) return;
      state.pendingChoice = {
        id: 'tde06119-sail', inv: state.inv.id, invName: state.inv.name,
        q: '一轮结束：位于狄拉斯-利恩的调查员是否共同花费 2 个线索启航？',
        options: REGION_ORDER.map((key) => ({ key: key, label: REGIONS[key].name, detail: REGION_LABELS[key] }))
          .concat([{ key: 'stay', label: '留在斯凯王国', detail: '不花费线索，继续在本区域调查' }])
      };
      log(state, '一轮结束：港口已有 2 个线索，可以启航。');
      return;
    }
    const hs = living(state).filter((p) => !p.resigned);
    if (!hs.length) return;
    const port = at(state, hs[0].location);
    if (!port || String(port.traits || '').indexOf('港口') < 0 || !hs.every((p) => p.location === port.id)) return;
    if (REGION_ORDER.every((key) => state.flags['tdeVisited' + key])) {
      state.pendingResolution = {
        id: 'oa_06119-all-regions', title: '再无新的区域',
        text: '所有区域都已经到过，但神迹仍不足十个。你只能带着已有的线索返航。',
        choices: ['R1']
      };
      return;
    }
    state.pendingChoice = {
      id: 'tde06119-sail', inv: state.inv.id, invName: state.inv.name,
      q: '一轮结束：所有调查员都在港口，是否前往下一个区域？',
      options: REGION_ORDER.filter((key) => !state.flags['tdeVisited' + key])
        .map((key) => ({ key: key, label: REGIONS[key].name, detail: REGION_LABELS[key] }))
        .concat([{ key: 'stay', label: '留在当前区域', detail: '继续调查，之后再起航' }])
    };
    log(state, '一轮结束：调查员都在' + port.name + '，可以起航。');
  });

  wrapHook(sc, 'enemyEvaded', (state, payload) => {
    const e = payload.enemy;
    if (!e) return;
    if (e.cardId === '06146') {
      e.engaged = false;
      e.engagedWith = [];
      living(state).forEach((p) => { p.engagedWith = (p.engagedWith || []).filter((id) => id !== e.id); });
      log(state, '蝎狮被躲避：与其解除交战，但本阶段不能再次交战。');
      e.tdeNoEngage = true;
    }
    if (e.cardId === '06152') {
      state.enemies = (state.enemies || []).filter((x) => x.id !== e.id);
      living(state).forEach((p) => { p.engagedWith = (p.engagedWith || []).filter((id) => id !== e.id); });
      log(state, '夜骑被躲避后弃掉。');
    }
  });

  wrapHook(sc, 'enemyDefeated', (state, payload) => {
    const e = payload.enemy;
    if (!e) return;
    if (e.cardId === '06145' && !state.flags.tdeCatsLawBroken) {
      state.flags.tdeCatsLawBroken = true;
      log(state, '你打破了乌撒的法则：在剧本日志中记录已打破乌撒的法则。');
    }
  });

  E.registerEncounterEffect('tde06119Encounter', (state, card, rng, inv) => {
    if (!card) return;
    if (card.key === 'cats') { spawn(state, 'e06145', inv.location, 1); return; }
    if (card.key === 'manticore') { spawn(state, 'e06146', inv.location, 1); return; }
    if (card.key === 'nightHorde') { spawn(state, 'e06147', inv.location, playerCount(state)); return; }
    if (card.key === 'beingsOfIb') {
      const ruins = Object.keys(state.locations).find((id) => state.locations[id].inPlay !== false && String(state.locations[id].traits || '').indexOf('遗迹') >= 0);
      spawn(state, 'e06148', ruins || inv.location, 1); return;
    }
    if (card.key === 'priest') {
      const city = Object.keys(state.locations).find((id) => state.locations[id].inPlay !== false && String(state.locations[id].traits || '').indexOf('城市') >= 0) || inv.location;
      spawn(state, 'e06149', city, 1); return;
    }
    if (card.key === 'nightgaunt') { spawn(state, 'e06150', inv.location, 1); return; }
    if (card.key === 'vooniths') { spawn(state, 'e06151', inv.location, 1); return; }
    if (card.key === 'nightriders') { spawn(state, 'e06152', inv.location, playerCount(state) >= 3 ? 2 : 1); return; }
    if (card.key === 'corsair') { spawn(state, 'e06119corsair', inv.location, 1); return; }
    if (card.key === 'birds') {
      state.tdeBirds = { location: inv.location };
      log(state, '麦格鸟之歌附属到' + at(state, inv.location).name + '。');
      return;
    }
    if (card.key === 'plains') {
      const loc = at(state, inv.location);
      if (loc && (Number(loc.clues) || 0) <= 0) {
        log(state, '奇妙平原：所在地点没有线索，弃掉并涌动。');
        E.helpers.drawEncounter(state, rng, inv);
      } else if (loc) {
        loc.baseShroud = loc.baseShroud == null ? loc.shroud : loc.baseShroud;
        loc.shroud = Math.max(0, (Number(loc.shroud) || 0) - 2);
        loc.tdePlains = true;
        log(state, '奇妙平原附属到' + loc.name + '：隐藏值 -2。');
      }
    }
  });

  sc.statusFor = (state) => {
    const lines = ['神迹 ' + signs(state) + ' / 10'];
    if (state.act.stage === 1) {
      const atPort = living(state).filter((p) => p.location === '06129' && !p.defeated && !p.resigned);
      const clues = atPort.reduce((n, p) => n + (Number(p.clues) || 0), 0);
      lines.push('狄拉斯-利恩港口线索 ' + clues + ' / 2');
    } else if (state.flags.tdeRegion) {
      const visited = REGION_ORDER.filter((key) => state.flags['tdeVisited' + key]).map((key) => REGIONS[key].name);
      lines.push('当前区域：' + REGIONS[state.flags.tdeRegion].name);
      lines.push('已到访：' + (visited.join('、') || '无'));
    }
    return lines;
  };
  sc.actProgress = (state) => {
    if (state.act.stage === 1) {
      const clues = living(state).filter((p) => p.location === '06129' && !p.defeated && !p.resigned)
        .reduce((n, p) => n + (Number(p.clues) || 0), 0);
      return { text: '港口线索 ' + clues + ' / 2', value: clues, max: 2 };
    }
    return { text: '神迹 ' + signs(state) + ' / 10', value: signs(state), max: 10 };
  };

  sc.moveAllowed = (state, inv, from, to) => {
    if (to && to.id === '06142' && !state.flags.tdeAskedKingForHelp) return false;
    return true;
  };

  sc.shroudModifier = (state, inv, loc, shroud) => {
    let out = shroud;
    if (loc && loc.id === '06143') out -= (state.enemies || []).filter((e) => e.cardId === '06149' && e.location === '06143').length;
    return out;
  };

  sc.enemyFightBonus = (state, e) => {
    if (!e || e.cardId !== '06149') return 0;
    return signs(state) >= 2 ? 1 : 0;
  };
  sc.enemyBonus = (state, e, key) => {
    if (e && e.cardId === '06149') {
      if (key === 'enemyEvadeBonus' && signs(state) >= 2) return 1;
      if (key === 'enemyDamageBonus' && signs(state) >= 6) return 1;
    }
    if (e && e.cardId === '06151' && signs(state) >= 0) return 0;
    return 0;
  };
  wrapHook(sc, 'enemySpawned', (state, payload) => {
    const e = payload.enemy;
    if (e && e.cardId === '06149' && signs(state) >= 4) {
      e.health = (Number(e.health) || 0) + 2;
      log(state, '千面祭司因至少 4 个神迹获得 +2 生命。');
    }
  });

  sc.locationAbilityFor = (state, loc, inv) => {
    if (!loc) return null;
    if (state.tdeBirds && state.tdeBirds.location === loc.id) {
      return {
        label: '抵御麦格鸟之歌（1 行动）：意志(4)或战力(4)',
        cost: 1,
        use: () => {
          return E.helpers.runTestThen(state, 'will', 4, Math.random, { inv: inv }, (ok1) => {
          if (ok1) {
            state.tdeBirds = null;
            log(state, '麦格鸟之歌被驱散。');
            return { text: '麦格鸟之歌已弃掉。' };
          }
          return E.helpers.runTestThen(state, 'combat', 4, Math.random, { inv: inv }, (ok) => {
          if (ok) {
            state.tdeBirds = null;
            log(state, '麦格鸟之歌被驱散。');
          } else {
            E.helpers.takeHorror(state, inv, 1);
            log(state, inv.name + '没能抵御呼唤，受到 1 点恐惧。');
          }
          return { text: ok ? '麦格鸟之歌已弃掉。' : '受到 1 点恐惧。' };
          });
          });
        }
      };
    }
    if (loc.id === '06134') {
      return {
        label: '三连检定（1 行动）：战力(1) → 敏捷(2) → 意志(3)',
        cost: 1,
        use: () => {
          return E.helpers.runTestThen(state, 'combat', 1, Math.random, { inv: inv }, (a) => {
          if (!a) {
            E.helpers.takeDamage(state, inv, 1);
            log(state, inv.name + '在禁闭之地受到 1 点伤害。');
            return { text: '受到 1 点伤害。' };
          }
          return E.helpers.runTestThen(state, 'agility', 2, Math.random, { inv: inv }, (b) => {
          if (!b) {
            E.helpers.takeDamage(state, inv, 1);
            log(state, inv.name + '在禁闭之地受到 1 点伤害。');
            return { text: '受到 1 点伤害。' };
          }
          return E.helpers.runTestThen(state, 'will', 3, Math.random, { inv: inv }, (c) => {
          if (c) {
            loc.revealed = true;
            revealStory(state, loc, inv);
            log(state, '禁闭之地翻面。');
          } else {
            E.helpers.takeDamage(state, inv, 1);
            log(state, inv.name + '在禁闭之地受到 1 点伤害。');
          }
          return { text: c ? '禁闭之地已翻面。' : '受到 1 点伤害。' };
          });
          });
          });
        }
      };
    }
    if (loc.id === '06129') {
      return {
        label: '寻找道具（1 行动）：花费 1 资源，从牌库顶 6 张找一张道具',
        cost: 1,
        can: () => ((Number(inv.resources) || 0) < 1 ? '需要 1 资源。' : null),
        use: () => {
          inv.resources = Math.max(0, (Number(inv.resources) || 0) - 1);
          const top = (inv.deck || []).splice(-6, 6);
          const found = top.find((id) => {
            const c = E.CARDS[id] || {};
            return String(c.type || c.type_code || '').indexOf('asset') >= 0 || String(c.traits || '').indexOf('道具') >= 0;
          });
          if (found) {
            inv.hand.push(found);
            top.forEach((id) => { if (id !== found) inv.deck.unshift(id); });
            log(state, inv.name + '从牌库顶找到 1 张道具。');
          } else {
            top.forEach((id) => inv.deck.unshift(id));
            log(state, '牌库顶 6 张中没有道具。');
          }
          return { text: found ? '找到 1 张道具。' : '没有找到道具。' };
        }
      };
    }
    return null;
  };
})();
