/* 官方卡牌资源全功能回归：数据、出牌、牌组、剧本与动作 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

const ctx = { window: {}, console, localStorage: { getItem() { return null; }, setItem() {} } };
vm.createContext(ctx);
for (const file of ['js/games/arkham.js', 'js/games/arkham-pilot-pack.js', 'js/games/arkham-official-cards.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), ctx, { filename: file });
}
const E = ctx.window.ArkhamEngine;
const pack = ctx.window.ArkhamCardsPack;
const cards = Object.values(pack.cards);

const CARD_TYPES = ['asset', 'event', 'skill', 'treachery', 'enemy', 'investigator',
  'location', 'enemy_location', 'story', 'act', 'agenda', 'scenario', 'key'];
const player = cards.filter((c) =>
  ['asset', 'event', 'skill'].indexOf(c.type) >= 0 &&
  c.faction !== 'mythos' &&
  c.subtype !== 'weakness' && c.subtype !== 'basicweakness'
);

console.log('# 数据完整性');
eq('内容包卡牌数量', cards.length, 1970);
eq('玩家牌池数量', player.length, 1809);
eq('卡牌 id 唯一', new Set(cards.map((c) => c.id)).size, cards.length);
ok('所有卡牌都有名称', cards.every((c) => typeof c.name === 'string' && c.name.trim().length > 0));
ok('所有卡牌类型合法', cards.every((c) => CARD_TYPES.indexOf(c.type) >= 0));
ok('所有卡牌都有阵营', cards.every((c) => typeof c.faction === 'string' && c.faction.length > 0));
ok('所有玩家卡已注册到引擎', player.every((c) => !!E.CARDS[c.id]));
ok('中文卡名覆盖', cards.filter((c) => /[一-龥]/.test(c.name)).length >= 1900,
  cards.filter((c) => /[一-龥]/.test(c.name)).length);

console.log('# 全部玩家卡出牌冒烟');
let playFail = [], assetPlayed = 0, otherPlayed = 0;
for (const c of player) {
  const state = E.createInitial([], () => 0.5, { investigators: ['detective'], scenario: 'gathering' });
  state.inv.hand = [c.id];
  state.inv.resources = 99;
  state.inv.actions = 3;
  const r = E.act(state, { type: 'play', index: 0 }, state.inv.id, () => 0.5);
  if (!r.ok || !Number.isFinite(state.inv.resources)) { playFail.push(c.id + ':' + (r.msg || 'NaN')); continue; }
  if (c.type === 'asset') {
    if (state.inv.assets.indexOf(c.id) < 0) playFail.push(c.id + ':asset-not-in-play');
    else assetPlayed++;
  } else {
    if (state.inv.discard.indexOf(c.id) < 0 && (state.gameRemoved || []).indexOf(c.id) < 0) playFail.push(c.id + ':not-discarded');
    else otherPlayed++;
  }
}
eq('出牌失败数', playFail.length, 0);
eq('资产入场数', assetPlayed, player.filter((c) => c.type === 'asset').length);
eq('事件/技能结算数', otherPlayed, player.filter((c) => c.type !== 'asset').length);
ok('出牌后资源无 NaN', !playFail.some((x) => x.indexOf('NaN') >= 0));

console.log('# 官方牌组 × 全部调查员 × 全部剧本');
function deckFor(faction) {
  const pool = player.filter((c) =>
    (c.faction === faction || c.faction === 'neutral') &&
    (Number(c.xp) || 0) <= 5 &&
    (Number(c.deckLimit) || 2) >= 2
  );
  const deck = [];
  for (const c of pool) {
    if (deck.length >= 30) break;
    deck.push(c.id);
    if (deck.length < 30) deck.push(c.id);
  }
  return deck;
}
const decks = {
  guardian: deckFor('guardian'), seeker: deckFor('seeker'), rogue: deckFor('rogue'),
  mystic: deckFor('mystic'), survivor: deckFor('survivor')
};
ok('五阵营官方牌组均为 30 张', Object.keys(decks).every((k) => decks[k].length === 30));
const investigators = [
  ['detective', 'guardian'], ['scholar', 'seeker'], ['medium', 'mystic'],
  ['reporter', 'survivor'], ['guardian', 'guardian'], ['survivor', 'survivor'],
  ['pilotArchivist', 'seeker']
];
const scenarios = ['gathering', 'midnight', 'abyss', 'pilot'];
let games = 0, endedGames = 0, corrupt = [];
function stateBad(state) {
  for (const p of state.players) {
    for (const k of ['damage', 'horror', 'resources', 'clues', 'actions', 'maxHealth', 'maxSanity']) {
      if (!Number.isFinite(p[k]) || p[k] < 0) return p.name + '.' + k + '=' + p[k];
    }
    for (const id of [].concat(p.hand, p.deck, p.discard, p.assets)) {
      if (!E.CARDS[id]) return p.name + ' 缺少卡牌 ' + id;
    }
  }
  for (const k of Object.keys(state.locations)) {
    if (!Number.isFinite(state.locations[k].clues) || state.locations[k].clues < 0) return '地点 ' + k;
  }
  for (const e of state.enemies) {
    if (!Number.isFinite(e.health)) return '敌人 ' + e.id;
  }
  return '';
}
for (const [id, faction] of investigators) {
  for (const scenario of scenarios) {
    games++;
    const state = E.createInitial([], () => 0.5, {
      investigators: [id], decks: { [id]: decks[faction] }, scenario: scenario
    });
    for (let step = 0; step < 80; step++) {
      const bad = stateBad(state);
      if (bad) { corrupt.push(id + '/' + scenario + ': ' + bad); break; }
      if (state.phase === 'ended') { endedGames++; break; }
      if (state.pendingChoice) {
        const owner = state.pendingChoice.inv || state.inv.id;
        const last = state.pendingChoice.options[state.pendingChoice.options.length - 1];
        E.act(state, { type: 'choose', choice: last.key }, owner, () => 0.5);
        continue;
      }
      const inv = state.inv;
      const asset = inv.hand.find((cardId) => {
        const c = E.CARDS[cardId];
        return c && c.type === 'asset' && (Number(c.cost) || 0) <= inv.resources;
      });
      let action;
      if (inv.actions <= 0) action = { type: 'endTurn' };
      else if (inv.mulliganAvailable && state.round === 1 && step === 0) action = { type: 'mulligan' };
      else if (asset) action = { type: 'play', index: inv.hand.indexOf(asset) };
      else if (E.helpers.enemiesAt(state, inv.location).length) action = { type: 'fight', enemy: E.helpers.enemiesAt(state, inv.location)[0].id };
      else if (state.locations[inv.location].clues > 0) action = { type: 'investigate' };
      else if (state.act.clues > 0 && inv.clues >= state.act.clues) action = { type: 'advanceAct' };
      else if (step % 7 === 0) action = { type: 'move', to: state.locations[inv.location].links[0] };
      else if (step % 7 === 1) action = { type: 'resource' };
      else action = { type: 'draw' };
      const r = E.act(state, action, inv.id, () => 0.5);
      if (!r.ok) {
        const fallback = E.act(state, { type: 'resource' }, inv.id, () => 0.5);
        if (!fallback.ok) break;
      }
      if (state.phase === 'ended') { endedGames++; break; }
    }
  }
}
eq('官方牌组剧本局数', games, 28);
eq('出现状态污染', corrupt.length, 0);
ok('全部对局走到结束', endedGames === games, endedGames + '/' + games);

console.log('# 核心动作');
const fresh = (scenario) => E.createInitial([], () => 0.5, {
  investigators: ['detective'], decks: { detective: decks.guardian }, scenario: scenario
});
let s = fresh('gathering');
let r = E.act(s, { type: 'mulligan' }, s.inv.id, () => 0.5);
ok('重抽起手', r.ok && s.inv.hand.length === 5 && s.inv.mulliganAvailable === false);
s = fresh('gathering');
r = E.act(s, { type: 'draw' }, s.inv.id, () => 0.5);
ok('抽牌', r.ok && s.inv.actions === 2);
s = fresh('gathering');
r = E.act(s, { type: 'resource' }, s.inv.id, () => 0.5);
ok('拿资源', r.ok && s.inv.resources === 6);
s = fresh('gathering');
r = E.act(s, { type: 'move', to: s.locations[s.inv.location].links[0] }, s.inv.id, () => 0.5);
ok('移动', r.ok && s.inv.location !== 'study');
s = fresh('gathering');
r = E.act(s, { type: 'investigate' }, s.inv.id, () => 0.5);
ok('调查', r.ok && s.inv.actions === 2);
s = fresh('gathering');
s.inv.clues = s.act.clues;
r = E.act(s, { type: 'advanceAct' }, s.inv.id, () => 0.5);
ok('推进密谋', r.ok && s.act.stage === 2);
s = fresh('gathering');
s.inv.hand = ['01020'];
s.inv.resources = 9;
s.inv.actions = 3;
r = E.act(s, { type: 'play', index: 0 }, s.inv.id, () => 0.5);
ok('官方资产入场', r.ok && s.inv.assets.indexOf('01020') >= 0);
s.inv.hand = ['flashlight'];
s.inv.resources = 9;
s.inv.actions = 3;
r = E.act(s, { type: 'play', index: 0 }, s.inv.id, () => 0.5);
r = E.act(s, { type: 'useAsset', index: s.inv.assets.length - 1 }, s.inv.id, () => 0.5);
ok('资产主动使用', r.ok);
s = fresh('midnight');
const enemy = s.enemies[0];
s.inv.location = enemy.location;
r = E.act(s, { type: 'fight', enemy: enemy.id }, s.inv.id, () => 0.5);
ok('战斗', r.ok && s.inv.actions === 2);
s = fresh('midnight');
const enemy2 = s.enemies[0];
s.inv.location = enemy2.location;
r = E.act(s, { type: 'evade', enemy: enemy2.id }, s.inv.id, () => 0.5);
ok('闪避', r.ok && s.inv.actions === 2);
s = fresh('midnight');
r = E.act(s, { type: 'resign' }, s.inv.id, () => 0.5);
ok('撤退', r.ok && s.phase === 'ended' && s.resolution.result === 'resign');
s = fresh('midnight');
s.pendingInterrogation = { id: 'test', name: '俘虏' };
s.agenda.doom = 2;
r = E.act(s, { type: 'interrogate', choice: 'ritual' }, s.inv.id, () => 0.5);
ok('审问', r.ok && s.agenda.doom === 1 && !s.pendingInterrogation);
s = fresh('abyss');
s.inv.location = 'tunnel';
r = E.act(s, { type: 'breakSigil', at: 'tunnel' }, s.inv.id, () => 0.5);
ok('熄灭仪式节点', r.ok);
s = fresh('gathering');
r = E.act(s, { type: 'restart', scenario: 'gathering', investigators: ['detective'] }, s.inv.id, () => 0.5);
ok('重开本章', r.ok && r.state.round === 1 && r.state.inv.hand.length === 5);

console.log('# 双人热座与官方资产承伤');
s = E.createInitial([], () => 0.5, {
  investigators: ['detective', 'scholar'],
  decks: { detective: decks.guardian, scholar: decks.seeker },
  scenario: 'gathering'
});
ok('双人各自 5 张手牌', s.players.every((p) => p.hand.length === 5));
ok('非当前调查员不能行动', E.act(s, { type: 'resource' }, 'scholar', () => 0.5).ok === false);
r = E.act(s, { type: 'endTurn' }, 'detective', () => 0.5);
ok('结束后轮到第二人', r.ok && s.inv.id === 'scholar' && s.inv.actions === 3);
r = E.act(s, { type: 'endTurn' }, 'scholar', () => 0.5);
ok('两人都结束后进入下一轮', r.ok && s.round === 2 && s.inv.id === 'detective');

s = fresh('gathering');
s.inv.hand = ['03198'];
s.inv.resources = 9;
r = E.act(s, { type: 'play', index: 0 }, s.inv.id, () => 0.5);
ok('官方盟友带承伤入场', r.ok && s.inv.soakAssets.length === 1 && s.inv.soakAssets[0].healthMax === 2);
E.helpers.takeDamage(s, s.inv, 2);
eq('官方盟友吸收 2 点伤害', s.inv.damage, 0);
E.helpers.takeDamage(s, s.inv, 1);
eq('盟友耗尽后伤害落到调查员', s.inv.damage, 1);

console.log('通过 ' + pass + '，失败 ' + fail);
if (fail) process.exit(1);
