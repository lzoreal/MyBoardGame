/* 猩红钥匙《如履薄冰 / On Thin Ice》09609 手工实现。
   依据：Campaign Guide 第 160–187 页、ArkhamDB 09609–09634b 卡面。
   核心：安克雷奇/费尔班克斯、三片阿拉斯加荒野与三片外围荒野、玄丧之镜、
   四形态虚空奇美拉、侦察报告、托恩双面。 */
(function() {
    'use strict';
    var E = window.ArkhamEngine;
    if (!E || !E.SCENARIOS) return;
    var SC = E.SCENARIOS, sc = SC.oa_09609;
    if (!sc) return;
    var H = E.helpers || {};
    var P = function(x) { return 'oa_09609_' + x; };
    var ANC = P('09617'), FAI = P('09618'), MST = P('09619'), LAK = P('09620'), ROAD = P('09621');
    var OUTPOST = P('09622'), LODGE = P('09623'), MINE = P('09624'), LAIR = P('09615b');
    var WILD = [MST, ROAD, LAK], OUTER = [OUTPOST, LODGE, MINE];
    var ALL = [ANC, FAI, MST, LAK, ROAD, OUTPOST, LODGE, MINE, LAIR];
    var TRUE_FORM = '09626', FORMS = ['09627', '09628', '09629', '09630'], GLASS = '09634a';

    function log(st, s) { if (H.log) H.log(st, s); }
    function living(st) { return (st.players || []).filter(function(p) { return !p.defeated && !p.resigned; }); }
    function countP(st) { return Math.max(1, living(st).length); }
    function pget(st, id) { return (st.players || []).filter(function(p) { return String(p.id) === String(id); })[0] || null; }
    function loc(st, id) { return (st.locations || {})[id] || null; }
    function shadows(st) { return st.flags.tiShadows || []; }
    function minis(st) { return st.flags.tiMinis || []; }
    function miniAt(st, lid) { return minis(st).filter(function(m) { return String(m.loc) === String(lid); }); }
    function shadowByKey(st, key) { return shadows(st).filter(function(s) { return String(s.shadowKey) === String(key); })[0] || null; }
    function isWild(st, lid) { var l = loc(st, lid); return !!(l && /荒野|Wilderness/i.test(String(l.traits || ''))); }
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

    function addShadowAsset(st, sh) {
        st.storyAssets = st.storyAssets || [];
        if (st.storyAssets.some(function(a) { return a.tiShadowKey === sh.shadowKey; })) return;
        st.storyAssets.push({ key: 'ti_shadow_' + sh.shadowKey, cardId: 'ti_shadow', name: '阴影 · ' + sh.name, story: true, global: true, tiShadowKey: sh.shadowKey, text: '隐匿' + sh.concealed + '：在阴影中。' });
    }
    function removeShadowAsset(st, key) { st.storyAssets = (st.storyAssets || []).filter(function(a) { return a.tiShadowKey !== key; }); }
    function addMini(st, kind, lid, enemyKey) {
        st.flags.tiMinis = st.flags.tiMinis || [];
        var m = { uid: 'ti' + (st.flags.tiMiniSeq = (Number(st.flags.tiMiniSeq) || 0) + 1), kind: kind, loc: lid, enemyKey: enemyKey || null };
        st.flags.tiMinis.push(m); return m;
    }
    function removeMini(st, m) { st.flags.tiMinis = minis(st).filter(function(x) { return x !== m; }); }
    function concealEnemy(st, e, x, anchor) {
        if (!e || e.tiShadow) return null;
        x = Math.max(1, Number(x) || 1);
        var sh = { shadowKey: 'tis' + (st.flags.tiShadowSeq = (Number(st.flags.tiShadowSeq) || 0) + 1), key: e.key, cardId: e.cardId, name: e.name, fight: e.fight, evade: e.evade, health: e.health, maxHealth: e.maxHealth, damage: e.damage, horror: e.horror, traits: e.traits, concealed: x };
        st.enemies = (st.enemies || []).filter(function(q) { return q !== e; });
        (st.players || []).forEach(function(p) { p.engagedWith = (p.engagedWith || []).filter(function(id) { return String(id) !== String(e.id); }); });
        st.flags.tiShadows.push(sh); addShadowAsset(st, sh);
        var cards = [{ kind: 'enemy', enemyKey: sh.shadowKey }];
        for (var i = 0; i < x; i++) cards.push({ kind: 'decoy' });
        var pool = ALL.filter(function(id) { return loc(st, id) && loc(st, id).inPlay !== false; });
        if (!pool.length) pool = [FAI];
        cards.forEach(function(c, i) { addMini(st, c.kind, pool[i % pool.length], c.enemyKey); });
        log(st, (e.name || '虚空奇美拉') + '进入阴影（隐匿' + x + '）。');
        return sh;
    }
    function revealShadow(st, sh, lid, inv) {
        st.flags.tiShadows = shadows(st).filter(function(x) { return x.shadowKey !== sh.shadowKey; });
        removeShadowAsset(st, sh.shadowKey);
        var e = H.spawnEnemy ? H.spawnEnemy(st, sh.key, lid) : null;
        if (!e) return null;
        e.tiFromShadow = true;
        if (inv) { e.engaged = true; e.engagedWith = [inv.id]; inv.engagedWith = inv.engagedWith || []; inv.engagedWith.push(e.id); }
        if (String(sh.key) === TRUE_FORM) { st.flags.tiTrueFormExposed = true; log(st, '虚空奇美拉（真实形态）现身。'); if (st.act.stage === 3 && H.advanceAct) H.advanceAct(st); }
        log(st, (e.name || '敌人') + '从阴影中在' + (loc(st, lid) ? loc(st, lid).name : lid) + '现身。');
        return e;
    }
    function removeMiniWithDecoy(st, inv, m) {
        removeMini(st, m);
        if (m.kind === 'decoy') {
            log(st, '揭露的是诱饵。');
            var idx = Number(st.flags.tiFormIndex) || 0;
            if (idx < FORMS.length) {
                st.flags.tiFormIndex = idx + 1;
                var e = H.spawnEnemy ? H.spawnEnemy(st, FORMS[idx], m.loc) : null;
                if (e) { e.tiForm = true; log(st, '诱饵之下现身另一形态：' + e.name + '。'); }
            }
            return true;
        }
        var sh = shadowByKey(st, m.enemyKey); if (!sh) return true;
        revealShadow(st, sh, m.loc, inv); return true;
    }
    sc.minisAt = function(st, lid) { return miniAt(st, lid); };
    sc.hasConcealedMiniAt = function(st, lid) { return miniAt(st, lid).length > 0; };
    sc.concealedMiniOptions = function(st, lid) { return miniAt(st, lid).map(function(m, i) { return { uid: m.uid, label: m.kind === 'decoy' ? '诱饵 ' + (i + 1) : '敌人 ' + (i + 1) }; }); };
    sc.exposeConcealedMini = function(st, inv, lid, uid) {
        var m = uid ? miniAt(st, lid).filter(function(x) { return x.uid === uid; })[0] : miniAt(st, lid)[0];
        if (!m) return false; removeMiniWithDecoy(st, inv || st.inv, m); return true;
    };

    var BASE_LOCS = sc.locations || {};
    Object.keys(BASE_LOCS).forEach(function(id) { BASE_LOCS[id] = JSON.parse(JSON.stringify(BASE_LOCS[id])); });
    BASE_LOCS[ANC] = Object.assign(BASE_LOCS[ANC] || {}, { clues: 1, shroud: 2, traits: '阿拉斯加. 城市' });
    BASE_LOCS[FAI] = Object.assign(BASE_LOCS[FAI] || {}, { clues: 0, shroud: 2, traits: '阿拉斯加. 城市' });
    BASE_LOCS[MST] = Object.assign(BASE_LOCS[MST] || {}, { clues: 1, shroud: 1, traits: '阿拉斯加. 荒野' });
    BASE_LOCS[LAK] = Object.assign(BASE_LOCS[LAK] || {}, { clues: 2, shroud: 3, traits: '阿拉斯加. 荒野' });
    BASE_LOCS[ROAD] = Object.assign(BASE_LOCS[ROAD] || {}, { clues: 2, shroud: 3, traits: '阿拉斯加. 荒野' });
    BASE_LOCS[OUTPOST] = Object.assign(BASE_LOCS[OUTPOST] || {}, { clues: 1, shroud: 4, traits: '外围荒野' });
    BASE_LOCS[LODGE] = Object.assign(BASE_LOCS[LODGE] || {}, { clues: 1, shroud: 4, traits: '外围荒野' });
    BASE_LOCS[MINE] = Object.assign(BASE_LOCS[MINE] || {}, { clues: 0, shroud: 6, traits: '外围荒野. 金矿' });
    BASE_LOCS[LAIR] = Object.assign(BASE_LOCS[LAIR] || {}, { clues: 2, shroud: 4, traits: '异界' });
    BASE_LOCS[ANC].links = [FAI];
    BASE_LOCS[FAI].links = [ANC, MST, ROAD, LAK];
    WILD.forEach(function(id) { BASE_LOCS[id].links = [FAI].concat(OUTER); });
    OUTER.forEach(function(id) { BASE_LOCS[id].links = WILD.slice(); });
    BASE_LOCS[LAIR].links = OUTER.slice();

    sc.start = ANC; sc.fidelity = 'manual';
    sc.how = '手工化：三片荒野随机布置、玄丧之镜追逐、四形态虚空奇美拉、侦察报告与外围荒野。';
    sc.locations = BASE_LOCS;
    sc.act = [
        { stage: 1, cardId: '09613', name: '寻找玄丧之镜', label: '第1幕 · 寻找玄丧之镜', clues: 3, autoAdvance: false, text: '调查员在废弃金矿共同花费 3 条线索。' },
        { stage: 2, cardId: '09614', name: '如果它会流血……', label: '第2幕 · 如果它会流血……', clues: 0, autoAdvance: false, text: '在荒野地点放置侦察报告；可在任意轮结束时推进。' },
        { stage: 3, cardId: '09615a', name: '夜魇游荡', label: '第3幕 · 夜魇游荡', clues: 0, autoAdvance: false, text: '真实形态的虚空奇美拉现身时推进。' },
        { stage: 4, cardId: '09616', name: '最后一刻', label: '第4幕 · 最后一刻', clues: 0, autoAdvance: false, text: '击败虚空奇美拉（真实形态）。' }
    ];
    sc.agenda = [
        { doom: 7, cardId: '09610', label: '议程1 · 失落与遗忘' },
        { doom: 6, cardId: '09611', label: '议程2 · 虚空之眼' },
        { doom: 5, cardId: '09612', label: '议程3 · 灭绝', terminal: true, lose: true }
    ];
    sc.encounters = [
        { key: '09632', name: '冰层破裂', test: { stat: 'agi', difficulty: 4, fail: { damage: 1 } }, quantity: 2 },
        { key: '09633', name: '积雪崩坍', test: { stat: 'agi', difficulty: 3, fail: { damage: 1 } }, quantity: 2 },
        { key: '09631', name: '饥饿灰熊', enemy: '09631' },
        { key: '09737', name: '范式抹除者', enemy: '09737', quantity: 2 },
        { key: '09734', name: '域外拟态', enemy: '09734', quantity: 2 },
        { key: '09716a', name: '同志会特务 A', enemy: '09716a' },
        { key: '09716b', name: '同志会特务 B', enemy: '09716b' },
        { key: '09716c', name: '同志会特务 C', enemy: '09716c' }
    ];
    sc.boss = null;
    sc.bossRef = { key: TRUE_FORM, loc: MINE, spawnText: '虚空奇美拉（真实形态）在金矿现身。' };
    sc.winText = '你们在冰原上击退了虚空奇美拉，带着玄丧之镜离开阿拉斯加。';
    sc.loseText = '风雪掩埋了你们的足迹，奇美拉仍在冰层下徘徊。';

    function defEnemy(key, name, f, e, h, d, hr, traits, extra) {
        E.ENEMIES = E.ENEMIES || {};
        E.ENEMIES[key] = Object.assign(E.ENEMIES[key] || {}, { name: name, fight: f, evade: e, health: h, damage: d, horror: hr, traits: traits }, extra || {});
    }
    defEnemy('09631', '饥饿灰熊', 4, 2, 3, 2, 0, '生物', { hunter: true, retaliate: true });
    defEnemy('09626', '虚空奇美拉（真实形态）', 4, 4, 4, 1, 1, '怪物. 域外. 精英', { massive: true, concealed: 4, victory: 1 });
    defEnemy('09627', '虚空奇美拉（裂喙）', 4, 2, 2, 3, 0, '怪物. 域外. 精英', { hunter: true, retaliate: true });
    defEnemy('09628', '虚空奇美拉（裂耳）', 3, 4, 3, 0, 3, '怪物. 域外. 精英', { alert: true, hunter: true });
    defEnemy('09629', '虚空奇美拉（噬血）', 3, 3, 4, 1, 2, '怪物. 域外. 精英', { hunter: true });
    defEnemy('09630', '虚空奇美拉（地狱犬）', 4, 4, 2, 2, 1, '怪物. 域外. 精英', { hunter: true });
    E.ENEMIES['09625a'] = Object.assign(E.ENEMIES['09625a'] || {}, { name: '托恩', fight: 4, evade: 4, health: 6, damage: 2, horror: 1, victory: 0, hunter: true, retaliate: true, traits: '人形. 同志会. 精英' });
    E.ENEMIES['09737'] = Object.assign(E.ENEMIES['09737'] || {}, { name: '范式抹除者', fight: 3, evade: 3, health: 3, damage: 1, horror: 1, hunter: true, aloof: true, traits: '怪物. 域外' });
    E.ENEMIES['09734'] = Object.assign(E.ENEMIES['09734'] || {}, { name: '域外拟态', fight: 3, evade: 4, health: 2, damage: 0, horror: 2, hunter: true, aloof: true, traits: '怪物. 域外' });

    function buildEncounter(st) {
        st.encounter = st.encounter || { deck: [], discard: [] };
        st.encounter.deck = []; st.encounter.discard = [];
        sc.encounters.forEach(function(d) { for (var i = 0; i < (d.quantity || 1); i++) { var c = JSON.parse(JSON.stringify(d)); delete c.quantity; st.encounter.deck.push(c); } });
        shuffle(st.encounter.deck);
    }
    function addGlass(st) {
        st.keys = st.keys || [];
        if (st.keys.some(function(k) { return k.cardId === GLASS; })) return;
        st.keys.push({ key: GLASS, cardId: GLASS, label: '玄丧之镜', name: '玄丧之镜', side: '稳定面', location: MINE });
    }
    function checkAct(st) {
        if (!st.act || st.gameOver) return;
        if (st.act.stage === 1) {
            var invAt = living(st).filter(function(p) { return String(p.location) === String(MINE); });
            var clues = invAt.reduce(function(n, p) { return n + (Number(p.clues) || 0); }, 0);
            if (clues >= 3) {
                addGlass(st); log(st, '你们在废弃金矿找到了玄丧之镜。'); if (H.advanceAct) H.advanceAct(st);
            }
        } else if (st.act.stage === 2) {
            if ((Number(st.flags.tiReports) || 0) >= 1) { if (H.advanceAct) H.advanceAct(st); }
        } else if (st.act.stage === 3 && st.flags.tiTrueFormExposed) {
            if (H.advanceAct) H.advanceAct(st);
        }
    }
    sc.hooks = {};
    sc.statusFor = function(st) {
        var out = ['侦察报告 ' + (Number(st.flags.tiReports) || 0), '阴影敌人 ' + shadows(st).length];
        if (st.flags.tiTrueFormExposed) out.push('真实形态已现身');
        if (st.keys && st.keys.length) out.push('玄丧之镜：' + (st.keys[0].location || '调查员'));
        return out;
    };
    sc.hooks.clueGained = function(st, ctx) {
        var inv = pget(st, ctx && ctx.invId);
        if (inv && (String(inv.location) === String(MST))) { if (Number(loc(st, MST).clues) <= 0) { OUTER.forEach(function(id) { if (loc(st, id)) loc(st, id).inPlay = true; }); log(st, '山间溪流的最后一条线索被发现：三片外围荒野进入游戏。'); } }
        checkAct(st);
    };
    sc.hooks.enterLocation = function(st, ctx) {
        var inv = pget(st, ctx && ctx.invId);
        if (!inv) return;
        if (String(inv.location) === String(OUTPOST) && !st.flags.tiOutpost) { st.flags.tiOutpost = true; log(st, '被遗忘的哨站：可以在此休整。'); }
        if (String(inv.location) === String(LODGE)) { var e = (st.enemies || []).filter(function(x) { return x.location === LODGE && /怪物/.test(String(x.traits || '')); })[0]; if (e && H.damageEnemy) H.damageEnemy(st, e, 1); }
        if (String(inv.location) === String(MINE)) addGlass(st);
    };
    sc.hooks.roundEnd = function(st) {
        if (st.act.stage === 2 && (Number(st.flags.tiReports) || 0) > 0) {
            st.pendingChoice = { id: 'tiAdvance', inv: living(st)[0] && living(st)[0].id, title: '如果它会流血……', text: '你已经在荒野布下侦察报告。现在推进第2幕吗？', data: {}, options: [{ key: 'yes', label: '推进第2幕' }, { key: 'no', label: '继续准备' }] };
        }
        if (st.act.stage === 4 && !st.flags.tiBossDefeated) {
            var boss = (st.enemies || []).filter(function(e) { return e.key === TRUE_FORM || e.tiTrueForm; })[0];
            if (!boss) { st.flags.tiBossDefeated = true; if (H.endGame) H.endGame(st, 'R1'); }
        }
    };
    sc.hooks.choiceResolved = function(st, p) {
        var c = st.pendingChoice; if (!c || c.id !== 'tiAdvance') return false;
        st.pendingChoice = null;
        if (c.choice === 'yes') { log(st, '进入第3幕：夜魇游荡。'); if (H.advanceAct) H.advanceAct(st); }
        return true;
    };
    sc.hooks.enemyDefeated = function(st, ctx) {
        var e = ctx && ctx.enemy; if (e && (e.key === TRUE_FORM || e.tiTrueForm)) {
            st.flags.tiBossDefeated = true;
            if (st.act.stage >= 4) { log(st, '真实形态被击败：R1。'); if (H.endGame) H.endGame(st, 'R1'); }
        }
    };
    sc.hooks.enemyPhaseEnd = function(st) {
        // 冰原追击：阴影中的奇美拉在敌人阶段结束向最近调查员移动。
        shadows(st).slice().forEach(function(sh) {
            if (String(sh.key).indexOf('09626') !== 0) return;
            var target = living(st)[0]; if (!target) return;
            var m = minis(st).filter(function(x) { return x.enemyKey === sh.shadowKey; })[0];
            if (m) { m.loc = target.location; log(st, '真实形态在冰原上追踪你们。'); }
        });
    };

    sc.hooks.setup = function(st) {
        st.flags = st.flags || {};
        st.flags.tiMinis = []; st.flags.tiShadows = []; st.flags.tiMiniSeq = 0; st.flags.tiShadowSeq = 0;
        st.flags.tiReports = 0; st.flags.tiTrueFormExposed = false; st.flags.tiFormIndex = 0; st.flags.tiBossDefeated = false;
        st.locations = JSON.parse(JSON.stringify(BASE_LOCS));
        [ANC, FAI, MST, LAK, ROAD].forEach(function(id) { if (loc(st, id)) loc(st, id).inPlay = true; });
        OUTER.concat([LAIR]).forEach(function(id) { if (loc(st, id)) loc(st, id).inPlay = false; });
        // 三片荒野随机布置到费尔班克斯周围
        var shuffled = shuffle(WILD.slice());
        if (loc(st, FAI)) loc(st, FAI).links = [ANC].concat(shuffled);
        shuffled.forEach(function(id, i) { if (loc(st, id)) { loc(st, id).x = 72; loc(st, id).y = 30 + i * 25; loc(st, id).links = [FAI]; } });
        st.start = ANC; living(st).forEach(function(p) { p.location = ANC; });
        buildEncounter(st);
        var sable = '09634a';
        var trueForm = H.spawnEnemy ? H.spawnEnemy(st, TRUE_FORM, MINE) : null;
        if (trueForm) concealEnemy(st, trueForm, 4, MINE);
        st.act.stage = 1; st.act.cardId = '09613'; st.act.label = '第1幕 · 寻找玄丧之镜'; st.act.clues = 3;
        st.actDefs = JSON.parse(JSON.stringify(sc.act));
        st.agenda.stage = 1; st.agenda.doom = Math.floor(Number(st.campaignTime || 0) / 5); st.agenda.max = 7; st.agenda.cardId = '09610'; st.agenda.label = '议程1 · 失落与遗忘'; st.agenda.stages = JSON.parse(JSON.stringify(sc.agenda));
        log(st, '如履薄冰：从安克雷奇出发，三片荒野随机布置。');
    };
})();
