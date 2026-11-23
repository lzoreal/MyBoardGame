/* 首批精确化核心事件：效果逐项落地 */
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

function play(id) {
  const def = Object.assign({}, P.cards[id], { cost: 0 });
  E.registerContent({ cards: { [id]: def } });
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = ['+1'];
  s.players[0].resources = 10;
  s.players[0].actions = 10;
  s.players[0].hand.push(id);
  const r = E.act(s, { type: 'play', index: s.players[0].hand.indexOf(id) }, s.players[0].id, () => 0.2);
  return { s, r, p: s.players[0] };
}

const EXACT = ['01024', '01036', '01043', '01056', '01065', '01080', '01085'];
ok('7 张卡已完成逐项复核', EXACT.every((id) => P.cards[id].officialScript && P.cards[id].officialScript.partial === false), EXACT.join(','));

const blast = play('01024');
ok('炸药爆破造成 3 点伤害', blast.r && blast.r.ok !== false && blast.p.damage === 3, blast.p.damage);
ok('炸药爆破进入弃牌堆', blast.p.discard.indexOf('01024') >= 0);

const mind = play('01036');
const mindCtx = { inv: mind.p, statKey: 'combat', base: 0, bonus: 0, difficulty: 0 };
E.applyEffectsToTest(mind.s, mindCtx);
ok('心胜于物：战斗基础值改用智力', mindCtx.base === E.helpers.totalStat(mind.s, mind.p, 'int'), mindCtx.base);
const mindAgi = { inv: mind.p, statKey: 'agi', base: 0, bonus: 0, difficulty: 0 };
E.applyEffectsToTest(mind.s, mindAgi);
ok('心胜于物：敏捷基础值改用智力', mindAgi.base === E.helpers.totalStat(mind.s, mind.p, 'int'), mindAgi.base);

const research = play('01043');
ok('隐秘的研究：目标调查员抽 3 张', research.p.hand.length === 8, research.p.hand.length);

const cheat = play('01056');
ok('老千手法：下一个负修正翻正', cheat.s.flags && cheat.s.flags.flipNextNegativeToken === true, JSON.stringify(cheat.s.flags));

const ward = play('01065');
ok('守护结界：取消遭遇并受 1 点恐惧', ward.s.flags && ward.s.flags.cancelLastEncounter === true && ward.p.horror === 1, ward.p.horror + '/' + JSON.stringify(ward.s.flags));

const lucky = play('01080');
ok('运气好：下一次检定 +2', (lucky.s.effects || []).some((e) => e.kind === 'testBonus' && e.value === 2 && e.scope === 'nextTest'), JSON.stringify(lucky.s.effects));

const will = play('01085');
ok('生存意志：本回合检定不揭示标记', (will.s.effects || []).some((e) => e.kind === 'skipToken' && e.scope === 'turn'), JSON.stringify(will.s.effects));

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
