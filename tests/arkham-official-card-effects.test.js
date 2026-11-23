/* 官方事件牌效果注册验收 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}

global.window = {};
require(path.join(root, 'js', 'games', 'arkham.js'));
require(path.join(root, 'js', 'games', 'arkham-official-cards.js'));
require(path.join(root, 'js', 'games', 'arkham-official-card-effects.js'));
const E = global.window.ArkhamEngine;
const P = global.window.ArkhamCardsPack;
const events = Object.values(P.cards).filter((c) => c.type === 'event');

ok('官方事件牌全部有可执行效果入口', events.every((c) => !!c.effect), events.filter((c) => !!c.effect).length + '/' + events.length);
ok('520 张事件牌全部登记脚本批次', P.cardEffectAudit.scripted === 520, P.cardEffectAudit.scripted);
ok('无分支歧义卡面已编译为引擎效果', P.cardEffectAudit.compiled >= 105, P.cardEffectAudit.compiled);
ok('条件型卡面按批次保留文本结算', P.cardEffectAudit.manual === 520 - P.cardEffectAudit.compiled, P.cardEffectAudit.manual);
ok('明确检定的条件分支已解析', P.cardEffectAudit.tested >= 19, P.cardEffectAudit.tested);
ok('事件攻击/调查/躲避行动已解析', P.cardEffectAudit.actions >= 70, P.cardEffectAudit.actions);
ok('批次标签覆盖六类', ['检索', '附属', '绑定', '改袋', '放置/打出', '条件/选择'].every((k) => P.cardEffectAudit.batches[k] > 0), JSON.stringify(P.cardEffectAudit.batches));

const EXACT23 = ['01010', '01023', '03314', '05324', '60173', '60512', '60515', '10017', '10024', '10026', '10047', '10070', '10072', '60161', '12066', '12051', '11053', '01083', '05318', '09078', '11092', '04033', '05319', '03310', '51005', '02270', '03238', '09093', '02267', '01024', '01036', '01043', '01056', '01065', '01080', '01085', '53001', '01068', '02008', '04110', '04111', '03157', '02261', '02266', '03108', '60118', '02148', '06284', '04313', '53009', '06161', '06165', '09046', '04152', '60164', '60174', '11090', '06245', '09028', '06034', '04233', '08050', '03155', '08087', '07230', '05018', '99002', '04199', '08112', '11106', '98005', '54010', '05156', '02225', '03033', '11096', '02105', '03265', '03026', '03307', '06202', '08061', '60429', '03197', '07263', '60415', '03034', '10045', '06205', '07155', '10099', '05229', '07301', '05110', '52003', '60129', '12043', '50008', '60114', '12052', '60466', '08110', '02022', '08108', '60465', '60278', '10030', '10113', '60567', '51009', '11086', '11087', '60217', '60266', '10115', '10010', '07154', '08084', '08066', '08085', '12011', '08048', '07162', '02109', '02111', '03023', '09039', '60525', '02307', '03270', '03150', '03156', '03263', '05014', '60112', '60122', '60472', '60473', '12026', '05315', '11054', '11063', '09105', '07160', '07161', '03030', '60528', '12082', '03016', '02151', '09012', '09013', '09061', '03029', '04034', '05012', '09066', '09053', '04200', '07010', '06160', '09116', '04234', '09069', '07020', '03106', '06234', '60423', '02153', '08079', '08036', '05010', '04306', '04266', '09086', '09087', '05282', '10074', '09106', '09107', '09109', '09118', '90009', '05016', '05037', '09121', '09095', '09125', '09126', '09128', '02018','02113','03012','03022','03158','03267','04104','04202','04272','05029','05032','05237','06027','06028','07031','08021','08028','08049','08064','08082','08129','09047','09052','09060','09108','09110','10093','10131','11015','11023','11041','11116','12006','89003','90079','90088','90089','90090','90091','90092','02115','03304','03306','03311','04032','04312','05033','05231','05280','06008','06023','06110','06156','06197','07008','07109','07269','07308','08051','08055','09029','09036','09068','09111','09115','10027','10037','10038','10080','10081','10103','10105','10112','11076','11079','11114','11124','52002','60123','60274','60282','60420','60480'];
ok('287 张精确化卡不再标 partial', EXACT23.every((id) => P.cards[id].officialScript && P.cards[id].officialScript.partial === false), EXACT23.filter((id) => !P.cards[id].officialScript || P.cards[id].officialScript.partial !== false).join(','));
const partialCount = events.filter((c) => c.officialScript && c.officialScript.partial).length;
ok('剩余 partial 事件为 0', partialCount === 0, partialCount);

const hit = events.find((c) => c.officialScript && c.officialScript.ops && c.officialScript.ops.some((x) => x.k === 'damage'));
ok('存在可执行的伤害事件', !!hit, hit && hit.name);

function play(id, token) {
  const def = Object.assign({}, P.cards[id], { cost: 0 });
  E.registerContent({ cards: { [id]: def } });
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  const at = s.players[0].location;
  s.enemies.push({ id: 'e1', name: '测试敌人', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: at, engaged: true, exhausted: false });
  s.players[0].resources = 5;
  s.players[0].stats.combat = 20;
  s.players[0].stats.agi = 20;
  s.players[0].stats.will = 20;
  s.players[0].stats.int = 20;
  s.chaos = [token || '+1'];
  s.players[0].hand.push(id);
  const idx = s.players[0].hand.indexOf(id);
  const r = E.act(s, { type: 'play', index: idx }, s.players[0].id, () => 0.2);
  return { s, r };
}

const st = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
const loc = st.players[0].location;
st.enemies.push({ id: 'e1', name: '测试敌人', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: loc, engaged: true, exhausted: false });
const before = st.enemies[0].health;
const card = Object.assign({}, hit, { cost: 0 });
E.registerContent({ cards: { [card.id]: card } });
st.players[0].hand.push(card.id);
st.players[0].resources = 5;
const idx = st.players[0].hand.indexOf(card.id);
const r = E.act(st, { type: 'play', index: idx }, st.players[0].id, () => 0.2);
ok('伤害事件可通过引擎出牌结算', !!r && r.ok !== false && st.enemies[0].health < before, before + '->' + (st.enemies[0] ? st.enemies[0].health : 'gone'));

const succ = play('10071', '+1');
ok('检定成功分支：获得资源', succ.s.players[0].resources >= 6, succ.s.players[0].resources);

const failState = play('10071', 'auto');
ok('检定失败分支：敌人攻击', failState.s.players[0].damage > 0 || failState.s.players[0].horror > 0, failState.s.players[0].damage + '/' + failState.s.players[0].horror);

const clue = play('60160', '+1');
ok('检定成功分支：自动躲避 + 发现线索', clue.s.enemies[0].exhausted === true && clue.s.players[0].clues > 0, clue.s.players[0].clues + '/' + clue.s.enemies[0].exhausted);

const healState = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
healState.players[0].damage = 2;
const healDef = Object.assign({}, P.cards['10032'], { cost: 0 });
E.registerContent({ cards: { 10032: healDef } });
healState.players[0].hand.push('10032');
E.act(healState, { type: 'play', index: healState.players[0].hand.indexOf('10032') }, healState.players[0].id, () => 0.2);
ok('治疗事件：伤害 2 -> 0', healState.players[0].damage === 0, healState.players[0].damage);

const bag = play('10124');
ok('改袋事件：加入 4 个祝福标记', bag.s.chaos.filter((x) => x === 'bless').length >= 4, bag.s.chaos.length);

const base = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
const move = play('02025');
ok('移动事件：离开原地点', move.s.players[0].location !== base.players[0].location, base.players[0].location + '->' + move.s.players[0].location);

const manual = play('60217');
ok('费用型弃牌不误判为效果', manual.s.players[0].hand.length >= 1, manual.s.players[0].hand.length);

const searchState = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
searchState.players[0].deck = ['01006', '01007', '01008', '01009', '01010', '01011', '01012', '01013', '10021'];
const searchDef = Object.assign({}, P.cards['12023'], { cost: 0 });
E.registerContent({ cards: { 12023: searchDef } });
searchState.players[0].hand = ['12023'];
E.act(searchState, { type: 'play', index: 0 }, searchState.players[0].id, () => 0.2);
ok('检索事件：牌库顶 9 张找武器加入手牌', searchState.players[0].hand.indexOf('10021') >= 0 && searchState.players[0].deck.indexOf('10021') < 0, searchState.players[0].hand.join(','));

const anyState = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
anyState.players[0].discard = ['10066'];
anyState.players[0].deck = ['01006', '01007', '01008'];
const anyDef = Object.assign({}, P.cards['04010'], { cost: 0 });
E.registerContent({ cards: { 04010: anyDef } });
anyState.players[0].hand = ['04010'];
E.act(anyState, { type: 'play', index: 0 }, anyState.players[0].id, () => 0.2);
ok('检索事件：从弃牌堆找违法卡加入手牌', anyState.players[0].hand.indexOf('10066') >= 0, anyState.players[0].hand.join(','));

const swapState = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
swapState.chaos = ['curse', 'curse', '+1'];
const swapDef = Object.assign({}, P.cards['07030'], { cost: 0 });
E.registerContent({ cards: { 07030: swapDef } });
swapState.players[0].hand = ['07030'];
E.act(swapState, { type: 'play', index: 0 }, swapState.players[0].id, () => 0.2);
ok('改袋事件：诅咒标记换为祝福标记', swapState.chaos.filter((x) => x === 'curse').length === 0 && swapState.chaos.filter((x) => x === 'bless').length === 2, swapState.chaos.join(','));
const team = play('10069');
ok('团队资源事件：单人局获得 8 资源', team.s.players[0].resources === 13, team.s.players[0].resources);
const costBag = play('07028');
ok('费用型改袋：先加 2 诅咒再得 5 资源', costBag.s.chaos.filter((x) => x === 'curse').length >= 2 && costBag.s.players[0].resources === 10, costBag.s.chaos.join(',') + ' / ' + costBag.s.players[0].resources);
const teamDraw = play('10048');
ok('团队抽牌事件：单人局抽取 5 张', teamDraw.s.players[0].hand.length === 10, teamDraw.s.players[0].hand.length);
const timing = play('60111');
ok('时机句资源：行动开始获得 2 资源', timing.s.players[0].resources === 7, timing.s.players[0].resources);
const pureDraw = play('12036');
ok('纯抽牌事件：抽取 2 张', pureDraw.s.players[0].hand.length === 7, pureDraw.s.players[0].hand.length);
const noFalse = play('12026');
ok('取消攻击句不误判为敌人攻击', noFalse.s.players[0].damage === 0 && noFalse.s.enemies[0].health === 4, noFalse.s.players[0].damage + '/' + noFalse.s.enemies[0].health);
const actAttack = play('60116');
ok('事件攻击：基础 1 + 卡面 +1 伤害', actAttack.s.enemies[0].health === 2, actAttack.s.enemies[0].health);
const actAuto = play('60132');
ok('事件攻击：自动成功 + 再次攻击', !actAuto.s.enemies[0] || actAuto.s.enemies[0].health <= 0, actAuto.s.enemies[0] ? actAuto.s.enemies[0].health : 'gone');
ok('事件行动修正：+2 技能 +1 伤害', P.cards['12055'].officialScript.mods.skill === 2 && P.cards['12055'].officialScript.mods.damage === 1, JSON.stringify(P.cards['12055'].officialScript.mods));
const multi = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
const mAt = multi.players[0].location;
multi.enemies.push({ id: 'm1', name: '敌人A', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: mAt, engaged: true, exhausted: false });
multi.enemies.push({ id: 'm2', name: '敌人B', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: mAt, engaged: true, exhausted: false });
const multiDef = Object.assign({}, P.cards['01078'], { cost: 0 });
E.registerContent({ cards: { 01078: multiDef } });
multi.players[0].hand = ['01078'];
E.act(multi, { type: 'play', index: 0 }, multi.players[0].id, () => 0.2);
ok('事件躲避：自动躲避所有敌人', multi.enemies.every((e) => e.exhausted === true), multi.enemies.map((e) => e.exhausted).join(','));
const actDouble = play('60117');
ok('事件攻击：再次攻击结算两次', actDouble.s.enemies[0].health === 1, actDouble.s.enemies[0].health);
const actNonElite = play('10102');
ok('条件加伤：非精英改为 +2 伤害', actNonElite.s.enemies[0].health === 1, actNonElite.s.enemies[0].health);
const far = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
far.locations['hallway'].revealed = true;
far.enemies.push({ id: 'f1', name: '远处敌人', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: 'hallway', engaged: false, exhausted: false });
const farDef = Object.assign({}, P.cards['08029'], { cost: 0 });
E.registerContent({ cards: { '08029': farDef } });
far.players[0].hand = ['08029'];
far.players[0].stats.combat = 20;
E.act(far, { type: 'play', index: 0 }, far.players[0].id, () => 0.2);
ok('跨地点目标：攻击已揭示地点的敌人', far.enemies[0].health === 0, far.enemies[0].health);
const attachEnemy = play('11026');
ok('附属事件：记录到敌人', attachEnemy.s.attachments && attachEnemy.s.attachments[0].targetType === 'enemy', JSON.stringify(attachEnemy.s.attachments));
const attachLoc = play('11058');
ok('附属事件：记录到地点', attachLoc.s.attachments && attachLoc.s.attachments[0].targetType === 'location', JSON.stringify(attachLoc.s.attachments));
const actInv = play('60214');
ok('事件调查：成功发现 1 个线索', actInv.s.players[0].clues === 1 && actInv.s.players[0].resources === 7, actInv.s.players[0].clues + '/' + actInv.s.players[0].resources);
const actEvade = play('11055');
ok('事件躲避：成功横置敌人', actEvade.s.enemies[0].exhausted === true, actEvade.s.enemies[0].exhausted);

const pick = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
const pickAt = pick.players[0].location;
pick.enemies.push({ id: 'p1', name: '敌人甲', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: pickAt, engaged: true, exhausted: false });
pick.enemies.push({ id: 'p2', name: '敌人乙', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: pickAt, engaged: true, exhausted: false });
const pickDef = Object.assign({}, P.cards['60116'], { cost: 0 });
E.registerContent({ cards: { 60116: pickDef } });
pick.players[0].hand = ['60116'];
pick.players[0].stats.combat = 20;
const targets = E.getEventTargets(pick, pick.players[0], '60116');
ok('目标弹层：同地点两个敌人可选', targets && targets.kind === 'enemy' && targets.options.length === 2, targets && targets.options.map((o) => o.id).join(','));
E.act(pick, { type: 'play', index: 0, target: 'p2' }, pick.players[0].id, () => 0.2);
ok('目标弹层：攻击落在选中的敌人', pick.enemies.find((e) => e.id === 'p2').health < 4 && pick.enemies.find((e) => e.id === 'p1').health === 4, pick.enemies.map((e) => e.id + ':' + e.health).join(','));

const attachPick = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
const apAt = attachPick.players[0].location;
attachPick.enemies.push({ id: 'a1', name: '敌人甲', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: apAt, engaged: true, exhausted: false });
attachPick.enemies.push({ id: 'a2', name: '敌人乙', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: apAt, engaged: true, exhausted: false });
const attachDef = Object.assign({}, P.cards['11026'], { cost: 0 });
E.registerContent({ cards: { 11026: attachDef } });
attachPick.players[0].hand = ['11026'];
attachPick.players[0].resources = 5;
const attachTargets = E.getEventTargets(attachPick, attachPick.players[0], '11026');
ok('目标弹层：附属事件同样列出可选敌人', attachTargets && attachTargets.kind === 'enemy' && attachTargets.options.length === 2, attachTargets && attachTargets.options.map((o) => o.id).join(','));
E.act(attachPick, { type: 'play', index: 0, target: 'a2' }, attachPick.players[0].id, () => 0.2);
ok('附属事件：附属到弹层选中的敌人', attachPick.attachments && attachPick.attachments[0].targetId === 'a2', JSON.stringify(attachPick.attachments));

const release = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
release.enemies.push({ id: 'r1', name: '被附属敌人', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: release.players[0].location, engaged: true, exhausted: false });
release.attachments = [{ cardId: '60165', name: '拘留', targetType: 'enemy', targetId: 'r1', ownerId: release.players[0].id }];
E.helpers.damageEnemy(release, release.enemies[0], 99);
ok('附属能力钩子：敌人离场时附属卡进入弃牌堆', release.attachments.length === 0 && release.players[0].discard.indexOf('60165') >= 0, release.players[0].discard.join(','));

const readyState = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
const readyEnemy = { id: 'z1', name: '被拘留敌人', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: readyState.players[0].location, engaged: true, exhausted: true };
readyState.enemies.push(readyEnemy);
readyState.attachments = [{ cardId: '60165', name: '拘留', targetType: 'enemy', targetId: 'z1', ownerId: readyState.players[0].id }];
const readyReq = { enemy: readyEnemy, blocked: false };
E.runHooks('enemyWouldReady', readyState, readyReq);
ok('附属能力钩子：拘留阻止敌人重整', readyReq.blocked === true, JSON.stringify(readyReq));
E.runHooks('roundEnd', readyState, {});
ok('附属能力钩子：非类人敌人轮末弃掉拘留', readyState.attachments.length === 0 && readyState.players[0].discard.indexOf('60165') >= 0, readyState.players[0].discard.join(','));

const cuffs = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
const cAt = cuffs.players[0].location;
cuffs.enemies.push({ id: 'c1', name: '敌人丙', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: cAt, engaged: true, exhausted: false });
cuffs.enemies.push({ id: 'c2', name: '敌人丁', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: cAt, engaged: true, exhausted: false });
E.registerContent({ cards: { 60165: Object.assign({}, P.cards['60165'], { cost: 0 }) } });
cuffs.players[0].hand = ['60165'];
cuffs.players[0].resources = 5;
E.act(cuffs, { type: 'play', index: 0, target: 'c2' }, cuffs.players[0].id, () => 0.2);
ok('附属事件：自动躲避与附属都落在选中敌人', cuffs.enemies.find((e) => e.id === 'c2').exhausted === true && cuffs.enemies.find((e) => e.id === 'c1').exhausted === false && cuffs.attachments[0].targetId === 'c2', cuffs.enemies.map((e) => e.id + ':' + e.exhausted).join(',') + ' / ' + JSON.stringify(cuffs.attachments));

const wound = E.createInitial([], () => 0.2, { investigators: ['detective'] });
wound.enemies.push({ id: 'w1', name: '深度伤痛敌人', health: 4, maxHealth: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: wound.players[0].location, engaged: true, exhausted: false });
wound.attachments = [{ cardId: '09027', name: '深度伤痛', targetType: 'enemy', targetId: 'w1', ownerId: wound.players[0].id }];
E.act(wound, { type: 'endTurn' }, wound.players[0].id, () => 0.2);
ok('附属能力钩子：深度伤痛轮末只结算一次', wound.enemies[0].health === 3, wound.enemies[0].health);

const cuffRound = E.createInitial([], () => 0.2, { investigators: ['detective'] });
cuffRound.enemies.push({ id: 'cr1', name: '类人被拘留者', traits: '类人', health: 4, maxHealth: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: cuffRound.players[0].location, engaged: true, exhausted: true });
cuffRound.attachments = [{ cardId: '60165', name: '拘留', targetType: 'enemy', targetId: 'cr1', ownerId: cuffRound.players[0].id }];
E.act(cuffRound, { type: 'endTurn' }, cuffRound.players[0].id, () => 0.2);
ok('附属能力钩子：补给阶段也不重整', cuffRound.enemies[0].exhausted === true && cuffRound.attachments.length === 1, cuffRound.enemies[0].exhausted + ' / ' + JSON.stringify(cuffRound.attachments));

const mark = E.createInitial([], () => 0.2, { investigators: ['detective'] });
mark.players[0].stats.combat = 4;
mark.players[0].actions = 2;
mark.chaos = ['-1'];
mark.enemies.push({ id: 'mk1', name: '被标记敌人', health: 4, maxHealth: 4, fight: 4, evade: 2, damage: 1, horror: 1, location: mark.players[0].location, engaged: true, exhausted: false });
mark.attachments = [{ cardId: '11026', name: '猎手的标记', targetType: 'enemy', targetId: 'mk1', ownerId: mark.players[0].id }];
E.act(mark, { type: 'fight', enemy: 'mk1' }, mark.players[0].id, () => 0.2);
ok('附属能力钩子：猎手的标记给攻击 +1 战力', mark.enemies[0].health === 3, mark.enemies[0].health);

const snare = E.createInitial([], () => 0.2, { investigators: ['detective'] });
snare.players[0].stats.combat = 4;
snare.players[0].actions = 2;
snare.chaos = ['-1'];
snare.enemies.push({ id: 'sn1', name: '踩中陷阱敌人', health: 4, maxHealth: 4, fight: 4, evade: 4, damage: 1, horror: 1, location: snare.players[0].location, engaged: true, exhausted: false });
snare.attachments = [{ cardId: '09100', name: '简易陷阱', targetType: 'location', targetId: snare.players[0].location, ownerId: snare.players[0].id }];
E.act(snare, { type: 'fight', enemy: 'sn1' }, snare.players[0].id, () => 0.2);
ok('附属能力钩子：简易陷阱给非精英敌人 -1 战力', snare.enemies[0].health === 3, snare.enemies[0].health);

const barrier = E.createInitial([], () => 0.2, { investigators: ['detective'] });
barrier.attachments = [{ cardId: '50004', name: '屏障', targetType: 'location', targetId: 'hallway', ownerId: barrier.players[0].id }];
barrier.enemies.push({ id: 'bar1', name: '屏障测试敌人', health: 4, maxHealth: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: barrier.players[0].location, engaged: false, exhausted: false });
const moved = E.helpers.enterEnemyLocation(barrier, barrier.enemies[0], 'hallway');
ok('附属能力钩子：屏障阻止非精英敌人进入', moved === false && barrier.enemies[0].location === barrier.players[0].location, moved + ' / ' + barrier.enemies[0].location);
const barrierSpawn = E.createInitial([], () => 0.2, { investigators: ['detective'] });
barrierSpawn.attachments = [{ cardId: '50004', name: '屏障', targetType: 'location', targetId: barrierSpawn.players[0].location, ownerId: barrierSpawn.players[0].id }];
const redirected = E.helpers.spawnEnemy(barrierSpawn, 'ghoul', barrierSpawn.players[0].location);
ok('附属能力钩子：屏障把生成改到连接地点', redirected && redirected.location !== barrierSpawn.players[0].location, redirected && redirected.location);

const ambush = E.createInitial([], () => 0.2, { investigators: ['detective'] });
ambush.locations.hallway.revealed = true;
ambush.attachments = [{ cardId: '03148', name: '埋伏', targetType: 'location', targetId: 'hallway', ownerId: ambush.players[0].id }];
const ambushed = E.helpers.spawnEnemy(ambush, 'ghoul', 'hallway');
ok('附属能力钩子：埋伏对生成敌人造成 2 伤害并弃置', ambushed && ambushed.health <= 1 && ambush.attachments.length === 0, ambushed && ambushed.health);

const bomb = E.createInitial([], () => 0.2, { investigators: ['detective'] });
bomb.locations.hallway.revealed = true;
bomb.enemies.push({ id: 'b1', name: '炸弹测试敌人', health: 4, maxHealth: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: 'hallway', engaged: false, exhausted: false });
bomb.attachments = [{ cardId: '60581', name: '简易炸弹', targetType: 'location', targetId: 'hallway', ownerId: bomb.players[0].id }];
E.helpers.moveInvestigator(bomb, bomb.players[0], 'hallway');
ok('附属能力钩子：简易炸弹对进入者与敌人各 3 点', bomb.enemies[0].health === 1 && bomb.players[0].damage === 3 && bomb.players[0].horror === 3 && bomb.attachments.length === 0, bomb.enemies[0].health + '/' + bomb.players[0].damage + '/' + bomb.players[0].horror);

const reprieve = E.createInitial([], () => 0.2, { investigators: ['detective'] });
reprieve.attachments = [{ cardId: '05021', name: '劫数延后', targetType: 'investigator', targetId: reprieve.players[0].id, ownerId: reprieve.players[0].id }];
const hitEvent = {};
E.helpers.takeDamage(reprieve, reprieve.players[0], 2, { event: hitEvent });
E.helpers.takeHorror(reprieve, reprieve.players[0], 2, { event: hitEvent });
ok('附属能力钩子：劫数延后取消同一事件的伤害与恐惧', reprieve.players[0].damage === 0 && reprieve.players[0].horror === 0 && reprieve.attachments.length === 0, reprieve.players[0].damage + '/' + reprieve.players[0].horror);

const twin = E.createInitial([], () => 0.2, { investigators: ['detective'] });
twin.locations.hallway.revealed = true;
twin.attachments = [{ cardId: '11058', name: '二重身', targetType: 'location', targetId: 'hallway', ownerId: twin.players[0].id }];
twin.enemies.push({ id: 'tw1', name: '二重身敌人', health: 4, maxHealth: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: twin.players[0].location, engaged: false, exhausted: false });
E.helpers.enterEnemyLocation(twin, twin.enemies[0], 'hallway');
ok('附属能力钩子：二重身返回手牌并自动躲避', twin.attachments.length === 0 && twin.players[0].hand.indexOf('11058') >= 0 && twin.enemies[0].exhausted, twin.players[0].hand.join(',') + ' / ' + twin.enemies[0].exhausted);

const snareTrap = E.createInitial([], () => 0.2, { investigators: ['detective'] });
snareTrap.locations.hallway.revealed = true;
snareTrap.attachments = [{ cardId: '03199', name: '诱捕陷阱', targetType: 'location', targetId: 'hallway', ownerId: snareTrap.players[0].id }];
snareTrap.enemies.push({ id: 'st1', name: '诱捕目标', health: 4, maxHealth: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: snareTrap.players[0].location, engaged: true, exhausted: false });
E.helpers.enterEnemyLocation(snareTrap, snareTrap.enemies[0], 'hallway');
ok('附属能力钩子：诱捕陷阱横置并改附到敌人', snareTrap.enemies[0].exhausted && snareTrap.attachments[0].targetType === 'enemy' && snareTrap.attachments[0].targetId === 'st1', JSON.stringify(snareTrap.attachments) + ' / ' + snareTrap.enemies[0].exhausted);

const watch = E.createInitial([], () => 0.2, { investigators: ['detective'] });
watch.locations.hallway.revealed = true;
watch.locations.hallway.clues = 1;
watch.attachments = [{ cardId: '07157', name: '密切监视', targetType: 'location', targetId: 'hallway', ownerId: watch.players[0].id }];
watch.enemies.push({ id: 'wt1', name: '监视目标', health: 4, maxHealth: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: watch.players[0].location, engaged: false, exhausted: false });
E.helpers.enterEnemyLocation(watch, watch.enemies[0], 'hallway');
ok('附属能力钩子：密切监视自动躲避、发现线索并延迟重整', watch.attachments.length === 0 && watch.enemies[0].exhausted && watch.enemies[0].noReadyRound === 2 && watch.players[0].clues === 1, watch.players[0].clues + ' / ' + watch.enemies[0].noReadyRound);

const hideout = E.createInitial([], () => 0.2, { investigators: ['detective'] });
hideout.locations.hallway.revealed = true;
hideout.attachments = [{ cardId: '03038', name: '藏身地点', targetType: 'location', targetId: 'hallway', ownerId: hideout.players[0].id }];
const hidden = E.helpers.spawnEnemy(hideout, 'ghoul', 'hallway');
ok('附属能力钩子：藏身地点让非精英敌人获得冷漠', hidden && hidden.aloof === true, hidden && hidden.aloof);

const rope = E.createInitial([], () => 0.2, { investigators: ['detective'] });
rope.locations.hallway.revealed = true;
rope.attachments = [{ cardId: '60578', name: '绳索陷阱', targetType: 'location', targetId: 'hallway', ownerId: rope.players[0].id }];
rope.enemies.push({ id: 'rp1', name: '绳索目标', health: 4, maxHealth: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: rope.players[0].location, engaged: false, exhausted: false });
E.helpers.enterEnemyLocation(rope, rope.enemies[0], 'hallway');
ok('附属能力钩子：绳索陷阱造成 1 伤害并弃置', rope.enemies[0].health === 3 && rope.attachments.length === 0, rope.enemies[0].health);

const filterState = E.createInitial([], () => 0.2, { investigators: ['detective'] });
filterState.players[0].assets = ['11022', '10041'];
filterState.players[0].assetInstances = [{ id: '11022', exhausted: false, uses: 0, usesMax: 0 }, { id: '10041', exhausted: false, uses: 0, usesMax: 0 }];
const gunTargets = E.getEventTargets(filterState, filterState.players[0], '60172');
ok('附属目标：加长枪管只列出枪械支援', gunTargets && gunTargets.options.length === 1 && gunTargets.options[0].id === '11022', gunTargets && gunTargets.options.map((x) => x.id).join(','));

const barrel = E.createInitial([], () => 0.2, { investigators: ['detective'] });
barrel.enemies.push({ id: 'be1', name: '枪械测试敌人', health: 4, maxHealth: 4, fight: 3, evade: 2, damage: 1, horror: 1, location: barrel.players[0].location, engaged: true, exhausted: false });
barrel.attachments = [{ cardId: '60172', name: '加长枪管', targetType: 'asset', targetId: '11022', ownerId: barrel.players[0].id }];
barrel.currentAssetId = '11022';
const barrelCtx = { enemy: barrel.enemies[0], inv: barrel.players[0], bonus: 0, damage: 0 };
E.runHooks('attackModifiers', barrel, barrelCtx);
ok('附属能力：加长枪管用所附枪械攻击 +1', barrelCtx.bonus === 1, barrelCtx.bonus);

const enchant = E.createInitial([], () => 0.2, { investigators: ['detective'] });
enchant.players[0].stats.will = 3;
enchant.enemies.push({ id: 'en1', name: '附魔测试敌人', health: 4, maxHealth: 4, fight: 3, evade: 2, damage: 1, horror: 1, location: enchant.players[0].location, engaged: true, exhausted: false });
enchant.attachments = [{ cardId: '07261', name: '附魔武器', targetType: 'asset', targetId: '11022', ownerId: enchant.players[0].id }];
enchant.currentAssetId = '11022';
const enchantCtx = { enemy: enchant.enemies[0], inv: enchant.players[0], bonus: 0, damage: 0 };
E.runHooks('attackModifiers', enchant, enchantCtx);
ok('附属能力：附魔武器加意志并 +1 伤害', enchantCtx.bonus === 3 && enchantCtx.damage === 1, enchantCtx.bonus + '/' + enchantCtx.damage);

const ally = E.createInitial([], () => 0.2, { investigators: ['detective'] });
ally.players[0].assets = ['10041'];
ally.players[0].assetInstances = [{ id: '10041', exhausted: false, uses: 0, usesMax: 0 }];
ally.players[0].soakAssets = [{ id: '10041', name: '博士', health: 1, healthMax: 1, sanity: 2, sanityMax: 2 }];
const allyAtt = { cardId: '04019', name: '肝胆相照', targetType: 'asset', targetId: '10041', ownerId: ally.players[0].id };
E.applyAttachment(ally, allyAtt, P.cards['04019']);
ok('附属能力：肝胆相照给盟友 +1/+1 承伤', ally.players[0].soakAssets[0].health === 2 && ally.players[0].soakAssets[0].sanity === 3, ally.players[0].soakAssets[0].health + '/' + ally.players[0].soakAssets[0].sanity);
E.revertAttachment(ally, allyAtt);
ok('附属能力：肝胆相照离场后承伤回退', ally.players[0].soakAssets[0].health === 1 && ally.players[0].soakAssets[0].sanity === 2, ally.players[0].soakAssets[0].health + '/' + ally.players[0].soakAssets[0].sanity);

const patch = E.createInitial([], () => 0.2, { investigators: ['detective'] });
patch.players[0].assets = ['11022'];
patch.players[0].assetInstances = [{ id: '11022', exhausted: false, uses: 0, usesMax: 0 }];
E.applyAttachment(patch, { cardId: '10028', name: '修修补补', targetType: 'asset', targetId: '11022', ownerId: patch.players[0].id }, P.cards['10028']);
ok('附属能力：修修补补减少 1 个手部槽位', patch.players[0].assetInstances[0].slotReduced === 1, patch.players[0].assetInstances[0].slotReduced);

const noGate = E.createInitial([], () => 0.2, { investigators: ['detective'] });
noGate.locations.parlor.revealed = true;
const noGateMove = E.act(noGate, { type: 'move', to: 'parlor' }, noGate.players[0].id, () => 0.2);
ok('附属能力：没有开启大门时不能跨地点移动', noGateMove.ok === false, noGateMove.msg);
const gate = E.createInitial([], () => 0.2, { investigators: ['detective'] });
gate.locations.parlor.revealed = true;
gate.attachments = [
  { cardId: '06029', name: '开启大门', targetType: 'location', targetId: 'study', ownerId: gate.players[0].id },
  { cardId: '06029', name: '开启大门', targetType: 'location', targetId: 'parlor', ownerId: gate.players[0].id }
];
const gateMove = E.act(gate, { type: 'move', to: 'parlor' }, gate.players[0].id, () => 0.2);
ok('附属能力：两处开启大门之间可移动', gateMove.ok !== false && gate.players[0].location === 'parlor', gate.players[0].location);

const lure = play('10010');
ok('附属能力：哄骗只附属，不自动躲避', lure.s.attachments && lure.s.attachments.length === 1 && lure.s.attachments[0].targetType === 'enemy' && !lure.s.enemies[0].exhausted, JSON.stringify(lure.s.attachments) + ' / ' + lure.s.enemies[0].exhausted);

const precise = E.createInitial([], () => 0.2, { investigators: ['detective'] });
E.registerContent({ cards: { testTool: { id: 'testTool', name: '测试工具', type: 'asset', slot: 'Hand', cost: 0, actionEffect: 'testToolAction' } } });
E.registerAssetEffect('testToolAction', function () {});
precise.players[0].assets = ['testTool'];
precise.players[0].assetInstances = [{ id: 'testTool', exhausted: false, uses: 0, usesMax: 0 }];
precise.players[0].actions = 2;
precise.attachments = [{ cardId: '10054', name: '精准调配', targetType: 'asset', targetId: 'testTool', ownerId: precise.players[0].id }];
E.act(precise, { type: 'useAsset', index: 0 }, precise.players[0].id, () => 0.2);
ok('附属能力：精准调配重整所附支援并自身横置', precise.players[0].assetInstances[0].exhausted === false && precise.attachments[0].exhausted === true, precise.players[0].assetInstances[0].exhausted + '/' + precise.attachments[0].exhausted);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);











































































