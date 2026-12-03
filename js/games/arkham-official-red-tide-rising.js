/* Arkham Horror LCG · Red Tide Rising / 赤潮升涌 (oa_90041)
 *
 * 手工化依据：
 * - 官方 Print & Play 规则《Die Rote Flut》
 * - 官方英文战役指南《The Innsmouth Conspiracy: In Too Deep?》中的
 *   “Red Tide Rising”挑战剧本设置（Vanishing / Agents of Dagon / Fog /
 *   The Locals / Chilling Cold / Locked Doors / Nightgaunts / Midnight Masks）
 * - ArkhamDB 卡文 90037–90045、07062b、07063–07081
 *
 * 这个剧本不是普通 TIC 章节，而是温蒂·亚当斯专属的“找爸爸”挑战：
 * 12 张迹象牌（6 嫌犯 + 6 窝点）洗成迹象牌库，靠调查/谈判把“无线索”的
 * 嫌犯或窝点交给神秘相片送进胜利区；迹象牌库抽空且场上没有候选时推进 R1。
 */
(function () {
  const E = window.ArkhamEngine;
  if (!E) return;
  const H = E.helpers;
  const log = H.log;

  const WENDY = 'rtrWendy';
  const SQUARE = '07065';
  const PHOTO = 'rtrPhoto';
  const MOB = 'rtrAngryMob';

  const BASE = {
    '07063': {
      cardId: '07063', name: '马什精炼厂', shroud: 1, clues: 1, x: 18, y: 22,
      traits: '印斯茅斯', text: '废弃的鲸油精炼厂，铁锈和盐味混在一起。',
      links: ['07065', '07068', '07066', '07075', '07073']
    },
    '07064': {
      cardId: '07064', name: '吉尔曼旅馆', shroud: 2, clues: 1, x: 82, y: 22,
      traits: '印斯茅斯', text: '旅馆的窗户里透出奇怪的光。',
      links: ['07065', '07069', '07067', '07071', '07074']
    },
    '07065': {
      cardId: '07065', name: '印斯茅斯广场', shroud: 4, clues: 1, x: 50, y: 48,
      traits: '印斯茅斯. 中央', text: '镇子的中心。公共汽车停在这里，但你总觉得有人在看你。',
      links: ['07063', '07064', '07067', '07068', '07075', '07074']
    },
    '07066': {
      cardId: '07066', name: '印斯茅斯港', shroud: 3, clues: 2, x: 18, y: 80,
      traits: '印斯茅斯', text: '潮湿的码头，渔船在雾里进出。',
      links: ['07063', '07068', '07072', '07073']
    },
    '07067': {
      cardId: '07067', name: '第一国民食品店', shroud: 3, clues: 1, x: 82, y: 58,
      traits: '印斯茅斯', text: '货架上的罐头落满灰尘，店主一直盯着门口。',
      links: ['07065', '07064', '07066', '07075', '07070']
    },
    '07068': {
      cardId: '07068', name: '鱼街桥', shroud: 2, clues: 1, x: 50, y: 84,
      traits: '印斯茅斯', text: '桥下的水声像某种低语。',
      links: ['07065', '07063', '07066', '07072', '07074']
    },
    '07069': {
      cardId: '07069', name: '小书店', shroud: 2, clues: 2, x: 82, y: 82,
      traits: '印斯茅斯', text: '书店里堆着旧航海志和地方志。',
      links: ['07064', '07067', '07071', '07070']
    }
  };

  const HIDEOUTS = {
    '07070': {
      cardId: '07070', name: '达贡秘仪会', shroud: 3, clues: 1, baseClues: 1, x: 65, y: 8,
      traits: '印斯茅斯. 窝点', links: ['07066', '07067'],
      text: 'Revelation：将达贡秘仪会放入场上。强制：当这里的最后一个线索被调查走后，将迹象牌库顶牌移出游戏（不查看）。'
    },
    '07071': {
      cardId: '07071', name: '骨巷', shroud: 2, clues: 2, baseClues: 2, x: 35, y: 8,
      traits: '印斯茅斯. 窝点', links: ['07066', '07064'],
      text: 'Revelation：将骨巷放入场上。这里的所有类人敌人得到 +2 战力、+2 闪避。'
    },
    '07072': {
      cardId: '07072', name: '临岸贫民窟', shroud: 5, clues: 1, baseClues: 1, x: 8, y: 50,
      traits: '印斯茅斯. 窝点', links: ['07068', '07066'],
      text: 'Revelation：将临岸贫民窟放入场上。这里每有 1 个毁灭标记，遮蔽值 -2。强制：在这里调查失败后，在这一点放 1 个毁灭标记。'
    },
    '07073': {
      cardId: '07073', name: '水街大宅', shroud: 1, clues: 2, baseClues: 2, x: 92, y: 46,
      traits: '印斯茅斯. 窝点', links: ['07063', '07066'],
      text: 'Revelation：将水街大宅放入场上。强制：当你以 3 点或更多差值成功调查这里时，抽取遭遇牌库顶牌。'
    },
    '07074': {
      cardId: '07074', name: '印斯茅斯监狱', shroud: 4, clues: 1, baseClues: 1, x: 50, y: 8,
      traits: '印斯茅斯. 窝点', links: ['07064', '07065', '07068'],
      text: 'Revelation：将印斯茅斯监狱放入场上。强制：当你在这里击败一个敌人时，将它洗回迹象牌库，而不是弃掉。'
    },
    '07075': {
      cardId: '07075', name: '新教堂绿地', shroud: 3, clues: 2, baseClues: 2, x: 68, y: 88,
      traits: '印斯茅斯. 窝点', links: ['07063', '07065', '07067'],
      text: 'Revelation：将新教堂绿地放入场上。[行动][行动]：若这里没有线索，查看迹象牌库顶牌；若该牌没有“胜利 X”，弃掉它。每局游戏每组限一次。'
    }
  };

  const SUSPECTS = {
    '07076': {
      cardId: '07076', key: 'rtrRobert', name: '罗伯特·弗兰德利', subname: '满腹怨气的码头工人',
      spawn: '07066', fight: 4, evade: 1, health: 4, damage: 1, horror: 0,
      parley: { stat: 'agi', difficulty: 2, failDamage: 1 },
      text: 'Revelation：将罗伯特·弗兰德利放在印斯茅斯港，带上 1/人线索。冷漠。[行动]谈判：敏捷(2)。失败受 1 伤害；成功拿取 1 个线索，然后若他没有线索，将他加入胜利区。'
    },
    '07077': {
      cardId: '07077', key: 'rtrZadok', name: '扎多克·艾伦', subname: '醉醺醺的唠叨鬼',
      spawn: '07068', fight: 4, evade: 2, health: 5, damage: 1, horror: 1,
      parley: { stat: 'agi', difficulty: 3 },
      text: 'Revelation：将扎多克·艾伦放在鱼街桥，带上 1/人线索。冷漠。[行动]谈判：敏捷(3)。成功拿取 1 个线索，然后若他没有线索，将他加入胜利区。'
    },
    '07078': {
      cardId: '07078', key: 'rtrBrian', name: '布莱恩·伯纳姆', subname: '想出去的人',
      spawn: '07067', fight: 3, evade: 5, health: 3, damage: 0, horror: 1,
      parley: { discardIcons: 3 },
      text: 'Revelation：将布莱恩·伯纳姆放在第一国民食品店，带上 1/人线索。冷漠。[行动]从手牌弃掉至少 3 个技能图标：谈判。拿取 1 个线索，然后若他没有线索，将他加入胜利区。'
    },
    '07079': {
      cardId: '07079', key: 'rtrBarnabas', name: '巴纳巴斯·马什', subname: '正在改变的人',
      spawn: '07063', fight: 3, evade: 2, health: 4, damage: 1, horror: 1,
      parley: { stat: 'will', difficulty: 2, failHorror: 1 },
      text: 'Revelation：将巴纳巴斯·马什放在马什精炼厂，带上 1/人线索。冷漠。[行动]谈判：意志(2)。失败受 1 恐惧；成功拿取 1 个线索，然后若他没有线索，将他加入胜利区。'
    },
    '07080': {
      cardId: '07080', key: 'rtrJoyce', name: '乔伊斯·利特尔', subname: '书店老板',
      spawn: '07069', fight: 5, evade: 3, health: 3, damage: 1, horror: 1,
      parley: { stat: 'will', difficulty: 3 },
      text: 'Revelation：将乔伊斯·利特尔放在小书店，带上 1/人线索。冷漠。[行动]谈判：意志(3)。成功拿取 1 个线索，然后若她没有线索，将她加入胜利区。'
    },
    '07081': {
      cardId: '07081', key: 'rtrOthera', name: '奥瑟拉·吉尔曼', subname: '旅馆的女主人',
      spawn: '07064', fight: 3, evade: 3, health: 5, damage: 1, horror: 1,
      parley: { resources: 3 },
      text: 'Revelation：将奥瑟拉·吉尔曼放在吉尔曼旅馆，带上 1/人线索。冷漠。[行动]花费 3 资源：谈判。拿取 1 个线索，然后若她没有线索，将她加入胜利区。'
    }
  };

  const ENEMIES = {
    rtrRobert: {
      name: '罗伯特·弗兰德利', subname: '满腹怨气的码头工人', card: '07076',
      fight: 4, evade: 1, health: 4, damage: 1, horror: 0, aloof: true, elite: true, victory: 0,
      traits: '类人. 嫌犯. 精英. 独特.', spawnAt: '07066'
    },
    rtrZadok: {
      name: '扎多克·艾伦', subname: '醉醺醺的唠叨鬼', card: '07077',
      fight: 4, evade: 2, health: 5, damage: 1, horror: 1, aloof: true, elite: true, victory: 0,
      traits: '类人. 嫌犯. 精英. 独特.', spawnAt: '07068'
    },
    rtrBrian: {
      name: '布莱恩·伯纳姆', subname: '想出去的人', card: '07078',
      fight: 3, evade: 5, health: 3, damage: 0, horror: 1, aloof: true, elite: true, victory: 0,
      traits: '类人. 嫌犯. 精英. 独特.', spawnAt: '07067'
    },
    rtrBarnabas: {
      name: '巴纳巴斯·马什', subname: '正在改变的人', card: '07079',
      fight: 3, evade: 2, health: 4, damage: 1, horror: 1, aloof: true, elite: true, victory: 0,
      traits: '类人. 嫌犯. 精英. 独特.', spawnAt: '07063'
    },
    rtrJoyce: {
      name: '乔伊斯·利特尔', subname: '书店老板', card: '07080',
      fight: 5, evade: 3, health: 3, damage: 1, horror: 1, aloof: true, elite: true, victory: 0,
      traits: '类人. 嫌犯. 精英. 独特.', spawnAt: '07069'
    },
    rtrOthera: {
      name: '奥瑟拉·吉尔曼', subname: '旅馆的女主人', card: '07081',
      fight: 3, evade: 3, health: 5, damage: 1, horror: 1, aloof: true, elite: true, victory: 0,
      traits: '类人. 嫌犯. 精英. 独特.', spawnAt: '07064'
    },
    rtrWingedOne: {
      name: '飞翼者', subname: '达贡的翅膀', card: '07094',
      fight: 3, evade: 0, health: 5, damage: 1, horror: 1, hunter: true, victory: 1,
      traits: '怪物. 生物. 独特.',
      text: '猎手。闪避值等于所在地点的遮蔽值。除远程、枪械或法术卡外，受到的伤害减 1（最少 1）。'
    },
    rtrNightgaunt: {
      name: '狩猎夜魇', card: '01172',
      fight: 3, evade: 1, health: 4, damage: 1, horror: 1, hunter: true, doubleEvadePenalty: true,
      victory: 0, traits: '怪物. 夜魇.', text: '猎手。躲避它时，负数混沌标记的修正加倍。'
    },
    rtrPriestDagon: {
      name: '达贡祭司', card: '07084',
      fight: 3, evade: 3, health: 3, damage: 1, horror: 1, cultist: true, victory: 1,
      traits: '类人. 教徒. 达贡.', text: '被击败或闪避后，若场上没有毁灭标记，治愈全部伤害并重整。回合结束：若它已重整且没有毁灭标记，在议程放 1 个毁灭标记。'
    },
    rtrInitiateDagon: {
      name: '达贡信徒', card: '07085',
      fight: 2, evade: 2, health: 1, damage: 1, horror: 1, cultist: true, victory: 0,
      traits: '类人. 教徒. 达贡.', text: '若场上没有毁灭标记，它得到 +2 战力、+2 闪避。回合结束：若它已重整且没有毁灭标记，在议程放 1 个毁灭标记。'
    },
    rtrTroublemaker: {
      name: '印斯茅斯闹事者', card: '07105',
      fight: 4, evade: 2, health: 3, damage: 2, horror: 1, hunter: true, victory: 1,
      traits: '类人. 混血. 罪犯.', text: '猎手。生成：线索最多的地点。行动：把 1 个线索放在你的地点：谈判。横置它，下个维持阶段不重整。'
    },
    rtrAngryMob: {
      name: '愤怒暴民', subname: '被煽动的镇民', card: '07062b',
      fight: 3, evade: 3, health: 4, healthBonusPerInvestigator: 4, damage: 1, horror: 1,
      hunter: true, massive: true, retaliate: true, noAoO: true, victory: 0,
      traits: '类人. 暴民. 群体.', text: '猎手。巨大。报复。不能进行趁乱攻击。议程 2 期间不能被击败。'
    }
  };

  Object.assign(ENEMIES, {
    rtrWizard: {
      name: '密会巫师', card: '01170', cardId: '01170',
      fight: 4, evade: 2, health: 3, damage: 1, horror: 2, retaliate: true, victory: 1,
      spawnAt: 'anyEmpty', doomOnSelfAtMythosEnd: true,
      traits: '类人. 巫师. 密会.',
      text: '生成—任意无人地点。反击。强制—神话阶段结束时：在密会巫师上放置 1 个毁灭标记。'
    },
    rtrByakhee: {
      name: '尖叫的拜亚基', card: '01175', cardId: '01175',
      fight: 3, evade: 3, health: 3, damage: 1, horror: 1, hunter: true, victory: 1,
      preyLowestSanity: true, bonusVsLowSanity: true,
      traits: '怪物. 夜魇.',
      text: '猎物—剩余神智值最低。猎手。与剩余神智值 4 或以下的调查员交战时，它得到 +1 战力、+1 闪避。'
    }
  });
  const rep = (o, n) => Array.from({ length: n }, () => Object.assign({}, o));
  const ENCOUNTERS = [].concat(
    rep({ key: 'rtrPriestDagon', id: '07084', name: '达贡祭司', type: 'enemy' }, 1),
    rep({ key: 'rtrInitiateDagon', id: '07085', name: '达贡信徒', type: 'enemy' }, 3),
    rep({ key: 'rtrFog', id: '07095', name: '印斯茅斯之雾', type: 'treachery', effect: 'rtrFog', text: 'Revelation：意志(3)。失败受 1 恐惧；无论成败，当前地点遮蔽 +1。' }, 2),
    rep({ key: 'rtrTroublemaker', id: '07105', name: '印斯茅斯闹事者', type: 'enemy' }, 2),
    rep({ id: '07106', name: '印斯茅斯之貌', type: 'treachery', effect: 'rtrLook', text: 'Revelation：意志(3)。失败受 1 恐惧且智力 -1 直到回合结束。' }, 2),
    rep({ id: '07107', name: '鬼祟的本地人', type: 'treachery', test: { stat: 'int', difficulty: 3, fail: { horror: 1 } }, text: 'Revelation：智力(3)。失败受 1 恐惧。' }, 2),
    rep({ id: '01167', name: '刺骨寒意', type: 'treachery', test: { stat: 'will', difficulty: 4, fail: { damage: 2 } }, text: 'Revelation：意志(4)。失败受 2 伤害。' }, 2),
    rep({ id: '01168', name: '朦胧之雾', type: 'treachery', effect: 'rtrMistyFog', text: 'Revelation：附属到你的地点（每地点限 1 张）。所附属地点隐藏值 +2。强制—该地点被成功调查后：弃掉朦胧之雾。' }, 2),
    rep({ key: 'rtrWizard', id: '01170', name: '密会巫师', type: 'enemy' }, 1),
    rep({ id: '01173', name: '乘暗之翼', type: 'treachery', effect: 'rtrWings', text: 'Revelation：意志(4)。失败受 1 伤害、1 恐惧，然后移动到中央地点。' }, 2),
    rep({ id: '01174', name: '上锁的门', type: 'treachery', effect: 'rtrLockedDoor', text: 'Revelation：附属到线索最多且没有上锁的门的地点。所附属地点不能被调查。[行动]：武力(4)或敏捷(4)破门，成功弃掉上锁的门。' }, 2),
    rep({ key: 'rtrByakhee', id: '01175', name: '尖叫的拜亚基', type: 'enemy' }, 2)
  );

  function playerById(state, id) { return (state.players || []).find((p) => String(p.id) === String(id)); }
  function per(state) { return Math.max(1, (state.players || []).length); }
  function photo(state) { return (state.storyAssets || []).find((a) => a.key === PHOTO); }
  function isWendy(inv) { return inv && inv.id === WENDY; }
  function suspectEnemies(state) {
    return (state.enemies || []).filter((e) => e && e.health > 0 && SUSPECTS[e.cardId] && e.key !== MOB);
  }
  function hideoutsInPlay(state) {
    return Object.keys(state.locations || {}).filter((id) => state.locations[id]
      && state.locations[id].rtrHideout && state.locations[id].inPlay !== false);
  }
  function leadCandidates(state) {
    return suspectEnemies(state).length + hideoutsInPlay(state).length;
  }
  function playersAt(state, locId) {
    return (state.players || []).filter((p) => !p.defeated && !p.resigned && p.location === locId);
  }
  function groupClues(state, locId) {
    return playersAt(state, locId).reduce((n, p) => n + (Number(p.clues) || 0), 0);
  }
  function spendGroupClues(state, locId, need) {
    let left = Math.max(0, Number(need) || 0);
    const pool = playersAt(state, locId).slice().sort((a, b) => (Number(b.clues) || 0) - (Number(a.clues) || 0));
    for (const p of pool) {
      const take = Math.min(left, Number(p.clues) || 0);
      if (take > 0) { p.clues -= take; left -= take; }
      if (left <= 0) break;
    }
    return left <= 0;
  }
  function shuffleLocal(arr, rng) {
    const r = rng || Math.random;
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  function countLeads(state) {
    return (state.victoryDisplay || []).filter((v) => v && v.rtrLead).length;
  }
  function addVictory(state, rec) {
    state.victoryDisplay = state.victoryDisplay || [];
    if (!state.victoryDisplay.some((v) => v.uid === rec.uid)) state.victoryDisplay.push(rec);
  }
  function leadStatus(state) {
    return { deck: (state.rtrLeadsDeck || []).length, victory: countLeads(state), field: leadCandidates(state) };
  }

  /* ---------- 线索、嫌犯与窝点 ---------- */

  function suspectAbility(e) {
    const p = e.parley || {};
    let label = '谈判';
    if (p.stat) label = '谈判：' + ({ agi: '敏捷', will: '意志', int: '智力' }[p.stat] || p.stat) + '(' + p.difficulty + ')';
    else if (p.resources) label = '谈判：花费 ' + p.resources + ' 资源';
    else if (p.discardIcons) label = '谈判：弃掉至少 ' + p.discardIcons + ' 个技能图标';
    return {
      type: 'parleyFree', cost: 1, label,
      canUse: function (state, inv, enemy) {
        if (p.resources && (Number(inv.resources) || 0) < p.resources) {
          this.disabledText = '需要 ' + p.resources + ' 资源才能谈判';
          return false;
        }
        if (p.discardIcons && cardIcons(inv) < p.discardIcons) {
          this.disabledText = '手牌中的技能图标不足 ' + p.discardIcons + ' 个';
          return false;
        }
        return true;
      },
      disabledText: p.resources ? '资源不够' : '手牌技能图标不够'
    };
  }

  function cardIconsOf(id) {
    const c = (E.CARDS && E.CARDS[id]) || {};
    if (Array.isArray(c.skillIcons)) return c.skillIcons.length;
    if (Array.isArray(c.icons)) return c.icons.length;
    if (typeof c.icons === 'string') return Math.max(1, c.icons.length);
    const statIcons = ['will', 'int', 'combat', 'agi'].reduce((n, k) => n + (Number(c[k]) || 0), 0);
    return Math.max(c.type ? 1 : 0, statIcons);
  }
  function cardIcons(inv) {
    return (inv.hand || []).reduce((n, id) => n + cardIconsOf(id), 0);
  }

  function spawnSuspect(state, card) {
    const def = SUSPECTS[card.cardId || card.id];
    if (!def) return null;
    const e = H.spawnEnemy(state, def.key, def.spawn);
    if (!e) return null;
    const perCount = per(state);
    e.cardId = def.cardId;
    e.subname = def.subname;
    e.name = def.name;
    e.fight = def.fight; e.evade = def.evade; e.health = def.health; e.maxHealth = def.health;
    e.damage = def.damage; e.horror = def.horror;
    e.aloof = !state.rtrAgenda2;
    e.elite = true; e.victory = 0; e.traits = '类人. 嫌犯. 精英. 独特.';
    e.text = def.text;
    e.parley = Object.assign({}, def.parley);
    e.clues = (1 + (state.rtrAgenda2 ? 1 : 0)) * perCount;
    e.engaged = false; e.engagedWith = [];
    e.actionAbility = suspectAbility(e);
    log(state, '嫌犯「' + e.name + '」出现在' + state.locations[def.spawn].name
      + '，带上 ' + e.clues + ' 个线索。');
    return e;
  }

  function addHideout(state, card) {
    const id = typeof card === 'string' ? card : (card && (card.cardId || card.id));
    const def = HIDEOUTS[id];
    if (!def) return null;
    if (state.locations[id]) { state.locations[id].inPlay = true; return state.locations[id]; }
    const perCount = per(state);
    const clueValue = (def.baseClues + (state.rtrAgenda2 ? 1 : 0)) * perCount;
    const loc = Object.assign({}, def, {
      id, inPlay: true, revealed: true, rtrHideout: true,
      clues: clueValue, clues0: clueValue, rtrClueValue: clueValue,
      shroudPerDoom: id === '07072' ? -2 : 0,
      doom: 0, links: def.links.slice()
    });
    state.locations[id] = loc;
    /* 窝点进入时，把连接补成双向。 */
    (loc.links || []).forEach((to) => {
      const other = state.locations[to];
      if (other && (other.links || []).indexOf(id) < 0) other.links.push(id);
    });
    log(state, '窝点「' + loc.name + '」进入场上（遮蔽 ' + loc.shroud + '，线索 ' + clueValue + '）。');
    return loc;
  }

  function addSuspectToVictory(state, e) {
    if (!e || !SUSPECTS[e.cardId]) return false;
    const def = SUSPECTS[e.cardId];
    addVictory(state, {
      uid: 'rtrLead-' + def.cardId, id: def.cardId, cardId: def.cardId,
      name: def.name, victory: 0, source: 'rtrLead', rtrLead: true, kind: 'suspect'
    });
    state.enemies = (state.enemies || []).filter((x) => x !== e);
    (state.players || []).forEach((p) => {
      p.engagedWith = (p.engagedWith || []).filter((id) => id !== e.id);
    });
    log(state, '「' + e.name + '」被加入胜利区。');
    ensureLeadInPlay(state);
    return true;
  }

  function addHideoutToVictory(state, loc) {
    if (!loc || !loc.rtrHideout) return false;
    addVictory(state, {
      uid: 'rtrLead-' + loc.id, id: loc.id, cardId: loc.id,
      name: loc.name, victory: 0, source: 'rtrLead', rtrLead: true, kind: 'hideout'
    });
    Object.keys(state.locations || {}).forEach((id) => {
      const l = state.locations[id];
      if (l) l.links = (l.links || []).filter((x) => x !== loc.id);
    });
    loc.inPlay = false; loc.revealed = false; loc.clues = 0;
    log(state, '窝点「' + loc.name + '」被加入胜利区。');
    ensureLeadInPlay(state);
    return true;
  }

  function takeOneClue(state, inv, e) {
    if (!e || (Number(e.clues) || 0) <= 0) {
      addSuspectToVictory(state, e);
      return false;
    }
    e.clues -= 1;
    inv.clues = (Number(inv.clues) || 0) + 1;
    log(state, inv.name + ' 从「' + e.name + '」拿取 1 个线索（剩余 ' + e.clues + '）。');
    if ((Number(e.clues) || 0) <= 0) addSuspectToVictory(state, e);
    return true;
  }

  function startParley(state, inv, e) {
    if (!e || !SUSPECTS[e.cardId]) return { ok: false, msg: '这里没有可谈判的嫌犯' };
    if ((Number(e.clues) || 0) <= 0) {
      addSuspectToVictory(state, e);
      return { ok: true, state };
    }
    const p = e.parley || {};
    if (p.resources) {
      if ((Number(inv.resources) || 0) < p.resources) return { ok: false, msg: '资源不够' };
      inv.resources -= p.resources;
      takeOneClue(state, inv, e);
      return { ok: true, state };
    }
    if (p.discardIcons) {
      if (cardIcons(inv) < p.discardIcons) return { ok: false, msg: '手牌中的技能图标不足' };
      let need = p.discardIcons;
      const hand = (inv.hand || []).slice().sort((a, b) => cardIconsOf(a) - cardIconsOf(b));
      while (need > 0 && hand.length) {
        const id = hand.shift();
        const ix = inv.hand.indexOf(id);
        if (ix >= 0) inv.hand.splice(ix, 1);
        (inv.discard = inv.discard || []).push(id);
        need -= Math.max(1, cardIconsOf(id));
      }
      log(state, inv.name + ' 弃掉手牌与「' + e.name + '」谈判。');
      takeOneClue(state, inv, e);
      return { ok: true, state };
    }
    state.testAction = 'parley';
    const rng = state.rng || Math.random;
    H.runTestThen(state, p.stat || 'agi', Number(p.difficulty) || 2, rng, { inv }, (success) => {
      if (success) takeOneClue(state, inv, e);
      else {
        if (p.failDamage) { H.takeDamage(state, inv, p.failDamage); log(state, e.name + '：谈判失败，受 ' + p.failDamage + ' 伤害。'); }
        if (p.failHorror) { H.takeHorror(state, inv, p.failHorror); log(state, e.name + '：谈判失败，受 ' + p.failHorror + ' 恐惧。'); }
        if (!p.failDamage && !p.failHorror) log(state, e.name + '：谈判失败。');
      }
      return { ok: true, state };
    });
    return { ok: true, state };
  }

  /* ---------- 神秘相片 ---------- */

  function photoText(side) {
    if (side === 'back') return '快速：横置。调查所在地点的一处窝点，或翻面。\n快速：所在地点为无线索窝点时，团队花费等于其线索值的线索，将其加入胜利区；其上敌人与调查员移到连接地点。';
    return '快速：横置。与所在地点的一名嫌犯谈判，或翻面。\n快速：所在地点有无线索嫌犯时，团队花费 1/人线索（议程 2 为 2/人），将其加入胜利区。';
  }

  function setPhotoSide(state, side) {
    const sa = photo(state);
    if (!sa) return null;
    sa.face = side === 'back' ? 'back' : 'front';
    sa.cardId = sa.face === 'back' ? '90045b' : '90045a';
    sa.name = '神秘相片（' + (sa.face === 'back' ? '背面：追查窝点' : '正面：寻找父亲') + '）';
    sa.side = sa.face;
    sa.text = photoText(sa.face);
    state.flags = state.flags || {};
    state.flags.rtrPhotoSide = sa.face;
    return sa;
  }

  function ensurePhoto(state) {
    const p = (state.players || []).find((x) => x.id === WENDY);
    if (!p || p.defeated) return;
    state.storyAssets = state.storyAssets || [];
    if (!photo(state)) {
      state.storyAssets.push({
        key: PHOTO, cardId: '90045a', name: '神秘相片（正面：寻找父亲）',
        controller: p.id, location: p.location, exhausted: false, face: 'front',
        side: 'front', text: photoText('front'), permanent: true,
        cannotLeave: true
      });
    }
    if (!state.flags.rtrPhotoSide) setPhotoSide(state, 'front');
    const sa = photo(state);
    if (sa) sa.location = p.location;
  }

  function finishPhotoInvestigate(state, inv, loc, success) {
    if (success) {
      loc.clues = Math.max(0, (Number(loc.clues) || 0) - 1);
      inv.clues = (Number(inv.clues) || 0) + 1;
      log(state, '神秘相片：在' + loc.name + '发现 1 个线索。');
    }
    H.runScenarioHook(state, 'investigate', { location: loc, success: !!success, inv: inv });
    if (loc.clues <= 0) H.checkAct(state);
  }

  function usePhoto(state, inv) {
    const sa = photo(state);
    if (!sa) return { ok: false, msg: '神秘相片不在场上' };
    if (!isWendy(inv)) return { ok: false, msg: '只有温蒂能使用神秘相片' };
    sa.exhausted = true;
    sa.location = inv.location;
    const loc = state.locations[inv.location] || null;
    const options = [];
    if (sa.face === 'front') {
      suspectEnemies(state).filter((e) => e.location === inv.location).forEach((e) => {
        if ((Number(e.clues) || 0) <= 0) {
          options.push({ key: 'rtr:takeSus:' + e.id, label: '花费线索，把「' + e.name + '」加入胜利区' });
        } else if (canStartParley(inv, e)) {
          options.push({ key: 'rtr:parley:' + e.id, label: '快速谈判：' + e.name });
        }
      });
    } else if (loc && loc.rtrHideout) {
      const cost = Math.max(0, Number(loc.rtrClueValue) || 0);
      if ((Number(loc.clues) || 0) > 0) {
        options.push({ key: 'rtr:investigate:' + loc.id, label: '快速调查：' + loc.name });
      } else if (groupClues(state, loc.id) >= cost) {
        options.push({ key: 'rtr:takeHide:' + loc.id, label: '花费 ' + cost + ' 线索，把「' + loc.name + '」加入胜利区' });
      }
    }
    options.push({ key: 'rtr:flip', label: '翻面' });
    state.pendingChoice = {
      id: 'rtrPhotoMenu', inv: inv.id, invName: inv.name,
      q: '神秘相片（' + (sa.face === 'back' ? '背面' : '正面') + '）：选择要做的事',
      options, data: { kind: 'rtrPhotoMenu' }
    };
    return { ok: true, state };
  }

  function canStartParley(inv, e) {
    const p = e.parley || {};
    if (p.resources && (Number(inv.resources) || 0) < p.resources) return false;
    if (p.discardIcons && cardIcons(inv) < p.discardIcons) return false;
    return true;
  }

  function photoTakeSuspect(state, inv, e) {
    const need = (state.rtrAgenda2 ? 2 : 1) * per(state);
    if (groupClues(state, inv.location) < need) return { ok: false, msg: '团队线索不足（需要 ' + need + '）' };
    if (!spendGroupClues(state, inv.location, need)) return { ok: false, msg: '团队线索不足' };
    log(state, '团队花费 ' + need + ' 个线索，用神秘相片收下「' + e.name + '」。');
    addSuspectToVictory(state, e);
    return { ok: true, state };
  }

  function photoTakeHideout(state, inv, loc) {
    const need = Math.max(0, Number(loc.rtrClueValue) || 0);
    if (groupClues(state, loc.id) < need) return { ok: false, msg: '团队线索不足（需要 ' + need + '）' };
    if (!spendGroupClues(state, loc.id, need)) return { ok: false, msg: '团队线索不足' };
    const exits = (loc.links || []).filter((id) => state.locations[id] && state.locations[id].inPlay !== false && !state.locations[id].rtrHideoutAdd);
    if (!exits.length) return { ok: false, msg: '这里没有可移动的连接地点' };
    if (exits.length > 1) {
      state.pendingChoice = {
        id: 'rtrPhotoMove', inv: inv.id, invName: inv.name,
        q: '把调查员和敌人移到哪个连接地点？',
        options: exits.map((id) => ({ key: id, label: state.locations[id].name })),
        data: { kind: 'rtrPhotoMove', loc: loc.id }
      };
      log(state, '团队花费 ' + need + ' 个线索，指定「' + loc.name + '」；等待选择撤离地点。');
      return { ok: true, state };
    }
    return moveOutOfHideout(state, inv, loc, exits[0]);
  }

  function moveOutOfHideout(state, inv, loc, toId) {
    const dest = state.locations[toId];
    if (!dest) return { ok: false, msg: '连接地点不存在' };
    playersAt(state, loc.id).forEach((p) => H.moveInvestigator(state, p, toId, { via: 'rtrPhoto' }));
    (state.enemies || []).filter((e) => e.location === loc.id && e.health > 0).forEach((e) => {
      H.enterEnemyLocation(state, e, toId, { via: 'rtrPhoto' });
    });
    addHideoutToVictory(state, loc);
    log(state, '神秘相片把「' + loc.name + '」加入胜利区，众人撤到' + dest.name + '。');
    return { ok: true, state };
  }

  /* ---------- 迹象牌库 ---------- */

  function buildLeadDeck(state) {
    const cards = [];
    Object.keys(SUSPECTS).forEach((id) => cards.push({ id, cardId: id, name: SUSPECTS[id].name, kind: 'suspect', victory: 0 }));
    Object.keys(HIDEOUTS).forEach((id) => cards.push({ id, cardId: id, name: HIDEOUTS[id].name, kind: 'hideout', victory: 1 }));
    state.rtrLeadsDeck = shuffleLocal(cards, state.rng || Math.random);
    state.rtrLeadsDiscard = [];
    state.rtrLeadsRemoved = [];
    state.rtrSetAsideMonsters = [
      { uid: 'rtrWingedOne', key: 'rtrWingedOne', name: '飞翼者', cardId: '07094', kind: 'monster', victory: 1 },
      { uid: 'rtrNightgaunt#1', key: 'rtrNightgaunt', name: '狩猎夜魇', cardId: '01172', kind: 'monster', victory: 0 },
      { uid: 'rtrNightgaunt#2', key: 'rtrNightgaunt', name: '狩猎夜魇', cardId: '01172', kind: 'monster', victory: 0 }
    ];
  }

  function spawnSetAsideMonster(state, card, rng) {
    let locId = null;
    if (card.key === 'rtrWingedOne') {
      const pool = Object.keys(state.locations || {}).filter((id) => state.locations[id].inPlay !== false);
      pool.sort((a, b) => (Number(state.locations[b].clues) || 0) - (Number(state.locations[a].clues) || 0));
      locId = pool[0] || SQUARE;
    } else {
      /* 夜魇：离所有调查员最远的地点。 */
      let best = SQUARE, bestDist = -1;
      Object.keys(state.locations || {}).forEach((id) => {
        if (state.locations[id].inPlay === false) return;
        let min = 99;
        (state.players || []).filter((p) => !p.defeated).forEach((p) => {
          const d = graphDist(state, p.location, id);
          if (d >= 0) min = Math.min(min, d);
        });
        if (min > bestDist) { bestDist = min; best = id; }
      });
      locId = best;
    }
    const e = H.spawnEnemy(state, card.key, locId);
    if (!e) return null;
    if (card.key === 'rtrWingedOne') { e.victory = 1; e.evade = 0; e.dynamicEvade = true; }
    log(state, '迹象牌库抽出的「' + e.name + '」出现在' + state.locations[locId].name + '。');
    return e;
  }

  function graphDist(state, start, goal) {
    if (start === goal) return 0;
    const q = [[start, 0]], seen = new Set([start]);
    while (q.length) {
      const [cur, d] = q.shift();
      const links = (state.locations[cur] && state.locations[cur].links) || [];
      for (const nxt of links) {
        if (!state.locations[nxt] || state.locations[nxt].inPlay === false || seen.has(nxt)) continue;
        if (nxt === goal) return d + 1;
        seen.add(nxt); q.push([nxt, d + 1]);
      }
    }
    return -1;
  }

  function revealLeadCard(state, card, moveWendy) {
    if (!card) return;
    state.flags = state.flags || {};
    state.flags.lastLead = card.id;
    if (card.kind === 'suspect') {
      const e = spawnSuspect(state, card);
      if (e && moveWendy && isWendy(state.inv)) {
        state.inv.location = e.location;
        const l = state.locations[e.location];
        if (l) l.revealed = true;
      }
    } else if (card.kind === 'hideout') {
      const loc = addHideout(state, card);
      if (loc && moveWendy && isWendy(state.inv)) {
        state.inv.location = loc.id;
        log(state, '温蒂从迹象牌库顶抽出窝点「' + loc.name + '」，从这里开始。');
      }
    } else if (card.kind === 'monster') {
      spawnSetAsideMonster(state, card, state.rng || Math.random);
    }
  }

  function ensureLeadInPlay(state) {
    if (state.phase === 'ended') return false;
    let guard = 0;
    while (leadCandidates(state) === 0 && (state.rtrLeadsDeck || []).length && guard++ < 40) {
      const card = state.rtrLeadsDeck.pop();
      log(state, '场上没有嫌犯或窝点：温蒂从迹象牌库顶抽出「' + card.name + '」。');
      revealLeadCard(state, card, false);
    }
    if (leadCandidates(state) === 0 && !(state.rtrLeadsDeck || []).length) H.checkAct(state);
    return leadCandidates(state) > 0;
  }

  function shuffleSetAsideMonster(state) {
    if (!state.rtrSetAsideMonsters || !state.rtrSetAsideMonsters.length) return false;
    const ix = Math.floor((state.rng || Math.random)() * state.rtrSetAsideMonsters.length);
    const card = state.rtrSetAsideMonsters.splice(ix, 1)[0];
    state.rtrLeadsDeck = state.rtrLeadsDeck || [];
    state.rtrLeadsDeck.push(card);
    shuffleLocal(state.rtrLeadsDeck, state.rng || Math.random);
    log(state, '议程 1a：把「' + card.name + '」洗入迹象牌库。');
    return true;
  }

  function removeAllDoom(state) {
    let removed = Number(state.agenda.doom) || 0;
    state.agenda.doom = 0;
    Object.keys(state.locations || {}).forEach((id) => {
      const l = state.locations[id];
      if (l && (Number(l.doom) || 0) > 0) { removed += Number(l.doom); l.doom = 0; }
    });
    (state.enemies || []).forEach((e) => {
      if ((Number(e.doom) || 0) > 0) { removed += Number(e.doom); e.doom = 0; }
    });
    log(state, '议程 1a：移除场上全部毁灭标记（共 ' + removed + ' 个）。');
  }

  /* ---------- 设置 ---------- */

  function setup(state, ctx) {
    const rng = (ctx && ctx.rng) || state.rng || Math.random;
    const players = state.players || [];
    const wendy = players.find((p) => p.id === WENDY) || players[0];
    const n = per(state);

    Object.keys(BASE).forEach((id) => {
      const loc = state.locations[id];
      if (!loc) return;
      const def = BASE[id];
      loc.inPlay = true; loc.revealed = true; loc.rtrBase = true;
      loc.clues = (Number(def.clues) || 0) * n;
      loc.clues0 = loc.clues;
      loc.links = (def.links || []).slice();
    });
    Object.keys(HIDEOUTS).forEach((id) => {
      if (state.locations[id] && state.locations[id].inPlay === false) delete state.locations[id];
    });

    players.forEach((p) => { p.location = SQUARE; p.clues = 0; });
    if (state.locations[SQUARE]) state.locations[SQUARE].revealed = true;

    /* 温蒂的平行调查员起始卡。 */
    if (wendy) {
      wendy.assetInstances = wendy.assetInstances || [];
      wendy.assets = wendy.assets || [];
      [['90038', '潮汐信物'], ['90039', '温蒂的护身符（进阶）']].forEach(([id, name]) => {
        if (!wendy.assetInstances.some((a) => String(a.cardId) === id)) {
          wendy.assetInstances.push({ id, cardId: id, name, exhausted: false, permanent: true });
          wendy.assets.push(id);
        }
      });
    }

    buildLeadDeck(state);
    state.rtrAgenda2 = false;
    state.rtrLeadXp = null;
    state.rtrAngryMobSpawned = false;

    /* 规则：先抽迹象牌库顶牌，决定温蒂起始地点。 */
    const top = state.rtrLeadsDeck.pop();
    log(state, '迹象牌库共 12 张；顶牌是「' + top.name + '」。');
    revealLeadCard(state, top, true);
    state.flags = state.flags || {};
    state.flags.rtrStartLead = top.id;
    if (wendy) {
      if (top.kind === 'suspect') {
        const e = suspectEnemies(state).find((x) => x.cardId === top.id);
        wendy.location = e ? e.location : SQUARE;
        log(state, '温蒂从' + (state.locations[wendy.location] || {}).name + '开始。');
      } else if (top.kind === 'hideout') {
        wendy.location = top.id;
        log(state, '温蒂从窝点「' + ((state.locations[top.id] || {}).name || top.id) + '」开始。');
      }
      const l = state.locations[wendy.location];
      if (l) l.revealed = true;
    }

    /* 人数缩放。 */
    let startDoom = 0;
    if (n === 2) startDoom = 1;
    if (n === 3) startDoom = 2;
    if (n >= 4) {
      shuffleSetAsideMonster(state);
      if (n === 5) startDoom = 1;
      if (n === 6) startDoom = 2;
    }
    state.agenda.doom = Math.min(startDoom, state.agenda.max || 3);
    if (startDoom) log(state, n + ' 名调查员：议程 1 以 ' + startDoom + ' 个毁灭标记开始。');

    ensurePhoto(state);
    state.flags.rtrPhotoPending = true;
    state.pendingChoice = {
      id: 'rtrPhotoSide', inv: wendy ? wendy.id : null, invName: wendy ? wendy.name : '温蒂',
      q: '神秘相片：温蒂选择开场时展示哪一面？',
      options: [
        { key: 'front', label: '正面：寻找父亲（快速谈判嫌犯）' },
        { key: 'back', label: '背面：追查窝点（快速调查窝点）' }
      ],
      data: { kind: 'rtrPhotoSide' }
    };

    log(state, '设置：7 个基础地点在场，6 个窝点与 6 名嫌犯在迹象牌库中；3 个怪物放在一边。');
    state.rtrStarted = true;
  }

  /* ---------- 议程与幕 ---------- */

  function agendaDoomGuard(state) {
    if (state.phase === 'ended') return;
    if (state.agenda.stage !== 1) {
      H.advanceAgenda(state);
      return;
    }
    if ((state.agenda.doom || 0) < (state.agenda.max || 3)) return;
    if (shuffleSetAsideMonster(state)) {
      removeAllDoom(state);
      log(state, '议程 1a 因毁灭将要推进：改为重置毁灭，并把一张放一边的怪物洗入迹象牌库。');
      return;
    }
    log(state, '议程 1a：放一边的怪物已用尽，推进议程 1b。');
    H.advanceAgenda(state);
  }

  function agendaAdvanced(state, ctx) {
    if (!ctx || ctx.stage !== 2 || state.flags.rtrAgenda1bResolved) return;
    state.flags.rtrAgenda1bResolved = true;

    const mob = H.spawnEnemy(state, MOB, SQUARE);
    state.rtrAngryMobSpawned = !!mob;
    if (mob) {
      mob.exhausted = true;
      mob.engaged = false;
      mob.engagedWith = [];
      log(state, '议程 1b「问题太多」：愤怒暴民横置出现在印斯茅斯广场。');
    }

    const extra = per(state);
    suspectEnemies(state).forEach((e) => {
      e.clues = (Number(e.clues) || 0) + extra;
      log(state, '议程 1b：在「' + e.name + '」上放 ' + extra + ' 个线索。');
    });
    Object.keys(state.locations || {}).forEach((id) => {
      const l = state.locations[id];
      if (!l || !l.rtrHideout || l.inPlay === false) return;
      l.clues = (Number(l.clues) || 0) + extra;
      log(state, '议程 1b：在窝点「' + l.name + '」上放 ' + extra + ' 个线索。');
    });

    /* 1b 背面结算完，直接进入议程 2。 */
    H.advanceAgenda(state);
  }

  function agenda2Start(state) {
    state.rtrAgenda2 = true;
    state.flags.rtrAgenda2 = true;
    suspectEnemies(state).forEach((e) => {
      e.aloof = false;
      e.engaged = false;
      e.engagedWith = [];
    });
    const perCount = per(state);
    Object.keys(state.locations || {}).forEach((id) => {
      const l = state.locations[id];
      if (!l || !l.rtrHideout || l.inPlay === false) return;
      const def = HIDEOUTS[id] || {};
      l.rtrClueValue = ((Number(def.baseClues) || 0) + 1) * perCount;
      log(state, '议程 2：窝点「' + l.name + '」的线索值 +' + perCount + '（现为 ' + l.rtrClueValue + '）。');
    });
    const mob = (state.enemies || []).find((e) => e.key === MOB && e.health > 0);
    if (mob) {
      mob.cannotBeDefeated = true;
      mob.aloof = false;
      mob.engaged = false;
      mob.engagedWith = [];
      log(state, '议程 2：愤怒暴民不能被击败。');
    }
    log(state, '议程 2「线索渐消」开始：嫌犯失去冷漠，窝点线索值提高，暴民无法被击败。');
  }

  /* ---------- 遭遇效果 ---------- */

  function registerEncounterEffects() {
    if (!E.registerEncounterEffect) return;
    E.registerEncounterEffect('rtrFog', function (state, card, rng, inv) {
      const loc = state.locations[inv.location];
      H.runTestThen(state, 'will', 3, rng, { inv }, function (success) {
        if (!success) H.takeHorror(state, inv, 1);
        if (loc) { loc.shroud = (Number(loc.shroud) || 0) + 1; loc.rtrFog = true; }
        log(state, card.name + '：' + (loc ? loc.name : '当前地点') + ' 遮蔽 +1。');
        return { ok: true, state };
      });
    });
    E.registerEncounterEffect('rtrLook', function (state, card, rng, inv) {
      H.runTestThen(state, 'will', 3, rng, { inv }, function (success) {
        if (!success) {
          H.takeHorror(state, inv, 1);
          inv.intPenalty = Math.max(Number(inv.intPenalty) || 0, 1);
          inv.rtrLookRound = state.round;
        }
        return { ok: true, state };
      });
    });
    E.registerEncounterEffect('rtrLockedDoor', function (state, card, rng, inv) {
      const pool = Object.keys(state.locations || {}).filter((id) => state.locations[id].inPlay !== false)
        .sort((a, b) => (Number(state.locations[b].clues) || 0) - (Number(state.locations[a].clues) || 0));
      const loc = state.locations[pool[0] || inv.location];
      if (loc) {
        loc.lockedDoor = true;
        loc.noInvestigate = true;
        log(state, card.name + ' 附属于' + loc.name + '：该地点不能被调查。');
      }
    });
    E.registerEncounterEffect('rtrWings', function (state, card, rng, inv) {
      H.runTestThen(state, 'will', 4, rng, { inv }, function (success) {
        if (!success) {
          H.takeDamage(state, inv, 1);
          H.takeHorror(state, inv, 1);
          if (inv.location !== SQUARE) H.moveInvestigator(state, inv, SQUARE, { via: 'rtrWings' });
          log(state, card.name + '：被夜魇抓走，带到印斯茅斯广场。');
        }
        return { ok: true, state };
      });
    });
    E.registerEncounterEffect('rtrMistyFog', function (state, card, rng, inv) {
      const loc = state.locations[inv.location];
      if (!loc || loc.rtrMistyFog) return;
      loc.rtrMistyFog = true;
      loc.shroud = (Number(loc.shroud) || 0) + 2;
      log(state, card.name + ' 附属于' + loc.name + '：隐藏值 +2。');
    });
  }

  /* ---------- 地点能力 ---------- */

  function locationAbilitiesFor(state, loc, inv) {
    if (!loc) return [];
    const out = [];
    if (loc.lockedDoor) {
      out.push({
        label: '行动：武力(4)破门，成功弃掉上锁的门', cost: 1,
        can: function () { return null; },
        use: function (st, iv) {
          H.runTestThen(st, 'combat', 4, st.rng || Math.random, { inv: iv }, function (ok) {
            if (!ok) return;
            loc.lockedDoor = false;
            loc.noInvestigate = false;
            log(st, iv.name + ' 撞开了上锁的门。');
          });
          return { text: '你撞向门板' };
        }
      });
      out.push({
        label: '行动：敏捷(4)撬锁，成功弃掉上锁的门', cost: 1,
        can: function () { return null; },
        use: function (st, iv) {
          H.runTestThen(st, 'agi', 4, st.rng || Math.random, { inv: iv }, function (ok) {
            if (!ok) return;
            loc.lockedDoor = false;
            loc.noInvestigate = false;
            log(st, iv.name + ' 撬开了门锁。');
          });
          return { text: '你摆弄门锁' };
        }
      });
    }
    if (loc.id === '07064' && !state.flags.rtrGilmanUsed) {
      out.push({
        label: '吉尔曼旅馆：治愈 2 伤害/恐惧（每局一次）', cost: 1,
        can: function () { return state.flags.rtrGilmanUsed ? '已经使用过' : null; },
        use: function () {
          state.flags.rtrGilmanUsed = true;
          let left = 2;
          const d = E.healInvestigator(state, inv, 'damage', Math.min(left, Number(inv.damage) || 0));
          left -= d;
          if (left > 0) E.healInvestigator(state, inv, 'horror', Math.min(left, Number(inv.horror) || 0));
          return { text: '吉尔曼旅馆：治愈了 2 点伤害/恐惧。' };
        }
      });
    }
    if (loc.id === '07067' && !state.flags.rtrGroceryUsed) {
      out.push({
        label: '食品店：从牌库顶 6 张找 1 张道具（每局一次）', cost: 1,
        can: function () { return state.flags.rtrGroceryUsed ? '已经使用过' : null; },
        use: function () {
          state.flags.rtrGroceryUsed = true;
          const deck = inv.deck || [];
          const take = deck.splice(Math.max(0, deck.length - 6), Math.min(6, deck.length));
          const ix = take.findIndex((id) => (E.CARDS[id] || {}).type === 'asset');
          if (ix >= 0) {
            const id = take.splice(ix, 1)[0];
            inv.hand.push(id);
            shuffleLocal(take, state.rng || Math.random);
            inv.deck = take.concat(deck);
            log(state, inv.name + ' 在食品店找到「' + ((E.CARDS[id] || {}).name || id) + '」。');
            return { text: '找到 1 张道具' };
          }
          inv.deck = take.concat(deck);
          return { text: '食品店没有找到道具' };
        }
      });
    }
    if (loc.id === '07068' && !state.flags.rtrBridgeUsed) {
      out.push({
        label: '鱼街桥：获得 4 资源（每局一次）', cost: 2,
        can: function () { return state.flags.rtrBridgeUsed ? '已经使用过' : null; },
        use: function () {
          state.flags.rtrBridgeUsed = true;
          inv.resources = (Number(inv.resources) || 0) + 4;
          return { text: '鱼街桥：获得 4 资源' };
        }
      });
    }
    if (loc.id === '07075' && !state.flags.rtrNewChurchUsed) {
      out.push({
        label: '新教堂绿地：查看迹象牌库顶牌（每局一次）', cost: 2,
        can: function () {
          if (state.flags.rtrNewChurchUsed) return '已经使用过';
          if ((Number(loc.clues) || 0) > 0) return '这里还有线索';
          return null;
        },
        use: function () {
          state.flags.rtrNewChurchUsed = true;
          const top = (state.rtrLeadsDeck || []).slice(-1)[0];
          if (!top) return { text: '迹象牌库已空' };
          if (Number(top.victory) || 0) {
            log(state, '新教堂绿地：顶牌「' + top.name + '」有胜利 X，保留在牌库顶。');
            return { text: '顶牌有胜利 X，留在牌库顶' };
          }
          state.rtrLeadsDeck.pop();
          (state.rtrLeadsRemoved = state.rtrLeadsRemoved || []).push(top);
          log(state, '新教堂绿地：顶牌「' + top.name + '」没有胜利 X，被弃掉。');
          return { text: '弃掉 1 张没有胜利 X 的迹象牌' };
        }
      });
    }
    return out;
  }

  /* ---------- 场景 ---------- */

  const SCENARIO = {
    id: 'oa_90041',
    name: '赤潮升涌',
    subtitle: 'Red Tide Rising',
    chapter: '平行调查员挑战',
    fidelity: 'manual',
    requiredInvestigators: [WENDY],
    start: SQUARE,
    xp: 0,
    xpOnLose: true,
    intro: '温蒂·亚当斯收到一张父亲的照片。照片背面写着：“别来找我。”可她还是来到了印斯茅斯。',
    winText: '你从迹象牌库里拼出了父亲的去向，红潮暂时退去。',
    loseText: '暴民吞没了印斯茅斯，父亲的线索也随红潮消失。',
    cluesPerInvestigator: true,
    chaosBag: ['+1', '0', '0', '-1', '-1', '-2', '-2', '-3', '-4',
      'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto', 'elder'],
    tokenLabels: { elder_thing: '旧日支配者', elder: '古神印记' },
    canResign: true,
    resignAt: [SQUARE],
    resignResolution: 'R1',
    locations: BASE,
    encounters: ENCOUNTERS,
    act: [{
      cardId: '90044',
      label: '第一幕：寻找爸爸',
      clues: 0,
      manualAdvance: false,
      manualAdvanceText: '迹象牌库抽空且场上没有嫌犯或窝点时才能推进。',
      autoAdvance: {
        custom: function (state) {
          return !(state.rtrLeadsDeck || []).length && leadCandidates(state) === 0;
        }
      },
      resolution: 'R1',
      resolutionTitle: '第一幕结束',
      action: null
    }],
    agenda: [
      { cardId: '90042', label: '议程 1a：新来的女孩', doom: 3 },
      { cardId: '90042b', label: '议程 1b：问题太多', doom: 3 },
      { cardId: '90043', label: '议程 2：线索渐消', doom: 9, resolution: 'R2', resolutionTitle: '议程 2：时间耗尽' }
    ],
    resolutions: {
      R1: {
        result: 'win',
        text: 'R1 · 父亲的回音：你从迹象牌库里拼出了真相，红潮暂时退去。',
        apply: function (state) {
          const n = countLeads(state);
          const xpWendy = Math.max(0, n - 3);
          const xpOthers = Math.max(0, n - 5);
          state.rtrLeadXp = { cards: n, wendy: xpWendy, others: xpOthers };
          state.rtrFinalXp = state.players.length === 1 ? xpWendy : xpOthers;
          state.xpAwardOverride = (Number(state.xpAwardOverride) || 0) + state.rtrFinalXp;
          state.flags = state.flags || {};
          state.flags.rtrR1 = true;
          if (state.flags.rtrWendyDefeated) {
            state.flags.rtrMustUpgradeAbandoned = true;
            log(state, 'R1：温蒂曾被击败，必须升级《遗弃与孤独》或降级进阶护身符。');
          } else {
            state.flags.rtrMayUpgradeAmulet = true;
            state.flags.rtrMayDowngradeAbandoned = true;
            log(state, 'R1：温蒂未被击败，可以升级护身符，或降级进阶《遗弃与孤独》。');
          }
          log(state, 'R1 经验：胜利区 ' + n + ' 张迹象牌；温蒂 ' + xpWendy + ' XP，其他调查员 ' + xpOthers + ' XP。');
        }
      },
      R2: {
        result: 'lose',
        text: 'R2 · 红潮淹没：暴民和红潮吞没了印斯茅斯，你只带着那张照片离开。',
        apply: function (state) {
          const n = countLeads(state);
          const xpWendy = Math.max(0, n - 3);
          const xpOthers = Math.max(0, n - 5);
          state.rtrLeadXp = { cards: n, wendy: xpWendy, others: xpOthers };
          state.rtrFinalXp = state.players.length === 1 ? xpWendy : xpOthers;
          state.xpAwardOverride = (Number(state.xpAwardOverride) || 0) + state.rtrFinalXp;
          state.flags = state.flags || {};
          state.flags.rtrR2 = true;
          state.flags.rtrMustUpgradeAbandoned = true;
          log(state, 'R2：温蒂必须升级《遗弃与孤独》，或降级进阶护身符。');
          log(state, 'R2 经验：胜利区 ' + n + ' 张迹象牌；温蒂 ' + xpWendy + ' XP，其他调查员 ' + xpOthers + ' XP。');
        }
      }
    },
    setup: setup,
    agendaDoomGuard: agendaDoomGuard,
    statusFor: function (state) {
      const st = leadStatus(state);
      const out = [
        '迹象牌库 ' + st.deck + ' · 场上候选 ' + st.field,
        '胜利区 ' + st.victory + '/12',
        '议程 ' + (state.agenda.stage === 1 ? '1a' : (state.agenda.stage === 2 ? '1b（立即结算）' : '2'))
          + '：毁灭 ' + (state.agenda.doom || 0) + '/' + (state.agenda.max || 0),
        '放一边的怪物 ' + ((state.rtrSetAsideMonsters || []).length) + '/3'
      ];
      const sa = photo(state);
      if (sa) out.push('神秘相片：' + (sa.face === 'back' ? '背面' : '正面') + (sa.exhausted ? ' · 已横置' : ' · 可快速使用'));
      const mob = (state.enemies || []).find((e) => e.key === MOB && e.health > 0);
      if (mob) out.push('愤怒暴民：' + mob.health + '/' + mob.maxHealth + (mob.cannotBeDefeated ? ' · 不可击败' : ''));
      return out;
    },
    actProgress: function (state) {
      const st = leadStatus(state);
      return {
        label: '迹象牌库 ' + st.deck + ' · 胜利区 ' + st.victory + '/12 · 场上候选 ' + st.field,
        value: st.victory, max: 12
      };
    },
    storyAbilityFor: function (state, sa, inv) {
      if (!sa || sa.key !== PHOTO) return null;
      if (!isWendy(inv)) return null;
      return {
        label: '使用神秘相片（' + (sa.face === 'back' ? '背面' : '正面') + '，快速）',
        cost: 0,
        can: function (s, who, asset) {
          if (asset.exhausted) return '神秘相片已横置，等待下个维护阶段';
          if (s.phase !== 'investigation') return '现在不是行动阶段';
          return null;
        },
        use: function (s, who, asset) { return usePhoto(s, who); }
      };
    },
    hooks: {
      setup: setup,
      choiceResolved: function (state, ctx) {
        const inv = playerById(state, ctx.invId || ctx.inv);
        if (ctx.id === 'rtrPhotoSide') {
          if (ctx.choice === 'back') setPhotoSide(state, 'back');
          else setPhotoSide(state, 'front');
          state.flags.rtrPhotoPending = false;
          log(state, '温蒂选择神秘相片的' + (ctx.choice === 'back' ? '背面。' : '正面。'));
          return;
        }
        if (!inv) return;
        if (ctx.id === 'rtrPhotoMenu') {
          const parts = String(ctx.choice || '').split(':');
          const action = parts[0] + ':' + parts[1];
          const arg = parts.slice(2).join(':');
          const sa = photo(state);
          if (action === 'rtr:flip') {
            setPhotoSide(state, sa && sa.face === 'back' ? 'front' : 'back');
            log(state, '神秘相片翻面：现在是' + (photo(state).face === 'back' ? '背面' : '正面') + '。');
            return;
          }
          if (action === 'rtr:parley') {
            const e = suspectEnemies(state).find((x) => x.id === arg);
            if (e) startParley(state, inv, e);
            return;
          }
          if (action === 'rtr:takeSus') {
            const e = suspectEnemies(state).find((x) => x.id === arg);
            if (e) photoTakeSuspect(state, inv, e);
            return;
          }
          if (action === 'rtr:investigate') {
            const loc = state.locations[arg];
            if (loc) {
              H.runTestThen(state, 'int', Number(loc.shroud) || 0, state.rng || Math.random, { inv, investigate: true },
                function (success) { finishPhotoInvestigate(state, inv, loc, success); return { ok: true, state }; });
            }
            return;
          }
          if (action === 'rtr:takeHide') {
            const loc = state.locations[arg];
            if (loc) photoTakeHideout(state, inv, loc);
            return;
          }
        }
        if (ctx.id === 'rtrPhotoMove') {
          const loc = state.locations[ctx.data && ctx.data.loc];
          if (loc) moveOutOfHideout(state, inv, loc, ctx.choice);
        }
      },
      turnStart: function (state) {
        const sa = photo(state);
        if (sa) sa.exhausted = false;
      },
      roundEnd: function (state) {
        const sa = photo(state);
        if (sa) sa.exhausted = false;
      },
      investigatorEnterLocation: function (state, ctx) {
        if (ctx && ctx.inv && isWendy(ctx.inv)) {
          const sa = photo(state);
          if (sa) sa.location = ctx.location && ctx.location.id ? ctx.location.id : ctx.to;
        }
      },
      parleyClue: function (state, ctx) {
        if (ctx && ctx.enemy && ctx.inv) startParley(state, ctx.inv, ctx.enemy);
      },
      investigate: function (state, ctx) {
        if (!ctx || !ctx.location) return;
        const loc = ctx.location;
        const inv = ctx.inv;
        const last = state.lastTest || {};
        const by = Number(last.total != null && last.difficulty != null
          ? (Number(last.total) - Number(last.difficulty))
          : (Number(last.by) || 0)) || 0;
        if (loc.id === '07070' && ctx.success && (Number(loc.clues) || 0) <= 0 && !loc.rtrOrderTriggered) {
          loc.rtrOrderTriggered = true;
          const top = (state.rtrLeadsDeck || []).pop();
          if (top) {
            (state.rtrLeadsRemoved = state.rtrLeadsRemoved || []).push(top);
            log(state, '达贡秘仪会：最后一个线索被拿走后，迹象牌库顶牌「' + top.name + '」被移出游戏。');
            ensureLeadInPlay(state);
          } else log(state, '达贡秘仪会：迹象牌库已空。');
        }
        if (loc.id === '07073' && ctx.success && by >= 3) {
          log(state, '水街大宅：以 3+ 差值成功调查，抽取遭遇牌。');
          H.drawEncounter(state, state.rng || Math.random, inv, {});
        }
        if (loc.id === '07066' && ctx.success && by >= 3 && !loc.rtrHarbourLookedRound) {
          loc.rtrHarbourLookedRound = state.round;
          const top = (state.rtrLeadsDeck || []).slice(-1)[0];
          if (top) log(state, '印斯茅斯港：查看迹象牌库顶牌「' + top.name + '」，然后洗牌。');
          shuffleLocal(state.rtrLeadsDeck || [], state.rng || Math.random);
        }
        if (loc.id === '07069' && !ctx.success) {
          const top = (state.encounter && state.encounter.deck || []).pop();
          if (top) {
            (state.rtrLeadsDeck = state.rtrLeadsDeck || []).push({
              id: top.id, cardId: top.id, name: top.name, kind: 'encounter', victory: 0
            });
            log(state, '小书店：调查失败，遭遇牌「' + top.name + '」被洗入迹象牌库。');
            shuffleLocal(state.rtrLeadsDeck, state.rng || Math.random);
          }
        }
        if (loc.id === '07072' && !ctx.success) {
          loc.doom = (Number(loc.doom) || 0) + 1;
          log(state, '临岸贫民窟：调查失败，在这里放 1 个毁灭标记（当前 ' + loc.doom + '）。');
        }
      },
      enemyDefeated: function (state, ctx) {
        const e = ctx && ctx.enemy;
        if (!e || e.key === MOB) return;
        const jail = state.locations['07074'];
        if (jail && e.location === '07074' && jail.inPlay !== false) {
          (state.rtrLeadsDeck = state.rtrLeadsDeck || []).push({
            uid: 'rtrRecycled-' + e.id, key: e.key, cardId: e.cardId,
            name: e.name, kind: 'monster', victory: Number(e.victory) || 0
          });
          shuffleLocal(state.rtrLeadsDeck, state.rng || Math.random);
          log(state, '印斯茅斯监狱：被击败的「' + e.name + '」被洗回迹象牌库。');
        }
      },
      enemyEvaded: function (state, ctx) {
        const e = ctx && ctx.enemy;
        const inv = ctx && ctx.inv;
        if (!e || e.key !== MOB || !isWendy(inv)) return;
        const loc = state.locations[e.location];
        if (!loc || (Number(loc.clues) || 0) <= 0) return;
        loc.clues -= 1;
        inv.clues = (Number(inv.clues) || 0) + 1;
        log(state, '温蒂闪避愤怒暴民后，在' + loc.name + '发现 1 个线索。');
      },
      investigatorDefeated: function (state, ctx) {
        const inv = ctx && ctx.inv;
        if (!inv || !isWendy(inv)) return;
        state.flags = state.flags || {};
        state.flags.rtrWendyDefeated = true;
        state.storyAssets = (state.storyAssets || []).filter((a) => a.key !== PHOTO);
        log(state, '温蒂被击败：神秘相片离开游戏，剩余调查员只能放弃。');
      },
      agendaAdvanced: agendaAdvanced,
      agenda2Start: agenda2Start,
      enemyBonus: function (state, e, key) {
        if (!e) return 0;
        if (e.location === '07071' && /类人/.test(String(e.traits || '')) && (key === 'enemyFightBonus' || key === 'enemyEvadeBonus')) return 2;
        if (e.dynamicEvade && key === 'enemyEvadeBonus') {
          const loc = state.locations[e.location];
          return Math.max(0, Number(loc && loc.shroud) || 0);
        }
        return 0;
      }
    },
    onAllDefeated: function (state) {
      if (state.pendingResolution) return;
      state.pendingResolution = {
        id: 'rtr-all-defeated', title: 'R2 · 红潮淹没',
        text: '调查员全部倒下，红潮吞没了印斯茅斯。',
        choices: ['R2']
      };
      log(state, '调查员全部倒下：进入 R2。');
    },
    how: '温蒂专属挑战剧本。7 个基础地点在场，12 张迹象牌（6 嫌犯 + 6 窝点）洗成迹象牌库；用谈判/调查清空线索，再用神秘相片把无线索的嫌犯或窝点加入胜利区。迹象牌库抽空且场上没有候选时推进 R1。'
  };

  /* 地点能力入口。 */
  SCENARIO.locationAbilitiesFor = locationAbilitiesFor;

  /* 议程 2 进入时立即处理（stage 3）。 */
  const origAgendaAdvanced = SCENARIO.hooks.agendaAdvanced;
  SCENARIO.hooks.agendaAdvanced = function (state, ctx) {
    if (ctx && ctx.stage === 3) agenda2Start(state);
    return origAgendaAdvanced ? origAgendaAdvanced(state, ctx) : undefined;
  };
  SCENARIO.hooks.mythosEnd = function (state) {
    (state.enemies || []).forEach(function (e) {
      if (e && e.health > 0 && String(e.cardId || e.card) === '01170') {
        e.doom = (Number(e.doom) || 0) + 1;
        log(state, '密会巫师上放置 1 个毁灭标记。');
      }
    });
  };
  SCENARIO.hooks.clueGained = function (state, ctx) {
    var loc = ctx && ctx.location;
    if (!loc || !loc.rtrMistyFog) return;
    loc.rtrMistyFog = false;
    loc.shroud = Math.max(0, (Number(loc.shroud) || 0) - 2);
    log(state, loc.name + ' 被成功调查，朦胧之雾散去。');
  };

  /* ---------- 卡牌事实 ---------- */

  const CARDS = {
    '90037': { id: '90037', name: '温蒂·亚当斯', type: 'investigator', subname: '平行调查员', faction: 'survivor', traits: '调查员. 幸存者', text: '平行温蒂。每回合第一次检定失败时，可以重抽一个混沌标记（自动失败除外）。' },
    '90038': { id: '90038', name: '潮汐信物', type: 'asset', faction: 'survivor', traits: '道具. 信物', cost: 0, text: '温蒂的起始信物。' },
    '90039': { id: '90039', name: '温蒂的护身符', type: 'asset', subname: '进阶', faction: 'survivor', traits: '道具. 护身符', cost: 2, text: '进阶签名卡。' },
    '90040': { id: '90040', name: '遗弃与孤独', type: 'asset', subname: '进阶', faction: 'survivor', traits: '弱点. 签名', text: '进阶签名弱点。' },
    '90041': { id: '90041', name: '赤潮升涌', type: 'scenario', subname: 'Red Tide Rising', text: '温蒂·亚当斯专属挑战剧本。' },
    '90042': {
      id: '90042', name: '新来的女孩', type: 'agenda', subname: 'The New Girl', doom: 3,
      text: '议程 1a。强制：当本议程因毁灭标记达到阈值而将要推进时，改为移除场上所有毁灭标记，并将一张放一边的怪物敌人洗入迹象牌库。然后，若放一边没有怪物敌人，推进到议程 1b。',
      back_name: '问题太多', back_text: 'Revelation：在印斯茅斯广场横置生成愤怒暴民。在每个在场的嫌犯和窝点上放 1/人线索。'
    },
    '90042b': { id: '90042b', name: '问题太多', type: 'agenda', subname: 'Too Many Questions', text: '在印斯茅斯广场横置生成愤怒暴民；在每个在场的嫌犯和窝点上放 1/人线索。' },
    '90043': {
      id: '90043', name: '线索渐消', type: 'agenda', subname: 'Trail Goes Cold', doom: 9,
      text: '议程 2。愤怒暴民不能被击败。温蒂闪避愤怒暴民后，可以在其地点发现 1 个线索。所有嫌犯失去冷漠；嫌犯进入场上时多带 1/人线索；所有窝点的线索值 +1/人。',
      back_name: '时间耗尽', back_text: 'R2。'
    },
    '90043b': { id: '90043b', name: '时间耗尽', type: 'agenda', subname: 'Out of Time', text: 'R2。' },
    '90044': {
      id: '90044', name: '寻找爸爸', type: 'act', subname: 'Searching for Dad',
      text: '目标：嫌犯和窝点只能通过神秘相片进入胜利区。若场上没有嫌犯或窝点，温蒂从迹象牌库顶抽牌直到抽出嫌犯或窝点。若迹象牌库为空，推进 R1。',
      back_name: '就是他！', back_text: 'R1。'
    },
    '90044b': { id: '90044b', name: '就是他！', type: 'act', subname: "It's Him!", text: 'R1。' },
    '90045a': {
      id: '90045a', name: '神秘相片', type: 'asset', subname: '正面：寻找父亲', traits: '道具. 剧情.',
      text: '快速：横置。与所在地点的一名嫌犯谈判，或翻面。\n快速：所在地点有无线索嫌犯时，团队花费 1/人线索（议程 2 为 2/人），将其加入胜利区。'
    },
    '90045b': {
      id: '90045b', name: '神秘相片', type: 'asset', subname: '背面：追查窝点', traits: '道具. 剧情.',
      text: '快速：横置。调查所在地点的一处窝点，或翻面。\n快速：所在地点为无线索窝点时，团队花费等于其线索值的线索，将其加入胜利区；其上敌人与调查员移到连接地点。'
    },
    '07062b': {
      id: '07062b', name: '愤怒暴民', type: 'enemy', subname: '被煽动的镇民', traits: '类人. 暴民. 群体.',
      fight: 3, evade: 3, health: 4, damage: 1, horror: 1,
      text: '猎手。巨大。报复。伤害 +4/人。不能进行趁乱攻击。议程 2 期间不能被击败。'
    }
  };
  Object.keys(SUSPECTS).forEach((id) => {
    const d = SUSPECTS[id];
    CARDS[id] = {
      id, name: d.name, subname: d.subname, type: 'enemy', traits: '类人. 嫌犯. 精英. 独特.',
      fight: d.fight, evade: d.evade, health: d.health, damage: d.damage, horror: d.horror,
      text: d.text
    };
  });
  Object.keys(BASE).forEach((id) => {
    const d = BASE[id];
    CARDS[id] = { id, name: d.name, type: 'location', traits: d.traits, shroud: d.shroud, clues: d.clues, text: d.text };
  });
  Object.keys(HIDEOUTS).forEach((id) => {
    const d = HIDEOUTS[id];
    CARDS[id] = { id, name: d.name, type: 'location', traits: d.traits, shroud: d.shroud, clues: d.baseClues, victory: 1, text: d.text };
  });
  CARDS['07094'] = { id: '07094', name: '飞翼者', type: 'enemy', traits: '怪物. 生物. 独特.', fight: 3, health: 5, evade: 0, damage: 1, horror: 1, victory: 1, text: ENEMIES.rtrWingedOne.text };
  CARDS['07095'] = { id: '07095', name: '印斯茅斯之雾', type: 'treachery', traits: '雾气.', text: 'Reality：意志(3)。失败受 1 恐惧，当前地点遮蔽 +1。' };

  E.registerContent({
    cards: CARDS,
    investigators: [{
      id: WENDY,
      name: '温蒂·亚当斯',
      role: '记者（平行）',
      subname: '平行调查员',
      color: '#2f9e63',
      faction: 'survivor',
      stats: { will: 3, int: 3, combat: 2, agi: 4 },
      health: 7, sanity: 7,
      ability: 'wendy',
      abilityText: '每回合第一次检定失败时，自动重抽一个混沌标记（自动失败除外）。',
      elderSignBonus: 1,
      deck: ['knife', 'revolver', 'flashlight', 'charm', 'ally', 'medkit', 'calm', 'insight', 'insight', 'dash', 'dash', 'vicious', 'windfall', 'windfall', 'lucky', 'notes', 'pistol', 'book']
    }],
    enemies: ENEMIES,
    scenarios: { oa_90041: SCENARIO },
    tokenLabels: { elder_thing: '旧日支配者', elder: '古神印记' }
  });

  if (E.registerScenarioCards) E.registerScenarioCards(CARDS);

  registerEncounterEffects();

  /* ---------- 给页面/测试的可读入口 ---------- */
  SCENARIO.addHideout = addHideout;
  SCENARIO.revealLead = revealLeadCard;
  SCENARIO.ensureLeadInPlay = ensureLeadInPlay;
  SCENARIO.addSuspectToVictory = addSuspectToVictory;
  SCENARIO.addHideoutToVictory = addHideoutToVictory;
  SCENARIO.startParley = startParley;
  SCENARIO.photoTakeSuspect = photoTakeSuspect;
  SCENARIO.photoTakeHideout = photoTakeHideout;
  SCENARIO.moveOutOfHideout = moveOutOfHideout;
  SCENARIO.setPhotoSide = setPhotoSide;
  SCENARIO.leadStatus = leadStatus;
  SCENARIO.baseLocations = BASE;
  SCENARIO.hideouts = HIDEOUTS;
  SCENARIO.suspects = SUSPECTS;
})();
