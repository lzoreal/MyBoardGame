/* 08501《亡命冰原》官方三部分专项测试。 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-eote-ice.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_08501;
const P = (x) => 'oa_08501_' + x;

function mk() { return E.createInitial([], () => 0.2, { scenario: 'oa_08501', investigators: ['detective'] }); }
function use(st, p, label) {
  const list = S.locationAbilitiesFor(st, st.locations[p.location], p) || [];
  const slot = list.findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到 ' + label + ' @' + p.location };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
function move(st, p, cid) { p.actions = 20; return E.act(st, { type: 'move', to: P(cid) }, p.id, () => 0.2); }

console.log('\n== Setup ==');
let st = mk();
let p = st.players[0];
eq('fidelity', S.fidelity, 'manual');
eq('start', st.start, P('08502'));
eq('13 个地点', Object.keys(st.locations).length, 13);
eq('part 1', st.flags.icePart, 1);
eq('act 1', st.act.cardId, '08521');
eq('agenda 1', st.agenda.cardId, '08518');
eq('9 名队员', st.flags.icePartners.length, 9);
eq('1 名空难死亡', st.flags.icePartners.filter((x) => x.status === 'dead').length, 1);
eq('8 名存活', st.flags.icePartners.filter((x) => x.status === 'alive').length, 8);
const inplay0 = Object.values(st.locations).filter((l) => l.inPlay).map((l) => l.cardId).sort();
eq('起始 6 地点（4 起始 + 2 相连）', inplay0, ['08502', '08503', '08504', '08505', '08506', '08507']);
eq('坠机点庇护 0', st.locations[P('08502')].shelter, 0);
eq('水晶洞穴庇护 8', st.locations[P('08514')].shelter, 8);

console.log('\n== 第一部分地图与庇护 ==');
ok('移动到危险道路', move(st, p, '08504').ok === true && p.location === P('08504'));
ok('移动到不稳定冰盖', move(st, p, '08505').ok === true && p.location === P('08505'));
ok('进入辽阔雪地并揭示', move(st, p, '08506').ok === true && st.locations[P('08506')].revealed === true);
ok('进入冰封荒原后岩石峭壁入场', move(st, p, '08507').ok === true && st.locations[P('08508')].inPlay === true);
eq('冰封荒原庇护 4', st.locations[P('08507')].shelter, 4);
eq('skull = -ceil(庇护/2)', S.tokenModifier(st, 'skull'), -2);
eq('cultist/tablet/elder_thing', [S.tokenModifier(st, 'cultist'), S.tokenModifier(st, 'tablet'), S.tokenModifier(st, 'elder_thing')], [-2, -3, -4]);

console.log('\n== 地点卡面能力 ==');
st = mk(); p = st.players[0];
p.stats = p.stats || {}; p.stats.int = 99;
const crash = use(st, p, '在残骸中搜寻');
ok('坠机点搜寻取得备用零件', crash.ok === true && st.flags.iceSupplies.indexOf('备用零件') >= 0, st.flags.iceSupplies.join(','));
st.flags.iceOnce = {}; p.clues = 0;
st.locations[P('08511')].inPlay = true; p.location = P('08511');
const cave = use(st, p, '矿物标本');
ok('严寒洞穴取得矿物标本并加冰霜', cave.ok === true && st.flags.iceSupplies.indexOf('矿物标本') >= 0 && st.flags.iceFrost === 1);

console.log('\n== 第一部分结算与第二部分 ==');
st = mk(); p = st.players[0];
ok('移动到危险道路', move(st, p, '08504').ok);
ok('移动到不稳定冰盖', move(st, p, '08505').ok);
ok('移动到辽阔雪地', move(st, p, '08506').ok);
st.locations[P('08506')].clues = 0;
const resign = use(st, p, '撤退并');
ok('无线索地点可扎营', resign.ok === true && !!st.pendingChoice);
eq('营地庇护值', st.flags.iceShelter, 4);
eq('第一部分结束选择', st.pendingChoice.id, 'icePart1End');
st.pendingChoice.choice = 'continue'; S.hooks.choiceResolved(st);
eq('进入第二部分', st.flags.icePart, 2);
eq('第二幕', st.act.cardId, '08526');
eq('第四议程', st.agenda.cardId, '08523');
eq('9 张面朝下卡牌', Object.keys(st.flags.iceHidden).length, 9);
eq('8 名 MIA', st.flags.icePartners.filter((x) => x.status === 'mia').length, 8);
eq('营地起始资源 = 庇护', p.resources, 4);
ok('营地有翻牌与撤退', S.locationAbilitiesFor(st, st.locations[p.location], p).length >= 2);

console.log('\n== 第二部分翻牌与谈判 ==');
st.flags.iceHidden[P('08506')] = { type: 'possessed', cardId: '08541', name: '艾米·肯斯勒博士' };
p.clues = 5; p.stats.int = 99;
const flip = use(st, p, '查看地点');
ok('翻开附身队员', flip.ok === true && st.enemies.some((e) => e.cardId === '08541'), flip.msg || '');
const foe = st.enemies.filter((e) => e.cardId === '08541')[0];
ok('谈判行动出现', S.locationAbilitiesFor(st, st.locations[p.location], p).some((a) => /谈判/.test(a.label)));
for (let i = 0; i < 2; i++) use(st, p, '谈判');
ok('达到 2/人 资源后救回', st.flags.iceRescued.indexOf('08541') >= 0 && !st.enemies.includes(foe), st.flags.iceRescued.join(','));
eq('胜利区记录', st.victoryDisplay.some((x) => x.id === '08541'), true);

console.log('\n== 第二部分结束与第三部分 ==');
p.location = st.flags.iceCamp;
const campOut = use(st, p, '在营地撤退');
ok('营地撤退', campOut.ok === true && !!st.pendingChoice);
st.pendingChoice.choice = 'continue'; S.hooks.choiceResolved(st);
eq('进入第三部分', st.flags.icePart, 3);
eq('第三幕', st.act.cardId, '08546');
eq('第七议程', st.agenda.cardId, '08544');
const nights = st.enemies.filter((e) => e.key === 'e08547');
eq('单人局 1 个渗出梦魇', nights.length, 1);
eq('8 张幻灵均分其下', nights[0].underCards.length, 8);
eq('营地无线索', st.locations[st.flags.iceCamp].clues, 0);
ok('营地 4 线索撤退行动', S.locationAbilitiesFor(st, st.locations[st.flags.iceCamp], p).some((a) => /4 个线索/.test(a.label)));

console.log('\n== 第三部分议程与结局 ==');
st.agenda.doom = 1;
E.helpers.addDoom(st, 1);
ok('邪灵现身翻出 1 张幻灵', st.enemies.some((e) => e.iceEidolon === true), st.enemies.map((e) => e.name).join(','));
eq('议程未推进', st.agenda.stage, 7);
st.enemies = [];
S.hooks.roundEnd(st);
ok('场上无幻灵进入结局 1', st.phase === 'ended' && st.resolution.result === 'win' && /结局1/.test(st.resolution.text), st.resolution && st.resolution.text);

st = mk(); p = st.players[0];
st.flags.iceCamp = P('08512'); st.flags.icePart = 3; st.flags.iceShelter = 7;
st.locations[P('08512')].inPlay = true;
st.locations[P('08512')].clues = 4;
p.clues = 4;
st.act = { stage: 3, cardId: '08546', max: 0, progress: 0, clues: 0 };
st.agenda = { stage: 7, cardId: '08544', doom: 0, max: 99 };
p.location = P('08512');
const flee = use(st, p, '4 个线索撤退');
ok('营地花 4 线索撤退', flee.ok === true && st.phase === 'ended' && /结局2/.test(st.resolution.text), st.resolution && st.resolution.text);

console.log('\n== 议程背面 ==');
st = mk();
S.hooks.agendaAdvanced(st, { stage: 2, from: 1 });
ok('冷遇背面生成疾行谬物', st.enemies.some((e) => e.key === 'e08515'));
st = mk();
st.locations[P('08514')].inPlay = true; st.locations[P('08514')].revealed = true;
S.hooks.agendaAdvanced(st, { stage: 3, from: 2 });
ok('深入白雪背面在最高庇护地点生成星之恐怖', st.enemies.some((e) => e.key === 'e08522' && e.location === P('08514')));
st = mk();
st.locations[P('08510')].inPlay = true; st.locations[P('08510')].revealed = true; st.locations[P('08510')].clues = 0;
S.hooks.agendaAdvanced(st, { stage: 4, from: 3 });
eq('没时间了选择最高庇护无线索地点', st.flags.iceCamp, P('08510'));
ok('全员撤退并进入第一部分结算', st.players.every((x) => x.resigned) && !!st.pendingChoice);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
