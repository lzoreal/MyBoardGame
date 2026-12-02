/* 04344 幕、无议程、探索牌库、遗物与伊格 1:1 验收 */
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
const SC = E.SCENARIOS.oa_04344;
ok('04344 fidelity = manual', SC.fidelity === 'manual', SC.fidelity);
const RET = E.SCENARIOS.oa_53066;
const init = (id) => E.createInitial([], () => 0.1, { scenario: id, investigators: ['detective'] });

ok('04344 三幕卡号正确', SC.act.length === 3 && SC.act.map((a) => a.cardId).join(',') === '04345,04346,04347');
ok('第 1 幕 3 线索团队花费', SC.act[0].clues === 3 && !!SC.act[0].groupClues);
ok('第 2 幕只能时间石室团队花费', SC.act[1].clues === 2 && SC.act[1].groupAt === 'oa_04344_chamber');
ok('第 3 幕伊格被击败推进 R1', SC.act[2].clues === 0 && !!SC.act[2].autoAdvance.flag
  && SC.act[2].resolution === 'R1' && !!SC.resolutions.R1);

ok('04344 没有议程', SC.agenda.length === 0 && SC.agendaAll.length === 0 && SC.noAgenda === true);
ok('04344 启用探索动作', SC.explore === true && RET.explore === true);
const base = init('oa_04344');
ok('开局议程状态为无议程', base.agenda.none === true && base.agenda.stage === 0);
const beforeDoom = base.agenda.doom;
E.helpers.addDoom(base, 2);
ok('无议程场景不累计议程毁灭', base.agenda.doom === beforeDoom && base.agenda.stage === 0);

ok('开局仅入口在场', base.locations.oa_04344_entry.inPlay === true
  && ['oa_04344_grand', 'oa_04344_burial', 'oa_04344_secret', 'oa_04344_underground', 'oa_04344_hall', 'oa_04344_chamber']
    .every((id) => base.locations[id].inPlay === false));
ok('探索牌库为 5 地点 + 5 诡计', base.explorationDeck.length === 10
  && base.explorationDeck.filter((x) => x.kind === 'location').length === 5
  && base.explorationDeck.filter((x) => x.kind === 'treachery').length === 5);
ok('时间石室开局不在探索牌库', !base.explorationDeck.some((x) => x.kind === 'location' && x.id === 'oa_04344_chamber'));
ok('时代遗物开局放在一边', base.storyAssets.some((a) => a.key === 'tfa04344Relic' && a.location === 'setAside'));

base.inv.clues = 3;
const adv1 = E.act(base, { type: 'advanceAct' });
ok('第 1 幕推进', adv1.ok && base.act.stage === 2);
ok('时间石室洗入探索牌库', base.explorationDeck.some((x) => x.kind === 'location' && x.id === 'oa_04344_chamber'));
ok('第 1 幕进胜利区并获复仇 2', base.victoryDisplay.some((v) => v.id === '04345' && v.vengeance === 2)
  && base.vengeance >= 2, base.vengeance);

base.inv.location = 'oa_04344_entry';
base.inv.clues = 2;
const advOutside = E.act(base, { type: 'advanceAct' });
ok('第 2 幕不在时间石室不能推进', !advOutside.ok && base.act.stage === 2);

base.inv.location = 'oa_04344_chamber';
base.locations.oa_04344_chamber.inPlay = true;
base.inv.clues = 2;
const adv2 = E.act(base, { type: 'advanceAct' });
ok('第 2 幕在时间石室推进', adv2.ok && base.act.stage === 3);
ok('选择在场调查员控制时代遗物', base.storyAssets.some((a) => a.key === 'tfa04344Relic'
  && a.controller === base.inv.id && a.location === 'oa_04344_chamber'));
ok('伊格生成在时间石室', base.enemies.some((e) => e.cardId === '04296' && e.location === 'oa_04344_chamber'));
ok('伊格生命为 6 + 每调查员 6', base.enemies.find((e) => e.cardId === '04296').health === 12);
ok('第 2 幕进胜利区并再获复仇 2', base.victoryDisplay.some((v) => v.id === '04346' && v.vengeance === 2)
  && base.vengeance >= 4, base.vengeance);

const relicAbility = SC.storyAbilityFor(base, base.storyAssets.find((a) => a.key === 'tfa04344Relic'), base.inv);
ok('第 3 幕时代遗物有检定行动', !!relicAbility && /意志/.test(relicAbility.label) && relicAbility.cost === 1);
ok('第 3 幕目标为伊格被击败', base.act.stage === 3 && !!SC.act[2].autoAdvance.flag);
const advBeforeYig = E.act(base, { type: 'advanceAct' });
ok('伊格未死不能手动推进第 3 幕', !advBeforeYig.ok && base.act.stage === 3);

const yig = base.enemies.find((e) => e.cardId === '04296');
yig.health = 1;
E.helpers.damageEnemy(base, yig, 3);
ok('击败伊格设置推进标记', base.flags.tfa04344YigDefeated === true);
ok('击败伊格进入 R1 结局选择', !!base.pendingResolution && base.pendingResolution.choices.join(',') === 'R1');

const ret = init('oa_53066');
ok('53066 继承三幕', RET.act.length === 3 && RET.act[2].cardId === '04347');
ok('53066 继承无议程', RET.agenda.length === 0 && RET.noAgenda === true && ret.agenda.none === true);
ok('53066 继承探索牌库', ret.explorationDeck.length === 7
  && ret.explorationDeck.every((x) => x.kind === 'location')
  && !ret.explorationDeck.some((x) => x.kind === 'treachery')
  && !ret.explorationDeck.some((x) => x.kind === 'location' && x.id === 'oa_04344_chamber'));
ok('53066 使用 9 张重返地点', Object.keys(RET.locations).length === 9
  && ['53019', '53020', '53021', '53022', '53023', '53024', '53025', '53026', '53027']
    .every((id) => Object.keys(RET.locations).some((k) => RET.locations[k].cardId === id)));
ok('53066 移除基础埋骨坑/密道/地下遗迹', ['oa_04344_burial', 'oa_04344_secret', 'oa_04344_underground']
  .every((id) => !ret.locations[id]));
ok('53066 入口可在任意地点检查火把', RET.locationAbilitiesFor(ret, ret.locations[ret.inv.location], ret.inv)
  .some((a) => /火把/.test(a.label)));
ok('53066 时间石室卡面胜利2复仇2', ret.locations.oa_04344_chamber.cardId === '53027'
  && ret.locations.oa_04344_chamber.victory === 2 && ret.locations.oa_04344_chamber.vengeance === 2);
ret.locations.oa_04344_grand.inPlay = true;
ret.locations.oa_04344_grand.revealed = true;
E.helpers.runScenarioHook(ret, 'roundEnd', { round: 1 });
ok('53066 大礼堂复仇计入胜利区', ret.victoryDisplay.some((v) => v.id === '53026' && v.source === 'location')
  && ret.vengeance === 1, ret.vengeance);
const retInv = ret.inv;
ret.encounter.deck.push({ key: '04092', name: '不祥之兆' });
const retDeckBefore = ret.encounter.deck.length;
const deckBefore = ret.explorationDeck.length;
E.helpers.runScenarioHook(ret, 'explore', { inv: retInv, location: ret.locations[retInv.location], success: true });
ok('53066 成功探索后遭遇顶牌洗入探索牌库', ret.explorationDeck.length === deckBefore + 1
  && ret.encounter.deck.length === retDeckBefore - 1
  && ret.explorationDeck.some((x) => x.kind === 'treachery' && x.key === '04092'));
ok('53066 遭遇组包含 53071–53080', ['53071', '53072', '53073', '53074', '53075', '53076', '53077', '53078', '53079', '53080']
  .every((id) => (RET.encounters || []).some((c) => String(c.key) === id)));
ok('53066 新增敌人已注册', ['tfa53071', 'tfa53072', 'tfa53077', 'tfa53078', 'tfa53079']
  .every((k) => !!E.ENEMIES[k]));

console.log('\n' + pass + '/' + (pass + fail) + ' 通过');
process.exit(fail ? 1 : 0);
