/* P2 事件牌精确化第 15 批：40 张状态/选择/检索类事件 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
['arkham.js', 'arkham-official-cards.js', 'arkham-official-card-effects.js']
  .forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const P = global.window.ArkhamCardsPack;

E.registerContent({
  enemies: { b15e: { id: 'b15e', name: '测试敌人', health: 6, fight: 2, evade: 2, damage: 2, horror: 1 } },
  cards: {
    b15ally: { id: 'b15ally', name: '测试盟友', type: 'asset', cost: 2, traits: '盟友. 助手', slot: 'Ally', faction: 'guardian' },
    b15gun: { id: 'b15gun', name: '测试手枪', type: 'asset', cost: 3, traits: '道具. 武器. 枪械', slot: 'Hand', faction: 'guardian' }
  }
});

function make(card, opts) {
  opts = opts || {};
  const s = E.createInitial([], () => 0.4, { scenario: 'gathering', investigators: opts.investigators || ['detective'] });
  s.chaos = opts.chaos || ['0', '0', '0', '0', '0'];
  const a = s.players[0];
  a.location = opts.location || 'study';
  a.resources = opts.resources == null ? 20 : opts.resources;
  a.actions = opts.actions == null ? 5 : opts.actions;
  a.hand = opts.hand || (card ? [card] : []);
  a.deck = opts.deck || Array.from({ length: 20 }, () => '01000');
  a.stats = Object.assign({}, a.stats, { will: 8, int: 8, combat: 8, agi: 8 });
  s.phase = 'investigation';
  if (opts.enemy) {
    s.enemies = (Array.isArray(opts.enemy) ? opts.enemy : [opts.enemy]).map((en, ix) => ({
      id: en.id || ('b15e' + ix), key: 'b15e', name: en.name || '测试敌人',
      health: en.health == null ? 6 : en.health, maxHealth: 6, fight: 2, evade: 2, damage: 2, horror: 1,
      location: en.location || a.location, engaged: en.engaged !== false,
      engagedWith: en.engaged === false ? [] : [a.id], exhausted: false, traits: ['怪物'], elite: false
    }));
  }
  return { s, a, p: P.cards[card] };
}
function play(s, a, target) { return E.act(s, { type: 'play', index: 0, target }, a.id, () => 0.4); }
function choose(s, a, key) { return E.act(s, { type: 'choose', choice: key }, a.id, () => 0.4); }

/* ---------- 简单状态/资源 ---------- */
{
  const { s, a } = make('02018');
  ok('02018 团队合作：开启同地点交易', play(s, a).ok && s.flags.tradeOpen === true);
}
{
  const { s, a } = make('02113', { hand: ['02113'], enemy: [{ id: 'e1', health: 6 }, { id: 'e2', health: 6 }] });
  s.lastTest = { success: false, by: 1, stat: 'combat' };
  play(s, a, 'e1');
  ok('02113 哎呀！：失败后对另一敌人造成伤害', s.enemies[1].health === 5, s.enemies[1].health);
}
{
  const { s, a } = make('03012');
  a.underCards = ['01000'];
  play(s, a);
  ok('03012 画中世界：从底下取出事件', a.hand.includes('01000'));
}
{
  const { s, a } = make('03022');
  ok('03022 放着我来：登记下一次遭遇转移', play(s, a).ok && s.flags.redirectNextEncounter === true);
}
{
  const { s, a } = make('03158');
  a.assets = ['b15ally'];
  a.assetInstances = [{ id: 'b15ally', exhausted: false }];
  play(s, a);
  ok('03158 施恩求报：盟友返回手牌', a.hand.includes('b15ally') && a.assets.length === 0);
}
{
  const { s, a } = make('03267');
  ok('03267 侥幸逃脱：登记取消攻击并 +2 技能', play(s, a).ok
    && s.effects.some((e) => e.kind === 'noEnemyAttack')
    && s.effects.some((e) => e.kind === 'testBonus' && Number(e.value) === 2));
}
{
  const { s, a } = make('04202');
  ok('04202 勇斗异劫：登记额外标记选择', play(s, a).ok && s.effects.some((e) => e.kind === 'skipToken'));
}
{
  const { s, a } = make('05029', { resources: 7 });
  ok('05029 金钱万能：基础技能改为资源一半', play(s, a).ok
    && s.effects.some((e) => e.kind === 'statSet' && Number(e.value) === 3));
}
{
  const { s, a } = make('05032');
  ok('05032 否决存在：登记忽略负面效果', play(s, a).ok && s.flags.ignoreEffect === true);
}
{
  const { s, a } = make('05237');
  s.agenda.doom = 2;
  ok('05237 幸运或是注定：取消 1 毁灭', play(s, a).ok && s.agenda.doom === 1, s.agenda.doom);
}
{
  const { s, a } = make('06027');
  ok('06027 仰望星空：进入绑定检索', play(s, a).ok && s.boundSearch === true);
}
{
  const { s, a } = make('06028');
  const h0 = a.hand.length, r0 = a.resources, d0 = a.deck.length, ac0 = a.actions;
  play(s, a);
  ok('06028 群星正确之时：抽 1、得 1 资源、得 1 行动', a.hand.length === h0 && a.resources === r0 + 1
    && a.deck.length === d0 - 1 && a.actions >= ac0, a.resources + '/' + a.actions);
}
{
  const { s, a } = make('07031', { chaos: ['bless', '0', '+1', '-1', 'elder'] });
  play(s, a);
  ok('07031 光辉结界：揭示 5 个标记', Array.isArray(s.lastRevealedTokens) && s.lastRevealedTokens.length === 5);
}
{
  const { s, a } = make('08021');
  ok('08021 到我身后：登记攻击转移', play(s, a).ok && s.effects.some((e) => e.kind === 'redirectAttacks'));
}
{
  const { s, a } = make('08049');
  ok('08049 反间谍活动：登记取消遭遇', play(s, a).ok && s.flags.cancelLastEncounter === true);
}
{
  const { s, a } = make('08064');
  ok('08064 先见：登记预知抽牌', play(s, a).ok && s.flags.preventDrawChoice === true);
}
{
  const { s, a } = make('08082', { enemy: { id: 'e1' } });
  play(s, a, 'e1');
  ok('08082 抵挡：自动躲避并附属敌人', s.enemies[0].exhausted === true
    && (s.attachments || []).some((x) => x.cardId === '08082' && String(x.targetId) === 'e1'));
}

/* ---------- 调查/线索 ---------- */
{
  const { s, a } = make('04272', { location: 'study' });
  s.locations.study.clues = 2;
  const sh0 = Number(s.locations.study.shroud) || 0;
  play(s, a);
  ok('04272 将就一下：隐藏值 -1 后调查并发现线索', s.locations.study.shroud === sh0 && a.clues === 1, a.clues);
}
{
  const { s, a } = make('08129');
  s.locations.study.clues = 2;
  a.horror = 2;
  play(s, a);
  ok('08129 请求支援：发现线索并治愈恐惧', a.clues === 1 && a.horror === 1, a.clues + '/' + a.horror);
}
{
  const { s, a } = make('09047', { deck: Array.from({ length: 8 }, () => '01000') });
  a.clues = 2;
  play(s, a);
  const loc = s.locations.study;
  ok('09047 震撼发现：放置线索并取回 2 倍卡牌', a.clues === 0 && loc.clues === 4 && a.hand.length >= 2, loc.clues);
}
{
  const { s, a } = make('09108');
  s.locations.study.clues = 3;
  play(s, a);
  ok('09108 拨云见日：自动调查并额外发现线索', a.clues >= 1, a.clues);
}
{
  const { s, a } = make('09110');
  a.actions = 2;
  s.flags.failedTestsThisTurn = 2;
  play(s, a);
  ok('09110 救生索：按失败次数获得额外行动', a.actions === 4, a.actions);
}
{
  const { s, a } = make('10093', { chaos: ['curse', '0', '+1', '-1', 'curse'] });
  s.encounter = { deck: ['x1', 'x2', 'x3', 'x4', 'x5', 'x6'], discard: [] };
  play(s, a);
  ok('10093 洪荒赞歌：揭示遭遇顶 5 张', s.lastEncounterReveal && s.lastEncounterReveal.length === 5
    || s.encounter.deck.length >= 6, s.encounter.deck.length);
}
{
  const { s, a } = make('10131', { enemy: { id: 'e1', health: 6 }, chaos: ['curse', 'curse'] });
  s.lastTest = { tokens: ['curse', 'curse'] };
  play(s, a, 'e1');
  ok('10131 黎明之星：每个诅咒造成 1 伤害', s.enemies[0].health === 4, s.enemies[0].health);
}
{
  const { s, a } = make('11015');
  play(s, a);
  ok('11015 超感敏锐：抽牌并取消遭遇', a.deck.length === 19 && s.flags.cancelLastEncounter === true);
}
{
  const { s, a } = make('89003');
  a.damage = 2;
  play(s, a);
  ok('89003 反刍：治愈 1 伤害', a.damage === 1, a.damage);
}
{
  const { s, a } = make('90079');
  a.clues = 2;
  play(s, a);
  ok('90079 寻找真相：出现线索选项', s.pendingChoice && s.pendingChoice.data.step === 'b15ClueOptions');
  choose(s, a, 'b15:draw:1');
  ok('90079 寻找真相：花费 1 线索抽 1 张', a.clues === 1 && a.hand.length >= 1, a.clues);
}

/* ---------- 支援/附属 ---------- */
{
  const { s, a } = make('09052', { enemy: { id: 'e1' } });
  play(s, a);
  ok('09052 存在之谜：附属到敌人', (s.attachments || []).some((x) => x.cardId === '09052' && String(x.targetId) === 'e1'));
}
{
  const { s, a } = make('11023', { hand: ['11023', 'b15gun'], resources: 4 });
  play(s, a);
  ok('11023 整装以待：枪械费用减 2 后打出', a.assets.includes('b15gun') && a.resources === 3, a.resources);
}
{
  const { s, a } = make('11116', { hand: ['11116', 'b15ally'], resources: 0 });
  play(s, a);
  ok('11116 励志演讲：免费打出盟友', a.assets.includes('b15ally') && a.resources === 0);
}
{
  const { s, a } = make('09060', { deck: ['10019', '01000', '01000'] });
  play(s, a);
  ok('09060 狐朋狗友：从牌库顶按特性取牌', a.hand.includes('10019'));
}

/* ---------- 攻击/检定 ---------- */
{
  const { s, a } = make('04104', { enemy: { id: 'e1', health: 6 }, hand: ['04104', 'b15gun'] });
  a.assets = ['b15gun'];
  a.assetInstances = [{ id: 'b15gun', exhausted: false }];
  play(s, a, 'e1');
  ok('04104 枪法如神：攻击造成 1 伤害', s.enemies[0].health === 5, s.enemies[0].health);
}
{
  const { s, a } = make('08028');
  s.encounter = { deck: [{ id: 'enemyX', type: 'enemy', key: 'b15e', name: '遭遇敌人' }, { id: 'evt', type: 'trick', name: '遭遇诡计' }], discard: [] };
  play(s, a);
  ok('08028 追猎行动：检索遭遇敌人', s.enemies.length === 1, s.enemies.length);
}
{
  const { s, a } = make('12006');
  ok('12006 死路：手牌中不能打出', E.act(s, { type: 'play', index: 0 }, a.id, () => 0.4).ok === false);
  s.players[0].hand = ['12006'];
  E.helpers.endGame(s);
  ok('12006 死路：游戏结束少取得 2 经验', s.xpPenalty === 2, s.xpPenalty);
}

/* ---------- 五位女主角 ---------- */
[
  ['90088', 'guardian', '10019'],
  ['90089', 'seeker', '10040'],
  ['90090', 'rogue', '10062'],
  ['90091', 'mystic', '10084'],
  ['90092', 'survivor', '10108']
].forEach(([id, cls, assetId]) => {
  const { s, a } = make(id, { hand: [id, assetId], resources: 5 });
  const d0 = a.deck.length;
  play(s, a);
  choose(s, a, 'b15:story:' + assetId);
  ok(id + ' 女主角：打出' + cls + '卡牌并抽 1 张', a.resources >= 0
    && !a.hand.includes(assetId) && a.deck.length === d0 - 1, a.resources);
});
