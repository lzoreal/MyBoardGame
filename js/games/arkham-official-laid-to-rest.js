/* 官方平行调查员挑战《安魂镇息 / Laid to Rest》90054 手工化实现。
 * 依据：Laid to Rest Rules Insert（2023）、90054–90058 卡面、
 * The Wages of Sin 05166–05176 正反面地点与 90049–90053 平行吉姆组件。
 */
(function () {
  const E = window.ArkhamEngine;
  if (!E) return;
  const H = E.helpers || {};
  const log = H.log || function () {};
  const CARDS = E.CARDS || {};
  const START = '05166';

  const LOC_FRONTS = {
    '05166': { name: '绞刑者溪', back: '05166b', shroud: 2, clues: 0, traits: '闹鬼.',
      text: '你可以在这里选择撤退。',
      haunted: '调查失败：承受 1 点伤害。直到本轮结束，你不能撤退。' },
    '05167': { name: '闹鬼的田野', back: '05167b', shroud: 2, clues: 2, traits: '闹鬼.',
      text: '在闹鬼的田野的[[幽灵]]敌人获得 +1 恐惧。',
      haunted: '将最近的[[幽灵]]敌人向闹鬼的田野移动 1 次。' },
    '05168': { name: '废弃礼拜堂', back: '05168b', shroud: 3, clues: 1, traits: '闹鬼.',
      text: '神话阶段，在废弃礼拜堂的调查员所有技能值 -1。',
      haunted: '直到本轮结束，你的所有技能值 -1。' },
    '05169': { name: '绞刑架', back: '05169b', shroud: 3, clues: 0, traits: '闹鬼.',
      text: '绞刑架的隐蔽值 +1，每有一个女巫敌人在场。',
      haunted: '从标准遭遇牌库顶弃 3 张牌。若其中有女巫敌人，抽取它。' },
    '05170': { name: '绞刑架', back: '05170b', shroud: 0, clues: 0, traits: '闹鬼.',
      text: '绞刑架的隐蔽值等于场上灵怪敌人的数量。',
      haunted: '从幽灵遭遇牌库顶弃 3 张牌。若其中有灵怪敌人，抽取它。' },
    '05171': { name: '异端者之墓', back: '05171b', shroud: 4, clues: 0, traits: '闹鬼.',
      text: '调查异端者之墓时，将你的意志值加到技能值。',
      haunted: '直到你的下回合结束，你的基础意志值为 1。' },
    '05172': { name: '异端者之墓', back: '05172b', shroud: 2, clues: 0, traits: '闹鬼.',
      text: '在异端者之墓的女巫或异端敌人被击败后，从标准遭遇牌库顶弃 2 张牌。',
      haunted: '治愈场上每个异端与女巫敌人各 1 点伤害。' },
    '05173': { name: '礼拜堂地下室', back: '05173b', shroud: 4, clues: 0, traits: '闹鬼.',
      text: '若场上没有准备状态的敌人，礼拜堂地下室的隐蔽值 -3。',
      haunted: '从你的牌库顶生成 1 张面朝下的牌，视作复生死者（1/1/1/1，怪物）。' },
    '05174': { name: '礼拜堂地下室', back: '05174b', shroud: 2, clues: 0, traits: '闹鬼.',
      text: '若没有调查员的威胁区域中有[[妖术]]卡牌，礼拜堂地下室的隐蔽值 -3。',
      haunted: '将标准遭遇弃牌堆中最上面的[[妖术]]卡牌置入你的威胁区域。' },
    '05175': { name: '礼拜堂阁楼', back: '05175b', shroud: 3, clues: 0, traits: '闹鬼.',
      text: '在礼拜堂阁楼抽到非弱点卡牌后，将它面朝下置于此地。',
      haunted: '随机弃掉 1 张面朝下置于礼拜堂阁楼的卡牌。' },
    '05176': { name: '礼拜堂阁楼', back: '05176b', shroud: 2, clues: 0, traits: '闹鬼.',
      text: '调查礼拜堂阁楼时，你的手牌上限增加你手牌的数量。',
      haunted: '随机弃掉 1 张手牌。若你的手牌数为 5 或更多，改为随机弃掉 2 张。' }
  };

  const LINKS = {
    '05166': ['05167', '05168'],
    '05167': ['05166', '05169', '05170', '05171', '05172'],
    '05168': ['05166', '05173', '05174', '05175', '05176'],
    '05169': ['05167', '05171', '05172', '05175', '05176'],
    '05170': ['05167', '05171', '05172', '05175', '05176'],
    '05171': ['05167', '05169', '05170'],
    '05172': ['05167', '05169', '05170'],
    '05173': ['05168'],
    '05174': ['05168'],
    '05175': ['05168', '05169', '05170'],
    '05176': ['05168', '05169', '05170']
  };

  const MAP = {
    '05166': { x: 52, y: 86 },
    '05167': { x: 36, y: 48 },
    '05168': { x: 72, y: 48 },
    '05169': { x: 36, y: 12 },
    '05170': { x: 36, y: 12 },
    '05171': { x: 10, y: 38 },
    '05172': { x: 10, y: 38 },
    '05173': { x: 92, y: 38 },
    '05174': { x: 92, y: 38 },
    '05175': { x: 72, y: 12 },
    '05176': { x: 72, y: 12 }
  };

  function makeLocation(front) {
    const f = LOC_FRONTS[front];
    return {
      name: f.name, cardId: front, frontCardId: front, backCardId: f.back,
      variantId: front, shroud: f.shroud, clues: f.clues, traits: f.traits,
      text: f.text, frontText: f.text, backText: f.haunted, hauntedText: f.haunted,
      revealed: false, inPlay: false, links: LINKS[front].slice(),
      x: MAP[front].x, y: MAP[front].y
    };
  }

  const LOCS = {};
  Object.keys(LOC_FRONTS).forEach((id) => { LOCS[id] = makeLocation(id); });

  /* 幽灵遭遇组。仅在幽灵地点使用。 */
  const ENCOUNTERS = [
    { key: 'laid-witch', cardId: '05179', name: '复仇女巫', type: 'enemy', enemy: 'laidWitch', traits: '类人. 女巫', text: '<b>生成</b> - 绞刑架或异端者之墓。警戒。猎手。' },
    { key: 'laid-witch', cardId: '05179', name: '复仇女巫', type: 'enemy', enemy: 'laidWitch', traits: '类人. 女巫', text: '<b>生成</b> - 绞刑架或异端者之墓。警戒。猎手。' },
    { key: 'laid-punishment', cardId: '05181', name: '惩罚', type: 'treachery', traits: '妖术', effect: 'laidPunishment', text: '<b>显现</b> - 将惩罚放置入场，放到你的威胁区域。' },
    { key: 'laid-punishment', cardId: '05181', name: '惩罚', type: 'treachery', traits: '妖术', effect: 'laidPunishment', text: '<b>显现</b> - 将惩罚放置入场，放到你的威胁区域。' },
    { key: 'laid-omen', cardId: '05183', name: '凶兆', type: 'treachery', traits: '征兆. 幽灵. 险境', effect: 'laidOmen', text: '<b>显现</b> - 抽取幽灵遭遇牌库顶 1 张；或检定意志(3)，失败受 1 恐惧与 1 毁灭。' },
    { key: 'laid-omen', cardId: '05183', name: '凶兆', type: 'treachery', traits: '征兆. 幽灵. 险境', effect: 'laidOmen', text: '<b>显现</b> - 抽取幽灵遭遇牌库顶 1 张；或检定意志(3)，失败受 1 恐惧与 1 毁灭。' },
    { key: 'laid-grave-light', cardId: '05184', name: '长明灯', type: 'treachery', traits: '诅咒', effect: 'laidGraveLight', text: '<b>显现</b> - 若从基础遭遇牌库抽出，改为放入幽灵遭遇牌库并涌动；否则受 2 伤害。' },
    { key: 'laid-grave-light', cardId: '05184', name: '长明灯', type: 'treachery', traits: '诅咒', effect: 'laidGraveLight', text: '<b>显现</b> - 若从基础遭遇牌库抽出，改为放入幽灵遭遇牌库并涌动；否则受 2 伤害。' },
    { key: 'laid-evil-past', cardId: '05098', name: '邪恶往昔', type: 'treachery', traits: '诅咒', effect: 'laidEvilPast', text: '<b>显现</b> - 若威胁区没有邪恶往昔，将它置入威胁区。' },
    { key: 'laid-evil-past', cardId: '05098', name: '邪恶往昔', type: 'treachery', traits: '诅咒', effect: 'laidEvilPast', text: '<b>显现</b> - 若威胁区没有邪恶往昔，将它置入威胁区。' },
    { key: 'laid-centuries', cardId: '05099', name: '百年秘事', type: 'treachery', traits: '诅咒', test: { stat: 'will', difficulty: 5, failPerPoint: { deckDiscard: 1 } }, text: '<b>显现</b> - 检定意志(5)。失败时每差 1 点弃 1 张牌库顶。' },
    { key: 'laid-voices', cardId: '05092', name: '恶魔之音', type: 'treachery', traits: '诅咒', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } }, text: '<b>显现</b> - 检定意志(3)。失败受 1 恐惧。' },
    { key: 'laid-geist', cardId: '05180', name: '恶毒邪灵', type: 'enemy', enemy: 'laidGeist', traits: '怪物. 灵怪. 幽灵', text: '<b>生成</b> - 礼拜堂阁楼或礼拜堂地下室。位于[[幽灵]]地点时获得猎手。' },
    { key: 'laid-geist', cardId: '05180', name: '恶毒邪灵', type: 'enemy', enemy: 'laidGeist', traits: '怪物. 灵怪. 幽灵', text: '<b>生成</b> - 礼拜堂阁楼或礼拜堂地下室。位于[[幽灵]]地点时获得猎手。' },
    { key: 'laid-burden', cardId: '05182', name: '往昔重担', type: 'treachery', traits: '诅咒. 幽灵', effect: 'laidBurden', text: '<b>显现</b> - 若威胁区没有未了之事，获得涌动；否则触发你威胁区的一张未了之事。' },
    { key: 'laid-burden', cardId: '05182', name: '往昔重担', type: 'treachery', traits: '诅咒. 幽灵', effect: 'laidBurden', text: '<b>显现</b> - 若威胁区没有未了之事，获得涌动；否则触发你威胁区的一张未了之事。' },
    { key: 'laid-bane', cardId: '05185', name: '祸害生者', type: 'treachery', traits: '诅咒. 幽灵. 险境', effect: 'laidBane', text: '<b>显现</b> - 选择一项：弃掉 1 张未了之事；或抽取 1 张幽灵遭遇。' },
    { key: 'laid-bane', cardId: '05185', name: '祸害生者', type: 'treachery', traits: '诅咒. 幽灵. 险境', effect: 'laidBane', text: '<b>显现</b> - 选择一项：弃掉 1 张未了之事；或抽取 1 张幽灵遭遇。' },
    { key: 'laid-terror', cardId: '05107', name: '恐怖夜色', type: 'treachery', traits: '恐怖. 幽灵', test: { stat: 'will', difficulty: 4, fail: { horror: 1, doom: 1 } }, text: '<b>显现</b> - 检定意志(4)。失败受 1 恐惧并放置 1 毁灭。' },
    { key: 'laid-terror', cardId: '05107', name: '恐怖夜色', type: 'treachery', traits: '恐怖. 幽灵', test: { stat: 'will', difficulty: 4, fail: { horror: 1, doom: 1 } }, text: '<b>显现</b> - 检定意志(4)。失败受 1 恐惧并放置 1 毁灭。' },
    { key: 'laid-fool', cardId: '05108', name: '愚人的命运', type: 'treachery', traits: '征兆. 幽灵. 险境', effect: 'laidFool', text: '<b>显现</b> - 选择一项：弃 1 张手牌；或受 1 恐惧并抽取 1 张幽灵遭遇。' },
    { key: 'laid-fool', cardId: '05108', name: '愚人的命运', type: 'treachery', traits: '征兆. 幽灵. 险境', effect: 'laidFool', text: '<b>显现</b> - 选择一项：弃 1 张手牌；或受 1 恐惧并抽取 1 张幽灵遭遇。' }
  ];

  const ALLY_SPIRITS = [
    { id: '12060', name: '吉姆·卡尔弗' },
    { id: '12018', name: '洛根·黑斯廷斯' },
    { id: '60258', name: '心理学学生' },
    { id: '12046', name: '奥利维尔·毕晓普' },
    { id: '60508', name: '奥恩奶奶' },
    { id: '12072', name: '阿列克谢·萨布罗夫' },
    { id: '11083', name: '劳伦斯·卡莱尔' },
    { id: '11033', name: '奥顿·欧康纳' },
    { id: '60156', name: '警犬' }
  ];

  const JIM = 'laidJim';
  const JEAN = 'laidJean';
  const RAVENOUS = 'laidRavenous';

  function shuffleLocal(arr, rng) {
    const a = (arr || []).slice();
    const r = rng || Math.random;
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function locationDistance(state, from, to) {
    if (!from || !to) return Infinity;
    if (from === to) return 0;
    const q = [[from, 0]];
    const seen = {};
    seen[from] = true;
    while (q.length) {
      const [cur, d] = q.shift();
      const links = (state.locations[cur] || {}).links || [];
      for (let i = 0; i < links.length; i++) {
        const nx = links[i];
        if (seen[nx]) continue;
        if (nx === to) return d + 1;
        seen[nx] = true;
        q.push([nx, d + 1]);
      }
    }
    return Infinity;
  }

  function countBusiness(state) {
    return (state.victoryDisplay || []).filter((v) => v && v.source === 'laidBusiness').length;
  }

  function countSpectral(state) {
    return Object.keys(state.locations || {}).filter((k) => state.locations[k]
      && state.locations[k].inPlay !== false && state.locations[k].spectral).length;
  }

  function attachedCount(state) {
    return ((state.laidBeyond || {}).spirits || []).length;
  }

  function atLeastOne(n) { return Math.max(1, Number(n) || 0); }

  function living(state) {
    return ((state.players || []).filter((p) => !p.defeated && !p.resigned));
  }

  function jim(state) {
    return (state.players || []).find((p) => p.id === JIM)
      || (state.players || []).find((p) => String(p.id).indexOf('jim') >= 0)
      || (state.players || [])[0];
  }

  function jean(state) {
    return (state.enemies || []).find((e) => e.key === JEAN && e.health > 0);
  }

  function groupAt(state, locId) {
    return living(state).filter((p) => p.location === locId);
  }

  function groupClues(state, locId) {
    return groupAt(state, locId).reduce((n, p) => n + (Number(p.clues) || 0), 0);
  }

  function spendGroupClues(state, locId, per) {
    const people = groupAt(state, locId);
    const need = atLeastOne(people.length) * Number(per || 0);
    if (!people.length || groupClues(state, locId) < need) return false;
    let left = need;
    people.forEach((p) => {
      const take = Math.min(left, Number(p.clues) || 0);
      p.clues -= take;
      left -= take;
    });
    log(state, '团队在' + state.locations[locId].name + '花费 ' + need + ' 个线索。');
    return true;
  }

  function addVictory(state, item) {
    state.victoryDisplay = state.victoryDisplay || [];
    if (state.victoryDisplay.some((v) => v && v.uid === item.uid)) return;
    state.victoryDisplay.push(item);
    state.victoryPoints = (Number(state.victoryPoints) || 0) + (Number(item.victory) || 0);
  }

  function roomCards(state) {
    return state.laidAtticCards || [];
  }

  function pushCardBottom(state, id) {
    state.laidSpiritDeck = state.laidSpiritDeck || [];
    state.laidSpiritDeck.unshift(id);
  }

  function discardSpirit(state, id) {
    state.laidSpiritDiscard = state.laidSpiritDiscard || [];
    state.laidSpiritDiscard.push(id);
  }

  function ensureSpiritDeck(state) {
    if ((state.laidSpiritDeck || []).length) return;
    const all = ALLY_SPIRITS.map((s) => s.id).concat(['90053']);
    state.laidSpiritDeck = shuffleLocal(all, state.rng);
  }

  function spiritName(id) {
    if (id === '90053') return '复仇之影';
    return (CARDS[id] || {}).name || (ALLY_SPIRITS.find((s) => s.id === id) || {}).name || id;
  }

  function spiritText(id) {
    if (id === '90053') return '不能被正常攻击。若你失败，它与你交战并攻击你。';
    return String((CARDS[id] || {}).text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function setLocationSide(state, loc, spectral) {
    if (!loc) return;
    if (spectral && !loc.spectral) {
      loc.spectral = true;
      loc.cardId = loc.backCardId;
      loc.traits = '幽灵.';
      loc.text = loc.backText;
      log(state, loc.name + '翻至[[幽灵]]面。');
    } else if (!spectral && loc.spectral) {
      loc.spectral = false;
      loc.cardId = loc.frontCardId;
      loc.traits = '闹鬼.';
      loc.text = loc.frontText;
      log(state, loc.name + '翻回正面。');
    }
  }

  function flipLocation(state, loc) {
    setLocationSide(state, loc, !loc.spectral);
  }

  function damageJimOr(state, amount, kind) {
    const p = jim(state);
    if (!p || p.defeated) return;
    if (kind === 'horror') H.takeHorror(state, p, amount);
    else H.takeDamage(state, p, amount);
  }

  function nearestEnemy(state, locId, predicate) {
    let best = null;
    let bestDist = Infinity;
    (state.enemies || []).forEach((e) => {
      if (!e || e.health <= 0 || e.location === locId) return;
      if (predicate && !predicate(e)) return;
      const dist = locationDistance(state, e.location, locId);
      if (dist < bestDist) { bestDist = dist; best = e; }
    });
    return best;
  }

  function resolveHaunted(state, inv, loc) {
    if (!loc || !loc.spectral) return;
    const vid = loc.variantId || loc.frontCardId;
    log(state, inv.name + ' 结算 ' + loc.name + ' 的闹鬼能力。');
    if (vid === '05166') {
      H.takeDamage(state, inv, 1);
      inv.laidNoResignRound = state.round;
      log(state, inv.name + ' 本轮不能撤退。');
    } else if (vid === '05167') {
      const e = nearestEnemy(state, loc.id, (x) => /灵怪|幽灵|Geist|Spectral/.test(String(x.traits || '')));
      if (e) {
        const step = H.nextStepToward(state, e.location, loc.id);
        if (step && step.step) {
          H.enterEnemyLocation(state, e, step.step);
          log(state, e.name + '被闹鬼的田野吸引，移动到' + state.locations[step.step].name + '。');
        }
      }
    } else if (vid === '05168') {
      inv.laidChapelRound = state.round;
      log(state, inv.name + ' 本轮所有技能值 -1。');
    } else if (vid === '05169') {
      const pool = state.encounter;
      if (pool && pool.deck && pool.deck.length) {
        const top = pool.deck.splice(Math.max(0, pool.deck.length - 3), 3);
        (pool.discard = pool.discard || []).push.apply(pool.discard, top);
        const witch = top.find((c) => c && (c.enemy === 'laidWitch' || /女巫/.test(String(c.traits || ''))));
        if (witch) {
          H.spawnEnemy(state, 'laidWitch', loc.id);
          log(state, '弃牌中出现复仇女巫，她在' + loc.name + '生成。');
        }
      }
    } else if (vid === '05170') {
      const pool = state.spectralEncounter;
      if (pool && pool.deck && pool.deck.length) {
        const top = pool.deck.splice(Math.max(0, pool.deck.length - 3), 3);
        (pool.discard = pool.discard || []).push.apply(pool.discard, top);
        const geist = top.find((c) => c && (c.enemy === 'laidGeist' || /灵怪/.test(String(c.traits || ''))));
        if (geist) {
          H.spawnEnemy(state, 'laidGeist', loc.id);
          log(state, '弃牌中出现恶毒邪灵，它在' + loc.name + '生成。');
        }
      }
    } else if (vid === '05171') {
      const old = Number(inv.willPenalty) || 0;
      inv.laidWillSaved = Math.max(Number(inv.laidWillSaved) || 0, old);
      inv.willPenalty = Math.max(old, (Number(inv.stats.will) || 0) - 1);
      inv.laidWillOneUntilRound = state.round + 1;
      log(state, inv.name + ' 的基础意志值变为 1，直到下回合结束。');
    } else if (vid === '05172') {
      (state.enemies || []).forEach((e) => {
        if (e.health <= 0) return;
        if (/女巫|异端/.test(String(e.traits || ''))) {
          e.health = Math.min(e.maxHealth, e.health + 1);
          log(state, e.name + ' 被异端者之墓治愈 1 点伤害。');
        }
      });
    } else if (vid === '05173') {
      const b = H.spawnEnemy(state, 'laidReanimated', loc.id);
      if (b) {
        b.name = '复生死者';
        b.engaged = true;
        b.engagedWith = [inv.id];
      }
    } else if (vid === '05174') {
      const pool = state.encounter;
      const hex = ((pool && (pool.discard || []).concat(pool.deck || [])) || [])
        .find((c) => c && /妖术/.test(String(c.traits || '')) && c.type === 'treachery');
      if (hex) {
        inv.threats = inv.threats || [];
        inv.threats.push({ id: 'laidHex' + state.round, name: hex.name, type: 'hex', traits: '妖术', text: hex.text, source: 'laidHaunted' });
        log(state, hex.name + ' 被置入' + inv.name + '的威胁区域。');
      } else log(state, '遭遇弃牌堆里没有妖术卡牌。');
    } else if (vid === '05175') {
      if (roomCards(state).length) {
        const ix = Math.floor((state.rng || Math.random)() * roomCards(state).length);
        const card = roomCards(state).splice(ix, 1)[0];
        log(state, '随机弃掉阁楼下的「' + ((CARDS[card.id] || {}).name || card.id) + '」。');
        (inv.discard = inv.discard || []).push(String(card.id));
      }
    } else if (vid === '05176') {
      const count = (inv.hand || []).length >= 5 ? 2 : 1;
      for (let i = 0; i < count && (inv.hand || []).length; i++) {
        const ix = Math.floor((state.rng || Math.random)() * inv.hand.length);
        const id = inv.hand.splice(ix, 1)[0];
        (inv.discard = inv.discard || []).push(id);
      }
      log(state, inv.name + ' 随机弃掉 ' + count + ' 张手牌。');
    }
  }

  function enterRavenous(state, e) {
    if (!e || e.key !== RAVENOUS) return;
    const loc = state.locations[e.location];
    if (!loc) return;
    const was = loc.spectral;
    setLocationSide(state, loc, true);
    if (!was) log(state, e.name + '进入' + loc.name + '，地点翻至幽灵面。');
    groupAt(state, loc.id).forEach((p) => {
      if (state.phase !== 'ended') resolveHaunted(state, p, loc);
    });
  }

  function latestSc(state) { return E.SCENARIOS[state.scenario] || {}; }

  function ensureJimAssets(state) {
    const p = jim(state);
    if (!p) return;
    p.assetInstances = p.assetInstances || [];
    p.assets = p.assets || [];
    if (!p.assetInstances.some((a) => String(a.id) === '90050' || String(a.cardId) === '90050')) {
      p.assetInstances.push({ id: '90050', cardId: '90050', exhausted: false, permanent: true });
      p.assets.push('90050');
    }
    state.storyAssets = state.storyAssets || [];
    if (!state.storyAssets.some((a) => a.key === 'laidBeyond')) {
      state.storyAssets.push({
        key: 'laidBeyond', cardId: '90052', name: '彼岸', controller: p.id, location: p.location,
        text: '起始。你进行的检定中，若揭示古神印记，改为治愈 1 点恐惧。\n强制：轮到你时，将灵体牌堆顶牌面朝下附属于此。若附属灵体达 4 张或更多，翻面并结算。',
        global: false
      });
    }
  }

  function jimTurnStart(state) {
    const p = jim(state);
    if (!p || p.defeated || state.phase === 'ended') return;
    ensureSpiritDeck(state);
    if (!state.laidSpiritDeck.length) return;
    const id = state.laidSpiritDeck.pop();
    if (id === '90053') {
      const shade = H.spawnEnemy(state, 'laidShade', p.location);
      if (shade) {
        shade.engaged = true;
        shade.engagedWith = [p.id];
        log(state, '复仇之影从灵体牌堆中现身，与' + p.name + '交战。');
      }
      return;
    }
    state.laidBeyond = state.laidBeyond || { spirits: [] };
    state.laidBeyond.spirits.push({ id, name: spiritName(id), text: spiritText(id) });
    log(state, '彼岸：' + spiritName(id) + ' 成为附属灵体（' + state.laidBeyond.spirits.length + '）。');
    if (state.laidBeyond.spirits.length >= 4) resolveBeyondFlip(state, p);
  }

  function resolveBeyondFlip(state, p) {
    if (!state.laidBeyond || !state.laidBeyond.spirits.length) return;
    log(state, '彼岸翻面：' + state.laidBeyond.spirits.length + ' 个灵体依次揭示混乱标记。');
    const spirits = state.laidBeyond.spirits.slice();
    state.laidBeyond.spirits = [];
    spirits.forEach((s) => {
      const token = H.pickToken(state, state.rng);
      if (token === 'elder') {
        if (p.horror > 0) { p.horror -= 1; log(state, '彼岸：' + s.name + '揭示古神印记，治愈 1 点恐惧。'); }
        else {
          ensureSpiritDeck(state);
          const id = state.laidSpiritDeck.pop();
          if (id && id !== '90053') state.laidBeyond.spirits.push({ id, name: spiritName(id), text: spiritText(id) });
          log(state, '彼岸：' + s.name + '揭示古神印记，额外附属 1 个灵体。');
        }
      } else if (token === 'auto') {
        H.takeDamage(state, p, 1, { direct: true });
        H.takeHorror(state, p, 1, { direct: true });
        pushCardBottom(state, s.id);
        log(state, '彼岸：' + s.name + '揭示自动失败，灵体回到牌堆底，' + p.name + '受 1 直接伤害与 1 直接恐惧。');
      } else if (token === 'skull') {
        pushCardBottom(state, s.id);
        if (p.horror > 0) p.horror -= 1;
        log(state, '彼岸：' + s.name + '揭示骷髅，灵体归底，治愈 1 点恐惧。');
      } else if (/^(cultist|tablet|elder_thing|curse)$/.test(token)) {
        H.takeDamage(state, p, 1, { direct: true });
        pushCardBottom(state, s.id);
        log(state, '彼岸：' + s.name + '揭示' + token + '，选择直接伤害，灵体归底。');
      } else {
        pushCardBottom(state, s.id);
        log(state, '彼岸：' + s.name + '揭示' + token + '，灵体归底。');
      }
    });
    if (state.phase !== 'ended') log(state, '彼岸恢复正面。');
  }

  function drawBeneath(state, locId) {
    const arr = (state.laidBeneath || {})[locId] || [];
    const card = arr.shift();
    if (!arr.length) delete state.laidBeneath[locId];
    return card;
  }

  function createBusiness(state, inv, spirit) {
    const spots = ['05169', '05170', '05171', '05172', '05173', '05174', '05175'];
    const available = spots.filter((id) => state.locations[id] && state.locations[id].inPlay !== false);
    const ubCount = countBusiness(state);
    const locId = available[ubCount % Math.max(1, available.length)] || inv.location;
    inv.threats = inv.threats || [];
    const threat = {
      id: 'laidUB' + (ubCount + 1), name: '未竟之事', subname: spirit.name,
      type: 'laidBusiness', traits: '异端. 未了之事', location: locId,
      text: '在' + state.locations[locId].name + '让「' + spirit.name + '」安息。该地点没有线索时，执行行动：检定意志(4)。成功则将它放入胜利区。\n灵体原文：' + (spirit.text || '无'),
      stat: 'will', difficulty: 4, spiritId: spirit.id
    };
    inv.threats.push(threat);
    log(state, spirit.name + ' 被让·德弗罗从彼岸唤出，在' + state.locations[locId].name + '留下未竟之事。');
  }

  function dropBusiness(state, inv) {
    const here = inv.location;
    inv.threats = inv.threats || [];
    const threat = inv.threats.find((t) => t.type === 'laidBusiness' && t.location === here);
    if (!threat) return null;
    inv.threats.splice(inv.threats.indexOf(threat), 1);
    return threat;
  }

  function resolveBusiness(state, inv, threat) {
    const loc = state.locations[threat.location];
    if (!loc || loc.clues > 0) return { ok: false, msg: '先清空该地点的线索' };
    if (inv.actions < 1) return { ok: false, msg: '需要 1 个行动' };
    inv.actions -= 1;
    H.runTestThen(state, threat.stat || 'will', Number(threat.difficulty) || 4, state.rng, { inv: inv }, (success) => {
      if (success) {
        const ix = inv.threats.indexOf(threat);
        if (ix >= 0) inv.threats.splice(ix, 1);
        addVictory(state, {
          uid: 'laidUB-' + threat.id, id: 'laidUB', name: '未竟之事·' + threat.subname,
          victory: 1, source: 'laidBusiness', subname: threat.subname, location: loc.id
        });
        log(state, threat.subname + ' 的未竟之事了结，放入胜利区。');
        if (H.checkAct) H.checkAct(state);
      } else {
        H.takeHorror(state, inv, 1);
        log(state, '未能让' + threat.subname + '安息，' + inv.name + '受 1 点恐惧。');
      }
      return { ok: true, state: state };
    });
    return { ok: true, state: state };
  }

  function flipJeanBack(state, e) {
    e.face = 'back';
    e.cardId = '90057b';
    e.name = '尚·德弗罗';
    e.subname = '卡尔克萨的吟游诗人';
    e.fight = 4;
    e.evade = 2;
    e.health = Math.max(1, Number(e.maxHealth) || 3);
    e.damage = 1;
    e.horror = 1;
    e.aloof = false;
    e.hunter = true;
    e.parley = false;
    const p = jim(state);
    e.preyId = p ? p.id : null;
    e.engaged = false;
    e.engagedWith = [];
    e.actionAbility = {
      type: 'parleyFree', clues: 0, cost: 1,
      label: '谈判：意志(' + (3 + countBusiness(state)) + ') 让他恢复理智'
    };
    log(state, '尚·德弗罗翻至背面：卡尔克萨的吟游诗人苏醒。');
    H.refreshEngagement && H.refreshEngagement(state, e);
  }

  function flipJeanFront(state, e) {
    e.face = 'front';
    e.cardId = '90057a';
    e.name = '尚·德弗罗';
    e.subname = '迷途的提琴手';
    e.fight = 3;
    e.evade = 3;
    e.health = Math.max(1, Number(e.maxHealth) || 3);
    e.damage = 1;
    e.horror = 0;
    e.aloof = true;
    e.hunter = false;
    e.parley = false;
    e.engaged = false;
    e.engagedWith = [];
    e.preyId = null;
    e.actionAbility = {
      type: 'parleyFree', clues: 0, cost: 1,
      label: '谈判：抽走地点下的灵体并唤出未竟之事'
    };
    log(state, '尚·德弗罗恢复理智，翻回正面。');
  }

  function defeatJean(state, e) {
    if (!e.face || e.face === 'front') {
      flipJeanBack(state, e);
      return;
    }
    state.flags = state.flags || {};
    if (state.flags.laidActByJean) return;
    state.flags.laidActByJean = true;
    log(state, '卡尔克萨的吟游诗人被击败：推进第一幕，进入 R2。');
    if (H.advanceAct) H.advanceAct(state);
  }

  function forceActR2(state, reason) {
    if (!state.act || state.pendingResolution || state.phase === 'ended') return;
    state.flags = state.flags || {};
    if (state.flags.laidObjective) return;
    state.flags.laidActByJean = true;
    log(state, reason || '调查员被击败：推进第一幕，进入 R2。');
    if (H.advanceAct) H.advanceAct(state);
  }

  function agendaCollapse(state) {
    if (state.flags && state.flags.laidAgendaCollapsed) return;
    state.flags = state.flags || {};
    state.flags.laidAgendaCollapsed = true;
    living(state).forEach((p) => {
      p.defeated = true;
      p.defeatReason = '灵异扰动爆发';
      p.trauma.mental += 1;
    });
    state.pendingResolution = {
      id: 'laid-agenda-r2',
      title: 'R2 · 灵异扰动爆发',
      text: '灵异扰动达到 4。你们被涌出的亡灵吞没。',
      choices: ['R2']
    };
  }

  function agendaBack(state) {
    state.laidSpiritualDisturbance = (Number(state.laidSpiritualDisturbance) || 0) + 1;
    log(state, '灵异扰动 +1（' + state.laidSpiritualDisturbance + '/4）。');
    if (state.laidSpiritualDisturbance >= 4) {
      agendaCollapse(state);
      return;
    }
    Object.keys(state.locations || {}).forEach((id) => {
      const loc = state.locations[id];
      if (!loc || loc.inPlay === false) return;
      const need = atLeastOne((state.players || []).length);
      if ((Number(loc.clues) || 0) < need) {
        loc.clues = need;
        log(state, loc.name + '补至 ' + need + ' 个线索。');
      }
      const j = jean(state);
      if (j && j.location === id) return;
      setLocationSide(state, loc, false);
    });
    state.agenda.stage = 1;
    state.agenda.doom = 0;
    state.agenda.max = 4;
    state.agenda.label = '议程 1a：沃德剧院闹鬼';
    state.agenda.cardId = '90055';
    log(state, '议程翻回正面，毁灭标记清零。');
  }

  function banishSpirit(state, inv) {
    const beyond = state.laidBeyond || { spirits: [] };
    if (!beyond.spirits.length) return { ok: false, msg: '彼岸没有附属灵体' };
    state.pendingChoice = {
      id: 'laidBanishSpirit', kind: 'laidBanishSpirit', inv: inv.id, invName: inv.name,
      q: '选择要驱散的灵体。随后弃掉灵体牌堆顶 1 张。',
      options: beyond.spirits.map((s, i) => ({ key: String(i), label: s.name + '（' + s.id + '）' }))
    };
    return { ok: true, state: state };
  }

  function payMove(state, inv) {
    if (!(state.enemies || []).some((e) => e.health > 0 && !e.bystander)) return { ok: false, msg: '场上没有可移动的敌人' };
    const p = jim(state);
    const trumpet = p && (p.assetInstances || []).find((a) => (String(a.id) === '90050' || String(a.cardId) === '90050') && !a.exhausted);
    const people = groupAt(state, inv.location).length;
    const need = atLeastOne(people);
    const clueOk = groupClues(state, inv.location) >= need;
    if (trumpet && clueOk) {
      state.pendingChoice = {
        id: 'laidPayMove', kind: 'laidPayMove', inv: inv.id, invName: inv.name,
        q: '选择移动敌人的费用：横置吉姆的小号，或团队花费 ' + need + ' 个线索。',
        options: [
          { key: 'trumpet', label: '横置吉姆的小号' },
          { key: 'clues', label: '团队花费 ' + need + ' 个线索' }
        ],
        data: { loc: inv.location }
      };
      return { ok: true, state: state };
    }
    if (trumpet) {
      trumpet.exhausted = true;
      log(state, '横置吉姆的小号，发动第一幕快速能力。');
      return startMoveEnemyChoice(state, inv);
    }
    if (clueOk && spendGroupClues(state, inv.location, 1)) return startMoveEnemyChoice(state, inv);
    return { ok: false, msg: '需要横置小号或团队线索' };
  }

  function startMoveEnemyChoice(state, inv) {
    const enemies = (state.enemies || []).filter((e) => e.health > 0 && !e.bystander);
    if (!enemies.length) return { ok: false, msg: '场上没有可移动的敌人' };
    state.pendingChoice = {
      id: 'laidMoveTarget', kind: 'laidMoveTarget', inv: inv.id, invName: inv.name,
      q: '选择 1 个敌人，向吉姆·卡尔弗所在地点移动 1 次。',
      options: enemies.map((e) => ({
        key: String(e.id), label: e.name + ' @ ' + ((state.locations[e.location] || {}).name || e.location)
      }))
    };
    return { ok: true, state: state };
  }

  function startFlip(state, inv) {
    const loc = state.locations[inv.location];
    if (!loc) return { ok: false, msg: '没有地点' };
    state.laidFlipRound = state.laidFlipRound || {};
    if (Number(state.laidFlipRound[loc.id]) === state.round) return { ok: false, msg: '本地点本轮已经翻过面' };
    if (!spendGroupClues(state, loc.id, 1)) return { ok: false, msg: '团队线索不足' };
    flipLocation(state, loc);
    state.laidFlipRound[loc.id] = state.round;
    return { ok: true, state: state };
  }

  function locationMenu(state, inv) {
    const loc = state.locations[inv.location];
    if (!loc) return [];
    const opts = [];
    if ((state.enemies || []).some((e) => e.health > 0 && !e.bystander)) opts.push('move');
    const alreadyFlip = Number((state.laidFlipRound || {})[loc.id]) === state.round;
    if (!alreadyFlip && groupClues(state, loc.id) >= atLeastOne(groupAt(state, loc.id).length)) opts.push('flip');
    if (attachedCount(state) > 0 && inv.actions > 0 && groupClues(state, loc.id) >= atLeastOne(groupAt(state, loc.id).length) * 2) opts.push('banish');
    if (inv.actions > 0 && loc.clues <= 0 && (inv.threats || []).some((t) => t.type === 'laidBusiness' && t.location === loc.id)) opts.push('business');
    return opts;
  }

  function useLocationMenu(state, inv) {
    const opts = locationMenu(state, inv);
    if (!opts.length) return { ok: false, msg: '这里现在没有可用的安魂行动' };
    const labels = {
      move: '快速：移动 1 个敌人向吉姆靠近（小号或 1/人线索）',
      flip: '快速：翻面本地点（1/人线索，每地点每轮一次）',
      banish: '行动：花 2/人线索，谈判驱散 1 个灵体',
      business: '行动：让此地的未竟之事安息（意志 4）'
    };
    state.pendingChoice = {
      id: 'laidLocMenu', kind: 'laidLocMenu', inv: inv.id, invName: inv.name,
      q: '选择本地点要执行的安魂行动。行动点只在“驱散”与“未竟之事”中扣除。',
      options: opts.map((k) => ({ key: k, label: labels[k] }))
    };
    return { ok: true, state: state };
  }

  function chooseLocationMenu(state, inv, key) {
    if (key === 'move') return payMove(state, inv);
    if (key === 'flip') return startFlip(state, inv);
    if (key === 'banish') {
      if (inv.actions < 1) return { ok: false, msg: '需要 1 个行动' };
      const need = atLeastOne(groupAt(state, inv.location).length) * 2;
      if (!spendGroupClues(state, inv.location, 2)) return { ok: false, msg: '需要团队共 ' + need + ' 个线索' };
      inv.actions -= 1;
      return banishSpirit(state, inv);
    }
    if (key === 'business') {
      if (inv.actions < 1) return { ok: false, msg: '需要 1 个行动' };
      const threat = dropBusiness(state, inv);
      if (!threat) return { ok: false, msg: '这里没有未竟之事' };
      return resolveBusiness(state, inv, threat);
    }
    return { ok: false, msg: '无效的选择' };
  }

  function addSetupLoc(state, id) {
    const loc = state.locations[id];
    if (!loc) return;
    loc.inPlay = true;
    loc.revealed = true;
  }

  function setup(state, ctx) {
    const rng = (ctx && ctx.rng) || state.rng || Math.random;
    const pick = (arr) => arr[Math.floor(rng() * arr.length)];
    const gallows = pick(['05169', '05170']);
    const graves = pick(['05171', '05172']);
    const crypt = pick(['05173', '05174']);
    const attic = '05175';
    [START, '05167', '05168', gallows, graves, crypt, attic].forEach((id) => addSetupLoc(state, id));
    Object.keys(state.locations).forEach((id) => {
      const loc = state.locations[id];
      if (!loc) return;
      if (loc.inPlay === false) { loc.revealed = false; loc.clues = 0; }
      if (!loc.inPlay) return;
      const need = atLeastOne((state.players || []).length);
      if ((Number(loc.clues) || 0) <= 0) loc.clues = need;
      loc.clues0 = loc.clues;
      loc.links = (loc.links || []).filter((x) => state.locations[x] && state.locations[x].inPlay !== false);
    });
    log(state, '地点：绞刑者溪、闹鬼的田野、废弃礼拜堂、' + state.locations[gallows].name
      + '、' + state.locations[graves].name + '、' + state.locations[crypt].name + '、礼拜堂阁楼。');
    (state.players || []).forEach((p) => { p.location = START; p.clues = 0; });

    const j = H.spawnEnemy(state, JEAN, START);
    if (j) {
      j.face = 'front';
      j.cardId = '90057a';
      j.name = '尚·德弗罗';
      j.subname = '迷途的提琴手';
      j.fight = 3; j.evade = 3; j.health = 3; j.maxHealth = 3;
      j.damage = 1; j.horror = 0;
      j.aloof = true; j.hunter = false; j.patrol = true;
      j.patrolTarget = function (s) {
        const targets = Object.keys(s.laidBeneath || {}).filter((id) => (s.laidBeneath[id] || []).length);
        return targets.length ? targets : [];
      };
      j.actionAbility = {
        type: 'parleyFree', clues: 0, cost: 1,
        label: '谈判：抽走地点下的灵体并唤出未竟之事',
        canUse: function (s) {
          return (s.laidBeneath && s.laidBeneath[j.location] || []).length > 0;
        },
        disabledText: '尚·德弗罗的地点下没有面朝下的灵体。'
      };
    }

    state.laidBeneath = {};
    [gallows, graves, crypt, attic].forEach((id) => {
      state.laidBeneath[id] = [{ id: RAVENOUS, name: '贪食之灵' }];
    });
    log(state, '4 张面朝下的贪食之灵置于绞刑架、异端者之墓、礼拜堂地下室与礼拜堂阁楼下。');

    ensureSpiritDeck(state);
    state.laidBeyond = state.laidBeyond || { spirits: [] };
    state.laidSpiritDiscard = [];
    state.laidAtticCards = [];
    state.laidSpiritualDisturbance = 0;
    state.laidFlipRound = {};
    ensureJimAssets(state);
    if (state.inv && state.inv.id === JIM) jimTurnStart(state);

    state.encounters = state.encounter.deck.slice();
    const spectral = [];
    const standard = [];
    state.encounter.deck.forEach((c) => {
      if (/幽灵|灵怪|Spectral|Geist/.test(String(c.traits || ''))) spectral.push(c);
      else standard.push(c);
    });
    state.encounter.deck = shuffleLocal(standard, rng);
    state.spectralEncounter = {
      deck: shuffleLocal(spectral, rng),
      discard: []
    };
    log(state, '遭遇牌分为基础牌库（' + state.encounter.deck.length + '）与幽灵牌库（'
      + state.spectralEncounter.deck.length + '）；位于幽灵地点时抽取幽灵牌库。');
    state.laidStarted = true;
  }

  function encounterEffect(state, card, rng, inv) {
    if (card.effect === 'laidPunishment') {
      inv.threats = inv.threats || [];
      inv.threats.push({ id: 'laidHex' + state.round, name: '惩罚', type: 'hex', traits: '妖术', text: '强制：回合结束时检定意志(3)，失败受 1 恐惧。', source: 'laidEncounter' });
      log(state, '惩罚置入' + inv.name + '的威胁区域。');
    } else if (card.effect === 'laidOmen') {
      const pool = state.spectralEncounter;
      if (pool && pool.deck && pool.deck.length) {
        const top = pool.deck.pop();
        (pool.discard = pool.discard || []).push(top);
        log(state, '凶兆：从幽灵遭遇牌库抽取「' + top.name + '」。');
        H.resolveEncounterCard && H.resolveEncounterCard(state, top, rng, inv);
      } else {
        H.runTestThen(state, 'will', 3, rng, { inv: inv }, (success) => {
          if (!success) { H.takeHorror(state, inv, 1); state.agenda.doom += 1; }
          return { ok: true, state: state };
        });
      }
    } else if (card.effect === 'laidGraveLight') {
      if (state.encounterCurrentFrom === 'standard') {
        state.spectralEncounter.deck.push(card);
        log(state, '长明灯从基础牌库抽出：放入幽灵牌库并涌动。');
        H.drawEncounter && H.drawEncounter(state, rng, inv, {});
      } else {
        H.takeDamage(state, inv, 2);
        log(state, '长明灯：' + inv.name + '受 2 点伤害。');
      }
    } else if (card.effect === 'laidEvilPast') {
      if (!(inv.threats || []).some((t) => t.name === '邪恶往昔')) {
        inv.threats = inv.threats || [];
        inv.threats.push({ id: 'laidHex' + state.round, name: '邪恶往昔', type: 'hex', traits: '诅咒', text: '强制：回合结束时检定意志(4)，失败受 1 恐惧。', source: 'laidEncounter' });
        log(state, '邪恶往昔置入' + inv.name + '的威胁区域。');
      } else {
        H.takeHorror(state, inv, 1);
      }
    } else if (card.effect === 'laidBurden') {
      const ub = (inv.threats || []).filter((t) => t.type === 'laidBusiness');
      if (!ub.length) {
        log(state, '往昔重担：威胁区没有未了之事，获得涌动。');
        H.drawEncounter && H.drawEncounter(state, rng, inv, {});
      } else {
        H.takeHorror(state, inv, 1);
        log(state, '往昔重担触发「' + ub[0].subname + '」的未竟之事：' + inv.name + '受 1 点恐惧。');
      }
    } else if (card.effect === 'laidBane') {
      const ub = (inv.threats || []).filter((t) => t.type === 'laidBusiness');
      if (ub.length) {
        inv.threats.splice(inv.threats.indexOf(ub[0]), 1);
        log(state, '祸害生者：弃掉未竟之事「' + ub[0].subname + '」。');
      } else {
        H.drawEncounter && H.drawEncounter(state, rng, inv, {});
      }
    } else if (card.effect === 'laidFool') {
      if ((inv.hand || []).length) {
        const ix = Math.floor((rng || Math.random)() * inv.hand.length);
        const id = inv.hand.splice(ix, 1)[0];
        (inv.discard = inv.discard || []).push(id);
        log(state, '愚人的命运：' + inv.name + '随机弃掉 1 张手牌。');
      } else {
        H.takeHorror(state, inv, 1);
        H.drawEncounter && H.drawEncounter(state, rng, inv, {});
      }
    }
  }

  const SCENARIO = {
    id: 'oa_90054',
    name: '安魂镇息',
    subtitle: 'Laid to Rest',
    chapter: '平行调查员挑战',
    fidelity: 'manual',
    fixedInvestigators: [JIM],
    start: START,
    map: Object.keys(MAP).map((id) => id + ':' + MAP[id].x + ',' + MAP[id].y).join(';'),
    intro: '“绞刑者溪的亡灵没有安息。尚·德弗罗的琴声把他们从彼岸唤了出来。”',
    winText: '你把未竟之事一件件送入了安息。',
    loseText: '亡灵吞没了绞刑者溪。',
    onAllDefeated: function (state) {
      if (state.pendingResolution) return;
      state.pendingResolution = {
        id: 'laid-all-defeated',
        title: 'R2 · 灵能风暴',
        text: '调查员全部倒下，尚·德弗罗的琴声吞没了绞刑者溪。',
        choices: ['R2']
      };
      log(state, '调查员全部倒下：进入 R2。');
    },
    cluesPerInvestigator: false,
    chaosBag: ['+1', '0', '0', '-1', '-1', '-2', '-2', '-3', '-4',
      'skull', 'skull', 'cultist', 'tablet', 'elder_thing', 'auto', 'elder'],
    tokenLabels: { elder_thing: '旧日支配者', elder: '古神印记' },
    useSpectralEncounter: true,
    canResign: true,
    resignAt: [START],
    resignResolution: 'R2',
    locations: LOCS,
    encounters: ENCOUNTERS,
    act: [{
      cardId: '90056',
      label: '第一幕：安魂镇息',
      clues: 0,
      manualAdvance: false,
      manualAdvanceText: '把 4 张未竟之事放入胜利区后才能推进。',
      resolutionByFlag: { laidObjective: 'R1', laidActByJean: 'R2' },
      resolution: 'R2',
      resolutionTitle: '第一幕结束',
      autoAdvance: {
        custom: function (state) {
          if (countBusiness(state) < 4) return false;
          state.flags = state.flags || {};
          state.flags.laidObjective = true;
          log(state, '4 张未竟之事已放入胜利区。');
          return true;
        }
      }
    }],
    agenda: [
      { cardId: '90055', label: '议程 1a：聚集的迷雾', doom: 4 },
      { cardId: '90055b', label: '议程 1b：夜渐深…', doom: 4, terminal: true }
    ],
    resolutions: {
      R1: {
        result: 'win',
        text: 'R1 · 最后一曲：未竟之事全部安息，尚·德弗罗的琴声终于停下。',
        apply: function (state) {
          (state.enemies || []).filter((e) => e.key === RAVENOUS && e.health > 0).forEach((e) => {
            e.health = 0;
            addVictory(state, {
              uid: 'laidRavenous-' + e.id, id: RAVENOUS, name: e.name,
              victory: 1, source: 'enemy'
            });
            log(state, '贪食之灵被放入胜利区。');
          });
          const xp = (state.victoryDisplay || []).reduce((n, v) => n + (Number(v.victory) || 0), 0);
          state.laidFinalXp = xp;
          state.xpAwardOverride = (Number(state.xpAwardOverride) || 0) + xp;
          state.flags = state.flags || {};
          state.flags.laidR1 = true;
          state.flags.laidJimMayUpgradeTrumpet = true;
          state.flags.laidJimMayDowngradeFinalRhapsody = true;
          log(state, 'R1：胜利区合计 ' + xp + ' 点胜利；吉姆可以升级小号，或降级《终章》。');
        }
      },
      R2: {
        result: 'lose',
        text: 'R2 · 灵能风暴：尚·德弗罗的琴声化作灵能风暴，绞刑者溪的亡灵四散而去。',
        apply: function (state) {
          const p = jim(state);
          const xp = (state.victoryDisplay || []).reduce((n, v) => n + (Number(v.victory) || 0), 0);
          state.laidFinalXp = xp;
          state.xpAwardOverride = (Number(state.xpAwardOverride) || 0) + xp;
          if (state.flags && state.flags.laidAgendaCollapsed) {
            log(state, 'R2：灵异扰动已经结算，不再重复施加创伤。');
            return;
          }
          if (p) {
            const remaining = attachedCount(state);
            const n = Math.max(1, remaining);
            p.trauma.mental += n;
            log(state, p.name + ' 承受 ' + n + ' 点精神创伤（彼岸仍剩 ' + remaining + ' 个异端）。');
          }
          living(state).forEach((q) => {
            if (q.id === (p && p.id)) return;
            q.defeated = true;
            q.defeatReason = '灵能风暴';
            q.trauma.mental += 1;
          });
          state.flags = state.flags || {};
          state.flags.laidR2 = true;
          state.flags.laidJimMustUpgradeFinalRhapsody = true;
          log(state, 'R2：吉姆必须升级《终章》，或降级小号。');
        }
      }
    },
    setup: setup,
    tokenRules: {
      skull: function (state) { return -(1 + countBusiness(state)); },
      cultist: function (state) { return -Math.max(0, attachedCount(state)); },
      tablet: function (state) { return -Math.max(0, countSpectral(state)); },
      elder_thing: function () { return -2; }
    },
    hooks: {
      setup: setup,
      turnStart: function (state, ctx) {
        const p = (ctx && ctx.inv) || state.inv;
        if (!p || p.id !== JIM) return;
        jimTurnStart(state);
        if (state.laidBeyond && state.laidBeyond.spirits.length) {
          const b = p.assetInstances && p.assetInstances.find((a) => String(a.id) === '90050');
          if (b) b.laidBeyondCount = state.laidBeyond.spirits.length;
        }
      },
      enemyPhaseStart: function (state) {
        const j = jean(state);
        if (!j) return;
        const ravens = (state.enemies || []).filter((e) => e.key === RAVENOUS && e.health > 0
          && e.location === j.location && !e.exhausted);
        if (!ravens.length) return;
        const n = ravens.length;
        j.health = Math.max(0, (Number(j.health) || 0) - n);
        log(state, '议程 1a：' + n + ' 个贪食之灵在' + state.locations[j.location].name
          + '，尚·德弗罗受 ' + n + ' 点伤害。');
        if (j.health <= 0) defeatJean(state, j);
      },
      enemySpawned: function (state, ctx) {
        if (ctx && ctx.enemy && ctx.enemy.key === RAVENOUS) enterRavenous(state, ctx.enemy);
      },
      enemyMoved: function (state, ctx) {
        if (ctx && ctx.enemy && ctx.enemy.key === RAVENOUS) enterRavenous(state, ctx.enemy);
      },
      enemyBonus: null,
      enemyWouldBeDefeated: function (state, ctx) {
        const e = ctx && ctx.enemy;
        if (!e || e.key !== JEAN) return;
        if (!e.face || e.face === 'front') {
          ctx.prevented = true;
          flipJeanBack(state, e);
        } else {
          e.defeatHealsFully = false;
        }
      },
      enemyDefeated: function (state, ctx) {
        const e = ctx && ctx.enemy;
        if (!e) return;
        if (e.key === JEAN) {
          defeatJean(state, e);
          return;
        }
        if (e.key === RAVENOUS) {
          addVictory(state, { uid: 'laidRavenous-' + e.id, id: RAVENOUS, name: e.name, victory: 1, source: 'enemy' });
        }
      },
      investigatorDefeated: function (state, ctx) {
        if (!ctx || !ctx.inv || ctx.inv.id !== JIM) return;
        if (state.flags && state.flags.laidAgendaCollapsed) return;
        forceActR2(state, ctx.inv.name + ' 被击败：推进第一幕，进入 R2。');
      },
      parleyClue: function (state, ctx) {
        const e = ctx && ctx.enemy;
        const inv = ctx && ctx.inv;
        if (!e || !inv) return;
        if (e.key !== JEAN) return;
        if (!e.face || e.face === 'front') {
          const beneath = ((state.laidBeneath || {})[e.location] || []).length;
          if (!beneath) { log(state, '尚·德弗罗的地点下没有面朝下的灵体。'); return; }
          const b = drawBeneath(state, e.location);
          if (b) {
            const raven = H.spawnEnemy(state, RAVENOUS, e.location);
            if (raven) log(state, '从' + state.locations[e.location].name + '下抽出贪食之灵。');
          }
          const spirits = (state.laidBeyond || {}).spirits || [];
          if (!spirits.length) { log(state, '彼岸没有可供唤出的异端。'); return; }
          if (spirits.length === 1) {
            const s = spirits.shift();
            createBusiness(state, inv, s);
          } else {
            state.pendingChoice = {
              id: 'laidJeanSpirit', kind: 'laidJeanSpirit', inv: inv.id, invName: inv.name,
              q: '选择 1 个附属于彼岸的灵体，让尚·德弗罗把它唤出。',
              options: spirits.map((s, i) => ({ key: String(i), label: s.name + '（' + s.id + '）' }))
            };
          }
        } else {
          const diff = 3 + countBusiness(state);
          H.runTestThen(state, 'will', diff, state.rng, { inv: inv }, (success) => {
            if (success) {
              e.health = Math.max(1, Number(e.maxHealth) || 3);
              flipJeanFront(state, e);
            } else {
              H.takeHorror(state, inv, 1);
              log(state, '谈判失败：' + inv.name + '受 1 点恐惧。');
            }
            return { ok: true, state: state };
          });
        }
      },
      investigate: function (state, ctx) {
        if (!ctx || ctx.success) return;
        const loc = ctx.location;
        if (!loc || !loc.spectral) return;
        resolveHaunted(state, ctx.inv, loc);
      },
      cardDrawn: function (state, ctx) {
        if (!state.laidStarted || !ctx || !ctx.inv) return;
        const inv = ctx.inv;
        if (inv.location !== '05175') return;
        const id = String(ctx.cardId || ctx.id || '');
        const c = CARDS[id] || {};
        if (!id || /弱点/.test(String(c.subtype || '')) || /weakness/i.test(String(c.subtype || ''))) return;
        const ix = (inv.hand || []).indexOf(id);
        if (ix < 0) return;
        inv.hand.splice(ix, 1);
        state.laidAtticCards = state.laidAtticCards || [];
        state.laidAtticCards.push({ id, ownerId: inv.id });
        log(state, inv.name + ' 在礼拜堂阁楼抽到「' + (c.name || id) + '」，将它面朝下置于阁楼。');
      },
      roundEnd: function (state) {
        (state.players || []).forEach((p) => {
          if (p.laidChapelRound && state.round > p.laidChapelRound) p.laidChapelRound = 0;
          if (p.laidWillOneUntilRound && state.round > p.laidWillOneUntilRound) {
            p.willPenalty = Math.max(0, Number(p.laidWillSaved) || 0);
            p.laidWillSaved = 0;
            p.laidWillOneUntilRound = 0;
            log(state, p.name + ' 的意志值恢复正常。');
          }
        });
      },
      choiceResolved: function (state, ctx) {
        if (!ctx) return;
        const id = ctx.id || (state.pendingChoice && state.pendingChoice.id);
        if (!id) return;
        const old = state.pendingChoice || {};
        const inv = (state.players || []).find((x) => x.id === (ctx.invId || old.inv)) || state.inv;
        if (id === 'laidLocMenu') {
          state.pendingChoice = null;
          chooseLocationMenu(state, inv, String(ctx.choice));
        } else if (id === 'laidPayMove') {
          state.pendingChoice = null;
          const jp = jim(state);
          if (String(ctx.choice) === 'trumpet') {
            const a = jp && (jp.assetInstances || []).find((x) => (String(x.id) === '90050' || String(x.cardId) === '90050') && !x.exhausted);
            if (!a) { log(state, '吉姆的小号已经横置。'); return; }
            a.exhausted = true;
            log(state, '横置吉姆的小号，发动第一幕快速能力。');
          } else if (!spendGroupClues(state, inv.location, 1)) {
            log(state, '团队线索不足，无法支付移动费用。');
            return;
          }
          startMoveEnemyChoice(state, inv);
        } else if (id === 'laidMoveTarget') {
          state.pendingChoice = null;
          const e = (state.enemies || []).find((x) => String(x.id) === String(ctx.choice) && x.health > 0);
          const j = jim(state);
          if (e && j) {
            const stepInfo = H.nextStepToward(state, e.location, j.location);
            const step = stepInfo && (typeof stepInfo === 'string' ? stepInfo : stepInfo.step);
            if (step) {
              H.enterEnemyLocation(state, e, step);
              log(state, e.name + '被第一幕快速能力移动至' + state.locations[step].name + '。');
            } else if (e.location === j.location) {
              log(state, e.name + '已经在吉姆所在地点。');
            } else log(state, '没有通往吉姆的路径。');
          }
        } else if (id === 'laidJeanSpirit') {
          state.pendingChoice = null;
          const s = ((state.laidBeyond || {}).spirits || [])[Number(ctx.choice)];
          if (s) {
            state.laidBeyond.spirits.splice(Number(ctx.choice), 1);
            createBusiness(state, inv, s);
          }
        } else if (id === 'laidBanishSpirit') {
          state.pendingChoice = null;
          const s = ((state.laidBeyond || {}).spirits || [])[Number(ctx.choice)];
          if (s) {
            state.laidBeyond.spirits.splice(Number(ctx.choice), 1);
            pushCardBottom(state, s.id);
            ensureSpiritDeck(state);
            const top = state.laidSpiritDeck.pop();
            if (top) discardSpirit(state, top);
            log(state, '驱散了「' + s.name + '」；灵体牌堆顶「' + spiritName(top) + '」被弃掉。');
          }
        }
      },
      agendaAdvanced: function (state, ctx) {
        if (!ctx || ctx.stage !== 2) return;
        agendaBack(state);
      }
    },
    locationAbilitiesFor: function (state, loc, inv) {
      if (!loc || !inv) return [];
      return [{
        label: '安魂行动 · 本地点（快速/行动）',
        cost: 0,
        can: function () { return locationMenu(state, inv).length ? null : '这里没有可用的安魂行动'; },
        use: function () { return useLocationMenu(state, inv); }
      }];
    },
    statusFor: function (state) {
      const out = [];
      out.push('未竟之事 ' + countBusiness(state) + '/4');
      out.push('灵异扰动 ' + (Number(state.laidSpiritualDisturbance) || 0) + '/4');
      out.push('彼岸 ' + attachedCount(state) + ' 灵体 · 灵体牌堆 ' + ((state.laidSpiritDeck || []).length));
      const j = jean(state);
      if (j) out.push('尚·德弗罗：' + (j.face === 'back' ? '吟游诗人' : '迷途提琴手') + ' ' + j.health + '/' + j.maxHealth);
      out.push('幽灵地点 ' + countSpectral(state) + ' · 地点下灵体 '
        + Object.keys(state.laidBeneath || {}).reduce((n, k) => n + (state.laidBeneath[k] || []).length, 0));
      return out;
    },
    actProgress: function (state) {
      return { label: '未竟之事 ' + countBusiness(state) + '/4 · 灵异扰动 '
        + (Number(state.laidSpiritualDisturbance) || 0) + '/4', value: countBusiness(state), max: 4 };
    },
    how: '使用平行吉姆（The Beyond + 灵体牌库）。四地点随机版本；尚·德弗罗在绞刑者溪，4 个贪食之灵面朝下置于地点下。'
  };

  /* 敌人。 */
  const ENEMIES = {
    laidJean: {
      name: '尚·德弗罗', subname: '迷途的提琴手', fight: 3, evade: 3, health: 3,
      damage: 1, horror: 0, aloof: true, elite: true, victory: 0,
      defeatHealsFully: true,
      traits: '类人. 精英. 独特.', text: '不能被交战。猎手。'
    },
    laidRavenous: {
      name: '贪食之灵', fight: 4, evade: 3, health: 4, healthBonusPerInvestigator: 2,
      damage: 1, horror: 1, aloof: true, patrol: true, retaliate: true, elite: true,
      victory: 1, traits: '怪物. 灵怪. 精英.',
      text: '警戒。猎手。报复。进入地点时翻至幽灵面并结算闹鬼。'
    },
    laidShade: {
      name: '复仇之影', fight: 4, evade: 2, health: 3, damage: 1, horror: 1,
      victory: 1, traits: '怪物. 灵怪. 独特.',
      text: '若你未能击败或闪避它，它攻击你。'
    },
    laidWitch: {
      name: '复仇女巫', fight: 3, evade: 3, health: 4, damage: 1, horror: 1,
      hunter: true, alert: true, victory: 1, traits: '类人. 女巫.',
      text: '生成：绞刑架或异端者之墓。警戒。猎手。'
    },
    laidGeist: {
      name: '恶毒邪灵', fight: 4, evade: 2, health: 4, damage: 1, horror: 2,
      hunter: true, victory: 1, traits: '怪物. 灵怪. 幽灵.',
      text: '位于幽灵地点时获得猎手。'
    },
    laidReanimated: {
      name: '复生死者', fight: 1, evade: 1, health: 1, damage: 1, horror: 1,
      victory: 0, traits: '怪物. 亡灵.'
    }
  };

  E.registerContent({
    investigators: [{
      id: JIM,
      name: '吉姆·卡尔弗',
      role: '爵士乐手（平行）',
      subname: '平行调查员',
      color: '#6b4fa0',
      faction: 'mystic',
      stats: { will: 4, int: 3, combat: 3, agi: 2 },
      health: 7, sanity: 8,
      elderSignBonus: 1,
      allySlots: 1,
      abilityText: '古神印记：+1。彼岸与灵体牌库见剧本设置。',
      deck: [
        '10084', '10084', '10085', '10085', '10091', '10091', '10092', '10092',
        '10093', '10093', '10094', '10094', '10095', '12058', '12058', '12059',
        '12059', '12060', '12061', '12061', '12062', '12062', '12063', '12066',
        '12067', '01017', '01019', '01020', '01031', '01034'
      ]
    }],
    enemies: ENEMIES,
    locations: LOCS,
    tokenLabels: { elder_thing: '旧日支配者', elder: '古神印记' },
    scenarios: { oa_90054: SCENARIO }
  });

  /* 遭遇效果注册。 */
  if (E.registerEncounterEffect) {
    E.registerEncounterEffect('laidPunishment', function (state, card) {
      const inv = state.inv;
      inv.threats = inv.threats || [];
      inv.threats.push({ id: 'laidHex' + state.round, name: '惩罚', type: 'hex', traits: '妖术', text: '回合结束：意志(3)，失败受 1 恐惧。', source: 'laidEncounter' });
      log(state, '惩罚置入' + inv.name + '的威胁区域。');
    });
    E.registerEncounterEffect('laidOmen', function (state, card, rng) {
      const inv = state.inv;
      const pool = state.spectralEncounter;
      if (pool && pool.deck && pool.deck.length) {
        const top = pool.deck.pop();
        (pool.discard = pool.discard || []).push(top);
        log(state, '凶兆：从幽灵遭遇牌库抽取「' + top.name + '」。');
        if (H.resolveEncounterCard) H.resolveEncounterCard(state, top, rng, inv);
      } else {
        H.runTestThen(state, 'will', 3, rng, { inv: inv }, function (success) {
          if (!success) { H.takeHorror(state, inv, 1); state.agenda.doom += 1; }
          return { ok: true, state: state };
        });
      }
    });
    E.registerEncounterEffect('laidGraveLight', function (state, card, rng) {
      const inv = state.inv;
      if (state.encounterCurrentFrom === 'standard') {
        state.spectralEncounter.deck.push(card);
        log(state, '长明灯从基础牌库抽出：放入幽灵牌库并涌动。');
        if (H.drawEncounter) H.drawEncounter(state, rng, inv, {});
      } else {
        H.takeDamage(state, inv, 2);
        log(state, '长明灯：' + inv.name + '受 2 点伤害。');
      }
    });
    E.registerEncounterEffect('laidEvilPast', function (state) {
      const inv = state.inv;
      if (!(inv.threats || []).some((t) => t.name === '邪恶往昔')) {
        inv.threats = inv.threats || [];
        inv.threats.push({ id: 'laidHex' + state.round, name: '邪恶往昔', type: 'hex', traits: '诅咒', text: '回合结束：意志(4)，失败受 1 恐惧。', source: 'laidEncounter' });
        log(state, '邪恶往昔置入' + inv.name + '的威胁区域。');
      } else H.takeHorror(state, inv, 1);
    });
    E.registerEncounterEffect('laidBurden', function (state, card, rng) {
      const inv = state.inv;
      const ub = (inv.threats || []).filter((t) => t.type === 'laidBusiness');
      if (!ub.length) {
        log(state, '往昔重担：威胁区没有未了之事，获得涌动。');
        if (H.drawEncounter) H.drawEncounter(state, rng, inv, {});
      } else {
        H.takeHorror(state, inv, 1);
        log(state, '往昔重担触发「' + ub[0].subname + '」：' + inv.name + '受 1 点恐惧。');
      }
    });
    E.registerEncounterEffect('laidBane', function (state, card, rng) {
      const inv = state.inv;
      const ub = (inv.threats || []).filter((t) => t.type === 'laidBusiness');
      if (ub.length) {
        inv.threats.splice(inv.threats.indexOf(ub[0]), 1);
        log(state, '祸害生者：弃掉未竟之事「' + ub[0].subname + '」。');
      } else if (H.drawEncounter) H.drawEncounter(state, rng, inv, {});
    });
    E.registerEncounterEffect('laidFool', function (state, card, rng) {
      const inv = state.inv;
      if ((inv.hand || []).length) {
        const ix = Math.floor((rng || Math.random)() * inv.hand.length);
        const id = inv.hand.splice(ix, 1)[0];
        (inv.discard = inv.discard || []).push(id);
        log(state, '愚人的命运：' + inv.name + '随机弃掉 1 张手牌。');
      } else {
        H.takeHorror(state, inv, 1);
        if (H.drawEncounter) H.drawEncounter(state, rng, inv, {});
      }
    });
  }

  /* 地点被动。 */
  const scBase = E.SCENARIOS.oa_90054;
  scBase.enemyBonus = function (state, e, key) {
    if (e && e.location === '05167' && /灵怪|幽灵|Geist|Spectral/.test(String(e.traits || '')) && key === 'enemyHorrorBonus') return 1;
    return 0;
  };
  scBase.statModifier = function (state, inv, key) {
    if (!inv) return 0;
    let n = 0;
    if (inv.location === '05168' && state.phase === 'mythos') n -= 1;
    if (inv.laidChapelRound && state.round === inv.laidChapelRound) n -= 1;
    return n;
  };
  scBase.shroudModifier = function (state, inv, loc, base) {
    const vid = (loc && (loc.variantId || loc.frontCardId)) || '';
    if (vid === '05169') {
      return Number(base) + (state.enemies || []).filter((e) => e.health > 0 && /女巫/.test(String(e.traits || ''))).length;
    }
    if (vid === '05170') {
      return (state.enemies || []).filter((e) => e.health > 0 && /灵怪|幽灵/.test(String(e.traits || ''))).length;
    }
    if (vid === '05173') {
      return (state.enemies || []).some((e) => e.health > 0 && !e.exhausted) ? Number(base) : Number(base) - 3;
    }
    if (vid === '05174') {
      const hasHex = (state.players || []).some((p) => (p.threats || []).some((t) => t.type === 'hex' || /妖术/.test(String(t.traits || ''))));
      return hasHex ? Number(base) : Number(base) - 3;
    }
    return Number(base);
  };
  scBase.investigateBonus = function (state, inv, loc) {
    const vid = (loc && (loc.variantId || loc.frontCardId)) || '';
    if (vid === '05171') return H.totalStat ? H.totalStat(state, inv, 'will') : (Number(inv.stats.will) || 0);
    if (vid === '05175' || vid === '05176') return (inv.hand || []).length;
    return 0;
  };
  scBase.revealAnotherToken = function (state, token, inv) {
    if (token !== 'elder_thing' || !inv) return false;
    const loc = state.locations[inv.location];
    return !!loc && (state.enemies || []).some((e) => e.health > 0 && e.location === inv.location
      && /灵怪|幽灵|Geist|Spectral/.test(String(e.traits || '')));
  };
  scBase.hooks.cardDrawn = scBase.hooks.cardDrawn || function () {};
  scBase.hooks.roundEnd = scBase.hooks.roundEnd || function () {};
  scBase.hooks.investigate = scBase.hooks.investigate || function () {};
})();
