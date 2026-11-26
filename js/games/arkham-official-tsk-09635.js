/* 猩红钥匙《战争疮痍 / Dogs of War》09635 手工实现。
   依据：Campaign Guide 第 206–241 页、ArkhamDB 09635–09659b 卡面。
   核心：亚历山大港、四个 Key Locus、三版本证券交易所/地下陵墓、
   猩红骑士与深红斗篷恶兽、法罗斯之光、守城与重试。 */
(function() {
    'use strict';
    var E = window.ArkhamEngine;
    if (!E || !E.SCENARIOS) return;
    var SC = E.SCENARIOS, sc = SC.oa_09635;
    if (!sc) return;
    var H = E.helpers || {};
    var P = function(x) { return 'oa_09635_' + x; };
    var BO1 = P('09642'), BO2 = P('09643'), BO3 = P('09644');
    var WIN = P('09645'), VIC = P('09646'), QAI = P('09647'), COR = P('09648'), ZAN = P('09649');
    var CAT1 = P('09650'), CAT2 = P('09651'), CAT3 = P('09652');
    var SITES = [WIN, VIC, COR, ZAN];
    var ALL = [BO1, BO2, BO3, WIN, VIC, QAI, COR, ZAN, CAT1, CAT2, CAT3];
    var KNIGHT = '09654a', BEAST = '09655a', BEAST2 = '09655b', LIGHT = '09659a';

    function log(st, s) { if (H.log) H.log(st, s); }
    function living(st) { return (st.players || []).filter(function(p) { return !p.defeated && !p.resigned; }); }
    function countP(st) { return Math.max(1, living(st).length); }
    function pget(st, id) { return (st.players || []).filter(function(p) { return String(p.id) === String(id); })[0] || null; }
    function loc(st, id) { return (st.locations || {})[id] || null; }
    function keys(st) { return st.flags.dwKeys || []; }
    function keyAt(st, lid) { return keys(st).filter(function(k) { return String(k.location) === String(lid) && k.health > 0; })[0] || null; }
    function keyStats(st, e) { return (st.flags.dwKeys || []).filter(function(k) { return String(k.location) === String(e && e.location) && k.health > 0; }); }
    function boss(st) { return (st.enemies || []).filter(function(e) { return e.key === KNIGHT || e.key === BEAST || e.key === BEAST2; })[0] || null; }
    function keyHolder(st) {
        var k = (st.keys || []).filter(function(x) { return String(x.cardId) === LIGHT; })[0];
        return k || null;
    }
    function attachLight(st, e) {
        st.keys = st.keys || [];
        st.keys = st.keys.filter(function(k) { return String(k.cardId) !== LIGHT; });
        st.keys.push({ key: LIGHT, cardId: LIGHT, label: '法罗斯之光', name: '法罗斯之光', attachedTo: 'enemy:' + e.id, enemyId: e.id, location: e.location, side: '稳定面' });
    }
    function setLightInv(st, inv) {
        st.keys = st.keys || [];
        st.keys = st.keys.filter(function(k) { return String(k.cardId) !== LIGHT; });
        st.keys.push({ key: LIGHT, cardId: LIGHT, label: '法罗斯之光', name: '法罗斯之光', attachedTo: 'inv:' + inv.id, invId: inv.id, location: inv.location, side: '稳定面' });
        st.flags.dwLightControlled = true;
        log(st, inv.name + ' 控制了法罗斯之光。');
    }
    function addKey(st, lid) {
        st.flags.dwKeys = st.flags.dwKeys || [];
        if (keyAt(st, lid)) return;
        st.flags.dwKeys.push({ id: 'dwk' + (st.flags.dwKeySeq = (Number(st.flags.dwKeySeq) || 0) + 1), location: lid, health: 3, maxHealth: 3, doom: 0 });
        var l = loc(st, lid); if (l) l.hasKeyLocus = true;
    }
    function keyDoom(st) { return (st.flags.dwKeys || []).reduce(function(n, k) { return n + (Number(k.doom) || 0); }, 0); }
    function damageKey(st, k, n) {
        if (!k || k.health <= 0) return;
        k.health -= Math.max(0, Number(n) || 0);
        if (k.health <= 0) { k.health = 0; var l = loc(st, k.location); if (l) { l.hasKeyLocus = false; l.doom = 0; } log(st, '一个 Key Locus 被摧毁。'); }
    }

    var BASE = sc.locations || {};
    Object.keys(BASE).forEach(function(id) { BASE[id] = JSON.parse(JSON.stringify(BASE[id])); });
    [BO1, BO2, BO3].forEach(function(id) { if (BASE[id]) BASE[id].name = '证券交易所'; });
    [CAT1, CAT2, CAT3].forEach(function(id) { if (BASE[id]) BASE[id].name = '亚历山大地下陵墓'; });
    BASE[WIN].traits = '亚历山大. Locus Site'; BASE[VIC].traits = '亚历山大. Locus Site'; BASE[COR].traits = '亚历山大. Locus Site'; BASE[ZAN].traits = '亚历山大. Locus Site';
    BASE[QAI].traits = '亚历山大';
    BASE[BO1].links = [WIN, VIC, QAI, CAT1]; BASE[BO2].links = baseLinks(BO2); BASE[BO3].links = baseLinks(BO3);
    function baseLinks(id) { return [WIN, VIC, QAI, CAT1]; }
    BASE[WIN].links = [BO1, VIC, COR]; BASE[VIC].links = [BO1, WIN, ZAN]; BASE[QAI].links = [BO1, COR, ZAN];
    BASE[COR].links = [WIN, QAI, CAT1]; BASE[ZAN].links = [VIC, QAI, CAT1];
    BASE[CAT1].links = [BO1, COR, ZAN]; BASE[CAT2].links = BASE[CAT1].links; BASE[CAT3].links = BASE[CAT1].links;

    sc.start = QAI; sc.fidelity = 'manual';
    sc.how = '手工化：三版本亚历山大布局、四个 Key Locus、猩红骑士/深红斗篷恶兽、法罗斯之光、守城议程。';
    sc.locations = BASE;
    sc.act = [
        { stage: 1, cardId: '09639', name: '惊弓之鸟（版本一）', label: '第1幕 · 惊弓之鸟（版本一）', clues: 0, autoAdvance: false, text: '守住 Key Locus，直到议程给出指示。' }
    ];
    sc.agenda = [{ doom: 12, cardId: '09636', label: '议程1 · 酝酿灾祸（版本一）', terminal: true }];
    sc.encounters = [
        { key: '09658', name: '节点脉冲', test: { stat: 'agi', difficulty: 3, fail: { damage: 1, horror: 1 } }, quantity: 2 },
        { key: '09656', name: '猩红野兽', enemy: '09656' },
        { key: '09657', name: '同志会煽动者', enemy: '09657' },
        { key: '09716a', name: '同志会特务 A', enemy: '09716a' },
        { key: '09716b', name: '同志会特务 B', enemy: '09716b' },
        { key: '09716c', name: '同志会特务 C', enemy: '09716c' },
        { key: '09728', name: '迅速撤退', test: { stat: 'agi', difficulty: 3, fail: { horror: 1 } }, quantity: 2 }
    ];
    sc.winText = '你们守住了亚历山大，法罗斯之光仍在你们手中。';
    sc.loseText = '风暴吞没了 Key Locus，亚历山大落入深红之手。';

    E.ENEMIES = E.ENEMIES || {};
    E.ENEMIES[KNIGHT] = Object.assign(E.ENEMIES[KNIGHT] || {}, { name: '猩红骑士', fight: 4, evade: 3, health: 4, damage: 1, horror: 2, victory: 1, traits: '人形. 同志会. 精英' });
    E.ENEMIES[BEAST] = Object.assign(E.ENEMIES[BEAST] || {}, { name: '深红斗篷的恶兽', fight: 3, evade: 4, health: 3, damage: 2, horror: 2, victory: 1, retaliate: true, traits: '人形. 同志会. 精英' });
    E.ENEMIES[BEAST2] = Object.assign(E.ENEMIES[BEAST2] || {}, { name: '深红斗篷的恶兽', fight: 3, evade: 4, health: 5, damage: 2, horror: 2, victory: 1, traits: '人形. 同志会. 精英' });
    E.ENEMIES['09656'] = Object.assign(E.ENEMIES['09656'] || {}, { name: '猩红野兽', fight: 2, evade: 4, health: 4, damage: 1, horror: 1, alert: true, hunter: true, retaliate: true, traits: '怪物. 猩红' });
    E.ENEMIES['09657'] = Object.assign(E.ENEMIES['09657'] || {}, { name: '同志会煽动者', fight: 4, evade: 3, health: 2, damage: 0, horror: 1, aloof: true, traits: '人形. 同志会' });

    function buildEncounter(st) {
        st.encounter = st.encounter || { deck: [], discard: [] };
        st.encounter.deck = []; st.encounter.discard = [];
        sc.encounters.forEach(function(d) { for (var i = 0; i < (d.quantity || 1); i++) { var c = JSON.parse(JSON.stringify(d)); delete c.quantity; st.encounter.deck.push(c); } });
        for (var j = st.encounter.deck.length - 1; j > 0; j--) { var k = Math.floor(Math.random() * (j + 1)); var t = st.encounter.deck[j]; st.encounter.deck[j] = st.encounter.deck[k]; st.encounter.deck[k] = t; }
    }
    function spawnBoss(st) {
        var e = H.spawnEnemy ? H.spawnEnemy(st, st.flags.dwVersion === 'I' ? KNIGHT : (st.flags.dwVersion === 'II' ? KNIGHT : BEAST), st.flags.dwVersion === 'III' ? CAT : BO) : null;
        if (e) { st.enemies.push(e); attachLight(st, e); }
        return e;
    }
    var BO = P('09642'), CAT = P('09650');

    function setVersion(st) {
        st.flags.dwVersion = st.flags.dwVersion || (st.campaign && st.campaign.flags && st.campaign.flags.dwVersion) || 'I';
    }
    sc.statusFor = function(st) {
        var out = ['版本 ' + (st.flags.dwVersion || 'I'), 'Key Locus ' + keys(st).filter(function(k) { return k.health > 0; }).length];
        var k = keyHolder(st); if (k) out.push('法罗斯之光：' + (k.invId ? '调查员' : '敌人'));
        if (st.flags.dwTrauma) out.push('已受创伤 ' + st.flags.dwTrauma);
        return out;
    };
    sc.hooks = {};
    sc.hooks.enemyPhaseEnd = function(st) {
        (st.enemies || []).filter(function(e) { return e.health > 0 && e.ready !== false; }).forEach(function(e) {
            var ks = keyStats(st, e);
            ks.forEach(function(k) { damageKey(st, k, (Number(e.damage) || 0) + (Number(e.horror) || 0)); log(st, e.name + ' 攻击 Key Locus。'); });
        });
        // 巡逻到最近 Key Locus
        (st.enemies || []).forEach(function(e) {
            if (!/Patrol/i.test(String(e.text || '')) && !/09657/.test(String(e.key))) return;
            var here = keyAt(st, e.location) || keys(st)[0]; if (here) e.location = here.location;
        });
    };
    sc.hooks.enemyDefeated = function(st, ctx) {
        var e = ctx && ctx.enemy; if (!e) return;
        if (e.key === BEAST && !st.flags.dwBeastReborn) {
            st.flags.dwBeastReborn = true; e.health = e.maxHealth || 3; e.exhausted = true; e.location = P('09650');
            log(st, '深红斗篷的恶兽第一次被击败，退回地下陵墓。'); return;
        }
        if (e.key === KNIGHT) {
            if (keyHolder(st) && keyHolder(st).enemyId === e.id) setLightInv(st, living(st)[0]);
            if (st.flags.dwVersion === 'I') { log(st, '骑士被击败：R3。'); if (H.endGame) H.endGame(st, 'R3'); }
            else { log(st, '骑士被击败：R2。'); if (H.endGame) H.endGame(st, 'R2'); }
        }
        if (e.key === BEAST || e.key === BEAST2) {
            if (keyHolder(st) && keyHolder(st).enemyId === e.id) setLightInv(st, living(st)[0]);
            log(st, '恶兽被击败：R1/R2。'); if (H.endGame) H.endGame(st, 'R2');
        }
    };
    sc.hooks.agendaAdvanced = function(st, p) {
        if (!p || !p.terminal) return;
        if (st.flags.dwVersion === 'I') {
            if ((st.enemies || []).some(function(e) { return e.key === KNIGHT && e.health <= 0; })) { if (H.endGame) H.endGame(st, 'R3'); }
            else { log(st, '你们守住了 Key Locus：R1。'); if (H.endGame) H.endGame(st, 'R1'); }
        } else {
            st.pendingChoice = { id: 'dwAgendaBack', inv: living(st)[0] && living(st)[0].id, title: '风暴重临', text: '选择：全体承受 1 点直接伤害与 1 点肉体创伤，然后重置 10 毁灭；或全体撤退。', data: {}, options: [{ key: 'endure', label: '承受创伤，继续守城' }, { key: 'resign', label: '全体撤退' }] };
        }
    };
    sc.hooks.choiceResolved = function(st, p) {
        var c = st.pendingChoice; if (!c || c.id !== 'dwAgendaBack') return false;
        st.pendingChoice = null;
        if (c.choice === 'endure') {
            living(st).forEach(function(q) { if (H.takeDamage) H.takeDamage(st, q, 1); q.trauma = q.trauma || {}; q.trauma.physical = (Number(q.trauma.physical) || 0) + 1; });
            st.flags.dwTrauma = (Number(st.flags.dwTrauma) || 0) + 1;
            st.agenda.doom = 10; log(st, '你们选择继续守城，议程重新放置 10 毁灭。');
        } else {
            living(st).forEach(function(q) { q.resigned = true; });
            if (H.endGame) H.endGame(st, 'none');
        }
        return true;
    };
    sc.hooks.enemySpawned = function(st, e) {
        if (e && e.key === KNIGHT && st.flags.dwVersion !== 'III') attachLight(st, e);
        if (e && e.key === BEAST && st.flags.dwVersion === 'III') attachLight(st, e);
    };
    sc.hooks.roundEnd = function(st) {
        if (st.agenda && Number(st.agenda.doom) >= Number(st.agenda.max) && st.flags.dwVersion !== 'I') {
            // 引擎会在神话阶段推进，这里只做保险。
            if (H.advanceAgenda) H.advanceAgenda(st);
        }
    };

    sc.hooks.setup = function(st) {
        st.flags = st.flags || {}; setVersion(st);
        st.flags.dwKeys = []; st.flags.dwKeySeq = 0; st.flags.dwBeastReborn = false; st.flags.dwLightControlled = false;
        st.locations = JSON.parse(JSON.stringify(BASE));
        var v = st.flags.dwVersion, bo = v === 'I' ? BO1 : (v === 'II' ? BO2 : BO3), cat = v === 'I' ? CAT1 : (v === 'II' ? CAT2 : CAT3);
        ALL.forEach(function(id) { if (loc(st, id)) loc(st, id).inPlay = false; });
        [WIN, VIC, QAI, COR, ZAN, bo, cat].forEach(function(id) { if (loc(st, id)) loc(st, id).inPlay = true; });
        SITES.forEach(function(id) { addKey(st, id); if (v === 'I' && loc(st, id)) loc(st, id).doom = 1; });
        st.start = QAI; living(st).forEach(function(p) { p.location = QAI; });
        buildEncounter(st);
        if (v === 'I' || v === 'II') {
            var e = H.spawnEnemy ? H.spawnEnemy(st, KNIGHT, bo) : null;
            if (e) { attachLight(st, e); if (v === 'I') e.name = '猩红骑士（剧情支援）'; }
        }
        if (v === 'I') { var b = H.spawnEnemy ? H.spawnEnemy(st, BEAST, cat) : null; if (b) log(st, '深红斗篷的恶兽在地下陵墓现身。'); }
        if (v === 'III') { var b2 = H.spawnEnemy ? H.spawnEnemy(st, BEAST, cat) : null; if (b2) attachLight(st, b2); }
        st.actDefs = [{ stage: 1, cardId: v === 'I' ? '09639' : (v === 'II' ? '09640' : '09641'), name: v === 'I' ? '惊弓之鸟（版本一）' : (v === 'II' ? '惊弓之鸟（版本二）' : '惊弓之鸟（版本三）'), label: '第1幕 · 惊弓之鸟（版本' + (v === 'I' ? '一' : v === 'II' ? '二' : '三') + '）', clues: 0, autoAdvance: false, text: '守住 Key Locus，或击败持有法罗斯之光的敌人。' }];
        st.act.stage = 1; st.act.clues = 0; st.act.cardId = st.actDefs[0].cardId; st.act.label = st.actDefs[0].label;
        st.agenda.stage = 1; st.agenda.doom = 0; st.agenda.max = v === 'I' ? 12 : 14; st.agenda.cardId = v === 'I' ? '09636' : (v === 'II' ? '09637' : '09638'); st.agenda.label = '议程1 · 酝酿灾祸（版本' + (v === 'I' ? '一' : v === 'II' ? '二' : '三') + '）';
        st.agenda.stages = [{ doom: st.agenda.max, cardId: st.agenda.cardId, label: st.agenda.label, terminal: true, loop: v !== 'I', loopDoom: 10 }];
        log(st, '战争疮痍：版本 ' + v + '，亚历山大港。');
    };
})();
