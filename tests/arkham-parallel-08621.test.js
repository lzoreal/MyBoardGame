/* 08621《古老者之城》官方 1:1 专项测试。 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(n, c, x) { if (c) { pass++; console.log('  ok   ' + n + (x === undefined ? '' : ' = ' + x)); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' = ' + x)); } }
function eq(n, a, b) { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + ' got=' + x + ' want=' + y); } }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-eote-ice.js', 'arkham-official-eote-mirage.js', 'arkham-official-eote-city.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_08621;
const P = (x) => 'oa_08621_' + x;

function mk(flags) { return E.createInitial([], () => 0.2, { scenario: 'oa_08621', investigators: ['detective'], flags: flags || {} }); }
function useAt(st, p, locId, label) {
  const list = S.locationAbilitiesFor(st, st.locations[locId], p) || [];
  const slot = list.findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到 ' + label + ' @' + locId };
  p.location = locId; p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, p.id, () => 0.2);
}
function choose(st, key) {
  const p = st.pendingChoice;
  if (!p) return;
  S.hooks.choiceResolved(st, { id: p.id, choice: key, inv: p.inv, data: p.data || null });
}
function give(st, key, n) {
  const ks = st.keys.filter((k) => k.key === key).slice(0, n);
  ks.forEach((k) => { k.holder = st.players[0].id; k.location = null; });
  return ks.length;
}

console.log('\n== Setup ==');
let st = mk();
let p = st.players[0];
eq('fidelity', S.fidelity, 'manual');
eq('17 个地点（16 城市景观 + 隐秘隧道）', Object.keys(st.locations).length, 17);
eq('16 张城市景观入场', Object.values(st.locations).filter((l) => l.inPlay).length, 16);
eq('隐秘隧道初始不在场', st.locations[P('08630')].inPlay, false);
eq('起始为左上角古代天文馆', st.start, P('08631'));
eq('起始地点已揭示', st.locations[P('08631')].revealed, true);
eq('16 把钥匙', st.keys.length, 16);
eq('每个城市景观 1 把钥匙', Object.values(st.locations).filter((l) => l.grid && st.keys.filter((k) => k.location === l.id).length === 1).length, 16);
eq('钥匙构成 2 套 8 种', ['skull', 'cultist', 'tablet', 'elder_thing', '0', '-1', '-2', '-3'].map((k) => st.keys.filter((x) => x.key === k).length), [2, 2, 2, 2, 2, 2, 2, 2]);
eq('第一幕 08624', st.act.cardId, '08624');
eq('议程一 08622 / 6', [st.agenda.cardId, st.agenda.max], ['08622', 6]);
eq('6 幕 2 议程', [S.act.length, S.agenda.length], [6, 2]);
eq('7 张遭遇（3 敌人 + 4 诡计）', S.encounters.length, 7);
eq('3 个敌人定义', Object.keys(S.enemies).length, 3);

console.log('\n== 版本起始位置 ==');
let st2 = mk({ cityVersion: 2 });
eq('版本二从右下角开始', st2.start, P('08632c'));
let st3 = mk({ cityVersion: 3 });
eq('版本三从左上角开始', st3.start, P('08631'));
let st1b = mk({ cityVersion: 1, cityStart: P('08637b') });
eq('版本一领队可选外层起点', st1b.start, P('08637b'));
eq('版本二第一幕 08625', st2.act.cardId, '08625');
eq('版本三第一幕 08626', st3.act.cardId, '08626');

console.log('\n== 混沌袋 ==');
let sk = st.keys.filter((k) => k.key === 'skull');
sk.forEach((k) => { k.holder = p.id; k.location = null; });
eq('skull = -控制钥匙数', S.tokenRules.skull(st, p), -2);
st.difficulty = 'hard';
eq('skull 困难额外 -2', S.tokenRules.skull(st, p), -4);
eq('cultist -2', S.tokenRules.cultist, -2);
eq('tablet -3 / 困难 -4', [(st.difficulty = 'easy', S.tokenRules.tablet(st)), (st.difficulty = 'hard', S.tokenRules.tablet(st))], [-3, -4]);
eq('elder_thing -4 / 困难 -5', [S.tokenRules.elder_thing({ difficulty: 'easy' }), S.tokenRules.elder_thing({ difficulty: 'hard' })], [-4, -5]);
eq('frost -2', S.tokenRules.frost, -2);
st.difficulty = 'easy';

console.log('\n== 钥匙与地点 ==');
let bridge = P('08632a');
let key = st.keys.filter((k) => k.location === bridge)[0];
st.locations[bridge].clues = 0; p.location = bridge;
let r = useAt(st, p, bridge, '快速：取走');
ok('无线索时可快速取钥匙', r.ok === true, r.msg || '');
ok('钥匙由调查员控制', key.holder === p.id && key.location === null);
st.locations[bridge].clues = 1;
let ab0 = S.locationAbilitiesFor(st, st.locations[bridge], p);
ok('有线索时不再提供取钥匙', !ab0.some((a) => /快速：取走/.test(a.label)));

console.log('\n== 议程快速能力 ==');
p.location = P('08633'); p.clues = 1;
let before = Object.values(st.locations).filter((l) => l.grid && l.revealed).length;
r = useAt(st, p, P('08633'), '查看同行/列');
ok('花费1线索查看', r.ok === true && p.clues === 0, r.msg || '');
ok('查看只记录信息，不永久揭示', !!st.flags.cityPeek && Object.values(st.locations).filter((l) => l.grid && l.revealed).length === before);
p.clues = 3;
r = useAt(st, p, P('08633'), '移动到同行/列');
ok('花费3线索进入地点选择', r.ok === true && !!st.pendingChoice, r.msg || '');
let moveKey = st.pendingChoice.options.filter((o) => o.key !== 'loc:' + P('08633'))[0].key;
choose(st, moveKey);
eq('移动到同行/列地点', p.location, moveKey.replace('loc:', ''));

console.log('\n== 第一幕研究 ==');
st = mk(); p = st.players[0];
give(st, 'elder_thing', 2); give(st, 'tablet', 2);
r = useAt(st, p, p.location, '研究了古老者的历史');
ok('旧日支配者钥匙研究', r.ok === true, r.msg || '');
eq('第一项研究记录', st.flags.cityResearch.elder_thing, true);
ok('尚未进入第二幕', st.act.stage === 1);
r = useAt(st, p, p.location, '了解了修格斯的起源');
ok('石板钥匙研究', r.ok === true, r.msg || '');
eq('第二幕 08627', [st.act.stage, st.act.cardId], [2, '08627']);
eq('隐秘隧道已揭示并入场', [st.locations[P('08630')].inPlay, st.locations[P('08630')].revealed], [true, true]);
let terror = st.enemies.filter((e) => e.cardId === '08641')[0];
ok('星之恐怖在隐秘隧道横置', !!terror && terror.location === P('08630') && terror.exhausted === true);
eq('星之恐怖 4/3，生命 3+3/人=6', [terror.fight, terror.evade, terror.health], [4, 3, 6]);
ok('庞大与猎手', terror.massive === true && terror.hunter === true);

console.log('\n== 隐秘隧道与结局1 ==');
st.players.forEach((x) => { x.location = P('08630'); });
st.locations[P('08630')].clues = 0;
S.hooks.enterLocation(st, { to: st.locations[P('08630')] });
eq('全员在隧道且无线索进入结局1', st.phase, 'ended');
eq('结局为胜利', st.resolution && st.resolution.result, 'win');

console.log('\n== 地点能力 ==');
st = mk(); p = st.players[0]; st.chaos = ['elder'];
bridge = P('08632a'); p.location = bridge; st.locations[bridge].clues = 1;
r = useAt(st, p, bridge, '石桥·战斗(4)');
ok('石桥战斗发现线索', r.ok === true && st.locations[bridge].clues === 0, r.msg || '');
p.location = P('08631'); give(st, '0', 2); let chaosN = st.chaos.length;
r = useAt(st, p, P('08631'), '天文图');
ok('天文馆加入“0”钥匙', r.ok === true && st.chaos.length === chaosN + 1 && st.flags.cityPhotos === true, r.msg || '');
p.location = P('08633'); give(st, '-2', 2); p.resources = 0; st.chaos.push('frost');
r = useAt(st, p, P('08633'), '壁画');
ok('圆柱塔抽2得2资源', r.ok === true && p.resources === 2 && st.flags.cityCarvings === true, r.msg || '');
p.location = P('08635'); give(st, '-3', 2);
r = useAt(st, p, P('08635'), '地图资料室');
ok('地图资料室3地点发现线索', r.ok === true && st.flags.cityMaps === true, r.msg || '');
p.location = P('08636'); give(st, '-1', 2); st.agenda.doom = 2;
r = useAt(st, p, P('08636'), '无顶堡垒');
ok('无顶堡垒移除1毁灭', r.ok === true && st.agenda.doom === 1, r.msg || '');
p.location = P('08638'); let rowKey = st.keys.filter((k) => !k.holder)[0]; rowKey.location = P('08635');
let spireBefore = st.keys.filter((k) => k.location === P('08638')).length;
r = useAt(st, p, P('08638'), '巨大尖顶');
ok('巨大尖顶移动本行钥匙', r.ok === true && st.keys.filter((k) => k.location === P('08638')).length === spireBefore + 1 && st.flags.citySpireUsed === true, r.msg || '');
p.location = P('08639a'); st.locations[P('08639a')].clues = 1;
r = useAt(st, p, P('08639a'), '埋没通路');
ok('埋没通路移动1线索', r.ok === true, r.msg || '');
p.location = P('08640a'); st.locations[P('08640a')].clues = 0;
st.keys.filter((k) => k.location).slice(0, 2).forEach((k, i) => { k.location = i ? P('08640b') : P('08637b'); });
r = useAt(st, p, P('08640a'), '古老者之庙');
ok('古老者之庙交换钥匙', r.ok === true && st.flags.cityTempleUsed === true, r.msg || '');

console.log('\n== 迷宫与强制效果 ==');
let lab = P('08634a'); p.location = lab;
st.keys.forEach((k) => { if (k.location === lab) k.location = null; });
st.keys[0].location = lab; st.keys[0].key = '-1';
eq('迷宫房间 -1 标记翻倍', S.tokenModifier(st, '-1', p), -1);
p.damage = 0; st.locations[P('08637a')].cardId = '08637'; p.location = P('08637a');
S.hooks.testResolved(st, { inv: p, token: 'frost', success: false });
eq('破败街道冰霜 1 伤害', p.damage, 1);
p.horror = 0; p.location = P('08640a');
S.hooks.testResolved(st, { inv: p, token: 'frost', success: false });
eq('古老者之庙冰霜 1 恐惧', p.horror, 1);

console.log('\n== 敌人与遭遇 ==');
st = mk(); p = st.players[0];
let benign = E.helpers.spawnEnemy(st, 'oa_e_08621_08642', p.location);
st.chaos = ['elder']; p.will = 8;
let pr = S.parleyFor(st, p, benign);
ok('和蔼的古老者谈判移出游戏', pr && pr.ok === true && st.enemies.indexOf(benign) < 0, (pr && pr.msg) || '');
eq('复苏的古老者 2/1/3 猎手', [E.ENEMIES.oa_e_08621_08643.fight, E.ENEMIES.oa_e_08621_08643.evade, E.ENEMIES.oa_e_08621_08643.health, E.ENEMIES.oa_e_08621_08643.hunter], [2, 1, 3, true]);
eq('4 张诡计卡号', S.encounters.filter((x) => x.cardId >= '08644').map((x) => x.cardId), ['08644', '08645', '08646', '08647']);
ok('真相开端/崩塌废墟/冻伤/附身均有实现', S.encounters.filter((x) => x.cardId >= '08644').every((x) => !!x.custom));
eq('议程二 08623 毁灭10 败北', [S.agenda[1].cardId, S.agenda[1].doom, S.agenda[1].lose], ['08623', 10, true]);

console.log('\n== 结果 ==');
console.log('  ' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
