/* 54029 重返隐秘之名：4 张新未知地点、随机移除、54030–54033 能力 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js', 'arkham-official-dunwich.js',
  'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
  'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js',
  'arkham-official-tde-06168.js', 'arkham-official-tde-06206.js',
  'arkham-official-tde-06247.js', 'arkham-official-tde-06286.js',
  'arkham-official-tde-06333.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js',
  'arkham-official-return-to.js', 'arkham-official-return-to-locations.js',
  'arkham-official-return-to-locations-extra.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const RET = E.SCENARIOS.oa_54029;
const init = (rng) => E.createInitial([], rng || (() => 0.2), { scenario: 'oa_54029', investigators: ['05046', '05047'] });

{
  const s = init();
  ok('54029 入口存在', !!RET && RET.returnToOf === 'oa_05120');
  ok('54030 拉莱耶神庙 3/2/胜利1', RET.locations['54030'].shroud === 3 && RET.locations['54030'].clues === 2 && RET.locations['54030'].victory === 1);
  ok('54031 普莱斯庄园 2/1', RET.locations['54031'].shroud === 2 && RET.locations['54031'].clues === 1);
  ok('54032 第九区 5/1', RET.locations['54032'].shroud === 5 && RET.locations['54032'].clues === 1);
  ok('54033 埃勃拉图书馆 4/2/胜利1', RET.locations['54033'].shroud === 4 && RET.locations['54033'].clues === 2 && RET.locations['54033'].victory === 1);
  ok('54029 无畸形键', !Object.keys(s.locations).some((id) => id.indexOf('oa_54029_rt_') === 0));
  ok('每局恰好移除 4 张未知地点', s.flags.rt54029Removed.length === 4, s.flags.rt54029Removed.join(','));
  ok('未知地点牌库恰好 7 张', s.locationDeck.length === 7, s.locationDeck.join(','));
  ok('巫宅遗址在牌库底部 4 张', s.locationDeck.slice(-4).indexOf('05137') >= 0, s.locationDeck.join(','));
  ok('移除的 4 张不在牌库', s.flags.rt54029Removed.every((id) => s.locationDeck.indexOf(id) < 0));
  ok('新版未知地点初始均在场外', ['54030','54031','54032','54033'].every((id) => s.locations[id].inPlay === false));
  ok('基础与新版未知地点总数 11', ['05134','05135','05136','05137','05138','05139','05140','54030','54031','54032','54033'].filter((id) => s.locations[id]).length === 11);
}

{
  const s = init();
  const loc = s.locations['54030'];
  loc.inPlay = true; loc.revealed = true; s.inv.location = '54030';
  s.encounter.deck = [{ id: '05143', cardId: '05143', name: '爱管闲事的魔宠', type: 'treachery', traits: '巫术' }];
  s.chaos = ['auto'];
  RET.hooks.enterLocation(s, { to: loc, inv: s.inv, wasRevealed: false, rng: () => 0.1 });
  ok('54030 揭示意志(3)失败抽遭遇', s.encounter.deck.length === 0 && s.encounter.discard.some((c) => c.cardId === '05143'));

  const s2 = init();
  const l2 = s2.locations['54030']; l2.inPlay = true; l2.revealed = true; s2.inv.location = '54030';
  s2.encounter.deck = [{ id: '05143', cardId: '05143', name: '爱管闲事的魔宠', type: 'treachery', traits: '巫术' }];
  s2.chaos = ['-8'];
  RET.hooks.enterLocation(s2, { to: l2, inv: s2.inv, wasRevealed: false, rng: () => 0.1 });
  const drawn = s2.encounter.discard[0] || {};
  ok('54030 失败低 3 点使抽到的遭遇获得涌动', drawn.surge === true, drawn.surge);
}

{
  const s = init();
  const loc = s.locations['54031']; loc.inPlay = true; loc.revealed = true; s.inv.location = '54031';
  const n = E.helpers.spawnEnemy(s, 'e05149', '05131');
  n.doom = 3;
  s.inv.stats.combat = 99;
  const ab = RET.locationAbilities['54031'];
  ab.use(s, s.inv, loc, () => 0.1);
  ok('54031 成功从那赫卜移除 1 毁灭', n.doom === 2 && s.flags.rt54029PriceSuccess === true, n.doom);
  ok('54031 团队每场一次成功', ab.can(s, s.inv) === '本场游戏已经成功使用过');

  const s2 = init();
  s2.flags.rt54029NahabDoom = 0;
  s2.locations['54031'].haunted = undefined;
  RET.locations['54031'].haunted(s2, s2.inv);
  ok('54031 闹鬼即使那赫卜不在场也记 1 毁灭', s2.flags.rt54029NahabDoom === 1, s2.flags.rt54029NahabDoom);
}

{
  const s = init();
  const loc = s.locations['54032']; loc.inPlay = true; loc.revealed = true; s.inv.location = '54032';
  loc.clues = 1;
  s.locations['54030'].inPlay = true; s.locations['54030'].revealed = true;
  s.inv.stats.agi = 99;
  RET.locationAbilities['54032'].use(s, s.inv, loc, () => 0.1);
  ok('54032 敏捷调查获得线索', loc.clues === 0 && s.inv.clues === 1, s.inv.clues);
  ok('54032 成功后提供异次元移动选择', s.pendingChoice && s.pendingChoice.id === 'rt54029NinthWardMove');
  s.inv.location = '54032';
  ok('54032 在主动调查员回合隐藏值 -1', RET.shroudModifier(s, s.inv, loc, 5) === 4);
  RET.hooks.choiceResolved(s, { id: 'rt54029NinthWardMove', invId: s.inv.id, choice: '54030' });
  ok('54032 选择后移动到异次元地点', s.inv.location === '54030');
  RET.locationAbilities['54032'].can ? null : null;

  const s2 = init();
  RET.locations['54032'].haunted(s2, s2.inv);
  ok('54032 闹鬼锁住本轮离开', s2.inv.moveLock && s2.inv.moveLock.loc === '54032' && s2.inv.moveLock.round === s2.round);
}

{
  const s = init();
  s.flags.rt54029NahabDamage = 0;
  s.inv.stats.will = 99;
  RET.locationAbilities['54033'].use(s, s.inv, s.locations['54033'], () => 0.1);
  ok('54033 成功对不在场那赫卜记 3 伤害', s.flags.rt54029NahabDamage === 3, s.flags.rt54029NahabDamage);
  ok('54033 团队每场一次成功', RET.locationAbilities['54033'].can(s, s.inv) === '本场游戏已经成功使用过');
}

console.log('\n54029 专项: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;

