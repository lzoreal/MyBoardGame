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
    // 官方 Concealed X：在同一地点放 X 张迷你卡，1 张是真敌人、X-1 张是诱饵，顺序洗乱。
    function placeMinis(st, lid, sh, x) {
        var n = Math.max(1, Number(x) || 1);
        var cards = [];
        for (var i = 0; i < n; i++) cards.push({ kind: i === 0 ? 'enemy' : 'decoy', enemyKey: i === 0 ? sh.shadowKey : null });
        for (var j = cards.length - 1; j > 0; j--) {
            var k = Math.floor(Math.random() * (j + 1));
            var t = cards[j]; cards[j] = cards[k]; cards[k] = t;
        }
        cards.forEach(function(c) { addMini(st, c.kind, lid, c.enemyKey); });
        return cards.length;
    }
    // 官方：敌人暴露后若阴影中已没有其他敌人，其余隐匿迷你卡全部移出游戏。
    function clearMinisIfNoShadow(st) {
        if (shadows(st).length) return false;
        var left = minis(st).length;
        st.flags.shMinis = [];
        if (left) log(st, '阴影中已无敌人，其余 ' + left + ' 张隐匿迷你卡移出游戏。');
        return true;
    }
    function concealTzu(st, start) {
        var sh = { shadowKey: 'shs' + (st.flags.shShadowSeq = (Number(st.flags.shShadowSeq) || 0) + 1), key: TZU, cardId: TZU, name: '子三娘', fight: 2, evade: 2, health: 2, maxHealth: 2, damage: 0, horror: 0, traits: '人形. 同志会. 精英', concealed: 2 };
        st.flags.shShadows.push(sh); addShadowAsset(st, sh);
        placeMinis(st, start, sh, 2);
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
        if (m.kind === 'decoy') { log(st, '揭露的是红伞下的诱饵，移出游戏。'); clearMinisIfNoShadow(st); return true; }
        var sh = shadowByKey(st, m.enemyKey); if (!sh) return true;
        if (String(sh.key) === TZU) revealTzu(st, m.loc, inv);
        clearMinisIfNoShadow(st);
        return true;
    }
    sc.minisAt = function(st, lid) { return miniAt(st, lid); };
    sc.hasConcealedMiniAt = function(st, lid) { return miniAt(st, lid).length > 0; };
    sc.concealedMiniOptions = function(st, lid) { return miniAt(st, lid).map(function(m, i) { return { uid: m.uid, label: '揭露第 ' + (i + 1) + ' 张隐匿迷你卡' }; }); };
    sc.exposeConcealedMini = function(st, inv, lid, uid) {
        var list = miniAt(st, lid);
        var m = uid ? list.filter(function(x) { return String(x.uid) === String(uid); })[0] : (list[Math.floor(Math.random() * list.length)] || list[0]);
        if (!m) return false; removeMiniWithDecoy(st, inv || st.inv, m); return true;
    };

    var BASE = sc.locations || {};
    Object.keys(BASE).forEach(function(id) { BASE[id] = JSON.parse(JSON.stringify(BASE[id])); });
    BASE[EAST] = Object.assign(BASE[EAST] || {}, { name: '吉隆坡火车站（东翼）', clues: 1, shroud: 3, traits: '吉隆坡' });
    BASE[WEST] = Object.assign(BASE[WEST] || {}, { name: '吉隆坡火车站（西翼）', clues: 1, shroud: 4, traits: '吉隆坡. 闹鬼' });
    BASE[CLUB] = Object.assign(BASE[CLUB] || {}, { name: '雪兰莪俱乐部', clues: 1, shroud: 2, traits: '吉隆坡' });
    BASE[PADANG] = Object.assign(BASE[PADANG] || {}, { name: '雪兰莪俱乐部草坪', clues: 2, shroud: 3, traits: '吉隆坡' });
    BASE[SHOP] = Object.assign(BASE[SHOP] || {}, { name: '美拉提的商店', clues: 0, shroud: 2, traits: '吉隆坡' });
    BASE[THEATER] = Object.assign(BASE[THEATER] || {}, { name: '哇扬皮影偶戏剧场', clues: 1, shroud: 0, traits: '吉隆坡. 闹鬼' });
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
    // 09669 雪兰莪俱乐部：在此的调查员维持阶段不获得资源。
    BASE[CLUB].noResourceOnUpkeep = true;

    /* ---------- 地点能力（按卡面 09667/09668/09669/09670） ---------- */
    function cards() { return E.CARDS || {}; }
    function atLoc(st, lid) { return living(st).filter(function(p) { return String(p.location) === String(lid); }); }
    function payGroupClues(st, group, need) {
        var left = Math.max(0, Number(need) || 0);
        group.forEach(function(p) {
            if (left <= 0) return;
            var take = Math.min(left, Number(p.clues) || 0);
            p.clues -= take; left -= take;
        });
        return left <= 0;
    }
    function allySoaks(inv) {
        return (inv.soakAssets || []).map(function(s, i) { return { idx: i, s: s }; }).filter(function(o) {
            var c = cards()[o.s.id] || {};
            return /Ally|盟友/.test(String(c.traits || '') + ' ' + String(c.type_name || ''));
        });
    }
    function controlAssets(inv) {
        return (inv.assetInstances || []).map(function(a) {
            var c = cards()[a.id] || {};
            return { id: a.id, inst: a, name: c.name || a.id, cost: Number(c.cost) || 0 };
        });
    }
    sc.parleyFor = function(st, inv, e, rng) {
        if (!e || !e.shGeist) return null;
        var key = String(e.key);
        var stat = key === '09675a' ? 'combat' : (key === '09676a' ? 'intellect' : 'will');
        var label = { will: '意志', combat: '战斗', intellect: '智力' }[stat];
        if (key === '09676a') {
            var list = controlAssets(inv);
            if (!list.length) return { ok: false, msg: '没有可弃掉的支援' };
            st.pendingChoice = {
                id: 'shGeistCost', inv: inv.id, invName: inv.name,
                title: '与' + e.name + '交涉', text: '选择要弃掉的支援（其印刷费用会降低检定难度）。',
                data: { kind: 'asset', enemyId: e.id, stat: stat, label: label },
                options: list.map(function(a) { return { key: a.id, label: a.name + '（费用 ' + a.cost + '）' }; })
            };
            return { ok: true, state: st };
        }
        var kind = key === '09675a' ? 'horror' : 'hand';
        var opts = [1, 2, 3].map(function(n) {
            return { key: String(n), label: kind === 'horror' ? ('承受 ' + n + ' 点恐惧（难度 -' + n + '）') : ('随机弃 ' + n + ' 张手牌（难度 -' + n + '）') };
        });
        st.pendingChoice = {
            id: 'shGeistCost', inv: inv.id, invName: inv.name,
            title: '与' + e.name + '交涉', text: '选择要支付的代价。',
            data: { kind: kind, enemyId: e.id, stat: stat, label: label },
            options: opts
        };
        return { ok: true, state: st };
    };
    function runGeistTest(st, inv, enemyId, stat, reduction, rng) {
        var e = (st.enemies || []).filter(function(x) { return String(x.id) === String(enemyId); })[0];
        if (!e) return { ok: false, text: '敌人已不在场' };
        var diff = Math.max(1, 6 - Math.max(0, Number(reduction) || 0));
        var testRng = rng || Math.random;
        return H.runTestThen(st, stat, diff, testRng, {}, function(ok) {
            if (ok) resolveGeistFlip(st, e);
            else log(st, '交涉失败：' + e.name + ' 没有回应。');
            return { ok: true };
        }) || { ok: true };
    }
    sc.locationAbilitiesFor = function(st, l, inv) {
        var out = [];
        if (!l || !inv) return out;
        if (l.cardId === '09667') {
            out.push({
                label: '东翼：快速：支付 2 资源移动（每回合一次）', cost: 0, oncePerRound: true,
                can: function(state, p) { return (Number(p.resources) || 0) >= 2 ? null : '资源不足 2'; },
                use: function(state, p) {
                    var links = (l.links || []).filter(function(id) { return loc(state, id) && loc(state, id).inPlay !== false; });
                    if (!links.length) return { ok: false, text: '没有可去的地点' };
                    p.resources -= 2;
                    state.pendingChoice = {
                        id: 'shEastMove', inv: p.id, invName: p.name,
                        title: '吉隆坡火车站（东翼）', text: '选择要移动到的连接地点。',
                        data: { kind: 'shEastMove', links: links.slice() },
                        options: links.map(function(id, i) { return { key: String(i), label: loc(state, id).name }; })
                    };
                    return { ok: true, text: '支付 2 资源，准备移动。' };
                }
            });
            out.push({
                label: '东翼：弃掉一张自己控制的支援，获得其印刷费用一半的资源（每局集团一次）', cost: 1,
                can: function(state) { return state.flags.shKitten ? '本局已经换过小猫' : (controlAssets(inv).length ? null : '没有可弃掉的支援'); },
                use: function(state, p) {
                    var list = controlAssets(p);
                    if (!list.length) return { ok: false, text: '没有可弃掉的支援' };
                    if (list.length === 1) { tradeAsset(state, p, list[0].id); return { ok: true, text: '用' + list[0].name + '换了一只小猫。' }; }
                    state.pendingChoice = {
                        id: 'shTradeKitten', inv: p.id, invName: p.name,
                        title: '东翼：换一只小猫', text: '选择要弃掉的支援（获得印刷费用一半的资源）。',
                        data: { kind: 'shTradeKitten' },
                        options: list.map(function(a) { return { key: a.id, label: a.name + '（费用 ' + a.cost + '）' }; })
                    };
                    return { ok: true, text: '选择要弃掉的支援。' };
                }
            });
        }
        if (l.cardId === '09668') {
            out.push({
                label: '西翼：撤退', cost: 1, provokesAoO: true,
                can: function() { return null; },
                use: function(state, p) {
                    p.resigned = true;
                    log(state, p.name + ' 从吉隆坡火车站（西翼）撤退。');
                    if (H.checkAct) H.checkAct(state);
                    return { ok: true, text: '撤退' };
                }
            });
            out.push({
                label: '西翼：同地点调查员共同花费 1[每人] 线索，回复 2 点恐惧（记住「找到一件廉价纪念品」）', cost: 1, provokesAoO: true,
                can: function(state) {
                    var g = atLoc(state, l.id);
                    var need = g.length;
                    var total = g.reduce(function(n, p) { return n + (Number(p.clues) || 0); }, 0);
                    return total >= need && need > 0 ? null : '线索不足';
                },
                use: function(state) {
                    var g = atLoc(state, l.id);
                    if (!payGroupClues(state, g, g.length)) return { ok: false, text: '线索不足' };
                    var left = 2;
                    g.forEach(function(p) { if (left > 0 && (Number(p.horror) || 0) > 0) { var h = Math.min(left, Number(p.horror)); p.horror -= h; left -= h; } });
                    state.flags.shMemento = true;
                    return { ok: true, text: '共同花费线索，回复 2 点恐惧，记住「找到一件廉价纪念品」。' };
                }
            });
        }
        if (l.cardId === '09669') {
            out.push({
                label: '俱乐部：支付 2 资源，交涉：回复 1 伤害与 1 恐惧（每回合一次）', cost: 1, oncePerRound: true, provokesAoO: false,
                can: function(state, p) { return (Number(p.resources) || 0) >= 2 ? null : '资源不足 2'; },
                use: function(state, p) {
                    p.resources -= 2;
                    openClubHeal(state, p);
                    return { ok: true, text: '支付 2 资源，选择治疗目标。' };
                }
            });
        }
        if (l.cardId === '09671') {
            out.push({
                label: '商店：同地点调查员共同花费 1[每人] 线索，窥视一张迷你卡的已揭示面或一只魂灵的背面（记住「窥见彼岸」）', cost: 1, provokesAoO: true,
                can: function(state) {
                    var g = atLoc(state, l.id);
                    var need = g.length;
                    var total = g.reduce(function(n, p) { return n + (Number(p.clues) || 0); }, 0);
                    if (!(need > 0 && total >= need)) return '线索不足';
                    return (minis(state).length || geists(state).length) ? null : '场上没有可窥视的卡';
                },
                use: function(state, p) {
                    var g = atLoc(state, l.id);
                    if (!payGroupClues(state, g, g.length)) return { ok: false, text: '线索不足' };
                    state.flags.shPeered = true;
                    openPeek(state, l.id, p);
                    return { ok: true, text: '共同花费线索，记住「窥见彼岸」，选择要窥视的卡。' };
                }
            });
        }
        if (l.cardId === '09672') {
            out.push({
                label: '剧场：同地点调查员共同花费 1[每人] 线索，回复 2 点伤害（记住「分担忧伤」）', cost: 1, provokesAoO: true,
                can: function(state) {
                    var g = atLoc(state, l.id);
                    var need = g.length;
                    var total = g.reduce(function(n, p) { return n + (Number(p.clues) || 0); }, 0);
                    return need > 0 && total >= need ? null : '线索不足';
                },
                use: function(state) {
                    var g = atLoc(state, l.id);
                    if (!payGroupClues(state, g, g.length)) return { ok: false, text: '线索不足' };
                    var left = 2;
                    g.forEach(function(p) { if (left > 0 && (Number(p.damage) || 0) > 0) { var d = Math.min(left, Number(p.damage)); p.damage -= d; left -= d; } });
                    state.flags.shDeepPain = true;
                    return { ok: true, text: '共同花费线索，回复 2 点伤害，记住「分担忧伤」。' };
                }
            });
        }
        if (l.cardId === '09673') {
            var mineGroupClues = function(state) {
                var g = atLoc(state, l.id);
                return { g: g, need: g.length, total: g.reduce(function(n, q) { return n + (Number(q.clues) || 0); }, 0) };
            };
            var mineCan = function(state) { return state.flags.shBones ? '本局已经找到过白骨' : null; };
            out.push({
                label: '锡矿：敏捷(6)，成功抽 2 张牌（每局集团一次）', cost: 1, provokesAoO: true,
                can: mineCan,
                use: function(state, p, ll, rng) {
                    return H.runTestThen(state, 'agility', 6, rng, {}, function(ok) {
                        if (ok) {
                            state.flags.shBones = true;
                            if (H.drawCards) H.drawCards(state, p, 2);
                            log(state, '你在锡矿发现隐藏的白骨，记住「找到隐藏的白骨」。');
                        }
                        return { ok: true };
                    }) || { ok: true };
                }
            });
            out.push({
                label: '锡矿：同地点共同花 1[每人] 线索，自动成功（每局集团一次）', cost: 1, provokesAoO: true,
                can: function(state) {
                    var c = mineGroupClues(state);
                    if (state.flags.shBones) return '本局已经找到过白骨';
                    return c.need > 0 && c.total >= c.need ? null : '线索不足';
                },
                use: function(state, p) {
                    var c = mineGroupClues(state);
                    if (!payGroupClues(state, c.g, c.need)) return { ok: false, text: '线索不足' };
                    state.flags.shBones = true;
                    if (H.drawCards) H.drawCards(state, p, 2);
                    log(state, '共同花费线索自动成功，你在锡矿发现隐藏的白骨，抽 2 张牌。');
                    return { ok: true, text: '找到隐藏的白骨。' };
                }
            });
        }
        if (l.cardId === '09670') {
            out.push({
                label: '草坪：交涉：战斗(4)，成功获得 3 资源（每轮最多成功一次）', cost: 1, provokesAoO: false,
                can: function(state) { return state.flags.shPadangRound === state.round ? '本轮已经成功过' : null; },
                use: function(state, p, ll, rng) {
                    return H.runTestThen(state, 'combat', 4, rng, {}, function(ok) {
                        if (ok) {
                            p.resources = (Number(p.resources) || 0) + 3;
                            state.flags.shPadangRound = state.round;
                            log(state, '你在草坪的比赛中获胜，获得 3 资源。');
                        } else {
                            state.flags.shConsulate = true;
                            log(state, '你输了比赛，记住「让领事馆难堪」。');
                        }
                        return { ok: true };
                    }) || { ok: true };
                }
            });
        }
        return out;
    };
    function tradeAsset(st, p, assetId) {
        var a = controlAssets(p).filter(function(x) { return String(x.id) === String(assetId); })[0];
        if (!a) return false;
        p.assets = (p.assets || []).filter(function(id) { return String(id) !== String(assetId); });
        p.assetInstances = (p.assetInstances || []).filter(function(x) { return String(x.id) !== String(assetId); });
        p.soakAssets = (p.soakAssets || []).filter(function(x) { return String(x.id) !== String(assetId); });
        var gain = Math.floor((Number(a.cost) || 0) / 2);
        p.resources = (Number(p.resources) || 0) + gain;
        st.flags.shKitten = true;
        log(st, p.name + ' 弃掉' + a.name + '，获得 ' + gain + ' 资源，记住「换了一只小猫」。');
        return true;
    }
    // 09671：窥视一张迷你卡的已揭示面，或一只魂灵的背面。
    function openPeek(st, locId, who) {
        var opts = [];
        // 官方：可窥视任意一张隐匿迷你卡的已揭示面，或任意一只在场魂灵的背面。
        minis(st).forEach(function(m) {
            var same = miniAt(st, m.loc);
            var nth = same.indexOf(m) + 1;
            opts.push({ key: 'mini:' + m.uid, label: '隐匿迷你卡 ' + nth + '（' + (loc(st, m.loc) ? loc(st, m.loc).name : '地点') + '）' });
        });
        geists(st).forEach(function(e) {
            opts.push({ key: 'geist:' + e.id, label: (e.name || '魂灵') + '（' + (loc(st, e.location) ? loc(st, e.location).name : '场上') + '）' });
        });
        if (!opts.length) return false;
        var me = who || st.inv;
        st.pendingChoice = {
            id: 'shPeek', inv: me && me.id, invName: me && me.name,
            title: '美拉提的商店', text: '选择要窥视的卡（只有你看到内容）。',
            data: { kind: 'shPeek' }, options: opts
        };
        return true;
    }
    function openClubHeal(st, p) {
        var opts = [{ key: 'inv', label: p.name + '（本人）' }];
        allySoaks(p).forEach(function(o, i) {
            opts.push({ key: 'ally' + i, label: (o.s.name || o.s.id) + '（盟友）' });
        });
        st.pendingChoice = {
            id: 'shClubHeal', inv: p.id, invName: p.name,
            title: '雪兰莪俱乐部', text: '选择要回复 1 伤害与 1 恐惧的目标。',
            data: { kind: 'shClubHeal', allies: allySoaks(p).map(function(o) { return o.s.id; }) },
            options: opts
        };
    }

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
    // 三只魂灵：a/c 两版数值相同，差别在「翻面后需要哪段记忆才能真正安息」。
    E.ENEMIES['09674a'] = Object.assign(E.ENEMIES['09674a'] || {}, { name: '诡怪的阴影', fight: 3, evade: 3, health: 4, damage: 1, horror: 1, traits: '魂灵. 闹鬼. 精英' });
    E.ENEMIES['09675a'] = Object.assign(E.ENEMIES['09675a'] || {}, { name: '被掩埋的矿工', fight: 2, evade: 4, health: 4, damage: 1, horror: 1, traits: '魂灵. 闹鬼. 精英' });
    E.ENEMIES['09676a'] = Object.assign(E.ENEMIES['09676a'] || {}, { name: '被害的工头', fight: 4, evade: 2, health: 5, damage: 1, horror: 1, traits: '魂灵. 闹鬼. 精英' });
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
        if (e) {
            // 官方：魂灵获得 +1[每人] 生命。
            var bonus = living(st).length;
            e.maxHealth = (Number(e.maxHealth) || Number(e.health) || 0) + bonus;
            e.health = e.maxHealth;
            e.elite = true;
            e.shGeist = true;
            e.cannotBeDefeated = true;
            e.parley = { custom: true };
            log(st, e.name + '在' + (loc(st, lid) ? loc(st, lid).name : lid) + '徘徊（生命 ' + e.health + '）。');
        }
        return e;
    }
    // 三张魂灵各自对应的「记忆」：拿到则超度进胜利区，否则翻回敌人面、治愈、脱离、横置。
    function geistFlag(key) {
        var k = String(key);
        if (k === '09674a') return 'shConsulate';   // 让领事馆难堪
        if (k === '09674c') return 'shPeered';      // 窥见彼岸
        if (k === '09675a') return 'shMemento';     // 找到一件廉价纪念品
        if (k === '09675c') return 'shBones';       // 找到隐藏的白骨
        if (k === '09676a') return 'shDeepPain';    // 分担忧伤
        if (k === '09676c') return 'shKitten';      // 换了一只小猫
        return null;
    }
    // 魂灵翻面后的故事面（09671 窥视背面时看到的内容）。
    function geistBackName(key) {
        var k = String(key);
        if (k === '09674a') return { name: '俏皮的影子', hint: '它需要你记住「让领事馆难堪」。' };
        if (k === '09674c') return { name: '怯懦的影子', hint: '它需要你记住「窥见彼岸」。' };
        if (k === '09675a') return { name: '遗失的纪念品', hint: '它需要你记住「找到一件廉价纪念品」。' };
        if (k === '09675c') return { name: '掘出白骨', hint: '它需要你记住「找到隐藏的白骨」。' };
        if (k === '09676a') return { name: '同悲', hint: '它需要你记住「分担忧伤」。' };
        if (k === '09676c') return { name: '家之痛', hint: '它需要你记住「换了一只小猫」。' };
        return null;
    }
    function resolveGeistFlip(st, e) {
        if (!e || !e.shGeist) return false;
        var flag = geistFlag(e.key);
        if (flag && st.flags[flag]) {
            st.victoryDisplay = st.victoryDisplay || [];
            st.victoryDisplay.push({ id: e.key, name: e.name, victory: 1, source: 'geist' });
            st.victoryXp = (Number(st.victoryXp) || 0) + 1;
            e.victoryDisplayed = true;
            st.enemies = (st.enemies || []).filter(function(x) { return x !== e; });
            living(st).forEach(function(p) { p.engagedWith = (p.engagedWith || []).filter(function(id) { return String(id) !== String(e.id); }); });
            log(st, e.name + ' 放下执念，被放入胜利区。');
            checkAct(st);
            return true;
        }
        // 翻回敌人面：治愈全部伤害（damageTaken 才是已受伤，damage 是它的攻击伤害，不能清零）。
        e.health = Math.max(1, Number(e.maxHealth) || 1);
        e.damageTaken = 0;
        e.engaged = false;
        e.engagedWith = [];
        e.exhausted = true;
        living(st).forEach(function(p) { p.engagedWith = (p.engagedWith || []).filter(function(id) { return String(id) !== String(e.id); }); });
        log(st, e.name + ' 翻回敌人面：治愈全部伤害、脱离所有调查员并横置。');
        return false;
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
    // 09672 剧场的隐蔽值 X = 收割之影充能的一半（向上取整，最多 8）。
    sc.shroudModifier = function(st, inv, l, base) {
        if (l && l.cardId === '09672') {
            return Math.min(8, Math.ceil((Number(charges(st)) || 0) / 2));
        }
        return base;
    };
    sc.hooks.testFlowFinished = function(st, flow) {
        if (!flow) return;
        var invT = pget(st, flow.invId) || st.inv;
        if (!flow.success && invT && String(invT.location) === String(MINE)) {
            // 09673 强制：在锡矿检定失败后受到 1 点伤害。
            if (H.takeDamage) H.takeDamage(st, invT, 1);
            log(st, '锡矿：检定失败后受到 1 点伤害。');
        }
        if (!flow.success && flow.token === 'cultist') addCharge(st, 1);
    };
    sc.hooks.enemyEngaged = function(st, ctx) {
        if (ctx && ctx.enemy && String(ctx.enemy.key) === TZU) { st.flags.shTzuRevealed = true; checkAct(st); }
    };
    // 官方 Forced：魂灵「将要被击败」时翻面并结算另一面，而不是被击败。
    sc.hooks.enemyWouldBeDefeated = function(st, ctx) {
        var e = ctx && ctx.enemy;
        if (e && e.shGeist) resolveGeistFlip(st, e);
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
            placeMinis(st, e.location || WEST, sh, 2);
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
    // 魂灵「将被击败」时改为翻面结算，而非普通死亡。
    sc.hooks.enemyWouldBeDefeated = function(st, ctx) {
        var e = ctx && ctx.enemy;
        if (!e || !e.shGeist) return;
        resolveGeistFlip(st, e);
    };
    sc.hooks.choiceResolved = function(st, p) {
        if (!p || !p.id) return;
        var inv = pget(st, p.invId || (p.inv && (p.inv.id || p.inv)));
        if (!inv) return;
        if (p.id === 'shEastMove') {
            var links = (p.data && p.data.links) || [];
            var lid = links[Number(p.choice)] || links[0];
            if (!lid) return;
            if (H.moveInvestigator && !H.moveInvestigator(st, inv, lid)) return;
            log(st, inv.name + ' 移动到' + (loc(st, lid) ? loc(st, lid).name : lid) + '。');
            return;
        }
        if (p.id === 'shTradeKitten') { tradeAsset(st, inv, p.choice); return; }
        if (p.id === 'shGeistCost') {
            var d = p.data || {};
            var target = (st.enemies || []).filter(function(x) { return String(x.id) === String(d.enemyId); })[0];
            if (!target) return;
            var red = 0;
            if (d.kind === 'hand') {
                var n = Math.max(1, Math.min(3, Number(p.choice) || 1));
                for (var i = 0; i < n && inv.hand.length; i++) {
                    var idx = Math.floor(Math.random() * inv.hand.length);
                    var cardId = inv.hand[idx];
                    inv.hand.splice(idx, 1);
                    (inv.discard = inv.discard || []).push(cardId);
                }
                red = n;
                log(st, inv.name + ' 随机弃掉 ' + n + ' 张手牌。');
            } else if (d.kind === 'horror') {
                var hn = Math.max(1, Math.min(3, Number(p.choice) || 1));
                if (H.takeHorror) H.takeHorror(st, inv, hn);
                red = hn;
                log(st, inv.name + ' 承受 ' + hn + ' 点恐惧。');
            } else if (d.kind === 'asset') {
                var a = controlAssets(inv).filter(function(x) { return String(x.id) === String(p.choice); })[0];
                if (!a) return;
                inv.assets = (inv.assets || []).filter(function(x) { return String(x) !== String(a.id); });
                inv.assetInstances = (inv.assetInstances || []).filter(function(x) { return String(x.id) !== String(a.id); });
                inv.soakAssets = (inv.soakAssets || []).filter(function(x) { return String(x.id) !== String(a.id); });
                red = Number(a.cost) || 0;
                log(st, inv.name + ' 弃掉' + a.name + '（费用 ' + red + '）。');
            }
            runGeistTest(st, inv, d.enemyId, d.stat || 'will', red, Math.random);
            return;
        }
        if (p.id === 'shPeek') {
            var key = String(p.choice || '');
            if (key.indexOf('mini:') === 0) {
                var m = minis(st).filter(function(x) { return String(x.uid) === key.slice(5); })[0];
                if (!m) return;
                var isDecoy = m.kind === 'decoy';
                m.peeked = true;
                var body = isDecoy
                    ? '这张迷你卡是「诱饵」：它没有任何效果，揭开它也不会触发所在地点的效果。'
                    : '这张迷你卡是子三娘（本体）：它才是真正的隐匿敌人。';
                if (H.peek) H.peek(st, inv, { id: 'shPeek:mini:' + m.uid, title: '美拉提的商店 · 迷你卡', body: body, card: isDecoy ? '诱饵' : '子三娘', log: '你查看了' + (loc(st, m.loc) ? loc(st, m.loc).name : '某地点') + '的一张迷你卡：' + (isDecoy ? '诱饵' : '子三娘（本体）') + '。' });
                else log(st, '（仅' + inv.name + '查看）这张迷你卡是：' + (isDecoy ? '诱饵' : '子三娘的迷你卡'));
                return;
            }
            if (key.indexOf('geist:') === 0) {
                var e = (st.enemies || []).filter(function(x) { return String(x.id) === key.slice(6); })[0];
                if (!e) return;
                e.shPeeked = true;
                var back = geistBackName(e.key);
                var geoBody = '背面是故事面' + (back ? '「' + back.name + '」' : '「已超度」') + '：' + (back ? back.hint : '它会告诉你哪种记忆能让它安息。');
                if (H.peek) H.peek(st, inv, { id: 'shPeek:geist:' + e.id, title: '美拉提的商店 · ' + (e.name || '魂灵') + ' 的背面', body: geoBody, card: back ? back.name : '已超度', log: '你看了' + (e.name || '一只魂灵') + '的背面：' + (back ? '「' + back.name + '」' : '「已超度」') + '。' });
                else log(st, '（仅' + inv.name + '查看）' + e.name + ' 的背面：替代面「已超度」。');
            }
            return;
        }
        if (p.id === 'shClubHeal') {
            if (String(p.choice) === 'inv') {
                inv.damage = Math.max(0, (Number(inv.damage) || 0) - 1);
                inv.horror = Math.max(0, (Number(inv.horror) || 0) - 1);
                log(st, inv.name + ' 回复 1 伤害与 1 恐惧。');
                return;
            }
            var ids = (p.data && p.data.allies) || [];
            var idx = Number(String(p.choice).replace(/^ally/, ''));
            var soakId = ids[idx];
            var soak = (inv.soakAssets || []).filter(function(x) { return String(x.id) === String(soakId); })[0];
            if (!soak) return;
            soak.health = Math.min(Number(soak.healthMax) || 0, (Number(soak.health) || 0) + 1);
            soak.sanity = Math.min(Number(soak.sanityMax) || 0, (Number(soak.sanity) || 0) + 1);
            log(st, soak.name + ' 回复 1 伤害与 1 恐惧。');
        }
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
        // 官方设置：三张魂灵随机落在三个不同地点。
        var spots = shuffle(ALL.slice()).slice(0, 3);
        GEIST_KEYS.forEach(function(k, i) { spawnGeist(st, k, spots[i]); });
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


