/* By the Book（90032）手工化测试 */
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
  'arkham-official-aon.js', 'arkham-official-read-or-die.js', 'arkham-official-by-the-book.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_90032;
const init = (ids) => E.createInitial([], () => 0.1, { scenario: 'oa_90032', investigators: ids || ['detective'] });
const inPlay = (s) => Object.keys(s.locations).filter((id) => s.locations[id].inPlay !== false);
const ab = (s, id, p, word) => SC.locationAbilitiesFor(s, s.locations[id], p)
  .findIndex((x) => x.label.indexOf(word) >= 0);

/* 开局 */
{
  const s = init();
  const p = s.players[0];
  ok('剧本已手工化', SC.fidelity === 'manual' && SC.name === '照章办事');
  ok('9 个地点在场', inPlay(s).length === 9, inPlay(s).length);
  const cons = inPlay(s).filter((id) => s.locations[id].btbConspirator);
  ok('9 个地点各扣 1 名面朝下阴谋者', cons.length === 9, cons.length);
  ok('所有调查员从阿卡姆警察局出发', p.location === 'btb_police');
  ok('罗兰开局额外 1 个线索', p.clues === 1);
  ok('警察局 4 线索、隐蔽 2', s.locations.btb_police.clues === 4 && s.locations.btb_police.shroud === 2);
  ok('议程 6/8 毁灭', s.agenda.max === 6 && s.agenda.stages[1].doom === 8);
  ok('计划 0 线索、目标 10 名邪教徒', s.act.clues === 0 && SC.winCultists === 10);
  const keys = cons.map((id) => s.locations[id].btbConspirator.key);
  ok('阴谋者组成 5 独特 + 3 侍僧 + 1 巫师',
    keys.filter((k) => k === 'btbAcolyte').length === 3
    && keys.filter((k) => k === 'btbWizard').length === 1
    && keys.filter((k) => ['btbWolf', 'btbHerman', 'btbPeter', 'btbVictoria', 'btbRuth'].indexOf(k) >= 0).length === 5);
  ok('随机的商业区与南区各只留 1 个版本',
    inPlay(s).filter((id) => id.indexOf('btb_downtown') === 0).length === 1
    && inPlay(s).filter((id) => id.indexOf('btb_southside') === 0).length === 1);
  ok('你的房子不在场', !s.locations.om_house && !s.locations.btb_house);
}

/* 双人 */
{
  const s = init(['detective', 'scholar']);
  ok('双人同起点，罗兰有 1 线索，另一人 0',
    s.players.every((p) => p.location === 'btb_police')
    && s.players[0].clues === 1 && s.players[1].clues === 0);
}

/* 计划快速：翻开阴谋者 */
{
  const s = init();
  const p = s.players[0];
  p.location = 'btb_northside';
  p.clues = 1;
  const before = s.locations.btb_northside.btbConspirator.name;
  const slot = ab(s, 'btb_northside', p, '翻开阴谋者');
  ok('有阴谋者的地点提供组队翻牌能力', slot >= 0, slot);
  const r = E.act(s, { type: 'locationAbility', slot: slot }, 'detective');
  const e = s.enemies[0];
  ok('花每调查员 1 线索翻开阴谋者', r.ok && p.clues === 0 && !s.locations.btb_northside.btbConspirator);
  ok('阴谋者以敌人身份入场并与触发者交战',
    !!e && e.name === before && e.location === 'btb_northside'
    && e.engaged && (e.engagedWith || []).indexOf('detective') >= 0);
  ok('翻牌后地点保留原能力文本', /花费 5 资源/.test(s.locations.btb_northside.text)
    && s.locations.btb_northside.text.indexOf('阴谋者已经被翻开') >= 0);
}

/* 不可击败：治愈到 1 */
{
  const s = init();
  const p = s.players[0];
  p.location = 'btb_northside';
  p.clues = 1;
  E.act(s, { type: 'locationAbility', slot: ab(s, 'btb_northside', p, '翻开阴谋者') }, 'detective');
  const e = s.enemies[0];
  const wasEngaged = (e.engagedWith || []).indexOf('detective') >= 0;
  E.helpers.damageEnemy(s, e, 99);
  ok('非弱点邪教徒不会被击败，改为剩余 1 生命',
    e.health === 1 && !e.inVictory, e.health);
  ok('治愈后保持交战', e.engaged && wasEngaged);
  ok('不会进入胜利区计数', (s.cultistsFound || 0) === 0);
}

/* 警察局谈判 */
{
  const s = init();
  const p = s.players[0];
  p.location = 'btb_northside';
  p.clues = 1;
  E.act(s, { type: 'locationAbility', slot: ab(s, 'btb_northside', p, '翻开阴谋者') }, 'detective');
  const e = s.enemies[0];
  E.helpers.damageEnemy(s, e, 99);
  p.location = 'btb_police';
  e.location = 'btb_police';
  p.clues = 3;
  const slot = ab(s, 'btb_police', p, '花线索谈判');
  ok('警察局提供花线索谈判能力', slot >= 0, slot);
  const r = E.act(s, { type: 'locationAbility', slot: slot }, 'detective');
  ok('花费等于剩余生命的线索并加入胜利区',
    r.ok && p.clues === 2 && s.cultistsFound === 1 && e.inVictory === true);
  ok('胜利区记录该敌人', (s.victoryDisplay || []).some((x) => x.name === e.name));
}

/* 原卡谈判：赫尔曼弃 4 张 */
{
  const s = init();
  const p = s.players[0];
  const e = E.helpers.spawnEnemy(s, 'btbHerman', p.location);
  p.hand = ['a', 'b', 'c', 'd', 'e'];
  p.clues = 0;
  const r = E.act(s, { type: 'parley', enemy: e.id, cards: [0, 1, 2, 3] }, 'detective');
  ok('赫尔曼的印刷谈判弃 4 张手牌后加入胜利区',
    r.ok && p.hand.length === 1 && e.inVictory && s.cultistsFound === 1);
}

/* 罗兰快速横置 */
{
  const s = init();
  const p = s.players[0];
  p.location = 'btb_northside';
  p.clues = 1;
  E.act(s, { type: 'locationAbility', slot: ab(s, 'btb_northside', p, '翻开阴谋者') }, 'detective');
  const e = s.enemies[0];
  const slot = ab(s, 'btb_northside', p, '横置与你交战');
  ok('罗兰有花 1 资源横置交战邪教徒的快速能力', slot >= 0, slot);
  const before = p.resources;
  const r = E.act(s, { type: 'locationAbility', slot: slot }, 'detective');
  ok('花 1 资源横置但保持交战',
    r.ok && p.resources === before - 1 && e.exhausted && e.engaged);
}

/* 混沌标记 */
{
  const s = init();
  s.cultistsFound = 3;
  ok('骷髅标记 -已抓获阴谋者数', s.tokenRules.skull(s) === -3, s.tokenRules.skull(s));
  s.cultistsFound = 9;
  ok('骷髅标记最多 -5', s.tokenRules.skull(s) === -5);
  const p = s.players[0];
  const e = E.helpers.spawnEnemy(s, 'btbAcolyte', p.location);
  e.engagedWith = ['detective'];
  ok('邪教徒标记且与之交战时额外揭示 1 个标记',
    SC.revealAnotherToken(s, 'cultist', p) === true);
  e.engagedWith = [];
  ok('未交战时邪教徒标记不额外揭示',
    SC.revealAnotherToken(s, 'cultist', p) === false);
}

/* 石板 / 旧日 */
{
  const s = init();
  const p = s.players[0];
  const e = E.helpers.spawnEnemy(s, 'btbAcolyte', p.location);
  e.engagedWith = ['detective'];
  e.exhausted = true;
  SC.hooks.testResolved(s, { inv: p, token: 'tablet', success: false });
  ok('石板：重整与你交战的邪教徒', e.exhausted === false);
  const before = p.damage;
  SC.hooks.testResolved(s, { inv: p, token: 'elder_thing', success: false });
  ok('旧日：罗兰检定失败受到 1 伤害', p.damage === before + 1);
}

/* 警察局快速移动 */
{
  const s = init();
  const p = s.players[0];
  const slot = ab(s, 'btb_police', p, '移动到一个连接地点');
  E.act(s, { type: 'locationAbility', slot: slot }, 'detective');
  ok('警察局快速移动先选择目的地', s.pendingChoice && s.pendingChoice.id === 'btbPoliceMove');
  E.act(s, { type: 'choose', choice: 'btb_rivertown' }, 'detective');
  ok('选择后免费移动', p.location === 'btb_rivertown' && p.actions === 3);
}

/* 锁住的门 */
{
  const s = init();
  const p = s.players[0];
  const loc = s.locations[p.location];
  loc.btbLocked = true;
  loc.noInvestigate = true;
  const slot = ab(s, p.location, p, '破门');
  ok('锁住的门提供第二行动', slot >= 0, slot);
  E.act(s, { type: 'locationAbility', slot: slot }, 'detective');
  ok('先选择武力或敏捷', s.pendingChoice && s.pendingChoice.id === 'btbPickLock');
  p.stats.combat = 20;
  s.chaos = ['+1'];
  E.act(s, { type: 'choose', choice: 'combat' }, 'detective', () => 0.9);
  ok('武力 4 成功解除封锁', !loc.btbLocked && !loc.noInvestigate);
}

/* 卡牌文本与遭遇数量 */
{
  const s = init();
  const qty = s.encounter.deck.reduce((n, c) => n + (Number(c.quantity) || 1), 0);
  ok('遭遇牌组 24 张', qty === 24, qty);
  ok('遭遇包含锁门、浓雾、黑暗之翼、力量献礼、不和谐之声',
    ['btbDoor2', 'btbFog2', 'btbWings2', 'btbOffer2', 'btbVoices1']
      .every((k) => s.encounter.deck.some((c) => c.key === k)));
  ok('90036 警察局卡已注册', E.CARDS['90036'] && E.CARDS['90036'].name === '阿卡姆警察局');
}

/* R1 结案与经验 */
{
  const s = init();
  const p = s.players[0];
  p.location = 'btb_northside';
  p.clues = 1;
  E.act(s, { type: 'locationAbility', slot: ab(s, 'btb_northside', p, '翻开阴谋者') }, 'detective');
  const e = s.enemies[0];
  e.victory = 1;
  e.health = 1;
  p.location = 'btb_police';
  e.location = 'btb_police';
  p.clues = 2;
  E.act(s, { type: 'locationAbility', slot: ab(s, 'btb_police', p, '花线索谈判') }, 'detective');
  E.act(s, { type: 'resign' }, 'detective');
  ok('撤退进入 R1', s.phase === 'ended' && s.resolution && s.resolution.key === 'R1');
  ok('罗兰经验等于胜利区敌人的胜利点总和', s.xpAward === 1, s.xpAward);
  ok('胜利区 1 名阴谋者时无额外起手', s.flags.btbHandBonus === 0);
}

/* R2：罗兰被击败 */
{
  const s = init(['detective', 'scholar']);
  const p = s.players[0];
  s.players[1].location = 'btb_police';
  E.helpers.defeatInvestigator(s, p, 'damage');
  ok('多人局罗兰被击败后待结算 R2',
    p.defeated && s.pendingResolution && s.pendingResolution.choices[0] === 'R2');
}
{
  const s = init();
  E.helpers.defeatInvestigator(s, s.players[0], 'damage');
  ok('单人局罗兰倒下直接失败', s.phase === 'ended' && s.resolution.result === 'lose');
}

console.log('\nBy the Book（90032）：' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
