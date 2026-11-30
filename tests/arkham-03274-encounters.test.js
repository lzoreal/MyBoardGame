/* 03274 黑星升起：官方 7 组遭遇牌库与逐卡结算 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + ' = ' + extra); }
}
global.window = {};
['arkham.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-carcosa.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const S = E.SCENARIOS.oa_03274;

function game() {
  const st = E.createInitial([], () => 0.1, { scenario: 'oa_03274', investigators: ['detective'] });
  S.hooks.setup(st, { rng: () => 0.1 });
  return st;
}
function failNext(st, by) {
  const old = H.runTestThen;
  H.runTestThen = (s, stat, diff, rng, opts, cb) => {
    s.lastTest = { by: by == null ? 1 : by, total: 0, difficulty: diff, margin: -(by == null ? 1 : by) };
    cb(false);
    return { ok: true, state: s };
  };
  return () => { H.runTestThen = old; };
}
function passNext(st) {
  const old = H.runTestThen;
  H.runTestThen = (s, stat, diff, rng, opts, cb) => { cb(true); return { ok: true, state: s }; };
  return () => { H.runTestThen = old; };
}
function resolveFarthest(st, prefer) {
  const p = st.pendingChoice;
  if (!p || p.id !== 'bs-mask-farthest') return null;
  const key = prefer && p.options.some((o) => o.key === prefer) ? prefer : p.options[0].key;
  E.act(st, { type: 'choose', choice: key }, p.inv, () => 0.1);
  return key;
}
function counts(st) {
  return st.encounter.deck.reduce((a, c) => { a[c.cardId] = (a[c.cardId] || 0) + 1; return a; }, {});
}
function card(id, name, type, traits) {
  return { id: id, cardId: id, name: name, type: type || 'treachery', traits: traits || '' };
}

console.log('== 官方 7 组遭遇牌：初始 30 张，放一边 4 张，合共 34 张 ==');
{
  const st = game();
  const c = counts(st);
  ok('初始遭遇牌库 30 张', st.encounter.deck.length === 30, st.encounter.deck.length);
  ok('Black Stars Rise：洪水肆虐 ×3 / 世界融合 ×3', c['03302'] === 3 && c['03303'] === 3, c['03302'] + '/' + c['03303']);
  ok('Evil Portents：03090 ×2 / 03091 ×2 / 03092 ×2',
    c['03090'] === 2 && c['03091'] === 2 && c['03092'] === 2,
    [c['03090'], c['03091'], c['03092']].join('/'));
  ok('Byakhee：03086 ×2 / 03087 ×2', c['03086'] === 2 && c['03087'] === 2, c['03086'] + '/' + c['03087']);
  ok('Inhabitants：03089 ×2', c['03089'] === 2, c['03089']);
  ok('Stranger：03104 ×2 / 03105 ×1', c['03104'] === 2 && c['03105'] === 1, c['03104'] + '/' + c['03105']);
  ok('Dark Cult：01169 ×3 / 01170 ×1 / 01171 ×2',
    c['01169'] === 3 && c['01170'] === 1 && c['01171'] === 2,
    [c['01169'], c['01170'], c['01171']].join('/'));
  ok('Ancient Evils ×3', c['01166'] === 3, c['01166']);
  ok('潮汐骇物与裂缝探求者开局不在牌库', !c['03300'] && !c['03301'], '');
  ok('毕宿五的野兽开局不在牌库', !c['03088'] && !c['02888'], '');
}

console.log('== 1a / 1c 背面把放一边的 4 张洗入遭遇牌库 ==');
{
  const st = game();
  st.flags.bsA = 4;
  st.flags.bsC = 4;
  st.pendingChoice = null;
  S.hooks.mythosPhaseEnd(st);
  E.act(st, { type: 'choose', choice: 'a' }, st.pendingChoice.inv, () => 0.1);
  const c1 = counts(st);
  ok('a 1a 背面洗入 2 张裂缝探求者', st.encounter.deck.length === 32 && c1['03301'] === 2,
    st.encounter.deck.length + ' / ' + c1['03301']);
  st.pendingChoice = null;
  S.hooks.mythosPhaseEnd(st);
  E.act(st, { type: 'choose', choice: 'c' }, st.pendingChoice.inv, () => 0.1);
  const c2 = counts(st);
  ok('c 1c 背面洗入 2 张潮汐骇物', st.encounter.deck.length === 34 && c2['03300'] === 2,
    st.encounter.deck.length + ' / ' + c2['03300']);
  ok('4 张放一边卡全部进入牌库', c2['03301'] === 2 && c2['03300'] === 2);
}

console.log('== 03090 黑星升起：失败可选毁灭或按差值受恐惧 ==');
{
  const st = game();
  const p = st.players[0];
  const restore = failNext(st, 2);
  try { E.helpers.runEncounterEffect('bsStarRise', st, card('03090', '黑星升起'), () => 0.1, p); }
  finally { restore(); }
  ok('失败后弹出 bs-stars', st.pendingChoice && st.pendingChoice.id === 'bs-stars', st.pendingChoice && st.pendingChoice.id);
  E.act(st, { type: 'choose', choice: 'horror' }, p.id, () => 0.1);
  ok('选择恐惧：受 2 点恐惧', p.horror === 2, p.horror);

  const st2 = game();
  const q = st2.players[0];
  st2.flags.bsCReplaced = true;
  const restore2 = failNext(st2, 1);
  try { E.helpers.runEncounterEffect('bsStarRise', st2, card('03090', '黑星升起'), () => 0.1, q); }
  finally { restore2(); }
  const keys = (st2.pendingChoice && st2.pendingChoice.options || []).map((o) => o.key);
  ok('一条轨被替换后不再提供该轨放毁灭选项', keys.indexOf('c') < 0 && keys.indexOf('a') >= 0,
    keys.join(','));
}

console.log('== 03091 卡尔克萨尖塔：地点 2 毁灭与调查移除 ==');
{
  const st = game();
  const p = st.players[0];
  E.helpers.runEncounterEffect('bsSpires', st, card('03091', '卡尔克萨尖塔'), () => 0.1, p);
  const loc = st.locations[p.location];
  ok('附属于当前地点并放 2 毁灭', loc.spires === true && loc.doom === 2, loc.spires + '/' + loc.doom);
  ok('地点出现尖塔行动', S.locationAbilityFor(st, loc, p) && /尖塔/.test(S.locationAbilityFor(st, loc, p).label));
  const restore = passNext(st);
  try { S.locationAbilityFor(st, loc, p).use(st, p, loc, () => 0.1); }
  finally { restore(); }
  ok('调查成功移除 1 毁灭', loc.doom === 1, loc.doom);
  const restore2 = passNext(st);
  try { S.locationAbilityFor(st, loc, p).use(st, p, loc, () => 0.1); }
  finally { restore2(); }
  ok('毁灭归零后弃掉尖塔', loc.doom === 0 && !loc.spires && (st.encounterAttachments || []).length === 0,
    loc.doom + '/' + (st.encounterAttachments || []).length);
}

console.log('== 03092 扭曲于他的意志：按全场毁灭做意志检定 ==');
{
  const st = game();
  const p = st.players[0];
  st.flags.bsA = 2;
  st.agendaTracks.a.doom = 2;
  p.hand = ['01020', '01021', '01022', '01023'];
  const restore = failNext(st, 1);
  try { E.helpers.runEncounterEffect('bsTwisted', st, card('03092', '扭曲于他的意志'), () => 0.1, p); }
  finally { restore(); }
  ok('失败随机弃 2 张手牌', p.hand.length === 2 && p.discard.length === 2, p.hand.length + '/' + p.discard.length);

  const st2 = game();
  st2.encounter.deck = [card('03302', '洪水肆虐'), card('01166', '远古恶灵')];
  const before = st2.encounter.deck.length;
  E.helpers.runEncounterEffect('bsTwisted', st2, card('03092', '扭曲于他的意志'), () => 0.1, st2.players[0]);
  ok('场上无毁灭时涌动，额外抽 1 张', st2.encounter.deck.length === before - 1, st2.encounter.deck.length);
}

console.log('== 03087 被拜亚基追猎：按失败差值揭示并抽拜亚基 ==');
{
  const st = game();
  const p = st.players[0];
  const swift = card('03086#x', '迅捷拜亚基', 'enemy', '怪物. 拜亚基');
  swift.enemy = 'bsSwift';
  const omen = card('03090#x', '黑星升起', 'treachery', '征兆');
  st.encounter.deck = [omen, swift];
  const restore = failNext(st, 2);
  try { E.helpers.runEncounterEffect('bsHunted', st, card('03087', '被拜亚基追猎'), () => 0.1, p); }
  finally { restore(); }
  ok('揭示到征兆受 1 恐惧', p.horror === 1, p.horror);
  ok('揭示到拜亚基后弹出选择', st.pendingChoice && st.pendingChoice.id === 'bs-hunted', st.pendingChoice && st.pendingChoice.id);
  E.act(st, { type: 'choose', choice: String(st.pendingChoice.options[0].key) }, p.id, () => 0.1);
  ok('选择后拜亚基进场', st.enemies.some((e) => e.key === 'bsSwift'), st.enemies.map((e) => e.key).join(','));
  ok('未选中的揭示牌洗回牌库', st.encounter.deck.length === 1, st.encounter.deck.length);
}

console.log('== 敌人数值与强制能力 ==');
{
  const st = game();
  const p = st.players[0];
  ok('迅捷拜亚基 2/2/3/1/1，猎人反击', S.enemies.bsSwift.fight === 2 && S.enemies.bsSwift.evade === 2
    && S.enemies.bsSwift.health === 3 && S.enemies.bsSwift.damage === 1 && S.enemies.bsSwift.horror === 1
    && S.enemies.bsSwift.hunter && S.enemies.bsSwift.retaliate, JSON.stringify(S.enemies.bsSwift));
  ok('哈利的后代 4/2/4/1/2，反击', S.enemies.bsHali.fight === 4 && S.enemies.bsHali.evade === 2
    && S.enemies.bsHali.health === 4 && S.enemies.bsHali.horror === 2 && S.enemies.bsHali.retaliate, JSON.stringify(S.enemies.bsHali));
  ok('侍僧 3/2/1/1/0，入场 1 毁灭', S.enemies.bsAcolyte.fight === 3 && S.enemies.bsAcolyte.health === 1
    && S.enemies.bsAcolyte.doom === 1 && S.enemies.bsAcolyte.spawnAnyEmpty, JSON.stringify(S.enemies.bsAcolyte));
  ok('修会巫师 4/2/2/1/0，神话末 1 毁灭', S.enemies.bsWizard.fight === 4 && S.enemies.bsWizard.health === 2
    && S.enemies.bsWizard.retaliate && S.enemies.bsWizard.doomOnSelfAtMythosEnd, JSON.stringify(S.enemies.bsWizard));
  E.helpers.spawnEnemy(st, 'bsAcolyte', p.location);
  const acolyte = st.enemies.find((e) => e.key === 'bsAcolyte');
  ok('侍僧入场后带 1 个毁灭', acolyte && acolyte.doom === 1, acolyte && acolyte.doom);

  st.lastTest = { margin: 2, total: 8, difficulty: 6 };
  const hali = { key: 'bsHali', name: '哈利的后代' };
  p.horror = 0;
  S.hooks.enemyEvaded(st, { enemy: hali, inv: p });
  ok('哈利的后代被闪避至多 2 点：受 1 恐惧', p.horror === 1, p.horror);
}

console.log('== 03104 印记标记 / 03105 苍白面具召唤 ==');
{
  const st = game();
  const p = st.players[0];
  E.helpers.spawnEnemy(st, 'bsMask', p.location);
  p.horror = 0;
  p.assetInstances = [{ id: 'sanitySoak', name: '护符', sanity: 2, damage: 0 }];
  const restore = failNext(st, 1);
  try { E.helpers.runEncounterEffect('bsMarked', st, card('03104', '印记标记'), () => 0.1, p); }
  finally { restore(); }
  ok('面具在场时印记标记造成 2 点直接恐惧，不能被支援吸收',
    p.horror === 2 && p.assetInstances[0].sanity === 2, p.horror + '/' + p.assetInstances[0].sanity);

  const markedDef = S.encounters.find((c) => c.cardId === '03104');
  ok('03104 带险境关键字', !!markedDef && markedDef.peril === true, markedDef && markedDef.peril);
  ok('险境禁止取消该遭遇', E.cancelAllowed(st, p, markedDef) === false, E.cancelAllowed(st, p, markedDef));
  const paleDef = S.encounters.find((c) => c.cardId === '03105');
  ok('非险境遭遇仍可取消', E.cancelAllowed(st, p, paleDef) === true, E.cancelAllowed(st, p, paleDef));

  let seenDiff = null;
  let seenOpts = null;
  const oldRun = H.runTestThen;
  H.runTestThen = (s, stat, diff, rng, opts, cb) => {
    seenDiff = diff;
    seenOpts = opts;
    cb(false);
    return { ok: true, state: s };
  };
  try { E.helpers.runEncounterEffect('bsMarked', st, card('03104', '印记标记'), () => 0.1, p); }
  finally { H.runTestThen = oldRun; }
  ok('面具在场时意志检定难度为 4', seenDiff === 4, seenDiff);
  ok('03104 检定标记为险境，禁止他人投入/反应', !!seenOpts && seenOpts.peril === true,
    JSON.stringify(seenOpts || {}));

  const stNoMask = game();
  const r = stNoMask.players[0];
  let diffNo = null;
  const oldRun2 = H.runTestThen;
  H.runTestThen = (s, stat, diff, rng, opts, cb) => { diffNo = diff; cb(true); return { ok: true, state: s }; };
  try { E.helpers.runEncounterEffect('bsMarked', stNoMask, card('03104', '印记标记'), () => 0.1, r); }
  finally { H.runTestThen = oldRun2; }
  ok('面具不在场时意志检定难度为 2', diffNo === 2, diffNo);

  const st2 = game();
  const q = st2.players[0];
  q.deck.push('03059');
  E.helpers.runEncounterEffect('bsPaleMask', st2, card('03105', '苍白面具召唤'), () => 0.1, q);
  const options2 = (st2.pendingChoice && st2.pendingChoice.options || []).map((o) => o.key);
  const chosen2 = resolveFarthest(st2);
  ok('面具不在场时从牌库找到并生成', st2.enemies.some((e) => e.key === 'bsMask'),
    st2.enemies.map((e) => e.key).join(','));
  ok('面具从牌库移除并洗回', q.deck.indexOf('03059') < 0, q.deck.indexOf('03059'));
  ok('03105 远距平局由首席调查员选择且落在候选内',
    !options2.length || (options2.length > 1 && options2.indexOf(chosen2) >= 0),
    options2.join('/') + ' -> ' + chosen2);

  const st3 = game();
  const q3 = st3.players[0];
  st3.locations['03291'].inPlay = true;
  st3.locations['03291'].revealed = true;
  S.hooks.enterLocation(st3, { location: st3.locations['03291'], inv: q3 });
  st3.setAsideCards = ['03059'];
  E.helpers.runEncounterEffect('bsPaleMask', st3, card('03105', '苍白面具召唤'), () => 0.1, q3);
  const options3 = (st3.pendingChoice && st3.pendingChoice.options || []).map((o) => o.key);
  const lead3 = st3.pendingChoice && st3.pendingChoice.inv;
  const chosen3 = resolveFarthest(st3, st3.flags.bsVarAbbey);
  const mask3 = st3.enemies.find((e) => e.key === 'bsMask');
  ok('03105 能在放一边区找到面具并生成', !!mask3 && !(st3.setAsideCards || []).includes('03059'),
    mask3 && mask3.location);
  ok('03105 找到面具后按卡面生成在最远地点', !!mask3 && (!options3.length || options3.indexOf(mask3.location) >= 0),
    mask3 && (mask3.location + '/' + options3.join('/')));
  ok('03105 平局选择者为首席调查员', !options3.length || String(lead3) === String(st3.hostId),
    lead3 + '/' + st3.hostId);
  q3.horror = 0;
  E.helpers.runEncounterEffect('bsPaleMask', st3, card('03105', '苍白面具召唤'), () => 0.1, q3);
  ok('03105 面具在场时无视距离攻击每名调查员', q3.horror === 1, q3.horror);

  const st4 = game();
  const q4 = st4.players[0];
  q4.defeated = true;
  q4.deck.push('03059');
  E.helpers.runEncounterEffect('bsPaleMask', st4, card('03105', '苍白面具召唤'), () => 0.1, q4);
  ok('03105 在持有者已被击败时仍搜索其牌库', st4.enemies.some((e) => e.key === 'bsMask'),
    st4.enemies.map((e) => e.key).join(','));

  const st5 = game();
  const q5 = st5.players[0];
  q5.hand.push('03059');
  E.helpers.runEncounterEffect('bsPaleMask', st5, card('03105', '苍白面具召唤'), () => 0.1, q5);
  resolveFarthest(st5);
  ok('03105 能搜索手牌这一 out-of-play 区', st5.enemies.some((e) => e.key === 'bsMask')
    && q5.hand.indexOf('03059') < 0, q5.hand.join(','));

  const st6 = game();
  st6.gameRemoved = ['03059'];
  E.helpers.runEncounterEffect('bsPaleMask', st6, card('03105', '苍白面具召唤'), () => 0.1, st6.players[0]);
  resolveFarthest(st6);
  ok('03105 能搜索移除区', st6.enemies.some((e) => e.key === 'bsMask')
    && st6.gameRemoved.indexOf('03059') < 0, st6.gameRemoved.join(','));

  const st7 = game();
  const q7 = st7.players[0];
  st7.victoryDisplay = [{ id: '03059', name: '苍白面具之人', victory: 0 }];
  E.helpers.runEncounterEffect('bsPaleMask', st7, card('03105', '苍白面具召唤'), () => 0.1, q7);
  resolveFarthest(st7);
  ok('03105 能搜索胜利区', st7.enemies.some((e) => e.key === 'bsMask')
    && st7.victoryDisplay.length === 0, st7.victoryDisplay.length);

  const stP = E.createInitial([], () => 0.1, { scenario: 'oa_03274', investigators: ['detective', 'scholar'] });
  S.hooks.setup(stP, { rng: () => 0.1 });
  stP.perilContext = { invId: 'detective', cardId: '03104' };
  stP.phase = 'mythos';
  const blocked = E.act(stP, { type: 'draw' }, 'scholar', () => 0.1);
  ok('险境期间其他调查员不能执行卡牌/行动', blocked.ok === false, blocked.msg || blocked.ok);
}

console.log('== 01171 神秘吟唱 / 01166 远古恶灵 ==');
{
  const st = game();
  const p = st.players[0];
  E.helpers.spawnEnemy(st, 'bsAcolyte', p.location);
  const ac = st.enemies.find((e) => e.key === 'bsAcolyte');
  ac.doom = 0;
  E.helpers.runEncounterEffect('bsChanting', st, card('01171', '神秘吟唱'), () => 0.1, p);
  ok('最近教徒敌人获得 2 毁灭', ac.doom === 2, ac.doom);

  const st2 = game();
  const q = st2.players[0];
  st2.enemies = [];
  st2.encounter.deck = [card('01169#t', '侍僧', 'enemy', '人形. 教徒')];
  E.helpers.runEncounterEffect('bsChanting', st2, card('01171', '神秘吟唱'), () => 0.1, q);
  ok('无教徒在场时搜索遭遇牌堆并弹出选择', st2.pendingChoice && st2.pendingChoice.id === 'bs-chanting',
    st2.pendingChoice && st2.pendingChoice.id);
  E.act(st2, { type: 'choose', choice: '01169#t' }, q.id, () => 0.1);
  ok('抽出的教徒敌人进场', st2.enemies.some((e) => e.key === 'bsAcolyte'), st2.enemies.map((e) => e.key).join(','));

  const st3 = game();
  const r = st3.players[0];
  st3.flags.bsA = 0;
  st3.agendaTracks.a.doom = 0;
  E.helpers.runEncounterEffect('bsAncientEvils', st3, card('01166', '远古恶灵'), () => 0.1, r);
  ok('远古恶灵弹出两条密谋选择', st3.pendingChoice && st3.pendingChoice.id === 'bs-current-doom',
    st3.pendingChoice && st3.pendingChoice.id);
  E.act(st3, { type: 'choose', choice: 'a' }, r.id, () => 0.1);
  ok('选择后 a 密谋 +1 毁灭', st3.flags.bsA === 1, st3.flags.bsA);
}

console.log('== 礼拜堂 / 塔楼地点行动 ==');
{
  const st = game();
  const p = st.players[0];
  const chapel = st.locations['03296'];
  p.location = '03296';
  const ab = S.locationAbilityFor(st, chapel, p);
  ok('03296 提供承受恐惧行动', !!ab && /承受/.test(ab.label), ab && ab.label);
  ab.use(st, p, chapel, () => 0.1);
  ok('选择 3 点恐惧', st.pendingChoice && st.pendingChoice.id === 'bs-chapel-horror', st.pendingChoice && st.pendingChoice.id);
  E.act(st, { type: 'choose', choice: '3' }, p.id, () => 0.1);
  ok('承受 3 点恐惧', p.horror === 3, p.horror);

  const st2 = game();
  const q = st2.players[0];
  const abbey = st2.locations['03298'];
  q.location = '03298';
  q.hand = ['01020', '01021', '01022', '01023'];
  q.discard = [];
  const ab2 = S.locationAbilityFor(st2, abbey, q);
  ok('03298 提供弃手牌行动', !!ab2 && /弃/.test(ab2.label), ab2 && ab2.label);
  ab2.use(st2, q, abbey, () => 0.1);
  ok('弃手牌为 0–3 多选', st2.pendingChoice && st2.pendingChoice.id === 'bs-abbey-discard'
    && st2.pendingChoice.multi.max === 3, st2.pendingChoice && st2.pendingChoice.multi);
  E.act(st2, { type: 'choose', choices: ['card:0', 'card:1'] }, q.id, () => 0.1);
  ok('弃 2 张手牌', q.hand.length === 2 && q.discard.length === 2, q.hand.length + '/' + q.discard.length);
}

console.log('== 场景参考卡：困难 / 专家面 ==');
{
  const st = game();
  st.difficulty = 'hard';
  st.flags.bsA = 2;
  st.flags.bsC = 3;
  ok('困难骷髅按议程总毁灭 -5', S.tokenRules.skull(st) === -5, S.tokenRules.skull(st));
  ok('困难古神 -3', S.tokenRules.elder_thing(st) === -3, S.tokenRules.elder_thing(st));
  st.difficulty = 'standard';
  ok('标准骷髅仍取最高议程 -3', S.tokenRules.skull(st) === -3, S.tokenRules.skull(st));
  ok('标准古神仍 -2', S.tokenRules.elder_thing(st) === -2, S.tokenRules.elder_thing(st));

  const stC = game();
  stC.difficulty = 'hard';
  const pc = stC.players[0];
  E.helpers.spawnEnemy(stC, 'bsAcolyte', pc.location);
  const en = stC.enemies[stC.enemies.length - 1];
  en.doom = 1;
  ok('困难信徒：所在地有带毁灭敌人则自动失败', S.forceFailToken(stC, 'cultist', pc) === true);
  en.doom = 0;
  ok('困难信徒：敌人无毁灭不自动失败', S.forceFailToken(stC, 'cultist', pc) === false);

  const stT = game();
  stT.difficulty = 'hard';
  stT.flags.bsA = 0;
  stT.flags.bsC = 0;
  S.hooks.testResolved(stT, { success: true, successBy: 0, token: 'tablet' });
  ok('困难石碑：仅以 0 点成功也每议程 +1 毁灭', stT.flags.bsA === 1 && stT.flags.bsC === 1,
    stT.flags.bsA + '/' + stT.flags.bsC);
  const stT0 = game();
  stT0.flags.bsA = 0;
  stT0.flags.bsC = 0;
  S.hooks.testResolved(stT0, { success: true, successBy: 0, token: 'tablet' });
  ok('标准石碑：成功即不触发', stT0.flags.bsA === 0 && stT0.flags.bsC === 0,
    stT0.flags.bsA + '/' + stT0.flags.bsC);
}

console.log('== 03274 场景参考卡混乱标记 ==');
{
  const st = game();
  const p = st.players[0];
  st.flags.bsA = 3;
  st.flags.bsC = 5;
  ok('骷髅 -X，X 为场上议程最高毁灭', S.tokenRules.skull(st) === -5, S.tokenRules.skull(st));
  ok('信徒 / 石碑会再揭示一个标记', S.revealAnotherToken(st, 'cultist') === true
    && S.revealAnotherToken(st, 'tablet') === true && S.revealAnotherToken(st, 'skull') === false);

  const e = E.helpers.spawnEnemy(st, 'bsSwift', p.location);
  e.doom = 1;
  st.testFlow = { opts: { attackEnemyId: e.id } };
  ok('攻击带毁灭敌人时信徒自动失败', S.forceFailToken(st, 'cultist') === true);
  e.doom = 0;
  ok('敌人没有毁灭时不自动失败', S.forceFailToken(st, 'cultist') === false);
  st.testFlow = { opts: { evadeEnemyId: e.id } };
  e.doom = 2;
  ok('闪避带毁灭敌人时信徒同样自动失败', S.forceFailToken(st, 'cultist') === true);

  const st2 = game();
  st2.flags.bsA = 0;
  st2.flags.bsC = 0;
  S.hooks.testResolved(st2, { success: false, token: 'tablet', inv: st2.players[0] });
  ok('石碑失败：两条议程各 +1 毁灭', st2.flags.bsA === 1 && st2.flags.bsC === 1,
    st2.flags.bsA + '/' + st2.flags.bsC);

  const st3 = game();
  const q = st3.players[0];
  st3.encounter.deck = [{ id: '03302#t', cardId: '03302', name: '迅捷拜亚基', type: 'enemy', traits: '怪物. 拜亚基', enemy: 'bsSwift' }];
  S.hooks.testResolved(st3, { success: false, token: 'elder_thing', inv: q });
  ok('古神标记失败：弹出拜亚基检索', st3.pendingChoice && st3.pendingChoice.id === 'bs-elder-byakhee',
    st3.pendingChoice && st3.pendingChoice.id);
  E.act(st3, { type: 'choose', choice: '0' }, q.id, () => 0.1);
  ok('古神标记：抽出的拜亚基在调查员所在地生成', st3.enemies.some((x) => x.key === 'bsSwift' && x.location === q.location),
    st3.enemies.map((x) => x.key + '@' + x.location).join(','));
}

console.log('== 阿什莉 / 最后王者战役标记 ==');
{
  const st = game();
  const p = st.players[0];
  const ash = E.helpers.spawnEnemy(st, 'bsAshleigh', p.location);
  ok('阿什莉在场时同地点维持阶段不抽牌', S.upkeepDrawBlocked(st, p, st.locations[p.location]) === true
    && ash.key === 'bsAshleigh');

  const LK = E.SCENARIOS.oa_03061;
  const lkst = E.createInitial([], () => 0.1, { scenario: 'oa_03061', investigators: ['detective'] });
  LK.hooks.setup(lkst);
  const q = lkst.players[0];
  const lkAsh = E.helpers.spawnEnemy(lkst, 'lkAshleighE', q.location);
  E.helpers.damageEnemy(lkst, lkAsh, 99);
  ok('最后王者：击败阿什莉写入 VIPs Slain 标记', lkst.flags.lkAshleighSlain === true,
    JSON.stringify(lkst.flags));
  ok('最后王者：声明五个 VIP 战役标记', Array.isArray(LK.campaignFlags)
    && LK.campaignFlags.indexOf('lkAshleighSlain') >= 0, LK.campaignFlags && LK.campaignFlags.join(','));
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
