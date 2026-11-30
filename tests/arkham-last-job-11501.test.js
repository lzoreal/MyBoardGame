/* One Last Job / 金盆洗手 11501 手工化测试 */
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
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-last-job.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_11501;
const H = E.helpers;
const TILL = '11509', NORTH = '01134', DOWNTOWN = '01130', EAST = '01132', HIBB = '11504b', BELLA = '11505b';
const LIVE6 = [TILL, NORTH, DOWNTOWN, EAST, '01125', '01129'];

function fresh(ids, rng) {
  return E.createInitial([], rng || (() => 0.25), { scenario: 'oa_11501', investigators: ids || ['daniela'] });
}
function active(s) { return Object.keys(s.locations).filter((id) => s.locations[id].inPlay !== false); }
function boss(s) { return (s.enemies || []).find((e) => /lastJobSadie|lastJobNaomi/.test(String(e.key)) && e.health > 0); }
function abilities(s, loc, p) { return SC.locationAbilitiesFor(s, s.locations[loc], p); }
function parleyOnce(s, p, loc) {
  const e = H.spawnEnemy(s, 'lastJobSoldier', loc || p.location);
  e.engagedWith = [p.id]; e.engaged = true;
  p.clues = 2;
  const ab = abilities(s, loc || p.location, p).find((a) => /谈判弃掉/.test(a.label));
  return ab.use(s, p);
}
function choose(s, key, p) { return E.act(s, { type: 'choose', choice: key }, (p || s.players[0]).id, () => 0.25); }
function toAct2(s, p, gang) {
  p.location = NORTH;
  for (let i = 0; i < 3; i++) parleyOnce(s, p, NORTH);
  H.runScenarioHook(s, 'roundEnd', {});
  choose(s, gang === 'obannion' ? 'bella' : 'hibb', p);
}
function bossParley(s, p, stat, resources) {
  p.clues = 3;
  p.resources = resources == null ? 4 : resources;
  s.chaos = ['elder_sign'];
  const ab = abilities(s, boss(s).location, p).find((a) => /谈判检定/.test(a.label));
  ab.use(s, p);
  choose(s, stat, p);
  choose(s, String(Math.min(4, p.resources)), p);
}

/* ---------- 开局 ---------- */
{
  const s = fresh();
  const p = s.players[0];
  ok('11501 已手工化', SC.fidelity === 'manual' && SC.name === '金盆洗手' && SC.subtitle === 'One Last Job');
  ok('6 个地点在场', active(s).length === 6 && LIVE6.every((id) => s.locations[id] && s.locations[id].inPlay));
  ok('两个隐藏酒馆放在一边', s.locations[HIBB].inPlay === false && s.locations[BELLA].inPlay === false);
  ok('全员从蒂林哈斯特密所出发', p.location === TILL && s.locations[TILL].name === '蒂林哈斯特密所');
  ok('第1幕阈值 2+每调查员1（单人3）', s.act.stage === 1 && s.act.clues === 3);
  ok('第1幕随机使用 11504/11505 之一', ['11504', '11505'].indexOf(s.act.cardId) >= 0);
  ok('遭遇牌库 31 张', s.encounter.deck.length === 31
    && s.encounter.deck.filter((c) => /身陷火线|谈判结束|帮派/.test(c.name)).length === 9);
  ok('移出地点已记录', s.flags.lastJobRemovedLocations.indexOf('01128') >= 0
    && s.flags.lastJobRemovedLocations.indexOf('01131') >= 0);
  ok('状态栏显示帮派未选择与首领未登场', SC.statusFor(s).some((x) => /帮派 未选择/.test(x))
    && SC.statusFor(s).some((x) => /首领 未登场/.test(x)));

  const s3 = fresh(['daniela', 'daisy', 'reporter']);
  ok('3 人阈值 5（2+每调查员1）', s3.act.clues === 5 && s3.players.every((x) => x.location === TILL));
  ok('3 人仍有 6 个地点在场', active(s3).length === 6);
}

/* ---------- 第1幕 ---------- */
{
  const s = fresh(); const p = s.players[0];
  p.location = NORTH;
  const r = parleyOnce(s, p, NORTH);
  ok('谈判弃掉剩余生命为X的罪犯并支付X线索', r.ok && s.act.progress === 1 && p.clues === 0 && s.enemies.length === 0);
  ok('第1幕进度条 1/3', SC.actProgress(s).value === 1 && SC.actProgress(s).max === 3);

  p.clues = 1;
  const e2 = H.spawnEnemy(s, 'lastJobSoldier', NORTH); e2.engagedWith = [p.id]; e2.engaged = true;
  const ab2 = abilities(s, NORTH, p).find((a) => /谈判弃掉/.test(a.label));
  ok('线索不足时谈判被禁用', ab2.can(s, p) !== '');

  p.clues = 2; parleyOnce(s, p, NORTH);
  ok('第二次谈判进度 2/3', s.act.progress === 2);
  p.clues = 2; parleyOnce(s, p, NORTH);
  ok('第三次谈判达到阈值', s.act.progress === 3);

  H.runScenarioHook(s, 'roundEnd', {});
  ok('轮末达到阈值生成帮派选择', s.pendingChoice && s.pendingChoice.id === 'lastJobChooseGang'
    && s.pendingChoice.data.holdRoundEnd === true);
  ok('选择前仍在第1幕', s.act.stage === 1 && !s.locations[HIBB].inPlay);

  choose(s, 'hibb', p);
  ok('选希伯特后地点显现、首领生成、进入第2幕', s.act.stage === 2
    && s.act.cardId === '11506' && s.locations[HIBB].inPlay && boss(s) && boss(s).key === 'lastJobSadie');
  ok('萨迪生命 4+每调查员1（单人5）', boss(s).health === 5 && boss(s).maxHealth === 5);
  ok('东城区与希伯特连接', s.locations[EAST].links.indexOf(HIBB) >= 0 && s.locations[HIBB].links.indexOf(EAST) >= 0);
  ok('第2幕状态显示首领线索 0/3', SC.actProgress(s).max === 3 && SC.actProgress(s).value === 0);

  const s2 = fresh(); const p2 = s2.players[0]; toAct2(s2, p2, 'obannion');
  ok('选月下美人走欧巴尼恩分支', s2.act.stage === 2 && s2.act.cardId === '11507'
    && s2.locations[BELLA].inPlay && boss(s2).key === 'lastJobNaomi' && boss(s2).health === 5);
  ok('商业区与月下美人连接', s2.locations[DOWNTOWN].links.indexOf(BELLA) >= 0 && s2.locations[BELLA].links.indexOf(DOWNTOWN) >= 0);
}

/* ---------- 第2幕：首领谈判 ---------- */
{
  const s = fresh(); const p = s.players[0]; toAct2(s, p, 'sheldon');
  p.location = HIBB;
  bossParley(s, p, 'will', 4);
  ok('萨迪谈判成功按超过难度放置线索', boss(s).clueOnSelf >= 1 && p.resources === 0);
  ok('首领线索达到3后推进第3幕', s.act.stage === 3 && s.act.cardId === '11508');
  ok('第3幕对方首领、打手与战士入场', s.enemies.some((e) => e.key === 'lastJobNaomi')
    && s.enemies.some((e) => e.key === 'lastJobEnforcer') && s.enemies.some((e) => e.key === 'lastJobSoldier'));
  ok('第2幕背面移动线索并给有线索罪犯冷漠',
    s.enemies.some((e) => (Number(e.clueOnSelf) || 0) > 0 && e.aloof));
  ok('萨迪每点伤害 +1 攻击（最多+3）',
    SC.enemyBonus(s, Object.assign(boss(s) || {}, { key: 'lastJobSadie', damageTaken: 3 }), 'enemyFightBonus') === 3);
}

{
  const s = fresh(); const p = s.players[0]; toAct2(s, p, 'obannion');
  p.location = BELLA;
  bossParley(s, p, 'int', 4);
  ok('欧巴尼恩分支用智力谈判并推进', s.act.stage === 3 && s.enemies.some((e) => e.key === 'lastJobSadie'));

  const s2 = fresh(); const p2 = s2.players[0]; toAct2(s2, p2, 'obannion');
  p2.location = BELLA;
  const naomi = boss(s2);
  naomi.exhausted = true;
  H.runScenarioHook(s2, 'enemyEvaded', { enemy: naomi, inv: p2 });
  ok('内奥米每轮第一次被躲避触发防止重整选择', s2.pendingChoice && s2.pendingChoice.id === 'lastJobNaomiPrevent');
  const hp = p2.damage;
  choose(s2, 'yes', p2);
  ok('受1伤害阻止内奥米重整', p2.damage === hp + 1 && naomi.exhausted === true);
}

{
  const s = fresh(); const p = s.players[0]; toAct2(s, p, 'sheldon');
  const b = boss(s);
  H.runScenarioHook(s, 'enemyDamaged', { enemy: b, inv: p });
  ok('伤害放到首领上直接推进第2幕', s.act.stage === 3 && s.flags.lastJobAct2Ready === true);
}

/* ---------- 第3幕 ---------- */
{
  const s = fresh(); const p = s.players[0];
  s.act.stage = 3; s.act.clues = 0; p.location = NORTH;
  const src = H.spawnEnemy(s, 'lastJobSoldier', NORTH); src.clueOnSelf = 1; src.aloof = true;
  const dst = H.spawnEnemy(s, 'lastJobEnforcer', NORTH);
  const ab = abilities(s, NORTH, p).find((a) => /移除1线索/.test(a.label));
  ok('第3幕提供移除线索互伤行动', ab && ab.use(s, p).ok && s.pendingChoice.id === 'lastJobAct3Source');
  choose(s, src.id, p);
  ok('选择来源后进入目标选择', s.pendingChoice && s.pendingChoice.id === 'lastJobAct3Target');
  const hp = dst.health;
  choose(s, dst.id, p);
  ok('目标承受来源敌人的伤害', dst.health === hp - src.damage && src.clueOnSelf === 0);

  dst.elite = true; dst.health = 1;
  H.damageEnemy(s, dst, 1);
  ok('击败精英后标记胜利区精英', s.flags.lastJobEliteDefeated === true);
  H.advanceAct(s);
  ok('第3幕推进到 R1', s.pendingResolution && s.pendingResolution.choices[0] === 'R1');
}

/* ---------- 议程、石板与地点发现 ---------- */
{
  const s = fresh(); const p = s.players[0];
  p.location = NORTH;
  s.locations[NORTH].clues = 0;
  s.encounter.deck.unshift({ id: 't1', name: '帮派战士' }, { id: 't2', name: '梦境' }, { id: 't3', name: '帮派打手' });
  E.helper = E.helpers;
  H.runScenarioHook(s, 'clueGained', { inv: p, location: s.locations[NORTH], amount: 1 });
  ok('夜生活反应弃顶3并生成其中罪犯', s.encounter.discard.length === 3
    && s.enemies.some((e) => e.key === 'lastJobSoldier') && s.enemies.some((e) => e.key === 'lastJobEnforcer'));
  ok('夜生活每个地点只触发一次', (() => {
    H.runScenarioHook(s, 'clueGained', { inv: p, location: s.locations[NORTH], amount: 1 });
    return s.encounter.discard.length === 3;
  })());
  H.advanceAgenda(s, () => 0.25);
  ok('议程1背面打手与线索最多者交战并洗回遭遇弃牌', s.agenda.stage === 2
    && s.enemies.some((e) => e.key === 'lastJobEnforcer' && String((e.engagedWith || [])[0]) === String(p.id))
    && s.encounter.discard.length === 0 && s.encounter.deck.length === 34);
  const before = p.trauma.physical;
  H.advanceAgenda(s, () => 0.25);
  ok('议程2背面击败幸存者并给1点肉体创伤', p.defeated === true && p.trauma.physical === before + 1
    && s.phase === 'ended');
}

{
  const s = fresh(); const p = s.players[0];
  const sold = H.spawnEnemy(s, 'lastJobSoldier', p.location);
  const enf = H.spawnEnemy(s, 'lastJobEnforcer', p.location);
  ok('骷髅按场上罪犯数最多-4', SC.tokenRules.skull(s) === -2);
  ok('石板在所在地有罪犯时-4', SC.tokenRules.tablet(s) === -4);
  sold.health = 0; enf.health = 0;
  s.enemies = s.enemies.filter((e) => e !== sold && e !== enf);
  ok('石板无罪犯时-2', SC.tokenRules.tablet(s) === -2);
  ok('邪教徒固定-3', SC.tokenRules.elder_thing === -3);

  const s2 = fresh(); const p2 = s2.players[0];
  p2.location = NORTH;
  s2.encounter.deck = [{ id: 'a1', name: '帮派战士' }, { id: 'a2', name: '梦境' }, { id: 'a3', name: '谈判结束' }].concat(s2.encounter.deck);
  H.runScenarioHook(s2, 'testResolved', { inv: p2, token: 'elder_thing', success: false });
  ok('石板失败弃顶3并生成1个罪犯交战', s2.encounter.discard.length === 3
    && s2.enemies.some((e) => e.key === 'lastJobSoldier' && String((e.engagedWith || [])[0]) === String(p2.id)));
}

/* ---------- 遭遇与特殊地点 ---------- */
{
  const s = fresh(); const p = s.players[0];
  p.location = NORTH;
  const e = H.spawnEnemy(s, 'lastJobSoldier', NORTH);
  SC.encounterEffects.lastJobCrossfire(s, null, () => 0.25, p);
  ok('身陷火线进入威胁区', p.threats.some((t) => t.lastJobCrossfire));
  s.chaos = ['auto'];
  const hp = e.health;
  H.runScenarioHook(s, 'enemyDamaged', { enemy: e, inv: p });
  ok('身陷火线失败使敌人少受1伤并受1直接伤害', e.health === Math.min(e.maxHealth, hp + 1)
    && p.damage === 1 && !p.threats.some((t) => t.lastJobCrossfire));

  const s2 = fresh(); const p2 = s2.players[0];
  p2.location = NORTH;
  const c = H.spawnEnemy(s2, 'lastJobSoldier', NORTH);
  SC.encounterEffects.lastJobEndNegotiations(s2, null, () => 0.25, p2);
  ok('谈判结束附属到最近罪犯', c.negotiationAttached === true);
  p2.clues = 2;
  const ab = abilities(s2, NORTH, p2).find((a) => /谈判弃掉/.test(a.label));
  const hpBefore = p2.damage;
  ab.use(s2, p2);
  ok('被附属罪犯在谈判后攻击调查员', p2.damage > hpBefore || p2.defeated);

  const s3 = fresh(); const p3 = s3.players[0];
  p3.location = NORTH;
  s3.locations[NORTH].clues = 2;
  const informant = H.spawnEnemy(s3, 'lastJobInformant', NORTH);
  informant.exhausted = false;
  p3.resources = 3;
  H.runScenarioHook(s3, 'clueGained', { inv: p3, location: s3.locations[NORTH], amount: 1 });
  ok('帮派线人强制花3资源或放毁灭', p3.resources === 0 && s3.agenda.doom === 0);

  const s4 = fresh(); const p4 = s4.players[0];
  p4.location = TILL; p4.clues = 1;
  const ab4 = abilities(s4, TILL, p4).find((a) => /异星语言/.test(a.label));
  ok('蒂林哈斯特可共同花费1/人线索记录异星语言', ab4 && ab4.use(s4, p4).ok && s4.flags.lastJobAlienLanguage === true);
  ok('异星语言每场仅一次', ab4.can(s4, p4) !== '');

  const s5 = fresh();
  s5.flags.gang = 'obannion';
  H.runScenarioHook(s5, 'end', { result: 'win' });
  ok('选择欧巴尼恩帮并胜利：记下“内奥米罩着”', s5.flags.lastJobNaomiBack === true);
  const s6 = fresh();
  s6.flags.gang = 'obannion';
  H.runScenarioHook(s6, 'end', { result: 'lose' });
  ok('失败不记“内奥米罩着”', !s6.flags.lastJobNaomiBack);
  const s7 = fresh();
  s7.flags.gang = 'bella';
  H.runScenarioHook(s7, 'end', { result: 'win' });
  ok('其他帮派胜利也不记“内奥米罩着”', !s7.flags.lastJobNaomiBack);
}

console.log('\n11501: ' + pass + ' pass, ' + fail + ' fail');
if (fail) process.exit(1);
