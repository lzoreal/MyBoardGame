/* P4/P2 第三十批：资产行动数据层 + 手眼协调 / 化学品套装 / 显微镜 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-card-effects.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const P = global.window.ArkhamCardsPack;
ok('10030 已精确化', P.cards['10030'].officialScript && P.cards['10030'].officialScript.partial === false);

function setup(token) {
  const s = E.createInitial([], () => 0.5, { scenario: 'gathering', investigators: ['detective'] });
  s.chaos = [token || '+1'];
  const a = s.players[0];
  a.location = 'study';
  a.resources = 10;
  return { s, a };
}
{
  const { s, a } = setup('+1');
  a.hand.push('10030');
  a.assets = ['flashlight'];
  a.assetInstances = [{ id: 'flashlight', exhausted: false, uses: 0, usesMax: 0 }];
  const actions0 = a.actions, res0 = a.resources;
  E.act(s, { type: 'play', index: a.hand.indexOf('10030') }, a.id, () => 0.5);
  ok('手眼协调：列出可控工具/武器', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'raa:0'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'raa:0' }, a.id, () => 0.5);
  ok('手眼协调：免费结算资产行动', a.assetInstances[0].exhausted === true && s.lastTest && s.lastTest.success === true, a.assetInstances[0].exhausted);
  ok('手眼协调：不支付资产行动费', a.actions === actions0, actions0 + '->' + a.actions);
  ok('手眼协调：只支付事件资源费', a.resources === res0 - 1, res0 + '->' + a.resources);
}
{
  const { s, a } = setup('+1');
  s.locations.study.clues = 2;
  a.assets = ['10040'];
  a.assetInstances = [{ id: '10040', exhausted: false, uses: 0, usesMax: 0 }];
  const hand0 = a.hand.length;
  E.act(s, { type: 'useAsset', index: 0 }, a.id, () => 0.5);
  ok('化学品套装：成功并超过难度2点，发现1线索并抽1张', a.clues === 1 && a.hand.length === hand0 + 1 && s.locations.study.clues === 1, 'clue=' + a.clues + ' hand=' + a.hand.length);
  ok('化学品套装：主动行动后横置', a.assetInstances[0].exhausted === true);
}
{
  const { s, a } = setup('-3');
  s.locations.study.clues = 2;
  a.assets = ['10040'];
  a.assetInstances = [{ id: '10040', exhausted: false, uses: 0, usesMax: 0 }];
  E.act(s, { type: 'useAsset', index: 0 }, a.id, () => 0.5);
  ok('化学品套装：失败且低于难度2点，弃掉自身', a.assetInstances.length === 0 && a.discard.indexOf('10040') >= 0, a.discard.join(','));
}
{
  const { s, a } = setup('+1');
  s.locations.study.clues = 2;
  a.assets = ['10042'];
  a.assetInstances = [{ id: '10042', exhausted: false, uses: 2, usesMax: 0 }];
  E.act(s, { type: 'useAsset', index: 0 }, a.id, () => 0.5);
  ok('显微镜：证据加成调查并花证据换额外线索', a.clues === 2 && a.assetInstances[0].uses === 1 && s.locations.study.clues === 0, 'clue=' + a.clues + ' ev=' + a.assetInstances[0].uses);
}
{
  const { s, a } = setup('+1');
  s.locations.study.clues = 2;
  a.hand.push('10113');
  a.discard = ['10040'];
  const res0 = a.resources;
  E.act(s, { type: 'play', index: a.hand.indexOf('10113') }, a.id, () => 0.5);
  ok('破釜沉舟：从弃牌堆列出武器/工具', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'raad:10040'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'raad:10040' }, a.id, () => 0.5);
  ok('破釜沉舟：免费结算行动并洗回牌库', a.deck.indexOf('10040') >= 0 && a.discard.indexOf('10040') < 0 && a.resources === res0 - 2, 'deck=' + a.deck.join(',') + ' res=' + a.resources);
}
{
  const { s, a } = setup('+1');
  s.locations.study.clues = 2;
  a.hand.push('60567');
  s.encounter.deck = [{ key: 'ghoul', name: '食尸鬼', type: 'enemy' }, { key: 'x', name: '雾', type: 'treachery' }];
  const hand0 = a.hand.length;
  E.act(s, { type: 'play', index: a.hand.indexOf('60567') }, a.id, () => 0.5);
  ok('尾随猎物：列出遭遇牌库顶9张中的敌人', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'tp:0'), JSON.stringify(s.pendingChoice && s.pendingChoice.options));
  E.act(s, { type: 'choose', choice: 'tp:0' }, a.id, () => 0.5);
  ok('尾随猎物：敌人入场交战，抽1张并发现1线索', s.enemies.length === 1 && s.enemies[0].engaged === true && a.clues === 1 && s.locations.study.clues === 1 && a.hand.length === hand0, 'enemy=' + s.enemies.length + ' clue=' + a.clues + ' hand=' + a.hand.length);
  ok('尾随猎物：遭遇牌库混洗后只少所选敌人', s.encounter.deck.length === 1 && s.encounter.deck[0].key === 'x', JSON.stringify(s.encounter.deck.map((c) => c.key)));
}
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
