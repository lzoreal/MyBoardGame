/* 猩红钥匙《死亡酷暑 / Dead Heat》09520 手工实现。
   依据：官方 Campaign Guide File #11-B（第8–31页）、09520–09544 卡面。
   关键机制：马拉喀什五地点与废弃替换、平民与拯救/杀害、苋两面、拉辛、
   末绽之花钥匙、饥荒/围困遭遇、R1–R5 与时间记录。 */
(function() {
    'use strict';
    var E = window.ArkhamEngine;
    if (!E || !E.SCENARIOS || !E.ENEMIES) return;
    var SC = E.SCENARIOS;
    var H = E.helpers || {};
    var sc = SC.oa_09520;
    if (!sc) return;
    sc.hooks = {};

    function P(x) {
        return 'oa_09520_' + x;
    }
    var STATION = P('09526'),
        SQUARE = P('09527'),
        TOMBS = P('09528'),
        TANNERY = P('09529'),
        GARDEN = P('09530');
    var ASTATION = P('09531'),
        ASQUARE = P('09532'),
        ATOMBS = P('09533'),
        ATANNERY = P('09534'),
        AGARDEN = P('09535');
    var ACTIVE = [STATION, SQUARE, TOMBS, TANNERY, GARDEN];
    var ABANDONED = [ASTATION, ASQUARE, ATOMBS, ATANNERY, AGARDEN];
    var SWAP = {};
    SWAP[STATION] = ASTATION; SWAP[ASTATION] = STATION;
    SWAP[SQUARE] = ASQUARE; SWAP[ASQUARE] = SQUARE;
    SWAP[TOMBS] = ATOMBS; SWAP[ATOMBS] = TOMBS;
    SWAP[TANNERY] = ATANNERY; SWAP[ATANNERY] = TANNERY;
    SWAP[GARDEN] = AGARDEN; SWAP[AGARDEN] = GARDEN;

    var AMARANTH = 'oa_e_09520_09537';
    var AMARANTH_B = 'oa_e_09520_09537b';
    var RAZIN = 'oa_e_09520_09538';
    var THRALL = 'oa_e_09520_09539';
    var RAIDER = 'oa_e_09520_09540';
    var KHALID = 'oa_e_09520_09541';
    var FAMINE = 'oa_t_09520_09542';
    var CORNERED = 'oa_t_09520_09543';
    var BLOSSOM = '09544a';

    var ENEMY_NAMES = {};
    ENEMY_NAMES[AMARANTH] = '苋';
    ENEMY_NAMES[AMARANTH_B] = '苋';
    ENEMY_NAMES[RAZIN] = '拉辛·法瑞';
    ENEMY_NAMES[THRALL] = '奴仆';
    ENEMY_NAMES[RAIDER] = '古代劫掠者';
    ENEMY_NAMES[KHALID] = '哈立德·阿萨迪';

    function clone(x) {
        return JSON.parse(JSON.stringify(x || {}));
    }

    function players(st) {
        return (st.players || []).filter(function(p) { return !p.defeated; });
    }

    function alive(st) {
        return players(st).filter(function(p) { return !p.resigned; });
    }

    function countP(st) {
        return Math.max(1, players(st).length);
    }

    function loc(st, id) {
        return (st.locations || {})[id] || null;
    }

    function inPlay(st, id) {
        var l = loc(st, id);
        return !!(l && l.inPlay !== false);
    }

    function log(st, s) {
        if (H.log) H.log(st, s);
    }

    function rnd() {
        return Math.random();
    }

    function shuffleArr(a) {
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    function selFor(st) {
        return (st.inv && !st.inv.defeated) ? st.inv : (alive(st)[0] || players(st)[0] || null);
    }

    function findEnemy(st, key) {
        return (st.enemies || []).filter(function(e) {
            return e && e.health > 0 && String(e.key) === String(key);
        })[0] || null;
    }

    function onKey(st, keyName) {
        return (st.keys || []).filter(function(k) { return k.key === keyName; })[0] || null;
    }

    function getKey(st) {
        return onKey(st, BLOSSOM) || onKey(st, '09544b');
    }

    function hasAmaranth(st) {
        return !!findEnemy(st, AMARANTH) || !!findEnemy(st, AMARANTH_B);
    }

    function hasRazin(st) {
        return !!findEnemy(st, RAZIN);
    }

    function slain(st) {
        return Number(st.flags.dhCivKilled || 0);
    }

    function saved(st) {
        return Number(st.flags.dhCivSaved || 0);
    }

    function hardMode(st) {
        var d = st && st.difficulty;
        return d === 'hard' || d === 'expert';
    }

    function activeLocs(st) {
        return ACTIVE.filter(function(id) { return inPlay(st, id); })
            .concat(ABANDONED.filter(function(id) { return inPlay(st, id); }));
    }

    function otherActive(st, id) {
        return activeLocs(st).filter(function(x) { return x !== id; });
    }

    function randomNoInvestigator(st) {
        var pool = activeLocs(st).filter(function(id) {
            return !players(st).some(function(p) { return !p.resigned && p.location === id; });
        });
        if (!pool.length) pool = activeLocs(st);
        return pool[Math.floor(Math.random() * pool.length)] || GARDEN;
    }

    function randomLocInPlay(st) {
        var pool = activeLocs(st);
        return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    }

    /* 09521 / 09522：每个[[苏生]]与[[食尸鬼]]敌人获得「生成 - 随机地点」。 */
    function isRisenOrGhoul(base) {
        var traits = String((base && base.traits) || '');
        return /苏生|食尸鬼/.test(traits) || /Risen|Ghoul/i.test(traits);
    }

    sc.enemySpawnLocation = function(st, base, locId) {
        if (!isRisenOrGhoul(base)) return null;
        /* 只有从遭遇牌库抽出的敌人才套用「生成 - 随机地点」；
           剧本明确指定地点的生成（王陵、鞣革厂等）保留原地点。 */
        var pending = st.flags && st.flags._dhEncSpawn;
        if (!pending) return null;
        if (base && base.name && String(base.name) !== String(pending)) return null;
        var dest = randomLocInPlay(st);
        if (!dest) return null;
        if (dest !== locId) {
            var l = loc(st, dest);
            log(st, (base && base.name ? base.name : '敌人') + '以「生成 - 随机地点」进入' + (l ? l.name : dest) + '。');
        }
        return dest;
    };

    sc.hooks.encounterDrawn = function(st, ctx) {
        var card = ctx && ctx.card;
        st.flags = st.flags || {};
        st.flags._dhEncSpawn = (card && (card.name || card.key)) || null;
    };

    /* 09522：苏生与食尸鬼敌人额外获得猎手。 */
    function grantHunterToRisen(st, enemy) {
        if (!enemy || !isRisenOrGhoul(enemy)) return;
        if (Number(st.agenda && st.agenda.stage) < 2) return;
        if (enemy.hunter) return;
        enemy.hunter = true;
        log(st, enemy.name + '获得猎手（空荡荡的街道）。');
    }

    /* ====================== 地点图与内容 ====================== */
    function fixLinks(st) {
        if (loc(st, STATION)) loc(st, STATION).links = [SQUARE];
        if (loc(st, SQUARE)) loc(st, SQUARE).links = [STATION, TOMBS];
        if (loc(st, TOMBS)) loc(st, TOMBS).links = [SQUARE, TANNERY];
        if (loc(st, TANNERY)) loc(st, TANNERY).links = [TOMBS, GARDEN];
        if (loc(st, GARDEN)) loc(st, GARDEN).links = [TANNERY];
        if (loc(st, ASTATION)) loc(st, ASTATION).links = [ASQUARE];
        if (loc(st, ASQUARE)) loc(st, ASQUARE).links = [ASTATION, ATOMBS];
        if (loc(st, ATOMBS)) loc(st, ATOMBS).links = [ASQUARE, ATANNERY];
        if (loc(st, ATANNERY)) loc(st, ATANNERY).links = [ATOMBS, AGARDEN];
        if (loc(st, AGARDEN)) loc(st, AGARDEN).links = [ATANNERY];
    }

    function applyLocationRules(st) {
        var i;
        ACTIVE.forEach(function(id) {
            var l = loc(st, id);
            if (!l) return;
            l.inPlay = true;
            l.dhAbandoned = false;
            l.revealed = true;
            l.links = (l.links || []).filter(function(x) { return ACTIVE.indexOf(x) >= 0; });
        });
        ABANDONED.forEach(function(id) {
            var l = loc(st, id);
            if (!l) return;
            l.inPlay = false;
            l.dhAbandoned = true;
        });
        // 起始地点：马拉喀什火车站。
        players(st).forEach(function(p) { p.location = STATION; });
        if (st.inv) st.inv.location = STATION;
        fixLinks(st);
        // 官方地点线索/隐蔽。
        var data = { '09526': [0, 3], '09527': [3, 3], '09528': [3, 1], '09529': [1, 2], '09530': [2, 4], '09531': [0, 2], '09532': [0, 4], '09533': [0, 5], '09534': [0, 3], '09535': [0, 4] };
        Object.keys(data).forEach(function(k) {
            var l = loc(st, P(k));
            if (l) { l.clues = data[k][0]; l.shroud = data[k][1]; }
        });
        // 巴希尔宫花园是仪式地；所有地点内部用统一 id 判读。
        [GARDEN, AGARDEN].forEach(function(id) {
            var l = loc(st, id);
            if (l) l.traits = (l.traits || '') + '. 仪式地';
        });
    }

    function placeCivilians(st) {
        var n = countP(st) + 1;
        ACTIVE.forEach(function(id) {
            var l = loc(st, id);
            if (!l) return;
            l.civilians = n;
            l.dhCivInitial = n;
            l.concealed = id === TOMBS ? n : (Number(l.concealed) || 0);
        });
        st.flags.dhCivKilled = 0;
        st.flags.dhCivSaved = 0;
        st.flags.dhCivTotal = n * ACTIVE.length;
        log(st, '平民入场：每个地点放置 ' + n + ' 个平民（共 ' + (n * ACTIVE.length) + ' 个）。');
    }

    function refreshTombsConceal(st) {
        var l = loc(st, TOMBS);
        if (l && inPlay(st, TOMBS)) l.concealed = (Number(l.civilians) || 0);
        var a = loc(st, ATOMBS);
        if (a && inPlay(st, ATOMBS)) a.concealed = (Number(a.civilians) || 0);
    }

    function ensureSaveCard(st) {
        st.storyAssets = st.storyAssets || [];
        if (!st.storyAssets.some(function(x) { return x.key === '09536'; })) {
            st.storyAssets.push({
                key: '09536',
                name: '拯救平民 / 余波',
                global: true,
                actionLabel: '行动：花费1线索拯救1个平民',
                actionCost: 1
            });
            log(st, '将场景参考卡「拯救平民 / 余波」放置入场。');
        }
    }

    function swapLocation(st, id) {
        var to = SWAP[id];
        var from = loc(st, id), dst = loc(st, to);
        if (!from || !dst || inPlay(st, to)) return false;
        from.inPlay = false;
        from.dhAbandoned = true;
        dst.inPlay = true;
        dst.dhAbandoned = false;
        dst.revealed = true;
        // 线索、附属、调查员、敌人、钥匙全部视为在新地点，不算移动。
        dst.clues = Number(from.clues) || 0;
        dst.concealed = Number(from.concealed) || 0;
        dst.civilians = 0;
        from.clues = 0;
        from.concealed = 0;
        from.civilians = 0;
        players(st).forEach(function(p) { if (p.location === id) p.location = to; });
        (st.enemies || []).forEach(function(e) { if (e.location === id) e.location = to; });
        (st.attachments || []).forEach(function(a) {
            if (a.targetType === 'location' && a.targetId === id) a.targetId = to;
        });
        (st.keys || []).forEach(function(k) { if (k.location === id) k.location = to; });
        fixLinks(st);
        log(st, from.name + ' 的平民已全部被杀，地点翻为废弃面：' + dst.name + '。');
        return true;
    }

    function checkSwap(st, id) {
        var l = loc(st, id);
        if (!l || !inPlay(st, id)) return;
        if (id !== STATION && id !== SQUARE && id !== TOMBS && id !== TANNERY && id !== GARDEN) return;
        if ((Number(l.civilians) || 0) <= 0) swapLocation(st, id);
    }

    function slayCivilian(st, id, n, why) {
        var l = loc(st, id);
        var count = Math.max(1, Number(n) || 1);
        if (!l || !inPlay(st, id) || (Number(l.civilians) || 0) <= 0) {
            // 没有平民的地点：什么都不会发生。
            return 0;
        }
        var killed = 0;
        for (var i = 0; i < count && (Number(l.civilians) || 0) > 0; i++) {
            l.civilians -= 1;
            st.flags.dhCivKilled = slain(st) + 1;
            killed += 1;
        }
        if (killed) {
            log(st, (l.name || id) + '：' + killed + ' 个平民遭到杀害' + (why ? '（' + why + '）' : '') + '。');
            refreshTombsConceal(st);
            checkSwap(st, id);
            checkAct2(st);
        }
        return killed;
    }

    function saveCivilian(st, id) {
        var l = loc(st, id);
        if (!l || !inPlay(st, id) || (Number(l.civilians) || 0) <= 0) return 0;
        l.civilians -= 1;
        st.flags.dhCivSaved = saved(st) + 1;
        log(st, (l.name || id) + '：救下 1 个平民。');
        refreshTombsConceal(st);
        checkSwap(st, id);
        // 巴希尔宫花园：救下平民后反应，治愈1伤害或1恐惧。
        if (id === GARDEN) {
            var p = selFor(st);
            if (p) {
                if ((Number(p.damage) || 0) > 0) E.healInvestigator(st, p, 'damage', 1);
                else E.healInvestigator(st, p, 'horror', 1);
                log(st, '巴希尔宫花园：救下平民后，治愈 ' + p.name + ' 1 点伤害或恐惧。');
            }
        }
        return 1;
    }

    /* ====================== 遭遇牌与牌库 ====================== */
    function encCard(key, extra) {
        var def = {};
        if (key === FAMINE) def = { key: FAMINE, name: '饥荒', effect: 'dhFamine', text: '显现：放到议程牌库旁。你打出每张卡牌的费用+1。轮末弃掉。' };
        else if (key === CORNERED) def = { key: CORNERED, name: '围困！', effect: 'dhCornered', text: '显现：战斗(3)。失败：选择所在地1个平民被杀，或按失败差值受到伤害。' };
        else def = { key: key, name: ENEMY_NAMES[key] || key, text: (E.ENEMIES[key] || {}).text || '' };
        return Object.assign(def, extra || {});
    }

    function rebuildEncounter(st) {
        var deck = [];
        for (var i = 0; i < 4; i++) deck.push(encCard(THRALL));
        for (var j = 0; j < 2; j++) deck.push(encCard(FAMINE));
        for (var k = 0; k < 2; k++) deck.push(encCard(CORNERED));
        st.encounter = st.encounter || {};
        st.encounter.deck = shuffleArr(deck);
        st.encounter.discard = [];
        st.flags.dhSetAside = [AMARANTH, RAZIN, RAIDER, RAIDER, KHALID];
        log(st, '遭遇牌库：奴仆×4、饥荒×2、围困！×2；苋/拉辛/古代劫掠者×2/哈立德放在一边。');
    }

    function addEncounterCards(st, key, n) {
        var k = Math.max(0, Number(n) || 1);
        for (var i = 0; i < k; i++) st.encounter.deck.splice(Math.floor(Math.random() * (st.encounter.deck.length + 1)), 0, encCard(key));
        log(st, '将 ' + k + ' 张「' + (ENEMY_NAMES[key] || key) + '」洗入遭遇牌库。');
    }

    /* ====================== 敌人定义修正 ====================== */
    function tuneEnemies() {
        var e = E.ENEMIES;
        if (e[AMARANTH]) {
            Object.assign(e[AMARANTH], {
                name: '苋', fight: 3, evade: 4, health: 3, healthPerInvestigator: true,
                damage: 1, horror: 2, hunter: true, elite: true, victory: 1,
                traits: '生物. 苋. 精英', defeatHealsFully: true,
                text: '猎手。精英。强制 - 在苋攻击的伤害或恐惧分配到支援时：击败该支援，且苋变换她身上附属的每个钥匙。'
            });
        }
        if (e[AMARANTH_B]) {
            Object.assign(e[AMARANTH_B], {
                name: '苋', fight: 4, evade: 4, health: 6, healthPerInvestigator: true,
                damage: 2, horror: 1, hunter: true, retaliate: true, elite: true, victory: 1,
                traits: '生物. 苋. 精英', text: '猎手。反击。精英。强制 - 在苋攻击时：变换她身上附属的每个钥匙；攻击伤害或恐惧分配到支援时击败该支援。'
            });
        }
        if (e[RAZIN]) {
            Object.assign(e[RAZIN], {
                name: '拉辛·法瑞', fight: 4, evade: 3, health: 4, healthPerInvestigator: true,
                damage: 1, horror: 1, alert: true, hunter: true, retaliate: true, elite: true,
                traits: '人形. 同志会. 精英',
                text: '警戒。猎手。反击。精英。强制 - 在任意钥匙变换后：如果拉辛已横置，将其重整；否则他立即对已交战的调查员进行一次攻击。'
            });
        }
        if (e[THRALL]) {
            Object.assign(e[THRALL], {
                name: '奴仆', fight: 2, evade: 1, health: 2, damage: 1, horror: 1,
                traits: '人形. 苏生', text: '每轮抽取的第一张奴仆获得涌动。快速：尝试躲避奴仆；它本次躲避尝试获得警戒（每回合一次）。'
            });
            e[THRALL].actionAbility = {
                label: '快速：尝试躲避奴仆（本次+1闪避）',
                cost: 0,
                canUse: function(st, inv) {
                    if (!inv || inv.flags.dhThrallEvadeRound === st.round) return false;
                    return true;
                },
                disabledText: '本回合已经对奴仆尝试过快速躲避。',
                custom: function(st, inv, enemy, action, rnd) {
                    inv.flags.dhThrallEvadeRound = st.round;
                    var diff = Math.max(0, (Number(enemy.evade) || 0) + 1);
                    return H.runTestThen(st, 'agility', diff, rnd || Math.random,
                        { inv: inv, evade: true, evadeEnemyId: enemy.id, commit: action && action.commit },
                        function(ok) {
                            if (!ok) {
                                log(st, inv.name + ' 快速躲避奴仆失败（奴仆本次+1闪避）。');
                                return { ok: true, state: st };
                            }
                            enemy.exhausted = true;
                            enemy.engaged = false;
                            enemy.engagedWith = [];
                            log(st, inv.name + ' 快速躲避奴仆成功：奴仆横置且不再交战。');
                            return { ok: true, state: st };
                        });
                }
            };
        }
        if (e[RAIDER]) {
            Object.assign(e[RAIDER], {
                name: '古代劫掠者', fight: 3, evade: 2, health: 3, damage: 1, horror: 1,
                hunter: true, retaliate: true, traits: '人形. 苏生',
                text: '猎手。反击。强制 - 在古代劫掠者攻击你后：你所在地点的1个平民遭到杀害。'
            });
        }
        if (e[KHALID]) {
            Object.assign(e[KHALID], {
                name: '哈立德·阿萨迪', fight: 4, evade: 3, health: 5, damage: 2, horror: 1,
                hunter: true, elite: true, victory: 1, traits: '人形. 同志会. 精英',
                text: '猎手。精英。胜利1。入场后：将所在地的其他非精英敌人与平民尽可能均分地移动到连接地点。'
            });
        }
    }
    tuneEnemies();

    /* ====================== 苋 / 钥匙 / 拉辛 ====================== */
    function attachKeyToEnemy(st, enemy) {
        var key = getKey(st);
        if (!key || !enemy) return;
        key.key = BLOSSOM;
        key.label = '末绽之花';
        key.location = null;
        key.holder = null;
        key.enemyId = enemy.id;
        key.attached = true;
        key.stable = key.stable !== false;
        log(st, '末绽之花附在苋身上。');
    }

    function shiftKey(st, key, byInvestigator) {
        if (!key) return;
        if (key.stable !== false) {
            // Stable（09544a）：所在地每名调查员治愈1伤害和1恐惧；翻到 Unstable。
            var bearerEnemy = (st.enemies || []).filter(function(e) { return String(e.id) === String(key.enemyId); })[0];
            var l = bearerEnemy ? bearerEnemy.location : (key.location || (st.inv && st.inv.location));
            players(st).filter(function(p) { return p.location === l && !p.resigned; }).forEach(function(p) {
                E.healInvestigator(st, p, 'damage', 1);
                E.healInvestigator(st, p, 'horror', 1);
            });
            key.stable = false;
            key.key = '09544b';
            key.label = '末绽之花（不稳定）';
            log(st, '末绽之花变换：治愈所在地每名调查员1伤害和1恐惧，翻到不稳定面。');
        } else {
            // Unstable（09544b）：治愈场上每个敌人1伤害；若由调查员变换则翻回 Stable。
            (st.enemies || []).forEach(function(e) {
                if (e.health > 0 && e.health < e.maxHealth) e.health = Math.min(e.maxHealth, e.health + 1);
            });
            if (byInvestigator) {
                key.stable = true;
                key.key = BLOSSOM;
                key.label = '末绽之花';
                log(st, '末绽之花由调查员变换：治愈场上每个敌人1伤害，翻回稳定面。');
            } else {
                log(st, '末绽之花变换：治愈场上每个敌人1伤害。');
            }
        }
        onAnyKeyShift(st);
    }

    function onAnyKeyShift(st) {
        var razin = findEnemy(st, RAZIN);
        if (!razin) return;
        if (razin.exhausted) {
            razin.exhausted = false;
            log(st, '拉辛·法瑞因钥匙变换而重整。');
        } else {
            var target = (razin.engagedWith || []).map(function(id) {
                return players(st).filter(function(p) { return String(p.id) === String(id); })[0];
            }).filter(Boolean)[0];
            if (target) {
                H.enemyAttackNow(st, razin, target, Number(razin.damage) || 1, Number(razin.horror) || 1);
                log(st, '拉辛·法瑞因钥匙变换立即攻击' + target.name + '。');
            }
        }
    }

    function attachSaveAndKhalid(st) {
        ensureSaveCard(st);
        addEncounterCards(st, KHALID, 1);
        st.flags.dhKhalidAdded = true;
    }

    function spawnAmaranth(st, locId, withKey) {
        var e = H.spawnEnemy(st, AMARANTH, locId || GARDEN);
        if (!e) return null;
        e.boss = true;
        e.elite = true;
        e.health = e.maxHealth;
        if (withKey) attachKeyToEnemy(st, e);
        log(st, '苋在' + ((loc(st, locId) || {}).name || GARDEN) + '生成' + (withKey ? '，身上附着末绽之花' : '') + '。');
        return e;
    }

    function revealAmaranth(st, e) {
        if (!e) return;
        var mean = Number(e.maxHealth) || 3;
        Object.assign(e, {
            key: AMARANTH_B, cardId: '09537b', name: '苋',
            fight: 4, evade: 4, damage: 2, horror: 1,
            healthPerInvestigator: true, hunter: true, retaliate: true,
            elite: true, victory: 1, boss: true, side: 'revealed'
        });
        e.maxHealth = 6 * countP(st);
        e.health = e.maxHealth;
        var dest = randomNoInvestigator(st);
        e.location = dest;
        e.engaged = false;
        e.engagedWith = [];
        e.exhausted = false;
        log(st, '苋将要被击败：翻到「腐化显露」面，保留伤害与附属钥匙，移动到无调查员的随机地点（' + ((loc(st, dest) || {}).name || dest) + '），并回复生命。');
        // 官方：2 张古代劫掠者洗入遭遇牌库。
        addEncounterCards(st, RAIDER, 2);
    }

    function advanceAct2ByAmaranth(st, e) {
        st.flags.dhAct2Fired = true;
        revealAmaranth(st, e);
        if (H.advanceAct) H.advanceAct(st);
        log(st, '第二幕因苋将要被击败而推进。');
    }

    function spawnRazinAndRaiders(st) {
        if (st.flags.dhRazinSpawned) return;
        st.flags.dhRazinSpawned = true;
        var e = H.spawnEnemy(st, RAZIN, GARDEN);
        if (e) {
            e.boss = false;
            e.elite = true;
            e.health = e.maxHealth;
            log(st, '拉辛·法瑞在巴希尔宫花园生成。');
        }
        addEncounterCards(st, RAIDER, 2);
    }

    /* ====================== 幕 / 议程 ====================== */
    sc.act = [{
        cardId: '09523', stage: 1, name: '找到苋', label: '第一幕 · 找到苋',
        clues: 2, cluesPerInvestigator: true, groupClues: true,
        groupAt: [GARDEN, AGARDEN], manualAdvance: true,
        text: '<b>目标</b> - 在回合结束时，位于[[仪式地]]的调查员可以共同花费每名调查员2条线索，以推进。',
        backText: '苋在巴希尔宫花园生成（Lurking Corruption 面朝上），将末绽之花附在她身上。将「拯救平民 / 余波」放置入场，将哈立德洗入遭遇牌库。'
    }, {
        cardId: '09524', stage: 2, name: '生与死的仪式', label: '第二幕 · 生与死的仪式',
        clues: 0, manualAdvance: false,
        autoAdvance: { custom: function(st) { return slain(st) >= 4 * countP(st); } },
        autoAdvanceText: '每名调查员有4个平民被杀时强制推进（在平民被杀后检查）。',
        text: '<b>强制</b> - 在1个平民被杀后：如果本幕开始后已有每名调查员4个平民被杀，推进。\n<b>目标</b> - 如果苋将要被击败，改为推进。',
        backText: '在巴希尔宫花园生成拉辛·法瑞，将2张古代劫掠者洗入遭遇牌库。'
    }, {
        cardId: '09525', stage: 3, name: '虚无的女王', label: '第三幕 · 虚无的女王',
        clues: 0, manualAdvance: false,
        autoAdvance: { custom: function(st) { return !hasAmaranth(st) && !hasRazin(st); } },
        text: '<b>目标</b> - 如果苋与拉辛·法瑞都不在场，推进。',
        backText: '检查剧本日志：如果调查员知道苋的真名→R3；否则→R4。',
        resolutionByFlag: { dhKnowsAmaranthName: 'R3' },
        resolution: 'R4'
    }];

    // 第一幕的推进时机：只能在回合结束时、仪式地有调查员并已满足线索条件。
    sc.canAdvanceAct = function(st, def) {
        if (!st.act || st.act.stage !== 1) return null;
        if (st.flags.dhAct1Ready) return null;
        return '第一幕只能在回合结束时推进：先在仪式地结束一个回合。';
    };

    sc.agenda = [{
        cardId: '09521', stage: 1, name: '咬牙切齿', label: '议程 · 咬牙切齿', doom: 8,
        text: '每个[[苏生]]与[[食尸鬼]]敌人获得「生成 - 随机地点」。',
        backText: '每有每名调查员1个平民被杀：从遭遇牌库/弃牌堆找1个苏生或食尸鬼敌人随机生成；洗回弃牌堆。每名调查员二选一：治愈场上每个精英敌人2伤害，或所在地1个平民被杀。'
    }, {
        cardId: '09522', stage: 2, name: '空荡荡的街道', label: '议程 · 空荡荡的街道', doom: 7, terminal: true,
        text: '[[苏生]]与[[食尸鬼]]敌人获得猎手与「生成 - 随机地点」。',
        backText: '每名调查员受到1点肉体创伤。如果拉辛·法瑞在场→R1；否则→R2。'
    }];

    /* ====================== 结局 ====================== */
    function keyToBearer(st, id) {
        var key = getKey(st);
        if (!key) return;
        key.enemyId = null;
        key.attached = false;
        key.location = null;
        key.holder = id;
        key.bearer = id;
        key.requiresStory = null;
        st.flags.dhBearer = id;
    }

    function timePlus(st, n) {
        st.flags.dhTimeDelta = (Number(st.flags.dhTimeDelta) || 0) + n;
    }

    sc.resolutions = {
        R1: {
            key: 'R1', result: 'win', text: '拉辛·法瑞倒在沙地上，苋的真身终于显现在你们面前。她收回末绽之花，低声说出你们一直追寻的名字。你们在黄昏前重聚。\n记录：恋人重聚。将1时间记入剧本日志。',
            apply: function(st) {
                st.flags.dhResolution = 'R1';
                st.flags.dhKnowsAmaranthName = true;
                st.flags.dhReunion = true;
                st.flags.dhKeyEarned = true;
                var key = getKey(st);
                if (key) { key.holder = '苋'; key.bearer = '苋'; key.enemyId = null; key.attached = false; key.requiresStory = '苋'; }
                timePlus(st, 1);
            }
        },
        R2: {
            key: 'R2', result: 'win', text: '拉辛·法瑞的仪式被你们打断。苋带着末绽之花消失在马拉喀什的暮色里，只留下空荡荡的街道。\n记录：还没见到苋的最后一面。将1时间记入剧本日志。',
            apply: function(st) {
                st.flags.dhResolution = 'R2';
                st.flags.dhKeyEarned = true;
                st.flags.dhMissedAmaranth = true;
                var key = getKey(st);
                if (key) { key.holder = '苋'; key.bearer = '苋'; key.enemyId = null; key.attached = false; key.requiresStory = '苋'; }
                timePlus(st, 1);
            }
        },
        R3: {
            key: 'R3', result: 'win', chooseBearer: true, text: '你们知道了苋的真名，也知道了她为何离开同志会。她把末绽之花交给你们中的一人，独自走向沙漠深处。\n记录：苋已离开同志会。将2时间记入剧本日志。',
            apply: function(st, opts) {
                opts = opts || {};
                st.flags.dhResolution = 'R3';
                st.flags.dhKeyEarned = true;
                st.flags.dhKnowsAmaranthName = true;
                st.flags.dhAmaranthLeft = true;
                keyToBearer(st, opts.bearer || (st.inv && st.inv.id) || null);
                timePlus(st, 2);
            }
        },
        R4: {
            key: 'R4', result: 'win', chooseBearer: true, text: '你们追到仪式现场，却只看见苋留下的最后一朵花。拉辛·法瑞带走了她，也带走了你们最后的机会。\n记录：还没见到苋的最后一面。将1时间记入剧本日志。',
            apply: function(st, opts) {
                opts = opts || {};
                st.flags.dhResolution = 'R4';
                st.flags.dhKeyEarned = true;
                st.flags.dhMissedAmaranth = true;
                keyToBearer(st, opts.bearer || (st.inv && st.inv.id) || null);
                timePlus(st, 1);
            }
        },
        R5: {
            key: 'R5', result: 'win', chooseBearer: true, trauma: { mental: 1 }, xpBonus: 3,
            text: '你们来得太晚。马拉喀什的街道已经空了，苋与末绽之花都不知所踪。你们只能带着满身伤痕离开。\n记录：还没见到苋的最后一面。每名调查员受到1点精神创伤与3点奖励经验。将1时间记入剧本日志。',
            apply: function(st, opts) {
                opts = opts || {};
                st.flags.dhResolution = 'R5';
                st.flags.dhKeyEarned = true;
                st.flags.dhMissedAmaranth = true;
                keyToBearer(st, opts.bearer || (st.inv && st.inv.id) || null);
                timePlus(st, 1);
            }
        }
    };

    sc.campaignFlags = ['dhKeyEarned', 'dhBearer', 'dhKnowsAmaranthName', 'dhResolution',
                        'dhReunion', 'dhMissedAmaranth', 'dhAmaranthLeft', 'dhNoEnding'];
    sc.campaignAfter = function(camp, st) {
        if (!camp) return;
        camp.flags = camp.flags || {};
        camp.scenarioTimes = camp.scenarioTimes || {};
        var delta = Number(st.flags && st.flags.dhTimeDelta) || 0;
        camp.time = (Number(camp.time) || 0) + delta;
        camp.scenarioTimes.oa_09520 = {
            resolution: (st.flags && st.flags.dhResolution) || 'R2',
            time: delta,
            total: Number(camp.time) || 0,
            civiliansSaved: saved(st),
            civiliansKilled: slain(st)
        };
    };

    /* ====================== 时间分支与 Setup ====================== */
    function applyTimeBranch(st) {
        var t = Number(st.flags.dhCampaignTime || st.flags.campaignTime || 0) || 0;
        st.flags.dhStartTime = t;
        if (t >= 25) {
            st.flags.dhFarLate = true;
            st.pendingResolution = {
                id: 'dhFarLate',
                inv: (st.inv && st.inv.id) || (players(st)[0] || {}).id,
                title: '为时已晚',
                text: '剧本日志显示时间已达 25 或更多。你们赶到马拉喀什时，仪式早已结束，苋与末绽之花都已不知所踪。直接进入 R5。',
                data: {},
                options: ['R5']
            };
            log(st, '时间 ' + t + '（≥25）：跳过本剧本，直接进入 R5。');
            return;
        }
        if (t >= 15) {
            st.flags.dhLate = true;
            st.act.stage = 2;
            st.act.clues = 0;
            st.act.group = false;
            st.act.label = '第二幕 · 生与死的仪式';
            st.act.cardId = '09524';
            st.agenda.doom = countP(st);
            spawnAmaranth(st, GARDEN, true);
            attachSaveAndKhalid(st);
            log(st, '时间 ' + t + '（15–24）：跳过第一幕；苋带末绽之花在巴希尔宫花园，哈立德洗入遭遇牌库，议程放置 ' + countP(st) + ' 毁灭。');
        }
    }

    sc.hooks.setup = function(st) {
        st.flags = st.flags || {};
        st.phase = 'investigation';
        tuneEnemies();
        applyLocationRules(st);
        placeCivilians(st);
        st.keys = [{
            key: BLOSSOM, label: '末绽之花', stable: true, location: null,
            holder: null, enemyId: null, attached: false
        }];
        rebuildEncounter(st);
        st.xp = Number(sc.xp) || 0;
        st.winOnFinalAct = false;
        applyTimeBranch(st);
    };

    /* ====================== 钩子 ====================== */
    sc.hooks.enemySpawned = function(st, ctx) {
        var e = ctx && ctx.enemy;
        if (!e) return;
        if (st.flags) st.flags._dhEncSpawn = null;
        grantHunterToRisen(st, e);
        var l = loc(st, e.location);
        if (!l || !inPlay(st, e.location)) return;
        if (e.location === TOMBS && !e.elite) {
            e.exhausted = true;
            log(st, '萨阿德王陵：非精英敌人进入后先横置。');
        }
        if (e.location === ATOMBS && !e.elite) {
            e.health = e.maxHealth;
            log(st, '废弃王陵：非精英敌人进入时治愈全部伤害。');
        }
        if (e.key === KHALID) {
            // 哈立德入场：将所在地的其他非精英敌人与平民尽量均分移动到连接地点。
            var dests = (l.links || []).filter(function(id) { return inPlay(st, id); });
            if (dests.length) {
                var others = (st.enemies || []).filter(function(x) { return x !== e && x.health > 0 && !x.elite && x.location === e.location; });
                others.forEach(function(x, i) { x.location = dests[i % dests.length]; x.engaged = false; x.engagedWith = []; });
                var civs = Number(l.civilians) || 0;
                if (civs > 0) {
                    var each = Math.floor(civs / dests.length);
                    var rem = civs % dests.length;
                    dests.forEach(function(id, i) {
                        var dl = loc(st, id); if (!dl) return;
                        dl.civilians = (Number(dl.civilians) || 0) + each + (i < rem ? 1 : 0);
                    });
                    l.civilians = 0;
                    log(st, '哈立德入场：将平民与非精英敌人均分移动到连接地点。');
                    refreshTombsConceal(st);
                    checkSwap(st, e.location);
                }
            }
        }
    };

    sc.hooks.enemyMoved = function(st, ctx) {
        var e = ctx && ctx.enemy;
        if (!e || !ctx.to) return;
        if (ctx.to === TOMBS && !e.elite) {
            e.exhausted = true;
            log(st, '萨阿德王陵：非精英敌人进入后先横置。');
        }
        if (ctx.to === ATOMBS && !e.elite) {
            e.health = e.maxHealth;
            log(st, '废弃王陵：非精英敌人进入时治愈全部伤害。');
        }
    };

    sc.hooks.leaveLocation = function(st, ctx) {
        if (!ctx || !ctx.from || ctx.from.id !== ASTATION || !ctx.inv) return;
        var p = ctx.inv;
        if ((Number(p.resources) || 0) >= 1) {
            p.resources -= 1;
            log(st, '废弃火车站：离开时额外花费1资源。');
        } else {
            p.moveLock = { loc: p.location, round: st.round };
            log(st, '废弃火车站：没有1资源，无法离开。');
        }
    };
    sc.supportAssignmentOptions = function(st, e, target) {
        if (!e || (e.key !== AMARANTH && e.key !== AMARANTH_B)) return [];
        if (!target || !Array.isArray(target.soakAssets)) return [];
        return target.soakAssets
            .map(function(sa, index) { return { index: index, asset: sa }; })
            .filter(function(x) {
                return x.asset && ((Number(x.asset.health) || 0) > 0 || (Number(x.asset.sanity) || 0) > 0);
            })
            .map(function(x) {
                return {
                    index: x.index,
                    asset: x.asset,
                    name: x.asset.name || x.asset.id,
                    canDamage: (Number(x.asset.health) || 0) > 0,
                    canHorror: (Number(x.asset.sanity) || 0) > 0
                };
            });
    };

    sc.hooks.enemyAttacked = function(st, ctx) {
        var e = ctx && ctx.enemy;
        if (!e) return;
        var target = ctx.target;
        if (e.key === AMARANTH || e.key === AMARANTH_B) {
            // 苋攻击：变换钥匙；若伤害/恐惧明确分配给支援，击败该支援。
            var key = getKey(st);
            if (key && String(key.enemyId) === String(e.id)) shiftKey(st, key, false);
            var assigned = ctx.assignSoakAssets
                || (ctx.assignSoakAsset ? [ctx.assignSoakAsset] : []);
            if (target) {
                assigned.forEach(function(asset) {
                    if (!asset) return;
                    var si = (target.soakAssets || []).indexOf(asset);
                    if (si >= 0) target.soakAssets.splice(si, 1);
                    var ai = (target.assets || []).indexOf(asset.id);
                    if (ai >= 0) target.assets.splice(ai, 1);
                    var ii = (target.assetInstances || []).findIndex(function(x) { return x.id === asset.id; });
                    if (ii >= 0) target.assetInstances.splice(ii, 1);
                    target.discard = target.discard || [];
                    target.discard.push(asset.id);
                    log(st, '苋的攻击分配给支援：击败' + (asset.name || asset.id) + '。');
                });
            }
        }
        if (e.key === RAIDER && target) {
            slayCivilian(st, target.location, 1, '古代劫掠者攻击后');
        }
    };

    sc.hooks.enemyWouldBeDefeated = function(st, ctx) {
        var e = ctx && ctx.enemy;
        if (!e || String(e.key) !== AMARANTH) return;
        if (st.act.stage !== 2 || st.flags.dhAct2Fired) return;
        ctx.prevented = true;
        advanceAct2ByAmaranth(st, e);
    };

    sc.hooks.actAdvanced = function(st, ctx) {
        if (!ctx) return;
        if (ctx.from === 1 && !st.flags.dhAct1BackDone) {
            st.flags.dhAct1BackDone = true;
            spawnAmaranth(st, GARDEN, true);
            attachSaveAndKhalid(st);
        }
        if (ctx.from === 2 && !st.flags.dhAct2BackDone) {
            st.flags.dhAct2BackDone = true;
            spawnRazinAndRaiders(st);
        }
    };

    function checkAct2(st) {
        if (st.act.stage !== 2 || st.flags.dhAct2Fired) return;
        if (slain(st) < 4 * countP(st)) return;
        st.flags.dhAct2Fired = true;
        if (H.advanceAct) H.advanceAct(st);
        log(st, '平民死亡达到每名调查员4个：第二幕强制推进。');
    }

    function openNextGardenChoice(st) {
        var q = st.flags.dhGardenChoices || [];
        while (q.length) {
            var p = players(st).filter(function(x) { return String(x.id) === String(q[0]); })[0];
            if (!p || p.location !== AGARDEN) { q.shift(); continue; }
            st.flags.dhGardenChoices = q;
            st.pendingChoice = {
                id: 'dhGardenEnd',
                inv: p.id, invName: p.name,
                title: '废弃花园',
                text: '回合结束时受到1点伤害或1点恐惧。',
                data: {}, options: [
                    { key: 'damage', label: '受到1点伤害' },
                    { key: 'horror', label: '受到1点恐惧' }
                ]
            };
            return;
        }
        st.flags.dhGardenChoices = [];
    }

    sc.hooks.roundEnd = function(st) {
        // 第一幕只能在回合结束时于仪式地共同花费线索；这里在轮末记录时机。
        if (st.act && st.act.stage === 1) {
            const atRitual = alive(st).some(function(p) { return p.location === GARDEN || p.location === AGARDEN; });
            st.flags.dhAct1Ready = !!atRitual;
            if (atRitual) log(st, '回合结束：仪式地有调查员，可以推进第一幕（共同花费线索）。');
        }
        if (st.flags.dhFamineRound === st.round) {
            st.flags.dhFamineRound = null;
            log(st, '饥荒在轮末离场。');
        }
        // 废弃花园：轮末所在地调查员分别选择1伤害或1恐惧。
        if (st.pendingChoice || st.phase === 'ended') return;
        st.flags.dhGardenChoices = alive(st).filter(function(p) { return p.location === AGARDEN; }).map(function(p) { return p.id; });
        openNextGardenChoice(st);
    };

    function openNextAgendaChoice(st) {
        var q = st.flags.dhAgendaChoices || [];
        while (q.length) {
            var p = players(st).filter(function(x) { return String(x.id) === String(q[0]); })[0];
            if (!p) { q.shift(); continue; }
            st.flags.dhAgendaChoices = q;
            st.pendingChoice = {
                id: 'dhAgenda1Choice',
                inv: p.id, invName: p.name,
                title: '咬牙切齿',
                text: '选择一项：治愈场上每个精英敌人2伤害；或所在地1个平民被杀。',
                data: {},
                options: [
                    { key: 'heal', label: '治愈场上每个精英敌人2伤害' },
                    { key: 'civilian', label: '所在地1个平民被杀' }
                ]
            };
            return;
        }
        st.flags.dhAgendaChoices = [];
    }

    sc.hooks.agendaAdvanced = function(st, ctx) {
        if (!ctx) return;
        if (ctx.stage === 2) {
            (st.enemies || []).forEach(function(e) { grantHunterToRisen(st, e); });
        }
        if (ctx.stage === 2 && ctx.from === 1) {
            // 议程1背面：按被杀平民数生成苏生/食尸鬼；每名调查员分别选择。
            var groups = Math.floor(slain(st) / countP(st));
            for (var i = 0; i < groups; i++) {
                var dest = randomNoInvestigator(st);
                H.spawnEnemy(st, THRALL, dest);
                log(st, '咬牙切齿：从遭遇牌库找出苏生敌人，随机生成于无调查员地点。');
            }
            st.flags.dhAgendaChoices = players(st).map(function(p) { return p.id; });
            openNextAgendaChoice(st);
        }
        if (ctx.stage === 2 && ctx.terminal) {
            players(st).forEach(function(p) { p.trauma.physical = (Number(p.trauma.physical) || 0) + 1; });
            var res = hasRazin(st) ? 'R1' : 'R2';
            st.flags.dhResolution = res;
            st.pendingResolution = {
                id: 'dhAgendaEnd',
                inv: (st.inv && st.inv.id) || (players(st)[0] || {}).id,
                title: '空荡荡的街道',
                text: '议程2走完：每名调查员受到1点肉体创伤。' + (res === 'R1' ? '拉辛·法瑞仍在场，你们重聚。' : '拉辛·法瑞不在场，苋再次消失。'),
                data: {},
                options: [res]
            };
            log(st, '议程2走完：每名调查员1点肉体创伤；→' + res + '。');
        }
    };

    /* 无结局（全员撤退/阵亡）时的余波与 R1/R2。 */
    sc.hooks.end = function(st, ctx) {
        if (!st || st.flags.dhResolution) return;
        if (!ctx || (ctx.result !== 'resign' && ctx.result !== 'lose')) return;
        if (st.act.stage <= 1) {
            // Save the Civilians 的 Aftermath。
            var s = saved(st), k = slain(st);
            var bonus = 0;
            if (s > k) { bonus += 2; if (s >= 2 * k) bonus += 2; }
            var mental = 0;
            if (k > s) { mental += 1; if (k >= 2 * s) mental += 1; }
            players(st).forEach(function(p) {
                if (bonus) st.xpAward = (Number(st.xpAward) || 0) + bonus;
                p.trauma.mental = (Number(p.trauma.mental) || 0) + mental;
            });
            log(st, '余波：救下 ' + s + ' / 被杀 ' + k + '；每人 +' + bonus + ' 经验，' + mental + ' 精神创伤。');
            st.flags.dhAftermathDone = true;
            ctx.text = (ctx.text || '') + '\n余波：救下 ' + s + '，被杀 ' + k + '。';
        }
        // 场上剩余平民全部被杀。
        activeLocs(st).forEach(function(id) {
            var l = loc(st, id);
            if (l && (Number(l.civilians) || 0) > 0) {
                st.flags.dhCivKilled = slain(st) + Number(l.civilians);
                l.civilians = 0;
            }
        });
        var res = hasRazin(st) ? 'R1' : 'R2';
        st.flags.dhNoEnding = true;
        st.flags.dhResolution = res;
        var r = sc.resolutions[res];
        if (r && typeof r.apply === 'function') r.apply(st, { bearer: (st.inv && st.inv.id) });
        if (st.resolution) st.resolution.text = (st.resolution.text || '') + '\n' + (r ? r.text : '');
        log(st, '无结局：场上剩余平民全部被杀；→' + res + '。');
    };

    /* ====================== 混沌标记 ====================== */
    sc.tokenRules = {
        skull: function(st) {
            var groups = Math.floor(slain(st) / countP(st));
            return hardMode(st) ? -2 * groups : -groups;
        },
        cultist: function(st) { return hardMode(st) ? -5 : -4; },
        tablet: function(st) { return hardMode(st) ? -2 : -1; },
        elder_thing: function(st) { return hardMode(st) ? -4 : -3; }
    };

    E.registerHook && E.registerHook('testResolved', function(st, ctx) {
        if (!st || st.scenario !== 'oa_09520' || !ctx || !ctx.inv) return;
        var inv = ctx.inv;
        if (ctx.success) return;
        var l = loc(st, inv.location);
        if (ctx.token === 'cultist' && l && inPlay(st, inv.location)) {
            var e = (st.enemies || []).filter(function(x) {
                return x.health > 0 && x.location === inv.location && !x.elite;
            })[0];
            if (e) {
                e.exhausted = false;
                H.enemyAttackNow(st, e, inv, Number(e.damage) || 1, Number(e.horror) || 0);
                log(st, '古代标记：所在地1个非精英敌人重整并立即攻击。');
            }
        }
        if (ctx.token === 'tablet') {
            if (hardMode(st)) {
                H.takeDamage(st, inv, 1);
                slayCivilian(st, inv.location, 1, '古代标记');
            } else if (l && inPlay(st, inv.location) && (Number(l.civilians) || 0) > 0) {
                st.pendingChoice = {
                    id: 'dhTablet',
                    inv: inv.id, invName: inv.name,
                    title: '古代标记', text: '选择一项：承受1点伤害，或所在地1个平民被杀。',
                    data: {}, options: [{ key: 'damage', label: '承受1点伤害' }, { key: 'civilian', label: '1个平民被杀' }]
                };
            }
        }
        if (ctx.token === 'elder_thing') {
            var n = hardMode(st) ? 2 : 1;
            for (var i = 0; i < n && (inv.hand || []).length; i++) {
                var ix = Math.floor(Math.random() * inv.hand.length);
                var cid = inv.hand.splice(ix, 1)[0];
                inv.discard.push(cid);
            }
            log(st, '旧日支配者标记：随机弃掉 ' + n + ' 张手牌。');
        }
    });

    /* ====================== 遭遇卡 ====================== */
    E.registerEncounterEffect && E.registerEncounterEffect('dhFamine', function(st, card, rnd, inv) {
        st.flags.dhFamineRound = st.round;
        log(st, '饥荒：放到议程牌库旁；本轮打出每张卡牌费用+1，轮末弃掉。');
    });

    E.registerEncounterEffect && E.registerEncounterEffect('dhCornered', function(st, card, rnd, inv) {
        if (!inv) return;
        H.runTestThen(st, 'combat', 3, rnd, { inv: inv }, function(ok, res) {
            if (ok) return { ok: true, state: st };
            var diff = Math.max(1, 3 - (Number(res && res.total) || 3));
            st.pendingChoice = {
                id: 'dhCornered',
                inv: inv.id, invName: inv.name,
                title: '围困！', text: '检定失败。选择一项：所在地1个平民被杀，或受到 ' + diff + ' 点伤害。',
                data: { damage: diff }, options: [
                    { key: 'civilian', label: '所在地1个平民被杀' },
                    { key: 'damage', label: '受到 ' + diff + ' 点伤害' }
                ]
            };
            return { ok: true, state: st };
        });
    });

    /* 奴仆：每轮第一张获得涌动。 */
    sc.encounterSurge = function(st, inv, card) {
        if (!card || String(card.key) !== THRALL) return false;
        if (st.flags.dhThrallSurgeRound === st.round) return false;
        st.flags.dhThrallSurgeRound = st.round;
        log(st, '奴仆：本轮第一张奴仆获得涌动。');
        return true;
    };

    /* ====================== 地点能力 ====================== */
    sc.locationAbilitiesFor = function(st, l, inv) {
        var out = [];
        if (!l || l.inPlay === false || st.phase === 'ended') return out;
        var id = l.id;
        if (id === STATION) {
            out.push({
                label: '快速：移动到连接地点（团队每轮一次）',
                cost: 0,
                can: function(s, p) {
                    if (s.flags.dhStationRound === s.round) return '本轮已经使用过火车站。';
                    var dest = (l.links || []).filter(function(x) { return inPlay(s, x); })[0];
                    return dest ? null : '没有可移动的连接地点。';
                },
                use: function(s, p) {
                    var dest = (l.links || []).filter(function(x) { return inPlay(s, x); })[0];
                    if (!dest) return { ok: false, msg: '没有可移动的连接地点' };
                    s.flags.dhStationRound = s.round;
                    H.moveInvestigator(s, p, dest, { via: 'effect' });
                    return { text: '火车站：快速移动到' + ((loc(s, dest) || {}).name || dest) + '。' };
                }
            });
        }
        if (id === SQUARE && (Number(l.civilians) || 0) > 0) {
            out.push({
                label: '行动：查看牌库顶6张，支付费用打出1张支援',
                cost: 1,
                can: function(s) {
                    if (s.flags.dhSquareUsed) return '本场已经使用过德吉玛广场。';
                    return null;
                },
                use: function(s, p) {
                    s.flags.dhSquareUsed = true;
                    var top = (p.deck || []).splice(Math.max(0, p.deck.length - 6), Math.min(6, p.deck.length));
                    s.flags.dhSquareCards = top;
                    var opts = [];
                    top.forEach(function(cid, i) {
                        var c = E.CARDS[cid] || {};
                        if (c.type === 'asset' && !/弱点/.test(String(c.traits || ''))) {
                            opts.push({ key: 'c' + i, label: c.name + '（费用 ' + (Number(c.cost) || 0) + '）' });
                        }
                    });
                    if (!opts.length) {
                        shuffleArr(top).forEach(function(cid) { p.deck.push(cid); });
                        return { text: '德吉玛广场：牌库顶6张没有可打出的支援，洗回牌库。' };
                    }
                    s.pendingChoice = {
                        id: 'dhSquarePick', inv: p.id, invName: p.name,
                        title: '德吉玛广场', text: '从牌库顶6张中选择1张支援，支付其费用后打出；其余洗回牌库。',
                        data: {}, options: opts
                    };
                    return { text: '德吉玛广场：你翻开了牌库顶的六张卡。' };
                }
            });
        }
        if (id === TANNERY) {
            out.push({
                label: '快速：从遭遇弃牌堆找1个苏生敌人交战',
                cost: 0,
                can: function(s) {
                    return (s.encounter.discard || []).some(function(c) {
                        var e = E.ENEMIES[c.key];
                        return e && /苏生/.test(String(e.traits || ''));
                    }) ? null : '遭遇弃牌堆没有苏生敌人。';
                },
                use: function(s, p) {
                    var opts = [];
                    (s.encounter.discard || []).forEach(function(c, i) {
                        var e = E.ENEMIES[c.key];
                        if (e && /苏生/.test(String(e.traits || ''))) opts.push({ key: 'd' + i, label: c.name || ENEMY_NAMES[c.key] || c.key });
                    });
                    s.pendingChoice = {
                        id: 'dhTanneryPick', inv: p.id, invName: p.name,
                        title: '鞣革厂', text: '选择遭遇弃牌堆中的1个苏生敌人，在其所在地生成并与你交战；从供应堆放等于其生命的线索。',
                        data: {}, options: opts
                    };
                    return { text: '鞣革厂：你在血腥的池子里翻找。' };
                }
            });
        }
        return out;
    };

    sc.cardCostModifier = function(st, inv, card, at) {
        var extra = 0;
        if (st.flags.dhFamineRound === st.round) extra += 1;
        if (inv && inv.location === ASQUARE) extra += 2;
        return extra;
    };

    sc.enemyFightBonus = function(st, e) {
        return e && e.location === ATANNERY && /苏生/.test(String(e.traits || '')) ? 1 : 0;
    };
    sc.enemyEvadeBonus = function(st, e) {
        return e && e.location === ATANNERY && /苏生/.test(String(e.traits || '')) ? 1 : 0;
    };

    /* ====================== 剧情支援：拯救平民 ====================== */
    sc.storyAbilityFor = function(st, sa, inv) {
        if (!sa || sa.key !== '09536') return null;
        var l = loc(st, inv.location);
        if (!l || !inPlay(st, inv.location)) return null;
        var civ = Number(l.civilians) || 0;
        return {
            label: '行动：花费1线索拯救1个平民（现有 ' + civ + '）',
            cost: 1,
            can: function(s, p) {
                if (!civ) return '此地点没有平民。';
                if ((Number(p.clues) || 0) < 1) return '需要1条线索。';
                return null;
            },
            use: function(s, p) {
                if ((Number(p.clues) || 0) < 1) return { ok: false, msg: '需要1条线索' };
                p.clues -= 1;
                saveCivilian(s, p.location);
                return { text: '你花费1条线索救下1个平民。' };
            }
        };
    };

    /* ====================== 选择结算 ====================== */
    sc.hooks.choiceResolved = function(st, p) {
        if (!p) return;
        var chooser = players(st).filter(function(x) { return String(x.id) === String(p.inv); })[0] || st.inv;
        if (p.id === 'dhGardenEnd') {
            if (!chooser) return;
            if (p.choice === 'horror') H.takeHorror(st, chooser, 1);
            else H.takeDamage(st, chooser, 1);
            var gq = st.flags.dhGardenChoices || [];
            gq.shift();
            st.flags.dhGardenChoices = gq;
            openNextGardenChoice(st);
            return;
        }
        if (p.id === 'dhAgenda1Choice') {
            if (!chooser) return;
            if (p.choice === 'heal') {
                (st.enemies || []).forEach(function(e) {
                    if (e.elite && e.health > 0) e.health = Math.min(e.maxHealth, e.health + 2);
                });
                log(st, chooser.name + '：咬牙切齿，选择治愈场上每个精英敌人2伤害。');
            } else {
                slayCivilian(st, chooser.location, 1, '咬牙切齿');
            }
            var aq = st.flags.dhAgendaChoices || [];
            aq.shift();
            st.flags.dhAgendaChoices = aq;
            openNextAgendaChoice(st);
            return;
        }
        if (p.id === 'dhTablet') {
            if (!chooser) return;
            if (p.choice === 'damage') H.takeDamage(st, chooser, 1);
            else slayCivilian(st, chooser.location, 1, '古代标记');
            return;
        }
        if (p.id === 'dhCornered') {
            if (!chooser) return;
            if (p.choice === 'civilian') slayCivilian(st, chooser.location, 1, '围困！');
            else H.takeDamage(st, chooser, Number((p.data || {}).damage) || 1);
            return;
        }
        if (p.id === 'dhSquarePick') {
            if (!chooser) return;
            var top = st.flags.dhSquareCards || [];
            var ix = Number(String(p.choice || '').replace(/^c/, ''));
            var chosen = top[ix];
            st.flags.dhSquareCards = [];
            var rest = top.filter(function(_, i) { return i !== ix; });
            shuffleArr(rest).forEach(function(cid) { chooser.deck.push(cid); });
            if (!chosen) return;
            var cost = Number((E.CARDS[chosen] || {}).cost) || 0;
            if ((Number(chooser.resources) || 0) < cost) {
                chooser.deck.push(chosen);
                log(st, '德吉玛广场：资源不足，未打出支援，已洗回牌库。');
                return;
            }
            chooser.hand.push(chosen);
            var r = E.playAssetFrom(st, chooser, chosen, { source: 'hand', cost: cost, spendAction: false, actionCost: 0 });
            if (!r.ok) {
                chooser.hand = chooser.hand.filter(function(x) { return x !== chosen; });
                chooser.deck.push(chosen);
            } else {
                log(st, '德吉玛广场：支付 ' + cost + ' 资源打出支援。');
            }
            return;
        }
        if (p.id === 'dhTanneryPick') {
            if (!chooser) return;
            var di = Number(String(p.choice || '').replace(/^d/, ''));
            var card = (st.encounter.discard || [])[di];
            if (!card) return;
            st.encounter.discard.splice(di, 1);
            var spawned = H.spawnEnemy(st, card.key, chooser.location);
            if (spawned) {
                spawned.engaged = true;
                spawned.engagedWith = [chooser.id];
                var l = loc(st, chooser.location);
                if (l) l.clues = (Number(l.clues) || 0) + (Number(spawned.maxHealth) || 0);
                log(st, '鞣革厂：' + spawned.name + '生成并与' + chooser.name + '交战；从供应堆放 ' + (spawned.maxHealth || 0) + ' 条线索。');
            }
            return;
        }
    };

    /* ====================== 状态显示 ====================== */
    sc.statusFor = function(st) {
        var lines = [];
        lines.push('平民 救下 ' + saved(st) + ' / 被杀 ' + slain(st) + '（入场 ' + (Number(st.flags.dhCivTotal) || 0) + '）');
        if (st.flags.dhFamineRound === st.round) lines.push('饥荒：本轮卡牌费用+1');
        if (st.flags.dhTimeDelta) lines.push('本章时间 +' + st.flags.dhTimeDelta);
        return lines;
    };

    sc.actProgress = function(st) {
        if (st.act.stage === 2) return '第二幕：被杀 ' + slain(st) + ' / ' + (4 * countP(st));
        if (st.act.stage === 3) return '第三幕：苋 ' + (hasAmaranth(st) ? '在场' : '离场') + ' · 拉辛 ' + (hasRazin(st) ? '在场' : '离场');
        return '仪式地：' + ((loc(st, GARDEN) && inPlay(st, GARDEN)) ? loc(st, GARDEN).name : ((loc(st, AGARDEN) || {}).name || '巴希尔宫花园')) + ' · ' + (st.flags.dhAct1Ready ? '回合结束可推进' : '等待回合结束');
    };

    /* 让旧自动定义的说明不再误导。 */
    sc.fidelity = 'manual';
    sc.winOnFinalAct = false;
    sc.canResign = true;
    sc.how = '按官方 Campaign Guide File #11-B 手工实现：五地点与废弃替换、平民与拯救/杀害、苋两面、拉辛、末绽之花、饥荒/围困、R1–R5 与时间记录。';
})();
