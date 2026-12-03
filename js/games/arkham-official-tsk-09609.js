/* 猩红钥匙《如履薄冰 / On Thin Ice》09609 手工化 1:1。
   依据：官方卡面 09609–09634b、Campaign Guide 阿拉斯加篇。
   核心：安克雷奇/费尔班克斯 + 三片荒野 + 三片外围荒地；玄丧之镜稳定/不稳定；
   三张议程背面的空洞；真实形态第二幕背面才隐匿登场；四形态按副标题接替；
   索恩剧情支援/敌人双面；09632/09633 自定义遭遇与 09609 混沌袋。 */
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
    var THORNE = '09625a', BEAR = '09631', ICE = '09632', SNOW = '09633';

    function log(st, s) { if (H.log) H.log(st, s); }
    function living(st) { return (st.players || []).filter(function(p) { return !p.defeated && !p.resigned; }); }
    function countP(st) { return Math.max(1, living(st).length); }
    function pget(st, id) { return (st.players || []).filter(function(p) { return String(p.id) === String(id); })[0] || null; }
    function loc(st, id) { return (st.locations || {})[id] || null; }
    function flags(st) { st.flags = st.flags || {}; return st.flags; }
    function shadows(st) { return flags(st).tiShadows || (flags(st).tiShadows = []); }
    function minis(st) { return flags(st).tiMinis || (flags(st).tiMinis = []); }
    function hollows(st) { return flags(st).tiHollows || (flags(st).tiHollows = []); }
    function miniAt(st, lid) { return minis(st).filter(function(m) { return String(m.loc) === String(lid); }); }
    function shadowByKey(st, key) { return shadows(st).filter(function(s) { return String(s.shadowKey) === String(key); })[0] || null; }
    function isWild(st, lid) { var l = loc(st, lid); return !!(l && /荒野|Wilderness/i.test(String(l.traits || ''))); }
    function tryWild(st) { return WILD.filter(function(id) { return loc(st, id) && loc(st, id).inPlay !== false; }); }
    function inPlayWildNames(st) { return tryWild(st).map(function(id) { return loc(st, id).name; }).join('、'); }
    function cardOf(id) { return (E.CARDS || {})[id] || {}; }
    function cardName(id) { var c = cardOf(id); return c.name || String(id); }
    function cardXP(id) { var c = cardOf(id); return Number(c.xp) || Number(c.cost) || 0; }
    function cardTraits(id) { return String(cardOf(id).traits || ''); }
    function isWeakness(id) { return /弱点|Weakness/i.test(cardTraits(id)) || /弱点|Weakness/i.test(String(cardOf(id).type || '')); }
    function isAssetCard(id) { return /支援|Asset/i.test(String(cardOf(id).type || '')) || !!(cardOf(id).health || cardOf(id).sanity || cardOf(id).slots); }
    function traverse(st, from, max) {
        var seen = {}, out = [], q = [[from, 0]];
        while (q.length) {
            var cur = q.shift(), id = cur[0], d = cur[1];
            if (seen[id] || d > max) continue;
            seen[id] = 1; out.push(id);
            var l = loc(st, id); if (!l) continue;
            (l.links || []).forEach(function(n) { if (!seen[n] && loc(st, n) && loc(st, n).inPlay !== false) q.push([n, d + 1]); });
        }
        return out;
    }
    function nearestWild(st, from) {
        var pool = tryWild(st), best = pool[0], bestD = 999;
        pool.forEach(function(id) {
            var d = traverse(st, from, 99).indexOf(id);
            d = d < 0 ? 99 : d;
            if (d < bestD) { bestD = d; best = id; }
        });
        return best;
    }
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function spendCluesAt(st, lid, n) {
        var here = living(st).filter(function(p) { return p.location === lid; });
        var total = here.reduce(function(s, p) { return s + (Number(p.clues) || 0); }, 0);
        if (total < n) return false;
        var left = n;
        here.forEach(function(p) {
            if (left <= 0) return;
            var take = Math.min(Number(p.clues) || 0, left);
            p.clues = (Number(p.clues) || 0) - take; left -= take;
        });
        return true;
    }
    function cluesAt(st, lid) {
        return living(st).filter(function(p) { return p.location === lid; })
            .reduce(function(s, p) { return s + (Number(p.clues) || 0); }, 0);
    }
    function assetList(inv) { return Array.isArray(inv.assets) ? inv.assets : (inv.assets = []); }
    function assetId(v) { return typeof v === 'string' ? v : String((v && (v.cardId || v.id)) || ''); }
    function removeAssetAt(inv, idx) { assetList(inv).splice(idx, 1); }
    function hollowEligible(st, inv) {
        var out = [];
        assetList(inv).forEach(function(v, i) {
            var id = assetId(v);
            if (!id || !isAssetCard(id) || isWeakness(id)) return;
            out.push({ key: 'a:' + i, label: '场上：' + cardName(id), cardId: id, owner: inv.id, assetIndex: i });
        });
        (inv.hand || []).forEach(function(id, i) {
            if (!id || isWeakness(id)) return;
            out.push({ key: 'h:' + i, label: '手中：' + cardName(id), cardId: id, owner: inv.id, handIndex: i });
        });
        return out;
    }
    function addHollow(st, inv, cardId, label) {
        if (!cardId) return;
        hollows(st).push({ cardId: cardId, name: cardName(cardId), owner: inv ? inv.id : null, ownerName: inv ? inv.name : '队伍', xp: cardXP(cardId), source: label || '空洞' });
        flags(st).tiHollowedThisRoundBy = inv ? inv.id : null;
    }
    function hollowFromHand(st, inv, pickTop) {
        if (!inv || !(inv.hand || []).length) return false;
        var idx = -1;
        (inv.hand || []).forEach(function(id, i) {
            if (idx >= 0 || !id || isWeakness(id)) return;
            if (pickTop || idx < 0) idx = i;
        });
        if (idx < 0) return false;
        var id = inv.hand.splice(idx, 1)[0];
        addHollow(st, inv, id, '手牌');
        log(st, inv.name + ' 将手牌 ' + cardName(id) + ' 放一边，作为空洞');
        return true;
    }
    function hollowFromDeckTop(st, inv) {
        if (!inv || !(inv.deck || []).length) return false;
        var id = inv.deck.shift();
        if (!id || isWeakness(id)) { inv.discard = inv.discard || []; inv.discard.push(id); return false; }
        addHollow(st, inv, id, '牌库顶');
        log(st, inv.name + ' 查看牌库顶：' + cardName(id) + '，放一边作为空洞');
        return true;
    }
    function removeCardEverywhere(inv, id) {
        ['deck', 'hand', 'discard'].forEach(function(k) {
            if (!Array.isArray(inv[k])) return;
            inv[k] = inv[k].filter(function(x) { return x !== id; });
        });
        assetList(inv).forEach(function(v, i) { if (assetId(v) === id) removeAssetAt(inv, i); });
    }
    function runTestsForAll(st, stat, diff, onFail, where) {
        var list = living(st).filter(function(p) { return !where || where(p); }).slice();
        function next() {
            var inv = list.shift();
            if (!inv) return;
            if (inv.defeated || inv.resigned) { next(); return; }
            H.runTestThen(st, stat, diff, Math.random, { inv: inv }, function(ok, margin) {
                if (!ok) onFail(inv, margin);
                if (list.length) next();
            });
        }
        next();
    }
    function betterStat(inv, a, b) {
        var sa = Number((inv.stats || {})[a]) || 0, sb = Number((inv.stats || {})[b]) || 0;
        return sb > sa ? b : a;
    }
    function allAllies(inv) { return assetList(inv).filter(function(v) { return /盟友|Ally/i.test(cardTraits(assetId(v))); }); }

    function startIceChoice(st) {
        var q = flags(st).tiIceFailQueue || [];
        while (q.length) {
            var item = q[0], inv = pget(st, item.invId);
            if (!inv || inv.defeated || inv.resigned) { q.shift(); continue; }
            st.pendingChoice = {
                id: 'tiIceChoice', inv: null, anyOwner: true,
                title: '冰层破裂 · 选择 1 点后果',
                text: inv.name + ' 还需处理 ' + item.left + ' 点差值：受到 1 点伤害、受到 1 点恐惧，或失去 1 个行动。',
                options: [
                    { key: 'damage', label: '受到 1 点伤害' },
                    { key: 'horror', label: '受到 1 点恐惧' },
                    { key: 'action', label: '失去 1 个行动' }
                ],
                data: { invId: inv.id }
            };
            return;
        }
        flags(st).tiIceFailQueue = [];
    }
    function resolveIceChoice(st, p) {
        var q = flags(st).tiIceFailQueue || [];
        var item = q[0];
        if (!item) return;
        var inv = pget(st, item.invId);
        if (inv) {
            if (p.choice === 'damage') H.takeDamage(st, inv, 1, { direct: true });
            else if (p.choice === 'horror') H.takeHorror(st, inv, 1, { direct: true });
            else inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
            item.left -= 1;
        }
        if (!inv || item.left <= 0) q.shift();
        st.pendingChoice = null;
        startIceChoice(st);
    }

    // ---------- 空洞与议程背面 ----------
    function startHollowChoice(st, idx, source) {
        var list = living(st).slice();
        var f = flags(st);
        f.tiHollowIdx = idx;
        if (idx >= list.length) { f.tiAgendaHollowDone = true; st.pendingChoice = null; return; }
        var inv = list[idx];
        var opts = hollowEligible(st, inv);
        if (!opts.length) { startHollowChoice(st, idx + 1, source); return; }
        st.pendingChoice = {
            id: 'tiAgendaHollow', inv: inv.id, invName: inv.name, anyOwner: true,
            title: '议程背面 · 选择一张盟友或道具作为空洞',
            text: inv.name + '：从手牌或场上选择一张盟友/道具，放一边作为空洞。',
            options: opts, data: { source: source || 'agenda', idx: idx }
        };
    }
    function resolveHollowChoice(st, p) {
        var inv = pget(st, p.inv), key = String(p.choice || (p.choices && p.choices[0]) || '');
        if (!inv || !key) return;
        var ix = Number(key.slice(2)) || 0;
        if (key.indexOf('a:') === 0) {
            var v = assetList(inv)[ix];
            if (v) { var cid = assetId(v); removeAssetAt(inv, ix); addHollow(st, inv, cid, '场上'); }
        } else if (key.indexOf('h:') === 0) {
            var id = inv.hand[ix];
            if (id) { inv.hand.splice(ix, 1); addHollow(st, inv, id, '手牌'); }
        }
        var idx = Number(flags(st).tiHollowIdx) || 0;
        startHollowChoice(st, idx + 1, p.data && p.data.source);
    }
    function resolveAgenda3(st) {
        var list = hollows(st).slice();
        flags(st).tiHollowsRemoved = (flags(st).tiHollowsRemoved || []).concat(list);
        flags(st).tiHollows = [];
        var exiled = [];
        living(st).forEach(function(inv) {
            var own = list.filter(function(h) { return String(h.owner) === String(inv.id); });
            own.sort(function(a, b) { return (b.xp || 0) - (a.xp || 0); });
            if (own[0]) {
                exiled.push({ inv: inv.name, card: own[0].name, xp: own[0].xp });
                removeCardEverywhere(inv, own[0].cardId);
            }
        });
        flags(st).tiExile = exiled;
        flags(st).tiExistenceErased = true;
        log(st, '议程三背面：移除所有空洞，收齐本场景的空洞，并记录“存在抹除”。');
        H.endGame(st, 'R4', (sc.resolutions.R4 || {}).text);
    }

    // ---------- 玄丧之镜 ----------
    function glassKey(st) { return (st.keys || []).filter(function(k) { return k.key === GLASS; })[0] || null; }
    function glassAsset(st) { return (st.storyAssets || []).filter(function(a) { return a.key === 'tiSableGlass'; })[0] || null; }
    function addGlass(st) {
        if (glassKey(st)) return;
        st.keys = st.keys || [];
        st.keys.push({
            key: GLASS, cardId: GLASS, label: '玄丧之镜', name: '玄丧之镜',
            location: MINE, holder: null, side: 'stable',
            text: '稳定面：Shift 查看本地每张隐匿迷你卡的已揭示面，然后翻到不稳定面。不稳定面：每位调查员将手中印刷费用最高的非弱点卡作为空洞，然后翻回稳定面。'
        });
        st.storyAssets = st.storyAssets || [];
        st.storyAssets.push({
            key: 'tiSableGlass', cardId: GLASS, name: '玄丧之镜', story: true, global: true,
            controller: null, side: 'stable', text: '稳定/不稳定双面钥匙。持有者所在地点可执行 Shift。'
        });
        log(st, '获得玄丧之镜（稳定面）。');
    }
    function syncGlassAsset(st) {
        var k = glassKey(st), sa = glassAsset(st);
        if (!k || !sa) return;
        if (k.side) sa.side = k.side;
        if (k.holder != null) sa.controller = k.holder;
    }
    function glassStableShift(st, inv) {
        var k = glassKey(st), sa = glassAsset(st);
        if (!k || k.side !== 'stable') return { text: '玄丧之镜不在稳定面。' };
        if (k.lastRound === Number(st.round)) return { ok: false, text: '本回合已经使用过 Shift。' };
        var peeked = miniAt(st, inv.location).map(function(m) { return m.name || cardName(m.cardId); });
        k.lastRound = Number(st.round);
        k.side = 'unstable'; if (sa) sa.side = 'unstable';
        log(st, inv.name + ' Shift 玄丧之镜：查看本地隐匿迷你卡' + (peeked.length ? '（' + peeked.join('、') + '）' : '（本地没有）') + '，翻到不稳定面。');
        return { text: '查看 ' + (peeked.length || 0) + ' 张迷你卡，翻到不稳定面。' };
    }
    function glassUnstableShift(st, inv) {
        var k = glassKey(st), sa = glassAsset(st);
        if (!k || k.side !== 'unstable') return { text: '玄丧之镜不在不稳定面。' };
        if (k.lastRound === Number(st.round)) return { ok: false, text: '本回合已经使用过 Shift。' };
        var any = false;
        living(st).forEach(function(p) {
            var best = -1, bestCost = -1;
            (p.hand || []).forEach(function(id, i) {
                if (!id || isWeakness(id)) return;
                var c = Number(cardOf(id).cost) || 0;
                if (c > bestCost) { bestCost = c; best = i; }
            });
            if (best >= 0) {
                var id = p.hand.splice(best, 1)[0];
                addHollow(st, p, id, '玄丧之镜');
                any = true;
            }
        });
        k.lastRound = Number(st.round);
        k.side = 'stable'; if (sa) sa.side = 'stable';
        log(st, inv.name + ' Shift 玄丧之镜：' + (any ? '每位调查员将手中印刷费用最高的非弱点卡作为空洞' : '没有可放的牌') + '，翻回稳定面。');
        return { text: '不稳定面结算完成，翻回稳定面。' };
    }

    // ---------- 迷你卡与真实形态 ----------
    function makeMini(st, cardId, lid, extra) {
        var m = { cardId: cardId, name: cardName(cardId), loc: lid, revealed: false, peeked: false };
        if (extra) Object.assign(m, extra);
        minis(st).push(m);
        return m;
    }
    function makeShadow(st, cardId, lid, extra) {
        var s = { shadowKey: 'tiShadow' + (++flags(st).tiShadowSeq), cardId: cardId, name: cardName(cardId), loc: lid, revealed: false };
        if (extra) Object.assign(s, extra);
        shadows(st).push(s);
        return s;
    }
    function concealEnemy(st, enemy, count, opts) {
        if (!enemy) return;
        var lid = enemy.location;
        var s = makeShadow(st, enemy.key || enemy.cardId, lid, { enemy: true, isTrueForm: !!(opts && opts.trueForm) });
        st.enemies = (st.enemies || []).filter(function(e) { return e.id !== enemy.id; });
        for (var i = 0; i < count; i++) {
            var formKey = (opts && opts.formKeys && opts.formKeys[i % opts.formKeys.length]) || null;
            makeMini(st, formKey || ('tiDecoy' + i), lid, { decoy: true, formKey: formKey || null, shadowKey: s.shadowKey, order: i });
        }
        if (opts && opts.trueForm) flags(st).tiTrueFormShadow = s.shadowKey;
        log(st, enemy.name + ' 被隐匿：' + count + ' 张迷你卡放在 ' + (loc(st, lid) ? loc(st, lid).name : lid) + '。');
        return s;
    }
    function spawnTrueForm(st) {
        if (flags(st).tiTrueFormSpawned) return;
        var wilds = tryWild(st);
        if (!wilds.length) return;
        var start = wilds[0];
        var e = H.spawnEnemy(st, TRUE_FORM, start);
        if (!e) return;
        e.tiTrueForm = true;
        flags(st).tiTrueFormSpawned = true;
        flags(st).tiTrueFormExposed = false;
        flags(st).tiFormIndex = 0;
        // 真实形态 + 4 张诱饵，尽量平均分到每片在场荒野。
        var s = makeShadow(st, TRUE_FORM, start, { enemy: true, isTrueForm: true });
        st.enemies = (st.enemies || []).filter(function(x) { return x.id !== e.id; });
        var deck = [{ cardId: TRUE_FORM, enemy: true }];
        for (var i = 0; i < 4; i++) deck.push({ cardId: 'tiDecoy' + i, decoy: true, formKey: FORMS[i] });
        deck.forEach(function(card, i) {
            var lid = wilds[i % wilds.length];
            var m = { cardId: card.cardId, name: card.enemy ? '真实形态' : '虚空奇美拉（诱饵）', loc: lid, revealed: false, peeked: false, decoy: !!card.decoy, formKey: card.formKey || null, shadowKey: s.shadowKey, order: i };
            minis(st).push(m);
        });
        flags(st).tiTrueFormShadow = s.shadowKey;
        // 有侦察报告的地点，查看该地点刚放的迷你卡已揭示面。
        Object.keys(flags(st).tiReports || {}).forEach(function(lid) {
            var list = miniAt(st, lid);
            if (list.length) list[0].peeked = true;
        });
        log(st, '第二幕背面：真实形态进入阴影（隐匿 4），5 张迷你卡已尽量平均放到 ' + inPlayWildNames(st) + '。');
    }
    function hasOtherForm(st) {
        return (st.enemies || []).some(function(e) { return e && e.health > 0 && FORMS.indexOf(e.key) >= 0; });
    }
    function spawnFormForMini(st, m) {
        var key = m.formKey;
        if (!key || FORMS.indexOf(key) < 0) key = FORMS[(Number(flags(st).tiFormIndex) || 0) % 4];
        flags(st).tiFormIndex = (Number(flags(st).tiFormIndex) || 0) + 1;
        var e = H.spawnEnemy(st, key, m.loc);
        if (e) { e.tiForm = true; log(st, '诱饵翻开：' + e.name + ' 在 ' + ((loc(st, m.loc) || {}).name || m.loc) + ' 生成。'); }
        return e;
    }
    function revealShadow(st, s) {
        if (!s) return;
        shadows(st).splice(shadows(st).indexOf(s), 1);
        var e = H.spawnEnemy(st, s.cardId, s.loc);
        if (s.isTrueForm) {
            flags(st).tiTrueFormExposed = true;
            flags(st).tiTrueFormId = e ? e.id : null;
            if (e) e.tiTrueForm = true;
            log(st, '真实形态被揭露！');
            if (Number(st.act && st.act.stage) === 3) H.advanceAct(st);
        }
        return e;
    }
    function removeMiniWithDecoy(st, m) {
        if (!m) return null;
        minis(st).splice(minis(st).indexOf(m), 1);
        if (m.enemy || m.cardId === TRUE_FORM) {
            var s = shadowByKey(st, m.shadowKey) || shadowByKey(st, flags(st).tiTrueFormShadow);
            if (s && s.isTrueForm) { revealShadow(st, s); return null; }
            if (s) { revealShadow(st, s); return null; }
            var trueE = (st.enemies || []).filter(function(e) { return e.key === TRUE_FORM; })[0];
            if (trueE) flags(st).tiTrueFormExposed = true;
            return null;
        }
        return spawnFormForMini(st, m);
    }
    function revealMiniAt(st, lid) {
        var m = miniAt(st, lid).filter(function(x) { return !x.revealed; })[0];
        if (!m) return null;
        m.revealed = true;
        if (m.decoy) return spawnFormForMini(st, m);
        return removeMiniWithDecoy(st, m);
    }

    // ---------- 地点 ----------
    sc.locations = sc.locations || {};
    function defLoc(id, name, clues, shroud, traits, text, extra) {
        sc.locations[id] = Object.assign({ id: id, cardId: id.split('_').pop(), name: name, clues: clues, shroud: shroud, traits: traits, text: text, links: [], inPlay: true, revealed: true }, extra || {});
    }
    defLoc(ANC, '安克雷奇', 1, 2, '城市', '行动：从一边取回一张空洞，其拥有者抽 1 张牌。行动：辞行（结束本场景）。');
    defLoc(FAI, '费尔班克斯', 0, 2, '城市', '反应：当你在此地抽到危险遭遇卡时，你可以花费 2 资源取消它。');
    defLoc(MST, '山间溪流', 1, 1, '荒野', '进入时：意志(1)或敏捷(1)检定，失败受到 1 点伤害。在此地取得最后 1 条线索后，将三片外围荒野放入场上。');
    defLoc(LAK, '冰封湖面', 2, 3, '荒野', '在你于本地进行检定时揭示混乱标记：若为符号标记，弃 1 张手牌或受到 1 点恐惧。');
    defLoc(ROAD, '偏远小路', 2, 3, '荒野', '你在此地抽到的第一张危险遭遇卡获得涌势。');
    defLoc(OUTPOST, '被遗忘的哨站', 1, 4, '荒野', '行动：抽 3 张牌。每场游戏限一次。');
    defLoc(LODGE, '猎人小屋', 1, 4, '荒野', '进入时：意志(3)或智力(3)检定，失败受到 1 点伤害。怪物进入时受到 1 点伤害。');
    defLoc(MINE, '废弃金矿', 0, 6, '荒野', '行动：揭示混乱标记，直到揭示非符号标记；每揭示 1 个符号标记，你获得 2 资源。若没有符号，获得 4 资源并在本地放 1 个枯竭标记。');
    defLoc(LAIR, '域外来客之巢', 2, 4, '异界', '真实形态在此地时，其战斗与闪避各 -1。此地点只与真实形态所在地点单向连接。');
    sc.locations[ANC].links = [FAI]; sc.locations[FAI].links = [ANC].concat(WILD.slice());
    WILD.forEach(function(id) { sc.locations[id].links = [FAI]; });
    OUTER.forEach(function(id) { sc.locations[id].links = [MST]; });
    sc.locations[LAIR].links = [];

    // ---------- 敌人 ----------
    function defEnemy(id, name, fight, evade, health, damage, horror, traits, extra) {
        var def = Object.assign({ cardId: id, key: id, name: name, fight: fight, evade: evade, health: health, damage: damage, horror: horror, traits: traits, text: '' }, extra || {});
        E.ENEMIES[id] = def;
        return def;
    }
    defEnemy(THORNE, '索恩', 4, 4, 6, 2, 1, '人形. 同志会. 精英', {
        hunter: true, retaliate: true, healthBonusPerInvestigator: 2, victory: 0,
        afterDefeat: true, onAttackHeal: true, keyTransform: true,
        text: '猎手，反击。+2 生命/人。抽到危险诡计时变换附属钥匙。被击败时若玄丧之镜附属索恩，转给任意调查员。'
    });
    defEnemy(TRUE_FORM, '真实形态', 4, 4, 4, 1, 1, '怪物. 虚空奇美拉. 精英', {
        massive: true, concealed: 4, spawn: true, victory: 1,
        text: '庞大，隐匿 4，生成时使用 4 张诱饵迷你卡。真实形态被揭露后推进第三幕。在域外来客之巢且该地没有线索时，战斗与闪避各 -1。'
    });
    defEnemy(FORMS[0], '虚空奇美拉·裂喙', 4, 2, 2, 3, 1, '怪物. 虚空奇美拉', {
        hunter: true, retaliate: true, healthBonusPerInvestigator: 1,
        patrolTarget: function(st) {
            return tryWild(st).slice().sort(function(a, b) {
                var na = living(st).filter(function(p) { return p.location === a; }).length;
                var nb = living(st).filter(function(p) { return p.location === b; }).length;
                return nb - na;
            });
        },
        text: '猎手，反击。巡逻——向调查员最多的荒野地点移动。+1 生命/人。'
    });
    defEnemy(FORMS[1], '虚空奇美拉·裂耳', 3, 4, 3, 1, 3, '怪物. 虚空奇美拉', {
        alert: true, hunter: true, healthBonusPerInvestigator: 1,
        text: '警戒，猎手。+1 生命/人。'
    });
    defEnemy(FORMS[2], '虚空奇美拉·噬血', 3, 3, 4, 1, 2, '怪物. 虚空奇美拉', {
        hunter: true, healthBonusPerInvestigator: 1,
        text: '猎手。+1 生命/人。攻击后：查看牌库顶；若非弱点，放一边作为空洞，并治疗自身印刷费用点伤害。'
    });
    defEnemy(FORMS[3], '虚空奇美拉·地狱犬', 4, 4, 2, 2, 1, '怪物. 虚空奇美拉', {
        hunter: true, alert: true, retaliate: true, healthBonusPerInvestigator: 1, conditionalKeywords: true,
        text: '猎手。+1 生命/人。若有调查员拥有空洞，获得警戒与反击。'
    });
    defEnemy(BEAR, '饥饿的灰熊', 4, 2, 3, 2, 0, '生物. 怪物', {
        hunter: true, retaliate: true, spawnNearestTrait: '荒野', cannotEnterNonWild: true,
        text: '猎手，反击。生成在最近的荒野。不能进入非荒野地点；移动时跳过连接的非荒野地点。'
    });
    sc.enemies = {};
    [THORNE, TRUE_FORM].concat(FORMS).concat([BEAR]).forEach(function(id) {
        sc.enemies[id] = Object.assign({}, E.ENEMIES[id], { cardId: id, key: id });
    });
    sc.boss = null; sc.bossRef = TRUE_FORM;

    // ---------- 幕与议程 ----------
    sc.act = [
        { stage: 1, cardId: '09613', name: '寻找玄丧之镜', label: '第1幕 · 寻找玄丧之镜', clues: 3, autoAdvance: false,
          text: '只有废弃金矿的调查员可以团队花费 3 条线索推进。推进后取得玄丧之镜。',
          action: { label: '在废弃金矿花费 3 条线索推进', use: function(st) { return H.advanceAct(st); } } },
        { stage: 2, cardId: '09614', name: '如果它会流血……', label: '第2幕 · 如果它会流血……', clues: 0, autoAdvance: false,
          text: '荒野地点的调查员可以团队花费 1 条线索，在该地点放置 1 个侦察报告（每个荒野限 1 个）。任意轮结束时可以推进。',
          action: { label: '本轮结束，推进第2幕', use: function(st) { return H.advanceAct(st); } } },
        { stage: 3, cardId: '09615a', name: '夜魇游荡', label: '第3幕 · 夜魇游荡', clues: 0, autoAdvance: false,
          text: '真实形态被揭露后推进。',
          action: { label: '真实形态已揭露，推进第3幕', use: function(st) { return H.advanceAct(st); } } },
        { stage: 4, cardId: '09616', name: '最后一刻', label: '第4幕 · 最后一刻', clues: 0, autoAdvance: false,
          text: '真实形态所在地点与域外来客之巢单向连接。击败真实形态后，按索恩的状态结算 R1/R2/R3。',
          action: { label: '击败真实形态，结算', use: function(st) { return H.advanceAct(st); } } }
    ];
    sc.agenda = [
        { doom: 7, cardId: '09610', label: '议程1 · 失落与遗忘', text: '背面：每位调查员选择手中或场上一张盟友/道具，放一边作为空洞。' },
        { doom: 6, cardId: '09611', label: '议程2 · 虚空之眼', text: '背面：每位调查员选择手中或场上一张盟友/道具，放一边作为空洞。' },
        { doom: 5, cardId: '09612', label: '议程3 · 灭绝', terminal: true, text: '背面：移除所有空洞，收齐本场景移除的空洞，每位调查员放逐自己印刷经验值最高的空洞，记录“存在抹除”，进入 R4。' }
    ];
    sc.resolutions = {
        R1: { title: 'R1', text: '索恩作为剧情支援生还。你们带着玄丧之镜离开阿拉斯加，但索恩知道你们做了什么。' },
        R2: { title: 'R2', text: '索恩作为敌人被击败。你们夺回玄丧之镜，但同志会不会忘记。' },
        R3: { title: 'R3', text: '索恩不在场。你们击败真实形态，却无法确认索恩的下落。' },
        R4: { title: 'R4', text: '议程三完成：存在抹除。所有空洞被移除，每位调查员放逐自己印刷经验值最高的空洞，同名卡从牌库移除。' }
    };
    sc.setup = [{ op: 'log', text: '09609：安克雷奇开局；三片荒野随机布置在费尔班克斯周围；外围荒野与巢穴先放在一边；真实形态在第二幕背面才隐匿登场。' }];
    sc.fidelity = 'manual';
    sc.how = '手工化 1:1：五地点开局、三荒野随机连接、三议程背面空洞、四幕、真实形态与四形态、索恩双面、玄丧之镜双面、09632/09633 与 09609 混沌袋。';
    sc.start = ANC;

    // ---------- 遭遇 ----------
    sc.encounters = [
        { key: '09632', cardId: '09632', name: '冰层破裂', traits: '危险. 诡计', custom: 'tiCrackingIce', quantity: 3 },
        { key: '09633', cardId: '09633', name: '积雪崩坍', traits: '危险. 诡计', custom: 'tiSnowslide', quantity: 2 },
        { key: '09631', cardId: '09631', name: '饥饿的灰熊', traits: '生物. 怪物', enemy: BEAR, quantity: 1 },
        { key: '09737', cardId: '09737', name: '刺骨寒风', traits: '危险. 诡计', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } }, quantity: 2 },
        { key: '09734', cardId: '09734', name: '雪盲', traits: '危险. 诡计', test: { stat: 'int', difficulty: 3, fail: { damage: 1 } }, quantity: 2 },
        { key: '09716a', cardId: '09716a', name: '同志会打手', traits: '人形. 同志会', enemy: '09716a', quantity: 1 },
        { key: '09716b', cardId: '09716b', name: '同志会打手', traits: '人形. 同志会', enemy: '09716b', quantity: 1 },
        { key: '09716c', cardId: '09716c', name: '同志会打手', traits: '人形. 同志会', enemy: '09716c', quantity: 1 }
    ];
    E.registerEncounterEffect('tiCrackingIce', function(st, card, rng, inv) {
        flags(st).tiIce = flags(st).tiIce || [];
        flags(st).tiIce.push({ cardId: '09632', round: st.round });
        flags(st).tiHazards = (Number(flags(st).tiHazards) || 0) + 1;
        log(st, '冰层破裂放在议程牌库旁（' + flags(st).tiIce.length + '/3）。');
        if (flags(st).tiIce.length >= 3) {
            flags(st).tiIce = [];
            flags(st).tiHazards = 0;
            log(st, '冰层破裂累计 3 张：全部弃掉，每片荒野的调查员进行敏捷(4)检定。');
            var targets = living(st).filter(function(p) { return isWild(st, p.location); });
            flags(st).tiIceFailQueue = [];
            function nextIceTest() {
                var p = targets.shift();
                if (!p) { startIceChoice(st); return; }
                if (p.defeated || p.resigned) { nextIceTest(); return; }
                H.runTestThen(st, 'agi', 4, Math.random, { inv: p }, function(ok, margin) {
                    if (!ok) flags(st).tiIceFailQueue.push({ invId: p.id, left: Math.max(1, -Number(margin || 0)) });
                    nextIceTest();
                });
            }
            nextIceTest();
        }
        return { ok: true };
    });
    E.registerEncounterEffect('tiSnowslide', function(st, card, rng, inv) {
        if (!inv) return { ok: true };
        H.runTestThen(st, 'agi', 3, Math.random, { inv: inv }, function(ok) {
            if (ok) return { ok: true };
            H.takeDamage(st, inv, 1, { direct: true });
            (inv.soakAssets || []).forEach(function(a) {
                if (!/盟友|Ally/i.test(String((cardOf(a.cardId || a.id) || {}).traits || ''))) return;
                a.damage = (Number(a.damage) || 0) + 1;
                a.health = Number(a.health) || Number((cardOf(a.cardId || a.id) || {}).health) || 0;
                if (a.health && a.damage >= a.health) a.defeated = true;
            });
            allAllies(inv).forEach(function(v) {
                if (typeof v !== 'object') return;
                var id = assetId(v);
                v.health = Number(v.health) || Number(cardOf(id).health) || 0;
                v.damage = (Number(v.damage) || 0) + 1;
                if (v.health && v.damage >= v.health) v.damaged = true;
            });
            log(st, inv.name + ' 的盟友各受到 1 点直接伤害。');
            return { ok: true };
        });
        return { ok: true };
    });

    // ---------- 混沌袋 ----------
    function hazardCount(st) { return Number(flags(st).tiHazards) || 0; }
    function trueFormHere(st, inv) {
        return (st.enemies || []).some(function(e) { return e.key === TRUE_FORM && e.health > 0 && e.location === inv.location; });
    }
    sc.tokenRules = {
        skull: function(st) { return -(hazardCount(st) + (st.difficulty === 'hard' || st.difficulty === 'expert' ? 1 : 0)); },
        cultist: function(st) { return (st.difficulty === 'hard' || st.difficulty === 'expert') ? -5 : -4; },
        tablet: function(st, inv) {
            if (inv && trueFormHere(st, inv)) return -99;
            return (st.difficulty === 'hard' || st.difficulty === 'expert') ? -3 : -2;
        },
        elder_thing: function(st) { return (st.difficulty === 'hard' || st.difficulty === 'expert') ? -4 : -3; }
    };
    sc.tokenRules.elder = sc.tokenRules.elder_thing;
    sc.tokenText = function(st, token) {
        if (token === 'skull') return '骷髅：-' + hazardCount(st) + '（危险诡计' + hazardCount(st) + '）';
        if (token === 'cultist') return '教徒：失败将一张非弱点手牌作为空洞';
        if (token === 'tablet') return '石板：真实形态在本地时自动失败';
        if (token === 'elder' || token === 'elder_thing') return '旧日支配者：失败查看牌库顶，非弱点作为空洞';
        return '';
    };
    sc.enemyBonus = function(st, e, key) {
        if (!e || e.key !== TRUE_FORM) return 0;
        if (e.location !== LAIR) return 0;
        var l = loc(st, LAIR);
        if (l && Number(l.clues) > 0) return 0;
        if (key === 'enemyFightBonus' || key === 'enemyEvadeBonus') return -1;
        return 0;
    };

    // ---------- 地点能力 ----------
    sc.locationAbilitiesFor = function(st, l, inv) {
        var out = [];
        if (!l) return out;
        if (l.id === ANC) {
            out.push({
                label: '取回一张空洞', cost: 1, oncePerRound: true,
                can: function(s) { return hollows(s).length ? null : '没有空洞。'; },
                use: function(s, i) {
                    var h = hollows(s)[0];
                    if (!h) return { ok: false };
                    hollows(s).splice(0, 1);
                    var owner = pget(s, h.owner) || i;
                    if (h.cardId) { owner.hand = owner.hand || []; owner.hand.push(h.cardId); }
                    return { text: owner.name + ' 取回空洞 ' + h.name + ' 并抽 1 张牌。' };
                }
            });
            out.push({ label: '辞行（结束本场景）', cost: 0, use: function(s) { H.endGame(s, 'resign', '调查员从安克雷奇辞行。'); return { text: '调查员从安克雷奇辞行。' }; } });
        }
        if (OUTER.indexOf(l.id) >= 0) {
            if (l.id === OUTPOST) {
                out.push({
                    label: '抽 3 张牌', cost: 1,
                    can: function(s) { return flags(s).tiOutpostUsed ? '本场游戏已经使用过。' : null; },
                    use: function(s, i) { flags(s).tiOutpostUsed = true; H.drawCards(s, i, 3); return { text: i.name + ' 从被遗忘的哨站抽 3 张牌。' }; }
                });
            }
            if (l.id === MINE) {
                out.push({
                    label: '揭示混乱标记换资源', cost: 1,
                    use: function(s, i) {
                        var toks = H.revealChaosTokens(s, 1 + (Number(l.depletion) || 0), Math.random) || [];
                        var symbols = toks.filter(function(t) { return ['skull', 'cultist', 'tablet', 'elder', 'elder_thing'].indexOf(String(t)) >= 0; }).length;
                        if (symbols) {
                            i.resources = (Number(i.resources) || 0) + symbols * 2;
                            return { text: '揭示 ' + toks.join('、') + '：获得 ' + (symbols * 2) + ' 资源。' };
                        }
                        i.resources = (Number(i.resources) || 0) + 4;
                        l.depletion = (Number(l.depletion) || 0) + 1;
                        return { text: '没有符号标记：获得 4 资源，并在废弃金矿放 1 个枯竭标记。' };
                    }
                });
            }
        }
        if (WILD.indexOf(l.id) >= 0) {
            out.push({
                label: '花 1 条线索放侦察报告', cost: 0,
                can: function(s, i) {
                    if (Number(s.act && s.act.stage) !== 2) return '只有第二幕可以放侦察报告。';
                    if (flags(s).tiReports && flags(s).tiReports[l.id]) return '本地已经有侦察报告。';
                    return cluesAt(s, l.id) >= 1 ? null : '本地调查员需要团队花费 1 条线索。';
                },
                use: function(s) {
                    if (!spendCluesAt(s, l.id, 1)) return { ok: false, text: '线索不足。' };
                    flags(s).tiReports = flags(s).tiReports || {};
                    flags(s).tiReports[l.id] = true;
                    return { text: '在 ' + l.name + ' 放置 1 个侦察报告。' };
                }
            });
        }
        return out;
    };
    sc.locationAbilityFor = function(st, l, inv) {
        return (sc.locationAbilitiesFor(st, l, inv) || [])[0] || null;
    };

    // ---------- 故事资产 ----------
    sc.storyAbilityFor = function(st, sa, inv) {
        if (!sa) return null;
        if (sa.key === 'tiSableGlass') {
            var k = glassKey(st); if (!k) return null;
            if (k.holder != null) sa.controller = k.holder;
            var holder = pget(st, k.holder);
            if (!holder || holder.location !== inv.location) return null;
            if (k.side === 'stable') {
                return { label: 'Shift（稳定面）：查看本地隐匿迷你卡，翻到不稳定面', cost: 0,
                    can: function() { return k.lastRound === Number(st.round) ? '本回合已经使用过 Shift。' : null; },
                    use: function(s, i) { return glassStableShift(s, i); } };
            }
            return { label: 'Shift（不稳定面）：每位调查员放逐最高费手牌，翻回稳定面', cost: 0,
                can: function() { return k.lastRound === Number(st.round) ? '本回合已经使用过 Shift。' : null; },
                use: function(s, i) { return glassUnstableShift(s, i); } };
        }
        if (sa.key === 'tiThorne') {
            var master = pget(st, sa.controller);
            if (master) sa.location = master.location;
            if (sa.location !== inv.location) return null;
            return {
                label: '反应：横置索恩，让本回合空洞的调查员立即执行 1 个行动', cost: 0,
                can: function(s) {
                    if (sa.lastRound === Number(s.round)) return '本回合已经用过索恩。';
                    if (flags(s).tiHollowedThisRoundBy == null) return '本回合还没有调查员放置空洞。';
                    return null;
                },
                use: function(s) {
                    sa.lastRound = Number(s.round);
                    var p = pget(s, flags(s).tiHollowedThisRoundBy);
                    if (p) p.actions = (Number(p.actions) || 0) + 1;
                    return { text: '索恩横置：' + (p ? p.name : '该调查员') + ' 立即获得 1 个行动。' };
                }
            };
        }
        return null;
    };

    // ---------- 钩子 ----------
    sc.hooks = sc.hooks || {};
    sc.hooks.setup = function(st) {
        st.flags = st.flags || {};
        st.flags.tiMinis = []; st.flags.tiShadows = []; st.flags.tiMiniSeq = 0; st.flags.tiShadowSeq = 0;
        st.flags.tiReports = {}; st.flags.tiHollows = []; st.flags.tiHazards = 0; st.flags.tiIce = [];
        st.flags.tiTrueFormSpawned = false; st.flags.tiTrueFormExposed = false; st.flags.tiTrueFormShadow = null;
        st.flags.tiFormIndex = 0; st.flags.tiBossDefeated = false; st.flags.tiLair = false;
        st.flags.tiThorne = st.flags.tiThorne || 'asset';
        st.flags.tiCanAdvanceAct2 = false;
        var acts = sc.act, ags = sc.agenda;
        st.act = { stage: 1, clues: 0, cardId: acts[0].cardId, name: acts[0].name, label: acts[0].label, text: acts[0].text };
        st.agenda = { stage: 1, doom: Math.floor((Number(st.campaignTime) || 0) / 5), max: ags[0].doom, stages: JSON.parse(JSON.stringify(ags)), cardId: ags[0].cardId, label: ags[0].label, text: ags[0].text };
        // 五地点开局；荒野随机布置在费尔班克斯周围。
        ALL.forEach(function(id) {
            var l = st.locations[id]; if (!l) return;
            l.inPlay = [ANC, FAI].concat(WILD).indexOf(id) >= 0;
            l.revealed = l.inPlay; l.clues = Number(l.clues0 || l.clues) || 0;
            l.links = (sc.locations[id].links || []).slice();
        });
        var shuffled = shuffle(WILD.slice());
        st.locations[FAI].links = [ANC].concat(shuffled);
        shuffled.forEach(function(id) { st.locations[id].links = [FAI]; });
        OUTER.forEach(function(id) { st.locations[id].links = [MST]; });
        st.locations[ANC].links = [FAI];
        st.locations[LAIR].links = [];
        living(st).forEach(function(p) { p.location = ANC; });
        st.flags.tiSetupDone = true;
        st.start = ANC;
        st.storyAssets = st.storyAssets || [];
        if (st.flags.tiThorne === 'asset') {
            st.storyAssets.push({
                key: 'tiThorne', cardId: '09625b', name: '索恩（剧情支援）', story: true, ally: true,
                controller: living(st)[0] ? living(st)[0].id : null,
                location: ANC, health: 2, maxHealth: 2, sanity: 2, maxSanity: 2,
                text: '盟友，阴谋家。同地点调查员把一张卡放一边作为空洞后，横置索恩：该调查员立即获得 1 个行动。'
            });
        }
        log(st, '09609 开局：安克雷奇；荒野随机连接：' + inPlayWildNames(st) + '。真实形态尚未登场。');
    };
    sc.hooks.actAdvanced = function(st, p) {
        var from = Number(p && p.from);
        var next = sc.act[from];
        if (next) { st.act.name = next.name; st.act.text = next.text; }
        if (from === 1) {
            if (spendCluesAt(st, MINE, 3)) log(st, '在废弃金矿团队花费 3 条线索。');
            addGlass(st);
            if (flags(st).tiThorne === 'enemy') {
                var e = H.spawnEnemy(st, THORNE, MINE);
                if (e) {
                    e.tiThorneEnemy = true;
                    var k0 = glassKey(st);
                    if (k0) { k0.holder = null; k0.enemyId = e.id; k0.location = null; }
                    log(st, '索恩以敌人面在废弃金矿登场，玄丧之镜附属到索恩。');
                }
            }
        }
        if (from === 2) {
            spawnTrueForm(st);
        }
        if (from === 3) {
            var trueE = (st.enemies || []).filter(function(e) { return e.key === TRUE_FORM && e.health > 0; })[0];
            var lid = trueE ? trueE.location : MINE;
            var lair = st.locations[LAIR];
            if (lair) {
                lair.inPlay = true; lair.revealed = true; lair.clues = Number(lair.clues0 || lair.clues) || 2;
                lair.links = [];
                if (st.locations[lid]) st.locations[lid].links = (st.locations[lid].links || []).concat([LAIR]).filter(function(v, i, a) { return a.indexOf(v) === i; });
            }
            if (trueE) trueE.location = LAIR;
            living(st).filter(function(p) { return p.location === lid; }).forEach(function(p) { p.location = LAIR; });
            flags(st).tiLair = true;
            log(st, '第四幕：域外来客之巢登场，与真实形态所在地点单向连接。');
        }
        if (from === 4) {
            var boss = (st.enemies || []).filter(function(e) { return e.key === TRUE_FORM; })[0];
            if (!boss) {
                flags(st).tiBossDefeated = true;
                finishScenario(st);
            }
        }
    };
    sc.hooks.agendaAdvanced = function(st, p) {
        if (p && p.terminal) { resolveAgenda3(st); return; }
        var stage = Number(p && p.stage);
        if (stage === 2 || stage === 3) {
            flags(st).tiAgendaHollowDone = false;
            startHollowChoice(st, 0, 'agenda' + stage);
        }
    };
    sc.hooks.choiceResolved = function(st, p) {
        if (!p) return;
        if (p.id === 'tiAgendaHollow') resolveHollowChoice(st, p);
        if (p.id === 'tiIceChoice') resolveIceChoice(st, p);
        if (p.id === 'tiAct2Advance') {
            st.pendingChoice = null;
            if (String(p.choice) === 'yes') H.advanceAct(st);
        }
        if (p.id === 'tiAct2Report') {
            st.pendingChoice = null;
            // 报告选择已由地点能力完成；此处只做收尾。
        }
    };
    sc.hooks.clueGained = function(st, p) {
        var inv = p && p.inv ? p.inv : (p && p.invId != null ? pget(st, p.invId) : null);
        var lid = p && (p.location || p.loc || (inv && inv.location));
        if (lid === MST && Number(loc(st, MST).clues) <= 0 && !flags(st).tiOuterPlaced) {
            flags(st).tiOuterPlaced = true;
            OUTER.forEach(function(id) { if (st.locations[id]) { st.locations[id].inPlay = true; st.locations[id].revealed = true; } });
            log(st, '山间溪流最后 1 条线索被取得：被遗忘的哨站、猎人小屋、废弃金矿放入场上。');
        }
    };
    sc.hooks.enterLocation = function(st, p) {
        var inv = p && p.inv, lid = p && (p.to || p.location), l = loc(st, lid);
        if (!inv || !l) return;
        if (lid === MST) {
            var mstStat = betterStat(inv, 'will', 'agi');
            H.runTestThen(st, mstStat, 1, Math.random, { inv: inv }, function(ok) {
                if (!ok) H.takeDamage(st, inv, 1, { direct: true });
            });
        }
        if (lid === LODGE) {
            var lodgeStat = betterStat(inv, 'will', 'int');
            H.runTestThen(st, lodgeStat, 3, Math.random, { inv: inv }, function(ok) {
                if (!ok) H.takeDamage(st, inv, 1, { direct: true });
            });
        }
    };
    sc.hooks.enemyWouldMove = function(st, p) {
        if (!p || !p.enemy) return;
        if (p.enemy.key === BEAR && !isWild(st, p.to)) {
            var jump = (loc(st, p.enemy.location) || {}).links || [];
            var next = jump.filter(function(id) { return isWild(st, id); })[0];
            if (next) {
                p.to = next;
                log(st, '饥饿的灰熊不能进入非荒野地点，改道 ' + ((loc(st, next) || {}).name || next) + '。');
            } else {
                p.blocked = true;
                log(st, '饥饿的灰熊不能进入非荒野地点，且没有可改道的荒野。');
            }
        }
    };
    sc.hooks.enemySpawned = function(st, p) {
        var e = p && p.enemy;
        if (!e) return;
        if (e.key === TRUE_FORM) { e.tiTrueForm = true; flags(st).tiTrueFormId = e.id; }
        if (e.key === FORMS[3] && hollows(st).some(function(h) { return h.owner; })) {
            e.alert = true; e.retaliate = true;
        } else if (e.key === FORMS[3]) {
            e.alert = false; e.retaliate = false;
        }
    };
    sc.hooks.enemyAttacked = function(st, p) {
        var e = p && p.enemy, inv = p && p.inv;
        if (!e || e.key !== FORMS[2] || !inv) return;
        if ((inv.deck || []).length) {
            var id = inv.deck.shift();
            if (id && !isWeakness(id)) {
                addHollow(st, inv, id, '噬血');
                var heal = Math.max(1, Number(cardOf(id).cost) || 1);
                e.health = Math.min(Number(e.maxHealth) || 99, (Number(e.health) || 0) + heal);
                log(st, '噬血攻击后：' + inv.name + ' 牌库顶 ' + cardName(id) + ' 成为空洞，噬血治疗 ' + heal + ' 点伤害。');
            } else if (id) { inv.discard = inv.discard || []; inv.discard.push(id); }
        }
    };
    sc.hooks.enemyEnterLocation = function(st, p) {
        var e = p && p.enemy, lid = p && p.to;
        if (!e || lid !== LODGE) return;
        if (/怪物|Monster/i.test(String(e.traits || ''))) {
            e.health = (Number(e.health) || 0) - 1;
            log(st, e.name + ' 进入猎人小屋，受到 1 点伤害。');
            if (e.health <= 0 && H.defeatEnemy) H.defeatEnemy(st, e);
        }
    };
    sc.encounterReactionOptions = function(st, inv, kind) {
        var pend = st.pendingEncounter;
        if (kind !== 'encounterReaction' || !pend || !pend.card || !inv) return [];
        if (inv.location !== FAI) return [];
        if (!/危险|Dangerous/i.test(String(pend.card.traits || ''))) return [];
        if ((Number(inv.resources) || 0) < 2) return [];
        return [{ key: 'enc:scenario:fairbanks', label: '费尔班克斯：花费 2 资源取消并弃掉' }];
    };
    sc.resolveEncounterReaction = function(st, inv, choice, pend) {
        if (choice !== 'enc:scenario:fairbanks' || !inv || !pend || !pend.card) return false;
        if ((Number(inv.resources) || 0) < 2) return false;
        inv.resources -= 2;
        log(st, '费尔班克斯：' + inv.name + ' 花费 2 资源，取消 ' + pend.card.name + ' 并弃掉。');
        var h = (sc.hooks || {}).encounterCanceled;
        if (h) h(st, { card: pend.card, inv: inv });
        return true;
    };
    sc.hooks.enemyPhaseStart = function(st) {
        var anyHollow = hollows(st).some(function(h) { return h.owner; });
        (st.enemies || []).forEach(function(e) {
            if (e.key !== FORMS[3]) return;
            e.alert = anyHollow; e.retaliate = anyHollow;
        });
    };
    sc.hooks.testResolved = function(st, p) {
        var inv = p && p.inv, tok = p && p.token;
        if (!inv || inv.location !== LAK) return;
        if (['skull', 'cultist', 'tablet', 'elder', 'elder_thing'].indexOf(String(tok)) < 0) return;
        if ((inv.hand || []).length) {
            var id = inv.hand.pop();
            inv.discard = inv.discard || []; inv.discard.push(id);
            log(st, '冰封湖面：' + inv.name + ' 弃掉 ' + cardName(id) + '。');
        } else {
            H.takeHorror(st, inv, 1, { direct: true });
            log(st, '冰封湖面：' + inv.name + ' 没有手牌，受到 1 点恐惧。');
        }
    };
    sc.hooks.testFlowFinished = function(st, p) {
        var inv = p && p.inv, tok = p && (p.token || (p.flow && p.flow.token));
        if (!inv) return;
        var hard = st.difficulty === 'hard' || st.difficulty === 'expert';
        if (tok === 'cultist' && (hard || !p.success)) {
            hollowFromHand(st, inv);
        }
        if ((tok === 'elder' || tok === 'elder_thing') && (hard || !p.success)) {
            hollowFromDeckTop(st, inv);
        }
    };
    sc.hooks.enemyDefeated = function(st, p) {
        var e = p && p.enemy;
        if (!e) return;
        if (e.key === TRUE_FORM) {
            flags(st).tiBossDefeated = true;
            finishScenario(st);
        }
        if (e.key === THORNE) {
            var k = glassKey(st);
            if (k && k.enemyId === e.id) {
                k.enemyId = null;
                k.location = e.location;
                var any = living(st)[0];
                if (any) { k.holder = any.id; k.location = null; }
                log(st, '索恩被击败：玄丧之镜转给任意调查员。');
            } else if (k && k.holder != null) {
                var holder = pget(st, k.holder);
                if (holder) holder.hand = holder.hand || [];
                log(st, '索恩被击败：玄丧之镜转给任意调查员。');
            }
        }
    };
    sc.hooks.encounterDrawn = function(st, p) {
        var card = p && p.card, inv = p && p.inv;
        if (!card || !inv) return;
        if (!/危险|Dangerous/i.test(String(card.traits || ''))) return;
        var k = glassKey(st);
        if (!k) return;
        var thorne = (st.enemies || []).filter(function(e) { return e.key === THORNE && e.health > 0; })[0];
        if (thorne && k.enemyId === thorne.id) {
            k.side = k.side === 'unstable' ? 'stable' : 'unstable';
            var sa = glassAsset(st);
            if (sa) sa.side = k.side;
            log(st, '索恩：抽到危险诡计，玄丧之镜翻到' + (k.side === 'unstable' ? '不稳定面' : '稳定面') + '。');
        }
    };
    sc.hooks.keyTaken = function(st, p) {
        var k = p && p.key, inv = p && p.inv;
        if (!k || k.key !== GLASS || !inv) return;
        var sa = glassAsset(st);
        if (sa) sa.controller = inv.id;
    };
    sc.hooks.keyGiven = function(st, p) {
        var k = p && p.key, inv = p && p.inv;
        if (!k || k.key !== GLASS || !inv) return;
        var sa = glassAsset(st);
        if (sa) sa.controller = inv.id;
    };
    sc.hooks.roundEnd = function(st) {
        var f = flags(st);
        if (Number(st.act && st.act.stage) === 2) {
            f.tiCanAdvanceAct2 = true;
            st.pendingChoice = {
                id: 'tiAct2Advance', inv: living(st)[0] ? living(st)[0].id : null, anyOwner: true,
                title: '第2幕 · 任意轮结束时可以推进',
                text: '是否现在推进第2幕？推进后真实形态将在背面隐匿登场。',
                options: [{ key: 'yes', label: '推进第2幕', description: '真实形态进入阴影，5 张迷你卡分配到荒野。' }, { key: 'no', label: '暂不推进', description: '继续调查，下一轮结束仍可推进。' }]
            };
        }
        if (Number(st.act && st.act.stage) === 4) {
            var boss = (st.enemies || []).filter(function(e) { return e.key === TRUE_FORM && e.health > 0; })[0];
            if (!boss) finishScenario(st);
        }
    };
    function finishScenario(st) {
        if (st.phase === 'ended') return;
        var thorneAlly = (st.storyAssets || []).some(function(a) { return a.key === 'tiThorne' && !a.defeated; });
        var thorneEnemy = (st.enemies || []).some(function(e) { return e.key === THORNE && e.health > 0; });
        if (thorneAlly) H.endGame(st, 'R1', (sc.resolutions.R1 || {}).text);
        else if (thorneEnemy) H.endGame(st, 'R2', (sc.resolutions.R2 || {}).text);
        else H.endGame(st, 'R3', (sc.resolutions.R3 || {}).text);
    }
    sc.canAdvanceAct = function(st) {
        var stage = Number(st.act && st.act.stage);
        if (stage === 1) {
            if (cluesAt(st, MINE) < 3) return '只有废弃金矿的调查员可以团队花费 3 条线索推进。';
            return null;
        }
        if (stage === 2) {
            if (!flags(st).tiCanAdvanceAct2) return '第2幕只能在任意轮结束时推进。';
            return null;
        }
        if (stage === 3) {
            if (!flags(st).tiTrueFormExposed) return '真实形态尚未被揭露。';
            return null;
        }
        if (stage === 4) {
            var boss = (st.enemies || []).filter(function(e) { return e.key === TRUE_FORM && e.health > 0; })[0];
            if (boss) return '先击败真实形态。';
            return null;
        }
        return null;
    };
    sc.statusFor = function(st) {
        var lines = [];
        var h = hollows(st);
        lines.push('空洞 ' + h.length + ' · 侦察报告 ' + Object.keys(flags(st).tiReports || {}).length + ' · 危险诡计 ' + hazardCount(st));
        var k = glassKey(st);
        if (k) lines.push('玄丧之镜：' + (k.side === 'unstable' ? '不稳定面' : '稳定面') + (k.holder != null ? ' · ' + ((pget(st, k.holder) || {}).name || '') : ' · 未被取走'));
        if (flags(st).tiTrueFormSpawned) lines.push('真实形态：' + (flags(st).tiTrueFormExposed ? '已揭露' : '阴影中（隐匿 ' + miniAt(st, WILD[0]).length + '）'));
        if (flags(st).tiLair) lines.push('域外来客之巢已入场');
        return lines;
    };
    sc.minisAt = function(st, lid) { return miniAt(st, lid); };
    sc.concealedMiniOptions = function(st, lid) {
        if (hasOtherForm(st)) return [];
        return miniAt(st, lid).filter(function(m) { return !m.revealed; }).map(function(m) {
            return { uid: m.order, label: m.peeked ? '已查看：' + m.name : '未查看的迷你卡', kind: m.decoy ? 'decoy' : 'enemy' };
        });
    };
    sc.exposeConcealedMini = function(st, inv, lid, uid) {
        var m = miniAt(st, lid).filter(function(x) { return !x.revealed && String(x.order) === String(uid); })[0];
        if (!m) return null;
        m.revealed = true;
        return removeMiniWithDecoy(st, m);
    };
    sc.addGlass = function(st) { addGlass(st); return glassKey(st); };
    sc.spawnTrueForm = spawnTrueForm;
    sc.scenarios = undefined;
})();




