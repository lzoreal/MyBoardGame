/* P2 事件牌精确化第 14 批：20 张状态/选择类事件 */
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
  enemies: { tst: { id: 'tst', name: '测试敌人', health: 6, fight: 2, evade: 2, damage: 2, horror: 1 } },
  cards: { tstknife: { id: 'tstknife', name: '测试小刀', type: 'asset', cost: 2, traits: '道具. 武器', slot: 'Hand' } }
});

function make(card, opts) {
  opts = opts || {};
  const s = E.createInitial([], () => 0.4, { scenario: 'gathering', investigators: opts.investigators || ['detective'] });
  s.chaos = opts.chaos || ['0', '0', '0', '0', '0'];
  const a = s.players[0];
  a.location = opts.location || 'study';
  a.resources = opts.resources == null ? 10 : opts.resources;
  a.actions = opts.actions == null ? 5 : opts.actions;
  a.hand = opts.hand || (card ? [card] : []);
  a.deck = Array.from({ length: 20 }, () => '01000');
  a.stats = Object.assign({}, a.stats, { will: 8, int: 8, combat: 8, agi: 8 });
  s.phase = 'investigation';
  if (opts.enemy) {
    s.enemies = [{
      id: 'e1', key: 'tst', name: '测试敌人', health: opts.enemy.health == null ? 6 : opts.enemy.health,
      maxHealth: 6, fight: 2, evade: 2, damage: 2, horror: 1,
      location: opts.enemy.location || a.location, engaged: opts.enemy.engaged !== false,
      engagedWith: opts.enemy.engaged === false ? [] : [a.id], exhausted: false, traits: ['怪物'], elite: !!opts.enemy.elite
    }];
  }
  return { s, a };
}
function play(s, a) { return E.act(s, { type: 'play', index: 0 }, a.id, () => 0.4); }
function choose(s, a, key) { return E.act(s, { type: 'choose', choice: key }, a.id, () => 0.4); }

{
  const { s, a } = make('08036');
  s.locations.hallway.revealed = true;
  const r = play(s, a);
  ok('08036：出现已揭示地点选择', r.ok && s.pendingChoice && s.pendingChoice.data.step === 'moveRevealed', r.msg || '');
  choose(s, a, 'mv:hallway');
  ok('08036：移动到所选地点', a.location !== 'study', a.location);
}

{
  const { s, a } = make('05010', { hand: ['05010'] });
  a.clues = 1;
  s.locations.hallway.shroud = 9; s.locations.parlor.shroud = 7;
  const r = play(s, a);
  ok('05010：有线索即可打出', r.ok, r.msg || '');
  ok('05010：线索放到隐藏值最高地点', a.clues === 0 && s.locations.hallway.clues >= 1, a.clues + '/' + s.locations.hallway.clues);
  ok('05010：打出时不立即扣经验', (Number(s.xpPenalty) || 0) === 0, s.xpPenalty);
}

{
  const { s, a } = make('04306');
  const before = s.locations.study.shroud;
  s.locations.parlor.clues = 1;
  const r = play(s, a);
  ok('04306：所在地点隐藏值 -1', r.ok && s.locations.study.shroud === before - 1, s.locations.study.shroud);
  choose(s, a, 'pc:parlor');
  ok('04306：其他地点线索可移过来', s.locations.parlor.clues === 0 && s.locations.study.clues >= 1);
  E.act(s, { type: 'endTurn' }, a.id, () => 0.4);
  ok('04306：回合结束隐藏值恢复', s.locations.study.shroud === before, s.locations.study.shroud);
}

{
  const { s, a } = make('04266', { enemy: { health: 6 } });
  const r = play(s, a);
  ok('04266：弃 3 点伤害作为额外费用', r.ok && a.damage === 3, a.damage);
  ok('04266：用意志攻击并造成 4 点伤害', s.enemies[0].health === 2, s.enemies[0].health);
}

{
  const { s, a } = make('09086');
  const hand0 = a.hand.length;
  const r = play(s, a);
  ok('09086：抽 5 张', r.ok && a.hand.length === hand0 + 4, a.hand.length - hand0);
}

{
  const { s, a } = make('09087', { enemy: { health: 6 } });
  const r = play(s, a);
  ok('09087：无支援法术槽位造成 5 点伤害', r.ok && s.enemies[0].health === 1, s.enemies[0].health);
}

{
  const { s, a } = make('05282', { enemy: { location: 'hallway', engaged: false, health: 6 } });
  const r = play(s, a);
  ok('05282：列出连接地点的非精英敌人', r.ok && s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'st:e1'));
  choose(s, a, 'st:e1');
  E.act(s, { type: 'choose', choice: '0' }, a.id, () => 0.4);
  ok('05282：躲避成功并交换地点', a.location === 'hallway' && s.enemies[0].location === 'study', a.location + '/' + s.enemies[0].location);
}

{
  const { s, a } = make('10074', { enemy: { health: 6 } });
  s.locations.study.clues = 2; a.clues = 0;
  const r = play(s, a);
  ok('10074：选择检定技能', r.ok && s.pendingChoice && s.pendingChoice.options.length === 4);
  choose(s, a, 'perf:int');
  ok('10074：智力成功发现 1 线索', a.clues === 1, a.clues);
}

{
  const { s, a } = make('09106');
  a.stats = { will: 3, int: 3, combat: 3, agi: 3 };
  const r = play(s, a);
  ok('09106：出现两项技能组合选择', r.ok && s.pendingChoice.options.length === 6);
  choose(s, a, '09106:will:int');
  ok('09106：所选两项 +1，其它 -1', a.stats.will === 4 && a.stats.int === 4 && a.stats.combat === 2, JSON.stringify(a.stats));
}

{
  const { s, a } = make('09107', { enemy: { location: 'foyer', engaged: false } });
  const r = play(s, a);
  ok('09107：出现敌人/解除交战选择', r.ok && s.pendingChoice.options.length === 2);
  choose(s, a, 'move');
  ok('09107：未交战敌人向调查员移动', s.enemies[0].location !== 'foyer', s.enemies[0].location);
}

{
  const { s, a } = make('09109');
  const r = play(s, a);
  ok('09109：出现行动/失去行动选择', r.ok && s.pendingChoice.options.length === 2);
  choose(s, a, 'lose');
  ok('09109：下回合少 1 行动并抽 3', a.actionsNextTurn === 1 && a.hand.length >= 3, a.actionsNextTurn + '/' + a.hand.length);
}

{
  const { s, a } = make('09118');
  s.agenda = { doom: 2 }; a.damage = 3; a.horror = 3;
  const r = play(s, a);
  ok('09118：出现毁灭/治愈选择', r.ok && s.pendingChoice.options.length === 2);
  choose(s, a, 'heal');
  ok('09118：密谋 +1 毁灭并全队治愈 3', s.agenda.doom === 3 && a.damage === 0 && a.horror === 0, s.agenda.doom + '/' + a.damage);
}

{
  const { s, a } = make('90009', { enemy: { health: 6 } });
  const r = play(s, a);
  ok('90009：记录本轮非精英不攻击', r.ok && (s.effects || []).some((e) => e.kind === 'noNonEliteAttack'));
  E.act(s, { type: 'endTurn' }, a.id, () => 0.4);
  ok('90009：非精英敌人本轮不能攻击', a.damage === 0 && a.horror === 0, a.damage + '/' + a.horror);
}

{
  const { s, a } = make('05016', { enemy: { health: 6 } });
  const r = play(s, a);
  ok('05016：记录躲避后可选伤害', r.ok && (s.effects || []).some((e) => e.kind === 'evadeMayDamage'));
  const ev = E.act(s, { type: 'evade', enemy: 'e1' }, a.id, () => 0.4);
  ok('05016：躲避成功弹出伤害选择', s.pendingChoice && s.pendingChoice.id === 'evade-may-damage', s.pendingChoice && s.pendingChoice.id);
  choose(s, a, 'evdmg:yes');
  ok('05016：改为造成 1 伤害且不横置', s.enemies[0].health === 5 && s.enemies[0].exhausted === false, s.enemies[0].health);
}

{
  const { s, a } = make('05037', { enemy: { health: 6 }, hand: ['05037', 'tstknife'] });
  const r = play(s, a);
  ok('05037：列出可弃手部道具', r.ok && s.pendingChoice && s.pendingChoice.data.step === 'discardForSkillPick');
  choose(s, a, 'ds:h:tstknife');
  ok('05037：弃道具后攻击 +2 技能 +1 伤害', s.enemies[0].health === 4, s.enemies[0].health);
}

{
  const { s, a } = make('09121');
  const acts0 = a.actions;
  const r = play(s, a);
  ok('09121：花费 1 行动勾选定制框', r.ok && a.actions < acts0 && a.customChecked === 1, a.actions + '/' + a.customChecked);
}

{
  const { s, a } = make('09095', { hand: ['09095', '10091'] });
  a.discard = ['10091'];
  const r = play(s, a);
  ok('09095：出现法术/仪式支援选择', r.ok && s.pendingChoice && s.pendingChoice.data.step === 'playSpellPick', r.msg || '');
}

{
  const { s, a } = make('09125', { hand: ['09125', '01000', '01000', '01000', '01000'] });
  const hand0 = a.hand.length;
  const r = play(s, a);
  ok('09125：额外弃掉 4 张手牌', r.ok && a.hand.length === hand0 - 5, a.hand.length);
}

{
  const { s, a } = make('09126', { hand: ['09126'], resources: 0, actions: 3 });
  const r = play(s, a);
  ok('09126：花 2 个额外行动把费用降到 0', r.ok && a.actions === 0, r.msg || '');
}

{
  const { s, a } = make('09128', { hand: ['09128'], resources: 1 });
  const r = play(s, a);
  ok('09128：唯一手牌且仅 1 资源时可打出', r.ok && s.flags.handConditionCard === '09128', r.msg || '');
}

const partialCount = Object.values(P.cards).filter((c) => c.type === 'event' && c.officialScript && c.officialScript.partial).length;
ok('剩余 partial 事件为 0', partialCount === 0, partialCount);

console.log('通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
