/* 诡镇奇谈 · The Circle Undone / 圆环无烬
 *
 * 手工 1:1 声明式配置。已完成官方顺序前三章：
 *   05043 暮色庄园失踪事件（序章）
 *   05050 巫异时刻
 *   05065 死亡门前
 *
 * 卡面事实来自 arkham-official-tcu-cards.js（中文卡面 + ArkhamDB 数值）。
 * 本文件只写地图、放在一边的卡、幕/议程推进、闹鬼、结局与专属规则。
 */
(function () {
  const E = window.ArkhamEngine;
  if (!E || !E.defineScenario) return;

  const F = () => E.SCENARIO_FACTS || {};
  const fact = (id) => F()[id] || E.CARDS[id] || {};
  const living = (state) => E.helpers.livingPlayers(state);
  const log = (state, text) => E.helpers.log(state, text);
  const shuffle = (arr, rng) => {
    const r = rng || Math.random;
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  };

  /* ---------- 四名序章中立调查员 ---------- */
  const PROLOGUE_INVESTIGATORS = [
    {
      id: '05046', name: '加弗瑞拉·米兹拉克', role: '私人警卫', color: '#b9843c', faction: 'neutral',
      stats: { will: 3, int: 2, combat: 4, agi: 1 }, health: 8, sanity: 4, hidden: true,
      abilityText: '敌人攻击你后，即使攻击被取消：发现你所在地点 1 个线索（每轮一次）。古神印记：+1，治愈 1 伤 1 恐。',
      deck: [], prologueStart: '05079', prologueResources: 1,
      prologueHand: ['03230', '09034', '60120', '08026', '01026'],
      prologueNote: '从维多利亚宴会厅开始；幽灵看守人受 1 点伤害；威胁区放置“愚人的命运”。'
    },
    {
      id: '05047', name: '杰罗姆·戴维斯', role: '约瑟夫的秘书', color: '#4b7fa8', faction: 'neutral',
      stats: { will: 2, int: 4, combat: 1, agi: 3 }, health: 4, sanity: 8, hidden: true,
      abilityText: '同地点调查员抽到诡计时，弃总计至少 2 个智力图标的手牌取消其显现（每轮一次）。古神印记：+1，发现 1 线索。',
      deck: [], prologueStart: '05084', prologueResources: 3,
      prologueHand: ['50003', '60226', '11045', '50004', '02150', '01040', '09057', '05025', '05026', '05026'],
      prologueNote: '从办公室开始；冥府之雾生成在办公室，朦胧之雾附属办公室。'
    },
    {
      id: '05048', name: '瓦伦蒂诺·里瓦斯', role: '富有的慈善家', color: '#9c5b8c', faction: 'neutral',
      stats: { will: 1, int: 3, combat: 2, agi: 4 }, health: 5, sanity: 7, hidden: true,
      abilityText: '技能检定期间花费 2 资源：难度 -1（每轮一次）。古神印记：+1，获得 2 资源。',
      deck: [], prologueStart: '05081', prologueResources: 10,
      prologueHand: ['03234', '02231', '01056', '05029', '05029', '05030', '05030'],
      prologueNote: '从台球室开始；暗影猎犬与你交战；恐怖夜色放在密谋旁。'
    },
    {
      id: '05049', name: '佩妮·怀特', role: '约瑟夫的管家', color: '#5c8a72', faction: 'neutral',
      stats: { will: 4, int: 1, combat: 3, agi: 2 }, health: 7, sanity: 5, hidden: true,
      abilityText: '显现效果期间技能检定成功：发现 1 线索（每轮一次）。古神印记：+1，下次回合可多 1 行动。',
      deck: [], prologueStart: '05083', prologueResources: 2,
      prologueHand: ['50009', '01076', '60528', '01086', '09122', '05037', '05037', '05038', '05038'],
      prologueNote: '从露台开始；怨灵与你交战；黑暗中的低语放在密谋旁。'
    }
  ];
  E.registerContent({ investigators: PROLOGUE_INVESTIGATORS });

  /* ---------- 全部 TCU 遭遇敌人注册 ---------- */
  const ENEMY_DEFS = {};
  Object.keys(F()).forEach((id) => {
    const c = F()[id];
    if (!c || c.type !== 'enemy') return;
    const text = String(c.text || '');
    ENEMY_DEFS['e' + id] = {
      name: c.name, cardId: id,
      fight: Number(c.fight) || 0, evade: Number(c.evade) || 0,
      health: Number(c.health) || 1, healthPerInvestigator: !!c.healthPerInvestigator,
      damage: Number(c.damage) || 0, horror: Number(c.horror) || 0,
      victory: Number(c.victory) || 0,
      traits: c.traits || '', text,
      cultist: /Cultist|邪教徒|巫觋/i.test(String(c.traits || '')),
      alert: /警戒|Alert/.test(text), hunter: /猎手|Hunter/.test(text),
      retaliate: /反击|Retaliate/.test(text), aloof: /隐蔽|Aloof/.test(text)
    };
  });
  ENEMY_DEFS.e01180 = {
    name: '黑山羊眷族', cardId: '01180', fight: 3, evade: 1, health: 4, damage: 1, horror: 1,
    traits: '怪物 · 山羊', text: '猎手。', hunter: true
  };
  ENEMY_DEFS.e01179 = {
    name: '坚韧的黑山羊幼崽', cardId: '01179', fight: 4, evade: 2, health: 5, damage: 2, horror: 2,
    traits: '怪物 · 山羊', text: '猎手。', hunter: true
  };
  ENEMY_DEFS.e01159 = {
    name: '鼠群', cardId: '01159', fight: 1, evade: 3, health: 1, damage: 1, horror: 0,
    traits: '生物', text: '猎手。', hunter: true
  };
  E.registerContent({ enemies: ENEMY_DEFS });
  if (ENEMY_DEFS.e05057) ENEMY_DEFS.e05057.boss = true;
  if (ENEMY_DEFS.e05149) ENEMY_DEFS.e05149.boss = true;

  /* ---------- 遭遇卡效果 ---------- */
  const putThreat = (inv, id, name, extra) => {
    inv.threats = inv.threats || [];
    inv.threats.push(Object.assign({ id, name, cardId: id, type: 'scenario' }, extra || {}));
  };
  const nearestEnemyTrait = (state, trait) => {
    const inv = state.inv;
    const ids = (state.enemies || []).filter((e) => e.health > 0 && new RegExp(trait).test(String(e.traits || '')))
      .map((e) => e.location).filter(Boolean);
    const seen = { [inv.location]: 0 };
    const q = [inv.location];
    while (q.length) {
      const at = q.shift();
      if (ids.indexOf(at) >= 0) return (state.enemies || []).find((e) => e.location === at && new RegExp(trait).test(String(e.traits || '')));
      ((state.locations[at] || {}).links || []).forEach((n) => { if (seen[n] == null) { seen[n] = 1; q.push(n); } });
    }
    return null;
  };
  const priceOfFailure = (state, inv, by, fn) => {
    for (let i = 0; i < by; i++) fn(i);
  };
  const resolveHaunted = (state, inv) => {
    const loc = state.locations[inv.location] || {};
    if (typeof loc.haunted === 'function') loc.haunted(state, inv);
  };

  E.registerEncounterEffect('tcuTrappedSpirits', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'agi', 3, rng, { inv }, (ok) => {
    if (ok) return;
    const by = Math.max(0, Number((state.lastTest || {}).by) || 0);
    priceOfFailure(state, inv, by, () => E.helpers.takeDamage(state, inv, 1));
    });
  });
  E.registerEncounterEffect('tcuShapesMist', (state, card, rng, inv) => {
    resolveHaunted(state, inv);
  });
  E.registerEncounterEffect('tcuRealmTorment', (state, card, rng, inv) => {
    putThreat(inv, '05105', '苦难领域');
    log(state, inv.name + ' 的威胁区放置“苦难领域”');
  });
  E.registerEncounterEffect('tcuTerrorNight', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 4, rng, { inv }, (ok) => {
    if (ok) return;
    state.flags.tcuTerrorNight = (Number(state.flags.tcuTerrorNight) || 0) + 1;
    log(state, '“恐怖之夜”放在议程旁（' + state.flags.tcuTerrorNight + '/3）');
    if (state.flags.tcuTerrorNight >= 3) {
      state.flags.tcuTerrorNight = 0;
      living(state).forEach((p) => E.helpers.takeHorror(state, p, 3));
      log(state, '三张“恐怖之夜”汇合：每名调查员受 3 点恐惧');
    }
    if ((state.lastTest || {}).by >= 3) E.helpers.drawEncounter(state, rng, inv);
    });
  });
  E.registerEncounterEffect('tcuFateFools', (state, card, rng, inv) => {
    const copies = (state.players || []).filter((p) => (p.threats || []).some((t) => t.cardId === '05108'));
    if (!copies.length) putThreat(inv, '05108', '所有愚者的命运');
    else if (copies[0] !== inv) E.helpers.takeDamage(state, copies[0], 2);
    else log(state, '“所有愚者的命运”已在你的威胁区');
  });
  E.registerEncounterEffect('tcuWatcherGrasp', (state, card, rng, inv) => {
    const w = (state.enemies || []).find((e) => e.cardId === '05086' && e.health > 0);
    if (!w) return;
    w.health = Math.min(w.maxHealth || w.health, w.health + 3);
    w.exhausted = false;
    if (w.location !== inv.location) w.location = inv.location;
    w.engaged = true; w.engagedWith = [inv.id];
    E.helpers.takeDamage(state, inv, Number(w.damage) || 1);
    E.helpers.takeHorror(state, inv, Number(w.horror) || 1);
    log(state, '幽灵看守人恢复 3 点生命并扑向 ' + inv.name);
  });
  E.registerEncounterEffect('tcuDaemonicPiping', (state, card, rng, inv) => {
    state.flags.tcuPiping = (Number(state.flags.tcuPiping) || 0) + 1;
    log(state, '“魔鬼的笛声”放到议程旁（' + state.flags.tcuPiping + '/3）');
    if (state.flags.tcuPiping >= 3) {
      state.flags.tcuPiping = 0;
      E.helpers.spawnEnemy(state, 'e05088', inv.location);
      log(state, '三张“魔鬼的笛声”汇合：阿撒托斯的吹笛人降临');
    } else if (state.flags.tcuPiping) {
      living(state).forEach((p) => E.helpers.takeHorror(state, p, 1));
    }
  });
  E.registerEncounterEffect('tcuDiabolicVoices', (state, card, rng, inv) => {
    const diff = 3 + (state.encounter.discard || []).filter((c) => c.cardId === '05092' || c.id === '05092').length;
    E.helpers.runTestThen(state, 'will', diff, rng, { inv }, (ok) => {
    if (ok) return;
    const by = Math.max(0, Number((state.lastTest || {}).by) || 0);
    for (let i = 0; i < by; i++) {
      if (inv.hand.length) inv.discard.push(inv.hand.splice(Math.floor((rng || Math.random)() * inv.hand.length), 1)[0]);
      else E.helpers.takeHorror(state, inv, 1);
    }
    });
  });
  E.registerEncounterEffect('tcuWracked', (state, card, rng, inv) => {
    putThreat(inv, '05093', '痛苦缠身', { willPenalty: 1, intPenalty: 1, combatPenalty: 1, agiPenalty: 1 });
  });
  E.registerEncounterEffect('tcuBedeviled', (state, card, rng, inv) => {
    putThreat(inv, '05094', '恶魔缠身', { noActions: true });
  });
  E.registerEncounterEffect('tcuEvilPast', (state, card, rng, inv) => {
    if ((inv.threats || []).some((t) => t.cardId === '05098')) { E.helpers.drawEncounter(state, rng, inv); return; }
    putThreat(inv, '05098', '邪恶过往');
  });
  E.registerEncounterEffect('tcuCenturies', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 5, rng, { inv }, (ok) => {
    if (ok) return;
    const by = Math.max(0, Number((state.lastTest || {}).by) || 0);
    for (let i = 0; i < by; i++) {
      const top = state.encounter.deck.pop();
      if (!top) break;
      state.encounter.discard.push(top);
      if (/诅咒|Curse/.test(String(top.traits || ''))) E.helpers.takeDamage(state, inv, 1);
    }
    });
  });
  E.registerEncounterEffect('tcuWhispersDark', (state, card, rng, inv) => {
    state.flags.tcuWhispersDark = true;
    log(state, '“黑暗中的低语”放在议程旁：每个地点获得闹鬼“受 1 点恐惧”，回合结束弃掉。');
  });
  E.registerEncounterEffect('tcuMysteriesLodge', (state, card, rng, inv) => {
    const e = nearestEnemyTrait(state, '秘社|Silver Twilight|邪教徒|Cultist');
    if (!e) { E.helpers.drawEncounter(state, rng, inv); return; }
    e.doom = (Number(e.doom) || 0) + 1;
    e.fightBonus = (Number(e.fightBonus) || 0) + 2;
    e.evadeBonus = (Number(e.evadeBonus) || 0) + 2;
    log(state, '秘社之谜：' + e.name + ' 获得 1 毁灭，本轮战斗/躲避 +2');
  });

  /* ---------- 05120 隐秘之名 · 遭遇效果 ---------- */
  const findById = (state, id) => (state.enemies || []).find((e) => e.cardId === id);
  E.registerEncounterEffect('tcuMeddlesomeFamiliar', (state, card, rng, inv) => {
    let brown = findById(state, '05148');
    if (!brown || brown.health <= 0) {
      brown = E.helpers.spawnEnemy(state, 'e05148', inv.location);
      if (brown) { brown.engaged = true; brown.engagedWith = [inv.id]; }
      E.helpers.takeDamage(state, inv, 1);
      log(state, '好事魔宠：布朗·詹金在你的地点现形，你受到 1 点伤害。');
    } else {
      E.helpers.spawnEnemy(state, 'e01159', inv.location);
      E.helpers.takeDamage(state, inv, 1);
      log(state, '好事魔宠：布朗·詹金已在场，一只鼠群与你交战，你受到 1 点伤害。');
    }
  });
  E.registerEncounterEffect('tcuGhostlyPresence', (state, card, rng, inv) => {
    const nahab = findById(state, '05149');
    if (!nahab || nahab.health <= 0) {
      E.helpers.spawnEnemy(state, 'e05149', inv.location);
      log(state, '鬼影骤现：那赫卜在你的地点现形。');
      return;
    }
    nahab.exhausted = false;
    if (!(state.act.stage === 3 && nahab.location === '05141') && nahab.location !== inv.location) nahab.location = inv.location;
    const here = living(state).filter((p) => p.location === nahab.location);
    here.forEach((p) => {
      E.helpers.takeDamage(state, p, Number(nahab.damage) || 1);
      E.helpers.takeHorror(state, p, Number(nahab.horror) || 2);
    });
    if (nahab.location === '05141') {
      nahab.doom = (Number(nahab.doom) || 0) + 1;
      log(state, '鬼影骤现：那赫卜在献祭场所，额外获得 1 个毁灭。');
    }
    log(state, '鬼影骤现：那赫卜攻击了 ' + here.map((p) => p.name).join('、'));
  });
  E.registerEncounterEffect('tcuExtradimensionalVisions', (state, card, rng, inv) => {
    const diff = 2 + Math.floor(((state.encounter.discard || []).length) / 10);
    E.helpers.runTestThen(state, 'will', diff, rng, { inv }, (ok) => {
    if (ok) return;
    if ((inv.assetInstances || []).length) {
      const a = inv.assetInstances.pop();
      inv.discard.push(a.id || a);
      log(state, '异次元幻象：弃掉支援 ' + (a.name || a.id));
    }
    });
  });
  E.registerEncounterEffect('tcuPulledByStars', (state, card, rng, inv) => {
    putThreat(inv, '05146', '群星牵引', {
      actionLabel: '意志(3) 摆脱', cost: 1,
      resolve: (st, who, threat, r) => {
        return E.helpers.runTestThen(st, 'will', 3, r, { inv: who }, (ok) => {
        if (!ok) {
          E.helpers.takeHorror(st, who, 2);
          return { ok: true, keep: true, text: '意志检定失败：受到 2 点恐惧' };
        }
        return { ok: true, discardOnResolve: true, text: '群星牵引被弃掉' };
        });
      }
    });
    log(state, '群星牵引：放到 ' + inv.name + ' 的威胁区');
  });
  E.registerEncounterEffect('tcuDisquietingDreams', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 5, rng, { inv }, (ok) => {
    if (ok) return;
    putThreat(inv, '05147', '不安的梦', { noAction: true, permanent: true });
    log(state, '不安的梦：放到 ' + inv.name + ' 的威胁区');
    });
  });
  E.registerEncounterEffect('tcuGeometry', (state, card, rng, inv) => {
    const geo = state.locations['05142'];
    if (!geo) return;
    geo.inPlay = true;
    geo.revealed = true;
    geo.x = 50; geo.y = 50;
    inv.location = '05142';
    log(state, '古怪图形：空间折叠，你被卷入其中。');
  });

  /* ---------- 通用地图 ---------- */
  const HUB65 = {
    '05071': { links: ['05072', '05073', '05074', '05075', '05076', '05077'] },
    '05072': { links: ['05071'] }, '05073': { links: ['05071'] }, '05074': { links: ['05071'] },
    '05075': { links: ['05071'] }, '05076': { links: ['05071'] }, '05077': { links: ['05071'] }
  };
  const map65 = Object.keys(HUB65).map((id) => id + '>' + HUB65[id].links.join(',')).join(';');
  const map43 = ['05078', '05079', '05080', '05081', '05082', '05083', '05084']
    .map((id) => id + '>' + ['05078', '05079', '05080', '05081', '05082', '05083', '05084'].filter((x) => x !== id).join(','))
    .join(';');
  const map50 = ['05058', '05059', '05060', '05061', '05062', '05063', '05064']
    .map((id) => id + '>05058,05059,05060,05061,05062,05063,05064').join(';');

  /* ---------- 05043 序章 ---------- */
  const PROLOGUE_LOC = {
    '05078': { inPlay: true, revealed: true, x: 50, y: 52 },
    '05079': { inPlay: true, revealed: false, x: 50, y: 26 },
    '05080': { inPlay: true, revealed: false, x: 78, y: 32 },
    '05081': { inPlay: true, revealed: false, x: 74, y: 76 },
    '05082': { inPlay: true, revealed: false, x: 50, y: 84 },
    '05083': { inPlay: true, revealed: false, x: 25, y: 76 },
    '05084': { inPlay: true, revealed: false, x: 20, y: 32 }
  };
  const haunted = {
    '05079': { haunted: (st, inv) => { inv.actions = Math.max(0, (inv.actions || 0) - 1); } },
    '05080': { haunted: (st, inv) => {
      const loss = E.helpers.loseResources(st, inv, 2);
      if (!loss.negated && loss.lost < 2) E.helpers.takeHorror(st, inv, 2 - loss.lost);
    } },
    '05081': { haunted: (st, inv) => {
      const assets = (inv.assetInstances || []);
      if (assets.length) {
        const a = assets[0]; const i = inv.assetInstances.indexOf(a);
        if (i >= 0) inv.assetInstances.splice(i, 1);
        log(st, inv.name + ' 弃掉资产 ' + (a.name || a.id));
      } else E.helpers.takeDamage(st, inv, 1);
    } },
    '05082': { haunted: (st, inv) => {
      if ((inv.clues || 0) > 0) { inv.clues -= 1; st.locations['05082'].clues += 1; }
    } },
    '05083': { haunted: (st, inv) => E.helpers.takeDamage(st, inv, 1) },
    '05084': { haunted: (st, inv) => { if (inv.hand.length) inv.discard.push(inv.hand.pop()); } }
  };
  const PROLOGUE_ENC = [
    { id: '05107', effect: 'tcuTerrorNight', surgeIf: 'failBy3', quantity: 3 },
    { id: '05108', effect: 'tcuFateFools', peril: true, quantity: 3 },
    { id: '05105', effect: 'tcuRealmTorment', quantity: 3 },
    { id: '05106', effect: 'tcuShapesMist', surge: true, quantity: 3 },
    { id: '05104', effect: 'tcuTrappedSpirits', quantity: 3 },
    { id: '05102', effect: 'tcuWhispersDark', quantity: 2 },
    { id: '01168', effect: 'tcuObscuringFog', quantity: 2 },
    { id: '01167', effect: 'tcuCryptChill', quantity: 2 }
  ];
  E.registerEncounterEffect('tcuObscuringFog', (state, card, rng, inv) => {
    const loc = state.locations[inv.location];
    if (loc) { loc.shroudBonus = (Number(loc.shroudBonus) || 0) + 2; inv.fogAt = loc.id; }
  });
  E.registerEncounterEffect('tcuCryptChill', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 4, rng, { inv }, (ok) => {
    if (ok) return;
    const assets = inv.assetInstances || [];
    if (assets.length) {
      const a = assets[0]; inv.assetInstances.splice(0, 1);
      log(state, '冰寒墓穴：弃掉 ' + (a.name || a.id));
    } else E.helpers.takeDamage(state, inv, 2);
    });
  });

  const prologueMap = Object.assign({}, PROLOGUE_LOC);
  Object.keys(prologueMap).forEach((id) => Object.assign(prologueMap[id], haunted[id] || {}));
  const prologue = E.defineScenario({
    key: 'oa_05043', scenarioId: '05043', order: 10, next: 'oa_05050', xp: 0,
    chapter: 'The Circle Undone · 序章 · 暮色庄园失踪事件',
    name: '暮色庄园失踪事件', englishName: 'Disappearance at the Twilight Estate',
    campaign: 'The Circle Undone', fidelity: 'manual', start: '05078', startLabel: '开始序章',
    fixedInvestigators: ['05046', '05047', '05048', '05049'], noOfficialWeakness: true, noDeck: true,
    setup: [
      { op: 'log', text: '设置：序章不构筑牌库，四名预组调查员在暮色庄园入口就位；按官方放置地点与幽灵。' }
    ],
    chaosBag: ['0', '0', '+1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto_fail', 'elder_sign'],
    map: map43,
    locations: Object.assign({
      '05071': { inPlay: false }, '05072': { inPlay: false }, '05073': { inPlay: false },
      '05074': { inPlay: false }, '05075': { inPlay: false }, '05076': { inPlay: false }, '05077': { inPlay: false }
    }, prologueMap),
    act: [{ id: '05045', cardId: '05045', clues: 0, label: '场景 1 · 失踪事件', resolution: 'NO_RESOLUTION', resolutionTitle: '没有正面结局', resolutionText: '你没有查出真相，但已留下 X 件证据。' }],
    agenda: [{ id: '05044', cardId: '05044', doom: 99, label: '议程 1 · 审判 · XX', terminal: true }],
    encounters: PROLOGUE_ENC,
    resolutions: {
      NO_RESOLUTION: {
        label: '没有正面结局', result: 'lose',
        text: '幽灵国度吞没了暮色庄园。你在 Campaign Log 记下 X 件证据；序章不获得经验。',
        apply: (st) => {
          st.flags.tcuEvidence = Number(st.flags.tcuEvidence) || 0;
          st.flags.tcuPrologueDone = true;
          st.xpAward = 0;
        }
      }
    },
    winText: '序章结束：留下证据，进入巫异时刻。',
    loseText: '所有调查员都被幽灵国度吞没。',
    how: '从 4 名中立序章调查员中选人，不构筑牌库。目标只是尽量多拿线索并活得久；调查员被击败时把线索放到幕上，最终幕上线索总数就是“X 件证据”。'
  });

  let sc = prologue;
  sc.fixedInvestigators = ['05046', '05047', '05048', '05049'];
  sc.noDeck = true;
  sc.noOfficialWeakness = true;
  sc.agendaNoDoom = true;
  sc.showEvidence = true;
  sc.canResign = false;
  const baseSetup = sc.hooks.setup;
  sc.hooks.setup = (state, payload) => {
    baseSetup(state, payload);
    state.act.evidence = 0;
    const picks = (state.players || []).map((p) => PROLOGUE_INVESTIGATORS.find((x) => x.id === p.id)).filter(Boolean);
    state.enemies = state.enemies || [];
    if (!state.enemies.some((e) => e.cardId === '05086')) {
      E.helpers.spawnEnemy(state, 'e05086', '05078');
    }
    state.players.forEach((p) => {
      const def = picks.find((x) => x.id === p.id);
      if (!def) return;
      p.location = def.prologueStart;
      p.resources = Number(def.prologueResources) || 0;
      p.deck = [];
      p.hand = (def.prologueHand || []).filter((id) => E.CARDS[id]);
      p.discard = [];
      state.locations[def.prologueStart].revealed = true;
      if (p.id === '05046') {
        const w = (state.enemies || []).find((e) => e.cardId === '05086');
        if (w) { w.damageTaken = 1; w.health -= 1; }
      }
      if (p.id === '05047') {
        E.helpers.spawnEnemy(state, 'e05100', '05084');
        const office = state.locations['05084'];
        office.shroudBonus = 2; office.fog = true;
      }
      if (p.id === '05048') {
        const h = E.helpers.spawnEnemy(state, 'e05101', '05081');
        h.engaged = true; h.engagedWith = [p.id];
      }
      if (p.id === '05049') {
        const w = E.helpers.spawnEnemy(state, 'e05103', '05083');
        w.engaged = true; w.engagedWith = [p.id];
        state.flags.tcuWhispersDark = true;
      }
    });
    log(state, '幽灵看守人在入口大厅现形。序章调查员不使用普通牌库。');
  };
  const baseDefeat = sc.hooks.investigatorDefeated;
  sc.hooks.investigatorDefeated = (state, payload) => {
    if (baseDefeat) baseDefeat(state, payload);
    const inv = payload.inv;
    if (inv && (Number(inv.clues) || 0) > 0) {
      state.act.evidence = (Number(state.act.evidence) || 0) + Number(inv.clues);
      state.flags.tcuEvidence = Number(state.act.evidence) || 0;
      inv.clues = 0;
      log(state, inv.name + ' 倒下：' + state.act.evidence + ' 件证据留在幕上');
    }
    if (!living(state).length && state.phase !== 'ended') {
      state.act.evidence = Number(state.act.evidence) || 0;
      state.flags.tcuEvidence = state.act.evidence;
      E.helpers.endGame(state, 'lose', '所有序章调查员都被幽灵国度吞没，留下 ' + state.act.evidence + ' 件证据。');
    }
  };
  const baseRoundEnd = sc.hooks.roundEnd;
  sc.hooks.roundEnd = (state, payload) => {
    if (baseRoundEnd) baseRoundEnd(state, payload);
    living(state).forEach((p) => {
      if ((state.locations[p.location] || {}).fog) p.fogAt = p.location;
    });
  };
  sc.hooks.moveAllowed = (state, inv, from, to) => {
    if (state.flags.tcuWhispersDark && (Number(inv.horror) || 0) >= 2) {
      // 低语只是闹鬼，不限制移动。
    }
    return true;
  };

  /* ---------- 05050 巫异时刻 ---------- */
  const FOREST_IDS = ['05058', '05059', '05060', '05061', '05062', '05063', '05064'];
  const ARKHAM_WOODS = ['01150', '01151', '01152', '01153', '01154', '01155'];
  const witching = E.defineScenario({
    key: 'oa_05050', scenarioId: '05050', order: 11, next: 'oa_05065', xp: 0,
    chapter: 'The Circle Undone · 第一章 · 巫异时刻',
    name: '巫异时刻', englishName: 'The Witching Hour',
    campaign: 'The Circle Undone', fidelity: 'manual', start: '05058', startLabel: '进入女巫作祟之林',
    chaosBag: ['0', '0', '+1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'tablet', 'elder_thing', 'auto_fail', 'elder_sign'],
    map: map50,
    locations: {
      '05058': { clues: 1, symbol: 'a', connectionSymbols: ['b', 'c'], onInvestigateFail: [{ if: { resourcesAtLeast: 3 }, then: [] }] },
      '05059': { clues: 1, symbol: 'b', connectionSymbols: ['a', 'd'] },
      '05060': { clues: 1, symbol: 'c', connectionSymbols: ['a', 'e'] },
      '05061': { clues: 1, symbol: 'd', connectionSymbols: ['b', 'f'] },
      '05062': { clues: 1, symbol: 'e', connectionSymbols: ['c', 'f'] },
      '05063': { clues: 1, symbol: 'f', connectionSymbols: ['d', 'e', 'g'] },
      '05064': { clues: 1, symbol: 'g', connectionSymbols: ['f'] },
      '05055b': { inPlay: false, revealed: false, clues: 3 },
      '01150': { inPlay: false }, '01151': { inPlay: false }, '01152': { inPlay: false },
      '01153': { inPlay: false }, '01154': { inPlay: false }, '01155': { inPlay: false }
    },
    act: [
      { id: '05053', cardId: '05053', clues: 2, cluesPerInvestigator: true, groupClues: true, label: '场景 1 · 森林迷途' },
      { id: '05054', cardId: '05054', clues: 1, cluesPerInvestigator: true, label: '场景 2 · 女巫作祟' },
      { id: '05055', cardId: '05055', clues: 3, label: '场景 3 · 通向曙光' },
      { id: '05056', cardId: '05056', clues: 0, label: '场景 4 · 未毁之环', autoAdvance: { custom: (st) => !!st.flags.tcuCircleBroken || !!st.flags.tcuAnetteDefeated }, resolutionByFlag: { tcuAnetteDefeated: 'R1', tcuCircleBroken: 'R2' } }
    ],
    agenda: [
      { id: '05051', cardId: '05051', doom: 8, label: '议程 1 · 节制 · XIV' },
      { id: '05052', cardId: '05052', doom: 12, label: '议程 2 · 夜嚎', terminal: true, resolution: 'LOSE', resolutionTitle: '轮回', resolutionText: '闪电劈开夜空，笛声响起。所有调查员被击败。' }
    ],
    encounters: [
      { id: '05090', key: 'e05090', type: 'enemy', quantity: 3 },
      { id: '05091', key: 'e05091', type: 'enemy', quantity: 2 },
      { id: '05098', effect: 'tcuEvilPast', quantity: 2 },
      { id: '05099', effect: 'tcuCenturies', quantity: 2 },
      { id: '05092', effect: 'tcuDiabolicVoices', quantity: 3 },
      { id: '05093', effect: 'tcuWracked', quantity: 2 },
      { id: '05094', effect: 'tcuBedeviled', quantity: 2 },
      { id: '05088', key: 'e05088', type: 'enemy', quantity: 1 },
      { id: '05089', effect: 'tcuDaemonicPiping', quantity: 3 }
    ],
    resolutions: {
      R1: { label: 'R1 · 女巫之咒被打破', result: 'win', text: '安妮特倒下，女巫集会在月光下退去。你打破了她们的仪式，夺回了自己的命运。', xp: 3, flags: { tcuSpellBroken: true, tcuMementoFlute: true, tcuMementoRitual: true } },
      R2: { label: 'R2 · 圆环被打破', result: 'win', text: '女巫圆环的线索被你全部揭穿，巫术反噬。闪电击碎场地中央，女巫们四散而逃。', xp: 3, flags: { tcuSpellBroken: true, tcuMementoFlute: true, tcuMementoShadow: true } },
      LOSE: { label: 'LOSE · 轮回', result: 'lose', text: '巫术完成，你成为圆环的一部分。', defeatSurvivors: true, flags: { tcuSpellCast: true }, apply: (st) => { st.flags.tcuWitchingLost = true; } }
    },
    winText: '女巫的咒语被打破。',
    loseText: '夜嚎吞没了森林。',
    how: '5 张女巫作祟之林按玩家人数分到各自面前；第一幕结束时全组凑线索，第二幕由单人凑线索，第三幕凑 3 线索把女巫圆环放入中央。第四幕击败安妮特或清空圆环线索。'
  });
  sc = witching;
  sc.canResign = false;
  const wBaseSetup = sc.hooks.setup;
  sc.hooks.setup = (state, payload) => {
    wBaseSetup(state, payload);
    const n = (state.players || []).length || 1;
    const counts = n >= 4 ? [2, 1, 1, 1] : (n === 3 ? [2, 2, 1] : (n === 2 ? [3, 2] : [5]));
    const pool = FOREST_IDS.slice();
    shuffle(pool, payload.rng);
    const fronts = [];
    let idx = 0;
    counts.forEach((count, pi) => {
      for (let k = 0; k < count; k++) {
        const id = pool[idx++];
        if (!id) continue;
        const loc = state.locations[id];
        loc.inPlay = true; loc.frontOf = pi; loc.revealed = false;
        fronts[pi] = fronts[pi] || [];
        fronts[pi].push(id);
      }
    });
    FOREST_IDS.forEach((id) => {
      if (!Object.values(fronts).some((a) => a.indexOf(id) >= 0)) {
        state.locations[id].inPlay = false; state.locations[id].links = [];
      }
    });
    Object.keys(fronts).forEach((pi) => {
      const ids = fronts[pi] || [];
      ids.forEach((id) => {
        state.locations[id].links = ids.filter((x) => x !== id);
        if (!ids.length) return;
        state.players[Number(pi)].location = ids[Math.floor((payload.rng || Math.random)() * ids.length)];
      });
    });
    state.locations['05055b'].links = FOREST_IDS.slice();
    FOREST_IDS.forEach((id) => { state.locations[id].links = state.locations[id].links || []; });
    state.flags.tcuSeparated = true;
    log(state, '5 张女巫作祟之林已按玩家顺序放到各自面前；调查员彼此分离。');
  };
  sc.hooks.moveAllowed = (state, inv, from, to) => {
    if (!state.flags.tcuSeparated || !to || to.frontOf == null) return true;
    const mine = state.players.find((p) => p.id === inv.id);
    const myFront = mine && state.locations[mine.location] ? state.locations[mine.location].frontOf : null;
    if (myFront == null) return true;
    return Number(to.frontOf) === Number(myFront);
  };
  const wActAdvance = sc.hooks.actAdvanced;
  sc.hooks.actAdvanced = (state, payload) => {
    if (wActAdvance) wActAdvance(state, payload);
    if (payload.from === 1) {
      (state.players || []).forEach((p, i) => {
        if (p.defeated || p.resigned) return;
        const pool = ARKHAM_WOODS.filter((id) => state.locations[id] && !state.locations[id].usedBy);
        const pick = pool[Math.floor((state.rng || Math.random)() * pool.length)] || pool[0];
        if (!pick) return;
        const loc = state.locations[pick];
        loc.inPlay = true; loc.revealed = true; loc.frontOf = i; loc.usedBy = p.id;
        const ownFront = FOREST_IDS.filter((id) => state.locations[id].inPlay !== false && Number(state.locations[id].frontOf) === i);
        loc.links = ownFront.slice();
        ownFront.forEach((id) => {
          state.locations[id].links = (state.locations[id].links || []).filter((x) => x !== pick).concat(pick);
        });
        p.location = pick;
      });
      const spawnWaiting = (state.players || []).slice();
      const nextSpawn = () => {
        const p = spawnWaiting.shift();
        if (!p) return;
        if (p.defeated || p.resigned || !p.location) { nextSpawn(); return; }
        const e = E.helpers.spawnEnemy(state, 'e01180', p.location);
        if ((state.players || []).length === 4 && p === state.players[0]) {
          e.name = '坚韧的黑山羊幼崽';
          e.fight = 4; e.evade = 2; e.health = 5; e.damage = 2; e.horror = 2;
        }
        E.helpers.runTestThen(state, 'will', 3, state.rng, { inv: p }, (ok) => {
          if (ok) {
            e.exhausted = true; e.engaged = false; e.engagedWith = [];
          }
          nextSpawn();
        });
      };
      nextSpawn();
      state.flags.tcuSeparated = true;
      log(state, '第一幕背面：每人进入一张阿卡姆密林，黑山羊眷族出现。');
      state.act.clues = 0;
    }
    if (payload.from === 2) {
      state.flags.tcuSeparated = false;
      log(state, '女巫作祟：从现在起可以进入其他调查员面前的地点。');
    }
    if (payload.from === 3) {
      const circle = state.locations['05055b'];
      circle.inPlay = true; circle.revealed = true;
      FOREST_IDS.forEach((id) => {
        if (state.locations[id].inPlay !== false) {
          state.locations[id].links = (state.locations[id].links || []).filter((x) => x !== '05055b').concat('05055b');
          circle.links = (circle.links || []).filter((x) => x !== id).concat(id);
        }
      });
      E.helpers.spawnEnemy(state, 'e05057', '05055b');
      log(state, '通向曙光：女巫圆环进入中央，安妮特·梅森现身。');
    }
  };
  sc.hooks.bossDefeated = (state, payload) => {
    if (payload.enemy && payload.enemy.cardId === '05057') state.flags.tcuAnetteDefeated = true;
  };
  sc.hooks.agendaAdvanced = (state, payload) => {
    if (payload.from !== 1) return;
    state.encounter.deck = state.encounter.deck.slice(0, 5);
    const witch = (state.encounter.discard || []).slice().reverse().find((c) => /女巫|Witch/.test(String((E.SCENARIO_FACTS[c.id] || {}).traits || '')));
    const lead = living(state).sort((a, b) => ((b.assetInstances || []).length + (b.hand || []).length) - ((a.assetInstances || []).length + (a.hand || []).length))[0];
    if (witch && lead) E.helpers.spawnEnemy(state, 'e' + witch.id, lead.location);
    log(state, '仪式开始：遭遇牌库只留最后 5 张；场上牌最多的调查员面对女巫。');
  };
  const wRoundEnd = sc.hooks.roundEnd;
  sc.hooks.roundEnd = (state, payload) => {
    if (wRoundEnd) wRoundEnd(state, payload);
    if (state.agenda.stage === 2) {
      const n = (state.enemies || []).filter((e) => e.health > 0 && e.location === '05055b' && /女巫|Witch/.test(String(e.traits || ''))).length;
      if (n) { state.agenda.doom = Math.min(state.agenda.max, state.agenda.doom + n); log(state, '夜嚎：女巫圆环上的女巫让议程 +' + n + ' 毁灭'); }
    }
  };
  sc.hooks.enemyPhaseStart = (state) => {
    const anette = (state.enemies || []).find((e) => e.cardId === '05057' && e.health > 0);
    if (!anette) return;
    const top = [];
    for (let i = 0; i < 3 && state.encounter.deck.length; i++) top.push(state.encounter.deck.pop());
    let witch = null;
    top.forEach((c) => {
      state.encounter.discard.push(c);
      if (!witch && /女巫|Witch/.test(String((E.SCENARIO_FACTS[c.id] || {}).traits || ''))) witch = c.id;
    });
    if (witch && ENEMY_DEFS['e' + witch]) {
      E.helpers.spawnEnemy(state, 'e' + witch, anette.location || '05055b');
      log(state, '安妮特从遭遇弃牌中召出女巫。');
    } else {
      anette.exhausted = false;
      log(state, '安妮特没有召出女巫，重整自身。');
    }
  };
  sc.hooks.clueGained = (state, payload) => {
    const loc = payload.location || {};
    if (loc.id === '05059') {
      living(state).filter((p) => p.location === '05059').forEach((p) => { E.helpers.loseResources(state, p, Number(payload.amount || 1)); });
    }
    if (loc.id === '05063') {
      living(state).filter((p) => p.location === '05063').forEach((p) => {
        for (let i = 0; i < (payload.amount || 1) && p.hand.length; i++) p.discard.push(p.hand.splice(Math.floor((state.rng || Math.random)() * p.hand.length), 1)[0]);
      });
    }
    if (loc.id === '05061' && (Number(loc.clues) || 0) <= 0) {
      const enemy = (state.encounter.discard || []).slice().reverse().find((c) => ENEMY_DEFS['e' + c.id] && (ENEMY_DEFS['e' + c.id].health || 0) > 0);
      if (enemy) E.helpers.spawnEnemy(state, 'e' + enemy.id, '05061');
    }
    if (state.locations['05055b'] && (Number(state.locations['05055b'].clues) || 0) <= 0 && state.locations['05055b'].inPlay) {
      state.flags.tcuCircleBroken = true;
    }
  };
  const wEnemySpawned = sc.hooks.enemySpawned;
  sc.hooks.enemySpawned = (state, payload) => {
    if (wEnemySpawned) wEnemySpawned(state, payload);
    const e = payload.enemy || {};
    if (e.location !== '05059' && e.location !== '05063') {
      const special = state.locations['05064'];
      if (special && special.inPlay !== false && e.location !== '05064') {
        e.location = '05064'; e.engaged = true;
      }
    }
  };

  /* ---------- 05065 死亡门前 ---------- */
  const SPECTRAL_IDS = ['05078', '05079', '05080', '05081', '05082', '05083', '05084'];
  const MORTAL_IDS = ['05071', '05072', '05073', '05074', '05075', '05076', '05077'];
  const ROOM_ABILITIES = {
    '05072': {
      label: '寻找麻烦：从遭遇牌库顶弃到银暮秘社敌人，生成后获得 2 线索（团队每场一次）',
      cost: 1,
      can(state) { return state.flags.tcu65072 ? '这个行动本场游戏已经用过了' : null; },
      use(state, inv, loc, rng) {
        if (state.flags.tcu65072) return { ok: false, msg: '这个行动本场游戏已经用过了' };
        state.flags.tcu65072 = true;
        let spawned = null;
        while ((state.encounter.deck || []).length) {
          const c = state.encounter.deck.shift();
          const f = E.SCENARIO_FACTS[c.id] || {};
          if (/银暮秘社|Silver Twilight/.test(String(c.traits || f.traits || ''))) {
            spawned = E.helpers.spawnEnemy(state, c.key || c.id, inv.location);
            if (spawned && !spawned.aloof) {
              spawned.engaged = true;
              spawned.engagedWith = [inv.id];
            }
            break;
          }
          state.encounter.discard.push(c);
        }
        inv.clues = (Number(inv.clues) || 0) + 2;
        log(state, spawned ? '维多利亚式宴会厅：' + spawned.name + ' 现身，团队获得 2 线索。' : '维多利亚式宴会厅：遭遇牌库没有银暮秘社敌人，仍获得 2 线索。');
        return { text: spawned ? '生成 ' + spawned.name + '，获得 2 线索' : '获得 2 线索' };
      }
    },
    '05071': {
      label: '行动：撤退（“我觉得在这儿查不到失踪事件的线索。”）', cost: 1,
      use(state, inv) {
        inv.resigned = true;
        log(state, inv.name + ' 从入口大厅撤退。');
        if (E.helpers.checkAct) E.helpers.checkAct(state);
        return { text: '你从宅邸前门离开' };
      }
    },
    '05078': {
      label: '行动：撤退（从庄园前门破门而出）', cost: 1,
      use(state, inv) {
        inv.resigned = true;
        log(state, inv.name + ' 破门逃出幽灵国度。');
        if (E.helpers.checkAct) E.helpers.checkAct(state);
        return { text: '你逃出了幽灵国度' };
      }
    },
    '05073': {
      label: '闲聊：获得 2 资源，或花 2 资源换 1 线索（每轮一次）',
      cost: 1,
      can(state, inv) { return inv._tcu65073Round === state.round ? '这个行动本轮已经用过了' : null; },
      use(state, inv) {
        if (inv._tcu65073Round === state.round) return { ok: false, msg: '这个行动本轮已经用过了' };
        inv._tcu65073Round = state.round;
        const options = [{ key: 'resource', label: '获得 2 资源' }];
        if ((Number(inv.resources) || 0) >= 2) options.push({ key: 'clue', label: '花费 2 资源，获得 1 线索' });
        state.pendingChoice = {
          id: 'tcu65073', inv: inv.id, invName: inv.name,
          title: '纪念品陈列室', text: '获得 2 资源，或花费 2 资源获得 1 个线索（从供应堆拿取）。',
          options: options
        };
        return { text: '选择闲聊的收获' };
      }
    },
    '05074': {
      label: '台球：敏捷(3)，成功获得 1 线索（每轮一次）',
      cost: 1,
      can(state, inv) { return inv._tcu65074Round === state.round ? '这个行动本轮已经用过了' : null; },
      use(state, inv, loc, rng) {
        if (inv._tcu65074Round === state.round) return { ok: false, msg: '这个行动本轮已经用过了' };
        inv._tcu65074Round = state.round;
        return E.helpers.runTestThen(state, 'agi', 3, rng, { inv: inv }, (ok) => {
          if (ok) {
            inv.clues = (Number(inv.clues) || 0) + 1;
            log(state, '台球室：' + inv.name + ' 赢下一局，获得 1 个线索。');
          }
          return { ok: true, state: state };
        });
      }
    },
    '05076': {
      label: '露台密谈：弃掉至少 3 个智力图标手牌，获得 2 线索（团队每场一次）',
      cost: 1,
      can(state, inv) {
        if (state.flags.tcu65076) return '这个行动本场游戏已经用过了';
        const icons = (inv.hand || []).reduce((n, id) => n + (Number((E.CARDS[id] || {}).icons || {}).intellect || 0), 0);
        return icons >= 3 ? null : '手牌缺少至少 3 个智力图标';
      },
      use(state, inv) {
        if (state.flags.tcu65076) return { ok: false, msg: '这个行动本场游戏已经用过了' };
        state.flags.tcu65076 = true;
        let icons = 0;
        while (icons < 3 && (inv.hand || []).length) {
          const id = inv.hand.shift();
          icons += Number((E.CARDS[id] || {}).icons || {}).intellect || 0;
          inv.discard.push(id);
        }
        inv.clues = (Number(inv.clues) || 0) + 2;
        log(state, '露台：' + inv.name + ' 弃掉 ' + icons + ' 个智力图标，获得 2 线索。');
        return { text: '弃掉 ' + icons + ' 个智力图标，获得 2 线索' };
      }
    }
  };
  const door = E.defineScenario({
    key: 'oa_05065', scenarioId: '05065', order: 12, next: null, xp: 0,
    chapter: 'The Circle Undone · 第二章 · 死亡门前',
    name: '死亡门前', englishName: "At Death's Doorstep",
    campaign: 'The Circle Undone', fidelity: 'manual', start: '05071', startLabel: '进入暮色庄园',
    cluesPerInvestigator: false,
    chaosBag: ['0', '0', '+1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'tablet', 'elder_thing', 'auto_fail', 'elder_sign'],
    map: map65,
    locations: {
      '05071': { clues: 0, x: 50, y: 52 }, '05072': { clues: 0, x: 50, y: 25 },
      '05073': { clues: 0, x: 78, y: 30 }, '05074': { clues: 0, x: 74, y: 78 },
      '05075': { clues: 1, x: 50, y: 85 }, '05076': { clues: 0, x: 24, y: 78 },
      '05077': { clues: 1, x: 20, y: 30 },
      '05078': { clues: 0, inPlay: false, x: 50, y: 52 }, '05079': { inPlay: false, x: 50, y: 25 },
      '05080': { inPlay: false, x: 78, y: 30 }, '05081': { inPlay: false, x: 74, y: 78 },
      '05082': { inPlay: false, x: 50, y: 85 }, '05083': { inPlay: false, x: 24, y: 78 },
      '05084': { inPlay: false, x: 20, y: 30 }
    },
    act: [
      { id: '05068', cardId: '05068', clues: 0, label: '场景 1 · 隐秘议程' },
      { id: '05069', cardId: '05069', clues: 4, label: '场景 2 · 幽灵国度' },
      { id: '05070', cardId: '05070', clues: 0, autoAdvance: { allResigned: true }, resolution: 'R1', label: '场景 3 · 逃出牢笼' }
    ],
    agenda: [
      { id: '05066', cardId: '05066', doom: 8, label: '议程 1 · 正义 · XI' },
      { id: '05067', cardId: '05067', doom: 11, label: '议程 2 · 越过门槛', terminal: true }
    ],
    encounters: [
      { id: '05085', key: 'e05085', type: 'elite', quantity: 1 },
      { id: '05086', key: 'e05086', type: 'elite', quantity: 1 },
      { id: '05087', effect: 'tcuWatcherGrasp', quantity: 2 },
      { id: '05100', key: 'e05100', type: 'enemy', quantity: 2 },
      { id: '05101', key: 'e05101', type: 'enemy', quantity: 2 },
      { id: '05102', effect: 'tcuWhispersDark', quantity: 2 },
      { id: '05103', key: 'e05103', type: 'enemy', quantity: 2 },
      { id: '05104', effect: 'tcuTrappedSpirits', quantity: 2 },
      { id: '05105', effect: 'tcuRealmTorment', quantity: 2 },
      { id: '05106', effect: 'tcuShapesMist', surge: true, quantity: 2 },
      { id: '05107', effect: 'tcuTerrorNight', surgeIf: 'failBy3', quantity: 3 },
      { id: '05108', effect: 'tcuFateFools', peril: true, quantity: 3 },
      { id: '05095', key: 'e05095', type: 'enemy', quantity: 2 },
      { id: '05096', key: 'e05096', type: 'enemy', quantity: 2 },
      { id: '05097', effect: 'tcuMysteriesLodge', surgeIf: 'noDoomPlaced', quantity: 2 }
    ],
    resolutions: {
      R1: { label: 'R1 · 逃出幽灵国度', result: 'win', text: '你从露台冲出庄园，银暮秘社的人围了上来。卡尔·桑福德阻止了他们，并记住了你的脸。', xp: 3, flags: { tcuEscapedSpectral: true } },
      R2: { label: 'R2 · 一无所获', result: 'win', text: '你走出庄园，什么也没查到，只带走一身寒意和秘社的注视。', xp: 2, flags: { tcuLearnedNothing: true } },
      R3: { label: 'R3 · 再未出现', result: 'lose', text: '幽灵之雾封死了入口。看守人的手扼住你的喉咙，你从此再未出现。', defeatSurvivors: true, trauma: { physical: 1, mental: 1 }, apply: (st) => { st.flags.tcuNeverSeenAgain = true; } }
    },
    winText: '你带着线索离开了暮色庄园。',
    loseText: '幽灵国度留下了你。',
    how: '7 个凡人房间开局，每名调查员从入口大厅开始。失踪者最后所在的地点各放 6 线索，再按“证据数”移除线索。第一议程到 8 毁灭时庄园坠入幽灵国度：整座宅邸翻成 Spectral 面，所有人被冲到维多利亚大厅，怪物与看守人入场。之后进入第二幕，逃到入口大厅撤退，或在第三幕全员撤退。',
    setup: [
      { op: 'log', text: '开局：7 个凡人房间；全员在入口大厅；失踪者最后所在地点各放 6 线索后按证据数移除。' }
    ]
  });
  sc = door;
  sc.locationAbilities = sc.locationAbilities || {};
  Object.keys(ROOM_ABILITIES).forEach((id) => { sc.locationAbilities[id] = [ROOM_ABILITIES[id]]; });
  sc.locationAbilitiesFor = function (state, loc) {
    return (door.locationAbilities && door.locationAbilities[loc.id]) || [];
  };
  sc.hooks.enterLocation = function (state, payload) {
    var inv = payload && payload.inv;
    var to = payload && payload.to;
    if (!inv || to !== '05077') return;
    (state.enemies || []).forEach(function (e) {
      if (e && e.location === '05077' && /银暮秘社|Silver Twilight/.test(String(e.traits || ''))) e.aloof = false;
    });
  };
  sc.hooks.roundEnd = function (state) {
    var inBed = (state.players || []).filter(function (p) { return !p.defeated && !p.resigned && p.location === '05075'; });
    if (!inBed.length) return;
    var cultists = (state.enemies || []).filter(function (e) {
      return e && e.health > 0 && /银暮秘社|Silver Twilight/.test(String(e.traits || ''));
    });
    if (!cultists.length) return;
    cultists.sort(function (a, b) { return (Number(b.doom) || 0) - (Number(a.doom) || 0); });
    cultists[0].doom = (Number(cultists[0].doom) || 0) + 1;
    log(state, '主卧的寒意让' + cultists[0].name + '得到 1 个毁灭标记。');
  };
  sc.hooks.choiceResolved = function (state, payload) {
    if (!payload || payload.id !== 'tcu65073') return;
    const inv = (state.players || []).find((p) => p.id === payload.invId) || state.inv;
    if (!inv) return;
    if (payload.choice === 'clue') {
      inv.resources = Math.max(0, (Number(inv.resources) || 0) - 2);
      inv.clues = (Number(inv.clues) || 0) + 1;
      log(state, '纪念品陈列室：' + inv.name + ' 花 2 资源获得 1 个线索。');
    } else {
      inv.resources = (Number(inv.resources) || 0) + 2;
      log(state, '纪念品陈列室：' + inv.name + ' 获得 2 资源。');
    }
  };
  sc.canResign = true;
  sc.resignMark = true;
  sc.resignAt = ['05071', '05078'];
  sc.resignResolution = null;
  const dBaseSetup = sc.hooks.setup;
  sc.hooks.setup = (state, payload) => {
    dBaseSetup(state, payload);
    MORTAL_IDS.forEach((id) => { state.locations[id].inPlay = true; });
    SPECTRAL_IDS.forEach((id) => { state.locations[id].inPlay = false; });
    state.players.forEach((p) => { p.location = '05071'; });
    const missing = [['05071', '05046'], ['05077', '05047'], ['05074', '05048'], ['05076', '05049']];
    missing.forEach(([locId]) => { state.locations[locId].clues = 6; });
    const evidence = Math.max(0, Number(state.flags.tcuEvidence) || 0);
    for (let i = 0; i < evidence; i++) {
      const locId = missing[i % missing.length][0];
      if ((state.locations[locId].clues || 0) > 0) state.locations[locId].clues -= 1;
    }
    state.act.clues = 0;
    state.flags.tcuDoorStarted = true;
    if (state.flags.tcuWhispersDark) log(state, '黑暗中的低语仍在庄园里回荡。');
    log(state, '7 个凡人房间入场；失踪者地点各 6 线索，按 ' + evidence + ' 件证据移除线索。');
  };
  sc.hooks.clueGained = (state, payload) => {
    if (payload.location && payload.location.id === '05077' && state.agenda.stage === 1) {
      if ((state.lastTest || {}).token && /skull|cultist|tablet|elder_thing|auto_fail/.test(String((state.lastTest || {}).token))) {
        const e = nearestEnemyTrait(state, '秘社|Silver Twilight|邪教徒|Cultist');
        if (e) e.doom = (Number(e.doom) || 0) + 1;
      }
    }
  };
  const dAgenda = sc.hooks.agendaAdvanced;
  function doorEnterSpectral(state, payload) {
    const total = living(state).reduce((n, p) => n + (Number(p.clues) || 0), 0);
    const need = 3 * Math.max(1, living(state).length);
    if (total < need) {
      living(state).forEach((p) => { p.clues = 0; });
      log(state, '正义 · XI：团队线索不足 3/人，所有人失去全部线索。未满足条件，约瑟夫·梅吉尔不生成。');
    } else {
      let due = need;
      living(state).forEach((p) => {
        const take = Math.min(due, Number(p.clues) || 0);
        p.clues -= take; due -= take;
      });
      E.helpers.spawnEnemy(state, 'e05085', '05077');
      log(state, '团队花费 ' + need + ' 线索，约瑟夫·梅吉尔在远处现形。');
    }
    state.flags.tcuDoorInterlude = true;
    state.act.stage = 2;
    state.act.cardId = '05069';
    state.act.label = '场景 2 · 幽灵国度';
    state.act.clues = 4;
    state.act.progress = 0;
    state.flags.tcuSpectralRealm = true;
    // 庄园翻面：凡人地点换成 Spectral 面，所有标记随地点保留。
    MORTAL_IDS.forEach((id, i) => {
      const s = state.locations[SPECTRAL_IDS[i]];
      s.inPlay = true; s.revealed = false; s.clues = state.locations[id].clues || 0;
      state.locations[id].inPlay = false;
    });
    living(state).forEach((p) => { p.location = '05079'; });
    state.locations['05079'].revealed = true;
    E.helpers.spawnEnemy(state, 'e05086', '05078');
    ['05088', '05100', '05101', '05103', '05090', '05091', '05095', '05096'].forEach((id, i) => {
      if (i < living(state).length * 2) E.helpers.spawnEnemy(state, 'e' + id, living(state).length ? living(state)[i % living(state).length].location : '05079');
    });
    const extra = ['05105', '05106', '05087', '05104'].map((id) => ({ id, effect: { '05105': 'tcuRealmTorment', '05106': 'tcuShapesMist', '05087': 'tcuWatcherGrasp', '05104': 'tcuTrappedSpirits' }[id] }));
    state.encounter.deck = shuffle(state.encounter.deck.concat(state.encounter.discard || [], extra), payload.rng);
    state.encounter.discard = [];
    log(state, '庄园坠入幽灵国度：地点翻成 Spectral 面，所有人被冲到维多利亚大厅，看守人在入口大厅。');
  }
  sc.hooks.enemyPhaseStart = (state) => {
    if ((state.enemies || []).some((e) => e.cardId === '05067' || (e.type === 'elite' && e.cardId === '05085'))) {
      // 约瑟夫的强制由议程文本处理，这里不重复。
    }
  };
  sc.hooks.roundEnd = (state) => {
    if ((state.players || []).some((p) => !p.defeated && !p.resigned && p.location === '05075')) {
      const e = nearestEnemyTrait(state, '秘社|Silver Twilight|邪教徒|Cultist');
      if (e) e.doom = (Number(e.doom) || 0) + 1;
    }
    if (state.flags.tcuWhispersDark) state.flags.tcuWhispersDark = false;
  };
  sc.hooks.enemySpawned = (state, payload) => {
    const e = payload.enemy || {};
    if (e.location === '05077' && /秘社|Silver Twilight/.test(String(e.traits || ''))) e.aloof = false;
  };
  sc.hooks.agendaAdvanced = (state, payload) => {
    if (dAgenda) dAgenda(state, payload);
    if (payload.from === 1 && state.flags.tcuSpectralRealm !== true) doorEnterSpectral(state, payload);
    if (payload.terminal && state.phase !== 'ended') {
      if (state.act.stage >= 3 && state.act.cardId === '05070') {
        state.flags.tcuBarelyEscaped = true;
        (state.players || []).forEach((p) => {
          if (!p.resigned) { p.defeated = true; p.defeatReason = '勉强逃出幽灵国度'; }
        });
        state.pendingResolution = {
          id: 'tcu-05065-agenda', title: '越过门槛', text: '你们勉强逃出幽灵国度，但没能撤退的人倒在了雾里。',
          choices: ['R1']
        };
      } else {
        state.pendingResolution = {
          id: 'tcu-05065-agenda', title: '越过门槛', text: '幽灵之雾封死退路，看守人找到了你。',
          choices: ['R3']
        };
      }
    }
  };
  sc.damageZeroed = (state, inv, e) => state.agenda.stage === 1 && /秘社|Silver Twilight/.test(String(e.traits || ''));
  sc.encounterSpawnGuard = (state, card, inv) => {
    if (state.agenda.stage !== 1) return false;
    const f = E.SCENARIO_FACTS[card.id] || {};
    if (f.type === 'enemy' && /怪物|Monster/.test(String(f.traits || ''))) {
      state.agenda.doom = Math.min(state.agenda.max, state.agenda.doom + 1);
      log(state, card.name + ' 是怪物：不放场，改为在议程上放 1 毁灭。');
      return true;
    }
    return false;
  };
  sc.hooks.moveAllowed = (state, inv, from, to) => {
    if (to.id === '05078' && state.agenda.stage === 1) return false;
    return true;
  };
  const dRoundEnd = sc.hooks.roundEnd;
  sc.hooks.roundEnd = (state, payload) => {
    if (dRoundEnd) dRoundEnd(state, payload);
    if (state.agenda.stage === 2) {
      (state.enemies || []).filter((e) => e.health > 0 && e.location === '05071' && /秘社|Silver Twilight/.test(String(e.traits || '')))
        .forEach((e) => { e.escaped = true; e.location = null; e.health = 0; });
    }
  };
  sc.hooks.enemyDefeated = (state, payload) => {
    if (payload.enemy && payload.enemy.cardId === '05057') state.flags.tcuAnetteDefeated = true;
  };

  /* ---------- 05120 隐秘之名 ---------- */
  const SECRET_UNKNOWN = ['05134', '05135', '05136', '05137', '05138', '05139', '05140'];
  const SECRET_DOORS = ['05129', '05129b', '05129c'];
  const secretUnknownName = (id) => (fact(id).name || id);

  function secretPlaceUnknown(state) {
    const id = (state.locationDeck || []).shift();
    if (!id) return null;
    const loc = state.locations[id];
    if (!loc) return null;
    if (!loc.trueName) loc.trueName = secretUnknownName(id);
    loc.name = '未知地点';
    loc.inPlay = true;
    loc.revealed = false;
    const keziah = state.locations['05133'];
    if (keziah) {
      if (keziah.links.indexOf(id) < 0) keziah.links.push(id);
      loc.links = (loc.links || []).filter((x) => x !== '05133');
      if (loc.links.indexOf('05133') < 0) loc.links.push('05133');
    }
    log(state, '未知地点牌库顶的 1 张卡牌以未揭示面进入游戏。');
    return id;
  }

  function secretBuildUnknownDeck(state, rng) {
    const ruins = '05137';
    const others = SECRET_UNKNOWN.filter((id) => id !== ruins);
    const bottomRandom = shuffle(others.slice()).slice(0, 3);
    const top = others.filter((id) => bottomRandom.indexOf(id) < 0);
    const bottom = shuffle([ruins].concat(bottomRandom));
    state.locationDeck = shuffle(top).concat(bottom);
    log(state, '未知地点牌库：上层 ' + top.length + ' 张，底层 4 张（含巫宅遗址）。');
  }

  const secretMap = [
    '05128>05132,05129,05129b,05129c',
    '05132>05128', '05129>05128', '05129b>05128', '05129c>05128'
  ].join(';');

  const secretLocations = {
    '05128': { clues: 1, x: 50, y: 52, revealed: true },
    '05129': { name: '破旧的门', cardId: '05129', shroud: 2, clues: 1, traits: '巫宅', inPlay: true, revealed: false, x: 20, y: 35 },
    '05129b': { name: '破旧的门', cardId: '05129', shroud: 2, clues: 1, traits: '巫宅', inPlay: true, revealed: false, x: 80, y: 35 },
    '05129c': { name: '破旧的门', cardId: '05129', shroud: 2, clues: 1, traits: '巫宅', inPlay: true, revealed: false, x: 50, y: 82 },
    '05132': { clues: 1, x: 50, y: 20, revealed: true },
    '05133': { clues: 0, inPlay: false, x: 50, y: 20, investigateNoClues: true },
    '05134': { inPlay: false, x: 50, y: 50 },
    '05135': { inPlay: false, x: 20, y: 35 },
    '05136': { inPlay: false, x: 80, y: 35 },
    '05137': { inPlay: false, x: 50, y: 8 },
    '05138': { inPlay: false, x: 15, y: 65 },
    '05139': { inPlay: false, x: 50, y: 80 },
    '05140': { inPlay: false, x: 85, y: 65 },
    '05141': { inPlay: false, x: 50, y: 92, clues: 3 },
    '05142': { inPlay: false, x: 50, y: 50 }
  };

  const secret = E.defineScenario({
    key: 'oa_05120', scenarioId: '05120', order: 13, next: null, xp: 2,
    chapter: 'The Circle Undone · 第三章 · 隐秘之名',
    name: '隐秘之名', englishName: 'The Secret Name',
    campaign: 'The Circle Undone', fidelity: 'manual', start: '05128', startLabel: '进入巫宅',
    cluesPerInvestigator: false,
    chaosBag: ['0', '0', '+1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto_fail', 'elder_sign'],
    map: secretMap,
    locations: secretLocations,
    act: [
      {
        id: '05125', cardId: '05125', clues: 3, label: '场景 1 · 探访巫宅',
        enter: '05132', enterAll: true, payAtEnter: true, groupClues: true, groupAt: '05132'
      },
      {
        id: '05126', cardId: '05126', clues: 5, label: '场景 2 · 巫宅之外',
        enter: '05137', payAtEnter: true, groupClues: true, groupAt: '05137'
      },
      {
        id: '05127', cardId: '05127', clues: 0, label: '场景 3 · 阻止仪式',
        autoAdvance: { custom: (st) => {
          const n = (st.enemies || []).find((e) => e.cardId === '05149' && e.health > 0);
          return !!n && (Number(n.doom) || 0) <= 0;
        } },
        resolution: 'R2'
      }
    ],
    agenda: [
      { id: '05121', cardId: '05121', doom: 4, label: '议程 1 · 隐士 · IX' },
      { id: '05122', cardId: '05122', doom: 6, label: '议程 2 · 魔宠' },
      { id: '05123', cardId: '05123', doom: 8, label: '议程 3 · 巫异光芒' },
      { id: '05124', cardId: '05124', doom: 8, resolution: 'R1', resolutionTitle: '议程 4 · 献祭标志', resolutionText: '仪式完成，你在巫宅外醒来。' }
    ],
    encounters: [
      { id: '05143', effect: 'tcuMeddlesomeFamiliar', quantity: 2 },
      { id: '05145', effect: 'tcuExtradimensionalVisions', quantity: 2 },
      { id: '05146', effect: 'tcuPulledByStars', quantity: 2 },
      { id: '05147', effect: 'tcuDisquietingDreams', quantity: 2 },
      { id: '05148', key: 'e05148', type: 'enemy', quantity: 1 },
      { id: '01159', key: 'e01159', type: 'enemy', quantity: 3 },
      { id: '05098', effect: 'tcuEvilPast', surgeIf: 'duplicate', quantity: 2 },
      { id: '05099', effect: 'tcuCenturies', quantity: 2 },
      { id: '05092', effect: 'tcuDiabolicVoices', quantity: 3 },
      { id: '05093', effect: 'tcuWracked', quantity: 2 },
      { id: '05094', effect: 'tcuBedeviled', quantity: 2 },
      { id: '05144', effect: 'tcuGhostlyPresence', quantity: 2 },
      { id: '05107', effect: 'tcuTerrorNight', surgeIf: 'failBy3', quantity: 2 },
      { id: '05108', effect: 'tcuFateFools', peril: true, quantity: 2 },
      { id: '05105', effect: 'tcuRealmTorment', quantity: 2 },
      { id: '05106', effect: 'tcuShapesMist', surge: true, quantity: 2 }
    ],
    resolutions: {
      R1: {
        label: 'R1 · 没有结局', result: 'win', xp: 2,
        text: '你在巫宅外的泥地里醒来。仪式已经完成，你只带走了零碎的记忆。',
        apply: (st) => {
          st.flags.tcuSecretNameResolved = true;
          st.flags.tcuSecretNameFailed = true;
          if (st.act.stage >= 2) st.flags.tcuGilmansJournal = true;
          if (st.act.stage >= 3) st.flags.tcuKeziahsFormulae = true;
        }
      },
      R2: {
        label: 'R2 · 仪式被阻止', result: 'win', xp: 4,
        text: '你在沃尔特·吉尔曼的房间醒来。那赫卜的仪式被阻止，床下有一只磨损的镍十字架。',
        apply: (st) => {
          st.flags.tcuSecretNameResolved = true;
          st.flags.tcuGilmansJournal = true;
          st.flags.tcuKeziahsFormulae = true;
          st.flags.tcuWornCrucifix = true;
          const lead = living(st)[0];
          if (lead) {
            st.storyAssets = st.storyAssets || [];
            if (!st.storyAssets.some((a) => a.key === 'tcuBlackBook')) {
              st.storyAssets.push({ key: 'tcuBlackBook', cardId: '05150', name: '黑书', controller: lead.id, location: lead.location });
            }
            st.flags.tcuBlackBook = true;
          }
        }
      }
    },
    winText: '你从巫宅带走了凯夏的秘密。',
    loseText: '巫宅把你留在了它的梦里。',
    how: '开局只有发霉的走道、沃尔特·吉尔曼的房间和三张破旧的门。调查员要共同花 3 线索在沃尔特房间推进第一幕；之后巫宅缩成凯夏的房间，靠调查她把未知地点逐张翻出。找到巫宅遗址后花 5 线索推进第二幕，献祭场所出现，那赫卜带着毁灭标记入场。第三幕要把那赫卜身上的毁灭全部移除，或撑到议程 4。'
  });
  sc = secret;
  sc.canResign = true;
  sc.resignMark = true;
  sc.resignResolution = 'R1';
  sc.locationAbilities = sc.locationAbilities || {};
  if (sc.locations['05133']) sc.locations['05133'].reactionHook = 'investigate';
  if (sc.locations['05139']) sc.locations['05139'].reactionHook = 'investigate';
  sc.setup = [
    { op: 'log', text: '开局：发霉的走道、沃尔特·吉尔曼的房间与三张破旧的门入场；其余未知地点组成未知地点牌库（底层含巫宅遗址）。' }
  ];

  const secretHaunted = {
    '05128': (st, inv) => {
      const loss = E.helpers.loseResources(st, inv, 3);
      if (!loss.negated && loss.lost < 3) E.helpers.takeHorror(st, inv, 3 - loss.lost);
    },
    '05129': (st, inv) => {
      const at = st.locations['05128'] ? '05128' : (st.locations['05133'] ? '05133' : inv.location);
      E.helpers.spawnEnemy(st, 'e01159', at);
      log(st, '闹鬼：一只鼠群出现在发霉的走道。');
    },
    '05132': (st) => {
      for (let i = 0; i < 2; i++) {
        const c = (st.encounter.deck || []).pop();
        if (c) st.encounter.discard.push(c);
      }
    },
    '05133': (st) => {
      const deck = st.encounter.deck || [];
      for (let i = deck.length - 1; i >= 0; i--) {
        const c = deck[i];
        if (/巫术|Witchcraft/.test(String((c && c.traits) || fact(c && c.id).traits || ''))) {
          deck.splice(i, 1);
          st.encounter.discard.push(c);
          log(st, '闹鬼：弃到巫术卡「' + (c.name || c.id) + '」并抽取它。');
          return;
        }
        st.encounter.discard.push(deck.pop());
      }
      log(st, '闹鬼：遭遇牌库中没有巫术卡。');
    },
    '05135': (st, inv) => E.helpers.takeDamage(st, inv, 1),
    '05137': (st, inv) => { inv.actions = Math.max(0, (inv.actions || 0) - 1); },
    '05138': (st, inv) => { inv.location = '05133'; },
    '05140': (st, inv) => { inv.forcedInvestigate = true; },
    '05141': (st, inv) => {
      const n = (st.enemies || []).find((e) => e.cardId === '05149' && e.health > 0);
      if (n) n.doom = (Number(n.doom) || 0) + 1;
    }
  };
  Object.keys(secretHaunted).forEach((id) => {
    if (secret.locations[id]) secret.locations[id].haunted = secretHaunted[id];
  });

  secret.locationAbilities['05132'] = {
    label: '翻阅吉尔曼的笔记：抽 3 张牌并受 1 点恐惧（每场一次）', cost: 1, once: 'tcuSecretNotes',
    use: (st, inv) => {
      E.helpers.drawCards(st, inv, 3);
      E.helpers.takeHorror(st, inv, 1);
      return { text: '你翻阅笔记，抽 3 张牌并受到 1 点恐惧' };
    }
  };
  secret.locationAbilities['05134'] = {
    label: '向过去的自己求助：每位调查员从弃牌堆拿回 1 张牌（团队每场一次）', cost: 1, once: 'tcuSecretPast',
    use: (st, inv, loc) => {
      living(st).filter((p) => p.location === '05134').forEach((p) => {
        if ((p.discard || []).length) p.hand.push(p.discard.pop());
      });
      return { text: '过去的自己把 1 张牌塞回每人手中' };
    }
  };
  secret.locationAbilities['05136'] = {
    label: '凝视古老者之城：受 2 点恐惧，翻出并连接 1 张未知地点', cost: 1,
    use: (st, inv, loc, rng) => {
      E.helpers.takeHorror(st, inv, 2);
      const id = secretPlaceUnknown(st);
      if (!id) return { ok: false, msg: '未知地点牌库已经空了' };
      const city = st.locations['05136'];
      if (city && city.links.indexOf(id) < 0) city.links.push(id);
      if (st.locations[id] && st.locations[id].links.indexOf('05136') < 0) st.locations[id].links.push('05136');
      return { text: '古老者之城与新的未知地点互相连接' };
    }
  };
  secret.locationAbilities['05137'] = {
    label: '调查巫宅遗址：智力(2)，成功治愈 2 点恐惧（每场一次）', cost: 1, once: 'tcuSecretRuinsHeal',
    use: (st, inv, loc, rng) => {
      return E.helpers.runTestThen(st, 'int', 2, rng, { inv }, (ok) => {
      if (!ok) return { text: '巫宅遗址没有回应' };
      inv.horror = Math.max(0, (inv.horror || 0) - 2);
      return { text: '巫宅遗址治愈了 2 点恐惧' };
      });
    }
  };
  secret.locationAbilities['05138'] = {
    label: '穿过 1692 年的塞勒姆监狱：智力(3)，移动到任意已揭示地点（每场一次）', cost: 1, once: 'tcuSecretGaol',
    use: (st, inv, loc, rng) => {
      return E.helpers.runTestThen(st, 'int', 3, rng, { inv }, (ok) => {
      if (!ok) return { text: '监狱的门没有打开' };
      const pool = Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false && st.locations[id].revealed && id !== inv.location);
      if (!pool.length) return { ok: false, msg: '没有其他已揭示地点' };
      inv.location = pool[Math.floor((rng || Math.random)() * pool.length)];
      return { text: '你穿过牢门，出现在 ' + st.locations[inv.location].name };
      });
    }
  };
  secret.locationAbilities['05141'] = {
    label: '移除那赫卜的 1 个毁灭（共同花费 1/人线索）', cost: 1,
    use: (st, inv) => {
      const n = (st.enemies || []).find((e) => e.cardId === '05149' && e.health > 0);
      if (!n) return { ok: false, msg: '那赫卜不在场' };
      if ((Number(n.doom) || 0) <= 0) return { ok: false, msg: '那赫卜没有毁灭标记' };
      const here = living(st).filter((p) => p.location === '05141');
      const need = Math.max(1, living(st).length);
      const sum = here.reduce((k, p) => k + (Number(p.clues) || 0), 0);
      if (!here.length || sum < need) return { ok: false, msg: '献祭场所的线索还不够（需要 ' + need + '）' };
      let due = need;
      here.forEach((p) => {
        const take = Math.min(due, Number(p.clues) || 0);
        p.clues -= take; due -= take;
      });
      n.doom = Math.max(0, (Number(n.doom) || 0) - 1);
      E.helpers.checkAct(st);
      return { text: '那赫卜失去 1 个毁灭标记' };
    }
  };
  secret.locationAbilities['05142'] = {
    label: '快速：没有线索时移动到任意已揭示地点', cost: 0,
    use: (st, inv, loc, rng) => {
      if ((Number(loc.clues) || 0) > 0) return { ok: false, msg: '古怪图形上还有线索' };
      const pool = Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false && st.locations[id].revealed && id !== '05142');
      if (!pool.length) return { ok: false, msg: '没有其他已揭示地点' };
      inv.location = pool[Math.floor((rng || Math.random)() * pool.length)];
      return { text: '你从古怪图形走到 ' + st.locations[inv.location].name };
    }
  };

  const secretBaseSetup = secret.hooks.setup;
  secret.hooks.setup = (state, payload) => {
    if (secretBaseSetup) secretBaseSetup(state, payload);
    SECRET_UNKNOWN.forEach((id) => { if (state.locations[id]) state.locations[id].inPlay = false; });
    state.locations['05133'].inPlay = false;
    state.locations['05141'].inPlay = false;
    state.locations['05142'].inPlay = false;
    state.locations['05128'].inPlay = true;
    state.locations['05128'].revealed = true;
    state.locations['05132'].inPlay = true;
    state.locations['05132'].revealed = true;
    SECRET_DOORS.forEach((id) => { state.locations[id].inPlay = true; state.locations[id].revealed = false; });
    living(state).forEach((p) => { p.location = '05128'; });
    secretBuildUnknownDeck(state, payload.rng);
    state.encounter.deck = (state.encounter.deck || []).filter((c) => c.id !== '05142' && c.id !== '05144');
    state.flags.tcuSecretNameStarted = true;
    log(state, '巫宅入场：发霉的走道、沃尔特·吉尔曼的房间和 3 张破旧的门。未知地点牌库已组成。');
  };

  secret.enemyFightBonus = (state, e) => {
    if (e.cardId === '05149') return Math.max(0, (state.agenda.stage || 1) - 1);
    if (/生物|Creature/.test(String(e.traits || ''))) {
      const brown = findById(state, '05148');
      if (brown && brown.health > 0 && !brown.exhausted) return 2;
    }
    return 0;
  };
  secret.enemyEvadeBonus = () => 0;

  secret.hooks.enterLocation = (state, payload) => {
    const loc = payload.to;
    if (!loc) return;
    if (loc.trueName && loc.name === '未知地点') loc.name = loc.trueName;
    if (SECRET_DOORS.indexOf(loc.id) >= 0 && !payload.wasRevealed) {
      loc.name = '屋主的住处';
      const at = state.locations['05128'] ? '05128' : '05133';
      E.helpers.spawnEnemy(state, 'e01159', at);
      log(state, '屋主的住处揭示：一只鼠群在发霉的走道出现。');
    }
    if (loc.id === '05137') state.flags.tcuWitchHouseRuinsFound = true;
    if (loc.id === '05135') {
      const stat = (E.helpers.totalStat(state, payload.inv, 'combat') >= E.helpers.totalStat(state, payload.inv, 'agi')) ? 'combat' : 'agi';
      E.helpers.runTestThen(state, stat, 3, payload.rng || Math.random, { inv: payload.inv }, (ok) => {
        if (!ok) {
          E.helpers.takeDamage(state, payload.inv, Math.max(1, Number((state.lastTest || {}).by) || 1));
        }
      });
    }
    if (loc.id === '05140') {
      E.helpers.runTestThen(state, 'will', 3, payload.rng || Math.random, { inv: payload.inv }, (ok) => {
        if (!ok) E.helpers.takeHorror(state, payload.inv, Math.max(1, Number((state.lastTest || {}).by) || 1));
      });
    }
  };

  secret.hooks.investigate = (state, payload) => {
    if (payload.success && payload.location.id === '05133') {
      const id = secretPlaceUnknown(state);
      if (id) log(state, '凯夏的房间：翻出未知地点，调查员可以移动到那里。');
      return;
    }
    if (!payload.success || payload.location.id !== '05139') return;
    const by = (Number((state.lastTest || {}).total) || 0) - (Number((state.lastTest || {}).difficulty) || 0);
    if (by < 2 || state.flags.tcuPhysics39Round === state.round) return;
    state.flags.tcuPhysics39Round = state.round;
    const pool = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false && state.locations[id].revealed
      && id !== '05139' && (Number(state.locations[id].clues) || 0) > 0);
    if (pool.length) {
      const target = state.locations[pool[0]];
      target.clues -= 1;
      E.helpers.gainClues(state, payload.inv, 1, target);
      log(state, '物理教室：额外发现 ' + target.name + ' 的 1 个线索。');
    }
  };

  secret.hooks.actAdvanced = (state, payload) => {
    if (payload.from === 1) {
      const old = state.locations['05132'];
      const keziah = state.locations['05133'];
      const clues = Number(old.clues) || 0;
      living(state).forEach((p) => { if (p.location === '05132') p.location = '05133'; });
      (state.enemies || []).forEach((e) => { if (e.location === '05132') e.location = '05133'; });
      keziah.inPlay = true;
      keziah.revealed = true;
      keziah.clues = clues;
      keziah.name = '凯夏的房间';
      keziah.x = 50; keziah.y = 20;
      keziah.links = [];
      ['05128', '05129', '05129b', '05129c', '05132'].forEach((id) => {
        delete state.locations[id];
      });
      const lead = living(state)[0];
      state.storyAssets = state.storyAssets || [];
      if (lead && !state.storyAssets.some((a) => a.key === 'tcuBlackBook')) {
        state.storyAssets.push({ key: 'tcuBlackBook', cardId: '05150', name: '黑书', controller: lead.id, location: lead.location });
      }
      state.flags.tcuWitchHouseOpened = true;
      state.encounter.deck = (state.encounter.deck || []).concat([
        { id: '05142', key: '05142', effect: 'tcuGeometry', name: '古怪图形' },
        { id: '05142', key: '05142', effect: 'tcuGeometry', name: '古怪图形' }
      ]);
      log(state, '第一幕推进：沃尔特·吉尔曼的房间换成凯夏的房间，其余巫宅地点离场。');
    }
    if (payload.from === 2) {
      const site = state.locations['05141'];
      site.inPlay = true;
      site.revealed = true;
      site.clues = Math.max(3, 3 * Math.max(1, living(state).length));
      const nahab = findById(state, '05149');
      if (!nahab || nahab.health <= 0) {
        E.helpers.spawnEnemy(state, 'e05149', '05141');
      } else {
        nahab.location = '05141';
      }
      const n = findById(state, '05149');
      if (n) {
        n.doom = Number(n.doom) || 0;
        if (state.agenda.stage >= 4) {
          n.doom += Number(state.agenda.doom) || 0;
          state.agenda.doom = 0;
        } else {
          n.doom += 2;
        }
        n.hunter = false;
      }
      let brown = findById(state, '05148');
      if (!brown || brown.health <= 0) brown = E.helpers.spawnEnemy(state, 'e05148', '05141');
      if (brown) brown.location = '05141';
      site.links = ['05137', '05133'].concat(SECRET_UNKNOWN.filter((id) => state.locations[id] && state.locations[id].inPlay !== false));
      site.links = site.links.filter((id, i) => site.links.indexOf(id) === i);
      site.links.forEach((id) => {
        if (!state.locations[id]) return;
        if (state.locations[id].links.indexOf('05141') < 0) state.locations[id].links.push('05141');
      });
      log(state, '第二幕推进：献祭场所入场，那赫卜与布朗·詹金被带到仪式现场。');
    }
  };

  secret.hooks.agendaAdvanced = (state, payload) => {
    (state.enemies || []).forEach((e) => {
      if (e.health <= 0) return;
      e.health += 1;
      e.maxHealth = (Number(e.maxHealth) || Number(e.health) - 1) + 1;
    });
    if (payload.from === 1) {
      const brown = findById(state, '05148');
      if (brown && brown.health > 0) {
        E.helpers.spawnEnemy(state, 'e01159', brown.location || '05128');
      } else {
        const cards = (state.encounter.deck || []).concat(state.encounter.discard || []);
        const idx = cards.findIndex((c) => c.id === '05148' || c.key === '05148');
        if (idx >= 0) {
          const card = cards[idx];
          state.encounter.deck = state.encounter.deck.filter((c) => c.id !== '05148' && c.key !== '05148');
          state.encounter.discard = state.encounter.discard.filter((c) => c.id !== '05148' && c.key !== '05148');
          E.helpers.spawnEnemy(state, 'e05148', living(state)[0] ? living(state)[0].location : '05128');
          log(state, '鼠在墙中：找出布朗·詹金并生成在队长所在地点。');
        }
      }
      if (living(state).length >= 3) {
        const at = Object.keys(state.locations).find((id) => /巫宅/.test(String(state.locations[id].traits || '')) && state.locations[id].inPlay !== false);
        E.helpers.spawnEnemy(state, 'e01159', at || '05128');
      }
    }
    if (payload.from === 2) {
      const n = findById(state, '05149');
      const at = state.act.stage === 1 ? '05132' : (state.act.stage === 2 ? '05133' : '05141');
      if (!n || n.health <= 0) {
        E.helpers.spawnEnemy(state, 'e05149', at);
      } else if (state.act.stage === 3) {
        n.doom = (Number(n.doom) || 0) + 1;
        n.location = '05141';
      } else {
        n.location = at;
        n.health = n.maxHealth || n.health;
        n.engaged = false;
        n.engagedWith = [];
        n.exhausted = true;
      }
      state.encounter.deck = (state.encounter.deck || []).concat([
        { id: '05144', key: '05144', effect: 'tcuGhostlyPresence', name: '鬼影骤现' },
        { id: '05144', key: '05144', effect: 'tcuGhostlyPresence', name: '鬼影骤现' }
      ]);
      let brown = findById(state, '05148');
      const nahab = findById(state, '05149');
      if (!brown || brown.health <= 0) {
        brown = E.helpers.spawnEnemy(state, 'e05148', nahab ? nahab.location : at);
      } else if (nahab) brown.location = nahab.location;
      log(state, '魔宠：那赫卜根据当前幕的位置入场，鬼影骤现洗入遭遇牌库。');
    }
    if (payload.from === 3) {
      const n = findById(state, '05149');
      if (state.act.stage <= 2) {
        if (n) { n.health = 0; n.location = null; n.engaged = false; n.engagedWith = []; }
        state.agenda.doom = 4;
        log(state, '巫异光芒：那赫卜被放在一边，议程 4 以 4 个毁灭开始。');
      } else if (n) {
        n.doom = (Number(n.doom) || 0) + 1;
        log(state, '巫异光芒：那赫卜获得 1 个毁灭。');
      }
    }
  };

  secret.hooks.enemySpawned = (state, payload) => {
    const e = payload.enemy;
    if (!e || e.health <= 0) return;
    const bonus = Math.max(0, Number(state.agenda.stage) || 1);
    e.health += bonus;
    e.maxHealth = (Number(e.maxHealth) || Number(e.health) - bonus) + bonus;
  };
  function secretCollapseGeometry(state) {
    const geo = state.locations['05142'];
    if (!geo || geo.inPlay === false) return;
    const here = living(state).filter((p) => p.location === '05142');
    const enemies = (state.enemies || []).filter((e) => e.health > 0 && e.location === '05142');
    const pool = Object.keys(state.locations).filter((id) => id !== '05142' && state.locations[id].inPlay !== false);
    pool.sort((a, b) => (Number(state.locations[b].clues) || 0) - (Number(state.locations[a].clues) || 0));
    const to = pool[0];
    if (to) {
      here.forEach((p) => {
        p.location = to;
        E.helpers.takeDamage(state, p, 1);
        E.helpers.takeHorror(state, p, 1);
      });
      enemies.forEach((e) => { e.location = to; });
      log(state, '古怪图形崩解：所有人与敌人被抛到 ' + state.locations[to].name + '，各受 1 伤 1 恐。');
    }
    geo.inPlay = false;
    geo.revealed = false;
    geo.links = [];
  }

  secret.hooks.enemyPhaseStart = (state) => {
    secretCollapseGeometry(state);
    const n = findById(state, '05149');
    if (n && n.health > 0 && !n.exhausted) n.doom = (Number(n.doom) || 0) + 1;
  };
  secret.hooks.enemyPhaseEnd = (state) => {
    const brown = findById(state, '05148');
    if (brown && brown.health > 0 && !brown.exhausted) {
      living(state).filter((p) => p.location === brown.location).forEach((p) => {
        const n = (p.hand || []).length;
        p.discard = (p.discard || []).concat(p.hand || []);
        p.hand = [];
        E.helpers.drawCards(state, p, n);
      });
      log(state, '布朗·詹金在场且重整：同地点调查员弃掉所有手牌后重抽。');
    }
  };
  secret.hooks.playerTurnEnd = (state, payload) => {
    const inv = payload.inv;
    if (!inv || inv.defeated) return;
    if ((inv.threats || []).some((t) => t.cardId === '05146') && !inv.movedThisTurn) {
      E.helpers.takeHorror(state, inv, 2);
    }
    if ((inv.threats || []).some((t) => t.cardId === '05147')) {
      const c = (state.encounter.deck || []).pop();
      if (c) {
        state.encounter.discard.push(c);
        log(state, '不安的梦：弃掉遭遇牌库顶的 ' + (c.name || c.id));
      } else {
        inv.threats = (inv.threats || []).filter((t) => t.cardId !== '05147');
        log(state, '不安的梦：遭遇牌库耗尽，弃掉不安的梦并揭示牌库顶 10 张卡。');
        const revealed = [];
        for (let i = 0; i < 10 && (inv.deck || []).length; i++) revealed.push(inv.deck.pop());
        const weak = [];
        revealed.forEach((card) => {
          if (card && (card.weakness || card.type === 'weakness')) {
            inv.hand.push(card);
            weak.push(card.name || card.id);
          } else if (card) {
            inv.discard.push(card);
          }
        });
        log(state, weak.length
          ? '不安的梦：抽取弱点 ' + weak.join('、') + '，其余揭示卡进入弃牌堆。'
          : '不安的梦：揭示的卡中没有弱点，全部进入弃牌堆。');
      }
    }
  };
  secret.hooks.enemyDefeated = (state, payload) => {
    const e = payload.enemy || {};
    if (e.cardId === '05149') {
      e.health = e.maxHealth || 1;
      e.damageTaken = 0;
      e.engaged = false;
      e.engagedWith = [];
      e.exhausted = true;
      e.noReadyRound = (Number(state.round) || 1) + 1;
      log(state, '那赫卜被击败：治愈所有伤害、解除交战并横置，下一次补给阶段不重整。');
      const who = state.inv && !state.inv.defeated ? state.inv : living(state)[0];
      if (who) E.helpers.gainClues(state, who, living(state).length >= 3 ? 2 : 1, state.locations[who.location]);
    }
    if (e.cardId === '05148' || e.cardId === '05149') {
      const who = state.inv && !state.inv.defeated ? state.inv : living(state)[0];
      if (who && e.cardId === '05148') E.helpers.gainClues(state, who, living(state).length >= 3 ? 2 : 1, state.locations[who.location]);
    }
  };
  secret.hooks.roundEnd = (state) => {
    const site = state.locations['05141'];
    if (site && site.inPlay !== false) {
      const want = 3 * Math.max(1, living(state).length);
      if ((Number(site.clues) || 0) < want) site.clues = want;
    }
  };

  /* 补 05043 的骷髅失败：攻击/躲避失败也触发闹鬼。 */
  sc = prologue;
  sc.hooks.testResolved = (state, payload) => {
    if (payload.success || !payload.token || !/skull/.test(String(payload.token))) return;
    if (state.flags.tcuLastAction && /attack|evade/.test(String(state.flags.tcuLastAction))) {
      resolveHaunted(state, payload.inv || state.inv);
    }
  };

  /* ================= 05161 恶罪报应 ================= */
  const wosNames = {
    '05166': '绞刑者溪', '05167': '闹鬼田野', '05168': '废弃教堂',
    '05169': '绞刑架', '05170': '绞刑架', '05171': '异教徒之墓', '05172': '异教徒之墓',
    '05173': '教堂地窖', '05174': '教堂地窖', '05175': '教堂阁楼', '05176': '教堂阁楼'
  };
  const wosLocations = {};
  const wosPair = [['05169', '05170'], ['05171', '05172'], ['05173', '05174'], ['05175', '05176']];
  const wosCoords = {
    '05166': [55, 82], '05167': [40, 45], '05168': [75, 45],
    '05169': [40, 15], '05170': [40, 15], '05171': [15, 42], '05172': [15, 42],
    '05173': [92, 42], '05174': [92, 42], '05175': [75, 15], '05176': [75, 15]
  };
  Object.keys(wosNames).forEach((id) => {
    const base = wosPair.some((p) => p.indexOf(id) >= 0) ? (wosPair.find((p) => p.indexOf(id) >= 0).find((x) => x !== id)) : null;
    const isBack = base && wosPair.find((p) => p.indexOf(id) >= 0)[1] === id;
    wosLocations[id] = {
      name: wosNames[id], cardId: id, backCardId: base, inPlay: false,
      shroud: fact(id).shroud != null ? Number(fact(id).shroud) : 3,
      backShroud: base && fact(base).shroud != null ? Number(fact(base).shroud) : null,
      clues: fact(id).clues != null ? Number(fact(id).clues) : 0,
      frontClues: fact(id).clues != null ? Number(fact(id).clues) : 0,
      backClues: 0,
      victory: Number(fact(id).victory) || 0,
      traits: id === '05167' || id === '05168' ? '地点' : '地点',
      spectral: false,
      x: wosCoords[id][0], y: wosCoords[id][1],
      links: []
    };
    if (base) wosLocations[id].backTraits = 'Spectral.';
  });
  const wosLinks = [
    ['05166', ['05167', '05168']],
    ['05167', ['05166', '05169', '05170', '05171', '05172']],
    ['05168', ['05166', '05173', '05174', '05175', '05176']],
    ['05169', ['05170', '05167', '05171', '05172', '05175', '05176']],
    ['05170', ['05169', '05167', '05171', '05172', '05175', '05176']],
    ['05171', ['05172', '05167', '05169', '05170']],
    ['05172', ['05171', '05167', '05169', '05170']],
    ['05173', ['05174', '05168']],
    ['05174', ['05173', '05168']],
    ['05175', ['05176', '05168', '05169', '05170']],
    ['05176', ['05175', '05168', '05169', '05170']]
  ];
  wosLinks.forEach(([id, arr]) => { wosLocations[id].links = arr.slice(); });

  const wos = E.defineScenario({
    key: 'oa_05161', scenarioId: '05161', order: 14, next: null, xp: 2,
    chapter: 'The Circle Undone · 第四章 · 恶罪报应',
    name: '恶罪报应', englishName: 'The Wages of Sin',
    campaign: 'The Circle Undone', fidelity: 'manual', start: '05166', startLabel: '进入绞刑者溪',
    cluesPerInvestigator: true,
    useSpectralEncounter: true,
    chaosBag: ['0', '0', '+1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto_fail', 'elder_sign'],
    map: '05166>05167,05168;05167>05169,05170,05171,05172;05168>05173,05174,05175,05176',
    locations: wosLocations,
    act: [
      { id: '05164', cardId: '05164', clues: 3, cluesPerInvestigator: true, label: '场景 1 · 追寻死者', groupClues: true },
      {
        id: '05165', cardId: '05165', clues: 0, label: '场景 2 · 追寻生者',
        autoAdvance: { custom: (st) => (st.victoryDisplay || []).filter((v) => v.source === 'wosStory').length >= 4 },
        resolution: 'R1'
      }
    ],
    agenda: [
      { id: '05162', cardId: '05162', doom: 8, label: '议程 1 · 倒吊人 · XII' },
      { id: '05163', cardId: '05163', doom: 7, label: '议程 2 · 死亡临近', resolution: 'R2', resolutionTitle: '死亡拥抱', resolutionText: '幽灵迷雾吞没了绞刑者山，看守者找到了你。' }
    ],
    encounters: [
      { id: '05179', key: 'e05179', type: 'enemy', quantity: 2 },
      { id: '05180', key: 'e05180', type: 'enemy', quantity: 2 },
      { id: '05181', effect: 'wosPunishment', quantity: 2 },
      { id: '05182', effect: 'wosBurdens', quantity: 2 },
      { id: '05183', effect: 'wosOminous', quantity: 2 },
      { id: '05184', effect: 'wosGraveLight', quantity: 2 },
      { id: '05185', effect: 'wosBane', quantity: 2 },
      { id: '05098', effect: 'tcuEvilPast', quantity: 2 },
      { id: '05099', effect: 'tcuCenturies', quantity: 2 },
      { id: '05092', effect: 'tcuDiabolicVoices', quantity: 2 },
      { id: '05093', effect: 'tcuWracked', quantity: 2 },
      { id: '05094', effect: 'tcuBedeviled', quantity: 2 },
      { id: '05107', effect: 'tcuTerrorNight', surgeIf: 'failBy3', quantity: 2 },
      { id: '05108', effect: 'tcuFateFools', peril: true, quantity: 2 }
    ],
    resolutions: {
      R1: {
        label: 'R1 · 鬼魂安息', result: 'win', xp: 2,
        text: '迷雾散去，绞刑者山恢复原状。那些女巫再次退入阴影。',
        apply: (st) => {
          st.flags.tcuWagesResolved = true;
          st.flags.tcuCornHuskDoll = true;
          st.flags.wosHereticsReleased = (st.victoryDisplay || []).filter((v) => v.source === 'wosStory').length || 4;
        }
      },
      R2: {
        label: 'R2 · 看守者的拥抱', result: 'win', xp: 0,
        text: '你闭上眼，等待死亡。再睁眼时，幽灵迷雾与看守者都已消失。',
        apply: (st) => {
          st.flags.tcuWagesResolved = true;
          st.flags.tcuSurvivedWatchersEmbrace = true;
          st.flags.wosHereticsReleased = (st.victoryDisplay || []).filter((v) => v.source === 'wosStory').length || 4;
        }
      }
    },
    winText: '你让绞刑者山的亡魂重归沉寂。',
    loseText: '幽灵迷雾吞没了你。',
    how: '开局只有绞刑者溪、闹鬼田野、废弃教堂，以及随机选择的绞刑架、异教徒之墓、教堂地窖、教堂阁楼。第一幕需全队花 3 线索/人推进；随后四名异教徒分别在四个关键地点现身。第二幕必须把地点翻到 Spectral 面，异教徒才可被交战和伤害。把 4 张未竟之事送入胜利展示区即 R1；议程 2 结束则进入 R2。'
  });

  const WOS_STORIES = {
    '05178a': { story: '05178b', loc: '05173', stats: ['int', 'combat'], penalty: 'horror', text: '在教堂地窖找到无名棺木' },
    '05178c': { story: '05178d', loc: '05169', stats: ['will', 'agi'], penalty: 'damage', text: '在绞刑架点火送别' },
    '05178e': { story: '05178f', loc: '05175', stats: ['int', 'agi'], penalty: 'resources', text: '在教堂阁楼找回旧物' },
    '05178g': { story: '05178h', loc: '05171', stats: ['will', 'combat'], penalty: 'cards', text: '在异教徒之墓挖出骸骨' },
    '05178i': { story: '05178j', loc: null, stats: ['will'], penalty: 'none', text: '拒绝甜言蜜语的亡魂' },
    '05178k': { story: '05178l', loc: null, stats: ['combat'], penalty: 'none', text: '以暴力让怨灵安息' }
  };
  Object.keys(WOS_STORIES).forEach((id) => {
    const d = ENEMY_DEFS['e' + id];
    if (!d) return;
    d.healthBonusPerInvestigator = 2;
    d.storyId = WOS_STORIES[id].story;
    d.heretic = true;
  });
  if (ENEMY_DEFS.e05086) ENEMY_DEFS.e05086.boss = false;

  const wosStoryCount = (st) => (st.victoryDisplay || []).filter((v) => v.source === 'wosStory').length;

  function wosFlip(st, loc) {
    if (!loc || loc.inPlay === false || !loc.backCardId) return { ok: false, msg: '这个地点没有背面' };
    if (st.act.stage !== 2) return { ok: false, msg: '第一幕期间地点不能翻面' };
    if (st.agenda.stage >= 2) return { ok: false, msg: '死亡临近：地点不能翻面' };
    st.flags.wosFlipRound = st.flags.wosFlipRound || {};
    if (st.flags.wosFlipRound[loc.id] === st.round) return { ok: false, msg: '这个地点本轮已经翻过面了' };
    st.flags.wosFlipRound[loc.id] = st.round;
    const oldCard = loc.cardId;
    loc.cardId = loc.backCardId;
    loc.backCardId = oldCard;
    loc.spectral = !loc.spectral;
    if (loc.backShroud != null) { const s = loc.shroud; loc.shroud = loc.backShroud; loc.backShroud = s; }
    if (loc.spectral) { loc.traits = 'Spectral.'; } else { loc.traits = '地点'; }
    (st.enemies || []).forEach((e) => {
      if (e.heretic && e.location === loc.id) {
        e.aloof = !loc.spectral;
        if (!loc.spectral) { e.engaged = false; e.engagedWith = []; }
      }
    });
    log(st, loc.name + '翻面：' + (loc.spectral ? 'Spectral 面' : '普通面'));
    return { ok: true };
  }

  wos.hooks.setup = (state, payload) => {
    const rng = (payload && payload.rng) || Math.random;
    wosPair.forEach((pair) => {
      const pick = pair[Math.floor(rng() * pair.length)];
      const other = pair.find((x) => x !== pick);
      state.locations[pick].inPlay = true;
      state.locations[pick].revealed = true;
      state.locations[pick].cardId = pick;
      state.locations[pick].backCardId = other;
      state.locations[other].inPlay = false;
    });
    ['05166', '05167', '05168'].forEach((id) => {
      state.locations[id].inPlay = true;
      state.locations[id].revealed = true;
      state.locations[id].backCardId = id + 'b';
    });
    const active = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false);
    Object.keys(state.locations).forEach((id) => {
      if (!state.locations[id].links) state.locations[id].links = [];
      state.locations[id].links = state.locations[id].links.filter((x) => active.indexOf(x) >= 0);
    });
    living(state).forEach((p) => { p.location = '05166'; });
    const heretics = Object.keys(WOS_STORIES).slice();
    shuffle(heretics, rng);
    state.hereticsSetAside = heretics.slice(0, 4);
    state.flags.wosSetAside = state.hereticsSetAside.slice();
    state.flags.wosSpectral = {};
    // 两个遭遇牌库：普通与 Spectral。
    const all = state.encounter.deck.slice();
    const spectral = all.filter((c) => /Spectral|幽灵|幽魂/i.test(String(c.traits || '')));
    state.encounter.deck = all.filter((c) => spectral.indexOf(c) < 0);
    state.spectralEncounter = { deck: shuffle(spectral.slice(), rng), discard: [] };
    state.spectralEncounter.deck.push({ id: '05087', name: '看守者之握', type: 'treachery', traits: 'Power. Spectral.', effect: 'wosWatchersGrasp' });
    state.flags.wosStarted = true;
    log(state, '恶罪报应入场：绞刑者溪、闹鬼田野、废弃教堂与四组随机双面地点。');
    log(state, '幽灵遭遇牌库 ' + state.spectralEncounter.deck.length + ' 张；普通遭遇牌库 ' + state.encounter.deck.length + ' 张。');
  };

  wos.canResign = true;
  wos.resignMark = true;
  wos.resignResolution = 'R1';
  wos.locationAbilities = wos.locationAbilities || {};
  Object.keys(wosLocations).forEach((id) => {
    wos.locationAbilities[id] = {
      label: '翻面（快速，每地点每轮一次）', cost: 0,
      use: (st, inv, loc) => {
        const r = wosFlip(st, loc);
        return r.ok ? { text: loc.name + '已翻到' + (loc.spectral ? ' Spectral 面' : '普通面') } : r;
      }
    };
  });

  wos.investigateBlocked = (state, inv, loc) => {
    if (state.act.stage === 2 && !loc.spectral) return '第二幕期间不能在非 Spectral 地点发现线索';
    return null;
  };
  wos.statModifier = (state, inv, key) => {
    if (state.phase !== 'mythos') return 0;
    const loc = state.locations[inv.location];
    if (!loc) return 0;
    if (loc.cardId === '05168' || loc.backCardId === '05168' || loc.cardId === '05168b') return -1;
    return 0;
  };
  wos.enemyBonus = (state, e, key) => {
    if (key !== 'enemyHorrorBonus') return 0;
    const loc = state.locations[e.location];
    if (!loc || (loc.cardId !== '05167' && loc.backCardId !== '05167' && loc.cardId !== '05167b')) return 0;
    return /幽灵|Geist|灵怪/i.test(String(e.traits || '')) ? 1 : 0;
  };

  wos.damageBlocked = (state, inv, e) => {
    if (e.heretic && e.location && state.locations[e.location] && !state.locations[e.location].spectral) {
      return e.name + '在非 Spectral 地点不能受到伤害';
    }
    return null;
  };

  wos.actAdvanced = (state, payload) => {
    if (payload.stage !== 2) return;
    const spots = ['05169', '05170', '05171', '05172', '05173', '05174', '05175', '05176']
      .filter((id) => state.locations[id] && state.locations[id].inPlay !== false);
    const chosen = state.hereticsSetAside || state.flags.wosSetAside || [];
    const hereIds = spots.slice(0, 4);
    hereIds.forEach((locId, i) => {
      const hid = chosen[i];
      if (!hid) return;
      const e = E.helpers.spawnEnemy(state, 'e' + hid, locId);
      if (!e) return;
      const n = Math.max(1, living(state).length);
      e.health = 2 + n * 2;
      e.healthMax = e.health;
      e.storyId = WOS_STORIES[hid].story;
      e.heretic = true;
      e.aloof = !state.locations[locId].spectral;
      e.engaged = false;
      e.engagedWith = [];
      e.actionAbility = { type: 'parleyClue', clues: 1, cost: 0, label: '快速谈判：花 1 线索看背面' };
      log(state, '异教徒在' + state.locations[locId].name + '现身。');
      state.locations[locId].clues = (Number(state.locations[locId].clues) || 0) + 2;
    });
    ['05166', '05167', '05168'].forEach((id) => {
      if (state.locations[id] && state.locations[id].inPlay !== false) {
        state.locations[id].clues = (Number(state.locations[id].clues) || 0) + 1;
      }
    });
    state.hereticsSetAside = [];
    const mem = (state.campaign && state.campaign.mementos) || [];
    if (mem.length >= 3) {
      state.storyAssets = state.storyAssets || [];
      living(state).forEach((p) => state.storyAssets.push({ key: 'wosSpectralWeb', cardId: '05177', name: '幽灵之网', controller: p.id, location: p.location }));
      log(state, '三件纪念品让你理解了女巫之歌：每名调查员获得 1 张幽灵之网。');
    }
  };

  const wosCluesHere = (state, inv) => living(state)
    .filter((p) => p.location === inv.location)
    .reduce((n, p) => n + (Number(p.clues) || 0), 0);
  const wosSpendCluesHere = (state, inv, n) => {
    let left = n;
    living(state).filter((p) => p.location === inv.location).forEach((p) => {
      const take = Math.min(left, Number(p.clues) || 0);
      p.clues = Math.max(0, (Number(p.clues) || 0) - take);
      left -= take;
    });
    return left === 0;
  };
  wos.storyAbilityFor = (state, sa, inv) => {
    if (!sa || sa.key !== 'wosSpectralWeb') return null;
    const targets = E.helpers.enemiesAt(state, inv.location).filter((e) => /Geist|幽灵|灵怪/i.test(String(e.traits || '')));
    return {
      label: '幽灵迷网 · 共同花费 1–3 线索攻击灵怪', cost: 1,
      can: () => {
        const total = wosCluesHere(state, inv);
        if (!targets.length) return '这里没有灵怪敌人';
        if (total < 1) return '所在地点没有线索';
        return null;
      },
      use: () => {
        const total = Math.min(3, wosCluesHere(state, inv));
        const e = targets[0];
        state.pendingChoice = {
          id: 'wosWebX', inv: inv.id, invName: inv.name, title: '幽灵迷网：选择花费的线索数',
          options: Array.from({ length: total }, (_, i) => ({ key: String(i + 1), label: '花费 ' + (i + 1) + ' 个线索：+' + (i + 1) + ' 技能 / +' + (i + 1) + ' 伤害' }))
        };
        state.flags.wosWebTarget = e.id;
        return { text: '幽灵迷网锁定' + e.name + '。' };
      }
    };
  };

  wos.agendaAdvanced = (state, payload) => {
    if (payload.stage !== 2) return;
    Object.keys(state.locations).forEach((id) => {
      const loc = state.locations[id];
      if (loc.inPlay === false || !loc.backCardId || loc.spectral) return;
      loc.cardId = loc.backCardId;
      loc.backCardId = wosPair.some((p) => p.indexOf(id) >= 0) ? id : null;
      loc.spectral = true;
      loc.traits = 'Spectral.';
      if (loc.backShroud != null) { const s = loc.shroud; loc.shroud = loc.backShroud; loc.backShroud = s; }
    });
    (state.enemies || []).forEach((e) => {
      if (e.heretic && e.location && state.locations[e.location] && state.locations[e.location].spectral) {
        e.aloof = false;
      }
    });
    const watcher = E.helpers.spawnEnemy(state, 'e05086', '05166');
    if (watcher) {
      watcher.name = '幽灵看守者';
      watcher.alert = true;
      watcher.hunter = true;
      watcher.boss = true;
      log(state, '死亡降临：所有地点翻到 Spectral 面，幽灵看守者出现在绞刑者溪。');
    }
    state.spectralEncounter = state.spectralEncounter || { deck: [], discard: [] };
    state.spectralEncounter.deck = shuffle(state.spectralEncounter.deck.concat(state.spectralEncounter.discard || []), Math.random);
    state.spectralEncounter.discard = [];
    state.spectralEncounter.deck.push({ id: '05087', name: '看守者之握', type: 'treachery', traits: 'Power. Spectral.', effect: 'wosWatchersGrasp' });
  };

  function wosImmediateAttack(state, e, inv) {
    if (!e || !inv || e.health <= 0 || inv.defeated) return;
    const dmg = Math.max(0, Number(e.damage) || 0);
    const hor = Math.max(0, Number(e.horror) || 0) + (wos.enemyBonus(state, e, 'enemyHorrorBonus') || 0);
    log(state, e.name + ' 立刻攻击' + inv.name + '。');
    E.helpers.takeDamage(state, inv, dmg);
    if (state.phase !== 'ended') E.helpers.takeHorror(state, inv, hor);
  }

  wos.parleyClue = (state, payload) => {
    const e = payload.enemy;
    const inv = payload.inv;
    const story = e.storyId;
    log(state, inv.name + '窥见了' + e.name + '的另一面：未竟之事。');
    if (story === '05178j') {
      e.banishOnNextDefeat = true;
      e.cannotDefeat = false;
      e.attackNow = false;
      log(state, '亡魂要求你牵起它的手。你拒绝了，它立刻发起攻击。');
      wosImmediateAttack(state, e, inv);
    } else if (story === '05178l') {
      e.banishOnNextDefeat = true;
      e.attackNow = false;
      log(state, '怨灵不接受谈判。它立刻发起攻击。');
      wosImmediateAttack(state, e, inv);
    }
  };

  function wosAddBusiness(state, e) {
    const story = e.storyId;
    const meta = Object.values(WOS_STORIES).find((x) => x.story === story);
    if (!meta) return;
    const inv = state.inv && !state.inv.defeated ? state.inv : living(state)[0];
    if (!inv) return;
    inv.threats = inv.threats || [];
    const tid = (state.flags.wosThreatId = (Number(state.flags.wosThreatId) || 0) + 1);
    inv.threats.push({
      id: tid, cardId: story, storyId: story, name: '未竟之事', type: 'wosBusiness',
      sourceEnemyId: e.cardId, location: meta.loc, stats: meta.stats, penalty: meta.penalty,
      resolve: (st, who, threat, rng) => {
        if (!threat.location || !st.locations[threat.location] || st.locations[threat.location].inPlay === false) return { keep: true };
        if ((Number(st.locations[threat.location].clues) || 0) > 0) return { keep: true };
        if (who.location !== threat.location) return { keep: true };
        const stat = threat.stats[0];
        return E.helpers.runTestThen(st, stat, 4, rng, { inv: who }, (ok) => {
          if (!ok) return { keep: true };
          st.victoryDisplay = st.victoryDisplay || [];
          if (!st.victoryDisplay.some((v) => v.id === story)) st.victoryDisplay.push({ id: story, name: '未竟之事', victory: 1, source: 'wosStory' });
          log(st, '未竟之事被送入胜利展示区（' + wosStoryCount(st) + '/4）。');
          who.threats = (who.threats || []).filter((t) => t !== threat);
          E.helpers.checkAct(st);
          return { ok: true, state: st };
        });
      }
    });
    log(state, inv.name + '的威胁区放入未竟之事（' + (meta.text || story) + '）。');
  }

  wos.enemyDefeated = (state, payload) => {
    const e = payload.enemy;
    if (!e || e.cardId !== '05178a' && !e.heretic) {
      if (e && e.cardId === '05086') {
        e.health = e.healthMax || 5;
        e.engaged = false;
        e.engagedWith = [];
        e.exhausted = true;
        e.noReadyRound = (Number(state.round) || 1) + 1;
        log(state, '幽灵看守者被击败：治愈所有伤害、解除交战并横置。');
      }
      return;
    }
    if (e.banishOnNextDefeat) {
      state.victoryDisplay = state.victoryDisplay || [];
      if (!state.victoryDisplay.some((v) => v.id === (e.storyId || e.cardId))) {
        state.victoryDisplay.push({ id: e.storyId || e.cardId, name: '未竟之事', victory: 1, source: 'wosStory' });
      }
      log(state, '亡魂被放逐，进入胜利展示区（' + wosStoryCount(state) + '/4）。');
      E.helpers.checkAct(state);
      return;
    }
    wosAddBusiness(state, e);
  };

  wos.hooks.roundEnd = (state) => {
    living(state).forEach((inv) => {
      (inv.threats || []).forEach((t) => {
        if (t.type !== 'wosBusiness') return;
        if (t.penalty === 'horror') E.helpers.takeHorror(state, inv, 1);
        else if (t.penalty === 'damage') E.helpers.takeDamage(state, inv, 1);
        else if (t.penalty === 'resources') E.helpers.loseResources(state, inv, 2);
        else if (t.penalty === 'cards') {
          const n = Math.min(2, (inv.hand || []).length);
          if (n) inv.discard = (inv.discard || []).concat(inv.hand.splice(0, n));
        }
        log(state, inv.name + '在回合结束时为未竟之事付出代价。');
      });
    });
  };

  wos.hooks.enemyDamaged = () => {};
  wos.hooks.locationFlipped = () => {};

  E.registerEncounterEffect('wosPunishment', (state, card, rng, inv) => {
    putThreat(inv, '05181', '惩罚', { type: 'hex', testStat: 'will', testDifficulty: 3, discardOnResolve: true });
  });
  E.registerEncounterEffect('wosBurdens', (state, card, rng, inv) => {
    const list = (inv.threats || []).filter((t) => t.type === 'wosBusiness');
    if (!list.length) {
      log(state, '往昔的重担：威胁区没有未竟之事，涌动。');
      E.helpers.drawEncounter(state, rng, inv);
      return;
    }
    list.forEach((t) => {
      if (t.penalty === 'horror') E.helpers.takeHorror(state, inv, 1);
      else if (t.penalty === 'damage') E.helpers.takeDamage(state, inv, 1);
      else if (t.penalty === 'resources') E.helpers.loseResources(state, inv, 2);
      else if (t.penalty === 'cards') {
        const n = Math.min(2, (inv.hand || []).length);
        if (n) inv.discard = (inv.discard || []).concat(inv.hand.splice(0, n));
      }
    });
    log(state, '往昔的重担：触发所有未竟之事的回合结束效果。');
  });
  E.registerEncounterEffect('wosOminous', (state, card, rng, inv) => {
    state.pendingChoice = {
      id: 'wosOminous', inv: inv.id, invName: inv.name, title: '不祥之兆',
      options: [
        { key: 'spectral', label: '从 Spectral 遭遇牌库顶抽 1 张' },
        { key: 'will', label: '意志(3)，失败受到 2 点恐惧' }
      ]
    };
  });
  E.registerEncounterEffect('wosGraveLight', (state, card, rng, inv) => {
    if (state.encounterCurrentFrom !== 'spectral') {
      log(state, '坟墓之光从普通遭遇牌库抽到：洗入 Spectral 遭遇牌库并涌动。');
      state.spectralEncounter = state.spectralEncounter || { deck: [], discard: [] };
      state.spectralEncounter.deck.push(card);
      E.helpers.drawEncounter(state, rng, inv);
    } else {
      E.helpers.takeDamage(state, inv, 2);
      log(state, '坟墓之光从 Spectral 牌库抽到：受到 2 点伤害。');
    }
  });
  E.registerEncounterEffect('wosBane', (state, card, rng, inv) => {
    state.pendingChoice = {
      id: 'wosBane', inv: inv.id, invName: inv.name, title: '生者之祸',
      options: [
        { key: 'unfinished', label: '把一张未竟之事翻回异教徒面并放置半血伤害' },
        { key: 'geist', label: '从 Spectral 牌库找到一只 Geist，与你交战' }
      ]
    };
  });
  E.registerEncounterEffect('wosWatchersGrasp', (state, card, rng, inv) => {
    const w = (state.enemies || []).find((e) => e.cardId === '05086' && e.health > 0);
    if (!w) return;
    w.health = Math.min(w.healthMax || 5, (Number(w.health) || 0) + 3);
    w.exhausted = false;
    log(state, '看守者之握：幽灵看守者治愈 3 点伤害并重整。');
  });

  wos.choiceResolved = (state, payload) => {
    const inv = living(state).find((p) => p.id === payload.inv) || state.inv;
    if (payload.id === 'wosWebX') {
      const x = Math.max(1, Math.min(3, Number(payload.choice) || 1));
      const target = (state.enemies || []).find((e) => e.id === state.flags.wosWebTarget && e.health > 0);
      delete state.flags.wosWebTarget;
      if (!target) return;
      if (!wosSpendCluesHere(state, inv, x)) return;
      const stat = E.helpers.totalStat(state, inv, 'will') >= E.helpers.totalStat(state, inv, 'combat') ? 'will' : 'combat';
      E.helpers.runTestThen(state, stat, Math.max(0, Number(target.fight) || 0), Math.random, { inv: inv, bonus: x }, (ok) => {
        if (ok) {
          E.helpers.damageEnemy(state, target, x);
          log(state, inv.name + '用幽灵迷网击中' + target.name + '，造成 ' + x + ' 点伤害。');
        } else {
          log(state, inv.name + '的幽灵迷网没有击中' + target.name + '。');
        }
      });
    }
    if (payload.id === 'wosOminous') {
      if (payload.choice === 'spectral') {
        const deck = state.spectralEncounter || { deck: [], discard: [] };
        const c = deck.deck.pop();
        if (c) {
          deck.discard.push(c);
          log(state, inv.name + '从 Spectral 遭遇牌库顶抽到' + c.name + '。');
          if (c.effect) E.helpers.runEncounterEffect(c.effect, state, c, Math.random, inv);
        }
      } else {
        E.helpers.runTestThen(state, 'will', 3, Math.random, { inv: inv }, (ok) => {
          if (!ok) E.helpers.takeHorror(state, inv, 2);
        });
      }
    }
    if (payload.id === 'wosBane') {
      if (payload.choice === 'unfinished') {
        const t = (inv.threats || []).find((x) => x.type === 'wosBusiness');
        if (t) {
          const e = E.helpers.spawnEnemy(state, 'e' + (t.sourceEnemyId || '05178a'), t.location);
          if (e) { e.heretic = true; e.storyId = t.storyId || t.cardId; e.health = Math.ceil((Number(e.health) || 2) / 2); }
          inv.threats = inv.threats.filter((x) => x !== t);
        }
      } else {
        const deck = state.spectralEncounter || { deck: [], discard: [] };
        let geist = null;
        while (deck.deck.length) {
          const c = deck.deck.pop();
          if (c && c.type === 'enemy' && /Geist|幽灵/i.test(String(c.traits || ''))) { geist = c; break; }
        }
        if (geist) E.helpers.spawnEnemy(state, 'e' + geist.id, inv.location);
      }
    }
  };



  /* ================= 05197 崇高利益 ================= */
  const fggKeyDefs = [
    { key: 'skull', label: '颅骨钥匙' },
    { key: 'cultist', label: '邪教徒钥匙' },
    { key: 'tablet', label: '石板钥匙' },
    { key: 'elder_thing', label: '古神钥匙' }
  ];
  const fggLocNames = {
    '05204': '会所大门', '05205': '会所大门',
    '05206': '大厅', '05207': '大厅',
    '05208': '会所酒窖', '05209': '会所酒窖',
    '05210': '休息室', '05211': '金库', '05212': '藏书室',
    '05213': '会所地下墓穴', '05214': '典礼室', '05215': '囚室', '05216': '内圣所'
  };
  const fggCoords = {
    '05204': [50, 52], '05205': [50, 52],
    '05206': [28, 28], '05207': [28, 28],
    '05208': [72, 28], '05209': [72, 28],
    '05210': [20, 58], '05211': [8, 82], '05212': [34, 82],
    '05213': [80, 58], '05214': [60, 84], '05215': [72, 84], '05216': [90, 82]
  };
  const fggLoc = {};
  Object.keys(fggLocNames).forEach((id) => {
    fggLoc[id] = {
      name: fggLocNames[id], cardId: id, inPlay: false, revealed: false,
      shroud: fact(id).shroud != null ? Number(fact(id).shroud) : 3,
      clues: fact(id).clues != null ? Number(fact(id).clues) : 0,
      victory: Number(fact(id).victory) || 0,
      traits: /Sanctum/.test(String(fact(id).traits || '')) ? '会所 · 圣所' : '会所',
      x: fggCoords[id][0], y: fggCoords[id][1],
      links: []
    };
  });
  const fggLink = (a, b) => {
    if (fggLoc[a].links.indexOf(b) < 0) fggLoc[a].links.push(b);
    if (fggLoc[b].links.indexOf(a) < 0) fggLoc[b].links.push(a);
  };
  fggLink('05204', '05206'); fggLink('05204', '05208');
  fggLink('05206', '05210'); fggLink('05208', '05213');
  fggLink('05210', '05211'); fggLink('05210', '05212');
  fggLink('05213', '05214'); fggLink('05213', '05215'); fggLink('05213', '05216');
  fggLoc['05211'].enterKey = 'elder_thing';
  fggLoc['05216'].enterKey = 'cultist';
  fggLoc['05213'].enterAnyKey = true;
  fggLoc['05214'].clues = 0;
  fggLoc['05215'].clues = 0;

  function fggAddKey(st, key, location, extra) {
    st.keys = st.keys || [];
    st.keys.push(Object.assign({ key: key.key, label: key.label, holder: null, location: location || null, enemyId: null }, extra || {}));
  }
  function fggPlaceRandomKey(st, locationId, extra, rng, preferKey) {
    const loc = st.locations[locationId];
    if (loc && loc.fggKeyPlaced) return null;
    if (loc) loc.fggKeyPlaced = true;
    const free = (st.keys || []).filter((k) => !k.holder && !k.enemyId && !k.location);
    let key = null;
    if (free.length) {
      key = (preferKey && free.find((k) => k.key === preferKey))
        || free[Math.floor(((rng || Math.random)()) * free.length)];
      key.location = locationId;
      Object.assign(key, extra || {});
    } else {
      const used = new Set((st.keys || []).filter((k) => k.bonus).map((k) => k.key));
      const token = used.has('plus') ? (used.has('minus') ? null : 'minus') : 'plus';
      if (!token) return null;
      key = Object.assign({
        key: token, label: token === 'plus' ? '+ 混乱标记' : '- 混乱标记',
        bonus: true, holder: null, location: locationId, enemyId: null, victory: 1
      }, extra || {});
      st.keys.push(key);
      log(st, (loc ? loc.name : locationId) + '：没有剩余钥匙，改为放置 ' + key.label + '（胜利 1）。');
      
    }
    if (key) log(st, '钥匙放置：' + key.label + ' → ' + (loc ? loc.name : locationId));
    return key;
  }
  function fggBoxAsset(st) {
    return (st.storyAssets || []).find((sa) => sa.key === 'fggPuzzleBox');
  }
  function fggBoxOwner(st) {
    const box = fggBoxAsset(st);
    if (!box || !box.controller) return null;
    return st.players.find((p) => p.id === box.controller) || null;
  }
  function fggGiveBox(st, inv) {
    let box = fggBoxAsset(st);
    if (!box) {
      box = { key: 'fggPuzzleBox', cardId: '05228', name: '谜匣', controller: null, location: inv ? inv.location : null };
      st.storyAssets = st.storyAssets || [];
      st.storyAssets.push(box);
    }
    if (inv) { box.controller = inv.id; box.location = inv.location; }
    return box;
  }
  function fggHasKey(st, inv, id) {
    return (st.keys || []).some((k) => k.key === id && k.holder === inv.id);
  }
  function fggKeyAt(st, id) {
    return (st.keys || []).find((k) => k.key === id) || null;
  }
  function fggTakeEnemyKey(st, e, inv) {
    (st.keys || []).forEach((k) => { if (k.enemyId === e.id) { k.enemyId = null; k.holder = inv ? inv.id : null; k.location = inv ? null : e.location; } });
  }
  function fggAllAtSamePlace(st) {
    const owner = fggBoxOwner(st);
    if (!owner) return false;
    const here = owner.location;
    const keys = st.keys || [];
    return keys.length >= 4 && keys.every((k) => k.holder && st.players.some((p) => p.id === k.holder && p.location === here));
  }
  function fggSilver(e) {
    return /Silver Twilight|银暮|暮光会|会所/i.test(String(e.traits || ''));
  }
  function fggSpawnNathan(st) {
    const members = !!st.flags.fggLodgeMember;
    const at = members ? '05212' : '05216';
    if (st.locations[at]) { st.locations[at].inPlay = true; st.locations[at].revealed = true; }
    st.enemies = st.enemies.filter((e) => !(e.cardId === '05217' && e.health > 0));
    const e = E.helpers.spawnEnemy(st, 'e05217', at);
    if (e) {
      e.parley = { custom: true };
      e.parleyProgress = 0;
      e.cultist = true;
      fggGiveBox(st, null);
      const box = fggBoxAsset(st);
      if (box) { box.enemyId = e.id; box.location = at; box.controller = null; }
      log(st, '内森·威克在' + st.locations[at].name + '现身，谜匣在他手中。');
    }
    return e;
  }
  function fggBoxToInv(st, inv) {
    const box = fggBoxAsset(st);
    if (box) { box.enemyId = null; box.controller = inv ? inv.id : null; box.location = inv ? inv.location : box.location; }
  }
  function fggNathanGone(st, inv) {
    if (st.flags.fggNathanGone) return;
    st.flags.fggNathanGone = true;
    fggBoxToInv(st, inv);
    log(st, '内森·威克离开了岗位，谜匣落入' + (inv ? inv.name : '调查员') + '手中。');
    E.helpers.checkAct(st);
  }
  function fggAgendaDoom(st, n, enemy) {
    st.agenda.doom = Math.min(Number(st.agenda.max) || 999, (Number(st.agenda.doom) || 0) + n);
  }
  function fggSpawnBeast(st) {
    if (st.flags.fggBeastSpawned) return null;
    st.flags.fggBeastSpawned = true;
    const box = fggBoxAsset(st);
    const at = (box && (box.location || (box.controller && (st.players.find((p) => p.id === box.controller) || {}).location))) || '05216';
    if (st.locations[at]) st.locations[at].revealed = true;
    const e = E.helpers.spawnEnemy(st, 'e05220', at);
    const doom = Number(st.agenda.doom) || 0;
    if (e) {
      const b = Math.floor(Math.max(0, doom) / 2);
      e.fight += b; e.evade += b; e.damage += b; e.horror += b;
      st.flags.fggBeast = true;
      log(st, '谜匣被移除：召唤兽在' + st.locations[at].name + '现身。');
    }
    st.storyAssets = (st.storyAssets || []).filter((sa) => sa.key !== 'fggPuzzleBox');
    return e;
  }

  const fgg = E.defineScenario({
    key: 'oa_05197', scenarioId: '05197', order: 15, next: null, xp: 1,
    chapter: 'The Circle Undone · 第五章 · 崇高利益',
    name: '崇高利益', englishName: 'For the Greater Good',
    campaign: 'The Circle Undone', fidelity: 'manual', start: '05204', startLabel: '进入会所大门',
    cluesPerInvestigator: true,
    chaosBag: ['0', '0', '+1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto_fail', 'elder_sign'],
    map: '05204>05206,05208;05206>05210;05208>05213;05210>05211,05212;05213>05214,05215,05216',
    locations: fggLoc,
    act: [
      { id: '05200', cardId: '05200', clues: 3, cluesPerInvestigator: true, label: '场景 1 · 热情款待', groupClues: true },
      { id: '05202', cardId: '05202', clues: 0, label: '场景 2 · 取得装置', autoAdvance: { custom: (st) => !!st.flags.fggNathanGone } },
      {
        id: '05203', cardId: '05203', clues: 0, label: '场景 3 · 四把钥匙',
        autoAdvance: { custom: (st) => fggAllAtSamePlace(st) },
        resolutionByFlag: { fggLodgeMember: 'R1', fggOutsider: 'R2' }
      }
    ],
    agenda: [
      { id: '05198', cardId: '05198', doom: 8, label: '议程 1 · 教皇 · V' },
      { id: '05199', cardId: '05199', doom: 10, label: '议程 2 · 目的与手段', terminal: true }
    ],
    encounters: [
      { id: '05217', key: 'e05217', type: 'enemy', quantity: 0 },
      { id: '05218', key: 'e05218', type: 'enemy', quantity: 2 },
      { id: '05219', key: 'e05219', type: 'enemy', quantity: 1 },
      { id: '05220', key: 'e05220', type: 'enemy', quantity: 0 },
      { id: '05221', key: 'e05221', type: 'enemy', quantity: 2 },
      { id: '05222', key: 'e05222', type: 'enemy', quantity: 2 },
      { id: '05223', effect: 'fggCallToOrder', quantity: 2 },
      { id: '05224', effect: 'fggExpulsion', quantity: 2 },
      { id: '05225', effect: 'fggBeneath', quantity: 2 },
      { id: '05226', effect: 'fggMark', quantity: 2 },
      { id: '05218', key: 'e05218', type: 'enemy', quantity: 0 }
    ],
    resolutions: {
      N0: {
        label: '无结局 · 逃出会所', result: 'resign', xp: 0,
        text: '你逃出会所，身后的仪式仍在继续。',
        apply: (st) => { st.flags.tcuGuardianEmerged = true; }
      },
      R1: {
        label: 'R1 · 会所成员', result: 'win', xp: 1,
        text: '桑福德从你手中接过谜匣，又把它交还给你。他决定告诉你更多真相。',
        apply: (st) => {
          st.flags.tcuDiscoveredHowToOpenPuzzleBox = true;
          st.flags.tcuPuzzleBoxStory = true;
          st.flags.fggResolved = 'R1';
        }
      },
      R2: {
        label: 'R2 · 局外人', result: 'win', xp: 1,
        text: '你关上匣盖，躲进书架后。会所成员谈到今夜在无人岛上完成的束缚仪式。',
        apply: (st) => {
          st.flags.tcuDiscoveredHowToOpenPuzzleBox = true;
          st.flags.tcuPuzzleBoxStory = true;
          st.flags.tcuOverheardBindingRite = true;
          st.flags.fggResolved = 'R2';
        }
      },
      R3: {
        label: 'R3 · 守护者被击败', result: 'win', xp: 2,
        text: '你杀死了从匣中冲出的守护兽，但谜匣也在战斗中彻底损毁。',
        apply: (st) => {
          st.flags.tcuGuardianOfTheTrapDefeated = true;
          st.flags.fggResolved = 'R3';
        }
      }
    },
    winText: '你带着谜匣与钥匙离开了银暮会所。',
    loseText: '会所的仪式吞没了你。',
    how: '在会所大门集合。第一幕按当前路线（会所成员/局外人）收集线索；随后内森·威克带着谜匣出现，击败、闪避或以意志(3)谈判成功都能取得谜匣。之后集齐颅骨、邪教徒、石板、古神四把钥匙，并让持匣者与四名持钥者同处一地，即可打开谜盒。钥匙可从无线索地点快速取走，也可从会所狱卒、囚室看守或奥古斯特手中取得。'
  });

  fgg.hooks.setup = (state, payload) => {
    const rng = (payload && payload.rng) || Math.random;
    const raw = state.flags || {};
    const member = !!(raw.tcuLodgeMembers || raw.members_of_the_lodge);
    state.flags.fggLodgeMember = member;
    state.flags.fggOutsider = !member;
    state.flags.fggSetAside = ['05211', '05212', '05214', '05215', '05216'];
    Object.keys(state.locations).forEach((id) => { state.locations[id].inPlay = false; state.locations[id].revealed = false; });
    state.locations['05204'].inPlay = true;
    state.locations['05204'].revealed = true;
    const lobby = member ? '05206' : '05207';
    const cellar = member ? '05208' : '05209';
    const removedGates = member ? '05205' : '05204';
    state.locations[lobby].inPlay = true;
    state.locations[cellar].inPlay = true;
    state.locations['05210'].inPlay = true;
    state.locations['05213'].inPlay = true;
    state.locations['05205'].inPlay = false;
    ['05206', '05207'].forEach((id) => {
      state.locations[id].links = id === lobby ? ['05204', '05210'] : [];
    });
    ['05208', '05209'].forEach((id) => {
      state.locations[id].links = id === cellar ? ['05204', '05213'] : [];
    });
    state.locations['05204'].links = [lobby, cellar];
    state.locations['05210'].links = [lobby, '05211', '05212'];
    state.locations['05213'].links = [cellar, '05214', '05215', '05216'];
    if (!member) {
      state.locations[lobby].sealed = true;
      state.locations[cellar].sealed = true;
      state.locations[lobby].clues = 1;
      state.locations[cellar].clues = 0;
    }
    state.locations['05214'].name = '圣所门廊';
    state.locations['05215'].name = '圣所门廊';
    state.locations['05214'].clues = 0;
    state.locations['05215'].clues = 0;
    if (state.keys) state.keys.length = 0;
    const defs = fggKeyDefs.slice();
    shuffle(defs, rng);
    defs.forEach((k) => fggAddKey(state, k, null, {}));
    if (member) {
      state.locations[lobby].revealed = true;
      state.locations[cellar].revealed = true;
      fggPlaceRandomKey(state, lobby, {}, rng);
      fggPlaceRandomKey(state, cellar, {}, rng);
    }
    state.storyAssets = (state.storyAssets || []).filter((sa) => sa.key !== 'fggAugust');
    living(state).forEach((p) => { p.location = '05204'; });
    state.act.cardId = member ? '05200' : '05201';
    state.act.label = member ? '场景 1 · 热情款待' : '场景 1 · 潜入会所';
    state.act.clues = Math.max(1, living(state).length) * (member ? 3 : 2);
    state.agenda.cardId = '05198';
    state.agenda.label = '议程 1 · 教皇 · V';
    state.agenda.max = 8;
    state.flags.fggStarted = true;
    log(state, '银暮会所入场：' + (member ? '会所成员路线，前厅与地窖各放 1 把钥匙' : '局外人潜入路线，四把钥匙先放在一边') + '。');
  };

  fgg.canResign = true;
  fgg.resignMark = true;
  fgg.resignResolution = 'N0';
  fgg.locationAbilities = {};
  fgg.locationAbilities['05204'] = {
    label: '在会所大门试探入口（快速）', cost: 0,
    use: (st, inv, loc, rng) => {
      if (!st.flags.fggOutsider) return { ok: false, msg: '会所成员无需在门外等待' };
      const lobby = st.locations['05207'];
      const cellar = st.locations['05209'];
      if (lobby && !lobby.sealed) return { ok: false, msg: '大厅已经打开' };
      const options = [];
      if (lobby && lobby.sealed) options.push({ key: 'lobby', label: '与守卫谈判，走进大厅' });
      if (cellar && cellar.sealed) {
        const need = Math.max(1, living(st).length);
        options.push({ key: 'cellar', label: '从后门潜入（共同花 ' + need + ' 线索）' });
      }
      if (!options.length) return { ok: false, msg: '大门已经打开' };
      st.pendingChoice = { id: 'fggGateEntry', inv: inv.id, invName: inv.name, title: '会所大门', options };
      return { text: '你观察会所大门与后巷。' };
    }
  };
  fgg.locationAbilities['05210'] = {
    label: '与奥古斯特谈判（共同花 2/人线索，取得钥匙）', cost: 1,
    use: (st, inv, loc, rng) => {
      const key = (st.keys || []).find((k) => k.requiresStory === '奥古斯特·林德奎斯特' && !k.holder);
      if (!key) return { ok: false, msg: '奥古斯特已经把钥匙交出去了' };
      if (!loc.revealed) return { ok: false, msg: '休息室尚未揭示' };
      const need = 2 * Math.max(1, living(st).length);
      const here = living(st).filter((p) => p.location === '05210');
      const sum = here.reduce((n, p) => n + (Number(p.clues) || 0), 0);
      if (sum < need) return { ok: false, msg: '休息室的线索不够（需要 ' + need + '，现有 ' + sum + '）' };
      let due = need;
      here.forEach((p) => { const take = Math.min(due, Number(p.clues) || 0); p.clues -= take; due -= take; });
      st.storyAssets = (st.storyAssets || []).filter((sa) => sa.key !== 'fggAugust');
      key.requiresStory = null;
      key.location = null;
      key.holder = inv.id;
      st.flags.fggAugustSpenders = here.map((p) => p.id);
      st.pendingChoice = {
        id: 'fggAugustCost', inv: inv.id, invName: inv.name, title: '奥古斯特的代价',
        options: [{ key: 'damage', label: '每名参与者受到 1 点伤害' }, { key: 'horror', label: '每名参与者受到 1 点恐惧' }]
      };
      return { text: '奥古斯特交出了钥匙，但要求你们付出代价。' };
    }
  };
  fgg.locationAbilities['05214'] = null;
  delete fgg.locationAbilities['05214'];

  fgg.hooks.enterLocation = (state, payload) => {
    const loc = payload.to || payload.location;
    if (!loc) return;
    if (loc.id === '05210') {
      ['05211', '05212'].forEach((id) => { if (state.locations[id]) state.locations[id].inPlay = true; });
      if (!(state.storyAssets || []).some((sa) => sa.key === 'fggAugust')) {
        state.storyAssets = state.storyAssets || [];
        state.storyAssets.push({ key: 'fggAugust', cardId: '05227', name: '奥古斯特·林德奎斯特', controller: null, location: '05210' });
      }
      if (!loc.fggKeyPlaced) {
        fggPlaceRandomKey(state, '05210', { requiresStory: '奥古斯特·林德奎斯特' }, null, 'elder_thing');
      }
      log(state, '休息室揭示：金库与藏书室进入游戏，奥古斯特带着一把钥匙在场。');
    }
    if (loc.id === '05213') {
      ['05214', '05215', '05216'].forEach((id) => { if (state.locations[id]) state.locations[id].inPlay = true; });
      log(state, '会所地下墓穴揭示：内圣所与两扇圣所门廊进入游戏。');
    }
    if (loc.id === '05214' && !loc.fggOpened) {
      loc.fggOpened = true;
      loc.name = '典礼室'; loc.clues = 2; loc.revealed = true;
      log(state, '圣所门廊打开：典礼室暴露出来。');
    }
    if (loc.id === '05215' && !loc.fggOpened) {
      loc.fggOpened = true;
      loc.name = '囚室'; loc.clues = 1; loc.revealed = true;
      const jailor = E.helpers.spawnEnemy(state, 'e05218', '05215');
      if (jailor) { jailor.doom = (Number(jailor.doom) || 0) + 2; }
      log(state, '圣所门廊打开：囚室暴露，会所狱卒在里面。');
    }
    if (loc.id === '05211' && !loc.fggKeyPlaced) {
      fggPlaceRandomKey(state, '05211', {}, null);
    }
    if (loc.id === '05216' && !loc.fggKeyPlaced) {
      fggPlaceRandomKey(state, '05216', {}, null);
    }
    if (loc.id === '05207' || loc.id === '05208' || loc.id === '05211' || loc.id === '05216') {
      loc.revealed = true;
    }
  };

  fgg.enemyScenarioBonus = (state, e) => {
    if (e.cardId === '05220') return Math.floor((Number(state.agenda.doom) || 0) / 2);
    return 0;
  };
  fgg.enemyEvadeBonus = (state, e) => (e.cardId === '05220' ? Math.floor((Number(state.agenda.doom) || 0) / 2) : 0);

  fgg.hooks.enemySpawned = (state, payload) => {
    const e = payload.enemy;
    if (!e) return;
    if (e.cardId === '05218' || e.cardId === '05219') {
      e.doom = (Number(e.doom) || 0) + 2;
      const free = (state.keys || []).filter((k) => !k.holder && !k.enemyId && !k.requiresStory && !k.location);
      if (free.length) {
        const pick = free[Math.floor(Math.random() * free.length)];
        pick.enemyId = e.id;
        e.hasKey = pick.key;
      }
    }
    if (e.cardId === '05222') e.doom = (Number(e.doom) || 0) + 2;
    if (e.cardId === '05220') {
      const b = Math.floor((Number(state.agenda.doom) || 0) / 2);
      e.fight += b; e.evade += b; e.damage += b; e.horror += b;
    }
  };

  fgg.hooks.enemyDefeated = (state, payload) => {
    const e = payload.enemy;
    if (!e) return;
    if (e.cardId === '05217') {
      state.victoryDisplay = state.victoryDisplay || [];
      if (!state.victoryDisplay.some((v) => v.id === '05217')) state.victoryDisplay.push({ id: '05217', name: '内森·威克', victory: 1, source: 'enemy' });
      fggNathanGone(state, state.inv);
    }
    if (e.cardId === '05220') {
      state.pendingResolution = { id: 'fgg-R3', title: '守护者倒下', text: '召唤兽被击败，谜匣随之崩毁。', choices: ['R3'] };
      return;
    }
    if (state.agenda.stage === 1 && fggSilver(e)) {
      const here = (state.enemies || []).filter((x) => x.health > 0 && x.location === e.location && fggSilver(x));
      here.forEach((x) => {
        if ((Number(x.doom) || 0) > 0) { x.doom -= 1; fggAgendaDoom(state, 1); }
      });
      log(state, '击败银暮会所敌人：现场留下证据，同地点敌人的毁灭被移到议程。');
    }
    if (e.hasKey) {
      const k = (state.keys || []).find((x) => x.key === e.hasKey);
      if (k) { k.enemyId = null; k.holder = state.inv ? state.inv.id : null; k.location = state.inv ? null : e.location; log(state, '取得' + k.label + '。'); }
    }
    E.helpers.checkAct(state);
  };

  fgg.hooks.enemyEvaded = (state, payload) => {
    const e = payload.enemy;
    const inv = payload.inv;
    if (!e) return;
    if (e.cardId === '05217') fggNathanGone(state, inv);
    if (e.cardId === '05219' && inv) {
      const by = (Number((state.lastTest || {}).total) || 0) - (Number((state.lastTest || {}).difficulty) || 0);
      if (by >= 2 && e.hasKey) {
        const k = (state.keys || []).find((x) => x.key === e.hasKey);
        if (k) { k.enemyId = null; k.holder = inv.id; e.hasKey = null; log(state, inv.name + '闪避囚室看守，取得' + k.label + '。'); }
      }
    }
    if (state.flags.fggOutsider && state.act.stage === 1 && e.doom) {
      e.doom = 0;
      log(state, '潜入会所：闪避成功后移除该敌人的全部毁灭。');
    }
  };

  fgg.parleyFor = (state, inv, e, rng) => {
    if (e.cardId === '05217') {
      const n = Math.max(1, living(state).length);
      return E.helpers.runTestThen(state, 'will', 3, rng, { inv: inv }, (ok) => {
      if (!ok) {
        const dmg = Number(e.damage) || 1; const hor = Number(e.horror) || 1;
        E.helpers.takeDamage(state, inv, dmg);
        if (state.phase !== 'ended') E.helpers.takeHorror(state, inv, hor);
        return { ok: true, state: state, text: '内森拒绝了你的提议，并攻击了你。' };
      }
      e.parleyProgress = (Number(e.parleyProgress) || 0) + 1;
      log(state, '谈判成功：内森身上已有 ' + e.parleyProgress + ' / ' + n + ' 个资源。');
      if (e.parleyProgress >= n) {
        state.victoryDisplay = state.victoryDisplay || [];
        if (!state.victoryDisplay.some((v) => v.id === '05217')) state.victoryDisplay.push({ id: '05217', name: '内森·威克', victory: 1, source: 'enemy' });
        e.health = 0; e.engaged = false;
        fggNathanGone(state, inv);
      }
      return { ok: true, state: state, text: '你说服内森另寻他法。' };
      });
    }
    if (e.cardId === '05222') {
      return E.helpers.runTestThen(state, 'will', 4, rng, { inv: inv }, (ok) => {
      if (ok) {
        if ((Number(e.doom) || 0) > 0) { e.doom -= 1; inv.clues = (Number(inv.clues) || 0) + 1; }
        return { ok: true, state: state, text: '你从虚空骑士身上取走 1 个毁灭，它变成线索。' };
      }
      E.helpers.takeDamage(state, inv, Number(e.damage) || 1); E.helpers.takeHorror(state, inv, Number(e.horror) || 1);
      return { ok: true, state: state, text: '虚空骑士拒绝了谈判。' };
      });
    }
    if (e.cardId === '05218') {
      return E.helpers.runTestThen(state, 'int', 3, rng, { inv: inv }, (ok) => {
      if (ok) {
        if (e.hasKey) {
          const k = (state.keys || []).find((x) => x.key === e.hasKey);
          if (k) { k.enemyId = null; k.holder = inv.id; e.hasKey = null; log(state, inv.name + '从会所狱卒手中取得' + k.label + '。'); }
        } else if ((Number(e.doom) || 0) > 0) e.doom -= 1;
        return { ok: true, state: state, text: '狱卒交出了钥匙或毁灭。' };
      }
      E.helpers.takeDamage(state, inv, Number(e.damage) || 1);
      return { ok: true, state: state, text: '狱卒拒绝了你。' };
      });
    }
    return { ok: false, msg: '这个敌人不能谈判' };
  };
  if (ENEMY_DEFS.e05217) ENEMY_DEFS.e05217.parley = { custom: true };
  if (ENEMY_DEFS.e05222) ENEMY_DEFS.e05222.parley = { custom: true };
  if (ENEMY_DEFS.e05218) ENEMY_DEFS.e05218.parley = { custom: true };

  fgg.hooks.actAdvanced = (state, payload) => {
    if (payload.stage === 2) {
      fggSpawnNathan(state);
    }
    if (payload.stage === 3 && !state.flags.fggNathanGone) {
      fggNathanGone(state, state.inv);
    }
  };

  fgg.hooks.agendaAdvanced = (state, payload) => {
    if (payload.stage === 2 && !payload.terminal) {
      const top = [];
      for (let i = 0; i < 5 && (state.encounter.deck || []).length; i++) top.push(state.encounter.deck.pop());
      state.encounter.discard = (state.encounter.discard || []).concat(top);
      living(state).forEach((p) => {
        const cult = state.encounter.discard.find((c) => c && c.type === 'enemy' && /Cultist|邪教徒/.test(String((c.traits || '') + (c.name || ''))));
        if (cult) {
          state.encounter.discard = state.encounter.discard.filter((c) => c !== cult);
          E.helpers.spawnEnemy(state, 'e' + cult.id, p.location);
          log(state, p.name + '从会议中抽到邪教徒敌人：' + cult.name);
        }
      });
      log(state, '议程推进：心智会议——弃掉遭遇牌库顶 5 张，并按顺序抽出邪教徒。');
    }
    if (payload.stage === 2 && payload.terminal) {
      fggSpawnBeast(state);
      state.agenda.doom = 0;
      state.agenda.max = 99;
      log(state, '议程抵达终点：崇高利益。谜匣被移除，召唤兽出现。');
    }
  };

  fgg.hooks.choiceResolved = (state, payload) => {
    if (payload.id === 'fggGateEntry') {
      const inv = state.players.find((p) => p.id === payload.inv) || state.inv;
      if (payload.choice === 'lobby') {
        const lobby = state.locations['05207'];
        if (lobby) { lobby.sealed = false; lobby.revealed = true; }
        fggPlaceRandomKey(state, '05207', {}, null);
        log(state, '守卫认出你们，放你们进入大厅。');
      } else if (payload.choice === 'cellar') {
        const cellar = state.locations['05209'];
        const here = living(state).filter((p) => p.location === '05204');
        const need = Math.max(1, living(state).length);
        const sum = here.reduce((n, p) => n + (Number(p.clues) || 0), 0);
        if (sum < need) { log(state, '后门的线索不足，潜入失败。'); return; }
        let due = need;
        here.forEach((p) => { const take = Math.min(due, Number(p.clues) || 0); p.clues -= take; due -= take; });
        if (cellar) { cellar.sealed = false; cellar.revealed = true; }
        log(state, '你们在会所大门共同花费 ' + need + ' 个线索，从后门进入酒窖。');
      }
    }
    if (payload.id === 'fggAugustCost') {
      const ids = state.flags.fggAugustSpenders || [];
      ids.forEach((id) => {
        const p = state.players.find((x) => x.id === id);
        if (!p) return;
        if (payload.choice === 'damage') E.helpers.takeDamage(state, p, 1);
        else E.helpers.takeHorror(state, p, 1);
      });
      state.flags.fggAugustSpenders = [];
    }
  };

  fgg.hooks.roundEnd = (state) => {
    const room = state.locations['05214'];
    if (!room || room.inPlay === false || !room.revealed) return;
    living(state).filter((p) => p.location === '05214').forEach((p) => {
      if (fggHasKey(state, p, 'skull')) return;
      E.helpers.takeHorror(state, p, 1);
    });
  };

  fgg.hooks.investigatorDefeated = (state, payload) => {
    const inv = payload.inv;
    if (!inv) return;
    const box = fggBoxAsset(state);
    if (box && box.controller === inv.id) {
      const other = living(state).find((p) => p.id !== inv.id);
      box.controller = other ? other.id : null;
      box.location = other ? other.location : inv.location;
    }
    (state.keys || []).forEach((k) => { if (k.holder === inv.id) { k.holder = null; k.location = inv.location; } });
  };

  E.registerEncounterEffect('fggCallToOrder', (state, card, rng, inv) => {
    const disc = state.encounter.discard || [];
    const cults = disc.filter((c) => c && c.type === 'enemy' && /Cultist|邪教徒/.test(String((c.traits || '') + (c.name || ''))))
      .sort((a, b) => disc.indexOf(a) - disc.indexOf(b)).slice(0, 2);
    if (!cults.length) {
      log(state, '号召令没有找到邪教徒，涌动。');
      E.helpers.drawEncounter(state, rng, inv);
      return;
    }
    const pool = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false && state.locations[id].revealed
      && !(state.enemies || []).some((e) => e.health > 0 && e.location === id))
      .sort((a, b) => (Number(state.locations[b].clues) || 0) - (Number(state.locations[a].clues) || 0));
    const at = pool[0] || inv.location;
    cults.forEach((c) => {
      state.encounter.discard = state.encounter.discard.filter((x) => x !== c);
      E.helpers.spawnEnemy(state, 'e' + c.id, at);
    });
    log(state, '号召令：' + cults.map((c) => c.name).join('、') + ' 出现在' + state.locations[at].name);
  });
  E.registerEncounterEffect('fggExpulsion', (state, card, rng, inv) => {
    const cults = (state.enemies || []).filter((e) => e.health > 0 && /Cultist|邪教徒/.test(String((e.traits || '') + e.name)));
    if (!cults.length) { E.helpers.drawEncounter(state, rng, inv); return; }
    const e = cults[0];
    e.exhausted = false; e.location = inv.location; e.engaged = true; e.engagedWith = [inv.id];
    E.helpers.takeDamage(state, inv, Number(e.damage) || 1); E.helpers.takeHorror(state, inv, Number(e.horror) || 0);
    (state.keys || []).forEach((k) => { if (k.holder === inv.id) { k.holder = null; k.location = null; k.enemyId = e.id; e.hasKey = k.key; } });
    log(state, '驱逐：' + e.name + '冲到' + inv.name + '面前并攻击。');
  });
  E.registerEncounterEffect('fggBeneath', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'int', 3, rng, { inv: inv }, (ok) => {
    if (ok) return;
    let by = (Number((state.lastTest || {}).total) || 0) - 3;
    by = Math.max(1, Math.abs(by));
    for (let i = 0; i < by; i++) {
      if ((Number(inv.clues) || 0) > 0) inv.clues -= 1;
      else E.helpers.takeHorror(state, inv, 1);
    }
    log(state, '会所之下：智力检定失败，付出了 ' + by + ' 个代价。');
    });
  });
  E.registerEncounterEffect('fggMark', (state, card, rng, inv) => {
    (state.keys || []).forEach((k) => {
      if (!k.holder) return;
      const p = state.players.find((x) => x.id === k.holder);
      if (!p) return;
      if (k.key === 'skull') E.helpers.takeDamage(state, p, 1);
      if (k.key === 'cultist') E.helpers.takeHorror(state, p, 1);
      if (k.key === 'tablet') { for (let i = 0; i < 2 && p.hand.length; i++) p.discard.push(p.hand.pop()); }
      if (k.key === 'elder_thing') E.helpers.loseResources(state, p, 3);
    });
    log(state, '会所印记：所有持钥者按钥匙种类付出代价。');
  });

  /* ================= 05238 聚合幻灭 ================= */
  const UAD_ISLES = ['05251', '05252', '05253', '05254', '05255', '05256'];
  const UAD_NAMES = {
    '05249': '米斯卡塔尼克河', '05250': '禁地海岸', '05257': '幽魂陷阱',
    '05251': '立石', '05252': '迷雾空地', '05253': '弃林',
    '05254': '苔藓石阶', '05255': '闹鬼泉', '05256': '腐朽柳树'
  };
  const UAD_COORDS = {
    '05249': [50, 12], '05250': [50, 40], '05257': [50, 90],
    '05251': [25, 68], '05252': [72, 68], '05253': [20, 88],
    '05254': [78, 88], '05255': [38, 88], '05256': [62, 88]
  };
  const UAD_CIRCLE = {
    '05251': { a: 'will', b: 'int', diff: 10, text: '检视立石前的火盆' },
    '05252': { a: 'will', b: 'agi', diff: 11, text: '穿过空地上的迷雾' },
    '05253': { a: 'will', b: 'combat', diff: 11, text: '在弃林中清出一条路' },
    '05254': { a: 'combat', b: 'agi', diff: 10, text: '探索苔藓石阶' },
    '05255': { a: 'int', b: 'agi', diff: 9, text: '抵达泉心的火盆' },
    '05256': { a: 'int', b: 'combat', diff: 9, text: '在腐树中找到火盆' }
  };
  const uadLoc = {};
  Object.keys(UAD_NAMES).forEach((id) => {
    uadLoc[id] = {
      name: UAD_NAMES[id], cardId: id, inPlay: false, revealed: false,
      shroud: fact(id).shroud != null ? Number(fact(id).shroud) : 3,
      clues: fact(id).clues != null ? Number(fact(id).clues) : 0,
      victory: Number(fact(id).victory) || 0,
      traits: id === '05257' ? '岛. 仪式.' : '岛.',
      x: UAD_COORDS[id][0], y: UAD_COORDS[id][1], links: [],
      brazier: false
    };
  });
  const uadLink = (a, b) => {
    if (uadLoc[a].links.indexOf(b) < 0) uadLoc[a].links.push(b);
    if (uadLoc[b].links.indexOf(a) < 0) uadLoc[b].links.push(a);
  };
  uadLink('05249', '05250');
  UAD_ISLES.forEach((id) => {
    uadLink('05250', id);
    uadLink(id, '05257');
    UAD_ISLES.filter((x) => x !== id).forEach((x) => uadLink(id, x));
  });
  const uadAllIsles = (st, wantLit) => {
    const isles = UAD_ISLES.filter((id) => st.locations[id] && st.locations[id].inPlay !== false);
    return isles.length > 0 && isles.every((id) => st.locations[id].revealed && !!st.locations[id].brazier === !!wantLit);
  };
  const uadWatcher = (st) => (st.enemies || []).find((e) => e.cardId === '05086' && e.health > 0);
  const uadVariant = (st) => (st.flags.uadActV1 ? 1 : st.flags.uadActV2 ? 2 : st.flags.uadActV3 ? 3 : 4);
  const uadRevealIsles = (st) => UAD_ISLES.forEach((id) => {
    if (st.locations[id] && st.locations[id].inPlay !== false) st.locations[id].revealed = true;
  });

  const uad = E.defineScenario({
    key: 'oa_05238', scenarioId: '05238', order: 16, next: null, xp: 1,
    chapter: 'The Circle Undone · 第六章 · 聚合幻灭',
    name: '聚合幻灭', englishName: 'Union and Disillusion',
    campaign: 'The Circle Undone', fidelity: 'manual', start: '05249', startLabel: '从米斯卡塔尼克河上岛',
    cluesPerInvestigator: true,
    chaosBag: ['0', '0', '+1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto_fail', 'elder_sign'],
    map: '05249>05250;05250>05251,05252,05253,05254,05255,05256;05251>05257;05252>05257;05253>05257;05254>05257;05255>05257;05256>05257',
    locations: uadLoc,
    act: [
      { id: '05241', cardId: '05241', clues: 3, cluesPerInvestigator: true, label: '场景 1 · 无人岛', groupClues: true },
      { id: '05242', cardId: '05242', clues: 2, cluesPerInvestigator: true, label: '场景 2 · 命定灵魂', groupClues: true },
      {
        id: '05243', cardId: '05243', clues: 0, label: '场景 3 · 雾外',
        cardIdsByFlag: { uadActV1: '05243', uadActV2: '05244', uadActV3: '05245', uadActV4: '05246' },
        autoAdvance: { custom: (st) => uadAllIsles(st, uadVariant(st) === 1) }
      },
      {
        id: '05247', cardId: '05247', clues: 0, label: '场景 4 · 束缚仪式',
        cardIdsByFlag: { uadActV1: '05247', uadActBroken: '05248' },
        autoAdvance: { custom: (st) => !!st.flags.uadWatcherDefeated && !!st.locations['05257'].brazier === (uadVariant(st) === 1) },
        resolutionByFlag: { uadActV1: 'R1', uadActBroken: 'R4' }
      }
    ],
    agenda: [
      { id: '05239', cardId: '05239', doom: 8, label: '议程 1 · 恋人 · VI' },
      { id: '05240', cardId: '05240', doom: 10, label: '议程 2 · 命运交叉点', resolution: 'R5', resolutionTitle: '胜者诞生', resolutionText: '仪式终于完成，只有一方从迷雾中走出。' }
    ],
    encounters: [
      { id: '05266', key: 'e05266', type: 'enemy', quantity: 2 },
      { id: '05267', key: 'e05267', type: 'enemy', quantity: 2 },
      { id: '05268', effect: 'uadEager', quantity: 2 },
      { id: '05269', effect: 'uadPsychopomp', quantity: 2 },
      { id: '05270', effect: 'uadDeathApproaches', quantity: 2 },
      { id: '05271', effect: 'uadMarked', quantity: 2 },
      { id: '05087', effect: 'uadGrasp', quantity: 2 },
      { id: '05088', key: 'e05088', type: 'enemy', quantity: 1 },
      { id: '05257', effect: 'uadGaze', quantity: 2 },
      { id: '05272', effect: 'uadWatcherGaze', quantity: 2 }
    ],
    resolutions: {
      N0: { label: '无结局 · 逃回河岸', result: 'resign', xp: 0, text: '你逃回船里，身后的仪式仍在继续。', apply: (st) => { st.flags.uadNoResolution = true; } },
      R1: { label: 'R1 · 会所束缚了守望者', result: 'win', xp: 2, text: '桑福德把亡魂的记忆收入皮面书。会所完成了束缚。', apply: (st) => { st.flags.uadWatcherBound = true; st.flags.uadLodgeWon = true; } },
      R4: { label: 'R4 · 女巫完成了破碎仪式', result: 'win', xp: 2, text: '安妮特与她的 coven 把亡魂从凡世束缚中释放。', apply: (st) => { st.flags.uadWatcherReleased = true; st.flags.uadCovenWon = true; } },
      R5: { label: 'R5 · 会所赢得战役', result: 'lose', xp: 0, text: '幸存者在迷雾中倒下。银暮会所赢得了这场战役。', apply: (st) => { st.flags.uadLodgeWon = true; st.flags.uadCampaignOver = true; } }
    },
    winText: '无人岛的仪式终于结束。',
    loseText: '迷雾吞没了整座岛。',
    how: '在米斯卡塔尼克河上岸，先探索禁地海岸与两处随机无人岛。每处火盆都能用 Circle 行动点燃或熄灭。第一幕结束后，每名调查员会被随机送到一处新的无人岛；第二幕期间不能离开自己面前的地点。第三幕要求所有在场无人岛的火盆达到当前路线要求（会所路线点燃，女巫路线熄灭）。最后在幽魂陷阱击败守望者：束缚仪式要求火盆点燃，破碎仪式要求火盆熄灭。'
  });

  uad.setup = (uad.setup || []).concat([
    { op: 'log', text: '开局：从米斯卡塔尼克河上岸；禁地海岸与随机两处无人岛入场；按战役路线设置初始火盆；议程初始毁灭按已释放异教徒数量放置。' }
  ]);
  uad.hooks.setup = (state, payload) => {
    const rng = (payload && payload.rng) || Math.random;
    const raw = state.flags || {};
    const coven = !!(raw.tcuSidedWithCoven || raw.sided_with_the_coven);
    const lodge = !coven;
    state.flags.uadCoven = coven;
    state.flags.uadLodge = lodge;
    state.flags.uadActV1 = lodge;
    state.flags.uadActV2 = !!(coven && raw.tcuInnerCircle && raw.tcuDeceivingLodge);
    state.flags.uadActV3 = !!(coven && !state.flags.uadActV2 && ((raw.tcuDeceivingLodge ? 1 : 0) + (raw.tcuHidCoven ? 1 : 0) + (raw.tcuHidMementos ? 1 : 0) >= 2));
    state.flags.uadActV4 = !!(coven && !state.flags.uadActV2 && !state.flags.uadActV3);
    state.flags.uadActBroken = !state.flags.uadActV1;
    Object.keys(state.locations).forEach((id) => {
      state.locations[id].inPlay = false;
      state.locations[id].revealed = false;
      state.locations[id].brazier = false;
      state.locations[id].noLeave = false;
      state.locations[id].frontOf = null;
    });
    state.locations['05249'].inPlay = true;
    state.locations['05249'].revealed = true;
    state.locations['05250'].inPlay = true;
    state.locations['05250'].revealed = true;
    const pool = UAD_ISLES.slice();
    shuffle(pool, rng);
    const chosen = pool.slice(0, 2);
    state.flags.uadSetAside = pool.slice(2);
    chosen.forEach((id) => { state.locations[id].inPlay = true; state.locations[id].revealed = false; });
    state.locations['05249'].links = ['05250'];
    state.locations['05250'].links = chosen.concat([]);
    chosen.forEach((id) => { state.locations[id].links = ['05250', '05257'].concat(chosen.filter((x) => x !== id)); });
    if (coven) {
      state.locations['05250'].brazier = true;
      chosen.forEach((id) => { state.locations[id].brazier = true; });
      log(state, '女巫路线：禁地海岸与两处无人岛的火盆已经点燃。');
    } else {
      log(state, '会所路线：火盆初始未点燃。');
    }
    state.locations['05257'].inPlay = false;
    state.locations['05257'].brazier = false;
    living(state).forEach((p) => { p.location = '05249'; });
    state.flags.uadFront = {};
    state.flags.uadWatcherDefeated = false;
    // 按战役中释放的异教徒数量给议程加初始毁灭。
    const released = Number(raw.tcuHereticsReleased || raw.heretics_released) || 0;
    state.agenda.doom = Math.max(0, Math.min(4, released));
    state.act.clues = Math.max(1, living(state).length) * 3;
    state.flags.uadStarted = true;
    log(state, '聚合幻灭入场：' + (coven ? '站在女巫一侧' : '站在会所一侧') + '。初始火盆状态已设置。');
  };
  uad.canResign = true;
  uad.resignMark = true;
  uad.resignResolution = 'N0';
  uad.locationAbilities = {};
  uad.locationAbilities['05249'] = { label: '划船离开无人岛（撤退）', cost: 1, use: () => ({ text: '你划船离开，把仪式留在了雾里。' }) };
  uad.locationAbilities['05250'] = {
    label: 'Circle · 找到林间火盆（意志或智力 3）', cost: 1,
    use: (st, inv, loc, rng) => {
      const stat = E.helpers.totalStat(st, inv, 'will') >= E.helpers.totalStat(st, inv, 'int') ? 'will' : 'int';
      return E.helpers.runTestThen(st, stat, 3, rng, { inv }, (ok) => {
      if (!ok) return { text: '你没有找到火盆。' };
      loc.brazier = !loc.brazier;
      return { text: '禁地海岸的火盆' + (loc.brazier ? '被点燃' : '被熄灭') };
      });
    }
  };
  UAD_ISLES.forEach((id) => {
    const c = UAD_CIRCLE[id];
    uad.locationAbilities[id] = {
      label: 'Circle · ' + c.text + '（' + c.a + '+' + c.b + ' ' + c.diff + '）', cost: 1,
      use: (st, inv, loc, rng) => {
        const base = Math.max(E.helpers.totalStat(st, inv, c.a), E.helpers.totalStat(st, inv, c.b));
        const bonus = Math.min(E.helpers.totalStat(st, inv, c.a), E.helpers.totalStat(st, inv, c.b));
        return E.helpers.runTestThen(st, c.a, c.diff, rng, { inv, bonus }, (ok) => {
        if (!ok) {
          const failBy = Math.max(0, c.diff - ((Number((st.lastTest || {}).total) || base + bonus)));
          if (failBy > 0) {
            if (id === '05251') st.flags.uadCirclePenalty = st.round;
            else if (id === '05252') { if ((Number(loc.doom) || 0) === 0) { loc.doom = 1; } }
            else if (id === '05255') E.helpers.takeDamage(st, inv, 1);
            else if (id === '05256' && inv.hand.length) inv.discard.push(inv.hand.pop());
          }
          return { text: 'Circle 检定失败，火盆没有变化。' };
        }
        loc.brazier = !loc.brazier;
        return { text: loc.name + '的火盆' + (loc.brazier ? '被点燃' : '被熄灭') };
        });
      }
    };
  });
  uad.locationAbilities['05257'] = {
    label: 'Circle · 完成或打断仪式（四技能合计 20）', cost: 1,
    use: (st, inv, loc, rng) => {
      const vals = ['will', 'int', 'combat', 'agi'].map((k) => E.helpers.totalStat(st, inv, k));
      const base = Math.max.apply(null, vals);
      const bonus = vals.reduce((a, b) => a + b, 0) - base;
      return E.helpers.runTestThen(st, 'will', 20, rng, { inv, bonus }, (ok) => {
      if (!ok) {
        E.helpers.takeDamage(st, inv, 1); E.helpers.takeHorror(st, inv, 1);
        return { text: '仪式没有回应，你受到 1 伤 1 恐。' };
      }
      loc.brazier = !loc.brazier;
      return { text: '幽魂陷阱的火盆' + (loc.brazier ? '被点燃' : '被熄灭') };
      });
    }
  };

  uad.hooks.actAdvanced = (state, payload) => {
    if (payload.stage === 2) {
      const rng = Math.random;
      const aside = state.flags.uadSetAside || [];
      state.flags.uadFront = {};
      living(state).forEach((p, i) => {
        const pick = aside.shift() || UAD_ISLES.find((id) => state.locations[id].inPlay !== false && state.locations[id].frontOf == null);
        if (!pick) return;
        const loc = state.locations[pick];
        loc.inPlay = true; loc.revealed = false; loc.frontOf = i;
        if (state.flags.uadCoven) loc.brazier = true;
        loc.links = ['05250', '05257'];
        if (state.locations['05250'].links.indexOf(pick) < 0) state.locations['05250'].links.push(pick);
        p.location = pick;
        loc.noLeave = true;
        state.flags.uadFront[p.id] = pick;
        log(state, p.name + '被迷雾带到' + loc.name + '，随机故事卡在此结算。');
      });
      state.flags.uadSetAside = aside;
    }
    if (payload.stage === 3) {
      UAD_ISLES.forEach((id) => {
        const loc = state.locations[id];
        if (loc.inPlay !== false) loc.noLeave = false;
      });
      const trap = state.locations['05257'];
      trap.inPlay = true; trap.revealed = true;
      if (state.flags.uadCoven) trap.brazier = true;
      const watcher = E.helpers.spawnEnemy(state, 'e05086', '05249');
      if (watcher) {
        watcher.retaliate = true;
        const souls = Math.max(0, Number(state.flags.uadStolenSouls) || 0);
        watcher.fight += souls;
        watcher.health += souls;
        watcher.maxHealth += souls;
      }
      living(state).forEach((p) => { if (state.locations[p.location]) state.locations[p.location].noLeave = false; });
      if (state.flags.uadActV1) {
        E.helpers.spawnEnemy(state, 'e05090', '05257');
      } else if (state.flags.uadActV3) {
        E.helpers.spawnEnemy(state, 'e05090', '05257');
        if (state.flags.tcuJosefAlive) E.helpers.spawnEnemy(state, 'e05085', '05257');
      }
      log(state, '第三幕揭示幽魂陷阱，守望者在米斯卡塔尼克河出现。');
    }
  };

  uad.hooks.agendaAdvanced = (state, payload) => {
    if (payload.stage === 2) {
      const souls = Math.max(0, Number(state.flags.tcuTakenByWatcher) || 0);
      state.flags.uadStolenSouls = souls;
      const w = uadWatcher(state);
      if (w) { w.fight += souls; w.health += souls; w.maxHealth += souls; }
      state.encounter.deck.push.apply(state.encounter.deck, state.encounter.discard || []);
      state.encounter.discard = [];
      shuffle(state.encounter.deck, Math.random);
      log(state, '被窃灵魂：守望者获得 ' + souls + ' 点强化。遭遇弃牌堆洗回牌库。');
    }
  };

  uad.hooks.enemyDefeated = (state, payload) => {
    const e = payload.enemy;
    if (!e || e.cardId !== '05086') return;
    const trap = state.locations['05257'];
    if (trap && trap.inPlay !== false && e.location === '05257' && state.act.stage === 4 && !!trap.brazier === (uadVariant(state) === 1)) {
      state.flags.uadWatcherDefeated = true;
      log(state, '守望者在幽魂陷阱被击败，仪式条件已经满足。');
      E.helpers.checkAct(state);
    }
    e.health = e.maxHealth;
    e.engaged = false; e.engagedWith = []; e.exhausted = true;
    e.noReadyRound = state.round;
    log(state, '守望者没有被真正消灭：治愈全部伤害、解除交战并横置，下次补给不重整。');
  };
  uad.hooks.enemyEvaded = () => {};
  uad.enemyFightBonus = (state, e) => {
    if (e.cardId === '05086' && e.location === '05257') return 0;
    return 0;
  };

  uad.hooks.roundEnd = (state) => {
    const w = uadWatcher(state);
    if (w && w.exhausted && state.round > (Number(w.noReadyRound) || 0)) w.exhausted = false;
  };

  if (ENEMY_DEFS.e05267) ENEMY_DEFS.e05267.preyStat = 'int';
  if (ENEMY_DEFS.e05266) { ENEMY_DEFS.e05266.aloof = true; ENEMY_DEFS.e05266.hunter = true; }

  E.registerEncounterEffect('uadEager', (state, card, rng, inv) => {
    const diff = 2 + Math.max(0, Number(inv.damage) || 0);
    E.helpers.runTestThen(state, 'will', diff, rng, { inv }, (ok) => {
    if (!ok) E.helpers.takeHorror(state, inv, 2);
    });
  });
  E.registerEncounterEffect('uadPsychopomp', (state, card, rng, inv) => {
    putThreat(inv, '05269', '灵魂向导之歌', { actionLabel: '意志(3)弃掉', cost: 1, permanent: false, value: 2, resolve: { kind: 'will', diff: 3 } });
    log(state, '灵魂向导之歌进入' + inv.name + '的威胁区。');
  });
  E.registerEncounterEffect('uadDeathApproaches', (state, card, rng, inv) => {
    putThreat(inv, '05270', '死亡逼近', { actionLabel: '意志(3)弃掉', cost: 1, permanent: false, value: 2, resolve: { kind: 'will', diff: 3 } });
    log(state, '死亡逼近进入' + inv.name + '的威胁区。');
  });
  E.registerEncounterEffect('uadMarked', (state, card, rng, inv) => {
    const diff = 2 + Math.max(0, Number(inv.horror) || 0);
    E.helpers.runTestThen(state, 'agi', diff, rng, { inv }, (ok) => {
    if (!ok) E.helpers.takeDamage(state, inv, 2);
    });
  });
  E.registerEncounterEffect('uadGrasp', (state, card, rng, inv) => {
    const w = uadWatcher(state); if (!w) return;
    w.health = Math.min(w.maxHealth, w.health + 3); w.exhausted = false;
    E.helpers.takeDamage(state, inv, Number(w.damage) || 1); E.helpers.takeHorror(state, inv, Number(w.horror) || 0);
    w.location = inv.location; w.engaged = true; w.engagedWith = [inv.id];
  });
  E.registerEncounterEffect('uadWatcherGaze', (state, card, rng, inv) => {
    const waiting = living(state).slice();
    const watcher = (state.enemies || []).find((e) => e.cardId === '05086' && e.health > 0);
    const nextGaze = () => {
      const p = waiting.shift();
      if (!p) return;
      E.helpers.runTestThen(state, 'will', 5, rng || Math.random, { inv: p }, (ok) => {
        if (!ok) {
          const loc = state.locations[p.location];
          const wloc = watcher && state.locations[watcher.location];
          const target = loc && loc.haunted ? loc : (wloc && wloc.haunted ? wloc : null);
          if (target) target.haunted(state, p);
          else { E.helpers.takeDamage(state, p, 1); E.helpers.takeHorror(state, p, 1); }
        }
        nextGaze();
      });
    };
    nextGaze();
  });

  E.registerEncounterEffect('uadGaze', (state, card, rng, inv) => {
    const waiting = living(state).slice();
    const nextGaze = () => {
      const p = waiting.shift();
      if (!p) return;
      E.helpers.runTestThen(state, 'will', 5, rng, { inv: p }, (ok) => {
        if (!ok) {
          const loc = state.locations[p.location];
          if (loc && loc.haunted && typeof loc.haunted === 'function') loc.haunted(state, p);
          else { E.helpers.takeDamage(state, p, 1); E.helpers.takeHorror(state, p, 1); }
        }
        nextGaze();
      });
    };
    nextGaze();
  });

  /* ================= 05284 混沌魔掌 ================= */
  const CHAOS_PAIRS = [
    { role: 'FH', ids: ['05290', '05291'] },
    { role: 'RT', ids: ['05292', '05293'] },
    { role: 'SS', ids: ['05294', '05295'] },
    { role: 'UP', ids: ['05296', '05297'] },
    { role: 'SC', ids: ['05298', '05299'] },
    { role: 'MD', ids: ['05300', '05301'] }
  ];
  const CHAOS_ROLE_OF = {};
  CHAOS_PAIRS.forEach((p) => p.ids.forEach((id) => { CHAOS_ROLE_OF[id] = p.role; }));
  ['05302', '05304'].forEach((id) => { CHAOS_ROLE_OF[id] = 'HH'; });
  ['05303', '05305'].forEach((id) => { CHAOS_ROLE_OF[id] = 'ST'; });
  const CHAOS_COORDS = {
    '05300': [36, 18], '05301': [36, 18],
    '05292': [64, 18], '05293': [64, 18],
    '05302': [9, 48], '05304': [9, 48],
    '05296': [30, 48], '05297': [30, 48],
    '05294': [50, 48], '05295': [50, 48],
    '05290': [70, 48], '05291': [70, 48],
    '05303': [91, 48], '05305': [91, 48],
    '05298': [50, 78], '05299': [50, 78]
  };
  const CHAOS_LINKS = {
    FH: ['RT', 'SS', 'ST'], RT: ['FH', 'SS', 'MD', 'HH'], SS: ['FH', 'RT', 'UP', 'HH', 'SC', 'MD'],
    UP: ['SS', 'MD', 'HH'], SC: ['SS'], MD: ['RT', 'SS', 'UP'], HH: ['RT', 'SS', 'UP', 'FH', 'ST'], ST: ['FH', 'HH']
  };
  const CHAOS_NAMES = {
    FH: '法兰西山', RT: '河畔镇', SS: '南城区', UP: '上城区', SC: '南教堂', MD: '商业区', HH: '绞刑者山丘', ST: '银暮秘社'
  };
  const chaosLoc = {};
  Object.keys(CHAOS_ROLE_OF).forEach((id) => {
    chaosLoc[id] = {
      id: id, name: fact(id).name || CHAOS_NAMES[CHAOS_ROLE_OF[id]], cardId: id, inPlay: false, revealed: false,
      shroud: fact(id).shroud != null ? Number(fact(id).shroud) : 3,
      clues: fact(id).clues != null ? Number(fact(id).clues) : 0,
      victory: Number(fact(id).victory) || 0,
      traits: '阿卡姆.', x: CHAOS_COORDS[id][0], y: CHAOS_COORDS[id][1], links: [],
      breaches: 0, doom: 0, blankText: false, gateway: false
    };
  });

  function chaosActive(st) {
    return Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false && id !== '05284');
  }
  function chaosRoleId(st, role) {
    const ids = st.flags.chaosActiveIds || {};
    return ids[role] || null;
  }
  function chaosRandom(st, n) {
    const pool = shuffle((st.flags.chaosSetAside || []).slice(), Math.random);
    const out = [];
    for (let i = 0; i < pool.length && out.length < n; i++) {
      const active = (st.flags.chaosTwin || {})[pool[i]];
      if (active && st.locations[active] && st.locations[active].inPlay !== false && out.indexOf(active) < 0) out.push(active);
    }
    return out;
  }
  function chaosPhaseKey(st) {
    return statePhaseKey(st);
  }
  function statePhaseKey(st) {
    return (Number(st.round) || 0) + ':' + String(st.phase || '');
  }
  function chaosAddBreach(st, id, fromIncursion, depth) {
    const loc = st.locations[id];
    if (!loc || loc.inPlay === false) return;
    const key = chaosPhaseKey(st);
    if (fromIncursion && loc.incursionPhase === key) return;
    if ((Number(loc.breaches) || 0) >= 3) {
      if (fromIncursion && loc.incursionPhase === key) return;
      chaosIncursion(st, id, depth || 0);
      return;
    }
    loc.breaches = (Number(loc.breaches) || 0) + 1;
    log(st, loc.name + ' 放置 1 个裂口（' + loc.breaches + '/3）。');
    if (loc.breaches >= 3) log(st, loc.name + ' 已经有 3 个裂口，下一次放置将触发入侵。');
  }
  function chaosIncursion(st, id, depth) {
    const loc = st.locations[id];
    if (!loc || (depth || 0) > 40) return;
    const key = chaosPhaseKey(st);
    loc.incursionPhase = key;
    const had = Number(loc.breaches) || 0;
    loc.breaches = 0;
    loc.doom = (Number(loc.doom) || 0) + 1;
    log(st, '入侵！' + loc.name + ' 移除 ' + had + ' 个裂口，放置 1 个毁灭标记，并向所有连接地点扩散裂口。');
    (loc.links || []).forEach((n) => chaosAddBreach(st, n, true, (depth || 0) + 1));
  }
  function chaosPlaceRandomBreaches(st, n) {
    const ids = chaosRandom(st, n);
    ids.forEach((id) => chaosAddBreach(st, id, false, 0));
  }
  function chaosMoveToAct(st, id, n) {
    const loc = st.locations[id];
    if (!loc) return 0;
    const moved = Math.min(Math.max(0, Number(n) || 0), Number(loc.breaches) || 0);
    loc.breaches -= moved;
    st.act.breaches = (Number(st.act.breaches) || 0) + moved;
    if (moved) log(st, '从 ' + loc.name + ' 移动 ' + moved + ' 个裂口到当前场景（场景共 ' + st.act.breaches + ' 个）。');
    return moved;
  }
  function chaosBoss(st) {
    return (st.enemies || []).find((e) => (e.cardId === '05286b' || e.cardId === '05288b') && e.health > 0) || null;
  }
  function chaosSyncBossHealth(st, restore) {
    const boss = chaosBoss(st);
    if (!boss) return;
    const clues = living(st).reduce((n, p) => n + (Number(p.clues) || 0), 0);
    const oldMax = Number(boss.maxHealth) || 0;
    const max = Math.max(1, 6 * Math.max(1, living(st).length) - 2 * clues);
    boss.maxHealth = max;
    if (restore && max > oldMax) boss.health = Math.min(max, (Number(boss.health) || 0) + (max - oldMax));
    boss.health = Math.min(boss.health, max);
  }
  function chaosCardIcon(card, stat) {
    const c = typeof card === 'string' ? (E.CARDS[card] || fact(card)) : (card || {});
    const icons = c.icons || {};
    return Number(icons[stat] || 0) + Number(icons.wild || 0);
  }
  function chaosDiscardOne(st, inv, id, stat) {
    const loc = st.locations[id];
    if (!inv.hand.length) { log(st, '没有手牌可以弃掉。'); return; }
    st.pendingChoice = {
      id: 'chaosDiscard:' + id + ':' + stat, inv: inv.id, invName: inv.name,
      title: '弃掉 1 张手牌（' + (loc ? loc.name : '') + '）',
      options: inv.hand.map((c, i) => ({ key: String(i), label: (typeof c === 'string' ? ((E.CARDS[c] || {}).name || c) : c.name) + '（' + stat + '图标 ' + chaosCardIcon(c, stat) + '）' }))
    };
  }

  const chaos = E.defineScenario({
    key: 'oa_05284', scenarioId: '05284', order: 17, next: null, xp: 1,
    chapter: 'The Circle Undone · 第七章 · 混沌魔掌',
    name: '混沌魔掌', englishName: 'In the Clutches of Chaos',
    campaign: 'The Circle Undone', fidelity: 'manual', start: '05294', startLabel: '从南城区开始',
    cluesPerInvestigator: true, agendaNoDoom: true,
    setup: [
      { op: 'log', text: '设置：按官方把“毁灭改为裂口”的战车规则置入；南城区为起点，裂口与入侵从随机地点开始扩散。' }
    ],
    chaosBag: ['0', '0', '+1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto_fail', 'elder_sign'],
    locations: chaosLoc,
    act: [
      {
        id: '05286a', cardId: '05286a', clues: 3, cluesPerInvestigator: true, label: '场景 1 · 黑暗知识',
        cardIdsByFlag: { chaosAnette: '05286a', chaosCarl: '05288a' }, groupClues: true,
        action: {
          label: '快速 · 移除当前场景 3 个裂口，随机地点放 1 线索', cost: 0,
          use: (st) => {
            if ((Number(st.act.breaches) || 0) < 3) return { ok: false, msg: '当前场景的裂口不足 3 个' };
            st.act.breaches -= 3;
            const at = chaosRandom(st, 1)[0];
            if (at && st.locations[at]) {
              st.locations[at].clues = (Number(st.locations[at].clues) || 0) + 1;
              log(st, '移除 3 个裂口：' + st.locations[at].name + ' 放置 1 个线索。');
            }
            return { text: '黑暗知识在随机地点显现。' };
          }
        }
      },
      {
        id: '05287', cardId: '05287', clues: 0, label: '场景 2 · 坟墓彼端',
        cardIdsByFlag: { chaosAnette: '05287', chaosCarl: '05289' },
        autoAdvance: { custom: (st) => !!st.flags.chaosBossDefeated },
        resolutionByFlag: { chaosAnette: 'R1', chaosCarl: 'R2' },
        action: {
          label: '快速 · 移除当前场景 3 个裂口，随机地点放 1 线索', cost: 0,
          use: (st) => {
            if ((Number(st.act.breaches) || 0) < 3) return { ok: false, msg: '当前场景的裂口不足 3 个' };
            st.act.breaches -= 3;
            const at = chaosRandom(st, 1)[0];
            if (at && st.locations[at]) st.locations[at].clues = (Number(st.locations[at].clues) || 0) + 1;
            return { text: '移除 3 个裂口，随机地点出现 1 个线索。' };
          }
        }
      }
    ],
    agenda: [
      {
        id: '05285', cardId: '05285', doom: 7, label: '议程 1 · 战车 · VII',
        resolutionByFlag: { chaosAnette: 'R3', chaosCarl: 'R4' }
      }
    ],
    encounters: [
      { id: '05306', effect: 'chaosManifest', quantity: 2 },
      { id: '05307', effect: 'chaosGateway', quantity: 2 },
      { id: '05308', effect: 'chaosTerror', quantity: 2 },
      { id: '05309', key: 'e05309', type: 'enemy', quantity: 1 },
      { id: '05310', effect: 'chaosSecrets', quantity: 2, surgeIf: 'noBreach' },
      { id: '05311', key: 'e05311', type: 'enemy', quantity: 1 },
      { id: '05312', effect: 'chaosToil', quantity: 2, peril: true },
      { id: '01169', key: 'omAcolyte', type: 'enemy', quantity: 3 },
      { id: '01170', key: 'omWizard', type: 'enemy', quantity: 1 },
      { id: '01171', effect: 'om_mysterious_chanting', quantity: 2 },
      { id: '01172', key: 'omNightgaunt', type: 'enemy', quantity: 2 },
      { id: '01173', test: { stat: 'agi', difficulty: 4, fail: { damage: 1, horror: 1 } }, quantity: 2 }
    ],
    resolutions: {
      N0: { label: '无结局 · 躲过夜晚', result: 'resign', xp: 0, text: '你躲进南教堂，把整座城市留给裂口与入侵。', apply: (st) => { st.flags.chaosNoResolution = true; } },
      R1: { label: 'R1 · 女巫了结安妮特', result: 'win', xp: 2, text: '安妮特的 coven 围住她，基齐亚的幽灵在尖叫中散去，但天空已经空了。', apply: (st) => { st.flags.chaosAnetteDefeated = true; st.flags.uadCovenWon = true; } },
      R2: { label: 'R2 · 桑福德提出交易', result: 'win', xp: 2, text: '桑福德在天空的巨大裂口下提出最后一次合作，女巫的 coven 同时现身反对。', apply: (st) => { st.flags.chaosCarlDefeated = true; st.flags.uadLodgeWon = true; } },
      R3: { label: 'R3 · 魔鬼附身安妮特', result: 'lose', xp: 0, text: '基齐亚借安妮特之口召唤原初混沌，天空被撕开。', apply: (st) => { st.flags.chaosAnettePossessed = true; st.flags.chaosFinalBreach = true; } },
      R4: { label: 'R4 · 桑福德加速末日', result: 'lose', xp: 0, text: '银暮秘社的仪式只加速了所有人的灭亡。', apply: (st) => { st.flags.chaosCarlAscended = true; st.flags.chaosFinalBreach = true; } }
    },
    winText: '城市上空的裂口仍在，但这一夜的入侵被压了下去。',
    loseText: '裂口连成一片，天空只剩空虚。',
    how: '毁灭不会放在议程上，而是改为在随机地点放置裂口；同一地点第 4 个裂口会触发入侵：清空该地裂口、在该地放 1 毁灭、向所有连接地点各扩散 1 个裂口。调查员要用各地点自带的行动把裂口移到当前场景；当前场景每累计 3 个裂口，可用快速行动换 1 个随机地点线索。第一幕集齐 3/人线索后推进，首领在绞刑者山丘（安妮特）或银暮秘社（桑福德）生成；击败首领进入 R1/R2。'
  });

  chaos.hooks.setup = (state, payload) => {
    const rng = (payload && payload.rng) || Math.random;
    const raw = state.flags || {};
    const anette = !!(raw.tcuAnettePossessed || raw.anette_mason_possessed || raw.uadCovenWon
      || (raw.tcuSidedWithCoven && !raw.tcuCarlAscended) || !raw.tcuCarlAscended);
    state.flags.chaosAnette = anette;
    state.flags.chaosCarl = !anette;
    state.act.cardId = anette ? '05286a' : '05288a';
    state.flags.chaosActiveIds = {};
    state.flags.chaosTwin = {};
    state.flags.chaosSetAside = [];
    Object.keys(state.locations).forEach((id) => {
      const L = state.locations[id];
      L.inPlay = false; L.revealed = false; L.links = []; L.breaches = 0; L.doom = 0;
      L.blankText = false; L.gateway = false; L.incursionPhase = null;
    });
    CHAOS_PAIRS.forEach((p) => {
      const pick = p.ids[Math.floor(rng() * p.ids.length)] || p.ids[0];
      const other = p.ids.find((id) => id !== pick);
      state.flags.chaosActiveIds[p.role] = pick;
      state.locations[pick].inPlay = true;
      state.locations[other].inPlay = false;
      state.flags.chaosTwin[other] = pick;
      state.flags.chaosSetAside.push(other);
    });
    if (anette) {
      state.flags.chaosActiveIds.HH = '05302';
      state.flags.chaosActiveIds.ST = '05303';
      state.flags.chaosTwin['05304'] = '05302';
      state.flags.chaosTwin['05305'] = '05303';
      state.flags.chaosSetAside.push('05304', '05305');
    } else {
      state.flags.chaosActiveIds.HH = '05304';
      state.flags.chaosActiveIds.ST = '05305';
      state.flags.chaosTwin['05302'] = '05304';
      state.flags.chaosTwin['05303'] = '05305';
      state.flags.chaosSetAside.push('05302', '05303');
    }
    Object.keys(state.flags.chaosActiveIds).forEach((role) => {
      const id = state.flags.chaosActiveIds[role];
      state.locations[id].inPlay = true;
      state.locations[id].revealed = false;
    });
    Object.keys(CHAOS_LINKS).forEach((role) => {
      const id = state.flags.chaosActiveIds[role];
      if (!id) return;
      CHAOS_LINKS[role].forEach((toRole) => {
        const to = state.flags.chaosActiveIds[toRole];
        if (to && state.locations[id].links.indexOf(to) < 0) state.locations[id].links.push(to);
      });
    });
    const ss = state.flags.chaosActiveIds.SS;
    living(state).forEach((p) => { p.location = ss; });
    state.locations[ss].revealed = true;
    state.act.breaches = 0;
    state.act.clues = Math.max(1, living(state).length) * 3;
    const n = Math.max(1, living(state).length);
    if (n === 2) { chaosPlaceRandomBreaches(state, 2); chaosPlaceRandomBreaches(state, 2); }
    else if (n === 3) { chaosPlaceRandomBreaches(state, 2); chaosPlaceRandomBreaches(state, 2); chaosPlaceRandomBreaches(state, 2); }
    else { for (let i = 0; i < 3; i++) chaosPlaceRandomBreaches(state, 3); }
    const bossKey = anette ? 'e05286b' : 'e05288b';
    const bossLoc = anette ? state.flags.chaosActiveIds.HH : state.flags.chaosActiveIds.ST;
    const boss = E.helpers.spawnEnemy(state, bossKey, bossLoc);
    if (boss) {
      boss.boss = true;
      state.locations[bossLoc].revealed = true;
      log(state, (anette ? '安妮特·梅森' : '卡尔·桑福德') + '在' + state.locations[bossLoc].name + '现身。');
    }
    state.flags.chaosBossDefeated = false;
    log(state, '混沌魔掌入场：' + (anette ? '安妮特路线' : '桑福德路线') + '，' + n + ' 名调查员，初始裂口已随机放置。');
  };
  chaos.skipMythosDoom = true;
  chaos.resignAt = ['05298', '05299'];
  chaos.resignMark = false;
  chaos.resignResolution = 'N0';
  chaos.canResign = true;
  chaos.locationAbilities = {};
  chaos.locationAbilityFor = (state, loc, inv) => {
    if (!loc || loc.inPlay === false) return null;
    if (loc.gateway) {
      return {
        label: '行动 · 关闭原初之门（智力或意志 4）', cost: 1,
        use: (st, p, L, rng) => {
          const stat = E.helpers.totalStat(st, p, 'int') >= E.helpers.totalStat(st, p, 'will') ? 'int' : 'will';
          return E.helpers.runTestThen(st, stat, 4, rng, { inv: p }, (ok) => {
          if (!ok) return { text: '原初之门没有关闭。' };
          L.gateway = false; L.blankText = false;
          return { text: '原初之门关闭，' + L.name + '的印刷文本恢复。' };
          });
        }
      };
    }
    if (loc.blankText) return null;
    return chaos.locationAbilities[loc.id] || null;
  };

  function chaosAddTransferAbility(id, stat, needDiscard) {
    chaos.locationAbilities[id] = {
      label: needDiscard
        ? '行动 · 弃 1 张手牌，按' + stat + '图标移动裂口（1+图标数）'
        : '行动 · ' + stat + '检定(2)，每超过 1 点移动 1 个裂口', cost: 1,
      can: (st, inv) => {
        if (needDiscard && !inv.hand.length) return '没有手牌可以弃掉';
        if (!((Number(st.locations[id].breaches) || 0) > 0)) return '这里没有裂口';
        return null;
      },
      use: (st, inv, loc, rng) => {
        if ((Number(loc.breaches) || 0) <= 0) return { ok: false, msg: '这里没有裂口' };
        if (needDiscard) {
          chaosDiscardOne(st, inv, id, stat);
          return { text: '选择手牌以移动裂口。' };
        }
        return E.helpers.runTestThen(st, stat, 2, rng, { inv }, (ok) => {
        if (!ok) return { text: stat + '检定失败，没有移动裂口。' };
        const by = Math.max(1, Number((st.lastTest || {}).by) || 1);
        chaosMoveToAct(st, id, by);
        return { text: '成功，移动 ' + by + ' 个裂口到当前场景。' };
        });
      }
    };
  }
  chaosAddTransferAbility('05290', 'will', true);
  chaosAddTransferAbility('05292', 'int', true);
  chaosAddTransferAbility('05296', 'agi', true);
  chaosAddTransferAbility('05291', 'will', false);
  chaosAddTransferAbility('05293', 'int', false);
  chaosAddTransferAbility('05297', 'agi', false);
  chaos.locationAbilities['05294'] = {
    label: '快速 · 弃遭遇牌库顶 3 张，移动 1 裂口', cost: 0,
    can: (st) => {
      if (!((Number(st.locations['05294'].breaches) || 0) > 0)) return '这里没有裂口';
      if (!((st.encounter.deck || []).length > 0)) return '遭遇牌库为空';
      return null;
    },
    use: (st, inv, loc, rng) => {
      if ((Number(loc.breaches) || 0) <= 0) return { ok: false, msg: '这里没有裂口' };
      const dumped = [];
      for (let i = 0; i < 3 && st.encounter.deck.length; i++) {
        const c = st.encounter.deck.pop();
        st.encounter.discard.push(c);
        dumped.push(c);
      }
      chaosMoveToAct(st, '05294', 1);
      const power = dumped.find((c) => /力量|Power/i.test(String(c.traits || c.type || '')));
      if (power) {
        log(st, '弃到力量诡计：结算“' + power.name + '”的显现。');
        E.helpers.resolveEncounterCard(st, power, rng, inv);
      }
      return { text: '弃掉遭遇牌库顶 ' + dumped.length + ' 张，移动 1 个裂口。' };
    }
  };
  chaos.locationAbilities['05295'] = {
    label: '快速 · 弃任意手牌，每张移动 1 裂口', cost: 0,
    can: (st, inv) => {
      if (!inv.hand.length) return '没有手牌可以弃掉';
      if (!((Number(st.locations['05295'].breaches) || 0) > 0)) return '这里没有裂口';
      return null;
    },
    use: (st, inv, loc) => {
      const n = Math.min(inv.hand.length, Number(loc.breaches) || 0);
      for (let i = 0; i < n; i++) { inv.discard.push(inv.hand.pop()); }
      chaosMoveToAct(st, '05295', n);
      return { text: '弃掉 ' + n + ' 张手牌，移动 ' + n + ' 个裂口。' };
    }
  };
  chaos.locationAbilities['05298'] = {
    label: '行动 · 抽遭遇牌顶，然后移动本地点所有裂口', cost: 1,
    can: (st) => ((Number(st.locations['05298'].breaches) || 0) > 0 ? null : '这里没有裂口'),
    use: (st, inv, loc, rng) => {
      E.helpers.drawEncounter(st, rng, inv);
      const n = Number(loc.breaches) || 0;
      chaosMoveToAct(st, '05298', n);
      return { text: '抽 1 张遭遇，移动 ' + n + ' 个裂口。' };
    }
  };
  chaos.locationAbilities['05299'] = {
    label: '行动 · 弃 1 个控制资产，移动本地点所有裂口', cost: 1,
    can: (st, inv) => {
      if (!((inv.assets || []).length > 0)) return '没有控制资产可以弃掉';
      if (!((Number(st.locations['05299'].breaches) || 0) > 0)) return '这里没有裂口';
      return null;
    },
    use: (st, inv, loc) => {
      const asset = (inv.assets || [])[0];
      if (asset) {
        inv.assets = inv.assets.filter((a) => a !== asset);
        inv.discard.push(asset);
        log(st, inv.name + '弃掉资产' + ((asset && asset.name) || '') + '。');
      }
      const n = Number(loc.breaches) || 0;
      chaosMoveToAct(st, '05299', n);
      return { text: '弃掉 1 个资产，移动 ' + n + ' 个裂口。' };
    }
  };
  chaos.locationAbilities['05300'] = {
    label: '行动 · 弃牌库顶 5/10/15 张，每 5 张移动 1 裂口', cost: 1,
    can: (st, inv) => {
      if (!inv.deck.length) return '牌库为空';
      if (!((Number(st.locations['05300'].breaches) || 0) > 0)) return '这里没有裂口';
      return null;
    },
    use: (st, inv) => {
      st.pendingChoice = {
        id: 'chaosMerchantDiscard', inv: inv.id, invName: inv.name, title: '商业区 · 弃多少张牌库顶',
        options: [{ key: '5', label: '弃 5 张' }, { key: '10', label: '弃 10 张' }, { key: '15', label: '弃 15 张' }]
      };
      return { text: '决定要弃掉多少张牌库顶。' };
    }
  };
  chaos.locationAbilities['05301'] = {
    label: '快速 · 花 2 资源，移动 1 裂口', cost: 0,
    can: (st, inv) => {
      if (inv.resources < 2) return '资源不足（需要 2 点）';
      if (!((Number(st.locations['05301'].breaches) || 0) > 0)) return '这里没有裂口';
      return null;
    },
    use: (st, inv, loc) => {
      if (inv.resources < 2) return { ok: false, msg: '资源不足' };
      inv.resources -= 2;
      chaosMoveToAct(st, '05301', 1);
      return { text: '花 2 资源，移动 1 个裂口。' };
    }
  };
  chaos.locationAbilities['05302'] = {
    label: '行动 · 找 1 只女巫敌人抽出，移动全部裂口', cost: 1,
    use: (st, inv, loc) => {
      const e = E.helpers.spawnEnemy(st, 'e05311', inv.location);
      if (e) { e.hunter = true; log(st, '女巫敌人从遭遇牌库被找出并抽出。'); }
      const n = Number(loc.breaches) || 0;
      chaosMoveToAct(st, '05302', n);
      shuffle(st.encounter.deck, Math.random);
      return { text: '找出女巫敌人，移动 ' + n + ' 个裂口，洗回遭遇牌库。' };
    }
  };
  chaos.locationAbilities['05305'] = {
    label: '行动 · 找 1 只银暮秘社敌人抽出，移动全部裂口', cost: 1,
    use: (st, inv, loc) => {
      const e = E.helpers.spawnEnemy(st, 'e05309', inv.location);
      if (e) {
        e.retaliate = true; e.hunter = false;
        st.locations[inv.location].blankText = true;
        log(st, '银暮秘社敌人从遭遇牌库被找出并抽出。');
      }
      const n = Number(loc.breaches) || 0;
      chaosMoveToAct(st, '05305', n);
      shuffle(st.encounter.deck, Math.random);
      return { text: '找出银暮秘社敌人，移动 ' + n + ' 个裂口。' };
    }
  };
  chaos.locationAbilities['05303'] = {
    label: '快速 · 受 1 恐惧，移动 1 裂口', cost: 0,
    can: (st) => ((Number(st.locations['05303'].breaches) || 0) > 0 ? null : '这里没有裂口'),
    use: (st, inv, loc) => {
      E.helpers.takeHorror(st, inv, 1);
      chaosMoveToAct(st, '05303', 1);
      return { text: '受到 1 点恐惧，移动 1 个裂口。' };
    }
  };
  chaos.locationAbilities['05304'] = {
    label: '快速 · 受 1 伤害，移动 1 裂口', cost: 0,
    can: (st) => ((Number(st.locations['05304'].breaches) || 0) > 0 ? null : '这里没有裂口'),
    use: (st, inv, loc) => {
      E.helpers.takeDamage(st, inv, 1);
      chaosMoveToAct(st, '05304', 1);
      return { text: '受到 1 点伤害，移动 1 个裂口。' };
    }
  };

  chaos.hooks.mythosPhaseEnd = (state) => {
    if (state.phase === 'ended') return;
    chaosPlaceRandomBreaches(state, Math.max(1, living(state).length) + 1);
    chaosSyncBossHealth(state, false);
  };
  chaos.hooks.clueGained = (state) => chaosSyncBossHealth(state, false);
  chaos.hooks.actAdvanced = (state, payload) => {
    if (payload.stage === 2) {
      chaosSyncBossHealth(state, true);
      log(state, '第二幕：当前场景保留全部裂口（' + (Number(state.act.breaches) || 0) + ' 个）。');
    }
  };
  chaos.hooks.choiceResolved = (state, payload) => {
    const inv = state.players.find((p) => p.id === payload.inv) || state.inv;
    if (!payload || !inv) return;
    if (payload.id && payload.id.indexOf('chaosDiscard:') === 0) {
      const parts = payload.id.split(':');
      const id = parts[1], stat = parts[2];
      const idx = Number(payload.choice);
      const card = inv.hand[idx];
      if (!card) return;
      inv.hand.splice(idx, 1);
      inv.discard.push(card);
      const n = 1 + chaosCardIcon(card, stat);
      chaosMoveToAct(state, id, n);
      log(state, inv.name + '弃掉 1 张手牌，移动 ' + n + ' 个裂口。');
    }
    if (payload.id === 'chaosMerchantDiscard') {
      const n = Math.max(1, Number(payload.choice) || 5);
      const dumped = [];
      for (let i = 0; i < n && inv.deck.length; i++) {
        const c = inv.deck.pop();
        inv.discard.push(c);
        dumped.push(c);
      }
      const moved = Math.floor(dumped.length / 5);
      chaosMoveToAct(state, '05300', moved);
      dumped.forEach((c) => {
        if (/弱点|weakness/i.test(String(c.type || c.subtype || '')) && inv.hand) inv.hand.push(c);
      });
      log(state, inv.name + '弃掉牌库顶 ' + dumped.length + ' 张，移动 ' + moved + ' 个裂口。');
    }
    if (payload.id === 'chaosToil') {
      if (payload.choice === 'incursion') {
        chaosIncursion(state, inv.location, 0);
      } else {
        const powers = (state.encounter.discard || []).filter((c) => /力量|Power/i.test(String(c.traits || '')));
        const c = powers[powers.length - 1];
        if (c) E.helpers.resolveEncounterCard(state, c, Math.random, inv);
        else log(state, '遭遇弃牌堆没有力量诡计。');
      }
    }
  };

  chaos.hooks.enemySpawned = (state, payload) => {
    const e = payload && payload.enemy;
    if (!e) return;
    if (e.cardId === '05309') {
      e.retaliate = true;
      const ids = chaosActive(state);
      let best = null, bestN = -1;
      ids.forEach((id) => { if ((Number(state.locations[id].breaches) || 0) > bestN) { best = id; bestN = Number(state.locations[id].breaches) || 0; } });
      if (bestN <= 0) best = chaosRoleId(state, 'ST');
      if (best) {
        e.location = best; e.engaged = false; e.engagedWith = [];
        const here = living(state).filter((p) => p.location === best);
        if (here.length) { e.engaged = true; e.engagedWith = here.map((p) => p.id); }
        state.locations[best].blankText = true;
        log(state, '秘社打手生成在裂口最多的 ' + state.locations[best].name + '，该地点印刷文本视为空白。');
      }
    }
    if (e.cardId === '05311') {
      const ids = chaosActive(state);
      let best = null, bestN = 99;
      ids.forEach((id) => { if ((Number(state.locations[id].breaches) || 0) < bestN) { best = id; bestN = Number(state.locations[id].breaches) || 0; } });
      if (best) {
        e.location = best; e.engaged = false; e.engagedWith = [];
        const here = living(state).filter((p) => p.location === best);
        if (here.length) { e.engaged = true; e.engagedWith = here.map((p) => p.id); }
        log(state, '混沌见证者生成在裂口最少的 ' + state.locations[best].name + '。');
        chaosAddBreach(state, best, false, 0);
      }
    }
  };
  chaos.hooks.enemyDefeated = (state, payload) => {
    const e = payload && payload.enemy;
    if (!e) return;
    if (e.cardId === '05286b' || e.cardId === '05288b') {
      state.flags.chaosBossDefeated = true;
      state.victoryDisplay = state.victoryDisplay || [];
      if (!state.victoryDisplay.some((v) => v.id === e.cardId)) state.victoryDisplay.push({ id: e.cardId, name: e.name, victory: 2, source: 'enemy' });
      log(state, e.name + '被击败，第二幕目标完成。');
      E.helpers.checkAct(state);
    }
    if (e.cardId === '05309' && e.location) {
      const L = state.locations[e.location];
      if (L && !(state.enemies || []).some((x) => x.health > 0 && x.cardId === '05309' && x.location === e.location)) L.blankText = false;
    }
  };

  E.registerEncounterEffect('chaosManifest', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 3, rng, { inv }, (ok) => {
    if (ok) return;
    const by = Math.max(0, Number((state.lastTest || {}).by) || 0);
    if (by > 0) chaosPlaceRandomBreaches(state, by);
    });
  });
  E.registerEncounterEffect('chaosGateway', (state, card, rng, inv) => {
    const at = chaosRandom(state, 1)[0];
    if (!at) return;
    const L = state.locations[at];
    L.gateway = true; L.blankText = true;
    while ((Number(L.breaches) || 0) < 3) chaosAddBreach(state, at, false, 0);
    log(state, '原初之门附属在' + L.name + '，该地印刷文本视为空白。');
  });
  E.registerEncounterEffect('chaosTerror', (state, card, rng, inv) => {
    const L = state.locations[inv.location];
    if (!L) return;
    if ((Number(L.breaches) || 0) === 0) chaosAddBreach(state, L.id, false, 0);
    const X = (Number(L.doom) || 0) + (Number(L.breaches) || 0);
    const dmg = Math.ceil(X / 2), hor = Math.floor(X / 2);
    if (dmg) E.helpers.takeDamage(state, inv, dmg);
    if (hor) E.helpers.takeHorror(state, inv, hor);
    log(state, '释放的恐惧：' + L.name + ' 合计 ' + X + '，受到 ' + dmg + ' 伤 ' + hor + ' 恐。');
  });
  E.registerEncounterEffect('chaosSecrets', (state, card, rng, inv) => {
    const cultists = (state.enemies || []).filter((e) => e.health > 0 && e.cultist);
    if (!cultists.length) {
      log(state, '场上没有邪教徒敌人，秘密获得涌动。');
      E.helpers.drawEncounter(state, rng, inv);
      return;
    }
    const most = cultists.sort((a, b) => (Number(b.doom) || 0) - (Number(a.doom) || 0))[0];
    const n = Number(most.doom) || 0;
    for (let i = 0; i < n; i++) chaosAddBreach(state, most.location, false, 0);
    if (n <= 0) {
      log(state, '邪教徒没有毁灭标记，秘密获得涌动。');
      E.helpers.drawEncounter(state, rng, inv);
    }
  });
  E.registerEncounterEffect('chaosToil', (state, card, rng, inv) => {
    state.pendingChoice = {
      id: 'chaosToil', inv: inv.id, invName: inv.name, title: '不惮辛劳不惮烦（险境）',
      options: [
        { key: 'power', label: '结算遭遇弃牌堆最上面的力量诡计' },
        { key: 'incursion', label: '在所在地点结算一次入侵' }
      ]
    };
  });

  /* 05285 战车 · VII：任何要放在议程上的毁灭，改为在“调查员数 + 1”个不同随机地点各放 1 个裂口。 */
  if (E.registerReplacement && !E.__chaosDoomReplacement) {
    E.__chaosDoomReplacement = true;
    E.registerReplacement('doom', (state, ctx) => {
      if (!state || state.scenario !== 'oa_05284' || !ctx || !ctx.amount) return false;
      const n = Math.max(0, Number(ctx.amount) || 0);
      if (!n) return false;
      ctx.amount = 0;
      const count = 1 + (state.players || []).filter((p) => !p.defeated).length;
      for (let i = 0; i < n; i++) chaosPlaceRandomBreaches(state, count);
      log(state, '战车 · VII：毁灭改为在 ' + count + ' 个随机地点各放 1 个裂口。');
      return true;
    });
  }
  chaos.agendaDoomGuard = (state) => {
    E.helpers.advanceAgenda(state);
  };

  if (ENEMY_DEFS.e05309) { ENEMY_DEFS.e05309.retaliate = true; ENEMY_DEFS.e05309.boss = false; }  if (ENEMY_DEFS.e05311) { ENEMY_DEFS.e05311.hunter = true; }

  /* ================= 05325 黑色王座 ================= */
  const BBT_LOCS = ['05332', '05333', '05334', '05335', '05336', '05337', '05338', '05339', '05340'];
  const BBT_VOID = ['05336', '05337', '05338', '05339', '05340'];
  const BBT_COSMOS = ['05336', '05337', '05338', '05339', '05340'];
  const BBT_GRID = {
    1: { rows: 3, cols: 3, special: '05333', specialAt: [2, 0], cosmosAt: [[2, 2]], ingressAt: [1, 1] },
    2: { rows: 5, cols: 3, special: '05334', specialAt: [0, 2], cosmosAt: [[1, 0], [2, 2], [1, 4]] },
    3: { rows: 5, cols: 4, special: '05335', specialAt: [0, 2], cosmosAt: [[1, 0], [3, 1], [3, 3], [1, 4]] }
  };
  const BBT_COSMOS_DIR = { '05336': 'right', '05337': 'up', '05338': 'down', '05339': 'any', '05340': 'any' };
  const BBT_ADJ = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const bbtLoc = {};
  BBT_LOCS.forEach((id) => {
    bbtLoc[id] = {
      id: id, name: fact(id).name || id, cardId: id, inPlay: false, revealed: false,
      shroud: fact(id).shroud != null ? Number(fact(id).shroud) : 2,
      clues: fact(id).clues != null ? Number(fact(id).clues) : 0,
      victory: Number(fact(id).victory) || 0,
      traits: BBT_VOID.indexOf(id) >= 0 ? '虚空.' : '宇宙.',
      x: 50, y: 50, gx: null, gy: null, links: [], void: BBT_VOID.indexOf(id) >= 0
    };
  });

  function bbtMem(st, key) {
    if (st.flags && st.flags[key]) return true;
    const alias = {
      gilman: 'tcuMementoGilman', crucifix: 'tcuMementoCrucifix', doll: 'tcuMementoDoll',
      flute: 'tcuMementoFlute', ritual: 'tcuMementoRitual', shadow: 'tcuMementoShadow', mist: 'tcuMementoMist'
    };
    if (alias[key] && st.flags && st.flags[alias[key]]) return true;
    const list = (st.campaign && st.campaign.mementos) || st.flags.mementos || [];
    const names = {
      gilman: /Gilman|吉尔曼/i, crucifix: /Crucifix|十字架/i, doll: /Corn Husk|玉米壳/i,
      flute: /Flute|笛/i, ritual: /Ritual Components|仪式组件/i, shadow: /Scrap of Torn Shadow|撕裂暗影/i,
      mist: /Wisp of Spectral Mist|幽魂薄雾/i
    };
    return list.some((m) => (names[key] || new RegExp(key, 'i')).test(String(m)));
  }
  function bbtDoom(st, n, reason) {
    st.flags.bbtDoom = Math.max(0, (Number(st.flags.bbtDoom) || 0) + (Number(n) || 0));
    if (reason) log(st, reason + '：阿撒托斯获得 ' + n + ' 个毁灭标记（' + st.flags.bbtDoom + '/10）。');
    if (st.flags.bbtDoom >= 10 && !st.flags.bbtDevoured) {
      st.flags.bbtDevoured = true;
      if (!st.pendingResolution) {
        st.pendingResolution = { id: 'bbt-R1', title: '盲目痴愚之神苏醒', text: '阿撒托斯从黑色王座起身，吞没了宇宙。', choices: ['R1'] };
      }
    }
    return st.flags.bbtDoom;
  }
  function bbtAttack(st, inv) {
    if (!inv) return;
    E.helpers.takeDamage(st, inv, 3);
    E.helpers.takeHorror(st, inv, 3);
    log(st, '阿撒托斯攻击 ' + inv.name + '：受到 3 点伤害与 3 点恐惧。');
  }
  function bbtGridPoint(st, gx, gy) {
    return { x: 0, y: 0, gx: gx, gy: gy, xp: 10 + gx * (80 / Math.max(3, (st.flags.bbtCols || 3) - 1)), yp: 12 + gy * (76 / Math.max(4, (st.flags.bbtRows || 5) - 1)) };
  }
  function bbtApplyPoint(st, id, gx, gy) {
    const L = st.locations[id]; if (!L) return;
    const p = bbtGridPoint(st, gx, gy);
    L.gx = gx; L.gy = gy; L.x = p.xp; L.y = p.yp;
  }
  function bbtAt(st, gx, gy) {
    return Object.keys(st.locations).find((id) => st.locations[id].inPlay !== false && st.locations[id].gx === gx && st.locations[id].gy === gy) || null;
  }
  function bbtEmptyId(st, gx, gy) { return 'bbtE' + gx + '_' + gy; }
  function bbtAddEmpty(st, gx, gy) {
    if (bbtAt(st, gx, gy)) return null;
    const id = bbtEmptyId(st, gx, gy);
    st.locations[id] = {
      id: id, name: '空无空间', cardId: null, inPlay: true, revealed: true, empty: true, noEnter: true,
      shroud: 0, clues: 0, links: [], traits: '空无.', gx: gx, gy: gy, x: 0, y: 0
    };
    bbtApplyPoint(st, id, gx, gy);
    return id;
  }
  function bbtRemoveEmpty(st, id) {
    const L = st.locations[id];
    if (!L || !L.empty) return;
    delete st.locations[id];
  }
  function bbtPlace(st, id, gx, gy) {
    const L = st.locations[id]; if (!L) return false;
    const occupied = bbtAt(st, gx, gy);
    if (occupied && occupied !== id) {
      if (st.locations[occupied] && st.locations[occupied].empty) bbtRemoveEmpty(st, occupied);
      else return false;
    }
    L.inPlay = true; L.revealed = true; L.gx = gx; L.gy = gy;
    bbtApplyPoint(st, id, gx, gy);
    bbtRelink(st);
    return true;
  }
  function bbtMoveLocation(st, id, gx, gy) {
    const L = st.locations[id];
    if (!L || L.inPlay === false || L.empty) return false;
    if (gx < 0 || gy < 0 || gx >= (Number(st.flags.bbtCols) || 3) || gy >= (Number(st.flags.bbtRows) || 3)) return false;
    if (L.gx == null || L.gy == null || (L.gx === gx && L.gy === gy)) return false;
    const occupied = bbtAt(st, gx, gy);
    if (occupied && occupied !== id) {
      if (!(st.locations[occupied] && st.locations[occupied].empty)) return false;
      bbtRemoveEmpty(st, occupied);
    }
    const oldGx = L.gx, oldGy = L.gy;
    bbtApplyPoint(st, id, gx, gy);
    bbtAddEmpty(st, oldGx, oldGy);
    bbtRelink(st);
    return true;
  }
  function bbtRelink(st) {
    Object.keys(st.locations).forEach((id) => { if (st.locations[id]) st.locations[id].links = []; });
    Object.keys(st.locations).forEach((id) => {
      const L = st.locations[id];
      if (!L || L.inPlay === false || L.empty) return;
      [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].forEach((d) => {
        const other = bbtAt(st, L.gx + d[0], L.gy + d[1]);
        if (other && !st.locations[other].empty && st.locations[id].links.indexOf(other) < 0) st.locations[id].links.push(other);
      });
    });
  }
  function bbtFillEmpties(st, rows, cols) {
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) bbtAddEmpty(st, x, y);
    bbtRelink(st);
  }
  function bbtClearMap(st) {
    Object.keys(st.locations).forEach((id) => {
      const L = st.locations[id];
      if (L.empty || (BBT_LOCS.indexOf(id) >= 0 && id !== '05332')) {
        if (L.empty) delete st.locations[id];
        else { L.inPlay = false; L.gx = null; L.gy = null; L.links = []; }
      }
    });
  }
  function bbtPlaceCosmos(st, id, gx, gy) {
    if (BBT_COSMOS.indexOf(id) < 0) return false;
    const idx = (st.flags.bbtCosmos || []).indexOf(id);
    if (idx >= 0) st.flags.bbtCosmos.splice(idx, 1);
    return bbtPlace(st, id, gx, gy);
  }
  function bbtShuffleCosmos(st, ids) {
    st.flags.bbtCosmos = shuffle((st.flags.bbtCosmos || []).concat(ids || []), Math.random);
  }
  function bbtBuildAct(st, stage) {
    const cfg = BBT_GRID[stage];
    st.flags.bbtStage = stage;
    st.flags.bbtRows = cfg.rows; st.flags.bbtCols = cfg.cols;
    bbtClearMap(st);
    let special = cfg.special;
    let cards = [special];
    const need = cfg.cosmosAt.length;
    for (let i = 0; i < need && st.flags.bbtCosmos.length; i++) cards.push(st.flags.bbtCosmos.pop());
    cards = shuffle(cards, Math.random);
    if (stage === 1) {
      bbtPlace(st, '05332', cfg.ingressAt[0], cfg.ingressAt[1]);
      st.flags.bbtSpecialId = '05333';
    } else {
      st.flags.bbtSpecialId = special;
    }
    const slots = stage === 1 ? [cfg.specialAt].concat(cfg.cosmosAt) : cfg.cosmosAt;
    cards.forEach((id, i) => {
      const slot = slots[i];
      if (!slot) return;
      if (id === special) {
        bbtPlace(st, id, slot[0], slot[1]);
        if (stage > 1) st.flags.bbtSpecialId = id;
      } else {
        bbtPlaceCosmos(st, id, slot[0], slot[1]);
      }
    });
    bbtFillEmpties(st, cfg.rows, cfg.cols);
    bbtRelink(st);
  }
  function bbtMoveSurvivors(st, target) {
    living(st).forEach((p) => { p.location = target; });
    bbtRelink(st);
  }
  function bbtAdvanceMap(st, stage) {
    const targetPrev = st.flags.bbtSpecialId;
    const atTarget = (p) => targetPrev && p.location === targetPrev && !p.defeated;
    living(st).forEach((p) => {
      if (!atTarget(p)) {
        p.defeated = true; p.defeatReason = '被留在崩塌的宇宙中';
        log(st, p.name + '没有抵达目标地点，被留在了虚空。');
      }
    });
    Object.keys(st.locations).forEach((id) => {
      const L = st.locations[id];
      if (!L || L.inPlay === false || L.empty) return;
      if (id !== targetPrev && id !== '05332' && BBT_LOCS.indexOf(id) >= 0) {
        L.inPlay = false;
        if (stage === 2 && id !== '05334') st.flags.bbtCosmos.push(id);
        if (stage === 3 && id !== '05335') st.flags.bbtCosmos.push(id);
      }
    });
    if (st.locations['05332']) { st.locations['05332'].inPlay = false; st.locations['05332'].gx = null; st.locations['05332'].gy = null; }
    (st.enemies || []).forEach((e) => e.health = 0);
    const cfg = BBT_GRID[stage];
    st.flags.bbtRows = cfg.rows; st.flags.bbtCols = cfg.cols;
    bbtClearMap(st);
    bbtPlace(st, cfg.special, cfg.specialAt[0], cfg.specialAt[1]);
    st.flags.bbtSpecialId = cfg.special;
    const slots = cfg.cosmosAt;
    for (let i = 0; i < slots.length && st.flags.bbtCosmos.length; i++) {
      bbtPlaceCosmos(st, st.flags.bbtCosmos.pop(), slots[i][0], slots[i][1]);
    }
    bbtFillEmpties(st, cfg.rows, cfg.cols);
    bbtRelink(st);
    bbtMoveSurvivors(st, cfg.special);
    living(st).forEach((p) => E.helpers.drawEncounter(st, Math.random, p));
  }
  function bbtFreeSpot(st, gx, gy) {
    const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    for (const k of Object.keys(dirs)) {
      const x = gx + dirs[k][0], y = gy + dirs[k][1];
      if (!bbtAt(st, x, y)) return [x, y];
      if (st.locations[bbtAt(st, x, y)] && st.locations[bbtAt(st, x, y)].empty) return [x, y];
    }
    return null;
  }
  function bbtCosmosPlace(st, inv, id) {
    const returnLoc = st.locations && st.locations[id];
    if (returnLoc && returnLoc.returnToCosmos && typeof E.cosmosPlaceReturn === 'function') {
      return E.cosmosPlaceReturn(st, inv, id);
    }
    const cur = st.locations[inv.location];
    if (!cur || cur.gx == null) return false;
    const pref = BBT_COSMOS_DIR[id] || 'any';
    const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    let spot = null;
    if (pref !== 'any' && dirs[pref]) {
      const x = cur.gx + dirs[pref][0], y = cur.gy + dirs[pref][1];
      const occ = bbtAt(st, x, y);
      if (!occ || (st.locations[occ] && st.locations[occ].empty)) spot = [x, y];
    }
    if (!spot && id === '05336' && (Number(inv.resources) || 0) >= 2) {
      inv.resources -= 2; spot = bbtFreeSpot(st, cur.gx, cur.gy);
    }
    if (!spot && id === '05337') {
      E.helpers.takeHorror(st, inv, 2); spot = bbtFreeSpot(st, cur.gx, cur.gy);
    }
    if (!spot && id === '05338') {
      E.helpers.takeDamage(st, inv, 2); spot = bbtFreeSpot(st, cur.gx, cur.gy);
    }
    if (!spot) spot = bbtFreeSpot(st, cur.gx, cur.gy);
    if (!spot) {
      bbtShuffleCosmos(st, [id]);
      log(st, '宇宙地点无法找到可连接的相邻位置，洗回 Cosmos。');
      return false;
    }
    if (!bbtPlace(st, id, spot[0], spot[1])) return false;
    bbtRelink(st);
    inv.location = id;
    log(st, st.locations[id].name + '从 Cosmos 进入 ' + (pref === 'any' ? '相邻位置' : pref) + '，' + inv.name + '移动到该地点。');
    E.helpers.runScenarioHook(st, 'enterLocation', { inv: inv, location: st.locations[id] });
    return true;
  }
  function bbtCosmosAbility(st, inv, cfg) {
    const max = Math.max(1, Math.min(3, Number(inv.clues) || 0));
    st.pendingChoice = {
      id: 'bbtCosmosSpend', inv: inv.id, invName: inv.name, title: 'Cosmos · 花费 X 线索',
      options: Array.from({ length: max }, (_, i) => ({ key: String(i + 1), label: '花费 ' + (i + 1) + ' 个线索，抽 ' + (i + 1) + ' 张 Cosmos' }))
    };
    return { text: '决定花费多少线索来抽取 Cosmos。' };
  }
  function bbtAddSpecialClues(st) {
    const maxes = { '05332': 3, '05333': 4, '05334': 6, '05335': null };
    Object.keys(maxes).forEach((target) => {
      const cap = maxes[target];
      if (!cap) return;
      const L = st.locations[target];
      if (!L || L.inPlay === false) return;
      if ((Number(L.clues) || 0) < cap) {
        L.clues = cap;
        log(st, L.name + '在轮末补充线索至 ' + cap + ' 个。');
      }
    });
  }

  const bbt = E.defineScenario({
    key: 'oa_05325', scenarioId: '05325', order: 18, next: null, xp: 2,
    chapter: 'The Circle Undone · 第八章 · 黑色王座',
    name: '黑色王座', englishName: 'Before the Black Throne',
    campaign: 'The Circle Undone', fidelity: 'manual', start: '05332', startLabel: '从宇宙入口进入虚空',
    cluesPerInvestigator: true,
    chaosBag: ['0', '0', '+1', '-1', '-1', '-2', '-2', '-3', '-4', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto_fail', 'elder_sign'],
    locations: bbtLoc,
    act: [
      {
        id: '05329', cardId: '05329', clues: 1, cluesPerInvestigator: true, groupClues: true, groupAt: '05333',
        label: '场景 1 · 宇宙的召唤', action: {
          label: '行动 · 花费 X 线索，抽 Cosmos 并放置', cost: 1,
          can: (st, inv) => ((Number(inv.clues) || 0) > 0 ? null : '需要至少 1 个线索'),
          use: bbtCosmosAbility
        }
      },
      {
        id: '05330', cardId: '05330', clues: 2, cluesPerInvestigator: true, groupClues: true, groupAt: '05334',
        label: '场景 2 · 阿撒托斯的领域', action: {
          label: '行动 · 花费 X 线索，抽 Cosmos 并放置', cost: 1,
          can: (st, inv) => ((Number(inv.clues) || 0) > 0 ? null : '需要至少 1 个线索'),
          use: bbtCosmosAbility
        }
      },
      {
        id: '05331', cardId: '05331', clues: 0, label: '场景 3 · 必须完成之事',
        resolution: 'R4',
        autoAdvance: { custom: (st) => {
          const lead = living(st)[0];
          const throne = st.locations['05335'];
          return !!(lead && throne && throne.inPlay !== false && lead.location === '05335' && (Number(throne.clues) || 0) === 0);
        } },
        resolutionByFlag: { bbtR2: 'R2', bbtR3: 'R3' },
        action: { label: '行动 · 花费 X 线索，抽 Cosmos 并放置', cost: 1, can: (st, inv) => ((Number(inv.clues) || 0) > 0 ? null : '需要至少 1 个线索'), use: bbtCosmosAbility }
      }
    ],
    agenda: [
      { id: '05326', cardId: '05326', doom: 4, label: '议程 1 · 命运之轮 · X' },
      { id: '05327', cardId: '05327', doom: 6, label: '议程 2 · 它在等待' },
      { id: '05328', cardId: '05328', doom: 8, label: '议程 3 · 最后倒计时', terminal: true }
    ],
    encounters: [
      { id: '05341', key: 'e05341', type: 'enemy', quantity: 3 },
      { id: '05342', effect: 'bbtUltimate', surgeIf: 'failBy3', quantity: 3 },
      { id: '05343', effect: 'bbtBargain', peril: true, quantity: 2 },
      { id: '05344', effect: 'bbtEndNigh', quantity: 2 },
      { id: '05345', effect: 'bbtDarkness', surgeIf: 'noDoomOnAzathoth', quantity: 2 },
      { id: '05088', key: 'e05088', type: 'enemy', quantity: 1 },
      { id: '05089', effect: 'tcuDaemonicPiping', surge: true, quantity: 3 },
      { id: '05107', effect: 'tcuTerrorNight', surgeIf: 'failBy3', quantity: 3 },
      { id: '05108', effect: 'tcuFateFools', peril: true, quantity: 3 },
      { id: '01166', doom: 1, quantity: 3 },
      { id: '01169', key: 'omAcolyte', type: 'enemy', quantity: 3 },
      { id: '01170', key: 'omWizard', type: 'enemy', quantity: 1 },
      { id: '01171', effect: 'om_mysterious_chanting', quantity: 2 }
    ],
    resolutions: {
      R1: { label: 'R1 · 阿撒托斯吞没宇宙', result: 'lose', xp: 0, text: '盲目痴愚之神起身，宇宙归于寂静。', flags: { bbtCampaignLost: true }, apply: (st) => { (st.players || []).forEach((p) => { p.defeated = true; p.defeatReason = '被阿撒托斯吞没'; }); } },
      R2: { label: 'R2 · 吹笛者留在王座前', result: 'win', xp: 3, text: '你坐在黑色王座前吹响长笛，用永恒的音乐让阿撒托斯继续沉睡。', flags: { bbtJoinedPipers: true, bbtCampaignWon: true }, apply: (st) => { const lead = (st.players || [])[0]; if (lead) { lead.trauma = lead.trauma || {}; lead.trauma.mental = (Number(lead.trauma.mental) || 0) + 2; lead.insane = true; } } },
      R3: { label: 'R3 · 以虚空筑墙', result: 'win', xp: 3, text: '你用暗影、薄雾与血筑起一道屏障，随后骑马返回阿卡姆。', flags: { bbtBuiltBarrier: true, bbtCampaignWon: true }, trauma: { physical: 2 } },
      R4: { label: 'R4 · 黑书上的签名', result: 'win', xp: 0, text: '你打开基齐亚的黑书，以自己的血签下名字；世界得救了，但代价尚未结算。', flags: { bbtSignedBlackBook: true, bbtCampaignWon: true }, trauma: { physical: 2, mental: 2 } },
      R5: { label: 'R5 · 签下黑书', result: 'win', xp: 0, text: '你在黑书上签下血名，带着新的秘密名字与难以言说的代价离开王座。', flags: { bbtSignedBlackBook: true, bbtCampaignWon: true }, trauma: { physical: 2, mental: 2 } }
    },
    winText: '黑色王座的音乐仍在继续，但宇宙没有在今晚终结。',
    loseText: '阿撒托斯醒了，宇宙只剩空白。',
    how: 'Cosmos 是独立的双面地点牌库。每一幕都可以花费线索抽 Cosmos 并按照卡面方向连接新地点。每轮结束时，宇宙入口与当前目标地点会补充线索（入口 3、隐藏宫殿 4、古神宫廷 6）。抵达隐藏宫殿、古神宫廷、黑色王座后推进下一幕，未抵达的调查员会被留在崩塌的宇宙中。阿撒托斯的毁灭标记达到 10 时进入 R1；第三幕在黑王座且无线索时结束，并按纪念品进入 R2/R3/R4。',
    setup: [
      { op: 'log', text: '开局：从宇宙入口进入虚空；Cosmos 牌库洗混，按幕抽牌连接新地点；阿撒托斯毁灭从 0 开始。' }
    ]
  });

  bbt.hooks.setup = (state, payload) => {
    const raw = state.flags || {};
    state.flags.bbtDoom = 0;
    state.flags.bbtCosmos = shuffle(BBT_COSMOS.slice(), (payload && payload.rng) || Math.random);
    state.flags.bbtStage = 1;
    state.flags.bbtRows = 3; state.flags.bbtCols = 3;
    state.flags.bbtSpecialId = null;
    state.flags.bbtNoAgenda = false;
    state.flags.bbtResources = Math.max(0, Number(raw.tcuPathWinds || raw.path_winds_before_you || 0));
    state.flags.tcuPathWinds = state.flags.bbtResources;
    state.flags.bbtDevoured = false;
    Object.keys(state.locations).forEach((id) => { if (state.locations[id] && state.locations[id].empty) delete state.locations[id]; });
    BBT_LOCS.forEach((id) => {
      const L = state.locations[id];
      if (!L) return;
      L.inPlay = false; L.revealed = false; L.links = []; L.gx = null; L.gy = null; L.clues = 0;
    });
    bbtBuildAct(state, 1);
    living(state).forEach((p) => { p.location = '05332'; });
    bbtRelink(state);
    state.act.clues = Math.max(1, living(state).length) * 1;
    log(state, '黑色王座入场：宇宙入口在中央，隐藏宫殿与一张 Cosmos 地点已在右上与右下。');
  };
  bbt.resignAt = [];
  bbt.canResign = false;
  bbt.locationAbilities = {};
  bbt.locationAbilityFor = (state, loc, inv) => {
    if (!loc || loc.inPlay === false || loc.empty) return null;
    if (loc.id === '05337') return {
      label: '行动 · 花费 1 场景资源，将此地向上移动一格', cost: 1,
      can: (st, p, L) => {
        if (!((Number(st.flags.bbtResources) || 0) > 0)) return '场景资源不足';
        if (st.flags.bbtMovedFlight) return '本场游戏已移动过此地';
        if (L.gy <= 0) return '上方没有空格';
        const up = bbtAt(st, L.gx, L.gy - 1);
        if (up && !(st.locations[up] && st.locations[up].empty)) return '上方格子已被占用';
        return null;
      },
      use: (st, p, L) => {
        st.flags.bbtResources -= 1; st.flags.bbtMovedFlight = true;
        bbtMoveLocation(st, L.id, L.gx, L.gy - 1);
        log(st, '飞入湮灭向上移动一格，原位置留下一个虚空格子。');
        return { text: '飞入湮灭向上移动一格。' };
      }
    };
    if (loc.id === '05338') return {
      label: '行动 · 花费 1 场景资源，将此地向下移动一格', cost: 1,
      can: (st, p, L) => {
        if (!((Number(st.flags.bbtResources) || 0) > 0)) return '场景资源不足';
        if (st.flags.bbtMovedInfinity) return '本场游戏已移动过此地';
        if (L.gy >= (Number(st.flags.bbtRows) || 3) - 1) return '下方没有空格';
        const down = bbtAt(st, L.gx, L.gy + 1);
        if (down && !(st.locations[down] && st.locations[down].empty)) return '下方格子已被占用';
        return null;
      },
      use: (st, p, L) => {
        st.flags.bbtResources -= 1; st.flags.bbtMovedInfinity = true;
        bbtMoveLocation(st, L.id, L.gx, L.gy + 1);
        log(st, '无尽黑暗向下移动一格，原位置留下一个虚空格子。');
        return { text: '无尽黑暗向下移动一格。' };
      }
    };
    if (loc.id === '05339') return {
      label: '行动 · 花费 1 场景资源，将宇宙门扉的任意数量调查员移动到另一个虚空地点', cost: 1,
      can: (st) => {
        if (!((Number(st.flags.bbtResources) || 0) > 0)) return '场景资源不足';
        if (!living(st).some((p) => p.location === '05339')) return '宇宙门扉没有调查员';
        const targets = Object.keys(st.locations).filter((id) => id !== '05339' && st.locations[id].inPlay !== false && st.locations[id].void);
        if (!targets.length) return '没有其他虚空地点';
        return null;
      },
      use: (st, p, L) => {
        const options = Object.keys(st.locations)
          .filter((id) => id !== '05339' && st.locations[id].inPlay !== false && st.locations[id].void)
          .map((id) => ({ key: id, label: st.locations[id].name }));
        st.flags.bbtGateTarget = null;
        st.flags.bbtGateMoved = 0;
        st.pendingChoice = { id: 'bbtGateMove', inv: p.id, invName: p.name, title: '选择宇宙门扉要前往的虚空地点', options: options };
        return { text: '选择要前往的虚空地点。' };
      }
    };
    if (loc.id === '05340') return {
      label: '行动 · 花费 1 场景资源，将此地移动到相邻空格', cost: 1,
      can: (st, p, L) => {
        if (!((Number(st.flags.bbtResources) || 0) > 0)) return '场景资源不足';
        if (st.flags.bbtMovedPathway) return '本轮已移动过此地';
        if (!BBT_ADJ.some((d) => {
          const x = L.gx + d[0], y = L.gy + d[1];
          if (x < 0 || y < 0 || x >= (Number(st.flags.bbtCols) || 3) || y >= (Number(st.flags.bbtRows) || 3)) return false;
          const at = bbtAt(st, x, y);
          return !at || (st.locations[at] && st.locations[at].empty);
        })) return '没有相邻空格';
        return null;
      },
      use: (st, p, L) => {
        const options = BBT_ADJ.map((d) => [L.gx + d[0], L.gy + d[1]])
          .filter(([x, y]) => x >= 0 && y >= 0 && x < (Number(st.flags.bbtCols) || 3) && y < (Number(st.flags.bbtRows) || 3))
          .filter(([x, y]) => {
            const at = bbtAt(st, x, y);
            return !at || (st.locations[at] && st.locations[at].empty);
          })
          .map(([x, y]) => ({ key: x + ',' + y, label: '移动到 (' + x + ', ' + y + ')' }));
        if (!options.length) return { ok: false, msg: '没有相邻空格' };
        st.flags.bbtPendingPathway = L.id;
        st.pendingChoice = { id: 'bbtPathwayMove', inv: p.id, invName: p.name, title: '选择虚空之路要移动到的位置', options: options };
        return { text: '选择虚空之路要移动到的相邻空格。' };
      }
    };
    if (loc.void) return {
      label: '行动 · 将此虚空地点洗回 Cosmos，移动到宇宙入口', cost: 1,
      use: (st, p, L) => {
        const here = living(st).filter((x) => x.location === L.id);
        here.forEach((x) => { x.location = '05332'; });
        (st.enemies || []).filter((e) => e.location === L.id).forEach((e) => { e.location = '05332'; e.engaged = false; e.engagedWith = []; });
        L.inPlay = false; L.gx = null; L.gy = null;
        st.flags.bbtCosmos.push(L.id); bbtRelink(st);
        return { text: L.name + '洗回 Cosmos，调查员与敌人移动到宇宙入口。' };
      }
    };
    return null;
  };
  bbt.hooks.roundEnd = (state) => {
    if (state.flags.bbtDevoured) return;
    delete state.flags.bbtMovedPathway;
    const ingress = state.locations['05332'];
    if (ingress && ingress.inPlay !== false && (Number(ingress.clues) || 0) < 3) ingress.clues = 3;
    bbtAddSpecialClues(state);
    if ((Number(state.flags.bbtDoom) || 0) >= 10) bbtDoom(state, 0, '阿撒托斯苏醒');
  };
  bbt.hooks.doomPlaced = (state, payload) => {
    if (state.flags.bbtNoAgenda && payload && Number(payload.amount) > 0) {
      state.agenda.doom = Math.max(0, (Number(state.agenda.doom) || 0) - Number(payload.amount));
      bbtDoom(state, Number(payload.amount), '议程已不复存在');
    }
  };
  bbt.hooks.agendaAdvanced = (state, payload) => {
    if (payload && payload.terminal) {
      state.flags.bbtNoAgenda = true;
      state.agenda.max = 999;
      (state.enemies || []).forEach((e) => { if (e.cultist) { bbtDoom(state, Number(e.doom) || 0, e.name + '的仪式'); e.doom = 0; } });
      log(state, '议程牌库已经走完；此后毁灭改为放在阿撒托斯身上。');
      return;
    }
    const from = Number(payload && payload.from) || 0;
    (state.enemies || []).filter((e) => e.cultist).forEach((e) => {
      bbtDoom(state, Number(e.doom) || 0, e.name + '的仪式');
      e.health = 0; e.discardCultist = true;
    });
    log(state, '议程推进：所有邪教徒仪式自杀，其毁灭移到阿撒托斯。');
    const lead = living(state)[0];
    if (lead) {
      const idx = (state.encounter.deck || []).findIndex((c) => c.cardId === '05089' || c.id === '05089');
      if (idx >= 0) {
        const c = state.encounter.deck.splice(idx, 1)[0];
        state.encounter.discard.push(c);
        E.helpers.runEncounterEffect('tcuDaemonicPiping', state, c, Math.random, lead);
      } else {
        E.helpers.drawEncounter(state, Math.random, lead);
      }
    }
    if (from === 1) {
      if (bbtMem(state, 'gilman')) log(state, '吉尔曼的日记让你辨认出无尽阶梯，队伍没有迷路。');
      else {
        living(state).forEach((p) => {
          const L = state.locations[p.location];
          if (!L || L.gx == null) return;
          const left = bbtAt(state, L.gx - 1, L.gy);
          if (left && !state.locations[left].empty) p.location = left;
          else log(state, p.name + '在无尽阶梯中迷失，原地不动。');
        });
      }
    }
    if (from === 2) {
      if (bbtMem(state, 'crucifix')) log(state, '沃恩十字架让幽灵退去。');
      else {
        const waiting = living(state).slice();
        const nextGhost = () => {
          const p = waiting.shift();
          if (!p) return;
          E.helpers.runTestThen(state, 'will', 4, Math.random, { inv: p }, (ok) => {
            if (!ok) { E.helpers.takeDamage(state, p, 1); E.helpers.takeHorror(state, p, 1); }
            nextGhost();
          });
        };
        nextGhost();
      }
    }
    if (from === 3) {
      state.flags.bbtNoAgenda = true; state.agenda.max = 999;
      log(state, '最后倒计时结束，但章节还没有结束：所有毁灭都视为在阿撒托斯身上。');
    }
  };
  bbt.hooks.actAdvanced = (state, payload) => {
    const stage = Number(payload && payload.stage) || 0;
    if (stage === 2) {
      bbtAdvanceMap(state, 2);
      state.act.clues = Math.max(1, living(state).length) * 2;
      log(state, '第二幕：古神宫廷在虚空展开，幸存者抵达宫廷。');
    }
    if (stage === 3) {
      bbtAdvanceMap(state, 3);
      state.act.clues = 0;
      log(state, '第三幕：黑色王座出现，幸存者抵达王座。');
    }
    if (Number(payload && payload.from) === 3) {
      const accepted = [!!state.flags.tcuAcceptedFate, bbtMem(state, 'flute'), bbtMem(state, 'ritual')].filter(Boolean).length;
      const rejected = [!!state.flags.tcuRejectedFate, bbtMem(state, 'shadow'), bbtMem(state, 'mist')].filter(Boolean).length;
      state.flags.bbtR2 = accepted >= 2;
      state.flags.bbtR3 = !state.flags.bbtR2 && rejected >= 2;
      state.flags.bbtR4 = !state.flags.bbtR2 && !state.flags.bbtR3;
    }
  };
  bbt.hooks.choiceResolved = (state, payload) => {
    const inv = state.players.find((p) => p.id === payload.inv) || state.inv;
    if (payload.id === 'bbtCosmosSpend') {
      const n = Math.max(1, Number(payload.choice) || 1);
      const drawn = [];
      for (let i = 0; i < n && state.flags.bbtCosmos.length; i++) drawn.push(state.flags.bbtCosmos.pop());
      inv.clues = Math.max(0, (Number(inv.clues) || 0) - n);
      state.flags.bbtDrawn = drawn;
      if (!drawn.length) { log(state, 'Cosmos 牌库已经空了。'); return; }
      state.pendingChoice = {
        id: 'bbtCosmosPick', inv: inv.id, invName: inv.name, title: '从抽到的 Cosmos 地点中选择 1 张',
        options: drawn.map((id, i) => ({ key: String(i), label: (state.locations[id] && state.locations[id].name) || id }))
      };
    }
    if (payload.id === 'bbtCosmosPick') {
      const idx = Number(payload.choice) || 0;
      const drawn = state.flags.bbtDrawn || [];
      const id = drawn[idx];
      if (!id) return;
      const rest = drawn.filter((x, i) => i !== idx);
      bbtCosmosPlace(state, inv, id);
      bbtShuffleCosmos(state, rest);
      state.flags.bbtDrawn = [];
    }
    if (payload.id === 'bbtGateMove') {
      const to = payload.choice;
      if (!state.locations[to] || state.locations[to].inPlay === false) return;
      state.flags.bbtGateTarget = to;
      state.flags.bbtGateMoved = 0;
      state.flags.bbtResources = Math.max(0, (Number(state.flags.bbtResources) || 0) - 1);
      bbtOfferGateWho(state, inv);
    }
    if (payload.id === 'bbtGateWho') {
      const to = state.flags.bbtGateTarget;
      if (payload.choice === 'done') {
        const n = Number(state.flags.bbtGateMoved) || 0;
        log(state, '宇宙门扉将 ' + n + ' 名调查员移动到' + ((state.locations[to] && state.locations[to].name) || to) + '。');
        delete state.flags.bbtGateTarget;
        delete state.flags.bbtGateMoved;
        return;
      }
      const p = living(state).find((x) => x.id === payload.choice && x.location === '05339');
      if (!p || !state.locations[to]) return;
      p.location = to;
      state.flags.bbtGateMoved = (Number(state.flags.bbtGateMoved) || 0) + 1;
      log(state, p.name + '从宇宙门扉移动到' + state.locations[to].name + '。');
      E.helpers.runScenarioHook(state, 'enterLocation', { inv: p, location: state.locations[to] });
      bbtOfferGateWho(state, inv);
    }
    if (payload.id === 'bbtPathwayMove') {
      const id = state.flags.bbtPendingPathway;
      const L = state.locations[id];
      const parts = String(payload.choice || '').split(',');
      const gx = Number(parts[0]), gy = Number(parts[1]);
      if (L && bbtMoveLocation(state, id, gx, gy)) {
        state.flags.bbtResources = Math.max(0, (Number(state.flags.bbtResources) || 0) - 1);
        state.flags.bbtMovedPathway = true;
        log(state, '虚空之路移动到 (' + gx + ', ' + gy + ')，原位置留下一个虚空格子。');
      }
      delete state.flags.bbtPendingPathway;
    }
    if (payload.id === 'bbtBargain') {
      if (payload.choice === 'doom') bbtDoom(state, 1, '低声的契约');
      else bbtAttack(state, inv);
    }
    if (payload.id === 'bbtUltimate3') {
      if (payload.choice === 'doom') bbtDoom(state, 1, '三张终极混沌');
      else living(state).forEach((p) => bbtAttack(state, p));
      if (state.flags.bbtUltimateSurge) {
        delete state.flags.bbtUltimateSurge;
        E.helpers.drawEncounter(state, state.rng || Math.random, inv);
      }
    }
    if (payload.id === 'bbtDarkness') {
      if (payload.choice === 'res') E.helpers.loseResources(state, inv, 1);
      else if (payload.choice === 'hand') {
        if (inv.hand && inv.hand.length) inv.discard.push(inv.hand.pop());
      } else if (payload.choice === 'horror') E.helpers.takeHorror(state, inv, 1);
      else if (payload.choice === 'damage') E.helpers.takeDamage(state, inv, 1);
      state.flags.bbtDarknessLeft = Math.max(0, (Number(state.flags.bbtDarknessLeft) || 0) - 1);
      if (state.flags.bbtDarknessLeft > 0) bbtOfferDarkness(state, inv);
      else log(state, '黑暗世界：已按阿撒托斯上的毁灭逐项付出代价。');
    }
  };
  bbt.hooks.enterLocation = (state, payload) => {
    const inv = payload && payload.inv;
    const loc = payload && payload.location;
    if (!inv || !loc || !loc.void) return;
    if (loc.id === '05339') {
      if ((Number(inv.clues) || 0) > 0) inv.clues -= 1;
      else E.helpers.takeHorror(state, inv, 1);
    }
    if (loc.id === '05340') {
      if (inv.hand && inv.hand.length) inv.discard.push(inv.hand.pop());
      else E.helpers.takeDamage(state, inv, 1);
    }
    if (state.act.stage >= 3) E.helpers.checkAct(state);
  };
  bbt.hooks.enemySpawned = (state, payload) => {
    const e = payload && payload.enemy;
    if (!e || e.cardId !== '05341') return;
    e.hunter = true;
    const empties = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false && state.locations[id].empty);
    if (!empties.length) return;
    const from = (state.inv && state.locations[state.inv.location]) || living(state).map((p) => state.locations[p.location]).find(Boolean);
    const dist = (L, E) => Math.max(Math.abs((Number(L.gx) || 0) - (Number(E.gx) || 0)), Math.abs((Number(L.gy) || 0) - (Number(E.gy) || 0)));
    const target = empties.slice().sort((a, b) => dist(from || {}, state.locations[b]) - dist(from || {}, state.locations[a]))[0];
    e.emptySpace = true;
    e.emptyId = target;
    e.location = target;
    e.engaged = false;
    e.engagedWith = [];
    log(state, (e.name || '盲目舞者') + '生成在最远的虚空格子（' + state.locations[target].name + '）。');
  };

  const bbtDarknessOptions = (inv) => {
    const opts = [];
    if ((Number(inv.resources) || 0) > 0) opts.push({ key: 'res', label: '失去 1 资源' });
    if (inv.hand && inv.hand.length) opts.push({ key: 'hand', label: '弃掉 1 张手牌' });
    opts.push({ key: 'horror', label: '受到 1 点恐惧' });
    opts.push({ key: 'damage', label: '受到 1 点伤害' });
    return opts;
  };
  const bbtOfferDarkness = (state, inv) => {
    state.pendingChoice = { id: 'bbtDarkness', inv: inv.id, invName: inv.name, title: '黑暗世界（剩余 ' + (Number(state.flags.bbtDarknessLeft) || 0) + ' 项）', options: bbtDarknessOptions(inv) };
  };
  const bbtOfferGateWho = (state, actor) => {
    const atGate = living(state).filter((p) => p.location === '05339');
    if (!atGate.length) {
      const n = Number(state.flags.bbtGateMoved) || 0;
      log(state, '宇宙门扉将 ' + n + ' 名调查员移动到' + ((state.locations[state.flags.bbtGateTarget] && state.locations[state.flags.bbtGateTarget].name) || state.flags.bbtGateTarget) + '。');
      delete state.flags.bbtGateTarget;
      delete state.flags.bbtGateMoved;
      return;
    }
    const options = atGate.map((p) => ({ key: p.id, label: p.name }));
    if ((Number(state.flags.bbtGateMoved) || 0) > 0) options.push({ key: 'done', label: '完成' });
    state.pendingChoice = { id: 'bbtGateWho', inv: actor.id, invName: actor.name, title: '选择要移动的调查员（可留人看守门扉）', options: options };
  };
  E.registerEncounterEffect('bbtUltimate', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 4, rng, { inv }, (ok) => {
    if (!ok) {
      state.flags.bbtUltimate = (Number(state.flags.bbtUltimate) || 0) + 1;
      const by = Math.max(0, Number((state.lastTest || {}).by) || 0);
      if (by >= 2) { E.helpers.takeDamage(state, inv, 1); E.helpers.takeHorror(state, inv, 1); }
      log(state, '终极混沌附属到阿撒托斯（' + state.flags.bbtUltimate + '/3）。');
      const needSurge = by >= 3;
      if (state.flags.bbtUltimate >= 3) {
        state.flags.bbtUltimate = 0;
        if (needSurge) state.flags.bbtUltimateSurge = true;
        state.pendingChoice = { id: 'bbtUltimate3', inv: inv.id, invName: inv.name, title: '三张终极混沌', options: [{ key: 'doom', label: '在阿撒托斯上放 1 毁灭' }, { key: 'attack', label: '阿撒托斯按玩家顺序攻击所有人' }] };
      } else if (needSurge) {
        E.helpers.drawEncounter(state, rng, inv);
      }
    }
    });
  });
  E.registerEncounterEffect('bbtBargain', (state, card, rng, inv) => {
    state.pendingChoice = { id: 'bbtBargain', inv: inv.id, invName: inv.name, title: '低声的契约（险境）', options: [{ key: 'doom', label: '在阿撒托斯上放 1 毁灭' }, { key: 'attack', label: '阿撒托斯攻击你' }] };
  });
  E.registerEncounterEffect('bbtEndNigh', (state, card, rng, inv) => {
    const diff = 1 + (state.flags.bbtNoAgenda ? 4 : Number(state.agenda.stage) || 1);
    E.helpers.runTestThen(state, 'will', diff, rng, { inv }, (ok) => {
    if (ok) return;
    const cultists = (state.enemies || []).filter((e) => e.health > 0 && e.cultist);
    if (cultists.length) cultists.forEach((e) => { bbtDoom(state, Number(e.doom) || 0, e.name); e.doom = 0; });
    else bbtDoom(state, 1, '末日将至');
    });
  });
  E.registerEncounterEffect('bbtDarkness', (state, card, rng, inv) => {
    const doom = Number(state.flags.bbtDoom) || 0;
    if (doom <= 0) { E.helpers.drawEncounter(state, rng, inv); return; }
    state.flags.bbtDarknessLeft = doom;
    bbtOfferDarkness(state, inv);
  });

  if (ENEMY_DEFS.e05341) ENEMY_DEFS.e05341.hunter = true;
  if (ENEMY_DEFS.e05088) ENEMY_DEFS.e05088.preySanity = true;
  bbt.hooks.enemyPhaseStart = (state) => {
    state.flags.bbtHunterStart = {};
    (state.enemies || []).forEach((e) => {
      if (e.cardId === '05341' && e.health > 0) state.flags.bbtHunterStart[e.id] = e.location;
    });
  };
  bbt.hooks.enemyPhaseEnd = (state) => {
    const livingNow = living(state);
    (state.enemies || []).filter((e) => e.health > 0 && e.cardId === '05088').forEach((e) => {
      const here = livingNow.filter((p) => p.location === e.location && !(e.engagedWith || []).includes(p.id));
      here.forEach((p) => {
        E.helpers.takeDamage(state, p, Number(e.damage) || 3);
        E.helpers.takeHorror(state, p, Number(e.horror) || 2);
        log(state, e.name + '在敌影阶段结束时攻击未交战的' + p.name);
      });
    });
    (state.enemies || []).filter((e) => e.health > 0 && e.cardId === '05341').forEach((e) => {
      const start = state.flags.bbtHunterStart && state.flags.bbtHunterStart[e.id];
      if (start == null) return;
      if (Number(e.bbtExtraHunterRound) === (Number(state.round) || 1)) return;
      const here = state.locations[e.location];
      if (!here || here.gx == null) return;
      let steps = 0;
      if (start === e.location) steps = 2;
      else if (here.empty) steps = 1;
      else return;
      for (let s = 0; s < steps; s++) {
        const L = state.locations[e.location];
        if (!L || L.gx == null) break;
        const dist = (p) => Math.max(Math.abs(L.gx - (Number(state.locations[p.location] && state.locations[p.location].gx) || 0)), Math.abs(L.gy - (Number(state.locations[p.location] && state.locations[p.location].gy) || 0)));
        const current = livingNow.length ? Math.min.apply(null, livingNow.map(dist)) : Infinity;
        let best = null;
        BBT_ADJ.forEach((d) => {
          const x = L.gx + d[0], y = L.gy + d[1];
          if (x < 0 || y < 0 || x >= (Number(state.flags.bbtCols) || 3) || y >= (Number(state.flags.bbtRows) || 3)) return;
          const id = bbtAt(state, x, y);
          if (!id || !state.locations[id]) return;
          const d2 = livingNow.length ? Math.min.apply(null, livingNow.map((p) => {
            const PL = state.locations[p.location];
            return Math.max(Math.abs(x - (Number(PL && PL.gx) || 0)), Math.abs(y - (Number(PL && PL.gy) || 0)));
          })) : Infinity;
          if (d2 < current && (!best || d2 < best.dist)) best = { id: id, dist: d2 };
        });
        if (!best) break;
        e.location = best.id;
        log(state, e.name + '穿过虚空追猎，移动到' + state.locations[best.id].name + '。');
      }
      e.bbtExtraHunterRound = Number(state.round) || 1;
      const at = livingNow.filter((p) => p.location === e.location);
      e.engaged = at.length > 0;
      e.engagedWith = at.map((p) => p.id);
      if (at.length) log(state, e.name + '在虚空中与' + at.map((p) => p.name).join('、') + '交战。');
    });
  };

})();


