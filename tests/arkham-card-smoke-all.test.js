/* 520 张官方事件牌全量冒烟：逐张注册、入手、尝试打出，锁定“没有静默崩溃/漏结算” */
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
require(path.join(root, 'js', 'games', 'arkham-scenario-dsl.js'));
require(path.join(root, 'js', 'games', 'arkham-official-card-effects.js'));
const E = global.window.ArkhamEngine;
const P = global.window.ArkhamCardsPack;
const events = Object.values(P.cards).filter((c) => c.type === 'event');

/* 这些牌在官方规则下有额外打出条件，空白状态本来就打不出，单独列为已知条件牌。 */
const CONDITIONAL = new Set(['10017', '60161', '60525', '01083', '04034', '11090', '06245', '02225', '60524', '10078', '03191', '03265', '10099', '10045', '05229', '07301', '05110', '52003', '50008', '60114', '12052', '60466', '08110', '08108', '60465', '10030', '10113', '60567', '51009', '11086', '11087', '10115', '07154', '08084', '08085', '02307', '03270', '03150', '03156', '03263', '05014', '60112', '60122', '60472', '60473', '12026', '05315', '11054', '11063', '09105', '07160', '07161', '03030', '60528', '12082', '03016', '02151', '09012', '09013', '09061', '03029', '09066', '09053', '04200', '06160', '09116', '04234', '09069', '07020', '03106', '06234', '60423', '02153', '08079', '10074', '08036', '05037', '09087', '09095', '06023', '03306', '05231', '60480']);

let played = 0, refused = 0, thrown = 0, skippedWeak = 0;
const bad = [];

function isWeakness(c) {
  return c.weakness || /弱点|weakness/i.test(String(c.subtype || '') + ' ' + String(c.traits || ''));
}

for (const c of events) {
  if (isWeakness(c)) { skippedWeak++; continue; }
  try {
    E.registerContent({ cards: { [c.id]: Object.assign({}, c, { cost: 0 }) } });
    const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
    const p = s.players[0];
    const at = p.location;
    p.resources = 20;
    p.stats = { combat: 20, agi: 20, will: 20, int: 20 };
    p.damage = 0;
    p.horror = 0;
    s.chaos = ['+1', '+1', '+1', '+1', '+1'];
    s.enemies.push({
      id: 'smoke-e1', name: '测试敌人', health: 20, fight: 2, evade: 2,
      damage: 1, horror: 1, location: at, engaged: true, exhausted: false,
      traits: ['怪物', '人形', '精英']
    });
    if (s.locations[at]) s.locations[at].clues = 4;
    p.hand.push(c.id);
    const idx = p.hand.indexOf(c.id);
    const r = E.act(s, { type: 'play', index: idx }, p.id, () => 0.2);
    if (r && r.ok === false) {
      refused++;
      if (!CONDITIONAL.has(c.id)) bad.push(c.id + ' ' + c.name + ' 拒绝: ' + (r.msg || r.reason || ''));
    } else {
      played++;
      const consumed = p.hand.indexOf(c.id) < 0 || (s.pendingChoice && s.pendingChoice.id) || (s.pendingResolution && s.pendingResolution.id);
      if (!consumed) bad.push(c.id + ' ' + c.name + ' 打出后未消耗/未挂起结算');
    }
  } catch (e) {
    thrown++;
    bad.push(c.id + ' ' + c.name + ' 抛错: ' + e.message);
  }
}

ok('520 张事件牌全部登记', events.length === 520, events.length);
ok('全部事件牌都有可执行脚本', events.every((c) => c.officialScript && (c.officialScript.ops || c.officialScript.action || c.officialScript.test || c.officialScript.manual)), events.filter((c) => !c.officialScript).length + ' 缺失');
if (bad.length) console.log(bad.join('\\n')); ok('非弱点事件牌逐张可执行', thrown === 0 && bad.length === 0, thrown + ' 抛错 / ' + bad.length + ' 异常');
ok('条件牌之外全部能打出', refused === CONDITIONAL.size, refused + ' 拒绝');
ok('弱点牌单独归组', skippedWeak === 9, skippedWeak);
ok('实际覆盖 428 张可打出牌', played === 428, played);
if (bad.length) console.log('\n异常明细:\n' + bad.slice(0, 30).join('\n'));

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);












































