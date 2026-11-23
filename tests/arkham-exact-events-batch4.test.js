/* P2 第四批：已补全并验证的事件 */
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
const EXACT = ['53001', '01068'];
ok('第四批 2 张卡已精确化', EXACT.every((id) => P.cards[id].officialScript && P.cards[id].officialScript.partial === false), EXACT.join(','));

const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
const p = s.players[0];
s.chaos = ['+1'];
p.resources = 10;
p.actions = 10;
s.locations[p.location].clues = 1;
const e = E.helpers.spawnEnemy(s, 'ghoul', p.location);
e.health = 6;
e.fight = 2;
const script = P.cards['53001'].officialScript;
ok('鲜血失色：不使用 combat，改用 willpower 且 +2 伤害', script.action && script.action.stat === 'will' && script.mods.damage === 2 && script.mods.skill === 2, JSON.stringify(script));
p.hand.push('53001');
const r = E.act(s, { type: 'play', index: p.hand.length - 1 }, p.id, () => 0.2);
ok('鲜血失色：打出时受到 2 点伤害', r.ok !== false && p.damage === 2, p.damage);
ok('鲜血失色：攻击造成 3 点伤害（1+2）', e.health === 3, e.health);

const s2 = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
const p2 = s2.players[0];
p2.resources = 10;
p2.actions = 10;
const e2 = E.helpers.spawnEnemy(s2, 'ghoul', p2.location);
e2.fight = 3;
s2.playTarget = e2.id;
p2.hand.push('01068');
const r2 = E.act(s2, { type: 'play', index: p2.hand.length - 1 }, p2.id, () => 0.2);
ok('记忆抹消：所选敌人印刷文本视为空白', r2.ok !== false && e2.blankText === true, e2.blankText);
ok('记忆抹消：阶段结束恢复文本', (() => { E.runHooks('phaseStarted', s2); return e2.blankText === false; })());

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
