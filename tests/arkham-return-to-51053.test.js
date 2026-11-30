/* 51053《重返迷失时空》1:1 验收：51054/51055/51056/51057–51060 与官方设置 */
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
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-dunwich.js',
  'arkham-official-fidelity.js', 'arkham-official-return-to.js',
  'arkham-official-return-to-locations.js', 'arkham-official-return-to-locations-extra.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const SC = E.SCENARIOS.oa_51053;
const make = (flags, players) => {
  const st = E.createInitial([], () => 0.2, { scenario: 'oa_51053', investigators: players || ['detective', 'scholar'] });
  Object.assign(st.flags, flags || {});
  SC.hooks.setup(st, {});
  return st;
};
const locId = (card) => Object.keys(SC.locations).find((k) => String(SC.locations[k].cardId) === String(card));
const L57 = locId('51057');
const L58 = locId('51058');
const L59 = locId('51059');
const L60 = locId('51060');
const choose = (st, key) => E.act(st, { type: 'choose', choice: key }, (st.pendingChoice && st.pendingChoice.inv) || st.inv.id, () => 0.1);

const st = make();
ok('非仪式完成：场景 2a 仍是基础《超越领域》02317', st.actDefs[1].id === '02317', st.actDefs[1].id);
ok('密谋 3a 替换为 51054《突破(版本二)》/6', st.agenda.stages[2].id === '51054' && st.agenda.stages[2].doom === 6,
  st.agenda.stages[2].id + '/' + st.agenda.stages[2].doom);
ok('51057 彼端领域设置时在场，隐藏 9 线索 0', st.locations[L57] && st.locations[L57].inPlay !== false
  && st.locations[L57].shroud === 9 && st.locations[L57].clues === 0);
ok('犹格·索托斯开局生成在彼端领域', st.enemies.some((e) => e.name === '犹格·索托斯' && e.location === L57));
ok('51058/51059/51060 开局都不在场', [L58, L59, L60].every((id) => st.locations[id].inPlay === false));
ok('51058 隐藏 3 线索 1 / 51059 隐藏 3 线索 4 / 51060 隐藏 3 线索 1',
  st.locations[L58].shroud === 3 && st.locations[L58].clues === 1
  && st.locations[L59].shroud === 3 && st.locations[L59].clues === 4
  && st.locations[L60].shroud === 3 && st.locations[L60].clues === 1);
ok('新遭遇组加入 51058–51060，且没有“低语/阴影中的手”',
  ['51058', '51059', '51060'].every((c) => (st.encounter.deck.concat(st.encounter.discard)).some((x) => String(x.id) === c))
  && !(st.encounter.deck.concat(st.encounter.discard)).some((x) => x.name === '低语' || x.name === '阴影中的手'));

const sAction = make({ ritualCompleted: true });
sAction.act.progress = 4;
sAction.players.forEach((p) => { p.clues = 4; });
const advanceToAct2 = E.act(sAction, { type: 'advanceAct' }, sAction.inv.id);
ok('51055 行动前提：真实推进到第 2 幕并载入 51055', sAction.act.stage === 2
  && sAction.act.cardId === '51055', sAction.act.stage + '/' + sAction.act.cardId);
sAction.encounter.deck = [
  { id: '51058', type: 'location', name: '难以理解的阶梯' },
  { id: '51059', type: 'location', name: '高耸辉地' },
  { id: '51060', type: 'location', name: '不稳定的漩涡' }
];
const act2 = E.act(sAction, { type: 'actAbility' }, sAction.inv.id);
ok('51055 行动：弃遭遇顶 3 张并列出地点', act2.ok && sAction.pendingChoice
  && sAction.pendingChoice.id === 'rt51053-act2-location'
  && sAction.pendingChoice.options.length === 3, act2.msg || '');
const chooseKey = sAction.pendingChoice.options[0].key;
choose(sAction, chooseKey);
ok('51055 行动：所选地点显现并从遭遇弃牌堆移除', sAction.locations[L58].inPlay === true
  && !(sAction.encounter.discard || []).some((c) => String(c.id) === '51058')
  && (sAction.encounter.discard || []).some((c) => String(c.id) === '51059'));

const ritual = make({ ritualCompleted: true });
ok('51054 的密谋 3a 替换不依赖仪式状态：仪式完成时仍是 51054/6', ritual.agenda.stages[2].id === '51054'
  && ritual.agenda.stages[2].doom === 6, ritual.agenda.stages[2].id + '/' + ritual.agenda.stages[2].doom);
ok('仪式完成：场景 2a 换为 51055《超越领域(版本二)》', ritual.actDefs[1].id === '51055' && ritual.actDefs[1].name.indexOf('版本二') >= 0,
  ritual.actDefs[1].id);
const transition = make({ ritualCompleted: true });
transition.act.progress = 4;
transition.players.forEach((p) => { p.clues = 4; p.location = locId('02316'); });
const adv2 = E.act(transition, { type: 'advanceAct' }, transition.inv.id);
ok('仪式完成时真正推进到第 2 幕，幕标签与卡面同步为 51055', adv2.ok && transition.act.stage === 2
  && transition.act.label === '超越领域(版本二)' && transition.act.cardId === '51055',
  transition.act.stage + '/' + transition.act.label + '/' + transition.act.cardId + '/' + (adv2.msg || 'ok'));
const edge = locId('02321');
const beforeSeth = ritual.enemies.filter((e) => e.name === '赛斯·毕晓普').length;
ritual.locations[edge].inPlay = true;
ritual.locations[edge].revealed = true;
ritual.act.stage = 2;
ritual.actDefs = ritual.actDefs;
H.runScenarioHook(ritual, 'actAdvanced', { from: 2, stage: 3 });
ok('仪式完成：进入宇宙的边缘后生成赛斯·毕晓普', ritual.enemies.filter((e) => e.name === '赛斯·毕晓普').length === beforeSeth + 1);
const seth = ritual.enemies.find((e) => e.name === '赛斯·毕晓普');
ok('赛斯 5/5/4，伤害 1 恐惧 1，反击与精英', seth && seth.fight === 5 && seth.evade === 5 && seth.maxHealth === 4
  && seth.damage === 1 && seth.horror === 1 && seth.retaliate && seth.elite);
ok('赛斯生成在宇宙的边缘', seth && seth.location === edge, seth && seth.location);

const yog = st.enemies.find((e) => e.name === '犹格·索托斯');
const hp = yog.health;
ok('犹格在彼端领域不能受到伤害', H.damageEnemy(st, yog, 3) === 0 && yog.health === hp, yog.health);
const at = yog.location;
H.enterEnemyLocation(st, yog, locId('02320'));
ok('犹格不能离开彼端领域', yog.location === at, yog.location);
st.inv.location = at;
const evadeYog = E.act(st, { type: 'evade', enemy: yog.id }, st.inv.id);
ok('犹格不能被闪避（02323 noEvade / 51057 免疫玩家卡效果）', !evadeYog.ok && /不能闪避/.test(evadeYog.msg || ''), evadeYog.msg || '');
const farYog = make();
const yFar = farYog.enemies.find((e) => e.name === '犹格·索托斯');
yFar.location = edge;
yFar.health = 20;
ok('犹格在彼端领域外同样不能受到伤害', H.damageEnemy(farYog, yFar, 3) === 0 && yFar.health === 20, yFar.health);

st.agenda.stage = 3;
const hor = st.inv.horror;
H.runScenarioHook(st, 'encounterMoved', { inv: st.inv, from: edge, to: locId('02325') });
ok('51054 正面：遭遇效果移动后受 1 恐惧', st.inv.horror === hor + 1, st.inv.horror);
const hCard = st.inv.horror;
H.runScenarioHook(st, 'enterLocation', { inv: st.inv, from: locId('02325'), to: edge, via: 'card' });
ok('51054 正面：玩家卡牌效果移动不触发', st.inv.horror === hCard, st.inv.horror);
H.runScenarioHook(st, 'enterLocation', { inv: st.inv, from: edge, to: locId('02325'), via: 'effect' });
ok('51054 正面：引擎 effect 移动同样触发 1 恐惧', st.inv.horror === hCard + 1, st.inv.horror);

const s2 = make();
const y2 = s2.enemies.find((e) => e.name === '犹格·索托斯');
s2.locations[edge].inPlay = true;
s2.locations[edge].revealed = true;
s2.agenda.stage = 3;
H.advanceAgenda(s2);
ok('51054 背面：推进到密谋 4a 时犹格移到宇宙的边缘', s2.agenda.stage === 4 && y2.location === edge, y2.location);
ok('51054 背面：不会重复生成旧版犹格', s2.enemies.filter((e) => e.name === '犹格·索托斯').length === 1);
ok('51054 背面：彼端领域从游戏中移除', !s2.locations[L57]);
ok('51054 背面：彼端领域记入 gameRemoved', Array.isArray(s2.gameRemoved) && s2.gameRemoved.indexOf('51057') >= 0,
  JSON.stringify(s2.gameRemoved));

const s3 = make();
const i3 = s3.inv;
i3.deck = i3.deck || [];
i3.discard = i3.discard || [];
for (let i = 0; i < 10; i++) i3.deck.push('01000');
const d3 = i3.discard.length;
H.runEncounterEffect('rt51053_51058', s3, { id: '51058', name: '难以理解的阶梯' }, () => 0.2, i3);
ok('51058 显现：地点入场并弃牌库顶 3 张', s3.locations[L58].inPlay !== false && i3.discard.length === d3 + 3, i3.discard.length - d3);

const s4 = make();
H.runEncounterEffect('rt51053_51059', s4, { id: '51059', name: '高耸辉地' }, () => 0.2, s4.inv);
ok('51059 显现：弹出“放毁灭或受 2 伤害”选择', s4.pendingChoice && s4.pendingChoice.id === 'rt51053-51059-reveal');
choose(s4, 'doom');
ok('51059 显现：选择放毁灭后地点 +1 毁灭', s4.locations[L59].doom === 1, s4.locations[L59].doom);
const failState = make();
failState.inv.location = L59;
failState.locations[L59].inPlay = true;
const clues0 = failState.locations[L59].clues;
H.runScenarioHook(failState, 'testResolved', { inv: failState.inv, success: false, stat: 'will' });
ok('51059 强制：在本地点检定失败后弹出选择', failState.pendingChoice && failState.pendingChoice.id === 'rt51053-51059-fail');
choose(failState, 'doom');
ok('51059 强制：翻 1 线索为毁灭', failState.locations[L59].clues === clues0 - 1 && failState.locations[L59].doom === 1,
  failState.locations[L59].clues + '/' + failState.locations[L59].doom);
const disc59 = make();
disc59.inv.location = L59;
disc59.locations[L59].inPlay = true;
H.runScenarioHook(disc59, 'testResolved', { inv: disc59.inv, success: false, stat: 'will' });
choose(disc59, 'discard');
ok('51059 强制：弃掉地点后进入遭遇弃牌堆并复位线索', disc59.locations[L59].inPlay === false
  && disc59.locations[L59].clues === clues0
  && (disc59.encounter.discard || []).some((c) => String(c.id) === '51059'));

const s5 = make();
s5.locations[locId('02324')].inPlay = true;
H.runEncounterEffect('rt51053_51060', s5, { id: '51060', name: '不稳定的漩涡' }, () => 0.2, s5.inv);
ok('51060 显现：地点入场并弃掉空间裂缝', s5.locations[L60].inPlay !== false
  && s5.locations[locId('02324')] && s5.locations[locId('02324')].inPlay === false
  && (s5.encounter.discard || []).some((c) => String(c.id) === '02324'));
s5.inv.location = L60;
H.runScenarioHook(s5, 'playerTurnEnd', { inv: s5.inv });
ok('51060 强制：回合结束弹出抽遭遇/洗回牌库', s5.pendingChoice && s5.pendingChoice.id === 'rt51053-51060-end');
choose(s5, 'shuffle');
ok('51060 强制：洗回遭遇牌库后地点离场但保留定义', s5.locations[L60] && s5.locations[L60].inPlay === false
  && s5.encounter.deck.some((x) => String(x.id) === '51060'));
const re60 = { key: 'rt51053_51060', id: '51060', name: s5.locations[L60].name, type: 'location', effect: 'rt51053_51060' };
H.runEncounterEffect('rt51053_51060', s5, re60, () => 0.1, s5.inv);
ok('51060 洗回后可再次显现并复位为 1 线索', s5.locations[L60].inPlay === true && s5.locations[L60].revealed === true
  && s5.locations[L60].clues === 1, s5.locations[L60].inPlay + '/' + s5.locations[L60].clues);

const sN = make();
sN.inv.assets.push('51052');
sN.inv.assetInstances.push({ id: '51052', exhausted: false });
const nFlow = { statKey: 'combat', token: '-2', tokenSymbol: false, rng: (() => { let n = 0; return () => [0.1, 0.9][n++ % 2]; })(), opts: {}, scNow: {} };
ok('51053 里内奥米仍可取消并重抽', SC.testTokenOptions(sN, nFlow, sN.inv).some((o) => o.key === 'scn:naomi'));
SC.testTokenChoice(sN, nFlow, sN.inv, 'scn:naomi');
ok('51053 里内奥米使用后横置', sN.inv.assetInstances.find((a) => a.id === '51052').exhausted === true);

const s8 = make();
s8.locations[L58].inPlay = true;
s8.locations[L58].links = [L57];
s8.inv.location = L58;
H.moveInvestigator(s8, s8.inv, L57, { via: 'move' });
ok('51058 强制：离开后弹出“受恐惧/弃地点”选择', s8.inv.location === L57
  && s8.pendingChoice && s8.pendingChoice.id === 'rt51053-51058-leave', s8.inv.location);
const hor58 = s8.inv.horror;
choose(s8, 'horror');
ok('51058 强制：选择恐惧后受 2 恐惧', s8.inv.horror === hor58 + 2, s8.inv.horror);

const s8b = make();
s8b.locations[L58].inPlay = true;
s8b.locations[L58].links = [L57];
s8b.inv.location = L58;
H.moveInvestigator(s8b, s8b.inv, L57, { via: 'move' });
choose(s8b, 'discard');
ok('51058 强制：弃掉地点后进入遭遇弃牌堆', s8b.locations[L58].inPlay === false
  && (s8b.encounter.discard || []).some((c) => String(c.id) === '51058'), s8b.inv.location);

const s9 = make();
s9.inv.location = L57;
const realThen = H.runTestThen;
H.runTestThen = (state, stat, diff, rng, opts, cb) => cb(true);
const blocked57 = H.moveInvestigator(s9, s9.inv, locId('02320'), { via: 'move' });
ok('51057 离开前弹出意志/敏捷(3)选择', blocked57 === false && s9.pendingChoice
  && s9.pendingChoice.id === 'rt51053-51057-leave');
const to57 = locId('02320');
s9.pendingChoice = null;
SC.hooks.choiceResolved(s9, { id: 'rt51053-51057-leave', choice: 'will', invId: s9.inv.id, data: { toId: to57 } });
H.runTestThen = realThen;
ok('51057 检定成功后才完成移动', s9.inv.location === to57, s9.inv.location);

const s10 = make();
s10.inv.location = L57;
const realThen2 = H.runTestThen;
H.runTestThen = (state, stat, diff, rng, opts, cb) => cb(false);
H.moveInvestigator(s10, s10.inv, locId('02320'), { via: 'move' });
s10.pendingChoice = null;
SC.hooks.choiceResolved(s10, { id: 'rt51053-51057-leave', choice: 'agi', invId: s10.inv.id, data: { toId: locId('02320') } });
H.runTestThen = realThen2;
ok('51057 检定失败则取消移动', s10.inv.location === L57, s10.inv.location);

const s57f = make();
s57f.inv.location = locId('02320');
s57f.flags.rt51053LeaveBypass = true;
H.moveInvestigator(s57f, s57f.inv, locId('02321'), { via: 'effect' });
ok('51057 强制效果把调查员移到另一个次元时改为彼端领域，且不受离场费用/取消影响',
  s57f.inv.location === L57 && !s57f.pendingChoice, s57f.inv.location);

const s6 = make();
const y6 = s6.enemies.find((e) => e.name === '犹格·索托斯');
const x6 = H.spawnEnemy(s6, 'rt51053Seth', edge);
x6.location = y6.location;
y6.health = 10;
SC.hooks.enemyMoved(s6, { enemy: x6, from: edge, to: y6.location });
ok('赛斯与犹格同地点后赛斯被吞噬，犹格治愈 6', !s6.enemies.some((e) => e.name === '赛斯·毕晓普') && y6.health === 16, y6.health);

const s7 = make();
s7.phase = 'enemy';
const x7 = H.spawnEnemy(s7, 'rt51053Seth', s7.inv.location);
s7.inv.damage = 0;
s7.inv.horror = 0;
H.runScenarioHook(s7, 'enemyAttacked', { enemy: x7, target: s7.inv, damage: 1, horror: 1 });
ok('赛斯攻击后弹出“移动/额外 2 伤害”选择', s7.pendingChoice && s7.pendingChoice.id === 'rt51053-seth-attack');
choose(s7, 'damage');
ok('赛斯攻击：选择额外伤害后受到 2 点', s7.inv.damage === 2, s7.inv.damage);

const sDim = make();
const trav = H.spawnEnemy(sDim, 'traveler', locId('02324'));
H.enterEnemyLocation(sDim, trav, locId('02320'));
ok('51057 强制敌人移到另一个次元时改为彼端领域', trav.location === L57, trav.location);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);



