/* 86001《外神之战 / War of the Outer Gods》Single Group Mode 手工实现。
   依据官方规则书、ArkhamDB 86001–86050 卡面与场景卡。
   核心：绿/蓝/红三条阵营议程并行、每轮各放 1 毁灭；三组教团敌人与
   阵营专属遭遇；第一幕找到次元枢纽，第二幕在仪式地封印枢纽（R1）。
   蓝/绿/红任一议程走到第三张后进入外神降临终局，击败外神获胜。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var SC = E.SCENARIOS, sc = SC.oa_86001;
  if (!sc) return;
  var H = E.helpers || {};
  var P = function (x) { return 'oa_86001_' + x; };
  var L = {
    arkham: P('86014'), prov: P('86015'), athenaeum: P('86016'), arcade: P('86017'),
    montreal: P('86018'), chateau: P('86019'), shrine: P('86020'), ny: P('86021'),
    pit: P('86022'), penthouse: P('86023'), hub: P('86024')
  };
  var RITUAL = [L.athenaeum, L.shrine, L.pit];
  var CITIES = { blue: L.prov, green: L.montreal, red: L.ny };
  var CITY_TRAITS = {
    oa_86001_86015: '普罗维登斯',
    oa_86001_86018: '蒙特利尔',
    oa_86001_86021: '纽约城'
  };
  var BOSS = { blue: P('e_86035'), green: P('e_86041'), red: P('e_86047') };
  var AGENDA_CARDS = {
    blue: ['86002', '86003', '86004'], green: ['86005', '86006', '86007'], red: ['86008', '86009', '86010']
  };
  var AGENDA_NAMES = {
    blue: ['召唤西勒诺斯', '召唤推进', '召唤将成'],
    green: ['卵的孵化', '孵化推进', '孵化将成'],
    red: ['虫群增殖', '增殖推进', '增殖将成']
  };
  var FINAL_CARD = { blue: '86034', green: '86040', red: '86046' };
  var FINAL_NAME = { blue: '西勒诺斯降临', green: '卵的孵化', red: '艾泽尔-赞-雷兹尔出现' };
  var BOSS_NAME = { blue: '西勒诺斯', green: '梅根-阿卡特', red: '艾泽尔-赞-雷兹尔' };
  var COLORS = ['green', 'blue', 'red'];
  var HUB = 'wogHub';

  function log(st, s) { if (H.log) H.log(st, s); }
  function living(st) { return (st.players || []).filter(function (p) { return !p.defeated && !p.killed; }); }
  function lead(st) { return (st.players || []).find(function (p) { return p.lead; }) || (st.players || [])[0]; }
  function pget(st, id) { return (st.players || []).find(function (p) { return String(p.id) === String(id); }); }
  function loc(st, id) { return (st.locations || {})[id] || null; }
  function groupSize(st) { return Math.max(1, living(st).length); }
  function hub(st) { return (st.storyAssets || []).find(function (a) { return a.key === HUB; }); }
  function tracks(st) { st.flags = st.flags || {}; st.flags.wogTracks = st.flags.wogTracks || { green: 0, blue: 0, red: 0 }; return st.flags.wogTracks; }
  function stages(st) { st.flags.wogStages = st.flags.wogStages || { green: 0, blue: 0, red: 0 }; return st.flags.wogStages; }
  function limitAvailable(st, key, n) {
    st.flags = st.flags || {}; st.flags.wogLimits = st.flags.wogLimits || {};
    return (Number(st.flags.wogLimits[key]) || 0) < n;
  }
  function useRoundLimit(st, key) {
    st.flags = st.flags || {}; st.flags.wogLimits = st.flags.wogLimits || {};
    st.flags.wogLimits[key] = (Number(st.flags.wogLimits[key]) || 0) + 1;
  }
  function gameLimitAvailable(st, key) {
    st.flags = st.flags || {}; st.flags.wogGameLimits = st.flags.wogGameLimits || {};
    return !st.flags.wogGameLimits[key];
  }
  function useGameLimit(st, key) {
    st.flags = st.flags || {}; st.flags.wogGameLimits = st.flags.wogGameLimits || {};
    st.flags.wogGameLimits[key] = true;
  }
  function resetRoundLimits(st) { st.flags.wogLimits = {}; }
  function shuffle(a, rng) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor((rng || Math.random)() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function addEnemyDef(key, def) { E.ENEMIES[key] = Object.assign(E.ENEMIES[key] || {}, def); }
  function enemy(st, key) { return (st.enemies || []).find(function (e) { return e.key === key && Number(e.health) > 0; }); }
  function factionOf(e) {
    if (!e) return null;
    if (e.key === P('e_86025') || e.key === P('e_86035') || e.key === P('e_86036') || e.key === P('e_86037') || e.key === P('e_86038')) return 'blue';
    if (e.key === P('e_86027') || e.key === P('e_86040') || e.key === P('e_86041') || e.key === P('e_86042') || e.key === P('e_86043') || e.key === P('e_86044')) return 'green';
    if (e.key === P('e_86029') || e.key === P('e_86046') || e.key === P('e_86047') || e.key === P('e_86048') || e.key === P('e_86049')) return 'red';
    return null;
  }
  function mutation(e, n, st) {
    if (!e) return 0;
    var inc = Number(n) || 0;
    if (inc <= 0) return Number(e.mutations) || 0;
    var bonus = 0;
    if (st && enemy(st, P('e_86042'))) bonus = 1;
    var total = inc + bonus;
    e.mutations = (Number(e.mutations) || 0) + total;
    if (e.key === P('e_86042')) {
      e.health = (Number(e.health) || 0) + total;
      e.maxHealth = (Number(e.maxHealth) || 0) + total;
    }
    if (bonus) log(st, '卑鄙护卵者的强制：本次突变额外 +1。');
    return e.mutations;
  }
  function locationLinks(st, id) {
    var l = loc(st, id); return (l && l.links) || [];
  }
  function nearestOtherFactionEnemy(st, e) {
    var color = factionOf(e), from = e.location;
    if (!color || !from) return null;
    var q = [from], seen = {}, prev = {}; seen[from] = true;
    var goal = null;
    while (q.length && !goal) {
      var cur = q.shift();
      var cands = (st.enemies || []).filter(function (x) { return x !== e && x.health > 0 && factionOf(x) && factionOf(x) !== color && x.location === cur; });
      if (cands.length) { goal = cands.sort(function (a, b) { return (Number(a.health) || 0) - (Number(b.health) || 0); })[0]; break; }
      locationLinks(st, cur).forEach(function (n) { if (!seen[n] && loc(st, n)) { seen[n] = true; prev[n] = cur; q.push(n); } });
    }
    if (!goal) return null;
    var step = goal.location, path = [goal.location];
    while (step && prev[step]) { step = prev[step]; path.unshift(step); }
    return { enemy: goal, step: path.length > 1 ? path[1] : goal.location, distance: path.length - 1 };
  }
  function warringAttack(st, e, target) {
    var dmg = Math.max(1, Number(e.damage) || 1);
    var times = 1 + (Number(e.swarmCards) || 0);
    for (var i = 0; i < times && target.health > 0; i++) {
      target.health = (Number(target.health) || 0) - dmg;
      log(st, e.name + (times > 1 ? ' 的蜂拥体' : '') + ' 攻击 ' + target.name + '，造成 ' + dmg + ' 点伤害。');
    }
    if (target.health > 0) return false;
    st.enemies = (st.enemies || []).filter(function (x) { return x !== target; });
    st.encounter.discard.push({ key: target.key, name: target.name, type: 'enemy' });
    wogDoom(st, factionOf(e), 1);
    log(st, target.name + ' 被同场战争击败；' + (factionOf(e) === 'blue' ? '蓝色' : factionOf(e) === 'green' ? '绿色' : '红色') + '议程 +1 毁灭。');
    return true;
  }
  function spawn(st, key, location, extra) {
    var e = H.spawnEnemy ? H.spawnEnemy(st, key, location) : null;
    if (e && extra) {
      if (extra.exhausted) { e.exhausted = true; e.ready = false; }
      if (extra.mutations) mutation(e, extra.mutations, st);
      if (extra.swarming) {
        e.swarmCards = (e.swarmCards || 0) + extra.swarming;
        e.health += extra.swarming;
        e.maxHealth = (Number(e.maxHealth) || e.health) + extra.swarming;
        e.cannotDefeat = true;
        e.swarmCannotDefeat = true;
      }
    }
    return e;
  }
  function factionEnemyCount(st, color) {
    return (st.enemies || []).filter(function (e) { return e.health > 0 && factionOf(e) === color; }).length;
  }
  function leadFaction(st) {
    var best = COLORS[0], bestStage = -1, bestDoom = -1, bestEnemies = -1;
    COLORS.forEach(function (c) {
      var stage = Number(stages(st)[c]) || 0;
      var doom = Number(tracks(st)[c]) || 0;
      var enemies = factionEnemyCount(st, c);
      if (stage > bestStage || (stage === bestStage && doom > bestDoom)
        || (stage === bestStage && doom === bestDoom && enemies > bestEnemies)) {
        best = c; bestStage = stage; bestDoom = doom; bestEnemies = enemies;
      }
    });
    return best;
  }
  function updateAgendaDisplay(st) {
    if (st.flags.wogFinal) return;
    var best = leadFaction(st), n = tracks(st)[best] || 0;
    var s = stages(st)[best] || 0;
    st.agenda = st.agenda || {};
    st.agenda.stage = 1;
    st.agenda.max = 6;
    st.agenda.doom = Math.max(0, n);
    st.agenda.label = AGENDA_NAMES[best][Math.min(2, Math.max(0, s - 1))];
    st.agenda.cardId = AGENDA_CARDS[best][Math.min(2, Math.max(0, s - 1))];
    if (st.agenda.stages && st.agenda.stages[0]) {
      st.agenda.stages[0].label = '议程 · ' + st.agenda.label;
      st.agenda.stages[0].cardId = st.agenda.cardId;
    }
    st.flags.wogLead = best;
  }
  function ensureAgendaState(st) {
    st.agenda = st.agenda || {};
    st.agenda.stages = [{ doom: 6, label: '三方密谋', cardId: '86005', terminal: true }];
    st.agenda.stage = 1;
    st.agenda.max = 6;
    st.agenda.doom = 0;
  }

  /* 将毁灭放到指定阵营议程。所有本剧本内部的毁灭都走这里。 */
  function wogDoom(st, color, n) {
    n = Number(n) || 0;
    if (n <= 0) return;
    if (st.flags.wogEpicMode && typeof sc.epicDoom === 'function') { sc.epicDoom(st, color, n); return; }
    st.flags.wogWards = st.flags.wogWards || { green: 0, blue: 0, red: 0 };
    var ward = Number(st.flags.wogWards[color]) || 0;
    if (ward > 0) {
      var prevented = Math.min(ward, n);
      st.flags.wogWards[color] = ward - prevented;
      n -= prevented;
      log(st, (color === 'blue' ? '蓝' : color === 'green' ? '绿' : '红') + '色议程的界护抵消 ' + prevented + ' 点毁灭（剩余界护 ' + st.flags.wogWards[color] + '）。');
      if (n <= 0) return;
    }
    if (st.flags.wogFinal) {
      var f = st.flags.wogFinal;
      var oldFinal = Number(tracks(st)[f]) || 0;
      tracks(st)[f] = oldFinal + n;
      st.agenda.doom = oldFinal;
      H.addDoom(st, n);
      st.agenda.doom = tracks(st)[f];
      return;
    }
    var t = tracks(st);
    st.agenda.doom = t[color] || 0;
    st.flags.wogPending = { color: color, amount: n };
    H.addDoom(st, n);
  }

  /* 按单组模式推进一个阵营议程；返回是否进入终局。 */
  function advanceTrack(st, color) {
    if (st.flags && st.flags.wogFinal) return false;
    var t = tracks(st), s = stages(st);
    var old = t[color] || 0;
    if (old < 6) return false;
    t[color] = old - 6;
    s[color] = (s[color] || 0) + 1;
    log(st, (color === 'blue' ? '蓝' : color === 'green' ? '绿' : '红') + '色议程推进到第 ' + s[color] + ' 张。');
    if (s[color] >= 3) {
      enterFinal(st, color);
      return true;
    }
    if (color === 'blue') {
      if (s.blue === 1) {
        addEncounterCopy(st, ['86038', '86038']);
        addEncounterCopy(st, ['86039', '86039', '86039']);
        spawn(st, P('e_86037'), L.athenaeum);
        log(st, '胡吝纫合兆使在空天图书馆生成。');
      } else if (s.blue === 2) {
        spawn(st, P('e_86036'), L.athenaeum);
        log(st, '难逃巨腭在空天图书馆生成。');
      }
    } else if (color === 'green') {
      if (s.green === 1) {
        addEncounterCopy(st, ['86044', '86044']);
        addEncounterCopy(st, ['86045', '86045', '86045']);
        spawn(st, P('e_86043'), L.shrine);
        log(st, '可怕的修格斯在梅根-阿卡特圣地生成。');
      } else if (s.green === 2) {
        spawn(st, P('e_86042'), L.shrine);
        log(st, '卑鄙护卵者在梅根-阿卡特圣地生成。');
      }
    } else if (color === 'red') {
      if (s.red === 1) {
        addEncounterCopy(st, ['86049', '86049', '86049']);
        addEncounterCopy(st, ['86050', '86050']);
        spawn(st, P('e_86049'), L.pit, { swarming: 2 });
        log(st, '三重蝗在火坑生成，并获得蜂拥2。');
      } else if (s.red === 2) {
        spawn(st, P('e_86048'), L.pit, { swarming: 6 });
        log(st, '嗡鸣虫群在火坑生成，并获得蜂拥6。');
      }
    }
    if (t[color] >= 6) advanceTrack(st, color);
    return false;
  }

  function applyFinalTraits(st, color) {
    (st.enemies || []).forEach(function (e) {
      if (!e || e.health <= 0 || factionOf(e) !== color) return;
      e.aloof = false;
      e.warring = false;
      e.hunter = true;
    });
  }

  function enterFinal(st, color) {
    if (st.flags.wogFinal) return;
    st.flags.wogFinal = color;
    applyFinalTraits(st, color);
    var h = hub(st); if (h) { h.side = 'destruction'; h.sealed = false; }
    if (h && !h.inPlay) { h.inPlay = true; const l = loc(st, L.hub); if (l) { l.inPlay = true; l.revealed = true; } }
    COLORS.forEach(function (c) { if (c !== color) tracks(st)[c] = 0; });
    var boss = spawn(st, BOSS[color], L.hub);
    if (boss) {
      var hp = (st.flags.wogEpicMode && typeof sc.epicBossHealthFor === 'function')
        ? sc.epicBossHealthFor(st, color)
        : (Number(boss.healthPerInvestigator ? boss.health : boss.maxHealth) || 1);
      boss.health = Math.max(0, Number(hp) || 0);
      boss.maxHealth = Math.max(0, Number(hp) || 0);
    }
    log(st, '外神降临：' + BOSS_NAME[color] + ' 在次元枢纽生成。');
    if (st.flags.wogEpicMode && typeof sc.epicEnterFinal === 'function') sc.epicEnterFinal(st, color);
    st.agenda = st.agenda || {};
    st.agenda.stages = [{ doom: 9, label: FINAL_NAME[color], cardId: FINAL_CARD[color], terminal: true }];
    st.agenda.stage = 1;
    st.agenda.max = 9;
    st.agenda.doom = tracks(st)[color] || 0;
    st.agenda.label = FINAL_NAME[color];
    st.agenda.cardId = FINAL_CARD[color];
    if (st.agenda.stages && st.agenda.stages[0]) { st.agenda.stages[0].label = '议程 · ' + FINAL_NAME[color]; st.agenda.stages[0].cardId = FINAL_CARD[color]; }
    if (st.act) { st.act.stage = 99; st.act.label = '决战外神'; st.act.clues = 0; }
  }

  function addEncounterCopy(st, arr) {
    st.encounter = st.encounter || { deck: [], discard: [], setAside: [] };
    arr.forEach(function (code) {
      code = String(code).replace(/^e_/, '');
      var c = (st.encounter.setAside || []).find(function (x) { return String(x.code) === code; });
      if (!c) {
        var ek = P('e_' + code);
        var def = E.ENEMIES[ek];
        c = def
          ? { key: ek, code: code, name: def.name, enemy: ek, type: 'enemy' }
          : { key: P('t_' + code), code: code, name: code, type: 'treachery', effect: 'wogInevitable' };
      }
      st.encounter.deck.push(Object.assign({}, c));
    });
    if (st.encounter.deck.length) shuffle(st.encounter.deck, st.rng || Math.random);
    log(st, '有 ' + arr.length + ' 张阵营卡洗入遭遇牌堆。');
  }

  /* ---------- 敌人 ---------- */
  addEnemyDef(P('e_86025'), { cardId: '86025', name: '虚无主义占星师', traits: 'Humanoid. Cultist. 蓝', fight: 3, evade: 1, health: 2, horror: 1, aloof: true, warring: true, text: '冷漠。交兵。' });
  addEnemyDef(P('e_86027'), { cardId: '86027', name: '乐园狂信徒', traits: 'Humanoid. Cultist. 绿', fight: 2, evade: 3, health: 2, damage: 1, aloof: true, warring: true, text: '冷漠。交兵。' });
  addEnemyDef(P('e_86029'), { cardId: '86029', name: '虫群信徒', traits: 'Humanoid. Cultist. 红', fight: 2, evade: 2, health: 2, damage: 1, aloof: true, warring: true, text: '冷漠。交兵。' });
  addEnemyDef(P('e_86037'), { cardId: '86037', name: '胡吝纫合兆使', traits: 'Monster. 蓝', fight: 3, evade: 2, health: 4, damage: 1, horror: 2, warring: true, text: '交兵。' });
  addEnemyDef(P('e_86036'), { cardId: '86036', name: '难逃巨腭', traits: 'Humanoid. Servitor. Elite. 蓝', fight: 3, evade: 5, health: 8, damage: 1, horror: 2, hunter: true, text: '猎人。蓝色遭遇卡的“决定”必须选两项。' });
  addEnemyDef(P('e_86035'), { cardId: '86035', name: '西勒诺斯', boss: true, elite: true, traits: 'Ancient One. Elite. 蓝', fight: 4, evade: 4, health: 8, healthPerInvestigator: true, damage: 1, horror: 3, hunter: true, massive: true, text: '外神。猎人。巨大。' });
  addEnemyDef(P('e_86043'), { cardId: '86043', name: '可怕的修格斯', traits: 'Monster. Shoggoth. Mutated. 绿', fight: 4, evade: 2, health: 4, horror: 1, retaliate: true, warring: true, text: '反击。交兵。每次攻击后获得1突变。' });
  addEnemyDef(P('e_86042'), { cardId: '86042', name: '卑鄙护卵者', traits: 'Monster. Servitor. Mutated. Elite. 绿', fight: 4, evade: 3, health: 7, damage: 2, horror: 1, hunter: true, retaliate: true, text: '猎人。反击。每有1突变生命+1。' });
  addEnemyDef(P('e_86044'), { cardId: '86044', name: '乐园引领者', traits: 'Humanoid. Mutated. 绿', fight: 3, evade: 1, health: 3, damage: 1, aloof: true, retaliate: true, warring: true, text: '冷漠。反击。交兵。轮末获得1突变。' });
  addEnemyDef(P('e_86041'), { cardId: '86041', name: '梅根-阿卡特', boss: true, elite: true, traits: 'Ancient One. Mutated. Elite. 绿', fight: 3, evade: 5, health: 8, healthPerInvestigator: true, damage: 3, horror: 1, hunter: true, massive: true, retaliate: true, text: '外神。猎人。巨大。反击。' });
  addEnemyDef(P('e_86048'), { cardId: '86048', name: '嗡鸣虫群', traits: 'Monster. Insect. Servitor. Elite. 红', fight: 3, evade: 3, health: 1, damage: 1, horror: 1, hunter: true, text: '猎人。蜂拥6。' });
  addEnemyDef(P('e_86049'), { cardId: '86049', name: '三重蝗', traits: 'Creature. Insect. 红', fight: 3, evade: 1, health: 1, damage: 1, horror: 1, warring: true, text: '蜂拥2。交兵。' });
  addEnemyDef(P('e_86047'), { cardId: '86047', name: '艾泽尔-赞-雷兹尔', boss: true, elite: true, traits: 'Ancient One. Elite. 红', fight: 5, evade: 3, health: 7, healthPerInvestigator: true, damage: 2, horror: 2, hunter: true, massive: true, text: '外神。猎人。巨大。' });
  addEnemyDef(P('e_86038'), { cardId: '86038', name: '空灵实体', traits: 'Monster. 蓝', fight: 2, evade: 1, health: 3, horror: 1, warring: true, text: '交兵。' });

  /* ---------- 遭遇 ---------- */
  function enc(key, code, name, extra) {
    return Object.assign({ key: P(key), code: code, name: name, type: 'treachery', encounter: key }, extra || {});
  }
  var T = {
    decay: function () { return enc('t_86026', '86026', '死亡凋零', { text: '显现 - 选择一项：在蓝色密谋放1毁灭；你和每张支援受1直接伤害；移除1张道具支援。', effect: 'wogDecay' }); },
    predator: function () { return enc('t_86028', '86028', '掠食者的呼唤', { text: '显现 - 叠加到最近的绿色敌人；若为突变敌人，放1突变。没有绿色敌人则涌动。', effect: 'wogPredator' }); },
    locust: function () { return enc('t_86030', '86030', '蝗虫大餐', { text: '显现 - 意志(2)，每张蜂拥卡难度+1；失败受2恐惧，差4改为3。', test: { stat: 'will', difficulty: 2, fail: { horror: 2 } }, effect: 'wogLocust' }); },
    hellfire: function () { return enc('t_86031', '86031', '地狱之火', { text: '显现 - 敏捷(4)；失败受2伤害或在所在地放2线索；若至少有4线索则两者都做。', test: { stat: 'agi', difficulty: 4 }, effect: 'wogHellfire' }); },
    ravages: function () { return enc('t_86032', '86032', '战后残迹', { text: '显现 - 每个非精英敌人移动并攻击，如同敌军阶段；攻击后不横置。未造成攻击则涌动。', effect: 'wogRavages' }); },
    sleep: function () { return enc('t_86033', '86033', '熟睡之时', { text: '显现 - 对每个在场敌人最多的阵营，在其议程放1毁灭；没有敌人则涌动。', effect: 'wogSleep' }); },
    inevitable: function () { return enc('t_86039', '86039', '宿命终结', { text: '显现 - 选择一项：蓝色密谋放1毁灭；移除手中3张卡；移除牌库顶6张，弱点洗回。', effect: 'wogInevitable' }); },
    hunt: function () { return enc('t_86045', '86045', '穷追猛打', { text: '显现 - 给最高战斗的突变敌人放1突变；它重整、移动到你的地点、交战并攻击。没有突变敌人则涌动。', effect: 'wogHunt' }); },
    transmogrify: function () { return enc('t_86050', '86050', '原形惊变', { text: '显现 - 将你控制的一张支援面朝下放在昆虫敌人下作为蜂拥卡；没有昆虫则检索三重蝗生成。', effect: 'wogTransmogrify' }); },
    ethereal: function () { return Object.assign(enc('e_86038x', '86038', '空灵实体'), { type: 'enemy', enemy: P('e_86038'), text: '交兵。生成：空天图书馆。' }); },
    hune: function () { return Object.assign(enc('e_86037x', '86037', '胡吝纫合兆使'), { type: 'enemy', enemy: P('e_86037') }); },
    stargazer: function () { return Object.assign(enc('e_86025x', '86025', '虚无主义占星师'), { type: 'enemy', enemy: P('e_86025'), spawnAt: L.athenaeum }); },
    zealot: function () { return Object.assign(enc('e_86027x', '86027', '乐园狂信徒'), { type: 'enemy', enemy: P('e_86027'), spawnAt: L.shrine }); },
    disciple: function () { return Object.assign(enc('e_86029x', '86029', '虫群信徒'), { type: 'enemy', enemy: P('e_86029'), spawnAt: L.pit }); },
    shoggoth: function () { return Object.assign(enc('e_86043x', '86043', '可怕的修格斯'), { type: 'enemy', enemy: P('e_86043') }); },
    bringer: function () { return Object.assign(enc('e_86044x', '86044', '乐园引领者'), { type: 'enemy', enemy: P('e_86044') }); },
    trylogog: function () { return Object.assign(enc('e_86049x', '86049', '三重蝗'), { type: 'enemy', enemy: P('e_86049') }); }
  };
  function deckCard(st, card) {
    st.encounter = st.encounter || { deck: [], discard: [], setAside: [] };
    st.encounter.discard.push(card);
  }
  sc.registerEncounters = function () {
    sc.encounters = [
      T.stargazer(), T.decay(), T.decay(), T.zealot(), T.predator(), T.predator(),
      T.disciple(), T.locust(), T.locust(), T.hellfire(), T.hellfire(), T.hellfire(),
      T.ravages(), T.ravages(), T.sleep(), T.sleep(), T.ethereal(), T.bringer(), T.trylogog()
    ];
  };

  E.registerEncounterEffect('wogDecay', function (st, card, rng, inv) {
    var items = ((inv && inv.assets) || []).filter(function (a) { return a && typeof a === 'object' && /Item/i.test(String(a.traits || '')); });
    var opts = [{ key: 'doom', label: '蓝色议程放1毁灭' }, { key: 'damage', label: '你和每张支援受1直接伤害' }];
    if (items.length) opts.push({ key: 'item', label: '选择1张道具支援移出游戏' });
    makeDecision(st, 'wogDecay', inv, '死亡凋零', '选择一项。', opts);
  });
  E.registerEncounterEffect('wogInevitable', function (st, card, rng, inv) {
    makeDecision(st, 'wogInevitable', inv, '宿命终结', '选择一项。', [
      { key: 'doom', label: '蓝色议程放1毁灭' },
      { key: 'hand3', label: '移除手中3张卡' },
      { key: 'deck6', label: '移除牌库顶6张，弱点洗回' }
    ]);
  });
  function nearestEnemiesOfFaction(st, from, color) {
    var q = [from], seen = {}, prev = {};
    seen[from] = true;
    while (q.length) {
      var cur = q.shift();
      var at = (st.enemies || []).filter(function (x) { return x.health > 0 && factionOf(x) === color && x.location === cur; });
      if (at.length) {
        var low = Math.min.apply(null, at.map(function (x) { return Number(x.health) || 0; }));
        return at.filter(function (x) { return (Number(x.health) || 0) === low; });
      }
      locationLinks(st, cur).forEach(function (n) { if (!seen[n] && loc(st, n)) { seen[n] = true; prev[n] = cur; q.push(n); } });
    }
    return [];
  }
  function nearestEnemyOfFaction(st, from, color) {
    return nearestEnemiesOfFaction(st, from, color)[0] || null;
  }
  function attachPredator(st, g) {
    g.attachments = g.attachments || [];
    g.attachments.push({ cardId: '86028', name: '掠食者的呼唤' });
    g.fightBonus = (Number(g.fightBonus) || 0) + 1;
    g.evadeBonus = (Number(g.evadeBonus) || 0) + 1;
    g.damageBonus = (Number(g.damageBonus) || 0) + 1;
    g.horrorBonus = (Number(g.horrorBonus) || 0) + 1;
    if (/Mutated/i.test(String(g.traits || ''))) mutation(g, 1, st);
    log(st, '掠食者的呼唤叠加到最近的绿色敌人 ' + g.name + '。');
  }

  E.registerEncounterEffect('wogPredator', function (st, card, rng, inv) {
    var list = nearestEnemiesOfFaction(st, inv.location, 'green');
    if (!list.length) { log(st, '没有绿色敌人：掠食者的呼唤涌动。'); drawExtraEncounter(st, rng); return; }
    if (list.length === 1) { attachPredator(st, list[0]); return; }
    st.pendingChoice = {
      id: 'wogPredatorTarget', inv: inv && inv.id, invName: inv && inv.name, title: '掠食者的呼唤',
      text: '多名绿色敌人距离相同，由首席调查员选择叠加目标。',
      options: list.map(function (e) { return { key: e.id, label: e.name }; })
    };
  });
  E.registerEncounterEffect('wogLocust', function (st, card, rng, inv) {
    var swarms = (st.enemies || []).reduce(function (n, e) { return n + (Number(e.swarmCards) || 0); }, 0);
    H.runTestThen(st, 'will', 2 + swarms, rng, { inv: inv }, function (ok, by) {
      if (ok) return;
      H.takeHorror(st, inv, by >= 4 ? 3 : 2);
    });
  });
  E.registerEncounterEffect('wogHellfire', function (st, card, rng, inv) {
    H.runTestThen(st, 'agi', 4, rng, { inv: inv }, function (ok) {
      if (ok) return;
      var clues = Number(inv.clues) || 0;
      if (clues >= 4) {
        H.takeDamage(st, inv, 2);
        var l = loc(st, inv.location); if (l) l.clues = (Number(l.clues) || 0) + 2;
        log(st, '地狱之火：至少4线索，受到2伤害并在所在地放置2线索。');
        return;
      }
      st.pendingChoice = {
        id: 'wogHellfire', inv: inv.id, invName: inv.name, title: '地狱之火', text: '选择一项。',
        options: [{ key: 'damage', label: '受到2伤害' }, { key: 'clues', label: '在所在地放置2线索' }]
      };
    });
  });
  E.registerEncounterEffect('wogRavages', function (st, card, rng, inv) {
    var attacked = 0;
    (st.enemies || []).filter(function (e) { return e.health > 0 && !e.elite && !e.boss; }).forEach(function (e) {
      if (e.exhausted) return;
      e.location = inv.location; e.engaged = true; e.engagedWith = (e.engagedWith || []).concat([inv.id]);
      H.takeDamage(st, inv, Number(e.damage) || 0);
      H.takeHorror(st, inv, Number(e.horror) || 0);
      attacked++;
    });
    if (!attacked) { log(st, '没有攻击：战后残迹涌动。'); drawExtraEncounter(st, rng); }
  });
  E.registerEncounterEffect('wogSleep', function (st, card, rng, inv) {
    var counts = { green: 0, blue: 0, red: 0 };
    (st.enemies || []).forEach(function (e) { if (e.health > 0) { var f = factionOf(e); if (f) counts[f]++; } });
    var max = Math.max(counts.green, counts.blue, counts.red);
    if (max === 0) { log(st, '没有敌人：熟睡之时涌动。'); drawExtraEncounter(st, rng); return; }
    var tied = COLORS.filter(function (c) { return counts[c] === max; });
    tied.forEach(function (c) { wogDoom(st, c, 1); });
    log(st, '熟睡之时：' + tied.map(function (c) { return c === 'blue' ? '蓝' : c === 'green' ? '绿' : '红'; }).join('/') + '色阵营并列最多，各放1毁灭。');
  });
  E.registerEncounterEffect('wogHunt', function (st, card, rng, inv) {
    var e = (st.enemies || []).filter(function (x) { return x.health > 0 && /Mutated/i.test(String(x.traits || '')); })
      .sort(function (a, b) { return (Number(b.fight) || 0) - (Number(a.fight) || 0); })[0];
    if (!e) { log(st, '没有突变敌人：穷追猛打涌动。'); drawExtraEncounter(st, rng); return; }
    mutation(e, 1, st); e.exhausted = false; e.ready = true;
    e.location = inv.location; e.engaged = true; e.engagedWith = [inv.id];
    H.enemyAttackNow(st, e, inv);
    log(st, e.name + ' 追到 ' + inv.name + ' 并攻击。');
  });
  function assetName(a) { return a && typeof a === 'object' ? (a.name || a.cardId || a.key) : String(a || '支援'); }
  function cardName(c) { return c && typeof c === 'object' ? (c.name || c.title || c.cardId || c.code || c.key) : String(c || '卡牌'); }
  function promptHand3(st, inv) {
    st.flags.wogHandPick = st.flags.wogHandPick || [];
    var picked = st.flags.wogHandPick;
    var options = (inv.hand || []).map(function (c, i) { return { key: String(i), label: cardName(c) }; })
      .filter(function (o) { return picked.indexOf(Number(o.key)) < 0; });
    if (!options.length || picked.length >= 3) {
      var idxs = picked.slice(); st.flags.wogHandPick = [];
      inv.hand = (inv.hand || []).filter(function (c, i) { return idxs.indexOf(i) < 0; });
      return;
    }
    st.pendingChoice = {
      id: 'wogInevitableHand', inv: inv.id, invName: inv.name, title: '宿命终结',
      text: '选择要移出游戏的卡牌（' + (picked.length + 1) + '/3）。',
      options: options
    };
  }
  function putUnderInsect(st, inv, insect, index) {
    var asset = (inv.assets || [])[index];
    if (asset === undefined) return;
    inv.assets = inv.assets.filter(function (a, i) { return i !== index; });
    insect.swarmCards = (Number(insect.swarmCards) || 0) + 1;
    insect.maxHealth = (Number(insect.maxHealth) || Number(insect.health) || 0) + 1;
    insect.health = (Number(insect.health) || 0) + 1;
    log(st, assetName(asset) + ' 被放在 ' + insect.name + ' 下作为蜂拥卡。');
  }
  function findTrylogog(st) {
    var decks = [st.encounter && st.encounter.deck, st.encounter && st.encounter.discard];
    for (var d = 0; d < decks.length; d++) {
      var arr = decks[d] || [];
      var idx = arr.findIndex(function (c) { return String(c.code) === '86049'; });
      if (idx >= 0) return { card: arr.splice(idx, 1)[0], deck: d };
    }
    return null;
  }
  E.registerEncounterEffect('wogTransmogrify', function (st, card, rng, inv) {
    var insect = (st.enemies || []).find(function (e) { return e.health > 0 && /Insect/i.test(String(e.traits || '')); });
    if (!insect) {
      var found = findTrylogog(st);
      var e2 = spawn(st, P('e_86049'), inv.location);
      if (found) log(st, '原形惊变从遭遇' + (found.deck === 0 ? '牌堆' : '弃牌堆') + '检索三重蝗并生成。');
      else log(st, '遭遇牌堆与弃牌堆没有三重蝗，原形惊变直接生成三重蝗。');
      if (e2) log(st, '原形惊变生成三重蝗。');
      if (st.encounter && st.encounter.deck) shuffle(st.encounter.deck, typeof rng === 'function' ? rng : (typeof st.rng === 'function' ? st.rng : Math.random));
      return;
    }
    var assets = inv.assets || [];
    if (!assets.length) { log(st, '没有可转化的支援。'); return; }
    if (assets.length === 1) { putUnderInsect(st, inv, insect, 0); return; }
    st.pendingChoice = {
      id: 'wogTransmogrifyAsset', inv: inv.id, invName: inv.name, title: '原形惊变',
      text: '选择一张你控制的支援，面朝下放在昆虫敌人下作为蜂拥卡。',
      options: assets.map(function (a, i) { return { key: String(i), label: assetName(a) }; }),
      data: { insectId: insect.id }
    };
  });
  function drawExtraEncounter(st, rng) {
    if (st.encounter && st.encounter.deck && st.encounter.deck.length) {
      var c = st.encounter.deck.shift(); H.resolveEncounterCard(st, c, rng, st.inv);
    }
  }

  /* ---------- Setup ---------- */
  function buildDeck(st) {
    st.encounter = { deck: [], discard: [], setAside: [] };
    sc.registerEncounters();
    st.encounter.deck = sc.encounters.map(function (c) { return Object.assign({}, c); });
    st.encounter.setAside = [
      Object.assign(enc('e_86038s', '86038', '空灵实体'), { type: 'enemy', enemy: P('e_86038') }),
      enc('t_86039s', '86039', '宿命终结'),
      Object.assign(enc('e_86044s', '86044', '乐园引领者'), { type: 'enemy', enemy: P('e_86044') }),
      Object.assign(enc('e_86049s', '86049', '三重蝗'), { type: 'enemy', enemy: P('e_86049') }),
      enc('t_86050s', '86050', '原形惊变'),
      Object.assign(enc('e_86036s', '86036', '难逃巨腭'), { type: 'enemy', enemy: P('e_86036') }),
      Object.assign(enc('e_86042s', '86042', '卑鄙护卵者'), { type: 'enemy', enemy: P('e_86042') }),
      Object.assign(enc('e_86048s', '86048', '嗡鸣虫群'), { type: 'enemy', enemy: P('e_86048') }),
      Object.assign(enc('e_86043s', '86043', '可怕的修格斯'), { type: 'enemy', enemy: P('e_86043') }),
      Object.assign(enc('e_86037s', '86037', '胡吝纫合兆使'), { type: 'enemy', enemy: P('e_86037') })
    ];
    shuffle(st.encounter.deck, st.rng || Math.random);
  }

  sc.hooks = {};
  sc.hooks.enemyPhaseStart = function (st) {
    (st.enemies || []).forEach(function (e) {
      if (!e || e.health <= 0 || !e.warring) return;
      e.skipEnemyPhase = true;
      e.engaged = false; e.engagedWith = [];
      var best = nearestOtherFactionEnemy(st, e);
      if (!best) return;
      if (best.distance <= 0) { warringAttack(st, e, best.enemy); return; }
      if (best.step && best.step !== e.location) {
        var from = e.location; e.location = best.step;
        log(st, e.name + ' 向 ' + ((loc(st, best.step) || {}).name || best.step) + ' 进军（交兵）。');
        if (H.runScenarioHook) H.runScenarioHook(st, 'enemyMoved', { enemy: e, from: from, to: e.location });
      }
    });
    (st.enemies || []).forEach(function (e) { if (e) e.skipEnemyPhase = !!e.warring; });
  };
  sc.hooks.setup = function (st) {
    st.flags = st.flags || {};
    st.flags.wogTracks = { green: 0, blue: 0, red: 0 };
    st.flags.wogStages = { green: 0, blue: 0, red: 0 };
    st.flags.wogStoryAssets = ['86051', '86052', '86053', '86054', '86055'];
    st.flags.wogLimits = {};
    st.flags.wogGameLimits = {};
    st.locations = JSON.parse(JSON.stringify(sc.locations));
    Object.keys(st.locations).forEach(function (id) {
      var l = st.locations[id];
      l.inPlay = id !== L.hub;
      l.revealed = id !== L.hub;
      l.clues0 = Number(l.clues) || 0;
      l.clues = (Number(l.clues0) || 0) * groupSize(st);
    });
    living(st).forEach(function (p) { p.location = L.arkham; p.flags = p.flags || {}; });
    st.start = L.arkham;
    st.enemies = [];
    spawn(st, P('e_86025'), L.athenaeum);
    spawn(st, P('e_86027'), L.shrine);
    spawn(st, P('e_86029'), L.pit);
    st.storyAssets = st.storyAssets || [];
    var h = {
      key: HUB, cardId: '86024', name: '次元枢纽', story: true, global: true,
      location: L.hub, inPlay: false, side: 'unsealed', clues: 0, sealed: false,
      text: '枢纽周围每有6个线索（每名调查员），团队即“封印了次元枢纽”。'
    };
    st.storyAssets.push(h);
    buildDeck(st);
    ensureAgendaState(st);
    updateAgendaDisplay(st);
    st.act = st.act || {};
    st.act.stage = 1;
    st.act.cardId = '86011';
    st.act.label = '外神之战';
    st.act.clues = 3 * groupSize(st);
    st.act.max = st.act.clues;
    log(st, '三组教团在阿卡姆开战：绿、蓝、红议程同时在场，次元枢纽放在一边。');
    if (st.flags.wogEpicGroup) return;
    var l = lead(st);
    if ((st.players || []).length >= 2 && l) {
      st.pendingChoice = {
        id: 'wogGroup', inv: l.id, invName: l.name, title: '选择游戏模式',
        text: 'Single Group Mode 为单组游玩；Epic Multiplayer Mode 把调查员拆成最多三组，各组独立游玩并共享三色议程的全局毁灭阈值与外神全局生命。',
        options: [
          { key: 'SOLO', label: 'Single Group Mode · 单组游玩' },
          { key: 'EPIC', label: 'Epic Multiplayer Mode · 多组史诗（' + Math.min(3, (st.players || []).length) + ' 组）' }
        ],
        data: { kind: 'wogGroup' }
      };
    }
  };

  function damageAncient(st, inv, by) {
    var boss = (st.enemies || []).find(function (e) { return e.health > 0 && /Ancient One/i.test(String(e.traits || '')); });
    if (!boss) return;
    var dmg = Number(by) >= 3 ? 3 : 2;
    H.damageEnemy(st, boss, dmg);
    log(st, (inv && inv.name || '调查员') + ' 对 ' + boss.name + ' 造成 ' + dmg + ' 点伤害。');
  }
  function decisionNeed(st) { return enemy(st, P('e_86036')) ? 2 : 1; }
  function makeDecision(st, id, inv, title, text, options, data) {
    var need = decisionNeed(st);
    st.pendingChoice = {
      id: id, inv: inv && inv.id, invName: inv && inv.name, title: title,
      text: need > 1 ? text + '（难逃巨腭：必须选择两项）' : text,
      options: options,
      data: Object.assign({ need: need, allOptions: options.slice(), title: title, baseText: text }, data || {})
    };
  }
  function collectDecision(st, ctx, apply) {
    var need = Number(ctx.data && ctx.data.need) || 1;
    if (need <= 1) { apply(ctx.choice); return false; }
    var picked = ((ctx.data && ctx.data.picked) || []).concat([ctx.choice]);
    if (picked.length >= need) { picked.forEach(apply); return true; }
    var all = (ctx.data && ctx.data.allOptions) || [];
    var remaining = all.filter(function (o) { return picked.indexOf(o.key) < 0; });
    st.pendingChoice = {
      id: ctx.id, inv: ctx.inv, invName: ctx.invName, title: (ctx.data && ctx.data.title) || '决定',
      text: '难逃巨腭：必须选择两项（已选 ' + picked.length + '/2）。',
      options: remaining,
      data: { need: need, picked: picked, allOptions: all, title: (ctx.data && ctx.data.title), baseText: (ctx.data && ctx.data.baseText) }
    };
    return true;
  }

  sc.hooks.choiceResolved = function (st, ctx) {
    if (!ctx) return;
    if (ctx.id === 'wogStoryAward') {
      var ap = st.flags.wogPendingFinish;
      if (!ap) return;
      var awardId = (ctx.data && ctx.data.cardId) || ap.rewards[ap.index];
      if (String(ctx.choice) === 'take') {
        var ai = pget(st, ctx.inv) || lead(st);
        if (ai && awardId) {
          ai.deck = ai.deck || [];
          if (ai.deck.indexOf(awardId) < 0) ai.deck.push(awardId);
          st.flags.wogStoryAssets = (st.flags.wogStoryAssets || []).filter(function (c) { return c !== awardId; });
          st.flags.wogStoryAward = awardId;
          log(st, STORY_NAMES[awardId] + ' 加入 ' + (ai.name || '调查员') + ' 的牌组。');
        }
      } else {
        log(st, '不加入 ' + (STORY_NAMES[awardId] || awardId) + '。');
      }
      ap.index += 1;
      promptStoryAward(st);
      return;
    }
    if (ctx.id === 'wogPredatorTarget') {
      var pg = (st.enemies || []).find(function (e) { return String(e.id) === String(ctx.choice); });
      if (pg) attachPredator(st, pg);
      return;
    }
    if (ctx.id === 'wogTransmogrifyAsset') {
      var ti = pget(st, ctx.inv), te = (st.enemies || []).find(function (e) { return String(e.id) === String((ctx.data || {}).insectId); });
      var ta = ti && (ti.assets || [])[Number(ctx.choice)];
      if (ti && te && ta !== undefined) putUnderInsect(st, ti, te, Number(ctx.choice));
      return;
    }
    if (ctx.id === 'wogHellfire') {
      var hf = pget(st, ctx.inv);
      if (hf && ctx.choice === 'damage') H.takeDamage(st, hf, 2);
      else if (hf && ctx.choice === 'clues') { var hl = loc(st, hf.location); if (hl) hl.clues = (Number(hl.clues) || 0) + 2; }
      return;
    }
    if (ctx.id === 'wogCityStrike') {
      var cityE = (st.enemies || []).find(function (e) { return String(e.id) === String(ctx.choice); });
      if (cityE) H.damageEnemy(st, cityE, 3);
      return;
    }
    if (ctx.id === 'wogArkhamMove') {
      var amInv = pget(st, ctx.inv);
      if (amInv && loc(st, ctx.choice) && loc(st, ctx.choice).inPlay !== false) amInv.location = ctx.choice;
      return;
    }
    if (ctx.id === 'wogHubStat') {
      var hsInv = pget(st, ctx.inv);
      if (!hsInv) return;
      H.runTestThen(st, ctx.choice === 'intellect' ? 'intellect' : 'will', 2, st.rng || Math.random, { inv: hsInv }, function (ok, by) {
        if (!ok) return;
        var hh = hub(st), hasP = (Number(hsInv.clues) || 0) >= 3, hasH = hh && (Number(hh.clues) || 0) >= 2;
        if (hasP && hasH) {
          st.pendingChoice = {
            id: 'wogHubPay', inv: hsInv.id, invName: hsInv.name, title: '攻击外神', data: { by: by },
            text: '检定成功。选择支付方式。',
            options: [{ key: 'player', label: '花费你的3个线索' }, { key: 'hub', label: '移除次元枢纽周围2个线索' }]
          };
        } else if (hasP) { hsInv.clues -= 3; damageAncient(st, hsInv, by); }
        else if (hasH) { hh.clues -= 2; damageAncient(st, hsInv, by); }
        else log(st, '检定成功，但没有线索可支付。');
      });
      return;
    }
    if (ctx.id === 'wogHubPay') {
      var hpInv = pget(st, ctx.inv);
      var hpH = hub(st);
      if (!hpInv) return;
      if (ctx.choice === 'player' && (Number(hpInv.clues) || 0) >= 3) hpInv.clues -= 3;
      else if (hpH && (Number(hpH.clues) || 0) >= 2) hpH.clues -= 2;
      damageAncient(st, hpInv, (ctx.data || {}).by);
      return;
    }
    if (ctx.id === 'wogDecay') {
      var inv = pget(st, ctx.inv);
      return collectDecision(st, ctx, function (choice) {
        if (choice === 'doom') wogDoom(st, 'blue', 1);
        else if (choice === 'damage' && inv) {
          H.takeDamage(st, inv, 1, { direct: true });
          (inv.assets || []).forEach(function (a) {
            if (a && typeof a === 'object' && Number(a.health) > 0) {
              a.health -= 1;
              if (a.health <= 0) inv.assets = inv.assets.filter(function (x) { return x !== a; });
            }
          });
        } else if (choice === 'item' && inv) {
          var items = (inv.assets || []).filter(function (a) { return a && typeof a === 'object' && /Item/i.test(String(a.traits || '')); });
          if (items.length === 1) inv.assets = inv.assets.filter(function (a) { return a !== items[0]; });
          else if (items.length > 1) {
            st.pendingChoice = {
              id: 'wogDecayItem', inv: inv.id, invName: inv.name, title: '死亡凋零',
              text: '选择一张道具支援移出游戏。',
              options: items.map(function (a, i) { return { key: String(i), label: assetName(a) }; }),
              data: { count: items.length }
            };
          }
        }
      });
    }
    if (ctx.id === 'wogDecayItem') {
      var di = pget(st, ctx.inv);
      if (!di) return;
      var diItems = (di.assets || []).filter(function (a) { return a && typeof a === 'object' && /Item/i.test(String(a.traits || '')); });
      var chosen = diItems[Number(ctx.choice)];
      if (chosen) di.assets = di.assets.filter(function (a) { return a !== chosen; });
      return;
    }
    if (ctx.id === 'wogInevitable') {
      var iv = pget(st, ctx.inv);
      return collectDecision(st, ctx, function (choice) {
        if (choice === 'doom') wogDoom(st, 'blue', 1);
        else if (choice === 'hand3' && iv) {
          if ((iv.hand || []).length <= 3) iv.hand = [];
          else promptHand3(st, iv);
        } else if (choice === 'deck6' && iv) {
          var top = (iv.deck || []).splice(0, 6);
          var weak = top.filter(function (c) { return /weakness/i.test(String(c && (c.subtype || c.type || '') || '') ) || /弱点/.test(String(c && (c.name || c) || '')); });
          (iv.deck || []).push.apply(iv.deck, weak);
          shuffle(iv.deck, typeof st.rng === 'function' ? st.rng : Math.random);
          log(st, '宿命终结移除牌库顶6张，其中 ' + weak.length + ' 张弱点洗回牌库。');
        }
      });
    }
    if (ctx.id === 'wogInevitableHand') {
      var ih = pget(st, ctx.inv);
      if (!ih) return;
      st.flags.wogHandPick = st.flags.wogHandPick || [];
      st.flags.wogHandPick.push(Number(ctx.choice));
      if (st.flags.wogHandPick.length < 3) { promptHand3(st, ih); return; }
      var idxs = st.flags.wogHandPick.slice();
      st.flags.wogHandPick = [];
      ih.hand = (ih.hand || []).filter(function (c, i) { return idxs.indexOf(i) < 0; });
      return;
    }
    if (ctx.id === 'wogDroningHand') {
      var dh = pget(st, ctx.inv);
      var di = (st.enemies || []).find(function (e) { return String(e.id) === String((ctx.data || {}).insectId); });
      if (dh && di) {
        var dhi = Number(ctx.choice);
        var dcard = (dh.hand || [])[dhi];
        dh.hand = (dh.hand || []).filter(function (c, i) { return i !== dhi; });
        if (dcard !== undefined) {
          di.swarmCards = (Number(di.swarmCards) || 0) + 1;
          di.maxHealth = (Number(di.maxHealth) || Number(di.health) || 0) + 1;
          di.health = (Number(di.health) || 0) + 1;
          log(st, '嗡鸣虫群：' + cardName(dcard) + ' 被放在 ' + di.name + ' 下。');
        }
      }
      promptDroning(st);
      return;
    }
    if (ctx.id === 'wogEzelHand') {
      var zh = pget(st, ctx.inv);
      if (!zh) return;
      st.flags.wogEzelHand = Number(ctx.choice);
      st.pendingChoice = {
        id: 'wogEzelAsset', inv: zh.id, invName: zh.name, title: '艾泽尔-赞-雷兹尔',
        text: '选择1张支援，面朝下放在昆虫敌人下（与刚才的手牌一起）。',
        options: (zh.assets || []).map(function (a, i) { return { key: String(i), label: assetName(a) }; }),
        data: { insectId: (ctx.data || {}).insectId }
      };
      return;
    }
    if (ctx.id === 'wogEzelAsset') {
      var za = pget(st, ctx.inv);
      var zi = (st.enemies || []).find(function (e) { return String(e.id) === String((ctx.data || {}).insectId); });
      if (za && zi) {
        var hi = Number(st.flags.wogEzelHand);
        var ai = Number(ctx.choice);
        var handCard = (za.hand || [])[hi], asset = (za.assets || [])[ai];
        za.hand = (za.hand || []).filter(function (c, i) { return i !== hi; });
        za.assets = (za.assets || []).filter(function (a, i) { return i !== ai; });
        if (handCard !== undefined) {
          zi.swarmCards = (Number(zi.swarmCards) || 0) + 2;
          zi.maxHealth = (Number(zi.maxHealth) || Number(zi.health) || 0) + 2;
          zi.health = (Number(zi.health) || 0) + 2;
          log(st, '艾泽尔：' + cardName(handCard) + ' 与 ' + assetName(asset) + ' 被放在 ' + zi.name + ' 下。');
        }
      }
      st.flags.wogEzelHand = null;
      promptEzel(st);
      return;
    }
    if (ctx.id === 'wogSilenus') {
      var si = pget(st, ctx.inv);
      var handled = collectDecision(st, ctx, function (choice) {
        if (!si) return;
        if (choice === 'doom') wogDoom(st, 'blue', 1);
        else if (choice === 'hand') { si.hand = []; log(st, si.name + ' 将手中所有卡移出游戏。'); }
        else if (choice === 'horror') H.takeHorror(st, si, 3);
      });
      if (!st.pendingChoice) promptSilenus(st);
      return handled;
    }
    if (ctx.id === 'wogHune') {
      return collectDecision(st, ctx, function (choice) {
        if (choice === 'doom') wogDoom(st, 'blue', 1);
        else if (choice === 'clues') {
          var hh = hub(st); if (hh) hh.clues = Math.max(0, (Number(hh.clues) || 0) - 2);
        } else if (choice === 'attack') {
          var hu = enemy(st, P('e_86037')), hi = pget(st, ctx.inv);
          if (hu && hi) { H.takeDamage(st, hi, Number(hu.damage) || 0); H.takeHorror(st, hi, Number(hu.horror) || 0); }
        }
      });
    }
    if (ctx.id === 'wogEthereal') {
      return collectDecision(st, ctx, function (choice) {
        if (choice === 'doom') wogDoom(st, 'blue', 1);
        else if (choice === 'clue') {
          var ei = pget(st, ctx.inv); if (ei) { var el = loc(st, ei.location); if (el) { el.clues = (Number(el.clues) || 0) + 1; ei.clues = Math.max(0, (Number(ei.clues) || 0) - 1); } }
        } else if (choice === 'horror') {
          var eh = pget(st, ctx.inv); if (eh) H.takeHorror(st, eh, 2);
        }
      });
    }
  };

  sc.act = [
    { stage: 1, cardId: '86011', label: '外神之战', clues: 3, cluesPerInvestigator: true },
    { stage: 2, cardId: '86012', label: '关闭次元门', clues: 0 },
    { stage: 3, cardId: '86013', label: '关闭所有次元门', clues: 0 }
  ];

  /* ---------- 幕与议程钩子 ---------- */
  sc.canAdvanceAct = function (st, def) {
    if (st.flags.wogFinal) return '外神已经降临，幕已移除。';
    if (st.flags.wogSealAdvance) return null;
    if (st.act && st.act.stage === 1) {
      var cult = (st.enemies || []).some(function (e) { return e.health > 0 && /Cultist/i.test(String(e.traits || '')); });
      if (cult) return '场上仍有异教徒敌人，不能花费线索。';
    }
    if (st.act && st.act.stage === 2) return '请在仪式地封印次元枢纽。';
    if (st.act && st.act.stage === 3) return '等待所有团队封印次元枢纽。';
    return null;
  };

  sc.hooks.actAdvanced = function (st, ctx) {
    if (!ctx) return;
    if (ctx.from === 1 || ctx.stage === 2) {
      var h = hub(st); if (h) h.inPlay = true;
      var l = loc(st, L.hub); if (l) { l.inPlay = true; l.revealed = true; l.clues = 0; }
      st.act.clues = 0;
      st.act.max = 0;
      if (ctx.stage === 2) log(st, 'A Portal Opens：次元枢纽进入游戏（未封印面）。');
    }
  };

  sc.hooks.doomPlaced = function (st, ctx) {
    if (!st.agenda || st.flags.wogFinal) return;
    var pend = st.flags.wogPending;
    if (!pend) {
      var leadColor = st.flags.wogLead || 'green';
      pend = { color: leadColor, amount: Number(ctx.amount) || 0 };
    }
    var t = tracks(st);
    t[pend.color] = (Number(t[pend.color]) || 0) + (Number(pend.amount) || 0);
    st.flags.wogAdvColor = t[pend.color] >= 6 ? pend.color : null;
    st.flags.wogPending = null;
    st.agenda.doom = Math.max(t.green, t.blue, t.red);
  };

  sc.hooks.agendaAdvanced = function (st, ctx) {
    if (st.flags.wogFinal) {
      if (ctx && ctx.terminal) {
        var f = st.flags.wogFinal;
        var res = f === 'blue' ? 'R6' : f === 'green' ? 'R7' : 'R5';
        finish(st, false, res, BOSS_NAME[f] + ' 完成了降临，世界陷入外神统治。');
      }
      return;
    }
    var color = st.flags.wogAdvColor || st.flags.wogLead || 'green';
    st.flags.wogAdvColor = null;
    var t = tracks(st);
    if (t[color] < 6) {
      updateAgendaDisplay(st);
      return;
    }
    advanceTrack(st, color);
    if (!st.flags.wogFinal) updateAgendaDisplay(st);
  };

  sc.hooks.mythosStart = function (st) {
    resetRoundLimits(st);
    if (st.flags.wogFinal) { wogDoom(st, st.flags.wogFinal, 1); return; }
    COLORS.forEach(function (c) { wogDoom(st, c, 1); });
  };

  function promptSilenus(st) {
    st.flags.wogSilQueue = st.flags.wogSilQueue || [];
    var id = st.flags.wogSilQueue.shift();
    if (!id) return;
    var inv = pget(st, id);
    if (!inv || inv.defeated) { promptSilenus(st); return; }
    makeDecision(st, 'wogSilenus', inv, '西勒诺斯', '神话阶段结束：选择一项。', [
      { key: 'doom', label: '蓝色议程放1毁灭' },
      { key: 'hand', label: '将手中的每张卡移出游戏' },
      { key: 'horror', label: '受到3点恐惧' }
    ]);
  }
  function promptEzel(st) {
    st.flags.wogEzelQueue = st.flags.wogEzelQueue || [];
    var id = st.flags.wogEzelQueue.shift();
    if (!id) return;
    var inv = pget(st, id);
    var insect = (st.enemies || []).find(function (e) { return e.health > 0 && /Insect/i.test(String(e.traits || '')); });
    if (!inv || !insect || !(inv.hand || []).length || !(inv.assets || []).length) { promptEzel(st); return; }
    st.pendingChoice = {
      id: 'wogEzelHand', inv: inv.id, invName: inv.name, title: '艾泽尔-赞-雷兹尔',
      text: '选择手中1张卡，面朝下放在昆虫敌人下（还需选择1张支援）。',
      options: (inv.hand || []).map(function (c, i) { return { key: String(i), label: cardName(c) }; }),
      data: { insectId: insect.id }
    };
  }
  function promptDroning(st) {
    st.flags.wogDroningQueue = st.flags.wogDroningQueue || [];
    var id = st.flags.wogDroningQueue.shift();
    if (!id) return;
    var inv = pget(st, id);
    var insect = enemy(st, P('e_86048')) || (st.enemies || []).find(function (e) { return e.health > 0 && /Insect/i.test(String(e.traits || '')); });
    if (!inv || !insect || !(inv.hand || []).length) { promptDroning(st); return; }
    st.pendingChoice = {
      id: 'wogDroningHand', inv: inv.id, invName: inv.name, title: '嗡鸣虫群',
      text: '选择手中1张卡，面朝下放在昆虫敌人下作为蜂拥卡。',
      options: (inv.hand || []).map(function (c, i) { return { key: String(i), label: cardName(c) }; }),
      data: { insectId: insect.id }
    };
  }
  sc.hooks.mythosPhaseEnd = function (st) {
    var sil = enemy(st, P('e_86035'));
    if (sil) {
      st.flags.wogSilQueue = living(st).filter(function (p) { return p.location === sil.location; }).map(function (p) { return p.id; });
      promptSilenus(st);
    }
    var mag = enemy(st, P('e_86041'));
    if (mag) {
      (st.enemies || []).forEach(function (e) {
        if (e.health > 0 && e.location === mag.location && /Mutated/i.test(String(e.traits || ''))) mutation(e, 1, st);
      });
      var muts = Number(mag.mutations) || 0;
      living(st).filter(function (p) { return p.location === mag.location; }).forEach(function (p) {
        if (muts > 0) H.takeDamage(st, p, muts);
      });
      if (muts > 0) log(st, '梅根-阿卡特所在地的每名调查员受到 ' + muts + ' 点伤害。');
    }
    var ez = enemy(st, P('e_86047'));
    if (ez) {
      st.flags.wogEzelQueue = living(st).filter(function (p) { return p.location === ez.location; }).map(function (p) { return p.id; });
      promptEzel(st);
    }
  };

  sc.hooks.enemyEngaged = function (st, ctx) {
    if (!ctx || !ctx.enemy) return;
    var e = ctx.enemy;
    if (e.key === P('e_86037')) {
      makeDecision(st, 'wogHune', ctx.inv, '胡吝纫合兆使', '选择一项。', [
        { key: 'doom', label: '蓝色议程放1毁灭' },
        { key: 'clues', label: '从枢纽周围移除2线索' },
        { key: 'attack', label: '胡吝纫合兆使攻击你' }
      ]);
    }
    if (e.key === P('e_86038x') || e.key === P('e_86038')) {
      makeDecision(st, 'wogEthereal', ctx.inv, '空灵实体', '选择一项。', [
        { key: 'doom', label: '蓝色议程放1毁灭' },
        { key: 'clue', label: '将你的1个线索放在所在地' },
        { key: 'horror', label: '受2恐惧' }
      ]);
    }
  };

  sc.hooks.enemySpawned = function (st, ctx) {
    if (st.flags.wogFinal && ctx && ctx.enemy) applyFinalTraits(st, st.flags.wogFinal);
    if (ctx && ctx.enemy && ctx.enemy.key === P('e_86048')) {
      st.flags.wogDroningQueue = living(st).map(function (p) { return p.id; });
      promptDroning(st);
    }
  };

  sc.hooks.enemyAttacked = function (st, ctx) {
    if (ctx && ctx.enemy && ctx.enemy.key === P('e_86043')) mutation(ctx.enemy, 1, st);
  };

  sc.hooks.enemyDefeated = function (st, ctx) {
    if (!ctx || !st.flags.wogFinal) return;
    var f = st.flags.wogFinal;
    if (ctx.enemy && ctx.enemy.key === BOSS[f]) {
      var res = f === 'blue' ? 'R3' : f === 'green' ? 'R4' : 'R2';
      finish(st, true, res, '你们击败了 ' + BOSS_NAME[f] + '，外神之战暂时平息。');
    }
  };

  function checkHubSeal(st) {
    if (st.flags.wogEpicMode && typeof sc.epicCheckSeal === 'function') return sc.epicCheckSeal(st);
    var h = hub(st);
    if (!h || !h.inPlay) return false;
    var need = 6 * groupSize(st);
    if ((Number(h.clues) || 0) < need) return false;
    if (st.act && st.act.stage === 2) {
      h.sealed = true;
      st.flags.wogSealAdvance = true;
      if (H.advanceAct) H.advanceAct(st);
      delete st.flags.wogSealAdvance;
      log(st, '次元门封印完成：第二幕推进到「关闭所有次元门」。');
    }
    if (st.flags.wogFinal || st.phase === 'ended') return true;
    h.sealed = true;
    finish(st, true, 'R1', '你们把次元枢纽彻底封印，地球暂时远离了外神之战。');
    return true;
  }

  sc.hooks.roundEnd = function (st) {
    resetRoundLimits(st);
    (st.enemies || []).forEach(function (e) {
      if (e.health <= 0) return;
      if (e.key === P('e_86044')) {
        mutation(e, 1, st);
        if ((Number(e.mutations) || 0) >= 3) {
          e.mutations -= 2;
          wogDoom(st, 'green', 2);
          log(st, '乐园引领者突变达到3，移除2并给绿色议程2毁灭。');
        }
      }
    });
    if (st.flags.wogFinal) return;
    var counts = { green: 0, blue: 0, red: 0 };
    (st.enemies || []).forEach(function (e) { if (e.health > 0) { var f = factionOf(e); if (f) counts[f]++; } });
    if (counts.blue && !counts.green && !counts.red) wogDoom(st, 'blue', 1);
    if (counts.green && !counts.blue && !counts.red) wogDoom(st, 'green', 1);
    if (counts.red && !counts.blue && !counts.green) wogDoom(st, 'red', 1);
    if (h && h.inPlay) checkHubSeal(st);
  };

  /* ---------- 地点能力 ---------- */
  function sealOption(st, l, inv) {
    if (!st.act || st.act.stage !== 2) return null;
    if (RITUAL.indexOf(l.id) < 0) return null;
    return {
      label: '封印次元门（花费1线索）', cost: 0,
      can: function (s, iv) {
        if ((Number(iv.clues) || 0) < 1) return '至少需要1个线索';
        return null;
      },
      use: function (s, iv) {
        iv.clues -= 1;
        var h = hub(s); if (!h) return { text: '次元枢纽不在场。' };
        h.clues = (Number(h.clues) || 0) + 1;
        H.runTestThen(s, 'will', 2, s.rng || Math.random, { inv: iv }, function (ok) {
          if (ok) h.clues = (Number(h.clues) || 0) + 1;
          checkHubSeal(s);
        });
        return { text: '把1个线索放在次元枢纽周围。' };
      }
    };
  }
  sc.locationAbilitiesFor = function (st, l, inv) {
    var list = [];
    if (!l || !inv) return list;
    var seal = sealOption(st, l, inv); if (seal) list.push(seal);
    if (l.id === L.arkham) {
      list.push({ label: '阿卡姆快速移动（花费1/人资源）', cost: 0, can: function (s, iv) {
        if ((Number(iv.resources) || 0) < groupSize(s)) return '资源不够';
        return null;
      }, use: function (s, iv) {
        iv.resources -= groupSize(s);
        var links = (l.links || []).filter(function (id) { return loc(s, id) && loc(s, id).inPlay !== false; });
        if (!links.length) return { text: '没有可移动的连接地点。' };
        if (links.length === 1) { iv.location = links[0]; return { text: '移动到 ' + (loc(s, links[0]) || {}).name + '。' }; }
        s.pendingChoice = {
          id: 'wogArkhamMove', inv: iv.id, invName: iv.name, title: '阿卡姆快速移动',
          text: '移动到一个连接地点。',
          options: links.map(function (id) { return { key: id, label: (loc(s, id) || {}).name || id }; })
        };
        return { text: '选择连接地点。' };
      } });
    }
    if ([L.prov, L.montreal, L.ny].indexOf(l.id) >= 0) {
      var cityTrait = CITY_TRAITS[l.id];
      var cityTargets = function (s) {
        return (s.enemies || []).filter(function (e) {
          if (!e || e.health <= 0) return false;
          if (/Ancient One/i.test(String(e.traits || ''))) return false;
          var el = loc(s, e.location);
          return !!(el && String(el.traits || '').indexOf(cityTrait) >= 0);
        });
      };
      list.push({ label: '城市反击：对' + cityTrait + '的非古神敌人造成3伤害', cost: 2, can: function (s, iv) {
        if (!gameLimitAvailable(s, 'wogCity' + l.id)) return '本团队每场游戏只能使用一次';
        if (!cityTargets(s).length) return '对应城市地点没有非古神敌人';
        return null;
      }, use: function (s, iv) {
        useGameLimit(s, 'wogCity' + l.id);
        var targets = cityTargets(s);
        if (!targets.length) return { text: '对应城市地点没有非古神敌人。' };
        if (targets.length === 1) {
          H.damageEnemy(s, targets[0], 3);
          return { text: '城市民兵对 ' + targets[0].name + ' 造成3伤害。' };
        }
        s.pendingChoice = {
          id: 'wogCityStrike', inv: iv && iv.id, invName: iv && iv.name, title: '城市反击',
          text: '选择' + cityTrait + '地点的一个非古神敌人，造成3伤害。',
          options: targets.map(function (e) { return { key: String(e.id), label: e.name + ' @ ' + ((loc(s, e.location) || {}).name || e.location) }; })
        };
        return { text: '选择城市反击目标。' };
      } });
    }
    if (RITUAL.indexOf(l.id) >= 0) {
      var color = l.id === L.athenaeum ? 'blue' : l.id === L.shrine ? 'green' : 'red';
      list.push({ label: '抽取遭遇牌，放置1界护标记', cost: 0, can: function (s, iv) {
        if (!limitAvailable(s, 'wogWard' + color, 1)) return '本组本轮已使用';
        if (!s.encounter || !s.encounter.deck || !s.encounter.deck.length) return '遭遇牌堆为空';
        return null;
      }, use: function (s, iv) {
        useRoundLimit(s, 'wogWard' + color);
        var c = s.encounter.deck.shift();
        if (c) {
          s.encounter.discard.push(c);
          H.runEncounterEffect(c.effect, s, c, s.rng || Math.random, iv);
          if (c.test) H.runTestThen(s, c.test.stat, c.test.difficulty, s.rng || Math.random, { inv: iv }, function () {});
        }
        st.flags.wogWards = st.flags.wogWards || { green: 0, blue: 0, red: 0 };
        st.flags.wogWards[color] = (Number(st.flags.wogWards[color]) || 0) + 1;
        log(s, '在' + (color === 'blue' ? '蓝' : color === 'green' ? '绿' : '红') + '色议程放置1个界护标记。');
        return { text: '抽取遭遇并放置1个界护标记。' };
      } });
    }
    if ([L.arcade, L.chateau, L.penthouse].indexOf(l.id) >= 0) {
      var stat = l.id === L.arcade ? 'agi' : l.id === L.chateau ? 'will' : 'combat';
      var diff = 4;
      list.push({ label: '检定获得1线索', cost: 1, can: function () { return null; }, use: function (s, iv) {
        H.runTestThen(s, stat, diff, s.rng || Math.random, { inv: iv }, function (ok) {
          if (ok) { iv.clues = (Number(iv.clues) || 0) + 1; log(s, '成功，从供应堆获得1线索。'); }
        });
        return { text: '进行一次检定。' };
      } });
    }
    if (l.id === L.hub) {
      var ancient = function (s) {
        return (s.enemies || []).find(function (e) { return e.health > 0 && /Ancient One/i.test(String(e.traits || '')); });
      };
      list.push({ label: '攻击外神（意志2或智力2）', cost: 1, can: function (s, iv) {
        var h = hub(s); if (!h) return '次元枢纽不在场';
        if (!ancient(s)) return '场上没有外神';
        if ((Number(iv.clues) || 0) < 3 && (Number(h.clues) || 0) < 2) return '线索不够';
        return null;
      }, use: function (s, iv) {
        s.pendingChoice = {
          id: 'wogHubStat', inv: iv.id, invName: iv.name, title: '攻击外神',
          text: '选择检定属性：意志(2) 或 智力(2)。',
          options: [{ key: 'will', label: '意志(2)' }, { key: 'intellect', label: '智力(2)' }]
        };
        return { text: '选择检定属性。' };
      } });
    }
    return list;
  };

  sc.enemyFightBonus = function (st, e) {
    if (!e) return 0;
    return Number(e.fightBonus) || 0;
  };
  sc.enemyEvadeBonus = function (st, e) {
    if (!e) return 0;
    return Number(e.evadeBonus) || 0;
  };
  sc.enemyDamageBonus = function (st, e) {
    if (!e) return 0;
    var n = Number(e.damageBonus) || 0;
    if (e.key === P('e_86043')) n += Number(e.mutations) || 0;
    return n;
  };
  sc.attackModeOptions = function (st, e, target) {
    if (!e || (e.key !== P('e_86048') && e.key !== P('e_86049'))) return [];
    return [
      { key: 'damage', label: '只造成伤害（不造成恐惧）' },
      { key: 'horror', label: '只造成恐惧（不造成伤害）' }
    ];
  };
  sc.enemyHorrorBonus = function (st, e) {
    if (!e) return 0;
    return Number(e.horrorBonus) || 0;
  };

  sc.addFactionDoom = wogDoom;
  sc.leadFaction = leadFaction;
  sc.updateAgendaDisplay = updateAgendaDisplay;
  sc.forceAgendaAdvance = function (st, color) {
    var t = tracks(st);
    t[color] = 6;
    advanceTrack(st, color);
  };
  sc.enterFinal = enterFinal;
  sc.finishScenario = finish;
  sc.onAllDefeated = function (st) {
    if (st.flags.wogEpicMode && typeof sc.epicOnAllDefeated === 'function') { sc.epicOnAllDefeated(st); return; }
    var f = leadFaction(st);
    var res = f === 'blue' ? 'R6' : f === 'green' ? 'R7' : 'R5';
    finish(st, false, res, (f === 'blue' ? '西勒诺斯' : f === 'green' ? '梅根-阿卡特' : '艾泽尔-赞-雷兹尔') + ' 在争夺中占得上风，世界沦陷。');
  };
  var STORY_REWARDS = {
    R1: ['86051', '86052'], R2: ['86051', '86055'],
    R3: ['86051', '86053'], R4: ['86051', '86054']
  };
  var STORY_NAMES = {
    '86051': '外域披风 Cloak of the Outer Realm', '86052': '口袋次元门 Pocket Portal',
    '86053': '恐怖终结 Dreaded End', '86054': '阿卡特之剑 Blade of Ark\'at',
    '86055': '附魔头骨 Enchanted Skull'
  };
  function finalizeFinish(st, win, res, text) {
    st.pendingResolution = { choices: [res], title: res + ' · ' + (win ? '外神之战落幕' : '世界沦陷'), text: text || '' };
    st.phase = 'ended';
    if (st.flags.wogEpicMode && typeof sc.epicOnGroupFinish === 'function') sc.epicOnGroupFinish(st, win, res, text);
    log(st, (win ? '胜利' : '失败') + '：' + res);
  }
  function promptStoryAward(st) {
    var p = st.flags.wogPendingFinish;
    if (!p) return;
    if (p.index >= p.rewards.length) {
      st.flags.wogPendingFinish = null;
      finalizeFinish(st, p.win, p.res, p.text);
      return;
    }
    var id = p.rewards[p.index], l = lead(st);
    if (!id || !l) { p.index++; promptStoryAward(st); return; }
    st.pendingChoice = {
      id: 'wogStoryAward', inv: l.id, invName: l.name, title: '剧情资产',
      text: '任意一名调查员可以选择把“' + (STORY_NAMES[id] || id) + '”加入自己的牌组（不计入牌组张数）。',
      options: [
        { key: 'take', label: '加入 ' + (STORY_NAMES[id] || id) },
        { key: 'skip', label: '不加入' }
      ],
      data: { kind: 'wogStoryAward', cardId: id }
    };
  }
  function finish(st, win, res, text) {
    if (st.phase === 'ended') return;
    var rewards = win ? (STORY_REWARDS[res] || []) : [];
    if (rewards.length) {
      st.flags.wogPendingFinish = { win: win, res: res, text: text, rewards: rewards.slice(), index: 0 };
      promptStoryAward(st);
      return;
    }
    finalizeFinish(st, win, res, text);
  }

  sc.fidelity = 'manual';
  sc.bossResolveOnDefeat = true;
  sc.how = 'Single Group Mode 手工实现：绿/蓝/红三条议程并行，每轮按阵营顺序各放1毁灭；六点毁灭推进一张阵营议程，溢出带到下一张；第三张推进后外神降临。第一幕在无[[异教徒]]时花3/人线索打开次元枢纽；第二幕在[[仪式地]]花线索封印枢纽，达到6/人线索即 R1。蓝/绿/红外神分别对应 R3/R4/R2，议程失败对应 R6/R7/R5。';
  sc.registerEncounters();
})();
