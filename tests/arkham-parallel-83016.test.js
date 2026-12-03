/* 83016 夜之乱臣：探索入口、梦境之间、伊扎法拉谈判 */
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
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-all.js', 'arkham-official-parallel.js',
  'arkham-official-core.js', 'arkham-official-dunwich.js',
  'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
  'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
  'arkham-official-fidelity.js', 'arkham-official-variants.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));

const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_83016;
const L = {
  dream: 'oa_83016_83022a', abyss: 'oa_83016_83023a', tunnel: 'oa_83016_83024a',
  stair: 'oa_83016_83025a', cave: 'oa_83016_83026a', entrance: 'oa_83016_83028'
};

const st = E.createInitial([], () => 0.2, { scenario: 'oa_83016', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
eq('手工保真度', S.fidelity, 'manual');
eq('开局在惊悚入口', p.location, L.entrance);
eq('深层梦境尚未入场', st.locations[L.abyss].inPlay, false);
eq('深渊之力起始 1', st.flags.deepForce, 1);

p.location = L.entrance;
const explore = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('探索入口翻开大深渊并移动', explore.ok === true && p.location === L.abyss, explore.msg || '');

p.location = L.entrance;
p.clues = 2;
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('两线索推进第二幕', st.act.stage, 2);

p.location = L.entrance;
p.clues = 1;
E.helpers.runScenarioHook(st, 'roundEnd', {});
eq('全员带线索进入第三幕', st.act.stage, 3);
eq('进入梦境之间', p.location, L.dream);
const boss = st.enemies.find((e) => e.key === 'oa_e_83016_83027a');
ok('伊扎法拉在梦境之间生成', !!boss && boss.location === L.dream);
eq('单人局伊扎法拉 10 生命', boss.health, 10);

p.stats.will = 99;
const talk = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('谈判消耗伊扎法拉', talk.ok === true && st.flags.nightNegotiated, talk.msg || '');
ok('伊扎法拉翻面并横置', boss.flipped === true && boss.exhausted === true);
const finish = E.act(st, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('趁消耗推进结局', finish.ok === true && st.phase === 'ended' && st.resolution.result === 'win');

const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_83016', investigators: ['detective'] });
const p2 = st2.players[0];
st2.chaos = ['+1'];
p2.clues = 2;
E.helpers.runScenarioHook(st2, 'agendaAdvanced', { stage: 2, from: 1 });
eq('议程翻面深渊之力 +1', st2.flags.deepForce, 2);
ok('议程翻面同时推进第一幕', st2.act.stage === 2);
E.helpers.runScenarioHook(st2, 'doomPlaced', { doom: 4 });
eq('第 4 个毁灭标记再增强', st2.flags.deepForce, 3);

const st3 = E.createInitial([], () => 0.2, { scenario: 'oa_83016', investigators: ['detective'] });
const p3 = st3.players[0];
const caveAb = (S.locationAbilitiesFor(st3, st3.locations[L.cave], p3) || [])[0];
ok('迷雾洞穴有意志/敏捷行动', !!caveAb && /迷雾/.test(caveAb.label));
p3.stats.agi = 99;
st3.flags.nightCaveMist = false;
caveAb.use(st3, p3);
ok('穿雾成功标记故事面', st3.flags.nightCaveMist === true);
const dreamAb = (S.locationAbilitiesFor(st3, st3.locations[L.dream], p3) || []).filter(a => /翻面/.test(a.label))[0];
ok('梦境之间有调查翻面能力', !!dreamAb);
dreamAb.use(st3, p3);
ok('梦境之间翻面后大深渊入场', st3.flags.nightDreamFlipped && st3.locations[L.abyss].inPlay !== false);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
