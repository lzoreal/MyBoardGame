/* 猩红钥匙《疯星乱舞 / Dancing Mad》09591 手工实现。
   依据：Campaign Guide 第 134–151 页、ArkhamDB 09591–09608 卡面。
   核心：时间决定 v.I / v.II 开局；Café Luna 与六个哈瓦那地点；空洞；
   诱饵与隐匿迷你卡；德西剧情支援/敌人；三张议程。 */
(function() {
    'use strict';
    var E = window.ArkhamEngine;
    if (!E || !E.SCENARIOS) return;
    var SC = E.SCENARIOS, sc = SC.oa_09591;
    if (!sc) return;
    var H = E.helpers || {};
    var P = function(x) { return 'oa_09591_' + x; };
    var CAFE_A = P('09600a'), CAFE_B = P('09600b');
    var LOCS = ['09601', '09602', '09603', '09604', '09605'].map(P);
    var ALL_LOCS = [CAFE_A, CAFE_B].concat(LOCS);
    var DESI_ENEMY = '09606a', DESI_ENEMY2 = '09607a', DESI_ALLY = '09607b';
    // 同志会打手/刺客改用共享组模块（arkham-tsk-encounter-sets.js）的 dw* 注册键。
    var COTERIE = ['09716a', '09716b', '09716c', 'dwEnforcerA', 'dwEnforcerB', 'dwAssassinA', 'dwAssassinB'];

    function log(st, s) { if (H.log) H.log(st, s); }
    function living(st) { return (st.players || []).filter(function(p) { return !p.defeated && !p.resigned; }); }
    function countP(st) { return Math.max(1, living(st).length); }
    function pget(st, id) { return (st.players || []).filter(function(p) { return String(p.id) === String(id); })[0] || null; }
    function loc(st, id) { return (st.locations || {})[id] || null; }
    function shadows(st) { return st.flags.dmShadows || []; }
    function minis(st) { return st.flags.dmMinis || []; }
    function hollows(st) { return st.flags.dmHollows || []; }
    function miniAt(st, lid) { return minis(st).filter(function(m) { return String(m.loc) === String(lid); }); }
    function shadowByKey(st, key) { return shadows(st).filter(function(s) { return String(s.shadowKey) === String(key); })[0] || null; }
    function isCoterie(e) { return !!(e && (/Coterie|同志会/i.test(String(e.traits || '')) || COTERIE.indexOf(String(e.key)) >= 0 || /Desiderio/i.test(String(e.key)))); }
    function isDesi(e) { return !!(e && (String(e.key) === DESI_ENEMY || String(e.key) === DESI_ENEMY2)); }
    function isWeak(c) { return !!(c && (/weakness/i.test(String(c.type_code || c.type || '')) || /弱点/.test(String(c.traits || '')))); }
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

    /* ---------- 空洞 ---------- */
    function addHollow(st, owner, card) {
        if (!card) return null;
        st.flags.dmHollows = st.flags.dmHollows || [];
        var h = { owner: owner && owner.id != null ? String(owner.id) : null, cardId: card.cardId || card.code || card.id || null, name: card.name || card.label || '空洞' };
        st.flags.dmHollows.push(h);
        log(st, h.name + ' 被放在一边，成为空洞（共 ' + st.flags.dmHollows.length + ' 个）。');
        return h;
    }
    function addHollowFromHand(st, p) {
        if (!p || !p.hand || !p.hand.length) return null;
        var idx = -1;
        for (var i = 0; i < p.hand.length; i++) { if (!isWeak((E.CARDS || {})[p.hand[i]] || { name: p.hand[i] })) { idx = i; break; } }
        if (idx < 0) return null;
        var cid = p.hand.splice(idx, 1)[0];
        var card = (E.CARDS || {})[cid] || { cardId: cid, name: cid };
        return addHollow(st, p, card);
    }
    function drawHollow(st, p) {
        var h = hollows(st).filter(function(x) { return String(x.owner) === String(p.id); })[0];
        if (!h) return false;
        st.flags.dmHollows = hollows(st).filter(function(x) { return x !== h; });
        p.hand = p.hand || []; p.hand.push(h.cardId);
        log(st, p.name + ' 取回空洞 ' + h.name + '。');
        return true;
    }
    function clearHollows(st, n) {
        var removed = hollows(st).slice(0, n);
        st.flags.dmHollows = hollows(st).slice(n);
        log(st, '从游戏中移除 ' + removed.length + ' 个空洞。');
        return removed;
    }

    /* ---------- 隐匿迷你卡 ---------- */
    function addShadowAsset(st, sh) {
        st.storyAssets = st.storyAssets || [];
        if (st.storyAssets.some(function(a) { return a.dmShadowKey === sh.shadowKey; })) return;
        st.storyAssets.push({ key: 'dm_shadow_' + sh.shadowKey, cardId: 'dm_shadow', name: '阴影 · ' + sh.name, story: true, global: true, dmShadowKey: sh.shadowKey, text: '隐匿' + sh.concealed + '：在阴影中。' });
    }
    function removeShadowAsset(st, key) { st.storyAssets = (st.storyAssets || []).filter(function(a) { return a.dmShadowKey !== key; }); }
    function addMini(st, kind, lid, enemyKey) {
        st.flags.dmMinis = st.flags.dmMinis || [];
        var m = { uid: 'dm' + (st.flags.dmMiniSeq = (Number(st.flags.dmMiniSeq) || 0) + 1), kind: kind, loc: lid, enemyKey: enemyKey || null };
        st.flags.dmMinis.push(m); return m;
    }
    function removeMini(st, m) { st.flags.dmMinis = minis(st).filter(function(x) { return x !== m; }); }
    function concealEnemy(st, e, x, anchor) {
        if (!e || e.dmShadow || isWeak(e)) return null;
        x = Math.max(1, Number(x) || 1);
        var sh = { shadowKey: 'dms' + (st.flags.dmShadowSeq = (Number(st.flags.dmShadowSeq) || 0) + 1), key: e.key, cardId: e.cardId, name: e.name, fight: e.fight, evade: e.evade, health: e.health, maxHealth: e.maxHealth, damage: e.damage, horror: e.horror, traits: e.traits, concealed: x, doom: Number(e.doom) || 0 };
        st.enemies = (st.enemies || []).filter(function(q) { return q !== e; });
        (st.players || []).forEach(function(p) { p.engagedWith = (p.engagedWith || []).filter(function(id) { return String(id) !== String(e.id); }); });
        st.flags.dmShadows.push(sh); addShadowAsset(st, sh);
        // 官方 Concealed X：在生成地点放 X 张迷你卡，其中 1 张是真敌人、其余是诱饵，顺序洗乱。
        var lid = anchor || e.location || CAFE_A;
        var cards = [];
        for (var i = 0; i < x; i++) cards.push({ kind: i === 0 ? 'enemy' : 'decoy', enemyKey: i === 0 ? sh.shadowKey : null });
        for (var j = cards.length - 1; j > 0; j--) {
            var k = Math.floor(Math.random() * (j + 1));
            var t = cards[j]; cards[j] = cards[k]; cards[k] = t;
        }
        cards.forEach(function(c) { addMini(st, c.kind, lid, c.enemyKey); });
        log(st, (e.name || '同志会敌人') + '进入阴影（隐匿' + x + '）。');
        return sh;
    }
    function revealShadow(st, sh, lid, inv) {
        st.flags.dmShadows = shadows(st).filter(function(x) { return x.shadowKey !== sh.shadowKey; });
        removeShadowAsset(st, sh.shadowKey);
        var e = null;
        st.flags.dmRevealing = true;
        try { e = H.spawnEnemy ? H.spawnEnemy(st, sh.key, lid) : null; } finally { st.flags.dmRevealing = false; }
        if (!e) return null;
        e.dmFromShadow = true;
        if (inv) { e.engaged = true; e.engagedWith = [inv.id]; inv.engagedWith = inv.engagedWith || []; inv.engagedWith.push(e.id); }
        log(st, (e.name || '敌人') + '从阴影中在' + (loc(st, lid) ? loc(st, lid).name : lid) + '现身。');
        return e;
    }
    // 官方规则：敌人暴露后，若阴影中已没有其他敌人，把场上其余隐匿迷你卡全部移出游戏。
    function clearMinisIfNoShadow(st) {
        if (shadows(st).length) return false;
        var left = minis(st).length;
        st.flags.dmMinis = [];
        if (left) log(st, '阴影中已无敌人，其余 ' + left + ' 张隐匿迷你卡移出游戏。');
        return true;
    }
    function removeMiniWithDecoy(st, inv, m) {
        removeMini(st, m);
        if (m.kind === 'decoy') {
            log(st, '揭露的是诱饵。');
            // 09601 马赛奥大道：[reaction] 在本地点揭露诱饵后，再揭露一张本地点迷你卡（每轮一次）。
            if (String(m.loc) === P('09601') && st.flags.dmMaleconRound !== st.round) {
                var extra = miniAt(st, m.loc)[0];
                if (extra) {
                    st.flags.dmMaleconRound = st.round;
                    log(st, '马赛奥大道：反应，再揭露一张隐匿迷你卡。');
                    removeMiniWithDecoy(st, inv, extra);
                }
            }
            return true;
        }
        var sh = shadowByKey(st, m.enemyKey);
        if (!sh) return true;
        revealShadow(st, sh, m.loc, inv);
        // 09726a/b 强制：揭露的不是"同志会打手"时，仍在阴影中的打手攻击你。
        var revealedIsEnforcer = /dwEnforcer|09726/.test(String(sh.key));
        if (!revealedIsEnforcer && inv) {
            shadows(st).filter(function(x) { return /dwEnforcer|09726/.test(String(x.key)); }).forEach(function(x) {
                if (H.takeDamage) H.takeDamage(st, inv, Number(x.damage) || 0);
                if (H.takeHorror) H.takeHorror(st, inv, Number(x.horror) || 0);
                log(st, '同志会打手在阴影中：对' + inv.name + '发动攻击。');
            });
        }
        clearMinisIfNoShadow(st);
        return true;
    }
    sc.minisAt = function(st, lid) { return miniAt(st, lid); };
    sc.hasConcealedMiniAt = function(st, lid) { return miniAt(st, lid).length > 0; };
    sc.concealedMiniOptions = function(st, lid) { return miniAt(st, lid).map(function(m, i) { return { uid: m.uid, label: '揭露第 ' + (i + 1) + ' 张隐匿迷你卡' }; }); };
    sc.exposeConcealedMini = function(st, inv, lid, uid) {
        var here = miniAt(st, lid);
        var m = uid ? here.filter(function(x) { return x.uid === uid; })[0] : null;
        if (!m) m = here[Math.floor(Math.random() * here.length)];
        if (!m) return false;
        removeMiniWithDecoy(st, inv || st.inv, m);
        return true;
    };

    /* ---------- 数据 ---------- */
    var base = sc;
    var LOC_DEF = JSON.parse(JSON.stringify(base.locations || {}));
    LOC_DEF[CAFE_A] = Object.assign(LOC_DEF[CAFE_A] || { id: CAFE_A, cardId: '09600a', name: '月下餐厅' }, { clues: 2, shroud: 3, traits: '哈瓦那', inPlay: true });
    LOC_DEF[CAFE_B] = Object.assign(LOC_DEF[CAFE_B] || { id: CAFE_B, cardId: '09600b', name: '月下餐厅' }, { clues: 1, shroud: 5, traits: '哈瓦那', inPlay: true });
    [['09601', '马赛奥大道', 1, 5], ['09602', '热带花园', 1, 3], ['09603', '哈瓦那大剧院', 1, 4], ['09604', '海景游艇俱乐部', 1, 1], ['09605', '广场酒店', 1, 2]].forEach(function(d, i) {
        var id = P(d[0]);
        LOC_DEF[id] = Object.assign(LOC_DEF[id] || { id: id, cardId: d[0], name: d[1] }, { clues: d[2], shroud: d[3], traits: '哈瓦那', inPlay: true });
        LOC_DEF[id].links = LOC_DEF[id].links && LOC_DEF[id].links.length ? LOC_DEF[id].links : [CAFE_A];
        LOC_DEF[id].x = [70, 45, 20, 25, 65][i]; LOC_DEF[id].y = [80, 80, 52, 22, 20][i];
    });
    LOC_DEF[CAFE_A].links = [CAFE_B, P('09601')];
    LOC_DEF[CAFE_B].links = [CAFE_A, P('09601'), P('09605')];
    LOC_DEF[P('09601')].links = [CAFE_B, P('09602')];
    LOC_DEF[P('09602')].links = [P('09601'), P('09603')];
    LOC_DEF[P('09603')].links = [P('09602'), P('09604')];
    LOC_DEF[P('09604')].links = [P('09603'), P('09605')];
    LOC_DEF[P('09605')].links = [P('09604'), CAFE_B];

    sc.start = CAFE_A;
    sc.startLabel = '月下餐厅（据点）';
    sc.locations = LOC_DEF;
    sc.cluesPerInvestigator = true;
    sc.setup = [{ op: 'log', text: '09591：月下餐厅与哈瓦那地点、隐匿迷你卡、空洞与版本分支由 scenario hooks.setup 布置。' }];
    sc.fidelity = 'manual';
    sc.how = '手工化：时间决定 v.I/v.II 开局；诱饵/隐匿迷你卡、空洞、德西双面、三张议程。';
    var ACT_V1 = [
        { stage: 1, cardId: '09595', name: '一失足（版本一）', label: '第1幕 · 一失足（版本一）', clues: 3, autoAdvance: false, text: '在月下餐厅取得 3 条线索，揭开德西被替换的真相。' },
        { stage: 2, cardId: '09596', name: '一失色（版本一）', label: '第2幕 · 一失色（版本一）', clues: 1, autoAdvance: false, text: '如果阴影中没有敌人，调查员可以花费 1 条线索推进。' },
        { stage: 3, cardId: '09599', name: '一失真相', label: '第3幕 · 一失真相', clues: 0, autoAdvance: false, text: '击败任意一张德西德柔·戴佳多·欧瓦瑞兹。' }
    ];
    var ACT_V2 = [
        { stage: 1, cardId: '09597', name: '一失足（版本二）', label: '第1幕 · 一失足（版本二）', clues: 2, autoAdvance: false, text: '在月下餐厅取得 2 条线索；敌人阶段结束时阴影敌人伤害月下餐厅。' },
        { stage: 2, cardId: '09598', name: '一失色（版本二）', label: '第2幕 · 一失色（版本二）', clues: 0, autoAdvance: false, text: '敌人身上共有 4[per_investigator] 条线索时推进。' },
        { stage: 3, cardId: '09599', name: '一失真相', label: '第3幕 · 一失真相', clues: 0, autoAdvance: false, text: '击败任意一张德西。' }
    ];
    sc.act = ACT_V1.concat([ACT_V2[0], ACT_V2[1]]);
    sc.actV1 = ACT_V1;
    sc.actV2 = ACT_V2;
    var resignAct = { label: '撤退', cost: 1, can: function() { return null; }, use: function(st) { if (H.endGame) H.endGame(st, 'resign', '你们撤出哈瓦那，德西的命运被留在雨里。'); return { ok: true, text: '撤退' }; } };
    ACT_V1.concat(ACT_V2).forEach(function(a) { a.action = resignAct; });
    ACT_V1[2].action = { label: '谈判 / 查看德西的另一面', cost: 1, can: function(st) { return st.act.stage >= 3 ? null : '尚未进入第三幕'; }, use: function(st) { log(st, '你问了一个只有德西才能回答的问题（不查看另一面）。'); return { ok: true, text: '谈判' }; } };
    ACT_V2[2].action = ACT_V1[2].action;
    sc.agenda = [
        { doom: 6, cardId: '09592', label: '议程1 · 沉默之声', text: '空洞达到 5[per_investigator]：移除 3[per_investigator]，放 1 毁灭。' },
        { doom: 6, cardId: '09593', label: '议程2 · 笼中鸟', text: '空洞达到 4[per_investigator]：移除 2[per_investigator]，放 1 毁灭。' },
        { doom: 5, cardId: '09594', label: '议程3 · 眼见为虚', text: '空洞达到 3[per_investigator]：移除 1[per_investigator]，放 1 毁灭。', terminal: true, lose: true }
    ];
    sc.scenarios = undefined;
    E.registerEncounterEffect('dmBodySnatched', function(st, card, rng, inv) {
        if (!inv) return;
        H.runTestThen(st, 'will', 4, Math.random, { inv: inv }, function(ok) {
            if (ok) return { ok: true };
            var assets = inv.assets || [];
            if (assets.length) {
                var inst = assets.shift();
                var cid = inst.cardId || inst.id || inst;
                var def = (E.CARDS || {})[cid] || { cardId: cid, name: (inst && inst.name) || cid };
                addHollow(st, inv, def);
                log(st, inv.name + '的' + (def.name || '支援') + '被放逐为空洞。');
            } else if (H.takeHorror) {
                H.takeHorror(st, inv, 2, { direct: true });
            }
            return { ok: true };
        });
    });

    sc.encounters = [
        { key: '09608', cardId: '09608', name: '惨遭夺舍', effect: 'dmBodySnatched', text: '显现：意志(4)失败，放逐一张你控制的盟友/道具为空洞；不能则受2恐惧。' },
        { key: '09737', name: '范式抹除者', enemy: '09737', quantity: 2 },
        { key: '09738', name: '物质倒置', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } }, quantity: 2 },
        // 同志会打手/刺客/迅速撤退统一取共享组模块（arkham-tsk-encounter-sets.js）。
    ].concat(window.ArkhamTSKSets ? window.ArkhamTSKSets.pool(['cleanup_crew']) : []).concat([
        { key: '09716a', name: '同志会特务 A', enemy: '09716a' },
        { key: '09716b', name: '同志会特务 B', enemy: '09716b' },
        { key: '09716c', name: '同志会特务 C', enemy: '09716c' },
        { key: '09717', name: '猩红阴谋', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } }, quantity: 2 },
        { key: '09734', name: '域外拟态', enemy: '09734', quantity: 2 },
        { key: '09735', name: '记忆变体', test: { stat: 'will', difficulty: 4, fail: { horror: 1 } }, quantity: 2 },
        { key: '09736', name: '失落的秘密', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } }, quantity: 3 },
        { key: '09722', name: '暗夜刀锋', test: { stat: 'agi', difficulty: 3, fail: { damage: 1 } }, quantity: 2 },
        { key: '09723', name: '卧底', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } }, quantity: 2 }
    ]);
    sc.boss = null;
    sc.resolutions = { R1: { text: '你们识破了两张德西中的赝品，德西欠你们一个人情。' }, R2: { text: '哈瓦那的记忆被抹去，你们逃上离开古巴的船。' } };
    sc.winText = '你们在月下餐厅的镜面与枪火之间找出了真正的德西。';
    sc.loseText = '哈瓦那的雨吞没了名字，也吞没了你们来时的路。';

    if (!E.ENEMIES) E.ENEMIES = {};
    [['09606a', '德西德柔·戴佳多·欧瓦瑞兹', 4, 3, 2, 2, 1, 1], ['09607a', '德西德柔·戴佳多·欧瓦瑞兹', 4, 3, 2, 2, 1, 1]].forEach(function(d) {
        E.ENEMIES[d[0]] = Object.assign(E.ENEMIES[d[0]] || {}, { name: d[1], fight: d[2], evade: d[3], health: d[4], damage: d[5], horror: d[6], victory: d[7], hunter: true, alert: true, retaliate: true, concealed: 1, healthBonusPerInvestigator: 2, customAction: 'desi', traits: '人形. 同志会. 精英' });
    });
    sc.enemies = {
        oa_e_09591_09606a: Object.assign({ cardId: '09606a', key: '09606a' }, E.ENEMIES['09606a']),
        oa_e_09591_09607a: Object.assign({ cardId: '09607a', key: '09607a' }, E.ENEMIES['09607a'])
    };
    [['09716a', '同志会特务 A', 1, 1, 1, 1, 0, 2], ['09716b', '同志会特务 B', 1, 1, 1, 1, 0, 2], ['09716c', '同志会特务 C', 1, 1, 1, 1, 0, 2], ['09734', '域外拟态', 3, 4, 2, 0, 2, 0], ['09737', '范式抹除者', 3, 3, 3, 1, 1, 0]].forEach(function(d) {
        E.ENEMIES[d[0]] = Object.assign(E.ENEMIES[d[0]] || {}, { name: d[1], fight: d[2], evade: d[3], health: d[4], damage: d[5], horror: d[6], concealed: d[7], hunter: true, traits: '人形. 同志会' });
    });

    function buildEncounter(st) {
        st.encounter = st.encounter || { deck: [], discard: [] };
        st.encounter.deck = []; st.encounter.discard = [];
        sc.encounters.forEach(function(d) {
            for (var i = 0; i < (d.quantity || 1); i++) { var c = JSON.parse(JSON.stringify(d)); delete c.quantity; st.encounter.deck.push(c); }
        });
        shuffle(st.encounter.deck);
    }
    function addStory(st) {
        st.storyAssets = st.storyAssets || [];
        if (st.storyAssets.some(function(a) { return a.cardId === DESI_ALLY; })) return;
        st.storyAssets.push({ key: DESI_ALLY, cardId: DESI_ALLY, name: '德西德柔·戴佳多·欧瓦瑞兹', subname: '尽管一切，仍欠你人情', story: true, ally: true, health: 4, sanity: 1, text: '怪物敌人攻击德西时，横置他取消1点伤害并对攻击者造成1点伤害。' });
    }
    function setVersion(st) {
        var t = Number(st.campaignTime || (st.campaign && st.campaign.time) || st.flags.campaignTime || st.flags.dmTime || 0);
        st.flags.dmVersion = st.flags.dmVersion || (t >= 20 ? 'II' : 'I');
    }
    function checkAct(st) {
        if (!st.act || st.gameOver) return;
        var total = living(st).reduce(function(n, p) { return n + (Number(p.clues) || 0); }, 0);
        if (st.act.stage === 1) {
            var need = st.flags.dmVersion === 'II' ? 2 : 3;
            if (total >= need) {
                var due = need;
                living(st).forEach(function(p) { var take = Math.min(due, Number(p.clues) || 0); p.clues -= take; due -= take; });
                log(st, '第1幕完成：花费 ' + need + ' 条线索。'); if (H.advanceAct) H.advanceAct(st);
            }
        } else if (st.act.stage === 2) {
            var enemyClues = (st.enemies || []).reduce(function(n, e) { return n + (Number(e.clues) || 0) + (Number(e.dmClues) || 0); }, 0);
            if (shadows(st).length === 0 && st.flags.dmVersion === 'I' && total >= 1) {
                var lead = living(st)[0];
                if (lead) lead.clues -= 1;
                log(st, '第2幕完成：阴影中没有敌人，花费 1 条线索。'); if (H.advanceAct) H.advanceAct(st);
            } else if (shadows(st).length === 0 && st.flags.dmVersion === 'II' && enemyClues >= 4 * countP(st)) {
                log(st, '第2幕完成：敌人身上已有 ' + enemyClues + ' 条线索。'); if (H.advanceAct) H.advanceAct(st);
            }
        }
    }
    function checkAgendaHollows(st) {
        if (!st.agenda || st.agenda.stage > 3) return;
        var need = [5, 4, 3][st.agenda.stage - 1] * countP(st);
        if (hollows(st).length < need) return;
        clearHollows(st, [3, 2, 1][st.agenda.stage - 1] * countP(st));
        if (H.addDoom) H.addDoom(st, 1);
    }

    function peekMini(st, m) {
        if (!m) return false;
        m.peeked = true;
        log(st, '你查看了' + (m.kind === 'decoy' ? '一张诱饵' : '一张敌人迷你卡') + '的已揭示面。');
        return true;
    }
    sc.locationAbilitiesFor = function(st, l, inv) {
        var out = [];
        if (!l || !inv) return out;
        // 09601 马赛奥大道的规则是「揭露诱饵后」的被动反应，已内置于 removeMiniWithDecoy，不提供可点行动。
        if (l.cardId === '09602') {
            out.push({
                label: '热带花园：反应：成功调查超过3点后，取回一个空洞', cost: 0,
                can: function() { return hollows(st).length ? null : '没有空洞'; },
                use: function(state, who) { drawHollow(state, who); return { ok: true, text: '取回空洞' }; }
            });
        }
        if (l.cardId === '09603') {
            out.push({
                label: '哈瓦那大剧院：快速：花费2资源，隐藏值-2直到回合结束（每回合一次）', cost: 0,
                can: function() {
                    if (st.flags.dmGranRound === st.round) return '本回合已经使用';
                    return (Number(inv.resources) || 0) >= 2 ? null : '资源不足 2';
                },
                use: function(state, who) {
                    if ((Number(who.resources) || 0) < 2) return { ok: false, text: '资源不足' };
                    who.resources -= 2; state.flags.dmGranRound = state.round;
                    log(state, '哈瓦那大剧院的隐藏值降低 2，直到本回合结束。');
                    return { ok: true, text: '降低隐藏值' };
                }
            });
        }
        if (l.cardId === '09604') {
            out.push({
                label: '海景游艇俱乐部：行动：调查（不发现线索，改为查看隐匿迷你卡）', cost: 1,
                can: function() { return miniAt(st, l.id).length ? null : '本地没有隐匿迷你卡'; },
                use: function(state, who) {
                    var shroud = H.effectiveLocationShroud ? H.effectiveLocationShroud(state, who, l) : l.shroud;
                    return H.runTestThen(state, 'int', shroud, Math.random, { inv: who }, function(ok, by) {
                        if (ok) {
                            var n = 1 + Math.floor(Math.max(0, Math.abs(by || 0)) / 2);
                            miniAt(state, l.id).slice(0, n).forEach(function(m) { peekMini(state, m); });
                        }
                        return { ok: true };
                    });
                }
            });
        }
        if (l.cardId === '09605') {
            out.push({
                label: '广场酒店：快速：受到1恐惧，查看本地或连接地点一张隐匿迷你卡（每轮一次）', cost: 0,
                can: function() { return st.flags.dmPlazaRound === st.round ? '本轮已经使用' : (miniAt(st, l.id).length || (l.links || []).some(function(x) { return miniAt(st, x).length; }) ? null : '附近没有迷你卡'); },
                use: function(state, who) {
                    state.flags.dmPlazaRound = state.round;
                    if (H.takeHorror) H.takeHorror(state, who, 1, { direct: true });
                    var m = miniAt(state, l.id)[0];
                    if (!m) { (l.links || []).some(function(x) { m = miniAt(state, x)[0]; return !!m; }); }
                    peekMini(state, m);
                    return { ok: true, text: '查看迷你卡' };
                }
            });
        }
        return out;
    };
    sc.locationAbilityFor = sc.locationAbilitiesFor;

    sc.hooks = {};
    sc.hooks.enterLocation = function(st, ctx) {
        var to = ctx && (ctx.to || ctx.location);
        var id = to && (to.id || to);
        if (id !== CAFE_B) return;
        var l = loc(st, CAFE_B);
        if (l && Number(l.clues) <= 0) {
            l.clues = countP(st);
            log(st, '月下餐厅没有线索：补到 ' + l.clues + ' 条（1/人）。');
        }
    };
    sc.hooks.investigate = function(st, ctx) {
        if (!ctx || !ctx.location) return;
        var l = ctx.location, inv = ctx.inv || st.inv;
        if (l.cardId !== '09602') return;
        var margin = ctx.successBy != null ? Number(ctx.successBy) : Number(st.flags.lastTestMargin) || 0;
        if (ctx.success && margin >= 3) {
            if (hollows(st).length) { drawHollow(st, inv); log(st, '热带花园：调查超过难度 3 点，取回一个空洞。'); }
        } else if (!ctx.success && margin <= -3) {
            addHollowFromHand(st, inv);
            log(st, '热带花园：调查失败且低于难度 3 点，一张手牌成为空洞。');
        }
    };
    sc.hooks.enemyWouldDamage = function(st, ctx) {
        var e = ctx && ctx.enemy;
        if (!e || !isDesi(e) || Number(st.act.stage) > 2) return null;
        e.exhausted = true; e.engaged = false;
        e.engagedWith = [];
        if (ctx.inv) ctx.inv.engagedWith = (ctx.inv.engagedWith || []).filter(function(id) { return String(id) !== String(e.id); });
        log(st, '德西在场景1/2受到伤害时改为自动躲避。');
        return { prevented: true };
    };
    sc.hooks.evade = function(st, ctx) {
        var e = ctx && ctx.enemy, inv = ctx && ctx.inv;
        if (!e || !isDesi(e) || !ctx.success || Number(st.flags.lastTestMargin) < 2) return;
        var other = (st.enemies || []).filter(function(x) { return isDesi(x) && x !== e && x.location === e.location && x.health > 0; })[0];
        if (other && H.damageEnemy) { H.damageEnemy(st, other, 2); log(st, '德西躲避超过难度 2 点：另一张德西受到 2 点伤害。'); }
    };
    sc.statusFor = function(st) {
        var out = ['版本 ' + (st.flags.dmVersion || 'I'), '空洞 ' + hollows(st).length, '阴影敌人 ' + shadows(st).length];
        if (st.flags.dmVersion === 'II') out.push('月下餐厅将受到阴影攻击');
        return out;
    };
    sc.tokenRules = {
        skull: function(st) { return -Math.min(st.flags.dmVersion === 'II' ? 5 : 3, shadows(st).length); },
        cultist: function(st) { return st.flags.dmVersion === 'II' ? -6 : -4; },
        tablet: -3,
        elder_thing: function(st) {
            var at = st.inv && st.inv.location;
            return at && miniAt(st, at).length ? (st.flags.dmVersion === 'II' ? -5 : -3) : -1;
        }
    };
    sc.tokenModifier = function() { return 0; };
    sc.shroudModifier = function(st, inv, l, base) {
        var v = Number(base) || 0;
        if (l && l.cardId === '09600b') {
            v -= (st.enemies || []).filter(function(e) { return e.health > 0 && /域外|Outsider/.test(String(e.traits || '')); }).length;
        }
        if (l && l.cardId === '09603' && st.flags.dmGranRound === st.round) v -= 2;
        return Math.max(0, v);
    };
    sc.hooks.testFlowFinished = function(st, flow) {
        if (!flow) return;
        var inv = pget(st, flow.invId) || flow.inv || st.inv;
        if (!inv) return;
        var hard = st.difficulty === 'hard' || st.difficulty === 'expert';
        if (flow.token === 'tablet' && (!flow.success || hard)) hollowCommitted(st, inv, flow);
        if (!flow.success && flow.token === 'cultist') {
            addMini(st, 'decoy', inv.location, null);
            var here = miniAt(st, inv.location);
            if (here.length > 1) { shuffle(here); st.flags.dmMinis = minis(st).filter(function(x) { return String(x.loc) !== String(inv.location); }).concat(here); }
            log(st, '邪教徒：一张诱饵在你所在地点入场，本地迷你卡被混洗。');
        }
        if (!flow.success && flow.token === 'elder_thing' && metaAt(st, inv.location)) {
            if (H.takeDamage) H.takeDamage(st, inv, hard ? 2 : 1, { direct: true });
        }
    };
    function hollowCommitted(st, inv, flow) {
        var entries = (flow && flow.committedEntries) || [];
        var n = 0;
        entries.forEach(function(entry) {
            var cid = entry && entry.id;
            if (!cid) return;
            var card = (E.CARDS || {})[cid] || { cardId: cid, name: entry.name || cid };
            if (isWeak(card)) return;
            var ix = (inv.discard || []).lastIndexOf(cid);
            if (ix >= 0) inv.discard.splice(ix, 1);
            addHollow(st, inv, card);
            n++;
        });
        if (!n && entries.length === 0) addHollowFromHand(st, inv);
        log(st, '石板：本次投入的 ' + n + ' 张非弱点卡被放在一边，成为空洞。');
    }
    function metaAt(st, lid) { return miniAt(st, lid).length > 0; }
    sc.hooks.clueGained = function(st) { checkAct(st); };
    sc.hooks.agendaAdvanced = function(st, p) {
        if (p && p.terminal) return;
        var lead = living(st)[0]; if (!lead) return;
        st.pendingChoice = { id: 'dmAgendaBack', inv: lead.id, invName: lead.name, title: '议程背面 · ' + (st.agenda.label || ''), text: '调查员队长选择一项：寻找一个隐匿敌人并抽取；或揭示每位调查员牌库顶，抽取弱点，其余作为空洞。', data: {}, options: [{ key: 'enemy', label: '寻找并抽取隐匿敌人' }, { key: 'weakness', label: '揭示牌库顶，弱点入手，其余为空洞' }] };
    };
    sc.hooks.choiceResolved = function(st, p) {
        // 引擎在回调前已清空 pendingChoice，必须从载荷里取选择结果。
        if (!p || p.id !== 'dmAgendaBack') return false;
        var c = { choice: String(p.choice || ''), data: p.data || {} };
        if (c.choice === 'enemy') {
            var found = (st.encounter && st.encounter.deck || []).filter(function(x) { return x.enemy; })[0];
            if (found) { st.encounter.deck = st.encounter.deck.filter(function(x) { return x !== found; }); var e = H.spawnEnemy ? H.spawnEnemy(st, found.enemy, CAFE_B) : null; if (e) concealEnemy(st, e, 1, CAFE_B); }
        } else {
            living(st).forEach(function(q) {
                q.deck = q.deck || [];
                var top = q.deck.shift();
                if (!top) return;
                var card = (E.CARDS || {})[top] || {};
                if (isWeak(card) || /weakness/i.test(String(card.type_code || ''))) { q.hand = q.hand || []; q.hand.push(top); }
                else addHollow(st, q, card.cardId ? card : { cardId: top, name: top });
            });
        }
        st.pendingChoice = null; return true;
    };
    sc.hooks.actAdvanced = function(st, p) {
        if (p && p.stage === 2) {
            // v.I 背面：德西剧情支援离场，生成遭遇牌背德西与同志会敌人；v.II 放回哈瓦那地点。
            st.storyAssets = (st.storyAssets || []).filter(function(a) { return a.cardId !== DESI_ALLY; });
            var e = H.spawnEnemy ? H.spawnEnemy(st, DESI_ENEMY, CAFE_A) : null;
            if (e) concealEnemy(st, e, countP(st), CAFE_A);
            if (st.flags.dmVersion === 'II') {
                LOCS.forEach(function(id) { if (loc(st, id)) loc(st, id).inPlay = true; });
                var lead = living(st)[0];
                var atLead = lead ? lead.location : CAFE_A;
                if (e) { st.enemies = st.enemies.filter(function(q) { return q !== e; }); concealEnemy(st, e, 1, atLead); }
                log(st, '第1幕背面：哈瓦那其余地点进入游戏。');
            } else {
                COTERIE.slice(0, countP(st) - 1).forEach(function(k, i) { var c = H.spawnEnemy ? H.spawnEnemy(st, k, LOCS[i % LOCS.length]) : null; if (c) concealEnemy(st, c, 1, LOCS[i % LOCS.length]); });
            }
        }
        if (p && p.stage === 3) {
            if (st.flags.dmVersion === 'II') {
                // 揭示所有迷你卡；敌人从阴影现身。
                miniAt(st, CAFE_A).slice().forEach(function(m) { removeMiniWithDecoy(st, living(st)[0], m); });
                (st.flags.dmShadows || []).slice().forEach(function(sh) { revealShadow(st, sh, CAFE_A, living(st)[0]); });
                var e2 = H.spawnEnemy ? H.spawnEnemy(st, DESI_ENEMY2, CAFE_A) : null; if (e2) concealEnemy(st, e2, countP(st), CAFE_A);
                (st.enemies || []).forEach(function(x) { x.clues = Math.max(0, (Number(x.clues) || 0)); x.dmClues = 0; });
                log(st, '第2幕背面：两张德西进入同一地点，敌人身上的线索被清空。');
            } else {
                var e3 = H.spawnEnemy ? H.spawnEnemy(st, DESI_ENEMY2, CAFE_A) : null;
                if (e3) { e3.name = '德西（赝品）'; }
                log(st, '第2幕背面：德西剧情支援翻为敌人，与遭遇牌背德西同处一地。');
            }
        }
        checkAct(st);
    };
    sc.hooks.enemySpawned = function(st, e) {
        if (!e || st.flags.dmRevealing) return;
        if (isCoterie(e) && !isDesi(e) && !e.dmShadow && (st.flags.dmVersion === 'II' || st.act.stage >= 2)) concealEnemy(st, e, Number(e.concealed) || 1, e.location || CAFE_A);
    };
    sc.hooks.enemyDamaged = function(st, ctx) {
        var e = ctx && ctx.enemy; if (!e || !isCoterie(e)) return;
        var n = Math.floor((Number(ctx.amount) || 0) / 2);
        if (n <= 0) return;
        var l = loc(st, CAFE_B); if (!l) return;
        var inv = living(st).filter(function(p) { return String(p.location) === String(CAFE_B); })[0];
        if (inv) { inv.clues = (Number(inv.clues) || 0) + n; log(st, '同志会敌人受伤：在月下餐厅发现 ' + n + ' 条线索。'); }
        else { l.clues = (Number(l.clues) || 0) + n; log(st, '同志会敌人受伤：月下餐厅增加 ' + n + ' 条线索。'); }
    };
    sc.hooks.enemyDefeated = function(st, ctx) {
        var e = ctx && ctx.enemy;
        if (isDesi(e) && st.act.stage >= 3) { log(st, '德西被击败：R1。'); if (H.endGame) H.endGame(st, 'R1'); }
    };
    sc.hooks.enemyPhaseEnd = function(st) {
        if (st.flags.dmVersion === 'II' && st.act.stage === 1) {
            var x = shadows(st).length;
            var here = living(st).filter(function(p) { return String(p.location) === String(CAFE_B); });
            if (x > 0 && here.length) { var dmg = Math.floor(x / here.length), rem = x % here.length; here.forEach(function(p, i) { if (H.takeDamage) H.takeDamage(st, p, dmg + (i < rem ? 1 : 0)); }); log(st, '第1幕：月下餐厅受到 ' + x + ' 点伤害。'); }
        }
        (st.flags.dmShadows || []).filter(function(sh) { return /09727|dwAssassin/i.test(String(sh.key)); }).forEach(function(sh) { living(st).filter(function(p) { return miniAt(st, p.location).length > 0; }).forEach(function(p) { if (H.takeDamage) H.takeDamage(st, p, 1); }); });
    };
    sc.hooks.roundEnd = function(st) { checkAgendaHollows(st); checkAct(st); };
    sc.hooks.investigatorDefeated = function(st) { if (!living(st).length && H.endGame) H.endGame(st, 'none'); };
    // 若版本池带入 TSK 共享组的 09745 / 09746，同样交给引擎门控真实生效。
    sc.actionGate = function(st, inv, action) {
        var TS = window.ArkhamTSKSets;
        if (!TS || typeof TS.actionGate !== 'function') return null;
        return TS.actionGate(st, inv, action);
    };
    // 共享遭遇组适配（按剧本 id 注册）：09728 的"最近的同志会敌人"与"结算其隐匿关键词"。
    if (window.ArkhamTSKSets) {
        window.ArkhamTSKSets.adapters = window.ArkhamTSKSets.adapters || {};
        window.ArkhamTSKSets.adapters['oa_09591'] = {
            nearest: function(st, from, list) {
                return window.ArkhamTSKSets.nearestOf(st, from, list);
            },
            resolveConcealed: function(st, e, inv) {
                if (!e || !e.concealed || e.dmShadow) return false;
                concealEnemy(st, e, Number(e.concealed) || 1, e.location || (inv && inv.location) || CAFE_A);
                return true;
            }
        };
    }

    /* ---------- Setup ---------- */
    sc.hooks.setup = function(st) {
        st.flags = st.flags || {};
        st.flags.dmMinis = []; st.flags.dmShadows = []; st.flags.dmHollows = [];
        st.flags.dmMiniSeq = 0; st.flags.dmShadowSeq = 0; st.flags.dmRevealing = false;
        setVersion(st);
        st.locations = JSON.parse(JSON.stringify(LOC_DEF));
        Object.keys(st.locations).forEach(function(id) {
            var l = st.locations[id];
            l.clues = (Number(l.clues0 != null ? l.clues0 : l.clues) || 0) * countP(st);
            l.clues0 = l.clues;
        });
        var v = st.flags.dmVersion;
        ALL_LOCS.forEach(function(id) { if (loc(st, id)) loc(st, id).inPlay = (v === 'I' || id === CAFE_B); });
        var start = v === 'II' ? CAFE_B : CAFE_A;
        st.start = start;
        living(st).forEach(function(p) { p.location = start; });
        buildEncounter(st);
        var acts = v === 'I' ? ACT_V1 : ACT_V2;
        st.actDefs = JSON.parse(JSON.stringify(acts));
        if (v === 'I') {
            addStory(st);
            var lead = living(st)[0]; if (lead) { var a = st.storyAssets.filter(function(x) { return x.cardId === DESI_ALLY; })[0]; if (a) a.owner = lead.id; }
        } else {
            var lead2 = living(st)[0];
            var d = H.spawnEnemy ? H.spawnEnemy(st, DESI_ENEMY, CAFE_B) : null;
            if (d) { concealEnemy(st, d, countP(st), CAFE_B); if (lead2) d.engaged = false; }
            living(st).slice(1).forEach(function(p, i) { var e = H.spawnEnemy ? H.spawnEnemy(st, COTERIE[i % COTERIE.length], CAFE_B) : null; if (e) concealEnemy(st, e, 1, CAFE_B); });
        }
        st.act.stage = 1;
        st.act.clues = Number(acts[0].clues) || 0;
        st.act.cardId = acts[0].cardId;
        st.act.label = acts[0].label;
        st.agenda.stage = 1; st.agenda.doom = 0; st.agenda.max = 6; st.agenda.cardId = '09592'; st.agenda.label = '议程1 · 沉默之声'; st.agenda.stages = JSON.parse(JSON.stringify(sc.agenda));
        log(st, '疯星乱舞：版本 ' + v + '，从' + (loc(st, start) ? loc(st, start).name : start) + '开始。');
    };
})();

