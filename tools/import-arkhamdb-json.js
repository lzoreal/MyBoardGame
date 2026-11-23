'use strict';

const fs = require('fs');
const path = require('path');
const T = require('./arkham-card-data');

const TYPE_MAP = {
  asset: 'asset',
  event: 'event',
  skill: 'skill',
  treachery: 'treachery',
  enemy: 'enemy',
  investigator: 'investigator',
  location: 'location',
  enemy_location: 'enemy_location',
  story: 'story',
  act: 'act',
  agenda: 'agenda',
  scenario: 'scenario',
  key: 'key'
};

function walkJson(dir, out) {
  if (!fs.existsSync(dir)) return;
  fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJson(full, out);
    else if (entry.isFile() && /\.json$/i.test(entry.name)) out.push(full);
  });
}

function readArray(file) {
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(data) ? data : (data.cards || []);
  } catch (err) {
    return [];
  }
}

function packOf(file, root) {
  const rel = path.relative(root, file).replace(/\\/g, '/');
  const parts = rel.split('/');
  return parts[0] === 'pack' && parts.length > 2 ? parts[1] : '';
}

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function intOrUndef(value) {
  const n = num(value);
  return Number.isInteger(n) && n >= 0 ? n : undefined;
}

function pickText(zh, en, field) {
  if (zh && zh[field] != null && zh[field] !== '') return zh[field];
  return en[field] != null ? en[field] : undefined;
}

function toCard(en, zh) {
  const type = TYPE_MAP[String(en.type_code || '').toLowerCase()] || en.type_code;
  const card = {
    id: en.code,
    name: pickText(zh, en, 'name'),
    type: type,
    faction: en.faction_code,
    traits: pickText(zh, en, 'traits'),
    slot: en.slot,
    text: pickText(zh, en, 'text'),
    flavor: pickText(zh, en, 'flavor'),
    backText: pickText(zh, en, 'back_text'),
    backFlavor: pickText(zh, en, 'back_flavor'),
    subname: pickText(zh, en, 'subname'),
    packCode: en.pack_code,
    position: intOrUndef(en.position),
    quantity: intOrUndef(en.quantity),
    deckLimit: intOrUndef(en.deck_limit),
    subtype: en.subtype_code,
    doubleSided: en.double_sided === true,
    illustrator: en.illustrator,
    unique: en.is_unique === true,
    level: intOrUndef(en.level),
    xp: intOrUndef(en.xp)
  };

  if (en.cost == null) {
    card.costText = '-';
  } else if (Number.isInteger(Number(en.cost)) && Number(en.cost) >= 0) {
    card.cost = Number(en.cost);
  } else {
    const special = { '-2': 'X', '-3': '*', '-4': '?' };
    card.costText = special[String(en.cost)] || String(en.cost);
  }

  const skills = {
    will: num(en.skill_willpower),
    intellect: num(en.skill_intellect),
    combat: num(en.skill_combat),
    agility: num(en.skill_agility)
  };
  if (type === 'asset') {
    if (skills.will != null) card.will = skills.will;
    if (skills.intellect != null) card.intellect = skills.intellect;
    if (skills.combat != null) card.combat = skills.combat;
    if (skills.agility != null) card.agility = skills.agility;
    if (en.health != null) card.healthSoak = intOrUndef(en.health);
    if (en.sanity != null) card.sanitySoak = intOrUndef(en.sanity);
  } else if (type === 'skill') {
    const icons = {};
    const iconKey = { will: 'will', intellect: 'int', combat: 'combat', agility: 'agi' };
    Object.keys(skills).forEach((k) => {
      if (skills[k] != null && skills[k] > 0) icons[iconKey[k]] = skills[k];
    });
    if (Object.keys(icons).length) card.icons = icons;
  } else if (type === 'investigator') {
    if (skills.will != null) card.will = skills.will;
    if (skills.intellect != null) card.intellect = skills.intellect;
    if (skills.combat != null) card.combat = skills.combat;
    if (skills.agility != null) card.agility = skills.agility;
    if (en.health != null) card.health = intOrUndef(en.health);
    if (en.sanity != null) card.sanity = intOrUndef(en.sanity);
  } else if (type === 'event') {
    const icons = {};
    const iconKey = { will: 'will', intellect: 'int', combat: 'combat', agility: 'agi' };
    Object.keys(skills).forEach((k) => {
      if (skills[k] != null && skills[k] > 0) icons[iconKey[k]] = skills[k];
    });
    if (Object.keys(icons).length) card.icons = icons;
  }

  Object.keys(card).forEach((key) => {
    if (card[key] === undefined || card[key] === null || card[key] === '') delete card[key];
  });
  return card;
}

function main() {
  const argv = process.argv.slice(2);
  const opts = {
    source: null,
    lang: 'zh-cn',
    packs: null,
    types: 'asset,event,skill,investigator',
    translations: path.join(__dirname, '..', 'content', 'arkham', 'translations.zh-cn.json'),
    out: path.join(__dirname, '..', 'content', 'arkham', 'official-cards.json')
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--source') { opts.source = argv[++i]; continue; }
    if (arg === '--lang') { opts.lang = argv[++i]; continue; }
    if (arg === '--packs') { opts.packs = argv[++i]; continue; }
    if (arg === '--types') { opts.types = argv[++i]; continue; }
    if (arg === '--translations') { opts.translations = argv[++i]; continue; }
    if (arg === '--out') { opts.out = argv[++i]; continue; }
    if (arg === '--help' || arg === '-h') {
      console.log('用法: node tools/import-arkhamdb-json.js --source <arkhamdb-json-data目录> [--lang zh-cn] [--packs core,dwl] [--types asset,event,skill,investigator] [--translations 二次翻译JSON] [--out 文件]');
      return;
    }
    throw new Error('未知参数：' + arg);
  }
  if (!opts.source) throw new Error('缺少 --source，指向你 clone 的 arkhamdb-json-data 目录');
  const root = path.resolve(opts.source);
  const packDir = path.join(root, 'pack');
  if (!fs.existsSync(packDir)) throw new Error('找不到 pack 目录：' + packDir);

  const packFilter = opts.packs ? opts.packs.split(',').map((x) => x.trim()).filter(Boolean) : null;
  const typeFilter = opts.types && opts.types !== 'all' ? opts.types.split(',').map((x) => x.trim()).filter(Boolean) : null;
  const packFiles = [];
  walkJson(packDir, packFiles);
  const zhFiles = opts.lang === 'en' ? [] : [];
  if (opts.lang !== 'en') walkJson(path.join(root, 'translations', opts.lang, 'pack'), zhFiles);

  const zhByCode = {};
  zhFiles.forEach((file) => {
    readArray(file).forEach((row) => { if (row && row.code) zhByCode[row.code] = row; });
  });

  let overrides = {};
  let traitMap = {};
  let overrideHits = 0;
  if (opts.translations) {
    const trPath = path.resolve(opts.translations);
    if (fs.existsSync(trPath)) {
      const parsed = JSON.parse(fs.readFileSync(trPath, 'utf8'));
      overrides = parsed.cards || parsed;
      traitMap = parsed.traits || {};
    }
  }

  const cards = [];
  const seen = new Set();
  const skipped = { pack: 0, type: 0, duplicate: 0, invalid: 0 };
  packFiles.forEach((file) => {
    const pack = packOf(file, root);
    if (packFilter && packFilter.indexOf(pack) < 0) { skipped.pack++; return; }
    readArray(file).forEach((en) => {
      if (!en || !en.code || !en.name) { skipped.invalid++; return; }
      if (typeFilter && typeFilter.indexOf(TYPE_MAP[en.type_code] || en.type_code) < 0) { skipped.type++; return; }
      if (seen.has(en.code)) { skipped.duplicate++; return; }
      seen.add(en.code);
      const card = toCard(en, zhByCode[en.code]);
      if (overrides[en.code]) {
        Object.assign(card, overrides[en.code]);
        overrideHits++;
      }
      if (card.traits && Object.keys(traitMap).length && !/[\u4e00-\u9fa5]/.test(card.traits)) {
        const parts = card.traits.split(/\s*\.\s*/).filter(Boolean);
        card.traits = parts.map((t) => traitMap[t] || t).join('. ');
      }
      cards.push(card);
    });
  });

  cards.sort((a, b) => {
    if (a.packCode !== b.packCode) return String(a.packCode).localeCompare(String(b.packCode));
    return (a.position || 0) - (b.position || 0);
  });

  const check = T.validateCards(cards, {
    knownCards: [],
    hasCardEffect: () => true,
    hasAssetEffect: () => true
  });
  const output = { cards: check.cards };
  const outPath = path.resolve(opts.out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2), 'utf8');

  console.log('来源：' + root);
  console.log('语言：' + opts.lang + (opts.lang === 'en' ? '（仅英文）' : '（缺翻译时回退英文）'));
  if (opts.translations) console.log('二次翻译：' + overrideHits + ' 条（' + path.resolve(opts.translations) + '）');
  console.log('卡牌：' + cards.length + ' 条');
  console.log('跳过：包过滤 ' + skipped.pack + ' / 类型过滤 ' + skipped.type + ' / 重复 ' + skipped.duplicate + ' / 无效 ' + skipped.invalid);
  if (!check.ok) {
    console.log('校验错误：' + check.errors.length + ' 条');
    check.errors.slice(0, 20).forEach((e) => console.log('  ' + e.id + ' [' + e.field + ']：' + e.message));
    process.exit(1);
  }
  console.log('已写入：' + outPath);
  console.log('警告：' + check.warnings.length + ' 条（未注册效果、特殊费用、非 asset/event 类型等）');
}

main();
