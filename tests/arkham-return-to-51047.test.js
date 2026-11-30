/* 51047《重返毁灭之地》1:1 验收：替换山脚/上山道路、分岔路/迷幻小路池、额外移除、内奥米 */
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
const SC = E.SCENARIOS.oa_51047;
const HAW = E.SCENARIOS.oa_02062;
function init() { return E.createInitial([], () => 0.2, { scenario: 'oa_51047', investigators: ['detective'] }); }
function locByCard(state, card) {
  return Object.keys(state.locations).map((id) => state.locations[id]).find((l) => String(l.cardId) === String(card));
}
const st = init();
ok('51047 用 51048/51049 替换山脚和上山道路', !!locByCard(st, '51048') && !!locByCard(st, '51049'));
ok('51050/51051 若未被移除则开局不在场', ['51050', '51051'].every((c) => {
  const l = locByCard(st, c); return !l || l.inPlay === false;
}));
const pools = ['02285', '02286', '02287', '02288', '51050', '02289', '02290', '02291', '02292', '51051'];
const poolInState = pools.filter((c) => locByCard(st, c));
const poolAssets = st.storyAssets.filter((a) => a.key && (pools.indexOf(a.key) >= 0 || pools.indexOf(String((st.locations[a.key] || {}).cardId || '')) >= 0));
ok('两种地点各保留 3 张 = 6 张放在一边', poolAssets.length === 6, poolAssets.length);
ok('两种地点各随机移除 2 张 = 4 张不在场', poolInState.length === 6, poolInState.length);
ok('山脚/上山道路的旧主动调查能力已移除', !st.locations[locByCard(st, '51048').id].ability && !st.locations[locByCard(st, '51049').id].ability
  && !(SC.locationAbilities && (SC.locationAbilities[locByCard(st, '51048').id] || SC.locationAbilities[locByCard(st, '51049').id])));
ok('内奥米·欧巴尼恩放在一边', !!st.storyAssets.find((a) => a.code === '51052' && a.setAside));
ok('第 1 部分：无“内奥米罩着你”日志时不进入 Part 1，队长不获得线索', st.inv.clues === 0, st.inv.clues);
st.inv.clues = 0;
const beforeBranch = Object.keys(st.locations).filter((id) => st.locations[id].inPlay && st.locations[id].cardId !== '51048').length;
H.gainClues(st, st.inv, 1, locByCard(st, '51048'));
const afterBranch = Object.keys(st.locations).filter((id) => st.locations[id].inPlay && st.locations[id].cardId !== '51048').length;
ok('山脚发现线索后花费线索并放置 1 张分岔路', st.inv.clues === 0 && afterBranch === beforeBranch + 1, st.inv.clues + '/' + afterBranch);
const pathLoc = locByCard(st, '51049');
pathLoc.inPlay = true; pathLoc.revealed = true;
const beforePath = Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length;
H.gainClues(st, st.inv, 1, pathLoc);
const afterPath = Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length;
ok('上山道路发现线索后花费线索并放置 1 张迷幻小路', st.inv.clues === 0 && afterPath === beforePath + 1, st.inv.clues + '/' + afterPath);

const camp = init();
camp.inv.location = locByCard(camp, '51048').id;
camp.inv.resources = 10;
camp.inv.actions = 2;
camp.inv.actionsUsedTurn = 3;
H.runScenarioHook(camp, 'enterLocation', { inv: camp.inv, location: { id: 'fake51050', cardId: '51050', name: '废弃营地' } });
ok('废弃营地：本轮 3 个行动失去 6 资源', camp.inv.resources === 4, camp.inv.resources);

const lakeState = init();
const fakeLake = { id: 'fake51051', cardId: '51051', name: '无底湖泊', inPlay: true, revealed: true };
lakeState.inv.location = 'fake51051';
lakeState.inv.actions = 2;
const doom0 = Number(lakeState.agenda.doom) || 0;
H.runScenarioHook(lakeState, 'enterLocation', { inv: lakeState.inv, location: fakeLake });
ok('无底湖泊：剩余 2 个行动放置 1 毁灭', Number(lakeState.agenda.doom) === doom0 + 1, lakeState.agenda.doom);

const lakeLow = init();
lakeLow.inv.location = 'fake51051';
lakeLow.inv.actions = 1;
const doomLow = Number(lakeLow.agenda.doom) || 0;
H.runScenarioHook(lakeLow, 'enterLocation', { inv: lakeLow.inv, location: fakeLake });
ok('无底湖泊：剩余 1 个行动不放置毁灭', Number(lakeLow.agenda.doom) === doomLow, lakeLow.agenda.doom);

/* 官方日志来源：The House Always Wins 救出彼得 → R3，记录“内奥米罩着”。 */
const haw = E.createInitial([], () => 0.2, { scenario: 'oa_02062', investigators: ['detective'] });
haw.flags.peterLine = true;
haw.flags.peterControlled = true;
ok('House Always Wins 救出彼得进入 R3', HAW.resignResolution(haw) === 'R3', HAW.resignResolution(haw));
ok('R3 记录“内奥米罩着”并记录摩尔根被绑架', HAW.resolutions.R3.flags.naomiBack === true
  && HAW.resolutions.R3.flags.morganKidnapped === true);
ok('R1/R2 不记录“内奥米罩着”', !HAW.resolutions.R1.flags.naomiBack && !HAW.resolutions.R2.flags.naomiBack);
const hawEnd = E.createInitial([], () => 0.2, { scenario: 'oa_02062', investigators: ['detective'] });
hawEnd.flags.peterLine = true;
hawEnd.flags.peterControlled = true;
E.act(hawEnd, { type: 'resign' }, hawEnd.inv.id);
ok('带彼得撤退按 R3 结算并写入“内奥米罩着”', hawEnd.phase === 'ended'
  && hawEnd.resolution.key === 'R3' && hawEnd.flags.naomiBack === true && hawEnd.flags.morganKidnapped === true,
 hawEnd.resolution && hawEnd.resolution.key);

/* 51052：剧本日志“内奥米罩着”时才可加入牌组；+1 智力/战斗；取消并重抽反应。 */
const joined = E.createInitial([], () => 0.2, { scenario: 'oa_51047', investigators: ['detective'], flags: { naomiBack: true } });
ok('内奥米罩着时开局询问队长加入谁', joined.pendingChoice && joined.pendingChoice.id === 'rt51047-naomi-join', joined.pendingChoice && joined.pendingChoice.id);
ok('选择加入前不发放第 1 部分线索', joined.inv.clues === 0, joined.inv.clues);
E.act(joined, { type: 'choose', choice: 'join:' + joined.inv.id }, joined.inv.id);
ok('选择后 51052 进入调查员牌组且不再放在一边', joined.inv.deck.indexOf('51052') >= 0
  && !joined.storyAssets.some((a) => String(a.code) === '51052'), joined.inv.deck.length);
ok('选择加入后不获得第 1 部分线索', joined.inv.clues === 0, joined.inv.clues);

const skipped = E.createInitial([], () => 0.2, { scenario: 'oa_51047', investigators: ['detective'], flags: { naomiBack: true } });
E.act(skipped, { type: 'choose', choice: 'skip' }, skipped.inv.id);
ok('不加入时队长获得第 1 部分 1 线索，内奥米仍放在一边', skipped.inv.clues === 1
  && skipped.storyAssets.some((a) => String(a.code) === '51052'), skipped.inv.clues);

const three = E.createInitial([], () => 0.2, { scenario: 'oa_51047', investigators: ['detective', 'scholar', 'medium'], flags: { naomiBack: true } });
ok('3 人局不加入时队长获得第 1 部分 2 个线索', E.act(three, { type: 'choose', choice: 'skip' }, three.inv.id) && three.inv.clues === 2, three.inv.clues);
joined.inv.assets.push('51052');
joined.inv.assetInstances.push({ id: '51052', exhausted: false });
const intBefore = Number(joined.inv.stats.int) || 0;
ok('内奥米提供 +1 智力与 +1 战斗', H.totalStat(joined, joined.inv, 'int') === intBefore + 1
  && H.totalStat(joined, joined.inv, 'combat') === (Number(joined.inv.stats.combat) || 0) + 1);
const flow = { statKey: 'int', token: '-2', tokenSymbol: false, rng: (() => { let n = 0; return () => [0.1, 0.9][n++ % 2]; })(), opts: {}, scNow: {} };
const opt = SC.testTokenOptions(joined, flow, joined.inv).find((o) => o.key === 'scn:naomi');
ok('内奥米反应只在智力/战斗检定且非自动失败时出现', !!opt && opt.label.indexOf('取消并重抽') >= 0);
SC.testTokenChoice(joined, flow, joined.inv, 'scn:naomi');
ok('使用后内奥米横置并换了一个标记', joined.inv.assetInstances.find((a) => a.id === '51052').exhausted === true && flow.token !== '-2');
ok('本次检定记住被取消的标记，供再次出现时取消', flow.canceledToken === '-2');
ok('同一轮不能再次使用已横置的内奥米', !SC.testTokenOptions(joined, flow, joined.inv).some((o) => o.key === 'scn:naomi'));

/* 连续多次揭示同一被取消标记：内奥米必须一直取消到出现不同标记。 */
joined.inv.assetInstances.find((a) => a.id === '51052').exhausted = false;
const chain = { statKey: 'int', token: '-2', tokenSymbol: false, opts: {}, scNow: {} };
const oldPick = H.pickToken;
let picks = ['-2', '-2', '0'];
H.pickToken = () => picks.shift();
SC.testTokenChoice(joined, chain, joined.inv, 'scn:naomi');
H.pickToken = oldPick;
ok('第三次及更多次揭示被取消标记时继续取消并重抽', chain.token === '0' && chain.canceledToken === '-2', chain.token);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);

