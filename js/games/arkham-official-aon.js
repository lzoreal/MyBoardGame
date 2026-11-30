/* All or Nothing（90011）手工化：斯基德斯的四叶草俱乐部挑战剧本 */
(function () {
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;

  if (!E.INVESTIGATORS.some(function (x) { return x.id === 'skids'; })) {
    E.INVESTIGATORS.push({
      id: 'skids', name: '斯基德斯·奥图尔', role: '前科犯', color: '#b68b2e',
      faction: 'rogue', stats: { will: 2, int: 3, combat: 3, agi: 4, base: 3 }, health: 8, sanity: 6,
      ability: 'skidsParallel',
      abilityText: '快速：花费最多 3 资源，检定基础技能 3，难度等于花费的资源数。成功则获得双倍花费资源。每轮一次。',
      deck: ['revolver', 'knife', 'flashlight', 'ally', 'medkit', 'firstAid', 'dash', 'lucky',
        'insight', 'windfall', 'notes', 'pistol', 'smash', 'vicious', 'calm', 'charm', 'book', 'rosary']
    });
  }

  var s = E.SCENARIOS.oa_90011;
  if (!s) return;

  E.CARDS.aonOnTheLam = {
    type: 'event', name: '逍遥法外', cost: 1, subtype: 'signature', traits: '策略',
    text: '斯基德斯·奥图尔专属。快速。在你的回合开始后打出。直到本轮结束，非[[精英]]敌人不能攻击你。',
    effect: 'aonOnTheLam'
  };
  E.CARDS.aonOnTheLamAdv = {
    type: 'event', name: '逍遥法外（高级）', cost: 0, subtype: 'signature', traits: '策略',
    text: '斯基德斯·奥图尔专属。高级。快速。任意快速窗口打出。直到本轮结束，非[[精英]]敌人不能攻击你；本轮结束时，你可以与所有交战敌人脱离并移动至多2个地点。',
    effect: 'aonOnTheLamAdv'
  };
  E.CARDS.aonHospitalDebts = {
    type: 'treachery', name: '医院债务', subtype: 'weakness', traits: '任务. 弱点',
    text: '显现：把医院债务放进你的威胁区。快速：从你的资源池移动1资源到医院债务上（每轮2次）。强制：游戏结束时若医院债务上少于6资源，本场景少得2经验。'
  };
  E.CARDS.aonHospitalDebtsAdv = {
    type: 'treachery', name: '医院债务（高级）', subtype: 'weakness', traits: '任务. 弱点',
    text: '高级。显现：把医院债务放进你的威胁区。快速：从你的资源池移动1资源到医院债务上（每轮3次）。强制：游戏结束时若医院债务上少于9资源，本场景少得2经验。'
  };
  E.registerCardEffect('aonOnTheLam', function (state, inv) {
    state.effects = state.effects || [];
    state.effects.push({ kind: 'noNonEliteAttack', invId: inv.id, round: state.round, source: '逍遥法外' });
    E.helpers.log(state, '逍遥法外：直到本轮结束，非精英敌人不能攻击' + inv.name + '。');
  });
  E.registerCardEffect('aonOnTheLamAdv', function (state, inv) {
    state.effects = state.effects || [];
    state.effects.push({ kind: 'noNonEliteAttack', invId: inv.id, round: state.round, source: '逍遥法外（高级）' });
    inv.flags = inv.flags || {};
    inv.flags.aonLamAdvRound = state.round;
    E.helpers.log(state, '逍遥法外（高级）：本轮非精英敌人不能攻击；回合末可脱离并移动至多2个地点。');
  });

  var L = {
    start: 'oa_90011_02070', lounge: 'oa_90011_02071', bar: 'oa_90011_02072',
    cardroom: 'oa_90011_02073', hall: 'oa_90011_02074', gallery: 'oa_90011_02075',
    vip: 'oa_90011_02076', alley: 'oa_90011_02077', stage: 'oa_90011_51017'
  };

  function hasAlly(inv) {
    return (inv.hand || []).filter(function (id) { return id === 'ally'; });
  }
  function notifyResourceGained(state, inv, amount) {
    E.helpers.runScenarioHook(state, 'resourceGained', { inv: inv, amount: amount });
  }
  function isAllyCard(id) {
    var c = E.CARDS[id] || {};
    return id === 'ally' || c.ally === true || /盟友|Ally/i.test(String(c.traits || ''))
      || /^老友$/.test(String(c.name || ''));
  }
  function shuffleInto(list, rng) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor((rng || Math.random)() * (i + 1));
      var t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }
  function raiseThreat(inv) {
    return (inv.threats || []).find(function (t) { return t.aonRaiseStakes; });
  }
  function applyRaiseAt(state, inv) {
    if (!raiseThreat(inv)) return;
    refreshRaiseAloof(state);
  }
  function refreshRaiseAloof(state) {
    (state.enemies || []).forEach(function (e) {
      if (e.health <= 0 || String(e.traits || '').indexOf('罪犯') < 0) return;
      if (e.aonBaseAloof === undefined) e.aonBaseAloof = !!e.aloof;
      var suppressed = (state.players || []).some(function (p) {
        return !p.defeated && p.location === e.location && !!raiseThreat(p);
      });
      var next = suppressed ? false : e.aonBaseAloof;
      if (e.aloof !== next) {
        e.aloof = next;
        E.helpers.log(state, '提高赌注：' + e.name + (next ? ' 恢复冷漠。' : ' 不再冷漠。'));
      }
    });
  }
  function engagedRaise(state, e) {
    if (Number(state.act && state.act.stage) < 2) return false;
    return (state.players || []).some(function (p) {
      return !p.defeated && p.location === e.location && !!raiseThreat(p)
        && (e.engagedWith || []).indexOf(p.id) >= 0;
    });
  }
  function queueChoice(state, inv, id, title, options) {    state.pendingChoice = {
      id: id, inv: inv.id, invName: inv.name, title: title, text: '',
      options: options.map(function (o) { return { key: o.key, label: o.label }; }), data: {}
    };
  }

  s.actProgress = function (state) {
    var living = (state.players || []).filter(function (p) { return !p.defeated; });
    if (Number(state.act.stage) === 1) {
      var top = living.reduce(function (n, p) { return Math.max(n, Number(p.resources) || 0); }, 0);
      return { text: '最高资源 ' + top + ' / 15', value: Math.min(top, 15), max: 15 };
    }
    var out = living.filter(function (p) { return p.resigned; }).length;
    return { text: '已撤退 ' + out + ' / ' + living.length, value: out, max: Math.max(1, living.length) };
  };
  s.statusFor = function (state) {
    var lines = [];
    if (Number(state.act.stage) === 1) lines.push('轮末：任一调查员达到 15 资源时推进');
    if (Number(state.act.stage) === 2) lines.push('所有未阵亡调查员撤退后进入 R1');
    return lines;
  };

  s.fidelity = 'manual';
  s.chapter = 'Parallel · 官方剧本';
  s.campaign = 'Parallel · 官方剧本';
  s.name = '破釜沉舟';
  s.subtitle = 'All or Nothing';
  s.order = 900080;
  s.next = null;
  s.boss = null;
  s.winOnFinalAct = false;
  s.xp = 0;
  s.xpOnLose = true;
  s.start = L.start;
  s.startLabel = '进入月下美人';
  s.intro = '你走进月下美人，俱乐部的音乐从后厅传来。今晚，你要把四叶草俱乐部的钱赢走，再活着从后门离开。';
  s.how = '官方挑战剧本：5 个俱乐部地点开局，黑暗走廊揭示后开放 3 处后门；第 1 幕在轮末有人达到 15 资源时推进，第 2 幕所有未阵亡调查员撤退后进入 R1。斯基德斯必须参战。遭遇池使用本剧本、百赌百胜、厄运连连、欧巴尼恩帮、鼠群与午夜面具的诡计。';
  s.chaosBag = ['+1', '0', '0', '-1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto', 'elder_sign'];
  s.tokenRules = {
    skull: function (st) { return -Math.max(1, Number(st.inv.clues) || 0); },
    cultist: function (st) { return (Number(st.inv.resources) || 0) >= 10 ? -4 : -2; },
    tablet: -2, elder_thing: -3
  };
  s.canResign = true;
  s.resignAt = [L.start, L.alley];
  s.resignMark = true;
  s.resignGuardText = '第 1 幕不能撤退';
  s.resignGuard = function (state, inv) {
    if (state.act.stage !== 2) return false;
    var bank = Number(state.flags.aonBanked) || 0;
    bank += Number(inv.resources) || 0;
    state.flags.aonBanked = bank;
    inv.resources = 0;
    if (inv.id === 'skids') state.flags.aonSkidsResigned = true;
    var bonus = bank >= 60 ? 3 : bank >= 50 ? 2 : bank >= 40 ? 1 : 0;
    state.xpAwardOverride = bonus;
    state.flags.aonSkidsNextResources = bank >= 60 ? 6 : bank >= 50 ? 5 : bank >= 40 ? 4 : bank >= 30 ? 3 : bank >= 20 ? 2 : bank >= 10 ? 1 : 0;
    E.helpers.log(state, inv.name + '撤退，把 ' + bank + ' 资源留在第 2 幕上');
    return true;
  };

  s.locations = {};
  function loc(id, cardId, name, clues, shroud, x, y, links, extra) {
    s.locations[id] = Object.assign({
      id: id, cardId: cardId, name: name, clues: clues, shroud: shroud,
      traits: '四叶草俱乐部', x: x, y: y, revealed: false, inPlay: true, links: links
    }, extra || {});
  }
  loc(L.start, '02070', '月下美人', 1, 2, 12, 100, [L.lounge], {
    text: '[action]：<b>撤退</b>。真是一团稀巴烂。'
  });
  loc(L.lounge, '02071', '俱乐部大厅', 0, 2, 32, 100, [L.start, L.bar], {
    text: '场景1时，俱乐部大厅获得：“[action]弃掉你手中一个盟友支援：从供应堆获得2个线索。（每场游戏仅限一次）”'
  });
  loc(L.bar, '02072', '俱乐部酒吧', 0, 3, 32, 68, [L.lounge, L.cardroom, L.stage], {
    text: '场景1时，俱乐部酒吧获得：“[action]花费2资源：从供应堆获得2个线索并抽2张卡牌。记住你‘喝了一杯’。（每场游戏仅限一次）”'
  });
  loc(L.cardroom, '02073', '俱乐部卡牌室', 0, 3, 32, 36, [L.bar, L.hall], {
    text: '场景1时，俱乐部卡牌室获得：“[action]花费2资源：随机揭示一个混乱标记。如果是[elder_sign]则获得2线索和2资源；如果是偶数则获得2线索；否则无事发生。（每场游戏仅限一次）”'
  });
  loc(L.hall, '02074', '黑暗走廊', 0, 4, 56, 20, [L.cardroom, L.gallery, L.vip, L.alley], {
    text: '<b>强制</b> - 在黑暗走廊揭示时：将放在一边的3张后门地点放置入场。'
  });
  loc(L.gallery, '02075', '画廊', 1, 2, 84, 10, [L.hall], {
    victory: 1, inPlay: false,
    text: '<b>强制</b> - 在你调查画廊时技能检定失败后：失去2资源。'
  });
  loc(L.vip, '02076', 'VIP区', 1, 3, 84, 46, [L.hall], {
    victory: 1, inPlay: false, noDrawOnUpkeep: true, noResourceOnUpkeep: true,
    text: '你在VIP区时，你在补给阶段期间不能抽取卡牌或获得资源。'
  });
  loc(L.alley, '02077', '后巷', 1, 1, 84, 82, [L.hall], {
    victory: 1, inPlay: false,
    text: '[action]：<b>撤退</b>。我们能从这儿出去！'
  });
  loc(L.stage, '51017', '俱乐部舞台', 0, 1, 12, 68, [L.bar], {
    inPlay: false, aonStageChips: 0,
    text: '俱乐部酒吧与俱乐部舞台相连。场景1时获得：“[action]花费1资源：把该资源放在俱乐部舞台上。[fast]如果舞台上有每位调查员各1个资源：从供应堆获得每位调查员各1个线索。（团队每场游戏限一次）”'
  });

  s.setup = [
    { op: 'inPlay', cards: [L.start, L.lounge, L.bar, L.cardroom, L.hall], value: true },
    { op: 'inPlay', cards: [L.gallery, L.vip, L.alley], value: false },
    { op: 'spawnEnemy', enemy: 'aonPitBoss', loc: L.lounge }
  ];

  s.act = [
    {
      stage: 1, cardId: '90013', name: '来玩牌吧', label: '第1幕 · 来玩牌吧', clues: 0,
      autoAdvance: { custom: function (state) {
        return (state.players || []).some(function (p) { return !p.defeated && (Number(p.resources) || 0) >= 15; });
      } },
      text: '调查员不能撤退。俱乐部赌场管理员获得冷漠。<b>强制</b> - 每当一个[[罪犯]]敌人被击败：在当前密谋上放置1个毁灭标记。<b>目标</b> - 一轮结束时，如果有一位调查员拥有至少15资源，你必须推进。',
      advanceText: '将放在一边的西尔班·莱利生成在月下美人。每位调查员各生成一张俱乐部保安并与自己交战。'
    },
    {
      stage: 2, cardId: '90014', name: '紧追不放', label: '第2幕 · 紧追不放', clues: 0,
      autoAdvance: { allResigned: true }, resolution: 'R1',
      resolutionTitle: '从后门离开',
      resolutionText: '你带着赢来的钱从后门离开了四叶草俱乐部。',
      text: '所有[[罪犯]]敌人获得猎手和+1生命。<b>强制</b> - 当调查员撤退时，将该调查员拥有的所有资源放在本场景牌上。<b>目标</b> - 尽可能多带点资源然后逃跑。当每位未被击败的调查员都撤退了，推进场景。',
      advanceText: '（→结局1）。'
    }
  ];
  s.actAll = s.act;

  s.agenda = [{
    cardId: '90012', name: '众目睽睽', label: '议程 · 众目睽睽', doom: 11, terminal: true,
    text: '[action]如果你位于俱乐部卡牌室，花费任意数量的线索：你兑现了筹码，每花费1个线索，获得5资源。<b>强制</b> - 如果“倒霉蛋”奥图尔被击败：（→结局2）。',
    backText: '每位没有撤退调查员被击败并承受1点肉体创伤。如果“倒霉蛋”奥图尔已撤退，进入（→结局1）。否则进入（→结局2）。'
  }];

  s.enemies = {
    aonPitBoss: { card: '02078', cardId: '02078', name: '俱乐部赌场管理员', fight: 3, evade: 3, health: 4, damage: 2, horror: 1, hunter: true, preyStat: 'int', victory: 1, elite: true, onClueGained: 'readyEngageAttack', traits: '类人. 罪犯. 精英' },
    aonSiobhan: { card: '90015', cardId: '90015', name: '西尔班·莱利', fight: 5, evade: 2, health: 6, damage: 1, horror: 1, victory: 1, elite: true, engageResourceLossPer: 5, traits: '类人. 罪犯. 精英' },
    aonBouncer: { card: '90016', cardId: '90016', name: '俱乐部保安', fight: 1, evade: 1, health: 3, damage: 2, horror: 0, victory: 0, traits: '类人. 罪犯', actionAbility: { label: '花费3资源谈判（智力2）', cost: 1, type: 'bribeBouncer', stat: 'int', difficulty: 2 } },
    aonThug: { card: '02097', cardId: '02097', name: '欧巴尼恩暴徒', fight: 4, evade: 2, health: 2, damage: 2, horror: 0, victory: 0, traits: '类人. 罪犯' },
    aonMobster: { card: '02098', cardId: '02098', name: '匪徒', fight: 2, evade: 2, health: 2, damage: 1, horror: 0, victory: 0, retaliate: true, traits: '类人. 罪犯' },
    aonRats: { card: '01159', cardId: '01159', name: '鼠群', fight: 1, evade: 3, health: 1, damage: 1, horror: 0, victory: 0, hunter: true, traits: '生物' }
  };
  Object.keys(s.enemies).forEach(function (k) { E.ENEMIES[k] = s.enemies[k]; });
  function addCriminalDoom(state) { E.helpers.addDoom(state, 1); }

  function buffCriminal(state, e) {
    if (!e || e.health <= 0 || String(e.traits || '').indexOf('罪犯') < 0) return;
    if (e.aonAct2Buff) return;
    e.aonAct2Buff = true;
    e.maxHealth = (Number(e.maxHealth) || 0) + 1;
    e.health = (Number(e.health) || 0) + 1;
    e.hunter = true;
  }

  s.encounters = [
    { key: '02081', name: '酒里有毒', effect: 'aonBooze' },
    { key: '02081', name: '酒里有毒', effect: 'aonBooze' },
    { key: '02082', name: '引起怀疑', effect: 'aonSuspicion' },
    { key: '02082', name: '引起怀疑', effect: 'aonSuspicion' },
    { key: '02092', name: '厄运缠身', effect: 'aonCursedLuck' },
    { key: '02092', name: '厄运缠身', effect: 'aonCursedLuck' },
    { key: '02092', name: '厄运缠身', effect: 'aonCursedLuck' },
    { key: '02093', name: '扭转命运', effect: 'aonTwistFate' },
    { key: '02093', name: '扭转命运', effect: 'aonTwistFate' },
    { key: '02093', name: '扭转命运', effect: 'aonTwistFate' },
    { key: '02097', name: '欧巴尼恩暴徒', enemy: 'aonThug' },
    { key: '02097', name: '欧巴尼恩暴徒', enemy: 'aonThug' },
    { key: '02098', name: '匪徒', enemy: 'aonMobster' },
    { key: '02098', name: '匪徒', enemy: 'aonMobster' },
    { key: '02099', name: '紧追不舍', effect: 'aonHotPursuit' },
    { key: '02099', name: '紧追不舍', effect: 'aonHotPursuit' },
    { key: '01135', name: '追猎鬼影', effect: 'aonHuntingShadow' },
    { key: '01135', name: '追猎鬼影', effect: 'aonHuntingShadow' },
    { key: '01135', name: '追猎鬼影', effect: 'aonHuntingShadow' },
    { key: '01136', name: '错误指示', effect: 'aonFalseLead' },
    { key: '01136', name: '错误指示', effect: 'aonFalseLead' },
    { key: '01159', name: '鼠群', enemy: 'aonRats' },
    { key: '01159', name: '鼠群', enemy: 'aonRats' },
    { key: '01159', name: '鼠群', enemy: 'aonRats' }
  ];

  /* 重返四叶草可选遭遇组：Caught Cheating ×2、Raise the Stakes ×2 */
  s.optionalEncounters = [
    { key: '51018', name: '作弊被抓', effect: 'aonCaughtCheating' },
    { key: '51018', name: '作弊被抓', effect: 'aonCaughtCheating' },
    { key: '51019', name: '提高赌注', effect: 'aonRaiseStakes' },
    { key: '51019', name: '提高赌注', effect: 'aonRaiseStakes' }
  ];

  E.registerEncounterEffect('aonBooze', function (state, card, rng, inv) {
    var n = 0;
    (state.players || []).forEach(function (p) {
      if (!p.defeated && p.flags && p.flags.aonHadDrink) {
        p.actions = Math.max(0, (Number(p.actions) || 0) - 1);
        n++;
        E.helpers.log(state, '酒里有毒：' + p.name + ' 喝过酒，失去 1 个行动。');
      }
    });
    E.helpers.log(state, '酒里有毒：结算完毕，涌动，再抽 1 张遭遇牌。');
    E.helpers.drawEncounter(state, rng || Math.random, inv);
  });
  E.registerEncounterEffect('aonSuspicion', function (state, card, rng, inv) {
    var n = 0;
    (state.enemies || []).forEach(function (e) {
      if (e.location === inv.location && String(e.traits || '').indexOf('罪犯') >= 0) { e.doom = (Number(e.doom) || 0) + 1; n++; }
    });
    if (n === 0) {
      E.helpers.loseResources(state, inv, 2);
      E.helpers.log(state, '引起怀疑：没有罪犯在场，失去 2 资源。');
    } else {
      E.helpers.log(state, '引起怀疑：' + n + ' 个罪犯敌人各获得 1 个毁灭标记。');
    }
  });
  E.registerEncounterEffect('aonCursedLuck', function (state, card, rng, inv) {
    inv.threats = inv.threats || [];
    inv.nextThreatId = (Number(inv.nextThreatId) || 0) + 1;
    inv.threats.push({
      id: inv.nextThreatId, name: '厄运缠身', text: '你获得 -1 技能值。成功检定且超出难度 1 点或更多后弃掉。',
      noAction: true, noActionLabel: '成功超出1点自动弃', allSkillPenalty: 1, discardOnSuccess: 1
    });
    inv.allSkillPenalty = (Number(inv.allSkillPenalty) || 0) + 1;
    E.helpers.log(state, '厄运缠身：' + inv.name + ' 的所有技能检定 -1。');
  });
  E.registerEncounterEffect('aonTwistFate', function (state, card, rng, inv) {
    var token = E.helpers.pickToken(state, rng || Math.random);
    var text = E.helpers.tokenText(token);
    if (token === 'elder_sign' || Number(token) > 0) {
      E.helpers.log(state, '扭转命运：揭示 ' + text + '，无事发生。');
    } else if (Number.isFinite(Number(token))) {
      E.helpers.takeDamage(state, inv, 1);
      E.helpers.log(state, '扭转命运：揭示 ' + text + '，受到 1 点伤害。');
    } else {
      E.helpers.takeHorror(state, inv, 2);
      E.helpers.log(state, '扭转命运：揭示 ' + text + '，受到 2 点恐惧。');
    }
  });
  E.registerEncounterEffect('aonHuntingShadow', function (state, card, rng, inv) {
    E.helpers.log(state, '追猎鬼影：选择花 1 线索或承受 2 伤害。');
    if ((Number(inv.clues) || 0) < 1) {
      E.helpers.takeDamage(state, inv, 2);
      E.helpers.log(state, '追猎鬼影：没有线索，受到 2 点伤害。');
      return;
    }
    queueChoice(state, inv, 'aonHuntingShadow', '追猎鬼影：选择一项', [
      { key: 'clue', label: '花 1 个线索' },
      { key: 'damage', label: '承受 2 点伤害' }
    ]);
    state.pendingChoice.data.resumeMythos = true;
  });
  E.registerEncounterEffect('aonFalseLead', function (state, card, rng, inv) {
    if ((Number(inv.clues) || 0) < 1) {
      E.helpers.log(state, '错误指示：没有线索，涌动，再抽 1 张遭遇牌。');
      E.helpers.drawEncounter(state, rng || Math.random, inv);
      return;
    }
    E.helpers.runTestThen(state, 'int', 4, rng || Math.random, { inv: inv }, function (success) {
      if (success) return { ok: true, state: state };
      var by = Math.max(0, Number(state.lastTest && state.lastTest.by) || 0);
      var n = Math.min(by, Number(inv.clues) || 0);
      if (n > 0) {
        inv.clues -= n;
        var loc = state.locations[inv.location];
        if (loc) loc.clues = (Number(loc.clues) || 0) + n;
        E.helpers.log(state, '错误指示：失败 ' + by + ' 点，把 ' + n + ' 个线索放回' + (loc ? loc.name : '所在地点') + '。');
      }
      return { ok: true, state: state };
    });
  });
  E.registerEncounterEffect('aonCaughtCheating', function (state, card, rng, inv) {
    (state.players || []).forEach(function (p) {
      if (p.defeated || !p.flags || !p.flags.aonCheated) return;
      E.helpers.loseResources(state, p, 2);
      E.helpers.takeDamage(state, p, 1);
      E.helpers.log(state, '作弊被抓：' + p.name + ' 失去 2 资源并受到 1 点伤害。');
    });
    E.helpers.log(state, '作弊被抓：涌动，再抽 1 张遭遇牌。');
    E.helpers.drawEncounter(state, rng || Math.random, inv);
  });
  E.registerEncounterEffect('aonRaiseStakes', function (state, card, rng, inv) {
    E.helpers.log(state, '提高赌注：选择记住“作弊”、失去 5 资源，或把它放进威胁区。');
    queueChoice(state, inv, 'aonRaiseStakes', '提高赌注：选择一项', [
      { key: 'cheat', label: '记住自己“作弊”' },
      { key: 'lose', label: '失去 5 资源' },
      { key: 'threat', label: '放进威胁区（持续）' }
    ]);
    state.pendingChoice.data.resumeMythos = true;
  });

  E.registerEncounterEffect('aonHotPursuit', function (state, card, rng, inv) {
    var unengaged = (state.enemies || []).filter(function (e) {
      return e.health > 0 && String(e.traits || '').indexOf('罪犯') >= 0 && !e.engaged;
    });
    if (!unengaged.length) {
      E.helpers.log(state, '紧追不舍：没有未交战的罪犯，获得 surge。');
      E.helpers.drawEncounter(state, rng || Math.random, inv);
      return;
    }
    unengaged.forEach(function (e) {
      var next = E.helpers.nextStepToward(state, e.location, inv.location);
      if (next) e.location = next.step || next;
      E.helpers.log(state, '紧追不舍：' + e.name + ' 向你移动。');
      if (e.location === inv.location && !e.aloof && !e.engaged) {
        e.engagedWith = [inv.id];
        e.engaged = true;
        E.helpers.log(state, '紧追不舍：' + e.name + ' 与你交战并立即攻击。');
        E.helpers.takeDamage(state, inv, Number(e.damage) || 0);
        if (state.phase !== 'ended') E.helpers.takeHorror(state, inv, Number(e.horror) || 0);
        E.helpers.runScenarioHook(state, 'enemyAttacked', {
          enemy: e, target: inv, damage: Number(e.damage) || 0, horror: Number(e.horror) || 0
        });
      }
    });
  });

  s.locationAbilitiesFor = function (state, location, inv) {
    var list = [];
    if (!location || !inv) return list;
    if (location.id === L.stage && state.act.stage === 1) {
      list.push({
        label: '行动：花 1 资源押在舞台上', cost: 1,
        can: function (st, iv) { return (Number(iv.resources) || 0) >= 1 ? null : '资源不够 1'; },
        use: function (st, iv) {
          iv.resources -= 1;
          location.aonStageChips = (Number(location.aonStageChips) || 0) + 1;
          E.helpers.log(st, '俱乐部舞台：押上 1 资源（现有 ' + location.aonStageChips + '）。');
          return { text: '舞台筹码 ' + location.aonStageChips };
        }
      });
      list.push({
        label: '快速：取走筹码换线索（每场一次）', cost: 0,
        can: function (st, iv) {
          if (st.flags.aonStageCash) return '本能力已经用过';
          return (Number(location.aonStageChips) || 0) >= (st.players || []).length ? null : '筹码还不够每位调查员 1 个';
        },
        use: function (st, iv) {
          st.flags.aonStageCash = true;
          var n = (st.players || []).length;
          location.aonStageChips = 0;
          (st.players || []).forEach(function (pl) { E.helpers.gainClues(st, pl, 1, loc); });
          E.helpers.log(st, '俱乐部舞台：取走筹码，每位调查员各获得 1 线索。');
          return { text: '每位调查员获得 1 线索' };
        }
      });
    }
    if (location.id === L.lounge && location.cardId === '51016' && state.act.stage === 1) {
      list.push({
        label: '行动：看牌库顶，是盟友则直接入场（每轮一次）', cost: 1,
        can: function (st, iv) {
          if (st.flags.aonLoungeLookRound === st.round) return '本轮已经看过牌库顶';
          return (iv.deck || []).length ? null : '牌库没有牌';
        },
        use: function (st, iv) {
          st.flags.aonLoungeLookRound = st.round;
          var top = iv.deck[iv.deck.length - 1];
          if (isAllyCard(top) && E.playAssetFrom(st, iv, top, { source: 'deck', free: true, spendAction: false }).ok) {
            E.helpers.log(st, '重返大厅：牌库顶是盟友，直接入场。');
          } else {
            E.helpers.drawCards(st, iv, 1);
            E.helpers.log(st, '重返大厅：牌库顶不是盟友，抽到手牌。');
          }
          return { text: '查看了牌库顶' };
        }
      });
    }
    if (location.id === L.lounge && location.cardId === '02071' && state.act.stage === 1) {
      list.push({
        label: '行动：弃 1 张盟友获得 2 线索（每场一次）', cost: 1,
        can: function (st, iv) {
          if (st.flags.aonLoungeUsed) return '本能力已经用过';
          return hasAlly(iv).length ? null : '手里没有盟友支援';
        },
        use: function (st, iv) {
          st.flags.aonLoungeUsed = true;
          var allies = hasAlly(iv);
          if (allies.length === 1) {
            iv.hand.splice(iv.hand.indexOf('ally'), 1);
            E.helpers.gainClues(st, iv, 2, location);
            E.helpers.log(st, '俱乐部大厅：弃掉老友，获得 2 线索。');
          } else {
            queueChoice(st, iv, 'aonAlly', '俱乐部大厅：选择弃掉的盟友',
              allies.map(function (id, i) { return { key: String(i), label: (E.CARDS[id] && E.CARDS[id].name) || id }; }));
          }
          return { text: '从供应堆获得 2 个线索' };
        }
      });
    }
    if (location.id === L.bar && state.act.stage === 1) {
      list.push({
        label: '行动：花 2 资源，获得 2 线索并抽 2 张（每场一次）', cost: 1,
        can: function (st, iv) {
          if (st.flags.aonBarUsed) return '本能力已经用过';
          return (Number(iv.resources) || 0) >= 2 ? null : '资源不够 2';
        },
        use: function (st, iv) {
          st.flags.aonBarUsed = true;
          st.flags.aonHadDrink = true;
          iv.flags = iv.flags || {};
          iv.flags.aonHadDrink = true;
          iv.resources -= 2;
          E.helpers.gainClues(st, iv, 2, location);
          E.helpers.drawCards(st, iv, 2);
          E.helpers.log(st, '俱乐部酒吧：花 2 资源，获得 2 线索并抽 2 张。你喝了一杯。');
          return { text: '获得 2 线索并抽 2 张' };
        }
      });
    }
    if (location.id === L.cardroom && state.act.stage === 1) {
      list.push({
        label: '行动：花 2 资源赌一把（每场一次）', cost: 1,
        can: function (st, iv) {
          if (st.flags.aonBetUsed) return '本能力已经用过';
          return (Number(iv.resources) || 0) >= 2 ? null : '资源不够 2';
        },
        use: function (st, iv) {
          st.flags.aonBetUsed = true;
          iv.resources -= 2;
          var token = E.helpers.pickToken(st, Math.random);
          var txt = E.helpers.tokenText(token);
          if (token === 'elder_sign') {
            E.helpers.gainClues(st, iv, 2, location);
            iv.resources += 2;
            notifyResourceGained(st, iv, 2);
            E.helpers.log(st, '卡牌室：揭示 ' + txt + '，获得 2 线索和 2 资源。');
          } else if (Number.isFinite(Number(token)) && Number(token) % 2 === 0) {
            E.helpers.gainClues(st, iv, 2, location);
            E.helpers.log(st, '卡牌室：揭示 ' + txt + '（偶数），获得 2 线索。');
          } else {
            E.helpers.log(st, '卡牌室：揭示 ' + txt + '，无事发生。');
          }
          return { text: '赌局结算：' + txt };
        }
      });
    }
    return list;
  };

  s.hooks = {
    setup: function (state, p) {
      var skids = (state.players || []).find(function (x) { return x.id === 'skids'; });
      if (skids) {
        var advanced = !!(state.flags && state.flags.aonSignatureAdvanced);
        var sigIds = advanced
          ? ['aonOnTheLamAdv', 'aonHospitalDebtsAdv']
          : ['aonOnTheLam', 'aonHospitalDebts'];
        skids.deck = (skids.deck || []).filter(function (id) {
          return id !== 'aonOnTheLam' && id !== 'aonOnTheLamAdv'
            && id !== 'aonHospitalDebts' && id !== 'aonHospitalDebtsAdv';
        });
        skids.deck.push(sigIds[0], sigIds[1]);
        shuffleInto(skids.deck, p && p.rng);
        E.helpers.log(state, '斯基德斯签名卡加入牌组：' + (advanced ? '高级逍遥法外 / 高级医院债务' : '逍遥法外 / 医院债务'));
      }
      var boss = (state.enemies || []).find(function (e) { return e.cardId === '02078'; });
      if (boss) boss.aloof = true;
      if (!state.flags || !state.flags.aonReturnTo) return;
      var lounge = state.locations[L.lounge];
      if (lounge) {
        Object.assign(lounge, {
          cardId: '51016', name: '俱乐部大厅', shroud: 4, clues: 0, clues0: 0,
          text: '揭示后：把放在一边的俱乐部舞台放置入场。场景1时获得：“[action]查看你的牌库顶。如果是盟友支援，你可以将它放置入场；否则抽到手中。（每轮限一次）”'
        });
      }
      var stage = state.locations[L.stage];
      if (stage) { stage.inPlay = false; stage.revealed = false; }
      if (skids) {
        skids.flags = skids.flags || {};
        skids.flags.aonCheated = true;
      }
      state.flags.aonCheated = true;
      state.encounter.deck = state.encounter.deck.concat(s.optionalEncounters.map(function (c) {
        return { key: c.key, name: c.name, effect: c.effect };
      }));
      shuffleInto(state.encounter.deck, p && p.rng);
      E.helpers.log(state, '重返四叶草：启用新版俱乐部大厅与俱乐部舞台，加入作弊被抓×2、提高赌注×2；斯基德斯已“作弊”。');
    },
    actAdvanced: function (state, p) {
      if (p.stage !== 2 || state.flags.aonAmbush) return;
      state.flags.aonAmbush = true;
      var siobhan = E.helpers.spawnEnemy(state, 'aonSiobhan', L.start);
      E.helpers.log(state, '第 1 幕推进：西尔班·莱利在月下美人现身。');
      (state.players || []).filter(function (x) { return !x.defeated; }).forEach(function (p) {
        var b = E.helpers.spawnEnemy(state, 'aonBouncer', p.location);
        if (b) { b.engagedWith = [p.id]; b.engaged = true; }
        E.helpers.log(state, '俱乐部保安与' + p.name + '交战。');
      });
      (state.enemies || []).forEach(function (e) { buffCriminal(state, e); });
      state.flags.aonBuffed = true;
      E.helpers.log(state, '第 2 幕：所有罪犯敌人获得猎手和 +1 生命（之后登场的罪犯同样生效）。');
    },
    roundEnd: function (state) {
      if (state.act.stage === 1 && (state.players || []).some(function (p) {
        return !p.defeated && (Number(p.resources) || 0) >= 15;
      })) E.helpers.checkAct(state);
      var skids = (state.players || []).find(function (p) { return p.id === 'skids' && !p.defeated; });
      if (!skids || skids.flags.aonLamAdvRound !== state.round || state.pendingChoice) return;
      var seen = {};
      seen[skids.location] = true;
      var frontier = [skids.location];
      var dests = [];
      for (var depth = 0; depth < 2; depth++) {
        var next = [];
        frontier.forEach(function (id) {
          var loc = state.locations[id];
          (loc && loc.links || []).forEach(function (to) {
            if (seen[to] || !state.locations[to] || !state.locations[to].inPlay) return;
            seen[to] = true;
            dests.push(to);
            next.push(to);
          });
        });
        frontier = next;
      }
      state.pendingChoice = {
        id: 'aonLamMove', title: '逍遥法外：回合末脱离',
        inv: 'skids', invName: skids.name,
        text: '你可以与所有交战敌人脱离，并移动至多 2 个地点。',
        options: [{ key: 'stay', label: '留在原地', desc: '与所有敌人脱离，但不移动' }].concat(
          dests.map(function (id) {
            return { key: id, label: '移动到 ' + state.locations[id].name, desc: '与所有交战敌人脱离并移动到此地点' };
          })
        ),
        data: { holdRoundEnd: true, dests: dests }
      };
      E.helpers.log(state, '逍遥法外（高级）：回合末可选择脱离并移动。');
    },
    testResolved: function (state, p) {
      if (!p || !p.inv) return;
      if (!p.success) {
        var tokens = [p.token, p.token2].filter(Boolean);
        if (tokens.indexOf('tablet') >= 0) {
          var lost = Math.min(3, Number(p.inv.resources) || 0);
          p.inv.resources -= lost;
          E.helpers.log(state, '场景参考 tablet：检定失败，' + p.inv.name + ' 失去 3 资源（实失 ' + lost + '）。');
        }
        if (tokens.indexOf('elder_thing') >= 0 && p.inv.id === 'skids') {
          E.helpers.takeHorror(state, p.inv, 1);
          E.helpers.log(state, '场景参考 elder thing：检定失败，斯基德斯受 1 恐惧。');
        }
        return;
      }
      if (Number(p.successBy) < 1) return;
      var inv = p.inv;
      var keep = [];
      (inv.threats || []).forEach(function (t) {
        if (t.discardOnSuccess) {
          inv.allSkillPenalty = Math.max(0, (Number(inv.allSkillPenalty) || 0) - (Number(t.allSkillPenalty) || 0));
          E.helpers.log(state, '厄运缠身：成功检定且超出难度，弃掉厄运缠身。');
        } else {
          keep.push(t);
        }
      });
      inv.threats = keep;
    },
    enemyDefeated: function (state, p) {
      if (state.act.stage === 1 && String((p && p.enemy && p.enemy.traits) || '').indexOf('罪犯') >= 0) {
        addCriminalDoom(state);
        E.helpers.log(state, '罪犯被击败：议程获得 1 个毁灭标记。');
      }
    },
    cardDrawn: function (state, p) {
      if (!p || !p.inv || !p.cardId) return;
      var id = String(p.cardId);
      if (id !== 'aonHospitalDebts' && id !== 'aonHospitalDebtsAdv') return;
      var inv = p.inv;
      if ((inv.threats || []).some(function (t) { return t.aonHospitalDebts; })) return;
      var at = (inv.hand || []).lastIndexOf(id);
      if (at >= 0) inv.hand.splice(at, 1);
      inv.threats = inv.threats || [];
      inv.nextThreatId = (Number(inv.nextThreatId) || 0) + 1;
      var advanced = id === 'aonHospitalDebtsAdv';
      inv.threats.push({
        id: inv.nextThreatId, name: advanced ? '医院债务（高级）' : '医院债务',
        aonHospitalDebts: true, resources: 0, moveRound: 0, moved: 0,
        threshold: advanced ? 9 : 6, limit: advanced ? 3 : 2,
        actionLabel: '快速：移1资源抵债', cost: 0,
        text: '游戏结束时若少于' + (advanced ? 9 : 6) + '资源，本场景少得2经验。快速：从资源池移1资源到此（每轮' + (advanced ? 3 : 2) + '次）。',
        resolve: function (st, iv, t) {
          if (st.round !== t.moveRound) { t.moveRound = st.round; t.moved = 0; }
          if (t.moved >= t.limit) return { ok: false, msg: '本轮已转移 ' + t.limit + ' 次资源' };
          if ((Number(iv.resources) || 0) < 1) return { ok: false, msg: '资源不足' };
          iv.resources -= 1;
          t.resources = (Number(t.resources) || 0) + 1;
          t.moved += 1;
          E.helpers.log(st, '医院债务：' + iv.name + ' 转移 1 资源（' + t.resources + '/' + t.threshold + '，本轮 ' + t.moved + '/' + t.limit + '）。');
          return { ok: true, keep: true, state: st };
        }
      });
      E.helpers.log(state, '医院债务显现：放进 ' + inv.name + ' 的威胁区。');
    },
    enemyAttacked: function (state, p) {
      if (!p || !p.enemy || p.enemy.cardId !== '02098' || !p.target) return;
      p.target.resources = Math.max(0, (Number(p.target.resources) || 0) - 1);
      E.helpers.log(state, '匪徒攻击后：' + p.target.name + ' 失去 1 资源。');
    },
    investigatorDefeated: function (state, p) {
      if (p && p.inv && p.inv.id === 'skids' && !state.pendingResolution) {
        state.pendingResolution = {
          id: 'aoh-skids-defeat', title: '斯基德斯倒下了',
          text: '斯基德斯被俱乐部的人拖进后巷，今晚只能认栽。',
          choices: ['R2']
        };
      }
    },
    enterLocation: function (state, p) {
      refreshRaiseAloof(state);
      if (p && p.inv) applyRaiseAt(state, p.inv);
      if (state.flags && state.flags.aonReturnTo) {
        var hall = (p && p.location) || state.locations[(p && p.to && (p.to.id || p.to)) || ''];
        if (hall && String(hall.cardId) === '51016') {
          hall.revealed = true;
          var rtStage = state.locations[L.stage];
          if (rtStage) { rtStage.inPlay = true; rtStage.revealed = true; }
          E.helpers.log(state, '俱乐部大厅被揭示：放在一边的俱乐部舞台入场。');
        }
      }
      if (!p || !p.to || p.to.cardId !== '02074' || state.flags.aonBackdoors) return;
      state.flags.aonBackdoors = true;
      [L.gallery, L.vip, L.alley].forEach(function (id) {
        if (state.locations[id]) state.locations[id].inPlay = true;
      });
      E.helpers.log(state, '黑暗走廊揭示：画廊、VIP区、后巷三处后门入场。');
    },
    enemySpawned: function (state, p) {
      if (!p || !p.enemy) return;
      if (state.act && state.act.stage >= 2) buffCriminal(state, p.enemy);
      (state.players || []).forEach(function (x) {
        if (x.location === p.enemy.location) applyRaiseAt(state, x);
      });
    },
    enemyMoved: function (state, p) {
      if (!p || !p.enemy) return;
      (state.players || []).forEach(function (x) {
        if (x.location === p.enemy.location) applyRaiseAt(state, x);
      });
    },
    investigate: function (state, p) {
      if (!p || p.success || !p.location || p.location.cardId !== '02075' || !p.inv) return;
      var lost = Math.min(2, Number(p.inv.resources) || 0);
      p.inv.resources -= lost;
      E.helpers.log(state, '画廊调查失败：' + p.inv.name + ' 失去 ' + lost + ' 资源。');
    },
    agendaAdvanced: function (state, p) {
      if (!p || !p.terminal || state.pendingResolution) return;
      (state.players || []).forEach(function (x) {
        if (x.defeated || x.resigned) return;
        x.defeated = true;
        x.trauma = x.trauma || { physical: 0, mental: 0 };
        x.trauma.physical += 1;
        E.helpers.log(state, x.name + ' 被俱乐部打手击倒，承受 1 点肉体创伤。');
      });
      var skids = (state.players || []).find(function (x) { return x.id === 'skids'; });
      var res = (skids && (skids.resigned || state.flags.aonSkidsResigned)) ? 'R1' : 'R2';
      state.pendingResolution = {
        id: 'aoh-agenda-terminal', title: '时间耗尽',
        text: '四叶草俱乐部的人围了上来。',
        choices: [res]
      };
    },
    choiceResolved: function (state, p) {
      if (!p) return;
      var inv = (state.players || []).find(function (x) { return x.id === p.inv; });
      if (!inv) return;
      if (p.id === 'aonLamMove') {
        (state.enemies || []).forEach(function (e) {
          if (!(e.engagedWith || []).some(function (id) { return String(id) === String(inv.id); })) return;
          e.engagedWith = (e.engagedWith || []).filter(function (id) { return String(id) !== String(inv.id); });
          if (!e.engagedWith.length) e.engaged = false;
        });
        if (p.choice !== 'stay' && p.data && (p.data.dests || []).indexOf(p.choice) >= 0) {
          inv.location = p.choice;
          E.helpers.log(state, '逍遥法外（高级）：' + inv.name + ' 脱离所有敌人并移动到 ' + state.locations[p.choice].name + '。');
        } else {
          E.helpers.log(state, '逍遥法外（高级）：' + inv.name + ' 脱离所有敌人并留在原地。');
        }
      } else if (p.id === 'aonHuntingShadow') {
        if (p.choice === 'clue' && (Number(inv.clues) || 0) > 0) {
          inv.clues -= 1;
          E.helpers.log(state, '追猎鬼影：花费 1 个线索。');
        } else {
          E.helpers.takeDamage(state, inv, 2);
          E.helpers.log(state, '追猎鬼影：承受 2 点伤害。');
        }
      } else if (p.id === 'aonRaiseStakes') {
        if (p.choice === 'cheat') {
          inv.flags = inv.flags || {};
          inv.flags.aonCheated = true;
          E.helpers.log(state, '提高赌注：' + inv.name + ' 记住自己“作弊”。');
        } else if (p.choice === 'lose') {
          E.helpers.loseResources(state, inv, 5);
          E.helpers.log(state, '提高赌注：' + inv.name + ' 失去 5 资源。');
        } else {
          inv.threats = inv.threats || [];
          inv.nextThreatId = (Number(inv.nextThreatId) || 0) + 1;
          inv.threats.push({
            id: inv.nextThreatId, name: '提高赌注', aonRaiseStakes: true,
            permanent: true, noAction: true, noActionLabel: '持续（无法弃掉）',
            text: '你所在地点的罪犯失去冷漠；第2幕后，与你交战的罪犯 +1 战/+1 闪。'
          });
          applyRaiseAt(state, inv);
          E.helpers.log(state, '提高赌注：放进 ' + inv.name + ' 的威胁区。');
        }
      } else if (p.id === 'skidsBet') {
        var amount = Math.max(1, Math.min(3, Number(p.choice) || 1));
        amount = Math.min(amount, Number(inv.resources) || 0);
        inv.flags = inv.flags || {};
        inv.flags.skidsBetRound = state.round;
        inv.resources -= amount;
        E.helpers.log(state, '斯基德斯下注 ' + amount + ' 资源，检定基础技能 3（难度 ' + amount + '）。');
        var won = E.helpers.runTest(state, 'base', amount, Math.random, { inv: inv });
        if (won) {
          inv.resources += amount * 2;
          notifyResourceGained(state, inv, amount * 2);
          E.helpers.log(state, '下注成功：收回 ' + (amount * 2) + ' 资源。');
        } else {
          E.helpers.log(state, '下注失败：' + amount + ' 资源打了水漂。');
        }
      } else if (p.id === 'aonAlly') {
        var idx = Number(p.choice);
        var allies = hasAlly(inv);
        if (allies[idx]) inv.hand.splice(inv.hand.indexOf(allies[idx]), 1);
        E.helpers.gainClues(state, inv, 2, state.locations[L.lounge]);
        E.helpers.log(state, '俱乐部大厅：弃掉盟友，获得 2 线索。');
      }
    },
    resourceGainBlocked: function (state, inv, here) {
      return (state.enemies || []).some(function (e) {
        return e.health > 0 && e.cardId === '02097' && (e.engagedWith || []).indexOf(inv.id) >= 0;
      });
    },
    resourceGained: function (state, p) {
      if (!p || !p.inv || state.phase === 'ended') return;
      if (state.phase !== 'investigation') return;
      (state.enemies || []).forEach(function (e) {
        if (e.health <= 0 || e.cardId !== '90015' || e.location !== p.inv.location) return;
        e.exhausted = false;
        e.engagedWith = [p.inv.id];
        e.engaged = true;
        var loss = Math.floor((Number(p.inv.resources) || 0) / 5);
        if (loss > 0) {
          p.inv.resources -= loss;
          E.helpers.log(state, '西尔班·莱利交战：' + p.inv.name + ' 失去 ' + loss + ' 资源。');
        }
        E.helpers.log(state, '西尔班·莱利：' + p.inv.name + ' 获得资源，重整并交战攻击。');
        E.helpers.takeDamage(state, p.inv, Number(e.damage) || 0);
        if (state.phase !== 'ended') E.helpers.takeHorror(state, p.inv, Number(e.horror) || 0);
        E.helpers.runScenarioHook(state, 'enemyAttacked', {
          enemy: e, target: p.inv, damage: Number(e.damage) || 0, horror: Number(e.horror) || 0
        });
      });
    },
    enemyFightBonus: function (state, e) {
      if (!e) return 0;
      if (e.cardId === '90016') return (e.engagedWith || []).indexOf(state.inv.id) >= 0
        ? Math.floor((Number(state.inv.resources) || 0) / 5) : 0;
      return String(e.traits || '').indexOf('罪犯') >= 0 && engagedRaise(state, e) ? 1 : 0;
    },
    enemyEvadeBonus: function (state, e) {
      if (!e) return 0;
      if (e.cardId === '90016') return (e.engagedWith || []).indexOf(state.inv.id) >= 0
        ? Math.floor((Number(state.inv.resources) || 0) / 5) : 0;
      return String(e.traits || '').indexOf('罪犯') >= 0 && engagedRaise(state, e) ? 1 : 0;
    }
  };

  s.xpPenaltyFor = function (state) {
    var penalty = 0;
    (state.players || []).forEach(function (p) {
      (p.threats || []).forEach(function (t) {
        if (t && t.aonHospitalDebts && (Number(t.resources) || 0) < (Number(t.threshold) || 6)) penalty += 2;
      });
    });
    return penalty;
  };

  s.campaignFlags = ['aonCheated', 'aonSkidsNextResources'];
  s.campaignAfter = function (camp, state, result) {
    if (!camp) return;
    if (result === 'lose') {
      camp.signatures = camp.signatures || {};
      var old = camp.signatures.skids || {};
      camp.signatures.skids = {
        advanced: true, onTheLam: 'advanced', hospitalDebts: 'advanced',
        changedAt: 'R2', previous: old.advanced ? 'advanced' : 'original'
      };
    }
    if (!camp.signatures) camp.signatures = {};
    if (!camp.signatures.skids) {
      camp.signatures.skids = { advanced: false, onTheLam: 'original', hospitalDebts: 'original' };
    }
  };

  s.resolutions = {
    R1: { label: '结局 1 · 赢得漂亮', result: 'win', text: '你带着赢来的钱从后门离开。今晚，斯基德斯·奥图尔又赢了一次。' },
    R2: { label: '结局 2 · 后巷的教训', result: 'lose', text: '你被拖进后巷，痛打一顿后扔在垃圾堆里。四叶草俱乐部永远是庄家赢。' }
  };
  s.winText = '你带着赢来的钱从后门离开四叶草俱乐部。';
  s.loseText = '你被扔进后巷，今晚的赌局以惨败收场。';
})();
