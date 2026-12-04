/* 猩红钥匙《血色阴影 / Sanguine Shadows》09545 手工实现。
   依据：官方 Campaign Guide 第 56–79 页、09545–09565 卡面。
   核心：七地点随机移除一地点、六个标的、红衣女郎 Concealed 5、
   议程1收集标的、幕1交战推进、幕2谈判/击败改为推进、幕2背面
   The Getaway、幕间 Cast a Light、见红追加场景、分裂精魂、结局 R1/R2/R3。 */
(function() {
    'use strict';
    var E = window.ArkhamEngine;
    if (!E || !E.SCENARIOS) return;
    var SC = E.SCENARIOS;
    var H = E.helpers || {};
    var sc = SC.oa_09545;
    if (!sc) return;
    sc.hooks = {};
    sc.fidelity = 'manual';
    sc.how = '《血色阴影》手工实现：七地点随机移除一处，六个标的分布在其余地点；红衣女郎 Concealed 5；第1幕收集标的推进，第2幕交战或谈判后进入 The Getaway，幕间 Cast a Light，见红追加场景，按分裂精魂与最终选择进入 R1/R2/R3。';

    var P = function(x) { return 'oa_09545_' + x; };
    var MAYO = P('09549'), CASA = P('09550'), CATH = P('09551'), CEM = P('09552');
    var PAL = P('09553'), CAB = P('09554'), BAN = P('09555'), TEA = P('09556');
    var OUTER = [CASA, CATH, CEM, PAL, CAB, BAN, TEA];
    var ALL = [MAYO].concat(OUTER);
    var LCR = 'oa_e_09545_09557', LCRB = '09557b';
    var NG = 'oa_e_09545_09558', WATCHER = 'oa_e_09545_09563', KA = 'oa_e_09545_09564';
    var CAT = 'oa_t_09545_09559', CARD = 'oa_t_09545_09560', OUT = 'oa_t_09545_09561';
    var AG1 = '09546', AG2 = '09562', ACT1 = '09547', ACT2 = '09548', KEYA = '09565a', KEYB = '09565b';
    var BASE_CLUES = { '09549': 1, '09550': 2, '09551': 1, '09552': 3, '09553': 1, '09554': 2, '09555': 1, '09556': 1 };
    var SHADOW = 'oa_09545_shadow';
    var HUNTING = '01172', ONWINGS = '01173', LOCKED = '01174';
    var ENVOY = '09720', INPLAIN = '09721';
    var PINCH = '09718', HEAVY = '09719';
    var KNIVES = '09722', UNDERCOVER = '09723';
    var SEEING_SHADOWS = '09724', FIGURES = '09725';

    // 官方七个遭遇组中的全部卡牌与数量（ArkhamDB：tskc / 01172–01174、09558–09561、09718–09725）。
    var ENCOUNTER_DEFS = [
        { key: HUNTING, name: '猎手夜魇', enemy: HUNTING, quantity: 2 },
        { key: NG, name: '履约夜魇', enemy: NG, quantity: 2 },
        { key: ENVOY, name: '同志会使者', enemy: ENVOY, quantity: 2 },
        { key: LOCKED, name: '锁门', effect: 'sgLockedDoor', quantity: 2 },
        { key: ONWINGS, name: '暗翼扑来', effect: 'sgOnWings', quantity: 2 },
        { key: CAT, name: '猫抓老鼠', effect: 'sgCat', quantity: 2 },
        { key: CARD, name: '来访名片', effect: 'sgCallingCard', quantity: 2 },
        { key: OUT, name: '技高一筹', effect: 'sgOutsmarted', quantity: 2 },
        { key: PINCH, name: '现实刺痛', effect: 'sgPinch', quantity: 2 },
        { key: HEAVY, name: '暴雨', effect: 'sgHeavyRain', quantity: 2 },
        { key: INPLAIN, name: '明处藏身', effect: 'sgInPlainSight', quantity: 2 },
        { key: KNIVES, name: '黑暗中的刀', effect: 'sgKnives', quantity: 2 },
        { key: UNDERCOVER, name: '卧底', effect: 'sgUndercover', quantity: 2 },
        { key: SEEING_SHADOWS, name: '见影', effect: 'sgSeeingShadows', quantity: 2 },
        { key: FIGURES, name: '暗影群像', effect: 'sgFigures', quantity: 2 }
    ];

    if (E.ENEMIES) {
        if (!E.ENEMIES[HUNTING]) E.ENEMIES[HUNTING] = {
            name: '猎手夜魇', fight: 3, evade: 1, health: 4, damage: 1, horror: 1,
            traits: '夜魇. 怪物', hunter: true, doubleEvadePenalty: true, evadePenaltyDouble: true
        };
        if (!E.ENEMIES[ENVOY]) E.ENEMIES[ENVOY] = {
            name: '同志会特使', fight: 2, evade: 2, health: 3, damage: 1, horror: 0,
            traits: '同志会. 人类', aloof: true, patrolChoice: true
        };
    }

    function clone(x) { return JSON.parse(JSON.stringify(x || {})); }
    function players(st) { return (st.players || []).filter(function(p) { return !p.defeated; }); }
    function alive(st) { return players(st).filter(function(p) { return !p.resigned; }); }
    function countP(st) { return Math.max(1, players(st).length); }
    function loc(st, id) { return (st.locations || {})[id] || null; }
    function inPlay(st, id) { var l = loc(st, id); return !!(l && l.inPlay !== false); }
    function log(st, s) { if (H.log) H.log(st, s); }
    function shuffle(a) {
        for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
        return a;
    }
    function cardOf(st, key) {
        var deck = (st.encounter && st.encounter.deck) || [];
        var found = deck.filter(function(c) { return String(c.key) === String(key); })[0];
        if (found) return found;
        return (sc.encounters || []).filter(function(c) { return String(c.key) === String(key); })[0] || null;
    }
    function tuneEnemies() {
        var ng = E.ENEMIES && E.ENEMIES[NG];
        if (ng) { ng.doubleFightPenalty = true; }
        var wt = E.ENEMIES && E.ENEMIES[WATCHER];
        if (wt) {
            wt.elite = true; wt.retaliate = true;
            /* 09563：5[每人]生命、胜利2、人形/同志会/精英。 */
            wt.healthPerInvestigator = true;
            wt.victory = 2;
            if (!wt.traits) wt.traits = '人形. 同志会. 精英';
        }
        var lc = E.ENEMIES && E.ENEMIES[LCR];
        if (lc) {
            /* 09557：胜利1、精英，人形/同志会。 */
            lc.elite = true;
            lc.victory = 1;
            if (!lc.traits) lc.traits = '人形. 同志会. 精英';
        }
    }
    function makeShadow(st, key) {
        var base = (E.ENEMIES || {})[key] || {};
        var e = {
            id: 'sgshadow_' + (st.flags.sgShadowSeq = (Number(st.flags.sgShadowSeq) || 0) + 1),
            shadowKey: 'sgshadow_' + (Number(st.flags.sgShadowSeq) || 0),
            key: key, cardId: base.cardId || key.split('_').pop(), name: base.name || key,
            fight: Number(base.fight) || 0, evade: Number(base.evade) || 0,
            health: Number(base.health) || 1, maxHealth: Number(base.health) || 1,
            damage: Number(base.damage) || 0, horror: Number(base.horror) || 0,
            traits: base.traits || '同志会. 精英', elite: true, retaliate: !!base.retaliate,
            concealed: key === LCR ? 5 : 4
        };
        return e;
    }
    function shadows(st) { st.flags.sgShadows = st.flags.sgShadows || []; return st.flags.sgShadows; }
    function shadowByKey(st, key) { return shadows(st).filter(function(e) { return e.key === key; })[0] || null; }
    function minis(st) { st.flags.sgMinis = st.flags.sgMinis || []; return st.flags.sgMinis; }
    function miniAt(st, locId) { return minis(st).filter(function(m) { return String(m.loc) === String(locId); }); }
    function miniByUid(st, uid) { return minis(st).filter(function(m) { return String(m.uid) === String(uid); })[0] || null; }
    function removeMini(st, m) {
        st.flags.sgMinis = minis(st).filter(function(x) { return x !== m; });
    }
    function addMini(st, kind, locId, enemyKey) {
        var m = { uid: 'sgm' + (st.flags.sgMiniSeq = (Number(st.flags.sgMiniSeq) || 0) + 1), kind: kind, loc: locId, enemyKey: enemyKey || null };
        minis(st).push(m);
        return m;
    }
    function miniLabel(m) {
        return m && m.kind === 'lcr' ? '红衣女郎' : (m && m.kind === 'ka' ? '分裂精魂' : '诱饵');
    }
    function clearMinis(st) { st.flags.sgMinis = []; }
    function ensureShadow(st) {
        st.locations = st.locations || {};
        if (!st.locations[SHADOW]) {
            st.locations[SHADOW] = {
                id: SHADOW, name: '阴影', inPlay: true, revealed: true, shadow: true,
                links: [], clues: 0, shroud: 99, traits: '阴影', noInvestigate: true
            };
        }
    }
    function intoShadow(st, p) {
        ensureShadow(st);
        p.sgShadowPrev = p.location;
        p.location = SHADOW;
        p.inShadows = true;
        p.sgShadow = true;
        (st.enemies || []).forEach(function(e) {
            if ((e.engagedWith || []).some(function(id) { return String(id) === String(p.id); })) {
                e.engagedWith = (e.engagedWith || []).filter(function(id) { return String(id) !== String(p.id); });
                e.engaged = false;
            }
        });
        p.engagedWith = [];
        log(st, p.name + '滑入阴影：不在任何地点，直到下回合开始返回之前地点。');
    }
    function outShadow(st, p) {
        if (!p || !p.sgShadow) return;
        var prev = p.sgShadowPrev;
        if (!prev || !inPlay(st, prev)) prev = MAYO;
        p.location = prev;
        p.inShadows = false;
        p.sgShadow = false;
        log(st, p.name + '从阴影返回' + (loc(st, prev) ? loc(st, prev).name : '之前地点') + '。');
    }

    function addShadowAsset(st, e) {
        st.storyAssets = st.storyAssets || [];
        if (st.storyAssets.some(function(a) { return a.sgShadowKey === e.shadowKey; })) return;
        st.storyAssets.push({
            key: e.shadowKey, cardId: '09545_shadow', name: '阴影 · ' + e.name, global: true, story: true,
            sgShadowKey: e.shadowKey,
            text: '隐匿' + (Number(e.concealed) || 1) + '：在阴影中，不在任何地点。'
        });
    }
    function removeShadowAsset(st, e) {
        st.storyAssets = (st.storyAssets || []).filter(function(a) { return a.sgShadowKey !== e.shadowKey; });
    }
    function distribute(st, e, locIds, x) {
        locIds = (locIds || []).filter(function(id) { return inPlay(st, id); });
        if (!locIds.length) return;
        var cards = [{ kind: 'lcr', enemyKey: e.shadowKey }];
        for (var i = 0; i < (x == null ? 5 : x); i++) cards.push({ kind: 'decoy', enemyKey: null });
        cards = shuffle(cards);
        cards.forEach(function(c, i) {
            var dest = locIds[i % locIds.length];
            addMini(st, c.kind, dest, c.enemyKey);
        });
    }
    function concealLcr(st) {
        var e = shadowByKey(st, LCR);
        if (!e) {
            e = makeShadow(st, LCR);
            e.concealed = 5;
            shadows(st).push(e);
            addShadowAsset(st, e);
        }
        e.location = null;
        distribute(st, e, targetLocs(st), 5);
        log(st, '红衣女郎结算隐匿5：6张隐匿迷你卡尽可能平均分发到每个有标的地点。');
        return e;
    }
    function concealKa(st) {
        var e = shadowByKey(st, KA);
        if (!e) {
            e = makeShadow(st, KA);
            e.concealed = 4;
            shadows(st).push(e);
            addShadowAsset(st, e);
        }
        var dests = OUTER.filter(function(id) { return inPlay(st, id) && !hasTarget(st, id); });
        if (!dests.length) dests = OUTER.filter(function(id) { return inPlay(st, id); });
        distribute(st, e, dests, 4);
        log(st, '分裂精魂结算隐匿4：5张隐匿迷你卡分发到每个没有标的的非中心地点。');
        return e;
    }

    function hasTarget(st, id) { var l = loc(st, id); return !!(l && l.targetResource); }
    function targetLocs(st) { return ALL.filter(function(id) { return inPlay(st, id) && hasTarget(st, id); }); }
    function refTargets(st) { return Number(st.flags.sgRefTargets) || 0; }
    function lcrTargets(st) { return Number(st.flags.sgLcrTargets) || 0; }
    function setTarget(st, id, on) {
        var l = loc(st, id);
        if (!l) return;
        l.targetResource = !!on;
        l.sgTarget = !!on;
    }
    function removeAllTargets(st) {
        ALL.forEach(function(id) { setTarget(st, id, false); });
        st.flags.sgTargets = [];
    }
    function addRefTarget(st) {
        st.flags.sgRefTargets = refTargets(st) + 1;
        refreshRefAsset(st);
    }
    function refreshRefAsset(st) {
        st.storyAssets = st.storyAssets || [];
        var a = st.storyAssets.filter(function(x) { return x.key === '09545_ref'; })[0];
        if (!a) {
            a = { key: '09545_ref', cardId: '09545', name: '冒险参考卡 · 标的', global: true, story: true };
            st.storyAssets.push(a);
        }
        a.name = '冒险参考卡 · 标的 ' + refTargets(st) + '/3';
        a.text = '幕2背面放在此处的标的。达到3个时进入幕间 Cast a Light。';
    }
    function refillClues(st) {
        ALL.forEach(function(id) {
            var l = loc(st, id);
            if (l) l.clues = BASE_CLUES[id.split('_').pop()] || 1;
        });
    }
    function fixLinks(st) {
        var ring = OUTER.filter(function(id) { return inPlay(st, id); });
        ALL.forEach(function(id) {
            var l = loc(st, id);
            if (l && l.inPlay !== false) l.links = [];
        });
        if (loc(st, MAYO)) loc(st, MAYO).links = ring.slice();
        ring.forEach(function(id, i) {
            var l = loc(st, id);
            if (!l) return;
            l.links = [MAYO];
            if (ring.length > 1) {
                l.links.push(ring[(i + ring.length - 1) % ring.length]);
                l.links.push(ring[(i + 1) % ring.length]);
            }
        });
    }
    function nearestTarget(st, fromId) {
        var targets = targetLocs(st);
        if (!targets.length) return null;
        var start = fromId || MAYO;
        var dist = {}; dist[start] = 0;
        var q = [start];
        while (q.length) {
            var cur = q.shift();
            var l = loc(st, cur);
            if (!l) continue;
            (l.links || []).forEach(function(n) {
                if (dist[n] == null) { dist[n] = dist[cur] + 1; q.push(n); }
            });
        }
        var best = null;
        targets.forEach(function(id) {
            if (dist[id] != null && (best == null || dist[id] < dist[best])) best = id;
        });
        return best || targets[Math.floor(Math.random() * targets.length)];
    }

    function agendaCard(st) { return (st.agenda && st.agenda.cardId) || ''; }
    function inSeeingRed(st) { return agendaCard(st) === AG2; }
    function lcrEnemy(st) { return (st.enemies || []).filter(function(e) { return e.key === LCR && e.health > 0; })[0] || null; }
    function watcher(st) { return (st.enemies || []).filter(function(e) { return e.key === WATCHER && e.health > 0; })[0] || null; }
    function lcrInPlayOrShadow(st) { return lcrEnemy(st) || shadowByKey(st, LCR); }
    function lcrLocation(st) {
        var e = lcrEnemy(st);
        if (e) return e.location;
        var m = minis(st).filter(function(x) { return x.kind === 'lcr'; })[0];
        return m ? m.loc : MAYO;
    }
    function lcrAttack(st, inv) {
        if (!inv) return;
        H.takeDamage(st, inv, 1);
        if (st.phase !== 'ended') H.takeHorror(st, inv, 1);
        log(st, '红衣女郎攻击 ' + inv.name + '（1伤害/1恐惧）。');
    }
    function nearestCoterie(st, inv) {
        var es = (st.enemies || []).filter(function(e) { return e.health > 0 && /同志会|Coterie/.test(String(e.traits || '')); });
        if (lcrInPlayOrShadow(st) && !es.some(function(e) { return e.key === LCR; })) es.push(lcrInPlayOrShadow(st));
        if (!es.length) return null;
        // 最近的按地点图距离；阴影中的红衣女郎视为其迷你卡所在地。
        var base = inv.location || MAYO;
        var dist = {}; dist[base] = 0; var q = [base];
        while (q.length) {
            var cur = q.shift(); var l = loc(st, cur); if (!l) continue;
            (l.links || []).forEach(function(n) { if (dist[n] == null) { dist[n] = dist[cur] + 1; q.push(n); } });
        }
        var best = es[0], bd = 999;
        es.forEach(function(e) {
            var at = e.location || lcrLocation(st);
            var d = dist[at] == null ? 999 : dist[at];
            if (d < bd) { bd = d; best = e; }
        });
        return best;
    }
    function coterieAttack(st, inv, e) {
        if (!e) return;
        var lcr = e.key === LCR;
        if (lcr) {
            lcrAttack(st, inv);
            return;
        }
        H.takeDamage(st, inv, Number(e.damage) || 1);
        if (st.phase !== 'ended') H.takeHorror(st, inv, Number(e.horror) || 1);
        log(st, (e.name || '同志会敌人') + '攻击 ' + inv.name + '。');
    }
    function openElderThing(st, inv) {
        if (!inv) return;
        st.pendingChoice = {
            id: 'sgElderThing', inv: inv.id, invName: inv.name, title: '古神标记',
            text: '选择一项：在议程放置1个毁灭标记，或最近的同志会敌人攻击你（包括阴影中的敌人）。',
            data: {}, options: [{ key: 'doom', label: '放置1个毁灭标记' }, { key: 'enemy', label: '最近的同志会敌人攻击' }]
        };
    }
    function openHeavyRain(st) {
        var q = st.flags.sgHeavyRain;
        if (!q || !q.left) { st.flags.sgHeavyRain = null; st.pendingChoice = null; return; }
        var inv = (st.players || []).filter(function(p) { return String(p.id) === String(q.inv); })[0];
        if (!inv) { st.flags.sgHeavyRain = null; return; }
        var opts = [{ key: 'horror', label: '受到1点恐惧' }];
        if ((Number(inv.clues) || 0) >= 1) opts.push({ key: 'clue', label: '把1个自己的线索放到所在地点' });
        st.pendingChoice = {
            id: 'sgHeavyRain', inv: inv.id, invName: inv.name, title: '暴雨',
            text: '剩余' + q.left + '次：选择受1恐惧，或把1个线索放到所在地点。', data: {}, options: opts
        };
    }
    function handCards(inv) {
        return (inv.hand || []).map(function(c, i) {
            var id = typeof c === 'string' ? c : (c && c.id);
            var meta = (E.CARDS || {})[id] || {};
            return { index: i, id: id, name: meta.name || String(id), weakness: !!meta.weakness || /weakness/i.test(String(meta.type || '')) };
        });
    }
    function openPinchCards(st, inv) {
        var left = Number(st.flags.sgPinchLeft) || 0;
        var pool = handCards(inv).filter(function(c) { return !c.weakness; });
        if (!left || !pool.length) { st.flags.sgPinchLeft = 0; st.pendingChoice = null; return; }
        st.pendingChoice = {
            id: 'sgPinchCard', inv: inv.id, invName: inv.name, title: '现实刺痛',
            text: '还需弃掉' + left + '张非弱点手牌。选择要弃掉的牌。', data: {},
            options: pool.map(function(c) { return { key: 'c:' + c.index, label: c.name }; })
        };
    }

    function envoyAt(st, locId) {
        return (st.enemies || []).filter(function(e) {
            return e && e.health > 0 && e.key === ENVOY && !e.exhausted && String(e.location) === String(locId);
        })[0] || null;
    }
    function triggerPlainSight(st, inv, enemyKey) {
        if (!enemyKey || !inv) return;
        var att = (st.attachments || []).filter(function(a) {
            return a && a.cardId === INPLAIN && (String(a.targetKey) === String(enemyKey) || String(a.targetId) === String(enemyKey));
        })[0];
        if (!att) return;
        var sh = shadowByKey(st, enemyKey);
        if (!sh) return;
        if (enemyKey === LCR) lcrAttack(st, inv);
        else {
            H.takeDamage(st, inv, Number(sh.damage) || 0);
            if (st.phase !== 'ended') H.takeHorror(st, inv, Number(sh.horror) || 0);
        }
        st.flags.sgPlainSightKey = enemyKey;
        st.flags.sgPlainSightRound = st.round;
        if (H.discardAttachment) H.discardAttachment(st, att);
        log(st, '明处藏身：' + (sh.name || enemyKey) + '攻击' + inv.name + '，本轮战斗值+2。');
    }
    sc.enemyFightBonus = function(st, e) {
        if (!e) return 0;
        if (st.flags.sgPlainSightKey === e.key && Number(st.flags.sgPlainSightRound) === Number(st.round)) return 2;
        return 0;
    };

    function exposeMini(st, inv, m) {
        if (!m) return false;
        var at = m.loc;
        removeMini(st, m);
        triggerPlainSight(st, inv, m.enemyKey);
        if (m.kind === 'decoy') {
            var knives = (inv.threats || []).filter(function(t) { return t && t.sgKnives; })[0];
            if (knives && Number(knives.sgUsedRound) !== Number(st.round)) {
                knives.sgUsedRound = st.round;
                H.takeDamage(st, inv, 2);
                log(st, '黑暗中的刀：你揭露诱饵后受到2点伤害（每轮一次）。');
            }
            log(st, '揭露的是诱饵。');
            if (inSeeingRed(st)) {
                H.addDoom(st, 1);
                log(st, '见红：揭露诱饵后在本议程放置1个毁灭标记。');
            } else {
                lcrAttack(st, inv);
            }
            return true;
        }
        if (m.kind === 'lcr') {
            var sh = shadowByKey(st, LCR);
            if (sh) {
                removeShadowAsset(st, sh);
                st.flags.sgShadows = shadows(st).filter(function(x) { return x !== sh; });
            }
            var e = H.spawnEnemy(st, LCR, at);
            if (!e) return true;
            e.cardId = '09557';
            e.elite = true;
            e.concealed = 0;
            e.engaged = true;
            e.engagedWith = players(st).filter(function(p) { return p.location === at; }).map(function(p) { return p.id; });
            e.engagedWith.forEach(function(pid) {
                var p = (st.players || []).filter(function(x) { return x.id === pid; })[0];
                if (p) { p.engagedWith = p.engagedWith || []; if (p.engagedWith.indexOf(e.id) < 0) p.engagedWith.push(e.id); }
            });
            if (st.act && st.act.stage >= 2) {
                e.parley = { custom: true, label: '谈判' };
                e.cannotDefeat = true;
            }
            log(st, '揭露了红衣女郎！她在' + (loc(st, at) ? loc(st, at).name : at) + '入场并与调查员交战。');
            H.runScenarioHook && H.runScenarioHook(st, 'enemyEngaged', { enemy: e, inv: inv });
            if (H.checkAct) H.checkAct(st);
            return true;
        }
        if (m.kind === 'ka') {
            log(st, '揭露了分裂精魂！它对血色监视者造成5点伤害，然后返回阴影并重新结算隐匿4。');
            var w = watcher(st);
            if (w && H.damageEnemy) H.damageEnemy(st, w, 5);
            st.flags.sgKaTouched = true;
            concealKa(st);
            return true;
        }
        return true;
    }

    function rebuildEncounter(st) {
        st.encounter = st.encounter || { deck: [], discard: [] };
        st.encounter.deck = [];
        ENCOUNTER_DEFS.forEach(function(def) {
            for (var i = 0; i < (Number(def.quantity) || 1); i++) {
                var card = clone(def);
                delete card.quantity;
                st.encounter.deck.push(card);
            }
        });
        st.encounter.discard = st.encounter.discard || [];
        shuffle(st.encounter.deck);
    }

    sc.hooks.setup = function(st) {
        st.flags = st.flags || {};
        st.phase = 'investigation';
        tuneEnemies();
        rebuildEncounter(st);
        st.flags.sgShadows = [];
        st.flags.sgMinis = [];
        st.flags.sgShadowSeq = 0;
        st.flags.sgMiniSeq = 0;
        st.flags.sgTargets = [];
        st.flags.sgRefTargets = 0;
        st.flags.sgLcrTargets = 0;
        st.flags.sgCallingCards = [];
        st.flags.sgResolution = null;
        st.flags.sgTimeDelta = 0;
        st.flags.sgBolivarTrust = st.flags.sgBolivarTrust || 'neither';
        st.boss = null;
        sc.boss = null;

        // 随机移除一个外围地点。
        var removed = OUTER[Math.floor(Math.random() * OUTER.length)];
        ALL.forEach(function(id) {
            var l = loc(st, id);
            if (!l) return;
            l.inPlay = id === MAYO || id !== removed;
            l.revealed = true;
            l.sgTarget = false;
            l.targetResource = false;
        });
        fixLinks(st);
        // 所有调查员从五月大道开始。
        players(st).forEach(function(p) { p.location = MAYO; });
        if (st.inv) st.inv.location = MAYO;
        refillClues(st);
        // 每个非中心地点放1个标的。
        OUTER.forEach(function(id) {
            if (!inPlay(st, id)) return;
            setTarget(st, id, true);
            st.flags.sgTargets.push(id);
        });
        log(st, 'Setup：随机移除 ' + (loc(st, removed) ? loc(st, removed).name : removed) + '；六个外围地点各放置1个标的。');
        // 红衣女郎与分裂精魂放在一边。
        var lcrShadow = makeShadow(st, LCR);
        lcrShadow.concealed = 5;
        shadows(st).push(lcrShadow);
        addShadowAsset(st, lcrShadow);
        var kaShadow = makeShadow(st, KA);
        kaShadow.concealed = 4;
        shadows(st).push(kaShadow);
        addShadowAsset(st, kaShadow);
        concealLcr(st);
        // 议程1：毁灭1[每名调查员]；幕1。
        st.agenda = {
            stage: 1, doom: countP(st), max: 7, label: '议程 · 她在哪儿……？', cardId: AG1,
            stages: [{ doom: 7, label: '议程 · 她在哪儿……？', cardId: AG1, terminal: true }]
        };
        st.act = {
            stage: 1, label: '幕 · 猩红阴影', cardId: ACT1, clues: 0, group: false,
            text: '目标：揭露窃贼的下落。如果有调查员与红衣女郎交战，推进。'
        };
        st.xp = Number(sc.xp) || 0;
        st.winOnFinalAct = false;
        st.keys = [];
        st.flags.sgSetupDone = true;
        st.flags.sgRefTargets = 0;
        refreshRefAsset(st);
        log(st, 'Setup：议程1放置 ' + countP(st) + ' 毁灭；红衣女郎以隐匿5进入阴影。');
    };

    /* ====================== 幕/议程推进 ====================== */
    function resetCycle(st) {
        st.act.stage = 1;
        st.act.cardId = ACT1;
        st.act.label = '幕 · 猩红阴影';
        st.act.clues = 0;
        st.act.group = false;
        st.act.text = '目标：揭露窃贼的下落。如果有调查员与红衣女郎交战，推进。';
        st.agenda = {
            stage: 1, doom: countP(st), max: 7, label: '议程 · 她在哪儿……？', cardId: AG1,
            stages: [{ doom: 7, label: '议程 · 她在哪儿……？', cardId: AG1, terminal: true }]
        };
        var e = lcrEnemy(st);
        if (e) {
            e.health = Number(e.maxHealth) || 2;
            e.engaged = false;
            e.engagedWith = [];
            e.parley = null;
            e.cannotDefeat = false;
        }
        st.enemies = (st.enemies || []).filter(function(x) { return x.key !== LCR; });
        concealLcr(st);
    }

    function agendaBack(st) {
        log(st, '议程1背面 Bamboozled!：揭示场上每张隐匿迷你卡，移出所有诱饵。');
        var lcrMini = minis(st).filter(function(m) { return m.kind === 'lcr'; })[0];
        clearMinis(st);
        var at = lcrMini ? lcrMini.loc : MAYO;
        var target = nearestTarget(st, at);
        if (target) {
            setTarget(st, target, false);
            st.flags.sgLcrTargets = lcrTargets(st) + 1;
            log(st, '红衣女郎在' + (loc(st, target) ? loc(st, target).name : target) + '收集1个标的（共' + lcrTargets(st) + '个）。');
        }
        if (lcrTargets(st) >= 3) {
            st.pendingResolution = {
                id: 'sgR3', title: '红衣女郎带着三个标的离开', text: '红衣女郎已收集3个标的。她消失在布宜诺斯艾利斯的夜色中。',
                choices: ['R3']
            };
            return;
        }
        var e = shadowByKey(st, LCR);
        if (e) e.location = null;
        concealLcr(st);
        resetCycle(st);
        refillClues(st);
        log(st, '议程1背面：幕与议程重置为1；每个地点补线索到其线索值。');
    }

    function actBack(st) {
        log(st, '幕2背面 The Getaway：红衣女郎夺走离她最近的标的。');
        var at = lcrLocation(st);
        var target = nearestTarget(st, at);
        if (target) {
            setTarget(st, target, false);
            addRefTarget(st);
            log(st, '把' + (loc(st, target) ? loc(st, target).name : target) + '的标的放到冒险参考卡（' + refTargets(st) + '/3）。');
        }
        if (refTargets(st) >= 3) {
            log(st, '冒险参考卡已有3个标的：进入幕间 Cast a Light。');
            openCastLight(st);
            return;
        }
        var e = lcrEnemy(st);
        if (e) {
            e.health = Number(e.maxHealth) || 2;
            e.engaged = false;
            e.engagedWith = [];
            e.parley = null;
            e.cannotDefeat = false;
        }
        st.enemies = (st.enemies || []).filter(function(x) { return x.key !== LCR; });
        clearMinis(st);
        resetCycle(st);
        players(st).forEach(function(p) { p.clues = 0; });
        refillClues(st);
        log(st, 'The Getaway：红衣女郎治愈全部伤害并返回阴影；幕/议程重置为1；每名调查员失去全部线索。');
    }

    sc.hooks.actAdvanced = function(st, ctx) {
        if (!ctx) return;
        if (ctx.from === 2 && !ctx.stage) {
            actBack(st);
            st.actAdvanceOverride = { ok: true, state: st };
        }
        if (ctx.stage === 2) {
            var e = lcrEnemy(st);
            if (e) {
                e.parley = { custom: true, label: '谈判' };
                e.cannotDefeat = true;
            }
            log(st, '幕2：红衣女郎获得谈判；她将要被击败时改为推进。');
        }
    };
    sc.hooks.agendaAdvanced = function(st, ctx) {
        if (!ctx) return;
        if (ctx.terminal && agendaCard(st) === AG1) {
            agendaBack(st);
        } else if (ctx.terminal && agendaCard(st) === AG2) {
            players(st).forEach(function(p) {
                p.trauma = p.trauma || { physical: 0, mental: 0 };
                p.trauma.mental = (Number(p.trauma.mental) || 0) + 1;
                p.defeated = true;
                log(st, p.name + '被击败并受到1点精神创伤（见红议程达到阈值）。');
            });
            H.endGame(st, 'lose', '见红议程达到毁灭阈值：所有调查员被击败。');
        }
    };

    /* ====================== 幕间 Cast a Light ====================== */
    function openCastLight(st) {
        if (targetLocs(st).length) {
            st.pendingResolution = {
                id: 'sgCastR1', title: 'Cast a Light：她仍带着标的', text: '场上仍有标的，红衣女郎不会与你们合作。进入 R1。',
                choices: ['R1']
            };
            return;
        }
        st.pendingChoice = {
            id: 'sgCastLight', inv: (st.inv && st.inv.id) || (alive(st)[0] || {}).id,
            invName: (st.inv && st.inv.name) || '',
            title: '幕间 · Cast a Light',
            text: '红衣女郎说真正的威胁是血色监视者。首席调查员必须决定：相信她，还是不相信她？',
            data: {},
            options: [{ key: 'yes', label: '我相信你' }, { key: 'no', label: '抱歉，我不能相信你' }]
        };
    }
    function removeEnemy(st, key) {
        st.enemies = (st.enemies || []).filter(function(e) { return e.key !== key || e.health > 0; });
        var e = (st.enemies || []).filter(function(x) { return x.key === key && x.health > 0; })[0];
        if (e) st.enemies = st.enemies.filter(function(x) { return x !== e; });
    }
    function enterSeeingRed(st) {
        st.flags.sgSeeingRed = true;
        st.flags.sgLcrAlly = true;
        var lead = (st.inv && st.inv.id) || (alive(st)[0] || {}).id;
        st.flags.sgLcrOwner = lead;
        // 红衣女郎翻到剧情资产面。
        var old = lcrEnemy(st);
        if (old) st.enemies = (st.enemies || []).filter(function(e) { return e !== old; });
        var sh = shadowByKey(st, LCR);
        if (sh) {
            removeShadowAsset(st, sh);
            st.flags.sgShadows = shadows(st).filter(function(x) { return x !== sh; });
        }
        clearMinis(st);
        st.storyAssets = st.storyAssets || [];
        var sa = st.storyAssets.filter(function(a) { return a.cardId === LCRB; })[0];
        if (!sa) {
            sa = { key: '09557b', cardId: LCRB, name: '红衣女郎', controller: lead, story: true, global: true };
            st.storyAssets.push(sa);
        }
        sa.controller = lead;
        // 移除幕/议程，换见红。
        st.act = {
            stage: 1, label: '幕 · 见红', cardId: AG2, clues: 0, group: false,
            text: '目标：如果血色监视者被击败，推进。'
        };
        st.agenda = {
            stage: 1, doom: 1, max: 11, label: '议程 · 见红', cardId: AG2,
            stages: [{ doom: 11, label: '议程 · 见红', cardId: AG2, terminal: true }]
        };
        // 随机有标地点生成监视者，移除其他所有标的。
        var tl = targetLocs(st);
        var spawnAt = tl.length ? tl[Math.floor(Math.random() * tl.length)] : TEA;
        var w = H.spawnEnemy(st, WATCHER, spawnAt);
        if (w) { w.elite = true; w.retaliate = true; }
        removeAllTargets(st);
        log(st, '见红：在' + (loc(st, spawnAt) ? loc(st, spawnAt).name : spawnAt) + '生成血色监视者；移除其他所有标的。');
        // 分裂精魂隐匿4分发到无标的非中心地点。
        concealKa(st);
        // 遭遇弃牌堆洗回牌库。
        st.encounter = st.encounter || { deck: [], discard: [] };
        st.encounter.deck = shuffle((st.encounter.deck || []).concat(st.encounter.discard || []));
        st.encounter.discard = [];
        st.pendingChoice = {
            id: 'sgLcrOwner', inv: lead, invName: '',
            title: '红衣女郎站在你这边', text: '选择一名调查员控制红衣女郎剧情资产。',
            data: {},
            options: players(st).map(function(p) { return { key: String(p.id), label: p.name }; })
        };
        log(st, '见红：红衣女郎成为剧情资产；幕/议程换为见红并放置1毁灭。');
    }

    /* ====================== 敌人/移动/回合钩子 ====================== */
    sc.hooks.enemySpawned = function(st, ctx) {
        var e = ctx && ctx.enemy;
        if (!e) return;
        if (e.key === NG) {
            e.doubleFightPenalty = true;
            log(st, '履约夜魇：攻击它时，揭示的每个混乱标记负值修正翻倍。');
        }
        if (e.key === HUNTING) {
            e.doubleEvadePenalty = true;
            log(st, '猎手夜魇：闪避它时，揭示的每个混乱标记负值修正翻倍。');
        }
        if (e.key === ENVOY) {
            e.aloof = true;
            e.patrolChoice = true;
            e.patrolTarget = function(state) {
                return ALL.filter(function(id) {
                    if (!inPlay(state, id)) return false;
                    if (!miniAt(state, id).length) return false;
                    return !(state.enemies || []).some(function(x) { return x.key === ENVOY && x.health > 0 && String(x.location) === String(id); });
                });
            };
            log(st, '同志会使者：冷漠；巡逻到最近的有迷你卡且没有其他同志会使者的地点。');
        }
        if (e.key === WATCHER) { e.elite = true; e.retaliate = true; }
        if (e.key === LCR && st.act && st.act.stage >= 2) {
            e.parley = { custom: true, label: '谈判' };
            e.cannotDefeat = true;
        }
    };
    sc.hooks.enemyEngaged = function(st, ctx) {
        var e = ctx && ctx.enemy;
        var inv = ctx && ctx.inv;
        if (!e || !inv) return;
        if (inv.sgShadow || String(inv.location) === SHADOW) {
            e.engaged = false;
            e.engagedWith = [];
            inv.engagedWith = (inv.engagedWith || []).filter(function(id) { return String(id) !== String(e.id); });
            if (inv.sgShadowPrev && inPlay(st, inv.sgShadowPrev)) e.location = inv.sgShadowPrev;
            log(st, '你身处阴影：敌人改为在你的之前地点生成，不与阴影中的你交战。');
            return;
        }
        if (e.key === LCR && st.act && st.act.stage === 1) {
            H.advanceAct(st);
        }
    };
    sc.hooks.enemyWouldBeDefeated = function(st, ctx) {
        var e = ctx && ctx.enemy;
        if (!e || e.key !== LCR) return;
        if (st.act && st.act.stage === 2 && !st.flags.sgResolution) {
            log(st, '红衣女郎将要被击败：改为推进幕2。');
            H.advanceAct(st);
        }
    };
    sc.hooks.enemyDefeated = function(st, ctx) {
        var e = ctx && ctx.enemy;
        if (e && e.key === ENVOY && minis(st).length) {
            st.pendingChoice = {
                id: 'sgEnvoyLook', inv: (st.inv && st.inv.id) || null, invName: st.inv ? st.inv.name : '',
                title: '同志会使者被击败', text: '查看任意一张迷你卡的已揭露面。', data: {},
                options: minis(st).map(function(m, i) { return { key: 'look:' + m.uid, label: '第' + (i + 1) + '张迷你卡' }; })
            };
        }
        if (e && e.key === WATCHER) {
            st.pendingResolution = {
                id: 'sgR2', title: '血色监视者被击败', text: '监视者被击败，红衣女郎交出钥匙。',
                choices: ['R2']
            };
        }
    };
    sc.hooks.leaveLocation = function(st, ctx) {
        var inv = ctx && ctx.inv;
        var e = lcrEnemy(st);
        if (!inv || !e || !e.engaged) return;
        if ((e.engagedWith || []).some(function(id) { return String(id) === String(inv.id); })) {
            e.engaged = false;
            e.engagedWith = (e.engagedWith || []).filter(function(id) { return String(id) !== String(inv.id); });
            inv.engagedWith = (inv.engagedWith || []).filter(function(id) { return String(id) !== String(e.id); });
            log(st, '红衣女郎的强制：' + inv.name + '移动时她与你解除交战。');
        }
    };
    sc.hooks.turnStart = function(st, ctx) {
        var inv = ctx && ctx.inv;
        if (!inv) return;
        if (inv.sgShadow) {
            outShadow(st, inv);
        }
        if (st.flags.sgElderPending && !st.pendingChoice) {
            var elder = (st.players || []).filter(function(x) { return String(x.id) === String(st.flags.sgElderPending.inv); })[0];
            if (elder) openElderThing(st, elder);
        }
    };
    sc.adjustTestFlow = function(st, flow) {
        if (!flow || flow.token !== 'tablet' || flow.sgTabletDone) return;
        var before = flow.base + flow.mod + flow.bonus + flow.commitBonus;
        if (before < flow.difficulty && (Number(flow.commitBonus) || 0) > 0) {
            flow.sgTabletDone = true;
            flow.commitBonus = 0;
            log(st, '石板：本次检定失败，取消投入卡牌的图标。');
            if (st.flags) st.flags.sgTabletCancelled = true;
        }
    };
    sc.hooks.testFlowFinished = function(st, flow) {
        if (!flow) return;
        var inv = (st.players || []).filter(function(p) { return String(p.id) === String(flow.invId); })[0];
        if (!inv) return;
        var margin = (Number(flow.difficulty) || 0) - (Number(flow.total) || 0);
        if (flow.token === 'cultist' && !flow.success && margin >= 2) {
            var here = miniAt(st, String(inv.location));
            if (here.length) {
                var all = minis(st);
                var slots = [];
                all.forEach(function(m, i) { if (String(m.loc) === String(inv.location)) slots.push(i); });
                var shuffled = here.slice();
                shuffle(shuffled);
                slots.forEach(function(slot, i) { all[slot] = shuffled[i] || all[slot]; });
            }
            log(st, '教徒：本次检定失败且差值至少2，所在地点' + here.length + '张迷你卡洗混。');
        }
        if (flow.token === 'elder_thing' && !flow.success) {
            st.flags.sgElderPending = { inv: inv.id, round: st.round };
            if (!st.pendingChoice) openElderThing(st, inv);
            else log(st, '古神：本次检定的古神效果会在当前选择结算后处理。');
        }
        var see = (inv.threats || []).filter(function(t) { return t && t.sgSeeingShadows; })[0];
        if (see && !flow.success && miniAt(st, String(inv.location)).length) {
            H.takeHorror(st, inv, 1);
            log(st, '见影：你在有迷你卡的地点检定失败，受到1点恐惧。');
        }
    };
    sc.hooks.playerTurnEnd = function(st, ctx) {
        var inv = ctx && ctx.inv;
        if (!inv || inv.defeated) return;
        var knives = (inv.threats || []).filter(function(t) { return t && t.sgKnives; })[0];
        if (!knives) return;
        H.runTestThen(st, 'agility', 3, Math.random, { inv: inv }, function(ok) {
            if (ok) {
                inv.threats = (inv.threats || []).filter(function(t) { return t !== knives; });
                log(st, '黑暗中的刀：回合结束敏捷检定成功，弃掉本卡。');
            } else {
                log(st, '黑暗中的刀：回合结束敏捷检定失败，本卡留在威胁区。');
            }
            return { ok: true, state: st };
        });
    };
    sc.hooks.enemyPhaseEnd = function(st) {
        var w = watcher(st);
        if (!w || w.exhausted) return;
        st.flags.sgWatcherQ = alive(st).map(function(p) { return p.id; });
        openWatcherChoice(st);
    };
    function openWatcherChoice(st) {
        var q = st.flags.sgWatcherQ || [];
        if (!q.length) {
            st.pendingChoice = null;
            H.runUpkeep(st, Math.random);
            return;
        }
        var p = (st.players || []).filter(function(x) { return String(x.id) === String(q[0]); })[0];
        if (!p) { q.shift(); openWatcherChoice(st); return; }
        st.pendingChoice = {
            id: 'sgWatcher', inv: p.id, invName: p.name,
            title: '血色监视者', text: '敌人阶段结束：你必须选择受到2点伤害或2点恐惧。',
            data: {}, options: [{ key: 'damage', label: '受到2点伤害' }, { key: 'horror', label: '受到2点恐惧' }]
        };
    }

    /* ====================== 地点能力 ====================== */
    function canSpendClues(st) { return !(st.flags.sgCallingCards || []).length; }
    function locTest(st, l, inv, stat, title) {
        if (!inv) return null;
        if (!canSpendClues(st)) return '来访名片在场上：不能花费线索。';
        if ((Number(inv.clues) || 0) < 1) return '线索不够。';
        if (!miniAt(st, l.id).length) return '本地点没有隐匿迷你卡。';
        return null;
    }
    function makeLocTest(l, stat, title) {
        return {
            label: '行动：花费1线索 · 检定' + ({ will: '意志', agility: '敏捷', combat: '战斗', intellect: '智力' }[stat] || stat) + '(4)查看迷你卡',
            cost: 1,
            can: function(st, inv) { return locTest(st, l, inv, stat, title); },
            use: function(st, p) {
                st.pendingChoice = {
                    id: 'sgLocTest', inv: p.id, invName: p.name, title: title,
                    text: '可额外花费1个线索，将难度降低2点。选择后检定' + stat + '(4)。',
                    data: { loc: l.id, stat: stat },
                    options: [{ key: 'extra:0', label: '不额外花费线索（难度4）' }, { key: 'extra:1', label: '额外花费1线索（难度2）' }]
                };
                return { text: '你在' + l.name + '开始仔细观察。' };
            }
        };
    }
    sc.locationAbilitiesFor = function(st, l, inv) {
        var out = [];
        if (!l || l.inPlay === false || st.phase === 'ended') return out;
        if (l.id === MAYO) {
            out.push({
                label: '行动：撤退（红衣女郎赢了）', cost: 1,
                use: function(s, p) { p.resigned = true; log(s, p.name + '撤退，离开布宜诺斯艾利斯。'); if (H.checkAct) H.checkAct(s); return { text: '你撤退了。' }; }
            });
            return out;
        }
        if (l.id === CASA) out.push(makeLocTest(l, 'int', '玫瑰宫 · 观察员工'));
        if (l.id === CATH) out.push(makeLocTest(l, 'agility', '主教座堂 · 查看天顶'));
        if (l.id === PAL) out.push(makeLocTest(l, 'combat', '伊拉祖里兹宫 · 闯入庄园'));
        if (l.id === TEA) out.push(makeLocTest(l, 'will', '哥伦布剧院 · 留心梁柱'));
        if (l.id === CEM) {
            out.push({
                label: '行动：花费X线索并受到X恐惧查看X张迷你卡', cost: 1,
                can: function(s) {
                    if (!canSpendClues(s)) return '来访名片在场上：不能花费线索。';
                    if ((Number(inv.clues) || 0) < 1) return '线索不够。';
                    return miniAt(s, CEM).length ? null : '本地点没有隐匿迷你卡。';
                },
                use: function(s, p) {
                    var max = Math.min(Number(p.clues) || 0, miniAt(s, CEM).length, 5);
                    var opts = [];
                    for (var i = 1; i <= max; i++) opts.push({ key: 'x:' + i, label: 'X=' + i + '（花费' + i + '线索，受' + i + '恐惧）' });
                    s.pendingChoice = { id: 'sgCemX', inv: p.id, invName: p.name, title: '雷科莱塔公墓', text: '选择X。', data: { loc: CEM }, options: opts };
                    return { text: '你提灯走进墓园。' };
                }
            });
        }
        if (l.id === BAN) {
            out.push({
                label: '行动：花费X线索与3X资源查看X张迷你卡', cost: 1,
                can: function(s) {
                    if (!canSpendClues(s)) return '来访名片在场上：不能花费线索。';
                    if ((Number(inv.clues) || 0) < 1 || (Number(inv.resources) || 0) < 3) return '线索或资源不够。';
                    return miniAt(s, BAN).length ? null : '本地点没有隐匿迷你卡。';
                },
                use: function(s, p) {
                    var max = Math.min(Number(p.clues) || 0, Math.floor((Number(p.resources) || 0) / 3), miniAt(s, BAN).length, 5);
                    var opts = [];
                    for (var i = 1; i <= max; i++) opts.push({ key: 'x:' + i, label: 'X=' + i + '（花费' + i + '线索与' + (3 * i) + '资源）' });
                    s.pendingChoice = { id: 'sgBankX', inv: p.id, invName: p.name, title: '省立银行', text: '选择X。', data: { loc: BAN }, options: opts };
                    return { text: '你调出银行的档案。' };
                }
            });
        }
        if (l.id === CAB) {
            out.push({
                label: '快速：查看1张迷你卡，然后抽取遭遇牌', cost: 0,
                can: function(s, p) {
                    if (p && p.sgCabRound === s.round) return '市议会本轮已经使用过。';
                    if (!miniAt(s, CAB).length) return '本地点没有隐匿迷你卡。';
                    return null;
                },
                use: function(s, p) {
                    p.sgCabRound = s.round;
                    var m = miniAt(s, CAB)[0];
                    if (m) log(s, '市议会：你查看了' + miniLabel(m) + '（未揭露）。');
                    var opts = [{ key: 'draw', label: '抽取遭遇牌（不取消）' }];
                    if ((Number(p.clues) || 0) >= 2 && canSpendClues(s)) opts.push({ key: 'cancel', label: '花费2线索取消并弃掉该遭遇' });
                    s.pendingChoice = { id: 'sgCabildo', inv: p.id, invName: p.name, title: '市议会', text: '查看迷你卡后，抽取遭遇牌库顶。是否花费2线索取消？', data: {}, options: opts };
                    return { text: '你借着议会的档案作掩护。' };
                }
            });
        }
        if (l.id === SHADOW) return out;
        var locked = (st.attachments || []).filter(function(a) {
            return a && a.targetType === 'location' && String(a.targetId) === String(l.id) && a.cardId === LOCKED;
        });
        if (locked.length) {
            out.push({
                label: '行动：破门（战斗4或敏捷4，成功弃掉锁门）', cost: 1,
                can: function(s) {
                    var n = (s.attachments || []).filter(function(a) {
                        return a && a.targetType === 'location' && String(a.targetId) === String(l.id) && a.cardId === LOCKED;
                    }).length;
                    return n ? null : '这里没有锁门。';
                },
                use: function(s, p) {
                    s.pendingChoice = {
                        id: 'sgLockedDoor', inv: p.id, invName: p.name, title: '锁门',
                        text: '选择战斗或敏捷检定(4)。成功则弃掉这张锁门。', data: { loc: l.id },
                        options: [{ key: 'combat', label: '战斗(4)' }, { key: 'agility', label: '敏捷(4)' }]
                    };
                    return { text: '你准备破门。' };
                }
            });
        }
        return out;
    };

    /* ====================== 谈判 ====================== */
    sc.parleyFor = function(st, inv, e) {
        if (!e || e.key !== LCR) return { ok: false, msg: '这个敌人不能谈判' };
        st.pendingChoice = {
            id: 'sgParley', inv: inv.id, invName: inv.name, title: '与红衣女郎谈判',
            text: '检定智力或敏捷(6)。你可以花费1线索将难度降低2点；如果失败，红衣女郎攻击你。',
            data: {},
            options: [
                { key: 'int:0', label: '智力(6)' }, { key: 'agi:0', label: '敏捷(6)' },
                { key: 'int:1', label: '智力(4) · 花费1线索' }, { key: 'agi:1', label: '敏捷(4) · 花费1线索' }
            ]
        };
        return { ok: true, state: st };
    };

    /* ====================== 遭遇牌 ====================== */
    function surge(st, inv, label) {
        log(st, label + '：涌动，再抽1张遭遇牌。');
        H.drawEncounter(st, Math.random, inv);
    }
    function addThreat(st, inv, threat) {
        inv.threats = inv.threats || [];
        threat.id = st.flags.sgThreatSeq = (Number(st.flags.sgThreatSeq) || 0) + 1;
        inv.threats.push(threat);
        return threat;
    }
    function hasThreat(inv, flag) {
        return (inv.threats || []).some(function(t) { return t && t[flag]; });
    }
    E.registerEncounterEffect('sgLockedDoor', function(st, card, rng, inv) {
        var cands = ALL.filter(function(id) { return inPlay(st, id); }).sort(function(a, b) {
            return (Number(loc(st, b).clues) || 0) - (Number(loc(st, a).clues) || 0);
        });
        var best = cands.filter(function(id) {
            return !(st.attachments || []).some(function(a) {
                return a && a.targetType === 'location' && String(a.targetId) === String(id) && a.cardId === LOCKED;
            });
        })[0];
        if (!best) { log(st, '锁门：没有可附属的地点。'); return; }
        var l = loc(st, best);
        st.attachments = st.attachments || [];
        st.attachments.push({ id: 'sgatt' + (st.flags.sgAttSeq = (Number(st.flags.sgAttSeq) || 0) + 1), cardId: LOCKED, name: '锁门', targetType: 'location', targetId: best, ownerId: inv.id });
        l.noInvestigate = true;
        log(st, '锁门附属到' + l.name + '（当前线索最多且没有同名卡）；该地点不能被调查。');
    });
    E.registerEncounterEffect('sgOnWings', function(st, card, rng, inv) {
        H.runTestThen(st, 'agi', 4, Math.random, { inv: inv }, function(ok) {
            if (!ok) {
                H.takeDamage(st, inv, 1);
                H.takeHorror(st, inv, 1);
                (st.enemies || []).forEach(function(e) {
                    if (e.key === HUNTING) return;
                    e.engaged = false;
                    e.engagedWith = (e.engagedWith || []).filter(function(id) { return String(id) !== String(inv.id); });
                });
                inv.engagedWith = (inv.engagedWith || []).filter(function(id) {
                    var e = (st.enemies || []).filter(function(x) { return String(x.id) === String(id); })[0];
                    return e && e.key === HUNTING;
                });
                H.moveInvestigator(st, inv, MAYO, { via: 'effect' });
                log(st, '暗翼扑来：检定失败，受到1伤害/1恐惧，与所有非夜魇敌人解除交战并移动到五月大道。');
                return { text: '夜魇把你带向市中心。' };
            }
            return { text: '你挣脱了夜魇。' };
        });
    });
    E.registerEncounterEffect('sgPinch', function(st, card, rng, inv) {
        var n = (Number(inv.clues) || 0) >= 1;
        st.pendingChoice = {
            id: 'sgPinch', inv: inv.id, invName: inv.name, title: '现实刺痛',
            text: '险境。选择：花费1线索，或弃掉一半非弱点手牌（向上取整）。',
            data: {}, options: n ? [{ key: 'clue', label: '花费1线索' }, { key: 'discard', label: '弃掉一半手牌' }] : [{ key: 'discard', label: '弃掉一半手牌' }]
        };
    });
    E.registerEncounterEffect('sgHeavyRain', function(st, card, rng, inv) {
        H.runTestThen(st, 'will', 3, Math.random, { inv: inv }, function(ok, res) {
            if (ok) return { text: '你顶着暴雨前进。' };
            var n = Math.max(1, Number((st.lastTest && st.lastTest.by) || res && res.by) || 1);
            st.flags.sgHeavyRain = { inv: inv.id, left: n };
            openHeavyRain(st);
            return { text: '暴雨压得你抬不起头。' };
        });
    });
    E.registerEncounterEffect('sgInPlainSight', function(st, card, rng, inv) {
        var list = shadows(st).filter(function(sh) {
            return !(st.attachments || []).some(function(a) { return a && a.cardId === INPLAIN && String(a.targetKey) === String(sh.shadowKey); });
        });
        if (!list.length) { surge(st, inv, '明处藏身'); return; }
        st.pendingChoice = {
            id: 'sgInPlainSight', inv: inv.id, invName: inv.name, title: '明处藏身',
            text: '附属到一名阴影中的敌人（没有同名卡）。选择目标。', data: {},
            options: list.map(function(sh) { return { key: sh.shadowKey, label: sh.name }; })
        };
    });
    E.registerEncounterEffect('sgKnives', function(st, card, rng, inv) {
        if (hasThreat(inv, 'sgKnives')) { surge(st, inv, '黑暗中的刀'); return; }
        addThreat(st, inv, {
            name: '黑暗中的刀', sgKnives: true, noAction: true, noActionLabel: '回合结束：敏捷(3)弃掉'
        });
        log(st, '黑暗中的刀放入你的威胁区：揭露诱饵后受2伤害；回合结束检定敏捷(3)弃掉。');
    });
    E.registerEncounterEffect('sgUndercover', function(st, card, rng, inv) {
        if (!shadows(st).length) { surge(st, inv, '卧底'); return; }
        st.pendingChoice = {
            id: 'sgUndercover', inv: inv.id, invName: inv.name, title: '卧底',
            text: '检定智力或敏捷(4)。失败时，在迷你卡最多的地点放置1张诱饵并混洗该地点的迷你卡。',
            data: {}, options: [{ key: 'int', label: '智力(4)' }, { key: 'agi', label: '敏捷(4)' }]
        };
    });
    E.registerEncounterEffect('sgSeeingShadows', function(st, card, rng, inv) {
        addThreat(st, inv, {
            name: '见影', sgSeeingShadows: true, cost: 2, actionLabel: '行动×2：弃掉',
            resolve: function(s, p, t) {
                if ((Number(p.actions) || 0) < 2) return { ok: false, msg: '行动不足2个。' };
                p.actions = (Number(p.actions) || 0) - 2;
                p.threats = (p.threats || []).filter(function(x) { return x !== t; });
                log(s, '你甩开了身后的影子。');
                return { ok: true, state: s };
            }
        });
        log(st, '见影放入你的威胁区：在有迷你卡的地点检定失败时受1恐惧。');
    });
    E.registerEncounterEffect('sgFigures', function(st, card, rng, inv) {
        if (!shadows(st).length) { surge(st, inv, '暗影群像'); return; }
        st.pendingChoice = {
            id: 'sgFigures', inv: inv.id, invName: inv.name, title: '暗影群像',
            text: '险境。选择：每个阴影中的敌人各攻击你一次，或每名调查员失去1个行动。',
            data: {}, options: [{ key: 'attack', label: '所有阴影敌人攻击你' }, { key: 'actions', label: '每名调查员失去1行动' }]
        };
    });
    E.registerEncounterEffect('sgCat', function(st, card, rng, inv) {
        var at = inv.location;
        if (!miniAt(st, at).length) {
            log(st, '猫抓老鼠：所在地没有隐匿迷你卡。涌动：再抽1张遭遇。');
            H.drawEncounter(st, Math.random, inv);
            return;
        }
        var opts = [{ key: 'no', label: '不揭露' }].concat(miniAt(st, at).map(function(m, i) {
            return { key: 'm:' + m.uid, label: '揭露第' + (i + 1) + '张迷你卡' };
        }));
        st.pendingChoice = { id: 'sgCat', inv: inv.id, invName: inv.name, title: '猫抓老鼠', text: '你可以揭露所在地的一张隐匿迷你卡。', data: { loc: at }, options: opts };
    });
    E.registerEncounterEffect('sgCallingCard', function(st, card, rng, inv) {
        var eligible = ALL.filter(function(id) { return inPlay(st, id) && !hasTarget(st, id) && (st.flags.sgCallingCards || []).indexOf(id) < 0; });
        if (!eligible.length) { log(st, '来访名片：没有可附属的地点。'); return; }
        var at = eligible[Math.floor(Math.random() * eligible.length)];
        st.flags.sgCallingCards = st.flags.sgCallingCards || [];
        st.flags.sgCallingCards.push(at);
        st.attachments = st.attachments || [];
        st.attachments.push({ name: '来访名片', cardId: CARD, targetType: 'location', targetId: at, sgCallingCard: true });
        log(st, '来访名片附属到' + (loc(st, at) ? loc(st, at).name : at) + '。在场上时任何地点都不能花费线索。');
    });
    E.registerEncounterEffect('sgOutsmarted', function(st, card, rng, inv) {
        H.runTestThen(st, 'int', 4, rng, { inv: inv }, function(ok) {
            if (ok) return { text: '技高一筹：你识破了对方的圈套。' };
            st.pendingChoice = {
                id: 'sgOutsmarted', inv: inv.id, invName: inv.name, title: '技高一筹', text: '选择一项：在议程放置1个毁灭标记（可导致推进），或最近的同志会敌人攻击你。',
                data: {}, options: [{ key: 'doom', label: '放置1个毁灭标记' }, { key: 'enemy', label: '最近的同志会敌人攻击' }]
            };
            return { text: '你必须做出选择。' };
        });
    });

    /* ====================== 选择结算 ====================== */
    sc.hooks.choiceResolved = function(st, p) {
        if (!p) return;
        var chooser0 = (st.players || []).filter(function(x) { return String(x.id) === String(p.inv); })[0] || st.inv;
        var chooser = (st.players || []).filter(function(x) { return String(x.id) === String(p.inv); })[0] || st.inv;
        if (p.id === 'sgLocTest') {
            var d = p.data || {};
            var extra = String(p.choice || '').indexOf('extra:1') >= 0 ? 1 : 0;
            var locId = d.loc;
            if (!chooser || !locId) return;
            chooser.clues = Math.max(0, (Number(chooser.clues) || 0) - 1 - extra);
            log(st, chooser.name + '在' + (loc(st, locId) ? loc(st, locId).name : locId) + '花费' + (1 + extra) + '线索，检定' + d.stat + '(' + (4 - 2 * extra) + ')。');
            H.runTestThen(st, d.stat, 4 - 2 * extra, Math.random, { inv: chooser }, function(ok, res) {
                if (!ok) return { text: '你没能看清阴影里的东西。' };
                var n = 1 + Math.floor(Math.max(0, Number(res && res.successBy) || 0) / 2);
                var ms = miniAt(st, locId).slice(0, n);
                log(st, '你查看了' + (ms.length ? ms.map(miniLabel).join('、') : '0张迷你卡') + '（未揭露）。');
                return { text: '你看清了' + n + '张迷你卡。' };
            });
            return;
        }
        if (p.id === 'sgCemX' || p.id === 'sgBankX') {
            var xx = Number(String(p.choice || '').replace(/^[xX]:/, '')) || 1;
            var lid = (p.data || {}).loc;
            if (!chooser || !lid) return;
            if (p.id === 'sgCemX') {
                chooser.clues = Math.max(0, (Number(chooser.clues) || 0) - xx);
                H.takeHorror(st, chooser, xx);
            } else {
                chooser.clues = Math.max(0, (Number(chooser.clues) || 0) - xx);
                chooser.resources = Math.max(0, (Number(chooser.resources) || 0) - 3 * xx);
            }
            var seen = miniAt(st, lid).slice(0, xx);
            log(st, '你查看了' + (seen.length ? seen.map(miniLabel).join('、') : '0张迷你卡') + '（未揭露）。');
            return;
        }
        if (p.id === 'sgCabildo') {
            if (String(p.choice) === 'cancel') {
                chooser.clues = Math.max(0, (Number(chooser.clues) || 0) - 2);
                var c = (st.encounter.deck || []).shift();
                if (c) st.encounter.discard.push(c);
                log(st, '市议会：花费2线索，取消并弃掉遭遇牌' + (c && c.name ? '「' + c.name + '」' : '') + '。');
            } else {
                H.drawEncounter(st, Math.random, chooser);
            }
            return;
        }
        if (p.id === 'sgWatcher') {
            if (!chooser) return;
            if (String(p.choice) === 'horror') H.takeHorror(st, chooser, 2);
            else H.takeDamage(st, chooser, 2);
            st.flags.sgWatcherQ = (st.flags.sgWatcherQ || []).filter(function(id) { return String(id) !== String(chooser.id); });
            if (st.flags.sgWatcherQ.length) openWatcherChoice(st);
            else { st.pendingChoice = null; H.runUpkeep(st, Math.random); }
            return;
        }
        if (p.id === 'sgCat') {
            var choice = String(p.choice || '');
            if (choice === 'no') {
                H.drawEncounter(st, Math.random, chooser);
                return;
            }
            var mm = miniByUid(st, choice.replace(/^m:/, ''));
            if (!mm || mm.loc !== (p.data || {}).loc) return;
            if (mm.kind !== 'decoy') {
                // 猫抓老鼠：敌人迷你卡改为翻回并混洗。
                removeMini(st, mm);
                addMini(st, mm.kind, mm.loc, mm.enemyKey);
                log(st, '猫抓老鼠：敌人迷你卡被翻回并与其他迷你卡混洗。');
            } else exposeMini(st, chooser, mm);
            H.drawEncounter(st, Math.random, chooser);
            return;
        }
        if (p.id === 'sgEnvoyLook') {
            var lm = miniByUid(st, String(p.choice || '').replace(/^look:/, ''));
            if (lm) log(st, '同志会使者：你查看了' + miniLabel(lm) + '的已揭露面。');
            return;
        }
        if (p.id === 'sgPinch') {
            if (String(p.choice) === 'clue') {
                chooser.clues = Math.max(0, (Number(chooser.clues) || 0) - 1);
                log(st, '现实刺痛：花费1线索。');
                return;
            }
            var nonWeak = handCards(chooser).filter(function(c) { return !c.weakness; }).length;
            st.flags.sgPinchLeft = Math.ceil(nonWeak / 2);
            openPinchCards(st, chooser);
            return;
        }
        if (p.id === 'sgPinchCard') {
            var idx = Number(String(p.choice || '').replace(/^c:/, ''));
            if (!isFinite(idx) || idx < 0) return;
            var discarded = (chooser.hand || []).splice(idx, 1)[0];
            if (discarded != null) {
                chooser.discard = chooser.discard || [];
                chooser.discard.push(typeof discarded === 'string' ? discarded : discarded.id);
            }
            st.flags.sgPinchLeft = Math.max(0, (Number(st.flags.sgPinchLeft) || 0) - 1);
            log(st, '现实刺痛：弃掉1张非弱点手牌。');
            openPinchCards(st, chooser);
            return;
        }
        if (p.id === 'sgHeavyRain') {
            var rain = st.flags.sgHeavyRain;
            if (!rain || String(rain.inv) !== String(chooser.id)) return;
            if (String(p.choice) === 'clue' && (Number(chooser.clues) || 0) >= 1) {
                chooser.clues -= 1;
                var here = loc(st, chooser.location);
                if (here) here.clues = (Number(here.clues) || 0) + 1;
                log(st, '暴雨：把1个线索放到' + (here ? here.name : '所在地点') + '。');
            } else {
                H.takeHorror(st, chooser, 1);
                log(st, '暴雨：受到1点恐惧。');
            }
            rain.left -= 1;
            openHeavyRain(st);
            return;
        }
        if (p.id === 'sgLockedDoor') {
            var ldid = (p.data || {}).loc;
            if (!chooser || !ldid) return;
            var lstat = String(p.choice) === 'agility' ? 'agility' : 'combat';
            H.runTestThen(st, lstat, 4, Math.random, { inv: chooser }, function(ok) {
                if (!ok) return { text: '门纹丝不动。' };
                var removed = 0;
                st.attachments = (st.attachments || []).filter(function(a) {
                    if (a && a.cardId === LOCKED && a.targetType === 'location' && String(a.targetId) === String(ldid)) { removed++; return false; }
                    return true;
                });
                var remain = (st.attachments || []).some(function(a) { return a && a.cardId === LOCKED && String(a.targetId) === String(ldid); });
                var ldd = loc(st, ldid);
                if (ldd && !remain) ldd.noInvestigate = false;
                log(st, '破门成功：弃掉' + removed + '张锁门，' + (ldd ? ldd.name : ldid) + '恢复可调查。');
                return { text: '门被撞开了。' };
            });
            return;
        }
        if (p.id === 'sgInPlainSight') {
            var sh = shadowByKey(st, String(p.choice));
            if (!sh) return;
            st.attachments = st.attachments || [];
            st.attachments.push({
                id: 'sgatt' + (st.flags.sgAttSeq = (Number(st.flags.sgAttSeq) || 0) + 1),
                cardId: INPLAIN, name: '明处藏身', targetType: 'enemy', targetId: sh.shadowKey, targetKey: sh.shadowKey, ownerId: chooser.id
            });
            log(st, '明处藏身附属到阴影中的' + sh.name + '。');
            return;
        }
        if (p.id === 'sgUndercover') {
            var ust = String(p.choice) === 'agi' ? 'agility' : 'int';
            H.runTestThen(st, ust, 4, Math.random, { inv: chooser }, function(ok) {
                if (ok) return { text: '你没有被发现。' };
                var best = ALL.filter(function(id) { return inPlay(st, id); }).sort(function(a, b) {
                    return miniAt(st, b).length - miniAt(st, a).length;
                })[0];
                if (!best) return { text: '没有可放置诱饵的地点。' };
                addMini(st, 'decoy', best);
                shuffle(miniAt(st, best));
                log(st, '卧底失败：在' + loc(st, best).name + '放置1张诱饵并混洗该地点的迷你卡。');
                return { text: '你把一张假线索塞进了阴影。' };
            });
            return;
        }
        if (p.id === 'sgFigures') {
            if (String(p.choice) === 'attack') {
                shadows(st).forEach(function(sh) {
                    if (sh.key === LCR) lcrAttack(st, chooser);
                    else {
                        H.takeDamage(st, chooser, Number(sh.damage) || 0);
                        if (st.phase !== 'ended') H.takeHorror(st, chooser, Number(sh.horror) || 0);
                    }
                });
                log(st, '暗影群像：每个阴影敌人各攻击一次。');
            } else {
                players(st).forEach(function(x) {
                    x.actions = Math.max(0, (Number(x.actions) || 0) - 1);
                });
                log(st, '暗影群像：每名调查员失去1个行动。');
            }
            return;
        }
        if (p.id === 'sgElderThing') {
            st.flags.sgElderPending = null;
            if (String(p.choice) === 'doom') {
                H.addDoom(st, 1);
                log(st, '古神：在议程放置1个毁灭标记。');
                if (st.agenda && st.agenda.doom >= st.agenda.max && H.advanceAgenda) H.advanceAgenda(st);
            } else {
                coterieAttack(st, chooser, nearestCoterie(st, chooser));
            }
            return;
        }
        if (p.id === 'sgOutsmarted') {
            if (String(p.choice) === 'doom') {
                H.addDoom(st, 1);
                log(st, '技高一筹：在议程放置1个毁灭标记。');
                if (st.agenda && st.agenda.doom >= st.agenda.max && H.advanceAgenda) H.advanceAgenda(st);
            } else {
                coterieAttack(st, chooser, nearestCoterie(st, chooser));
            }
            return;
        }
        if (p.id === 'sgParley') {
            var parts = String(p.choice || '').split(':');
            var stat = parts[0] === 'agi' ? 'agi' : 'int';
            var spend = parts[1] === '1';
            if (!chooser) return;
            if (spend) {
                if ((Number(chooser.clues) || 0) < 1) return;
                chooser.clues -= 1;
            }
            H.runTestThen(st, stat, spend ? 4 : 6, Math.random, { inv: chooser }, function(ok) {
                if (!ok) { lcrAttack(st, chooser); return { text: '谈判失败：红衣女郎攻击你。' }; }
                log(st, '谈判成功：红衣女郎被你说服。');
                H.advanceAct(st);
                return { text: '你成功看穿了红衣女郎的谎话。' };
            });
            return;
        }
        if (p.id === 'sgCastLight') {
            if (String(p.choice) === 'yes') enterSeeingRed(st);
            else {
                st.pendingResolution = { id: 'sgCastR1b', title: '你不相信她', text: '红衣女郎消失在阴影中。进入 R1。', choices: ['R1'] };
            }
            return;
        }
        if (p.id === 'sgLcrOwner') {
            var ownerId = String(p.choice || '');
            var sa = (st.storyAssets || []).filter(function(a) { return a.cardId === LCRB; })[0];
            if (sa && (st.players || []).some(function(x) { return String(x.id) === ownerId; })) {
                sa.controller = ownerId;
                st.flags.sgLcrOwner = ownerId;
                log(st, '红衣女郎剧情资产由' + ((st.players || []).filter(function(x) { return String(x.id) === ownerId; })[0] || {}).name + '控制。');
            }
            return;
        }
    };

    /* ====================== 剧情资产能力 ====================== */
    sc.storyAbilityFor = function(st, sa, inv) {
        if (!sa) return null;
        if (sa.cardId === LCRB) {
            return {
                label: sa.exhausted ? '已横置' : '横置：躲入阴影', cost: 0,
                can: function() { return sa.exhausted ? '红衣女郎已横置。' : null; },
                use: function(s, p) {
                    sa.exhausted = true;
                    intoShadow(s, p);
                    return { text: '你与红衣女郎一起滑入阴影，不在任何地点。' };
                }
            };
        }
        if (sa.keyStory) {
            if (sa.cardId === KEYA) {
                return {
                    label: '行动：Shift · 发现1线索并翻到不稳定面', cost: 1,
                    can: function(s, p) {
                        var here = loc(s, p.location);
                        if (!here) return '不在地点。';
                        var pool = [here].concat((here.links || []).map(function(id) { return loc(s, id); })).filter(Boolean);
                        return pool.some(function(x) { return (Number(x.clues) || 0) > 0; }) ? null : '所在地及连接地点没有线索。';
                    },
                    use: function(s, p) {
                        var here = loc(s, p.location);
                        var pool = [here].concat((here.links || []).map(function(id) { return loc(s, id); })).filter(Boolean);
                        var pick = pool.filter(function(x) { return (Number(x.clues) || 0) > 0; })[0];
                        if (pick) { pick.clues -= 1; H.gainClues(s, p, 1, pick); }
                        sa.cardId = KEYB; sa.name = '哭泣女士 · 不稳定面';
                        log(s, '哭泣女士 Shift：发现1线索，翻到不稳定面。');
                        return { text: '雕像的泪水滑落。' };
                    }
                };
            }
            if (sa.cardId === KEYB) {
                return {
                    label: '行动：Shift · 每人弃1支援并翻回稳定面', cost: 1,
                    use: function(s, p) {
                        players(s).forEach(function(x) {
                            if ((x.assets || []).length) {
                                var a = x.assets.shift();
                                x.discard = x.discard || [];
                                x.discard.push(a);
                                log(s, x.name + '弃掉支援' + ((E.CARDS[a] || {}).name || a) + '。');
                            }
                        });
                        sa.cardId = KEYA; sa.name = '哭泣女士 · 稳定面';
                        log(s, '哭泣女士 Shift：每名调查员弃掉一个支援，翻回稳定面。');
                        return { text: '哭声暂时平息。' };
                    }
                };
            }
        }
        return null;
    };

    /* ====================== 关键接口 ====================== */
    sc.minisAt = function(st, locId) { return miniAt(st, locId); };
    sc.encounterSpawnGuard = function(st, card, inv) {
        if (inv && String(inv.location) === SHADOW && card && card.enemy && inv.sgShadowPrev) {
            card.spawnAt = inv.sgShadowPrev;
            log(st, '你身处阴影：遭遇敌人改为生成在' + (loc(st, inv.sgShadowPrev) ? loc(st, inv.sgShadowPrev).name : '之前地点') + '。');
        }
        return false;
    };
    sc.hasConcealedMiniAt = function(st, locId) { return miniAt(st, locId).length > 0; };
    sc.concealedMiniOptions = function(st, locId) {
        return miniAt(st, locId).map(function(m, i) { return { uid: m.uid, label: '面朝下的隐匿迷你卡 ' + (i + 1) }; });
    };
    sc.exposeConcealedMini = function(st, inv, locId, uid) {
        if (envoyAt(st, locId)) {
            log(st, '同志会使者就绪：玩家卡牌效果不能揭露这里的迷你卡。');
            return false;
        }
        var m = uid ? miniByUid(st, uid) : miniAt(st, locId)[0];
        if (!m || String(m.loc) !== String(locId)) return false;
        exposeMini(st, inv, m);
        return true;
    };
    sc.clueLocked = function(st) { return (st.flags.sgCallingCards || []).length > 0; };
    sc.statusFor = function(st) {
        var out = [];
        out.push('场上标的 ' + targetLocs(st).length + ' / 参考卡标的 ' + refTargets(st) + '/3');
        out.push('红衣女郎已收集 ' + lcrTargets(st) + '/3');
        if ((st.flags.sgCallingCards || []).length) out.push('来访名片在场上：线索不能花费');
        if (st.flags.sgLcrAlly) out.push('红衣女郎站在你这边');
        if ((st.players || []).some(function(p) { return p.sgShadow || String(p.location) === SHADOW; })) out.push('你在阴影中：不在任何地点');
        return out;
    };
    sc.tokenModifier = function(st, token) {
        if (token === 'skull') return -refTargets(st);
        if (token === 'tablet') return -1;
        if (token === 'elder_thing') return -2;
        if (token === 'cultist') return -5;
        return 0;
    };
    sc.hooks.investigate = function(st, ctx) {
        var l = ctx && ctx.location;
        if (!l) return;
        var cards = st.flags.sgCallingCards || [];
        if (cards.indexOf(l.id) < 0) return;
        var by = Number(st.lastTest && st.lastTest.by) || 0;
        if (by < 2) return;
        st.flags.sgCallingCards = cards.filter(function(id) { return id !== l.id; });
        st.attachments = (st.attachments || []).filter(function(a) { return !(a.sgCallingCard && String(a.targetId) === String(l.id)); });
        log(st, '调查' + l.name + '成功且超过难度' + by + '点：弃掉来访名片，查看了任意地点一张迷你卡。');
    };

    /* ====================== 结局 ====================== */
    function getKey(st) { return (st.keys || []).filter(function(k) { return k.key === KEYA || k.key === KEYB; })[0] || null; }
    function gainKey(st, holder) {
        st.keys = st.keys || [];
        if (getKey(st)) return;
        st.keys.push({ key: KEYA, label: '哭泣女士', stable: true, holder: holder || null, location: null });
        st.storyAssets = st.storyAssets || [];
        st.storyAssets.push({ key: 'key09565', cardId: KEYA, name: '哭泣女士', controller: holder || null, story: true, keyStory: true });
    }
    function keyContinuous(st, holder) {
        var key = getKey(st);
        if (!key) return;
        key.holder = holder || null;
        key.key = KEYA;
        var sa = (st.storyAssets || []).filter(function(a) { return a.keyStory; })[0];
        if (sa) { sa.controller = holder || null; sa.cardId = KEYA; sa.name = '哭泣女士'; }
    }
    function timePlus(st, n) {
        st.flags.sgTimeDelta = (Number(st.flags.sgTimeDelta) || 0) + n;
        st.campaignTime = (Number(st.campaignTime) || 0) + n;
    }
    sc.resolutions = {
        R1: {
            key: 'R1', result: 'win', chooseBearer: true,
            text: '红衣女郎消失在阴影里，你们只夺回她留下的碎片。你们拼出哭泣女士。\n记录：还没见到红衣女郎的最后一面。将1时间记入剧本日志。',
            apply: function(st, opts) {
                opts = opts || {};
                st.flags.sgResolution = 'R1';
                st.flags.sgMissedLcr = true;
                st.flags.sgKeyEarned = true;
                keyContinuous(st, opts.bearer || (st.inv && st.inv.id) || null);
                st.xpAward = (Number(st.xpAward) || 0) + refTargets(st);
                timePlus(st, 1);
            }
        },
        R2: {
            key: 'R2', result: 'win', chooseBearer: true, xpBonus: 3,
            text: '血色监视者被击败，红衣女郎把剩余碎片交给你。她是站在你这边的。\n记录：还没见到血色监视者的最后一面；红衣女郎站在你这边。将3时间记入剧本日志。',
            apply: function(st, opts) {
                opts = opts || {};
                st.flags.sgResolution = 'R2';
                st.flags.sgMissedWatcher = true;
                st.flags.sgLcrAlly = true;
                st.flags.sgKeyEarned = true;
                keyContinuous(st, opts.bearer || (st.inv && st.inv.id) || null);
                st.xpAward = (Number(st.xpAward) || 0) + refTargets(st);
                timePlus(st, 3);
            }
        },
        R3: {
            key: 'R3', result: 'win',
            text: '红衣女郎收集了三个标的。你们只能看着她在夜色中消失。\n记录：还没见到红衣女郎的最后一面。将1时间记入剧本日志。',
            apply: function(st) {
                st.flags.sgResolution = 'R3';
                st.flags.sgMissedLcr = true;
                st.flags.sgKeyEarned = true;
                keyContinuous(st, '红衣女郎');
                st.xpAward = (Number(st.xpAward) || 0) + refTargets(st);
                timePlus(st, 1);
            }
        },
        R0: {
            key: 'R0', result: 'lose',
            text: '你们没能在布宜诺斯艾利斯撑到最后。红衣女郎带着哭泣女士消失。\n记录：还没见到红衣女郎的最后一面。将1时间记入剧本日志。',
            apply: function(st) {
                st.flags.sgResolution = 'R0';
                st.flags.sgMissedLcr = true;
                st.flags.sgKeyEarned = true;
                keyContinuous(st, '红衣女郎');
                st.xpAward = (Number(st.xpAward) || 0) + refTargets(st);
                timePlus(st, 1);
            }
        }
    };
    sc.campaignFlags = ['sgResolution', 'sgKeyEarned', 'sgMissedLcr', 'sgMissedWatcher',
        'sgLcrAlly', 'sgRefTargets', 'sgLcrTargets', 'sgBolivarTrust'];
    sc.campaignAfter = function(camp, st) {
        if (!camp) return;
        camp.flags = camp.flags || {};
        camp.scenarioTimes = camp.scenarioTimes || {};
        var delta = Number(st.flags && st.flags.sgTimeDelta) || 0;
        camp.time = (Number(camp.time) || 0) + delta;
        camp.scenarioTimes.oa_09545 = { resolution: (st.flags && st.flags.sgResolution) || 'R0', time: delta, total: Number(camp.time) || 0, targets: refTargets(st) };
    };
    sc.hooks.end = function(st, ctx) {
        if (!st || st.flags.sgResolution) return;
        if (!ctx || (ctx.result !== 'resign' && ctx.result !== 'lose')) return;
        if (!st.flags.sgResolution) {
            st.flags.sgResolution = 'R0';
            st.flags.sgMissedLcr = true;
            st.flags.sgKeyEarned = true;
            keyContinuous(st, '红衣女郎');
            st.xpAward = (Number(st.xpAward) || 0) + refTargets(st);
            timePlus(st, 1);
            log(st, '无结局：红衣女郎持有哭泣女士；记录1时间。');
        }
    };

    sc._sgExposeMini = exposeMini;
    sc._sgConcealLcr = concealLcr;
    sc._sgConcealKa = concealKa;
    sc._sgEnterSeeingRed = enterSeeingRed;
    sc._sgOpenCastLight = openCastLight;
    sc._sgActBack = actBack;
    sc._sgAgendaBack = agendaBack;
    sc._sgMiniAt = miniAt;
    sc._sgRefTargets = refTargets;
})();
