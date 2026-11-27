/* 疯狂迷宫（The Labyrinths of Lunacy）单组模式 A/B/C 组手工实现。
   官方规则书 p.8–18、卡面：单组模式任选 A/B/C 组；三幕、议程 6/7/7；
   A 组第1幕钥匙+2/人线索；B 组第1幕同地点 2/人线索、第2幕毒室阀门；
   C 组第1幕悔恨之室拉杆比对秘密之室、第2幕处理艾克索多隆的宠物；
   第3幕统一废弃仓库与艾克索多隆，独立模式击败→R2，全灭→R1。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var H = E.helpers || {};
  var sc = E.SCENARIOS.oa_70001;
  if (!sc) return;
  var P = 'oa_70001_';
  var SECRET_FLAVOR = { '70016': 'RIGHT', '70017': 'MIDDLE', '70018': 'LEFT' };

  function loc(id, name, clues, shroud, links, x, y, text, traits) {
    return { id: P + id, cardId: id, name: name, clues: clues, shroud: shroud,
      links: links.map(function (v) { return P + v; }), x: x, y: y, text: text || '',
      traits: traits || '迷宫', revealed: true, inPlay: true };
  }

  var ALL = {
    '70016': loc('70016', '秘密之室', 3, 3, ['70025'], 50, 18, '行动：你用拳头猛砸密室墙壁。没有人回应。', '监狱. 扭曲'),
    '70019': loc('70019', '雨之室', 1, 1, ['70021', '70025'], 30, 18, '雨之室在水流期间封闭。第1幕期间，调查员不能移入或移出此地点；在此地点抽出敌人牌时，弃掉它并重新抽一张。', '监狱. 扭曲'),
    '70021': loc('70021', '悲伤之室', 1, 2, ['70019', '70025'], 70, 18, '行动：检定意志(2)解读玻璃上的图表。若成功，从雨之室或悲伤之室的任一调查员处夺取1个线索（若你是唯一调查员则从地点夺取）。任一在这些地点的调查员都可执行。', '监狱. 扭曲'),
    '70023': loc('70023', '黑夜之室', 2, 3, ['70024', '70025'], 30, 18, '行动：检定智力(4)。若成功，你注意到墙上的奇怪文字；查看场景参考卡下方地点的已揭示面，然后放回。', '监狱. 扭曲'),
    '70024': loc('70024', '悔恨之室', 1, 1, ['70023'], 70, 18, '同一时间最多只能有一位调查员在悔恨之室。行动：调查员们作为一个群组花费2/人线索：拉动左/中/右三根拉杆之一。门在身后关上，本幕剩余时间内不能离开悔恨之室。', '监狱. 扭曲'),
    '70025': loc('70025', '迷宫走廊', 1, 2, ['70026', '70028', '70029', '70030', '70031'], 50, 38, '快速：选择并弃掉手牌中的2张卡牌：本轮结束时，选择任意组中的另一位调查员。该调查员抽取2张卡牌。（每组每局游戏仅限一次。）'),
    '70026': loc('70026', '迷宫走廊', 1, 2, ['70025', '70027'], 50, 48, '快速：花费4个资源：本轮结束时，选择任意组中的另一位调查员。该调查员获得4个资源。（每组每局游戏仅限一次。）'),
    '70027': loc('70027', '迷宫走廊', 1, 2, ['70026', '70029', '70032'], 50, 58, '行动行动：你透过一面爬满藤蔓的镜子，看到一个陌生的倒影。本轮结束时，选择任意组中的另一位调查员。该调查员在其下个回合中可以额外执行2个行动。（每组每局游戏仅限一次。）'),
    '70028': loc('70028', '饥饿之室', 1, 3, ['70025', '70032'], 28, 38, '快速：如果饥饿之室没有线索：玻璃上画着某种奇怪的东西。夺取被搁置的“饥饿图表”。', '扭曲'),
    '70029': loc('70029', '腐朽之室', 1, 2, ['70027', '70032'], 28, 68, '快速：如果腐朽之室没有线索：这里有一本写满奇怪涂鸦的日记。夺取被搁置的“腐朽图表”。', '扭曲'),
    '70030': loc('70030', '腐烂之室', 1, 3, ['70025', '70031', '70032'], 22, 38, '快速：如果腐烂之室没有线索：墙上蚀刻着某种奇怪的东西。夺取被搁置的“腐烂图表”。', '扭曲'),
    '70031': loc('70031', '毒之室', 0, 4, ['70025', '70030', '70032'], 78, 38, '行动：你穿过有毒的坑洞，转动尽头的阀门。（当心——没有解药时启动此能力可能致命。）', '扭曲'),
    '70032': loc('70032', '废弃仓库', 2, 3, [], 70, 68, '另外两扇沉重的金库门通向废弃仓库，紧闭封死。你能听到来自另一侧和四周的声音，仿佛跨越了多个维度。', '扭曲')
  };
  ALL['70024'].exclusive = true;
  sc.locations = ALL;
  sc.start = P + '70016';
  sc.startLabel = '秘密之室';
  sc.intro = '“你有一小时时间找到出路，”你的便条上写着，“否则你将吸入死亡。”';
  sc.fidelity = 'manual';
  sc.how = '按官方规则书与卡面手工化单组模式 A/B/C 组：开局弹层选组，三幕、议程 6/7/7、独立模式 R1/R2；A 组腐朽图表可在议程 7 时额外放置毁灭，满足 Act2 的 11 毁灭；三组史诗多人评估见 docs/arkham/70001-EPIC-MULTIPLAYER-EVAL.md，尚未实现。';
  sc.winOnFinalAct = false;

  sc.act = [
    { stage: 1, cardId: '70007', name: '封困（A组）', label: '第1幕 · 封困（A组）',
      clues: 2, autoAdvance: false,
      text: '<b>限时</b> - 到密谋推进时，调查员必须拥有“神秘之钥”和 2/人线索。若失败，本组每位调查员被杀死。',
      flavor: '“你有一小时时间找到出路，”你的便条上写着，“否则你将吸入死亡。”' },
    { stage: 2, cardId: '70011', name: '时间扭曲（A组）', label: '第2幕 · 时间扭曲（A组）',
      clues: 0, autoAdvance: false,
      text: '<b>限时</b> - 当密谋推进时，游戏中必须至少有 11 个毁灭标记。若不足，本组每位调查员被杀死。',
      flavor: '“下一个房间里的时间流动不同，”上面写着，“如果你不迅速行动，你会衰败成灰。”' },
    { stage: 3, cardId: '70015', name: '逃脱', label: '第3幕 · 逃脱',
      clues: 0, autoAdvance: false,
      text: '<b>目标</b> - 如果艾克索多隆没有剩余生命，推进（独立模式→R2）。',
      flavor: '自由就在门外。' }
  ];
  sc.agenda = [
    { cardId: '70003', name: '觉醒', label: '议程 · 觉醒', doom: 6, lose: false,
      text: '你和另外两组被绑架，困在某种可怕实验中。本组便条上还有进一步指示。', backText: '推进当前幕，并结算其指示。' },
    { cardId: '70005', name: '痛苦与绝望', label: '议程 · 痛苦与绝望', doom: 7, lose: false,
      text: '当你逃出第一个房间，发光的字迹在便条上闪烁：“你出来了？很好。也许你没我想的那么无用。”', backText: '推进当前幕，并结算其指示。' },
    { cardId: '70006', name: '幕后主脑', label: '议程 · 幕后主脑', doom: 7, lose: false,
      text: '仪式正在完成。', backText: '仪式完成，本组每位调查员被杀死（→R1）。' }
  ];
  sc.resolutions = {
    R1: { title: 'R1 · 失败', text: '在错误的人手中，你的痛苦是强大的武器。你的血为迷宫核心的秘法符文提供燃料。对困住你的残酷主脑而言，这是胜利的时刻。调查员们失败。' },
    R2: { title: 'R2 · 逃出迷宫', text: '主脑跪倒在地，面具裂开。你们冲向仓库的铁门，用尽最后的力气砸开挂锁。冷风扑面而来，外面是米斯卡托尼克河的木码头。你们终于逃出了疯狂迷宫。' }
  };

  function lead(st) { return st.players && (st.players.find(function (p) { return p.lead; }) || st.players[0]); }
  function living(st) { return (st.players || []).filter(function (p) { return !p.defeated && !p.killed; }); }
  function revealAll(st) { Object.keys(st.locations).forEach(function (id) { if (st.locations[id]) st.locations[id].revealed = true; }); }
  function addLoc(st, code) {
    var l = ALL[code];
    if (!l) return;
    st.locations[l.id] = JSON.parse(JSON.stringify(l));
  }
  function killAll(st, text) {
    (st.players || []).forEach(function (p) { p.defeated = true; p.killed = true; });
    st.pendingResolution = { choices: ['R1'], title: 'R1 · 失败', text: text };
    st.phase = 'ended';
  }
  function killOne(st, p, text) {
    if (!p || p.defeated) return;
    p.defeated = true; p.killed = true;
    if (H.log) H.log(st, p.name + '被杀死：' + (text || ''));
    if (!living(st).length) killAll(st, sc.resolutions.R1.text);
  }
  function endR2(st) {
    st.pendingResolution = { choices: ['R2'], title: 'R2 · 逃出迷宫', text: sc.resolutions.R2.text };
  }
  function resetDoom(st, stage, maxDoom) {
    st.doom = 0;
    st.agenda.stage = stage; st.agenda.cardId = stage === 1 ? '70003' : stage === 2 ? '70005' : '70006';
    st.agenda.doom = 0; st.agenda.max = maxDoom; st.agenda.label = sc.agenda[stage - 1].label;
    st.agenda.stages = JSON.parse(JSON.stringify(sc.agenda));
    st.flags.lolDiagramDoom = 0;
  }
  function addNote(st) {
    var l = lead(st);
    st.storyAssets = st.storyAssets || [];
    if (l && !st.storyAssets.some(function (a) { return a.cardId === '70039'; })) {
      st.storyAssets.push({ key: 'lolNote', cardId: '70039', name: '艾克索多隆的笔记', controller: l.id, story: true });
    }
  }
  function initGroup(st, group) {
    var rng = st.rng || Math.random;
    st.flags = st.flags || {};
    st.locations = {};
    st.enemies = [];
    st.setAsideEnemies = [];
    st.storyAssets = [];
    st.flags.lolGroup = group;
    st.flags.lolKey = null;
    st.flags.lolAct2Ready = false;
    st.flags.lolDiagramDoom = 0;
    st.flags.lolLever = null;
    st.flags.lolLeverBy = null;
    st.flags.lolRegretSealed = false;
    st.flags.lolPoisonValve = false;
    st.flags.lolPoisonBy = null;
    st.flags.lolPet = null;
    st.flags.lolPetDefeated = false;
    st.flags.lolPetSent = false;
    st.flags.lolSecretCard = null;
    st.flags.lolSecretFlavor = null;
    (st.players || []).forEach(function (p) {
      p.defeated = false; p.killed = false;
      p.lolInjected = false;
      p.clues = 0; p.location = null;
    });
    resetDoom(st, 1, 6);
    st.act.stage = 1; st.act.clues = 2 * Math.max(1, (st.players || []).length); st.act.cardId = '70007'; st.act.label = sc.act[0].label;
    st.act.stages = JSON.parse(JSON.stringify(sc.act));
    var leadP = lead(st);
    if (group === 'A') {
      addLoc(st, '70016');
      st.start = P + '70016'; st.startLabel = '秘密之室';
      (st.players || []).forEach(function (p) { p.location = P + '70016'; });
      st.flags.lolKey = { location: P + '70016', controlled: false, controller: null };
      st.flags.lolSecretCard = ['70016', '70017', '70018'][Math.floor(rng() * 3)];
      st.flags.lolSecretFlavor = SECRET_FLAVOR[st.flags.lolSecretCard];
      st.storyAssets.push({ key: 'lolKey', cardId: '70040', name: '神秘之钥', controller: null,
        location: P + '70016', story: true });
      st.act.clues = 2 * Math.max(1, (st.players || []).length); st.act.cardId = '70007'; st.act.label = '第1幕 · 封困（A组）';
    } else if (group === 'B') {
      addLoc(st, '70019'); addLoc(st, '70021');
      var sorrow = P + '70021';
      var rainInv = (st.players || [])[Math.floor(rng() * Math.max(1, st.players.length))] || leadP;
      (st.players || []).forEach(function (p) { p.location = p.id === rainInv.id ? P + '70019' : sorrow; });
      st.start = P + '70019'; st.startLabel = '雨之室';
      st.flags.lolRainInv = rainInv && rainInv.id;
      st.act.clues = 2 * Math.max(1, (st.players || []).length); st.act.cardId = '70008'; st.act.label = '第1幕 · 水墓（B组）';
    } else {
      addLoc(st, '70023'); addLoc(st, '70024');
      (st.players || []).forEach(function (p) { p.location = P + '70023'; });
      st.start = P + '70023'; st.startLabel = '黑夜之室';
      st.flags.lolSecretCard = ['70016', '70017', '70018'][Math.floor(rng() * 3)];
      st.flags.lolSecretFlavor = SECRET_FLAVOR[st.flags.lolSecretCard];
      st.act.clues = 0; st.act.cardId = '70010'; st.act.label = '第1幕 · 拉杆（C组）';
    }
    st.inv = living(st)[0] || leadP;
    if (st.inv) st.inv.location = st.inv.location || st.start;
    addNote(st);
  }

  function enterAct2(st) {
    var group = st.flags.lolGroup;
    st.flags.lolRegretSealed = false;
    addLoc(st, '70025'); addLoc(st, '70026'); addLoc(st, '70027');
    if (group === 'A') addLoc(st, '70029');
    else if (group === 'B') { addLoc(st, '70030'); addLoc(st, '70031'); }
    else { addLoc(st, '70028'); st.flags.lolPet = { cardId: st.flags.lolEpicMode ? '70049' : '70050', name: '艾克索多隆的宠物', health: 4, maxHealth: 4, locked: true }; }
    revealAll(st);
    st.act.stage = 2;
    st.act.cardId = group === 'A' ? '70011' : group === 'B' ? '70012' : '70013';
    st.act.clues = 0;
    st.act.label = group === 'A' ? '第2幕 · 时间扭曲（A组）' : group === 'B' ? '第2幕 · 渗漏之死（B组）' : '第2幕 · 宠物（C组）';
    resetDoom(st, 2, 7);
    st.flags.lolAct2Ready = true;
    st.pendingResolution = null;
    st.phase = 'investigation';
    if (H.log) H.log(st, '第2幕设置：3 处迷宫走廊与' + (group === 'A' ? '腐朽之室' : group === 'B' ? '腐烂之室、毒之室' : '饥饿之室；艾克索多隆的宠物被关押') + '进入游戏。');
  }

  function spawnEixodolon(st, hp) {
    E.ENEMIES[P + 'e_70048'] = { name: '艾克索多隆', fight: 2, evade: 3, health: hp, maxHealth: hp,
      damage: 2, horror: 2, traits: '类人. 仆从. 精英', text: '猎手。反击。获得+6/人生命；不能因伤害被击败。', hunter: 1, retaliate: 1, elite: 1 };
    var e = H.spawnEnemy(st, P + 'e_70048', P + '70032');
    if (e) { e.elite = 1; e.cardId = '70048'; }
    return e;
  }
  function enterAct3(st) {
    addLoc(st, '70032');
    revealAll(st);
    (st.enemies || []).forEach(function (e) { e.engaged = false; e.engagedWith = []; });
    living(st).forEach(function (p) { p.location = P + '70032'; });
    if (st.inv && !st.inv.defeated) st.inv.location = P + '70032';
    st.act.stage = 3; st.act.cardId = st.flags.lolEpicMode ? '70014' : '70015'; st.act.clues = 0; st.act.label = '第3幕 · 逃脱';
    resetDoom(st, 3, 7);
    st.pendingResolution = null;
    st.phase = 'investigation';
    var hp = 6 + 6 * Math.max(1, (st.players || []).length);
    spawnEixodolon(st, hp);
    if (H.log) H.log(st, '第3幕设置：艾克索多隆在废弃仓库现身。');
  }

  function spendClues(st, need) {
    var due = need;
    (st.players || []).forEach(function (p) {
      if (!due) return;
      var take = Math.min(due, Number(p.clues) || 0);
      p.clues -= take; due -= take;
    });
    return due === 0;
  }
  function totalClues(st) {
    return (st.players || []).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
  }
  function nearestTo(st, locId) {
    var ls = living(st);
    if (!ls.length) return null;
    if (!st.locations[locId]) return ls[0];
    return ls.slice().sort(function (a, b) {
      var da = Math.abs(st.locations[a.location].x - st.locations[locId].x) + Math.abs(st.locations[a.location].y - st.locations[locId].y);
      var db = Math.abs(st.locations[b.location].x - st.locations[locId].x) + Math.abs(st.locations[b.location].y - st.locations[locId].y);
      return da - db;
    })[0];
  }

  sc.setup = function (st) {
    st.flags = st.flags || {};
    st.players.forEach(function (p, i) { if (i === 0) p.lead = true; });
    var forced = st.flags && st.flags.lolEpicGroup;
    if (/^[ABC]$/.test(String(forced || ''))) {
      initGroup(st, forced);
      return;
    }
    initGroup(st, 'A');
    var l = lead(st);
    var options = [
      { key: 'A', label: 'A 组 · 秘密之室与神秘之钥' },
      { key: 'B', label: 'B 组 · 雨之室与灌水饲养室' },
      { key: 'C', label: 'C 组 · 黑夜之室与悔恨之室' }
    ];
    if ((st.players || []).length >= 3) {
      options.push({ key: 'EPIC', label: '三组史诗多人 · 至少 3 人，本地同屏三组' });
    }
    st.pendingChoice = {
      id: 'lolGroup', inv: l.id, invName: l.name, title: '选择本局分组',
      text: '单组模式可选择 A / B / C 组；三组史诗多人把调查员分到 A/B/C 三组，各自独立游玩。',
      options: options,
      data: { kind: 'lolGroup' }
    };
  };

  sc.locationAbilitiesFor = function (st, l, inv) {
    var list = [];
    if (!l || !inv) return list;
    var group = st.flags.lolGroup;
    if (group === 'A' && l.id === P + '70016' && st.flags.lolKey && !st.flags.lolKey.controlled) {
      list.push({ label: '行动：调查（智力3），控制神秘之钥', cost: 1,
        use: function (s, iv) {
          return H.runTestThen(s, 'int', 3, Math.random, { inv: iv }, function (ok) {
            if (!ok) return { text: '钥匙仍卡在墙缝里' };
            s.flags.lolKey.controlled = true; s.flags.lolKey.controller = iv.id;
            var key = (s.storyAssets || []).find(function (a) { return a.cardId === '70040'; });
            if (key) { key.controller = iv.id; key.location = null; }
            else s.storyAssets.push({ key: 'lolKey', cardId: '70040', name: '神秘之钥', controller: iv.id, story: true });
            if (H.log) H.log(s, iv.name + '控制了神秘之钥。');
            return { text: '你控制了神秘之钥' };
          });
        }
      });
    }
    if (group === 'A' && l.id === P + '70029' && (Number(l.clues) || 0) <= 0) {
      list.push({ label: '快速：夺取被搁置的“腐朽图表”', cost: 0,
        use: function (s, iv) {
          s.storyAssets = s.storyAssets || [];
          if (!s.storyAssets.some(function (a) { return a.cardId === '70047'; })) {
            s.storyAssets.push({ key: 'lolDecayDiagram', cardId: '70047', name: '腐朽图表', controller: iv.id, story: true });
          }
          return { text: '你取得了腐朽图表' };
        }
      });
    }
    if (group === 'B' && l.id === P + '70030' && (Number(l.clues) || 0) <= 0) {
      list.push({ label: '快速：夺取被搁置的“腐烂图表”', cost: 0,
        use: function (s, iv) {
          s.storyAssets = s.storyAssets || [];
          if (!s.storyAssets.some(function (a) { return a.cardId === '70043'; })) {
            s.storyAssets.push({ key: 'lolRotDiagram', cardId: '70043', name: '腐烂图表', controller: iv.id, story: true });
          }
          return { text: '你取得了腐烂图表' };
        }
      });
    }
    if (group === 'C' && l.id === P + '70028' && (Number(l.clues) || 0) <= 0) {
      list.push({ label: '快速：夺取被搁置的“饥饿图表”', cost: 0,
        use: function (s, iv) {
          s.storyAssets = s.storyAssets || [];
          if (!s.storyAssets.some(function (a) { return a.cardId === '70045'; })) {
            s.storyAssets.push({ key: 'lolHungerDiagram', cardId: '70045', name: '饥饿图表', controller: iv.id, story: true });
          }
          return { text: '你取得了饥饿图表' };
        }
      });
    }
    if (group === 'B' && l.id === P + '70031') {
      list.push({ label: '行动：穿过毒坑，转动阀门', cost: 1,
        use: function (s, iv) {
          s.flags.lolPoisonValve = true; s.flags.lolPoisonBy = iv.id;
          if (H.log) H.log(s, iv.name + '转动了毒之室的阀门。');
          return { text: '你转动了阀门。毒气开始在室内积聚。' };
        }
      });
    }
    if (group === 'C' && l.id === P + '70024' && st.act.stage === 1 && !st.flags.lolLever) {
      list.push({ label: '行动：花费 2/人线索，拉动一根拉杆', cost: 1,
        use: function (s, iv) {
          var need = 2 * Math.max(1, (s.players || []).length);
          if (totalClues(s) < need) return { text: '线索不足，无法启动拉杆（需要 ' + need + ' 个线索）' };
          s.pendingChoice = {
            id: 'lolLever', inv: iv.id, invName: iv.name, title: '选择拉杆',
            text: '你拉动左、中、右哪一根拉杆？',
            options: [{ key: 'left', label: '左' }, { key: 'middle', label: '中' }, { key: 'right', label: '右' }],
            data: { kind: 'lolLever', cost: need }
          };
          return { text: '' };
        }
      });
    }
    if (group === 'B' && l.id === P + '70021') {
      list.push({ label: '行动：检定意志(2)，解读玻璃图表', cost: 1,
        use: function (s, iv) {
          return H.runTestThen(s, 'will', 2, Math.random, { inv: iv }, function (ok) {
            if (!ok) return { text: '图表在你眼前扭曲，什么也看不清' };
            var rain = s.locations[P + '70019'];
            if (rain && (Number(rain.clues) || 0) > 0) { rain.clues -= 1; iv.clues = (iv.clues || 0) + 1; return { text: '你从雨之室夺取了 1 个线索' }; }
            var other = (s.players || []).find(function (p) { return p !== iv && p.location === P + '70019' && (p.clues || 0) > 0; });
            if (other) { other.clues -= 1; iv.clues = (iv.clues || 0) + 1; return { text: '你从雨之室的调查员处夺取了 1 个线索' }; }
            return { text: '图表中没有可夺取的线索' };
          });
        }
      });
    }
    if (group === 'C' && l.id === P + '70023') {
      list.push({ label: '行动：检定智力(4)，查看墙上的文字', cost: 1,
        use: function (s, iv) {
          return H.runTestThen(s, 'int', 4, Math.random, { inv: iv }, function (ok) {
            if (!ok) return { text: '墙上的文字在你眼前游动，无法辨认' };
            var card = s.flags.lolSecretCard;
            if (H.log) H.log(s, iv.name + '看到了场景参考卡下方秘密之室的文字：' + SECRET_FLAVOR[card]);
            return { text: '你看到秘密之室的墙上写着“' + (SECRET_FLAVOR[card] || '?') + '”' };
          });
        }
      });
    }
    return list;
  };

  sc.storyAbilityFor = function (st, sa, inv) {
    if (!sa || !inv || sa.controller !== inv.id) return null;
    if (sa.cardId === '70047' && st.locations[inv.location] && st.locations[inv.location].cardId === '70029') {
      return { label: '行动：在腐朽图表上放置 1 毁灭，并可翻转任意数量线索', cost: 1,
        use: function (s, who) {
          var max = Math.max(0, Number(who.clues) || 0);
          var opts = [];
          for (var i = 0; i <= max; i++) opts.push({ key: 'lolFlip:' + i, label: i ? '翻转 ' + i + ' 个线索' : '不翻转线索' });
          s.pendingChoice = { id: 'lolFlip', inv: who.id, invName: who.name, title: '腐朽图表', text: '放置 1 个毁灭；可额外将任意数量线索翻为毁灭。', options: opts, data: { kind: 'lolFlip' } };
          return { text: '' };
        }
      };
    }
    if (sa.cardId === '70043' && st.locations[inv.location] && st.locations[inv.location].cardId === '70030') {
      return { label: '行动：调查（智力3），夺取神秘注射器', cost: 1,
        use: function (s, who) {
          return H.runTestThen(s, 'int', 3, Math.random, { inv: who }, function (ok) {
            if (!ok) return { text: '你没能取到注射器' };
            if (!s.storyAssets.some(function (a) { return a.cardId === '70041'; })) {
              s.storyAssets.push({ key: 'lolSyringe', cardId: '70041', name: '神秘注射器', controller: who.id, story: true });
            }
            return { text: '你取得了神秘注射器' };
          });
        }
      };
    }
    if (sa.cardId === '70045' && st.locations[inv.location] && st.locations[inv.location].cardId === '70028' && st.flags.lolPet && st.flags.lolPet.locked) {
      return { label: '行动：花费 1 线索，对锁住的宠物造成 4 点伤害', cost: 1,
        use: function (s, who) {
          if ((Number(who.clues) || 0) < 1) return { text: '没有线索' };
          who.clues -= 1;
          s.flags.lolPet.health = Math.max(0, (s.flags.lolPet.health || 0) - 4);
          if (s.flags.lolPet.health <= 0) {
            s.flags.lolPetDefeated = true;
            s.victoryDisplay = s.victoryDisplay || [];
            s.victoryDisplay.push({ id: s.flags.lolPet.cardId || '70050', name: '艾克索多隆的宠物', victory: 1, source: 'enemy' });
            if (H.log) H.log(s, '艾克索多隆的宠物在关押中被重创。');
          }
          return { text: '宠物在玻璃槽中剧烈抽搐' };
        }
      };
    }
    if (sa.cardId === '70041') {
      return { label: '行动：使用神秘注射器', cost: 1,
        use: function (s, who) {
          var here = (s.players || []).filter(function (p) { return !p.defeated && p.location === who.location; });
          s.pendingChoice = { id: 'lolSyringe', inv: who.id, invName: who.name, title: '选择注射对象', text: '选择你所在地点的一名调查员。该调查员被视为“已被注射”。',
            options: here.map(function (p) { return { key: p.id, label: p.name }; }), data: { kind: 'lolSyringe' } };
          return { text: '' };
        }
      };
    }
    return null;
  };

  function handleB(st) {
    var passAt = null;
    (st.players || []).forEach(function (p) {
      if (p.defeated || passAt) return;
      var here = (st.players || []).filter(function (x) { return !x.defeated && x.location === p.location; });
      var total = here.reduce(function (n, x) { return n + (Number(x.clues) || 0); }, 0);
      if (total >= 2 * here.length) passAt = p.location;
    });
    if (passAt) {
      var here = (st.players || []).filter(function (p) { return !p.defeated && p.location === passAt; });
      var need = 2 * here.length;
      here.forEach(function (p) {
        var take = Math.min(need, Number(p.clues) || 0);
        p.clues -= take; need -= take;
      });
      enterAct2(st);
      return;
    }
    (st.players || []).forEach(function (p) { p.clues = 0; });
    var rain = (st.players || []).find(function (p) { return p.id === st.flags.lolRainInv; });
    if (rain) killOne(st, rain, '雨之室的水位吞没了你');
    if (st.phase !== 'ended') enterAct2(st);
  }
  function handleC(st) {
    if (!st.flags.lolLever) {
      var near = nearestTo(st, P + '70024');
      if (near) killOne(st, near, '拉杆时限已过');
      if (st.phase !== 'ended') enterAct2(st);
      return;
    }
    if (st.flags.lolLever !== st.flags.lolSecretFlavor) {
      var puller = (st.players || []).find(function (p) { return p.id === st.flags.lolLeverBy; });
      if (puller) killOne(st, puller, '拉错了拉杆');
    }
    if (st.phase !== 'ended') enterAct2(st);
  }

  sc.actProgress = function (st, inv) {
    var group = st.flags && st.flags.lolGroup;
    var stage = st.act && st.act.stage;
    var players = (st.players || []).filter(function (p) { return !p.defeated && !p.killed; });
    if (stage === 1) {
      if (group === 'A') {
        var needA = 2 * Math.max(1, players.length);
        var gotA = totalClues(st);
        return { text: '钥匙 ' + (st.flags.lolKey && st.flags.lolKey.controlled ? '已控制' : '未控制') + ' · 线索 ' + gotA + ' / ' + needA,
          value: Math.min(gotA, needA), max: needA };
      }
      if (group === 'B') {
        var best = 0, bestNeed = 2;
        players.forEach(function (p) {
          var here = players.filter(function (x) { return x.location === p.location; });
          var sum = here.reduce(function (n, x) { return n + (Number(x.clues) || 0); }, 0);
          var need = 2 * here.length;
          if (sum / need > best / bestNeed) { best = sum; bestNeed = need; }
        });
        return { text: '同地点线索 ' + best + ' / ' + bestNeed, value: Math.min(best, bestNeed), max: bestNeed };
      }
      if (group === 'C') {
        return { text: st.flags.lolLever ? '拉杆已拉 · 等待议程' : '拉杆未拉', value: st.flags.lolLever ? 1 : 0, max: 1 };
      }
    }
    if (stage === 2) {
      if (group === 'A') {
        var doom = (Number(st.agenda.doom) || 0) + (Number(st.flags.lolDiagramDoom) || 0);
        return { text: '毁灭 ' + doom + ' / 11', value: Math.min(doom, 11), max: 11 };
      }
      if (group === 'B') {
        return { text: st.flags.lolPoisonValve ? '毒室阀门 已转动' : '毒室阀门 未转动',
          value: st.flags.lolPoisonValve ? 1 : 0, max: 1 };
      }
      if (group === 'C') {
        var pet = st.flags.lolPet || {};
        return { text: st.flags.lolPetDefeated ? '宠物已解决' : ('宠物 ' + (pet.health == null ? 4 : pet.health) + ' / 4 · 关押中'),
          value: st.flags.lolPetDefeated ? 1 : 0, max: 1 };
      }
    }
    if (stage === 3) {
      var boss = (st.enemies || []).find(function (e) { return e.cardId === '70048'; });
      if (boss) return { text: '艾克索多隆 ' + Math.max(0, boss.health) + ' / ' + boss.maxHealth,
        value: Math.max(0, boss.maxHealth - boss.health), max: boss.maxHealth };
      return { text: '艾克索多隆未现身', value: 0, max: 1 };
    }
    return null;
  };

  sc.hooks = sc.hooks || {};
  sc.hooks.moveAllowed = function (st, inv, from, to) {
    var group = st.flags && st.flags.lolGroup;
    if (!from || !to) return true;
    if (group === 'B' && st.act.stage === 1
      && (from.cardId === '70019' || to.cardId === '70019')) return false;
    if (group === 'C' && st.act.stage === 1) {
      if (from.cardId === '70024' && st.flags.lolRegretSealed) return false;
      if (to.cardId === '70024' && (st.players || []).some(function (p) {
        return !p.defeated && !p.killed && p.id !== inv.id && p.location === to.id;
      })) return false;
    }
    return true;
  };
  sc.encounterSpawnGuard = function (st, card, inv, rng) {
    if (!card || card.type !== 'enemy') return false;
    if (st.flags.lolGroup !== 'B' || st.act.stage !== 1) return false;
    if (!inv || inv.location !== P + '70019') return false;
    if (Number(st.flags.lolRainGuardDepth) > 0) return false;
    st.flags.lolRainGuardDepth = 1;
    if (H.log) H.log(st, '雨之室封闭：弃掉敌人牌“' + card.name + '”，重新抽 1 张。');
    if (H.drawEncounter) H.drawEncounter(st, rng || Math.random, inv);
    st.flags.lolRainGuardDepth = 0;
    return true;
  };
  sc.hooks.choiceResolved = function (st, ctx) {
    if (!ctx) return;
    if (ctx.id === 'lolGroup' && /^[ABC]$/.test(String(ctx.choice))) {
      initGroup(st, ctx.choice);
      if (H.log) H.log(st, '本局选择 ' + ctx.choice + ' 组。');
      return;
    }
    if (ctx.id === 'lolFlip') {
      var n = Number(String(ctx.choice || '').split(':')[1]) || 0;
      var inv = (st.players || []).find(function (p) { return p.id === ctx.inv; });
      if (inv) { n = Math.min(n, Number(inv.clues) || 0); inv.clues -= n; }
      st.flags.lolDiagramDoom = (Number(st.flags.lolDiagramDoom) || 0) + 1 + n;
      if (H.log) H.log(st, '腐朽图表上放置了 ' + (1 + n) + ' 个毁灭（图表毁灭 ' + st.flags.lolDiagramDoom + '）。');
      return;
    }
    if (ctx.id === 'lolLever') {
      var who = (st.players || []).find(function (p) { return p.id === ctx.inv; });
      var need = 2 * Math.max(1, (st.players || []).length);
      if (!spendClues(st, need)) return;
      st.flags.lolLever = ctx.choice;
      st.flags.lolLeverBy = ctx.inv;
      st.flags.lolRegretSealed = true;
      if (who) who.location = P + '70024';
      if (H.log) H.log(st, (who ? who.name : '调查员') + '拉动了' + ({ left: '左', middle: '中', right: '右' }[ctx.choice] || ctx.choice) + '拉杆。');
      return;
    }
    if (ctx.id === 'lolSyringe') {
      var target = (st.players || []).find(function (p) { return p.id === ctx.choice; });
      if (target) target.lolInjected = true;
      st.storyAssets = (st.storyAssets || []).filter(function (a) { return a.cardId !== '70041'; });
      st.gameRemoved = st.gameRemoved || [];
      st.gameRemoved.push({ cardId: '70041', name: '神秘注射器' });
      if (H.log) H.log(st, (target ? target.name : '调查员') + '被注射了。');
    }
  };

  sc.hooks.agendaAdvanced = function (st) {
    if (!st || st.phase === 'ended') return;
    var group = st.flags.lolGroup;
    if (st.act.stage === 1) {
      if (group === 'B') { handleB(st); return; }
      if (group === 'C') { handleC(st); return; }
      var key = st.flags.lolKey && st.flags.lolKey.controlled;
      var need = 2 * Math.max(1, (st.players || []).length);
      if (!key || totalClues(st) < need) { killAll(st, sc.resolutions.R1.text); return; }
      spendClues(st, need);
      st.storyAssets = (st.storyAssets || []).filter(function (a) { return a.cardId !== '70040'; });
      st.flags.lolKey.controlled = false;
      enterAct2(st);
      return;
    }
    if (st.act.stage === 2) {
      if (group === 'A') {
        var doom = (Number(st.agenda.doom) || 0) + (Number(st.flags.lolDiagramDoom) || 0);
        if (doom < 11) { killAll(st, sc.resolutions.R1.text); return; }
        enterAct3(st);
        return;
      }
      if (group === 'B') {
        var valve = st.flags.lolPoisonValve;
        var by = (st.players || []).find(function (p) { return p.id === st.flags.lolPoisonBy; });
        if (!valve) {
          living(st).forEach(function (p) { p.location = P + '70031'; });
          living(st).slice().forEach(function (p) { if (!p.lolInjected) killOne(st, p, '毒气灌入肺部'); });
        } else if (by && !by.lolInjected) {
          killOne(st, by, '毒液从皮肤渗入');
        }
        if (st.phase !== 'ended') enterAct3(st);
        return;
      }
      if (st.flags.lolPetDefeated || st.flags.lolPetSent) { enterAct3(st); return; }
      var pet = st.flags.lolPet;
      if (pet && pet.health > 0) {
        E.ENEMIES[P + 'e_70050'] = { name: '艾克索多隆的宠物', fight: 4, evade: 4, health: pet.health, maxHealth: pet.maxHealth,
          damage: 2, horror: 2, traits: '怪物. 精英', text: '猎手。反击。', hunter: 1, retaliate: 1, elite: 1 };
        var spawned = H.spawnEnemy(st, P + 'e_70050', P + '70028');
        if (spawned) {
          spawned.cardId = '70050';
          living(st).filter(function (p) { return p.location === P + '70028'; }).forEach(function (p) { H.enemyAttackNow(st, spawned, p); });
        }
      }
      if (st.phase !== 'ended') enterAct3(st);
      return;
    }
    if (st.act.stage === 3) killAll(st, sc.resolutions.R1.text);
  };

  sc.hooks.enemyDamaged = function (st, ctx) {
    var e = ctx && ctx.enemy;
    if (!e) return;
    if (e.cardId === '70048' && (Number(e.health) || 0) <= 0) {
      e.health = 0;
      if (st.flags.lolEpicMode && typeof sc.epicCheckBosses === 'function') sc.epicCheckBosses(st);
      else endR2(st);
    } else if (e.cardId === '70050' && (Number(e.health) || 0) <= 0) {
      st.flags.lolPetDefeated = true;
      st.flags.lolPet = st.flags.lolPet || {};
      st.flags.lolPet.health = 0;
    }
  };
  sc.hooks.enemyWouldBeDefeated = function (st, e) {
    if (e && e.cardId === '70048') return (Number(e.health) || 0) <= 0;
    return true;
  };
  sc.hooks.enemyDefeated = function (st, ctx) {
    var e = ctx && ctx.enemy;
    if (e && e.cardId === '70048') {
      e.health = 0;
      if (st.flags.lolEpicMode && typeof sc.epicCheckBosses === 'function') { sc.epicCheckBosses(st); return true; }
      endR2(st); return true;
    }
    if (e && e.cardId === '70050') { st.flags.lolPetDefeated = true; return true; }
    return false;
  };

  // 供三组史诗模块复用地点定义与投放函数，避免复制地图数据。
  sc.epicAddLocation = addLoc;
  sc.epicLocations = ALL;
})();






