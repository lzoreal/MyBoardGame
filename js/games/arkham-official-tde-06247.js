/* 诡镇奇谈 · TDE 06247《无归之地 / Point of No Return》
 * 官方 2-C 章：地下世界 -> 山谷 -> 深海 -> 漆黑之海。
 */
(function () {
  const E = window.ArkhamEngine;
  if (!E) return;
  const T = window.ArkhamTdeCards || {};
  if (E.registerScenarioCards) E.registerScenarioCards(T.cards || {});
  const UNDERWORLD = ['06254', '06255', '06256', '06257'];
  const VALLEY = ['06258', '06259', '06260', '06261'];
  const DEEP = ['06262', '06263', '06264', '06265'];

  function living(state) { return E.helpers.livingPlayers(state); }
  function pc(state) { return Math.max(1, living(state).length); }
  function log(state, text) { E.helpers.log(state, text); }
  function here(state, id) { return (state.players || []).filter((p) => !p.defeated && !p.resigned && p.location === id); }
  function groupPay(state, id, need) {
    const list = here(state, id);
    let sum = list.reduce((n, p) => n + (Number(p.clues) || 0), 0);
    if (sum < need) return false;
    let due = need;
    list.forEach((p) => {
      const take = Math.min(due, Number(p.clues) || 0);
      p.clues -= take;
      due -= take;
    });
    return due === 0;
  }
  function place(state, ids) { ids.forEach((id) => { if (state.locations[id]) { state.locations[id].inPlay = true; state.locations[id].revealed = false; } }); }
  function damage(state, inv, n, why) {
    if (!inv || inv.defeated) return;
    E.helpers.takeDamage(state, inv, n);
    log(state, inv.name + (why || '') + '受到 ' + n + ' 点伤害。');
  }
  function horror(state, inv, n, why) {
    if (!inv || inv.defeated) return;
    E.helpers.takeHorror(state, inv, n);
    log(state, inv.name + (why || '') + '受到 ' + n + ' 点恐惧。');
  }

  const sc = E.defineScenario({
    key: 'oa_06247',
    scenarioId: '06247',
    name: '无归之地',
    subtitle: 'Point of No Return',
    chapter: 'Point of No Return',
    campaign: 'The Dream-Eaters · 官方剧本',
    fidelity: 'manual',
    order: 6,
    xp: 4,
    start: '06254',
    startLabel: '进入辛之墓穴',
    setup: [
      { op: 'log', text: '设置：按官方把 06275 梦中苏醒放在议程牌库旁并放 1 毁灭；随机使用第一幕 06250 或 06251 之一。' }
    ],
    map: '06254>06255,06256;06255>06256,06257;06256>06257;06257>06258,06259,06260,06261;06258>06259,06261;06259>06260;06260>06261;06261>06262,06263,06264,06265;06262>06263,06264,06265;06263>06262,06264,06265;06264>06262,06263,06265;06265>06262,06263,06264',
    how: '第一幕在地下世界探索并找到通往山谷的路；第二幕进入山谷、沿峭壁下到深海；第三幕驶入漆黑之海，找到扭曲的根源。',
    intro: '你顺利来到幻梦境，却发现自己身处地下世界。这里没有天空，只有一层层被灰光照亮的洞穴。',
    locations: {
      '06254': { id: '06254', name: '辛之墓穴', clues: 1, shroud: 3, x: 8, y: 12, traits: '地下世界', inPlay: true, revealed: true, text: '掩藏。' },
      '06255': { id: '06255', name: '古革巨人之城', clues: 1, shroud: 2, x: 32, y: 12, traits: '地下世界', inPlay: true, revealed: true, text: '强制 - 你进入古革巨人之城后：将其翻面并结算另一面的文本。', onEnter: [{ spawn: { enemy: '06267', at: 'here', damage: 0 } }, { test: { stat: 'agi', difficulty: 3, onSuccess: [{ if: { enemyPresent: '06267' }, then: [{ readyEnemy: '06267' }] }] } }] },
      '06256': { id: '06256', name: '科斯之塔', clues: 0, shroud: 5, x: 64, y: 12, traits: '地下世界', inPlay: true, revealed: true, text: '行动：检定武力(5)以移开塔顶石板暗门。成功则翻面并结算另一面。', ability: { label: '移开石板暗门', cost: 1, use: (state, inv) => {
        return E.helpers.runTestThen(state, 'combat', 5, Math.random, { inv: inv }, (ok) => {
        if (!ok) return { ok: false, msg: '检定失败，石板纹丝不动' };
        state.flags.pnrTowerOpened = true;
        state.flags.pnrPathFound = true;
        log(state, '石板暗门被移开，你找到了离开地下世界的路。');
        if (state.act.stage === 1) E.helpers.advanceAct(state);
        return { text: '石板暗门已移开' };
        });
      } } },
      '06257': { id: '06257', name: '食尸鬼平原', clues: 1, shroud: 4, x: 86, y: 12, traits: '地下世界. 中心', inPlay: true, revealed: true, text: '掩藏。古革巨人敌人不能进入食尸鬼平原。', ability: { label: '与食尸鬼交涉（共同花费 3 线索）', cost: 0, use: (state, inv) => {
        if (!groupPay(state, '06257', 3)) return { ok: false, msg: '需要调查员共同花费 3 个线索' };
        state.flags.pnrPathFound = true;
        log(state, '食尸鬼答应放行，地下世界的道路被找到了。');
        if (state.act.stage === 1) E.helpers.advanceAct(state);
        return { text: '找到通往山谷的道路' };
      } } },
      '06258': { id: '06258', name: '食尸鬼峭壁', clues: 2, shroud: 3, x: 8, y: 50, traits: '山谷', inPlay: false, text: '掩藏。本地点的调查员在神话阶段抽取的第一张诡计获得涌动。', onEnter: [{ test: { stat: 'will', difficulty: 3, onSuccess: [{ flag: 'pnrCliffScouted', value: true }] } }] },
      '06259': { id: '06259', name: '骸骨之海', clues: 1, shroud: 2, x: 32, y: 50, traits: '山谷', inPlay: false, text: '强制 - 你发现骸骨之海的线索后：将其翻面。' },
      '06260': { id: '06260', name: '撒克山峰', clues: 0, shroud: 3, x: 62, y: 50, traits: '山谷. 中心', inPlay: false, text: '行动：检定敏捷(5)攀登。成功翻面。离开时必须检定敏捷(2)，失败受1伤害。', ability: { label: '攀登撒克山峰', cost: 1, use: (state, inv) => {
        return E.helpers.runTestThen(state, 'agi', 5, Math.random, { inv: inv }, (ok) => {
        if (!ok) return { ok: false, msg: '攀登失败' };
        state.locations['06260'].clues = (Number(state.locations['06260'].clues) || 0) + 1;
        log(state, '你爬上撒克山峰，看见山谷下方的道路。');
        return { text: '登上山峰' };
        });
      } }, onLeave: [{ test: { stat: 'agi', difficulty: 2, onFail: [{ damage: 1 }] } }] },
      '06261': { id: '06261', name: '潘斯山谷', clues: 1, shroud: 4, x: 90, y: 50, traits: '山谷', inPlay: false, text: '掩藏。本地点有线索时，本地点的调查员不能打出卡牌或向技能检定投入卡牌。', ability: { label: '寻找逃生之路（共同花费 3 线索）', cost: 0, use: (state, inv) => {
        if (!groupPay(state, '06261', 3)) return { ok: false, msg: '需要调查员共同花费 3 个线索' };
        state.flags.pnrPathFound = true;
        state.flags.pnrBlackSeaPath = true;
        log(state, '你在山谷尽头找到通往地下的洞口。');
        if (state.act.stage === 1) E.helpers.advanceAct(state);
        else if (state.act.stage === 2) E.helpers.advanceAct(state);
        return { text: '找到通往漆黑之海的道路' };
      } } },
      '06262': { id: '06262', name: '漆黑之海', clues: 1, shroud: -2, x: 14, y: 86, traits: '深海', inPlay: false, text: '掩藏。X为冒险参考卡牌上的伤害标记数。', onReveal: [{ if: { flag: 'pnrSeaHorror' }, then: [{ horror: 1 }], else: [{ flag: 'pnrSeaHorror', value: true }] }] },
      '06263': { id: '06263', name: '漆黑之海', clues: 1, shroud: -2, x: 40, y: 86, traits: '深海', inPlay: false, text: '掩藏。X为冒险参考卡牌上的伤害标记数。' },
      '06264': { id: '06264', name: '漆黑之海', clues: 1, shroud: -2, x: 66, y: 86, traits: '深海', inPlay: false, text: '掩藏。X为冒险参考卡牌上的伤害标记数。' },
      '06265': { id: '06265', name: '漆黑之海', clues: 1, shroud: -2, x: 92, y: 86, traits: '深海', inPlay: false, text: '掩藏。X为冒险参考卡牌上的伤害标记数。', ability: { label: '潜向漆黑之海深处（共同花费 3/人 线索）', cost: 0, use: (state, inv) => {
        const need = 3 * pc(state);
        if (!groupPay(state, '06265', need)) return { ok: false, msg: '需要共同花费 ' + need + ' 个线索' };
        if (state.act.stage === 2) {
          state.flags.pnrBlackSeaPath = true;
          E.helpers.advanceAct(state);
          return { text: '找到进入漆黑之海的航道' };
        }
        state.flags.pnrSourceFound = true;
        log(state, '你跃入漆黑之海，向扭曲的根源游去。');
        E.helpers.advanceAct(state);
        return { text: '找到扭曲的根源' };
      } } }
    },
    act: [
      { id: '06250', clues: 0, requiresFlag: 'pnrPathFound', requiresText: '找到通往山谷的道路（食尸鬼平原或潘斯山谷）' },
      { id: '06252', clues: 0, requiresFlag: 'pnrBlackSeaPath', requiresText: '在漆黑之海找到继续下潜的航道', onAdvance: [{ flag: 'pnrDeepReached', value: true }] },
      { id: '06253', clues: 0, requiresFlag: 'pnrSourceFound', requiresText: '在漆黑之海找到扭曲的根源', resolution: 'R1', resolutionTitle: '结局1 · 信仰之跃' }
    ],
    agenda: [
      { id: '06248', doom: 5, label: '议程1 · 邪恶国度' },
      { id: '06249', doom: 4, label: '议程2 · 怪物围困', loop: true, loopDoom: 4 }
    ],
    enemies: {
      '06267': { card: '06267', name: '古革哨兵', fight: 5, evade: 3, health: 2, damage: 2, horror: 1, traits: '怪物. 古革巨人', healthPerInvestigator: true, text: '生命值+2/人。重整后：所在地点每位调查员受1恐惧。' },
      '06271': { card: '06271', name: '滑行的巨噬蠕虫', fight: 3, evade: 3, health: 5, damage: 1, horror: 1, traits: '怪物. 巨噬蠕虫. 精英', hunter: true, massive: true, text: '生成 - 最近的有巨噬蠕虫隧道的无人地点，否则洗回并涌动。猎手。庞大。移动时所有带巨噬蠕虫隧道的地点互相连接。' },
      '06273': { card: '06273', name: '沥青蜘蛛', fight: 2, evade: 4, health: 1, damage: 1, horror: 1, traits: '怪物. 蜘蛛', swarming: true, text: '生成 - 任意漆黑之海地点（优先无人）。蜂拥 X=冒险参考卡伤害。攻击时只结算伤害或恐惧之一。' },
      'pnrNightmare': { name: '狩猎中的夜魇', fight: 4, evade: 4, health: 4, damage: 2, horror: 1, traits: '怪物. 夜魇', hunter: true, text: '官方遭遇组敌人。' }
    },
    encounters: [
      { key: '06268', id: '06268', name: '鲜血的滋味', effect: 'tde06247Encounter' },
      { key: '06269', id: '06269', name: '夺命猛火', effect: 'tde06247Encounter' },
      { key: '06270', id: '06270', name: '意外伏击', effect: 'tde06247Encounter' },
      { key: '06271', name: '滑行的巨噬蠕虫', text: '生成 - 最近的有巨噬蠕虫隧道的无人地点，否则洗回并涌动。猎手。庞大。' },
      { key: '06272', name: '巨噬蠕虫隧道', text: '揭示 - 若滑行的巨噬蠕虫在场，它移动并攻击；否则附着在至少 2 条连接外的地点。', effect: 'tde06247Encounter' },
      { key: '06273', name: '沥青蜘蛛', text: '生成 - 任意漆黑之海地点。蜂拥 X=冒险参考卡伤害。攻击时只结算伤害或恐惧之一。' },
      { key: '06274', name: '阿特拉克·纳克亚的阴影', text: '揭示 - 检定意志(2)，伤害每点 +1 难度；失败受 1 伤害 1 恐惧。', effect: 'tde06247Encounter' },
      { key: '06275', id: '06275', name: '梦中苏醒', effect: 'tde06247Encounter', setAside: true, text: '游戏开始时放在议程牌库旁，带 1 毁灭；[action] 检定任意技能(2)，难度 +1/人，成功移出游戏。' },
      { key: '06267' }
    ],
    resolutions: {
      R1: { result: 'win', text: '你面朝漆黑之海，来了一次信仰之跃。海面下的真相正在等你。', flags: { tdePointOfNoReturn: true } },
      R2: { result: 'lose', text: '冒险参考卡上的伤害达到 5。现实的结构进一步崩解，你被留在了无归之地。', flags: { tdePnrLost: true } }
    },
    winText: '你找到了地下世界扭曲的根源。',
    loseText: '现实的结构崩解，你没能离开无归之地。'
  });

  // 06275 虚假觉醒放在议程牌堆旁，带 1 毁灭。
  const setupBase = sc.hooks.setup;
  sc.hooks.setup = (state, payload) => {
    if (setupBase) setupBase(state, payload);
    if (state.encounter && Array.isArray(state.encounter.deck)) {
      state.encounter.deck = state.encounter.deck.filter((c) => String(c && (c.id || c.key)) !== '06275');
    }
    state.storyAssets = state.storyAssets || [];
    if (!state.storyAssets.some((a) => a.cardId === '06275')) {
      state.storyAssets.push({ key: 's06275', cardId: '06275', name: '虚假觉醒', location: 'agenda', doom: 1, exhausted: false, text: '游戏开始时放在议程牌堆旁，带 1 毁灭。[行动]：检定任意技能(2)，难度+1/人；成功移出游戏。' });
    }
  };

  // 第一幕推进：放出所有山谷地点。
  const actBase = sc.hooks.actAdvanced;
  sc.hooks.actAdvanced = (state, payload) => {
    if (actBase) actBase(state, payload);
    if (payload && payload.stage === 2) {
      place(state, VALLEY);      // 官方版本一：移除食尸鬼与恐惧打击遭遇组；这里把相关卡从牌库移除。
      state.encounter.deck = (state.encounter.deck || []).filter((c) => !/食尸鬼|恐惧打击/.test(String(c.name || '')));
      log(state, '食尸鬼与恐惧打击遭遇组被移出游戏，恐怖谷与夜魇洗入遭遇牌库。');
      if (!state.encounter.deck.some((c) => c.key === 'pnrNightmare')) {
        state.encounter.deck.push({ key: 'pnrNightmare', name: '狩猎中的夜魇' });
      }
      for (let i = state.encounter.deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = state.encounter.deck[i]; state.encounter.deck[i] = state.encounter.deck[j]; state.encounter.deck[j] = t;
      }
    }
    if (payload && payload.stage === 3) {
      place(state, DEEP);
      log(state, '深海地点进入游戏，深入漆黑之海与阿特拉克·纳克亚的使徒遭遇组洗入牌库。');
    }
  };

  // 议程推进：冒险参考卡伤害 +1；第二议程达到 5 进入 R2。
  const agendaBase = sc.hooks.agendaAdvanced;
  sc.hooks.agendaAdvanced = (state, payload) => {
    if (agendaBase) agendaBase(state, payload);
    if (!payload || payload.loop) return;
    state.flags.pnrDamage = (Number(state.flags.pnrDamage) || 0) + 1;
    log(state, '冒险参考卡上放置 1 个伤害标记（当前 ' + state.flags.pnrDamage + '）。');
    if ((state.flags.pnrDamage || 0) >= 5) {
      state.pendingResolution = {
        id: 'oa_06247-agenda-r2', title: '结局2 · 现实崩解',
        text: '冒险参考卡上的伤害达到 5，现实的结构彻底崩解。',
        choices: ['R2']
      };
      return;
    }
    if (state.agenda.stage === 2) {
      living(state).forEach((p) => {
        if ((p.hand || []).length) {
          const idx = Math.floor(Math.random() * p.hand.length);
          p.discard.push(p.hand.splice(idx, 1)[0]);
          log(state, p.name + '随机弃掉 1 张手牌。');
        } else {
          E.helpers.loseResources(state, p, 2);
          log(state, p.name + '失去 2 资源。');
        }
      });
    }
  };

  // 古革哨兵重整强制。
  const enemyBase = sc.hooks.enemyDefeated;
  sc.hooks.enemyDefeated = (state, payload) => {
    if (enemyBase) enemyBase(state, payload);
    if (payload && payload.enemy && payload.enemy.cardId === '06267') {
      state.flags.pnrGhoulSentryDefeated = true;
    }
  };

  E.registerEncounterEffect('tde06247Encounter', (state, card, rng, inv) => {
    const key = card && (card.key || card.id);
    inv = inv || state.inv;
    if (key === '06268') {
      E.helpers.runTestThen(state, 'will', 3, rng, { inv }, (ok) => {
      if (!ok) {
        const over = 1;
        inv.clues = Math.max(0, (inv.clues || 0) - 1);
        log(state, '鲜血的滋味：' + inv.name + '失去 1 个线索（或改为受到伤害）。');
      }
      });
      return;
    }
    if (key === '06269') {
      living(state).forEach((p) => {
        E.helpers.loseResources(state, p, 1);
        const at = state.locations[p.location] || {};
        if (/山谷|深海/.test(String(at.traits || '')) && (p.hand || []).length) {
          p.discard.push(p.hand.shift());
        }
        if (/深海/.test(String(at.traits || ''))) p.actions = Math.max(0, (p.actions || 0) - 1);
      });
      log(state, '夺命猛火掠过山谷与深海。');
      return;
    }
    if (key === '06270') {
      const hasEnemy = (state.enemies || []).some((e) => e.health > 0);
      if (!hasEnemy) {
        damage(state, inv, 1, '被意外伏击');
        horror(state, inv, 1, '被意外伏击');
        return;
      }
      E.helpers.runTestThen(state, 'int', 4, rng, { inv }, (ok) => {
      if (!ok) {
        const nearest = (state.enemies || []).filter((e) => e.health > 0)
          .sort((a, b) => (state.locations[a.location] ? 1 : 0) - (state.locations[b.location] ? 1 : 0))[0];
        if (nearest) {
          nearest.exhausted = false;
          nearest.location = inv.location;
          nearest.engaged = true;
          nearest.engagedWith = [inv.id];
          log(state, nearest.name + '伏击了' + inv.name + '。');
        }
      }
      });
    }
    if (key === '06272') {
      const dhole = (state.enemies || []).find((e) => e.cardId === '06271' && e.health > 0);
      if (dhole) {
        dhole.location = inv.location;
        E.helpers.takeDamage(state, inv, Number(dhole.damage) || 1);
        E.helpers.takeHorror(state, inv, Number(dhole.horror) || 1);
        log(state, '巨噬蠕虫隧道把巨噬蠕虫拖到' + inv.name + '所在地点并攻击。');
      } else {
        state.flags.pnrDholeTunnels = state.flags.pnrDholeTunnels || [];
        state.flags.pnrDholeTunnels.push(inv.location);
        log(state, '一条巨噬蠕虫隧道附着在' + (state.locations[inv.location] ? state.locations[inv.location].name : inv.location) + '。');
      }
      return;
    }
    if (key === '06274') {
      const diff = 2 + (Number(state.flags.pnrDamage) || 0);
      E.helpers.runTestThen(state, 'will', diff, rng, { inv }, (ok) => {
      if (!ok) {
        damage(state, inv, 1, '阿特拉克·纳克亚的阴影，');
        horror(state, inv, 1, '阿特拉克·纳克亚的阴影，');
      }
      });
    }
  });

  // 官方 06251 是 06250 的第一幕替代版本；两版都保留在 actAll 中。
  const altAct = Object.assign({}, sc.act[0], {
    id: '06251', cardId: '06251', label: '第1幕 · 进入地下世界（版本二）',
    text: '强制 - 击败带有线索的敌人后：控制该敌人的所有线索。目标 - 找到理查德·厄普顿·皮克曼。'
  });
  sc.actAll = sc.act.concat([altAct]);
  /* 审计按 _actSpec 识别不在当前幕轨上的替代版本。 */
  sc._actSpec = (sc._actSpec || []).concat([altAct]);
  sc.cardIds = ['06247', '06248', '06249', '06250', '06251', '06252', '06253', '06254', '06254b', '06255', '06255b', '06256', '06256b', '06257', '06257b', '06258', '06258b', '06259', '06259b', '06260', '06260b', '06261', '06261b', '06262', '06262b', '06263', '06263b', '06264', '06264b', '06265', '06265b', '06267', '06268', '06269', '06270', '06271', '06272', '06273', '06274', '06275'];
  sc.next = 'oa_06286';
  if (E.SCENARIOS.oa_06206) E.SCENARIOS.oa_06206.next = 'oa_06247';
})();
