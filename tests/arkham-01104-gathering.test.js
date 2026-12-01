/* 01104 聚集于此：官方 1:1 专项回归 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) { if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); } else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); } }
function eq(name, got, want) { ok(name, JSON.stringify(got) === JSON.stringify(want), 'got=' + JSON.stringify(got) + ' want=' + JSON.stringify(want)); }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-core.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const S = E.SCENARIOS.official_gathering;
const rng = () => 0.2;

function make(n) {
  return E.createInitial([], rng, {
    scenario: 'official_gathering',
    investigators: n === 2 ? ['detective', 'scholar'] : ['detective'],
    difficulty: 'standard'
  });
}

/* ---------- 设置 ---------- */
{
  const st = make(2);
  eq('起始地点为书房', st.inv.location, 'og_study');
  eq('书房入场', st.locations.og_study.inPlay, true);
  ['og_hallway', 'og_attic', 'og_cellar', 'og_parlor'].forEach((id) => {
    eq(id + ' 设置时放在一边', st.locations[id].inPlay, false);
  });
  eq('第一幕 2 线索/人', st.act.clues, 4);
  eq('书房没有初始连接', st.locations.og_study.links.length, 0);
}

/* ---------- 第一幕推进 ---------- */
{
  const st = make(1);
  st.inv.clues = 2;
  const advanced = E.act(st, { type: 'advanceAct' }, st.inv.id, rng).state;
  eq('引擎推进第一幕后走廊入场', advanced.locations.og_hallway.inPlay, true);
  eq('引擎推进第一幕后阁楼入场', advanced.locations.og_attic.inPlay, true);
  eq('引擎推进第一幕后地窖入场', advanced.locations.og_cellar.inPlay, true);
  eq('引擎推进第一幕后客厅入场', advanced.locations.og_parlor.inPlay, true);
  eq('引擎推进第一幕后调查员在走廊', advanced.inv.location, 'og_hallway');
  eq('引擎推进第一幕后没有书房连接', advanced.locations.og_study.links.length, 0);
}

/* ---------- 直接钩子兼容 ---------- */
{
  const st = make(1);
  S.hooks.actAdvanced(st, { stage: 2 });
  eq('走廊入场', st.locations.og_hallway.inPlay, true);
  eq('阁楼入场', st.locations.og_attic.inPlay, true);
  eq('地窖入场', st.locations.og_cellar.inPlay, true);
  eq('客厅入场', st.locations.og_parlor.inPlay, true);
  eq('调查员移到走廊', st.inv.location, 'og_hallway');
  eq('书房门打开后没有连接', st.locations.og_study.links.length, 0);
}

/* ---------- 阁楼/地窖强制 ---------- */
{
  const st = make(1);
  st.locations.og_attic.inPlay = true;
  st.locations.og_cellar.inPlay = true;
  const inv = st.players[0];
  S.hooks.enterLocation(st, { inv, location: st.locations.og_attic });
  eq('进入阁楼受 1 恐惧', inv.horror, 1);
  S.hooks.enterLocation(st, { inv, location: st.locations.og_cellar });
  eq('进入地窖受 1 伤害', inv.damage, 1);
}

/* ---------- 丽塔 ---------- */
{
  const st = make(1);
  S.hooks.actAdvanced(st, { stage: 3 });
  const lita = (st.storyAssets || []).find((a) => a.key === 'lita');
  ok('第二幕推进后丽塔进入客厅', !!lita && lita.location === 'og_parlor');
  eq('丽塔入场时无人控制', lita.controller, null);
  st.players[0].location = 'og_parlor';
  const ab = S.storyAbilityFor(st, lita, st.players[0]);
  ok('丽塔未被控制时可谈判', !!ab && /谈判/.test(ab.label));
  eq('谈判花费 1 行动', ab && ab.cost, 1);
}

/* ---------- 朦胧之雾 ---------- */
{
  const st = make(1);
  const inv = st.players[0];
  const loc = st.locations.og_study;
  const card = { id: '01168', name: '朦胧之雾' };
  H.runEncounterEffect('om_obscuring_fog', st, card, rng, inv);
  const fog = (st.attachments || []).filter((a) => a.cardId === '01168');
  eq('朦胧之雾附属到地点', fog.length, 1);
  eq('朦胧之雾使隐蔽 +2', S.shroudModifier(st, inv, loc, loc.shroud), 4);
  S.hooks.investigate(st, { success: true, location: loc });
  eq('成功调查后弃掉朦胧之雾', (st.attachments || []).filter((a) => a.cardId === '01168').length, 0);
}

/* ---------- 客厅撤退 ---------- */
{
  const st = make(2);
  st.locations.og_parlor.inPlay = true;
  st.players.forEach((p) => { p.location = 'og_parlor'; });
  st.inv.location = 'og_parlor';
  const first = E.act(st, { type: 'resign' }, st.players[0].id, rng).state;
  ok('第一名调查员可在客厅撤退', first.players[0].resigned === true);
  first.inv = first.players[1];
  first.players[1].location = 'og_parlor';
  const second = E.act(first, { type: 'resign' }, first.players[1].id, rng).state;
  eq('全员撤退进入 R3_FAIL', second.resolution && second.resolution.key, 'R3_FAIL');
  eq('R3_FAIL 为幸存者推进', second.resolution && second.resolution.result, 'win');
}

console.log('\n通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
