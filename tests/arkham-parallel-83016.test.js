/* 83016《夜之乱臣》官方开罗探索 / 双面伊札法拉专项测试。 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-eote-heart.js', 'arkham-official-eote-night.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_83016;
const P = (x) => 'oa_83016_' + x;
const CAMP = P('83037'), ENTRANCE = P('83028'), DREAM = P('83022a');

function mk() { return E.createInitial([], () => 0.2, { scenario: 'oa_83016', investigators: ['detective'] }); }
function use(st, p, label) {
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
eq('start', st.start, CAMP);
eq('14 个地点', Object.keys(st.locations).length, 14);
eq('探索牌堆 13 张', st.flags.nightExplore.length, 13);
eq('深渊之力 0', st.flags.nightForce, 0);
eq('act 1', st.act.cardId, '83019');
eq('agenda 1', st.agenda.cardId, '83017');
ok('营地有探索与谈判', S.locationAbilitiesFor(st, st.locations[CAMP], p).length >= 2);

console.log('\n== 探索直到惊悚入口 ==');
p.stats = p.stats || {};
p.stats.will = 99; p.stats.int = 99; p.stats.agi = 99; p.stats.combat = 99;
p.clues = 99;
for (let i = 0; i < 13 && st.act.stage === 1; i++) {
  const r = use(st, p, '探索');
  if (!r.ok) { ok('第 ' + (i + 1) + ' 次探索', false, r.msg); break; }
}
eq('找到入口后进入第二幕', st.act.stage, 2);
ok('惊悚入口已入场', st.locations[ENTRANCE].inPlay === true);

console.log('\n== 踏进入口 ==');
p.location = ENTRANCE;
p.clues = 99;
const enter = use(st, p, '全员踏进入口');
ok('全员在入口并花线索进入梦境', enter.ok === true, enter.msg || '');
eq('进入第三幕', st.act.stage, 3);
eq('调查员在梦境之间', p.location, DREAM);
const boss = (st.enemies || []).filter((e) => e.key === 'e83027a')[0];
ok('伊札法拉生成', !!boss && boss.location === DREAM, boss && boss.health);
eq('单人局 10 生命', boss.health, 10);

console.log('\n== 谈判伊札法拉 ==');
st.flags.nightForce = 5;
p.stats.will = 99;
const talk = boss.actionAbility.custom(st, p, boss, null, () => 0.2);
ok('谈判成功翻面', talk.ok === true && boss.flipped === true && st.flags.nightNegotiated === true);
st.flags.nightEvidence = ['killedNightmare', 'cutRetreat', 'angeredLord'];
const finish = use(st, p, '推进结局');
ok('满足条件进入结局3', finish.ok === true && st.phase === 'ended' && st.resolution.result === 'win');

console.log('\n== 兄弟会与深渊之力 ==');
st = mk(); p = st.players[0];
st.flags.nightForce = 2;
eq('skull = -深渊之力', S.tokenModifier(st, 'skull'), -2);
st.flags.nightExplore = ['oa_83016_83039'];
p.location = CAMP;
const exp = use(st, p, '探索');
ok('探索到代赫舒尔沙漠', exp.ok === true && p.location === P('83039'), exp.msg || '');
ok('莱拉在代赫舒尔沙漠生成', (st.enemies || []).some((e) => e.cardId === '83031a' && e.location === P('83039')));
const ab = S.locationAbilitiesFor(st, st.locations[p.location], p).filter((a) => /谈判 莱拉/.test(a.label))[0];
ok('有莱拉谈判行动', !!ab);
p.hand = [];
const parley = ab.use(st, p);
ok('无手牌时谈判失败提示', parley.ok === false, parley.text || '');

console.log('\n== 议程与深渊之力 ==');
st = mk();
S.hooks.doomPlaced(st, { doom: 4 });
eq('第 4 毁灭标记增强 1', st.flags.nightForce, 1);
S.hooks.doomPlaced(st, { doom: 8 });
eq('第 8 毁灭标记再增强 1', st.flags.nightForce, 2);
S.hooks.agendaAdvanced(st, { stage: 2, from: 1 });
ok('第二议程生成黑法老的信使', (st.enemies || []).some((e) => e.key === 'e83030'));

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
