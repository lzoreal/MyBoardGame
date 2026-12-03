/* 猩红钥匙《不留痕迹 / Without a Trace》09681 手工实现。
   依据：Campaign Guide 第 316–335 页、ArkhamDB 09681–09693 卡面。
   核心：域外宫廷、异界牌库与三张阴影地点、L/M/R 城墟迷你卡、
   红手套男人、拟态克星、逃出异界。 */
(function() {
    'use strict';
    var E = window.ArkhamEngine;
    if (!E || !E.SCENARIOS) return;
    var SC = E.SCENARIOS, sc = SC.oa_09681;
    if (!sc) return;
    var H = E.helpers || {};
    var P = function(x) { return 'oa_09681_' + x; };
    var COURT = P('09688'), LAIR = P('09689');
    var CITY = ['09747a', '09747b', '09747c', '09748a', '09748b', '09749a', '09749b'];
    var CLIFFS = ['09750a', '09750b'];
    var NEMESIS = '09690', REASSEMBLER = '09691', RED = '09692', ALIKI = '09693';
    var POS = ['L', 'M', 'R', 'U', 'D'];

    function log(st, s) { if (H.log) H.log(st, s); }
    function living(st) { return (st.players || []).filter(function(p) { return !p.defeated && !p.resigned; }); }
    function countP(st) { return Math.max(1, living(st).length); }
    function pget(st, id) { return (st.players || []).filter(function(p) { return String(p.id) === String(id); })[0] || null; }
    function loc(st, id) { return (st.locations || {})[id] || null; }
    function minis(st) { return st.flags.owMinis || []; }
    function miniAt(st, lid) { return minis(st).filter(function(m) { return String(m.loc) === String(lid); }); }
    function miniByPos(st, pos) { return minis(st).filter(function(m) { return String(m.pos || m.loc) === String(pos); })[0] || null; }
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function addMini(st, kind, pos, enemyKey, locId) {
        st.flags.owMinis = st.flags.owMinis || [];
        var m = { uid: 'ow' + (st.flags.owMiniSeq = (Number(st.flags.owMiniSeq) || 0) + 1), kind: kind, pos: pos, loc: locId || COURT, enemyKey: enemyKey || null };
        st.flags.owMinis.push(m); return m;
    }
    function removeMini(st, m) { st.flags.owMinis = minis(st).filter(function(x) { return x !== m; }); }
    function isWeak(c) { return !!(c && (/weakness/i.test(String(c.type_code || c.type || '')) || /弱点/.test(String(c.traits || '')))); }
    function addHollow(st, p, card) {
        st.flags.owHollows = st.flags.owHollows || [];
        st.flags.owHollows.push({ owner: p.id, cardId: card.cardId || card.code || card.id, name: card.name || card.label });
        log(st, (card.name || '卡牌') + ' 被放在一边，成为空洞。');
    }
    function addHollowFromDeck(st, p) {
        if (!p || !p.deck || !p.deck.length) return null;
        var top = p.deck.shift();
        var c = (E.CARDS || {})[top] || { cardId: top, name: top };
        if (isWeak(c)) { p.hand = p.hand || []; p.hand.push(top); log(st, '牌库顶是弱点，改为加入手牌。'); return null; }
        addHollow(st, p, c); return c;
    }
    function offerHollowFromHand(st, p) {
        if (!p || !p.hand || !p.hand.length) return null;
        var opts = [];
        p.hand.forEach(function (cid, i) {
            var c = (E.CARDS || {})[cid] || {};
            if (!isWeak(c)) opts.push({ key: String(i), label: c.name || cid });
        });
        if (!opts.length) return null;
        if (opts.length === 1) {
            var cid = p.hand.splice(Number(opts[0].key), 1)[0];
            return addHollow(st, p, (E.CARDS || {})[cid] || { cardId: cid, name: cid });
        }
        st.pendingChoice = { id: 'owHollowHand', inv: p.id, invName: p.name, title: '选择一张手牌作为空洞', text: '选择一张非弱点手牌放在一边。', data: {}, options: opts };
        return null;
    }
    function offerHollowAsset(st, p) {
        if (!p || !p.assets || !p.assets.length) return null;
        var opts = p.assets.map(function(a, i) { return { key: String(i), label: a.name || a.cardId || ('资产 ' + (i + 1)) }; });
        if (opts.length === 1) {
            var a = p.assets.splice(0, 1)[0];
            return addHollow(st, p, { cardId: a.cardId || a.key, name: a.name || a.cardId });
        }
        st.pendingChoice = { id: 'owHollowAsset', inv: p.id, invName: p.name, title: '选择一件资产作为空洞', text: '选择你控制的一件资产放在一边。', data: {}, options: opts };
        return null;
    }
    function applyBackEffect(st, actor, kind) {
        if (kind === 'damage') { if (H.takeDamage) H.takeDamage(st, actor, 1); }
        else if (kind === 'horror') { if (H.takeHorror) H.takeHorror(st, actor, 1); }
        else if (kind === 'res2') { actor.resources = Math.max(0, (Number(actor.resources) || 0) - 2); log(st, '失去 2 资源。'); }
        else if (kind === 'action') { actor.actions = Math.max(0, (Number(actor.actions) || 0) - 1); log(st, '失去 1 个行动。'); }
        else if (kind === 'hand') offerHollowFromHand(st, actor);
        else if (kind === 'asset') offerHollowAsset(st, actor);
    }
    function applyLocationBack(st, pos, l, inv) {
        var actor = inv || living(st)[0];
        if (!actor) return;
        var cardId = String(l && l.cardId || '');
        var backs = {
            '09747a': { L: 'damage', R: 'horror' }, '09747b': { L: 'res2', M: 'action' }, '09747c': { M: 'hand', R: 'asset' },
            '09748a': { L: 'damage', R: 'horror' }, '09748b': { L: 'res2', M: 'action' },
            '09749a': { L: 'res2', M: 'action' }, '09749b': { L: 'res2', M: 'action' },
            '09750': { L: 'damage', M: 'hand', R: 'horror' }, '09689': { L: 'damage', M: 'hand', R: 'horror' }
        };
        var row = backs[cardId];
        if (!row && /^09747/.test(cardId)) row = backs['09747a'];
        if (!row && /^09748/.test(cardId)) row = backs['09748a'];
        if (!row && /^09749/.test(cardId)) row = backs['09749a'];
        if (row && row[pos]) applyBackEffect(st, actor, row[pos]);
    }
    function rearrangeFromCliffs(st, pos) {
        var movers = (st.flags.owMinis || []).filter(function(m) { return String(m.pos) === String(pos); });
        if (!movers.length) return;
        var used = (st.flags.owMinis || []).map(function(m) { return String(m.pos); });
        var free = POS.filter(function(p) { return p !== pos && used.indexOf(p) < 0; });
        movers.forEach(function(m, i) { if (free.length) m.pos = free[i % free.length]; });
        log(st, '疯狂悬崖揭示：相邻迷你卡被均匀移到其他空位。');
    }
    function revealShadow(st, pos, inv) {
        var sh = (st.flags.owShadows || []).filter(function(x) { return x.pos === pos; })[0];
        if (!sh) return null;
        st.flags.owShadows = st.flags.owShadows.filter(function(x) { return x !== sh; });
        var l = loc(st, sh.locId); if (!l) return null;
        l.inPlay = true; l.revealed = false; l.shadowPos = pos;
        l.x = pos === 'L' ? 18 : pos === 'R' ? 82 : pos === 'U' ? 50 : pos === 'D' ? 50 : 50;
        l.y = pos === 'U' ? 18 : pos === 'D' ? 82 : 50;
        l.links = [COURT];
        var court = loc(st, COURT); if (court) { court.links = (court.links || []).filter(function(x) { return x !== l.id; }).concat([l.id]); }
        if (String(l.cardId) === '09689' || String(l.id) === LAIR || String(l.cardId) === '09689') { st.flags.owLairRevealed = true; log(st, '域外来客之巢被揭示。'); if (st.act.stage === 1 && H.advanceAct) H.advanceAct(st); }
        applyLocationBack(st, pos, l, inv);
        if (/09749/.test(String(l.cardId))) { var actor = inv || living(st)[0]; if (actor) addHollowFromDeck(st, actor); }
        putShadow(st, pos);
        // 新地点从 Otherworld 牌库顶补入阴影时，按卡面 Concealed 1 放置 1 张迷你卡。
        addMini(st, 'decoy', pos, null, l.id);
        if (String(l.cardId) === '09750') rearrangeFromCliffs(st, pos);
        return l;
    }
    function addCityLoc(st, cardId, id) {
        var base = (sc.locations && sc.locations[id]) || {};
        var clues = 1, shroud = 2;
        if (String(cardId) === '09689') { clues = 2; shroud = 5; }
        if (/09748/.test(cardId)) { clues = 1; shroud = 3; }
        if (/09749/.test(cardId)) { clues = 1; shroud = 4; }
        if (/09750/.test(cardId)) { clues = 2; shroud = 3; }
        st.locations[id] = Object.assign({}, base, { id: id, cardId: cardId, name: cardId === '09689' ? '域外来客之巢' : cardId.indexOf('09747') === 0 ? '蜿蜒小径' : cardId.indexOf('09748') === 0 ? '异星边境' : cardId.indexOf('09749') === 0 ? '雕像荒原' : '疯狂悬崖', clues: clues, shroud: shroud, traits: '异界', revealed: false, inPlay: false, links: [] });
    }
    function setupDeck(st) {
        st.flags.owDeck = st.flags.owDeck || [];
        st.flags.owShadows = st.flags.owShadows || [];
    }
    function putShadow(st, pos) {
        var deck = st.flags.owDeck;
        if (!deck.length) return null;
        var id = deck.shift(); var l = loc(st, id);
        if (l) { l.inPlay = false; l.revealed = false; l.shadowPos = pos; }
        var sh = { pos: pos, locId: id };
        st.flags.owShadows = (st.flags.owShadows || []).filter(function(x) { return x.pos !== pos; }).concat([sh]);
        return sh;
    }
    function exposeAt(st, inv, pos) {
        var m = miniByPos(st, pos); if (!m) return false;
        removeMini(st, m);
        if (m.kind === 'decoy') {
            log(st, '揭露的是诱饵。');
            if (String(pos) === 'L' || String(pos) === 'M' || String(pos) === 'R') {
                var sh = (st.flags.owShadows || []).filter(function(x) { return x.pos === pos; })[0];
                if (sh) { var l = revealShadow(st, pos, inv); log(st, '城墟在 ' + pos + ' 位置显现：' + (l && l.name)); }
            }
            return true;
        }
        if (m.kind === 'city') { var l2 = revealShadow(st, m.pos, inv); log(st, '城墟显现：' + (l2 && l2.name)); return true; }
        return true;
    }
    sc.minisAt = function(st, lid) { return miniAt(st, lid); };
    sc.hasConcealedMiniAt = function(st, lid) { return miniAt(st, lid).length > 0; };
    sc.concealedMiniOptions = function(st, lid) { return miniAt(st, lid).map(function(m, i) { return { uid: m.uid, label: m.kind === 'decoy' ? '诱饵 ' + (i + 1) : '城墟 ' + (m.pos || (i + 1)) }; }); };
    sc.exposeConcealedMini = function(st, inv, lid, uid) {
        var m = uid ? miniAt(st, lid).filter(function(x) { return x.uid === uid; })[0] : miniAt(st, lid)[0];
        if (!m) return false;
        return exposeAt(st, inv || st.inv, m.pos);
    };

    var BASE = sc.locations || {};
    Object.keys(BASE).forEach(function(id) { BASE[id] = JSON.parse(JSON.stringify(BASE[id])); });
    BASE[COURT] = Object.assign(BASE[COURT] || {}, { name: '域外来客之廷', clues: 2, shroud: 2, traits: '异界', revealed: true, inPlay: true });
    BASE[LAIR] = Object.assign(BASE[LAIR] || {}, { name: '域外来客之巢', clues: 2, shroud: 5, traits: '异界', revealed: false, inPlay: false });
    BASE[COURT].links = [];
    sc.start = COURT; sc.fidelity = 'manual';
    sc.how = '手工化：异界牌库、三张阴影地点、L/M/R 城墟迷你卡、红手套男人与拟态克星。';
    sc.locations = BASE;
    sc.act = [
        { stage: 1, cardId: '09685', name: '穿越域外之地', label: '第1幕 · 穿越域外之地', clues: 0, autoAdvance: false, action: '揭示域外来客之巢', text: '揭示域外来客之巢时推进。' },
        { stage: 2, cardId: '09686', name: '红色废墟', label: '第2幕 · 红色废墟', clues: 0, autoAdvance: false, action: '若拟态克星在你所在地点，花费 1 个线索对其造成 2 点伤害；戴红手套的男子入场时推进', text: '戴红手套的男子不能被弃掉或抽取。' },
        { stage: 3, cardId: '09687', name: '逃出异界', label: '第3幕 · 逃出异界', clues: 0, autoAdvance: false, text: '每位调查员撤退后推进。' }
    ];
    sc.agenda = [
        { doom: 5, cardId: '09682', label: '议程1 · 异界恐惧' },
        { doom: 5, cardId: '09683', label: '议程2 · 异界的羔羊' },
        { doom: 6, cardId: '09684', label: '议程3 · 异界的屠杀', terminal: true, lose: true }
    ];
    sc.encounters = [
        { key: '09731', name: '因果实体', enemy: '09731' },
        { key: '09732', name: '天启预兆', enemy: '09732', quantity: 2 },
        { key: '09733', name: '物质拟态', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } }, quantity: 2 },
        { key: '09690', name: '拟态克星', enemy: '09690' },
        { key: '09691', name: '原生质重组者', enemy: '09691' }
    ];
    sc.winText = '你们从红手套男人的异界宫廷逃回人间。';
    sc.loseText = '你们的名字在异界被抹去，再无人记得。';

    E.ENEMIES = E.ENEMIES || {};
    E.ENEMIES['09690'] = Object.assign(E.ENEMIES['09690'] || {}, { name: '拟态克星', fight: 3, evade: 4, health: 3, damage: 1, horror: 1, alert: true, hunter: true, massive: true, retaliate: true, customAction: 'damageToHollow', traits: '怪物. 域外. 精英' });
    E.ENEMIES['09691'] = Object.assign(E.ENEMIES['09691'] || {}, { name: '原生质重组者', fight: 2, evade: 2, health: 6, damage: 1, horror: 2, massive: true, spawn: '离所有调查员最远的地点', customAction: 'golemFromDeck', golemHunter: true, traits: '怪物. 域外' });
    sc.enemies = {
      '09690': { key: '09690', cardId: '09690', name: '拟态克星', fight: 3, evade: 4, health: 3, damage: 1, horror: 1, alert: true, hunter: true, massive: true, retaliate: true, customAction: 'damageToHollow', traits: '怪物. 域外. 精英' },
      '09691': { key: '09691', cardId: '09691', name: '原生质重组者', fight: 2, evade: 2, health: 6, damage: 1, horror: 2, massive: true, spawn: '离所有调查员最远的地点', customAction: 'golemFromDeck', golemHunter: true, traits: '怪物. 域外' }
    };
    E.ENEMIES['golem'] = Object.assign(E.ENEMIES['golem'] || {}, { name: '魔像', fight: 1, evade: 1, health: 1, damage: 1, horror: 0, hunter: true, traits: '怪物. 域外' });
    E.ENEMIES['09732'] = Object.assign(E.ENEMIES['09732'] || {}, { name: '天启预兆', fight: 3, evade: 4, health: 4, damage: 1, horror: 1, traits: '怪物. 域外' });

    function buildEncounter(st) {
        st.encounter = st.encounter || { deck: [], discard: [] };
        st.encounter.deck = []; st.encounter.discard = [];
        sc.encounters.forEach(function(d) { for (var i = 0; i < (d.quantity || 1); i++) { var c = JSON.parse(JSON.stringify(d)); delete c.quantity; st.encounter.deck.push(c); } });
        shuffle(st.encounter.deck);
    }
    function addRed(st) {
        st.storyAssets = st.storyAssets || [];
        if (st.storyAssets.some(function(a) { return a.cardId === RED; })) return;
        st.storyAssets.push({ key: RED, cardId: RED, name: '红手套男人', story: true, ally: true, health: 4, sanity: 2, text: '成功以2点以上击败/躲避域外敌人后，横置：对敌人造成1伤并发现1线索。' });
    }
    function addAliki(st) {
        st.storyAssets = st.storyAssets || [];
        if (st.storyAssets.some(function(a) { return a.cardId === ALIKI; })) return;
        st.storyAssets.push({ key: ALIKI, cardId: ALIKI, name: '阿莉基·佐尼·乌佩雷特里亚', story: true, ally: true, text: '一张隐匿迷你卡被揭露后，横置：选择一张放在一边的空洞，其所有者抽取。' });
    }

    sc.statusFor = function(st) {
        var out = ['异界阴影地点 ' + (st.flags.owShadows || []).length, '场上地点 ' + Object.keys(st.locations || {}).filter(function(k) { return st.locations[k].inPlay !== false; }).length];
        if (st.flags.owLairRevealed) out.push('域外来客之巢已揭示');
        if (st.flags.owRedGloved) out.push('红手套男人已现身');
        return out;
    };
    sc.tokenModifier = function(st, token) {
        if (token === 'skull') return -Math.floor(Object.keys(st.locations || {}).filter(function(k) { return st.locations[k].inPlay !== false; }).length / 2);
        if (token === 'cultist') return -4;
        return 0;
    };
    sc.moveGate = function(st, inv, from, to, how) {
        if (!inv || !loc(st, to)) return true;
        var l = loc(st, to);
        if (l.revealed === false || l.inPlay === false) {
            var needed = countP(st);
            var here = living(st).filter(function(p) { return String(p.location) === String(from); });
            var have = here.reduce(function(n, p) { return n + (Number(p.clues) || 0); }, 0);
            if (have < needed) { log(st, '进入未揭示地点需要 ' + needed + ' 条线索。'); return '需要 ' + needed + ' 条线索才能进入未揭示地点。'; }
            here.forEach(function(p) { p.clues = Math.max(0, (Number(p.clues) || 0) - 1); });
            l.revealed = true;
            log(st, '支付线索进入 ' + l.name + '。');
        }
        return true;
    };
    sc.concealedMiniDifficulty = function(st, inv, l, kind) {
        return (l && /^09747/.test(String(l.cardId || ''))) ? 2 : 0;
    };
    sc.hooks = {};
    sc.locationAbilitiesFor = function(st, l, inv) {
        if (!l || !inv) return [];
        var id = String(l.cardId || '');
        var out = [];
        if (/^09748/.test(id)) {
            out.push({
                label: '承受 1 恐惧：查看阴影地点或牌库顶', cost: 1,
                can: function(state, who) { return (state.flags.owLook48Used && String(state.flags.owLook48Used[who.id]) === String(l.id)) ? '本局已使用过该地点的查看能力' : ''; },
                use: function(state, who) {
                    st.flags.owLook48Used = st.flags.owLook48Used || {};
                    st.flags.owLook48Used[who.id] = l.id;
                    if (H.takeHorror) H.takeHorror(state, who, 1);
                    var opts = [{ key: 'deck', label: '异界牌库顶' }];
                    (state.flags.owShadows || []).forEach(function(sh, i) {
                        var sl = loc(state, sh.locId);
                        opts.push({ key: 'sh' + i, label: '阴影 ' + (sh.pos || '?') + '：' + (sl ? '未知地点' : '未知地点') });
                    });
                    state.pendingChoice = { id: 'owLook48', inv: who.id, invName: who.name, title: '选择要查看的卡', text: '只看不揭露。', data: {}, options: opts };
                    return { ok: true, text: '承受 1 恐惧，查看阴影地点或牌库顶。' };
                }
            });
        }
        if (/^09747/.test(id)) {
            out.push({
                label: '花费 X 资源：查看一张迷你卡', cost: 1,
                can: function(state, who) { return (state.flags.owLook47Used && String(state.flags.owLook47Used[who.id]) === String(l.id)) ? '本局已使用过该地点的查看能力' : ((Number(who.resources) || 0) < 1 ? '至少需要 1 资源' : ''); },
                use: function(state, who) {
                    st.flags.owLook47Used = st.flags.owLook47Used || {};
                    st.flags.owLook47Used[who.id] = l.id;
                    var opts = [];
                    for (var x = 1; x <= Math.max(1, Math.floor((Number(who.resources) || 0))); x++) opts.push({ key: String(x), label: 'X = ' + x });
                    state.pendingChoice = { id: 'owLook47X', inv: who.id, invName: who.name, title: '选择 X', text: '花费 X 资源查看一张迷你卡的背面。', data: { locId: l.id }, options: opts };
                    return { ok: true, text: '选择查看迷你卡要花费的资源。' };
                }
            });
        }
        if (String(id) === '09689') {
            out.push({
                label: '若红手套男人是唯一空洞：让他入场', cost: 0,
                can: function(state) {
                    var hs = state.flags.owHollows || [];
                    return (hs.length === 1 && String(hs[0].cardId) === RED) ? '' : '红手套男人不是唯一的空洞';
                },
                use: function(state) {
                    state.flags.owHollows = [];
                    addRed(state); state.flags.owRedGloved = true;
                    log(state, '红手套男人从空洞进入游戏。');
                    return { ok: true, text: '红手套男人进入游戏。' };
                }
            });
        }
        if (/^09749/.test(id)) {            out.push({
                label: '无线索时：交换迷你卡或阴影位置', cost: 0,
                can: function(state, who) {
                    if ((Number(l.clues) || 0) > 0) return '此地仍有线索';
                    return (state.flags.owSwapUsed && String(state.flags.owSwapUsed[who.id]) === String(l.id)) ? '本局已使用过该地点的交换能力' : '';
                },
                use: function(state, who) {
                    st.flags.owSwapUsed = st.flags.owSwapUsed || {};
                    st.flags.owSwapUsed[who.id] = l.id;
                    state.pendingChoice = { id: 'owSwapKind', inv: who.id, invName: who.name, title: '选择交换对象', text: '交换两张迷你卡，或两个阴影地点。', data: {}, options: [{ key: 'mini', label: '交换迷你卡' }, { key: 'shadow', label: '交换阴影地点' }] };
                    return { ok: true, text: '选择要交换的对象。' };
                }
            });
        }
        if (String(id) === '09688') {
            out.push({
                label: '行动：撤退（意志或敏捷 4）', cost: 1,
                use: function(state, who) {
                    var stat = (H.totalStat && H.totalStat(state, who, 'agi') > H.totalStat(state, who, 'will')) ? 'agi' : 'will';
                    if (!H.runTestThen) return { ok: true, text: '你尝试撤退。' };
                    H.runTestThen(state, stat, who.owRetreatPenalty ? 3 : 4, state.rng || Math.random, { inv: who }, function(ok) {
                        if (ok) { who.resigned = true; log(state, who.name + '从域外来客之廷撤退。'); }
                        else { who.owRetreatPenalty = true; log(state, who.name + '撤退失败，本回合后续撤退检定 -1 难度。'); }
                    });
                    return { ok: true, text: '尝试从域外来客之廷撤退。' };
                }
            });
        }
        return out;
    };
    sc.locationAbilityFor = sc.locationAbilitiesFor;
    sc.hooks.enterLocation = function(st, ctx) {
        var l = loc(st, ctx && ctx.to); if (l && !l.revealed) l.revealed = true;
        if (l && String(l.id) === LAIR && !st.flags.owLairRevealed) { st.flags.owLairRevealed = true; if (st.act.stage === 1 && H.advanceAct) H.advanceAct(st); }
    };
    sc.hooks.leaveLocation = function(st, ctx) {
        var from = ctx && ctx.location, inv = ctx && ctx.inv;
        if (!from || !inv || !H.runTestThen) return;
        var cid = String(from.cardId || '');
        var pos = from.shadowPos || (from.id === P('09748a') ? 'L' : from.id === P('09748b') ? 'U' : '');
        var horizontal = /^09748a$/.test(cid) && (pos === 'L' || pos === 'R');
        var vertical = /^09748b$/.test(cid) && (pos === 'U' || pos === 'D');
        if (!horizontal && !vertical) return;
        H.runTestThen(st, 'agility', 5, st.rng || Math.random, { inv: inv }, function(ok) {
            if (!ok) { if (H.takeDamage) H.takeDamage(st, inv, 2); log(st, '异星边境移动检定失败，受到 2 点伤害。'); }
        });
    };
    sc.hooks.actAdvanced = function(st, p) {
        if (p && p.stage === 2) { addRed(st); st.flags.owRedGloved = true; log(st, '红手套男人进入游戏。'); }
        if (p && p.stage === 3) { living(st).forEach(function(inv) { inv.clues = (Number(inv.clues) || 0) + 1; }); }
    };
    sc.hooks.enemyWouldDamage = function(st, ctx) {
        var e = ctx && ctx.enemy, amount = Number(ctx && ctx.amount) || 0;
        if (!e || String(e.key) !== NEMESIS || amount <= 0) return null;
        var hs = (st.flags.owHollows || []).filter(function(h) { return String(h.cardId) !== RED; });
        if (hs.length < amount) return null;
        hs.slice(0, amount).forEach(function(h) {
            st.flags.owHollows = (st.flags.owHollows || []).filter(function(x) { return x !== h; });
            log(st, '弃掉空洞「' + (h.name || h.cardId) + '」以替代拟态克星受到的伤害。');
        });
        return { prevented: true };
    };
    sc.hooks.roundEnd = function(st) {
        var be = (st.enemies || []).filter(function(e) { return String(e.key) === NEMESIS && e.inPlay !== false; })[0];
        if (be) {
            living(st).filter(function(p) { return String(p.location) === String(be.location); }).forEach(function(p) {
                var idx = (p.hand || []).findIndex(function(cid) { var c = (E.CARDS || {})[cid] || {}; return !isWeak(c); });
                if (idx >= 0) {
                    var cid = p.hand.splice(idx, 1)[0];
                    addHollow(st, p, (E.CARDS || {})[cid] || { cardId: cid, name: cid });
                } else if (H.enemyAttackNow && !p.defeated) {
                    H.enemyAttackNow(st, be, p, be.damage, be.horror);
                }
            });
        }
        if (st.act.stage === 3 && living(st).every(function(p) { return p.resigned; })) { if (H.endGame) H.endGame(st, 'R1'); }
    };
    sc.hooks.enemyDefeated = function(st, ctx) {
        var e = ctx && ctx.enemy; if (!e) return;
        if (String(e.key) === RED) { st.flags.owRedGloved = false; log(st, '红手套男人被击败并从游戏中移除。'); }
        if (e.hollowOnDefeat) { addHollow(st, st.inv || living(st)[0] || {}, { cardId: e.cardId, name: e.name }); log(st, '魔像被击败，其卡牌放在一边成为空洞。'); }
    };
    sc.hooks.enemyPhaseEnd = function(st) {
        var re = (st.enemies || []).filter(function(e) { return String(e.key) === REASSEMBLER && e.ready !== false; })[0];
        if (!re || !H.spawnEnemy) return;
        var p = living(st)[0]; if (!p) return;
        var top = p.deck && p.deck.length ? p.deck.shift() : null;
        var c = top ? ((E.CARDS || {})[top] || {}) : {};
        var g = H.spawnEnemy(st, 'golem', re.location);
        if (g) {
            g.name = c.name || '魔像'; g.cardId = top || 'golem'; g.story = true;
            g.fight = 1; g.evade = 1; g.health = 1; g.damage = 1; g.horror = 0;
            g.hunter = true; g.traits = '怪物. 域外'; g.hollowOnDefeat = true;
            log(st, '牌库顶「' + (g.name || '卡牌') + '」正面朝下生成在原生质重组者所在地点，成为魔像。');
        }
    };
    sc.hooks.choiceResolved = function(st, p) {
        var c = st.pendingChoice;
        if (!c) return false;
        if (c.id === 'owSwapKind') {
            var kind = String(c.choice);
            var opts = [];
            if (kind === 'mini') {
                (st.flags.owMinis || []).forEach(function(m) { opts.push({ key: m.uid, label: (m.kind === 'decoy' ? '诱饵' : '城墟') + ' ' + (m.pos || '?') }); });
            } else {
                (st.flags.owShadows || []).forEach(function(sh, i) { opts.push({ key: String(i), label: '阴影 ' + (sh.pos || '?') }); });
            }
            st.pendingChoice = { id: 'owSwapA', inv: c.inv, invName: c.invName, title: '选择第一项', text: '选择要交换的第一项。', data: { kind: kind }, options: opts };
            return true;
        }
        if (c.id === 'owSwapA') {
            var opts2 = (c.options || []).filter(function(o) { return String(o.key) !== String(c.choice); });
            st.pendingChoice = { id: 'owSwapB', inv: c.inv, invName: c.invName, title: '选择第二项', text: '选择要交换的第二项。', data: { kind: c.data.kind, a: String(c.choice) }, options: opts2 };
            return true;
        }
        if (c.id === 'owSwapB') {
            var akey = String(c.data.a), bkey = String(c.choice);
            if (c.data.kind === 'mini') {
                var ma = (st.flags.owMinis || []).filter(function(m) { return String(m.uid) === akey; })[0];
                var mb = (st.flags.owMinis || []).filter(function(m) { return String(m.uid) === bkey; })[0];
                if (ma && mb) { var tp = ma.pos; ma.pos = mb.pos; mb.pos = tp; log(st, '交换了两张迷你卡的位置。'); }
            } else {
                var sa = (st.flags.owShadows || [])[Number(akey)], sb = (st.flags.owShadows || [])[Number(bkey)];
                if (sa && sb) { var tl = sa.locId; sa.locId = sb.locId; sb.locId = tl; log(st, '交换了两个阴影地点的位置。'); }
            }
            st.pendingChoice = null;
            return true;
        }
        if (c.id === 'owLook47X') {
            var x = Math.max(1, Number(c.choice) || 1), who = pget(st, c.inv);
            if (who) who.resources = Math.max(0, (Number(who.resources) || 0) - x);
            var mopts = [];
            (st.flags.owMinis || []).forEach(function(m) { mopts.push({ key: m.uid, label: (m.kind === 'decoy' ? '诱饵' : '城墟') + ' ' + (m.pos || '?') }); });
            st.pendingChoice = { id: 'owLook47Mini', inv: c.inv, invName: c.invName, title: '选择迷你卡', text: '查看其背面（不揭露）。', data: { x: x }, options: mopts };
            return true;
        }
        if (c.id === 'owLook47Mini') {
            var mm = (st.flags.owMinis || []).filter(function(m) { return String(m.uid) === String(c.choice); })[0];
            if (mm) {
                if (mm.kind === 'decoy') log(st, '查看迷你卡：诱饵。');
                else {
                    var shp = (st.flags.owShadows || []).filter(function(s) { return s.pos === mm.pos; })[0];
                    var ml = shp && loc(st, shp.locId);
                    log(st, '查看迷你卡：' + (ml ? ml.name : '未知城墟'));
                }
            }
            st.pendingChoice = null;
            return true;
        }
        if (c.id === 'owLook48') {
            if (String(c.choice) === 'deck') {
                var top = (st.flags.owDeck || [])[0];
                var tc = (E.CARDS || {})[top] || {};
                log(st, '异界牌库顶是：' + (tc.name || top || '无牌'));
            } else {
                var ix = Number(String(c.choice).replace('sh', ''));
                var sh = (st.flags.owShadows || [])[ix];
                var sl = sh && loc(st, sh.locId);
                log(st, '阴影地点是：' + (sl ? sl.name : '无'));
            }
            st.pendingChoice = null;
            return true;
        }
        if (c.id !== 'owHollowHand' && c.id !== 'owHollowAsset') return false;
        var inv = pget(st, c.inv || (p && p.id));
        var ix = Number(c.choice);
        if (inv && c.id === 'owHollowHand' && inv.hand && ix >= 0 && ix < inv.hand.length) {
            var cid = inv.hand.splice(ix, 1)[0];
            addHollow(st, inv, (E.CARDS || {})[cid] || { cardId: cid, name: cid });
        } else if (inv && c.id === 'owHollowAsset' && inv.assets && ix >= 0 && ix < inv.assets.length) {
            var a = inv.assets.splice(ix, 1)[0];
            addHollow(st, inv, { cardId: a.cardId || a.key, name: a.name || a.cardId });
        }
        st.pendingChoice = null;
        return true;
    };

    sc.hooks.setup = function(st) {
        st.flags = st.flags || {};
        st.flags.owMinis = []; st.flags.owHollows = []; st.flags.owMiniSeq = 0; st.flags.owShadows = []; st.flags.owDeck = [];
        st.flags.owLairRevealed = false; st.flags.owRedGloved = false;
        st.locations = JSON.parse(JSON.stringify(BASE));
        Object.keys(st.locations).forEach(function(id) { if (String(id).indexOf('extra') >= 0) st.locations[id].inPlay = false; });
        addCityLoc(st, '09689', LAIR);
        CITY.forEach(function(c) { addCityLoc(st, c, P(c)); });
        addCityLoc(st, '09750', CLIFFS[0]); addCityLoc(st, '09750', CLIFFS[1]);
        var all = [LAIR, CLIFFS[0], CLIFFS[1]].concat(CITY.map(P));
        all.forEach(function(id) { if (loc(st, id)) { loc(st, id).inPlay = false; loc(st, id).revealed = false; } });
        // 官方异界牌库：城墟在上，巢穴与两处疯狂悬崖在下。
        var cities = shuffle(CITY.map(P));
        if (countP(st) === 1) cities = cities.slice(2);
        else if (countP(st) === 2) cities = cities.slice(1);
        st.flags.owDeck = cities.concat(shuffle([LAIR, CLIFFS[0], CLIFFS[1]]));
        ['L', 'M', 'R'].forEach(function(pos) { putShadow(st, pos); });
        st.start = COURT; living(st).forEach(function(p) { p.location = COURT; });
        buildEncounter(st);
        // 宫廷周围四张迷你卡：一诱饵 + L/M/R 城墟。
        addMini(st, 'decoy', 'U', null, COURT);
        ['L', 'M', 'R'].forEach(function(pos) { addMini(st, 'city', pos, null, COURT); });
        addAliki(st);
        if (st.campaign && st.campaign.flags && st.campaign.flags.blewWhistle) addAliki(st);
        var nem = H.spawnEnemy ? H.spawnEnemy(st, NEMESIS, LAIR) : null;
        if (nem) { nem.inPlay = false; nem.shadow = true; }
        st.actDefs = JSON.parse(JSON.stringify(sc.act));
        st.act.stage = 1; st.act.cardId = '09685'; st.act.label = '第1幕 · 穿越域外之地'; st.act.clues = 0;
        st.agenda.stage = 1; st.agenda.doom = 0; st.agenda.max = 5; st.agenda.cardId = '09682'; st.agenda.label = '议程1 · 异界恐惧'; st.agenda.stages = JSON.parse(JSON.stringify(sc.agenda));
        log(st, '不留痕迹：域外来客之廷，三张阴影地点已布置。');
    };
    sc.setup = [
        { op: 'log', text: '每位调查员从域外来客之廷开始；将域外来客之巢与疯狂悬崖置于异界牌库底部，三张城墟洗混后作为 L/M/R 阴影地点。' },
        { op: 'log', text: '宫廷周围放置 1 张诱饵与 L/M/R 三张城墟迷你卡；拟态克星放在域外来客之巢，正面朝下。' }
    ];
})();
