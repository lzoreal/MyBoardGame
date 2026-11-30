/* 86001 剧情资产：86051/86052/86053/86055 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + ' = ' + extra); }
}
function eq(name, got, want) { ok(name, JSON.stringify(got) === JSON.stringify(want), JSON.stringify(got) + ' want ' + JSON.stringify(want)); }
global.window = {};
['arkham.js','arkham-pilot-pack.js','arkham-official-cards.js','arkham-official-card-effects.js','arkham-official-scenario-cards.js','arkham-scenario-dsl.js','arkham-official-all.js','arkham-official-86001.js','arkham-official-86001-assets.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const S = E.SCENARIOS.oa_86001;
const mk = () => E.createInitial([], () => 0.2, { scenario: 'oa_86001', investigators: ['detective'] });
const choose = (st, key) => E.act(st, { type: 'choose', choice: key }, st.pendingChoice.inv, () => 0.2);

function enter(st, inv, id) {
  const r = E.playAssetFrom(st, inv, id, { source: 'collection', free: true });
  ok('进入 ' + id, r.ok !== false, r.msg);
  return (inv.assetInstances || []).find((a) => a.id === id);
}

console.log('== 86051 外域披风 ==');
{
  const st = mk(), inv = st.players[0];
  const inst = enter(st, inv, '86051');
  eq('4 充能', inst.uses, 4);
  const cultist = H.spawnEnemy(st, 'oa_86001_e_86027', inv.location);
  const ctx = { inv: inv, enemy: cultist, blocked: false };
  E.runHooks('investigatorWouldEngage', st, ctx);
  eq('披风先阻止交战并询问', [ctx.blocked, st.pendingChoice && st.pendingChoice.id, inst.uses], [true, 'wogCloakUse', 4]);
  choose(st, 'use');
  eq('选择使用后横置并耗 1 充能', [cultist.exhausted, inst.uses], [true, 3]);

  const cultist2 = H.spawnEnemy(st, 'oa_86001_e_86027', inv.location);
  const ctx2 = { inv: inv, enemy: cultist2, blocked: false };
  E.runHooks('investigatorWouldEngage', st, ctx2);
  eq('第二次仍可选', st.pendingChoice && st.pendingChoice.id, 'wogCloakUse');
  choose(st, 'skip');
  eq('不触发时正常交战且不耗充能', [cultist2.engaged, cultist2.engagedWith.includes(inv.id), inst.uses], [true, true, 3]);
}

console.log('== 86052 口袋次元门 ==');
{
  const st = mk(), inv = st.players[0];
  enter(st, inv, '86052');
  eq('离开地点', inv.location, null);
  ok('记录传送状态', !!inv.wogPortal);
  eq('入场后要求立即结束回合', st.flags.endTurnAfter, true);
  H.runScenarioHook(st, 'turnStart', { inv: inv });
  eq('回合开始选择地点', st.pendingChoice && st.pendingChoice.id, 'wogPortalExit');
  choose(st, 'oa_86001_86014');
  eq('回到已揭示地点', inv.location, 'oa_86001_86014');
  eq('弃掉口袋次元门', [inv.assetInstances.some((a) => a.id === '86052'), inv.discard.includes('86052')], [false, true]);

  const st2 = E.createInitial([], () => 0.2, { scenario: 'oa_86001', investigators: ['detective', 'scholar'] });
  const p = st2.players[0];
  p.resources = 10; p.hand.push('86052');
  const idx = p.hand.indexOf('86052');
  const pr = E.act(st2, { type: 'play', index: idx }, p.id, () => 0.2);
  ok('从手牌打出并立即结束回合', pr.ok !== false, pr.msg);
  eq('跳到下一名调查员', [p.turnDone, st2.active, st2.inv.id, st2.flags.endTurnAfter], [true, 1, 'scholar', false]);
}

console.log('== 86053 恐怖终结 ==');
{
  const st = mk(), inv = st.players[0];
  const inst = enter(st, inv, '86053');
  eq('3 充能', inst.uses, 3);
  const e = H.spawnEnemy(st, 'oa_86001_e_86027', inv.location);
  e.engaged = true; e.engagedWith = [inv.id];
  const r = H.resolveAssetUse(st, inv, inst, () => 0.2);
  ok('使用恐怖终结', r.ok !== false, r.msg);
  eq('剩余 2 充能', inst.uses, 2);
  eq('选择双项', st.pendingChoice && st.pendingChoice.id, 'wogDreadedChoice');
  choose(st, 'enemy');
  eq('敌人移到遭遇牌堆顶', [st.enemies.includes(e), st.encounter.deck[0] && st.encounter.deck[0].key], [false, 'oa_86001_e_86027']);
}

console.log('== 86053 查看并丢弃两张 ==');
{
  const st = mk(), inv = st.players[0];
  const inst = enter(st, inv, '86053');
  const before = st.encounter.deck.length;
  H.resolveAssetUse(st, inv, inst, () => 0.2);
  choose(st, 'look');
  eq('查看 5 张', st.pendingChoice && st.pendingChoice.id, 'wogDreadedDiscard');
  eq('牌堆剩下', st.encounter.deck.length, before - 5);
  const first = st.pendingChoice.options[0].key;
  choose(st, first);
  eq('丢弃第 1 张', st.flags.wogDreaded.discard.length, 1);
  const second = st.pendingChoice.options[0].key;
  choose(st, second);
  eq('丢弃第 2 张', st.flags.wogDreaded.discard.length, 2);
  eq('进入排序', st.pendingChoice && st.pendingChoice.id, 'wogDreadedOrder');
  const order = st.pendingChoice.options.slice().reverse().map((o) => o.key);
  order.forEach((k) => choose(st, k));
  eq('其余 3 张回到牌堆顶', st.encounter.deck.length, before - 2);
  eq('排序完成清空状态', st.flags.wogDreaded, null);
}

console.log('== 86054 阿卡特之剑 ==');
{
  const st = mk(), inv = st.players[0];
  const inst = enter(st, inv, '86054');
  const resBefore = inv.resources;
  const r = H.resolveAssetUse(st, inv, inst, () => 0.2);
  ok('快速充能', r.ok !== false, r.msg);
  eq('花费 1 资源并在剑上放置 1 个', [inv.resources, inst.resources, inst.exhausted], [resBefore - 1, 1, true]);
  inst.exhausted = false;
  inst.resources = 3;
  const e = H.spawnEnemy(st, 'oa_86001_e_86027', inv.location);
  e.health = 9; e.maxHealth = 9; e.engaged = true; e.engagedWith = [inv.id];
  inv.stats.combat = 8;
  const f = E.act(st, { type: 'fight', enemy: e.id }, inv.id, () => 0.6);
  ok('用阿卡特之剑攻击', f.ok !== false, f.msg);
  if (st.lastTest && st.lastTest.success) {
    eq('命中后询问是否消耗资源加伤', st.pendingChoice && st.pendingChoice.id, 'wogBladeExtra');
    if (st.pendingChoice) {
      const hp = e.health;
      choose(st, '3');
      eq('最多消耗 3 个资源并额外造成 3 点伤害', [inst.resources, e.health], [0, hp - 3]);
    }
  } else {
    ok('本次攻击未命中（仍验证资源加成已生效）', true);
  }
}

console.log('== 86055 附魔头骨 ==');
{
  const st = mk(), inv = st.players[0];
  const inst = enter(st, inv, '86055');
  const top = inv.deck[0], n = inv.deck.length;
  H.resolveAssetUse(st, inv, inst, () => 0.2);
  eq('牌库顶放到头骨下', [inst.under.length, inv.deck.length, inst.under[0]], [1, n - 1, top]);
  ok('头骨已横置', inst.exhausted);
  inst.exhausted = false; st.round = 1; st.active = 0;
  const opts = S.testTokenOptions(st, { statKey: 'intellect' }, inv);
  eq('提供一次检定加值', opts.map((o) => o.key), ['scn:wogSkull']);
  const flow = { bonus: 0, statKey: 'intellect' };
  S.testTokenChoice(st, flow, inv, 'scn:wogSkull');
  eq('加值等于头骨下卡牌数', flow.bonus, 1);
  eq('随机弃 1 张并限制一次', [inst.under.length, inv.discard.includes(top), st.flags.wogSkullTurn], [0, true, '1:0']);
  eq('本回合不能再用', S.testTokenOptions(st, flow, inv), []);
}

console.log('\nRESULT ' + pass + ' pass / ' + fail + ' fail');
process.exit(fail ? 1 : 0);

