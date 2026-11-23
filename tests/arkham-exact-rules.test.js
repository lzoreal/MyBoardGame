/* 精确规则回归：早期近似逐项改为玩家交互 */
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
  s.players.forEach((p) => { p.resources = 40; p.actions = 3; });
  s.chaos = ['+1'];
  return s;
}
function addEnemy(s, hp, extra) {
  const inv = s.players[0];
  const e = Object.assign({ id: 'e' + (s.enemies.length + 1), name: '测试敌人', health: hp || 6, fight: 2, evade: 2, damage: 1, horror: 1, location: inv.location, engaged: true, exhausted: false }, extra || {});
  s.enemies.push(e);
  return e;
}
function put(s, id, target, pidx) {
  const inv = s.players[pidx || 0];
  const def = Object.assign({}, P.cards[id], { cost: 0 });
  const reg = {}; reg[id] = def; E.registerContent({ cards: reg });
  inv.hand.push(id);
  return E.act(s, { type: 'play', index: inv.hand.indexOf(id), target }, inv.id, () => 0.2);
}
function choose(s, key) {
  return E.act(s, { type: 'choose', choice: key }, s.pendingChoice.inv, () => 0.2);
}
function asset(inv, id, doom) {
  inv.assets.push(id);
  inv.assetInstances = inv.assetInstances || [];
  const inst = { id, doom: doom || 0, uses: 0, usesMax: 0 };
  inv.assetInstances.push(inst);
  return inst;
}

const bounty = fresh(['detective', 'scholar']);
bounty.players.forEach((p) => { p.resources = 0; });
bounty.flags = bounty.flags || {};
bounty.flags.lastDefeatedEnemy = { health: 6, name: '赏金目标' };
put(bounty, '60161');
ok('60161 打出后进入自由分配', bounty.pendingChoice && bounty.pendingChoice.data.cardId === '60161', bounty.pendingChoice && bounty.pendingChoice.data.cardName);
for (let i = 0; i < 3; i++) choose(bounty, 'give:detective');
for (let i = 0; i < 3; i++) choose(bounty, 'give:scholar');
ok('60161 六点赏金可自由分配', bounty.players[0].resources === 3 && bounty.players[1].resources === 3 && !bounty.pendingChoice, bounty.players[0].resources + '/' + bounty.players[1].resources);

const will = fresh();
const willInst = asset(will.players[0], 'flashlight', 0);
will.locations[will.players[0].location].clues = 1;
put(will, '12066');
ok('12066 先选择自己控制的卡牌', !!will.pendingChoice && will.pendingChoice.options.length > 0, will.pendingChoice && will.pendingChoice.options.length);
choose(will, 'asset:0');
ok('12066 毁灭放在所选卡牌并继续发现线索', willInst.doom === 1 && will.players[0].clues === 1, willInst.doom + '/' + will.players[0].clues);

const smug = fresh(['detective', 'scholar']);
const tool = asset(smug.players[1], 'flashlight', 0);
tool.uses = 2;
put(smug, '51005');
choose(smug, 'owner:scholar');
ok('51005 选择调查员后列出其支援', smug.pendingChoice && smug.pendingChoice.options.length === 1, smug.pendingChoice && smug.pendingChoice.options.length);
choose(smug, 'asset:scholar:0');
ok('51005 再选择子弹/补给效果', !!smug.pendingChoice && smug.pendingChoice.options.some((o) => o.key === 'double'), smug.pendingChoice && smug.pendingChoice.options.map((o) => o.key).join(','));
choose(smug, 'double');
ok('51005 翻倍所选支援的子弹/补给', tool.uses === 4, tool.uses);

const enc = fresh();
enc.encounter = { deck: [
  { key: 'rats', name: '鼠群', type: 'enemy' },
  { key: 't', name: '迷雾', type: 'treachery' },
  { key: 'ghoul', name: '食尸鬼', type: 'enemy' }
], discard: [] };
put(enc, '12051');
ok('12051 只列出非精英敌人候选', enc.pendingChoice && enc.pendingChoice.options.length === 2, enc.pendingChoice && enc.pendingChoice.options.map((o) => o.label).join('|'));
ok('12051 候选标签显示印刷生命', enc.pendingChoice && enc.pendingChoice.options.every((o) => !String(o.label).includes('?')), enc.pendingChoice && enc.pendingChoice.options.map((o) => o.label).join('|'));
choose(enc, 'enc:0');
ok('12051 选择后生成敌人并获得其印刷生命资源', enc.enemies.length === 1 && enc.players[0].resources >= 40 + 1, enc.enemies.length + '/' + enc.players[0].resources);

const feast = fresh();
feast.encounter = {
  deck: [{ key: 'ghost', name: '游魂', type: 'enemy' }],
  discard: [{ key: 'ghoul', name: '食尸鬼', type: 'enemy' }]
};
put(feast, '11053');
ok('11053 同时查找遭遇牌库与弃牌堆', feast.pendingChoice && feast.pendingChoice.options.length === 2, feast.pendingChoice && feast.pendingChoice.options.length);
choose(feast, 'enc:0');
ok('11053 选择敌人以横置状态生成并按其伤害+恐惧抽牌', feast.enemies.length === 1 && feast.enemies[0].exhausted && feast.players[0].hand.length >= 8, feast.enemies.length + '/' + (feast.enemies[0] && feast.enemies[0].exhausted) + '/' + feast.players[0].hand.length);

ok('01083 精英判定包含 traits', E.canPlayEvent(Object.assign(fresh(), {
  flags: { lastEvadedEnemy: { name: '测试', traits: '精英' } }
}), fresh().players[0], P.cards['01083']) === false, 'elite blocked');

const refresh = fresh();
refresh.players[0].deck = ['flashlight', 'knife', 'pistol', 'medkit', 'charm', 'dash', 'calm', 'insight'];
refresh.players[0].hand = ['knife', 'pistol', 'insight', 'medkit', 'weakness'];
put(refresh, '05318');
ok('05318 打出后逐张选择要洗回的手牌', refresh.pendingChoice && refresh.pendingChoice.options.some((o) => o.key === 'done'), refresh.pendingChoice && refresh.pendingChoice.options.length);
choose(refresh, 'shuffle:knife');
choose(refresh, 'done');
ok('05318 洗回任意数量后补至手牌上限', refresh.players[0].hand.length === 8 && (refresh.players[0].deck.includes('knife') || refresh.players[0].hand.includes('knife')), refresh.players[0].hand.length + '/' + (refresh.players[0].deck.includes('knife') || refresh.players[0].hand.includes('knife')));

const flurry = fresh();
const e1 = addEnemy(flurry, 5, { exhausted: true });
const e2 = addEnemy(flurry, 5, { exhausted: true });
put(flurry, '09078');
choose(flurry, 'res2');
ok('09078 第一个敌人选择资源后重新弹层', flurry.pendingChoice && !flurry.pendingChoice.options.some((o) => o.key === 'res2'), flurry.pendingChoice && flurry.pendingChoice.options.map((o) => o.key).join(','));
choose(flurry, 'dmg2');
ok('09078 每个敌人选择不同选项并生效', flurry.players[0].resources >= 42 && (e2.health < 5 || e1.health < 5), flurry.players[0].resources + '/' + e2.health);

const temp = fresh();
const et = addEnemy(temp, 6, { fight: 2, evade: 2 });
temp.players[0].discard = ['11092'];
temp.players[0].stats.combat = 20;
temp.players[0].deck = ['flashlight', 'knife'];
const beforeHand = temp.players[0].hand.length;
const rp = E.act(temp, { type: 'playDiscard', cardId: '11092', target: et.id }, temp.players[0].id, () => 0.2);
ok('11092 可从弃牌堆打出', rp.ok !== false && !temp.players[0].discard.includes('11092'), rp.ok);
ok('11092 从弃牌堆打出伤害 +1 并洗回抽 1', et.health <= 4 && temp.players[0].deck.includes('11092') && temp.players[0].hand.length >= beforeHand, et.health + '/' + temp.players[0].deck.includes('11092') + '/' + temp.players[0].hand.length);

const otherHand = fresh(['detective', 'scholar']);
otherHand.players[1].hand = ['flashlight', 'weakness'];
put(otherHand, '05319');
choose(otherHand, 'other:scholar');
ok('05319 查看另一位调查员手牌', otherHand.pendingChoice && otherHand.pendingChoice.options.some((o) => o.key.startsWith('card:')), otherHand.pendingChoice && otherHand.pendingChoice.options.map((o) => o.key).join(','));
choose(otherHand, 'card:scholar:0');
ok('05319 打出对方卡牌并双方各抽 1', otherHand.players[0].assets.includes('flashlight') && otherHand.players[0].hand.length >= 1 && otherHand.players[1].hand.length >= 1, otherHand.players[0].assets.join(',') + '/' + otherHand.players[0].hand.length);

const escape = fresh();
escape.locations[escape.players[0].location].revealed = true;
const safe = Object.keys(escape.locations).filter((id) => id !== escape.players[0].location)[0];
escape.locations[safe].revealed = true;
put(escape, '03310');
ok('03310 可选择安全地点', !!escape.pendingChoice && escape.pendingChoice.options.some((o) => o.key === 'loc:' + safe), escape.pendingChoice && escape.pendingChoice.options.map((o) => o.key).join(','));
choose(escape, 'loc:' + safe);
ok('03310 移动到所选地点并结束回合', escape.players[0].location === safe && escape.flags.endTurnAfter === true, escape.players[0].location + '/' + escape.flags.endTurnAfter);

const ally = fresh(['detective', 'scholar']);
ally.players[1].discard = ['ally'];
put(ally, '02270');
ok('02270 可选择任意玩家弃牌堆盟友', !!ally.pendingChoice && ally.pendingChoice.options.length === 1, ally.pendingChoice && ally.pendingChoice.options.length);
choose(ally, 'ally:0');
ok('02270 盟友入场并登记轮末弃掉', ally.players[0].assets.includes('ally') && (ally.tempAssetsRound || []).some((x) => x.id === 'ally' && x.discardAtRoundEnd), ally.players[0].assets.join(','));

const doom = fresh();
doom.attachments = [{ cardId: 'x', name: '被污染的卡', targetType: 'location', targetId: doom.players[0].location, ownerId: doom.players[0].id, doom: 2 }];
put(doom, '09093');
ok('09093 选择带毁灭的卡牌', !!doom.pendingChoice && doom.pendingChoice.options.length === 1, doom.pendingChoice && doom.pendingChoice.options.length);
choose(doom, 'doom:0');
ok('09093 只清除所选卡牌毁灭', doom.attachments[0].doom === 0 && doom.agenda.doom === 0, doom.attachments[0].doom + '/' + doom.agenda.doom);

const eliteDoom = fresh();
const eliteTarget = addEnemy(eliteDoom, 8, { id: 'elite-x', name: '精英敌人', traits: '精英', elite: true });
eliteTarget.doom = 2;
eliteDoom.attachments = [{ cardId: 'e-x', name: '精英附属', targetType: 'enemy', targetId: eliteTarget.id, ownerId: eliteDoom.players[0].id, doom: 2 }];
const normalDoomEnemy = addEnemy(eliteDoom, 4, { id: 'normal-x', name: '普通敌人' });
normalDoomEnemy.doom = 3;
put(eliteDoom, '09093');
ok('09093 排除精英敌人及其附属', !!eliteDoom.pendingChoice && eliteDoom.pendingChoice.options.length === 1, eliteDoom.pendingChoice && eliteDoom.pendingChoice.options.map((o) => o.label).join('|'));
choose(eliteDoom, 'doom:0');
ok('09093 可清除普通敌人身上的毁灭', normalDoomEnemy.doom === 0 && eliteDoom.attachments[0].doom === 2, normalDoomEnemy.doom + '/' + eliteDoom.attachments[0].doom);

const ownDoom = fresh();
const ownInst = asset(ownDoom.players[0], 'flashlight', 2);
ownDoom.agenda.doom = 2;
put(ownDoom, '02267');
choose(ownDoom, 'doom:0');
ok('02267 只清除自己卡牌毁灭，不动议程', ownInst.doom === 0 && ownDoom.agenda.doom === 2, ownInst.doom + '/' + ownDoom.agenda.doom);

const nonEliteEvade = fresh();
nonEliteEvade.flags = { lastEvadedEnemy: { name: '鼠群', traits: '怪物' } };
ok('01083 非精英躲避后可打出', E.canPlayEvent(nonEliteEvade, nonEliteEvade.players[0], P.cards['01083']) === true, 'nonelite allowed');

const temp4033 = fresh();
const e4033 = addEnemy(temp4033, 6, { fight: 2, evade: 2 });
temp4033.players[0].discard = ['04033'];
temp4033.players[0].stats.combat = 20;
E.act(temp4033, { type: 'playDiscard', cardId: '04033', target: e4033.id }, temp4033.players[0].id, () => 0.2);
ok('04033 从弃牌堆打出同样 +1 伤害并洗回', e4033.health <= 4 && temp4033.players[0].deck.includes('04033'), e4033.health + '/' + temp4033.players[0].deck.includes('04033'));

const ally2 = fresh(['detective', 'scholar']);
ally2.players[1].discard = ['ally'];
put(ally2, '03238');
ok('03238 可选择任意弃牌堆盟友', !!ally2.pendingChoice && ally2.pendingChoice.options.length === 1, ally2.pendingChoice && ally2.pendingChoice.options.length);
choose(ally2, 'ally:0');
ok('03238 盟友入场但不登记临时弃掉', ally2.players[0].assets.includes('ally') && !(ally2.tempAssetsRound || []).some((x) => x.id === 'ally'), ally2.players[0].assets.join(','));

E.runHooks('roundEnd', ally, {});
ok('02270 轮末弃掉临时盟友', ally.players[0].assets.includes('ally') === false && ally.players[0].discard.includes('ally'), ally.players[0].discard.join(','));

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
