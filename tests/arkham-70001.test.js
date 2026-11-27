/* 70001 疯狂迷宫：单组模式 A 组三幕与 R1/R2 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
function eq(name, got, want) { ok(name, JSON.stringify(got) === JSON.stringify(want), JSON.stringify(got) + ' want ' + JSON.stringify(want)); }
global.window = {};
['arkham.js','arkham-pilot-pack.js','arkham-official-cards.js','arkham-official-card-effects.js','arkham-official-scenario-cards.js','arkham-scenario-dsl.js','arkham-official-core.js','arkham-official-all.js','arkham-official-70001.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const sc = E.SCENARIOS.oa_70001;
const mk = () => E.createInitial([], () => 0.1, { scenario: 'oa_70001', investigators: ['detective', 'scholar'] });
const start = (group) => {
  const st = mk();
  E.act(st, { type: 'choose', choice: group || 'A' }, st.players[0].id, () => 0.1);
  return st;
};

console.log('== 开局 ==');
{
  const st = start('A');
  eq('手工化', sc.fidelity, 'manual');
  eq('初始分组选项', mk().pendingChoice.options.map((o) => o.key), ['A', 'B', 'C']);
  eq('只有 1 个秘密之室', Object.keys(st.locations).length, 1);
  eq('开局在秘密之室', st.players.map((p) => p.location), ['oa_70001_70016', 'oa_70001_70016']);
  eq('第1幕', st.act.cardId, '70007');
  eq('议程卡（单组）', st.agenda.cardId, '70003');
  eq('议程毁灭上限 6', st.agenda.max, 6);
  eq('议程当前毁灭 0', st.agenda.doom, 0);
  eq('钥匙未控制', st.flags.lolKey.controlled, false);
  ok('神秘之钥在秘密之室场上', st.storyAssets.some((a) => a.cardId === '70040' && a.controller == null));
  ok('主调查员控制笔记', st.storyAssets.some((a) => a.cardId === '70039'));
  const keyAct = sc.locationAbilitiesFor(st, st.locations.oa_70001_70016, st.players[0]).find((a) => /神秘之钥/.test(a.label));
  ok('秘密之室可取钥匙', !!keyAct);
  Math.random = () => 0.1;
  keyAct.use(st, st.players[0]);
  eq('钥匙已被控制', st.flags.lolKey.controlled, true);
  ok('钥匙资产转为控制', st.storyAssets.some((a) => a.cardId === '70040' && a.controller === st.players[0].id));
}

console.log('== 第1幕推进 ==');
{
  const st = start();
  st.players.forEach((p) => { p.clues = 2; });
  st.flags.lolKey.controlled = true;
  sc.hooks.agendaAdvanced(st);
  eq('进入第2幕', st.act.cardId, '70011');
  eq('第2幕 4 个地点', Object.keys(st.locations).length, 5);
  eq('第2幕议程卡（单组）', st.agenda.cardId, '70005');
  eq('议程2毁灭上限 7', st.agenda.max, 7);
  const bad = start();
  sc.hooks.agendaAdvanced(bad);
  eq('无钥匙失败 R1', bad.pendingResolution && bad.pendingResolution.choices, ['R1']);
}

console.log('== 第2幕与第3幕 ==');
{
  const st = start();
  st.players.forEach((p) => { p.clues = 2; });
  st.flags.lolKey.controlled = true;
  sc.hooks.agendaAdvanced(st);
  st.agenda.doom = 7;
  st.flags.lolDiagramDoom = 4;
  sc.hooks.agendaAdvanced(st);
  eq('进入第3幕', st.act.cardId, '70015');
  eq('全员废弃仓库', st.players.map((p) => p.location), ['oa_70001_70032', 'oa_70001_70032']);
  const ix = st.enemies.find((e) => e.cardId === '70048');
  ok('艾克索多隆入场', !!ix);
  eq('艾克索多隆 18 血（2人）', ix && ix.maxHealth, 18);
  ix.health = 1;
  H.damageEnemy(st, ix, 1);
  eq('击败后进入 R2', st.pendingResolution && st.pendingResolution.choices, ['R2']);
  const bad = start();
  bad.players.forEach((p) => { p.clues = 2; });
  bad.flags.lolKey.controlled = true;
  sc.hooks.agendaAdvanced(bad);
  bad.agenda.doom = 7;
  bad.flags.lolDiagramDoom = 3;
  sc.hooks.agendaAdvanced(bad);
  eq('A 组 7+3 毁灭不足 11 → R1', bad.pendingResolution && bad.pendingResolution.choices, ['R1']);
}

console.log('== A 组腐朽图表补足 11 毁灭 ==');
{
  const st = start();
  st.players.forEach((p) => { p.clues = 2; });
  st.flags.lolKey.controlled = true;
  sc.hooks.agendaAdvanced(st);
  const p = st.players[0];
  p.location = 'oa_70001_70029'; p.clues = 0;
  st.locations.oa_70001_70029.clues = 0;
  const take = sc.locationAbilitiesFor(st, st.locations.oa_70001_70029, p).find((a) => /腐朽图表/.test(a.label));
  take.use(st, p);
  const diagram = st.storyAssets.find((a) => a.cardId === '70047');
  for (let i = 0; i < 4; i++) {
    const ab = sc.storyAbilityFor(st, diagram, p);
    ab.use(st, p);
    E.act(st, { type: 'choose', choice: 'lolFlip:0' }, p.id, () => 0.1);
  }
  eq('图表 4 点毁灭', st.flags.lolDiagramDoom, 4);
  st.agenda.doom = 7;
  sc.hooks.agendaAdvanced(st);
  eq('议程 7 + 图表 4 进入第3幕', st.act.cardId, '70015');
}

console.log('\n结果: ' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exitCode = 1;


