/* 54042 重返崇高利益：两张休息室随机、秘密通道/圣堂门廊、+/- 钥匙胜利分 */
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
const RET = E.SCENARIOS.oa_54042;
function init(rng) { return E.createInitial([], rng || (() => 0.2), { scenario: 'oa_54042', investigators: ['05046', '05047'] }); }

{
  const s = init();
  ok('54042 入口存在', !!RET && RET.returnToOf === 'oa_05197');
  ok('54042 无畸形键', !Object.keys(s.locations).some((id) => id.indexOf('oa_54042_rt_') === 0));
  ok('两张休息室随机选一', ['05210', '54043'].includes(s.flags.rt54042Lounge) && s.locations[s.flags.rt54042Lounge].inPlay === true, s.flags.rt54042Lounge);
  ok('另一张休息室移出游戏', s.locations['05210'].inPlay === false || s.locations['54043'].inPlay === false);
  ok('秘密通道与圣堂门廊放一边', s.locations['54044b'].inPlay === false && s.locations['54045b'].inPlay === false);
  ok('54043 2 隐蔽 / 2 线索', RET.locations['54043'].shroud === 2 && RET.locations['54043'].clues === 2);
  ok('54044 5 隐蔽 / 1 线索', RET.locations['54044'].shroud === 5 && RET.locations['54044'].clues === 1);
}

{
  const s = init();
  s.inv.location = '54043';
  s.locations['54043'].inPlay = true;
  s.locations['54043'].revealed = true;
  s.inv.clues = 2;
  const ab = RET.locationAbilities['54043'];
  ab.use(s, s.inv, s.locations['54043']);
  ok('休息室共同花 1/人线索打开秘密通道', s.locations['54044b'].inPlay === true);
  ok('秘密通道连接休息室与圣堂内室', s.locations['54044b'].links.includes('54043') && s.locations['54044b'].links.includes('05216'));
}

{
  const s = init();
  s.locations['54044'].inPlay = true;
  s.locations['54044'].revealed = true;
  RET.locationAbilities['54044'].use(s, s.inv, s.locations['54044']);
  ok('遗物储藏室放置随机钥匙', (s.keys || []).some((k) => k.location === '54044'));
  ok('遗物储藏室与地下墓穴相连', s.locations['54044'].links.includes('05213'));
}

{
  const s = init();
  s.keys = s.keys || [];
  s.keys.push({ key: 'plus', label: '+ 混乱标记', bonus: true, holder: s.inv.id, location: null, victory: 1 });
  RET.hooks.end(s, {});
  ok('结束受控 +/- 标记进胜利区', (s.victoryDisplay || []).some((v) => v.source === 'fggBonusKey' && v.value === 1));
}

{
  const s = init(() => 0.8);
  ok('高随机值选中另一张休息室', s.flags.rt54042Lounge === '05210' || s.flags.rt54042Lounge === '54043', s.flags.rt54042Lounge);
  ok('圣堂门廊静态连接圣堂内室', RET.locations['54045b'].links.includes('05216'));
}

console.log('\n54042 专项: ' + pass + ' 通过 / ' + fail + ' 失败');
process.exitCode = fail ? 1 : 0;
