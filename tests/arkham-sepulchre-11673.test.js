/* Sepulchre of the Sleeper / 沉睡者之陵 11673 手工化测试 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
[
  'arkham.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-sepulchre.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_11673;
const H = E.helpers;
const L = { rest: '11676', ambition: '11677', resilience: '11678', infinity: '11679', defiance: '11680', voyage: '11681' };
function fresh(n, investigators) {
  return E.createInitial([], () => 0.12, { scenario: 'oa_11673', investigators: investigators || (n === 2 ? ['roland', 'dawn'] : ['roland']) });
}
function art(s, key) { return (s.storyAssets || []).find((a) => a.key === key); }
function cthulhu(s) { return (s.enemies || []).find((e) => String(e.cardId) === '11674b'); }
function awake(s) {
  for (let i = 0; i < 8; i++) H.addDoom(s, 1);
  return cthulhu(s);
}

/* ---------- 开局 ---------- */
{
  const s = fresh();
  ok('11673 已手工化', SC.fidelity === 'manual' && SC.name === '沉睡者之陵' && SC.subtitle === 'Sepulchre of the Sleeper');
  const ids = Object.keys(s.locations);
  ok('场上 6 个地点', ids.length === 6, ids.length);
  ok('入梦者之墓居中并连接 5 个凹室', s.locations[L.rest].links.length === 5 && s.locations[L.rest].x === 50);
  ok('5 个凹室只与入梦者之墓连接', ['11677', '11678', '11679', '11680', '11681'].every((id) => s.locations[id].links.length === 1 && s.locations[id].links[0] === L.rest));
  ok('地点名称正确', s.locations[L.rest].name === '入梦者之墓' && s.locations[L.ambition].name === '咒刻凹室');
  ok('全员从入梦者之墓开始', s.players[0].location === L.rest);
  ok('5 件神器全部入场', s.storyAssets.length === 5 && ['sepBarrier', 'sepMask', 'sepTablet', 'sepShard', 'sepClaw'].every((k) => art(s, k)));
  ok('神器初始没有毁灭标记', s.storyAssets.every((a) => a.doom === 0), s.storyAssets.map((a) => a.doom).join(','));
  ok('单人扰动阈值 8', s.agenda.max === 8 && SC.statusFor(s)[0] === '扰动 0 / 8', SC.statusFor(s)[0]);
  ok('克苏鲁开局沉睡', !cthulhu(s) && SC.statusFor(s)[1] === '克苏鲁 沉睡');
}

/* ---------- 扰动与苏醒 ---------- */
{
  const s = fresh();
  H.addDoom(s, 1);
  ok('毁灭标记进入扰动轨道', s.agenda.doom === 1 && s.agenda.stage === 1, s.agenda.doom);
  for (let i = 0; i < 6; i++) H.addDoom(s, 1);
  ok('扰动未到 8 不推进', s.agenda.stage === 1 && s.agenda.doom === 7, s.agenda.stage + '/' + s.agenda.doom);
  H.addDoom(s, 1);
  ok('扰动达到 8 推进第2幕', s.agenda.stage === 2, s.agenda.stage);
  const e = cthulhu(s);
  ok('克苏鲁在入梦者之墓苏醒', e && e.name === '克苏鲁' && e.location === L.rest);
  ok('单人克苏鲁 20 生命', e && e.health === 20 && e.maxHealth === 20, e && e.health);
  ok('克苏鲁具有猎手、庞大、无情', e && e.hunter && e.massive && e.relentless !== false);
  ok('第2幕重置扰动', s.agenda.doom === 0, s.agenda.doom);
}
{
  const s = fresh(2);
  ok('双人扰动阈值仍为 8', s.agenda.max === 8, s.agenda.max);
  const s4 = fresh(4, ['roland', 'dawn', 'agnes', 'skids']);
  ok('3–4 人扰动阈值 6', s4.agenda.max === 6, s4.agenda.max);
}
{
  const s = fresh();
  s.locations[L.rest].clues = 0;
  H.runScenarioHook(s, 'testResolved', { inv: s.players[0], token: 'auto', success: false });
  ok('入梦者之墓检定失败扰动 +1', s.agenda.doom === 1, s.agenda.doom);
  const before = s.agenda.doom;
  H.runScenarioHook(s, 'testResolved', { inv: s.players[0], token: 'auto', success: true });
  ok('入梦者之墓检定成功不增加扰动', s.agenda.doom === before);
}

/* ---------- 凹室行动与神器毁灭 ---------- */
{
  const s = fresh();
  const p = s.players[0];
  p.location = L.ambition;
  p.clues = 3;
  const abilities = SC.locationAbilitiesFor(s, s.locations[L.ambition], p);
  ok('每张凹室有 1 条行动', abilities.length === 1);
  p.skills = p.skills || {};
  p.stats.will = 20;
  const r = abilities[0].use(s, p);
  ok('凹室检定成功', r.ok === true);
  ok('黑曜石之爪获得 1 毁灭', art(s, 'sepClaw').doom === 1, art(s, 'sepClaw').doom);
  ok('组线索足够时弹出额外毁灭选择', s.pendingChoice && s.pendingChoice.id === 'sepExtraDoom');
  H.runScenarioHook(s, 'choiceResolved', { id: 'sepExtraDoom', choice: 'spend', data: s.pendingChoice.data });
  s.pendingChoice = null;
  ok('额外支付线索后共 2 毁灭', art(s, 'sepClaw').doom === 2, art(s, 'sepClaw').doom);
  ok('线索按 1/人 支付', p.clues >= 0 && p.clues < 3, p.clues);
}
{
  const s = fresh();
  const p = s.players[0];
  p.location = L.voyage;
  p.clues = 2;
  const a = SC.locationAbilitiesFor(s, s.locations[L.voyage], p)[0];
  a.use(s, p);
  ok('旅程凹室直接放 1 毁灭', art(s, 'sepShard').doom === 1, art(s, 'sepShard').doom);
  ok('旅程凹室花费 1/人 线索', p.clues === 1, p.clues);
}

/* ---------- 神器削弱克苏鲁 ---------- */
{
  const s = fresh();
  const p = s.players[0];
  const e = awake(s);
  const sa = art(s, 'sepMask');
  sa.doom = 2;
  const ab = SC.storyAbilityFor(s, sa, p);
  ok('苏醒后神器有移除毁灭能力', ab && /移除1毁灭/.test(ab.label));
  ab.use(s, p, sa);
  ok('移除 1 毁灭', sa.doom === 1, sa.doom);
  ok('克苏鲁获得 -1 攻击/-1 躲避', SC.enemyBonus(s, e, 'enemyFightBonus') === -1 && SC.enemyBonus(s, e, 'enemyEvadeBonus') === -1);
  const again = SC.storyAbilityFor(s, sa, p);
  ok('同一神器每轮只能移除一次', !again || !/移除1毁灭/.test(again.label));
}
{
  const s = fresh();
  const p = s.players[0];
  awake(s);
  s.round = 2;
  const tab = art(s, 'sepTablet');
  tab.doom = 1;
  ok('新的一轮可再次移除毁灭', /移除1毁灭/.test(SC.storyAbilityFor(s, tab, p).label));
}

/* ---------- 克苏鲁进入凹室 ---------- */
{
  const s = fresh();
  const e = awake(s);
  e.location = L.resilience;
  H.runScenarioHook(s, 'enemyMoved', { enemy: e, to: L.resilience });
  ok('韧性凹室：每位调查员受 1 直接伤害', s.players[0].damage === 1, s.players[0].damage);
}
{
  const s = fresh();
  const e = awake(s);
  e.location = L.infinity;
  H.runScenarioHook(s, 'enemyMoved', { enemy: e, to: L.infinity });
  ok('无限凹室：每位调查员受 1 直接恐惧', s.players[0].horror === 1, s.players[0].horror);
}

/* ---------- 躲避克苏鲁 ---------- */
{
  const s = fresh();
  const e = awake(s);
  s.inv = s.players[0];
  const before = s.inv.damage;
  H.runScenarioHook(s, 'enemyEvaded', { enemy: e, inv: s.inv });
  ok('躲避后弹出重整/伤害选择', s.pendingChoice && s.pendingChoice.id === 'sepEvadeCthulhu');
  H.runScenarioHook(s, 'choiceResolved', { id: 'sepEvadeCthulhu', choice: 'ready' });
  s.pendingChoice = null;
  ok('选择重整克苏鲁', e.exhausted === false && s.inv.damage === before);
}

/* ---------- 第2幕毁灭与结局 ---------- */
{
  const s = fresh();
  awake(s);
  const p = s.players[0];
  H.addDoom(s, 1);
  ok('第2幕毁灭：每位调查员受 1 直接恐惧', p.horror === 1, p.horror);
}
{
  const s = fresh();
  const e = awake(s);
  H.damageEnemy(s, e, 999);
  ok('击败克苏鲁直接获胜', s.phase === 'ended' && s.resolution && s.resolution.result === 'win', s.resolution && s.resolution.result);
  ok('克苏鲁进入胜利区', (s.victoryDisplay || []).some((v) => String(v.cardId) === '11674b'));
}

/* ---------- 混乱袋 ---------- */
{
  const s = fresh();
  ok('骷髅按扰动计算', SC.tokenRules.skull(s) === 0);
  s.agenda.doom = 3;
  ok('扰动 3 时骷髅 -3', SC.tokenRules.skull(s) === -3);
  s.agenda.doom = 9;
  ok('骷髅最多 -6', SC.tokenRules.skull(s) === -6);
  ok('混乱袋包含 3 个石板', s.chaos.filter((t) => t === 'tablet').length === 3);
}

{
  const s = fresh();
  ok('官方遭遇牌库 29 张', SC.encounters.length === 29, SC.encounters.length);
  ok('遭遇牌库含 4 个星之眷族、3 个远古恶魔', SC.encounters.filter((c) => c.enemy).length === 4
    && SC.encounters.filter((c) => c.cardId === '01166').length === 3);
  s.agenda.doom = 9;
  s.difficulty = 'hard';
  ok('困难骷髅不受 6 上限', SC.tokenRules.skull(s) === -9, SC.tokenRules.skull(s));
  ok('困难邪教徒 -6、石板 -6、旧日 -4', SC.tokenRules.cultist(s) === -6 && SC.tokenRules.tablet(s) === -6 && SC.tokenRules.elder_thing(s) === -4);
}

/* ---------- 01164 / 01165 附属强制 ---------- */
{
  const s = fresh();
  const p = s.players[0];
  s.attachments = [{ cardId: '01164', name: '呆若木鸡', targetType: 'player', targetId: p.id, ownerId: p.id }];
  ok('呆若木鸡：本轮第一次移动多花1行动', SC.actionCost(s, p, 'move') === 1 && SC.actionCost(s, p, 'fight') === 1);
  SC.actionCostPaid(s, p, 'fight');
  ok('呆若木鸡同轮只加一次', SC.actionCost(s, p, 'evade') === 0);
  SC.hooks.turnStart(s, { inv: p });
  ok('呆若木鸡下个回合重置', SC.actionCost(s, p, 'move') === 1);
  p.hand = [];
  s.attachments.push({ cardId: '01165', name: '刺耳之声', targetType: 'player', targetId: p.id, ownerId: p.id });
  ok('刺耳之声禁止打出支援与事件', SC.playBlocked(s, p, { type: 'asset' }) && SC.playBlocked(s, p, { type: 'event' }));
  ok('刺耳之声不禁止技能牌投入', !SC.playBlocked(s, p, { type: 'skill' }));
  SC.hooks.roundEnd(s);
  ok('轮末弃掉刺耳之声', !s.attachments.some((a) => String(a.cardId) === '01165'));
}

/* ---------- 星之眷族旧日印记与 R1 分支 ---------- */
{
  const s = fresh();
  const p = s.players[0];
  const infected = H.spawnEnemy(s, 'sepStarInfected', L.rest);
  infected.health = 0;
  SC.hooks.enemyWouldBeDefeated(s, { enemy: infected, prevented: false });
  ok('感染星之眷族第一次被击败时治愈并重整', infected.health === infected.maxHealth && infected.sepStarRevived === true);
  const coral = H.spawnEnemy(s, 'sepStarCoral', L.rest);
  coral.health = 3;
  SC.hooks.enemyDamaged(s, { enemy: coral });
  ok('珊瑚星之眷族有伤害时获得警戒与反击', coral.alert === true && coral.retaliate === true);

  p.defeated = true;
  const boss = { cardId: '11674b', name: '克苏鲁' };
  SC.hooks.enemyDefeated(s, { enemy: boss });
  ok('R1 无幸存者时判负', s.phase === 'ended' && s.resolution && s.resolution.result === 'lose', s.resolution && s.resolution.result);
}

console.log('\n11673: ' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);


