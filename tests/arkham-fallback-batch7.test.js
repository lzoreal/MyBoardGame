/* 第八批：178 张 fallback 全部迁移为逐卡/逐类脚本 */
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}

global.window = {};
require(path.join(root, 'js', 'games', 'arkham.js'));
require(path.join(root, 'js', 'games', 'arkham-official-cards.js'));
require(path.join(root, 'js', 'games', 'arkham-official-card-effects.js'));
const E = window.ArkhamEngine;
const P = window.ArkhamCardsPack;
const src = fs.readFileSync(path.join(root, 'js', 'games', 'arkham-official-card-effects.js'), 'utf8');

const batch6 = ['10017', '10086', '10087', '10088', '10089', '10090', '10112', '10115', '10129', '11091', '11096', '11124'];
const batch7 = fs.readFileSync(fs.existsSync(path.join(root, 'tmp', 'fallback166_current.txt'))
  ? path.join(root, 'tmp', 'fallback166_current.txt')
  : path.join(root, 'tests', 'fixtures', 'fallback166_current.txt'), 'utf8')
  .split(/\r?\n/).slice(1).filter(Boolean).map((x) => x.split('|')[0]);
const targetIds = batch7.concat(batch6);

function fresh(ids) {
  const s = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ids || ['detective'] });
  s.players.forEach((p) => { p.resources = 30; p.actions = 3; });
  return s;
}
function addEnemy(s, hp, opts) {
  const inv = s.players[0];
  const e = Object.assign({ id: 'e1', name: '测试敌人', health: hp || 6, fight: 2, evade: 2, damage: 1, horror: 1, location: inv.location, engaged: true, exhausted: false }, opts || {});
  s.enemies.push(e);
  return e;
}
function put(s, id, target, pidx) {
  const inv = s.players[pidx || 0];
  const def = Object.assign({}, P.cards[id], { cost: 0 });
  E.registerContent({ cards: { [id]: def } });
  inv.hand.push(id);
  return E.act(s, { type: 'play', index: inv.hand.indexOf(id), target }, inv.id, () => 0.2);
}
function auto(s) {
  let guard = 0;
  while (s.pendingChoice && guard++ < 10) {
    E.act(s, { type: 'choose', choice: s.pendingChoice.options[0].key }, s.pendingChoice.inv, () => 0.2);
  }
}

ok('第八批：目标清单 178 张', targetIds.length === 178, targetIds.length);
const missing = targetIds.filter((id) => !P.cards[id]);
const empty = targetIds.filter((id) => {
  const sc = P.cards[id] && P.cards[id].officialScript;
  return !sc || !sc.ops || !sc.ops.length;
});
const resolveText = targetIds.filter((id) => {
  const sc = P.cards[id] && P.cards[id].officialScript;
  return sc && sc.ops && sc.ops.some((o) => o.k === 'resolveText');
});
ok('第八批：178 张全部存在', missing.length === 0, missing.join(','));
ok('第八批：178 张全部有具体 ops', empty.length === 0, empty.slice(0, 8).join(','));
ok('第八批：178 张不再使用 resolveText', resolveText.length === 0, resolveText.join(','));

const kinds = new Set();
targetIds.forEach((id) => (P.cards[id].officialScript.ops || []).forEach((o) => kinds.add(o.k)));
const unimplemented = [...kinds].filter((k) => {
  if (String(k).indexOf('b15:') === 0) return !/function b15RunOp/.test(src);
  if (String(k).indexOf('b16:') === 0) return !/function b16RunOp/.test(src);
  const esc = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return !new RegExp("(?:op\\.k|k) === '" + esc + "'").test(src);
});
ok('第八批：178 张涉及的 op 类型全部有实现分支', unimplemented.length === 0, unimplemented.join(','));

ok('10074 自由表演：已切换为真实技能选择脚本', !!P.cards['10074'].officialScript && P.cards['10074'].officialScript.partial === false && P.cards['10074'].officialScript.ops.some((x) => x.k === 'freeformPerf'));

const s72 = fresh(['detective', 'scholar']);
s72.players[1].resources = 7;
put(s72, '10072', 'scholar');
ok('10072 我肯定还！：暂借另一调查员资源', s72.players[0].resources >= 7 && s72.players[1].resources === 0, s72.players[0].resources + '/' + s72.players[1].resources);

const s43 = fresh();
s43.players[0].deck = ['flashlight', 'knife', 'pistol', 'medkit', 'charm', 'dash', 'calm', 'insight'];
const h43 = s43.players[0].hand.length;
put(s43, '12043');
auto(s43);
ok('12043 深入调查：牌库顶 5 张取 3 张', s43.players[0].hand.length === h43 + 3, s43.players[0].hand.length - h43);

const s37 = fresh();
s37.agenda.doom = 1;
put(s37, '05237');
ok('05237 取消毁灭：议程毁灭归零', s37.agenda.doom === 0, s37.agenda.doom);

const s47 = fresh();
s47.players[0].deck = ['flashlight', 'knife', 'pistol', 'medkit', 'charm', 'dash', 'calm', 'insight'];
s47.players[0].clues = 1;
const h47 = s47.players[0].hand.length;
put(s47, '09047');
ok('09047 挖掘档案：放线索换牌', s47.players[0].hand.length >= h47 + 2, s47.players[0].hand.length - h47);

const s55 = fresh();
s55.players[0].horror = 2;
put(s55, '03155');
const ef55 = (s55.effects || []).filter((x) => x.source === '肌肉记忆' || (x.kind === 'testBonus' && x.value === 2));
ok('03155 肌肉记忆：按恐惧获得技能加成', ef55.length > 0, ef55.length);

const s26 = fresh();
const e26 = addEnemy(s26, 5);
s26.players[0].hand.push('10040');
put(s26, '10026', 'e1');
ok('10026 举起手来：谈判成功改为打出道具、不造成伤害', e26.health === 5 && (s26.players[0].assetInstances || []).some((a) => a.id === '10040'), e26.health);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);

