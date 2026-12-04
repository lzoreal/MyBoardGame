/* 猩红钥匙《暗中交易 / Dealings in the Dark》09566 手工实现。
   依据：官方 Campaign Guide 第 92–115 页、ArkhamDB 09566–09590b 卡面与 FAQ v2.1。
   核心：伊斯坦布尔四地点找手稿、教派抢线索、隐匿迷你卡、末日标记翻为线索、
   大巴扎六地点按混沌标记图布置、东门抢护身符、追逐到加拉塔码头、R1/R6。 */
(function() {
    'use strict';
    var E = window.ArkhamEngine;
    if (!E || !E.SCENARIOS) return;
    var SC = E.SCENARIOS;
    var sc = SC.oa_09566;
    if (!sc) return;
    var H = E.helpers || {};
    var P = function(x) { return 'oa_09566_' + x; };
    var HAGIA = P('09576'), UNI = P('09575'), OBE = P('09574'), GAL = P('09573'), DOCK = P('09572');
    var ACT1_LOCS = [HAGIA, UNI, OBE, GAL];
    var BAZAAR = [P('09577'), P('09578'), P('09579'), P('09580'), P('09581'), P('09582'), P('09583')];
    var CULTIST_KEYS = ['09586a', '09586b', '09586c', '01169', '01170'];
    var UMBRAL = '09585', EMISSARY = '09739', ACOLYTE = '01169', WIZARD = '01170';
    var APPRENTICE = ['09586a', '09586b', '09586c'];
    var KEYCARD = '09590a';

    function log(st, s) { if (H.log) H.log(st, s); }
    function locs(st) { return st.locations || {}; }
    function loc(st, id) { return locs(st)[id] || null; }
    function inPlay(st, id) { var l = loc(st, id); return !!(l && l.inPlay !== false); }
    function living(st) { return (st.players || []).filter(function(p) { return !p.defeated && !p.resigned; }); }
    function countP(st) { return Math.max(1, living(st).length); }
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function player(st, id) { return (st.players || []).filter(function(p) { return String(p.id) === String(id); })[0] || null; }
    function distance(st, from, to) {
        if (from === to) return 0;
        var seen = {}, q = [[from, 0]];
        while (q.length) {
            var cur = q.shift(), id = cur[0], d = cur[1];
            if (!id || seen[id]) continue;
            seen[id] = true;
            var l = loc(st, id); if (!l) continue;
            var links = l.links || [];
            for (var i = 0; i < links.length; i++) {
                if (links[i] === to) return d + 1;
                if (!seen[links[i]]) q.push([links[i], d + 1]);
            }
        }
        return 99;
    }
    function nearestLocs(st, from, ids) {
        var list = (ids || BAZAAR.concat(ACT1_LOCS).concat([DOCK])).filter(function(id) { return inPlay(st, id); });
        return list.sort(function(a, b) { return distance(st, from, a) - distance(st, from, b); });
    }
    function nearestCultist(st, from, includeShadow) {
        var all = [];
        (st.enemies || []).forEach(function(e) { if (e && e.health > 0 && isCultist(e)) all.push(e); });
        if (includeShadow !== false) (st.flags.istShadows || []).forEach(function(e) { if (e && isCultist(e)) all.push(e); });
        if (!all.length) return null;
        var base = from || (st.inv && st.inv.location) || HAGIA;
        var best = all[0], bd = 999;
        all.forEach(function(e) {
            var at = e.location || shadowLoc(st, e);
            var d = distance(st, base, at);
            if (d < bd) { bd = d; best = e; }
        });
        return best;
    }
    function shadowLoc(st, sh) {
        var m = (st.flags.istMinis || []).filter(function(x) { return x.kind === 'enemy' && String(x.enemyKey) === String(sh.shadowKey); })[0];
        return m ? m.loc : (HAGIA);
    }
    function isCultist(e) { return !!(e && (/教派|邪教徒|Cultist/i.test(String(e.traits || '')) || CULTIST_KEYS.indexOf(String(e.key)) >= 0)); }
    function isWeakness(e) { return !!(e && (e.weakness || /弱点|Weakness/i.test(String(e.traits || '')))); }
    function miniAt(st, lid) { return (st.flags.istMinis || []).filter(function(m) { return String(m.loc) === String(lid); }); }
    function miniByUid(st, uid) { return (st.flags.istMinis || []).filter(function(m) { return String(m.uid) === String(uid); })[0] || null; }
    function addMini(st, kind, lid, enemyKey) {
        st.flags.istMinis = st.flags.istMinis || [];
        var m = { uid: 'im' + (st.flags.istMiniSeq = (Number(st.flags.istMiniSeq) || 0) + 1), kind: kind, loc: lid, enemyKey: enemyKey || null };
        st.flags.istMinis.push(m);
        return m;
    }
    function removeMini(st, m) { st.flags.istMinis = (st.flags.istMinis || []).filter(function(x) { return x !== m; }); }
    function shadowByKey(st, key) { return (st.flags.istShadows || []).filter(function(e) { return String(e.shadowKey) === String(key); })[0] || null; }
    function addShadowAsset(st, sh) {
        st.storyAssets = st.storyAssets || [];
        if (st.storyAssets.some(function(a) { return a.istShadowKey === sh.shadowKey; })) return;
        st.storyAssets.push({
            key: sh.shadowKey, cardId: '09566_shadow', name: '阴影 · ' + sh.name, story: true, global: true,
            istShadowKey: sh.shadowKey, text: '隐匿' + (Number(sh.concealed) || 1) + '：在阴影中，不在任何地点。'
        });
    }
    function removeShadowAsset(st, key) {
        st.storyAssets = (st.storyAssets || []).filter(function(a) { return a.istShadowKey !== key; });
    }
    function countCultClues(st) {
        var sum = 0;
        (st.enemies || []).forEach(function(e) { if (isCultist(e)) sum += Number(e.istClues) || 0; });
        (st.flags.istShadows || []).forEach(function(e) { if (isCultist(e)) sum += Number(e.istClues) || 0; });
        sum += Number(st.flags.istUnveiled) || 0;
        return sum;
    }
    function invCluesAt(st, lid) {
        return living(st).filter(function(p) { return !lid || String(p.location) === String(lid); })
            .reduce(function(n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function cultClueMax(st) {
        var max = 0;
        (st.enemies || []).forEach(function(e) { if (isCultist(e)) max = Math.max(max, Number(e.istClues) || 0); });
        (st.flags.istShadows || []).forEach(function(e) { if (isCultist(e)) max = Math.max(max, Number(e.istClues) || 0); });
        return max;
    }
    function addDoomCultist(st, e, n) {
        if (!e) return 0;
        n = Number(n) || 0;
        if (st.flags.istChase) {
            if (e.location) {
                log(st, '封印：敌人不会获得毁灭，改为移动并攻击。');
                var target = living(st)[0];
                if (target && H.enemyAttackNow) H.enemyAttackNow(st, e, target);
            }
            return 0;
        }
        e.doom = (Number(e.doom) || 0) + n;
        e.istClues = (Number(e.istClues) || 0) + (Number(e.doom) || 0);
        e.doom = 0;
        if (e.istClues > 3) {
            st.flags.istUnveiled = (Number(st.flags.istUnveiled) || 0) + (e.istClues - 3);
            e.istClues = 3;
        }
        log(st, (e.name || '教派敌人') + '的毁灭翻为线索（现有 ' + e.istClues + ' 线索；彰显线索 ' + (Number(st.flags.istUnveiled) || 0) + '）。');
        return e.istClues;
    }
    function keyObj(st) { return st.flags.istKey || null; }
    function setKeyInv(st, inv) {
        st.flags.istKey = { owner: 'inv', invId: inv.id, cardId: KEYCARD };
        st.keys = st.keys || [];
        st.keys = st.keys.filter(function(k) { return String(k.cardId) !== KEYCARD; });
        st.keys.push({ key: KEYCARD, cardId: KEYCARD, label: '扭曲反棱镜', name: '扭曲反棱镜', attachedTo: 'inv:' + inv.id, location: inv.location, side: '稳定面' });
        log(st, '扭曲反棱镜由' + inv.name + '持有。');
        returnKeyCards(st);
    }
    function setKeyEnemy(st, e) {
        st.flags.istKey = { owner: 'enemy', enemyId: e.id, shadowKey: e.shadowKey || null, cardId: KEYCARD };
        st.keys = st.keys || [];
        st.keys = st.keys.filter(function(k) { return String(k.cardId) !== KEYCARD; });
        st.keys.push({ key: KEYCARD, cardId: KEYCARD, label: '扭曲反棱镜', name: '扭曲反棱镜', enemyId: e.id, attachedTo: 'enemy:' + e.id, side: '不稳定面' });
        log(st, '扭曲反棱镜落到' + (e.name || '敌人') + '手中。');
        returnKeyCards(st);
    }
    function removeKey(st) {
        st.flags.istKey = null;
        st.keys = (st.keys || []).filter(function(k) { return String(k.cardId) !== KEYCARD; });
    }
    function keyHolder(st, owner) {
        var k = keyObj(st); if (!k || k.owner !== owner) return null;
        if (owner === 'inv') return player(st, k.invId);
        return (st.enemies || []).filter(function(e) { return String(e.id) === String(k.enemyId); })[0] || null;
    }
    function ece(st) { return (st.storyAssets || []).filter(function(a) { return a.cardId === '09584'; })[0] || null; }
    function returnKeyCards(st) {
        var sa = ece(st);
        if (!sa || !sa.under || !sa.under.length) return;
        var under = sa.under.slice();
        sa.under = [];
        under.forEach(function(c) {
            var p = player(st, c.owner);
            if (!p) return;
            p.hand = p.hand || [];
            p.hand.push(c.cardId);
        });
        log(st, '埃杰·沙欣：钥匙转移，她保管的卡牌回到各自主人手中。');
    }

    /* ====================== 敌人定义 ====================== */
    if (!E.ENEMIES) E.ENEMIES = {};
    E.ENEMIES[UMBRAL] = Object.assign(E.ENEMIES[UMBRAL] || {}, {
        name: '暗影先驱', fight: 3, evade: 1, health: 5, damage: 1, horror: 1,
        hunter: true, traits: '怪物. 犹格索托斯'
    });
    APPRENTICE.forEach(function(k, i) {
        E.ENEMIES[k] = Object.assign(E.ENEMIES[k] || {}, {
            name: '阴险信徒 ' + String.fromCharCode(65 + i), fight: 2, evade: 4, health: 3,
            damage: 0, horror: 1, alert: true, traits: '人形. 教派'
        });
    });
    E.ENEMIES[EMISSARY] = Object.assign(E.ENEMIES[EMISSARY] || {}, {
        name: '犹格使节', fight: 3, evade: 3, health: 4, damage: 1, horror: 1,
        concealed: 2, hunter: true, massive: true, traits: '怪物. 犹格索托斯'
    });
    E.ENEMIES[ACOLYTE] = Object.assign(E.ENEMIES[ACOLYTE] || {}, {
        name: '侍僧', fight: 3, evade: 2, health: 1, damage: 1, horror: 0,
        traits: '人形. 教派', spawnAnyEmpty: true
    });
    E.ENEMIES[WIZARD] = Object.assign(E.ENEMIES[WIZARD] || {}, {
        name: '密会巫师', fight: 4, evade: 2, health: 2, damage: 1, horror: 0,
        retaliate: true, traits: '人形. 教派'
    });

    /* ====================== 遭遇牌库 ====================== */
    var ENCOUNTERS = [
        { key: '09586a', name: '阴险信徒 A', enemy: '09586a' },
        { key: '09586b', name: '阴险信徒 B', enemy: '09586b' },
        { key: '09586c', name: '阴险信徒 C', enemy: '09586c' },
        { key: '09587', name: '阴影笼罩', effect: 'istShadowed', quantity: 2 },
        { key: '09588', name: '拦路', effect: 'istAccosted', quantity: 2 },
        { key: '09589', name: '虚空之光', effect: 'istLight', quantity: 2 },
        { key: '09740', name: '幽暗日食', effect: 'istEclipse', quantity: 3 },
        { key: '09724', name: '见影', effect: 'istSeeingShadows', quantity: 2 },
        { key: '09725', name: '暗影群像', effect: 'istFigures', quantity: 2 },
        { key: '01166', name: '远古邪秽', effect: 'istAncient', quantity: 3 },
        { key: '01169', name: '侍僧', enemy: '01169', quantity: 3 },
        { key: '01170', name: '密会巫师', enemy: '01170' },
        { key: '01171', name: '诡异吟唱', effect: 'istChanting', quantity: 2 },
        { key: '01174', name: '锁门', effect: 'istLockedDoor', quantity: 2 },
        { key: '01135', name: '猎影', effect: 'istHuntingShadow', quantity: 3 },
        { key: '01136', name: '假线索', effect: 'istFalseLead', quantity: 2 }
    ];
    function buildEncounter(st) {
        st.encounter = st.encounter || { deck: [], discard: [] };
        st.encounter.deck = [];
        ENCOUNTERS.forEach(function(def) {
            for (var i = 0; i < (Number(def.quantity) || 1); i++) {
                var c = JSON.parse(JSON.stringify(def)); delete c.quantity; st.encounter.deck.push(c);
            }
        });
        shuffle(st.encounter.deck);
    }

    /* ====================== 场景/幕/议程 ====================== */
    sc.fidelity = 'manual';
    sc.how = '官方 1:1 手工化：四地点手稿争夺、教派线索、隐匿迷你卡、末日翻线索、大巴扎六地点布局、东门护身符、追逐到加拉塔码头。';
    sc.start = HAGIA;
    sc.startLabel = '进入圣索菲亚';
    sc.startStage = 1;
    sc.winOnFinalAct = false;
    sc.boss = null;
    sc.act = [
        { stage: 1, cardId: '09568', name: '寻找手稿', label: '第1幕 · 寻找手稿', clues: 4, autoAdvance: false, text: '抢在教派之前取得 4 条线索。' },
        { stage: 2, cardId: '09569', name: '寻找护身符', label: '第2幕 · 寻找护身符', clues: 8, autoAdvance: false, text: '在东门取得 8 条线索，或在教派之前取得 8 条教派线索。' },
        { stage: 3, cardId: '09570', name: '追逐', label: '第3幕 · 追逐', clues: 0, autoAdvance: false, text: '带着扭曲反棱镜抵达加拉塔码头。' }
    ];
    sc.agenda = [{ doom: 4, cardId: '09567', label: '议程 · 黑暗使徒', terminal: true }];
    sc.encounters = [];
    sc.resolutions = {
        R1: { text: '你们带着扭曲反棱镜登上离开伊斯坦布尔的船。' },
        R6: { text: '教派带着扭曲反棱镜消失在海峡的暮色里。' }
    };

    sc.hooks = {};
    sc.statusFor = function(st) {
        var out = [];
        out.push('调查员线索 ' + invCluesAt(st) + ' / 教派线索 ' + countCultClues(st));
        if (st.flags.istUnveiled) out.push('彰显的线索 ' + st.flags.istUnveiled);
        if (st.act.stage === 2 && st.flags.istEast) out.push('东门 ' + loc(st, st.flags.istEast).name);
        var k = keyObj(st);
        if (k) out.push('棱镜：' + (k.owner === 'inv' ? ((player(st, k.invId) || {}).name || '调查员') : '教派敌人'));
        if (st.flags.istEclipses) out.push('日食 ' + st.flags.istEclipses);
        return out;
    };
    sc.tokenModifier = function(st, token, inv, statKey) {
        if (token === 'skull') {
            if (st.act && st.act.stage >= 3) return -3;
            return -Math.min(3, cultClueMax(st));
        }
        if (token === 'cultist') return -5;
        if (token === 'tablet') return -3;
        if (token === 'elder_thing') return -2;
        return 0;
    };
    sc.hooks.testFlowFinished = function(st, flow) {
        if (!flow || flow.success) return;
        var inv = player(st, flow.invId);
        if (!inv) return;
        if (flow.token === 'tablet' && (Number(inv.clues) || 0) > 0) {
            var here = loc(st, inv.location);
            inv.clues = Math.max(0, (Number(inv.clues) || 0) - 1);
            if (here) here.clues = (Number(here.clues) || 0) + 1;
            log(st, '石板：失败后把1个线索放到所在地点。');
        }
        if (flow.token === 'elder_thing') {
            var near = nearestCultist(st, inv.location);
            if (near) addDoomCultist(st, near, 1);
        }
    };

    /* ====================== 隐匿迷你卡 ====================== */
    function revealShadow(st, sh, lid, inv) {
        removeShadowAsset(st, sh.shadowKey);
        st.flags.istShadows = (st.flags.istShadows || []).filter(function(x) { return x.shadowKey !== sh.shadowKey; });
        var e = null;
        st.flags.istRevealing = true;
        try { e = H.spawnEnemy(st, sh.key, lid); } finally { st.flags.istRevealing = false; }
        if (!e) return null;
        e.istClues = Number(sh.istClues) || 0;
        e.doom = 0;
        e.istFromShadow = true;
        if (String(lid) === String(P('09577'))) e.istBazaarPenalty = true;
        if (sh.key === ACOLYTE) e.name = '侍僧';
        if (inv) {
            e.engaged = true;
            e.engagedWith = [inv.id];
            inv.engagedWith = inv.engagedWith || [];
            if (inv.engagedWith.indexOf(e.id) < 0) inv.engagedWith.push(e.id);
        }
        var k = keyObj(st);
        if (k && k.owner === 'enemy' && k.shadowKey === sh.shadowKey) setKeyEnemy(st, e);
        log(st, (e.name || '敌人') + '从阴影中在' + (loc(st, lid) ? loc(st, lid).name : lid) + '现身。');
        return e;
    }
    function concealEnemy(st, e, x, anchor) {
        if (!e || e.istShadow || isWeakness(e)) return null;
        x = Math.max(1, Number(x) || 1);
        var sh = {
            id: 'ish' + (st.flags.istShadowSeq = (Number(st.flags.istShadowSeq) || 0) + 1),
            shadowKey: 'ish' + (Number(st.flags.istShadowSeq) || 0),
            key: e.key, cardId: e.cardId, name: e.name, fight: e.fight, evade: e.evade,
            health: e.health, maxHealth: e.maxHealth, damage: e.damage, horror: e.horror,
            traits: e.traits, retaliate: e.retaliate, alert: e.alert, hunter: e.hunter,
            concealed: x, istClues: Number(e.istClues) || 0, doom: 0
        };
        st.enemies = (st.enemies || []).filter(function(q) { return q !== e; });
        (st.players || []).forEach(function(p) { p.engagedWith = (p.engagedWith || []).filter(function(id) { return String(id) !== String(e.id); }); });
        st.flags.istShadows = st.flags.istShadows || [];
        st.flags.istShadows.push(sh);
        addShadowAsset(st, sh);
        var cards = [{ kind: 'enemy', enemyKey: sh.shadowKey }];
        for (var i = 0; i < x; i++) cards.push({ kind: 'decoy' });
        var near = nearestLocs(st, anchor || e.location || (st.inv && st.inv.location));
        cards.forEach(function(c, i) { addMini(st, c.kind, near[i % near.length] || HAGIA, c.enemyKey); });
        log(st, (e.name || '教派敌人') + '进入阴影（隐匿' + x + '）。');
        return sh;
    }
    function removeMiniWithDecoy(st, inv, m) {
        removeMini(st, m);
        if (m.kind === 'decoy') {
            log(st, '揭露的是诱饵。');
            if (String(m.loc) === String(P('09580'))) {
                var l = loc(st, m.loc);
                if (l && (Number(l.clues) || 0) > 0) {
                    l.clues -= 1;
                    var near = nearestCultist(st, m.loc);
                    if (near) near.istClues = (Number(near.istClues) || 0) + 1;
                    log(st, '大巴扎：诱饵被揭露，1个线索移动到最近的教派敌人。');
                }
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
    sc.concealedMiniOptions = function(st, lid) {
        return miniAt(st, lid).map(function(m, i) { return { uid: m.uid, label: m.kind === 'decoy' ? '诱饵 ' + (i + 1) : '敌人 ' + (i + 1) }; });
    };
    sc.exposeConcealedMini = function(st, inv, lid, uid) {
        if (!inv) inv = st.inv;
        if (inv && Number(inv.istExposedRound) === Number(st.round) && (st.flags.istEclipseCards || 0) > 0) {
            log(st, '幽暗日食：本轮已经揭露过1张迷你卡。');
            return false;
        }
        var m = uid ? miniByUid(st, uid) : miniAt(st, lid)[0];
        if (!m || String(m.loc) !== String(lid)) return false;
        if (inv) inv.istExposedRound = st.round;
        removeMiniWithDecoy(st, inv, m);
        return true;
    };
    sc.enemyFightBonus = function(st, e) {
        if (e && e.istBazaarPenalty && String(e.location) === String(P('09577'))) return 2;
        return 0;
    };
    sc.enemyEvadeBonus = function(st, e) {
        if (e && e.istBazaarPenalty && String(e.location) === String(P('09577'))) return 2;
        return 0;
    };
    sc.shroudModifier = function(st, inv, l, base) {
        if (l && String(l.id) === String(HAGIA) && Number(l.study) > 0) return base + 3 * Number(l.study);
        return base;
    };
    sc.concealedMiniDifficulty = function(st, inv, l) {
        if (l && String(l.id) === String(P('09577'))) return 2;
        return 0;
    };
    sc.cardCostModifier = function(st, inv, card, at) {
        if (st.flags.istBazaarDiscount && at && String(at.id) === String(P('09583'))) {
            return -Math.max(0, Number(st.flags.istBazaarDiscount) || 0);
        }
        return 0;
    };
    sc.assetTextBlank = function(st, inv, card, locId) {
        if (!card || String(locId || (inv && inv.location)) !== String(P('09578'))) return false;
        return /武器|Weapon/i.test(String(card.traits || '') + ' ' + String(card.subtype || ''));
    };

    /* ====================== 剧情资产 ====================== */
    function addStory(st) {
        st.storyAssets = st.storyAssets || [];
        if (!st.storyAssets.some(function(a) { return a.cardId === '09571'; })) {
            st.storyAssets.push({
                key: '09571', cardId: '09571', name: '彰显的线索', story: true, global: true,
                text: '教派线索等于教派敌人身上的线索加上彰显的线索。'
            });
        }
        var choice = st.flags.istEceChoice || st.flags.eceChoice || st.flags.ece || 'working';
        if (choice === 'working' || choice === 'deceiving') {
            var lead = st.players[0];
            if (!ece(st)) st.storyAssets.push({
                key: '09584', cardId: '09584', name: '埃杰·沙欣', story: true, controller: lead.id, global: true,
                text: '快速：横置，查看任意调查员牌库顶；若非弱点可面朝下置于此卡下（最多5张）。'
            });
        } else {
            st.storyAssets = st.storyAssets.filter(function(a) { return a.cardId !== '09584'; });
        }
        st.flags.istChoice = choice;
    }
    sc.storyAbilityFor = function(st, sa, inv) {
        if (!sa || sa.cardId !== '09584') return null;
        return {
            label: sa.exhausted ? '已横置' : '快速：横置，查看牌库顶', cost: 0,
            can: function() { return sa.exhausted ? '埃杰已横置。' : null; },
            use: function(s, p) {
                sa.exhausted = true;
                sa.under = sa.under || [];
                if (sa.under.length >= 5) { log(s, '埃杰·沙欣下已有5张卡。'); return { text: '她摇了摇头。' }; }
                if (!p.deck || !p.deck.length) { log(s, '牌库为空。'); return { text: '牌库为空。' }; }
                var top = p.deck.shift();
                var id = typeof top === 'string' ? top : (top && top.id);
                var meta = (E.CARDS || {})[id] || {};
                if (meta.weakness || /弱/i.test(String(meta.type || ''))) {
                    p.discard = p.discard || [];
                    p.discard.push(id);
                    log(s, '牌库顶是弱点，弃掉。');
                } else {
                    sa.under.push({ owner: p.id, cardId: id });
                    log(s, '埃杰·沙欣把一张牌面朝下收在身下。');
                }
                return { text: '她替你收好了一张牌。' };
            }
        };
    };

    /* ====================== Setup / Act ====================== */
    function setupLocations(st, ids) {
        Object.keys(locs(st)).forEach(function(id) {
            var l = loc(st, id);
            l.inPlay = ids.indexOf(id) >= 0;
            l.revealed = true;
        });
    }
    function setupStartCultists(st) {
        var each = living(st);
        each.forEach(function(p) {
            var card = null;
            while ((st.encounter.deck || []).length) {
                var top = st.encounter.deck.shift();
                if (top && top.enemy && isCultist(defEnemy(top))) { card = top; break; }
                st.encounter.discard = st.encounter.discard || [];
                st.encounter.discard.push(top);
            }
            if (!card) card = { key: ACOLYTE, enemy: ACOLYTE, name: '侍僧' };
            H.spawnEnemy(st, card.key, p.location || HAGIA);
        });
        shuffle(st.encounter.deck);
    }
    function defEnemy(card) {
        if (!card || !card.enemy) return null;
        var base = E.ENEMIES[card.enemy] || {};
        return { traits: base.traits || card.name || '', key: card.enemy };
    }
    function setupAct2(st) {
        if (st.flags.istAct2Setup) return;
        st.flags.istAct2Setup = true;
        ACT1_LOCS.forEach(function(id) { var l = loc(st, id); if (l) { l.inPlay = false; l.istRole = null; } });
        BAZAAR.forEach(function(id) { var l = loc(st, id); if (l) l.istRole = null; });
        var removed = BAZAAR[Math.floor(Math.random() * BAZAAR.length)];
        st.flags.istBazaarRemoved = removed;
        var pool = BAZAAR.filter(function(id) { return id !== removed; });
        var diagrams = [
            [{ c: 2, r: 1 }, { c: 1, r: 2, e: true }, { c: 2, r: 2 }, { c: 3, r: 2 }, { c: 4, r: 2 }, { c: 4, r: 3, g: true }],
            [{ c: 3, r: 1 }, { c: 1, r: 2, e: true }, { c: 2, r: 2 }, { c: 3, r: 2 }, { c: 4, r: 2, g: true }, { c: 3, r: 3 }],
            [{ c: 2, r: 1 }, { c: 3, r: 1, g: true }, { c: 1, r: 2, e: true }, { c: 2, r: 2 }, { c: 3, r: 2 }, { c: 4, r: 2 }],
            [{ c: 4, r: 1, g: true }, { c: 1, r: 2, e: true }, { c: 2, r: 2 }, { c: 3, r: 2 }, { c: 2, r: 3 }, { c: 3, r: 3 }],
            [{ c: 4, r: 1, g: true }, { c: 4, r: 2 }, { c: 1, r: 3, e: true }, { c: 2, r: 3 }, { c: 3, r: 3 }, { c: 4, r: 3 }]
        ];
        var diag = diagrams[Math.floor(Math.random() * diagrams.length)];
        st.flags.istEntrance = null; st.flags.istEast = null;
        pool.forEach(function(id, i) {
            var l = loc(st, id), cell = diag[i] || { c: i + 1, r: 1 };
            l.inPlay = true; l.revealed = true;
            l.bazaarX = cell.c; l.bazaarY = cell.r;
            l.x = 16 + cell.c * 16; l.y = 18 + cell.r * 22;
            l.links = [];
            if (cell.e) st.flags.istEntrance = id;
            if (cell.g) st.flags.istEast = id;
        });
        if (st.flags.istEntrance) loc(st, st.flags.istEntrance).istRole = '入口 entrance';
        if (st.flags.istEast) loc(st, st.flags.istEast).istRole = '东门 east gate';
        st.flags.istBazaar = pool;
        pool.forEach(function(id) {
            var l = loc(st, id);
            pool.forEach(function(other) {
                if (other === id) return;
                var o = loc(st, other);
                if (Math.abs((l.bazaarX || 0) - (o.bazaarX || 0)) + Math.abs((l.bazaarY || 0) - (o.bazaarY || 0)) === 1) l.links.push(other);
            });
        });
        living(st).forEach(function(p) { if (st.flags.istEntrance) H.moveInvestigator(st, p, st.flags.istEntrance, { via: 'effect' }); });
        var ms = shuffle((st.flags.istMinis || []).slice());
        st.flags.istMinis = [];
        if (ms.length) {
            var targets = st.flags.istBazaar;
            ms.forEach(function(m, i) { m.loc = targets[i % targets.length]; st.flags.istMinis.push(m); });
        }
        log(st, '大巴扎展开：' + (loc(st, st.flags.istEntrance) || {}).name + '为入口，' + (loc(st, st.flags.istEast) || {}).name + '为东门。');
        checkAct(st);
    }
    function finishAct2(st, winner) {
        if (st.flags.istAct2Done) return;
        st.flags.istAct2Done = true;
        var enemyMinis = (st.flags.istMinis || []).filter(function(m) { return m.kind === 'enemy'; });
        enemyMinis.forEach(function(m) {
            var sh = shadowByKey(st, m.enemyKey);
            if (sh) revealShadow(st, sh, m.loc, null);
        });
        st.flags.istMinis = [];
        ACT1_LOCS.forEach(function(id) { var l = loc(st, id); if (l) l.inPlay = true; });
        var ent = loc(st, st.flags.istEntrance);
        if (ent) {
            ent.links = (ent.links || []).filter(function(id) { return id !== HAGIA; }).concat([HAGIA]);
            var h = loc(st, HAGIA); if (h) h.links = [UNI, ent.id];
        }
        if (loc(st, UNI)) loc(st, UNI).links = [HAGIA, OBE];
        if (loc(st, OBE)) loc(st, OBE).links = [UNI, GAL];
        if (loc(st, GAL)) loc(st, GAL).links = [OBE, DOCK];
        if (loc(st, DOCK)) loc(st, DOCK).links = [GAL];
        var dock = loc(st, DOCK); if (dock) { dock.inPlay = true; dock.revealed = true; }
        var cultBefore = countCultClues(st);
        var invBefore = invCluesAt(st);
        var targetInv = null;
        if (winner === 'inv') targetInv = living(st).filter(function(p) { return String(p.location) === String(st.flags.istEast); })[0] || living(st)[0];
        if (targetInv) setKeyInv(st, targetInv);
        else {
            var cult = null;
            (st.enemies || []).forEach(function(e) { if (isCultist(e) && (!cult || (Number(e.istClues) || 0) > (Number(cult.istClues) || 0))) cult = e; });
            (st.flags.istShadows || []).forEach(function(sh) {
                if (!isCultist(sh)) return;
                if (!cult || (Number(sh.istClues) || 0) > (Number(cult.istClues) || 0)) cult = sh;
            });
            if (cult && cult.shadowKey) {
                var mloc = shadowLoc(st, cult);
                cult = revealShadow(st, cult, mloc, null) || cult;
            }
            if (!cult) { cult = H.spawnEnemy(st, '09586a', st.flags.istEast || HAGIA); }
            setKeyEnemy(st, cult);
        }
        var extra = Math.max(0, cultBefore - invBefore);
        if (extra > 0 && keyObj(st) && keyObj(st).owner === 'enemy') {
            var ke = keyHolder(st, 'enemy');
            for (var i = 0; i < extra && ke; i++) {
                var route = H.nextStepToward(st, ke.location || HAGIA, DOCK);
                if (route && route.step) { ke.location = route.step; log(st, '教派带着棱镜向加拉塔码头移动。'); }
            }
        }
        st.flags.istShadows = [];
        living(st).forEach(function(p) { p.clues = 0; });
        (st.enemies || []).forEach(function(e) { e.istClues = 0; });
        (st.flags.istShadows || []).forEach(function(e) { e.istClues = 0; });
        st.flags.istUnveiled = 0;
        var sa = (st.storyAssets || []).filter(function(a) { return a.cardId === '09571'; })[0] || (st.storyAssets || []).filter(function(a) { return a.cardId === '09571b'; })[0];
        if (sa) { sa.cardId = '09571b'; sa.name = '封印'; sa.text = '每个非弱点敌人获得猎手与“猎物：持有扭曲反棱镜的调查员”。'; }
        st.flags.istChase = true;
        st.act.stage = 3; st.act.cardId = '09570'; st.act.label = '第3幕 · 追逐'; st.act.clues = 0;
        st.agenda.stage = 1; st.agenda.cardId = '09570'; st.agenda.label = '议程 · 追逐';
        st.agenda.max = 3; st.agenda.doom = 0;
        st.agenda.stages = [{ doom: 3, cardId: '09570', label: '议程 · 追逐', terminal: true }];
        log(st, '手稿地址指向大巴扎。追逐开始：带着棱镜的人必须前往加拉塔码头。');
        checkChase(st);
    }
    function advanceTo2(st) {
        if (st.act.stage !== 1) return;
        st.flags.istAct1Winner = invCluesAt(st) >= 4 ? 'inv' : 'cult';
        var r = H.advanceAct(st);
        if (!r || r.ok === false) log(st, '幕推进失败：' + (r && r.msg));
    }
    function advanceTo3(st, winner) {
        if (st.act.stage !== 2) return;
        st.flags.istAct2Winner = winner;
        var r = H.advanceAct(st);
        if (!r || r.ok === false) log(st, '幕推进失败：' + (r && r.msg));
    }
    function checkAct(st) {
        if (!st || st.phase === 'ended') return;
        if (st.act.stage === 1) {
            if (invCluesAt(st) >= 4) advanceTo2(st);
            else if (countCultClues(st) >= 4) advanceTo2(st);
        } else if (st.act.stage === 2) {
            var atEast = invCluesAt(st, st.flags.istEast);
            if (atEast >= 8) advanceTo3(st, 'inv');
            else if (countCultClues(st) >= 8) advanceTo3(st, 'cult');
        } else if (st.act.stage === 3) checkChase(st);
    }
    sc.hooks.actAdvanced = function(st, p) {
        if (!p) return;
        if (p.stage === 2) setupAct2(st);
        else if (p.stage === 3) finishAct2(st, st.flags.istAct2Winner || 'inv');
    };
    sc.hooks.clueGained = function(st) { checkAct(st); };

    /* ====================== 议程 ====================== */
    function resetAgendaFront(st) {
        st.agenda.doom = 0;
        st.agenda.max = 4;
        st.agenda.stage = 1;
        st.agenda.cardId = '09567';
        st.agenda.label = '议程 · 黑暗使徒';
        st.flags.istAgendaBack = null;
        st.pendingChoice = null;
        log(st, '黑暗使徒翻回正面。');
        checkAct(st);
    }
    function agendaBackNext(st) {
        var q = st.flags.istAgendaBack;
        if (!q || Number(q.remaining) <= 0) { resetAgendaFront(st); return; }
        var ps = living(st);
        if (!ps.length) { resetAgendaFront(st); return; }
        var p = ps[(Number(q.index) || 0) % ps.length];
        q.index = (Number(q.index) || 0) + 1;
        st.pendingChoice = {
            id: 'istAgendaBack', inv: p.id, invName: p.name, title: '黑暗使徒',
            text: '选择：把1个线索放到彰显的线索上，或从遭遇牌库/弃牌堆找出1个教派敌人并抽取。',
            data: {}, options: [{ key: 'clue', label: '放置1个线索' }, { key: 'cultist', label: '找出1个教派敌人' }]
        };
    }
    function agendaBack(st) {
        if (st.phase === 'ended') return;
        if (st.flags.istChase) {
            (st.enemies || []).forEach(function(e) {
                if (!e || e.health <= 0 || !e.location) return;
                var prey = null;
                var k = keyObj(st);
                if (k && k.owner === 'inv') prey = player(st, k.invId);
                if (!prey || prey.defeated) {
                    prey = living(st).slice().sort(function(a, b) { return distance(st, e.location, a.location) - distance(st, e.location, b.location); })[0];
                }
                if (!prey) return;
                if (String(e.location) !== String(prey.location)) {
                    var route = H.nextStepToward(st, e.location, prey.location);
                    if (route && route.step) { e.location = route.step; log(st, e.name + '在追逐中移动到' + (loc(st, route.step) || {}).name); }
                }
                if (String(e.location) === String(prey.location)) {
                    H.enemyAttackNow && H.enemyAttackNow(st, e, prey);
                }
            });
            while ((st.enemies || []).filter(function(e) { return e.health > 0; }).length < living(st).length) {
                var idx = (st.encounter.deck || []).findIndex(function(c) { return c && c.enemy && isCultist(defEnemy(c)); });
                if (idx < 0) break;
                var card = st.encounter.deck.splice(idx, 1)[0];
                H.spawnEnemy(st, card.key, HAGIA);
            }
            st.agenda.doom = 0;
            log(st, '追逐：每个敌人移动并攻击，教派继续增援。');
            return;
        }
        var prev = Number(st.flags.istEclipses) || 0;
        st.flags.istEclipses = prev + 1;
        /* 09567 背面：每名调查员结算一次；议程上原本已有的每个日蚀再各追加一次。 */
        st.flags.istAgendaBack = { remaining: countP(st) + prev, index: 0 };
        log(st, '黑暗使徒：结算' + (countP(st) + prev) + '次彰显（每名调查员1次 + 原有日蚀' + prev + '个）。');
        agendaBackNext(st);
    }
    sc.hooks.agendaAdvanced = function(st, p) {
        if (p && p.terminal) agendaBack(st);
    };
    function addAgendaDoom(st, n) {
        if (H.addDoom) H.addDoom(st, n);
        else { st.agenda.doom += n; }
        if (st.agenda.doom >= st.agenda.max) agendaBack(st);
    }

    /* ====================== 追逐 / 结局 ====================== */
    function endR1(st) {
        if (st.phase === 'ended') return;
        st.flags.istResolution = 'R1';
        st.flags.istTimeDelta = st.flags.istChoice === 'working' ? 3 : 2;
        var eceHolder = st.flags.istChoice === 'working';
        if (eceHolder) {
            removeKey(st);
            st.flags.istKey = { owner: 'ece', cardId: KEYCARD };
        }
        st.resolution = { result: 'win', text: '你们带着扭曲反棱镜离开伊斯坦布尔。' };
        st.flags.istCampaign = {
            resolution: 'R1', ece: st.flags.istChoice,
            bearer: eceHolder ? '埃杰·沙欣' : (keyObj(st) && keyObj(st).owner === 'inv' ? player(st, keyObj(st).invId).name : '调查员')
        };
        if (H.endGame) H.endGame(st, 'win', sc.winText || '你们带着扭曲反棱镜离开伊斯坦布尔。');
    }
    function endR6(st) {
        if (st.phase === 'ended') return;
        st.flags.istResolution = 'R6';
        st.flags.istTimeDelta = 2;
        st.resolution = { result: 'lose', text: '教派带着扭曲反棱镜逃离。' };
        st.flags.istCampaign = { resolution: 'R6', bearer: '红手套' };
        if (H.endGame) H.endGame(st, 'lose', sc.loseText || '教派带着扭曲反棱镜逃离。');
    }
    function checkChase(st) {
        if (st.phase === 'ended' || !st.flags.istChase) return;
        var k = keyObj(st);
        if (!k) return;
        if (k.owner === 'inv') {
            var p = player(st, k.invId);
            if (p && !p.defeated && String(p.location) === String(DOCK)) endR1(st);
        } else if (k.owner === 'enemy') {
            var e = keyHolder(st, 'enemy');
            if (e && e.location === DOCK) endR6(st);
        }
    }
    sc.hooks.leaveLocation = function(st, ctx) {
        if (!ctx || !ctx.inv || !ctx.from) return;
        if (String(ctx.from.id) !== String(P('09581'))) return;
        if (ctx.to && String(ctx.to.id) === String(ctx.from.id)) return;
        H.runTestThen(st, 'agility', 3, Math.random, { inv: ctx.inv }, function(ok) {
            if (!ok) {
                ctx.inv.moveLock = { loc: ctx.from.id, round: st.round };
                log(st, '大巴扎：敏捷检定失败，移动取消。');
            }
        });
    };
    sc.moveGate = function(st, inv, from, to, how) {
        if (!to || String(to.id) !== String(DOCK) || !from || String(from.id) !== String(GAL)) return true;
        if (st.flags.istDockPass) { delete st.flags.istDockPass; return true; }
        var by = {};
        (inv.hand || []).forEach(function(id, ix) {
            var meta = (E.CARDS || {})[id] || {};
            var icons = meta.icons || {};
            Object.keys(icons).forEach(function(icon) {
                if (Number(icons[icon]) > 0) {
                    by[icon] = by[icon] || [];
                    by[icon].push({ ix: ix, id: id, icon: icon });
                }
            });
        });
        var choices = Object.keys(by).filter(function(icon) { return by[icon].length >= 3; });
        if (!choices.length) {
            log(st, '加拉塔码头：需要从手牌/场上弃掉至少3个相同技能图标的卡才能进入。');
            return false;
        }
        var labels = { will: '意志', intellect: '智力', combat: '战斗', agility: '敏捷' };
        st.pendingChoice = {
            id: 'istDock', inv: inv.id, invName: inv.name, title: '加拉塔码头',
            text: '选择要弃掉的技能图标（至少3个相同图标）。', data: { by: by, choices: choices },
            options: choices.map(function(icon) { return { key: icon, label: (labels[icon] || icon) + ' ×3' }; })
        };
        return false;
    };

    sc.hooks.enterLocation = function(st, ctx) {
        if (!ctx) return;
        var toId = typeof ctx.to === 'string' ? ctx.to : (ctx.to && ctx.to.id);
        var fromId = typeof ctx.from === 'string' ? ctx.from : (ctx.from && ctx.from.id);
        var k = keyObj(st);
        if (k && k.owner === 'inv' && String(k.invId) === String((ctx.inv || {}).id)) {
            (st.keys || []).forEach(function(key) { if (String(key.cardId) === KEYCARD) key.location = toId; });
        }
        if (toId && String(toId) === String(P('09582')) && fromId && String(fromId) !== String(toId)
            && ((ctx.to.links || []).indexOf(fromId) >= 0) && !st.flags.istMove82Round) {
            st.flags.istMove82Round = st.round;
            H.runTestThen(st, 'agility', 4, Math.random, { inv: ctx.inv }, function(ok) {
                if (!ok) return;
                var opts = (ctx.to.links || []).filter(function(id) { return id !== fromId; }).map(function(id) {
                    return { key: id, label: (loc(st, id) || {}).name || id };
                });
                if (!opts.length) return;
                st.pendingChoice = { id: 'istBazaar82', inv: ctx.inv.id, invName: ctx.inv.name, title: '大巴扎', text: '敏捷(4)成功：可以再移动一次。', data: {}, options: opts.concat([{ key: 'none', label: '不移动' }]) };
            });
        }
        if (String(toId) === String(DOCK)) checkChase(st);
    };
    sc.hooks.investigatorDefeated = function(st, ctx) {
        var p = ctx && ctx.inv;
        var k = keyObj(st);
        if (p && k && k.owner === 'inv' && String(k.invId) === String(p.id)) endR6(st);
    };
    sc.hooks.enemyDefeated = function(st, ctx) {
        var e = ctx && ctx.enemy;
        if (!e) return;
        var k = keyObj(st);
        if (k && k.owner === 'enemy' && String(k.enemyId) === String(e.id)) {
            removeKey(st);
            var inv = living(st)[0];
            if (inv) setKeyInv(st, inv);
        }
    };
    sc.hooks.enemyEvaded = function(st, ctx) {
        var e = ctx && ctx.enemy; var inv = ctx && ctx.inv;
        if (!e) return;
        var k = keyObj(st);
        if (k && k.owner === 'enemy' && String(k.enemyId) === String(e.id) && inv) { removeKey(st); setKeyInv(st, inv); }
        if (isCultist(e) && st.agenda && st.agenda.stage === 1 && !st.flags.istChase) {
            var clue = Math.min(1, Number(e.istClues) || 0);
            if (clue && inv) { e.istClues -= 1; inv.clues = (Number(inv.clues) || 0) + 1; log(st, inv.name + '从教派敌人身上取得1线索。'); }
            concealEnemy(st, e, 1, e.location);
        }
        checkChase(st);
    };
    sc.hooks.enemyAttacked = function(st, ctx) {
        var e = ctx && ctx.enemy, p = ctx && ctx.target;
        var k = keyObj(st);
        if (!e || !p || !k || k.owner !== 'inv' || String(k.invId) !== String(p.id)) return;
        if (e.health > 0) { setKeyEnemy(st, e); }
    };

    /* ====================== 敌人/地点强制 ====================== */
    sc.hooks.enemySpawned = function(st, ctx) {
        var e = ctx && ctx.enemy;
        if (!e) return;
        if (e.key === ACOLYTE) addDoomCultist(st, e, 1);
        if (e.key === WIZARD) e.doomWizard = true;
        if (e.key === UMBRAL) e.hunter = true;
        if (e.key === EMISSARY && !e.istShadow) {
            e.concealed = 2; e.hunter = true; e.massive = true;
            concealEnemy(st, e, 2, e.location);
        } else if (!st.flags.istChase && st.agenda && st.agenda.stage === 1 && isCultist(e) && !e.istShadow && !e.istAlreadyConcealed && !st.flags.istRevealing) {
            e.istAlreadyConcealed = true;
            concealEnemy(st, e, 1, e.location);
        }
    };
    sc.hooks.enemyDamaged = function(st, ctx) {
        var e = ctx && ctx.enemy;
        if (e && e.key === UMBRAL) {
            var near = nearestCultist(st, e.location);
            if (near) addDoomCultist(st, near, 1);
        }
    };
    sc.hooks.enemyPhaseEnd = function(st) {
        (st.enemies || []).forEach(function(e) {
            if (APPRENTICE.indexOf(String(e.key)) >= 0 && !e.exhausted) addDoomCultist(st, e, 1);
        });
    };
    sc.hooks.mythosPhaseEnd = function(st) {
        (st.enemies || []).forEach(function(e) {
            if (e.key === WIZARD) addDoomCultist(st, e, 1);
        });
    };
    sc.hooks.roundEnd = function(st) {
        if ((st.flags.istEclipseCards || 0) > 0) {
            st.flags.istEclipseCards -= 1;
            log(st, '幽暗日食结束，弃掉1张。');
        }
        living(st).forEach(function(p) { p.istExposedRound = 0; });
        checkChase(st);
        checkAct(st);
    };
    sc.hooks.enemyEnterLocation = function(st, ctx) {
        var e = ctx && ctx.enemy;
        if (!e || String(ctx.to) !== String(P('09582'))) return;
        if (e.engagedWith && e.engagedWith.length) return;
        if (e.ist82ExtraMove) return;
        e.ist82ExtraMove = true;
        var target = living(st).slice().sort(function(a, b) { return distance(st, e.location, a.location) - distance(st, e.location, b.location); })[0];
        if (!target) return;
        var route = H.nextStepToward(st, e.location, target.location);
        if (route && route.step) {
            e.location = route.step;
            log(st, e.name + '在大巴扎再次结算移动关键词，前往' + (loc(st, route.step) || {}).name);
            H.refreshEngagement && H.refreshEngagement(st, e);
        }
    };
    sc.hooks.investigate = function(st, ctx) {
        if (!ctx || ctx.success !== false) return;
        var l = ctx.location;
        if (l && String(l.id) === String(OBE)) {
            var p = ctx.inv || st.inv;
            if (p && (Number(p.clues) || 0) > 0) {
                p.clues -= 1;
                var near = nearestCultist(st, OBE);
                if (near) near.istClues = (Number(near.istClues) || 0) + 1;
                log(st, '方尖碑：调查失败，1个线索移动到最近的教派敌人。');
            }
        }
    };

    /* ====================== 地点能力 ====================== */
    sc.locationAbilitiesFor = function(st, l, inv) {
        var out = [];
        if (!l || !inv || l.inPlay === false || st.phase === 'ended') return out;
        if (l.id === GAL) {
            out.push({
                label: '快速：花费3资源揭露任意地点1张迷你卡', cost: 0,
                can: function(s) {
                    if ((Number(inv.resources) || 0) < 3) return '资源不足3。';
                    if (inv.istGalataRound === s.round) return '本轮已经使用。';
                    return (s.flags.istMinis || []).length ? null : '场上没有迷你卡。';
                },
                use: function(s, p) {
                    p.resources = (Number(p.resources) || 0) - 3;
                    p.istGalataRound = s.round;
                    s.pendingChoice = {
                        id: 'istGalata', inv: p.id, invName: p.name, title: '加拉塔', text: '选择一张迷你卡揭露。', data: {},
                        options: (s.flags.istMinis || []).map(function(m, i) { return { key: 'm:' + m.uid, label: (loc(s, m.loc) || {}).name + ' · ' + (m.kind === 'decoy' ? '诱饵' : '敌人') }; })
                    };
                    return { text: '你买通了一个引路人。' };
                }
            });
        }
        if (l.id === UNI) {
            out.push({
                label: '行动：意志或智力(6)，取得1个彰显的线索', cost: 1,
                can: function(s) {
                    if ((Number(s.flags.istUnveiled) || 0) < 1) return '彰显的线索不足。';
                    if (s.flags.istUniSuccess) return '本场游戏已经成功过。';
                    return null;
                },
                use: function(s, p) {
                    s.pendingChoice = { id: 'istUni', inv: p.id, invName: p.name, title: '伊斯坦布尔大学', text: '选择意志或智力检定(6)。', data: {}, options: [{ key: 'will', label: '意志(6)' }, { key: 'int', label: '智力(6)' }] };
                    return { text: '你翻开图书馆的索引。' };
                }
            });
        }
        if (l.id === HAGIA) {
            out.push({
                label: '行动：放每人1线索与1研究标记', cost: 1,
                use: function(s, p) {
                    l.clues = (Number(l.clues) || 0) + countP(s);
                    l.study = (Number(l.study) || 0) + 1;
                    s.flags.istStudyToken = (Number(s.flags.istStudyToken) || 0) + 1;
                    log(s, '圣索菲亚：放置' + countP(s) + '个线索和1个研究标记（隐藏值+' + (3 * l.study) + '）。');
                    return { text: '你点亮了圣索菲亚的灯。' };
                }
            });
        }
        if (l.id === P('09579')) {
            out.push({
                label: '快速：谈判，取走教派敌人1线索并送回阴影', cost: 0,
                can: function(s) {
                    if (inv.istBazaarParleyRound === s.round) return '本轮已经使用。';
                    return (s.enemies || []).some(function(e) { return isCultist(e) && String(e.location) === String(l.id) && (Number(e.istClues) || 0) > 0; }) ? null : '本地没有带线索的教派敌人。';
                },
                use: function(s, p) {
                    var e = (s.enemies || []).filter(function(x) { return isCultist(x) && String(x.location) === String(l.id) && (Number(x.istClues) || 0) > 0; })[0];
                    if (!e) return { text: '没有人回应。' };
                    p.istBazaarParleyRound = s.round;
                    e.istClues -= 1; p.clues = (Number(p.clues) || 0) + 1;
                    concealEnemy(s, e, 1, l.id);
                    log(s, '大巴扎谈判：取得1线索，教派敌人回到阴影。');
                    return { text: '你从商人手里换到一条线索。' };
                }
            });
        }
        if (l.id === P('09583')) {
            out.push({
                label: '行动：调查，可改为打出守护/遗物', cost: 1,
                use: function(s, p) {
                    H.runTestThen(s, 'int', Number(l.shroud) || 3, Math.random, { inv: p, investigate: true }, function(ok, res) {
                        if (!ok) return { text: '摊主什么也没说。' };
                        var opts = [];
                        (p.hand || []).forEach(function(id, i) {
                            var c = (E.CARDS || {})[id] || {};
                            if (c.type === 'asset' && /护符|遗物|Charm|Relic/i.test(String(c.traits || '') + ' ' + String(c.subtype || ''))) {
                                opts.push({ key: 'p:' + i, label: (c.name || id) + '（费用-' + Math.max(0, Number(res && res.over) || 0) + '）' });
                            }
                        });
                        if (!opts.length) { log(s, '大巴扎：没有可打出的守护/遗物支援。'); return { text: '你只是看了看货。' }; }
                        s.pendingChoice = { id: 'istBazaarCharm', inv: p.id, invName: p.name, title: '大巴扎', text: '可选择一张守护/遗物支援，按超过难度数降价。', data: { over: Math.max(0, Number(res && res.over) || 0) }, options: opts };
                        return { text: '你找到了想要的东西。' };
                    });
                    return { text: '你挤进人群。' };
                }
            });
        }
        if (l.id === DOCK) out.push({ label: '提示：只能从加拉塔进入，需弃至少3个相同技能图标', cost: 0, use: function() { return { text: '码头在前方。' }; } });
        return out;
    };

    /* ====================== 选择结算 ====================== */
    sc.hooks.choiceResolved = function(st, p) {
        if (!p) return;
        var inv = player(st, p.inv) || st.inv;
        var choice = String(p.choice || '');
        if (p.id === 'istGalata') {
            var m = miniByUid(st, choice.replace(/^m:/, ''));
            if (m) removeMiniWithDecoy(st, inv, m);
            return;
        }
        if (p.id === 'istAgendaBack') {
            var q = st.flags.istAgendaBack;
            if (choice === 'cultist') {
                var deck = st.encounter.deck || [], discard = st.encounter.discard || [];
                var idx = deck.findIndex(function(c) { return c && c.enemy && isCultist(defEnemy(c)); });
                if (idx < 0) idx = discard.findIndex(function(c) { return c && c.enemy && isCultist(defEnemy(c)); });
                if (idx >= 0) {
                    var source = deck.findIndex(function(c) { return c && c.enemy && isCultist(defEnemy(c)); }) >= 0 ? deck : discard;
                    var found = source.splice(idx, 1)[0];
                    var e = H.spawnEnemy(st, found.key, inv.location);
                    if (e) { e.istAlreadyConcealed = true; concealEnemy(st, e, 1, inv.location); }
                } else {
                    st.flags.istUnveiled = (Number(st.flags.istUnveiled) || 0) + 1;
                }
            } else {
                st.flags.istUnveiled = (Number(st.flags.istUnveiled) || 0) + 1;
            }
            if (q) q.remaining = Math.max(0, Number(q.remaining) - 1);
            agendaBackNext(st);
            return;
        }
        if (p.id === 'istDock') {
            var list = ((p.data || {}).by || {})[choice] || [];
            if (list.length < 3) return;
            var picked = list.slice(0, 3).map(function(x) { return x.ix; }).sort(function(a, b) { return b - a; });
            var used = [];
            picked.forEach(function(ix) { var id = inv.hand[ix]; if (id) used.push(id); inv.hand.splice(ix, 1); });
            inv.discard = inv.discard || [];
            used.forEach(function(id) { inv.discard.push(id); });
            st.flags.istDockPass = true;
            log(st, inv.name + '弃掉3张相同技能图标的卡，支付加拉塔码头的额外费用。');
            H.moveInvestigator(st, inv, DOCK, { via: 'move' });
            return;
        }
        if (p.id === 'istBazaar82') {
            st.flags.istMove82Round = st.round;
            if (choice !== 'none') H.moveInvestigator(st, inv, choice, { via: 'effect' });
            return;
        }
        if (p.id === 'istBazaarCharm') {
            var m2 = /^p:(\d+)$/.exec(choice);
            if (!m2) return;
            st.flags.istBazaarDiscount = Number((p.data || {}).over) || 0;
            if (typeof E.act === 'function') E.act(st, { type: 'play', index: Number(m2[1]) }, inv.id, Math.random);
            st.flags.istBazaarDiscount = 0;
            return;
        }
        if (p.id === 'istUni') {
            var stat = choice === 'will' ? 'will' : 'int';
            H.runTestThen(st, stat, 6, Math.random, { inv: inv }, function(ok) {
                if (!ok) return { text: '你被书架上的灰尘呛了出来。' };
                if ((Number(st.flags.istUnveiled) || 0) > 0) { st.flags.istUnveiled -= 1; inv.clues = (Number(inv.clues) || 0) + 1; }
                st.flags.istUniSuccess = true;
                log(st, '大学：取得1个彰显的线索。');
                return { text: '你从索引里抽出一条线索。' };
            });
            return;
        }
        if (p.id === 'istLight') {
            var pool = (st.enemies || []).filter(function(e) { return isCultist(e); });
            (st.flags.istShadows || []).forEach(function(sh) { if (isCultist(sh)) pool.push(sh); });
            if (choice === 'doom') {
                var e1 = pool.sort(function(a, b) { return (Number(b.evade) || 0) - (Number(a.evade) || 0); })[0];
                if (e1) addDoomCultist(st, e1, 1);
            } else { H.takeDamage(st, inv, 1); H.takeHorror(st, inv, 1); }
            if (countCultClues(st) < invCluesAt(st) || st.act.stage >= 3) {
                var e2 = pool.sort(function(a, b) { return (Number(b.evade) || 0) - (Number(a.evade) || 0); })[0];
                if (choice === 'doom' && e2) addDoomCultist(st, e2, 1);
                else if (choice !== 'doom') { H.takeDamage(st, inv, 1); H.takeHorror(st, inv, 1); }
            }
            return;
        }
        if (p.id === 'istHuntingShadow') {
            if (choice === 'clue') { inv.clues = Math.max(0, (Number(inv.clues) || 0) - 1); }
            else { H.takeDamage(st, inv, 2); }
            return;
        }
        if (p.id === 'istFigures') {
            if (choice === 'attack') {
                (st.flags.istShadows || []).forEach(function(sh) {
                    H.takeDamage(st, inv, Number(sh.damage) || 0);
                    H.takeHorror(st, inv, Number(sh.horror) || 0);
                });
            } else {
                living(st).forEach(function(x) { x.actions = Math.max(0, (Number(x.actions) || 0) - 1); });
            }
            return;
        }
    };

    /* ====================== 遭遇效果 ====================== */
    E.registerEncounterEffect('istShadowed', function(st, card, rng, inv) {
        var e = nearestCultist(st, inv.location);
        if (!e) { H.takeHorror(st, inv, 1); log(st, '阴影笼罩没有教派敌人：受1恐惧并涌动。'); H.drawEncounter(st, Math.random, inv); return; }
        addDoomCultist(st, e, 1);
        H.runTestThen(st, 'will', Number(e.fight) || 3, Math.random, { inv: inv }, function(ok) {
            if (!ok) H.takeHorror(st, inv, 2);
            return { text: '阴影里的低语退去。' };
        });
    });
    E.registerEncounterEffect('istAccosted', function(st, card, rng, inv) {
        var e = nearestCultist(st, inv.location);
        if (!e) { H.takeDamage(st, inv, 1); log(st, '拦路没有教派敌人：受1伤害并涌动。'); H.drawEncounter(st, Math.random, inv); return; }
        addDoomCultist(st, e, 1);
        H.runTestThen(st, 'agility', Number(e.evade) || 3, Math.random, { inv: inv }, function(ok) {
            if (!ok) H.takeDamage(st, inv, 2);
            return { text: '你甩开了跟踪者。' };
        });
    });
    E.registerEncounterEffect('istLight', function(st, card, rng, inv) {
        st.pendingChoice = { id: 'istLight', inv: inv.id, invName: inv.name, title: '虚空之光', text: '选择一项；若调查员线索多于教派或在第3幕，再结算一次。', data: {}, options: [{ key: 'doom', label: '在闪避最高的教派敌人放1毁灭' }, { key: 'hurt', label: '受1伤害和1恐惧' }] };
    });
    E.registerEncounterEffect('istEclipse', function(st, card, rng, inv) {
        st.flags.istEclipseCards = (Number(st.flags.istEclipseCards) || 0) + 1;
        log(st, '幽暗日食：每名调查员每轮最多揭露1张迷你卡。');
    });
    E.registerEncounterEffect('istAncient', function(st) { addAgendaDoom(st, 1); });
    E.registerEncounterEffect('istChanting', function(st, card, rng, inv) {
        var e = nearestCultist(st, inv.location);
        if (e) addDoomCultist(st, e, 2);
        else {
            var idx = (st.encounter.deck || []).findIndex(function(c) { return c && c.enemy && isCultist(defEnemy(c)); });
            if (idx >= 0) { var c = st.encounter.deck.splice(idx, 1)[0]; H.spawnEnemy(st, c.key, inv.location); }
            log(st, '诡异吟唱：从遭遇牌库找出1个教派敌人并抽取。');
        }
    });
    E.registerEncounterEffect('istLockedDoor', function(st, card, rng, inv) {
        var cands = Object.keys(locs(st)).filter(function(id) { return inPlay(st, id) && !(st.attachments || []).some(function(a) { return a && a.targetType === 'location' && String(a.targetId) === String(id) && a.cardId === '01174'; }); }).sort(function(a, b) { return (Number(loc(st, b).clues) || 0) - (Number(loc(st, a).clues) || 0); });
        var best = cands[0]; if (!best) return;
        st.attachments = st.attachments || [];
        st.attachments.push({ id: 'isatt' + (st.flags.istAttSeq = (Number(st.flags.istAttSeq) || 0) + 1), cardId: '01174', name: '锁门', targetType: 'location', targetId: best, ownerId: inv.id });
        loc(st, best).noInvestigate = true;
        loc(st, best).lockedDoor = true;
    });
    E.registerEncounterEffect('istHuntingShadow', function(st, card, rng, inv) {
        st.pendingChoice = { id: 'istHuntingShadow', inv: inv.id, invName: inv.name, title: '猎影', text: '选择：花费1线索，或受2伤害。', data: {}, options: [{ key: 'clue', label: '花费1线索' }, { key: 'damage', label: '受2伤害' }] };
    });
    E.registerEncounterEffect('istFalseLead', function(st, card, rng, inv) {
        if ((Number(inv.clues) || 0) < 1) { log(st, '假线索：没有线索，涌动。'); H.drawEncounter(st, Math.random, inv); return; }
        H.runTestThen(st, 'int', 4, Math.random, { inv: inv }, function(ok, res) {
            if (ok) return { text: '你识破了假线索。' };
            var n = Math.max(1, Number((st.lastTest && st.lastTest.by) || 1));
            var here = loc(st, inv.location);
            for (var i = 0; i < n && (Number(inv.clues) || 0) > 0; i++) { inv.clues -= 1; if (here) here.clues = (Number(here.clues) || 0) + 1; }
            return { text: '线索被假消息冲散。' };
        });
    });
    E.registerEncounterEffect('istSeeingShadows', function(st, card, rng, inv) {
        if (!(st.flags.istShadows || []).some(function(sh) { return isCultist(sh); })) {
            H.takeHorror(st, inv, 1);
            log(st, '见影：阴影中没有教派敌人，受1恐惧并涌动。');
            H.drawEncounter(st, Math.random, inv);
            return;
        }
        inv.threats = inv.threats || [];
        inv.threats.push({ id: 'istth' + (st.flags.istThreatSeq = (Number(st.flags.istThreatSeq) || 0) + 1), name: '见影', istSeeingShadows: true, cost: 2, actionLabel: '行动×2：弃掉', resolve: function(s, p, t) { if ((Number(p.actions) || 0) < 2) return { ok: false, msg: '行动不足2。' }; p.actions -= 2; p.threats = (p.threats || []).filter(function(x) { return x !== t; }); return { ok: true, state: s }; } });
    });
    E.registerEncounterEffect('istFigures', function(st, card, rng, inv) {
        if (!(st.flags.istShadows || []).length) { log(st, '暗影群像：无阴影敌人，涌动。'); H.drawEncounter(st, Math.random, inv); return; }
        st.pendingChoice = { id: 'istFigures', inv: inv.id, invName: inv.name, title: '暗影群像', text: '选择：所有阴影敌人各攻击你一次，或每名调查员失去1行动。', data: {}, options: [{ key: 'attack', label: '所有阴影敌人攻击你' }, { key: 'actions', label: '每人失去1行动' }] };
    });

    /* ====================== 结局 ====================== */
    sc.winText = '你们带着扭曲反棱镜登上离开伊斯坦布尔的船。';
    sc.loseText = '教派带着扭曲反棱镜消失在海峡的暮色里。';
    sc.campaignAfter = function(camp, st) {
        if (!camp) return;
        var t = Number(st.flags.istTimeDelta) || 0;
        camp.time = (Number(camp.time) || 0) + t;
        camp.flags = camp.flags || {};
        camp.flags.ece = st.flags.istChoice;
        camp.flags.antiprism = (st.flags.istCampaign || {}).bearer;
    };

    /* ====================== Setup ====================== */
    sc.hooks.setup = function(st) {
        st.flags = st.flags || {};
        st.flags.istMinis = [];
        st.flags.istShadows = [];
        st.flags.istMiniSeq = 0;
        st.flags.istShadowSeq = 0;
        st.flags.istUnveiled = 0;
        st.flags.istEclipses = 0;
        st.flags.istChase = false;
        st.flags.istAct2Setup = false;
        st.flags.istAct2Done = false;
        st.flags.istKey = null;
        st.flags.istBazaar = [];
        st.flags.istAct1Winner = null;
        st.flags.istAct2Winner = null;
        st.flags.istThreatSeq = 0;
        st.flags.istAttSeq = 0;
        st.flags.istEclipseCards = 0;
        setupLocations(st, ACT1_LOCS);
        buildEncounter(st);
        addStory(st);
        var time = Number(st.campaignTime || (st.campaign && st.campaign.time) || st.flags.campaignTime || 0);
        var pn = countP(st);
        var unveil = 0;
        if (time >= 25) unveil = 2 * pn;
        else if (time >= 18) unveil = pn;
        else if (time >= 11) unveil = Math.ceil(pn / 2);
        st.flags.istUnveilStart = unveil;
        st.flags.istUnveiled = unveil;
        var sa = (st.storyAssets || []).filter(function(a) { return a.cardId === '09571'; })[0];
        if (sa) {
            sa.istStartClues = unveil;
            sa.text = '教派线索 = 教派敌人身上的线索 + 彰显的线索。时间流逝已放置 ' + unveil + ' 条彰显线索。';
        }
        st.start = HAGIA;
        living(st).forEach(function(p) { p.location = HAGIA; });
        setupStartCultists(st);
        st.act.stage = 1;
        st.act.cardId = '09568';
        st.act.label = '第1幕 · 寻找手稿';
        st.act.clues = 4;
        st.act.autoAdvance = false;
        st.agenda.stage = 1;
        st.agenda.cardId = '09567';
        st.agenda.label = '议程 · 黑暗使徒';
        st.agenda.max = 4;
        st.agenda.doom = 0;
        st.agenda.stages = [{ doom: 4, cardId: '09567', label: '议程 · 黑暗使徒', terminal: true }];
        log(st, '暗中交易：圣索菲亚开局。' + (unveil ? '时间流逝：彰显的线索已有' + unveil + '。' : ''));
    };
})();
