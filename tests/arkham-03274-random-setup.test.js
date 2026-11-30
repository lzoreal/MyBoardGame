/* 03274 黑星升起：官方双版本地点与议程随机化 */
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
const S = E.SCENARIOS.oa_03274;

function fresh(values) {
  const st = E.createInitial([], () => 0.2, { scenario: 'oa_03274', investigators: ['detective'] });
  let i = 0;
  S.hooks.setup(st, { rng: () => values[i++] });
  return st;
}
function links(st, id) { return (st.locations[id] && st.locations[id].links) || []; }
function inPlay(st, id) { return !!(st.locations[id] && st.locations[id].inPlay); }
function removed(st, id) { return !!(st.locations[id] && st.locations[id].removed); }
function aside(st) {
  return ['03292', '03293', '03294', '03295', '03296', '03297', '03298', '03299']
    .filter((id) => st.locations[id] && !st.locations[id].inPlay && !st.locations[id].removed);
}

console.log('== Vortex：第一版本全部选中 ==');
{
  const st = fresh([0.1, 0.1, 0.1, 0.1, 0.1]);
  ok('牌堆为 Vortex', st.flags.bsVarPile === 'vortex', st.flags.bsVarPile);
  ok('北塔 03287 / 外城墙 03285 / 台阶 03289 / 唱诗台 03292',
    [st.flags.bsVarNorth, st.flags.bsVarOuter, st.flags.bsVarBroken, st.flags.bsVarChoir].join(',') === '03287,03285,03289,03292');
  ok('礼拜堂 03297 / 塔楼 03298', [st.flags.bsVarChapel, st.flags.bsVarAbbey].join(',') === '03297,03298');
  ok('初始只有 6 个地点在场', Object.keys(st.locations).filter((id) => st.locations[id].inPlay).length === 6);
  ok('初始为门廊、大街、教堂与三张选中地点',
    ['03283', '03284', '03291', '03287', '03285', '03289'].every((id) => inPlay(st, id)));
  ok('另一版本地点全部移出', ['03286', '03288', '03290', '03293', '03296', '03299'].every((id) => removed(st, id)));
  ok('放在一边的五张内院地点', aside(st).sort().join(',') === '03292,03294,03295,03297,03298',
    aside(st).sort().join(','));
}

console.log('== Flood：第二版本全部选中 ==');
{
  const st = fresh([0.9, 0.9, 0.9, 0.9, 0.9]);
  ok('牌堆为 Flood', st.flags.bsVarPile === 'flood', st.flags.bsVarPile);
  ok('北塔 03288 / 外城墙 03286 / 台阶 03290 / 唱诗台 03293',
    [st.flags.bsVarNorth, st.flags.bsVarOuter, st.flags.bsVarBroken, st.flags.bsVarChoir].join(',') === '03288,03286,03290,03293');
  ok('礼拜堂 03296 / 塔楼 03299', [st.flags.bsVarChapel, st.flags.bsVarAbbey].join(',') === '03296,03299');
  ok('另一版本地点全部移出', ['03285', '03287', '03289', '03292', '03297', '03298'].every((id) => removed(st, id)));
  ok('放在一边的五张内院地点', aside(st).sort().join(',') === '03293,03294,03295,03296,03299',
    aside(st).sort().join(','));
}

console.log('== 混合版本：每对地点独立随机 ==');
{
  const st = fresh([0.9, 0.1, 0.9, 0.1, 0.9]);
  ok('Flood 牌堆 + 北塔 03287 + 外城墙 03286 + 台阶 03289 + 唱诗台 03293',
    [st.flags.bsVarNorth, st.flags.bsVarOuter, st.flags.bsVarBroken, st.flags.bsVarChoir, st.flags.bsVarChapel, st.flags.bsVarAbbey].join(',') === '03287,03286,03289,03293,03296,03299');
  ok('01286 与 03296 / 03299 均在一边',
    !inPlay(st, '03296') && !removed(st, '03296') && !inPlay(st, '03299') && !removed(st, '03299'));
}

console.log('== 连接图只指向本局保留的地点 ==');
{
  for (const values of [[0.1, 0.1, 0.1, 0.1, 0.1], [0.9, 0.9, 0.9, 0.9, 0.9]]) {
    const st = fresh(values);
    let good = true;
    Object.keys(st.locations).forEach((id) => {
      const loc = st.locations[id];
      if (!loc || !loc.links || !loc.links.length) {
        if (!removed(st, id)) good = false;
        return;
      }
      loc.links.forEach((to) => {
        if (!st.locations[to] || removed(st, to)) good = false;
        else if (links(st, to).indexOf(id) < 0) good = false;
      });
    });
    ok('版本 ' + st.flags.bsVarPile + ' 的连接双向且无移出地点', good);
  }
}

console.log('== 修道院教堂揭示后，五张一边地点入场并连通 ==');
{
  const st = fresh([0.9, 0.9, 0.9, 0.9, 0.9]);
  S.hooks.enterLocation(st, { location: st.locations['03291'], inv: st.players[0] });
  const five = ['03291', st.flags.bsVarChoir, '03294', '03295', st.flags.bsVarChapel, st.flags.bsVarAbbey];
  ok('五张一边地点全部在场', [st.flags.bsVarChoir, '03294', '03295', st.flags.bsVarChapel, st.flags.bsVarAbbey].every((id) => inPlay(st, id)));
  ok('教堂连到唱诗台与回廊，回廊连到骑士厅，骑士厅连到礼拜堂与塔楼',
    links(st, '03291').indexOf(st.flags.bsVarChoir) >= 0 &&
    links(st, '03294').indexOf('03295') >= 0 &&
    links(st, '03295').indexOf(st.flags.bsVarChapel) >= 0 &&
    links(st, '03295').indexOf(st.flags.bsVarAbbey) >= 0);
  ok('未移出地点全部连通', five.every((id) => links(st, id).length > 0));
}

console.log('== 礼拜堂 / 塔楼的门禁与调查限制 ==');
{
  const st = fresh([0.1, 0.1, 0.1, 0.1, 0.1]);
  const p = st.players[0];
  ok('Vortex 塔楼未找钥匙不能进入', S.hooks.moveAllowed(st, p, st.locations['03295'], st.locations['03298']) === false);
  st.flags.bsKey = true;
  ok('找到钥匙后可进入塔楼', S.hooks.moveAllowed(st, p, st.locations['03295'], st.locations['03298']) === true);
  p.hand = [{ id: 'x' }];
  ok('塔楼有手牌时仍允许调查，只是不能发现线索', S.investigateBlocked(st, p, st.locations['03298']) === '');
  const towerCtx = { inv: p, amount: 1, location: st.locations['03298'], investigating: true };
  S.hooks.wouldGainClues(st, towerCtx);
  ok('塔楼有手牌时线索量归零', towerCtx.reduce === 1, towerCtx.reduce);
  p.hand = [];
  const towerCtx2 = { inv: p, amount: 1, location: st.locations['03298'], investigating: true };
  S.hooks.wouldGainClues(st, towerCtx2);
  ok('塔楼手牌为空时可发现线索', towerCtx2.reduce === 0, towerCtx2.reduce);

  const st2 = fresh([0.9, 0.9, 0.9, 0.9, 0.9]);
  const q = st2.players[0];
  ok('Flood 礼拜堂未找向导不能进入', S.hooks.moveAllowed(st2, q, st2.locations['03295'], st2.locations['03296']) === false);
  st2.flags.bsGuide = true;
  ok('找到向导后可进入礼拜堂', S.hooks.moveAllowed(st2, q, st2.locations['03295'], st2.locations['03296']) === true);
  q.sanity = 5; q.horror = 1;
  ok('礼拜堂剩余神智 4 时仍允许调查，只是不能发现线索', S.investigateBlocked(st2, q, st2.locations['03296']) === '');
  const chapelCtx = { inv: q, amount: 1, location: st2.locations['03296'], investigating: true };
  S.hooks.wouldGainClues(st2, chapelCtx);
  ok('礼拜堂剩余神智 4 时线索量归零', chapelCtx.reduce === 1, chapelCtx.reduce);
  q.horror = 2;
  const chapelCtx2 = { inv: q, amount: 1, location: st2.locations['03296'], investigating: true };
  S.hooks.wouldGainClues(st2, chapelCtx2);
  ok('礼拜堂剩余神智 3 时可发现线索', chapelCtx2.reduce === 0, chapelCtx2.reduce);
}

console.log('== 议程阶段切换使用本局版本 ==');
{
  function reach5(st, side) {
    st.flags.bsA = side === 'a' ? 4 : 0;
    st.flags.bsC = side === 'c' ? 4 : 0;
    st.flags.lastTestMargin = 1;
    const p = st.players[0];
    p.location = '03284';
    S.hooks.investigate(st, { location: st.locations['03284'], success: true, inv: p });
    /* 03284 的强制效果只“放置毁灭”，不会立即推进；按官方规则在神话阶段检查阈值。 */
    S.checkAdvance(st);
  }
  const st = fresh([0.1, 0.1, 0.1, 0.1, 0.1]);
  reach5(st, 'a');
  ok('Vortex 阶段 2：a=03276a', st.agendaTracks.a.cardId === '03276a' && st.agenda.cardId === '03276a',
    st.agendaTracks.a.cardId);
  reach5(st, 'c');
  ok('Vortex 阶段 2：c=03279b', st.agendaTracks.c.cardId === '03279b', st.agendaTracks.c.cardId);

  const st2 = fresh([0.9, 0.9, 0.9, 0.9, 0.9]);
  reach5(st2, 'a');
  ok('Flood 阶段 2：a=03276b', st2.agendaTracks.a.cardId === '03276b' && st2.agenda.cardId === '03276b',
    st2.agendaTracks.a.cardId);
  reach5(st2, 'c');
  ok('Flood 阶段 2：c=03279a', st2.agendaTracks.c.cardId === '03279a', st2.agendaTracks.c.cardId);
}

console.log('== 无幕牌开局与官方地点数值 / 胜利分 ==');
{
  const st = fresh([0.1, 0.1, 0.1, 0.1, 0.1]);
  ok('开局没有幕牌', st.act.none === true && st.act.cardId === null, JSON.stringify(st.act));
  S.openActPath(st, 'a');
  ok('2a 背面替换后结束无幕牌状态', st.act.none === false && st.act.cardId === '03281'
    && st.act.label === '第3幕 · 浪破路现', JSON.stringify(st.act));
  ok('03297 礼拜堂 Shroud 2 / Clues 3 / Victory 2',
    S.locations['03297'].shroud === 2 && S.locations['03297'].clues === 3 && S.locations['03297'].victory === 2,
    JSON.stringify(S.locations['03297']));
  ok('03299 修道院塔楼 Shroud 2 / Clues 3 / Victory 2',
    S.locations['03299'].shroud === 2 && S.locations['03299'].clues === 3 && S.locations['03299'].victory === 2,
    JSON.stringify(S.locations['03299']));
  ok('03285 / 03286 / 03287 / 03288 / 03291 各 Victory 1',
    ['03285', '03286', '03287', '03288', '03291'].every((id) => S.locations[id].victory === 1),
    ['03285', '03286', '03287', '03288', '03291'].map((id) => S.locations[id].victory).join('/'));
  ok('03088 毕宿五的野兽 Victory 1 且必须先尽量填满单张卡',
    S.enemies.bsBeast.victory === 1 && S.enemies.bsBeast.assignMax === true,
    JSON.stringify(S.enemies.bsBeast));
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
