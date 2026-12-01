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
eq('百赌百胜已注册', !!E.SCENARIOS.oa_02062, true);
eq('从月下美人开始', club.inv.location, '02070');
eq('俱乐部地点 8 个', Object.keys(club.locations).length, 8);
eq('赌场管理员在俱乐部大厅', club.enemies[0].location, '02071');
eq('赌场管理员带猎手与智力猎物', club.enemies[0].hunter && club.enemies[0].preyStat, 'int');
eq('大厅按官方为 0 线索', club.locations['02071'].clues, 0);
eq('大厅行动可给 2 线索', E.SCENARIOS.oa_02062.locationAbilities['02071'].label.indexOf('2 线索') >= 0, true);
eq('第一幕 4 线索', club.act.clues, 4);
club.inv.clues = 4;
club = E.act(club, { type: 'advanceAct' }, club.inv.id, rng).state;
eq('推进到第二幕', club.act.stage, 2);
eq('黑暗走廊入场', club.locations['02074'].inPlay, true);
eq('后门地点入场', club.locations['02077'].inPlay, true);
eq('走廊生成打手', club.enemies.filter((e) => e.key === 'dwlThug').length, 1);
eq('打手按官方带冷漠', club.enemies.find((e) => e.key === 'dwlThug').aloof, true);
eq('第二幕只能 VIP 推进', club.act.groupAt, '02076');
club.inv.location = '02076';
club.inv.clues = 2;
club = E.act(club, { type: 'advanceAct' }, club.inv.id, rng).state;
eq('推进到第三幕', club.act.stage, 3);
eq('找到摩尔根', club.flags.morganFound, true);
ok('摩尔根加入剧情支援', club.storyAssets.some((a) => a.key === 'morgan'));
club.inv.location = '02077';
club.flags.morganControlled = true;
club = E.act(club, { type: 'resign' }, club.inv.id, rng).state;
eq('控制摩尔根时从后巷撤退结算 R2', club.resolution.key, 'R2');

/* 完成过 02041：02067 应走彼得线，跳过 02068 进入 02069 */
let peter = E.createInitial([], rng, { scenario: 'oa_02062', flags: { 'completed:02041': true } });
peter.inv.clues = 4;
peter = E.act(peter, { type: 'advanceAct' }, peter.inv.id, rng).state;
peter.inv.location = '02076';
peter.inv.clues = 2;
peter = E.act(peter, { type: 'advanceAct' }, peter.inv.id, rng).state;
eq('彼得线进入第 3 幕', peter.act.stage, 3);
eq('彼得线第 3 幕卡面为 02069', peter.act.cardId, '02069');
eq('彼得被放到俱乐部酒吧', (peter.storyAssets.find((a) => a.key === 'peter') || {}).location, '02072');
eq('酒吧生成异形敌人', peter.enemies.some((e) => e.key === 'dwlServant'), true);
peter.inv.location = '02072';
peter.inv.actions = 3;
peter = E.act(peter, { type: 'actAbility' }, peter.inv.id, rng).state;
eq('02069 谈判成功控制彼得', peter.flags.peterControlled, true);
peter.inv.location = '02077';
peter = E.act(peter, { type: 'resign' }, peter.inv.id, rng).state;
eq('控制彼得撤退结算 R3', peter.resolution.key, 'R3');

/* 02078 管理员：所在地获得线索后重整、交战并立刻攻击 */
const clueBoss = newGame('oa_02062');
clueBoss.inv.location = '02071';
clueBoss.inv.health = 10;
const pitBoss = clueBoss.enemies[0];
pitBoss.exhausted = true;
E.helpers.gainClues(clueBoss, clueBoss.inv, 1, clueBoss.locations['02071']);
eq('02078 获得线索后重整', pitBoss.exhausted, false);
eq('02078 获得线索后立刻攻击', clueBoss.inv.damage, 2);

/* 议程 2：仆从入场，所有调查员被赶回大厅 */
let clubAg = newGame('oa_02062');
clubAg.inv.location = '02076';
E.SCENARIOS.oa_02062.hooks.agendaAdvanced(clubAg, { stage: 3 });
eq('议程 2 生成仆从', clubAg.enemies.filter((e) => e.key === 'dwlServant').length, 1);
eq('调查员被赶回大厅', clubAg.inv.location, '02071');
eq('月下美人被移除', !!clubAg.locations['02070'], false);

/* 伤害罪犯立即推进议程 */
let clubDmg = newGame('oa_02062');
const thug = { key: 'dwlThug', name: '欧班尼恩的打手' };
E.SCENARIOS.oa_02062.hooks.enemyDamaged(clubDmg, { enemy: thug });
eq('伤害罪犯后议程推进到 2', clubDmg.agenda.stage, 2);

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

/* 敌军阶段开始揭示标记，符号则重整恐魔 */
mag.enemies[0].exhausted = true;
mag = E.act(mag, { type: 'endTurn' }, mag.inv.id, () => 0.999).state;
ok('敌军阶段开始会揭示标记', mag.logs.some((l) => l.indexOf('揭示混乱标记') >= 0));
eq('符号标记使恐魔重整', mag.enemies[0].exhausted, false);

/* ---------------- 02159 疯狂列车 ---------------- */
let train = newGame('oa_02159');
eq('疯狂列车已注册', !!E.SCENARIOS.oa_02159, true);
eq('卡面事实用官方名', E.SCENARIOS.oa_02159.locations['02172'].name, '卧车');
eq('车厢链共 9 节（8 车厢 + 1 车头）', train.trainOrder.length, 9);
eq('车头是链尾', ENGINE_IDS_TEST.indexOf(train.trainOrder[8]) >= 0, true);
eq('起点在最左车厢', train.inv.location, train.trainOrder[0]);
eq('最左车厢已揭示', train.locations[train.trainOrder[0]].revealed, true);
eq('场上正好 9 节车厢', Object.keys(train.locations).length, 9);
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
eq('进入车头', tstate.inv.location, tstate.trainOrder[8]);
eq('目标达成推进到第二幕', tstate.act.stage, 2);
eq('第二幕是发动引擎', tstate.act.label.indexOf('发动引擎') >= 0, true);

/* 车头清空线索 → 结局 R1 */
tstate.locations[tstate.trainOrder[8]].clues = 0;
tstate.inv.actions = 3;
const fin = E.act(tstate, { type: 'advanceAct' }, tstate.inv.id, rng);
ok('车头无线索后进入结局', !!tstate.resolution || tstate.phase === 'ended' || !!tstate.pendingResolution, (fin && fin.msg) || (tstate.pendingResolution && tstate.pendingResolution.choices));

/* 议程到阈值：吞掉最左车厢 */
let eaten = newGame('oa_02159');
const firstCar = eaten.trainOrder[0];
E.SCENARIOS.oa_02159.hooks.agendaAdvanced(eaten, { stage: 2, terminal: false });
eq('议程推进吞掉一节车厢', eaten.trainOrder.length, 8);
ok('被吞车厢从地点表移除', !eaten.locations[firstCar]);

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

/* ---------------- 02195 血色祭坛 ---------------- */
let blood = newGame('oa_02195');
eq('血色祭坛已注册', !!E.SCENARIOS.oa_02195, true);
eq('起点公共空地', blood.inv.location, '02201');
eq('六个地点各留一个版本', ['02202', '02203', '02204', '02205', '02206', '02207'].filter((id) => blood.locations[id]).length, 3);
eq('密室在场', blood.locations['02214'].inPlay, true);
eq('第一幕无线索', blood.act.clues, 0);
eq('第一议程 6 doom', blood.agenda.max, 6);

/* 密室上锁：没钥匙进不去 */
blood.locations['02206'] && (blood.locations['02206'].clues = 1);
blood.inv.actions = 3;
eq('没钥匙进不了密室', E.act(blood, { type: 'move', to: '02214' }, blood.inv.id, rng).ok, false);

/* 去教堂圣器室拿钥匙 */
const churchId = blood.locations['02208'] ? '02208' : '02209';
blood.inv.actions = 3;
blood = E.act(blood, { type: 'move', to: churchId }, blood.inv.id, rng).state;
blood.inv.actions = 3;
blood = E.act(blood, { type: 'locationAbility' }, blood.inv.id, rng).state;
eq('取得密室钥匙', !!blood.flags.chamberKey, true);

blood.locations['02214'].clues = 0;
blood.inv.actions = 3;
blood.inv.clues = 1;
const toChamber = E.act(blood, { type: 'move', to: '02214' }, blood.inv.id, rng);
ok('拿到钥匙后能进密室', toChamber.ok, toChamber.msg);
blood = toChamber.state || blood;
eq('进入密室推进第二幕', blood.act.stage, 2);
ok('在全村揭示后密室仍有线索', blood.locations['02214'].clues > 0, blood.locations['02214'].clues);
const silas = blood.enemies.find((e) => e.key === 'silas');
eq('毕晓普在密室', (silas || {}).location, '02214');
eq('毕晓普庞大', !!silas && silas.massive, true);

/* 击败毕晓普 → R1 */
blood.act.stage = 2;
E.SCENARIOS.oa_02195.hooks.enemyDefeated(blood, { enemy: blood.enemies.find((e) => e.key === 'silas') });
ok('击败毕晓普进入 R1', blood.pendingResolution && blood.pendingResolution.choices.indexOf('R1') >= 0, blood.pendingResolution && blood.pendingResolution.choices);

/* 三处地点限制 + 潜在牺牲池 */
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
eq('盟友进入潜在牺牲池', pool.sacrificePool.length, 1);
eq('盟友已离开场上', pool.inv.assets.length, 0);
pool.sacrificePool.push({ key: 'x', name: '村民甲' }, { key: 'y', name: '村民乙' });
E.SCENARIOS.oa_02195.hooks.agendaAdvanced(pool, { stage: 2, terminal: false });
eq('议程推进吞掉一名潜在牺牲', pool.sacrificePool.length, 2);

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
let unseen = newGame('oa_02236');
eq('无人知晓已注册', !!E.SCENARIOS.oa_02236, true);
ok('起点是敦威治村两版之一', ['02242', '02243'].indexOf(unseen.inv.location) >= 0, unseen.inv.location);
eq('六组地点各留一版', Object.keys(unseen.locations).length, 6);
eq('放一边的子嗣 4 只', (unseen.storyAssets || []).filter((a) => a.key === 'broodReserve').length, 4);
eq('第一幕每人 2 线索', unseen.act.clues, unseen.players.length * 2);
eq('第一议程 5 doom', unseen.agenda.max, 5);

/* 没有咒文打不了子嗣 */
E.SCENARIOS.oa_02236.hooks.agendaAdvanced(unseen, { stage: 2, terminal: false });
const brood = unseen.enemies.find((e) => e.key === 'brood');
ok('议程背面向场上放子嗣', !!brood, unseen.enemies.length);
unseen.inv.location = brood.location;
unseen.inv.actions = 3;
eq('没有咒文不能打子嗣', E.act(unseen, { type: 'fight', enemy: brood.id }, unseen.inv.id, rng).ok, false);

/* 第一幕背面给每人咒文 */
unseen.inv.stats.int = 12;
unseen.inv.clues = 4;
unseen.inv.actions = 3;
unseen.locations[['02250', '02251'].find((id) => unseen.locations[id])].clues = 2;
unseen.inv.location = ['02250', '02251'].find((id) => unseen.locations[id]);
unseen = E.act(unseen, { type: 'advanceAct' }, unseen.inv.id, rng).state;
if (unseen.act.stage === 1) {
  unseen.inv.clues = 8;
  unseen = E.act(unseen, { type: 'advanceAct' }, unseen.inv.id, rng).state;
}
eq('推进到第二幕', unseen.act.stage, 2);
ok('每人拿到深奥的咒文', unseen.inv.arcaneSpells > 0, unseen.inv.arcaneSpells);
unseen.inv.location = brood.location;
unseen.inv.actions = 3;
ok('有咒文后可以打子嗣', E.act(unseen, { type: 'fight', enemy: brood.id }, unseen.inv.id, rng).ok, true);

/* 地点快速能力：把线索放到子嗣身上 */
let clueOn = newGame('oa_02236');
const hub = clueOn.inv.location;
E.SCENARIOS.oa_02236.hooks.agendaAdvanced(clueOn, { stage: 2, terminal: false });
const cbrood = clueOn.enemies.find((e) => e.key === 'brood' && e.health > 0);
const trickLoc = Object.keys(clueOn.locations).find((id) => {
  const ab = clueOn.locations[id].ability;
  return ab && /线索/.test(ab.label || '') && /异形/.test(ab.label || '') && !/供应堆/.test(ab.label || '');
});
clueOn.inv.location = trickLoc;
clueOn.inv.actions = 3;
cbrood.location = trickLoc;
clueOn.inv.clues = 1;
E.act(clueOn, { type: 'locationAbility' }, clueOn.inv.id, rng);
eq('线索放到子嗣身上', cbrood.clues, 1);
eq('调查员线索减少', clueOn.inv.clues, 0);

/* ---------------- 02274 毁灭之地 ---------------- */
let doom = newGame('oa_02274');
eq('毁灭之地已注册', !!E.SCENARIOS.oa_02274, true);
eq('山脚是起点', doom.inv.location, '02282');
eq('八条分岔路都放在一边', Object.keys(doom.locations).filter((k) => k >= '02285' && k <= '02292').length, 8);
eq('分岔路未入场', doom.locations['02285'].inPlay, false);
eq('上山道路未入场', doom.locations['02283'].inPlay, false);
eq('第一幕每人 2 线索', doom.act.clues, 2);
eq('第一议程 12 doom', doom.agenda.max, 12);
eq('三幕', E.SCENARIOS.oa_02274.act.length, 3);
doom.inv.actions = 3;
doom.inv.stats.int = 9;
doom.chaos = ['0'];
let r = E.act(doom, { type: 'locationAbility' }, doom.inv.id, rng);
eq('山脚调查能力可用', r.ok, true);
doom = r.state;
const opened = Object.keys(doom.locations).find((k) => k >= '02285' && k <= '02292' && doom.locations[k].inPlay === true);
ok('随机分岔路被放入场', !!opened);
ok('分岔路连回山脚与上山道路', !!opened && doom.locations[opened].links.indexOf('02282') >= 0 && doom.locations[opened].links.indexOf('02283') >= 0);
eq('放置的分岔路仍未揭示', !!opened && doom.locations[opened].revealed, false);

/* 02296 哭嚎仪式：弱点从弃牌堆洗回牌库 */
doom.inv.discard = ['10685'];
doom.inv.deck = [];
E.helpers.runEncounterEffect('sc_oa_02274_02296', doom, {}, rng, doom.inv);
eq('弱点回到牌库', doom.inv.deck.includes('10685'), true);
eq('弃牌堆不再有弱点', doom.inv.discard.includes('10685'), false);
doom.locations['02283'].inPlay = true;
doom.locations['02284'].inPlay = true;
doom.inv.location = '02283';
doom.inv.clues = 2;
r = E.act(doom, { type: 'move', to: '02284' }, doom.inv.id, rng);
eq('付 2 线索进哨兵峰', r.ok, true);
doom = r.state;
eq('线索被扣除', doom.inv.clues, 0);
eq('进峰后位置', doom.inv.location, '02284');

/* 默认版本：无战役标记时第二幕使用 02279 */
let doomDefault = newGame('oa_02274');
doomDefault.inv.clues = 2;
doomDefault.act.clues = 2;
r = E.act(doomDefault, { type: 'advanceAct' }, doomDefault.inv.id, rng);
doomDefault = r.state;
eq('默认第二幕卡面指向 02279', doomDefault.act.cardId, '02279');

/* 02278 版本：毕晓普已死，第二幕推进后不会生成赛斯 */
let doomLabel = newGame('oa_02274');
doomLabel.flags.silasDead = true;
doomLabel.inv.clues = 2;
doomLabel.act.clues = 2;
r = E.act(doomLabel, { type: 'advanceAct' }, doomLabel.inv.id, rng);
doomLabel = r.state;
eq('有毕晓普死亡标记时进入第二幕', doomLabel.act.stage, 2);
ok('第二幕标签用 02278 版本', String(doomLabel.act.label).indexOf('02278') >= 0, doomLabel.act.label);
eq('第二幕卡面指向 02278', doomLabel.act.cardId, '02278');

let doomDead = newGame('oa_02274');
doomDead.act.stage = 2;
doomDead.flags.silasDead = true;
doomDead.locations['02283'].inPlay = true;
doomDead.locations['02284'].inPlay = true;
doomDead.inv.location = '02283';
doomDead.inv.clues = 2;
r = E.act(doomDead, { type: 'move', to: '02284' }, doomDead.inv.id, rng);
doomDead = r.state;
eq('毕晓普死后第二幕推进到第三幕', doomDead.act.stage, 3);
eq('毕晓普死后不生成赛斯', doomDead.enemies.filter((e) => e.key === 'silas2').length, 0);
eq('02274 声明跨章标记', E.SCENARIOS.oa_02274.campaignFlags.join(','), 'silasDead,silasAngry');
eq('02195 声明跨章标记', E.SCENARIOS.oa_02195.campaignFlags.join(','), 'silasDead,tomeKept,silasAngry');
eq('R2 记录赛斯愤怒标记', E.SCENARIOS.oa_02195.resolutions.R2.flags.silasAngry, true);
const carried = E.createInitial([], rng, { scenario: 'oa_02274', flags: { silasDead: true } });
eq('开局带入跨章标记', carried.flags.silasDead, true);
eq('无标记时不误写', carried.flags.silasAngry, undefined);

/* 02280 版本：毕晓普带伤入场，不是全员受伤 */
let doomAngry = newGame('oa_02274');
doomAngry.act.stage = 2;
doomAngry.flags.silasAngry = true;
doomAngry.locations['02283'].inPlay = true;
doomAngry.locations['02284'].inPlay = true;
doomAngry.inv.location = '02283';
doomAngry.inv.clues = 2;
r = E.act(doomAngry, { type: 'move', to: '02284' }, doomAngry.inv.id, rng);
doomAngry = r.state;
const angrySilas = doomAngry.enemies.find((e) => e.key === 'silas2');
ok('02280 版本生成赛斯', !!angrySilas, !!angrySilas);
eq('赛斯开场已失去 1 点生命', angrySilas && angrySilas.maxHealth - angrySilas.health, 1);
eq('赛斯带官方敌人卡图 id', angrySilas && angrySilas.cardId, '02293');
eq('赛斯攻击值仍是 1', angrySilas && angrySilas.damage, 1);
eq('调查员没有被直接伤害', doomAngry.inv.damage, 0);

/* 赛斯生命值按“每名调查员 3 点”计算，02280 固定只带 1 点伤害 */
const twoP = E.createInitial([], rng, { scenario: 'oa_02274', investigators: ['detective', 'scholar'] });
twoP.act.stage = 2;
twoP.flags.silasAngry = true;
twoP.locations['02283'].inPlay = true;
twoP.locations['02284'].inPlay = true;
twoP.inv.location = '02283';
twoP.inv.clues = 4;
r = E.act(twoP, { type: 'move', to: '02284' }, twoP.inv.id, rng);
const twoSilas = r.state.enemies.find((e) => e.key === 'silas2');
eq('两人局赛斯生命值为 6', twoSilas && twoSilas.maxHealth, 6);
eq('两人局赛斯仍只少 1 点生命', twoSilas && twoSilas.maxHealth - twoSilas.health, 1);

/* 02294 / 02295 已进入遭遇牌库，并按卡面生成 */
const spawnD = newGame('oa_02274');
spawnD.encounter.deck = [{ key: 'keyCultist', id: '02294', name: '钥之虔信徒', traits: '类人. 法师' }];
E.helpers.drawEncounter(spawnD, rng, spawnD.inv);
const keyC = spawnD.enemies.find((e) => e.key === 'keyCultist');
eq('02294 可从遭遇牌库生成', !!keyC, true);
eq('02294 按卡面生成在山脚', keyC && keyC.location, '02282');
spawnD.locations['02289'].inPlay = true;
spawnD.encounter.deck = [{ key: 'shoggoth', id: '02295', name: '疯狂的修格斯', traits: '怪物. 修格斯' }];
E.helpers.drawEncounter(spawnD, rng, spawnD.inv);
const shog = spawnD.enemies.find((e) => e.key === 'shoggoth');
eq('02295 可从遭遇牌库生成', !!shog, true);
eq('02295 按卡面生成在最近的幻境地点', shog && shog.location, '02289');
ok('02295 带攻击致死改为阵亡', shog && shog.attackLethal === true);

/* ---------------- 02311 迷失时空 ---------------- */
let lost = newGame('oa_02311');
eq('迷失时空已注册', !!E.SCENARIOS.oa_02311, true);
eq('从另一个次元开始', lost.inv.location, '02320');
eq('宇宙的边缘未入场', lost.locations['02321'].inPlay, false);
eq('宇宙的边缘补给阶段不抽牌', lost.locations['02321'].noDrawOnUpkeep, true);
eq('第一幕 2 线索', lost.act.clues, 2);
eq('四段密谋', E.SCENARIOS.oa_02311.agenda.length, 4);
eq('第四幕 0 线索', E.SCENARIOS.oa_02311.act[3].clues, 0);
lost.inv.clues = 2;
lost.act.progress = 2;
lost = E.act(lost, { type: 'advanceAct' }, lost.inv.id, rng).state;
eq('推进到第二幕后宇宙的边缘入场', lost.locations['02321'].inPlay, true);
eq('第二幕 0 线索', lost.act.clues, 0);
lost.locations['02321'].inPlay = true;
lost.inv.location = '02320';
lost.inv.clues = 1;
r = E.act(lost, { type: 'move', to: '02321' }, lost.inv.id, rng);
eq('不足 2 线索不能进宇宙的边缘', r.ok, false);
lost.inv.clues = 2;
r = E.act(lost, { type: 'move', to: '02321' }, lost.inv.id, rng);
eq('够 2 线索可以进', r.ok, true);

/* 02320 行动：弃遭遇顶 3 张并显现一个次元地点 */
lost.inv.location = '02320';
lost.inv.actions = 3;
const dimBefore = ['02324', '02325', '02326', '02327', '02328'].filter((id) => lost.locations[id].revealed).length;
E.act(lost, { type: 'locationAbility' }, lost.inv.id, rng);
ok('显现地点弹出选择', !!lost.pendingChoice, lost.pendingChoice && lost.pendingChoice.options.length);
const dimPick = lost.pendingChoice.options[0].key;
E.act(lost, { type: 'choose', choice: dimPick }, lost.inv.id, rng);
const dimAfter = ['02324', '02325', '02326', '02327', '02328'].filter((id) => lost.locations[id].revealed).length;
eq('次元地点被显现一个', dimAfter - dimBefore, 1);

/* 02327 伊哈格尔的阶梯：离开时意志 2，失败则本轮不能离开 */
lost.inv.location = '02327';
lost.inv.actions = 3;
lost.chaos = ['auto'];
r = E.act(lost, { type: 'move', to: '02320' }, lost.inv.id, rng);
eq('阶梯检定失败不能离开', r.ok, false);
eq('仍在阶梯', lost.inv.location, '02327');
lost.chaos = ['0'];
lost.inv.actions = 3;
lost.inv.moveLock = null;
r = E.act(lost, { type: 'move', to: '02320' }, lost.inv.id, rng);
eq('阶梯检定成功可以离开', r.ok, true);

/* 02327 显现：抽回弃牌堆最顶上的疯狂卡 */
lost.inv.discard = ['03009b'];
lost.inv.hand = [];
lost.inv.location = '02320';
lost.inv.actions = 3;
['02324', '02325', '02326', '02327', '02328'].forEach((id) => {
  lost.locations[id].revealed = id !== '02327';
  lost.locations[id].inPlay = true;
});
E.act(lost, { type: 'locationAbility' }, lost.inv.id, rng);
r = E.act(lost, { type: 'choose', choice: lost.pendingChoice.options[0].key }, lost.inv.id, rng);
lost = r.state;
eq('阶梯显现抽回疯狂卡', lost.inv.hand.includes('03009b'), true);
eq('疯狂卡离开弃牌堆', lost.inv.discard.includes('03009b'), false);

/* 02328 显现：抽遭遇弃牌堆最顶上的巫术卡 */
lost.encounter.discard.push({ id: 'fakeWitch', name: '测试巫术', traits: '巫术' });
lost.inv.location = '02320';
lost.inv.actions = 3;
['02324', '02325', '02326', '02327', '02328'].forEach((id) => {
  lost.locations[id].revealed = id !== '02328';
  lost.locations[id].inPlay = true;
});
E.act(lost, { type: 'locationAbility' }, lost.inv.id, rng);
r = E.act(lost, { type: 'choose', choice: lost.pendingChoice.options[0].key }, lost.inv.id, rng);
lost = r.state;
eq('次元之门抽出巫术卡', lost.encounterCurrent && lost.encounterCurrent.name, '测试巫术');
eq('巫术卡离开遭遇弃牌堆', lost.encounter.discard.some((c) => c.id === 'fakeWitch'), false);

/* 02221 灵魂之歌：下一次受伤 +2 */
lost.inv.damage = 0;
lost.inv.sanity = 20;
lost.inv.nextDamage = 2;
E.helpers.takeDamage(lost, lost.inv, 1);
eq('下一次伤害被加重到 3', lost.inv.damage, 3);
eq('加重效果被消耗', lost.inv.nextDamage, 0);

/* 02297 缝隙空间：翻面、清线索、所有人卷到哨兵峰 */
doom.inv.location = '02282';
doom.locations['02285'].inPlay = true;
doom.locations['02285'].revealed = true;
doom.locations['02285'].clues = 2;
doom.locations['02283'].revealed = true;
doom.locations['02283'].clues = 1;
E.helpers.runEncounterEffect('sc_oa_02274_02297', doom, {}, rng, doom.inv);
eq('缝隙空间后调查员在哨兵峰', doom.inv.location, '02284');
eq('被翻面的地点清空线索', doom.locations['02285'].clues, 0);
eq('被翻面的地点回到未揭示', doom.locations['02285'].revealed, false);
eq('哨兵峰保持揭示', doom.locations['02284'].revealed, true);

/* 02332 虫洞：把调查员卷到另一个在场地点 */
lost.inv.location = '02320';
E.helpers.runEncounterEffect('sc_oa_02311_02332', lost, {}, rng, lost.inv);
ok('虫洞移动了调查员', lost.inv.location !== '02320', lost.inv.location);

/* 02329 / 02330 已进入遭遇牌库并按卡面生成 */
let spawnL = newGame('oa_02311');
spawnL.locations['02324'].inPlay = true;
spawnL.encounter.deck = [{ key: 'traveler', id: '02329', name: '星际旅行者', traits: '怪物. 伊斯' }];
E.helpers.drawEncounter(spawnL, rng, spawnL.inv);
const travelerE = spawnL.enemies.find((e) => e.key === 'traveler');
eq('02329 可从遭遇牌库生成', !!travelerE, true);
eq('02329 按卡面生成在异次元地点', travelerE && travelerE.location, '02324');
spawnL.encounter.deck = [{ key: 'envoy', id: '02330', name: '伊斯寻星者', traits: '怪物. 伊斯' }];
E.helpers.drawEncounter(spawnL, rng, spawnL.inv);
const envoyE = spawnL.enemies.find((e) => e.key === 'envoy');
eq('02330 可从遭遇牌库生成', !!envoyE, true);
eq('02330 按卡面生成在另一个次元', envoyE && envoyE.location, '02320');
spawnL.locations['02325'].clues = 1;
E.helpers.enterEnemyLocation(spawnL, travelerE, '02325');
eq('02329 进入地点时翻 1 线索为毁灭', spawnL.locations['02325'].clues, 0);
eq('02329 毁灭放在自己身上', travelerE.doom, 1);
spawnL.inv.location = '02320';
spawnL.inv.discard = new Array(10).fill('x');
envoyE.engagedWith = [spawnL.inv.id];
envoyE.exhausted = false;
const doomBefore30 = envoyE.doom || 0;
spawnL = E.act(spawnL, { type: 'endTurn' }, spawnL.inv.id, rng).state;
eq('02330 攻击弃牌堆≥10 的调查员时放毁灭', envoyE.doom, doomBefore30 + 1);

/* 02323 犹格·索托斯：弃牌库顶抵消恐惧 */
let yog = newGame('oa_02311');
const yogE = E.helpers.spawnEnemy(yog, 'yog', '02320');
yogE.engagedWith = [yog.inv.id];
yogE.exhausted = false;
yogE.engaged = true;
yog.inv.deck = ['c1', 'c2', 'c3'];
yog.inv.discard = [];
yog.inv.horror = 0;
yog.inv.health = 20;
yog.inv.sanity = 20;
yog.inv.maxSanity = 20;
yog.inv.actions = 0;
yog.encounter.deck = [];
yog.encounter.discard = [];
const yogHorror = yogE.horror;
yog = E.act(yog, { type: 'endTurn' }, yog.inv.id, rng).state;
eq('恐惧被弃牌抵消 3 点', yog.inv.horror, Math.max(0, yogHorror - 3));

console.log('\n通过 ' + pass + '，失败 ' + fail);
if (fail) process.exitCode = 1;
