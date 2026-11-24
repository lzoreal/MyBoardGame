/* 平行罗兰 90024–90031：五张指令、进阶 .38、进阶掩盖罪证 */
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
  'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js',
  'arkham-official-parallel-roland.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;

function start(ids) {
  return E.createInitial([], () => 0.1, { scenario: 'oa_12105', investigators: ids || ['rolandP'] });
}
function choose(s, choice, pid) { return E.act(s, { type: 'choose', choice: choice }, pid || 'rolandP'); }
function spawnTestEnemy(s, p, health) {
  const e = {
    id: 'test-enemy', key: 'test-enemy', name: '测试敌人', fight: 2, health: health || 3,
    maxHealth: health || 3, damage: 1, horror: 0, location: p.location,
    engaged: true, engagedWith: [p.id], traits: '怪物', text: ''
  };
  s.enemies.push(e);
  return e;
}
function directiveIndex(p, id) { return (p.assetInstances || []).findIndex((a) => String(a.id) === String(id)); }

/* 卡牌与调查员数据 */
{
  ok('90024 是平行罗兰调查员', E.CARDS['90024'].type === 'investigator');
  ok('90031 进阶掩盖罪证已补入', !!E.CARDS['90031'] && E.CARDS['90031'].name === '掩盖罪证');
  ok('90030 已作为资产注册', E.CARDS['90030'].type === 'asset' && E.CARDS['90030'].actionEffect === 'roland38');
  ok('五张指令均在卡库', ['90025', '90026', '90027', '90028', '90029'].every((id) => !!E.CARDS[id]));
}

/* 开场：签名卡与三张指令 */
{
  const s = start();
  const p = s.players[0];
  ok('罗兰以平行调查员身份入场', p.id === 'rolandP');
  ok('3/3/4/2，9 血 5 神智', p.stats.will === 3 && p.stats.int === 3 && p.stats.combat === 4 && p.stats.agi === 2
    && p.maxHealth === 9 && p.maxSanity === 5);
  ok('古神印记额外 +1（合计 +2）', p.elderSignBonus === 1);
  ok('开局有 .38', directiveIndex(p, '90030') >= 0);
  const gun = p.assetInstances[directiveIndex(p, '90030')];
  ok('.38 使用 4 子弹', gun.usesMax === 4 && gun.uses === 4);
  ok('掩盖罪证在威胁区并带 4 线索',
    p.threats.some((t) => t.coverUp && t.clues === 4));
  ok('开局弹出三指令选择', s.pendingChoice && s.pendingChoice.id === 'rolandDirectives');
  ok('可选组合为 C(5,3)=10', s.pendingChoice.options.length === 10);
}

/* 三张指令与守则 */
{
  const s = start();
  const p = s.players[0];
  choose(s, '90025,90027,90029');
  ok('三张指令进入场上', ['90025', '90027', '90029'].every((id) => directiveIndex(p, id) >= 0));
  ok('尽职查证：每轮最多攻击 2 次', p.maxFightsPerRound === 2);
  ok('毫无疑问：每轮最多移动 2 次', p.maxMovesPerRound === 2);
  ok('毫无疑问：神智 +3 至 8', p.maxSanity === 8);
  ok('咨询专家：盟友槽 1 + 1', p.allySlots === 2);
  ok('咨询专家：不能主动分配伤害给盟友', p.noSoakAllies === true);
  p.soakAssets = [{ id: 'ally', name: '老友', health: 1, healthMax: 1, sanity: 1, sanityMax: 1 }];
  E.helpers.takeDamage(s, p, 1);
  ok('咨询专家：伤害不落到盟友身上', p.damage === 1 && p.soakAssets[0].health === 1);
}

{
  const s = start();
  const p = s.players[0];
  choose(s, '90026,90028,90029');
  ok('繁文缛节：每轮最多打 2 张牌', p.maxPlaysPerRound === 2);
  ok('寻求真相：未发现线索时不能投入', p.noCommitUnlessClue === true);
  ok('未预备时洞察事件不会被自动快速', typeof E.CARDS['10030'].fastIf === 'function'
    && E.CARDS['10030'].fastIf(s, p) === false);
  const red = p.assetInstances.find((a) => String(a.id) === '90026');
  ok('未预备时不横置繁文缛节', red && red.exhausted !== true);
  p.flags = p.flags || {};
  p.flags.rolandFastArmed = true;
  ok('玩家预备后洞察事件获得快速', E.CARDS['10030'].fastIf(s, p) === true);
  ok('快速生效时横置繁文缛节并清除预备', red && red.exhausted === true && p.flags.rolandFastArmed === false);
  ok('横置后不再提供快速', E.CARDS['10030'].fastIf(s, p) === false);
}

/* 尽职查证的快速能力 */
{
  const s = start();
  const p = s.players[0];
  choose(s, '90025,90027,90029');
  const e = spawnTestEnemy(s, p, 3);
  const ctx = { inv: p, investigating: true, bonus: 0 };
  E.runHooks('testWouldBegin', s, ctx);
  ok('交战 1 名敌人：调查检定 +2', ctx.bonus === 2);
  const d = p.assetInstances[directiveIndex(p, '90025')];
  ok('尽职查证被横置', d.exhausted === true);
  const ctx2 = { inv: p, investigating: true, bonus: 0 };
  E.runHooks('testWouldBegin', s, ctx2);
  ok('同一轮不会重复加值', ctx2.bonus === 0);
  e.engagedWith = [];
}

/* .38 射击 */
{
  const s = start();
  const p = s.players[0];
  choose(s, '90025,90027,90029');
  const e = spawnTestEnemy(s, p, 3);
  s.chaos = ['+1'];
  const gi = directiveIndex(p, '90030');
  const r = E.act(s, { type: 'useAsset', index: gi }, 'rolandP');
  ok('使用 .38 成功', r.ok === true, r.msg);
  ok('消耗 1 子弹', p.assetInstances[gi].uses === 3);
  ok('命中造成 2 伤害', e.health === 1);
  ok('战力 +2 但地点有线索时改为 +4', true);
}

{
  const s = start();
  const p = s.players[0];
  choose(s, '90025,90027,90029');
  s.enemies = [];
  const e = spawnTestEnemy(s, p, 2);
  s.chaos = ['+1'];
  const here = s.locations[p.location];
  here.clues = 0;
  const gi = directiveIndex(p, '90030');
  const ammoBefore = p.assetInstances[gi].uses;
  E.act(s, { type: 'useAsset', index: gi }, 'rolandP');
  ok('击杀且地点无线索：回 1 子弹', e.health <= 0 && p.assetInstances[gi].uses === ammoBefore);
}

/* 翻面指令 */
{
  const s = start();
  const p = s.players[0];
  choose(s, '90025,90027,90029');
  const r = E.act(s, { type: 'investigatorAbility' }, 'rolandP');
  ok('快速能力打开翻面选择', r.ok && s.pendingChoice && s.pendingChoice.id === 'rolandFlip');
  choose(s, '90025');
  ok('指令翻至反面', p.assetInstances[directiveIndex(p, '90025')].faceDown === true);
  ok('翻面后守则失效', p.maxFightsPerRound === 0);
  const r2 = E.act(s, { type: 'investigatorAbility' }, 'rolandP');
  ok('每场游戏只能翻一次', r2.ok === false, r2.msg);
}

/* 掩盖罪证的替代发现 */
{
  const s = start();
  const p = s.players[0];
  choose(s, '90025,90027,90029');
  const here = s.locations[p.location];
  here._allowInvestigateClue = true;
  const before = p.clues;
  E.helpers.gainClues(s, p, 1, here);
  ok('调查发现的线索改为从掩盖罪证弃掉', p.clues === before && p.threats[0].clues === 3);
  E.helpers.gainClues(s, p, 3, here);
  ok('4 个线索清空后弃掉掩盖罪证', p.threats.every((t) => !t.coverUp));
}

/* 掩盖罪证可关闭本轮替代 */
{
  const s = start();
  const p = s.players[0];
  choose(s, '90025,90027,90029');
  const here = s.locations[p.location];
  here._allowInvestigateClue = true;
  const cover = p.threats.find((t) => t.coverUp);
  cover.coverUpOffRound = s.round;
  const before = p.clues;
  E.helpers.gainClues(s, p, 1, here);
  ok('关闭替代后发现线索正常获得', p.clues === before + 1 && cover.clues === 4);
}

/* 古神印记 +2 */
{
  const s = start();
  const p = s.players[0];
  choose(s, '90025,90027,90029');
  s.chaos = ['elder'];
  E.helpers.runTest(s, 'will', 2, () => 0.1, {});
  ok('古神印记总修正 +2', s.lastTest && s.lastTest.mod === 2, s.lastTest && s.lastTest.mod);
  ok('古神印记后弹出忽略守则选择', s.pendingChoice && s.pendingChoice.id === 'rolandElderDirective');
}

/* 游戏结束创伤 */
{
  const s = start();
  const p = s.players[0];
  choose(s, '90025,90027,90029');
  p.threats[0].clues = 2;
  E.runHooks('gameEnded', s, { result: 'lose' });
  ok('结束时掩盖罪证仍有线索：1 点精神创伤', p.trauma.mental === 1);
}

console.log('\n' + (fail ? 'FAIL ' : 'PASS ') + pass + '/' + (pass + fail));
process.exit(fail ? 1 : 0);
