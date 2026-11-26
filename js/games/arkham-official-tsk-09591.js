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
    var COTERIE = ['09716a', '09716b', '09716c', '09726a', '09726b', '09727a', '09727b'];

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
        var cards = [{ kind: 'enemy', enemyKey: sh.shadowKey }];
        for (var i = 0; i < x; i++) cards.push({ kind: 'decoy' });
        var pool = ALL_LOCS.filter(function(id) { return loc(st, id) && loc(st, id).inPlay !== false; });
        if (!pool.length) pool = [CAFE_A];
        cards.forEach(function(c, i) { addMini(st, c.kind, pool[(i + (Number(st.flags.dmMiniSeq) || 0)) % pool.length], c.enemyKey); });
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
    function removeMiniWithDecoy(st, inv, m) {
        removeMini(st, m);
        if (m.kind === 'decoy') {
            log(st, '揭露的是诱饵。');
            if (String(m.loc) === P('09601')) {
                var extra = miniAt(st, m.loc)[0];
                if (extra) removeMiniWithDecoy(st, inv, extra);
            }
            return true;
        }
        var sh = shadowByKey(st, m.enemyKey);
        if (!sh) return true;
        revealShadow(st, sh, m.loc, inv);
        return true;
    }
    sc.minisAt = function(st, lid) { return miniAt(st, lid); };
    sc.hasConcealedMiniAt = function(st, lid) { return miniAt(st, lid).length > 0; };
    sc.concealedMiniOptions = function(st, lid) { return miniAt(st, lid).map(function(m, i) { return { uid: m.uid, label: m.kind === 'decoy' ? '诱饵 ' + (i + 1) : '敌人 ' + (i + 1) }; }); };
    sc.exposeConcealedMini = function(st, inv, lid, uid) {
        var m = uid ? miniAt(st, lid).filter(function(x) { return x.uid === uid; })[0] : miniAt(st, lid)[0];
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
    sc.act = ACT_V1;
    sc.actV1 = ACT_V1;
    sc.actV2 = ACT_V2;
    sc.agenda = [
        { doom: 6, cardId: '09592', label: '议程1 · 沉默之声', text: '空洞达到 5[per_investigator]：移除 3[per_investigator]，放 1 毁灭。' },
        { doom: 6, cardId: '09593', label: '议程2 · 笼中鸟', text: '空洞达到 4[per_investigator]：移除 2[per_investigator]，放 1 毁灭。' },
        { doom: 5, cardId: '09594', label: '议程3 · 眼见为虚', text: '空洞达到 3[per_investigator]：移除 1[per_investigator]，放 1 毁灭。', terminal: true, lose: true }
    ];
    sc.scenarios = undefined;
    sc.encounters = [
        { key: '09608', name: '惨遭夺舍', test: { stat: 'will', difficulty: 4, fail: { horror: 2 } }, text: '显现：意志(4)失败，放逐一张盟友/道具为空洞。' },
        { key: '09737', name: '范式抹除者', enemy: '09737', quantity: 2 },
        { key: '09738', name: '物质倒置', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } }, quantity: 2 },
        { key: '09726a', name: '同志会打手 A', enemy: '09726a' },
        { key: '09726b', name: '同志会打手 B', enemy: '09726b' },
        { key: '09727a', name: '同志会刺客 A', enemy: '09727a' },
        { key: '09727b', name: '同志会刺客 B', enemy: '09727b' },
        { key: '09728', name: '迅速撤退', test: { stat: 'agi', difficulty: 3, fail: { horror: 1 } }, quantity: 2 },
        { key: '09716a', name: '同志会特务 A', enemy: '09716a' },
        { key: '09716b', name: '同志会特务 B', enemy: '09716b' },
        { key: '09716c', name: '同志会特务 C', enemy: '09716c' },
        { key: '09717', name: '猩红阴谋', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } }, quantity: 2 },
        { key: '09734', name: '域外拟态', enemy: '09734', quantity: 2 },
        { key: '09735', name: '记忆变体', test: { stat: 'will', difficulty: 4, fail: { horror: 1 } }, quantity: 2 },
        { key: '09736', name: '失落的秘密', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } }, quantity: 3 },
        { key: '09722', name: '暗夜刀锋', test: { stat: 'agi', difficulty: 3, fail: { damage: 1 } }, quantity: 2 },
        { key: '09723', name: '卧底', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } }, quantity: 2 }
    ];
    sc.boss = null;
    sc.resolutions = { R1: { text: '你们识破了两张德西中的赝品，德西欠你们一个人情。' }, R2: { text: '哈瓦那的记忆被抹去，你们逃上离开古巴的船。' } };
    sc.winText = '你们在月下餐厅的镜面与枪火之间找出了真正的德西。';
    sc.loseText = '哈瓦那的雨吞没了名字，也吞没了你们来时的路。';

    if (!E.ENEMIES) E.ENEMIES = {};
    [['09606a', '德西德柔·戴佳多·欧瓦瑞兹', 4, 3, 2, 2, 1, 1], ['09607a', '德西德柔·戴佳多·欧瓦瑞兹', 4, 3, 2, 2, 1, 1]].forEach(function(d) {
        E.ENEMIES[d[0]] = Object.assign(E.ENEMIES[d[0]] || {}, { name: d[1], fight: d[2], evade: d[3], health: d[4], damage: d[5], horror: d[6], victory: d[7], hunter: true, alert: true, retaliate: true, traits: '人形. 同志会. 精英' });
    });
    [['09716a', '同志会特务 A', 1, 1, 1, 1, 0, 2], ['09716b', '同志会特务 B', 1, 1, 1, 1, 0, 2], ['09716c', '同志会特务 C', 1, 1, 1, 1, 0, 2], ['09726a', '同志会打手 A', 4, 1, 3, 0, 1, 1], ['09726b', '同志会打手 B', 4, 1, 3, 0, 2, 1], ['09727a', '同志会刺客 A', 2, 4, 2, 1, 0, 1], ['09727b', '同志会刺客 B', 2, 4, 2, 1, 0, 1], ['09734', '域外拟态', 3, 4, 2, 0, 2, 0], ['09737', '范式抹除者', 3, 3, 3, 1, 1, 0]].forEach(function(d) {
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
        if (st.act.stage === 1 && total >= (st.flags.dmVersion === 'II' ? 2 : 3)) {
            log(st, '第1幕完成。'); if (H.advanceAct) H.advanceAct(st);
        } else if (st.act.stage === 2) {
            var enemyClues = (st.enemies || []).reduce(function(n, e) { return n + (Number(e.clues) || 0) + (Number(e.dmClues) || 0); }, 0);
            if (shadows(st).length === 0 && (st.flags.dmVersion === 'I' || enemyClues >= 4 * countP(st))) {
                log(st, '第2幕完成。'); if (H.advanceAct) H.advanceAct(st);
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

    sc.hooks = {};
    sc.statusFor = function(st) {
        var out = ['版本 ' + (st.flags.dmVersion || 'I'), '空洞 ' + hollows(st).length, '阴影敌人 ' + shadows(st).length];
        if (st.flags.dmVersion === 'II') out.push('月下餐厅将受到阴影攻击');
        return out;
    };
    sc.tokenModifier = function(st, token) {
        if (token === 'skull') return -Math.min(st.flags.dmVersion === 'II' ? 5 : 3, shadows(st).length);
        if (token === 'cultist') return st.flags.dmVersion === 'II' ? -6 : -4;
        if (token === 'tablet') return -3;
        if (token === 'elder_thing') return -1;
        return 0;
    };
    sc.hooks.testFlowFinished = function(st, flow) {
        if (!flow || flow.success) return;
        var inv = pget(st, flow.invId);
        if (!inv) return;
        if (flow.token === 'tablet') addHollowFromHand(st, inv);
        if (flow.token === 'elder_thing' && metaAt(st, inv.location)) {
            if (H.takeDamage) H.takeDamage(st, inv, 1);
        }
    };
    function metaAt(st, lid) { return miniAt(st, lid).length > 0; }
    sc.hooks.clueGained = function(st) { checkAct(st); };
    sc.hooks.agendaAdvanced = function(st, p) {
        if (p && p.terminal) return;
        var lead = living(st)[0]; if (!lead) return;
        st.pendingChoice = { id: 'dmAgendaBack', inv: lead.id, invName: lead.name, title: '议程背面 · ' + (st.agenda.label || ''), text: '调查员队长选择一项：寻找一个隐匿敌人并抽取；或揭示每位调查员牌库顶，抽取弱点，其余作为空洞。', data: {}, options: [{ key: 'enemy', label: '寻找并抽取隐匿敌人' }, { key: 'weakness', label: '揭示牌库顶，弱点入手，其余为空洞' }] };
    };
    sc.hooks.choiceResolved = function(st, p) {
        var c = st.pendingChoice; if (!c || c.id !== 'dmAgendaBack') return false;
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
        (st.flags.dmShadows || []).filter(function(sh) { return String(sh.key).indexOf('09727') === 0; }).forEach(function(sh) { living(st).filter(function(p) { return miniAt(st, p.location).length > 0; }).forEach(function(p) { if (H.takeDamage) H.takeDamage(st, p, 1); }); });
    };
    sc.hooks.roundEnd = function(st) { checkAgendaHollows(st); checkAct(st); };
    sc.hooks.investigatorDefeated = function(st) { if (!living(st).length && H.endGame) H.endGame(st, 'none'); };

    /* ---------- Setup ---------- */
    sc.hooks.setup = function(st) {
        st.flags = st.flags || {};
        st.flags.dmMinis = []; st.flags.dmShadows = []; st.flags.dmHollows = [];
        st.flags.dmMiniSeq = 0; st.flags.dmShadowSeq = 0; st.flags.dmRevealing = false;
        setVersion(st);
        st.locations = JSON.parse(JSON.stringify(LOC_DEF));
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

