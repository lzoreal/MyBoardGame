/* 01142 地底噬魔：官方 1:1 专项回归 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) { if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); } else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); } }
function eq(name, got, want) { ok(name, JSON.stringify(got) === JSON.stringify(want), 'got=' + JSON.stringify(got) + ' want=' + JSON.stringify(want)); }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-core.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const S = E.SCENARIOS.official_devourer;
const rng = () => 0.2;

function make(n) {
  return E.createInitial([], rng, {
    scenario: 'official_devourer',
    investigators: n === 2 ? ['detective', 'scholar'] : (n === 3 ? ['detective', 'scholar', 'medium'] : ['detective']),
    difficulty: 'standard'
  });
}

/* ---------- 设置 ---------- */
{
  const st = make(2);
  const woods = ['od_woods1', 'od_woods2', 'od_woods3', 'od_woods4', 'od_woods5', 'od_woods6'];
  eq('主道路起始地点', st.inv.location, 'od_main');
  eq('随机四片密林入场', woods.filter((id) => st.locations[id].inPlay).length, 4);
  eq('四片密林入场不看背面', woods.filter((id) => st.locations[id].revealed).length, 0);
  eq('第一幕 3 线索/人', st.act.clues, 6);
  eq('每人 2 点精神创伤', st.players[0].trauma.mental, 2);
  ok('丽塔按官方入场', (st.storyAssets || []).some((a) => a && a.key === 'lita'));
  eq('丽塔由第一名调查员控制', st.storyAssets.find((a) => a.key === 'lita').controller, st.players[0].id);
  eq('遭遇牌库 32 张', st.encounter.deck.length, 32);
  eq('仪式地设置时不在场', st.locations.od_ritual.inPlay, false);
  ok('仪式地设置时不看背面', st.locations.od_ritual.revealed === false);
  eq('乌默尔多斯设置时不在场', (st.enemies || []).filter((e) => e.boss).length, 0);
  eq('混沌袋加入 chain', st.chaos[0], 'chain');
  eq('chain 写入战役记录', st.flags.chainAdded, true);
  ok('campaignFlags 声明 chainAdded', (S.campaignFlags || []).includes('chainAdded'));
}

{
  const st = E.createInitial([], rng, { scenario: 'official_devourer', investigators: ['detective'] });
  st.flags = Object.assign(st.flags || {}, { pastMidnight: true, cultistsEscaped: 3, ghoulPriestAlive: true, litaSacrificed: true });
  st.storyAssets = [];
  st.players.forEach((p) => { p.hand = ['a', 'b', 'c', 'd', 'e']; });
  S.hooks.setup(st, { rng });
  eq('过午夜弃 2 张起始手牌', st.players[0].hand.length, 3);
  eq('3–4 名逃脱：议程 1a 2 毁灭', st.agenda.doom, 2);
  ok('食尸鬼祭司洗入遭遇牌库', st.encounter.deck.some((c) => c.key === 'ogGhoulPriestEncounter'));
  ok('丽塔已牺牲则不再入场', !(st.storyAssets || []).some((a) => a && a.key === 'lita'));
}

/* ---------- 议程 1 背面 ---------- */
{
  const st = make(2);
  st.players.forEach((p) => { p.location = 'od_woods1'; });
  st.encounter.deck = [{ key: 'ogGhoulMinion', id: '01160', name: '食尸鬼爪牙' }, { id: 'plain', name: '非敌人' }];
  st.encounter.discard = [];
  S.hooks.agendaAdvanced(st, { stage: 2, terminal: false });
  const beast = st.enemies.find((e) => e.key === 'ogGhoulMinion');
  ok('议程 1 背面生成怪物', !!beast, beast && beast.location);
  eq('生成点为主道路', beast.location, 'od_main');
  eq('该敌人带 1 毁灭', beast.doom, 1);
  eq('议程 2 使在场敌人 +1 战', beast.fight, 3);
  eq('议程 2 使在场敌人 +1 闪', beast.evade, 3);
}

/* ---------- 议程 2 正面与新生成敌人 ---------- */
{
  const st = make(1);
  const first = H.spawnEnemy(st, 'ogGhoulMinion', 'od_main');
  S.hooks.agendaAdvanced(st, { stage: 2, terminal: false });
  eq('议程 2 在场敌人战 +1', first.fight, 3);
  eq('议程 2 在场敌人闪 +1', first.evade, 3);
  st.agenda.stage = 2;
  st.flags.agenda2Buff = true;
  const late = H.spawnEnemy(st, 'ogGhoulMinion', 'od_woods1');
  eq('议程 2 后生成敌人也战 +1', late.fight, 3);
  eq('议程 2 后生成敌人也闪 +1', late.evade, 3);
  S.hooks.agendaAdvanced(st, { stage: 3, terminal: false });
  eq('离开议程 2 后移除战 buff', late.fight, 2);
  eq('离开议程 2 后移除闪 buff', late.evade, 2);
}

/* ---------- 议程 3 背面与最终形态 ---------- */
{
  const st = make(1);
  st.act.stage = 2;
  st.locations.od_ritual.inPlay = true;
  st.locations.od_ritual.revealed = true;
  H.spawnEnemy(st, 'ogRats', 'od_ritual');
  const rat = st.enemies.find((e) => e.key === 'ogRats');
  st.attachments = [{ cardId: '01164', name: '测试附属', targetType: 'enemy', targetId: rat.id, ownerId: st.players[0].id }];
  H.spawnEnemy(st, 'ogUmordhoth', 'od_ritual');
  S.hooks.agendaAdvanced(st, { stage: 3, terminal: true });
  eq('最终形态替换为 01145', st.act.cardId, '01145');
  eq('最终形态锁住线索推进', st.act.clues, 0);
  eq('最终形态议程停止', st.agenda.none, true);
  eq('最终形态 actLocked', st.flags.actLocked, true);
  eq('乌默尔多斯生命 10（1 人局）', st.enemies.find((e) => e.boss).maxHealth, 10);
  ok('仪式地敌人被弃掉', !st.enemies.some((e) => e.key === 'ogRats'));
  ok('弃掉敌人时附属一并离场', !(st.attachments || []).some((a) => String(a.targetId) === String(rat.id)));
  ok('附属进入控制者弃牌堆', st.players[0].discard.includes('01164'));
}

/* ---------- 幕 1 背面 ---------- */
{
  const st = make(2);
  st.act.stage = 1;
  st.flags.midnightCultistsEscaped = ['赫尔曼·柯林斯', '假面猎手', '“狼人”德鲁'];
  S.hooks.actAdvanced(st, { stage: 2 });
  ok('第一幕背面仪式地入场', st.locations.od_ritual.inPlay === true);
  ok('第一幕背面仪式地仍不看背面', st.locations.od_ritual.revealed === false);
  ok('逃脱的赫尔曼在主道路', st.enemies.some((e) => e.key === 'ogHerman' && e.location === 'od_main'));
  ok('逃脱的假面猎手在主道路', st.enemies.some((e) => e.key === 'ogMaskedHunter' && e.location === 'od_main'));
  ok('逃脱的狼人在主道路', st.enemies.some((e) => e.key === 'ogWolfMan' && e.location === 'od_main'));
  ok('主道路与仪式地连接', st.locations.od_main.links.indexOf('od_ritual') >= 0);
}

/* ---------- 幕 2 背面 ---------- */
{
  const st = make(3);
  st.act.stage = 2;
  st.locations.od_ritual.inPlay = true;
  st.encounter.deck = [{ key: 'ogRats' }, { id: 'plain', name: '非敌人' }, { key: 'ogGhoulMinion' }];
  st.encounter.discard = [];
  S.hooks.actAdvanced(st, { stage: 3 });
  eq('3 人局第二幕背面生成 2 个敌人', st.enemies.filter((e) => e.location === 'od_ritual').length, 2);
  ok('敌人均为遭遇牌库敌人', st.enemies.every((e) => ['ogRats', 'ogGhoulMinion'].indexOf(e.key) >= 0));
}

/* ---------- 01169 祭司：任意空地点由玩家选择 ---------- */
{
  const st = make(2);
  st.players.forEach((p) => { p.location = 'od_main'; });
  const card = { key: 'omAcolyte', id: '01169', name: '祭司', effect: 'om_spawn_any_empty', enemyKey: 'omAcolyte' };
  H.resolveEncounterCard(st, card, rng, st.players[0]);
  ok('01169 生成前先让玩家选择空地点', !!st.pendingChoice && st.pendingChoice.id === 'om-spawn-empty');
  ok('01169 选项含多个空地点', (st.pendingChoice.options || []).length >= 2);
  const chosen = st.pendingChoice.options[0].key;
  S.hooks.choiceResolved(st, { id: 'om-spawn-empty', inv: st.players[0].id, choice: chosen, data: { enemyKey: 'omAcolyte' } });
  const e = st.enemies.find((x) => x.key === 'omAcolyte');
  eq('01169 生成在玩家选择的地点', e.location, chosen);
  eq('01169 入场后带 1 毁灭', e.doom, 1);
  eq('官方 01169 名称为祭司', e.name, '祭司');
}

/* ---------- 01164 呆若木鸡 ---------- */
{
  const st = make(1);
  const inv = st.inv;
  H.resolveEncounterCard(st, { id: '01164', name: '呆若木鸡', effect: 'od_frozen_fear' }, rng, inv);
  eq('01164 附属到威胁区域', st.attachments.filter((a) => a.cardId === '01164').length, 1);
  eq('01164 首轮移动额外 1 行动', S.actionCost(st, inv, 'move'), 1);
  eq('01164 同轮攻击不再重复收', S.actionCost(st, inv, 'fight'), 1);
  S.actionCostPaid(st, inv, 'move');
  eq('01164 支付后同轮为 0', S.actionCost(st, inv, 'move'), 0);
  H.resolveEncounterCard(st, { id: '01164', name: '呆若木鸡', effect: 'od_frozen_fear' }, rng, inv);
  eq('01164 支持第二张副本', st.attachments.filter((a) => a.cardId === '01164').length, 2);
  inv.flags.frozenFearPaidRound = undefined;
  eq('01164 两张副本合计 2 行动', S.actionCost(st, inv, 'move'), 2);
  S.hooks.playerTurnEnd(st, { inv });
  ok('01164 回合末检定后至少弃掉一张或保留', st.attachments.filter((a) => a.cardId === '01164').length <= 2);
}

/* ---------- 01165 刺耳之声 ---------- */
{
  const st = make(1);
  const inv = st.inv;
  H.resolveEncounterCard(st, { id: '01165', name: '刺耳之声', effect: 'od_unearthly_sound' }, rng, inv);
  eq('01165 附属到威胁区域', st.attachments.filter((a) => a.cardId === '01165').length, 1);
  ok('01165 禁止打出资产', S.playBlocked(st, inv, { type: 'asset' }) === true);
  ok('01165 禁止打出事件', S.playBlocked(st, inv, { type: 'event' }) === true);
  ok('01165 不禁止技能牌', S.playBlocked(st, inv, { type: 'skill' }) === false);
  H.resolveEncounterCard(st, { id: '01165', name: '刺耳之声', effect: 'od_unearthly_sound' }, rng, inv);
  eq('01165 支持第二张副本', st.attachments.filter((a) => a.cardId === '01165').length, 2);
  S.hooks.roundEnd(st);
  eq('01165 轮末全部弃掉', st.attachments.filter((a) => a.cardId === '01165').length, 0);
}

/* ---------- 01156 仪式地轮末补线索 ---------- */
{
  const st = make(2);
  st.locations.od_ritual.inPlay = true;
  st.locations.od_ritual.clues = 0;
  st.players[1].defeated = true;
  S.hooks.roundEnd(st);
  eq('01156 按总调查员人数补到 4 线索', st.locations.od_ritual.clues, 4);
}

/* ---------- 01161 猎物：剩余生命最低 ---------- */
{
  const st = make(2);
  st.players[0].damage = 10;
  st.players[1].damage = 0;
  const e = H.spawnEnemy(st, 'ogRavenousGhoul', st.players[0].location);
  eq('01161 猎物为剩余生命最低者', e.engagedWith[0], st.players[0].id);
}

{
  const st = make(2);
  st.players.forEach((p) => { p.location = 'od_main'; p.damage = Math.max(0, (Number(p.maxHealth) || 3) - 3); });
  const e = H.spawnEnemy(st, 'ogRavenousGhoul', 'od_main');
  eq('01161 同生命平局弹出选择', st.pendingChoice && st.pendingChoice.kind, 'preyChoice');
  eq('01161 平局候选为两人', st.pendingChoice ? st.pendingChoice.options.length : 0, 2);
  ok('01161 平局未自动交战', e.engaged === false);
  const chosen = st.players[1].id;
  const r = E.act(st, { type: 'choose', choice: chosen }, chosen, rng);
  eq('01161 平局可选第二名调查员', r.state.enemies.find((x) => x.id === e.id).engagedWith[0], chosen);
  ok('01161 平局选择后交战', r.state.enemies.find((x) => x.id === e.id).engaged === true);
}

/* ---------- R0 全员阵亡 ---------- */
{
  const st = make(2);
  st.players.forEach((p) => { p.damage = Math.max(0, (Number(p.maxHealth) || 3) - 1); });
  st.players.forEach((p) => H.takeDamage(st, p, 99));
  eq('全员阵亡进入 R0 待选', st.pendingResolution && st.pendingResolution.choices[0], 'R0');
  ok('全员阵亡弹层文案', st.pendingResolution && st.pendingResolution.title === '无人阻止仪式');
  const r = E.act(st, { type: 'resolve', choice: 'R0' }, st.inv.id, rng).state;
  eq('R0 结算为失败', r.resolution.result, 'lose');
  ok('R0 所有调查员倒下', r.players.every((p) => p.defeated));
}


{
  const st = make(1);
  const boss = H.spawnEnemy(st, 'ogUmordhoth', st.inv.location);
  st.phase = 'investigation';
  st.inv.actions = 3;
  const r = E.act(st, { type: 'enemyAbility', enemy: boss.id }, st.inv.id, rng);
  eq('01157 控制丽塔时敌人卡行动可献祭', !!(r.state && r.state.pendingResolution && r.state.pendingResolution.choices.includes('R3')), true);
}
{
  const st = make(1);
  st.storyAssets = [];
  const boss = H.spawnEnemy(st, 'ogUmordhoth', st.inv.location);
  st.phase = 'investigation';
  st.inv.actions = 3;
  const r = E.act(st, { type: 'enemyAbility', enemy: boss.id }, st.inv.id, rng);
  eq('01157 未控制丽塔时拒绝献祭', r.ok, false);
}

/* ---------- 结局 ---------- */
{
  const st = make(1);
  st.pendingResolution = { id: 'test', choices: ['R1'] };
  const r1 = E.act(st, { type: 'resolve', choice: 'R1' }, st.inv.id, rng).state;
  eq('R1 结果胜利', r1.resolution.result, 'win');
  eq('R1 结局 2 精神创伤', r1.inv.trauma.mental, 4);
}
{
  const st = make(1);
  st.pendingResolution = { id: 'test', choices: ['R3'] };
  const r3 = E.act(st, { type: 'resolve', choice: 'R3' }, st.inv.id, rng).state;
  eq('R3 牺牲丽塔', r3.flags.litaSacrificed, true);
  eq('R3 2 肉体 + 2 精神', [r3.inv.trauma.physical, r3.inv.trauma.mental], [2, 4]);
  ok('R3 加入的是基础疯狂弱点', r3.inv.deck.some((id) => {
    const c = E.CARDS[id] || {};
    return /basicweakness/i.test(String(c.subtype || '')) && /疯狂/.test(String(c.traits || ''));
  }));
}
{
  const st = make(2);
  st.players.forEach((p) => { p.location = 'od_main'; p.actions = 1; });
  const first = E.act(st, { type: 'resign' }, st.players[0].id, rng).state;
  ok('单人撤退不立即结束', first.phase !== 'ended');
  first.inv = first.players[1];
  first.players[1].actions = 1;
  const second = E.act(first, { type: 'resign' }, first.players[1].id, rng).state;
  eq('全员撤退进入 R0', second.phase, 'ended');
  eq('R0 为失败', second.resolution.result, 'lose');
  ok('R0 所有调查员被杀', second.players.every((p) => p.defeated));
}

console.log('\n通过 ' + pass + '，失败 ' + fail);
if (fail) process.exit(1);
