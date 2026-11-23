/* 官方替代幕：07318 双古神伤害目标、08625/08626 隐藏力量 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
['arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js', 'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js', 'arkham-official-all.js', 'arkham-official-parallel.js', 'arkham-official-core.js', 'arkham-official-dunwich.js', 'arkham-official-carcosa.js', 'arkham-official-tfa.js', 'arkham-official-tcu-cards.js', 'arkham-official-tcu.js', 'arkham-official-tde-cards.js', 'arkham-official-tde.js', 'arkham-official-fidelity.js', 'arkham-official-variants.js'].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = global.window.ArkhamEngine;

function make(id) {
  const st = E.createInitial([], () => 0.2, { scenario: id, investigators: ['detective'] });
  const p = st.players[0];
  st.chaos = ['+1'];
  p.stats.int = 99; p.stats.intellect = 99; p.actions = 20;
  return { st, p, S: E.SCENARIOS[id] };
}
function ability(st, S, p, label) {
  const list = S.locationAbilitiesFor(st, st.locations[p.location], p);
  return { list, slot: list.findIndex((a) => a.label.indexOf(label) >= 0) };
}
function use(st, S, p, label) {
  const a = ability(st, S, p, label);
  if (a.slot < 0) return { ok: false, msg: '未找到 ' + label };
  p.actions = 20;
  return E.act(st, { type: 'locationAbility', slot: a.slot }, p.id, () => 0.2);
}

{
  const { st, p, S } = make('oa_v_08625');
  p.location = 'oa_08621_08640';
  ok('08625 第一幕卡为变体', st.act.cardId === '08625', st.act.cardId);
  ok('08625 不提供修格斯起源行动', ability(st, S, p, '研究修格斯起源').slot < 0);
  st.flags.p5OldKeys = { elder: 2, tablet: 0, cultist: 2 };
  ok('08625 研究古老者历史', use(st, S, p, '研究古老者历史').ok === true);
  ok('仅历史不足以前进', st.act.stage === 1);
  ok('08625 发现隐藏力量', use(st, S, p, '发现隐藏的力量').ok === true && st.flags.p5OldHidden === true);
  ok('历史 + 隐藏力量进入第二幕', st.act.stage === 2, st.act.stage);
}

{
  const { st, p, S } = make('oa_v_08626');
  p.location = 'oa_08621_08640';
  ok('08626 第一幕卡为变体', st.act.cardId === '08626', st.act.cardId);
  ok('08626 不提供古老者历史行动', ability(st, S, p, '研究古老者历史').slot < 0);
  st.flags.p5OldKeys = { elder: 0, tablet: 2, cultist: 2 };
  ok('08626 研究修格斯起源', use(st, S, p, '研究修格斯起源').ok === true);
  ok('仅起源不足以前进', st.act.stage === 1);
  ok('08626 发现隐藏力量', use(st, S, p, '发现隐藏的力量').ok === true && st.flags.p5OldHidden === true);
  ok('起源 + 隐藏力量进入第二幕', st.act.stage === 2, st.act.stage);
}

{
  const { st } = make('oa_v_07317');
  st.act.stage = 2;
  st.act.cardId = '07317';
  st.locations['oa_07311_07322'].clues = 0;
  st.locations['oa_07311_07328'].clues = 0;
  st.locations['oa_07311_07329'].clues = 0;
  E.helpers.runScenarioHook(st, 'roundEnd', {});
  ok('07317 三处巢穴无线索后胜利', st.phase === 'ended' && st.resolution.result === 'win', st.resolution && st.resolution.text);
}

{
  const { st } = make('oa_v_07318');
  st.act.stage = 2;
  st.act.cardId = '07318';
  st.locations['oa_07311_07328'].clues = 5;
  st.locations['oa_07311_07329'].clues = 5;
  st.locations['oa_07311_07322'].clues = 5;
  const dagon = E.helpers.spawnEnemy(st, 'oa_e_07311_07330a', 'oa_07311_07328');
  const hydra = E.helpers.spawnEnemy(st, 'oa_e_07311_07331a', 'oa_07311_07329');
  dagon.p6TideGod = true; hydra.p6TideGod = true;
  dagon.damage = 3; hydra.damage = 4;
  E.helpers.runScenarioHook(st, 'roundEnd', {});
  ok('仅达贡未达伤害不胜利', st.phase !== 'ended', st.phase);
  dagon.damage = 4;
  E.helpers.runScenarioHook(st, 'roundEnd', {});
  ok('达贡与海德拉各 4 伤害后胜利', st.phase === 'ended' && st.resolution.result === 'win', st.resolution.text);
  ok('胜利文本按变体说明', /深海/.test(st.resolution.text || ''), st.resolution.text);
}

{
  const { st, p, S } = make('oa_v_08628');
  p.location = 'oa_08621_08630';
  p.deck = ['10135', '01020'];
  st.act.stage = 2;
  st.act.cardId = '08628';
  st.flags.p5OldKeys = { elder: 0, tablet: 2, cultist: 0 };
  ok('08628 第二幕石板行动可用', use(st, S, p, '忒咳哩-哩弱点').ok === true);
  ok('08628 弱点移入忒咳哩-哩牌库', st.flags.p5OldTakkeliWeaknesses.indexOf('10135') >= 0 && p.deck.indexOf('10135') < 0, st.flags.p5OldTakkeliWeaknesses.join(','));
}

{
  const { st, p, S } = make('oa_v_08629');
  p.location = 'oa_08621_08630';
  st.act.stage = 2;
  st.act.cardId = '08629';
  st.flags.p5OldKeys = { elder: 2, tablet: 0, cultist: 0 };
  st.chaos = ['+1', 'elder_thing', 'elder', 'skull'];
  ok('08629 第二幕移除古老者标记行动可用', use(st, S, p, '移除所有古老者标记').ok === true);
  ok('08629 两种古老者标记均被移除', st.chaos.join(',') === '+1,skull', st.chaos.join(','));
  const elder = E.helpers.spawnEnemy(st, 'oa_e_08621_08643', 'oa_08621_08630');
  const elite = E.helpers.spawnEnemy(st, 'ghoul', 'oa_08621_08630');
  elite.elite = true;
  E.helpers.runScenarioHook(st, 'enemyMoved', { enemy: elite, to: 'oa_08621_08630' });
  ok('08629 精英进入时击败该地点古老者敌人', elder.health <= 0 || (st.enemies || []).indexOf(elder) < 0, elder.health);
}

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);

