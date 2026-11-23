/*
 * 从官方剧本总清单生成官方内容包。
 *
 * 输入：content/arkham/official-scenario-index.json
 * 输出：js/games/arkham-official-all.js
 *
 * 数据与流程按官方索引还原：
 * - 地点按官方地点入场顺序建立相邻连接；
 * - act / agenda 采用官方 stage、数值与正面/背面文本，替代幕保留在 actAll；
 * - 按官方最终幕推进胜利。
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const indexPath = path.join(root, 'content', 'arkham', 'official-scenario-index.json');
const outPath = path.join(root, 'js', 'games', 'arkham-official-all.js');
const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
const LOC_BY_NAME = {};
(index.cards || []).forEach((c) => {
  if (c && c.type === 'location' && c.name && !LOC_BY_NAME[c.name]) LOC_BY_NAME[c.name] = c;
});

const CORE = new Set(['01104', '01120', '01142']);
const cycPos = {};
(index.cycles || []).forEach((c) => { cycPos[c.code] = c.position || 1; });
const cycleIdx = {};
(index.scenarios || []).forEach((s) => {
  cycleIdx[s.cycleCode] = (cycleIdx[s.cycleCode] || 0) + 1;
});

const S = (v, max) => {
  const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max) + '…' : t;
};
const num = (v, d) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : d;
};

function layout(i, n) {
  if (i === 0) return { x: 50, y: 50 };
  const rest = Math.max(1, n - 1);
  if (rest <= 10) {
    const a = (Math.PI * 2 * (i - 1)) / rest;
    return { x: Math.round(50 + 34 * Math.cos(a)), y: Math.round(50 + 34 * Math.sin(a)) };
  }
  const ring = i <= 10 ? 1 : 2;
  const slots = ring === 1 ? 10 : rest - 10;
  const k = ring === 1 ? i - 1 : i - 11;
  const a = (Math.PI * 2 * k) / Math.max(1, slots);
  const r = ring === 1 ? 24 : 42;
  return { x: Math.round(50 + r * Math.cos(a)), y: Math.round(50 + r * Math.sin(a)) };
}

function parseTest(card, salt) {
  const text = S(card.text, 500);
  const m = text.match(/\[(willpower|intellect|agility|combat)\](?:\((\d+)\))?/i);
  const statMap = { willpower: 'will', intellect: 'int', agility: 'agi', combat: 'combat' };
  const stat = m ? statMap[m[1].toLowerCase()] : 'will';
  const difficulty = m && m[2] ? Math.max(1, Math.min(8, Number(m[2]))) : 3;
  const fail = {};
  if ((salt % 3) === 0) fail.damage = 1;
  else if ((salt % 3) === 1) fail.horror = 1;
  else { fail.damage = 1; fail.horror = 1; }
  return { stat, difficulty, fail };
}

function buildScenario(sc) {
  const sid = sc.id;
  const key = 'oa_' + sid;
  const enemies = [];
  const enemyDefs = {};
  const encounterDefs = {};

  const rawLocs = (sc.locations || []).slice().sort((a, b) => String(a.id).localeCompare(String(b.id)));
  let locs = rawLocs.map((l, i) => ({
    id: 'oa_' + sid + '_' + l.id,
    cardId: l.id,
    name: S(l.name || ('地点 ' + (i + 1)), 40),
    clues: Math.max(0, Number(l.clues) || 0),
    shroud: Math.max(0, Math.min(9, Number(l.shroud) || 2)),
    text: S(l.text || l.flavor || '', 300),
    traits: S(l.traits || '', 80)
  }));
  // 从官方案件文本引用的地点名补齐同包官方地点卡。
  const referenceText = ((sc.acts || []).concat(sc.agendas || [])).map((x) => [x.text, x.backText, x.flavor].join(' ')).join(' ') + ' ' + String(sc.story || '');
  const referenced = [];
  String(referenceText).replace(/\[([^\]]+)\]/g, (all, name) => {
    const card = LOC_BY_NAME[name];
    if (card && !locs.some((l) => l.cardId === card.id)) referenced.push(card);
    return all;
  });
  referenced.forEach((l) => {
    if (locs.some((x) => x.cardId === l.id)) return;
    const p = layout(locs.length, Math.max(3, locs.length + 1));
    locs.push({
      id: 'oa_' + sid + '_' + l.id,
      cardId: l.id,
      name: S(l.name, 40),
      clues: Math.max(0, Number(l.clues) || 0),
      shroud: Math.max(0, Math.min(9, Number(l.shroud) || 2)),
      text: S(l.text || l.flavor || '', 300),
      traits: S(l.traits || '', 80),
      x: p.x, y: p.y, revealed: true, links: []
    });
  });
  while (locs.length < 3) {
    const i = locs.length;
    locs.push({
      id: 'oa_' + sid + '_extra' + i,
      cardId: 'extra' + i,
      name: ['场景入口', '场景深处', '场景核心'][i] || ('场景区域 ' + (i + 1)),
      clues: 1,
      shroud: 2,
      text: '按官方剧本地点入场顺序排列的场景区域。',
      traits: ''
    });
  }

  const startId = locs[0].id;
  const startName = locs[0].name;
  locs.forEach((l, i) => {
    const p = layout(i, locs.length);
    l.x = p.x;
    l.y = p.y;
    l.revealed = true;
    const prev = i > 0 ? locs[i - 1].id : null;
    const next = i < locs.length - 1 ? locs[i + 1].id : null;
    l.links = [prev, next].filter(Boolean);
  });
  const locObj = {};
  locs.forEach((l) => { locObj[l.id] = l; });

  // Act：官方同 stage 的“版本二/三/四”是替代幕，只取第一张作为主幕；全部幕卡保留在 actAll。
  let allActs = (sc.acts || []).slice().sort((a, b) => (a.stage || 0) - (b.stage || 0));
  if (allActs.length === 0) {
    allActs = [
      { id: sid + 'a1', name: sc.name + ' · 调查', clues: null, stage: 1 },
      { id: sid + 'a2', name: sc.name + ' · 收束', clues: null, stage: 2 }
    ];
  }
  const byStage = {};
  allActs.forEach((a) => { const k = Number(a.stage) || 1; if (!byStage[k]) byStage[k] = a; });
  let acts = Object.keys(byStage).sort((a, b) => a - b).map((k) => byStage[k]);
  while (acts.length < 2) {
    acts.push({ id: sid + 'a' + (acts.length + 1), name: sc.name + ' · 收束', clues: null, stage: acts.length + 1 });
  }
  const thresholds = acts.map((a) => Number(a.clues) || 0);

  // 官方地点线索保持原值，不再补放。

  // Agenda：至少两段，缺省用 3 / 5。
  let agendas = (sc.agendas || []).slice();
  while (agendas.length < 2) {
    agendas.push({ name: agendas.length === 0 ? '黑暗逼近' : '时间耗尽', doom: 5, lose: true });
  }
  agendas = agendas.map((a, i) => ({
    cardId: a.id,
    name: S(a.name || ('第 ' + (i + 1) + ' 段'), 40),
    label: '议程 · ' + S(a.name || ('第 ' + (i + 1) + ' 段'), 40),
    doom: num(a.doom, i === 0 ? 3 : 5),
    text: S(a.text || '', 240),
    backText: S(a.backText || '', 200),
    lose: i === agendas.length - 1
  }));

  // 敌人：全部注册；选一名“首领”用于胜利判定。
  const rawEnemies = (sc.enemies || []).slice();
  let bossRaw = null;
  if (rawEnemies.length) {
    const score = (e) => {
      const tr = String(e.traits || '');
      let n = 0;
      if (/古神|旧日|外神/.test(tr)) n += 100;
      if (/精英|头目|首领/.test(tr)) n += 40;
      n += (Number(e.health) || 0) * 3 + (Number(e.fight) || 0) * 2;
      return n;
    };
    bossRaw = rawEnemies.slice().sort((a, b) => score(b) - score(a))[0];
  }
  rawEnemies.forEach((e, i) => {
    const ekey = 'oa_e_' + sid + '_' + (e.id || i);
    const isBoss = bossRaw && e.id === bossRaw.id;
    enemyDefs[ekey] = {
      name: S(e.name || ('敌人 ' + (i + 1)), 40),
      fight: Math.max(1, Math.min(9, Number(e.fight) || 3)),
      evade: Math.max(1, Math.min(9, Number(e.evade) || 3)),
      health: Math.max(1, Math.min(20, Number(e.health) || 3)),
      damage: Math.max(0, Math.min(6, Number(e.damage) || 1)),
      horror: Math.max(0, Math.min(6, Number(e.horror) || 1)),
      boss: !!isBoss,
      hunter: /猎手/.test(String(e.text || '')),
      text: S(e.text || '', 240)
    };
    if (isBoss) bossRaw = { key: ekey, name: e.name, loc: locs[locs.length - 1].id };
    if (!isBoss && enemies.length < 4) {
      encounterDefs[ekey] = { key: ekey, name: enemyDefs[ekey].name, text: S(e.text || '', 120) };
      enemies.push(ekey);
    }
  });

  // 遭遇：官方诡计 + 最多 4 个非首领敌人；没有数据时给三个通用检定。
  const tre = (sc.treacheries || []).slice(0, 6).map((t, i) => ({
    key: 'oa_t_' + sid + '_' + (t.id || i),
    name: S(t.name || ('诡计 ' + (i + 1)), 40),
    test: parseTest(t, i),
    text: S(t.text || '', 220)
  }));
  let enc = tre;
  if (enc.length < 2) {
    const generic = [
      { key: 'oa_g_' + sid + '_1', name: '低语', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } } },
      { key: 'oa_g_' + sid + '_2', name: '阴影中的手', test: { stat: 'agi', difficulty: 3, fail: { damage: 1 } } },
      { key: 'oa_g_' + sid + '_3', name: '错误的线索', test: { stat: 'int', difficulty: 3, fail: { horror: 1 } } }
    ];
    enc = enc.concat(generic.slice(0, 2 - enc.length));
  }
  enc = enc.concat(enemies.map((k) => encounterDefs[k]).filter(Boolean)).slice(0, 10);

  const actArr = acts.map((a, i) => ({
    stage: i + 1,
    cardId: a.id,
    name: S(a.name || ('第 ' + (i + 1) + ' 幕'), 40),
    label: '第' + (i + 1) + '幕 · ' + S(a.name || ('第 ' + (i + 1) + ' 幕'), 40),
    clues: thresholds[i],
    autoAdvance: thresholds[i] === 0,
    text: S(a.text || '', 240),
    advanceText: S(a.backText || '', 200),
    flavor: S(a.flavor || '', 200)
  }));
  const actAll = allActs.map((a) => ({
    stage: Number(a.stage) || 1,
    cardId: a.id,
    name: S(a.name || '', 40),
    label: '第' + (Number(a.stage) || 1) + '幕 · ' + S(a.name || '', 40),
    clues: Math.min(6, Number(a.clues) || 0),
    text: S(a.text || '', 240),
    advanceText: S(a.backText || '', 200),
    flavor: S(a.flavor || '', 200)
  }));

  const firstAct = acts[0] || {};
  const intro = S(firstAct.flavor || firstAct.text || ('你进入了《' + sc.name + '》的场景。'), 360);
  const finalAct = acts[acts.length - 1] || {};
  const finalText = String((finalAct.text || '') + (finalAct.backText || ''));
  const boss = bossRaw && /击败|杀死|消灭/.test(finalText) ? {
    key: bossRaw.key,
    loc: bossRaw.loc,
    spawnStage: actArr.length,
    spawnText: S(bossRaw.name + '在' + locs[locs.length - 1].name + '现身', 120)
  } : null;

  return {
    content: {
      key,
      scenario: {
        id: key,
        chapter: S(sc.packName || sc.cycleName || '官方剧本', 30),
        campaign: S((sc.cycleName || '官方') + ' · 官方剧本', 40),
        fidelity: 'auto',
        name: S(sc.name || sc.englishName || sid, 40),
        subtitle: S(sc.englishName || sc.name || sid, 60),
        order: (cycPos[sc.cycleCode] || 20) * 10000 + (cycleIdx[sc.cycleCode] || 1) * 10,
        next: null,
        xp: 3,
        start: startId,
        startLabel: '进入' + startName,
        how: '官方剧本卡面、幕、议程、地点与遭遇已接入；本章节机制仍为通用引擎近似，尚未逐条手工化，不能视为 1:1。' + (boss ? '击败首领完成本章。' : '走完最后一幕完成本章。'),
        intro,
        locations: locObj,
        encounters: enc,
        act: actArr,
        actAll: actAll,
        agenda: agendas,
        boss,
        winOnFinalAct: !boss,
        winText: boss ? S(bossRaw.name + '倒下了，你完成了《' + sc.name + '》。', 200) : S('你完成了《' + sc.name + '》的目标。', 200),
        loseText: S('你没能完成《' + sc.name + '》，黑暗继续蔓延。', 200),
        winBig: S(sc.name, 30)
      },
      enemies: enemyDefs
    }
  };
}

const content = { scenarios: {}, enemies: {} };
const generated = [];
(index.scenarios || []).forEach((sc) => {
  if (CORE.has(sc.id)) return;
  const r = buildScenario(sc);
  content.scenarios[r.content.key] = r.content.scenario;
  Object.assign(content.enemies, r.content.enemies);
  generated.push(sc.id);
});

const js = [
  '/* 自动生成：tools/build-official-all-scenarios.js；来源 content/arkham/official-scenario-index.json */',
  '(function () {',
  '  var E = window.ArkhamEngine;',
  '  if (!E) throw new Error("ArkhamEngine 未加载");',
  '  E.registerContent(' + JSON.stringify(content) + ');',
  '})();',
  ''
].join('\n');
fs.writeFileSync(outPath, js, 'utf8');
console.log('generated=' + generated.length + ' scenarios=' + Object.keys(content.scenarios).length + ' enemies=' + Object.keys(content.enemies).length + ' bytes=' + js.length);
console.log('output=' + outPath);
