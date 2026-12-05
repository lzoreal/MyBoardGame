/* ============================================================
   诡镇奇谈（Arkham Horror LCG 风格）规则引擎
   ------------------------------------------------------------
   单人调查员、3 行动/回合、混沌袋检定、地点线索、遭遇牌、
   敌人交战、密谋/议程、第一章「集结号」完整流程与战役状态。
   卡面与剧本文案为原创，不复制官方插画与原文。
   ============================================================ */

window.ArkhamEngine = (function () {
  const CHAOS = ['+1', '0', '-1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'cultist', 'tablet', 'auto', 'elder'];
  const TOKEN_LABEL = {
    'skull': '骷髅', 'cultist': '信徒', 'tablet': '石碑', 'auto': '自动失败', 'elder': '古神印记',
    'elder_thing': '古神印记',
    'chain': '锁链', 'hunter_horror': '追猎恐魔'
  };
  const TOKEN_MOD = { 'skull': -2, 'cultist': -2, 'tablet': -3, 'auto': -99, 'elder': 1, 'chain': -1, 'hunter_horror': 0 };

  const CARDS = {
    pistol: { type: 'asset', name: '旧式手枪', cost: 3, combat: 1, damage: 1, text: '战力 +1，战斗造成 +1 伤害。' },
    flashlight: { type: 'asset', name: '手电筒', cost: 2, intellect: 2, actionEffect: 'flashlight', actionCost: 1, exhaust: true, text: '智力 +2。行动：照亮当前地点，本次调查检定 +1。' },
    knife: { type: 'asset', name: '小刀', cost: 1, combat: 1, text: '战力 +1。' },
    charm: { type: 'asset', name: '护身符', cost: 2, will: 1, sanitySoak: 2, text: '意志 +1，可抵消 2 点恐惧。' },
    ally: { type: 'asset', name: '老友', cost: 4, combat: 1, healthSoak: 1, sanitySoak: 1, text: '战力 +1，可各抵消 1 点伤害与恐惧。' },
    revolver: { type: 'asset', name: '连发左轮', cost: 4, combat: 2, damage: 1, text: '战力 +2，战斗造成 +1 伤害。' },
    book: { type: 'asset', name: '旧词典', cost: 3, intellect: 2, text: '智力 +2。' },
    medkit: { type: 'asset', name: '医疗包', cost: 2, healthSoak: 2, actionEffect: 'medkit', actionCost: 1, uses: 2, text: '可抵消 2 点伤害。行动：回复 1 点伤害，可用 2 次。' },
    rosary: { type: 'asset', name: '旧念珠', cost: 2, will: 1, sanitySoak: 2, text: '意志 +1，可抵消 2 点恐惧，耗尽后离场。' },
    firstAid: { type: 'event', name: '急救', cost: 2, effect: 'healDamage', text: '回复 2 点伤害。' },
    calm: { type: 'event', name: '镇静剂', cost: 1, effect: 'healHorror', text: '回复 2 点恐惧。' },
    smash: { type: 'event', name: '猛击', cost: 1, effect: 'smash', text: '对当前地点的敌人造成 2 点伤害。' },
    vicious: { type: 'event', name: '狠击', cost: 2, effect: 'smash3', text: '对当前地点的敌人造成 3 点伤害。' },
    lucky: { type: 'event', name: '侥幸', cost: 1, effect: 'lucky', text: '下一次检定 +2。' },
    insight: { type: 'event', name: '洞察', cost: 1, effect: 'clue', text: '在当前地点发现 1 个线索。' },
    dash: { type: 'event', name: '疾行', cost: 1, effect: 'evade', text: '自动闪避当前地点的一个敌人。' },
    windfall: { type: 'event', name: '外快', cost: 0, effect: 'money', text: '获得 3 点资源。' },
    notes: { type: 'event', name: '速记', cost: 0, effect: 'draw', text: '抽 2 张牌。' }
  };

  const INVESTIGATORS = [
    {
      id: 'detective', name: '罗伊·贝克', role: '私家侦探', color: '#3f7fe0', faction: 'guardian',
      stats: { will: 3, int: 3, combat: 4, agi: 2 }, health: 9, sanity: 5, ability: 'roland',
      abilityText: '击败敌人后，可在所在地点发现 1 个线索。',
      deck: ['revolver', 'pistol', 'knife', 'knife', 'flashlight', 'charm', 'ally', 'medkit', 'firstAid', 'calm', 'vicious', 'smash', 'insight', 'insight', 'dash', 'lucky', 'windfall', 'notes']
    },
    {
      id: 'scholar', name: '黛西·沃', role: '图书管理员', color: '#8b5cf6', faction: 'seeker',
      stats: { will: 2, int: 5, combat: 2, agi: 3 }, health: 5, sanity: 9, ability: 'scholar',
      abilityText: '每回合第一次调查少花 1 个行动点。',
      deck: ['flashlight', 'book', 'knife', 'charm', 'rosary', 'ally', 'medkit', 'calm', 'calm', 'insight', 'insight', 'insight', 'dash', 'lucky', 'notes', 'notes', 'smash', 'vicious']
    },
    {
      id: 'medium', name: '艾格尼丝·贝', role: '灵媒', color: '#e2564a', faction: 'mystic',
      stats: { will: 4, int: 3, combat: 2, agi: 3 }, health: 6, sanity: 8, ability: 'agnes',
      abilityText: '每次受到恐惧后，对当前地点的敌人造成 1 点伤害。',
      deck: ['rosary', 'charm', 'knife', 'flashlight', 'ally', 'medkit', 'calm', 'calm', 'vicious', 'smash', 'insight', 'dash', 'dash', 'windfall', 'windfall', 'notes', 'lucky', 'pistol']
    },
    {
      id: 'reporter', name: '温蒂·亚当', role: '记者', color: '#2f9e63', faction: 'survivor',
      stats: { will: 3, int: 3, combat: 2, agi: 4 }, health: 7, sanity: 7, ability: 'wendy',
      abilityText: '每回合第一次检定失败时，自动重抽一个混沌标记（自动失败除外）。',
      deck: ['knife', 'revolver', 'flashlight', 'charm', 'ally', 'medkit', 'calm', 'insight', 'insight', 'dash', 'dash', 'vicious', 'windfall', 'windfall', 'lucky', 'notes', 'pistol', 'book']
    },
    {
      id: 'guardian', name: '马克·哈里根', role: '退伍保安', color: '#c9a45c', faction: 'guardian',
      stats: { will: 3, int: 2, combat: 4, agi: 2 }, health: 10, sanity: 6, ability: 'guardian',
      abilityText: '每回合第一次受到伤害时，少受 1 点伤害。',
      deck: ['revolver', 'revolver', 'knife', 'knife', 'medkit', 'ally', 'firstAid', 'firstAid', 'calm', 'smash', 'vicious', 'insight', 'dash', 'windfall', 'notes', 'notes', 'lucky', 'book']
    },
    {
      id: 'survivor', name: '诺拉·克莱', role: '流浪者', color: '#7a9e5a', faction: 'survivor',
      stats: { will: 4, int: 2, combat: 3, agi: 4 }, health: 8, sanity: 7, ability: 'survivor',
      abilityText: '每次实际受到伤害后，获得 1 点资源。',
      deck: ['flashlight', 'flashlight', 'knife', 'knife', 'rosary', 'ally', 'medkit', 'firstAid', 'calm', 'calm', 'insight', 'insight', 'dash', 'dash', 'windfall', 'notes', 'notes', 'lucky']
    }
  ];

  const LOCATIONS = {
    study: { name: '书房', shroud: 2, clues: 2, x: 18, y: 52, links: ['hallway'], text: '一张堆满书稿的橡木桌，抽屉半开着。' },
    hallway: { name: '走廊', shroud: 1, clues: 1, x: 42, y: 52, links: ['study', 'foyer', 'attic', 'cellar'], text: '狭长的走廊，尽头有两扇门。' },
    foyer: { name: '门厅', shroud: 1, clues: 1, x: 66, y: 70, links: ['hallway', 'parlor'], text: '大门虚掩着，门外的雨声忽远忽近。' },
    parlor: { name: '客厅', shroud: 2, clues: 2, x: 80, y: 48, links: ['foyer'], text: '壁炉早已熄灭，地毯上有一道拖痕。' },
    attic: { name: '阁楼', shroud: 3, clues: 2, x: 42, y: 20, links: ['hallway'], text: '灰尘里堆着旧箱子，头顶有抓挠声。' },
    cellar: { name: '地下室', shroud: 4, clues: 2, x: 42, y: 84, links: ['hallway'], text: '潮气逼人，石阶通向更深的黑暗。' }
  };

  const ENEMIES = {
    rats: { name: '鼠群', fight: 1, evade: 2, health: 1, damage: 1, horror: 0 },
    ghoul: { name: '食尸鬼', fight: 3, evade: 2, health: 2, damage: 1, horror: 1 },
    ghost: { name: '游魂', fight: 4, evade: 3, health: 3, damage: 1, horror: 2 },
    priest: { name: '食尸鬼祭司', fight: 3, evade: 3, health: 4, damage: 1, horror: 1, boss: true },
    masked: { name: '蒙面主持者', fight: 4, evade: 3, health: 6, damage: 2, horror: 2, boss: true },
    larva: { name: '深渊幼虫', fight: 2, evade: 2, health: 2, damage: 1, horror: 0 },
    faceless: { name: '无面信徒', fight: 3, evade: 2, health: 3, damage: 1, horror: 2 },
    shadow: { name: '粘稠暗影', fight: 4, evade: 4, health: 3, damage: 0, horror: 2 },
    devourer: { name: '深渊吞噬者', fight: 5, evade: 3, health: 8, damage: 3, horror: 2, boss: true }
  };

  const ENCOUNTERS = [
    { key: 'rats', name: '鼠群涌动', text: '一群老鼠从墙缝里涌出来。' },
    { key: 'ghoul', name: '食尸鬼', text: '腐臭的气息逼近，它从阴影里爬出。' },
    { key: 'hands', name: '抓握之手', text: '意志检定（3）：失败受到 1 点伤害。' },
    { key: 'fear', name: '恐惧侵袭', text: '意志检定（4）：失败受到 2 点恐惧。' },
    { key: 'mist', name: '迷雾笼罩', text: '智力检定（3）：失败失去 1 个行动点。' },
    { key: 'ambush', name: '伏击', text: '敏捷检定（3）：失败受到 1 点伤害。' },
    { key: 'whisper', name: '疯狂低语', text: '意志检定（3）：失败受到 1 点恐惧，议程 +1  doom。' },
    { key: 'collapse', name: '地板坍塌', text: '敏捷检定（4）：失败受到 2 点伤害。' },
    { key: 'ritual', name: '黑暗仪式', text: '议程 +1 doom。' },
    { key: 'ghost', name: '游魂', text: '一个模糊的身影穿过墙壁。' }
  ];

  /* ---------- 第二章：午夜狂欢 ---------- */
  const CITY_LOCATIONS = {
    northside: { name: '北区', shroud: 2, clues: 1, x: 18, y: 32, links: ['university', 'downtown'], text: '湿漉漉的街道，煤气灯在雾里发黄。' },
    university: { name: '大学', shroud: 2, clues: 1, x: 40, y: 16, links: ['northside', 'downtown'], text: '图书馆还亮着灯，门缝里透出纸页翻动的声音。' },
    downtown: { name: '市中心', shroud: 2, clues: 1, x: 61, y: 36, links: ['northside', 'university', 'easttown', 'church'], text: '午夜前的最后一批行人匆匆走过十字路口。' },
    easttown: { name: '东城', shroud: 3, clues: 1, x: 82, y: 26, links: ['downtown', 'docks'], text: '仓库区一片死寂，只有铁皮在风里响。' },
    docks: { name: '码头', shroud: 3, clues: 1, x: 86, y: 64, links: ['easttown', 'church'], text: '潮水拍着木桩，雾气里有人影在卸货。' },
    riverside: { name: '河岸', shroud: 3, clues: 1, x: 20, y: 70, links: ['northside', 'church'], text: '河面浮着油光，对岸的钟声传得很慢。' },
    church: { name: '南教堂', shroud: 4, clues: 1, x: 54, y: 82, links: ['downtown', 'docks', 'riverside'], text: '废弃教堂的彩窗被人重新点亮，里面在举行什么。' }
  };

  const CULTISTS = [
    { name: '邪教徒·灰袍', fight: 3, evade: 2, health: 3, damage: 1, horror: 1 },
    { name: '邪教徒·疤脸', fight: 4, evade: 2, health: 4, damage: 2, horror: 1 },
    { name: '邪教徒·低语者', fight: 2, evade: 3, health: 3, damage: 1, horror: 2 },
    { name: '邪教徒·执灯人', fight: 3, evade: 3, health: 3, damage: 1, horror: 1 },
    { name: '邪教徒·掘墓人', fight: 4, evade: 3, health: 4, damage: 1, horror: 2 }
  ];

  /* ---------- 第三章：深渊之下 ---------- */
  const ABYSS_LOCATIONS = {
    mouth: { name: '洞口', shroud: 2, clues: 1, x: 18, y: 68, links: ['tunnel'], text: '海崖下的裂缝，冷风从里面吹出来。' },
    tunnel: { name: '潮湿通道', shroud: 2, clues: 1, x: 38, y: 80, links: ['mouth', 'lake'], sigil: true, text: '岩壁上刻着一圈圈螺旋，摸上去像还在呼吸。' },
    lake: { name: '地下湖', shroud: 3, clues: 1, x: 46, y: 52, links: ['tunnel', 'altar', 'rift'], sigil: true, text: '黑水一直漫到脚边，水面下有东西缓慢移动。' },
    altar: { name: '祭坛', shroud: 4, clues: 1, x: 66, y: 30, links: ['lake', 'rift'], text: '石台上摆着还没干透的供品，烛火是绿色的。' },
    rift: { name: '裂缝', shroud: 3, clues: 1, x: 84, y: 58, links: ['lake', 'altar', 'edge'], sigil: true, text: '地面裂开一道口子，底下传来潮水与心跳的声音。' },
    edge: { name: '深渊边缘', shroud: 5, clues: 0, x: 62, y: 88, links: ['rift'], text: '再往前就没有路了，只有一张正在张开的口。' }
  };

  const ABYSS_ENCOUNTERS = [
    { key: 'larva', name: '幼虫群', text: '细小的白色虫体从石缝里涌出来。' },
    { key: 'faceless', name: '无面信徒', text: '一个没有五官的人站在你面前。' },
    { key: 'shadow', name: '粘稠暗影', text: '影子贴着地面爬过来，带着海水味。' },
    { key: 'tide', name: '潮声', text: '意志检定（3）：失败受到 1 点恐惧。' },
    { key: 'slip', name: '石壁滑落', text: '敏捷检定（3）：失败受到 1 点伤害。' },
    { key: 'dark', name: '无光', text: '智力检定（3）：失败失去 1 个行动点。' },
    { key: 'chant', name: '深处低语', text: '意志检定（4）：失败受到 1 点恐惧，议程 +1 doom。' },
    { key: 'offering', name: '新的供品', text: '议程 +1 doom。' }
  ];

  const SCENARIOS = {
    gathering: {
      id: 'gathering', chapter: '第一章', name: '集结号', fidelity: 'demo', start: 'study',
      subtitle: '第一章 · 集结号', order: 1, next: 'midnight', xp: 2, startLabel: '进入屋子',
      intro: '雨夜，你站在失踪屋主的房门前。书房里的笔记只写了半句话：“他们在地下室喂养它。”',
      locations: LOCATIONS, encounters: ENCOUNTERS,
      act: [
        { stage: 1, label: '第一幕 · 屋子里的低语', clues: 3, advanceText: '地下室的门开了' },
        { stage: 2, label: '第二幕 · 地下室的门' }
      ],
      agenda: [
        { label: '议程 · 黑暗逼近', doom: 4 },
        { label: '议程 · 房子醒了', doom: 7, lose: true }
      ],
      boss: { key: 'priest', loc: 'cellar', spawnText: '地下室的门开了，食尸鬼祭司在里面等着你' },
      winText: '食尸鬼祭司倒下了。你点燃了房子，在火光里走进雨夜。',
      loseText: '黑暗吞没了整栋房子，你没能撑到天亮。'
    },
    midnight: {
      id: 'midnight', chapter: '第二章', name: '午夜狂欢', fidelity: 'demo', start: 'northside',
      subtitle: '第二章 · 午夜狂欢', order: 2, next: 'abyss', xp: 3, startLabel: '走上午夜街头',
      intro: '午夜前，五名戴兜帽的邪教徒散进了阿卡姆的街区。你知道其中三人聚在一起，正在准备一场仪式。找到他们，别让钟声敲完。',
      locations: CITY_LOCATIONS, encounters: ENCOUNTERS,
      act: [
        { stage: 1, label: '第一幕 · 猎杀邪教徒', cultists: 3, advanceText: '邪教徒的血引出了仪式主持者' },
        { stage: 2, label: '第二幕 · 仪式主持者' }
      ],
      agenda: [
        { label: '议程 · 午夜将至', doom: 5 },
        { label: '议程 · 仪式完成', doom: 9, lose: true }
      ],
      boss: { key: 'masked', loc: 'church', spawnText: '南教堂的彩窗亮起，蒙面主持者走上祭坛' },
      winText: '蒙面主持者倒下了。钟声停在午夜前一秒，你带着满身雨水离开教堂。',
      loseText: '钟声敲完，整座城市在雾里安静下来。',
      ritual: { rounds: 8, buffText: '午夜的钟声加快了，主持者变得更强' }
    },
    abyss: {
      id: 'abyss', chapter: '第三章', name: '深渊之下', fidelity: 'demo', start: 'mouth',
      subtitle: '第三章 · 深渊之下', order: 3, next: null, xp: 4, startLabel: '潜下裂缝',
      intro: '仪式的源头在海崖下面。你沿着裂缝潜进去，三座刻着螺旋的仪式节点正在把潮水往上推；再晚一点，深渊里的东西就会爬出来。',
      locations: ABYSS_LOCATIONS, encounters: ABYSS_ENCOUNTERS,
      act: [
        { stage: 1, label: '第一幕 · 熄灭仪式节点', sigils: 3, advanceText: '三座节点熄灭，深渊吞噬者从裂缝里挤出' },
        { stage: 2, label: '第二幕 · 深渊之下' }
      ],
      agenda: [
        { label: '议程 · 潮声逼近', doom: 6 },
        { label: '议程 · 深渊苏醒', doom: 10, lose: true }
      ],
      boss: { key: 'devourer', loc: 'edge', spawnText: '深渊边缘的口张开了，深渊吞噬者从里面爬出来' },
      winText: '深渊吞噬者沉回裂缝。你把最后一座节点砸碎，潮水退回黑暗里。',
      loseText: '潮水漫过洞口，阿卡姆的街道在凌晨被海水吞没。',
      ritual: { rounds: 10, buffText: '潮水涨得更快，深渊吞噬者变得更强' }
    }
  };

  const MIDNIGHT_SPAWNS = [
    { loc: 'university', cultist: 0 },
    { loc: 'downtown', cultist: 1 },
    { loc: 'easttown', cultist: 2 },
    { loc: 'docks', cultist: 3 },
    { loc: 'riverside', cultist: 4 }
  ];

  /* ------------------------------------------------------------
     内容包 / 效果 / 动作 / 剧本钩子注册层
     官方内容或扩展包可以在不修改引擎的情况下注册：
     - cards / investigators / enemies / encounters / scenarios
     - chaosBag / tokenLabels / tokenMods
     - cardEffect / action / hook
     ------------------------------------------------------------ */
  const CARD_EFFECTS = {};
  const ACTION_HANDLERS = {};
  const ENCOUNTER_EFFECTS = {};
  const ASSET_EFFECTS = {};
  const HOOKS = {};
  const REPLACEMENTS = {};
  let HOOK_ORDER = 0;
  /* 当前正在结算的行动（供 spendAction / 行动类型门控使用）。 */
  let ACTING_ACTION = null;
  /* 不是“行动”的操作类型：不参与“每回合第一个行动”“不能连续同类行动”之类限制。 */
  const NON_ACTION_TYPES = {
    choose: 1, resolve: 1, endTurn: 1, restart: 1, mulligan: 1, resign: 1,
    advanceAct: 1, agendaFast: 1, agendaRemoveDoom: 1, selectActDeck: 1,
    drawCultist: 1, pass: 1, takeKey: 1, giveKey: 1, closePeek: 1
  };

  function registerCardEffect(name, fn) {
    if (typeof name === 'string' && typeof fn === 'function') CARD_EFFECTS[name] = fn;
  }

  function registerAction(type, fn) {
    if (typeof type === 'string' && typeof fn === 'function') ACTION_HANDLERS[type] = fn;
  }

  function registerEncounterEffect(name, fn) {
    if (typeof name === 'string' && typeof fn === 'function') ENCOUNTER_EFFECTS[name] = fn;
  }

  function registerAssetEffect(name, fn) {
    if (typeof name === 'string' && typeof fn === 'function') ASSET_EFFECTS[name] = fn;
  }

  function registerHook(name, fn, opts) {
    if (typeof name !== 'string' || typeof fn !== 'function') return;
    (HOOKS[name] || (HOOKS[name] = [])).push({
      fn: fn,
      priority: Number(opts && opts.priority) || 0,
      order: HOOK_ORDER++
    });
  }

  function hookList(name) {
    const list = HOOKS[name] || [];
    return list.slice().sort((a, b) => (b.priority - a.priority) || (a.order - b.order));
  }

  function runHooks(name, state, payload) {
    const depth = Number(state && state._hookDepth) || 0;
    if (depth >= 8) { if (state) log(state, '扩展钩子 ' + name + ' 嵌套超过 8 层，已中止'); return; }
    if (state) state._hookDepth = depth + 1;
    try {
      for (const h of hookList(name)) {
        try { h.fn(state, payload); } catch (err) { log(state, '扩展钩子 ' + name + ' 失败：' + err.message); }
        if (payload && payload.stopHooks) break;
      }
    } finally {
      if (state) state._hookDepth = depth;
    }
  }

  /* 通用替代效果：同一事件可注册多个替代，按 priority 降序结算；ctx.consumed 后停止。
     替代处理里可再次调用 resolveReplacement 形成嵌套替代，depth 上限 4。 */
  function registerReplacement(event, fn, opts) {
    if (typeof event !== 'string' || typeof fn !== 'function') return;
    (REPLACEMENTS[event] || (REPLACEMENTS[event] = [])).push({
      fn: fn,
      priority: Number(opts && opts.priority) || 0,
      order: HOOK_ORDER++
    });
  }

  function resolveReplacement(state, event, ctx) {
    const c = ctx || {};
    c.depth = Number(c.depth) || 0;
    if (c.depth >= 4) { log(state, '替代效果 ' + event + ' 嵌套超过 4 层，已中止'); return c; }
    const list = (REPLACEMENTS[event] || []).slice().sort((a, b) => (b.priority - a.priority) || (a.order - b.order));
    for (const h of list) {
      if (c.consumed || c.prevented) break;
      c.depth += 1;
      try {
        const r = h.fn(state, c);
        if (r === true) c.consumed = true;
      } catch (err) {
        log(state, '替代效果 ' + event + ' 失败：' + err.message);
      }
      c.depth -= 1;
    }
    return c;
  }

  /* 通用触发队列：嵌套触发不立即递归，而是入队后按 priority 降序依次结算。 */
  function queueTrigger(state, fn, opts) {
    if (typeof fn !== 'function') return null;
    state._triggerQueue = state._triggerQueue || [];
    const t = {
      id: 'trg-' + (HOOK_ORDER++),
      fn: fn,
      priority: Number(opts && opts.priority) || 0,
      order: HOOK_ORDER++,
      label: (opts && opts.label) || '',
      ownerId: (opts && opts.ownerId) || null
    };
    state._triggerQueue.push(t);
    return t.id;
  }

  function triggerList(state) {
    return (state._triggerQueue || []).slice()
      .sort((a, b) => (b.priority - a.priority) || (a.order - b.order));
  }

  function drainTriggers(state, limit) {
    const max = Number(limit) || 16;
    let n = 0;
    while (state._triggerQueue && state._triggerQueue.length && n < max) {
      const t = triggerList(state)[0];
      state._triggerQueue.splice(state._triggerQueue.indexOf(t), 1);
      n += 1;
      try { t.fn(state); } catch (err) { log(state, '触发 ' + (t.label || '') + ' 失败：' + err.message); }
      if (state.pendingChoice) break;
    }
    if (n >= max) log(state, '触发队列超过 ' + max + ' 项，已中止剩余触发');
    return n;
  }

  /* 同时结算窗口：同一时机有多个触发时，由拥有者逐个选择结算顺序。
     选择结果优先于 priority；触发器自身再入队的新触发会重新进入窗口。 */
  function openTriggerWindow(state, owner, opts) {
    const list = triggerList(state);
    if (!list.length) return false;
    if (list.length === 1) {
      state._triggerQueue.splice(state._triggerQueue.indexOf(list[0]), 1);
      try { list[0].fn(state); } catch (err) { log(state, '触发 ' + (list[0].label || '') + ' 失败：' + err.message); }
      return false;
    }
    if (state.pendingChoice) return false;
    const inv = owner || playerById(state, state.inv && state.inv.id) || state.inv;
    state.pendingChoice = {
      id: 'trigger-order-' + (state.triggerSeq = (Number(state.triggerSeq) || 0) + 1),
      inv: inv ? inv.id : null,
      invName: inv ? inv.name : '同时触发',
      title: (opts && opts.title) || '同时触发的结算顺序',
      text: (opts && opts.text) || '同一时机有多个触发，请选择下一个结算的触发。',
      options: list.map((t) => ({ key: t.id, label: t.label || '未命名触发' })),
      kind: 'triggerOrder',
      data: { ownerId: inv ? inv.id : null }
    };
    return true;
  }

  function resolveTriggerOrder(state, key, actorId) {
    const list = triggerList(state);
    const t = list.find((x) => String(x.id) === String(key));
    if (!t) return { ok: false, msg: '触发无效' };
    state._triggerQueue.splice(state._triggerQueue.indexOf(t), 1);
    try { t.fn(state); } catch (err) { log(state, '触发 ' + (t.label || '') + ' 失败：' + err.message); }
    if (state.pendingChoice) return { ok: true, state: state };
    if ((state._triggerQueue || []).length > 1) {
      openTriggerWindow(state, playerById(state, actorId));
    } else if ((state._triggerQueue || []).length === 1) {
      drainTriggers(state);
    }
    return { ok: true, state: state };
  }

  function runScenarioHook(state, name, payload) {
    const sc = SCENARIOS[state.scenario];
    if (!sc) return;
    const fn = (sc.hooks && sc.hooks[name]) || (typeof sc[name] === 'function' ? sc[name] : null);
    let result;
    if (fn) {
      try { result = fn(state, payload); } catch (err) { log(state, '剧本钩子 ' + name + ' 失败：' + err.message); }
    }
    runHooks('scenario:' + name, state, payload);
    return result;
  }

  function replaceArray(target, source) {
    target.splice(0, target.length, ...(source || []));
  }

  function replaceObject(target, source) {
    Object.keys(target).forEach((k) => delete target[k]);
    Object.assign(target, source || {});
  }

  function registerContent(pack, opts) {
    if (!pack || typeof pack !== 'object') return false;
    const replace = !!(opts && opts.replace);
    if (pack.cards) {
      if (replace) replaceObject(CARDS, pack.cards);
      else Object.assign(CARDS, pack.cards);
    }
    if (pack.investigators) {
      if (replace) replaceArray(INVESTIGATORS, pack.investigators);
      else pack.investigators.forEach((x) => { if (!INVESTIGATORS.some((y) => y.id === x.id)) INVESTIGATORS.push(x); });
    }
    if (pack.enemies) {
      if (replace) replaceObject(ENEMIES, pack.enemies);
      else Object.assign(ENEMIES, pack.enemies);
    }
    if (pack.encounters) {
      if (replace) replaceArray(ENCOUNTERS, pack.encounters);
      else pack.encounters.forEach((x) => { if (!ENCOUNTERS.some((y) => y.key === x.key && y.name === x.name)) ENCOUNTERS.push(x); });
    }
    if (pack.scenarios) {
      if (replace) replaceObject(SCENARIOS, pack.scenarios);
      else Object.assign(SCENARIOS, pack.scenarios);
    }
    if (pack.locations) Object.assign(LOCATIONS, pack.locations);
    if (pack.chaosBag) replaceArray(CHAOS, pack.chaosBag);
    if (pack.tokenLabels) Object.assign(TOKEN_LABEL, pack.tokenLabels);
    if (pack.tokenMods) Object.assign(TOKEN_MOD, pack.tokenMods);
    return true;
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function shuffle(arr, rng) {
    const r = rng || Math.random;
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function pickToken(state, rng) {
    const r = rng || Math.random;
    const i = Math.floor(r() * state.chaos.length);
    return state.chaos[i];
  }

  function tokenSymbol(token) {
    return ['skull', 'cultist', 'tablet', 'elder_thing', 'auto', 'elder'].indexOf(token) >= 0;
  }

  function chaosSymbol(token) {
    return ['skull', 'cultist', 'tablet', 'elder_thing', 'hunter_horror'].indexOf(token) >= 0;
  }

  function revealChaosTokens(state, count, rng, opts) {
    const out = [];
    for (let i = 0; i < count; i++) {
      if (opts && opts.fromSealed && (state.sealedTokens || []).length) {
        const sealed = state.sealedTokens.shift();
        out.push(sealed.token);
      } else {
        out.push(pickToken(state, rng));
      }
    }
    return out;
  }

  function sealChaosToken(state, token, holder) {
    const ix = (state.chaos || []).indexOf(token);
    if (ix < 0) return false;
    state.chaos.splice(ix, 1);
    state.sealedTokens = state.sealedTokens || [];
    state.sealedTokens.push(Object.assign({ token: token }, holder || {}));
    log(state, '封印混乱标记：' + tokenText(token));
    return true;
  }

  function releaseSealedToken(state, holder) {
    state.sealedTokens = state.sealedTokens || [];
    const hit = state.sealedTokens.filter((s) => !holder || (s.cardId === holder.cardId && String(s.targetId) === String(holder.targetId)))[0];
    if (!hit) return null;
    state.sealedTokens = state.sealedTokens.filter((s) => s !== hit);
    state.chaos.push(hit.token);
    log(state, '解除封印：' + tokenText(hit.token));
    return hit.token;
  }

  function tokenMod(state, token, inv) {
    const rules = state && state.tokenRules;
    if (rules && typeof rules[token] === 'function') return rules[token](state, inv);
    if (rules && rules[token] != null) return rules[token];
    if (TOKEN_MOD[token] != null) return TOKEN_MOD[token];
    return Number(token);
  }

  function skillTokenMod(state, token, inv) {
    if (token === 'none') return 0;
    const rules = state && state.tokenRules;
    if (token === 'skull' && !(rules && rules.skull != null)) {
      return -Math.max(1, (state.enemies || []).filter((e) => e.boss).length + 2);
    }
    return tokenMod(state, token, inv);
  }

  function tokenText(token) {
    if (token === 'none') return '无标记';
    return TOKEN_LABEL[token] || token;
  }

  function totalStat(state, inv, key) {
    let v = inv.stats[key] - (Number(inv[key + 'Penalty']) || 0) - (Number(inv.allSkillPenalty) || 0);
    const aliases = {
      int: ['int', 'intellect'], will: ['will', 'willpower'],
      combat: ['combat', 'fight'], agi: ['agi', 'agility']
    };
    const keys = aliases[key] || [key];
    const bonusWord = {
      int: '智力|Intellect', will: '意志|Willpower',
      combat: '战斗|Combat', agi: '敏捷|Agility'
    }[key];
    const cardVal = (c) => {
      let n = Number(c && c[key]) || 0;
      if (!n && keys[1] && Number(c && c[keys[1]])) {
        /* 官方卡数据把技能图标存成 intellect/willpower 等字段；
           只有卡面文本明确写了对应属性加值时，才当作被动加值。 */
        const word = bonusWord
          ? new RegExp('(?:' + bonusWord + ')[^。\\n]{0,6}\\+\\s*\\d|\\+\\s*\\d[^。\\n]{0,6}(?:' + bonusWord + ')', 'i')
          : null;
        if (word && word.test(String((c && c.text) || ''))) n = Number(c[keys[1]]) || 0;
      }
      return n;
    };
    (inv.assets || []).forEach((a) => { if (CARDS[a]) v += cardVal(CARDS[a]); });
    (state.storyAssets || []).forEach((sa) => {
      if (sa.location === inv.location && sa.buffs) v += keys.reduce((n, k) => n || (Number(sa.buffs[k]) || 0), 0);
    });
    const sc = SCENARIOS[state.scenario] || {};
    if (typeof sc.statModifier === 'function') {
      const mod = sc.statModifier(state, inv, key);
      if (Number.isFinite(Number(mod))) v += Number(mod);
    }
    return v;
  }

  function canGainResources(state, inv) {
    const sc = SCENARIOS[state.scenario] || {};
    const block = sc.resourceGainBlocked || (sc.hooks && sc.hooks.resourceGainBlocked);
    return !(typeof block === 'function' && block(state, inv));
  }

  function log(state, text) {
    state.logs = state.logs || [];
    state.logs.push(text);
    if (state.logs.length > 80) state.logs.shift();
  }

  // 私密记录：只写进某位调查员自己的记录，不进入公共日志（对应官方「只有你查看」类效果）。
  function logPrivate(state, inv, text) {
    const id = inv && inv.id;
    if (!id) { log(state, text); return; }
    state.privateLogs = state.privateLogs || {};
    const arr = state.privateLogs[id] = state.privateLogs[id] || [];
    arr.push(text);
    if (arr.length > 40) arr.shift();
  }

  // 查看面板：一张只给某位调查员看的卡面/背面，需要玩家点「收起」才消失。
  function openPeekView(state, inv, data) {
    state.peekView = {
      id: (data && data.id) || ('peek' + Date.now()),
      seq: state.peekSeq = (Number(state.peekSeq) || 0) + 1,
      inv: inv && inv.id, invName: inv && inv.name,
      title: (data && data.title) || '查看',
      body: (data && data.body) || '',
      card: (data && data.card) || null
    };
    if (data && data.log) logPrivate(state, inv, data.log);
    return state.peekView;
  }

  function locationOf(state, inv) { return state.locations[inv.location]; }

  // 官方 Concealed 规则：隐匿迷你卡不是敌人，但可在所在地点通过战斗、闪避或调查揭露。
  // 这些入口由具体剧本提供（09501 已接入）；没有隐匿卡的剧本保持原有行为。
  function concealedMiniOptionsAt(state, locId) {
    const sc = SCENARIOS[state.scenario] || {};
    if (typeof sc.concealedMiniOptions !== 'function') return [];
    return sc.concealedMiniOptions(state, locId) || [];
  }

  function exposeConcealedMiniAt(state, inv, locId, uid) {
    const sc = SCENARIOS[state.scenario] || {};
    if (typeof sc.exposeConcealedMini !== 'function') return false;
    return !!sc.exposeConcealedMini(state, inv, locId, uid);
  }

  function effectiveLocationShroud(state, inv, loc) {
    const sc = SCENARIOS[state.scenario] || {};
    const base = (Number(loc.shroud) || 0)
      + (Number(loc.shroudPerVengeance) || 0) * (Number(state.vengeance) || 0)
      + (Number(loc.shroudPerDoom) || 0) * (Number(loc.doom) || 0);
    return (typeof sc.shroudModifier === 'function')
      ? Math.max(0, Number(sc.shroudModifier(state, inv, loc, base)) || 0)
      : base;
  }
  function enemiesAt(state, locId) { return (state.enemies || []).filter((e) => e.location === locId && e.health > 0); }

  function locationDistance(state, from, to) {
    if (!from || !to) return Infinity;
    if (from === to) return 0;
    const seen = new Set([from]);
    const queue = [{ id: from, d: 0 }];
    while (queue.length) {
      const cur = queue.shift();
      const links = (state.locations[cur.id] || {}).links || [];
      for (const nxt of links) {
        if (seen.has(nxt) || !state.locations[nxt]) continue;
        if (nxt === to) return cur.d + 1;
        seen.add(nxt);
        queue.push({ id: nxt, d: cur.d + 1 });
      }
    }
    return Infinity;
  }

  function nearestLocationWithTrait(state, from, trait) {
    const matches = Object.keys(state.locations).filter((k) => {
      const l = state.locations[k];
      return l && l.inPlay !== false && String(l.traits || '').indexOf(trait) >= 0;
    });
    if (!matches.length) return null;
    matches.sort((a, b) => locationDistance(state, from, a) - locationDistance(state, from, b));
    return matches[0];
  }

  function enterEnemyLocation(state, enemy, locId) {
    if (!enemy || !locId) return false;
    if (enemy.cannotMove) {
      log(state, enemy.name + ' 不能移动。');
      return false;
    }
    const from = enemy.location;
    const moveReq = { enemy: enemy, from: from, to: locId, blocked: false };
    runHooks('enemyWouldMove', state, moveReq);
    runScenarioHook(state, 'enemyWouldMove', moveReq);
    if (moveReq.blocked) {
      runScenarioHook(state, 'enemyMoving', { enemy: enemy, from: from, to: locId, phase: 'cancel' });
      log(state, enemy.name + ' 不能移动。');
      return false;
    }
    if (moveReq.to && moveReq.to !== locId) locId = moveReq.to;
    const entryReq = { enemy: enemy, from: from, to: locId, blocked: false };
    runHooks('enemyWouldEnterLocation', state, entryReq);
    if (entryReq.blocked) {
      runScenarioHook(state, 'enemyMoving', { enemy: enemy, from: from, to: locId, phase: 'cancel' });
      log(state, enemy.name + ' 不能进入' + ((state.locations[locId] && state.locations[locId].name) || locId));
      return false;
    }
    runScenarioHook(state, 'enemyMoving', { enemy: enemy, from: from, to: locId, phase: 'before' });
    enemy.location = locId;
    runScenarioHook(state, 'enemyMoved', { enemy: enemy, from: from, to: locId });
    runScenarioHook(state, 'enemyMoving', { enemy: enemy, from: from, to: locId, phase: 'after' });
    runScenarioHook(state, 'enemyEnterLocation', { enemy: enemy, from: from, to: locId });
    runHooks('enemyEnterLocation', state, { enemy: enemy, from: from, to: locId });
    if (typeof enemy.onEnterLocation === 'string' && enemy.onEnterLocation === 'flipClueToDoom') {
      const loc = state.locations[locId];
      if (loc && (Number(loc.clues) || 0) > 0) {
        loc.clues -= 1;
        enemy.doom = (Number(enemy.doom) || 0) + 1;
        log(state, enemy.name + '进入' + loc.name + '：1 个线索被翻成毁灭并放到它身上');
      } else {
        enemy.doom = (Number(enemy.doom) || 0) + 1;
        log(state, enemy.name + '进入' + (loc ? loc.name : locId) + '：没有线索，改为放置 1 个毁灭');
      }
    }
    return true;
  }

  function moveInvestigator(state, inv, locId, opts) {
    if (!inv || !locId) return false;
    const from = state.locations[inv.location];
    const to = state.locations[locId];
    if (!to) return false;
    const how = (opts && opts.via) || 'effect';
    const scGate = SCENARIOS[state.scenario] || {};
    if (typeof scGate.moveGate === 'function') {
      const gate = scGate.moveGate(state, inv, from, to, how);
      if (gate === false || gate === 'blocked') return false;
      if (typeof gate === 'string') { log(state, gate); return false; }
    }
    if (how === 'card') {
      if ((from && from.noCardMove) || to.noCardMove) {
        log(state, (to.name || locId) + '：不能通过玩家卡牌效果进入或离开。');
        return false;
      }
      const sc = SCENARIOS[state.scenario] || {};
      if (typeof sc.cardMoveAllowed === 'function'
        && sc.cardMoveAllowed(state, inv, from, to) === false) {
        log(state, (to.name || locId) + '：玩家卡牌效果不能移动到此地。');
        return false;
      }
    }
    if (how === 'card') {
      const scCardMove = SCENARIOS[state.scenario] || {};
      const extra = typeof scCardMove.moveActionCost === 'function'
        ? Math.max(0, Number(scCardMove.moveActionCost(state, inv, from, to)) || 0)
        : 0;
      if (extra > 0 && !spendAction(inv, extra)) {
        log(state, (to.name || locId) + '：卡牌移动需要额外支付 ' + extra + ' 个行动。');
        return false;
      }
    }
    const personalEnter = Number(to.enterCostPersonalClues || 0);
    if (personalEnter > 0 && (!to.enterCostFrom || to.enterCostFrom.indexOf(inv.location) >= 0)) {
      if ((Number(inv.clues) || 0) < personalEnter) {
        log(state, (to.name || locId) + '：进入需要该调查员花费 ' + personalEnter + ' 个线索。');
        return false;
      }
      inv.clues -= personalEnter;
      log(state, inv.name + ' 花费 ' + personalEnter + ' 个线索进入' + (to.name || locId));
    }
    const enterNeed = to.enterCostGroupClues
      ? Number(to.enterCostGroupClues)
      : Number(to.enterCostClues || 0) * Math.max(1, livingPlayers(state).length);
    if (enterNeed > 0 && (!to.enterCostFrom || to.enterCostFrom.indexOf(inv.location) >= 0)) {
      const here = livingPlayers(state).filter((p) => p.location === inv.location);
      const need = enterNeed;
      const sum = here.reduce((n, p) => n + (Number(p.clues) || 0), 0);
      if (sum < need) {
        log(state, (to.name || locId) + '：进入需要共同花费 ' + need + ' 个线索。');
        return false;
      }
      let due = need;
      here.forEach((p) => {
        const take = Math.min(due, Number(p.clues) || 0);
        p.clues -= take;
        due -= take;
      });
      log(state, '共同花费 ' + need + ' 个线索进入' + (to.name || locId));
    }
    const fromId = inv.location;
    if (from) runScenarioHook(state, 'leaveLocation', { from: from, to: to, location: from, inv: inv, via: how });
    if (inv.moveLock && inv.moveLock.loc === inv.location && inv.moveLock.round === state.round) {
      log(state, ((from && from.name) || fromId || '这里') + '：本轮无法离开。');
      return false;
    }
    const following = (state.enemies || []).filter((e) => e && !e.massive && e.location === fromId
      && (e.engagedWith || []).indexOf(inv.id) >= 0);
    inv.location = locId;
    inv.movedThisTurn = true;
    (state.storyAssets || []).forEach((sa) => { if (sa.controller === inv.id) sa.location = locId; });
    to.revealed = true;
    (state.enemies || []).forEach((e) => {
      if (following.indexOf(e) >= 0) {
        e.location = locId;
        e.engaged = true;
        e.engagedWith = [inv.id];
        inv.engagedWith = inv.engagedWith || [];
        if (inv.engagedWith.indexOf(e.id) < 0) inv.engagedWith.push(e.id);
      } else {
        refreshEngagement(state, e);
      }
    });
    log(state, (how === 'card' ? '卡牌效果：' : '') + inv.name + '移动到' + (to.name || locId));
    runScenarioHook(state, 'enterLocation', { from: from, to: to, location: to, inv: inv, wasRevealed: false, via: how });
    runHooks('investigatorEnterLocation', state, { from: from, to: to, location: to, inv: inv, via: how });
    return true;
  }

  function gainClues(state, inv, n, loc) {
    if (!inv || !n) return;
    let amount = Math.max(0, Number(n) || 0);
    if (!amount) return;
    const here = loc || state.locations[inv.location] || null;
    if (here && here.noNonInvestigateClues && !here._allowInvestigateClue) {
      log(state, here.name + '的线索只能通过调查发现。');
      return;
    }
    const clueCtx = {
      inv: inv, amount: amount, location: here,
      investigating: !!(here && here._allowInvestigateClue), reduce: 0, handled: false
    };
    runHooks('wouldGainClues', state, clueCtx);
    if (clueCtx.handled) return;
    amount = Math.max(0, amount - (Number(clueCtx.reduce) || 0));
    if (!amount) return;
    clueCtx.amount = amount;
    resolveReplacement(state, 'clue', clueCtx);
    amount = Math.max(0, Number(clueCtx.amount) || 0);
    if (!amount) return;
    if (here && here._allowInvestigateClue) inv.discoveredClueThisRound = true;
    inv.clues = (Number(inv.clues) || 0) + amount;
    if (here && Number(here.clues) <= 0) {
      state.flags = state.flags || {};
      state.flags.lastClueLocation = here.id;
    }
    runScenarioHook(state, 'clueGained', { inv: inv, amount: amount, location: here });
    runHooks('clueGained', state, { inv: inv, amount: amount, location: here });
    if (here) {
      enemiesAt(state, here.id).forEach((e) => {
        if (e.onClueGained !== 'readyEngageAttack') return;
        e.exhausted = false;
        if (!e.massive) {
          e.engagedWith = [inv.id];
          e.engaged = true;
        }
        log(state, e.name + '因' + inv.name + '获得线索而重整、交战并立刻攻击');
        takeDamage(state, inv, e.damage);
        if (state.phase === 'ended') return;
        takeHorror(state, inv, soakHorrorByDiscard(state, inv, e, e.horror));
      });
    }
  }

  function makeEnemy(state, key, locId) {
    return spawnEnemyDef(state, ENEMIES[key], locId, { key: key });
  }

  function spawnEnemyDef(state, base, locId, extra) {
    if (!base) return null;
    const spawnReq = { enemy: base, location: locId, blocked: false };
    runHooks('enemySpawnLocation', state, spawnReq);
    const scSpawn = SCENARIOS[state.scenario] || {};
    if (!spawnReq.blocked && typeof scSpawn.enemySpawnLocation === 'function') {
      const redirected = scSpawn.enemySpawnLocation(state, base, spawnReq.location);
      if (redirected) spawnReq.location = redirected;
    }
    if (spawnReq.blocked) { log(state, base.name + ' 的生成被屏障阻止'); return null; }
    locId = spawnReq.location || locId;
    const id = 'e' + (state.nextEnemyId = (state.nextEnemyId || 0) + 1);
    let engagedWith = playerList(state).filter((p) => !p.defeated && p.location === locId)
      .filter((p) => !base.ignoreAlarmBelow || (Number(p.alarmLevel) || 0) > base.ignoreAlarmBelow)
      .map((p) => p.id);
    let preyTied = null;
    if (base.preyId) {
      const prey = playerList(state).find((p) => !p.defeated && p.id === base.preyId);
      engagedWith = prey ? [prey.id] : [];
    } else if (base.prey === 'clues') {
      const prey = playerList(state).filter((p) => !p.defeated)
        .sort((a, b) => (Number(b.clues) || 0) - (Number(a.clues) || 0))[0];
      engagedWith = prey ? [prey.id] : [];
    } else if (base.preyFewestHand) {
      const prey = playerList(state).filter((p) => !p.defeated)
        .sort((a, b) => ((a.hand || []).length) - ((b.hand || []).length))[0];
      engagedWith = prey ? [prey.id] : [];
    } else if (base.preyFewestHealth) {
      const healthOf = (p) => (Number(p.maxHealth) || 0) - (Number(p.damage) || 0) - (Number(p.healthPenalty) || 0);
      const pool = playerList(state).filter((p) => !p.defeated && p.location === locId);
      const lowest = pool.length ? Math.min.apply(null, pool.map(healthOf)) : 0;
      const tied = pool.filter((p) => healthOf(p) === lowest);
      if (tied.length > 1) {
        preyTied = tied.map((p) => p.id);
        engagedWith = [];
      } else {
        engagedWith = tied.length ? [tied[0].id] : [];
      }
    } else if (base.preySanity) {
      const prey = playerList(state).filter((p) => !p.defeated)
        .sort((a, b) => (a.maxSanity - (a.sanityPenalty || 0) - a.horror) - (b.maxSanity - (b.sanityPenalty || 0) - b.horror))[0];
      engagedWith = prey ? [prey.id] : [];
    } else if (base.preyHorror) {
      const prey = playerList(state).filter((p) => !p.defeated)
        .sort((a, b) => (Number(b.horror) || 0) - (Number(a.horror) || 0))[0];
      engagedWith = prey ? [prey.id] : [];
    } else if (base.preyMostSanity) {
      const prey = playerList(state).filter((p) => !p.defeated)
        .sort((a, b) => (b.maxSanity - (b.sanityPenalty || 0) - b.horror) - (a.maxSanity - (a.sanityPenalty || 0) - a.horror))[0];
      engagedWith = prey ? [prey.id] : [];
    } else if (base.preyLowestStat) {
      const prey = playerList(state).filter((p) => !p.defeated)
        .sort((a, b) => (Number(totalStat(state, a, base.preyLowestStat)) || 0) - (Number(totalStat(state, b, base.preyLowestStat)) || 0))[0];
      engagedWith = prey ? [prey.id] : [];
    } else if (base.preyStat) {
      const prey = playerList(state).filter((p) => !p.defeated)
        .sort((a, b) => (Number(totalStat(state, b, base.preyStat)) || 0) - (Number(totalStat(state, a, base.preyStat)) || 0))[0];
      engagedWith = prey ? [prey.id] : [];
    } else if (base.preyMostClues) {
      const prey = playerList(state).filter((p) => !p.defeated)
        .sort((a, b) => (Number(b.clues) || 0) - (Number(a.clues) || 0))[0];
      engagedWith = prey ? [prey.id] : [];
    } else if (base.preyMostCards) {
      const prey = playerList(state).filter((p) => !p.defeated)
        .sort((a, b) => ((b.hand || []).length) - ((a.hand || []).length))[0];
      engagedWith = prey ? [prey.id] : [];
    } else if (base.preyResources) {
      const prey = playerList(state).filter((p) => !p.defeated)
        .sort((a, b) => (Number(b.resources) || 0) - (Number(a.resources) || 0))[0];
      engagedWith = prey ? [prey.id] : [];
    } else if (base.preyMaxAlarm) {
      const pool = playerList(state).filter((p) => !p.defeated)
        .filter((p) => !base.preyMinAlarm || (Number(p.alarmLevel) || 0) >= base.preyMinAlarm);
      const prey = pool
        .sort((a, b) => (Number(b.alarmLevel) || 0) - (Number(a.alarmLevel) || 0))[0];
      engagedWith = prey ? [prey.id] : [];
    }
    engagedWith = engagedWith.filter((id) => {
      const p = playerList(state).find((x) => x.id === id);
      return p && p.location === locId;
    });
    if (base.ignoreAlarmBelow) {
      engagedWith = engagedWith.filter((id) => {
        const p = playerList(state).find((x) => x.id === id);
        return p && (Number(p.alarmLevel) || 0) > base.ignoreAlarmBelow;
      });
    }
    const bonusHealth = Math.max(0, Number(base.healthBonusPerInvestigator) || 0) * playerList(state).length;
    const perInvestigatorHealth = base.healthPerInvestigator ? Math.max(1, playerList(state).length) : 1;
    const health = (Number(base.health) || 3) * perInvestigatorHealth + bonusHealth;
    const e = Object.assign({
      id: id, key: base.name, name: base.name, fight: base.fight, evade: base.evade,
      health: health, maxHealth: health, damage: base.damage, horror: base.horror, damageTaken: 0,
      location: locId, engaged: engagedWith.length > 0, engagedWith: engagedWith,
      exhausted: false, boss: !!base.boss, hunter: !!base.hunter, cultist: !!base.cultist,
      noDualAttack: !!base.noDualAttack,
      uniqueCultist: !!base.uniqueCultist, card: base.card || null, cardId: base.card || null,
      prey: base.prey || null, preyFewestHealth: !!base.preyFewestHealth,
      preyFewestHand: !!base.preyFewestHand, clueLock: !!base.clueLock, onEvade: base.onEvade || null,
      byakheeTeleport: !!base.byakheeTeleport, skipAttackRound: Number(base.skipAttackRound) || 0,
      onAttackHeal: Number(base.onAttackHeal) || 0, parley: base.parley || null,
      bystander: !!base.bystander,
      preyStat: base.preyStat || null,
      preyMostClues: !!base.preyMostClues, preyMostCards: !!base.preyMostCards,
      preyLowestStat: base.preyLowestStat || null,
      preyMaxAlarm: !!base.preyMaxAlarm,
      ignoreAlarmBelow: Number(base.ignoreAlarmBelow) || 0,
      onlyTraits: base.onlyTraits || null,
      doom: Number(base.doom) || 0, victory: Number(base.victory) || 0,
      doomStatBonus: !!base.doomStatBonus, doomFightBonus: !!base.doomFightBonus, doomOnAttack: !!base.doomOnAttack,
      vengeance: Number(base.vengeance) || 0, alert: !!base.alert,
      clueValue: Number(base.clueValue) || 0,
      doomAtMythosEnd: !!base.doomAtMythosEnd,
      doomOnSelfAtMythosEnd: !!base.doomOnSelfAtMythosEnd,
      doubleEvadePenalty: !!base.doubleEvadePenalty,
      healAtRoundEnd: Number(base.healAtRoundEnd) || 0,
      defeatHorror: Number(base.defeatHorror) || 0,
      defeatHealsTo: Number(base.defeatHealsTo) || 0,
      defeatHealsFully: !!base.defeatHealsFully,
      noAutoEvade: !!base.noAutoEvade, doubleEvadePenalty: !!base.doubleEvadePenalty,
      engageHorror: Number(base.engageHorror) || 0,
      engageResourceLossPer: Number(base.engageResourceLossPer) || 0,
      attackDiscard: Number(base.attackDiscard) || 0,
      bonusVsLowSanity: Number(base.bonusVsLowSanity) || 0,
      massive: !!base.massive, retaliate: !!base.retaliate, aloof: !!base.aloof,
      assignMax: !!base.assignMax,
      concealed: Number(base.concealed) || 0,
      concealedPerInvestigator: !!base.concealedPerInvestigator,
      noAoO: !!base.noAoO, holdMove: !!base.holdMove, cannotMove: !!base.cannotMove,
      noAttackAfterHunterMove: !!base.noAttackAfterHunterMove,
      patrolTarget: base.patrolTarget || null, patrolChoice: !!base.patrolChoice,
      patrolDir: Number(base.patrolDir) || 1,
      cannotDefeat: !!base.cannotDefeat, attackAllAnywhere: !!base.attackAllAnywhere,
      immuneDamage: !!base.immuneDamage,
      immuneDamageUnlessFlag: base.immuneDamageUnlessFlag || null,
      immuneHint: base.immuneHint || '',
      notAtAnyLocation: !!base.notAtAnyLocation,
      anywhereAbility: !!base.anywhereAbility,
      hideHealth: !!base.hideHealth,
      horrorOverflowDamage: !!base.horrorOverflowDamage,
      noSanityAutoFail: !!base.noSanityAutoFail,
      actionAbility: base.actionAbility || null,
      actionAbilityDisabled: !!base.actionAbilityDisabled,
      actionDefeatBlocked: !!base.actionDefeatBlocked,
      actionDefeatBlockedAt: base.actionDefeatBlockedAt || null,
      actionDefeatFlag: base.actionDefeatFlag || null,
      immuneExcept: base.immuneExcept || null, noEvade: !!base.noEvade, clues: 0,
      horrorDiscard: !!base.horrorDiscard,
      noAutoReady: !!base.noAutoReady,
      readyOnSymbol: base.readyOnSymbol || null,
      leaveToChaos: !!base.leaveToChaos,
      attackLethal: !!base.attackLethal,
      onEnterLocation: base.onEnterLocation || null,
      onClueGained: base.onClueGained || null,
      defeatDiscoverAnyClue: !!base.defeatDiscoverAnyClue,
      onAttackDiscard10: !!base.onAttackDiscard10,
      padma: !!base.padma, serpent: !!base.serpent, handOfBrotherhood: !!base.handOfBrotherhood,
      preyPoisoned: !!base.preyPoisoned, preyMostSanity: !!base.preyMostSanity, ancientPreferred: !!base.ancientPreferred,
      elite: !!base.elite, unique: !!base.unique,
      traits: base.traits || '', monster: !!base.monster || /怪物|食尸鬼|古神/.test(String(base.traits || '')),
      cardId: base.cardId || base.card || null
    }, extra || {});
    // 复仇点动态关键词（如 04084）：保存基础值，生成时与复仇变化后统一求值。
    if (base.vengeanceScaling) {
      e.vengeanceScaling = base.vengeanceScaling;
      e.baseRetaliate = !!base.retaliate;
      e.baseHunter = !!base.hunter;
      e.baseFight = Number(base.fight) || 0;
      applyVengeanceScaling(state, e);
    }
    // 庞大：不与调查员交战，敌军阶段攻击所在地点的每位调查员；冷漠：不主动交战。
    if (e.massive || e.aloof || e.bystander) { e.engagedWith = []; e.engaged = false; }
    state.enemies.push(e);
    if (preyTied && preyTied.length && !state.pendingChoice) {
      const lead = playerById(state, state.hostId) || playerList(state)[0];
      state.pendingChoice = {
        id: 'prey-tie-' + e.id, kind: 'preyChoice',
        inv: lead ? lead.id : null, invName: lead ? lead.name : '领队', anyOwner: true,
        title: e.name + '：选择猎物',
        text: '多名调查员剩余生命相同且都在此地点，由领队选择本次猎物。',
        options: preyTied.map((pid) => {
          const p = playerById(state, pid);
          return { key: pid, label: p ? p.name : pid };
        }),
        data: { enemyId: e.id, ids: preyTied.slice() }
      };
      e.preyTied = true;
    }
    applyEngagementTriggers(state, e, []);
    runScenarioHook(state, 'enemySpawned', { enemy: e });
    runHooks('enemySpawned', state, { enemy: e });
    return e;
  }

  function removeSoakAsset(state, inv, sa) {
    const i = inv.soakAssets.indexOf(sa);
    if (i >= 0) inv.soakAssets.splice(i, 1);
    const a = inv.assets.indexOf(sa.id);
    if (a >= 0) inv.assets.splice(a, 1);
    const c = CARDS[sa.id] || {};
    if (Number(c.sanityPenalty)) inv.sanityPenalty = Math.max(0, (Number(inv.sanityPenalty) || 0) - Number(c.sanityPenalty));
    inv.discard.push(sa.id);
    log(state, sa.name + ' 已耗尽，离场');
  }

  function soakWithAssets(state, inv, type, amount, opts) {
    let left = amount;
    for (let i = 0; i < inv.soakAssets.length && left > 0;) {
      const sa = inv.soakAssets[i];
      if (sa.playerOnlySoak && !(opts && opts.playerCard)) { i++; continue; }
      if (inv.noSoakAllies) {
        const c = CARDS[sa.id] || {};
        if (c.ally || c.isAlly || /盟友|Ally/i.test(String(c.traits || c.subtype || ''))) { i++; continue; }
      }
      const pool = type === 'health' ? sa.health : sa.sanity;
      if (pool <= 0) { i++; continue; }
      const use = Math.min(left, pool);
      if (type === 'health') sa.health -= use;
      else sa.sanity -= use;
      left -= use;
      if (use) log(state, sa.name + ' 替你承受了 ' + use + ' 点' + (type === 'health' ? '伤害' : '恐惧'));
      const spent = (sa.healthMax > 0 && sa.health <= 0) || (sa.sanityMax > 0 && sa.sanity <= 0);
      if (spent) {
        /* 04341 时间侵蚀等：受伤后被击败的资产洗回牌库，而不是弃掉。 */
        if (opts && opts.shuffleSoak) {
          inv.soakAssets.splice(i, 1);
          if (Array.isArray(inv.assets)) inv.assets = inv.assets.filter((id) => id !== sa.id);
          if (Array.isArray(inv.deck)) inv.deck.push(sa.id);
          log(state, sa.name + ' 被洗回牌库。');
        } else {
          removeSoakAsset(state, inv, sa);
        }
      } else i++;
    }
    // 剧情支援（丽塔等）：由控制者带走，并可用自己的生命/理智承伤
    for (const sa of (state.storyAssets || [])) {
      if (left <= 0) break;
      if (sa.controller !== inv.id) continue;
      const pool = type === 'health' ? (Number(sa.health) || 0) : (Number(sa.sanity) || 0);
      if (pool <= 0) continue;
      const use = Math.min(left, pool);
      if (type === 'health') sa.health -= use;
      else sa.sanity -= use;
      left -= use;
      log(state, sa.name + ' 替你承受了 ' + use + ' 点' + (type === 'health' ? '伤害' : '恐惧'));
      if (sa.removeWhenDown && ((Number(sa.maxHealth) > 0 && Number(sa.health) <= 0) || (Number(sa.maxSanity) > 0 && Number(sa.sanity) <= 0))) {
        state.storyAssets = (state.storyAssets || []).filter((x) => x.key !== sa.key);
        log(state, sa.name + ' 离场，并从游戏中移除。');
        runScenarioHook(state, 'storyAssetLeftPlay', { asset: sa, inv: inv });
      }
    }
    return left;
  }

  function armNextTurnActions(state, inv) {
    let n = 0;
    ((state && state.effects) || []).forEach((e) => {
      if (!e || e.kind !== 'extraAction' || e.scope !== 'nextTurn' || e.consumed) return;
      if (e.invId && String(e.invId) !== String(inv.id)) return;
      e.armed = true;
      n++;
    });
    return n;
  }
  function consumeNextTurnActions(state, inv) {
    ((state && state.effects) || []).forEach((e) => {
      if (!e || e.kind !== 'extraAction' || e.scope !== 'nextTurn') return;
      if (e.invId && String(e.invId) !== String(inv.id)) return;
      if (e.armed) { e.armed = false; e.consumed = true; }
    });
  }

  function actionAllowance(state, inv) {
    const bonus = ((state && state.effects) || []).filter((e) => e && e.kind === 'extraAction'
      && (!e.invId || String(e.invId) === String(inv.id))
      && (e.scope !== 'nextTurn' || e.armed)).reduce((n, e) => n + (Number(e.value) || 1), 0);
    return 3 + bonus;
  }

  function autoAdvanceIfDown(state, inv, rng) {
    if (state.phase !== 'investigation' || state.inv !== inv || !inv.defeated) return;
    if (!livingPlayers(state).length) return;
    inv.turnDone = true;
    inv.actions = 0;
    const next = livingPlayers(state).find((p) => !p.turnDone);
    if (next) {
      setActive(state, state.players.indexOf(next));
      armNextTurnActions(state, next);
      next.actions = actionAllowance(state, next);
      consumeNextTurnActions(state, next);
      next.actionsUsedTurn = 0;
      log(state, '轮到 ' + next.name + ' 行动');
      return;
    }
    enemyPhase(state);
    if (state.phase === 'ended') return;
    if (state.pendingAttack) { state.phaseResume = 'upkeep'; return; }
    upkeep(state, rng || Math.random);
  }

  function takeDamage(state, inv, n, opts) {
    if (!n) return;
    const scTake = SCENARIOS[state.scenario] || {};
    const forceDirect = typeof scTake.forceDirect === 'function' && scTake.forceDirect(state);
    const direct = !!(opts && opts.direct) || !!forceDirect;
    const cancelReq = { inv: inv, amount: n, kind: 'damage', direct: direct, event: opts && opts.event };
    runHooks('damageWouldApply', state, cancelReq);
    resolveReplacement(state, 'damage', cancelReq);
    n = Math.max(0, Number(cancelReq.amount) || 0);
    if (!n) return;
    if (inv.nextDamage) { n += Number(inv.nextDamage) || 0; inv.nextDamage = 0; log(state, inv.name + ' 的下一笔伤害被加重'); }
    let left = n;
    if (!direct && inv.ability === 'guardian' && !(inv.flags && inv.flags.guardianUsed) && left > 0) {
      left -= 1;
      inv.flags.guardianUsed = true;
      log(state, '退伍保安的本能：本次少受 1 点伤害');
    }
    const soakOpts = Object.assign({}, opts || {});
    if ((inv.flags && inv.flags.playerCardEffect) && !soakOpts.direct) soakOpts.playerCard = true;
    const scDmg = SCENARIOS[state.scenario] && SCENARIOS[state.scenario].damageRedirect;
    if (!direct && typeof scDmg === 'function') {
      const redirected = Math.max(0, Number(scDmg(state, inv, left, soakOpts)) || 0);
      if (redirected > 0) left = Math.max(0, left - redirected);
    }
    if (!direct) left = soakWithAssets(state, inv, 'health', left, soakOpts);
    if (left > 0) {
      inv.damage += left;
      if (inv.ability === 'survivor') {
        if (canGainResources(state, inv)) {
          inv.resources += 1;
          log(state, '流浪者的韧性：受到伤害后获得 1 点资源');
        } else {
          log(state, '流浪者的韧性：此地不能获得资源');
        }
      }
    }
    const lethalNow = inv.damage >= inv.maxHealth;
    const windowOpen = left > 0 && openDamageWindow(state, inv, left, opts);
    if (lethalNow && !windowOpen) applyInvestigatorDefeat(state, inv, 'damage');
  }

  function soakHorrorByDiscard(state, inv, e, n) {
    if (!e || !e.horrorDiscard || n <= 0) return n;
    const take = Math.min(n, (inv.deck || []).length);
    for (let i = 0; i < take; i++) inv.discard.push(inv.deck.shift());
    if (take > 0) log(state, inv.name + ' 弃掉 ' + take + ' 张牌抵消恐惧');
    const left = n - take;
    if (left > 0 && (inv.deck || []).length === 0) {
      inv.defeated = true;
      log(state, inv.name + ' 牌库为空，陷入疯狂');
      if (state.phase !== 'ended') endGame(state, 'lose', inv.name + ' 发了疯。' + (state.loseText || ''));
    }
    return left;
  }

  function takeHorror(state, inv, n, opts) {
    if (!n) return;
    const scHorror = SCENARIOS[state.scenario] || {};
    const forceDirect = typeof scHorror.forceDirect === 'function' && scHorror.forceDirect(state);
    const direct = !!(opts && opts.direct) || !!forceDirect;
    const cancelReq = { inv: inv, amount: n, kind: 'horror', direct: direct, event: opts && opts.event };
    runHooks('horrorWouldApply', state, cancelReq);
    resolveReplacement(state, 'horror', cancelReq);
    n = Math.max(0, Number(cancelReq.amount) || 0);
    if (!n) return;
    if (!n) return;
    let left = n;
    const soakOpts = Object.assign({}, opts || {});
    if ((inv.flags && inv.flags.playerCardEffect) && !soakOpts.direct) soakOpts.playerCard = true;
    if (!direct) left = soakWithAssets(state, inv, 'sanity', left, soakOpts);
    if (left > 0) inv.horror += left;
    if (left > 0 && state.phase !== 'ended' && !inv.defeated) {
      runScenarioHook(state, 'horrorChanged', { inv: inv, amount: left });
    }
    const lethalNow = !scHorror.noHorrorDefeat && !(opts && opts.noDefeat)
      && inv.horror >= inv.maxSanity - (Number(inv.sanityPenalty) || 0);
    const windowOpen = left > 0 && openDamageWindow(state, inv, 0, opts);
    if (lethalNow && !windowOpen) applyInvestigatorDefeat(state, inv, 'horror');
    if (left > 0 && inv.ability === 'agnes' && state.phase !== 'ended') {
      const target = enemiesAt(state, inv.location)[0];
      if (target) { target.health -= 1; log(state, '灵媒的感应让 ' + target.name + ' 受到 1 点伤害'); if (target.health <= 0) killEnemy(state, target); }
    }
  }

  function clueLocked(state, inv) {
    const sc = SCENARIOS[state.scenario] || {};
    if (typeof sc.clueLocked === 'function' && sc.clueLocked(state, inv)) return true;
    return enemiesAt(state, inv.location).some((e) => e.clueLock && e.health > 0
      && ((e.engagedWith && e.engagedWith.indexOf(inv.id) >= 0) || e.engaged));
  }

  function countsAsCultistVictory(state, enemy) {
    if (!enemy || !enemy.cultist) return false;
    const sc = SCENARIOS[state.scenario] || {};
    return !sc.uniqueCultistsOnly || !!enemy.uniqueCultist;
  }

  function addCultistVictory(state, enemy, how) {
    enemy.health = 0;
    enemy.engaged = false;
    if (!countsAsCultistVictory(state, enemy)) {
      enemy.defeated = true;
      enemy.inVictory = false;
      state.enemies = (state.enemies || []).filter((x) => String(x.id) !== String(enemy.id));
      log(state, enemy.name + ' ' + (how || '被解决') + '，不计入本章邪教徒目标。');
      return false;
    }
    enemy.inVictory = true;
    state.cultistsFound = (state.cultistsFound || 0) + 1;
    state.cultistVictoryNames = state.cultistVictoryNames || [];
    if (state.cultistVictoryNames.indexOf(enemy.name) < 0) state.cultistVictoryNames.push(enemy.name);
    const vp = Number(enemy.victory) || 0;
    if (vp && !enemy.victoryXpAdded) {
      state.victoryXp = (Number(state.victoryXp) || 0) + vp;
      enemy.victoryXpAdded = true;
    }
    if (vp && !enemy.victoryDisplayed) {
      state.victoryDisplay = state.victoryDisplay || [];
      state.victoryDisplay.push({ id: enemy.cardId || enemy.card || enemy.key, name: enemy.name, victory: vp, source: 'enemy' });
      enemy.victoryDisplayed = true;
    }
    state.enemies = (state.enemies || []).filter((x) => String(x.id) !== String(enemy.id));
    log(state, enemy.name + ' ' + (how || '被解决') + '，加入胜利区（' + state.cultistsFound + ' 名独特邪教徒）');
    const sc = SCENARIOS[state.scenario] || {};
    if (sc.winCultists && state.cultistsFound >= sc.winCultists) {
      if (sc.winResolution) {
        state.pendingResolution = {
          id: state.scenario + '-win-resolution',
          title: sc.winResolutionTitle || '目标完成',
          text: sc.winResolutionText || sc.winText || '所有邪教徒都已落网。',
          choices: [sc.winResolution]
        };
        return false;
      }
      endGame(state, 'win', sc.winText || '你解决了所有邪教徒。');
      return true;
    }
    checkMidnightAct(state);
    return state.phase === 'ended';
  }

  function attachmentsFor(state, targetType, targetId) {
    return (state.attachments || []).filter(function (a) {
      return a && a.targetType === targetType && String(a.targetId) === String(targetId);
    });
  }

  function discardAttachment(state, att) {
    if (!att) return false;
    var owner = playerList(state).filter(function (p) { return String(p.id) === String(att.ownerId); })[0] || state.inv;
    if (window.ArkhamEngine && window.ArkhamEngine.revertAttachment) window.ArkhamEngine.revertAttachment(state, att);
    var boundAside = ['10086', '10087', '10088', '10089', '10090'].indexOf(String(att.cardId)) >= 0;
    if (boundAside) {
      state.setAsideCards = state.setAsideCards || [];
      state.setAsideCards.push(att.cardId);
    } else if (owner) {
      owner.discard.push(att.cardId);
    }
    state.attachments = (state.attachments || []).filter(function (x) { return x !== att; });
    log(state, att.name + (boundAside ? ' 离场，放在一边' : ' 离开场，进入弃牌堆'));
    return true;
  }

  function detachEnemyAttachments(state, enemy) {
    attachmentsFor(state, 'enemy', enemy.id).forEach(function (att) { discardAttachment(state, att); });
  }

  function killEnemy(state, enemy) {
    if (enemy.defeatHealsFully) {
      const preventCtx = { enemy: enemy, prevented: false };
      runScenarioHook(state, 'enemyWouldBeDefeated', preventCtx);
      if (preventCtx.prevented) {
        enemy.health = Math.max(1, Number(enemy.maxHealth) || 1);
        return;
      }
    }
    if (enemy.defeatHealsTo) {
      runScenarioHook(state, 'enemyWouldBeDefeated', { enemy: enemy });
      enemy.health = Math.max(1, Number(enemy.defeatHealsTo) || 1);
      log(state, enemy.name + ' 将要被击败：改为治愈伤害，直到剩余 ' + enemy.health + ' 点生命。');
      return;
    }
    if (enemy.cannotDefeat || enemy.cannotBeDefeated) {
      log(state, enemy.name + ' 不能被击败');
      runScenarioHook(state, 'enemyWouldBeDefeated', { enemy: enemy });
      if (Number(enemy.health) <= 0) enemy.health = Math.max(1, Number(enemy.health) || 1);
      enemy.engaged = false;
      return;
    }
    enemy.health = 0;
    enemy.engaged = false;
    state.flags = state.flags || {};
    state.flags.lastDefeatedEnemy = {
      id: enemy.id, key: enemy.key, name: enemy.name,
      health: Number(enemy.maxHealth) || Number(enemy.health) || 0,
      damage: Number(enemy.damage) || 0, horror: Number(enemy.horror) || 0,
      elite: !!enemy.elite, location: enemy.location
    };
    const defeatedAttachments = (state.attachments || []).filter((a) => a.targetType === 'enemy' && String(a.targetId) === String(enemy.id));
    detachEnemyAttachments(state, enemy);
    log(state, enemy.name + ' 被击败');
    const killer = state.inv && state.inv.location === enemy.location ? state.inv : null;
    if (Number(enemy.victory)) {
      if (!enemy.victoryXpAdded) {
        state.victoryXp = (Number(state.victoryXp) || 0) + Number(enemy.victory);
        enemy.victoryXpAdded = true;
      }
      if (!enemy.victoryDisplayed) {
        state.victoryDisplay = state.victoryDisplay || [];
        state.victoryDisplay.push({ id: enemy.cardId || enemy.card || enemy.key, name: enemy.name, victory: Number(enemy.victory), source: 'enemy' });
        enemy.victoryDisplayed = true;
      }
    }
    state.flags = state.flags || {};
    state.flags.defeatedHealthThisTurn = (Number(state.flags.defeatedHealthThisTurn) || 0)
      + (Number(enemy.maxHealth) || Number(enemy.health) || 0);
    if (enemy.vengeance) {
      state.vengeance = (Number(state.vengeance) || 0) + Number(enemy.vengeance);
      state.victoryDisplay = state.victoryDisplay || [];
      state.victoryDisplay.push({ id: enemy.cardId || enemy.key, name: enemy.name, vengeance: Number(enemy.vengeance) || 0, victory: Number(enemy.victory) || 0, source: 'enemy' });
      log(state, enemy.name + ' 带有复仇 ' + enemy.vengeance + '，已放入胜利区');
      refreshVengeanceEnemies(state);
    }
    if (enemy.leaveToChaos) {
      state.chaos.push('hunter_horror');
      log(state, enemy.name + ' 离场：被放入混沌袋。');
    }
    if (enemy.defeatDiscoverAnyClue) {
      const pool = Object.keys(state.locations || {})
        .filter((k) => state.locations[k] && (Number(state.locations[k].clues) || 0) > 0)
        .sort((a, b) => (Number(state.locations[b].clues) || 0) - (Number(state.locations[a].clues) || 0));
      if (pool.length) {
        const loc = state.locations[pool[0]];
        const who = killer || state.inv;
        loc.clues -= 1;
        gainClues(state, who, 1, loc);
        log(state, enemy.name + ' 被击败：' + who.name + ' 发现' + loc.name + '的 1 个线索。');
      }
    }
    if (enemy.defeatHorror > 0) {
      playerList(state).filter((p) => !p.defeated && p.location === enemy.location).forEach((p) => {
        takeHorror(state, p, enemy.defeatHorror);
        log(state, p.name + ' 因 ' + enemy.name + ' 被击败承受 ' + enemy.defeatHorror + ' 点恐惧');
      });
      if (state.phase === 'ended') return;
    }
    const inv = state.inv;
    if (inv.ability === 'roland' && state.locations[inv.location] && state.locations[inv.location].clues > 0) {
      state.locations[inv.location].clues -= 1;
      gainClues(state, inv, 1, state.locations[inv.location]);
      log(state, '侦探的直觉：发现 1 个线索');
    }
    const tags = (enemy.tags || []).concat(enemy.cultist ? ['cultist'] : []);
    if (tags.length) {
      state.defeatedTags = state.defeatedTags || {};
      tags.forEach((tag) => { state.defeatedTags[tag] = (state.defeatedTags[tag] || 0) + 1; });
    }
    if (enemy.card === '01116' || enemy.cardId === '01116') {
      state.flags = state.flags || {};
      state.flags.ghoulPriestAlive = false;
    }
    if (enemy.cultist) {
      if (state.scenario === 'midnight') {
        state.pendingInterrogation = { name: enemy.name, location: enemy.location, id: enemy.id };
      }
      if (countsAsCultistVictory(state, enemy) && addCultistVictory(state, enemy, '被击败')) return;
      if (!countsAsCultistVictory(state, enemy)) {
        enemy.defeated = true;
        enemy.health = 0;
        state.enemies = (state.enemies || []).filter((x) => String(x.id) !== String(enemy.id));
      }
    }
    if (enemy.boss) {
      const sc = SCENARIOS[state.scenario] || {};
      if (sc.bossResolveOnDefeat || (sc.boss && sc.boss.resolveOnDefeat)
        || (sc.resolutions && Object.keys(sc.resolutions).length && !sc.boss)) {
        runScenarioHook(state, 'bossDefeated', { enemy: enemy });
        runScenarioHook(state, 'enemyDefeated', { enemy: enemy, tags: tags });
        runHooks('bossDefeated', state, { enemy: enemy, tags: tags });
        runHooks('enemyDefeated', state, { enemy: enemy, tags: tags, attachments: defeatedAttachments });
        return;
      }
      state.act.stage = 3;
      endGame(state, 'win', state.winText || '你活了下来。');
    }
    runScenarioHook(state, 'enemyDefeated', { enemy: enemy, tags: tags });
    runHooks('enemyDefeated', state, { enemy: enemy, tags: tags, attachments: defeatedAttachments });
  }

  function checkMidnightAct(state) {
    if (state.scenario !== 'midnight') return;
    if (state.act.stage !== 1) return;
    const need = state.act.cultists || 3;
    if ((state.cultistsFound || 0) < need) return;
    state.act.stage = 2;
    state.act.label = SCENARIOS.midnight.act[1].label;
    const cfg = SCENARIOS.midnight;
    const boss = makeEnemy(state, cfg.boss.key, cfg.boss.loc);
    state.locations[cfg.boss.loc].revealed = true;
    if (state.flags.ritualOver) buffBoss(state, boss);
    log(state, cfg.act[1].label + '：' + cfg.boss.spawnText);
    if (boss) log(state, '仪式主持者现身：' + boss.name);
    runScenarioHook(state, 'actAdvanced', { stage: 2 });
    runHooks('actAdvanced', state, { stage: 2 });
  }

  function advanceAbyssAct(state) {
    if (state.scenario !== 'abyss') return;
    if (state.act.stage !== 1) return;
    state.act.stage = 2;
    state.act.label = SCENARIOS.abyss.act[1].label;
    const cfg = SCENARIOS.abyss;
    const boss = makeEnemy(state, cfg.boss.key, cfg.boss.loc);
    state.locations[cfg.boss.loc].revealed = true;
    if (state.flags.ritualOver) buffBoss(state, boss);
    log(state, cfg.act[1].label + '：' + cfg.boss.spawnText);
    if (boss) log(state, '深渊吞噬者现身：' + boss.name);
    runScenarioHook(state, 'actAdvanced', { stage: 2 });
    runHooks('actAdvanced', state, { stage: 2 });
  }

  function commitValue(card, statKey) {
    if (!card) return 0;
    if (card.icons && typeof card.icons[statKey] === 'number') return card.icons[statKey];
    if (card.commit && typeof card.commit[statKey] === 'number') return card.commit[statKey];
    return card.type === 'event' ? 1 : 0;
  }

  function testReactionCards(state, inv, kind, opts) {
    const out = [];
    livingPlayers(state).forEach((p) => {
      if (opts && opts.ownerOnly && String(p.id) !== String(inv.id)) return;
      if (opts && opts.atLocation && String(p.location) !== String(inv.location)) return;
      (p.hand || []).forEach((id, ix) => {
        const def = CARDS[id] || {};
        const req = def.officialScript && def.officialScript.requires;
        if (def.type !== 'event' || !req || req.kind !== kind) return;
        if ((Number(p.resources) || 0) < (Number(def.cost) || 0)) return;
        out.push({ id, ix, def, ownerId: p.id, ownerName: p.name, own: String(p.id) === String(inv.id) });
      });
    });
    return out;
  }

  function openTestStartWindow(state, flow) {
    const inv = playerById(state, flow.invId);
    const peril = !!(flow.opts && flow.opts.peril);
    const list = testReactionCards(state, inv, 'testStart', { atLocation: true, ownerOnly: peril });
    const scStart = SCENARIOS[state.scenario] || {};
    const extra = typeof scStart.testStartOptions === 'function'
      ? (scStart.testStartOptions(state, flow, inv) || [])
      : [];
    if (!list.length && !extra.length) return false;
    const skipLabel = list.length ? '不打出，揭示标记' : '不投入，揭示标记';
    state.pendingChoice = {
      id: 'test-start-' + state.testSeq,
      inv: peril ? inv.id : null, invName: peril ? inv.name : '检定开始反应',
      title: '检定开始时',
      text: inv.name + ' 的 ' + flow.statKey + ' 检定开始，是否打出反应？',
      options: list.map((x) => ({ key: 'tst:start:' + x.ownerId + ':' + x.ix, label: '打出 ' + x.def.name }))
        .concat(extra)
        .concat([{ key: 'tst:start-skip', label: skipLabel }]),
      data: { cardId: 'testWindow', phase: 'start' }, kind: 'testWindow'
    };
    flow.step = 'start';
    return true;
  }

  function openTestRerollWindow(state, flow) {
    state.pendingChoice = {
      id: 'test-reroll-' + state.testSeq,
      inv: flow.invId, invName: (playerById(state, flow.invId) || {}).name || '',
      title: '取消并重抽标记',
      text: '当前标记为 ' + tokenText(flow.token) + '，是否取消并重抽？剩余 ' + flow.cancelTokens + ' 次。',
      options: [
        { key: 'tst:reroll', label: '取消并重抽' },
        { key: 'tst:keep', label: '保留当前标记' }
      ],
      data: { cardId: 'testWindow', phase: 'reroll' }, kind: 'testWindow'
    };
    flow.step = 'reroll';
    return true;
  }

  function openTestTokenWindow(state, flow) {
    const inv = playerById(state, flow.invId);
    const peril = !!(flow.opts && flow.opts.peril);
    const scToken = SCENARIOS[state.scenario] || {};
    const list = testReactionCards(state, inv, 'testTokenReveal', { atLocation: true, ownerOnly: peril });
    const extra = (typeof scToken.testTokenOptions === 'function') ? (scToken.testTokenOptions(state, flow, inv) || []) : [];
    if (!list.length && !extra.length) return false;
    const options = [];
    list.forEach((x) => {
      options.push({ key: 'tst:take:' + x.ownerId + ':' + x.ix, label: '打出 ' + x.def.name });
    });
    (inv.hand || []).forEach((id, ix) => {
      const def = CARDS[id];
      if (!def) return;
      const req = def.officialScript && def.officialScript.requires;
      if (req && req.kind === 'testTokenReveal') return;
      options.push({ key: 'tst:commit:' + ix, label: '投入 ' + (def.name || id) + '（+' + commitValue(def, flow.statKey) + '）' });
    });
    flow.committedEntries.forEach((c, ix) => {
      options.push({ key: 'tst:return:' + ix, label: '取回已投入的 ' + c.name });
    });
    extra.forEach((o) => options.push(o));
    options.push({ key: 'tst:token-skip', label: '不处理，继续结算' });
    let tokenSeq = state.testSeq;
    if (!tokenSeq) {
      state._testWindowSeq = (Number(state._testWindowSeq) || 0) + 1;
      tokenSeq = 'w' + state._testWindowSeq;
    }
    state.pendingChoice = {
      id: 'test-token-' + tokenSeq,
      inv: peril ? inv.id : null, invName: peril ? inv.name : '标记揭示反应',
      title: '符号标记揭示后',
      text: '揭示了 ' + tokenText(flow.token) + '。是否处理标记反应或调整投入卡牌？',
      options,
      data: { cardId: 'testWindow', phase: 'token' }, kind: 'testWindow'
    };
    flow.step = 'token';
    return true;
  }

  function openTestFailWindow(state, flow) {
    if (flow.token === 'auto') return false;
    const inv = playerById(state, flow.invId);
    const list = testReactionCards(state, inv, 'testWouldFail', { atLocation: true, ownerOnly: !!(flow.opts && flow.opts.peril) })
      .filter((x) => (x.def.officialScript.requires.scope === 'owner' ? x.own : true));
    if (!list.length) return false;
    state.pendingChoice = {
      id: 'test-fail-' + state.testSeq,
      inv: inv.id, invName: inv.name,
      title: '检定将要失败',
      text: '本次检定当前总值 ' + flow.total + '，难度 ' + flow.difficulty + '。是否打出改写结果？',
      options: list.map((x) => ({ key: 'tst:fail:' + x.ownerId + ':' + x.ix, label: '打出 ' + x.def.name }))
        .concat([{ key: 'tst:fail-skip', label: '不打出，按失败结算' }]),
      data: { cardId: 'testWindow', phase: 'fail' }, kind: 'testWindow'
    };
    flow.step = 'fail';
    return true;
  }

  function openTestSucceedWindow(state, flow) {
    const inv = playerById(state, flow.invId);
    const list = testReactionCards(state, inv, 'testWouldSucceed', { ownerOnly: true });
    if (!list.length) return false;
    state.pendingChoice = {
      id: 'test-succeed-' + state.testSeq,
      inv: inv.id, invName: inv.name,
      title: '检定将要成功',
      text: '本次检定当前总值 ' + flow.total + '，难度 ' + flow.difficulty + '。是否打出《艺高胆大》获得 +2？',
      options: list.map((x) => ({ key: 'tst:succeed:' + x.ownerId + ':' + x.ix, label: '打出 ' + x.def.name }))
        .concat([{ key: 'tst:succeed-skip', label: '不打出，按当前结果结算' }]),
      data: { cardId: 'testWindow', phase: 'succeed' }, kind: 'testWindow'
    };
    flow.step = 'succeed';
    return true;
  }

  function recalcTestFlow(flow, state) {
    if (state && flow.scNow && typeof flow.scNow.adjustTestFlow === 'function') {
      flow.scNow.adjustTestFlow(state, flow);
    }
    flow.total = flow.base + flow.mod + flow.bonus + flow.commitBonus;
    if (flow.forceAtDifficulty) flow.total = flow.difficulty;
    flow.success = flow.forceAtDifficulty
      || ((flow.beginAutoSuccess || (flow.token !== 'auto' && flow.total >= flow.difficulty))
        && !flow.beginAutoFail);
  }

  function runTestQueue(state, statKey, difficulty, rng, opts, onDone) {
    if (state.testFlow || state.pendingChoice) {
      state.testQueue = state.testQueue || [];
      state.testQueue.push({ statKey: statKey, difficulty: difficulty, rng: rng, opts: opts, onDone: onDone });
      return { ok: true, queued: true, state: state };
    }
    return testThen(state, statKey, difficulty, rng, opts, onDone);
  }

  /* 场景自定义选择队列：只排在另一个“普通自定义选择”之后，
     不碰 encounterWindow / attackWindow / damageWindow 等依赖并行状态的内部选择。 */
  function queueChoice(state, choice) {
    if (!choice) return false;
    const cur = state.pendingChoice;
    if (!cur) { state.pendingChoice = choice; return true; }
    if (cur.kind && cur.kind !== 'custom') return false;
    state.choiceQueue = state.choiceQueue || [];
    state.choiceQueue.push(choice);
    return true;
  }

  function resumeChoiceQueue(state) {
    if (state.phase === 'ended' || state.testFlow || state.pendingChoice) return false;
    if (!state.choiceQueue || !state.choiceQueue.length) return false;
    state.pendingChoice = state.choiceQueue.shift();
    return true;
  }

  function finishTestFlow(state, flow) {
    const inv = playerById(state, flow.invId);
    let token = flow.token;
    let mod = flow.mod;
    let token2 = flow.token2;
    let mod2 = flow.mod2;
    let total = flow.total;
    let success = flow.success;
    if (!success && token !== 'auto' && inv.ability === 'wendy' && !(inv.flags && inv.flags.wendyLuck)) {
      if (inv.flags) inv.flags.wendyLuck = true;
      token = pickToken(state, flow.rng);
      mod = skillTokenMod(state, token, inv);
      if (flow.opts && flow.opts.doubleNegativeToken && mod < 0 && token !== 'auto') mod *= 2;
      total = flow.base + mod + flow.bonus + flow.commitBonus;
      success = token !== 'auto' && total >= flow.difficulty;
      log(state, '温蒂的运气：重抽混沌标记');
    }
    if (flow.opts && flow.opts.zeroSanityAutoFail && ['elder', '+1', '0', '-1'].indexOf(token) >= 0) {
      const old = token;
      token = 'auto';
      mod = 0;
      total = flow.base + mod + flow.bonus + flow.commitBonus;
      success = false;
      log(state, inv.name + ' 已无剩余神智：' + tokenText(old) + ' 视为自动失败');
    }
    if (typeof flow.scNow.revealAnotherToken === 'function' && flow.scNow.revealAnotherToken(state, token, inv)) {
      token2 = pickToken(state, flow.rng);
      mod2 = skillTokenMod(state, token2, inv);
      if (typeof flow.scNow.tokenModifier === 'function') {
        mod2 += Number(flow.scNow.tokenModifier(state, token2, inv, flow.statKey, flow.atNow)) || 0;
      }
      if (flow.canceledToken && token2 === flow.canceledToken) {
        const old2 = token2;
        token2 = pickToken(state, flow.rng);
        while (token2 === old2) token2 = pickToken(state, flow.rng);
        mod2 = skillTokenMod(state, token2, inv);
        if (typeof flow.scNow.tokenModifier === 'function') {
          mod2 += Number(flow.scNow.tokenModifier(state, token2, inv, flow.statKey, flow.atNow)) || 0;
        }
        log(state, '被取消的 ' + tokenText(old2) + ' 再次出现：取消并重抽为 ' + tokenText(token2));
      }
      if (flow.opts && flow.opts.doubleNegativeToken && mod2 < 0 && token2 !== 'auto') mod2 *= 2;
      mod += mod2;
      total = flow.base + mod + flow.bonus + flow.commitBonus;
      success = token !== 'auto' && total >= flow.difficulty;
      log(state, tokenText(token) + '：再揭示一个标记（' + tokenText(token2) + '）');
    }
    state.testSeq = (state.testSeq || 0) + 1;
    if (typeof flow.scNow.forceFailToken === 'function' && flow.scNow.forceFailToken(state, token, inv)) {
      success = false;
      log(state, tokenText(token) + '：本次检定自动失败。');
    }
    state.lastTest = {
      inv: inv.id, seq: state.testSeq,
      stat: flow.statKey, base: flow.base, token: token, tokenText: tokenText(token),
      token2: token2, token2Text: token2 ? tokenText(token2) : null, mod2: mod2,
      mod: mod, bonus: flow.bonus, commitBonus: flow.commitBonus,
      commit: flow.committedEntries.map((c) => c.name),
      total: total, difficulty: flow.difficulty, success: success,
      by: success ? 0 : Math.max(0, flow.difficulty - total),
      actionKind: state.testAction || null,
      enemyTraits: state.lastTestEnemyTraits || '',
      enemyId: (flow.opts && (flow.opts.enemyId || flow.opts.attackEnemyId || flow.opts.evadeEnemyId)) || null,
      evade: !!(flow.opts && flow.opts.evade), evadeEnemyId: (flow.opts && flow.opts.evadeEnemyId) || null
    };
    state.flags = state.flags || {};
    state.flags.lastTestSuccess = !!success;
    state.flags.lastTestMargin = success ? Math.max(0, total - flow.difficulty) : 0;
    state.flags.lastTestRound = Number(state.round) || 1;
    runScenarioHook(state, 'testResolved', { inv: inv, token: token, token2: token2, success: success, successBy: total - flow.difficulty, stat: flow.statKey, evade: !!(flow.opts && flow.opts.evade) });
    runHooks('testResolved', state, { inv: inv, token: token, success: success, stat: flow.statKey });
    runHooks('testFinished', state, state.lastTest);
    state.testFlow = null;
    const done = flow.onDone;
    const doneResult = done ? done(success, total - flow.difficulty) : { success: success };
    if (flow.opts && flow.opts.peril) state.perilContext = null;
    if (!state.pendingChoice && !state.testFlow && state.testQueue && state.testQueue.length) {
      const q = state.testQueue.shift();
      return testFlow(state, q.statKey, q.difficulty, q.rng, q.opts, q.onDone);
    }
    runScenarioHook(state, 'testFlowFinished', flow);
    runHooks('testFlowFinished', state, flow);
    if (resumeEndTurnAfterDelay(state, flow.rng)) return { ok: true, state: state };
    state.testAction = null;
    return doneResult;
  }

  function advanceTestFlow(state, flow) {
    for (;;) {
      if (flow.step === 'prepare') {
        const inv = playerById(state, flow.invId);
        const scNow = SCENARIOS[state.scenario] || {};
        const opts = flow.opts || {};
        const atNow = state.locations[inv.location] || {};
        flow.atNow = atNow;
        flow.scNow = scNow;
        const investigating = !!opts.investigate;
        if (investigating && Number(atNow.investigateBonusFlat)) flow.bonus += Number(atNow.investigateBonusFlat);
        let commit = (opts.commit || []).slice();
        if (inv.noCommitUnlessClue && investigating && (Number(atNow.clues) || 0) > 0
          && !inv.discoveredClueThisRound && commit.length) {
          commit = [];
          log(state, '寻求真相：本轮尚未发现线索，不能投入卡牌。');
        }
        let bodyDouble = 0;
        commit.slice().sort((a, b) => b - a).forEach((idx) => {
          const cardId = inv.hand[idx];
          if (!cardId) return;
          const card = CARDS[cardId];
          if (!card) return;
          if (atNow.noSkillCommit && card.type === 'skill') {
            log(state, atNow.name + '里不能投入技能卡');
            return;
          }
          const scCommit = SCENARIOS[state.scenario] || {};
          if (typeof scCommit.commitBlocked === 'function' && scCommit.commitBlocked(state, inv, card)) {
            log(state, '本轮不能投入这类卡牌');
            return;
          }
          if (typeof scCommit.commitBlocked !== 'function'
            && typeof scCommit.cardTypeBlocked === 'function' && scCommit.cardTypeBlocked(state, inv, card)) {
            log(state, '本轮不能投入这类卡牌');
            return;
          }
          const value = commitValue(card, flow.statKey);
          flow.commitBonus += value;
          if (inv.bodyYithian && !bodyDouble && value > 0) bodyDouble = value;
          flow.committedEntries.push({ id: cardId, name: card.name || cardId, value: value });
          inv.hand.splice(idx, 1);
          inv.discard.push(cardId);
        });
        if (bodyDouble) {
          flow.commitBonus += bodyDouble;
          log(state, '异形身体：将投入卡牌的技能图标翻倍（+' + bodyDouble + '）');
        }
        if (investigating && atNow.doubleCommitIcons) flow.commitBonus *= 2;
        if (typeof scNow.afterCommit === 'function') {
          scNow.afterCommit(state, inv, flow, flow.committedEntries, commit);
        }
        flow.base = totalStat(state, inv, flow.statKey);
        if (investigating && atNow.doubleBase) flow.base *= 2;
        const diffAdj = typeof scNow.testDifficultyModifier === 'function'
          ? (Number(scNow.testDifficultyModifier(state, inv, flow.statKey, { commit: commit, investigating: investigating, location: atNow })) || 0)
          : 0;
        flow.difficulty = Math.max(0, flow.difficulty + diffAdj);
        flow.beginCtx = {
          state: state, inv: inv, statKey: flow.statKey, difficulty: flow.difficulty,
          base: flow.base, bonus: flow.bonus, skipToken: false, tokenOverride: null,
          autoSuccess: false, autoFail: false
        };
        runHooks('testWouldBegin', state, flow.beginCtx);
        flow.base = Number(flow.beginCtx.base);
        flow.bonus = Number(flow.beginCtx.bonus) || 0;
        flow.difficulty = Math.max(0, Number(flow.beginCtx.difficulty) || 0);
        flow.beginAutoSuccess = !!flow.beginCtx.autoSuccess;
        flow.beginAutoFail = !!flow.beginCtx.autoFail;
        flow.step = 'start';
        continue;
      }
      if (flow.step === 'start') {
        if (!flow.legacy && openTestStartWindow(state, flow)) return { paused: true };
        flow.step = 'reveal';
        continue;
      }
      if (flow.step === 'reveal') {
        const inv = playerById(state, flow.invId);
        if (!flow.beginCtx.skipToken) {
          const revealCtx = { state: state, inv: inv, statKey: flow.statKey, rng: flow.rng, token: flow.beginCtx.tokenOverride || null, skip: false };
          runHooks('tokenWouldReveal', state, revealCtx);
          if (!revealCtx.skip) {
            flow.token = revealCtx.token || pickToken(state, flow.rng);
            flow.mod = skillTokenMod(state, flow.token, inv);
            if (flow.token === 'elder') flow.mod += Number(inv.elderSignBonus) || 0;
          }
        }
        if (typeof flow.scNow.tokenModifier === 'function') {
          flow.mod += Number(flow.scNow.tokenModifier(state, flow.token, inv, flow.statKey, flow.atNow)) || 0;
        }
        flow.tokenSymbol = chaosSymbol(flow.token);
        if (flow.opts && flow.opts.doubleNegativeToken && flow.mod < 0 && flow.token !== 'auto') flow.mod *= 2;
        flow.step = 'token';
        continue;
      }
      if (flow.step === 'token') {
        if (!flow.legacy && flow.cancelTokens > 0 && !flow.keepToken && cancelAllowed(state, flow.inv || state.inv)) {
          openTestRerollWindow(state, flow);
          return { paused: true };
        }
        if (!flow.legacy && (flow.tokenSymbol || typeof flow.scNow.testTokenOptions === 'function')
          && !flow.tokenWindowDone) {
          if (openTestTokenWindow(state, flow)) return { paused: true };
        }
        flow.step = 'calc';
        continue;
      }
      if (flow.step === 'calc') {
        recalcTestFlow(flow, state);
        flow.step = 'fail';
        continue;
      }
      if (flow.step === 'fail') {
        if (!flow.legacy && !flow.success && !flow.failWindowDone) {
          if (openTestFailWindow(state, flow)) return { paused: true };
        }
        flow.step = 'succeed';
        continue;
      }
      if (flow.step === 'succeed') {
        if (!flow.legacy && flow.success && !flow.succeedWindowDone) {
          if (openTestSucceedWindow(state, flow)) return { paused: true };
        }
        flow.step = 'resolve';
        continue;
      }
      if (flow.step === 'resolve') {
        return finishTestFlow(state, flow);
      }
      return { paused: true };
    }
  }

  function resolveTestWindow(state, choice, actorId) {
    const flow = state.testFlow;
    if (!flow) { state.pendingChoice = null; return { ok: true, state: state }; }
    const phase = (state.pendingChoice && state.pendingChoice.data && state.pendingChoice.data.phase) || flow.step;
    state.pendingChoice = null;
    const inv = playerById(state, flow.invId);
    if (phase === 'start') {
      if (/^dc:possess:/.test(choice)) {
        const owner = playerById(state, String(choice).split(':')[2]);
        if (owner && (!actorId || String(actorId) === String(owner.id))) {
          const hi = (owner.hand || []).indexOf('03340');
          if (hi >= 0) {
            owner.hand.splice(hi, 1);
            owner.discard.push('03340');
            flow.beginAutoFail = true;
            log(state, owner.name + ' 将《恶灵附身（叛变）》投入本次检定：本次检定自动失败。');
          }
        }
        flow.step = 'reveal';
        return advanceTestFlow(state, flow);
      }
      if (/^tst:start:/.test(choice)) {
        const m = /^tst:start:(.+):(\d+)$/.exec(choice);
        const owner = m && playerById(state, m[1]);
        if (owner && (!actorId || String(actorId) === String(owner.id))) {
          const id = owner.hand[Number(m[2])];
          const def = CARDS[id];
          if (def && (Number(owner.resources) || 0) >= (Number(def.cost) || 0)) {
            owner.resources -= Number(def.cost) || 0;
            owner.hand.splice(Number(m[2]), 1);
            owner.discard.push(id);
            flow.cancelTokens = 2;
            log(state, owner.name + ' 打出《' + def.name + '》：本次检定可取消并重抽 2 次标记');
          }
        }
      }
      flow.step = 'reveal';
      return advanceTestFlow(state, flow);
    }
    if (phase === 'reroll') {
      if (choice === 'tst:reroll' && flow.cancelTokens > 0 && cancelAllowed(state, flow.inv || state.inv)) {
        flow.cancelTokens -= 1;
        flow.keepToken = false;
        flow.token = pickToken(state, flow.rng);
        flow.mod = skillTokenMod(state, flow.token, inv);
        flow.tokenSymbol = chaosSymbol(flow.token);
        if (typeof flow.scNow.tokenModifier === 'function') {
          flow.mod += Number(flow.scNow.tokenModifier(state, flow.token, inv, flow.statKey, flow.atNow)) || 0;
        }
        if (flow.opts && flow.opts.doubleNegativeToken && flow.mod < 0 && flow.token !== 'auto') flow.mod *= 2;
        log(state, inv.name + ' 取消标记并重抽：' + tokenText(flow.token));
      } else if (choice === 'tst:keep') {
        flow.keepToken = true;
        log(state, inv.name + ' 保留当前混沌标记：' + tokenText(flow.token));
      }
      flow.step = 'token';
      return advanceTestFlow(state, flow);
    }
    if (phase === 'token') {
      if (/^tst:take:/.test(choice)) {
        const m = /^tst:take:(.+):(\d+)$/.exec(choice);
        const owner = m && playerById(state, m[1]);
        if (owner && (!actorId || String(actorId) === String(owner.id))) {
          const ix = Number(m[2]);
          const id = owner.hand[ix];
          const def = CARDS[id];
          if (def && (Number(owner.resources) || 0) >= (Number(def.cost) || 0)) {
            owner.resources -= Number(def.cost) || 0;
            owner.hand.splice(ix, 1);
            owner.discard.push(id);
            log(state, owner.name + ' 打出《' + def.name + '》');
          }
        }
      } else if (/^tst:commit:/.test(choice)) {
        const ix = Number(choice.split(':')[2]);
        const id = inv.hand[ix];
        const def = CARDS[id];
        if (def) {
          const value = commitValue(def, flow.statKey);
          inv.hand.splice(ix, 1);
          inv.discard.push(id);
          flow.committedEntries.push({ id: id, name: def.name || id, value: value });
          flow.commitBonus += value;
          log(state, inv.name + ' 通过《蝴蝶效应》额外投入 ' + def.name + '（+' + value + '）');
        }
      } else if (/^tst:return:/.test(choice)) {
        const ix = Number(choice.split(':')[2]);
        const entry = flow.committedEntries[ix];
        if (entry) {
          const di = (inv.discard || []).lastIndexOf(entry.id);
          if (di >= 0) inv.discard.splice(di, 1);
          inv.hand.push(entry.id);
          flow.commitBonus -= Number(entry.value) || 0;
          flow.committedEntries.splice(ix, 1);
          log(state, inv.name + ' 通过《蝴蝶效应》取回 ' + entry.name);
        }
      } else if (/^scn:/.test(choice)) {
        const scWin = SCENARIOS[state.scenario] || {};
        if (typeof scWin.testTokenChoice === 'function') scWin.testTokenChoice(state, flow, inv, choice);
      } else if (choice === 'tst:token-skip') {
        const scWinSkip = SCENARIOS[state.scenario] || {};
        if (typeof scWinSkip.testTokenChoice === 'function') scWinSkip.testTokenChoice(state, flow, inv, choice);
      }
      flow.tokenWindowDone = true;
      flow.step = 'calc';
      return advanceTestFlow(state, flow);
    }
    if (phase === 'fail') {
      if (/^tst:fail:/.test(choice)) {
        const m = /^tst:fail:(.+):(\d+)$/.exec(choice);
        const owner = m && playerById(state, m[1]);
        if (owner && (!actorId || String(actorId) === String(owner.id))) {
          const ix = Number(m[2]);
          const id = owner.hand[ix];
          const def = CARDS[id];
          if (def && (Number(owner.resources) || 0) >= (Number(def.cost) || 0)) {
            owner.resources -= Number(def.cost) || 0;
            owner.hand.splice(ix, 1);
            owner.discard.push(id);
            if (id === '12082') {
              flow.forceAtDifficulty = true;
              if (flow.tokenSymbol) takeHorror(state, inv, 1);
              log(state, owner.name + ' 打出《苦苦支撑》：本次检定改为成功且等于难度');
            } else if (id === '60528') {
              flow.bonus += 3;
              drawCards(state, inv, 1);
              log(state, owner.name + ' 打出《运气好！》：本次检定 +3，' + inv.name + ' 抽 1 张牌');
            }
          }
        }
      }
      flow.failWindowDone = true;
      recalcTestFlow(flow, state);
      flow.step = 'succeed';
      return advanceTestFlow(state, flow);
    }
    if (phase === 'succeed') {
      if (/^tst:succeed:/.test(choice)) {
        const m = /^tst:succeed:(.+):(\d+)$/.exec(choice);
        const owner = m && playerById(state, m[1]);
        if (owner && (!actorId || String(actorId) === String(owner.id))) {
          const ix = Number(m[2]);
          const id = owner.hand[ix];
          const def = CARDS[id];
          if (def && (Number(owner.resources) || 0) >= (Number(def.cost) || 0)) {
            owner.resources -= Number(def.cost) || 0;
            owner.hand.splice(ix, 1);
            owner.discard.push(id);
            flow.bonus += Number(def.officialScript && def.officialScript.ops && def.officialScript.ops[0] && def.officialScript.ops[0].value) || 2;
            log(state, owner.name + ' 打出《' + def.name + '》：本次检定 +2');
          }
        }
      }
      flow.succeedWindowDone = true;
      recalcTestFlow(flow, state);
      flow.step = 'resolve';
      return advanceTestFlow(state, flow);
    }
    state.testFlow = null;
    return { ok: true, state: state };
  }

  function testFlow(state, statKey, difficulty, rng, opts, onDone) {
    const inv = (opts && opts.inv) || state.inv;
    if (opts && opts.peril) state.perilContext = { invId: inv.id, cardId: opts.perilCardId || null };
    const flow = {
      invId: inv.id, statKey: statKey, difficulty: Number(difficulty) || 0, rng: rng,
      opts: opts || {}, onDone: onDone,
      base: 0, bonus: Number(opts && opts.bonus) || 0, commitBonus: 0,
      committedEntries: [], token: 'none', mod: 0, token2: null, mod2: 0,
      total: 0, success: false, cancelTokens: 0, tokenWindowDone: false,
      succeedWindowDone: false, failWindowDone: false, step: 'prepare', legacy: !onDone
    };
    const invObj = inv;
    const oneShot = Number(invObj.nextTestBonus) || 0;
    if (oneShot) {
      if (!invObj.nextTestBonusRound || invObj.nextTestBonusRound === state.round) {
        flow.bonus += oneShot;
        log(state, '下一次检定修正：+' + oneShot);
      }
      invObj.nextTestBonus = 0;
      delete invObj.nextTestBonusRound;
    }
    if (invObj.flags && invObj.flags.nextSuccessFail) {
      flow.beginAutoFail = true;
      invObj.flags.nextSuccessFail = false;
      log(state, '现实溶蚀：本次检定自动失败（成功的概念被吞噬）。');
    }
    if ((invObj.flags && invObj.flags.lucky) || state.flags.lucky) {
      flow.bonus += 2;
      if (invObj.flags) invObj.flags.lucky = false;
      state.flags.lucky = false;
      log(state, '侥幸：本次检定 +2');
    }
    state.testFlow = flow;
    return advanceTestFlow(state, flow);
  }

  function test(state, statKey, difficulty, rng, opts) {
    const result = testFlow(state, statKey, difficulty, rng, opts, null);
    return !!result.success;
  }

  function testThen(state, statKey, difficulty, rng, opts, onDone) {
    const result = testFlow(state, statKey, difficulty, rng, opts, onDone);
    if (result && result.paused) return { ok: true, state: state };
    return result;
  }


  function enemyRetaliate(state, inv, e) {
    if (!e || e.health <= 0 || !e.retaliate) return;
    log(state, e.name + ' 反击' + inv.name);
    takeDamage(state, inv, e.damage + enemyLocBonus(state, e, 'enemyDamageBonus'));
    if (state.phase !== 'ended') takeHorror(state, inv, soakHorrorByDiscard(state, inv, e, e.horror + enemyLocBonus(state, e, 'enemyHorrorBonus')));
  }

  function startInvestigation(state, inv) {
    state.phase = 'investigation';
    runHooks('phaseStarted', state, { phase: state.phase });
    inv.actions = actionAllowance(state, inv);
    inv.actionsUsedTurn = 0;
  }

  function endGame(state, result, text) {
    if (state.phase === 'ended' && state.resolution) return;
    const sc = SCENARIOS[state.scenario] || {};
    const priorResolution = state.resolution;
    state.phase = 'ended';
    state.resolution = { result: result, text: text };
    if (priorResolution && priorResolution.key) {
      const prior = (sc.resolutions || {})[priorResolution.key];
      if (prior && prior.flags) {
        state.flags = state.flags || {};
        Object.assign(state.flags, prior.flags);
      }
    }
    let locVictory = 0;
    Object.keys(state.locations || {}).forEach((k) => {
      const l = state.locations[k];
      if (l && l.victory && l.revealed && l.inPlay !== false) locVictory += Number(l.victory) || 0;
    });
    const victory = (Number(state.victoryXp) || 0) + locVictory;
    const bonus = Number(state.xpAwardOverride) || 0;
    if (result === 'win') state.xpAward = (Number(sc.xp) || 0) + victory + bonus;
    else if (result === 'resign') state.xpAward = victory + bonus;
    else state.xpAward = sc.xpOnLose ? victory + bonus : 0;
    const penalty = typeof sc.xpPenaltyFor === 'function'
      ? Math.max(0, Number(sc.xpPenaltyFor(state)) || 0)
      : Math.max(0, Number(sc.xpPenalty) || 0);
    if (penalty) state.xpAward = Math.max(0, state.xpAward - penalty);
    state.xpPenalty = penalty;
    state.victoryPoints = victory;
    log(state, text);
    runScenarioHook(state, 'end', { result: result, text: text });
    runHooks('gameEnded', state, { result: result, text: text });
  }

  function consumeNegatedLoss(state, inv, type) {
    const api = window.ArkhamEngine;
    return !!(api && typeof api.consumeNegate === 'function' && api.consumeNegate(state, inv, type));
  }

  function loseResources(state, inv, amount) {
    const loss = Math.min(Math.max(0, Number(amount) || 0), Math.max(0, Number(inv && inv.resources) || 0));
    if (!loss) return { lost: 0, negated: false };
    if (consumeNegatedLoss(state, inv, 'loseResources')) return { lost: 0, negated: true };
    inv.resources -= loss;
    return { lost: loss, negated: false };
  }

  function applyEncounterOutcome(state, inv, spec) {
    if (!spec) return;
    if (spec.damage) takeDamage(state, inv, Number(spec.damage) || 0);
    if (state.phase === 'ended') return;
    if (spec.horror) takeHorror(state, inv, Number(spec.horror) || 0);
    if (state.phase === 'ended') return;
    if (spec.actions) {
      if (Number(spec.actions) < 0 && consumeNegatedLoss(state, inv, 'loseActions')) {
        inv.actions = Math.max(0, Number(inv.actions) || 0) + 1;
      } else {
        inv.actions = Math.max(0, inv.actions + Number(spec.actions));
      }
    }
    if (spec.clues) gainClues(state, inv, Number(spec.clues), state.locations[inv.location]);
    if (spec.cluesToLocation) {
      const loc = state.locations[inv.location];
      const n = Math.min(Number(inv.clues) || 0, Number(spec.cluesToLocation) || 0);
      if (loc && n > 0) {
        inv.clues -= n;
        loc.clues = (Number(loc.clues) || 0) + n;
        log(state, inv.name + ' 把 ' + n + ' 个线索放回 ' + loc.name);
      }
    }
    if (spec.doom) state.agenda.doom += Number(spec.doom);
    if (spec.log) log(state, spec.log);
  }

  function resolveEncounterSpec(state, card, rng, onlyInv) {
    const spec = card.test;
    const inv = onlyInv || state.inv;
    const stat = typeof spec === 'string' ? 'will' : spec.stat || 'will';
    const difficulty = typeof spec === 'string' ? 3 : (spec.difficulty || 3);
    let paused = false;
    const finish = (success) => {
      if (!success && spec.failPerPoint) {
        const by = (state.lastTest && state.lastTest.by) || 0;
        const scaled = {};
        if (typeof spec.failPerPoint === 'string') {
          scaled[spec.failPerPoint] = by;
        } else {
          Object.keys(spec.failPerPoint).forEach((k) => {
            scaled[k] = (Number(spec.failPerPoint[k]) || 0) * by;
          });
        }
        applyEncounterOutcome(state, inv, scaled);
      } else {
        applyEncounterOutcome(state, inv, success ? spec.success : spec.fail);
      }
      if (paused && state.mythosCtx) {
        state.pendingEncounter = null;
        state.pendingChoice = null;
        state.mythosCtx.index++;
        continueMythos(state, rng);
      }
      return { ok: true, state: state };
    };
    const result = testFlow(state, stat, difficulty, rng, { inv: inv }, finish);
    if (result && result.paused) {
      paused = true;
      return result;
    }
    return result;
  }

  function spawnEncounter(state, card, rng, onlyInv) {
    const inv = onlyInv || state.inv;
    const rollThen = (stat, diff, onFail) => testThen(state, stat, diff, rng, { inv: inv }, (success) => {
      if (!success && onFail) onFail();
      return { ok: true, state: state };
    });
    // 单面地点：遭遇牌库中的地点牌抽出后直接以已揭示面入场，并结算其 Revelation。
    if (card && (card.type === 'location' || card.locationCard)) {
      const loc = state.locations[card.key || card.id || card.cardId];
      if (loc) {
        loc.inPlay = true;
        loc.revealed = true;
        log(state, '遭遇牌翻出地点：' + loc.name + ' 进入游戏并结算显现。');
        const scLoc = SCENARIOS[state.scenario] || {};
        const onReveal = (scLoc._locSpec && scLoc._locSpec[loc.id] && scLoc._locSpec[loc.id].onReveal) || null;
        runScenarioHook(state, 'locationRevealed', { location: loc, inv: inv, card: card });
        runHooks('locationRevealed', state, { location: loc, inv: inv, card: card });
        if (onReveal && typeof window.ArkhamEngine.runOps === 'function') {
          window.ArkhamEngine.runOps(state, inv, onReveal, { location: loc });
        }
      } else {
        log(state, '遭遇牌翻出地点 ' + (card.name || card.key) + '，但剧本没有登记该地点。');
      }
      return card;
    }
    if (card.surgeIfNoClues && (Number(inv.clues) || 0) === 0) {
      log(state, card.name + '：没有线索，获得 surge，再抽 1 张遭遇。');
      drawEncounter(state, rng, inv);
      return;
    }
    if (card.effect && ENCOUNTER_EFFECTS[card.effect]) {
      const prevPeril = state.perilContext;
      if (card.peril) state.perilContext = { invId: inv.id, cardId: card.cardId || card.id || null };
      ENCOUNTER_EFFECTS[card.effect](state, card, rng, inv);
      if (!(state.testFlow && state.testFlow.opts && state.testFlow.opts.peril)) {
        state.perilContext = prevPeril;
      }
      return;
    }
    if (card.test) {
      resolveEncounterSpec(state, card, rng, inv);
      return;
    }
    if (card.doom) {
      state.agenda.doom += Number(card.doom) || 0;
      log(state, card.name + '：在议程上放置 ' + card.doom + ' 个毁灭标记');
      return;
    }
    const enemyKey = card.enemy || card.key;
    if (enemyKey && ENEMIES[enemyKey] && !ENEMIES[enemyKey].boss) {
      const def = ENEMIES[enemyKey] || {};
      let loc = inv.location;
      const spawnAt = card.spawnAt || def.spawnAt;
      if (spawnAt === 'mostCultists') {
        let best = inv.location, bestN = -1;
        Object.keys(state.locations).forEach((id) => {
          if (state.locations[id].inPlay === false) return;
          const n = enemiesAt(state, id).filter((e) => String(e.traits || '').indexOf('教徒') >= 0).length;
          if (n > bestN) { bestN = n; best = id; }
        });
        loc = best;
      } else if (spawnAt === 'mostClues') {
        let best = inv.location, bestN = -1;
        Object.keys(state.locations).forEach((id) => {
          if (state.locations[id].inPlay === false) return;
          const n = Number(state.locations[id].clues) || 0;
          if (n > bestN) { bestN = n; best = id; }
        });
        loc = best;
      } else if (spawnAt === 'nearestClues') {
        const seen = {}; const q = [inv.location]; let pick = null;
        while (q.length && !pick) {
          const id = q.shift(); if (seen[id]) continue; seen[id] = true;
          const l = state.locations[id];
          if (l && l.inPlay !== false && (Number(l.clues) || 0) > 0) { pick = id; break; }
          (l && l.links || []).forEach((x) => { if (!seen[x]) q.push(x); });
        }
        loc = pick || inv.location;
      } else if (spawnAt === 'farthest') {
        const dist = {}; const q = [inv.location]; dist[inv.location] = 0;
        while (q.length) {
          const id = q.shift();
          const l = state.locations[id];
          (l && l.links || []).forEach((x) => {
            if (dist[x] == null && state.locations[x]) { dist[x] = dist[id] + 1; q.push(x); }
          });
        }
        let best = inv.location, bestD = -1;
        Object.keys(state.locations).forEach((id) => {
          if (state.locations[id].inPlay === false) return;
          const d = dist[id] == null ? 0 : dist[id];
          if (d > bestD) { bestD = d; best = id; }
        });
        loc = best;
      } else if (spawnAt) {
        loc = spawnAt === 'here' ? inv.location : spawnAt;
      } else if (def.spawnNearestTrait) {
        loc = nearestLocationWithTrait(state, inv.location, def.spawnNearestTrait) || loc;
      } else if (def.spawnAnyTrait) {
        const pool = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false
          && String(state.locations[id].traits || '').indexOf(def.spawnAnyTrait) >= 0);
        loc = pool[Math.floor((rng || Math.random)() * pool.length)] || loc;
      } else if (card.spawnAnyEmpty || def.spawnAnyEmpty) {
        const empty = Object.keys(state.locations).find((id) => state.locations[id].inPlay !== false
          && enemiesAt(state, id).length === 0
          && !playerList(state).some((p) => !p.defeated && p.location === id));
        if (empty) loc = empty;
      }
      const e = makeEnemy(state, enemyKey, loc);
      log(state, card.name + ' 出现在' + state.locations[loc].name + (loc === inv.location ? '，与' + inv.name + '交战' : ''));
      return;
    }
    if (card.key === 'hands') {
      return rollThen('will', 3, () => takeDamage(state, inv, 1));
    }
    if (card.key === 'fear') {
      return rollThen('will', 4, () => takeHorror(state, inv, 2));
    }
    if (card.key === 'mist') {
      return rollThen('int', 3, () => { inv.actions = Math.max(0, inv.actions - 1); });
    }
    if (card.key === 'ambush') {
      return rollThen('agi', 3, () => takeDamage(state, inv, 1));
    }
    if (card.key === 'whisper') {
      return rollThen('will', 3, () => { takeHorror(state, inv, 1); state.agenda.doom += 1; });
    }
    if (card.key === 'collapse') {
      return rollThen('agi', 4, () => takeDamage(state, inv, 2));
    }
    if (card.key === 'tide') {
      return rollThen('will', 3, () => takeHorror(state, inv, 1));
    }
    if (card.key === 'slip') {
      return rollThen('agi', 3, () => takeDamage(state, inv, 1));
    }
    if (card.key === 'dark') {
      return rollThen('int', 3, () => { inv.actions = Math.max(0, inv.actions - 1); });
    }
    if (card.key === 'chant') {
      return rollThen('will', 4, () => { takeHorror(state, inv, 1); state.agenda.doom += 1; });
    }
    if (card.key === 'ritual' || card.key === 'offering') {
      state.agenda.doom += 1;
      log(state, '仪式推进：议程 +1 doom');
    }
  }

  function encounterReactionCards(state, inv, kind) {
    const out = [];
    livingPlayers(state).forEach((p) => {
      const own = String(p.id) === String(inv.id);
      (p.hand || []).forEach((id, ix) => {
        const def = CARDS[id] || {};
        const script = def.officialScript;
        if (def.type !== 'event' || !script || !script.requires || script.requires.kind !== kind) return;
        if ((Number(p.resources) || 0) < (Number(def.cost) || 0)) return;
        const scope = script.requires.scope;
        if (!own && scope !== 'any' && !(scope === 'anyAtLocation' && String(p.location) === String(inv.location))) return;
        out.push({ id, ix, def, ownerId: p.id, ownerName: p.name, own });
      });
    });
    if (kind === 'encounterReaction' && state.pendingEncounter && state.pendingEncounter.card
      && state.pendingEncounter.card.type === 'treachery' && !state.pendingEncounter.card.weakness) {
      (state.storyAssets || []).forEach((a) => {
        if (!a || a.code !== '71037' || String(a.controller) !== String(inv.id) || (Number(a.truths) || 0) <= 0) return;
        out.push({ asset: true, key: a.key, def: { name: a.name, cost: 0 }, ownerId: inv.id, ownerName: inv.name, own: true });
      });
    }
    return out;
  }

  function openEncounterWindow(state, inv, kind) {
    const list = encounterReactionCards(state, inv, kind);
    const sc = SCENARIOS[state.scenario] || {};
    const extra = typeof sc.encounterReactionOptions === 'function'
      ? (sc.encounterReactionOptions(state, inv, kind) || []) : [];
    if (!list.length && !extra.length) return false;
    const options = list.map((x) => ({
      key: x.asset ? 'enc:guest:' + x.key : (x.own ? 'enc:play:' + x.ix : 'enc:play:' + x.ownerId + ':' + x.ix),
      label: (x.asset ? '使用 ' : '打出 ') + (x.def.name || x.id) + (x.own ? '' : '（' + x.ownerName + '）') + (Number(x.def.cost) ? '（' + Number(x.def.cost) + ' 资源）' : '')
    })).concat(extra.map((x) => ({ key: x.key, label: x.label })));
    options.push({ key: 'enc:skip', label: '不打出，继续' });
    state.pendingChoice = {
      id: 'encounter-' + kind,
      inv: null,
      invName: '遭遇反应',
      title: '遭遇反应',
      text: kind === 'encounterPreDraw' ? '将要抽取遭遇牌，是否先打出反应？' : '已抽取 ' + ((state.encounterCurrent && state.encounterCurrent.name) || '遭遇牌') + '，是否打出反应？',
      options,
      data: { cardId: 'encounterWindow', kind },
      kind: 'encounterWindow'
    };
    return true;
  }

  function drawEncounter(state, rng, inv, opts) {
    opts = opts || {};
    if (state.nextEncounterSearch && String(state.nextEncounterSearch.invId) === String(inv.id)) {
      const spec = state.nextEncounterSearch;
      state.nextEncounterSearch = null;
      return searchEncounterEnemy(state, inv, spec.count || 9, rng, spec.opts || {});
    }
    const sc = SCENARIOS[state.scenario] || {};
    const spectral = !!sc.useSpectralEncounter && state.spectralEncounter
      && state.locations[inv.location] && state.locations[inv.location].spectral;
    const pool = spectral ? state.spectralEncounter : state.encounter;
    let card = null;
    for (let surge = 0; surge < 4; surge++) {
      if (!pool.deck.length) {
        pool.deck = shuffle(pool.discard.splice(0), rng);
      }
      card = pool.deck.pop();
      pool.discard.push(card);
      state.encounterCurrent = card;
      state.encounterCurrentFrom = spectral ? 'spectral' : 'standard';
      log(state, inv.name + ' 遭遇：' + card.name);
      runScenarioHook(state, 'encounterDrawn', { card: card, inv: inv });
      if (!cancelAllowed(state, inv, card)) log(state, card.name + ' 获得险境（不能取消或忽略）');
      if (opts.reaction && cancelAllowed(state, inv, card)) {
        state.pendingEncounter = { stage: 'post', invId: inv.id, card, pool };
        if (openEncounterWindow(state, inv, 'encounterReaction')) return card;
        state.pendingEncounter = null;
      }
      if (typeof sc.encounterSpawnGuard === 'function' && sc.encounterSpawnGuard(state, card, inv, rng)) {
        return card;
      }
      spawnEncounter(state, card, rng, inv);
      if (state.testFlow) return card;
      if (card.surge !== true && (typeof sc.encounterSurge !== 'function' || !sc.encounterSurge(state, inv, card))) break;
      log(state, card.name + '：涌动，再抽 1 张遭遇牌。');
    }
    return card;
  }

  function finishEncounterWindow(state) {
    state.pendingEncounter = null;
    state.pendingChoice = null;
    const ctx = state.mythosCtx;
    if (!ctx) return;
    ctx.index++;
    continueMythos(state, Math.random);
  }

  function resolveEncounterWindow(state, choice, actorId) {
    const pend = state.pendingEncounter;
    if (!pend) return;
    const drawer = playerById(state, pend.invId);
    if (!drawer) { finishEncounterWindow(state); return; }
    const guestCancel = /^enc:guest:(.+)$/.exec(String(choice));
    if (guestCancel && pend.stage !== 'pre' && pend.card) {
      const guest = (state.storyAssets || []).find((a) => String(a.key) === String(guestCancel[1]));
      if (guest && guest.code === '71037' && Number(guest.truths) > 0) {
        guest.truths -= 1;
        takeHorror(state, drawer, 1);
        state.encounter.discard.push(pend.card);
        log(state, guest.name + ' 消耗1真相，取消 ' + (pend.card.name || '遭遇牌') + ' 的启示；' + drawer.name + ' 受1恐惧。');
        runScenarioHook(state, 'encounterCanceled', { card: pend.card, inv: drawer });
        state.pendingEncounter = null;
        finishEncounterWindow(state);
        return;
      }
    }
    if (choice === 'enc:skip') {
      if (pend.stage === 'pre') {
        state.pendingEncounter = null;
        drawEncounter(state, Math.random, drawer, { reaction: true });
        if (state.pendingEncounter || state.pendingChoice) return;
      } else if (pend.card) {
        spawnEncounter(state, pend.card, Math.random, drawer);
        if (state.pendingChoice) return;
      }
      finishEncounterWindow(state);
      return;
    }
    if (/^enc:scenario:/.test(String(choice))) {
      const sc = SCENARIOS[state.scenario] || {};
      const handled = typeof sc.resolveEncounterReaction === 'function'
        ? sc.resolveEncounterReaction(state, drawer, String(choice), pend) : false;
      if (handled) {
        state.pendingEncounter = null;
        finishEncounterWindow(state);
      }
      return;
    }
    const m = /^enc:play:(?:(.+):)?(\d+)$/.exec(String(choice));
    if (!m) { finishEncounterWindow(state); return; }
    const owner = playerById(state, m[1] || pend.invId);
    const ix = Number(m[2]);
    if (!owner) { finishEncounterWindow(state); return; }
    if (actorId && String(actorId) !== String(owner.id)) {
      log(state, '这个反应必须由卡牌控制者 ' + owner.name + ' 打出');
      return;
    }
    const id = (owner.hand || [])[ix];
    const def = CARDS[id];
    if (!id || !def || !def.officialScript) { finishEncounterWindow(state); return; }
    const cost = Number(def.cost) || 0;
    if ((Number(owner.resources) || 0) < cost) { log(state, '资源不足，无法打出 ' + def.name); return; }
    owner.resources -= cost;
    owner.hand.splice(ix, 1);
    owner.discard.push(id);
    log(state, owner.name + ' 打出反应：' + def.name);
    state.flags = state.flags || {};
    state.flags.cancelLastEncounter = false;
    window.ArkhamEngine.runOps(state, owner, def.officialScript.ops || [], { id: def.id, name: def.name, reaction: true });
    if (pend.stage === 'pre') {
      state.pendingEncounter = null;
    } else {
      const cancelled = cancelAllowed(state, owner, pend.card) && !!state.flags.cancelLastEncounter;
      const returnCard = !!state.flags.returnLastEncounter;
      state.flags.cancelLastEncounter = false;
      state.flags.returnLastEncounter = false;
      if (cancelled) {
        log(state, def.name + '：取消 ' + ((pend.card && pend.card.name) || '遭遇牌') + ' 的显现');
        if (returnCard && pend.card) {
          const pool = pend.pool || state.encounter;
          const di = pool.discard.indexOf(pend.card);
          if (di >= 0) pool.discard.splice(di, 1);
          pool.deck.push(pend.card);
          pool.deck = shuffle(pool.deck, Math.random);
          log(state, pend.card.name + ' 洗回遭遇牌库');
        }
      } else if (pend.card) spawnEncounter(state, pend.card, Math.random, drawer);
      state.pendingEncounter = null;
    }
    if (state.pendingChoice) return;
    finishEncounterWindow(state);
  }


  function searchEncounterEnemy(state, inv, count, rng, opts) {
    const pool = state.encounter;
    if (!pool) return false;
    if (!pool.deck.length && pool.discard.length) pool.deck = shuffle(pool.discard.splice(0), rng);
    const top = pool.deck.slice(-count);
    let picked = -1;
    for (let i = top.length - 1; i >= 0; i--) {
      if (top[i] && top[i].type === 'enemy') { picked = i; break; }
    }
    if (picked < 0) {
      log(state, '遭遇牌库顶部 ' + count + ' 张内没有敌人');
      if (!opts || opts.fallbackDraw !== false) return drawEncounter(state, rng, inv);
      return false;
    }
    const card = top[picked];
    const rest = top.filter((x, i) => i !== picked);
    pool.deck.splice(-top.length, top.length);
    pool.deck = shuffle(pool.deck.concat(rest), rng);
    const before = (state.enemies || []).length;
    spawnEncounter(state, card, rng, inv);
    const spawned = (state.enemies || [])[before] || null;
    if (spawned) {
      state.flags = state.flags || {};
      state.flags.lastSearchEnemyId = spawned.id;
      state.flags.lastSearchEnemy = spawned;
      if (opts && opts.engage) {
        spawned.location = inv.location;
        spawned.engaged = true;
        spawned.engagedWith = [inv.id];
      }
      if (opts && opts.attachCardId) {
        state.attachments = state.attachments || [];
        state.attachments.push({ cardId: opts.attachCardId, name: opts.attachName || opts.attachCardId, targetType: 'enemy', targetId: spawned.id, ownerId: inv.id });
      }
      runHooks('encounterEnemySearched', state, { inv: inv, enemy: spawned, card: card, opts: opts });
    }
    return card;
  }

  /* 在敌人身上放置毁灭：统一入口，触发剧本 enemyDoomPlaced（如 04329 不可见之城的“再放 1 个”）。 */
  function placeEnemyDoom(state, enemy, n) {
    if (!enemy) return 0;
    const amount = Math.max(0, Number(n) || 0);
    if (!amount) return 0;
    enemy.doom = (Number(enemy.doom) || 0) + amount;
    runScenarioHook(state, 'enemyDoomPlaced', { enemy: enemy, amount: amount });
    return amount;
  }

  /* 复仇点动态关键词：04084 约斯的巨蛇按胜利区复仇点获得反击/猎手/减伤。 */
  function applyVengeanceScaling(state, e) {
    if (!e || !e.vengeanceScaling) return;
    const v = Number(state.vengeance) || 0;
    const s = e.vengeanceScaling || {};
    if (s.retaliateAt) e.retaliate = !!(e.baseRetaliate || v >= Number(s.retaliateAt));
    if (s.hunterAt) e.hunter = !!(e.baseHunter || v >= Number(s.hunterAt));
    if (s.armorAt) {
      const on = v >= Number(s.armorAt);
      e.damageReduction = on ? Math.max(Number(e.damageReduction) || 0, Number(s.armorAmount) || 1) : 0;
      e.vengeanceArmored = on;
    }
    if (s.fightPer) {
      const base = Number(e.baseFight != null ? e.baseFight : e.fight) || 0;
      e.baseFight = base;
      e.fight = base + v * Number(s.fightPer);
    }
  }

  function refreshVengeanceEnemies(state) {
    (state.enemies || []).forEach((e) => { if (e && e.vengeanceScaling) applyVengeanceScaling(state, e); });
  }

  function addDoom(state, n) {
    if (!state.agenda || state.agenda.none) {
      runScenarioHook(state, 'doomPlaced', { amount: Number(n) || 0, doom: 0, noAgenda: true });
      log(state, '本场景没有议程，毁灭标记不进入议程轨道。');
      return;
    }
    const doomCtx = { amount: Number(n) || 0, agenda: state.agenda, doom: state.agenda.doom };
    resolveReplacement(state, 'doom', doomCtx);
    const amount = Math.max(0, Number(doomCtx.amount) || 0);
    state.agenda.doom += amount;
    runScenarioHook(state, 'doomPlaced', { amount: amount, doom: state.agenda.doom });
    if (state.agenda.doom >= state.agenda.max) {
      const sc = SCENARIOS[state.scenario] || {};
      if (typeof sc.agendaDoomGuard === 'function') sc.agendaDoomGuard(state);
      else advanceAgenda(state);
    }
  }

  function mythosPhase(state, rng) {
    state.phase = 'mythos';
    runHooks('phaseStarted', state, { phase: state.phase });
    runScenarioHook(state, 'mythosStart', {});
    if (state.phase === 'ended') return;
    const scMythos = SCENARIOS[state.scenario] || {};
    state.mythosCtx = { living: livingPlayers(state), index: 0, skip: typeof scMythos.skipMythosEncounter === 'function' ? !!scMythos.skipMythosEncounter(state) : !!scMythos.skipMythosEncounter };
    continueMythos(state, rng);
  }

  function continueMythos(state, rng) {
    const ctx = state.mythosCtx;
    if (!ctx) return;
    for (; ctx.index < ctx.living.length; ctx.index++) {
      if (state.phase === 'ended') { state.mythosCtx = null; return; }
      if (state.pendingEncounter) return;
      if (ctx.skip) continue;
      const inv = ctx.living[ctx.index];
      if (!inv || inv.defeated || inv.resigned) continue;
      state.pendingEncounter = { stage: 'pre', invId: inv.id };
      if (openEncounterWindow(state, inv, 'encounterPreDraw')) return;
      state.pendingEncounter = null;
      drawEncounter(state, rng, inv, { reaction: true });
      if (state.pendingEncounter) return;
      if (state.pendingChoice) return;
    }
    state.mythosCtx = null;
    if (state.phase === 'ended') return;
    state.enemies.filter((e) => e.doomOnSelfAtMythosEnd && e.health > 0).forEach((e) => {
      e.doom = (Number(e.doom) || 0) + 1;
      log(state, e.name + '：神话阶段结束时获得 1 个毁灭标记');
    });
    const scNow = SCENARIOS[state.scenario] || {};
    if (scNow.skipMythosDoom) log(state, '本章议程跳过神话阶段的毁灭标记。');
    else addDoom(state, 1);
    if (state.phase !== 'ended') runScenarioHook(state, 'mythosPhaseEnd', {});
    if (state.roundResume) {
      state.roundResume = false;
      beginInvestigation(state);
    }
  }

  function advanceAgenda(state) {
    if (!state.agenda || state.agenda.none) {
      log(state, '本场景没有议程，无法推进议程。');
      return;
    }
    if (state.flags && state.flags.blockAgendaAdvance) {
      log(state, '迷魂之歌：本阶段密谋不能推进');
      return;
    }
    const stages = state.agenda.stages || [{ doom: 4 }, { doom: 9, lose: true }];
    state.flags = state.flags || {};
    state.flags.lastAdvance = { kind: 'agenda', stage: state.agenda.stage, round: Number(state.round) || 1 };
    if (state.agenda.stage < stages.length) {
      state.agenda.stage += 1;
      state.agenda.doom = 0;
      state.agenda.max = stages[state.agenda.stage - 1].doom;
      state.agenda.label = stages[state.agenda.stage - 1].label || state.agenda.label;
      state.agenda.cardId = stages[state.agenda.stage - 1].cardId || null;
      log(state, '议程推进：' + (stages[state.agenda.stage - 1].label || '黑暗更浓了'));
      const sc = SCENARIOS[state.scenario] || {};
      runScenarioHook(state, 'agendaAdvanced', { stage: state.agenda.stage, from: state.agenda.stage - 1 });
      runHooks('agendaAdvanced', state, { stage: state.agenda.stage, from: state.agenda.stage - 1 });
    } else {
      const last = stages[stages.length - 1] || {};
      if (last.loop) {
        state.agenda.doom = Number(last.loopDoom == null ? 2 : last.loopDoom) || 0;
        log(state, '议程循环：' + (last.label || '黑暗更浓了') + '，重新放置 ' + state.agenda.doom + ' 个毁灭标记。');
        runScenarioHook(state, 'agendaAdvanced', { stage: state.agenda.stage, terminal: true, loop: true });
        runHooks('agendaAdvanced', state, { stage: state.agenda.stage, terminal: true, loop: true });
        return;
      }
      if (last.resolution) {
        const sc = SCENARIOS[state.scenario] || {};
        state.pendingResolution = {
          id: state.scenario + '-agenda-resolution',
          title: last.resolutionTitle || '时间到了',
          text: last.resolutionText || (sc.resolutions && sc.resolutions[last.resolution] && sc.resolutions[last.resolution].text) || '议程走完了。',
          choices: [last.resolution]
        };
        log(state, '议程抵达终点：进入结局选择。');
        return;
      }
      if (last.terminal) {
        state.agenda.doom = 0;
        log(state, '议程抵达终点：' + (last.label || '最终仪式'));
        const sc = SCENARIOS[state.scenario] || {};
        runScenarioHook(state, 'agendaAdvanced', { stage: state.agenda.stage, terminal: true });
        runHooks('agendaAdvanced', state, { stage: state.agenda.stage, terminal: true });
        return;
      }
      endGame(state, 'lose', state.loseText || '你没能撑到天亮。');
    }
  }

  function applyEngagementTriggers(state, enemy, beforeIds) {
    const before = new Set((beforeIds || []).map((id) => String(id)));
    (enemy.engagedWith || []).forEach((id) => {
      if (before.has(String(id))) return;
      const p = playerList(state).find((x) => x.id === id);
      if (!p || p.defeated) return;
      if (enemy.engageResourceLossPer > 0) {
        const loss = Math.floor((Number(p.resources) || 0) / enemy.engageResourceLossPer);
        if (loss > 0) {
          p.resources -= loss;
          log(state, p.name + ' 被 ' + enemy.name + ' 交战时失去 ' + loss + ' 资源');
        }
      }
      if (enemy.engageHorror > 0) {
        takeHorror(state, p, enemy.engageHorror);
        log(state, p.name + ' 被 ' + enemy.name + ' 交战时承受 ' + enemy.engageHorror + ' 点恐惧');
      }
      runScenarioHook(state, 'enemyEngaged', { enemy: enemy, inv: p });
    });
  }

  function refreshEngagement(state, enemy) {
    const beforeIds = (enemy.engagedWith || []).slice();
    if (enemy.massive || enemy.aloof) {
      enemy.engagedWith = [];
      enemy.engaged = false;
      return;
    }
    enemy.engagedWith = livingPlayers(state)
      .filter((p) => p.location === enemy.location)
      .filter((p) => !enemy.ignoreAlarmBelow || (Number(p.alarmLevel) || 0) > enemy.ignoreAlarmBelow)
      .filter((p) => {
        const req = { inv: p, enemy: enemy, blocked: false };
        runHooks('investigatorWouldEngage', state, req);
        runScenarioHook(state, 'investigatorWouldEngage', req);
        if (req.blocked) log(state, enemy.name + ' 与' + p.name + '的交战被阻止');
        return !req.blocked;
      })
      .map((p) => p.id);
    enemy.engaged = enemy.engagedWith.length > 0;
    applyEngagementTriggers(state, enemy, beforeIds);
  }

  function nextStepToward(state, from, to) {
    if (!from || !to || from === to) return null;
    const queue = [{ path: [from], dist: 0 }];
    const seen = new Set([from]);
    while (queue.length) {
      const cur = queue.shift();
      const here = cur.path[cur.path.length - 1];
      const links = (state.locations[here] && state.locations[here].links) || [];
      for (const nxt of links) {
        if (seen.has(nxt)) continue;
        if (nxt === to) return { step: cur.path.length > 1 ? cur.path[1] : nxt, dist: cur.dist + 1 };
        seen.add(nxt);
        queue.push({ path: cur.path.concat(nxt), dist: cur.dist + 1 });
      }
    }
    return null;
  }

  function attackReactionCards(state, target, kind, enemy) {
    const out = [];
    livingPlayers(state).forEach((p) => {
      (p.hand || []).forEach((id, ix) => {
        const def = CARDS[id] || {};
        const req = def.officialScript && def.officialScript.requires;
        if (def.type !== 'event' || !req || req.kind !== kind) return;
        if ((Number(p.resources) || 0) < (Number(def.cost) || 0)) return;
        if (req.nonElite && enemy && enemy.elite) return;
        if (req.otherTarget && String(p.id) === String(target.id)) return;
        if (req.scope === 'you' && String(p.id) !== String(target.id)) return;
        if (req.scope === 'location' && String(p.location) !== String(target.location)) return;
        if (req.scope === 'locationOrConnected' && String(p.location) !== String(target.location)) {
          const here = state.locations[p.location] || {};
          if (!(here.links || []).some((id) => String(id) === String(target.location))) return;
        }
        out.push({ id, ix, def, ownerId: p.id, ownerName: p.name, own: String(p.id) === String(target.id) });
      });
    });
    return out;
  }

  function supportAssignmentOptions(state, enemy, target) {
    const sc = SCENARIOS[state.scenario] || {};
    if (typeof sc.supportAssignmentOptions !== 'function') return [];
    const list = sc.supportAssignmentOptions(state, enemy, target);
    return Array.isArray(list) ? list : [];
  }
  function scenarioAttackAssignmentOptions(state, enemy, target) {
    const sc = SCENARIOS[state.scenario] || {};
    if (typeof sc.attackAssignmentOptions !== 'function') return [];
    const list = sc.attackAssignmentOptions(state, enemy, target);
    return Array.isArray(list) ? list : [];
  }

  function openAttackWindow(state, kind) {
    const pend = state.pendingAttack;
    if (!pend) return false;
    const enemy = (state.enemies || []).find((e) => String(e.id) === String(pend.enemyId));
    const target = playerById(state, pend.targetId);
    if (!enemy || !target) return false;
    const list = attackReactionCards(state, target, kind, enemy);
    const support = kind === 'enemyAttackBefore' ? supportAssignmentOptions(state, enemy, target) : [];
    const scenarioAssign = kind === 'enemyAttackBefore' ? scenarioAttackAssignmentOptions(state, enemy, target) : [];
    const scNow = SCENARIOS[state.scenario] || {};
    const scenarioModes = kind === 'enemyAttackBefore' && typeof scNow.attackModeOptions === 'function'
      ? (scNow.attackModeOptions(state, enemy, target) || []) : [];
    if (!list.length && !support.length && !scenarioAssign.length && !scenarioModes.length) return false;
    const options = list.map((x) => ({
      key: 'atk:play:' + x.ownerId + ':' + x.ix,
      label: '打出 ' + (x.def.name || x.id) + (x.own ? '' : '（' + x.ownerName + '）') + (Number(x.def.cost) ? '（' + x.def.cost + ' 资源）' : '')
    }));
    scenarioModes.forEach((x) => {
      options.push({ key: 'atk:mode:' + x.key, label: x.label || '选择攻击方式' });
    });
    scenarioAssign.forEach((x, ix) => {
      options.push({ key: 'atk:scassign:' + ix, label: x.label || '分配本次攻击' });
    });
    if (support.length) {
      options.push({ key: 'atk:allocate', label: '分配伤害/恐惧到支援（逐个选择）' });
    }
    options.push({ key: 'atk:skip', label: (support.length || scenarioAssign.length) ? '不分配，自己承受伤害/恐惧' : '不打出，继续' });
    state.pendingChoice = {
      id: 'attack-' + kind,
      inv: null,
      invName: '攻击反应',
      title: support.length ? '敌人攻击：伤害/恐惧分配' : '敌人攻击反应',
      text: (kind === 'enemyAttackBefore' ? '在 ' : '在 ') + enemy.name + ' 攻击 ' + target.name + ' 的'
        + (kind === 'enemyAttackBefore' ? '结算前' : '结算后')
        + (support.length ? '，可以逐点把伤害/恐惧分配给支援；被分配的支援会被击败。' : '，是否打出反应？'),
      options,
      data: { cardId: 'attackWindow', kind },
      kind: 'attackWindow'
    };
    return true;
  }

  function openSupportAllocation(state, enemy, target) {
    const support = supportAssignmentOptions(state, enemy, target);
    if (!support.length) return false;
    const pend = state.pendingAttack || {};
    state.supportAllocation = {
      enemyId: enemy.id, targetId: target.id,
      dmg: Number(pend.dmg) || 0, hor: Number(pend.hor) || 0,
      remainingDmg: Number(pend.dmg) || 0, remainingHor: Number(pend.hor) || 0,
      selfDamage: 0, selfHorror: 0, usedAssets: []
    };
    return showSupportAllocation(state);
  }

  function showSupportAllocation(state) {
    const a = state.supportAllocation;
    const target = playerById(state, a && a.targetId);
    if (!a || !target) { state.pendingChoice = null; return false; }
    const stage = a.remainingDmg > 0 ? 'damage' : (a.remainingHor > 0 ? 'horror' : '');
    if (!stage) {
      state.supportAllocation = null;
      state.pendingChoice = null;
      const enemy = (state.enemies || []).find((e) => String(e.id) === String(a.enemyId));
      if (!enemy) { closeAttackWindow(state); return true; }
      applyEnemyAttack(state, enemy, target, a.dmg, a.hor, { allocatedSupport: a });
      if (state.phase === 'ended') { state.enemyCtx = null; state.pendingAttack = null; state.pendingChoice = null; return true; }
      if (state.pendingChoice && state.pendingChoice.kind === 'damageWindow') return true;
      const appliedAttack = state.pendingAttack || {};
      state.pendingAttack = { stage: 'after', enemyId: enemy.id, targetId: target.id, dmg: a.dmg, hor: a.hor, attacked: true,
        actualDamage: appliedAttack.actualDamage, actualHorror: appliedAttack.actualHorror };
      if (openAttackWindow(state, 'enemyAttackAfter')) return true;
      closeAttackWindow(state);
      return true;
    }
    const field = stage === 'damage' ? 'health' : 'sanity';
    const remaining = stage === 'damage' ? a.remainingDmg : a.remainingHor;
    const enemyNow = (state.enemies || []).find((e) => String(e.id) === String(a.enemyId));
    const maxOnly = !!(enemyNow && enemyNow.assignMax);
    const supports = (target.soakAssets || []).filter((sa) => a.usedAssets.indexOf(sa) < 0 && (Number(sa[field]) || 0) > 0);
    if (!supports.length) {
      if (stage === 'damage') { a.selfDamage += remaining; a.remainingDmg = 0; }
      else { a.selfHorror += remaining; a.remainingHor = 0; }
      return showSupportAllocation(state);
    }
    const options = [];
    supports.forEach((sa) => {
      const index = target.soakAssets.indexOf(sa);
      const cap = Math.min(remaining, Number(sa[field]) || 0);
      /* 毕宿五的野兽：分配伤害/恐惧时，必须先尽量填满一张卡，再分配给下一张。 */
      const amounts = maxOnly ? [cap] : Array.from({ length: cap }, (_, i) => i + 1);
      amounts.forEach((amount) => {
        options.push({
          key: 'sup:' + stage + ':' + index + ':' + amount,
          label: '把 ' + amount + ' 点' + (stage === 'damage' ? '伤害' : '恐惧') + '分配给 ' + (sa.name || sa.id) + '（击败该支援）'
        });
      });
    });
    options.push({
      key: 'sup:' + stage + ':self',
      label: '不再分配，剩余 ' + remaining + ' 点' + (stage === 'damage' ? '伤害' : '恐惧') + '由自己承受'
    });
    state.pendingChoice = {
      id: 'support-allocation-' + stage,
      inv: target.id,
      invName: target.name,
      title: '苋的攻击：分配' + (stage === 'damage' ? '伤害' : '恐惧'),
      text: '按顺序分配本次攻击的' + (stage === 'damage' ? '伤害' : '恐惧') + '；分配给支援会击败该支援。',
      options,
      data: { cardId: 'supportAllocation', stage: stage },
      kind: 'supportAllocation'
    };
    return true;
  }

  function resolveSupportAllocation(state, choice) {
    const a = state.supportAllocation;
    const target = playerById(state, a && a.targetId);
    if (!a || !target) { state.pendingChoice = null; return; }
    const m = /^sup:(damage|horror):(self|\d+)(?::(\d+))?$/.exec(String(choice));
    if (!m) { showSupportAllocation(state); return; }
    const stage = m[1];
    if (m[2] === 'self') {
      if (stage === 'damage') { a.selfDamage += a.remainingDmg; a.remainingDmg = 0; }
      else { a.selfHorror += a.remainingHor; a.remainingHor = 0; }
      showSupportAllocation(state);
      return;
    }
    const asset = (target.soakAssets || [])[Number(m[2])];
    if (!asset) { showSupportAllocation(state); return; }
    const field = stage === 'damage' ? 'health' : 'sanity';
    const remaining = stage === 'damage' ? a.remainingDmg : a.remainingHor;
    const requested = m[3] ? Number(m[3]) : remaining;
    const use = Math.max(0, Math.min(requested, remaining, Number(asset[field]) || 0));
    if (use <= 0) { showSupportAllocation(state); return; }
    if (stage === 'damage') a.remainingDmg -= use;
    else a.remainingHor -= use;
    if (a.usedAssets.indexOf(asset) < 0) a.usedAssets.push(asset);
    log(state, target.name + ' 把 ' + use + ' 点' + (stage === 'damage' ? '伤害' : '恐惧') + '分配给 ' + (asset.name || asset.id));
    showSupportAllocation(state);
  }

  function applyEnemyAttack(state, e, target, dmg, hor, opts) {
    if (state.phase === 'ended') return;
    const assignDamageAsset = opts && opts.assignDamageAsset;
    const assignHorrorAsset = opts && opts.assignHorrorAsset;
    const allocatedSupport = opts && opts.allocatedSupport;
    const assignedSoakAssets = allocatedSupport && Array.isArray(allocatedSupport.usedAssets)
      ? allocatedSupport.usedAssets.slice() : [];
    log(state, e.name + ' 攻击' + target.name);
    if (e.noDualAttack && Number(dmg) > 0 && Number(hor) > 0) {
      /* 畸形骸骨：只结算伤害或恐惧之一；默认由攻击者结算伤害，避免两者同时命中。 */
      hor = 0;
      log(state, e.name + '：本次攻击只造成伤害，不造成恐惧');
    }
    if (e.onAttackDiscard10 && (target.discard || []).length > 10) {
      e.doom = (Number(e.doom) || 0) + 1;
      log(state, e.name + '：目标弃牌堆超过 10 张，放置 1 个毁灭标记');
    }
    if (!assignDamageAsset && !assignHorrorAsset && !allocatedSupport && e.attackLethal
      && ((Number(target.damage) || 0) + dmg >= target.maxHealth
      || (Number(target.horror) || 0) + hor >= target.maxSanity)) {
      target.defeated = true;
      target.defeatReason = '阵亡';
      log(state, e.name + ' 的这次攻击将' + target.name + '直接杀死（阵亡）');
      if (!livingPlayers(state).length) endGame(state, 'lose', '你阵亡了。' + (state.loseText || ''));
      else autoAdvanceIfDown(state, target, null);
      return;
    }
    if (e.attackDiscard > 0) {
      if (target.hand && target.hand.length) {
        const idx = Math.floor((state.rng || Math.random)() * target.hand.length);
        const card = target.hand.splice(idx, 1)[0];
        target.discard.push(card);
        log(state, e.name + '：' + target.name + ' 随机弃掉 1 张手牌');
      } else {
        dmg += 1;
        hor += 1;
        log(state, e.name + '：' + target.name + ' 无手牌可弃，攻击 +1 伤害 +1 恐惧');
      }
    }
    const attackEvent = {};
    attackEvent.attack = true;
    attackEvent.enemyId = e.id;
    const beforeDmg = Number(target.damage) || 0;
    const beforeHor = Number(target.horror) || 0;
    let damageLeft = allocatedSupport ? (Number(allocatedSupport.selfDamage) || 0) : dmg;
    let horrorLeft = allocatedSupport ? (Number(allocatedSupport.selfHorror) || 0) : hor;
    if (assignDamageAsset) {
      const pool = Math.max(0, Number(assignDamageAsset.health) || 0);
      const use = Math.min(damageLeft, pool);
      damageLeft -= use;
      assignedSoakAssets.push(assignDamageAsset);
      log(state, e.name + ' 的 ' + use + ' 点伤害分配给支援：' + (assignDamageAsset.name || assignDamageAsset.id));
    }
    if (assignHorrorAsset) {
      const pool = Math.max(0, Number(assignHorrorAsset.sanity) || 0);
      const use = Math.min(horrorLeft, pool);
      horrorLeft -= use;
      if (assignedSoakAssets.indexOf(assignHorrorAsset) < 0) assignedSoakAssets.push(assignHorrorAsset);
      log(state, e.name + ' 的 ' + use + ' 点恐惧分配给支援：' + (assignHorrorAsset.name || assignHorrorAsset.id));
    }
    attackEvent.assignSoakAssets = assignedSoakAssets;
    if (damageLeft > 0) {
      takeDamage(state, target, damageLeft, { event: attackEvent });
      if (state.phase === 'ended') return;
    }
    if (horrorLeft > 0) takeHorror(state, target, horrorLeft, { event: attackEvent });
    if (state.pendingAttack) {
      state.pendingAttack.actualDamage = Math.max(0, (Number(target.damage) || 0) - beforeDmg);
      state.pendingAttack.actualHorror = Math.max(0, (Number(target.horror) || 0) - beforeHor);
    }
    if (state.phase !== 'ended') {
      runScenarioHook(state, 'enemyAttacked', {
        enemy: e, target: target, damage: dmg, horror: hor, assignSoakAssets: assignedSoakAssets
      });
    }
    if (e.horrorOverflowDamage && state.phase !== 'ended'
      && (Number(target.horror) || 0) > (Number(target.maxSanity) || 0) - (Number(target.sanityPenalty) || 0)) {
      takeDamage(state, target, 1);
      log(state, e.name + '：恐惧超出' + target.name + '的神智值，额外造成 1 点伤害');
    }
    if (e.onAttackHeal > 0) e.health = Math.min(e.maxHealth, e.health + e.onAttackHeal);
  }

  function damageReactionCards(state, target) {
    const out = [];
    const links = ((state.locations[target.location] || {}).links) || [];
    livingPlayers(state).forEach((p) => {
      (p.hand || []).forEach((id, ix) => {
        const def = CARDS[id] || {};
        const req = def.officialScript && def.officialScript.requires;
        if (def.type !== 'event' || !req || req.kind !== 'damageReaction') return;
        if ((Number(p.resources) || 0) < (Number(def.cost) || 0)) return;
        if (req.scope === 'you' && String(p.id) !== String(target.id)) return;
        if (req.scope === 'nearby' && String(p.location) !== String(target.location) && links.indexOf(p.location) < 0) return;
        out.push({ id, ix, def, ownerId: p.id, ownerName: p.name, own: String(p.id) === String(target.id) });
      });
    });
    return out;
  }

  function openDamageWindow(state, target, amount, opts) {
    if (state.phase === 'ended' || state.reactionDepth) return false;
    if (state.pendingChoice) {
      return state.pendingChoice.kind === 'damageWindow'
        && String((state.pendingDamage || {}).targetId) === String(target.id);
    }
    const list = damageReactionCards(state, target);
    const sc = SCENARIOS[state.scenario] || {};
    const n = Math.max(0, Number(amount) || 0);
    const isAttack = !!(opts && opts.event && opts.event.attack);
    const scList = (!isAttack && n > 0 && typeof sc.damageReactionOptions === 'function')
      ? (sc.damageReactionOptions(state, target, n) || [])
      : [];
    if (!list.length && !scList.length) return false;
    const options = list.map((x) => ({
      key: 'dmg:play:' + x.ownerId + ':' + x.ix,
      label: '打出 ' + (x.def.name || x.id) + (x.own ? '' : '（' + x.ownerName + '）') + (Number(x.def.cost) ? '（' + x.def.cost + ' 资源）' : '')
    }));
    scList.forEach((x, ix) => {
      options.push({ key: 'dmg:sc:' + ix, label: x.label || '分配本次伤害' });
    });
    options.push({ key: 'dmg:skip', label: '不打出，承受伤害/恐惧' });
    state.pendingDamage = {
      targetId: target.id, targetName: target.name,
      amount: n,
      resumeAttack: state.pendingAttack ? {
        enemyId: state.pendingAttack.enemyId, targetId: state.pendingAttack.targetId,
        dmg: state.pendingAttack.dmg, hor: state.pendingAttack.hor
      } : null
    };
    state.pendingChoice = {
      id: 'damage-' + target.id,
      inv: null,
      invName: '伤害反应',
      title: '受到伤害/恐惧后的反应',
      text: target.name + ' 刚受到伤害/恐惧，是否打出取消反应？',
      options,
      data: { cardId: 'damageWindow', targetId: target.id },
      kind: 'damageWindow'
    };
    return true;
  }

  function applyInvestigatorDefeat(state, inv, kind) {
    if (inv.defeated) return;
    inv.defeated = true;
    if (kind === 'horror') {
      log(state, inv.name + ' 的精神崩溃了');
      if (!livingPlayers(state).length) {
        const sc = SCENARIOS[state.scenario] || {};
        if (typeof sc.onAllDefeated === 'function') sc.onAllDefeated(state);
        else endGame(state, 'lose', '你的精神崩溃了。' + (state.loseText || ''));
      }
    } else {
      log(state, inv.name + ' 倒下了');
      if (!livingPlayers(state).length) {
        const sc = SCENARIOS[state.scenario] || {};
        if (typeof sc.onAllDefeated === 'function') sc.onAllDefeated(state);
        else endGame(state, 'lose', '你倒下了。' + (state.loseText || ''));
      }
    }
    if (state.phase !== 'ended') autoAdvanceIfDown(state, inv, null);
    runScenarioHook(state, 'investigatorDefeated', { inv: inv });
  }

  function resolveDeferredDefeat(state, inv) {
    if (!inv || inv.defeated) return;
    const sc = SCENARIOS[state.scenario] || {};
    if ((Number(inv.damage) || 0) >= (Number(inv.maxHealth) || 0)) {
      applyInvestigatorDefeat(state, inv, 'damage');
      return;
    }
    if (!sc.noHorrorDefeat
      && (Number(inv.horror) || 0) >= (Number(inv.maxSanity) || 0) - (Number(inv.sanityPenalty) || 0)) {
      applyInvestigatorDefeat(state, inv, 'horror');
    }
  }

  function closeDamageWindow(state) {
    const pend = state.pendingDamage || {};
    const target = playerById(state, pend.targetId);
    const resume = pend.resumeAttack;
    state.pendingDamage = null;
    state.pendingChoice = null;
    if (state.phase === 'ended') {
      state.pendingAttack = null;
      state.enemyCtx = null;
      return;
    }
    if (target) resolveDeferredDefeat(state, target);
    if (state.phase === 'ended') {
      state.pendingAttack = null;
      state.enemyCtx = null;
      return;
    }
    if (resume && state.enemyCtx) {
      state.pendingAttack = { stage: 'after', enemyId: resume.enemyId, targetId: resume.targetId, dmg: resume.dmg, hor: resume.hor, attacked: true };
      if (openAttackWindow(state, 'enemyAttackAfter')) return;
      closeAttackWindow(state);
    }
  }

  function resolveDamageWindow(state, choice, actorId) {
    const pend = state.pendingDamage;
    if (!pend) { state.pendingChoice = null; return; }
    const target = playerById(state, pend.targetId);
    if (!target) { closeDamageWindow(state); return; }
    if (choice === 'dmg:skip') { closeDamageWindow(state); return; }
    const scMatch = /^dmg:sc:(\d+)$/.exec(String(choice));
    if (scMatch) {
      const sc = SCENARIOS[state.scenario] || {};
      const list = (typeof sc.damageReactionOptions === 'function')
        ? (sc.damageReactionOptions(state, target, Number(pend.amount) || 0) || [])
        : [];
      const pick = list[Number(scMatch[1])];
      if (pick && typeof sc.resolveDamageReaction === 'function') {
        sc.resolveDamageReaction(state, target, pick);
      }
      closeDamageWindow(state);
      return;
    }
    const m = /^dmg:play:(.+):(\d+)$/.exec(String(choice));
    if (!m) { closeDamageWindow(state); return; }
    const owner = playerById(state, m[1]);
    const ix = Number(m[2]);
    if (!owner) { closeDamageWindow(state); return; }
    if (actorId && String(actorId) !== String(owner.id)) {
      log(state, '这个反应必须由卡牌控制者 ' + owner.name + ' 打出');
      return;
    }
    const id = (owner.hand || [])[ix];
    const def = CARDS[id];
    if (!id || !def || !def.officialScript) { closeDamageWindow(state); return; }
    const cost = Number(def.cost) || 0;
    if ((Number(owner.resources) || 0) < cost) { log(state, '资源不足，无法打出 ' + def.name); return; }
    owner.resources -= cost;
    owner.hand.splice(ix, 1);
    owner.discard.push(id);
    log(state, owner.name + ' 打出反应：' + def.name);
    state.reactionDepth = (Number(state.reactionDepth) || 0) + 1;
    window.ArkhamEngine.runOps(state, owner, def.officialScript.ops || [], { id: def.id, name: def.name, reaction: true, targetId: target.id });
    state.reactionDepth = Math.max(0, (Number(state.reactionDepth) || 1) - 1);
    closeDamageWindow(state);
  }

  function openAttackOrEvadeZeroWindow(state, inv, action, difficulty) {
    if (Number(difficulty) !== 0) return false;
    if ((Number(inv.actions) || 0) < 1) return false;
    const ix = (inv.hand || []).indexOf('09105');
    if (ix < 0) return false;
    const def = CARDS['09105'];
    if (!def || (Number(inv.resources) || 0) < (Number(def.cost) || 0)) return false;
    state.preTestAction = action;
    state.pendingChoice = {
      id: 'pretest-09105-' + inv.id,
      inv: inv.id,
      invName: inv.name,
      title: '揭示标记前：直击弱点',
      text: '本次' + (action.type === 'fight' ? '攻击' : '躲避') + '检定难度为 0。是否打出《直击弱点》自动成功？',
      options: [
        { key: 'pre:play:09105', label: '打出《直击弱点》' },
        { key: 'pre:skip', label: '不打出，正常检定' }
      ],
      data: { cardId: '09105', actionType: action.type },
      kind: 'preTestWindow'
    };
    return true;
  }

  function resolvePreTestWindow(state, choice, actorId, rng) {
    const action = state.preTestAction;
    const inv = playerById(state, actorId);
    state.preTestAction = null;
    state.pendingChoice = null;
    if (!action || !inv) return;
    if (choice === 'pre:skip') {
      state.preTestSkip = true;
      window.ArkhamEngine.act(state, action, inv.id, rng || state.rng || Math.random);
      state.preTestSkip = false;
      return;
    }
    if (choice !== 'pre:play:09105') return;
    const ix = (inv.hand || []).indexOf('09105');
    if (ix < 0) return;
    const def = CARDS['09105'];
    const cost = Number(def && def.cost) || 0;
    if ((Number(inv.resources) || 0) < cost) { log(state, '资源不足，无法打出《直击弱点》'); return; }
    inv.resources -= cost;
    inv.hand.splice(ix, 1);
    inv.discard.push('09105');
    if (!spendAction(inv, 1)) { log(state, '行动点不足，无法尝试攻击/躲避'); return; }
    const e = (state.enemies || []).find((x) => String(x.id) === String(action.enemy) && x.health > 0);
    if (!e) return;
    log(state, inv.name + ' 打出《直击弱点》：本次检定自动成功');
    if (e.elite) {
      e.exhausted = true;
      e.engaged = false;
      e.engagedWith = [];
      e.health -= 3;
      e.damageTaken = (Number(e.damageTaken) || 0) + 3;
      log(state, e.name + ' 是精英：自动躲避并受到 3 点伤害');
      if (e.health <= 0) killEnemy(state, e);
    } else {
      e.engaged = false;
      e.engagedWith = [];
      e.health = 0;
      state.enemies = (state.enemies || []).filter((x) => x !== e);
      log(state, e.name + ' 被《直击弱点》弃掉');
    }
  }

  function closeAttackWindow(state) {
    state.pendingAttack = null;
    state.pendingChoice = null;
    if (state.swarmAttack) { continueSwarmAttack(state); return; }
    const ctx = state.enemyCtx;
    if (!ctx) return;
    ctx.index++;
    continueEnemyPhase(state);
  }

  function continueSwarmAttack(state) {
    const a = state.swarmAttack;
    if (!a) return;
    const enemy = (state.enemies || []).find((e) => String(e.id) === String(a.enemyId));
    const target = playerById(state, a.targetId);
    if (state.phase === 'ended' || !enemy || enemy.health <= 0 || !target || target.defeated
      || target.killed || a.index >= a.total) {
      state.swarmAttack = null;
      const ctx = state.enemyCtx;
      if (ctx && state.phase !== 'ended' && !state.pendingChoice) { ctx.index++; continueEnemyPhase(state); }
      return;
    }
    a.index += 1;
    log(state, enemy.name + ' 的蜂拥体第 ' + a.index + '/' + a.total + ' 次攻击');
    state.pendingAttack = { stage: 'before', enemyId: enemy.id, targetId: target.id, dmg: a.dmg, hor: a.hor, swarm: true };
    if (openAttackWindow(state, 'enemyAttackBefore')) return;
    applyEnemyAttack(state, enemy, target, a.dmg, a.hor);
    if (state.phase === 'ended') { state.swarmAttack = null; return; }
    if (state.pendingChoice && state.pendingChoice.kind === 'damageWindow') return;
    const applied = state.pendingAttack || {};
    state.pendingAttack = { stage: 'after', enemyId: enemy.id, targetId: target.id, dmg: a.dmg, hor: a.hor, attacked: true,
      actualDamage: applied.actualDamage, actualHorror: applied.actualHorror, swarm: true };
    if (openAttackWindow(state, 'enemyAttackAfter')) return;
    state.pendingAttack = null;
    continueSwarmAttack(state);
  }

  function resolveAttackWindow(state, choice, actorId) {
    const pend = state.pendingAttack;
    if (!pend) { state.pendingChoice = null; return; }
    const enemy = (state.enemies || []).find((e) => String(e.id) === String(pend.enemyId));
    const target = playerById(state, pend.targetId);
    if (!enemy || !target) { closeAttackWindow(state); return; }
    const scAssignMatch = /^atk:scassign:(\d+)$/.exec(String(choice));
    if (scAssignMatch) {
      if (pend.stage !== 'before') { closeAttackWindow(state); return; }
      const sc = SCENARIOS[state.scenario] || {};
      const list = scenarioAttackAssignmentOptions(state, enemy, target);
      const pick = list[Number(scAssignMatch[1])];
      if (!pick || typeof sc.resolveAttackAssignment !== 'function') {
        closeAttackWindow(state);
        return;
      }
      const redirected = sc.resolveAttackAssignment(state, enemy, target, pick) || {};
      const leftDmg = Math.max(0, (Number(pend.dmg) || 0) - (Number(redirected.damage) || 0));
      const leftHor = Math.max(0, (Number(pend.hor) || 0) - (Number(redirected.horror) || 0));
      applyEnemyAttack(state, enemy, target, leftDmg, leftHor);
      if (state.phase === 'ended') { state.enemyCtx = null; state.pendingAttack = null; state.pendingChoice = null; return; }
      if (state.pendingChoice && state.pendingChoice.kind === 'damageWindow') return;
      const appliedSc = state.pendingAttack || {};
      state.pendingAttack = { stage: 'after', enemyId: enemy.id, targetId: target.id, dmg: pend.dmg, hor: pend.hor, attacked: true,
        actualDamage: appliedSc.actualDamage, actualHorror: appliedSc.actualHorror, assignedScenario: pick.key || '' };
      if (openAttackWindow(state, 'enemyAttackAfter')) return;
      closeAttackWindow(state);
      return;
    }
    if (choice === 'atk:allocate') {
      if (pend.stage !== 'before' || !openSupportAllocation(state, enemy, target)) closeAttackWindow(state);
      return;
    }
    const modeMatch = /^atk:mode:(.+)$/.exec(String(choice));
    if (modeMatch) {
      if (pend.stage !== 'before') { closeAttackWindow(state); return; }
      const mode = modeMatch[1];
      const modeDmg = mode === 'horror' ? 0 : pend.dmg;
      const modeHor = mode === 'damage' ? 0 : pend.hor;
      applyEnemyAttack(state, enemy, target, modeDmg, modeHor);
      if (state.phase === 'ended') { state.enemyCtx = null; state.pendingAttack = null; state.pendingChoice = null; return; }
      if (state.pendingChoice && state.pendingChoice.kind === 'damageWindow') return;
      const appliedMode = state.pendingAttack || {};
      state.pendingAttack = { stage: 'after', enemyId: enemy.id, targetId: target.id, dmg: modeDmg, hor: modeHor, attacked: true,
        actualDamage: appliedMode.actualDamage, actualHorror: appliedMode.actualHorror, attackMode: mode };
      if (openAttackWindow(state, 'enemyAttackAfter')) return;
      closeAttackWindow(state);
      return;
    }
    const assignMatch = /^atk:assign:(\d+)(?::(damage|horror|both))?$/.exec(String(choice));
    if (assignMatch) {
      if (pend.stage !== 'before') { closeAttackWindow(state); return; }
      const idx = Number(assignMatch[1]);
      const kind = assignMatch[2] || 'both';
      const asset = (target.soakAssets || [])[idx];
      if (!asset) {
        log(state, '选择的支援已经不在场，改为自己承受攻击。');
        applyEnemyAttack(state, enemy, target, pend.dmg, pend.hor);
        if (state.phase === 'ended') { state.enemyCtx = null; state.pendingAttack = null; state.pendingChoice = null; return; }
        if (state.pendingChoice && state.pendingChoice.kind === 'damageWindow') return;
        state.pendingAttack = { stage: 'after', enemyId: enemy.id, targetId: target.id, dmg: pend.dmg, hor: pend.hor, attacked: true };
        closeAttackWindow(state);
        return;
      }
      const opts = {};
      if (kind === 'damage' || kind === 'both') opts.assignDamageAsset = asset;
      if (kind === 'horror' || kind === 'both') opts.assignHorrorAsset = asset;
      applyEnemyAttack(state, enemy, target, pend.dmg, pend.hor, opts);
      if (state.phase === 'ended') { state.enemyCtx = null; state.pendingAttack = null; state.pendingChoice = null; return; }
      if (state.pendingChoice && state.pendingChoice.kind === 'damageWindow') return;
      const appliedAttack = state.pendingAttack || {};
      state.pendingAttack = { stage: 'after', enemyId: enemy.id, targetId: target.id, dmg: pend.dmg, hor: pend.hor, attacked: true,
        actualDamage: appliedAttack.actualDamage, actualHorror: appliedAttack.actualHorror, assignedSoakAsset: asset.id };
      if (openAttackWindow(state, 'enemyAttackAfter')) return;
      closeAttackWindow(state);
      return;
    }
    if (choice === 'atk:skip') {
      if (pend.stage === 'before') {
        applyEnemyAttack(state, enemy, target, pend.dmg, pend.hor);
        if (state.phase === 'ended') { state.enemyCtx = null; state.pendingAttack = null; state.pendingChoice = null; return; }
        if (state.pendingChoice && state.pendingChoice.kind === 'damageWindow') return;
        state.pendingAttack = { stage: 'after', enemyId: enemy.id, targetId: target.id, dmg: pend.dmg, hor: pend.hor, attacked: true };
        if (openAttackWindow(state, 'enemyAttackAfter')) return;
        closeAttackWindow(state);
        return;
      }
      closeAttackWindow(state);
      return;
    }
    const m = /^atk:play:(.+):(\d+)$/.exec(String(choice));
    if (!m) { closeAttackWindow(state); return; }
    const owner = playerById(state, m[1]);
    const ix = Number(m[2]);
    if (!owner) { closeAttackWindow(state); return; }
    if (actorId && String(actorId) !== String(owner.id)) {
      log(state, '这个反应必须由卡牌控制者 ' + owner.name + ' 打出');
      return;
    }
    const id = (owner.hand || [])[ix];
    const def = CARDS[id];
    if (!id || !def || !def.officialScript) { closeAttackWindow(state); return; }
    const cost = Number(def.cost) || 0;
    if ((Number(owner.resources) || 0) < cost) { log(state, '资源不足，无法打出 ' + def.name); return; }
    owner.resources -= cost;
    owner.hand.splice(ix, 1);
    owner.discard.push(id);
    log(state, owner.name + ' 打出反应：' + def.name);
    state.flags = state.flags || {};
    state.flags.cancelPendingAttack = false;
    state.flags.redirectPendingAttack = null;
    state.flags.pendingAttackBack = false;
    window.ArkhamEngine.runOps(state, owner, def.officialScript.ops || [], { id: def.id, name: def.name, reaction: true });
    const cancelled = cancelAllowed(state, owner) && !!state.flags.cancelPendingAttack;
    const redirectId = state.flags.redirectPendingAttack;
    const back = !!state.flags.pendingAttackBack;
    const backAmt = Number(state.flags.pendingAttackBackAmount)
      || (Number(pend.dmg) || 0) + (Number(pend.hor) || 0);
    state.flags.cancelPendingAttack = false;
    state.flags.redirectPendingAttack = null;
    state.flags.pendingAttackBack = false;
    state.flags.pendingAttackBackAmount = 0;
    if (pend.stage === 'before') {
      if (cancelled) {
        log(state, def.name + '：取消 ' + enemy.name + ' 的这次攻击');
      } else {
        const hit = redirectId ? (playerById(state, redirectId) || target) : target;
        applyEnemyAttack(state, enemy, hit, pend.dmg, pend.hor);
        if (back && state.phase !== 'ended') {
          window.ArkhamEngine.helpers.damageEnemy(state, enemy, backAmt, owner);
          log(state, enemy.name + '：受到反噬 ' + backAmt + ' 点伤害');
        }
      }
      if (state.phase === 'ended') { state.enemyCtx = null; state.pendingAttack = null; state.pendingChoice = null; return; }
      if (state.pendingChoice && state.pendingChoice.kind === 'damageWindow') return;
      state.pendingAttack = { stage: 'after', enemyId: enemy.id, targetId: target.id, dmg: pend.dmg, hor: pend.hor, attacked: true };
      if (openAttackWindow(state, 'enemyAttackAfter')) return;
    }
    if (state.pendingChoice) return;
    closeAttackWindow(state);
  }

  function processEnemy(state, e) {
    const living = livingPlayers(state);
    const noAttackInv = (e.noAttackRound === Number(state.round) && e.noAttackInv) ? String(e.noAttackInv) : null;
    if (e.exhausted) {
      if (e.noAutoReady) return;
      const readyReq = { enemy: e, blocked: false };
      runHooks('enemyWouldReady', state, readyReq);
      if (readyReq.blocked) { log(state, e.name + ' 因附属卡不能重整'); return; }
      e.exhausted = false;
      refreshEngagement(state, e);
      return;
    }
    refreshEngagement(state, e);
    if (e.massive) {
      living.filter((p) => p.location === e.location && (!noAttackInv || String(p.id) !== noAttackInv)).forEach((p) => {
        log(state, e.name + ' 席卷' + p.name);
        takeDamage(state, p, e.damage + enemyLocBonus(state, e, 'enemyDamageBonus'));
        if (state.phase === 'ended') return;
        takeHorror(state, p, soakHorrorByDiscard(state, p, e, e.horror + enemyLocBonus(state, e, 'enemyHorrorBonus')));
      });
      return;
    }
    if (!e.engagedWith.length && typeof e.patrolTarget === 'function') {
      const targets = (e.patrolTarget(state, e) || []).filter((id) => state.locations[id]);
      const livingHere = living.filter((p) => p.location === e.location);
      if (livingHere.length) {
        /* 已经处在巡逻目标地点且有调查员：由普通交战流程处理。 */
      } else {
        let best = null;
        let bestRoutes = [];
        targets.forEach((id) => {
          if (id === e.location) {
            if (!best || best.dist > 0) { best = { step: id, dist: 0 }; bestRoutes = [{ step: id, target: id, dist: 0 }]; }
            return;
          }
          const route = nextStepToward(state, e.location, id);
          if (!route) return;
          if (!best || route.dist < best.dist) {
            best = { step: route.step, dist: route.dist };
            bestRoutes = [{ step: route.step, target: id, dist: route.dist }];
          } else if (route.dist === best.dist) {
            bestRoutes.push({ step: route.step, target: id, dist: route.dist });
          }
        });
        const nearestSteps = bestRoutes.map((r) => r.step).filter((x, i, a) => a.indexOf(x) === i);
        if (nearestSteps.length > 1 && e.patrolChoice) {
          if (!state.pendingChoice) {
            state.pendingChoice = {
              id: 'patrol-' + e.id, kind: 'patrolChoice', inv: (living[0] || {}).id || null,
              invName: '巡逻方向', title: e.name + ' 巡逻',
              text: '有多个记忆地点距离相同，选择本次巡逻先前往哪一处。',
              options: nearestSteps.map((step) => ({
                key: step, label: (state.locations[step] || {}).name || step
              })),
              data: { enemyId: e.id, index: state.enemyCtx ? state.enemyCtx.index : -1 }
            };
            log(state, e.name + ' 巡逻遇到多个等距记忆地点，等待调查员选择方向。');
          }
          return;
        }
        if (best && best.dist > 0) {
          enterEnemyLocation(state, e, best.step);
          log(state, e.name + ' 巡逻至 ' + ((state.locations[best.step] || {}).name || best.step));
          refreshEngagement(state, e);
          return;
        }
        if (best && best.dist === 0) return;
      }
    }
    if (!e.engagedWith.length && e.hunter && living.length) {
      if (/哈斯塔/.test(e.name || '') && e.location !== undefined) {
        const stage = Object.keys(state.locations || {}).map((id) => state.locations[id])
          .find((l) => l && String(l.returnToCardId || '') === '52063' && l.inPlay !== false);
        if (stage && e.location !== stage.id && living.some((p) => p.location === stage.id)) {
          enterEnemyLocation(state, e, stage.id);
          log(state, e.name + '：沃德剧院舞台有调查员，视为与舞台连接，直接移动到舞台');
          refreshEngagement(state, e);
        } else if (e.key === 'poByakhee' && e.location !== '03220' && living.some((p) => p.location === '03220')) {
          enterEnemyLocation(state, e, '03220');
          log(state, e.name + '：卢森堡公园有调查员，按卡面视为相连，直接移动到卢森堡公园');
          refreshEngagement(state, e);
        } else {
          let best = null;
          living.filter((p) => !e.ignoreAlarmBelow || (Number(p.alarmLevel) || 0) > e.ignoreAlarmBelow)
            .forEach((p) => {
              let route = nextStepToward(state, e.location, p.location);
              if (route && e.onlyTraits && e.onlyTraits.length) {
                const stepLoc = state.locations[route.step] || {};
                if (!e.onlyTraits.some((t) => String(stepLoc.traits || '').indexOf(t) >= 0)) route = null;
              }
              if (route && (!best || route.dist < best.dist)) best = { step: route.step, dist: route.dist, target: p };
            });
          if (best) {
            enterEnemyLocation(state, e, best.step);
            log(state, e.name + ' 追踪着' + best.target.name + '，移动到' + state.locations[best.step].name);
            if (e.noAttackAfterHunterMove) e.skipAttackRound = state.round;
            refreshEngagement(state, e);
          }
        }
      } else if (e.key === 'poByakhee' && e.location !== '03220' && living.some((p) => p.location === '03220')) {
        enterEnemyLocation(state, e, '03220');
        log(state, e.name + '：卢森堡公园有调查员，按卡面视为相连，直接移动到卢森堡公园');
        refreshEngagement(state, e);
      } else {
        let best = null;
        let hunterPool = living.filter((p) => !e.ignoreAlarmBelow || (Number(p.alarmLevel) || 0) > e.ignoreAlarmBelow);
        if (e.byakheeTeleport) {
          const lowest = Math.min.apply(null, hunterPool.map((p) => Math.max(0, (Number(p.maxSanity) || 0) - (Number(p.sanityPenalty) || 0) - (Number(p.horror) || 0))));
          hunterPool = hunterPool.filter((p) => Math.max(0, (Number(p.maxSanity) || 0) - (Number(p.sanityPenalty) || 0) - (Number(p.horror) || 0)) === lowest);
        }
        hunterPool
          .forEach((p) => {
            let route = nextStepToward(state, e.location, p.location);
            if (route && e.onlyTraits && e.onlyTraits.length) {
              const stepLoc = state.locations[route.step] || {};
              if (!e.onlyTraits.some((t) => String(stepLoc.traits || '').indexOf(t) >= 0)) route = null;
            }
            if (route && (!best || route.dist < best.dist)) best = { step: route.step, dist: route.dist, target: p };
          });
        if (best) {
          enterEnemyLocation(state, e, best.step);
          log(state, e.name + ' 追踪着' + best.target.name + '，移动到' + state.locations[best.step].name);
          if (e.noAttackAfterHunterMove) e.skipAttackRound = state.round;
          refreshEngagement(state, e);
          if (e.byakheeTeleport) {
            let steps = 1;
            let route = nextStepToward(state, e.location, best.target.location);
            while (route && route.dist > 0) {
              enterEnemyLocation(state, e, route.step);
              steps++;
              route = nextStepToward(state, e.location, best.target.location);
            }
            if (steps > 1) e.skipAttackRound = state.round;
            refreshEngagement(state, e);
          }
        }
      }
    }
    if (e.skipAttackRound === state.round) {
      log(state, e.name + ' 通过猎人移动了多个地点，本阶段不攻击。');
      return;
    }
    if (e.attackAllAnywhere) {
      living.forEach((p) => {
        log(state, e.name + ' 隔着空间攻击' + p.name);
        takeHorror(state, p, e.horror + enemyLocBonus(state, e, 'enemyHorrorBonus'));
        if (state.phase !== 'ended' && (Number(p.horror) || 0) > (Number(p.maxSanity) || 0) - (Number(p.sanityPenalty) || 0)) takeDamage(state, p, 1);
      });
      return;
    }
    const locRules = state.locations[e.location] || {};
    if (locRules.groupAttackTrait && !e.exhausted
      && (String(e.traits || '').indexOf(locRules.groupAttackTrait) >= 0
        || String(e.name || '').indexOf(locRules.groupAttackTrait) >= 0)) {
      const victims = living.filter((p) => p.location === e.location && !p.defeated);
      victims.forEach((p) => {
        log(state, e.name + ' 群体攻击' + p.name + '（本次不横置）');
        applyEnemyAttack(state, e, p,
          e.damage + enemyLocBonus(state, e, 'enemyDamageBonus'),
          e.horror + enemyLocBonus(state, e, 'enemyHorrorBonus'));
      });
      if (victims.length) return;
    }
    if (!e.engagedWith.length) return;
    const target0 = playerById(state, e.engagedWith[0]);
    if (!target0 || target0.defeated) return;
    let target = target0;
    if (noAttackInv && String(target.id) === noAttackInv) return;
    let dmg = e.damage + enemyLocBonus(state, e, 'enemyDamageBonus');
    let hor = e.horror + enemyLocBonus(state, e, 'enemyHorrorBonus');
    const attackCtx = { enemy: e, target: target, damage: dmg, horror: hor, cancel: false, redirectTo: null };
    runHooks('enemyWouldAttack', state, attackCtx);
    if (attackCtx.cancel && cancelAllowed(state, target)) { log(state, e.name + ' 的攻击被取消'); return; }
    if (attackCtx.cancel && !cancelAllowed(state, target)) log(state, '此地点不能取消或忽略效果');
    const guard = (state.effects || []).find((ef) => {
      if (!ef || ef.kind !== 'guardOthers') return false;
      const g = playerById(state, ef.invId);
      return g && !g.defeated && !g.resigned
        && String(g.id) !== String(target.id) && String(g.location) === String(target.location);
    });
    if (guard) {
      const guarder = playerById(state, guard.invId);
      if (guarder && String(guarder.id) !== String(target.id) && String(guarder.location) === String(target.location)) {
        log(state, guarder.name + '：到我身后，改为攻击我');
        attackCtx.redirectTo = guarder.id;
        hor = Math.max(0, hor - 1);
        e.engaged = true;
        if (!(e.engagedWith || []).some((id) => String(id) === String(guarder.id))) {
          e.engagedWith = (e.engagedWith || []).concat([guarder.id]);
        }
      }
    }
    if (attackCtx.redirectTo) {
      const redirected = playerById(state, attackCtx.redirectTo);
      if (redirected && !redirected.defeated) target = redirected;
    }
    dmg = Number(attackCtx.damage) || 0;
    hor = Number(attackCtx.horror) || 0;
    if (cannotBeAttackedBy(state, target, e)) { log(state, target.name + ' 本轮不受非精英敌人攻击'); return; }
    if (Number(e.swarmCards) > 0) {
      const times = 1 + Number(e.swarmCards);
      state.swarmAttack = { enemyId: e.id, targetId: target.id, dmg, hor, index: 0, total: times };
      continueSwarmAttack(state);
      return;
    }
    state.pendingAttack = { stage: 'before', enemyId: e.id, targetId: target.id, dmg, hor };
    if (openAttackWindow(state, 'enemyAttackBefore')) return;
    applyEnemyAttack(state, e, target, dmg, hor);
    if (state.phase === 'ended') return;
    if (state.pendingChoice && state.pendingChoice.kind === 'damageWindow') return;
    const appliedAttack = state.pendingAttack || {};
    state.pendingAttack = { stage: 'after', enemyId: e.id, targetId: target.id, dmg, hor, attacked: true,
      actualDamage: appliedAttack.actualDamage, actualHorror: appliedAttack.actualHorror };
    if (openAttackWindow(state, 'enemyAttackAfter')) return;
    state.pendingAttack = null;
  }

  function continueEnemyPhase(state) {
    const ctx = state.enemyCtx;
    if (!ctx) return;
    for (; ctx.index < ctx.list.length; ctx.index++) {
      if (state.phase === 'ended') { state.enemyCtx = null; return; }
      if (state.pendingAttack) return;
      const e = ctx.list[ctx.index];
      if (!e || e.health <= 0 || e.bystander || e.skipEnemyPhase) continue;
      processEnemy(state, e);
      if (state.pendingAttack) return;
      if (state.pendingChoice && state.pendingChoice.kind === 'patrolChoice') return;
    }
    state.enemyCtx = null;
    if (state.phase !== 'ended') runScenarioHook(state, 'enemyPhaseEnd', {});
    if (state.phase !== 'ended') runHooks('enemyPhaseEnd', state, {});
    if (state.phaseResume === 'upkeep') {
      state.phaseResume = null;
      upkeep(state, Math.random);
    }
  }

  function enemyPhase(state) {
    state.phase = 'enemy';
    runHooks('phaseStarted', state, { phase: state.phase });
    runScenarioHook(state, 'enemyPhaseStart', {});
    if (state.phase === 'ended') return;
    if (state.pendingChoice || state.testFlow) {
      state.enemyPhaseHold = true;
      return;
    }
    state.enemyCtx = { list: (state.enemies || []).filter((e) => e.health > 0 && !e.bystander), index: 0 };
    continueEnemyPhase(state);
  }

  function enemyLowSanityBonus(state, e) {
    const inv = state.inv;
    if (!inv || !e.bonusVsLowSanity) return 0;
    const max = inv.maxSanity - (Number(inv.sanityPenalty) || 0);
    return Math.max(0, max - (Number(inv.horror) || 0)) <= 4 ? e.bonusVsLowSanity : 0;
  }

  function enemyScenarioBonus(state, e, key, inv) {
    const sc = SCENARIOS[state.scenario] || {};
    const fn = sc[key];
    return typeof fn === 'function' ? Number(fn(state, e, inv)) || 0 : 0;
  }

  function enemyLocBonus(state, e, key) {
    const l = state.locations[e.location];
    let n = l ? (Number(l[key]) || 0) : 0;
    const sc = SCENARIOS[state.scenario] || {};
    if (sc.alienRage && String(e.traits || '').indexOf('异形') >= 0 && state.agenda.stage >= 3
      && (key === 'enemyFightBonus' || key === 'enemyEvadeBonus')) n += 1;
    if (typeof sc.enemyBonus === 'function') {
      const mod = sc.enemyBonus(state, e, key);
      if (Number.isFinite(Number(mod))) n += Number(mod);
    }
    return n;
  }

  function cannotBeAttackedBy(state, inv, enemy) {
    if (!enemy || enemy.elite || enemy.boss) return false;
    return (state.effects || []).some((ef) => ef && ef.kind === 'noNonEliteAttack'
      && (!ef.invId || String(ef.invId) === String(inv && inv.id))
      && (ef.round == null || Number(ef.round) === Number(state.round)));
  }

  function cannotDamageEnemies(state, inv, enemy) {
    if (enemy && enemy.immuneExcept === 'arcane') return true;
    const effects = state.effects || [];
    if (effects.some((e) => e && e.kind === 'noDamage'
      && (!e.invId || String(e.invId) === String(inv && inv.id)))) return true;
    if (enemy) {
      const req = { enemy: enemy, blocked: false };
      runScenarioHook(state, 'enemyDamageBlocked', req);
      if (req.blocked) return true;
    }
    return false;
  }

  function attackOfOpportunity(state, invOverride) {
    const inv = invOverride || state.inv;
    const sc = SCENARIOS[state.scenario] || {};
    const engaged = enemiesAt(state, inv.location)
      .filter((e) => !e.noAoO && !e.massive && !e.aloof && !e.exhausted && !cannotBeAttackedBy(state, inv, e)
        && (!sc.ignoreAttackOfOpportunity || !sc.ignoreAttackOfOpportunity(state, inv, e))
        && ((e.engagedWith && e.engagedWith.length) ? e.engagedWith.indexOf(inv.id) >= 0 : e.engaged));
    for (const e of engaged) {
      const attackCtx = { enemy: e, target: inv, damage: e.damage + enemyLocBonus(state, e, 'enemyDamageBonus'), horror: e.horror + enemyLocBonus(state, e, 'enemyHorrorBonus'), cancel: false, attackOfOpportunity: true };
      runHooks('enemyWouldAttack', state, attackCtx);
      if (attackCtx.cancel && cancelAllowed(state, inv)) { log(state, e.name + ' 的趁乱攻击被取消'); continue; }
    if (attackCtx.cancel && !cancelAllowed(state, inv)) log(state, '此地点不能取消或忽略效果');
      log(state, e.name + ' 趁机攻击' + inv.name);
      takeDamage(state, inv, Number(attackCtx.damage) || 0);
      if (state.phase === 'ended') return true;
      takeHorror(state, inv, soakHorrorByDiscard(state, inv, e, Number(attackCtx.horror) || 0));
      runScenarioHook(state, 'enemyAttacked', { enemy: e, target: inv, damage: Number(attackCtx.damage) || 0, horror: Number(attackCtx.horror) || 0, attackOfOpportunity: true });
      if (e.onAttackHeal > 0) e.health = Math.min(e.maxHealth, e.health + e.onAttackHeal);
      if (state.phase === 'ended') return true;
    }
    return false;
  }

  function upkeep(state, rng) {
    state.phase = 'upkeep';
    runHooks('phaseStarted', state, { phase: state.phase });
    (state.enemies || []).forEach((e) => {
      if (e.noReadyRound && state.round <= e.noReadyRound) { e.exhausted = true; return; }
      if (e.noReadyNextUpkeep) {
        e.noReadyNextUpkeep = false;
        e.exhausted = true;
        log(state, e.name + ' 在本次维持阶段不会重整。');
        return;
      }
      if (e.exhausted) {
        const readyReq = { enemy: e, blocked: false };
        runHooks('enemyWouldReady', state, readyReq);
        if (readyReq.blocked) { log(state, e.name + ' 因附属卡不能重整'); return; }
      }
      e.exhausted = false; refreshEngagement(state, e);
    });
    livingPlayers(state).forEach((inv) => {
      readyAssets(inv);
      runScenarioHook(state, 'investigatorUpkeepReady', { inv: inv });
      const hereUpkeep = state.locations[inv.location] || {};
      const scUp = SCENARIOS[state.scenario] || {};
      const scUpNoDraw = scUp.upkeepDrawBlocked || (scUp.hooks && scUp.hooks.upkeepDrawBlocked);
      if (!hereUpkeep.noDrawOnUpkeep && !(typeof scUpNoDraw === 'function' && scUpNoDraw(state, inv, hereUpkeep))) {
        drawCards(state, inv, 1);
      }
      const scUpBlock = scUp.resourceGainBlocked || (scUp.hooks && scUp.hooks.resourceGainBlocked);
      if (!hereUpkeep.noResourceOnUpkeep && !(typeof scUpBlock === 'function' && scUpBlock(state, inv, hereUpkeep))) {
        inv.resources += 1;
        runScenarioHook(state, 'resourceGained', { inv: inv, amount: 1 });
      }
      armNextTurnActions(state, inv);
      inv.actions = actionAllowance(state, inv);
      consumeNextTurnActions(state, inv);
      inv.actionsUsedTurn = 0;
      inv.turnDone = false;
      if (inv.flags) {
        inv.flags.wendyLuck = false;
        inv.flags.scholarUsed = false;
        inv.flags.guardianUsed = false;
        inv.flags.lucky = false;
      }
      enforceHandLimit(state, inv);
    });
    state.flags.wendyLuck = false;
    state.flags.scholarUsed = false;
    state.flags.guardianUsed = false;
    state.flags.lucky = false;
    state.mulliganAvailable = false;
    state.enemies.filter((e) => e.healAtRoundEnd > 0 && e.health > 0).forEach((e) => {
      e.health = Math.min(e.maxHealth, e.health + e.healAtRoundEnd);
    });
    tickRitual(state);
    (state.tempResourcesRound || []).forEach((rec) => {
      const from = state.players.find((p) => String(p.id) === String(rec.to));
      const to = state.players.find((p) => String(p.id) === String(rec.from));
      if (!from || !to) return;
      const amount = Math.max(0, Number(from.resources) || 0);
      if (amount <= 0 && !rec.movedAll) return;
      from.resources = Math.max(0, (Number(from.resources) || 0) - amount);
      to.resources = (Number(to.resources) || 0) + amount;
      log(state, from.name + ' 将 ' + amount + ' 资源归还给 ' + to.name);
    });
    state.tempResourcesRound = [];
    runScenarioHook(state, 'roundEnd', { round: state.round });
    runHooks('roundEnd', state, { round: state.round });
    if (state.pendingChoice && state.pendingChoice.data && state.pendingChoice.data.holdRoundEnd) {
      state.roundEndHold = true;
      return;
    }
    continueRoundEnd(state, rng);
  }

  function continueRoundEnd(state, rng) {
    state.roundEndHold = false;
    state.round += 1;
    refreshVengeanceEnemies(state);
    state.roundResume = true;
    mythosPhase(state, rng);
    if (state.phase === 'ended') { state.roundResume = false; return; }
    if (state.pendingEncounter || state.pendingChoice) return;
    state.roundResume = false;
    beginInvestigation(state);
  }

  function beginInvestigation(state) {
    if (state.resolution) { state.phase = 'ended'; return; }
    const living = livingPlayers(state);
    if (!living.length) { endGame(state, 'lose', '所有调查员都倒下了。'); return; }
    living.forEach((p) => {
      p.fightsThisRound = 0;
      p.movesThisRound = 0;
      p.playsThisRound = 0;
      p.discoveredClueThisRound = false;
    });
    const first = living[0];
    setActive(state, state.players.indexOf(first));
    first.actionsUsedTurn = 0;
    state.phase = 'investigation';
    runHooks('phaseStarted', state, { phase: state.phase });
  }

  function drawCards(state, inv, n) {
    for (let i = 0; i < n; i++) {
      if (!inv.deck.length) {
        runScenarioHook(state, 'deckEmpty', { inv: inv });
        if (state.phase === 'ended' || inv.defeated) return;
        if (!inv.discard.length) { log(state, '牌库和弃牌堆都空了'); inv.damage += 1; if (inv.damage >= inv.maxHealth) endGame(state, 'lose', inv.name + ' 倒下了。'); return; }
        inv.deck = shuffle(inv.discard.splice(0), Math.random);
        log(state, '弃牌堆洗回牌库');
      }
      const drawn = inv.deck.pop();
      inv.hand.push(drawn);
      if (!inv.deck.length) runScenarioHook(state, 'deckEmpty', { inv: inv });
      runScenarioHook(state, 'cardDrawn', { inv: inv, cardId: drawn, card: CARDS[drawn] || {} });
    }
  }

  function enforceHandLimit(state, inv) {
    const sc = SCENARIOS[state.scenario] || {};
    const limit = typeof sc.handLimitFor === 'function' ? Number(sc.handLimitFor(state, inv)) : 8;
    if (!(limit > 0)) return;
    while (inv.hand.length > limit) {
      const dropped = inv.hand.shift();
      inv.discard.push(dropped);
      log(state, inv.name + ' 手牌超过上限，弃掉 ' + ((CARDS[dropped] && CARDS[dropped].name) || dropped));
    }
  }

  function readyAssets(inv) {
    (inv.assetInstances || []).forEach((a) => {
      /* 卡面写「维持阶段可选择不让其就绪」的支援，用 p6NoReady 保持横置一次。 */
      if (a.p6NoReady) { a.p6NoReady = false; return; }
      a.exhausted = false;
    });
  }

  function frozenExtra(state, inv, type) {
    if (!inv || !(inv.threats || []).some((t) => t.cardId === '03226')) return 0;
    return state.flags && state.flags['__round:frozen:' + type] === state.round ? 0 : 1;
  }
  function markFrozen(state, inv, type) {
    if (!inv || !(inv.threats || []).some((t) => t.cardId === '03226')) return;
    state.flags = state.flags || {};
    state.flags['__round:frozen:' + type] = state.round;
  }
  function spendAction(inv, n) {
    if (inv.actions < n) return false;
    inv.actions -= n;
    inv.actionsUsedTurn = (Number(inv.actionsUsedTurn) || 0) + n;
    return true;
  }

  function handSlotCost(c) {
    const slot = String((c && c.slot) || '');
    const multi = /hand\s*x\s*(\d+)/i.exec(slot);
    if (multi) return Math.max(1, Number(multi[1]) || 1);
    return /(^|[.\s])hand([.\s]|$)/i.test(slot) ? 1 : 0;
  }

  function bodySlotCost(c) {
    const slot = String((c && c.slot) || '');
    return /(^|[.\s])(body|身体)([.\s]|$)/i.test(slot) ? 1 : 0;
  }

  function bodySlotsUsed(inv) {
    return (inv.assetInstances || []).reduce((sum, a) => sum + Math.max(0, bodySlotCost(CARDS[a.id]) - (Number(a.slotReduced) || 0)), 0);
  }

  function handSlotsUsed(inv) {
    return (inv.assetInstances || []).reduce((sum, a) => sum + Math.max(0, handSlotCost(CARDS[a.id]) - (Number(a.slotReduced) || 0)), 0);
  }

  function enterAssetInPlay(state, inv, id, opts) {
    const c = CARDS[id];
    if (!c) return false;
    inv.assets = inv.assets || [];
    inv.assetInstances = inv.assetInstances || [];
    if ((inv.assets || []).indexOf(id) >= 0 && opts && opts.noDuplicate) return false;
    inv.assets.push(id);
    if (Number(c.sanityPenalty)) inv.sanityPenalty = (Number(inv.sanityPenalty) || 0) + Number(c.sanityPenalty);
    let usesMax = Number(c.uses) || 0;
    let usesName = String(c.usesName || '');
    if (!usesMax && c.text) {
      const um = /使用\s*\(\s*([0-9]+)\s*([^)]*)\)/.exec(String(c.text));
      if (um) { usesMax = Number(um[1]) || 0; usesName = String(um[2] || '').trim(); }
    }
    if (!c.usesName && usesName) c.usesName = usesName;
    inv.assetInstances.push({ id: id, exhausted: !!(opts && opts.exhausted), uses: usesMax, usesMax: usesMax, usesName: usesName });
    if (c.healthSoak || c.sanitySoak) {
      inv.soakAssets = inv.soakAssets || [];
      inv.soakAssets.push({
        id: id, name: c.name,
        health: c.healthSoak || 0, healthMax: c.healthSoak || 0,
        sanity: c.sanitySoak || 0, sanityMax: c.sanitySoak || 0,
        playerOnlySoak: !!c.playerOnlySoak
      });
    }
    log(state, (opts && opts.free ? '免费打出资产：' : '资产入场：') + c.name);
    runHooks('assetEnteredPlay', state, { inv: inv, card: c, id: id, source: opts && opts.source, free: !!(opts && opts.free) });
    return true;
  }

  function playAssetFrom(state, inv, id, opts) {
    opts = opts || {};
    const c = CARDS[id];
    if (!c || c.type !== 'asset') return { ok: false, msg: '不是可入场的支援' };
    const source = opts.source || 'hand';
    let where = null;
    if (source === 'hand') where = inv.hand;
    else if (source === 'deck') where = inv.deck;
    else if (source === 'discard') where = inv.discard;
    else if (source === 'collection') where = null;
    let idx = where ? where.indexOf(id) : -1;
    if (where && idx < 0) return { ok: false, msg: '来源区没有这张支援' };
    let cost = Number(opts.cost != null ? opts.cost : c.cost) || 0;
    cost = Math.max(0, cost - (Number(opts.discount) || 0));
    if (!opts.free) {
      if (inv.resources < cost) return { ok: false, msg: '资源不够' };
      if (opts.spendAction !== false && !spendAction(inv, Number(opts.actionCost != null ? opts.actionCost : 1))) {
        return { ok: false, msg: '行动点不够' };
      }
      inv.resources -= cost;
    }
    if (where && idx >= 0) where.splice(idx, 1);
    if (!enterAssetInPlay(state, inv, id, { source: source, free: !!opts.free })) {
      if (where) where.splice(idx, 0, id);
      return { ok: false, msg: '这张支援已经在场' };
    }
    return { ok: true, state: state, id: id, cost: opts.free ? 0 : cost };
  }

  function resolveAssetUse(state, inv, inst, rng, opts) {
    const card = CARDS[inst && inst.id];
    if (!card) return { ok: false, msg: '资产数据异常' };
    const ignoreCosts = !!(opts && opts.ignoreCosts);
    if (!ignoreCosts && !(opts && opts.ignoreExhausted) && inst.exhausted) return { ok: false, msg: '这张资产已经疲惫' };
    if (!ignoreCosts && inst.usesMax > 0 && inst.uses <= 0) return { ok: false, msg: '这张资产没有使用次数了' };
    const effect = ASSET_EFFECTS[card.actionEffect];
    if (!effect) return { ok: false, msg: '这张资产没有可主动使用的效果' };
    const scAsset = SCENARIOS[state.scenario] || {};
    if (!ignoreCosts && typeof scAsset.assetUseBlocked === 'function'
      && scAsset.assetUseBlocked(state, inv, card, inst)) return { ok: false, msg: '这张支援的印刷文本目前被视为空白' };
    if (!ignoreCosts && typeof card.actionCanUse === 'function'
      && !card.actionCanUse(state, inv, inst)) return { ok: false, msg: '当前没有合法目标' };
    if (!ignoreCosts && !(opts && opts.free) && !spendAction(inv, Number(card.actionCost) || 0)) return { ok: false, msg: '行动点不够' };
    if (!ignoreCosts && card.exhaust !== false) inst.exhausted = true;
    if (!ignoreCosts && inst.usesMax > 0) inst.uses -= 1;
    state.currentAssetId = card.id;
    runHooks('assetExhausted', state, { inv: inv, inst: inst, card: card });
    effect(state, inv, card, inst, rng || Math.random);
    state.currentAssetId = null;
    runScenarioHook(state, 'assetActionUsed', { inv: inv, card: card, inst: inst });
    return { ok: true };
  }

  function playCard(state, inv, index, rng, source) {
    const fromDiscard = source === 'discard';
    const id = fromDiscard ? inv.discard[index] : inv.hand[index];
    const c = CARDS[id];
    if (!c) return { ok: false, msg: '这张牌不存在' };
    const at = state.locations[inv.location] || {};
    if (c.type === 'event' && at.noEvents) return { ok: false, msg: at.name + '里不能打出事件' };
    if (c.type === 'event' && window.ArkhamEngine && typeof window.ArkhamEngine.canPlayEvent === 'function'
      && !window.ArkhamEngine.canPlayEvent(state, inv, c, source)) {
      return { ok: false, msg: '不满足这张事件的打出条件' };
    }
    if (c.type === 'asset' && at.noAllies && (/盟友/.test(String(c.traits || c.subtype || c.text || '')) || c.ally)) {
      return { ok: false, msg: at.name + '里不能打出盟友支援' };
    }
    const scPlay = SCENARIOS[state.scenario] || {};
    if ((c.type === 'asset' || c.type === 'event') && inv.noPlay) {
      return { ok: false, msg: '不谐之声：本回合不能打出资产或事件' };
    }
    if (typeof scPlay.playBlocked === 'function' && scPlay.playBlocked(state, inv, c)) {
      return { ok: false, msg: '本轮不能打出这类卡牌' };
    }
    if (typeof scPlay.playBlocked !== 'function'
      && typeof scPlay.cardTypeBlocked === 'function' && scPlay.cardTypeBlocked(state, inv, c)) {
      return { ok: false, msg: '本轮不能打出这类卡牌' };
    }
    if (c.type === 'asset' && /道具|Item/i.test(String(c.traits || ''))
      && typeof scPlay.itemAssetsBlocked === 'function' && scPlay.itemAssetsBlocked(state, inv, c)) {
      return { ok: false, msg: '这个时段不能打出道具资产' };
    }
    if (inv.maxPlaysPerRound && (Number(inv.playsThisRound) || 0) >= Number(inv.maxPlaysPerRound)) {
      return { ok: false, msg: '繁文缛节：你每轮不能打出超过 ' + inv.maxPlaysPerRound + ' 张卡牌' };
    }
    if (c.type === 'asset' && bodySlotCost(c) > 0) {
      const costSlots = bodySlotCost(c);
      const limit = Math.max(0, (Number(inv.bodySlots) || 1) - (Number(inv.bodySlotPenalty) || 0)
        - (Number(state.flags.bodySlotPenalty) || 0));
      if (bodySlotsUsed(inv) + costSlots > limit) return { ok: false, msg: '身体槽位不够（' + bodySlotsUsed(inv) + '/' + limit + '，需要 ' + costSlots + '）' };
    }
    if (c.type === 'asset' && handSlotCost(c) > 0) {
      const costSlots = handSlotCost(c);
      const limit = Math.max(0, (Number(inv.handSlots) || 2) - (Number(inv.handSlotPenalty) || 0)
        - (Number(state.flags.handSlotPenalty) || 0));
      if (handSlotsUsed(inv) + costSlots > limit) return { ok: false, msg: '手部槽位不够（' + handSlotsUsed(inv) + '/' + limit + '，需要 ' + costSlots + '）' };
    }
    const baseCost = Number(c.cost) || 0;
    const isAlly = !!(c.ally || c.isAlly) || /盟友|Ally/.test(String(c.traits || c.subtype || ''));
    if (isAlly && inv.allySlots != null) {
      const alliesInPlay = (inv.assets || []).filter((id) => {
        const d = CARDS[id] || {};
        return !!(d.ally || d.isAlly) || /盟友|Ally/i.test(String(d.traits || ''));
      }).length;
      if (alliesInPlay >= Number(inv.allySlots)) {
        return { ok: false, msg: '盟友槽位已满（' + alliesInPlay + '/' + inv.allySlots + '）' };
      }
    }
    const sc = SCENARIOS[state.scenario] || {};
    const extraCost = (typeof sc.cardCostModifier === 'function')
      ? Number(sc.cardCostModifier(state, inv, c, at) || 0)
      : 0;
    let cost = Math.max(0, baseCost - (isAlly && Number(at.allyDiscount) ? Number(at.allyDiscount) : 0) + extraCost);
    let usedAssetDiscount = null;
    if (c.type === 'asset') {
      const ad = (state.effects || []).find((ef) => ef && ef.kind === 'assetDiscount' && String(ef.invId) === String(inv.id) && (Number(ef.assetsUsed) || 0) < (Number(ef.count) || 0));
      if (ad) { usedAssetDiscount = ad; cost = Math.max(0, cost - (Number(ad.value) || 0)); }
    }
    if (String(c.id) === '07263') {
      cost = Math.max(0, cost - (state.chaos || []).filter((x) => x === 'curse').length);
    }
    if (String(c.id) === '09126') {
      const extraActions = Math.min(2, Number(inv.actions) || 0);
      if (extraActions > 0) {
        inv.actions -= extraActions;
        cost = Math.max(0, cost - extraActions * 5);
        log(state, '该付账了：花费 ' + extraActions + ' 个额外行动，费用降至 ' + cost);
      }
    }
    if (inv.resources < cost) return { ok: false, msg: '资源不够' };
    if (typeof scPlay.additionalPlayCost === 'function') {
      const addCost = scPlay.additionalPlayCost(state, inv, c, at);
      if (addCost && addCost.error) return { ok: false, msg: addCost.error };
      if (addCost && Number(addCost.resource) > 0) {
        const rc = Math.min(Number(addCost.resource) || 0, Math.max(0, Number(inv.resources) || 0));
        inv.resources -= rc;
        if (rc < Number(addCost.resource)) return { ok: false, msg: '额外费用资源不足' };
        if (addCost.text) log(state, addCost.text);
      }
      if (addCost && Number(addCost.horror) > 0) {
        takeHorror(state, inv, Number(addCost.horror));
        if (addCost.text) log(state, addCost.text);
        if (state.phase === 'ended' || inv.defeated) return { ok: false, msg: '支付额外费用后无法继续打出卡牌' };
      }
    }
    if (inv.ability === 'agnesP' && inv.flags && inv.flags.agnesBloodArmed
      && c.type === 'event' && /法术|Spell/i.test(String(c.traits || ''))) {
      if ((Number(inv.damage) || 0) + 1 >= Number(inv.maxHealth)) {
        return { ok: false, msg: '血之代价会击败艾格尼丝·贝克' };
      }
      inv.flags.agnesBloodArmed = false;
      inv.damage = (Number(inv.damage) || 0) + 1;
      cost = Math.max(0, cost - 2);
      state.flags = state.flags || {};
      state.flags.agnesShuffleId = id;
      log(state, c.name + '：艾格尼丝受到 1 点伤害，费用 -2，结算后洗回牌库');
    }
    if (String(c.id) === '10099') {
      state.chaos = state.chaos || [];
      state.chaos.push('curse', 'curse', 'curse');
      log(state, '呼唤彼端：额外费用，混乱袋加入 3 个诅咒标记');
    }
    if (String(c.id) === '07301') {
      let removedBless = 0;
      state.chaos = (state.chaos || []).filter((t) => {
        if (t === 'bless' && removedBless < 10) { removedBless += 1; return false; }
        return true;
      });
      log(state, '圣洁：额外费用，返回供应堆 ' + removedBless + ' 个祝福标记');
    }
    if (String(c.id) === '10115') {
      inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
      log(state, '阴差阳错：额外费用，花费 1 个行动');
    }
    const fastPlay = /快速|Fast/i.test(String(c.text || ''))
      || !!(c.fastIf && c.fastIf(state, inv, c));
    if (fastPlay && at.noFast) return { ok: false, msg: at.name + '里不能打出快速卡牌' };
    const scFast = SCENARIOS[state.scenario] || {};
    if (fastPlay && typeof scFast.fastBlocked === 'function' && scFast.fastBlocked(state, inv)) {
      return { ok: false, msg: '当前效果禁止触发快速能力' };
    }
    const extraActionCost = /额外费用[^。]{0,12}花费一个行动|花费一个行动作为[^。]{0,12}额外费用/.test(String(c.text || ''));
    const actionCost = (fastPlay ? 0 : 1) + (extraActionCost ? 1 : 0);
    if (actionCost > 0 && !spendAction(inv, actionCost)) return { ok: false, msg: '行动点用完了' };
    inv.playsThisRound = (Number(inv.playsThisRound) || 0) + 1;
    inv.resources -= cost;
    if (fromDiscard) {
      inv.discard.splice(index, 1);
      state.flags = state.flags || {};
      state.flags.playedFromDiscard = id;
    } else {
      inv.hand.splice(index, 1);
    }
    if (c.type === 'asset') {
      enterAssetInPlay(state, inv, id, { source: 'hand' });
      if (usedAssetDiscount) usedAssetDiscount.assetsUsed = (Number(usedAssetDiscount.assetsUsed) || 0) + 1;
      return { ok: true };
    }
    const effect = c.effect && CARD_EFFECTS[c.effect];
    const prevPlayerCard = inv.flags && inv.flags.playerCardEffect;
    inv.flags = inv.flags || {};
    inv.flags.playerCardEffect = true;
    try {
      if (effect) effect(state, inv, c, id, rng);
      else if (c.effect) log(state, '卡牌效果未注册：' + c.effect);
    } finally {
      inv.flags.playerCardEffect = prevPlayerCard;
    }
    if (c.type === 'event' && /法术|Spell/i.test(String(c.traits || ''))
      && (inv.assets || []).some((a) => String(a) === '90018')) {
      drawCards(state, inv, 1);
      log(state, '希波利尔传家宝：打出法术卡牌后抽取 1 张卡牌');
    }
    if (state.attachmentPending && state.attachmentPending.cardId === id) {
      state.attachmentPending = null;
      return { ok: true };
    }
    const removesSelf = new RegExp('将' + String(c.name || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:从游戏中移除|移出游戏)').test(String(c.text || ''))
      || /将(?:本|此)卡牌(?:从游戏中移除|移出游戏)/.test(String(c.text || ''));
    if (removesSelf) {
      state.gameRemoved = state.gameRemoved || [];
      if (state.gameRemoved.indexOf(id) < 0) state.gameRemoved.push(id);
      log(state, c.name + ' 从游戏中移除');
      return { ok: true };
    }
    if (fromDiscard) {
      const shuffleBack = /洗入你的牌库/.test(String(c.text || ''));
      if (shuffleBack) {
        inv.deck.push(id);
        shuffle(inv.deck, rng);
        if (/洗入你的牌库[^。]{0,6}抽取\s*1\s*张/.test(String(c.text || ''))) drawCards(state, inv, 1);
        log(state, c.name + ' 结算后洗回牌库' + (/洗入你的牌库[^。]{0,6}抽取\s*1\s*张/.test(String(c.text || '')) ? '并抽取 1 张' : ''));
      } else if (/弃牌堆中的所有[^。]{0,16}加入你的手牌/.test(String(c.text || ''))) {
        inv.hand.push(id);
      } else {
        inv.discard.push(id);
      }
      state.flags.playedFromDiscard = null;
      return { ok: true };
    }
    if (state.flags && state.flags.eventRemoveSelf === id) {
      state.flags.eventRemoveSelf = null;
      state.gameRemoved = state.gameRemoved || [];
      if (state.gameRemoved.indexOf(id) < 0) state.gameRemoved.push(id);
      log(state, c.name + ' 结算后从游戏中移除');
      return { ok: true };
    }
    if (state.flags && state.flags.eventSetAside === id) {
      state.flags.eventSetAside = null;
      state.setAsideCards = state.setAsideCards || [];
      if (state.setAsideCards.indexOf(id) < 0) state.setAsideCards.push(id);
      log(state, c.name + ' 结算后放在一边');
      return { ok: true };
    }
    if (state.flags && state.flags.eventReturnToHand === id) {
      state.flags.eventReturnToHand = null;
      inv.hand.push(id);
      log(state, c.name + ' 结算后返回手牌');
      return { ok: true };
    }
    if (state.flags && String(state.flags.agnesShuffleId) === String(id)) {
      state.flags.agnesShuffleId = null;
      inv.deck.push(id);
      shuffle(inv.deck, rng);
      log(state, c.name + '：血之代价，结算后洗回牌库');
      return { ok: true };
    }
    inv.discard.push(id);
    return { ok: true };
  }

  function registerDefaultCardEffects() {
    registerCardEffect('healDamage', (state, inv) => {
      healInvestigator(state, inv, 'damage', 2);
      log(state, '急救：回复 2 点伤害');
    });
    registerCardEffect('healHorror', (state, inv) => {
      healInvestigator(state, inv, 'horror', 2);
      log(state, '镇静：回复 2 点恐惧');
    });
    registerCardEffect('money', (state, inv) => {
      if (!canGainResources(state, inv)) { log(state, '此地不能获得资源，外快没有产生资源'); return; }
      inv.resources += 3;
      log(state, '外快：+3 资源');
    });
    registerCardEffect('draw', (state, inv) => {
      drawCards(state, inv, 2);
      log(state, '速记：抽 2 张');
    });
    registerCardEffect('clue', (state, inv) => {
      const loc = locationOf(state, inv);
      if (loc.clues > 0) { loc.clues -= 1; gainClues(state, inv, 1, loc); log(state, '洞察：发现 1 个线索'); }
    });
    registerCardEffect('lucky', (state, inv) => {
      inv.flags.lucky = true;
      log(state, '侥幸：下一次检定 +2');
    });
    const hit = (state, inv, dmg, label) => {
      const e = enemiesAt(state, inv.location)[0];
      if (!e) { log(state, '当前地点没有敌人，攻击落空'); return; }
      e.engaged = true;
      e.health -= dmg;
      log(state, label + '：' + e.name + ' 受到 ' + dmg + ' 点伤害');
      if (e.health <= 0) killEnemy(state, e);
    };
    registerCardEffect('smash', (state, inv) => hit(state, inv, 2, '猛击'));
    registerCardEffect('smash3', (state, inv) => hit(state, inv, 3, '狠击'));
    registerCardEffect('evade', (state, inv) => {
      const e = enemiesAt(state, inv.location)[0];
      if (!e) return;
      if (e.noAutoEvade) {
        log(state, e.name + ' 不能被自动躲避');
        return;
      }
      e.exhausted = true; e.engaged = false; log(state, '疾行：摆脱了 ' + e.name);
    });
  }

  function registerDefaultAssetEffects() {
    ASSET_EFFECTS.flashlight = (state, inv, card, inst, rng) => {
      const loc = locationOf(state, inv);
      if (loc.clues <= 0) { log(state, '手电筒：这里已经没有线索'); return; }
      return testThen(state, 'int', loc.shroud, rng, { inv: inv, bonus: 1, investigate: true }, (success) => {
      if (success) {
        loc.clues -= 1;
        gainClues(state, inv, 1, loc);
        log(state, '手电筒照亮 ' + loc.name + '：发现 1 个线索');
        runScenarioHook(state, 'investigate', { location: loc, success: true, inv: inv });
        runHooks('investigate', state, { location: loc, success: true });
      } else {
        log(state, '手电筒照亮 ' + loc.name + '：还是没找到线索');
        runScenarioHook(state, 'investigate', { location: loc, success: false, inv: inv });
        runHooks('investigate', state, { location: loc, success: false });
      }
      });
    };
    ASSET_EFFECTS.medkit = (state, inv) => {
      if (inv.damage <= 0) { log(state, '医疗包：没有需要处理的伤害'); return; }
      healInvestigator(state, inv, 'damage', 1);
      log(state, '医疗包：回复 1 点伤害');
    };
  }

  function buffBoss(state, boss) {
    if (!boss) return;
    boss.fight += 1;
    boss.maxHealth += 2;
    boss.health += 2;
    log(state, '仪式加速：' + boss.name + ' 战力 +1、生命 +2');
  }

  function tickRitual(state) {
    const r = state.ritual;
    if (!r || r.done) return;
    r.left = Math.max(0, r.left - 1);
    if (r.left > 0) return;
    r.done = true;
    state.flags.ritualOver = true;
    log(state, '倒计时归零：' + (state.scenario === 'midnight' ? '午夜的钟声敲响了' : '潮水漫上来了'));
    const boss = (state.enemies || []).find((e) => e.boss && e.health > 0);
    if (boss) buffBoss(state, boss);
    else log(state, '仪式加速，接下来现身的首领会更难对付');
  }

  function applySetupOps(state, sc, rng) {
    if (!Array.isArray(sc.setup)) return;
    sc.setup.forEach((op) => {
      if (!op || !op.op) return;
      if (op.op === 'spawnEnemy') {
        const locations = op.locations || (op.loc ? [op.loc] : []);
        const count = Math.max(1, Number(op.count) || locations.length || 1);
        const entries = op.entries || Array.from({ length: count }, (_, i) => ({
          loc: locations[i % Math.max(1, locations.length)],
          enemy: Array.isArray(op.enemy) ? op.enemy[i % op.enemy.length] : op.enemy
        }));
        entries.forEach((entry) => {
          const base = typeof entry.enemy === 'string' ? ENEMIES[entry.enemy] : entry.enemy;
          if (base) spawnEnemyDef(state, base, entry.loc || op.loc, Object.assign({}, op.tags ? { tags: op.tags } : {}, entry.extra || {}));
        });
      } else if (op.op === 'addClues') {
        const loc = state.locations[op.at];
        if (loc) loc.clues += Number(op.amount) || 0;
      } else if (op.op === 'setFlag') {
        state.flags[op.key] = op.value;
      } else if (op.op === 'setAct') {
        Object.assign(state.act, op.value || {});
      } else if (op.op === 'setAgenda') {
        Object.assign(state.agenda, op.value || {});
      } else if (op.op === 'log') {
        log(state, op.text || '');
      }
    });
  }

  function playerList(state) {
    return state.players || (state.inv ? [state.inv] : []);
  }

  function playerById(state, id) {
    const list = playerList(state);
    const bySeat = list.find((p) => p.seatKey === id);
    if (bySeat) return bySeat;
    const same = list.filter((p) => p.id === id);
    if (!same.length) return null;
    return same.find((p) => p === state.inv)
      || same.find((p) => !p.turnDone)
      || same[0];
  }

  function setActive(state, index) {
    if (!state.players || !state.players.length) return null;
    state.active = Math.max(0, Math.min(index, state.players.length - 1));
    state.inv = state.players[state.active];
    return state.inv;
  }

  function livingPlayers(state) {
    return playerList(state).filter((p) => !p.defeated);
  }

  function makeInvestigator(def, sc, opts, trauma, rng) {
    const up = (opts && opts.upgradesById && opts.upgradesById[def.id]) || (opts && opts.upgrades) || {};
    const stats = clone(def.stats);
    ['will', 'int', 'combat', 'agi'].forEach((k) => { stats[k] += Number(up[k]) || 0; });
    const physicalTrauma = (opts && opts.traumas && opts.traumas[def.id] && opts.traumas[def.id].physical != null)
      ? Math.max(0, Number(opts.traumas[def.id].physical) || 0)
      : Math.ceil(trauma / 2);
    const mentalTrauma = (opts && opts.traumas && opts.traumas[def.id] && opts.traumas[def.id].mental != null)
      ? Math.max(0, Number(opts.traumas[def.id].mental) || 0)
      : Math.floor(trauma / 2);
    const deckIds = ((opts && opts.decks && opts.decks[def.id]) || (opts && opts.deck) || def.deck).slice();
    const unknown = deckIds.filter((id) => !CARDS[id]);
    const safeDeck = deckIds.filter((id) => CARDS[id]);
    const finalDeck = safeDeck.length ? safeDeck : def.deck.slice();
    return {
      id: def.id, name: def.name, role: def.role, color: def.color,
      stats: stats, maxHealth: Math.max(1, def.health + (Number(up.health) || 0) - physicalTrauma),
      maxSanity: Math.max(1, def.sanity + (Number(up.sanity) || 0) - mentalTrauma),
      damage: 0, horror: 0, resources: 5 + (Number(up.resources) || 0), clues: 0, location: sc.start,
      alarmLevel: 0,
      soakHealth: 0, soakSanity: 0, soakAssets: [],
      deck: shuffle(finalDeck, rng), hand: [], discard: [], assets: [], assetInstances: [],
      handSlots: 2 + (Number(def.handSlots) || 0), handSlotPenalty: 0,
      bodySlots: 1 + (Number(def.bodySlots) || 0), bodySlotPenalty: 0,
      deckWarnings: unknown.length ? ['未知卡牌：' + unknown.join('、')] : [],
      actions: 3, defeated: false, turnDone: false, movedThisTurn: false,
      elderSignBonus: Number(def.elderSignBonus) || 0,
      allySlots: def.allySlots == null ? null : Number(def.allySlots),
      ability: def.ability, abilityText: def.abilityText,
      trauma: { physical: physicalTrauma, mental: mentalTrauma },
      flags: { wendyLuck: false, scholarUsed: false, guardianUsed: false, lucky: false },
      threats: [], willPenalty: 0, sanityPenalty: 0, allSkillPenalty: 0, poisoned: false,
      mulliganAvailable: true
    };
  }

  function validateDeck(cardIds, opts) {
    const ids = Array.isArray(cardIds) ? cardIds.slice() : [];
    const unknown = ids.filter((id) => !CARDS[id]);
    const empty = ids.length === 0;
    const min = opts && opts.minSize ? Number(opts.minSize) : 0;
    const tooSmall = ids.length < min;
    const maxCopies = opts && opts.maxCopies ? Number(opts.maxCopies) : 0;
    const counts = {};
    ids.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
    const overCopies = maxCopies ? Object.keys(counts).filter((id) => counts[id] > maxCopies) : [];
    return {
      ok: !empty && !unknown.length && !tooSmall && !overCopies.length,
      size: ids.length,
      unknown: unknown,
      tooSmall: tooSmall,
      overCopies: overCopies
    };
  }

  function ensureOfficialWeaknesses(state, inv, rng) {
    const inDeck = (id) => {
      const c = CARDS[id] || {};
      return /basicweakness/i.test(String(c.subtype || ''));
    };
    if ((inv.deck || []).some(inDeck) || (inv.hand || []).some(inDeck)) return;
    const pool = Object.keys(CARDS).filter((id) => inDeck(id));
    const madness = pool.filter((id) => /疯狂/.test(String((CARDS[id] || {}).traits || '')));
    const picks = [];
    const rand = rng || Math.random;
    if (madness.length) picks.push(madness[Math.floor(rand() * madness.length)]);
    const others = pool.filter((id) => picks.indexOf(id) < 0);
    if (others.length) picks.push(others[Math.floor(rand() * others.length)]);
    picks.forEach((id) => inv.deck.push(id));
    inv.deck = shuffle(inv.deck, rng);
  }

  function createInitial(players, rng, opts) {
    const sc = SCENARIOS[(opts && opts.scenario)] || SCENARIOS.gathering;
    const ids = (opts && opts.investigators && opts.investigators.length)
      ? opts.investigators.slice()
      : [(opts && opts.investigator) || INVESTIGATORS[0].id];
    const playerCount = ids.length;
    const locs = {};
    Object.keys(sc.locations).forEach((k) => {
      const base = sc.locations[k];
      const clueValue = (Number(base.clues) || 0) * ((base.cluesPerInvestigator || sc.cluesPerInvestigator) ? playerCount : 1);
      locs[k] = Object.assign(clone(base), {
        id: k, clues: clueValue, clues0: clueValue,
        revealed: base.revealed === true ? true : k === sc.start
      });
    });
    const trauma = Math.max(0, Number(opts && opts.trauma) || 0);
    const invs = ids.map((id, index) => {
      const def = INVESTIGATORS.find((x) => x.id === id) || INVESTIGATORS[0];
      const per = (opts && opts.traumas && opts.traumas[id]) || {};
      const t = per.total != null ? Number(per.total) : trauma;
      const built = makeInvestigator(def, sc, opts, Math.max(0, t), rng);
      built.seat = index + 1;
      built.seatKey = index === 0 ? built.id : built.id + '#' + (index + 1);
      return built;
    });
    const firstAct = sc.act[0] || {};
    const actClues0 = (Number(firstAct.clues) || 0) * (firstAct.cluesPerInvestigator ? playerCount : 1);
    const agendaSpecs = Array.isArray(sc.agenda) ? sc.agenda : [];
    const noAgenda = !!sc.noAgenda || !agendaSpecs.length;
    const firstAgenda = agendaSpecs[0] || {};
    const campaignChaos = (opts && opts.flags && Array.isArray(opts.flags.campaignChaosBag))
      ? opts.flags.campaignChaosBag : null;
    const state = {
      phase: 'investigation', round: 1, active: 0, inv: invs[0], players: invs, trauma: trauma,
      rng: rng,
      locations: locs, enemies: [], nextEnemyId: 0, storyAssets: [], keys: [],
      chaos: (campaignChaos || sc.chaosBag || CHAOS).slice(), tokenRules: sc.tokenRules || {},
      encounter: { deck: shuffle(sc.encounters.slice(), rng), discard: [] },
      scenario: sc.id, scenarioName: sc.name, chapterLabel: sc.chapter, subtitle: sc.subtitle,
      difficulty: String((opts && opts.difficulty) || 'standard').toLowerCase(),
      act: {
        stage: 1, clues: actClues0, cultists: firstAct.cultists || 0,
        sigils: firstAct.sigils || 0, label: firstAct.label,
        cardId: firstAct.cardId || firstAct.id,
        progress: 0,
        group: !!firstAct.groupClues, groupAt: firstAct.groupAt || null,
        groupAvoidTrait: firstAct.groupAvoidTrait || null,
        enter: firstAct.enter || null,
        enterAll: !!firstAct.enterAll,
        payAtEnter: !!firstAct.payAtEnter,
        spendAtEnter: !!firstAct.spendAtEnter
      },
      agenda: noAgenda
        ? { stage: 0, doom: 0, max: 0, stages: [], label: '无议程', cardId: null, none: true, noDoom: true }
        : { stage: 1, doom: 0, max: firstAgenda.doom, stages: clone(agendaSpecs), label: firstAgenda.label, cardId: firstAgenda.cardId || null },
      logs: [sc.intro],
      lastTest: null, encounterCurrent: null,
      flags: Object.assign({ wendyLuck: false, scholarUsed: false, guardianUsed: false, lucky: false },
        (opts && opts.flags) || {}),
      sacrificePool: [],
      mulliganAvailable: true,
      resolution: null, cultistsFound: 0, defeatedTags: {},
      sigilsLeft: firstAct.sigils || 0,
      cultistDeck: sc.cultistDeck ? shuffle(sc.cultistDeck.slice(), rng) : null,
      ritual: sc.ritual ? { left: sc.ritual.rounds, max: sc.ritual.rounds, done: false } : null,
      trainOrder: sc.chain ? sc.chain.filter((id) => locs[id]).slice() : null,
      pendingInterrogation: null,
      pendingResolution: null,
      pendingChoice: null,
      choiceQueue: [],
      effects: [], sealedTokens: [], setAsideEnemies: [], gameRemoved: [],
      winText: sc.winText, loseText: sc.loseText,
      hostId: invs[0].id,
      victoryXp: 0, victoryPoints: 0, xpAward: null, xpAwardOverride: 0,
      vengeance: 0, victoryDisplay: [], explorationDeck: [], explorationSetAside: [],
    };
    if (/^(official_|oa_)/.test(String(sc.id || '')) && !sc.noOfficialWeakness) {
      invs.forEach((inv) => ensureOfficialWeaknesses(state, inv, rng));
    }
    if (Array.isArray(sc.setup)) applySetupOps(state, sc, rng);
    else if (sc.id === 'midnight') {
      MIDNIGHT_SPAWNS.forEach((s) => {
        spawnEnemyDef(state, CULTISTS[s.cultist], s.loc, { cultist: true, key: 'cultist' });
      });
    }
    invs.forEach((inv) => drawCards(state, inv, 5));
    runScenarioHook(state, 'setup', { scenario: sc, rng: rng });
    runHooks('gameStart', state, { scenario: sc });
    return state;
  }

  function resolveUltimateSacrifice(state) {
    const rec = state.ultimateSacrifice;
    if (!rec || rec.resolved) return;
    const owner = playerById(state, rec.invId);
    rec.resolved = true;
    if (!owner || owner.defeated) return;
    owner.trauma = owner.trauma || { physical: 0, mental: 0 };
    owner.trauma.physical += 1;
    log(state, owner.name + ' 承受 1 点肉体创伤');
    applyInvestigatorDefeat(state, owner, 'damage');
  }

  function finishInvestigationPhase(state, rng) {
    if (state.phase === 'ended') return { ok: true, state: state };
    runScenarioHook(state, 'investigationEnded', {});
    if (state.phase === 'ended') return { ok: true, state: state };
    if (state.pendingChoice || state.testFlow) {
      state.phaseResume = 'investigationEnd';
      return { ok: true, state: state };
    }
    enemyPhase(state);
    if (state.phase === 'ended') return { ok: true, state: state };
    if (state.pendingAttack) { state.phaseResume = 'upkeep'; return { ok: true, state: state }; }
    if (state.pendingChoice && state.pendingChoice.kind === 'patrolChoice') {
      state.phaseResume = 'upkeep';
      return { ok: true, state: state };
    }
    upkeep(state, rng || Math.random);
    return { ok: true, state: state };
  }

  function startRepeatInvestigationPhase(state, pid) {
    const owner = playerById(state, pid) || state.inv;
    if (!owner || state.ultimateSacrificeUsed) return false;
    state.phase = 'investigation';
    state.ultimateSacrifice = { invId: owner.id, cardId: '60480', resolved: false };
    state.ultimateSacrificeUsed = true;
    const alive = livingPlayers(state);
    alive.forEach((p) => {
      p.turnDone = false;
      p.actions = actionAllowance(state, p);
      p.actionsUsedTurn = 0;
      p.movedThisTurn = false;
    });
    const next = alive[0];
    if (!next) return false;
    setActive(state, state.players.indexOf(next));
    state.inv = next;
    next.actions = actionAllowance(state, next);
    log(state, '究极献祭：重复调查阶段');
    runScenarioHook(state, 'turnStart', { inv: next });
    runHooks('turnStart', state, { inv: next });
    return true;
  }

  function advanceTurnAfterEnd(state, inv, rng) {
    if (state.flags && state.flags.ultimateOfferOpen) return { ok: true, state: state };
    if (state.ultimateSacrifice && !state.ultimateSacrifice.resolved
      && livingPlayers(state).every((p) => p.turnDone)) {
      resolveUltimateSacrifice(state);
      if (state.phase === 'ended') return { ok: true, state: state };
    }
    const next = livingPlayers(state).find((p) => !p.turnDone);
    if (next) {
      setActive(state, state.players.indexOf(next));
      armNextTurnActions(state, next);
      next.actions = actionAllowance(state, next);
      consumeNextTurnActions(state, next);
      next.actionsUsedTurn = 0;
      next.movedThisTurn = false;
      next.lastActionType = null;
      next.actionTypesThisTurn = [];
      next.actionsTakenThisTurn = 0;
      state.phase = 'investigation';
      log(state, '轮到 ' + next.name + ' 行动');
      runScenarioHook(state, 'turnStart', { inv: next });
      state.flags = state.flags || {};
      state.flags.defeatedHealthThisTurn = 0;
      runHooks('turnStart', state, { inv: next });
      return { ok: true, state: state };
    }
    return finishInvestigationPhase(state, rng);
  }

  function resumeEndTurnAfterDelay(state, rng) {
    if (!state.flags || !state.flags.endTurnPendingInv) return false;
    if (state.phase === 'ended' || state.testFlow || state.pendingChoice) return false;
    const inv = playerById(state, state.flags.endTurnPendingInv);
    delete state.flags.endTurnPendingInv;
    if (!inv || inv.defeated || inv.resigned) return false;
    advanceTurnAfterEnd(state, inv, rng || Math.random);
    return true;
  }

  function endPlayerTurn(state, inv, rng) {
    if (state.phase !== 'investigation') return { ok: false, msg: '现在不能结束回合' };
    const flowBefore = state.testFlow;
    const choiceBefore = state.pendingChoice;
    inv.turnDone = true;
    inv.actions = 0;
    inv.lastActionType = null;
    inv.actionTypesThisTurn = [];
    inv.actionsTakenThisTurn = 0;
    runHooks('turnEnd', state, { inv: inv });
    runScenarioHook(state, 'playerTurnEnd', { inv: inv });
    runHooks('playerTurnEnd', state, { inv: inv });
    inv.exploredThisTurn = false;
    if (state.phase === 'ended') return { ok: true, state: state };
    const newFlow = !!state.testFlow && state.testFlow !== flowBefore;
    const newChoice = !!state.pendingChoice && state.pendingChoice !== choiceBefore;
    if (newFlow || newChoice) {
      state.flags = state.flags || {};
      state.flags.endTurnPendingInv = inv.id;
      return { ok: true, state: state };
    }
    return advanceTurnAfterEnd(state, inv, rng);
  }

  function currentActDefs(state) {
    return state.actDefs || (SCENARIOS[state.scenario] || {}).act || [];
  }

  function syncActTrack(state) {
    if (!state.actDecks || !state.activeAct) return;
    const tr = state.actDecks.find((t) => t.key === state.activeAct);
    if (tr && !tr.done) tr.act = Object.assign({}, state.act);
  }

  function advanceActCore(state) {
    const sc = SCENARIOS[state.scenario] || {};
    const acts = currentActDefs(state);
    const curDef = acts[state.act.stage - 1] || {};
    if (typeof sc.canAdvanceAct === 'function') {
      const gate = sc.canAdvanceAct(state, curDef);
      if (gate) return { ok: false, msg: typeof gate === 'string' ? gate : '当前时机还不能推进密谋。' };
    }
    runScenarioHook(state, 'actAdvanced', { from: state.act.stage });
    if (state.actAdvanceOverride) {
      const r = state.actAdvanceOverride;
      delete state.actAdvanceOverride;
      return r;
    }
    const chosenResolution = () => {
      let res = curDef.resolution;
      if (curDef.resolutionByFlag) {
        Object.keys(curDef.resolutionByFlag).some((flag) => {
          if (!state.flags[flag]) return false;
          res = curDef.resolutionByFlag[flag];
          return true;
        });
      }
      return res;
    };
    const choiceList = typeof curDef.resolutionChoices === 'function'
      ? curDef.resolutionChoices(state)
      : curDef.resolutionChoices;
    if (curDef.resolution || (choiceList && choiceList.length) || curDef.resolutionByFlag) {
      const r = (sc.resolutions || {})[chosenResolution()];
      state.pendingResolution = {
        id: state.scenario + '-act-resolution',
        title: curDef.resolutionTitle || '密谋完成',
        text: curDef.resolutionText || (r && r.text) || '仪式被打断了。',
        choices: choiceList || [chosenResolution()]
      };
      log(state, '密谋推进：进入结局选择。');
      return { ok: true, state: state };
    }
    let nextStage = state.act.stage + 1;
    while (nextStage <= acts.length && acts[nextStage - 1] && acts[nextStage - 1].skipIfFlag
      && state.flags[acts[nextStage - 1].skipIfFlag]) {
      log(state, '跳过第 ' + nextStage + ' 幕「' + (acts[nextStage - 1].label || acts[nextStage - 1].id) + '」');
      nextStage += 1;
    }
    if (nextStage > acts.length) return { ok: false, msg: '密谋已经推进过了' };
    const nextDef = acts[nextStage - 1] || {};
    const playerCount = playerList(state).length;
    state.act.stage = nextStage;
    let nextLabel = nextDef.label || state.act.label;
    if (nextDef.labelsByFlag) {
      Object.keys(nextDef.labelsByFlag).some((k) => {
        if (!state.flags[k]) return false;
        nextLabel = nextDef.labelsByFlag[k];
        return true;
      });
    }
    state.act.label = nextLabel;
    state.act.clues = (Number(nextDef.clues) || 0) * (nextDef.cluesPerInvestigator ? playerCount : 1);
    state.act.cardId = nextDef.cardId || nextDef.id || state.act.cardId;
    if (nextDef.cardIdsByFlag) {
      Object.keys(nextDef.cardIdsByFlag).some((k) => {
        if (!state.flags[k]) return false;
        state.act.cardId = nextDef.cardIdsByFlag[k];
        return true;
      });
    }
    if (nextDef.textsByFlag) {
      Object.keys(nextDef.textsByFlag).some((k) => {
        if (!state.flags[k]) return false;
        state.act.text = nextDef.textsByFlag[k];
        return true;
      });
    }
    state.act.enter = nextDef.enter || null;
    state.act.enterAll = !!nextDef.enterAll;
    state.act.payAtEnter = !!nextDef.payAtEnter;
    state.act.spendAtEnter = !!nextDef.spendAtEnter;
    state.act.progress = 0;
    state.act.group = !!nextDef.groupClues;
    state.act.groupAt = nextDef.groupAt || null;
    state.act.groupAvoidTrait = nextDef.groupAvoidTrait || null;
    if (sc.boss && (sc.boss.spawnStage == null || sc.boss.spawnStage === nextStage)
      && !(state.enemies || []).some((e) => e.boss)) {
      const boss = makeEnemy(state, sc.boss.key, sc.boss.loc);
      state.locations[sc.boss.loc].revealed = true;
      log(state, '密谋推进：' + sc.boss.spawnText + '（' + boss.name + '）');
    }
    syncActTrack(state);
    runScenarioHook(state, 'actAdvanced', { stage: nextStage });
    runHooks('actAdvanced', state, { stage: nextStage });
    state.flags = state.flags || {};
    state.flags.lastAdvance = { kind: 'act', stage: state.act.stage, round: Number(state.round) || 1 };
    const nextFinalByResolution = !!nextDef.resolution
      || !!(nextDef.resolutionChoices && nextDef.resolutionChoices.length)
      || !!nextDef.resolutionByFlag;
    if (!sc.boss && sc.winOnFinalAct && nextStage >= acts.length && !nextFinalByResolution) {
      endGame(state, 'win', sc.winText || '这一章的目标完成了。');
    }
    return { ok: true, state: state };
  }

  function actObjectiveMet(state, ob) {
    if (!ob) return false;
    const resolveTarget = (id) => (id === 'engine' ? (state.trainOrder || []).slice(-1)[0] : id);
    if (typeof ob === 'function') return !!ob(state);
    if (ob.custom) return !!ob.custom(state);
    if (ob.enter) return livingPlayers(state).some((p) => p.location === resolveTarget(ob.enter));
    if (ob.cluesEmpty) {
      const l = state.locations[resolveTarget(ob.cluesEmpty)];
      return !!l && (Number(l.clues) || 0) <= 0;
    }
    if (ob.flag) return !!state.flags[ob.flag];
    if (ob.allResigned) {
      const alive = (state.players || []).filter((p) => !p.defeated);
      return alive.length > 0 && alive.every((p) => p.resigned);
    }
    return false;
  }

  /* 幕的“目标”条件推进：进入某地点、某地点无线索、某标记达成。
     这是官方幕卡的通用格式，剧本只用写 autoAdvance 声明。 */
  function checkActObjective(state) {
    if (state.phase === 'ended') return false;
    if (state.flags && state.flags.actLocked) return false;
    const sc = SCENARIOS[state.scenario] || {};
    const cur = currentActDefs(state)[state.act.stage - 1] || {};
    if (!actObjectiveMet(state, cur.autoAdvance)) return false;
    const r = advanceActCore(state);
    if (r.ok) log(state, '目标达成：推进密谋。');
    return r.ok;
  }

  // 调查成功后的两种官方标准效果：发现1条线索，或改为揭露1张隐匿迷你卡。
  function resolveInvestigationSuccess(state, inv, loc, exposeInstead) {
    let exposed = false;
    if (exposeInstead) {
      exposed = exposeConcealedMiniAt(state, inv, loc.id, null);
      if (exposed) log(state, '调查成功：改为揭露' + loc.name + '的1张隐匿迷你卡，不发现线索');
    }
    if (!exposed) {
      if (loc.investigateNoClues) {
        log(state, '调查成功：' + loc.name + ' 的特殊效果结算');
      } else if (loc.investigateDoomAsClue && (Number(loc.doom) || 0) > 0) {
        loc.doom -= 1;
        loc.clues = (Number(loc.clues) || 0) + 1;
        log(state, '调查成功：把' + loc.name + '的 1 个毁灭标记翻至线索面');
      } else if ((Number(loc.clues) || 0) > 0) {
        loc.clues -= 1;
        loc._allowInvestigateClue = true;
        gainClues(state, inv, 1, loc);
        loc._allowInvestigateClue = false;
        log(state, '调查成功：在' + loc.name + '发现 1 个线索');
      }
    }
    runScenarioHook(state, 'investigate', { location: loc, success: true, inv: inv, exposed: exposed });
    if (!exposed) runScenarioHook(state, 'discoverClue', { location: loc, inv: inv });
    runHooks('investigate', state, { location: loc, success: true, exposed: exposed });
    checkActObjective(state);
    runScenarioHook(state, 'afterInvestigate', { location: loc, success: true, inv: inv, exposed: exposed });
  }

  /* 行动类型门控：剧本可通过 sc.actionGate(state, inv, action) 返回字符串拒绝本次行动。
     与 moveGate 同样在真正扣行动点之前判定，保证限制真实生效而不只是提示。 */
  function actionGateMessage(state, inv, action) {
    if (!state || !inv || !action) return null;
    if (NON_ACTION_TYPES[action.type]) return null;
    const sc = SCENARIOS[state.scenario] || {};
    if (typeof sc.actionGate !== 'function') return null;
    const gate = sc.actionGate(state, inv, action);
    if (gate === false) return '当前效果限制了这个行动';
    if (typeof gate === 'string' && gate) return gate;
    return null;
  }

  /* 记录行动类型：供剧本读取“上一类型行动”，实现“不能连续同类行动”。 */
  function noteActionType(state, actor, action) {
    if (!actor || !action || NON_ACTION_TYPES[action.type]) return;
    const prevType = actor.lastActionType || null;
    actor.lastActionType = action.type;
    actor.actionTypesThisTurn = (actor.actionTypesThisTurn || []).concat([action.type]).slice(-12);
    if (!actor.actionsTakenThisTurn) actor.actionsTakenThisTurn = 0;
    actor.actionsTakenThisTurn += 1;
    if (state && state.flags) state.flags.lastActionType = action.type;
    /* 供剧本实现「同一阶段内连续两次同类型行动」的强制（如 88048）。 */
    runScenarioHook(state, 'actionPerformed', {
      inv: actor, type: action.type, previous: prevType, consecutive: !!prevType && prevType === action.type
    });
  }

  function act(state, action, pid, rng) {
    const prevActing = ACTING_ACTION;
    ACTING_ACTION = state && action ? { type: action.type, invId: pid || null } : null;
    let res;
    try {
      res = actCore(state, action, pid, rng);
    } finally {
      ACTING_ACTION = prevActing;
    }
    if (res && res.ok && action && !NON_ACTION_TYPES[action.type]) {
      const st = res.state || state;
      const who = st ? ((pid && playerById(st, pid)) || st.inv) : null;
      noteActionType(st, who, action);
    }
    return res;
  }

  function actCore(state, action, pid, rng) {
    if (!state) return { ok: false, msg: '对局数据异常' };
    if (action.type === 'restart') {
      const roster = (action.investigators && action.investigators.length)
        ? action.investigators.slice()
        : [action.investigator || state.inv.id];
      return {
        ok: true,
        state: createInitial([], rng, {
          investigators: roster,
          scenario: action.scenario || state.scenario,
          upgradesById: action.upgradesById || null,
          upgrades: action.upgrades || {},
          decks: action.decks || null,
          traumas: action.traumas || null,
          trauma: action.trauma != null ? action.trauma : state.trauma
        })
      };
    }
    if (state.phase === 'ended' && !(action.type === 'resolve' && state.pendingResolution) && !(action.type === 'closePeek' && state.peekView)) return { ok: false, msg: '这一章已经结束了' };
    const actor = (pid && playerById(state, pid)) || state.inv;
    const choiceOwner = action.type === 'choose' && state.pendingChoice && state.pendingChoice.inv;
    const choiceAny = action.type === 'choose' && state.pendingChoice && state.pendingChoice.anyOwner;
    if (state.phase === 'investigation' && actor !== state.inv && !choiceAny && action.type !== 'closePeek' && !(choiceOwner && choiceOwner === actor.id)) {
      return { ok: false, msg: '现在轮到 ' + state.inv.name + ' 行动' };
    }
    const inv = actor;
    const perilCtx = state.perilContext;
    if (perilCtx && action.type !== 'choose'
      && String(inv.id) !== String(perilCtx.invId)) {
      return { ok: false, msg: '险境：只有抽到该遭遇的调查员可以结算' };
    }
    const forcedFreeTypes = ['choose', 'resolve', 'takeKey', 'giveKey', 'endTurn', 'restart', 'mulligan', 'resign'];
    if (inv.forcedInvestigate && action.type !== 'investigate' && forcedFreeTypes.indexOf(action.type) < 0) {
      return { ok: false, msg: '闹鬼：你本轮的下一个行动必须是调查' };
    }
    const gateMsg = actionGateMessage(state, inv, action);
    if (gateMsg) return { ok: false, msg: gateMsg };
    if (action.type === 'takeKey') {
      const key = (state.keys || []).find((k) => k.key === action.key);
      if (!key) return { ok: false, msg: '没有这把钥匙' };
      if (key.holder) return { ok: false, msg: '这把钥匙已经有人控制' };
      if (key.requiresStory) return { ok: false, msg: '这把钥匙在' + key.requiresStory + '身上，需要通过谈判取得' };
      if (key.enemyId) return { ok: false, msg: '钥匙还在敌人身上' };
      const loc = locationOf(state, inv);
      if (key.location !== loc.id) return { ok: false, msg: '钥匙不在你当前地点' };
      if ((Number(loc.clues) || 0) > 0) return { ok: false, msg: loc.name + '还有线索，暂时不能取走钥匙' };
      key.location = null;
      key.holder = inv.id;
      log(state, inv.name + '取走了' + key.label);
      runScenarioHook(state, 'keyTaken', { key: key, inv: inv });
      return { ok: true, state: state };
    }
    if (action.type === 'giveKey') {
      const key = (state.keys || []).find((k) => k.key === action.key && k.holder === inv.id);
      const to = playerById(state, action.to);
      if (!key || !to || to.id === inv.id || to.location !== inv.location) return { ok: false, msg: '只能把钥匙交给同地点的另一名调查员' };
      key.holder = to.id;
      log(state, inv.name + '把' + key.label + '交给了' + to.name);
      runScenarioHook(state, 'keyGiven', { key: key, inv: to });
      return { ok: true, state: state };
    }
    if (action.type === 'mulligan') {
      if (!inv.mulliganAvailable || state.round !== 1 || state.phase !== 'investigation' || inv.actions !== 3) {
        return { ok: false, msg: '只能在开局第一次行动前重抽起手' };
      }
      inv.deck = shuffle(inv.deck.concat(inv.hand), rng);
      inv.hand = [];
      drawCards(state, inv, 5);
      inv.mulliganAvailable = false;
      state.mulliganAvailable = false;
      log(state, inv.name + ' 重抽起手：换了一组开场手牌');
      return { ok: true, state: state };
    }
    if (ACTION_HANDLERS[action.type]) {
      return ACTION_HANDLERS[action.type](state, action, inv, rng);
    }
    if (action.type === 'closePeek') {
      const v = state.peekView;
      if (!v) return { ok: true, state: state };
      if (v.inv && v.inv !== inv.id) return { ok: false, msg: '这张卡只有 ' + (v.invName || '另一名调查员') + ' 能收起' };
      state.peekView = null;
      return { ok: true, state: state };
    }
    if (action.type === 'choose') {
      const p = state.pendingChoice;
      if (!p) return { ok: false, msg: '现在没有需要选择的事' };
      if (p.inv && p.inv !== inv.id && !p.anyOwner) return { ok: false, msg: '这个选择要由 ' + ((p.invName) || '另一名调查员') + ' 来做' };
      /* 通用多选：pendingChoice.multi = { min, max }，用 choices 数组一次提交。 */
      if (p.multi) {
        let keys = action.choices;
        if (!Array.isArray(keys)) keys = action.choice == null ? [] : (Array.isArray(action.choice) ? action.choice : [action.choice]);
        keys = keys.map((k) => String(k)).filter((k, i, arr) => arr.indexOf(k) === i);
        const valid = new Set((p.options || []).map((o) => String(o.key)));
        if (keys.some((k) => !valid.has(k))) return { ok: false, msg: '选择无效' };
        const min = Number(p.multi.min == null ? 1 : p.multi.min);
        const max = Number(p.multi.max == null ? keys.length : p.multi.max);
        if (keys.length < min || keys.length > max) {
          return { ok: false, msg: '请选择 ' + (min === max ? min : min + '–' + max) + ' 项' };
        }
        state.pendingChoice = null;
        const mctx = { id: p.id, choice: keys, choices: keys, inv: p.inv, invId: p.inv, invName: p.invName, data: p.data || null };
        runScenarioHook(state, 'choiceResolved', mctx);
        runHooks('choiceResolved', state, mctx);
        if (resumeChoiceQueue(state)) return { ok: true, state: state };
        if (state.enemyPhaseHold && !state.pendingChoice && !state.testFlow) {
          state.enemyPhaseHold = false;
          state.enemyCtx = { list: (state.enemies || []).filter((e) => e.health > 0 && !e.bystander), index: 0 };
          continueEnemyPhase(state);
          return { ok: true, state: state };
        }
        if (p.data && p.data.resumeMythos && state.mythosCtx && !state.pendingChoice && !state.testFlow) {
          continueMythos(state, rng || Math.random);
        }
        if (p.data && p.data.holdRoundEnd && state.roundEndHold && !state.pendingChoice && !state.testFlow) {
          continueRoundEnd(state, rng || Math.random);
        }
        resumeEndTurnAfterDelay(state, rng || Math.random);
        return { ok: true, state: state };
      }
      const option = (p.options || []).find((o) => o.key === action.choice);
      const inputChoice = p.data && p.data.input && String(action.choice || '').startsWith(String(p.data.input.key) + ':');
      if (!option && !inputChoice) return { ok: false, msg: '选择无效' };
      if (p.kind === 'triggerOrder') {
        state.pendingChoice = null;
        const tr = resolveTriggerOrder(state, action.choice, inv.id);
        return tr;
      }
      if (p.kind === 'encounterWindow') {
        state.pendingChoice = null;
        resolveEncounterWindow(state, action.choice, inv.id);
        return { ok: true, state: state };
      }
      if (p.kind === 'attackWindow') {
        state.pendingChoice = null;
        resolveAttackWindow(state, action.choice, inv.id);
        return { ok: true, state: state };
      }
      if (p.kind === 'supportAllocation') {
        state.pendingChoice = null;
        resolveSupportAllocation(state, action.choice);
        return { ok: true, state: state };
      }
      if (p.kind === 'damageWindow') {
        state.pendingChoice = null;
        resolveDamageWindow(state, action.choice, inv.id);
        return { ok: true, state: state };
      }
      if (p.kind === 'preTestWindow') {
        state.pendingChoice = null;
        resolvePreTestWindow(state, action.choice, inv.id, rng);
        return { ok: true, state: state };
      }
      if (p.kind === 'testWindow') {
        return resolveTestWindow(state, action.choice, inv.id);
      }
      if (p.kind === 'concealedInvestigate') {
        state.pendingChoice = null;
        const loc = state.locations[(p.data || {}).location];
        if (loc) resolveInvestigationSuccess(state, inv, loc, action.choice === 'expose');
        return { ok: true, state: state };
      }
      if (p.kind === 'patrolChoice') {
        state.pendingChoice = null;
        const patrolEnemy = (state.enemies || []).find((e) => String(e.id) === String((p.data || {}).enemyId));
        const step = action.choice;
        if (patrolEnemy && state.locations[step]) {
          enterEnemyLocation(state, patrolEnemy, step);
          log(state, patrolEnemy.name + ' 巡逻至 ' + ((state.locations[step] || {}).name || step));
          refreshEngagement(state, patrolEnemy);
        }
        if (state.enemyCtx) {
          state.enemyCtx.index = Math.max(Number(state.enemyCtx.index) || 0, Number((p.data || {}).index) || 0) + 1;
          continueEnemyPhase(state);
        }
        return { ok: true, state: state };
      }
      if (p.kind === 'preyChoice') {
        state.pendingChoice = null;
        const preyEnemy = (state.enemies || []).find((e) => String(e.id) === String((p.data || {}).enemyId));
        const prefs = (p.data || {}).ids || [];
        if (preyEnemy && prefs.indexOf(action.choice) >= 0) {
          preyEnemy.engagedWith = [action.choice];
          preyEnemy.engaged = !preyEnemy.massive && !preyEnemy.aloof && !preyEnemy.bystander;
          preyEnemy.preyTied = false;
          const target = playerById(state, action.choice);
          log(state, preyEnemy.name + ' 的猎物：' + (target ? target.name : action.choice));
          applyEngagementTriggers(state, preyEnemy, []);
        }
        return { ok: true, state: state };
      }
      state.pendingChoice = null;
      runScenarioHook(state, 'choiceResolved', { id: p.id, choice: action.choice, inv: p.inv, invId: p.inv, invName: p.invName, data: p.data || null });
      runHooks('choiceResolved', state, { id: p.id, choice: action.choice, inv: p.inv, invId: p.inv, invName: p.invName, data: p.data || null });
      if (resumeChoiceQueue(state)) return { ok: true, state: state };
      if (state.enemyPhaseHold && !state.pendingChoice && !state.testFlow) {
        state.enemyPhaseHold = false;
        state.enemyCtx = { list: (state.enemies || []).filter((e) => e.health > 0 && !e.bystander), index: 0 };
        continueEnemyPhase(state);
        return { ok: true, state: state };
      }
      if (p.data && p.data.resumeMythos && state.mythosCtx && !state.pendingChoice && !state.testFlow) {
        continueMythos(state, rng || Math.random);
      }
      if (p.data && p.data.holdRoundEnd && state.roundEndHold && !state.pendingChoice && !state.testFlow) {
        continueRoundEnd(state, rng || Math.random);
      }
      resumeEndTurnAfterDelay(state, rng || Math.random);
      return { ok: true, state: state };
    }

    if (action.type === 'storyAbility') {
      const sc = SCENARIOS[state.scenario] || {};
      const sa = (state.storyAssets || []).find((x) => x.key === action.key);
      if (!sa) return { ok: false, msg: '没有这个剧情支援' };
      const ab = (typeof sc.storyAbilityFor === 'function') ? sc.storyAbilityFor(state, sa, inv) : null;
      if (!ab) return { ok: false, msg: '这个剧情支援没有可执行的行动' };
      if (typeof ab.can === 'function') {
        const why = ab.can(state, inv, sa);
        if (why) return { ok: false, msg: why };
      }
      const cost = ab.cost == null ? 1 : Math.max(0, Number(ab.cost) || 0);
      if (!spendAction(inv, cost)) return { ok: false, msg: '行动点不够' };
      const result = ab.use(state, inv, sa, rng);
      if (result && result.ok === false) return result;
      log(state, result && result.text ? result.text : (ab.label || '使用剧情支援'));
      return { ok: true, state: state };
    }

    if (action.type === 'locationAbility') {
      const sc = SCENARIOS[state.scenario] || {};
      const loc = locationOf(state, inv);
      if (!loc) return { ok: false, msg: '不在地点上' };
      const list = (typeof sc.locationAbilitiesFor === 'function')
        ? (sc.locationAbilitiesFor(state, loc, inv) || [])
        : [(typeof sc.locationAbilityFor === 'function') ? sc.locationAbilityFor(state, loc, inv) : (sc.locationAbilities || {})[loc.id]];
      const slot = Math.max(0, Number(action.slot) || 0);
      const ab = list[slot];
      if (!ab) return { ok: false, msg: '这个地点没有可用的行动' };
      if (typeof ab.can === 'function') {
        const why = ab.can(state, inv, loc);
        if (why) return { ok: false, msg: why };
      }
      if (ab.oncePerRound) {
        state.flags = state.flags || {};
        const onceKey = 'locAbilityOnce_' + (ab.oncePerRound === true ? (loc.id + '_' + slot) : ab.oncePerRound);
        if (Number(state.flags[onceKey]) === Number(state.round)) return { ok: false, msg: '本回合已经使用过这个行动' };
        state.flags[onceKey] = Number(state.round);
      }
      const abCost = (ab.cost == null ? 1 : Math.max(0, Number(ab.cost) || 0))
        + (typeof sc.locationActionCost === 'function'
          ? Math.max(0, Number(sc.locationActionCost(state, inv, loc, ab)) || 0) : 0);
      if (!spendAction(inv, abCost)) return { ok: false, msg: '行动点不够' };
      /* 有 bold 动作标识（如 Parley / Investigate）的地点能力不触发借机攻击；
         没有 bold 标识的 [action] 能力正常触发。由场景在能力上标 provokesAoO。 */
      if (ab.provokesAoO && attackOfOpportunity(state, inv)) return { ok: true, state: state };
      const result = ab.use(state, inv, loc, rng);
      if (result && result.ok === false) return result;
      log(state, result && result.text ? result.text : (ab.label || '使用地点能力'));
      return { ok: true, state: state };
    }

    if (action.type === 'breakDoor') {
      const loc = locationOf(state, inv);
      if (!loc || !loc.lockedDoor) return { ok: false, msg: '这里没有上锁的门' };
      if (!spendAction(inv, 1)) return { ok: false, msg: '行动点不够' };
      const stat = action.stat === 'agility' ? 'agility' : 'combat';
      return testThen(state, stat, 4, rng, { commit: action.commit }, (ok) => {
      if (ok) {
        delete loc.lockedDoor;
        loc.noInvestigate = false;
        log(state, (stat === 'agility' ? '撬开' : '破开') + loc.name + '的上锁的门');
        runScenarioHook(state, 'doorOpened', { location: loc, inv: inv });
      } else {
        log(state, loc.name + '的上锁的门纹丝不动。');
      }
      return { ok: true, state: state };
      });
    }

    if (action.type === 'actAbility') {
      const sc = SCENARIOS[state.scenario] || {};
      const curDef = currentActDefs(state)[state.act.stage - 1] || {};
      const ab = curDef.action;
      if (!ab) return { ok: false, msg: '这一章没有额外行动' };
      if (typeof ab.can === 'function') {
        const why = ab.can(state, inv, curDef);
        if (why) return { ok: false, msg: why };
      }
      const actCost = ab.cost == null ? 1 : (Number(ab.cost) || 0);
      if (!spendAction(inv, actCost)) return { ok: false, msg: '行动点不够' };
      const result = ab.use ? ab.use(state, inv, curDef, rng) : null;
      if (result && result.ok === false) return result;
      log(state, result && result.text ? result.text : '执行密谋行动');
      return { ok: true, state: state };
    }

    if (action.type === 'actTest') {
      if (state.flags && state.flags.actLocked) return { ok: false, msg: '最终场景只能通过击败乌默尔多斯完成' };
      const sc = SCENARIOS[state.scenario] || SCENARIOS.gathering;
      const curDef = currentActDefs(state)[state.act.stage - 1] || {};
      const spec = curDef.actTest;
      if (!spec) return { ok: false, msg: '这一章没有这样的密谋行动' };
      if (clueLocked(state, inv)) return { ok: false, msg: '与假面猎手交战时不能花费线索' };
      if (!canSpendClues(state, inv)) return { ok: false, msg: '此地点不能花费线索' };
      const clueCost = Number(spec.clueCost) || 0;
      if ((Number(inv.clues) || 0) < clueCost) return { ok: false, msg: '线索不够' };
      if (!spendAction(inv, 1)) return { ok: false, msg: '行动点不够' };
      inv.clues -= clueCost;
      const stat = (spec.stats || ['will']).indexOf(action.stat) >= 0 ? action.stat : (spec.stats || ['will'])[0];
      return testThen(state, stat, Number(spec.difficulty) || 3, rng, { commit: action.commit }, (success) => {
      if (success) {
        state.act.progress = (Number(state.act.progress) || 0) + (Number(spec.perSuccess) || 1);
        log(state, '密谋行动成功：' + (state.act.progress) + ' / ' + state.act.clues);
        if (state.act.progress >= state.act.clues) {
          const r = (sc.resolutions || {})[curDef.resolution];
          if (curDef.resolution && r) {
            state.pendingResolution = {
              id: state.scenario + '-act-resolution',
              title: curDef.resolutionTitle || '密谋完成',
              text: curDef.resolutionText || r.text || '仪式被打断了。',
              choices: [curDef.resolution]
            };
          } else {
            endGame(state, 'win', sc.winText || '这一章的目标完成了。');
          }
        }
      } else {
        log(state, '密谋行动失败：线索已经花掉，但没有进展');
      }
      return { ok: true, state: state };
      });
    }

    if (action.type === 'drawCultist') {
      if (!state.cultistDeck || !state.cultistDeck.length) return { ok: false, msg: '邪教徒牌库已经空了' };
      const sc = SCENARIOS[state.scenario] || {};
      if (!sc.winCultists) return { ok: false, msg: '这一章没有邪教徒牌库' };
      if (clueLocked(state, inv)) return { ok: false, msg: '与假面猎手交战时不能花费线索' };
      const per = Number(sc.cultistCostPerInvestigator) || 2;
      const bag = livingPlayers(state);
      const need = per * bag.length;
      if (bag.reduce((n, p) => n + (Number(p.clues) || 0), 0) < need) {
        return { ok: false, msg: '每名调查员需要 ' + per + ' 个线索（共 ' + need + '）' };
      }
      if (!spendAction(inv, 1)) return { ok: false, msg: '行动点不够' };
      let due = need;
      for (const p of bag) {
        const take = Math.min(due, Number(p.clues) || 0);
        p.clues -= take;
        due -= take;
        if (!due) break;
      }
      const key = state.cultistDeck.shift();
      const def = ENEMIES[key];
      if (!def) return { ok: false, msg: '邪教徒牌数据缺失' };
      const spawn = (def.spawnFromFlag && state.flags && state.flags[def.spawnFromFlag])
        || def.spawn || sc.cultistSpawnFallback || inv.location;
      const e = makeEnemy(state, key, spawn);
      log(state, '邪教徒牌库顶：' + e.name + ' 在' + (state.locations[spawn] ? state.locations[spawn].name : spawn) + '出现');
      if (def.onSpawnText) log(state, def.onSpawnText);
      return { ok: true, state: state };
    }

    if (action.type === 'selectActDeck') {
      if (!state.actDecks || !action.key) return { ok: false, msg: '这一章没有多场景牌库' };
      const target = state.actDecks.find((t) => t.key === action.key);
      if (!target) return { ok: false, msg: '没有这个场景牌库' };
      if (target.done) return { ok: false, msg: '这个场景牌库已经完成' };
      if (state.activeAct !== target.key) {
        const old = state.actDecks.find((t) => t.key === state.activeAct);
        if (old && !old.done) old.act = Object.assign({}, state.act);
        state.activeAct = target.key;
        state.actDefs = target.defs;
        state.act = Object.assign({}, target.act);
        log(state, '转向场景牌库「' + (target.label || target.key) + '」');
      }
      return { ok: true, state: state };
    }

    if (action.type === 'advanceAct') {
      if (state.flags && state.flags.actLocked) return { ok: false, msg: '最终场景只能通过击败乌默尔多斯完成' };
      const sc = SCENARIOS[state.scenario] || SCENARIOS.gathering;
      const acts = currentActDefs(state);
      const curDef = acts[state.act.stage - 1] || {};
      if (curDef.actTest) return { ok: false, msg: '这一章要通过密谋行动推进' };
      if (curDef.requiresFlag && !state.flags[curDef.requiresFlag]) {
        return { ok: false, msg: curDef.requiresText || '还缺少推进条件' };
      }
      if (curDef.manualAdvance === false) {
        return { ok: false, msg: curDef.manualAdvanceText || '这一章只能通过目标推进' };
      }
      const finalByResolution = !!curDef.resolution || (curDef.resolutionChoices && curDef.resolutionChoices.length)
        || !!curDef.resolutionByFlag;
      if (state.act.stage >= acts.length && !finalByResolution && !curDef.autoAdvance) {
        return { ok: false, msg: '密谋已经推进过了' };
      }
      if (curDef.autoAdvance && actObjectiveMet(state, curDef.autoAdvance)) return advanceActCore(state);
      if (curDef.enter) {
        if (curDef.enterAll) {
          const away = livingPlayers(state).filter((p) => !p.resigned && p.location !== curDef.enter);
          if (away.length) {
            return { ok: false, msg: '所有调查员都必须位于' + (state.locations[curDef.enter] ? state.locations[curDef.enter].name : curDef.enter) };
          }
        } else if (inv.location !== curDef.enter) {
          return { ok: false, msg: '必须先进入' + (state.locations[curDef.enter] ? state.locations[curDef.enter].name : curDef.enter) };
        }
        if (curDef.payAtEnter && state.act.clues > 0) {
          const payers = livingPlayers(state).filter((p) => !p.resigned && p.location === curDef.enter);
          if (payers.some((p) => clueLocked(state, p))) return { ok: false, msg: '与假面猎手交战时不能花费线索' };
          const available = payers.reduce((n, p) => n + (Number(p.clues) || 0), 0);
          if (available < state.act.clues) {
            return { ok: false, msg: '这里可花费的线索还不够（需要 ' + state.act.clues + '）' };
          }
          let due = state.act.clues;
          for (const p of payers) {
            const take = Math.min(due, p.clues);
            p.clues -= take;
            due -= take;
            if (!due) break;
          }
        }
      } else if (!curDef.requiresFlag) {
        if (!state.act.clues) {
          if (curDef.autoAdvance) return advanceActCore(state);
          return { ok: false, msg: '这一章靠行动推进密谋' };
        }
        const payers = curDef.groupClues
          ? livingPlayers(state).filter((p) => !curDef.groupAt || (Array.isArray(curDef.groupAt) ? curDef.groupAt.indexOf(p.location) >= 0 : p.location === curDef.groupAt))
            .filter((p) => !curDef.groupAvoidTrait || !new RegExp(curDef.groupAvoidTrait).test(String((state.locations[p.location] || {}).traits || '')))
          : [inv];
        if (payers.some((p) => clueLocked(state, p))) return { ok: false, msg: '与假面猎手交战时不能花费线索' };
        const available = payers.reduce((n, p) => n + (Number(p.clues) || 0), 0);
        if (available < state.act.clues) {
          return { ok: false, msg: curDef.groupClues ? '这一组调查员的线索还不够' : '线索还不够' };
        }
        let due = state.act.clues;
        for (const p of payers) {
          const take = Math.min(due, p.clues);
          p.clues -= take;
          due -= take;
          if (!due) break;
        }
      }
      if (curDef.resolution || curDef.resolutionByFlag) return advanceActCore(state);
      return advanceActCore(state);
    }

    if (action.type === 'hiddenAction') {
      const inv = state.inv;
      if (!inv || inv.defeated) return { ok: false, msg: '没有可行动的调查员' };
      const scHidden = SCENARIOS[state.scenario] || {};
      if (typeof scHidden.hiddenAction !== 'function') return { ok: false, msg: '这一章没有隐藏手牌行动' };
      const hiddenRes = scHidden.hiddenAction(state, inv, action, rng || Math.random);
      return hiddenRes || { ok: true, state: state };
    }

    if (action.type === 'resolveThreat') {
      const inv = state.inv;
      if (!inv || inv.defeated) return { ok: false, msg: '没有可行动的调查员' };
      const idx = (inv.threats || []).findIndex((t) => String(t.id) === String(action.index));
      if (idx < 0) return { ok: false, msg: '没有这个威胁' };
      const threat = inv.threats[idx];
      const scThreat = SCENARIOS[state.scenario] || {};
      if (typeof scThreat.threatAction === 'function') {
        const custom = scThreat.threatAction(state, inv, threat, idx, rng || Math.random);
        if (custom) return custom;
      }
      if (typeof threat.resolve === 'function') {
        const r = threat.resolve(state, inv, threat, rng || Math.random);
        if (r && r.ok === false) return r;
        if (!(r && r.keep) && threat.discardOnResolve !== false) inv.threats.splice(idx, 1);
        return r || { ok: true, state: state };
      }
      if (threat.blockedByYithian && enemiesAt(state, inv.location).some((e) => /异形|Yithian/i.test(String(e.traits || '')))) {
        return { ok: false, msg: '所在地点有异形敌人，不能触发遭遇卡能力' };
      }
      if (threat.type === 'discardHand') {
        const need = Number(threat.count) || 2;
        if (consumeNegatedLoss(state, inv, 'discardCards')) {
          drawCards(state, inv, 1);
          inv.threats.splice(idx, 1);
          log(state, inv.name + ' 忽略弃牌效果并抽取 1 张卡牌。');
          return { ok: true, state: state };
        }
        if ((inv.hand || []).length < need) return { ok: false, msg: '手牌不足 ' + need + ' 张' };
        const r = rng || Math.random;
        for (let k = 0; k < need; k++) {
          const hi = Math.floor(r() * inv.hand.length);
          inv.discard.push(inv.hand.splice(hi, 1)[0]);
        }
        inv.threats.splice(idx, 1);
        log(state, inv.name + ' 弃掉 ' + need + ' 张手牌，弃掉' + (threat.name || '威胁') + '。');
        runScenarioHook(state, 'threatDiscarded', { inv: inv, threat: threat });
        return { ok: true, state: state };
      }
      if (threat.type === 'discardActions') {
        const cost = Number(threat.cost) || 2;
        if (consumeNegatedLoss(state, inv, 'loseActions')) {
          inv.actions = Math.max(0, Number(inv.actions) || 0) + 1;
          inv.threats.splice(idx, 1);
          log(state, inv.name + ' 忽略失去行动的效果并获得 1 个行动。');
          return { ok: true, state: state };
        }
        if (inv.actions < cost) return { ok: false, msg: '行动点不够' };
        inv.actions -= cost;
        inv.threats.splice(idx, 1);
        log(state, inv.name + ' 花费 ' + cost + ' 个行动弃掉了' + (threat.name || '威胁') + '。');
        runScenarioHook(state, 'threatDiscarded', { inv: inv, threat: threat });
        return { ok: true, state: state };
      }
      if (threat.testStat || threat.testStats) {
        const cost = Number(threat.cost) || 1;
        if (inv.actions < cost) return { ok: false, msg: '行动点不够' };
        inv.actions -= cost;
        const diff = (Number(threat.testDifficulty) || 2)
          + (threat.testPerVengeance ? (Number(state.vengeance) || 0) : 0);
        const picks = (threat.testStats || [threat.testStat]).map((s) => ({ stat: s, value: totalStat(state, inv, s) }));
        const pick = picks.sort((a, b) => b.value - a.value)[0];
        return testThen(state, pick.stat, diff, rng, { inv: inv }, (success) => {
        if (!success) {
          log(state, inv.name + ' 摆脱' + (threat.name || '威胁') + '失败。');
          if (threat.failLoseAction) {
            inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
            log(state, '恐惧冻结：失去 1 个行动。');
          }
          return { ok: true, state: state };
        }
        inv.threats.splice(idx, 1);
        if (threat.maxHealthPenalty) inv.maxHealth = Math.min(inv.maxHealthBase || 99, inv.maxHealth + Number(threat.maxHealthPenalty));
        if (threat.combatPenalty) inv.combatPenalty = Math.max(0, (Number(inv.combatPenalty) || 0) - Number(threat.combatPenalty));
        if (threat.clearEntombed) inv.entombed = false;
        if (threat.clearNoDraw) inv.noDrawActions = false;
        log(state, inv.name + ' 摆脱了' + (threat.name || '威胁') + '。');
        runScenarioHook(state, 'threatDiscarded', { inv: inv, threat: threat });
        return { ok: true, state: state };
        });
      }
      if (threat.cardId !== '01182') return { ok: false, msg: '这个威胁没有可执行的检定' };
      if (inv.actions < 1) return { ok: false, msg: '没有行动点' };
      inv.actions -= 1;
      return testThen(state, 'will', 3, rng, { inv: inv }, (success) => {
      if (!success) {
        log(state, inv.name + ' 摆脱拉莱耶之梦失败。');
        return { ok: true, state: state };
      }
      inv.threats.splice(idx, 1);
      inv.willPenalty = Math.max(0, (Number(inv.willPenalty) || 0) - (threat.willPenalty || 1));
      inv.sanityPenalty = Math.max(0, (Number(inv.sanityPenalty) || 0) - (threat.sanityPenalty || 1));
      log(state, inv.name + ' 摆脱了拉莱耶之梦，威胁区清空。');
      return { ok: true, state: state };
      });
    }

    if (action.type === 'resolve') {
      const p = state.pendingResolution;
      if (!p) return { ok: false, msg: '现在没有需要选择的结局' };
      const sc = SCENARIOS[state.scenario] || {};
      const r = (sc.resolutions || {})[action.choice];
      if (!r) return { ok: false, msg: '结局选项无效' };
      state.pendingResolution = null;
      if (r.flags) Object.assign(state.flags, r.flags);
      if (typeof r.apply === 'function') r.apply(state, { bearer: action.bearer || null });
      if (r.defeatNonResigned) {
        (state.players || []).forEach((p) => {
          if (!p.resigned) {
            p.defeated = true;
            p.defeatReason = r.defeatReason || '被击败';
            log(state, '结局：' + p.name + ' 未能撤退，被击败。');
          }
        });
      }
      if (r.defeatSurvivors) {
        (state.players || []).forEach((p) => {
          if (!p.defeated) {
            p.defeated = true;
            p.defeatReason = r.defeatReason || '被击败';
            log(state, '结局：' + p.name + ' 被击败。');
          }
        });
      }
      const applyTrauma = (targets) => {
        targets.forEach((p) => {
          p.trauma.physical += Number(r.trauma.physical) || 0;
          p.trauma.mental += Number(r.trauma.mental) || 0;
        });
        log(state, '结局创伤：每人 ' + (Number(r.trauma.physical) || 0) + ' 肉体 / ' + (Number(r.trauma.mental) || 0) + ' 精神。');
      };
      if (r.trauma) {
        const targets = r.traumaNonResigned
          ? (state.players || []).filter((p) => !p.resigned)
          : (state.players || []);
        applyTrauma(targets);
      }
      if (r.traumaLeader) {
        const leader = (state.players || [])[0];
        if (leader) {
          leader.trauma.physical += Number(r.traumaLeader.physical) || 0;
          leader.trauma.mental += Number(r.traumaLeader.mental) || 0;
          log(state, '结局创伤：队长 ' + leader.name + ' 承受 '
            + (Number(r.traumaLeader.physical) || 0) + ' 肉体 / '
            + (Number(r.traumaLeader.mental) || 0) + ' 精神。');
        }
      }
      if (r.xpLeader) {
        const leader = (state.players || [])[0];
        if (leader) {
          state.xpAwardOverride = (Number(state.xpAwardOverride) || 0) + (Number(r.xpLeader) || 0);
          log(state, '结局奖励：队长 ' + leader.name + ' 获得 ' + (Number(r.xpLeader) || 0) + ' 点经验。');
        }
      }
      if (r.xpBonus) {
        state.xpAwardOverride = (Number(state.xpAwardOverride) || 0) + (Number(r.xpBonus) || 0);
        log(state, '结局奖励：本章额外获得 ' + (Number(r.xpBonus) || 0) + ' 点经验。');
      }
      if (r.madnessWeakness) {
        const pool = Object.keys(CARDS).filter((id) => {
          const c = CARDS[id] || {};
          return /weakness/i.test(String(c.subtype || '')) && /疯狂/.test(String(c.traits || ''));
        });
        const weakId = pool.length ? pool[Math.floor((rng ? rng() : Math.random()) * pool.length)] : null;
        state.flags.madnessWeaknessPending = false;
        if (weakId) {
          (state.players || []).forEach((p) => {
            p.deck.push(weakId);
            p.deck = shuffle(p.deck, rng);
          });
          log(state, '结局惩罚：每人获得一张疯狂弱点「' + CARDS[weakId].name + '」。');
          state.flags.madnessWeaknessAdded = true;
        } else {
          log(state, '结局惩罚：卡池中没有疯狂弱点可加入。');
          state.flags.madnessWeaknessPending = true;
        }      }
      endGame(state, r.result || 'win', r.text || sc.winText || '本章结束。');
      if (state.resolution) state.resolution.key = action.choice || null;
      return { ok: true, state: state };
    }

    if (action.type === 'investigatorAbility') {
      if (inv.ability === 'rolandP') {
        if (inv.flags && inv.flags.rolandFlipUsed) return { ok: false, msg: '本场游戏已经翻过一张指令' };
        const active = (inv.assetInstances || []).filter((a) => ['90025', '90026', '90027', '90028', '90029'].indexOf(String(a.id)) >= 0 && !a.faceDown);
        if (!active.length) return { ok: false, msg: '没有可翻面的指令' };
        state.pendingChoice = {
          id: 'rolandFlip', kind: 'rolandFlip', inv: inv.id, invName: inv.name,
          q: '选择一张指令翻至反面（忽略其永久关键词）。每场游戏仅限一次。',
          options: active.map((a) => ({ key: String(a.id), label: (CARDS[a.id] || {}).subname || a.id }))
        };
        return { ok: true, state: state };
      }
      if (inv.ability !== 'skidsParallel') return { ok: false, msg: '这名调查员没有可主动使用的能力' };
      if (inv.flags && inv.flags.skidsBetRound === state.round) return { ok: false, msg: '本回合已经下过注了' };
      const max = Math.min(3, Number(inv.resources) || 0);
      if (max < 1) return { ok: false, msg: '至少需要 1 点资源才能下注' };
      const options = [];
      for (let n = 1; n <= max; n++) options.push({ key: String(n), label: '下注 ' + n + ' 资源（难度 ' + n + '）' });
      state.pendingChoice = {
        id: 'skidsBet', kind: 'skidsBet', inv: inv.id, invName: inv.name,
        q: '花费多少资源下注？基础技能 3，难度等于花费的资源数；成功则获得双倍花费的资源。',
        options: options
      };
      return { ok: true, state: state };
    }

    if (action.type === 'agendaFast' || action.type === 'agendaRemoveDoom') {
      const scAgenda = SCENARIOS[state.scenario] || {};
      const fn = action.type === 'agendaFast' ? scAgenda.agendaFast : scAgenda.agendaRemoveDoom;
      if (typeof fn !== 'function') return { ok: false, msg: '这一章没有可用的议程能力' };
      const res = fn(state, inv, action.side);
      return res && typeof res === 'object' ? res : { ok: true, state: state };
    }

    if (action.type === 'resign') {
      const sc = SCENARIOS[state.scenario] || {};
      if (state.scenario !== 'midnight' && !sc.canResign) return { ok: false, msg: '这一章不能撤退' };
      if (Array.isArray(sc.resignAt) && sc.resignAt.indexOf(inv.location) < 0) {
        return { ok: false, msg: '这里不能撤退' };
      }
      if (typeof sc.resignGuard === 'function' && !sc.resignGuard(state, inv)) {
        return { ok: false, msg: sc.resignGuardText || '现在还不能撤退' };
      }
      if (sc.resignMark) {
        inv.resigned = true;
        log(state, inv.name + ' 从' + (state.locations[inv.location] ? state.locations[inv.location].name : '地点') + '撤退');
        runScenarioHook(state, 'investigatorResigned', { inv: inv });
        checkActObjective(state);
        const still = livingPlayers(state).filter((p) => !p.resigned);
        if (!still.length && sc.resignResolution) {
          const rr = typeof sc.resignResolution === 'function' ? sc.resignResolution(state, inv) : sc.resignResolution;
          if (rr) {
            const r = (sc.resolutions || {})[rr] || {};
            const outcome = r.result || 'resign';
            state.resolution = { key: rr, result: outcome, text: r.text || '你撤退了。' };
            endGame(state, outcome, r.text || '你撤退了。');
            state.resolution.key = rr;
          }
        }
        return { ok: true, state: state };
      }
      const rr = typeof sc.resignResolution === 'function'
        ? sc.resignResolution(state, inv)
        : sc.resignResolution;
      if (rr) {
        const r = (sc.resolutions || {})[rr] || {};
        const outcome = r.result || 'resign';
        state.resolution = { key: rr, result: outcome, text: r.text || '你撤退了。' };
        endGame(state, outcome, r.text || '你撤退了。');
        state.resolution.key = rr;
        return { ok: true, state: state };
      }
      const found = state.cultistsFound || 0;
      const text = typeof sc.resignText === 'function'
        ? sc.resignText(state)
        : (found === 0
          ? '你撤出了阿卡姆。仪式还在继续，钟声在雾里越敲越近。'
          : '你在午夜前撤出了阿卡姆，带走了 ' + found + ' 名邪教徒的战果。仪式还在继续。');
      endGame(state, 'resign', text);
      return { ok: true, state: state };
    }

    if (action.type === 'interrogate') {
      const p = state.pendingInterrogation;
      if (!p) return { ok: false, msg: '现在没有可以审问的人' };
      const choice = action.choice;
      if (choice === 'ritual') {
        state.agenda.doom = Math.max(0, state.agenda.doom - 1);
        log(state, '审问' + p.name + '：问出了仪式的下一步，议程 doom −1');
      } else if (choice === 'lair') {
        inv.clues += 2;
        log(state, '审问' + p.name + '：问出了据点位置，获得 2 个线索');
      } else if (choice === 'bribe') {
        if (canGainResources(state, inv)) inv.resources += 2;
        healInvestigator(state, inv, 'horror', 1);
        log(state, '审问' + p.name + '：拿到了钱和一句实话，资源 +2，恐惧 −1');
      } else {
        return { ok: false, msg: '审问方式不对' };
      }
      state.pendingInterrogation = null;
      return { ok: true, state: state };
    }

    if (action.type === 'breakSigil') {
      if (state.scenario !== 'abyss') return { ok: false, msg: '这一章没有仪式节点' };
      if (state.act.stage !== 1) return { ok: false, msg: '节点已经全部熄灭了' };
      const loc = state.locations[action.at];
      if (!loc || !loc.sigil || loc.id !== inv.location) return { ok: false, msg: '这里没有能熄灭的节点' };
      if (!spendAction(inv, 1)) return { ok: false, msg: '行动点不够' };
      return testThen(state, 'will', 4, rng, { commit: action.commit }, (success) => {
      if (success) {
        loc.sigil = false;
        state.sigilsLeft = Math.max(0, (state.sigilsLeft || 0) - 1);
        log(state, '熄灭了' + loc.name + '的仪式节点，还剩 ' + state.sigilsLeft + ' 座');
        if (state.sigilsLeft <= 0) advanceAbyssAct(state);
      } else {
        log(state, '仪式节点抗拒你的意志，你受到 1 点恐惧');
        takeHorror(state, inv, 1);
      }
      return { ok: true, state: state };
      });
    }

    if (state.phase !== 'investigation') return { ok: false, msg: '现在不是你的行动阶段' };
    if (!inv.actions && action.type !== 'endTurn') return { ok: false, msg: '行动点用完了，结束回合吧' };

    if (action.type === 'move') {
      const cur = locationOf(state, inv);
      let connected = cur.links.indexOf(action.to) >= 0;
      if (!connected) {
        const moveCtx = { from: cur.id, to: action.to, inv: inv, allowed: false };
        runHooks('movementConnection', state, moveCtx);
        connected = !!moveCtx.allowed;
      }
      if (!connected) return { ok: false, msg: '这里走不过去' };
      const toLoc = state.locations[action.to];
      if (inv.entombed) return { ok: false, msg: '你被半身入土困住，不能移动' };
      if (cur.noLeave) return { ok: false, msg: '你现在不能离开' + cur.name };
      if (toLoc.inPlay === false) return { ok: false, msg: toLoc.name + '还没进入游戏' };
      if (toLoc.sealed) return { ok: false, msg: toLoc.name + '现在进不去' };
      if (toLoc.enterAnyKey && !(state.keys || []).some((k) => k.holder === inv.id)) {
        return { ok: false, msg: '进入' + toLoc.name + '需要先取得至少 1 把钥匙' };
      }
      if (toLoc.enterKey && !(state.keys || []).some((k) => k.holder === inv.id && k.key === toLoc.enterKey)) {
        const kd = (state.keys || []).find((k) => k.key === toLoc.enterKey) || {};
        return { ok: false, msg: '进入' + toLoc.name + '需要' + (kd.label || '对应的钥匙') };
      }
      if (toLoc.enterMinClues && (Number(inv.clues) || 0) < Number(toLoc.enterMinClues)) {
        return { ok: false, msg: '进入' + toLoc.name + '至少需要 ' + toLoc.enterMinClues + ' 个线索' };
      }
      const personalEnter2 = Number(toLoc.enterCostPersonalClues || 0);
      if (personalEnter2 > 0 && (!toLoc.enterCostFrom || toLoc.enterCostFrom.indexOf(cur.id) >= 0)) {
        if ((Number(inv.clues) || 0) < personalEnter2) {
          return { ok: false, msg: '进入' + toLoc.name + '需要你花费 ' + personalEnter2 + ' 个线索' };
        }
        inv.clues -= personalEnter2;
        log(state, inv.name + ' 花费 ' + personalEnter2 + ' 个线索进入' + toLoc.name);
      }
      const enterNeed2 = toLoc.enterCostGroupClues
        ? Number(toLoc.enterCostGroupClues)
        : Number(toLoc.enterCostClues || 0) * Math.max(1, livingPlayers(state).length);
      if (enterNeed2 > 0 && (!toLoc.enterCostFrom || toLoc.enterCostFrom.indexOf(cur.id) >= 0)) {
        const here = livingPlayers(state).filter((p) => p.location === cur.id);
        const need = enterNeed2;
        const sum = here.reduce((n, p) => n + (Number(p.clues) || 0), 0);
        if (sum < need) return { ok: false, msg: '进入' + toLoc.name + '需要共同花费 ' + need + ' 个线索' };
        let due = need;
        here.forEach((p) => {
          const take = Math.min(due, Number(p.clues) || 0);
          p.clues -= take;
          due -= take;
        });
        log(state, '共同花费 ' + need + ' 个线索进入' + toLoc.name);
      }
      if (toLoc.exclusive && livingPlayers(state).some((p) => p.id !== inv.id && p.location === toLoc.id)) {
        return { ok: false, msg: toLoc.name + '里已经有别的调查员了' };
      }
      if (toLoc.clearLeft) {        const left = (state.trainOrder || []).indexOf(toLoc.id) > 0
          ? state.locations[state.trainOrder[(state.trainOrder || []).indexOf(toLoc.id) - 1]]
          : null;
        if (left && (Number(left.clues) || 0) > 0) {
          return { ok: false, msg: '左边车厢（' + left.name + '）还有线索，过不去' };
        }
      }
      if (toLoc.lockedBy && !state.flags[toLoc.lockedBy]) return { ok: false, msg: toLoc.name + '的门锁着，需要先找到钥匙' };
      if (toLoc.noEnter) return { ok: false, msg: '不能进入' + toLoc.name };
      if (cur.noLeave || cur.noEnterLeave) return { ok: false, msg: '不能离开' + cur.name };
      const scMove = SCENARIOS[state.scenario] || {};
      if (scMove.hooks && typeof scMove.hooks.moveAllowed === 'function'
        && scMove.hooks.moveAllowed(state, inv, cur, toLoc) === false) {
        return { ok: false, msg: '现在不能进入' + toLoc.name };
      }
      if (scMove.hooks && typeof scMove.hooks.preMove === 'function') {
        const pre = scMove.hooks.preMove(state, inv, cur, toLoc);
        if (pre && pre.block) return pre.handled ? { ok: true, state: state } : { ok: false, msg: pre.msg || '先完成移动检定' };
      }
      const held = enemiesAt(state, inv.location)
        .filter((e) => e.holdMove && e.engagedWith && e.engagedWith.indexOf(inv.id) >= 0);
      if (held.length) return { ok: false, msg: '与' + held[0].name + '交战时不能移动' };
      runScenarioHook(state, 'leaveLocation', { from: cur, to: toLoc, location: cur, inv: inv });
      if (inv.moveLock && inv.moveLock.loc === inv.location && inv.moveLock.round === state.round) {
        return { ok: false, msg: '本轮不能离开' + (state.locations[inv.location] ? state.locations[inv.location].name : '这里') };
      }
      const scMoveLimit = (typeof scMove.moveLimit === 'function') ? Number(scMove.moveLimit(state, inv) || 0) : 0;
      const maxMove = Math.min(
        inv.maxMovesPerRound ? Number(inv.maxMovesPerRound) : Infinity,
        scMoveLimit > 0 ? scMoveLimit : Infinity
      );
      if (maxMove !== Infinity && (Number(inv.movesThisRound) || 0) >= maxMove) {
        return { ok: false, msg: '你每轮不能移动超过 ' + maxMove + ' 次' };
      }
      const moveExtra = (typeof scMove.moveActionCost === 'function')
        ? Math.max(0, Number(scMove.moveActionCost(state, inv, cur, toLoc)) || 0)
        : 0;
      const moveCardExtra = typeof scMove.actionCost === 'function'
        ? Math.max(0, Number(scMove.actionCost(state, inv, 'move')) || 0)
        : 0;
      const frozMove = frozenExtra(state, inv, 'move');
      if (!spendAction(inv, 1 + moveExtra + moveCardExtra + frozMove)) return { ok: false, msg: '行动点不够' };
      if (frozMove) markFrozen(state, inv, 'move');
      if (typeof scMove.actionCostPaid === 'function') scMove.actionCostPaid(state, inv, 'move');
      inv.movesThisRound = (Number(inv.movesThisRound) || 0) + 1;
      const finishMove = () => {
        if (attackOfOpportunity(state)) return { ok: true, state: state };
        const wasRevealed = !!state.locations[action.to].revealed;
        const fromId = inv.location;
        const following = (state.enemies || []).filter((e) => e && !e.massive && e.location === fromId
          && (e.engagedWith || []).indexOf(inv.id) >= 0);
        inv.location = action.to;
        inv.movedThisTurn = true;
        (state.storyAssets || []).forEach((sa) => { if (sa.controller === inv.id) sa.location = action.to; });
        state.locations[action.to].revealed = true;
        (state.enemies || []).forEach((e) => {
          if (following.indexOf(e) >= 0) {
            e.location = action.to;
            e.engaged = true;
            e.engagedWith = [inv.id];
            inv.engagedWith = inv.engagedWith || [];
            if (inv.engagedWith.indexOf(e.id) < 0) inv.engagedWith.push(e.id);
          } else {
            refreshEngagement(state, e);
          }
        });
        log(state, '移动到' + state.locations[action.to].name);
        const engaged = enemiesAt(state, inv.location).filter((e) => e.engaged);
        if (engaged.length) log(state, '进入' + state.locations[action.to].name + '：' + engaged.map((e) => e.name).join('、') + ' 与你交战');
        runScenarioHook(state, 'enterLocation', { from: cur, to: toLoc, location: toLoc, inv: inv, wasRevealed: wasRevealed });
        runHooks('enterLocation', state, { from: cur, to: toLoc, location: toLoc, inv: inv, wasRevealed: wasRevealed });
        checkActObjective(state);
        return { ok: true, state: state };
      };
      const pre = cur.preMoveTest;
      if (pre && (!pre.onlyUnrevealed || !toLoc.revealed)) {
        return testThen(state, pre.stat || 'agi', Number(pre.difficulty) || 3, rng, { inv: inv }, (success) => {
          if (!success) {
            if (pre.damage) takeDamage(state, inv, Number(pre.damage) || 0);
            if (pre.onFail && typeof window.ArkhamEngine.runOps === 'function') {
              window.ArkhamEngine.runOps(state, inv, pre.onFail, { location: cur });
            }
            inv.actions = (Number(inv.actions) || 0) + 1;
            log(state, cur.name + '：移动检定失败，本次移动取消。');
            return { ok: false, msg: '移动检定失败，本次移动取消' };
          }
          return finishMove();
        });
      }
      return finishMove();
    }

    if (action.type === 'investigate') {
      const loc = locationOf(state, inv);
      if (clueLocked(state, inv)) return { ok: false, msg: '与假面猎手交战时不能发现线索' };
      if (loc.noInvestigate) return { ok: false, msg: loc.name + '不能被调查' };
      if (loc.noInvestigateIfEnemy && enemiesAt(state, loc.id).some((e) => e.key === loc.noInvestigateIfEnemy)) {
        return { ok: false, msg: loc.name + '里的' + (ENEMIES[loc.noInvestigateIfEnemy] ? ENEMIES[loc.noInvestigateIfEnemy].name : '敌人') + '让你无法调查' };
      }
      const scInv = SCENARIOS[state.scenario] || {};
      if (typeof scInv.investigateBlocked === 'function') {
        const why = scInv.investigateBlocked(state, inv, loc);
        if (why) return { ok: false, msg: why };
      }
      if (loc.investigateUnless) {
        const u = loc.investigateUnless;
        if (u.resourcesAtLeast != null && (Number(inv.resources) || 0) < Number(u.resourcesAtLeast)) {
          return { ok: false, msg: '你的资源不多于 ' + (Number(u.resourcesAtLeast) - 1) + ' 时不能调查' + loc.name };
        }
        if (u.handAtLeast != null && inv.hand.length < Number(u.handAtLeast)) {
          return { ok: false, msg: '你的手牌不多于 ' + (Number(u.handAtLeast) - 1) + ' 时不能调查' + loc.name };
        }
      }
      if (loc.clues <= 0 && !loc.investigateNoClues && !(loc.investigateDoomAsClue && (Number(loc.doom) || 0) > 0)
        && !concealedMiniOptionsAt(state, loc.id).length) return { ok: false, msg: '这里没有线索可查了' };
      const baseInvestigateCost = Number(loc.investigateCost) || 1;
      const cost = (inv.ability === 'scholar' && !state.flags.scholarUsed ? Math.max(0, baseInvestigateCost - 1) : baseInvestigateCost);
      if (!spendAction(inv, cost)) return { ok: false, msg: '行动点不够' };
      if (cost === 0) state.flags.scholarUsed = true;
      if (typeof scInv.investigateExtraCost === 'function') {
        const extra = scInv.investigateExtraCost(state, inv, loc, { commit: action.commit || [] });
        if (extra && extra.options && extra.options.length) {
          state.pendingChoice = {
            id: extra.id || 'investigate-extra-cost',
            inv: inv.id, invName: inv.name,
            q: extra.q || '选择额外费用',
            options: extra.options,
            data: Object.assign({ continuation: 'investigate', location: loc.id, commit: action.commit || [] }, extra.data || {})
          };
          return { ok: true, state: state };
        }
      }
      if (inv.forcedInvestigate) {
        inv.forcedInvestigate = false;
        log(state, '闹鬼：调查行动完成，强制调查解除。');
      }
      inv.handSlotPenalty = Number(loc.handSlotPenalty) || 0;
      const shroud = (Number(loc.shroud) || 0)
        + (Number(loc.shroudPerVengeance) || 0) * (Number(state.vengeance) || 0)
        + (Number(loc.shroudPerDoom) || 0) * (Number(loc.doom) || 0);
      const finalShroud = (typeof scInv.shroudModifier === 'function')
        ? Number(scInv.shroudModifier(state, inv, loc, shroud))
        : shroud;
      const investigateBonus = (typeof scInv.investigateBonus === 'function')
        ? Number(scInv.investigateBonus(state, inv, loc)) || 0
        : 0;
      return testThen(state, loc.investigateStat || 'int', finalShroud, rng, { commit: action.commit, bonus: investigateBonus, investigate: true }, (investigated) => {
      inv.handSlotPenalty = 0;
      if (investigated) {
        const concealedMinis = concealedMiniOptionsAt(state, loc.id);
        const canDiscoverClue = !loc.investigateNoClues
          && ((Number(loc.clues) || 0) > 0 || (loc.investigateDoomAsClue && (Number(loc.doom) || 0) > 0));
        if (concealedMinis.length && canDiscoverClue) {
          state.pendingChoice = {
            id: 'concealedInvestigate', kind: 'concealedInvestigate',
            inv: inv.id, invName: inv.name,
            title: '调查成功',
            text: loc.name + '有隐匿迷你卡。请选择：发现1条线索，或改为揭露1张隐匿迷你卡。',
            data: { location: loc.id },
            options: [
              { key: 'clue', label: '发现1条线索' },
              { key: 'expose', label: '改为揭露1张隐匿迷你卡' }
            ]
          };
          return { ok: true, state: state };
        }
        resolveInvestigationSuccess(state, inv, loc, concealedMinis.length > 0);
      } else {
        log(state, '调查失败：' + loc.name + ' 没有给出答案');
        runScenarioHook(state, 'investigate', { location: loc, success: false, inv: inv });
        runHooks('investigate', state, { location: loc, success: false, inv: inv });
      }
      return { ok: true, state: state };
      });
    }

    if (action.type === 'explore') {
      const cur0 = locationOf(state, inv);
      if (cur0 && (cur0.noLeave || cur0.noEnterLeave)) return { ok: false, msg: cur0.name + '：你无法离开这里' };
      if (cur0 && (cur0.noExplore || cur0.overgrowth)) return { ok: false, msg: cur0.name + ' 上不能探索' };
      const scExplore = SCENARIOS[state.scenario] || {};
      const exploreGate = typeof scExplore.exploreGate === 'function'
        ? scExplore.exploreGate
        : (scExplore.hooks && scExplore.hooks.exploreGate);
      if (typeof exploreGate === 'function') {
        const why = exploreGate(state, inv, cur0);
        if (why) return { ok: false, msg: why };
      }
      const extraExplore = typeof scExplore.exploreCost === 'function'
        ? Math.max(0, Number(scExplore.exploreCost(state, inv, cur0) || 0))
        : 0;
      if (!spendAction(inv, 1 + extraExplore)) return { ok: false, msg: '行动点不够' };
      if (extraExplore) log(state, cur0.name + '：没有双筒望远镜，探索额外花费 ' + extraExplore + ' 个行动。');
      const cur = locationOf(state, inv);
      const deck = state.explorationDeck || [];
      const aside = [];
      const asList = (v) => (Array.isArray(v) ? v : (v == null ? [] : [v]));
      const connects = (from, to) => {
        if (!from || !to) return false;
        const scObj = SCENARIOS[state.scenario];
        const scConn = scObj && (scObj.exploreConnects || (scObj.hooks && scObj.hooks.exploreConnects));
        if (typeof scConn === 'function') {
          const r = scConn(state, from, to);
          if (r != null) return !!r;
        }
        const a = asList(from.connectionSymbols);
        const b = asList(to.multiSymbols);
        if (from.multiSymbols && b.length) return a.some((s) => b.indexOf(s) >= 0);
        return !!(to.symbol && a.indexOf(to.symbol) >= 0);
      };
      let placed = null;
      let treachery = null;
      while (deck.length) {
        const entry = deck.shift();
        if (!entry) continue;
        if (entry.kind === 'treachery' || entry.kind === 'enemy') { treachery = entry; break; }
        const loc = state.locations[entry.id || entry];
        if (!loc) continue;
        if (!connects(cur, loc)) { aside.push({ kind: 'location', id: loc.id }); log(state, loc.name + ' 与当前地点不相连，暂放一边'); continue; }
        placed = loc;
        break;
      }
      state.explorationSetAside = aside.concat(state.explorationSetAside || []);
      if (placed) {
        placed.inPlay = true;
        placed.revealed = true;
        Object.keys(state.locations).forEach((id) => {
          const other = state.locations[id];
          if (other.id === placed.id || other.inPlay === false) return;
          if (!connects(other, placed)) return;
          other.links = other.links || [];
          placed.links = placed.links || [];
          if (other.links.indexOf(placed.id) < 0) other.links.push(placed.id);
          if (placed.links.indexOf(other.id) < 0) placed.links.push(other.id);
        });
        if (placed.links.indexOf(cur.id) < 0) placed.links.push(cur.id);
        if (cur.links.indexOf(placed.id) < 0) cur.links.push(placed.id);
        if (!placed.clues && Number(placed.clueValue || placed.clues0) > 0) placed.clues = Number(placed.clueValue || placed.clues0);
        inv.location = placed.id;
        inv.exploredThisTurn = true;
        log(state, '探索成功：' + placed.name + ' 进入游戏，你移动到该地点');
        runScenarioHook(state, 'explore', { inv: inv, location: placed, success: true, from: cur && cur.id, to: placed.id });
        runHooks('explore', state, { inv: inv, location: placed, success: true });
        const back = (state.explorationSetAside || []).filter((x) => x.kind === 'location');
        state.explorationSetAside = [];
        back.forEach((x) => deck.push(x));
        shuffle(deck, rng);
        return { ok: true, state: state };
      }
      if (treachery) {
        const def = (SCENARIOS[state.scenario].encounters || []).find((c) => (c.key || c.id) === treachery.key) || {};
        state.encounterCurrent = { key: treachery.key, name: def.name || treachery.key };
        state.encounter.discard.push(state.encounterCurrent);
        log(state, (treachery.kind === 'enemy' ? '探索抽到敌人：' : '探索抽到诡计：') + (def.name || treachery.key));
        state.explorationDraw = true;
        if (treachery.kind === 'enemy' && def) spawnEncounter(state, def, rng, inv);
        else if (def.effect && ENCOUNTER_EFFECTS[def.effect]) ENCOUNTER_EFFECTS[def.effect](state, state.encounterCurrent, rng, inv);
        else if (def.ops) E.runOps(state, inv, def.ops, { location: cur, explore: true });
        state.explorationDraw = false;
        runScenarioHook(state, 'explore', { inv: inv, location: cur, success: false, treachery: treachery.key, from: cur && cur.id });
        runHooks('explore', state, { inv: inv, location: cur, success: false, treachery: treachery.key });
        const back = (state.explorationSetAside || []).filter((x) => x.kind === 'location');
        state.explorationSetAside = [];
        back.forEach((x) => deck.push(x));
        shuffle(deck, rng);
        return { ok: true, state: state };
      }
      const back = (state.explorationSetAside || []).filter((x) => x.kind === 'location');
      state.explorationSetAside = [];
      back.forEach((x) => deck.push(x));
      shuffle(deck, rng);
      return { ok: false, msg: '探索牌库空了，探索失败' };
    }

    if (action.type === 'enemyAbility') {
      const e = (state.enemies || []).find((x) => x.id === action.enemy && x.health > 0);
      if (!e || (!e.anywhereAbility && e.location !== inv.location)) return { ok: false, msg: '这里没有这个敌人' };
      if (!e.actionAbility) return { ok: false, msg: '这个敌人没有行动能力' };
      if (e.actionAbilityDisabled) return { ok: false, msg: e.name + ' 现在不能使用这个行动能力' };
      if (typeof e.actionAbility.canUse === 'function' && !e.actionAbility.canUse(state, inv, e)) {
        return { ok: false, msg: e.actionAbility.disabledText || '现在不能使用这个行动能力' };
      }
      if (e.actionAbility.type === 'bribeBouncer' && (Number(inv.resources) || 0) < 3) {
        return { ok: false, msg: '需要 3 资源才能谈判' };
      }
      const eabCost = e.actionAbility.cost == null ? 1 : Math.max(0, Number(e.actionAbility.cost) || 0);
      if (!spendAction(inv, eabCost)) return { ok: false, msg: '行动点不够' };
      const ab = e.actionAbility;
      if (typeof ab.custom === 'function') return ab.custom(state, inv, e, action, rng);
      if (ab.type === 'bribeBouncer') {
        inv.resources = (Number(inv.resources) || 0) - 3;
        log(state, inv.name + ' 花费 3 资源与' + e.name + '谈判。');
        return testThen(state, ab.stat || 'int', Number(ab.difficulty) || 2, rng, { commit: action.commit }, (success) => {
          if (success) {
            e.engaged = false;
            if (e.engagedWith) e.engagedWith = [];
            e.exhausted = true;
            e.noReadyNextUpkeep = true;
            log(state, '谈判成功：' + e.name + ' 不再与你交战，并将在下一个维持阶段保持横置。');
          } else {
            log(state, '谈判失败：' + e.name + ' 没有接受你的钱。');
          }
          return { ok: true, state: state };
        });
      }
      if (ab.type === 'parleyFree') {
        log(state, inv.name + ' 与' + e.name + '谈判（不花费线索）。');
        runScenarioHook(state, 'parleyClue', { enemy: e, inv: inv });
        return { ok: true, state: state };
      }
      if (ab.type === 'parleyClue') {
        const need = Number(ab.clues) || 1;
        if ((Number(inv.clues) || 0) < need) return { ok: false, msg: '线索不够，无法谈判' };
        inv.clues -= need;
        log(state, inv.name + ' 花费 ' + need + ' 个线索与' + e.name + '谈判。');
        runScenarioHook(state, 'parleyClue', { enemy: e, inv: inv });
        return { ok: true, state: state };
      }
      if (ab.type === 'removeConspiracy') {
        return testThen(state, ab.stat || 'will', Number(ab.difficulty) || 4, rng, { commit: action.commit }, (ok) => {
        if (ok) {
          state.flags.tfaConspiracy = false;
          state.agenda.max = (Number(state.agenda.max) || 0) + 1;
          (state.enemies || []).forEach((x) => { if (x.cultist && x.actionAbility && x.actionAbility.type === 'removeConspiracy') delete x.actionAbility; });
          log(state, '谈判成功：从场上弃掉 1 张鲜血阴谋。');
        } else {
          e.doom = (Number(e.doom) || 0) + 1;
          log(state, '谈判失败：' + e.name + ' 获得 1 个毁灭标记。');
        }
        return { ok: true, state: state };
        });
      }
      if (ab.type === 'negotiate') {
        state.testAction = 'parley';
        const negotiateResult = testThen(state, ab.stat || 'int', Number(ab.difficulty) || 4, rng, { commit: action.commit }, (ok) => {
        if (ok) {
          e.clues = (Number(e.clues) || 0) + (Number(ab.clue) || 1);
          const need = Number(ab.needPerInvestigator ? livingPlayers(state).length : (ab.need || 1));
          log(state, '谈判成功：' + e.name + ' 上已有 ' + e.clues + ' 个线索');
          if (e.clues >= need) {
            state.flags[ab.flag || 'negotiated'] = true;
            runScenarioHook(state, 'enemyNegotiated', { enemy: e, inv: inv });
          }
          return { ok: true, state: state };
        }
        log(state, '谈判失败：' + e.name + ' 拒绝了你');
        if (!e.exhausted) {
          takeDamage(state, inv, e.damage);
          if (state.phase !== 'ended') takeHorror(state, inv, e.horror);
        }
        return { ok: true, state: state };
        });
        state.testAction = null;
        return negotiateResult;
      }
      if (ab.type === 'willExhaust') {
        return testThen(state, 'will', Number(ab.difficulty) || 4, rng, { commit: action.commit }, (ok) => {
          if (ok) {
            e.exhausted = true;
            e.engagedWith = [];
            livingPlayers(state).forEach((p) => {
              p.engagedWith = (p.engagedWith || []).filter((x) => x !== e.id && x !== e.key);
            });
            log(state, inv.name + ' 以意志压制了' + e.name + '：横置并解除交战。');
          } else {
            log(state, inv.name + ' 未能压制' + e.name + '。');
          }
          return { ok: true, state: state };
        });
      }
      if (ab.type === 'investigate') {
        const loc = locationOf(state, inv);
        if (!loc) return { ok: false, msg: '不在地点上' };
        const difficulty = (Number(loc.shroud) || 0) + (Number(ab.shroudBonus) || 0);
        return testThen(state, 'int', difficulty, rng, { commit: action.commit, investigate: true }, (success) => {
        if (success) {
          if (e.actionDefeatBlocked || (e.actionDefeatBlockedAt && e.location === e.actionDefeatBlockedAt)) {
            log(state, e.name + '：不能因行动能力被击败。');
            return { ok: true, state: state };
          }
          if (e.actionDefeatFlag) state.flags[e.actionDefeatFlag] = true;
          killEnemy(state, e);
          runScenarioHook(state, 'enemyActionDefeated', { enemy: e, inv: inv, ability: ab });
          return { ok: true, state: state };
        }
        log(state, e.name + ' 的行动能力调查失败。');
        return { ok: true, state: state };
        });
      }
      return { ok: false, msg: '这个行动能力尚未支持' };
    }

    if (action.type === 'parley') {
      const e = (state.enemies || []).find((x) => x.id === action.enemy && x.health > 0);
      if (!e || e.location !== inv.location) return { ok: false, msg: '这里没有这个敌人' };
      if (!e.parley) return { ok: false, msg: '这个敌人不能谈判' };
      const scParley = SCENARIOS[state.scenario] || {};
      if (typeof scParley.parleyBlocked === 'function' && scParley.parleyBlocked(state, inv, e)) {
        return { ok: false, msg: '纳罗加斯在场，无法与异教徒谈判' };
      }
      if (!spendAction(inv, 1)) return { ok: false, msg: '行动点不够' };
      if (e.parley.custom) {
        const sc = SCENARIOS[state.scenario] || {};
        if (typeof sc.parleyFor === 'function') {
          const res = sc.parleyFor(state, inv, e, rng);
          if (res) return res;
        }
        return { ok: false, msg: '这个谈判还没有实现' };
      }
      if (e.parley.clues != null) {
        if (clueLocked(state, inv)) return { ok: false, msg: '与假面猎手交战时不能花费线索' };
        if ((Number(inv.clues) || 0) < e.parley.clues) return { ok: false, msg: '线索不够' };
        inv.clues -= e.parley.clues;
      }
      if (e.parley.resources != null) {
        if ((Number(inv.resources) || 0) < e.parley.resources) return { ok: false, msg: '资源不够' };
        inv.resources -= e.parley.resources;
      }
      if (e.parley.discard != null) {
        if (inv.hand.length < e.parley.discard) return { ok: false, msg: '手牌不够' };
        const picks = (action.cards || []).map((i) => Number(i)).filter((i) => inv.hand[i] != null).slice(0, e.parley.discard);
        if (picks.length !== e.parley.discard) return { ok: false, msg: '要选择 ' + e.parley.discard + ' 张手牌' };
        picks.sort((a, b) => b - a).forEach((i) => {
          inv.discard.push(inv.hand[i]);
          inv.hand.splice(i, 1);
        });
      }
      log(state, '谈判：' + inv.name + ' 与 ' + e.name + ' 达成协议');
      if (countsAsCultistVictory(state, e)) {
        addCultistVictory(state, e, '谈判后');
      }
      return { ok: true, state: state };
    }

    if (action.type === 'fightConcealed' || action.type === 'evadeConcealed') {
      const scConcealed = SCENARIOS[state.scenario] || {};
      const loc = locationOf(state, inv);
      const opts = concealedMiniOptionsAt(state, loc.id);
      const target = opts.find((o) => String(o.uid) === String(action.mini));
      if (!target) return { ok: false, msg: '这里没有这张隐匿迷你卡' };
      if (action.type === 'evadeConcealed' && inv.entombed) {
        return { ok: false, msg: '你被半身入土困住，不能脱离敌人' };
      }
      if (action.type === 'fightConcealed' && inv.maxFightsPerRound
        && (Number(inv.fightsThisRound) || 0) >= Number(inv.maxFightsPerRound)) {
        return { ok: false, msg: '尽职查证：你每轮不能攻击超过 ' + inv.maxFightsPerRound + ' 次' };
      }
      const kind = action.type === 'fightConcealed' ? 'fight' : 'evade';
      const extra = typeof scConcealed.actionCost === 'function'
        ? Math.max(0, Number(scConcealed.actionCost(state, inv, kind)) || 0) : 0;
      if (!spendAction(inv, 1 + extra)) return { ok: false, msg: '行动点不够' };
      if (typeof scConcealed.actionCostPaid === 'function') scConcealed.actionCostPaid(state, inv, kind);
      if (kind === 'fight') inv.fightsThisRound = (Number(inv.fightsThisRound) || 0) + 1;
      const difficulty = effectiveLocationShroud(state, inv, loc)
        + (typeof scConcealed.concealedMiniDifficulty === 'function'
          ? Math.max(0, Number(scConcealed.concealedMiniDifficulty(state, inv, loc, kind)) || 0) : 0);
      return testThen(state, kind === 'fight' ? 'combat' : 'agi', difficulty, rng,
        { commit: action.commit, concealed: true }, (success) => {
          if (success) {
            exposeConcealedMiniAt(state, inv, loc.id, target.uid);
            log(state, (kind === 'fight' ? '攻击' : '闪避') + '成功：揭开了' + loc.name + '的1张隐匿迷你卡');
          } else {
            log(state, (kind === 'fight' ? '攻击' : '闪避') + '失败：' + loc.name + '的隐匿迷你卡没有被揭开');
          }
          return { ok: true, state: state };
        });
    }

    if (action.type === 'fight') {
      const e = (state.enemies || []).find((x) => x.id === action.enemy && x.health > 0);
      if (e && e.notAtAnyLocation) return { ok: false, msg: e.name + ' 不在任何地点，不能以攻击或闪避接触' };
      if (!e || e.location !== inv.location) return { ok: false, msg: '这里没有这个敌人' };
      if (!enemyAttackAllowed(state, inv, e)) return { ok: false, msg: '此地点不能攻击' + e.name };
      if (e.immuneExcept === 'arcane') {
        return { ok: false, msg: '只有「深奥的咒文」上的能力能攻击或伤害' + e.name };
      }
      if (e.immuneDamage) {
        log(state, e.name + '：这个敌人不能受到伤害。');
        return { ok: false, msg: e.name + ' 不能受到伤害' };
      }
      if (e.immuneDamageUnlessFlag && !state.flags[e.immuneDamageUnlessFlag]) {
        log(state, e.name + '：除非' + (e.immuneHint || '满足剧情条件') + '，否则不能受到伤害。');
        return { ok: false, msg: e.name + ' 目前不能受到伤害' };
      }
      const scFight = SCENARIOS[state.scenario] || {};
      if (typeof scFight.damageBlocked === 'function') {
        const why = scFight.damageBlocked(state, inv, e);
        if (why) return { ok: false, msg: why };
      }
      e.engaged = true;
      if (e.doomOnAttack) e.doom = (Number(e.doom) || 0) + 1;
      const fightValue = (Number(e.fight) || 0) + ((e.doomStatBonus || e.doomFightBonus) ? (Number(e.doom) || 0) : 0)
      + enemyLocBonus(state, e, 'enemyFightBonus')
      + enemyScenarioBonus(state, e, 'enemyFightBonus', inv);
      const enemyStats = { enemy: e, fight: fightValue, evade: Number(e.evade) || 0 };
      runHooks('enemyStatModifiers', state, enemyStats);
      const attackMods = { enemy: e, inv: inv, bonus: 0, damage: 0 };
      runHooks('attackModifiers', state, attackMods);
      if (!state.preTestSkip && openAttackOrEvadeZeroWindow(state, inv, action,
        enemyStats.fight + enemyLowSanityBonus(state, e))) return { ok: true, state: state };
      if (inv.maxFightsPerRound && (Number(inv.fightsThisRound) || 0) >= Number(inv.maxFightsPerRound)) {
        return { ok: false, msg: '尽职查证：你每轮不能攻击超过 ' + inv.maxFightsPerRound + ' 次' };
      }
      const fightCardExtra = typeof scFight.actionCost === 'function'
        ? Math.max(0, Number(scFight.actionCost(state, inv, 'fight')) || 0)
        : 0;
      const frozFight = frozenExtra(state, inv, 'fight');
      if (!spendAction(inv, 1 + fightCardExtra + frozFight)) return { ok: false, msg: '行动点不够' };
      if (frozFight) markFrozen(state, inv, 'fight');
      if (typeof scFight.actionCostPaid === 'function') scFight.actionCostPaid(state, inv, 'fight');
      let attackDmg = 1;
      (inv.assets || []).forEach((a) => { if (CARDS[a].damage) attackDmg += CARDS[a].damage; });
      attackDmg += Number(attackMods.damage) || 0;
      if (e.monster && (state.storyAssets || []).some((sa) => sa.key === 'lita' && sa.location === inv.location)) {
        attackDmg += 1;
      }
      state.testAction = 'fight';
      state.lastTestEnemyTraits = e.traits || '';
      state.lastTestEnemyId = e.id;
      state.lastTestEnemyElite = !!e.elite;
      return testThen(state, 'combat', enemyStats.fight + enemyLowSanityBonus(state, e), rng, { commit: action.commit, bonus: attackMods.bonus, enemyId: e.id, attackEnemyId: e.id, doubleNegativeToken: !!e.doubleFightPenalty, zeroSanityAutoFail: e.noSanityAutoFail && (Number(inv.horror) || 0) >= (Number(inv.maxSanity) || 0) - (Number(inv.sanityPenalty) || 0) }, (success) => {
        if (inv.defeated || state.phase === 'ended') return { ok: true, state: state };
        if (!e || e.health <= 0) return { ok: true, state: state };
        if (success) {
        if (e.immuneDamageActBelow && state.act.stage < e.immuneDamageActBelow) {
          log(state, e.name + '：场景 1/2 期间不能受到伤害。');
          return { ok: true, state: state };
        }
        let dmg = attackDmg;
        const scHit = SCENARIOS[state.scenario] || {};
        if (typeof scHit.damageZeroed === 'function' && scHit.damageZeroed(state, inv, e)) {
          dmg = 0;
          log(state, e.name + '：本次攻击不能对它造成伤害');
        }
        if (typeof scHit.modifyEnemyDamage === 'function') {
          dmg = Math.max(0, Number(scHit.modifyEnemyDamage(state, inv, e, dmg)) || 0);
        }
        if (cannotDamageEnemies(state, inv, e)) dmg = 0;
        if (Number(e.swarmCards) > 0 && dmg > 0) {
          const takeSwarm = Math.min(dmg, Number(e.swarmCards));
          e.swarmCards -= takeSwarm;
          e.health -= takeSwarm;
          dmg -= takeSwarm;
          if (e.swarmCards === 0 && e.swarmCannotDefeat) e.cannotDefeat = false;
          log(state, e.name + ' 的 ' + takeSwarm + ' 张蜂拥卡牌被击败（剩余 ' + e.swarmCards + '）。');
        }
        if (dmg > 0) {
          const repl = runScenarioHook(state, 'enemyWouldDamage', { enemy: e, inv: inv, amount: dmg, source: 'attack' });
          if (repl && repl.prevented) { dmg = 0; }
          else if (repl) {
            if (Number(repl.cancel) > 0) dmg = Math.max(0, dmg - Number(repl.cancel));
            if (Number(repl.bonus) > 0) dmg += Number(repl.bonus);
          }
        }
        e.health -= dmg;
        e.damageTaken = (Number(e.damageTaken) || 0) + dmg;
        log(state, '战斗命中：' + e.name + ' 受到 ' + dmg + ' 点伤害');
        runScenarioHook(state, 'enemyDamaged', { enemy: e, inv: inv, amount: dmg, source: 'attack' });
        if (e.health > 0) runScenarioHook(state, 'attackDamageResolved', { enemy: e, inv: inv, attackMods: attackMods, amount: dmg });
        if (e.health <= 0 && e.cannotDefeat) {
          e.health = 1;
          log(state, e.name + '：剧情期间不能被击败，伤害已记录。');
        } else if (e.health <= 0) killEnemy(state, e);
      } else {
        const failCtx = {
          inv: inv, enemy: e, attackDamage: attackDmg, by: Number(state.lastTest && state.lastTest.by) || 0,
          paused: false
        };
        runHooks('attackFailedWouldResolve', state, failCtx);
        if (failCtx.paused) return { ok: true, state: state };
        log(state, '战斗失手：' + e.name + ' 没有受伤');
        enemyRetaliate(state, inv, e);
      }
      if (state.phase !== 'ended') {
        runScenarioHook(state, 'enemyAttackedByInvestigator', { enemy: e, inv: inv, success: !!success });
      }
      return { ok: true, state: state };
      });
    }

    if (action.type === 'evade') {
      const e = (state.enemies || []).find((x) => x.id === action.enemy && x.health > 0);
      if (e && e.notAtAnyLocation) return { ok: false, msg: e.name + ' 不在任何地点，不能以攻击或闪避接触' };
      if (!e || e.location !== inv.location) return { ok: false, msg: '这里没有这个敌人' };
      if (e.noEvade) return { ok: false, msg: (e.name || '这个敌人') + ' 不能闪避' };
      const scEvBlock = SCENARIOS[state.scenario] || {};
      if (typeof scEvBlock.evadeBlocked === 'function' && scEvBlock.evadeBlocked(state, inv, e)) {
        return { ok: false, msg: (e.name || '这个敌人') + ' 当前不能被躲避' };
      }
      if (inv.entombed) return { ok: false, msg: '你被半身入土困住，不能脱离敌人' };
      const evadeValue = (Number(e.evade) || 0) + (e.doomStatBonus ? (Number(e.doom) || 0) : 0)
      + enemyScenarioBonus(state, e, 'enemyEvadeBonus');
      const enemyStats = { enemy: e, fight: Number(e.fight) || 0, evade: evadeValue };
      runHooks('enemyStatModifiers', state, enemyStats);
      if (!state.preTestSkip && openAttackOrEvadeZeroWindow(state, inv, action,
        enemyStats.evade + enemyLocBonus(state, e, 'enemyEvadeBonus') + enemyLowSanityBonus(state, e))) return { ok: true, state: state };
      const scEvade = SCENARIOS[state.scenario] || {};
      if (e.cannotExhaust) return { ok: false, msg: e.name + ' 不能被横置' };
      const evadeCardExtra = typeof scEvade.actionCost === 'function'
        ? Math.max(0, Number(scEvade.actionCost(state, inv, 'evade')) || 0)
        : 0;
      const frozEvade = frozenExtra(state, inv, 'evade');
      if (!spendAction(inv, 1 + evadeCardExtra + frozEvade)) return { ok: false, msg: '行动点不够' };
      if (frozEvade) markFrozen(state, inv, 'evade');
      if (typeof scEvade.actionCostPaid === 'function') scEvade.actionCostPaid(state, inv, 'evade');
      state.testAction = 'evade';
      state.lastTestEnemyTraits = e.traits || '';
      state.lastTestEnemyId = e.id;
      state.lastTestEnemyElite = !!e.elite;
      return testThen(state, 'agi', enemyStats.evade + enemyLocBonus(state, e, 'enemyEvadeBonus') + enemyLowSanityBonus(state, e), rng, { commit: action.commit, evade: true, enemyId: e.id, evadeEnemyId: e.id, doubleNegativeToken: !!e.doubleEvadePenalty, zeroSanityAutoFail: e.noSanityAutoFail && (Number(inv.horror) || 0) >= (Number(inv.maxSanity) || 0) - (Number(inv.sanityPenalty) || 0) }, (success) => {
        if (inv.defeated || state.phase === 'ended') return { ok: true, state: state };
        if (success) {
        e.exhausted = true;
        e.engaged = false;
        if (e.engagedWith) e.engagedWith = [];
        state.flags = state.flags || {};
        state.flags.lastEvadedEnemyId = e.id;
        state.flags.lastEvadedEnemy = {
          id: e.id, key: e.key, name: e.name, health: Number(e.maxHealth) || Number(e.health) || 0,
          damage: Number(e.damage) || 0, horror: Number(e.horror) || 0, location: e.location,
          elite: !!e.elite || !!e.boss
        };
        const evadeEffect = (state.effects || []).some((ef) => ef && ef.kind === 'evadeMayDamage'
          && String(ef.invId) === String(inv.id));
        if (evadeEffect) {
          state.pendingChoice = {
            id: 'evade-may-damage', inv: inv.id, invName: inv.name,
            title: '“我不会再逃了！”', text: '是否改为不横置/不解除交战，并对 ' + e.name + ' 造成 1 点伤害？',
            options: [{ key: 'evdmg:yes', label: '造成 1 点伤害，不横置' }, { key: 'evdmg:no', label: '正常躲避' }],
            data: { cardId: '05016', step: 'evadeMayDamage', enemyId: e.id }
          };
          return true;
        }
        log(state, '闪避成功：甩开了 ' + e.name);
        runScenarioHook(state, 'evade', { enemy: e, inv: inv, success: true });
        runScenarioHook(state, 'enemyEvaded', { enemy: e, inv: inv });
        runHooks('evade', state, { enemy: e, inv: inv, success: true });
        if (e.onEvade === 'victory' && countsAsCultistVictory(state, e)) {
          if (addCultistVictory(state, e, '被闪避后')) return { ok: true, state: state };
        }
      } else {
        e.engaged = true;
        log(state, '闪避失败：' + e.name + ' 缠住了你');
        if (e.alert) {
          takeDamage(state, inv, Number(e.damage) || 0);
          if (state.phase !== 'ended') takeHorror(state, inv, Number(e.horror) || 0);
          log(state, '警戒：' + e.name + ' 立刻攻击 ' + inv.name);
          runScenarioHook(state, 'enemyAttacked', { enemy: e, target: inv, damage: Number(e.damage) || 0, horror: Number(e.horror) || 0, alert: true });
        }
        runScenarioHook(state, 'evade', { enemy: e, inv: inv, success: false });
        runHooks('evade', state, { enemy: e, inv: inv, success: false });
      }
      return { ok: true, state: state };
      });
    }

    if (action.type === 'draw') {
      if (inv.noDrawActions) return { ok: false, msg: '你现在不能执行抽牌行动' };
      if (!spendAction(inv, 1)) return { ok: false, msg: '行动点不够' };
      drawCards(state, inv, 1);
      log(state, '抽了 1 张牌');
      return { ok: true, state: state };
    }

    if (action.type === 'resource') {
      const scRes = SCENARIOS[state.scenario] || {};
      const scBlock = scRes.resourceGainBlocked || (scRes.hooks && scRes.hooks.resourceGainBlocked);
      if (typeof scBlock === 'function'
        && scBlock(state, inv, state.locations[inv.location])) {
        return { ok: false, msg: '你在这里不能获得资源' };
      }
      if (!spendAction(inv, 1)) return { ok: false, msg: '行动点不够' };
      inv.resources += 1;
      log(state, '拿到 1 点资源');
      runScenarioHook(state, 'resourceGained', { inv: inv, amount: 1 });
      return { ok: true, state: state };
    }

    if (action.type === 'useAsset') {
      const idx = Number(action.index);
      const inst = (inv.assetInstances || [])[idx];
      if (!inst) return { ok: false, msg: '这张资产不在场' };
      const r = resolveAssetUse(state, inv, inst, rng, {});
      if (!r.ok) return r;
      return { ok: true, state: state };
    }

    if (action.type === 'play' || action.type === 'playDiscard') {
      state.playTarget = action.target || null;
      let index = Number(action.index);
      if (action.type === 'playDiscard' && action.cardId) {
        index = (inv.discard || []).indexOf(action.cardId);
      }
      const r = playCard(state, inv, index, rng, action.type === 'playDiscard' ? 'discard' : 'hand');
      state.playTarget = null;
      if (r.ok && state.flags && state.flags.endTurnAfter) {
        state.flags.endTurnAfter = false;
        return endPlayerTurn(state, inv, rng);
      }
      return r.ok ? { ok: true, state: state } : r;
    }

    if (action.type === 'endTurn' || action.type === 'pass') {
      return endPlayerTurn(state, inv, rng);
    }

    return { ok: false, msg: '这个操作不支持' };
  }

  registerDefaultCardEffects();
  registerDefaultAssetEffects();

  function actStateFromDef(def, count) {
    const d = def || {};
    return {
      stage: d.stage || 1,
      clues: (Number(d.clues) || 0) * (d.cluesPerInvestigator ? Math.max(1, count) : 1),
      cluesPerInvestigator: !!d.cluesPerInvestigator,
      label: d.label,
      cardId: d.cardId || d.id,
      progress: 0,
      group: !!d.groupClues,
      groupAt: d.groupAt || null,
      groupAvoidTrait: d.groupAvoidTrait || null,
      enter: d.enter || null,
      resolutionText: d.resolutionText || null
    };
  }

  /* ---------- 重返地点通用引擎通道 ---------- */
  function currentLoc(state, inv) {
    return state.locations && state.locations[(inv || state.inv || {}).location];
  }
  function cardIdOf(loc) {
    return String((loc && (loc.returnToCardId || loc.cardId)) || '');
  }
  function cancelAllowed(state, inv, card) {
    if (card && card.peril) return false;
    var loc = currentLoc(state, inv);
    if (loc && (loc.noCancel || cardIdOf(loc) === '54022')) return false;
    return true;
  }
  function canSpendClues(state, inv) {
    var loc = currentLoc(state, inv);
    if (loc && (loc.noClueSpend || cardIdOf(loc) === '54059')) return false;
    return true;
  }
  function canHeal(state, inv) {
    var loc = currentLoc(state, inv);
    if (loc && (loc.noHeal || cardIdOf(loc) === '53044')) return false;
    return true;
  }
  function healInvestigator(state, inv, kind, amount) {
    if (!inv || (kind !== 'damage' && kind !== 'horror')) return 0;
    if (!canHeal(state, inv)) {
      log(state, (inv.name || '调查员') + ' 所在地点禁止治愈' + (kind === 'damage' ? '伤害' : '恐惧'));
      return 0;
    }
    var before = Number(inv[kind]) || 0;
    inv[kind] = Math.max(0, before - Math.max(0, Number(amount) || 0));
    var healed = before - inv[kind];
    if (healed > 0) log(state, (inv.name || '调查员') + ' 治愈 ' + healed + ' 点' + (kind === 'damage' ? '伤害' : '恐惧'));
    return healed;
  }
  /* 警戒等级（alarm level）：财富与愚行等剧本按调查员记录，官方规则 1–10。 */
  function clampAlarm(n) {
    return Math.min(10, Math.max(1, Number(n) || 0));
  }
  function raiseAlarm(state, inv, amount) {
    if (!inv) return 0;
    var add = Math.max(0, Number(amount == null ? 1 : amount) || 0);
    inv.alarmLevel = clampAlarm((Number(inv.alarmLevel) || 1) + add);
    if (add > 0) log(state, (inv.name || '调查员') + '的警戒等级提升 ' + add + '（当前 ' + inv.alarmLevel + '）');
    runScenarioHook(state, 'alarmRaised', { inv: inv, amount: add, level: inv.alarmLevel });
    runHooks('alarmRaised', state, { inv: inv, amount: add, level: inv.alarmLevel });
    return inv.alarmLevel;
  }
  function reduceAlarm(state, inv, amount) {
    if (!inv) return 0;
    var cut = Math.max(0, Number(amount == null ? 1 : amount) || 0);
    inv.alarmLevel = clampAlarm((Number(inv.alarmLevel) || 1) - cut);
    if (cut > 0) log(state, (inv.name || '调查员') + '的警戒等级降低 ' + cut + '（当前 ' + inv.alarmLevel + '）');
    return inv.alarmLevel;
  }
  function highestAlarm(state, locId) {
    var list = (state.players || []).filter(function (p) {
      return !p.defeated && !p.resigned && (locId == null || p.location === locId);
    });
    return list.reduce(function (n, p) { return Math.max(n, Number(p.alarmLevel) || 0); }, 0);
  }
  function alarmHalf(state, inv) {
    return Math.ceil((Number(inv && inv.alarmLevel) || 0) / 2);
  }
  function enemyAttackAllowed(state, inv, e) {
    var loc = currentLoc(state, inv);
    if (loc && cardIdOf(loc) === '52063' && /哈斯塔/.test((e && e.name) || '')) return false;
    return true;
  }
  function locationFlipAllowed(state, locId) {
    var loc = state.locations && state.locations[locId];
    var cardId = cardIdOf(loc);
    if (cardId !== '52060') return true;
    var hastur = (state.enemies || []).find(function (e) { return e.health > 0 && /哈斯塔/.test(e.name || ''); });
    if (!hastur) return true;
    var limit = 2 * Math.max(1, livingPlayers(state).length);
    return (Number(hastur.health) || 0) <= limit;
  }
  function cosmosRelink(state) {
    var grid = Object.keys(state.locations || {}).filter(function (id) {
      var l = state.locations[id];
      return l && l.gx != null && l.gy != null && l.inPlay !== false;
    });
    grid.forEach(function (id) {
      var l = state.locations[id];
      l.links = l.links || [];
      grid.forEach(function (oid) {
        if (oid === id) return;
        var o = state.locations[oid];
        if (Math.abs(Number(l.gx) - Number(o.gx)) <= 1 && Math.abs(Number(l.gy) - Number(o.gy)) <= 1
          && l.links.indexOf(oid) < 0) l.links.push(oid);
      });
    });
    return grid;
  }
  function cosmosPlace(state, locId, anchorId, opts) {
    opts = opts || {};
    var loc = state.locations && state.locations[locId];
    if (!loc) return null;
    if (loc.gx != null && loc.gy != null && loc.inPlay !== false) return loc;
    var anchor = state.locations[anchorId] || currentLoc(state, state.inv);
    if (!anchor || anchor.gx == null) {
      anchor = Object.keys(state.locations || {}).map(function (id) { return state.locations[id]; })
        .filter(function (l) { return l && l.gx != null && l.gy != null && l.inPlay !== false; })[0];
    }
    if (!anchor) return null;
    var dirs = opts.anyDirection === false ? [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]
      : [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
    var target = null;
    if (opts.toward) {
      var t = state.locations[opts.toward];
      if (t && t.gx != null) {
        var dx = Number(t.gx) - Number(anchor.gx), dy = Number(t.gy) - Number(anchor.gy);
        target = [Math.sign(dx), Math.sign(dy)];
      }
    }
    var candidates = [];
    dirs.forEach(function (d) {
      var gx = Number(anchor.gx) + d[0], gy = Number(anchor.gy) + d[1];
      var rows = Number(state.flags && state.flags.bbtRows) || 0;
      var cols = Number(state.flags && state.flags.bbtCols) || 0;
      if (rows && cols && (gx < 0 || gy < 0 || gx >= cols || gy >= rows)) return;
      var at = Object.keys(state.locations || {}).map(function (id) { return state.locations[id]; })
        .filter(function (l) { return l && l.gx === gx && l.gy === gy; })[0] || null;
      if (opts.voidOnly && (!at || !at.empty)) return;
      var score = 0;
      if (target) score = Math.abs(gx - (Number(anchor.gx) + target[0])) + Math.abs(gy - (Number(anchor.gy) + target[1]));
      candidates.push({ gx: gx, gy: gy, at: at, score: score });
    });
    candidates.sort(function (a, b) { return a.score - b.score; });
    var pick = candidates[0];
    if (!pick) return null;
    if (opts.consumeVoid && pick.at && pick.at.empty) {
      log(state, loc.name + '：移除虚空格子上的卡牌');
      if (pick.at.voidCard && state.flags) state.flags.removedVoidCards = (state.flags.removedVoidCards || []).concat([pick.at.voidCard]);
    }
    loc.gx = pick.gx; loc.gy = pick.gy;
    loc.inPlay = true; loc.revealed = true;
    cosmosRelink(state);
    if (opts.doomInsteadOfMove) {
      addDoom(state, 1, opts.doomSource || '宇宙地图');
    }
    log(state, loc.name + ' 放置到宇宙网格 (' + loc.gx + ',' + loc.gy + ')');
    return loc;
  }

  return {
    INVESTIGATORS: INVESTIGATORS, CARDS: CARDS, LOCATIONS: LOCATIONS,
    ENEMIES: ENEMIES, ENCOUNTERS: ENCOUNTERS, SCENARIOS: SCENARIOS,
    CHAOS: CHAOS, TOKEN_LABEL: TOKEN_LABEL, TOKEN_MOD: TOKEN_MOD,
    createInitial: createInitial, act: act,
    runEnemyPhase: enemyPhase,
    validateDeck: validateDeck,
    hasCardEffect: (name) => !!CARD_EFFECTS[name],
    hasAssetEffect: (name) => !!ASSET_EFFECTS[name],
    hasAction: (type) => !!ACTION_HANDLERS[type],
    cancelAllowed: cancelAllowed, canSpendClues: canSpendClues, canHeal: canHeal,
    healInvestigator: healInvestigator, enemyAttackAllowed: enemyAttackAllowed,
    raiseAlarm: raiseAlarm, reduceAlarm: reduceAlarm, highestAlarm: highestAlarm, alarmHalf: alarmHalf, clampAlarm: clampAlarm,
    locationFlipAllowed: locationFlipAllowed, cosmosRelink: cosmosRelink, cosmosPlace: cosmosPlace,
    registerContent: registerContent, registerCardEffect: registerCardEffect,
    registerAction: registerAction, registerHook: registerHook,
    registerReplacement: registerReplacement, resolveReplacement: resolveReplacement,
    queueTrigger: queueTrigger, drainTriggers: drainTriggers,
    openTriggerWindow: openTriggerWindow, resolveTriggerOrder: resolveTriggerOrder,
    enterAssetInPlay: enterAssetInPlay, playAssetFrom: playAssetFrom,
    searchEncounterEnemy: searchEncounterEnemy,
    registerEncounterEffect: registerEncounterEffect, registerAssetEffect: registerAssetEffect,
    attachmentsFor: attachmentsFor, discardAttachment: discardAttachment, detachEnemyAttachments: detachEnemyAttachments, runHooks: runHooks,
    helpers: { resolveAssetUse: resolveAssetUse, totalStat: totalStat, tokenText: tokenText, tokenMod: tokenMod, tokenSkillMod: skillTokenMod, locationOf: locationOf, enemiesAt: enemiesAt, effectiveLocationShroud: effectiveLocationShroud, takeDamage: takeDamage, takeHorror: takeHorror, spawnEnemy: makeEnemy, defeatEnemy: killEnemy, placeEnemyDoom: placeEnemyDoom, refreshVengeanceEnemies: refreshVengeanceEnemies, applyVengeanceScaling: applyVengeanceScaling, runTest: test, runTestThen: testThen, runTestQueue: runTestQueue, queueChoice: queueChoice, resumeChoiceQueue: resumeChoiceQueue, revealChaosTokens: revealChaosTokens, sealChaosToken: sealChaosToken, releaseSealedToken: releaseSealedToken, tokenSymbol: tokenSymbol, searchEncounterEnemy: searchEncounterEnemy, advanceAct: advanceActCore, advanceAgenda: advanceAgenda, addDoom: addDoom, livingPlayers: livingPlayers, pickToken: pickToken, drawCards: drawCards, drawEncounter: drawEncounter, checkAct: checkActObjective, runEncounterEffect: (name, state, card, rng, inv) => { const fn = ENCOUNTER_EFFECTS[name]; if (fn) fn(state, card, rng || Math.random, inv); }, resolveEncounterCard: spawnEncounter, runScenarioHook: runScenarioHook, gainClues: gainClues, moveInvestigator: moveInvestigator, nextStepToward: nextStepToward, nearestLocationWithTrait: nearestLocationWithTrait, enterEnemyLocation: enterEnemyLocation, openAttackWindow: openAttackWindow, enemyAttackNow: applyEnemyAttack, damageEnemy: (state, e, dmg, opts) => { if (!e) return 0; if (e.immuneDamage) { log(state, e.name + '：这个敌人不能受到伤害。'); return 0; } if (e.immuneDamageUnlessFlag && !(state.flags || {})[e.immuneDamageUnlessFlag]) { log(state, e.name + '：条件未满足，不能受到伤害。'); return 0; } if (cannotDamageEnemies(state, state.inv, e)) { log(state, '本轮不能对敌人造成伤害'); return 0; } const n = Math.max(0, Number(dmg) || 0); e.engaged = true; let applied = n; if (applied > 0 && Number(e.damageReduction) > 0) { const cut = Math.min(applied, Number(e.damageReduction) || 0); applied -= cut; log(state, e.name + '：减伤 ' + cut + ' 点。'); } if (applied > 0) { const repl = runScenarioHook(state, 'enemyWouldDamage', { enemy: e, inv: state.inv, amount: applied, source: (opts && opts.source) || 'effect' }); if (repl && repl.prevented) applied = 0; else if (repl) { if (Number(repl.cancel) > 0) applied = Math.max(0, applied - Number(repl.cancel)); if (Number(repl.bonus) > 0) applied += Number(repl.bonus); } } e.health -= applied; e.damageTaken = (Number(e.damageTaken) || 0) + applied; log(state, e.name + ' 受到 ' + applied + ' 点伤害'); runScenarioHook(state, 'enemyDamaged', { enemy: e, inv: state.inv, amount: applied, source: (opts && opts.source) || 'effect' }); if (e.health <= 0) killEnemy(state, e); return applied; }, endGame: endGame, log: log, logPrivate: logPrivate, peek: openPeekView, actState: actStateFromDef, enemyRetaliate: enemyRetaliate, loseResources: loseResources,
      startRepeatInvestigationPhase: startRepeatInvestigationPhase,
      finishInvestigationPhase: finishInvestigationPhase,
      runUpkeep: upkeep,
      defeatInvestigator: applyInvestigatorDefeat,
      raiseAlarm: raiseAlarm, reduceAlarm: reduceAlarm, highestAlarm: highestAlarm, alarmHalf: alarmHalf, clampAlarm: clampAlarm }
  };
})();





