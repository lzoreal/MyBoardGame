/* Laid to Rest / 安魂镇息 90054 手工化测试 */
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
  'arkham-official-aon.js', 'arkham-official-read-or-die.js',
  'arkham-official-parallel-roland.js', 'arkham-official-by-the-book.js',
  'arkham-official-smoke-and-mirrors.js', 'arkham-official-enthralling-encore.js',
  'arkham-official-laid-to-rest.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;
const SC = E.SCENARIOS.oa_90054;
const H = E.helpers;

function fresh(ids) {
  return E.createInitial([], () => 0.25, { scenario: 'oa_90054', investigators: ids || ['laidJim'] });
}
function jean(s) { return s.enemies.find((e) => e.key === 'laidJean'); }
function active(s) { return Object.keys(s.locations).filter((id) => s.locations[id].inPlay !== false); }
function business(s) { return (s.victoryDisplay || []).filter((v) => v.source === 'laidBusiness'); }

const s = fresh();
const p = s.players[0];

ok('90054 已手工化', SC.fidelity === 'manual' && SC.name === '安魂镇息');
ok('幕/议程卡号属于本剧本', SC.act[0].cardId === '90056' && SC.agenda[0].cardId === '90055'
  && SC.act[0].label.indexOf('安魂镇息') >= 0 && SC.agenda[0].label.indexOf('聚集的迷雾') >= 0);
const early = fresh();
ok('未达成目标不能手动推进', !E.act(early, { type: 'advanceAct' }, early.players[0].id, () => 0.2).ok);
ok('固定平行吉姆', SC.fixedInvestigators[0] === 'laidJim' && p.id === 'laidJim');
ok('7 个地点在场', active(s).length === 7);
ok('随机地点版本 05169/05171/05173 + 阁楼 05175',
  s.locations['05169'].inPlay && s.locations['05171'].inPlay
  && s.locations['05173'].inPlay && s.locations['05175'].inPlay);
ok('另四版本已移出游戏', ['05170', '05172', '05174', '05176'].every((id) => s.locations[id].inPlay === false));
ok('连接：溪连田野与礼拜堂', s.locations['05166'].links.indexOf('05167') >= 0 && s.locations['05166'].links.indexOf('05168') >= 0);
ok('连接：田野连绞架与墓地', s.locations['05167'].links.indexOf('05169') >= 0 && s.locations['05167'].links.indexOf('05171') >= 0);
ok('连接：礼拜堂连地下室与阁楼', s.locations['05168'].links.indexOf('05173') >= 0 && s.locations['05168'].links.indexOf('05175') >= 0);
ok('初始线索：溪1/田野2/礼拜堂1', s.locations['05166'].clues === 1 && s.locations['05167'].clues === 2 && s.locations['05168'].clues === 1);
ok('零线索地点各补 1/人', s.locations['05169'].clues === 1 && s.locations['05171'].clues === 1
  && s.locations['05173'].clues === 1 && s.locations['05175'].clues === 1);
ok('吉姆从绞刑者溪开始', p.location === '05166');
ok('尚·德弗罗在溪，正面 3/3/3', jean(s) && jean(s).location === '05166' && jean(s).face === 'front'
  && jean(s).fight === 3 && jean(s).evade === 3 && jean(s).health === 3 && jean(s).horror === 0);
ok('尚·德弗罗冷漠、不可交战、可谈判', jean(s).aloof && jean(s).defeatHealsFully
  && jean(s).actionAbility && jean(s).actionAbility.type === 'parleyFree');
ok('4 个贪食之灵面朝下置于 4 地点', Object.keys(s.laidBeneath).length === 4
  && Object.keys(s.laidBeneath).every((k) => s.laidBeneath[k].length === 1));
ok('彼岸在吉姆控制区', s.storyAssets.some((a) => a.key === 'laidBeyond' && a.controller === p.id));
ok('吉姆的小号已入场', p.assetInstances.some((a) => String(a.id) === '90050'));
ok('灵体牌堆 10 张，首位已附属', s.laidSpiritDeck.length === 9 && s.laidBeyond.spirits.length === 1);
ok('混乱袋 16 枚且含双骷髅', s.chaos.length === 16 && s.chaos.filter((t) => t === 'skull').length === 2);
ok('状态显示未竟/扰动/彼岸', SC.statusFor(s).some((x) => x.indexOf('未竟之事 0/4') === 0)
  && SC.statusFor(s).some((x) => x.indexOf('灵异扰动 0/4') === 0)
  && SC.statusFor(s).some((x) => x.indexOf('彼岸 1 灵体') === 0));

/* 标记。 */
ok('骷髅 = -(1+未竟之事)', H.tokenMod(s, 'skull') === -1);
ok('信徒 = -附属于彼岸的灵体数', H.tokenMod(s, 'cultist') === -1);
s.locations['05166'].spectral = true;
ok('石板 = -幽灵地点数', H.tokenMod(s, 'tablet') === -1);
s.locations['05166'].spectral = false;
ok('旧日支配者 -2', H.tokenMod(s, 'elder_thing') === -2);
ok('旧日支配者遇灵怪揭示额外标记', SC.revealAnotherToken(s, 'elder_thing', p) === false);
const shade = H.spawnEnemy(s, 'laidShade', p.location);
ok('灵怪在本地时旧日支配者额外揭示', SC.revealAnotherToken(s, 'elder_thing', p) === true);
s.enemies = s.enemies.filter((e) => e !== shade);

/* 地点菜单与快速能力。 */
p.clues = 1;
ok('线索可开启翻面选项', SC.locationAbilitiesFor(s, s.locations['05166'], p)[0]
  && SC.locationAbilitiesFor(s, s.locations['05166'], p)[0].can(s, p, s.locations['05166']) == null);
E.act(s, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
ok('安魂菜单含移动与翻面', s.pendingChoice && s.pendingChoice.id === 'laidLocMenu'
  && s.pendingChoice.options.some((o) => o.key === 'flip') && s.pendingChoice.options.some((o) => o.key === 'move'));
E.act(s, { type: 'choose', choice: 'flip' }, p.id, () => 0.2);
ok('翻面花 1/人线索', p.clues === 0 && s.locations['05166'].spectral === true);
ok('翻面记录每地点每轮一次', s.laidFlipRound['05166'] === 1);
const beforeClue = p.clues;
E.act(s, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
E.act(s, { type: 'choose', choice: 'flip' }, p.id, () => 0.2);
ok('同一轮不能再次翻面', s.locations['05166'].spectral === true && p.clues === beforeClue);
s.locations['05166'].spectral = false;
s.locations['05166'].cardId = '05166';

/* 移动敌人。 */
p.clues = 1;
p.location = '05167';
E.act(s, { type: 'locationAbility', slot: 0 }, p.id, () => 0.2);
E.act(s, { type: 'choose', choice: 'move' }, p.id, () => 0.2);
ok('移动费用可二选一', s.pendingChoice && s.pendingChoice.id === 'laidPayMove'
  && s.pendingChoice.options.length === 2);
E.act(s, { type: 'choose', choice: 'clues' }, p.id, () => 0.2);
ok('支付后进入敌人选择', s.pendingChoice && s.pendingChoice.id === 'laidMoveTarget'
  && p.clues === 0);
E.act(s, { type: 'choose', choice: s.pendingChoice.options[0].key }, p.id, () => 0.2);
ok('敌人向吉姆移动 1 次', jean(s).location === '05167');

/* 正面谈判：抽灵体、翻地点、生成未竟之事。 */
p.location = '05169';
jean(s).location = '05169';
s.locations['05169'].clues = 0;
const handBefore = p.hand.length;
const rParley = E.act(s, { type: 'enemyAbility', enemy: jean(s).id }, p.id, () => 0.9);
ok('正面谈判成功', rParley.ok);
const np = fresh();
const npj = jean(np);
const npActions = np.players[0].actions;
ok('尚所在地无灵体时谈判被拒绝且不耗行动',
  !E.act(np, { type: 'enemyAbility', enemy: npj.id }, np.players[0].id, () => 0.9).ok
  && np.players[0].actions === npActions);
ok('抽走地点下的贪食之灵', !s.laidBeneath['05169'] && s.enemies.some((e) => e.key === 'laidRavenous'));ok('灵体进入使地点翻至幽灵面', s.locations['05169'].spectral === true && s.locations['05169'].cardId === '05169b');
ok('生成未竟之事', p.threats.some((t) => t.type === 'laidBusiness' && t.location === '05169'));
ok('未竟之事任务名取灵体名', p.threats.find((t) => t.type === 'laidBusiness').subname.length > 0);

/* 完成未竟之事。 */
s.chaos = ['+8'];
const actionBefore = p.actions;
E.act(s, { type: 'locationAbility', slot: 0 }, p.id, () => 0.9);
ok('菜单出现未竟之事选项', s.pendingChoice && s.pendingChoice.options.some((o) => o.key === 'business'));
E.act(s, { type: 'choose', choice: 'business' }, p.id, () => 0.9);
ok('完成未竟之事放入胜利区', business(s).length === 1);
ok('完成消耗 1 行动', p.actions === actionBefore - 1);
ok('幕进度 1/4', SC.actProgress(s).value === 1 && SC.actProgress(s).label.indexOf('1/4') >= 0);

/* 4 张未竟之事推进 R1。 */
for (let i = business(s).length; i < 4; i++) s.victoryDisplay.push({ uid: 'ub' + i, name: '未竟之事' + i, victory: 1, source: 'laidBusiness' });
H.spawnEnemy(s, 'laidRavenous', '05167');
H.spawnEnemy(s, 'laidRavenous', '05168');
H.checkAct(s);
ok('4 张未竟之事推进第一幕', s.pendingResolution && s.pendingResolution.choices[0] === 'R1');
ok('目标路线标记为 R1', s.flags.laidObjective === true);
const ravenBefore = s.enemies.filter((e) => e.key === 'laidRavenous' && e.health > 0).length;
const xpBefore = s.victoryDisplay.reduce((n, v) => n + (v.victory || 0), 0);
E.act(s, { type: 'resolve', choice: 'R1' }, p.id, () => 0.2);
ok('R1 胜利', s.phase === 'ended' && s.resolution.result === 'win');
ok('R1 把在场贪食之灵放入胜利区', s.victoryDisplay.filter((v) => v.source === 'enemy' && v.id === 'laidRavenous').length >= ravenBefore);
ok('R1 经验按胜利区合计', s.laidFinalXp === xpBefore + ravenBefore && s.xpAward === s.laidFinalXp);
ok('R1 设置吉姆升级标记', s.flags.laidJimMayUpgradeTrumpet && s.flags.laidJimMayDowendFinalRhapsody !== undefined || s.flags.laidJimMayDowngradeFinalRhapsody);

/* 议程 1b。 */
const a = fresh();
a.locations['05167'].spectral = true;
a.locations['05167'].cardId = '05167b';
H.advanceAgenda(a);
ok('议程推进到 1b 并加 1 扰动', a.laidSpiritualDisturbance === 1);
ok('议程翻回 1a', a.agenda.stage === 1 && a.agenda.doom === 0 && a.agenda.max === 4);
ok('非尚·德弗罗地点翻回正面', a.locations['05167'].spectral === false);
ok('每个在场地点至少补到 1/人线索', active(a).every((id) => a.locations[id].clues >= 1));

const a4 = fresh();
a4.laidSpiritualDisturbance = 3;
a4.agenda.doom = 4;
H.advanceAgenda(a4);
ok('扰动 4 时全灭并进入 R2', a4.pendingResolution && a4.pendingResolution.choices[0] === 'R2'
  && a4.players[0].defeated && a4.players[0].trauma.mental === 1);

/* 敌人翻面与背面谈判。 */
const f = fresh();
const jf = jean(f);
H.damageEnemy(f, jf, 4);
ok('正面被击败改为治愈并翻至背面', jf.face === 'back' && jf.health === 3 && jf.fight === 4 && jf.horror === 1);
ok('背面获得猎手且不再冷漠', jf.hunter === true && jf.aloof === false);
jf.location = f.players[0].location;
f.chaos = ['+8'];
E.act(f, { type: 'enemyAbility', enemy: jf.id }, f.players[0].id, () => 0.9);
ok('背面谈判成功翻回正面', jf.face === 'front' && jf.health === 3 && jf.aloof === true);

const jd = fresh();
const jean2 = jean(jd);
H.damageEnemy(jd, jean2, 4);
jd.chaos = ['-9'];
H.damageEnemy(jd, jean2, 6);
ok('背面被击败推进第一幕 R2', jd.pendingResolution && jd.pendingResolution.choices[0] === 'R2');
E.act(jd, { type: 'resolve', choice: 'R2' }, jd.players[0].id, () => 0.2);
ok('R2 结算为失败并施加精神创伤', jd.phase === 'ended' && jd.resolution.result === 'lose'
  && jd.players[0].trauma.mental === 1);

/* 闹鬼。 */
const h = fresh();
const hp = h.players[0];
const hl = h.locations['05166'];
hl.spectral = true; hl.cardId = '05166b';
H.runScenarioHook(h, 'investigate', { location: hl, success: false, inv: hp });
ok('绞刑者溪闹鬼造成 1 伤害并禁止撤退', hp.damage === 1 && hp.laidNoResignRound === 1);
const hc = fresh();
const hcp = hc.players[0];
hc.locations['05168'].spectral = true;
hcp.location = '05168';
H.runScenarioHook(hc, 'investigate', { location: hc.locations['05168'], success: false, inv: hcp });
ok('废弃礼拜堂闹鬼 -1 全技能', hcp.laidChapelRound === 1 && SC.statModifier(hc, hcp, 'will') === -1);
const hcr = fresh();
const hcrp = hcr.players[0];
hcr.locations['05173'].spectral = true;
hcrp.location = '05173';
H.runScenarioHook(hcr, 'investigate', { location: hcr.locations['05173'], success: false, inv: hcrp });
ok('地下室闹鬼生成复生死者', hcr.enemies.some((e) => e.key === 'laidReanimated' && e.location === '05173'));

/* 地点被动。 */
const sh = fresh();
sh.locations['05169'].shroud = 3;
H.spawnEnemy(sh, 'laidWitch', '05167');
ok('绞刑架隐蔽 +1/女巫', SC.shroudModifier(sh, sh.players[0], sh.locations['05169'], 3) === 4);
sh.locations['05170'].shroud = 0;
H.spawnEnemy(sh, 'laidGeist', '05167');
ok('绞刑架 X 版隐蔽=灵怪数', SC.shroudModifier(sh, sh.players[0], sh.locations['05170'], 0) >= 1);
const gr = fresh();
gr.players[0].location = '05171';
ok('异端者之墓调查加意志（含小号 +2）', SC.investigateBonus(gr, gr.players[0], gr.locations['05171']) === 6);
const at = fresh();
at.players[0].location = '05175';
at.players[0].hand = ['10084', '10085', '10091'];
ok('阁楼调查加手牌数', SC.investigateBonus(at, at.players[0], at.locations['05175']) === 3);
const field = fresh();
H.spawnEnemy(field, 'laidShade', '05167');
ok('闹鬼的田野灵怪 +1 恐惧', SC.enemyBonus(field, field.enemies.find((e) => e.key === 'laidShade'), 'enemyHorrorBonus') === 1);

/* 阁楼抽卡。 */
const cd = fresh();
const cdp = cd.players[0];
cdp.location = '05175';
const hb = cdp.hand.length;
H.drawCards(cd, cdp, 1);
ok('阁楼抽非弱点改为面朝下置于阁楼', cdp.hand.length === hb && (cd.laidAtticCards || []).length === 1);

/* 彼岸。 */
const b = fresh();
const bp = b.players[0];
b.laidBeyond.spirits = [{ id: '12060', name: '甲' }, { id: '12018', name: '乙' }, { id: '60258', name: '丙' }];
b.laidSpiritDeck = ['12046'];
b.chaos = ['0'];
H.runScenarioHook(b, 'turnStart', { inv: bp });
ok('彼岸第 4 个灵体后翻面结算', b.laidBeyond.spirits.length === 0);
ok('翻面后灵体回牌堆底', b.laidSpiritDeck.length >= 4);
const b2 = fresh();
b2.laidSpiritDeck = ['90053'];
b2.chaos = ['0'];
H.runScenarioHook(b2, 'turnStart', { inv: b2.players[0] });
ok('复仇之影不附属而直接现身', b2.enemies.some((e) => e.key === 'laidShade') && b2.laidBeyond.spirits.length === 1);

/* 遭遇分堆。 */
ok('基础遭遇牌库非空', s.encounter.deck.length > 0);
ok('幽灵遭遇牌库非空', s.spectralEncounter && s.spectralEncounter.deck.length > 0);
ok('幽灵牌库含灵怪', s.spectralEncounter.deck.some((c) => c.traits && /灵怪/.test(c.traits)));

/* 结局与坏路径。 */
const all = fresh();
const ap = all.players[0];
H.takeDamage(all, ap, 99);
ok('吉姆被击败进入 R2 而非直接结束', all.phase !== 'ended' && all.pendingResolution && all.pendingResolution.choices[0] === 'R2');
E.act(all, { type: 'resolve', choice: 'R2' }, ap.id, () => 0.2);
ok('R2 给吉姆至少 1 精神创伤', all.phase === 'ended' && ap.trauma.mental >= 1);

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
