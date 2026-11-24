/* Read or Die（90004）手工化测试 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
[
  'arkham.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js',
  'arkham-official-aon.js', 'arkham-official-read-or-die.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_90004;
const IDS = ['02048', '02049', '02050', '02051', '02052', '02053', '02054', '02056'];
const init = (ids) => E.createInitial([], () => 0.1, { scenario: 'oa_90004', investigators: ids || ['scholar'] });

/* 开局 */
{
  const s = init();
  const p = s.players[0];
  ok('剧本已手工化', SC.fidelity === 'manual' && SC.name === '死亡阅读');
  ok('8 个校园地点全部开局在场', IDS.every((id) => s.locations[id] && s.locations[id].inPlay));
  ok('黛西在奥恩图书馆', p.id === 'scholar' && p.location === '02050');
  ok('死书之灵在奥恩图书馆，横置未交战',
    s.enemies.some((e) => e.key === 'rodNamer' && e.location === '02050' && e.exhausted && !e.engaged));
  ok('议程 12 毁灭、计划 0 线索', s.agenda.max === 12 && s.act.clues === 0);
  ok('亨利·阿米蒂奇由黛西控制并给 2 个额外手槽',
    s.storyAssets.some((a) => a.key === 'rodArmitage' && a.controller === 'scholar')
    && p.handSlots === 4);
  ok('“爵士”马利根在科学大楼且无人控制',
    s.storyAssets.some((a) => a.key === 'rodJazz' && a.location === '02056' && !a.controller));
  const hidden = Object.keys(s.flags.rodHidden || {}).reduce((n, id) => n + s.flags.rodHidden[id].length, 0);
  ok('4 张非弱点书籍被分置在离奥恩最远的地点', hidden === 4 && s.flags.rodTomesSetAside === 4);
  ok('广场没有面朝下玩家卡', (s.flags.rodHidden['02048'] || []).length === 0);
  ok('黛西起手 5 张且牌库无遗留书籍',
    p.hand.length === 5 && p.deck.every((id) => !/书籍|Tome/i.test(String((E.CARDS[id] || {}).traits || ''))));
}

/* 双人站位 */
{
  const s = init(['scholar', 'detective']);
  ok('其他调查员从广场出发，黛西在奥恩',
    s.players[0].location === '02050' && s.players[1].location === '02048');
}

/* 地点快速能力 */
{
  const s = init();
  const p = s.players[0];
  p.location = '02051';
  p.clues = 1;
  const ab = SC.locationAbilitiesFor(s, s.locations['02051'], p)[0];
  ok('有隐藏卡的地点提供快速取回能力', !!ab && ab.cost === 0);
  const before = s.flags.rodHidden['02051'].length;
  const r = E.act(s, { type: 'locationAbility', slot: 0 }, 'scholar');
  ok('花 1 线索把 1 张面朝下卡洗回牌库',
    r.ok && s.flags.rodHidden['02051'].length === before - 1 && p.clues === 0 && p.deck.length > 0);
}

/* 奥术屏障、锁门、直接伤害 */
{
  const s = init();
  const p = s.players[0];
  p.location = '02049';
  p.stats.will = 20;
  s.chaos = ['+1'];
  s.locations['02049'].rodBarrier = true;
  const r = E.act(s, { type: 'move', to: '02050' }, 'scholar', () => 0.9);
  ok('奥术屏障意志4成功：弃屏障、扣1行动并完成移动',
    r.ok && p.location === '02050' && !s.locations['02049'].rodBarrier
    && p.actions === 2 && p.actionsUsedTurn === 1);
}
{
  const s = init();
  const p = s.players[0];
  p.location = '02051';
  p.clues = 1;
  s.locations['02051'].rodLocked = true;
  s.locations['02051'].noInvestigate = true;
  ok('锁住的门使地点不能调查并提供第二个地点行动',
    s.locations['02051'].noInvestigate
    && SC.locationAbilitiesFor(s, s.locations['02051'], p).length === 2);
  E.act(s, { type: 'locationAbility', slot: 1 }, 'scholar');
  ok('破门/撬锁先进入二选一', s.pendingChoice && s.pendingChoice.id === 'rodPickLock');
  p.stats.combat = 20;
  s.chaos = ['+1'];
  E.act(s, { type: 'choose', choice: 'combat' }, 'scholar', () => 0.9);
  ok('武力4成功打开锁住的门',
    !s.locations['02051'].rodLocked && !s.locations['02051'].noInvestigate);
}
{
  const s = init();
  const p = s.players[0];
  p.assets = ['01032'];
  p.horror = 0;
  E.helpers.takeDamage(s, p, 2);
  const beforeDirect = p.damage;
  s.flags.rodAforgomon = true;
  E.helpers.takeDamage(s, p, 2);
  ok('阿福戈蒙之光让所有伤害变成直接伤害', beforeDirect === 0 && p.damage === 2);
}

/* 死书之灵 */
{
  const s = init();
  const p = s.players[0];
  const n = s.enemies.find((e) => e.key === 'rodNamer');
  ok('死书之灵 2/2/3，精英猎手，不可击败',
    n.fight === 2 && n.evade === 2 && n.maxHealth === 3 && n.hunter && n.elite && n.cannotDefeat);
  ok('未满 4 本书时不能谈判',
    (E.act(s, { type: 'parley', enemy: n.id }, 'scholar').msg || '').indexOf('4') >= 0);
  p.assets = ['01031', '01035', '01042', '01070'];
  p.location = '02050';
  p.stats.will = 20;
  s.chaos = ['elder_sign'];
  const r = E.act(s, { type: 'parley', enemy: n.id }, 'scholar', () => 0.9);
  ok('4 本书谈判难度 10（18-2×4）并推进计划',
    r.ok && s.lastTest.difficulty === 10 && s.pendingResolution
    && s.pendingResolution.choices[0] === 'R1');
  n.health = 0;
  E.helpers.damageEnemy(s, n, 0);
  ok('将要被击败时改为完全治愈、横置并回奥恩',
    n.health === 3 && n.location === '02050' && n.exhausted && !n.engaged);
}

/* 遭遇与结局 */
{
  const s = init();
  ok('遭遇池 32 张，覆盖官方 10 个遭遇组', s.encounter.deck.length === 32);
  const names = s.encounter.deck.map((c) => c.name);
  ['未来的幻象', '帷幕之外', '教徒', '犹格-索托斯的巫师', '夜鹰', '远古的邪恶', '锁住的门', '伊斯观测者', '力量的献礼']
    .forEach((name) => ok('遭遇包含：' + name, names.indexOf(name) >= 0));
  ok('R1 为胜利、R2 为失败', SC.resolutions.R1.result === 'win' && SC.resolutions.R2.result === 'lose');
  ok('剧情参考：骷髅按书籍数负修正', SC.tokenRules.skull(s) <= -1);
  const p = s.players[0];
  p.assets = ['01031', '01035', '01042', '01070'];
  s.resolution = { result: 'win', text: 'R1' };
  s.victoryPoints = 2;
  SC.hooks.end(s);
  ok('R1 经验取胜利区与场上书籍数的较高值', s.xpAward === 4);
}

console.log('\n' + pass + '/' + (pass + fail) + ' 通过');
if (fail) process.exitCode = 1;
