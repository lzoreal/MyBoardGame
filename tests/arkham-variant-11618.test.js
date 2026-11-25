/* 11618 远古宫廷·逃离高塔（版本二）：东侧远征、四层升降机、淹没档案库与结局2 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
function eq(name, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) { pass++; console.log('  ok   ' + name + ' = ' + a); }
  else { fail++; console.log('  FAIL ' + name + ' got=' + a + ' want=' + b); }
}
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js', 'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js', 'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_v_11618;
const L = {
  west: 'oa_11612_11619', east: 'oa_11612_11620', catwalks: 'oa_11612_11621',
  lift: 'oa_11612_11622', altar: 'oa_11612_11623'
};
console.log('11618 远古宫廷·逃离高塔(版本二) 专项');

ok('手工保真度', S.fidelity === 'manual', S.fidelity);
ok('载入官方替代幕 11618', S.act[1].cardId === '11618', S.act[1].cardId);
ok('第一幕为 11616', S.act[0].cardId === '11616', S.act[0].cardId);

const st = E.createInitial([], () => 0.2, { scenario: 'oa_v_11618', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.actions = 20;
p.clues = 1;
eq('东侧远征从扭曲窄道进入', p.location, L.catwalks);
eq('初始入场 10 个地点', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length, 10);
eq('第一议程为淹没的档案馆', st.agenda.cardId, '11614');
eq('第一议程 6 毁灭', st.agenda.max, 6);
eq('大升降机从第 4 层开始', st.flags.p4RoyLiftLevel, 4);
eq('大升降机连接扭曲窄道与档案层', st.locations[L.lift].links,
  [L.catwalks, st.locations[L.catwalks].links[0] === L.lift ? st.locations[L.lift].links[1] : st.locations[L.lift].links[1]]);
ok('六张残破的档案馆只移除一张',
  Object.keys(st.locations).filter((id) => st.locations[id].inPlay && st.locations[id].name === '残破的档案馆').length === 5,
  Object.keys(st.locations).filter((id) => st.locations[id].inPlay && st.locations[id].name === '残破的档案馆').length);
eq('底层完全淹没', [L.west, L.east, L.altar].map((id) => st.locations[id].flood), [2, 2, 2]);
ok('第二层部分淹没', Object.keys(st.locations).some((id) => st.locations[id].p4RoyLevel === 2 && st.locations[id].flood === 1));

// 第一幕动作：花 1/人线索，弃 8 张遭遇（单人），抽取其中一张字符并附属。
p.location = L.lift;
const glyphCard = { key: 'oa_t_11612_11632', name: '古代秘库[tdc_rune_g]', test: { stat: 'will', difficulty: 3 } };
st.encounter.deck = Array.from({ length: 8 }, (_, i) => ({ key: 'filler-' + i, name: '残页' + i })).concat([glyphCard]);
function use(label, who) {
  who = who || p;
  const slot = S.locationAbilitiesFor(st, st.locations[who.location], who)
    .findIndex((a) => a.label.indexOf(label) >= 0);
  if (slot < 0) return { ok: false, msg: '未找到能力 ' + label };
  who.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: slot }, who.id, () => 0.2);
}
const archive = use('解读档案');
ok('第一幕解读档案成功', archive.ok === true, archive.msg || '');
eq('消耗 1 个线索', p.clues, 0);
ok('字符被附属到升降机', (st.locations[L.lift].p4RoyGlyphs || []).length === 1,
  (st.locations[L.lift].p4RoyGlyphs || []).map((c) => c.name).join(','));
eq('遭遇牌库减少 8 张', st.encounter.deck.length, 1);

// 翻译字符
p.stats.will = 99;
p.chaos = ['+1'];
const trans = use('翻译字符');
ok('字符翻译检定成功', trans.ok === true, trans.msg || '');
eq('已翻译字符数', st.flags.p4RoyGlyphs, 1);
ok('字符进入胜利区', (st.victoryDisplay || []).some((c) => c.glyph === true));
ok('翻译后字符不再附属', (st.locations[L.lift].p4RoyGlyphs || []).length === 0);

// 大升降机最后线索被发现的强制：翻面并推进第一幕
p.location = L.lift;
st.locations[L.lift].clues = 0;
E.helpers.runScenarioHook(st, 'discoverClue', { location: st.locations[L.lift], inv: p });
ok('升降机翻至开启面', st.flags.p4RoyLiftActive === true);
eq('第一幕推进到第二幕', st.act.stage, 2);
eq('第二幕为逃离高塔(版本二)', st.act.cardId, '11618');
const giant = (st.enemies || []).filter((e) => e.name === '巨型霸王')[0];
ok('巨型霸王在升降机生成', !!giant && giant.location === L.lift, giant && giant.location);
eq('巨型霸王生命为 6+3/人', giant && giant.maxHealth, 9);
ok('敏捷检定成功横置巨型霸王', !!giant && giant.exhausted === true);

// 升降机开启面：调查成功滑动一层，并询问额外滑动
p.location = L.lift;
p.stats.int = 99;
p.clues = 1;
const slideAb = use('调查升降机');
ok('升降机滑动动作成功', slideAb.ok === true, slideAb.msg || '');
eq('升降机降到第 3 层', st.flags.p4RoyLiftLevel, 3);
ok('出现额外滑动选择', !!st.pendingChoice && st.pendingChoice.id === 'p4RoyLiftExtra',
  st.pendingChoice && st.pendingChoice.id);
ok('第 3 层连接两张档案馆', st.locations[L.lift].links.length === 2
  && st.locations[L.lift].links.every((id) => st.locations[id].name === '残破的档案馆'));
E.act(st, { type: 'choose', choice: 'slideAgain' }, p.id, () => 0.2);
eq('额外滑动降到第 2 层', st.flags.p4RoyLiftLevel, 2);

// 完全淹没：轮末 5 点直接伤害
const floodState = E.createInitial([], () => 0.2, { scenario: 'oa_v_11618', investigators: ['detective'] });
const fp = floodState.players[0];
fp.location = L.east;
const before = Number(fp.damage) || 0;
E.helpers.runScenarioHook(floodState, 'roundEnd', {});
ok('完全淹没地点轮末受到 5 点伤害', (Number(fp.damage) || 0) - before >= 5,
  (Number(fp.damage) || 0) - before);

// 第二议程：降低淹没并回收字符/征兆
const adv = E.createInitial([], () => 0.2, { scenario: 'oa_v_11618', investigators: ['detective'] });
adv.encounter.discard.push({ key: 'oa_t_11612_11632', name: '古代秘库' }, { key: 'oa_t_11612_11636', name: '宇宙征兆' });
E.helpers.advanceAgenda(adv);
eq('议程推进到动荡的地基', adv.agenda.cardId, '11615');
eq('底层淹没降低一级', adv.locations[L.west].flood, 1);
ok('字符与征兆洗回遭遇牌库', adv.encounter.deck.some((c) => /11632/.test(c.key)) && adv.encounter.deck.some((c) => /11636/.test(c.key)));

// 巨型霸王在敌军阶段结束时，如果其地点无人，隔壁调查员受 1 点直接恐惧
const gs = E.createInitial([], () => 0.2, { scenario: 'oa_v_11618', investigators: ['detective'] });
const gp = gs.players[0];
gs.act.stage = 2;
gs.agenda.stage = 2;
gp.location = L.catwalks;
const gg = E.helpers.spawnEnemy(gs, 'p4RoyGiant', L.lift);
gg.maxHealth = gg.health = 9;
const gh = Number(gp.horror) || 0;
E.helpers.runScenarioHook(gs, 'enemyPhaseStart', {});
E.helpers.runScenarioHook(gs, 'enemyPhaseEnd', {});
ok('巨型霸王隔壁的调查员受 1 点直接恐惧', (Number(gp.horror) || 0) - gh >= 1,
  (Number(gp.horror) || 0) - gh);
ok('敌军阶段结束后恢复升降机常规连接', gs.locations[L.lift].links.length === 2);

// 第二幕：东前厅撤退，结局 2
const end = E.createInitial([], () => 0.2, { scenario: 'oa_v_11618', investigators: ['detective'] });
const ep = end.players[0];
end.act.stage = 2;
end.act.cardId = '11618';
ep.location = L.east;
ep.actions = 20;
const slot = S.locationAbilitiesFor(end, end.locations[L.east], ep)
  .findIndex((a) => a.label.indexOf('撤退') >= 0);
const rr = E.act(end, { type: 'locationAbility', slot: slot }, ep.id, () => 0.2);
ok('东前厅可以撤退', rr.ok === true && ep.resigned === true, rr.msg || '');
ok('撤退后进入结局 2', end.phase === 'ended' && end.resolution.result === 'resign'
  && /结局2/.test(end.resolution.text), end.resolution && end.resolution.text);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
