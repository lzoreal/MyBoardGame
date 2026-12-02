/* 54046 重返聚合幻灭：Lodge+Erynn 新版第三幕与束缚仪式 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js',
  'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js',
  'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js', 'arkham-official-tde-06168.js',
  'arkham-official-tde-06206.js', 'arkham-official-tde-06247.js', 'arkham-official-tde-06286.js',
  'arkham-official-tde-06333.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js',
  'arkham-official-return-to.js', 'arkham-official-return-to-locations.js', 'arkham-official-return-to-locations-extra.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const RET = E.SCENARIOS.oa_54046;
function init(flags) {
  const s = E.createInitial([], () => 0.2, { scenario: 'oa_54046', investigators: ['05046', '05047'] });
  Object.assign(s.flags, flags || {});
  RET.hooks.setup(s, { rng: () => 0.2 });
  return s;
}

{
  const s = init({ tcuSidedWithLodge: true, tcuErynnJoined: true });
  ok('54046 入口存在', !!RET && RET.returnToOf === 'oa_05238');
  ok('会所+伊琳启用新版第三幕', s.flags.uadNewActs === true && s.actDefs[2].cardId === '54047', s.actDefs[2].cardId);
  ok('新版第三幕标签', s.actDefs[2].label.indexOf('雾外') >= 0, s.actDefs[2].label);
  ok('第四幕仍为束缚仪式', s.actDefs[3].cardId === '05247');
  ok('新版第三幕快速花线索', !!s.actDefs[2].action && s.actDefs[2].action.cost === 0);
}

{
  const s = init({ tcuSidedWithLodge: true });
  ok('没有伊琳时不替换第三幕', s.flags.uadNewActs !== true && (!s.actDefs || s.actDefs[2].cardId !== '54047'));
}

{
  const s = init({ tcuSidedWithLodge: true, tcuErynnJoined: true });
  s.act.stage = 3;
  RET.hooks.actAdvanced(s, { stage: 3 });
  const anette = s.enemies.filter((e) => e.cardId === '05057');
  ok('第三幕背面生成安妮特', anette.length === 1, anette.length);
  ok('安妮特带 2/人伤害', anette[0].health === anette[0].maxHealth - 4, anette.length && [anette[0].health, anette[0].maxHealth]);
  ok('幽魂陷阱入场', s.locations['05257'].inPlay === true);
}

{
  const s = init({ tcuSidedWithLodge: true, tcuErynnJoined: true });
  const p = s.inv;
  p.clues = 2;
  const ab = s.actDefs[2].action;
  ok('快速行动可执行', ab.can(s, p) === null);
  ab.use(s, p);
  ok('花费 1 线索获得难度 -2', p.clues === 1 && s.flags.uadCircleDiscount === true);
}

console.log('\n54046 专项: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
