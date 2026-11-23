/* The Forgotten Age 04113《命运之线》：三场景牌库、分支、谈判与结局。 */
const path = require('path');

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const rng = () => 0.1;
const newGame = () => E.createInitial([], rng, { scenario: 'oa_04113', investigators: ['detective'] });
const adv = (st) => E.act(st, { type: 'advanceAct' }, st.inv.id, rng);

let st = newGame();
eq('命运之线已注册', !!E.SCENARIOS.oa_04113, true);
eq('起点河岸城', st.inv.location, 'tf_rivertown');
eq('地点总数 12', Object.keys(st.locations).length, 12);
eq('开局 7 个基础地点在场上', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 7);
eq('三套场景牌库', st.actDecks.length, 3);
eq('默认先查 a/b 遗物', st.activeAct, 'ab');
eq('a/b 第一幕卡面', st.act.cardId, '04117a');
eq('首幕 1 线索', st.act.clues, 1);
eq('首议程 6 毁灭', st.agenda.max, 6);
eq('开局询问 c/d 路线', st.pendingChoice && st.pendingChoice.id, 'tfa_cd_choice');
eq('c/d 默认报警', st.actDecks.find((t) => t.key === 'cd').act.cardId, '04126a');

/* 场景牌库可以自由切换，不消耗行动。 */
let r = E.act(st, { type: 'selectActDeck', key: 'ef' }, st.inv.id, rng);
eq('切换到 e/f', r.ok, true);
eq('e/f 第一幕卡面', st.act.cardId, '04134a');
eq('切换不消耗行动', st.inv.actions, 3);
r = E.act(st, { type: 'selectActDeck', key: 'ab' }, st.inv.id, rng);
eq('切回 a/b', st.act.cardId, '04117a');

/* c/d 自行寻找分支。 */
r = E.act(st, { type: 'choose', choice: 'own' }, st.inv.id, rng);
eq('选择自行寻找', r.ok, true);
eq('c/d 分支卡面改为寻找亚历山卓', st.actDecks.find((t) => t.key === 'cd').act.cardId, '04125a');
ok('亨利·德沃在维尔玛小餐馆', st.enemies.some((e) => e.key === 'tfHenry' && e.location === 'tf_velma'));

/* a/b：遗物不见 -> 展厅 -> 市政厅。 */
st = newGame();
E.act(st, { type: 'choose', choice: 'police' }, st.inv.id, rng);
st.inv.location = 'tf_miskatonic';
st.inv.clues = 1;
r = adv(st);
eq('a/b 第一幕推进', r.ok, true);
eq('a/b 第二幕', st.act.stage, 2);
eq('展厅入场', st.locations.tf_exhibit.inPlay, true);
st.locations.tf_exhibit.clues = 2;
st.inv.location = 'tf_exhibit';
st.inv.clues = 2;
r = adv(st);
eq('a/b 第二幕推进', r.ok, true);
eq('a/b 第三幕', st.act.stage, 3);
eq('市政厅入场', st.locations.tf_townhall.inPlay, true);
ok('遗物已附着', st.flags.tfaRelicAttached);
st.locations.tf_townhall.clues = 0;
st.inv.location = 'tf_townhall';
r = adv(st);
eq('a/b 完成', st.actDecks.find((t) => t.key === 'ab').done, true);
eq('a/b 完成后自动切到 c/d', st.activeAct, 'cd');
eq('遗物已找回', st.flags.tfaRelicRecovered, true);

/* c/d 报警：警察局 -> 夜魇带走亚历山卓。 */
st.inv.location = 'tf_easttown';
st.inv.clues = 1;
r = adv(st);
eq('c/d 第一幕推进', r.ok, true);
eq('c/d 警察局入场', st.locations.tf_police.inPlay, true);
st.locations.tf_police.clues = 2;
st.inv.location = 'tf_police';
st.inv.clues = 2;
r = adv(st);
eq('c/d 第三幕', st.act.stage, 3);
ok('夜魇带走了亚历山卓', st.enemies.some((e) => e.key === 'tfNightgaunt' && e.alejandro));
ok('夜魇生命为 4 + 2/调查员', st.enemies.find((e) => e.key === 'tfNightgaunt' && e.alejandro).maxHealth >= 6);
st.enemies.find((e) => e.key === 'tfNightgaunt' && e.alejandro).health = 0;
r = adv(st);
eq('c/d 完成', st.actDecks.find((t) => t.key === 'cd').done, true);
eq('c/d 完成后自动切到 e/f', st.activeAct, 'ef');

/* e/f：伊塔卡线，玛利亚谈判 -> 商业区与河岸城。 */
st.inv.location = 'tf_northside';
st.inv.clues = 1;
r = adv(st);
eq('e/f 第一幕推进', r.ok, true);
eq('玛利亚在珍品店', st.enemies.find((e) => e.key === 'tfMaria').location, 'tf_curiositie');
st.inv.location = 'tf_curiositie';
st.inv.actions = 9;
st.inv.stats.int = 30;
const maria = st.enemies.find((e) => e.key === 'tfMaria');
r = E.act(st, { type: 'enemyAbility', enemy: maria.id }, st.inv.id, rng);
eq('玛利亚谈判成功', r.ok, true);
eq('谈判后进入第三幕', st.act.stage, 3);
eq('玛利亚线索达到每人数', maria.clues, 1);
eq('第三幕卡面', st.act.cardId, '04139');
ok('伊塔卡目的地已记录', st.flags.tfaDestinations);
st.locations.tf_downtown.clues = 0;
st.locations.tf_rivertown.clues = 0;
r = adv(st);
eq('e/f 完成', st.actDecks.find((t) => t.key === 'ef').done, true);
ok('三牌库全部完成进入结局', !!st.pendingResolution);
eq('结局 R1', st.pendingResolution.choices[0], 'R1');

/* c/d 自行寻找：04129 -> 04131，亚历山卓被关在市政厅。 */
st = newGame();
E.act(st, { type: 'choose', choice: 'own' }, st.inv.id, rng);
E.act(st, { type: 'selectActDeck', key: 'cd' }, st.inv.id, rng);
st.inv.location = 'tf_easttown';
st.inv.clues = 1;
r = adv(st);
eq('自行线进入上头有人', st.act.cardId, '04129');
st.flags.tfaHenryReady = true;
r = adv(st);
eq('自行线第三幕', st.act.cardId, '04131');
eq('市政厅入场', st.locations.tf_townhall.inPlay, true);
eq('亚历山卓附在市政厅', st.storyAssets.find((a) => a.key === 'tfaAlejandro').location, 'tf_townhall');
eq('市政厅隐藏值 +2', st.locations.tf_townhall.shroud, 6);
st.locations.tf_townhall.clues = 0;
r = adv(st);
eq('自行线完成', st.actDecks.find((t) => t.key === 'cd').done, true);
eq('亚历山卓获救', st.flags.tfaAlejandroRescued, true);

/* 04139：伊塔卡目的地当轮第一张诡计涌动。 */
st = newGame();
st.flags.tfaDestinations = true;
st.flags.tfaDestinationsList = ['tf_downtown', 'tf_rivertown'];
st.inv.location = 'tf_downtown';
st.round = 1;
st.inv.stats.will = 30;
const beforeDiscard = st.encounter.discard.length;
st.encounter.deck.push({ id: '04145', name: '屋中无人' }, { id: '04145', name: '屋中无人' });
const drawn = E.helpers.drawEncounter(st, rng, st.inv);
ok('目的地首张诡计触发涌动', !!st.flags['tfaSurge_' + st.inv.id + '_1']);
eq('涌动后多抽 1 张遭遇', st.encounter.discard.length - beforeDiscard, 2);

/* 兄弟会异教徒：攻击时放 1 毁灭，毁灭提高攻击/躲避。 */
st = newGame();
const cult = E.helpers.spawnEnemy(st, 'tfCultist', 'tf_blackcave');
st.inv.location = 'tf_blackcave';
st.inv.actions = 9;
r = E.act(st, { type: 'fight', enemy: cult.id }, st.inv.id, rng);
eq('攻击异教徒后放 1 毁灭', cult.doom, 1);
eq('异教徒攻击值随毁灭 +1', cult.fight + cult.doom, 3);
eq('异教徒躲避值随毁灭 +1', cult.evade + cult.doom, 3);

/* 鲜血阴谋：议程阈值 -1；异教徒可谈判弃掉阴谋。 */
st = newGame();
const cult2 = E.helpers.spawnEnemy(st, 'tfCultist', 'tf_rivertown');
st.inv.location = 'tf_rivertown';
st.inv.stats.will = 30;
const maxBefore = st.agenda.max;
E.helpers.runEncounterEffect('tfConspiracy', st, {}, rng, st.inv);
eq('鲜血阴谋降低议程阈值', st.agenda.max, maxBefore - 1);
ok('异教徒获得弃阴谋谈判', !!cult2.actionAbility && cult2.actionAbility.type === 'removeConspiracy');
r = E.act(st, { type: 'enemyAbility', enemy: cult2.id }, st.inv.id, rng);
eq('谈判弃掉鲜血阴谋', r.ok, true);
eq('议程阈值恢复', st.agenda.max, maxBefore);
ok('鲜血阴谋已移除', !st.flags.tfaConspiracy);
ok('异教徒失去弃阴谋谈判', !cult2.actionAbility);

/* 遭遇：屋中无人给调查加 1 行动，地点清空后弃掉。 */
st = newGame();
const riv = st.locations.tf_rivertown;
E.helpers.runEncounterEffect('tfNobodysHome', st, {}, rng, st.inv);
eq('屋中无人附着后调查花费 2', riv.investigateCost, 2);
ok('屋中无人已附着', !!riv.nobodysHome);
riv.clues = 0;
E.SCENARIOS.oa_04113.hooks.investigate(st, { location: riv, success: true, inv: st.inv });
eq('地点无线索后恢复调查花费', riv.investigateCost, 1);
ok('地点无线索后弃掉屋中无人', !riv.nobodysHome);

/* 伊塔卡敌对时 e/f 走女猎手/洞穴/兄弟会分支。 */
st = E.createInitial([], rng, { scenario: 'oa_04113', investigators: ['detective'], flags: { tfaIchtacaFought: true } });
eq('伊塔卡敌对时 e/f 卡面', st.actDecks.find((t) => t.key === 'ef').act.cardId, '04133a');
eq('伊塔卡敌对时 e/f 首幕 2 线索', st.actDecks.find((t) => t.key === 'ef').act.clues, 2);
E.act(st, { type: 'selectActDeck', key: 'ef' }, st.inv.id, rng);
st.inv.location = 'tf_rivertown';
st.inv.clues = 2;
r = adv(st);
eq('女猎手线进入洞穴', st.act.cardId, '04135');
eq('幽暗洞穴入场', st.locations.tf_blackcave.inPlay, true);
st.inv.location = 'tf_blackcave';
st.inv.clues = 2;
st.locations.tf_blackcave.clues = 0;
r = adv(st);
eq('女猎手线第三幕', st.act.cardId, '04140');
const prey = st.enemies.find((e) => e.preyOfIchtaca);
ok('洞穴生成伊塔卡的猎物', !!prey);
eq('无线索猎物攻击 +1', prey.fight, 3);
eq('无线索猎物躲避 +1', prey.evade, 3);
eq('无线索猎物生命 +1/调查员', prey.maxHealth, 4);

/* 哈伦线：04118a -> 04121 -> 04123（遗物在珍品店，不是哈伦身上）。 */
st = E.createInitial([], rng, { scenario: 'oa_04113', investigators: ['detective'], flags: { tfaRelicHarlan: true } });
eq('哈伦线首幕卡面', st.act.cardId, '04118a');
ok('哈伦在河岸城以东的住处', st.enemies.some((e) => e.key === 'tfHarlan' && e.location === 'tf_easttown'));
st.inv.location = 'tf_miskatonic';
st.inv.clues = 2;
r = adv(st);
eq('哈伦线进入第二幕', st.act.cardId, '04121');
st.flags.tfaHarlanReady = true;
r = adv(st);
eq('哈伦线第三幕是寻找遗物', st.act.cardId, '04123');
eq('遗物附着在珍品店', st.storyAssets.find((a) => a.key === 'tfaRelic').location, 'tf_curiositie');
eq('珍品店隐藏值 +2', st.locations.tf_curiositie.shroud, 4);
ok('珍品店有祭司', st.enemies.some((e) => e.key === 'tfAcolyte' && e.location === 'tf_curiositie'));
st.locations.tf_curiositie.clues = 0;
r = adv(st);
eq('哈伦线完成', st.actDecks.find((t) => t.key === 'ab').done, true);
eq('哈伦线遗物已找回', st.flags.tfaRelicRecovered, true);

/* 官方六套遭遇牌组合计 33 张。 */
st = newGame();
eq('官方遭遇牌库 33 张', st.encounter.deck.length, 33);
eq('密不可泄 3 张', st.encounter.deck.filter((c) => c.key === '04144').length, 3);
eq('上锁的门 2 张', st.encounter.deck.filter((c) => c.key === '01174').length, 2);
eq('追猎鬼影 3 张', st.encounter.deck.filter((c) => c.key === '01135').length, 3);

/* 一片漆黑：同一轮同一地点只能发现 1 个线索。 */
st = newGame();
st.flags.tfaPitchBlack = 2;
st.flags['tfaDarkClue_' + st.inv.id + '_tf_rivertown_' + st.round] = true;
ok('一片漆黑阻止同地二次发现', !!E.SCENARIOS.oa_04113.investigateBlocked(st, st.inv, st.locations.tf_rivertown));
E.SCENARIOS.oa_04113.hooks.roundEnd(st);
eq('一片漆黑轮末弃 1 张', st.flags.tfaPitchBlack, 1);

/* 力量真言：进入威胁区，限制调查与伤害，2 行动弃掉。 */
st = newGame();
E.helpers.runEncounterEffect('tfWordsOfPower', st, {}, rng, st.inv);
const wop = st.inv.threats[0];
ok('力量真言进入威胁区', !!wop && wop.cardId === '04097');
const shadowCult = E.helpers.spawnEnemy(st, 'tfCultist', 'tf_rivertown');
shadowCult.doom = 1;
ok('力量真言阻止调查', !!E.SCENARIOS.oa_04113.investigateBlocked(st, st.inv, st.locations.tf_rivertown));
ok('力量真言把对带毁灭敌人的伤害归零', E.SCENARIOS.oa_04113.damageZeroed(st, st.inv, shadowCult));
r = E.act(st, { type: 'resolveThreat', index: wop.id }, st.inv.id, rng);
eq('2 行动弃掉力量真言', r.ok, true);
eq('弃掉后剩余 1 行动', st.inv.actions, 1);
eq('威胁区已清空', st.inv.threats.length, 0);

/* 阴影笼罩与神秘咏唱：最近异教徒获得毁灭。 */
st = newGame();
const nearestCultist = E.helpers.spawnEnemy(st, 'tfCultist', 'tf_northside');
E.helpers.runEncounterEffect('tfShadowed', st, {}, rng, st.inv);
eq('阴影笼罩给最近异教徒 1 毁灭', nearestCultist.doom, 1);
E.helpers.runEncounterEffect('tfMysteriousChanting', st, {}, rng, st.inv);
eq('神秘咏唱再给 2 毁灭', nearestCultist.doom, 3);

/* 追猎鬼影：选择花费 1 线索。 */
st = newGame();
st.inv.clues = 1;
E.helpers.runEncounterEffect('tfHuntingShadow', st, {}, rng, st.inv);
eq('追猎鬼影要求选择', st.pendingChoice && st.pendingChoice.id, 'tfa_hunting_shadow');
r = E.act(st, { type: 'choose', choice: 'clue' }, st.inv.id, rng);
eq('追猎鬼影花费线索', st.inv.clues, 0);

/* 错误指示：失败时每差 1 点把 1 个线索放回地点。 */
st = E.createInitial([], () => 0.5, { scenario: 'oa_04113', investigators: ['detective'] });
st.inv.clues = 2;
const cluesBefore = st.locations.tf_rivertown.clues;
E.helpers.runEncounterEffect('tfFalseLead', st, {}, () => 0.5, st.inv);
eq('错误指示失败把线索放回地点', st.locations.tf_rivertown.clues, cluesBefore + 2);
eq('错误指示清空调查员线索', st.inv.clues, 0);

/* 上锁的门：线索最多的地点并列时由玩家选择，破门后恢复调查。 */
st = newGame();
E.helpers.runEncounterEffect('tfLockedDoor', st, {}, rng, st.inv);
eq('上锁的门并列时要求选择', st.pendingChoice && st.pendingChoice.id, 'tfa_locked_door');
r = E.act(st, { type: 'choose', choice: 'tf_miskatonic' }, st.inv.id, rng);
eq('上锁的门附着米斯卡塔尼克', st.locations.tf_miskatonic.lockedDoor, true);
eq('上锁地点不能调查', st.locations.tf_miskatonic.noInvestigate, true);
st.inv.location = 'tf_miskatonic';
st.inv.stats.combat = 30;
r = E.act(st, { type: 'breakDoor', stat: 'combat' }, st.inv.id, rng);
eq('战斗破门成功', r.ok, true);
ok('门已移除', !st.locations.tf_miskatonic.lockedDoor);
ok('地点恢复可调查', !st.locations.tf_miskatonic.noInvestigate);

/* 乘着黑暗之翼：解除非夜魇交战并移动到中心地点。 */
st = newGame();
st.inv.location = 'tf_northside';
const engagedCult = E.helpers.spawnEnemy(st, 'tfCultist', 'tf_northside');
engagedCult.engaged = true;
engagedCult.engagedWith = [st.inv.id];
E.helpers.runEncounterEffect('tfOnWings', st, {}, rng, st.inv);
eq('乘着黑暗之翼移动到河岸城', st.inv.location, 'tf_rivertown');
eq('乘着黑暗之翼解除交战', engagedCult.engaged, false);

/* 夜魇：躲避时负值混乱修正翻倍。 */
st = newGame();
st.inv.stats.agi = 30;
E.helpers.runTest(st, 'agi', 3, () => 0.5);
const normalMod = st.lastTest.mod;
E.helpers.runTest(st, 'agi', 3, () => 0.5, { doubleNegativeToken: true });
eq('夜魇负值修正翻倍', st.lastTest.mod, normalMod * 2);
ok('夜魇敌人标记翻倍', !!E.SCENARIOS.oa_04113.enemies.tfNightgaunt.doubleEvadePenalty);

console.log('\n=== ' + pass + ' 通过 / ' + fail + ' 失败 ===');
process.exit(fail ? 1 : 0);
