/* One Last Job（11501）手工化：金盆洗手 */
(function () {
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var H = E.helpers;

  var L = {
    till: '11509',
    north: '01134',
    downtown: '01130',
    east: '01132',
    river: '01125',
    misk: '01129',
    hibb: '11504b',
    bella: '11505b'
  };
  var NEIGHBORHOODS = [L.north, L.downtown, L.east, L.river, L.misk];
  var ALL_LOCS = [L.till].concat(NEIGHBORHOODS, [L.hibb, L.bella]);
  var GANG_LOC = { sheldon: L.hibb, obannion: L.bella };
  var GANG_LABEL = { sheldon: '谢尔顿帮', obannion: '欧巴尼恩帮' };
  var BOSS_KEY = { sheldon: 'lastJobSadie', obannion: 'lastJobNaomi' };
  var CRIMINAL = /罪犯/;

  function log(state, text) { H.log(state, text); }
  function living(state) { return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; }); }
  function isEnemy(e) { return e && Number(e.health) > 0 && !e.bystander; }
  function isCriminal(e) { return isEnemy(e) && CRIMINAL.test(String(e.traits || '')); }
  function criminals(state) { return (state.enemies || []).filter(isCriminal); }
  function enemiesAt(state, locId) { return (state.enemies || []).filter(function (e) { return isEnemy(e) && e.location === locId; }); }
  function criminalAt(state, locId) { return enemiesAt(state, locId).filter(isCriminal); }
  function boss(state) {
    return (state.enemies || []).find(function (e) {
      return isEnemy(e) && (e.key === 'lastJobSadie' || e.key === 'lastJobNaomi');
    });
  }
  function bossClues(e) { return Number(e && e.clueOnSelf) || 0; }
  function gangOf(state) { return state.flags && state.flags.gang; }
  function bossName(key) { return key === 'lastJobNaomi' ? '内奥米·欧巴尼恩' : '萨迪·谢尔顿'; }
  function hasTrait(e, trait) { return new RegExp(trait).test(String(e && e.traits || '')); }
  function playerById(state, id) { return (state.players || []).find(function (p) { return String(p.id) === String(id); }); }

  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }

  function bfs(state, from) {
    var dist = {}; dist[from] = 0; var q = [from];
    while (q.length) {
      var cur = q.shift();
      ((state.locations[cur] || {}).links || []).forEach(function (id) {
        if (state.locations[id] && state.locations[id].inPlay !== false && dist[id] == null) {
          dist[id] = dist[cur] + 1; q.push(id);
        }
      });
    }
    return dist;
  }

  function nearestUnoccupied(state, from) {
    var dist = bfs(state, from);
    var ids = Object.keys(dist).sort(function (a, b) { return dist[a] - dist[b]; });
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], loc = state.locations[id];
      if (!loc || loc.inPlay === false || !loc.revealed) continue;
      var occupied = living(state).some(function (p) { return p.location === id; });
      if (!occupied) return id;
    }
    var fallback = ids.find(function (id) { return state.locations[id] && state.locations[id].inPlay !== false; });
    return fallback || from;
  }

  function nearestCriminal(state, from) {
    var dist = bfs(state, from);
    var ids = Object.keys(dist).sort(function (a, b) { return dist[a] - dist[b]; });
    for (var i = 0; i < ids.length; i++) {
      var list = criminalAt(state, ids[i]);
      if (list.length) return list[0];
    }
    return null;
  }

  function removeEnemy(state, e) {
    if (!e) return;
    e.health = 0;
    state.enemies = (state.enemies || []).filter(function (x) { return x !== e; });
    state.players.forEach(function (p) {
      if (p.engagedWith) p.engagedWith = p.engagedWith.filter(function (id) { return String(id) !== String(e.id); });
    });
  }

  function spawn(state, key, loc) {
    var e = H.spawnEnemy(state, key, loc);
    if (!e) return null;
    if (key === 'lastJobSadie') {
      e.retaliate = true;
      e.cannotMove = true;
      e.elite = true;
      e.victory = 1;
    }
    if (key === 'lastJobNaomi') {
      e.alert = true;
      e.cannotMove = true;
      e.elite = true;
      e.victory = 1;
    }
    return e;
  }

  function revealGang(state, gang) {
    var locId = GANG_LOC[gang];
    var loc = state.locations[locId];
    if (!loc) return;
    state.flags.gang = gang;
    state.flags['gang' + (gang === 'sheldon' ? 'Sheldon' : 'OBannion')] = true;
    loc.inPlay = true; loc.revealed = true;
    if (gang === 'sheldon') {
      if (state.locations[L.east].links.indexOf(L.hibb) < 0) state.locations[L.east].links.push(L.hibb);
      if (loc.links.indexOf(L.east) < 0) loc.links.push(L.east);
    } else if (gang === 'obannion') {
      if (state.locations[L.downtown].links.indexOf(L.bella) < 0) state.locations[L.downtown].links.push(L.bella);
      if (loc.links.indexOf(L.downtown) < 0) loc.links.push(L.downtown);
    }
    log(state, '显现：' + loc.name + '加入场中，' + bossName(BOSS_KEY[gang]) + '生成于此，第2幕与第3幕加入密谋牌库，并推进到第2幕。');
    if (!boss(state)) spawn(state, BOSS_KEY[gang], locId);
    H.advanceAct(state);
  }

  function findEncounterCard(state, name) {
    var all = (state.encounter.deck || []).concat(state.encounter.discard || []);
    var ix = all.findIndex(function (c) { return c && c.name === name; });
    if (ix < 0) return null;
    var card = all[ix];
    var deckIx = state.encounter.deck.indexOf(card);
    if (deckIx >= 0) state.encounter.deck.splice(deckIx, 1);
    else {
      var disIx = state.encounter.discard.indexOf(card);
      if (disIx >= 0) state.encounter.discard.splice(disIx, 1);
    }
    return card;
  }

  function spendGroupClues(state, locId, need) {
    var group = living(state).filter(function (p) { return p.location === locId; });
    var total = group.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    if (total < need) return false;
    var left = need;
    group.forEach(function (p) {
      var take = Math.min(left, Number(p.clues) || 0);
      p.clues -= take; left -= take;
    });
    return left === 0;
  }

  function parleyCriminal(state, inv, e) {
    var x = Number(e.health) || 0;
    if (x <= 0 || (Number(inv.clues) || 0) < x) return { ok: false, msg: '线索不足，无法支付 ' + x + ' 线索' };
    inv.clues -= x;
    state.act.progress = (Number(state.act.progress) || 0) + 1;
    log(state, inv.name + ' 花费 ' + x + ' 线索谈判，弃掉 ' + e.name + '；第1幕线索 ' + state.act.progress + ' / ' + state.act.clues + '。');
    var attached = !!e.negotiationAttached;
    removeEnemy(state, e);
    if (attached) {
      log(state, '谈判结束：被附属的敌人攻击' + inv.name + '。');
      H.enemyAttackNow(state, { name: '谈判结束', damage: 1, horror: 0 }, inv, 1, 0);
    }
    return { ok: true, text: '谈判成功。' };
  }

  function bossParleyAbility(state, loc, inv) {
    var b = boss(state);
    if (!b || b.location !== loc.id || b.health <= 0) return null;
    var sadie = b.key === 'lastJobSadie';
    return {
      label: '行动：花费最多4资源，谈判检定' + (sadie ? '意志/战斗' : '智力/敏捷') + '(5)',
      cost: 1,
      can: function (s) {
        if (s.act.stage !== 2) return '不在第2幕';
        if (!boss(s)) return '首领已经离场';
        return '';
      },
      use: function (s, who) {
        var b2 = boss(s);
        s.pendingChoice = {
          id: 'lastJobBossStat', inv: who.id, invName: who.name,
          title: '与' + b2.name + '谈判',
          text: '选择本次检定使用的技能。每花费1资源，难度-1。',
          options: sadie
            ? [{ key: 'will', label: '意志' }, { key: 'combat', label: '战斗' }]
            : [{ key: 'int', label: '智力' }, { key: 'agi', label: '敏捷' }],
          data: { step: 'stat' }
        };
        return { ok: true, text: '选择检定技能。' };
      }
    };
  }

  function negotiateEndAbility(state, loc, inv) {
    var out = [];
    enemiesAt(state, loc.id).forEach(function (e) {
      if (!e.negotiationAttached) return;
      out.push({
        label: '行动：检定意志(3)，弃掉「谈判结束」',
        cost: 1,
        use: function (s, who) {
          return H.runTestThen(s, 'will', 3, s.rng || Math.random, { inv: who }, function (ok) {
            if (ok) {
              e.negotiationAttached = false;
              log(s, who.name + ' 摆脱了「谈判结束」。');
            }
            return { ok: true, state: s };
          });
        }
      });
    });
    return out;
  }

  function act3Ability(state, loc, inv) {
    var sources = criminalAt(state, loc.id).filter(function (e) { return (Number(e.clueOnSelf) || 0) > 0; });
    if (!sources.length) return null;
    return {
      label: '行动：从罪犯移除1线索，使其对另一敌人造成伤害',
      cost: 1,
      use: function (s, who) {
        s.pendingChoice = {
          id: 'lastJobAct3Source', inv: who.id, invName: who.name,
          title: '面对现实', text: '选择要移除线索的罪犯。',
          options: sources.map(function (e) { return { key: e.id, label: e.name + '（' + (e.clueOnSelf || 0) + ' 线索）' }; }),
          data: { step: 'source', location: loc.id }
        };
        return { ok: true, text: '选择线索来源。' };
      }
    };
  }

  function checkAct2Ready(state) {
    var b = boss(state);
    if (state.act.stage !== 2 || !b) return false;
    if (bossClues(b) >= 3) {
      state.flags.lastJobAct2Ready = true;
      return true;
    }
    return false;
  }

  var s = E.defineScenario({
    key: 'oa_11501', scenarioId: '11501',
    chapter: 'The Drowned City Campaign Expansion',
    campaign: 'The Drowned City · 官方剧本',
    name: '金盆洗手', subtitle: 'One Last Job', englishName: 'One Last Job',
    order: 110100, xp: 3,
    fidelity: 'manual',
    start: L.till, startLabel: '进入蒂林哈斯特密所',
    canResign: false,
    intro: '你得弄清蒂林哈斯特的货究竟去哪儿了。河岸城的帮派活动愈发频繁，你觉得先跟谢尔顿帮和欧巴尼恩帮谈谈最为合适。',
    how: '官方战役指南 setup：遭遇组为「金盆洗手」「梦境」「寒颤」「锁住的门」「午夜假面（仅地点）」「老鼠」「惊惧」共31张；移出圣玛丽医院、南区、墓地、你家与随机一张商业区；蒂林哈斯特密所、北区、商业区、东城区、河岸城、米斯卡塔尼克大学共6个地点在场，全员从密所出发，希伯特路边酒馆与月下美人放在一边。第1幕随机使用11504/11505之一，另一张移出；两张第2幕与第3幕放在一边。第1幕用谈判弃掉交战罪犯并往幕上放线索（阈值2+每调查员1）；达到后选择谢尔顿或欧巴尼恩的据点，隐藏地点显现、首领生成并进入第2幕。第2幕通过伤害首领或在其上放3线索推进；第3幕从罪犯移除线索让帮派互伤，轮末胜利区有精英时进入R1。',
    locations: {
      [L.till]: {
        name: '蒂林哈斯特密所',
        clues: 1, shroud: 3, inPlay: true, revealed: true, traits: '',
        text: '蒂林哈斯特密所与其右边的地点相互连接。[行动]本地点的调查员共同花费1[每调查员]个线索：在剧本日志中记录“调查员发现了一种异星语言”。（团队每场游戏仅限一次。）',
        links: [L.north]
      },
      [L.north]: {
        clues: 2, shroud: 2, inPlay: true, revealed: true, traits: '阿卡姆',
        text: '北区是商业与工业区，也是火车站所在。',
        links: [L.till, L.downtown]
      },
      [L.downtown]: {
        clues: 2, shroud: 2, inPlay: true, revealed: true, traits: '阿卡姆',
        text: '市中心遍布政府建筑、银行与阿卡姆疯人院。',
        links: [L.north, L.east, L.river]
      },
      [L.east]: {
        clues: 2, shroud: 2, inPlay: true, revealed: true, traits: '阿卡姆',
        text: '东城区位于米斯卡塔尼克河北岸。东城区与希伯特路边酒馆连接。',
        links: [L.downtown, L.river]
      },
      [L.river]: {
        clues: 2, shroud: 2, inPlay: true, revealed: true, traits: '阿卡姆. 中心',
        text: '河岸城遍布码头、仓库与小店。',
        links: [L.downtown, L.east, L.misk]
      },
      [L.misk]: {
        clues: 2, shroud: 3, inPlay: true, revealed: true, traits: '阿卡姆',
        text: '米斯卡塔尼克大学以图书馆的秘学藏书闻名。',
        links: [L.river]
      },
      [L.hibb]: {
        name: '希伯特路边酒馆',
        clues: 2, shroud: 3, victory: 1, inPlay: false, revealed: false, hidden: true, traits: '阿卡姆. 门面',
        text: '东城区与希伯特路边酒馆连接。显现：放置入场，生成萨迪·谢尔顿；将第2幕“谢尔顿帮”和第3幕“面对现实”加入密谋牌库，然后推进到第2幕。',
        links: [L.east]
      },
      [L.bella]: {
        name: '月下美人',
        clues: 2, shroud: 3, victory: 1, inPlay: false, revealed: false, hidden: true, traits: '阿卡姆. 门面',
        text: '商业区与月下美人连接。显现：放置入场，生成内奥米·欧巴尼恩；将第2幕“欧巴尼恩帮”和第3幕“面对现实”加入密谋牌库，然后推进到第2幕。',
        links: [L.downtown]
      }
    },
    act: [
      {
        stage: 1, cardId: '11504', name: '盘问黑帮', label: '第1幕 · 盘问黑帮', clues: 0,
        autoAdvance: false, manualAdvance: false,
        text: '本场景线索阈值+1[每调查员]。快速花费X线索：谈判。弃掉你所在地点一个与你交战且剩余生命为X的罪犯，往本幕放1线索。目标：轮末本幕线索达到阈值时推进。',
        advanceText: '选择谢尔顿帮或欧巴尼恩帮的据点。',
        flavor: '你得先跟帮派谈谈。'
      },
      {
        stage: 2, cardId: '11506', name: '谢尔顿帮', label: '第2幕 · 谢尔顿帮', clues: 0,
        cardIdsByFlag: { gangSheldon: '11506', gangOBannion: '11507' },
        labelsByFlag: { gangSheldon: '第2幕 · 谢尔顿帮', gangOBannion: '第2幕 · 欧巴尼恩帮' },
        requiresFlag: 'lastJobAct2Ready', requiresText: '需要伤害首领或在其上放3线索',
        text: '首领获得“行动，花费最多4资源：谈判，检定意志/战斗或智力/敏捷(5)，每花费1资源难度-1；成功且每超过难度1点，把你的1线索放到首领上”。目标：伤害放到首领上，或首领上有3线索时推进。',
        advanceText: '对方帮派与打手赶到，首领身上的线索转给普通罪犯。'
      },
      {
        stage: 3, cardId: '11508', name: '面对现实', label: '第3幕 · 面对现实', clues: 0,
        requiresFlag: 'lastJobEliteDefeated', requiresText: '轮末胜利区需要有精英敌人',
        resolution: 'R1', resolutionTitle: 'R1 · 金盆洗手',
        resolutionText: '你从帮派火并中活了下来，带着货与线索回到蒂林哈斯特密所。',
        text: '每个有线索的罪犯获得冷漠。行动：从你所在地点一个罪犯移除1线索：谈判，该敌人对你所在地点另一个敌人造成其伤害。目标：轮末胜利区有精英敌人时推进。',
        advanceText: '（→R1）'
      }
    ],
    agenda: [
      {
        cardId: '11502', name: '阿卡姆夜生活', label: '议程1 · 阿卡姆夜生活', doom: 7,
        text: '反应：[[阿卡姆]]地点最后的线索被发现后，弃遭遇牌库顶3张，将其中每个罪犯依次生成在最近无人地点。',
        backText: '生成1个放在一边的帮派打手，与线索最多的调查员交战。将遭遇弃牌堆混洗回牌库。'
      },
      {
        cardId: '11503', name: '漫漫长夜', label: '议程2 · 漫漫长夜', doom: 7, terminal: true,
        text: '反应：[[阿卡姆]]地点最后的线索被发现后，弃遭遇牌库顶3张，将其中每个罪犯依次生成在最近无人地点。',
        backText: '幸存的每位调查员被击败并承受1点肉体创伤。'
      }
    ],
    enemies: {
      lastJobSadie: {
        card: '11510', cardId: '11510', name: '萨迪·谢尔顿',
        fight: 2, evade: 3, health: 4, healthBonusPerInvestigator: 1, damage: 2, horror: 0,
        retaliate: true, cannotMove: true, elite: true, victory: 1,
        traits: '类人. 罪犯. 犯罪团伙. 精英',
        text: '反击。不能移动且+1[每调查员]生命。其上每1点伤害，+1攻击值（最多+3）。'
      },
      lastJobNaomi: {
        card: '11511', cardId: '11511', name: '内奥米·欧巴尼恩',
        fight: 3, evade: 4, health: 4, healthBonusPerInvestigator: 1, damage: 2, horror: 0,
        alert: true, cannotMove: true, elite: true, victory: 1,
        traits: '类人. 罪犯. 犯罪团伙. 精英',
        text: '警戒。不能移动且+1[每调查员]生命。每轮第一次被躲避时重整；所在地点任意调查员可受1伤害阻止。'
      },
      lastJobSoldier: {
        card: '11512', cardId: '11512', name: '帮派战士',
        fight: 2, evade: 2, health: 2, damage: 1, horror: 0,
        traits: '类人. 罪犯. 犯罪团伙', text: ''
      },
      lastJobEnforcer: {
        card: '11513', cardId: '11513', name: '帮派打手',
        fight: 3, evade: 2, health: 3, damage: 2, horror: 0, hunter: true, prey: 'clues',
        traits: '类人. 罪犯. 犯罪团伙',
        text: '猎手。猎物：线索最多。强制：每轮第一次本地调查员攻击另一个罪犯时，重整并攻击该调查员。'
      },
      lastJobInformant: {
        card: '11514', cardId: '11514', name: '帮派线人',
        fight: 1, evade: 3, health: 1, damage: 1, horror: 0, aloof: true,
        traits: '类人. 罪犯. 犯罪团伙',
        text: '冷漠。生成：最近的有线索的阿卡姆地点。强制：重整时本地调查员发现线索后，花3资源或在当前议程放1毁灭。'
      }
    },
    encounters: [
      { key: 'lastJobCrossfire', cardId: '11515', name: '身陷火线', quantity: 2, effect: 'lastJobCrossfire' },
      { key: 'lastJobEndNegotiations', cardId: '11516', name: '谈判结束', quantity: 1, effect: 'lastJobEndNegotiations' },
      { key: 'lastJobSoldierCard', cardId: '11512', name: '帮派战士', quantity: 3, effect: 'lastJobEncSoldier' },
      { key: 'lastJobEnforcerCard', cardId: '11513', name: '帮派打手', quantity: 2, effect: 'lastJobEncEnforcer' },
      { key: 'lastJobInformantCard', cardId: '11514', name: '帮派线人', quantity: 1, effect: 'lastJobEncInformant' },
      { key: 'lastJobDreamSet', name: '梦境', quantity: 6, effect: 'lastJobDream' },
      { key: 'lastJobChillSet', name: '寒颤', quantity: 4, effect: 'lastJobChill' },
      { key: 'lastJobLockedSet', name: '锁住的门', quantity: 2, effect: 'lastJobLocked' },
      { key: 'lastJobRatsSet', name: '老鼠', quantity: 3, effect: 'lastJobRats' },
      { key: 'lastJobFearSet', name: '惊惧', quantity: 7, effect: 'lastJobFear' }
    ],
    resolutions: {
      R1: {
        result: 'win', label: 'R1 · 金盆洗手',
        text: '你从帮派火并中活了下来，带着货与线索回到蒂林哈斯特密所。'
      }
    },
    winText: '你从帮派火并中活了下来，金盆洗手。',
    loseText: '漫长的一夜吞没了你。'
  });

  s.fidelity = 'manual';
  s.campaignFlags = (s.campaignFlags || []).concat(['gang', 'gangOBannion', 'lastJobNaomiBack']);
  var oldEnd = s.hooks && s.hooks.end;
  s.hooks = s.hooks || {};
  s.hooks.end = function (state, info) {
    if (oldEnd) oldEnd(state, info);
    if (!info || info.result !== 'win') return;
    if (!state.flags || state.flags.gang !== 'obannion') return;
    state.flags.lastJobNaomiBack = true;
    H.log(state, '剧本日志：调查员有内奥米罩着。');
  };
  s.chaosBag = ['+1', '0', '0', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto', 'elder_sign'];
  s.tokenRules = {
    skull: function (state) { return -Math.min(4, criminals(state).length); },
    tablet: function (state) {
      var inv = state.inv;
      return inv && criminalAt(state, inv.location).length ? -4 : -2;
    },
    elder_thing: -3,
    elder_sign: 1
  };

  s.actProgress = function (state) {
    if (state.act.stage === 1) {
      return {
        label: '第1幕谈判 ' + (Number(state.act.progress) || 0) + ' / ' + (Number(state.act.clues) || 0),
        value: Number(state.act.progress) || 0, max: Number(state.act.clues) || 1
      };
    }
    if (state.act.stage === 2) {
      var b = boss(state);
      return { label: '首领线索 ' + bossClues(b) + ' / 3', value: bossClues(b), max: 3 };
    }
    return { label: '胜利区精英 ' + (state.flags.lastJobEliteDefeated ? '1 / 1' : '0 / 1'), value: state.flags.lastJobEliteDefeated ? 1 : 0, max: 1 };
  };

  s.statusFor = function (state) {
    var b = boss(state);
    return [
      '帮派 ' + (gangOf(state) ? GANG_LABEL[gangOf(state)] : '未选择'),
      '场上罪犯 ' + criminals(state).length,
      '首领 ' + (b ? (b.name + ' 生命 ' + b.health + ' / ' + b.maxHealth + ' · 线索 ' + bossClues(b)) : '未登场'),
      state.act.stage === 1
        ? '第1幕 ' + (Number(state.act.progress) || 0) + ' / ' + (Number(state.act.clues) || 0)
        : (state.act.stage === 2 ? '第2幕 首领线索 ' + bossClues(b) + ' / 3' : '第3幕 精英 ' + (state.flags.lastJobEliteDefeated ? '已击败' : '未击败'))
    ];
  };

  s.hooks.setup = function (state) {
    var players = state.players || [];
    players.forEach(function (p) { p.location = L.till; });
    state.act.clues = 2 + Math.max(1, players.length);
    state.act.progress = 0;
    var actCard = (state.rng || Math.random)() < 0.5 ? '11504' : '11505';
    state.act.cardId = actCard;
    state.flags.lastJobAct1Copy = actCard;
    state.flags.lastJobRemovedLocations = ['01128', '01126', '01133', '01124', '01131'];
    state.flags.lastJobNightlife = {};
    ALL_LOCS.forEach(function (id) {
      var loc = state.locations[id];
      if (!loc) return;
      if (id === L.hibb || id === L.bella) {
        loc.inPlay = false; loc.revealed = false;
      } else {
        loc.inPlay = true; loc.revealed = true;
      }
    });
    if (state.locations[L.east] && state.locations[L.east].links.indexOf(L.hibb) < 0) state.locations[L.east].links.push(L.hibb);
    if (state.locations[L.downtown] && state.locations[L.downtown].links.indexOf(L.bella) < 0) state.locations[L.downtown].links.push(L.bella);
    log(state, 'setup：6 个地点在场，全员从蒂林哈斯特密所出发；希伯特路边酒馆与月下美人放在一边。');
    log(state, '第1幕使用 ' + actCard + '「盘问黑帮」，另一张移出；本轮线索阈值 ' + state.act.clues + '。');
  };

  s.locationAbilitiesFor = function (state, loc, inv) {
    var out = [];
    if (!loc || loc.inPlay === false) return out;
    if (loc.id === L.till) {
      var need = Math.max(1, living(state).length);
      out.push({
        label: '行动：共同花费 ' + need + ' 线索，记录异星语言（每场一次）',
        cost: 1,
        can: function (s) {
          if (s.flags.lastJobAlienLanguage) return '本场已经记录过';
          var total = living(s).filter(function (p) { return p.location === L.till; })
            .reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
          return total >= need ? '' : '需要 ' + need + ' 线索';
        },
        use: function (s) {
          if (!spendGroupClues(s, L.till, need)) return { ok: false, msg: '线索不够' };
          s.flags.lastJobAlienLanguage = true;
          log(s, '剧本日志：调查员发现了一种异星语言。');
          return { ok: true, text: '已记录异星语言。' };
        }
      });
    }
    if (state.act.stage === 1) {
      enemiesAt(state, loc.id).forEach(function (e) {
        if (!isCriminal(e) || !(e.engagedWith || []).some(function (id) { return String(id) === String(inv.id); })) return;
        var x = Number(e.health) || 0;
        out.push({
          label: '快速：谈判弃掉 ' + e.name + '（' + x + ' 线索）',
          cost: 0,
          can: function (s, who) { return (Number(who.clues) || 0) >= x ? '' : '需要 ' + x + ' 线索'; },
          use: function (s, who) { return parleyCriminal(s, who, e); }
        });
      });
    }
    if (state.act.stage === 2) {
      var ba = bossParleyAbility(state, loc, inv);
      if (ba) out.push(ba);
    }
    out = out.concat(negotiateEndAbility(state, loc, inv));
    if (state.act.stage === 3) {
      var a3 = act3Ability(state, loc, inv);
      if (a3) out.push(a3);
    }
    return out;
  };

  s.hooks.choiceResolved = function (state, info) {
    if (!info) return;
    if (info.id === 'lastJobChooseGang') {
      revealGang(state, info.choice === 'bella' ? 'obannion' : 'sheldon');
      return;
    }
    if (info.id === 'lastJobBossStat') {
      var b = boss(state);
      if (!b) return;
      state.pendingChoice = {
        id: 'lastJobBossSpend', inv: info.inv, invName: info.invName,
        title: b.name + ' 谈判', text: '最多花4资源；每花1资源难度-1。',
        options: (function () {
          var max = Math.min(4, Number((playerById(state, info.inv) || {}).resources) || 0);
          var list = [];
          for (var n = 0; n <= max; n++) list.push({ key: String(n), label: '花费 ' + n + ' 资源（难度 ' + (5 - n) + '）' });
          return list;
        })(),
        data: { step: 'spend', stat: info.choice, enemyId: b.id }
      };
      return;
    }
    if (info.id === 'lastJobBossSpend') {
      var b2 = boss(state);
      var who = playerById(state, info.inv);
      if (!b2 || !who) return;
      var spend = Math.max(0, Number(info.choice) || 0);
      who.resources = Math.max(0, (Number(who.resources) || 0) - spend);
      var diff = 5 - spend;
      var stat = (info.data && info.data.stat) || (b2.key === 'lastJobSadie' ? 'will' : 'int');
      log(state, who.name + ' 花费 ' + spend + ' 资源与 ' + b2.name + '谈判，' + stat + ' 难度 ' + diff + '。');
      H.runTestThen(state, stat, diff, state.rng || Math.random, { inv: who }, function (ok) {
        if (!ok) { log(state, '谈判失败，' + b2.name + '没有让步。'); return { ok: true, state: state }; }
        var over = Math.max(0, Number(state.flags.lastTestMargin) || 0);
        var moved = Math.min(over, Number(who.clues) || 0);
        if (moved > 0) {
          who.clues -= moved;
          b2.clueOnSelf = bossClues(b2) + moved;
          log(state, '谈判成功 ' + over + ' 点：把 ' + moved + ' 个线索放到 ' + b2.name + '（' + bossClues(b2) + ' / 3）。');
        } else {
          log(state, '谈判成功，但没有可放置的线索。');
        }
        if (checkAct2Ready(state)) {
          log(state, '首领上已有3线索：推进第3幕。');
          H.advanceAct(state);
        }
        return { ok: true, state: state };
      });
      return;
    }
    if (info.id === 'lastJobAct3Source') {
      var src = (state.enemies || []).find(function (e) { return String(e.id) === String(info.choice); });
      if (!src) return;
      var targets = enemiesAt(state, src.location).filter(function (e) { return String(e.id) !== String(src.id); });
      if (!targets.length) { log(state, '「面对现实」：没有另一个敌人可承受伤害。'); return; }
      state.pendingChoice = {
        id: 'lastJobAct3Target', inv: info.inv, invName: info.invName,
        title: '面对现实', text: '选择承受 ' + src.name + ' ' + (Number(src.damage) || 0) + ' 点伤害的敌人。',
        options: targets.map(function (e) { return { key: e.id, label: e.name }; }),
        data: { step: 'target', sourceId: src.id }
      };
      return;
    }
    if (info.id === 'lastJobAct3Target') {
      var src2 = (state.enemies || []).find(function (e) { return String(e.id) === String((info.data || {}).sourceId); });
      var dst = (state.enemies || []).find(function (e) { return String(e.id) === String(info.choice); });
      if (!src2 || !dst) return;
      src2.clueOnSelf = Math.max(0, (Number(src2.clueOnSelf) || 0) - 1);
      H.damageEnemy(state, dst, Number(src2.damage) || 0);
      log(state, '「面对现实」：' + src2.name + ' 对 ' + dst.name + ' 造成 ' + (Number(src2.damage) || 0) + ' 点伤害。');
      return;
    }
    if (info.id === 'lastJobNaomiPrevent') {
      var naomi = (state.enemies || []).find(function (e) { return e.key === 'lastJobNaomi'; });
      var who2 = playerById(state, info.inv);
      if (!naomi || !who2) return;
      if (info.choice === 'yes') {
        H.takeDamage(state, who2, 1, { direct: true });
        naomi.exhausted = true;
        log(state, who2.name + ' 受到1点伤害，阻止 ' + naomi.name + ' 重整。');
      } else {
        naomi.exhausted = false;
        log(state, naomi.name + ' 每轮第一次被躲避后重整。');
      }
    }
  };

  s.hooks.roundEnd = function (state) {
    if (state.phase === 'ended' || state.pendingResolution) return;
    if (state.act.stage === 1 && (Number(state.act.progress) || 0) >= (Number(state.act.clues) || 0) && !state.pendingChoice) {
      state.pendingChoice = {
        id: 'lastJobChooseGang', inv: (living(state)[0] || {}).id || null,
        invName: '帮派据点', title: '选择要去的帮派据点',
        text: '第1幕线索已达到阈值。选择谢尔顿帮的希伯特路边酒馆，或欧巴尼恩帮的月下美人。',
        options: [
          { key: 'hibb', label: '希伯特路边酒馆（谢尔顿帮）' },
          { key: 'bella', label: '月下美人（欧巴尼恩帮）' }
        ],
        data: { holdRoundEnd: true }
      };
      log(state, '第1幕目标达成：轮末选择帮派据点。');
      return;
    }
    if (state.act.stage === 2 && checkAct2Ready(state) && !state.pendingResolution) {
      log(state, '首领上已有3线索：推进第3幕。');
      H.advanceAct(state);
      return;
    }
    if (state.act.stage === 3 && state.flags.lastJobEliteDefeated && !state.pendingResolution) {
      H.advanceAct(state);
    }
  };

  s.hooks.actAdvanced = function (state, info) {
    if (!info || !info.stage) return;
    if (info.stage === 2) {
      var g = gangOf(state);
      if (g && !boss(state)) spawn(state, BOSS_KEY[g], GANG_LOC[g]);
      var loc = state.locations[GANG_LOC[g]];
      if (loc) { loc.inPlay = true; loc.revealed = true; }
      return;
    }
    if (info.stage === 3 && !state.flags.lastJobAct3Entered) {
      state.flags.lastJobAct3Entered = true;
      var gang = gangOf(state);
      var same = GANG_LOC[gang];
      var otherKey = gang === 'sheldon' ? 'lastJobNaomi' : 'lastJobSadie';
      var other = boss(state);
      if (!other || other.key !== otherKey) {
        other = spawn(state, otherKey, same);
      }
      spawn(state, 'lastJobEnforcer', same);
      var soldierCard = findEncounterCard(state, '帮派战士');
      var soldier = H.spawnEnemy(state, 'lastJobSoldier', same);
      if (soldierCard) log(state, '第2幕背面：从遭遇牌库找出1张帮派战士，生成在' + state.locations[same].name + '。');
      else if (soldier) log(state, '第2幕背面：帮派战士生成在' + state.locations[same].name + '。');
      var cur = boss(state);
      if (cur && bossClues(cur) >= 1 && other) {
        H.damageEnemy(state, other, 2);
        log(state, '第2幕背面：在 ' + other.name + ' 上放置2点伤害。');
      }
      if (cur && bossClues(cur) > 0) {
        var targets = criminalAt(state, same).filter(function (e) {
          return !e.elite && String(e.id) !== String(cur.id);
        });
        var move = Math.min(2, bossClues(cur));
        if (targets.length && move > 0) {
          var t = targets[0];
          cur.clueOnSelf = bossClues(cur) - move;
          t.clueOnSelf = (Number(t.clueOnSelf) || 0) + move;
          log(state, '第2幕背面：从 ' + cur.name + ' 移动 ' + move + ' 个线索到 ' + t.name + '。');
        }
      }
      criminals(state).forEach(function (e) {
        if ((Number(e.clueOnSelf) || 0) > 0 || e.elite) {
          e.aloof = true;
          e.engaged = false;
          e.engagedWith = [];
        }
      });
      log(state, '第3幕开始：有线索的罪犯获得冷漠。');
    }
  };

  s.hooks.enemyDamaged = function (state, info) {
    var e = info && info.enemy;
    if (!e) return;
    if (state.act.stage === 2 && e.key && /lastJobSadie|lastJobNaomi/.test(e.key)) {
      state.flags.lastJobAct2Ready = true;
      log(state, '伤害放到 ' + e.name + ' 上：第2幕推进。');
      H.advanceAct(state);
      return;
    }
    if (!isCriminal(e)) return;
    var invs = living(state).filter(function (p) {
      return p.location === e.location && (p.threats || []).some(function (t) { return t.lastJobCrossfire; });
    });
    invs.forEach(function (inv) {
      H.runTestThen(state, 'int', 3, state.rng || Math.random, { inv: inv }, function (ok) {
        if (ok) return { ok: true, state: state };
        if (e.health > 0) e.health = Math.min(e.maxHealth, e.health + 1);
        H.takeDamage(state, inv, 1, { direct: true });
        inv.threats = (inv.threats || []).filter(function (t) { return !t.lastJobCrossfire; });
        log(state, '身陷火线：' + inv.name + ' 未能阻止，' + e.name + ' 少受1点伤害。');
        return { ok: true, state: state };
      });
    });
  };

  s.hooks.enemyEvaded = function (state, info) {
    var e = info && info.enemy;
    if (!e || e.key !== 'lastJobNaomi') return;
    if (state.flags.lastJobNaomiEvadeRound === state.round) return;
    state.flags.lastJobNaomiEvadeRound = state.round;
    state.pendingChoice = {
      id: 'lastJobNaomiPrevent', inv: (info.inv || {}).id || null,
      invName: (info.inv || {}).name || '', title: e.name + ' 重整',
      text: '每轮第一次被躲避时她会重整。所在地点任意调查员可受1点伤害阻止。',
      options: [
        { key: 'yes', label: '受到1点伤害，阻止重整' },
        { key: 'no', label: '让她重整' }
      ],
      data: {}
    };
  };

  s.hooks.enemyDefeated = function (state, info) {
    var e = info && info.enemy;
    if (!e) return;
    if (e.elite) {
      state.flags.lastJobEliteDefeated = true;
      log(state, '精英敌人 ' + e.name + ' 进入胜利区。');
    }
  };

  s.hooks.clueGained = function (state, info) {
    var inv = info && info.inv;
    var loc = info && info.location;
    if (!inv || !loc) return;
    if (/阿卡姆/.test(String(loc.traits || '')) && (Number(loc.clues) || 0) <= 0) {
      state.flags.lastJobNightlife = state.flags.lastJobNightlife || {};
      if (!state.flags.lastJobNightlife[loc.id]) {
        state.flags.lastJobNightlife[loc.id] = true;
        triggerNightlife(state, inv);
      }
    }
    enemiesAt(state, loc.id).forEach(function (e) {
      if (e.key !== 'lastJobInformant' || e.exhausted) return;
      if ((Number(inv.resources) || 0) >= 3) {
        inv.resources -= 3;
        log(state, '帮派线人：' + inv.name + ' 花费3资源。');
      } else {
        H.addDoom(state, 1);
        log(state, '帮派线人：' + inv.name + ' 没有3资源，在当前议程放1毁灭。');
      }
    });
  };

  s.hooks.testResolved = function (state, info) {
    if (!info || info.token !== 'elder_thing' || info.success) return;
    var inv = info.inv || state.inv;
    var top = (state.encounter.deck || []).splice(0, 3);
    state.encounter.discard = (state.encounter.discard || []).concat(top);
    var picks = top.filter(function (c) { return c && /罪犯/.test(String((E.CARDS[c.id] || {}).traits || c.traits || '')) || /帮派/.test(String(c && c.name || '')); });
    if (picks.length) {
      var loc = nearestUnoccupied(state, inv.location);
      spawnCriminalCard(state, picks[0], loc, inv);
      log(state, '石板失败：弃遭遇顶3张，选择1个罪犯生成在' + (state.locations[loc] || {}).name + '，与你交战。');
    } else {
      log(state, '石板失败：弃遭遇顶3张，其中没有罪犯。');
    }
  };

  s.hooks.agendaAdvanced = function (state, info) {
    if (!info) return;
    if (info.from === 1) {
      var prey = living(state).sort(function (a, b) { return (Number(b.clues) || 0) - (Number(a.clues) || 0); })[0];
      var loc = prey ? prey.location : state.inv.location;
      var enforcer = spawn(state, 'lastJobEnforcer', loc);
      if (enforcer && prey) {
        enforcer.engagedWith = [prey.id];
        enforcer.engaged = true;
      }
      state.encounter.deck = shuffle((state.encounter.deck || []).concat(state.encounter.discard || []));
      state.encounter.discard = [];
      log(state, '议程1背面：帮派打手生成并与线索最多的调查员交战；遭遇弃牌堆洗回牌库。');
    }
    if (info.terminal) {
      living(state).forEach(function (p) {
        p.trauma = p.trauma || { physical: 0, mental: 0 };
        p.trauma.physical += 1;
        H.defeatInvestigator(state, p);
      });
      state.trauma = (Number(state.trauma) || 0) + 1;
      log(state, '议程2背面：幸存的调查员全部被击败，并承受1点肉体创伤。');
      H.endGame(state, 'lose', s.loseText || '漫长的一夜吞没了你。');
    }
  };

  function triggerNightlife(state, inv) {
    var top = (state.encounter.deck || []).splice(0, 3);
    state.encounter.discard = (state.encounter.discard || []).concat(top);
    var spawned = 0;
    top.forEach(function (card) {
      if (!card) return;
      if (/帮派战士|帮派打手|帮派线人/.test(String(card.name || ''))) {
        var loc = nearestUnoccupied(state, inv.location);
        spawnCriminalCard(state, card, loc, inv);
        spawned++;
      }
    });
    log(state, '阿卡姆夜生活：弃遭遇顶3张，生成 ' + spawned + ' 个罪犯到最近无人地点。');
  }

  function spawnCriminalCard(state, card, loc, inv) {
    var name = String(card && card.name || '');
    var key = name === '帮派战士' ? 'lastJobSoldier' : name === '帮派打手' ? 'lastJobEnforcer' : 'lastJobInformant';
    var e = spawn(state, key, loc);
    if (e && inv) {
      e.engagedWith = [inv.id];
      e.engaged = true;
      log(state, e.name + ' 生成在 ' + (state.locations[loc] || {}).name + '，与 ' + inv.name + ' 交战。');
    }
    return e;
  }

  s.encounterEffects = {
    lastJobCrossfire: function (state, card, rng, inv) {
      inv.threats = inv.threats || [];
      if (!inv.threats.some(function (t) { return t.lastJobCrossfire; })) {
        inv.threats.push({
          id: 'lastJobCrossfire', name: '身陷火线', lastJobCrossfire: true,
          text: '强制：你所在地点的罪犯敌人受到伤害时，检定智力或敏捷(3)。失败则该敌人少受1伤害，你受1直接伤害，弃掉本卡。'
        });
      }
      log(state, '身陷火线放入' + inv.name + '的威胁区域。');
    },
    lastJobEndNegotiations: function (state, card, rng, inv) {
      var e = nearestCriminal(state, inv.location);
      if (!e) {
        log(state, '谈判结束没有可附属的罪犯，获得涌动。');
        H.drawEncounter(state, rng || Math.random, inv);
        return;
      }
      e.negotiationAttached = true;
      log(state, '谈判结束附属到 ' + e.name + '。');
    },
    lastJobEncSoldier: function (state, card, rng, inv) {
      var loc = nearestUnoccupied(state, inv.location);
      spawnCriminalCard(state, { name: '帮派战士' }, loc, inv);
    },
    lastJobEncEnforcer: function (state, card, rng, inv) {
      var loc = nearestUnoccupied(state, inv.location);
      var e = spawn(state, 'lastJobEnforcer', loc);
      if (e) { e.engagedWith = [inv.id]; e.engaged = true; log(state, '帮派打手生成在 ' + (state.locations[loc] || {}).name + '。'); }
    },
    lastJobEncInformant: function (state, card, rng, inv) {
      var dist = bfs(state, inv.location);
      var ids = Object.keys(dist).sort(function (a, b) { return dist[a] - dist[b]; });
      var loc = ids.find(function (id) {
        var l = state.locations[id];
        return l && l.inPlay !== false && /阿卡姆/.test(String(l.traits || '')) && (Number(l.clues) || 0) > 0;
      }) || inv.location;
      spawn(state, 'lastJobInformant', loc);
      log(state, '帮派线人生成在最近的有线索阿卡姆地点：' + (state.locations[loc] || {}).name + '。');
    },
    lastJobDream: function (state, card, rng, inv) {
      H.runTestThen(state, 'will', 3, rng || Math.random, { inv: inv }, function (ok) {
        if (!ok) H.takeHorror(state, inv, 1);
        return { ok: true, state: state };
      });
    },
    lastJobChill: function (state, card, rng, inv) {
      H.runTestThen(state, 'will', 3, rng || Math.random, { inv: inv }, function (ok) {
        if (!ok) H.takeDamage(state, inv, 1);
        return { ok: true, state: state };
      });
    },
    lastJobLocked: function (state, card, rng, inv) {
      H.runTestThen(state, 'agi', 3, rng || Math.random, { inv: inv }, function () { return { ok: true, state: state }; });
    },
    lastJobRats: function (state, card, rng, inv) {
      H.takeHorror(state, inv, 1);
    },
    lastJobFear: function (state, card, rng, inv) {
      H.runTestThen(state, 'will', 4, rng || Math.random, { inv: inv }, function (ok) {
        if (!ok) H.takeHorror(state, inv, 1);
        return { ok: true, state: state };
      });
    }
  };

  s.enemyBonus = function (state, e, key) {
    if (!e) return 0;
    if (e.key === 'lastJobSadie' && key === 'enemyFightBonus') {
      return Math.min(3, Math.floor(Number(e.damageTaken) || 0));
    }
    return 0;
  };

  if (E.registerContent) E.registerContent({ scenarios: { oa_11501: s } });
})();
