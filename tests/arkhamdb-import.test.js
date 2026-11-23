/* ArkhamDB JSON 导入器测试 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra ? ' = ' + extra : '')); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' = ' + extra : '')); }
}
function eq(name, a, b) { ok(name, a === b, a + ' / ' + b); }

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'arkhamdb-import-'));
const enDir = path.join(root, 'pack', 'core');
const zhDir = path.join(root, 'translations', 'zh-cn', 'pack', 'core');
fs.mkdirSync(enDir, { recursive: true });
fs.mkdirSync(zhDir, { recursive: true });
const en = [{
  code: '01020', name: 'Machete', type_code: 'asset', faction_code: 'guardian',
  cost: 3, xp: 0, skill_combat: 1, slot: 'Hand', traits: 'Item. Weapon. Melee.',
  text: 'Fight.', pack_code: 'core', position: 20, quantity: 1, deck_limit: 2
}, {
  code: '01039', name: 'Deduction', type_code: 'skill', faction_code: 'seeker',
  skill_intellect: 1, traits: 'Practiced.', text: 'Discover a clue.', pack_code: 'core', position: 39
}, {
  code: '01001', name: 'Roland Banks', type_code: 'investigator', faction_code: 'guardian',
  health: 9, sanity: 5, skill_willpower: 3, skill_intellect: 3, skill_combat: 4, skill_agility: 2,
  text: 'Ability.', pack_code: 'core', position: 1
}, {
  code: '60365', name: 'Pay Your Dues', type_code: 'event', cost: -2,
  skill_willpower: 1, skill_intellect: 1, text: 'Parley.', pack_code: 'and', position: 65
}, {
  code: '85025', name: 'University Chemist', type_code: 'asset', cost: null,
  text: 'Parley.', pack_code: 'blob', position: 25
}];
fs.writeFileSync(path.join(enDir, 'core.json'), JSON.stringify(en), 'utf8');
const zh = [{
  code: '01020', name: '大砍刀', text: '攻击。', traits: '道具. 武器. 近战', flavor: '切起来一样快。'
}, {
  code: '01039', name: '推理', text: '发现一个线索。', traits: '训练有素。'
}, {
  code: '01001', name: '罗兰·班克斯', text: '能力。', subname: '联邦调查员'
}];
fs.writeFileSync(path.join(zhDir, 'core.json'), JSON.stringify(zh), 'utf8');

const tr = path.join(root, 'translations.json');
fs.writeFileSync(tr, JSON.stringify({
  traits: { Item: '道具', Weapon: '武器', Melee: '近战' },
  cards: { '85025': { name: '大学化学家', text: '谈判。' } }
}), 'utf8');

const out = path.join(root, 'official.json');
const cli = spawnSync(process.execPath, [
  path.join(__dirname, '..', 'tools', 'import-arkhamdb-json.js'),
  '--source', root, '--lang', 'zh-cn', '--translations', tr,
  '--types', 'asset,event,skill,investigator', '--out', out
], { encoding: 'utf8' });
eq('导入器退出码', cli.status, 0);
ok('导入器输出写入', fs.existsSync(out));

const data = JSON.parse(fs.readFileSync(out, 'utf8'));
eq('导入卡牌数量', data.cards.length, 5);
const machete = data.cards.find((c) => c.id === '01020');
eq('合并简中名称', machete.name, '大砍刀');
eq('合并简中文本', machete.text, '攻击。');
eq('资产战力加值', machete.combat, 1);
eq('资产槽位', machete.slot, 'Hand');
eq('二次翻译特性', machete.traits, '道具. 武器. 近战');
const deduction = data.cards.find((c) => c.id === '01039');
ok('技能牌图标键为 int', deduction.icons && deduction.icons.int === 1);
const roland = data.cards.find((c) => c.id === '01001');
eq('调查员生命', roland.health, 9);
eq('调查员副标题', roland.subname, '联邦调查员');
const dues = data.cards.find((c) => c.id === '60365');
eq('X 费用转成 costText', dues.costText, 'X');
eq('X 费用不再写数值 cost', dues.cost, undefined);
const chemist = data.cards.find((c) => c.id === '85025');
eq('空费用转成短横线', chemist.costText, '-');
ok('空费用不写数值 cost', chemist.cost === undefined);
eq('二次翻译覆盖名称', chemist.name, '大学化学家');
eq('二次翻译覆盖文本', chemist.text, '谈判。');

fs.rmSync(root, { recursive: true, force: true });
console.log('\n通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
