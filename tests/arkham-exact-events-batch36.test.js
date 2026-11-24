/* P2 第三十六批：追猎行动 / 过度深入 / 狗屎运 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-core.js', 'arkham-official-cards.js', 'arkham-official-card-effects.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const P = global.window.ArkhamCardsPack;
ok('02111 已精确化', P.cards['02111'].officialScript && P.cards['02111'].officialScript.partial === false);
ok('60525 已精确化', P.cards['60525'].officialScript && P.cards['60525'].officialScript.partial === false);

function setup(ids) {
  const s = E.createInitial([], () => 0.4, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const a = s.players[0];
  a.location = 'study';
  a.resources = 10;
  a.hand = ids || [];
  return { s, a };
}

{
  const { s } = setup(['02111']);
  s.players.push(Object.assign({}, s.players[0], { id: 'p2', name: '二号', hand: [], deck: [], clues: 0, damage: 0, horror: 0 }));
  s.players[1].location = s.players[0].location;
  s.encounter = { deck: [{ name: '空遭遇一' }, { name: '空遭遇二' }, { name: '空遭遇三' }], discard: [] };
  const a = s.players[0];
  a.hand = ['02111'];
  E.act(s, { type: 'play', index: 0 }, a.id, () => 0.4);
  ok('02111：每位调查员依次抽取遭遇', s.encounter.deck.length === 1 && s.encounter.discard.length === 2, 'deck=' + s.encounter.deck.length);
  ok('02111：加入胜利区', (s.victoryDisplay || []).some((v) => String(v.id) === '02111'), JSON.stringify(s.victoryDisplay));
}
{
  const { s, a } = setup(['60525']);
  s.enemies = [{ id: 'e1', name: '食尸鬼', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: a.location, engaged: true, engagedWith: [a.id] }];
  s.lastTest = { success: false, evade: true, inv: a.id, by: 3, evadeEnemyId: 'e1' };
  s.encounter = { deck: [], discard: [] };
  E.act(s, { type: 'play', index: 0 }, a.id, () => 0.4);
  ok('60525：敌人移出场上', !(s.enemies || []).some((e) => e.id === 'e1'));
  ok('60525：敌人进入遭遇牌库底', s.encounter.deck.length === 1 && s.encounter.deck[0].key === 'e1', JSON.stringify(s.encounter.deck));
}
{
  const { s, a } = setup(['60525']);
  s.lastTest = { success: true, evade: true, inv: a.id, by: 3 };
  ok('60525：躲避成功不可打出', E.canPlayEvent(s, a, P.cards['60525']) === false);
}
E.registerContent({ cards: { testasset36: { id: 'testasset36', name: '测试道具', type: 'asset', slot: 'Accessory', cost: 2, traits: '道具' } } });
{
  const { s, a } = setup(['03023']);
  a.actions = 10;
  a.hand = ['03023', 'testasset36', 'testasset36', 'testasset36', 'testasset36'];
  E.act(s, { type: 'play', index: 0 }, a.id, () => 0.4);
  ok('03023：打出后获得3次支援折扣', (s.effects || []).some((e) => e.kind === 'assetDiscount' && e.count === 3), JSON.stringify(s.effects));
  for (let i = 0; i < 3; i++) E.act(s, { type: 'play', index: a.hand.indexOf('testasset36') }, a.id, () => 0.4);
  ok('03023：前3张各减1资源', a.resources === 7, a.resources);
  E.act(s, { type: 'play', index: a.hand.indexOf('testasset36') }, a.id, () => 0.4);
  ok('03023：第4张恢复原价', a.resources === 5, a.resources);
}
{
  const { s, a } = setup(['09039']);
  a.actions = 10;
  a.hand = ['09039', 'testasset36', 'testasset36', 'testasset36', 'testasset36', 'testasset36'];
  E.act(s, { type: 'play', index: 0 }, a.id, () => 0.4);
  for (let i = 0; i < 4; i++) E.act(s, { type: 'play', index: a.hand.indexOf('testasset36') }, a.id, () => 0.4);
  ok('09039：前4张各减1资源', a.resources === 6, a.resources);
  E.act(s, { type: 'play', index: a.hand.indexOf('testasset36') }, a.id, () => 0.4);
  ok('09039：第5张恢复原价', a.resources === 4, a.resources);
}{
  const { s, a } = setup(['10065', '02109']);
  E.act(s, { type: 'play', index: 0 }, a.id, () => 0.4);
  const inst = a.assetInstances.find((x) => x.id === '10065');
  ok('左轮：入场解析3发子弹', inst && inst.uses === 3 && inst.usesName === '子弹', JSON.stringify(inst));
  E.act(s, { type: 'play', index: a.hand.indexOf('02109') }, a.id, () => 0.4);
  ok('02109：单一合法支援自动成为目标', !s.pendingChoice, JSON.stringify(s.pendingChoice));
  ok('02109：子弹标记翻倍', inst.uses === 6 && inst.usesMax === 6, inst.uses + '/' + inst.usesMax);
}{
  const { s, a } = setup(['08048']);
  s.chaos = ['+1', '+1', '+1', '+1'];
  a.resources = 5;
  E.act(s, { type: 'play', index: 0 }, a.id, () => 0.4);
  ok('08048：打出后可逐张揭示', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'bj:more'));
  E.act(s, { type: 'choose', choice: 'bj:more' }, a.id, () => 0.4);
  E.act(s, { type: 'choose', choice: 'bj:more' }, a.id, () => 0.4);
  E.act(s, { type: 'choose', choice: 'bj:stop' }, a.id, () => 0.4);
  ok('08048：2 点获得 4 资源（扣卡费后 7）', a.resources === 7, a.resources);
}
{
  const { s, a } = setup(['07162']);
  s.chaos = ['curse'];
  s.enemies = [{ id: 'e1', name: '食尸鬼', health: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: a.location, engaged: true }];
  E.act(s, { type: 'play', index: 0 }, a.id, () => 0.4);
  ok('07162：诅咒分支选择敌人', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'fate:e:e1'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'fate:e:e1' }, a.id, () => 0.4);
  ok('07162：诅咒分支造成 2 伤害', s.enemies[0].health === 2, s.enemies[0].health);
}
{
  const { s, a } = setup(['07162']);
  s.chaos = ['bless'];
  a.damage = 2;
  E.act(s, { type: 'play', index: 0 }, a.id, () => 0.4);
  ok('07162：祝福分支选择调查员', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'fate:p:' + a.id), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'fate:p:' + a.id }, a.id, () => 0.4);
  ok('07162：祝福分支治愈 2 伤害', a.damage === 0, a.damage);
}E.registerContent({ cards: { testspell36: { id: 'testspell36', name: '测试法术道具', type: 'asset', slot: 'Arcane', cost: 3, traits: '道具. 法术' } } });
E.registerContent({ enemies: { testenemy36: { id: 'testenemy36', name: '测试遭遇敌人', health: 3, fight: 2, evade: 2, damage: 1, horror: 1 } } });
{
  const { s, a } = setup(['12011']);
  a.deck = ['testspell36'];
  a.resources = 3;
  E.act(s, { type: 'play', index: 0 }, a.id, () => 0.4);
  ok('12011：从牌库列出法术/道具支援', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'spda:testspell36'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'spda:testspell36' }, a.id, () => 0.4);
  ok('12011：减2费打出并移出牌库', a.assets.indexOf('testspell36') >= 0 && a.resources === 2 && a.deck.length === 0, a.resources + '/' + a.deck.length);
}
function encounterSetup(ids, deck, extra) {
  const { s, a } = setup(ids);
  s.phase = 'investigation';
  a.turnDone = false;
  a.resources = 5;
  s.encounter = { deck: deck || [{ key: 'tr36', name: '测试诡计', type: 'treachery' }], discard: [] };
  if (extra) extra(s, a);
  E.act(s, { type: 'endTurn' }, a.id, () => 0.4);
  return { s, a };
}
{
  const { s, a } = encounterSetup(['02307']);
  ok('02307：抽取后出现遭遇反应窗口', s.pendingChoice && s.pendingChoice.kind === 'encounterWindow', s.pendingChoice && s.pendingChoice.id);
  E.act(s, { type: 'choose', choice: 'enc:play:0' }, a.id, () => 0.4);
  ok('02307：取消显现并继续到调查阶段', s.phase === 'investigation' && !s.pendingChoice && !s.pendingEncounter, s.phase);
  ok('02307：受到1点恐惧并弃牌', a.horror === 1 && a.discard.indexOf('02307') >= 0 && a.hand.indexOf('02307') < 0, a.horror + '/' + a.discard);
}
{
  const { s, a } = encounterSetup(['02307']);
  E.act(s, { type: 'choose', choice: 'enc:skip' }, a.id, () => 0.4);
  ok('02307：跳过反应后正常结算遭遇', s.phase === 'investigation' && s.encounterCurrent && s.encounterCurrent.name === '测试诡计', s.phase);
  ok('02307：不打出时留在手牌', a.hand.indexOf('02307') >= 0, a.hand);
}
{
  const { s, a } = encounterSetup(['03263'], [{ key: 'testenemy36', name: '测试遭遇敌人', type: 'enemy' }, { key: 'tr36', name: '测试诡计', type: 'treachery' }]);
  ok('03263：抽取前出现反应窗口', s.pendingChoice && s.pendingChoice.id === 'encounter-encounterPreDraw', s.pendingChoice && s.pendingChoice.id);
  E.act(s, { type: 'choose', choice: 'enc:play:0' }, a.id, () => 0.4);
  ok('03263：检索敌人并直接交战', s.enemies.length === 1 && s.enemies[0].engaged === true, JSON.stringify(s.enemies));
  ok('03263：未再抽取原本的遭遇牌', s.phase === 'investigation' && s.encounter.discard.length === 0, s.phase + '/' + s.encounter.discard.length);
}
{
  const { s, a } = encounterSetup(['03156']);
  E.act(s, { type: 'choose', choice: 'enc:play:0' }, a.id, () => 0.4);
  ok('03156：取消后放逐自身', (s.banished || []).indexOf('03156') >= 0 && a.discard.indexOf('03156') < 0, JSON.stringify(s.banished));
}
{
  const { s, a } = encounterSetup(['03150'], undefined, (st, inv) => { inv.clues = 1; });
  const before = s.locations[a.location].clues || 0;
  E.act(s, { type: 'choose', choice: 'enc:play:0' }, a.id, () => 0.4);
  ok('03150：先放置1个线索再取消', (s.locations[a.location].clues || 0) === before + 1 && a.clues === 0, (s.locations[a.location].clues || 0) + '/' + a.clues);
}
{
  const { s, a } = setup(['02307']);
  const p2 = Object.assign({}, a, { id: 'p2', name: '二号调查员', hand: ['03150'], clues: 1, discard: [], deck: [], horror: 0 });
  s.players.push(p2);
  s.encounter = { deck: [{ key: 'tr2', name: '二号的诡计', type: 'treachery' }, { key: 'tr1', name: '一号的诡计', type: 'treachery' }], discard: [] };
  s.inv = a;
  s.phase = 'investigation';
  a.location = 'study';
  a.resources = 5;
  a.turnDone = false;
  p2.turnDone = false;
  E.act(s, { type: 'endTurn' }, a.id, () => 0.4);
  E.act(s, { type: 'endTurn' }, 'p2', () => 0.4);
  ok('多人：一号窗口先暂停', s.pendingChoice && s.pendingEncounter.invId === a.id, s.pendingEncounter && s.pendingEncounter.invId);
  E.act(s, { type: 'choose', choice: 'enc:play:0' }, a.id, () => 0.4);
  ok('多人：继续到二号并再次暂停', s.pendingChoice && s.pendingEncounter.invId === 'p2' && s.phase === 'mythos', s.pendingEncounter && s.pendingEncounter.invId);
  E.act(s, { type: 'choose', choice: 'enc:play:0' }, 'p2', () => 0.4);
  ok('多人：全部结算后进入调查阶段', s.phase === 'investigation' && !s.pendingChoice, s.phase);
}
{
  const { s, a } = setup(['03270']);
  a.resources = 5;
  s.phase = 'investigation'; a.turnDone = false;
  const p2 = Object.assign({}, a, { id: 'p2', name: '二号调查员', hand: [], discard: [], deck: [], horror: 0, resources: 5, turnDone: false });
  s.players.push(p2);
  s.encounter = { deck: [{ key: 'tr2', name: '二号的诡计', type: 'treachery' }, { key: 'tr1', name: '一号的诡计', type: 'treachery' }], discard: [] };
  E.act(s, { type: 'endTurn' }, a.id, () => 0.4);
  E.act(s, { type: 'endTurn' }, 'p2', () => 0.4);
  E.act(s, { type: 'choose', choice: 'enc:skip' }, a.id, () => 0.4);
  ok('03270：任意调查员抽取时可被打出', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'enc:play:' + a.id + ':0'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'enc:play:' + a.id + ':0' }, a.id, () => 0.4);
  const owner = s.players[0];
  ok('03270：由控制者支付并取消二号遭遇', owner.horror === 1 && owner.resources === 5 && s.phase === 'investigation', owner.horror + '/' + owner.resources);
}
{
  const { s, a } = setup(['05014']);
  a.resources = 5;
  s.phase = 'investigation'; a.turnDone = false;
  const p2 = Object.assign({}, a, { id: 'p2', name: '二号调查员', hand: [], discard: [], deck: [], horror: 0, resources: 5, turnDone: false });
  s.players.push(p2);
  s.encounter = { deck: [{ key: 'tr2', name: '二号的诡计', type: 'treachery' }, { key: 'tr1', name: '一号的诡计', type: 'treachery' }], discard: [] };
  E.act(s, { type: 'endTurn' }, a.id, () => 0.4);
  E.act(s, { type: 'endTurn' }, 'p2', () => 0.4);
  E.act(s, { type: 'choose', choice: 'enc:skip' }, a.id, () => 0.4);
  E.act(s, { type: 'choose', choice: 'enc:play:' + a.id + ':0' }, a.id, () => 0.4);
  ok('05014：取消后把遭遇牌洗回牌库', !s.encounter.discard.some((c) => c.name === '二号的诡计') && s.encounter.deck.some((c) => c.name === '二号的诡计'), s.encounter.deck.map((c) => c.name).join(','));
  ok('05014：不再生成该遭遇的敌人', s.enemies.length === 0 && s.phase === 'investigation', JSON.stringify(s.enemies));
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;












