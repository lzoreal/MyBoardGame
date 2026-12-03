/* 08501《亡命冰原 / Ice and Death》官方三部分手工实现。
   依据 Campaign Guide 第 10–17 页与 08501–08548 卡面。
   Part I：坠机点起步，营地庇护值与 13 个地点逐圈揭示，三议程一暮。
   Part II：九张失踪队员/故事卡压在九个未勘之地，谈判救回队员。
   Part III：渗出梦魇与八张幻灵，围攻营地或逃往山脉。
   本文件在 arkham-official-parallel.js 之后加载，整体替换旧的四处采样实现。 */
(function () {
  'use strict';
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var sc = E.SCENARIOS.oa_08501;
  if (!sc) return;
  var H = E.helpers || {};
  var P = function (x) { return 'oa_08501_' + x; };

  function living(st) { return (st.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; }); }
  function loc(st, id) { return (st.locations || {})[id] || null; }
  function log(st, s) { if (H.log) H.log(st, s); }
  function cluesAt(st, id) {
    return (st.players || []).filter(function (p) { return !p.defeated && !p.resigned && p.location === id; })
      .reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
  }
  function payAt(st, id, need) {
    var left = Number(need) || 0;
    (st.players || []).filter(function (p) { return !p.defeated && !p.resigned && p.location === id; }).forEach(function (p) {
      if (left <= 0) return;
      var take = Math.min(left, Number(p.clues) || 0);
      p.clues -= take; left -= take;
    });
    return left <= 0;
  }
  function allOn(st, id) {
    var ls = living(st);
    return ls.length > 0 && ls.every(function (p) { return p.location === id; });
  }
  function byId(st, id) { return (st.players || []).filter(function (p) { return String(p.id) === String(id); })[0]; }
  function facts(id) { return (E.CARDS || {})[id] || ((E.SCENARIO_FACTS || {})[id]) || {}; }

  var CARD = {
    crash: '08502', frozen: '08503', path: '08504', ice: '08505', broad: '08506', wastes: '08507',
    crags: '08508', graves: '08509', landing: '08510', cave: '08511', barrier: '08512', lake: '08513', crystal: '08514'
  };
  var SHELTER = {
    '08502': 0, '08503': 2, '08504': 1, '08505': 2, '08506': 4, '08507': 4, '08508': 3,
    '08509': 5, '08510': 5, '08511': 6, '08512': 7, '08513': 7, '08514': 8
  };
  var ORDER = ['08502', '08503', '08504', '08505', '08506', '08507', '08508', '08509', '08510', '08511', '08512', '08513', '08514'];
  var START = ['08502', '08503', '08504', '08505'];
  var UNCHARTED = ['08506', '08507', '08508', '08509', '08510', '08511', '08512', '08513', '08514'];
  var PARTNERS = [
    { id: '08535', name: '威廉·戴尔教授' }, { id: '08536', name: '丹佛斯' }, { id: '08537', name: '伊里亚·阿什瓦克' },
    { id: '08538', name: '玛拉·辛哈医生' }, { id: '08539', name: '艾弗里·克莱普尔' }, { id: '08540', name: '詹姆斯·“曲奇”·弗雷德里克斯' },
    { id: '08541', name: '艾米·肯斯勒博士' }, { id: '08542', name: '罗尔德·埃尔斯沃思' }, { id: '08543', name: '高田弘子' }
  ];
  var STORIES = ['08527', '08528', '08529', '08530', '08531', '08532', '08533', '08534'];
  var EIDOLONS = ['08575', '08576', '08577', '08578', '08579', '08580', '08581', '08582'];

  var LOCS = {};
  var LOC_INFO = {
    '08502': ['坠机点', 0, 2, '行动：智力或敏捷(3)在残骸中搜寻；成功则在“已回收的补给品”记录备用零件（每个剧本一次）。庇护0。'],
    '08503': ['冰冻海岸', 1, 2, '若有遭遇卡附属到冰冻海岸，冰冻海岸得到 +2 隐藏。庇护2。'],
    '08504': ['危险道路', 1, 2, '强制 - 你在危险道路的技能检定期间每揭示一个冰霜标记：受到 1 点伤害或恐惧。庇护1。'],
    '08505': ['不稳定冰盖', 1, 4, '[反应] 你在不稳定冰盖抽取一张危险诡计时，在混乱袋加入 1 个冰霜标记：取消该卡牌效果并弃掉（团队每轮一次）。庇护2。'],
    '08506': ['辽阔雪地', 2, 1, '[反应] 你成功调查辽阔雪地时，在混乱袋加入 1 个冰霜标记：额外发现 3 个线索（团队每场一次）。庇护4。'],
    '08507': ['冰封荒原', 2, 2, '在冰封荒原的每次技能检定期间，将揭示的第一个冰霜标记修正视为 -3，而不是 -1。庇护4。'],
    '08508': ['岩石峭壁', 2, 3, '强制 - 当一张诡计附属到岩石峭壁时：该诡计获得涌动（每阶段一次）。庇护3。'],
    '08509': ['雪冢', 2, 3, '[反应] 你发现雪冢最后一个线索后，将忒咳哩-哩牌库顶 3 张混洗入你的牌库：记录绿皂石（团队每剧本一次）。庇护5。'],
    '08510': ['破冰船登陆点', 2, 2, '行动：谈判，智力(4)搜索被困船只；成功则移除 1 个冰霜标记，或记录小型收音机（每剧本一次）。庇护5。'],
    '08511': ['严寒洞穴', 2, 4, '行动：在混乱袋加入 1 个冰霜标记，记录矿物标本（团队每剧本一次）。庇护6。'],
    '08512': ['屏障营地', 3, 4, '行动：谈判，意志(4)说服其他探索者；成功则记录炸药（每剧本一次）。庇护7。'],
    '08513': ['莱克营地遗址', 3, 3, '行动：战力(4)在雪地挖掘；成功则记录木制雪橇（每剧本一次）。庇护7。'],
    '08514': ['水晶洞穴', 3, 5, '行动：敏捷(5)爬上水晶墙；成功则记录瘴气水晶（每剧本一次）。庇护8。']
  };
  function mkLoc(cardId) {
    var n = LOC_INFO[cardId];
    return { id: P(cardId), cardId: cardId, name: n[0], clues: n[1], shroud: n[2], text: n[3], shelter: SHELTER[cardId],
      traits: '南极. 冰原' + (cardId === '08514' ? '. 洞穴' : ''), attachment: cardId === '08503' || cardId === '08508',
      revealed: false, inPlay: false, links: [], x: 0, y: 0 };
  }
  ORDER.forEach(function (cid, i) {
    var l = mkLoc(cid);
    l.x = 10 + (i % 7) * 14; l.y = i < 7 ? 28 : 66;
    LOCS[l.id] = l;
  });
  function link(a, b) { var A = LOCS[P(a)], B = LOCS[P(b)]; if (A && B && A.links.indexOf(B.id) < 0) { A.links.push(B.id); B.links.push(A.id); } }
  link('08502', '08503'); link('08502', '08504'); link('08503', '08504'); link('08504', '08505');
  for (var i = 0; i < UNCHARTED.length - 1; i++) link(UNCHARTED[i], UNCHARTED[i + 1]);
  // 官方地图的短支线：营地群与雪冢/破冰船之间各有捷径。
  link('08505', '08507'); link('08508', '08510'); link('08505', '08506');

  function partnerOf(st, id) {
    return (st.flags.icePartners || []).filter(function (x) { return String(x.id) === String(id); })[0] || null;
  }
  function partnerAlive(st, id) { var x = partnerOf(st, id); return !!(x && x.status === 'alive'); }
  function campId(st) { return st.flags.iceCamp || null; }
  function shelterOf(st) {
    var inv = st.inv || (st.players || []).filter(function (p) { return p && !p.defeated && !p.resigned; })[0];
    var here = inv && loc(st, inv.location);
    if (here && here.shelter != null) return Number(here.shelter) || 0;
    var c = loc(st, campId(st));
    return c ? Number(c.shelter) || 0 : (Number(st.flags.iceShelter) || 0);
  }
  function addFrost(st, n) {
    st.flags.iceFrost = (Number(st.flags.iceFrost) || 0) + (Number(n) || 1);
    log(st, '混乱袋加入 ' + (n || 1) + ' 个冰霜标记（当前 ' + st.flags.iceFrost + '）。');
  }
  function removeFrost(st) {
    if ((Number(st.flags.iceFrost) || 0) > 0) { st.flags.iceFrost -= 1; log(st, '移除 1 个冰霜标记。'); return true; }
    return false;
  }
  function addSupply(st, name) {
    st.flags.iceSupplies = st.flags.iceSupplies || [];
    if (st.flags.iceSupplies.indexOf(name) >= 0) return false;
    st.flags.iceSupplies.push(name);
    log(st, '剧本日志“已回收的补给品”记录：' + name + '。');
    return true;
  }

  function beginPartOne(st) {
    st.flags.icePart = 1;
    st.flags.iceCamp = null; st.flags.iceShelter = 0;
    st.flags.iceSupplies = []; st.flags.iceFrost = 0;
    st.flags.iceRevealed = {}; st.flags.iceRescued = [];
    st.flags.iceHidden = {}; st.flags.iceStoryDone = [];
    st.flags.icePartnerOf = {};
    st.start = P('08502');
    var part = PARTNERS.map(function (x) { return { id: x.id, name: x.name, status: 'alive', damage: 0, horror: 0 }; });
    var killed = Number(st.flags.iceKilledIndex);
    if (!(killed >= 0 && killed < part.length)) killed = Math.floor(Math.random() * part.length);
    part[killed].status = 'dead';
    st.flags.iceKilled = part[killed].id;
    st.flags.icePartners = part;
    st.locations = JSON.parse(JSON.stringify(LOCS));
    START.forEach(function (cid) {
      var l = loc(st, P(cid)); l.inPlay = true; l.revealed = true; st.flags.iceRevealed[cid] = true;
    });
    // 起始地点与未勘之地直接相连的地点，按地图说明先放入场（仍未揭示）。
    START.forEach(function (cid) {
      var l = loc(st, P(cid));
      (l.links || []).forEach(function (k) { if (!loc(st, k).inPlay) placeUncharted(st, k); });
    });
    living(st).forEach(function (p) {
      p.location = P('08502'); p.resigned = false; p.clues = 0; p.actions = 3;
      var mate = part.filter(function (x) { return x.status === 'alive' && !st.flags.icePartnerOf[x.id]; })[0];
      if (mate) st.flags.icePartnerOf[mate.id] = p.id;
    });
    st.act.stage = 1; st.act.cardId = '08521'; st.act.label = '第1幕 · 寻找扎营点'; st.act.clues = 0; st.act.progress = 0;
    st.actDefs = JSON.parse(JSON.stringify(sc.act));
    st.agenda.stage = 1; st.agenda.cardId = '08518'; st.agenda.label = '议程1 · 冷遇'; st.agenda.doom = 0; st.agenda.max = 4;
    st.agenda.stages = JSON.parse(JSON.stringify(sc.agenda));
    log(st, '坠机点：13 个地点中只有坠机点、冰冻海岸、危险道路、不稳定冰盖在场；其余 9 个未勘之地放在一边。');
    log(st, '空难夺走了 ' + part[killed].name + '；其余 8 名队员各由一名调查员陪同。');
  }

  function placeUncharted(st, id) {
    var l = loc(st, id);
    if (!l || l.inPlay) return false;
    l.inPlay = true; l.revealed = false; l.clues = Number(l.clues) || 0;
    return true;
  }

  sc.locations = LOCS;
  sc.start = P('08502'); sc.startLabel = '从坠机点开始'; sc.fidelity = 'manual';
  sc.how = '官方三部分手工化。第一部分从坠机点出发，四地点起始、九个未勘之地放在一边；进入地点时按其连接自动放入相邻未勘之地，三议程逐步收紧，最终在同一无线索地点扎营，营地庇护值越高越好。第二部分把八名失踪队员与故事卡面朝下压到九个未勘之地，通过调查、谈判与胜利区救回队员，黎明前回营地撤退。第三部分按营地位置表生成渗出梦魇，八张幻灵均分其下，击败全部幻灵或从营地花 4 线索撤退，分别进入结局 1/2。';
  sc.act = [
    { stage: 1, cardId: '08521', name: '寻找扎营点', label: '第1幕 · 寻找扎营点', clues: 0, autoAdvance: false,
      action: '所有调查员在同一无线索地点时撤退', text: '目标：找到安全的地方扎营。如果所有未被击败的调查员都撤退了，推进场景。他们撤退的地点的庇护值越高越好。' },
    { stage: 2, cardId: '08526', name: '失踪队员', label: '第2幕 · 失踪队员', clues: 0, autoAdvance: false,
      action: '救回队员并在黎明前回到营地', text: '目标：找到尽可能多的失踪探险队成员（将其加入胜利区），然后在黎明到来前回到营地。如果所有未被击败的调查员都撤退了，推进场景。' },
    { stage: 3, cardId: '08546', name: '陷入围攻！', label: '第3幕 · 陷入围攻！', clues: 0, autoAdvance: false,
      action: '击败所有幻灵，或从营地撤退', text: '目标：如果场上没有幻灵敌人，推进场景。目标：如果所有未被击败的调查员都撤退了，推进场景。' }
  ];
  sc.agenda = [
    { stage: 1, doom: 4, cardId: '08518', name: '冷遇', label: '议程1 · 冷遇' },
    { stage: 2, doom: 7, cardId: '08519', name: '深入白雪', label: '议程2 · 深入白雪' },
    { stage: 3, doom: 7, cardId: '08520', name: '没时间了', label: '议程3 · 没时间了' },
    { stage: 4, doom: 5, cardId: '08523', name: '狂风呼啸', label: '议程4 · 狂风呼啸' },
    { stage: 5, doom: 5, cardId: '08524', name: '寒冷夜晚', label: '议程5 · 寒冷夜晚' },
    { stage: 6, doom: 6, cardId: '08525', name: '疯狂与死亡', label: '议程6 · 疯狂与死亡' },
    { stage: 7, doom: 2, cardId: '08544', name: '邪灵现身', label: '议程7 · 邪灵现身' },
    { stage: 8, doom: 6, cardId: '08545', name: '冰雪深处', label: '议程8 · 冰雪深处', terminal: true }
  ];
  sc.encounters = [
    { id: '08516', cardId: '08516', key: '08516', name: '无限恐惧症', effect: 'iceFear' },
    { id: '08517', cardId: '08517', key: '08517', name: '零能见度', effect: 'iceVisibility' },
    { id: '08548', cardId: '08548', key: '08548', name: '千变幻景', effect: 'iceMirage', custom: 'iceMirage', surgeIf: 'noNightmare' },
    { id: '08515', cardId: '08515', key: '08515', name: '疾行谬物', enemy: 'e08515' },
    { id: '08522', cardId: '08522', key: '08522', name: '星之恐怖', enemy: 'e08522' }
  ];
  sc.winText = '你们在冰架深处扎下营地，救回了还能救的人；围攻的幻灵散去，或你们逃进了山脉。';
  sc.loseText = '严寒、疯狂与围攻吞没了探险队，冰原收下了你们。';

  E.ENEMIES['e08515'] = Object.assign(E.ENEMIES['e08515'] || {}, {
    key: 'e08515', cardId: '08515', name: '疾行谬物', fight: 2, evade: 4, health: 2, damage: 1, horror: 1,
    hunter: true, traits: '怪物. 幻灵', text: '猎手。强制 - 在你击败疾行谬物时：将忒咳哩-哩牌库顶 1 张混洗入你的牌库；如果你不能这么做，疾行谬物攻击你。'
  });
  E.ENEMIES['e08522'] = Object.assign(E.ENEMIES['e08522'] || {}, {
    key: 'e08522', cardId: '08522', name: '星之恐怖', fight: 4, evade: 3, health: 3, damage: 2, horror: 2,
    hunter: true, massive: true, elite: true, healthPerInvestigator: 3, traits: '怪物. 幻灵. 精英',
    text: '猎手。庞大。星之恐怖得到 +3/人生命值。星之恐怖处于重整状态时，调查员不能在星之恐怖所在地点撤退，或发现星之恐怖所在地点的线索。'
  });
  E.ENEMIES['e08547'] = Object.assign(E.ENEMIES['e08547'] || {}, {
    key: 'e08547', cardId: '08547', name: '渗出梦魇', fight: 3, evade: 3, health: 6, damage: 2, horror: 2,
    elite: true, traits: '怪物. 幻灵. 精英', underCards: [],
    text: '位于渗出梦魇所在地点的幻灵敌人移动时，其所在地点视为与营地相连。渗出梦魇底下没有正面朝下的卡牌时，其获得猎手。强制 - 在渗出梦魇被击败时：将其底下的所有正面朝下的卡牌从游戏中移除。'
  });
  EIDOLONS.forEach(function (cid) {
    var f = facts(cid);
    E.ENEMIES['e' + cid] = Object.assign(E.ENEMIES['e' + cid] || {}, {
      key: 'e' + cid, cardId: cid, name: f.name || ('幻灵 ' + cid), fight: Number(f.fight) || 3, evade: Number(f.evade) || 3,
      health: Number(f.health) || 3, damage: Number(f.damage) || 1, horror: Number(f.horror) || 1,
      traits: '怪物. 幻灵', text: f.text || '幻灵。被击败后从游戏中移除。'
    });
  });
  PARTNERS.forEach(function (x) {
    var f = facts(x.id);
    E.ENEMIES['e' + x.id] = Object.assign(E.ENEMIES['e' + x.id] || {}, {
      key: 'e' + x.id, cardId: x.id, name: x.name, fight: Number(f.fight) || 3, evade: Number(f.evade) || 3,
      health: Number(f.health) || 3, damage: Number(f.damage) || 1, horror: Number(f.horror) || 1,
      elite: true, traits: '类人. 附身. 精英', text: f.text || '附身队员。谈判后加入胜利区。'
    });
  });

  sc.hooks = sc.hooks || {};
  sc.hooks.setup = function (st) {
    st.flags = st.flags || {};
    beginPartOne(st);
  };
  sc.setup = [
    { op: 'log', text: '把坠机点、冰冻海岸、危险道路、不稳定冰盖放入场；其余 9 个未勘之地与疾行谬物、星之恐怖放在一边。' },
    { op: 'log', text: '每位调查员从坠机点开始，并选择一名未在空难中死亡的队员作为伙伴。' }
  ];

  sc.hooks.enterLocation = function (st, ctx) {
    var target = ctx && ctx.to;
    var tid = target && typeof target === 'object' ? target.id : target;
    var l = loc(st, tid); if (!l) return;
    l.revealed = true;
    st.flags.iceRevealed = st.flags.iceRevealed || {};
    st.flags.iceRevealed[l.cardId] = true;
    if (!(Number(l.clues) >= 0)) l.clues = Number(loc(st, l.id) && l.clues) || 0;
    if (st.flags.icePart === 1 || st.flags.icePart === 2) {
      (l.links || []).forEach(function (k) {
        var n = loc(st, k);
        if (n && !n.inPlay) { placeUncharted(st, k); log(st, l.name + ' 揭示：相邻的 ' + n.name + ' 从未勘之地放入场。'); }
      });
    }
    if (st.flags.icePart === 1) {
      if (l.cardId === '08509') l.greenSoap = true;
      if (l.cardId === '08507') l.firstFrostMinus3 = true;
    }
  };

  function finishPartOne(st) {
    if (st.flags.icePart !== 1 || st.flags.icePartOneDone) return;
    var camp = loc(st, campId(st));
    if (!camp) {
      var cands = Object.keys(st.locations).filter(function (k) { return st.locations[k].inPlay && st.locations[k].revealed; });
      cands.sort(function (a, b) { return (Number(st.locations[b].shelter) || 0) - (Number(st.locations[a].shelter) || 0); });
      camp = loc(st, cands[0]);
    }
    if (camp) { st.flags.iceCamp = camp.id; st.flags.iceShelter = Number(camp.shelter) || 0; }
    st.flags.icePartOneDone = true;
    log(st, '第一部分结束：营地在 ' + (camp ? camp.name : '坠机点') + '，庇护 ' + shelterOf(st) + '。');
    if (H.queueChoice) H.queueChoice(st, {
      id: 'icePart1End', title: '第一部分结束', text: '营地庇护值为 ' + shelterOf(st) + '。是否继续第二部分的失踪之夜？',
      data: {}, options: [{ key: 'continue', label: '继续第二部分' }, { key: 'stop', label: '结束本局' }]
    }); else st.pendingChoice = {
      id: 'icePart1End', title: '第一部分结束', text: '营地庇护值为 ' + shelterOf(st) + '。是否继续第二部分的失踪之夜？',
      data: {}, options: [{ key: 'continue', label: '继续第二部分' }, { key: 'stop', label: '结束本局' }]
    };
  }

  function startPartTwo(st) {
    st.flags.icePart = 2;
    st.flags.icePartOneDone = false;
    st.flags.iceHidden = {};
    st.flags.iceRescued = st.flags.iceRescued || [];
    var alive = (st.players || []).filter(function (p) { return p && !p.defeated; });
    if (!campId(st)) {
      var c = Object.keys(st.locations).filter(function (k) { return st.locations[k].inPlay; })[0];
      st.flags.iceCamp = c;
    }
    (st.flags.icePartners || []).forEach(function (x) { if (x.status === 'alive' || x.status === 'rescued') x.status = x.status === 'rescued' ? 'rescued' : 'mia'; });
    Object.keys(st.locations).forEach(function (k) {
      var l = st.locations[k]; l.inPlay = true;
      if (st.flags.iceRevealed && st.flags.iceRevealed[l.cardId]) {
        l.revealed = true; l.clues = Number((LOC_INFO[l.cardId] || [])[1]) || 0;
      } else { l.revealed = false; }
    });
    // 八名 MIA 队员各对应一张附身敌人；再加故事卡补到 9 张，逐张压到九个未勘之地。
    var pool = [];
    (st.flags.icePartners || []).forEach(function (x) { if (x.status === 'mia') pool.push({ type: 'possessed', cardId: x.id, name: x.name }); });
    STORIES.forEach(function (cid) {
      if (pool.length >= 9) return;
      var f = facts(cid); pool.push({ type: 'story', cardId: cid, name: f.name || ('故事 ' + cid) });
    });
    while (pool.length < 9) pool.push({ type: 'story', cardId: '08534', name: '心中的疯狂' });
    for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    UNCHARTED.forEach(function (cid, ix) {
      var l = loc(st, P(cid)); if (!l) return;
      st.flags.iceHidden[l.id] = pool[ix] || null;
    });
    alive.forEach(function (p) {
      p.resigned = false; p.location = campId(st); p.resources = shelterOf(st);
      p.clues = 0;
    });
    st.act.stage = 2; st.act.cardId = '08526'; st.act.label = '第2幕 · 失踪队员'; st.act.clues = 0; st.act.progress = 0;
    st.actDefs = JSON.parse(JSON.stringify(sc.act));
    st.agenda.stage = 4; st.agenda.cardId = '08523'; st.agenda.label = '议程4 · 狂风呼啸'; st.agenda.doom = 0; st.agenda.max = 5;
    st.agenda.stages = JSON.parse(JSON.stringify(sc.agenda));
    log(st, '第二部分开始：八名队员在夜里失踪。九张面朝下的卡牌被分别压在九个未勘之地下。');
  }

  function startPartThree(st) {
    st.flags.icePart = 3;
    st.flags.iceEidolons = EIDOLONS.slice();
    Object.keys(st.locations).forEach(function (k) {
      var l = st.locations[k];
      if (l.inPlay && l.revealed) l.clues = Number((LOC_INFO[l.cardId] || [])[1]) || 0;
    });
    (st.players || []).filter(function (p) { return p && !p.defeated; }).forEach(function (p) { p.resigned = false; p.location = campId(st); p.clues = 0; });
    var camp = loc(st, campId(st)); if (camp) camp.clues = 0;
    st.act.stage = 3; st.act.cardId = '08546'; st.act.label = '第3幕 · 陷入围攻！'; st.act.clues = 0; st.act.progress = 0;
    st.actDefs = JSON.parse(JSON.stringify(sc.act));
    st.agenda.stage = 7; st.agenda.cardId = '08544'; st.agenda.label = '议程7 · 邪灵现身'; st.agenda.doom = 0; st.agenda.max = 99;
    st.agenda.stages = JSON.parse(JSON.stringify(sc.agenda));
    st.enemies = (st.enemies || []).filter(function (e) { return e.key !== 'e08547' && EIDOLONS.every(function (c) { return e.key !== 'e' + c; }); });
    var spawns = nightmareSpawns(st);
    var n = Math.max(1, living(st).length);
    for (var i = 0; i < n; i++) {
      var sid = spawns[i % spawns.length];
      var e = H.spawnEnemy ? H.spawnEnemy(st, 'e08547', sid) : null;
      if (e) { e.underCards = []; e.iceNightmare = true; log(st, '渗出梦魇在 ' + loc(st, sid).name + ' 生成。'); }
    }
    // 八张幻灵均分到各渗出梦魇底下，面朝下。
    var nights = (st.enemies || []).filter(function (e) { return e.key === 'e08547'; });
    EIDOLONS.forEach(function (cid, ix) {
      if (!nights.length) return;
      var host = nights[ix % nights.length];
      host.underCards = host.underCards || [];
      host.underCards.push(cid);
    });
    log(st, '第三部分开始：' + nights.length + ' 个渗出梦魇各带面朝下幻灵，营地被围攻。');
  }

  function nightmareSpawns(st) {
    var cid = (loc(st, campId(st)) || {}).cardId || '08502';
    var table = {
      '08502': ['08507', '08506', '08508', '08510'], '08503': ['08507', '08506', '08508', '08510'],
      '08504': ['08507', '08506', '08508', '08510'], '08505': ['08507', '08506', '08508', '08510'],
      '08507': ['08509', '08511', '08513', '08512'], '08510': ['08509', '08511', '08513', '08512'],
      '08506': ['08510', '08511', '08513', '08514'], '08509': ['08510', '08511', '08513', '08514'],
      '08511': ['08510', '08509', '08512', '08514'], '08508': ['08510', '08509', '08512', '08514'],
      '08514': ['08513', '08512', '08510', '08502'], '08512': ['08513', '08514', '08509', '08502'],
      '08513': ['08512', '08514', '08511', '08502']
    };
    return (table[cid] || table['08502']).map(function (x) { return P(x); }).filter(function (k) { return !!loc(st, k); });
  }

  function finishPartTwo(st) {
    if (st.flags.icePart !== 2 || st.flags.icePartTwoDone) return;
    st.flags.icePartTwoDone = true;
    log(st, '黎明：已救回 ' + (st.flags.iceRescued || []).length + ' 名队员。');
    if (H.queueChoice) H.queueChoice(st, {
      id: 'icePart2End', title: '第二部分结束', text: '已救回 ' + (st.flags.iceRescued || []).length + ' 名队员。是否继续第三部分“陷入围攻”？',
      data: {}, options: [{ key: 'continue', label: '继续第三部分' }, { key: 'stop', label: '结束本局' }]
    }); else st.pendingChoice = {
      id: 'icePart2End', title: '第二部分结束', text: '已救回 ' + (st.flags.iceRescued || []).length + ' 名队员。是否继续第三部分“陷入围攻”？',
      data: {}, options: [{ key: 'continue', label: '继续第三部分' }, { key: 'stop', label: '结束本局' }]
    };
  }

  function finishPartThree(st, mode) {
    if (st.flags.icePartThreeDone) return;
    st.flags.icePartThreeDone = true;
    st.flags.iceEnding = mode;
    if (mode === 'win') {
      if (H.endGame) H.endGame(st, 'win', '结局1：最后的幻灵倒下，瘴气般的身体融成墨状五彩液体。你们守住了营地，也知道了冰下有什么。');
    } else {
      if (H.endGame) H.endGame(st, 'win', '结局2：你们沿冰架裂缝间的小路撤进山脉，把脚印留在身后。你们逃了出来。');
    }
  }

  function revealHidden(st, l, inv) {
    var card = (st.flags.iceHidden || {})[l.id];
    if (!card) return { ok: false, text: '这个地点底下没有面朝下的卡牌。' };
    var need = Math.max(1, living(st).length);
    if (cluesAt(st, l.id) < need) return { ok: false, text: '需要共同花费 ' + need + ' 个线索。' };
    if (!payAt(st, l.id, need)) return { ok: false, text: '线索不足。' };
    delete st.flags.iceHidden[l.id];
    if (card.type === 'possessed') {
      var e = H.spawnEnemy ? H.spawnEnemy(st, 'e' + card.cardId, l.id) : null;
      if (e) { e.iceRes = 0; e.icePartner = card.cardId; e.engaged = true; e.engagedWith = [inv.id]; }
      log(st, '翻开的卡牌是附身的 ' + card.name + '：它在你面前显形并交战。');
      return { ok: true, text: card.name + ' 被附身，成为敌人。' };
    }
    st.flags.iceStoryDone = st.flags.iceStoryDone || [];
    st.flags.iceStoryDone.push(card.cardId);
    if (card.cardId === '08527') { addFrost(st, 1); }
    else if (card.cardId === '08528') { if (H.takeDamage) H.takeDamage(st, inv, 1); }
    else if (card.cardId === '08529') { if (H.takeHorror) H.takeHorror(st, inv, 1); }
    else if (card.cardId === '08530') { addFrost(st, 1); }
    else if (card.cardId === '08531') { if (H.takeHorror) H.takeHorror(st, inv, 2); }
    else if (card.cardId === '08532') { if (H.addDoom) H.addDoom(st, 1); }
    else if (card.cardId === '08533') { if (H.takeDamage) H.takeDamage(st, inv, 2); }
    else if (card.cardId === '08534') { if (H.takeHorror) H.takeHorror(st, inv, 1); if (H.addDoom) H.addDoom(st, 1); }
    log(st, '翻开的卡牌是故事：' + card.name + '。');
    return { ok: true, text: '故事：' + card.name };
  }

  var PARLEY = {
    '08535': { stat: 'int', diff: 0, threshold: 3, mode: 'discard', label: '谈判：弃最多 2 张手牌换取戴尔教授信任' },
    '08536': { stat: null, diff: 0, threshold: 3, mode: 'danforth', label: '谈判：听丹佛斯胡言乱语' },
    '08537': { stat: 'agi', diff: 2, threshold: 2, mode: 'margin', label: '谈判：敏捷(2) 溜过安雨与伊里亚交谈' },
    '08538': { stat: 'will', diff: 2, threshold: 2, mode: 'margin', label: '谈判：意志(2) 让辛哈医生冷静' },
    '08539': { stat: 'will', diff: 5, threshold: 1, mode: 'flat', label: '谈判：意志(5) 让克莱普尔停止胡言乱语' },
    '08540': { stat: 'combat', diff: 2, threshold: 2, mode: 'margin', label: '谈判：战力(2) 夺走曲奇的枪' },
    '08541': { stat: 'int', diff: 2, threshold: 2, mode: 'margin', label: '谈判：智力(2) 说服肯斯勒博士' },
    '08542': { stat: 'combat', diff: 5, threshold: 1, mode: 'flat', label: '谈判：战力(5) 让埃尔斯沃思放下石头' },
    '08543': { stat: null, diff: 0, threshold: 5, mode: 'spend', label: '谈判：花最多 3 资源换取高田弘子信任' }
  };

  function parleyEnemy(st, e, inv, ab) {
    var spec = PARLEY[e.cardId]; if (!spec) return { ok: false, text: '这个敌人不能谈判。' };
    var per = Math.max(1, living(st).length);
    var need = spec.threshold * per;
    function addRes(n) {
      e.iceRes = (Number(e.iceRes) || 0) + n;
      log(st, e.name + ' 上放置 ' + n + ' 资源（' + e.iceRes + '/' + need + '）。');
      if (e.iceRes >= need) {
        e.defeated = true; e.health = 0; e.engaged = false; e.inVictory = true;
        st.victoryDisplay = st.victoryDisplay || [];
        st.victoryDisplay.push({ id: e.cardId, name: e.name, victory: 1, source: 'enemy' });
        st.victoryXp = (Number(st.victoryXp) || 0) + 1;
        st.flags.iceRescued = st.flags.iceRescued || [];
        st.flags.iceRescued.push(e.cardId);
        var mate = partnerOf(st, e.cardId); if (mate) mate.status = 'rescued';
        st.enemies = (st.enemies || []).filter(function (x) { return x.id !== e.id; });
        log(st, e.name + ' 被救回，加入胜利区。');
        return { ok: true, text: e.name + ' 已被救回！' };
      }
      return { ok: true, text: '在 ' + e.name + ' 上放置 ' + n + ' 资源。' };
    }
    if (spec.mode === 'spend') {
      var pay = Math.min(3, Number(inv.resources) || 0);
      if (pay <= 0) return { ok: false, text: '没有资源可花。' };
      inv.resources -= pay;
      return addRes(pay);
    }
    if (spec.mode === 'discard') {
      var cards = (inv.hand || []).length;
      var n = Math.min(2, cards);
      if (!n) return { ok: false, text: '手里没有可弃的卡牌。' };
      for (var i = 0; i < n; i++) inv.hand.pop();
      return addRes(n);
    }
    if (spec.mode === 'danforth') {
      var draw = Math.min(2, Number(st.flags.iceTekeli) || 2);
      st.flags.iceTekeli = Math.max(0, (Number(st.flags.iceTekeli) || 2) - draw);
      log(st, '抽取忒咳哩-哩 ' + draw + ' 张。');
      return addRes(draw);
    }
    if (!spec.stat) return addRes(spec.threshold);
    return H.runTestThen(st, spec.stat, spec.diff, st.rng || Math.random, { inv: inv }, function (ok, by) {
      if (!ok) {
        if (H.enemyAttackNow) H.enemyAttackNow(st, e, inv);
        return { ok: true, text: '谈判失败，' + e.name + ' 攻击你。' };
      }
      var flow = st.testFlow || {};
      var margin = Math.max(0, (Number(flow.total) || 0) - (Number(flow.difficulty) || 0));
      if (spec.mode === 'margin') return addRes(1 + margin);
      return addRes(spec.threshold);
    });
  }

  sc.locationAbilitiesFor = function (st, l, inv) {
    if (!l || !inv || l.inPlay === false) return [];
    var out = [], cid = String(l.cardId);
    if (st.flags.icePart === 1) {
      if (allOn(st, l.id) && !(Number(l.clues) > 0)) {
        out.push({
          label: '行动：撤退并在' + l.name + '扎营', cost: 1,
          can: function () { return ''; },
          use: function (state, who) {
            state.flags.iceCamp = l.id; state.flags.iceShelter = Number(l.shelter) || 0;
            living(state).forEach(function (p) { p.resigned = true; });
            log(state, who.name + ' 在 ' + l.name + '（庇护 ' + (Number(l.shelter) || 0) + '）扎营，所有调查员撤退。');
            finishPartOne(state);
            return { ok: true, text: '你们在 ' + l.name + ' 扎营。' };
          }
        });
      }
    }
    if (st.flags.icePart === 2) {
      var hidden = (st.flags.iceHidden || {})[l.id];
      if (hidden) {
        out.push({
          label: '快速：查看地点底下的面朝下卡牌（共同花费 ' + Math.max(1, living(st).length) + ' 线索）', cost: 0,
          can: function () { return cluesAt(st, l.id) >= Math.max(1, living(st).length) ? '' : '线索不足'; },
          use: function (state, who) { return revealHidden(state, l, who); }
        });
      }
      (st.enemies || []).filter(function (e) { return e.location === l.id && e.icePartner && !e.defeated; }).forEach(function (e) {
        var spec = PARLEY[e.cardId];
        out.push({
          label: spec ? spec.label : ('谈判 ' + e.name), cost: 1,
          can: function () { return ''; },
          use: function (state, who) { return parleyEnemy(state, e, who); }
        });
      });
      if (l.id === campId(st)) {
        out.push({
          label: '行动：在营地撤退', cost: 1,
          can: function () { return ''; },
          use: function (state, who) {
            who.resigned = true;
            log(state, who.name + ' 回到营地，等待黎明。');
            if (!living(state).length) finishPartTwo(state);
            return { ok: true, text: '你在营地等待黎明。' };
          }
        });
      }
    }
    if (st.flags.icePart === 3 && l.id === campId(st)) {
      out.push({
        label: '行动：在营地共同花费 4 个线索撤退', cost: 1,
        can: function () { return cluesAt(st, l.id) >= 4 ? '' : '营地需要 4 个线索'; },
        use: function (state, who) {
          if (!payAt(state, l.id, 4)) return { ok: false, text: '线索不足。' };
          living(state).forEach(function (p) { p.resigned = true; });
          log(state, '你们从营地沿裂缝小路撤向山脉。');
          finishPartThree(state, 'flee');
          return { ok: true, text: '你们撤向山脉。' };
        }
      });
    }

    // 地点卡面能力。
    var once = function (key) { st.flags.iceOnce = st.flags.iceOnce || {}; return !st.flags.iceOnce[key]; };
    var doOnce = function (key) { st.flags.iceOnce = st.flags.iceOnce || {}; st.flags.iceOnce[key] = true; };
    if (cid === '08502') out.push({
      label: '行动：在残骸中搜寻（智力或敏捷 3）', cost: 1,
      can: function () { return once('08502') ? '' : '每个剧本只能成功一次'; },
      use: function (state, who) {
        return H.runTestThen(state, 'int', 3, state.rng || Math.random, { inv: who }, function (ok) {
          if (!ok) return { ok: true, text: '搜寻失败。' };
          if (addSupply(state, '备用零件')) doOnce('08502');
          return { ok: true, text: '找到备用零件。' };
        });
      }
    });
    if (cid === '08510') out.push({
      label: '行动：谈判 智力(4) 搜索被困船只', cost: 1,
      can: function () { return once('08510') ? '' : '每个剧本只能成功一次'; },
      use: function (state, who) {
        return H.runTestThen(state, 'int', 4, state.rng || Math.random, { inv: who }, function (ok) {
          if (!ok) return { ok: true, text: '搜索失败。' };
          if (!removeFrost(state)) addSupply(state, '小型收音机'); else addSupply(state, '小型收音机');
          doOnce('08510');
          return { ok: true, text: '找到小型收音机。' };
        });
      }
    });
    if (cid === '08511') out.push({
      label: '行动：加入 1 冰霜标记并取得矿物标本', cost: 1,
      can: function () { return once('08511') ? '' : '团队每剧本一次'; },
      use: function (state) { addFrost(state, 1); addSupply(state, '矿物标本'); doOnce('08511'); return { ok: true, text: '取得矿物标本。' }; }
    });
    if (cid === '08512') out.push({
      label: '行动：谈判 意志(4) 说服探索者', cost: 1,
      can: function () { return once('08512') ? '' : '每个剧本只能成功一次'; },
      use: function (state, who) {
        return H.runTestThen(state, 'will', 4, state.rng || Math.random, { inv: who }, function (ok) {
          if (!ok) return { ok: true, text: '说服失败。' };
          addSupply(state, '炸药'); doOnce('08512');
          return { ok: true, text: '取得炸药。' };
        });
      }
    });
    if (cid === '08513') out.push({
      label: '行动：战力(4) 在雪地挖掘', cost: 1,
      can: function () { return once('08513') ? '' : '每个剧本只能成功一次'; },
      use: function (state, who) {
        return H.runTestThen(state, 'combat', 4, state.rng || Math.random, { inv: who }, function (ok) {
          if (!ok) return { ok: true, text: '挖掘失败。' };
          addSupply(state, '木制雪橇'); doOnce('08513');
          return { ok: true, text: '取得木制雪橇。' };
        });
      }
    });
    if (cid === '08514') out.push({
      label: '行动：敏捷(5) 爬上水晶墙', cost: 1,
      can: function () { return once('08514') ? '' : '每个剧本只能成功一次'; },
      use: function (state, who) {
        return H.runTestThen(state, 'agi', 5, state.rng || Math.random, { inv: who }, function (ok) {
          if (!ok) return { ok: true, text: '攀爬失败。' };
          addSupply(state, '瘴气水晶'); doOnce('08514');
          return { ok: true, text: '取得瘴气水晶。' };
        });
      }
    });
    if (cid === '08509') out.push({
      label: '反应：发现雪冢最后线索后取绿皂石', cost: 0,
      can: function () { return (Number(l.clues) === 0 && once('08509')) ? '' : '需先发现雪冢最后一个线索'; },
      use: function (state) {
        if (!once('08509')) return { ok: false, text: '已经取过。' };
        addSupply(state, '绿皂石'); doOnce('08509'); return { ok: true, text: '取得绿皂石。' };
      }
    });
    return out;
  };
  sc.locationAbilityFor = sc.locationAbilitiesFor;

  sc.tokenModifier = function (st, token) {
    var s = shelterOf(st);
    if (token === 'skull') return -Math.ceil(s / 2);
    if (token === 'cultist') return -2;
    if (token === 'tablet') return -3;
    if (token === 'elder_thing') return -4;
    return 0;
  };

  sc.hooks.testResolved = function (st, ctx) {
    if (!ctx || ctx.success) return;
    if (ctx.token === 'cultist') {
      if (Number(st.flags.iceTekeli) > 0) { st.flags.iceTekeli -= 1; log(st, '邪教徒：将忒咳哩-哩牌库顶 1 张混洗入牌库。'); }
      else if (H.takeHorror) H.takeHorror(st, ctx.inv, 1);
    }
    if (ctx.token === 'elder_thing' && Number(ctx.successBy) <= -3 && H.addDoom) H.addDoom(st, 1);
  };

  sc.hooks.agendaAdvanced = function (st, ctx) {
    if (!ctx) return;
    if (ctx.stage === 2) {
      var lead = living(st)[0];
      if (lead && H.spawnEnemy) {
        var e15 = H.spawnEnemy(st, 'e08515', lead.location);
        if (e15) log(st, '冷遇：疾行谬物在 ' + (loc(st, lead.location) || {}).name + ' 生成。');
      }
    }
    if (ctx.stage === 3) {
      var best = Object.keys(st.locations).filter(function (k) { return st.locations[k].revealed && st.locations[k].inPlay; });
      best.sort(function (a, b) { return (Number(st.locations[b].shelter) || 0) - (Number(st.locations[a].shelter) || 0); });
      if (best[0] && H.spawnEnemy) {
        var e22 = H.spawnEnemy(st, 'e08522', best[0]);
        if (e22) log(st, '深入白雪：星之恐怖在 ' + st.locations[best[0]].name + ' 生成。');
      }
    }
    if (ctx.stage === 4) {
      var cands = Object.keys(st.locations).filter(function (k) {
        var l = st.locations[k];
        return l.inPlay && l.revealed && !(Number(l.clues) > 0);
      });
      cands.sort(function (a, b) { return (Number(st.locations[b].shelter) || 0) - (Number(st.locations[a].shelter) || 0); });
      var target = cands[0] || P('08502');
      st.flags.iceCamp = target; st.flags.iceShelter = Number((loc(st, target) || {}).shelter) || 0;
      living(st).forEach(function (p) { p.location = target; p.resigned = true; });
      log(st, '没时间了：所有调查员移动到 ' + (loc(st, target) || {}).name + ' 并立即撤退。');
      finishPartOne(st);
    }
    if (ctx.stage === 5 || ctx.stage === 6) {
      var under = Object.keys(st.flags.iceHidden || {});
      if (under.length) {
        var pick = under[Math.floor(Math.random() * under.length)];
        var card = st.flags.iceHidden[pick];
        log(st, '查看 ' + (loc(st, pick) || {}).name + ' 底下的一张面朝下卡牌：' + (card && card.name) + '（不结算）。');
      }
    }
    if (ctx.stage === 7) {
      living(st).forEach(function (p) { if (H.defeatInvestigator) H.defeatInvestigator(st, p, '疯狂与死亡'); else p.defeated = true; });
      if (H.endGame) H.endGame(st, 'lose', '议程“疯狂与死亡”走完：幸存者在风暴中一个接一个倒下。');
    }
    if (ctx.stage === 8 && !ctx.terminal) {
      if (H.queueChoice) H.queueChoice(st, {
        id: 'iceAgenda7', title: '邪灵现身', text: '调查员队长必须选择一项。', data: {},
        options: [{ key: 'frost', label: '在混乱袋加入 1 个冰霜标记' }, { key: 'tekeli', label: '每位调查员混洗 2 张忒咳哩-哩' }]
      }); else st.pendingChoice = {
        id: 'iceAgenda7', title: '邪灵现身', text: '调查员队长必须选择一项。', data: {},
        options: [{ key: 'frost', label: '在混乱袋加入 1 个冰霜标记' }, { key: 'tekeli', label: '每位调查员混洗 2 张忒咳哩-哩' }]
      };
    }
    if (ctx.stage === 8 && ctx.terminal) {
      living(st).forEach(function (p) { if (H.defeatInvestigator) H.defeatInvestigator(st, p, '冰雪深处'); else p.defeated = true; });
      if (H.endGame) H.endGame(st, 'lose', '议程“冰雪深处”走完：冰层合拢，探险队再没有出来。');
    }
  };

  sc.hooks.doomPlaced = function (st) {
    if (st.flags.icePart !== 3 || !st.agenda || st.agenda.stage !== 7) return;
    var nights = (st.enemies || []).filter(function (e) { return e.key === 'e08547' && (e.underCards || []).length; });
    if (!nights.length) { st.agenda.max = 2; return; }
    while (Number(st.agenda.doom) >= 2) {
      st.agenda.doom = Number(st.agenda.doom) - 2;
      nights.sort(function (a, b) { return (b.underCards || []).length - (a.underCards || []).length; });
      var host = nights[0], under = host.underCards || [];
      var cid = under.splice(Math.floor(Math.random() * under.length), 1)[0];
      var e = H.spawnEnemy ? H.spawnEnemy(st, 'e' + cid, host.location) : null;
      if (e) { e.iceEidolon = true; log(st, '邪灵现身：' + e.name + ' 从 ' + (loc(st, host.location) || {}).name + ' 的梦魇底下生成。'); }
      nights = (st.enemies || []).filter(function (x) { return x.key === 'e08547' && (x.underCards || []).length; });
      if (!nights.length) { st.agenda.max = 2; break; }
    }
  };

  sc.hooks.roundEnd = function (st) {
    if (st.phase === 'ended') return;
    if (st.flags.icePart === 1) {
      if (living(st).length && living(st).every(function (p) { return p.resigned; })) finishPartOne(st);
    } else if (st.flags.icePart === 2) {
      if (living(st).length && living(st).every(function (p) { return p.resigned; })) finishPartTwo(st);
    } else if (st.flags.icePart === 3) {
      var eid = (st.enemies || []).filter(function (e) { return e.key === 'e08547' || EIDOLONS.some(function (c) { return e.key === 'e' + c; }); });
      if (!eid.length) finishPartThree(st, 'win');
    }
  };

  sc.hooks.choiceResolved = function (st) {
    var c = st.pendingChoice; if (!c) return false;
    if (c.id === 'icePart1End') {
      st.pendingChoice = null;
      if (String(c.choice) === 'continue') startPartTwo(st);
      else if (H.endGame) H.endGame(st, 'win', '第一部分完成：你们在庇护 ' + shelterOf(st) + ' 的营地扎营。');
      return true;
    }
    if (c.id === 'icePart2End') {
      st.pendingChoice = null;
      if (String(c.choice) === 'continue') startPartThree(st);
      else if (H.endGame) H.endGame(st, 'win', '第二部分完成：救回 ' + (st.flags.iceRescued || []).length + ' 名队员。');
      return true;
    }
    if (c.id === 'iceAgenda7') {
      st.pendingChoice = null;
      if (String(c.choice) === 'frost') addFrost(st, 1);
      else living(st).forEach(function (p) {
        if (Number(st.flags.iceTekeli) >= 2) { st.flags.iceTekeli -= 2; log(st, p.name + ' 混洗 2 张忒咳哩-哩入牌库。'); }
        else if (H.takeDamage && H.takeHorror) { H.takeDamage(st, p, 1); H.takeHorror(st, p, 1); }
      });
      return true;
    }
    if (c.id === 'iceFear') {
      st.pendingChoice = null;
      var ch = String(c.choice);
      if (ch === 'horror') { if (H.takeHorror) H.takeHorror(st, byId(st, c.inv), Number(c.data.margin) || 1); }
      else if (ch === 'clues') {
        var l = loc(st, (byId(st, c.inv) || {}).location);
        if (l) { l.clues = (Number(l.clues) || 0) + 2; log(st, l.name + ' 放置 2 个线索。'); }
      } else addFrost(st, 1);
      return true;
    }
    return false;
  };

  E.registerEncounterEffect('iceFear', function (st, card, rng, inv) {
    var s = shelterOf(st);
    if (H.runTestThen) {
      H.runTestThen(st, 'will', Math.max(1, s), rng || Math.random, { inv: inv }, function (ok) {
        if (ok) return { ok: true, text: '你压住了恐惧。' };
        var flow = st.testFlow || {};
        var margin = Math.max(1, (Number(flow.difficulty) || 0) - (Number(flow.total) || 0));
        var choice = { id: 'iceFear', inv: inv.id, invName: inv.name, title: '无限恐惧症', text: '意志(' + s + ')失败。选择一项：', data: { margin: margin },
          options: [{ key: 'horror', label: '受到 ' + margin + ' 点恐惧' }, { key: 'clues', label: '在本地点放置 2 个线索' }, { key: 'frost', label: '加入 1 个冰霜标记' }] };
        if (H.queueChoice) H.queueChoice(st, choice); else st.pendingChoice = choice;
        return { ok: true, text: '选择失败后果。' };
      });
    }
  });
  E.registerEncounterEffect('iceVisibility', function (st, card, rng, inv) {
    var l = loc(st, inv.location);
    if (l) { l.zeroVisibility = true; log(st, '零能见度附属到 ' + l.name + '：离开需额外 1 行动，回合末敏捷(2)弃掉。'); }
  });
  E.registerEncounterEffect('iceMirage', function (st, card, rng, inv) {
    var nights = (st.enemies || []).filter(function (e) { return e.key === 'e08547'; });
    if (!nights.length) { log(st, '没有渗出梦魇：千变幻景涌动。'); if (H.addDoom) H.addDoom(st, 1); return; }
    var base = loc(st, inv.location);
    var best = nights[0], bestD = 99;
    nights.forEach(function (e) {
      var el = loc(st, e.location); if (!el || !base) return;
      var d = el.links.indexOf(base.id) >= 0 ? 1 : Math.abs((el.x || 0) - (base.x || 0)) + Math.abs((el.y || 0) - (base.y || 0));
      if (d < bestD) { bestD = d; best = e; }
    });
    var under = best.underCards || [];
    if (!under.length) { log(st, best.name + ' 底下没有面朝下的卡牌。'); return; }
    var ix = Math.floor(Math.random() * under.length);
    var cid = under.splice(ix, 1)[0];
    var e = H.spawnEnemy ? H.spawnEnemy(st, 'e' + cid, best.location) : null;
    if (e) {
      e.engaged = true; e.engagedWith = [inv.id]; e.iceEidolon = true;
      log(st, '千变幻景翻出 ' + e.name + '，生成在 ' + (loc(st, best.location) || {}).name + ' 并与你交战。');
    }
  });

  sc.beginPartTwo = startPartTwo;
  sc.beginPartThree = startPartThree;
  sc.finishPartOne = finishPartOne;
  sc.partnerOf = partnerOf;
})();
