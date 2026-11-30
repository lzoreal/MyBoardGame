/* 51025《重返疯狂列车》1:1 验收：抽车厢/车头、换议程、火车机修工、列车主宰 */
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
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-dunwich.js',
  'arkham-official-fidelity.js', 'arkham-official-return-to.js',
  'arkham-official-return-to-locations.js', 'arkham-official-return-to-locations-extra.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const SC = E.SCENARIOS.oa_51025;
function init(ids) { return E.createInitial([], () => 0.2, { scenario: 'oa_51025', investigators: ids || ['detective'] }); }
function locByCard(state, card) {
  return Object.keys(state.locations).map((id) => state.locations[id]).find((l) => String(l.cardId) === String(card));
}
ok('51025 有 10 张车厢和 4 张车头', Object.values(SC.locations).filter((l) => /客车|卧车|餐车|特等车|货车|行李车厢/.test(l.name)).length === 10
  && Object.values(SC.locations).filter((l) => l.name === '车头').length === 4);
ok('51025 新增 51028/51029/51030 为独立地点', !!locByCard(init(), '51028') && !!locByCard(init(), '51029') && !!locByCard(init(), '51030'));
ok('51025 替换为 51026/51027 两张新议程', SC.agenda[0].id === '51026' && SC.agenda[1].id === '51027' && SC.agenda[0].doom === 2 && SC.agenda[1].doom === 2);

const st = init();
ok('开局随机抽 6 张车厢 + 1 张车头', st.trainOrder.length === 7, st.trainOrder.length);
ok('未抽中的车厢不进场', Object.values(st.locations).filter((l) => l.inPlay).length === 7);
ok('火车机修工开局放在一边', !!st.storyAssets.find((a) => a.code === '51031' && a.setAside && !a.location));
ok('列车主宰在遭遇牌库中', (st.encounter.deck || []).some((c) => c.id === '51026b' || c.name === '列车主宰'));

const left = st.trainOrder[0];
E.runOps(st, st.inv, [{ spawnLeftmost: 'theConductor' }], {});
const cond = st.enemies.find((e) => e.name === '列车主宰');
ok('列车主宰生成在最左边地点', !!cond && cond.location === left, cond && cond.location);
ok('列车主宰数值 3/4/3，伤害 2 恐惧 1', cond.fight === 3 && cond.health === 4 && cond.evade === 3 && cond.damage === 2 && cond.horror === 1);
E.runOps(st, st.inv, [{ removeLeftmost: { count: 1 } }], {});
ok('最左车厢离场时列车主宰向右移动而不是弃掉', !!st.enemies.find((e) => e.name === '列车主宰') && st.enemies.find((e) => e.name === '列车主宰').location === st.trainOrder[0], st.enemies.find((e) => e.name === '列车主宰') && st.enemies.find((e) => e.name === '列车主宰').location);

const eng = init();
const engineLoc = locByCard(eng, '51028');
engineLoc.inPlay = true; engineLoc.revealed = true;
eng.inv.location = engineLoc.id;
H.runScenarioHook(eng, 'enterLocation', { inv: eng.inv, location: engineLoc });
ok('车头不能被调查', engineLoc.noInvestigate === true);
const mechanic = eng.storyAssets.find((a) => a.code === '51031');
ok('揭示车头后火车机修工入场到车头', !!mechanic && mechanic.location === engineLoc.id && !mechanic.setAside, mechanic && mechanic.location);
const ab = SC.storyAbilityFor(eng, mechanic, eng.inv);
ok('火车机修工提供谈判行动', !!ab && /谈判/.test(ab.label), ab && ab.label);
eng.inv.actions = 3;
const parleyResult = ab && ab.use(eng, eng.inv, mechanic);
ok('火车机修工谈判可分别选意志/智力(4)', !!eng.pendingChoice
  && (eng.pendingChoice.options || []).map((o) => o.key).join(',') === 'will,int'
  && parleyResult && parleyResult.ok !== false, eng.pendingChoice && eng.pendingChoice.options.map((o) => o.label).join('/'));
eng.pendingChoice = null;

/* 51031 对非控制者开放：控制后同地点其他调查员可谈判发现线索 */
const duo = init(['detective', 'scholar']);
const duoEngine = locByCard(duo, '51028');
duoEngine.inPlay = true;
duo.players.forEach((p) => { p.location = duoEngine.id; });
H.runScenarioHook(duo, 'enterLocation', { inv: duo.players[1], location: duoEngine });
const mech2 = duo.storyAssets.find((a) => a.code === '51031');
const mate = duo.players[1];
const mateAb = SC.storyAbilityFor(duo, mech2, mate);
ok('非控制者也能看到火车机修工谈判按钮', !!mateAb && mateAb.label.indexOf('取得') >= 0, mateAb && mateAb.label);
mate.actions = 3;
mateAb.use(duo, mate, mech2);
duo.chaos = ['+1'];
E.act(duo, { type: 'choose', choice: 'int' }, mate.id);
ok('谈判成功取得火车机修工控制权', mech2.controller === mate.id && mech2.location === mate.location);

const ownerAb = SC.storyAbilityFor(duo, mech2, duo.players[0]);
ok('控制后其他调查员可谈判发现 1 线索', !!ownerAb && ownerAb.label.indexOf('发现 1 线索') >= 0, ownerAb && ownerAb.label);
duo.players[0].actions = 3;
duoEngine.clues = 2;
ownerAb.use(duo, duo.players[0], mech2);
E.act(duo, { type: 'choose', choice: 'int' }, duo.players[0].id);
ok('谈判成功发现线索', duo.players[0].clues >= 1);

duo.storyAssets = duo.storyAssets.filter((a) => a !== mech2);
SC.hooks.storyAssetLeftPlay(duo, { asset: mech2, inv: mate });
const mechBack = duo.storyAssets.find((a) => a.code === '51031');
ok('被弃掉时改为治愈、失去控制并横置',
  !!mechBack && mechBack.controller === null && mechBack.exhausted === true
  && mechBack.health === mechBack.maxHealth && mechBack.sanity === mechBack.maxSanity);

const torn = init();
const tornLeft = torn.trainOrder[0];
torn.inv.location = tornLeft;
torn.inv.assets = ['01020'];
torn.inv.clues = 2;
torn.locations[tornLeft].clues = 0;
torn.locations[tornLeft].victory = 1;
E.runOps(torn, torn.inv, [{ removeLeftmost: { count: 1 } }], {});
ok('51027 背面：该地点调查员被击败、支援进弃牌堆、线索清零', torn.inv.defeated === true
  && torn.inv.discard.includes('01020') && torn.inv.assets.length === 0 && torn.inv.clues === 0);
ok('51027 背面：无线索且有胜利的地点进胜利区', (torn.victoryDisplay || []).some((v) => v.source === 'location' && Number(v.victory) === 1));

const bag = init();
const baggage = locByCard(bag, '51030');
baggage.inPlay = true; bag.inv.location = baggage.id;
H.runScenarioHook(bag, 'enterLocation', { inv: bag.inv, location: baggage });
ok('行李车厢不能被调查', baggage.noInvestigate === true);

const d = init();
d.flags.conductorAttached = true;
SC.hooks.agendaAdvanced(d, { stage: 2, from: 1 });
ok('被击败附着的列车主宰在议程推进后重新出现', !!d.enemies.find((e) => e.name === '列车主宰') && !d.flags.conductorAttached);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
