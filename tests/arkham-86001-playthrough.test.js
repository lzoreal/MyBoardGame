/* 86001 单组完整通关：第一幕找枢纽 → 第二幕封印 → R1；以及终局击败外神 → R3。 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + ' = ' + extra); }
}
function eq(name, got, want) { ok(name, JSON.stringify(got) === JSON.stringify(want), JSON.stringify(got) + ' want ' + JSON.stringify(want)); }
global.window = {};
['arkham.js','arkham-pilot-pack.js','arkham-official-cards.js','arkham-official-card-effects.js','arkham-official-scenario-cards.js','arkham-scenario-dsl.js','arkham-official-all.js','arkham-official-86001.js','arkham-official-86001-epic.js','arkham-official-86001-assets.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const S = E.SCENARIOS.oa_86001;
const mk = (roster) => E.createInitial([], () => 0.2, { scenario: 'oa_86001', investigators: roster || ['detective', 'scholar'] });
function choose(st, key) { return E.act(st, { type: 'choose', choice: key }, st.pendingChoice.inv, () => 0.2); }
function resolveAwards(st) {
  let guard = 0;
  while (st.pendingChoice && st.pendingChoice.id === 'wogStoryAward' && guard < 8) {
    choose(st, 'take');
    guard++;
  }
}
function hub(st) { return st.storyAssets.find((a) => a.key === 'wogHub'); }
function addDoom(st, color, n) {
  st.flags.wogPending = { color: color, amount: n };
  st.agenda.doom = st.flags.wogTracks[color] || 0;
  H.addDoom(st, n);
}

console.log('== 单组第一幕 → 第二幕封印 → R1 ==');
{
  const st = mk();
  st.enemies = [];
  st.players[0].clues = 6;
  st.act.clues = 6;
  const a1 = H.advanceAct(st);
  ok('第一幕推进到第二幕', a1 && a1.ok, a1 && a1.msg);
  eq('枢纽入场', [st.act.cardId, hub(st).inPlay], ['86012', true]);

  const inv = st.players[0];
  inv.location = 'oa_86001_86016';
  inv.clues = 12;
  inv.stats.will = 20;
  st.rng = () => 0.99;
  for (let i = 0; i < 6 && !st.pendingResolution; i++) {
    const ab = S.locationAbilitiesFor(st, st.locations['oa_86001_86016'], inv).find((x) => /封印/.test(x.label));
    ok('仪式地提供封印能力 #' + (i + 1), !!ab);
    ab.use(st, inv);
    if (st.testFlow) {
      while (st.testFlow && st.testFlow.window == null && st.testFlow.stage !== 'done') E.act(st, { type: 'resolve' }, inv.id, () => 0.99);
      if (st.pendingChoice && st.pendingChoice.kind === 'testWindow') choose(st, 'pass');
    }
  }
  ok('枢纽达到 6/人', hub(st).clues >= 12, hub(st).clues);
  ok('进入 R1 结算', !!st.pendingResolution || (st.pendingChoice && st.pendingChoice.id === 'wogStoryAward'), st.phase + ' ' + (st.pendingChoice && st.pendingChoice.id));
  resolveAwards(st);
  eq('R1 结束', [st.phase, st.pendingResolution && st.pendingResolution.choices[0]], ['ended', 'R1']);
}

console.log('== 单组终局击败蓝色外神 → R3 ==');
{
  const st = mk();
  addDoom(st, 'blue', 6);
  addDoom(st, 'blue', 6);
  addDoom(st, 'blue', 6);
  eq('进入蓝色终局', st.flags.wogFinal, 'blue');
  const boss = st.enemies.find((e) => e.name === '西勒诺斯');
  ok('西勒诺斯生成', !!boss);
  H.damageEnemy(st, boss, 99);
  resolveAwards(st);
  eq('R3 结束', [st.phase, st.pendingResolution && st.pendingResolution.choices[0]], ['ended', 'R3']);
}

console.log('== 单人第一幕 → 第二幕封印 → R1 ==');
{
  const st = mk(['detective']);
  st.enemies = [];
  st.players[0].clues = 6;
  st.act.clues = 6;
  const a1 = H.advanceAct(st);
  ok('单人第一幕推进到第二幕', a1 && a1.ok, a1 && a1.msg);
  eq('单人枢纽入场', [st.act.cardId, hub(st).inPlay], ['86012', true]);

  const inv = st.players[0];
  inv.location = 'oa_86001_86016';
  inv.clues = 12;
  inv.stats.will = 20;
  st.rng = () => 0.99;
  for (let i = 0; i < 6 && !st.pendingResolution && !st.pendingChoice; i++) {
    const ab = S.locationAbilitiesFor(st, st.locations['oa_86001_86016'], inv).find((x) => /封印/.test(x.label));
    if (!ab) break;
    ab.use(st, inv);
    if (st.testFlow) {
      while (st.testFlow && st.testFlow.window == null && st.testFlow.stage !== 'done') E.act(st, { type: 'resolve' }, inv.id, () => 0.99);
      if (st.pendingChoice && st.pendingChoice.kind === 'testWindow') choose(st, 'pass');
    }
  }
  ok('单人枢纽达到 6', hub(st).clues >= 6, hub(st).clues);
  ok('单人进入 R1 结算', !!st.pendingResolution || (st.pendingChoice && st.pendingChoice.id === 'wogStoryAward'), st.phase);
  resolveAwards(st);
  eq('单人 R1 结束', [st.phase, st.pendingResolution && st.pendingResolution.choices[0]], ['ended', 'R1']);
}

console.log('\nRESULT ' + pass + ' pass / ' + fail + ' fail');
process.exit(fail ? 1 : 0);
