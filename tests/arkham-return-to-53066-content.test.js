/* 53066 重返时间倒流：官方九地点、七张探索牌库、四组新遭遇与全部新增卡 1:1 专项 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js', 'arkham-official-dunwich.js',
  'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
  'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
  'arkham-official-tde-06168.js', 'arkham-official-tde-06206.js',
  'arkham-official-tde-06247.js', 'arkham-official-tde-06286.js',
  'arkham-official-tde-06333.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js',
  'arkham-official-return-to.js', 'arkham-official-return-to-locations.js',
  'arkham-official-return-to-locations-extra.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const RET = E.SCENARIOS.oa_53066;
const init = () => E.createInitial([], () => 0.1, { scenario: 'oa_53066', investigators: ['detective'] });
const qty = (s, id) => s.encounter.deck.filter((c) => String(c.cardId || c.id || c.key) === String(id)).length;
const allInPlay = (s, ids) => {
  Object.keys(s.locations).forEach((id) => { s.locations[id].inPlay = ids.indexOf(id) >= 0; s.locations[id].revealed = ids.indexOf(id) >= 0; });
};

/* ---------- 设置与遭遇牌库 ---------- */
{
  const s = init();
  ok('开局九张重返地点', Object.keys(s.locations).length === 9
    && !!s.locations.oa_04344_entry && !!s.locations.oa_53066_sealed && !!s.locations.oa_04344_chamber);
  ok('入口在场且已揭示', s.locations.oa_04344_entry.inPlay === true && s.locations.oa_04344_entry.revealed === true);
  ok('其余八张地点全部不在场', ['oa_53066_sealed', 'oa_53066_mosaic', 'oa_53066_tomb', 'oa_53066_throne',
    'oa_53066_snake', 'oa_04344_hall', 'oa_04344_grand', 'oa_04344_chamber'].every((id) => s.locations[id].inPlay === false));
  ok('探索牌库只有七张重返地点', s.explorationDeck.length === 7);
  ok('时代遗物开局在场外', s.storyAssets.some((a) => a.key === 'tfa04344Relic' && a.location === 'setAside'));
  ok('三张坑蝰蛇场外', (s.flags.rt53066PitVipers || []).length === 3);
  ok('四张中毒弱点场外', s.flags.rt53066PoisonedAside === 4);
  ok('setup 显式两条', RET.setup.length === 2);
  ok('遭遇牌库不再含占位组', !RET.encounters.some((c) => /oa_g_53066/.test(String(c.key || c.id))));
  ok('遭遇牌库共 59 张', s.encounter.deck.length === 59, s.encounter.deck.length);
  ok('04078 不在遭遇牌库', qty(s, '04078') === 0);
  ok('04062 不在遭遇牌库', qty(s, '04062') === 0);
  ok('53018 在遭遇牌库 1 张', qty(s, '53018') === 1);
  ok('四组新卡数量', qty(s, 53071) === 3 && qty(s, 53072) === 1 && qty(s, 53073) === 2
    && qty(s, 53074) === 2 && qty(s, 53075) === 3 && qty(s, 53076) === 3
    && qty(s, 53077) === 2 && qty(s, 53078) === 3 && qty(s, 53079) === 1 && qty(s, 53080) === 1,
    [53071, 53072, 53073, 53074, 53075, 53076, 53077, 53078, 53079, 53080].map((id) => qty(s, id)).join('/'));
  ok('四组新卡总 21 张', [53071, 53072, 53073, 53074, 53075, 53076, 53077, 53078, 53079, 53080]
    .reduce((n, id) => n + qty(s, id), 0) === 21);
  ok('保留基础遭遇 37 张', ['04076', '04077', '04079', '04080', '04083', '04084', '04085', '04086', '04087', '04088', '04089', '04092', '04093', '04094', '04101', '01166', '01167']
    .reduce((n, id) => n + qty(s, id), 0) === 37);
  ok('被替换的旧组全部移除', ['04081', '04082', '04090', '04091', '04095', '04096', '04097', '04098', '04099', '04100']
    .every((id) => qty(s, id) === 0));
  ok('旧遭遇 04079/04080 仍保留', qty(s, '04079') === 1 && qty(s, '04080') === 3);
  ok('地点行动索引覆盖重返地点', ['oa_04344_entry', 'oa_53066_sealed', 'oa_53066_mosaic', 'oa_53066_tomb',
    'oa_53066_throne', 'oa_53066_snake', 'oa_04344_hall', 'oa_04344_grand'].every((id) => !!RET.locationAbilities[id]));
}

/* ---------- 九张地点数值/符号 ---------- */
{
  const s = init();
  const cases = [
    ['oa_53066_sealed', '53020', 9, 0], ['oa_53066_mosaic', '53021', 3, 1], ['oa_53066_tomb', '53022', 4, 1],
    ['oa_53066_throne', '53023', 5, 1], ['oa_53066_snake', '53024', 1, 1], ['oa_04344_hall', '53025', 3, 1],
    ['oa_04344_grand', '53026', 2, 1], ['oa_04344_chamber', '53027', 4, 2]
  ];
  ok('九地点卡面数值齐全', cases.every(([id, card, shroud, clues]) => {
    const l = s.locations[id];
    return l && String(l.cardId) === card && Number(l.shroud) === shroud && Number(l.clues) === clues
      && Array.isArray(l.connectionSymbols) && l.symbol;
  }));
  ok('入口 2/1 与撤退能力', s.locations.oa_04344_entry.shroud === 2 && s.locations.oa_04344_entry.clues === 1
    && !!RET.locationAbilitiesFor(s, s.locations.oa_04344_entry, s.inv).find((a) => /撤退/.test(a.label)));
  ok('每张地点都有火把查看能力', Object.keys(s.locations).every((id) =>
    !!RET.locationAbilitiesFor(s, s.locations[id], s.inv).find((a) => /查看探索牌库顶 2 张/.test(a.label))));
}

/* ---------- 53019 火把逐项选择 ---------- */
{
  const s = init();
  s.inv.supplies = { torches: true };
  s.explorationDeck = [{ kind: 'treachery', key: 't1', name: '诡计一' }, { kind: 'enemy', key: 'e1', name: '敌人一' }, { kind: 'location', id: 'keep' }];
  const ab = RET.locationAbilitiesFor(s, s.locations.oa_04344_entry, s.inv).find((a) => /查看探索牌库顶 2 张/.test(a.label));
  ab.use(s, s.inv, s.locations.oa_04344_entry);
  ok('火把查看顶 2 张提供逐项选择', !!s.pendingChoice && s.pendingChoice.id === 'rt53066TorchesPick'
    && s.pendingChoice.options.length === 2);
  const id = s.pendingChoice.id;
  s.pendingChoice = null;
  RET.hooks.choiceResolved(s, { id, choice: '0', invId: s.inv.id });
  ok('火把选择后弃 1、其余放回并混洗', s.explorationDeck.length === 2
    && !s.explorationDeck.some((x) => x.key === 't1') && s.explorationDeck.some((x) => x.key === 'e1'));
}

/* ---------- 53020 封闭通道 ---------- */
{
  const s = init();
  s.inv.supplies = { keyEztli: true };
  const ab = RET.locationAbilitiesFor(s, s.locations.oa_53066_sealed, s.inv).find((a) => /封闭通道/.test(a.label));
  ab.use(s, s.inv, s.locations.oa_53066_sealed);
  ok('埃兹特里之钥找出时间石室并跳第 2 幕', s.locations.oa_04344_chamber.inPlay === true
    && s.act.stage === 2 && s.act.groupAt === 'oa_04344_chamber');
  ok('时间石室入场附属遗物并放 1 毁灭', s.locations.oa_04344_chamber.doom === 1
    && s.storyAssets.some((a) => a.key === 'tfa04344Relic' && a.location === 'oa_04344_chamber'));
}

/* ---------- 53021 水壶 ---------- */
{
  const s = init();
  s.inv.supplies = { water: true };
  s.locations.oa_53066_sealed.inPlay = true; s.locations.oa_53066_sealed.doom = 2;
  s.locations.oa_53066_throne.inPlay = true; s.locations.oa_53066_throne.doom = 1;
  const ab = RET.locationAbilitiesFor(s, s.locations.oa_53066_mosaic, s.inv).find((a) => /水壶/.test(a.label));
  ab.use(s, s.inv, s.locations.oa_53066_mosaic);
  ok('水壶多目标时提供选择', !!s.pendingChoice && s.pendingChoice.id === 'rt53066MosaicTarget');
  const id = s.pendingChoice.id; s.pendingChoice = null;
  RET.hooks.choiceResolved(s, { id, choice: 'oa_53066_sealed', invId: s.inv.id });
  ok('水壶只从所选地点移除 1 毁灭', s.locations.oa_53066_sealed.doom === 1 && s.locations.oa_53066_throne.doom === 1);
}

/* ---------- 53022 绳索 ---------- */
{
  const s = init();
  allInPlay(s, ['oa_53066_tomb', 'oa_53066_throne']);
  s.locations.oa_53066_tomb.links = ['oa_53066_throne'];
  s.locations.oa_53066_throne.links = ['oa_53066_tomb'];
  s.inv.location = 'oa_53066_tomb'; s.inv.supplies = { rope: true };
  const ab = RET.locationAbilitiesFor(s, s.locations.oa_53066_tomb, s.inv).find((a) => /绳索/.test(a.label));
  ab.use(s, s.inv, s.locations.oa_53066_tomb);
  ok('绳索移动到 3 连接内已揭示地点', s.inv.location === 'oa_53066_throne'
    && s.flags.rt53066TombLink.join(',') === 'oa_53066_tomb,oa_53066_throne');
  E.helpers.runScenarioHook(s, 'roundEnd', { round: 1 });
  ok('轮末移除临时连接', s.locations.oa_53066_tomb.links.indexOf('oa_53066_throne') < 0
    && s.locations.oa_53066_throne.links.indexOf('oa_53066_tomb') < 0 && !s.flags.rt53066TombLink);
  ok('53022 地点连接数组仍然有效', Array.isArray(s.locations.oa_53066_tomb.links));
}

/* ---------- 53023 王座室 ---------- */
{
  const s = init();
  allInPlay(s, ['oa_53066_throne']);
  s.locations.oa_53066_throne.doom = 2;
  E.helpers.runScenarioHook(s, 'roundEnd', { round: 1 });
  ok('王座室有毁灭时进入胜利区并获复仇 1', s.victoryDisplay.some((v) => v.id === '53023' && v.source === 'location')
    && s.vengeance === 1);
  s.locations.oa_53066_throne.doom = 0;
  E.helpers.runScenarioHook(s, 'roundEnd', { round: 2 });
  ok('王座室毁灭清空后退出胜利区', !s.victoryDisplay.some((v) => v.id === '53023' && v.source === 'location')
    && s.vengeance === 0);
}

/* ---------- 53024 蛇坑：消耗场外蝮蛇并给双筒望远镜选择 ---------- */
{
  const s = init();
  allInPlay(s, ['oa_53066_throne', 'oa_53066_snake']);
  s.inv.location = 'oa_53066_throne'; s.inv.supplies = { binoculars: true };
  s.explorationDeck = [{ kind: 'location', id: 'oa_53066_snake' }];
  s.encounter.deck = [{ key: '04092' }];
  E.act(s, { type: 'explore' });
  ok('蛇坑生成场外坑蝰蛇并从池中消耗', s.enemies.some((e) => e.cardId === '04078')
    && (s.flags.rt53066PitVipers || []).length === 2);
  ok('双筒望远镜给出不移动选择', !!s.pendingChoice && s.pendingChoice.id === 'rt53066SnakeStay');
  const id = s.pendingChoice.id; s.pendingChoice = null;
  RET.hooks.choiceResolved(s, { id, choice: 'stay', invId: s.inv.id });
  ok('选择留下后回到王座室', s.inv.location === 'oa_53066_throne');
}

/* ---------- 53025 古代石厅 ---------- */
{
  const s = init();
  allInPlay(s, ['oa_04344_hall']);
  E.helpers.runScenarioHook(s, 'enterLocation', { location: s.locations.oa_04344_hall });
  ok('古代石厅入场每调查员 1 毁灭', s.locations.oa_04344_hall.doom === 1);
  const ab = RET.locationAbilitiesFor(s, s.locations.oa_04344_hall, s.inv).find((a) => /翻 1 个毁灭为线索/.test(a.label));
  ab.use(s, s.inv, s.locations.oa_04344_hall);
  ok('石厅行动把 1 毁灭翻成 1 线索', s.locations.oa_04344_hall.doom === 0 && s.locations.oa_04344_hall.clues === 2);
}

/* ---------- 53026 大礼堂 ---------- */
{
  const s = init();
  allInPlay(s, ['oa_04344_grand']);
  s.locations.oa_04344_grand.clues = 0;
  s.inv.supplies = { map: true };
  E.helpers.runScenarioHook(s, 'roundEnd', { round: 1 });
  ok('大礼堂入场后自带复仇 1', s.victoryDisplay.some((v) => v.id === '53026') && s.vengeance === 1);
  const ab = RET.locationAbilitiesFor(s, s.locations.oa_04344_grand, s.inv).find((a) => /地图/.test(a.label));
  ab.use(s, s.inv, s.locations.oa_04344_grand);
  ok('地图把复仇 1 换成胜利 1', s.vengeance === 0 && s.victoryDisplay.some((v) => v.id === '53026v' && v.victory === 1));
}

/* ---------- 53027 时间石室 ---------- */
{
  const s = init();
  allInPlay(s, ['oa_04344_chamber']);
  E.helpers.runScenarioHook(s, 'enterLocation', { location: s.locations.oa_04344_chamber });
  ok('时间石室入场附属时代遗物并放 1 毁灭', s.locations.oa_04344_chamber.doom === 1
    && s.storyAssets.some((a) => a.key === 'tfa04344Relic' && a.location === 'oa_04344_chamber'));
}

/* ---------- 53071 / 53072 ---------- */
{
  const s = init();
  allInPlay(s, ['oa_53066_mosaic', 'oa_53066_tomb']);
  E.helpers.spawnEnemy(s, 'tfa53071', 'oa_53066_mosaic');
  E.helpers.spawnEnemy(s, 'tfa53071', 'oa_53066_mosaic');
  E.helpers.spawnEnemy(s, 'tfa53071', 'oa_53066_tomb');
  E.helpers.resolveEncounterCard(s, { key: '53071', cardId: '53071', enemy: 'tfa53071', spawnAt: 'mostCultists' }, () => 0.1, s.inv);
  const cults = s.enemies.filter((e) => e.location === 'oa_53066_mosaic' && e.cardId === '53071');
  ok('53071 生成在教徒最多地点', cults.length === 3, cults.length);
  ok('53071 入场后同地点其他教徒各得 1 毁灭', cults.some((e) => e.doom === 1));
  const mind = E.helpers.spawnEnemy(s, 'tfa53072', 'oa_53066_tomb');
  ok('53072 基础数值 1/4/3、2/0、反击', mind.fight === 1 && mind.evade === 3
    && mind.maxHealth === 4 && mind.damage === 2 && mind.horror === 0 && mind.retaliate === true);
}

/* ---------- 53073 来自另一个时间 ---------- */
{
  const s = init();
  s.encounter = { deck: [{ key: '53071', cardId: '53071', enemy: 'tfa53071', name: '兄弟会侍僧' }, { key: 'x1', name: '非教徒' }], discard: [] };
  const old = E.helpers.runTestThen;
  E.helpers.runTestThen = (state, stat, diff, rng, opts, cb) => cb(false);
  E.helpers.runEncounterEffect('rt53073FromAnotherTime', s, {}, () => 0.1, s.inv);
  E.helpers.runTestThen = old;
  ok('53073 失败无教徒时抽遭遇牌库并混洗', s.encounter.deck.length === 1
    && s.encounter.deck[0].key === 'x1' && s.enemies.some((e) => e.cardId === '53071'));
}

/* ---------- 53074 怨恨的荒野 ---------- */
{
  const s = init();
  allInPlay(s, ['oa_04344_entry', 'oa_53066_tomb', 'oa_04344_grand']);
  s.locations.oa_04344_entry.links = ['oa_53066_tomb', 'oa_04344_grand'];
  s.locations.oa_53066_tomb.links = ['oa_04344_entry'];
  s.locations.oa_04344_grand.links = ['oa_04344_entry'];
  s.inv.location = 'oa_04344_entry'; s.inv.horror = 0;
  E.helpers.runEncounterEffect('rt53074ResentfulWilds', s, {}, () => 0.1, s.inv);
  E.helpers.runEncounterEffect('rt53074ResentfulWilds', s, {}, () => 0.1, s.inv);
  ok('53074 每张受到 1 恐惧并附属到最近地点', s.inv.horror === 2
    && (s.flags.rt53074Copies || []).length === 2);
  ok('53074 两张附属到不同地点', new Set(s.flags.rt53074Copies).size === 2);
  const attached = Object.keys(s.locations).map((id) => s.locations[id]).find((l) =>
    Array.isArray(l.attachments) && l.attachments.some((a) => a.cardId === '53074'));
  E.helpers.runScenarioHook(s, 'explore', { success: true, location: attached, inv: s.inv });
  ok('53074 附属地点成功探索后加入胜利区（复仇 1）', !attached.attachments.some((a) => a.cardId === '53074')
    && s.victoryDisplay.some((v) => v.cardId === '53074') && s.vengeance >= 1);
}

/* ---------- 53075 / 53076 ---------- */
{
  const s = init();
  s.pendingChoice = null;
  s.encounter.deck = [{ key: '04092', name: '不祥之兆' }];
  const before = s.explorationDeck.length;
  E.helpers.runEncounterEffect('rt53075BestLaidPlans', s, {}, () => 0.1, s.inv);
  ok('53075 提供二选一', s.pendingChoice && s.pendingChoice.options.length === 2);
  const id = s.pendingChoice.id; s.pendingChoice = null;
  RET.hooks.choiceResolved(s, { id, choice: 'shuffle', invId: s.inv.id });
  ok('53075 把遭遇牌库顶牌洗入探索牌库', s.explorationDeck.length === before + 1
    && s.explorationDeck.some((x) => x.key === '04092'));
}
{
  const s = init();
  E.CARDS['01001'] = { name: '同名手牌' };
  E.CARDS['01003'] = { name: '普通牌' };
  E.CARDS['01004'] = { name: '普通牌二' };
  E.CARDS['01005'] = { name: '普通牌三' };
  E.CARDS['01006'] = { name: '普通牌四' };
  E.CARDS['01007'] = { name: '弱点', type: 'weakness' };
  const inv = s.inv;
  inv.hand = ['01001', '01008'];
  inv.deck = ['01003', '01004', '01009', '01010', '01005', '01007', '01001'];
  inv.discard = []; inv.actions = 3;
  E.helpers.runEncounterEffect('rt53076MergingTimelines', s, {}, () => 0.1, inv);
  ok('53076 弃顶 5、弃同名手牌并失去 1 行动；只洗回弱点', inv.deck.includes('01007') && !inv.deck.includes('01001')
    && inv.discard.includes('01001') && !inv.discard.includes('01007') && inv.hand.length === 1 && inv.actions === 2);
}

/* ---------- 53077 廷达洛斯首领 ---------- */
{
  const s = init();
  const e = E.helpers.spawnEnemy(s, 'tfa53077', s.inv.location);
  ok('53077 基础数值 4/4/3、1/1、警戒反击', e.fight === 4 && e.evade === 4 && e.maxHealth === 3
    && e.damage === 1 && e.horror === 1 && e.alert === true && e.retaliate === true);
  E.helpers.runScenarioHook(s, 'enemyPhaseEnd', {});
  ok('53077 敌影阶段结束弃掉自身', !s.enemies.includes(e));
}
{
  const s = init();
  const e = E.helpers.spawnEnemy(s, 'tfa53077', s.inv.location);
  s.inv.assets = [{ id: 'a1', card: '01020', name: '支援一' }, { id: 'a2', card: '01021', name: '支援二' }];
  s.pendingChoice = null;
  E.helpers.runScenarioHook(s, 'enemyAttacked', { enemy: e, target: s.inv, damage: 1, horror: 1 });
  ok('53077 多支援时选择洗回哪张', s.pendingChoice && s.pendingChoice.id === 'rt53077Asset');
  const id = s.pendingChoice.id; s.pendingChoice = null;
  RET.hooks.choiceResolved(s, { id, choice: 'a2', invId: s.inv.id });
  ok('53077 只洗回所选支援并弃掉自身', s.inv.assets.length === 1 && s.inv.deck.includes('01021') && !s.enemies.includes(e));
}

/* ---------- 53078 复仇巨蛇 ---------- */
{
  const s = init();
  s.victoryDisplay.push({ id: '53078', cardId: '53078', name: '复仇巨蛇', vengeance: 0, victory: 0 });
  E.helpers.runScenarioHook(s, 'encounterDrawn', { card: { cardId: '53078' }, inv: s.inv });
  ok('53078 抽到后从胜利区移除同名并生成 1 张', s.enemies.filter((e) => e.cardId === '53078').length === 1
    && !s.victoryDisplay.some((v) => String(v.id || v.cardId) === '53078'));
}

/* ---------- 53079 蛇族守卫 ---------- */
{
  const s = init();
  s.vengeance = 3;
  const e = E.helpers.spawnEnemy(s, 'tfa53079', s.inv.location);
  ok('53079 基础 4/5/1、2/0、复仇≥3 失去冷漠获得猎手', e.fight === 4 && e.evade === 1 && e.maxHealth === 5
    && e.damage === 2 && e.horror === 0 && e.aloof === false && e.hunter === true);
  s.vengeance = 0;
  E.helpers.runScenarioHook(s, 'roundEnd', {});
  ok('53079 复仇降到 3 以下恢复冷漠并失去猎手', e.aloof === true && e.hunter === false);
}

/* ---------- 53080 伊格之怒 ---------- */
{
  const s = init();
  const old = E.helpers.runTestThen;
  E.helpers.runTestThen = (state, stat, diff, rng, opts, cb) => cb(false);
  E.helpers.runEncounterEffect('rt53080WrathOfYig', s, {}, () => 0.1, s.inv);
  E.helpers.runTestThen = old;
  ok('53080 失败后 04102 中毒弱点进入威胁区', s.inv.threats.some((t) => t.cardId === '04102')
    && s.inv.poisoned === true && s.flags.rt53066PoisonedAside === 3);
}
{
  const s = init();
  s.inv.poisoned = true; s.flags.rt53066PoisonedAside = 0; s.inv.damage = 0;
  const old = E.helpers.runTestThen;
  E.helpers.runTestThen = (state, stat, diff, rng, opts, cb) => cb(false);
  E.helpers.runEncounterEffect('rt53080WrathOfYig', s, {}, () => 0.1, s.inv);
  E.helpers.runTestThen = old;
  ok('53080 无场外中毒且已中毒时改受 2 伤害', s.inv.damage === 2);
}

/* ---------- 53018 新预示者 ---------- */
{
  const s = init();
  ok('53018 定义 2/10/4、2/2、复仇 5、精英', !!E.ENEMIES.rt53066Harbinger
    && E.ENEMIES.rt53066Harbinger.fight === 2 && E.ENEMIES.rt53066Harbinger.evade === 4
    && E.ENEMIES.rt53066Harbinger.health === 10 && E.ENEMIES.rt53066Harbinger.healthPerInvestigator === true
    && E.ENEMIES.rt53066Harbinger.damage === 2 && E.ENEMIES.rt53066Harbinger.horror === 2
    && E.ENEMIES.rt53066Harbinger.vengeance === 5 && E.ENEMIES.rt53066Harbinger.elite === true);
  const e = E.helpers.spawnEnemy(s, 'tfaHarbinger2', s.inv.location);
  ok('04062 生成时替换为 53018', e.cardId === '53018' && e.maxHealth === 10);
  const mod = { enemy: e, fight: 2, evade: 4 };
  e.health = 5;
  E.helpers.runScenarioHook(s, 'enemyStatModifiers', mod);
  ok('53018 累积每调查员 5 伤害后 +2 战力/-2 闪避', mod.fight === 4 && mod.evade === 2);
  E.helpers.runScenarioHook(s, 'enemyAttackedByInvestigator', { enemy: e, success: true, target: s.inv });
  E.helpers.runScenarioHook(s, 'enemyAttackedByInvestigator', { enemy: e, success: true, target: s.inv });
  ok('53018 成功攻击两次后带伤害场外', !s.enemies.includes(e) && !!s.flags.rt53066HarbingerSetAside);
}

/* ---------- 04092 / 04093 / 04085 / 04101 官方关键词与效果 ---------- */
{
  const s = init();
  ok('04092 险境且使用不祥之兆效果', RET.encounters.some((c) => String(c.cardId || c.id) === '04092' && c.peril === true && c.effect === 'rt53066IllOmen'));
  ok('04093 险境涌动且先祖恐惧', RET.encounters.some((c) => String(c.cardId || c.id) === '04093' && c.peril === true && c.surge === true && c.effect === 'rt53066AncestralFear'));
  ok('04101 涌动', RET.encounters.some((c) => String(c.cardId || c.id) === '04101' && c.surge === true));
  ok('04085 使用伊格的诅咒效果', RET.encounters.some((c) => String(c.cardId || c.id) === '04085' && c.effect === 'rt53066CurseYig'));
  allInPlay(s, ['oa_04344_entry', 'oa_53066_tomb']);
  s.inv.location = 'oa_04344_entry';
  const p2 = { id: 'p2', name: '第二名调查员', location: 'oa_53066_tomb', defeated: false, horror: 0, damage: 0,
    soakAssets: [], assets: [], threats: [], deck: [], discard: [], hand: [] };
  s.players.push(p2);
  E.helpers.runEncounterEffect('rt53066IllOmen', s, {}, () => 0.1, s.inv);
  ok('04092 多地点时逐项选择', s.pendingChoice && s.pendingChoice.id === 'rt53066IllOmenLoc');
  const id = s.pendingChoice.id; s.pendingChoice = null;
  RET.hooks.choiceResolved(s, { id, choice: 'oa_53066_tomb', invId: s.inv.id });
  ok('04092 只让所选地点及其调查员受影响', s.locations.oa_53066_tomb.doom === 1 && p2.horror === 1
    && s.locations.oa_04344_entry.doom === 0 && s.inv.horror === 0);
}
{
  const s = init();
  allInPlay(s, ['oa_04344_entry']);
  s.inv.location = 'oa_04344_entry';
  E.helpers.runEncounterEffect('rt53066AncestralFear', s, {}, () => 0.1, s.inv);
  const id = s.pendingChoice.id; s.pendingChoice = null;
  RET.hooks.choiceResolved(s, { id, choice: 'victory', invId: s.inv.id });
  ok('04093 选择加入胜利区', s.victoryDisplay.some((v) => v.cardId === '04093'));
}
{
  const s = init();
  E.helpers.runEncounterEffect('rt53066CurseYig', s, {}, () => 0.1, s.inv);
  ok('04085 进入威胁区并获得 -1 战斗/-1 生命/蛇族', s.inv.threats.some((t) => t.cardId === '04085')
    && s.inv.combatPenalty === 1 && String(s.inv.traits || '').indexOf('蛇族') >= 0);
}

/* ---------- 成功探索后遭遇顶牌洗入探索牌库 ---------- */
{
  const s = init();
  allInPlay(s, ['oa_04344_entry']);
  s.encounter.deck = [{ key: 'b', name: '第二张' }, { key: 'a', name: '顶牌' }];
  E.helpers.runScenarioHook(s, 'explore', { success: true, location: s.locations.oa_04344_entry, inv: s.inv });
  ok('成功探索后只取遭遇牌库顶牌洗入探索牌库', s.encounter.deck.length === 1
    && s.encounter.deck[0].key === 'b' && s.explorationDeck.some((x) => x.key === 'a'));
}

console.log('\n' + pass + '/' + (pass + fail) + ' 通过');
process.exit(fail ? 1 : 0);
