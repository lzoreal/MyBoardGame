/* 08648《疯狂之心》官方两部分专项测试：
   Part I 五封印流程；Part II 迷雾高塔与无名疯狂。 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-eote-heart.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_08648;
const P = (x) => 'oa_08648_' + x;
const SEALS = ['a', 'b', 'c', 'd', 'e'];
const ICE = { a: '08664', b: '08665', c: '08666', d: '08667', e: '08668' };
const ACT = { a: '08650', b: '08652', c: '08651', d: '08653', e: '08654' };

function scText(st) { return (st.resolution && st.resolution.text) || ''; }
function mk() { return E.createInitial([], () => 0.2, { scenario: 'oa_08648', investigators: ['detective'] }); }
function act(st, p, label) {
  const list = S.locationAbilitiesFor(st, st.locations[p.location], p) || [];
  const slot = list.findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到 ' + label + ' @' + p.location };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}

console.log('\n== Setup ==');
let st = mk();
let p = st.players[0];
eq('fidelity', S.fidelity, 'manual');
eq('start', st.start, P('08649'));
eq('16 个地点（门 + 15 设施）', Object.keys(st.locations).length, 16);
eq('15 个设施全部入场', Object.keys(st.locations).filter((k) => k !== P('08649') && st.locations[k].inPlay).length, 15);
eq('五枚封印在一边', SEALS.map((s) => st.flags.heartSeals[s]), ['setaside', 'setaside', 'setaside', 'setaside', 'setaside']);
eq('act 1', st.act.cardId, '08662');

console.log('\n== Part I：冰封地点取封印 ==');
p.stats.combat = 99; p.stats.int = 99; p.stats.will = 99; p.stats.agi = 99;
p.clues = 99; p.resources = 99;
for (const s of SEALS) {
  p.location = P(ICE[s]);
  S.hooks.enterLocation(st, { to: p.location });
  eq('揭示后 seal_' + s + ' 休眠在冰封地点', st.flags.heartSeals[s], 'dormant');
  const r = act(st, p, s === 'e' ? '取得 seal_e' : '取得 seal_' + s);
  ok('取得 seal_' + s + ' 控制权', r.ok === true && st.flags.heartSeals[s] === 'controlled', r.msg || '');
}
eq('五枚封印均由调查员控制', SEALS.filter((s) => st.flags.heartSeals[s] === 'controlled').length, 5);

console.log('\n== Part I：外环激活 ==');
for (const s of SEALS) {
  p.location = P(ACT[s]);
  p.clues = 99;
  const r = act(st, p, '激活 seal_' + s);
  ok('激活 seal_' + s, r.ok === true && st.flags.heartSeals[s] === 'active', r.msg || '');
}
eq('五枚封印全部激活', SEALS.filter((s) => st.flags.heartSeals[s] === 'active').length, 5);

console.log('\n== Part I：放上伊夸之门 ==');
p.location = P('08649');
p.clues = 99;
for (let i = 0; i < 5; i++) {
  if (st.flags.heartPart === 2) break;
  const r = act(st, p, '将一枚激活封印放到伊夸之门上');
  if (!r.ok) { ok('放上第 ' + (i + 1) + ' 枚封印', false, r.msg); break; }
  if (st.pendingChoice) {
    const c = st.pendingChoice;
    c.choice = c.options[0].key;
    S.hooks.choiceResolved(st);
  }
  ok('放上第 ' + (i + 1) + ' 枚封印', st.flags.heartPart === 2 || st.flags.heartGateSeals.length >= i + 1, st.flags.heartGateSeals.join(','));
}
eq('五枚封印触发第二部分', st.flags.heartPart, 2);
eq('第二部分幕卡', st.act.cardId, '08673');
eq('第二部分议程', st.agenda.cardId, '08671');
eq('5 座迷雾高塔', Object.keys(st.locations).filter((k) => st.locations[k].tower).length, 5);
eq('无名疯狂牌库 15', st.flags.heartNamelessPool + st.flags.heartNameless, 15);
ok('幻影已生成', (st.enemies || []).some((e) => e.key === 'e08680'));

console.log('\n== Part II：无名疯狂与高塔 ==');
S.hooks.doomPlaced(st, { doom: 1 });
eq('毁灭标记生成 1 张无名疯狂', st.flags.heartNameless, 1);
ok('无名疯狂不可伤害', (E.ENEMIES['e08679'] || {}).immuneDamage === true);
const towers = Object.keys(st.locations).filter((k) => st.locations[k].tower);
p.location = towers[0];
const atk = act(st, p, '攻击迷雾高塔');
ok('可以攻击迷雾高塔', atk.ok === true, atk.msg || '');
towers.forEach((k) => { st.locations[k].towerHealth = 0; st.locations[k].destroyed = true; });
S.hooks.roundEnd(st);
ok('全部高塔摧毁进入最终幻景', st.flags.heartFinale === true && st.act.cardId === '08681');
eq('终局仅剩门、四条坡道与隐秘隧道', Object.keys(st.locations).length, 6);
eq('四条巨大坡道', Object.keys(st.locations).filter((k) => st.locations[k].cardId === '08685').length, 4);
eq('调查员位于最左坡道', p.location, P('08685a'));
p.location = P('08686');
S.hooks.roundEnd(st);
ok('默认无计划且未知真相进入结局2', st.phase === 'ended' && st.resolution.result === 'win' && /结局2/.test(st.resolution.text || scText(st)));

console.log('\n== 最终幻景：计划达成结局1 ==');
st = mk(); p = st.players[0];
S.beginPartTwo(st);
Object.keys(st.locations).filter((k) => st.locations[k].tower).forEach((k) => { st.locations[k].towerHealth = 0; st.locations[k].destroyed = true; });
st.flags.heartKenslerPlan = true;
S.beginFinale(st);
p.location = P('08686');
S.hooks.roundEnd(st);
ok('有计划且高塔尽毁进入结局1', st.phase === 'ended' && st.resolution.result === 'win' && /结局1/.test(st.resolution.text || scText(st)));

console.log('\n== 最终幻景：坡道离开费用 ==');
st = mk(); p = st.players[0];
p.stats.agi = 99; p.actions = 20; p.clues = 1;
S.beginPartTwo(st);
Object.keys(st.locations).filter((k) => st.locations[k].tower).forEach((k) => { st.locations[k].towerHealth = 0; st.locations[k].destroyed = true; });
S.beginFinale(st);
p.clues = 1;
eq('调查员在最左坡道', p.location, P('08685a'));
const moveToRamp = E.act(st, { type: 'move', to: P('08685b') }, p.id, () => 0.2);
ok('离开坡道先询问额外费用', moveToRamp.ok === true && !!st.pendingChoice);
ok('费用选择含检定与花线索两项', st.pendingChoice.options.length >= 2 && /敏捷/.test(st.pendingChoice.options[0].label));
st.pendingChoice.choice = 'test|' + P('08685b');
S.hooks.choiceResolved(st);
eq('敏捷成功通过坡道', p.location, P('08685b'));
eq('坡道移动消耗 1 行动点', p.actions, 19);
p.location = P('08685a'); p.actions = 20; p.clues = 1;
E.act(st, { type: 'move', to: P('08685b') }, p.id, () => 0.2);
st.pendingChoice.choice = 'auto|' + P('08685b');
S.hooks.choiceResolved(st);
eq('花 1 线索自动通过坡道', p.location, P('08685b'));
eq('线索已支付', p.clues, 0);

console.log('\n== Part I 同地点双激活封印爆炸 ==');
st = mk(); p = st.players[0];
st.flags.heartSeals.a = 'active'; st.flags.heartSeals.b = 'active';
st.flags.heartSealOwner = { a: p.id, b: p.id };
p.location = P('08650');
S.hooks.roundEnd(st);
ok('同一地点两枚激活封印导致失败', st.phase === 'ended' && st.resolution.result === 'lose');

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
