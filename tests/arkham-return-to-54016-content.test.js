/* 54016 重返暮色庄园失踪事件：八地点、四组替换、54062–54075 与 54028 1:1 专项 */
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
const RET = E.SCENARIOS.oa_54016;
const init = (ids) => E.createInitial([], () => 0.1, { scenario: 'oa_54016', investigators: ids || ['05046'] });
const qty = (s, id) => s.encounter.deck.filter((c) => String(c.cardId || c.id || c.key) === String(id)).length;
const addThreat = (inv, id, name, text) => { inv.threats = inv.threats || []; inv.threats.push({ id: inv.threats.length, cardId: id, name: name, type: 'treachery', text: text || '' }); };
const choice = (s, id, c) => RET.hooks.choiceResolved(s, { id: id, inv: s.players[0], choice: c });

/* ---------- 设置与地图 ---------- */
{
  const s = init();
  ok('开局 15 个地点键', Object.keys(s.locations).length === 15, Object.keys(s.locations).length);
  ok('八张幽灵地点在场', Object.keys(s.locations).filter((id) => s.locations[id].inPlay).length === 8);
  ok('54028 酒窖 5 隐蔽 2 线索', s.locations['54028'].shroud === 5 && s.locations['54028'].clues === 2);
  ok('54028 与维多利亚宴会厅互连', s.locations['54028'].links.indexOf('05079') >= 0
    && s.locations['05079'].links.indexOf('54028') >= 0);
  ok('幽灵看守人在入口大厅', s.enemies.some((e) => e.cardId === '05086' && e.location === '05078'));
  ok('序章仍是 7 张基础房间 + 酒窖', ['05078', '05079', '05080', '05081', '05082', '05083', '05084', '54028']
    .every((id) => s.locations[id].inPlay));
  ok('场外七房间不在场', ['05071', '05072', '05073', '05074', '05075', '05076', '05077'].every((id) => !s.locations[id].inPlay));
  ok('54028 不提供额外免费行动', !RET.locationAbilities || !RET.locationAbilities['54028'] || RET.locationAbilities['54028'].length === 0);
  ok('官方 fidelity 收录 54028', (RET.officialLocationCards || []).some((l) => l.id === '54028' && l.shroud === 5 && l.clues === 2));
}

/* ---------- 遭遇牌库与四组替换 ---------- */
{
  const s = init(['05046']);
  ok('单人加弗瑞拉开局 24 张', s.encounter.deck.length === 24, s.encounter.deck.length);
  ok('54067 共 3 张、设置后剩 2', qty(s, '54067') === 2);
  ok('54066 共 3 张', qty(s, '54066') === 3);
  ok('54068/54069 各 2', qty(s, '54068') === 2 && qty(s, '54069') === 2);
  ok('54074/54075 各 2', qty(s, '54074') === 2 && qty(s, '54075') === 2);
  ok('54072/54073 各 2', qty(s, '54072') === 2 && qty(s, '54073') === 2);
  ok('05087 看守人的攫噬 2 张', qty(s, '05087') === 2);
  ok('05102 黑暗中的低语 2 张', qty(s, '05102') === 2);
  ok('旧四组全部移除', ['05104', '05105', '05106', '05107', '05108', '01167', '01168', '05103']
    .every((id) => qty(s, id) === 0));
  ok('05100/05101 保留在牌库', qty(s, '05100') === 1 && qty(s, '05101') === 2);
  ok('加弗瑞拉威胁区愚人的命运', s.players[0].threats.some((t) => t.cardId === '54067'));
  ok('遭遇组共 25 张', RET.encounters.length === 25, RET.encounters.length);

  const all = init(['05046', '05047', '05048', '05049']);
  ok('四人开局 18 张', all.encounter.deck.length === 18, all.encounter.deck.length);
  ok('四人 set-aside 正确', qty(all, '05100') === 0 && qty(all, '05101') === 1
    && qty(all, '05102') === 1 && qty(all, '54066') === 2 && qty(all, '54067') === 2
    && qty(all, '54073') === 1 && qty(all, '54074') === 1);
  ok('四人各自设置卡', all.players[0].threats.some((t) => t.cardId === '54067')
    && all.agendaSide.some((c) => c.cardId === '54066')
    && all.agendaSide.some((c) => c.cardId === '05102')
    && all.locations['05084'].attachments.some((a) => a.cardId === '54073'));
}

/* ---------- 54028 酒窖 ---------- */
{
  const s = init();
  const inv = s.players[0];
  s.locations['54028'].clues = 2;
  inv.clues = 0;
  RET.hooks.afterInvestigate(s, { success: true, location: s.locations['54028'], inv: inv });
  ok('酒窖反应给出选项', s.pendingChoice && s.pendingChoice.id === 'rt54016WineCellarReaction');
  ok('酒窖反应可以放弃', s.pendingChoice.options.some((o) => o.key === 'skip'));
  choice(s, 'rt54016WineCellarReaction', 'clue');
  ok('酒窖额外发现 1 线索', inv.clues === 1, inv.clues);

  const tw = E.helpers.spawnEnemy(s, 'e05096', '54028');
  if (tw) { tw.traits = (tw.traits || '') + ' 银暮秘社'; tw.health = 3; }
  tw.doom = 1;
  RET.hooks.afterInvestigate(s, { success: true, location: s.locations['54028'], inv: inv });
  choice(s, 'rt54016WineCellarReaction', 'doom');
  ok('酒窖移除秘社敌人 1 毁灭', tw.doom === 0, tw.doom);

  tw.doom = 0;
  s.locations['54028'].haunted(s, inv);
  ok('酒窖闹鬼二选一', s.pendingChoice && s.pendingChoice.id === 'rt54016WineCellarHaunted');
  choice(s, 'rt54016WineCellarHaunted', 'doom');
  ok('酒窖闹鬼放 1 毁灭', tw.doom === 1, tw.doom);
}

/* ---------- 新卡数值与文本 ---------- */
{
  ok('54074 尖啸女妖 3/3/1 1/1 猎手',
    E.ENEMIES.rt54016Banshee.fight === 3 && E.ENEMIES.rt54016Banshee.evade === 3
    && E.ENEMIES.rt54016Banshee.health === 1 && E.ENEMIES.rt54016Banshee.damage === 1
    && E.ENEMIES.rt54016Banshee.horror === 1 && E.ENEMIES.rt54016Banshee.hunter === true);
  ok('54062–54075 卡面全部登记', ['54062', '54063', '54064', '54065', '54066', '54067', '54068',
    '54069', '54072', '54073', '54074', '54075'].every((id) => E.CARDS[id] && E.CARDS[id].text));
  ok('54062 检定意志 2、失败二选一', /\[willpower\]\(2\)/.test(E.CARDS['54062'].text) && /2点伤害或2点恐惧/.test(E.CARDS['54062'].text));
  ok('54066 失败 2 伤害、成功放密谋旁', /2点伤害/.test(E.CARDS['54066'].text) && /密谋牌库旁边/.test(E.CARDS['54066'].text));
  ok('54072 敏捷 5、按失败差额弃牌', /\[agility\]\(5\)/.test(E.CARDS['54072'].text) && /总计至少为X/.test(E.CARDS['54072'].text));
  ok('54075 回合结束意志 3', /\[willpower\]\(3\)/.test(E.CARDS['54075'].text));
}

/* ---------- 54063 / 54064 ---------- */
{
  const s = init();
  const inv = s.players[0];
  E.helpers.runEncounterEffect('rt54016Despoiled', s, {}, () => 0.1, inv);
  E.helpers.runEncounterEffect('rt54016Maligned', s, {}, () => 0.1, inv);
  RET.hooks.testResolved(s, { inv: inv, success: true });
  ok('玷污成功后后续检定 +1', RET.testDifficultyModifier(s, inv, 'will', {}) === 1);
  RET.hooks.playerTurnEnd(s, { inv: inv });
  ok('回合结束清除玷污加难度', RET.testDifficultyModifier(s, inv, 'will', {}) === 0);
  ok('恶语中伤每张卡费用 +1', RET.cardCostModifier(s, inv, {}, s.locations[inv.location]) === 1);

  const witch = E.helpers.spawnEnemy(s, 'e05096', inv.location);
  if (witch) { witch.traits = (witch.traits || '') + ' 女巫'; witch.health = 3; witch.exhausted = true; }
  const th = inv.threats.find((t) => t.cardId === '54063');
  th.resolve(s, inv, th);
  ok('横置女巫时玷污自动弃掉', !inv.threats.some((t) => t.cardId === '54063'));
}

/* ---------- 54068 / 54073 ---------- */
{
  const s = init();
  const inv = s.players[0];
  inv.location = '05079';
  inv.actions = 3;
  E.helpers.runEncounterEffect('rt54016UnstableEnergies', s, {}, () => 0.1, inv);
  ok('不稳定能量附属所在地点', s.locations['05079'].attachments.some((a) => a.cardId === '54068'));
  RET.hooks.leaveLocation(s, { from: s.locations['05079'], to: s.locations['05078'], inv: inv });
  ok('离开时结算闹鬼失去 1 行动', inv.actions === 2, inv.actions);
  inv.location = '05078';
  RET.hooks.roundEnd(s, {});
  ok('轮末无人时弃掉不稳定能量', !s.locations['05079'].attachments.some((a) => a.cardId === '54068'));

  inv.location = '05079';
  const before = s.locations['05079'].shroudBonus || 0;
  E.helpers.runEncounterEffect('rt54016MistsFromBeyond', s, {}, () => 0.1, inv);
  ok('彼端迷雾使隐蔽 +1', (s.locations['05079'].shroudBonus || 0) === before + 1);
  s.locations['05079'].clues = 0;
  RET.hooks.roundEnd(s, {});
  ok('无线索时彼端迷雾向有线索地点移动',
    !s.locations['05079'].attachments.some((a) => a.cardId === '54073')
    && Object.keys(s.locations).some((id) => s.locations[id].attachments
      && s.locations[id].attachments.some((a) => a.cardId === '54073')));
}

/* ---------- 54065 / 54066 / 54067 ---------- */
{
  const s = init();
  const inv = s.players[0];
  E.helpers.runEncounterEffect('rt54016ImpendingEvils', s, {}, () => 0.1, inv);
  ok('迫近之邪险境二选一', s.pendingChoice && s.pendingChoice.id === 'rt54016ImpendingEvils');
  const deckBefore = s.encounter.deck.length;
  choice(s, 'rt54016ImpendingEvils', 'agenda');
  ok('迫近之邪放密谋旁并涌动', s.agendaSide.some((c) => c.cardId === '54065')
    && s.encounter.deck.length < deckBefore);

  s.agendaSide = [];
  inv.stats.agi = 100;
  E.helpers.runEncounterEffect('rt54016UnavoidableDemise', s, {}, () => 0.1, inv);
  ok('在劫难逃成功放密谋旁', s.agendaSide.some((c) => c.cardId === '54066'));
  s.agendaSide.push({ cardId: '54066', id: '54066', name: '在劫难逃' });
  inv.hp = inv.maxHp || 20;
  inv.stats.agi = -10;
  E.helpers.runEncounterEffect('rt54016UnavoidableDemise', s, {}, () => 0.1, inv);
  ok('在劫难逃失败按副本加伤害', s.logs.some((x) => /在劫难逃：失败，受到 4 点伤害/.test(String(x))));

  const f = s.players[0];
  f.threats = [];
  E.helpers.runEncounterEffect('rt54016FateOfAllFools', s, {}, () => 0.1, f);
  ok('无其他副本时愚人的命运进威胁区', f.threats.some((t) => t.cardId === '54067'));
}

/* ---------- 54069 / 54072 / 54074 / 54075 / 05087 ---------- */
{
  const s = init();
  const inv = s.players[0];
  inv.location = '05079';
  inv.actions = 3;
  inv.stats.agi = -10;
  E.helpers.runEncounterEffect('rt54016FromTheOtherSide', s, {}, () => 0.1, inv);
  ok('来自彼端失败差距≥3结算两次闹鬼', inv.actions === 1, inv.actions);

  inv.actions = 3;
  inv.hand = ['01026', '01026'];
  inv.discard = [];
  inv.stats.agi = -10;
  E.helpers.runEncounterEffect('rt54016SupernaturalTempest', s, {}, () => 0.1, inv);
  ok('超自然风暴失败给出逐卡弃牌选择', s.pendingChoice && s.pendingChoice.id === 'rt54016SupernaturalTempestPick');
  ok('超自然风暴选项包含手牌', s.pendingChoice.options.some((o) => /弃掉/.test(o.label)));
  choice(s, 'rt54016SupernaturalTempestPick', 'h:0');
  choice(s, 'rt54016SupernaturalTempestPick', 'h:0');
  ok('超自然风暴按玩家选择弃手牌', inv.hand.length === 0 && inv.discard.length === 2, inv.hand.length + '/' + inv.discard.length);

  const banshee = E.helpers.spawnEnemy(s, 'rt54016Banshee', '05079');
  if (banshee) banshee.health = 3;
  inv.actions = 3;
  RET.hooks.enemyDamaged(s, { enemy: banshee, inv: inv, amount: 1, source: 'asset' });
  ok('尖啸女妖受伤后结算闹鬼', inv.actions === 2, inv.actions);
  inv.actions = 3;
  RET.hooks.enemyDamaged(s, { enemy: banshee, inv: inv, amount: 1, source: 'relic' });
  ok('法术/遗物伤害不触发尖啸女妖', inv.actions === 3, inv.actions);

  addThreat(inv, '54075', '嗜血魂灵');
  inv.actions = 3;
  RET.afterCommit(s, inv, { statKey: 'will' }, [1], {});
  ok('嗜血魂灵投入卡牌前结算闹鬼', inv.actions === 2, inv.actions);
  inv.stats.will = 100;
  RET.hooks.playerTurnEnd(s, { inv: inv });
  ok('嗜血魂灵回合结束成功弃掉', !inv.threats.some((t) => t.cardId === '54075'));

  const w = s.enemies.find((e) => e.cardId === '05086' || e.baseCard === '05086');
  if (w) { w.exhausted = true; w.health = 5; w.maxHealth = 5; }
  E.helpers.runEncounterEffect('tcuWatcherGrasp', s, {}, () => 0.1, inv);
  ok('看守人的攫噬攻击后不横置', w && w.exhausted === false);
}

console.log('\n54016 content: ' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
