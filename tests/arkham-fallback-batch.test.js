/* fallback 批次迁移：通用动作原语与代表性卡牌 */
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
const E = window.ArkhamEngine;
const P = window.ArkhamCardsPack;

function fresh(ids) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ids || ['detective'] });
  s.players.forEach((p) => { p.resources = 10; p.actions = 3; });
  return s;
}
function put(s, id, target) {
  const inv = s.players[0];
  E.registerContent({ cards: { [id]: Object.assign({}, P.cards[id], { cost: 0 }) } });
  inv.hand.push(id);
  return E.act(s, { type: 'play', index: inv.hand.indexOf(id), target: target }, inv.id, () => 0.2);
}
function enemy(s, id, extra) {
  const inv = s.players[0];
  const e = Object.assign({
    id: id, name: id, health: 4, maxHealth: 4, fight: 2, evade: 2, damage: 1, horror: 2,
    location: inv.location, engaged: true, engagedWith: [inv.id], exhausted: false
  }, extra || {});
  s.enemies.push(e);
  return e;
}

ok('批次迁移：fallback 清零', P.cardEffectAudit.fallback === 0, P.cardEffectAudit.compiled + '/' + P.cardEffectAudit.fallback);
ok('批次迁移：035 张新增脚本', ['01026', '02017', '02019', '03196', '03273', '07230', '50002'].every((id) => P.cards[id].officialScript && !P.cards[id].officialScript.manual));

const bullet = fresh();
E.enterAssetInPlay(bullet, bullet.players[0], '11022', { source: 'collection', free: true });
const gun = bullet.players[0].assetInstances.find((x) => x.id === '11022');
const bulletBefore = gun.uses;
put(bullet, '01026', '11022');
ok('01026 多余的弹药：枪械 +3 子弹', gun.uses === bulletBefore + 3, bulletBefore + '->' + gun.uses);

const reload = fresh();
E.enterAssetInPlay(reload, reload.players[0], '11022', { source: 'collection', free: true });
const gun2 = reload.players[0].assetInstances.find((x) => x.id === '11022');
const reloadBefore = gun2.uses;
put(reload, '60175', '11022');
ok('60175 重新装填：枪械 +5 子弹', gun2.uses === reloadBefore + 5, reloadBefore + '->' + gun2.uses);

const engage = fresh();
const e1 = enemy(engage, 'eng1');
const e2 = enemy(engage, 'eng2');
e1.engaged = false; e1.engagedWith = [];
e2.engaged = false; e2.engagedWith = [];
put(engage, '02017');
ok('02017 嘲讽：与所在地点所有敌人交战', e1.engaged && e2.engaged && e1.engagedWith.includes(engage.players[0].id), e1.engaged + '/' + e2.engaged);

const engageDraw = fresh();
enemy(engageDraw, 'ed1');
enemy(engageDraw, 'ed2');
const handBefore = engageDraw.players[0].hand.length;
put(engageDraw, '02019');
ok('02019 嘲讽：每交战一个敌人抽 1 张', engageDraw.players[0].hand.length === handBefore + 2, handBefore + '->' + engageDraw.players[0].hand.length);

const recycle = fresh();
const invR = recycle.players[0];
invR.discard = ['01029', '01031'];
invR.deck = ['01032', '01033', '01034'];
const recycleHand = recycle.players[0].hand.length;
put(recycle, '03196');
ok('03196 量子通量：弃牌堆洗回牌库并抽 1 张', invR.discard.length === 0 && invR.deck.length === 4 && invR.hand.length === recycleHand + 1 && recycle.gameRemoved.includes('03196'), 'deck=' + invR.deck.length + ' hand=' + invR.hand.length + ' removed=' + recycle.gameRemoved.length);

const moth = fresh();
const locM = E.helpers.locationOf(moth, moth.players[0]);
locM.clues = 2;
put(moth, '01064');
ok('01064 飞蛾扑火：抽遭遇并发现 2 线索', moth.players[0].clues === 2, moth.players[0].clues);

const lastStand = fresh();
enemy(lastStand, 'ls1');
enemy(lastStand, 'ls2', { elite: true, traits: '精英' });
put(lastStand, '03189');
ok('03189 同归于尽：击败所有交战中的非精英敌人', lastStand.enemies[0].health <= 0 && lastStand.enemies[1].health > 0, lastStand.enemies.map((e) => e.health).join(','));

const recover = fresh();
const invC = recover.players[0];
invC.discard = ['10029', '10031', '10118', '01032'];
put(recover, '03273');
ok('03273 求生高手：返回 3 张天性技能', invC.hand.filter((id) => ['10029', '10031', '10118'].includes(id)).length === 3 && invC.discard.filter((id) => id === '01032').length === 1, invC.hand.join(','));

const purge = fresh();
purge.chaos = ['bless', 'bless', 'curse', 'curse', 'curse', '+1'];
const invP = purge.players[0];
invP.resources = 0;
put(purge, '07230');
ok('07230 恢复和谐：按祝福移除诅咒并换资源', purge.chaos.filter((t) => t === 'curse').length === 1 && invP.resources === 2, purge.chaos.join(',') + ' / ' + invP.resources);

const calm = fresh();
enemy(calm, 'calm1', { horror: 2, engaged: false, engagedWith: [] });
calm.players[0].horror = 4;
put(calm, '60265');
ok('60265 缓和：按敌人恐惧值治愈', calm.players[0].horror === 2, calm.players[0].horror);

const healTotal = fresh();
healTotal.players[0].damage = 4;
put(healTotal, '60464');
ok('60464 灌注生命：总计治愈 3 点伤害', healTotal.players[0].damage === 1, healTotal.players[0].damage);

const move = fresh();
const start = move.players[0].location;
put(move, '08047');
ok('08047 提前侦察：连续移动', move.players[0].location !== start, start + '->' + move.players[0].location);

const flee = fresh();
const invF = flee.players[0];
const ef = enemy(flee, 'flee1');
const safeId = Object.keys(flee.locations).find((id) => id !== invF.location);
if (safeId) flee.locations[safeId].revealed = true;
put(flee, '01050');
ok('01050 逃避隐藏：解除交战并移动到无敌人地点', (!safeId || invF.location === safeId) && !(ef.engagedWith || []).includes(invF.id), invF.location + ' / ' + ef.engaged);

const blast = fresh();
const invB = blast.players[0];
const eb = enemy(blast, 'blast1', { health: 6, maxHealth: 6 });
put(blast, '50002', invB.location);
ok('50002 炸药爆破：对地点敌人与调查员各 3 点', eb.health === 3 && invB.damage === 3, eb.health + ' / ' + invB.damage);

const assist = fresh(['detective', 'scholar']);
const a0 = assist.players[0];
const a1 = assist.players[1];
a1.location = a0.location;
const beforeA1 = a1.hand.length;
put(assist, '01043', a1.id);
ok('01043 隐秘的研究：选择调查员抽 3 张', a1.hand.length === beforeA1 + 3, beforeA1 + '->' + a1.hand.length);

const doom = fresh();
const doomBefore = doom.agenda.doom;
put(doom, '01013');
ok('01013 黑暗回忆：密谋 +1 毁灭', doom.agenda.doom === doomBefore + 1, doomBefore + '->' + doom.agenda.doom);

const clues = fresh();
clues.players[0].clues = 3;
const clueHand = clues.players[0].hand.length;
put(clues, '02008');
ok('02008 寻找真相：按线索抽 3 张', clues.players[0].hand.length === clueHand + 3, clueHand + '->' + clues.players[0].hand.length);

const picker = E.getEventTargets(assist, a0, '01043');
ok('目标弹层：调查员目标只列同地点调查员', picker && picker.kind === 'investigator' && picker.options.length === 2, picker && picker.kind + '/' + picker.options.length);

const areaTargets = E.getEventTargets(blast, invB, '50002');
ok('目标弹层：区域伤害列所在地点与连接地点', areaTargets && areaTargets.kind === 'location' && areaTargets.options.length >= 1, areaTargets && areaTargets.options.length);

console.log('\n  fallback-batch: ' + pass + ' passed, ' + fail + ' failed');
if (fail) process.exit(1);


