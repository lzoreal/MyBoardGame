/* 03159 邪秽誓约 第一幕：取钥匙检定/强行夺取 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}
global.window = {};
[
  'arkham.js', 'arkham-pilot-pack.js', 'arkham-official-cards.js',
  'arkham-official-scenario-cards.js', 'arkham-scenario-dsl.js',
  'arkham-official-carcosa.js'
].forEach((f) => require(path.join(root, 'js', 'games', f)));
const E = window.ArkhamEngine;
const S = E.SCENARIOS.oa_03159;

function fresh() {
  const s = E.createInitial([], () => 0.2, { scenario: 'oa_03159', investigators: ['detective'] });
  const p = s.players[0];
  p.clues = 0; p.actions = 3; p.resources = 20;
  p.stats = { combat: 10, agi: 10, will: 10, int: 10 };
  s.act.stage = 1;
  s.act.cardId = '03163';
  s.flags.uoKeysResolved = false;
  s.flags.uoKeysTried = [];
  s.chaos = ['+1'];
  return s;
}
function takeKeys(s, choice) {
  return E.act(s, { type: 'actAbility' }, s.players[0].id, () => 0.2);
}
function choose(s, choice) {
  return E.act(s, { type: 'choose', choice }, s.pendingChoice.inv, () => 0.2);
}

const poor = fresh();
poor.players[0].clues = 2;
const rPoor = takeKeys(poor);
ok('少于 3 线索不能启动取钥匙', !!rPoor && rPoor.ok === false, rPoor && rPoor.msg);

const s1 = fresh();
s1.players[0].clues = 3;
const r1 = takeKeys(s1);
ok('3 线索启动四选一', !!r1 && r1.ok !== false && !!s1.pendingChoice, s1.pendingChoice && s1.pendingChoice.options.map((o) => o.key).join(','));
ok('线索已被花费', s1.players[0].clues === 0, s1.players[0].clues);

const s2 = fresh();
s2.players[0].clues = 3;
s2.chaos = ['auto'];
takeKeys(s2);
choose(s2, 'combat');
ok('武力检定失败后进入第二选项', !!s2.pendingChoice && s2.pendingChoice.options.every((o) => o.key !== 'combat'), s2.pendingChoice && s2.pendingChoice.options.map((o) => o.key).join(','));
ok('失败不推进', s2.act.stage === 1 && !s2.flags.uoKeysResolved, s2.act.stage + '/' + s2.flags.uoKeysResolved);

const s3 = fresh();
s3.players[0].clues = 3;
s3.chaos = ['+1'];
takeKeys(s3);
choose(s3, 'combat');
ok('武力检定成功推进第二幕', s3.act.stage === 2 && s3.flags.uoKeysResolved && s3.flags.keysTaken, s3.act.stage + '/' + s3.flags.uoKeysResolved + '/' + s3.flags.keysTaken);

const s4 = fresh();
s4.players[0].clues = 3;
takeKeys(s4);
choose(s4, 'force');
ok('强行夺钥匙推进并记标记', s4.act.stage === 2 && s4.flags.keysTakenByForce, s4.act.stage + '/' + s4.flags.keysTakenByForce);

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);
