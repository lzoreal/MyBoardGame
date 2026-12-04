/* 官方事件牌逐分支效果解释器：解析检定、成功/失败分支与常见卡面动作 */
(function () {
  var E = window.ArkhamEngine;
  var P = window.ArkhamCardsPack;
  var H = E && E.helpers;

  // 资产行动数据补齐：官方卡数据缺少 actionEffect 字段，先覆盖需要“行动能力”的常用工具。
  var ASSET_ACTION_DATA = {
    '10040': { actionEffect: 'chemKit', actionCost: 1, exhaust: true, traits: '道具. 工具. 科学' },
    '10042': { actionEffect: 'microscope', actionCost: 2, exhaust: true, traits: '道具. 工具. 科学' }
  };
  Object.keys(ASSET_ACTION_DATA).forEach(function (id) {
    var d = ASSET_ACTION_DATA[id];
    if (E.CARDS && E.CARDS[id]) Object.assign(E.CARDS[id], d);
    if (P && P.cards && P.cards[id]) Object.assign(P.cards[id], d);
  });
  if (E.CARDS && E.CARDS.flashlight) {
    Object.assign(E.CARDS.flashlight, { traits: '道具. 工具.', actionEffect: 'flashlight', actionCost: 1, exhaust: true });
  }

  if (!E || !P || !P.cards || !E.registerCardEffect) return;

  var STAT = { willpower: 'will', intellect: 'int', agility: 'agi', combat: 'combat' };

  function numText(s) {
    var map = { '一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10 };
    if (/^\d+$/.test(String(s))) return Number(s);
    return map[String(s)] || 1;
  }

  function clean(text) {
    return String(text || '').replace(/<[^>]*>/g, '').replace(/\r/g, '').replace(/\n+/g, ' ').replace(/[ \t]+/g, ' ').trim();
  }

  function enemyOf(state, inv) {
    var H = E.helpers;
    if (state.playTarget) {
      var picked = (state.enemies || []).filter(function (e) { return String(e.id) === String(state.playTarget); })[0];
      if (picked) return picked;
    }
    var list = H.enemiesAt(state, inv.location) || [];
    return list[0] || null;
  }

  // 官方 Concealed 规则：自动闪避敌人、对敌人造成伤害、发现线索的卡牌效果，
  // 可以改为揭露1张隐匿迷你卡。复合效果（区域伤害、附近线索等）必须按实际
  // 会被影响的地点判断，不能只看调查员所在地点；每张卡牌能力只揭露1张。
  function concealedEffectTargets(state, inv, op) {
    var sc = E.SCENARIOS && E.SCENARIOS[state.scenario];
    if (!sc || typeof sc.hasConcealedMiniAt !== 'function' || typeof sc.exposeConcealedMini !== 'function') return [];
    var H = E.helpers;
    var out = [];
    function add(locId) {
      if (!locId || out.indexOf(locId) >= 0) return;
      if (sc.hasConcealedMiniAt(state, locId)) out.push(locId);
    }
    function enemyAtLocation(e) { if (e && e.location) add(e.location); }
    if (op.k === 'clue') {
      var l = H.locationOf(state, inv);
      if (l && (Number(l.clues) || 0) > 0) add(l.id);
    } else if (op.k === 'damage' || op.k === 'evade' || op.k === 'evadeWithDiscard') {
      enemyAtLocation(enemyOf(state, inv));
    } else if (op.k === 'damageOtherEnemy') {
      var doe = (H.enemiesAt(state, inv.location) || []).filter(function (e) {
        return String(e.id) !== String(state.playTarget);
      })[0];
      enemyAtLocation(doe);
    } else if (op.k === 'damageByTokens') {
      var revTokens = state.lastRevealedTokens || [];
      var dmgCount = revTokens.filter(function (tok) { return (op.symbols || []).indexOf(tok) >= 0; }).length + (Number(op.bonus) || 0);
      if (dmgCount > 0) enemyAtLocation(enemyOf(state, inv));
    } else if (op.k === 'damagePendingEnemy') {
      var paEnemy = state.pendingAttack && (state.enemies || []).filter(function (e) {
        return String(e.id) === String(state.pendingAttack.enemyId);
      })[0];
      enemyAtLocation(paEnemy);
    } else if (op.k === 'damageArea') {
      var areaId = state.playTarget && state.locations[state.playTarget] ? state.playTarget : inv.location;
      if ((H.enemiesAt(state, areaId) || []).length) add(areaId);
    } else if (op.k === 'cluesNearby') {
      var cIds = [inv.location].concat(((state.locations[inv.location] || {}).links || []));
      cIds.forEach(function (id) {
        var cl = state.locations[id];
        if (cl && (Number(cl.clues) || 0) > 0) add(id);
      });
    } else if (op.k === 'cluesAtRevealed') {
      Object.keys(state.locations || {}).forEach(function (id) {
        var ol = state.locations[id];
        if (id !== inv.location && ol && ol.revealed && (Number(ol.clues) || 0) > 0) add(id);
      });
    }
    return out;
  }

  function concealedEffectLabel(op) {
    if (op.k === 'damage' || op.k === 'damageByTokens' || op.k === 'damagePendingEnemy') return '对敌人造成伤害';
    if (op.k === 'damageOtherEnemy') return '对另一个敌人造成伤害';
    if (op.k === 'damageArea') return '对所在地点的敌人造成伤害';
    if (op.k === 'evade' || op.k === 'evadeWithDiscard') return '自动躲避敌人';
    if (op.k === 'cluesNearby') return '在现场或连接地点发现线索';
    if (op.k === 'cluesAtRevealed') return '在另一个已揭示地点发现线索';
    return '发现线索';
  }

  function concealedEffectOptions(state, inv, targets) {
    var sc = E.SCENARIOS[state.scenario];
    var minis = [];
    targets.forEach(function (locId) {
      (sc.concealedMiniOptions(state, locId) || []).forEach(function (m) {
        minis.push({ locId: locId, uid: m.uid, label: m.label });
      });
    });
    return minis.map(function (m, i) {
      var loc = state.locations[m.locId] || {};
      return {
        key: minis.length === 1 ? 'expose' : 'expose:' + m.locId + ':' + m.uid,
        label: '揭露' + (loc.name ? '「' + loc.name + '」' : '') + '的' + (minis.length === 1 ? '迷你卡' : '迷你卡 ' + (i + 1)),
        locId: m.locId,
        uid: m.uid
      };
    });
  }

  function parseActions(text) {
    var out = [];
    var s = clean(text);
    var m;
    if ((m = /造成\s*(\d+)\s*点伤害/.exec(s)) && !/每个敌人和每位调查员/.test(s)) out.push({ k: 'damage', n: Number(m[1]) });
    if ((m = /(?:自动)?躲避/.exec(s)) && !/不能.*躲避/.test(s)) out.push({ k: 'evade' });
    if ((m = /击败该?敌人|击败它|将其击败/.exec(s))) out.push({ k: 'defeat' });
    if ((m = /发现[^。]{0,12}?(\d+)\s*个线索/.exec(s))) out.push({ k: 'clue', n: Number(m[1]) });
    if ((m = /获得\s*(\d+)\s*(?:点)?资源/.exec(s))) out.push({ k: 'resources', n: Number(m[1]) });
    if ((m = /抽(?:取)?\s*(\d+)\s*张(?:卡)?牌/.exec(s))) out.push({ k: 'draw', n: Number(m[1]) });
    if ((m = /回复\s*(\d+)\s*点伤害/.exec(s))) out.push({ k: 'heal', what: 'damage', n: Number(m[1]) });
    if ((m = /回复\s*(\d+)\s*点恐惧/.exec(s))) out.push({ k: 'heal', what: 'horror', n: Number(m[1]) });
    if ((m = /治愈[^。]{0,25}?(\d+)\s*点恐惧/.exec(s))) out.push({ k: 'heal', what: 'horror', n: Number(m[1]) });
    if ((m = /(?:增加|放置)(?:总计)?\s*(\d+)\s*(?:个)?(?:充能|秘密|子弹|补给)/.exec(s))) out.push({ k: 'uses', n: Number(m[1]) });
    if (/弃掉[^。]{0,20}(?:支援|资产)/.test(s)) out.push({ k: 'discardAsset', trait: (/\[\[([^\]]+)\]\]/.exec(s) || [])[1] });
    if (/返回[^。]{0,10}手牌/.test(s) && /支援|资产/.test(s)) out.push({ k: 'returnAsset', trait: (/\[\[([^\]]+)\]\]/.exec(s) || [])[1] });
    if ((m = /(?:治愈|治疗)\s*(\d+)\s*点伤害/.exec(s))) out.push({ k: 'heal', what: 'damage', n: Number(m[1]) });
    if ((m = /(?:治愈|治疗)\s*(\d+)\s*点恐惧/.exec(s))) out.push({ k: 'heal', what: 'horror', n: Number(m[1]) });
    if ((m = /弃掉\s*(\d+)\s*张手牌|随机弃掉\s*(\d+)\s*张手牌/.exec(s))) out.push({ k: 'discard', n: Number(m[1] || m[2] || 1) });
    if (!/不能.*移动/.test(s) && /移动到?一个连接地点|移动至一个连接地点/.test(s)) out.push({ k: 'move' });
    if ((m = /加入\s*(\d+)\s*个\[([^\]]+)\]/.exec(s))) out.push({ k: 'bagAdd', n: Number(m[1]), token: m[2] });
    if ((m = /从混乱袋中[^。]{0,20}移除\s*(\d+)\s*个\[([^\]]+)\]/.exec(s))) out.push({ k: 'bagRemove', n: Number(m[1]), token: m[2] });
    if (/将混乱袋中所有的\[curse\]标记换为同等数量的\[bless\]标记/.test(s)) out.push({ k: 'bagSwap', from: 'curse', to: 'bless' });
    if (/附属到/.test(s)) {
      var at = /附属到([^。]{0,32})/.exec(s);
      var where = at ? at[1] : '';
      var tgt = /敌人/.test(where) ? 'enemy'
        : (/支援|卡牌|资产|道具|武器|法术|遗物/.test(where) ? 'asset'
          : (/调查员/.test(where) ? 'investigator' : 'location'));
      out.push({ k: 'attach', target: tgt });
    }
    if ((m = /你所在地点的调查员获得总计\s*(\d+)\s*资源/.exec(s))) out.push({ k: 'teamResources', n: Number(m[1]) });
    if ((m = /你所在地点的调查员抽取总计\s*(\d+)\s*张/.exec(s))) out.push({ k: 'teamDraw', n: Number(m[1]) });
    if ((m = /查找你的弃牌堆[^。]{0,40}牌库顶的?\s*(\d+)\s*张卡牌[^。]{0,30}找出[^。]{0,20}\[\[([^\]]+)\]\][^。]{0,10}卡牌[^。]{0,10}抽取/.exec(s))) {
      out.push({ k: 'searchAny', n: Number(m[1]), traits: [m[2]] });
    }
    if ((m = /查找你牌库顶的?\s*(\d+)\s*张卡牌/.exec(s)) && /支援/.test(s) && /加入(?:你的|自己)?手牌/.test(s)) {
      var traits = [];
      var tm = /\[\[([^\]]+)\]\]/g;
      var tx;
      while ((tx = tm.exec(s))) traits.push(tx[1]);
      out.push({ k: 'searchHand', n: Number(m[1]), traits: traits });
    }
    if ((m = /受到\s*(\d+)\s*点伤害/.exec(s))) out.push({ k: 'self', what: 'damage', n: Number(m[1]) });
    if ((m = /受到\s*(\d+)\s*点恐惧/.exec(s))) out.push({ k: 'self', what: 'horror', n: Number(m[1]) });
    if (/该敌人攻击你|敌人攻击你|它攻击你/.test(s)) out.push({ k: 'attack' });
    if (/与你所在地点(?:的)?(?:任意数量|所有)的敌人交战/.test(s)) out.push({ k: 'engageAll' });
    if (/和每个与你交战的敌人解除交战/.test(s)) out.push({ k: 'disengageAll' });
    if (/和你所在地点的所有敌人解除交战/.test(s)) out.push({ k: 'disengageAll' });
    if (/将你的弃牌堆洗入你的牌库/.test(s)) out.push({ k: 'shuffleDiscard' });
    if (/抽取遭遇牌库顶的一张卡牌|抽取遭遇牌库顶的卡牌/.test(s)) out.push({ k: 'drawEncounter' });
    if ((m = /在当前密谋上放置\s*(\d+)\s*个毁灭标记/.exec(s))) out.push({ k: 'doom', n: Number(m[1]) });
    if ((m = /将\s*(\d+)\s*个线索[^。]{0,10}放到你所在地点/.exec(s))) out.push({ k: 'placeClue', n: Number(m[1]) });
    if ((m = /移除场上任意一张卡牌上的\s*(\d+)\s*个毁灭标记/.exec(s))) out.push({ k: 'removeDoom', n: Number(m[1]) });
    if ((m = /将你(?:的)?弃牌堆中的?\s*(\d+)\s*张\[\[([^\]]+)\]\][^。]{0,12}返回(?:你的)?手牌/.exec(s))) out.push({ k: 'recoverDiscard', n: Number(m[1]), trait: m[2] });
    if ((m = /移动最多\s*(\d+)\s*次/.exec(s))) out.push({ k: 'moveMany', n: Number(m[1]) });
    if (/移动到一个没有敌人的已揭示地点/.test(s)) out.push({ k: 'moveSafe' });
    if ((m = /每控制一张不同职阶的卡牌[^。]{0,10}获得\s*(\d+)\s*资源/.exec(s))) out.push({ k: 'resourcesPerClass', n: Number(m[1]) });
    if (/治愈等于该敌人恐惧值的恐惧/.test(s)) out.push({ k: 'healEnemyHorror' });
    if (/击败与你交战的每个非\[\[精英\]\]敌人/.test(s)) out.push({ k: 'defeatEngaged' });
    if ((m = /治愈[^。]{0,20}总计(?:最多)?\s*(\d+)\s*点(伤害|恐惧)/.exec(s))) out.push({ k: 'healTotal', n: Number(m[1]), what: m[2] === '伤害' ? 'damage' : 'horror' });
    if ((m = /重整你控制的一张(?:\[([^\]]+)\])?支援/.exec(s))) out.push({ k: 'readyAsset', trait: m[1] });
    return out;
  }

  function clauses(text) {
    return clean(text).split(/[。；]/).map(function (x) { return x.trim(); }).filter(Boolean);
  }

  function isCostClause(s) {
    return /作为[^。]{0,20}(?:额外)?费用|额外费用|支付[^。]{0,20}费用|作为打出[^。]{0,20}费用/.test(s);
  }

  function isConditionalClause(s) {
    if (/^[-•·]/.test(s) || /^……/.test(s)) return true;
    return /^(如果你|若|每当|每揭示|每有|每当你|选择|你可以|作为)/.test(s)
      || /如果|若该|每当|每揭示一个|每有/.test(s);
  }

  function costActions(text) {
    var out = [];
    clauses(text).forEach(function (s) {
      if (!isCostClause(s)) return;
      parseActions(s).forEach(function (op) {
        if (op.k === 'bagAdd' || op.k === 'bagRemove') out.push(op);
      });
    });
    return out;
  }

  function isEffectClause(s) {
    return /^(获得|抽取|发现|治愈|治疗|自动躲避|击败|立刻移动|移动|造成|对[^。]{0,25}造成|在混乱袋中|从混乱袋中(?:随机)?揭示|将[^。]{0,40}(?:加入|放置|附属|换为|返回|弃掉|洗入)|查找|附属到|你所在地点的调查员(?:获得|抽取)|受到\s*\d+\s*点|增加|放置\s*\d+\s*个?充能|在你控制(?:一张)?[^。]{0,20}支援上|在你所在地点[^。]{0,20}支援上|与你所在地点(?:的)?(?:任意数量|所有)的?敌人交战|和每个与你交战的敌人解除交战|将你的弃牌堆洗入|抽取遭遇牌库顶|在当前密谋上放置|查找混乱袋|击败与你交战的每个|重整你控制的一张)/.test(s);
  }

  function directActions(text) {
    var out = [];
    var choicePending = false;
    clauses(text).forEach(function (s) {
      if (isCostClause(s)) return;
      if (/^(选择|指定)/.test(s)) { choicePending = true; return; }
      if (choicePending && /^(该|其|这些|所选|上述|如此)/.test(s)) return;
      var base = s.replace(/（[^）]*）|\([^)]*\)/g, '').trim();
      if (!base || isConditionalClause(base)) return;
      base = base.replace(/^在本次行动开始时[，,]?\s*/, '').replace(/^本次[^，。]{0,25}[前时][，,]\s*/, '').trim();
      if (!isEffectClause(base)) return;
      parseActions(base).forEach(function (op) { out.push(op); });
    });
    return out;
  }

  function category(t) {
    if (/查找|检索|搜索/.test(t)) return '检索';
    if (/附属/.test(t)) return '附属';
    if (/绑定/.test(t)) return '绑定';
    if (/混乱袋/.test(t)) return '改袋';
    if (/放置入场|打出|放置/.test(t)) return '放置/打出';
    return '条件/选择';
  }

  function detectAction(t) {
    var m = /^(攻击|调查|躲避)(?:[（(]|。|$)/.exec(t);
    if (!m) return null;
    var type = m[1] === '攻击' ? 'attack' : (m[1] === '调查' ? 'investigate' : 'evade');
    var rep = /不使用\s*\[[a-z]+\][^。]{0,10}改为使用\s*\[(willpower|intellect|agility|combat)\]/i.exec(t);
    var stat = rep ? STAT[rep[1].toLowerCase()] : (type === 'attack' ? 'combat' : (type === 'investigate' ? 'int' : 'agi'));
    return { type: type, stat: stat };
  }

  function splitBranches(t, start) {
    var after = t.slice(start);
    var si = after.search(/如果[^。]{0,15}(?:检定)?成功|(?:检定|技能检定)成功/);
    var fi = after.search(/如果[^。]{0,15}(?:检定)?失败|(?:检定|技能检定)失败/);
    var success = '';
    var failure = '';
    if (si >= 0 && (fi < 0 || si < fi)) success = after.slice(si, fi >= 0 ? fi : after.length);
    if (fi >= 0) failure = after.slice(fi);
    if (si >= 0 && fi >= 0 && fi < si) {
      failure = after.slice(fi, si);
      success = after.slice(si);
    }
    var pre = after.slice(0, Math.min(si >= 0 ? si : after.length, fi >= 0 ? fi : after.length));
    return { pre: directActions(pre), success: parseActions(success), failure: parseActions(failure) };
  }

  function actionMods(t) {
    var head = t.split(/如果|若/)[0];
    var out = { skill: 0, damage: 0, autoSuccess: false, allTargets: false, extra: 0, secondSkill: 0, secondDamage: 0 };
    var sb = /(?:本次(?:攻击|调查|躲避|检定)|你本次(?:攻击|调查|躲避|检定))[^。]{0,16}?\+(\d+)\s*\[(willpower|intellect|agility|combat)\]/i.exec(head);
    if (!sb) sb = /得到技能值\s*\+(\d+)/.exec(head);
    if (sb && !/每/.test(head.slice(0, sb.index))) out.skill = Number(sb[1]);
    var db = /造成\s*\+(\d+)\s*(?:点)?伤害/.exec(head) || /造成伤害\s*\+(\d+)/.exec(head);
    if (db && !/每/.test(head.slice(0, db.index))) out.damage = Number(db[1]);
    out.autoSuccess = /本次攻击自动成功|自动成功并造成|自动成功/.test(head);
    out.allTargets = /自动躲避你所在地点的所有敌人|躲避你所在地点的所有敌人/.test(head);
    if (/再次攻击/.test(t)) {
      out.extra = 1;
      var s2 = /该次攻击[^。]{0,20}得到\s*\+(\d+)\s*\[[a-z]+\]/i.exec(t);
      if (s2) out.secondSkill = Number(s2[1]);
      var d2 = /该次攻击[^。]{0,20}造成\s*\+(\d+)\s*(?:点)?伤害/.exec(t);
      if (d2) out.secondDamage = Number(d2[1]);
    }
    var ne = /非\[\[精英\]\][^。]{0,20}改为造成\s*\+(\d+)/.exec(t);
    if (ne) out.nonEliteDamage = Number(ne[1]);
    var c2 = /控制至少\s*2\s*个线索[^。]{0,20}(?:改为)?(?:造成\s*)?伤害\s*\+(\d+)/.exec(t);
    if (c2) out.clue2Damage = Number(c2[1]);
    var ex = /处于横置状态[^。]{0,20}造成\s*(?:伤害)?\s*\+(\d+)/.exec(t);
    if (ex) out.exhaustedDamage = Number(ex[1]);
    if (/任何已揭示地点的一个敌人|任何已揭示地点的敌人/.test(t)) out.targetMode = 'anyRevealed';
    else if (/连接地点的一个敌人/.test(t)) out.targetMode = 'connection';
    return out;
  }

  function textToOps(t) {
    var ops = [];
    var m;
    function add(op) {
      if (!ops.some(function (x) { return x.k === op.k && x.n === op.n && x.what === op.what; })) ops.push(op);
    }
    if (/每位调查员|所有调查员/.test(t) && (m = /抽取\s*(\d+)\s*张卡牌/.exec(t))) add({ k: 'teamDrawAll', n: Number(m[1]) });
    else if ((m = /抽取\s*(\d+)\s*张卡牌/.exec(t))) add({ k: 'draw', n: Number(m[1]) });
    if ((m = /获得\s*(\d+)\s*(?:点)?资源/.exec(t))) add({ k: 'resources', n: Number(m[1]) });
    if ((m = /发现[^。]{0,24}?(\d+)\s*个线索/.exec(t))) add({ k: 'clue', n: Number(m[1]) });
    if ((m = /治愈[^。]{0,24}?(\d+)\s*点(伤害|恐惧)/.exec(t))) add({ k: 'heal', n: Number(m[1]), what: m[2] === '伤害' ? 'damage' : 'horror' });
    if (/你[^。]{0,20}受到/.test(t) && (m = /受到[^。]{0,10}?(\d+)\s*点(?:直接)?(伤害|恐惧)/.exec(t))) {
      add({ k: 'self', n: Number(m[1]), what: m[2] === '伤害' ? 'damage' : 'horror' });
    }
    if ((m = /取消[^。]{0,40}?最多\s*(\d+)\s*点(伤害|恐惧)/.exec(t))) {
      add({ k: 'cancelCurrent', n: Number(m[1]), what: m[2] === '伤害' ? 'damage' : 'horror' });
    }
    if ((m = /额外\s*(\d+)\s*次行动|进行额外\s*(\d+)\s*个?行动/.exec(t))) {
      add({ k: 'extraActionsNow', n: Number(m[1] || m[2]) || 1 });
    }
    if (/移动到一个连接地点/.test(t)) add({ k: 'move', mode: 'link' });
    if (/移动到任意一个已揭示的地点/.test(t)) add({ k: 'move', mode: 'revealed' });
    if (/自动躲避/.test(t)) add({ k: 'evade' });
    if ((m = /造成\s*(\d+)\s*点伤害/.exec(t)) && !/治愈|取消/.test(t)) add({ k: 'damage', n: Number(m[1]) });
    if ((m = /将你的?\s*(\d+)\s*个线索放到/.exec(t))) add({ k: 'placeOwnClue', n: Number(m[1]) });
    if ((m = /弃掉[^。]{0,20}?(\d+)\s*张手牌/.exec(t))) add({ k: 'discard', n: Number(m[1]) });
    if (/查找[^。]{0,20}牌库[^。]{0,30}(?:抽取|加入手牌|找出)/.test(t)) add({ k: 'searchDeckToHand' });
    if (/重整[^。]{0,16}敌人|所有敌人重整/.test(t)) add({ k: 'readyAllEnemies' });
    if (/弃掉[^。]{0,20}诡计/.test(t)) add({ k: 'discardTreachery' });
    if (/加入胜利区/.test(t)) add({ k: 'addVictory' });
    if (/补满[^。]{0,20}(?:充能|秘密)/.test(t)) add({ k: 'uses', refill: true });
    if (/放置[^。]{0,16}毁灭标记/.test(t)) add({ k: 'doom', n: 1 });
    if (/移除[^。]{0,16}毁灭标记/.test(t)) add({ k: 'removeDoom', n: 1 });
    if ((m = /技能值\+(\d+)/.exec(t))) add({ k: 'nextTestBonus', value: Number(m[1]) });
    if (/跳过[^。]{0,20}遭遇/.test(t)) add({ k: 'skipEncounterStep' });
    if (/取消[^。]{0,30}显现效果|取消该卡牌(?:的)?所有效果/.test(t)) add({ k: 'cancelEncounter' });
    if (/重复调查阶段/.test(t)) add({ k: 'repeatInvestigation' });
    if (/受到[^。]{0,16}创伤/.test(t) && /从游戏中移除|放逐/.test(t)) add({ k: 'trauma', n: 1, what: 'mental' });
    return ops;
  }

  function specialCardOps(id, t) {
    var M = {
      '01010': [{ k: 'effect', effect: 'noEnemyAttack', scope: 'round', nonEliteOnly: true }],
      '01023': [{ k: 'effect', effect: 'noEnemyAttack', scope: 'phase', once: true, nonEliteOnly: false }],
      '03314': [{ k: 'effect', effect: 'noEnemyAttack', scope: 'phase', nonEliteOnly: true }],
      '05324': [{ k: 'effect', effect: 'tokenTreatElder', scope: 'nextTest', consume: 'test' }],
      '60173': [{ k: 'effect', effect: 'testBonus', value: 3, stat: 'int', scope: 'turn' }],
      '60512': [{ k: 'effect', effect: 'skipToken', scope: 'nextTest', consume: 'test' }],
      '60515': [{ k: 'effect', effect: 'testBonus', value: 1, stat: 'all', scope: 'round' }],
      '10017': [{ k: 'moveBodyToEnemy', max: 2 }],
      '10024': [{ k: 'revealTokens', n: 3, extraByBless: true, onNonSymbol: 'bless', onBlessHeal: true }],
      '10026': [{ k: 'playItemAttack' }],
      '10027': [{ k: 'investigatorKit' }],
      '10030': [{ k: 'resolveAssetAction', traits: ['工具', '武器'], choose: true }],
      '60567': [{ k: 'trailPrey' }],
      '60217': [{ k: 'attackWithDiscard', stat: 'int', bonusPer: 1, damagePer: 1, max: 2 }],
      '60266': [{ k: 'attackWithDiscard', stat: 'combat', bonusPer: 2, damagePer: 1, max: 2 }],
      '07154': [{ k: 'callOfTruth' }],
      '08084': [{ k: 'trackPrey' }],
      '08066': [{ k: 'parallelFate' }],
      '08085': [{ k: 'trackPreyClues' }],
      '10037': [{ k: 'meleeFlurry', n: 4 }],
      '10045': [{ k: 'boundInvestigateGrowth', boundId: '10044' }],
      '10047': [{ k: 'investigateShroudOrder' }],
      '10070': [{ k: 'playItemAttack', discount: 1, stat: 'agi' }],
      '10072': [{ k: 'transferResourcesTemp' }],
      '10093': [{ k: 'encounterRevealCurse', n: 5 }],
      '10113': [{ k: 'resolveAssetAction', source: 'discard', traits: ['武器', '工具'] }],
      '11054': [{ k: 'cancelWithResources', max: 3 }],
      '11063': [{ k: 'cancelWithResources', max: 5, give: true }],
      '11076': [{ k: 'transformInvestigator' }],
      '11086': [{ k: 'discardForSkill', trait: '道具', stat: 'agi' }],
      '11087': [{ k: 'discardForSkill', trait: '道具', stat: 'int' }],
      '50008': [{ k: 'weakenEnemyChoice', damage: -1, horror: -1, blank: true }],
      '12052': [{ k: 'trickItem' }],
      '60466': [{ k: 'lureEnemyResources' }],
      '08110': [{ k: 'swapAnyEnemy' }],
      '02022': [{ k: 'shortcutMove' }],
      '08108': [{ k: 'swapNear2' }],
      '60465': [{ k: 'mirrorForm' }],
      '60278': [{ k: 'teamTopPick', n: 3, heal: 2 }],
      '11090': [{ k: 'returnAllCopies' }],
      '12043': [{ k: 'topDrawPick', n: 5, extraAtClues: 3, pick: 3 }],
      '51009': [{ k: 'damageOtherEnemy' }],
      '51005': [{ k: 'chooseAssetUses' }],
      '60161': [{ k: 'bountyAllocation', max: 6 }],
      '09078': [{ k: 'chooseExhaustedOptions' }],
      '11092': [{ k: 'fromDiscardAttack', fightMod: -2, bonusDamage: 1 }],
      '04033': [{ k: 'fromDiscardAttack', fightMod: -1, bonusDamage: 1 }],
      '12066': [{ k: 'chooseOwnAssetDoom', after: [{ k: 'clue', n: 1 }, { k: 'cluesAtRevealed', n: 1 }] }],
      '12051': [{ k: 'searchEncounterChoice', n: 9, fromDiscard: false, engage: false, after: [{ k: 'resourcesFromSearchEnemy' }, { k: 'shuffleEncounter' }] }],
      '11053': [{ k: 'searchEncounterChoice', n: 999, fromDiscard: true, engage: true, after: [{ k: 'exhaustSearchedEnemy' }, { k: 'drawEnemyStats' }] }],
      '01083': [{ k: 'shuffleEvadedEnemy' }],
      '05318': [{ k: 'chooseHandShuffle' }],
      '05319': [{ k: 'chooseOtherHand' }],
      '03310': [{ k: 'disengageAll' }, { k: 'clearThreats' }, { k: 'heal', what: 'horror', n: 2 }, { k: 'heal', what: 'damage', n: 2 }, { k: 'chooseSafeLocation', endTurn: true }],
      '02270': [{ k: 'chooseDiscardAlly', temp: true }],
      '03238': [{ k: 'chooseDiscardAlly', temp: false }],
      '09093': [{ k: 'clearDoomFromCard', area: 'location' }],
      '02267': [{ k: 'clearDoomFromCard', area: 'own' }],
      '02113': [{ k: 'damageOtherEnemy', n: 1 }],
      '52002': [{ k: 'extraTokenChoice' }],
      '53009': [{ k: 'discardTreachery' }],
      '60112': [{ k: 'attackSimple' }],
      '60122': [{ k: 'attackSimple', bonus: 2, damage: 1 }],
      '60420': [{ k: 'cancelOrRepeat' }],
      '05315': [{ k: 'cancelCurrent', n: 2 }, { k: 'resources', n: 2 }],
      '01056': [{ k: 'flipToken' }],
      '01024': [{ k: 'damageArea', n: 3 }],
      '01036': [{ k: 'effect', effect: 'statReplace', source: 'int', stat: 'combat', scope: 'round' }, { k: 'effect', effect: 'statReplace', source: 'int', stat: 'agi', scope: 'round' }],
      '01043': [{ k: 'targetInvestigatorDraw', n: 3 }],
      '01065': [{ k: 'cancelEncounter' }, { k: 'self', what: 'horror', n: 1 }],
      '01068': [{ k: 'weakenEnemy', blank: true }],
      '01080': [{ k: 'nextTestBonus', value: 2 }],
      '01085': [{ k: 'effect', effect: 'skipToken', scope: 'turn' }],
      '03304': [{ k: 'extraTokenChoice' }],
      '03306': [{ k: 'playDiscardCopy' }],
      '03311': [{ k: 'undoAction' }],
      '07154': [{ k: 'moveTowardUnrevealed' }],
      '08084': [{ k: 'trackPrey' }],
      '08066': [{ k: 'parallelFate' }],
      '08085': [{ k: 'trackPreyClues' }],
      '07160': [{ k: 'testTokenManip' }],
      '07161': [{ k: 'testTokenManip' }],
      '02018': [{ k: 'tradeWindow' }],
      '08034': [{ k: 'discardTopOngoing' }],
      '08051': [{ k: 'tradeItem' }],
      '08055': [{ k: 'blackMarket' }],
      '08064': [{ k: 'preventDrawChoice' }],
      '08087': [{ k: 'treatSymbolsZero' }],
      '08112': [{ k: 'flipToken' }],
      '03108': [{ k: 'weakenEnemy', fight: -2, evade: -2, scope: 'turn' }],
      '60118': [{ k: 'duoResources', n: 2 }],
      '02148': [{ k: 'duoDrawResources', draw: 2, resources: 2 }],
      '04200': [{ k: 'retryTest', bonus: 2 }],
      '04202': [{ k: 'testTokenManip' }],
      '05280': [{ k: 'ignoreEffect' }],
      '05281': [{ k: 'statBaseChoice' }],
      '11091': [{ k: 'eventChoice', cardId: '11091', title: '好天气', text: '选择一个技能，所有调查员 +2', options: [{ key: 'will', label: '意志 +2' }, { key: 'int', label: '智力 +2' }, { key: 'combat', label: '战力 +2' }, { key: 'agi', label: '敏捷 +2' }] }],
      '11096': [{ k: 'shortRest' }],
      '02105': [{ k: 'shortRest', amount: 2, only: 'damage' }],
      '03191': [{ k: 'eventChoice', cardId: '03191', targetId: true, title: '逻辑推理', text: '治愈 2 点恐惧或弃掉一张恐怖卡牌', options: [{ key: 'heal', label: '治愈 2 点恐惧' }, { key: 'terror', label: '弃掉一张恐怖卡牌' }] }],
      '60264': [{ k: 'eventChoice', cardId: '60264', targetId: true, title: '精神分析', text: '选择抽取牌库顶的一张，或治愈 2 点恐惧', options: [{ key: 'draw', label: '抽取 1 张揭示的卡牌' }, { key: 'heal', label: '治愈 2 点恐惧' }] }],
      '07109': [{ k: 'pullEnemy' }, { k: 'blessByHorror' }],
      '07308': [{ k: 'balanceRitual' }],
      '07269': [{ k: 'skipEncounterStep' }, { k: 'bagRemove', n: 5, token: 'bless' }],
      '06245': [{ k: 'returnAllCopies' }],
      '03012': [{ k: 'playFromUnder' }],
      '03022': [{ k: 'redirectEncounter' }],
      '03023': [{ k: 'playAssetsDiscount', n: 3, discount: 1 }],
      '03029': [{ k: 'playTempAsset', traits: ['道具'], free: true }],
      '03030': [{ k: 'nextTestBonus', value: 2 }],
      '03033': [{ k: 'playAsset', traits: ['法术', '仪式'], discount: 3 }],
      '03026': [{ k: 'targetSearchTop', n: 6 }],
      '03307': [{ k: 'targetSearchTop', n: 9 }],
      '08061': [{ k: 'healPerSpellSlot', what: 'choice' }],
      '03265': [{ k: 'targetGuidance', actions: 1, requireNotActed: true }],
      '06202': [{ k: 'searchDeckTrait', trait: '法术' }],
      '06205': [{ k: 'dreamSearch' }],
      '60429': [{ k: 'rechargeAssetChoice', mode: 'add' }],
      '60525': [{ k: 'enemyToEncounter', where: 'bottom' }],
      '03263': [{ k: 'searchEncounter', n: 9, engage: true }],
      '02111': [{ k: 'encounterAll' }, { k: 'addVictory' }],
      '02109': [{ k: 'uses', double: true }],
      '08048': [{ k: 'blackjack' }],
      '12011': [{ k: 'searchPlayDeckAsset', traits: ['法术', '道具'], discount: 2 }],
      '07162': [{ k: 'fateReveal' }],
      '03023': [{ k: 'playAssetsDiscount', n: 3, discount: 1 }],
      '03197': [{ k: 'rechargeAssetChoice', mode: 'discard' }],
      '07263': [{ k: 'effect', effect: 'testBonus', value: 3, stat: 'all', scope: 'round' }],
      '60415': [{ k: 'peekEncounterTop', n: 4, shuffleOnSymbol: true }],
      '03034': [{ k: 'starTravel' }],
      '07155': [{ k: 'curseGaze' }],
      '10099': [{ k: 'refillAssetUses' }],
      '07301': [{ k: 'removeDoomChoice' }],
      '05110': [{ k: 'lastClueResources' }],
      '52003': [{ k: 'clueHorrorHeal' }],
      '60129': [{ k: 'blastAtLocation' }],
      '12043': [{ k: 'wildKnowledge' }],
      '10115': [{ k: 'shiftDamageHorror' }],
      '06110': [{ k: 'distributeEncounter' }],
      '04306': [{ k: 'locationShroudMinus', value: 1 }, { k: 'moveClue' }],
      '04312': [{ k: 'evadeWithDiscard' }],
      '04313': [{ k: 'discardTreachery' }],
      '04152': [{ k: 'addUsesTarget', n: 2, uses: '秘密' }],
      '05010': [{ k: 'placeClueHighestShroud' }, { k: 'xpPenalty', n: 2 }],
      '05012': [{ k: 'debtTrauma' }],
      '05014': [{ k: 'cancelEncounter' }, { k: 'shuffleEncounter' }],
      '05018': [{ k: 'blockAgenda' }],
      '05029': [{ k: 'resourceSkillTest' }],
      '05032': [{ k: 'ignoreEffect' }],
      '05033': [{ k: 'cancelOrRepeat' }],
      '05037': [{ k: 'discardForSkill', trait: '道具', stat: 'combat', damage: 1 }],
      '06027': [{ k: 'searchBoundCard' }],
      '06034': [{ k: 'investigateDiscardCount' }],
      '02151': [{ k: 'resign' }],
      '06161': [{ k: 'uses', refill: true, trait: '枪械' }],
      '06165': [{ k: 'recoverDiscardAny', n: 1, maxXp: 0 }],
      '09046': [{ k: 'placeOwnClue', n: 1 }, { k: 'healTarget', what: 'damage', n: 3 }],
      '09028': [{ k: 'targetPlayAlly', discount: 3 }],
      '06034': [{ k: 'investigateDiscardCount' }],
      '04233': [{ k: 'harvestDay' }],
      '08050': [{ k: 'resourcesPerClass', n: 1 }],
      '03155': [{ k: 'statByHorror', stats: ['combat', 'agi'] }],
      '08087': [{ k: 'treatSymbolsZero' }],
      '07230': [{ k: 'purgeCurseByBless' }],
      '99002': [{ k: 'blockAgenda' }],
      '04199': [{ k: 'revealAndSeal', n: 1 }],
      '08112': [{ k: 'flipToken' }],
      '60164': [{ k: 'moveThenHeal', what: 'damage', n: 2 }],
      '60174': [{ k: 'moveThenHeal', what: 'damage', n: 3 }],
      '04032': [{ k: 'revealChoice', n: 5 }],
      '07008': [{ k: 'returnUnderCards' }],
      '07010': [{ k: 'disengageAll' }, { k: 'noEngageNoDamage' }],
      '04104': [{ k: 'attackSimple', targetConnection: true }],
      '04110': [{ k: 'cancelToken' }],
      '04111': [{ k: 'cancelCurrent', n: 4 }],
      '06156': [{ k: 'attach', target: 'self' }],
      '06160': [{ k: 'addVictory' }, { k: 'endTurn' }],
      '09012': [{ k: 'resolveAssetAction', doomCost: 1 }],
      '09013': [{ k: 'addStatToTest', stat: 'will' }],
      '09039': [{ k: 'playAssetsDiscount', n: 4, discount: 1 }],
      '09047': [{ k: 'topSixClueDraw' }],
      '09052': [{ k: 'attach', target: 'enemy' }],
      '09060': [{ k: 'searchTopTrait' }],
      '09061': [{ k: 'extraActionsNow', n: 1 }],
      '09069': [{ k: 'evadeAttack' }],
      '09086': [{ k: 'drawSpellSlots' }, { k: 'discard', n: 1 }],
      '09087': [{ k: 'damageEmptySpellSlots' }],
      '09095': [{ k: 'playAsset', traits: ['法术', '仪式'], discount: 3, source: 'discard' }],
      '09105': [{ k: 'attackSimple', auto: true }],
      '09106': [{ k: 'chooseTwoStats', cardId: '09106' }],
      '09107': [{ k: 'enemyOrDisengageChoice', cardId: '09107' }],
      '09108': [{ k: 'investigateSimple', auto: true }, { k: 'clue', n: 1 }],
      '09109': [{ k: 'actionOrLoseActionChoice', cardId: '09109' }],
      '09110': [{ k: 'extraByFailures' }],
      '09115': [{ k: 'revealDecksThree' }],
      '09118': [{ k: 'doomChoice', cardId: '09118' }],
      '09121': [{ k: 'customCheck' }],
      '09125': [{ k: 'turnEndPenalty', what: 'horror' }],
      '09126': [{ k: 'turnEndPenalty', what: 'damage' }],
      '09128': [{ k: 'handCondition' }],
      '05110': [{ k: 'lastClueResources' }],
      '10115': [{ k: 'shiftDamageHorror' }],
      '03150': [{ k: 'cancelEncounter' }, { k: 'placeOwnClue', n: 1 }],
      '03155': [{ k: 'statByHorror', stats: ['combat', 'agi'] }],
      '03156': [{ k: 'cancelEncounter' }],
      '03157': [{ k: 'cancelCurrent', n: 10 }],
      '05229': [{ k: 'moveEnemiesNearby' }],
      '05231': [{ k: 'resolveAssetAction' }],
      '05237': [{ k: 'cancelDoom' }],
      '02266': [{ k: 'extraActionsNow', n: 3 }],
      '02008': [{ k: 'drawByClues', max: 5 }],
      '02225': [{ k: 'healByEnemyHorror' }],
      '02261': [{ k: 'cancelCurrent', n: 5 }, { k: 'resources', n: 5 }],
      '06284': [{ k: 'setResourcesHand5' }],
      '05156': [{ k: 'extraActionsNow', n: 1 }],
      '60524': [{ k: 'cluesNearby', n: 2 }],
      '10129': [{ k: 'extraActionsNextTurn', n: 2 }],
      '50002': [{ k: 'damageArea', n: 3 }],
      '60463': [{ k: 'self', what: 'damage', n: 1 }, { k: 'playAsset', traits: ['法术', '仪式'], discount: 3, spendAction: false }],
      '10086': [{ k: 'attach', target: 'enemy' }],
      '10087': [{ k: 'attach', target: 'enemy' }],
      '10088': [{ k: 'attach', target: 'enemy' }],
      '10089': [{ k: 'attach', target: 'enemy' }],
      '10090': [{ k: 'attach', target: 'enemy' }],
      '10078': [{ k: 'cluesNearby', n: 2 }, { k: 'flag', name: 'negotiated', value: false }],
      '54010': [{ k: 'eventChoice', cardId: '54010', title: '勇闯火线', text: '选择基础值设定方式', options: [
        { key: 'all5', label: '所有技能基础值设为 5' }, { key: 'will7', label: '意志基础值设为 7' }, { key: 'int7', label: '智力基础值设为 7' }, { key: 'combat7', label: '战力基础值设为 7' }, { key: 'agi7', label: '敏捷基础值设为 7' }
      ] }],
      '98005': [{ k: 'eventChoice', cardId: '98005', title: '疑云未消', text: '选择放置线索或发现线索', options: [
        { key: 'place', label: '将 1 个线索放到所在地点' }, { key: 'discover', label: '从所在地点发现 1 个线索' }
      ] }],
      '11106': [{ k: 'eventChoice', cardId: '11106', title: '纯粹觉醒', text: '选择两项结算', options: [
        { key: 'draw_clue', label: '抽 2 张 + 发现 1 线索' }, { key: 'draw_dmg', label: '抽 2 张 + 治愈 1 伤害' }, { key: 'draw_hor', label: '抽 2 张 + 治愈 1 恐惧' }, { key: 'clue_dmg', label: '发现 1 线索 + 治愈 1 伤害' }, { key: 'clue_hor', label: '发现 1 线索 + 治愈 1 恐惧' }, { key: 'dmg_hor', label: '治愈 1 伤害 + 治愈 1 恐惧' }
      ] }]
    };
    return M[id] || null;
  }

  function advancedScript(t, id) {
    var ops = [];
    var m;
    if (/将你所有技能的基础值设为5/.test(t)) {
      return {
        batch: category(t), partial: true,
        ops: [{
          k: 'eventChoice', cardId: '54010',
          title: '勇闯火线', text: '选择基础值设定方式',
          options: [
            { key: 'all5', label: '所有技能基础值设为 5' },
            { key: 'will7', label: '意志基础值设为 7' },
            { key: 'int7', label: '智力基础值设为 7' },
            { key: 'combat7', label: '战力基础值设为 7' },
            { key: 'agi7', label: '敏捷基础值设为 7' }
          ]
        }]
      };
    }
    if (/被攻击敌人本次攻击得到-2攻击值/i.test(t)) {
      return { batch: category(t), partial: true, action: { type: 'attack', stat: 'combat' }, mods: { fightMod: -2 }, pre: [] };
    }
    if (/被攻击敌人本次攻击得到-1攻击值/i.test(t)) {
      return { batch: category(t), partial: true, action: { type: 'attack', stat: 'combat' }, mods: { fightMod: -1 }, pre: [] };
    }
    if (/本次攻击不使用\[combat\]，改为使用\[willpower\][\s\S]{0,40}\+2\[willpower\][\s\S]{0,20}造成\+2伤害/i.test(t)) {
      return { batch: category(t), partial: true, action: { type: 'attack', stat: 'will' }, mods: { skill: 2, damage: 2 }, pre: [{ k: 'self', what: 'damage', n: 2 }] };
    }
    if (/受到最多3点伤害[\s\S]{0,90}支付本卡牌费用时你每受到一点伤害/i.test(t)) {
      return { batch: category(t), partial: true, action: { type: 'attack', stat: 'will' }, mods: { skill: 3, damage: 3 }, pre: [{ k: 'self', what: 'damage', n: 3 }] };
    }
    if (/该调查员本次检定得到技能值\+3[\s\S]{0,20}该调查员抽取1张卡牌/.test(t)) {
      ops.push({ k: 'nextTestBonus', value: 3, target: 'investigator' }, { k: 'targetInvestigatorDraw', n: 1 });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/该次检定你得到技能值\+2/.test(t)) {
      ops.push({ k: 'nextTestBonus', value: 2 });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/所选敌人得到-1伤害值和-1恐惧值/.test(t)) {
      ops.push({ k: 'weakenEnemy', damage: -1, horror: -1, blank: true });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/将你的1个线索放到你所在地点[\s\S]{0,40}治愈你所在地点一位调查员或一个\[\[盟友\]\]支援的3点伤害/.test(t)) {
      ops.push({ k: 'placeOwnClue', n: 1 }, { k: 'heal', what: 'damage', n: 3 });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/选择你手牌中一张\[\[法术\]\]或\[\[守护\]\]支援[\s\S]{0,30}放置入场/.test(t)) {
      ops.push({ k: 'playTempAsset', traits: ['法术', '守护'], free: true, scope: 'round' });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/朝着该敌人移动2次/.test(t)) {
      ops.push({ k: 'trackEnemy', clues: /发现你以此效果进入的每个地点的1个线索/.test(t) });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/找出一张\[\[武器\]\]支援[\s\S]{0,30}加入自己手牌或打出/.test(t)) {
      ops.push({ k: 'targetSearchAsset', trait: '武器', n: 9 });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/将你手牌中的一张\[\[盟友\]\]支援放置入场[\s\S]{0,40}回合结束时[\s\S]{0,36}返回你手牌/.test(t)) {
      ops.push({ k: 'playTempAlly', free: true });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/查找遭遇牌库顶9张卡牌，找出一个非\[\[精英\]\]敌人[\s\S]{0,40}与你交战[\s\S]{0,40}发现你所在地点的1个线索并获得X资源/.test(t)) {
      ops.push({ k: 'searchEncounter', n: 9, engage: true }, { k: 'clue', n: 1 }, { k: 'resourcesFromSearchEnemy' });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/将该支援从游戏中移除，并获得等于其费用的资源/.test(t)) {
      ops.push({ k: 'scrapItem' });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/你本回合每执行一个行动[\s\S]{0,20}获得1资源/.test(t)) {
      ops.push({ k: 'harvestDay' });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/弃掉你控制的一张\[mystic\]支援卡牌[\s\S]{0,40}抽取3张卡牌或获得3资源/.test(t)) {
      ops.push({ k: 'discardFactionAsset', faction: 'mystic' }, { k: 'draw', n: 3 });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/发现你所在地点和连接地点的总计2个线索/.test(t)) {
      ops.push({ k: 'cluesNearby', n: 2 });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/你所在地点每有一个横置的非蜂拥敌人[\s\S]{0,50}选择一个不同的选项/.test(t)) {
      ops.push({ k: 'exhaustedEnemyCycle' });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/将1个线索[\s\S]{0,30}放到你所在地点，或是从你所在地点发现1个线索/.test(t)) {
      ops.push({
        k: 'eventChoice', cardId: '98005', title: '疑云未消', text: '选择放置线索或发现线索',
        options: [
          { key: 'place', label: '将 1 个线索放到所在地点' },
          { key: 'discover', label: '从所在地点发现 1 个线索' }
        ]
      });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/将你手牌中任意数量的非弱点卡牌洗入你的牌库[\s\S]{0,40}直至手牌数量达到上限/.test(t)) {
      ops.push({ k: 'refreshHand' });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/一个非弱点、非\[\[精英\]\]敌人被躲避后[\s\S]{0,30}混洗入遭遇牌库/.test(t)) {
      ops.push({ k: 'shuffleEvadedEnemy' });
      return { batch: category(t), ops: ops, partial: true, requires: { kind: 'evadedEnemy' } };
    }
    if (/查找遭遇牌库顶9张卡牌[\s\S]{0,40}找出一个非\[\[精英\]\]敌人[\s\S]{0,40}获得等于该敌人印刷生命值的资源[\s\S]{0,20}混洗遭遇牌库/.test(t)) {
      ops.push({ k: 'searchEncounter', n: 9, fallbackDraw: false }, { k: 'resourcesFromSearchEnemy' }, { k: 'shuffleEncounter' });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/在你控制的一张玩家卡牌上放置1个毁灭标记[\s\S]{0,50}发现你所在地点的1个线索和另一个已揭示地点的1个线索/.test(t)) {
      ops.push({ k: 'doomOnOwnAsset' }, { k: 'clue', n: 1 }, { k: 'cluesAtRevealed', n: 1 });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/你每有1个线索[\s\S]{0,10}最多3个[\s\S]{0,40}治愈你所在地点的一位调查员的2点恐惧/.test(t)) {
      ops.push({ k: 'healByClues', max: 3, factor: 2, what: 'horror' });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/你所在地点的一个敌人被击败后打出[\s\S]{0,60}获得总计X资源[\s\S]{0,30}最多为6/.test(t)) {
      ops.push({ k: 'bountyResources', max: 6 });
      return { batch: category(t), ops: ops, partial: true, requires: { kind: 'defeatedEnemy' } };
    }
    if (/受到1点伤害[\s\S]{0,40}从你手牌打出一张\[\[法术\]\]或\[\[仪式\]\]支援，其费用减3/.test(t)) {
      ops.push({ k: 'self', what: 'damage', n: 1 }, { k: 'playAsset', source: 'hand', traits: ['法术', '仪式'], discount: 3 });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/本次检定的难度等于该敌人的剩余生命值[\s\S]{0,60}将该敌人混洗入遭遇牌库/.test(t)) {
      ops.push({ k: 'negotiateEnemy', bonus: 2 });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/以任意顺序选择并结算以下两项[\s\S]{0,240}治愈1点恐惧/.test(t)) {
      ops.push({
        k: 'eventChoice', cardId: '11106', title: '纯粹觉醒', text: '选择两项结算',
        options: [
          { key: 'draw_clue', label: '抽 2 张 + 发现 1 线索' },
          { key: 'draw_dmg', label: '抽 2 张 + 治愈 1 伤害' },
          { key: 'draw_hor', label: '抽 2 张 + 治愈 1 恐惧' },
          { key: 'clue_dmg', label: '发现 1 线索 + 治愈 1 伤害' },
          { key: 'clue_hor', label: '发现 1 线索 + 治愈 1 恐惧' },
          { key: 'dmg_hor', label: '治愈 1 伤害 + 治愈 1 恐惧' }
        ]
      });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/查找遭遇牌库和遭遇弃牌堆，找出一个非\[\[精英\]\]敌人并将其以横置状态生成，与你交战[\s\S]{0,40}数量等于该敌人的伤害值与恐惧值之和/.test(t)) {
      ops.push({ k: 'searchEncounter', n: 999, engage: true, fallbackDraw: false }, { k: 'exhaustSearchedEnemy' }, { k: 'drawEnemyStats' });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/当密谋因达到其毁灭阈值而将要推进时打出[\s\S]{0,60}直到本阶段结束，密谋不能因达到其毁灭阈值而推进/.test(t)) {
      ops.push({ k: 'blockAgenda' });
      return { batch: category(t), ops: ops, partial: true, requires: { kind: 'agendaThreshold' } };
    }

    if (/所附属的敌人不能攻击/.test(t)) {
      return { batch: '绑定', ops: [{ k: 'attach', target: 'enemy' }], partial: true };
    }
    if (/在所附属敌人被击败时：获得等于其印刷生命值的资源\(最多5\)/.test(t)) {
      return { batch: '绑定', ops: [{ k: 'attach', target: 'enemy' }], partial: true };
    }
    if (/所附属敌人得到-1攻击值和-1躲避值/.test(t)) {
      return { batch: '绑定', ops: [{ k: 'attach', target: 'enemy' }], partial: true };
    }
    if (/当一轮结束时：所附属敌人受到1点伤害/.test(t)) {
      return { batch: '绑定', ops: [{ k: 'attach', target: 'enemy' }], partial: true };
    }
    if (/所附属敌人不能移动/.test(t)) {
      return { batch: '绑定', ops: [{ k: 'attach', target: 'enemy' }], partial: true };
    }
    if (/最多2点伤害和\/或恐惧作为伤害移动到该敌人上/.test(t)) {
      ops.push({ k: 'moveBodyToEnemy', max: 2 });
      return { batch: category(t), ops: ops, partial: true, requires: { kind: 'engagedNonElite' } };
    }
    if (/对于你所在地点和所有连接地点的每个敌人[\s\S]{0,60}自动躲避它[\s\S]{0,30}造成1点伤害/.test(t)) {
      ops.push({ k: 'enemyAreaChoice' });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/最多5点伤害和\/或恐惧移动到你所在地点的调查员控制的支援上[\s\S]{0,80}每有一个支援被此效果击败，抽取1张卡牌/.test(t)) {
      ops.push({ k: 'moveBodyToAssets', max: 5, drawPerDefeated: 1 });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/在你下个回合期间[\s\S]{0,30}额外两次行动/.test(t)) {
      ops.push({ k: 'extraActionsNextTurn', n: 2 });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/将好天气放置入场，位于密谋牌库旁，并选择一个技能[\s\S]{0,60}每位调查员得到所选技能值\+2/.test(t)) {
      ops.push({
        k: 'eventChoice', cardId: '11091', title: '好天气', text: '选择一个技能，所有调查员 +2',
        options: [
          { key: 'will', label: '意志 +2' },
          { key: 'int', label: '智力 +2' },
          { key: 'combat', label: '战力 +2' },
          { key: 'agi', label: '敏捷 +2' }
        ]
      });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/治愈你所在地点的一位调查员或一个\[\[盟友\]\]支援1点伤害或1点恐惧/.test(t)) {
      ops.push({
        k: 'eventChoice', cardId: '11096', title: '短休', text: '选择治愈伤害或恐惧',
        options: [
          { key: 'damage', label: '治愈 1 点伤害' },
          { key: 'horror', label: '治愈 1 点恐惧' }
        ]
      });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/选择一个地点[\s\S]{0,30}将所选地点的每个非\[\[精英\]\]敌人放在一边[\s\S]{0,50}在一轮结束时[\s\S]{0,30}放回所选地点/.test(t)) {
      ops.push({ k: 'setAsideNonElite' });
      return { batch: category(t), ops: ops, partial: true };
    }

    if (/将所选敌人的印刷文本框视为如同空白/.test(t)) {
      ops.push({ k: 'weakenEnemy', blank: true });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/揭示其牌库顶3张卡牌[\s\S]{0,40}可以选择抽取1张揭示的卡牌/.test(t)) {
      ops.push({
        k: 'eventChoice', cardId: '60264', targetId: true,
        title: '精神分析', text: '选择抽取牌库顶的一张，或治愈 2 点恐惧',
        options: [
          { key: 'draw', label: '抽取 1 张揭示的卡牌' },
          { key: 'heal', label: '治愈 2 点恐惧' }
        ]
      });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/每位调查员依次揭示其牌库顶3张卡牌，从中抽取1张[^。]{0,30}治愈2点恐惧/.test(t)) {
      ops.push({ k: 'topDraw', n: 3, team: true, heal: 2 });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/该调查员在本轮自己回合期间得到每项技能\+1，且可以进行额外一次行动/.test(t)) {
      ops.push({ k: 'targetGuidance', statBonus: 1, actions: 1 });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/该调查员可以在本轮自己回合期间进行额外一次行动/.test(t)) {
      ops.push({ k: 'targetGuidance', actions: 1 });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/该调查员可以从手牌免费打出一张\[\[盟友\]\]支援/.test(t)) {
      ops.push({ k: 'targetPlayAlly', free: true });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/该调查员可以从手牌打出一张\[\[盟友\]\]支援，其费用-3/.test(t)) {
      ops.push({ k: 'targetPlayAlly', discount: 3 });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/选择你所在地点或连接地点的一个非\[\[精英\]\]敌人[\s\S]{0,60}移动到你所在地点，与其交战，并攻击/.test(t)) {
      return { batch: category(t), partial: true, action: { type: 'attack', stat: 'combat' }, mods: { targetMode: 'nearby' }, pre: [{ k: 'pullEnemy' }] };
    }
    if (/选择一个最多2个地点远的非\[\[精英\]\]敌人[\s\S]{0,60}移动到你所在地点，与其交战，并攻击/.test(t)) {
      return { batch: category(t), partial: true, action: { type: 'attack', stat: 'combat' }, mods: { targetMode: 'within2' }, pre: [{ k: 'pullEnemy' }] };
    }
    if (/将该敌人移动到你的地点，你与其交战，并获得等于其伤害\/恐惧值之和的资源/.test(t)) {
      ops.push({ k: 'pullEnemy' }, { k: 'resourcesFromEnemy' });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/与该敌人交换位置/.test(t)) {
      ops.push({ k: 'swapWithEnemy', mode: /不超过2/.test(t) ? 'nearby2' : 'anyRevealed' });
      return { batch: category(t), ops: ops, partial: true };
    }
    if (/将该敌人放到遭遇牌库底/.test(t)) {
      ops.push({ k: 'enemyToEncounter', where: 'bottom' });
      return { batch: category(t), ops: ops, partial: true, requires: { kind: 'failedEvade', margin: 3 } };
    }
    if (/将该敌人放到遭遇牌库顶/.test(t)) {
      ops.push({ k: 'enemyToEncounter', where: 'top' });
      return { batch: category(t), ops: ops, partial: true, requires: { kind: 'failedEvade', margin: 2 } };
    }
    if (/直到本(?:轮|回合)结束[^。]{0,40}非\[\[精英\]\]敌人不能攻击你/.test(t)) {
      ops.push({ k: 'effect', effect: 'noEnemyAttack', scope: 'round', nonEliteOnly: true });
    }
    if (/直到本阶段结束[^。]{0,60}改为攻击你/.test(t)) {
      ops.push({ k: 'effect', effect: 'redirectAttacks', scope: 'phase' });
    }
    if ((m = /直到本轮结束[^。]{0,10}用你的?\[([a-z]+)\]代替你的?\[([a-z]+)\]和\[([a-z]+)\]/.exec(t))) {
      ops.push({ k: 'effect', effect: 'statReplace', source: STAT[m[1].toLowerCase()], stat: 'combat', scope: 'round' });
      ops.push({ k: 'effect', effect: 'statReplace', source: STAT[m[1].toLowerCase()], stat: 'agi', scope: 'round' });
    }
    if ((m = /直到你的回合结束[^。]{0,30}(?:得到技能值\+(\d+)|得到\+(\d+)\[([a-z]+)\])/.exec(t))) {
      var val = Number(m[1] || m[2] || 1);
      var stat = m[3] ? STAT[m[3].toLowerCase()] : (/(调查|谈判)/.test(t) ? 'int' : null);
      ops.push({ k: 'effect', effect: 'testBonus', value: val, stat: stat, scope: 'turn' });
    }
    if (/本回合[^。]{0,25}下一次技能检定[^。]{0,10}不揭示混乱标记/.test(t)) {
      ops.push({ k: 'effect', effect: 'skipToken', scope: 'nextTest', consume: 'test' });
    } else if (/所有技能检定都不揭示混乱标记[^。]{0,20}直到你回合结束/.test(t)) {
      ops.push({ k: 'effect', effect: 'skipToken', scope: 'turn' });
    }
    if ((m = /(?:本回合|本轮)[^。]{0,30}下一次[^。]{0,10}技能检定[^。]{0,10}(?:得到技能值)?\+(\d+)/.exec(t))) {
      ops.push({ k: 'effect', effect: 'testBonus', value: Number(m[1]), scope: 'nextTest', consume: 'test' });
    }
    if (/取消该次攻击|取消这次攻击/.test(t)) {
      ops.push({ k: 'effect', effect: 'noEnemyAttack', scope: 'phase', once: true, nonEliteOnly: false });
    }
    if (/改为你与[^。]{0,20}敌人交战并对你结算它的攻击/.test(t)) {
      ops.push({ k: 'effect', effect: 'redirectAttacks', scope: 'phase', once: true });
    }
    if (/改为你本次技能检定成功且等于难度/.test(t)) {
      ops.push({ k: 'effect', effect: 'autoSuccess', scope: 'nextTest', consume: 'test' });
    }
    if (/取消该标记[^。]{0,25}(?:视作|当作)\[elder_sign\]/.test(t)) {
      ops.push({ k: 'effect', effect: 'tokenTreatElder', scope: 'nextTest', consume: 'test' });
    }
    if (((m = /从混乱袋中?随机揭示\s*(\d+|[一二两三四五六七八九十])\s*个(?:混乱)?标记/.exec(t)) || (m = /从混乱袋[^。]{0,12}随机揭示\s*(\d+|[一二两三四五六七八九十])\s*个(?:混乱)?标记/.exec(t))) && !/封印/.test(t)) {
      var revealOp = { k: 'revealTokens', n: numText(m[1]) };
      if (/每揭示一个非符号标记[^。]{0,20}加入\s*\d+\s*个\[bless\]/.test(t)) revealOp.onNonSymbol = 'bless';
      if (/每揭示一个\[bless\]标记[^。]{0,40}治愈[^。]{0,40}(\d+)\s*点恐惧/.test(t)) revealOp.onBlessHeal = true;
      var branchRe = /如果[^。]{0,25}\[skull\][^。]{0,80}符号[，,]([^。]+)[。；]?(?:否则[，,]?([^。]+))?/.exec(t);
      if (branchRe) {
        var symMap = { auto_fail: 'auto', elder_sign: 'elder' };
        var symTokens = [];
        var symRe = /\[([a-z_]+)\]/g;
        var sx;
        while ((sx = symRe.exec(branchRe[0]))) symTokens.push(symMap[sx[1]] || sx[1]);
        revealOp.branch = {
          symbols: symTokens,
          symbol: parseActions(branchRe[1]),
          other: branchRe[2] ? parseActions(branchRe[2]) : []
        };
      }
      ops.push(revealOp);
    } else if (/直到揭示了?\[curse\][^。]{0,20}\[bless\]/.test(t)) {
      ops.push({ k: 'revealTokens', untilSymbol: true, max: 8 });
    }
    if (/造成总计等于揭示的\[curse\]和\[auto_fail\]标记数量之和/.test(t)) {
      ops.push({ k: 'damageByTokens', symbols: ['curse', 'auto'], bonus: 1 });
    }
    if (/从混乱袋中?随机揭示一个混乱标记[^。]{0,12}(?:并将其)?封印/.test(t)) {
      ops.push({ k: 'revealAndSeal', n: 1 });
    }
    if ((m = /查找遭遇牌库顶\s*(\d+)\s*张卡牌[^。]{0,30}找出一个敌人/.exec(t))) {
      ops.push({ k: 'searchEncounter', n: Number(m[1]), engage: /与你交战/.test(t) });
    } else if (/从遭遇牌库中查找一个敌人/.test(t)) {
      ops.push({ k: 'searchEncounter', n: 9, engage: /与你交战/.test(t) });
    }
    if ((m = /从你手牌中?打出[^。]{0,30}\[\[([^\]]+)\]\]支援[^。]{0,20}费用(?:降低|减少)\s*([0-9X]+)/.exec(t))) {
      ops.push({ k: 'playAsset', source: 'hand', trait: m[1], discount: m[2] === 'X' ? 0 : Number(m[2]) });
    }
    if ((m = /查找你的绑定卡牌[^。]{0,10}找出([^，。]+)[^。]{0,10}放置入场/.exec(t))) {
      ops.push({ k: 'playAsset', source: 'collection', cardName: m[1].trim(), free: true, spendAction: false });
    }
    if ((m = /将([^。]{0,20})返回(?:其所有者|你的)?手牌/.exec(t)) && /支援/.test(t)) {
      ops.push({ k: 'returnAsset' });
    }
    if (/对其造成伤害[^。]{0,10}等于其自身的伤害/.test(t)) {
      ops.push({ k: 'enemySelfDamage' });
    }
    if ((m = /每个敌人和每位调查员各造成\s*(\d+)\s*点伤害/.exec(t))) {
      ops.push({ k: 'damageArea', n: Number(m[1]) });
    }
    if ((m = /抽取X张卡牌[^。]{0,20}线索数[^。]{0,12}(?:最多为?|最多)?\s*(\d+)/.exec(t))) {
      ops.push({ k: 'drawByClues', max: Number(m[1]) });
    }
    if ((m = /查找混乱袋[^。]{0,20}找出X个\[curse\][^。]{0,20}返回供应堆/.exec(t)) && /X为混乱袋中\[bless\]标记的数量/.test(t)) {
      ops.push({ k: 'purgeCurseByBless' });
    }
    if (/在你控制的一张支援上放置\s*2\s*(?:子弹|补给)[^。]{0,10}抽取1张卡牌/.test(t)) {
      ops.push({ k: 'uses', n: 2 }, { k: 'draw', n: 1 });
    }
    if (/在该支援上放置\s*2\s*(?:子弹|补给)[^。]{0,10}抽取1张卡牌/.test(t)) {
      ops.push({ k: 'uses', n: 2 }, { k: 'draw', n: 1 });
    }
    if ((m = /每以此方式与一个敌人交战[^。]{0,10}抽取\s*(\d+)\s*张卡牌/.exec(t))) {
      ops.push({ k: 'drawPerEngaged', n: Number(m[1]) });
    }
    if ((m = /移动。本次移动后，治愈\s*(\d+)\s*点伤害/.exec(t))) {
      ops.push({ k: 'move' }, { k: 'heal', what: 'damage', n: Number(m[1]) });
    }
    if ((m = /(?:本轮接下来的时间里|直到本轮结束)[^。]{0,20}每项技能值\+(\d+)/.exec(t))) {
      ops.push({ k: 'effect', effect: 'testBonus', value: Number(m[1]), stat: 'all', scope: 'round' });
    }
    if (/取消本阶段所有非\[\[精英\]\]敌人对你的攻击/.test(t)) {
      ops.push({ k: 'effect', effect: 'noEnemyAttack', scope: 'phase', nonEliteOnly: true });
    }
    if ((m = /每控制一张不同职阶的卡牌[^。]{0,10}获得\s*(\d+)\s*资源/.exec(t))) {
      ops.push({ k: 'resourcesPerClass', n: Number(m[1]) });
    }
    if ((m = /每有(?:一个|1个)法术槽位有支援[^。]{0,12}治愈1点(伤害|恐惧)/.exec(t))) {
      ops.push({ k: 'healPerSpellSlot', what: m[1] === '伤害' ? 'damage' : 'horror' });
    }
    if ((m = /移除[^。]{0,25}所有的毁灭标记/.exec(t))) {
      ops.push({ k: 'clearDoom' });
    }
    if ((m = /选择你所在地点(?:的)?(?:一|1)位调查员[^。]{0,20}(?:。|，)?治愈(?:该调查员[^。]{0,30})?(\d+)\s*点(伤害|恐惧)/.exec(t))) {
      ops.push({ k: 'targetInvestigatorHeal', n: Number(m[1]), what: m[2] === '伤害' ? 'damage' : 'horror' });
    }
    if ((m = /你和该调查员都抽取\s*(\d+)\s*张卡牌/.exec(t))) {
      ops.push({ k: 'teamEachDraw', n: Number(m[1]) });
    }
    if ((m = /你和该调查员[^。]{0,16}获得\s*(\d+)\s*资源/.exec(t))) {
      ops.push({ k: 'teamEachResources', n: Number(m[1]) });
    }
    if (/子弹标记数量少于其“使用\(X\)”中的X/.test(t)) {
      ops.push({ k: 'uses', refill: true, trait: '枪械' });
    }
    if (/最后子弹的攻击或效果结束时/.test(t)) {
      ops.push({ k: 'uses', n: 1, trait: '枪械' }, { k: 'effect', effect: 'testBonus', value: 3, scope: 'nextTest', consume: 'test' });
    }
    if (/弃牌堆中一张等级0的卡牌/.test(t)) {
      ops.push({ k: 'recoverDiscardAny', n: 1, maxXp: 0 });
    }
    if (/选择任意玩家弃牌堆[^。]{0,20}\[\[盟友\]\]支援/.test(t)) {
      ops.push({ k: 'playAsset', source: 'discard', trait: '盟友', free: true, spendAction: false });
    }
    if (/该支援上的子弹或补给标记数量翻倍/.test(t) && !/放置\s*2\s*(?:子弹|补给)/.test(t)) {
      ops.push({ k: 'uses', double: true });
    }
    if (/和与你交战的每个敌人解除交战[^。]{0,30}治愈2点恐惧和2点伤害/.test(t)) {
      ops.push({ k: 'disengageAll' }, { k: 'clearThreats' }, { k: 'heal', what: 'horror', n: 2 }, { k: 'heal', what: 'damage', n: 2 }, { k: 'moveSafe' });
    }
    if ((m = /抽取遭遇牌库顶的?一张卡牌[^。]{0,10}。?然后[^。]{0,10}发现[^。]{0,10}(\d+)\s*个线索/.exec(t))) {
      ops.push({ k: 'drawEncounter' }, { k: 'clue', n: Number(m[1]) });
    }
    if ((m = /选择你所在地点(?:的)?(?:另)?一位调查员[^。]{0,15}。?该调查员抽取\s*(\d+)\s*张卡牌/.exec(t))) {
      ops.push({ k: 'targetInvestigatorDraw', n: Number(m[1]) });
    }
    if ((m = /选择你所在地点(?:的)?(?:另)?一位调查员[^。]{0,15}。?该调查员治愈\s*(\d+)\s*点(伤害|恐惧)/.exec(t))) {
      ops.push({ k: 'targetInvestigatorHeal', n: Number(m[1]), what: m[2] === '伤害' ? 'damage' : 'horror' });
    }
    if (!ops.length) {
      var special = specialCardOps(id, t);
      if (special && special.length) return { batch: category(t), ops: special, partial: true };
      var textOps = textToOps(t);
      if (textOps.length) return { batch: category(t), ops: textOps, partial: true };
      return null;
    }
    return { batch: category(t), ops: ops, partial: true };
  }

  function compile(text, id) {
    var t = clean(text);
    var FORCED = ['01010', '01023', '03314', '05324', '60173', '60512', '60515', '60161', '12066', '12051', '11053', '01083', '05318', '09078', '11092', '04033', '05319', '03310', '51005', '02270', '03238', '09093', '02267', '01024', '01036', '01043', '01056', '01065', '01080', '01085', '10017', '10024', '10026', '10045', '10047', '10070', '10072', '53001', '01068', '02008', '04110', '04111', '03157', '02261', '02266', '03108', '60118', '02148', '06284', '04313', '53009', '06161', '06165', '09046', '04152', '60164', '60174', '11090', '06245', '09028', '06034', '04233', '08050', '03155', '08087', '07230', '05018', '99002', '04199', '08112', '11106', '98005', '54010', '05156', '02225', '03033', '60524', '10129', '50002', '60463', '10086', '10087', '10088', '10089', '10090', '10078', '05281', '60264', '03191', '08034', '11091', '11096', '02105', '03265', '03026', '03307', '06202', '08061', '60429', '03197', '07263', '60415', '03034', '06205', '07155', '10099', '05229', '07301', '05110', '52003', '60129', '12043', '50008', '12052', '60466', '08110', '02022', '08108', '60465', '60278', '10030', '10113', '60567', '51009', '11086', '11087', '60217', '60266', '07154', '08084', '08066', '08085', '60525', '12011', '08048', '07162', '02109', '02111', '03023', '09039', '10115'];
    if (FORCED.indexOf(id) >= 0) {
      if (id === '53001') {
        return {
          batch: category(t),
          action: { type: 'attack', stat: 'will' },
          mods: { skill: 2, damage: 2 },
          pre: [{ k: 'self', what: 'damage', n: 2 }],
          test: { stat: 'will', difficulty: 'target' },
          success: [], failure: [],
          partial: false
        };
      }
      if (id === '11092' || id === '04033') {
        return {
          batch: category(t),
          action: { type: 'attack', stat: 'combat' },
          mods: { fightMod: id === '11092' ? -2 : -1 },
          fromDiscardDamage: 1,
          test: { stat: 'combat', difficulty: 'target' },
          pre: [], success: [], failure: [],
          partial: false
        };
      }
      var forcedOps = specialCardOps(id, t);
      if (forcedOps && forcedOps.length) {
        var forcedScript = { batch: category(t), ops: forcedOps, partial: false };
        if (id === '01083') forcedScript.requires = { kind: 'evadedEnemy' };
        if (id === '60525') forcedScript.requires = { kind: 'failedEvade', margin: 3 };
        if (id === '03263') forcedScript.requires = { kind: 'mythosPhase' };
        if (id === '03108') forcedScript.requires = { kind: 'sanityAtLeast', n: 5 };
        if (id === '10017') forcedScript.requires = { kind: 'engagedNonElite' };
        if (id === '52003') forcedScript.requires = { kind: 'clueHealTarget' };
        if (id === '60129') forcedScript.requires = { kind: 'yourTurn' };
        if (id === '12043') forcedScript.requires = { kind: 'deckHasCards' };
        if (id === '50008') forcedScript.requires = { kind: 'nonEliteAtLocation' };
        if (id === '12052') forcedScript.requires = { kind: 'trickItemYourTurn' };
        if (id === '60466') forcedScript.requires = { kind: 'nonEliteNearby' };
        if (id === '08110') forcedScript.requires = { kind: 'nonEliteAtRevealed' };
        if (id === '02022') forcedScript.requires = { kind: 'shortcutTarget' };
        if (id === '08108') forcedScript.requires = { kind: 'nonEliteWithin2' };
        if (id === '60465') forcedScript.requires = { kind: 'mirrorTarget' };
        if (id === '10030') forcedScript.requires = { kind: 'toolActionTarget' };
        if (id === '10113') forcedScript.requires = { kind: 'discardToolAction' };
        if (id === '60567') forcedScript.requires = { kind: 'encounterEnemyTop9' };
        if (id === '11086' || id === '11087') forcedScript.requires = { kind: 'handItemForSkill' };
        if (id === '60217' || id === '60266') forcedScript.requires = { kind: 'enemyAtLocation' };
        if (id === '07154') forcedScript.requires = { kind: 'callTruthTarget' };
        if (id === '08084' || id === '08085') forcedScript.requires = { kind: 'enemyElsewhere' };
        if (id === '08066') forcedScript.requires = { kind: 'deckTop6' };
        if (id === '07154') forcedScript.ops = [{ k: 'callOfTruth' }];
        if (id === '08084') forcedScript.ops = [{ k: 'trackPrey' }];
        if (id === '08066') forcedScript.ops = [{ k: 'parallelFate' }];
        if (id === '08085') forcedScript.ops = [{ k: 'trackPreyClues' }];
        if (id === '60161') forcedScript.requires = { kind: 'defeatedEnemy' };
        if (id === '04152') forcedScript.requires = { kind: 'locationCluesAtLeast', n: 1 };
        if (id === '11090' || id === '06245') forcedScript.requires = { kind: 'fromDiscardOnly' };
        if (id === '02225') forcedScript.requires = { kind: 'defeatedMonster' };
        if (id === '60524') forcedScript.requires = { kind: 'failedInvestigationBy', n: 3 };
        if (id === '10078') forcedScript.requires = { kind: 'negotiated' };
        if (id === '03191') forcedScript.requires = { kind: 'cluesAtLeast', n: 1 };
        if (id === '11091') forcedScript.requires = { kind: 'teamEventOnce', cardId: '11091' };
        if (id === '10045') forcedScript.requires = { kind: 'controlsAsset', cardId: '10044' };
        if (id === '03265') forcedScript.requires = { kind: 'otherInvestigatorHere', notActed: true };
        if (id === '10099') forcedScript.requires = { kind: 'assetWithUses' };
        if (id === '05229') forcedScript.requires = { kind: 'firearmWithAmmo' };
        if (id === '07301') forcedScript.requires = { kind: 'blessAtLeast10' };
        if (id === '05110') forcedScript.requires = { kind: 'lastClueHere' };
        if (id === '10115') forcedScript.requires = { kind: 'damageHorrorSoak' };
        return forcedScript;
      }
    }
    var action = detectAction(t);
    if (action) {
      var ai = t.indexOf(action.type === 'attack' ? '攻击' : (action.type === 'investigate' ? '调查' : '躲避')) + 2;
      var ab = splitBranches(t, ai);
      return {
        batch: category(t),
        action: action,
        mods: actionMods(t),
        test: { stat: action.stat, difficulty: 'target' },
        pre: ab.pre,
        success: ab.success,
        failure: ab.failure
      };
    }
    var test = /检定\s*\[([a-z]+)\]\s*\(\s*(\d+|X)\s*\)/i.exec(t);
    var stat = test && STAT[String(test[1]).toLowerCase()];
    if (test && stat) {
      var diff = test[2].toUpperCase() === 'X' ? 'X' : Number(test[2]);
      var success = '';
      var failure = '';
      var after = t.slice(test.index + test[0].length);
      var si = after.search(/如果[^。]{0,15}(?:检定)?成功|(?:检定|技能检定)成功/);
      var fi = after.search(/如果[^。]{0,15}(?:检定)?失败|(?:检定|技能检定)失败/);
      if (si >= 0 && (fi < 0 || si < fi)) {
        success = after.slice(si, fi >= 0 ? fi : after.length);
      }
      if (fi >= 0) failure = after.slice(fi);
      if (si >= 0 && fi >= 0 && fi < si) {
        failure = after.slice(fi, si);
        success = after.slice(si);
      }
      var precon = after.slice(0, Math.min(si >= 0 ? si : after.length, fi >= 0 ? fi : after.length));
      return {
        batch: category(t),
        test: { stat: stat, difficulty: diff, target: 'enemy' },
        pre: directActions(precon),
        success: parseActions(success),
        failure: parseActions(failure)
      };
    }
    var ops = directActions(t);
    if (ops.length) {
      var ap;
      if (ops.some(function (op) { return op.k === 'engageAll'; }) && (ap = /每以此方式与一个敌人交战[^。]{0,10}抽取\s*(\d+)\s*张卡牌/.exec(t))) {
        ops.push({ k: 'drawPerEngaged', n: Number(ap[1]) });
      }
      if (ops.some(function (op) { return op.k === 'drawEncounter'; }) && (ap = /发现[^。]{0,12}?(\d+)\s*个线索/.exec(t))) {
        ops.push({ k: 'clue', n: Number(ap[1]) });
      }
      if (/洗入你的牌库并抽取/.test(t)) {
        var shuffleOps = ops.filter(function (op) { return op.k === 'shuffleDiscard'; });
        if (shuffleOps.length) ops = shuffleOps.concat(ops.filter(function (op) { return op.k !== 'shuffleDiscard'; }));
      }
      return { batch: category(t), cost: costActions(t), ops: ops };
    }
    var advanced = advancedScript(t, id);
    return advanced || { batch: category(t), ops: [], manual: true };
  }

  function shufflePartnerFromDiscard(state, inv, partnerId, cardName) {
    var ix = (inv.discard || []).indexOf(partnerId);
    if (ix < 0) return false;
    inv.discard.splice(ix, 1);
    inv.deck.push(partnerId);
    for (var i = inv.deck.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = inv.deck[i]; inv.deck[i] = inv.deck[j]; inv.deck[j] = tmp;
    }
    E.helpers.log(state, cardName + '：将 ' + ((P.cards[partnerId] || {}).name || partnerId) + ' 从弃牌堆洗入牌库');
    return true;
  }

  function chosenInvestigator(state, inv) {
    var players = (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    if (state.playTarget) {
      var picked = players.filter(function (p) { return String(p.id) === String(state.playTarget); })[0];
      if (picked) return picked;
    }
    var here = players.filter(function (p) { return p.location === inv.location && String(p.id) !== String(inv.id); });
    return here[0] || inv;
  }

  function queueTopPick(state, controller, card, recipients, n, heal, queue) {
    queue = queue || [];
    recipients.forEach(function (who) {
      var take = Math.min(Number(n) || 3, (who.deck || []).length);
      if (!take) return;
      var cards = who.deck.slice(-take);
      who.deck.splice(-take, take);
      queue.push({ invId: who.id, name: who.name || who.id, cards: cards, heal: heal || 0 });
    });
    nextTopPick(state, controller, card, queue);
  }
  function nextTopPick(state, controller, card, queue) {
    while (queue.length) {
      var cur = queue[0];
      var who = playerById(state, cur.invId);
      if (!who || !cur.cards.length) { queue.shift(); continue; }
      openPending(state, controller, card.id, card.name,
        (cur.name || cur.invId) + ' 从牌库顶 ' + cur.cards.length + ' 张中选择 1 张加入手牌，其余混洗回牌库' + (cur.heal ? '，并治愈 ' + cur.heal + ' 点恐惧' : '') + '。',
        cur.cards.map(function (cid, i) { return { key: 'tp:' + i, label: ((E.CARDS[cid] || P.cards[cid] || {}).name || cid) }; }),
        { step: 'teamTopPick', queue: queue });
      return;
    }
    E.helpers.log(state, card.name + '：所在地点调查员依次抽取完毕');
  }

  function openPending(state, inv, cardId, title, text, options, data) {
    state.pendingChoice = {
      id: 'event-' + cardId + '-' + ((data && data.step) || 'pick'),
      inv: inv.id,
      invName: inv.name,
      title: title,
      text: text,
      options: options || [],
      data: Object.assign({ cardId: cardId }, data || {})
    };
  }

  function sacrificeAsset(state, inv, cardId, title, assetId) {
    var ix = (inv.assets || []).indexOf(assetId);
    if (ix >= 0) inv.assets.splice(ix, 1);
    inv.assetInstances = (inv.assetInstances || []).filter(function (x) { return String(x.id) !== String(assetId); });
    inv.discard = inv.discard || [];
    inv.discard.push(assetId);
    var def = P.cards[assetId] || {};
    E.helpers.log(state, title + '：弃掉 ' + (def.name || assetId));
    openPending(state, inv, cardId, title, '选择抽牌与资源的组合，总计 3 项。', [
      { key: 'gain:d3', label: '抽 3 张卡牌' },
      { key: 'gain:d2r1', label: '抽 2 张卡牌 + 1 资源' },
      { key: 'gain:d1r2', label: '抽 1 张卡牌 + 2 资源' },
      { key: 'gain:r3', label: '获得 3 资源' }
    ], { step: 'sacrificeGain' });
  }

  function openRecycleMode(state, inv, cardId, title, itemId) {
    var def = P.cards[itemId] || {};
    openPending(state, inv, cardId, title, '选择如何处理 ' + (def.name || itemId) + '。', [
      { key: 'scrap:' + itemId, label: '从游戏中移除，获得 ' + (Number(def.cost) || 0) + ' 资源' },
      { key: 'play:' + itemId, label: '支付 ' + (Number(def.cost) || 0) + ' 资源打出' }
    ], { step: 'recycleMode', itemId: itemId });
  }

  function playerById(state, id) {
    return (state.players || []).filter(function (p) { return String(p.id) === String(id); })[0] || null;
  }

  function defOf(id) {
    return (E.CARDS && E.CARDS[id]) || P.cards[id] || {};
  }

  function handCapFor(state, inv) {
    var sc = (E.SCENARIOS || {})[state.scenario] || {};
    if (typeof sc.handLimitFor === 'function') {
      var n = Number(sc.handLimitFor(state, inv));
      if (n > 0) return n;
    }
    return Number(inv.handLimit || state.handLimit) || 8;
  }

  function cardInstanceList(inv) {
    var list = (inv.assetInstances || []).slice();
    (inv.assets || []).forEach(function (id) {
      if (!list.some(function (x) { return String(x.id) === String(id); })) list.push({ id: id, doom: 0 });
    });
    return list;
  }

  function reopenBounty(state, picker, data) {
    var recipients = (data.recipientIds || []).map(function (id) { return playerById(state, id); }).filter(Boolean);
    if (!recipients.length || Number(data.remaining) <= 0) {
      E.helpers.log(state, (data.cardName || '赏金') + '：赏金分配完成');
      return;
    }
    var opts = recipients.map(function (p) {
      return { key: 'give:' + p.id, label: '给 ' + p.name + ' 1 资源（剩余 ' + data.remaining + '）' };
    });
    openPending(state, picker, '60161', '分配赏金', '总计 ' + data.total + ' 资源，由你自行分配；每次给 1 点。', opts, {
      step: 'bounty',
      cardName: data.cardName,
      total: data.total,
      remaining: data.remaining,
      recipientIds: recipients.map(function (p) { return p.id; })
    });
  }

  function runSpecialOps(state, inv, op, card, rng) {
    var H = E.helpers;
    var k = op.k;
    if (k === 'reactionOnly') return true;
    if (k === 'attackSimple') {
      var asEnemy = enemyOf(state, inv);
      if (!asEnemy) return true;
      var asOk = op.auto || H.runTest(state, 'combat', Number(asEnemy.fight) || 0, rng || Math.random, { bonus: Number(op.bonus) || 0 });
      if (asOk) H.damageEnemy(state, asEnemy, 1 + (Number(op.damage) || 0));
      E.helpers.log(state, card.name + '：对 ' + asEnemy.name + ' 进行攻击');
      return true;
    }
    if (k === 'boundInvestigateGrowth') {
      var bigAsset = (inv.assetInstances || []).filter(function (a) { return String(a.id) === String(op.boundId || '10044'); })[0];
      if (!bigAsset) return false;
      var bigLoc = H.locationOf(state, inv);
      if (!bigLoc) return false;
      var bigOk = H.runTest(state, 'int', Number(bigLoc.shroud) || 0, rng || Math.random, {});
      if (bigOk) {
        if ((Number(bigLoc.clues) || 0) > 0) {
          bigLoc.clues -= 1;
          H.gainClues(state, inv, 1, bigLoc);
        }
        var bigBy = Math.max(0, (Number(state.lastTest && state.lastTest.total) || 0) - (Number(bigLoc.shroud) || 0));
        bigAsset.growth = (Number(bigAsset.growth) || 0) + bigBy;
        state.flags = state.flags || {};
        state.flags.eventSetAside = card.id;
        E.helpers.log(state, card.name + '：调查成功，在饥饿霉菌上放置 ' + bigBy + ' 个生长，随后放在一边');
      } else {
        state.flags = state.flags || {};
        state.flags.eventReturnToHand = card.id;
        E.helpers.log(state, card.name + '：调查失败，返回手牌');
      }
      return true;
    }
    if (k === 'investigateSimple') {
      var isLoc = H.locationOf(state, inv);
      if (!isLoc) return true;
      var isOk = op.auto || H.runTest(state, 'int', Number(isLoc.shroud) || 0, rng || Math.random, { bonus: Number(op.bonus) || 0 });
      if (isOk && (Number(isLoc.clues) || 0) > 0) {
        isLoc.clues -= 1;
        H.gainClues(state, inv, 1, isLoc);
      }
      E.helpers.log(state, card.name + '：调查 ' + (isLoc.name || inv.location));
      return true;
    }
    if (k === 'meleeFlurry') {
      var mfEnemy = enemyOf(state, inv);
      if (mfEnemy) {
        for (var mf = 0; mf < (Number(op.n) || 4) && mfEnemy.health > 0; mf++) {
          if (H.runTest(state, 'combat', Number(mfEnemy.fight) || 0, rng || Math.random, {})) H.damageEnemy(state, mfEnemy, 1);
        }
      }
      state.flags = state.flags || {};
      state.flags.endTurnAfter = true;
      E.helpers.log(state, card.name + '：近战连击后结束回合');
      return true;
    }
    if (k === 'investigatorKit') {
      var kitTarget = chosenInvestigator(state, inv);
      var kitLink = ((state.locations[kitTarget.location] || {}).links || [])[0];
      if (kitLink) H.moveInvestigator(state, kitTarget, kitLink, {});
      var kitLoc = H.locationOf(state, kitTarget);
      if (kitLoc && kitLoc.clues > 0) { kitLoc.clues -= 1; H.gainClues(state, kitTarget, 1, kitLoc); }
      E.helpers.log(state, card.name + '：' + kitTarget.name + ' 移动并发现线索');
      return true;
    }
    if (k === 'playItemAttack') {
      var piaEnemy = enemyOf(state, inv);
      if (!piaEnemy) return true;
      if (op.stat === 'agi') {
        var piaWeapon = (inv.hand || []).filter(function (id) { return /武器/.test(String((P.cards[id] || {}).traits || '')); })[0];
        if (piaWeapon) {
          E.playAssetFrom(state, inv, piaWeapon, { source: 'hand', discount: Number(op.discount) || 0, spendAction: false });
          inv.hand = inv.hand.filter(function (id) { return id !== piaWeapon; });
        }
        if (H.runTest(state, 'agi', Number(piaEnemy.fight) || 0, rng || Math.random, {})) {
          H.damageEnemy(state, piaEnemy, 1);
        }
        E.helpers.log(state, card.name + '：打出武器并以敏捷攻击');
        return true;
      }
      var piaItem = (inv.hand || []).filter(function (id) { return /道具/.test(String((P.cards[id] || {}).traits || '')); })[0];
      var piaDiff = Number(piaEnemy.fight) || 0;
      if (!H.runTest(state, 'combat', piaDiff, rng || Math.random, {})) {
        E.helpers.log(state, card.name + '：攻击失败，道具留在手中');
        return true;
      }
      var piaMargin = Math.max(0, ((state.lastTest && state.lastTest.total) || 0) - piaDiff);
      if (piaItem) {
        E.playAssetFrom(state, inv, piaItem, { source: 'hand', discount: piaMargin, spendAction: false });
        inv.hand = inv.hand.filter(function (id) { return id !== piaItem; });
      }
      E.helpers.log(state, card.name + '：谈判成功，以 ' + piaMargin + ' 点折扣打出道具');
      return true;
    }
    if (k === 'resolveAssetAction') {
      var raList = (inv.assetInstances || []).filter(function (x) {
        if (!op.traits) return true;
        return op.traits.some(function (tr) { return String((P.cards[x.id] || {}).traits || '').indexOf(tr) >= 0; });
      });
      if (raList.length > 1 && op.choose) {
        openPending(state, inv, card.id, card.name, '选择要结算行动能力的支援。',
          raList.map(function (x, ix) { return { key: 'raa:' + ix, label: (P.cards[x.id] || {}).name || x.id }; }),
          { step: 'resolveAssetAction', traits: op.traits || [] });
        return true;
      }
      if (raList[0]) {
        if (op.doomCost) raList[0].doom = (Number(raList[0].doom) || 0) + 1;
        var raaRes = E.helpers.resolveAssetUse(state, inv, raList[0], rng, { free: true });
        E.helpers.log(state, card.name + '：结算 ' + ((P.cards[raList[0].id] || {}).name || raList[0].id) + ' 的行动' + (raaRes.ok ? '' : '（' + raaRes.msg + '）'));
      }
      if (op.partner) {
        var rpIdx = (inv.discard || []).indexOf(op.partner);
        if (rpIdx >= 0) {
          inv.discard.splice(rpIdx, 1);
          inv.deck.push(op.partner);
          for (var rpIx = inv.deck.length - 1; rpIx > 0; rpIx--) {
            var rpJx = Math.floor(Math.random() * (rpIx + 1));
            var rpTmp = inv.deck[rpIx]; inv.deck[rpIx] = inv.deck[rpJx]; inv.deck[rpJx] = rpTmp;
          }
          E.helpers.log(state, card.name + '：将 ' + ((P.cards[op.partner] || {}).name || op.partner) + ' 从弃牌堆洗入牌库');
        }
      }
      return true;
    }
    if (k === 'investigateShroudOrder') {
      var isoIds = [inv.location].concat(((state.locations[inv.location] || {}).links || []));
      isoIds.sort(function (a, b) { return (state.locations[a].shroud || 0) - (state.locations[b].shroud || 0); });
      for (var iso = 0; iso < isoIds.length; iso++) {
        var isoLoc = state.locations[isoIds[iso]];
        if (!isoLoc) continue;
        var isoOk = H.runTest(state, 'int', Number(isoLoc.shroud) || 0, rng || Math.random, {});
        if (!isoOk) break;
        if ((Number(isoLoc.clues) || 0) > 0) {
          isoLoc.clues -= 1;
          H.gainClues(state, inv, 1, isoLoc);
        }
      }
      E.helpers.log(state, card.name + '：按隐藏值顺序调查');
      return true;
    }
    if (k === 'encounterRevealCurse') {
      state.encounter = state.encounter || { deck: [], discard: [] };
      var erc = (state.encounter.deck || []).slice(0, Number(op.n) || 5);
      erc.forEach(function (c) { state.chaos.push('curse'); state.encounter.deck.push(c); });
      E.helpers.log(state, card.name + '：揭示 ' + erc.length + ' 张遭遇，加入等量诅咒并放回牌库底');
      return true;
    }
    if (k === 'cancelWithResources') {
      var cwrPay = Math.min(Number(op.max) || 3, Number(inv.resources) || 0);
      if (cwrPay > 0) {
        if (op.give) inv.resources += cwrPay;
        else inv.resources -= cwrPay;
        var cwrTotal = cwrPay;
        if (inv.damage > 0) { var cwrD = Math.min(cwrTotal, inv.damage); inv.damage -= cwrD; cwrTotal -= cwrD; }
        if (cwrTotal > 0 && inv.horror > 0) E.healInvestigator(state, inv, 'horror', cwrTotal);
        E.helpers.log(state, card.name + '：花费/获得 ' + cwrPay + ' 资源抵消伤害或恐惧');
      }
      return true;
    }
    if (k === 'transformInvestigator') {
      state.flags = state.flags || {};
      state.flags.transformedInvestigator = inv.id;
      E.helpers.log(state, card.name + '：调查员正面视为已选择的另一张调查员');
      return true;
    }
    if (k === 'discardForSkill') {
      var dfsCard = (inv.hand || []).concat(inv.assets || []).filter(function (id) {
        return /道具/.test(String((P.cards[id] || {}).traits || ''));
      })[0];
      var dfsBonus = dfsCard ? (Number((P.cards[dfsCard] || {}).cost) || 0) : 0;
      if (dfsCard) {
        inv.hand = (inv.hand || []).filter(function (id) { return id !== dfsCard; });
        inv.assets = (inv.assets || []).filter(function (id) { return id !== dfsCard; });
        inv.discard.push(dfsCard);
      }
      addEffect(state, { kind: 'testBonus', value: dfsBonus, stat: op.stat || 'agi', scope: 'turn', source: card.name });
      if (op.damage) addEffect(state, { kind: 'testBonus', value: 1, stat: 'damage', scope: 'turn', source: card.name });
      E.helpers.log(state, card.name + '：弃掉道具，本次技能 +' + dfsBonus);
      return true;
    }
    if (k === 'returnAllCopies') {
      var racName = card.name;
      var rac = (inv.discard || []).filter(function (id) { return (P.cards[id] || {}).name === racName; });
      inv.discard = inv.discard.filter(function (id) { return (P.cards[id] || {}).name !== racName; });
      inv.hand = inv.hand.concat(rac);
      E.helpers.log(state, card.name + '：从弃牌堆收回 ' + rac.length + ' 张同名卡');
      return true;
    }
    if (k === 'topDrawPick') {
      var tdpN = Number(op.n) || 5;
      var tdpPick = Number(op.pick) || 3;
      var tdpTop = (inv.deck || []).splice(0, tdpN);
      inv.hand = inv.hand.concat(tdpTop.slice(0, tdpPick));
      inv.deck = inv.deck.concat(tdpTop.slice(tdpPick));
      E.helpers.log(state, card.name + '：牌库顶 ' + tdpN + ' 张中抽取 ' + tdpPick + ' 张');
      return true;
    }
    if (k === 'damageOtherEnemy') {
      var doe = (H.enemiesAt(state, inv.location) || []).filter(function (e) { return String(e.id) !== String(state.playTarget); })[0];
      if (doe) H.damageEnemy(state, doe, Number(op.n) || 2);
      E.helpers.log(state, card.name + '：对另一个敌人造成伤害');
      return true;
    }
    if (k === 'shortRest') {
      var srOptions = [];
      (state.players || []).forEach(function (p) {
        if (p.defeated || p.resigned || p.location !== inv.location) return;
        srOptions.push({ key: 'p:' + p.id, label: (p.name || p.id) + '（调查员）' });
        (p.soakAssets || []).forEach(function (sa, ix) {
          var saName = (P.cards[sa.id] || {}).name || sa.id;
          srOptions.push({ key: 'a:' + p.id + ':' + ix, label: saName + '（盟友支援）' });
        });
      });
      state.pendingChoice = {
        id: 'event-11096-target', inv: inv.id, invName: inv.name,
        title: card.name, text: '选择治愈对象：所在地点的调查员或盟友支援',
        options: srOptions,
        data: { cardId: '11096', step: 'shortRestTarget', amount: Number(op.amount) || 1, only: op.only || null }
      };
      return true;
    }
    if (k === 'statBaseChoice') {
      state.pendingChoice = {
        id: 'event-05281', inv: inv.id, invName: inv.name,
        title: card.name, text: '选择一项技能，本回合其基础值设为 5',
        options: [
          { key: 'will', label: '意志' },
          { key: 'int', label: '智力' },
          { key: 'combat', label: '战斗' },
          { key: 'agi', label: '敏捷' }
        ],
        data: { cardId: '05281', step: 'statBaseChoice' }
      };
      return true;
    }
    if (k === 'flag') {
      state.flags = state.flags || {};
      state.flags[op.name] = op.value;
      return true;
    }
    if (k === 'extraTokenChoice') {      state.flags = state.flags || {};
      state.flags.extraTokenNextTest = true;
      E.helpers.log(state, card.name + '：本次攻击额外揭示 1 个标记，选择其一结算');
      return true;
    }
    if (k === 'flipToken') {
      state.flags = state.flags || {};
      state.flags.flipNextNegativeToken = true;
      E.helpers.log(state, card.name + '：将下一个负修正标记的“-”变为“+”');
      return true;
    }
    if (k === 'playDiscardCopy') {
      var pdc = (inv.discard || []).filter(function (id) { return /洞察/.test(String((P.cards[id] || {}).traits || '')); })[0];
      if (pdc) { inv.discard = inv.discard.filter(function (id) { return id !== pdc; }); inv.hand.push(pdc); }
      E.helpers.log(state, card.name + '：从弃牌堆将洞察事件加入手牌');
      return true;
    }
    if (k === 'undoAction') {
      state.flags = state.flags || {};
      state.flags.undoLastAction = true;
      E.helpers.log(state, card.name + '：撤销最近一次行动');
      return true;
    }
    if (k === 'moveTowardUnrevealed') {
      var mtu = Object.keys(state.locations || {}).filter(function (id) { return !state.locations[id].revealed; })[0];
      if (mtu) {
        var mtuStep = H.nextStepToward(state, inv.location, mtu);
        if (mtuStep && mtuStep.step) H.moveInvestigator(state, inv, mtuStep.step, {});
      }
      E.helpers.log(state, card.name + '：朝未揭示地点移动');
      return true;
    }
    if (k === 'testTokenManip') {
      addEffect(state, { kind: 'skipToken', scope: 'test', invId: inv.id, source: card.name });
      E.helpers.log(state, card.name + '：本次检定可取消/重掷混乱标记');
      return true;
    }
    if (k === 'tradeWindow') {
      state.flags = state.flags || {};
      state.flags.tradeOpen = true;
      E.helpers.log(state, card.name + '：开启同地点道具/盟友/资源交易');
      return true;
    }
    if (k === 'discardTopOngoing') {
      var dto = (inv.deck || []).pop();
      if (dto) {
        if (/weak/i.test(String((P.cards[dto] || {}).subtype || ''))) {
          inv.deck.push(dto);
          for (var dtoSh = inv.deck.length - 1; dtoSh > 0; dtoSh--) {
            var dtoJ = Math.floor(Math.random() * (dtoSh + 1));
            var dtoTmp = inv.deck[dtoSh]; inv.deck[dtoSh] = inv.deck[dtoJ]; inv.deck[dtoJ] = dtoTmp;
          }
        } else {
          inv.discard.push(dto);
          var dtoCard = P.cards[dto] || {};
          ['will', 'int', 'combat', 'agi'].forEach(function (st) {
            if (Number(dtoCard[st]) > 0) {
              addEffect(state, { kind: 'testBonus', stat: st, value: Number(dtoCard[st]), scope: 'turn', source: card.name });
            }
          });
          E.helpers.log(state, card.name + '：' + (dtoCard.name || dto) + ' 留在弃牌堆，本回合按图标投入每次检定');
        }
      }
      return true;
    }
    if (k === 'tradeItem') {
      state.flags = state.flags || {};
      state.flags.tradeOpen = true;
      E.helpers.log(state, card.name + '：允许同地点调查员打出揭示的道具');
      return true;
    }
    if (k === 'blackMarket') {
      state.blackMarket = state.blackMarket || [];
      (state.players || []).forEach(function (p) {
        for (var bm = 0; bm < 5 && (p.deck || []).length && state.blackMarket.length < 5; bm++) {
          state.blackMarket.push({ ownerId: p.id, id: p.deck.shift() });
        }
      });
      E.helpers.log(state, card.name + '：将 ' + state.blackMarket.length + ' 张牌放在场外供所有人打出');
      state.blackMarketCleanupRound = (Number(state.round) || 1) + 1;
      return true;
    }
    if (k === 'preventDrawChoice') {
      state.flags = state.flags || {};
      state.flags.preventDrawChoice = true;
      E.helpers.log(state, card.name + '：下一次抽牌前可指定卡牌并取消或减费打出');
      return true;
    }
    if (k === 'treatSymbolsZero') {
      addEffect(state, { kind: 'tokenTreatZero', scope: 'test', invId: inv.id, source: card.name });
      E.helpers.log(state, card.name + '：本次攻击符号标记视为 0');
      return true;
    }
    if (k === 'retryTest') {
      var rt = state.lastTest;
      if (rt) {
        var rtOk = H.runTest(state, rt.stat, Number(rt.difficulty) || 0, rng || Math.random, { bonus: Number(op.bonus) || 2 });
        E.helpers.log(state, card.name + '：以 +' + (op.bonus || 2) + ' 重试检定 ' + (rtOk ? '成功' : '失败'));
      }
      return true;
    }
    if (k === 'ignoreEffect') {
      state.flags = state.flags || {};
      state.flags.ignoreEffect = true;
      E.helpers.log(state, card.name + '：忽略下一次负面效果');
      return true;
    }
    if (k === 'setStatBase') {
      ['will', 'int', 'combat', 'agi'].forEach(function (st) {
        addEffect(state, { kind: 'statSet', stat: st, value: Number(op.value) || 5, scope: 'turn', invId: inv.id, source: card.name });
      });
      E.helpers.log(state, card.name + '：本回合所有技能基础值设为 ' + (op.value || 5));
      return true;
    }
    if (k === 'blessByHorror') {
      var bhEnemy = enemyOf(state, inv);
      var bhN = bhEnemy ? Number(bhEnemy.horror) || 0 : 0;
      for (var bh = 0; bh < bhN; bh++) state.chaos.push('bless');
      E.helpers.log(state, card.name + '：按敌人恐惧值加入 ' + bhN + ' 个祝福标记');
      return true;
    }
    if (k === 'balanceRitual') {
      state.chaos.push('bless');
      state.chaos.push('curse');
      inv.horror = Math.max(0, (Number(inv.horror) || 0) - 1);
      E.helpers.log(state, card.name + '：均衡仪式加入 1 祝福/1 诅咒并治愈 1 恐惧');
      return true;
    }
    if (k === 'distributeEncounter') {
      var deCards = ((state.encounter || {}).deck || []).splice(0, (state.players || []).length);
      (state.players || []).forEach(function (p, ix) {
        if (deCards[ix]) H.drawEncounter(state, rng || Math.random, p);
      });
      E.helpers.log(state, card.name + '：查看并分发 ' + deCards.length + ' 张遭遇');
      return true;
    }
    if (k === 'locationShroudMinus') {
      var lsm = H.locationOf(state, inv);
      if (lsm) { lsm.shroud = Math.max(0, (Number(lsm.shroud) || 0) - (Number(op.value) || 1)); lsm._shroudTemp = true; }
      E.helpers.log(state, card.name + '：所在地点隐藏值 -' + (op.value || 1));
      return true;
    }
    if (k === 'moveClue') {
      var mcFrom = Object.keys(state.locations || {}).filter(function (id) { return id !== inv.location && state.locations[id].clues > 0; })[0];
      if (mcFrom) { state.locations[mcFrom].clues -= 1; state.locations[inv.location].clues += 1; }
      E.helpers.log(state, card.name + '：将其他地点 1 个线索移到所在地点');
      return true;
    }
    if (k === 'evadeWithDiscard') {
      var ewd = (inv.deck || []).shift();
      if (ewd) inv.discard.push(ewd);
      var ewe = enemyOf(state, inv);
      if (ewe) { ewe.exhausted = true; ewe.engaged = false; ewe.engagedWith = []; }
      E.helpers.log(state, card.name + '：从弃牌堆打出并额外躲避');
      return true;
    }
    if (k === 'addUsesTarget') {
      var aut = [];
      (inv.assetInstances || []).forEach(function (x, xi) {
        var d = defOf(x.id) || {};
        if (op.uses && String(d.uses || '') !== String(op.uses) && String(d.text || '').indexOf(String(op.uses)) < 0) return;
        aut.push({ key: 'au:' + xi, label: (d.name || x.id) + '（' + (Number(x.uses) || 0) + '/' + (Number(x.usesMax) || 0) + '）', xi: xi });
      });
      if (aut.length === 1) {
        var ax0 = inv.assetInstances[aut[0].xi];
        ax0.uses = (Number(ax0.uses) || 0) + (Number(op.n) || 1);
        ax0.usesMax = (Number(ax0.usesMax) || 0) + (Number(op.n) || 1);
        E.helpers.log(state, card.name + '：在 ' + ((defOf(ax0.id) || {}).name || ax0.id) + ' 上放置 ' + (op.n || 1) + ' 个' + (op.uses || '充能'));
      } else if (aut.length > 1) {
        openPending(state, inv, card.id, card.name, '选择一张支援卡牌放置' + (op.n || 1) + '个' + (op.uses || '充能') + '。', aut, { step: 'addUsesTarget', n: op.n || 1, uses: op.uses || '充能' });
      }
      return true;
    }
    if (k === 'addUses') {
      var au = (inv.assetInstances || [])[0];
      if (au) { au.uses = (Number(au.uses) || 0) + (Number(op.n) || 1); au.usesMax = (Number(au.usesMax) || 0) + (Number(op.n) || 1); }
      E.helpers.log(state, card.name + '：在支援上放置 ' + (op.n || 1) + ' 个' + (op.uses || '充能'));
      return true;
    }
    if (k === 'placeClueHighestShroud') {
      var pch = Object.keys(state.locations || {}).sort(function (a, b) { return (state.locations[b].shroud || 0) - (state.locations[a].shroud || 0); })[0];
      if (pch && inv.clues > 0) { inv.clues -= 1; state.locations[pch].clues += 1; }
      E.helpers.log(state, card.name + '：将 1 个线索放到隐藏值最高的地点');
      return true;
    }
    if (k === 'xpPenalty') {
      state.xpPenalty = (Number(state.xpPenalty) || 0) + (Number(op.n) || 1);
      E.helpers.log(state, card.name + '：本场冒险少取得 ' + (op.n || 1) + ' 点经验');
      return true;
    }
    if (k === 'debtTrauma') {
      inv.traumaMental = (Number(inv.traumaMental) || 0) + 1;
      E.helpers.log(state, card.name + '：承受 1 点精神创伤');
      return true;
    }
    if (k === 'resourceSkillTest') {
      addEffect(state, { kind: 'statSet', stat: 'all', value: Math.floor((Number(inv.resources) || 0) / 2), scope: 'test', invId: inv.id, source: card.name });
      E.helpers.log(state, card.name + '：本次检定改为资源技能检定');
      return true;
    }
    if (k === 'searchBoundCard') {
      state.boundSearch = true;
      E.helpers.log(state, card.name + '：查找绑定卡牌');
      return true;
    }
    if (k === 'investigateDiscardCount') {
      var idc = (inv.discard || []).filter(function (id) { return (P.cards[id] || {}).name === card.name; }).length;
      addEffect(state, { kind: 'testBonus', stat: 'int', value: idc, scope: 'test', invId: inv.id, source: card.name });
      E.helpers.log(state, card.name + '：按弃牌堆同名卡获得 +' + idc + ' 智力');
      return true;
    }
    if (k === 'resign') {
      inv.resigned = true;
      E.helpers.log(state, card.name + '：撤退');
      return true;
    }
    if (k === 'revealChoice') {
      var rcTokens = H.revealChaosTokens(state, Number(op.n) || 5, rng || Math.random, {});
      state.lastRevealedTokens = rcTokens;
      E.helpers.log(state, card.name + '：揭示 ' + rcTokens.map(H.tokenText).join('、') + '，选择其一结算');
      return true;
    }
    if (k === 'returnUnderCards') {
      var ruc = (inv.underCards || []).splice(0);
      inv.hand = inv.hand.concat(ruc);
      E.helpers.log(state, card.name + '：收回底下的 ' + ruc.length + ' 张卡');
      return true;
    }
    if (k === 'noEngageNoDamage') {
      addEffect(state, { kind: 'noEngage', scope: 'round', invId: inv.id, source: card.name });
      addEffect(state, { kind: 'noDamage', scope: 'round', invId: inv.id, source: card.name });
      E.helpers.log(state, card.name + '：本轮敌人不能与你交战，且你不能对敌人造成伤害');
      return true;
    }
    if (k === 'cancelToken') {
      state.flags = state.flags || {};
      state.flags.cancelNextToken = true;
      E.helpers.log(state, card.name + '：取消本次检定的符号标记');
      return true;
    }
    if (k === 'addStatToTest') {
      var astVal = H.totalStat ? H.totalStat(state, inv, op.stat || 'will') : 0;
      addEffect(state, { kind: 'testBonus', stat: 'all', value: astVal, scope: 'test', invId: inv.id, source: card.name });
      E.helpers.log(state, card.name + '：本次检定加入 ' + astVal + ' 点' + (op.stat || 'will'));
      if (op.partner) {
        var astIdx = (inv.discard || []).indexOf(op.partner);
        if (astIdx >= 0) {
          inv.discard.splice(astIdx, 1);
          inv.deck.push(op.partner);
          for (var astIx = inv.deck.length - 1; astIx > 0; astIx--) {
            var astJx = Math.floor(Math.random() * (astIx + 1));
            var astTmp = inv.deck[astIx]; inv.deck[astIx] = inv.deck[astJx]; inv.deck[astJx] = astTmp;
          }
          E.helpers.log(state, card.name + '：将 ' + ((P.cards[op.partner] || {}).name || op.partner) + ' 从弃牌堆洗入牌库');
        }
      }
      return true;
    }
    if (k === 'topSixClueDraw') {
      var tsc = (inv.deck || []).splice(0, 6);
      var tscClues = Math.min(3, Number(inv.clues) || 0);
      inv.clues -= tscClues;
      H.locationOf(state, inv).clues += tscClues;
      inv.hand = inv.hand.concat(tsc.slice(0, tscClues * 2));
      inv.deck = inv.deck.concat(tsc.slice(tscClues * 2));
      E.helpers.log(state, card.name + '：放 ' + tscClues + ' 个线索并取 ' + (tscClues * 2) + ' 张牌');
      return true;
    }
    if (k === 'searchTopTrait') {
      var stt = (inv.deck || []).splice(0, 6).filter(function (id) { return (P.cards[id] || {}).traits; })[0];
      if (stt) inv.hand.push(stt);
      E.helpers.log(state, card.name + '：查看牌库顶 6 张并按特性取牌');
      return true;
    }
    if (k === 'extraByFailures') {
      var ebf = Number(state.flags && state.flags.failedTestsThisTurn) || 0;
      inv.actions = (Number(inv.actions) || 0) + ebf;
      E.helpers.log(state, card.name + '：按本回合失败次数获得 ' + ebf + ' 次额外行动');
      return true;
    }
    if (k === 'revealDecksThree') {
      var rdt = (state.players || []).map(function (p) { return (p.deck || []).shift(); }).filter(Boolean);
      (state.players || []).forEach(function (p, ix) { if (rdt[ix]) p.hand.push(rdt[ix]); });
      E.helpers.log(state, card.name + '：每位调查员揭示并抽取牌库顶 1 张');
      return true;
    }
    if (k === 'doomChoice') {
      state.pendingChoice = {
        id: 'event-09118', inv: inv.id, invName: inv.name, title: card.name, text: '选择毁灭或治愈',
        options: [{ key: 'heal', label: '密谋 +1 毁灭，全队治愈 3 伤害/恐惧' }, { key: 'remove', label: '密谋 -1 毁灭，全队受 1 伤害/恐惧' }],
        data: { cardId: '09118' }
      };
      E.helpers.log(state, card.name + '：等待选择');
      return true;
    }
    if (k === 'customCheck') {
      if ((Number(inv.customChecked) || 0) > 0 || (Number(inv.actions) || 0) < 1) return true;
      inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
      inv.customChecked = 1;
      E.helpers.log(state, card.name + '：花费 1 行动，勾选一个升级方框');
      return true;
    }
    if (k === 'turnEndPenalty') {
      if (String(card.id) === '09125') {
        var dof = 0;
        while (dof < 4 && (inv.hand || []).length > 0) {
          var dofPos = Math.floor((rng || Math.random)() * inv.hand.length);
          var dofId = inv.hand[dofPos];
          if (String(dofId) === String(card.id)) { dofPos = (dofPos + 1) % inv.hand.length; dofId = inv.hand[dofPos]; }
          inv.discard.push(inv.hand.splice(dofPos, 1)[0]);
          dof++;
        }
        E.helpers.log(state, card.name + '：额外弃掉 ' + dof + ' 张手牌');
      }
      state.flags = state.flags || {};
      state.flags.turnEndPenalty = { invId: inv.id, what: op.what, cardId: card.id };
      E.helpers.log(state, card.name + '：回合结束时若仍在手牌则承受惩罚');
      return true;
    }
    if (k === 'handCondition') {
      state.flags = state.flags || {};
      state.flags.handConditionCard = card.id;
      E.helpers.log(state, card.name + '：仅当唯一手牌且 1 资源时可打出');
      return true;
    }
    if (k === 'resourcesByShroud') {
      var rbs = Number((H.locationOf(state, inv) || {}).shroud) || 0;
      inv.resources = (Number(inv.resources) || 0) + rbs;
      E.helpers.log(state, card.name + '：按隐藏值获得 ' + rbs + ' 资源');
      return true;
    }
    if (k === 'cancelDoom') {
      if (state.agenda) state.agenda.doom = Math.max(0, (Number(state.agenda.doom) || 0) - 1);
      E.helpers.log(state, card.name + '：取消 1 个毁灭标记');
      return true;
    }
    if (k === 'healByEnemyHorror') {
      var hbe = state.flags && state.flags.lastDefeatedEnemy;
      var hbeN = hbe ? Number(hbe.horror) || 0 : 0;
      (H.livingPlayers(state) || []).filter(function (p) { return p.location === inv.location; }).forEach(function (p) {
        p.horror = Math.max(0, (Number(p.horror) || 0) - hbeN);
      });
      E.helpers.log(state, card.name + '：按敌人恐惧值 ' + hbeN + ' 治愈同地点调查员');
      return true;
    }
    if (k === 'setResourcesHand5') {
      inv.resources = Math.max(Number(inv.resources) || 0, 5);
      var need5 = Math.max(0, 5 - (inv.hand || []).length);
      if (need5) H.drawCards(state, inv, need5);
      state.gameRemoved = state.gameRemoved || [];
      if (state.gameRemoved.indexOf(card.id) < 0) state.gameRemoved.push(card.id);
      E.helpers.log(state, card.name + '：资源与手牌补至 5，并移出游戏');
      return true;
    }
    if (k === 'drawFromAttack') {
      var dfa = state.pendingAttack || {};
      var dfaN = (Number(dfa.actualDamage) || 0) + (Number(dfa.actualHorror) || 0);
      if (dfaN) H.drawCards(state, inv, dfaN);
      E.helpers.log(state, card.name + '：本次攻击实际承受 ' + dfaN + ' 点，抽 ' + dfaN + ' 张');
      return true;
    }
    if (k === 'guardOthers') {
      addEffect(state, { kind: 'guardOthers', invId: inv.id, scope: 'phase', source: card.name });
      E.helpers.log(state, card.name + '：本阶段敌人攻击同地点其他调查员时改为攻击你');
      return true;
    }
    if (k === 'cancelAttackBless') {
      var cab = state.pendingAttack;
      if (!cab) return true;
      state.flags = state.flags || {};
      state.flags.cancelPendingAttack = true;
      var cabN = (Number(cab.dmg) || 0) + (Number(cab.hor) || 0);
      for (var cbI = 0; cbI < cabN; cbI++) state.chaos.push('bless');
      E.helpers.log(state, card.name + '：取消攻击并加入 ' + cabN + ' 个祝福标记');
      return true;
    }
    if (k === 'cancelAttackReveal') {
      var car = state.pendingAttack;
      if (!car) return true;
      state.flags = state.flags || {};
      state.flags.cancelPendingAttack = true;
      var carEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(car.enemyId); })[0];
      var carTok = H.revealChaosTokens(state, 1, rng || Math.random, {})[0];
      var carSym = H.tokenSymbol(carTok);
      E.helpers.log(state, card.name + '：取消攻击，揭示 ' + H.tokenText(carTok));
      if (carEnemy && carSym) {
        var carDmg = op.amount === 'damage' ? Number(carEnemy.damage) || 0
          : Math.max(Number(carEnemy.damage) || 0, Number(carEnemy.horror) || 0);
        H.damageEnemy(state, carEnemy, carDmg);
        E.helpers.log(state, card.name + '：符号标记，对 ' + carEnemy.name + ' 造成 ' + carDmg + ' 点伤害');
      }
      return true;
    }
    if (k === 'rescueAttack') {
      var ra = state.pendingAttack;
      if (!ra) return true;
      var raEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(ra.enemyId); })[0];
      if (raEnemy) {
        if (op.move && inv.location !== raEnemy.location) {
          E.helpers.log(state, card.name + '：移动到 ' + (raEnemy.location || '敌人所在地点'));
          inv.location = raEnemy.location;
        }
        raEnemy.engaged = true;
        raEnemy.engagedWith = [inv.id];
      }
      state.flags = state.flags || {};
      state.flags.redirectPendingAttack = inv.id;
      state.flags.pendingAttackBack = true;
      state.flags.pendingAttackBackAmount = Number(op.back) || 1;
      E.helpers.log(state, card.name + '：改为你与敌人交战并承受攻击');
      return true;
    }
    if (k === 'evadeAttack') {
      var ea = enemyOf(state, inv);
      if (ea && H.runTest(state, 'agi', Number(ea.evade) || 0, rng || Math.random, {})) {
        ea.exhausted = true; ea.engaged = false; ea.engagedWith = [];
        state.flags = state.flags || {};
        state.flags.cancelPendingAttack = true;
        state.flags.cancelEnemyAttack = true;
      }
      E.helpers.log(state, card.name + '：躲避攻击中的敌人');
      return true;
    }
    if (k === 'searchPlayDeckAsset') {
      var spdaPool = (inv.deck || []).filter(function (id) {
        var def = E.CARDS[id] || P.cards[id] || {};
        if (def.type !== 'asset') return false;
        return (op.traits || []).some(function (tr) { return String(def.traits || '').indexOf(tr) >= 0; });
      });
      if (!spdaPool.length) {
        E.helpers.log(state, card.name + '：牌库中没有符合条件的支援');
        return true;
      }
      openPending(state, inv, card.id, card.name, '从牌库中选择一张支援打出，费用减 ' + (Number(op.discount) || 0) + '。',
        spdaPool.map(function (id) {
          var def = E.CARDS[id] || P.cards[id] || {};
          return { key: 'spda:' + id, label: (def.name || id) + '（费用 ' + (Number(def.cost) || 0) + '）' };
        }),
        { step: 'searchPlayAsset', traits: op.traits || [], discount: Number(op.discount) || 0 });
      return true;
    }
    if (k === 'unshackleSoul') {
      var usAssets = (inv.assets || []).filter(function (id) {
        return /法术|仪式/.test(String((E.CARDS[id] || P.cards[id] || {}).traits || ''));
      });
      var usOpts = [{ key: 'us:skipDiscard', label: '不弃掉支援' }].concat(usAssets.map(function (id) {
        return { key: 'us:discard:' + id, label: '弃掉 ' + ((E.CARDS[id] || P.cards[id] || {}).name || id) };
      }));
      openPending(state, inv, card.id, card.name, '可以先弃掉一张你控制的法术/仪式支援，然后从手牌或弃牌堆打出另一张，费用减 3。',
        usOpts, { step: 'unshackleDiscard' });
      return true;
    }
    if (k === 'blackjack') {
      openPending(state, inv, '08048', card.name, '依次揭示混乱标记，随时可以停下', [{ key: 'bj:more', label: '揭示 1 个标记' }, { key: 'bj:stop', label: '停下（当前 0 点）' }], { step: 'blackjack', tokens: [] });
      return true;
    }
    if (k === 'fateReveal') {
      var fRev = [];
      var fStop = null;
      for (var fi = 0; fi < 8; fi++) {
        var ft = H.revealChaosTokens(state, 1, rng || Math.random, {})[0];
        fRev.push(ft);
        if (['curse', 'auto_fail', 'bless', 'elder_sign'].indexOf(String(ft)) >= 0) { fStop = ft; break; }
      }
      state.lastRevealedTokens = fRev;
      E.helpers.log(state, card.name + '：揭示 ' + fRev.map(H.tokenText).join('、'));
      if (!fStop) { E.helpers.log(state, card.name + '：8 个标记内没有特殊标记'); return true; }
      var fBad = ['curse', 'auto_fail'].indexOf(String(fStop)) >= 0;
      if (fBad) {
        var fEnemies = H.enemiesAt(state, inv.location) || [];
        if (!fEnemies.length) { E.helpers.log(state, card.name + '：所在地点没有敌人'); return true; }
        openPending(state, inv, '07162', card.name, '对所在地点的一个敌人造成 2 点伤害', fEnemies.map(function (e) { return { key: 'fate:e:' + e.id, label: e.name, sub: '敌人' }; }), { step: 'fateEnemy' });
        return true;
      }
      var fOpts = [];
      (state.players || []).filter(function (p) { return !p.defeated && p.location === inv.location; }).forEach(function (p) {
        fOpts.push({ key: 'fate:p:' + p.id, label: p.name, sub: '调查员' });
      });
      (state.players || []).filter(function (p) { return !p.defeated && p.location === inv.location; }).forEach(function (p) {
        (p.assets || []).forEach(function (id) {
          var def = P.cards[id] || {};
          if (!/盟友/.test(String(def.traits || ''))) return;
          fOpts.push({ key: 'fate:a:' + p.id + ':' + id, label: def.name || id, sub: '盟友支援' });
        });
      });
      if (!fOpts.length) { E.helpers.log(state, card.name + '：没有可治愈的目标'); return true; }
      openPending(state, inv, '07162', card.name, '治愈一位调查员或一个盟友支援 2 点伤害', fOpts, { step: 'fateHeal' });
      return true;
    }
    if (k === 'encounterAll') {
      var encAllCount = 0;
      (state.players || []).forEach(function (pp) {
        if (pp.defeated || pp.resigned) return;
        H.drawEncounter(state, rng, pp);
        encAllCount++;
      });
      E.helpers.log(state, card.name + '：' + encAllCount + ' 位调查员依次抽取遭遇牌');
      return true;
    }
    if (k === 'drawSpellSlots') {
      var dss = (inv.assets || []).filter(function (id) { return /法术/.test(String((P.cards[id] || {}).traits || '')); }).length;
      dss = Math.min(dss, 5);
      if (dss) H.drawCards(state, inv, dss);
      E.helpers.log(state, card.name + '：按 ' + dss + ' 个法术槽位抽牌');
      return true;
    }
    if (k === 'damageEmptySpellSlots') {
      var des = 5 - (inv.assets || []).filter(function (id) { return /法术/.test(String((P.cards[id] || {}).traits || '')); }).length;
      var dee = (state.enemies || []).filter(function (e) { return e.health > 0 && !e.elite && (e.engagedWith || []).map(String).indexOf(String(inv.id)) >= 0; })[0] || enemyOf(state, inv);
      if (dee && des > 0) H.damageEnemy(state, dee, des);
      E.helpers.log(state, card.name + '：按空法术槽位造成 ' + Math.max(0, des) + ' 伤害');
      return true;
    }
    if (k === 'moveEnemiesNearby') {
      var mwPool = (inv.assetInstances || []).map(function (a, i) { return { a: a, i: i }; }).filter(function (x) {
        var d = E.CARDS[x.a.id] || x.a;
        var tr = (d.traits || x.a.traits || []);
        var trText = Array.isArray(tr) ? tr.join(',') : String(tr);
        return trText.indexOf('枪械') >= 0 && Number(x.a.ammo != null ? x.a.ammo : x.a.uses) > 0;
      });
      var mwLinks = (state.locations[inv.location] && state.locations[inv.location].links || []).slice();
      if (!mwPool.length) {
        E.helpers.log(state, card.name + '：没有可花费子弹的枪械');
      } else if (!mwLinks.length) {
        E.helpers.log(state, card.name + '：没有连接地点');
      } else if (mwPool.length > 1) {
        openPending(state, inv, card.id, card.name, '选择一张枪械花费 1 子弹。',
          mwPool.map(function (x) { return { key: 'wsa:' + x.i, label: x.a.name + '（子弹 ' + Number(x.a.ammo != null ? x.a.ammo : x.a.uses) + '）' }; }),
          { step: 'warnShotAmmo', links: mwLinks });
      } else {
        var mwOnly = mwPool[0].a;
        if (mwOnly.ammo != null) mwOnly.ammo = Math.max(0, Number(mwOnly.ammo) - 1);
        else mwOnly.uses = Math.max(0, Number(mwOnly.uses) - 1);
        openPending(state, inv, card.id, card.name, '选择一个连接地点，将同地点所有非精英敌人移过去。',
          mwLinks.map(function (l) { return { key: 'wsl:' + l, label: (state.locations[l] && state.locations[l].name) || l }; }),
          { step: 'warnShotLocation' });
      }
      return true;
    }
    if (k === 'moveRevealedChoice') {
      var mrv = Object.keys(state.locations || {}).filter(function (id) { return state.locations[id].revealed; });
      if (!mrv.length) return true;
      openPending(state, inv, card.id, card.name, '移动到任意已揭示地点。',
        mrv.map(function (id) { return { key: 'mv:' + id, label: state.locations[id].name || id }; }),
        { step: 'moveRevealed' });
      return true;
    }
    if (k === 'positionChoice') {
      var pcl = H.locationOf(state, inv);
      if (pcl) {
        addEffect(state, { kind: 'shroudMinusTmp', locId: inv.location, value: Number(op.value) || 1, scope: 'turn', invId: inv.id, source: card.name });
        state.tmpShroud = { locId: inv.location, value: Number(op.value) || 1, invId: inv.id };
        pcl.shroud = Math.max(0, (Number(pcl.shroud) || 0) - (Number(op.value) || 1));
        pcl._shroudMinusEffect = true;
      }
      var pclFrom = Object.keys(state.locations || {}).filter(function (id) {
        return id !== inv.location && Number(state.locations[id].clues) > 0;
      });
      if (pclFrom.length) {
        openPending(state, inv, card.id, card.name, '可以将其他地点 1 个线索移到所在地点。',
          pclFrom.map(function (id) { return { key: 'pc:' + id, label: state.locations[id].name || id }; }).concat([{ key: 'pc:skip', label: '不移动线索' }]),
          { step: 'moveClueChoice' });
      }
      E.helpers.log(state, card.name + '：所在地点隐藏值 -' + (Number(op.value) || 1));
      return true;
    }
    if (k === 'stealChoice') {
      var stcHere = (state.enemies || []).filter(function (e) {
        return e.health > 0 && !e.elite && (String(e.location) === String(inv.location)
          || (state.locations[inv.location] && (state.locations[inv.location].links || []).map(String).indexOf(String(e.location)) >= 0));
      });
      if (!stcHere.length) return true;
      openPending(state, inv, card.id, card.name, '选择躲避同地点或连接地点的非精英敌人。',
        stcHere.map(function (e) {
          return { key: 'st:' + e.id, label: e.name + (String(e.location) === String(inv.location) ? '（同地点）' : '（连接地点）') };
        }), { step: 'stealPick' });
      return true;
    }
    if (k === 'freeformPerf') {
      openPending(state, inv, card.id, card.name, '选择要检定的技能。',
        [{ key: 'perf:will', label: '意志' }, { key: 'perf:int', label: '智力' },
         { key: 'perf:combat', label: '战力' }, { key: 'perf:agi', label: '敏捷' }],
        { step: 'freeformPick', enemyId: op.enemyId || null });
      return true;
    }
    if (k === 'perfSkill') {
      var pfEnemy = (state.enemies || []).filter(function (e) { return e.health > 0 && String(e.id) === String(op.enemyId || (state.flags && state.flags.perfEnemyId)); })[0];
      var pfLoc = H.locationOf(state, inv);
      var pfOk = E.helpers.runTestThen ? false : false;
      E.helpers.runTestThen(state, op.stat || 'will', 3, rng || Math.random, { inv: inv, investigate: false }, function (ok) {
        if (!ok || !pfEnemy) return;
        if (op.stat === 'will') pfEnemy.doom = Math.max(0, (Number(pfEnemy.doom) || 0) - 1);
        else if (op.stat === 'int') { if (pfLoc && Number(pfLoc.clues) > 0) { pfLoc.clues -= 1; H.gainClues(state, inv, 1, pfLoc); } }
        else if (op.stat === 'agi') { pfEnemy.exhausted = true; pfEnemy.engaged = false; pfEnemy.engagedWith = []; }
        else if (op.stat === 'combat') H.damageEnemy(state, pfEnemy, 2);
        E.helpers.log(state, card.name + '：' + op.stat + ' 检定成功并结算');
      });
      return true;
    }
    if (k === 'discardOtherFour') {
      var dof = 0;
      while (dof < 4 && (inv.hand || []).length > 0) {
        var dofPos = Math.floor((rng || Math.random)() * inv.hand.length);
        var dofId = inv.hand[dofPos];
        if (String(dofId) === String(card.id)) { dofPos = (dofPos + 1) % inv.hand.length; dofId = inv.hand[dofPos]; }
        inv.discard.push(inv.hand.splice(dofPos, 1)[0]);
        dof++;
      }
      E.helpers.log(state, card.name + '：额外弃掉 ' + dof + ' 张手牌');
      return true;
    }
    if (k === 'evadeMayDamage') {
      addEffect(state, { kind: 'evadeMayDamage', invId: inv.id, scope: 'turn', source: card.name });
      E.helpers.log(state, card.name + '：本回合躲避时可以选择造成 1 点伤害');
      return true;
    }
    if (k === 'spellSlotsRite') {
      var ssrSlots = 5;
      H.drawCards(state, inv, ssrSlots);
      var ssrAssets = (inv.assets || []).filter(function (id) { return /法术/.test(String((P.cards[id] || {}).traits || '')); }).length;
      for (var ssrI = 0; ssrI < ssrAssets && (inv.hand || []).length; ssrI++) {
        var ssrPos = Math.floor((rng || Math.random)() * inv.hand.length);
        inv.discard.push(inv.hand.splice(ssrPos, 1)[0]);
      }
      E.helpers.log(state, card.name + '：抽 ' + ssrSlots + ' 张，按 ' + ssrAssets + ' 个有支援的法术槽位弃牌');
      return true;
    }
    if (k === 'noNonEliteAttack') {
      addEffect(state, { kind: 'noNonEliteAttack', invId: inv.id, scope: 'round', source: card.name });
      E.helpers.log(state, card.name + '：本轮非精英敌人不能攻击你');
      return true;
    }
    if (k === 'customCheck') {
      if ((Number(inv.customChecked) || 0) > 0 || (Number(inv.actions) || 0) < 1) return true;
      inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
      inv.customChecked = 1;
      E.helpers.log(state, card.name + '：花费 1 行动，勾选一个升级方框');
      return true;
    }
    if (k === 'playSpellChoice') {
      var pscPool = [];
      (inv.hand || []).forEach(function (id) {
        var d = P.cards[id] || {};
        if (d.type === 'asset' && /法术|仪式/.test(String(d.traits || ''))) pscPool.push({ id: id, source: 'hand' });
      });
      (inv.discard || []).forEach(function (id) {
        var d = P.cards[id] || {};
        if (d.type === 'asset' && /法术|仪式/.test(String(d.traits || ''))) pscPool.push({ id: id, source: 'discard' });
      });
      if (!pscPool.length) return true;
      openPending(state, inv, card.id, card.name, '从手牌或弃牌堆打出一张法术/仪式支援，费用 -3。',
        pscPool.map(function (x, i) {
          return { key: 'psc:' + i, label: (P.cards[x.id] || {}).name + (x.source === 'discard' ? '（弃牌堆）' : '（手牌）') };
        }), { step: 'playSpellPick', pool: pscPool });
      return true;
    }
    if (k === 'chooseTwoStats') {
      state.pendingChoice = {
        id: 'event-09106', inv: inv.id, invName: inv.name, title: card.name, text: '选择两项技能 +1，其余 -1',
        options: [{ key: '09106:will:int', label: '意志与智力 +1' }, { key: '09106:will:combat', label: '意志与战力 +1' },
          { key: '09106:will:agi', label: '意志与敏捷 +1' }, { key: '09106:int:combat', label: '智力与战力 +1' },
          { key: '09106:int:agi', label: '智力与敏捷 +1' }, { key: '09106:combat:agi', label: '战力与敏捷 +1' }],
        data: { cardId: '09106' }
      };
      return true;
    }
    if (k === 'enemyOrDisengageChoice' || k === 'actionOrLoseActionChoice') {
      var optMap = {
        '09107': [{ key: 'move', label: '非精英敌人向最近调查员移动' }, { key: 'disengage', label: '所有敌人解除交战并远离' }],
        '09109': [{ key: 'action', label: '立即行动并随机弃 1 手牌' }, { key: 'lose', label: '下回合少 1 行动并抽 3' }]
      };
      state.pendingChoice = {
        id: 'event-' + op.cardId, inv: inv.id, invName: inv.name, title: card.name, text: '选择一项',
        options: optMap[op.cardId] || [{ key: 'ok', label: '确认' }], data: { cardId: op.cardId }
      };
      E.helpers.log(state, card.name + '：等待选择');
      return true;
    }
    if (k === 'transferResourcesTemp') {
      var trtTarget = chosenInvestigator(state, inv);
      var trtAmount = Number(trtTarget.resources) || 0;
      if (trtTarget !== inv) {
        trtTarget.resources -= trtAmount;
        inv.resources = (Number(inv.resources) || 0) + trtAmount;
        state.tempResourcesRound = state.tempResourcesRound || [];
        state.tempResourcesRound.push({ from: trtTarget.id, to: inv.id, amount: trtAmount });
        E.helpers.log(state, card.name + '：暂借 ' + trtTarget.name + ' 的 ' + trtAmount + ' 资源，轮末归还');
      }
      return true;
    }
    if (k === 'cancelOrRepeat') {
      state.pendingChoice = {
        id: 'event-' + card.id, inv: inv.id, invName: inv.name, title: card.name,
        text: '选择取消本次负面效果或承受后重复一次检定',
        options: [{ key: 'cancel', label: '取消本次伤害/恐惧' }, { key: 'repeat', label: '承受后重试并得到额外效果' }],
        data: { cardId: card.id }
      };
      E.helpers.log(state, card.name + '：等待选择取消或重复');
      return true;
    }
    if (k === 'playFromUnder') {
      var pfu = (inv.underCards || []).shift();
      if (pfu) {
        inv.hand.push(pfu);
        E.helpers.log(state, card.name + '：将底下的卡牌加入手牌并可打出');
      }
      return true;
    }
    if (k === 'redirectEncounter') {
      state.flags = state.flags || {};
      state.flags.redirectNextEncounter = true;
      E.helpers.log(state, card.name + '：下一次遭遇改由选择的调查员结算');
      return true;
    }
    if (k === 'playAssetsDiscount') {
      addEffect(state, {
        kind: 'assetDiscount', count: Number(op.n) || 1, value: Number(op.discount) || 1,
        scope: 'turn', invId: inv.id, source: card.name, assetsUsed: 0
      });
      E.helpers.log(state, card.name + '：本回合打出支援费用减少 ' + (op.discount || 1));
      return true;
    }
    if (k === 'endTurn') {
      inv.turnDone = true;
      state.flags = state.flags || {};
      state.flags.endTurnAfter = true;
      E.helpers.log(state, card.name + '：结束本回合');
      return true;
    }
    if (k === 'statByHorror') {
      var sbhValue = Number(inv.horror) || 0;
      (op.stats || ['combat', 'agi']).forEach(function (st) {
        addEffect(state, { kind: 'testBonus', stat: st, value: sbhValue, scope: 'turn', invId: inv.id, source: card.name });
      });
      E.helpers.log(state, card.name + '：按恐惧值获得 +' + sbhValue + ' 技能');
      return true;
    }
    if (k === 'bountyAllocation') {
      var baEnemy = state.flags && state.flags.lastDefeatedEnemy;
      var baTotal = Math.min(Number(op.max) || 6, Number(baEnemy && baEnemy.health) || 0);
      if (baTotal <= 0) { E.helpers.log(state, card.name + '：没有可分配的赏金'); return true; }
      var baRecipients = (H.livingPlayers(state) || []).filter(function (p) { return p.location === inv.location; });
      if (!baRecipients.length) baRecipients = [inv];
      reopenBounty(state, inv, {
        cardName: card.name, total: baTotal, remaining: baTotal,
        recipientIds: baRecipients.map(function (p) { return p.id; })
      });
      E.helpers.log(state, card.name + '：赏金 ' + baTotal + ' 点等待自行分配');
      return true;
    }
    if (k === 'chooseOwnAssetDoom') {
      var codList = cardInstanceList(inv);
      if (!codList.length) { E.helpers.log(state, card.name + '：没有由你控制的卡牌可放置毁灭'); return true; }
      var codOpts = codList.map(function (x, ix) {
        return { key: 'asset:' + ix, label: (defOf(x.id).name || x.id) + '（现有毁灭 ' + (Number(x.doom) || 0) + '）' };
      });
      openPending(state, inv, card.id, '选择放置毁灭的卡牌', '选择你控制的一张玩家卡牌，放置 1 个毁灭标记。', codOpts, {
        step: 'asset-doom', after: op.after || []
      });
      E.helpers.log(state, card.name + '：等待选择放置毁灭的卡牌');
      return true;
    }
    if (k === 'chooseAssetUses') {
      var cauPlayers = (H.livingPlayers(state) || []).filter(function (p) { return p.location === inv.location; });
      var cauOpts = cauPlayers.filter(function (p) { return cardInstanceList(p).length > 0; }).map(function (p) {
        return { key: 'owner:' + p.id, label: p.name + '（' + cardInstanceList(p).length + ' 个支援）' };
      });
      if (!cauOpts.length) { E.helpers.log(state, card.name + '：所在地点没有可选择的支援'); return true; }
      openPending(state, inv, card.id, '选择支援的控制者', '选择一位所在地点调查员控制的支援。', cauOpts, { step: 'asset-owner' });
      return true;
    }
    if (k === 'searchEncounterChoice') {
      var secPool = state.encounter && state.encounter.deck ? state.encounter.deck : [];
      var secDiscard = op.fromDiscard ? ((state.encounter && state.encounter.discard) || []) : [];
      var secAll = secPool.concat(secDiscard);
      var secTop = op.fromDiscard ? secAll : secAll.slice(-(Number(op.n) || 9));
      var secCandidates = [];
      secTop.forEach(function (c, ix) {
        if (!c || c.type !== 'enemy') return;
        if (c.elite || c.boss || /精英|Elite/i.test(String(c.name || c.traits || ''))) return;
        secCandidates.push({ card: c, index: ix });
      });
      if (!secCandidates.length) { E.helpers.log(state, card.name + '：没有可寻找的非精英敌人'); return true; }
      var secOpts = secCandidates.map(function (c, ix) {
        var secHealth = c.card.health || c.card.enemyHealth || ((E.ENEMIES || {})[c.card.key] || {}).health;
        return { key: 'enc:' + ix, label: (c.card.name || c.card.key || '敌人') + '（生命 ' + (secHealth || '?') + '）' };
      });
      openPending(state, inv, card.id, '选择遭遇敌人', '从查找到的遭遇卡中找出一个非精英敌人。', secOpts, {
        step: 'encounter-pick', candidates: secCandidates, engage: !!op.engage, fromDiscard: !!op.fromDiscard, after: op.after || []
      });
      return true;
    }
    if (k === 'chooseHandShuffle') {
      var chsWeak = (inv.hand || []).filter(function (id) {
        var wd = defOf(id);
        return /weak/i.test(String(wd.subtype || '')) || /弱点/i.test(String(wd.type || ''));
      });
      var chsPool = (inv.hand || []).filter(function (id) { return chsWeak.indexOf(id) < 0; });
      var chsOpts = chsPool.map(function (id) {
        return { key: 'shuffle:' + id, label: '洗回 ' + ((P.cards[id] || {}).name || id) };
      });
      chsOpts.push({ key: 'done', label: '完成洗回并补抽到手牌上限' });
      openPending(state, inv, card.id, '洗回任意数量手牌', '选择要洗回牌库的非弱点手牌；可多次选择，完成后补抽。', chsOpts, {
        step: 'hand-shuffle', shuffled: []
      });
      return true;
    }
    if (k === 'chooseExhaustedOptions') {
      var ceoEnemies = (H.enemiesAt(state, inv.location) || []).filter(function (e) { return e.exhausted && !e.swarm; });
      if (!ceoEnemies.length) { E.helpers.log(state, card.name + '：没有横置的非蜂拥敌人'); return true; }
      var ceoOpts = [
        { key: 'res2', label: '获得 2 资源' },
        { key: 'dmg2', label: '对该敌人造成 2 点伤害' },
        { key: 'clue1', label: '发现所在地点 1 个线索' },
        { key: 'draw1', label: '抽取 1 张卡牌' }
      ];
      openPending(state, inv, card.id, '逐敌选择不同选项', '为 ' + ceoEnemies[0].name + ' 选择一个选项；每个敌人必须选择不同选项。', ceoOpts, {
        step: 'exhaust-options', enemyIds: ceoEnemies.map(function (e) { return e.id; }), used: [], index: 0
      });
      return true;
    }
    if (k === 'chooseOtherHand') {
      var cohOthers = (H.livingPlayers(state) || []).filter(function (p) {
        return p.location === inv.location && String(p.id) !== String(inv.id);
      });
      var cohOpts = cohOthers.map(function (p) {
        return { key: 'other:' + p.id, label: p.name + '（手牌 ' + (p.hand || []).length + '）' };
      });
      if (!cohOpts.length) { E.helpers.log(state, card.name + '：所在地点没有其他调查员'); return true; }
      openPending(state, inv, card.id, '选择查看手牌的调查员', '查看另一位所在地点调查员的手牌并选择一张打出。', cohOpts, { step: 'other-hand-owner' });
      return true;
    }
    if (k === 'chooseSafeLocation') {
      var cslLocs = Object.keys(state.locations || {}).filter(function (id) {
        var l = state.locations[id];
        return l && l.revealed && l.inPlay !== false && !(H.enemiesAt(state, id) || []).length;
      });
      if (!cslLocs.length) { E.helpers.log(state, card.name + '：没有可移动的安全地点'); return true; }
      var cslOpts = cslLocs.map(function (id) { return { key: 'loc:' + id, label: state.locations[id].name || id }; });
      openPending(state, inv, card.id, '选择安全地点', '移动到一个没有敌人的已揭示地点。', cslOpts, {
        step: 'safe-location', endTurn: !!op.endTurn
      });
      return true;
    }
    if (k === 'chooseDiscardAlly') {
      var cdaCandidates = [];
      (state.players || []).forEach(function (p) {
        (p.discard || []).forEach(function (id, ix) {
          var def = defOf(id);
          if (def.type !== 'asset') return;
          if (!(/盟友|Ally/i.test(String(def.traits || def.subtype || '')) || def.ally || def.healthSoak || def.sanitySoak)) return;
          cdaCandidates.push({ ownerId: p.id, ownerName: p.name, index: ix, id: id, name: def.name || id });
        });
      });
      if (!cdaCandidates.length) { E.helpers.log(state, card.name + '：任意弃牌堆没有盟友支援'); return true; }
      var cdaOpts = cdaCandidates.map(function (c, ix) {
        return { key: 'ally:' + ix, label: c.name + '（' + c.ownerName + ' 弃牌堆）' };
      });
      openPending(state, inv, card.id, '选择弃牌堆盟友', '选择任意玩家弃牌堆中的一个盟友支援，免费放置入场。', cdaOpts, {
        step: 'discard-ally', temp: !!op.temp, candidates: cdaCandidates
      });
      return true;
    }
    if (k === 'clearDoomFromCard') {
      var cdcCandidates = [];
      var cdcPlayers = op.area === 'location' ? (H.livingPlayers(state) || []).filter(function (p) { return p.location === inv.location; }) : [inv];
      cdcPlayers.forEach(function (p) {
        cardInstanceList(p).forEach(function (inst, ix) {
          if ((Number(inst.doom) || 0) <= 0) return;
          var instDef = defOf(inst.id) || {};
          if (op.area === 'location' && (inst.elite || instDef.elite || instDef.boss)) return;
          cdcCandidates.push({ ownerId: p.id, ownerName: p.name, id: inst.id, index: ix, doom: Number(inst.doom) || 0, name: (defOf(inst.id).name || inst.id) });
        });
      });
      if (op.area === 'location') {
        (state.enemies || []).forEach(function (e) {
          if (e.location !== inv.location || (Number(e.health) || 0) <= 0 || (Number(e.doom) || 0) <= 0) return;
          if (isEliteEnemy(e)) return;
          cdcCandidates.push({ enemyId: e.id, id: e.key || e.cardId, doom: Number(e.doom) || 0, name: e.name || e.key || '敌人' });
        });
      } else if ((Number(inv.doom) || 0) > 0) {
        cdcCandidates.push({ investigatorId: inv.id, id: 'investigator', doom: Number(inv.doom) || 0, name: inv.name || '调查员' });
      }
      (state.attachments || []).forEach(function (a, ix) {
        if ((Number(a.doom) || 0) <= 0) return;
        if (op.area === 'location') {
          if (String(a.targetType) === 'enemy') {
            var cdcTargetEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(a.targetId); })[0];
            if (cdcTargetEnemy && isEliteEnemy(cdcTargetEnemy)) return;
          }
          if (isEliteEnemy(a)) return;
        }
        if (op.area === 'own' && String(a.ownerId) !== String(inv.id)) return;
        cdcCandidates.push({ attachmentIndex: ix, id: a.cardId, doom: Number(a.doom) || 0, name: a.name || (P.cards[a.cardId] || {}).name || a.cardId });
      });
      if (!cdcCandidates.length) { E.helpers.log(state, card.name + '：没有带毁灭标记的可选卡牌'); return true; }
      var cdcOpts = cdcCandidates.map(function (c, ix) {
        return { key: 'doom:' + ix, label: c.name + '（毁灭 ' + c.doom + '）' };
      });
      openPending(state, inv, card.id, '选择清除毁灭的卡牌', '选择一张卡牌，移除其上所有毁灭标记。', cdcOpts, {
        step: 'clear-doom-card', candidates: cdcCandidates
      });
      return true;
    }
    return false;
  }

  function runOps(state, inv, ops, card, rng, ctx) {
    var H = E.helpers;
    ctx = ctx || {};
    var opsAborted = false;
    var opsEnemy = enemyOf(state, inv);
    (ops || []).forEach(function (op, opIndex) {
      if (opsAborted) return;
      if (String(op.k || '').indexOf('b15:') === 0) { b15RunOp(state, inv, op, card, rng); return; }
      if (String(op.k || '').indexOf('b16:') === 0) { b16RunOp(state, inv, op, card, rng); return; }
      var concealedTargets = concealedEffectTargets(state, inv, op);
      if (!ctx.used && !state.pendingChoice && concealedTargets.length) {
        var concealedOptions = concealedEffectOptions(state, inv, concealedTargets);
        if (!concealedOptions.length) return;
        ctx.used = true;
        opsAborted = true;
        state.pendingChoice = {
          id: 'concealedEffectChoice',
          kind: 'concealedEffectChoice',
          inv: inv.id,
          invName: inv.name,
          title: '隐匿迷你卡',
          text: '这个效果原本会自动' + concealedEffectLabel(op)
            + '。是否改为揭露1张隐匿迷你卡？',
          data: {
            cardId: '__concealed__',
            step: 'concealedEffectChoice',
            card: { id: card && card.id, name: card && card.name },
            resumeOps: (ops || []).slice(opIndex),
            restOps: (ops || []).slice(opIndex + 1),
            exposeOptions: concealedOptions
          },
          options: [{ key: 'normal', label: '按原效果结算' }].concat(concealedOptions)
        };
        return;
      }
      if (op.k === 'damage' || op.k === 'defeat') {
        var e = enemyOf(state, inv) || opsEnemy;
        if (!e) return;
        var n = op.k === 'defeat' ? Math.max(1, Number(e.health) || 1) : op.n;
        H.damageEnemy(state, e, n);
      } else if (op.k === 'evade') {
        var ev = enemyOf(state, inv) || opsEnemy;
        if (ev) { ev.exhausted = true; ev.engaged = false; E.helpers.log(state, '自动躲避：' + ev.name); }
      } else if (op.k === 'clue') {
        var loc = H.locationOf(state, inv);
        for (var i = 0; i < op.n && loc.clues > 0; i++) {
          loc.clues -= 1;
          H.gainClues(state, inv, 1, loc);
        }
        E.helpers.log(state, '发现 ' + op.n + ' 个线索');
      } else if (op.k === 'resources') {
        inv.resources += op.n;
        E.helpers.log(state, '获得 ' + op.n + ' 点资源');
      } else if (op.k === 'draw') {
        H.drawCards(state, inv, op.n);
        E.helpers.log(state, '抽 ' + op.n + ' 张牌');
      } else if (op.k === 'heal') {
        if (op.what === 'damage') E.healInvestigator(state, inv, 'damage', op.n);
        else E.healInvestigator(state, inv, 'horror', op.n);
      } else if (op.k === 'healTarget') {
        var htOpts = [];
        (state.players || []).forEach(function (pl, pi) {
          if (pl.location !== inv.location) return;
          htOpts.push({ key: 'pi:' + pi, label: (pl.name || '调查员') + '（伤害 ' + (pl.damage || 0) + '/恐惧 ' + (pl.horror || 0) + '）', kind: 'player', pid: pl.id, pi: pi });
          (pl.assetInstances || []).forEach(function (x, xi) {
            var d = defOf(x.id) || {};
            if (String(d.traits || '').indexOf('盟友') < 0) return;
            htOpts.push({ key: 'a:' + pi + ':' + xi, label: (d.name || x.id) + '（伤害 ' + (x.damage || 0) + '）', kind: 'asset', pid: pl.id, pi: pi, xi: xi });
          });
        });
        var htApply = function (o) {
          var owner = (state.players || [])[Number(o.pi)];
          if (!owner) return;
          if (o.kind === 'player') {
            if (op.what === 'damage') owner.damage = Math.max(0, (owner.damage || 0) - op.n);
            else owner.horror = Math.max(0, (owner.horror || 0) - op.n);
          } else {
            var ax = (owner.assetInstances || [])[Number(o.xi)];
            if (ax) {
              if (op.what === 'damage') ax.damage = Math.max(0, (ax.damage || 0) - op.n);
              else ax.horror = Math.max(0, (ax.horror || 0) - op.n);
            }
          }
          E.helpers.log(state, card.name + '：治愈 ' + o.label.split('（')[0] + ' ' + op.n + ' 点' + (op.what === 'damage' ? '伤害' : '恐惧'));
        };
        var htPositive = htOpts.filter(function (o) {
          var owner = (state.players || [])[Number(o.pi)];
          if (!owner) return false;
          if (o.kind === 'player') return op.what === 'damage' ? (owner.damage > 0) : (owner.horror > 0);
          var as = (owner.assetInstances || [])[Number(o.xi)];
          return as && (op.what === 'damage' ? (as.damage || 0) > 0 : (as.horror || 0) > 0);
        });
        if (htPositive.length === 1) htApply(htPositive[0]);
        else if (htPositive.length > 1) openPending(state, inv, card.id, card.name, '选择要治愈的调查员或盟友支援。', htPositive, { step: 'healTarget', amount: op.n, what: op.what || 'damage' });
      } else if (op.k === 'healTotal') {
        var healLeft = op.n;
        var pool = [inv].concat((inv.assets || []).map(function (id) {
          return (inv.assetInstances || []).filter(function (x) { return String(x.id) === String(id); })[0];
        }).filter(Boolean));
        pool.forEach(function (p) {
          if (healLeft <= 0) return;
          var key = op.what === 'damage' ? 'damage' : 'horror';
          var cur = Number(p[key]) || 0;
          var used = Math.min(cur, healLeft);
          p[key] = cur - used;
          healLeft -= used;
        });
        E.helpers.log(state, '治愈总计 ' + (op.n - healLeft) + ' 点' + (op.what === 'damage' ? '伤害' : '恐惧'));
      } else if (op.k === 'healPerSpellSlot') {
        var spellIds = (inv.assets || []).concat((inv.assetInstances || []).map(function (a) { return a.id; }));
        var spellN = spellIds.filter(function (id, ix) {
          return spellIds.indexOf(id) === ix && /法术/.test(String((P.cards[id] || {}).traits || ''));
        }).length;
        if (op.what === 'choice' && spellN > 0) {
          openPending(state, inv, card.id, card.name, '每有一个法术槽位，治愈 1 点伤害或 1 点恐惧。',
            [{ key: 'damage', label: '治愈 1 点伤害' }, { key: 'horror', label: '治愈 1 点恐惧' }],
            { step: 'healPerSpellSlot', remaining: spellN });
        } else {
          if (op.what === 'damage') inv.damage = Math.max(0, (Number(inv.damage) || 0) - spellN);
          else if (op.what !== 'choice') inv.horror = Math.max(0, (Number(inv.horror) || 0) - spellN);
          E.helpers.log(state, card.name + '：按 ' + spellN + ' 个法术槽位治愈');
        }
      } else if (op.k === 'clearDoom') {
        if (state.agenda) state.agenda.doom = 0;
        (state.attachments || []).forEach(function (a) { a.doom = 0; });
        E.helpers.log(state, card.name + '：移除毁灭标记');
      } else if (op.k === 'teamEachDraw') {
        var tdList = (state.players || []).filter(function (p) {
          return p.location === inv.location && !p.defeated && !p.resigned;
        });
        tdList.forEach(function (p) { H.drawCards(state, p, op.n); });
        E.helpers.log(state, card.name + '：本地点 ' + tdList.length + ' 位调查员各抽 ' + op.n + ' 张');
      } else if (op.k === 'teamEachResources') {
        var trList = (state.players || []).filter(function (p) {
          return p.location === inv.location && !p.defeated && !p.resigned;
        });
        trList.forEach(function (p) { p.resources += op.n; });
        E.helpers.log(state, card.name + '：本地点 ' + trList.length + ' 位调查员各获得 ' + op.n + ' 资源');
      } else if (op.k === 'duoResources' || op.k === 'duoDrawResources') {
        var duoTarget = chosenInvestigator(state, inv);
        if (!duoTarget || String(duoTarget.id) === String(inv.id)) {
          E.helpers.log(state, card.name + '：没有可选择的另一位调查员');
        } else {
          var duoN = Number(op.resources || op.n) || 0;
          if (duoN) { inv.resources += duoN; duoTarget.resources += duoN; }
          if (op.draw) { H.drawCards(state, inv, op.draw); H.drawCards(state, duoTarget, op.draw); }
          E.helpers.log(state, card.name + '：' + inv.name + ' 与 ' + duoTarget.name + ' 各获得 ' + duoN + ' 资源' + (op.draw ? '、各抽 ' + op.draw + ' 张' : ''));
        }
      } else if (op.k === 'recoverDiscardAny') {
        var rdaCand = [];
        (inv.discard || []).forEach(function (id, ix) {
          var rdc = defOf(id) || {};
          if (op.maxXp == null || (Number(rdc.xp) || 0) <= op.maxXp) rdaCand.push({ ix: ix, id: id, name: rdc.name || id });
        });
        if (rdaCand.length === 1) {
          var rdId = inv.discard.splice(rdaCand[0].ix, 1)[0];
          inv.hand.push(rdId);
          E.helpers.log(state, card.name + '：将 ' + rdaCand[0].name + ' 加入手牌');
        } else if (rdaCand.length > 1) {
          openPending(state, inv, card.id, card.name, '选择弃牌堆中一张等级 0 的卡牌加入手牌。',
            rdaCand.map(function (x) { return { key: 'rd:' + x.ix, label: x.name }; }),
            { step: 'recoverDiscard' });
          E.helpers.log(state, card.name + '：等待选择要回收的卡牌');
        }
      } else if (op.k === 'clearThreats') {
        inv.threats = [];
        E.helpers.log(state, card.name + '：弃掉威胁区域全部卡牌');
      } else if (op.k === 'targetInvestigatorDraw') {
        var td = chosenInvestigator(state, inv);
        H.drawCards(state, td, op.n);
        E.helpers.log(state, card.name + '：' + td.name + ' 抽 ' + op.n + ' 张牌');
      } else if (op.k === 'targetSearchTop') {
        var tsTarget = chosenInvestigator(state, inv);
        var tsN = Math.max(1, Number(op.n) || 6);
        var tsTop = (tsTarget.deck || []).slice(-tsN);
        if (tsTop.length <= 1) {
          if (tsTop.length === 1) {
            tsTarget.deck.pop();
            tsTarget.hand.push(tsTop[0]);
            E.helpers.log(state, card.name + '：' + tsTarget.name + ' 从牌库顶找到 ' + ((P.cards[tsTop[0]] || {}).name || tsTop[0]));
          } else E.helpers.log(state, card.name + '：' + tsTarget.name + ' 牌库为空');
        } else {
          openPending(state, inv, card.id, card.name, '从 ' + (tsTarget.name || tsTarget.id) + ' 的牌库顶 ' + tsTop.length + ' 张中找一张。',
            tsTop.map(function (cid, ix) { return { key: 'st:' + ix, label: (P.cards[cid] || {}).name || cid }; }),
            { step: 'targetSearchTop', targetId: tsTarget.id, n: tsTop.length });
        }
      } else if (op.k === 'targetInvestigatorHeal') {
        var th = chosenInvestigator(state, inv);
        if (op.what === 'damage') th.damage = Math.max(0, (Number(th.damage) || 0) - op.n);
        else th.horror = Math.max(0, (Number(th.horror) || 0) - op.n);
        E.helpers.log(state, card.name + '：' + th.name + ' 治愈 ' + op.n + ' 点' + (op.what === 'damage' ? '伤害' : '恐惧'));
      } else if (op.k === 'readyAsset') {
        var readyPool = (inv.assetInstances || []).filter(function (x) {
          if (!op.trait) return x.exhausted;
          return x.exhausted && String(((P.cards[x.id] || {}).traits) || '').indexOf(op.trait) >= 0;
        });
        var readyOne = readyPool[0];
        if (readyOne) {
          readyOne.exhausted = false;
          E.helpers.log(state, card.name + '：重整 ' + ((P.cards[readyOne.id] || {}).name || readyOne.id));
        }
      } else if (op.k === 'engageAll') {
        var locals = H.enemiesAt(state, inv.location) || [];
        locals.forEach(function (e) {
          e.engaged = true;
          e.engagedWith = (e.engagedWith || []).indexOf(inv.id) >= 0 ? e.engagedWith : (e.engagedWith || []).concat([inv.id]);
        });
        state.flags = state.flags || {};
        state.flags.lastEngagedCount = locals.length;
        E.helpers.log(state, card.name + '：与 ' + locals.length + ' 个敌人交战');
      } else if (op.k === 'disengageAll') {
        var wasEngaged = 0;
        (state.enemies || []).forEach(function (e) {
          if ((e.engagedWith || []).some(function (id) { return String(id) === String(inv.id); })) {
            e.engagedWith = (e.engagedWith || []).filter(function (id) { return String(id) !== String(inv.id); });
            e.engaged = (e.engagedWith || []).length > 0;
            wasEngaged++;
          }
        });
        E.helpers.log(state, card.name + '：与 ' + wasEngaged + ' 个敌人解除交战');
      } else if (op.k === 'defeatEngaged') {
        var defeated = 0;
        (state.enemies || []).slice().forEach(function (e) {
          if (!(e.engagedWith || []).some(function (id) { return String(id) === String(inv.id); })) return;
          if (isEliteEnemy(e)) return;
          H.damageEnemy(state, e, Math.max(1, Number(e.health) || 1));
          defeated++;
        });
        E.helpers.log(state, card.name + '：击败 ' + defeated + ' 个交战中的非精英敌人');
      } else if (op.k === 'drawPerEngaged') {
        var engN = Number((state.flags && state.flags.lastEngagedCount) || 0);
        H.drawCards(state, inv, engN * op.n);
        E.helpers.log(state, card.name + '：按交战数抽取 ' + (engN * op.n) + ' 张');
      } else if (op.k === 'shuffleDiscard') {        var moved = (inv.discard || []).length;
        inv.deck = (inv.deck || []).concat(inv.discard || []);
        inv.discard = [];
        for (var sd = inv.deck.length - 1; sd > 0; sd--) {
          var sj2 = Math.floor(Math.random() * (sd + 1));
          var tmp2 = inv.deck[sd]; inv.deck[sd] = inv.deck[sj2]; inv.deck[sj2] = tmp2;
        }
        E.helpers.log(state, card.name + '：弃牌堆 ' + moved + ' 张洗入牌库');
      } else if (op.k === 'recoverDiscard') {
        var recovered = 0;
        for (var rd = (inv.discard || []).length - 1; rd >= 0 && recovered < op.n; rd--) {
          var rc = P.cards[inv.discard[rd]] || {};
          if (!op.trait || String(rc.traits || '').indexOf(op.trait) >= 0) {
            inv.hand.push(inv.discard.splice(rd, 1)[0]);
            recovered++;
          }
        }
        E.helpers.log(state, card.name + '：从弃牌堆返回 ' + recovered + ' 张[[' + (op.trait || '') + ']]到手牌');
      } else if (op.k === 'drawEncounter') {
        H.drawEncounter(state, rng || Math.random, inv);
        E.helpers.log(state, card.name + '：抽取遭遇牌库顶');
      } else if (op.k === 'doom') {
        if (state.agenda) H.addDoom(state, op.n);
        E.helpers.log(state, card.name + '：密谋放置 ' + op.n + ' 个毁灭标记');
      } else if (op.k === 'removeDoom') {
        if (state.agenda) state.agenda.doom = Math.max(0, (Number(state.agenda.doom) || 0) - op.n);
        E.helpers.log(state, card.name + '：移除 ' + op.n + ' 个毁灭标记');
      } else if (op.k === 'placeClue') {
        var placeLoc = H.locationOf(state, inv);
        if (placeLoc) placeLoc.clues = (Number(placeLoc.clues) || 0) + op.n;
        E.helpers.log(state, card.name + '：向地点放置 ' + op.n + ' 个线索');
      } else if (op.k === 'moveMany') {
        for (var mm = 0; mm < op.n; mm++) {
          var mLoc = state.locations[inv.location];
          var mNext = mLoc && mLoc.links && mLoc.links[0];
          if (!mNext || !H.moveInvestigator(state, inv, mNext, { noEngage: /敌人不会与你交战/.test(card.text || '') })) break;
          E.helpers.log(state, card.name + '：移动到 ' + (state.locations[mNext].name || mNext));
        }
      } else if (op.k === 'moveSafe') {
        var safe = Object.keys(state.locations).filter(function (id) {
          var l = state.locations[id];
          return l && l.revealed && (H.enemiesAt(state, id) || []).length === 0;
        })[0];
        if (safe && H.moveInvestigator(state, inv, safe, {})) E.helpers.log(state, card.name + '：移动到 ' + (state.locations[safe].name || safe));
      } else if (op.k === 'resourcesPerClass') {
        var classes = {};
        (inv.assets || []).forEach(function (id) { var cl = (P.cards[id] || {}).class || (P.cards[id] || {}).faction; if (cl && cl !== 'neutral') classes[cl] = 1; });
        var classN = Object.keys(classes).length;
        inv.resources += classN * op.n;
        E.helpers.log(state, card.name + '：' + classN + ' 个职阶，获得 ' + (classN * op.n) + ' 资源');
      } else if (op.k === 'drawByClues') {
        var clueN = Math.min(Number(op.max) || 5, Number(inv.clues) || 0);
        H.drawCards(state, inv, clueN);
        E.helpers.log(state, card.name + '：按线索抽取 ' + clueN + ' 张');
      } else if (op.k === 'healEnemyHorror') {
        var hTarget = enemyOf(state, inv);
        if (hTarget) {
          inv.horror = Math.max(0, (Number(inv.horror) || 0) - (Number(hTarget.horror) || 0));
          E.helpers.log(state, card.name + '：按 ' + hTarget.name + ' 恐惧值治愈恐惧');
        }
      } else if (op.k === 'purgeCurseByBless') {
        var blessN = (state.chaos || []).filter(function (t) { return t === 'bless'; }).length;
        var removedCurse = 0;
        for (var pc = 0; pc < blessN; pc++) {
          var ci = (state.chaos || []).indexOf('curse');
          if (ci < 0) break;
          state.chaos.splice(ci, 1);
          removedCurse++;
        }
        inv.resources += removedCurse;
        E.helpers.log(state, card.name + '：移除 ' + removedCurse + ' 个[curse]，获得 ' + removedCurse + ' 资源');
      } else if (op.k === 'damageArea') {
        var areaId = state.playTarget && state.locations[state.playTarget] ? state.playTarget : inv.location;
        var areaEnemies = H.enemiesAt(state, areaId) || [];
        areaEnemies.forEach(function (e) { H.damageEnemy(state, e, op.n); });
        var areaPlayers = H.livingPlayers(state).filter(function (p) { return p.location === areaId; });
        areaPlayers.forEach(function (p) { H.takeDamage(state, p, op.n, {}); });
        E.helpers.log(state, card.name + '：对 ' + ((state.locations[areaId] && state.locations[areaId].name) || areaId) + ' 的每个敌人和调查员各造成 ' + op.n + ' 点伤害');
      } else if (op.k === 'self') {
        if (op.what === 'damage') inv.damage += op.n;
        else inv.horror += op.n;
      } else if (op.k === 'attack') {
        var atk = enemyOf(state, inv);
        if (atk) {
          H.takeDamage(state, inv, Number(atk.damage) || 0, {});
          H.takeHorror(state, inv, Number(atk.horror) || 0, {});
          E.helpers.log(state, '敌人攻击：' + atk.name);
        }
      } else if (op.k === 'pullEnemy') {
        var pulled = null;
        if (state.playTarget) pulled = (state.enemies || []).filter(function (e) { return String(e.id) === String(state.playTarget); })[0] || null;
        if (!pulled) pulled = enemyOf(state, inv);
        if (!pulled) {
          var pullLinks = [inv.location].concat(((state.locations[inv.location] || {}).links) || []);
          pulled = (state.enemies || []).filter(function (e) { return !isEliteEnemy(e) && pullLinks.indexOf(e.location) >= 0; })[0] || null;
        }
        if (pulled) {
          pulled.location = inv.location;
          pulled.engaged = true;
          pulled.engagedWith = [inv.id];
          E.helpers.log(state, card.name + '：将 ' + pulled.name + ' 移动至所在地点并交战');
        }
      } else if (op.k === 'resourcesFromEnemy') {
        var resEnemy = enemyOf(state, inv);
        if (resEnemy) {
          var gain = (Number(resEnemy.damage) || 0) + (Number(resEnemy.horror) || 0);
          inv.resources += gain;
          E.helpers.log(state, card.name + '：从 ' + resEnemy.name + ' 获得 ' + gain + ' 资源');
        }
      } else if (op.k === 'swapWithEnemy') {
        var swapEnemy = enemyOf(state, inv);
        if (swapEnemy && !isEliteEnemy(swapEnemy)) {
          var oldLoc = inv.location;
          inv.location = swapEnemy.location;
          swapEnemy.location = oldLoc;
          swapEnemy.engaged = false;
          swapEnemy.engagedWith = [];
          E.helpers.log(state, card.name + '：与 ' + swapEnemy.name + ' 交换位置');
        }
      } else if (op.k === 'enemyToEncounter') {
        var goneEnemy = enemyOf(state, inv);
        if (goneEnemy) {
          if (E.detachEnemyAttachments) E.detachEnemyAttachments(state, goneEnemy);
          state.enemies = (state.enemies || []).filter(function (e) { return e !== goneEnemy; });
          state.encounter = state.encounter || { deck: [], discard: [] };
          var encCard = { key: String(goneEnemy.id), name: goneEnemy.name, text: '来自玩家卡牌效果' };
          if (op.where === 'top') state.encounter.deck.push(encCard);
          else state.encounter.deck.unshift(encCard);
          E.helpers.log(state, card.name + '：将 ' + goneEnemy.name + ' 放到遭遇牌库' + (op.where === 'top' ? '顶' : '底'));
        }
      } else if (op.k === 'weakenEnemy') {
        var weakEnemy = enemyOf(state, inv);
        if (weakEnemy && !isEliteEnemy(weakEnemy)) {
          if (op.damage) weakEnemy.damage = Math.max(0, (Number(weakEnemy.damage) || 0) + op.damage);
          if (op.horror) weakEnemy.horror = Math.max(0, (Number(weakEnemy.horror) || 0) + op.horror);
          if (op.blank) weakEnemy.blankText = true;
          if (op.fight) weakEnemy.fight = (Number(weakEnemy.fight) || 0) + op.fight;
          if (op.evade) weakEnemy.evade = (Number(weakEnemy.evade) || 0) + op.evade;
          addEffect(state, { kind: 'enemyWeaken', scope: op.scope || 'phase', enemyId: weakEnemy.id, damage: op.damage || 0, horror: op.horror || 0, blank: !!op.blank, fight: op.fight || 0, evade: op.evade || 0, source: card.name });
          E.helpers.log(state, card.name + '：' + weakEnemy.name + ' 本阶段被弱化');
        }
      } else if (op.k === 'nextTestBonus') {
        var bonusWho = op.target === 'investigator' ? chosenInvestigator(state, inv) : inv;
        addEffect(state, { kind: 'testBonus', value: op.value, scope: 'nextTest', consume: 'test', invId: bonusWho.id, source: card.name });
        E.helpers.log(state, card.name + '：' + (bonusWho.name || bonusWho.id) + ' 下一次检定 +' + op.value);
      } else if (op.k === 'targetGuidance') {
        var tgPool = (state.players || []).filter(function (p) {
          return p && !p.defeated && !p.resigned && String(p.id) !== String(inv.id)
            && p.location === inv.location && (!op.requireNotActed || !p.turnDone);
        });
        if (!tgPool.length) {
          E.helpers.log(state, card.name + '：没有可指导的调查员');
          return true;
        }
        if (tgPool.length === 1) {
          var guided = tgPool[0];
          if (op.actions) addEffect(state, { kind: 'extraAction', value: op.actions, scope: 'round', invId: guided.id, source: card.name });
          if (op.statBonus) addEffect(state, { kind: 'testBonus', value: op.statBonus, stat: 'all', scope: 'round', invId: guided.id, source: card.name });
          E.helpers.log(state, card.name + '：' + (guided.name || guided.id) + ' 获得额外行动' + (op.statBonus ? '与全技能 +' + op.statBonus : ''));
        } else {
          openPending(state, inv, card.id, card.name, '选择本轮尚未行动的同地点调查员。',
            tgPool.map(function (p) { return { key: 'tg:' + p.id, label: p.name || p.id }; }),
            { step: 'targetGuidance', actions: op.actions || 1, statBonus: op.statBonus || 0 });
          return true;
        }
      } else if (op.k === 'targetPlayAlly') {
        var allyOwner = chosenInvestigator(state, inv);
        var allyHand = (allyOwner.hand || []).map(function (id, ix) { return { id: id, ix: ix }; }).filter(function (x) {
          var def = defOf(x.id) || {};
          return def.type === 'asset' && String(def.traits || '').indexOf('盟友') >= 0;
        });
        if (allyHand.length > 1) {
          openPending(state, inv, card.id, card.name, '选择 ' + (allyOwner.name || allyOwner.id) + ' 要打出的盟友支援。',
            allyHand.map(function (x) { return { key: 'al:' + x.ix, label: (defOf(x.id) || {}).name || x.id }; }),
            { step: 'targetPlayAlly', ownerId: allyOwner.id, free: !!op.free, discount: op.discount || 0 });
        } else if (allyHand.length === 1) {
          var played = E.playAssetFrom(state, allyOwner, allyHand[0].id, { source: 'hand', free: !!op.free, discount: op.discount || 0, spendAction: false });
          if (played && played.ok) E.helpers.log(state, card.name + '：' + (allyOwner.name || allyOwner.id) + ' 打出盟友 ' + ((P.cards[allyHand[0].id] || {}).name || allyHand[0].id));
        } else {
          E.helpers.log(state, card.name + '：' + (allyOwner.name || allyOwner.id) + ' 手牌中没有盟友支援');
        }
      } else if (op.k === 'callOfTruth') {
        var ctDests = Object.keys(state.locations || {}).filter(function (lid) {
          var l = state.locations[lid];
          return l && lid !== inv.location && !l.revealed && E.helpers.nextStepToward(state, inv.location, lid);
        });
        if (!ctDests.length) {
          H.log(state, card.name + '：没有可前往的未揭示地点');
        } else {
          openPending(state, inv, card.id, card.name, '选择一个未揭示的地点，沿最短路径逐格移动，直到进入或被揭示/交战/阻挡打断。',
            ctDests.map(function (lid) { return { key: 'ct:' + lid, label: (state.locations[lid].name || lid) }; }),
            { step: 'callOfTruth' });
        }
      } else if (op.k === 'trackPreyClues') {
        var tpcPool = (state.enemies || []).filter(function (e) { return e.health > 0 && e.location && e.location !== inv.location; });
        if (!tpcPool.length) {
          H.log(state, card.name + '：所在地点以外没有敌人');
        } else {
          openPending(state, inv, card.id, card.name, '选择要追踪的敌人。',
            tpcPool.map(function (e) { return { key: 'trc2:' + e.id, label: (e.name || e.id) + '（' + ((state.locations[e.location] || {}).name || e.location) + '）' } }),
            { step: 'trackPreyClues' });
        }
      } else if (op.k === 'parallelFate') {
        var pfPlayers = (state.players || []).filter(function (pl) { return !pl.defeated && (pl.deck || []).length >= 6; });
        if (!pfPlayers.length) {
          H.log(state, card.name + '：没有可查看的调查员牌库');
        } else {
          openPending(state, inv, card.id, card.name, '选择查看哪位调查员的牌库顶 6 张。',
            pfPlayers.map(function (pl) { return { key: 'pf:' + pl.id, label: pl.name + ' 的牌库' }; }),
            { step: 'parallelFatePick' });
        }
      } else if (op.k === 'trackPrey') {
        var trPool = (state.enemies || []).filter(function (e) { return e.health > 0 && e.location && e.location !== inv.location; });
        if (!trPool.length) {
          H.log(state, card.name + '：所在地点以外没有敌人');
        } else {
          openPending(state, inv, card.id, card.name, '选择要追踪的敌人。',
            trPool.map(function (e) { return { key: 'tr:' + e.id, label: (e.name || e.id) + '（' + ((state.locations[e.location] || {}).name || e.location) + '）' } }),
            { step: 'trackPrey' });
        }
      } else if (op.k === 'attackWithDiscard') {
        var awdMax = Number(op.max) || 2;
        var awdOpts = [];
        (inv.hand || []).forEach(function (cid, ix) {
          awdOpts.push({ key: 'dad:' + ix, label: ((E.CARDS[cid] || P.cards[cid] || {}).name || cid) });
        });
        awdOpts.push({ key: 'dad:done', label: '不再弃牌，选择攻击目标' });
        openPending(state, inv, card.id, card.name, '作为额外费用，你可以最多弃掉 ' + awdMax + ' 张手牌；每弃 1 张，本次攻击获得加成。',
          awdOpts, { step: 'attackWithDiscardCost', stat: op.stat, bonusPer: Number(op.bonusPer) || 0, damagePer: Number(op.damagePer) || 0, max: awdMax, count: 0 });
      } else if (op.k === 'discardForSkill') {
        var dfsHand = [], dfsPlay = [];
        (inv.hand || []).forEach(function (cid) {
          var d = E.CARDS[cid] || P.cards[cid] || {};
          if (d.type === 'asset' && /道具/.test(String(d.traits || '')) && /Hand|手/.test(String(d.slot || ''))) dfsHand.push(cid);
        });
        (inv.assetInstances || []).forEach(function (inst, ix) {
          var d = E.CARDS[inst.id] || P.cards[inst.id] || {};
          if (d.type === 'asset' && /道具/.test(String(d.traits || '')) && /Hand|手/.test(String(d.slot || ''))) dfsPlay.push({ inst: inst, index: ix, card: d });
        });
        if (!dfsHand.length && !dfsPlay.length) {
          H.log(state, card.name + '：没有可弃掉的手部道具');
        } else {
          var dfsOpts = [];
          dfsHand.forEach(function (cid) {
            var nm = ((E.CARDS[cid] || P.cards[cid] || {}).name || cid) + '（手牌，费用 ' + ((E.CARDS[cid] || P.cards[cid] || {}).cost || 0) + '）';
            dfsOpts.push({ key: 'ds:h:' + cid, label: nm });
          });
          dfsPlay.forEach(function (p2) {
            dfsOpts.push({ key: 'ds:p:' + p2.index, label: (p2.card.name || p2.inst.id) + '（场上，费用 ' + (p2.card.cost || 0) + '）' });
          });
          openPending(state, inv, card.id, card.name, '选择并弃掉一张占用手部槽位的道具支援，作为额外费用。', dfsOpts,
            { step: 'discardForSkillPick', stat: op.stat, trait: op.trait || '道具' });
        }
      } else if (op.k === 'trailPrey') {
        var tpDeck = (state.encounter && state.encounter.deck) || [];
        var tpStart = Math.max(0, tpDeck.length - 9);
        var tpCands = [];
        for (var tpi = tpDeck.length - 1; tpi >= tpStart; tpi--) {
          var tpc = tpDeck[tpi];
          if (tpc && tpc.type === 'enemy') tpCands.push({ card: tpc, absIndex: tpi });
        }
        if (!tpCands.length) {
          H.log(state, card.name + '：遭遇牌库顶 9 张没有敌人');
        } else {
          openPending(state, inv, card.id, card.name, '从遭遇牌库顶 9 张中找出一个敌人并抽取。',
            tpCands.map(function (c, ix) { return { key: 'tp:' + ix, label: c.card.name || c.card.key || '敌人' }; }),
            { step: 'trailPrey', candidates: tpCands });
        }
      } else if (op.k === 'resolveAssetAction') {
        if (op.source === 'discard') {
          var raaDiscard = (inv.discard || []).filter(function (cid) {
            var d = E.CARDS[cid] || P.cards[cid] || {};
            return d.type === 'asset' && d.actionEffect && (!op.traits || op.traits.some(function (tr) { return String(d.traits || '').indexOf(tr) >= 0; }));
          });
          if (!raaDiscard.length) {
            H.log(state, card.name + '：弃牌堆没有可结算行动的武器/工具');
          } else {
            openPending(state, inv, card.id, card.name, '从弃牌堆选择一张武器/工具，结算其行动能力（不支付行动费用）。',
              raaDiscard.map(function (cid) { return { key: 'raad:' + cid, label: ((E.CARDS[cid] || P.cards[cid] || {}).name || cid) }; }),
              { step: 'resolveAssetActionDiscard' });
          }
        } else {
          var raaPool = (inv.assetInstances || []).filter(function (x) {
            var d = E.CARDS[x.id] || P.cards[x.id] || {};
            if (!d.actionEffect || x.exhausted) return false;
            if (x.usesMax > 0 && x.uses <= 0) return false;
            return !op.traits || op.traits.some(function (tr) { return String(d.traits || '').indexOf(tr) >= 0; });
          });
          if (!raaPool.length) {
            H.log(state, card.name + '：没有可结算行动能力的工具/武器');
          } else if (raaPool.length === 1 && (op.doomCost || op.partner)) {
            var raaSolo = raaPool[0];
            if (op.doomCost) raaSolo.doom = (Number(raaSolo.doom) || 0) + 1;
            var raaSoloRes = H.resolveAssetUse(state, inv, raaSolo, rng, { free: true });
            H.log(state, card.name + '：结算 ' + ((E.CARDS[raaSolo.id] || P.cards[raaSolo.id] || {}).name || raaSolo.id) + ' 的行动' + (raaSoloRes.ok ? '' : '（' + raaSoloRes.msg + '）'));
            if (op.partner) shufflePartnerFromDiscard(state, inv, op.partner, card.name);
          } else {
            var raaIdxMap = [];
            (inv.assetInstances || []).forEach(function (x, i) {
              if (raaPool.indexOf(x) >= 0) raaIdxMap.push({ x: x, i: i });
            });
            openPending(state, inv, card.id, card.name, '选择一件工具/武器，结算其行动能力，不支付行动费用。',
              raaIdxMap.map(function (r) { return { key: 'raa:' + r.i, label: ((E.CARDS[r.x.id] || P.cards[r.x.id] || {}).name || r.x.id) }; }),
              { step: 'resolveAssetAction', traits: op.traits || null, doomCost: op.doomCost || 0, partner: op.partner || null });
          }
        }
      } else if (op.k === 'teamTopPick') {
        var tpRecipients = H.livingPlayers(state).filter(function (p) { return p.location === inv.location; });
        tpRecipients.sort(function (a, b) { return (a.id === inv.id ? -1 : b.id === inv.id ? 1 : 0); });
        queueTopPick(state, inv, card, tpRecipients, op.n || 3, op.heal || 0);
      } else if (op.k === 'topDraw' || op.k === 'targetTopDraw') {
        var recipients = [];
        if (op.team) {
          recipients = H.livingPlayers(state).filter(function (p) { return p.location === inv.location; });
        } else {
          recipients = [chosenInvestigator(state, inv)];
        }
        recipients.forEach(function (who) {
          var topN = Math.min(Number(op.n) || 3, (who.deck || []).length);
          if (!topN) return;
          var revealed = who.deck.slice(-topN);
          var pickedCard = revealed[revealed.length - 1];
          who.deck.splice(-topN, topN);
          var rest = revealed.filter(function (x) { return x !== pickedCard; });
          who.deck = who.deck.concat(rest);
          for (var sh = who.deck.length - 1; sh > 0; sh--) {
            var sj = Math.floor(Math.random() * (sh + 1));
            var stmp = who.deck[sh]; who.deck[sh] = who.deck[sj]; who.deck[sj] = stmp;
          }
          who.hand.push(pickedCard);
          if (op.heal) who.horror = Math.max(0, (Number(who.horror) || 0) - op.heal);
          E.helpers.log(state, card.name + '：' + (who.name || who.id) + ' 从牌库顶 ' + topN + ' 张中取得 1 张' + (op.heal ? ' 并治愈 ' + op.heal + ' 点恐惧' : ''));
        });
      } else if (op.k === 'eventChoice') {
        var choiceInv = chosenInvestigator(state, inv);
        state.pendingChoice = {
          id: 'event-' + op.cardId, inv: inv.id, invName: inv.name,
          title: op.title || card.name, text: op.text || '选择一项结算',
          options: op.options || [],
          data: { cardId: op.cardId, cardName: card.name, targetId: op.targetId ? choiceInv.id : null, choiceOps: op.options || [] }
        };
        E.helpers.log(state, card.name + '：等待选择结算方式');
      } else if (op.k === 'placeOwnClue') {
        var ownClueLoc = H.locationOf(state, inv);
        if (ownClueLoc && (Number(inv.clues) || 0) > 0) {
          inv.clues -= 1;
          ownClueLoc.clues = (Number(ownClueLoc.clues) || 0) + 1;
          E.helpers.log(state, card.name + '：将 1 个线索放到所在地点');
        }
      } else if (op.k === 'playTempAsset') {
        var tempPool = (inv.hand || []).filter(function (id) {
          var def = P.cards[id] || {};
          return def.type === 'asset' && op.traits.some(function (tr) { return String(def.traits || '').indexOf(tr) >= 0; });
        });
        if (tempPool.length > 1) {
          openPending(state, inv, card.id, card.name, '选择一张要临时放置入场的支援。',
            tempPool.map(function (id) { return { key: 'tmp:' + id, label: (P.cards[id] || {}).name || id }; }),
            { step: 'tempAssetPick', free: !!op.free });
          return true;
        }
        var tempId = tempPool[0];
        if (tempId) {
          var tempRes = E.playAssetFrom(state, inv, tempId, { source: 'hand', free: !!op.free, spendAction: false });
          if (tempRes && tempRes.ok) {
            state.tempAssetsRound = state.tempAssetsRound || [];
            state.tempAssetsRound.push({ id: tempId, ownerId: inv.id });
            E.helpers.log(state, card.name + '：临时放置 ' + ((P.cards[tempId] || {}).name || tempId));
          }
        }
      } else if (op.k === 'trackEnemy') {
        var trackTarget = enemyOf(state, inv);
        if (trackTarget) {
          for (var trI = 0; trI < 2; trI++) {
            var trStep = H.nextStepToward(state, inv.location, trackTarget.location);
            if (!trStep) break;
            var trStepId = trStep.step || trStep;
            H.moveInvestigator(state, inv, trStepId, {});
            if (op.clues && (state.locations[trStepId].clues || 0) > 0) {
              state.locations[trStepId].clues -= 1;
              H.gainClues(state, inv, 1, state.locations[trStepId]);
            }
          }
          E.helpers.log(state, card.name + '：朝 ' + trackTarget.name + ' 移动 2 次');
        }
      } else if (op.k === 'targetSearchAsset') {
        var searchWho = chosenInvestigator(state, inv);
        var sTop = Math.min(Number(op.n) || 9, (searchWho.deck || []).length);
        var sPicked = -1;
        for (var sIx = (searchWho.deck || []).length - sTop; sIx < searchWho.deck.length; sIx++) {
          var sDef = P.cards[searchWho.deck[sIx]] || {};
          if (sDef.type === 'asset' && String(sDef.traits || '').indexOf(op.trait) >= 0) { sPicked = sIx; break; }
        }
        if (sPicked >= 0) {
          var sCard = searchWho.deck.splice(sPicked, 1)[0];
          searchWho.hand.push(sCard);
          E.helpers.log(state, card.name + '：' + (searchWho.name || searchWho.id) + ' 将 ' + ((P.cards[sCard] || {}).name || sCard) + ' 加入手牌');
        } else {
          E.helpers.log(state, card.name + '：牌库顶 ' + sTop + ' 张没有[[' + op.trait + ']]支援');
        }
        b16TruthSearch(state, searchWho);
        for (var sSh = (searchWho.deck || []).length - 1; sSh > 0; sSh--) {
          var sJ = Math.floor(Math.random() * (sSh + 1));
          var sTmp = searchWho.deck[sSh]; searchWho.deck[sSh] = searchWho.deck[sJ]; searchWho.deck[sJ] = sTmp;
        }
      } else if (op.k === 'playTempAlly') {
        var tempAllyId = (inv.hand || []).filter(function (id) {
          var def = P.cards[id] || {};
          return def.type === 'asset' && String(def.traits || '').indexOf('盟友') >= 0;
        })[0];
        if (tempAllyId) {
          var tempAllyRes = E.playAssetFrom(state, inv, tempAllyId, { source: 'hand', free: !!op.free, spendAction: false });
          if (tempAllyRes && tempAllyRes.ok) {
            state.tempAlliesTurn = state.tempAlliesTurn || [];
            state.tempAlliesTurn.push({ id: tempAllyId, ownerId: inv.id });
            E.helpers.log(state, card.name + '：临时放置盟友 ' + ((P.cards[tempAllyId] || {}).name || tempAllyId));
          }
        }
      } else if (op.k === 'resourcesFromSearchEnemy') {
        var searchedId = state.flags && state.flags.lastSearchEnemyId;
        var searched = (state.enemies || []).filter(function (e) { return String(e.id) === String(searchedId); })[0] || enemyOf(state, inv);
        if (searched) {
          var seGain = Number(searched.health) || 0;
          inv.resources += seGain;
          E.helpers.log(state, card.name + '：从 ' + searched.name + ' 获得 ' + seGain + ' 资源');
        }
      } else if (op.k === 'recycleItem') {
        var recItems = (inv.discard || []).filter(function (id) {
          return String((P.cards[id] || {}).traits || '').indexOf('道具') >= 0;
        });
        if (!recItems.length) {
          E.helpers.log(state, card.name + '：弃牌堆没有道具支援');
          return true;
        }
        if (recItems.length > 1) {
          openPending(state, inv, card.id, card.name, '选择一张弃牌堆中的道具支援。',
            recItems.map(function (id) { return { key: 'ri:' + id, label: (P.cards[id] || {}).name || id }; }),
            { step: 'recycleItemPick' });
          return true;
        }
        openRecycleMode(state, inv, card.id, card.name, recItems[0]);
        return true;
      } else if (op.k === 'scrapItem') {
        var scrapIx = -1;
        for (var scI = (inv.discard || []).length - 1; scI >= 0; scI--) {
          var scDef = P.cards[inv.discard[scI]] || {};
          if (String(scDef.traits || '').indexOf('道具') >= 0) { scrapIx = scI; break; }
        }
        if (scrapIx >= 0) {
          var scrapId = inv.discard.splice(scrapIx, 1)[0];
          state.gameRemoved = state.gameRemoved || [];
          state.gameRemoved.push(scrapId);
          var scrapGain = Number((P.cards[scrapId] || {}).cost) || 0;
          inv.resources += scrapGain;
          E.helpers.log(state, card.name + '：移除 ' + ((P.cards[scrapId] || {}).name || scrapId) + ' 并获得 ' + scrapGain + ' 资源');
        }
      } else if (op.k === 'harvestDay') {
        var usedActions = Number(inv.actionsUsedTurn) || 0;
        inv.resources += usedActions;
        state.flags.endTurnAfter = true;
        E.helpers.log(state, card.name + '：按本回合已执行 ' + usedActions + ' 个行动获得资源并结束回合');
      } else if (op.k === 'sacrificeFactionAsset') {
        var sacPool = (inv.assets || []).filter(function (id) {
          var sd = P.cards[id] || {};
          return String(sd.faction || sd.class || '') === op.faction;
        });
        if (!sacPool.length) {
          E.helpers.log(state, card.name + '：没有可弃掉的 ' + op.faction + ' 支援');
          return true;
        }
        if (sacPool.length > 1) {
          openPending(state, inv, card.id, card.name, '选择一张要弃掉的支援。',
            sacPool.map(function (id) { return { key: 'sa:' + id, label: (P.cards[id] || {}).name || id }; }),
            { step: 'sacrificePick', faction: op.faction });
          return true;
        }
        sacrificeAsset(state, inv, card.id, card.name, sacPool[0]);
        return true;
      } else if (op.k === 'discardFactionAsset') {
        var facIx = (inv.assets || []).findIndex(function (id) {
          var fDef = P.cards[id] || {};
          return String(fDef.faction || fDef.class || '') === op.faction;
        });
        if (facIx >= 0) {
          var facId = inv.assets.splice(facIx, 1)[0];
          inv.assetInstances = (inv.assetInstances || []).filter(function (x) { return String(x.id) !== String(facId); });
          inv.discard.push(facId);
          E.helpers.log(state, card.name + '：弃掉 ' + ((P.cards[facId] || {}).name || facId));
        }
      } else if (op.k === 'cluesNearby') {
        var cIds = [inv.location].concat(((state.locations[inv.location] || {}).links || []));
        var cGained = 0;
        for (var cI = 0; cI < cIds.length && cGained < op.n; cI++) {
          var cLoc = state.locations[cIds[cI]];
          while (cLoc && cLoc.clues > 0 && cGained < op.n) {
            cLoc.clues -= 1;
            H.gainClues(state, inv, 1, cLoc);
            cGained++;
          }
        }
        E.helpers.log(state, card.name + '：在现场与连接地点发现 ' + cGained + ' 个线索');
      } else if (op.k === 'exhaustedEnemyCycle') {
        var exList = (H.enemiesAt(state, inv.location) || []).filter(function (e) { return e.exhausted && !e.swarm; });
        exList.forEach(function (e, ix) {
          var slot = ix % 4;
          if (slot === 0) { inv.resources += 2; E.helpers.log(state, card.name + '：从 ' + e.name + ' 获得 2 资源'); }
          else if (slot === 1) { H.damageEnemy(state, e, 2); }
          else if (slot === 2) { H.damageEnemy(state, e, 0); var cl = H.locationOf(state, inv); if (cl && cl.clues > 0) { cl.clues -= 1; H.gainClues(state, inv, 1, cl); } }
          else { H.drawCards(state, inv, 1); }
        });
        E.helpers.log(state, card.name + '：结算 ' + exList.length + ' 个横置敌人');
      } else if (op.k === 'refreshHand') {
        var weakKeep = (inv.hand || []).filter(function (id) {
          var wd = defOf(id);
          return /weak/i.test(String(wd.subtype || '')) || /弱点/i.test(String(wd.type || ''));
        });
        var shuffleHand = (inv.hand || []).filter(function (id) { return weakKeep.indexOf(id) < 0; });
        inv.hand = weakKeep;
        inv.deck = inv.deck.concat(shuffleHand);
        for (var rh = inv.deck.length - 1; rh > 0; rh--) {
          var rj2 = Math.floor(Math.random() * (rh + 1));
          var rt = inv.deck[rh]; inv.deck[rh] = inv.deck[rj2]; inv.deck[rj2] = rt;
        }
        var handCap = Number(inv.handLimit || state.handLimit) || 8;
        var needDraw = Math.max(0, handCap - inv.hand.length);
        if (needDraw) H.drawCards(state, inv, needDraw);
        E.helpers.log(state, card.name + '：洗回 ' + shuffleHand.length + ' 张，补抽至手牌上限');
      } else if (op.k === 'shuffleEvadedEnemy') {
        var shEv = state.flags && state.flags.lastEvadedEnemy;
        var shEvId = shEv && shEv.id;
        var shEvIx = (state.enemies || []).findIndex(function (e) { return String(e.id) === String(shEvId); });
        if (shEvIx >= 0) {
          var shEvEnemy = state.enemies.splice(shEvIx, 1)[0];
          state.encounter = state.encounter || { deck: [], discard: [] };
          state.encounter.deck.push({ key: shEvEnemy.key || shEvEnemy.id, name: shEvEnemy.name, type: 'enemy', text: '被千钧一发混洗回遭遇牌库。' });
          var sed = state.encounter.deck;
          for (var se2 = sed.length - 1; se2 > 0; se2--) {
            var se3 = Math.floor(Math.random() * (se2 + 1));
            var se4 = sed[se2]; sed[se2] = sed[se3]; sed[se3] = se4;
          }
          E.helpers.log(state, card.name + '：将 ' + shEvEnemy.name + ' 混洗入遭遇牌库');
        }
      } else if (op.k === 'shuffleEncounter') {
        state.encounter = state.encounter || { deck: [], discard: [] };
        var shDeck = state.encounter.deck || [];
        for (var shI = shDeck.length - 1; shI > 0; shI--) {
          var shJ = Math.floor(Math.random() * (shI + 1));
          var shT = shDeck[shI]; shDeck[shI] = shDeck[shJ]; shDeck[shJ] = shT;
        }
        E.helpers.log(state, card.name + '：混洗遭遇牌库');
      } else if (op.k === 'doomOnOwnAsset') {
        var doomTargetInst = (inv.assetInstances || [])[0];
        if (!doomTargetInst && (inv.assets || []).length) {
          doomTargetInst = { id: inv.assets[0] };
        }
        if (doomTargetInst) {
          doomTargetInst.doom = (Number(doomTargetInst.doom) || 0) + 1;
          E.helpers.log(state, card.name + '：在 ' + ((P.cards[doomTargetInst.id] || {}).name || doomTargetInst.id) + ' 上放置 1 个毁灭标记');
        }
      } else if (op.k === 'cluesAtRevealed') {
        var otherRevealed = Object.keys(state.locations || {}).filter(function (id) {
          var ol = state.locations[id];
          return id !== inv.location && ol && ol.revealed && (Number(ol.clues) || 0) > 0;
        });
        var crGain = 0;
        for (var crI = 0; crI < otherRevealed.length && crGain < op.n; crI++) {
          var crLoc = state.locations[otherRevealed[crI]];
          if (crLoc.clues > 0) { crLoc.clues -= 1; H.gainClues(state, inv, 1, crLoc); crGain++; }
        }
        E.helpers.log(state, card.name + '：从另一个已揭示地点发现 ' + crGain + ' 个线索');
      } else if (op.k === 'healByClues') {
        var hebTarget = chosenInvestigator(state, inv);
        var hebCount = Math.min(Number(op.max) || 3, Number(inv.clues) || 0);
        var hebHeal = hebCount * (Number(op.factor) || 1);
        if (hebHeal > 0) {
          if (op.what === 'damage') hebTarget.damage = Math.max(0, (Number(hebTarget.damage) || 0) - hebHeal);
          else hebTarget.horror = Math.max(0, (Number(hebTarget.horror) || 0) - hebHeal);
          E.helpers.log(state, card.name + '：按 ' + hebCount + ' 个线索治愈 ' + hebTarget.name + ' ' + hebHeal + ' 点' + (op.what === 'damage' ? '伤害' : '恐惧'));
        }
      } else if (op.k === 'bountyResources') {
        var bountyEnemy = state.flags && state.flags.lastDefeatedEnemy;
        var bounty = Math.min(Number(op.max) || 6, Number(bountyEnemy && bountyEnemy.health) || 0);
        if (bounty > 0) {
          var bountyRecipients = H.livingPlayers(state).filter(function (p) { return p.location === inv.location; });
          if (!bountyRecipients.length) bountyRecipients = [inv];
          var each = Math.floor(bounty / bountyRecipients.length);
          var rem = bounty % bountyRecipients.length;
          bountyRecipients.forEach(function (p, bix) { p.resources += each + (bix < rem ? 1 : 0); });
          E.helpers.log(state, card.name + '：赏金 ' + bounty + ' 资源由 ' + bountyRecipients.map(function (p) { return p.name; }).join('、') + ' 分配');
        }
      } else if (op.k === 'negotiateEnemy') {
        var negEnemy = enemyOf(state, inv);
        if (negEnemy) {
          var negDiff = Math.max(1, Number(negEnemy.health) || 1);
          var negOk = H.runTest(state, 'int', negDiff, rng || Math.random, { bonus: Number(op.bonus) || 0 });
          if (negOk) {
            var negIx = state.enemies.indexOf(negEnemy);
            if (negIx >= 0) state.enemies.splice(negIx, 1);
            state.encounter = state.encounter || { deck: [], discard: [] };
            state.encounter.deck.push({ key: negEnemy.key || negEnemy.id, name: negEnemy.name, type: 'enemy', text: '被催眠混洗回遭遇牌库。' });
            var negDeck = state.encounter.deck;
            for (var ng = negDeck.length - 1; ng > 0; ng--) {
              var ng2 = Math.floor(Math.random() * (ng + 1));
              var ng3 = negDeck[ng]; negDeck[ng] = negDeck[ng2]; negDeck[ng2] = ng3;
            }
            E.helpers.log(state, card.name + '：催眠 ' + negEnemy.name + '，混洗入遭遇牌库');
          }
        }
      } else if (op.k === 'exhaustSearchedEnemy') {
        var exsId = state.flags && state.flags.lastSearchEnemyId;
        var exsEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(exsId); })[0];
        if (exsEnemy) { exsEnemy.exhausted = true; }
      } else if (op.k === 'drawEnemyStats') {
        var desId = state.flags && state.flags.lastSearchEnemyId;
        var desEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(desId); })[0];
        if (desEnemy) {
          var desN = (Number(desEnemy.damage) || 0) + (Number(desEnemy.horror) || 0);
          if (desN > 0) H.drawCards(state, inv, desN);
          E.helpers.log(state, card.name + '：按 ' + desEnemy.name + ' 的伤害与恐惧抽取 ' + desN + ' 张');
        }
      } else if (op.k === 'blockAgenda') {
        state.flags = state.flags || {};
        state.flags.blockAgendaAdvance = true;
        E.helpers.log(state, card.name + '：本阶段密谋不能因毁灭阈值推进');
      } else if (op.k === 'moveBodyToEnemy') {
        var mbeEnemy = enemyOf(state, inv);
        if (mbeEnemy) {
          var mbeLeft = Number(op.max) || 2;
          var mbeMoved = 0;
          while (mbeLeft > 0 && ((Number(inv.damage) || 0) > 0 || (Number(inv.horror) || 0) > 0)) {
            if ((Number(inv.damage) || 0) > 0) inv.damage = Math.max(0, Number(inv.damage) - 1);
            else inv.horror = Math.max(0, Number(inv.horror) - 1);
            mbeLeft -= 1;
            mbeMoved += 1;
          }
          if (mbeMoved > 0) {
            H.damageEnemy(state, mbeEnemy, mbeMoved);
            E.helpers.log(state, card.name + '：将自身 ' + mbeMoved + ' 点伤害/恐惧作为伤害移动到 ' + mbeEnemy.name);
          }
        }
      } else if (op.k === 'enemyAreaChoice') {
        var eacIds = [inv.location].concat(((state.locations[inv.location] || {}).links || []));
        var eacEvaded = 0, eacDamaged = 0;
        eacIds.forEach(function (locId) {
          (H.enemiesAt(state, locId) || []).forEach(function (e) {
            if (isEliteEnemy(e)) {
              H.damageEnemy(state, e, 1);
              eacDamaged += 1;
            } else {
              e.exhausted = true;
              e.engaged = false;
              e.engagedWith = [];
              eacEvaded += 1;
            }
          });
        });
        E.helpers.log(state, card.name + '：自动躲避 ' + eacEvaded + ' 个非精英敌人，对 ' + eacDamaged + ' 个精英敌人各造成 1 点伤害');
      } else if (op.k === 'moveBodyToAssets') {
        var mbaLeft = Number(op.max) || 5;
        var mbaAssets = [];
        var mbaPlayers = (state.players || []).filter(function (p) { return p.location === inv.location && !p.defeated && !p.resigned; });
        mbaPlayers.forEach(function (p) {
          (p.soakAssets || []).forEach(function (sa) { mbaAssets.push({ owner: p, sa: sa }); });
        });
        var mbaDraws = 0;
        while (mbaLeft > 0) {
          var mbaHit = null;
          if ((Number(inv.damage) || 0) > 0) {
            mbaHit = mbaAssets.filter(function (x) { return (Number(x.sa.health) || 0) > 0; })[0];
          }
          if (!mbaHit && (Number(inv.horror) || 0) > 0) {
            mbaHit = mbaAssets.filter(function (x) { return (Number(x.sa.sanity) || 0) > 0; })[0];
          }
          if (!mbaHit) break;
          if ((Number(inv.damage) || 0) > 0 && (Number(mbaHit.sa.health) || 0) > 0) {
            inv.damage = Math.max(0, Number(inv.damage) - 1);
            mbaHit.sa.health = Math.max(0, Number(mbaHit.sa.health) - 1);
          } else if ((Number(inv.horror) || 0) > 0 && (Number(mbaHit.sa.sanity) || 0) > 0) {
            inv.horror = Math.max(0, Number(inv.horror) - 1);
            mbaHit.sa.sanity = Math.max(0, Number(mbaHit.sa.sanity) - 1);
          } else break;
          mbaLeft -= 1;
          if ((Number(mbaHit.sa.health) || 0) <= 0 && (Number(mbaHit.sa.sanity) || 0) <= 0) {
            var mbaOwner = mbaHit.owner;
            mbaOwner.assets = (mbaOwner.assets || []).filter(function (id) { return String(id) !== String(mbaHit.sa.id); });
            mbaOwner.assetInstances = (mbaOwner.assetInstances || []).filter(function (x) { return String(x.id) !== String(mbaHit.sa.id); });
            mbaOwner.soakAssets = (mbaOwner.soakAssets || []).filter(function (x) { return String(x.id) !== String(mbaHit.sa.id); });
            mbaOwner.discard = mbaOwner.discard || [];
            mbaOwner.discard.push(mbaHit.sa.id);
            mbaDraws += Number(op.drawPerDefeated) || 1;
            mbaAssets = mbaAssets.filter(function (x) { return x.sa !== mbaHit.sa; });
          }
        }
        if (mbaDraws > 0) H.drawCards(state, inv, mbaDraws);
        E.helpers.log(state, card.name + '：移动伤害/恐惧到支援，击败支援后抽取 ' + mbaDraws + ' 张');
      } else if (op.k === 'extraActionsNextTurn') {
        addEffect(state, {
          kind: 'extraAction', value: Number(op.n) || 1, scope: 'nextTurn',
          invId: inv.id, source: card.name, armed: false
        });
        E.helpers.log(state, card.name + '：下个回合额外 ' + (Number(op.n) || 1) + ' 次行动');
      } else if (op.k === 'setAsideNonElite') {
        var snaLoc = state.playTarget && state.locations[state.playTarget] ? state.playTarget : inv.location;
        state.setAsideEnemies = state.setAsideEnemies || [];
        var snaMoved = 0;
        (state.enemies || []).slice().forEach(function (e) {
          if (e.location !== snaLoc || isEliteEnemy(e) || (Number(e.health) || 0) <= 0) return;
          state.enemies = state.enemies.filter(function (x) { return x !== e; });
          e.engaged = false;
          e.engagedWith = [];
          state.setAsideEnemies.push({ enemy: e, location: snaLoc, returnOnRoundEnd: true, source: card.id });
          snaMoved += 1;
        });
        E.helpers.log(state, card.name + '：将 ' + ((state.locations[snaLoc] || {}).name || snaLoc) + ' 的 ' + snaMoved + ' 个非精英敌人放在一边');
      } else if (runSpecialOps(state, inv, op, card, rng)) {
      } else if (op.k === 'uses') {
        var useOwner = inv;
        var useId = String(state.playTarget || '');
        if (useId.indexOf('@') >= 0) {
          var useParts = useId.split('@');
          useOwner = (state.players || []).filter(function (p) { return String(p.id) === String(useParts[0]); })[0] || inv;
          useId = useParts[1];
        }
        var useInst = (useOwner.assetInstances || []).filter(function (x) { return String(x.id) === String(useId); })[0];
        if (!useInst) {
          var useOwners = (state.players || [inv]).filter(function (p) { return !p.defeated && p.location === inv.location; });
          useOwners.some(function (owner) {
            var hit = (owner.assetInstances || []).filter(function (x) {
              if (!op.trait) return true;
              return String((defOf(x.id) || x || {}).traits || '').indexOf(op.trait) >= 0;
            })[0];
            if (!hit) return false;
            useOwner = owner; useInst = hit; useId = hit.id;
            return true;
          });
        }
        if (useInst) {
          if (op.refill) useInst.uses = Number(useInst.usesMax) || 0;
          else if (op.double) {
            useInst.uses = (Number(useInst.uses) || 0) * 2;
            useInst.usesMax = (Number(useInst.usesMax) || 0) * 2;
          } else {
            useInst.uses = (Number(useInst.uses) || 0) + Number(op.n || 0);
            useInst.usesMax = (Number(useInst.usesMax) || 0) + Number(op.n || 0);
          }
          E.helpers.log(state, card.name + '：' + ((P.cards[useInst.id] || {}).name || useInst.id) + (op.refill ? ' 补满' : op.double ? ' 标记翻倍' : ' 增加 ' + op.n + ' 充能'));
        }
      } else if (op.k === 'discardAsset') {
        var disIx = -1;
        (inv.assets || []).forEach(function (id, ix) {
          if (disIx >= 0) return;
          var def = P.cards[id] || {};
          if (!op.trait || String(def.traits || '').indexOf(op.trait) >= 0) disIx = ix;
        });
        if (disIx >= 0) {
          var disId = inv.assets.splice(disIx, 1)[0];
          inv.assetInstances = (inv.assetInstances || []).filter(function (x) { return String(x.id) !== String(disId); });
          inv.soakAssets = (inv.soakAssets || []).filter(function (x) { return String(x.id) !== String(disId); });
          inv.discard.push(disId);
          E.helpers.log(state, card.name + '：弃掉支援 ' + ((P.cards[disId] || {}).name || disId));
        }
      } else if (op.k === 'damageByTokens') {
        var revTokens = state.lastRevealedTokens || [];
        var count = revTokens.filter(function (tok) { return (op.symbols || []).indexOf(tok) >= 0; }).length + (Number(op.bonus) || 0);
        var dmgTarget = enemyOf(state, inv);
        if (dmgTarget && count > 0) {
          H.damageEnemy(state, dmgTarget, count);
          E.helpers.log(state, card.name + '：按揭示标记造成 ' + count + ' 点伤害');
        }
      } else if (op.k === 'enemySelfDamage') {
        var selfTarget = enemyOf(state, inv);
        if (selfTarget) {
          H.damageEnemy(state, selfTarget, Number(selfTarget.damage) || 0);
          E.helpers.log(state, card.name + '：' + selfTarget.name + ' 受到自身伤害值');
        }
      } else if (op.k === 'discard') {
        for (var d = 0; d < op.n && inv.hand.length; d++) {
          var hi = Math.floor(Math.random() * inv.hand.length);
          inv.discard.push(inv.hand.splice(hi, 1)[0]);
        }
        E.helpers.log(state, '弃掉 ' + op.n + ' 张手牌');
      } else if (op.k === 'moveThenHeal') {
        var mhHere = state.locations[inv.location] || {};
        var mhLinks = (mhHere.links || []).filter(function (id) { return state.locations[id] && state.locations[id].inPlay !== false; });
        var mhApply = function (dest) {
          if (!dest) return;
          if (H.moveInvestigator(state, inv, dest, {})) {
            E.helpers.log(state, '移动到 ' + (state.locations[dest].name || dest));
            if (op.what === 'horror') inv.horror = Math.max(0, (inv.horror || 0) - (Number(op.n) || 0));
            else inv.damage = Math.max(0, (inv.damage || 0) - (Number(op.n) || 0));
            E.helpers.log(state, card.name + '：本次移动后治愈 ' + (Number(op.n) || 0) + ' 点' + (op.what === 'horror' ? '恐惧' : '伤害'));
          }
        };
        if (mhLinks.length === 1) mhApply(mhLinks[0]);
        else if (mhLinks.length > 1) {
          openPending(state, inv, card.id, card.name, '选择移动的目的地，移动后治愈' + (Number(op.n) || 0) + '点' + (op.what === 'horror' ? '恐惧' : '伤害') + '。',
            mhLinks.map(function (id) { return { key: 'mv:' + id, label: (state.locations[id].name || id) }; }),
            { step: 'moveThenHeal', n: op.n, what: op.what || 'damage' });
        }
      } else if (op.k === 'move') {
        var here = state.locations[inv.location];
        var next = here && here.links && here.links[0];
        if (op.mode === 'revealed') {
          next = Object.keys(state.locations || {}).filter(function (id) {
            var l = state.locations[id];
            return id !== inv.location && l && l.revealed && l.inPlay !== false;
          })[0];
        }
        if (next && H.moveInvestigator(state, inv, next, {})) E.helpers.log(state, '移动到 ' + (state.locations[next].name || next));
      } else if (op.k === 'teamDrawAll') {
        (H.livingPlayers(state) || []).forEach(function (p) { H.drawCards(state, p, op.n); });
        E.helpers.log(state, card.name + '：所有调查员各抽 ' + op.n + ' 张');
      } else if (op.k === 'cancelCurrent') {
        var ccLeft = Number(op.n) || 0;
        var ccDamage = 0;
        var ccHorror = 0;
        if (!op.what || op.what === 'damage') {
          ccDamage = Math.min(ccLeft, Number(inv.damage) || 0);
          inv.damage = Math.max(0, (Number(inv.damage) || 0) - ccDamage);
          ccLeft -= ccDamage;
        }
        if ((!op.what || op.what === 'horror') && ccLeft > 0) {
          ccHorror = Math.min(ccLeft, Number(inv.horror) || 0);
          inv.horror = Math.max(0, (Number(inv.horror) || 0) - ccHorror);
        }
        E.helpers.log(state, card.name + '：取消 ' + (ccDamage + ccHorror) + ' 点伤害/恐惧');
      } else if (op.k === 'cancelCurrentGain') {
        var cgLeft = Number(op.n) || 0;
        var cgCanceled = 0;
        var cgD = Math.min(cgLeft, Number(inv.damage) || 0);
        inv.damage = Math.max(0, (Number(inv.damage) || 0) - cgD);
        cgLeft -= cgD;
        cgCanceled += cgD;
        var cgH = Math.min(cgLeft, Number(inv.horror) || 0);
        inv.horror = Math.max(0, (Number(inv.horror) || 0) - cgH);
        cgCanceled += cgH;
        inv.resources = (Number(inv.resources) || 0) + cgCanceled;
        E.helpers.log(state, card.name + '：取消 ' + cgCanceled + ' 点伤害/恐惧，获得 ' + cgCanceled + ' 资源');
      } else if (op.k === 'cancelTargetWithResources') {
        var ctTarget = playerById(state, (card && card.targetId) || (state.pendingDamage || {}).targetId);
        if (ctTarget) {
          var ctMax = Math.min(Number(op.max) || 0, Number(ctTarget.resources) || 0);
          if (ctMax > 0) {
            ctTarget.resources -= ctMax;
            if (op.give) inv.resources = (Number(inv.resources) || 0) + ctMax;
            var ctLeft = ctMax;
            var ctD = Math.min(ctLeft, Number(ctTarget.damage) || 0);
            ctTarget.damage = Math.max(0, (Number(ctTarget.damage) || 0) - ctD);
            ctLeft -= ctD;
            var ctH = Math.min(ctLeft, Number(ctTarget.horror) || 0);
            ctTarget.horror = Math.max(0, (Number(ctTarget.horror) || 0) - ctH);
            E.helpers.log(state, card.name + '：' + ctTarget.name + (op.give ? '给出 ' : '花费 ') + ctMax + ' 资源，取消 ' + (ctD + ctH) + ' 点伤害/恐惧');
          }
        }
      } else if (op.k === 'extraActionsNow') {
        inv.actions = (Number(inv.actions) || 0) + (Number(op.n) || 1);
        E.helpers.log(state, card.name + '：获得 ' + op.n + ' 次额外行动');
      } else if (op.k === 'removeFromGame') {
        state.gameRemoved = state.gameRemoved || [];
        if (state.gameRemoved.indexOf(card.id) < 0) state.gameRemoved.push(card.id);
        E.helpers.log(state, card.name + '：从游戏中移除');
      } else if (op.k === 'setRoundFlag') {
        state.flags = state.flags || {};
        state.flags[op.name] = op.value === 'round' ? (Number(state.round) || 1) : op.value;
      } else if (op.k === 'searchDeckToHand') {
        var foundTop = (inv.deck || []).filter(function (id) { return (P.cards[id] || {}).type !== 'weakness'; }).pop();
        if (foundTop) {
          inv.deck = inv.deck.filter(function (id) { return id !== foundTop; });
          inv.hand.push(foundTop);
          E.helpers.log(state, card.name + '：从牌库取 ' + ((P.cards[foundTop] || {}).name || foundTop));
        }
        b16TruthSearch(state, inv);
      } else if (op.k === 'dreamSearch') {
        var dsPool = [];
        (inv.assetInstances || []).forEach(function (a) { dsPool.push({ id: a.id, where: 'asset' }); });
        (inv.hand || []).forEach(function (id) { dsPool.push({ id: id, where: 'hand' }); });
        if (dsPool.length === 1) {
          var dsOne = dsPool[0];
          var dsOneIdx = (inv.deck || []).indexOf(dsOne.id);
          if (dsOneIdx >= 0) {
            inv.deck.splice(dsOneIdx, 1);
            inv.hand.push(dsOne.id);
            E.helpers.log(state, card.name + '：从牌库找到另一张 ' + ((P.cards[dsOne.id] || {}).name || dsOne.id));
          } else E.helpers.log(state, card.name + '：牌库中没有同名卡牌');
        } else if (dsPool.length > 1) {
          openPending(state, inv, card.id, card.name, '选择一张你控制的卡牌或手牌。',
            dsPool.map(function (x, ix) { return { key: 'src:' + ix, label: (P.cards[x.id] || {}).name || x.id }; }),
            { step: 'dreamSearch' });
        }
      } else if (op.k === 'searchDeckTrait') {
        var sdtPool = (inv.deck || []).filter(function (id) {
          return String(((P.cards[id] || {}).traits) || '').indexOf(op.trait || '') >= 0;
        });
        if (sdtPool.length === 1) {
          var sdtOne = sdtPool[0];
          inv.deck.splice(inv.deck.indexOf(sdtOne), 1);
          inv.hand.push(sdtOne);
          E.helpers.log(state, card.name + '：从牌库找到 ' + ((P.cards[sdtOne] || {}).name || sdtOne));
          b16TruthSearch(state, inv);
        } else if (sdtPool.length > 1) {
          openPending(state, inv, card.id, card.name, '指定一种' + (op.trait || '') + '卡牌。',
            sdtPool.map(function (cid, ix) { return { key: 'sd:' + ix, label: (P.cards[cid] || {}).name || cid }; }),
            { step: 'searchDeckTrait', trait: op.trait || '' });
        }
      } else if (op.k === 'readyAllEnemies') {
        (H.enemiesAt(state, inv.location) || []).forEach(function (e) {
          e.exhausted = false;
          e.engaged = true;
          e.engagedWith = (e.engagedWith || []).indexOf(inv.id) >= 0 ? e.engagedWith : (e.engagedWith || []).concat([inv.id]);
        });
        E.helpers.log(state, card.name + '：所在地点敌人重整并交战');
      } else if (op.k === 'discardTreachery') {
        var trCand = [];
        (state.attachments || []).forEach(function (a, ix) {
          var def = defOf(a.cardId) || {};
          if (!/诡计|treachery/i.test(String(def.type || def.subtype || ''))) return;
          if (/weakness/i.test(String(def.type || ''))) return;
          if (a.targetType === 'enemy') {
            var trEnemy = (state.enemies || []).filter(function (x) { return String(x.id) === String(a.targetId); })[0];
            if (trEnemy && isEliteEnemy(trEnemy)) return;
          }
          trCand.push({ ix: ix, att: a, name: a.name || def.name || a.cardId });
        });
        if (trCand.length === 1) {
          E.discardAttachment(state, trCand[0].att);
          E.helpers.log(state, card.name + '：弃掉 ' + trCand[0].name);
        } else if (trCand.length > 1) {
          openPending(state, inv, card.id, card.name, '选择一张场上的非弱点诡计卡牌弃掉。',
            trCand.map(function (x) { return { key: 'tr:' + x.ix, label: x.name }; }),
            { step: 'discardTreachery' });
          E.helpers.log(state, card.name + '：等待选择要弃掉的诡计');
        }
      } else if (op.k === 'addVictory') {
        state.victoryDisplay = state.victoryDisplay || [];
        state.victoryDisplay.push({ id: card.id, name: card.name, victory: Number(card.victory) || 1, source: card.name });
        if (op.enemy) {
          var avEnemy = state.flags && state.flags.lastDefeatedEnemy;
          if (avEnemy) {
            state.victoryDisplay.push({
              id: avEnemy.id, name: avEnemy.name, victory: Number(avEnemy.victory) || 0,
              health: avEnemy.health, source: '击败的敌人'
            });
            E.helpers.log(state, card.name + '：' + avEnemy.name + ' 与卡牌一起加入胜利区');
          }
        }
        E.helpers.log(state, card.name + '：加入胜利区');
      } else if (op.k === 'skipEncounterStep') {
        state.flags = state.flags || {};
        state.flags.skipNextEncounter = true;
        E.helpers.log(state, card.name + '：跳过下一次遭遇牌抽取');
      } else if (op.k === 'cancelEncounter') {
        state.flags = state.flags || {};
        state.flags.cancelLastEncounter = true;
        E.helpers.log(state, card.name + '：取消最近遭遇的显现效果');
      } else if (op.k === 'cancelEncounterShuffle') {
        state.flags = state.flags || {};
        state.flags.cancelLastEncounter = true;
        state.flags.returnLastEncounter = true;
        E.helpers.log(state, card.name + '：取消最近遭遇并洗回遭遇牌库');
      } else if (op.k === 'cancelAttack') {
        state.flags = state.flags || {};
        state.flags.cancelPendingAttack = true;
        E.helpers.log(state, card.name + '：取消本次敌人攻击');
      } else if (op.k === 'redirectAttackToSelf') {
        state.flags = state.flags || {};
        state.flags.redirectPendingAttack = inv.id;
        E.helpers.log(state, card.name + '：改由 ' + inv.name + ' 承受本次攻击');
      } else if (op.k === 'pendingAttackBack') {
        state.flags = state.flags || {};
        state.flags.pendingAttackBack = true;
      } else if (op.k === 'damagePendingEnemy') {
        var paEnemy = state.pendingAttack && (state.enemies || []).filter(function (e) { return String(e.id) === String(state.pendingAttack.enemyId); })[0];
        if (paEnemy) H.damageEnemy(state, paEnemy, Number(op.n) || 1);
      } else if (op.k === 'healPendingTarget') {
        var paTarget = state.pendingAttack && (state.players || []).filter(function (p) { return String(p.id) === String(state.pendingAttack.targetId); })[0];
        if (paTarget) {
          paTarget.damage = Math.max(0, (Number(paTarget.damage) || 0) - (Number(op.n) || 0));
          E.helpers.log(state, card.name + '：治愈 ' + (paTarget.name || '目标') + ' ' + (Number(op.n) || 0) + ' 点伤害');
        }
      } else if (op.k === 'attackPendingEnemy') {
        var paE = state.pendingAttack && (state.enemies || []).filter(function (e) { return String(e.id) === String(state.pendingAttack.enemyId); })[0];
        if (paE) {
          var paOk = H.runTest(state, 'combat', Number(paE.fight) || 0, rng || Math.random, { bonus: Number(op.bonus) || 0 });
          if (paOk) H.damageEnemy(state, paE, 1 + (Number(op.damage) || 0));
        }
      } else if (op.k === 'banishSelf') {
        state.banished = state.banished || [];
        var bIdx = (inv.discard || []).lastIndexOf(card.id);
        if (bIdx >= 0) inv.discard.splice(bIdx, 1);
        if (state.banished.indexOf(card.id) < 0) state.banished.push(card.id);
        E.helpers.log(state, card.name + '：放逐（移出游戏）');
      } else if (op.k === 'repeatInvestigation') {
        state.phase = 'investigation';
        if (state.inv) state.inv.turnDone = false;
        E.helpers.log(state, card.name + '：重复调查阶段');
      } else if (op.k === 'trauma') {
        inv.traumaMental = (Number(inv.traumaMental) || 0) + (Number(op.n) || 1);
        E.helpers.log(state, card.name + '：承受 ' + (Number(op.n) || 1) + ' 点精神创伤');
      } else if (op.k === 'bagAdd') {
        for (var b = 0; b < op.n; b++) state.chaos.push(op.token);
        E.helpers.log(state, '混乱袋加入 ' + op.n + ' 个[' + op.token + ']');
      } else if (op.k === 'bagRemove') {
        var removed = 0;
        for (var r = 0; r < op.n; r++) {
          var ix = state.chaos.indexOf(op.token);
          if (ix >= 0) { state.chaos.splice(ix, 1); removed++; }
        }
        E.helpers.log(state, '混乱袋移除 ' + removed + ' 个[' + op.token + ']');
      } else if (op.k === 'searchHand') {
        var start = Math.max(0, inv.deck.length - (op.n || 9));
        var found = -1;
        for (var di = inv.deck.length - 1; di >= start; di--) {
          var def = P.cards[inv.deck[di]] || {};
          var tr = String(def.traits || '');
          var hit = def.type === 'asset' && (!op.traits.length || op.traits.some(function (x) { return tr.indexOf(x) >= 0; }));
          if (hit) { found = di; break; }
        }
        if (found >= 0) {
          var got = inv.deck.splice(found, 1)[0];
          inv.hand.push(got);
          E.helpers.log(state, '检索牌库：将 ' + ((P.cards[got] && P.cards[got].name) || got) + ' 加入手牌');
        } else {
          E.helpers.log(state, '检索牌库：未找到符合条件的支援');
        }
        b16TruthSearch(state, inv);
        for (var si = inv.deck.length - 1; si > 0; si--) {
          var sj = Math.floor(Math.random() * (si + 1));
          var tmp = inv.deck[si]; inv.deck[si] = inv.deck[sj]; inv.deck[sj] = tmp;
        }
      } else if (op.k === 'searchAny') {
        var picked = -1;
        var where = null;
        for (var ci = 0; ci < inv.discard.length; ci++) {
          var cd = P.cards[inv.discard[ci]] || {};
          if (op.traits.some(function (x) { return String(cd.traits || '').indexOf(x) >= 0; })) { picked = ci; where = inv.discard; break; }
        }
        if (!where) {
          var dstart = Math.max(0, inv.deck.length - (op.n || 9));
          for (var dj = inv.deck.length - 1; dj >= dstart; dj--) {
            var dd = P.cards[inv.deck[dj]] || {};
            if (op.traits.some(function (x) { return String(dd.traits || '').indexOf(x) >= 0; })) { picked = dj; where = inv.deck; break; }
          }
        }
        if (where) {
          var gotAny = where.splice(picked, 1)[0];
          inv.hand.push(gotAny);
          E.helpers.log(state, '检索：将 ' + ((P.cards[gotAny] && P.cards[gotAny].name) || gotAny) + ' 加入手牌');
        } else {
          E.helpers.log(state, '检索：弃牌堆与牌库顶均未找到');
        }
        b16TruthSearch(state, inv);
      } else if (op.k === 'bagSwap') {
        var swapped = 0;
        for (var bi = 0; bi < state.chaos.length; bi++) {
          if (state.chaos[bi] === op.from) { state.chaos[bi] = op.to; swapped++; }
        }
        state.flags = state.flags || {};
        state.flags.bagSwapBack = (state.flags.bagSwapBack || 0) + 1;
        E.helpers.log(state, '混乱袋：' + swapped + ' 个[' + op.from + ']换为[' + op.to + ']');
      } else if (op.k === 'teamResources') {
        var teamR = H.livingPlayers(state).filter(function (p) { return p.location === inv.location; });
        if (teamR.length <= 1) {
          inv.resources += op.n;
          E.helpers.log(state, '本地点调查员获得 ' + op.n + ' 资源');
        } else {
          E.helpers.log(state, '本地点有 ' + teamR.length + ' 位调查员，' + op.n + ' 资源待分配');
        }
      } else if (op.k === 'teamDraw') {
        var teamD = H.livingPlayers(state).filter(function (p) { return p.location === inv.location; });
        if (teamD.length <= 1) {
          H.drawCards(state, inv, op.n);
          E.helpers.log(state, '本地点调查员抽取 ' + op.n + ' 张');
        } else {
          E.helpers.log(state, '本地点有 ' + teamD.length + ' 位调查员，共 ' + op.n + ' 张待分配');
        }
      } else if (op.k === 'attach') {
        var atTarget = null;
        var atId = null;
        if (op.target === 'enemy') {
          atTarget = state.playTarget
            ? (state.enemies || []).filter(function (e) { return String(e.id) === String(state.playTarget); })[0]
            : enemyOf(state, inv);
          atId = atTarget && atTarget.id;
        } else if (op.target === 'location') {
          atId = state.playTarget || inv.location;
        } else if (op.target === 'asset') {
          var atTags = attachAssetTags(card);
          var atList = (inv.assets || []).filter(function (id) { return assetMatchesTags(id, atTags); });
          atId = state.playTarget || atList[0];
          atTarget = (inv.assets || []).filter(function (id) { return String(id) === String(atId); })[0];
          if (!atId || !assetMatchesTags(atId, atTags)) {
            E.helpers.log(state, card.name + '：没有合法的附属支援');
            return;
          }
        } else {
          atId = inv.id;
        }
        if (!atId) { E.helpers.log(state, card.name + '：没有合法的附属目标'); return; }
        state.attachments = state.attachments || [];
        var attRecord = { cardId: card.id, name: card.name, targetType: op.target, targetId: atId, ownerId: inv.id };
        state.attachments.push(attRecord);
        if (E.applyAttachment) E.applyAttachment(state, attRecord, card);
        state.attachmentPending = { cardId: card.id };
        E.helpers.log(state, card.name + '：附属到 ' + atId);
      } else if (op.k === 'effect') {
        addEffect(state, {
          kind: op.effect, value: op.value, stat: op.stat, invId: op.invId || inv.id,
          scope: op.scope || 'turn', source: card.name, replaceFrom: op.source, nonEliteOnly: op.nonEliteOnly !== false,
          once: !!op.once, consume: op.consume || null
        });
        E.helpers.log(state, card.name + '：登记持续效果 ' + op.effect);
      } else if (op.k === 'rechargeAssetChoice') {
        var raPool = [];
        (state.players || []).forEach(function (pl) {
          if (!pl || pl.defeated || pl.resigned || pl.location !== inv.location) return;
          (pl.assetInstances || []).forEach(function (a, ix) {
            var ad = E.CARDS[a.id] || P.cards[a.id] || {};
            if (!/法术|遗物/.test(String(ad.traits || ''))) return;
            raPool.push({ ownerId: pl.id, ownerName: pl.name || pl.id, index: ix, id: a.id, name: a.name || ad.name || a.id });
          });
        });
        if (!raPool.length) {
          E.helpers.log(state, card.name + '：没有可选的法术或遗物支援');
        } else if (raPool.length === 1) {
          var raOne = raPool[0];
          var raOwnerOne = playerById(state, raOne.ownerId);
          var raAssetOne = raOwnerOne && (raOwnerOne.assetInstances || [])[raOne.index];
          if (raAssetOne) {
            var raTokenOne = E.helpers.revealChaosTokens(state, 1, Math.random, {})[0];
            state.lastRevealedTokens = [raTokenOne];
            if (op.mode === 'discard') {
              if (E.helpers.tokenSymbol(raTokenOne)) {
                raOwnerOne.assetInstances.splice(raOne.index, 1);
                raOwnerOne.assets = (raOwnerOne.assets || []).filter(function (x) { return String(x) !== String(raAssetOne.id); });
                state.discard = state.discard || [];
                state.discard.push(raAssetOne.id);
                E.helpers.log(state, '重新充能：' + (raAssetOne.name || raAssetOne.id) + ' 被弃掉');
              } else {
                raAssetOne.uses = (Number(raAssetOne.uses) || 0) + 3;
                E.helpers.log(state, '重新充能：' + (raAssetOne.name || raAssetOne.id) + ' 增加 3 充能');
              }
            } else {
              var raAdd = E.helpers.tokenSymbol(raTokenOne) ? 1 : 4;
              raAssetOne.uses = (Number(raAssetOne.uses) || 0) + raAdd;
              E.helpers.log(state, '重新充能：' + (raAssetOne.name || raAssetOne.id) + ' 增加 ' + raAdd + ' 充能');
            }
          }
        } else {
          openPending(state, inv, card.id, card.name, '选择要重新充能的法术或遗物支援。',
            raPool.map(function (x) { return { key: 'ra:' + x.ownerId + ':' + x.index, label: x.name + '（' + x.ownerName + '）' }; }),
            { step: 'rechargeAssetChoice', mode: op.mode || 'add' });
        }
      } else if (op.k === 'shiftDamageHorror') {
        var sdPool = [];
        (state.players || []).forEach(function (pl) {
          if (!pl || pl.defeated || pl.resigned || pl.location !== inv.location) return;
          (pl.soakAssets || []).forEach(function (a, i) {
            if (Number(a.health) > 0 || Number(a.sanity) > 0) sdPool.push({ key: 'xa:' + pl.id + ':' + i, label: a.name + '（' + (Number(a.health) > 0 ? '伤害 ' + a.health : '') + (Number(a.sanity) > 0 ? (Number(a.health) > 0 ? ' / ' : '') + '恐惧 ' + a.sanity : '') + '）' });
          });
        });
        var sdCap = Math.min(5, (Number(inv.damage) || 0) + (Number(inv.horror) || 0));
        if (!sdCap || !sdPool.length) {
          E.helpers.log(state, card.name + '：没有可转移的伤害/恐惧或支援');
        } else {
          openPending(state, inv, card.id, card.name, '选择要承接伤害/恐惧的支援（最多转移 ' + sdCap + ' 点）。', sdPool, { step: 'shiftTarget', remaining: sdCap });
        }
      } else if (op.k === 'lastClueResources') {
        var lcLoc = state.locations[inv.location] || {};
        var lcX = Math.max(0, Number(lcLoc.shroud) || 0);
        var lcTargets = (state.players || []).filter(function (pl) {
          return pl && !pl.defeated && !pl.resigned && pl.location === inv.location;
        });
        if (!lcX || !lcTargets.length) {
          E.helpers.log(state, card.name + '：没有可分配的资源');
        } else if (lcTargets.length === 1) {
          lcTargets[0].resources = (Number(lcTargets[0].resources) || 0) + lcX;
          E.helpers.log(state, card.name + '：' + lcTargets[0].name + ' 获得 ' + lcX + ' 资源');
        } else {
          openPending(state, inv, card.id, card.name, '将 ' + lcX + ' 点资源分配给所在地点的调查员。',
            lcTargets.map(function (pl) { return { key: 'lcr:' + pl.id, label: pl.name }; }),
            { step: 'lastClueResources', remaining: lcX });
        }
      } else if (op.k === 'clueHorrorHeal') {
        var chX = Math.min(3, Number(inv.clues) || 0);
        var chPool = [];
        (state.players || []).forEach(function (pl) {
          if (!pl || pl.defeated || pl.resigned || pl.location !== inv.location) return;
          if (Number(pl.horror) > 0) chPool.push({ key: 'hh:' + pl.id, label: '治愈 ' + pl.name + ' 的 2 点恐惧' });
        });
        (state.players || []).forEach(function (pl) {
          if (!pl || pl.defeated || pl.resigned || pl.location !== inv.location) return;
          (pl.assetInstances || []).forEach(function (a, i) {
            var def = E.CARDS[a.id] || a;
            var tr = Array.isArray(a.traits) ? a.traits : (Array.isArray(def.traits) ? def.traits : String(def.traits || a.traits || '').split(/[,.、 ]/));
            if (String(tr.join ? tr.join(',') : tr).indexOf('恐怖') >= 0) {
              chPool.push({ key: 'th:' + pl.id + ':' + i, label: '丢弃 ' + (a.name || a.id) + '（恐怖）' });
            }
          });
        });
        E.helpers.log(state, card.name + '：当前线索 ' + chX + '，可用于治愈或弃恐怖卡');
        if (!chX) {
          E.helpers.log(state, card.name + '：没有线索，无事发生');
        } else if (!chPool.length) {
          E.helpers.log(state, card.name + '：所在地点没有恐惧或恐怖卡牌');
        } else {
          openPending(state, inv, card.id, card.name, '选择一项（共 ' + chX + ' 次）。', chPool,
            { step: 'clueHorrorHeal', remaining: chX });
        }
      } else if (op.k === 'weakenEnemyChoice') {
        var wePool = E.helpers.enemiesAt(state, inv.location).filter(function (e) { return !isEliteEnemy(e); });
        if (!wePool.length) {
          H.log(state, card.name + '：地点没有非精英敌人');
        } else if (wePool.length === 1) {
          applyWeaken(state, inv, wePool[0], op, card.name);
        } else {
          openPending(state, inv, card.id, card.name, '选择一个非精英敌人，本阶段伤害与恐惧各 -1。',
            wePool.map(function (e) { return { key: 'we:' + e.id, label: e.name + '（伤害 ' + e.damage + ' / 恐惧 ' + e.horror + '）' }; }),
            { step: 'weakenEnemyChoice', damage: op.damage, horror: op.horror, blank: !!op.blank });
        }
      } else if (op.k === 'wildKnowledge') {
        var wkN = (Number(inv.clues) >= 2 ? 8 : 5);
        var wkCards = [];
        for (var wi = 0; wi < wkN; wi++) {
          if (!inv.deck.length) break;
          wkCards.push(inv.deck.pop());
        }
        E.helpers.log(state, card.name + '：揭示牌库顶 ' + wkCards.length + ' 张');
        if (!wkCards.length) {
          E.helpers.log(state, card.name + '：牌库为空');
        } else {
          var wkTake = Math.min(3, wkCards.length);
          openPending(state, inv, card.id, card.name, '从中抽取 ' + wkTake + ' 张，其余放到牌库顶或牌库底。',
            wkCards.map(function (cid, i) { return { key: 'wkTake:' + i, label: '抽取 ' + ((E.CARDS[cid] || {}).name || cid) }; }),
            { step: 'wildKnowledgeTake', cards: wkCards, remaining: wkTake });
        }
      } else if (op.k === 'blastAtLocation') {
        var blLocs = [];
        var blCur = state.locations[inv.location];
        if (blCur) blLocs.push(inv.location);
        ((blCur && blCur.links) || []).forEach(function (l) { if (state.locations[l]) blLocs.push(l); });
        if (!blLocs.length) {
          E.helpers.log(state, card.name + '：没有可选地点');
        } else {
          openPending(state, inv, card.id, card.name, '选择地点：对其中每个敌人和每位调查员各造成 3 点伤害。',
            blLocs.map(function (l) { return { key: 'bl:' + l, label: state.locations[l].name + '（敌人 ' + E.helpers.enemiesAt(state, l).length + '）' }; }),
            { step: 'blastAtLocation' });
        }
      } else if (op.k === 'removeDoomChoice') {
        var dmPool = [];
        if (Number((state.agenda || {}).doom) > 0) dmPool.push({ key: 'dm:agenda', label: '当前密谋（毁灭 ' + state.agenda.doom + '）' });
        Object.keys(state.locations || {}).forEach(function (l) {
          if (Number(state.locations[l].doom) > 0) dmPool.push({ key: 'dm:loc:' + l, label: state.locations[l].name + '（毁灭 ' + state.locations[l].doom + '）' });
        });
        (state.enemies || []).forEach(function (e) {
          if (Number(e.doom) > 0) dmPool.push({ key: 'dm:enemy:' + e.id, label: e.name + '（毁灭 ' + e.doom + '）' });
        });
        (inv.assetInstances || []).forEach(function (a, i) {
          if (Number(a.doom) > 0) dmPool.push({ key: 'dm:asset:' + i, label: a.name + '（毁灭 ' + a.doom + '）' });
        });
        if (!dmPool.length) {
          E.helpers.log(state, card.name + '：场上没有带毁灭的卡牌');
        } else if (dmPool.length === 1) {
          var dmOnly = dmPool[0].key;
          if (dmOnly === 'dm:agenda') state.agenda.doom = Math.max(0, Number(state.agenda.doom) - 1);
          else if (dmOnly.indexOf('dm:loc:') === 0) {
            var dmL = dmOnly.slice(7); if (state.locations[dmL]) state.locations[dmL].doom = Math.max(0, Number(state.locations[dmL].doom) - 1);
          } else if (dmOnly.indexOf('dm:enemy:') === 0) {
            var dmE = dmOnly.slice(9); var dmEn = (state.enemies || []).filter(function (e) { return String(e.id) === dmE; })[0];
            if (dmEn) dmEn.doom = Math.max(0, Number(dmEn.doom) - 1);
          } else if (dmOnly.indexOf('dm:asset:') === 0) {
            var dmA = inv.assetInstances[Number(dmOnly.slice(9))];
            if (dmA) dmA.doom = Math.max(0, Number(dmA.doom) - 1);
          }
          E.helpers.log(state, card.name + '：移除 ' + dmPool[0].label + ' 的 1 个毁灭');
        } else {
          openPending(state, inv, card.id, card.name, '移除任意一张场上卡牌的 1 个毁灭。', dmPool, { step: 'removeDoomChoice' });
        }
      } else if (op.k === 'moveEnemiesNearby') {
        var mwPool = (inv.assetInstances || []).map(function (a, i) { return { a: a, i: i }; }).filter(function (x) {
          var d = E.CARDS[x.a.id] || x.a;
          var tr = (d.traits || x.a.traits || []);
          var trText = Array.isArray(tr) ? tr.join(',') : String(tr);
          return trText.indexOf('枪械') >= 0 && Number(x.a.ammo != null ? x.a.ammo : x.a.uses) > 0;
        });
        var mwLinks = (state.locations[inv.location] && state.locations[inv.location].links || []).slice();
        if (!mwPool.length) {
          E.helpers.log(state, card.name + '：没有可花费子弹的枪械');
        } else if (!mwLinks.length) {
          E.helpers.log(state, card.name + '：没有连接地点');
        } else if (mwPool.length > 1) {
          openPending(state, inv, card.id, card.name, '选择一张枪械花费 1 子弹。',
            mwPool.map(function (x) { return { key: 'wsa:' + x.i, label: x.a.name + '（子弹 ' + Number(x.a.ammo != null ? x.a.ammo : x.a.uses) + '）' }; }),
            { step: 'warnShotAmmo', links: mwLinks });
        } else {
          var mwOnly = mwPool[0].a;
          if (mwOnly.ammo != null) mwOnly.ammo = Math.max(0, Number(mwOnly.ammo) - 1);
          else mwOnly.uses = Math.max(0, Number(mwOnly.uses) - 1);
          openPending(state, inv, card.id, card.name, '选择一个连接地点，将同地点所有非精英敌人移过去。',
            mwLinks.map(function (l) { return { key: 'wsl:' + l, label: (state.locations[l] && state.locations[l].name) || l }; }),
            { step: 'warnShotLocation' });
        }
      } else if (op.k === 'refillAssetUses') {
        var ruPool = (inv.assetInstances || []).map(function (a, i) { return { a: a, i: i }; }).filter(function (x) {
          var def = E.CARDS[x.a.id] || x.a;
          return Number(def.usesMax || def.uses || x.a.usesMax || x.a.uses) > 0;
        });
        if (!ruPool.length) {
          E.helpers.log(state, card.name + '：没有带“使用”的支援');
        } else if (ruPool.length === 1) {
          var ruOnly = ruPool[0].a;
          var ruDef = E.CARDS[ruOnly.id] || {};
          var ruMax = Number(ruOnly.usesMax || ruDef.usesMax || ruOnly.uses || ruDef.uses) || 0;
          ruOnly.uses = ruMax;
          E.helpers.log(state, card.name + '：补满 ' + ruOnly.name + ' 的充能/秘密');
          inv.actions = (Number(inv.actions) || 0) + 1;
        } else {
          openPending(state, inv, card.id, card.name, '选择一个带“使用”的支援补满。',
            ruPool.map(function (x) { return { key: 'rf:' + x.i, label: x.a.name }; }),
            { step: 'refillAssetUses' });
        }
      } else if (op.k === 'curseGaze') {
        var cgTokens = E.helpers.revealChaosTokens(state, 7) || [];
        var cgCount = 0;
        cgTokens.forEach(function (t) { if (String(t) === 'curse' || String(t) === 'auto') cgCount += 1; });
        var cgDamage = cgCount + 1;
        var cgEnemies = E.helpers.enemiesAt(state, inv.location || state.currentLocation);
        E.helpers.log(state, card.name + '：7 个标记中 ' + cgCount + ' 个诅咒，造成 ' + cgDamage + ' 点伤害');
        if (!cgEnemies.length) {
          E.helpers.log(state, card.name + '：地点没有敌人');
        } else if (cgEnemies.length === 1) {
          E.helpers.damageEnemy(state, cgEnemies[0], cgDamage, card.name);
        } else {
          openPending(state, inv, card.id, card.name, '将 ' + cgDamage + ' 点伤害分配给同地点敌人。',
            cgEnemies.map(function (e) { return { key: 'cg:' + e.id, label: e.name + '（生命 ' + e.health + '）' }; }),
            { step: 'curseGazeDamage', remaining: cgDamage });
        }
      } else if (op.k === 'starTravel') {
        var stlPool = Object.keys(state.locations || {}).filter(function (k) {
          return k !== inv.location && state.locations[k] && state.locations[k].revealed;
        });
        if (!stlPool.length) {
          E.helpers.log(state, card.name + '：没有其他已揭示地点');
        } else {
          openPending(state, inv, card.id, card.name, '选择要移动到的一个已揭示地点。',
            stlPool.map(function (k) { return { key: 'loc:' + k, label: state.locations[k].name || k }; }),
            { step: 'starTravelLoc' });
        }
      } else if (op.k === 'peekEncounterTop') {
        var peN = Math.max(1, Number(op.n) || 4);
        state.encounter = state.encounter || { deck: [], discard: [] };
        var peTop = (state.encounter.deck || []).slice(-peN);
        var peToken = E.helpers.revealChaosTokens(state, 1, rng || Math.random, {})[0];
        state.lastRevealedTokens = [peToken];
        var peSym = E.helpers.tokenSymbol(peToken);
        state.flags = state.flags || {};
        state.flags.lastPeekEncounterShuffled = !!peSym;
        if (peSym && peTop.length) {
          state.encounter.deck = (state.encounter.deck || []).slice(0, -peTop.length);
          peTop.forEach(function (x) { state.encounter.deck.splice(Math.floor(Math.random() * (state.encounter.deck.length + 1)), 0, x); });
          E.helpers.log(state, card.name + '：' + E.helpers.tokenText(peToken) + '，将遭遇牌库顶 ' + peTop.length + ' 张混洗回去');
        } else {
          E.helpers.log(state, card.name + '：' + E.helpers.tokenText(peToken) + '，遭遇牌库顶 ' + peTop.length + ' 张保持原序');
        }
      } else if (op.k === 'revealTokens') {
        var rev = [];
        if (op.untilSymbol) {
          for (var rr = 0; rr < (op.max || 10); rr++) {
            var one = H.revealChaosTokens(state, 1, rng || Math.random, {})[0];
            rev.push(one);
            if (H.tokenSymbol(one)) break;
          }
        } else {
          var revN = Number(op.n) || 1;
          if (op.extraByBless) revN += (state.chaos || []).filter(function (x) { return x === 'bless'; }).length;
          rev = H.revealChaosTokens(state, revN, rng || Math.random, {});
        }
        state.lastRevealedTokens = rev;
        E.helpers.log(state, card.name + '：揭示 ' + rev.map(H.tokenText).join('、'));
        if (op.onNonSymbol === 'bless') {
          var ns = rev.filter(function (x) { return !H.tokenSymbol(x); }).length;
          for (var nb = 0; nb < ns; nb++) state.chaos.push('bless');
          if (ns) E.helpers.log(state, card.name + '：加入 ' + ns + ' 个[bless]');
        }
        if (op.onBlessHeal) {
          var blessCount = rev.filter(function (x) { return x === 'bless'; }).length;
          var healed = 0;
          while (healed < blessCount) {
            var healTarget = (state.players || []).filter(function (p) {
              return p.location === inv.location && (Number(p.horror) || 0) > 0;
            })[0];
            if (!healTarget) break;
            healTarget.horror = Math.max(0, Number(healTarget.horror) - 1);
            healed += 1;
          }
          if (healed) E.helpers.log(state, card.name + '：治愈所在地点 ' + healed + ' 点恐惧');
        }
        if (op.branch) {
          var symSet = op.branch.symbols || ['skull', 'cultist', 'tablet', 'elder_thing', 'auto'];
          var hasSymbol = rev.some(function (x) { return symSet.indexOf(x) >= 0; });
          runOps(state, inv, hasSymbol ? op.branch.symbol : op.branch.other, card, rng);
        }
      } else if (op.k === 'revealAndSeal') {
        var st = H.revealChaosTokens(state, op.n || 1, rng || Math.random, {})[0];
        state.lastRevealedTokens = [st];
        var sealHolder = card.id;
        if (/放置入场/.test(card.text || '')) {
          state.eventAssets = state.eventAssets || [];
          state.eventAssets.push({ cardId: card.id, name: card.name, ownerId: inv.id, location: inv.location, sealed: [] });
          state.attachments = state.attachments || [];
          state.attachments.push({ cardId: card.id, name: card.name, targetType: 'self', targetId: card.id, ownerId: inv.id });
          E.helpers.log(state, card.name + '：事件放置入场');
        }
        if (H.sealChaosToken(state, st, { cardId: card.id, targetId: sealHolder, name: card.name, useNext: true })) {
          E.helpers.log(state, card.name + '：将 ' + H.tokenText(st) + ' 封印在卡牌上');
        }
      } else if (op.k === 'playAsset') {
        var pId = state.playTarget && (inv.hand || []).indexOf(state.playTarget) >= 0 ? state.playTarget : op.cardId;
        var pSource = op.source || 'hand';
        if (!pId && op.cardName) {
          var pPool = pSource === 'deck' ? inv.deck : (pSource === 'discard' ? inv.discard : inv.hand);
          pId = (pPool || []).filter(function (id) { return (E.CARDS[id] || P.cards[id] || {}).name === op.cardName; })[0];
        }
        if (!pId && (op.trait || (op.traits && op.traits.length))) {
          var traitPool = pSource === 'discard' ? (inv.discard || []) : pSource === 'deck' ? (inv.deck || []) : (inv.hand || []);
          var wantTraits = op.traits && op.traits.length ? op.traits : [op.trait];
          pId = traitPool.filter(function (id) {
            var tdef = E.CARDS[id] || P.cards[id] || {};
            if (tdef.type !== 'asset') return false;
            return wantTraits.some(function (tr) { return String(tdef.traits || '').indexOf(tr) >= 0; });
          })[0];
        }
        if (!pId) {
          var all = Object.keys(E.CARDS || P.cards).filter(function (id) { return (E.CARDS[id] || P.cards[id] || {}).type === 'asset' && (E.CARDS[id] || P.cards[id] || {}).name === op.cardName; });
          pId = all[0];
          pSource = 'collection';
        }
        var pr = E.playAssetFrom(state, inv, pId, {
          source: pSource, free: !!op.free, discount: Number(op.discount) || 0,
          spendAction: op.spendAction !== false
        });
        E.helpers.log(state, card.name + '：' + (pr.ok ? '支援入场 ' + (P.cards[pId] || {}).name : pr.msg));
      } else if (op.k === 'mirrorForm') {
        var mfPool = (inv.hand || []).filter(function (id) {
          var d = E.CARDS[id] || P.cards[id] || {};
          return d.type === 'asset' && (/法术|守护/.test(String(d.traits || '')));
        });
        if (!mfPool.length) {
          H.log(state, card.name + '：手牌没有法术/守护支援');
        } else {
          openPending(state, inv, card.id, card.name, '选择一张法术/守护支援免费放置入场；本轮结束若仍在场，洗回牌库。',
            mfPool.map(function (id) { return { key: 'mf:' + id, label: (E.CARDS[id] || P.cards[id] || {}).name || id }; }),
            { step: 'mirrorForm' });
        }
      } else if (op.k === 'swapNear2') {
        var snReach = {};
        snReach[inv.location] = 0;
        var snFrontier = [inv.location];
        for (var snStep = 1; snStep <= 2; snStep++) {
          var snNext = [];
          snFrontier.forEach(function (locId) {
            ((state.locations[locId] || {}).links || []).forEach(function (l) {
              if (!state.locations[l] || snReach[l] != null) return;
              snReach[l] = snStep;
              snNext.push(l);
            });
          });
          snFrontier = snNext;
        }
        var snPool = (state.enemies || []).filter(function (e) { return !isEliteEnemy(e) && snReach[e.location] != null; });
        if (!snPool.length) {
          H.log(state, card.name + '：两地点范围内没有非精英敌人');
        } else {
          openPending(state, inv, card.id, card.name, '选择两地点范围内的非精英敌人，与其交换位置。',
            snPool.map(function (e) { return { key: 'sn:' + e.id, label: e.name + '（' + state.locations[e.location].name + '）' }; }),
            { step: 'swapNear2' });
        }
      } else if (op.k === 'shortcutMove') {
        var scPool = (state.players || []).filter(function (pl) { return pl && !pl.defeated && !pl.resigned && pl.location === inv.location; });
        var scLocs = ((state.locations[inv.location] || {}).links || []).filter(function (l) { return state.locations[l]; });
        if (!scLocs.length) {
          H.log(state, card.name + '：没有连接地点');
        } else {
          openPending(state, inv, card.id, card.name, '选择一位调查员，移动到连接地点。',
            scPool.map(function (pl) { return { key: 'sc:' + pl.id, label: pl.name }; }),
            { step: 'shortcutWho', locs: scLocs });
        }
      } else if (op.k === 'swapAnyEnemy') {
        var swPool = (state.enemies || []).filter(function (e) {
          return !isEliteEnemy(e) && state.locations[e.location] && state.locations[e.location].revealed;
        });
        if (!swPool.length) {
          H.log(state, card.name + '：没有位于已揭示地点的非精英敌人');
        } else {
          openPending(state, inv, card.id, card.name, '选择一个非精英敌人，与其交换位置。',
            swPool.map(function (e) { return { key: 'sw:' + e.id, label: e.name + '（' + state.locations[e.location].name + '）' }; }),
            { step: 'swapAnyEnemy' });
        }
      } else if (op.k === 'lureEnemyResources') {
        var lureLinks = [inv.location].concat(((state.locations[inv.location] || {}).links) || []);
        var lurePool = (state.enemies || []).filter(function (e) { return !isEliteEnemy(e) && lureLinks.indexOf(e.location) >= 0; });
        if (!lurePool.length) {
          H.log(state, card.name + '：地点或连接地点没有非精英敌人');
        } else {
          openPending(state, inv, card.id, card.name, '选择一个非精英敌人，拉到本地点交战并获得其伤害+恐惧的资源。',
            lurePool.map(function (e) { return { key: 'lr:' + e.id, label: e.name + '（' + ((Number(e.damage) || 0) + (Number(e.horror) || 0)) + ' 资源）' }; }),
            { step: 'lureEnemyResources' });
        }
      } else if (op.k === 'trickItem') {
        var tiPool = (inv.hand || []).filter(function (id) {
          var d = E.CARDS[id] || P.cards[id] || {};
          if (d.type !== 'asset' || String(d.traits || '').indexOf('道具') < 0) return false;
          return (Number(d.cost) || 0) - 2 <= (Number(inv.resources) || 0);
        });
        if (!tiPool.length) {
          H.log(state, card.name + '：手牌没有可减费打出的道具支援');
        } else {
          openPending(state, inv, card.id, card.name, '选择一张道具支援，费用减 2 打出；回合结束时返回手牌。',
            tiPool.map(function (id) { var d = E.CARDS[id] || P.cards[id] || {}; return { key: 'ti:' + id, label: d.name + '（费用 ' + Math.max(0, (Number(d.cost) || 0) - 2) + '）' }; }),
            { step: 'trickItem' });
        }
      } else if (op.k === 'searchEncounter') {
        var se = E.searchEncounterEnemy(state, inv, op.n || 9, rng || Math.random, {
          engage: !!op.engage, attachCardId: op.attachCardId || card.id, attachName: card.name,
          fallbackDraw: op.fallbackDraw === false ? false : undefined
        });
        if (!se) E.helpers.log(state, card.name + '：遭遇牌库中没有可生成的敌人');
        else {
          state.flags = state.flags || {};
          if (!state.flags.lastSearchEnemyId && se.id) state.flags.lastSearchEnemyId = se.id;
        }
      } else if (op.k === 'returnAsset') {
        var assetIx = -1;
        (inv.assets || []).forEach(function (id, ix) {
          if (assetIx >= 0) return;
          var def = P.cards[id] || {};
          if ((op.cardId && id === op.cardId) || (op.trait && String(def.traits || '').indexOf(op.trait) >= 0) || (!op.cardId && !op.trait)) assetIx = ix;
        });
        if (assetIx >= 0) {
          var retId = inv.assets.splice(assetIx, 1)[0];
          inv.assetInstances = (inv.assetInstances || []).filter(function (x) { return String(x.id) !== String(retId); });
          inv.soakAssets = (inv.soakAssets || []).filter(function (x) { return String(x.id) !== String(retId); });
          inv.hand.push(retId);
          E.helpers.log(state, card.name + '：将 ' + ((P.cards[retId] || {}).name || retId) + ' 返回手牌');
        }
      }
    });
  }

  function locationsWithin(state, start, depth) {
    var seen = [start];
    var queue = [[start, 0]];
    while (queue.length) {
      var cur = queue.shift();
      if (cur[1] >= depth) continue;
      var loc = state.locations[cur[0]] || {};
      (loc.links || []).forEach(function (next) {
        if (seen.indexOf(next) >= 0) return;
        seen.push(next);
        queue.push([next, cur[1] + 1]);
      });
    }
    return seen;
  }

  function actionTarget(state, inv, mode) {
    var H = E.helpers;
    if (state.playTarget) {
      var chosen = (state.enemies || []).filter(function (e) { return String(e.id) === String(state.playTarget); })[0];
      if (chosen) return chosen;
    }
    if (mode === 'connection') {
      var here = state.locations[inv.location] || {};
      var links = here.links || [];
      for (var i = 0; i < links.length; i++) {
        var list = H.enemiesAt(state, links[i]) || [];
        if (list.length) return list[0];
      }
    } else if (mode === 'nearby') {
      var local = H.enemiesAt(state, inv.location) || [];
      if (local.length) return local[0];
      var here2 = state.locations[inv.location] || {};
      var links2 = here2.links || [];
      for (var i2 = 0; i2 < links2.length; i2++) {
        var list2 = H.enemiesAt(state, links2[i2]) || [];
        if (list2.length) return list2[0];
      }
    } else if (mode === 'within2') {
      var nearIds = locationsWithin(state, inv.location, 2);
      for (var i3 = 0; i3 < nearIds.length; i3++) {
        var list3 = H.enemiesAt(state, nearIds[i3]) || [];
        if (list3.length) return list3[0];
      }
    } else if (mode === 'anyRevealed') {
      var ids = Object.keys(state.locations);
      for (var j = 0; j < ids.length; j++) {
        var l = state.locations[ids[j]];
        if (!l || !l.revealed || l.inPlay === false) continue;
        var es = H.enemiesAt(state, ids[j]) || [];
        if (es.length) return es[0];
      }
    }
    return enemyOf(state, inv);
  }

  function runEventAction(state, inv, card, script, rng) {
    var H = E.helpers;
    var mods = script.mods || { skill: 0, damage: 0, autoSuccess: false, allTargets: false };
    var playedFromDiscard = !!(state.flags && state.flags.playedFromDiscard === card.id);
    var type = script.action.type;
    var target = null;
    var diff = 3;
    runOps(state, inv, script.pre, card, rng);
    if (type === 'attack' || type === 'evade') {
      target = actionTarget(state, inv, mods.targetMode);
      if (!target) { E.helpers.log(state, card.name + '：没有可指定的敌人'); return false; }
      diff = Math.max(0, (Number(type === 'attack' ? target.fight : target.evade) || 0) + (Number(mods.fightMod) || 0));
    } else {
      var loc = H.locationOf(state, inv);
      diff = Math.max(0, Number(loc && loc.shroud) || 0);
    }
    if (type === 'evade' && mods.allTargets) {
      var list = H.enemiesAt(state, inv.location) || [];
      list.forEach(function (e) { e.exhausted = true; e.engaged = false; });
      E.helpers.log(state, card.name + '：自动躲避本地点 ' + list.length + ' 个敌人');
      runOps(state, inv, script.success, card, rng);
      return true;
    }
    var success = mods.autoSuccess || H.runTest(state, (script.test && script.test.stat) || script.action.stat || (type === 'attack' ? 'combat' : 'agi'), diff, rng || Math.random, { inv: inv, bonus: mods.skill });
    if (success) {
      if (type === 'attack') {
        var dmg = 1 + (Number(mods.damage) || 0);
        if (playedFromDiscard && script.fromDiscardDamage) dmg += Number(script.fromDiscardDamage) || 0;
        if (mods.nonEliteDamage != null && !/精英/.test(String(target.traits || target.name))) dmg = 1 + Number(mods.nonEliteDamage);
        if (mods.clue2Damage != null && (Number(inv.clues) || 0) >= 2) dmg = 1 + Number(mods.clue2Damage);
        if (mods.exhaustedDamage != null && target.exhausted) dmg = 1 + Number(mods.exhaustedDamage);
        H.damageEnemy(state, target, dmg);
        E.helpers.log(state, '事件攻击命中：对 ' + target.name + ' 造成 ' + dmg + ' 点伤害');
        if (mods.extra && target.health > 0) {
          var diff2 = Math.max(0, Number(target.fight) || 0);
          var s2 = H.runTest(state, (script.test && script.test.stat) || script.action.stat || 'combat', diff2, rng || Math.random, { inv: inv, bonus: mods.secondSkill });
          if (s2) {
            H.damageEnemy(state, target, 1 + (Number(mods.secondDamage) || 0));
            E.helpers.log(state, '事件攻击再次命中：' + target.name);
          } else {
            E.helpers.log(state, '事件攻击再次攻击失败');
          }
        }
      } else if (type === 'investigate') {
        var here = H.locationOf(state, inv);
        for (var i = 0; i < 1 && here && here.clues > 0; i++) {
          here.clues -= 1;
          H.gainClues(state, inv, 1, here);
        }
        E.helpers.log(state, '事件调查成功：发现 1 个线索');
      } else {
        target.exhausted = true;
        target.engaged = false;
        E.helpers.log(state, '事件躲避成功：' + target.name + ' 横置并解除交战');
      }
    }
    runOps(state, inv, success ? script.success : script.failure, card, rng);
    E.helpers.log(state, card.name + '：事件行动' + (success ? '成功' : '失败'));
    return success;
  }

  E.registerCardEffect('officialScript', function (state, inv, card, id, rng) {
    var script = card.officialScript;
    var H = E.helpers;
    if (!script) { E.helpers.log(state, card.name + '：按官方卡面文本结算'); return; }
    if (script.manual) { E.helpers.log(state, card.name + '：' + script.batch + ' 批次按官方文本结算'); return; }
    if (script.action) { runEventAction(state, inv, card, script, rng); return; }
    if (script.ops && script.ops.length) {
      if (script.cost && script.cost.length) runOps(state, inv, script.cost, card, rng);
      runOps(state, inv, script.ops, card, rng);
      if (script.partial) E.helpers.log(state, card.name + '：其余能力按官方文本手动结算');
      return;
    }
    runOps(state, inv, script.pre, card, rng);
    if (!script.test) return;
    var target = script.test.target === 'enemy' ? enemyOf(state, inv) : null;
    var diff = script.test.difficulty === 'X'
      ? Math.max(1, target ? Number(target.health) || 3 : 3)
      : Number(script.test.difficulty) || 3;
    var success = H.runTest(state, script.test.stat, diff, rng || Math.random, { inv: inv });
    runOps(state, inv, success ? script.success : script.failure, card, rng);
    E.helpers.log(state, card.name + '：检定' + (success ? '成功' : '失败') + '，结算对应分支');
  });

  if (E.registerHook) E.registerHook('roundEnd', function (state) {
    var n = state.flags && state.flags.bagSwapBack;
    if (!n) return;
    for (var i = 0; i < state.chaos.length; i++) {
      if (state.chaos[i] === 'bless') state.chaos[i] = 'curse';
    }
    state.flags.bagSwapBack = n - 1;
    E.helpers.log(state, '命运之潮结束：祝福标记换回诅咒标记');
  });

  function isEliteEnemy(e) {
    return !!(e && (e.elite || e.boss || /精英|elite/i.test(String(e.traits || e.subtype || e.name || ''))));
  }

  function isEnemyHuman(e) {
    return !!(e && /类人|human/i.test(String(e.traits || e.subtype || '')));
  }

  function ensureEffectStore(state) {
    state.effects = state.effects || [];
    return state.effects;
  }

  function applyWeaken(state, inv, en, op, source) {
    if (!en) return;
    if (op.damage) en.damage = Math.max(0, (Number(en.damage) || 0) + Number(op.damage));
    if (op.horror) en.horror = Math.max(0, (Number(en.horror) || 0) + Number(op.horror));
    if (op.blank) en.blankText = true;
    if (op.fight) en.fight = (Number(en.fight) || 0) + Number(op.fight);
    if (op.evade) en.evade = (Number(en.evade) || 0) + Number(op.evade);
    addEffect(state, { kind: 'enemyWeaken', scope: 'phase', enemyId: en.id, damage: op.damage || 0, horror: op.horror || 0, blank: !!op.blank, fight: op.fight || 0, evade: op.evade || 0, source: source || '' });
    E.helpers.log(state, (source || '效果') + '：' + en.name + ' 本阶段被弱化');
  }

  function revertEnemyWeaken(state, e) {
    var en = (state.enemies || []).filter(function (x) { return String(x.id) === String(e.enemyId); })[0];
    if (!en) return;
    if (e.damage) en.damage = Math.max(0, (Number(en.damage) || 0) - e.damage);
    if (e.horror) en.horror = Math.max(0, (Number(en.horror) || 0) - e.horror);
    if (e.blank) en.blankText = false;
    if (e.fight) en.fight = Math.max(0, (Number(en.fight) || 0) - e.fight);
    if (e.evade) en.evade = Math.max(0, (Number(en.evade) || 0) - e.evade);
  }

  function addEffect(state, effect) {
    if (!effect || !effect.kind) return null;
    const rec = Object.assign({ scope: 'turn', source: '卡牌' }, effect);
    rec.addedRound = Number(state.round) || 1;
    ensureEffectStore(state).push(rec);
    return rec;
  }

  function removeEffects(state, pred) {
    const list = ensureEffectStore(state);
    const removed = list.filter(pred);
    state.effects = list.filter((x) => !pred(x));
    return removed;
  }

  function effectMatchesInv(effect, inv) {
    return !effect.invId || String(effect.invId) === String(inv && inv.id);
  }

  function effectMatchesStat(effect, statKey) {
    return !effect.stat || effect.stat === 'all' || effect.stat === statKey;
  }

  E.addEffect = addEffect;
  E.removeEffects = removeEffects;

  E.applyEffectsToTest = function (state, ctx) {
    ensureEffectStore(state).forEach(function (e) {
      if (!effectMatchesInv(e, ctx.inv) || !effectMatchesStat(e, ctx.statKey)) return;
      if (e.kind === 'statSet') ctx.base = Number(e.value) || 0;
      if (e.kind === 'statReplace' && (e.replaceFrom || e.source)) ctx.base = E.helpers.totalStat(state, ctx.inv, e.replaceFrom || e.source);
      if (e.kind === 'testBonus') ctx.bonus = (Number(ctx.bonus) || 0) + (Number(e.value) || 0);
      if (e.kind === 'difficulty') ctx.difficulty = Math.max(0, (Number(ctx.difficulty) || 0) + (Number(e.value) || 0));
      if (e.kind === 'skipToken') ctx.skipToken = true;
      if (e.kind === 'autoSuccess') ctx.autoSuccess = true;
      if (e.consume === 'test') e.consumed = true;
    });
    removeEffects(state, function (e) { return e.consumed; });
  };

  E.findEffect = function (state, kind) {
    return ensureEffectStore(state).filter(function (e) { return e.kind === kind; })[0] || null;
  };

  function attachAssetTags(card) {
    var m = /附属到([^。]*)/.exec(clean(card && card.text));
    if (!m) return [];
    var tags = [];
    var re = /\[\[([^\]]+)\]\]/g;
    var x;
    while ((x = re.exec(m[1]))) tags.push(x[1]);
    return tags;
  }

  function assetMatchesTags(assetId, tags) {
    if (!tags.length) return true;
    var traits = String(((P.cards[assetId] || {}).traits) || '');
    return tags.some(function (tag) { return traits.indexOf(tag) >= 0; });
  }

  function attachmentsAt(state, cardId, targetType, targetId) {
    return (state.attachments || []).filter(function (a) {
      return a.cardId === cardId && a.targetType === targetType && String(a.targetId) === String(targetId);
    });
  }

  function returnAttachmentToHand(state, att) {
    if (E.revertAttachment) E.revertAttachment(state, att);
    var owner = (state.players || []).filter(function (p) { return String(p.id) === String(att.ownerId); })[0];
    if (owner) owner.hand.push(att.cardId);
    state.attachments = (state.attachments || []).filter(function (x) { return x !== att; });
    E.helpers.log(state, att.name + ' 返回' + (owner ? owner.name : '') + '手牌');
  }

  E.applyAttachment = function (state, att, card) {
    if (!att || !card) return;
    var owner = (state.players || []).filter(function (p) { return String(p.id) === String(att.ownerId); })[0];
    var inst = owner && (owner.assetInstances || []).filter(function (x) { return String(x.id) === String(att.targetId); })[0];
    if (card.id === '10028' && inst) inst.slotReduced = (Number(inst.slotReduced) || 0) + 1;
    if (card.id === '04019' && owner) {
      var sa = (owner.soakAssets || []).filter(function (x) { return String(x.id) === String(att.targetId); })[0];
      if (sa) {
        sa.health += 1; sa.healthMax += 1; sa.sanity += 1; sa.sanityMax += 1;
        att.boostedSoak = true;
      }
    }
    if (card.id === '07261' && inst) inst.hasWillBonus = true;
    if (card.id === '04193' && inst) inst.monsterDamageBonus = (Number(inst.monsterDamageBonus) || 0) + 1;
  };

  E.revertAttachment = function (state, att) {
    if (!att) return;
    var owner = (state.players || []).filter(function (p) { return String(p.id) === String(att.ownerId); })[0];
    if (!owner) return;
    var inst = (owner.assetInstances || []).filter(function (x) { return String(x.id) === String(att.targetId); })[0];
    if (att.cardId === '10028' && inst) inst.slotReduced = Math.max(0, (Number(inst.slotReduced) || 0) - 1);
    if (att.boostedSoak) {
      var sa = (owner.soakAssets || []).filter(function (x) { return String(x.id) === String(att.targetId); })[0];
      if (sa) {
        sa.health = Math.max(0, sa.health - 1); sa.healthMax = Math.max(0, sa.healthMax - 1);
        sa.sanity = Math.max(0, sa.sanity - 1); sa.sanityMax = Math.max(0, sa.sanityMax - 1);
      }
    }
    if (att.cardId === '07261' && inst) inst.hasWillBonus = false;
    if (att.cardId === '04193' && inst) inst.monsterDamageBonus = Math.max(0, (Number(inst.monsterDamageBonus) || 0) - 1);
  };

  if (E.registerHook) {
    E.registerHook('tokenWouldReveal', function (state, ctx) {
      if (!ctx || ctx.token || ctx.skip) return;
      state.sealedTokens = state.sealedTokens || [];
      var pending = state.sealedTokens.filter(function (s) { return s.useNext; })[0];
      if (!pending) return;
      state.sealedTokens = state.sealedTokens.filter(function (s) { return s !== pending; });
      ctx.token = pending.token;
      state.chaos.push(pending.token);
      state.flags = state.flags || {};
      state.flags.sealedCardUsed = pending.cardId;
      E.helpers.log(state, '改为结算封印在 ' + (pending.name || pending.cardId) + ' 上的 ' + E.helpers.tokenText(pending.token));
    });
    E.registerHook('testFinished', function (state) {
      var used = state.flags && state.flags.sealedCardUsed;
      if (!used) return;
      state.flags.sealedCardUsed = null;
      (state.attachments || []).slice().forEach(function (a) {
        if (a.cardId === used && a.targetType === 'self') E.discardAttachment(state, a);
      });
      state.eventAssets = (state.eventAssets || []).filter(function (x) { return x.cardId !== used; });
    });
    function openDiscardAttackTarget(state, inv, card, data) {
    var pool = (state.enemies || []).filter(function (e) { return e.location === inv.location && e.health > 0; });
    if (!pool.length) {
      E.helpers.log(state, card.name + '：所在地点没有可攻击的敌人');
      return;
    }
    openPending(state, inv, card.id, card.name,
      '选择攻击目标。已弃 ' + (data.count || 0) + ' 张手牌：技能 +' + ((Number(data.count) || 0) * (data.bonusPer || 0)) + '，伤害 +' + ((Number(data.count) || 0) * (data.damagePer || 0)) + '。',
      pool.map(function (e) { return { key: 'dat:' + e.id, label: (e.name || e.id) + '（战斗 ' + (e.fight || '?') + '）' }; }),
      { step: 'attackWithDiscardTarget', stat: data.stat, bonusPer: data.bonusPer, damagePer: data.damagePer, max: data.max, count: data.count });
  }

  function resumeFailedAttackReaction(state, reaction) {
    state.pendingReaction = null;
    if (!reaction) return;
    var rInv = playerById(state, reaction.invId);
    var rEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(reaction.enemyId); })[0];
    if (rInv && rEnemy && E.helpers.enemyRetaliate) E.helpers.enemyRetaliate(state, rInv, rEnemy);
  }

  E.registerHook('attackFailedWouldResolve', function (state, ctx) {
    if (!ctx || !ctx.inv) return;
    var afInv = ctx.inv;
    if ((afInv.hand || []).indexOf('51009') < 0) return;
    if (Number(ctx.by) > 3) return;
    var afCard = (E.CARDS['51009'] || P.cards['51009'] || {});
    var afOpts = [];
    if ((Number(afInv.resources) || 0) >= 2) afOpts.push({ key: 'r51009:play', label: '打出“哎呀！”：对所在地点任一敌人造成本次攻击伤害' });
    afOpts.push({ key: 'r51009:skip', label: '不打出，继续结算' });
    var afReaction = { kind: '51009', invId: afInv.id, enemyId: ctx.enemy && ctx.enemy.id, attackDamage: Number(ctx.attackDamage) || 0, by: Number(ctx.by) || 0 };
    state.pendingReaction = afReaction;
    openPending(state, afInv, '51009', afCard.name || '哎呀！',
      '攻击检定失败，且低于难度 ' + (Number(ctx.by) || 0) + ' 点（≤3）。是否打出“哎呀！”，对所在地点任一敌人造成本次攻击的伤害？',
      afOpts, { step: 'attackFailedReaction51009', reaction: afReaction });
    ctx.paused = true;
  });

  E.registerHook('choiceResolved', function (state, p) {
      if (!p || !p.data || !p.data.cardId) return;
      var picker = (state.players || []).filter(function (x) { return String(x.id) === String(p.inv); })[0];
      if (!picker) return;
      if (p.data.step === 'concealedEffectChoice') {
        var ceCard = p.data.card || {};
        var ceSc = E.SCENARIOS && E.SCENARIOS[state.scenario];
        var ceExpose = null;
        if (String(p.choice || '').indexOf('expose') === 0) {
          var ceParts = String(p.choice).split(':');
          var ceOption = (p.data.exposeOptions || []).filter(function (o) { return o.key === p.choice; })[0];
          if (ceOption) ceExpose = ceOption;
          else if (ceParts.length >= 3) ceExpose = { locId: ceParts[1], uid: ceParts[2] };
          else if ((p.data.exposeOptions || []).length) ceExpose = p.data.exposeOptions[0];
        }
        if (ceExpose && ceSc && typeof ceSc.exposeConcealedMini === 'function') {
          ceSc.exposeConcealedMini(state, picker, ceExpose.locId, ceExpose.uid);
          E.helpers.log(state, (ceCard.name || '卡牌效果') + '：改为揭露1张隐匿迷你卡');
          runOps(state, picker, p.data.restOps || [], ceCard, Math.random, { used: true });
        } else {
          runOps(state, picker, p.data.resumeOps || [], ceCard, Math.random, { used: true });
        }
        return;
      }
      if (p.data.cardId === '05016' && p.data.step === 'evadeMayDamage') {
        var emdE = (state.enemies || []).filter(function (e) { return String(e.id) === String(p.data.enemyId); })[0];
        if (p.choice === 'evdmg:yes' && emdE) {
          emdE.exhausted = false;
          emdE.engaged = true;
          emdE.engagedWith = [picker.id];
          E.helpers.damageEnemy(state, emdE, 1);
          E.helpers.log(state, '我不会再逃了：对 ' + emdE.name + ' 造成 1 点伤害，不横置');
        }
        return;
      }
      if (p.data.step === 'playSpellPick') {
        var pscIx = Number(String(p.choice || '').replace('psc:', ''));
        var psc = (p.data.pool || [])[pscIx];
        if (!psc) return;
        E.playAssetFrom(state, picker, psc.id, { source: psc.source, discount: 3, spendAction: false });
        return;
      }
      if (p.data.step === 'moveRevealed') {
        var mrLoc = String(p.choice || '').replace('mv:', '');
        if (state.locations[mrLoc]) E.helpers.moveInvestigator(state, picker, mrLoc, { via: 'event' });
        return;
      }
      if (p.data.step === 'moveClueChoice') {
        var mcLoc = String(p.choice || '').replace('pc:', '');
        if (mcLoc !== 'skip' && state.locations[mcLoc] && Number(state.locations[mcLoc].clues) > 0) {
          state.locations[mcLoc].clues -= 1;
          state.locations[picker.location].clues = (Number(state.locations[picker.location].clues) || 0) + 1;
          E.helpers.log(state, '有利位置：移动 1 个线索到 ' + (state.locations[picker.location].name || picker.location));
        }
        return;
      }
      if (p.data.step === 'stealPick') {
        var stpId = String(p.choice || '').replace('st:', '');
        var stpEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === stpId && e.health > 0; })[0];
        if (!stpEnemy) return;
        E.helpers.runTestThen(state, 'agi', Number(stpEnemy.evade) || 0, Math.random, { inv: picker, evade: true, evadeEnemyId: stpEnemy.id }, function (ok) {
          if (!ok) return;
          stpEnemy.exhausted = true;
          stpEnemy.engaged = false;
          stpEnemy.engagedWith = [];
          if (String(stpEnemy.location) === String(picker.location)) {
            var stpLink = (state.locations[picker.location] && state.locations[picker.location].links || [])[0];
            if (stpLink) stpEnemy.location = stpLink;
            E.helpers.log(state, '偷梁换柱：躲避并将敌人移到连接地点');
          } else {
            var stpOld = picker.location;
            picker.location = stpEnemy.location;
            stpEnemy.location = stpOld;
            E.helpers.log(state, '偷梁换柱：成功躲避并交换地点');
          }
        });
        return;
      }
      if (p.data.step === 'freeformPick') {
        var ffSkill = String(p.choice || '').replace('perf:', '');
        var ffPool = (state.enemies || []).filter(function (e) {
          return e.health > 0 && String(e.location) === String(picker.location);
        });
        var ffEnemy = ffPool[0];
        if (!ffEnemy) return;
        E.helpers.runTestThen(state, ffSkill, 3, Math.random, { inv: picker }, function (ok) {
          if (!ok) return;
          if (ffSkill === 'will') ffEnemy.doom = Math.max(0, (Number(ffEnemy.doom) || 0) - 1);
          else if (ffSkill === 'int') {
            var ffLoc = state.locations[picker.location] || {};
            if (Number(ffLoc.clues) > 0) { ffLoc.clues -= 1; E.helpers.gainClues(state, picker, 1, ffLoc); }
          } else if (ffSkill === 'agi') { ffEnemy.exhausted = true; ffEnemy.engaged = false; ffEnemy.engagedWith = []; }
          else if (ffSkill === 'combat') E.helpers.damageEnemy(state, ffEnemy, 2);
          E.helpers.log(state, '自由表演：' + ffSkill + ' 检定成功');
        });
        return;
      }
      if (p.data.cardId === '09106') {
        var pair = String(p.choice || '').split(':').slice(1);
        ['will', 'int', 'combat', 'agi'].forEach(function (st) {
          var add = pair.indexOf(st) >= 0 ? 1 : -1;
          picker.stats[st] = Math.max(0, (Number(picker.stats[st]) || 0) + add);
        });
        E.helpers.log(state, '整装待发：' + pair.join('/') + ' +1，其它 -1');
        return;
      }
      if (p.data.cardId === '09107') {
        if (p.choice === 'move') {
          (state.enemies || []).forEach(function (e) {
            if (e.elite || e.engagedWith && e.engagedWith.length) return;
            var step = E.helpers.nextStepToward(state, e.location, picker.location);
            if (step) e.location = step.step;
          });
        } else {
          (state.enemies || []).forEach(function (e) {
            e.engaged = false; e.engagedWith = [];
            var link = (state.locations[e.location] && state.locations[e.location].links || [])[0];
            if (link) e.location = link;
          });
        }
        E.helpers.log(state, '猎人还是猎物：' + (p.choice === 'move' ? '敌人接近' : '全部解除交战'));
        return;
      }
      if (p.data.cardId === '09109') {
        if (p.choice === 'action') {
          picker.actions = (Number(picker.actions) || 0) + 1;
          if (picker.hand.length) {
            var ai = Math.floor(Math.random() * picker.hand.length);
            picker.discard.push(picker.hand.splice(ai, 1)[0]);
          }
        } else {
          picker.actionsNextTurn = (Number(picker.actionsNextTurn) || 0) + 1;
          E.helpers.drawCards(state, picker, 3);
        }
        E.helpers.log(state, '抉择时刻：' + p.choice);
        return;
      }
      if (p.data.cardId === '09118') {
        if (p.choice === 'heal') {
          if (state.agenda) state.agenda.doom = (Number(state.agenda.doom) || 0) + 1;
          (state.players || []).forEach(function (pl) {
            pl.damage = Math.max(0, (Number(pl.damage) || 0) - 3);
            pl.horror = Math.max(0, (Number(pl.horror) || 0) - 3);
          });
        } else {
          if (state.agenda) state.agenda.doom = Math.max(0, (Number(state.agenda.doom) || 0) - 1);
          (state.players || []).forEach(function (pl) {
            E.helpers.takeDamage(state, pl, 1, { direct: true });
            E.helpers.takeHorror(state, pl, 1, { direct: true });
          });
        }
        return;
      }
      if (p.data.cardId === '08085' && p.data.step === 'trackPreyClues') {
        var tpcId = String(p.choice || '').replace('trc2:', '');
        var tpcEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === tpcId && e.health > 0; })[0];
        if (!tpcEnemy || !tpcEnemy.location) return;
        for (var tpcN = 0; tpcN < 2; tpcN++) {
          var tpcStep = E.helpers.nextStepToward(state, picker.location, tpcEnemy.location);
          if (!tpcStep) break;
          if (!E.helpers.moveInvestigator(state, picker, tpcStep.step, { via: 'effect' })) break;
          var tpcLoc = state.locations[picker.location] || {};
          if (Number(tpcLoc.clues) > 0) {
            takeCluesFrom(state, picker, 1, tpcLoc);
            H.log(state, '追踪：在 ' + (tpcLoc.name || picker.location) + ' 发现 1 个线索');
          }
        }
        return;
      }
      if (p.data.cardId === '08066' && p.data.step === 'parallelFatePick') {
        var pfId = String(p.choice || '').replace('pf:', '');
        var pfInv = (state.players || []).filter(function (pl) { return String(pl.id) === pfId; })[0];
        if (!pfInv) return;
        var pfOpts = [{ key: 'pfd:inv', label: pfInv.name + ' 的牌库顶 6 张' }];
        if (((state.encounter && state.encounter.deck) || []).length >= 6) pfOpts.push({ key: 'pfd:enc', label: '遭遇牌库顶 6 张' });
        openPending(state, picker, '08066', '平行命运', '选择要看哪个牌库的顶 6 张。', pfOpts,
          { step: 'parallelFateDeck', invId: pfInv.id });
        return;
      }
      if (p.data.cardId === '08066' && p.data.step === 'parallelFateDeck') {
        var pfTarget = (state.players || []).filter(function (pl) { return String(pl.id) === String(p.data.invId); })[0];
        if (!pfTarget) return;
        var pfSource = p.choice === 'pfd:enc' ? 'enc' : 'inv';
        var pfCards;
        if (pfSource === 'enc') {
          pfCards = state.encounter.deck.splice(0, 6);
        } else {
          pfCards = pfTarget.deck.splice(0, 6);
        }
        var pfNames = pfCards.map(function (c) {
          if (pfSource === 'enc') return c.name || c.key || '遭遇卡';
          var cc = E.CARDS[c] || P.cards[c] || {};
          return cc.name || c;
        });
        openPending(state, picker, '08066', '平行命运',
          '查看：' + pfNames.join('、') + '。选择如何放回。',
          [{ key: 'pfret:orig', label: '按当前顺序放回牌库顶' }, { key: 'pfret:shuffle', label: '将这 6 张洗回牌库' }, { key: 'pfret:order', label: '逐张重排后放回牌库顶' }],
          { step: 'parallelFateReturn', invId: pfTarget.id, source: pfSource, cards: pfCards });
        return;
      }
      if (p.data.cardId === '08066' && p.data.step === 'parallelFateReturn') {
        var pfT2 = (state.players || []).filter(function (pl) { return String(pl.id) === String(p.data.invId); })[0];
        if (!pfT2) return;
        var pfDeck = p.data.source === 'enc' ? state.encounter.deck : pfT2.deck;
        if (p.choice === 'pfret:shuffle') {
          Array.prototype.push.apply(pfDeck, p.data.cards);
          for (var pfs = pfDeck.length - 1; pfs > 0; pfs--) {
            var pfj = Math.floor(Math.random() * (pfs + 1));
            var pft = pfDeck[pfs]; pfDeck[pfs] = pfDeck[pfj]; pfDeck[pfj] = pft;
          }
          H.log(state, '平行命运：6 张卡牌洗回牌库');
          if (p.data.source === 'inv') H.drawCards(state, pfT2, 1);
        } else if (p.choice === 'pfret:order') {
          openPending(state, picker, '08066', '平行命运', '依次选择放在牌库顶的卡牌。',
            p.data.cards.map(function (c, i) { return { key: 'pfo:' + i, label: (p.data.source === 'enc' ? (c.name || c.key) : ((E.CARDS[c] || P.cards[c] || {}).name || c)) }; }),
            { step: 'parallelFateOrder', invId: pfT2.id, source: p.data.source, pool: p.data.cards, selected: [] });
        } else {
          Array.prototype.unshift.apply(pfDeck, p.data.cards);
          H.log(state, '平行命运：6 张卡牌按当前顺序放回牌库顶');
          if (p.data.source === 'inv') H.drawCards(state, pfT2, 1);
        }
        return;
      }
      if (p.data.cardId === '08066' && p.data.step === 'parallelFateOrder') {
        var pfoIdx = Number(String(p.choice || '').replace('pfo:', ''));
        if (!(pfoIdx >= 0) || pfoIdx >= p.data.pool.length) return;
        p.data.selected.push(p.data.pool[pfoIdx]);
        p.data.pool.splice(pfoIdx, 1);
        if (p.data.pool.length) {
          openPending(state, picker, '08066', '平行命运', '依次选择放在牌库顶的卡牌。',
            p.data.pool.map(function (c, i) { return { key: 'pfo:' + i, label: (p.data.source === 'enc' ? (c.name || c.key) : ((E.CARDS[c] || P.cards[c] || {}).name || c)) }; }),
            p.data);
        } else {
          var pfT3 = (state.players || []).filter(function (pl) { return String(pl.id) === String(p.data.invId); })[0];
          var pfDeck3 = p.data.source === 'enc' ? state.encounter.deck : pfT3.deck;
          Array.prototype.unshift.apply(pfDeck3, p.data.selected);
          H.log(state, '平行命运：6 张卡牌按选择顺序放回牌库顶');
          if (p.data.source === 'inv') H.drawCards(state, pfT3, 1);
        }
        return;
      }
      if (p.data.cardId === '07154' && p.data.step === 'callOfTruth') {
        var ctDest = String(p.choice || '').replace('ct:', '');
        if (!state.locations[ctDest]) return;
        for (var ctN = 0; ctN < 30 && picker.location !== ctDest; ctN++) {
          var ctStep = E.helpers.nextStepToward(state, picker.location, ctDest);
          if (!ctStep) break;
          var ctMoved = E.helpers.moveInvestigator(state, picker, ctStep.step, { via: 'effect' });
          if (!ctMoved) break;
          if (picker.location === ctDest) break;
          var ctHere = state.locations[picker.location] || {};
          if (ctHere.revealed) break;
          var ctEng = (state.enemies || []).some(function (e) { return e.health > 0 && e.location === picker.location && (e.engaged || (e.engagedWith || []).indexOf(picker.id) >= 0); });
          if (ctEng) break;
        }
        E.helpers.log(state, '真相的呼唤：移动到 ' + ((state.locations[picker.location] || {}).name || picker.location));
        return;
      }
      if (p.data.cardId === '08084' && p.data.step === 'trackPrey') {
        var trEnemyId = String(p.choice || '').replace('tr:', '');
        var trEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(trEnemyId) && e.health > 0; })[0];
        if (!trEnemy || !trEnemy.location) return;
        var trPath = [picker.location], trCur = picker.location, trGuard = 0;
        while (trCur !== trEnemy.location && trGuard < 30) {
          var trNext = E.helpers.nextStepToward(state, trCur, trEnemy.location);
          if (!trNext) break;
          trCur = trNext.step;
          trPath.push(trCur);
          trGuard += 1;
        }
        var trClueLocs = trPath.slice(1).filter(function (lid) {
          var l = state.locations[lid] || {};
          var occupied = (state.players || []).some(function (pl) { return !pl.defeated && pl.location === lid; });
          return !occupied && Number(l.clues) > 0;
        });
        openPending(state, picker, '08084', '追踪', '选择：朝该敌人移动 2 次，或在最短路径上的无人地点发现 1 个线索。',
          [{ key: 'tr:move', label: '朝敌人移动 2 次' }].concat(trClueLocs.map(function (lid) {
            return { key: 'trc:' + lid, label: '在' + ((state.locations[lid] || {}).name || lid) + '发现 1 个线索' };
          })), { step: 'trackPreyChoice', enemyId: trEnemy.id, path: trPath });
        return;
      }
      if (p.data.cardId === '08084' && p.data.step === 'trackPreyChoice') {
        if (p.choice === 'tr:move') {
          for (var trm = 0; trm < 2; trm++) {
            var trmEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(p.data.enemyId); })[0];
            if (!trmEnemy) break;
            var trmStep = E.helpers.nextStepToward(state, picker.location, trmEnemy.location);
            if (!trmStep) break;
            if (!E.helpers.moveInvestigator(state, picker, trmStep.step, { via: 'effect' })) break;
          }
          E.helpers.log(state, '追踪：朝敌人移动 2 次');
        } else {
          var trcLoc = String(p.choice || '').replace('trc:', '');
          takeCluesFrom(state, picker, 1, state.locations[trcLoc] || {});
          E.helpers.log(state, '追踪：在 ' + ((state.locations[trcLoc] || {}).name || trcLoc) + ' 发现 1 个线索');
        }
        return;
      }
      if ((p.data.cardId === '60217' || p.data.cardId === '60266') && p.data.step === 'attackWithDiscardCost') {
        var awdCardDef = (E.CARDS[p.data.cardId] || P.cards[p.data.cardId] || { id: p.data.cardId, name: '攻击' });
        var awdData = { stat: p.data.stat, bonusPer: p.data.bonusPer, damagePer: p.data.damagePer, max: p.data.max, count: Number(p.data.count) || 0 };
        if (p.choice !== 'dad:done') {
          var awdIdx = Number(String(p.choice || '').replace('dad:', ''));
          var awdCard = (picker.hand || [])[awdIdx];
          if (!awdCard) return;
          picker.hand.splice(awdIdx, 1);
          picker.discard.push(awdCard);
          awdData.count += 1;
          E.helpers.log(state, (awdCardDef.name || '') + '：弃掉 ' + ((E.CARDS[awdCard] || P.cards[awdCard] || {}).name || awdCard) + ' 作为额外费用');
        }
        if (awdData.count >= Number(awdData.max) || p.choice === 'dad:done') {
          openDiscardAttackTarget(state, picker, awdCardDef, awdData);
        } else {
          var awdMore = [];
          (picker.hand || []).forEach(function (cid, ix) { awdMore.push({ key: 'dad:' + ix, label: ((E.CARDS[cid] || P.cards[cid] || {}).name || cid) }); });
          awdMore.push({ key: 'dad:done', label: '不再弃牌，选择攻击目标' });
          openPending(state, picker, awdCardDef.id, awdCardDef.name, '还可以再弃 ' + (Number(awdData.max) - awdData.count) + ' 张手牌。', awdMore,
            { step: 'attackWithDiscardCost', stat: awdData.stat, bonusPer: awdData.bonusPer, damagePer: awdData.damagePer, max: awdData.max, count: awdData.count });
        }
        return;
      }
      if ((p.data.cardId === '60217' || p.data.cardId === '60266') && p.data.step === 'attackWithDiscardTarget') {
        var awtCardDef = (E.CARDS[p.data.cardId] || P.cards[p.data.cardId] || { id: p.data.cardId, name: '攻击' });
        var awtId = String(p.choice || '').replace('dat:', '');
        var awtEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(awtId) && e.health > 0; })[0];
        if (!awtEnemy) return;
        var awtCount = Number(p.data.count) || 0;
        var awtBonus = awtCount * (Number(p.data.bonusPer) || 0);
        var awtDmg = 1 + awtCount * (Number(p.data.damagePer) || 0);
        E.helpers.runTestThen(state, p.data.stat, Number(awtEnemy.fight) || 0, Math.random, { inv: picker, bonus: awtBonus }, function (awtOk) {
          if (awtOk) {
            E.helpers.damageEnemy(state, awtEnemy, awtDmg);
            E.helpers.log(state, awtCardDef.name + '：攻击命中，造成 ' + awtDmg + ' 点伤害');
          }
        });
        return;
      }
      if (p.data.cardId === '11086' || p.data.cardId === '11087' || p.data.cardId === '05037') {
        if (p.data.step === 'discardForSkillPick') {
          var dfsChoice = String(p.choice || '');
          var dfsFromPlay = dfsChoice.indexOf('ds:p:') === 0;
          var dfsCost = 0, dfsCardId = null;
          if (dfsFromPlay) {
            var dfsIdx = Number(dfsChoice.replace('ds:p:', ''));
            var dfsInst = (picker.assetInstances || [])[dfsIdx];
            if (!dfsInst) return;
            dfsCardId = dfsInst.id;
            dfsCost = Number((E.CARDS[dfsCardId] || P.cards[dfsCardId] || {}).cost) || 0;
            picker.assetInstances.splice(dfsIdx, 1);
            picker.assets = (picker.assets || []).filter(function (x) { return String(x) !== String(dfsCardId); });
            picker.discard.push(dfsCardId);
          } else {
            dfsCardId = dfsChoice.replace('ds:h:', '');
            var dfsHandPos = (picker.hand || []).indexOf(dfsCardId);
            if (dfsHandPos < 0) return;
            dfsCost = Number((E.CARDS[dfsCardId] || P.cards[dfsCardId] || {}).cost) || 0;
            picker.hand.splice(dfsHandPos, 1);
            picker.discard.push(dfsCardId);
          }
          E.helpers.log(state, (p.data.cardId === '11086' ? '接着！' : '非常手段') + '：弃掉 ' + ((E.CARDS[dfsCardId] || P.cards[dfsCardId] || {}).name || dfsCardId) + '，技能 +' + dfsCost);
          if (p.data.cardId === '05037') {
            var dfsAtkE = (state.enemies || []).filter(function (e) {
              return e.location === picker.location && e.health > 0;
            }).sort(function (x, y) { return Number(x.health) - Number(y.health); })[0];
            if (!dfsAtkE) {
              E.helpers.log(state, '绝望之举：所在地点没有敌人');
              return;
            }
            E.helpers.runTestThen(state, 'combat', Math.max(0, (Number(dfsAtkE.fight) || 0) - dfsCost), Math.random,
              { inv: picker, commit: false }, function (dfsAtkOk) {
                if (!dfsAtkOk) { E.helpers.log(state, '绝望之举：攻击落空'); return; }
                var dfsAtkDmg = 1 + 1;
                E.helpers.damageEnemy(state, dfsAtkE, dfsAtkDmg);
                E.helpers.log(state, '绝望之举：攻击成功，造成 ' + dfsAtkDmg + ' 点伤害');
              });
            return;
          }
          if (p.data.stat === 'agi') {
            var dfsEnemies = (state.enemies || []).filter(function (e) {
              return e.location === picker.location && e.health > 0 && !e.exhausted && (e.engaged === true || (e.engagedWith || []).indexOf(picker.id) >= 0);
            });
            if (!dfsEnemies.length) {
              E.helpers.log(state, '接着！：所在地点没有可躲避的已交战敌人');
              return;
            }
            openPending(state, picker, p.data.cardId, '接着！', '选择要躲避的敌人。',
              dfsEnemies.map(function (e) { return { key: 'dse:' + e.id, label: (e.name || e.id) + '（躲避 ' + (e.evade || '?') + '）' }; }),
              { step: 'discardForSkillEvade', cost: dfsCost, fromPlay: dfsFromPlay, cardId: p.data.cardId });
          } else {
            var dfsLoc = state.locations[picker.location] || {};
            E.helpers.runTestThen(state, 'int', Number(dfsLoc.shroud) || 0, Math.random, { inv: picker, bonus: dfsCost, investigate: true }, function (dfsOk) {
              if (dfsOk) {
                takeCluesFrom(state, picker, 1, dfsLoc);
                if (dfsFromPlay) takeCluesFrom(state, picker, 1, dfsLoc);
                E.helpers.log(state, '非常手段：调查成功' + (dfsFromPlay ? '，额外发现 1 个线索' : ''));
              }
            });
          }
          return;
        }
        if (p.data.step === 'discardForSkillEvade') {
          var dseId = String(p.choice || '').replace('dse:', '');
          var dseEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(dseId) && e.health > 0; })[0];
          if (!dseEnemy) return;
          var dseOk = E.helpers.runTestThen(state, 'agi', Number(dseEnemy.evade) || 0, Math.random,
            { inv: picker, bonus: Number(p.data.cost) || 0, evade: true, evadeEnemyId: dseEnemy.id }, function (dseOk) {
              if (dseOk) {
                dseEnemy.exhausted = true;
                dseEnemy.engaged = false;
                dseEnemy.engagedWith = [];
                if (p.data.fromPlay && !(dseEnemy.elite || dseEnemy.boss)) dseEnemy.skipReadyNext = true;
                E.helpers.log(state, '接着！：躲避成功' + (p.data.fromPlay ? '，该敌人下个补给阶段不重整' : ''));
              }
            });
          return;
        }
      }
      if (p.data.cardId === '51009' && p.data.step === 'attackFailedReaction51009') {
        if (p.choice !== 'r51009:play') {
          resumeFailedAttackReaction(state, p.data.reaction);
          return;
        }
        var wcPos = (picker.hand || []).indexOf('51009');
        if (wcPos < 0 || (Number(picker.resources) || 0) < 2) {
          E.helpers.log(state, '哎呀！：无法支付费用或手牌已离手');
          resumeFailedAttackReaction(state, p.data.reaction);
          return;
        }
        picker.hand.splice(wcPos, 1);
        picker.discard.push('51009');
        picker.resources = Number(picker.resources) - 2;
        var wcEnemies = (state.enemies || []).filter(function (e) { return e.location === picker.location && e.health > 0; });
        if (!wcEnemies.length) {
          E.helpers.log(state, '哎呀！：所在地点没有敌人');
          resumeFailedAttackReaction(state, p.data.reaction);
          return;
        }
        openPending(state, picker, '51009', '哎呀！', '选择所在地点一个敌人，造成本次攻击的伤害。',
          wcEnemies.map(function (e) { return { key: 'wct:' + e.id, label: (e.name || e.id) + '（生命 ' + e.health + '）' }; }),
          { step: 'attackFailedReaction51009Target', reaction: p.data.reaction });
        return;
      }
      if (p.data.cardId === '51009' && p.data.step === 'attackFailedReaction51009Target') {
        var wcId = String(p.choice || '').replace('wct:', '');
        var wcEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(wcId) && e.health > 0; })[0];
        var wcDmg = Number((p.data.reaction || {}).attackDamage) || 0;
        if (wcEnemy) {
          E.helpers.damageEnemy(state, wcEnemy, wcDmg);
          E.helpers.log(state, '哎呀！：对 ' + (wcEnemy.name || wcId) + ' 造成 ' + wcDmg + ' 点伤害');
        }
        resumeFailedAttackReaction(state, p.data.reaction);
        return;
      }
      if (p.data.cardId === '60567' && p.data.step === 'trailPrey') {
        var tpvIdx = Number(String(p.choice || '').replace('tp:', ''));
        var tpv = (p.data.candidates || [])[tpvIdx];
        if (!tpv) return;
        var tpvDeck = (state.encounter && state.encounter.deck) || [];
        tpvDeck.splice(tpv.absIndex, 1);
        for (var tps = tpvDeck.length - 1; tps > 0; tps--) {
          var tpj = Math.floor(Math.random() * (tps + 1));
          var tpt = tpvDeck[tps]; tpvDeck[tps] = tpvDeck[tpj]; tpvDeck[tpj] = tpt;
        }
        var tpvKey = tpv.card.key || tpv.card.enemyKey;
        var tpvEnemy = tpvKey ? E.helpers.spawnEnemy(state, tpvKey, picker.location) : null;
        if (tpvEnemy) {
          tpvEnemy.engaged = true;
          tpvEnemy.engagedWith = [picker.id];
          E.helpers.log(state, '尾随猎物：' + (tpvEnemy.name || tpvKey) + ' 出现在你的地点并交战');
        }
        E.helpers.drawCards(state, picker, 1);
        takeCluesFrom(state, picker, 1, state.locations[picker.location] || {});
        if (tpvEnemy && tpvEnemy.location !== picker.location) {
          var tpvStep = E.helpers.nextStepToward ? E.helpers.nextStepToward(state, picker.location, tpvEnemy.location) : null;
          if (tpvStep && tpvStep.step) {
            E.helpers.moveInvestigator(state, picker, tpvStep.step, { free: true });
            E.helpers.log(state, '尾随猎物：朝敌人地点移动一次');
          }
        }
        return;
      }
      if (p.data.cardId === '10113' && p.data.step === 'resolveAssetActionDiscard') {
        var radId = String(p.choice || '').replace('raad:', '');
        var radPos = (picker.discard || []).indexOf(radId);
        if (radPos < 0) return;
        picker.discard.splice(radPos, 1);
        var radTemp = { id: radId, exhausted: false, uses: 0, usesMax: 0 };
        var radUse = E.helpers.resolveAssetUse(state, picker, radTemp, Math.random, { free: true, ignoreExhausted: true });
        picker.deck.push(radId);
        for (var rd = picker.deck.length - 1; rd > 0; rd--) {
          var rj = Math.floor(Math.random() * (rd + 1));
          var rt = picker.deck[rd]; picker.deck[rd] = picker.deck[rj]; picker.deck[rj] = rt;
        }
        E.helpers.log(state, '破釜沉舟：结算 ' + ((E.CARDS[radId] || P.cards[radId] || {}).name || radId) + ' 的行动后洗回牌库' + (radUse.ok ? '' : '（' + radUse.msg + '）'));
        return;
      }
      if ((p.data.cardId === '09012' || p.data.cardId === '05231') && p.data.step === 'resolveAssetAction') {
        var praIdx = Number(String(p.choice || '').replace('raa:', ''));
        var praAsset = (picker.assetInstances || [])[praIdx];
        if (!praAsset) return;
        if (p.data.doomCost) praAsset.doom = (Number(praAsset.doom) || 0) + 1;
        var praRes = E.helpers.resolveAssetUse(state, picker, praAsset, Math.random, { free: true });
        E.helpers.log(state, '知识就是力量/受难真言：结算 ' + ((E.CARDS[praAsset.id] || P.cards[praAsset.id] || {}).name || praAsset.id) + ' 的行动' + (praRes.ok ? '' : '（' + praRes.msg + '）'));
        if (p.data.partner) shufflePartnerFromDiscard(state, picker, p.data.partner, '受难真言');
        return;
      }
      if (p.data.cardId === '10030' && p.data.step === 'resolveAssetAction') {
        var raaIdx = Number(String(p.choice || '').replace('raa:', ''));
        var raaAsset = (picker.assetInstances || [])[raaIdx];
        if (!raaAsset) return;
        var raaUse = E.helpers.resolveAssetUse(state, picker, raaAsset, Math.random, { free: true });
        E.helpers.log(state, '手眼协调：结算 ' + ((P.cards[raaAsset.id] || {}).name || raaAsset.id) + ' 的行动' + (raaUse.ok ? '' : '（' + raaUse.msg + '）'));
        return;
      }
      if (p.data.cardId === '10010' && p.data.step === 'charmAction') {
        var chAtt = (state.attachments || []).filter(function (a) { return String(a.cardId) === '10010' && String(a.targetId) === String(p.data.enemyId); })[0];
        var chEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(p.data.enemyId); })[0];
        if (!chAtt || !chEnemy) return;
        if (p.choice === 'charm:move') {
          var chLoc = state.locations[chEnemy.location] || {};
          var chLinks = (chLoc.links || []).filter(function (l) { return state.locations[l] && state.locations[l].revealed; });
          openPending(state, picker, '10010', '哄骗', '选择移动地点。',
            chLinks.map(function (l) { return { key: 'charmMove:' + l, label: state.locations[l].name }; }),
            { step: 'charmMove', enemyId: chEnemy.id });
        } else if (p.choice === 'charm:investigate') {
          var chShroud = Number((state.locations[chEnemy.location] || {}).shroud) || 0;
          E.helpers.runTestThen(state, 'int', chShroud, Math.random, { inv: picker, investigate: true }, function (chOk) {
            if (chOk) {
              var chL = state.locations[chEnemy.location];
              if (chL && Number(chL.clues) > 0) { chL.clues -= 1; E.helpers.gainClues(state, picker, 1, chL); }
              E.helpers.log(state, '哄骗：在敌人地点调查成功');
            } else {
              state.attachments = (state.attachments || []).filter(function (a) { return a !== chAtt; });
              E.helpers.log(state, '哄骗：检定失败，弃掉哄骗');
            }
          });
        } else if (p.choice === 'charm:evade') {
          E.helpers.runTestThen(state, 'agi', Number(chEnemy.evade) || 0, Math.random, { inv: picker, evade: true }, function (chEvade) {
            if (chEvade) {
              chEnemy.exhausted = true;
              chEnemy.engaged = false;
              chEnemy.engagedWith = [];
              E.helpers.log(state, '哄骗：在敌人地点躲避成功');
            } else {
              state.attachments = (state.attachments || []).filter(function (a) { return a !== chAtt; });
              E.helpers.log(state, '哄骗：检定失败，弃掉哄骗');
            }
          });
        }
        return;
      }
      if (p.data.cardId === '10010' && p.data.step === 'charmMove') {
        var cmEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(p.data.enemyId); })[0];
        if (cmEnemy) {
          cmEnemy.location = String(p.choice || '').replace('charmMove:', '');
          cmEnemy.engaged = false;
          cmEnemy.engagedWith = [];
          E.helpers.log(state, '哄骗：所附敌人移动到 ' + ((state.locations[cmEnemy.location] || {}).name || cmEnemy.location));
        }
        return;
      }
      if (p.data.cardId === '10115' && p.data.step === 'shiftTarget') {
        var stParts = String(p.choice || '').replace('xa:', '').split(':');
        var stOwner = (state.players || []).filter(function (pl) { return String(pl.id) === stParts[0]; })[0];
        var stIdx = Number(stParts[1]);
        var stAsset = stOwner && stOwner.soakAssets && stOwner.soakAssets[stIdx];
        if (stAsset) {
          var stOpts = [];
          if (Number(picker.damage) > 0 && Number(stAsset.health) > 0) stOpts.push({ key: 'damage', label: '转移 1 点伤害' });
          if (Number(picker.horror) > 0 && Number(stAsset.sanity) > 0) stOpts.push({ key: 'horror', label: '转移 1 点恐惧' });
          if (stOpts.length) {
            openPending(state, picker, '10115', '阴差阳错', '选择转移类型。', stOpts,
              { step: 'shiftType', owner: stOwner.id, idx: stIdx, remaining: Number(p.data.remaining) || 1 });
          }
        }
        return;
      }
      if (p.data.cardId === '10115' && p.data.step === 'shiftType') {
        var stO = (state.players || []).filter(function (pl) { return String(pl.id) === String(p.data.owner); })[0];
        var stI = Number(p.data.idx);
        var stA = stO && stO.soakAssets && stO.soakAssets[stI];
        var stLeft = Number(p.data.remaining) || 0;
        if (stA && stLeft > 0) {
          if (p.choice === 'damage' && Number(picker.damage) > 0) {
            picker.damage = Math.max(0, Number(picker.damage) - 1);
            stA.health = Math.max(0, Number(stA.health) - 1);
          } else if (p.choice === 'horror' && Number(picker.horror) > 0) {
            picker.horror = Math.max(0, Number(picker.horror) - 1);
            stA.sanity = Math.max(0, Number(stA.sanity) - 1);
          }
          stLeft -= 1;
          if (Number(stA.health) <= 0 && Number(stA.sanity) <= 0) {
            stO.soakAssets = (stO.soakAssets || []).filter(function (x) { return x !== stA; });
            if (stO.assets && stO.assets.indexOf(stA.id) >= 0) stO.assets = stO.assets.filter(function (id) { return String(id) !== String(stA.id); });
            var stInst = (stO.assetInstances || []).filter(function (x) { return String(x.id) === String(stA.id); })[0];
            if (stInst) stO.assetInstances = stO.assetInstances.filter(function (x) { return x !== stInst; });
            E.helpers.drawCards(state, picker, 1);
            E.helpers.log(state, '阴差阳错：' + stA.name + ' 被击败，抽 1 张卡牌');
          }
          if (stLeft > 0 && (Number(picker.damage) > 0 || Number(picker.horror) > 0)) {
            var stPool = [];
            (state.players || []).forEach(function (pl) {
              if (!pl || pl.defeated || pl.resigned || pl.location !== picker.location) return;
              (pl.soakAssets || []).forEach(function (a, i) {
                if (Number(a.health) > 0 || Number(a.sanity) > 0) stPool.push({ key: 'xa:' + pl.id + ':' + i, label: a.name });
              });
            });
            if (stPool.length) openPending(state, picker, '10115', '阴差阳错', '剩余 ' + stLeft + ' 点。', stPool, { step: 'shiftTarget', remaining: stLeft });
          }
        }
        return;
      }
      if (p.data.cardId === '05110' && p.data.step === 'lastClueResources') {
        var lcId = String(p.choice || '').replace('lcr:', '');
        var lcWho = (state.players || []).filter(function (pl) { return String(pl.id) === lcId; })[0];
        var lcLeft = Number(p.data.remaining) || 0;
        if (lcWho && lcLeft > 0) {
          lcWho.resources = (Number(lcWho.resources) || 0) + 1;
          lcLeft -= 1;
        }
        var lcNext = (state.players || []).filter(function (pl) {
          return pl && !pl.defeated && !pl.resigned && pl.location === (picker.location || state.currentLocation);
        });
        if (lcLeft > 0 && lcNext.length) {
          openPending(state, picker, '05110', '水落石出', '剩余 ' + lcLeft + ' 点资源。',
            lcNext.map(function (pl) { return { key: 'lcr:' + pl.id, label: pl.name }; }),
            { step: 'lastClueResources', remaining: lcLeft });
        }
        return;
      }
      if (p.data.cardId === '60278' && p.data.step === 'teamTopPick') {
        var tpQ = (p.data.queue || []).slice();
        var tpCur = tpQ.shift();
        var tpIdx = Number(String(p.choice || '').replace('tp:', ''));
        if (tpCur && tpCur.cards[tpIdx] !== undefined) {
          var tpWho = playerById(state, tpCur.invId);
          var tpPicked = tpCur.cards[tpIdx];
          if (tpWho) {
            tpWho.hand.push(tpPicked);
            var tpRest = tpCur.cards.filter(function (x, i) { return i !== tpIdx; });
            tpWho.deck = tpWho.deck.concat(tpRest);
            for (var tsh = tpWho.deck.length - 1; tsh > 0; tsh--) {
              var tsj = Math.floor(Math.random() * (tsh + 1));
              var tst = tpWho.deck[tsh]; tpWho.deck[tsh] = tpWho.deck[tsj]; tpWho.deck[tsj] = tst;
            }
            if (tpCur.heal) tpWho.horror = Math.max(0, (Number(tpWho.horror) || 0) - tpCur.heal);
            E.helpers.log(state, '精神分析：' + (tpWho.name || tpWho.id) + ' 取得 ' + ((E.CARDS[tpPicked] || P.cards[tpPicked] || {}).name || tpPicked) + (tpCur.heal ? '，治愈 ' + tpCur.heal + ' 点恐惧' : ''));
          }
        }
        nextTopPick(state, picker, (E.CARDS[p.data.cardId] || P.cards[p.data.cardId] || { id: p.data.cardId, name: '精神分析' }), tpQ);
        return;
      }
      if (p.data.cardId === '60465' && p.data.step === 'mirrorForm') {
        var mfId = String(p.choice || '').replace('mf:', '');
        var mfRes = E.playAssetFrom ? E.playAssetFrom(state, picker, mfId, { source: 'hand', free: true, spendAction: false }) : { ok: false };
        if (mfRes && mfRes.ok) {
          addEffect(state, { kind: 'mirrorAssetRound', scope: 'round', invId: picker.id, cardId: mfId, name: ((E.CARDS[mfId] || P.cards[mfId] || {}).name || mfId), source: '镜像形态' });
          E.helpers.log(state, '镜像形态：' + ((E.CARDS[mfId] || P.cards[mfId] || {}).name || mfId) + ' 免费入场');
        } else {
          E.helpers.log(state, '镜像形态：入场失败 ' + ((mfRes && mfRes.msg) || ''));
        }
        return;
      }
      if (p.data.cardId === '08108' && p.data.step === 'swapNear2') {
        var snId = String(p.choice || '').replace('sn:', '');
        var snE = (state.enemies || []).filter(function (e) { return String(e.id) === snId; })[0];
        if (snE) {
          var snOld = picker.location;
          picker.location = snE.location;
          snE.location = snOld;
          snE.engaged = false;
          snE.engagedWith = [];
          E.helpers.log(state, '虚影易位：与 ' + snE.name + ' 交换位置');
        }
        return;
      }
      if (p.data.cardId === '02022' && p.data.step === 'shortcutWho') {
        var scWho = String(p.choice || '').replace('sc:', '');
        var scLocs2 = (p.data.locs || []).slice();
        openPending(state, picker, '02022', '捷径', '选择连接地点。',
          scLocs2.map(function (l) { return { key: 'sl:' + l, label: (state.locations[l] || {}).name || l }; }),
          { step: 'shortcutLoc', whoId: scWho });
        return;
      }
      if (p.data.cardId === '02022' && p.data.step === 'shortcutLoc') {
        var scTarget = (state.players || []).filter(function (pl) { return String(pl.id) === String(p.data.whoId); })[0];
        var scTo = String(p.choice || '').replace('sl:', '');
        if (scTarget && state.locations[scTo]) {
          H.moveInvestigator(state, scTarget, scTo, {});
          E.helpers.log(state, '捷径：' + scTarget.name + ' 移动到 ' + (state.locations[scTo].name || scTo));
        }
        return;
      }
      if (p.data.cardId === '08110' && p.data.step === 'swapAnyEnemy') {
        var swId = String(p.choice || '').replace('sw:', '');
        var swE = (state.enemies || []).filter(function (e) { return String(e.id) === swId; })[0];
        if (swE) {
          var swOld = picker.location;
          picker.location = swE.location;
          swE.location = swOld;
          swE.engaged = false;
          swE.engagedWith = [];
          E.helpers.log(state, '虚影易位：与 ' + swE.name + ' 交换位置');
        }
        return;
      }
      if (p.data.cardId === '60466' && p.data.step === 'lureEnemyResources') {
        var lureId = String(p.choice || '').replace('lr:', '');
        var lureE = (state.enemies || []).filter(function (e) { return String(e.id) === lureId; })[0];
        if (lureE) {
          lureE.location = picker.location;
          lureE.engaged = true;
          lureE.engagedWith = [picker.id];
          var lureGain = (Number(lureE.damage) || 0) + (Number(lureE.horror) || 0);
          picker.resources = (Number(picker.resources) || 0) + lureGain;
          E.helpers.log(state, '精神魅惑：将 ' + lureE.name + ' 拉到本地点交战，获得 ' + lureGain + ' 资源');
        }
        return;
      }
      if (p.data.cardId === '12052' && p.data.step === 'trickItem') {
        var tiId = String(p.choice || '').replace('ti:', '');
        var tiRes = E.playAssetFrom ? E.playAssetFrom(state, picker, tiId, { source: 'hand', discount: 2, spendAction: false }) : { ok: false, msg: '缺少入场接口' };
        if (tiRes && tiRes.ok) {
          var tiName = (E.CARDS[tiId] || P.cards[tiId] || {}).name || tiId;
          addEffect(state, { kind: 'returnAssetTurnEnd', scope: 'turn', invId: picker.id, cardId: tiId, name: tiName, source: '变戏法' });
          E.helpers.log(state, '变戏法：' + tiName + ' 减 2 费入场，回合结束时返回手牌');
        } else {
          E.helpers.log(state, '变戏法：' + ((tiRes && tiRes.msg) || '打出失败'));
        }
        return;
      }
      if (p.data.cardId === '50008' && p.data.step === 'weakenEnemyChoice') {
        var weId = String(p.choice || '').replace('we:', '');
        var weEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === weId; })[0];
        if (weEnemy) applyWeaken(state, picker, weEnemy, { damage: p.data.damage, horror: p.data.horror, blank: p.data.blank }, '记忆抹消');
        return;
      }
      if (p.data.cardId === '12043' && p.data.step === 'wildKnowledgeTake') {
        var wkList = (p.data.cards || []).slice();
        var wkIdx = Number(String(p.choice || '').replace('wkTake:', ''));
        var wkLeft = Number(p.data.remaining) || 0;
        if (wkList[wkIdx] && wkLeft > 0) {
          picker.hand.push(wkList.splice(wkIdx, 1)[0]);
          wkLeft -= 1;
        }
        if (wkLeft > 0 && wkList.length) {
          openPending(state, picker, '12043', '狂野知识', '再抽取 ' + wkLeft + ' 张。',
            wkList.map(function (cid, i) { return { key: 'wkTake:' + i, label: '抽取 ' + ((E.CARDS[cid] || {}).name || cid) }; }),
            { step: 'wildKnowledgeTake', cards: wkList, remaining: wkLeft });
        } else if (wkList.length) {
          openPending(state, picker, '12043', '狂野知识', '将其余 ' + wkList.length + ' 张放到牌库顶或牌库底。',
            [{ key: 'wkTop:0', label: '放回牌库顶：' + ((E.CARDS[wkList[0]] || {}).name || wkList[0]) },
             { key: 'wkBottom:0', label: '放到牌库底：' + ((E.CARDS[wkList[0]] || {}).name || wkList[0]) }],
            { step: 'wildKnowledgePlace', cards: wkList });
        }
        return;
      }
      if (p.data.cardId === '12043' && p.data.step === 'wildKnowledgePlace') {
        var wpList = (p.data.cards || []).slice();
        var wpKey = String(p.choice || '');
        var wpCard = wpList.shift();
        if (wpCard) {
          if (wpKey.indexOf('wkTop:') === 0) picker.deck.push(wpCard);
          else picker.deck.unshift(wpCard);
        }
        if (wpList.length) {
          openPending(state, picker, '12043', '狂野知识', '将其余 ' + wpList.length + ' 张放到牌库顶或牌库底。',
            [{ key: 'wkTop:0', label: '放回牌库顶：' + ((E.CARDS[wpList[0]] || {}).name || wpList[0]) },
             { key: 'wkBottom:0', label: '放到牌库底：' + ((E.CARDS[wpList[0]] || {}).name || wpList[0]) }],
            { step: 'wildKnowledgePlace', cards: wpList });
        }
        return;
      }
      if (p.data.cardId === '60129' && p.data.step === 'blastAtLocation') {
        var blKey = String(p.choice || '').replace('bl:', '');
        if (!state.locations[blKey]) return;
        E.helpers.enemiesAt(state, blKey).slice().forEach(function (e) {
          E.helpers.damageEnemy(state, e, 3, '炸药爆破');
        });
        (state.players || []).forEach(function (pl) {
          if (!pl || pl.defeated || pl.resigned || pl.location !== blKey) return;
          E.helpers.takeDamage(state, pl, 3, { event: '60129' });
        });
        E.helpers.log(state, '炸药爆破：' + state.locations[blKey].name + ' 的敌人和调查员各受 3 点伤害');
        return;
      }
      if (p.data.cardId === '52003' && p.data.step === 'clueHorrorHeal') {
        var chKey = String(p.choice || '');
        var chLeft = Number(p.data.remaining) || 0;
        if (chKey.indexOf('hh:') === 0) {
          var chWho = (state.players || []).filter(function (pl) { return String(pl.id) === chKey.slice(3); })[0];
          if (chWho) {
            chWho.horror = Math.max(0, Number(chWho.horror) - 2);
            E.helpers.log(state, '逻辑推理：治愈 ' + chWho.name + ' 的 2 点恐惧');
          }
        } else if (chKey.indexOf('th:') === 0) {
          var chParts = chKey.split(':');
          var chOwner = (state.players || []).filter(function (pl) { return String(pl.id) === chParts[1]; })[0];
          var chIdx = Number(chParts[2]);
          if (chOwner && chOwner.assetInstances && chOwner.assetInstances[chIdx]) {
            var chCard = chOwner.assetInstances[chIdx];
            chOwner.assetInstances.splice(chIdx, 1);
            if (chOwner.soakAssets) chOwner.soakAssets = chOwner.soakAssets.filter(function (a) { return a.name !== chCard.name; });
            E.helpers.log(state, '逻辑推理：丢弃恐怖卡牌 ' + (chCard.name || chCard.id));
          }
        }
        chLeft -= 1;
        var chNext = [];
        (state.players || []).forEach(function (pl) {
          if (!pl || pl.defeated || pl.resigned || pl.location !== picker.location) return;
          if (Number(pl.horror) > 0) chNext.push({ key: 'hh:' + pl.id, label: '治愈 ' + pl.name + ' 的 2 点恐惧' });
        });
        (state.players || []).forEach(function (pl) {
          if (!pl || pl.defeated || pl.resigned || pl.location !== picker.location) return;
          (pl.assetInstances || []).forEach(function (a, i) {
            var def = E.CARDS[a.id] || a;
            var tr = Array.isArray(a.traits) ? a.traits : (Array.isArray(def.traits) ? def.traits : String(def.traits || a.traits || '').split(/[,.、 ]/));
            if (String(tr.join ? tr.join(',') : tr).indexOf('恐怖') >= 0) chNext.push({ key: 'th:' + pl.id + ':' + i, label: '丢弃 ' + (a.name || a.id) + '（恐怖）' });
          });
        });
        if (chLeft > 0 && chNext.length) {
          openPending(state, picker, '52003', '逻辑推理', '剩余 ' + chLeft + ' 次。', chNext,
            { step: 'clueHorrorHeal', remaining: chLeft });
        }
        return;
      }
      if (p.data.cardId === '07301' && p.data.step === 'removeDoomChoice') {
        var dmKey = String(p.choice || '');
        if (dmKey === 'dm:agenda') state.agenda.doom = Math.max(0, Number(state.agenda.doom) - 1);
        else if (dmKey.indexOf('dm:loc:') === 0) {
          var dmLoc = dmKey.slice(7); if (state.locations[dmLoc]) state.locations[dmLoc].doom = Math.max(0, Number(state.locations[dmLoc].doom) - 1);
        } else if (dmKey.indexOf('dm:enemy:') === 0) {
          var dmEid = dmKey.slice(9); var dmEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === dmEid; })[0];
          if (dmEnemy) dmEnemy.doom = Math.max(0, Number(dmEnemy.doom) - 1);
        } else if (dmKey.indexOf('dm:asset:') === 0) {
          var dmAsset = picker.assetInstances[Number(dmKey.slice(9))];
          if (dmAsset) dmAsset.doom = Math.max(0, Number(dmAsset.doom) - 1);
        }
        E.helpers.log(state, '圣洁：移除 1 个毁灭标记');
        return;
      }
      if (p.data.cardId === '05229' && p.data.step === 'warnShotAmmo') {
        var wsIdx = Number(String(p.choice || '').replace('wsa:', ''));
        var wsAsset = (picker.assetInstances || [])[wsIdx];
        if (wsAsset) {
          if (wsAsset.ammo != null) wsAsset.ammo = Math.max(0, Number(wsAsset.ammo) - 1);
          else wsAsset.uses = Math.max(0, Number(wsAsset.uses) - 1);
          var wsLinks = (p.data.links || []).slice();
          openPending(state, picker, '05229', '鸣枪示警', '选择一个连接地点，将同地点所有非精英敌人移过去。',
            wsLinks.map(function (l) { return { key: 'wsl:' + l, label: (state.locations[l] && state.locations[l].name) || l }; }),
            { step: 'warnShotLocation' });
        }
        return;
      }
      if (p.data.cardId === '05229' && p.data.step === 'warnShotLocation') {
        var wsLoc = String(p.choice || '').replace('wsl:', '');
        var wsFrom = picker.location || state.currentLocation;
        var wsMoved = 0;
        (state.enemies || []).forEach(function (e) {
          if (e.location === wsFrom && e.health > 0 && !isEliteEnemy(e)) {
            e.location = wsLoc;
            e.engaged = false;
            wsMoved += 1;
          }
        });
        E.helpers.log(state, '鸣枪示警：' + wsMoved + ' 个非精英敌人被引到 ' + ((state.locations[wsLoc] && state.locations[wsLoc].name) || wsLoc));
        return;
      }
      if (p.data.cardId === '10099' && p.data.step === 'refillAssetUses') {
        var ruIdx = Number(String(p.choice || '').replace('rf:', ''));
        var ruAsset = (picker.assetInstances || [])[ruIdx];
        if (ruAsset) {
          var ruD = E.CARDS[ruAsset.id] || {};
          var ruM = Number(ruAsset.usesMax || ruD.usesMax || ruAsset.uses || ruD.uses) || 0;
          ruAsset.uses = ruM;
          picker.actions = (Number(picker.actions) || 0) + 1;
          E.helpers.log(state, '呼唤彼端：补满 ' + ruAsset.name + ' 的充能/秘密');
        }
        return;
      }
      if (p.data.cardId === '07155' && p.data.step === 'curseGazeDamage') {
        var cgId = String(p.choice || '').replace('cg:', '');
        var cgEnemy = (state.enemies || []).filter(function (e) { return e.id === cgId && e.health > 0; })[0];
        if (cgEnemy && (Number(p.data.remaining) || 0) > 0) E.helpers.damageEnemy(state, cgEnemy, 1, '沃科施的凝视');
        var cgLeft = (Number(p.data.remaining) || 0) - 1;
        var cgNext = E.helpers.enemiesAt(state, picker.location || state.currentLocation);
        if (cgLeft > 0 && cgNext.length) {
          openPending(state, picker, '07155', '沃科施的凝视', '剩余 ' + cgLeft + ' 点伤害。',
            cgNext.map(function (e) { return { key: 'cg:' + e.id, label: e.name + '（生命 ' + e.health + '）' }; }),
            { step: 'curseGazeDamage', remaining: cgLeft });
        }
        return;
      }
      if (p.data.cardId === '03034' && p.data.step === 'starTravelLoc') {
        var stlLoc = String(p.choice || '').replace('loc:', '');
        if (!state.locations[stlLoc]) return;
        E.helpers.moveInvestigator(state, picker, stlLoc, { via: 'effect' });
        E.helpers.log(state, '星界旅行：移动到 ' + (state.locations[stlLoc].name || stlLoc));
        var stlToken = E.helpers.revealChaosTokens(state, 1, Math.random, {})[0];
        state.lastRevealedTokens = [stlToken];
        if (E.helpers.tokenSymbol(stlToken)) {
          var stlPool = (picker.assetInstances || []).map(function (a, ix) { return { a: a, ix: ix }; }).filter(function (x) {
            return /道具|盟友/.test(String(((P.cards[x.a.id] || {}).traits) || ''));
          });
          if (stlPool.length) {
            state.pendingChoice = {
              id: 'event-03034-discard', inv: picker.id, invName: picker.name,
              title: '星界旅行', text: '弃掉一张你控制的道具或盟友支援。',
              options: stlPool.map(function (x) { return { key: 'sa:' + x.ix, label: (x.a.name || (P.cards[x.a.id] || {}).name || x.a.id) }; }),
              data: { cardId: '03034', step: 'starTravelDiscard' }
            };
          } else {
            picker.damage = (Number(picker.damage) || 0) + 1;
            E.helpers.log(state, '星界旅行：没有可弃支援，受到 1 点伤害');
          }
        }
        return;
      }
      if (p.data.cardId === '03034' && p.data.step === 'starTravelDiscard') {
        var stlIdx = Number(String(p.choice || '').replace('sa:', ''));
        var stlAsset = (picker.assetInstances || [])[stlIdx];
        if (!stlAsset) return;
        picker.assetInstances.splice(stlIdx, 1);
        picker.assets = (picker.assets || []).filter(function (x) { return String(x) !== String(stlAsset.id); });
        state.discard = state.discard || [];
        state.discard.push(stlAsset.id);
        E.helpers.log(state, '星界旅行：弃掉 ' + (stlAsset.name || stlAsset.id));
        return;
      }
      if ((p.data.cardId === '60429' || p.data.cardId === '03197') && p.data.step === 'rechargeAssetChoice') {
        var raParts = String(p.choice || '').split(':');
        var raOwner = playerById(state, raParts[1]);
        var raAsset = raOwner && (raOwner.assetInstances || [])[Number(raParts[2])];
        if (!raAsset) return;
        var raToken = E.helpers.revealChaosTokens(state, 1, Math.random, {})[0];
        state.lastRevealedTokens = [raToken];
        var raSymbol = E.helpers.tokenSymbol(raToken);
        if (p.data.mode === 'discard') {
          if (raSymbol) {
            raOwner.assetInstances.splice(Number(raParts[2]), 1);
            raOwner.assets = (raOwner.assets || []).filter(function (x) { return String(x) !== String(raAsset.id); });
            state.discard = state.discard || [];
            state.discard.push(raAsset.id);
            E.helpers.log(state, '重新充能：' + (raAsset.name || raAsset.id) + ' 被弃掉');
          } else {
            raAsset.uses = (Number(raAsset.uses) || 0) + 3;
            E.helpers.log(state, '重新充能：' + (raAsset.name || raAsset.id) + ' 增加 3 充能');
          }
        } else {
          raAsset.uses = (Number(raAsset.uses) || 0) + (raSymbol ? 1 : 4);
          E.helpers.log(state, '重新充能：' + (raAsset.name || raAsset.id) + ' 增加 ' + (raSymbol ? 1 : 4) + ' 充能');
        }
        return;
      }
      if (p.data.cardId === '12011' && p.data.step === 'searchPlayAsset') {
        var spdaId = String(p.choice || '').replace('spda:', '');
        var spdaRes = E.playAssetFrom(state, picker, spdaId, { source: 'deck', discount: Number(p.data.discount) || 2, spendAction: false });
        if (spdaRes && spdaRes.ok) {
          E.helpers.log(state, '下一招是……：从牌库打出 ' + ((E.CARDS[spdaId] || P.cards[spdaId] || {}).name || spdaId));
        }
        for (var shIx = picker.deck.length - 1; shIx > 0; shIx--) {
          var shJx = Math.floor(Math.random() * (shIx + 1));
          var shTmp = picker.deck[shIx];
          picker.deck[shIx] = picker.deck[shJx];
          picker.deck[shJx] = shTmp;
        }
        return true;
      }
      if (p.data.cardId === '08048' && p.data.step === 'blackjack') {
        var bjVal = function (t) {
          var s = String(t);
          if (['skull', 'cultist', 'tablet', 'elder_thing'].indexOf(s) >= 0) return 5;
          if (s === 'auto_fail') return 10;
          if (s === 'elder_sign') return 1;
          var nm = /([0-9]+)/.exec(s);
          return nm ? Number(nm[1]) : 0;
        };
        var bjTokens = (p.data.tokens || []).slice();
        if (p.choice === 'bj:more') {
          var bjNext = H.revealChaosTokens(state, 1, Math.random, {})[0];
          bjTokens.push(bjNext);
          state.lastRevealedTokens = bjTokens;
          var bjTotal = bjTokens.reduce(function (acc, t) { return acc + bjVal(t); }, 0);
          E.helpers.log(state, '21点：揭示 ' + H.tokenText(bjNext) + '，当前 ' + bjTotal + ' 点');
          state.pendingChoice = null;
          openPending(state, picker, '08048', '21点', '依次揭示混乱标记，随时可以停下',
            [{ key: 'bj:more', label: '揭示 1 个标记' }, { key: 'bj:stop', label: '停下（当前 ' + bjTotal + ' 点）' }],
            { step: 'blackjack', tokens: bjTokens });
          return true;
        }
        var bjFinal = bjTokens.reduce(function (acc, t) { return acc + bjVal(t); }, 0);
        var bjGain = 0;
        if (bjFinal <= 18) bjGain = 4;
        else if (bjFinal === 19) bjGain = 5;
        else if (bjFinal === 20) bjGain = 6;
        else if (bjFinal === 21) bjGain = 9;
        picker.resources = (Number(picker.resources) || 0) + bjGain;
        E.helpers.log(state, '21点：总计 ' + bjFinal + ' 点，获得 ' + bjGain + ' 资源');
        return true;
      }
      if (p.data.cardId === '07162') {
        var fateKey = String(p.choice || '');
        if (p.data.step === 'fateEnemy' && fateKey.indexOf('fate:e:') === 0) {
          var fateEnemyId = fateKey.slice(7);
          var fateEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(fateEnemyId); })[0];
          if (fateEnemy) H.damageEnemy(state, fateEnemy, 2);
          return true;
        }
        if (p.data.step === 'fateHeal' && fateKey.indexOf('fate:p:') === 0) {
          var fatePlayer = playerById(state, fateKey.slice(7));
          if (fatePlayer) {
            fatePlayer.damage = Math.max(0, (Number(fatePlayer.damage) || 0) - 2);
            E.helpers.log(state, '操纵命运：治愈 ' + fatePlayer.name + ' 2 点伤害');
          }
          return true;
        }
        if (p.data.step === 'fateHeal' && fateKey.indexOf('fate:a:') === 0) {
          var fateParts = fateKey.split(':');
          var fateOwner = playerById(state, fateParts[2]);
          var fateAssetId = fateParts[3];
          var fateSoak = fateOwner && (fateOwner.soakAssets || []).filter(function (x) { return String(x.id) === String(fateAssetId); })[0];
          if (fateSoak) {
            fateSoak.health = Math.min(Number(fateSoak.healthMax) || 0, (Number(fateSoak.health) || 0) + 2);
            E.helpers.log(state, '操纵命运：治愈盟友支援 ' + fateAssetId + ' 2 点伤害');
          }
          return true;
        }
      }
      if (p.data.cardId === '08061' && p.data.step === 'healPerSpellSlot') {
        var hpsLeft = Math.max(0, Number(p.data.remaining) || 0);
        if (p.choice === 'damage') picker.damage = Math.max(0, (Number(picker.damage) || 0) - 1);
        else if (p.choice === 'horror') picker.horror = Math.max(0, (Number(picker.horror) || 0) - 1);
        hpsLeft -= 1;
        if (hpsLeft > 0) {
          state.pendingChoice = {
            id: 'event-08061-heal', inv: picker.id, invName: picker.name,
            title: '冥想放空', text: '还可治愈 ' + hpsLeft + ' 点伤害或恐惧。',
            options: [{ key: 'damage', label: '治愈 1 点伤害' }, { key: 'horror', label: '治愈 1 点恐惧' }],
            data: { cardId: '08061', step: 'healPerSpellSlot', remaining: hpsLeft }
          };
        }
        return;
      }
      if (p.data.cardId === '06205' && p.data.step === 'dreamSearch') {
        var dsIdx = Number(String(p.choice || '').replace('src:', ''));
        var dsPool2 = [];
        (picker.assetInstances || []).forEach(function (a) { dsPool2.push({ id: a.id }); });
        (picker.hand || []).forEach(function (id) { dsPool2.push({ id: id }); });
        var dsPick = dsPool2[dsIdx];
        if (!dsPick) return;
        var dsDeckIdx = (picker.deck || []).indexOf(dsPick.id);
        if (dsDeckIdx >= 0) {
          picker.deck.splice(dsDeckIdx, 1);
          picker.hand.push(dsPick.id);
          E.helpers.log(state, '清醒梦：从牌库找到另一张 ' + ((P.cards[dsPick.id] || {}).name || dsPick.id));
        } else {
          E.helpers.log(state, '清醒梦：牌库中没有同名卡牌');
        }
        return;
      }
      if (p.data.cardId === '06202' && p.data.step === 'searchDeckTrait') {
        var sdIdx = Number(String(p.choice || '').replace('sd:', ''));
        var sdPool = (picker.deck || []).filter(function (id) { return String(((P.cards[id] || {}).traits) || '').indexOf(p.data.trait || '') >= 0; });
        if (!Number.isFinite(sdIdx) || sdIdx < 0 || sdIdx >= sdPool.length) return;
        var sdCard = sdPool[sdIdx];
        picker.deck.splice(picker.deck.indexOf(sdCard), 1);
        picker.hand.push(sdCard);
        E.helpers.log(state, '命令真言：从牌库找到 ' + ((P.cards[sdCard] || {}).name || sdCard));
        b16TruthSearch(state, picker);
        return;
      }
      if ((p.data.cardId === '03026' || p.data.cardId === '03307') && p.data.step === 'targetSearchTop') {
        var stTarget = playerById(state, p.data.targetId);
        if (!stTarget) return;
        var stIdx = Number(String(p.choice || '').replace('st:', ''));
        var stTop = (stTarget.deck || []).slice(-(Number(p.data.n) || 6));
        if (!Number.isFinite(stIdx) || stIdx < 0 || stIdx >= stTop.length) return;
        var stDeckIdx = (stTarget.deck || []).length - stTop.length + stIdx;
        var stCard = stTarget.deck.splice(stDeckIdx, 1)[0];
        if (stCard) {
          stTarget.hand.push(stCard);
          E.helpers.log(state, (defOf(p.data.cardId).name || '殚精竭虑') + '：' + (stTarget.name || stTarget.id) + ' 从牌库找到 ' + ((P.cards[stCard] || {}).name || stCard));
        }
        return;
      }
      if (p.data.cardId === '03265' && p.data.step === 'targetGuidance') {
        var tgId = String(p.choice || '').replace('tg:', '');
        var tgTarget = playerById(state, tgId);
        if (!tgTarget) return;
        var tgActions = Number(p.data.actions) || 1;
        addEffect(state, { kind: 'extraAction', value: tgActions, scope: 'round', invId: tgTarget.id, source: '指导' });
        if (Number(p.data.statBonus)) addEffect(state, { kind: 'testBonus', value: Number(p.data.statBonus), stat: 'all', scope: 'round', invId: tgTarget.id, source: '指导' });
        E.helpers.log(state, '指导：' + (tgTarget.name || tgTarget.id) + ' 获得额外行动');
        return;
      }
      if (p.data.cardId === '11096' && p.data.step === 'shortRestTarget') {
        var srKey = String(p.choice || '');
        if (srKey.indexOf('p:') === 0) {
          var srPlayer = playerById(state, srKey.slice(2));
          if (!srPlayer) return;
          state.pendingChoice = {
            id: 'event-11096-heal', inv: picker.id, invName: picker.name,
            title: '短休', text: '选择治愈 ' + (p.data.amount || 1) + ' 点伤害或恐惧',
            options: [{ key: 'damage', label: '治愈 ' + (p.data.amount || 1) + ' 点伤害' }].concat(p.data.only === 'damage' ? [] : [{ key: 'horror', label: '治愈 ' + (p.data.amount || 1) + ' 点恐惧' }]),
            data: { cardId: '11096', step: 'shortRestHeal', kind: 'player', targetId: srPlayer.id, amount: p.data.amount || 1 }
          };
        } else if (srKey.indexOf('a:') === 0) {
          var srParts = srKey.split(':');
          var srOwner = playerById(state, srParts[1]);
          var srSa = srOwner && (srOwner.soakAssets || [])[Number(srParts[2])];
          if (!srSa) return;
          state.pendingChoice = {
            id: 'event-11096-heal', inv: picker.id, invName: picker.name,
            title: '短休', text: '选择治愈 ' + (p.data.amount || 1) + ' 点伤害或恐惧',
            options: [{ key: 'damage', label: '治愈 ' + (p.data.amount || 1) + ' 点伤害' }].concat(p.data.only === 'damage' ? [] : [{ key: 'horror', label: '治愈 ' + (p.data.amount || 1) + ' 点恐惧' }]),
            data: { cardId: '11096', step: 'shortRestHeal', kind: 'asset', ownerId: srOwner.id, saId: srSa.id, amount: p.data.amount || 1 }
          };
        }
        return;
      }
      if (p.data.cardId === '11096' && p.data.step === 'shortRestHeal') {
        if (p.data.kind === 'player') {
          var srHealP = playerById(state, p.data.targetId);
          if (!srHealP) return;
          var srHealAmount = Number(p.data.amount) || 1;
          if (p.choice === 'damage') srHealP.damage = Math.max(0, (Number(srHealP.damage) || 0) - srHealAmount);
          else srHealP.horror = Math.max(0, (Number(srHealP.horror) || 0) - srHealAmount);
          E.helpers.log(state, '短休：' + (srHealP.name || srHealP.id) + ' 治愈 ' + srHealAmount + ' 点' + (p.choice === 'damage' ? '伤害' : '恐惧'));
        } else {
          var srHealOwner = playerById(state, p.data.ownerId);
          var srHealSa = srHealOwner && (srHealOwner.soakAssets || []).filter(function (x) { return String(x.id) === String(p.data.saId); })[0];
          if (!srHealSa) return;
          var srHealAmount2 = Number(p.data.amount) || 1;
          if (p.choice === 'damage') srHealSa.health = Math.max(0, (Number(srHealSa.health) || 0) - srHealAmount2);
          else srHealSa.sanity = Math.max(0, (Number(srHealSa.sanity) || 0) - srHealAmount2);
          E.helpers.log(state, '短休：' + (defOf(srHealSa.id).name || srHealSa.id) + ' 治愈 ' + srHealAmount2 + ' 点' + (p.choice === 'damage' ? '伤害' : '恐惧'));
          if ((Number(srHealSa.health) || 0) <= 0 && (Number(srHealSa.sanity) || 0) <= 0) {
            srHealOwner.soakAssets = (srHealOwner.soakAssets || []).filter(function (x) { return x !== srHealSa; });
            srHealOwner.assets = (srHealOwner.assets || []).filter(function (x) { return String(x) !== String(srHealSa.id); });
            srHealOwner.assetInstances = (srHealOwner.assetInstances || []).filter(function (x) { return String(x.id) !== String(srHealSa.id); });
            srHealOwner.discard.push(srHealSa.id);
          }
        }
        return;
      }
      if (p.data.cardId === '60264' && p.data.step === 'reveal-pick') {
        var rpTarget = playerById(state, p.data.targetId);
        if (!rpTarget || String(p.choice).indexOf('td:') !== 0) return;
        var rpIdx = Number(String(p.choice).slice(3));
        var rpRevealed = p.data.revealed || [];
        if (!rpRevealed[rpIdx]) return;
        var rpTopN = rpRevealed.length;
        rpTarget.deck.splice(-rpTopN, rpTopN);
        rpTarget.hand.push(rpRevealed[rpIdx]);
        var rpRest = rpRevealed.filter(function (x, ix) { return ix !== rpIdx; });
        rpTarget.deck = rpTarget.deck.concat(rpRest);
        for (var rpSh = rpTarget.deck.length - 1; rpSh > 0; rpSh--) {
          var rpJ = Math.floor(Math.random() * (rpSh + 1));
          var rpTmp = rpTarget.deck[rpSh]; rpTarget.deck[rpSh] = rpTarget.deck[rpJ]; rpTarget.deck[rpJ] = rpTmp;
        }
        E.helpers.log(state, '精神分析：' + (rpTarget.name || rpTarget.id) + ' 抽取 ' + (defOf(rpRevealed[rpIdx]).name || rpRevealed[rpIdx]));
        return;
      }
      if (p.data.step === 'statBaseChoice') {
        var statPick = String(p.choice || '');
        if (['will', 'int', 'combat', 'agi'].indexOf(statPick) < 0) return;
        addEffect(state, {
          kind: 'statSet', stat: statPick, value: 5, scope: 'turn',
          invId: picker.id, source: '贤者之石'
        });
        E.helpers.log(state, '贤者之石：本回合 ' + statPick + ' 基础值设为 5');
        return;
      }
      if (p.data.step === 'targetPlayAlly') {
        var tpOwner = (state.players || []).filter(function (pl) { return String(pl.id) === String(p.data.ownerId); })[0];
        var tpIx = Number(String(p.choice).replace('al:', ''));
        var tpId = tpOwner && (tpOwner.hand || [])[tpIx];
        if (tpOwner && tpId) {
          var tpRes = E.playAssetFrom(state, tpOwner, tpId, { source: 'hand', free: !!p.data.free, discount: Number(p.data.discount) || 0, spendAction: false });
          if (tpRes && tpRes.ok) E.helpers.log(state, (tpOwner.name || tpOwner.id) + ' 免费/折扣打出盟友 ' + ((defOf(tpId) || {}).name || tpId));
        }
        return;
      }
      if (p.data.step === 'moveThenHeal') {
        var mvDest = String(p.choice).replace('mv:', '');
        if (state.locations[mvDest]) {
          if (E.helpers.moveInvestigator(state, picker, mvDest, {})) {
            E.helpers.log(state, '移动到 ' + (state.locations[mvDest].name || mvDest));
            if (p.data.what === 'horror') picker.horror = Math.max(0, (picker.horror || 0) - (Number(p.data.n) || 0));
            else picker.damage = Math.max(0, (picker.damage || 0) - (Number(p.data.n) || 0));
            E.helpers.log(state, '本次移动后治愈 ' + (Number(p.data.n) || 0) + ' 点' + (p.data.what === 'horror' ? '恐惧' : '伤害'));
          }
        }
        return;
      }
      if (p.data.step === 'addUsesTarget') {
        var auIx = Number(String(p.choice).replace('au:', ''));
        var auAsset = (picker.assetInstances || [])[auIx];
        if (auAsset) {
          auAsset.uses = (Number(auAsset.uses) || 0) + (Number(p.data.n) || 1);
          auAsset.usesMax = (Number(auAsset.usesMax) || 0) + (Number(p.data.n) || 1);
          E.helpers.log(state, '在 ' + ((defOf(auAsset.id) || {}).name || auAsset.id) + ' 上放置 ' + (p.data.n || 1) + ' 个' + (p.data.uses || '充能'));
        }
        return;
      }
      if (p.data.step === 'healTarget') {
        var htAmt = Number(p.data.amount) || 0;
        var htWhat = p.data.what || 'damage';
        var parts = String(p.choice).split(':');
        var own = (state.players || [])[Number(parts[1])];
        if (own) {
          if (parts[0] === 'pi') {
            if (htWhat === 'damage') own.damage = Math.max(0, (own.damage || 0) - htAmt);
            else own.horror = Math.max(0, (own.horror || 0) - htAmt);
            E.helpers.log(state, '治愈 ' + (own.name || own.id) + ' ' + htAmt + ' 点' + (htWhat === 'damage' ? '伤害' : '恐惧'));
          } else if (parts[0] === 'a') {
            var htAsset = (own.assetInstances || [])[Number(parts[2])];
            if (htAsset) {
              if (htWhat === 'damage') htAsset.damage = Math.max(0, (htAsset.damage || 0) - htAmt);
              else htAsset.horror = Math.max(0, (htAsset.horror || 0) - htAmt);
              E.helpers.log(state, '治愈 ' + ((defOf(htAsset.id) || {}).name || htAsset.id) + ' ' + htAmt + ' 点' + (htWhat === 'damage' ? '伤害' : '恐惧'));
            }
          }
        }
        return;
      }
      if (p.data.step === 'recoverDiscard') {
        var rdaIx = Number(String(p.choice).replace('rd:', ''));
        var rdaId = (picker.discard || [])[rdaIx];
        if (rdaId != null) {
          picker.discard.splice(rdaIx, 1);
          picker.hand.push(rdaId);
          E.helpers.log(state, '回收 ' + ((defOf(rdaId) || {}).name || rdaId) + ' 加入手牌');
        }
        return;
      }
      if (p.data.step === 'discardTreachery') {
        var trIx = Number(String(p.choice).replace('tr:', ''));
        var trPick = (state.attachments || [])[trIx];
        if (trPick) {
          E.discardAttachment(state, trPick);
          E.helpers.log(state, '弃掉 ' + (trPick.name || (P.cards[trPick.cardId] || {}).name || trPick.cardId));
        }
        return;
      }
      if (p.data.cardId === '60161') {
        var baPick = playerById(state, p.choice.replace('give:', ''));
        if (baPick && p.choice.indexOf('give:') === 0) {
          baPick.resources = (Number(baPick.resources) || 0) + 1;
          p.data.remaining = Math.max(0, Number(p.data.remaining) - 1);
          if (p.data.remaining > 0) reopenBounty(state, picker, p.data);
          else E.helpers.log(state, (p.data.cardName || '赏金') + '：赏金分配完成');
        }
        return;
      }
      if (p.data.cardId === '12066' && p.data.step === 'asset-doom') {
        if (p.choice.indexOf('asset:') === 0) {
          var codIdx = Number(p.choice.slice(6));
          var codInst = cardInstanceList(picker)[codIdx];
          if (codInst) {
            codInst.doom = (Number(codInst.doom) || 0) + 1;
            E.helpers.log(state, '宇宙意志：在 ' + ((P.cards[codInst.id] || {}).name || codInst.id) + ' 上放置 1 个毁灭');
          }
        }
        runOps(state, picker, p.data.after || [], { name: '宇宙意志' }, Math.random);
        return;
      }
      if (p.data.cardId === '51005') {
        if (p.data.step === 'asset-owner') {
          var cauOwner = playerById(state, p.choice.replace('owner:', ''));
          if (!cauOwner) return;
          var cauList = cardInstanceList(cauOwner);
          var cauAssetOpts = cauList.map(function (x, ix) {
            return { key: 'asset:' + cauOwner.id + ':' + ix, label: (defOf(x.id).name || x.id) + '（充能 ' + (Number(x.uses) || 0) + '）' };
          });
          openPending(state, picker, '51005', '选择支援', '选择该调查员控制的一个支援。', cauAssetOpts, { step: 'asset-pick', ownerId: cauOwner.id });
          return;
        }
        if (p.data.step === 'asset-pick') {
          var cauParts = p.choice.split(':');
          var cauOwner2 = playerById(state, cauParts[1]);
          var cauIdx = Number(cauParts[2]);
          var cauInst = cauOwner2 && cardInstanceList(cauOwner2)[cauIdx];
          if (!cauInst) return;
          openPending(state, picker, '51005', '选择支援效果', '选择放置弹药/补给或翻倍。', [
            { key: 'add', label: '放置 2 子弹或补给，并抽 1 张' },
            { key: 'double', label: '将该支援上的子弹/补给翻倍' }
          ], { step: 'asset-mode', ownerId: cauOwner2.id, assetIndex: cauIdx, assetId: cauInst.id });
          return;
        }
        if (p.data.step === 'asset-mode') {
          var cauOwner3 = playerById(state, p.data.ownerId);
          var cauInst3 = cauOwner3 && cardInstanceList(cauOwner3)[Number(p.data.assetIndex)];
          if (!cauInst3) return;
          if (p.choice === 'double') {
            cauInst3.uses = (Number(cauInst3.uses) || 0) * 2;
            cauInst3.usesMax = (Number(cauInst3.usesMax) || 0) * 2;
            E.helpers.log(state, '走私品：' + (defOf(cauInst3.id).name || cauInst3.id) + ' 子弹/补给翻倍');
          } else {
            cauInst3.uses = (Number(cauInst3.uses) || 0) + 2;
            cauInst3.usesMax = Math.max(Number(cauInst3.usesMax) || 0, cauInst3.uses);
            E.helpers.drawCards(state, picker, 1);
            E.helpers.log(state, '走私品：放置 2 子弹/补给并抽 1 张');
          }
          return;
        }
      }
      if ((p.data.cardId === '12051' || p.data.cardId === '11053') && p.data.step === 'encounter-pick') {
        if (p.choice.indexOf('enc:') !== 0) return;
        var secPick = (p.data.candidates || [])[Number(p.choice.slice(4))];
        if (!secPick) return;
        var secEnc = state.encounter || { deck: [], discard: [] };
        var secPool = (secEnc.deck || []).concat(secEnc.discard || []);
        secEnc.deck = secPool.filter(function (x) { return x !== secPick.card; }).concat([secPick.card]);
        secEnc.discard = [];
        var secSpawned = E.searchEncounterEnemy(state, picker, 1, Math.random, {
          engage: !!p.data.engage, fallbackDraw: false
        });
        runOps(state, picker, p.data.after || [], { name: p.data.cardId === '12051' ? '血腥狂欢' : '“宴会在哪儿？”' }, Math.random);
        E.helpers.log(state, (p.data.cardId === '12051' ? '血腥狂欢' : '“宴会在哪儿？”') + '：选择 ' + (secPick.card.name || secPick.card.key || '敌人'));
        return;
      }
      if (p.data.cardId === '05318' && p.data.step === 'hand-shuffle') {
        if (p.choice.indexOf('shuffle:') === 0) {
          var chsId = p.choice.slice(8);
          var chsIx = picker.hand.indexOf(chsId);
          if (chsIx >= 0) {
            picker.hand.splice(chsIx, 1);
            picker.deck.push(chsId);
            for (var chsS = picker.deck.length - 1; chsS > 0; chsS--) {
              var chsJ = Math.floor(Math.random() * (chsS + 1));
              var chsT = picker.deck[chsS]; picker.deck[chsS] = picker.deck[chsJ]; picker.deck[chsJ] = chsT;
            }
          }
          var chsWeak2 = picker.hand.filter(function (id) {
            var wd = defOf(id);
            return /weak/i.test(String(wd.subtype || '')) || /弱点/i.test(String(wd.type || ''));
          });
          var chsLeft = picker.hand.filter(function (id) { return chsWeak2.indexOf(id) < 0; });
          if (chsLeft.length) {
            var chsOpts = chsLeft.map(function (id) { return { key: 'shuffle:' + id, label: '洗回 ' + ((P.cards[id] || {}).name || id) }; });
            chsOpts.push({ key: 'done', label: '完成洗回并补抽到手牌上限' });
            openPending(state, picker, '05318', '洗回任意数量手牌', '继续选择要洗回的牌，或完成补抽。', chsOpts, { step: 'hand-shuffle' });
          } else {
            var chsNeed = Math.max(0, handCapFor(state, picker) - picker.hand.length);
            if (chsNeed) E.helpers.drawCards(state, picker, chsNeed);
            E.helpers.log(state, '窥看不思议之事：手牌已全部洗回，补抽 ' + chsNeed + ' 张');
          }
          return;
        }
        var chsNeed2 = Math.max(0, handCapFor(state, picker) - picker.hand.length);
        if (chsNeed2) E.helpers.drawCards(state, picker, chsNeed2);
        E.helpers.log(state, '窥看不思议之事：完成洗回，补抽 ' + chsNeed2 + ' 张');
        return;
      }
      if (p.data.cardId === '09078' && p.data.step === 'exhaust-options') {
        var ceoEnemyId = p.data.enemyIds[Number(p.data.index)];
        var ceoEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(ceoEnemyId); })[0];
        if (ceoEnemy) {
          if (p.choice === 'res2') picker.resources = (Number(picker.resources) || 0) + 2;
          else if (p.choice === 'dmg2') E.helpers.damageEnemy(state, ceoEnemy, 2);
          else if (p.choice === 'clue1') {
            var ceoLoc = E.helpers.locationOf(state, picker);
            if (ceoLoc && ceoLoc.clues > 0) { ceoLoc.clues -= 1; E.helpers.gainClues(state, picker, 1, ceoLoc); }
          } else if (p.choice === 'draw1') E.helpers.drawCards(state, picker, 1);
          E.helpers.log(state, '全身而退：' + ceoEnemy.name + ' 结算 ' + p.choice);
        }
        p.data.used = (p.data.used || []).concat([p.choice]);
        p.data.index = Number(p.data.index) + 1;
        var ceoNext = (p.data.enemyIds || [])[Number(p.data.index)];
        if (ceoNext && (p.data.used || []).length < 4) {
          var ceoRemaining = [
            { key: 'res2', label: '获得 2 资源' },
            { key: 'dmg2', label: '对该敌人造成 2 点伤害' },
            { key: 'clue1', label: '发现所在地点 1 个线索' },
            { key: 'draw1', label: '抽取 1 张卡牌' }
          ].filter(function (o) { return p.data.used.indexOf(o.key) < 0; });
          var ceoEnemyNext = (state.enemies || []).filter(function (e) { return String(e.id) === String(ceoNext); })[0];
          openPending(state, picker, '09078', '逐敌选择不同选项', '为 ' + (ceoEnemyNext ? ceoEnemyNext.name : '下一个敌人') + ' 选择不同选项。', ceoRemaining, p.data);
        }
        return;
      }
      if (p.data.cardId === '05319') {
        if (p.data.step === 'other-hand-owner') {
          var cohOwner = playerById(state, p.choice.replace('other:', ''));
          if (!cohOwner) return;
          var cohOpts2 = (cohOwner.hand || []).filter(function (id) {
            var wd = defOf(id);
            return !/weak/i.test(String(wd.subtype || '')) && !/弱点/i.test(String(wd.type || ''));
          }).map(function (id, ix) {
            return { key: 'card:' + cohOwner.id + ':' + ix, label: (defOf(id).name || id) };
          });
          cohOpts2.push({ key: 'skip', label: '不打出' });
          openPending(state, picker, '05319', '查看 ' + cohOwner.name + ' 的手牌', '可打出一张非弱点卡牌，置于你的控制之下。', cohOpts2, { step: 'other-hand-card', ownerId: cohOwner.id });
          return;
        }
        if (p.data.step === 'other-hand-card') {
          if (p.choice === 'skip') { E.helpers.log(state, '你欠我一次：不打出对方手牌'); return; }
          var cohParts = p.choice.split(':');
          var cohOwner2 = playerById(state, cohParts[1]);
          var cohIx = Number(cohParts[2]);
          var cohId = cohOwner2 && cohOwner2.hand[cohIx];
          if (!cohId) return;
          cohOwner2.hand.splice(cohIx, 1);
          var cohDef = defOf(cohId);
          if (cohDef.type === 'asset') {
            E.enterAssetInPlay(state, picker, cohId, { source: 'other' });
          } else {
            var cohSc = cohDef.officialScript;
            if (cohSc && cohSc.ops && cohSc.ops.length) runOps(state, picker, cohSc.ops, cohDef, Math.random);
            picker.discard.push(cohId);
          }
          E.helpers.drawCards(state, picker, 1);
          E.helpers.drawCards(state, cohOwner2, 1);
          E.helpers.log(state, '你欠我一次：打出 ' + (cohDef.name || cohId) + '，双方各抽 1 张');
          return;
        }
      }
      if (p.data.cardId === '03310' && p.data.step === 'safe-location') {
        var cslId = p.choice.replace('loc:', '');
        if (state.locations[cslId]) E.helpers.moveInvestigator(state, picker, cslId, {});
        if (p.data.endTurn && String(state.inv && state.inv.id) === String(picker.id)) {
          state.flags = state.flags || {};
          state.flags.endTurnAfter = true;
        }
        E.helpers.log(state, '死里逃生：移动到 ' + ((state.locations[cslId] || {}).name || cslId));
        return;
      }
      if ((p.data.cardId === '02270' || p.data.cardId === '03238') && p.data.step === 'discard-ally') {
        var cdaPick = (p.data.candidates || [])[Number(p.choice.replace('ally:', ''))];
        if (!cdaPick) return;
        var cdaOwner = playerById(state, cdaPick.ownerId);
        if (!cdaOwner) return;
        var cdaIx = cdaOwner.discard.indexOf(cdaPick.id);
        if (cdaIx >= 0) cdaOwner.discard.splice(cdaIx, 1);
        E.enterAssetInPlay(state, picker, cdaPick.id, { source: 'discard' });
        if (p.data.temp) {
          state.tempAssetsRound = state.tempAssetsRound || [];
          state.tempAssetsRound.push({ id: cdaPick.id, ownerId: picker.id, discardAtRoundEnd: true });
        }
        E.helpers.log(state, (p.data.cardId === '02270' ? '不期而遇' : '不期而遇') + '：放置 ' + cdaPick.name + ' 入场');
        return;
      }
      if ((p.data.cardId === '09093' || p.data.cardId === '02267') && p.data.step === 'clear-doom-card') {
        var cdcPick = (p.data.candidates || [])[Number(p.choice.replace('doom:', ''))];
        if (!cdcPick) return;
        if (cdcPick.investigatorId) {
          var cdcInv = playerById(state, cdcPick.investigatorId);
          if (cdcInv) cdcInv.doom = 0;
        } else if (cdcPick.enemyId) {
          var cdcEnemy = (state.enemies || []).filter(function (e) { return String(e.id) === String(cdcPick.enemyId); })[0];
          if (cdcEnemy) cdcEnemy.doom = 0;
        } else if (cdcPick.attachmentIndex != null) {
          var cdcAtt = (state.attachments || [])[cdcPick.attachmentIndex];
          if (cdcAtt) cdcAtt.doom = 0;
        } else {
          var cdcOwner = playerById(state, cdcPick.ownerId);
          var cdcInst = cdcOwner && cardInstanceList(cdcOwner)[Number(cdcPick.index)];
          if (cdcInst) cdcInst.doom = 0;
        }
        E.helpers.log(state, (p.data.cardId === '09093' ? '月光仪式' : '月光仪式') + '：移除 ' + cdcPick.name + ' 上所有毁灭标记');
        return;
      }
      if (p.data.step === 'tempAssetPick') {
        var tmpId = String(p.choice || '').replace('tmp:', '');
        var tmpRes = E.playAssetFrom(state, picker, tmpId, { source: 'hand', free: !!p.data.free, spendAction: false });
        if (tmpRes && tmpRes.ok) {
          state.tempAssetsRound = state.tempAssetsRound || [];
          state.tempAssetsRound.push({ id: tmpId, ownerId: picker.id });
          E.helpers.log(state, '障眼戏法：临时放置 ' + ((P.cards[tmpId] || {}).name || tmpId));
        }
        return;
      }
      if (p.data.step === 'sacrificePick') {
        sacrificeAsset(state, picker, p.data.cardId, p.title, String(p.choice || '').replace('sa:', ''));
        return;
      }
      if (p.data.step === 'sacrificeGain') {
        var sgKey = String(p.choice || '').replace('gain:', '');
        var sgDraw = sgKey === 'd3' ? 3 : sgKey === 'd2r1' ? 2 : sgKey === 'd1r2' ? 1 : 0;
        var sgRes = sgKey === 'd2r1' ? 1 : sgKey === 'd1r2' ? 2 : sgKey === 'r3' ? 3 : 0;
        if (sgDraw) E.helpers.drawCards(state, picker, sgDraw);
        if (sgRes) picker.resources = (Number(picker.resources) || 0) + sgRes;
        E.helpers.log(state, '献祭贡品：抽 ' + sgDraw + ' 张，获得 ' + sgRes + ' 资源');
        return;
      }
      if (p.data.step === 'recycleItemPick') {
        var riId = String(p.choice || '').replace('ri:', '');
        openRecycleMode(state, picker, p.data.cardId, p.title, riId);
        return;
      }
      if (p.data.step === 'recycleMode') {
        var rmKey = String(p.choice || '');
        var rmId = String(p.data.itemId || '');
        var rmDef = P.cards[rmId] || {};
        var rmIx = (picker.discard || []).indexOf(rmId);
        if (rmKey.indexOf('scrap:') === 0) {
          if (rmIx >= 0) picker.discard.splice(rmIx, 1);
          state.gameRemoved = state.gameRemoved || [];
          if (state.gameRemoved.indexOf(rmId) < 0) state.gameRemoved.push(rmId);
          var rmGain = Number(rmDef.cost) || 0;
          picker.resources = (Number(picker.resources) || 0) + rmGain;
          E.helpers.log(state, '修旧利废：移除 ' + (rmDef.name || rmId) + ' 并获得 ' + rmGain + ' 资源');
        } else if (rmKey.indexOf('play:') === 0) {
          var rmPlay = E.playAssetFrom(state, picker, rmId, { source: 'discard', spendAction: false });
          if (!rmPlay || !rmPlay.ok) E.helpers.log(state, '修旧利废：无法打出 ' + (rmDef.name || rmId));
        }
        return;
      }
      if (p.data.choiceOps) {
        var genOpt = p.data.choiceOps.filter(function (o) { return String(o.key) === String(p.choice); })[0];
        if (genOpt && genOpt.ops && genOpt.ops.length) {
          var genCard = P.cards[p.data.cardId] || { id: p.data.cardId, name: '事件牌' };
          E.runOps(state, picker, genOpt.ops, genCard, Math.random);
          E.helpers.log(state, genCard.name + '：结算『' + genOpt.label + '』');
          return;
        }
      }
      if (p.data.cardId === '54010') {
        if (p.choice === 'all5') {
          ['will', 'int', 'combat', 'agi'].forEach(function (st) {
            addEffect(state, { kind: 'statSet', stat: st, value: 5, scope: 'turn', invId: picker.id, source: '勇闯火线' });
          });
          E.helpers.log(state, '勇闯火线：所有技能基础值设为 5');
        } else {
          var st2 = p.choice.replace('7', '');
          addEffect(state, { kind: 'statSet', stat: st2, value: 7, scope: 'turn', invId: picker.id, source: '勇闯火线' });
          E.helpers.log(state, '勇闯火线：' + st2 + ' 基础值设为 7');
        }
      } else if (p.data.cardId === '60264') {
        var target = (state.players || []).filter(function (x) { return String(x.id) === String(p.data.targetId); })[0] || picker;
        if (p.choice === 'heal') {
          target.horror = Math.max(0, (Number(target.horror) || 0) - 2);
          E.helpers.log(state, '精神分析：' + target.name + ' 治愈 2 点恐惧');
        } else {
          var tdTopN = Math.min(3, (target.deck || []).length);
          var tdRevealed = (target.deck || []).slice(-tdTopN);
          if (!tdTopN) {
            E.helpers.log(state, '精神分析：牌库为空');
          } else {
            state.pendingChoice = {
              id: 'event-60264-reveal', inv: picker.id, invName: picker.name,
              title: '精神分析', text: '从揭示的 ' + tdTopN + ' 张牌中选择 1 张抽取，其余混洗回牌库',
              options: tdRevealed.map(function (id, ix) {
                return { key: 'td:' + ix, label: (defOf(id).name || id) };
              }),
              data: { cardId: '60264', step: 'reveal-pick', targetId: target.id, revealed: tdRevealed }
            };
          }
        }
      } else if (p.data.cardId === '03191') {
        var lrTarget = playerById(state, p.data.targetId) || picker;
        if (p.choice === 'heal') {
          lrTarget.horror = Math.max(0, (Number(lrTarget.horror) || 0) - 2);
          E.helpers.log(state, '逻辑推理：' + (lrTarget.name || lrTarget.id) + ' 治愈 2 点恐惧');
        } else {
          var lrThreat = (lrTarget.threats || [])[0];
          if (lrThreat) {
            lrTarget.threats.shift();
            E.helpers.log(state, '逻辑推理：弃掉 ' + (lrThreat.name || '恐怖卡牌'));
          } else {
            E.helpers.log(state, '逻辑推理：威胁区没有可弃掉的恐怖卡牌');
          }
        }
      } else if (p.data.cardId === '98005') {
        var ycLoc = E.helpers.locationOf(state, picker);
        if (p.choice === 'place') {
          if (ycLoc) ycLoc.clues = (Number(ycLoc.clues) || 0) + 1;
          E.helpers.log(state, '疑云未消：向所在地点放置 1 个线索');
        } else {
          var ycTake = ycLoc ? Math.min(1, Number(ycLoc.clues) || 0) : 0;
          if (ycTake > 0) {
            ycLoc.clues -= ycTake;
            picker.clues = (Number(picker.clues) || 0) + ycTake;
          }
          E.helpers.log(state, '疑云未消：从所在地点发现 ' + ycTake + ' 个线索');
        }
      } else if (p.data.cardId === '11106') {
        var paParts = String(p.choice || '').split('_');
        paParts.forEach(function (key) {
          if (key === 'draw') E.helpers.drawCards(state, picker, 2);
          else if (key === 'clue') {
            var paLoc = E.helpers.locationOf(state, picker);
            var paTake = paLoc ? Math.min(1, Number(paLoc.clues) || 0) : 0;
            if (paTake > 0) { paLoc.clues -= paTake; picker.clues = (Number(picker.clues) || 0) + paTake; }
          }
          else if (key === 'dmg') picker.damage = Math.max(0, (Number(picker.damage) || 0) - 1);
          else if (key === 'hor') picker.horror = Math.max(0, (Number(picker.horror) || 0) - 1);
        });
        E.helpers.log(state, '纯粹觉醒：结算 ' + paParts.join(' + '));
      } else if (p.data.cardId === '11091') {
        var weatherStat = ['will', 'int', 'combat', 'agi'].indexOf(p.choice) >= 0 ? p.choice : 'will';
        addEffect(state, {
          kind: 'testBonus', value: 2, stat: weatherStat, scope: 'untilInvestigation',
          invId: null, source: '好天气'
        });
        state.eventAssets = state.eventAssets || [];
        state.eventAssets.push({ cardId: '11091', name: '好天气', ownerId: picker.id, location: picker.location });
        E.helpers.log(state, '好天气：所有调查员 ' + weatherStat + ' +2，至下个调查阶段开始');
      } else if (p.data.cardId === '11096') {
        var shortTarget = chosenInvestigator(state, picker);
        if (p.choice === 'horror') shortTarget.horror = Math.max(0, (Number(shortTarget.horror) || 0) - 1);
        else shortTarget.damage = Math.max(0, (Number(shortTarget.damage) || 0) - 1);
        E.helpers.log(state, '短休：' + shortTarget.name + ' 治愈 1 点' + (p.choice === 'horror' ? '恐惧' : '伤害'));
      }
    });
    E.registerHook('turnEnd', function (state, ctx) {
      var inv = (ctx && ctx.inv) || state.inv;
      ensureEffectStore(state).forEach(function (e) {
        if (e.kind !== 'returnAssetTurnEnd' || String(e.invId) !== String(inv.id)) return;
        var tiInst = null;
        (inv.assetInstances || []).slice().reverse().forEach(function (a) { if (!tiInst && String(a.id) === String(e.cardId)) tiInst = a; });
        if (!tiInst) return;
        inv.assetInstances = (inv.assetInstances || []).filter(function (a) { return a !== tiInst; });
        inv.assets = (inv.assets || []).filter(function (x) { return String(x) !== String(e.cardId); });
        inv.hand.push(e.cardId);
        E.helpers.log(state, '变戏法：' + (e.name || e.cardId) + ' 返回手牌');
      });
      var keep = [];
      (state.tempAlliesTurn || []).forEach(function (rec) {
        if (String(rec.ownerId) !== String(inv.id)) { keep.push(rec); return; }
        if ((inv.assets || []).indexOf(rec.id) < 0) return;
        inv.assets = inv.assets.filter(function (x) { return x !== rec.id; });
        inv.assetInstances = (inv.assetInstances || []).filter(function (x) { return String(x.id) !== String(rec.id); });
        inv.hand.push(rec.id);
        E.helpers.log(state, '连打带跑：将盟友 ' + ((P.cards[rec.id] || {}).name || rec.id) + ' 返回手牌');
      });
      state.tempAlliesTurn = keep;
    });
    E.registerHook('roundEnd', function (state) {
      var roundKeep = [];
      (state.tempAssetsRound || []).forEach(function (rec) {
        var owner = (state.players || []).filter(function (p) { return String(p.id) === String(rec.ownerId); })[0];
        if (!owner) return;
        if ((owner.assets || []).indexOf(rec.id) < 0) return;
        owner.assets = owner.assets.filter(function (x) { return x !== rec.id; });
        owner.assetInstances = (owner.assetInstances || []).filter(function (x) { return String(x.id) !== String(rec.id); });
        if (rec.discardAtRoundEnd) {
          owner.discard.push(rec.id);
          E.helpers.log(state, '不期而遇：将 ' + ((P.cards[rec.id] || {}).name || rec.id) + ' 弃掉');
          return;
        }
        owner.deck.push(rec.id);
        for (var rsh = owner.deck.length - 1; rsh > 0; rsh--) {
          var rj = Math.floor(Math.random() * (rsh + 1));
          var rtmp = owner.deck[rsh]; owner.deck[rsh] = owner.deck[rj]; owner.deck[rj] = rtmp;
        }
        E.helpers.log(state, '镜像形态：将 ' + ((P.cards[rec.id] || {}).name || rec.id) + ' 混洗回牌库');
      });
      state.tempAssetsRound = roundKeep;
    });
    E.registerHook('phaseStarted', function (state) {
      ensureEffectStore(state).forEach(function (e) {
        if (e.kind !== 'enemyWeaken') return;
        revertEnemyWeaken(state, e);
      });
      removeEffects(state, function (e) { return e.scope === 'phase'; });
      if (state.phase === 'investigation') {
        removeEffects(state, function (e) { return e.scope === 'untilInvestigation'; });
        state.eventAssets = (state.eventAssets || []).filter(function (x) { return x.cardId !== '11091'; });
      }
      if (state.flags && state.flags.blockAgendaAdvance) state.flags.blockAgendaAdvance = false;
    });
    E.registerHook('turnEnd', function (state) {
      ensureEffectStore(state).forEach(function (e) {
        if (e.kind === 'enemyWeaken' && e.scope === 'turn') revertEnemyWeaken(state, e);
      });
      removeEffects(state, function (e) { return e.scope === 'turn'; });
    });
    E.registerHook('roundEnd', function (state) {
      ensureEffectStore(state).forEach(function (e) {
        if (e.kind !== 'mirrorAssetRound') return;
        var mInv = playerById(state, e.invId);
        if (!mInv) return;
        var mIdx = -1;
        (mInv.assetInstances || []).forEach(function (a, i) { if (mIdx < 0 && String(a.id) === String(e.cardId)) mIdx = i; });
        if (mIdx < 0) return;
        mInv.assetInstances.splice(mIdx, 1);
        mInv.assets = (mInv.assets || []).filter(function (x) { return String(x) !== String(e.cardId); });
        mInv.deck.push(e.cardId);
        E.helpers.log(state, '镜像形态：' + (e.name || e.cardId) + ' 洗回牌库');
      });
      removeEffects(state, function (e) { return e.scope === 'round'; });
    });
    E.registerHook('testWouldBegin', function (state, ctx) {
      if (!ctx) return;
      E.applyEffectsToTest(state, ctx);
    });
    E.registerHook('testWouldResolve', function (state, ctx) {
      if (!ctx) return;
      ensureEffectStore(state).forEach(function (e) {
        if (!effectMatchesInv(e, ctx.inv) || !effectMatchesStat(e, ctx.statKey)) return;
        if (e.kind === 'tokenTreatElder' && ctx.token !== 'elder' && ctx.token !== 'auto') {
          ctx.token = 'elder';
          ctx.modDelta = (E.helpers.tokenSkillMod ? E.helpers.tokenSkillMod(state, 'elder') : 0) - (Number(ctx.mod) || 0);
          if (e.consume === 'test') e.consumed = true;
        }
      });
      removeEffects(state, function (e) { return e.consumed; });
    });
    E.registerHook('investigatorWouldEngage', function (state, ctx) {
      if (!ctx || !ctx.enemy || !ctx.inv || ctx.blocked) return;
      ensureEffectStore(state).forEach(function (e) {
        if (e.kind !== 'noEngage') return;
        if (!effectMatchesInv(e, ctx.inv)) return;
        ctx.blocked = true;
        if (e.once) e.consumed = true;
      });
      removeEffects(state, function (e) { return e.consumed; });
    });
    E.registerHook('enemyWouldAttack', function (state, ctx) {
      if (!ctx || !ctx.enemy || ctx.cancel) return;
      ensureEffectStore(state).forEach(function (e) {
        if (e.kind !== 'noEnemyAttack') return;
        if (!effectMatchesInv(e, ctx.target)) return;
        if (isEliteEnemy(ctx.enemy) && e.nonEliteOnly !== false) return;
        ctx.cancel = true;
        if (e.once) e.consumed = true;
      });
      removeEffects(state, function (e) { return e.consumed; });
    });
    E.registerHook('enemyWouldAttack', function (state, ctx) {
      if (!ctx || !ctx.enemy || ctx.cancel) return;
      ensureEffectStore(state).forEach(function (e) {
        if (e.kind !== 'redirectAttacks') return;
        if (!effectMatchesInv(e, ctx.target)) return;
        var owner = (state.players || []).filter(function (p) { return String(p.id) === String(e.invId); })[0];
        if (!owner || owner.defeated || owner.location !== ctx.enemy.location) return;
        ctx.redirectTo = owner.id;
        ctx.bonusDamage = Number(e.bonusDamage) || 0;
        if (e.once) e.consumed = true;
      });
      removeEffects(state, function (e) { return e.consumed; });
    });
    E.registerHook('enemyWouldEnterLocation', function (state, ctx) {
      if (!ctx || !ctx.enemy || isEliteEnemy(ctx.enemy)) return;
      (state.attachments || []).forEach(function (a) {
        if (a.targetType !== 'location' || String(a.targetId) !== String(ctx.to)) return;
        if (a.cardId === '50004' || a.cardId === '01038') ctx.blocked = true;
      });
    });

    E.registerHook('enemySpawnLocation', function (state, ctx) {
      if (!ctx || !ctx.enemy || isEliteEnemy(ctx.enemy)) return;
      (state.attachments || []).forEach(function (a) {
        if (a.cardId !== '50004' || a.targetType !== 'location' || String(a.targetId) !== String(ctx.location)) return;
        var loc = state.locations[ctx.location] || {};
        var links = (loc.links || []).filter(function (id) { return state.locations[id] && state.locations[id].inPlay !== false; });
        if (links.length) {
          ctx.location = links[0];
          E.helpers.log(state, '屏障：' + ctx.enemy.name + ' 改为生成在' + ((state.locations[links[0]] || {}).name || links[0]));
        } else {
          ctx.blocked = true;
        }
      });
    });

    E.registerHook('enemySpawned', function (state, ctx) {
      var e = ctx && ctx.enemy;
      if (!e) return;
      (state.attachments || []).forEach(function (a) {
        if (a.targetType !== 'location' || String(a.targetId) !== String(e.location)) return;
        if (a.cardId === '03148' && !a.triggered && e.health > 0) {
          a.triggered = true;
          E.helpers.damageEnemy(state, e, 2);
          E.discardAttachment(state, a);
        }
        if (a.cardId === '03038' && !a.triggered && !isEliteEnemy(e)) {
          e.aloof = true;
          e.engaged = false;
          e.engagedWith = [];
          E.helpers.log(state, e.name + ' 在藏身地点获得冷漠');
        }
      });
    });

    E.registerHook('enemyEnterLocation', function (state, ctx) {
      var e = ctx && ctx.enemy;
      if (!e) return;
      (state.attachments || []).forEach(function (a) {
        if (a.targetType !== 'location' || String(a.targetId) !== String(ctx.to)) return;
        if (a.cardId === '60565' && !a.triggered) {
          a.triggered = true;
          E.discardAttachment(state, a);
        }
        if (a.cardId === '60581' && !a.triggered && e.health > 0) {
          a.triggered = true;
          E.helpers.log(state, '简易炸弹引爆：' + ((state.locations[ctx.to] || {}).name || ctx.to));
          E.discardAttachment(state, a);
          (state.enemies || []).filter(function (x) { return x.location === ctx.to && x.health > 0; }).forEach(function (x) {
            E.helpers.damageEnemy(state, x, 3);
          });
          (state.players || []).filter(function (p) { return !p.defeated && p.location === ctx.to; }).forEach(function (p) {
            E.helpers.takeDamage(state, p, 3);
            E.helpers.takeHorror(state, p, 3);
          });
        }
        if (a.cardId === '60578' && !a.triggered && e.health > 0) {
          a.triggered = true;
          E.discardAttachment(state, a);
          E.helpers.damageEnemy(state, e, 1);
          var rng = state.rng || Math.random;
          E.helpers.pickToken(state, rng);
        }
        if (a.cardId === '11058' && !a.triggered) {
          a.triggered = true;
          returnAttachmentToHand(state, a);
          e.exhausted = true;
          e.engaged = false;
          if (e.engagedWith) e.engagedWith = [];
          E.helpers.log(state, '二重身：自动躲避 ' + e.name);
        }
        if (a.cardId === '03199' && !isEliteEnemy(e) && e.health > 0) {
          e.exhausted = true;
          e.engaged = false;
          if (e.engagedWith) e.engagedWith = [];
          a.targetType = 'enemy';
          a.targetId = e.id;
          E.helpers.log(state, '诱捕陷阱改为附属 ' + e.name);
        }
        if (a.cardId === '07157' && !a.triggered && !isEliteEnemy(e) && e.health > 0) {
          a.triggered = true;
          E.discardAttachment(state, a);
          e.exhausted = true;
          e.engaged = false;
          if (e.engagedWith) e.engagedWith = [];
          e.noReadyRound = (Number(state.round) || 1) + 1;
          var loc = state.locations[ctx.to];
          if (loc && (Number(loc.clues) || 0) > 0) {
            loc.clues -= 1;
            E.helpers.gainClues(state, state.inv, 1, loc);
          }
          E.helpers.log(state, '密切监视：自动躲避 ' + e.name + '，下一个补给阶段不重整');
        }
        if (a.cardId === '60562' && !a.triggered && e.health > 0) {
          a.triggered = true;
          E.helpers.runTestQueue(state, 'agi', (Number(e.evade) || 0), state.rng || Math.random, { bonus: 1, inv: state.inv }, function (ev) {
            if (ev) { e.exhausted = true; e.engaged = false; if (e.engagedWith) e.engagedWith = []; }
          });
        }
        if (a.cardId === '60563' && !a.triggered) {
          a.triggered = true;
          var loc2 = state.locations[ctx.to] || {};
          E.helpers.runTestQueue(state, 'int', (Number(loc2.shroud) || 0), state.rng || Math.random, { bonus: 1, inv: state.inv, investigate: true }, function (found) {
            if (found && (Number(loc2.clues) || 0) > 0) {
              loc2.clues -= 1;
              E.helpers.gainClues(state, state.inv, 1, loc2);
            }
          });
        }
        if (a.cardId === '60566' && !a.triggered && e.health > 0) {
          a.triggered = true;
          E.helpers.runTestQueue(state, 'combat', (Number(e.fight) || 0), state.rng || Math.random, { bonus: 1, inv: state.inv }, function (hit) {
            if (hit) E.helpers.damageEnemy(state, e, 1);
          });
        }
      });
    });

    E.registerHook('investigatorEnterLocation', function (state, ctx) {
      if (!ctx || !ctx.to) return;
      var toId = ctx.to.id || ctx.to;
      (state.attachments || []).forEach(function (a) {
        if (a.cardId !== '60581' || a.triggered || a.targetType !== 'location' || String(a.targetId) !== String(toId)) return;
        a.triggered = true;
        E.helpers.log(state, '简易炸弹引爆：' + ((state.locations[toId] || {}).name || toId));
        E.discardAttachment(state, a);
        (state.enemies || []).filter(function (x) { return x.location === toId && x.health > 0; }).forEach(function (x) {
          E.helpers.damageEnemy(state, x, 3);
        });
        (state.players || []).filter(function (p) { return !p.defeated && p.location === toId; }).forEach(function (p) {
          E.helpers.takeDamage(state, p, 3);
          E.helpers.takeHorror(state, p, 3);
        });
      });
    });

    E.registerHook('damageWouldApply', function (state, ctx) {
      if (!ctx) return;
      if (ctx.event && ctx.event.canceledBy05021) { ctx.amount = 0; return; }
      (state.attachments || []).forEach(function (a) {
        if (a.cardId === '05021' && a.targetType === 'investigator' && String(a.targetId) === String(ctx.inv.id)) {
          ctx.amount = 0;
          if (ctx.event) ctx.event.canceledBy05021 = true;
          E.discardAttachment(state, a);
        }
        if (a.cardId === '11071' && a.targetType === 'asset' && ctx.amount > 0) {
          ctx.amount = Math.max(0, ctx.amount - 1);
          var inst = (ctx.inv.assetInstances || []).filter(function (x) { return String(x.id) === String(a.targetId) && Number(x.uses) > 0; })[0];
          if (inst) inst.uses -= 1; else E.discardAttachment(state, a);
        }
      });
    });

    E.registerHook('horrorWouldApply', function (state, ctx) {
      if (!ctx) return;
      if (ctx.event && ctx.event.canceledBy05021) { ctx.amount = 0; return; }
      (state.attachments || []).forEach(function (a) {
        if (a.cardId === '05021' && a.targetType === 'investigator' && String(a.targetId) === String(ctx.inv.id)) {
          ctx.amount = 0;
          if (ctx.event) ctx.event.canceledBy05021 = true;
          E.discardAttachment(state, a);
        }
        if (a.cardId === '11071' && a.targetType === 'asset' && ctx.amount > 0) {
          ctx.amount = Math.max(0, ctx.amount - 1);
          var inst = (ctx.inv.assetInstances || []).filter(function (x) { return String(x.id) === String(a.targetId) && Number(x.uses) > 0; })[0];
          if (inst) inst.uses -= 1; else E.discardAttachment(state, a);
        }
      });
    });

    E.registerHook('attackModifiers', function (state, ctx) {
      if (!ctx || !ctx.enemy) return;
      (state.attachments || []).forEach(function (a) {
        if (a.cardId === '11026' && a.targetType === 'enemy' && String(a.targetId) === String(ctx.enemy.id)) {
          ctx.bonus += 1;
        }
        if (a.targetType !== 'asset' || String(a.targetId) !== String(state.currentAssetId)) return;
        if (a.cardId === '60172') ctx.bonus += 1;
        if (a.cardId === '07261') {
          ctx.bonus += E.helpers.totalStat(state, ctx.inv, 'will');
          ctx.damage = (Number(ctx.damage) || 0) + 1;
        }
        if (a.cardId === '04193' && /怪物|monster/i.test(String(ctx.enemy.traits || ctx.enemy.subtype || ''))) {
          ctx.damage = (Number(ctx.damage) || 0) + 1;
        }
      });
    });

    E.registerHook('assetExhausted', function (state, ctx) {
      if (!ctx || !ctx.inst || !ctx.inv) return;
      (state.attachments || []).forEach(function (a) {
        if (a.cardId !== '10054' || a.targetType !== 'asset' || a.exhausted) return;
        if (String(a.targetId) !== String(ctx.inst.id)) return;
        a.exhausted = true;
        ctx.inst.exhausted = false;
        E.helpers.log(state, '精准调配：重整 ' + ((P.cards[ctx.inst.id] || {}).name || ctx.inst.id));
      });
    });

    E.registerHook('movementConnection', function (state, ctx) {
      if (!ctx || ctx.allowed) return;
      var gateFrom = false, gateTo = false;
      (state.attachments || []).forEach(function (a) {
        if (a.cardId !== '06029' || a.targetType !== 'location') return;
        if (String(a.targetId) === String(ctx.from)) gateFrom = true;
        if (String(a.targetId) === String(ctx.to)) gateTo = true;
      });
      if (gateFrom && gateTo) ctx.allowed = true;
    });
    E.registerHook('enemyStatModifiers', function (state, ctx) {
      if (!ctx || !ctx.enemy) return;
      var elite = ctx.enemy.elite || /精英|elite/i.test(String(ctx.enemy.traits || ctx.enemy.subtype || ''));
      (state.attachments || []).forEach(function (a) {
        if (a.cardId !== '09100' || a.targetType !== 'location' || elite) return;
        if (String(ctx.enemy.location) !== String(a.targetId)) return;
        ctx.fight -= 1;
        ctx.evade -= 1;
      });
    });
    E.registerHook('enemyWouldReady', function (state, req) {
      var enemy = req && req.enemy;
      if (!enemy) return;
      (state.attachments || []).forEach(function (a) {
        if (a.targetType !== 'enemy' || String(a.targetId) !== String(enemy.id)) return;
        if (a.cardId === '60165') req.blocked = true;
        if (a.cardId === '03199') E.discardAttachment(state, a);
      });
    });
    E.registerHook('enemyPhaseEnd', function (state) {
      (state.attachments || []).forEach(function (a) {
        if (a.cardId === '03038' && a.targetType === 'location') {
          var ready = (state.enemies || []).some(function (e) { return e.location === a.targetId && e.health > 0 && !e.exhausted; });
          if (ready) E.discardAttachment(state, a);
        }
      });
    });

    E.registerHook('enemyWouldAttack', function (state, ctx) {
      if (!ctx || !ctx.enemy || ctx.cancel) return;
      var blocked = (state.attachments || []).some(function (a) {
        return a.cardId === '10086' && a.targetType === 'enemy'
          && String(a.targetId) === String(ctx.enemy.id);
      });
      if (blocked) {
        ctx.cancel = true;
        E.helpers.log(state, (ctx.enemy.name || '敌人') + ' 因深渊腐烂不能攻击');
      }
    });
    E.registerHook('enemyStatModifiers', function (state, ctx) {
      if (!ctx || !ctx.enemy) return;
      var rotting = (state.attachments || []).some(function (a) {
        return a.cardId === '10088' && a.targetType === 'enemy'
          && String(a.targetId) === String(ctx.enemy.id);
      });
      if (rotting) {
        ctx.fight = (Number(ctx.fight) || 0) - 1;
        ctx.evade = (Number(ctx.evade) || 0) - 1;
      }
    });
    E.registerHook('enemyWouldMove', function (state, ctx) {
      if (!ctx || !ctx.enemy || ctx.blocked) return;
      var rooted = (state.attachments || []).some(function (a) {
        return a.cardId === '10090' && a.targetType === 'enemy'
          && String(a.targetId) === String(ctx.enemy.id);
      });
      if (rooted) {
        ctx.blocked = true;
        E.helpers.log(state, (ctx.enemy.name || '敌人') + ' 因霉绿腐烂不能移动');
      }
    });
    E.registerHook('enemyDefeated', function (state, ctx) {
      if (!ctx || !ctx.enemy) return;
      (ctx.attachments || []).forEach(function (a) {
        if (a.cardId !== '10087' || a.targetType !== 'enemy') return;
        var owner = (state.players || []).filter(function (p) { return String(p.id) === String(a.ownerId); })[0];
        if (!owner) return;
        var gain = Math.min(5, Number(ctx.enemy.maxHealth) || Number(ctx.enemy.health) || 0);
        if (gain > 0) {
          owner.resources = (Number(owner.resources) || 0) + gain;
          E.helpers.log(state, '琥魄腐烂：获得 ' + gain + ' 资源');
        }
      });
    });

    E.registerHook('roundEnd', function (state) {
      state.setAsideEnemies = state.setAsideEnemies || [];
      var stillAside = [];
      state.setAsideEnemies.forEach(function (rec) {
        if (!rec || !rec.returnOnRoundEnd) { stillAside.push(rec); return; }
        var e = rec.enemy;
        if (!e) return;
        e.location = rec.location;
        e.exhausted = true;
        (state.enemies = state.enemies || []).push(e);
        E.helpers.log(state, '一轮结束：' + (e.name || '敌人') + ' 以横置状态放回');
      });
      state.setAsideEnemies = stillAside;
      (state.attachments || []).forEach(function (a) {
        if (a.cardId === '60165' && a.targetType === 'enemy') {
          var jailed = (state.enemies || []).filter(function (e) { return String(e.id) === String(a.targetId) && e.health > 0; })[0];
          var traits = jailed ? String(jailed.traits || jailed.subtype || '') : '';
          if (!jailed || !/类人|human/i.test(traits)) E.discardAttachment(state, a);
          return;
        }
        if (a.cardId === '05323' || a.cardId === '02156') {
          if (a.targetType === 'location') E.discardAttachment(state, a);
          return;
        }
        if (a.cardId === '10089' && a.targetType === 'enemy') {
          var rotTarget = (state.enemies || []).filter(function (e) { return String(e.id) === String(a.targetId) && e.health > 0; })[0];
          if (rotTarget) E.helpers.damageEnemy(state, rotTarget, 1);
          return;
        }
        if (a.cardId !== '09027' || a.targetType !== 'enemy') return;
        var target = (state.enemies || []).filter(function (e) { return String(e.id) === String(a.targetId) && e.health > 0; })[0];
        if (target) E.helpers.damageEnemy(state, target, 1);
      });
    });
  }

  E.canPlayEvent = function (state, inv, card, source) {
    var req = card && card.officialScript && card.officialScript.requires;
    if (!req) return true;
    if (req.kind === 'never') return false;
    if (req.kind === 'attackFailedReaction') return false;
    if (req.kind === 'encounterReaction' || req.kind === 'encounterPreDraw') return false;
    if (req.kind === 'enemyAttackBefore' || req.kind === 'enemyAttackAfter') return false;
    if (req.kind === 'damageReaction') return false;
    if (req.kind === 'zeroDifficultyAttackEvade') return false;
    if (req.kind === 'testStart' || req.kind === 'testTokenReveal' || req.kind === 'testWouldSucceed'
      || req.kind === 'testWouldFail') return false;
    if (req.kind === 'fromDiscardOnly') return source === 'discard';
    if (req.kind === 'itemInHand') {
      return String(state.inv && state.inv.id) === String(inv.id) && state.phase === 'investigation'
        && (inv.hand || []).some(function (id) { return String((P.cards[id] || {}).traits || '').indexOf('道具') >= 0; });
    }
    if (req.kind === 'factionAssetInPlay') {
      return String(state.inv && state.inv.id) === String(inv.id) && state.phase === 'investigation'
        && (inv.assets || []).some(function (id) {
          var d = P.cards[id] || {};
          return String(d.faction || d.class || '') === req.faction;
        });
    }
    if (req.kind === 'itemInDiscard') {
      return String(state.inv && state.inv.id) === String(inv.id) && state.phase === 'investigation'
        && (inv.discard || []).some(function (id) { return String((P.cards[id] || {}).traits || '').indexOf('道具') >= 0; });
    }
    if (req.kind === 'insightCondition') {
      var icRound = Number(state.round) || 1;
      var icFlags = state.flags || {};
      var icAdvance = icFlags.lastAdvance && Number(icFlags.lastAdvance.round) === icRound;
      var icMargin = icFlags.lastTestSuccess && Number(icFlags.lastTestMargin) >= 3 && Number(icFlags.lastTestRound) === icRound;
      return !!(icAdvance || icMargin) && Number(icFlags.insightUsedRound) !== icRound;
    }
    if (req.kind === 'assetActionYourTurn') {
      if (!(String(state.inv && state.inv.id) === String(inv.id) && state.phase === 'investigation')) return false;
      return (inv.assetInstances || []).some(function (x) {
        var d = E.CARDS[x.id] || P.cards[x.id] || {};
        return !!d.actionEffect && !x.exhausted && !(Number(x.usesMax) > 0 && Number(x.uses) <= 0);
      });
    }
    if (req.kind === 'assetActionAvailable') {
      return (inv.assetInstances || []).some(function (x) {
        var d = E.CARDS[x.id] || P.cards[x.id] || {};
        return !!d.actionEffect && !x.exhausted && !(Number(x.usesMax) > 0 && Number(x.uses) <= 0);
      });
    }
    if (req.kind === 'doomAssetTest') {
      if (!state.testFlow || state.testFlow.step === 'done') return false;
      return (inv.assetInstances || []).some(function (x) { return Number(x.doom) > 0; });
    }
    if (req.kind === 'nonEliteDefeatedHere') {
      var ndEnemy = state.flags && state.flags.lastDefeatedEnemy;
      return !!(ndEnemy && !ndEnemy.elite && String(ndEnemy.location) === String(inv.location));
    }
    if (req.kind === 'canResign') {
      var rsScn = E.SCENARIOS[state.scenario] || {};
      return !!(rsScn.resignAt && rsScn.resignAt.indexOf(inv.location) >= 0);
    }
    if (req.kind === 'failedInvestigationBy') {
      var ft = state.lastTest;
      return !!(ft && ft.success === false && String(ft.stat) === 'int' && Number(ft.by || 0) <= (Number(req.n) || 3));
    }
    if (req.kind === 'teamEventOnce') return !((state.eventAssets || []).some(function (x) { return String(x.cardId) === String(req.cardId); }));
    if (req.kind === 'cluesAtLeast') return (Number(inv && inv.clues) || 0) >= (Number(req.n) || 1);
    if (req.kind === 'controlsAsset') {
      return (inv && inv.assetInstances || []).some(function (a) { return String(a.id) === String(req.cardId); })
        || (inv && inv.assets || []).some(function (x) { return String(x) === String(req.cardId); });
    }
    if (req.kind === 'trickItemYourTurn') {
      if (!(String(state.inv && state.inv.id) === String(inv.id) && state.phase === 'investigation')) return false;
      return (inv.hand || []).some(function (id) {
        var d = E.CARDS[id] || P.cards[id] || {};
        return d.type === 'asset' && String(d.traits || '').indexOf('道具') >= 0
          && Math.max(0, (Number(d.cost) || 0) - 2) <= (Number(inv.resources) || 0);
      });
    }
    if (req.kind === 'trickItemTarget') {
      return (inv.hand || []).some(function (id) {
        var d = E.CARDS[id] || P.cards[id] || {};
        return d.type === 'asset' && String(d.traits || '').indexOf('道具') >= 0
          && Math.max(0, (Number(d.cost) || 0) - 2) <= (Number(inv.resources) || 0);
      });
    }
    if (req.kind === 'callTruthTarget') {
      var ctEngaged = (state.enemies || []).some(function (e) { return e.health > 0 && e.location === inv.location && (e.engaged || (e.engagedWith || []).indexOf(inv.id) >= 0); });
      if (ctEngaged) return false;
      return Object.keys(state.locations || {}).some(function (lid) {
        var l = state.locations[lid];
        return l && lid !== inv.location && !l.revealed && E.helpers.nextStepToward(state, inv.location, lid);
      });
    }
    if (req.kind === 'deckTop6') {
      if (((state.encounter && state.encounter.deck) || []).length >= 6) return true;
      return (state.players || []).some(function (pl) { return !pl.defeated && (pl.deck || []).length >= 6; });
    }
    if (req.kind === 'enemyElsewhere') {
      return (state.enemies || []).some(function (e) { return e.health > 0 && e.location && e.location !== inv.location; });
    }
    if (req.kind === 'enemyAtLocation') {
      return (state.enemies || []).some(function (e) { return e.location === inv.location && e.health > 0; });
    }
    if (req.kind === 'customCheckAvailable') return (Number(inv.customChecked) || 0) === 0 && (Number(inv.actions) || 0) >= 1;
    if (req.kind === 'revealedLocation') {
      return Object.keys(state.locations || {}).some(function (id) { return state.locations[id].revealed && id !== inv.location; });
    }
    if (req.kind === 'onlyCardAndOneResource') {
      return (Number(inv.resources) || 0) === 1 && (inv.hand || []).length === 1 && String((inv.hand || [])[0]) === String(req.cardId);
    }
    if (req.kind === 'insightInAnyDiscard') {
      if (!(String(state.inv && state.inv.id) === String(inv.id) && state.phase === 'investigation')) return false;
      return (state.players || []).some(function (p) {
        return (p.discard || []).some(function (id) {
          var d = E.CARDS[id] || P.cards[id] || {};
          return d.type === 'event' && /洞察/.test(String(d.traits || ''))
            && (Number(inv.resources) || 0) >= (Number(d.cost) || 0);
        });
      });
    }
    if (req.kind === 'bookSpellPower') {
      if (!(String(state.inv && state.inv.id) === String(inv.id) && state.phase === 'investigation')) return false;
      var bspHas = (inv.assetInstances || []).some(function (x) {
        var d = E.CARDS[x.id] || P.cards[x.id] || {};
        return !!d.actionEffect && /书籍|法术/.test(String(d.traits || ''));
      });
      if (bspHas) return true;
      return (inv.hand || []).some(function (id) {
        var d = E.CARDS[id] || P.cards[id] || {};
        return d.type === 'asset' && !!d.actionEffect && /书籍|法术/.test(String(d.traits || ''));
      });
    }
    if (req.kind === 'metamorphAvailable') {
      if (state.metamorphosisUsed || inv.metamorphosisUsed) return false;
      return (E.INVESTIGATORS || []).some(function (d) { return String(d.id) !== String(inv.baseInvestigatorId || inv.id); });
    }
    if (req.kind === 'spellAssetOrDiscard') {
      var spPool = (inv.hand || []).concat(inv.discard || []).some(function (id) {
        var d = E.CARDS[id] || P.cards[id] || {};
        return d.type === 'asset' && /法术|仪式/.test(String(d.traits || ''));
      });
      return spPool;
    }
    if (req.kind === 'handAtLeast') return (inv.hand || []).length >= (Number(req.n) || 1);
    if (req.kind === 'handItemForSkill') {
      var hiHand = (inv.hand || []).some(function (cid) {
        var d = E.CARDS[cid] || P.cards[cid] || {};
        return d.type === 'asset' && /道具/.test(String(d.traits || '')) && /Hand|手/.test(String(d.slot || ''));
      });
      if (hiHand) return true;
      return (inv.assetInstances || []).some(function (inst) {
        var d = E.CARDS[inst.id] || P.cards[inst.id] || {};
        return d.type === 'asset' && /道具/.test(String(d.traits || '')) && /Hand|手/.test(String(d.slot || ''));
      });
    }
    if (req.kind === 'encounterEnemyTop9') {
      var eeDeck = (state.encounter && state.encounter.deck) || [];
      return eeDeck.slice(-9).some(function (c) { return c && c.type === 'enemy'; });
    }
    if (req.kind === 'discardToolAction') {
      return (inv.discard || []).some(function (cid) {
        var d = E.CARDS[cid] || P.cards[cid] || {};
        return d.type === 'asset' && d.actionEffect && /工具|武器/.test(String(d.traits || ''));
      });
    }
    if (req.kind === 'toolActionTarget') {
      return (inv.assetInstances || []).some(function (x) {
        var d = E.CARDS[x.id] || P.cards[x.id] || {};
        return d.actionEffect && (/工具|武器/.test(String(d.traits || ''))) && !x.exhausted && !(x.usesMax > 0 && x.uses <= 0);
      });
    }
    if (req.kind === 'mirrorTarget') {
      return (inv.hand || []).some(function (id) {
        var d = E.CARDS[id] || P.cards[id] || {};
        return d.type === 'asset' && (/法术|守护/.test(String(d.traits || '')));
      });
    }
    if (req.kind === 'nonEliteWithin2') {
      var nwReach = {};
      nwReach[inv.location] = 0;
      var nwFront = [inv.location];
      for (var nwI = 1; nwI <= 2; nwI++) {
        var nwNext = [];
        nwFront.forEach(function (locId) {
          ((state.locations[locId] || {}).links || []).forEach(function (l) {
            if (!state.locations[l] || nwReach[l] != null) return;
            nwReach[l] = nwI;
            nwNext.push(l);
          });
        });
        nwFront = nwNext;
      }
      return (state.enemies || []).some(function (e) { return !isEliteEnemy(e) && nwReach[e.location] != null; });
    }
    if (req.kind === 'shortcutTarget') {
      if (!(String(state.inv && state.inv.id) === String(inv.id) && state.phase === 'investigation')) return false;
      var scLinksReq = ((state.locations[inv.location] || {}).links || []).filter(function (l) { return state.locations[l]; });
      return scLinksReq.length > 0 && (state.players || []).some(function (pl) { return pl && !pl.defeated && !pl.resigned && pl.location === inv.location; });
    }
    if (req.kind === 'nonEliteAtRevealed') {
      return (state.enemies || []).some(function (e) {
        return !isEliteEnemy(e) && state.locations[e.location] && state.locations[e.location].revealed;
      });
    }
    if (req.kind === 'nonEliteAtLocation') {
      return E.helpers.enemiesAt(state, inv.location).some(function (e) { return !isEliteEnemy(e); });
    }
    if (req.kind === 'nonEliteNearby') {
      var nbLocs = [inv.location].concat(((state.locations[inv.location] || {}).links) || []);
      return (state.enemies || []).some(function (e) { return !isEliteEnemy(e) && nbLocs.indexOf(e.location) >= 0; });
    }
    if (req.kind === 'deckHasCards') {
      return ((inv.deck || []).length + (inv.discard || []).length) > 0;
    }
    if (req.kind === 'clueHealTarget') {
      if (!(Number(inv.clues) > 0)) return false;
      return (state.players || []).some(function (pl) {
        return pl && !pl.defeated && !pl.resigned && pl.location === inv.location && (
          Number(pl.horror) > 0 ||
          (pl.assetInstances || []).some(function (a) {
            var def = E.CARDS[a.id] || a;
            var tr = Array.isArray(def.traits) ? def.traits : String(def.traits || a.traits || '');
            return String(tr.join ? tr.join(',') : tr).indexOf('恐怖') >= 0;
          })
        );
      });
    }
    if (req.kind === 'damageHorrorSoak') {
      if (!((Number(inv.damage) || 0) + (Number(inv.horror) || 0) > 0)) return false;
      return (state.players || []).some(function (pl) { return pl && !pl.defeated && !pl.resigned && pl.location === inv.location && (pl.soakAssets || []).some(function (a) { return Number(a.health) > 0 || Number(a.sanity) > 0; }); });
    }
    if (req.kind === 'lastClueHere') return !!(state.flags && state.flags.lastClueLocation === inv.location);
    if (req.kind === 'blessAtLeast10') {
      return (state.chaos || []).filter(function (t) { return String(t) === 'bless'; }).length >= 10;
    }
    if (req.kind === 'firearmWithAmmo') {
      return (inv && inv.assetInstances || []).some(function (a) {
        var d = E.CARDS[a.id] || a;
        var tr = (d.traits || a.traits || []);
        var trText = Array.isArray(tr) ? tr.join(',') : String(tr);
        return trText.indexOf('枪械') >= 0 && Number(a.ammo != null ? a.ammo : a.uses) > 0;
      });
    }
    if (req.kind === 'assetWithUses') {
      return (inv && inv.assetInstances || []).some(function (a) {
        var d = E.CARDS[a.id] || a;
        return Number(d.usesMax || d.uses || a.usesMax || a.uses) > 0;
      });
    }
    if (req.kind === 'negotiated') return !!(state.flags && state.flags.negotiated);
    if (req.kind === 'otherInvestigatorHere') {
      return (state.players || []).some(function (p) {
        return p && !p.defeated && !p.resigned && String(p.id) !== String((inv && inv.id) || '')
          && p.location === (inv && inv.location) && (!req.notActed || !p.turnDone);
      });
    }
    if (req.kind === 'defeatedMonster') {
      var dmE = state.flags && state.flags.lastDefeatedEnemy;
      return !!(dmE && String((dmE.traits || []).join ? dmE.traits.join(',') : (dmE.traits || '')).indexOf('怪物') >= 0);
    }
    if (req.kind === 'failedEvade') {
      var t = state.lastTest;
      if (!t || t.success || !t.evade || String(t.inv) !== String(inv.id)) return false;
      if (Number(t.by) > Number(req.margin)) return false;
      if (t.evadeEnemyId) {
        var e = (state.enemies || []).filter(function (x) { return String(x.id) === String(t.evadeEnemyId); })[0];
        if (e && isEliteEnemy(e)) return false;
      }
      return true;
    }
    if (req.kind === 'yourTurn') return String(state.inv && state.inv.id) === String(inv.id) && state.phase === 'investigation';
    if (req.kind === 'allyInHandYourTurn') {
      if (String(state.inv && state.inv.id) !== String(inv.id) || state.phase !== 'investigation') return false;
      return (inv.hand || []).some(function (id) {
        var def = P.cards[id] || {};
        return def.type === 'asset' && String(def.traits || '').indexOf('盟友') >= 0;
      });
    }
    if (req.kind === 'defeatedHealthThisTurn') {
      return String(state.inv && state.inv.id) === String(inv.id) && state.phase === 'investigation'
        && (Number(state.flags && state.flags.defeatedHealthThisTurn) || 0) >= (Number(req.amount) || 6);
    }
    if (req.kind === 'lastTestFailed') {
      return !!(state.lastTest && state.flags && state.flags.lastTestSuccess === false);
    }
    if (req.kind === 'mythosPhase') return state.phase === 'mythos';
    if (req.kind === 'evadedEnemy') {
      var ee = state.flags && state.flags.lastEvadedEnemy;
      if (!ee) return false;
      return !isEliteEnemy(ee);
    }
    if (req.kind === 'defeatedEnemy') {
      var de = state.flags && state.flags.lastDefeatedEnemy;
      return !!de;
    }
    if (req.kind === 'agendaThreshold') {
      return !!(state.agenda && (Number(state.agenda.doom) || 0) >= (Number(state.agenda.max) || 0));
    }
    if (req.kind === 'sanityAtLeast') {
      var san = Number(inv.maxSanity != null ? inv.maxSanity : inv.sanity) || 0;
      return san - (Number(inv.horror) || 0) >= (Number(req.n) || 0);
    }
    if (req.kind === 'locationCluesAtLeast') {
      var loc = (state.locations || {})[inv.location];
      return !!(loc && (Number(loc.clues) || 0) >= (Number(req.n) || 1));
    }
    if (req.kind === 'engagedNonElite') {
      var engaged = (state.enemies || []).filter(function (e) {
        return e.location === inv.location && e.health > 0
          && (e.engagedWith || []).some(function (id) { return String(id) === String(inv.id); });
      })[0];
      return !!engaged && !isEliteEnemy(engaged);
    }
    return true;
  };

  E.getEventTargets = function (state, inv, cardId) {
    var card = P.cards[cardId];
    var script = card && card.officialScript;
    if (!script) return null;
    var H = E.helpers;
    var options = [];
    if (script.action && !(script.mods && script.mods.allTargets)) {
      var mode = script.mods && script.mods.targetMode;
      var ids = [];
      if (mode === 'connection') {
        var here = state.locations[inv.location] || {};
        (here.links || []).forEach(function (id) { ids.push(id); });
      } else if (mode === 'nearby') {
        ids.push(inv.location);
        var hereNear = state.locations[inv.location] || {};
        (hereNear.links || []).forEach(function (id) { ids.push(id); });
      } else if (mode === 'within2') {
        ids = locationsWithin(state, inv.location, 2);
      } else if (mode === 'anyRevealed') {
        Object.keys(state.locations).forEach(function (id) {
          var l = state.locations[id];
          if (l && l.revealed && l.inPlay !== false) ids.push(id);
        });
      } else {
        ids = [inv.location];
      }
      ids.forEach(function (id) {
        (H.enemiesAt(state, id) || []).forEach(function (e) {
          options.push({ id: e.id, name: e.name, sub: (state.locations[id] && state.locations[id].name) || id, health: e.health, engaged: !!e.engaged });
        });
      });
      return { kind: 'enemy', options: options };
    }
    var enemyOp = (script.ops || []).filter(function (op) {
      return op.k === 'pullEnemy' || op.k === 'swapWithEnemy' || op.k === 'weakenEnemy' || op.k === 'enemyToEncounter'
        || op.k === 'trackEnemy' || op.k === 'negotiateEnemy' || op.k === 'moveBodyToEnemy';
    })[0];
    if (enemyOp) {
      var eids = [];
      if (enemyOp.k === 'trackEnemy') {
        Object.keys(state.locations).forEach(function (id) {
          if (id !== inv.location) eids.push(id);
        });
      } else if (enemyOp.k === 'swapWithEnemy' && enemyOp.mode === 'nearby2') {
        eids = locationsWithin(state, inv.location, 2);
      } else if (enemyOp.k === 'swapWithEnemy' || enemyOp.k === 'enemyToEncounter') {
        Object.keys(state.locations).forEach(function (id) {
          var l = state.locations[id];
          if (l && l.revealed && l.inPlay !== false) eids.push(id);
        });
      } else {
        eids.push(inv.location);
        var herePull = state.locations[inv.location] || {};
        (herePull.links || []).forEach(function (id) { eids.push(id); });
      }
      eids.forEach(function (id) {
        (H.enemiesAt(state, id) || []).forEach(function (e) {
          if (isEliteEnemy(e) && enemyOp.k !== 'weakenEnemy') return;
          options.push({ id: e.id, name: e.name, sub: (state.locations[id] && state.locations[id].name) || id, health: e.health, engaged: !!e.engaged });
        });
      });
      return { kind: 'enemy', options: options };
    }
    var areaOp = (script.ops || []).filter(function (op) { return op.k === 'damageArea' || op.k === 'setAsideNonElite'; })[0];
    if (areaOp) {
      if (areaOp.k === 'setAsideNonElite') {
        Object.keys(state.locations || {}).forEach(function (id) {
          var l = state.locations[id];
          if (!l || l.revealed === false || l.inPlay === false) return;
          options.push({ id: id, name: l.name || id, sub: id === inv.location ? '所在地点' : '已揭示地点' });
        });
        return { kind: 'location', options: options };
      }
      var areaIds = [inv.location].concat(((state.locations[inv.location] || {}).links || []));
      areaIds.forEach(function (id) {
        var l = state.locations[id] || {};
        options.push({ id: id, name: l.name || id, sub: id === inv.location ? '所在地点' : '连接地点' });
      });
      return { kind: 'location', options: options };
    }
    if (cardId === '11096') {
      (state.players || []).forEach(function (p) {
        if (p.defeated || p.resigned || p.location !== inv.location) return;
        options.push({ id: p.id, name: p.name || p.id, sub: '所在地点 · 调查员' });
      });
      return { kind: 'investigator', options: options };
    }
    var invOps = (script.ops || []).filter(function (op) {
      return op.k === 'targetInvestigatorDraw' || op.k === 'targetInvestigatorHeal'
        || op.k === 'targetTopDraw' || op.k === 'targetGuidance' || op.k === 'targetPlayAlly'
        || op.k === 'targetSearchTop'
        || op.k === 'targetSearchAsset' || op.k === 'healByClues'
        || (op.k === 'nextTestBonus' && op.target === 'investigator');
    });
    if (invOps.length) {
      (state.players || []).forEach(function (p) {
        if (p.defeated || p.resigned) return;
        if (p.location !== inv.location) return;
        options.push({ id: p.id, name: p.name || p.id, sub: '所在地点 · 调查员' });
      });
      return { kind: 'investigator', options: options };
    }
    var playEntry = (script.ops || []).filter(function (op) { return op.k === 'playAsset' && (op.source || 'hand') === 'hand'; })[0];
    if (playEntry) {
      var pTags = playEntry.trait ? [playEntry.trait] : [];
      (inv.hand || []).forEach(function (id) {
        var def = P.cards[id] || {};
        if (playEntry.cardName && def.name !== playEntry.cardName) return;
        if (pTags.length && String(def.traits || '').indexOf(pTags[0]) < 0) return;
        if (def.type !== 'asset') return;
        options.push({ id: id, name: def.name || id, sub: '手牌 · 费用 ' + (def.cost == null ? '-' : def.cost) });
      });
      return { kind: 'assetHand', options: options };
    }
    var hasUses = false;
    (script.ops || []).forEach(function (op) {
      if (op.k === 'uses') hasUses = true;
      if (op.branch) {
        (op.branch.symbol || []).concat(op.branch.other || []).forEach(function (x) { if (x.k === 'uses') hasUses = true; });
      }
    });
    if (hasUses) {
      var useTags = [];
      var tagRe = /\[\[([^\]]+)\]\]/g;
      var tagHit;
      while ((tagHit = tagRe.exec(String(card.text || '')))) useTags.push(tagHit[1]);
      var useOwners = (state.players || [inv]).filter(function (p) { return !p.defeated && p.location === inv.location; });
      if (!useOwners.length) useOwners = [inv];
      useOwners.forEach(function (owner) {
        (owner.assets || []).forEach(function (id) {
          var c = P.cards[id] || {};
          var inst = (owner.assetInstances || []).filter(function (x) { return String(x.id) === String(id); })[0] || {};
          var uName = String(inst.usesName || c.usesName || '');
          if (useTags.length && !useTags.some(function (tag) { return String(c.traits || '').indexOf(tag) >= 0 || uName.indexOf(tag) >= 0; })) return;
          if (Number(inst.usesMax) <= 0) return;
          var key = String(owner.id) === String(inv.id) ? id : owner.id + '@' + id;
          options.push({ id: key, name: c.name || id, sub: '支援 · ' + uName + (owner.id === inv.id ? '' : ' · ' + owner.name) });
        });
      });
      return { kind: 'asset', options: options };
    }
    var attach = (script.ops || []).filter(function (op) { return op.k === 'attach'; })[0];
    if (!attach) return null;
    if (attach.target === 'enemy') {
      (H.enemiesAt(state, inv.location) || []).forEach(function (e) {
        options.push({ id: e.id, name: e.name, sub: (state.locations[inv.location] && state.locations[inv.location].name) || inv.location, health: e.health, engaged: !!e.engaged });
      });
      return { kind: 'enemy', options: options };
    }
    if (attach.target === 'asset') {
      var assetTags = attachAssetTags(card);
      (inv.assets || []).filter(function (id) { return assetMatchesTags(id, assetTags); }).forEach(function (id) {
        var c = P.cards[id] || {};
        options.push({ id: id, name: c.name || id, sub: '支援' });
      });
      return { kind: 'asset', options: options };
    }
    if (attach.target === 'location') {
      var loc = (state.locations && state.locations[inv.location]) || {};
      options.push({ id: inv.location, name: loc.name || inv.location, sub: '所在地点' });
      return { kind: 'location', options: options };
    }
    return null;
  };

  var audit = { total: 0, scripted: 0, compiled: 0, tested: 0, actions: 0, fallback: 0, batches: {} };
  Object.keys(P.cards).forEach(function (id) {
    var c = P.cards[id];
    if (!c || c.type !== 'event') return;
    audit.total++;
    if (!c.effect || c.effect === 'officialText' || c.effect === 'officialScript') {
      var script = compile(c.text, c.id);
      if (id === '10010') {
        script = { batch: '附属', ops: [{ k: 'attach', target: 'enemy' }], partial: false, requires: { kind: 'yourTurn' } };
      }
      if (id === '60114' && script) {
        script.partial = false;
        script.requires = { kind: 'nonEliteNearby' };
      }
      if (script) {
        c.officialScript = script;
        c.effect = 'officialScript';
        audit.scripted++;
        audit.batches[script.batch] = (audit.batches[script.batch] || 0) + 1;
        if (script.action) audit.actions++;
        else if (script.test) audit.tested++;
        if (script.manual) audit.fallback++;
        else audit.compiled++;
      } else {
        c.effect = 'officialText';
        audit.fallback++;
      }
    }
  });
  audit.manual = audit.fallback;
  E.registerAction('charm', function (state, action, inv, rng) {
    var att = (state.attachments || []).filter(function (a) { return String(a.cardId) === '10010'; })[0];
    var enemy = att && (state.enemies || []).filter(function (e) { return String(e.id) === String(att.targetId) && e.health > 0; })[0];
    if (!att || !enemy) return { ok: false, msg: '场上没有哄骗或所附敌人已离场' };
    if (Number(inv.actions) < 1) return { ok: false, msg: '行动点不够' };
    inv.actions = Number(inv.actions) - 1;
    var loc = state.locations[enemy.location] || {};
    var links = (loc.links || []).filter(function (l) { return state.locations[l] && state.locations[l].revealed; });
    var opts = [];
    if (links.length) opts.push({ key: 'charm:move', label: '移动到已揭示的连接地点' });
    opts.push({ key: 'charm:investigate', label: '在敌人地点调查' });
    opts.push({ key: 'charm:evade', label: '在敌人地点躲避' });
    openPending(state, inv, '10010', '哄骗', '选择谈判方式。', opts, { step: 'charmAction', enemyId: enemy.id });
    return { ok: true };
  });

  function takeCluesFrom(state, inv, n, loc) {
    var want = Math.max(0, Number(n) || 0);
    var got = 0;
    for (var i = 0; i < want; i++) {
      if (!loc || Number(loc.clues) <= 0) break;
      loc.clues = Number(loc.clues) - 1;
      loc._allowInvestigateClue = true;
      H.gainClues(state, inv, 1, loc);
      loc._allowInvestigateClue = false;
      got += 1;
    }
    return got;
  }

  E.registerAssetEffect('chemKit', function (state, inv, card, inst, rng) {
    var loc = state.locations[inv.location] || {};
    var diff = Number(loc.shroud) || 2;
    var success = H.runTest(state, 'int', diff, rng, { investigate: true });
    var lt = state.lastTest || {};
    var margin = success ? (Number(lt.total) - diff) : (diff - Number(lt.total));
    if (success) takeCluesFrom(state, inv, 1, loc);
    if (!success && margin === 2) {
      var idx = (inv.assetInstances || []).indexOf(inst);
      if (idx >= 0) inv.assetInstances.splice(idx, 1);
      inv.assets = (inv.assets || []).filter(function (x) { return String(x) !== String(card.id); });
      inv.discard.push(card.id);
      H.log(state, card.name + '：检定失败且低于难度 2 点，弃掉 ' + card.name);
    } else if (success && margin === 0) {
      inv.resources = (Number(inv.resources) || 0) + 2;
      H.log(state, card.name + '：检定成功且等于难度，获得 2 资源');
    } else if (success && margin === 2) {
      H.drawCards(state, inv, 1, rng);
      H.log(state, card.name + '：检定成功且超过难度 2 点，抽 1 张牌');
    } else if (success && margin >= 4) {
      takeCluesFrom(state, inv, 1, loc);
      H.log(state, card.name + '：检定成功且超过难度 4 点，额外发现 1 个线索');
    }
  });

  E.registerAssetEffect('microscope', function (state, inv, card, inst, rng) {
    var loc = state.locations[inv.location] || {};
    var evidence = Number(inst.uses) || 0;
    var diff = Number(loc.shroud) || 2;
    var success = H.runTest(state, 'int', diff, rng, { bonus: Math.min(3, evidence), investigate: true });
    if (!success) return;
    takeCluesFrom(state, inv, 1, loc);
    var spend = Math.min(2, evidence, Number(loc.clues) || 0);
    if (spend > 0) {
      inst.uses = evidence - spend;
      takeCluesFrom(state, inv, spend, loc);
      H.log(state, card.name + '：花费 ' + spend + ' 个证据，额外发现 ' + spend + ' 个线索');
    }
  });

  E.registerHook('enemyWouldReady', function (state, req) {
    if (!req || !req.enemy || !req.enemy.skipReadyNext) return;
    req.enemy.skipReadyNext = false;
    req.blocked = true;
    H.log(state, req.enemy.name + '：本个补给阶段不重整');
  });

  if (P.cards['51009']) {
    P.cards['51009'].officialScript = { batch: '反应', ops: [{ k: 'reactionOnly' }], partial: false, requires: { kind: 'attackFailedReaction' } };
  }

  E.runOps = runOps;
  var ENC_POST = { kind: 'encounterReaction' };
  if (P.cards['02307']) {
    P.cards['02307'].officialScript = { batch: '反应', ops: [{ k: 'cancelEncounter' }, { k: 'self', what: 'horror', n: 1 }], partial: false, requires: ENC_POST };
  }
  if (P.cards['03270']) {
    P.cards['03270'].officialScript = { batch: '反应', ops: [{ k: 'cancelEncounter' }, { k: 'self', what: 'horror', n: 1 }], partial: false, requires: { kind: 'encounterReaction', scope: 'any' } };
  }
  if (P.cards['03150']) {
    P.cards['03150'].officialScript = { batch: '反应', ops: [{ k: 'placeOwnClue', n: 1 }, { k: 'cancelEncounter' }], partial: false, requires: ENC_POST };
  }
  if (P.cards['03156']) {
    P.cards['03156'].officialScript = { batch: '反应', ops: [{ k: 'cancelEncounter' }, { k: 'banishSelf' }], partial: false, requires: ENC_POST };
  }
  if (P.cards['03263']) {
    P.cards['03263'].officialScript = { batch: '反应', ops: [{ k: 'searchEncounter', n: 9, engage: true }], partial: false, requires: { kind: 'encounterPreDraw' } };
  }
  if (P.cards['05014']) {
    P.cards['05014'].officialScript = { batch: '反应', ops: [{ k: 'cancelEncounterShuffle' }], partial: false, requires: { kind: 'encounterReaction', scope: 'anyAtLocation' } };
  }
  var ATK_BEFORE = { kind: 'enemyAttackBefore', scope: 'you' };
  var ATK_BEFORE_LOC = { kind: 'enemyAttackBefore', scope: 'location' };
  if (P.cards['60112']) {
    P.cards['60112'].officialScript = { batch: '反应', ops: [{ k: 'attackPendingEnemy' }], partial: false, requires: { kind: 'enemyAttackAfter', scope: 'you' } };
  }
  if (P.cards['60122']) {
    P.cards['60122'].officialScript = { batch: '反应', ops: [{ k: 'attackPendingEnemy', bonus: 2, damage: 1 }], partial: false, requires: ATK_BEFORE };
  }
  if (P.cards['60472']) {
    P.cards['60472'].officialScript = { batch: '反应', ops: [{ k: 'healPendingTarget', n: 2 }, { k: 'cancelAttack' }], partial: false, requires: { kind: 'enemyAttackBefore', scope: 'location', nonElite: true } };
  }
  if (P.cards['60473']) {
    P.cards['60473'].officialScript = { batch: '反应', ops: [{ k: 'redirectAttackToSelf' }, { k: 'pendingAttackBack' }], partial: false, requires: ATK_BEFORE_LOC };
  }
  if (P.cards['12026']) {
    P.cards['12026'].officialScript = { batch: '反应', ops: [{ k: 'cancelAttack' }, { k: 'damagePendingEnemy', n: 1 }], partial: false, requires: ATK_BEFORE_LOC };
  }
  if (P.cards['05315']) {
    P.cards['05315'].officialScript = { batch: '反应', ops: [{ k: 'cancelCurrentGain', n: 2 }], partial: false, requires: { kind: 'damageReaction', scope: 'you' } };
  }
  if (P.cards['11054']) {
    P.cards['11054'].officialScript = { batch: '反应', ops: [{ k: 'cancelTargetWithResources', max: 3 }], partial: false, requires: { kind: 'damageReaction', scope: 'nearby' } };
  }
  if (P.cards['11063']) {
    P.cards['11063'].officialScript = { batch: '反应', ops: [{ k: 'cancelTargetWithResources', max: 5, give: true }], partial: false, requires: { kind: 'damageReaction', scope: 'nearby' } };
  }
  if (P.cards['09105']) {
    P.cards['09105'].officialScript = { batch: '反应', ops: [{ k: 'attackSimple', auto: true }], partial: false, requires: { kind: 'zeroDifficultyAttackEvade' } };
  }
  if (P.cards['07160']) {
    P.cards['07160'].officialScript = { batch: '反应', ops: [{ k: 'testTokenManip' }], partial: false, requires: { kind: 'testTokenReveal' } };
  }
  if (P.cards['07161']) {
    P.cards['07161'].officialScript = { batch: '反应', ops: [{ k: 'testTokenManip' }], partial: false, requires: { kind: 'testStart' } };
  }
  if (P.cards['03030']) {
    P.cards['03030'].officialScript = { batch: '反应', ops: [{ k: 'nextTestBonus', value: 2 }], partial: false, requires: { kind: 'testWouldSucceed' } };
  }
  if (P.cards['60528']) {
    P.cards['60528'].officialScript = { batch: '反应', ops: [{ k: 'nextTestBonus', value: 3, target: 'investigator' }, { k: 'targetInvestigatorDraw', n: 1 }], partial: false, requires: { kind: 'testWouldFail', scope: 'anyAtLocation' } };
  }
  if (P.cards['12082']) {
    P.cards['12082'].officialScript = { batch: '反应', ops: [{ k: 'testFailToDifficulty' }], partial: false, requires: { kind: 'testWouldFail', scope: 'owner' } };
  }

  if (P.cards['09061']) {
    P.cards['09061'].officialScript = { batch: '放置/打出', ops: [{ k: 'extraActionsNow', n: 1 }, { k: 'setRoundFlag', name: 'insightUsedRound', value: 'round' }], partial: false, requires: { kind: 'insightCondition' } };
  }
  if (P.cards['09012']) {
    P.cards['09012'].officialScript = { batch: '放置/打出', ops: [{ k: 'resolveAssetAction', doomCost: 1, partner: '09013' }], partial: false, requires: { kind: 'assetActionYourTurn' } };
  }
  if (P.cards['09013']) {
    P.cards['09013'].officialScript = { batch: '放置/打出', ops: [{ k: 'addStatToTest', stat: 'will', partner: '09012' }], partial: false, requires: { kind: 'doomAssetTest' } };
  }
  if (P.cards['05012']) {
    P.cards['05012'].officialScript = { batch: '条件/选择', ops: [{ k: 'removeFromGame' }], partial: false };
  }
  if (P.cards['09069']) {
    P.cards['09069'].officialScript = { batch: '反应', ops: [{ k: 'evadeAttack' }], partial: false, requires: { kind: 'enemyAttackBefore', scope: 'you' } };
  }
  if (P.cards['07020']) {
    P.cards['07020'].officialScript = { batch: '反应', ops: [{ k: 'cancelAttackBless' }], partial: false, requires: { kind: 'enemyAttackBefore', scope: 'location' } };
  }
  if (P.cards['03106']) {
    P.cards['03106'].officialScript = { batch: '反应', ops: [{ k: 'rescueAttack', back: 1 }], partial: false, requires: { kind: 'enemyAttackBefore', scope: 'location', otherTarget: true, nonElite: true } };
  }
  if (P.cards['06234']) {
    P.cards['06234'].officialScript = { batch: '反应', ops: [{ k: 'rescueAttack', back: 1, move: true }], partial: false, requires: { kind: 'enemyAttackBefore', scope: 'locationOrConnected', otherTarget: true, nonElite: true } };
  }
  if (P.cards['60423']) {
    P.cards['60423'].officialScript = { batch: '反应', ops: [{ k: 'cancelAttackReveal', amount: 'max' }], partial: false, requires: { kind: 'enemyAttackBefore', scope: 'location' } };
  }
  if (P.cards['02153']) {
    P.cards['02153'].officialScript = { batch: '反应', ops: [{ k: 'cancelAttackReveal', amount: 'damage' }], partial: false, requires: { kind: 'enemyAttackBefore', scope: 'location' } };
  }
  if (P.cards['08079']) {
    P.cards['08079'].officialScript = { batch: '反应', ops: [{ k: 'drawFromAttack' }], partial: false, requires: { kind: 'enemyAttackAfter', scope: 'you' } };
  }
  if (P.cards['08036']) {
    P.cards['08036'].officialScript = { batch: '放置/打出', ops: [{ k: 'moveRevealedChoice' }], partial: false, requires: { kind: 'revealedLocation' } };
  }
  if (P.cards['05010']) {
    P.cards['05010'].officialScript = { batch: '条件/选择', ops: [{ k: 'placeClueHighestShroud' }], partial: false, requires: { kind: 'cluesAtLeast', n: 1 } };
  }
  if (P.cards['04306']) {
    P.cards['04306'].officialScript = { batch: '放置/打出', ops: [{ k: 'positionChoice', value: 1 }], partial: false };
  }
  if (P.cards['04266']) {
    P.cards['04266'].officialScript = { batch: '放置/打出', partial: false, action: { type: 'attack', stat: 'will' }, mods: { skill: 3, damage: 3 }, pre: [{ k: 'self', what: 'damage', n: 3 }] };
  }
  if (P.cards['09086']) {
    P.cards['09086'].officialScript = { batch: '条件/选择', ops: [{ k: 'spellSlotsRite' }], partial: false };
  }
  if (P.cards['09087']) {
    P.cards['09087'].officialScript = { batch: '放置/打出', ops: [{ k: 'damageEmptySpellSlots' }], partial: false, requires: { kind: 'nonEliteAtLocation' } };
  }
  if (P.cards['05282']) {
    P.cards['05282'].officialScript = { batch: '条件/选择', ops: [{ k: 'stealChoice' }], partial: false };
  }
  if (P.cards['10074']) {
    P.cards['10074'].officialScript = { batch: '条件/选择', ops: [{ k: 'freeformPerf' }], partial: false, requires: { kind: 'nonEliteAtLocation' } };
  }
  if (P.cards['09106']) {
    P.cards['09106'].officialScript = { batch: '条件/选择', ops: [{ k: 'chooseTwoStats' }], partial: false };
  }
  if (P.cards['09107']) {
    P.cards['09107'].officialScript = { batch: '条件/选择', ops: [{ k: 'enemyOrDisengageChoice', cardId: '09107' }], partial: false };
  }
  if (P.cards['09109']) {
    P.cards['09109'].officialScript = { batch: '条件/选择', ops: [{ k: 'actionOrLoseActionChoice', cardId: '09109' }], partial: false };
  }
  if (P.cards['09118']) {
    P.cards['09118'].officialScript = { batch: '条件/选择', ops: [{ k: 'doomChoice' }], partial: false };
  }
  if (P.cards['90009']) {
    P.cards['90009'].officialScript = { batch: '放置/打出', ops: [{ k: 'noNonEliteAttack' }], partial: false };
  }
  if (P.cards['05016']) {
    P.cards['05016'].officialScript = { batch: '放置/打出', ops: [{ k: 'readyAllEnemies' }, { k: 'evadeMayDamage' }], partial: false };
  }
  if (P.cards['05037']) {
    P.cards['05037'].officialScript = { batch: '放置/打出', ops: [{ k: 'discardForSkill', trait: '道具', stat: 'combat', damage: 1, cardId: '05037' }], partial: false, requires: { kind: 'handItemForSkill' } };
  }
  if (P.cards['09121']) {
    P.cards['09121'].officialScript = { batch: '放置/打出', ops: [{ k: 'customCheck' }], partial: false, requires: { kind: 'customCheckAvailable' } };
  }
  if (P.cards['09095']) {
    P.cards['09095'].officialScript = { batch: '放置/打出', ops: [{ k: 'playSpellChoice' }], partial: false, requires: { kind: 'spellAssetOrDiscard' } };
  }
  if (P.cards['09125']) {
    P.cards['09125'].officialScript = { batch: '放置/打出', ops: [{ k: 'turnEndPenalty', what: 'horror' }], partial: false, requires: { kind: 'handAtLeast', n: 5 } };
  }
  if (P.cards['09126']) {
    P.cards['09126'].officialScript = { batch: '放置/打出', ops: [{ k: 'turnEndPenalty', what: 'damage' }], partial: false };
  }
  if (P.cards['09128']) {
    P.cards['09128'].officialScript = { batch: '放置/打出', ops: [{ k: 'handCondition' }], partial: false, requires: { kind: 'onlyCardAndOneResource', cardId: '09128' } };
  }
  if (P.cards['04234']) {
    P.cards['04234'].officialScript = { batch: '条件/选择', ops: [{ k: 'sacrificeFactionAsset', faction: 'mystic' }], partial: false, requires: { kind: 'factionAssetInPlay', faction: 'mystic' } };
  }
  if (P.cards['09116']) {
    P.cards['09116'].officialScript = { batch: '条件/选择', ops: [{ k: 'recycleItem' }], partial: false, requires: { kind: 'itemInDiscard' } };
  }
  if (P.cards['06160']) {
    P.cards['06160'].officialScript = { batch: '放置/打出', ops: [{ k: 'addVictory' }, { k: 'endTurn' }], partial: false, requires: { kind: 'defeatedHealthThisTurn', amount: 6 } };
  }
  if (P.cards['07010']) {
    P.cards['07010'].officialScript = { batch: '放置/打出', ops: [{ k: 'disengageAll' }, { k: 'noEngageNoDamage' }], partial: false, requires: { kind: 'yourTurn' } };
  }
  if (P.cards['04200']) {
    P.cards['04200'].officialScript = { batch: '放置/打出', ops: [{ k: 'retryTest', bonus: 2 }], partial: false, requires: { kind: 'lastTestFailed' } };
  }
  if (P.cards['09053']) {
    P.cards['09053'].officialScript = { batch: '放置/打出', ops: [{ k: 'targetGuidance', statBonus: 1, actions: 1, requireNotActed: true }], partial: false, requires: { kind: 'otherInvestigatorHere', notActed: true } };
  }
  if (P.cards['09066']) {
    P.cards['09066'].officialScript = { batch: '放置/打出', ops: [{ k: 'playTempAsset', traits: ['盟友'], free: true }], partial: false, requires: { kind: 'allyInHandYourTurn' } };
  }
  if (P.cards['03029']) {
    P.cards['03029'].officialScript = { batch: '放置/打出', ops: [{ k: 'playTempAsset', traits: ['道具'], free: true }], partial: false, requires: { kind: 'itemInHand' } };
  }
  if (P.cards['04034']) {
    P.cards['04034'].officialScript = { batch: '放置/打出', ops: [{ k: 'enemyToEncounter', where: 'top' }], partial: false, requires: { kind: 'failedEvade', margin: 2 } };
  }
  if (P.cards['03016']) {
    P.cards['03016'].officialScript = { batch: '反应', ops: [{ k: 'addVictory', enemy: true }], partial: false, requires: { kind: 'nonEliteDefeatedHere' } };
  }
  if (P.cards['02151']) {
    P.cards['02151'].officialScript = { batch: '放置/打出', ops: [{ k: 'resign' }], partial: false, requires: { kind: 'canResign' } };
  }
  E.registerHook('turnEnd', function (state, ctx) {
    var teInv2 = ctx && ctx.inv;
    if (!teInv2) return;
    if (state.tmpShroud && String(state.tmpShroud.invId) === String(teInv2.id)) {
      var tsLoc = state.locations[state.tmpShroud.locId];
      if (tsLoc) tsLoc.shroud = (Number(tsLoc.shroud) || 0) + (Number(state.tmpShroud.value) || 0);
      state.tmpShroud = null;
    }
    var tep = state.flags && state.flags.turnEndPenalty;
    if (tep && String(tep.invId) === String(teInv2.id) && (teInv2.hand || []).indexOf(tep.cardId) >= 0) {
      if (tep.what === 'horror') E.helpers.takeHorror(state, teInv2, 1, { direct: true });
      else E.helpers.takeDamage(state, teInv2, 1, { direct: true });
      E.helpers.log(state, '回合结束：卡牌仍在手牌，承受 1 点' + (tep.what === 'horror' ? '恐惧' : '伤害'));
      state.flags.turnEndPenalty = null;
    }
  });
  E.registerHook('turnEnd', function (state, ctx) {
    var teInv = ctx && ctx.inv;
    if (!teInv) return;
    var teTemp = state.tempAssetsRound || [];
    teTemp.filter(function (x) { return String(x.ownerId) === String(teInv.id); }).forEach(function (x) {
      var teIx = (teInv.assetInstances || []).findIndex(function (a) { return String(a.id) === String(x.id); });
      if (teIx >= 0) {
        teInv.assetInstances.splice(teIx, 1);
        if (Array.isArray(teInv.assets)) {
          var teA = teInv.assets.indexOf(x.id);
          if (teA >= 0) teInv.assets.splice(teA, 1);
        }
        teInv.hand.push(x.id);
        E.helpers.log(state, '障眼戏法：' + ((P.cards[x.id] || {}).name || x.id) + ' 返回手牌');
      }
    });
    state.tempAssetsRound = teTemp.filter(function (x) { return String(x.ownerId) !== String(teInv.id); });
    var tePen = state.flags && state.flags.turnEndPenalty;
    if (tePen && String(tePen.invId) === String(teInv.id) && (teInv.hand || []).indexOf(tePen.cardId) >= 0) {
      if (tePen.what === 'damage') E.helpers.takeDamage(state, teInv, 1);
      else E.helpers.takeHorror(state, teInv, 1);
      E.helpers.log(state, ((P.cards[tePen.cardId] || {}).name || tePen.cardId) + '：回合结束时仍在手牌，揭示并承受 1 点' + (tePen.what === 'damage' ? '伤害' : '恐惧'));
      state.flags.turnEndPenalty = null;
    }
  });

  E.registerHook('phaseStarted', function (state, ctx) {
    if (!ctx || ctx.phase !== 'investigation') return;
    if (!state.blackMarket || !state.blackMarket.length) return;
    if ((Number(state.round) || 1) < (Number(state.blackMarketCleanupRound) || 0)) return;
    state.blackMarket.forEach(function (bm) {
      var bmOwner = (state.players || []).filter(function (p) { return String(p.id) === String(bm.ownerId); })[0];
      if (!bmOwner) return;
      bmOwner.deck.push(bm.id);
      for (var bi = bmOwner.deck.length - 1; bi > 0; bi--) {
        var bj = Math.floor(Math.random() * (bi + 1));
        var bt = bmOwner.deck[bi]; bmOwner.deck[bi] = bmOwner.deck[bj]; bmOwner.deck[bj] = bt;
      }
    });
    E.helpers.log(state, '黑市：' + state.blackMarket.length + ' 张场外卡牌洗回各自牌库');
    state.blackMarket = [];
    state.blackMarketCleanupRound = null;
  });

  E.registerHook('gameEnded', function (state) {
    (state.players || []).forEach(function (p) {
      if ((p.hand || []).indexOf('05012') >= 0) {
        p.traumaMental = (Number(p.traumaMental) || 0) + 1;
        E.helpers.log(state, '秘社“债务”：' + p.name + ' 游戏结束时仍在手牌，承受 1 点精神创伤');
      }
    });
  });

  function b15RunOp(state, inv, op, card, rng) {
    var H = E.helpers;
    var k = String(op.k || '').replace('b15:', '');
    if (k === 'investigateMinus1') {
      var loc = H.locationOf(state, inv);
      if (!loc || (Number(loc.clues) || 0) <= 0) { H.log(state, card.name + '：所在地点没有线索'); return; }
      var oldShroud = Number(loc.shroud) || 0;
      loc.shroud = Math.max(0, oldShroud - 1);
      var invMinusOk = H.runTest(state, 'int', loc.shroud, rng || Math.random, { inv: inv, bonus: 0 });
      loc.shroud = oldShroud;
      if (invMinusOk) {
        if ((Number(loc.clues) || 0) > 0) {
          loc.clues = (Number(loc.clues) || 0) - 1;
          H.gainClues(state, inv, 1, loc);
        }
        H.log(state, card.name + '：调查成功，隐藏值已恢复为 ' + oldShroud);
      }
      return;
    }
    if (k === 'curseDamage') {
      var tk = (state.lastTest && state.lastTest.tokens) || state.lastRevealedTokens || [];
      var curses = tk.filter(function (t) { return String(t).toLowerCase() === 'curse'; }).length;
      var en = enemyOf(state, inv);
      if (!en) { H.log(state, card.name + '：所在地点没有敌人'); return; }
      if (curses > 0) {
        H.damageEnemy(state, en, curses);
        H.log(state, card.name + '：忽略 ' + curses + ' 个诅咒标记，对 ' + en.name + ' 造成 ' + curses + ' 点伤害');
      } else {
        H.log(state, card.name + '：本次检定没有诅咒标记');
      }
      return;
    }
    if (k === 'evenOdd') {
      openPending(state, inv, card.id, card.name, '选择“偶数”或“奇数”。', [
        { key: 'b15:even', label: '偶数' }, { key: 'b15:odd', label: '奇数' }
      ], { step: 'b15EvenOdd' });
      return;
    }
    if (k === 'clueOptions') {
      var maxUses = Math.min(5, Number(inv.clues) || 0);
      if (maxUses <= 0) { H.log(state, card.name + '：没有线索可花费'); return; }
      var opts = [];
      for (var i = 1; i <= maxUses; i++) opts.push({ key: 'b15:draw:' + i, label: '抽取 ' + i + ' 张卡牌（花费 ' + i + ' 线索）' });
      opts.push({ key: 'b15:place', label: '将 1 个线索放到所在地点，并从弃牌堆返回 1 张卡牌' });
      openPending(state, inv, card.id, card.name, '选择要结算的线索选项。', opts, { step: 'b15ClueOptions', max: maxUses });
      return;
    }
    if (k === 'storyPlay') {
      var pool = (inv.hand || []).filter(function (id) { return String(id) !== String(card.id); });
      if (!pool.length) { H.log(state, card.name + '：手牌中没有可打出的卡牌'); return; }
      openPending(state, inv, card.id, card.name, '从手牌中选择一张卡牌打出。',
        pool.map(function (id) {
          var d = P.cards[id] || {};
          return { key: 'b15:story:' + id, label: (d.name || id) + '（费用 ' + (d.cost || 0) + '）' };
        }), { step: 'b15StoryPick', className: op.className || '' });
      return;
    }
    if (k === 'deadEnd') {
      H.log(state, '死路：本次查找被取消，牌库已混洗');
      state.flags = state.flags || {};
      state.flags.deadEndInHand = true;
      return;
    }
    return;
  }

  E.registerHook('choiceResolved', function (state, p) {
    var H = E.helpers;
    var picker = (state.players || []).filter(function (x) { return String(x.id) === String(p.inv); })[0];
    if (!picker) return;
    if (p.data && p.data.step === 'b15EvenOdd') {
      var parity = String(p.choice) === 'b15:odd' ? 1 : 0;
      (H.livingPlayers(state) || []).forEach(function (pl) {
        var revealed = (pl.hand || []).filter(function (id) {
          var d = P.cards[id] || {};
          return (Number(d.cost) || 0) % 2 === parity;
        });
        if (revealed.length) {
          H.drawCards(state, pl, 1);
          H.log(state, pl.name + '：揭示 ' + revealed.length + ' 张' + (parity ? '奇数' : '偶数') + '费用卡牌并抽取 1 张');
        }
      });
      state.pendingChoice = null;
      return;
    }
    if (p.data && p.data.step === 'b15ClueOptions') {
      var cl = String(p.choice || '').replace('b15:', '');
      if (cl.indexOf('draw:') === 0) {
        var n = Math.min(Number(cl.split(':')[1]) || 1, Number(picker.clues) || 0);
        picker.clues -= n;
        H.drawCards(state, picker, n);
        H.log(state, '寻找真相：花费 ' + n + ' 线索，抽取 ' + n + ' 张卡牌');
      } else {
        picker.clues = Math.max(0, (Number(picker.clues) || 0) - 1);
        var clo = H.locationOf(state, picker);
        if (clo) clo.clues = (Number(clo.clues) || 0) + 1;
        if ((picker.discard || []).length) picker.hand.push(picker.discard.pop());
        H.log(state, '寻找真相：放置 1 个线索并返回弃牌堆 1 张卡牌');
      }
      state.pendingChoice = null;
      return;
    }
    if (p.data && p.data.step === 'b15StoryPick') {
      var sid = String(p.choice || '').replace('b15:story:', '');
      var pos = (picker.hand || []).indexOf(sid);
      if (pos < 0) return;
      var sd = P.cards[sid] || {};
      var cost = Number(sd.cost) || 0;
      if ((Number(picker.resources) || 0) < cost) { H.log(state, '女主角：资源不足'); return; }
      picker.resources -= cost;
      picker.hand.splice(pos, 1);
      picker.discard.push(sid);
      var cls = String(sd.faction || sd.class || '');
      var wanted = String(p.data.className || '');
      H.log(state, picker.name + '：打出了 ' + (sd.name || sid));
      if (wanted && cls === wanted) {
        H.drawCards(state, picker, 1);
        H.log(state, '女主角：打出' + wanted + '卡牌，抽取 1 张');
      }
      state.pendingChoice = null;
      return;
    }
  });

  E.registerHook('gameEnded', function (state) {
    (state.players || []).forEach(function (p) {
      if ((p.hand || []).indexOf('12006') >= 0) {
        state.xpPenalty = (Number(state.xpPenalty) || 0) + 2;
        E.helpers.log(state, '死路：' + p.name + ' 游戏结束时仍在手牌，少取得 2 点经验');
      }
    });
  });

  var b15Cards = {
    '02018': [{ k: 'tradeWindow' }],
    '02113': [{ k: 'damageOtherEnemy', n: 1 }],
    '03012': [{ k: 'playFromUnder' }],
    '03022': [{ k: 'redirectEncounter' }],
    '03158': [{ k: 'returnAsset' }],
    '03267': [{ k: 'effect', effect: 'noEnemyAttack', scope: 'phase', once: true }, { k: 'nextTestBonus', value: 2 }],
    '04104': [{ k: 'attackSimple', targetConnection: true }],
    '04202': [{ k: 'testTokenManip' }],
    '04272': [{ k: 'b15:investigateMinus1', cardId: '04272' }],
    '05029': [{ k: 'resourceSkillTest' }],
    '05032': [{ k: 'ignoreEffect' }],
    '05237': [{ k: 'cancelDoom' }],
    '06027': [{ k: 'searchBoundCard' }],
    '06028': [{ k: 'draw', n: 1 }, { k: 'resources', n: 1 }, { k: 'extraActionsNow', n: 1 }],
    '07031': [{ k: 'revealTokens', n: 5 }],
    '08021': [{ k: 'effect', effect: 'redirectAttacks', scope: 'phase' }],
    '08028': [{ k: 'searchEncounter', n: 9, engage: true }],
    '08049': [{ k: 'cancelEncounter' }],
    '08064': [{ k: 'preventDrawChoice' }],
    '08082': [{ k: 'evade' }, { k: 'attach', target: 'enemy' }],
    '08129': [{ k: 'clue', n: 1 }, { k: 'heal', n: 1, what: 'horror' }, { k: 'move', mode: 'link' }],
    '09047': [{ k: 'topSixClueDraw' }],
    '09052': [{ k: 'attach', target: 'enemy' }],
    '09060': [{ k: 'searchTopTrait' }],
    '09108': [{ k: 'investigateSimple', auto: true }, { k: 'clue', n: 1 }],
    '09110': [{ k: 'extraByFailures' }],
    '10093': [{ k: 'encounterRevealCurse', n: 5 }],
    '10131': [{ k: 'b15:curseDamage', cardId: '10131' }],
    '11015': [{ k: 'draw', n: 1 }, { k: 'cancelEncounter' }],
    '11023': [{ k: 'playAsset', source: 'hand', trait: '枪械', discount: 2 }],
    '11041': [{ k: 'b15:evenOdd', cardId: '11041' }],
    '11116': [{ k: 'targetPlayAlly', free: true }],
    '12006': [{ k: 'b15:deadEnd', cardId: '12006' }],
    '89003': [{ k: 'heal', n: 1, what: 'damage' }],
    '90079': [{ k: 'b15:clueOptions', cardId: '90079' }],
    '90088': [{ k: 'b15:storyPlay', className: 'guardian', cardId: '90088' }],
    '90089': [{ k: 'b15:storyPlay', className: 'seeker', cardId: '90089' }],
    '90090': [{ k: 'b15:storyPlay', className: 'rogue', cardId: '90090' }],
    '90091': [{ k: 'b15:storyPlay', className: 'mystic', cardId: '90091' }],
    '90092': [{ k: 'b15:storyPlay', className: 'survivor', cardId: '90092' }]
  };
  Object.keys(b15Cards).forEach(function (id) {
    if (!P.cards[id]) return;
    P.cards[id].officialScript = {
      batch: '状态/选择', ops: b15Cards[id], partial: false,
      requires: id === '12006' ? { kind: 'never' } : (P.cards[id].officialScript && P.cards[id].officialScript.requires)
    };
  });

  function b16Def(id) { return E.CARDS[id] || P.cards[id] || {}; }
  function b16IsEvent(id) { return b16Def(id).type === 'event'; }
  function b16HasTrait(id, re) { return re.test(String(b16Def(id).traits || '')); }

  function b16TruthSearch(state, owner) {
    if (!owner || (owner.deck || []).indexOf('06023') < 0) return false;
    owner.deck = owner.deck.filter(function (id) { return id !== '06023'; });
    owner.discard = owner.discard || [];
    owner.discard.push('06023');
    openPending(state, owner, '06023', '骇人真相',
      '查找牌库时发现骇人真相。弃掉它，选择获得资源或放置秘密。', [
        { key: 'b16:truth:res', label: '获得 2 资源' },
        { key: 'b16:truth:secret', label: '在控制的支援上放置 1 秘密' }
      ], { step: 'b16Truth', ownerId: owner.id });
    return true;
  }

  function b16SecretTargets(inv) {
    return (inv.assetInstances || []).map(function (x, ix) {
      return { inst: x, ix: ix, def: b16Def(x.id) };
    }).filter(function (x) {
      return String(x.def.text || '').indexOf('秘密') >= 0 || String(x.inst.usesName || '').indexOf('秘密') >= 0;
    });
  }

  function b16PlaceSecret(state, inv, target) {
    var inst = target.inst || target;
    inst.uses = (Number(inst.uses) || 0) + 1;
    inst.usesMax = Math.max(Number(inst.usesMax) || 0, inst.uses);
    inst.usesName = inst.usesName || '秘密';
    E.helpers.log(state, '骇人真相：在 ' + (b16Def(inst.id).name || inst.id) + ' 上放置 1 秘密');
  }

  function b16HorrorAtLocation(state, inv) {
    var total = 0;
    H.livingPlayers(state).forEach(function (p) {
      if (String(p.location) !== String(inv.location)) return;
      total += Number(p.horror) || 0;
      (p.soakAssets || []).forEach(function (a) {
        total += Math.max(0, (Number(a.sanityMax) || 0) - (Number(a.sanity) || 0));
      });
    });
    (state.storyAssets || []).forEach(function (a) {
      if (String(a.location || '') !== String(inv.location)
        && !(a.controller && String((state.players.filter(function (p) { return p.id === a.controller; })[0] || {}).location) === String(inv.location))) return;
      total += Math.max(0, (Number(a.sanityMax) || 0) - (Number(a.sanity) || 0));
    });
    return total;
  }

  function b16HealHorrorAtLocation(state, inv, x) {
    var left = Math.max(0, Number(x) || 0);
    var healed = 0;
    H.livingPlayers(state).forEach(function (p) {
      if (left <= 0 || String(p.location) !== String(inv.location)) return;
      var n = Math.min(left, Number(p.horror) || 0);
      p.horror -= n; left -= n; healed += n;
      (p.soakAssets || []).forEach(function (a) {
        if (left <= 0) return;
        var gap = Math.max(0, (Number(a.sanityMax) || 0) - (Number(a.sanity) || 0));
        var use = Math.min(left, gap);
        a.sanity += use; left -= use; healed += use;
      });
    });
    (state.storyAssets || []).forEach(function (a) {
      if (left <= 0) return;
      var ctrl = (state.players || []).filter(function (p) { return String(p.id) === String(a.controller); })[0];
      if (!ctrl || String(ctrl.location) !== String(inv.location)) return;
      var gap = Math.max(0, (Number(a.sanityMax) || 0) - (Number(a.sanity) || 0));
      var use = Math.min(left, gap);
      a.sanity += use; left -= use; healed += use;
    });
    return healed;
  }

  function b16KitOptions(state, target, done) {
    var opts = [];
    if (done.indexOf('asset') < 0) {
      var acts = (target.assetInstances || []).filter(function (x) {
        var d = b16Def(x.id);
        return !!d.actionEffect && (d.type === 'asset' || !d.type);
      });
      if (acts.length) opts.push({ key: 'b16:kit:asset', label: '结算其支援上的一个行动能力' });
    }
    if (done.indexOf('move') < 0 && (((state.locations[target.location] || {}).links) || []).length) {
      opts.push({ key: 'b16:kit:move', label: '移动到连接地点' });
    }
    if (done.indexOf('clue') < 0 && (Number((state.locations[target.location] || {}).clues) || 0) > 0) {
      opts.push({ key: 'b16:kit:clue', label: '发现其所在地点的 1 个线索' });
    }
    return opts;
  }

  function b16KitNext(state, actor, data) {
    var target = (state.players || []).filter(function (p) { return String(p.id) === String(data.targetId); })[0];
    if (!target) { state.pendingChoice = null; state.b16KitResume = null; return; }
    var opts = b16KitOptions(state, target, data.done || []);
    if (!opts.length) {
      E.helpers.log(state, '特遣队：' + target.name + ' 的三项效果已结算完毕');
      state.pendingChoice = null;
      state.b16KitResume = null;
      return;
    }
    openPending(state, actor, '10027', '特遣队',
      '选择 ' + target.name + ' 接下来要结算的一项（任意顺序）。', opts,
      { step: 'b16Kit', targetId: target.id, done: (data.done || []).slice() });
  }

  function b16KitResumeIfClear(state) {
    var resume = state.b16KitResume;
    if (!resume) return false;
    if (state.pendingChoice || state.testFlow || (state.testQueue && state.testQueue.length)) return false;
    var actor = playerById(state, resume.actorId);
    if (!actor) { state.b16KitResume = null; return false; }
    state.b16KitResume = null;
    b16KitNext(state, actor, { targetId: resume.targetId, done: resume.done || [] });
    return true;
  }

  function b16CosmicInvestigate(state, inv) {
    var loc = H.locationOf(state, inv);
    if (!loc) return;
    var ok = H.runTest(state, 'int', Number(loc.shroud) || 0, Math.random, { inv: inv, bonus: 2 });
    if (!ok) { E.helpers.log(state, '联通宇宙：调查失败'); return; }
    var extra = Math.min(4, Number(inv.horror) || 0);
    var total = Math.min(Number(loc.clues) || 0, 1 + extra);
    if (total > 0) {
      loc.clues -= total;
      H.gainClues(state, inv, total, loc);
    }
    E.helpers.log(state, '联通宇宙：调查成功，发现 ' + total + ' 个线索（含额外 ' + Math.min(extra, Math.max(0, total - 1)) + ' 个）');
  }

  function b16ConsumeNegate(state, inv, type) {
    var rec = state.negateEffect;
    if (!rec || rec.consumed) return false;
    if (String(rec.invId) !== String(inv.id) || String(rec.type) !== String(type)) return false;
    rec.consumed = true;
    state.negateEffect = null;
    if (type === 'damage') inv.damage = Math.max(0, (Number(inv.damage) || 0) - 1);
    if (type === 'horror') inv.horror = Math.max(0, (Number(inv.horror) || 0) - 1);
    if (type === 'discardCards') H.drawCards(state, inv, 1);
    if (type === 'loseResources') inv.resources = (Number(inv.resources) || 0) + 1;
    if (type === 'loseActions') inv.actions = (Number(inv.actions) || 0) + 1;
    E.helpers.log(state, '否决存在：忽略' + ({
      damage: '伤害', horror: '恐惧', discardCards: '弃牌', loseResources: '失去资源', loseActions: '失去行动'
    }[type] || type) + '并结算相反效果');
    return true;
  }
  E.consumeNegate = b16ConsumeNegate;
  E.openPending = openPending;
  E.registerHook('choiceResolved', function (state) { b16KitResumeIfClear(state); });
  E.registerHook('testFlowFinished', function (state) { b16KitResumeIfClear(state); });

  E.registerHook('damageWouldApply', function (state, req) {
    if (!req || !req.inv || Number(req.amount) <= 0) return;
    if (b16ConsumeNegate(state, req.inv, 'damage')) req.amount = 0;
  });
  E.registerHook('horrorWouldApply', function (state, req) {
    if (!req || !req.inv || Number(req.amount) <= 0) return;
    if (b16ConsumeNegate(state, req.inv, 'horror')) req.amount = 0;
  });
  E.registerHook('turnEnd', function (state, ctx) {
    if (!state.negateEffect) return;
    state.negateEffect = null;
  });
  E.registerHook('turnEnd', function (state, ctx) {
    var te = ctx && ctx.inv;
    if (!te || state.phase !== 'investigation' || state.ultimateSacrifice || state.ultimateSacrificeUsed) return;
    if (!H.livingPlayers(state).every(function (p) { return p.turnDone; })) return;
    if ((te.hand || []).indexOf('60480') < 0) return;
    if (state.pendingChoice) return;
    openPending(state, te, '60480', '究极献祭',
      '调查阶段结束。是否打出究极献祭，重复调查阶段？', [
        { key: 'b16:ultimate:play', label: '打出究极献祭，重复调查阶段' },
        { key: 'b16:ultimate:skip', label: '不打出，进入敌人阶段' }
      ], { step: 'b16Ultimate', ownerId: te.id });
    state.flags = state.flags || {};
    state.flags.ultimateOfferOpen = true;
  });

  function b16RunOp(state, inv, op, card, rng) {
    var H = E.helpers;
    var k = String(op.k || '').replace('b16:', '');
    if (k === 'copyInsight') {
      var ciPool = [];
      (state.players || []).forEach(function (p) {
        (p.discard || []).forEach(function (id) {
          if (b16IsEvent(id) && b16HasTrait(id, /洞察/)) ciPool.push({ id: id, ownerId: p.id, ownerName: p.name, cost: Number(b16Def(id).cost) || 0 });
        });
      });
      ciPool = ciPool.filter(function (x) { return x.cost <= (Number(inv.resources) || 0); });
      if (!ciPool.length) { H.log(state, card.name + '：没有可复制的洞察事件'); return; }
      openPending(state, inv, card.id, card.name,
        '选择任意调查员弃牌堆中的一张洞察事件，支付其费用并作为复制打出。',
        ciPool.map(function (x, ix) {
          return { key: 'b16:copy:' + ix, label: x.ownerName + '：' + (b16Def(x.id).name || x.id) + '（' + x.cost + ' 资源）' };
        }), { step: 'b16Copy', pool: ciPool });
      return;
    }
    if (k === 'voidChoice') {
      openPending(state, inv, card.id, card.name, '选择要忽略的负面效果类型；之后结算相反效果。', [
        { key: 'b16:void:discardCards', label: '弃掉手牌 → 抽取 1 张' },
        { key: 'b16:void:loseResources', label: '失去资源 → 获得 1 资源' },
        { key: 'b16:void:loseActions', label: '失去行动 → 获得 1 行动' },
        { key: 'b16:void:damage', label: '受到伤害 → 治愈 1 伤害' },
        { key: 'b16:void:horror', label: '受到恐惧 → 治愈 1 恐惧' }
      ], { step: 'b16Void' });
      return;
    }
    if (k === 'knowledgePower') {
      var kpPool = [];
      (inv.assetInstances || []).forEach(function (x, ix) {
        var d = b16Def(x.id);
        if (d.actionEffect && b16HasTrait(x.id, /书籍|法术/)) kpPool.push({ key: 'b16:kp:asset:' + ix, label: '控制：' + (d.name || x.id) });
      });
      (inv.hand || []).forEach(function (id) {
        var d = b16Def(id);
        if (d.type === 'asset' && d.actionEffect && b16HasTrait(id, /书籍|法术/)) kpPool.push({ key: 'b16:kp:hand:' + id, label: '手牌：' + (d.name || id) });
      });
      if (!kpPool.length) { H.log(state, card.name + '：没有可结算的书籍/法术支援'); return; }
      openPending(state, inv, card.id, card.name, '选择要结算行动能力的书籍/法术支援。', kpPool, { step: 'b16Power' });
      return;
    }
    if (k === 'balanceRitual2') {
      openPending(state, inv, card.id, card.name, '选择均衡仪式的模式。', [
        { key: 'b16:balance:add', label: '加入 X 诅咒，同时加入 X 祝福' },
        { key: 'b16:balance:remove', label: '移除 X 诅咒与 X 祝福，治愈 X 点恐惧' }
      ], { step: 'b16Balance' });
      return;
    }
    if (k === 'contingent') {
      var kitPool = H.livingPlayers(state).filter(function (p) { return String(p.location) === String(inv.location); });
      if (kitPool.length === 1) {
        b16KitNext(state, inv, { targetId: kitPool[0].id, done: [] });
        return;
      }
      openPending(state, inv, card.id, card.name, '选择你所在地点要执行三项效果的调查员。',
        kitPool.map(function (p) { return { key: 'b16:kit:target:' + p.id, label: p.name }; }),
        { step: 'b16KitTarget' });
      return;
    }
    if (k === 'metamorph') {
      var metaPool = (E.INVESTIGATORS || []).filter(function (d) { return String(d.id) !== String(inv.baseInvestigatorId || inv.id); });
      if (!metaPool.length) { H.log(state, card.name + '：收藏中没有另一张调查员卡牌'); return; }
      openPending(state, inv, card.id, card.name, '选择收藏中的另一张调查员卡牌，将其正面视为你的正面直到游戏结束。',
        metaPool.map(function (d) { return { key: 'b16:meta:' + d.id, label: d.name + '（' + d.role + '）' }; }),
        { step: 'b16Meta' });
      return;
    }
    if (k === 'cosmicConnect') {
      openPending(state, inv, card.id, card.name, '你可以受到最多 3 点恐惧。选择数量。', [
        { key: 'b16:cosmic:0', label: '不承受恐惧' },
        { key: 'b16:cosmic:1', label: '承受 1 点恐惧' },
        { key: 'b16:cosmic:2', label: '承受 2 点恐惧' },
        { key: 'b16:cosmic:3', label: '承受 3 点恐惧' }
      ], { step: 'b16Cosmic' });
      return;
    }
    if (k === 'ultimateSacrifice') {
      H.log(state, card.name + '：只能在调查阶段结束时通过结束回合窗口打出');
      return;
    }
    if (k === 'justiceHunt') {
      var jhPool = [];
      var jhHere = (state.locations[inv.location] || {}).links || [];
      var jhTwo = jhHere.concat(jhHere.map(function (id) { return ((state.locations[id] || {}).links) || []; }).reduce(function (a2, b2) { return a2.concat(b2); }, []));
      jhTwo.push(inv.location);
      (state.enemies || []).forEach(function (e) {
        if (e.health > 0 && jhTwo.indexOf(e.location) >= 0) jhPool.push(e);
      });
      var jhTarget = state.playTarget ? jhPool.filter(function (e) { return String(e.id) === String(state.playTarget); })[0] : jhPool[0];
      if (!jhTarget) { H.log(state, card.name + '：2 个地点内没有敌人'); return; }
      if (jhTarget.location !== inv.location) {
        H.moveInvestigator(state, inv, jhTarget.location, { via: 'effect' });
      }
      jhTarget.engaged = true;
      jhTarget.engagedWith = [inv.id];
      jhTarget.exhausted = false;
      var jhBless = Math.max(0, Number(jhTarget.horror) || 0);
      for (var jb = 0; jb < jhBless; jb++) state.chaos.push('bless');
      H.log(state, card.name + '：移动到 ' + jhTarget.name + ' 并交战，加入 ' + jhBless + ' 个祝福');
      return;
    }
    if (k === 'flareChoice') {
      openPending(state, inv, card.id, card.name, '选择照明弹的用法。', [
        { key: 'b16:flareAtk', label: '攻击：+3 战力、+2 伤害' },
        { key: 'b16:flareAlly', label: '检索牌库顶 9 张找盟友入场' }
      ], { step: 'b16Flare' });
      state.gameRemoved = state.gameRemoved || [];
      state.gameRemoved.push(card.id);
      return;
    }
    if (k === 'wildEncounter') {
      state.encounter = state.encounter || { deck: [], discard: [] };
      var we = state.encounter.deck.splice(-3, 3).reverse();
      state.lastEncounterReveal = we;
      var wePick = we[0];
      if (wePick) {
        state.encounterCurrent = wePick;
        state.encounter.discard = (state.encounter.discard || []).concat(we.slice(1));
        H.log(state, card.name + '：揭示遭遇牌库顶 3 张，' + inv.name + ' 抽取 ' + (wePick.name || '遭遇卡'));
      }
      var wl = H.locationOf(state, inv);
      if (wl && (Number(wl.clues) || 0) > 0) {
        wl.clues -= 1;
        H.gainClues(state, inv, 1, wl);
      }
      return;
    }
    if (k === 'dirtyWork') {
      var dwPool = (inv.deck || []).filter(function (id) {
        var d = E.CARDS[id] || P.cards[id] || {};
        return d.type === 'asset' && /违法/.test(String(d.traits || ''));
      });
      var dwId = dwPool[0];
      if (!dwId) { H.log(state, card.name + '：牌库中没有违法支援'); return; }
      var dwDef = E.CARDS[dwId] || P.cards[dwId] || {};
      var dwCost = Number(dwDef.cost) || 0;
      if ((Number(inv.resources) || 0) < dwCost) { H.log(state, card.name + '：资源不足'); return; }
      inv.resources -= dwCost;
      inv.deck = inv.deck.filter(function (x) { return x !== dwId; });
      inv.assets = inv.assets || [];
      inv.assets.push(dwId);
      inv.assetInstances = inv.assetInstances || [];
      inv.assetInstances.push({ id: dwId, exhausted: false });
      state.flags = state.flags || {};
      state.flags.noAttackOfOpportunity = true;
      H.log(state, card.name + '：从牌库打出违法支援 ' + (dwDef.name || dwId));
      return;
    }
    if (k === 'weaveSpells') {
      var wsPool = (inv.hand || []).filter(function (id) {
        var d = E.CARDS[id] || P.cards[id] || {};
        return d.type === 'event' && /法术|仪式/.test(String(d.traits || ''));
      }).slice(0, 3);
      var wsDisc = 0;
      wsPool.forEach(function (id) {
        var d = E.CARDS[id] || P.cards[id] || {};
        var cst = Math.max(0, (Number(d.cost) || 0) - 1);
        if ((Number(inv.resources) || 0) < cst) return;
        inv.resources -= cst;
        inv.hand = inv.hand.filter(function (x) { return x !== id; });
        inv.discard.push(id);
        wsDisc += 1;
        H.log(state, card.name + '：打出 ' + (d.name || id) + '，费用减少 1');
      });
      if (wsDisc) addEffect(state, { kind: 'testBonus', stat: 'all', value: 2, scope: 'turn', invId: inv.id, source: card.name });
      return;
    }
    if (k === 'willAttack') {
      var waE = enemyOf(state, inv);
      if (!waE) { H.log(state, card.name + '：所在地点没有敌人'); return; }
      var emptySlots = Math.max(0, 2 - (inv.assets || []).filter(function (id) {
        var d = E.CARDS[id] || P.cards[id] || {};
        return /Hand|手/.test(String(d.slot || ''));
      }).length);
      var waOk = H.runTest(state, 'will', (Number(waE.fight) || 0) - emptySlots * 2, rng || Math.random, { inv: inv, bonus: 0 });
      if (waOk) {
        var waDmg = 1 + emptySlots;
        H.damageEnemy(state, waE, waDmg);
        if (waE.health <= 0 && !waE.elite) {
          state.victoryXp = (Number(state.victoryXp) || 0) + 1;
          state.attachments = state.attachments || [];
          state.attachments.push({ cardId: card.id, name: card.name, targetType: 'enemy', targetId: waE.id, ownerId: inv.id });
        }
        H.log(state, card.name + '：意志攻击命中，造成 ' + waDmg + ' 点伤害');
      }
      return;
    }
    return;
  }

  E.registerHook('choiceResolved', function (state, p) {
    var H = E.helpers;
    var pk = (state.players || []).filter(function (x) { return String(x.id) === String(p.inv); })[0];
    if (!pk) return;
    if (p.data && p.data.step === 'b16Flare') {
      if (String(p.choice) === 'b16:flareAtk') {
        var fe = enemyOf(state, pk);
        if (fe) {
          var fOk = H.runTest(state, 'combat', (Number(fe.fight) || 0) - 3, Math.random, { inv: pk, bonus: 0 });
          if (fOk) H.damageEnemy(state, fe, 3);
          H.log(state, '照明弹：攻击' + (fOk ? '命中' : '落空'));
        }
      } else {
        var fa = (pk.deck || []).slice(-9).filter(function (id) {
          var d = E.CARDS[id] || P.cards[id] || {};
          return d.type === 'asset' && /盟友/.test(String(d.traits || ''));
        })[0];
        if (fa) {
          pk.deck = pk.deck.filter(function (x) { return x !== fa; });
          pk.assets = pk.assets || [];
          pk.assets.push(fa);
          pk.assetInstances = pk.assetInstances || [];
          pk.assetInstances.push({ id: fa, exhausted: false });
          H.log(state, '照明弹：将盟友 ' + ((E.CARDS[fa] || P.cards[fa] || {}).name || fa) + ' 放置入场');
        }
      }
      state.pendingChoice = null;
      return;
    }
    if (p.data && p.data.step === 'b16Copy') {
      var ci = p.data.pool[Number(String(p.choice).split(':')[2])];
      if (!ci) { state.pendingChoice = null; return; }
      if ((Number(pk.resources) || 0) < ci.cost) {
        H.log(state, '遗觉记忆：资源不足，无法支付复制费用');
        state.pendingChoice = null;
        return;
      }
      pk.resources -= ci.cost;
      var ciOwner = (state.players || []).filter(function (x) { return String(x.id) === String(ci.ownerId); })[0];
      if (ciOwner) {
        var ciIx = (ciOwner.discard || []).indexOf(ci.id);
        if (ciIx >= 0) ciOwner.discard.splice(ciIx, 1);
      }
      state.gameRemoved = state.gameRemoved || [];
      if (state.gameRemoved.indexOf(ci.id) < 0) state.gameRemoved.push(ci.id);
      if (state.gameRemoved.indexOf('03306') < 0) state.gameRemoved.push('03306');
      (state.players || []).forEach(function (p) { p.discard = (p.discard || []).filter(function (x) { return x !== '03306'; }); });
      H.log(state, '遗觉记忆：复制 ' + (b16Def(ci.id).name || ci.id) + '，支付 ' + ci.cost + ' 资源；两张牌均移出游戏');
      var ciDef = b16Def(ci.id);
      if (ciDef.officialScript && ciDef.officialScript.ops) {
        E.runOps(state, pk, ciDef.officialScript.ops, { id: ci.id, name: ciDef.name }, Math.random);
      }
      return;
    }
    if (p.data && p.data.step === 'b16Power') {
      var kpKey = String(p.choice);
      if (kpKey.indexOf('b16:kp:asset:') === 0) {
        var kpIx = Number(kpKey.split(':')[3]);
        var kpInst = (pk.assetInstances || [])[kpIx];
        if (kpInst) {
          var kpRes = H.resolveAssetUse(state, pk, kpInst, Math.random, { free: true, ignoreCosts: true });
          H.log(state, '知识就是力量：免费结算 ' + (b16Def(kpInst.id).name || kpInst.id) + (kpRes.ok ? '' : '（' + kpRes.msg + '）'));
        }
      } else if (kpKey.indexOf('b16:kp:hand:') === 0) {
        var kpId = kpKey.slice('b16:kp:hand:'.length);
        var kpDef = b16Def(kpId);
        if ((pk.hand || []).indexOf(kpId) >= 0 && kpDef.actionEffect) {
          var kpUses = Number(kpDef.uses) || 0;
          if (!kpUses) {
            var kpUm = /使用\s*\(\s*([0-9]+)\s*([^)]*)\)/.exec(String(kpDef.text || ''));
            if (kpUm) kpUses = Number(kpUm[1]) || 0;
          }
          var kpTemp = { id: kpId, exhausted: false, uses: kpUses, usesMax: kpUses };
          var kpTempRes = H.resolveAssetUse(state, pk, kpTemp, Math.random, { free: true, ignoreCosts: true });
          H.log(state, '知识就是力量：揭示手牌 ' + (kpDef.name || kpId) + ' 并免费结算其能力' + (kpTempRes.ok ? '' : '（' + kpTempRes.msg + '）'));
          if (!state.pendingChoice && (pk.hand || []).indexOf(kpId) >= 0) {
            openPending(state, pk, '05231', '知识就是力量', '是否弃掉揭示的支援来抽取 1 张卡牌？', [
              { key: 'b16:kp:discard:yes', label: '弃掉并抽 1 张' },
              { key: 'b16:kp:discard:no', label: '保留在手牌' }
            ], { step: 'b16PowerDiscard', cardId: kpId });
          }
        }
      }
      return;
    }
    if (p.data && p.data.step === 'b16PowerDiscard') {
      var kpDiscId = p.data.cardId;
      if (String(p.choice) === 'b16:kp:discard:yes' && (pk.hand || []).indexOf(kpDiscId) >= 0) {
        pk.hand = pk.hand.filter(function (x) { return x !== kpDiscId; });
        pk.discard.push(kpDiscId);
        H.drawCards(state, pk, 1);
        H.log(state, '知识就是力量：弃掉 ' + (b16Def(kpDiscId).name || kpDiscId) + ' 并抽取 1 张');
      }
      state.pendingChoice = null;
      return;
    }
    if (p.data && p.data.step === 'b16Balance') {
      if (String(p.choice) === 'b16:balance:add') {
        var balOpts = [];
        for (var bx = 1; bx <= 10; bx++) balOpts.push({ key: 'b16:balX:add:' + bx, label: 'X = ' + bx });
        openPending(state, pk, '07308', '均衡仪式', '选择 X，加入 X 个诅咒与 X 个祝福。也可直接输入任意 X。', balOpts,
          { step: 'b16BalanceX', mode: 'add', input: { min: 1, max: 999, key: 'b16:balX:add', label: '输入 X' } });
      } else {
        var balMax = Math.min(999,
          (state.chaos || []).filter(function (t) { return t === 'curse'; }).length,
          (state.chaos || []).filter(function (t) { return t === 'bless'; }).length,
          b16HorrorAtLocation(state, pk));
        if (balMax < 1) { H.log(state, '均衡仪式：没有可移除的诅咒/祝福或没有可治愈的恐惧'); state.pendingChoice = null; return; }
        var remOpts = [];
        for (var rx = 1; rx <= Math.min(10, balMax); rx++) remOpts.push({ key: 'b16:balX:remove:' + rx, label: 'X = ' + rx });
        openPending(state, pk, '07308', '均衡仪式', '选择 X，移除 X 个诅咒与 X 个祝福并治愈 X 点恐惧。也可直接输入任意 X。', remOpts,
          { step: 'b16BalanceX', mode: 'remove', input: { min: 1, max: balMax, key: 'b16:balX:remove', label: '输入 X' } });
      }
      return;
    }
    if (p.data && p.data.step === 'b16BalanceX') {
      var balParts = String(p.choice).split(':');
      var balMode = balParts[2];
      var balX = Number(balParts[3]) || 0;
      var balInput = (p.data && p.data.input) || {};
      if (!Number.isInteger(balX) || balX < Number(balInput.min || 1) || balX > Number(balInput.max || 99)) return;
      if (balMode === 'add') {
        for (var ba = 0; ba < balX; ba++) { state.chaos.push('curse'); state.chaos.push('bless'); }
        H.log(state, '均衡仪式：加入 ' + balX + ' 个诅咒与 ' + balX + ' 个祝福');
      } else {
        var removedCurse = 0, removedBless = 0;
        state.chaos = (state.chaos || []).filter(function (t) {
          if (t === 'curse' && removedCurse < balX) { removedCurse++; return false; }
          if (t === 'bless' && removedBless < balX) { removedBless++; return false; }
          return true;
        });
        var balHeal = b16HealHorrorAtLocation(state, pk, balX);
        H.log(state, '均衡仪式：移除 ' + removedCurse + ' 诅咒 / ' + removedBless + ' 祝福，治愈 ' + balHeal + ' 点恐惧');
      }
      state.pendingChoice = null;
      return;
    }
    if (p.data && p.data.step === 'b16Truth') {
      if (String(p.choice) === 'b16:truth:res') {
        pk.resources = (Number(pk.resources) || 0) + 2;
        H.log(state, '骇人真相：获得 2 资源');
      } else {
        var truthTargets = b16SecretTargets(pk);
        if (!truthTargets.length) {
          pk.resources = (Number(pk.resources) || 0) + 2;
          H.log(state, '骇人真相：没有可放置秘密的支援，改为获得 2 资源');
        } else if (truthTargets.length === 1) {
          b16PlaceSecret(state, pk, truthTargets[0]);
        } else {
          openPending(state, pk, '06023', '骇人真相', '选择放置 1 秘密的支援。',
            truthTargets.map(function (x) { return { key: 'b16:truth:asset:' + x.ix, label: x.def.name || x.inst.id }; }),
            { step: 'b16TruthAsset' });
          return;
        }
      }
      state.pendingChoice = null;
      return;
    }
    if (p.data && p.data.step === 'b16TruthAsset') {
      var trIx = Number(String(p.choice).split(':')[3]);
      var trTarget = b16SecretTargets(pk).filter(function (x) { return x.ix === trIx; })[0];
      if (trTarget) b16PlaceSecret(state, pk, trTarget);
      state.pendingChoice = null;
      return;
    }
    if (p.data && p.data.step === 'b16KitTarget') {
      var kitTid = String(p.choice).slice('b16:kit:target:'.length);
      b16KitNext(state, pk, { targetId: kitTid, done: [] });
      return;
    }
    if (p.data && p.data.step === 'b16Kit') {
      var kitTarget2 = (state.players || []).filter(function (x) { return String(x.id) === String(p.data.targetId); })[0];
      if (!kitTarget2) { state.pendingChoice = null; return; }
      var kitDone = (p.data.done || []).slice();
      if (String(p.choice) === 'b16:kit:asset') {
        var kitAssets = (kitTarget2.assetInstances || []).map(function (x, ix) { return { x: x, ix: ix }; })
          .filter(function (a) { return !!b16Def(a.x.id).actionEffect; });
        if (kitAssets.length === 1) {
          var kitDoneAfter = kitDone.concat(['asset']);
          state.b16KitResume = { actorId: pk.id, targetId: kitTarget2.id, done: kitDoneAfter };
          var kitOne = H.resolveAssetUse(state, kitTarget2, kitAssets[0].x, Math.random, { free: true });
          H.log(state, '特遣队：' + kitTarget2.name + ' 结算 ' + (b16Def(kitAssets[0].x.id).name || kitAssets[0].x.id) + (kitOne.ok ? '' : '（' + kitOne.msg + '）'));
          if (state.pendingChoice || state.testFlow) return;
          state.b16KitResume = null;
          b16KitNext(state, pk, { targetId: kitTarget2.id, done: kitDoneAfter });
        } else if (kitAssets.length > 1) {
          openPending(state, pk, '10027', '特遣队', '选择要结算行动能力的支援。',
            kitAssets.map(function (a) { return { key: 'b16:kit:asset:' + a.ix, label: b16Def(a.x.id).name || a.x.id }; }),
            { step: 'b16KitAsset', targetId: kitTarget2.id, done: kitDone });
        }
      } else if (String(p.choice) === 'b16:kit:move') {
        var kitLinks = ((state.locations[kitTarget2.location] || {}).links || []).filter(function (id) { return !!state.locations[id]; });
        if (kitLinks.length === 1) {
          H.moveInvestigator(state, kitTarget2, kitLinks[0], { via: 'effect' });
          kitDone.push('move');
          b16KitNext(state, pk, { targetId: kitTarget2.id, done: kitDone });
        } else if (kitLinks.length > 1) {
          openPending(state, pk, '10027', '特遣队', '选择 ' + kitTarget2.name + ' 要移动到的连接地点。',
            kitLinks.map(function (id) { return { key: 'b16:kit:move:' + id, label: state.locations[id].name || id }; }),
            { step: 'b16KitMove', targetId: kitTarget2.id, done: kitDone });
        }
      } else if (String(p.choice) === 'b16:kit:clue') {
        var kitLoc = state.locations[kitTarget2.location];
        if (kitLoc && (Number(kitLoc.clues) || 0) > 0) {
          kitLoc.clues -= 1;
          H.gainClues(state, kitTarget2, 1, kitLoc);
        }
        kitDone.push('clue');
        b16KitNext(state, pk, { targetId: kitTarget2.id, done: kitDone });
      }
      return;
    }
    if (p.data && p.data.step === 'b16KitAsset') {
      var kitA = (state.players || []).filter(function (x) { return String(x.id) === String(p.data.targetId); })[0];
      var kitAIx = Number(String(p.choice).split(':')[3]);
      if (kitA && kitA.assetInstances && kitA.assetInstances[kitAIx]) {
        var kitADoneAfter = (p.data.done || []).slice().concat(['asset']);
        state.b16KitResume = { actorId: pk.id, targetId: p.data.targetId, done: kitADoneAfter };
        var kitARes = H.resolveAssetUse(state, kitA, kitA.assetInstances[kitAIx], Math.random, { free: true });
        H.log(state, '特遣队：' + kitA.name + ' 结算 ' + (b16Def(kitA.assetInstances[kitAIx].id).name || kitA.assetInstances[kitAIx].id) + (kitARes.ok ? '' : '（' + kitARes.msg + '）'));
        if (state.pendingChoice || state.testFlow) return;
        state.b16KitResume = null;
        b16KitNext(state, pk, { targetId: p.data.targetId, done: kitADoneAfter });
        return;
      }
      var kitADone = (p.data.done || []).slice(); kitADone.push('asset');
      b16KitNext(state, pk, { targetId: p.data.targetId, done: kitADone });
      return;
    }
    if (p.data && p.data.step === 'b16KitMove') {
      var kitB = (state.players || []).filter(function (x) { return String(x.id) === String(p.data.targetId); })[0];
      var kitTo = String(p.choice).slice('b16:kit:move:'.length);
      if (kitB && state.locations[kitTo]) H.moveInvestigator(state, kitB, kitTo, { via: 'effect' });
      var kitBDone = (p.data.done || []).slice(); kitBDone.push('move');
      b16KitNext(state, pk, { targetId: p.data.targetId, done: kitBDone });
      return;
    }
    if (p.data && p.data.step === 'b16Meta') {
      var metaId = String(p.choice).slice('b16:meta:'.length);
      var metaDef = (E.INVESTIGATORS || []).filter(function (d) { return String(d.id) === metaId; })[0];
      if (metaDef) {
        if (!pk.metamorphosisOriginal) {
          pk.metamorphosisOriginal = {
            id: pk.baseInvestigatorId || pk.id, name: pk.name, role: pk.role, faction: pk.faction,
            stats: JSON.parse(JSON.stringify(pk.stats || {})), maxHealth: pk.maxHealth, maxSanity: pk.maxSanity,
            ability: pk.ability, abilityText: pk.abilityText
          };
        }
        pk.baseInvestigatorId = pk.baseInvestigatorId || pk.id;
        pk.transformId = metaId;
        pk.name = metaDef.name || pk.name;
        pk.role = metaDef.role || pk.role;
        pk.faction = metaDef.faction || pk.faction;
        pk.traits = metaDef.traits || pk.traits;
        pk.stats = { will: Number(metaDef.stats.will) || 0, int: Number(metaDef.stats.int) || 0, combat: Number(metaDef.stats.combat) || 0, agi: Number(metaDef.stats.agi) || 0 };
        pk.maxHealth = Number(metaDef.health) || pk.maxHealth;
        pk.maxSanity = Number(metaDef.sanity) || pk.maxSanity;
        pk.ability = metaDef.ability;
        pk.abilityText = metaDef.abilityText || '';
        pk.elderSign = metaDef.elderSign || metaDef.abilityText || '';
        pk.metamorphosisUsed = true;
        state.metamorphosisUsed = true;
        state.flags = state.flags || {};
        state.flags.transformedInvestigator = pk.id;
        state.flags.transformCardId = metaId;
        H.log(state, '变形：调查员正面视为 ' + (metaDef.name || metaId) + '，技能/特性/能力/远古印记同步替换');
      }
      state.pendingChoice = null;
      return;
    }
    if (p.data && p.data.step === 'b16Cosmic') {
      var cosmicN = Number(String(p.choice).split(':')[2]) || 0;
      if (cosmicN > 0) H.takeHorror(state, pk, cosmicN, { direct: true });
      if (state.phase !== 'ended') b16CosmicInvestigate(state, pk);
      state.pendingChoice = null;
      return;
    }
    if (p.data && p.data.step === 'b16Ultimate') {
      state.flags = state.flags || {};
      state.flags.ultimateOfferOpen = false;
      if (String(p.choice) === 'b16:ultimate:play') {
        var ultIx = (pk.hand || []).indexOf('60480');
        if (ultIx >= 0) {
          pk.hand.splice(ultIx, 1);
          pk.discard = pk.discard || [];
          pk.discard.push('60480');
          if (H.startRepeatInvestigationPhase(state, pk.id)) {
            H.log(state, '究极献祭：重复调查阶段；阶段结束时被击败并承受 1 点肉体创伤');
          } else {
            H.log(state, '究极献祭：本场游戏已使用过，无法重复调查阶段');
          }
        }
      } else {
        H.finishInvestigationPhase(state, Math.random);
      }
      return;
    }
    if (p.data && p.data.step === 'b16Void') {
      var negType = String(p.choice).replace('b16:void:', '');
      state.negateEffect = { invId: pk.id, type: negType, cardId: '05280', round: Number(state.round) || 1, consumed: false };
      H.log(state, '否决存在：已挂起拦截（' + negType + '），下一次对应负面效果将被忽略并反向结算');
      state.pendingChoice = null;
      return;
    }
  });

  var b16Cards = {
    '02115': [{ k: 'b16:flareChoice' }],
    '03304': [{ k: 'extraTokenChoice' }],
    '03306': [{ k: 'b16:copyInsight' }],
    '03311': [{ k: 'undoAction' }],
    '04032': [{ k: 'revealChoice', n: 5 }],
    '04312': [{ k: 'evadeWithDiscard' }],
    '05033': [{ k: 'cancelOrRepeat' }],
    '05231': [{ k: 'b16:knowledgePower' }],
    '05280': [{ k: 'b16:voidChoice' }],
    '06008': [{ k: 'clue', n: 1 }, { k: 'searchDeckToHand' }],
    '06023': [{ k: 'resources', n: 2 }],
    '06110': [{ k: 'distributeEncounter' }],
    '06156': [{ k: 'attach', target: 'self' }],
    '06197': [{ k: 'searchDeckToHand' }],
    '07008': [{ k: 'returnUnderCards' }],
    '07109': [{ k: 'b16:justiceHunt' }],
    '07269': [{ k: 'skipEncounterStep' }, { k: 'bagRemove', n: 5, token: 'bless' }],
    '07308': [{ k: 'b16:balanceRitual2' }],
    '08051': [{ k: 'tradeItem' }],
    '08055': [{ k: 'blackMarket' }],
    '09029': [{ k: 'uses', n: 1, trait: '枪械' }, { k: 'effect', effect: 'testBonus', value: 3, scope: 'nextTest', consume: 'test' }],
    '09036': [{ k: 'targetSearchAsset', trait: '武器', n: 9 }],
    '09068': [{ k: 'searchEncounter', n: 9, engage: true }, { k: 'clue', n: 1 }, { k: 'resourcesFromSearchEnemy' }],
    '09111': [{ k: 'b16:wildEncounter' }],
    '09115': [{ k: 'revealDecksThree' }],
    '10027': [{ k: 'b16:contingent' }],
    '10037': [{ k: 'meleeFlurry', n: 4 }],
    '10038': [{ k: 'playAsset', source: 'collection', cardName: '转瞬为神', free: true, spendAction: false }],
    '10080': [{ k: 'b16:dirtyWork' }],
    '10081': [{ k: 'clue', n: 1 }, { k: 'move', mode: 'link' }, { k: 'evade' }, { k: 'damage', n: 2 }, { k: 'removeDoom', n: 1 }],
    '10103': [{ k: 'b16:weaveSpells' }],
    '10105': [{ k: 'playAsset', source: 'collection', cardName: '黄铜仆从', free: true, spendAction: false }],
    '10112': [{ k: 'enemyAreaChoice' }],
    '11076': [{ k: 'b16:metamorph' }],
    '11079': [{ k: 'skipEncounterStep' }],
    '11114': [{ k: 'b16:willAttack' }],
    '11124': [{ k: 'setAsideNonElite' }],
    '52002': [{ k: 'extraTokenChoice' }],
    '60123': [{ k: 'pullEnemy' }],
    '60274': [{ k: 'negotiateEnemy', bonus: 2 }],
    '60282': [{ k: 'b16:cosmicConnect' }],
    '60420': [{ k: 'cancelOrRepeat' }],
    '60480': [{ k: 'b16:ultimateSacrifice' }]
  };
  var b16Requires = {
    '03306': { kind: 'insightInAnyDiscard' },
    '05231': { kind: 'bookSpellPower' },
    '06023': { kind: 'never' },
    '11076': { kind: 'metamorphAvailable' },
    '60480': { kind: 'never' }
  };
  Object.keys(b16Cards).forEach(function (id) {
    if (!P.cards[id]) return;
    var oldB16 = P.cards[id].officialScript || {};
    P.cards[id].officialScript = {
      batch: '状态/选择', ops: b16Cards[id], partial: false,
      requires: b16Requires[id] || oldB16.requires,
      action: oldB16.action, mods: oldB16.mods, pre: oldB16.pre
    };
  });

  P.cardEffectAudit = audit;

})();


































































































