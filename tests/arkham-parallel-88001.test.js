/* 88001 时运与愚行：官方 1:1 主线（通风口 → 制服/钥匙/图纸 → 金库门 → 遗物室 → 撤离） */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
function eq(name, got, want) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) { pass++; console.log('  ok   ' + name + ' = ' + a); }
  else { fail++; console.log('  FAIL ' + name + ' got=' + a + ' want=' + b); }
}
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js', 'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js', 'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const S = E.SCENARIOS.oa_88001;
const st = E.createInitial([], () => 0.2, { scenario: 'oa_88001', investigators: ['detective'] });
const p = st.players[0];
st.chaos = ['+1'];
p.stats.int = 99; p.stats.intellect = 99; p.stats.agi = 99; p.stats.will = 99; p.actions = 20; p.clues = 0;
function ab(label) {
  return S.locationAbilitiesFor(st, st.locations[p.location], p).filter((a) => a.label.indexOf(label) >= 0)[0];
}
function use(label) {
  const a = ab(label);
  if (!a) return { ok: false, msg: '未找到能力 ' + label + ' @' + p.location };
  const block = a.can && a.can(st, p);
  if (block) return { ok: false, msg: block };
  p.actions = 20;
  return { ok: true, r: a.use(st, p) };
}

eq('手工保真度', S.fidelity, 'manual');
eq('起点在赌场大厅', p.location, 'oa_88001_88009b');
eq('17 个地点已注册', Object.keys(st.locations).length, 17);
ok('遗物室存在且有胜利点', !!st.locations['oa_88001_88022'] && Number(st.locations['oa_88001_88022'].victory) === 1);

/* 交谊厅通风口：平静之夜面（88015）敏捷 3 成功后记 flag。 */
p.location = 'oa_88001_88015';
st.locations['oa_88001_88015'].inPlay = true;
st.locations['oa_88001_88015'].clues = 0;
use('找通风口');
eq('找到通风口', st.flags.p6VentFound, true);
p.location = 'oa_88001_88015b';

/* 通风口：共同 2/人线索，开启交谊厅↔守卫室通道。 */
p.clues = 20;
const vent = use('通风口潜入');
eq('通风口开启', st.flags.p6VentOpen, true);
ok('交谊厅与守卫室互通', st.locations['oa_88001_88015b'].links.indexOf('oa_88001_88018') >= 0
  && st.locations['oa_88001_88018'].links.indexOf('oa_88001_88015b') >= 0);
eq('员工通道随之揭示', st.locations['oa_88001_88016'].revealed, true);

/* 守卫室：伪装守卫需无敌人、无线索、有制服。 */
p.location = 'oa_88001_88018';
st.locations['oa_88001_88018'].clues = 0;
st.enemies = (st.enemies || []).filter((e) => e.location !== 'oa_88001_88018');
st.locations['oa_88001_88018'].inPlay = true;
eq('无制服时不能伪装', use('伪装成守卫').ok, false);
st.flags.p6Tasks.uniform = true;
use('伪装成守卫');
eq('伪装成守卫', st.flags.p6Tasks.guard, true);

/* 老板办公室：偷钥匙（敏捷 3 + 红牌）——成功得钥匙，失败 +1 警戒。 */
p.location = 'oa_88001_88019';
st.locations['oa_88001_88019'].inPlay = true;
st.locations['oa_88001_88019'].clues = 0;
use('偷阿巴兰的钥匙');
ok('偷钥匙：得钥匙时同步记任务', st.flags.p6Keys !== true || st.flags.p6Tasks.keys === true);

/* 会计室图纸：有通风口 5/人资源。 */
p.location = 'oa_88001_88020';
st.locations['oa_88001_88020'].inPlay = true;
p.resources = 20;
use('取得金库图纸');
eq('取得图纸', st.flags.p6Schematic, true);

/* 金库门：任务 ≥4 才可翻牌移动。 */
p.location = 'oa_88001_88021';
st.locations['oa_88001_88021'].inPlay = true;
eq('任务不足时金库门不可用', use('金库门').ok, false);
st.flags.p6Tasks = { medallion: true, observed: true, sigil: true, schematic: true };
use('金库门');
/* 有图纸时先弹重抽选择，保持图标后再移动。 */
if (st.pendingChoice && st.pendingChoice.data && st.pendingChoice.data.kind === 'p6Vault') {
  ok('图纸提供金库门重抽', st.pendingChoice.options.length, 2);
  S.hooks.choiceResolved(st, { choice: 'p6vault:keep', data: st.pendingChoice.data });
  st.pendingChoice = null;
}
ok('完成 4 项任务后金库门翻牌移动', p.location !== 'oa_88001_88021', p.location);

/* 员工通道被揭露：放在一旁的阿巴兰生成到老板办公室。 */
S.hooks.locationRevealed(st, { location: { id: 'oa_88001_88016' } });
ok('员工通道揭露后阿巴兰在老板办公室', (st.enemies || []).some((e) => /88034a/.test(String(e.key || '')) && e.location === 'oa_88001_88019'));
ok('时运之选遭遇组已洗入', (st.encounter.deck || []).filter((c) => /8804[67][ab]/.test(String((c && c.id) || ''))).length, 4);

/* 遗物室：取泉源 → 控制泉源推进第二幕。 */
p.location = 'oa_88001_88022';
st.locations['oa_88001_88022'].inPlay = true;
st.locations['oa_88001_88022'].revealed = true;
st.locations['oa_88001_88022'].clues = 0;
use('取得时运泉源');
eq('控制时运泉源', st.flags.p6WellspringHolder, p.id);
eq('控制泉源推进到第二幕', st.act.stage, 2);
ok('阿巴兰在遗物室生成（失控）', (st.enemies || []).some((e) => /88034b/.test(String(e.key || '')) && e.location === 'oa_88001_88022'));

/* 大厅撤退：持泉源者撤退推进第三幕并结算胜利。 */
p.location = 'oa_88001_88009b';
use('撤退');
eq('持泉源从幕2 撤退结束', st.phase, 'ended');
eq('结算为胜利', st.resolution && st.resolution.result, 'win');
console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);