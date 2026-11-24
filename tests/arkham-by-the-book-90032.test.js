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
const consp = (s) => s.enemies.find((e) => e.key !== 'btbGrey');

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
  const cp = SC.actProgress(s);
  ok('界面显示邪教徒 0 / 10', cp.text === '邪教徒 0 / 10' && cp.max === 10);
  const grey = s.enemies.find((e) => e.key === 'btbGrey');
  ok('格雷先生开局与罗兰交战且为目标第 10 名阴谋者',
    grey && grey.engaged && (grey.engagedWith || []).indexOf('detective') >= 0
    && s.flags.btbConspiratorCount === 10);
  ok('格雷先生 3 + 每名调查员 2 生命，单人 5', grey && grey.maxHealth === 5, grey && grey.maxHealth);
  ok('“狼人”德鲁攻击后治愈 1 伤害', SC.enemies.btbWolf.onAttackHeal === 1);
  SC.hooks.enemyAttacked(s, { enemy: grey, target: p });
  ok('格雷先生攻击调查员后该调查员抽取遭遇牌',
    (s.logs || []).some((x) => x.indexOf('格雷先生攻击后，罗伊·贝克抽取遭遇') >= 0));
  const keys = cons.map((id) => s.locations[id].btbConspirator.key);
  ok('阴谋者组成 5 独特 + 3 侍僧 + 1 巫师',
    keys.filter((k) => k === 'btbAcolyte').length === 3
    && keys.filter((k) => k === 'btbWizard').length === 1
    && keys.filter((k) => ['btbWolf', 'btbHerman', 'btbPeter', 'btbVictoria', 'btbRuth'].indexOf(k) >= 0).length === 5);
  ok('五位独特阴谋者按 Spawn 固定放置',
    s.locations[s.flags.btbDowntown].btbConspirator.key === 'btbWolf'
    && s.locations.btb_graveyard.btbConspirator.key === 'btbHerman'
    && s.locations.btb_miskatonic.btbConspirator.key === 'btbPeter'
    && s.locations.btb_northside.btbConspirator.key === 'btbVictoria'
    && s.locations.btb_stmary.btbConspirator.key === 'btbRuth');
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
  const grey = s.enemies.find((e) => e.key === 'btbGrey');
  ok('双人时格雷先生生命 3 + 2×2 = 7', grey && grey.maxHealth === 7, grey && grey.maxHealth);
  ok('格雷先生只与罗兰交战', grey && grey.engagedWith.length === 1
    && grey.engagedWith[0] === 'detective');
}

/* 地点能力 */
{
  const s = init();
  const p = s.players[0];
  p.location = 'btb_northside';
  p.resources = 5;
  p.clues = 0;
  const r = E.act(s, { type: 'locationAbility', slot: ab(s, 'btb_northside', p, '获得 2 线索') }, 'detective');
  ok('北区花 5 资源获得 2 线索且团队限一次',
    r.ok && p.resources === 0 && p.clues === 2 && s.flags.btbNorthsideUsed === true);
}
{
  const s = init();
  const p = s.players[0];
  p.location = 'btb_stmary';
  p.damage = 3;
  const r = E.act(s, { type: 'locationAbility', slot: ab(s, 'btb_stmary', p, '治愈 3 点伤害') }, 'detective');
  ok('圣玛丽医院治愈 3 伤害且每人一次',
    r.ok && p.damage === 0 && p.btbUsed.stmary === true);
}
{
  const s = init();
  const p = s.players[0];
  p.location = 'btb_miskatonic';
  p.deck = ['10013', 'x1', 'x2'];
  p.hand = [];
  E.act(s, { type: 'locationAbility', slot: ab(s, 'btb_miskatonic', p, '书籍/法术') }, 'detective');
  ok('大学检索牌库顶并选择书籍/法术', s.pendingChoice && s.pendingChoice.id === 'btbSearch');
  E.act(s, { type: 'choose', choice: '0' }, 'detective');
  ok('选中的法术加入手牌并从牌库移除',
    p.hand[0] === '10013' && p.deck.indexOf('10013') < 0);
}
{
  const s = init();
  const p = s.players[0];
  p.location = 'btb_southside2';
  p.deck = ['10041', 'x1'];
  p.hand = [];
  E.act(s, { type: 'locationAbility', slot: ab(s, 'btb_southside2', p, '盟友') }, 'detective');
  ok('南区检索盟友支援', s.pendingChoice && s.pendingChoice.id === 'btbSearch');
  E.act(s, { type: 'choose', choice: '0' }, 'detective');
  ok('选中的盟友加入手牌', p.hand[0] === '10041' && p.deck.indexOf('10041') < 0);
}

/* 墓地强制 */
{
  const s = init();
  const p = s.players[0];
  p.location = 'btb_rivertown';
  p.stats.will = 0;
  s.chaos = ['-4'];
  SC.hooks.enterLocation(s, { to: 'btb_graveyard', inv: p });
  ok('进入墓地失败后二选一', s.pendingChoice && s.pendingChoice.id === 'btbGraveyard');
  E.act(s, { type: 'choose', choice: 'move' }, 'detective');
  ok('选择退回河岸城', p.location === 'btb_rivertown');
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
  const e = consp(s);
  ok('花每调查员 1 线索翻开阴谋者', r.ok && p.clues === 0 && !s.locations.btb_northside.btbConspirator);
  ok('阴谋者以敌人身份入场并与触发者交战',
    !!e && e.name === before && e.location === 'btb_northside'
    && e.engaged && (e.engagedWith || []).indexOf('detective') >= 0);
  ok('翻牌后地点保留原能力文本', /花费 5 资源/.test(s.locations.btb_northside.text)
    && s.locations.btb_northside.text.indexOf('阴谋者已经被翻开') >= 0);
}

/* 组队翻牌：只算本地点调查员，且每人各付 1 线索 */
{
  const s = init(['detective', 'scholar']);
  const a = s.players[0], b = s.players[1];
  a.location = 'btb_northside';
  b.location = 'btb_police';
  a.clues = 1;
  b.clues = 5;
  const slot = ab(s, 'btb_northside', a, '翻开阴谋者');
  const r = E.act(s, { type: 'locationAbility', slot: slot }, 'detective');
  ok('不在本地点的调查员不需要凑线索',
    r.ok && a.clues === 0 && b.clues === 5 && !s.locations.btb_northside.btbConspirator);
}

{
  const s = init(['detective', 'scholar']);
  const a = s.players[0], b = s.players[1];
  a.location = 'btb_northside';
  b.location = 'btb_northside';
  a.clues = 2;
  b.clues = 0;
  const slot = ab(s, 'btb_northside', a, '翻开阴谋者');
  const can = SC.locationAbilitiesFor(s, s.locations.btb_northside, a)[slot].can(s, a, s.locations.btb_northside);
  ok('同地点有人 0 线索时整组不能翻牌', typeof can === 'string' && can.indexOf('线索不足') >= 0, can);
  const r = E.act(s, { type: 'locationAbility', slot: slot }, 'detective');
  ok('翻牌失败不扣线索、不生成敌人',
    !r.ok && a.clues === 2 && b.clues === 0 && !!s.locations.btb_northside.btbConspirator);
}

{
  const s = init(['detective', 'scholar']);
  const a = s.players[0], b = s.players[1];
  a.location = 'btb_northside';
  b.location = 'btb_northside';
  a.clues = 1;
  b.clues = 1;
  const slot = ab(s, 'btb_northside', a, '翻开阴谋者');
  const r = E.act(s, { type: 'locationAbility', slot: slot }, 'detective');
  ok('组队翻牌时每名调查员各花 1 线索',
    r.ok && a.clues === 0 && b.clues === 0 && !s.locations.btb_northside.btbConspirator);
}

/* 不可击败：治愈到 1 */
{
  const s = init();
  const p = s.players[0];
  p.location = 'btb_northside';
  p.clues = 1;
  E.act(s, { type: 'locationAbility', slot: ab(s, 'btb_northside', p, '翻开阴谋者') }, 'detective');
  const e = consp(s);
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
  const e = consp(s);
  E.helpers.damageEnemy(s, e, 99);
  p.location = 'btb_police';
  e.location = 'btb_police';
  p.clues = 3;
  const slot = ab(s, 'btb_police', p, '花线索谈判');
  ok('警察局提供花线索谈判能力', slot >= 0, slot);
  const r = E.act(s, { type: 'locationAbility', slot: slot }, 'detective');
  ok('多名邪教徒时先选择谈判对象', r.ok && s.pendingChoice && s.pendingChoice.id === 'btbPoliceParley');
  E.act(s, { type: 'choose', choice: e.id }, 'detective');
  ok('花费等于剩余生命的线索并加入胜利区',
    p.clues === 2 && s.cultistsFound === 1 && e.inVictory === true);
  ok('胜利区记录该敌人', (s.victoryDisplay || []).some((x) => x.name === e.name));
}

/* 把侍僧从北区带到警察局再谈判：官方胜利路径 */
{
  const s = init();
  const p = s.players[0];
  p.location = 'btb_northside';
  p.clues = 1;
  p.actions = 5;
  const e = E.helpers.spawnEnemy(s, 'btbAcolyte', 'btb_northside');
  e.engaged = true;
  e.engagedWith = [p.id];
  const via = ['btb_downtown1', 'btb_downtown2'].find((id) => s.locations[id].inPlay !== false);
  E.act(s, { type: 'move', to: via }, 'detective');
  ok('侍僧随罗兰移动到商业区', e.location === via && e.engagedWith[0] === 'detective');
  E.act(s, { type: 'move', to: 'btb_police' }, 'detective');
  ok('侍僧被带到警察局并保持交战', e.location === 'btb_police' && p.location === 'btb_police');
  const slot = ab(s, 'btb_police', p, '花线索谈判');
  E.act(s, { type: 'locationAbility', slot: slot }, 'detective');
  E.act(s, { type: 'choose', choice: e.id }, 'detective');
  ok('在警察局花剩余生命线索谈判侍僧并加入胜利区',
    e.inVictory === true && p.clues === 0 && s.cultistsFound === 1);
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
  const e = consp(s);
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
  const grey = s.enemies.find((x) => x.key === 'btbGrey');
  if (grey) { grey.engagedWith = []; grey.engaged = false; }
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

/* 遭遇效果 */
{
  const s = init();
  const ng = E.helpers.spawnEnemy(s, 'btbNightgaunt', s.players[0].location);
  ok('狩猎夜魇闪避时负数标记加倍', ng.doubleEvadePenalty === true);
}
{
  const s = init();
  const p = s.players[0];
  p.assets = [];
  p.damage = 0;
  p.stats.will = 0;
  s.chaos = ['-4'];
  E.helpers.runEncounterEffect('btbCryptChill', s, {}, () => 0.1, p);
  ok('地穴寒意没有支援时受 2 伤害', p.damage === 2, p.damage);
}
{
  const s = init();
  const p = s.players[0];
  p.assets = ['10013'];
  p.stats.will = 0;
  s.chaos = ['-4'];
  E.helpers.runEncounterEffect('btbCryptChill', s, {}, () => 0.1, p);
  ok('地穴寒意有支援时必须弃支援',
    s.pendingChoice && s.pendingChoice.id === 'btbCrypt'
    && !s.pendingChoice.options.some((x) => x.key === 'damage'));
  E.act(s, { type: 'choose', choice: 'asset:0' }, 'detective');
  ok('选择弃掉支援后资产进入弃牌堆', p.assets.length === 0 && p.discard.indexOf('10013') >= 0);
}
{
  const s = init();
  const p = s.players[0];
  p.location = 'btb_northside';
  p.stats.agi = 0;
  s.chaos = ['-4'];
  const ng = E.helpers.spawnEnemy(s, 'btbNightgaunt', p.location);
  const goat = E.helpers.spawnEnemy(s, 'btbGoatSpawn', p.location);
  ng.engagedWith = [p.id];
  goat.engagedWith = [p.id];
  p.engagedWith = [ng.id, goat.id];
  E.helpers.runEncounterEffect('btbWingsOfDarkness', s, {}, () => 0.1, p);
  ok('黑暗之翼失败后只脱离非夜魇敌人并移动到河岸城',
    p.location === 'btb_rivertown' && ng.location === 'btb_rivertown'
    && (ng.engagedWith || []).indexOf(p.id) >= 0
    && (goat.engagedWith || []).indexOf(p.id) < 0);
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
  const e = consp(s);
  e.victory = 1;
  e.health = 1;
  p.location = 'btb_police';
  e.location = 'btb_police';
  p.clues = 2;
  E.act(s, { type: 'locationAbility', slot: ab(s, 'btb_police', p, '花线索谈判') }, 'detective');
  E.act(s, { type: 'choose', choice: e.id }, 'detective');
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
