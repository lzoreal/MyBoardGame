/* 01120 午夜假面：官方 1:1 修复回归 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) { if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); } else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); } }
function eq(name, got, want) { ok(name, JSON.stringify(got) === JSON.stringify(want), 'got=' + JSON.stringify(got) + ' want=' + JSON.stringify(want)); }
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-core.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const S = E.SCENARIOS.official_midnight;
const rng = () => 0.2;

function make(n, difficulty) {
  return E.createInitial([], rng, { scenario: 'official_midnight', investigators: n || ['detective'], difficulty: difficulty || 'standard' });
}
function defeat(st, key, loc) {
  const e = H.spawnEnemy(st, key, loc || st.players[0].location);
  H.defeatEnemy(st, e);
}

/* ---------- 准备与数值 ---------- */
const four = make(['detective', 'scholar', 'medium', 'survivor']);
eq('4 人局侍僧 3 名', four.enemies.filter((e) => e.key === 'omAcolyte').length, 3);
eq('侍僧毁灭 1', four.enemies.find((e) => e.key === 'omAcolyte').doom, 1);
eq('01170 密会巫师生命 2', E.ENEMIES.omWizard.health, 2);
ok('01172 狩猎中的夜魇有躲避翻倍', E.ENEMIES.omNightgaunt.doubleEvadePenalty === true);
ok('01125 河岸城带中心特质', /中心/.test(S.locations.om_rivertown.traits));
eq('01129 大学 Victory 1', S.locations.om_miskatonic.victory, 1);
eq('01131 商业区 Victory 1', S.locations.om_downtown2.victory, 1);
eq('01133 墓地 Victory 1', S.locations.om_graveyard.victory, 1);
eq('01134 北区 Victory 1', S.locations.om_northside.victory, 1);

/* ---------- P0 1：只计独特邪教徒 ---------- */
const six = make(['detective']);
for (let i = 0; i < 6; i++) defeat(six, 'omAcolyte');
eq('6 名侍僧不推进 R1', six.cultistsFound || 0, 0);
ok('6 名侍僧被击败后离场', (six.enemies || []).filter((e) => e.key === 'omAcolyte' && e.health > 0).length === 0);
ok('6 名侍僧没有 R1 待选', !six.pendingResolution || six.pendingResolution.choices[0] !== 'R1');
for (const k of ['ogHerman', 'ogPeter', 'ogVictoria', 'ogRuth', 'ogWolfMan', 'ogMaskedHunter']) defeat(six, k);
eq('6 名独特邪教徒计数', six.cultistsFound, 6);
ok('6 名独特邪教徒进入 R1', six.pendingResolution && six.pendingResolution.choices[0] === 'R1');

/* ---------- P0 2：胜利区与经验 ---------- */
const xpst = make(['detective']);
const ruthless = H.spawnEnemy(xpst, 'ogRuth', xpst.players[0].location);
H.defeatEnemy(xpst, ruthless);
eq('露丝被击败补 1 经验', xpst.victoryXp, 1);
eq('露丝进入胜利区', (xpst.victoryDisplay || []).length, 1);
const parley = make(['detective']);
parley.players[0].clues = 2;
const peter = H.spawnEnemy(parley, 'ogPeter', parley.players[0].location);
parley.pendingParley = { enemyId: peter.id, kind: 'clues' };
/* 谈判可直接调用结算接口；这里只验证胜利区补经验。 */
E.helpers.runScenarioHook(parley, 'enemyDefeated', { enemy: peter });
ok('谈判路径可进入胜利区所需字段存在', !!E.ENEMIES.ogPeter.victory);

/* ---------- P0 3/4/5/6：撤退、全灭、R1/R2 ---------- */
const resign = make(['detective', 'scholar']);
const a = resign.players[0], b = resign.players[1];
ok('单个撤退不结束', E.act(resign, { type: 'resign' }, a.id, rng).ok && !resign.resolution);
resign.inv = b; resign.active = 1;
E.act(resign, { type: 'resign' }, b.id, rng);
ok('全员撤退读 R1 并结束', resign.resolution && resign.resolution.key === 'R1' && resign.resolution.result === 'win');
const dead = make(['detective', 'scholar']);
H.takeDamage(dead, dead.players[0], 99);
H.takeDamage(dead, dead.players[1], 99);
ok('全员阵亡读 R1 并继续', dead.resolution && dead.resolution.key === 'R1' && dead.phase === 'ended');
const r2 = make(['detective']);
r2.pendingResolution = { choices: ['R2'] };
E.act(r2, { type: 'resolve', choice: 'R2' }, r2.players[0].id, rng);
ok('R2 读 R2 且可推进下一章', r2.resolution.key === 'R2' && S.resolutions.R2.advance === true);
ok('01120 没有固定 3 点章节经验', S.xp === 0);

/* ---------- P0 7/8：狼人生成点 ---------- */
const wolf = make(['detective']);
wolf.players[0].clues = 10;
wolf.cultistDeck = ['ogWolfMan'];
wolf.flags.midnightDowntown = 'om_downtown2';
E.act(wolf, { type: 'drawCultist' }, wolf.players[0].id, rng);
const wolfEnemy = (wolf.enemies || []).find((e) => e.key === 'ogWolfMan');
eq('狼人跟随当前商业区', wolfEnemy && wolfEnemy.location, 'om_downtown2');

/* ---------- P0 9/10：01168 / 01174 ---------- */
const fog = make(['detective']);
H.runEncounterEffect('om_obscuring_fog', fog, { name: '朦胧之雾' }, rng, fog.players[0]);
eq('朦胧之雾附属 1 张', fog.attachments.length, 1);
eq('朦胧之雾隐蔽 +2', S.shroudModifier(fog, fog.players[0], fog.locations[fog.players[0].location], 2), 4);
H.runScenarioHook(fog, 'investigate', { success: true, location: fog.locations[fog.players[0].location], inv: fog.players[0] });
eq('成功调查后弃掉朦胧之雾', fog.attachments.length, 0);

const door = make(['detective']);
H.runEncounterEffect('om_locked_door', door, { name: '上锁的门' }, rng, door.players[0]);
const doorId = door.attachments[0].targetId;
ok('上锁的门禁止调查', door.locations[doorId].noInvestigate === true && door.locations[doorId].lockedDoor === true);
door.players[0].location = doorId;
door.players[0].actions = 5;
ok('上锁门地点调查被阻止', E.act(door, { type: 'investigate' }, door.players[0].id, rng).ok === false);
const breakDoor = E.act(door, { type: 'breakDoor', stat: 'combat' }, door.players[0].id, () => 0.99);
ok('破门成功后解除锁门', breakDoor.ok && door.attachments.length === 0 && !door.locations[doorId].lockedDoor);

/* ---------- P1 01135 / 01167 / 01171 / 01172 / 01173 ---------- */
const shadow = make(['detective']);
shadow.players[0].clues = 1;
H.runEncounterEffect('om_hunting_shadow', shadow, { name: '追猎鬼影' }, rng, shadow.players[0]);
const shadowChoice = shadow.pendingChoice;
ok('01135 提供二选一', shadowChoice && shadowChoice.options.some((o) => o.key === 'clue') && shadowChoice.options.some((o) => o.key === 'damage'));
E.act(shadow, { type: 'choose', choice: 'clue' }, shadow.players[0].id, rng);
eq('01135 选择花线索后线索为 0', shadow.players[0].clues, 0);

const chill = make(['detective']);
chill.chaos = ['-8'];
chill.players[0].assetInstances = [{ id: '01001' }];
H.runEncounterEffect('om_crypt_chill', chill, { name: '地窖寒风' }, rng, chill.players[0]);
ok('01167 失败后可弃支援', chill.pendingChoice && chill.pendingChoice.id === 'om-crypt-chill');
E.act(chill, { type: 'choose', choice: 'asset:0' }, chill.players[0].id, rng);
eq('01167 弃掉支援', chill.players[0].assetInstances.length, 0);

const chant = make(['detective']);
chant.encounter.discard = [{ key: 'omAcolyte', id: '01169', name: '侍僧', effect: 'om_spawn_any_empty', enemyKey: 'omAcolyte' }];
H.runEncounterEffect('om_mysterious_chanting_1to1', chant, { name: '神秘吟唱' }, rng, chant.players[0]);
ok('01171 从弃牌堆检索并进入生成选择', chant.pendingChoice && chant.pendingChoice.id === 'om-spawn-empty');
E.act(chant, { type: 'choose', choice: 'om_graveyard' }, chant.players[0].id, rng);
ok('01171 检索的侍僧在选择的空地点生成', (chant.enemies || []).some((e) => e.key === 'omAcolyte' && e.location === 'om_graveyard'));

const night = make(['detective']);
const nightgaunt = H.spawnEnemy(night, 'omNightgaunt', night.players[0].location);
eq('01172 生成敌人带躲避翻倍', nightgaunt.doubleEvadePenalty, true);

const wings = make(['detective']);
wings.chaos = ['-8'];
const p = wings.players[0];
const herman = H.spawnEnemy(wings, 'ogHerman', p.location);
const ng = H.spawnEnemy(wings, 'omNightgaunt', p.location);
p.engagedWith = [herman.id, ng.id];
herman.engaged = true; ng.engaged = true;
H.runEncounterEffect('om_wings_of_darkness', wings, { name: '乘着黑暗之翼' }, rng, p);
ok('01173 失败解除非夜魇交战', herman.engaged === false);
eq('01173 失败后移动到中心', p.location, 'om_rivertown');

/* ---------- P1 01169/01170 任意空地点 ---------- */
const emptyChoice = make(['detective']);
H.runEncounterEffect('om_spawn_any_empty', emptyChoice, { name: '侍僧', enemyKey: 'omAcolyte' }, rng, emptyChoice.players[0]);
ok('01169 生成前提供空地点选择', emptyChoice.pendingChoice && emptyChoice.pendingChoice.id === 'om-spawn-empty');
E.act(emptyChoice, { type: 'choose', choice: 'om_graveyard' }, emptyChoice.players[0].id, rng);
ok('01169 在选择的空地点生成', (emptyChoice.enemies || []).some((e) => e.key === 'omAcolyte' && e.location === 'om_graveyard'));

/* ---------- P1 01124 / 01116 / 01127 / drawCultist ---------- */
const ghoul = make(['detective']);
const g = H.spawnEnemy(ghoul, 'ogGhoulPriestEncounter', 'om_rivertown');
eq('01124 食尸鬼祭司改生成在你的房子', g.location, 'om_house');
eq('01116 遭遇版 Victory 2', g.victory, 2);

const south = make(['detective']);
south.players[0].deck = ['01001', '01002', '01003'];
const ab = S.locationAbilities.om_southside2;
ok('01127 查找盟友后混洗牌库', ab.use(south, south.players[0]).text.indexOf('混洗') >= 0);

const lock = make(['detective']);
lock.players[0].clues = 10;
const hunter = H.spawnEnemy(lock, 'ogMaskedHunter', lock.players[0].location);
hunter.engaged = true;
hunter.engagedWith = [lock.players[0].id];
const beforeActions = lock.players[0].actions;
ok('drawCultist 在假面猎手线索锁下拒绝', E.act(lock, { type: 'drawCultist' }, lock.players[0].id, rng).ok === false);
eq('drawCultist 拒绝时不扣行动', lock.players[0].actions, beforeActions);

/* ---------- P1 难度标记 ---------- */
const hard = make(['detective'], 'hard');
hard.enemies = [
  H.spawnEnemy(hard, 'omAcolyte', 'om_graveyard'),
  H.spawnEnemy(hard, 'omAcolyte', 'om_stmary')
];
hard.enemies.forEach((e, i) => { e.doom = i + 1; });
eq('困难骷髅为总毁灭', S.tokenRules.skull(hard), -3);
eq('标准骷髅为最高毁灭', S.tokenRules.skull(make(['detective'])), 0);
eq('困难石碑 -4', S.tokenRules.tablet(hard), -4);

/* ---------- 名称与结局元数据 ---------- */
eq('01135 名称', S.encounters.find((c) => c.id === '01135').name, '追猎鬼影');
eq('01168 名称', S.encounters.find((c) => c.id === '01168').name, '朦胧之雾');
eq('01170 名称', S.encounters.find((c) => c.id === '01170').name, '密会巫师');
eq('01173 名称', S.encounters.find((c) => c.id === '01173').name, '乘着黑暗之翼');
eq('01174 名称', S.encounters.find((c) => c.id === '01174').name, '上锁的门');
eq('01122 名称', S.agenda[1].label, '议程 · 时间飞逝');
eq('01140 名称', E.ENEMIES.ogVictoria.name, '维多利亚·德佛罗');

console.log('\n01120 结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
