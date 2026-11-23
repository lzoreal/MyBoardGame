'use strict';

const fs = require('fs');
const path = require('path');

const CARD_TYPES = [
  'asset', 'event', 'skill', 'treachery', 'enemy', 'investigator',
  'location', 'enemy_location', 'story', 'act', 'agenda', 'scenario', 'key'
];
const ENGINE_TYPES = ['asset', 'event'];
const BOOLEAN_FIELDS = ['exhaust', 'unique', 'doubleSided'];
const NUMBER_FIELDS = [
  'cost', 'level', 'xp', 'will', 'intellect', 'combat', 'agility',
  'damage', 'healthSoak', 'sanitySoak', 'health', 'sanity', 'actionCost', 'uses',
  'iconWill', 'iconIntellect', 'iconCombat', 'iconAgility',
  'position', 'quantity', 'deckLimit'
];
const ICON_MAP = {
  iconWill: 'will',
  iconIntellect: 'int',
  iconCombat: 'combat',
  iconAgility: 'agi'
};
const KNOWN_FIELDS = new Set([
  'id', 'name', 'type', 'faction', 'traits', 'slot', 'text',
  'flavor', 'backText', 'backFlavor', 'subname',
  'cost', 'costText', 'level', 'xp',
  'position', 'quantity', 'deckLimit', 'packCode', 'subtype', 'doubleSided', 'illustrator',
  'will', 'intellect', 'combat', 'agility',
  'damage', 'healthSoak', 'sanitySoak', 'health', 'sanity',
  'effect', 'actionEffect', 'actionCost', 'exhaust', 'uses',
  'icons',
  'iconWill', 'iconIntellect', 'iconCombat', 'iconAgility',
  'unique'
]);

function parseCsv(text) {
  const src = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let atLineStart = true;

  const pushField = () => { row.push(field); field = ''; };
  const pushRow = () => {
    pushField();
    const cells = row.map((x) => String(x).trim());
    if (cells.some((x) => x !== '')) rows.push(cells);
    row = [];
    atLineStart = true;
  };

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (!inQuotes && atLineStart && ch === '#') {
      while (i < src.length && src[i] !== '\n') i++;
      atLineStart = true;
      continue;
    }
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      atLineStart = false;
      continue;
    }
    if (ch === ',') {
      pushField();
      atLineStart = false;
      continue;
    }
    if (ch === '\n') {
      pushRow();
      continue;
    }
    if (ch === '\r') continue;
    field += ch;
    if (ch !== ' ' && ch !== '\t') atLineStart = false;
  }
  if (field !== '' || row.length) pushRow();
  if (!rows.length) return [];
  const header = rows.shift();
  return rows.map((cells) => {
    const obj = {};
    header.forEach((key, i) => { obj[key] = cells[i] != null ? cells[i] : ''; });
    return obj;
  });
}

function parseBoolean(value) {
  if (typeof value === 'boolean') return value;
  const text = String(value == null ? '' : value).trim().toLowerCase();
  if (text === 'true' || text === '1' || text === 'yes' || text === 'y') return true;
  if (text === 'false' || text === '0' || text === 'no' || text === 'n') return false;
  return value;
}

function normalizeCard(row, index) {
  const card = {};
  const unknown = [];
  Object.keys(row || {}).forEach((key) => {
    const cleanKey = String(key).trim();
    if (!cleanKey) return;
    if (!KNOWN_FIELDS.has(cleanKey)) { unknown.push(cleanKey); return; }
    let value = row[key];
    if (typeof value === 'string') value = value.trim();
    if (value === '') return;
    if (cleanKey === 'icons') {
      card.icons = value && typeof value === 'object' ? Object.assign({}, value) : value;
      return;
    }
    if (NUMBER_FIELDS.indexOf(cleanKey) >= 0) {
      const n = Number(value);
      card[cleanKey] = Number.isFinite(n) ? n : value;
    } else if (BOOLEAN_FIELDS.indexOf(cleanKey) >= 0) {
      card[cleanKey] = parseBoolean(value);
    } else if (cleanKey === 'type') {
      card.type = String(value).toLowerCase();
    } else {
      card[cleanKey] = value;
    }
  });
  card._index = index;
  card._unknown = unknown;
  const icons = card.icons && typeof card.icons === 'object' ? Object.assign({}, card.icons) : {};
  Object.keys(ICON_MAP).forEach((field) => {
    if (card[field] == null) return;
    const stat = ICON_MAP[field];
    const n = Number(card[field]);
    icons[stat] = Number.isFinite(n) ? n : card[field];
  });
  if (Object.keys(icons).length) card.icons = icons;
  return card;
}

function stripInternal(card) {
  const out = {};
  Object.keys(card).forEach((key) => {
    if (key.charAt(0) === '_') return;
    if (ICON_MAP[key]) return;
    out[key] = card[key];
  });
  return out;
}

function validateCards(rows, opts) {
  const options = opts || {};
  const cards = (Array.isArray(rows) ? rows : []).map((row, i) => normalizeCard(row, i + 1));
  const errors = [];
  const warnings = [];
  const knownCards = new Set(options.knownCards || []);
  const hasCardEffect = options.hasCardEffect || null;
  const hasAssetEffect = options.hasAssetEffect || null;
  const allowEmpty = !!options.allowEmpty;

  const fail = (card, field, message) => {
    errors.push({ index: card._index, id: card.id || '', field: field, message: message });
  };
  const warn = (card, field, message) => {
    warnings.push({ index: card._index, id: card.id || '', field: field, message: message });
  };

  if (!cards.length) {
    if (!allowEmpty) {
      errors.push({ index: 0, id: '', field: '', message: '没有任何卡牌记录' });
    }
    return { ok: !errors.length, cards: [], errors, warnings, count: 0 };
  }

  const seen = new Map();
  cards.forEach((card) => {
    card._unknown.forEach((field) => fail(card, field, '未知字段'));
    if (!card.id) fail(card, 'id', '缺少 id');
    else if (!/^[a-z0-9][a-z0-9._-]*$/.test(card.id)) fail(card, 'id', 'id 只能使用小写字母、数字、点、下划线或连字符');
    else if (seen.has(card.id)) fail(card, 'id', 'id 重复，首次出现在第 ' + seen.get(card.id) + ' 条');
    else seen.set(card.id, card._index);

    if (!card.name) fail(card, 'name', '缺少 name');
    if (!card.type) fail(card, 'type', '缺少 type');
    else if (CARD_TYPES.indexOf(card.type) < 0) fail(card, 'type', 'type 必须是 ' + CARD_TYPES.join(' / '));

    if (card.text == null || card.text === '') warn(card, 'text', '没有文本');
    if (card.unique != null && typeof card.unique !== 'boolean') fail(card, 'unique', 'unique 必须是布尔值');
    if (card.exhaust != null && typeof card.exhaust !== 'boolean') fail(card, 'exhaust', 'exhaust 必须是布尔值');
    if (card.icons != null) {
      if (typeof card.icons !== 'object' || Array.isArray(card.icons)) fail(card, 'icons', 'icons 必须是对象');
      else {
        Object.keys(card.icons).forEach((stat) => {
          if (['will', 'int', 'combat', 'agi'].indexOf(stat) < 0) fail(card, 'icons', '未知图标属性 ' + stat);
          else if (!Number.isInteger(card.icons[stat]) || card.icons[stat] < 0) fail(card, 'icons', 'icons.' + stat + ' 必须是非负整数');
        });
      }
    }

    const integerFields = [
      ['cost', 0], ['level', 0], ['xp', 0], ['actionCost', 0], ['uses', 1],
      ['damage', 0], ['healthSoak', 0], ['sanitySoak', 0], ['health', 0], ['sanity', 0],
      ['iconWill', 0], ['iconIntellect', 0], ['iconCombat', 0], ['iconAgility', 0],
      ['position', 0], ['quantity', 0], ['deckLimit', 0]
    ];
    integerFields.forEach(([field, min]) => {
      if (card[field] == null) return;
      if (!Number.isInteger(card[field])) fail(card, field, field + ' 必须是整数');
      else if (card[field] < min) fail(card, field, field + ' 不能小于 ' + min);
    });
    if (Number.isInteger(card.level) && card.level > 5) fail(card, 'level', 'level 不能大于 5');

    if (card.type && ENGINE_TYPES.indexOf(card.type) < 0) {
      warn(card, 'type', '当前引擎只直接支持 asset / event，这个类型会作为文本数据保存');
    } else if (card.type) {
      if (card.cost == null && !card.costText && !(card.subtype && /weakness/i.test(card.subtype))) fail(card, 'cost', 'asset / event 必须填写 cost');
      else if (card.costText) warn(card, 'cost', '特殊费用 ' + card.costText + ' 不能直接被引擎使用');
    }

    if (card.type === 'asset') {
      if (card.effect) warn(card, 'effect', '资产牌通常使用 actionEffect，不是 effect');
      if (card.actionEffect && card.actionCost == null) warn(card, 'actionCost', '有 actionEffect 但未填 actionCost，引擎按 0 处理');
      if (card.actionCost != null && !card.actionEffect) warn(card, 'actionEffect', '填了 actionCost 但没有 actionEffect');
      if (card.actionEffect && hasAssetEffect && !hasAssetEffect(card.actionEffect)) {
        warn(card, 'actionEffect', '引擎尚未注册这个资产效果');
      }
      if (card.exhaust == null) warn(card, 'exhaust', '未填 exhaust，引擎默认使用后疲惫');
    }

    if (card.type === 'event') {
      if (card.actionEffect) warn(card, 'actionEffect', '事件牌通常使用 effect，不是 actionEffect');
      if (!card.effect) warn(card, 'effect', '事件牌没有 effect，导入后只能展示文本');
      else if (hasCardEffect && !hasCardEffect(card.effect)) warn(card, 'effect', '引擎尚未注册这个事件效果');
      if (card.uses != null) warn(card, 'uses', '事件牌通常不使用 uses');
    }

    if (card.effect && card.type !== 'event') warn(card, 'effect', 'effect 字段通常只用于事件牌');
    if (knownCards.has(card.id)) warn(card, 'id', '会覆盖引擎里的同名卡牌');
  });

  const output = cards.map(stripInternal);
  return {
    ok: !errors.length,
    cards: output,
    errors,
    warnings,
    count: output.length
  };
}

function readCardFile(file) {
  const target = path.resolve(file);
  const text = fs.readFileSync(target, 'utf8');
  let rows;
  if (/\.json$/i.test(target)) {
    const data = JSON.parse(text);
    rows = Array.isArray(data) ? data : (data.cards || []);
  } else {
    rows = parseCsv(text);
  }
  return { file: target, rows };
}

function cardsToPack(cards) {
  const out = {};
  cards.forEach((card) => {
    if (!card || !card.id) return;
    out[card.id] = stripInternal(card);
  });
  return { cards: out };
}

function emitPackFile(cards, file) {
  const pack = cardsToPack(cards);
  const body = [
    '/* 由 tools/arkham-validate-cards.js 生成；请修改源 CSV / JSON 后重新生成。 */',
    '(function () {',
    '  const pack = ' + JSON.stringify(pack, null, 2) + ';',
    '  if (window.ArkhamEngine) window.ArkhamEngine.registerContent(pack);',
    '  window.ArkhamCardsPack = pack;',
    '})();',
    ''
  ].join('\n');
  fs.writeFileSync(path.resolve(file), body, 'utf8');
  return pack;
}

module.exports = {
  CARD_TYPES,
  ENGINE_TYPES,
  KNOWN_FIELDS,
  parseCsv,
  normalizeCard,
  validateCards,
  readCardFile,
  cardsToPack,
  emitPackFile
};
