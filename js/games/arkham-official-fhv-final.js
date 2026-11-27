/* 荒野盛宴（The Feast of Hemlock Vale）终章：10651 山谷的命运 / Fate of the Vale。
   按官方战役指南第 394–409 页与 Fate of the Vale 卡面手工实现；
   先落地镜巢轮转、四名宇宙密使的“阵列”、破碎自我替换与第一幕找回真正自我。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS || !E.ENEMIES) return;
  var H = E.helpers || {};
  var SC = E.SCENARIOS;
  var sc = SC.oa_10651;
  if (!sc) return;

  var P = 'oa_10651_';
  function L(x) { return P + x; }
  function clone(x) { return JSON.parse(JSON.stringify(x || {})); }
  function players(st) { return (st.players || []).filter(function (p) { return !p.defeated; }); }
  function log(st, t) { if (H.log) H.log(st, t); }
  function loc(st, id) { return st.locations[id] || null; }
  function countP(st) { return Math.max(1, players(st).length); }

  var NEST_POS = [L('10666'), L('10667'), L('10668'), L('10669')];
  var NEST_CARDS = ['10666', '10667', '10668', '10669'];
  var ABYSS = L('10670');

  var NEST_TEXT = {
    '10666': '镜巢与其顺时针和逆时针的地点连接。 强制 - 在你位于本地点结束你的回合时，如果你本轮没有成功攻击：你必须将你的1个线索放在本地点，或随机弃掉你1张手牌。',
    '10667': '镜巢与其顺时针和逆时针的地点连接。 强制 - 在你位于本地点结束你的回合时，如果你本轮没有成功躲避：你必须将你的1个线索放在本地点，或随机弃掉你1张手牌。',
    '10668': '镜巢与其顺时针和逆时针的地点连接。 强制 - 在你位于本地点结束你的回合时，如果你本轮没有成功调查：你必须将你的1个线索放在本地点，或随机弃掉你1张手牌。',
    '10669': '镜巢与其顺时针和逆时针的地点连接。 强制 - 在你位于本地点结束你的回合时：随机弃掉你1张手牌。 行动共同花费7[per_investigator]个线索：查找深渊，找出一张卡牌，将其抽取。(团队每个场景仅限一次。)'
  };

  var EMISSARIES = {
    '10662a': ['宇宙密使', 4, 4, 1, 2, '化身. 色彩. 精英', { massive: 1, noAoO: 1 }],
    '10663a': ['宇宙密使', 2, 4, 1, 1, '化身. 色彩. 精英', { massive: 1, retaliate: 1, noAoO: 1 }],
    '10664a': ['宇宙密使', 4, 2, 2, 0, '化身. 色彩. 精英', { massive: 1, alert: 1, noAoO: 1 }],
    '10665a': ['宇宙密使', 3, 3, 1, 1, '化身. 色彩. 精英', { massive: 1, noAoO: 1 }]
  };
  Object.keys(EMISSARIES).forEach(function (code) {
    var d = EMISSARIES[code], kw = d[6];
    E.ENEMIES[P + 'e_' + code] = {
      name: d[0], fight: d[1], evade: d[2], health: 1, maxHealth: 1,
      damage: d[3], horror: d[4], traits: d[5], text: '庞大。不能进行趁乱攻击。成功攻击或躲避时改为本敌人本轮不攻击。',
      massive: 1, noAoO: 1, noHealth: true, formationSide: 'colour'
    };
    Object.keys(kw).forEach(function (k) { E.ENEMIES[P + 'e_' + code][k] = kw[k]; });
  });

  var RESIDENT_INFO = {
    '10693': { name: '蕾切尔嬷嬷', fight: 4, evade: 2, health: 2, damage: 1, horror: 2, test: 'will', diff: 4, aloof: 1, retaliate: 1, perInvestigatorHealth: 2 },
    '10694': { name: '莉亚·阿特伍德', fight: 4, evade: 2, health: 4, damage: 1, horror: 0, test: 'combat', diff: 5, retaliate: 1 },
    '10695': { name: '西蒙·阿特伍德', fight: 1, evade: 4, health: 2, damage: 1, horror: 0, test: 'agility', diff: 5, hunter: 1, elusive: 1 },
    '10696': { name: '威廉·海姆洛克', fight: 1, evade: 2, health: 3, damage: 0, horror: 1, test: 'intellect', diff: 5, elusive: 1 },
    '10697': { name: '里弗·霍桑', fight: 1, evade: 4, health: 3, damage: 0, horror: 1, test: 'will', diff: 5, aloof: 1, hunter: 1 },
    '10698': { name: '基甸·米兹拉', fight: 2, evade: 1, health: 3, damage: 1, horror: 0, test: null, diff: 0, parleyActions: 3, retaliate: 1 },
    '10699': { name: '朱迪思·帕克', fight: 5, evade: 2, health: 3, damage: 1, horror: 0, test: 'resources', diff: 5, hunter: 1, retaliate: 1 },
    '10700': { name: '西奥·彼得斯', fight: 3, evade: 3, health: 3, damage: 1, horror: 0, test: 'discard3', diff: 3, elusive: 1, alert: 1 },
    '10692': { name: '狂乱狂欢者', fight: 2, evade: 2, health: 2, damage: 0, horror: 0, test: 'agility', diff: 4, reveler: 1 }
  };
  Object.keys(RESIDENT_INFO).forEach(function (code) {
    var d = RESIDENT_INFO[code];
    E.ENEMIES[P + 'r_' + code] = {
      name: d.name, fight: d.fight, evade: d.evade, health: d.health, maxHealth: d.health,
      damage: d.damage, horror: d.horror, traits: '类人. 居民. 精英', text: '居民敌人。被击败或谈判后放到一边。',
      residentEnemy: 1, residentCode: code, victory: 0
    };
    ['retaliate', 'hunter', 'elusive', 'aloof', 'alert'].forEach(function (k) {
      if (d[k]) E.ENEMIES[P + 'r_' + code][k] = 1;
    });
  });
  function residentInfo(e) {
    if (!e) return null;
    var code = e.residentCode || String(e.key || '').split('_').pop();
    return RESIDENT_INFO[code] || null;
  }
  function spawnResident(st, r, locId) {
    var e = H.spawnEnemy(st, P + 'r_' + r.code, locId);
    if (e) {
      e.residentEnemy = 1; e.residentCode = r.code; e.code = r.code;
      var info = RESIDENT_INFO[r.code];
      if (info && info.perInvestigatorHealth) {
        var extra = info.perInvestigatorHealth * Math.max(1, (st.players || []).length);
        e.health += extra; e.maxHealth += extra;
      }
    }
    return e;
  }
  function removeResidentEnemy(st, e) {
    st.enemies = (st.enemies || []).filter(function (x) { return x !== e; });
  }

  function processStart(st) {
    var q = st.flags.fvStartQueue || [];
    if (!q.length) { st.pendingChoice = null; return; }
    var inv = (st.players || []).find(function (p) { return String(p.id) === String(q[0]); }) || st.inv;
    var taken = (st.players || []).filter(function (p) { return p.location && NEST_POS.indexOf(p.location) >= 0; }).map(function (p) { return p.location; });
    st.pendingChoice = {
      id: 'fvStart', inv: inv.id, invName: inv.name, title: '选择你的镜巢',
      text: '每名调查员必须以不同镜巢作为起始地点；镜巢背面朝上。',
      data: { invId: inv.id },
      options: NEST_POS.filter(function (id) { return taken.indexOf(id) < 0; }).map(function (id) { return { key: id, label: '镜巢 ' + (NEST_POS.indexOf(id) + 1) }; })
    };
  }

  function allRecovered(st) {
    return players(st).every(function (p) { return !!p.trueSelf; });
  }

  function recoverTrueSelf(st, inv, success) {
    if (!inv || inv.trueSelf) return false;
    if (!success) {
      log(st, inv.name + '在深渊里只看见破碎的倒影，没能找回真正的自我。');
      return false;
    }
    inv.trueSelf = true;
    log(st, inv.name + '从深渊底抽回了“真正的”调查员卡牌。');
    if (allRecovered(st) && st.act && st.act.stage === 1) {
      log(st, '每位调查员都找回了真正的自我，第一幕完成。');
      if (H.advanceAct) H.advanceAct(st);
    }
    return true;
  }

  sc.fidelity = 'manual';
  sc.winOnFinalAct = false;
  sc.how = '按官方战役指南第394–409页与卡面手工化：四张镜巢洗混、每名调查员以不同镜巢开局、四名宇宙密使颜色面阵列、破碎自我替换、深渊牌库、第一幕找回真正自我，以及第二幕/第三幕与四种幕间分支。';
  sc.start = NEST_POS[0];

  sc.setup = function (st) {
    st.flags = st.flags || {};
    st.flags.lnBarriers = undefined;
    st.flags.fvStartQueue = [];
    st.flags.fvAbyss = [];
    st.flags.fvAbyssStory = true;
    st.flags.fvTrue = [];
    st.flags.fvCaves = ['10716', '10717', '10718', '10719', '10720'];
    st.flags.fvFormation = true;
    st.flags.fvInterlude = null;
    st.locations = {};
    sc.locations = {};

    // 四张镜巢洗混后按环位放置，背面朝上。
    var cards = NEST_CARDS.slice().sort(function () { return Math.random() - 0.5; });
    NEST_POS.forEach(function (pos, i) {
      var cardCode = cards[i];
      var nestPos = { '10666': { x: 50, y: 18 }, '10667': { x: 82, y: 50 }, '10668': { x: 50, y: 82 }, '10669': { x: 18, y: 50 } };
      var npos = nestPos[String(pos).slice(-5)] || { x: 50, y: 50 };
      st.locations[pos] = {
        id: pos, cardId: cardCode, name: '镜巢', clues: 2, shroud: 3, x: npos.x, y: npos.y,
        revealed: false, inPlay: true, links: [], traits: '破碎. 巢穴',
        text: NEST_TEXT[cardCode], cluesPerInvestigator: false
      };
    });
    // 环状连接：每张镜巢连接顺时针与逆时针。
    for (var i = 0; i < NEST_POS.length; i++) {
      var a = NEST_POS[i], b = NEST_POS[(i + 1) % NEST_POS.length];
      st.locations[a].links.push(b);
      st.locations[b].links.push(a);
    }
    st.locations[ABYSS] = {
      id: ABYSS, cardId: '10670', name: '深渊', clues: 2, shroud: 5, revealed: false, inPlay: false, x: 50, y: 50,
      links: NEST_POS.slice(), traits: '异次元. 破碎', text: '强制 - 在你进入深渊时，如果深渊中有卡牌：你阵亡。 敌军阶段期间，每个在深渊的破碎敌人失去冷漠。 深渊必须一直盖在深渊牌库顶。'
    };
    NEST_POS.forEach(function (id) { st.locations[id].links.push(ABYSS); });

    // 破碎自我替换：牌库不变、不能使用原调查员能力，最大手牌 -3。
    st.players.forEach(function (p) {
      p.shatteredSelf = true;
      p.trueSelf = false;
      p.abilityDisabled = true;
      p.handLimit = Math.max(0, (Number(p.handLimit) || 8) - 3);
      p.location = null;
      st.flags.fvTrue.push({ inv: p.id, cardId: p.cardId || p.id, recovered: false });
    });
    st.inv.location = null;

    // 四名宇宙密使以颜色面进入阵列，分别位于四张镜巢。
    NEST_POS.forEach(function (pos, i) {
      var code = ['10662a', '10663a', '10664a', '10665a'][i];
      if (!H.spawnEnemy) return;
      var e = H.spawnEnemy(st, P + 'e_' + code, pos, null);
      if (e) { e.formation = true; e.formationSide = 'colour'; e.noHealth = true; e.formationAnchor = pos; }
    });

    // 深渊牌库：遭遇牌 + 每位调查员牌库顶 5 张 + 每位调查员的“真正”卡牌，洗混后分两半。
    var abyssCards = (st.encounter && st.encounter.deck ? st.encounter.deck.slice() : []).map(function (c) { return { kind: 'encounter', card: c }; });
    st.players.forEach(function (p) {
      (p.deck || []).slice(0, 5).forEach(function (c) { abyssCards.push({ kind: 'player', inv: p.id, card: c }); });
    });
    abyssCards.sort(function () { return Math.random() - 0.5; });
    var half = Math.floor(abyssCards.length / 2);
    var lower = abyssCards.slice(0, half), upper = abyssCards.slice(half);
    st.players.forEach(function (p) {
      upper.push({ kind: 'investigator', inv: p.id, cardId: st.flags.fvTrue.find(function (x) { return String(x.inv) === String(p.id); }).cardId });
    });
    upper.sort(function () { return Math.random() - 0.5; });
    st.flags.fvAbyss = upper.concat(lower.reverse());
    st.flags.fvAbyssStory = true;

    // Night Three 时间标记
    st.flags.fvNight = 3;
    log(st, '第三夜。你们在镜巢中醒来，手里只剩陌生的裂痕；四名宇宙密使在阵列中注视着你们。');
    st.flags.fvStartQueue = st.players.map(function (p) { return p.id; });
    st.inv.location = NEST_POS[0];
    processStart(st);
  };

  function valeLoc(st, l) { return st.flags.fvInterlude === 'III' && l && l.id && l.id.indexOf(P + '107') === 0; }
  function fireCount(st, locId) { return (st.flags.fvFire || []).filter(function (f) { return f.loc === locId; }).length; }
  function addFire(st, locId) {
    st.flags.fvFire = st.flags.fvFire || [];
    if (fireCount(st, locId) >= 2) return null;
    var f = { id: 'fvFire' + (st.flags.fvFire.length + 1), loc: locId, cardId: '10743' };
    st.flags.fvFire.push(f);
    log(st, '火焰在' + ((st.locations[locId] || {}).name || locId) + '燃起。');
    return f;
  }

  sc.locationAbilitiesFor = function (st, l, inv) {
    var list = []; if (!l) return list;
    if (l.traits && l.traits.indexOf('巢穴') >= 0 && !inv.trueSelf) {
      list.push({
        label: '行动：检定意志(4)，从深渊找回真正的自我', cost: 1,
        use: function (s, iv) {
          return H.runTestThen(s, 'will', 4, Math.random, { inv: iv }, function (ok) {
            if (!ok) { log(s, '深渊只还给你一片碎裂的倒影。'); return { text: '深渊只还给你一片碎裂的倒影' }; }
            var got = drawFromAbyss(s, iv);
            return { text: got && got.kind === 'investigator' ? '你从深渊底抽回了真正的自我' : '深渊吐出了一张卡牌' };
          });
        }
      });
    }
    if (st.flags.fvInterlude === 'III' && valeLoc(st, l)) {
      list.push({
        label: '行动：花费 X/人线索，在本地放置 X 燃料', cost: 1,
        can: function (s) {
          var ps = players(s).filter(function (p) { return p.location === l.id; });
          var total = ps.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
          return total >= countP(s) ? '' : '线索不足';
        },
        use: function (s) {
          var ps = players(s).filter(function (p) { return p.location === l.id; });
          var total = ps.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
          var max = Math.min(5, Math.floor(total / countP(s)));
          if (max < 1) return { ok: false, msg: '线索不足' };
          s.pendingChoice = {
            id: 'fvKindle', inv: inv.id, invName: inv.name, title: '放置燃料',
            text: '选择 X（每名调查员花费 X 线索，本地放置 X 燃料）。',
            data: { loc: l.id },
            options: Array.from({ length: max }, function (_, i) { return { key: String(i + 1), label: 'X = ' + (i + 1) }; })
          };
          return { text: '选择要放置的燃料数量' };
        }
      });
      list.push({
        label: '行动：燃料达到隐蔽值后点燃，抽取1张 Fire!', cost: 1,
        can: function (s) { return (Number(l.kindling) || 0) >= (Number(l.shroud) || 0) ? '' : '燃料不足'; },
        use: function (s) {
          if ((Number(l.kindling) || 0) < (Number(l.shroud) || 0)) return { ok: false, msg: '燃料不足' };
          l.kindling = 0;
          var f = addFire(s, l.id);
          return { text: f ? '火焰燃起' : '本地已有太多火焰' };
        }
      });
    }
    if (valeLoc(st, l) && fireCount(st, l.id)) {
      list.push({
        label: '行动：检定敏捷(4)，弃掉本地一张 Fire!', cost: 1,
        use: function (s, iv) {
          return H.runTestThen(s, 'agi', 4, Math.random, { inv: iv }, function (ok) {
            if (!ok) return { text: '你没能扑灭火焰' };
            var idx = (s.flags.fvFire || []).findIndex(function (f) { return f.loc === l.id; });
            if (idx >= 0) s.flags.fvFire.splice(idx, 1);
            return { text: '你扑灭了一处火焰' };
          });
        }
      });
    }
    var ivMode = st.flags.fvInterlude;
    if (ivMode === 'II' || ivMode === 'III' || ivMode === 'IV') {
      var code = l.cardId;
      var mark = function (s, key, label) {
        s.flags.fvIVFlags = s.flags.fvIVFlags || {};
        s.flags.fvIVFlags[key] = true;
        log(s, label || '记录了一项证据。');
      };
      if (code === '10705') {
        list.push({
          label: '行动：检定意志(3)→敏捷(2)→战力(1)，寻找汽油', cost: 1,
          use: function (s, iv) {
            return H.runTestThen(s, 'will', 3, Math.random, { inv: iv }, function (a) {
              if (!a) return { text: '你没有找到汽油' };
              return H.runTestThen(s, 'agi', 2, Math.random, { inv: iv }, function (b) {
                if (!b) return { text: '汽油桶卡住了' };
                return H.runTestThen(s, 'combat', 1, Math.random, { inv: iv }, function (c) {
                  if (!c) return { text: '你没能撬开油桶' };
                  mark(s, 'gas', '汽油已被找到。');
                  for (var i = 0; i < 3; i++) H.draw(s, iv);
                  return { text: '你找到了汽油，抽取3张牌' };
                });
              });
            });
          }
        });
      } else if (code === '10708') {
        list.push({
          label: '行动：检定敏捷(8)，寻找样本', cost: 1,
          use: function (s, iv) {
            return H.runTestThen(s, 'agi', 8, Math.random, { inv: iv }, function (ok) {
              if (!ok) return { text: '样本在血雾中腐坏了' };
              iv.damage = Math.max(0, (iv.damage || 0) - 2);
              mark(s, 'samples', '样本已被找到。');
              return { text: '你找到了样本，治愈2点伤害' };
            });
          }
        });
      } else if (code === '10709') {
        list.push({
          label: '行动：检定意志(8)，找回勘察笔记', cost: 1,
          use: function (s, iv) {
            return H.runTestThen(s, 'will', 8, Math.random, { inv: iv }, function (ok) {
              if (!ok) return { text: '旧宅的耳语让你无法集中' };
              iv.horror = Math.max(0, (iv.horror || 0) - 2);
              mark(s, 'notes', '勘察笔记已被找回。');
              return { text: '你找回了勘察笔记，治愈2点恐惧' };
            });
          }
        });
      } else if (code === '10712') {
        list.push({
          label: '行动：检定智力(3)→战力(2)→敏捷(1)，发动卡车', cost: 1,
          use: function (s, iv) {
            return H.runTestThen(s, 'int', 3, Math.random, { inv: iv }, function (a) {
              if (!a) return { text: '你没看懂卡车的点火线路' };
              return H.runTestThen(s, 'combat', 2, Math.random, { inv: iv }, function (b) {
                if (!b) return { text: '引擎只发出咳嗽声' };
                return H.runTestThen(s, 'agi', 1, Math.random, { inv: iv }, function (c) {
                  if (!c) return { text: '你没能及时跳上车' };
                  mark(s, 'truck', '希奥的卡车已被找到。');
                  iv.resources = (iv.resources || 0) + 5;
                  return { text: '卡车发动了，获得5资源' };
                });
              });
            });
          }
        });
      }
      if (ivMode === 'IV') {
        var got = (st.flags.fvIVFlags || {});
        var n = ['gas', 'road', 'samples', 'notes', 'truck'].filter(function (k) { return got[k]; }).length + (st.flags.fvBertieFleeing ? 1 : 0);
        list.push({
          label: '行动：撤退（已记录 ' + n + '/5 项，≥5 可撤离）', cost: 1,
          can: function () { return n >= 5 ? '' : '还需记录 ' + (5 - n) + ' 项'; },
          use: function (s, iv2) {
            if (n < 5) return { ok: false, msg: '记录不足，无法撤离' };
            iv2.resigned = true;
            log(s, iv2.name + '带着证据撤出了山谷。');
            return { text: '你撤离了山谷' };
          }
        });
      }
    }
    if (st.flags.fvInterlude === 'II') {
      (st.flags.fvResidents || []).filter(function (r) { return r.loc === l.id; }).forEach(function (r) {
        list.push({
          label: '行动：谈判（弃1张手牌），检定意志或智力(3)，抽出' + r.name + '（居民敌人面）', cost: 1,
          use: function (s, iv) {
            if (!iv.hand || !iv.hand.length) return { ok: false, msg: '需要至少1张手牌才能谈判' };
            var di = Math.floor(Math.random() * iv.hand.length);
            var discarded = iv.hand.splice(di, 1)[0];
            return H.runTestThen(s, 'will', 3, Math.random, { inv: iv }, function (success) {
              if (!success) return { text: '谈判失败，弃掉' + ((discarded && discarded.name) || '1张手牌') };
              var idx = (s.flags.fvResidents || []).indexOf(r);
              if (idx >= 0) s.flags.fvResidents.splice(idx, 1);
              spawnResident(s, r, l.id);
              log(s, r.name + '翻到敌人面，出现在' + l.name + '。');
              return { text: '谈判成功，抽出居民敌人' };
            });
          }
        });
      });
      (st.enemies || []).filter(function (e) { return e.residentEnemy && e.location === l.id; }).forEach(function (e) {
        var info = residentInfo(e);
        if (!info) return;
        var parleyOk = function (s, iv) {
          removeResidentEnemy(s, e);
          log(s, e.name + '被说服，放到一边。');
          return { text: '谈判成功，' + e.name + '被放到一边' };
        };
        if (info.test === null) {
          list.push({ label: '行动×3：谈判，将' + e.name + '放到一边', cost: 3, use: parleyOk });
        } else if (info.test === 'resources') {
          list.push({ label: '行动：花费5资源谈判，将' + e.name + '放到一边', cost: 1, use: function (s, iv) {
            if ((Number(iv.resources) || 0) < 5) return { ok: false, msg: '需要5资源' };
            iv.resources -= 5; return parleyOk(s, iv);
          } });
        } else if (info.test === 'discard3') {
          list.push({ label: '行动：随机弃3张手牌谈判，将' + e.name + '放到一边', cost: 1, use: function (s, iv) {
            if ((iv.hand || []).length < 3) return { ok: false, msg: '需要至少3张手牌' };
            for (var k = 0; k < 3; k++) iv.hand.splice(Math.floor(Math.random() * iv.hand.length), 1);
            return parleyOk(s, iv);
          } });
        } else {
          list.push({ label: '行动：谈判，检定' + ({ combat: '战斗', agility: '敏捷', intellect: '智力', will: '意志' }[info.test] || info.test) + '(' + info.diff + ')，将' + e.name + '放到一边', cost: 1, use: function (s, iv) {
            return H.runTestThen(s, info.test, info.diff, Math.random, { inv: iv }, function (success) {
              if (!success) return { text: '谈判失败' };
              return parleyOk(s, iv);
            });
          } });
        }
      });
    }
    if (l.id === L('10669')) {
      list.push({
        label: '行动：共同花费7/人线索，查找深渊并抽取1张', cost: 1,
        can: function (s) {
          if (s.flags.fvAbyssSearchUsed) return '本场景已经用过';
          var ps = players(s).filter(function (p) { return p.location === l.id; });
          var total = ps.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
          return total >= 7 * Math.max(1, s.players.length) ? '' : '线索不足';
        },
        use: function (s) {
          if (s.flags.fvAbyssSearchUsed) return { ok: false, msg: '本场景已经用过' };
          var need = 7 * Math.max(1, s.players.length);
          var ps = players(s).filter(function (p) { return p.location === l.id; });
          var total = ps.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
          if (total < need) return { ok: false, msg: '线索不足' };
          var due = need;
          ps.forEach(function (p) { if (!due) return; var take = Math.min(due, Number(p.clues) || 0); p.clues -= take; due -= take; });
          s.flags.fvAbyssSearchUsed = true;
          var c = (s.flags.fvAbyss || []).find(function (x) { return x.kind === 'encounter'; });
          if (c) log(s, '你们从深渊中找出：' + ((c.card && c.card.name) || '一张遭遇牌') + '。');
          return { text: '你们从深渊中找出一张卡牌' };
        }
      });
    }
    return list;
  };

  sc.hooks = sc.hooks || {};

  sc.hooks.testResolved = function (st, payload) {
    if (payload && payload.success && st.flags.fvInterlude === 'IV' && st.flags.fvIVFlags == null) st.flags.fvIVFlags = {};
    if (payload && payload.success && st.flags.fvInterlude === 'IV' && payload.inv &&
        payload.inv.location === L('10706') && Number(payload.successBy) >= 3 && payload.evade) {
      st.flags.fvIVFlags.road = true;
      log(st, payload.inv.name + '在十字路口甩开了追兵，道路已经畅通。');
    }
    if (!payload || !payload.success || !payload.inv) return;
    if (!st.act || Number(st.act.stage) > 2) return;
    if (NEST_POS.indexOf(payload.inv.location) < 0 || st.pendingChoice) return;
    var abyss = st.flags.fvAbyss || [];
    if (!abyss.length) return;
    var n = Math.min(abyss.length, Math.max(1, Number(payload.successBy) || 1));
    var revealed = abyss.splice(0, n);
    st.flags.fvAbyssRevealed = revealed;
    st.flags.fvAbyssRevealInv = payload.inv.id;
    var labels = {
      investigator: function (x) {
        var owner = (st.players || []).find(function (p) { return String(p.id) === String(x.inv); });
        return '真正的调查员卡：' + ((owner && owner.name) || x.inv);
      },
      player: function (x) { return '玩家卡：' + ((x.card && x.card.name) || '未知'); },
      location: function (x) { return '洞穴地点：' + ((CAVES[x.code] || [])[0] || x.code); },
      encounter: function (x) { return '遭遇牌：' + ((x.card && x.card.name) || x.code || '未知'); }
    };
    st.pendingChoice = {
      id: 'fvAbyssBottom', inv: payload.inv.id, invName: payload.inv.name,
      title: '深渊底部反应', text: '成功差值 ' + (Number(payload.successBy) || 1) + '，从深渊底部揭示 ' + revealed.length + ' 张。选择1张抽取，其余洗回深渊顶部。',
      options: revealed.map(function (x, i) {
        return { key: String(i), label: (labels[x.kind] || function () { return x.kind; })(x) };
      }).concat([{ key: 'skip', label: '跳过（不抽取）' }])
    };
    var mem = (st.storyAssets || []).find(function (a) { return a.cardId === '10661b'; });
    if (mem) {
      revealed.forEach(function (x, i) {
        st.pendingChoice.options.push({ key: 'memCancel:' + i, label: '旧日记忆：支付1/人线索，取消并移出游戏（' + ((labels[x.kind] || function () { return x.kind; })(x)) + '）' });
        st.pendingChoice.options.push({ key: 'memDraw:' + i, label: '旧日记忆：支付1/人线索，指定当前调查员抽取（' + ((labels[x.kind] || function () { return x.kind; })(x)) + '）' });
      });
    }
  };

  sc.hooks.actAdvanced = function (st, payload) {
    if (!payload) return;
    if (payload.from === 1) {
      NEST_POS.forEach(function (id) {
        var l = st.locations[id];
        if (l && l.revealed) l.clues = Math.max(Number(l.clues) || 0, Number(l.clues0) || 0);
      });
      // 每个洞穴地点混洗入深渊。
      Object.keys(CAVES).forEach(function (code) {
        var at = Math.floor(Math.random() * ((st.flags.fvAbyss || []).length + 1));
        st.flags.fvAbyss.splice(at, 0, { kind: 'location', code: code });
      });
      log(st, '第一幕完成：所有已揭示镜巢补满线索，五个洞穴地点混洗入深渊。');
    }
    if (payload.from === 2) {
      st.pendingChoice = {
        id: 'fvInterlude', inv: st.inv.id, invName: st.inv.name,
        title: '冒险幕间：山谷的命运',
        text: '调查员必须决定所要采取的行动（选择一项）。',
        options: [
          { key: 'I', label: '让我们结束这一切（版本一）' },
          { key: 'II', label: '拯救山谷！（版本二）' },
          { key: 'III', label: '烧尽山谷（版本三）' },
          { key: 'IV', label: '逃离山谷（版本四）' }
        ]
      };
    }
  };

  sc.hooks.roundEnd = function (st) {
    if (!st) return;
    if (st.act.stage === 2) {
      var caves = Object.values(st.locations).filter(function (l) {
        return l && l.cave && l.revealed && (Number(l.clues) || 0) <= 0;
      });
      if (caves.length >= 3) {
        log(st, '三个已揭示洞穴已被清空，第二幕完成。');
        if (H.advanceAct) H.advanceAct(st);
      }
      return;
    }
    if (st.act.stage !== 3) return;
    if (st.flags.fvInterlude === 'II') {
      if ((st.flags.fvResidents || []).length === 0 && !(st.enemies || []).some(function (e) { return e.residentEnemy; })) {
        var need3 = 3 * countP(st);
        var total3 = players(st).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
        if (total3 >= need3) {
          var due3 = need3;
          players(st).forEach(function (p) { if (!due3) return; var take = Math.min(due3, Number(p.clues) || 0); p.clues -= take; due3 -= take; });
          showAct3Resolution(st, ['R3'], '拯救山谷', '居民们已被安置，山谷保住了。');
        }
      }
    }
    if (st.flags.fvInterlude === 'III') {
      (st.flags.fvFire || []).forEach(function (f) {
        var loc = st.locations[f.loc];
        if (!loc) return;
        players(st).filter(function (p) { return p.location === f.loc; }).forEach(function (p) { p.damage = (Number(p.damage) || 0) + 1; });
      });
      if ((st.flags.fvFire || []).length >= 5) showAct3Resolution(st, ['R4'], '烧尽山谷', '五处火焰连成一片，山谷在火海中燃烧。');
    }
    if (st.flags.fvInterlude === 'I') {
      var survivors = players(st);
      if (survivors.length && survivors.every(function (p) { return p.location === ABYSS; })) {
        var need = 2 * countP(st);
        var total = survivors.reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
        if (total >= need) {
          var due = need;
          survivors.forEach(function (p) { if (!due) return; var take = Math.min(due, Number(p.clues) || 0); p.clues -= take; due -= take; });
          showAct3Resolution(st, ['R1', 'R2'], '山谷的命运', '你们站在深渊边缘。马奎兹博士伸出手，等待你们作出最后的决定。');
        }
      }
    }
    if (st.flags.fvInterlude === 'IV' && players(st).length && players(st).every(function (p) { return p.resigned; })) {
      showAct3Resolution(st, ['R5'], '逃出山谷', '你们带着满身伤痕逃出了山谷。');
    }
  };

  var EMISSARY_BACK = {
    '10662a': ['10662b', '宇宙密使', 4, 4, 10, 1, 1, '化身. 破碎. 精英'],
    '10663a': ['10663b', '宇宙密使', 2, 4, 10, 0, 3, '化身. 破碎. 精英'],
    '10664a': ['10664b', '宇宙密使', 4, 2, 10, 3, 0, '化身. 破碎. 精英'],
    '10665a': ['10665b', '宇宙密使', 3, 3, 10, 2, 2, '化身. 破碎. 精英']
  };
  Object.keys(EMISSARY_BACK).forEach(function (from) {
    var d = EMISSARY_BACK[from];
    E.ENEMIES[P + 'e_' + d[0]] = {
      name: d[1], fight: d[2], evade: d[3], health: d[4], maxHealth: d[4],
      damage: d[5], horror: d[6], traits: d[7], text: '庞大。破碎面。被击败时，每名调查员检定意志(100)，失败者被吞噬（阵亡）。',
      massive: 1, noAoO: 1, noHealth: false, backSide: true
    };
  });

  var VALE_STATS = {
    '10705': [3, 0, '行动：打听山谷的事（Codex 9）。行动：治愈1点伤害或1点恐惧（每场游戏限一次）。'],
    '10706': [2, 0, '行动：向当地人打听山谷的事（Codex 10）。快速：若游戏中正好有1或2名调查员，在你的回合移动至连接地点（团队每轮限一次）。'],
    '10707': [3, 0, '行动：接近山顶蔓生的教堂（Codex 11）。行动：从牌库顶9张中搜索一张法术卡并抽取（每场游戏限一次）。'],
    '10708': [2, 1, '反应：你在旧磨坊发现线索后（Codex 12）。'],
    '10709': [4, 0, '行动：接近旧宅（Codex 13）。'],
    '10710': [2, 0, '行动：谈判。讨价还价并与当地人交谈（Codex 14）。'],
    '10711': [3, 0, '行动：翻阅学校图书馆（Codex 15）。行动：从牌库搜索一张书物资产并抽取（每场游戏限一次）。'],
    '10712': [1, 0, '行动：检查公共礼堂和当地快递服务（Codex 16）。']
  };

  var VALE_POS = {
    '10707': [50, 12, '海姆洛克教堂'], '10705': [78, 12, '寄宿公寓'],
    '10709': [12, 32, '阿特伍德宅邸'], '10706': [50, 44, '十字路口'],
    '10708': [82, 42, '旧磨坊'], '10710': [18, 70, '塔德杂货店'],
    '10711': [50, 82, '山谷学校'], '10712': [82, 70, '公共礼堂']
  };
  var VALE_LINKS = {
    '10707': ['10705', '10706', '10709'], '10705': ['10707', '10708'],
    '10709': ['10707', '10706', '10710'], '10706': ['10707', '10709', '10708', '10711', '10710'],
    '10708': ['10705', '10706', '10712'], '10710': ['10709', '10706', '10711'],
    '10711': ['10706', '10710', '10712'], '10712': ['10708', '10711']
  };
  var VALE_B = {
    '10705': [3, 1, '第一次：每轮第一次在本地点发现线索后，遭遇牌库顶牌涌现在此。行动：进行意志(3)、敏捷(2)、战力(1)检定。若成功，抽取3张牌并记录“汽油已被找到”。'],
    '10706': [2, 2, '反应：当你在本地点成功闪避一名敌人且超出难度至少3点时，记录“道路已经畅通”。'],
    '10707': [4, 1, '强制：当本地点最后1个线索被发现时，每名调查员受到1点恐惧。'],
    '10708': [4, 1, '行动：进行敏捷(8)检定。若成功，治愈2点伤害并记录“样本已被找到”。'],
    '10709': [3, 1, '行动：进行意志(8)检定。若成功，治愈2点恐惧并记录“勘察笔记已被找回”。'],
    '10710': [4, 0, '强制：当你进入本地点时，若你有1个或更多线索，受到1点伤害。'],
    '10711': [4, 0, '行动：进行意志(3)或敏捷(3)检定。若成功，治愈1点伤害或1点恐惧（团队每轮限一次）。'],
    '10712': [2, 1, '行动：进行智力(3)、战力(2)、敏捷(1)检定。若全部成功，获得5资源并记录“希奥的卡车已被找到”。']
  };


  function flipEmissary(st, e, locId) {
    if (!e || !EMISSARY_BACK[e.key.slice(-6)]) return null;
    var d = EMISSARY_BACK[e.key.slice(-6)];
    e.key = P + 'e_' + d[0];
    e.cardId = d[0];
    e.name = d[1]; e.fight = d[2]; e.evade = d[3];
    e.health = d[4]; e.maxHealth = d[4]; e.damage = d[5]; e.horror = d[6];
    e.traits = d[7]; e.noHealth = false; e.formation = false; e.formationSide = 'shattered'; e.backSide = true;
    e.location = locId;
    return e;
  }

  function setupVale(st) {
    NEST_POS.concat([ABYSS]).forEach(function (id) { delete st.locations[id]; });
    Object.keys(st.locations).forEach(function (id) { if (st.locations[id].cave) delete st.locations[id]; });
    Object.keys(VALE_POS).forEach(function (code) {
      var p = VALE_POS[code], d = VALE_B[code];
      st.locations[L(code)] = {
        id: L(code), cardId: code, name: p[2], clues: d[1], shroud: d[0], x: p[0], y: p[1],
        revealed: true, inPlay: true, traits: '山谷', text: d[2], side: 2,
        links: (VALE_LINKS[code] || []).map(L)
      };
    });
    st.players.forEach(function (p) { p.location = L('10706'); });
    st.inv.location = L('10706');
  }

  function applyInterlude(st, choice) {
    var emissaries = (st.enemies || []).filter(function (e) { return e.key && e.key.indexOf(P + 'e_1066') === 0; });
    if (choice === 'I') {
      var abyss = st.locations[ABYSS];
      if (abyss) { abyss.inPlay = true; abyss.revealed = true; abyss.side = 'location'; }
      emissaries.forEach(function (e) {
        var at = e.location;
        if (e === emissaries[0]) at = ABYSS;
        flipEmissary(st, e, at);
      });
      st.act.clues = 2; st.act.cardId = '10657';
      log(st, '马奎兹博士将深渊翻至地点面；宇宙密使碎裂，阵列破裂。');
      return;
    }
    setupVale(st);
    if (choice === 'III' || choice === 'IV') {
      st.flags.fvRevelers = [];
      var emptyLocs = [L('10705'), L('10707'), L('10708'), L('10709'), L('10710'), L('10711'), L('10712')];
      for (var ri = 0; ri < 2 && emptyLocs.length; ri++) {
        var rj = Math.floor(Math.random() * emptyLocs.length);
        var rloc = emptyLocs.splice(rj, 1)[0];
        var re = H.spawnEnemy(st, P + 'r_10692', rloc);
        if (re) { re.residentEnemy = 1; re.residentCode = '10692'; re.code = '10692'; re.reveler = 1; st.flags.fvRevelers.push(re.location); }
      }
    }
    if (choice === 'II') {
      var resCodes = ['10693', '10694', '10695', '10696', '10697', '10698', '10699', '10700', '10692', '10692'];
      var locIds = [L('10705'), L('10707'), L('10708'), L('10709'), L('10710'), L('10711'), L('10712')];
      for (var si = resCodes.length - 1; si > 0; si--) {
        var sj = Math.floor(Math.random() * (si + 1));
        var tmpc = resCodes[si]; resCodes[si] = resCodes[sj]; resCodes[sj] = tmpc;
      }
      st.flags.fvResidents = [];
      resCodes.forEach(function (code, i) {
        var info = RESIDENT_INFO[code];
        st.flags.fvResidents.push({ code: code, name: info.name, loc: locIds[i % locIds.length], parley: 3 });
      });
    }
    emissaries.forEach(function (e, i) {
      var at = [L('10706'), L('10705'), L('10712'), L('10709')][i] || L('10706');
      flipEmissary(st, e, at);
    });
    st.act.clues = choice === 'II' ? 3 : 0;
    st.act.cardId = choice === 'II' ? '10658' : choice === 'III' ? '10659' : '10660';
    log(st, '你们爬出地陷，海姆洛克山谷已被血雾吞没。');
  }

  sc.hooks.choiceResolved = function (st, payload) {
    var c = st.pendingChoice || {};
    if (!c.id && payload && payload.id) c = { id: payload.id, data: payload.data, inv: payload.inv };
    if (!c.id) return false;
    var choice = String((payload && payload.choice) || c.choice || '');
    st.pendingChoice = null;
    if (c.id === 'fvAbyssBottom') {
      var rev = st.flags.fvAbyssRevealed || [];
      var inv = (st.players || []).find(function (p) { return String(p.id) === String(c.inv || st.flags.fvAbyssRevealInv); }) || st.inv;
      if (choice.indexOf('memCancel:') === 0 || choice.indexOf('memDraw:') === 0) {
        var memCard = (st.storyAssets || []).find(function (a) { return a.cardId === '10661b'; });
        var needMem = countP(st);
        var totalMem = players(st).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
        if (!memCard || totalMem < needMem) return false;
        var dueMem = needMem;
        players(st).forEach(function (p) { if (!dueMem) return; var take = Math.min(dueMem, Number(p.clues) || 0); p.clues -= take; dueMem -= take; });
        st.storyAssets = (st.storyAssets || []).filter(function (a) { return a !== memCard; });
        var mi = Number(choice.split(':')[1]) || 0;
        var memEntry = rev[mi];
        var memRest = rev.filter(function (x) { return x !== memEntry; });
        if (choice.indexOf('memCancel:') === 0) {
          log(st, '旧日记忆：取消' + ((memEntry.card && memEntry.card.name) || '该卡') + '的显现并移出游戏。');
        } else {
          drawSpecificFromAbyss(st, inv, memEntry);
        }
        memRest.forEach(function (x) { (st.flags.fvAbyss || []).push(x); });
        st.flags.fvAbyssRevealed = null;
        st.flags.fvAbyssRevealInv = null;
        return true;
      }
      if (choice === 'skip') {
        (st.flags.fvAbyss || []).splice(0, 0, ...rev);
      } else {
        var pick = rev[Math.max(0, Math.min(rev.length - 1, Number(choice) || 0))];
        var rest = rev.filter(function (x) { return x !== pick; });
        drawSpecificFromAbyss(st, inv, pick);
        rest.forEach(function (x) { (st.flags.fvAbyss || []).push(x); });
      }
      st.flags.fvAbyssRevealed = null;
      st.flags.fvAbyssRevealInv = null;
      return true;
    }
    if (c.id === 'fvCodexEvade') {
      var foes = (st.enemies || []).filter(function (e) { return !e.setAside; });
      var e7 = foes[Number(choice) || 0];
      if (e7) { e7.exhausted = true; e7.engagedWith = []; log(st, e7.name + '被自动躲避。'); }
      return true;
    }
    if (c.id === 'fvThetaPick') {
      var cards = st.flags.fvThetaCards || [];
      if (choice === 'done') {
        cards.forEach(function (x) { (st.flags.fvAbyss || []).push(x); });
        st.flags.fvThetaCards = null;
        return true;
      }
      var pi = Number(String(choice).split(':')[1]) || 0;
      var pick = cards.splice(pi, 1)[0];
      var thInv = (st.players || []).find(function (p) { return String(p.id) === String(st.flags.fvThetaInv); }) || st.inv;
      if (pick) drawSpecificFromAbyss(st, thInv, pick);
      st.flags.fvThetaCards = cards;
      if (cards.length) {
        st.pendingChoice = {
          id: 'fvThetaPick', inv: thInv.id, invName: thInv.name, title: 'Codex Θ · 马奎兹博士',
          text: '继续选择要抽取的卡牌，或完成。',
          options: cards.map(function (x, i) { return { key: 'pick:' + i, label: '抽取：' + ((x.card && x.card.name) || x.code || x.kind) }; }).concat([{ key: 'done', label: '完成' }])
        };
      }
      return true;
    }
    if (c.id === 'fvKindle') {
      var lc = st.locations[(c.data || {}).loc];
      var x = Math.max(1, Number(choice) || 1);
      var at = players(st).filter(function (p) { return p.location === (c.data || {}).loc; });
      var due = x * countP(st);
      at.forEach(function (p) { if (!due) return; var take = Math.min(due, Number(p.clues) || 0); p.clues -= take; due -= take; });
      if (lc) lc.kindling = (Number(lc.kindling) || 0) + x;
      log(st, '放置 ' + x + ' 个燃料。');
      return true;
    }
    if (c.id === 'fvInterlude') {
      st.flags.fvInterlude = choice;
      var map = { I: ['10657', '第3幕 · 山谷的命运(版本一)'], II: ['10658', '第3幕 · 山谷的命运(版本二)'], III: ['10659', '第3幕 · 山谷的命运(版本三)'], IV: ['10660', '第3幕 · 山谷的命运(版本四)'] };
      if (map[choice]) { st.act.cardId = map[choice][0]; st.act.label = map[choice][1]; applyInterlude(st, choice); }
      log(st, '幕间决议：' + choice + '。');
      return true;
    }
    if (c.id === 'fvStart') {
      var inv = (st.players || []).find(function (p) { return String(p.id) === String((c.data || {}).invId); });
      if (inv && st.locations[choice] && st.locations[choice].inPlay !== false) inv.location = choice;
      st.flags.fvStartQueue = (st.flags.fvStartQueue || []).slice(1);
      processStart(st);
      return true;
    }
    return false;
  };

  sc.hooks.enemyDefeated = function (st, payload) {
    var e = payload && payload.enemy;
    if (!e) return;
    if (e.residentEnemy) { e.setAside = true; log(st, e.name + '被击败，放到一边。'); if (e.residentCode === '10692' && H.addDoom) H.addDoom(st, 1); return; }
    if (!e.backSide) return;
    players(st).forEach(function (p) {
      p.defeated = true; p.killed = true;
      log(st, p.name + '在宇宙密使碎裂时被吞噬，阵亡。');
    });
    if (H.endGame) H.endGame(st, 'lose', '宇宙密使碎裂，调查员被色彩吞噬。');
  };

  sc.hooks.enemyWouldBeDefeated = function (st, req) {
    if (!req || !req.enemy) return;
    if (st.scenario !== 'oa_10651') return;
    if (req.enemy.formationSide === 'colour') {
      req.prevented = true;
      req.enemy.health = req.enemy.maxHealth;
      req.enemy.noAttackRound = st.round;
      log(st, req.enemy.name + '的彩色外壳没有破碎，只是本轮不再攻击。');
    }
  };


  sc.hooks.enterLocation = function (st, payload) {
    if (!payload) return;
    if (payload.to === L('10710') && st.flags.fvInterlude && payload.inv && (Number(payload.inv.clues) || 0) > 0) {
      payload.inv.damage = (Number(payload.inv.damage) || 0) + 1;
      log(st, payload.inv.name + '带着线索进入杂货店，被尖锐的货架划伤。');
    }
    if (payload.to !== ABYSS) return;
    var inv = payload.inv;
    if (inv && (st.flags.fvAbyss || []).length) {
      inv.defeated = true; inv.killed = true;
      log(st, inv.name + '踏入深渊，被其中的卡牌吞噬，阵亡。');
    }
  };

  var CAVES = {
    '10716': ['干枯洞穴', 1, 2, '洞穴. 枯疫', '夜间：进入后受到1点恐惧。'],
    '10717': ['碱性森林', 2, 2, '洞穴. 枯疫', '揭示后：受到1点直接恐惧，或随机弃2张手牌。'],
    '10718': ['虹彩通道', 2, 3, '洞穴. 枯疫', '调查失败后：弃1张手牌。'],
    '10719': ['蔓生隧道', 1, 3, '洞穴. 枯疫', '有线索时，离开需额外1行动。'],
    '10720': ['矿物隧道', 1, 0, '洞穴. 枯疫', '调查时每张手牌+1隐蔽（最多+6）。']
  };
  function addCave(st, code, nestId) {
    var d = CAVES[code]; if (!d) return null;
    var id = L(code);
    var n = Object.values(st.locations).filter(function (x) { return x && x.cave; }).length;
    var nest = loc(st, nestId) || loc(st, NEST_POS[0]);
    var l = {
      id: id, cardId: code, name: d[0], clues: d[1], shroud: d[2], traits: d[3], text: d[4],
      revealed: false, inPlay: true, links: [nestId], cave: true,
      x: Math.max(6, Math.min(94, (nest.x || 50) + (n % 2 ? 8 : -8))),
      y: Math.max(6, Math.min(94, (nest.y || 50) + (n < 2 ? -8 : 8)))
    };
    st.locations[id] = l;
    if (nest && nest.links.indexOf(id) < 0) nest.links.push(id);
    st.flags.fvCaveNests = st.flags.fvCaveNests || {};
    st.flags.fvCaveNests[nestId] = id;
    return l;
  }

  function drawFromAbyss(st, inv) {
    if (!st.flags.fvAbyss || !st.flags.fvAbyss.length) {
      log(st, '深渊已经空了。');
      return null;
    }
    var entry = st.flags.fvAbyss.pop();
    if (!entry) return null;
    if (entry.kind === 'investigator') {
      var owner = (st.players || []).find(function (p) { return String(p.id) === String(entry.inv); }) || inv;
      owner.trueSelf = true;
      owner.damage = 0; owner.horror = 0;
      st.storyAssets.push({
        key: 'fvOldMemory' + owner.id, cardId: '10661b', name: '旧日记忆', controller: owner.id,
        story: true, noAllySlot: true, text: '当一张卡牌从深渊被揭示或抽取时，团队花费1/人线索并移出游戏：选择一名调查员抽取该卡，或取消其显现并移出游戏。'
      });
      log(st, owner.name + '从深渊底抽回了真正的调查员卡牌，治愈所有伤害与恐惧，并获得旧日记忆。');
      if (allRecovered(st) && st.act && st.act.stage === 1) {
        log(st, '每位调查员都找回了真正的自我，第一幕完成。');
        if (H.advanceAct) H.advanceAct(st);
      }
      return entry;
    }
    if (entry.kind === 'player') {
      var o = (st.players || []).find(function (p) { return String(p.id) === String(entry.inv); }) || inv;
      o.hand = o.hand || []; o.hand.push(entry.card);
      log(st, '深渊吐出一张玩家卡，回到' + o.name + '手中。');
      return entry;
    }
    if (entry.kind === 'location') {
      var nestId = NEST_POS.find(function (id) { return !(st.flags.fvCaveNests || {})[id]; }) || inv.location;
      addCave(st, entry.code, nestId);
      log(st, '一张洞穴地点从深渊中浮现，连接至' + ((loc(st, nestId) || {}).name || nestId) + '。');
      return entry;
    }
    if (entry.kind === 'encounter') {
      log(st, inv.name + '从深渊底抽出一张遭遇牌。');
      if (H.resolveEncounterCard) H.resolveEncounterCard(st, entry.card, Math.random, inv);
      return entry;
    }
    return entry;
  }

  function drawSpecificFromAbyss(st, inv, entry) {
    if (!entry) return null;
    st.flags.fvAbyss = st.flags.fvAbyss || [];
    st.flags.fvAbyss.push(entry);
    return drawFromAbyss(st, inv);
  }

  sc.resolutions = {
    R1: { text: '马奎兹博士牺牲自己，把色彩重新封入棱镜。你们活了下来，但山谷已面目全非。记录：马奎兹博士为山谷牺牲。每名调查员承受1点肉体创伤和1点精神创伤，获得5点额外经验。', trauma: { physical: 1, mental: 1 }, bonusXp: 5 },
    R2: { text: '你们接过棱镜碎片，亲自跃入深渊。色彩被切断，山谷得救，但你们被吞噬。记录：调查员为山谷牺牲。调查员获胜，但全员阵亡。', defeatSurvivors: true, bonusXp: 5 },
    R3: { text: '你们救出了尽可能多的居民，山谷保住了。记录：山谷得救。每名调查员承受2点肉体创伤和2点精神创伤，获得3点额外经验。', trauma: { physical: 2, mental: 2 }, bonusXp: 3 },
    R4: { text: '大火吞没了山谷，色彩也随之熄灭。记录：山谷被烧毁。每名调查员承受2点肉体创伤和2点精神创伤，获得3点额外经验。', trauma: { physical: 2, mental: 2 }, bonusXp: 3 },
    R5: { text: '你们逃出了山谷，但色彩的 Brilliance 仍留在脑海里。记录：调查员勉强生还。每名调查员承受3点肉体创伤和3点精神创伤，获得2点额外经验。', trauma: { physical: 3, mental: 3 }, bonusXp: 2 }
  };

  function showAct3Resolution(st, choices, title, text) {
    st.pendingResolution = {
      id: 'oa_10651-act3-resolution', title: title || '山谷的命运', text: text || '第三幕完成。',
      choices: choices
    };
    log(st, '第三幕完成：进入结局选择。');
  }

  sc._fvCodex = function (st, code, inv) {
    inv = inv || st.inv;
    code = String(code);
    if (code === '2') {
      var deck = inv.deck || [];
      var idx = deck.findIndex(function (c) { return c && /资产|Asset/.test(String(c.type || '')) && /道具|Item/.test(String(c.traits || '')); });
      if (idx >= 0) {
        var item = deck.splice(idx, 1)[0];
        inv.hand.push(item);
        log(st, inv.name + '从场外找到道具资产：' + item.name + '，加入手牌。');
      } else {
        log(st, '场外没有可找的道具资产。');
      }
      return true;
    }
    if (code === '3') {
      (st.enemies || []).filter(function (e) { return /宇宙密使/.test(e.name); }).forEach(function (e) {
        e.exhausted = true; e.engagedWith = [];
      });
      log(st, '所有宇宙密使被自动躲避。');
      return true;
    }
    if (code === '4') {
      st.players.forEach(function (p) { p.clues = (Number(p.clues) || 0) + 1; });
      log(st, '每名调查员从token池获得1个线索。');
      return true;
    }
    if (code === '5') {
      inv.freeItemPlay = true;
      log(st, inv.name + '可以免费打出1张道具资产。');
      return true;
    }
    if (code === '6') {
      st.effects = st.effects || [];
      st.players.forEach(function (p) {
        st.effects.push({ kind: 'extraAction', scope: 'nextTurn', invId: p.id, value: 1, source: 'codex6' });
      });
      log(st, '每名调查员下回合获得1个额外行动。');
      return true;
    }
    if (code === '7') {
      var foes = (st.enemies || []).filter(function (e) { return !e.setAside; });
      if (!foes.length) { log(st, '场上没有可躲避的敌人。'); return true; }
      st.pendingChoice = {
        id: 'fvCodexEvade', inv: inv.id, invName: inv.name, title: 'Codex 7 · 朱迪思',
        text: '选择一名敌人，自动躲避它。',
        options: foes.map(function (e, i) { return { key: String(i), label: e.name + '（' + ((st.locations[e.location] || {}).name || e.location) + '）' }; })
      };
      st.flags.fvCodexFoes = foes.map(function (e) { return e.id || e.key; });
      return true;
    }
    if (code === '8') {
      var abyss = st.flags.fvAbyss || [];
      var li = abyss.findIndex(function (x) { return x.kind === 'location'; });
      if (li < 0) { log(st, '深渊中没有地点卡。'); return true; }
      var entry = abyss.splice(li, 1)[0];
      var nestId = NEST_POS.find(function (id) { return !(st.flags.fvCaveNests || {})[id]; }) || inv.location;
      var l = addCave(st, entry.code, nestId);
      if (l) { inv.location = l.id; st.inv.location = l.id; log(st, inv.name + '找到' + l.name + '并立即移动到那里。'); }
      return true;
    }
    if (code === 'Θ' || code === 'θ') {
      st.players.forEach(function (p) { p.clues = (Number(p.clues) || 0) + 1; });
      if (st.act && Number(st.act.stage) === 1) {
        var bottom = (st.flags.fvAbyss || []).splice(0, 6);
        st.flags.fvThetaCards = bottom;
        st.flags.fvThetaInv = inv.id;
        if (bottom.length) {
          st.pendingChoice = {
            id: 'fvThetaPick', inv: inv.id, invName: inv.name, title: 'Codex Θ · 马奎兹博士',
            text: '选择任意数量的卡牌抽取，其余按任意顺序放回深渊顶部。',
            options: bottom.map(function (x, i) {
              return { key: 'pick:' + i, label: '抽取：' + ((x.card && x.card.name) || x.code || x.kind) };
            }).concat([{ key: 'done', label: '完成' }])
          };
        }
      }
      return true;
    }
    if (code === 'Ω' || code === 'ω') {
      st.storyAssets = st.storyAssets || [];
      if (!st.storyAssets.some(function (a) { return a.cardId === '10701'; })) {
        st.storyAssets.push({ key: 'fvBertie', cardId: '10701', name: '伯蒂·马斯格雷夫', controller: inv.id, story: true, noAllySlot: true, healthBonus: 1, sanityBonus: 1, text: '+1生命/+1理智；快速：承受1伤害或恐惧并横置，谈判抽1张（Codex Ω）。' });
      }
      log(st, inv.name + '获得伯蒂·马斯格雷夫的控制权。');
      return true;
    }
    return false;
  };

  sc._fvRecover = recoverTrueSelf;
  sc._fvDrawAbyss = drawFromAbyss;
  sc._fvAllRecovered = allRecovered;
})();
