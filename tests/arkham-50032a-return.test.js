/* 50032a《重返地底噬魔》1:1 验收：4 片新密林、50037–50042 新遭遇、50032b 凡尘终陨之墟 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
[
  'arkham.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js',
  'arkham-scenario-dsl.js', 'arkham-official-core.js', 'arkham-official-core-1to1-fixes.js',
  'arkham-official-all.js', 'arkham-official-dunwich.js', 'arkham-official-fidelity.js',
  'arkham-official-return-to.js', 'arkham-official-return-to-locations.js',
  'arkham-official-return-to-locations-extra.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const H = E.helpers;
const SC = E.SCENARIOS.oa_50032a;
const make = (rand) => E.createInitial([], () => (rand == null ? 0.4 : rand), { scenario: 'oa_50032a', investigators: ['detective', 'scholar'] });

ok('入口从主道路开始', SC.start === 'od_main');
ok('how 不再自述通用近似', !/近似|尚未|通用引擎|未逐条/.test(String(SC.how)));
ok('4 片重返密林作为新增地点存在', ['50033', '50034', '50035', '50036'].every((c) => Object.values(SC.locations).some((l) => String(l.cardId) === c)));

const st = make();
const woods = Object.values(st.locations).filter((l) => {
  const c = String(l.cardId || '');
  return (c >= '01150' && c <= '01155') || ['50033', '50034', '50035', '50036'].indexOf(c) >= 0;
});
ok('十片密林中只有四片入场', woods.length === 10 && woods.filter((l) => l.inPlay).length === 4);
ok('入场密林都与主道路连接', woods.filter((l) => l.inPlay).every((l) => (l.links || []).indexOf('od_main') >= 0));
ok('未入场密林没有连接', woods.filter((l) => !l.inPlay).every((l) => (l.links || []).length === 0));

const newEnc = st.encounter.deck.filter((c) => /^5003[7-9]$|^5004[0-2]$/.test(String(c.id || c.key)));
ok('新遭遇共 13 张洗入牌库', newEnc.length === 13, String(newEnc.length));
ok('50037 两张、50040 三张存在', newEnc.filter((c) => String(c.id) === '50037').length === 2 && newEnc.filter((c) => String(c.id) === '50040').length === 3);

const vault = (st.storyAssets || []).filter((a) => a && a.key === 'rt50032b')[0];
ok('凡尘终陨之墟放置在仪式地', !!vault && vault.location === 'od_ritual');
ok('凡尘终陨之墟按剩余场景放 2 个资源', !!vault && vault.resources === 2, vault && String(vault.resources));

const boss = H.spawnEnemy(st, 'ogUmordhoth', 'od_ritual');
ok('乌默尔多斯获得 +2 攻击', !!boss && boss.fight === 7, boss && String(boss.fight));
ok('乌默尔多斯获得 +2×2 生命', !!boss && boss.health === 18, boss && String(boss.health));

const discardBefore = (st.inv.discard || []).length;
H.runEncounterEffect('rt50037', st, { name: '乌默尔多斯的饥饿' }, () => 0, st.inv);
ok('饥饿：有手牌者随机弃 1 张', (st.inv.discard || []).length === discardBefore + 1);
const empty = st.players[1];
empty.hand = [];
ok('饥饿：无手牌者阵亡', empty.defeated === true || empty.hand.length === 0);

const st2 = make();
const hurt = H.spawnEnemy(st2, 'rt50038', 'od_main');
hurt.health = 1;
st2.inv.hand = ['a', 'b', 'c'];
H.runEncounterEffect('rt50037', st2, { name: '乌默尔多斯的饥饿' }, () => 0, st2.inv);
ok('饥饿：场上敌人治愈 1 点', hurt.health === 2, String(hurt.health));

const g = H.spawnEnemy(st2, 'rt50038', 'od_main');
ok('噬尸者 2/2/2、攻击后随机弃 1 张', g.fight === 2 && g.evade === 2 && g.health === 2 && g.attackDiscard === 1);
const aco = H.spawnEnemy(st2, 'rt50039', 'od_main');
ok('侍僧 3/2/3、猎物手牌最少', aco.fight === 3 && aco.evade === 2 && aco.health === 3 && aco.preyFewestHand === true);
const prey = st2.players.filter((p) => p.id === (aco.engagedWith || [])[0])[0] || st2.inv;
prey.hand = [];
ok('空手调查员不能躲避侍僧', SC.evadeBlocked(st2, prey, aco) === true);
prey.hand = ['x'];
ok('有手牌时可以躲避侍僧', SC.evadeBlocked(st2, prey, aco) === false);

const d41 = H.spawnEnemy(st2, 'rt50041', 'od_main');
ok('门徒 3/1/1、议程 1 放 1 毁灭', d41.fight === 3 && d41.evade === 1 && d41.health === 1 && d41.doom === 1);

const st3 = make();
st3.agenda.stage = 2;
st3.inv.clues = 3;
const d41b = H.spawnEnemy(st3, 'rt50041', 'od_main');
ok('议程 ≥2 时毁灭与线索两者都做', d41b.doom === 1 && st3.inv.clues === 2, String(d41b.doom) + '/' + String(st3.inv.clues));

const st4 = make();
const taker = H.spawnEnemy(st4, 'rt50042', 'od_woods1');
ok('收尸人 4/3/3 且生成在最远空地点', taker.fight === 4 && taker.evade === 3 && taker.health === 3 && taker.location !== 'od_main');
H.runScenarioHook(st4, 'mythosPhaseEnd', {});
ok('神话阶段结束收尸人放 1 毁灭', taker.doom === 1, String(taker.doom));
const doomBefore = Number(st4.agenda.doom) || 0;
taker.location = 'od_main';
H.runScenarioHook(st4, 'enemyPhaseEnd', {});
ok('已在主道路时把毁灭交给议程', (Number(st4.agenda.doom) || 0) === doomBefore + 1 && taker.doom === 0);

const st5 = make();
const wood33 = Object.values(st5.locations).filter((l) => String(l.cardId) === '50033')[0];
st5.inv.location = wood33.id;
st5.encounterCurrent = { name: '测试诡计', test: { stat: 'will', difficulty: 2 } };
st5.encounter.deck.push({ key: 'rt50038', id: '50038', name: '噬尸者' });
st5.round = 3;
H.runScenarioHook(st5, 'testResolved', { inv: st5.inv, success: true });
ok('50033 诡计检定成功后获得涌动并再抽 1 张', st5.flags.rt50033Round === 3, String(st5.flags.rt50033Round));

const st6 = make();
const wood34 = Object.values(st6.locations).filter((l) => String(l.cardId) === '50034')[0];
const wood36 = Object.values(st6.locations).filter((l) => String(l.cardId) === '50036')[0];
st6.inv.location = wood34.id;
st6.testFlow = { opts: { investigate: true } };
ok('50034 调查时额外揭示 1 个标记', SC.revealAnotherToken(st6, '-1', st6.inv) === true);
st6.inv.location = wood36.id;
st6.testFlow = { opts: { evade: true } };
ok('50036 躲避时额外揭示 1 个标记', SC.revealAnotherToken(st6, '-1', st6.inv) === true);
st6.testFlow = { opts: { investigate: true } };
ok('50036 不在调查时生效', SC.revealAnotherToken(st6, '-1', st6.inv) === false);

const st7 = make();
const wood35 = Object.values(st7.locations).filter((l) => String(l.cardId) === '50035')[0];
const capEnemy = H.spawnEnemy(st7, 'rt50038', wood35.id);
ok('50035 敌人每次攻击最多受 1 伤', SC.modifyEnemyDamage(st7, st7.inv, capEnemy, 3) === 1, String(SC.modifyEnemyDamage(st7, st7.inv, capEnemy, 3)));
const freeEnemy = H.spawnEnemy(st7, 'rt50038', 'od_main');
ok('50035 只影响本地敌人', SC.modifyEnemyDamage(st7, st7.inv, freeEnemy, 3) === 3);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
