/* 诡镇奇谈 · TDE 06333《编织宇宙 / Weaver of the Cosmos》
 * 官方 2-D 终章：巨网 -> 阿特拉克·纳克亚。
 */
(function () {
  const E = window.ArkhamEngine;
  if (!E) return;
  const T = window.ArkhamTdeCards || {};
  if (E.registerScenarioCards) E.registerScenarioCards(T.cards || {});
  const LOCS = ['06340', '06341', '06342', '06343', '06344', '06345'];
  const LEG_KEYS = ['06347', '06348', '06349', '06350'];
  const OPPOSITE = { '06340': '06342', '06341': '06343', '06342': '06344', '06343': '06345', '06344': '06340', '06345': '06341' };
  const LEG_FLAGS = ['tdeLegN', 'tdeLegE', 'tdeLegS', 'tdeLegW'];

  function living(state) { return E.helpers.livingPlayers(state); }
  function pc(state) { return Math.max(1, living(state).length); }
  function log(state, text) { E.helpers.log(state, text); }
  function spawn(state, key, loc, n) {
    for (let i = 0; i < (n || 1); i++) {
      const e = E.helpers.spawnEnemy(state, key, loc);
      if (e) log(state, e.name + '出现在' + (state.locations[loc] ? state.locations[loc].name : loc) + '。');
    }
  }
  function legCount(state) { return LEG_FLAGS.filter((k) => state.flags[k]).length; }
  function boss(state) { return (state.enemies || []).find((e) => e.cardId === '06346' && e.health > 0); }
  function moveBossClockwise(state, x) {
    const e = boss(state);
    if (!e) return;
    for (let i = 0; i < Math.max(0, x); i++) {
      const idx = LOCS.indexOf(e.location);
      e.location = LOCS[(idx + 1) % LOCS.length];
    }
    log(state, e.name + '沿巨网顺时针移动 ' + Math.max(0, x) + ' 次。');
  }

  const sc = E.defineScenario({
    key: 'oa_06333',
    scenarioId: '06333',
    name: '编织宇宙',
    subtitle: 'Weaver of the Cosmos',
    chapter: 'Weaver of the Cosmos',
    campaign: 'The Dream-Eaters · 官方剧本',
    fidelity: 'manual',
    order: 8,
    xp: 4,
    start: '06340',
    startLabel: '进入巨网',
    map: '06340>06341,06345;06341>06342;06342>06343;06343>06344;06344>06345;06345>06340',
    how: '六面巨网组成环，每处与上下相邻；第一幕全员抵达最下方并共同花费线索，第二幕击败四条蛛腿，第三幕击败阿特拉克·纳克亚。',
    intro: '你不在幻梦境，也不在清醒世界。脚下是发光的丝线，头顶是仍在呼吸的宇宙。',
    locations: {
      '06340': { id: '06340', clues: 1, shroud: 5, traits: '异界. 异次元', text: '强制 - 本地点揭示后：在其上放置1个毁灭标记。' },
      '06341': { id: '06341', clues: 1, shroud: 4, traits: '异界. 异次元', text: '强制 - 你进入本地点后：检定意志(3)。失败则放置1个毁灭标记，或每低1点弃1张手牌。', onEnter: [{ test: { stat: 'will', difficulty: 3, onFail: [{ doom: 1 }, { discardHand: 1 }] } }] },
      '06342': { id: '06342', clues: 2, shroud: 2, traits: '异界. 异次元', text: '强制 - 调查阶段结束时，如果本地点有调查员：放置1个毁灭标记。' },
      '06343': { id: '06343', clues: 1, shroud: 4, traits: '异界. 异次元', text: '强制 - 你进入本地点后：检定敏捷(3)。失败则放置1个毁灭标记，或每低1点失去1个行动。', onEnter: [{ test: { stat: 'agi', difficulty: 3, onFail: [{ doom: 1 }, { action: -1 }] } }] },
      '06344': { id: '06344', clues: 2, shroud: 3, traits: '异界. 异次元', text: '行动：若当前场景不是场景1，且本地点线索不超过每调查员1个：移动到正对面的地点。', ability: {
        label: '移动到正对面的地点', cost: 0,
        use: (state, inv, loc) => {
          if (state.act.stage === 1) return { ok: false, msg: '场景1不能使用' };
          const need = 1 * pc(state);
          if ((Number(loc.clues) || 0) > need) return { ok: false, msg: '本地点线索过多' };
          inv.location = OPPOSITE[loc.id] || loc.id;
          log(state, inv.name + '穿过巨网，来到' + state.locations[inv.location].name + '。');
          return { text: '移动到正对面的巨网' };
        }
      } },
      '06345': { id: '06345', clues: 1, shroud: 1, traits: '异界. 异次元', text: '调查本地点时，额外支付1个行动或放置1个毁灭标记。' }
    },
    act: [
      {
        id: '06337', clues: 3, cluesPerInvestigator: true, groupClues: true, groupAt: '06342',
        enter: '06342', enterAll: true, payAtEnter: true,
        onAdvance: [
          { flag: 'tdeBridgePaid', value: true },
          { spawn: { enemy: '06347', at: '06341' } },
          { spawn: { enemy: '06348', at: '06342' } },
          { spawn: { enemy: '06349', at: '06343' } },
          { spawn: { enemy: '06350', at: '06344' } }
        ]
      },
      {
        id: '06338', clues: 0, requiresFlag: 'tdeLegsFour', requiresText: '击败四条阿特拉克·纳克亚之腿，才能推进',
        action: { label: '花费 1 个线索：对所在地点的古神造成 3 点伤害', cost: 0, use: (state, inv, cur, rng) => {
          if ((inv.clues || 0) < 1) return { ok: false, msg: '需要 1 个线索' };
          const e = (state.enemies || []).find((x) => x.health > 0 && x.location === inv.location && /古神/.test(String(x.traits || '')));
          if (!e) return { ok: false, msg: '这里没有古神敌人' };
          inv.clues -= 1;
          E.helpers.damageEnemy(state, e, 3);
          return { text: e.name + ' 受到 3 点伤害' };
        } },
        autoAdvance: { custom: (state) => legCount(state) >= 4 }
      },
      {
        id: '06339', clues: 0, resolution: 'R1', resolutionTitle: '结局1 · 蛛网断裂',
        action: { label: '花费 1 个线索：对所在地点的古神造成 3 点伤害', cost: 0, use: (state, inv) => {
          if ((inv.clues || 0) < 1) return { ok: false, msg: '需要 1 个线索' };
          const e = (state.enemies || []).find((x) => x.health > 0 && x.location === inv.location && /古神/.test(String(x.traits || '')));
          if (!e) return { ok: false, msg: '这里没有古神敌人' };
          inv.clues -= 1;
          E.helpers.damageEnemy(state, e, 3);
          return { text: e.name + ' 受到 3 点伤害' };
        } }
      }
    ],
    agenda: [
      { id: '06334', doom: 7, label: '议程1 · 蛛网桥梁' },
      { id: '06335', doom: 9, label: '议程2 · 曲折道路' },
      { id: '06336', doom: 11, label: '议程3 · 现实交织', resolution: 'R2' }
    ],
    enemies: {
      '06346': { card: '06346', name: '阿特拉克·纳克亚', fight: 4, evade: 4, health: 8, damage: 2, horror: 2, traits: '古神. 蜘蛛. 精英', massive: true, boss: true, victory: 5, text: '庞大。离开地点时若无人则放1毁灭，否则攻击该地点每位调查员；被躲避后不横置，改为本轮不能攻击所选调查员。' },
      '06347': { card: '06347', name: '阿特拉克·纳克亚之腿', fight: -2, evade: 3, health: 3, damage: 1, horror: 1, traits: '古神. 蜘蛛. 精英', massive: true, victory: 1, text: '庞大。不能进行趁乱攻击。X为本地点隐藏值。' },
      '06348': { card: '06347', name: '阿特拉克·纳克亚之腿', fight: -2, evade: 3, health: 3, damage: 1, horror: 1, traits: '古神. 蜘蛛. 精英', massive: true, victory: 1, text: '庞大。不能进行趁乱攻击。X为本地点隐藏值。' },
      '06349': { card: '06347', name: '阿特拉克·纳克亚之腿', fight: -2, evade: 3, health: 3, damage: 1, horror: 1, traits: '古神. 蜘蛛. 精英', massive: true, victory: 1, text: '庞大。不能进行趁乱攻击。X为本地点隐藏值。' },
      '06350': { card: '06347', name: '阿特拉克·纳克亚之腿', fight: -2, evade: 3, health: 3, damage: 1, horror: 1, traits: '古神. 蜘蛛. 精英', massive: true, victory: 1, text: '庞大。不能进行趁乱攻击。X为本地点隐藏值。' },
      '06351': { card: '06351', name: '织网者', fight: 2, evade: 2, health: 2, damage: 1, horror: 1, traits: '怪物. 蜘蛛', text: '生成 - 任意无人地点。冷漠。轮末若重整：所在地点放1毁灭。' }
    },
    encounters: [
      { key: '06352', effect: 'tde06333Encounter' },
      { key: '06353', effect: 'tde06333Encounter' },
      { key: '06354', effect: 'tde06333Encounter' },
      { key: '06351', name: '织网者', text: '生成 - 任意无人地点。冷漠。轮末若重整：所在地点放1毁灭。' }
    ],
    resolutions: {
      R1: { result: 'win', text: '阿特拉克·纳克亚的躯体从巨网中央坠落，现实重新合拢。你们从宇宙的边缘醒来。', flags: { tdeWeaverDefeated: true } },
      R2: { result: 'lose', text: '丝线收紧，现实被彻底织入蛛网。你们成为阿特拉克·纳克亚的一部分。', flags: { tdeWeaverAscended: true } }
    },
    winText: '你们斩断了编织宇宙的蛛网。',
    loseText: '现实被蛛网彻底覆盖。'
  });

  // 议程阈值 +2[per_investigator]，推进时不清理地点毁灭。
  sc.hooks.setup = (function (base) {
    return function (state, payload) {
      if (base) base(state, payload);
      state.agenda.max = Number(state.agenda.max || 0) + 2 * pc(state);
      state.flags.tdeWebKeepDoom = true;
    };
  })(sc.hooks.setup);

  const agendaBase = sc.hooks.agendaAdvanced;
  sc.hooks.agendaAdvanced = (state, payload) => {
    if (agendaBase) agendaBase(state, payload);
    const stage = Number(state.agenda.stage) || 1;
    const baseDoom = [7, 9, 11][Math.max(0, stage - 1)] || 11;
    state.agenda.max = baseDoom + 2 * pc(state);
    if (payload && payload.loop) return;
  };

  // 四条蛛腿进入胜利区；第四条的击败触发第二幕推进。
  const enemyBase = sc.hooks.enemyDefeated;
  sc.hooks.enemyDefeated = (state, payload) => {
    if (enemyBase) enemyBase(state, payload);
    const e = payload && payload.enemy;
    if (!e) return;
    const idx = LEG_KEYS.indexOf(e.key || e.cardId);
    if (idx >= 0) state.flags[LEG_FLAGS[idx]] = true;
    if (state.act.stage === 2 && legCount(state) >= 4) {
      state.flags.tdeLegsFour = true;
      E.helpers.advanceAct(state);
    }
    if (e.cardId === '06346' && state.act.stage === 3) {
      E.helpers.advanceAct(state);
    }
  };

  // 第二幕翻面：中央卡翻成敌人，放在毁灭最多的地点。
  const actBase = sc.hooks.actAdvanced;
  sc.hooks.actAdvanced = (state, payload) => {
    if (actBase) actBase(state, payload);
    if (payload && payload.stage === 3 && !boss(state)) {
      const pool = Object.keys(state.locations).filter((k) => state.locations[k].inPlay !== false);
      pool.sort((a, b) => (Number(state.locations[b].doom) || 0) - (Number(state.locations[a].doom) || 0));
      spawn(state, '06346', pool[0], 1);
      const b = boss(state);
      if (b) {
        const total = living(state).reduce((n, p) => n + (Number(p.clues) || 0), 0);
        b.health = Math.max(1, 8 - total);
        b.maxHealth = b.health;
        log(state, '阿特拉克·纳克亚的真身出现，线索让它少 ' + total + ' 点生命。');
      }
    }
  };

  // 神话阶段：负修正让 Boss 顺时针移动。
  sc.hooks.mythosStart = (state) => {
    if (!boss(state)) return;
    const token = E.helpers.pickToken(state, Math.random);
    const mod = Number(E.helpers.tokenMod ? E.helpers.tokenMod(token) : 0);
    if (mod < 0) moveBossClockwise(state, -mod);
  };

  E.registerEncounterEffect('tde06333Encounter', (state, card, rng, inv) => {
    const key = card && (card.key || card.id);
    inv = inv || state.inv;
    if (key === '06352') {
      const e = (state.enemies || []).find((x) => x.health > 0 && /古神/.test(String(x.traits || '')));
      if (e) {
        e.damageBonus = (Number(e.damageBonus) || 0) + 1;
        e.horrorBonus = (Number(e.horrorBonus) || 0) + 1;
        log(state, '黑暗中的织网者附属到' + e.name + '。');
      } else {
        spawn(state, '06351', 'random', 1);
      }
      return;
    }
    if (key === '06353') {
      inv.webbed = true;
      inv.agilityPenalty = 1;
      inv.extraMoveLock = true;
      log(state, inv.name + '陷入网中。');
      return;
    }
    if (key === '06354') {
      const spider = (state.enemies || []).find((x) => x.health > 0 && /蜘蛛/.test(String(x.traits || '')));
      if (spider) {
        E.helpers.takeDamage(state, inv, Number(spider.damage) || 1);
        E.helpers.takeHorror(state, inv, Number(spider.horror) || 1);
        log(state, spider.name + '立即攻击' + inv.name + '。');
      } else {
        state.agenda.doom += 1;
        log(state, '蛛网收紧：议程 +1 毁灭。');
      }
    }
  });

  // 保留官方 06337 起始幕在三幕中的完整卡面。
  sc.actAll = sc.act.slice();
  sc.cardIds = ['06337', '06338', '06339', '06334', '06335', '06336', '06340', '06341', '06342', '06343', '06344', '06345', '06346', '06347', '06348', '06349', '06350', '06351', '06352', '06353', '06354'];
})();
