/* P2 第十九批：殚精竭虑（目标调查员搜索牌库顶并选一张） */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-card-effects.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const P = global.window.ArkhamCardsPack;
ok('第十九批 03026/03307 已精确化', ['03026', '03307'].every((x) => P.cards[x].officialScript && P.cards[x].officialScript.partial === false));
ok('第十九批 06205 已精确化', P.cards['06205'].officialScript && P.cards['06205'].officialScript.partial === false);
ok('第十九批 07155 已精确化', P.cards['07155'].officialScript && P.cards['07155'].officialScript.partial === false);
ok('第十九批 10099 已精确化', P.cards['10099'].officialScript && P.cards['10099'].officialScript.partial === false);
ok('第十九批 05229 已精确化', P.cards['05229'].officialScript && P.cards['05229'].officialScript.partial === false);
ok('第十九批 07301 已精确化', P.cards['07301'].officialScript && P.cards['07301'].officialScript.partial === false);
ok('第十九批 05110 已精确化', P.cards['05110'].officialScript && P.cards['05110'].officialScript.partial === false);
ok('第十九批 10115 已精确化', P.cards['10115'].officialScript && P.cards['10115'].officialScript.partial === false);

function setup(cardId) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective', 'scholar'] });
  s.chaos = ['+1'];
  const p = s.players[0];
  p.resources = 10;
  p.actions = 10;
  p.hand.push(cardId);
  s.playTarget = s.players[1].id;
  s.players[1].hand = [];
  s.players[1].deck = ['01020', '01021', '01022', '01023', '01024', '01025', '01026', '01027', '01028', '01029'];
  return { s, p };
}
{
  const { s, p } = setup('03026');
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('殚精竭虑：弹出牌库顶 6 张选择', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 6, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
}
{
  const { s, p } = setup('03307');
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('殚精竭虑二：弹出牌库顶 9 张选择', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 9, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  const targetDeck = s.players[1].deck;
  const picks = targetDeck.slice(-9);
  const pickCard = picks[3];
  E.act(s, { type: 'choose', choice: 'st:3' }, p.id, () => 0.2);
  ok('殚精竭虑二：选中的牌进入目标手牌', s.players[1].hand.includes(pickCard), pickCard);
  ok('殚精竭虑二：未选中的牌留在牌库', targetDeck.filter((x) => x !== pickCard).length === 9 && !targetDeck.includes(pickCard), targetDeck.length);
}
{
  const { s, p } = setup('06202');
  p.deck = ['01020', '11066', '11067', '01021'];
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('命令真言：只列出牌库中的法术卡', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'sd:1' }, p.id, () => 0.2);
  ok('命令真言：指定的法术卡进入手牌', p.hand.includes('11067') && !p.deck.includes('11067'), p.hand.join(','));
}
{
  const { s, p } = setup('08061');
  p.assets = ['11066', '11067'];
  p.damage = 2;
  p.horror = 2;
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('冥想放空：按法术槽位逐步选择', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.text));
  E.act(s, { type: 'choose', choice: 'damage' }, p.id, () => 0.2);
  ok('冥想放空：第一点治愈伤害并继续选择', p.damage === 1 && s.pendingChoice && s.pendingChoice.data.remaining === 1, p.damage + '/' + (s.pendingChoice && s.pendingChoice.data.remaining));
  E.act(s, { type: 'choose', choice: 'horror' }, p.id, () => 0.2);
  ok('冥想放空：第二点治愈恐惧并结束', p.horror === 1 && !s.pendingChoice, p.horror);
}
{
  const { s, p } = setup('60429');
  p.assetInstances = [{ id: '11066', name: '沉睡者的吐息', uses: 0, usesMax: 5 }];
  p.assets = ['11066'];
  s.chaos = ['skull'];
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('重新充能：单一法术自动充能', r.ok !== false && p.assetInstances[0].uses === 1, p.assetInstances[0].uses);
  ok('重新充能：符号标记只增加 1 充能', p.assetInstances[0].uses === 1, p.assetInstances[0].uses);
}
{
  const { s, p } = setup('03197');
  p.assetInstances = [{ id: '11066', name: '沉睡者的吐息', uses: 0, usesMax: 5 }];
  p.assets = ['11066'];
  s.chaos = ['+1'];
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('重新充能二：非符号标记增加 3 充能', r.ok !== false && p.assetInstances[0].uses === 3, p.assetInstances[0].uses);
}
{
  const { s, p } = setup('07263');
  p.resources = 7;
  s.chaos = ['curse', 'curse', 'curse', '+1'];
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('幽暗之眼：每个诅咒标记减 1 费', r.ok !== false && p.resources === 0, p.resources);
  const boost = (s.effects || []).filter((e) => e.kind === 'testBonus' && e.stat === 'all' && e.scope === 'round');
  ok('幽暗之眼：本轮全技能 +3', boost.length === 1 && boost[0].value === 3, JSON.stringify(boost));
}
{
  const { s, p } = setup('60415');
  s.encounter = { deck: ['e1', 'e2', 'e3', 'e4', 'e5'], discard: [] };
  s.chaos = ['skull'];
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('平行命运：符号标记把遭遇牌库顶 4 张混洗回去', r.ok !== false && s.encounter.deck.length === 5 && s.flags.lastPeekEncounterShuffled === true, s.encounter.deck.join(','));
}
{
  const { s, p } = setup('60415');
  s.encounter = { deck: ['e1', 'e2', 'e3', 'e4', 'e5'], discard: [] };
  s.chaos = ['+1'];
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('平行命运：非符号标记保持原序', r.ok !== false && s.encounter.deck.join(',') === 'e1,e2,e3,e4,e5' && s.flags.lastPeekEncounterShuffled === false, s.encounter.deck.join(','));
}
{
  const { s, p } = setup('03034');
  s.locations.hallway.revealed = true;
  s.locations.attic.revealed = true;
  s.chaos = ['+1'];
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('星界旅行：选择已揭示地点', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'loc:hallway' }, p.id, () => 0.2);
  ok('星界旅行：非符号标记直接移动', p.location === 'hallway' && p.damage === 0, p.location + '/' + p.damage);
}
{
  const { s, p } = setup('03034');
  s.locations.hallway.revealed = true;
  s.chaos = ['skull'];
  p.assetInstances = [{ id: '01020', name: '大砍刀', traits: '道具' }];
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  E.act(s, { type: 'choose', choice: 'loc:hallway' }, p.id, () => 0.2);
  ok('星界旅行：符号标记要求弃道具', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 1, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'sa:0' }, p.id, () => 0.2);
  ok('星界旅行：弃掉所选道具', p.assetInstances.length === 0 && s.discard.includes('01020'), s.discard.join(','));
}
{
  const { s, p } = setup('10045');
  s.chaos = ['+1'];
  p.assetInstances = [{ id: '10044', name: '饥饿霉菌', growth: 0 }];
  p.assets = ['10044'];
  const clues0 = s.locations.study.clues;
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  const asset = p.assetInstances[0];
  ok('诡异疯长：调查成功放置生长并放在一边', r.ok !== false && (s.setAsideCards || []).includes('10045') && asset.growth > 0, (s.setAsideCards || []).join(',') + '/' + asset.growth);
  ok('诡异疯长：调查成功仍发现线索', s.locations.study.clues === clues0 - 1 || p.clues > 0, s.locations.study.clues + '/' + p.clues);
}
{
  const { s, p } = setup('10045');
  s.chaos = ['-4'];
  p.assetInstances = [{ id: '10044', name: '饥饿霉菌', growth: 0 }];
  p.assets = ['10044'];
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('诡异疯长：调查失败返回手牌', r.ok !== false && p.hand.includes('10045') && !(s.setAsideCards || []).includes('10045'), p.hand.join(','));
}
{
  const { s, p } = setup('06205');
  p.hand = ['06205', '01021'];
  p.assetInstances = [{ id: '01020', name: '大砍刀' }];
  p.assets = ['01020'];
  p.deck = ['01020', '01022'];
  const r = E.act(s, { type: 'play', index: 0 }, p.id, () => 0.2);
  ok('清醒梦：选择场上或手牌中的一张卡', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'src:0' }, p.id, () => 0.2);
  ok('清醒梦：从牌库找出同名卡加入手牌', p.hand.filter((x) => x === '01020').length === 1 && !p.deck.includes('01020'), p.hand.join(','));
}
{
  const { s, p } = setup('07155');
  s.chaos = ['curse', 'curse', 'curse', 'curse', 'curse', 'curse', 'auto'];
  s.enemies = [{ id: 'cg1', name: '深渊监视者', health: 10, fight: 3, evade: 3, damage: 2, horror: 2, location: p.location, engaged: true }];
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('沃科施的凝视：每个诅咒标记加 1 伤害', r.ok !== false && s.enemies[0].health === 2, s.enemies[0] && s.enemies[0].health);
}
{
  const { s, p } = setup('10099');
  p.assetInstances = [{ id: '11066', name: '沉睡者的吐息', uses: 1, usesMax: 4 }];
  p.assets = ['11066'];
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('呼唤彼端：额外费用加入 3 个诅咒', r.ok !== false && s.chaos.filter((x) => x === 'curse').length === 3, s.chaos.join(','));
  ok('呼唤彼端：补满所选支援的使用', p.assetInstances[0].uses === 4, p.assetInstances[0].uses);
  ok('呼唤彼端：补满后可立即行动', p.actions === 11, p.actions);
}
{
  const { s, p } = setup('05229');
  p.assetInstances = [{ id: '11022', name: '雷明顿1858型手枪', traits: ['道具', '武器', '枪械'], ammo: 2 }];
  p.assets = ['11022'];
  s.enemies = [
    { id: 'e1', name: '混混', health: 3, fight: 2, evade: 2, damage: 1, horror: 1, location: p.location, engaged: true },
    { id: 'e2', name: '老大', health: 6, fight: 4, evade: 3, damage: 2, horror: 2, location: p.location, engaged: true, elite: true },
  ];
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('鸣枪示警：选择连接地点', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 1, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'wsl:hallway' }, p.id, () => 0.2);
  ok('鸣枪示警：只移动非精英敌人并消耗子弹', s.enemies[0].location === 'hallway' && s.enemies[1].location === p.location && p.assetInstances[0].ammo === 1, s.enemies[0].location + '/' + s.enemies[1].location + '/' + p.assetInstances[0].ammo);
}
{
  const { s, p } = setup('07301');
  s.chaos = ['bless', 'bless', 'bless', 'bless', 'bless', 'bless', 'bless', 'bless', 'bless', 'bless', '+1'];
  s.agenda.doom = 2;
  s.enemies = [{ id: 'd1', name: '邪教徒', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: p.location, engaged: true, doom: 1 }];
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('圣洁：额外费用返还 10 个祝福', r.ok !== false && s.chaos.filter((x) => x === 'bless').length === 0, s.chaos.join(','));
  ok('圣洁：列出所有带毁灭的卡牌', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'dm:enemy:d1' }, p.id, () => 0.2);
  ok('圣洁：移除所选敌人的毁灭', s.enemies[0].doom === 0 && s.agenda.doom === 2, s.enemies[0].doom + '/' + s.agenda.doom);
}
{
  const { s, p } = setup('05110');
  s.flags.lastClueLocation = p.location;
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('水落石出：按隐藏值分配资源', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 2, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'lcr:detective' }, p.id, () => 0.2);
  E.act(s, { type: 'choose', choice: 'lcr:detective' }, p.id, () => 0.2);
  ok('水落石出：两次选择给同一调查员 2 资源', s.players[0].resources === 12 && s.players[1].resources === 5, s.players[0].resources + '/' + s.players[1].resources);
}
{
  const { s, p } = setup('10115');
  p.damage = 2;
  p.horror = 1;
  p.soakAssets = [{ id: '11022', name: '雷明顿1858型手枪', health: 1, healthMax: 1, sanity: 0, sanityMax: 0 }];
  p.assetInstances = [{ id: '11022', name: '雷明顿1858型手枪', exhausted: false }];
  const handBefore = p.hand.length;
  const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
  ok('阴差阳错：列出可承接的支援', r.ok !== false && s.pendingChoice && s.pendingChoice.options.length === 1, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'xa:detective:0' }, p.id, () => 0.2);
  ok('阴差阳错：选择伤害或恐惧', s.pendingChoice && s.pendingChoice.options.length === 1, JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'damage' }, p.id, () => 0.2);
  ok('阴差阳错：支援被击败后抽 1 张', p.soakAssets.length === 0 && p.damage === 1 && p.hand.length === handBefore, p.damage + '/' + p.hand.length);
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);





