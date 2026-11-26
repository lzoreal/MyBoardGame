/* 猩红钥匙《苦痛之影 / Shades of Suffering》09660 手工实现。
   依据：Campaign Guide 第 254–273 页、ArkhamDB 09660–09680b 卡面。
   核心：吉隆坡四地点开局、三张魂灵随机、红伞夫人藏在阴影、
   收割之影充能、三幕三议程、魂灵超度。 */
(function() {
    'use strict';
    var E = window.ArkhamEngine;
    if (!E || !E.SCENARIOS) return;
    var SC = E.SCENARIOS, sc = SC.oa_09660;
    if (!sc) return;
    var H = E.helpers || {};
    var P = function(x) { return 'oa_09660_' + x; };
    var EAST = P('09667'), WEST = P('09668'), CLUB = P('09669'), PADANG = P('09670');
    var SHOP = P('09671'), THEATER = P('09672'), MINE = P('09673');
    var ALL = [EAST, WEST, CLUB, PADANG, SHOP, THEATER, MINE];
    var TZU = '09679a', TZU2 = '09679b', REAPER = '09680a';
    var GEIST_KEYS = ['09674a', '09675a', '09676a'], GEIST_ALTS = ['09674c', '09675c', '09676c'];

    function log(st, s) { if (H.log) H.log(st, s); }
    function living(st) { return (st.players || []).filter(function(p) { return !p.defeated && !p.resigned; }); }
    function countP(st) { return Math.max(1, living(st).length); }
    function pget(st, id) { return (st.players || []).filter(function(p) { return String(p.id) === String(id); })[0] || null; }
    function loc(st, id) { return (st.locations || {})[id] || null; }
    function shadows(st) { return st.flags.shShadows || []; }
    function minis(st) { return st.flags.shMinis || []; }
    function miniAt(st, lid) { return minis(st).filter(function(m) { return String(m.loc) === String(lid); }); }
    function shadowByKey(st, key) { return shadows(st).filter(function(s) { return String(s.shadowKey) === String(key); })[0] || null; }
    function tzuShadow(st) { return shadows(st).filter(function(s) { return String(s.key) === TZU || String(s.key) === TZU2; })[0] || null; }
    function reaper(st) { return (st.keys || []).filter(function(k) { return String(k.cardId) === REAPER; })[0] || null; }
    function charges(st) { var r = reaper(st); return r ? (Number(r.charges) || 0) : 0; }
    function addCharge(st, n) { var r = reaper(st); if (!r) return 0; r.charges = (Number(r.charges) || 0) + (Number(n) || 1); log(st, '收割之影获得充能，现有 ' + r.charges + '。'); return r.charges; }
    function geists(st) { return (st.enemies || []).filter(function(e) { return GEIST_KEYS.indexOf(String(e.key)) >= 0 || GEIST_ALTS.indexOf(String(e.key)) >= 0; }); }
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

    function addShadowAsset(st, sh) {
        st.storyAssets = st.storyAssets || [];
        if (st.storyAssets.some(function(a) { return a.shShadowKey === sh.shadowKey; })) return;
        st.storyAssets.push({ key: 'sh_shadow_' + sh.shadowKey, cardId: 'sh_shadow', name: '阴影 · ' + sh.name, story: true, global: true, shShadowKey: sh.shadowKey, text: '隐匿' + sh.concealed + '：在阴影中。' });
    }
    function removeShadowAsset(st, key) { st.storyAssets = (st.storyAssets || []).filter(function(a) { return a.shShadowKey !== key; }); }
    function addMini(st, kind, lid, enemyKey) {
        st.flags.shMinis = st.flags.shMinis || [];
        var m = { uid: 'sh' + (st.flags.shMiniSeq = (Number(st.flags.shMiniSeq) || 0) + 1), kind: kind, loc: lid, enemyKey: enemyKey || null };
        st.flags.shMinis.push(m); return m;
    }
    function removeMini(st, m) { st.flags.shMinis = minis(st).filter(function(x) { return x !== m; }); }
    function concealTzu(st, start) {
        var sh = { shadowKey: 'shs' + (st.flags.shShadowSeq = (Number(st.flags.shShadowSeq) || 0) + 1), key: TZU, cardId: TZU, name: '子三娘', fight: 2, evade: 2, health: 2, maxHealth: 2, damage: 0, horror: 0, traits: '人形. 同志会. 精英', concealed: 2 };
        st.flags.shShadows.push(sh); addShadowAsset(st, sh);
        addMini(st, 'enemy', ALL[0], sh.shadowKey);
        ALL.filter(function(id) { return String(id) !== String(start); }).forEach(function(id) { addMini(st, 'decoy', id, null); });
        st.keys = st.keys || [];
        st.keys.push({ key: REAPER, cardId: REAPER, label: '收割之影', name: '收割之影', attachedTo: 'shadow:' + sh.shadowKey, shadowKey: sh.shadowKey, side: '不稳定面', charges: 0 });
        return sh;
    }
    function revealTzu(st, lid, inv) {
        var sh = tzuShadow(st); if (!sh) return null;
        st.flags.shShadows = shadows(st).filter(function(x) { return x !== sh; });
        removeShadowAsset(st, sh.shadowKey);
        var e = H.spawnEnemy ? H.spawnEnemy(st, TZU, lid) : null;
        if (!e) return null;
        e.shTzu = true; e.engaged = true; e.engagedWith = [inv.id]; inv.engagedWith = inv.engagedWith || []; inv.engagedWith.push(e.id);
        var r = reaper(st); if (r) { r.enemyId = e.id; r.location = lid; }
        st.flags.shTzuRevealed = true;
        
        log(st, '子三娘从红伞后现身。');
        return e;
    }
    function removeMiniWithDecoy(st, inv, m) {
        removeMini(st, m);
        if (m.kind === 'decoy') { log(st, '揭露的是红伞下的诱饵。'); return true; }
        var sh = shadowByKey(st, m.enemyKey); if (!sh) return true;
        if (String(sh.key) === TZU) revealTzu(st, m.loc, inv);
        return true;
    }
    sc.minisAt = function(st, lid) { return miniAt(st, lid); };
    sc.hasConcealedMiniAt = function(st, lid) { return miniAt(st, lid).length > 0; };
    sc.concealedMiniOptions = function(st, lid) { return miniAt(st, lid).map(function(m, i) { return { uid: m.uid, label: m.kind === 'decoy' ? '红伞诱饵 ' + (i + 1) : '子三娘 ' + (i + 1) }; }); };
    sc.exposeConcealedMini = function(st, inv, lid, uid) {
        var m = uid ? miniAt(st, lid).filter(function(x) { return x.uid === uid; })[0] : miniAt(st, lid)[0];
        if (!m) return false; removeMiniWithDecoy(st, inv || st.inv, m); return true;
    };

    var BASE = sc.locations || {};
    Object.keys(BASE).forEach(function(id) { BASE[id] = JSON.parse(JSON.stringify(BASE[id])); });
    BASE[EAST] = Object.assign(BASE[EAST] || {}, { name: '吉隆坡火车站（东翼）', clues: 1, shroud: 3, traits: '吉隆坡' });
    BASE[WEST] = Object.assign(BASE[WEST] || {}, { name: '吉隆坡火车站（西翼）', clues: 1, shroud: 4, traits: '吉隆坡. 闹鬼' });
    BASE[CLUB] = Object.assign(BASE[CLUB] || {}, { name: '雪兰莪俱乐部', clues: 1, shroud: 2, traits: '吉隆坡' });
    BASE[PADANG] = Object.assign(BASE[PADANG] || {}, { name: '雪兰莪俱乐部草坪', clues: 2, shroud: 3, traits: '吉隆坡' });
    BASE[SHOP] = Object.assign(BASE[SHOP] || {}, { name: '美拉提的商店', clues: 0, shroud: 2, traits: '吉隆坡' });
    BASE[THEATER] = Object.assign(BASE[THEATER] || {}, { name: '哇扬皮影偶戏剧场', clues: 1, shroud: -2, traits: '吉隆坡. 闹鬼' });
    BASE[MINE] = Object.assign(BASE[MINE] || {}, { name: '锡矿', clues: 2, shroud: 3, traits: '吉隆坡. 闹鬼' });
    BASE[EAST].links = [WEST, CLUB, SHOP];
    BASE[WEST].links = [EAST, CLUB, MINE];
    BASE[CLUB].links = [EAST, WEST, PADANG, SHOP];
    BASE[PADANG].links = [CLUB, THEATER];
    BASE[SHOP].links = [EAST, CLUB, THEATER];
    BASE[THEATER].links = [PADANG, SHOP, MINE];
    BASE[MINE].links = [WEST, THEATER];

    sc.start = WEST; sc.fidelity = 'manual';
    sc.how = '手工化：吉隆坡四地点、三张魂灵、子三娘 Concealed 2、收割之影充能、三幕三议程。';
    sc.locations = BASE;
    sc.act = [
        { stage: 1, cardId: '09664', name: '红伞夫人', label: '第1幕 · 红伞夫人', clues: 1, autoAdvance: false, text: '找到并交战子三娘；共同花费 1[per_investigator] 线索推进。' },
        { stage: 2, cardId: '09665', name: '鬼灵之光', label: '第2幕 · 鬼灵之光', clues: 0, autoAdvance: false, text: '在轮结束时若场上没有非弱点魂灵敌人，推进。' },
        { stage: 3, cardId: '09666', name: '收割苦难', label: '第3幕 · 收割苦难', clues: 0, autoAdvance: false, text: '击败子三娘。' }
    ];
    sc.agenda = [
        { doom: 3, cardId: '09661', label: '议程1 · 苦难历史' },
        { doom: 4, cardId: '09662', label: '议程2 · 亡灵未眠' },
        { doom: 4, cardId: '09663', label: '议程3 · 畏惧收割者', terminal: true, lose: true }
    ];
    sc.resolutions = { R3: { text: '你们超度了吉隆坡的亡魂，子三娘的收割落空。' } };
    sc.encounters = [
        { key: '09677', name: '酷刑折磨', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } }, quantity: 2 },
        { key: '09678', name: '魂灵收割', test: { stat: 'will', difficulty: 4, fail: { horror: 1 } }, quantity: 3 },
        { key: '09674a', name: '诡怪的阴影', enemy: '09674a' },
        { key: '09675a', name: '被掩埋的矿工', enemy: '09675a' },
        { key: '09676a', name: '被害的工头', enemy: '09676a' }
    ];
    sc.winText = '你们在皮影戏的锣声中送走了最后一只魂灵。';
    sc.loseText = '子三娘的红伞一收，吉隆坡的灯火全部熄灭。';

    E.ENEMIES = E.ENEMIES || {};
    E.ENEMIES['09674a'] = Object.assign(E.ENEMIES['09674a'] || {}, { name: '诡怪的阴影', fight: 3, evade: 3, health: 4, damage: 1, horror: 1, traits: '魂灵. 闹鬼' });
    E.ENEMIES['09675a'] = Object.assign(E.ENEMIES['09675a'] || {}, { name: '被掩埋的矿工', fight: 2, evade: 4, health: 4, damage: 1, horror: 1, traits: '魂灵. 闹鬼' });
    E.ENEMIES['09676a'] = Object.assign(E.ENEMIES['09676a'] || {}, { name: '被害的工头', fight: 4, evade: 2, health: 5, damage: 1, horror: 1, traits: '魂灵. 闹鬼' });
    ['09674c', '09675c', '09676c'].forEach(function(k, i) { E.ENEMIES[k] = Object.assign(E.ENEMIES[k] || E.ENEMIES[GEIST_KEYS[i]] || {}, { name: E.ENEMIES[GEIST_KEYS[i]] ? E.ENEMIES[GEIST_KEYS[i]].name : '魂灵' }); });
    E.ENEMIES[TZU] = Object.assign(E.ENEMIES[TZU] || {}, { name: '子三娘', subname: '红伞夫人', fight: 2, evade: 2, health: 2, damage: 0, horror: 0, concealed: 2, traits: '人形. 同志会. 精英' });
    E.ENEMIES[TZU2] = Object.assign(E.ENEMIES[TZU2] || {}, { name: '子三娘', subname: '红伞夫人', fight: 2, evade: 2, health: 4, damage: 1, horror: 1, hunter: true, retaliate: true, traits: '人形. 同志会. 精英' });

    function buildEncounter(st) {
        st.encounter = st.encounter || { deck: [], discard: [] };
        st.encounter.deck = []; st.encounter.discard = [];
        sc.encounters.forEach(function(d) { for (var i = 0; i < (d.quantity || 1); i++) { var c = JSON.parse(JSON.stringify(d)); delete c.quantity; st.encounter.deck.push(c); } });
        shuffle(st.encounter.deck);
    }
    function spawnGeist(st, key, lid) {
        var e = H.spawnEnemy ? H.spawnEnemy(st, key, lid) : null;
        if (e) { e.shGeist = true; log(st, e.name + '在' + (loc(st, lid) ? loc(st, lid).name : lid) + '徘徊。'); }
        return e;
    }
    function checkAct(st) {
        if (!st.act || st.gameOver) return;
        if (st.act.stage === 1 && st.flags.shTzuRevealed && (st.enemies || []).some(function(e) { return e.shTzu; })) {
            var at = (st.enemies || []).filter(function(e) { return e.shTzu; })[0];
            var invs = living(st).filter(function(p) { return String(p.location) === String(at.location); });
            var clues = invs.reduce(function(n, p) { return n + (Number(p.clues) || 0); }, 0);
            if (clues >= countP(st)) { invs.forEach(function(p, i) { p.clues = Math.max(0, (Number(p.clues) || 0) - (i < countP(st) ? 1 : 0)); }); log(st, '交战子三娘并支付线索，第1幕完成。'); if (H.advanceAct) H.advanceAct(st); }
        } else if (st.act.stage === 2 && !geists(st).length) {
            log(st, '魂灵已被平息，第2幕完成。'); if (H.advanceAct) H.advanceAct(st);
        }
    }
    sc.statusFor = function(st) {
        var out = ['收割之影充能 ' + charges(st), '阴影敌人 ' + shadows(st).length, '魂灵 ' + geists(st).length];
        if (st.flags.shTzuRevealed) out.push('子三娘已现身');
        return out;
    };
    sc.tokenModifier = function(st, token) {
        if (token === 'skull') return -Math.min(6, Math.ceil(charges(st) / 2));
        if (token === 'cultist') return -4;
        if (token === 'tablet') return -1;
        if (token === 'elder_thing') return -4;
        return 0;
    };
    sc.hooks = {};
    sc.hooks.testFlowFinished = function(st, flow) {
        if (!flow || flow.success) return;
        if (flow.token === 'cultist') addCharge(st, 1);
    };
    sc.hooks.enemyEngaged = function(st, ctx) {
        if (ctx && ctx.enemy && String(ctx.enemy.key) === TZU) { st.flags.shTzuRevealed = true; checkAct(st); }
    };
    sc.hooks.enemyDefeated = function(st, ctx) {
        var e = ctx && ctx.enemy; if (!e) return;
        if (GEIST_KEYS.indexOf(String(e.key)) >= 0 || GEIST_ALTS.indexOf(String(e.key)) >= 0) {
            e.shGeist = true; log(st, e.name + '被超度。'); checkAct(st); return;
        }
        if (String(e.key) === TZU && st.act.stage < 3) {
            // 第一次被击败：治愈并回到阴影。
            e.health = e.maxHealth || 2; e.exhausted = true; e.engaged = false;
            st.flags.shShadows = st.flags.shShadows || [];
            var sh = { shadowKey: 'shs' + (st.flags.shShadowSeq = (Number(st.flags.shShadowSeq) || 0) + 1), key: TZU, name: e.name, concealed: 2, health: e.health };
            st.flags.shShadows.push(sh); addShadowAsset(st, sh);
            st.enemies = st.enemies.filter(function(q) { return q !== e; });
            st.agenda.doom = 0;
            ALL.forEach(function(id) { addMini(st, 'decoy', id, null); }); addMini(st, 'enemy', e.location || WEST, sh.shadowKey);
            log(st, '子三娘第一次被击败：治愈、清除毁灭并回到阴影。'); return;
        }
        if (String(e.key) === TZU && st.act.stage >= 3) { log(st, '子三娘被击败：R3。'); if (H.endGame) H.endGame(st, 'R3'); }
    };
    sc.hooks.agendaAdvanced = function(st, p) {
        if (p && p.stage === 3) {
            var g = geists(st)[0];
            if (g) { g.engaged = true; log(st, '畏惧收割者：一只魂灵从子三娘伞下扑出。'); }
        }
        if (p && p.terminal) {
            var target = living(st)[0];
            if (target && H.takeDamage) H.takeDamage(st, target, 2);
            if (H.endGame) H.endGame(st, 'none');
        }
    };
    sc.hooks.roundEnd = function(st) {
        checkAct(st);
        if (st.act.stage === 2 && !geists(st).length) { if (H.advanceAct) H.advanceAct(st); }
    };
    sc.hooks.enemySpawned = function(st, e) {
        if (e && GEIST_KEYS.indexOf(String(e.key)) >= 0) e.shGeist = true;
    };

    sc.hooks.setup = function(st) {
        st.flags = st.flags || {};
        st.flags.shMinis = []; st.flags.shShadows = []; st.flags.shMiniSeq = 0; st.flags.shShadowSeq = 0;
        st.flags.shTzuRevealed = false; st.flags.shGeistKeys = GEIST_KEYS.slice();
        st.locations = JSON.parse(JSON.stringify(BASE));
        [EAST, WEST, CLUB, PADANG].forEach(function(id) { if (loc(st, id)) loc(st, id).inPlay = true; });
        [SHOP, THEATER, MINE].forEach(function(id) { if (loc(st, id)) loc(st, id).inPlay = false; });
        var flint = !!(st.campaign && st.campaign.flags && st.campaign.flags.flintRejoined);
        st.start = flint ? CLUB : WEST;
        living(st).forEach(function(p) { p.location = st.start; });
        buildEncounter(st);
        var sh = concealTzu(st, st.start);
        var time = Number(st.campaignTime || st.flags.campaignTime || 0);
        var ch = time >= 27 ? 9 : time >= 19 ? 6 : time >= 12 ? 3 : 0;
        var r = reaper(st); if (r) r.charges = ch;
        if (time >= 27) st.agenda.doom = 1;
        st.actDefs = JSON.parse(JSON.stringify(sc.act));
        st.act.stage = 1; st.act.cardId = '09664'; st.act.label = '第1幕 · 红伞夫人'; st.act.clues = 1;
        st.agenda.stage = 1; st.agenda.doom = time >= 27 ? 1 : 0; st.agenda.max = 3; st.agenda.cardId = '09661'; st.agenda.label = '议程1 · 苦难历史'; st.agenda.stages = JSON.parse(JSON.stringify(sc.agenda));
        log(st, '苦痛之影：从' + (loc(st, st.start) ? loc(st, st.start).name : st.start) + '开始，收割之影 ' + ch + ' 充能。');
    };
})();


