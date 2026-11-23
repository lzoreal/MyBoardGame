'use strict';

const path = require('path');
const T = require('./arkham-card-data');

function loadEngine() {
  global.window = global.window || {};
  try {
    require(path.join(__dirname, '..', 'js', 'games', 'arkham.js'));
    return global.window.ArkhamEngine || null;
  } catch (err) {
    return null;
  }
}

function parseArgs(argv) {
  const opts = { file: null, emit: null, json: false, allowEmpty: false, strict: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--emit') { opts.emit = argv[++i]; continue; }
    if (arg === '--json') { opts.json = true; continue; }
    if (arg === '--allow-empty') { opts.allowEmpty = true; continue; }
    if (arg === '--strict') { opts.strict = true; continue; }
    if (arg.charAt(0) === '-') throw new Error('未知参数：' + arg);
    if (!opts.file) opts.file = arg;
  }
  return opts;
}

function printIssues(kind, issues) {
  issues.forEach((issue) => {
    const where = issue.id ? issue.id : ('第 ' + issue.index + ' 条');
    const field = issue.field ? ' [' + issue.field + ']' : '';
    console.log('  ' + kind + ' ' + where + field + '：' + issue.message);
  });
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    process.exit(2);
  }
  const file = opts.file || path.join(__dirname, '..', 'content', 'arkham', 'cards.template.csv');
  let rows;
  try {
    rows = T.readCardFile(file).rows;
  } catch (err) {
    console.error('读取失败：' + err.message);
    process.exit(2);
  }

  const engine = loadEngine();
  const check = T.validateCards(rows, {
    allowEmpty: opts.allowEmpty,
    knownCards: engine ? Object.keys(engine.CARDS) : [],
    hasCardEffect: engine && engine.hasCardEffect ? engine.hasCardEffect : null,
    hasAssetEffect: engine && engine.hasAssetEffect ? engine.hasAssetEffect : null
  });

  if (opts.json) {
    console.log(JSON.stringify({ file: path.resolve(file), ...check }, null, 2));
  } else {
    console.log('文件：' + path.resolve(file));
    console.log('卡牌：' + check.count + ' 条');
    if (check.errors.length) printIssues('错误', check.errors);
    if (check.warnings.length) printIssues('警告', check.warnings);
    console.log(check.ok ? '校验通过' : '校验失败');
  }

  if (!check.ok || (opts.strict && check.warnings.length)) {
    process.exit(1);
  }

  if (opts.emit) {
    const out = path.resolve(opts.emit);
    T.emitPackFile(check.cards, out);
    if (!opts.json) console.log('已生成内容包：' + out);
  }
}

main();
