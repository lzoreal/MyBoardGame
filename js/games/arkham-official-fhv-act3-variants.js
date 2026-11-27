/* 荒野盛宴：10651 第三幕三个可直接进入的变体（版本二 / 版本三 / 版本四）。
   官方 Act 3a 卡 10658 / 10659 / 10660；复用 10651 已手工化的地点行动、居民、火焰与结局结算。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var base = E.SCENARIOS.oa_10651;
  if (!base) return;
  var sc0 = base;
  var P = 'oa_10651_';
  function L(x) { return P + x; }
  function clone(x) { return JSON.parse(JSON.stringify(x || {})); }

  var VALE = {
    '10705': ['寄宿公寓', 0, 3, ['10707', '10708'], 78, 12],
    '10706': ['十字路口', 0, 2, ['10707', '10709', '10708', '10711', '10710'], 50, 44],
    '10707': ['海姆洛克教堂', 0, 3, ['10705', '10706', '10709'], 50, 12],
    '10708': ['旧磨坊', 1, 2, ['10705', '10706', '10712'], 82, 42],
    '10709': ['阿特伍德宅邸', 0, 4, ['10707', '10706', '10710'], 12, 32],
    '10710': ['塔德杂货店', 0, 2, ['10709', '10706', '10711'], 18, 70],
    '10711': ['山谷学校', 0, 3, ['10706', '10710', '10712'], 50, 82],
    '10712': ['公共礼堂', 0, 1, ['10708', '10711'], 82, 70]
  };
  function valeLocations() {
    var out = {};
    Object.keys(VALE).forEach(function (code) {
      var d = VALE[code];
      out[L(code)] = {
        id: L(code), cardId: code, name: d[0], clues: d[1], shroud: d[2],
        links: d[3].map(L), x: d[4], y: d[5], revealed: true, inPlay: true,
        traits: code === '10706' ? '山谷. 中心' : '山谷',
        text: code === '10706' ? '每名调查员在此开始。' : ''
      };
    });
    return out;
  }

  var ACT_TEXT = {
    '10658': '目标：地点下和场上都没有居民敌人时，团队支付所需线索推进。',
    '10659': '目标：轮末场上有 5 张 Fire! 时立即推进。',
    '10660': '目标：至少记录 5 项证据后，每名调查员执行撤退行动；全员撤退后推进。'
  };
  var META = {
    'oa_v_10658': { choice: 'II', name: '山谷的命运 · 版本二', code: '10658', clues: 3, order: 10658 },
    'oa_v_10659': { choice: 'III', name: '山谷的命运 · 版本三', code: '10659', clues: 0, order: 10659 },
    'oa_v_10660': { choice: 'IV', name: '山谷的命运 · 版本四', code: '10660', clues: 0, order: 10660 }
  };

  Object.keys(META).forEach(function (id) {
    var m = META[id];
    var sc = {
      id: id, name: m.name, subtitle: 'Fate of the Vale (v.' + ({ II: 'II', III: 'III', IV: 'IV' }[m.choice]) + ')',
      chapter: 'The Feast of Hemlock Vale Camp…', campaign: 'The Feast of Hemlock Vale · 官方剧本',
      fidelity: 'manual', order: m.order, xp: 3, next: null,
      start: L('10706'), startLabel: '十字路口',
      intro: '第三幕直接开始：海姆洛克山谷已被血雾吞没，四名宇宙密使碎裂，调查员必须执行所选方案。',
      how: '按官方 Act 3a—Fate of the Vale (v.' + ({ II: 'II', III: 'III', IV: 'IV' }[m.choice]) + ') 手工化：复用 10651 的 8 个山谷地点、密使破碎面、居民/火焰/撤退与 R1–R5 结局结算。',
      winOnFinalAct: false,
      locations: valeLocations(),
      encounters: clone(sc0.encounters || []),
      act: [{
        stage: 3, cardId: m.code, name: m.name.replace('山谷的命运 · ', ''), label: '第3幕 · ' + m.name,
        clues: m.clues, autoAdvance: false, text: ACT_TEXT[m.code], flavor: ''
      }],
      agenda: [{ name: '寂灭', label: '议程 · 寂灭', doom: 6, lose: false, text: '色彩正在吞噬山谷。', backText: '' }]
    };
    sc.resolutions = sc0.resolutions;

    sc.hooks = {};
    sc.hooks.setup = function (st) {
      st.flags.fvInterlude = m.choice;
      st.flags.fvVariantBSide = true;
      st.flags.fvIVFlags = {};
      if (m.choice === 'IV') st.flags.fvBertieFleeing = true;
      st.act.stage = 3;
      st.act.cardId = m.code;
      st.act.clues = m.clues;
      st.enemies = [];
      var keys = ['10662a', '10663a', '10664a', '10665a'];
      keys.forEach(function (code, i) {
        var loc = [L('10705'), L('10707'), L('10709'), L('10712')][i] || L('10706');
        E.helpers.spawnEnemy(st, P + 'e_' + code, loc);
      });
      sc0.hooks.choiceResolved(st, { id: 'fvInterlude', choice: m.choice });
      st.pendingChoice = null;
      st.players.forEach(function (p) { p.location = L('10706'); });
      st.inv.location = L('10706');
    };
    sc.locationAbilitiesFor = function (st, l, inv) { return sc0.locationAbilitiesFor(st, l, inv); };
    sc.hooks.roundEnd = function (st, p) { return sc0.hooks.roundEnd(st, p); };
    sc.hooks.choiceResolved = function (st, p) { return sc0.hooks.choiceResolved(st, p); };
    sc.hooks.enemyWouldBeDefeated = function (st, p) { return sc0.hooks.enemyWouldBeDefeated(st, p); };
    sc.hooks.enemyDefeated = function (st, p) { return sc0.hooks.enemyDefeated(st, p); };
    sc.hooks.enterLocation = function (st, p) { return sc0.hooks.enterLocation(st, p); };

    E.SCENARIOS[id] = sc;
  });
})();
