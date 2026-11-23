/* 诡镇奇谈 · TDE 06286《神居之所 / Where the Gods Dwell》
 * 官方 2-C 后段：冷原 -> 冷原隐修院 -> 缟玛瑙大门 -> 卡达斯高塔 -> 奈亚拉托提普真形。
 */
(function () {
  const E = window.ArkhamEngine;
  if (!E) return;
  const T = window.ArkhamTdeCards || {};
  if (E.registerScenarioCards) E.registerScenarioCards(T.cards || {});
  const TOWERS = ['06300', '06301', '06302', '06303', '06304', '06305'];
  const NYAR = ['06306', '06307', '06308', '06309', '06310'];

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
  function place(state, ids, reveal) {
    ids.forEach((id) => {
      const l = state.locations[id];
      if (!l) return;
      l.inPlay = true;
      if (reveal) l.revealed = true;
      l.clues = Number(l.clues || 0);
    });
  }
  function refillTowers(state) {
    TOWERS.forEach((id) => {
      const l = state.locations[id];
      if (!l) return;
      l.inPlay = true;
      l.clues = Number(l.clueValue || l.baseClues || l.clues || 1);
    });
    log(state, '每座被遗忘的高塔重新布满线索。');
  }
  function privateCards(inv) { return inv.privateCards || (inv.privateCards = []); }
  function nyarVictory(state) { return Number(state.flags.tdeNyarVictory) || 0; }
  function trueBoss(state) { return (state.enemies || []).find((e) => e.cardId === 'tdeNyarTrue' && e.health > 0); }
  function revealNyar(state, inv) {
    const cards = privateCards(inv);
    if (!cards.length) return null;
    const card = cards.shift();
    if (!state.flags.tdeNyarRevealed) {
      state.flags.tdeNyarRevealed = 1;
      log(state, inv.name + '揭示了手中的奈亚拉托提普。');
    }
    return card;
  }
  function nyarAttack(state, inv, card, times) {
    const n = Math.max(1, Number(times) || 1);
    const dmg = Number(card.damage) || 1;
    const hor = Number(card.horror) || 1;
    for (let i = 0; i < n; i++) {
      E.helpers.takeDamage(state, inv, dmg);
      E.helpers.takeHorror(state, inv, hor);
    }
    log(state, card.name + '攻击' + inv.name + ' ' + n + ' 次。');
  }
  function refillPrivate(state) {
    living(state).forEach((p) => {
      if (!privateCards(p).length) {
        const id = NYAR[Math.floor(Math.random() * NYAR.length)];
        privateCards(p).push({ id: id, name: '奈亚拉托提普', fight: 3, evade: 3, health: 3, damage: 1, horror: 1 });
      }
    });
  }

  const sc = E.defineScenario({
    key: 'oa_06286',
    scenarioId: '06286',
    name: '神居之所',
    subtitle: 'Where the Gods Dwell',
    chapter: 'Where the Gods Dwell',
    campaign: 'The Dream-Eaters · 官方剧本',
    fidelity: 'manual',
    order: 7,
    xp: 4,
    start: '06295',
    startLabel: '进入冷原',
    map: '06295>06296,06297;06297>06298;06298>06299;06299>06300,06301,06302,06303,06304,06305',
    how: '穿越冷原，揭开冷原隐修院；在缟玛瑙大门证明卡达斯存在；进入卡达斯，从六座高塔中揭露奈亚拉托提普的真形。',
    intro: '你来到冷原，一片冰封雪裹的不毛之地。某个存在正嘲笑着你，侵蚀着你的内心。',
    locations: {
      '06295': { id: '06295', clues: 1, shroud: 3, traits: '冷原', text: '强制 - 敌人试图生成在无人地点但场上没有无人地点时：改为生成在此。' },
      '06296': { id: '06296', clues: 1, shroud: 2, traits: '冷原', inPlay: false, text: '强制 - 调查冰封荒土时揭示骷髅/邪教徒/石板/旧日/自动失败：受1伤害或失去1行动。' },
      '06297': { id: '06297', clues: 2, shroud: 3, traits: '冷原', inPlay: false, text: '快速：位于此地的调查员共同花费1/人线索：记住“靠近了祭司”。', ability: { label: '靠近祭司（共同花费 1/人 线索）', cost: 0, use: (state, inv) => {
        if (!groupPay(state, '06297', pc(state))) return { ok: false, msg: '线索不足' };
        state.flags.tdePriestApproached = true;
        log(state, '你们靠近了讲坛上的高阶祭司。');
        return { text: '记住了“靠近了祭司”' };
      } } },
      '06298': { id: '06298', clues: 12, shroud: 1, traits: '冷原. 卡达斯', inPlay: false, text: '隐藏值+1/人。揭示后：剧本日志每记录一次“卡达斯的证据”，移除1个线索。' },
      '06299': { id: '06299', clues: 0, shroud: 3, traits: '卡达斯', inPlay: false, text: '行动：选择你所在地点的另一位调查员，将你手中一张隐私卡牌加入其手牌。', ability: { label: '传递一张隐私卡牌', cost: 1, use: (state, inv) => {
        const other = here(state, '06299').find((p) => p.id !== inv.id);
        if (!other || !privateCards(inv).length) return { ok: false, msg: '没有可传递的隐私卡牌或目标' };
        const card = privateCards(inv).pop();
        privateCards(other).push(card);
        log(state, inv.name + '把一张隐私卡牌交给了' + other.name + '。');
        return { text: '隐私卡牌已传递' };
      } } },
      '06300': { id: '06300', clues: 1, shroud: 5, traits: '卡达斯', inPlay: false, text: '不能使用本地点行动，除非另一张卡牌允许。行动：调查，隐藏值等于奈亚拉托提普印刷生命值。' },
      '06301': { id: '06301', clues: 1, shroud: 2, traits: '卡达斯', inPlay: false, text: '行动：攻击，使用意志而非武力。' },
      '06302': { id: '06302', clues: 1, shroud: 2, traits: '卡达斯', inPlay: false, text: '行动：躲避，使用智力而非敏捷。' },
      '06303': { id: '06303', clues: 1, shroud: 3, traits: '卡达斯', inPlay: false, text: '行动：攻击。' },
      '06304': { id: '06304', clues: 1, shroud: 3, traits: '卡达斯', inPlay: false, text: '行动：躲避。' },
      '06305': { id: '06305', clues: 1, shroud: 4, traits: '卡达斯', inPlay: false, text: '行动：检定意志(X)，X为奈亚拉托提普印刷生命值。' }
    },
    act: [
      { id: '06290', clues: 2, onAdvance: [{ place: '06297' }, { spawn: { enemy: '06311', at: '06297' } }] },
      { id: '06291', clues: 0, requiresFlag: 'tdePriestDefeated', requiresText: '击败不可描述的高阶祭司',
        action: { label: '打晕祭司（需要“靠近了祭司”，并花费 1/人 线索）', cost: 0, can: (state) => !state.flags.tdePriestKnocked ? true : '已经打晕过祭司',
          use: (state, inv) => {
            if (!state.flags.tdePriestApproached) return { ok: false, msg: '必须先靠近祭司' };
            if (!groupPay(state, '06297', pc(state))) return { ok: false, msg: '需要共同花费 ' + pc(state) + ' 个线索' };
            state.flags.tdePriestKnocked = true;
            const priest = (state.enemies || []).find((e) => e.cardId === '06311' && e.health > 0);
            if (priest) { priest.fight = Math.max(0, (Number(priest.fight) || 0) - 3); priest.knocked = true; }
            log(state, '你们趁祭司不备将其打晕，它的攻击值降低 3。');
            return { text: '祭司被打晕' };
          } },
        onAdvance: [{ place: '06298' }] },
      { id: '06292', clues: 0, enter: '06298', enterAll: true, autoAdvance: { custom: (state) => living(state).length > 0 && living(state).every((p) => p.location === '06298') && (Number(state.locations['06298'].clues) || 0) <= 0 },
        onAdvance: [{ place: ['06299'].concat(TOWERS), reveal: ['06299'].concat(TOWERS) }, { eachInvestigator: [{ discardAllClues: true }] }] },
      { id: '06293', clues: 0, action: { label: '查看遭遇牌库顶 3 张，取走隐私卡（花费 1 线索）', cost: 0, use: (state, inv) => {
        if ((inv.clues || 0) < 1) return { ok: false, msg: '需要 1 个线索' };
        inv.clues -= 1;
        refillPrivate(state);
        log(state, inv.name + '从遭遇牌库顶取走一张隐私卡牌。');
        return { text: '获得一张隐私卡牌' };
      } }, autoAdvance: { custom: (state) => nyarVictory(state) >= pc(state) + 1 },
        resolutionByFlag: null },
      { id: '06294', clues: 0, resolution: 'R2', resolutionTitle: '结局2 · 食梦者' }
    ],
    agenda: [
      { id: '06287', doom: 7, label: '议程1 · 混沌之眼' },
      { id: '06288', doom: 5, label: '议程2 · 混沌之形' },
      { id: '06289', doom: 5, label: '议程3 · 混沌化身', resolution: 'R3' }
    ],
    enemies: {
      '06306': { card: '06306', name: '奈亚拉托提普', fight: 5, evade: 2, health: 5, damage: 1, horror: 1, traits: '古神. 精英', hunter: true, victory: 0, text: '险境。隐私。猎手。' },
      '06307': { card: '06307', name: '奈亚拉托提普', fight: 4, evade: 3, health: 3, damage: 1, horror: 0, traits: '古神. 精英', retaliate: true, text: '险境。隐私。反击。' },
      '06308': { card: '06308', name: '奈亚拉托提普', fight: 3, evade: 4, health: 4, damage: 0, horror: 1, traits: '古神. 精英', alert: true, text: '险境。隐私。警戒。' },
      '06309': { card: '06309', name: '奈亚拉托提普', fight: 2, evade: 5, health: 6, damage: 1, horror: 0, traits: '古神. 精英', hunter: true, text: '险境。隐私。猎手。' },
      '06310': { card: '06310', name: '奈亚拉托提普', fight: 3, evade: 3, health: 7, damage: 1, horror: 1, traits: '古神. 精英', massive: true, text: '险境。隐私。庞大。' },
      '06311': { card: '06311', name: '不可描述的高阶祭司', fight: 5, evade: 3, health: 3, damage: 1, horror: 1, traits: '怪物. 异教徒. 化身. 精英', alert: true, massive: true, retaliate: true, text: '警戒。庞大。反击。不能进行趁乱攻击。快速：花费1/人线索记住“打晕了祭司”。' },
      '06312': { card: '06312', name: '荒土蠕虫', fight: 6, evade: 2, health: 6, damage: 2, horror: 1, traits: '怪物', hunter: true, text: '生成 - 冰封荒土或大礼堂。猎物 - 敏捷最低。猎手。' },
      '06313': { card: '06313', name: '无面欺诈者', fight: 3, evade: 3, health: 4, damage: 0, horror: 2, traits: '怪物. 异教徒. 仆从', hunter: true, text: '猎物 - 手牌最多。猎手。' },
      'tdeNyarTrue': { card: 'tdeNyarTrue', name: '奈亚拉托提普的真形', fight: 5, evade: 5, health: 20, damage: 3, horror: 3, traits: '古神. 精英', massive: true, boss: true, victory: 5, text: '真形。生命值等于胜利区所有奈亚拉托提普生命之和，减去调查员共同拥有的线索。' }
    },
    encounters: [
      { key: '06314', effect: 'tde06286Encounter' },
      { key: '06315', effect: 'tde06286Encounter' },
      { key: '06316', effect: 'tde06286Encounter' },
      { key: '06317', effect: 'tde06286Encounter' },
      { key: '06318', effect: 'tde06286Encounter' },
      { key: '06319', effect: 'tde06286Encounter' },
      { key: '06320', effect: 'tde06286Encounter' },
      { key: '06321', effect: 'tde06286Encounter' },
      { key: '06322', effect: 'tde06286Encounter' },
      { key: '06312' },
      { key: '06313' }
    ],
    resolutions: {
      R1: { result: 'lose', text: '没有黑猫的真相与银钥匙，你无法揭露奈亚拉托提普的真形。你被困在它的梦境里。', flags: { tdeGodsR1: true } },
      R2: { result: 'win', text: '奈亚拉托提普的真形倒下，幻梦境与清醒世界的梦重新分离。', flags: { tdeNyarDefeated: true, tdeDreamCompleted: true } },
      R3: { result: 'lose', text: '混沌化身吞没了所有调查员。你们发疯了。', flags: { tdeGodsMadness: true } }
    },
    winText: '你们击败了奈亚拉托提普的真形。',
    loseText: '你们被困在奈亚拉托提普的梦中。'
  });

  // 高塔行动：揭露手中的奈亚拉托提普，成功入胜利区，失败攻击并洗回遭遇牌库。
  TOWERS.forEach((id, i) => {
    const stat = ['int', 'will', 'int', 'combat', 'agi', 'will'][i];
    const l = sc.locations[id];
    const ability = {
      label: '揭示奈亚拉托提普（' + ({ int: '智力', will: '意志', combat: '武力', agi: '敏捷' }[stat]) + '）',
      cost: 1,
      use: (state, inv) => {
        const card = revealNyar(state, inv);
        if (!card) return { ok: false, msg: '手中没有奈亚拉托提普' };
        let diff = 3;
        if (id === '06300') diff = Number(card.health) || 3;
        if (id === '06305') diff = Number(card.health) || 3;
        return E.helpers.runTestThen(state, stat, diff, Math.random, { inv }, (ok) => {
        if (ok) {
          state.victoryDisplay = state.victoryDisplay || [];
          state.victoryDisplay.push(card.id || '06306');
          state.flags.tdeNyarVictory = nyarVictory(state) + 1;
          log(state, inv.name + '将一张奈亚拉托提普加入胜利区（' + nyarVictory(state) + '）。');
          if (state.act.stage === 4 && nyarVictory(state) >= pc(state) + 1) E.helpers.advanceAct(state);
          return { text: '奈亚拉托提普被加入胜利区' };
        }
        nyarAttack(state, inv, card, 1);
        state.encounter.deck.push({ key: card.id || '06306', name: '奈亚拉托提普' });
        return { text: '检定失败，奈亚拉托提普攻击你并回到遭遇牌库' };
        });
      }
    };
    l.ability = ability;
    sc.locationAbilities = sc.locationAbilities || {};
    sc.locationAbilities[id] = ability;
  });

  // 开局：冷原隐修院、缟玛瑙大门、大礼堂与高塔都在场外；默认拥有黑猫真相与银钥匙。
  sc.hooks.setup = (function (base) {
    return function (state, payload) {
      if (base) base(state, payload);
      state.flags.tdeKadathEvidence = Number(state.flags.tdeKadathEvidence) || 2;
      state.flags.tdeBlackCatTruth = state.flags.tdeBlackCatTruth !== false;
      state.flags.tdeSilverKey = state.flags.tdeSilverKey !== false;
      state.flags.tdeNoTrueForm = !(state.flags.tdeBlackCatTruth && state.flags.tdeSilverKey);
      state.locations['06298'].clues = Math.max(0, 12 - 2 * (Number(state.flags.tdeKadathEvidence) || 0) - 4);
      ['06297', '06298', '06299'].concat(TOWERS).forEach((id) => { state.locations[id].inPlay = false; state.locations[id].revealed = false; });
      living(state).forEach((p, i) => {
        p.privateCards = [
          { id: NYAR[i % NYAR.length], name: '奈亚拉托提普', fight: 3, evade: 3, health: 3, damage: 1, horror: 1 },
          { id: NYAR[(i + 1) % NYAR.length], name: '奈亚拉托提普', fight: 4, evade: 2, health: 4, damage: 1, horror: 1 }
        ];
      });
    };
  })(sc.hooks.setup);

  // 幕推进：第一幕后放隐修院并生成祭司；第二幕后放缟玛瑙大门；第三幕后放大礼堂与高塔。
  const actBase = sc.hooks.actAdvanced;
  sc.hooks.actAdvanced = (state, payload) => {
    if (payload && payload.from === 4 && state.flags.tdeNoTrueForm) {
      state.pendingResolution = {
        id: 'oa_06286-act4-r1', title: '结局1 · 被困梦中',
        text: '没有黑猫的真相与银钥匙，你无法揭露奈亚拉托提普的真形。',
        choices: ['R1']
      };
      state.actAdvanceOverride = { ok: true, state: state };
      return;
    }
    if (actBase) actBase(state, payload);
    if (!payload) return;
    if (payload.stage === 2) {
      place(state, ['06297'], true);
      if (!(state.enemies || []).some((e) => e.cardId === '06311')) {
        const e = E.helpers.spawnEnemy(state, '06311', '06297');
        if (e) log(state, '不可描述的高阶祭司坐在冷原隐修院的讲坛上。');
      }
    }
    if (payload.stage === 3) {
      place(state, ['06298'], true);
      log(state, '缟玛瑙大门出现在冷原尽头。');
    }
    if (payload.stage === 4) {
      place(state, ['06299'].concat(TOWERS), true);
      refillTowers(state);
      log(state, '你们进入卡达斯，大礼堂与六座被遗忘的高塔进入游戏。');
    }
    if (payload.stage === 5) {
      spawnTrueForm(state);
    }
  };

  function spawnTrueForm(state) {
    if (trueBoss(state)) return;
    const e = E.helpers.spawnEnemy(state, 'tdeNyarTrue', '06299');
    if (!e) return;
    const totalClues = living(state).reduce((n, p) => n + (Number(p.clues) || 0), 0);
    const totalHealth = 5 + 3 * Math.max(1, nyarVictory(state) - 1);
    e.health = Math.max(1, totalHealth - totalClues);
    e.maxHealth = e.health;
    log(state, '奈亚拉托提普的真形在大礼堂成形，共同线索让它少 ' + totalClues + ' 点生命。');
  }

  // 祭司被击败 -> 第二幕推进；真形被击败 -> 第五幕结局。
  const enemyBase = sc.hooks.enemyDefeated;
  sc.hooks.enemyDefeated = (state, payload) => {
    if (enemyBase) enemyBase(state, payload);
    const e = payload && payload.enemy;
    if (!e) return;
    if (e.cardId === '06311') {
      state.flags.tdePriestDefeated = true;
      if (state.act.stage === 2) E.helpers.advanceAct(state);
    }
    if (e.cardId === 'tdeNyarTrue' && state.act.stage === 5) E.helpers.advanceAct(state);
  };

  // 议程：第四幕时重新布满高塔并让手中的奈亚拉托提普攻击。
  const agendaBase = sc.hooks.agendaAdvanced;
  sc.hooks.agendaAdvanced = (state, payload) => {
    if (agendaBase) agendaBase(state, payload);
    if (!payload || payload.loop) return;
    if (state.act.stage === 4) {
      refillTowers(state);
      living(state).forEach((p) => {
        const cards = privateCards(p);
        if (!cards.length) {
          E.helpers.takeDamage(state, p, 1);
          log(state, p.name + '没有揭示奈亚拉托提普，受到 1 点伤害。');
          return;
        }
        const card = cards.pop();
        nyarAttack(state, p, card, 1);
        state.encounter.deck.push({ key: card.id, name: card.name });
      });
    }
  };

  // 高塔/大厅调查结果与遭遇效果。
  E.registerEncounterEffect('tde06286Encounter', (state, card, rng, inv) => {
    const key = card && (card.key || card.id);
    inv = inv || state.inv;
    if (/^0631[4-7]$/.test(key)) {
      const idx = Number(key.slice(-1)) - 4;
      privateCards(inv).push({ id: NYAR[idx % NYAR.length], name: '奈亚拉托提普', fight: 3, evade: 3, health: 3, damage: 1, horror: 1 });
      log(state, inv.name + '秘密获得一张奈亚拉托提普。');
      return;
    }
    if (key === '06318') {
      const cards = privateCards(inv);
      while (cards.length) {
        const c = cards.pop();
        nyarAttack(state, inv, c, 1);
        state.encounter.deck.push({ key: c.id, name: c.name });
      }
      return;
    }
    if (key === '06319' || key === '06320' || key === '06321') {
      inv.privateLimit = true;
      log(state, inv.name + '每轮不能投入超过 1 张卡牌。');
      return;
    }
    if (key === '06322') {
      E.helpers.runTestThen(state, 'will', 3, rng, { inv }, (ok) => {
      if (!ok) {
        living(state).forEach((p) => {
          for (let i = 0; i < 2 && (p.hand || []).length; i++) p.discard.push(p.hand.pop());
        });
      }
      });
    }
  });

  // 让 06286 的卡面事实覆盖全部官方编号。
  sc.actAll = sc.act.slice();
  sc.cardIds = ['06286', '06287', '06288', '06289', '06290', '06291', '06292', '06293', '06294', '06295', '06296', '06297', '06298', '06299', '06300', '06301', '06302', '06303', '06304', '06305', '06306', '06307', '06308', '06309', '06310', '06311', '06312', '06313', '06314', '06315', '06316', '06317', '06318', '06319', '06320', '06321', '06322'];
  sc.next = 'oa_06333';
})();
