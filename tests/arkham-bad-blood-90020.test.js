/* Bad Blood（90020）主流程与 9 个记忆地点 */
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
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js',
  'arkham-official-tfa.js', 'arkham-official-bad-blood.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_90020;

function start(ids) {
  return E.createInitial([], () => 0.1, { scenario: 'oa_90020', investigators: ids || ['medium'] });
}
function locAb(s, id, p, word) {
  return SC.locationAbilitiesFor(s, s.locations[id], p).findIndex((x) => x.label.indexOf(word) >= 0);
}
function inPlay(s) { return Object.keys(s.locations).filter((id) => s.locations[id].inPlay !== false); }
function elspeth(s) { return (s.enemies || []).find((e) => e.elspeth); }

/* 数据 */
{
  ok('剧本已手动注册', SC && SC.fidelity === 'manual' && SC.name === '血海深仇');
  ok('Agenda 1a 为 8 毁灭', SC.agenda[0].id === '90021' && SC.agenda[0].doom === 8);
  ok('Act 1a 为 0 线索', SC.act[0].id === '90022' && SC.act[0].clues === 0);
  ok('Elspeth 8/8/4/2/2', SC.enemies.bbElspeth.fight === 8 && SC.enemies.bbElspeth.evade === 8
    && SC.enemies.bbElspeth.health === 4 && SC.enemies.bbElspeth.damage === 2 && SC.enemies.bbElspeth.horror === 2);
  ok('Elspeth 不能自动躲避且被击败时完全治愈', SC.enemies.bbElspeth.noAutoEvade === true
    && SC.enemies.bbElspeth.defeatHealsFully === true);
  ok('遭遇牌 30 张', SC.encounters.reduce((n, c) => n + c.quantity, 0) === 30);
  ok('混沌袋 17 个标记', SC.chaosBag.length === 17);
  ok('传家宝 3/3 承伤且只承玩家卡牌效果', E.CARDS['90018'].healthSoak === 3
    && E.CARDS['90018'].sanitySoak === 3 && E.CARDS['90018'].playerOnlySoak === true);
}

/* 开局 */
{
  const s = start();
  const p = s.players[0];
  ok('9 个记忆地点在场', inPlay(s).length === 9, inPlay(s).length);
  ok('8 个固定地点 + 1 个随机地点',
    ['tf_rivertown', 'tf_downtown', 'tf_easttown', 'tf_miskatonic', 'tf_northside', 'tf_velma', 'tf_curiositie', 'tf_townhall']
      .every((id) => inPlay(s).indexOf(id) >= 0)
    && SC.hooks && true);
  ok('每处记忆各 1 个资源', inPlay(s).every((id) => s.locations[id].memory === 1));
  ok('所有调查员从维尔玛小餐馆出发', p.location === 'tf_velma');
  ok('艾尔丝佩丝在珍品店', elspeth(s) && elspeth(s).location === 'tf_curiositie');
  ok('艾尔丝佩丝初始 8/8', elspeth(s).fight === 8 && elspeth(s).evade === 8);
  ok('随机地点是四个候选之一', ['tf_exhibit', 'tf_blackcave', 'tf_tracks', 'tf_police']
    .indexOf(s.flags.bbRandomLocation) >= 0);
  ok('地图双向连接：维尔玛 ↔ 商业区',
    s.locations.tf_velma.links.indexOf('tf_downtown') >= 0
    && s.locations.tf_downtown.links.indexOf('tf_velma') >= 0);
  ok('Agenda 0/8、Act 0 线索', s.agenda.doom === 0 && s.act.clues === 0);
}

/* 艾格尼丝收集记忆 */
{
  const s = start();
  const p = s.players[0];
  p.clues = 2;
  const slot = locAb(s, 'tf_velma', p, '收集本地点的记忆');
  ok('记忆地点提供快速组队能力', slot >= 0, slot);
  const r = E.act(s, { type: 'locationAbility', slot: slot }, 'medium');
  ok('花 2 线索收集维尔玛的记忆', r.ok && p.clues === 0 && s.locations.tf_velma.memory === 0);
  ok('艾格尼丝记忆 +1', s.agnesMemories === 1);
  ok('同一地点不能再次收集', locAb(s, 'tf_velma', p, '收集本地点的记忆') < 0);
}

/* 多人：2 线索/人 */
{
  const s = start(['medium', 'detective']);
  const p = s.players[0];
  p.clues = 1;
  s.players[1].clues = 3;
  s.players.forEach((x) => { x.location = 'tf_velma'; });
  const slot = locAb(s, 'tf_velma', p, '收集本地点的记忆');
  const r = E.act(s, { type: 'locationAbility', slot: slot }, 'medium');
  ok('两名调查员共花 4 线索', r.ok && p.clues === 0 && s.players[1].clues === 0);
}

/* 艾尔丝佩丝争夺：标记合计 6 */
{
  const s = start();
  const p = s.players[0];
  const e = elspeth(s);
  s.chaos = ['+1', '+1', '-4'];
  s.rng = () => 0;
  e.location = 'tf_curiositie';
  s.locations.tf_curiositie.memory = 1;
  SC.hooks.enemyPhaseEnd(s);
  ok('第一次敌军阶段末放置 1 个标记', s.locations.tf_curiositie.bbTokens.length === 1);
  SC.hooks.enemyPhaseEnd(s);
  ok('标记合计 2 尚未收集', s.locations.tf_curiositie.memory === 1 && s.elspethMemories === 0 && s.agnesMemories === 0);
  SC.hooks.enemyPhaseEnd(s);
  ok('合计 6 ≥ 6：艾尔丝佩丝收集记忆', s.locations.tf_curiositie.memory === 0);
  ok('翻背后弹出二选一', s.pendingChoice && s.pendingChoice.id === 'bb-elspeth-back'
    && s.pendingChoice.options.some((o) => o.key === 'takeMemory'));
  E.act(s, { type: 'choose', choice: 'takeMemory' }, p.id);
  ok('选择夺回记忆（艾格尼丝 +1、艾尔丝佩丝 -1）',
    s.agnesMemories === 1 && s.elspethMemories === 0);
  ok('收集时标记回袋、地点清空', s.locations.tf_curiositie.bbTokens.length === 0);
  ok('艾尔丝佩丝翻背攻击每人并横置',
    p.damage === 2 && p.horror === 2 && e.exhausted === true && e.engaged === false);
}

/* 无记忆地点的标记回袋 */
{
  const s = start();
  const e = elspeth(s);
  const L = s.locations.tf_velma;
  L.memory = 0;
  L.bbTokens = ['-2'];
  s.chaos = [];
  e.location = 'off-map';
  SC.hooks.enemyPhaseEnd(s);
  ok('无记忆地点标记回袋', L.bbTokens.length === 0 && s.chaos.length === 1);
}

/* 艾尔丝佩丝被击败：完全治愈并翻背攻击 */
{
  const s = start();
  const p = s.players[0];
  const e = elspeth(s);
  s.chaos = ['0'];
  E.helpers.damageEnemy(s, e, 99);
  ok('艾尔丝佩丝没有被击败，回满 4 血', e.health === 4 && e.defeated !== true);
  ok('翻背后攻击每名调查员后横置', p.damage === 2 && p.horror === 2 && e.exhausted === true);
  ok('艾尔丝佩丝仍在场', s.enemies.some((x) => x.elspeth));
}

/* 每收集 1 记忆 -1 战 -1 闪 */
{
  const s = start();
  s.elspethMemories = 3;
  ok('已收集 3 记忆后战/闪 5/5',
    SC.enemyFightBonus(s, elspeth(s)) === -3 && SC.enemyEvadeBonus(s, elspeth(s)) === -3);
}

/* 9 个记忆全部收集：R1 */
{
  const s = start();
  const p = s.players[0];
  const ids = inPlay(s);
  ids.forEach((id) => {
    p.location = id;
    p.clues = 2;
    const slot = locAb(s, id, p, '收集本地点的记忆');
    E.act(s, { type: 'locationAbility', slot: slot }, 'medium');
  });
  ok('9 个记忆全部被艾格尼丝收集', s.agnesMemories === 9 && s.elspethMemories === 0);
  ok('进入 R1', s.phase === 'ended' && s.resolution.result === 'win' && s.flags.bbResolution === 'R1');
}

/* 幕不能凭 0 线索直接推进 */
{
  const s = start();
  const p = s.players[0];
  const r = E.act(s, { type: 'advanceAct' }, p.id);
  ok('未收满 9 记忆时不能推进第一幕', r.ok === false && s.phase !== 'ended');
}

/* 背面结算选择获得 2 线索 */
{
  const s = start();
  const p = s.players[0];
  s.chaos = ['0'];
  const e = elspeth(s);
  e.health = 1;
  E.helpers.damageEnemy(s, e, 1);
  const before = p.clues;
  ok('没有可夺记忆时只提供 2 线索选项',
    s.pendingChoice && s.pendingChoice.options.length === 1 && s.pendingChoice.options[0].key === 'gainClues');
  E.act(s, { type: 'choose', choice: 'gainClues' }, p.id);
  ok('选择后艾格尼丝获得 2 线索', p.clues === before + 2 && e.health === 4);
}

/* 艾格尼丝被击败：R2 */
{
  const s = start();
  const p = s.players[0];
  E.helpers.defeatInvestigator(s, p, 'damage');
  ok('艾格尼丝被击败立即 R2', s.phase === 'ended' && s.flags.bbResolution === 'R2'
    && s.resolution.result === 'lose');
}

/* 议程到底：R2 选择 */
{
  const s = start();
  s.agenda.doom = s.agenda.max;
  E.helpers.advanceAgenda(s);
  ok('议程 8 毁灭进入 R2 结算选择', s.pendingResolution && s.pendingResolution.choices[0] === 'R2');
}

/* 令牌规则 */
{
  const s = start();
  s.agnesMemories = 2;
  ok('skull = -已收集记忆数', E.helpers.tokenMod(s, 'skull') === -2);
  ok('elder_thing = -6', E.helpers.tokenMod(s, 'elder_thing') === -6);
  ok('cultist = -2', E.helpers.tokenMod(s, 'cultist') === -2);
  ok('tablet = -3', E.helpers.tokenMod(s, 'tablet') === -3);
}

/* elder_thing：可选承伤换技能 */
{
  const s = start();
  const p = s.players[0];
  s.chaos = ['elder_thing'];
  E.helpers.runTestThen(s, 'will', 2, () => 0.1, { inv: p }, () => ({ ok: true }));
  ok('古神之物给出 1–3 点承伤选项',
    s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'scn:bbElder:1')
    && s.pendingChoice.options.some((o) => o.key === 'scn:bbElder:3'));
  E.act(s, { type: 'choose', choice: 'scn:bbElder:1' }, p.id);
  ok('选择 1 点伤害后本次检定 +2', p.damage === 1 && s.lastTest && s.lastTest.bonus === 2,
    s.lastTest && s.lastTest.bonus);
  const sLethal = start();
  const pl = sLethal.players[0];
  pl.damage = pl.maxHealth - 1;
  sLethal.chaos = ['elder_thing'];
  E.helpers.runTestThen(sLethal, 'will', 2, () => 0.1, { inv: pl }, () => ({ ok: true }));
  E.act(sLethal, { type: 'choose', choice: 'scn:bbElder:1' }, pl.id);
  ok('古神之物可直接承受致命伤害并触发被击败', pl.damage >= pl.maxHealth && pl.defeated === true
    && sLethal.phase === 'ended');
}

/* 90018 希波利尔传家宝：只承玩家卡牌效果的伤害/恐惧 */
{
  const s = start(['mediumP']);
  const p = s.players[0];
  E.enterAssetInPlay(s, p, '90018', {});
  const sa = (p.soakAssets || []).find((x) => x.id === '90018');
  E.helpers.takeDamage(s, p, 2);
  ok('非玩家卡牌伤害不会分配给传家宝', sa && sa.health === 3 && sa.sanity === 3 && p.damage === 2);
  E.helpers.takeDamage(s, p, 2, { playerCard: true });
  ok('玩家卡牌伤害可分配给传家宝', sa && sa.health === 1 && p.damage === 2);
  E.helpers.takeHorror(s, p, 2, { playerCard: true });
  ok('玩家卡牌恐惧可分配给传家宝', sa && sa.sanity === 1 && sa.health === 1);
}

/* 随机第 9 地点：按卡面底部连接符号与其他地点连接 */
{
  const s = start();
  SC.hooks.setup(s, { rng: () => 0.9 });
  ok('随机地点可抽到埃兹特里展厅', s.flags.bbRandomLocation === 'tf_exhibit');
  ok('展厅按绿色菱形连接河岸城与北区', s.locations.tf_exhibit.links.length === 2
    && s.locations.tf_exhibit.links.indexOf('tf_rivertown') >= 0
    && s.locations.tf_exhibit.links.indexOf('tf_northside') >= 0
    && s.locations.tf_exhibit.links.indexOf('tf_miskatonic') < 0
    && s.locations.tf_rivertown.links.indexOf('tf_exhibit') >= 0
    && s.locations.tf_northside.links.indexOf('tf_exhibit') >= 0);
  const s2 = start();
  let seq = [0.3, 0.3, 0.9];
  SC.hooks.setup(s2, { rng: () => seq.shift() });
  ok('随机地点可抽到火车轨道', s2.flags.bbRandomLocation === 'tf_tracks');
  ok('轨道按 T 符号连商业区/大学/珍品店，并按正文连北区', s2.locations.tf_tracks.links.length === 4
    && ['tf_northside', 'tf_downtown', 'tf_miskatonic', 'tf_curiositie']
      .every((id) => s2.locations.tf_tracks.links.indexOf(id) >= 0)
    && s2.locations.tf_easttown.links.indexOf('tf_tracks') < 0);
  const s3 = start();
  SC.hooks.setup(s3, { rng: () => 0 });
  ok('随机地点可抽到幽暗洞穴', s3.flags.bbRandomLocation === 'tf_blackcave');
  ok('洞穴按黄色圆环连接东城区与大学', s3.locations.tf_blackcave.links.length === 2
    && s3.locations.tf_blackcave.links.indexOf('tf_easttown') >= 0
    && s3.locations.tf_blackcave.links.indexOf('tf_miskatonic') >= 0
    && s3.locations.tf_easttown.links.indexOf('tf_blackcave') >= 0
    && s3.locations.tf_miskatonic.links.indexOf('tf_blackcave') >= 0);
}

/* 艾尔丝佩丝巡逻：多个等距记忆地点由玩家选择 */
{
  const s = start();
  const p = s.players[0];
  const e = elspeth(s);
  s.locations.tf_curiositie.memory = 0;
  E.runEnemyPhase(s);
  ok('巡逻遇到多个等距目标时弹出方向选择', s.pendingChoice && s.pendingChoice.kind === 'patrolChoice'
    && s.pendingChoice.options.length === 2
    && s.pendingChoice.options.some((o) => o.key === 'tf_downtown')
    && s.pendingChoice.options.some((o) => o.key === 'tf_miskatonic'),
    (s.pendingChoice && s.pendingChoice.options.map((o) => o.key).join(',')));
  E.act(s, { type: 'choose', choice: 'tf_downtown' }, p.id);
  ok('选择后艾尔丝佩丝移动到该方向', e.location === 'tf_downtown' && !s.pendingChoice);
}

/* 平行艾格尼丝 90017：5/2/2/3、8/6、血之代价 */
{
  const s = E.createInitial([], () => 0.1, { scenario: 'oa_90020', investigators: ['mediumP'] });
  const p = s.players[0];
  ok('平行艾格尼丝可参战', p.id === 'mediumP' && p.stats.will === 5 && p.stats.int === 2
    && p.maxHealth === 8 && p.maxSanity === 6);
  ok('平行艾格尼丝古神印记 +1', p.elderSignBonus === 1);
  ok('牌库含进阶传家宝与黑暗回忆', p.deck.indexOf('90018') >= 0 || p.hand.indexOf('90018') >= 0);
  const ag = E.INVESTIGATORS.find((x) => x.id === 'mediumP');
  ok('平行艾格尼丝 25 张常规牌组与 2 张署名', ag.deck.length === 27
    && ag.deck.filter((x) => x !== '90018' && x !== '90019').length === 25
    && ag.deck.filter((x) => x === 'calm').length === 2);
  p.resources = 5;
  p.flags.agnesBloodArmed = true;
  p.hand.push('90019');
  const res0 = p.resources;
  const deck0 = p.deck.filter((x) => x === '90019').length;
  E.act(s, { type: 'play', index: p.hand.lastIndexOf('90019') }, p.id, () => 0.2);
  ok('血之代价：受 1 伤害、费用 -2', p.damage === 1 && res0 - p.resources === 2);
  ok('血之代价：事件结算后洗回牌库', p.hand.indexOf('90019') < 0
    && p.discard.indexOf('90019') < 0
    && p.deck.filter((x) => x === '90019').length > deck0);
  ok('血之代价用后清除预备', p.flags.agnesBloodArmed === false);
  const s2 = E.createInitial([], () => 0.1, { scenario: 'oa_90020', investigators: ['mediumP'] });
  const p2 = s2.players[0];
  p2.hand = p2.hand.filter((x) => x !== '90019');
  p2.hand.push('90019');
  p2.horror = 0;
  E.act(s2, { type: 'endTurn' }, p2.id);
  ok('黑暗回忆：回合结束仍在手牌则受 2 恐惧并弃掉', p2.horror === 2
    && p2.hand.indexOf('90019') < 0 && p2.discard.indexOf('90019') >= 0);
}

console.log('\n' + (fail ? 'FAIL ' : 'PASS ') + pass + '/' + (pass + fail));
process.exit(fail ? 1 : 0);
