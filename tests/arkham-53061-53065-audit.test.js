/* 53061《重返破碎永世》/53062–53065：1:1 边界专项 */
const path = require('path');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra != null ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra != null ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js',
 'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
 'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
 'arkham-official-tde-06168.js', 'arkham-official-tde-06206.js', 'arkham-official-tde-06247.js',
 'arkham-official-tde-06286.js', 'arkham-official-tde-06333.js', 'arkham-official-fidelity.js',
 'arkham-official-variants.js', 'arkham-official-return-to.js', 'arkham-official-return-to-locations.js',
 'arkham-official-return-to-locations-extra.js'].forEach((f) => require(path.join(__dirname, '..', 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const SC = () => E.SCENARIOS.oa_53061;
const BASE = () => E.SCENARIOS.oa_04314;
const UNKNOWN = 'oa_t_53061_53065';
const rng = () => 0.2;
function game(n) { return E.createInitial([], rng, { scenario: 'oa_53061', investigators: n === 2 ? ['detective', 'scholar'] : undefined }); }
function choose(st, choice) { return E.act(st, { type: 'choose', choice: choice }, st.pendingChoice.inv, rng); }
function node(st, id) { return st.locations[id]; }
function moveTo(st, p, id) {
  st.locations[id].inPlay = true;
  st.locations[id].revealed = true;
  st.locations[id].links = ['04324'];
  if (st.locations['04324'].links.indexOf(id) < 0) st.locations['04324'].links.push(id);
  p.actions = 3;
  return E.act(st, { type: 'move', to: id }, p.id, rng);
}

console.log('53061 重返破碎永世');
let st = game();
eq('继承基础 04314', SC().returnToOf, 'oa_04314');
eq('基础剧本已手工化', SC().fidelity, 'manual');
eq('地点总数 14（基础 11 + 新 3）', Object.keys(st.locations).length, 14);
ok('无自动层错位地点键', Object.keys(st.locations).every((id) => id.indexOf('oa_53061_rt_') < 0));
eq('新地点 53062', node(st, '53062').name, '塞拉伊诺大图书馆');
eq('53062 数值', [node(st, '53062').shroud, node(st, '53062').clues].join('/'), '3/3');
eq('53063 数值', [node(st, '53063').shroud, node(st, '53063').clues].join('/'), '5/3');
eq('53064 数值', [node(st, '53064').shroud, node(st, '53064').clues].join('/'), '4/2');
eq('53063/53064 是破碎地点', node(st, '53063').traits + '/' + node(st, '53064').traits, '破碎/破碎');
eq('53062 是异界地点', node(st, '53062').traits, '异界');

eq('探索牌库恰好 4 张', st.explorationDeck.length, 4);
eq('探索牌库为四张单面异界地点',
  st.explorationDeck.map((c) => c.id).sort().join(','),
  ['04327', '04328', '04329', '53062'].sort().join(','));
eq('探索牌库无诡计', st.explorationDeck.filter((c) => c.kind !== 'location').length, 0);
eq('53063/53064 开局放在一边', node(st, '53063').inPlay + '/' + node(st, '53064').inPlay, 'false/false');
eq('53062 开局不在场', node(st, '53062').inPlay, false);
eq('只有枢纽开局在场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay !== false).join(','), '04324');

eq('遭遇牌库基础 31 + 53065 两张', st.encounter.deck.length, 33);
eq('53065 恰好 2 张', st.encounter.deck.filter((c) => String(c.cardId || c.id) === '53065').length, 2);
eq('遭遇表无自动占位低语', SC().encounters.filter((c) => c.key === 'oa_g_53061_1').length, 0);
eq('遭遇表无旧 53065 占位', SC().encounters.filter((c) => String(c.key) === 'oa_t_53061_53065' && String(c.cardId || c.id) === '53065').length, 1);
eq('53065 使用自定义效果', SC().encounters.find((c) => String(c.key) === UNKNOWN).effect, 'rt53061UnknowablePast');
eq('53065 数量 2', SC().encounters.find((c) => String(c.key) === UNKNOWN).quantity, 2);
eq('基础四幕继承', SC().act.length, 4);
eq('基础三议程继承', SC().agenda.length, 3);

/* 53062：移动后反应，放毁灭并查看/弃掉遭遇牌库顶。 */
st = game();
let p = st.players[0];
moveTo(st, p, '53062');
ok('移动到 53062 弹出反应', st.pendingChoice && st.pendingChoice.id === 'rt53061_great_hall');
eq('反应四选一', st.pendingChoice.options.map((o) => o.key).join(','), 'encounter,exploration,player,skip');
eq('未选择前不放毁灭', node(st, '53062').doom, 0);
let top = st.encounter.deck[st.encounter.deck.length - 1];
choose(st, 'encounter');
eq('选择后放 1 毁灭', node(st, '53062').doom, 1);
eq('查看遭遇牌库顶后进入弃牌选择', st.pendingChoice.id, 'rt53061_great_hall_discard');
ok('牌库顶名称可读', /时间侵蚀|破碎纪元|世界之间|蔓延黑暗|不可知的过去|妖术|低语/.test(st.pendingChoice.text), st.pendingChoice.text);
choose(st, 'discard');
eq('弃掉遭遇牌库顶', st.encounter.discard[st.encounter.discard.length - 1].id, top.id);
eq('遭遇牌库减少 1', st.encounter.deck.length, 32);
eq('弃牌不额外放毁灭', node(st, '53062').doom, 1);

/* 53062：探索成功进入时也触发反应；跳过则不放毁灭。 */
st = game();
p = st.players[0];
p.actions = 3;
st.explorationDeck = [{ kind: 'location', id: '53062' }];
top = st.encounter.deck[st.encounter.deck.length - 1];
E.act(st, { type: 'explore' }, p.id, rng);
eq('探索进入 53062 后触发反应', st.pendingChoice && st.pendingChoice.id, 'rt53061_great_hall');
eq('反应结算前不提前洗遭遇牌库顶', st.encounter.deck.length, 33);
choose(st, 'skip');
eq('跳过反应不放毁灭', node(st, '53062').doom, 0);
eq('反应结束后才洗入遭遇牌库顶', st.explorationDeck.some((c) => String(c.id || c.key) === String(top.id || top.key)), true);
eq('反应结束后遭遇牌库顶移出', st.encounter.deck.length, 32);

/* 53063：每毁灭 -2 隐匿；神话阶段结束放置 1 毁灭。 */
st = game();
node(st, '53063').inPlay = true;
eq('初始 5 隐匿', node(st, '53063').shroud, 5);
SC().hooks.mythosPhaseEnd(st, {});
eq('神话结束放 1 毁灭', node(st, '53063').doom, 1);
eq('1 毁灭后 3 隐匿', node(st, '53063').shroud, 3);
SC().hooks.mythosPhaseEnd(st, {});
eq('2 毁灭后 1 隐匿', node(st, '53063').shroud, 1);
SC().hooks.mythosPhaseEnd(st, {});
eq('3 毁灭后 0 隐匿', node(st, '53063').shroud, 0);
node(st, '53063').doom = 4;
SC().hooks.turnStart(st);
eq('隐匿不会低于 0', node(st, '53063').shroud, 0);

/* 53064：入场封印旧神标记，离场/被附属后解除。 */
st = game();
node(st, '53064').inPlay = true;
SC().hooks.explore(st, { success: true, location: node(st, '53064') });
eq('53064 入场封印 1 个标记', st.sealedTokens.length, 1);
eq('封印的是旧神标记', st.sealedTokens[0].token, 'elder');
eq('封印在 53064 上', st.sealedTokens[0].cardId, '53064');
eq('混沌袋移除旧神标记', st.chaos.indexOf('elder'), -1);
node(st, '53064').inPlay = false;
SC().hooks.turnStart(st);
eq('53064 离场后解除封印', st.sealedTokens.length, 0);
eq('旧神标记回到混沌袋', st.chaos.indexOf('elder') >= 0, true);

/* 53065：从遭遇牌库抽到时二选一；4 个失败符号造成 4 伤害/4 恐惧。 */
st = game();
p = st.players[0];
st.chaos = ['skull', 'cultist', 'tablet', 'auto'];
st.encounter.discard = [{ key: UNKNOWN, name: '不可知的过去', cardId: '53065' }];
H.runEncounterEffect('rt53061UnknowablePast', st, st.encounter.discard[0], rng, p);
ok('53065 弹出二选一', st.pendingChoice && st.pendingChoice.id === 'rt53061_unknown_past');
eq('有手牌时可选弃牌', st.pendingChoice.options.map((o) => o.key).join(','), 'tokens,discard');
choose(st, 'tokens');
eq('4 个失败符号造成 4 伤害', p.damage, 4);
eq('4 个失败符号造成 4 恐惧', p.horror, 4);

/* 53065：弃 1 张手牌并洗入探索牌库。 */
st = game();
p = st.players[0];
st.encounter.discard = [{ key: UNKNOWN, name: '不可知的过去', cardId: '53065' }];
H.runEncounterEffect('rt53061UnknowablePast', st, st.encounter.discard[0], rng, p);
let hand = p.hand.length;
choose(st, 'discard');
eq('进入手牌选择', st.pendingChoice.id, 'rt53061_unknown_discard');
eq('手牌选项数量', st.pendingChoice.options.length, hand);
choose(st, 'card:0');
eq('手牌减少 1', p.hand.length, hand - 1);
eq('53065 已洗入探索牌库', st.explorationDeck.filter((c) => String(c.key) === UNKNOWN).length, 1);
eq('53065 不留在遭遇弃牌堆', st.encounter.discard.filter((c) => String(c.key) === UNKNOWN).length, 0);

/* 53065：从探索牌库抽到时只能选第一项。 */
st = game();
p = st.players[0];
st.explorationDraw = true;
st.encounter.discard = [{ key: UNKNOWN, name: '不可知的过去', cardId: '53065' }];
H.runEncounterEffect('rt53061UnknowablePast', st, st.encounter.discard[0], rng, p);
eq('从探索牌库抽到只能揭示标记', st.pendingChoice.options.map((o) => o.key).join(','), 'tokens');
eq('提示来源限制', /只能选第一项/.test(st.pendingChoice.text), true);

/* 第二幕 2b：原 6 张 + 新 2 张破碎地点全部进入探索牌库。 */
st = game();
H.advanceAct(st);
H.advanceAct(st);
eq('第二幕推进到第三幕', st.act.stage, 3);
eq('53063 进入探索牌库', st.explorationDeck.filter((c) => String(c.id) === '53063').length, 1);
eq('53064 进入探索牌库', st.explorationDeck.filter((c) => String(c.id) === '53064').length, 1);
eq('破碎地点合计 8 张', st.explorationDeck.filter((c) => {
  const l = st.locations[c.id];
  return c.kind === 'location' && l && /破碎/.test(String(l.traits || ''));
}).length, 8);

/* 成功探索结束：遭遇牌库顶洗入探索牌库。 */
st = game();
p = st.players[0];
p.actions = 3;
st.explorationDeck = [{ kind: 'location', id: '04327' }];
top = st.encounter.deck[st.encounter.deck.length - 1];
E.act(st, { type: 'explore' }, p.id, rng);
eq('成功探索后探索牌库新增 1 张', st.explorationDeck.length, 1);
eq('新增的是原遭遇牌库顶', String(st.explorationDeck[0].id || st.explorationDeck[0].key), String(top.id || top.key));
eq('遭遇牌库顶已移出', st.encounter.deck.length, 32);

/* 失败探索不触发持续洗牌规则。 */
st = game();
p = st.players[0];
p.actions = 3;
st.explorationDeck = [{ kind: 'treachery', key: 'saWrackedByTime', id: '04341' }];
top = st.encounter.deck[st.encounter.deck.length - 1];
E.act(st, { type: 'explore' }, p.id, rng);
eq('失败探索不洗入遭遇牌库顶', st.explorationDeck.length, 0);
eq('失败探索时遭遇牌库不变', st.encounter.deck.length, 33);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
