/* P2 第七批：单一 ops 已完整覆盖的卡 */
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
const EXACT = ['06034', '04233', '08050', '03155', '08087', '07230', '05018', '99002', '04199', '08112'];
ok('第七批 10 张卡已精确化', EXACT.every((id) => P.cards[id].officialScript && P.cards[id].officialScript.partial === false), EXACT.join(','));

function setup() {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1', '0'];
  const p = s.players[0];
  p.resources = 10;
  p.actions = 10;
  return { s, p };
}
function play(s, p, id) {
  p.hand.push(id);
  return E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
}

{
  const { s, p } = setup();
  p.discard = ['06034', '06034'];
  const r = play(s, p, '06034');
  const bonus = (s.effects || []).filter((e) => e.source === '意外的发现' && e.stat === 'int')[0];
  ok('意外的发现：按弃牌堆同名卡获得 +2 智力', r.ok !== false && bonus && bonus.value === 2, JSON.stringify(bonus));
}
{
  const { s, p } = setup();
  p.actionsUsedTurn = 2;
  const r = play(s, p, '04233');
  ok('收获日：按已执行行动（含本行动）获得资源并结束回合', r.ok !== false && p.resources >= 13 && s.logs.some((x) => x.indexOf('收获日：按本回合已执行 3 个行动') >= 0), p.resources);
}
{
  const { s, p } = setup();
  p.assets = ['01020', '01041', '01058'];
  p.assetInstances = [{ id: '01020' }, { id: '01041' }, { id: '01058' }];
  const r = play(s, p, '08050');
  ok('欺骗制度：按三个不同职阶获得 3 资源', r.ok !== false && p.resources === 13, p.resources);
}
{
  const { s, p } = setup();
  p.horror = 3;
  const r = play(s, p, '03155');
  const fx = (s.effects || []).filter((e) => e.source === '战斗或逃跑');
  ok('战斗或逃跑：按 3 点恐惧给战力与敏捷 +3', r.ok !== false && fx.some((e) => e.stat === 'combat' && e.value === 3) && fx.some((e) => e.stat === 'agi' && e.value === 3), JSON.stringify(fx));
}
{
  const { s, p } = setup();
  const r = play(s, p, '08087');
  ok('狙击：登记下一次攻击符号标记视为 0', r.ok !== false && (s.effects || []).some((e) => e.kind === 'tokenTreatZero'), JSON.stringify(s.effects));
}
{
  const { s, p } = setup();
  s.chaos = ['bless', 'bless', 'curse', 'curse', 'curse', '+1'];
  const r = play(s, p, '07230');
  ok('恢复和谐：按 2 个 bless 移除 2 个 curse 并获 2 资源', r.ok !== false && s.chaos.filter((t) => t === 'curse').length === 1 && p.resources === 9, s.chaos.join(',') + '/' + p.resources);
}

{
  const { s, p } = setup();
  const r = play(s, p, '05018');
  ok('神秘乐曲：本阶段阻止密谋因毁灭阈值推进', r.ok !== false && s.flags.blockAgendaAdvance === true, s.flags.blockAgendaAdvance);
}
{
  const { s, p } = setup();
  const r = play(s, p, '99002');
  ok('迷魂之歌：本阶段阻止密谋因毁灭阈值推进', r.ok !== false && s.flags.blockAgendaAdvance === true, s.flags.blockAgendaAdvance);
}

{
  const { s, p } = setup();
  s.chaos = ['bless', '+1', '0'];
  const r = play(s, p, '04199');
  ok('危险预感：揭示并封印一个混乱标记，事件入场', r.ok !== false && (s.sealedTokens || []).length === 1 && (s.eventAssets || []).some((x) => x.cardId === '04199'), JSON.stringify(s.sealedTokens));
}
{
  const { s, p } = setup();
  const r = play(s, p, '08112');
  ok('再来一张：登记下一个负修正翻为正', r.ok !== false && s.flags.flipNextNegativeToken === true, s.flags.flipNextNegativeToken);
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);



