/* Smoke and Mirrors 12133 手工化核心测试 */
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
  'arkham-official-aon.js', 'arkham-official-read-or-die.js',
  'arkham-official-parallel-roland.js', 'arkham-official-by-the-book.js',
  'arkham-official-smoke-and-mirrors.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_12133;

const s = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p = s.players[0];

ok('12133 已手工化', SC.fidelity === 'manual');
ok('9 个地点在场', Object.keys(s.locations).filter((id) => s.locations[id].inPlay !== false).length === 9);
ok('随机商业区/住宅区各 1 个', s.flags.downtownId && s.flags.uptownId
  && s.locations[s.flags.downtownId].inPlay && s.locations[s.flags.uptownId].inPlay
  && !s.locations[s.flags.downtownId === 'smoke_downtown1' ? 'smoke_downtown2' : 'smoke_downtown1'].inPlay);
ok('俄洛寇斯在河岸区且为烈焰之母面', (() => {
  const e = s.enemies.find((x) => x.key === 'smokeElokoss');
  return e && e.location === 'smoke_easttown' && e.side === 'mother' && e.massive && e.elite;
})());
ok('单人领队获得 3 个线索', p.clues === 3);
ok('阿米蒂奇博士不占盟友槽', (p.assetInstances || []).some((a) => a.cardId === '12115' && a.slot === null && a.story));
ok('开局两张面朝下嫌疑人卡', Object.keys(s.locations).filter((id) => s.locations[id].smokeUnder).length === 2);
ok('商业区与南区各有一张', s.locations[s.flags.downtownId].smokeUnder && s.locations.smoke_southside.smokeUnder);
ok('Act 目标 6 名精英', SC.act[0].autoAdvance && SC.act[0].resolution === 'R1');
ok('Agenda 1 doom 10 / 2 doom 8', s.agenda.max === 10 && SC.agenda[1].doom === 8);

// 地点能力：组队翻卡
const locId = s.flags.downtownId;
p.location = locId;
const abilities = SC.locationAbilitiesFor(s, s.locations[locId], p);
ok('商业区有翻面朝下卡能力', abilities.some((a) => a.label.indexOf('翻开') >= 0));
const before = p.actions;
const res = E.act(s, { type: 'locationAbility', slot: abilities.findIndex((a) => a.label.indexOf('翻开') >= 0) }, 'detective');
ok('翻卡消耗 2 线索和 1 行动', res.ok && p.clues === 1 && p.actions === before - 1);
const opened = s.enemies.find((e) => e.key === 'smokeDavid' || e.key === 'smokeCornelia' || e.key === 'smokeEarl' || e.key === 'smokeAbigail');
ok('翻开后嫌疑人在场且精英', opened && opened.elite && opened.location === locId, opened && opened.name);

// 六名精英推进
SC.hooks.enemyDefeated(s, { enemy: { key: 'smokeDavid', name: '大卫', elite: true, cardId: '12139', victory: 1 } });
for (let i = 0; i < 5; i++) {
  SC.hooks.enemyDefeated(s, { enemy: { key: 'x' + i, name: '精英' + i, elite: true, cardId: 'x' + i, victory: 1 } });
}
ok('六名精英后进入 R1', s.pendingResolution && s.pendingResolution.choices[0] === 'R1', s.pendingResolution && s.pendingResolution.title);

// 俄洛寇斯五线索 -> R2
const s2 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p2 = s2.players[0];
const el = s2.enemies.find((x) => x.key === 'smokeElokoss');
p2.location = 'smoke_easttown';
el.side = 'embers';
el.hunter = false;
el.noAoO = true;
el.cannotMove = true;
p2.clues = 20;
const slot = SC.locationAbilitiesFor(s2, s2.locations.smoke_easttown, p2).findIndex((a) => a.label.indexOf('俄洛寇斯') >= 0);
for (let i = 0; i < 5; i++) E.act(s2, { type: 'locationAbility', slot }, 'detective');
ok('俄洛寇斯 5 线索进入 R2', el.clues === 5 && s2.pendingResolution && s2.pendingResolution.choices[0] === 'R2');

// 烈焰之母面没有五线索快速行动
const sMother = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const pMother = sMother.players[0];
pMother.location = 'smoke_easttown';
const motherAbs = SC.locationAbilitiesFor(sMother, sMother.locations.smoke_easttown, pMother);
ok('烈焰之母面没有五线索行动', !motherAbs.some((a) => a.label.indexOf('俄洛寇斯') >= 0));

// 议程 1 背面发印记、回合结束伤害
const s3 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
SC.hooks.agendaAdvanced(s3, { stage: 2, from: 1 });
ok('议程1背面每人获得印记', s3.players[0].threats.some((t) => t.smokeMark));
const hp = s3.players[0].damage;
SC.hooks.playerTurnEnd(s3, { inv: s3.players[0] });
ok('印记回合结束造成1伤害', s3.players[0].damage === hp + 1);

// 地点被动：河岸区调查额外花1行动
ok('河岸区调查费用为2', s3.locations.smoke_waterfront.investigateCost === 2);

// 火！在调查阶段末逐张烧伤
const s4 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p4 = s4.players[0];
p4.location = 'smoke_uptown2';
p4.assetInstances.push({ id: 'testAsset', name: '测试资产', story: false, damage: 0, health: 3 });
s4.locations.smoke_uptown2.smokeFire = true;
SC.hooks.investigationEnded(s4);
ok('火！对调查员造成1点直接伤害', p4.damage === 1, p4.damage);
ok('火！对有生命资产各造成1点伤害', (p4.assetInstances.find((a) => a.id === 'testAsset') || {}).damage === 1);

// 奥术锁：进出额外花1行动
const s5 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p5 = s5.players[0];
p5.location = 'smoke_uptown2';
p5.actions = 3;
s5.locations.smoke_uptown2.smokeLock = true;
const moveLock = E.act(s5, { type: 'move', to: 'smoke_downtown2' }, 'detective');
ok('奥术锁离开地点额外花1行动', moveLock.ok && p5.location === 'smoke_downtown2' && p5.actions === 1, p5.actions);

// 倦怠：回合开始弃顶并选择封锁类型
const s6 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p6 = s6.players[0];
p6.threats.push({ id: 'l', name: '倦怠', smokeLangour: true });
p6.deck = ['10013', '01030'];
SC.hooks.turnStart(s6, { inv: p6 });
ok('倦怠回合开始弹出类型选择', s6.pendingChoice && s6.pendingChoice.id === 'smokeLangour' && p6.deck.length === 1);
E.act(s6, { type: 'choose', choice: 'event' }, 'detective');
ok('倦怠封锁选择的类型', p6.smokeLockType === 'event' && p6.smokeLockRound === s6.round && SC.cardTypeBlocked(s6, p6, E.CARDS['10002']) === true);

// 东城区最后线索：检索盟友并付费打出
const s7 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p7 = s7.players[0];
p7.location = 'smoke_easttown';
p7.resources = 5;
p7.deck = ['10119', '01030'];
s7.locations.smoke_easttown.clues = 0;
SC.hooks.investigate(s7, { success: true, location: s7.locations.smoke_easttown, inv: p7 });
ok('东城区弹出盟友选择', s7.pendingChoice && s7.pendingChoice.id === 'smokeEastAlly' && s7.pendingChoice.options.some((o) => o.key === '10119'));
E.act(s7, { type: 'choose', choice: '10119' }, 'detective');
ok('东城区盟友付费入场', (p7.assetInstances || []).some((a) => a.id === '10119') && p7.resources === 4);

// 安静校园：弃牌堆书籍/法术费用 -2
const s8 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p8 = s8.players[0];
p8.location = 'smoke_miskatonic_quiet';
p8.resources = 5;
p8.discard = ['10013'];
const quietSlot = SC.locationAbilitiesFor(s8, s8.locations.smoke_miskatonic_quiet, p8).findIndex((a) => a.label.indexOf('弃牌堆') >= 0);
ok('安静校园有弃牌堆检索行动', quietSlot >= 0);
E.act(s8, { type: 'locationAbility', slot: quietSlot }, 'detective');
ok('安静校园弹出弃牌堆选择', s8.pendingChoice && s8.pendingChoice.id === 'smokeQuiet');
E.act(s8, { type: 'choose', choice: '10013' }, 'detective');
ok('安静校园费用 -2 后入场', (p8.assetInstances || []).some((a) => a.id === '10013') && p8.resources === 5, p8.resources);

// 暴雨逐点二选一
const s9 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p9 = s9.players[0];
s9.chaos = ['-1'];
p9.actions = 3;
p9.clues = 2;
E.helpers.runEncounterEffect('smokeDownpour', s9, {}, () => 0.99, p9);
ok('暴雨失败弹出选择', s9.pendingChoice && s9.pendingChoice.id === 'smokeDownpour');
const beforeActions = p9.actions;
E.act(s9, { type: 'choose', choice: 'action' }, 'detective');
ok('暴雨选择失去行动', p9.actions === beforeActions - 1 && s9.pendingChoice && s9.pendingChoice.id === 'smokeDownpour');
E.act(s9, { type: 'choose', choice: 'clue' }, 'detective');
ok('暴雨第二点选择放线索并结算完', p9.clues === 1 && p9.actions === 2 && !s9.pendingChoice);

// 不谐之音选择类型弃牌
const s10 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p10 = s10.players[0];
s10.chaos = ['auto'];
p10.actions = 3;
p10.hand = ['10002', '10013'];
E.helpers.runEncounterEffect('smokeDissonance', s10, {}, () => 0.99, p10);
ok('不谐之音弹类型选择', s10.pendingChoice && s10.pendingChoice.id === 'smokeDissonance');
E.act(s10, { type: 'choose', choice: 'event' }, 'detective');
ok('不谐之音弃掉事件手牌', p10.hand.length === 1 && p10.actions === 2);

// 有毒浓烟：意志/敏捷二选一，敏捷键为 agi
const s11 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p11 = s11.players[0];
s11.chaos = ['-3'];
E.helpers.runEncounterEffect('smokeNoxiousSmoke', s11, {}, () => 0.99, p11);
ok('有毒浓烟弹出属性选择', s11.pendingChoice && s11.pendingChoice.id === 'smokeNoxious'
  && s11.pendingChoice.options.some((o) => o.key === 'agi'));
E.act(s11, { type: 'choose', choice: 'agi' }, 'detective');
ok('有毒浓烟敏捷检定使用 agi', s11.lastTest && s11.lastTest.stat === 'agi' && s11.lastTest.by === 4 && p11.damage === 4, s11.lastTest && s11.lastTest.stat);

// 夜鹰：同地点四属性 -1
const s12 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p12 = s12.players[0];
p12.location = 'smoke_southside';
E.helpers.spawnEnemy(s12, 'smokeWhippoorwill', 'smoke_southside');
ok('夜鹰使同地点四属性 -1', ['will', 'int', 'combat', 'agi'].every((k) => E.helpers.totalStat(s12, p12, k) === ({ will: 3, int: 3, combat: 3, agi: 1 })[k]),
  ['will', 'int', 'combat', 'agi'].map((k) => E.helpers.totalStat(s12, p12, k)).join('/'));

// 女王骑士受伤反伤俄洛寇斯；火焰先驱攻击后治疗同地点敌人
const knight = E.helpers.spawnEnemy(s12, 'smokeKnight', 'smoke_southside');
const el12 = s12.enemies.find((e) => e.key === 'smokeElokoss');
const elBefore = el12.health;
SC.hooks.enemyDamaged(s12, { enemy: knight });
ok('女王骑士受伤对俄洛寇斯造成1伤害', el12.health === elBefore - 1, el12.health);
const herald = E.helpers.spawnEnemy(s12, 'smokeHerald', 'smoke_southside');
knight.health = Math.max(0, knight.maxHealth - 2);
SC.hooks.enemyAttacked(s12, { enemy: herald });
ok('火焰先驱攻击后治疗同地点敌人', knight.health === knight.maxHealth - 1, knight.health);

// 不自然衰败：资产放 doom 或受 2 伤害
const s13 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p13 = s13.players[0];
p13.assetInstances.push({ id: 'testAsset13', name: '测试资产', story: false, damage: 0 });
s13.chaos = ['-3'];
E.helpers.runEncounterEffect('smokeUnnaturalDecay', s13, {}, () => 0.99, p13);
ok('不自然衰败弹出 doom/伤害选择', s13.pendingChoice && s13.pendingChoice.id === 'smokeUnnatural');
E.act(s13, { type: 'choose', choice: 'doom' }, 'detective');
E.act(s13, { type: 'choose', choice: '0' }, 'detective');
ok('不自然衰败在资产放 doom', (p13.assetInstances.find((a) => a.id === 'testAsset13') || {}).doom === 1 && p13.damage === 0);

// 地点附属与卡牌移动额外行动
const s14 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p14 = s14.players[0];
p14.location = 'smoke_northside';
p14.actions = 3;
E.helpers.runEncounterEffect('smokeArcaneLock', s14, {}, () => 0.99, p14);
ok('奥术锁写入地点附属栏', (s14.attachments || []).some((a) => a.cardId === '12157' && a.targetId === 'smoke_northside'));
const movedByCard = E.helpers.moveInvestigator(s14, p14, 'smoke_miskatonic_quiet', { via: 'card' });
ok('卡牌移动也支付奥术锁1行动', movedByCard && p14.actions === 2, p14.actions);

// 老式魔法商店：从牌库顶9张中选择
E.registerContent({ cards: { smokeTestSpell: { id: 'smokeTestSpell', name: '测试法术', type: 'asset', cost: 2, traits: '法术' } } });
const s15 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p15 = s15.players[0];
p15.location = 'smoke_uptown2';
p15.deck = ['smokeTestSpell', 'smokeTestSpell', '01030'];
const shopSlot = SC.locationAbilitiesFor(s15, s15.locations.smoke_uptown2, p15).findIndex((a) => a.label.indexOf('检索牌库顶9张') >= 0);
E.act(s15, { type: 'locationAbility', slot: shopSlot }, 'detective');
ok('魔法商店弹出顶部9张选择', s15.pendingChoice && s15.pendingChoice.id === 'smokeShop' && s15.pendingChoice.options.length === 2);
E.act(s15, { type: 'choose', choice: 'smokeTestSpell' }, 'detective');
ok('魔法商店选择后加入手牌并洗牌', p15.hand.indexOf('smokeTestSpell') >= 0 && p15.deck.length === 2);

// 南区：两名调查员逐张分配3张
const s16 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective', 'scholar'] });
const a16 = s16.players[0], b16 = s16.players[1];
a16.location = 'smoke_southside'; b16.location = 'smoke_southside';
a16.actions = 2;
const southSlot = SC.locationAbilitiesFor(s16, s16.locations.smoke_southside, a16).findIndex((x) => x.label.indexOf('合计抽3张') >= 0);
E.act(s16, { type: 'locationAbility', slot: southSlot }, 'detective');
ok('南区弹出逐张分配选择', s16.pendingChoice && s16.pendingChoice.id === 'smokeSouthside' && s16.pendingChoice.options.length === 2);
E.act(s16, { type: 'choose', choice: b16.id }, 'detective');
ok('南区第一张分给二号', b16.hand.length > 0 && s16.pendingChoice && s16.pendingChoice.id === 'smokeSouthside');

// 流氓帮派：无资源则立即攻击
const s17 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p17 = s17.players[0];
const rogue = E.helpers.spawnEnemy(s17, 'smokeRogue', p17.location);
p17.resources = 0;
SC.hooks.enemyEngaged(s17, { enemy: rogue, inv: p17 });
ok('流氓帮派无资源时攻击', p17.damage >= 1, p17.damage);

// 空中追逐：移动到调查员地点并交战攻击
const s18 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p18 = s18.players[0];
p18.location = 'smoke_southside';
const cantor = E.helpers.spawnEnemy(s18, 'smokeCantor', 'smoke_waterfront');
E.helpers.runEncounterEffect('smokeAerial', s18, {}, () => 0.99, p18);
ok('空中追逐敌人移动并交战', cantor.location === 'smoke_southside' && cantor.engagedWith.indexOf(p18.id) >= 0,
  cantor.location + '/' + JSON.stringify(cantor.engagedWith));

// 异界幻象：意志/智力二选一
const sE = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const pE = sE.players[0];
pE.hand = ['10002', '10013', '10020'];
sE.chaos = ['-3'];
E.helpers.runEncounterEffect('smokeExtraplanar', sE, {}, () => 0.99, pE);
ok('异界幻象弹出属性选择', sE.pendingChoice && sE.pendingChoice.id === 'smokeExtraplanarAttr');
E.act(sE, { type: 'choose', choice: 'int' }, 'detective');
ok('异界幻象可选智力检定', sE.lastTest.stat === 'int' && pE.hand.length === 2 && pE.damage === 1);

// 狂乱冲动：逐点选择随机弃牌或失资源
const sW = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const pW = sW.players[0];
pW.hand = ['10002', '10013']; pW.resources = 3;
sW.chaos = ['-2'];
E.helpers.runEncounterEffect('smokeWildCompulsion', sW, {}, () => 0.99, pW);
ok('狂乱冲动弹出逐点选择', sW.pendingChoice && sW.pendingChoice.id === 'smokeWild');
E.act(sW, { type: 'choose', choice: 'resource' }, 'detective');
ok('狂乱冲动失资源', pW.resources === 2 && pW.hand.length === 2);
const sW2 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const pW2 = sW2.players[0];
pW2.hand = ['10002', '10013']; pW2.resources = 0;
sW2.chaos = ['-2'];
E.helpers.runEncounterEffect('smokeWildCompulsion', sW2, {}, () => 0.99, pW2);
E.act(sW2, { type: 'choose', choice: 'discard' }, 'detective');
ok('狂乱冲动随机弃牌', pW2.hand.length === 1);

// 圣玛丽医院：可选同地点其他调查员/盟友
const sH = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective', 'scholar'] });
const pH = sH.players[0], qH = sH.players[1];
pH.location = 'smoke_uptown1'; qH.location = 'smoke_uptown1';
pH.damage = 2; qH.damage = 1;
pH.assetInstances.push({ id: 'healAlly', name: '受伤盟友', story: false, slot: 'ally', damage: 1 });
const healAb = SC.locationAbilitiesFor(sH, sH.locations.smoke_uptown1, pH).find((a) => a.label.indexOf('治愈') >= 0);
healAb.use(sH, pH, sH.locations.smoke_uptown1);
ok('圣玛丽医院弹出治愈目标', sH.pendingChoice && sH.pendingChoice.options.some((o) => o.key === 'inv:' + qH.id));
E.act(sH, { type: 'choose', choice: 'inv:' + qH.id }, 'detective');
ok('圣玛丽医院可治愈其他调查员', qH.damage === 0);
E.act(sH, { type: 'choose', choice: 'asset:detective:healAlly' }, 'detective');
ok('圣玛丽医院可治愈盟友', pH.assetInstances.find((a) => a.id === 'healAlly').damage === 0 && pH.damage === 2);

// 法国山：先弃手牌，再选择资产放充能
const sF = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const pF = sF.players[0];
pF.location = 'smoke_french'; pF.hand = ['10002'];
pF.assetInstances.push({ id: 'frA', name: '资A', story: false }, { id: 'frB', name: '资B', story: false });
const frAb = SC.locationAbilitiesFor(sF, sF.locations.smoke_french, pF)[0];
frAb.use(sF, pF, sF.locations.smoke_french);
E.act(sF, { type: 'choose', choice: '10002' }, 'detective');
ok('法国山弹出资产选择', sF.pendingChoice && sF.pendingChoice.id === 'smokeFrenchAsset');
E.act(sF, { type: 'choose', choice: '1' }, 'detective');
ok('法国山在所选资产放充能', (pF.assetInstances.find((a) => a.id === 'frB') || {}).uses === 1);

// 河岸区额外行动
const sWf = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const pWf = sWf.players[0];
pWf.location = 'smoke_waterfront'; pWf.actions = 3;
sWf.chaos = ['+1'];
E.act(sWf, { type: 'investigate' }, 'detective');
ok('河岸区调查额外花1行动', pWf.actions === 1, pWf.actions);

// 代码一：先驱横置、可选遭遇卡加线索、两次后置于幕下
const sC1 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const pC1 = sC1.players[0];
const dC1 = E.helpers.spawnEnemy(sC1, 'smokeDavid', 'smoke_southside');
pC1.location = 'smoke_southside'; pC1.clues = 1;
SC.hooks.investigate(sC1, { success: true, location: sC1.locations.smoke_southside, inv: pC1 });
const heraldC1 = sC1.enemies.find((e) => e.key === 'smokeHerald');
ok('代码一先驱横置登场', heraldC1 && heraldC1.exhausted === true);
ok('代码一可选用遭遇卡补线索', sC1.pendingChoice && sC1.pendingChoice.id === 'smokeDavidExtra');
E.act(sC1, { type: 'choose', choice: 'no' }, 'detective');
ok('代码一放置1线索', dC1.smokeClues === 1);
pC1.clues = 1;
pC1.damage = 2; pC1.horror = 2;
SC.hooks.investigate(sC1, { success: true, location: sC1.locations.smoke_southside, inv: pC1 });
ok('代码一满2线索置于幕下并从场上移除', sC1.enemies.every((e) => e.key !== 'smokeDavid'));
ok('代码一弹出可选治愈', sC1.pendingChoice && sC1.pendingChoice.id === 'smokeMay'
  && sC1.pendingChoice.data.kind === 'david');
E.act(sC1, { type: 'choose', choice: 'yes' }, 'detective');
ok('代码一治愈2伤害和2恐惧', sC1.pendingChoice === null && pC1.damage === 0 && pC1.horror === 0);

// 代码三：三角碎片齐备后才放置仪式斧
const sC3 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const pC3 = sC3.players[0];
pC3.location = 'smoke_northside'; pC3.resources = 2;
const nC3 = E.helpers.spawnEnemy(sC3, 'smokeNaomi', 'smoke_northside');
SC.parleyFor(sC3, pC3, nC3);
ok('代码三首次只给线索并横置', nC3.smokeLead === 1 && nC3.exhausted === true && pC3.clues >= 1);
['smoke_northside', 'smoke_waterfront', 'smoke_french'].forEach((id) => { sC3.locations[id].smokeUnder = { key: 'smokeRogue', name: '流氓帮派分子' }; });
pC3.resources = 2;
SC.parleyFor(sC3, pC3, nC3);
ok('代码三三碎片齐备后置娜奥米于幕下', sC3.enemies.every((e) => e.key !== 'smokeNaomi'));
ok('代码三弹出至多3资源选择', sC3.pendingChoice && sC3.pendingChoice.id === 'smokeMay'
  && sC3.pendingChoice.data.kind === 'naomi' && sC3.pendingChoice.options.length === 4);
E.act(sC3, { type: 'choose', choice: '3' }, 'detective');
ok('代码三可选择获得3资源', sC3.pendingChoice === null && pC3.resources === 4, pC3.resources);

// 代码三多人：逐名调查员选择收益
const sC3b = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective', 'scholar'] });
const aC3b = sC3b.players[0], bC3b = sC3b.players[1];
aC3b.location = 'smoke_northside'; bC3b.location = 'smoke_southside';
aC3b.resources = 5; bC3b.resources = 5;
const nC3b = E.helpers.spawnEnemy(sC3b, 'smokeNaomi', 'smoke_northside');
SC.parleyFor(sC3b, aC3b, nC3b);
['smoke_northside', 'smoke_waterfront', 'smoke_french'].forEach((id) => { sC3b.locations[id].smokeUnder = { key: 'smokeRogue', name: '流氓帮派分子' }; });
SC.parleyFor(sC3b, aC3b, nC3b);
const preA3b = aC3b.resources, preB3b = bC3b.resources;
ok('代码三先询问一号调查员', sC3b.pendingChoice && sC3b.pendingChoice.id === 'smokeMay'
  && sC3b.pendingChoice.inv === aC3b.id);
E.act(sC3b, { type: 'choose', choice: '2' }, 'detective');
ok('代码三随后询问二号调查员', sC3b.pendingChoice && sC3b.pendingChoice.id === 'smokeMay'
  && sC3b.pendingChoice.inv === bC3b.id);
E.act(sC3b, { type: 'choose', choice: '1' }, 'scholar');
ok('代码三两名调查员分别获得资源', sC3b.pendingChoice === null
  && aC3b.resources === preA3b + 2 && bC3b.resources === preB3b + 1, [preA3b, preB3b, aC3b.resources, bC3b.resources]);

// 代码六：可选择移动，两次聚集后置于幕下
const sC6 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const pC6 = sC6.players[0];
pC6.location = 'smoke_southside';
const mC6 = E.helpers.spawnEnemy(sC6, 'smokeMargaret', 'smoke_southside');
SC.hooks.testResolved(sC6, { inv: pC6, success: true, successBy: 2 });
ok('代码六弹出移动选择', sC6.pendingChoice && sC6.pendingChoice.id === 'smokeMargaretMove'
  && sC6.pendingChoice.options.length > 1);
const mgDest6 = sC6.pendingChoice.options.find((o) => o.key !== 'stay').key;
E.act(sC6, { type: 'choose', choice: mgDest6 }, 'detective');
pC6.location = mgDest6;
SC.hooks.testResolved(sC6, { inv: pC6, success: true, successBy: 2 });
E.act(sC6, { type: 'choose', choice: 'stay' }, 'detective');
ok('代码六两次聚集后置于幕下', sC6.enemies.every((e) => e.key !== 'smokeMargaret'));
ok('代码六弹出至多2张抽牌选择', sC6.pendingChoice && sC6.pendingChoice.id === 'smokeMay'
  && sC6.pendingChoice.data.kind === 'margaret');
const hand6 = pC6.hand.length;
E.act(sC6, { type: 'choose', choice: '2' }, 'detective');
ok('代码六可选择抽2张', sC6.pendingChoice === null && pC6.hand.length === hand6 + 2, pC6.hand.length - hand6);

// 燃烧中的大学：只对有生命的玩家卡
const sMf = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const pMf = sMf.players[0];
sMf.locations.smoke_miskatonic_quiet.inPlay = false;
sMf.locations.smoke_miskatonic_fire.inPlay = true;
pMf.location = 'smoke_miskatonic_fire';
pMf.damage = 0;
pMf.assetInstances.push({ id: 'hpAsset', name: '有生命资产', story: false, health: 2, damage: 0 });
pMf.assetInstances.push({ id: 'noHpAsset', name: '无生命资产', story: false, damage: 0 });
SC.hooks.investigationEnded(sMf);
ok('燃烧大学不直接伤害调查员', pMf.damage === 0);
ok('燃烧大学伤害有生命资产', (pMf.assetInstances.find((a) => a.id === 'hpAsset') || {}).damage === 1);
ok('燃烧大学不伤害无生命资产', (pMf.assetInstances.find((a) => a.id === 'noHpAsset') || {}).damage === 0);

// 火焰！/山洪 的地点附属与移除
const s19 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p19 = s19.players[0];
p19.location = 'smoke_southside';
E.helpers.runEncounterEffect('smokeFire', s19, {}, () => 0.99, p19);
const fireLoc = Object.keys(s19.locations).find((id) => s19.locations[id].smokeFire);
ok('火焰！按抽卡者距离附着', !!fireLoc && (s19.attachments || []).some((a) => a.cardId === '12129' && a.targetId === fireLoc), fireLoc);
// 平局由主导调查员选择
const s19b = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const p19b = s19b.players[0];
p19b.location = 'smoke_southside';
s19b.locations.smoke_southside.smokeFire = true;
E.helpers.runEncounterEffect('smokeFire', s19b, {}, () => 0.99, p19b);
ok('火焰！平局弹出地点选择', s19b.pendingChoice && s19b.pendingChoice.id === 'smokeFireTie' && s19b.pendingChoice.options.length > 1);
const fireChoice19 = s19b.pendingChoice.options[0].key;
E.act(s19b, { type: 'choose', choice: fireChoice19 }, 'detective');
ok('火焰！平局按选择附着', s19b.locations[fireChoice19].smokeFire === true
  && (s19b.attachments || []).some((a) => a.cardId === '12129' && a.targetId === fireChoice19));
// 火焰！地点上的敌人不能受伤
const s19c = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const burnEnemy = E.helpers.spawnEnemy(s19c, 'smokeBat', 'smoke_southside');
s19c.locations.smoke_southside.smokeFire = true;
const burnBefore = burnEnemy.health;
const burnDealt = E.helpers.damageEnemy(s19c, burnEnemy, 2);
ok('火焰！地点敌人不能受伤', burnDealt === 0 && burnEnemy.health === burnBefore);
s19c.locations.smoke_southside.smokeFire = false;
E.helpers.damageEnemy(s19c, burnEnemy, 1);
ok('扑灭后可正常伤害', burnEnemy.health === burnBefore - 1);
E.helpers.runEncounterEffect('smokeFlashFlood', s19, {}, () => 0.99, p19);
ok('山洪附着并增加隐蔽', s19.locations.smoke_southside.shroud === 6
  && (s19.attachments || []).some((a) => a.cardId === '12159'));
SC.hooks.roundEnd(s19);
ok('轮末山洪退去并移除附属', s19.locations.smoke_southside.shroud === 2
  && !(s19.attachments || []).some((a) => a.cardId === '12159'));
p19.location = fireLoc;
p19.actions = 3;
s19.chaos = ['+1'];
const fireSlot = SC.locationAbilitiesFor(s19, s19.locations[fireLoc], p19).findIndex((a) => a.label.indexOf('扑灭') >= 0);
E.act(s19, { type: 'locationAbility', slot: fireSlot }, 'detective');
ok('扑灭火焰后移除附属', !s19.locations[fireLoc].smokeFire
  && !(s19.attachments || []).some((a) => a.cardId === '12129'), fireSlot);

// 流氓帮派有资源时只失去1
p17.resources = 3;
p17.damage = 0;
SC.hooks.enemyEngaged(s17, { enemy: rogue, inv: p17 });
ok('流氓帮派有资源时只失去1', p17.resources === 2 && p17.damage === 0, p17.resources);

// 地狱犬攻击后选择弃支援
s17.phase = 'enemy';
p17.assetInstances.push({ id: 'houndAsset', name: '测试支援', story: false, damage: 0 });
SC.hooks.enemyAttacked(s17, { enemy: { key: 'smokeHellhound' }, target: p17 });
ok('地狱犬攻击后弹出支援选择', s17.pendingChoice && s17.pendingChoice.id === 'smokeHellhound');
E.act(s17, { type: 'choose', choice: 'houndAsset' }, 'detective');
ok('地狱犬弃掉所选支援', !(p17.assetInstances || []).some((a) => a.id === 'houndAsset'));

// 流氓帮派猎物为资源最多者
const s20 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective', 'scholar'] });
const a20 = s20.players[0], b20 = s20.players[1];
a20.location = 'smoke_southside'; b20.location = 'smoke_southside';
a20.resources = 2; b20.resources = 7;
const rg = E.helpers.spawnEnemy(s20, 'smokeRogue', 'smoke_southside');
ok('流氓帮派猎物为资源最多者', rg.engagedWith.indexOf(b20.id) >= 0, JSON.stringify(rg.engagedWith));

// 烈焰之母是猎手且可趁乱攻击
const mother = s.enemies.find((e) => e.key === 'smokeElokoss');
ok('烈焰之母为猎手且可趁乱攻击', mother.side === 'mother' && mother.hunter === true && mother.noAoO === false && mother.cannotMove === false);

// Codex Φ 翻面保留伤害，余烬面不能移动且不趁乱攻击
const s21 = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const el21 = s21.enemies.find((e) => e.key === 'smokeElokoss');
el21.health = 3;
SC.hooks.enemyDefeated(s21, { enemy: { key: 'smokeServantRun', name: '火焰仆从', elite: true, card: '12138', traits: '人形. 邪教徒. 精英' } });
ok('余烬面保留伤害并放置3线索', el21.side === 'embers' && el21.health === 3 && el21.clues === 3);
ok('余烬面不能移动且不能趁乱攻击', el21.hunter === false && el21.noAoO === true && el21.cannotMove === true);
const elLoc21 = el21.location;
E.helpers.enterEnemyLocation(s21, el21, 'smoke_southside');
ok('余烬面拒绝引擎移动', el21.location === elLoc21);
ok('火焰仆从被击败后置于幕下而非胜利区', !(s21.victoryDisplay || []).some((x) => x.id === '12138'));

// Codex Ω：仪式斧在胜利区时由主导调查员选择空地点
const sOm = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective'] });
const pOm = sOm.players[0];
sOm.smokeUnderAct = [0, 1, 2].map((i) => ({ key: 'elite' + i, name: '精英' + i, elite: true }));
sOm.victoryDisplay = [{ id: '12179', name: '仪式斧', victory: 1 }];
const dOm = E.helpers.spawnEnemy(sOm, 'smokeDavid', 'smoke_northside');
pOm.location = 'smoke_northside';
pOm.clues = 1; dOm.smokeClues = 1;
SC.hooks.investigate(sOm, { success: true, location: sOm.locations.smoke_northside, inv: pOm });
ok('Codex Ω 弹出空地点选择', sOm.pendingChoice && sOm.pendingChoice.id === 'smokeOmegaLoc'
  && sOm.pendingChoice.options.length > 1);
const omLoc = 'smoke_french';
E.act(sOm, { type: 'choose', choice: omLoc }, 'detective');
const omServant = (sOm.enemies || []).find((e) => e.key === 'smokeServantRun');
ok('Codex Ω 在所选空地点生成火焰仆从', omServant && omServant.location === omLoc
  && omServant.health === omServant.maxHealth - 2);
ok('Codex Ω 后继续结算大卫治愈', sOm.pendingChoice && sOm.pendingChoice.id === 'smokeMay'
  && sOm.pendingChoice.data.kind === 'david');
E.act(sOm, { type: 'choose', choice: 'yes' }, 'detective');
ok('Codex Ω 与收益选择结束后清除弹层', sOm.pendingChoice === null);

// Peril：折磨只允许抽卡者选择
const sPeril = E.createInitial([], () => 0.25, { scenario: 'oa_12133', investigators: ['detective', 'scholar'] });
const aPeril = sPeril.players[0], bPeril = sPeril.players[1];
const perilAsset = aPeril.hand.find((id) => E.CARDS[id] && E.CARDS[id].type === 'asset')
  || Object.keys(E.CARDS).find((id) => E.CARDS[id].type === 'asset' && !E.CARDS[id].weakness);
aPeril.hand = [perilAsset]; bPeril.hand = [perilAsset];
sPeril.chaos = ['-8'];
E.helpers.runEncounterEffect('smokeTorment', sPeril, {}, () => 0.99, aPeril);
ok('折磨为 Peril 且仅抽卡者选择', sPeril.pendingChoice && sPeril.pendingChoice.id === 'smokeTorment'
  && sPeril.pendingChoice.peril === true && sPeril.pendingChoice.inv === aPeril.id);
E.act(sPeril, { type: 'choose', choice: 'asset' }, 'detective');
ok('折磨按所选类型让每名调查员弃1张', aPeril.hand.length === 0 && bPeril.hand.length === 0);

console.log('\nSmoke and Mirrors 12133：' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
