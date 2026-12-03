/* The Dunwich Legacy 剧本包：02041 课外活动 / 02062 百赌百胜 / 02118 博物馆之夜
 * 走 arkham-scenario-dsl.js 的声明式配置，卡面事实来自 arkham-official-scenario-cards.js。
 */
const path = require('path');

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-dunwich.js'].forEach((f) => {
  require(path.join(__dirname, '..', 'js', 'games', f));
});
const E = global.window.ArkhamEngine;
const rng = () => 0.999;
const newGame = (key) => E.createInitial([], rng, { scenario: key });
const ENGINE_IDS_TEST = ['02175', '02176', '02177'];

/* ---------------- 02041 课外活动 ---------------- */
let st = newGame('oa_02041');
eq('课外活动已注册', !!E.SCENARIOS.oa_02041, true);
eq('使用官方卡面事实', E.SCENARIOS.oa_02041.locations['02048'].name, '大学广场');
eq('起点大学广场', st.inv.location, '02048');
eq('地点数量', Object.keys(st.locations).length, 9);
eq('大学广场连接五个主地点', st.locations['02048'].links.length, 5);
eq('奥恩图书馆调查需 2 行动', st.locations['02050'].investigateCost, 2);
eq('宿舍初始未入场', st.locations['02052'].inPlay, false);
eq('宿舍被爵士锁住', st.locations['02052'].lockedBy, 'jazz');
eq('第一幕 3 线索', st.act.clues, 3);
eq('第一议程 7 doom', st.agenda.max, 7);

st = E.act(st, { type: 'move', to: '02051' }, st.inv.id, rng).state;
eq('进入学生会：宿舍入场', st.locations['02052'].inPlay, true);
eq('宿舍仍未揭示', st.locations['02052'].revealed, false);
eq('没爵士时不能进宿舍', E.act(st, { type: 'move', to: '02052' }, st.inv.id, rng).ok, false);

/* 第一幕推进：爵士混入遭遇牌库 */
st.inv.clues = 3;
st.inv.actions = 3;
st = E.act(st, { type: 'advanceAct' }, st.inv.id, rng).state;
eq('推进到第二幕', st.act.stage, 2);
ok('爵士已混入遭遇牌库', st.encounter.deck.some((c) => c.key === 'dwl_jazz'));

/* 第二幕：把爵士压到牌库底，再花 1 线索翻遭遇牌库 */
st.encounter.deck = st.encounter.deck.filter((c) => c.key !== 'dwl_jazz');
st.encounter.deck.push({ key: 'dwl_jazz', name: '“爵士”马利根', effect: 'jazzAlly' });
st.inv.clues = 1;
st.inv.actions = 3;
st = E.act(st, { type: 'actAbility' }, st.inv.id, rng).state;
ok('爵士出现在剧情支援中且尚未被控制', st.storyAssets.some((a) => a.key === 'jazz' && !a.controller));
ok('显现本身不解锁宿舍', !st.flags.jazz);
st.inv.actions = 3;
st = E.act(st, { type: 'storyAbility', key: 'jazz' }, st.inv.id, rng).state;
ok('爵士谈判成功后加入队伍', !!st.flags.jazz);
eq('爵士解锁宿舍', !!st.flags.jazz, true);
st = E.act(st, { type: 'advanceAct' }, st.inv.id, rng).state;
eq('推进到第三幕', st.act.stage, 3);
eq('第三幕生成实验体', st.enemies.filter((e) => e.boss).length, 1);
eq('实验体在炼金实验室', st.enemies.find((e) => e.boss).location, '02057');
eq('单人实验体 10 血', st.enemies.find((e) => e.boss).maxHealth, 10);
eq('实验体庞大', st.enemies.find((e) => e.boss).massive, true);

const boss = st.enemies.find((e) => e.boss);
st.inv.location = boss.location;
st.inv.actions = 3;
boss.health = 1;
st.inv.stats.combat = 9;
st = E.act(st, { type: 'fight', enemy: boss.id }, st.inv.id, rng).state;
ok('击败实验体进入结局选择', !!st.pendingResolution);
eq('实验体结局为 R3', st.pendingResolution.choices[0], 'R3');
st = E.act(st, { type: 'resolve', choice: 'R3' }, st.inv.id, rng).state;
eq('R3 胜利', st.resolution.result, 'win');

/* 宿舍目标：组队花 3 线索 -> R2 */
let dorm = newGame('oa_02041');
dorm.flags.jazz = true;
dorm.locations['02052'].inPlay = true;
dorm.inv.location = '02052';
dorm.inv.clues = 3;
dorm.inv.actions = 3;
dorm = E.act(dorm, { type: 'locationAbility' }, dorm.inv.id, rng).state;
eq('宿舍目标进入 R2', dorm.pendingResolution.choices[0], 'R2');
eq('宿舍扣掉组队线索', dorm.inv.clues, 0);

/* 议程 2 背面：实验体从科学大楼出发 */
let ag = newGame('oa_02041');
E.SCENARIOS.oa_02041.hooks.agendaAdvanced(ag, { stage: 3 });
eq('议程 2 生成实验体', ag.enemies.filter((e) => e.boss).length, 1);
eq('实验体在科学大楼', ag.enemies.find((e) => e.boss).location, '02056');
eq('宿舍被议程 2 放入场', ag.locations['02052'].inPlay, true);

/* 议程 3：每次到阈值都改成移动实验体，进宿舍即 R4 */
ag.locations['02052'].inPlay = true;
ag.enemies.find((e) => e.boss).location = '02051';
ag.agenda.doom = ag.agenda.max - 1;
ag = E.act(ag, { type: 'endTurn' }, ag.inv.id, rng).state;
eq('实验体移动到宿舍', ag.enemies.find((e) => e.boss).location, '02052');
eq('实验体进宿舍触发 R4', ag.pendingResolution.choices[0], 'R4');
eq('毁灭标记被清空', ag.agenda.doom, 0);

/* ---------------- 02062 百赌百胜 ---------------- */
let club = newGame('oa_02062');
const c62 = E.SCENARIOS.oa_02062;
eq('百赌百胜已注册', !!c62, true);
eq('从月下美人开始', club.inv.location, '02070');
eq('俱乐部地点 8 个', Object.keys(club.locations).length, 8);
eq('赌场管理员在俱乐部大厅', club.enemies[0].location, '02071');
eq('赌场管理员带猎手与智力猎物', club.enemies[0].hunter && club.enemies[0].preyStat, 'int');
eq('赌场管理员无恐惧', club.enemies[0].horror, 0);
eq('大厅按官方为 0 线索', club.locations['02071'].clues, 0);
eq('第一幕有地点行动', c62.locationAbilitiesFor(club, club.locations['02071'], club.inv).length, 1);
eq('大厅行动按官方给 2 线索', c62.locationAbilities['02071'].label.indexOf('2 线索') >= 0, true);
eq('第一幕卡牌室有地点行动', c62.locationAbilitiesFor(club, club.locations['02073'], club.inv).length, 1);
eq('第一幕酒吧有地点行动', c62.locationAbilitiesFor(club, club.locations['02072'], club.inv).length, 1);
eq('第一幕 4 线索', club.act.clues, 4);
eq('黑暗走廊初始不在场', club.locations['02074'].inPlay, false);
eq('后门地点初始不在场', club.locations['02077'].inPlay, false);

/* 第一幕：线索总数到 4 必须立即花费并推进；背面只放黑暗走廊 */
E.helpers.gainClues(club, club.inv, 4, club.locations['02070']);
eq('线索达到 4 立即推进到第二幕', club.act.stage, 2);
eq('线索被立即花费', club.inv.clues, 0);
eq('黑暗走廊入场', club.locations['02074'].inPlay, true);
eq('黑暗走廊尚未揭示', club.locations['02074'].revealed, false);
eq('后门地点仍不在场', club.locations['02077'].inPlay, false);
eq('走廊生成打手', club.enemies.filter((e) => e.key === 'dwlThug').length, 1);
eq('打手按议程 1 带冷漠', club.enemies.find((e) => e.key === 'dwlThug').aloof, true);
eq('第二幕只能 VIP 推进', club.act.groupAt, '02076');

/* 进入并揭示黑暗走廊：三处后门一次性入场 */
club = E.act(club, { type: 'move', to: '02071' }, club.inv.id, rng).state;
club = E.act(club, { type: 'move', to: '02074' }, club.inv.id, rng).state;
eq('揭示黑暗走廊', club.locations['02074'].revealed, true);
eq('后门画廊入场', club.locations['02075'].inPlay, true);
eq('后门 VIP 入场', club.locations['02076'].inPlay, true);
eq('后门后巷入场', club.locations['02077'].inPlay, true);
eq('后门只入场一次', Object.keys(club.locations).length, 8);
eq('第二幕后地点行动关闭', c62.locationAbilitiesFor(club, club.locations['02071'], club.inv).length, 0);

/* 第二幕只能由 VIP 区的调查员共同花费 */
club.inv.clues = 2;
eq('非 VIP 不能推进第二幕', E.act(club, { type: 'advanceAct' }, club.inv.id, rng).ok, false);
club.inv.location = '02076';
club = E.act(club, { type: 'advanceAct' }, club.inv.id, rng).state;
eq('推进到第三幕', club.act.stage, 3);
eq('未完成 02041 走摩尔根线', club.flags.morganFound, true);
ok('摩尔根加入剧情支援', club.storyAssets.some((a) => a.key === 'morgan'));

/* 第三幕谈判：线索放到剧情支援上，达到 1/调查员才控制 */
const negotiations = newGame('oa_02062');
negotiations.flags['completed:02041'] = true;
E.helpers.gainClues(negotiations, negotiations.inv, 4, negotiations.locations['02070']);
negotiations.inv.location = '02076';
negotiations.inv.clues = 2;
let neg = E.act(negotiations, { type: 'advanceAct' }, negotiations.inv.id, rng).state;
eq('完成 02041 走彼得线 02069', neg.act.cardId, '02069');
eq('第三幕卡面文本换成彼得', /彼得/.test(neg.act.text || ''), true);
const peter = neg.storyAssets.find((a) => a.key === 'peter');
eq('彼得放在俱乐部酒吧', peter.location, '02072');
eq('酒吧生成异形敌人', neg.enemies.some((e) => e.key === 'dwlSpheres' || e.key === 'dwlServant'), true);

/* 02103 球之群：使用近战卡牌攻击后弃掉该卡牌 */
const spheres = newGame('oa_02062');
spheres.inv.assets = ['01020'];
const spheresEnemy = E.helpers.spawnEnemy(spheres, 'dwlSpheres', spheres.inv.location);
c62.hooks.enemyAttackedByInvestigator(spheres, { enemy: spheresEnemy, inv: spheres.inv, success: true });
eq('球之群攻击后弃掉近战支援', spheres.inv.assets.length, 0);
eq('近战支援进入弃牌堆', spheres.inv.discard.indexOf('01020') >= 0, true);
neg.inv.location = '02072';
neg.inv.actions = 3;
neg.chaos = ['+1'];
neg = E.act(neg, { type: 'storyAbility', key: 'peter' }, neg.inv.id, rng).state;
eq('谈判线索放到彼得', peter.clues, 1);
eq('单调查员达标控制彼得', peter.controller, neg.inv.id);
eq('控制彼得标记', neg.flags.peterControlled, true);
neg.inv.location = '02077';
neg = E.act(neg, { type: 'resign' }, neg.inv.id, rng).state;
eq('控制者撤退结算 R3', neg.pendingResolution && neg.pendingResolution.choices[0], 'R3');

/* 第三幕双调查员：1/调查员，先谈判一次不控制 */
const two = E.createInitial([], rng, { scenario: 'oa_02062', investigators: ['detective', 'scholar'], flags: { 'completed:02041': true } });
E.helpers.gainClues(two, two.inv, 4, two.locations['02070']);
two.players.forEach((p) => { p.location = '02076'; p.clues = 1; });
let twoState = E.act(two, { type: 'advanceAct' }, two.inv.id, rng).state;
const peter2 = twoState.storyAssets.find((a) => a.key === 'peter');
twoState.players.forEach((p) => { p.location = '02072'; p.actions = 3; });
twoState.chaos = ['+1'];
twoState.inv = twoState.players[0];
twoState = E.act(twoState, { type: 'storyAbility', key: 'peter' }, twoState.players[0].id, rng).state;
eq('双调查员第一次谈判只放 1 线索', peter2.clues, 1);
eq('双调查员第一次谈判不控制', !peter2.controller, true);
twoState.inv = twoState.players[1];
twoState = E.act(twoState, { type: 'storyAbility', key: 'peter' }, twoState.players[1].id, rng).state;
eq('双调查员第二次谈判控制彼得', peter2.controller, twoState.players[1].id);

/* 三人/四人：第一幕固定 4 线索，第三幕按 1/调查员 */
const three = E.createInitial([], rng, { scenario: 'oa_02062', investigators: ['detective', 'scholar', 'guardian'], flags: { 'completed:02041': true } });
eq('三人第一幕仍为固定 4 线索', three.act.clues, 4);
E.helpers.gainClues(three, three.inv, 4, three.locations['02070']);
eq('三人第一幕推进不按人数放大', three.act.stage, 2);
three.players.forEach((p) => { p.location = '02076'; p.clues = 0; });
three.players[0].clues = 2;
let threeState = E.act(three, { type: 'advanceAct' }, three.players[0].id, rng).state;
eq('三人 VIP 共同花费 2 线索', threeState.act.stage, 3);
const peter3 = threeState.storyAssets.find((a) => a.key === 'peter');
threeState.players.forEach((p) => { p.location = '02072'; p.actions = 3; });
threeState.chaos = ['+1'];
for (let i = 0; i < 2; i++) {
  threeState.inv = threeState.players[i];
  threeState = E.act(threeState, { type: 'storyAbility', key: 'peter' }, threeState.players[i].id, rng).state;
}
eq('三人前两次谈判未控制', !peter3.controller, true);
threeState.inv = threeState.players[2];
threeState = E.act(threeState, { type: 'storyAbility', key: 'peter' }, threeState.players[2].id, rng).state;
eq('三人第三次谈判控制彼得', peter3.controller, threeState.players[2].id);

const four = E.createInitial([], rng, { scenario: 'oa_02062', investigators: ['detective', 'scholar', 'guardian', 'survivor'], flags: { 'completed:02041': true } });
eq('四人第一幕固定 4 线索', four.act.clues, 4);
eq('四人赌场管理员固定 4 生命', four.enemies[0].health, 4);
E.helpers.gainClues(four, four.inv, 4, four.locations['02070']);
four.players.forEach((p) => { p.location = '02076'; p.clues = 0; });
four.players[0].clues = 2;
let fourState = E.act(four, { type: 'advanceAct' }, four.players[0].id, rng).state;
const peter4 = fourState.storyAssets.find((a) => a.key === 'peter');
fourState.players.forEach((p) => { p.location = '02072'; p.actions = 3; });
fourState.chaos = ['+1'];
for (let i = 0; i < 3; i++) {
  fourState.inv = fourState.players[i];
  fourState = E.act(fourState, { type: 'storyAbility', key: 'peter' }, fourState.players[i].id, rng).state;
}
eq('四人前三次谈判未控制', !peter4.controller, true);
fourState.inv = fourState.players[3];
fourState = E.act(fourState, { type: 'storyAbility', key: 'peter' }, fourState.players[3].id, rng).state;
eq('四人第四次谈判控制彼得', peter4.controller, fourState.players[3].id);

/* 02064 三人局：所有调查员与未交战敌人回大厅，月下美人移除 */
const threeAgenda = E.createInitial([], rng, { scenario: 'oa_02062', investigators: ['detective', 'scholar', 'guardian'] });
threeAgenda.players.forEach((p) => { p.location = '02072'; });
E.helpers.spawnEnemy(threeAgenda, 'dwlThug', '02072');
const freeThug = threeAgenda.enemies[threeAgenda.enemies.length - 1];
freeThug.engaged = false;
freeThug.engagedWith = [];
const spy = Math.random;
Math.random = () => 0;
c62.hooks.agendaAdvanced(threeAgenda, { stage: 3 });
Math.random = spy;
eq('三人局议程 2 全员回大厅', threeAgenda.players.every((p) => p.location === '02071'), true);
eq('未交战敌人回大厅', freeThug.location, '02071');
eq('三人局移除月下美人', !!threeAgenda.locations['02070'], false);


/* 02078 管理员：获得任意数量线索后重整、交战并立刻攻击，只攻击一次 */
const clueBoss = newGame('oa_02062');
clueBoss.inv.location = '02071';
clueBoss.inv.health = 10;
const pitBoss = clueBoss.enemies[0];
pitBoss.exhausted = true;
E.helpers.gainClues(clueBoss, clueBoss.inv, 3, clueBoss.locations['02071']);
eq('02078 获得线索后重整', pitBoss.exhausted, false);
eq('02078 获得任意数量线索只攻击一次', clueBoss.inv.damage, 2);

/* 破坏罪犯立即推进议程 1；推进后所有罪犯失去冷漠 */
let clubDmg = newGame('oa_02062');
clubDmg.inv.location = '02071';
const bossAloof = clubDmg.enemies[0];
c62.hooks.enemyDamaged(clubDmg, { enemy: bossAloof, amount: 1 });
eq('伤害罪犯后议程推进到 2', clubDmg.agenda.stage, 2);
eq('离开议程 1 后管理员失去冷漠', bossAloof.aloof, false);
c62.hooks.enemyDamaged(clubDmg, { enemy: bossAloof, amount: 1 });
eq('同一议程阶段只推进一次', clubDmg.agenda.stage, 2);

/* 议程 1 背面：遭遇弃牌堆洗回；02041 完成走 2b */
const branch = newGame('oa_02062');
branch.flags['completed:02041'] = true;
branch.encounter.discard.push({ key: 'x', name: '旧遭遇' });
E.helpers.advanceAgenda(branch);
eq('议程 2 分支为 2b', branch.flags.agenda2b, true);

/* 议程 2 背面：从丑陋异形组随机生成敌人，剩余组与恐惧打击洗入 */
let clubAg = newGame('oa_02062');
clubAg.inv.location = '02070';
const randomSpy = Math.random;
Math.random = () => 0;
c62.hooks.agendaAdvanced(clubAg, { stage: 3 });
Math.random = randomSpy;
const alienInLounge = clubAg.enemies.find((e) => e.location === '02071' && /异形/.test(e.traits));
eq('议程 2 生成丑陋异形敌人', !!alienInLounge, true);
eq('丑陋异形组已全部处理', clubAg.uglyAliens.length, 0);
eq('恐惧打击已洗入遭遇牌库', clubAg.encounter.deck.filter((c) => /腐烂的尸体|呆若木鸡|刺耳之声/.test(c.name)).length, 6);
eq('恐惧打击使用官方卡名', clubAg.encounter.deck.some((c) => c.name === '腐烂的尸体') && clubAg.encounter.deck.some((c) => c.name === '呆若木鸡') && clubAg.encounter.deck.some((c) => c.name === '刺耳之声'), true);
eq('调查员被赶回大厅', clubAg.inv.location, '02071');
eq('月下美人被移除', !!clubAg.locations['02070'], false);

/* 议程 3 强制：敌军阶段开始，与异形同地点的罪犯被弃掉 */
const chaosClub = newGame('oa_02062');
chaosClub.agenda.stage = 3;
chaosClub.enemies[0].location = '02071';
E.helpers.spawnEnemy(chaosClub, 'dwlSpheres', '02071');
E.helpers.spawnEnemy(chaosClub, 'dwlThug', '02071');
c62.hooks.enemyPhaseStart(chaosClub);
eq('混乱俱乐部弃掉同地点罪犯', chaosClub.enemies.some((e) => e.key === 'dwlPitBoss'), false);
eq('被弃掉的打手进入遭遇弃牌堆', (chaosClub.encounter.discard || []).some((c) => c.key === 'dwlThug'), true);

/* 02079/02080 剧情支援：彼得自动躲避、彼得强制伤害、摩尔根 +1 武力与击败抽牌 */
let story = newGame('oa_02062');
story.inv.location = '02072';
const combatBefore = E.helpers.totalStat(story, story.inv, 'combat');
E.runOps(story, story.inv, [{ join: { key: 'peter', name: '彼得·克劳佛', story: true, health: 3, maxHealth: 3, sanity: 2, maxSanity: 2, at: '02072' } }, { join: { key: 'morgan', name: '弗朗西斯·摩尔根博士', story: true, health: 4, maxHealth: 4, sanity: 1, maxSanity: 1, buffs: { combat: 1 }, at: '02072' } }]);
const peterSA = story.storyAssets.find((a) => a.key === 'peter');
const morganSA = story.storyAssets.find((a) => a.key === 'morgan');
peterSA.controller = story.inv.id;
morganSA.controller = story.inv.id;
const thugStory = E.helpers.spawnEnemy(story, 'dwlThug', '02072');
const peterFast = c62.storyAbilityFor(story, peterSA, story.inv);
eq('彼得提供快速自动躲避', peterFast && peterFast.cost, 0);
story.inv.actions = 3;
story = E.act(story, { type: 'storyAbility', key: 'peter' }, story.inv.id, rng).state;
eq('彼得自动躲避罪犯', thugStory.exhausted, true);
eq('彼得横置', peterSA.exhausted, true);
eq('摩尔根给 +1 武力', E.helpers.totalStat(story, story.inv, 'combat'), combatBefore + 1);
const handBefore = story.inv.hand.length;
E.helpers.defeatEnemy(story, thugStory);
eq('击败敌人后摩尔根抽 1 张', story.inv.hand.length, handBefore + 1);
peterSA.controller = undefined;
c62.hooks.enemyPhaseStart(story);
const peterDamage = peterSA.damage;
eq('无人控制彼得时敌军阶段受 1 伤害', peterDamage, 0 + 1);
peterSA.damage = 2;
c62.hooks.enemyPhaseStart(story);
eq('彼得伤害达到 3 后移出游戏', story.storyAssets.some((a) => a.key === 'peter'), false);
eq('彼得被击败标记', story.flags.peterLost, true);

/* 02081/02082/02083 遭遇 */
eq('酒里有毒带涌动', c62.encounterSurge(newGame('oa_02062'), null, { surge: true }), true);
const suspicion = newGame('oa_02062');
suspicion.inv.location = '02071';
suspicion.inv.resources = 5;
suspicion.enemies[0].location = '02071';
E.helpers.runEncounterEffect('oa62Suspicion', suspicion, {}, rng, suspicion.inv);
eq('引起怀疑在罪犯上放毁灭', suspicion.enemies[0].doom, 1);
eq('引起怀疑未放置时不失资源', suspicion.inv.resources, 5);
const noCriminal = newGame('oa_02062');
noCriminal.inv.location = '02077';
noCriminal.inv.resources = 2;
E.helpers.runEncounterEffect('oa62Suspicion', noCriminal, {}, rng, noCriminal.inv);
eq('无罪犯时引起怀疑失去 2 资源', noCriminal.inv.resources, 0);

/* 02066 作弊与骷髅花费；02070/02077 撤退由通用行动覆盖 */
const cheat = newGame('oa_02062');
cheat.chaos = ['+1', '0', '-1', 'skull'];
const cheatOptions = c62.testTokenOptions(cheat, { token: '-1' }, cheat.inv);
eq('作弊可选其他标记', cheatOptions.some((o) => /scn:cheat:0/.test(o.key)), true);
const cheatFlow = { token: '-1', mod: -1 };
c62.testTokenChoice(cheat, cheatFlow, cheat.inv, 'scn:cheat:0');
eq('作弊把标记视作 0', cheatFlow.token, '0');
eq('作弊记住已作弊', cheat.flags.cheated, true);
cheat.inv.resources = 2;
const skullOptions = c62.testTokenOptions(cheat, { token: 'skull' }, cheat.inv);
eq('骷髅可花 2 资源视作 0', skullOptions.some((o) => o.key === 'scn:skull0'), true);
const skullFlow = { token: 'skull', mod: -2 };
c62.testTokenChoice(cheat, skullFlow, cheat.inv, 'scn:skull0');
eq('骷髅花费 2 资源', cheat.inv.resources, 0);
eq('骷髅视作 0', skullFlow.mod, 0);
const lateCheat = newGame('oa_02062');
lateCheat.act.stage = 2;
eq('02066 作弊在第二幕后仍可用', c62.testTokenOptions(lateCheat, { token: '-1' }, lateCheat.inv).some((o) => /scn:cheat:0/.test(o.key)), true);
eq('卡牌室赌局没有每场一次限制', !!c62.locationAbilities['02073'].once, false);
const frozen = newGame('oa_02062');
frozen.inv.threats = [{ kind: 'frozen', name: '呆若木鸡' }];
eq('呆若木鸡每轮第一次移动多花 1 行动', c62.actionCost(frozen, frozen.inv, 'move'), 1);
c62.actionCostPaid(frozen, frozen.inv, 'move');
eq('同轮攻击不再额外花行动', c62.actionCost(frozen, frozen.inv, 'fight'), 0);
eq('呆若木鸡不再限制回合结束外的轮末', !!c62.hooks.playerTurnEnd, true);
eq('月下美人有显式撤退行动', typeof (c62.locationAbilities['02070'] || {}).use, 'function');
eq('后巷有显式撤退行动', typeof (c62.locationAbilities['02077'] || {}).use, 'function');

/* 02075 调查失败失去 2 资源；02076 补给阶段不能抽牌/获得资源 */
const gallery = newGame('oa_02062');
gallery.inv.resources = 3;
E.helpers.runScenarioHook(gallery, 'investigate', { location: gallery.locations['02075'], success: false, inv: gallery.inv });
eq('画廊调查失败失去 2 资源', gallery.inv.resources, 1);
eq('VIP 区补给不抽牌', gallery.locations['02076'].noDrawOnUpkeep, true);
eq('VIP 区补给不得资源', gallery.locations['02076'].noResourceOnUpkeep, true);

/* 02070/02077 都可撤退 */
let resignOnly = newGame('oa_02062');
resignOnly.inv.location = '02070';
resignOnly = E.act(resignOnly, { type: 'resign' }, resignOnly.inv.id, rng).state;
eq('月下美人可撤退', resignOnly.inv.resigned, true);


/* ---------------- 02118 博物馆之夜 ---------------- */
let museum = newGame('oa_02118');
const msc = E.SCENARIOS.oa_02118;
eq('博物馆之夜已注册', !!msc, true);
eq('从博物馆大门开始', museum.inv.location, '02126');
eq('两个管理办公室只留一个', ['02130', '02131'].filter((id) => museum.locations[id]).length, 1);
eq('两个保安室只留一个', ['02128', '02129'].filter((id) => museum.locations[id]).length, 1);
eq('六张展厅全部未入场', ['02132', '02133', '02134', '02135', '02136', '02137'].every((id) => museum.locations[id].inPlay === false), true);
eq('展厅牌库 6 张', museum.locationDeck.length, 6);
eq('禁区展厅压库底', museum.locationDeck[5], '02137');
eq('第一幕 2 线索', museum.act.clues, 2);
eq('第一议程 5 doom', museum.agenda.max, 5);
eq('追猎恐魔带猎手与反击', msc.enemies.dwlHuntingHorror.hunter && msc.enemies.dwlHuntingHorror.retaliate, true);

/* 直接走破门分支进入第二幕（避免混沌袋随机导致 flake） */
museum.flags.brokeIn = true;
museum.inv.clues = 2;
museum.act.progress = 2;
museum = E.act(museum, { type: 'advanceAct' }, museum.inv.id, rng).state;
eq('破门直接进入第二幕', museum.act.stage, 2);
eq('大厅揭示', museum.locations['02127'].revealed, true);
ok('强行闯入带出哈罗德', museum.storyAssets.some((a) => a.key === 'harold'));
eq('第二幕标签为强行闯入', museum.act.label.indexOf('强行闯入') >= 0, true);
eq('破门分支第二幕卡面为 02124', museum.act.cardId, '02124');

/* 大厅用线索翻开展厅，直到禁区进场 */
museum.inv.location = '02127';
museum.inv.actions = 99;
for (let i = 0; i < 6; i++) {
  museum.inv.clues = 1;
  museum = E.act(museum, { type: 'locationAbility' }, museum.inv.id, rng).state;
}
eq('禁区展厅已入场', museum.locations['02137'].inPlay, true);
eq('五张展厅已入场', ['02132', '02133', '02134', '02135', '02136'].every((id) => museum.locations[id].inPlay), true);
eq('展厅牌库已空', museum.locationDeck.length, 0);

/* 进入禁区触发第二幕推进与追猎恐魔 */
museum.inv.actions = 99;
museum = E.act(museum, { type: 'move', to: '02137' }, museum.inv.id, rng).state;
eq('进入禁区推进到第三幕', museum.act.stage, 3);
eq('追猎恐魔在禁区', museum.enemies.filter((e) => e.key === 'dwlHuntingHorror').length, 1);
eq('恐魔位置', museum.enemies.find((e) => e.key === 'dwlHuntingHorror').location, '02137');

/* 先解决追猎恐魔，才能调查禁区 */
museum.inv.stats.combat = 12;
museum.inv.actions = 99;
const horror = museum.enemies.find((e) => e.key === 'dwlHuntingHorror');
horror.health = 1;
museum = E.act(museum, { type: 'fight', enemy: horror.id }, museum.inv.id, rng).state;
eq('击败追猎恐魔后放入混沌袋', museum.chaos.indexOf('hunter_horror') >= 0, true);

/* 清空禁区线索 -> 结局二选一 */
museum.inv.stats.int = 12;
museum.inv.actions = 99;
for (let i = 0; i < 3 && museum.locations['02137'].clues > 0; i++) {
  museum = E.act(museum, { type: 'investigate' }, museum.inv.id, rng).state;
}
eq('禁区线索清空', museum.locations['02137'].clues, 0);
ok('进入结局选择', !!museum.pendingResolution);
eq('结局可选毁书', museum.pendingResolution.choices.indexOf('R1') >= 0, true);
eq('结局可选保书', museum.pendingResolution.choices.indexOf('R2') >= 0, true);
museum = E.act(museum, { type: 'resolve', choice: 'R2' }, museum.inv.id, rng).state;
eq('R2 保书胜利', museum.resolution.result, 'win');
eq('保书标记', !!museum.flags.tomeKept, true);

/* 议程 1 背面：场上没有恐魔时在大厅生成 */
let mag = newGame('oa_02118');
E.SCENARIOS.oa_02118.hooks.agendaAdvanced(mag, { stage: 2 });
eq('议程 1 生成恐魔', mag.enemies.filter((e) => e.key === 'dwlHuntingHorror').length, 1);
eq('恐魔在博物馆大厅', mag.enemies[0].location, '02127');

/* 已在大厅的恐魔进入禁区时应被找到并移入，而不是生成第二只 */
let magAct18 = newGame('oa_02118');
E.helpers.spawnEnemy(magAct18, 'dwlHuntingHorror', '02127');
const magHorrorId = magAct18.enemies[0].id;
E.runOps(magAct18, magAct18.inv, msc.act[1].onAdvance, {});
E.helpers.runScenarioHook(magAct18, 'actAdvanced', { stage: 3 });
eq('已有恐魔时不重复生成', magAct18.enemies.filter((e) => e.key === 'dwlHuntingHorror').length, 1);
eq('复用原恐魔实例', magAct18.enemies[0].id, magHorrorId);
eq('恐魔被移入禁区', magAct18.enemies[0].location, '02137');
eq('恐魔被重整', magAct18.enemies[0].exhausted, false);

/* 敌军阶段开始揭示标记，符号则重整恐魔 */
mag.enemies[0].exhausted = true;
mag = E.act(mag, { type: 'endTurn' }, mag.inv.id, () => 0.999).state;
ok('敌军阶段开始会揭示标记', mag.logs.some((l) => l.indexOf('揭示混乱标记') >= 0));
eq('符号标记使恐魔重整', mag.enemies[0].exhausted, false);

/* 02118 官方细节：混乱标记、地点被动、剧情支援与遭遇 */
let m18 = newGame('oa_02118');
const s18 = E.SCENARIOS.oa_02118;
eq('骷髅默认 -1', E.helpers.tokenMod(m18, 'skull', m18.inv), -1);
eq('邪教徒 -1', E.helpers.tokenMod(m18, 'cultist', m18.inv), -1);
eq('石板 -2', E.helpers.tokenMod(m18, 'tablet', m18.inv), -2);
eq('长老印记 -3', E.helpers.tokenMod(m18, 'elder_thing', m18.inv), -3);
E.helpers.spawnEnemy(m18, 'dwlHuntingHorror', m18.inv.location);
eq('追猎同地点骷髅 -3', E.helpers.tokenMod(m18, 'skull', m18.inv), -3);

/* 大门：不能获得资源、只能撤退；大厅未揭示时从大门背面获得破门行动 */
let gate18 = newGame('oa_02118');
eq('大厅初始未入场', gate18.locations['02127'].inPlay, false);
eq('大厅未揭示时不能直接进入', E.act(gate18, { type: 'move', to: '02127' }, gate18.inv.id, rng).ok, false);
const gateRes = gate18.inv.resources;
gate18 = E.act(gate18, { type: 'resource' }, gate18.inv.id, rng).state;
eq('大门不能获得资源', gate18.inv.resources, gateRes);
const gateAb = s18.locationAbilitiesFor(gate18, gate18.locations['02126'], gate18.inv);
eq('大门有撤退与破门两个行动', gateAb.length, 2);
gate18.inv.actions = 3;
gate18 = E.act(gate18, { type: 'locationAbility', slot: 1 }, gate18.inv.id, rng).state;
eq('破门成功揭示大厅', gate18.locations['02127'].revealed, true);
eq('破门后进入第二幕', gate18.act.stage, 2);
eq('破门分支带出哈罗德', gate18.storyAssets.some((a) => a.key === 'harold' && a.controller === gate18.inv.id), true);

/* 混乱标记失败/成功效果 */
let marks18 = newGame('oa_02118');
marks18.inv.location = '02127';
marks18.locations['02127'].clues = 0;
marks18.inv.clues = 1;
s18.hooks.testResolved(marks18, { inv: marks18.inv, token: 'tablet', success: false });
eq('石板失败返回线索', marks18.locations['02127'].clues, 1);
eq('石板失败扣调查员线索', marks18.inv.clues, 0);
marks18.inv.assets = ['01001'];
s18.hooks.testResolved(marks18, { inv: marks18.inv, token: 'elder_thing', success: false });
eq('长老印记失败弃支援', marks18.inv.assets.length, 0);
eq('弃掉的支援进入弃牌堆', marks18.inv.discard.indexOf('01001') >= 0, true);
s18.hooks.testResolved(marks18, { inv: marks18.inv, token: 'cultist', success: false });
eq('邪教徒失败生成追猎恐魔', marks18.enemies.filter((e) => e.key === 'dwlHuntingHorror').length, 1);
eq('恐魔生成在当前地点', marks18.enemies[0].location, '02127');

/* 保安室每回合一次；亚当控制时压缩为单行动 */
let security18 = newGame('oa_02118');
const secId = ['02128', '02129'].find((id) => security18.locations[id]);
security18.inv.location = secId;
security18.inv.actions = 6;
const sec1 = E.act(security18, { type: 'locationAbility', slot: 0 }, security18.inv.id, rng);
eq('保安室第一次可用', sec1.ok, true);
const sec2 = E.act(sec1.state, { type: 'locationAbility', slot: 0 }, security18.inv.id, rng);
eq('保安室第二次被每回合一次阻止', sec2.ok, false);
const adam18 = { key: 'adam', name: '亚当·林奇', controller: security18.inv.id, location: secId };
const adamGame = newGame('oa_02118');
const adamSec = ['02128', '02129'].find((id) => adamGame.locations[id]);
adam18.controller = adamGame.inv.id;
adam18.location = adamSec;
adamGame.inv.location = adamSec;
adamGame.storyAssets.push(adam18);
eq('亚当把保安室压缩为 1 行动', s18.locationAbilitiesFor(adamGame, adamGame.locations[adamSec], adamGame.inv)[0].cost, 1);

/* 展厅敏捷、哈罗德智力 */
let museumStat = newGame('oa_02118');
museumStat.locations['02132'].inPlay = true;
museumStat.inv.location = '02132';
const agiHere = E.helpers.totalStat(museumStat, museumStat.inv, 'agi');
museumStat.inv.location = '02126';
const agiGate = E.helpers.totalStat(museumStat, museumStat.inv, 'agi');
eq('展厅 +2 敏捷', agiHere - agiGate, 2);
museumStat.storyAssets.push({ key: 'harold', name: '哈罗德·维尔斯特', controller: museumStat.inv.id, location: '02127' });
museumStat.inv.location = '02127';
museumStat.testFlow = { opts: { investigate: true } };
eq('哈罗德在米斯卡塔尼克调查 +2 智力', s18.statModifier(museumStat, museumStat.inv, 'int'), 2);
museumStat.inv.location = '00000';
eq('哈罗德离开米斯卡塔尼克不加智力', s18.statModifier(museumStat, museumStat.inv, 'int'), 0);
delete museumStat.testFlow;
eq('亚当不再错误加意志', (museumStat.storyAssets || []).some((a) => a.key === 'adam' && a.buffs && a.buffs.will), false);

/* 追猎恐魔与暗影之子 */
let horror18 = newGame('oa_02118');
E.helpers.spawnEnemy(horror18, 'dwlHuntingHorror', horror18.inv.location);
eq('新生追猎附属暗影之子', horror18.flags.shadowSpawnedAttached, true);
eq('初始暗影之子 0 资源', horror18.flags.shadowSpawnedRes, 0);
E.helpers.shadowSpawned(horror18, null);
eq('已附属时再加 1 资源', horror18.flags.shadowSpawnedRes, 1);
eq('暗影之子提高战斗', horror18.enemies[0].fight, 3);
eq('暗影之子提高生命', horror18.enemies[0].health, 4);
E.helpers.shadowSpawned(horror18, 2);
eq('3 资源获得庞大', horror18.enemies[0].massive, true);

/* 02143 暗影潜随 */
let pursuit18 = newGame('oa_02118');
E.helpers.spawnEnemy(pursuit18, 'dwlHuntingHorror', pursuit18.inv.location);
pursuit18.enemies[0].exhausted = true;
const beforeDamage = pursuit18.inv.damage || 0;
E.helpers.runEncounterEffect('oa18ShadowPursuit', pursuit18, { id: '02143' }, rng, pursuit18.inv);
eq('暗影潜随使恐魔重整', pursuit18.enemies[0].exhausted, false);
eq('暗影潜随使恐魔交战', pursuit18.enemies[0].engagedWith.indexOf(pursuit18.inv.id) >= 0, true);
eq('暗影潜随攻击所在地点调查员', pursuit18.inv.damage > beforeDamage, true);
ok('有恐魔时暗影潜随不涌动', s18.encounterSurge(pursuit18, pursuit18.inv, { id: '02143' }) === false);
let noPursuit18 = newGame('oa_02118');
ok('无恐魔时暗影潜随涌动', s18.encounterSurge(noPursuit18, noPursuit18.inv, { id: '02143' }) === true);

/* 02144 通往异界的道路：同地点 +2 难度、失败二选一 */
let road18 = newGame('oa_02118');
E.helpers.spawnEnemy(road18, 'dwlHuntingHorror', road18.inv.location);
road18.inv.stats.will = 0;
E.helpers.runEncounterEffect('oa18Road', road18, { id: '02144' }, rng, road18.inv);
eq('通往异界道路失败弹出二选一', !!road18.pendingChoice && road18.pendingChoice.options.length, 2);
E.act(road18, { type: 'choose', choice: 'discard5' }, road18.inv.id, rng);
eq('选择弃牌后清空选择', road18.pendingChoice, null);

/* 02145 短暂的展览按差值失去行动 */
let exhibit18 = newGame('oa_02118');
exhibit18.inv.stats.int = -100;
exhibit18.inv.actions = 3;
E.helpers.runEncounterEffect('oa18Exhibition', exhibit18, { id: '02145' }, rng, exhibit18.inv);
eq('展览失败按差值失去行动', exhibit18.inv.actions, 0);

/* 02146 尾随之蛇：无恐魔时检索、生成并交战 */
let tail18 = newGame('oa_02118');
const tailBase = tail18.agenda.doom;
E.helpers.runEncounterEffect('oa18Tail', tail18, { id: '02146' }, rng, tail18.inv);
eq('尾随生成恐魔并交战', tail18.enemies[0].engagedWith.indexOf(tail18.inv.id) >= 0, true);
eq('尾随不增加毁灭', tail18.agenda.doom, tailBase);

let train = newGame('oa_02159');
eq('疯狂列车已注册', !!E.SCENARIOS.oa_02159, true);
eq('卡面事实用官方名', E.SCENARIOS.oa_02159.locations['02172'].name, '卧车');
eq('车厢链共 7 节（6 车厢 + 1 车头）', train.trainOrder.length, 7);
eq('车头是链尾', ENGINE_IDS_TEST.indexOf(train.trainOrder[6]) >= 0, true);
eq('起点在最左车厢', train.inv.location, train.trainOrder[0]);
eq('最左车厢已揭示', train.locations[train.trainOrder[0]].revealed, true);
eq('场上正好 7 节车厢', Object.keys(train.locations).filter((id) => train.locations[id].inPlay !== false).length, 7);
eq('另外两节车厢已从游戏移除', Object.keys(train.locations).filter((id) => train.locations[id].removedFromGame).length, 2);
eq('车厢之间单向相邻', train.locations[train.trainOrder[0]].links.length, 1);

train.locations[train.trainOrder[0]].clues = 2;
let blocked = E.act(train, { type: 'move', to: train.trainOrder[1] }, train.inv.id, rng);
eq('左边车厢还有线索时不能前进', blocked.ok, false);
train.locations[train.trainOrder[0]].clues = 0;
train.inv.actions = 3;
let moved = E.act(train, { type: 'move', to: train.trainOrder[1] }, train.inv.id, rng);
eq('清空左边车厢后可以前进', moved.ok, true);
eq('进入第二车厢', moved.state.inv.location, train.trainOrder[1]);

/* 一路清到车头：进入车头即推进第一幕 */
let tstate = moved.state;
(tstate.enemies || []).forEach((e) => { e.engagedWith = []; });
for (let i = 1; i < tstate.trainOrder.length - 1; i++) {
  tstate.locations[tstate.trainOrder[i]].clues = 0;
  tstate.inv.actions = 3;
  tstate.inv.health = tstate.inv.maxHealth || 10;
  tstate.inv.horror = 0;
  (tstate.enemies || []).forEach((e) => { e.engagedWith = []; });
  const step = E.act(tstate, { type: 'move', to: tstate.trainOrder[i + 1] }, tstate.inv.id, rng);
  if (!step.ok || !step.state) { console.log('  move failed at ' + i + ': ' + step.msg); break; }
  tstate = step.state;
}
eq('进入车头', tstate.inv.location, tstate.trainOrder[tstate.trainOrder.length - 1]);
eq('目标达成推进到第二幕', tstate.act.stage, 2);
eq('第二幕是发动引擎', tstate.act.label.indexOf('发动引擎') >= 0, true);
ok('进入车头后弹出敏捷/意志选择', !!tstate.pendingChoice && tstate.pendingChoice.options.length === 2, tstate.pendingChoice && tstate.pendingChoice.options.map((o) => o.key).join(','));
ok('选择包含敏捷和意志', !!tstate.pendingChoice && tstate.pendingChoice.options.some((o) => o.key === 'agi') && tstate.pendingChoice.options.some((o) => o.key === 'will'), '');
tstate.pendingChoice = null;

/* 车头清空线索 → 结局 R1 */
tstate.locations[tstate.trainOrder[tstate.trainOrder.length - 1]].clues = 0;
tstate.inv.actions = 3;
const fin = E.act(tstate, { type: 'advanceAct' }, tstate.inv.id, rng);
ok('车头无线索后进入结局', !!tstate.resolution || tstate.phase === 'ended' || !!tstate.pendingResolution, (fin && fin.msg) || (tstate.pendingResolution && tstate.pendingResolution.choices));

/* 议程到阈值：吞掉最左车厢 */
let eaten = newGame('oa_02159');
const firstCar = eaten.trainOrder[0];
E.SCENARIOS.oa_02159.hooks.agendaAdvanced(eaten, { stage: 2, terminal: false });
eq('议程推进吞掉一节车厢', eaten.trainOrder.length, 6);
ok('被吞车厢从地点表移除', !eaten.locations[firstCar]);
let retreat = newGame('oa_02159');
const retreatStart = retreat.trainOrder.length;
E.SCENARIOS.oa_02159.hooks.agendaAdvanced(retreat, { stage: 4, terminal: false });
eq('02162 一次吞掉两节车厢', retreat.trainOrder.length, retreatStart - 2);

/* 蒸汽之爪：本轮不能离开 */
let locked = newGame('oa_02159');
E.runOps(locked, locked.inv, [{ moveLock: true }], { location: locked.locations[locked.inv.location] });
locked.inv.actions = 3;
eq('被蒸汽之爪锁住后不能移动', E.act(locked, { type: 'move', to: locked.trainOrder[1] }, locked.inv.id, rng).ok, false);

/* 铁轨断裂：本地点受伤 4+ 的人弃 1 支援 */
let derail = newGame('oa_02159');
derail.inv.damage = 4;
derail.inv.assets = [{ name: '手电筒' }];
E.runOps(derail, derail.inv, [{ actionAllHere: -1 }, { discardAssetIfDamaged: { damage: 4, count: 1 } }], { location: derail.locations[derail.inv.location] });
eq('重伤者弃掉支援', derail.inv.assets.length, 0);

/* 02159 混乱标记：骷髅按议程序号，困难再 -1 */
let tokTrain = newGame('oa_02159');
tokTrain.agenda.stage = 3;
eq('骷髅按当前议程 3 => -3', E.SCENARIOS.oa_02159.tokenRules.skull(tokTrain), -3);
tokTrain.difficulty = 'hard';
eq('困难骷髅 => -4', E.SCENARIOS.oa_02159.tokenRules.skull(tokTrain), -4);
tokTrain.difficulty = 'standard';

/* 石板：最近异教徒敌人 +1 毁灭；困难所有异教徒 +1 */
const nearCult = tokTrain.trainOrder[1];
tokTrain.enemies.push({ id: 'cult59a', key: 'cult59a', name: '异教徒甲', traits: '异教徒', health: 3, maxHealth: 3, location: nearCult, engagedWith: [], engaged: false });
E.SCENARIOS.oa_02159.hooks.testResolved(tokTrain, { inv: tokTrain.inv, token: 'tablet', success: false });
eq('石板给最近异教徒 +1 毁灭', tokTrain.enemies[0].doom, 1);
tokTrain.enemies.push({ id: 'cult59b', key: 'cult59b', name: '异教徒乙', traits: '异教徒', health: 3, maxHealth: 3, location: tokTrain.trainOrder[2], engagedWith: [], engaged: false });
tokTrain.difficulty = 'hard';
const doomA = tokTrain.enemies[0].doom;
const doomB = tokTrain.enemies[1].doom;
E.SCENARIOS.oa_02159.hooks.testResolved(tokTrain, { inv: tokTrain.inv, token: 'tablet', success: false });
eq('困难石板给所有异教徒 +1', tokTrain.enemies[0].doom, doomA + 1);
eq('困难石板覆盖远处异教徒', tokTrain.enemies[1].doom, (Number(doomB) || 0) + 1);

/* 邪教徒：失败且是自己的回合，失去全部行动并结束回合 */
tokTrain.difficulty = 'standard';
tokTrain.inv.actions = 3;
tokTrain.inv.turnDone = false;
tokTrain.phase = 'investigation';
tokTrain.inv = tokTrain.players[0];
E.SCENARIOS.oa_02159.hooks.testResolved(tokTrain, { inv: tokTrain.inv, token: 'cultist', success: false });
eq('邪教徒失败后行动归零', tokTrain.inv.actions, 0);
eq('邪教徒失败后回合结束', tokTrain.inv.turnDone, true);
eq('困难邪教徒会再揭示一个标记', E.SCENARIOS.oa_02159.revealAnotherToken(tokTrain, 'cultist'), false);
tokTrain.difficulty = 'hard';
eq('困难困难邪教徒再揭示标记', E.SCENARIOS.oa_02159.revealAnotherToken(tokTrain, 'cultist'), true);

/* 长老印记：困难按失败差额逐张选择弃手牌 */
tokTrain.difficulty = 'hard';
tokTrain.inv.hand = ['01001', '01002'];
tokTrain.inv.discard = [];
tokTrain.lastTest = { by: 2 };
E.SCENARIOS.oa_02159.hooks.testResolved(tokTrain, { inv: tokTrain.inv, token: 'elder_thing', success: false });
ok('长老印记弹出弃手牌选择', !!tokTrain.pendingChoice && tokTrain.pendingChoice.options.length === 2, tokTrain.pendingChoice && tokTrain.pendingChoice.options.length);
const discardCtx = tokTrain.pendingChoice && tokTrain.pendingChoice.data;
E.SCENARIOS.oa_02159.hooks.choiceResolved(tokTrain, { choice: '0', data: discardCtx, inv: tokTrain.inv.id });
eq('弃掉第一张手牌', tokTrain.inv.hand.length, 1);
ok('困难长老印记继续要求第二张', !!tokTrain.pendingChoice, tokTrain.pendingChoice && tokTrain.pendingChoice.data.remaining);
E.SCENARIOS.oa_02159.hooks.choiceResolved(tokTrain, { choice: '0', data: tokTrain.pendingChoice.data, inv: tokTrain.inv.id });
eq('困难长老印记弃满差额', tokTrain.inv.hand.length, 0);
eq('弃满后关闭选择', tokTrain.pendingChoice, null);

/* 02179 无助的旅客：涌动、左边地点入场、谈判控制、离场全队恐惧 */
let helpless = newGame('oa_02159');
helpless.inv.location = helpless.trainOrder[1];
E.helpers.runEncounterEffect('esxHelpless', helpless, { id: '02179', name: '无助的旅客' }, rng, helpless.inv);
const passenger = helpless.storyAssets.find((a) => a.code === '02179');
eq('无助旅客放在左边地点', passenger && passenger.location, helpless.trainOrder[0]);
eq('无助旅客带涌动', E.SCENARIOS.oa_02159.encounterSurge(helpless, helpless.inv, { id: '02179' }), true);
helpless.inv.location = helpless.trainOrder[0];
const passengerAbility = E.SCENARIOS.oa_02159.storyAbilityFor(helpless, passenger, helpless.inv);
ok('无助旅客提供谈判行动', !!passengerAbility, passengerAbility && passengerAbility.label);
passengerAbility.use(helpless, helpless.inv, passenger, rng);
eq('谈判后控制旅客', passenger.controller, helpless.inv.id);
const horrorBefore = helpless.inv.horror;
E.SCENARIOS.oa_02159.hooks.storyAssetLeftPlay(helpless, { asset: passenger });
eq('旅客离场每位调查员受 1 恐惧', helpless.inv.horror, horrorBefore + 1);
eq('离场旅客移出游戏', helpless.storyAssets.length, 0);

/* 02182/02183/招聘：遭遇牌库数量、检索与右侧横置生成 */
let encTrain = newGame('oa_02159');
eq('遭遇牌库含 3 张无助旅客', encTrain.encounter.deck.filter((c) => String(c.id) === '02179').length, 3);
eq('遭遇牌库含 2 张黏液恐魔', encTrain.encounter.deck.filter((c) => String(c.key) === 'trainHorror' || String(c.id) === '02182').length, 2);
eq('遭遇牌库共 17 张', encTrain.encounter.deck.length, 17);
let searchTrain = newGame('oa_02159');
searchTrain.encounter.deck = [{ id: '02182', key: 'trainHorror', name: '黏液恐魔' }, { id: '02178', name: '跨越时空' }];
searchTrain.encounter.discard = [];
E.runOps(searchTrain, searchTrain.inv, [{ searchEncounterCard: { id: '02182', enemy: 'trainHorror' } }], { location: searchTrain.locations[searchTrain.inv.location] });
eq('查找并生成黏液恐魔', searchTrain.enemies.filter((e) => e.key === 'trainHorror').length, 1);
eq('检索后从遭遇牌库移除', searchTrain.encounter.deck.length, 1);
let beastTrain = newGame('oa_02159');
beastTrain.inv.location = beastTrain.trainOrder[2];
E.runOps(beastTrain, beastTrain.inv, [{ spawnRight: { enemy: 'trainBeast' } }], { location: beastTrain.locations[beastTrain.inv.location] });
const beast = beastTrain.enemies.find((e) => e.key === 'trainBeast');
eq('巨兽生成在右边地点', beast && beast.location, beastTrain.trainOrder[3]);
eq('巨兽横置入场', beast && beast.exhausted, true);

/* 02162/02163 各吞两节；02164 R2 带 1 点精神创伤 */
const r2def = E.SCENARIOS.oa_02159.resolutions.R2;
eq('结局 R2 带 1 点精神创伤', r2def.trauma && r2def.trauma.mental, 1);
eq('02164 终结议程存在', E.SCENARIOS.oa_02159.agenda[4].terminal, true);

/* ---------------- 02195 血色祭坛 ---------------- */
let blood = newGame('oa_02195');
eq('血色祭坛已注册', !!E.SCENARIOS.oa_02195, true);
eq('起点公共空地', blood.inv.location, '02201');
eq('五张村中地点入场', Object.keys(blood.locations).filter((id) => /^0220[2-9]$/.test(id) || /^0221[0-3]$/.test(id)).filter((id) => blood.locations[id].inPlay !== false).length, 5);
eq('隐藏密室初始不在场', blood.locations['02214'].inPlay, false);
eq('隐藏密室/钥匙/3 张遭遇在五个地点底下', Object.keys(blood.locations).filter((id) => blood.locations[id].under).length, 5);
eq('底下有 1 张隐藏密室', Object.keys(blood.locations).filter((id) => blood.locations[id].under && blood.locations[id].under.kind === 'chamber').length, 1);
eq('底下有 1 把钥匙', Object.keys(blood.locations).filter((id) => blood.locations[id].under && blood.locations[id].under.kind === 'key').length, 1);
eq('底下有 3 张遭遇牌', Object.keys(blood.locations).filter((id) => blood.locations[id].under && blood.locations[id].under.kind === 'encounter').length, 3);
eq('第一幕无线索', blood.act.clues, 0);
eq('第一议程 6 doom', blood.agenda.max, 6);
eq('潜在牺牲池 5 人', blood.sacrificePool.length, 5);

/* 混沌标记：骷髅数没有遭遇牌的地点，标准最多 -4；邪教徒/石板/旧日 */
eq('标准骷髅先算 3 个无遭遇地点', E.SCENARIOS.oa_02195.tokenRules.skull(blood), -3);
blood.difficulty = 'hard';
eq('困难骷髅不封顶', E.SCENARIOS.oa_02195.tokenRules.skull(blood), -3);
blood.difficulty = 'standard';
Object.values(blood.locations).forEach((l) => { if (l.under) l.under = null; });
eq('标准骷髅最多 -4', E.SCENARIOS.oa_02195.tokenRules.skull(blood), -4);
Object.values(blood.locations).forEach((l) => { l.under = null; });
blood.difficulty = 'hard';
eq('困难骷髅无遭遇可到 -6', E.SCENARIOS.oa_02195.tokenRules.skull(blood), -6);
/* 重新建局，保留底牌布局供后续流程 */
blood = newGame('oa_02195');
eq('邪教徒标准 -2', E.SCENARIOS.oa_02195.tokenRules.cultist(blood), -2);
eq('石板在隐藏密室要再揭示', E.SCENARIOS.oa_02195.revealAnotherToken(blood, 'tablet', { location: '02214' }), true);
eq('石板不在密室不揭示', E.SCENARIOS.oa_02195.revealAnotherToken(blood, 'tablet', { location: '02201' }), false);
blood.difficulty = 'hard';
eq('困难石板总再揭示', E.SCENARIOS.oa_02195.revealAnotherToken(blood, 'tablet', { location: '02201' }), true);
eq('困难邪教徒 -4', E.SCENARIOS.oa_02195.tokenRules.cultist(blood), -4);
eq('困难石板 -3', E.SCENARIOS.oa_02195.tokenRules.tablet(blood), -3);
blood.difficulty = 'standard';

/* 遭遇牌：29 张；灵魂之歌带险境与涌动 */
eq('遭遇牌库与底牌共 29 张', blood.encounter.deck.length + Object.values(blood.locations).filter((l) => l.under && l.under.kind === 'encounter').length, 29);
eq('灵魂之歌带涌动', E.SCENARIOS.oa_02195.encounterSurge(blood, blood.inv, { id: '02221' }), true);
eq('灵魂之歌带险境', E.SCENARIOS.oa_02195.encounters.filter((c) => c.id === '02221').every((c) => c.peril === true), true);
eq('夜鹰 3 张', blood.encounter.deck.filter((c) => c.key === 'whippoorwill').length, 3);
eq('追猎夜魇 2 张', blood.encounter.deck.filter((c) => c.key === 'huntingNightgaunt').length, 2);

/* 地点底下：先取钥匙，再显现密室，附属钥匙，进入密室 */
const keyLoc = Object.keys(blood.locations).find((id) => blood.locations[id].under && blood.locations[id].under.kind === 'key');
const chamberLoc = Object.keys(blood.locations).find((id) => blood.locations[id].under && blood.locations[id].under.kind === 'chamber');
for (const id of [keyLoc, chamberLoc]) { blood.locations[id].clues = 0; blood.locations[id].revealed = true; }
blood.inv.location = keyLoc;
blood.inv.actions = 3;
let fast = E.SCENARIOS.oa_02195.locationAbilitiesFor(blood, blood.locations[keyLoc], blood.inv).find((a) => /地点底下/.test(a.label));
ok('无线索地点提供抽底牌快速能力', !!fast, fast && fast.label);
let fr = fast && fast.use(blood, blood.inv, blood.locations[keyLoc]);
eq('取得密室钥匙', !!(blood.storyAssets || []).find((a) => a.code === '02215'), true);
blood.inv.location = chamberLoc;
blood.inv.actions = 3;
fast = E.SCENARIOS.oa_02195.locationAbilitiesFor(blood, blood.locations[chamberLoc], blood.inv).find((a) => /地点底下/.test(a.label));
fr = fast && fast.use(blood, blood.inv, blood.locations[chamberLoc]);
eq('隐藏密室被放入场', blood.locations['02214'].inPlay, true);
eq('隐藏密室与抽牌地点相连', blood.locations['02214'].links[0], chamberLoc);
const attach = E.SCENARIOS.oa_02195.locationAbilitiesFor(blood, blood.locations[chamberLoc], blood.inv).find((a) => /钥匙/.test(a.label));
ok('钥匙可在相连地点附属', !!attach, attach && attach.label);
let at = attach && attach.use(blood, blood.inv, blood.locations[chamberLoc]);
eq('钥匙附属后门锁打开', blood.flags.chamberKeyAttached, true);
blood.inv.clues = 5;
blood.inv.actions = 3;
let moveChamber = E.act(blood, { type: 'move', to: '02214' }, blood.inv.id, rng);
ok('拿到钥匙后能进密室', moveChamber.ok, moveChamber.msg);
blood = moveChamber.state || blood;
eq('进入密室推进第二幕', blood.act.stage, 2);
ok('全村线索集中到密室', blood.locations['02214'].clues > 0, blood.locations['02214'].clues);
const silas = blood.enemies.find((e) => e.key === 'silas');
eq('毕晓普在密室', (silas || {}).location, '02214');
eq('毕晓普庞大', !!silas && silas.massive, true);
eq('毕晓普无借机攻击', !!silas && silas.noAoO, true);
eq('毕晓普胜利 2', !!silas && silas.victory, 2);
eq('毕晓普 1 人 6 血', !!silas && silas.health, 6);
eq('隐藏密室胜利 2', blood.locations['02214'].victory, 2);

/* 2 人时毕晓普每调查员 6 血 */
let blood2 = E.createInitial([], rng, { scenario: 'oa_02195', investigators: ['detective', 'scholar'] });
const b2inv = E.helpers.spawnEnemy(blood2, 'silas', '02214');
eq('毕晓普 2 人 12 血', b2inv.health, 12);

/* 击败毕晓普 → R1；第二幕清空密室按死灵之书走 R2/R3 */
blood.act.stage = 2;
E.SCENARIOS.oa_02195.hooks.enemyDefeated(blood, { enemy: blood.enemies.find((e) => e.key === 'silas') });
ok('击败毕晓普进入 R1', blood.pendingResolution && blood.pendingResolution.choices.indexOf('R1') >= 0, blood.pendingResolution && blood.pendingResolution.choices);
let r23 = newGame('oa_02195');
r23.act.stage = 2; r23.locations['02214'].inPlay = true; r23.locations['02214'].clues = 0;
r23.flags.tomeKept = true;
E.SCENARIOS.oa_02195.hooks.enterLocation(r23, { inv: r23.inv, location: r23.locations['02214'], to: r23.locations['02214'] });
ok('有死灵之书走 R2', r23.pendingResolution && r23.pendingResolution.choices.indexOf('R2') >= 0, r23.pendingResolution && r23.pendingResolution.choices);
let r3 = newGame('oa_02195');
r3.act.stage = 2; r3.locations['02214'].inPlay = true; r3.locations['02214'].clues = 0;
E.SCENARIOS.oa_02195.hooks.enterLocation(r3, { inv: r3.inv, location: r3.locations['02214'], to: r3.locations['02214'] });
ok('无死灵之书走 R3', r3.pendingResolution && r3.pendingResolution.choices.indexOf('R3') >= 0, r3.pendingResolution && r3.pendingResolution.choices);

/* 三处地点限制 */
eq('芦苇屋禁止打出事件', E.SCENARIOS.oa_02195.locations['02210'].noEvents, true);
eq('学校禁止投入技能卡', E.SCENARIOS.oa_02195.locations['02212'].noSkillCommit, true);
eq('学校线索只能调查获得', E.SCENARIOS.oa_02195.locations['02213'].noClueOutsideInvestigate, true);
let restrict = newGame('oa_02195');
restrict.locations['02201'].noEvents = true;
restrict.locations['02201'].noSkillCommit = true;
restrict.locations['02201'].noClueOutsideInvestigate = true;
restrict.inv.location = '02201';
restrict.inv.hand = ['10002'];
restrict.inv.resources = 5;
restrict.inv.actions = 3;
eq('芦苇屋里事件打不出', E.act(restrict, { type: 'play', index: 0 }, restrict.inv.id, rng).ok, false);
restrict.inv.hand = ['10029'];
restrict.inv.actions = 3;
restrict.inv.clues = 0;
restrict.locations['02201'].clues = 1;
E.act(restrict, { type: 'investigate', commit: [0] }, restrict.inv.id, rng);
ok('学校里技能卡不能投入', restrict.logs.some((l) => l.indexOf('不能投入技能卡') >= 0));
restrict.inv.clues = 0;
E.runOps(restrict, restrict.inv, [{ clue: 1 }], { location: restrict.locations['02201'] });
eq('学校里非调查不能拿线索', restrict.inv.clues, 0);

/* 潜在牺牲池：盟友进池，密谋推进时沉底 */
let pool = newGame('oa_02195');
pool.inv.assets = ['10041'];
E.runOps(pool, pool.inv, [{ sacrificeAlly: { damage: 2 } }], { location: pool.locations['02201'] });
eq('盟友进入潜在牺牲池', pool.sacrificePool.length, 6);
eq('盟友已离开场上', pool.inv.assets.length, 0);
pool.sacrificePool.push({ key: 'x', name: '村民甲' }, { key: 'y', name: '村民乙' });
E.SCENARIOS.oa_02195.hooks.agendaAdvanced(pool, { stage: 2, terminal: false });
eq('议程推进吞掉一名潜在牺牲', pool.sacrificePool.length, 7);

/* 终局议程：沉掉全部潜在牺牲、撤退全员、进入无结局 R0 */
let r0 = newGame('oa_02195');
r0.agenda.stage = 3;
r0.inv.actions = 3;
E.helpers.advanceAgenda(r0);
eq('终局议程沉掉全部潜在牺牲', r0.sacrificePool.length, 0);
eq('终局记录仪式完成', r0.flags.ritualCompleted, true);
ok('终局全员撤退', r0.players.every((p) => p.resigned), r0.players.map((p) => p.resigned).join(','));
ok('终局待选 R0', !!r0.pendingResolution && r0.pendingResolution.choices[0] === 'R0', r0.pendingResolution && r0.pendingResolution.choices);
r0 = E.act(r0, { type: 'resolve', choice: 'R0' }, r0.inv.id, rng).state;
eq('R0 记录仪式完成', r0.flags.ritualCompleted, true);
eq('R0 结束本章', r0.phase, 'ended');

/* 02206 奥斯本杂货店：所有资源获得路径都被禁止 */
let store = newGame('oa_02195');
if (!store.locations['02206']) {
  store.locations['02206'] = {
    id: '02206', name: '奥斯本杂货店', inPlay: true, revealed: true,
    clues: 0, shroud: 2, links: ['02201'], noResources: true
  };
  store.locations['02201'].links = (store.locations['02201'].links || []).concat('02206');
}
store.locations['02206'].inPlay = true;
store.inv.location = '02206';
store.inv.resources = 3;
store.inv.actions = 3;
eq('杂货店拿资源行动被禁止', E.act(store, { type: 'resource' }, store.inv.id, rng).ok, false);
store.inv.hand = ['10002'];
store.inv.actions = 3;
const storeBefore = store.inv.resources;
E.act(store, { type: 'play', index: 0 }, store.inv.id, rng);
const storeAfterPlay = store.inv.resources;
ok('杂货店中外快不能获得资源', storeAfterPlay <= storeBefore, storeBefore + ' -> ' + storeAfterPlay);
store.inv.actions = 3;
E.act(store, { type: 'endTurn' }, store.inv.id, rng);
eq('杂货店维持阶段不能获得资源', store.inv.resources, storeAfterPlay);

/* 遭遇：不谐之地、肮脏与寂静、灵魂之歌额外伤害、夜鹰光环 */
let uh = newGame('oa_02195');
E.helpers.runEncounterEffect('botaUnhallowedCountry', uh, { id: '02088', name: '不谐之地' }, rng, uh.inv);
eq('不谐之地进入威胁区', uh.inv.threats.filter((t) => t.kind === 'unhallowed').length, 1);
eq('不谐之地禁止盟友', E.SCENARIOS.oa_02195.playBlocked(uh, uh.inv, E.CARDS['10041']), true);
let sordid = newGame('oa_02195');
E.helpers.runEncounterEffect('botaSordidSilent', sordid, { id: '02089', name: '肮脏与寂静' }, rng, sordid.inv);
const sordidLoc = sordid.inv.location;
const horBefore = sordid.inv.horror;
E.SCENARIOS.oa_02195.hooks.roundEnd(sordid);
eq('肮脏与寂静回合末 1 恐惧', sordid.inv.horror, horBefore + 1);
E.SCENARIOS.oa_02195.hooks.agendaAdvanced(sordid, { stage: 2, terminal: false });
eq('议程推进弃掉肮脏与寂静', sordid.locations[sordidLoc].sordid, false);
let psy = newGame('oa_02195');
E.helpers.runEncounterEffect('botaPsychopomp', psy, { id: '02221', name: '灵魂之歌' }, rng, psy.inv);
const psyDamage = psy.inv.damage;
E.helpers.takeDamage(psy, psy.inv, 1);
eq('灵魂之歌额外 +2 伤害', psy.inv.damage, psyDamage + 3);
eq('灵魂之歌结算后弃掉', psy.inv.threats.filter((t) => t.kind === 'psychopomp').length, 0);
let wh = newGame('oa_02195');
const baseWill = wh.inv.stats.will;
E.helpers.spawnEnemy(wh, 'whippoorwill', wh.inv.location);
eq('夜鹰光环 -1 所有技能', E.helpers.totalStat(wh, wh.inv, 'will'), baseWill - 1);

/* 绑架！：失败拖走盟友并附属议程；议程推进额外沉底 */
let kid = newGame('oa_02195');
kid.inv.assets = ['10041'];
kid.inv.stats.will = -10;
E.helpers.runEncounterEffect('botaKidnapped', kid, { id: '02220', name: '绑架！' }, rng, kid.inv);
kid.pendingChoice && (kid = E.act(kid, { type: 'choose', choice: 'will' }, kid.inv.id, rng).state || kid);
eq('绑架失败盟友进池', kid.sacrificePool.length, 6);
eq('绑架附着议程', kid.agenda.kidnapped, 1);
E.SCENARIOS.oa_02195.hooks.agendaAdvanced(kid, { stage: 2, terminal: false });
eq('议程推进连同绑架额外沉底', kid.sacrificePool.length, 4);

/* 008? 02224 生成在任意无人地点；被击败后发现任意地点 1 线索 */
/* 02224 生成在任意无人地点；被击败后发现任意地点 1 线索 */
let mouth = newGame('oa_02195');
Object.keys(mouth.locations).forEach((id) => { mouth.locations[id].clues = 0; });
const mouthLoc = Object.keys(mouth.locations).find((id) => id !== '02201');
mouth.locations[mouthLoc].clues = 2;
const mouthE = E.helpers.spawnEnemy(mouth, 'dwlMouthServant', '02201');
mouth.inv.location = '02201';
mouth.inv.stats.combat = 12;
mouth.inv.actions = 9;
mouthE.health = 1;
mouth = E.act(mouth, { type: 'fight', enemy: mouthE.id }, mouth.inv.id, rng).state;
eq('02224 被击败后发现线索', mouth.locations[mouthLoc].clues, 1);
eq('线索进入击败者', mouth.inv.clues, 1);

/* ---------------- 02236 无人知晓 ---------------- */
const newUnseen = (flags) => E.createInitial([], rng, { scenario: 'oa_02236', flags: flags || {} });
let unseen = newUnseen();
eq('无人知晓已注册', !!E.SCENARIOS.oa_02236, true);
ok('起点是敦威治村两版之一', ['02242', '02243'].indexOf(unseen.inv.location) >= 0, unseen.inv.location);
eq('六组地点各留一版', Object.keys(unseen.locations).length, 6);
const seenBroods = () => (unseen.enemies || []).filter((e) => e.key === 'brood' && e.health > 0);
eq('0 名牺牲：初始场上 2 只子嗣', seenBroods().length, 2);
eq('0 名牺牲：放一边 3 只', (unseen.storyAssets || []).filter((a) => a.key === 'broodReserve').length, 3);
ok('子嗣初始在冷泉幽谷与憎恶荒野',
  seenBroods().some((e) => ['02244', '02245'].indexOf(e.location) >= 0)
  && seenBroods().some((e) => ['02248', '02249'].indexOf(e.location) >= 0),
  seenBroods().map((e) => e.location).join(','));
eq('四张深奥的咒文放一边', (unseen.storyAssets || []).filter((a) => a.cardId === '02254' && a.location === 'setAside').length, 4);
eq('第一幕每人 2 线索', unseen.act.clues, unseen.players.length * 2);
eq('第一议程 5 doom', unseen.agenda.max, 5);

let unseen4 = newUnseen({ sacrificedToYog: ['a', 'b', 'c', 'd'] });
eq('4 名牺牲：场上 0 只子嗣', (unseen4.enemies || []).filter((e) => e.key === 'brood').length, 0);
eq('4 名牺牲：放一边 2 只', (unseen4.storyAssets || []).filter((a) => a.key === 'broodReserve').length, 2);
eq('4 名牺牲：移除 3 只不入牌库', unseen4.flags.uauSacrificedCount, 4);
eq('4 名牺牲：战役日志幸存者 1 人', unseen4.flags.uauSurvivors, 1);

let unseen2 = newUnseen({ sacrificedToYog: ['a', 'b'] });
eq('2 名牺牲：场上 1 只子嗣', (unseen2.enemies || []).filter((e) => e.key === 'brood').length, 1);
eq('2 名牺牲：放一边 3 只', (unseen2.storyAssets || []).filter((a) => a.key === 'broodReserve').length, 3);
eq('2 名牺牲：移出游戏 1 只', unseen2.flags.uauRemovedCount, 1);

let unseen3 = newUnseen({ sacrificedToYog: ['a', 'b', 'c'] });
eq('3 名牺牲：场上 1 只子嗣', (unseen3.enemies || []).filter((e) => e.key === 'brood').length, 1);
eq('3 名牺牲：放一边 2 只', (unseen3.storyAssets || []).filter((a) => a.key === 'broodReserve').length, 2);
eq('3 名牺牲：移出游戏 2 只', unseen3.flags.uauRemovedCount, 2);

/* 官方遭遇组：UAU + Whippoorwills + Beast-thralls + Dunwich + Striking Fear */
const uauDeck = unseen.encounter.deck || [];
eq('02236 遭遇牌库共 36 张', uauDeck.length, 36);
eq('夜鹰 3 张', uauDeck.filter((c) => c.id === '02090').length, 3);
eq('鸟之奴仆 2 张', uauDeck.filter((c) => c.id === '02094').length, 2);
eq('狼之奴仆 2 张', uauDeck.filter((c) => c.id === '02095').length, 2);
eq('变异野兽 2 张', uauDeck.filter((c) => c.id === '02096').length, 2);
eq('不洁之地 2 张', uauDeck.filter((c) => c.id === '02088').length, 2);
eq('忍气吞声 2 张', uauDeck.filter((c) => c.id === '02089').length, 2);
eq('腐烂的尸体 3 张', uauDeck.filter((c) => c.id === '01163').length, 3);
eq('远古恶魔 3 张', uauDeck.filter((c) => c.id === '01166').length, 3);
const thrallDef = E.SCENARIOS.oa_02236.enemies.avianThrall;
eq('鸟之奴仆 4 血 / 5 武力 / 3 躲避', thrallDef.health + '/' + thrallDef.fight + '/' + thrallDef.evade, '4/5/3');
eq('鸟之奴仆猎物为智力最低', thrallDef.preyLowestStat, 'int');
const wolfDef = E.SCENARIOS.oa_02236.enemies.wolfThrall;
eq('狼之奴仆 3 血 / 4 武力 / 4 躲避', wolfDef.health + '/' + wolfDef.fight + '/' + wolfDef.evade, '3/4/4');
eq('狼之奴仆在离你最远的地点生成', wolfDef.spawnAt, 'farthest');

/* 02255 卡面数值与关键词 */
const broodDef = E.SCENARIOS.oa_02236.enemies.brood;
eq('子嗣 1 基础生命', broodDef.health, 1);
eq('子嗣每调查员 +1 生命', !!broodDef.healthBonusPerInvestigator, true);
eq('子嗣 6 武力 / 3 躲避', broodDef.fight + '/' + broodDef.evade, '6/3');
eq('子嗣 2 伤害 / 2 恐惧', broodDef.damage + '/' + broodDef.horror, '2/2');
eq('子嗣庞大', !!broodDef.massive, true);
eq('子嗣胜利 1', broodDef.victory, 1);
eq('子嗣只吃深奥咒文', broodDef.immuneExcept, 'arcane');

/* 普通攻击与任意伤害都被拦截 */
const brood = unseen.enemies.find((e) => e.key === 'brood');
unseen.inv.location = brood.location;
unseen.inv.actions = 3;
eq('普通攻击不能打子嗣', E.act(unseen, { type: 'fight', enemy: brood.id }, unseen.inv.id, rng).ok, false);
eq('普通伤害不能伤子嗣', E.helpers.damageEnemy(unseen, brood, 5), 0);

/* 第一幕背面：每人 1 张深奥的咒文 */
const ruins = ['02250', '02251'].find((id) => unseen.locations[id]);
unseen.inv.stats.int = 12;
unseen.inv.clues = 4;
unseen.inv.actions = 3;
unseen.locations[ruins].clues = 2;
unseen.inv.location = ruins;
unseen = E.act(unseen, { type: 'advanceAct' }, unseen.inv.id, rng).state;
if (unseen.act.stage === 1) {
  unseen.inv.clues = 8;
  unseen.locations[ruins].clues = 4;
  unseen = E.act(unseen, { type: 'advanceAct' }, unseen.inv.id, rng).state;
}
eq('推进到第二幕', unseen.act.stage, 2);
const formula = (unseen.storyAssets || []).find((a) => a.cardId === '02254' && a.controller === unseen.inv.id);
ok('每人拿到一张可见的深奥的咒文', !!formula, formula && formula.location);
eq('深奥的咒文仍在遭遇/剧情区', (unseen.storyAssets || []).filter((a) => a.cardId === '02254').length, 4);

/* 02254 专用意志攻击：1 线索 +2 意志，击杀子嗣得 1 胜利 */
const target = seenBroods()[0];
target.location = unseen.inv.location;
target.clues = 1;
target.health = 1;
unseen.inv.stats.will = 20;
unseen.inv.actions = 3;
unseen.inv.clues = 0;
unseen = E.act(unseen, { type: 'storyAbility', key: formula.key }, unseen.inv.id, rng).state;
ok('深奥的咒文击杀了子嗣', target.health <= 0 || !(unseen.enemies || []).some((e) => e.id === target.id), target.health);
eq('子嗣胜利 1 进入胜利区', unseen.victoryXp, 1);

/* 地点能力：02242 任意异形放线索 */
let trick = E.createInitial([], () => 0.001, { scenario: 'oa_02236', flags: {} });
if (!trick.locations['02242']) {
  trick.locations['02242'] = Object.assign({}, trick.locations['02243'], { id: '02242', name: '敦威治村' });
}
trick.locations['02242'].inPlay = true;
trick.inv.location = '02242';
trick.inv.clues = 1;
trick.inv.actions = 3;
const onlyBrood = trick.enemies.find((e) => e.key === 'brood');
onlyBrood.location = ['02248', '02249'].find((id) => trick.locations[id]) || '02249';
trick.enemies.forEach((e) => { if (e !== onlyBrood) e.health = 0; });
trick = E.act(trick, { type: 'locationAbility', slot: 0 }, trick.inv.id, rng).state;
eq('02242 把 1 个自己的线索放到任意异形', onlyBrood.clues, 1);
eq('02242 支付后自己线索归零', trick.inv.clues, 0);
eq('02242 团队每场一次', trick.flags.uauVillageTrick, true);

/* 02244/02245 共同支付最多 2 线索 */
let glen = newUnseen();
const glenLoc = ['02244', '02245'].find((id) => glen.locations[id] && glen.locations[id].inPlay !== false);
glen.inv.location = glenLoc;
glen.inv.clues = 2;
glen.inv.actions = 3;
const gb = glen.enemies.find((e) => e.key === 'brood');
gb.location = glenLoc;
glen.enemies.forEach((e) => { if (e !== gb) e.health = 0; });
glen = E.act(glen, { type: 'locationAbility', slot: 0 }, glen.inv.id, rng).state;
ok('冷泉幽谷弹出 1/2 线索选择', !!(glen.pendingChoice && glen.pendingChoice.options.length >= 2), glen.pendingChoice && glen.pendingChoice.options.length);
if (glen.pendingChoice) {
  const chosen = glen.pendingChoice.options[glen.pendingChoice.options.length - 1].key;
  glen = E.act(glen, { type: 'choose', choice: chosen }, glen.inv.id, rng).state;
}
eq('02244 共同放 2 个线索', gb.clues, 2);
eq('02244 两名调查员共同池支付后归零', glen.inv.clues, 0);

/* 混乱标记与遭遇涌动 */
const tokStd = newUnseen();
eq('标准 skull：每只子嗣 -1', E.SCENARIOS.oa_02236.tokenRules.skull(tokStd), -2);
const tokHard = E.createInitial([], rng, { scenario: 'oa_02236', difficulty: 'hard' });
eq('困难 skull：每只子嗣 -2', E.SCENARIOS.oa_02236.tokenRules.skull(tokHard), -4);
const flow = { token: 'tablet', mod: 0 };
E.SCENARIOS.oa_02236.adjustTestFlow(tokStd, flow);
eq('标准 tablet 未移除线索则 -4', flow.mod, -4);
const flowHard = { token: 'tablet', mod: 0 };
E.SCENARIOS.oa_02236.adjustTestFlow(tokHard, flowHard);
eq('困难 tablet 未移除线索则自动失败', !!flowHard.beginAutoFail, true);
eq('02258 印刷涌动', E.SCENARIOS.oa_02236.encounterSurge(tokStd, tokStd.inv, { id: '02258' }), true);
tokStd.inv.location = '02242';
eq('02257 无人与子嗣同地点时涌动', E.SCENARIOS.oa_02236.encounterSurge(tokStd, tokStd.inv, { id: '02257' }), true);

/* 02256 附属 +1 攻击 +1 生命，同地点受 1 伤害 */
let tower = newUnseen();
tower.inv.location = '02248';
tower.inv.damage = 0;
const tb = tower.enemies.find((e) => e.key === 'brood');
tb.location = '02248';
tower.enemies.forEach((e) => { if (e !== tb) e.health = 0; });
const beforeTower = { fight: tb.fight, hp: tb.maxHealth, invDmg: tower.inv.damage };
E.helpers.runEncounterEffect('uauTowering', tower, { id: '02256' }, rng, tower.inv);
eq('02256 附属到子嗣', tb.attached.indexOf('高耸的野兽') >= 0, true);
eq('02256 +1 攻击', tb.fight, beforeTower.fight + 1);
eq('02256 +1 生命', tb.maxHealth, beforeTower.hp + 1);
eq('02256 同地点调查员受 1 伤害', tower.inv.damage, beforeTower.invDmg + 1);

/* 02094 鸟之奴仆：远程/枪械/法术支援攻击时 -3 武力 */
let thrall = newUnseen();
const avian = E.helpers.spawnEnemy(thrall, 'avianThrall', '02242');
thrall.inv.assets = ['01016'];
eq('鸟之奴仆持枪攻击时武力 -3', E.SCENARIOS.oa_02236.enemyFightBonus(thrall, avian, thrall.inv), -3);
thrall.inv.assets = ['01020'];
eq('鸟之奴仆近战攻击时不减武力', E.SCENARIOS.oa_02236.enemyFightBonus(thrall, avian, thrall.inv), 0);

/* 02096 变异野兽：治愈异形并附属；进入/敌人进入触发恐惧 */
let wicked = newUnseen();
wicked.enemies.forEach((e) => { e.health = 0; });
const beastLoc = wicked.inv.location;
const beastTarget = E.helpers.spawnEnemy(wicked, 'avianThrall', beastLoc);
beastTarget.health = 1;
beastTarget.maxHealth = 4;
beastTarget.location = beastLoc;
E.helpers.runEncounterEffect('uauWickedBeast', wicked, { id: '02096' }, rng, wicked.inv);
eq('变异野兽治愈异形全部伤害', beastTarget.health, 4);
eq('变异野兽附属到异形', (beastTarget.attached || []).indexOf('变异野兽') >= 0, true);
eq('02096 有异形时不涌动', E.SCENARIOS.oa_02236.encounterSurge(wicked, wicked.inv, { id: '02096' }), false);
const wHorror = wicked.inv.horror;
wicked.inv.location = beastLoc;
E.SCENARIOS.oa_02236.hooks.enterLocation(wicked, { inv: wicked.inv, to: wicked.locations[beastLoc], from: wicked.locations[beastLoc] });
eq('进入附属异形地点受 1 恐惧', wicked.inv.horror, wHorror + 1);
beastTarget.location = Object.keys(wicked.locations).find((id) => id !== beastLoc);
const wHorror2 = wicked.inv.horror;
E.SCENARIOS.oa_02236.hooks.enemyEnterLocation(wicked, { enemy: beastTarget, from: beastTarget.location, to: beastLoc });
eq('附属异形进入你地点受 1 恐惧', wicked.inv.horror, wHorror2 + 1);
beastTarget.health = 0;
eq('02096 无异形时涌动', E.SCENARIOS.oa_02236.encounterSurge(wicked, wicked.inv, { id: '02096' }), true);

/* 02088 不洁之地 / 02089 忍气吞声 */
let unhallowed = newUnseen();
E.helpers.runEncounterEffect('uauUnhallowedCountry', unhallowed, { id: '02088' }, rng, unhallowed.inv);
eq('不洁之地进入威胁区', (unhallowed.inv.threats || []).filter((t) => t.kind === 'unhallowed').length, 1);
eq('不洁之地禁止打出盟友', E.SCENARIOS.oa_02236.playBlocked(unhallowed, unhallowed.inv, { type: 'asset', traits: '盟友. 警察' }), true);
unhallowed.inv.stats.will = 9;
unhallowed.chaos = ['0'];
E.SCENARIOS.oa_02236.hooks.playerTurnEnd(unhallowed, { inv: unhallowed.inv });
eq('不洁之地回合末意志成功弃掉', (unhallowed.inv.threats || []).filter((t) => t.kind === 'unhallowed').length, 0);

let uauSordid = newUnseen();
E.helpers.runEncounterEffect('botaSordidSilent', uauSordid, { id: '02089', name: '忍气吞声' }, rng, uauSordid.inv);
const uauSordidLoc = uauSordid.inv.location;
const sHorror = uauSordid.inv.horror;
E.SCENARIOS.oa_02236.hooks.roundEnd(uauSordid);
eq('忍气吞声轮末 1 恐惧', uauSordid.inv.horror, sHorror + 1);
E.SCENARIOS.oa_02236.hooks.agendaAdvanced(uauSordid);
eq('议程推进弃掉忍气吞声', uauSordid.locations[uauSordidLoc].sordid, false);

/* 02239 恐惧爆发：异形 +1 武力；第一幕起敌军阶段末也会移动 */
let rage = newUnseen();
rage.agenda.stage = 3;
const rageTarget = E.helpers.spawnEnemy(rage, 'avianThrall', '02242');
rage.inv.location = '02242';
rage.inv.stats.combat = 12;
rage.inv.actions = 3;
rage.chaos = ['0'];
let rageAct = E.act(rage, { type: 'fight', enemy: rageTarget.id }, rage.inv.id, rng);
eq('02239 异形 +1 武力', rageAct.state.lastTest && rageAct.state.lastTest.difficulty, 6);

let moveEarly = newUnseen();
moveEarly.agenda.stage = 1;
const mover = moveEarly.enemies.find((e) => e.key === 'brood' && e.health > 0);
const moveFrom = mover.location;
const forcedTarget = ((moveEarly.locations[moveFrom] || {}).links || [])
  .find((id) => id !== moveFrom && moveEarly.locations[id]);
const oldChoose = E.SCENARIOS.oa_02236.chooseRandomLocation;
E.SCENARIOS.oa_02236.chooseRandomLocation = () => forcedTarget;
E.SCENARIOS.oa_02236.hooks.enemyPhaseEnd(moveEarly);
E.SCENARIOS.oa_02236.chooseRandomLocation = oldChoose;
ok('第一幕敌军阶段末子嗣也会移动', mover.location !== moveFrom, moveFrom + ' -> ' + mover.location);

/* 02259 险境二选一 */
let tracks = newUnseen();
tracks.inv.location = '02242';
E.helpers.runEncounterEffect('uauTracks', tracks, { id: '02259' }, rng, tracks.inv);
ok('02259 弹出恐惧/生成子嗣二选一', !!(tracks.pendingChoice && tracks.pendingChoice.options.length === 2), tracks.pendingChoice && tracks.pendingChoice.options.length);

/* ---------------- 02274 毁灭之地 ---------------- */
let doom = newGame('oa_02274');
eq('毁灭之地已注册', !!E.SCENARIOS.oa_02274, true);
eq('山脚是起点', doom.inv.location, '02282');
eq('分岔路随机移除 1 张后剩 3 张', Object.keys(doom.locations).filter((k) => k >= '02285' && k <= '02288').length, 3);
eq('迷幻小路随机移除 1 张后剩 3 张', Object.keys(doom.locations).filter((k) => k >= '02289' && k <= '02292').length, 3);
eq('分岔路放在一边 3 张', doom.storyAssets.filter((a) => a.key >= '02285' && a.key <= '02288').length, 3);
eq('迷幻小路放在一边 3 张', doom.storyAssets.filter((a) => a.key >= '02289' && a.key <= '02292').length, 3);
eq('上山道路在开局即入场', doom.locations['02283'].inPlay, true);
eq('哨兵峰在开局即入场', doom.locations['02284'].inPlay, true);
eq('上山道路未揭示', doom.locations['02283'].revealed, false);
eq('哨兵峰未揭示', doom.locations['02284'].revealed, false);
eq('山脚没有直接连到上山道路', doom.locations['02282'].links.indexOf('02283'), -1);
eq('山脚连到 3 条分岔路', doom.locations['02282'].links.filter((k) => k >= '02285' && k <= '02288').length, 3);
eq('上山道路连到 3 条迷幻小路', doom.locations['02283'].links.filter((k) => k >= '02289' && k <= '02292').length, 3);
eq('第一幕每人 2 线索', doom.act.clues, 2);
eq('第一议程 12 doom', doom.agenda.max, 12);
eq('三幕', E.SCENARIOS.oa_02274.act.length, 3);
eq('哨兵峰每人 2 线索', doom.locations['02284'].clues, 2);
eq('哨兵峰隐蔽值 4（shroud）', doom.locations['02284'].shroud, 4);
eq('官方遭遇牌库 44 张', doom.encounter.deck.length, 44);
eq('赛斯不在遭遇牌库', doom.encounter.deck.some((c) => c.id === '02293' || c.key === 'silas2'), false);
eq('官方遭遇组数量正确', ['02083', '02084', '02085', '02086', '02087', '02094', '02095', '02096',
  '01163', '01164', '01165', '01166', '01167', '01168', '02294', '02295', '02296', '02297', '02298']
  .every((id) => doom.encounter.deck.some((c) => c.id === id)), true);

doom.inv.actions = 3;
doom.inv.stats.int = 9;
doom.chaos = ['0'];
let r74 = E.act(doom, { type: 'locationAbility' }, doom.inv.id, rng);
eq('山脚调查能力可用', r74.ok, true);
doom = r74.state;
const openedDiverging = Object.keys(doom.locations).find((k) => k >= '02285' && k <= '02288' && doom.locations[k].inPlay === true);
ok('随机分岔路被放入场', !!openedDiverging);
ok('分岔路连回山脚与上山道路', !!openedDiverging && doom.locations[openedDiverging].links.indexOf('02282') >= 0
  && doom.locations[openedDiverging].links.indexOf('02283') >= 0);
eq('放置的分岔路仍未揭示', !!openedDiverging && doom.locations[openedDiverging].revealed, false);
doom.inv.actions = 3;
r74 = E.act(doom, { type: 'locationAbility' }, doom.inv.id, rng);
eq('山脚调查能力每轮仅一次', r74.ok, false);

doom.inv.location = '02283';
doom.inv.actions = 3;
doom.inv.stats.int = 9;
doom.chaos = ['0'];
r74 = E.act(doom, { type: 'locationAbility' }, doom.inv.id, rng);
eq('上山道路调查能力可用', r74.ok, true);
doom = r74.state;
const openedAltered = Object.keys(doom.locations).find((k) => k >= '02289' && k <= '02292' && doom.locations[k].inPlay === true);
ok('随机迷幻小路被放入场', !!openedAltered);
ok('迷幻小路连回上山道路与哨兵峰', !!openedAltered && doom.locations[openedAltered].links.indexOf('02283') >= 0
  && doom.locations[openedAltered].links.indexOf('02284') >= 0);
doom.inv.actions = 3;
r74 = E.act(doom, { type: 'locationAbility' }, doom.inv.id, rng);
eq('上山道路调查能力每轮仅一次', r74.ok, false);

/* 第一幕推进：清空每个地点的线索并揭示上山道路 */
doom.inv.clues = 2;
doom.locations['02282'].clues = 3;
doom.locations['02285'].inPlay = true;
doom.locations['02285'].clues = 1;
r74 = E.act(doom, { type: 'advanceAct' }, doom.inv.id, rng);
doom = r74.state;
eq('第一幕推进到第二幕', doom.act.stage, 2);
eq('第二幕默认版本 02279', doom.act.cardId, '02279');
eq('第一幕背面清空山脚线索', doom.locations['02282'].clues, 0);
eq('第一幕背面清空分岔路线索', doom.locations['02285'].clues, 0);
eq('第一幕背面揭示上山道路', doom.locations['02283'].revealed, true);
eq('第二幕禁止在非幻境地点放置线索', doom.locations['02282'].investigateNoClues, true);
eq('第二幕允许在幻境地点发现线索', doom.locations['02289'].investigateNoClues, false);

/* 没有迷幻小路时不能直接冲上哨兵峰 */
r74 = E.act(doom, { type: 'move', to: '02284' }, doom.inv.id, rng);
eq('上山道路不能直接移动到哨兵峰', r74.ok, false);

/* 持有死灵之书的默认第二幕：进入哨兵峰推进并生成正常赛斯 */
const doomToPeak = (flags) => {
  const s = E.createInitial([], rng, { scenario: 'oa_02274', flags: flags || {} });
  s.act.stage = 2;
  s.act.clues = 0;
  s.inv.location = '02284';
  s.inv.clues = 0;
  return E.act(s, { type: 'advanceAct' }, s.inv.id, rng).state;
};
let peakState = doomToPeak({});
eq('默认第二幕进入峰顶推进到第三幕', peakState.act.stage, 3);
const sethDefault = peakState.enemies.find((e) => e.key === 'silas2');
eq('默认第二幕生成赛斯', !!sethDefault, true);
eq('赛斯 3 生命（单人）', sethDefault && sethDefault.maxHealth, 3);
eq('赛斯带官方卡图 id', sethDefault && sethDefault.cardId, '02293');
eq('赛斯 5/5/1/1 战绩', sethDefault && [sethDefault.fight, sethDefault.evade, sethDefault.damage, sethDefault.horror].join('/'), '5/5/1/1');
eq('赛斯胜利 1', sethDefault && sethDefault.victory, 1);

/* 恢复赛拉斯：版本一，赛斯从游戏移除 */
peakState = doomToPeak({ silasRestored: true, tomeKept: true });
eq('恢复赛拉斯时使用 02278', peakState.act.cardId, '02281');
eq('版本一不生成赛斯', peakState.enemies.some((e) => e.key === 'silas2'), false);
eq('版本一把赛斯从游戏移除', peakState.gameRemoved.indexOf('02293') >= 0, true);

/* 未保住死灵之书：版本二，赛斯正常入场 */
peakState = doomToPeak({ tomeDestroyed: true });
eq('死灵之书被毁时使用 02279 版本', peakState.act.cardId, '02281');
ok('版本二生成赛斯', !!peakState.enemies.find((e) => e.key === 'silas2'));

/* 保住死灵之书：版本三，赛斯带 1[per_investigator] 伤害 */
peakState = doomToPeak({ tomeKept: true });
const sethV3 = peakState.enemies.find((e) => e.key === 'silas2');
eq('保书时赛斯带 1 点伤害（单人）', sethV3 && sethV3.maxHealth - sethV3.health, 1);
let twoPeak = E.createInitial([], rng, { scenario: 'oa_02274', investigators: ['detective', 'scholar'], flags: { tomeKept: true } });
twoPeak.act.stage = 2;
twoPeak.act.clues = 0;
twoPeak.inv.location = '02284';
twoPeak.inv.clues = 0;
twoPeak = E.act(twoPeak, { type: 'advanceAct' }, twoPeak.inv.id, rng).state;
const sethTwo = twoPeak.enemies.find((e) => e.key === 'silas2');
eq('两人局赛斯 6 生命', sethTwo && sethTwo.maxHealth, 6);
eq('两人局赛斯带 2 点伤害', sethTwo && sethTwo.maxHealth - sethTwo.health, 2);

/* 毕晓普已死但保住书仍用版本三，不会误用版本一 */
peakState = doomToPeak({ tomeKept: true, silasDead: true });
eq('毕晓普死亡不决定版本一', peakState.act.cardId, '02281');
ok('毕晓普死亡且保书时仍生成赛斯', !!peakState.enemies.find((e) => e.key === 'silas2'));

/* Brood escaped 在议程 1a 上加毁灭 */
const broodState = E.createInitial([], rng, { scenario: 'oa_02274', flags: { broodEscaped: 3 } });
eq('三只子嗣逃入荒野给议程 1a 加 3 毁灭', broodState.agenda.doom, 3);

/* 毕晓普已死：1 张球之群放上山道路，Hideous Abominations 洗入牌库 */
const deadState = E.createInitial([], rng, { scenario: 'oa_02274', flags: { silasDead: true } });
eq('毕晓普已死时遭遇牌库 46 张', deadState.encounter.deck.length, 46);
ok('球之群已放在上山道路', deadState.enemies.some((e) => e.cardId === '02103' && e.location === '02283'));
ok('Hideous Abominations 剩余卡洗入牌库', deadState.encounter.deck.some((c) => c.id === '02104')
  && deadState.encounter.deck.some((c) => c.id === '02103'));

/* 02287 被毁的道路：毁灭放在地点上，调查成功移除地点毁灭 */
doom.locations['02287'].inPlay = true;
doom.locations['02287'].revealed = false;
doom.locations['02287'].doom = 0;
doom.inv.location = '02287';
doom.inv.actions = 3;
doom.inv.stats.int = 9;
doom.chaos = ['0'];
E.runOps(doom, doom.inv, [{ locationDoom: 1, per: true }], { location: doom.locations['02287'] });
eq('被毁的道路揭示时按人数放毁灭', doom.locations['02287'].doom, 1);
r74 = E.act(doom, { type: 'locationAbility' }, doom.inv.id, rng);
eq('调查成功移除地点毁灭', r74.ok && doom.locations['02287'].doom, 0);

/* 02296 哭嚎仪式：仅幻境地点的调查员把弱点洗回牌库 */
const ritesState = E.createInitial([], rng, { scenario: 'oa_02274' });
ritesState.inv.location = '02289';
ritesState.inv.deck = ['a', 'b', 'c', 'd'];
ritesState.inv.discard = ['10685'];
E.helpers.runEncounterEffect('wdaRitesHowled', ritesState, {}, rng, ritesState.inv);
eq('哭嚎仪式弃牌库顶 3 张', ritesState.inv.discard.length, 3);
eq('幻境地点把弃牌堆弱点洗回牌库', ritesState.inv.deck.indexOf('10685') >= 0, true);
const riteNonAltered = E.createInitial([], rng, { scenario: 'oa_02274' });
riteNonAltered.inv.location = '02285';
riteNonAltered.inv.deck = ['x1'];
riteNonAltered.inv.discard = ['10685'];
E.helpers.runEncounterEffect('wdaRitesHowled', riteNonAltered, {}, rng, riteNonAltered.inv);
eq('非幻境地点不洗回弱点', riteNonAltered.inv.discard.indexOf('10685') >= 0, true);

/* 02289 次元裂隙：弃遭遇直到敌人，并生成在此 */
const gapState = E.createInitial([], rng, { scenario: 'oa_02274' });
gapState.locations['02289'].inPlay = true;
gapState.locations['02289'].revealed = false;
gapState.encounter.deck = [{ key: 'keyCultist', id: '02294', type: 'enemy', enemy: 'keyCultist', name: '钥之虔信徒' }];
E.runOps(gapState, gapState.inv, [{ discardUntilEnemy: true }], { location: gapState.locations['02289'] });
const gapEnemy = gapState.enemies.find((e) => e.cardId === '02294');
eq('次元裂隙的敌人生成在此', gapEnemy && gapEnemy.location, '02289');

/* 02284 哨兵峰：抽到巫术卡受 1 伤害 */
const peakHex = E.createInitial([], rng, { scenario: 'oa_02274' });
peakHex.inv.location = '02284';
peakHex.inv.damage = 0;
E.helpers.runScenarioHook(peakHex, 'encounterDrawn', { card: { traits: '巫术' }, inv: peakHex.inv });
eq('哨兵峰抽巫术卡受 1 伤害', peakHex.inv.damage, 1);
E.helpers.runScenarioHook(peakHex, 'encounterDrawn', { card: { traits: '危险' }, inv: peakHex.inv });
eq('哨兵峰非巫术卡不受伤', peakHex.inv.damage, 1);

/* 02085 亚弗戈蒙之光：选择议程/幕，所有伤害改为直接 */
const pactState = E.createInitial([], rng, { scenario: 'oa_02274' });
E.helpers.runEncounterEffect('wdaLightAforgomon', pactState, { name: '亚弗戈蒙之光' }, rng, pactState.inv);
eq('亚弗戈蒙之光弹出议程/幕选择', pactState.pendingChoice && pactState.pendingChoice.options.length, 2);
r74 = E.act(pactState, { type: 'choose', choice: 'act' }, pactState.inv.id, rng);
eq('亚弗戈蒙之光附属到当前幕', r74.ok && r74.state.attachments.some((a) => a.cardId === '02085' && a.targetType === 'act'), true);
eq('亚弗戈蒙之光启用直接伤害', E.SCENARIOS.oa_02274.forceDirect(r74.state), true);

/* 02084 帷幕彼端：牌库为空时 10 伤害并弃掉 */
const veilState = E.createInitial([], rng, { scenario: 'oa_02274' });
E.helpers.runEncounterEffect('wdaBeyondVeil', veilState, { name: '帷幕彼端' }, rng, veilState.inv);
eq('帷幕彼端进入威胁区', veilState.inv.threats.some((t) => t.kind === 'beyondVeil'), true);
veilState.inv.deck = [];
veilState.inv.damage = 0;
E.helpers.runScenarioHook(veilState, 'roundEnd', {});
eq('牌库为空时受到 10 伤害', veilState.inv.damage, 10);
eq('帷幕彼端随后弃掉', veilState.inv.threats.some((t) => t.kind === 'beyondVeil'), false);

/* 02087 犹格·索托斯的法师：交战时抽到巫术/契约立即攻击 */
const wizardState = E.createInitial([], rng, { scenario: 'oa_02274' });
const wizard = E.helpers.spawnEnemy(wizardState, 'wizard', wizardState.inv.location);
wizard.engaged = true;
wizard.engagedWith = [wizardState.inv.id];
wizardState.inv.damage = 0;
wizardState.inv.horror = 0;
E.helpers.runScenarioHook(wizardState, 'encounterDrawn', { card: { traits: '契约' }, inv: wizardState.inv });
eq('法师在交战时攻击抽卡者', wizardState.inv.damage, 1);
eq('法师攻击带 2 恐惧', wizardState.inv.horror, 2);
eq('法师胜利 1', wizard.victory, 1);

/* 02086 奴仆：在线索最多的地点生成 */
const thrallState = E.createInitial([], rng, { scenario: 'oa_02274' });
thrallState.encounter.deck = [{ key: 'thrall', id: '02086', type: 'enemy', enemy: 'thrall', name: '奴仆' }];
E.helpers.drawEncounter(thrallState, rng, thrallState.inv);
const thrall74 = thrallState.enemies.find((e) => e.cardId === '02086');
eq('奴仆在线索最多的哨兵峰生成', thrall74 && thrall74.location, '02284');

/* 02104 门阈潜伏者之仆：攻击时弃目标牌库顶 2 张 */
const servantState = E.createInitial([], rng, { scenario: 'oa_02274' });
const servant = E.helpers.spawnEnemy(servantState, 'servant', servantState.inv.location);
servantState.inv.deck = ['a', 'b', 'c', 'd'];
servantState.inv.discard = [];
E.helpers.runScenarioHook(servantState, 'enemyAttacked', { enemy: servant, target: servantState.inv, damage: 0, horror: 0 });
eq('门阈潜伏者之仆攻击弃牌库顶 2 张', servantState.inv.discard.length, 2);

/* 02294 钥之虔信徒：敌军阶段末朝哨兵峰移动；在峰顶则自毁并 +2 毁灭 */
const devoteeState = E.createInitial([], rng, { scenario: 'oa_02274' });
const devotee = E.helpers.spawnEnemy(devoteeState, 'keyCultist', '02282');
E.helpers.runScenarioHook(devoteeState, 'enemyPhaseEnd', {});
ok('钥之虔信徒朝哨兵峰移动一次', devotee.location !== '02282', devotee.location);
devotee.location = '02284';
const doomBefore = devoteeState.agenda.doom;
E.helpers.runScenarioHook(devoteeState, 'enemyPhaseEnd', {});
eq('钥之虔信徒在峰顶自毁', devoteeState.enemies.some((e) => e.key === 'keyCultist'), false);
eq('钥之虔信徒在峰顶给议程 +2 毁灭', devoteeState.agenda.doom - doomBefore, 2);

/* 02295 疯狂的修格斯：最近幻境地点生成，攻击致死改为阵亡 */
const shoggothState = E.createInitial([], rng, { scenario: 'oa_02274' });
shoggothState.locations['02289'].inPlay = true;
shoggothState.encounter.deck = [{ key: 'shoggoth', id: '02295', type: 'enemy', enemy: 'shoggoth', name: '疯狂的修格斯' }];
E.helpers.drawEncounter(shoggothState, rng, shoggothState.inv);
const shoggoth = shoggothState.enemies.find((e) => e.cardId === '02295');
eq('修格斯在最近幻境地点生成', shoggoth && shoggoth.location, '02289');
eq('修格斯胜利 1', shoggoth && shoggoth.victory, 1);
eq('修格斯攻击致死改为阵亡', shoggoth && shoggoth.attackLethal, true);

/* 02103 球之群：用近战支援攻击后弃掉该支援 */
const sphereState = E.createInitial([], rng, { scenario: 'oa_02274' });
const sphere = E.helpers.spawnEnemy(sphereState, 'wdaSpheres', sphereState.inv.location);
sphereState.inv.assets = ['01020'];
E.helpers.runScenarioHook(sphereState, 'enemyAttackedByInvestigator', { enemy: sphere, inv: sphereState.inv, success: true });
eq('球之群攻击后弃掉近战支援', sphereState.inv.assets.length, 0);

eq('02274 声明跨章标记', E.SCENARIOS.oa_02274.campaignFlags.join(','),
  'silasDead,silasRestored,silasAngry,silasBanished,broodEscaped,tomeKept,tomeDestroyed,tomeStolen');
eq('02195 声明跨章标记', E.SCENARIOS.oa_02195.campaignFlags.join(','), 'silasDead,silasRestored,silasAngry,silasBanished,ritualCompleted,sacrificedToYog');
eq('R2 记录赛斯愤怒标记', E.SCENARIOS.oa_02195.resolutions.R2.flags.silasAngry, true);
const carried = E.createInitial([], rng, { scenario: 'oa_02274', flags: { silasDead: true } });
eq('开局带入跨章标记', carried.flags.silasDead, true);
eq('无标记时不误写', carried.flags.silasAngry, undefined);

/* ---------------- 02311 迷失时空 ---------------- */
let lost = newGame('oa_02311');
const lts = E.SCENARIOS.oa_02311;
eq('迷失时空已注册', !!lts, true);
eq('从另一个次元开始', lost.inv.location, '02320');
eq('地点节点 13 个', Object.keys(lost.locations).length, 13);
eq('官方遭遇牌库 42 张', lost.encounter.deck.length, 42);
const deckCount = (id) => lost.encounter.deck.filter((c) => String(c.id) === id || String(c.key) === id).length;
eq('空间裂缝 02324 共 4 张', deckCount('02324'), 4);
eq('棱彩瀑布 02325 共 2 张', deckCount('02325'), 2);
eq('无尽之桥 02326 共 2 张', deckCount('02326'), 2);
eq('伊哈格尔的阶梯 02327 共 1 张', deckCount('02327'), 1);
eq('次元之门 02328 共 1 张', deckCount('02328'), 1);
eq('星际旅行者 02329 共 3 张', deckCount('02329'), 3);
eq('伊斯寻星者 02330 共 2 张', deckCount('02330'), 2);
eq('现实崩塌 02331 共 3 张', deckCount('02331'), 3);
eq('虫洞 02332 共 2 张', deckCount('02332'), 2);
eq('辽阔虚空 02333 共 3 张', deckCount('02333'), 3);
eq('Sorcery 6 张', deckCount('02083') + deckCount('02084'), 6);
eq('The Beyond 6 张', deckCount('02100') + deckCount('02101') + deckCount('02102'), 6);
eq('Hideous Abominations 3 张', deckCount('02103') + deckCount('02104'), 3);
eq('Agents of Yog-Sothoth 4 张', deckCount('01177') + deckCount('01178'), 4);
eq('Lost in Time and Space 23 张',
  deckCount('02324') + deckCount('02325') + deckCount('02326') + deckCount('02327') + deckCount('02328')
  + deckCount('02329') + deckCount('02330') + deckCount('02331') + deckCount('02332') + deckCount('02333'), 23);
eq('犹格·索托斯不在遭遇牌库', deckCount('02323'), 0);

eq('另一个次元 shroud 6', lost.locations['02320'].shroud, 6);
eq('另一个次元 0 线索', lost.locations['02320'].clues, 0);
eq('另一个次元 traits 异界', lost.locations['02320'].traits, '异界');
eq('宇宙的边缘 shroud 2', lost.locations['02321'].shroud, 2);
eq('宇宙的边缘 2 线索', lost.locations['02321'].clues, 2);
eq('宇宙的边缘未入场', lost.locations['02321'].inPlay, false);
eq('宇宙的边缘补给阶段不抽牌', lost.locations['02321'].noDrawOnUpkeep, true);
eq('宇宙的边缘进入需 2 线索', lost.locations['02321'].enterMinClues, 2);
eq('时间裂缝 shroud 2 / 2 线索', lost.locations['02322'].shroud + '/' + lost.locations['02322'].clues, '2/2');
eq('空间裂缝 shroud 1 / 1 线索', lost.locations['02324'].shroud + '/' + lost.locations['02324'].clues, '1/1');
eq('棱彩瀑布 shroud 2 / 3 线索', lost.locations['02325'].shroud + '/' + lost.locations['02325'].clues, '2/3');
eq('无尽之桥 shroud 4 / 2 线索', lost.locations['02326'].shroud + '/' + lost.locations['02326'].clues, '4/2');
eq('伊哈格尔的阶梯 shroud 3 / 1 线索', lost.locations['02327'].shroud + '/' + lost.locations['02327'].clues, '3/1');
eq('次元之门 shroud 2 / 1 线索', lost.locations['02328'].shroud + '/' + lost.locations['02328'].clues, '2/1');
eq('开局只有另一个次元在场', Object.keys(lost.locations).filter((id) => lost.locations[id].inPlay !== false).length, 1);
eq('另一个次元连接 10 个地点', lost.locations['02320'].links.length, 10);
eq('宇宙的边缘连接 5 个地点', lost.locations['02321'].links.length, 5);
eq('时间裂缝连接 5 个地点', lost.locations['02322'].links.length, 5);
eq('伊哈格尔的阶梯连接 6 个地点', lost.locations['02327'].links.length, 6);
eq('次元之门连接 6 个地点', lost.locations['02328'].links.length, 6);
ok('另一个次元连接宇宙的边缘', lost.locations['02320'].links.indexOf('02321') < 0);
ok('宇宙的边缘可通向棱彩瀑布', lost.locations['02321'].links.indexOf('02325') >= 0);
ok('棱彩瀑布可通向宇宙的边缘', lost.locations['02325'].links.indexOf('02321') >= 0);
ok('伊哈格尔的阶梯可回到另一个次元', lost.locations['02327'].links.indexOf('02320') >= 0);

eq('第一幕 2 线索/调查员', lts.act[0].clues, 2);
eq('第一幕按人数', lts.act[0].cluesPerInvestigator, true);
eq('第二幕 0 线索', lts.act[1].clues, 0);
eq('第三幕 3 线索', lts.act[2].clues, 3);
eq('第三幕只能在宇宙的边缘花线索', lts.act[2].groupAt, '02321');
eq('第四幕 0 线索', lts.act[3].clues, 0);
eq('四段密谋', lts.agenda.length, 4);
eq('四段密谋阈值', lts.agenda.map((a) => a.doom).join('/'), '4/4/6/2');
eq('四幕共用官方行动', lts.act.every((a) => a.action && a.action.cost === 1), true);

/* 第一幕共用行动：只从本次弃掉的 3 张地点中选择 */
lost.inv.discard = ['03009b'];
lost.inv.hand = [];
lost.inv.actions = 3;
lost.encounter.deck = [
  { key: '02324', id: '02324', name: '空间裂缝', type: 'location', locationCard: true },
  { id: '02331', name: '现实崩塌' },
  { key: '02327', id: '02327', name: '伊哈格尔的阶梯', type: 'location', locationCard: true }
];
let r = E.act(lost, { type: 'actAbility' }, lost.inv.id, rng);
eq('第一幕行动成功', r.ok, true);
eq('第一幕行动弹出被弃地点选择', !!lost.pendingChoice, true);
eq('只提供本次弃掉的 2 个地点', lost.pendingChoice.options.map((o) => o.key).join('/'), '02327/02324');
r = E.act(lost, { type: 'choose', choice: '02327' }, lost.inv.id, rng);
lost = r.state;
eq('选择的地点进入场并揭示', lost.locations['02327'].inPlay, true);
eq('选择地点结算 Revelation 抽回疯狂', lost.inv.hand.indexOf('03009b') >= 0, true);

/* 第一幕推进：宇宙的边缘入场 */
let prog = newGame('oa_02311');
prog.inv.clues = 2;
prog.act.progress = 2;
prog.act.clues = 2;
prog = E.act(prog, { type: 'advanceAct' }, prog.inv.id, rng).state;
eq('推进到第二幕', prog.act.stage, 2);
eq('第二幕 0 线索', prog.act.clues, 0);
eq('宇宙的边缘入场', prog.locations['02321'].inPlay, true);
prog.locations['02325'].inPlay = true;
prog.inv.location = '02325';
prog.inv.clues = 1;
prog.inv.actions = 3;
eq('不足 2 线索不能进宇宙的边缘', E.act(prog, { type: 'move', to: '02321' }, prog.inv.id, rng).ok, false);
prog.inv.clues = 2;
prog.inv.actions = 3;
r = E.act(prog, { type: 'move', to: '02321' }, prog.inv.id, rng);
prog = r.state;
eq('够 2 线索可进入宇宙的边缘', r.ok, true);
eq('进入宇宙的边缘推进到第三幕', prog.act.stage, 3);
eq('第三幕 3 线索', prog.act.clues, 3);

/* 第三幕：关闭裂缝，边缘移除，全员落到时间裂缝 */
prog.inv.clues = 3;
prog.inv.actions = 3;
r = E.act(prog, { type: 'advanceAct' }, prog.inv.id, rng);
prog = r.state;
eq('推进到第四幕', prog.act.stage, 4);
eq('宇宙的边缘从游戏移除', prog.locations['02321'].removedFromGame, true);
eq('时间裂缝入场', prog.locations['02322'].inPlay, true);
eq('原边缘上的调查员落到时间裂缝', prog.inv.location, '02322');
prog.inv.clues = 2;
prog.inv.actions = 3;
r = E.act(prog, { type: 'locationAbility' }, prog.inv.id, rng);
prog = r.state;
eq('时间裂缝花 2 线索撤退', prog.inv.resigned, true);
eq('全员撤退后进入 R1', prog.pendingResolution && prog.pendingResolution.choices[0], 'R1');

/* 02327 离开失败：地点洗回遭遇牌库；成功才能离开 */
let stairs = newGame('oa_02311');
stairs.locations['02327'].inPlay = true;
stairs.inv.location = '02327';
stairs.inv.actions = 3;
stairs.chaos = ['auto'];
r = E.act(stairs, { type: 'move', to: '02320' }, stairs.inv.id, rng);
eq('阶梯检定失败不能按原路离开', r.ok, false);
eq('阶梯洗回遭遇牌库', stairs.locations['02327'].inPlay, false);
eq('阶梯进入遭遇牌库', stairs.encounter.deck.some((c) => c.key === '02327'), true);
stairs.chaos = ['+1'];
stairs.inv.actions = 3;
stairs.locations['02327'].inPlay = true;
stairs.inv.location = '02327';
eq('阶梯检定成功可以离开', E.act(stairs, { type: 'move', to: '02320' }, stairs.inv.id, rng).ok, true);

/* 02324 / 02326 / 02328 的离场与回合末选择 */
let tear = newGame('oa_02311');
tear.locations['02324'].inPlay = true;
E.helpers.runScenarioHook(tear, 'roundEnd', {});
eq('空间裂缝轮末弹出选择', !!tear.pendingChoice, true);
r = E.act(tear, { type: 'choose', choice: 'doom' }, tear.inv.id, rng);
tear = r.state;
eq('空间裂缝选择放毁灭', tear.locations['02324'].doom, 1);
eq('空间裂缝仍在场', tear.locations['02324'].inPlay, true);

let bridge = newGame('oa_02311');
bridge.locations['02326'].inPlay = true;
bridge.inv.location = '02326';
E.helpers.runScenarioHook(bridge, 'leaveLocation', { from: bridge.locations['02326'], to: bridge.locations['02320'], inv: bridge.inv });
eq('无尽之桥离开后弹出选择', !!bridge.pendingChoice, true);
r = E.act(bridge, { type: 'choose', choice: 'discard' }, bridge.inv.id, rng);
bridge = r.state;
eq('无尽之桥选择弃掉', bridge.locations['02326'].inPlay, false);

let door = newGame('oa_02311');
door.locations['02328'].inPlay = true;
door.inv.location = '02328';
door.inv.resources = 2;
E.helpers.runScenarioHook(door, 'playerTurnEnd', { inv: door.inv });
eq('次元之门回合末弹出选择', !!door.pendingChoice, true);
r = E.act(door, { type: 'choose', choice: 'pay' }, door.inv.id, rng);
door = r.state;
eq('次元之门花 2 资源', door.inv.resources, 0);
eq('付费后次元之门仍在场', door.locations['02328'].inPlay, true);

let broke = newGame('oa_02311');
broke.locations['02328'].inPlay = true;
broke.inv.location = '02328';
broke.inv.resources = 0;
E.helpers.runScenarioHook(broke, 'playerTurnEnd', { inv: broke.inv });
eq('付不起资源时次元之门洗回遭遇牌库', broke.locations['02328'].inPlay, false);
eq('次元之门进入遭遇牌库', broke.encounter.deck.some((c) => c.key === '02328'), true);

/* 棱彩瀑布：最后线索移除后弃掉 */
let prism = newGame('oa_02311');
prism.locations['02325'].inPlay = true;
prism.locations['02325'].clues = 0;
prism.inv.location = '02325';
E.helpers.runScenarioHook(prism, 'investigate', { location: prism.locations['02325'], success: true, inv: prism.inv });
eq('棱彩瀑布最后线索移除后弃掉', prism.locations['02325'].inPlay, false);

/* 02329 进入地点翻线索为毁灭；无线索时自身放毁灭 */
let spawnL = newGame('oa_02311');
spawnL.locations['02324'].inPlay = true;
const travelerE = E.helpers.spawnEnemy(spawnL, 'traveler', '02324');
spawnL.locations['02325'].inPlay = true;
spawnL.locations['02325'].clues = 1;
E.helpers.enterEnemyLocation(spawnL, travelerE, '02325');
eq('星际旅行者翻 1 线索为毁灭', spawnL.locations['02325'].clues, 0);
eq('星际旅行者获得 1 毁灭', travelerE.doom, 1);
spawnL.locations['02326'].inPlay = true;
spawnL.locations['02326'].clues = 0;
E.helpers.enterEnemyLocation(spawnL, travelerE, '02326');
eq('星际旅行者无线索时自身放 1 毁灭', travelerE.doom, 2);

/* 02330：弃牌堆超过 10 张才放毁灭 */
let envoy = newGame('oa_02311');
envoy.inv.location = '02320';
envoy.locations['02320'].inPlay = true;
const envoyE = E.helpers.spawnEnemy(envoy, 'envoy', '02320');
envoyE.engagedWith = [envoy.inv.id];
envoyE.exhausted = false;
envoyE.engaged = true;
envoy.inv.discard = new Array(10).fill('x');
E.helpers.enemyAttackNow(envoy, envoyE, envoy.inv, 1, 2);
eq('弃牌堆 10 张不触发 02330', envoyE.doom || 0, 0);
envoy.inv.discard = new Array(11).fill('x');
E.helpers.enemyAttackNow(envoy, envoyE, envoy.inv, 1, 2);
eq('弃牌堆 11 张触发 02330', envoyE.doom, 1);

/* 01177 / 02104 攻击强制 */
let yith = newGame('oa_02311');
const yithE = E.helpers.spawnEnemy(yith, 'yithian', '02320');
yith.inv.hand = [];
yith.inv.damage = 0;
yith.inv.horror = 0;
E.helpers.runScenarioHook(yith, 'enemyAttacked', { enemy: yithE, target: yith.inv });
eq('伊斯观测者无手牌时额外 1 伤害', yith.inv.damage, 1);
eq('伊斯观测者无手牌时额外 1 恐惧', yith.inv.horror, 1);

let servantLts = newGame('oa_02311');
const servantLtsE = E.helpers.spawnEnemy(servantLts, 'servant', '02320');
servantLts.inv.deck = ['a', 'b', 'c'];
servantLts.inv.discard = [];
E.helpers.runScenarioHook(servantLts, 'enemyAttacked', { enemy: servantLtsE, target: servantLts.inv });
eq('潜伏者的仆从攻击弃牌库顶 2 张', servantLts.inv.discard.length, 2);

let spheresLts = newGame('oa_02311');
const spheresLtsE = E.helpers.spawnEnemy(spheresLts, 'spheres', '02320');
spheresLts.inv.assets = ['01020'];
spheresLts.inv.discard = [];
E.helpers.runScenarioHook(spheresLts, 'enemyAttackedByInvestigator', { enemy: spheresLtsE, inv: spheresLts.inv, success: true });
eq('02103 近战攻击后要求弃近战卡', !!spheresLts.pendingChoice, true);
r = E.act(spheresLts, { type: 'choose', choice: '01020' }, spheresLts.inv.id, rng);
spheresLts = r.state;
eq('02103 弃掉用于近战攻击的卡', spheresLts.inv.assets.indexOf('01020') < 0, true);
eq('02103 近战卡进入弃牌堆', spheresLts.inv.discard.indexOf('01020') >= 0, true);

/* 02331 / 02332 / 02333 */
let collapse = newGame('oa_02311');
collapse.locations['02324'].inPlay = true;
collapse.inv.location = '02324';
collapse.inv.damage = 0;
E.helpers.runEncounterEffect('ltsCollapsing', collapse, {}, rng, collapse.inv);
eq('现实崩塌在次元地点弃地点并受 1 伤', collapse.inv.damage, 1);
eq('现实崩塌弃掉次元地点', collapse.locations['02324'].inPlay, false);
let collapse2 = newGame('oa_02311');
collapse2.inv.location = '02320';
E.helpers.runEncounterEffect('ltsCollapsing', collapse2, {}, rng, collapse2.inv);
eq('现实崩塌在非次元地点受 2 伤', collapse2.inv.damage, 2);

let worm = newGame('oa_02311');
worm.inv.location = '02320';
worm.locations['02327'].inPlay = true;
worm.encounter.deck = [
  { key: '02327', id: '02327', name: '伊哈格尔的阶梯', type: 'location', locationCard: true },
  { id: '02331', name: '现实崩塌' }
];
E.helpers.runEncounterEffect('ltsWormhole', worm, {}, rng, worm.inv);
eq('虫洞弃到地点后移动过去', worm.inv.location, '02327');
eq('虫洞使地点入场', worm.locations['02327'].inPlay, true);

let expanse = newGame('oa_02311');
eq('无次元地点时辽阔虚空获得 surge', lts.encounterSurge(expanse, expanse.inv, { key: '02333' }), true);
expanse.locations['02324'].inPlay = true;
eq('有次元地点时辽阔虚空不 surge', lts.encounterSurge(expanse, expanse.inv, { key: '02333' }), false);

/* 02312 / 02313 / 02314 / 02315 背面 */
let ag1 = newGame('oa_02311');
ag1.flags.studentsLost = true;
ag1.agenda.doom = 4;
ag1.encounter.deck = [{ key: '02324', id: '02324', name: '空间裂缝', type: 'location', locationCard: true }];
ag1.encounter.discard = [{ id: '02331', name: '现实崩塌' }];
E.helpers.advanceAgenda(ag1);
eq('02312 推进到 02313', ag1.agenda.stage, 2);
eq('未能救学生时全员受 1 恐惧', ag1.inv.horror, 1);

let ag2 = newGame('oa_02311');
ag2.flags.sacrificedToYog = ['a', 'b'];
ag2.agenda.stage = 2;
ag2.agenda.doom = 4;
ag2.encounter.deck = [{ key: '02324', id: '02324', name: '空间裂缝', type: 'location', locationCard: true }];
ag2.chaos = ['auto'];
E.helpers.advanceAgenda(ag2);
eq('02313 推进到 02314', ag2.agenda.stage, 3);
ok('02313 按献祭名单造成伤害', ag2.inv.damage > 0, ag2.inv.damage);

let ag3 = newGame('oa_02311');
ag3.locations['02321'].inPlay = true;
ag3.agenda.stage = 3;
ag3.agenda.doom = 6;
E.helpers.advanceAgenda(ag3);
eq('02314 推进到 02315', ag3.agenda.stage, 4);
eq('宇宙的边缘在场时犹格生成在边缘', ag3.enemies.find((e) => e.key === 'yog').location, '02321');

let ag4 = newGame('oa_02311');
const yogE = E.helpers.spawnEnemy(ag4, 'yog', '02327');
ag4.agenda.stage = 4;
ag4.agenda.doom = 2;
ag4.inv.horror = 0;
ag4.inv.sanity = 20;
ag4.inv.deck = [];
ag4.inv.hand = [];
E.helpers.advanceAgenda(ag4);
eq('02315 循环回第 4 段', ag4.agenda.stage, 4);
eq('02315 重放 2 毁灭', ag4.agenda.doom, 2);
eq('犹格无视地点攻击全员', ag4.inv.horror, 5);

/* R1–R4 与犹格击败 */
eq('R1 胜利 + 2/2 创伤 + 5 XP', lts.resolutions.R1.result + '/' + lts.resolutions.R1.trauma.physical + '/' + lts.resolutions.R1.trauma.mental + '/' + lts.resolutions.R1.xp, 'win/2/2/5');
eq('R2 胜利但失踪', lts.resolutions.R2.flags.ltsLostForever, true);
eq('R3 胜利但全员被杀', lts.resolutions.R3.flags.ltsLostForever, true);
eq('R4 失败', lts.resolutions.R4.result, 'lose');

let yog = newGame('oa_02311');
const yogBoss = E.helpers.spawnEnemy(yog, 'yog', '02320');
E.helpers.defeatEnemy(yog, yogBoss);
eq('击败犹格进入 R3', yog.pendingResolution && yog.pendingResolution.choices[0], 'R3');

let allAct4 = newGame('oa_02311');
allAct4.act.stage = 4;
lts.onAllDefeated(allAct4);
eq('第四幕全员倒下走 R2', allAct4.pendingResolution && allAct4.pendingResolution.choices[0], 'R2');
let allAct2 = newGame('oa_02311');
allAct2.act.stage = 2;
lts.onAllDefeated(allAct2);
eq('前四幕全员倒下走 R4', allAct2.pendingResolution && allAct2.pendingResolution.choices[0], 'R4');

/* 02100 / 02101 / 02102 / 01178 / 02083 / 02084 */
let pushed = newGame('oa_02311');
pushed.inv.assets = ['flashlight'];
pushed.inv.hand = ['flashlight'];
E.helpers.runEncounterEffect('ltsPushedBeyond', pushed, {}, rng, pushed.inv);
eq('02100 弹出非剧情支援选择', !!pushed.pendingChoice, true);
eq('02100 只列出非剧情支援', pushed.pendingChoice.options[0].key, 'flashlight');
r = E.act(pushed, { type: 'choose', choice: 'flashlight' }, pushed.inv.id, rng);
pushed = r.state;
eq('02100 支援离开场上', pushed.inv.assets.indexOf('flashlight') < 0, true);

let terror = newGame('oa_02311');
E.helpers.runEncounterEffect('ltsTerrorBeyond', terror, {}, rng, terror.inv);
eq('02101 第一次弹出单卡型选择', terror.pendingChoice.options.length, 3);
E.helpers.runEncounterEffect('ltsTerrorBeyond', terror, {}, rng, terror.inv);
eq('02101 第二阶段第二次记录', terror.flags.ltsTerrorCount, 2);

let barrier = newGame('oa_02311');
barrier.inv.location = '02320';
E.helpers.runEncounterEffect('ltsArcaneBarrier', barrier, {}, rng, barrier.inv);
eq('02102 附属到当前地点', barrier.locations['02320'].ltsBarrier, true);
eq('02102 进入附件区', barrier.attachments.length, 1);
barrier.locations['02324'].inPlay = true;
barrier.inv.location = '02324';
barrier.inv.actions = 3;
barrier.chaos = ['auto'];
r = E.act(barrier, { type: 'move', to: '02320' }, barrier.inv.id, rng);
barrier = r.state;
eq('02102 检定失败取消移动', barrier.inv.location, '02324');
eq('02102 失败弹出弃 5 或取消', barrier.pendingChoice && barrier.pendingChoice.options[0].key, 'discard5');
r = E.act(barrier, { type: 'choose', choice: 'discard5' }, barrier.inv.id, rng);
barrier = r.state;
eq('02102 弃 5 后继续移动', barrier.inv.location, '02320');
eq('02102 成功后弃掉屏障', barrier.locations['02320'].ltsBarrier, false);

let offer = newGame('oa_02311');
E.helpers.runEncounterEffect('ltsOfferPower', offer, {}, rng, offer.inv);
eq('01178 弹出抽 2 或 2 恐惧', offer.pendingChoice.options.length, 2);
r = E.act(offer, { type: 'choose', choice: 'horror' }, offer.inv.id, rng);
offer = r.state;
eq('01178 选择恐惧', offer.inv.horror, 2);

let visions = newGame('oa_02311');
visions.inv.deck = ['a', 'b', 'c', 'd', 'e', 'f'];
visions.inv.discard = [];
visions.chaos = ['0'];
E.helpers.runEncounterEffect('ltsVisions', visions, {}, rng, visions.inv);
eq('02083 意志 5 失败 2 点弃 2 张', visions.inv.discard.length, 2);

let veil = newGame('oa_02311');
veil.inv.deck = [];
E.helpers.runEncounterEffect('ltsBeyondVeil', veil, {}, rng, veil.inv);
eq('02084 进入威胁区', veil.inv.threats.length, 1);
E.helpers.runScenarioHook(veil, 'roundEnd', {});
eq('02084 牌库为空受 10 伤害', veil.inv.damage, 10);
eq('02084 结算后弃掉', veil.inv.threats.length, 0);

/* 02103 / 02104 / 01177 官方数值 */
eq('02103 官方 1/4/6/1/1', lts.enemies.spheres.fight + '/' + lts.enemies.spheres.evade + '/' + lts.enemies.spheres.health + '/' + lts.enemies.spheres.damage + '/' + lts.enemies.spheres.horror, '1/4/6/1/1');
eq('02104 官方 4/2/5/2/2', lts.enemies.servant.fight + '/' + lts.enemies.servant.evade + '/' + lts.enemies.servant.health + '/' + lts.enemies.servant.damage + '/' + lts.enemies.servant.horror, '4/2/5/2/2');
eq('01177 官方 4/3/4/1/1', lts.enemies.yithian.fight + '/' + lts.enemies.yithian.evade + '/' + lts.enemies.yithian.health + '/' + lts.enemies.yithian.damage + '/' + lts.enemies.yithian.horror, '4/3/4/1/1');
eq('02323 犹格 4/0/4/1/5', lts.enemies.yog.fight + '/' + lts.enemies.yog.evade + '/' + lts.enemies.yog.health + '/' + lts.enemies.yog.damage + '/' + lts.enemies.yog.horror, '4/0/4/1/5');
eq('犹格每调查员 +6 生命', lts.enemies.yog.healthBonusPerInvestigator, 6);

console.log('\n通过 ' + pass + '，失败 ' + fail);
if (fail) process.exitCode = 1;

