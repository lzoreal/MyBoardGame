/* 重返剧本章节继承：39 个入口 */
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
  'arkham-official-return-to.js', 'arkham-official-return-to-locations.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;

ok('继承入口数量', Object.keys(E.returnToBaseMap).length === 39, Object.keys(E.returnToBaseMap).length);
ok('53066 已继承时间倒流', E.SCENARIOS.oa_53066.fidelity === 'manual' && E.SCENARIOS.oa_53066.returnToOf === 'oa_04344');

let booted = 0;
let inherited = 0;
for (const key of Object.keys(E.returnToBaseMap)) {
  const sc = E.SCENARIOS[key];
  const base = E.SCENARIOS[E.returnToBaseMap[key]];
  if (!sc || !base) { ok(key + ' 存在', false); continue; }
  if (sc.returnToOf === (base.key || E.returnToBaseMap[key]) && sc.fidelity === 'manual') inherited++;
  for (const players of [['detective'], ['detective', 'scholar']]) {
    try {
      const s = E.createInitial([], () => 0.2, { scenario: key, investigators: players });
      const started = s.locations[s.players[0].location];
      const okBoot = s.players.length === players.length && started && s.act && s.agenda
        && s.act.stage === 1
        && (key === 'oa_53066' ? s.agenda.stage === 0 : s.agenda.stage === 1);
      if (okBoot) booted++;
      else ok(key + ' 开局结构', false, players.length + '人');
    } catch (e) {
      ok(key + ' 开局异常', false, e.message);
    }
  }
  ok(key + ' 幕数继承', sc.act.length === base.act.length, sc.act.length + '/' + base.act.length);
  const agendaWant = key === 'oa_51025' ? base.agenda.length + 1 : base.agenda.length;
  ok(key + ' 议程数继承', sc.agenda.length === agendaWant, sc.agenda.length + '/' + agendaWant);
  ok(key + ' 起点继承', sc.start === base.start, sc.start);
  const added = sc.returnToAddedLocations || [];
  ok(key + ' 重返新增地点全部接入', added.every((id) => sc.locations[id] && (sc.locations[id].links || []).length >= 1), added.length);
}

ok('39 个重返入口全部为手工章节', inherited === 39, inherited);
ok('39 个入口单人/双人开局', booted === 78, booted);
const allAdded = Object.keys(E.returnToBaseMap).flatMap((key) => (E.SCENARIOS[key].returnToAddedLocations || []).map((id) => [key, E.SCENARIOS[key].locations[id]]));
const allReplaced = Object.keys(E.returnToBaseMap).flatMap((key) => (E.SCENARIOS[key].returnToReplacedLocations || []).map((x) => [key, x, E.SCENARIOS[key].locations[x.id]]));
ok('占位场景区域不注入', allAdded.every(([, loc]) => !['场景入口', '场景深处', '场景核心'].includes(loc.name)), allAdded.length);
ok('同名重返地点原位替换', allReplaced.every(([, x, loc]) => loc && String(loc.cardId) === String(x.cardId).split('_').pop() && loc.name === x.name), allReplaced.length);
ok('真实重返地点总数', allAdded.length + allReplaced.length === 114, allAdded.length + allReplaced.length);

for (const [key, next] of [['oa_50011', 'oa_50025'], ['oa_50025', 'oa_50032a'], ['oa_54016', 'oa_54017']]) {
  ok(key + ' 重返链', E.SCENARIOS[key] && E.SCENARIOS[key].next === next, E.SCENARIOS[key] && E.SCENARIOS[key].next);
}

const dim = E.SCENARIOS.oa_52059;
ok('52059 继承卡城幽影三幕', dim.act.length === 3, dim.act.length);
ok('52059 重返宫殿接入', !!dim.locations[dim.returnToAddedLocations[0]], Object.keys(dim.locations).length);
ok('52059 重返宫殿与基点相连', (dim.locations[dim.returnToAddedLocations[0]].links || []).length >= 1);

const house = E.SCENARIOS.oa_51015;
ok('51015 继承百赌百胜三幕', house.act.length === 3, house.act.length);
ok('51015 重返地点 51016 接入', Object.values(house.locations).some((loc) => String(loc.cardId) === '51016'));
ok('51015 地点能力继承', !!house.locationAbilities && !!house.locationAbilities['02073']);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');

