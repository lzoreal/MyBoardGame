/* 猩红钥匙《战争疮痍 / Dogs of War》09635 手工化 1:1。
   依据：官方卡面 09635–09659b（ArkhamDB 逐卡数据）与三版本地点/幕/议程结构。
   核心：三个版本各含 1 幕 + 1 议程；法罗斯之光双面钥匙稳定/动荡；
   钥匙节点 09653a（3 血，进胜利区）/09653b（6 血，移出游戏）；
   暗红骑士 09654a、深红斗篷的恶兽 09655a/b、猩红野兽 09656、同志会煽动者 09657；
   09635 混沌袋与 09658《节点脉冲》、09716a-c 同志会特工、09728《溜之大吉》。 */
(function() {
    'use strict';
    var E = window.ArkhamEngine;
    if (!E || !E.SCENARIOS) return;
    var SC = E.SCENARIOS, sc = SC.oa_09635;
    if (!sc) return;
    var H = E.helpers || {};
    var P = function(x) { return 'oa_09635_' + x; };
    var B1 = P('09642'), B2 = P('09643'), B3 = P('09644');
    var WIN = P('09645'), VIC = P('09646'), QAI = P('09647'), COR = P('09648'), ZAN = P('09649');
    var C1 = P('09650'), C2 = P('09651'), C3 = P('09652');
    var ALL = [B1, B2, B3, WIN, VIC, QAI, COR, ZAN, C1, C2, C3];
    var RING = [C1, C2, C3, B2, B3, WIN, VIC, QAI, COR, ZAN];
    var KNIGHT = '09654a', BEAST_A = '09655a', BEAST_B = '09655b', BEAST = '09656', AGITATOR = '09657';
    var LOCUS_A = '09653a', LOCUS_B = '09653b', LIGHT = '09659a';
    // 官方设置（Ancient Evils 核对表 + 各卡卡文）：
    //   时间 < 20 且“接受” → v.I；时间 < 20 且“拒绝” → v.II；时间 ≥ 20 → v.III。
    //   每版在场 7 个地点 = 5 固定 + 该版证券交易所 + 该版地下陵墓；其余 4 张地点移出游戏。
    //   每版 4 个钥匙节点，落在 4 个 Locus Site（温莎宫、维多利亚学院、考尼什滨路、扎内特广场）。
    var SITES = [WIN, VIC, COR, ZAN];
    var VERSIONS = {
        I: {
            bourse: B1, cat: C1, act: '09639', agenda: '09636', doom: 12, locus: LOCUS_A, hp: 3,
            locusDoom: 1, guardKnight: true, beastEnemy: BEAST_A,
            encounter: { dow: 6, scarlet: 4, spatial: 8, corruption: 6, cult: 6 }
        },
        II: {
            bourse: B2, cat: C3, act: '09640', agenda: '09637', doom: 14, locus: LOCUS_B, hp: 6,
            locusDoom: 0, guardKnight: false, beastEnemy: null,
            encounter: { dow: 6, enforcer: 2, assassin: 1, swift: 2, scarlet: 4, spatial: 8, corruption: 6 }
        },
        III: {
            bourse: B3, cat: C2, act: '09641', agenda: '09638', doom: 14, locus: LOCUS_B, hp: 6,
            locusDoom: 0, guardKnight: false, beastEnemy: BEAST_B,
            encounter: { dow: 6, cleanup: 6, scarlet: 4, spatial: 8, corruption: 6, cult: 6 }
        }
    };

    function log(st, s) { if (H.log) H.log(st, s); }
    function living(st) { return (st.players || []).filter(function(p) { return !p.defeated && !p.resigned; }); }
    function countP(st) { return Math.max(1, living(st).length); }
    function pget(st, id) { return (st.players || []).filter(function(p) { return String(p.id) === String(id); })[0] || null; }
    function loc(st, id) { return (st.locations || {})[id] || null; }
    function flags(st) { st.flags = st.flags || {}; return st.flags; }
    function cardOf(id) { return (E.CARDS || {})[id] || {}; }
    function cardName(id) { var c = cardOf(id); return c.name || String(id); }
    function ver(st) { return VERSIONS[flags(st).dwVersion] || VERSIONS.I; }
    // 官方版本判定：时间 ≥ 20 → v.III；否则“接受”→ v.I、“拒绝”→ v.II。
    function determineVersion(st) {
        var t = Number(flags(st).dwTime);
        if (isFinite(t) && t >= 20) return 'III';
        return flags(st).dwChoice === 'refuse' ? 'II' : 'I';
    }
    function knightGuard(st) { return flags(st).dwKnightGuard || null; }
    function hard(st) { return st.difficulty === 'hard' || st.difficulty === 'expert'; }
    function keyLight(st) {
        st.keys = st.keys || [];
        return st.keys.filter(function(k) { return k && k.key === LIGHT; })[0] || null;
    }
    function alive(st, key) { return (st.enemies || []).filter(function(e) { return e && e.key === key && e.health > 0; }); }
    function loci(st) { return (st.enemies || []).filter(function(e) { return e && e.isLocus && e.health > 0; }); }
    function locusAt(st, lid) { return loci(st).filter(function(e) { return e.location === lid; })[0] || null; }
    function locusLocations(st) {
        var out = [];
        loci(st).forEach(function(e) { if (e.location && out.indexOf(e.location) < 0) out.push(e.location); });
        (st.keys || []).forEach(function(k) {
            if (!k || k.key === LIGHT) return;
            var lid = k.location || (k.enemyId && ((st.enemies || []).filter(function(e) { return e.id === k.enemyId; })[0] || {}).location);
            if (lid && out.indexOf(lid) < 0) out.push(lid);
        });
        return out;
    }
    function locusLoc(st, e) {
        var ls = loci(st).filter(function(x) { return x.location === e.location; });
        if (ls.length) return ls[0].location;
        var here = locusLocations(st).filter(function(id) { return id === e.location; });
        return here[0] || null;
    }
    function nearestLocus(st, from) {
        var pool = locusLocations(st);
        if (!pool.length) return null;
        var best = pool[0], bestD = 99;
        pool.forEach(function(id) {
            var d = routeDist(st, from, id);
            if (d < bestD) { bestD = d; best = id; }
        });
        return best;
    }
    function routeDist(st, from, to) {
        if (!from || !to) return 99;
        if (from === to) return 0;
        var seen = {}, q = [[from, 0]];
        while (q.length) {
            var cur = q.shift(), id = cur[0], d = cur[1];
            if (seen[id]) continue; seen[id] = 1;
            var l = loc(st, id);
            if (!l) continue;
            for (var i = 0; i < (l.links || []).length; i++) {
                var n = l.links[i];
                if (n === to) return d + 1;
                if (!seen[n] && loc(st, n)) q.push([n, d + 1]);
            }
        }
        return 99;
    }
    function shuffle(a) {
        for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
        return a;
    }
    function lightHere(st, lid) {
        var k = keyLight(st);
        if (!k) return false;
        if (k.location && k.location === lid) return true;
        if (k.enemyId) {
            var e = (st.enemies || []).filter(function(x) { return x.id === k.enemyId; })[0];
            return !!(e && e.location === lid);
        }
        return false;
    }
    function setLightSide(st, side) {
        var k = keyLight(st);
        if (k) { k.side = side; }
    }
    function shiftLight(st, why) {
        var k = keyLight(st);
        if (!k) return;
        k.side = k.side === 'unstable' ? 'stable' : 'unstable';
        log(st, '法罗斯之光翻到' + (k.side === 'unstable' ? '动荡面' : '稳定面') + '（' + why + '）。');
    }
    function allDoomOnCards(st) {
        var sum = 0;
        Object.keys(st.locations || {}).forEach(function(id) {
            var l = st.locations[id];
            if (l && l.inPlay !== false) sum += Number(l.doom) || 0;
        });
        (st.enemies || []).forEach(function(e) { if (e && e.health > 0) sum += Number(e.doom) || 0; });
        (flags(st).dwShadows || []).forEach(function(s) { sum += Number(s.doom) || 0; });
        return sum;
    }

    // ---------- 地点 ----------
    sc.locations = sc.locations || {};
    function polishLoc(id, name, clues, shroud, traits, text, extra) {
        var l = sc.locations[id];
        if (!l) return;
        Object.assign(l, { name: name, clues: clues, shroud: shroud, traits: traits, text: text, inPlay: true, revealed: true }, extra || {});
    }
    polishLoc(B1, '证券交易所（节点护卫）', 2, 2, '亚历山大. 地标', '除非暗红骑士是唯一在场的钥匙节点，敌人不能进入本地（若敌人会在此生成，改为在相邻地点生成）。行动：本地调查员团队花费 1 条线索：移除任意地点或你控制的资产上的 1 个毁灭标记。任意玩家可触发。', {});
    polishLoc(B2, '证券交易所（同志会据点）', 3, 3, '亚历山大. 地标', '除非它是唯一在场的钥匙节点，调查员不能进入本地。行动：意志或敏捷(4)检定；成功则本地调查员可团队花费 1 条线索/人，给法罗斯之光放置 1 个资源。然后若法罗斯之光上有 3 个资源，选择本地一名调查员控制它。', {});
    polishLoc(B3, '证券交易所（商贸中心）', 1, 4, '亚历山大. 地标', '行动：调查。若成功，改为获得 4 资源。你可以把本次检定难度降低 2；若如此做，成功时少获得 2 资源。（团队每轮一次）', {});
    polishLoc(WIN, '温莎宫酒店', 1, 2, '亚历山大. 地标. 节点所在地', '当你在温莎宫酒店时：若有钥匙节点在此，你打出的每张道具或盟友资产费用 +1；若无钥匙节点在此，费用 -1。', {});
    polishLoc(VIC, '维多利亚学院', 1, 4, '亚历山大. 地标. 节点所在地', '反应：当你在维多利亚学院并从牌库抽取正好 1 张牌时，改为查看牌库顶 2 张，选择 1 张抽取，另 1 张洗回牌库。（每轮一次）', {});
    polishLoc(QAI, '奎贝堡', 1, 3, '亚历山大. 地标', '强制：你在奎贝堡成功调查后，本回合在奎贝堡进行的其它检定难度 +2。', {});
    polishLoc(COR, '考尼什滨路', 1, 2, '亚历山大. 地标. 节点所在地', '强制：考尼什滨路被成功调查后，本回合在考尼什滨路进行的其它检定难度 +2。', {});
    polishLoc(ZAN, '扎内特广场', 1, 3, '亚历山大. 地标. 节点所在地', '强制：当你在扎内特广场与敌人战斗时，你必须要么花费 1 个行动，要么该敌人本次战斗值 +2。', {});
    polishLoc(C1, '地下陵墓（恶兽之巢）', 2, 5, '亚历山大. 地下', '除非它是唯一在场的钥匙节点，调查员不能进入本地。行动：意志或敏捷(4)检定；成功则本地调查员可团队花费 1 条线索/人，给法罗斯之光放置 1 个资源。然后若法罗斯之光上有 3 个资源，选择本地一名调查员控制它。', {});
    polishLoc(C2, '地下陵墓（血腥联结）', 2, 5, '亚历山大. 地下', '本地未揭示前不能进入；深红斗篷的恶兽不能离开本地。强制：当前议程上有 6 个或更多毁灭标记时，揭示本地。行动：意志(6)检定；成功则自动闪避深红斗篷的恶兽（无论它在何处）。（团队每局一次）', {});
    polishLoc(C3, '地下陵墓（古代坟墓）', 1, 5, '亚历山大. 地下', '行动：调查。若成功，改为抽 3 张牌。你可以把本次检定难度降低 2；若如此做，成功时少抽 1 张牌。（团队每轮一次）', {});

    // 连接：环位相邻互连，证券交易所连接全部在场环位。
    var LINKS = {};
    function ringNeighbors(st, id) {
        var inPlay = RING.filter(function(x) { return loc(st, x) && loc(st, x).inPlay !== false; });
        var i = inPlay.indexOf(id);
        if (i < 0) return [];
        var out = [inPlay[(i + 1) % inPlay.length], inPlay[(i - 1 + inPlay.length) % inPlay.length]];
        return out.filter(function(v, k, a) { return a.indexOf(v) === k; });
    }
    function wireLinks(st) {
        var v = ver(st);
        ALL.forEach(function(id) {
            var l = loc(st, id);
            if (l) l.links = [];
        });
        RING.forEach(function(id) {
            var l = loc(st, id);
            if (!l || l.inPlay === false) return;
            l.links = ringNeighbors(st, id);
        });
        var b = loc(st, v.bourse);
        if (b) {
            b.links = RING.filter(function(id) { return loc(st, id) && loc(st, id).inPlay !== false && id !== v.bourse; });
            b.links.forEach(function(id) {
                var l = loc(st, id);
                if (l && (l.links || []).indexOf(v.bourse) < 0) l.links = (l.links || []).concat([v.bourse]);
            });
        }
    }

    // ---------- 敌人数据 ----------
    E.ENEMIES = E.ENEMIES || {};
    function defEnemy(id, name, fight, evade, health, damage, horror, traits, extra) {
        var def = Object.assign({ id: id, name: name, fight: fight, evade: evade, health: health, damage: damage, horror: horror, traits: traits, victory: 0, text: '' }, extra || {});
        E.ENEMIES[id] = def;
        return def;
    }
    defEnemy(KNIGHT, '暗红骑士', 4, 3, 4, 1, 2, '人形. 同志会. 精英', {
        healthPerInvestigator: true, victory: 1, hunter: false, retaliate: false, afterDefeat: true, wouldBeDefeated: true,
        text: '4 生命/人，1 伤害/2 恐惧，胜利 1。携带法罗斯之光；被击败时改为按版本推进议程或幕。'
    });
    defEnemy(BEAST_A, '深红斗篷的恶兽', 3, 4, 3, 2, 2, '怪物. 精英', {
        healthPerInvestigator: true, victory: 1, patrol: true, retaliate: true, defeatHealsFully: true,
        patrolTarget: function(s) { return locusLocations(s); }, wouldBeDefeated: true,
        text: '3 生命/人，2 伤害/2 恐惧，胜利 1，巡逻，反击。将被击败时改为治愈全部伤害、横置、移动到地下陵墓，且不交战。'
    });
    defEnemy(BEAST_B, '深红斗篷的恶兽', 3, 4, 5, 2, 2, '怪物. 精英', {
        healthPerInvestigator: true, victory: 1, patrol: true, retaliate: true, wouldBeDefeated: true,
        patrolTarget: function(s) { return locusLocations(s); },
        text: '5 生命/人，2 伤害/2 恐惧，胜利 1，巡逻，反击。在你于其地点检定失败后，若其已重整，变换其附属钥匙。'
    });
    defEnemy(BEAST, '猩红野兽', 2, 4, 4, 1, 1, '怪物. 生物', {
        victory: 1, alert: true, hunter: true, retaliate: true,
        text: '2 战斗/4 闪避，4 生命，1 伤害/1 恐惧，胜利 1，警戒，猎手，反击。在钥匙节点所在地时战斗 +2、闪避 -2。'
    });
    defEnemy(LOCUS_A, '钥匙节点', 4, 4, 3, 0, 0, '构造物', { isLocus: true, aloof: true, victory: 1, text: '可当作 4 战斗/3 生命的敌人攻击；被击败时进入胜利区。' });
    defEnemy(LOCUS_B, '钥匙节点', 4, 4, 6, 0, 0, '构造物', { isLocus: true, aloof: true, victory: 0, text: '可当作 4 战斗/6 生命的敌人攻击；被击败时移出游戏。' });
    defEnemy(AGITATOR, '同志会煽动者', 4, 3, 2, 0, 1, '人形. 同志会', {
        aloof: true, patrol: true, victory: 1, spawn: 'nearestLocus', patrolTarget: function(s) { return locusLocations(s); },
        text: '4 战斗/3 闪避，2 生命，0 伤害/1 恐惧，胜利 1，冷漠，巡逻。生成于最近的钥匙节点；重整时本地调查员不能攻击其它名称的敌人。'
    });
    ['dwAgentA', 'dwAgentB', 'dwAgentC'].forEach(function(id, i) {
        defEnemy(id, '同志会特工', 1, 1, 1, 1, 0, '人形. 同志会. 隐匿', {
            concealed: 2, noAttackValue: true, text: '1 战斗/1 闪避/1 生命，1 伤害，隐匿 2。进入阴影后放置 1 个毁灭标记；被揭露时弃掉。'
        });
    });

    sc.enemies = {};
    [KNIGHT, BEAST_A, BEAST_B, BEAST, AGITATOR].forEach(function(id) {
        sc.enemies[id] = Object.assign({}, E.ENEMIES[id], { cardId: id, key: id });
    });
    ['09716a', '09716b', '09716c'].forEach(function(id) {
        sc.enemies[id] = Object.assign({}, E.ENEMIES['dwAgent' + id.slice(-1).toUpperCase()], { cardId: id, key: id });
    });
    sc.boss = null; sc.bossRef = KNIGHT;

    // ---------- 幕与议程 ----------
    function buildActs(atVersion) {
        var v = VERSIONS[atVersion] || VERSIONS.I;
        var name = '兔奔（版本' + (atVersion === 'I' ? '一' : atVersion === 'II' ? '二' : '三') + '）';
        var text = atVersion === 'I'
            ? '敌方阶段“敌人攻击”步骤中，除标准攻击外，每个已重整的敌人还要攻击其所在地点的每个钥匙节点（如同与该节点交战）；这些攻击造成的恐惧改为伤害。目标：守住钥匙，撑到议程走完（议程会指示推进时机）。'
            : atVersion === 'II'
                ? '目标：若暗红骑士被击败，或有调查员控制法罗斯之光，推进。'
                : '目标：若深红斗篷的恶兽被击败，或有调查员控制法罗斯之光，推进。';
        var act = { stage: 1, cardId: v.act, name: name, label: '第1幕 · ' + name, clues: 0, autoAdvance: false, text: text };
        if (atVersion !== 'I') act.action = { label: '推进第1幕（目标达成时）', use: function(st) { return H.advanceAct(st); } };
        return [act];
    }
    function buildAgenda(atVersion) {
        var v = VERSIONS[atVersion] || VERSIONS.I;
        var name = '酝酿灾祸（版本' + (atVersion === 'I' ? '一' : atVersion === 'II' ? '二' : '三') + '）';
        if (atVersion === 'I') {
            return [{
                stage: 1, doom: v.doom, cardId: v.agenda, terminal: true, name: name, label: '议程1 · ' + name,
                text: '每个敌人失去猎手并获得巡逻（最近的带钥匙节点地点）；场上没有其它钥匙节点时，暗红骑士视为钥匙节点。检查毁灭阈值时，其它卡上的毁灭标记从总毁灭中扣除而不是增加。目标：守住骑士！若暗红骑士被击败，推进本议程。'
            }];
        }
        var site = atVersion === 'II' ? '证券交易所' : '地下陵墓';
        return [{
            stage: 1, doom: v.doom, cardId: v.agenda, terminal: true, name: name, label: '议程1 · ' + name,
            text: '场上没有其它钥匙节点时，' + site + '视为钥匙节点。达到 ' + v.doom + ' 毁灭推进：每位调查员选择承受 1 点直接伤害与 1 点肉体创伤并把议程翻回、放置 10 个毁灭标记，或全体撤退。'
        }];
    }
    sc.act = buildActs('I');
    sc.agenda = buildAgenda('I');
    sc._actSpec = [buildActs('I')[0], buildActs('II')[0], buildActs('III')[0]];
    sc._agendaSpec = [buildAgenda('I')[0], buildAgenda('II')[0], buildAgenda('III')[0]];

    // ---------- 混沌袋 ----------
    sc.tokenRules = {
        skull: function(st, inv) {
            var here = inv && locusHereAt(st, inv.location);
            var base = here ? 3 : 1;
            return -(base + (hard(st) ? 1 : 0));
        },
        cultist: function(st) { return hard(st) ? -5 : -3; },
        tablet: function(st) { return -2; },
        elder_thing: function(st) { return hard(st) ? -3 : -2; }
    };
    function locusHereAt(st, lid) {
        if (locusAt(st, lid)) return true;
        var k = keyLight(st);
        if (k && k.location === lid) return true;
        return (st.keys || []).some(function(x) { return x && x.key !== LIGHT && x.location === lid; });
    }
    sc.tokenText = function(st, token) {
        if (token === 'skull') return '骷髅：-1（本地有钥匙节点则 -3；困难再 -1）';
        if (token === 'cultist') return '教徒：-3（困难 -5），失败受 1 伤 1 恐或放置 1 毁灭';
        if (token === 'tablet') return '石板：-2，攻击巡逻敌人后解除交战并结算巡逻（困难还反击）';
        if (token === 'elder' || token === 'elder_thing') return '旧日支配者：-2（困难 -3），失败每差 1 点失去 1 资源（最多 3）';
        return '';
    };

    // ---------- 剧情资产 ----------
    function spawnLocus(st, lid, extra) {
        var v = ver(st);
        var e = H.spawnEnemy(st, v.locus, lid);
        if (!e) return null;
        e.isLocus = true;
        e.name = '钥匙节点';
        e.fight = 4; e.evade = 4;
        e.health = v.hp; e.maxHealth = v.hp;
        e.damage = 0; e.horror = 0;
        e.aloof = true; e.victory = v.locus === LOCUS_A ? 1 : 0;
        e.locusCard = v.locus;
        e.text = v.locus === LOCUS_A ? '可当作 4 战斗/3 生命的敌人攻击；被击败时进入胜利区。' : '可当作 4 战斗/6 生命的敌人攻击；被击败时移出游戏。';
        if (extra) Object.assign(e, extra);
        e.location = lid;
        return e;
    }
    function lightAsset(st) {
        return (st.storyAssets || []).filter(function(a) { return a && a.key === 'dwLight'; })[0] || null;
    }
    function ensureLight(st) {
        st.storyAssets = st.storyAssets || [];
        var sa = lightAsset(st);
        if (!sa) {
            sa = { key: 'dwLight', cardId: LIGHT, name: '法罗斯之光', location: null, controller: null, resources: 0, side: 'stable', type: 'story' };
            st.storyAssets.push(sa);
        }
        var k = keyLight(st);
        if (k) { sa.side = k.side; sa.location = k.location || sa.location; }
        return sa;
    }
    function placeLight(st, lid) {
        var k = keyLight(st);
        var sa = ensureLight(st);
        if (k) { k.location = lid; k.enemyId = null; k.holder = null; k.side = k.side || 'stable'; }
        sa.location = lid; sa.controller = null;
    }
    function attachLight(st, enemy) {
        var k = keyLight(st);
        var sa = ensureLight(st);
        if (k) { k.enemyId = enemy.id; k.location = enemy.location; k.holder = null; k.side = k.side || 'stable'; }
        sa.location = enemy.location; sa.controller = null;
        enemy.lightKey = true;
    }
    function detachLight(st, enemy) {
        var k = keyLight(st);
        var sa = ensureLight(st);
        if (k && (k.enemyId === enemy.id || (!k.enemyId && k.location === enemy.location))) {
            k.enemyId = null; k.location = enemy.location;
            sa.location = enemy.location;
        }
        enemy.lightKey = false;
    }
    function takeControl(st, inv) {
        var k = keyLight(st);
        if (!k) return;
        k.holder = inv.id; k.enemyId = null; k.location = null;
        var sa = ensureLight(st);
        sa.controller = inv.id; sa.location = null;
        log(st, inv.name + ' 控制了法罗斯之光（' + (k.side === 'stable' ? '稳定面' : '动荡面') + '）。');
        checkLightObjective(st);
    }
    function giveLightTo(st, invId) {
        var k = keyLight(st);
        if (!k) return;
        var p = pget(st, invId);
        k.holder = invId; k.enemyId = null; k.location = null;
        var sa = ensureLight(st);
        sa.controller = invId; sa.location = null;
        log(st, (p ? p.name : '调查员') + ' 取得法罗斯之光。');
        checkLightObjective(st);
    }
    function discardLight(st) {
        var k = keyLight(st);
        var sa = ensureLight(st);
        if (k) { k.holder = null; k.enemyId = null; k.location = null; k.side = 'stable'; }
        sa.controller = null; sa.location = null;
    }

    // ---------- 版本初始化 ----------
    sc.setup = [
        { op: 'log', text: '09635：时间 ≥ 20 进入版本三；时间 < 20 时按战役日志“接受/拒绝”分别进入版本一/版本二。' },
        { op: 'log', text: '在场 7 个地点：5 个固定地点 + 该版本证券交易所与地下陵墓；其余 4 张地点移出游戏。' },
        { op: 'log', text: '钥匙节点 4 个，放在 4 个节点所在地（温莎宫酒店、维多利亚学院、考尼什滨路、扎内特广场）；版本一每个节点各 1 个毁灭。' }
    ];
    sc.hooks = sc.hooks || {};
    sc.hooks.setup = function(st) {
        if (!flags(st).dwVersion) flags(st).dwVersion = determineVersion(st);
        var v = ver(st);
        flags(st).dwLocusLocations = SITES.slice();
        sc.act = buildActs(flags(st).dwVersion);
        sc.agenda = buildAgenda(flags(st).dwVersion);
        st.act = { stage: 1, clues: 0, cardId: sc.act[0].cardId, name: sc.act[0].name, label: sc.act[0].label, text: sc.act[0].text };
        st.agenda = { stage: 1, doom: 0, max: v.doom, stages: JSON.parse(JSON.stringify(sc.agenda)), cardId: sc.agenda[0].cardId, label: sc.agenda[0].label, text: sc.agenda[0].text };

        var inPlay = [WIN, VIC, QAI, COR, ZAN, v.bourse, v.cat];
        ALL.forEach(function(id) {
            var l = st.locations[id];
            if (!l) return;
            l.inPlay = inPlay.indexOf(id) >= 0;
            l.revealed = l.inPlay;
            l.clues = l.inPlay ? (Number(sc.locations[id].clues) || 0) : 0;
            l.doom = 0;
            l.noEnter = false;
            l.links = [];
            l.clues0 = l.clues;
        });
        wireLinks(st);
        // 版本 III：地下陵墓起始未揭示（09651 背面：6+ 毁灭才揭示）。
        if (flags(st).dwVersion === 'III') {
            st.locations[v.cat].revealed = false;
        }
        living(st).forEach(function(p) { p.location = QAI; });
        st.start = QAI;

        flags(st).dwShadows = flags(st).dwShadows || [];
        // 法罗斯之光
        st.keys = st.keys || [];
        st.keys = st.keys.filter(function(k) { return k.key !== LIGHT; });
        st.keys.push({ key: LIGHT, cardId: LIGHT, name: '法罗斯之光', side: 'stable', holder: null, location: null, enemyId: null });

        // 版本 I：暗红骑士作为“被守护对象”在场（不是敌人），法罗斯之光在他的证券交易所。
        if (flags(st).dwVersion === 'I') {
            var hp = 4 * countP(st);
            flags(st).dwKnightGuard = { cardId: '09654b', name: '暗红骑士（守护对象）', location: v.bourse, health: hp, maxHealth: hp, doom: 0 };
            placeLight(st, v.bourse);
        }
        // 版本 II：暗红骑士作为敌人，法罗斯之光附属他。
        if (flags(st).dwVersion === 'II') {
            var kn = H.spawnEnemy(st, KNIGHT, v.bourse);
            if (kn) { kn.location = v.bourse; attachLight(st, kn); }
        }
        // 版本 III：法罗斯之光在地下陵墓。
        if (flags(st).dwVersion === 'III') placeLight(st, v.cat);

        // 钥匙节点：4 个，落在 4 个节点所在地；版本一每个节点 1 个毁灭。
        SITES.forEach(function(sid) {
            var lc = spawnLocus(st, sid);
            if (lc && v.locusDoom) lc.doom = v.locusDoom;
        });
        applyLocusBlocks(st);

        if (flags(st).dwVersion === 'I') {
            var beastA = H.spawnEnemy(st, BEAST_A, v.cat);
            if (beastA) { beastA.patrolTarget = function(s, e) { return locusLocations(s); }; }
            applyAgendaOne(st);
        }
        if (flags(st).dwVersion === 'III') {
            var beastB = H.spawnEnemy(st, BEAST_B, v.cat);
            if (beastB) {
                beastB.location = v.cat;
                beastB.patrolTarget = function(s, e) { return locusLocations(s); };
                attachLight(st, beastB);
            }
        }
        st.agenda.doom = 0;
        // 遭遇牌库按版本重建（引擎在建库之后才调用 setup）。
        var pool = sc.encounterPoolFor(st);
        var deck = [];
        pool.forEach(function(c) { for (var i = 0; i < (Number(c.quantity) || 1); i++) deck.push(c); });
        st.encounter = { deck: shuffle(deck), discard: [] };
        var spec = sc.encounterSpec[flags(st).dwVersion];
        log(st, '遭遇牌库：官方 ' + spec.total + ' 张（' + spec.sets.join(' + ') + '），已完整接入 ' + deck.length + ' 张。');
        flags(st).dwSetupDone = true;
        log(st, '09635 版本 ' + flags(st).dwVersion + '：' + loc(st, v.bourse).name + ' + ' + loc(st, v.cat).name + '，4 个钥匙节点，起点奎贝堡。');
    };

    // 官方封锁：v.I 地下陵墓、v.II 证券交易所在“不是唯一钥匙节点”时禁止调查员进入；
    // v.III 地下陵墓始终禁止进入；v.I 证券交易所只禁止敌人进入（不设 noEnter）。
    function applyLocusBlocks(st) {
        var v = ver(st);
        var n = loci(st).length;
        var b = loc(st, v.bourse), c = loc(st, v.cat);
        if (!b || !c) return;
        if (flags(st).dwVersion === 'II') {
            b.noEnter = n > 0;
            b.revealed = n === 0;
        }
        if (flags(st).dwVersion === 'I') {
            c.noEnter = n > 0;
            c.revealed = true;
        }
        if (flags(st).dwVersion === 'III') {
            c.noEnter = !c.revealed;
        }
        if (flags(st).dwVersion === 'II' && n === 0 && !b.revealed) revealBourse(st);
    }

    function applyAgendaOne(st) {
        (st.enemies || []).forEach(function(e) {
            if (!e || e.health <= 0 || e.isLocus) return;
            e.hunter = false;
            e.patrol = true;
            e.patrolTarget = function(s, en) { return locusLocations(s); };
        });
    }

    // ---------- 钩子 ----------
    sc.hooks.actAdvanced = function(st, p) {
        // 单幕结构：推进即结束。用 override 让引擎停在结局而不是报“已推进过”。
        st.actAdvanceOverride = { ok: true, state: st };
        if (flags(st).dwVersion === 'II') { H.endGame(st, 'R2', (sc.resolutions.R2 || {}).text); return; }
        if (flags(st).dwVersion === 'III') {
            var sirry = flags(st).dwSide === 'sirry';
            H.endGame(st, sirry ? 'R6' : 'R5', ((sirry ? sc.resolutions.R6 : sc.resolutions.R5) || {}).text);
            return;
        }
        // 版本一 09639 背面：恶兽与在场钥匙节点进胜利区 → R1。
        (st.enemies || []).forEach(function(e) {
            if (e && (e.key === BEAST_A || e.isLocus)) { e.victoryDisplay = true; }
        });
        H.endGame(st, 'R1', (sc.resolutions.R1 || {}).text);
    };
    sc.hooks.agendaDoomGuard = function(st) {
        var v = ver(st);
        if (flags(st).dwVersion === 'I') {
            var eff = (Number(st.agenda.doom) || 0) - allDoomOnCards(st);
            if (eff >= Number(st.agenda.max)) {
                log(st, '议程有效毁灭 ' + eff + '（议程 ' + st.agenda.doom + ' − 其它卡 ' + allDoomOnCards(st) + '）达到 ' + st.agenda.max + '，推进议程。');
                advanceAgendaOne(st);
            } else {
                log(st, '其它卡上的毁灭标记压制了议程：有效毁灭 ' + eff + '/' + st.agenda.max + '。');
            }
            return;
        }
        if ((Number(st.agenda.doom) || 0) >= Number(st.agenda.max)) H.advanceAgenda(st);
    };
    // 版本一议程只有一阶段：骑士被击败 → R3；否则按背面推进幕 → R1。
    function advanceAgendaOne(st) {
        if (flags(st).dwKnightDefeated) {
            log(st, '暗红骑士被击败：议程推进，直接进入 R3。');
            H.endGame(st, 'R3', (sc.resolutions.R3 || {}).text);
            return;
        }
        log(st, '议程走到尽头：按 09636 背面推进幕，幕背面把恶兽与在场钥匙节点加入胜利区，结算 R1。');
        (st.enemies || []).forEach(function(e) {
            if (e && (e.key === BEAST_A || e.isLocus)) { e.victoryDisplay = true; }
        });
        H.endGame(st, 'R1', (sc.resolutions.R1 || {}).text);
    }
    sc.advanceAgendaOne = function(st) { return advanceAgendaOne(st); };
    sc.hooks.agendaAdvanced = function(st, p) {
        if (!p) return;
        if (flags(st).dwVersion === 'I') {
            if (!p.terminal && !p.loop) return;   // 单阶段议程的推进由 advanceAgendaOne 处理
            advanceAgendaOne(st);
            return;
        }
        if (!p.terminal) return;
        // 版本 II/III 背面：承受 1 直接伤害 + 1 肉体创伤并翻回放 10 毁灭，或全体撤退。
        H.queueChoice(st, {
            id: 'dwAgendaBack', kind: 'custom', inv: (living(st)[0] || {}).id || null,
            title: '议程背面',
            text: '选择：每位调查员承受 1 点直接伤害与 1 点肉体创伤，把议程翻回并放置 10 个毁灭标记；或全体撤退。',
            options: [{ key: 'endure', label: '承受创伤并继续' }, { key: 'resign', label: '全体撤退' }],
            data: { kind: 'dwAgendaBack' }
        });
    };
    sc.hooks.customChoice = null;
    sc.hooks.enemyDefeated = function(st, p) {
        var e = p && p.enemy;
        if (!e) return;
        if (e.isLocus) {
            log(st, '钥匙节点被摧毁：' + (e.locusCard === LOCUS_A ? '进入胜利区。' : '移出游戏（不进胜利区）。'));
            if (e.locusCard !== LOCUS_A) {
                st.gameRemoved = st.gameRemoved || [];
                st.gameRemoved.push({ cardId: LOCUS_B, name: '钥匙节点' });
            }
            checkLocusObjectives(st);
            return;
        }
        if (e.key === KNIGHT) {
            flags(st).dwKnightDefeated = true;
            detachLight(st, e);
            var k = keyLight(st);
            var holder = living(st)[0];
            if (holder && k && !k.holder) giveLightTo(st, holder.id);
            log(st, '暗红骑士被击败：幕目标达成，进入 R2。');
            H.endGame(st, 'R2', (sc.resolutions.R2 || {}).text);
            return;
        }
        if (e.key === BEAST_B) {
            flags(st).dwBeastDefeated = true;
            var light = keyLight(st);
            if (light && light.enemyId === e.id) {
                var any = living(st)[0];
                if (any) giveLightTo(st, any.id);
            }
            log(st, '深红斗篷的恶兽被击败：幕目标达成。');
            var sirry = flags(st).dwSide === 'sirry';
            H.endGame(st, sirry ? 'R6' : 'R5', ((sirry ? sc.resolutions.R6 : sc.resolutions.R5) || {}).text);
            return;
        }
        if (e.key === AGITATOR) {
            if (keyLight(st) && keyLight(st).enemyId === e.id) {
                var p2 = living(st)[0];
                if (p2) giveLightTo(st, p2.id);
            }
        }
    };
    sc.hooks.enemyWouldBeDefeated = function(st, p) {
        var e = p && p.enemy;
        if (!e || e.key !== BEAST_A) return;
        p.prevented = true;
        var v = ver(st);
        e.health = Math.max(1, Number(e.maxHealth) || Number(e.health) || 1);
        e.exhausted = true;
        e.engaged = false;
        e.engagedWith = [];
        e.location = v.cat;
        log(st, '深红斗篷的恶兽将败：治愈全部伤害、横置并移到' + loc(st, v.cat).name + '，不交战。');
    };
    sc.hooks.enemySpawned = function(st, p) {
        var e = p && p.enemy;
        if (!e) return;
        var v = ver(st);
        if (e.key === AGITATOR) {
            var near = nearestLocus(st, e.location || QAI);
            if (near && e.location !== near) { e.location = near; }
        }
        if (e.isLocus) return;
        if (flags(st).dwVersion === 'I') {
            e.hunter = false; e.patrol = true;
            if (!e.patrolTarget) e.patrolTarget = function(s, en) { return locusLocations(s); };
        }
        // 敌人不能进入证券交易所（版本 I；若会在此生成，改为在相邻地点生成）
        if (flags(st).dwVersion === 'I' && e.location === v.bourse && loci(st).length) {
            var exit = (loc(st, v.bourse).links || [])[0];
            if (exit) e.location = exit;
        }
        // 同志会特工：进入阴影（隐匿 2），放置 1 个毁灭标记。揭露回场时不重复隐匿。
        if (['dwAgentA', 'dwAgentB', 'dwAgentC'].indexOf(e.key) >= 0 && flags(st).dwRevealing !== e.key) {
            concealAgent(st, e, 2);
        }
        // 共享组：祭司/密会巫师进入 play 后的强制效果。
        var TS = window.ArkhamTSKSets;
        if (TS) {
            var def = (TS.enemyDefs || {})[e.key] || {};
            if (def.tskDoomOnEnter) {
                e.doom = (Number(e.doom) || 0) + Number(def.tskDoomOnEnter);
                log(st, e.name + ' 进入 play：放置 ' + def.tskDoomOnEnter + ' 个毁灭标记。');
            }
            // 隐匿敌人（同志会打手/刺客）：进入阴影，按隐匿值放迷你卡。揭露回场时不重复隐匿。
            if (def.concealed && !e.concealed && flags(st).dwRevealing !== e.key) {
                e.concealed = Number(def.concealed) || 1;
                concealAgent(st, e, e.concealed);
            }
        }
    };
    sc.hooks.mythosPhaseEnd = function(st) {
        var TS = window.ArkhamTSKSets;
        if (!TS) return;
        (st.enemies || []).forEach(function(e) {
            var def = (TS.enemyDefs || {})[e.key] || {};
            if (e.health > 0 && def.tskDoomOnMythosEnd) {
                e.doom = (Number(e.doom) || 0) + Number(def.tskDoomOnMythosEnd);
                log(st, '神话阶段结束：' + e.name + ' 放置 ' + def.tskDoomOnMythosEnd + ' 个毁灭标记。');
            }
        });
    };
    sc.hooks.turnStart = function(st, p) {
        // 引擎通过 runScenarioHook 传 { inv } 载荷；直接手调时也可能传玩家对象。
        var inv = (p && p.inv) || p || st.inv;
        if (!inv) return;
        var comp = (inv.threats || []).filter(function(t) { return t && t.cardId === '09745'; })[0];
        if (!comp) return;
        // 每回合重新掷一次；上一回合的强迫限制不能残留到本回合。
        comp.tskForced = false;
        var tok = null;
        if (H.revealChaosTokens) { var arr = H.revealChaosTokens(st, 1, Math.random) || []; tok = arr[0]; }
        var sym = String(tok && (tok.symbol || tok.icon || tok.key) || tok || '');
        if (/skull|cultist|tablet|elder|骷髅|教徒|石板|旧日/i.test(sym)) {
            comp.tskForced = true;
            log(st, '强迫：揭示 ' + (sym || '符号标记') + '，本回合第一个行动必须是弃掉强迫（2 行动）。');
        } else if (tok) {
            log(st, '强迫：揭示 ' + sym + '，本回合不受限制。');
        }
    };
    // 09745 强迫 / 09746 扭曲的推理：把限制交给引擎门控，真正阻止不合法的行动。
    sc.actionGate = function(st, inv, action) {
        var TS = window.ArkhamTSKSets;
        if (!TS || typeof TS.actionGate !== 'function') return null;
        return TS.actionGate(st, inv, action);
    };
    function warpedWillTest(st, inv) {
        var dis = (inv.threats || []).filter(function(t) { return t && t.cardId === '09746'; })[0];
        if (!dis) return;
        H.runTestThen(st, 'will', 3, Math.random, { inv: inv }, function(ok) {
            if (!ok) { log(st, '扭曲的推理：意志(3)失败，本卡留在威胁区。'); return; }
            inv.threats = (inv.threats || []).filter(function(t) { return t !== dis; });
            log(st, '扭曲的推理：意志(3)成功，弃掉本卡。');
        });
    }
    sc.hooks.playerTurnEnd = function(st, p) {
        var inv = (p && p.inv) || p || st.inv;
        if (!inv) return;
        var TS = window.ArkhamTSKSets;
        // 扭曲现实：多张候选时打开选择，选完再继续做扭曲的推理的意志检定。
        if (TS && TS.resolveWarpedReality && TS.resolveWarpedReality(st, inv) === 'choice') {
            flags(st).dwTurnEndPending = inv.id;
            return;
        }
        warpedWillTest(st, inv);
    };
    sc.hooks.enemyWouldMove = function(st, req) {
        if (!req || !req.enemy) return;
        var e = req.enemy;
        var v = ver(st);
        if (e.key === BEAST_B && e.location === v.cat && req.to !== v.cat) {
            req.blocked = true;
            log(st, '深红斗篷的恶兽不能离开' + loc(st, v.cat).name + '。');
            return;
        }
        if (e.isLocus) { req.blocked = true; return; }
        // 版本 I：敌人不能进入证券交易所（除非暗红骑士是唯一钥匙节点；此版本骑士是守护对象，以其在场计）。
        if (flags(st).dwVersion === 'I' && req.to === v.bourse) {
            var allowed = !loci(st).length && !!knightGuard(st);
            if (!allowed) {
                req.blocked = true;
                log(st, e.name + ' 不能进入' + loc(st, v.bourse).name + '（钥匙节点仍在别处）。');
            }
        }
    };
    sc.hooks.enterLocation = function(st, p) {
        var l = p && p.location, inv = p && p.inv;
        if (!l || !inv) return;
        // 未揭示地点不能进入（noEnter 已由引擎处理）
        if (l.id === QAI && flags(st).dwQaiFail) {
            // 进入时清空上一轮标记
            flags(st).dwQaiFail = false;
        }
    };
    sc.hooks.investigate = function(st, p) {
        var l = p && p.location, inv = p && p.inv;
        if (!l || !inv) return;
        if (l.id === QAI && p.success) {
            flags(st).dwQaiRound = st.round;
            log(st, '奎贝堡：本回合在奎贝堡的其它检定难度 +2。');
        }
        if (l.id === COR && p.success) {
            flags(st).dwCornicheRound = st.round;
            log(st, '考尼什滨路：本回合在本地其它检定难度 +2。');
        }
    };
    sc.hooks.roundEnd = function(st) {
        Object.keys(st.locations || {}).forEach(function(id) {
            var l = st.locations[id];
            if (l) l.investigateNoClues = false;
        });
        flags(st).dwCornicheRound = 0;
        flags(st).dwQaiFail = false;
        // 版本 II 证券交易所 / 版本 I 地下陵墓：钥匙节点全毁后才可进入。
        applyLocusBlocks(st);
        // 版本 III：议程 6+ 毁灭揭示地下陵墓。
        if (flags(st).dwVersion === 'III' && !loc(st, ver(st).cat).revealed) {
            if ((Number(st.agenda.doom) || 0) >= 6) revealCatacombs(st);
        }
    };
    function revealBourse(st) {
        var v = ver(st);
        var l = loc(st, v.bourse);
        if (!l) return;
        l.revealed = true; l.noEnter = false;
        l.clues = Number(l.clues0) || 0;
        log(st, loc(st, v.bourse).name + ' 揭示：所有钥匙节点被摧毁。');
        if (l.clues) l.clues = Number(sc.locations[v.bourse].clues) || 0;
    }
    function revealCatacombs(st) {
        var v = ver(st);
        var l = loc(st, v.cat);
        if (!l) return;
        l.revealed = true; l.noEnter = false;
        l.clues = Number(sc.locations[v.cat].clues) || 0;
        log(st, loc(st, v.cat).name + ' 揭示：议程上已有 6 个或更多毁灭标记。');
    }
    sc.hooks.testFlowFinished = function(st, p) {
        var inv = p && p.inv;
        var lt = st.lastTest || {};
        var tok = p && (p.token || lt.token);
        if (!inv) return;
        var ok = !!(p && (p.success != null ? p.success : lt.success));
        var margin = Number(lt.by || 0);
        if (tok === 'cultist' && (!ok || hard(st))) {
            H.queueChoice(st, {
                id: 'dwCultist', kind: 'custom', inv: inv.id, invName: inv.name,
                title: '教徒标记', text: '选择：承受 1 点伤害与 1 点恐惧，或在最近的钥匙节点/节点所在地放置 1 个毁灭标记。',
                options: [{ key: 'damage', label: '承受 1 伤害 1 恐惧' }, { key: 'doom', label: '放置 1 个毁灭标记' }],
                data: { kind: 'dwCultistChoice' }
            });
        }
        if (tok === 'elder_thing' && !ok) {
            var lost = Math.min(hard(st) ? 99 : 3, Math.max(1, margin));
            inv.resources = Math.max(0, (Number(inv.resources) || 0) - lost);
            log(st, '旧日支配者：' + inv.name + ' 失去 ' + lost + ' 资源。');
        }
        if (tok === 'tablet') {
            var enemy = (st.enemies || []).filter(function(e) { return e.id === st.lastTestEnemyId; })[0];
            if (enemy && enemy.patrol) {
                if (hard(st) && !ok) { H.openAttackWindow(st, inv, enemy); }
                enemy.engaged = false;
                enemy.engagedWith = [];
                var tgt = enemy.patrolTarget ? (enemy.patrolTarget(st, enemy) || [])[0] : null;
                if (tgt && enemy.location !== tgt) {
                    var step = null;
                    var l0 = loc(st, enemy.location);
                    if (l0 && (l0.links || []).indexOf(tgt) >= 0) step = tgt;
                    else step = (l0 && (l0.links || []).filter(function(id) { return loc(st, id) && loc(st, id).inPlay !== false; })[0]) || null;
                    if (step) { enemy.location = step; }
                }
                log(st, '石板：攻击后解除交战并结算巡逻。');
            }
        }
        // 恶兽 B：在你于其地点检定失败后，若其已重整，变换其附属钥匙。
        var b = alive(st, BEAST_B)[0];
        if (b && inv.location === b.location && !ok && b.exhausted === false) {
            var light = keyLight(st);
            if (light && light.enemyId === b.id) shiftLight(st, '恶兽在你的失败中变换钥匙');
        }
    };
    sc.hooks.choiceResolved = function(st, p) {
        if (!p) return;
        var key = String(p.choice || '');
        var data = p.data || {};
        var TS0 = window.ArkhamTSKSets;
        if (TS0 && typeof TS0.handleChoice === 'function' && TS0.handleChoice(st, p)) {
            if (flags(st).dwTurnEndPending && String(flags(st).dwTurnEndPending) === String(p.inv)) {
                flags(st).dwTurnEndPending = null;
                var who = pget(st, p.inv);
                if (who) warpedWillTest(st, who);
            }
            return;
        }
        if (p.id === 'dwCultist' || data.kind === 'dwCultistChoice') {
            var inv = pget(st, p.inv);
            if (!inv) return;
            if (key === 'doom') {
                var target = nearestLocus(st, inv.location) || inv.location;
                var l = loc(st, target);
                if (l) { l.doom = (Number(l.doom) || 0) + 1; log(st, '教徒：在' + l.name + '放置 1 个毁灭标记。'); }
                else H.addDoom(st, 1);
            } else {
                H.takeDamage(st, inv, 1, { direct: true });
                H.takeHorror(st, inv, 1, { direct: true });
                log(st, '教徒：' + inv.name + ' 承受 1 伤害 1 恐惧。');
            }
            return;
        }
        if (p.id === 'dwAgendaBack' || data.kind === 'dwAgendaBack') {
            if (key === 'resign') {
                living(st).forEach(function(x) { x.resigned = true; });
                H.endGame(st, 'resign', '调查员们从亚历山大撤退。');
                return;
            }
            living(st).forEach(function(x) {
                H.takeDamage(st, x, 1, { direct: true });
                x.physicalTrauma = (Number(x.physicalTrauma) || 0) + 1;
            });
            st.agenda.doom = 10;
            st.agenda.stage = 1;
            log(st, '议程翻回：每位调查员承受 1 点直接伤害与 1 点肉体创伤，议程放置 10 个毁灭标记。');
        }
    };

    // ---------- 钥匙能力 ----------
    sc.equipmentAbilities = sc.equipmentAbilities || [];
    sc.keyAbilitiesFor = function(st, k, inv) {
        var out = [];
        if (!k || k.key !== LIGHT) return out;
        var atBoss = false;
        if (k.holder && inv && String(k.holder) === String(inv.id)) atBoss = true;
        if (k.enemyId) {
            var e = (st.enemies || []).filter(function(x) { return x.id === k.enemyId; })[0];
            if (e && inv && e.location === inv.location) atBoss = true;
        }
        if (k.location && inv && k.location === inv.location) atBoss = true;
        if (!atBoss) return out;
        if (k.holder == null && !k.enemyId) {
            out.push({ label: '取得法罗斯之光', cost: 0, use: function(s, i) { takeControl(s, i); return { text: i.name + ' 取得法罗斯之光。' }; } });
        }
        if (k.side === 'stable') {
            out.push({
                label: '稳定面：本回合打出一张牌费用 -3，并翻到动荡面', cost: 0,
                can: function(s) { return flags(s).dwLightDiscount ? '本回合已经启动过。' : null; },
                use: function(s) {
                    flags(s).dwLightDiscount = s.round;
                    setLightSide(s, 'unstable');
                    log(s, '法罗斯之光稳定面：本回合打出一张牌费用 -3。');
                    return { text: '本回合打出一张牌费用 -3，法罗斯之光翻到动荡面。' };
                }
            });
        } else {
            out.push({
                label: '动荡面：全体随机弃 2 张手牌并翻回稳定面', cost: 0,
                use: function(s) {
                    living(s).forEach(function(p) {
                        for (var i = 0; i < 2; i++) {
                            var hand = (p.hand || []);
                            if (!hand.length) break;
                            var idx = Math.floor(Math.random() * hand.length);
                            var cid = hand.splice(idx, 1)[0];
                            p.discard = p.discard || []; p.discard.push(cid);
                            log(s, p.name + ' 随机弃掉 ' + cardName(cid) + '。');
                        }
                    });
                    setLightSide(s, 'stable');
                    log(s, '法罗斯之光翻回稳定面。');
                    return { text: '全体随机弃 2 张手牌，法罗斯之光翻回稳定面。' };
                }
            });
        }
        return out;
    };

    // ---------- 地点能力 ----------
    sc.locationAbilitiesFor = function(st, l, inv) {
        var out = [];
        if (!l || l.inPlay === false) return out;
        var v = ver(st);
        var ver3 = flags(st).dwVersion;
        // 09729 赤色束缚：任意地点的调查员都可触发——翻面一把自己控制的稳定钥匙，然后弃掉本卡。
        var bound = (st.attachments || []).filter(function(a) { return a && a.cardId === '09729'; });
        if (bound.length && inv) {
            out.push({
                label: '赤色束缚：翻面一把你控制的稳定钥匙，弃掉本卡', cost: 1,
                can: function(s, i) {
                    var k = (s.keys || []).filter(function(x) { return x && String(x.holder) === String(i.id) && x.side === 'stable'; })[0];
                    if (!k) return '你没有稳定面的钥匙。';
                    return null;
                },
                use: function(s, i) {
                    var k = (s.keys || []).filter(function(x) { return x && String(x.holder) === String(i.id) && x.side === 'stable'; })[0];
                    if (!k) return { ok: false, msg: '你没有稳定面的钥匙。' };
                    k.side = 'unstable';
                    var tgt = bound[0];
                    s.attachments = (s.attachments || []).filter(function(a) { return a !== tgt; });
                    var e = (s.enemies || []).filter(function(x) { return String(x.id) === String(tgt.targetId); })[0];
                    if (e && e.boundInRed) e.boundInRed = Math.max(0, Number(e.boundInRed) - 1);
                    log(s, i.name + ' 触发赤色束缚：钥匙翻到动荡面，弃掉赤色束缚。');
                    return { text: '钥匙翻面，赤色束缚被弃掉。' };
                }
            });
        }
        var locus = locusAt(st, l.id);
        // 09743 扭曲现实：[action][action] 弃掉本卡（卡面明文两行动）。
        var warped = (st.attachments || []).filter(function(a) {
            return a && a.cardId === '09743' && String(a.targetId) === String(l.id);
        });
        if (warped.length && inv) {
            out.push({
                label: '扭曲现实：花费 2 个行动弃掉本卡', cost: 2,
                can: function(s, i) { return (Number(i && i.actions) || 0) >= 2 ? null : '行动点不够（需要 2 点）。'; },
                use: function(s, i) {
                    s.attachments = (s.attachments || []).filter(function(a) { return a.cardId !== '09743' || String(a.targetId) !== String(l.id); });
                    log(s, i.name + ' 花费 2 个行动弃掉扭曲现实。');
                    return { text: '扭曲现实被弃掉。' };
                }
            });
        }
        if (locus) {
            out.push({
                label: '攻击钥匙节点（4 战斗）', cost: 1,
                use: function(s, i) {
                    var e = locusAt(s, l.id);
                    if (!e) return { ok: false, msg: '这里没有钥匙节点。' };
                    H.runTestThen(s, 'combat', 4, Math.random, { inv: i, enemyId: e.id }, function(ok) {
                        if (!ok) { log(s, '攻击钥匙节点失败。'); return; }
                        var dmg = 1;
                        (i.assets || []).forEach(function(a) { if (cardOf(a.cardId || a.id).damage) dmg += Number(cardOf(a.cardId || a.id).damage) || 0; });
                        e.health = Number(e.health) - dmg;
                        log(s, i.name + ' 对钥匙节点造成 ' + dmg + ' 点伤害（剩余 ' + Math.max(0, e.health) + '）。');
                        if (e.health <= 0) H.defeatEnemy(s, e);
                    });
                    return { text: '你攻击钥匙节点。' };
                }
            });
            // 09653a：花费 1 条线索，对钥匙节点造成 2 点伤害。
            if (locus.locusCard === LOCUS_A) {
                out.push({
                    label: '花费 1 条线索：对钥匙节点造成 2 点伤害', cost: 1,
                    can: function(s, i) { return ((i && i.clues) || 0) >= 1 ? null : '需要 1 条线索。'; },
                    use: function(s, i) {
                        var e = locusAt(s, l.id);
                        if (!e) return { ok: false, msg: '这里没有钥匙节点。' };
                        i.clues = Math.max(0, (Number(i.clues) || 0) - 1);
                        e.health = Math.max(0, Number(e.health) - 2);
                        log(s, i.name + ' 花费 1 条线索，对钥匙节点造成 2 点伤害（剩余 ' + e.health + '）。');
                        if (e.health <= 0) H.defeatEnemy(s, e);
                        return { text: '钥匙节点受到 2 点伤害。' };
                    }
                });
            }
            // 09653b：花费 1 条线索，意志(2) 治疗 1 点，每超 1 点多治 1 点。
            if (locus.locusCard === LOCUS_B) {
                out.push({
                    label: '花费 1 条线索：意志(2) 治疗钥匙节点', cost: 1,
                    can: function(s, i) { return ((i && i.clues) || 0) >= 1 ? null : '需要 1 条线索。'; },
                    use: function(s, i) {
                        i.clues = Math.max(0, (Number(i.clues) || 0) - 1);
                        H.runTestThen(s, 'will', 2, Math.random, { inv: i }, function(ok, margin) {
                            var e = locusAt(s, l.id);
                            if (!e) return;
                            var n = ok ? (1 + Math.max(0, Number(margin) || 0)) : 0;
                            if (!n) { log(s, '意志(2)失败：没有治疗。'); return; }
                            e.health = Math.min(Number(e.maxHealth) || 6, Number(e.health) + n);
                            log(s, i.name + ' 治疗钥匙节点 ' + n + ' 点（' + e.health + '/' + (e.maxHealth || 6) + '）。');
                        });
                        return { text: '你进行意志(2)检定。' };
                    }
                });
            }
        }
        // 09642（版本一）：团队花费 1 条线索，移除任意地点或你控制的资产上的 1 个毁灭标记。
        if (ver3 === 'I' && l.id === v.bourse) {
            out.push({
                label: '团队花费 1 条线索：移除 1 个毁灭标记', cost: 0,
                can: function(s) { return groupClues(s) >= 1 ? null : '线索不足（需要 1 条）。'; },
                use: function(s, i) {
                    spendGroupClues(s, 1);
                    var g = knightGuard(s);
                    if (g && Number(g.doom) > 0) { g.doom -= 1; log(s, '移除暗红骑士上的 1 个毁灭标记。'); return { text: '移除 1 个毁灭标记。' }; }
                    var target = null;
                    Object.keys(s.locations || {}).forEach(function(id) {
                        var x = s.locations[id];
                        if (!target && x && x.inPlay !== false && Number(x.doom) > 0) target = x;
                    });
                    if (target) { target.doom -= 1; log(s, '移除' + target.name + '上的 1 个毁灭标记。'); }
                    else log(s, '没有可移除的毁灭标记。');
                    return { text: '团队花费 1 条线索。' };
                }
            });
        }
        // 09643（版本二）/09650（版本一）：意志或敏捷(4)，成功则团队花费 1 条线索/人，给法罗斯之光放 1 资源。
        if ((ver3 === 'II' && l.id === v.bourse) || (ver3 === 'I' && l.id === v.cat)) {
            out.push({
                label: '意志/敏捷(4)：团队花费 1 条线索/人，给法罗斯之光放 1 资源', cost: 1,
                can: function(s) { return groupClues(s) >= countP(s) ? null : '线索不足（需要 ' + countP(s) + ' 条）。'; },
                use: function(s, i) {
                    H.runTestThen(s, 'will', 4, Math.random, { inv: i }, function(ok) {
                        if (!ok) { log(s, '检定失败：无法给法罗斯之光放资源。'); return; }
                        spendGroupClues(s, countP(s));
                        var sa = ensureLight(s);
                        sa.resources = Math.min(3, (Number(sa.resources) || 0) + 1);
                        log(s, '法罗斯之光获得 1 个资源（' + sa.resources + '/3）。');
                        if (sa.resources >= 3) {
                            var p = living(s).filter(function(x) { return x.location === l.id; })[0] || i;
                            if (p) takeControl(s, p);
                        }
                    });
                    return { text: '你进行意志或敏捷(4)检定。' };
                }
            });
        }
        // 09644（版本三）：调查，成功改为获得 4 资源；可降 2 难度，则改得 2 资源。
        if (ver3 === 'III' && l.id === v.bourse) {
            out.push({
                label: '调查：成功改为获得 4 资源（可降 2 难度改得 2）', cost: 1,
                can: function(s) { return flags(s).dwBourseRound === s.round ? '本回合已经使用过。' : null; },
                use: function(s, i) {
                    flags(s).dwBourseRound = s.round;
                    var easy = !!flags(s).dwEasyTest;
                    var diff = easy ? Math.max(0, (Number(l.shroud) || 4) - 2) : (Number(l.shroud) || 4);
                    var gain = easy ? 2 : 4;
                    H.runTestThen(s, 'int', diff, Math.random, { inv: i }, function(ok) {
                        if (!ok) { log(s, '调查失败：没有获得资源。'); return; }
                        i.resources = (Number(i.resources) || 0) + gain;
                        log(s, i.name + ' 在商贸中心获得 ' + gain + ' 资源（替代发现线索）。');
                    });
                    return { text: '你调查商贸中心。' };
                }
            });
        }
        // 09652（版本二）：调查，成功改为抽 3 张；可降 2 难度改抽 2 张。
        if (ver3 === 'II' && l.id === v.cat) {
            out.push({
                label: '调查：成功改为抽 3 张（可降 2 难度改抽 2）', cost: 1,
                can: function(s) { return flags(s).dwCatRound === s.round ? '本回合已经使用过。' : null; },
                use: function(s, i) {
                    flags(s).dwCatRound = s.round;
                    var easy = !!flags(s).dwEasyTest;
                    var diff = easy ? Math.max(0, (Number(l.shroud) || 5) - 2) : (Number(l.shroud) || 5);
                    var n = easy ? 2 : 3;
                    H.runTestThen(s, 'int', diff, Math.random, { inv: i }, function(ok) {
                        if (!ok) { log(s, '调查失败：没有抽牌。'); return; }
                        H.drawCards(s, i, n);
                        log(s, i.name + ' 从古代坟墓抽 ' + n + ' 张牌（替代发现线索）。');
                    });
                    return { text: '你调查古代坟墓。' };
                }
            });
        }
        // 09651（版本三）：意志(6)，成功自动闪避恶兽（无论位置）。团队每局一次。
        if (ver3 === 'III' && l.id === v.cat && l.revealed) {
            out.push({
                label: '意志(6)：自动闪避深红斗篷的恶兽（每局一次）', cost: 1,
                can: function(s) { return flags(s).dwCatEvadeUsed ? '本局已经使用过。' : null; },
                use: function(s, i) {
                    H.runTestThen(s, 'will', 6, Math.random, { inv: i }, function(ok) {
                        if (!ok) { log(s, '意志(6)失败：恶兽没有被闪避。'); return; }
                        flags(s).dwCatEvadeUsed = true;
                        var b = alive(s, BEAST_B)[0];
                        if (b) { b.exhausted = true; log(s, '恶兽被自动闪避并横置（无论它在何处）。'); }
                        else log(s, '场上没有恶兽可闪避。');
                    });
                    return { text: '你进行意志(6)检定。' };
                }
            });
        }
        if (l.id === VIC) {
            out.push({
                label: '维多利亚学院：查看牌库顶 2 张抽 1（每轮一次）', cost: 0,
                can: function(s) { return flags(s).dwVicRound === s.round ? '本回合已经使用过。' : null; },
                use: function(s, i) {
                    flags(s).dwVicRound = s.round;
                    var deck = i.deck || [];
                    var two = deck.splice(0, 2);
                    if (two.length) { (i.hand = i.hand || []).push(two[0]); }
                    if (two.length > 1) { deck.push(two[1]); }
                    log(s, i.name + ' 查看牌库顶 2 张，抽 1 张，另 1 张洗回。');
                    return { text: '抽 1 张，另 1 张洗回。' };
                }
            });
        }
        if (l.id === ZAN) {
            out.push({
                label: '扎内特广场：本次战斗花费 1 行动，敌人不再 +2 战斗', cost: 1,
                use: function(s) {
                    flags(s).dwZanRound = s.round;
                    log(s, '扎内特广场：本轮战斗已支付 1 行动，敌人不再 +2 战斗。');
                    return { text: '本回合在扎内特广场战斗不再 +2。' };
                }
            });
        }
        // 法罗斯之光相关：所在地点可取回
        var light = keyLight(st);
        if (light && !light.holder && !light.enemyId && light.location === l.id) {
            out.push({ label: '取得法罗斯之光', cost: 0, use: function(s, i) { takeControl(s, i); return { text: i.name + ' 取得法罗斯之光。' }; } });
        }
        return out;
    };
    function groupClues(st) {
        return (st.players || []).reduce(function(n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    sc.locationAbilityFor = function(st, l, inv) {
        var list = sc.locationAbilitiesFor(st, l, inv);
        return (list && list[0]) || null;
    };
    function spendGroupClues(st, n) {
        var left = n;
        (st.players || []).forEach(function(p) {
            if (left <= 0) return;
            var take = Math.min(left, Number(p.clues) || 0);
            p.clues -= take; left -= take;
        });
    }
    function checkLocusObjectives(st) {
        applyLocusBlocks(st);
    }
    function checkLightObjective(st) {
        var k = keyLight(st);
        if (!k || !k.holder) return;
        if (flags(st).dwVersion === 'II') {
            log(st, '控制法罗斯之光：幕目标达成（R2）。');
            H.endGame(st, 'R2', (sc.resolutions.R2 || {}).text);
        }
        if (flags(st).dwVersion === 'III') {
            var sirry = flags(st).dwSide === 'sirry';
            log(st, '控制法罗斯之光：按战役日志进入 ' + (sirry ? 'R6' : 'R5') + '。');
            H.endGame(st, sirry ? 'R6' : 'R5', ((sirry ? sc.resolutions.R6 : sc.resolutions.R5) || {}).text);
        }
    }

    // ---------- 遭遇 ----------
    // 《Dogs of War》本组 6 张（节点脉冲 ×2、猩红野兽 ×2、同志会煽动者 ×2），三版都在池中。
    // 其余为 TSK 共享组，统一由 js/games/arkham-tsk-encounter-sets.js 提供：
    //   Scarlet Sorcery 4 / Spatial Anomaly 8 / Spreading Corruption 6 / Dark Cult 6 / Cleanup Crew 6。
    var DOW = [
        { key: '09658', cardId: '09658', name: '节点脉冲', traits: '诡计. 巫术', effect: 'dwPulse', quantity: 2 },
        { key: '09656', cardId: '09656', name: '猩红野兽', traits: '怪物. 生物', enemy: BEAST, quantity: 2 },
        { key: '09657', cardId: '09657', name: '同志会煽动者', traits: '人形. 同志会', enemy: AGITATOR, quantity: 2 }
    ];
    function shared(name) {
        var TS = window.ArkhamTSKSets;
        return TS ? TS.pool([name]) : [];
    }
    function cleanupFor(version) {
        var TS = window.ArkhamTSKSets;
        if (!TS) return [];
        if (version === 'III') return TS.pool(['cleanup_crew']);
        // 版本二：2 打手 + 1 刺客 + 2 迅速撤退，共 5 张。
        var all = TS.pool(['cleanup_crew']);
        var out = [];
        var assassinTaken = false;
        all.forEach(function (c) {
            if (String(c.key).indexOf('09728') === 0) { out.push(c); return; }
            if (String(c.key).indexOf('09727') === 0) {
                if (!assassinTaken) { out.push(c); assassinTaken = true; }
                return;
            }
            out.push(c);
        });
        return out;
    }
    sc.encounterPoolFor = function(st) {
        var v = flags(st).dwVersion;
        var pool = DOW.concat(shared('scarlet_sorcery'), shared('spatial_anomaly'), shared('spreading_corruption'));
        if (v === 'I') pool = pool.concat(shared('dark_cult'));
        if (v === 'II') pool = pool.concat(cleanupFor('II'));
        if (v === 'III') pool = pool.concat(cleanupFor('III'), shared('dark_cult'));
        return pool;
    };
    sc.encounters = DOW;
    sc.encounterSpec = {
        I: { total: 30, mine: 30, sets: ['Dogs of War 6', 'Scarlet Sorcery 4', 'Spatial Anomaly 8', 'Spreading Corruption 6', 'Dark Cult 6'] },
        II: { total: 29, mine: 29, sets: ['Dogs of War 6', 'Cleanup Crew 5', 'Scarlet Sorcery 4', 'Spatial Anomaly 8', 'Spreading Corruption 6'] },
        III: { total: 36, mine: 36, sets: ['Dogs of War 6', 'Cleanup Crew 6', 'Scarlet Sorcery 4', 'Spatial Anomaly 8', 'Spreading Corruption 6', 'Dark Cult 6'] }
    };
    E.registerEncounterEffect('dwPulse', function(st, card, rng, inv) {
        if (!inv) return { ok: true };
        var target = nearestLocus(st, inv.location);
        var l = target ? loc(st, target) : loc(st, inv.location);
        if (!l) return { ok: true };
        l.doom = (Number(l.doom) || 0) + 0;
        st.attachments = st.attachments || [];
        st.attachments.push({ id: 'dwPulse' + (++flags(st).dwPulseSeq), name: '节点脉冲', targetType: 'location', targetId: l.id, cardId: '09658' });
        log(st, '节点脉冲附属到' + l.name + '。');
        living(st).filter(function(p) { return p.location === l.id; }).forEach(function(p) {
            H.takeDamage(st, p, 1, { direct: true });
            H.takeHorror(st, p, 1, { direct: true });
        });
        if (!locusHereAt(st, l.id)) {
            st.attachments = st.attachments.filter(function(a) { return a.id !== ('dwPulse' + flags(st).dwPulseSeq); });
            log(st, l.name + '没有钥匙节点，节点脉冲被弃掉。');
        }
        return { ok: true };
    });
    // 09728 迅速撤退改由共享组模块统一实现（arkham-tsk-encounter-sets.js 的 tskSwiftRetreat）。


    // ---------- 隐匿特工 ----------
    function shadows(st) { return flags(st).dwShadows || (flags(st).dwShadows = []); }
    function minis(st) { return flags(st).dwMinis || (flags(st).dwMinis = []); }
    function concealAgent(st, e, count) {
        var lid = e.location || QAI;
        var s = { key: 'dwShadow' + ((Number(flags(st).dwShadowSeq) || 0) + 1), enemyKey: e.key, name: e.name, loc: lid, doom: 1 };
        flags(st).dwShadowSeq = Number(flags(st).dwShadowSeq) || 0;
        flags(st).dwShadowSeq += 1;
        shadows(st).push(s);
        st.enemies = (st.enemies || []).filter(function(x) { return x.id !== e.id; });
        // 官方 Concealed X：在该地点放 X 张迷你卡，其中 1 张是真正的敌人，其余 X-1 张是诱饵；
        // 顺序洗乱，界面与日志都不暴露哪张是真的，揭露到诱饵只弃掉诱饵。
        var n = Math.max(1, Number(count) || 1);
        var cards = [];
        for (var i = 0; i < n; i++) {
            flags(st).dwMiniSeq = (Number(flags(st).dwMiniSeq) || 0) + 1;
            cards.push({
                uid: 'dwMini' + flags(st).dwMiniSeq,
                cardId: e.key, name: '隐匿迷你卡', loc: lid, revealed: false,
                decoy: i > 0, groupId: s.key, shadowKey: i === 0 ? s.key : null, doom: 1, agent: true
            });
        }
        var rnd = (typeof st.rng === 'function' && st.rng) || Math.random;
        for (var j = cards.length - 1; j > 0; j--) {
            var k = Math.floor(Math.abs(Number(rnd())) * (j + 1)) % (j + 1);
            var tmp = cards[j]; cards[j] = cards[k]; cards[k] = tmp;
        }
        cards.forEach(function(c) { minis(st).push(c); });
        log(st, e.name + ' 进入阴影（隐匿 ' + n + '），在' + (loc(st, lid) ? loc(st, lid).name : lid) + '放置 ' + n + ' 张迷你卡并放 1 个毁灭标记。');
    }
    sc.minisAt = function(st, lid) { return minis(st).filter(function(m) { return String(m.loc) === String(lid); }); };
    // 官方规则：敌人暴露后若阴影中已没有其他敌人，其余隐匿迷你卡全部移出游戏。
    function clearMinisIfNoShadow(st) {
        if (shadows(st).length) return false;
        var left = minis(st).length;
        flags(st).dwMinis = [];
        if (left) log(st, '阴影中已无敌人，其余 ' + left + ' 张隐匿迷你卡移出游戏。');
        return true;
    }
    sc.exposeConcealedMini = function(st, inv, lid, uid) {
        var list = sc.minisAt(st, lid).filter(function(x) { return !x.revealed; });
        var m = uid ? list.filter(function(x) { return String(x.uid) === String(uid); })[0] : null;
        if (!m) m = list[Math.floor(Math.random() * list.length)] || list[0];
        if (!m || !inv || inv.location !== lid) return false;
        if (m.decoy || !m.shadowKey) {
            flags(st).dwMinis = minis(st).filter(function(x) { return x !== m; });
            log(st, '揭露的只是一张诱饵迷你卡，弃掉它；真正的敌人仍在别处。');
            clearMinisIfNoShadow(st);
            return true;
        }
        var sh = shadows(st).filter(function(s) { return s.key === m.shadowKey; })[0] || {};
        flags(st).dwMinis = minis(st).filter(function(x) { return x.groupId !== m.groupId; });
        flags(st).dwShadows = shadows(st).filter(function(s) { return s.key !== m.shadowKey; });
        var TS = window.ArkhamTSKSets;
        var def = (TS && TS.enemyDefs && TS.enemyDefs[sh.enemyKey]) || (E.ENEMIES || {})[sh.enemyKey] || {};
        if (def.concealed) {
            // 同志会打手/刺客：揭露后回到场上并与你交战。
            flags(st).dwRevealing = sh.enemyKey;
            var e = H.spawnEnemy ? H.spawnEnemy(st, sh.enemyKey, lid) : null;
            flags(st).dwRevealing = null;
            if (e) {
                e.engaged = true; e.engagedWith = inv.id;
                log(st, '揭露' + e.name + '：它回到' + (loc(st, lid) ? loc(st, lid).name : lid) + '并与' + inv.name + '交战。');
            }
            // 09726a/b 强制：揭露的不是"同志会打手"时，仍在阴影中的打手攻击你。
            // 卡面原文：After you expose an enemy in the shadows not named Coterie Enforcer …
            var revealedIsEnforcer = String((TS.enemyDefs || {})[sh.enemyKey] && (TS.enemyDefs || {})[sh.enemyKey].card || '').indexOf('09726') === 0;
            if (!revealedIsEnforcer) {
                (shadows(st) || []).forEach(function(x) {
                    var d2 = (TS.enemyDefs || {})[x.enemyKey] || {};
                    if (d2.card && String(d2.card).indexOf('09726') === 0) {
                        log(st, '同志会打手在阴影中：对' + inv.name + '发动攻击。');
                        if (H.takeDamage) H.takeDamage(st, inv, Number(d2.damage) || 0);
                        if (H.takeHorror) H.takeHorror(st, inv, Number(d2.horror) || 0);
                    }
                });
            }
            clearMinisIfNoShadow(st);
            return true;
        }
        log(st, '揭露同志会特工：按卡面弃掉它。');
        clearMinisIfNoShadow(st);
        return true;
    };
    sc.concealedMiniOptionsAt = function(st, lid) {
        var list = sc.minisAt(st, lid).filter(function(m) { return !m.revealed; });
        return list.map(function(m, i) {
            return { uid: m.uid, label: '揭露第 ' + (i + 1) + ' 张隐匿迷你卡' };
        });
    };

    // ---------- 难度/费用/敌人修正 ----------
    sc.cardCostModifier = function(st, inv, card, at) {
        var extra = 0;
        // 09645 温莎宫酒店：本地有钥匙节点 → 道具/盟友 +1；无钥匙节点 → -1。
        if (at === WIN || (inv && inv.location === WIN)) {
            var db = cardOf(card && (card.id || card.cardId)) || {};
            var traits = String((card && card.traits) || db.traits || '');
            if (/道具|Item|盟友|Ally/i.test(traits)) extra += locusHereAt(st, WIN) ? 1 : -1;
        }
        if (flags(st).dwLightDiscount === st.round && inv) {
            var k = keyLight(st);
            if (k && k.holder && String(k.holder) === String(inv.id)) {
                extra -= 3;
                flags(st).dwLightDiscount = 0;
                setLightSide(st, 'unstable');
                log(st, '法罗斯之光：本次打出费用 -3，翻到动荡面。');
            }
        }
        return extra;
    };
    sc.testDifficultyModifier = function(st, inv, statKey, info) {
        var d = 0;
        if (flags(st).dwCornicheRound === st.round && inv && inv.location === COR) d += 2;
        if (flags(st).dwQaiRound === st.round && inv && inv.location === QAI) d += 2;
        return d;
    };
    sc.enemyBonus = function(st, e, key) {
        if (!e) return 0;
        if (key === 'enemyFightBonus' || key === 'enemyEvadeBonus') {
            if (e.key === BEAST && e.location && locusHereAt(st, e.location)) {
                return key === 'enemyFightBonus' ? 2 : -2;
            }
            if (e.key === AGITATOR) return 0;
        }
        if (key === 'enemyFightBonus' && e.location === ZAN) {
            var p = (st.players || []).filter(function(x) { return x.location === ZAN; })[0];
            if (flags(st).dwZanRound !== st.round) return 2;
        }
        var TS = window.ArkhamTSKSets;
        if (TS && TS.enemyBonus) return TS.enemyBonus(st, e, key);
        return 0;
    };
    sc.enemyFightBonus = function(st, e) { return sc.enemyBonus(st, e, 'enemyFightBonus'); };
    sc.enemyEvadeBonus = function(st, e) { return sc.enemyBonus(st, e, 'enemyEvadeBonus'); };

    // 煽动者：重整时本地调查员不能攻击其它名称的敌人。
    sc.damageBlocked = function(st, inv, e) {
        if (!e) return null;
        var ag = (st.enemies || []).filter(function(x) { return x.key === AGITATOR && x.health > 0 && x.location === inv.location && !x.exhausted; })[0];
        if (ag && e.id !== ag.id) return '同志会煽动者重整中：本地调查员不能攻击其它名称的敌人。';
        return null;
    };
    // 版本一：暗红骑士＝被守护对象（09654b），不是可攻击的敌人。
    // 场上没有其它钥匙节点时，按 09636 视为钥匙节点，会被敌人攻击。
    function damageKnightGuard(st, n, why) {
        var g = knightGuard(st);
        if (!g || g.health <= 0) return;
        var d = Math.max(0, Number(n) || 0);
        g.health = Math.max(0, Number(g.health) - d);
        log(st, '暗红骑士（守护对象）受到 ' + d + ' 点伤害（' + why + '），剩余 ' + g.health + '/' + g.maxHealth + '。');
        if (g.health <= 0) {
            flags(st).dwKnightDefeated = true;
            log(st, '暗红骑士被击败：推进议程（R3）。');
            H.advanceAgenda(st);
        }
    }
    sc.knightGuard = function(st) { return knightGuard(st); };
    sc.hooks.enemyPhaseStart = function(st) {
        flags(st).dwReadySnapshot = (st.enemies || []).filter(function(e) {
            return e && e.health > 0 && !e.isLocus && !e.exhausted && !e.bystander;
        }).map(function(e) { return e.id; });
    };
    // 09639：敌方阶段“敌人攻击”步骤，已重整的敌人额外攻击其所在地点的每个钥匙节点，恐惧改为伤害。
    sc.hooks.enemyPhaseEnd = function(st) {
        // 09727a/b 强制：敌人阶段结束时，若它在阴影中，
        // 它攻击"所在地点有 1 张或以上隐匿迷你卡"的每名调查员。
        var TS1 = window.ArkhamTSKSets;
        (shadows(st) || []).filter(function(x) {
            var d = (TS1 && TS1.enemyDefs || {})[x.enemyKey] || {};
            return String(d.card || '').indexOf('09727') === 0;
        }).forEach(function(x) {
            var d = (TS1.enemyDefs || {})[x.enemyKey] || {};
            var lit = {};
            minis(st).forEach(function(m) { lit[String(m.loc)] = true; });
            living(st).filter(function(p) { return lit[String(p.location)]; }).forEach(function(p) {
                if (H.takeDamage) H.takeDamage(st, p, Number(d.damage) || 0);
                if (H.takeHorror) H.takeHorror(st, p, Number(d.horror) || 0);
                log(st, '同志会刺客仍在阴影中：攻击位于有隐匿迷你卡地点的' + p.name + '。');
            });
        });
        if (flags(st).dwVersion !== 'I') return;
        var ids = flags(st).dwReadySnapshot || [];
        flags(st).dwReadySnapshot = [];
        ids.forEach(function(id) {
            if (st.phase === 'ended') return;
            var e = (st.enemies || []).filter(function(x) { return x.id === id; })[0];
            if (!e || e.health <= 0) return;
            var dmg = (Number(e.damage) || 0) + (Number(e.horror) || 0);
            if (dmg <= 0) return;
            loci(st).filter(function(l) { return l.location === e.location; }).forEach(function(l) {
                l.health = Math.max(0, Number(l.health) - dmg);
                log(st, e.name + ' 攻击' + loc(st, l.location).name + '的钥匙节点（恐惧转为伤害），节点剩余 ' + l.health + '。');
                if (l.health <= 0) H.defeatEnemy(st, l);
            });
            if (!loci(st).length) {
                var g = knightGuard(st);
                if (g && g.location === e.location && g.health > 0) damageKnightGuard(st, dmg, '被' + e.name + '攻击');
            }
        });
    };

    // ---------- 结局 ----------
    sc.resolutions = {
        R1: { title: 'R1', text: '你们守住了钥匙节点，撑过 12 个毁灭标记。恶兽与在场的钥匙节点被扫入胜利区；法罗斯之光仍在亚历山大。' },
        R2: { title: 'R2', text: '你们击败暗红骑士或夺下法罗斯之光，同志会在证券交易所的据点被拔除。' },
        R3: { title: 'R3', text: '暗红骑士带着法罗斯之光离开，你们没能阻止他。' },
        R5: { title: 'R5', text: '你们与骑士做了交易：法罗斯之光被交出，换来同志会的短暂庇护。' },
        R6: { title: 'R6', text: '你们协助西里，击退深红斗篷的恶兽；法罗斯之光留在了你们手中。' }
    };
    sc.fidelity = 'manual';
    sc.how = '手工化 1:1：版本按时间/接受拒绝判定、每版 7 地点与 4 个钥匙节点、版本一骑士为被守护对象、09639 敌人攻击节点、官方地点能力、遭遇池按版本 30/29/36（DoW 6 + TSK 五个共享组）；法罗斯之光双面与稳定面 -3 费用。';
    sc.start = QAI;

    // 共享遭遇组适配：钥匙翻面、最近目标、隐匿结算交给本剧本实现。
    // 按剧本 id 注册，避免与同时加载的其它 TSK 剧本互相覆盖。
    if (window.ArkhamTSKSets) {
        window.ArkhamTSKSets.adapters = window.ArkhamTSKSets.adapters || {};
        window.ArkhamTSKSets.adapters['oa_09635'] = {
            shiftKey: function(st, key) {
                if (!key) return false;
                if (key.key === LIGHT) {
                    setLightSide(st, key.side === 'unstable' ? 'stable' : 'unstable');
                    return true;
                }
                key.side = key.side === 'unstable' ? 'stable' : 'unstable';
                log(st, '钥匙翻面到' + (key.side === 'unstable' ? '动荡' : '稳定') + '面。');
                return true;
            },
            nearest: function(st, from, list) {
                if (!from || !list || !list.length) return null;
                return list.slice().sort(function(a, b) {
                    return routeDist(st, from, a.location) - routeDist(st, from, b.location);
                })[0];
            },
            resolveConcealed: function(st, e, inv) {
                if (!e || !e.concealed) return false;
                concealAgent(st, e, Number(e.concealed) || 1);
                return true;
            }
        };
    }

    // ---------- 状态 ----------
    sc.canAdvanceAct = function(st) {
        if (Number(st.act && st.act.stage) !== 1) return null;
        var ver = flags(st).dwVersion;
        if (ver === 'I') return '版本一的幕不在玩家主动推进：议程走完时按其背面推进。';
        if (ver === 'II') {
            if (flags(st).dwKnightDefeated) return null;
            var k = keyLight(st);
            if (k && k.holder) return null;
            return '目标未达成：需击败暗红骑士，或由调查员控制法罗斯之光。';
        }
        if (flags(st).dwBeastDefeated) return null;
        var k3 = keyLight(st);
        if (k3 && k3.holder) return null;
        return '目标未达成：需击败深红斗篷的恶兽，或由调查员控制法罗斯之光。';
    };
    sc.statusFor = function(st) {
        var lines = [];
        var v = ver(st);
        lines.push('版本 ' + (flags(st).dwVersion || 'I') + ' · 钥匙节点 ' + loci(st).length + ' · 毁灭 ' + (Number(st.agenda && st.agenda.doom) || 0) + '/' + v.doom);
        var k = keyLight(st);
        if (k) lines.push('法罗斯之光：' + (k.side === 'stable' ? '稳定' : '动荡') + (k.holder ? (' · ' + (pget(st, k.holder) || {}).name) : (k.enemyId ? ' · 附属敌人' : ' · ' + ((loc(st, k.location) || {}).name || '地上'))));
        return lines;
    };

    // 让测试可以从外部拿到当前版本表
    sc.versions = VERSIONS;
})();
