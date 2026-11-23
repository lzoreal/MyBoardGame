/* 诡镇卡牌文本导入工具测试 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const T = require('../tools/arkham-card-data.js');
global.window = global.window || {};
require('../js/games/arkham.js');
const E = global.window.ArkhamEngine;
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

console.log('— CSV 解析');
const csv = [
  '# 注释行',
  'id,name,type,cost,text,iconIntellect',
  'probe.asset,探针资产,asset,2,"带逗号，和引号 "" 的文本",1',
  'probe.event,探针事件,event,1,"失败时受到 1 点恐惧。"'
].join('\n');
const rows = T.parseCsv(csv);
eq('跳过注释行', rows.length, 2);
eq('保留引号内逗号', rows[0].text, '带逗号，和引号 " 的文本');
eq('数字列保留原值', rows[0].cost, '2');

console.log('— 归一化与校验');
const good = T.validateCards(rows);
eq('正常卡牌通过', good.ok, true);
eq('两条卡牌', good.count, 2);
eq('图标归一化', JSON.stringify(good.cards[0].icons), '{"int":1}');
ok('图标原始列不残留', good.cards[0].iconIntellect === undefined);
ok('事件效果缺失给出警告', good.warnings.some((w) => w.field === 'effect'));

const duplicate = T.validateCards(rows.concat([rows[0]]));
ok('重复 id 报错', duplicate.errors.some((e) => e.message.indexOf('id 重复') >= 0));
const badType = T.validateCards([{ id: 'x.bad', name: '坏类型', type: 'artifact' }]);
ok('非法 type 报错', badType.errors.some((e) => e.field === 'type'));
const unknown = T.validateCards([{ id: 'x.unknown', name: '未知字段', type: 'asset', cost: 1, typo: '1' }]);
ok('未知字段报错', unknown.errors.some((e) => e.field === 'typo'));
const missingCost = T.validateCards([{ id: 'x.cost', name: '缺费用', type: 'asset' }]);
ok('资产缺 cost 报错', missingCost.errors.some((e) => e.field === 'cost'));

console.log('— 效果名检查');
ok('内建手电筒效果已注册', E.hasAssetEffect('flashlight'));
ok('内建事件效果已注册', E.hasCardEffect('healDamage'));
ok('未注册效果被标记', E.hasAssetEffect('not.registered') === false);
const effectWarn = T.validateCards([{ id: 'x.effect', name: '未注册效果', type: 'event', cost: 1, effect: 'not.registered' }], {
  knownCards: Object.keys(E.CARDS),
  hasCardEffect: E.hasCardEffect,
  hasAssetEffect: E.hasAssetEffect
});
ok('未注册事件效果给出警告', effectWarn.warnings.some((w) => w.field === 'effect'));
const overrideWarn = T.validateCards([{ id: 'flashlight', name: '覆盖', type: 'asset', cost: 1 }], {
  knownCards: Object.keys(E.CARDS),
  hasAssetEffect: E.hasAssetEffect
});
ok('覆盖内建卡牌给出警告', overrideWarn.warnings.some((w) => w.message.indexOf('覆盖') >= 0));

console.log('— 生成内容包');
const pack = T.cardsToPack(good.cards);
eq('内容包包含两条卡牌', Object.keys(pack.cards).length, 2);
ok('内容包保留 icons', JSON.stringify(pack.cards['probe.asset'].icons) === '{"int":1}');
const tmp = path.join(os.tmpdir(), 'arkham-cards-' + process.pid + '.js');
T.emitPackFile(good.cards, tmp);
const generated = fs.readFileSync(tmp, 'utf8');
ok('生成文件注册内容包', generated.indexOf('registerContent(pack)') >= 0);
ok('生成文件带注释', generated.indexOf('由 tools/arkham-validate-cards.js 生成') >= 0);
fs.unlinkSync(tmp);

console.log('— CLI 模板');
const cli = spawnSync(process.execPath, [
  path.join(__dirname, '..', 'tools', 'arkham-validate-cards.js'),
  path.join(__dirname, '..', 'content', 'arkham', 'cards.template.csv'),
  '--allow-empty', '--json'
], { encoding: 'utf8' });
eq('模板 CLI 退出码', cli.status, 0);
ok('模板 CLI 返回 JSON', cli.stdout.indexOf('"ok": true') >= 0);

console.log('\n通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
