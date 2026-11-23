/*
 * 把官方剧本卡面数据（名称/数值/规则文本）导成运行时数据包。
 *
 * 目的：剧本配置只写“这一章怎么玩”的语义（地图连接、阈值、触发器、结局），
 * 不再手抄卡名、遮蔽值、线索数、卡面文本。
 *
 * 输入：content/arkham/official-scenario-index.json（由 tools/build-official-scenario-index.js 生成）
 * 输出：js/games/arkham-official-scenario-cards.js
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const indexPath = path.join(root, 'content', 'arkham', 'official-scenario-index.json');
const outPath = path.join(root, 'js', 'games', 'arkham-official-scenario-cards.js');

const WANTED = [
  '01104', '01120', '01142', // 核心三章
  '02041', '02062', '02118', '02159', '02195', '02236', '02274', '02311', // Dunwich 八章
  '03043', '03061', '03120', '03159', '03200', '03240', '03274', '03316', // Carcosa 八章
  '04043', '04054', '04113', '04161', '04205', '04237', '04277', '04314', '04344' // The Forgotten Age
];

const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
const cards = {};
const extraPath = path.join(root, 'content', 'arkham', 'official-tfa-encounter-cards.json');
if (fs.existsSync(extraPath)) Object.assign(cards, JSON.parse(fs.readFileSync(extraPath, 'utf8')));
const keys = ['id', 'type', 'name', 'englishName', 'subname', 'stage', 'clues', 'doom', 'shroud',
  'health', 'healthPerInvestigator', 'fight', 'evade', 'damage', 'horror', 'traits', 'text', 'backText', 'flavor', 'backFlavor'];

const pack = (card) => {
  const out = {};
  keys.forEach((k) => { if (card[k] != null && card[k] !== '') out[k] = card[k]; });
  return out;
};

let scenarioCount = 0;
index.scenarios.forEach((sc) => {
  if (!WANTED.includes(sc.id)) return;
  scenarioCount++;
  ['acts', 'agendas', 'locations', 'enemies', 'treacheries'].forEach((group) => {
    (sc[group] || []).forEach((card) => {
      if (card && card.id) cards[card.id] = pack(card);
    });
  });
});

const js = [
  '/* 由 tools/build-official-scenario-cards.js 生成；来源 content/arkham/official-scenario-index.json */',
  '(function () {',
  '  var data = { scenarios: ' + JSON.stringify(WANTED) + ', cards: ' + JSON.stringify(cards) + ' };',
  '  window.ArkhamScenarioCards = data;',
  '  if (window.ArkhamEngine && window.ArkhamEngine.registerScenarioCards) window.ArkhamEngine.registerScenarioCards(data.cards);',
  '})();',
  ''
].join('\n');

fs.writeFileSync(outPath, js, 'utf8');
console.log('scenarios=' + scenarioCount + ' cards=' + Object.keys(cards).length + ' bytes=' + js.length);
console.log('output=' + outPath);
