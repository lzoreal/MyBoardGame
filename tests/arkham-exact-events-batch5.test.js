/* P2 第五批：取消伤害/恐惧合并结算 + 简单资源与行动卡 */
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
const EXACT = ['02008', '04110', '04111', '03157', '02261', '02266', '03108', '60118', '02148', '06284', '04313', '53009', '06161', '06165'];
ok('第五批 14 张卡已精确化', EXACT.every((id) => P.cards[id].officialScript && P.cards[id].officialScript.partial === false), EXACT.join(','));

function setup() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  const p = s.players[0];
  p.resources = 10;
  p.actions = 10;
  p.deck = ['01020', '01021', '01022', '01023', '01024', '01025', '01026', '01027'];
  return { s, p };
}
function play(s, p, id) {
  p.hand.push(id);
  return E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
}

{
  const { s, p } = setup();
  p.clues = 3;
  const hand = p.hand.length;
  const r = play(s, p, '02008');
  ok('寻找真相：按 3 个线索抽 3 张', r.ok !== false && p.hand.length === hand + 3, p.hand.length - hand);
}
{
  const { s, p } = setup();
  const r = play(s, p, '04110');
  ok('反击法术：登记取消本次符号标记', r.ok !== false && s.flags.cancelNextToken === true, JSON.stringify(s.flags));
}
{
  const { s, p } = setup();
  p.damage = 2; p.horror = 2;
  const r = play(s, p, '03157');
  ok('吉人天相：伤害与恐惧各取消到 0', r.ok !== false && p.damage === 0 && p.horror === 0, p.damage + '/' + p.horror);
}
{
  const { s, p } = setup();
  p.damage = 2; p.horror = 2;
  const r = play(s, p, '04111');
  ok('坚韧不拔：最多 4 点伤害/恐惧合并取消', r.ok !== false && p.damage === 0 && p.horror === 0, p.damage + '/' + p.horror);
}
{
  const { s, p } = setup();
  p.damage = 3; p.horror = 3; p.resources = 0;
  const r = play(s, p, '02261');
  ok('我见过更糟：先取消伤害再取消恐惧', r.ok !== false && p.damage === 0 && p.horror === 1, p.damage + '/' + p.horror);
  ok('我见过更糟：获得 5 资源', p.resources === 5, p.resources);
}
{
  const { s, p } = setup();
  const before = p.actions;
  const r = play(s, p, '02266');
  ok('杀手锏：本回合额外 3 次行动', r.ok !== false && p.actions === before + 3, p.actions - before);
}
{
  const { s, p } = setup();
  const e = E.helpers.spawnEnemy(s, 'ghoul', p.location);
  e.fight = 5; e.evade = 4;
  s.playTarget = e.id;
  const r = play(s, p, '03108');
  ok('解剖图表：敌人本回合 -2 战力/-2 躲避', r.ok !== false && e.fight === 3 && e.evade === 2, e.fight + '/' + e.evade);
  E.runHooks('turnEnd', s);
  ok('解剖图表：回合结束恢复战力与躲避', e.fight === 5 && e.evade === 4, e.fight + '/' + e.evade);
}
{
  const { s, p } = setup();
  p.horror = 2;
  const def = Object.assign({}, P.cards['03108']);
  E.registerContent({ cards: { '03108': def } });
  ok('解剖图表：神智低于 5 时不能打出', E.canPlayEvent(s, p, def) === false);
}
{
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective', 'scholar'] });
  s.chaos = ['+1'];
  const p = s.players[0], other = s.players[1];
  p.location = other.location;
  p.deck = ['01020', '01021']; other.deck = ['01020', '01021'];
  const r = play(s, p, '60118');
  ok('团结一致：两人各获得 2 资源', r.ok !== false && p.resources === 7 && other.resources === 7, p.resources + '/' + other.resources);
}
{
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective', 'scholar'] });
  s.chaos = ['+1'];
  const p = s.players[0], other = s.players[1];
  p.location = other.location;
  p.deck = ['01020', '01021']; other.deck = ['01020', '01021'];
  const h0 = p.hand.length, h1 = other.hand.length;
  const r = play(s, p, '02148');
  ok('团结一致：两人各抽 2 张并获得 2 资源', r.ok !== false && p.hand.length === h0 + 2 && other.hand.length === h1 + 2 && p.resources === 7 && other.resources === 7, p.resources + '/' + other.resources);
}
{
  const { s, p } = setup();
  p.resources = 2;
  p.hand = ['01020', '01021', '01022'];
  p.deck = ['01023', '01024', '01025', '01026'];
  const r = play(s, p, '06284');
  ok('背水一战：资源与手牌补到 5', r.ok !== false && p.resources === 5 && p.hand.length === 5, p.resources + '/' + p.hand.length);
  ok('背水一战：移出游戏', (s.gameRemoved || []).indexOf('06284') >= 0, JSON.stringify(s.gameRemoved));
}
{
  E.registerContent({ cards: { 'test-tre': { id: 'test-tre', name: '测试诡计', type: 'treachery' } } });
  const { s, p } = setup();
  s.attachments = [{ cardId: 'test-tre', name: '测试诡计', targetType: 'location', targetId: p.location }];
  const r = play(s, p, '53009');
  ok('改变命运：弃掉场上的非弱点诡计', r.ok !== false && s.attachments.length === 0, s.attachments.length);
}
{
  E.registerContent({ cards: { 'test-tre2': { id: 'test-tre2', name: '测试诡计二', type: 'treachery' } } });
  const { s, p } = setup();
  const e = E.helpers.spawnEnemy(s, 'ghoul', p.location);
  e.health = 5;
  s.attachments = [{ cardId: 'test-tre2', name: '测试诡计二', targetType: 'enemy', targetId: e.id }];
  const r = play(s, p, '04313');
  ok('改变命运：可弃掉非精英敌人身上的诡计', r.ok !== false && s.attachments.length === 0, s.attachments.length);
}
{
  E.registerContent({ cards: { 'test-gun': { id: 'test-gun', name: '测试枪械', type: 'asset', traits: '道具. 枪械' } } });
  const { s, p } = setup();
  p.assetInstances = [{ id: 'test-gun', uses: 0, usesMax: 3 }];
  s.playTarget = 'test-gun';
  const r = play(s, p, '06161');
  ok('快速装填：把枪械子弹补满', r.ok !== false && p.assetInstances[0].uses === 3, p.assetInstances[0].uses);
}
{
  const { s, p } = setup();
  p.discard = ['01020', '01021'];
  const r = play(s, p, '06165');
  ok('搜刮补给：多张等级 0 卡牌时弹出选择', r.ok !== false && !!s.pendingChoice && s.pendingChoice.data.step === 'recoverDiscard', JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'rd:0' }, p.id, () => 0.2);
  ok('搜刮补给：选择的卡牌加入手牌', p.hand.indexOf('01020') >= 0 && p.discard.indexOf('01020') < 0, p.hand.join(','));
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);






