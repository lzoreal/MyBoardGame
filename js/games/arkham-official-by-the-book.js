/* By the Book（90032）手工化：罗兰·班克斯与九名阴谋者 */
(function () {
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;

  var P = 'btb_police';
  var BASE = ['btb_northside', 'btb_easttown', 'btb_rivertown', 'btb_stmary',
    'btb_graveyard', 'btb_miskatonic', P];
  var DOWNTOWN = ['btb_downtown1', 'btb_downtown2'];
  var SOUTHSIDE = ['btb_southside1', 'btb_southside2'];
  var ALL_LOCS = BASE.concat(DOWNTOWN, SOUTHSIDE);
  var ROLAND = 'detective';

  E.CARDS['90036'] = {
    id: '90036', type: 'location', name: '阿卡姆警察局', englishName: 'Arkham Police Station',
    clues: 4, shroud: 2, traits: '阿卡姆',
    text: '阿卡姆警察局与河岸城、商业区、东城区相连，反之亦然。\n[快速]：移动到一个连接地点。\n[快速]选择本地点的一个非弱点[[邪教徒]]敌人并花费等于其剩余生命的线索：谈判。将该敌人加入胜利区。'
  };

  function log(state, text) { E.helpers.log(state, text); }
  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }
  function living(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
  }
  function isRoland(inv) {
    return inv && (inv.id === ROLAND || inv.ability === 'roland' || inv.ability === 'rolandP');
  }
  function cultistsAt(state, locId) {
    return (state.enemies || []).filter(function (e) {
      return e.cultist && e.health > 0 && e.location === locId && !e.inVictory;
    });
  }
  function groupSpendClues(state, locId, each) {
    var group = living(state).filter(function (p) { return p.location === locId; });
    if (!group.length) return false;
    if (group.some(function (p) { return (Number(p.clues) || 0) < each; })) return false;
    group.forEach(function (p) { p.clues -= each; });
    return true;
  }
  function caught(state) {
    state.flags.btbCaught = state.flags.btbCaught || [];
    return state.flags.btbCaught;
  }

  /* 谈判/抓获：加入胜利区，而不是击败 */
  function catchCultist(state, enemy, how) {
    if (!enemy || enemy.inVictory || enemy.health <= 0) return false;
    enemy.health = 0;
    enemy.inVictory = true;
    enemy.engaged = false;
    enemy.engagedWith = [];
    (state.players || []).forEach(function (p) {
      if (p.engagedWith) p.engagedWith = p.engagedWith.filter(function (id) { return id !== enemy.id; });
    });
    state.cultistsFound = (Number(state.cultistsFound) || 0) + 1;
    state.victoryDisplay = state.victoryDisplay || [];
    state.victoryDisplay.push({
      id: enemy.cardId || enemy.key, name: enemy.name, victory: Number(enemy.victory) || 0, source: 'enemy'
    });
    caught(state).push({ key: enemy.key, name: enemy.name, victory: Number(enemy.victory) || 0 });
    log(state, enemy.name + ' ' + (how || '被谈判') + '，加入胜利区（' + state.cultistsFound + ' 名阴谋者）。');
    if (state.cultistsFound >= 10) {
      state.pendingResolution = {
        id: 'btb-win', title: 'R1 · 结案', text: '十名阴谋者全部落网。', choices: ['R1']
      };
    }
    return true;
  }

  function spawnConspirator(state, locId, inv) {
    var loc = state.locations[locId];
    if (!loc || !loc.btbConspirator) return null;
    var key = loc.btbConspirator.key;
    var name = loc.btbConspirator.name;
    loc.btbConspirator = null;
    loc.text = (loc.btbBaseText || loc.text || '') + '\n阴谋者已经被翻开。';
    var e = E.helpers.spawnEnemy(state, key, locId);
    if (e) {
      e.engaged = true;
      e.engagedWith = [inv.id];
      inv.engagedWith = inv.engagedWith || [];
      if (inv.engagedWith.indexOf(e.id) < 0) inv.engagedWith.push(e.id);
      log(state, '阴谋者 ' + name + ' 在' + loc.name + '被翻开，并与' + inv.name + '交战。');
    }
    return e;
  }

  function centralLocation() {
    return 'btb_rivertown';
  }

  /* ---------------- 遭遇效果 ---------------- */

  E.registerEncounterEffect('btbHuntingShadow', function (state, card, rng, inv) {
    if ((Number(inv.clues) || 0) <= 0) {
      E.helpers.takeDamage(state, inv, 2);
      log(state, '追猎之影：没有线索，受到 2 点伤害。');
      return;
    }
    state.pendingChoice = {
      id: 'btbShadow', inv: inv.id, invName: inv.name, title: '追猎之影',
      text: '选择：花费 1 个线索，或受到 2 点伤害。',
      data: { resumeMythos: true },
      options: [
        { key: 'clue', label: '花费 1 个线索' },
        { key: 'damage', label: '受到 2 点伤害' }
      ]
    };
  });

  E.registerEncounterEffect('btbCryptChill', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'will', 4, rng || Math.random, { inv: inv }, function (success) {
      if (success) {
        log(state, '地穴寒意：意志检定成功。');
        return { ok: true, state: state };
      }
      var assets = (inv.assets || []).slice();
      if (!assets.length) {
        E.helpers.takeDamage(state, inv, 2);
        log(state, '地穴寒意：没有支援可弃，受到 2 点伤害。');
        return { ok: true, state: state };
      }
      var options = assets.map(function (id, i) {
        return { key: 'asset:' + i, label: '弃掉 ' + ((E.CARDS[id] || {}).name || id) };
      });
      state.pendingChoice = {
        id: 'btbCrypt', inv: inv.id, invName: inv.name, title: '地穴寒意',
        text: '选择并弃掉 1 个你控制的支援。', data: { resumeMythos: true }, options: options
      };
      return { ok: true, state: state };
    });
  });

  E.registerEncounterEffect('btbObscuringFog', function (state, card, rng, inv) {
    var loc = state.locations[inv.location];
    if (!loc || loc.btbFog) { log(state, '遮蔽的浓雾：当前地点已有浓雾。'); return; }
    loc.btbFog = true;
    loc.shroud = (Number(loc.shroud) || 0) + 2;
    log(state, '遮蔽的浓雾附在' + loc.name + '：隐蔽值 +2。');
  });

  E.registerEncounterEffect('btbWingsOfDarkness', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'agi', 4, rng || Math.random, { inv: inv }, function (success) {
      if (!success) {
        E.helpers.takeDamage(state, inv, 1);
        if (state.phase !== 'ended') E.helpers.takeHorror(state, inv, 1);
        (state.enemies || []).forEach(function (e) {
          if (e.key !== 'btbNightgaunt' && e.engagedWith) {
            e.engagedWith = e.engagedWith.filter(function (id) { return id !== inv.id; });
          }
        });
        inv.engagedWith = (inv.engagedWith || []).filter(function (id) {
          var e = (state.enemies || []).find(function (x) { return x.id === id; });
          return e && e.key === 'btbNightgaunt';
        });
        var dest = centralLocation();
        if (state.locations[dest]) {
          var still = (state.enemies || []).filter(function (e) {
            return e.key === 'btbNightgaunt' && (e.engagedWith || []).indexOf(inv.id) >= 0;
          });
          E.helpers.moveInvestigator(state, inv, dest);
          still.forEach(function (e) {
            e.location = dest;
            e.engaged = true;
            e.engagedWith = [inv.id];
          });
          inv.engagedWith = still.map(function (e) { return e.id; });
          log(state, '黑暗之翼：受到 1 伤害 1 恐惧，脱离非夜魇敌人并移动到' + state.locations[dest].name + '。');
        }
      } else {
        log(state, '黑暗之翼：敏捷检定成功。');
      }
      return { ok: true, state: state };
    });
  });

  E.registerEncounterEffect('btbLockedDoor', function (state, card, rng, inv) {
    var pool = Object.keys(state.locations || {}).filter(function (id) {
      var l = state.locations[id];
      return l && l.inPlay !== false && !l.btbLocked;
    }).sort(function (a, b) {
      return (Number(state.locations[b].clues) || 0) - (Number(state.locations[a].clues) || 0);
    });
    if (!pool.length) { log(state, '锁住的门：没有合法地点。'); return; }
    var loc = state.locations[pool[0]];
    loc.btbLocked = true;
    loc.noInvestigate = true;
    log(state, '锁住的门附在' + loc.name + '：该地点不能调查。');
  });

  E.registerEncounterEffect('btbOfferOfPower', function (state, card, rng, inv) {
    state.pendingChoice = {
      id: 'btbOffer', inv: inv.id, invName: inv.name, title: '力量的献礼',
      text: '选择：抽 2 张牌并在当前议程放置 2 个毁灭标记（可能导致推进），或受到 2 点恐惧。',
      data: { resumeMythos: true },
      options: [
        { key: 'draw', label: '抽 2 张牌，议程 +2 毁灭' },
        { key: 'horror', label: '受到 2 点恐惧' }
      ]
    };
  });

  E.registerEncounterEffect('btbDissonantVoices', function (state, card, rng, inv) {
    inv.threats = inv.threats || [];
    if (!inv.threats.some(function (t) { return t.btbDissonant; })) {
      inv.threats.push({
        id: 'btbDissonant', name: '不和谐之声', btbDissonant: true, noAction: true,
        text: '你不能打出支援或事件。回合结束时弃掉本卡。'
      });
      inv.noPlay = true;
      log(state, '不和谐之声进入' + inv.name + '的威胁区域：不能打出支援或事件。');
    }
  });

  function btbKey(key) {
    var def = s.enemies[key] || {};
    return { key: key, name: def.name || key };
  }

  function usedOnce(inv, key) {
    inv.btbUsed = inv.btbUsed || {};
    return !!inv.btbUsed[key];
  }
  function markUsed(inv, key) {
    inv.btbUsed = inv.btbUsed || {};
    inv.btbUsed[key] = true;
  }
  function cardDef(id) { return E.CARDS[id] || {}; }
  function openSearchChoice(state, inv, ids, kind, title) {
    if (!ids.length) return false;
    state.pendingChoice = {
      id: 'btbSearch', inv: inv.id, invName: inv.name, title: title,
      text: '选择 1 张加入手牌，然后混洗牌库。',
      data: { cards: ids, kind: kind, resumeMythos: false },
      options: ids.map(function (id, i) {
        return { key: String(i), label: cardDef(id).name || id };
      })
    };
    return true;
  }

  /* ---------------- 剧本 ---------------- */

  var s = {
    id: 'oa_90032',
    chapter: 'Parallel Investigators · 独立剧本',
    campaign: 'Parallel · 官方剧本',
    name: '照章办事', subtitle: 'By the Book',
    englishName: 'By the Book',
    order: 900320, xp: 0,
    fidelity: 'manual',
    requiredInvestigators: ['rolandP'],
    start: P, startLabel: '进入阿卡姆警察局',
    canResign: true,
    resignResolution: 'R1',
    intro: '又一副尸体被发现在黑窟。你循着线索追查，认为幕后主使是国会议员格雷先生。这是你从未遇过的案子——你能扳倒这样一位有权势的政客和他的同谋圈吗？',
    how: '官方挑战剧本手工化：9 个阿卡姆地点开局，每个地点下扣着 1 名面朝下的阴谋者（5 名独特邪教徒 + 3 名侍僧 + 1 名秘社巫师）；格雷先生开局在警察局与罗兰交战，合计 10 名阴谋者。所有调查员从阿卡姆警察局出发，罗兰额外获得 1 个线索。计划 1 的快速能力可组队花费每调查员 1 线索翻开阴谋者；警察局的快速能力可花费等于剩余生命的线索将其谈判并加入胜利区。所有非弱点邪教徒在被击败时改为治愈到剩 1 点生命。议程 6/8 毁灭；罗兰被击败立即进入 R2。',
    locations: {
      btb_northside: { cardId: '01134', name: '北区', shroud: 3, clues: 2, x: 18, y: 18, links: ['btb_miskatonic', 'btb_downtown1', 'btb_downtown2'], text: '[行动]花费 5 资源：获得 2 个线索。（每场游戏仅限一次）' },
      btb_easttown: { cardId: '01132', name: '东城区', shroud: 2, clues: 1, x: 82, y: 18, allyDiscount: 2, links: ['btb_rivertown', 'btb_downtown1', 'btb_downtown2'], text: '你在此地打出盟友支援的费用 -2。' },
      btb_rivertown: { cardId: '01125', name: '河岸城', shroud: 1, clues: 1, x: 18, y: 58, links: ['btb_northside', 'btb_easttown', 'btb_miskatonic', 'btb_southside1', 'btb_southside2', 'btb_graveyard'], text: '河水拍着石阶，雾里有船桨的声音。' },
      btb_stmary: { cardId: '01128', name: '圣玛丽医院', shroud: 2, clues: 1, x: 82, y: 82, links: ['btb_southside1', 'btb_southside2', 'btb_miskatonic'], text: '[行动]：治愈 3 点伤害。（每场游戏仅限一次）' },
      btb_graveyard: { cardId: '01133', name: '墓地', shroud: 1, clues: 2, x: 18, y: 82, links: ['btb_rivertown'], text: '进入墓地时进行意志(3)检定；失败受到 2 点恐惧或退回河岸城。' },
      btb_miskatonic: { cardId: '01129', name: '米斯卡塔尼克大学', shroud: 4, clues: 2, x: 50, y: 18, links: ['btb_southside1', 'btb_southside2', 'btb_stmary', 'btb_rivertown', 'btb_downtown1', 'btb_downtown2'], text: '[行动]：查看牌库顶 6 张，找 1 张书籍/法术加入手牌并混洗牌库。' },
      btb_downtown1: { cardId: '01130', name: '商业区', shroud: 3, clues: 1, x: 82, y: 50, links: ['btb_easttown', 'btb_northside', P], text: '[行动]：获得 3 资源。（每场游戏仅限一次）' },
      btb_downtown2: { cardId: '01131', name: '商业区', shroud: 4, clues: 2, x: 82, y: 50, links: ['btb_easttown', 'btb_northside', P], text: '[行动]：治愈 3 点恐惧。（每场游戏仅限一次）' },
      btb_southside1: { cardId: '01126', name: '南区', shroud: 3, clues: 1, x: 50, y: 50, links: ['btb_rivertown', 'btb_stmary', 'btb_miskatonic'], text: '[行动]：抽 3 张牌。（每场游戏仅限一次）' },
      btb_southside2: { cardId: '01127', name: '南区', shroud: 2, clues: 1, x: 50, y: 50, links: ['btb_rivertown', 'btb_stmary', 'btb_miskatonic'], text: '[行动]：从牌库查找 1 张[[盟友]]支援加入手牌并混洗牌库。（每场游戏仅限一次）' },
      btb_police: { cardId: '90036', name: '阿卡姆警察局', shroud: 2, clues: 4, x: 50, y: 82, traits: '阿卡姆', links: ['btb_rivertown', 'btb_downtown1', 'btb_downtown2', 'btb_easttown'], text: '[快速]：移动到一个连接地点。\n[快速]选择本地点的一个非弱点[[邪教徒]]敌人并花费等于其剩余生命的线索：谈判。将其加入胜利区。' }
    },
    setup: [
      { op: 'log', text: '开局：9 个阿卡姆地点各扣置 1 名面朝下的阴谋者，格雷先生与罗兰·班克斯在阿卡姆警察局交战；罗兰获得 1 个线索。' }
    ],
    enemies: {
      btbGrey: {
        card: '90033b', name: '格雷先生', subname: '腐败政客', fight: 3, evade: 2, health: 3,
        healthBonusPerInvestigator: 2, damage: 1, horror: 1, hunter: true, cultist: true,
        elite: true, victory: 1, defeatHealsTo: 1, traits: '人形. 邪教徒. 精英',
        spawnAt: 'btb_police', prey: '罗兰·班克斯',
        text: '生成 - 与罗兰·班克斯交战。猎手。格雷先生获得 +2[per_investigator] 生命。强制 - 格雷先生攻击一名调查员后：该调查员抽取遭遇牌库顶牌。'
      },
      btbWolf: {
        card: '01137', name: '“狼人”德鲁', fight: 4, evade: 2, health: 4, damage: 2, horror: 0,
        cultist: true, victory: 1, defeatHealsTo: 1, onAttackHeal: 1, traits: '人形. 邪教徒',
        text: '强制 - “狼人”德鲁攻击后：治愈他 1 点伤害。'
      },
      btbHerman: {
        card: '01138', name: '赫尔曼·柯林斯', fight: 3, evade: 4, health: 4, damage: 1, horror: 1,
        cultist: true, victory: 1, defeatHealsTo: 1, parley: { discard: 4 }, traits: '人形. 邪教徒',
        text: '[行动]弃掉 4 张手牌：谈判。将赫尔曼·柯林斯加入胜利区。'
      },
      btbPeter: {
        card: '01139', name: '彼得·沃伦', fight: 2, evade: 3, health: 3, damage: 1, horror: 0,
        cultist: true, victory: 1, defeatHealsTo: 1, parley: { clues: 2 }, traits: '人形. 邪教徒. 米斯卡塔尼克',
        text: '[行动]花费 2 个线索：谈判。将彼得·沃伦加入胜利区。'
      },
      btbVictoria: {
        card: '01140', name: '维多利亚·德弗罗', fight: 3, evade: 2, health: 3, damage: 1, horror: 0,
        cultist: true, victory: 1, defeatHealsTo: 1, parley: { resources: 5 }, traits: '人形. 邪教徒',
        text: '[行动]花费 5 个资源：谈判。将维多利亚·德弗罗加入胜利区。'
      },
      btbRuth: {
        card: '01141', name: '露丝·特纳', fight: 2, evade: 5, health: 4, damage: 1, horror: 0,
        cultist: true, victory: 1, defeatHealsTo: 1, onEvade: 'victory', traits: '人形. 邪教徒',
        text: '强制 - 露丝·特纳被闪避后：将其加入胜利区。'
      },
      btbAcolyte: {
        card: '01169', name: '侍僧', fight: 3, evade: 2, health: 1, damage: 1, horror: 0,
        cultist: true, doom: 1, defeatHealsTo: 1, traits: '人形. 邪教徒',
        text: '生成 - 任意空地点。强制 - 侍僧入场后：在其上放置 1 个毁灭标记。'
      },
      btbWizard: {
        card: '01170', name: '秘社巫师', fight: 4, evade: 2, health: 3, damage: 1, horror: 0,
        cultist: true, retaliate: true, defeatHealsTo: 1, doomOnSelfAtMythosEnd: true, traits: '人形. 邪教徒',
        text: '生成 - 任意空地点。反击。强制 - 神话阶段结束时：在秘社巫师上放置 1 个毁灭标记。'
      },
      btbNightgaunt: { card: '01172', name: '狩猎夜魇', fight: 3, evade: 1, health: 4, damage: 1, horror: 1, hunter: true, monster: true, doubleEvadePenalty: true, traits: '怪物. 夜魇', text: '猎手。尝试躲避时，混沌标记的负数加倍。' },
      btbDarkYoung: { card: '01179', name: '无情黑山羊幼崽', fight: 4, evade: 2, health: 5, damage: 2, horror: 1, monster: true, preyStat: 'agi', healAtRoundEnd: 2, traits: '怪物. 黑山羊幼崽', text: '猎物 - 敏捷最低。强制 - 一轮结束时：治愈 2 点伤害。' },
      btbGoatSpawn: { card: '01180', name: '山羊子嗣', fight: 3, evade: 2, health: 3, damage: 1, horror: 0, hunter: true, retaliate: true, monster: true, defeatHorror: 1, traits: '怪物. 类人', text: '猎手。反击。强制 - 被击败时：所在地点每名调查员受到 1 点恐惧。' }
    },
    encounters: [
      { key: 'btbShadow3', id: '01135', name: '追猎之影', quantity: 3, peril: true, effect: 'btbHuntingShadow' },
      { key: 'btbFalse2', id: '01136', name: '错误线索', quantity: 2, test: { stat: 'int', difficulty: 4, failPerPoint: { cluesToLocation: 1 } }, surgeIfNoClues: true },
      { key: 'btbChill2', id: '01167', name: '地穴寒意', quantity: 2, effect: 'btbCryptChill' },
      { key: 'btbFog2', id: '01168', name: '遮蔽的浓雾', quantity: 2, effect: 'btbObscuringFog' },
      { key: 'btbNightgaunt', id: '01172', name: '狩猎夜魇', quantity: 2 },
      { key: 'btbWings2', id: '01173', name: '黑暗之翼', quantity: 2, effect: 'btbWingsOfDarkness' },
      { key: 'btbDarkYoung', id: '01179', name: '无情黑山羊幼崽', quantity: 1 },
      { key: 'btbGoatSpawn', id: '01180', name: '山羊子嗣', quantity: 2 },
      { key: 'btbEvils3', id: '01166', name: '远古的邪恶', quantity: 3, doom: 1 },
      { key: 'btbDoor2', id: '01174', name: '锁住的门', quantity: 2, effect: 'btbLockedDoor' },
      { key: 'btbOffer2', id: '01178', name: '力量的献礼', quantity: 2, peril: true, effect: 'btbOfferOfPower' },
      { key: 'btbVoices1', id: '01165', name: '不和谐之声', quantity: 1, effect: 'btbDissonantVoices' }
    ],
    act: [{
      id: '90035', cardId: '90035', name: '捕获阴谋者', label: '第1幕 · 捕获阴谋者',
      clues: 0, resolution: 'R1', resolutionTitle: '案件告破',
      text: '[快速]调查员们组队花费每调查员1个线索：翻开你所在地点的一名面朝下阴谋者，并将其与你交战。\n[快速]花费1个资源：横置一个与你交战的[[邪教徒]]敌人（它保持交战）。只有罗兰·班克斯可以触发此能力。\n目标 - 与尽可能多的阴谋者谈判。如果胜利区中有10名[[邪教徒]]敌人，推进。'
    }],
    agenda: [
      {
        id: '90033a', cardId: '90033a', name: '秘密阴谋', label: '议程1 · 秘密阴谋', doom: 6,
        text: '强制 - 当一个非弱点[[邪教徒]]敌人将要被击败时：改为治愈该敌人的伤害，直到它剩余1点生命。\n强制 - 如果罗兰·班克斯被击败：进入R2。\n[行动]：撤退。你不想错过截稿日期，于是结案。'
      },
      {
        id: '90034', cardId: '90034', name: '截稿日临近', label: '议程2 · 截稿日临近', doom: 8,
        terminal: true, resolution: 'R2', resolutionTitle: '案件搁置',
        text: '强制 - 当一个非弱点[[邪教徒]]敌人将要被击败时：改为治愈该敌人的伤害，直到它剩余1点生命。\n强制 - 如果罗兰·班克斯被击败：进入R2。\n[行动]：撤退。你不想错过截稿日期，于是结案。'
      }
    ],
    resolutions: {
      R1: {
        label: 'R1 · 案件告破', result: 'win',
        text: '证据呈上，案件结案。你能抓到的人都被关进了监狱；即使格雷先生的影响力也无法赦免他们的罪行。',
        flags: { btbCaseClosed: true }
      },
      R2: {
        label: 'R2 · 案件搁置', result: 'lose',
        text: '无论程序还是训练都没能让你准备好面对调查中出现的怪物——无论是人类还是字面意义上的怪物。你被迫结案并潜伏起来。',
        flags: { btbColdCase: true }
      }
    },
    winText: '十名阴谋者全部落网，案件告破。',
    loseText: '你被迫结案并潜伏起来。格雷先生和他的走狗也许永远不会为这些罪行承担后果。',
    chaosBag: ['+1', '0', '0', '-1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto', 'elder_sign'],
    tokenRules: {
      skull: function (state) {
        var n = Math.min(5, Number(state.cultistsFound) || 0);
        return -n;
      },
      cultist: -2,
      tablet: -3,
      elder_thing: -4,
      elder_sign: 1
    },
    winCultists: 10,
    actProgress: function (state) {
      var n = Math.min(10, Number(state.cultistsFound) || 0);
      return { text: '邪教徒 ' + n + ' / 10', value: n, max: 10 };
    },
    winResolution: 'R1',
    winResolutionTitle: '案件告破',
    winResolutionText: '十名阴谋者全部落网。'
  };

  s.fidelity = 'manual';
  s.canResign = true;
  s.hooks = s.hooks || {};

  s.locationAbilities = s.locationAbilities || {};
  s.locationAbilities[P] = {
    label: '快速：移动到一个连接地点',
    cost: 0,
    use: function (st, inv) {
      var l = (s.locations || {})[inv.location];
      st.pendingChoice = {
        id: 'btb-police-move', title: '快速移动', text: '选择一个连接地点。',
        data: { invId: inv.id },
        options: (l.links || []).map(function (id) { return { key: id, label: ((s.locations[id] || {}).name || id) }; })
      };
      return { ok: true };
    }
  };

  s.locationAbilitiesFor = function (state, loc) {
    if (!loc) return [];
    if (loc.id === P) {
      return [
        {
          label: '快速：移动到一个连接地点',
          cost: 0,
          can: function (st, inv) {
            var l = (s.locations || {})[inv.location];
            return (l && l.links && l.links.length) ? null : '这里没有连接地点';
          },
          use: function (st, inv) {
            var l = (s.locations || {})[inv.location];
            st.pendingChoice = {
              id: 'btb-police-move',
              title: '快速移动',
              text: '选择一个连接地点。',
              data: { invId: inv.id },
              options: (l.links || []).map(function (id) {
                return { key: id, label: ((s.locations[id] || {}).name || id) };
              })
            };
            return { ok: true };
          }
        },
        {
          label: '快速：花费等于剩余生命的线索谈判一名非弱点邪教徒',
          cost: 0,
          can: function (st, inv) {
            var l = (s.locations || {})[inv.location];
            var list = (st.enemies || []).filter(function (e) {
              return e.location === inv.location && e.cultist && !e.weakness && e.health > 0 && !e.inVictory;
            });
            if (!list.length) return '本地点没有可谈判的邪教徒';
            var cost = Math.max.apply(null, list.map(function (e) { return e.health; }));
            return Number(inv.clues) >= Math.min.apply(null, list.map(function (e) { return e.health; })) ? null
              : '线索不足（最少需要 ' + Math.min.apply(null, list.map(function (e) { return e.health; })) + '）';
          },
          use: function (st, inv) {
            var list = (st.enemies || []).filter(function (e) {
              return e.location === inv.location && e.cultist && !e.weakness && e.health > 0 && !e.inVictory;
            });
            st.pendingChoice = {
              id: 'btb-police-parley',
              title: '警察局谈判',
              text: '选择一名邪教徒，花费等于其剩余生命的线索。',
              data: { invId: inv.id },
              options: list.map(function (e) {
                return { key: e.id, label: e.name + '（' + e.health + ' 线索）' };
              })
            };
            return { ok: true };
          }
        }
      ];
    }
    var one = (s.locationAbilities || {})[loc.id];
    return one ? [one] : [];
  };

  s.hooks.choiceResolved = function (state, payload) {
    if (!payload) return;
    var inv = (state.players || []).filter(function (p) { return p.id === payload.invId; })[0] ||
      (state.players || [])[0];
    if (!inv) return;
    if (payload.id === 'btb-police-move') {
      var dest = String(payload.choice || '');
      if (!(s.locations || {})[dest]) return;
      inv.location = dest;
      log(state, inv.name + ' 快速移动到 ' + s.locations[dest].name + '。');
      return;
    }
    if (payload.id === 'btb-police-parley') {
      var e = (state.enemies || []).filter(function (x) { return x.id === payload.choice; })[0];
      if (!e || e.health <= 0 || e.inVictory) return;
      var cost = e.health;
      if (Number(inv.clues) < cost) return;
      inv.clues -= cost;
      catchCultist(state, e, '被谈判');
      log(state, inv.name + ' 花费 ' + cost + ' 个线索与 ' + e.name + ' 谈判。');
    }
  };

  s.hooks.enemyAttacked = function (state, payload) {
    var e = payload && payload.enemy;
    var inv = payload && payload.target;
    if (!e || e.key !== 'btbGrey' || !inv || inv.defeated) return;
    log(state, '格雷先生攻击后，' + inv.name + '抽取遭遇牌库顶牌。');
    E.helpers.drawEncounter(state, Math.random, inv);
  };

  s.revealAnotherToken = function (state, token, inv) {
    if (token !== 'cultist' || !inv) return false;
    return (state.enemies || []).some(function (e) {
      return e.cultist && e.health > 0 &&
        (e.engagedWith || []).indexOf(inv.id) >= 0;
    });
  };

  /* ---------------- 开局 ---------------- */

  s.hooks = s.hooks || {};
  s.hooks.setup = function (state, payload) {
    var rng = (payload && payload.rng) || Math.random;
    var downtown = shuffle(DOWNTOWN.slice(), rng)[0];
    var southside = shuffle(SOUTHSIDE.slice(), rng)[0];
    ALL_LOCS.forEach(function (id) {
      var L = state.locations[id];
      if (!L) return;
      L.inPlay = true;
      L.revealed = true;
    });
    [DOWNTOWN, SOUTHSIDE].forEach(function (group) {
      group.forEach(function (id) {
        if (id === downtown || id === southside) return;
        var L = state.locations[id];
        if (!L) return;
        L.inPlay = false;
        L.revealed = false;
        L.links = [];
      });
    });
    Object.keys(state.locations).forEach(function (id) {
      var L = state.locations[id];
      if (!Array.isArray(L.links)) return;
      L.links = L.links.map(function (n) {
        if (n === 'btb_downtown1' || n === 'btb_downtown2') return downtown;
        if (n === 'btb_southside1' || n === 'btb_southside2') return southside;
        return n;
      }).filter(function (n, i, arr) { return arr.indexOf(n) === i && n !== id; });
    });
    state.flags.btbDowntown = downtown;
    state.flags.btbSouthside = southside;
    var inPlay = ALL_LOCS.filter(function (id) { return state.locations[id] && state.locations[id].inPlay !== false; });

    var keys = [
      { key: 'btbWolf', loc: downtown },
      { key: 'btbHerman', loc: 'btb_graveyard' },
      { key: 'btbPeter', loc: 'btb_miskatonic' },
      { key: 'btbVictoria', loc: 'btb_northside' },
      { key: 'btbRuth', loc: 'btb_stmary' }
    ];
    var fill = [btbKey('btbAcolyte'), btbKey('btbAcolyte'), btbKey('btbAcolyte'), btbKey('btbWizard')];
    shuffle(fill, rng);
    var usedLocs = keys.map(function (x) { return x.loc; });
    inPlay.forEach(function (id) {
      if (usedLocs.indexOf(id) >= 0) return;
      var k = fill.shift();
      if (k) keys.push({ key: k.key, name: k.name, loc: id });
    });
    keys.forEach(function (x) {
      if (!x.name) x.name = (s.enemies[x.key] || {}).name || x.key;
    });
    keys.forEach(function (x) {
      var L = state.locations[x.loc];
      if (!L) return;
      L.btbBaseText = L.text || '';
      L.btbConspirator = { key: x.key, name: x.name };
      L.text = (L.text ? L.text + '\n' : '') + '一名阴谋者藏在这里（面朝下）。';
    });
    state.flags.btbCaught = [];
    state.flags.btbNorthsideUsed = false;
    state.cultistsFound = 0;
    state.flags.btbConspiratorCount = inPlay.length + 1;

    living(state).forEach(function (p) {
      p.location = P;
      p.btbUsed = {};
    });
    var roland = living(state).filter(isRoland)[0];
    if (roland) {
      roland.clues = (Number(roland.clues) || 0) + 1;
      log(state, '罗兰·班克斯从供应堆获得 1 个线索。');
    } else {
      log(state, '警告：本剧本要求罗兰·班克斯参战，当前队伍中没有罗兰。');
    }
    var grey = E.helpers.spawnEnemy(state, 'btbGrey', P);
    if (grey && roland) {
      grey.engagedWith = [roland.id];
      grey.engaged = true;
      log(state, '格雷先生生成并与罗兰·班克斯交战（' + grey.health + ' 生命）。');
    }
    log(state, '设置：9 名阴谋者面朝下扣在 9 个地点下，格雷先生与罗兰交战，合计 10 名阴谋者；随机选用' + state.locations[downtown].name + '与' + state.locations[southside].name + '。');
  };

  /* ---------------- 地点能力 ---------------- */

  s.locationAbilitiesFor = function (state, loc, inv) {
    if (!loc || !inv) return [];
    var out = [];
    if (loc.btbConspirator) {
      out.push({
        label: '快速：组队每名调查员花 1 线索，翻开阴谋者',
        cost: 0,
        can: function (st, who, at) {
          var here = living(st).filter(function (p) { return p.location === at.id; });
          if (!here.length) return '本地点没有调查员';
          var short = here.find(function (p) { return (Number(p.clues) || 0) < 1; });
          if (short) return short.name + ' 线索不足，需要每名调查员各 1 线索';
          if (st.pendingChoice) return '先处理当前选择';
          return null;
        },
        use: function (st, who, at) {
          if (!groupSpendClues(st, at.id, 1)) return { ok: false, msg: '每名调查员需要各 1 个线索' };
          var e = spawnConspirator(st, at.id, who);
          return e ? { ok: true, text: '翻开阴谋者并与你交战' } : { ok: false, msg: '没有阴谋者' };
        }
      });
    }

    if (loc.id === P) {
      out.push({
        label: '快速：移动到一个连接地点',
        cost: 0,
        can: function (st, who, at) {
          if (st.pendingChoice) return '先处理当前选择';
          return null;
        },
        use: function (st, who, at) {
          var dests = (at.links || []).filter(function (id) { return st.locations[id] && st.locations[id].inPlay !== false; });
          if (!dests.length) return { ok: false, msg: '没有连接地点' };
          st.pendingChoice = {
            id: 'btbPoliceMove', inv: who.id, invName: who.name, title: '阿卡姆警察局：选择目的地',
            text: '快速移动到连接地点。', data: {}, options: dests.map(function (id) {
              return { key: id, label: st.locations[id].name };
            })
          };
          return { ok: true, text: '选择移动目的地' };
        }
      });

      out.push({
        label: '快速：花线索谈判本地点阴谋者',
        cost: 0,
        can: function (st, who, at) {
          var list = cultistsAt(st, at.id);
          if (!list.length) return '本地点没有可谈判的邪教徒';
          var min = Math.min.apply(null, list.map(function (e) { return Number(e.health) || 0; }));
          if ((Number(who.clues) || 0) < min) return '线索不足（需要等于其剩余生命）';
          if (st.pendingChoice) return '先处理当前选择';
          return null;
        },
        use: function (st, who, at) {
          var list = cultistsAt(st, at.id);
          if (!list.length) return { ok: false, msg: '本地点没有可谈判的邪教徒' };
          if (list.length === 1) {
            return policeParley(st, who, list[0]);
          }
          st.pendingChoice = {
            id: 'btbPoliceParley', inv: who.id, invName: who.name, title: '警察局：选择谈判对象',
            text: '花费等于其剩余生命的线索，谈判并加入胜利区。', data: { resumeMythos: false },
            options: list.map(function (e) {
              return { key: e.id, label: e.name + '（剩余 ' + e.health + ' 生命，花费 ' + e.health + ' 线索）' };
            })
          };
          return { ok: true, text: '选择谈判对象' };
        }
      });

      if (isRoland(inv)) {
        var engaged = cultistsAt(state, loc.id).filter(function (e) {
          return (e.engagedWith || []).indexOf(inv.id) >= 0;
        });
        out.push({
          label: '快速：花 1 资源，横置与你交战的邪教徒',
          cost: 0,
          can: function (st, who, at) {
            if (!isRoland(who)) return '只有罗兰·班克斯能使用';
            if ((Number(who.resources) || 0) < 1) return '资源不足';
            var list = cultistsAt(st, at.id).filter(function (e) { return (e.engagedWith || []).indexOf(who.id) >= 0; });
            if (!list.length) return '没有与你交战的邪教徒';
            return null;
          },
          use: function (st, who, at) {
            var list = cultistsAt(st, at.id).filter(function (e) { return (e.engagedWith || []).indexOf(who.id) >= 0; });
            if (!list.length) return { ok: false, msg: '没有与你交战的邪教徒' };
            if (list.length === 1) return exhaustCultist(st, who, list[0]);
            st.pendingChoice = {
              id: 'btbExhaust', inv: who.id, invName: who.name, title: '罗兰：选择横置的邪教徒',
              text: '花费 1 个资源，横置一个与你交战的邪教徒（保持交战）。', data: {},
              options: list.map(function (e) { return { key: e.id, label: e.name }; })
            };
            return { ok: true, text: '选择横置对象' };
          }
        });
      }
    }

    if (loc.id !== P && isRoland(inv)) {
      out.push({
        label: '快速：花 1 资源，横置与你交战的邪教徒',
        cost: 0,
        can: function (st, who, at) {
          if (!isRoland(who)) return '只有罗兰·班克斯能使用';
          if ((Number(who.resources) || 0) < 1) return '资源不足';
          var list = cultistsAt(st, at.id).filter(function (e) { return (e.engagedWith || []).indexOf(who.id) >= 0; });
          if (!list.length) return '没有与你交战的邪教徒';
          return null;
        },
        use: function (st, who, at) {
          var list = cultistsAt(st, at.id).filter(function (e) { return (e.engagedWith || []).indexOf(who.id) >= 0; });
          if (!list.length) return { ok: false, msg: '没有与你交战的邪教徒' };
          if (list.length === 1) return exhaustCultist(st, who, list[0]);
          st.pendingChoice = {
            id: 'btbExhaust', inv: who.id, invName: who.name, title: '罗兰：选择横置的邪教徒',
            text: '花费 1 个资源，横置一个与你交战的邪教徒（保持交战）。', data: {},
            options: list.map(function (e) { return { key: e.id, label: e.name }; })
          };
          return { ok: true, text: '选择横置对象' };
        }
      });
    }

    if (loc.id === 'btb_northside') {
      out.push({
        label: '行动：花 5 资源，从供应堆获得 2 线索（团队每场一次）',
        cost: 1,
        can: function (st, who, at) {
          if (st.flags.btbNorthsideUsed) return '本场游戏已经用过';
          if ((Number(who.resources) || 0) < 5) return '资源不足 5';
          return null;
        },
        use: function (st, who) {
          who.resources -= 5;
          E.helpers.gainClues(st, who, 2);
          st.flags.btbNorthsideUsed = true;
          log(st, '北区：花费 5 资源，从供应堆获得 2 个线索。');
          return { ok: true, text: '获得 2 个线索' };
        }
      });
    }

    if (loc.id === 'btb_stmary') {
      out.push({
        label: '行动：治愈 3 点伤害（每场一次）',
        cost: 1,
        can: function (st, who) {
          if (usedOnce(who, 'stmary')) return '本场游戏已经用过';
          if ((Number(who.damage) || 0) <= 0) return '没有伤害需要治愈';
          return null;
        },
        use: function (st, who) {
          var healed = Math.min(3, Number(who.damage) || 0);
          who.damage -= healed;
          markUsed(who, 'stmary');
          log(st, '圣玛丽医院：治愈 ' + healed + ' 点伤害。');
          return { ok: true, text: '治愈 ' + healed + ' 点伤害' };
        }
      });
    }

    if (loc.id === 'btb_miskatonic') {
      out.push({
        label: '行动：查看牌库顶 6 张，找 1 张书籍/法术',
        cost: 1,
        can: function (st, who) {
          if (st.pendingChoice) return '先处理当前选择';
          return (who.deck || []).length ? null : '牌库为空';
        },
        use: function (st, who) {
          var top = (who.deck || []).slice(0, 6);
          var ids = top.filter(function (id) {
            var c = cardDef(id);
            return /书籍|法术/.test(String(c.traits || ''));
          });
          if (!ids.length) {
            shuffle(who.deck);
            log(st, '米斯卡塔尼克大学：牌库顶 6 张没有书籍或法术，混洗牌库。');
            return { ok: true, text: '没有可加入手牌的卡' };
          }
          openSearchChoice(st, who, ids, 'miskatonic', '米斯卡塔尼克大学：选择 1 张书籍/法术');
          return { ok: true, text: '选择要加入手牌的卡' };
        }
      });
    }

    if (loc.id === 'btb_downtown1') {
      out.push({
        label: '行动：获得 3 资源（每场一次）',
        cost: 1,
        can: function (st, who) {
          return usedOnce(who, 'downtown1') ? '本场游戏已经用过' : null;
        },
        use: function (st, who) {
          who.resources += 3;
          markUsed(who, 'downtown1');
          log(st, '商业区：获得 3 资源。');
          return { ok: true, text: '获得 3 资源' };
        }
      });
    }

    if (loc.id === 'btb_downtown2') {
      out.push({
        label: '行动：治愈 3 点恐惧（每场一次）',
        cost: 1,
        can: function (st, who) {
          if (usedOnce(who, 'downtown2')) return '本场游戏已经用过';
          if ((Number(who.horror) || 0) <= 0) return '没有恐惧需要治愈';
          return null;
        },
        use: function (st, who) {
          var healed = Math.min(3, Number(who.horror) || 0);
          who.horror -= healed;
          markUsed(who, 'downtown2');
          log(st, '商业区：治愈 ' + healed + ' 点恐惧。');
          return { ok: true, text: '治愈 ' + healed + ' 点恐惧' };
        }
      });
    }

    if (loc.id === 'btb_southside1') {
      out.push({
        label: '行动：抽 3 张牌（每场一次）',
        cost: 1,
        can: function (st, who) {
          return usedOnce(who, 'southside1') ? '本场游戏已经用过' : null;
        },
        use: function (st, who) {
          markUsed(who, 'southside1');
          E.helpers.drawCards(st, who, 3);
          log(st, '南区：抽 3 张牌。');
          return { ok: true, text: '抽 3 张牌' };
        }
      });
    }

    if (loc.id === 'btb_southside2') {
      out.push({
        label: '行动：从牌库找 1 张盟友（每场一次）',
        cost: 1,
        can: function (st, who) {
          if (usedOnce(who, 'southside2')) return '本场游戏已经用过';
          if (st.pendingChoice) return '先处理当前选择';
          return null;
        },
        use: function (st, who) {
          var allies = (who.deck || []).filter(function (id) {
            var c = cardDef(id);
            return c.type === 'asset' && String(c.traits || '').indexOf('盟友') >= 0;
          });
          markUsed(who, 'southside2');
          if (!allies.length) {
            shuffle(who.deck);
            log(st, '南区：牌库中没有盟友支援，混洗牌库。');
            return { ok: true, text: '牌库中没有盟友' };
          }
          openSearchChoice(st, who, allies, 'ally', '南区：选择 1 张盟友支援');
          return { ok: true, text: '选择要加入手牌的盟友' };
        }
      });
    }

    if (loc.btbLocked) {
      out.push({
        label: '行动：破门（武力4）或撬锁（敏捷4）',
        cost: 1,
        can: function (st, who, at) {
          if (!at.btbLocked) return '门已经被打开';
          if (st.pendingChoice) return '先处理当前选择';
          return null;
        },
        use: function (st, who, at) {
          st.pendingChoice = {
            id: 'btbPickLock', inv: who.id, invName: who.name, title: '锁住的门：选择检定',
            text: '', data: { loc: at.id },
            options: [
              { key: 'combat', label: '破门：武力4' },
              { key: 'agility', label: '撬锁：敏捷4' }
            ]
          };
          return { ok: true, text: '选择破门或撬锁' };
        }
      });
    }
    return out;
  };

  function policeParley(state, inv, e) {
    var cost = Number(e.health) || 0;
    if ((Number(inv.clues) || 0) < cost) return { ok: false, msg: '线索不足以谈判（需要 ' + cost + '）' };
    inv.clues -= cost;
    catchCultist(state, e, '在警察局被谈判');
    return { ok: true, text: '花费 ' + cost + ' 线索，将' + e.name + '加入胜利区' };
  }

  function exhaustCultist(state, inv, e) {
    if ((Number(inv.resources) || 0) < 1) return { ok: false, msg: '资源不足' };
    inv.resources -= 1;
    e.exhausted = true;
    e.engaged = true;
    e.engagedWith = e.engagedWith || [];
    if (e.engagedWith.indexOf(inv.id) < 0) e.engagedWith.push(inv.id);
    log(state, '罗兰花费 1 资源，横置' + e.name + '（保持交战）。');
    return { ok: true, text: '横置' + e.name };
  }

  /* ---------------- 其它钩子 ---------------- */

  s.hooks.investigatorDefeated = function (state, payload) {
    var inv = payload && payload.inv;
    if (!isRoland(inv) || state.phase === 'ended') return;
    state.pendingResolution = {
      id: 'btb-roland-down', title: 'R2 · 案件搁置',
      text: '罗兰·班克斯被击败，案件被迫搁置。', choices: ['R2']
    };
    log(state, '罗兰·班克斯被击败：进入 R2。');
  };

  s.hooks.enterLocation = function (state, payload) {
    if (!payload || payload.to !== 'btb_graveyard' || !payload.inv || state.phase === 'ended') return;
    var inv = payload.inv;
    E.helpers.runTestThen(state, 'will', 3, Math.random, { inv: inv }, function (success) {
      if (success) {
        log(state, '墓地：意志检定成功。');
        return { ok: true, state: state };
      }
      state.pendingChoice = {
        id: 'btbGraveyard', inv: inv.id, invName: inv.name, title: '墓地',
        text: '强制：选择受到 2 点恐惧，或退回河岸城。', data: { resumeMythos: false },
        options: [
          { key: 'horror', label: '受到 2 点恐惧' },
          { key: 'move', label: '退回河岸城' }
        ]
      };
      return { ok: true, state: state };
    });
  };

  s.hooks.investigate = function (state, payload) {
    var loc = payload && payload.location;
    if (!loc || !loc.btbFog || !payload.success) return;
    loc.btbFog = false;
    loc.shroud = Math.max(0, (Number(loc.shroud) || 0) - 2);
    log(state, '遮蔽的浓雾：' + loc.name + '被成功调查，弃掉浓雾。');
  };

  s.hooks.testResolved = function (state, payload) {
    if (!payload) return;
    var inv = payload.inv;
    if (payload.token === 'tablet') {
      (state.enemies || []).forEach(function (e) {
        if (e.cultist && e.health > 0 && (e.engagedWith || []).length) {
          e.exhausted = false;
          log(state, '石板：' + e.name + '重整。');
        }
      });
    }
    if (payload.token === 'elder_thing' && !payload.success && isRoland(inv)) {
      E.helpers.takeDamage(state, inv, 1);
      log(state, '旧日：罗兰受到 1 点伤害。');
    }
  };

  s.hooks.roundEnd = function (state) {
    living(state).forEach(function (inv) {
      if (inv.noPlay) inv.noPlay = false;
      if (inv.threats) {
        var had = inv.threats.some(function (t) { return t.btbDissonant; });
        inv.threats = inv.threats.filter(function (t) { return !t.btbDissonant; });
        if (had) log(state, '不和谐之声在回合结束时被弃掉。');
      }
    });
  };

  s.hooks.choiceResolved = function (state, payload) {
    if (!payload) return;
    var inv = state.players.find(function (p) { return p.id === payload.inv || p.id === payload.invId; }) ||
      state.players.find(function (p) { return p.name === payload.invName; });
    if (!inv) return;
    if (payload.id === 'btbShadow') {
      if (payload.choice === 'clue' && (Number(inv.clues) || 0) > 0) {
        inv.clues -= 1;
        log(state, '追猎之影：花费 1 个线索。');
      } else {
        E.helpers.takeDamage(state, inv, 2);
        log(state, '追猎之影：受到 2 点伤害。');
      }
    }
    if (payload.id === 'btbCrypt') {
      if (payload.choice === 'damage') {
        E.helpers.takeDamage(state, inv, 2);
        log(state, '地穴寒意：受到 2 点伤害。');
      } else {
        var idx = Number(String(payload.choice).split(':')[1]);
        var asset = (inv.assets || [])[idx];
        if (asset) {
          inv.assets.splice(idx, 1);
          inv.discard.push(asset);
          log(state, '地穴寒意：弃掉' + ((E.CARDS[asset] || {}).name || asset) + '。');
        }
      }
    }
    if (payload.id === 'btbOffer') {
      if (payload.choice === 'draw') {
        E.helpers.drawCards(state, inv, 2);
        E.helpers.addDoom(state, 2);
        log(state, '力量的献礼：抽 2 张牌，议程 +2 毁灭。');
      } else {
        E.helpers.takeHorror(state, inv, 2);
        log(state, '力量的献礼：受到 2 点恐惧。');
      }
    }
    if (payload.id === 'btbSearch') {
      var chosen = payload.data && payload.data.cards ? payload.data.cards[Number(payload.choice)] : null;
      if (chosen != null) {
        var deckIndex = (inv.deck || []).indexOf(chosen);
        if (deckIndex >= 0) {
          inv.deck.splice(deckIndex, 1);
          inv.hand.push(chosen);
          shuffle(inv.deck);
          log(state, (payload.data.kind === 'ally' ? '南区' : '米斯卡塔尼克大学') +
            '：将' + ((E.CARDS[chosen] || {}).name || chosen) + '加入手牌，混洗牌库。');
        }
      }
    }
    if (payload.id === 'btbGraveyard') {
      if (payload.choice === 'move') {
        E.helpers.moveInvestigator(state, inv, 'btb_rivertown');
        log(state, '墓地：退回河岸城。');
      } else {
        E.helpers.takeHorror(state, inv, 2);
        log(state, '墓地：受到 2 点恐惧。');
      }
    }
    if (payload.id === 'btbPoliceMove') {
      if (state.locations[payload.choice]) {
        E.helpers.moveInvestigator(state, inv, payload.choice);
        log(state, '警察局快速移动：' + inv.name + '移动到' + state.locations[payload.choice].name + '。');
      }
    }
    if (payload.id === 'btbExhaust') {
      var ex = (state.enemies || []).find(function (e) { return e.id === payload.choice && e.health > 0; });
      if (ex) exhaustCultist(state, inv, ex);
    }
    if (payload.id === 'btbPoliceParley') {
      var pe = (state.enemies || []).find(function (e) { return e.id === payload.choice && e.health > 0; });
      if (pe) policeParley(state, inv, pe);
    }
    if (payload.id === 'btbPickLock') {
      var locked = state.locations[(payload.data && payload.data.loc) || ''];
      if (locked) {
        E.helpers.runTestThen(state, payload.choice === 'combat' ? 'combat' : 'agi', 4, Math.random, { inv: inv }, function (success) {
          if (success) {
            locked.btbLocked = false;
            locked.noInvestigate = false;
            log(state, '锁住的门被打开：' + locked.name + '可以调查了。');
          } else {
            log(state, '破门/撬锁失败，' + locked.name + '仍然不能调查。');
          }
          return { ok: true, state: state };
        });
      }
    }
  };

  s.hooks.end = function (state) {
    var list = (state.enemies || []).filter(function (e) { return e.inVictory; });
    var xp = list.reduce(function (n, e) { return n + (Number(e.victory) || 0); }, 0);
    state.xpAward = xp;
    state.xpAwardNote = 'R1：罗兰的经验等于胜利区中每名敌人的胜利点之和；其他调查员按胜利区地点计算。';
    var n = state.cultistsFound || 0;
    state.flags.btbHandBonus = n >= 8 ? 3 : n >= 6 ? 2 : n >= 4 ? 1 : 0;
    if (n >= 10) state.flags.btbRemoveToken = true;
    log(state, '结案：胜利区中有 ' + n + ' 名阴谋者，罗兰额外起手 +' + state.flags.btbHandBonus + ' 张。');
  };

  if (E.registerContent) {
    E.registerContent({ enemies: s.enemies, scenarios: { oa_90032: s } });
  }
})();
