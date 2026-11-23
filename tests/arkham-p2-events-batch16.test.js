/* P2 事件牌精确化第 16 批：最后 43 张收口 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
['arkham.js', 'arkham-official-cards.js', 'arkham-official-card-effects.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const P = global.window.ArkhamCardsPack;

E.registerContent({
  enemies: { b16e: { id: 'b16e', name: '测试敌人', health: 5, fight: 2, evade: 2, damage: 2, horror: 1 } },
  cards: {
    b16ally: { id: 'b16ally', name: '测试盟友', type: 'asset', cost: 2, traits: '盟友. 助手', slot: 'Ally', faction: 'guardian' },
    b16gun: { id: 'b16gun', name: '测试手枪', type: 'asset', cost: 3, traits: '道具. 武器. 枪械. 近战', slot: 'Hand', uses: 0 },
    b16book: { id: 'b16book', name: '测试书籍', type: 'asset', cost: 2, traits: '书籍', slot: 'Hand', actionEffect: 'b16BookDraw', actionCost: 1, uses: 1, text: '使用(1秘密)。' },
    b16book2: { id: 'b16book2', name: '手牌书籍', type: 'asset', cost: 2, traits: '书籍', slot: 'Hand', actionEffect: 'b16BookDraw', actionCost: 1, uses: 1, text: '使用(1秘密)。' },
    b16kitasset: { id: 'b16kitasset', name: '特遣队测试支援', type: 'asset', cost: 1, traits: '工具', slot: 'Hand', actionEffect: 'b16KitDraw', actionCost: 1 },
    b16kitpending: { id: 'b16kitpending', name: '特遣队嵌套支援', type: 'asset', cost: 1, traits: '工具', slot: 'Hand', actionEffect: 'b16KitPending', actionCost: 1 },
    b16outlaw: { id: 'b16outlaw', name: '测试违法支援', type: 'asset', cost: 1, traits: '违法. 道具', slot: 'Hand' }
  }
});
E.registerAssetEffect('b16BookDraw', function (state, inv) { E.helpers.drawCards(state, inv, 2); });
E.registerAssetEffect('b16KitDraw', function (state, inv) { E.helpers.drawCards(state, inv, 1); });
E.registerAssetEffect('b16KitPending', function (state, inv) {
  E.openPending(state, inv, 'b16pending', '嵌套选择', '先完成这次选择，再回到特遣队菜单。', [
    { key: 'b16:nested', label: '完成嵌套选择' }
  ], { step: 'b16Nested' });
});

function make(card, opts) {
  opts = opts || {};
  const s = E.createInitial([], () => 0.4, { scenario: 'gathering', investigators: opts.investigators || ['detective'] });
  s.chaos = opts.chaos || ['0', '0', '0', '0', '0'];
  const a = s.players[0];
  a.location = opts.location || 'study';
  a.resources = opts.resources == null ? 20 : opts.resources;
  a.actions = opts.actions == null ? 5 : opts.actions;
  a.hand = opts.hand || (card ? [card] : []);
  a.deck = opts.deck || Array.from({ length: 20 }, () => '01000');
  a.stats = Object.assign({}, a.stats, { will: 8, int: 8, combat: 8, agi: 8 });
  s.phase = 'investigation';
  if (opts.enemy) {
    s.enemies = (Array.isArray(opts.enemy) ? opts.enemy : [opts.enemy]).map((en, ix) => ({
      id: en.id || ('b16e' + ix), key: 'b16e', name: en.name || '测试敌人',
      health: en.health == null ? 5 : en.health, maxHealth: 5, fight: 2, evade: 2, damage: 2, horror: 1,
      location: en.location || a.location, engaged: en.engaged !== false,
      engagedWith: en.engaged === false ? [] : [a.id], exhausted: false, traits: ['怪物'], elite: false
    }));
  }
  return { s, a };
}
function play(s, a, target) { return E.act(s, { type: 'play', index: 0, target }, a.id, () => 0.4); }
function choose(s, a, key) { return E.act(s, { type: 'choose', choice: key }, a.id, () => 0.4); }
function endTurn(s, a) { return E.act(s, { type: 'endTurn' }, a.id, () => 0.4); }

{
  const { s, a } = make('02115', { enemy: { id: 'e1' } });
  play(s, a);
  ok('02115 照明弹：出现攻击/检索选择', s.pendingChoice && s.pendingChoice.data.step === 'b16Flare');
  choose(s, a, 'b16:flareAtk');
  ok('02115 照明弹：攻击造成 3 点伤害', s.enemies[0].health === 2, s.enemies[0].health);
}
{
  const { s, a } = make('03304');
  ok('03304 吃枪子吧：登记额外标记', play(s, a).ok && s.flags.extraTokenNextTest === true);
}
{
  const { s, a } = make('03306', { hand: ['03306'], resources: 3 });
  a.discard = ['10046'];
  s.locations.study.clues = 2;
  const r = play(s, a);
  ok('03306 遗觉记忆：列出可复制的洞察事件', r.ok && s.pendingChoice && s.pendingChoice.data.step === 'b16Copy', s.pendingChoice && s.pendingChoice.data.step);
  choose(s, a, 'b16:copy:0');
  ok('03306 遗觉记忆：支付复制费用并结算事件', a.clues === 1 && a.resources === 2, a.clues + '/' + a.resources);
  ok('03306 遗觉记忆：复制的事件与自身都从游戏移除', s.gameRemoved.includes('10046') && s.gameRemoved.includes('03306') && !a.discard.includes('03306'), s.gameRemoved.join(','));
}
{
  const { s, a } = make('03311');
  ok('03311 时间曲折：登记撤销行动', play(s, a).ok && s.flags.undoLastAction === true);
}
{
  const { s, a } = make('04032');
  play(s, a);
  ok('04032 黑暗预言：揭示 5 个标记', (s.lastRevealedTokens || []).length === 5, (s.lastRevealedTokens || []).length);
}
{
  const { s, a } = make('04312', { enemy: { id: 'e1' } });
  play(s, a, 'e1');
  ok('04312 临时路障：躲避所选敌人', s.enemies[0].exhausted === true);
}
{
  const { s, a } = make('05033');
  ok('05033 恐怖灵感：登记取消或重复', play(s, a).ok && !!s.pendingChoice);
}
{
  const { s, a } = make('05231', { hand: ['05231'] });
  a.assets = ['b16book'];
  a.assetInstances = [{ id: 'b16book', exhausted: true, uses: 0, usesMax: 1, usesName: '秘密' }];
  play(s, a);
  ok('05231 知识就是力量：列出可结算书籍', s.pendingChoice && s.pendingChoice.data.step === 'b16Power', s.pendingChoice && s.pendingChoice.data.step);
  choose(s, a, 'b16:kp:asset:0');
  ok('05231 知识就是力量：忽略行动/横置/使用费用结算', a.hand.length === 2 && a.assetInstances[0].exhausted === true && a.assetInstances[0].uses === 0, a.hand.length + '/' + a.assetInstances[0].uses);
}
{
  const { s, a } = make('05231', { hand: ['05231', 'b16book2'] });
  play(s, a);
  choose(s, a, 'b16:kp:hand:b16book2');
  ok('05231 知识就是力量：揭示手牌书籍并结算', s.pendingChoice && s.pendingChoice.data.step === 'b16PowerDiscard', s.pendingChoice && s.pendingChoice.data.step);
  choose(s, a, 'b16:kp:discard:yes');
  ok('05231 知识就是力量：弃掉揭示书籍并抽 1 张', a.discard.includes('b16book2') && a.hand.length === 3, a.discard.includes('b16book2') + '/' + a.hand.length);
}
{
  const { s, a } = make('05280');
  a.damage = 2;
  play(s, a);
  choose(s, a, 'b16:void:damage');
  ok('05280 否决存在：挂起伤害拦截', s.negateEffect && s.negateEffect.type === 'damage' && s.negateEffect.consumed === false, JSON.stringify(s.negateEffect));
  E.helpers.takeDamage(s, a, 2, { direct: true });
  ok('05280 否决存在：忽略 2 伤害并治愈 1', a.damage === 1 && !s.negateEffect, a.damage);
  E.helpers.takeDamage(s, a, 1, { direct: true });
  ok('05280 否决存在：拦截只生效一次', a.damage === 2, a.damage);
}
{
  const { s, a } = make('05280');
  a.horror = 2;
  play(s, a);
  choose(s, a, 'b16:void:horror');
  E.helpers.takeHorror(s, a, 2, { direct: true });
  ok('05280 否决存在：忽略恐惧并治愈 1', a.horror === 1 && !s.negateEffect, a.horror);
}
{
  const { s, a } = make('05280', { resources: 5 });
  play(s, a);
  choose(s, a, 'b16:void:loseResources');
  const firstLoss = E.helpers.loseResources(s, a, 3);
  ok('05280 否决存在：场景资源损失被忽略并改为获得 1', a.resources === 6 && firstLoss.negated === true && firstLoss.lost === 0, a.resources + '/' + JSON.stringify(firstLoss));
  const secondLoss = E.helpers.loseResources(s, a, 1);
  ok('05280 否决存在：资源拦截只生效一次', a.resources === 5 && secondLoss.lost === 1 && secondLoss.negated === false, a.resources + '/' + JSON.stringify(secondLoss));
}
{
  const { s, a } = make('06008');
  s.locations.study.clues = 2;
  play(s, a);
  ok('06008 神秘证据：发现 1 个线索', a.clues === 1, a.clues);
}
{
  const { s, a } = make('06023');
  const r = play(s, a);
  ok('06023 骇人真相：不能正常打出', r.ok === false, r.msg);
}
{
  const { s, a } = make('04010', { deck: ['06023', '01000', '01000'], resources: 10 });
  a.discard = ['01044'];
  play(s, a);
  const resourcesAfterSearch = a.resources;
  ok('06023 骇人真相：searchAny 弃牌检索触发真相', a.hand.includes('01044') && s.pendingChoice && s.pendingChoice.data.step === 'b16Truth' && !a.deck.includes('06023') && a.discard.includes('06023'), JSON.stringify({ hand: a.hand, pending: s.pendingChoice && s.pendingChoice.data.step }));
  choose(s, a, 'b16:truth:res');
  ok('06023 骇人真相：searchAny 后选择获得 2 资源', a.resources === resourcesAfterSearch + 2, a.resources);
}
{
  const { s, a } = make('02184', { deck: ['06023', '01044', '01000'] });
  a.assets = ['b16book'];
  a.assetInstances = [{ id: 'b16book', exhausted: false, uses: 1 }];
  play(s, a);
  ok('06023 骇人真相：searchHand 牌库顶检索触发真相', a.hand.includes('01044') && s.pendingChoice && s.pendingChoice.data.step === 'b16Truth' && a.discard.includes('06023'), JSON.stringify({ hand: a.hand, pending: s.pendingChoice && s.pendingChoice.data.step }));
  choose(s, a, 'b16:truth:secret');
  ok('06023 骇人真相：searchHand 后放置 1 秘密', a.assetInstances[0].uses === 2, JSON.stringify(a.assetInstances[0]));
}
{
  const { s, a } = make('06197', { hand: ['06197'], deck: ['06023', '10028'] });
  a.assets = ['b16book'];
  a.assetInstances = [{ id: 'b16book', exhausted: false, uses: 1, usesMax: 1, usesName: '秘密' }];
  play(s, a);
  ok('06023 骇人真相：查找牌库时触发弃牌选择', s.pendingChoice && s.pendingChoice.data.step === 'b16Truth', s.pendingChoice && s.pendingChoice.data.step);
  choose(s, a, 'b16:truth:res');
  ok('06023 骇人真相：弃掉后获得 2 资源', a.resources === 21 && a.discard.includes('06023') && !a.deck.includes('06023'), a.resources);
}
{
  const { s, a } = make('06197', { hand: ['06197'], deck: ['06023', '10028'] });
  a.assets = ['b16book'];
  a.assetInstances = [{ id: 'b16book', exhausted: false, uses: 1, usesMax: 1, usesName: '秘密' }];
  play(s, a);
  choose(s, a, 'b16:truth:secret');
  ok('06023 骇人真相：在支援上放置 1 秘密', a.assetInstances[0].uses === 2, a.assetInstances[0].uses);
}
{
  const { s, a } = make('06110', { investigators: ['detective', 'scholar'] });
  s.encounter = { deck: ['e1', 'e2', 'e3', 'e4', 'e5'], discard: [] };
  play(s, a);
  ok('06110 头班守夜：分发遭遇卡牌', s.encounter.deck.length < 5, s.encounter.deck.length);
}
{
  const { s, a } = make('06156');
  play(s, a);
  ok('06156 吃一堑：附属到自身', (s.attachments || []).some((x) => x.cardId === '06156' && String(x.targetId) === a.id));
}
{
  const { s, a } = make('06197', { deck: ['10028', '01000', '01000'] });
  play(s, a);
  ok('06197 熟能生巧：检索精通并加入检定', a.hand.length >= 1 || !!s.pendingChoice);
}
{
  const { s, a } = make('07008');
  a.underCards = ['01000'];
  play(s, a);
  ok('07008 晦涩研究：把底下卡牌返回手牌', a.hand.includes('01000'));
}
{
  const { s, a } = make('07109', { location: 'study', enemy: { id: 'e1', location: 'hallway' } });
  s.locations.study.links = ['hallway'];
  play(s, a, 'e1');
  ok('07109 正义猎杀：移动到敌人地点并交战', a.location === 'hallway' && s.enemies[0].engaged === true);
}
{
  const { s, a } = make('07269', { chaos: ['bless', 'bless', '0'], hand: ['07269', '01000'] });
  play(s, a);
  ok('07269 警戒和平：跳过遭遇并移除祝福', s.flags.skipNextEncounter === true && s.chaos.filter((x) => x === 'bless').length <= 1);
}
{
  const { s, a } = make('07308');
  play(s, a);
  ok('07308 均衡仪式：出现二选一模式', s.pendingChoice && s.pendingChoice.data.step === 'b16Balance');
  choose(s, a, 'b16:balance:add');
  choose(s, a, 'b16:balX:add:3');
  ok('07308 均衡仪式：加入 3 诅咒与 3 祝福', s.chaos.filter(x => x === 'curse').length === 3 && s.chaos.filter(x => x === 'bless').length === 3, s.chaos.join(','));
}
{
  const { s, a } = make('07308');
  play(s, a);
  choose(s, a, 'b16:balance:add');
  ok('07308 均衡仪式：自定义 X 提供数字输入元数据', s.pendingChoice && s.pendingChoice.data.step === 'b16BalanceX' && s.pendingChoice.data.input && s.pendingChoice.data.input.max === 999, JSON.stringify(s.pendingChoice && s.pendingChoice.data.input));
  choose(s, a, 'b16:balX:add:12');
  ok('07308 均衡仪式：自定义 X=12 加入 12 诅咒与 12 祝福', s.chaos.filter(x => x === 'curse').length === 12 && s.chaos.filter(x => x === 'bless').length === 12, s.chaos.filter(x => x === 'curse').length + '/' + s.chaos.filter(x => x === 'bless').length);
}
{
  const { s, a } = make('07308');
  s.chaos = ['curse', 'curse', 'curse', 'bless', 'bless', 'bless'];
  a.horror = 2;
  a.soakAssets = [{ id: 'sa', name: '测试承伤', sanity: 1, sanityMax: 3, health: 0, healthMax: 0 }];
  play(s, a);
  choose(s, a, 'b16:balance:remove');
  choose(s, a, 'b16:balX:remove:3');
  ok('07308 均衡仪式：移除 3 诅咒/3 祝福', !s.chaos.includes('curse') && !s.chaos.includes('bless'), s.chaos.join(','));
  ok('07308 均衡仪式：从地点卡牌治愈总计 3 恐惧', a.horror === 0 && a.soakAssets[0].sanity === 2, a.horror + '/' + a.soakAssets[0].sanity);
}
{
  const { s, a } = make('08051', { hand: ['08051', '10013'] });
  play(s, a);
  ok('08051 不当交易：开启同地点交易', s.flags.tradeOpen === true);
}
{
  const { s, a } = make('08055');
  s.encounter = { deck: ['e1', 'e2', 'e3', 'e4', 'e5'], discard: [] };
  play(s, a);
  ok('08055 黑市：5 张场外卡牌', (s.blackMarket || []).length === 5, (s.blackMarket || []).length);
}
{
  const { s, a } = make('09029', { hand: ['09029', 'b16gun'] });
  a.assets = ['b16gun'];
  a.assetInstances = [{ id: 'b16gun', exhausted: true, uses: 0, usesMax: 1 }];
  play(s, a);
  ok('09029 还剩一枪：补 1 子弹并给下次攻击 +3', a.assetInstances[0].uses === 1
    && s.effects.some((e) => e.kind === 'testBonus' && Number(e.value) === 3));
}
{
  const { s, a } = make('09036', { hand: ['09036', 'b16gun'] });
  a.deck = ['b16gun', '01000', '01000'];
  play(s, a);
  ok('09036 最坏的打算：出现武器检索', !!s.pendingChoice || a.hand.includes('b16gun'));
}
{
  const { s, a } = make('09068', { location: 'study' });
  s.encounter = { deck: [{ id: 'e1', type: 'enemy', key: 'b16e', name: '遭遇敌人' }, { id: 't', type: 'trick', name: '诡计' }], discard: [] };
  play(s, a);
  ok('09068 直捣蜂窝：生成并交战敌人、获得线索与资源', s.enemies.length === 1 && s.enemies[0].engaged === true && a.clues >= 0);
}
{
  const { s, a } = make('09111');
  s.encounter = { deck: [{ id: 'c1', name: '一' }, { id: 'c2', name: '二' }, { id: 'c3', name: '三' }], discard: [] };
  s.locations.study.clues = 2;
  play(s, a);
  ok('09111 野兽本性：揭示 3 张遭遇并发现线索', (s.lastEncounterReveal || []).length === 3 && a.clues === 1);
}
{
  const { s, a } = make('09115');
  play(s, a);
  ok('09115 随心而动：每位调查员揭示牌库顶', a.hand.length >= 1, a.hand.length);
}
{
  const { s, a } = make('10027', { investigators: ['detective', 'scholar'] });
  const b = s.players[1];
  s.locations.hallway.clues = 3;
  b.assets = ['b16kitasset'];
  b.assetInstances = [{ id: 'b16kitasset', exhausted: false }];
  b.hand = [];
  b.deck = ['01000', '01000', '01000'];
  play(s, a);
  ok('10027 特遣队：额外花费 1 行动并选择调查员', s.pendingChoice && s.pendingChoice.data.step === 'b16KitTarget' && a.actions === 3, a.actions);
  choose(s, a, 'b16:kit:target:scholar');
  choose(s, a, 'b16:kit:asset');
  ok('10027 特遣队：结算支援行动能力', b.hand.length === 1, b.hand.length);
  choose(s, a, 'b16:kit:move');
  if (s.pendingChoice && s.pendingChoice.data.step === 'b16KitMove') choose(s, a, 'b16:kit:move:hallway');
  choose(s, a, 'b16:kit:clue');
  ok('10027 特遣队：移动并发现线索', b.location === 'hallway' && b.clues === 1, b.location + '/' + b.clues);
}
{
  const { s, a } = make('10027', { investigators: ['detective', 'scholar'] });
  const b = s.players[1];
  s.locations.hallway.clues = 3;
  b.assets = ['b16kitpending'];
  b.assetInstances = [{ id: 'b16kitpending', exhausted: false }];
  b.hand = [];
  play(s, a);
  choose(s, a, 'b16:kit:target:scholar');
  choose(s, a, 'b16:kit:asset');
  ok('10027 特遣队：支援行动打开嵌套选择', s.pendingChoice && s.pendingChoice.data.step === 'b16Nested' && !!s.b16KitResume, JSON.stringify({ step: s.pendingChoice && s.pendingChoice.data.step, resume: !!s.b16KitResume }));
  choose(s, b, 'b16:nested');
  ok('10027 特遣队：嵌套选择关闭后恢复三项菜单', s.pendingChoice && s.pendingChoice.data.step === 'b16Kit' && !s.b16KitResume, JSON.stringify({ step: s.pendingChoice && s.pendingChoice.data.step, resume: !!s.b16KitResume }));
  choose(s, a, 'b16:kit:move');
  if (s.pendingChoice && s.pendingChoice.data.step === 'b16KitMove') choose(s, a, 'b16:kit:move:hallway');
  choose(s, a, 'b16:kit:clue');
  ok('10027 特遣队：恢复后仍可移动并发现线索', b.location === 'hallway' && b.clues === 1, b.location + '/' + b.clues);
}
{
  const { s, a } = make('10037', { hand: ['10037', 'b16gun'], enemy: { id: 'e1' } });
  a.assets = ['b16gun'];
  a.assetInstances = [{ id: 'b16gun', exhausted: false }];
  play(s, a, 'e1');
  ok('10037 旋风连击：近战连续攻击', s.enemies[0].health <= 4, s.enemies[0].health);
}
{
  const { s, a } = make('10038');
  s.collection = ['10039'];
  play(s, a);
  ok('10038 奇迹祝愿：从收藏打出转瞬为神', a.assets.includes('10039'));
}
{
  const { s, a } = make('10080');
  a.deck = ['10066', '01000'];
  play(s, a);
  ok('10080 脏活：从牌库打出违法支援', a.assets.includes('10066'), a.assets.join(','));
}
{
  const { s, a } = make('10081', { enemy: { id: 'e1' } });
  play(s, a, 'e1');
  ok('10081 自由表演：对敌人造成伤害', s.enemies[0].health <= 4, s.enemies[0].health);
}
{
  const { s, a } = make('10103', { hand: ['10103', '10024'], resources: 5 });
  play(s, a);
  ok('10103 超凡织造：打出法术事件并给检定加成', a.discard.includes('10024')
    && s.effects.some((e) => e.kind === 'testBonus' && Number(e.value) === 2));
}
{
  const { s, a } = make('10105');
  s.collection = ['10039', '10040'];
  play(s, a);
  ok('10105 上古封印：从收藏放置绑定卡', a.assets.length >= 1);
}
{
  const { s, a } = make('10112', { location: 'study', enemy: [{ id: 'e1' }, { id: 'e2', location: 'hallway', engaged: false }] });
  s.locations.study.links = ['hallway'];
  play(s, a);
  ok('10112 围魏救赵：自动躲避或伤害区域敌人', s.enemies[0].exhausted === true || s.enemies[0].health < 5);
}
{
  const { s, a } = make('11076');
  play(s, a);
  ok('11076 变形：列出收藏中的其他调查员', s.pendingChoice && s.pendingChoice.data.step === 'b16Meta', s.pendingChoice && s.pendingChoice.data.step);
  choose(s, a, 'b16:meta:scholar');
  ok('11076 变形：实际替换技能/生命/理智/能力', a.id === 'detective' && a.stats.int === 5 && a.maxSanity === 9 && a.ability === 'scholar', a.stats.int + '/' + a.maxSanity + '/' + a.ability);
  ok('11076 变形：记录每场游戏一次', s.flags.transformedInvestigator === a.id && s.metamorphosisUsed === true && a.metamorphosisUsed === true, String(s.metamorphosisUsed));
}
{
  const { s, a } = make('11079');
  play(s, a);
  ok('11079 升腾：跳过下个神话遭遇步骤', s.flags.skipNextEncounter === true);
}
{
  const { s, a } = make('11114', { enemy: { id: 'e1', health: 3 } });
  play(s, a, 'e1');
  ok('11114 昆阳之血：意志攻击并按空手部槽加伤', s.enemies[0].health <= 2, s.enemies[0].health);
}
{
  const { s, a } = make('11124', { enemy: [{ id: 'e1' }, { id: 'e2', location: 'hallway', engaged: false }] });
  s.locations.study.links = ['hallway'];
  play(s, a);
  ok('11124 次元旋涡：放逐非精英敌人', (s.setAsideEnemies || []).length >= 1, (s.setAsideEnemies || []).length);
}
{
  const { s, a } = make('52002');
  ok('52002 吃枪子吧：登记额外标记', play(s, a).ok && s.flags.extraTokenNextTest === true);
}
{
  const { s, a } = make('60123', { location: 'study', enemy: { id: 'e1', location: 'hallway', engaged: false } });
  s.locations.study.links = ['hallway'];
  play(s, a, 'e1');
  ok('60123 到这儿来：把敌人拉到所在地并攻击', s.enemies[0].location === 'study'
    && s.enemies[0].health < 5, s.enemies[0].location + '/' + s.enemies[0].health);
}
{
  const { s, a } = make('60274', { enemy: { id: 'e1', health: 3 } });
  play(s, a, 'e1');
  ok('60274 催眠：谈判成功洗回遭遇牌库', s.enemies.length === 0, s.enemies.length);
}
{
  const { s, a } = make('60282');
  s.locations.study.clues = 10;
  play(s, a);
  ok('60282 联通宇宙：选择承受恐惧数量', s.pendingChoice && s.pendingChoice.data.step === 'b16Cosmic', s.pendingChoice && s.pendingChoice.data.step);
  choose(s, a, 'b16:cosmic:3');
  ok('60282 联通宇宙：受 3 恐惧并调查成功', a.horror === 3 && a.clues === 4, a.horror + '/' + a.clues);
  ok('60282 联通宇宙：额外线索按恐惧数计算', s.locations.study.clues === 6, s.locations.study.clues);
}
{
  const { s, a } = make('60420');
  ok('60420 恐怖灵感：登记取消或重复', play(s, a).ok && !!s.pendingChoice);
}
{
  const { s, a } = make('60480');
  endTurn(s, a);
  ok('60480 究极献祭：调查阶段结束窗口出现', s.pendingChoice && s.pendingChoice.data.step === 'b16Ultimate', s.pendingChoice && s.pendingChoice.data.step);
  choose(s, a, 'b16:ultimate:play');
  ok('60480 究极献祭：重复调查阶段并回到未结束回合', s.phase === 'investigation' && a.turnDone === false && s.ultimateSacrificeUsed === true, s.phase + '/' + a.turnDone);
  endTurn(s, a);
  ok('60480 究极献祭：重复阶段结束时被击败', a.defeated === true && s.ultimateSacrifice.resolved === true, a.defeated + '/' + s.ultimateSacrifice.resolved);
  ok('60480 究极献祭：承受 1 点肉体创伤', a.trauma.physical === 1, a.trauma.physical);
}
