/* 猩红钥匙序章《谜雨 / Riddles and Rain》09501 手工实现。   依据：官方 Campaign Guide File #5-A（第72–97页）、09501–09518 卡面与   官方 Concealed X 规则（隐匿迷你卡、阴影、揭露、诱饵）。 */
(function() {
    'use strict';
    var E = window.ArkhamEngine;
    if (!E || !E.SCENARIOS || !E.ENEMIES) return;
    var SC = E.SCENARIOS;
    var H = E.helpers || {};
    var sc = SC.oa_09501;
    if (!sc) return;
    sc.hooks = Object.assign({}, sc.hooks || {});

    function P(x) {
        return 'oa_09501_' + x;
    }
    var STREET = P('09510'),
        BEN = P('09511'),
        ABBEY = P('09512'),
        GARDENS = P('09513');
    var BRIDGE = P('09514'),
        GATE = P('09515'),
        TOWER = P('09516'),
        PRISON = P('09517');
    var RG_KEY = 'oa_e_09501_09518';
    var EYE_KEY = '09519a';
    var ALL_LOCS = [STREET, BEN, ABBEY, GARDENS, BRIDGE, GATE, TOWER, PRISON];
    var INTRO_LOCS = [GARDENS, ABBEY, BEN];
    var TOWER_LOCS = [BRIDGE, TOWER, GATE, PRISON];

    function clone(x) {
        return JSON.parse(JSON.stringify(x || {}));
    }

    function players(st) {
        return (st.players || []).filter(function(p) {
            return !p.defeated;
        });
    }

    function alive(st) {
        return players(st).filter(function(p) {
            return !p.resigned;
        });
    }

    function countP(st) {
        return Math.max(1, players(st).length);
    }

    function loc(st, id) {
        return (st.locations || {})[id] || null;
    }

    function log(st, s) {
        if (H.log) H.log(st, s);
    }

    function rng() {
        return Math.random();
    }

    function hasMini(st, id) {
        return (st.flags.rdMinis || []).some(function(m) {
            return m.loc === id;
        });
    }

    function miniAt(st, id) {
        return (st.flags.rdMinis || []).filter(function(m) {
            return m.loc === id;
        });
    }

    function miniByUid(st, uid) {
        return (st.flags.rdMinis || []).filter(function(m) {
            return String(m.uid) === String(uid);
        })[0] || null;
    }

    function shadowEnemy(st, key) {
        return (st.flags.rdShadows || []).filter(function(e) {
            return e.shadowKey === key;
        })[0] || null;
    }

    function rgEnemy(st) {
        return (st.enemies || []).filter(function(e) {
            return e && String(e.cardId) === '09518';
        })[0] || null;
    }

    function addRgToVictory(st, rg) {
        st.victoryDisplay = st.victoryDisplay || [];
        if (st.victoryDisplay.some(function(x) { return String(x.id) === '09518'; })) return;
        st.victoryDisplay.push({
            id: '09518',
            name: (rg && rg.name) || '戴红手套的男子',
            victory: 1
        });
    }

    function addRgParleyResource(st, rg, inv) {
        if (!rg) return;
        rg.parleyResources = (Number(rg.parleyResources) || 0) + 1;
        log(st, '红手套身上现有' + rg.parleyResources + '/' + countP(st) + '资源。');
        if (rg.parleyResources >= countP(st)) {
            st.flags.rdR2 = true;
            addRgToVictory(st, rg);
            st.enemies = (st.enemies || []).filter(function(x) {
                return x.id !== rg.id;
            });
            log(st, '他停止挣扎，似乎被你的问题勾起了兴趣。');
            if (H.checkAct) H.checkAct(st);
        }
    }

    function inPlay(st, id) {
        var l = loc(st, id);
        return !!l && l.inPlay !== false;
    }

    function reveal(st, id) {
        var l = loc(st, id);
        if (!l) return;
        l.inPlay = true;
        if (!l.revealed) {
            l.revealed = true;
            log(st, '揭示了' + l.name + '。');
        }
    }

    function enter(st, id) {
        var l = loc(st, id);
        if (!l) return;
        l.inPlay = true;
        log(st, l.name + '进入游戏。');
    }

    function distance(st, a, b) {
        if (a === b) return 0;
        var seen = {},
            q = [
                [a, 0]
            ];
        while (q.length) {
            var cur = q.shift(),
                id = cur[0],
                d = cur[1];
            if (!id || seen[id]) continue;
            seen[id] = true;
            var places = loc(st, id);
            var links = (places && places.links) || [];
            for (var i = 0; i < links.length; i++) {
                var x = links[i];
                if (x === b) return d + 1;
                if (!seen[x]) q.push([x, d + 1]);
            }
        }
        return 99;
    }

    function nearestLocs(st, from) {
        return ALL_LOCS.filter(function(id) {
            return inPlay(st, id);
        }).sort(function(a, b) {
            return distance(st, from, a) - distance(st, from, b);
        });
    }

    function chooseLocForAsk(st) {
        var order = nearestLocs(st, st.inv && st.inv.location);
        for (var i = 0; i < order.length; i++)
            if (hasMini(st, order[i])) return order[i];
        return null;
    }

    function miniLabel(m) {
        return m.kind === 'enemy' ? '敌人的迷你卡' : '诱饵';
    }

    function addMiniAsset(st, m) {
        st.storyAssets = st.storyAssets || [];
        st.storyAssets.push({
            key: m.uid,
            cardId: '09501_mini',
            name: '隐匿迷你卡（面朝下）',
            location: m.loc,
            story: true,
            rdMini: true,
            actionCost: 1,
            actionLabel: '行动：揭露（战/敏/智 对隐蔽值）'
        });
    }

    function removeMiniAssets(st) {
        st.storyAssets = (st.storyAssets || []).filter(function(a) {
            return !a.rdMini;
        });
    }

    function removeMini(st, m) {
        st.flags.rdMinis = (st.flags.rdMinis || []).filter(function(x) {
            return x.uid !== m.uid;
        });
        st.storyAssets = (st.storyAssets || []).filter(function(a) {
            return a.key !== m.uid;
        });
    }

    function clearAllMinis(st) {
        st.flags.rdMinis = [];
        removeMiniAssets(st);
    }

    function addShadowAsset(st, e) {
        st.storyAssets = st.storyAssets || [];
        if (st.storyAssets.some(function(a) {
                return a.rdShadowKey === e.shadowKey;
            })) return;
        st.storyAssets.push({
            key: e.shadowKey,
            cardId: '09501_shadow',
            name: '阴影 · ' + e.name,
            global: true,
            story: true,
            rdShadowKey: e.shadowKey,
            text: '隐匿' + (Number(e.concealed) || 1) + '[per_investigator]：在阴影中，未在任何地点。'
        });
    }

    function removeShadowAsset(st, key) {
        st.storyAssets = (st.storyAssets || []).filter(function(a) {
            return a.rdShadowKey !== key;
        });
    }

    function placeMiniCards(st, e, x, opts) {
        opts = opts || {};
        var cards = [{
            kind: 'enemy',
            enemyKey: e.shadowKey
        }];
        for (var i = 0; i < x; i++) cards.push({
            kind: 'decoy'
        });
        var targets = [];
        if (opts.allAt && inPlay(st, opts.allAt)) {
            for (var k = 0; k < cards.length; k++) targets.push(opts.allAt);
        } else if (inPlay(st, PRISON)) {
            /* 09517 强制：任何隐匿迷你卡都改为进入塔楼牢房。 */
            for (var k2 = 0; k2 < cards.length; k2++) targets.push(PRISON);
        } else {
            var near = nearestLocs(st, opts.anchor || (st.inv && st.inv.location));
            if (!near.length) near = [STREET];
            for (var k3 = 0; k3 < cards.length; k3++) targets.push(near[k3 % near.length]);
        }
        cards.forEach(function(c, idx) {
            var m = {
                uid: 'rdm' + (st.flags.rdMiniSeq = (Number(st.flags.rdMiniSeq) || 0) + 1),
                kind: c.kind,
                enemyKey: c.enemyKey || null,
                loc: targets[idx]
            };
            st.flags.rdMinis.push(m);
            addMiniAsset(st, m);
        });
    }

    function newShadowEnemy(st, key, opts) {
        var base = E.ENEMIES[key] || {};
        var pc = countP(st);
        var e = {
            id: 'shadow' + (st.flags.rdShadowSeq = (Number(st.flags.rdShadowSeq) || 0) + 1),
            shadowKey: 'rdsh' + (Number(st.flags.rdShadowSeq) || 0),
            key: key,
            cardId: base.cardId || key.split('_').pop(),
            name: base.name || key,
            fight: Number(base.fight) || 0,
            evade: Number(base.evade) || 0,
            health: (Number(base.health) || 1) * (base.healthPerInvestigator ? pc : 1),
            maxHealth: (Number(base.health) || 1) * (base.healthPerInvestigator ? pc : 1),
            damage: Number(base.damage) || 0,
            horror: Number(base.horror) || 0,
            traits: base.traits || '',
            victory: Number(base.victory) || 0,
            retaliate: !!base.retaliate,
            elite: !!(base.elite || /精英|Elite/.test(String(base.traits || ''))),
            concealed: Number(opts && opts.concealed) || 1,
            exposedDiscard: !!(opts && opts.exposedDiscard),
            doom: Number(opts && opts.doom) || 0
        };
        return e;
    }

    function concealEnemy(st, key, opts) {
        opts = opts || {};
        var x = opts.x == null ? 1 : Number(opts.x);
        var e = newShadowEnemy(st, key, {
            concealed: x
        });
        st.flags.rdShadows.push(e);
        addShadowAsset(st, e);
        log(st, e.name + '进入阴影（隐匿' + x + '[per_investigator]）。');
        if (!opts.deferMini) placeMiniCards(st, e, x, opts);
        return e;
    }

    function removeShadowEnemy(st, e) {
        st.flags.rdShadows = (st.flags.rdShadows || []).filter(function(x) {
            return x.shadowKey !== e.shadowKey;
        });
        removeShadowAsset(st, e.shadowKey);
    }

    function exposeMini(st, inv, m) {
        removeMini(st, m);
        if (m.kind === 'decoy') {
            if (m.loc === GARDENS) {
                inv.horror = Math.max(0, (Number(inv.horror) || 0) - 1);
                log(st, '肯辛顿花园：揭露诱饵，治愈1点恐惧。');
            } else log(st, '揭露的是诱饵，什么也没有发生。');
            var knives = (inv.threats || []).filter(function(t) { return t.rdKnives; })[0];
            if (knives && inv.rdKnivesRound !== st.round) {
                inv.rdKnivesRound = st.round;
                H.takeDamage(st, inv, 2);
                log(st, '黑暗中的刀：你揭露诱饵，受到2点伤害。');
            }
        } else {
            var e = shadowEnemy(st, m.enemyKey);
            if (!e) return;
            removeShadowEnemy(st, e);
            if (e.exposedDiscard) {
                if (m.loc === GARDENS) {
                    H.takeHorror(st, inv, 1);
                    log(st, '肯辛顿花园：揭露敌人，受到1点恐惧。');
                }
                log(st, '揭露了' + e.name + '，它立即被弃掉。');
                if ((st.flags.rdShadows || []).length === 0) clearAllMinis(st);
                if (H.checkAct) H.checkAct(st);
                return;
            }
            e.location = m.loc;
            e.engaged = true;
            e.engagedWith = players(st).filter(function(p) {
                return p.location === m.loc;
            }).map(function(p) {
                return p.id;
            });
            e.engagedWith.forEach(function(pid) {
                var p = (st.players || []).filter(function(x) {
                    return x.id === pid;
                })[0];
                if (!p) return;
                p.engagedWith = p.engagedWith || [];
                if (p.engagedWith.indexOf(e.id) < 0) p.engagedWith.push(e.id);
            });
            e.shadowKey = null;
            st.enemies.push(e);
            log(st, '揭露了' + e.name + '！它在' + loc(st, m.loc).name + '入场并与调查员交战。');
            if (m.loc === GARDENS) {
                H.takeHorror(st, inv, 1);
                log(st, '肯辛顿花园：揭露敌人，受到1点恐惧。');
            }
            H.runScenarioHook && H.runScenarioHook(st, 'enemyEngaged', {
                enemy: e,
                inv: inv
            });
            if ((st.flags.rdShadows || []).length === 0) {
                clearAllMinis(st);
                log(st, '阴影中已没有敌人，所有剩余的隐匿迷你卡被移出游戏。');
            }
        }
        if (H.checkAct) H.checkAct(st);
    }

    function shadowAttacks(st, inv, e) {
        H.takeDamage(st, inv, Number(e.damage) || 0);
        H.takeHorror(st, inv, Number(e.horror) || 0);
        log(st, e.name + '从阴影中扑出，攻击' + inv.name + '。');
    }

    function jumpAgenda(st, stage) {
        var defs = [{
            cardId: '09502',
            name: '偏逢大雨······',
            label: '议程 · 偏逢大雨······',
            doom: 2
        }, {
            cardId: '09503',
            name: '雾中身影',
            label: '议程 · 雾中身影',
            doom: 4
        }, {
            cardId: '09504',
            name: '其中关联',
            label: '议程 · 其中关联',
            doom: 9
        }, {
            cardId: '09505',
            name: '阴谋阴郁',
            label: '议程 · 阴谋阴郁',
            doom: 7,
            terminal: true
        }];
        var d = defs[stage - 1] || defs[0];
        st.agenda.stage = stage;
        st.agenda.max = d.doom;
        st.agenda.cardId = d.cardId;
        st.agenda.label = d.label;
        st.agenda.doom = 0;
        log(st, '议程直接跳到' + d.label + '。');
    }

    function setAct2(st) {
        st.act.stage = 2;
        st.act.clues = 0;
        st.act.cardId = '09507';
        st.act.label = '第二幕 · 游戏开始！';
        st.act.group = false;
        st.act.groupAt = null;
        st.flags.rdEngagedRG = false;
        log(st, '场景直接推进到第二幕：游戏开始！');
    }

    function setAct3(st) {
        st.act.stage = 3;
        st.act.clues = 3 * countP(st);
        st.act.cardId = '09508';
        st.act.label = '第三幕 · 塔上黑眼';
        st.act.group = true;
        st.act.groupAt = TOWER;
        log(st, '场景直接推进到第三幕：塔上黑眼。');
    }

    function setAct4(st) {
        st.act.stage = 4;
        st.act.clues = 0;
        st.act.cardId = '09509';
        st.act.label = '第四幕 · 当场抓获';
        st.act.group = false;
        st.act.groupAt = null;
        log(st, '场景直接推进到第四幕：当场抓获。');
    }

    function placeIntro(st, fromAgenda) {
        INTRO_LOCS.forEach(function(id) {
            enter(st, id);
        });
        if (fromAgenda) {
            players(st).forEach(function(p) {
                H.takeHorror(st, p, 1);
                p.clues = 0;
            });
            log(st, '大雨倾盆：每名调查员受到1点恐惧并失去所有线索。');
        }
        st.flags.rdEngagedRG = false;
        var leadInv = players(st)[0] || st.inv;
        concealEnemy(st, RG_KEY, {
            x: countP(st),
            anchor: leadInv && leadInv.location
        });
        if (st.act.stage === 1) setAct2(st);
        else log(st, '红手套再次隐入人群。');
    }

    function placeTowerStage(st, fromAgenda) {
        enter(st, BRIDGE);
        enter(st, TOWER);
        st.flags.rdEngagedRG = false;
        if (fromAgenda) {
            st.flags.rdTime = (Number(st.flags.rdTime) || 0) + 1;
            players(st).forEach(function(p) {
                p.clues = 0;
            });
            log(st, '标记1时间；每名调查员失去所有线索。');
        }
        var rgShadow = shadowEnemy(st, RG_KEY);
        if (rgShadow) removeShadowEnemy(st, rgShadow);
        if (fromAgenda) {
            /* 09503 背面：把红手套和每张隐匿迷你卡都放到一边。 */
            if ((st.flags.rdMinis || []).length) clearAllMinis(st);
            st.flags.rdShadows = [];
            st.storyAssets = (st.storyAssets || []).filter(function(a) {
                return !a.rdShadowKey;
            });
        } else {
            /* 09507 背面只把红手套放到一边，不清理其他阴影敌人和迷你卡。 */
            (st.flags.rdMinis || []).slice().forEach(function(m) {
                if (m.enemyKey === RG_KEY) removeMini(st, m);
            });
        }
        (st.enemies || []).forEach(function(e) {
            if (String(e.cardId) !== '09518') return;
            (st.players || []).forEach(function(p) {
                p.engagedWith = (p.engagedWith || []).filter(function(id) {
                    return id !== e.id;
                });
            });
            e.location = null;
            e.engaged = false;
            e.engagedWith = [];
        });
        st.enemies = (st.enemies || []).filter(function(e) {
            return String(e.cardId) !== '09518';
        });
        if (st.act.stage <= 2) setAct3(st);
        addExtraEncounters(st);
        log(st, '伦敦塔桥与伦敦塔进入游戏；猩红阴谋与域外来客遭遇组洗入牌库。');
    }

    function openPrison(st) {
        enter(st, PRISON);
        st.flags.rdEngagedRG = false;
        (st.flags.rdMinis || []).forEach(function(m) {
            m.loc = PRISON;
        });
        (st.storyAssets || []).forEach(function(a) {
            if (a.rdMini) a.location = PRISON;
        });
        var key = (st.keys || []).filter(function(k) {
            return k.key === EYE_KEY;
        })[0];
        if (key) {
            key.location = PRISON;
            key.holder = null;
            key.requiresStory = '戴红手套的男子';
        }
        concealEnemy(st, RG_KEY, {
            x: countP(st),
            allAt: PRISON
        });
        log(st, '渡鸦之眼附在塔楼牢房；所有隐匿迷你卡被移到塔楼牢房，红手套也在这里重新隐匿。');
    }

    function finish(st, key) {
        if (st.phase === 'ended') return;
        var r = (sc.resolutions || {})[key] || {
            text: ''
        };
        var win = key === 'R1' || key === 'R2';
        if (win) {
            st.flags.rdKeyEarned = true;
            st.flags.rdTime = (Number(st.flags.rdTime) || 0) + 1;
            var k = (st.keys || []).filter(function(x) {
                return x.key === EYE_KEY;
            })[0];
            if (k) {
                k.location = null;
                k.holder = st.flags.rdBearer || (st.inv && st.inv.id) || null;
                k.bearer = k.holder;
                k.requiresStory = null;
            }
        } else {
            var lostKey = (st.keys || []).filter(function(x) {
                return x.key === EYE_KEY;
            })[0];
            if (lostKey) {
                lostKey.location = null;
                lostKey.holder = null;
                lostKey.bearer = '戴红手套的男子';
                lostKey.requiresStory = '戴红手套的男子';
            }
            st.flags.rdTime = (Number(st.flags.rdTime) || 0) + (key === 'R4' ? 2 : 1);
        }
        if (H.endGame) H.endGame(st, win ? 'win' : 'lose', r.text || '');
        st.resolution = {
            key: key,
            text: r.text || '',
            result: win ? 'win' : 'lose'
        };
    }

    function towerEndTurn(st, inv) {
        if (!inv || inv.defeated || inv.resigned || inv.location !== TOWER) return;
        if (st.phase === 'ended') return;
        var shadows = st.flags.rdShadows || [];
        if (shadows.length && (inv.rdTowerShadows || (Number(inv.resources) || 0) < 2)) {
            shadows.forEach(function(e) {
                shadowAttacks(st, inv, e);
            });
        } else {
            H.loseResources(st, inv, 2);
            log(st, '在伦敦塔结束回合：失去2资源。');
        }
        inv.rdTowerShadows = false;
    } /* ============================ 场景数据 ============================ */
    sc.name = '谜雨';
    sc.subtitle = 'The Scarlet Keys · File #5-A';
    sc.start = STREET;
    sc.startLabel = '走进雨中伦敦';
    sc.intro = '伦敦的冷雨敲打着街道。你和福林探员约在特拉法加广场旁的茶馆，但接头人迟迟没有出现。街角每一个撑伞的人，都可能是联络人，也可能是戴红手套那人的猎手。';
    sc.canResign = true;
    sc.resignAt = [STREET];
    sc.resignMark = true;
    sc.resignResolution = 'R4';
    sc.winOnFinalAct = false;
    sc.boss = null;
    sc.skipMythosDoom = false;
    /* 09501 剧本参考卡：标准面 / 困难面混沌标记。 */
    function hardMode(st) {
        var d = String((st && st.difficulty) || (st && st.flags && st.flags.difficulty) || 'standard').toLowerCase();
        return d === 'hard' || d === 'expert';
    }
    sc.tokenRules = {
        skull: function(st, inv) {
            var clues = Number(inv && inv.clues != null ? inv.clues : (st && st.inv && st.inv.clues)) || 0;
            return hardMode(st) ? (clues >= 2 ? -4 : -2) : (clues >= 2 ? -3 : -1);
        },
        tablet: function(st, inv) {
            return hardMode(st) ? -2 : -1;
        },
        elder_thing: function(st, inv) {
            return hardMode(st) ? -4 : -3;
        }
    };
    sc.revealAnotherToken = function(st, token, inv) {
        return token === 'tablet' && !!inv && hasMini(st, inv.location);
    };
    sc.act = [{
        cardId: '09506',
        stage: 1,
        name: '纵横之谜',
        label: '第一幕 · 纵横之谜',
        clues: 2,
        cluesPerInvestigator: true,
        groupClues: true,
        manualAdvance: true,
        text: '<b>目标</b> - 在密谋推进前，作为团队共同花费每名调查员2条线索以推进。',
        backText: '将放在一边的肯辛顿花园、威斯敏斯特教堂和大本钟放置入场。调查员队长抽取戴红手套的男子并结算其隐匿关键词。将密谋直接推进到密谋2a（不结算密谋1b）。'
    }, {
        cardId: '09507',
        stage: 2,
        name: '游戏开始！',
        label: '第二幕 · 游戏开始！',
        clues: 0,
        manualAdvance: false,
        autoAdvance: {
            custom: function(st) {
                return !!st.flags.rdEngagedRG;
            }
        },
        text: '<b>目标</b> - 在密谋推进前追到那神秘的人影。如果有调查员与戴红手套的男子交战，推进。',
        backText: '将戴红手套的男子放到一边，位于场外。将伦敦塔桥和伦敦塔放置入场。将遭遇弃牌堆与放在一边的猩红阴谋和域外来客遭遇组洗入遭遇牌库。将密谋直接推进到密谋3a（不结算密谋2b）。'
    }, {
        cardId: '09508',
        stage: 3,
        name: '塔上黑眼',
        label: '第三幕 · 塔上黑眼',
        clues: 3,
        cluesPerInvestigator: true,
        groupClues: true,
        groupAt: TOWER,
        manualAdvance: true,
        text: '<b>目标</b> - 只有在伦敦塔的调查员可以共同花费每名调查员3条线索，以推进。',
        backText: '将塔楼牢房放置入场。将渡鸦之眼附在塔楼牢房，不受任何人控制。将所有隐匿迷你卡移到塔楼牢房。抽取戴红手套的男子并结算隐匿，将所有迷你卡放到塔楼牢房。'
    }, {
        cardId: '09509',
        stage: 4,
        name: '当场抓获',
        label: '第四幕 · 当场抓获',
        clues: 0,
        manualAdvance: false,
        autoAdvance: {
            custom: function(st) {
                return !!(st.flags.rdR1 || st.flags.rdR2);
            }
        },
        resolutionByFlag: {
            rdR1: 'R1',
            rdR2: 'R2'
        },
        text: '戴红手套的男子获得：“[action]：<b>谈判。</b>意志或智力(5)审问戴红手套的男子。如果成功，在他身上放置1资源。”\n<b>目标</b> - 阻止戴红手套的男子偷走渡鸦之眼。如果他被击败，或他身上有每名调查员1资源，推进。',
        backText: '如果击败了戴红手套的男子：将他加入胜利区（→R1）。如果他身上有每名调查员1资源：将他加入胜利区（→R2）。'
    }];
    sc.agenda = [{
        cardId: '09502',
        stage: 1,
        name: '偏逢大雨······',
        label: '议程 · 偏逢大雨······',
        doom: 2,
        text: '<b>强制</b> - 在本密谋推进时：将上面所有的毁灭标记移动到下一个密谋。',
        backText: '每位调查员受到1点恐惧。将肯辛顿花园、威斯敏斯特教堂和大本钟放置入场。调查员队长抽取戴红手套的男子并结算隐匿。每位调查员失去所有线索。将场景直接推进到场景2a（不结算场景1b）。'
    }, {
        cardId: '09503',
        stage: 2,
        name: '雾中身影',
        label: '议程 · 雾中身影',
        doom: 4,
        text: '<b>强制</b> - 在本密谋推进时：将上面所有的毁灭标记移动到下一个密谋。',
        backText: '在剧本日志中记1时间。将戴红手套的男子和每张隐匿迷你卡放在一边，位于场外。将塔桥和伦敦塔放置入场。将遭遇弃牌堆和猩红阴谋与域外来客遭遇组洗入遭遇牌库。每位调查员失去所有线索。将场景直接推进到场景3a（不结算场景2b）。'
    }, {
        cardId: '09504',
        stage: 3,
        name: '其中关联',
        label: '议程 · 其中关联',
        doom: 9,
        text: '',
        backText: '调查员队长必须决定（选择一项）：查找遭遇牌库和弃牌堆，找出一张同志会特工敌人并抽取；或每位调查员受到1点伤害和1点恐惧。'
    }, {
        cardId: '09505',
        stage: 4,
        name: '阴谋阴郁',
        label: '议程 · 阴谋阴郁',
        doom: 7,
        terminal: true,
        text: '',
        backText: '如果是场景1、2或3：→R4。如果是场景4：→R3。'
    }];
    sc.resolutions = {
        R1: {
            key: 'R1',
            text: '戴红手套的男子踉跄后退，有什么东西当啷落地。他沉默地瞪着你，红手套像深红池水一样泛起涟漪。他直起身，融进阴影，压了压帽檐便消失了。\n你们在石棺旁找到一颗红宝石弹珠——正是他此行的目标。渡鸦之眼归你们所有。'
        },
        R2: {
            key: 'R2',
            text: '他停下脚步，似乎被你的问题勾起了兴趣。“……有意思，”他低声说，声音像在试探每个词的声调，“非常有意思。”\n他带你走到地穴尽头的石棺，示意你打开。棺中是一具被遗忘数百年的尸体，眼窝里嵌着一颗假红宝石。你取下水滴状的红宝石，他静静看着，随后像从未存在过一样消失了。\n渡鸦之眼归你们所有。'
        },
        R3: {
            key: 'R3',
            text: '你一路追进塔楼牢房深处，却只看到他掀起石棺、从尸体的眼窝里抠出一颗红宝石弹珠，随后滑回阴影。\n你没能阻止他。渡鸦之眼随他一起消失。你在剧本日志中记下：你们还没有最后一次见到戴红手套的男子。'
        },
        R4: {
            key: 'R4',
            text: '你竭尽全力，却跟丢了戴红手套的男子一伙。更糟的是，你连他们在伦敦究竟想做什么都没弄清。\n你只能回到特拉法加广场，把这少得可怜的情报报告给福林探员。渡鸦之眼仍在他手中。'
        }
    };
    ['R1', 'R2'].forEach(function(k) {
        sc.resolutions[k].result = 'win';
        sc.resolutions[k].chooseBearer = true;
        sc.resolutions[k].apply = function(st, opts) {
            opts = opts || {};
            st.flags.rdKeyEarned = true;
            st.flags.rdTime = (Number(st.flags.rdTime) || 0) + 1;
            var bearer = opts.bearer || (st.inv && st.inv.id) || (players(st)[0] && players(st)[0].id) || null;
            st.flags.rdBearer = bearer;
            var key = (st.keys || []).filter(function(x) { return x.key === EYE_KEY; })[0];
            if (key) {
                key.location = null;
                key.holder = bearer;
                key.bearer = bearer;
                key.requiresStory = null;
            }
            st.flags['rd' + k] = true;
        };
    });
    ['R3', 'R4'].forEach(function(k) {
        sc.resolutions[k].result = 'lose';
        sc.resolutions[k].apply = function(st) {
            st.flags.rdKeyEarned = false;
            st.flags.rdTime = (Number(st.flags.rdTime) || 0) + (k === 'R4' ? 2 : 1);
            var key = (st.keys || []).filter(function(x) { return x.key === EYE_KEY; })[0];
            if (key) {
                key.location = null;
                key.holder = null;
                key.bearer = '戴红手套的男子';
                key.requiresStory = '戴红手套的男子';
            }
        };
    });
    /* ====================== 遭遇牌：猩红阴谋 / 域外来客 / 暗幕 / 疑影 / 怪事 ====================== */
    sc.enemies = {
        rdCrimsonAgentA: {
            card: '09716a',
            name: '同志会特工(A)',
            fight: 1,
            evade: 1,
            health: 1,
            damage: 1,
            horror: 0,
            concealed: 2,
            exposedDiscard: true,
            doom: 1,
            traits: '人形. 同志会',
            text: '隐匿2。强制 - 进入阴影后：在其上放置1毁灭。反应 - 被揭露时：弃掉它。'
        },
        rdCrimsonAgentB: {
            card: '09716b',
            name: '同志会特工(B)',
            fight: 1,
            evade: 1,
            health: 1,
            damage: 1,
            horror: 0,
            concealed: 2,
            exposedDiscard: true,
            doom: 1,
            traits: '人形. 同志会',
            text: '隐匿2。强制 - 进入阴影后：在其上放置1毁灭。反应 - 被揭露时：弃掉它。'
        },
        rdCrimsonAgentC: {
            card: '09716c',
            name: '同志会特工(C)',
            fight: 1,
            evade: 1,
            health: 1,
            damage: 1,
            horror: 0,
            concealed: 2,
            exposedDiscard: true,
            doom: 1,
            traits: '人形. 同志会',
            text: '隐匿2。强制 - 进入阴影后：在其上放置1毁灭。反应 - 被揭露时：弃掉它。'
        },
        rdOutsiderPara: {
            card: '09731',
            name: '超因果实体',
            fight: 3,
            evade: 3,
            health: 2,
            damage: 1,
            horror: 1,
            hunter: true,
            traits: '怪物. 域外',
            text: '猎手。强制 - 与你交战后：查看你牌库顶。若不是弱点，将其置于场外成为“空洞”。'
        },
        rdOutsiderApoc: {
            card: '09732',
            name: '末日预兆',
            fight: 4,
            evade: 2,
            health: 5,
            damage: 1,
            horror: 2,
            traits: '怪物. 域外',
            victory: 1,
            text: '强制 - 入场时：每名调查员选择手牌或游戏区中一张非弱点卡置于场外成为“空洞”。反应 - 被击败时：改为弃掉它，并将至多3张空洞加入其拥有者手牌。'
        }
    };
    Object.keys(sc.enemies).forEach(function(k) {
        var d = sc.enemies[k];
        E.ENEMIES[k] = Object.assign({}, d, {
            key: k,
            cardId: d.card || k
        });
    });

    sc.encounters = [{
        key: 'rdCrimsonAgentA',
        id: '09716a',
        name: '同志会特工(A)',
        quantity: 1
    }, {
        key: 'rdCrimsonAgentB',
        id: '09716b',
        name: '同志会特工(B)',
        quantity: 1
    }, {
        key: 'rdCrimsonAgentC',
        id: '09716c',
        name: '同志会特工(C)',
        quantity: 1
    }, {
        key: 'rdCrimsonConspiracy',
        id: '09717',
        name: '红色阴谋',
        quantity: 2,
        effect: 'rdConspiracy'
    }, {
        key: 'rdDVSaw',
        id: '09724',
        name: '看见阴影',
        quantity: 2,
        effect: 'rdSeeingShadows'
    }, {
        key: 'rdDVFigures',
        id: '09725',
        name: '暗中之影',
        quantity: 2,
        effect: 'rdFigures'
    }, {
        key: 'rdOutsiderPara',
        id: '09731',
        name: '超因果实体',
        quantity: 3
    }, {
        key: 'rdOutsiderApoc',
        id: '09732',
        name: '末日预兆',
        quantity: 1
    }, {
        key: 'rdOutsiderSubstance',
        id: '09733',
        name: '物质拟态',
        quantity: 2,
        effect: 'rdSubstance'
    }, {
        key: 'rdSDKnives',
        id: '09722',
        name: '黑暗中的刀',
        quantity: 2,
        effect: 'rdKnives'
    }, {
        key: 'rdSDUndercover',
        id: '09723',
        name: '卧底',
        quantity: 2,
        effect: 'rdUndercover'
    }, {
        key: 'rdSHPinch',
        id: '09718',
        name: '现实的夹痛',
        quantity: 2,
        effect: 'rdPinch'
    }, {
        key: 'rdSHHeavyRain',
        id: '09719',
        name: '暴雨',
        quantity: 2,
        effect: 'rdHeavyRain'
    }, {
        key: 'rdCCCrypt',
        id: '01167',
        name: '地穴寒意',
        quantity: 2,
        effect: 'rdCryptChill'
    }, {
        key: 'rdCCFog',
        id: '01168',
        name: '遮蔽的浓雾',
        quantity: 2,
        effect: 'rdObscuringFog'
    }, {
        key: 'rdLDLocked',
        id: '01174',
        name: '锁住的门',
        quantity: 2,
        effect: 'rdLockedDoor'
    }, {
        key: 'rdMMShadow',
        id: '01135',
        name: '追猎之影',
        quantity: 3,
        effect: 'rdHuntingShadow'
    }, {
        key: 'rdMMFalse',
        id: '01136',
        name: '错误线索',
        quantity: 2,
        effect: 'rdFalseLead'
    }];

    function cardIdOf(x) {
        if (!x) return '';
        if (typeof x === 'string') return x;
        return String(x.cardId || x.id || x.card || '');
    }

    function isWeakness(id) {
        var c = (E.CARDS || {})[id] || {};
        return /弱点|Weakness/i.test(String(c.type || '')) || /弱点|Weakness/i.test(String(c.subtype || ''));
    }

    function handCards(inv) {
        return (inv.hand || []).map(cardIdOf);
    }

    function hollowOne(st, inv, fromHandOnly) {
        var hand = inv.hand || [];
        for (var i = 0; i < hand.length; i++) {
            var hid = cardIdOf(hand[i]);
            if (isWeakness(hid)) continue;
            var hc = hand.splice(i, 1)[0];
            st.flags.rdHollows.push({
                owner: inv.id,
                cardId: hid,
                name: ((E.CARDS || {})[hid] || {}).name || '未知卡牌'
            });
            log(st, inv.name + '将手牌' + (((E.CARDS || {})[hid] || {}).name || hid) + '置于场外成为空洞。');
            return true;
        }
        if (fromHandOnly) return false;
        var assets = inv.assets || [];
        for (var j = 0; j < assets.length; j++) {
            var aid = cardIdOf(assets[j]);
            if (isWeakness(aid)) continue;
            assets.splice(j, 1);
            st.flags.rdHollows.push({
                owner: inv.id,
                cardId: aid,
                name: ((E.CARDS || {})[aid] || {}).name || '未知卡牌'
            });
            log(st, inv.name + '将游戏区卡牌' + (((E.CARDS || {})[aid] || {}).name || aid) + '置于场外成为空洞。');
            return true;
        }
        return false;
    }

    function restoreHollows(st, inv, n) {
        var list = (st.flags.rdHollows || []).filter(function(h) {
            return h.owner === inv.id;
        }).slice(0, n);
        list.forEach(function(h) {
            inv.hand = inv.hand || [];
            inv.hand.push(h.cardId);
            st.flags.rdHollows = st.flags.rdHollows.filter(function(x) {
                return x !== h;
            });
            log(st, inv.name + '将空洞' + h.name + '收回手牌。');
        });
    }

    function openRestoreHollows(st, n) {
        var list = st.flags.rdHollows || [];
        if (!list.length) return;
        st.flags.rdRestoreHollowLeft = Math.min(Number(n) || 0, list.length);
        openNextRestoreHollow(st);
    }

    function openNextRestoreHollow(st) {
        var list = st.flags.rdHollows || [];
        var left = Number(st.flags.rdRestoreHollowLeft) || 0;
        if (!list.length || left <= 0) {
            st.flags.rdRestoreHollowLeft = 0;
            return;
        }
        var opts = list.map(function(h, i) {
            var owner = (st.players || []).filter(function(p) {
                return String(p.id) === String(h.owner);
            })[0];
            return {
                key: 'r' + i,
                label: h.name + '（' + (owner ? owner.name : '未知调查员') + '的空洞）'
            };
        });
        opts.push({
            key: 'stop',
            label: '不再归还（剩余 ' + left + ' 个名额）'
        });
        st.pendingChoice = {
            id: 'rdRestoreHollow',
            inv: st.inv && st.inv.id,
            invName: st.inv && st.inv.name,
            title: '末日预兆',
            text: '选择至多3张场外空洞，将其加入拥有者手牌。你还可以再归还 ' + left + ' 张。',
            data: {},
            options: opts
        };
    }

    function openNextHollowChoice(st) {
        var q = st.flags.rdHollowQueue || [];
        while (q.length) {
            var inv = q.shift();
            if (!inv) continue;
            var opts = [];
            (inv.hand || []).forEach(function(c, i) {
                var id = cardIdOf(c);
                if (isWeakness(id)) return;
                opts.push({
                    key: 'h' + i,
                    label: '手牌：' + (((E.CARDS || {})[id] || {}).name || id)
                });
            });
            (inv.assets || []).forEach(function(a, i) {
                var id = cardIdOf(a);
                if (isWeakness(id)) return;
                opts.push({
                    key: 'a' + i,
                    label: '资产：' + (((E.CARDS || {})[id] || {}).name || id)
                });
            });
            if (!opts.length) continue;
            st.flags.rdHollowQueue = q;
            st.pendingChoice = {
                id: 'rdHollowChoice',
                inv: inv.id,
                invName: inv.name,
                title: '末日预兆',
                text: '选择1张非弱点手牌或你控制的一个资产，将其置于场外成为空洞。',
                data: {},
                options: opts
            };
            return;
        }
        st.flags.rdHollowQueue = [];
    }

    function drawSurge(st, inv) {
        if (H.drawEncounter) H.drawEncounter(st, rng, inv, {});
    }

    function removeThreat(inv, id, cardId) {
        inv.threats = (inv.threats || []).filter(function(t) {
            return !((id && t.id === id) || (!id && t.cardId === cardId));
        });
    }

    function addDecoyAt(st, locId) {
        if (!locId) return;
        var m = {
            uid: 'rdm' + (st.flags.rdMiniSeq = (Number(st.flags.rdMiniSeq) || 0) + 1),
            kind: 'decoy',
            enemyKey: null,
            loc: locId
        };
        st.flags.rdMinis.push(m);
        addMiniAsset(st, m);
        log(st, loc(st, locId).name + '新增1张诱饵迷你卡。');
    }

    function addExtraEncounters(st) {
        if (st.flags.rdExtraAdded) return;
        st.flags.rdExtraAdded = true;
        var extra = st.flags.rdExtraEncounters || [];
        st.encounter.deck = (st.encounter.deck || []).concat(extra);
        for (var i = st.encounter.deck.length - 1; i > 0; i--) {
            var j = Math.floor(rng() * (i + 1));
            var t = st.encounter.deck[i];
            st.encounter.deck[i] = st.encounter.deck[j];
            st.encounter.deck[j] = t;
        }
        st.flags.rdExtraEncounters = [];
        log(st, '猩红阴谋与域外来客遭遇组洗入遭遇牌库。');
    }

    function shuffleEncounter(st) {
        var deck = st.encounter && st.encounter.deck;
        if (!deck || !deck.length) return;
        for (var i = deck.length - 1; i > 0; i--) {
            var j = Math.floor(rng() * (i + 1));
            var t = deck[i];
            deck[i] = deck[j];
            deck[j] = t;
        }
    }

    function removeEncounterCopy(st, key) {
        if (!st.encounter) return;
        ['deck', 'discard'].forEach(function(area) {
            var arr = st.encounter[area] || [];
            for (var i = 0; i < arr.length; i++) {
                if (arr[i] && arr[i].key === key) {
                    arr.splice(i, 1);
                    return;
                }
            }
        });
    }

    /* 从遭遇牌库/弃牌堆找出一张同志会特工并抽取；抽到的卡从原区域移除，
       避免之后抽遭遇牌时出现第二张同名特工。 */
    function drawAgentFromEncounter(st, atLoc) {
        var keys = ['rdCrimsonAgentA', 'rdCrimsonAgentB', 'rdCrimsonAgentC'];
        var found = null;
        ['deck', 'discard'].forEach(function(area) {
            var arr = (st.encounter && st.encounter[area]) || [];
            for (var i = 0; i < arr.length && !found; i++) {
                if (arr[i] && keys.indexOf(arr[i].key) >= 0) found = arr[i].key;
            }
        });
        if (!found) {
            shuffleEncounter(st);
            return null;
        }
        var key = found;
        st.flags.rdUsedAgents = st.flags.rdUsedAgents || [];
        if (!st.flags.rdUsedAgents.includes(key)) st.flags.rdUsedAgents.push(key);
        removeEncounterCopy(st, key);
        if (H.spawnEnemy) H.spawnEnemy(st, key, atLoc || STREET);
        shuffleEncounter(st);
        return key;
    }

    function openPinchDiscard(st, inv, n) {
        var hand = inv.hand || [];
        if (!hand.length || n <= 0) return;
        st.pendingChoice = {
            id: 'rdPinchDiscard',
            inv: inv.id,
            invName: inv.name,
            title: '现实的夹痛',
            text: '选择并弃掉' + n + '张手牌。',
            data: {
                n: n
            },
            options: hand.map(function(c, i) {
                var id = cardIdOf(c),
                    nm = ((E.CARDS || {})[id] || {}).name || id;
                return {
                    key: 'h' + i,
                    label: nm
                };
            })
        };
    }

    function openHeavyRain(st, inv, n) {
        if (n <= 0) return;
        var hasClue = (Number(inv.clues) || 0) > 0;
        st.pendingChoice = {
            id: 'rdHeavyRain',
            inv: inv.id,
            invName: inv.name,
            title: '暴雨',
            text: '你还有' + n + '点失败差额。每次选择承受1点恐惧，或将1条线索放到你所在地点。',
            data: {
                n: n
            },
            options: [{
                key: 'horror',
                label: '承受1点恐惧'
            }].concat(hasClue ? [{
                key: 'clue',
                label: '放1条线索到地点'
            }] : [])
        };
    }

    /* 09501 剧本参考卡 [elder_thing]：检定失败后，要么花1线索，要么在阴影中的
       一名敌人上放1毁灭。只列出当前可执行的选项。 */
    function openElderThing(st, inv) {
        if (!inv || st.phase === 'ended') return;
        var sh = (st.flags.rdShadows || [])[0] || null;
        var opts = [];
        if ((Number(inv.clues) || 0) > 0) opts.push({
            key: 'clue',
            label: '花费1线索'
        });
        if (sh) opts.push({
            key: 'doom',
            label: '在阴影中的' + sh.name + '上放1毁灭'
        });
        if (!opts.length) return;
        st.pendingChoice = {
            id: 'rdElderThing',
            inv: inv.id,
            invName: inv.name,
            title: '古老的存在',
            text: '检定失败：你必须选择一项。',
            data: {},
            options: opts
        };
    }
    E.registerEncounterEffect && E.registerEncounterEffect('rdConspiracy', function(st, card, rnd, inv) {
        var sh = (st.flags.rdShadows || [])[0];
        if (sh) {
            sh.doom = (Number(sh.doom) || 0) + 1;
            log(st, '红色阴谋：在阴影中的' + sh.name + '上放置1毁灭。');
            return;
        }
        var key = drawAgentFromEncounter(st, STREET);
        if (key) log(st, '红色阴谋：从遭遇牌库找出同志会特工并抽取。');
        else log(st, '红色阴谋：遭遇牌库与弃牌堆中没有剩余的同志会特工。');
    });
    E.registerEncounterEffect && E.registerEncounterEffect('rdPinch', function(st, card, rnd, inv) {
        if (!inv) return;
        if ((Number(inv.clues) || 0) >= 1) {
            st.pendingChoice = {
                id: 'rdPinch',
                inv: inv.id,
                invName: inv.name,
                title: '现实的夹痛',
                text: '选择一项：花费1线索，或弃掉一半手牌（向上取整）。',
                options: [{
                    key: 'clue',
                    label: '花费1线索'
                }, {
                    key: 'hand',
                    label: '弃掉一半手牌'
                }]
            };
        } else {
            openPinchDiscard(st, inv, Math.ceil((inv.hand || []).length / 2));
        }
    });
    E.registerEncounterEffect && E.registerEncounterEffect('rdHeavyRain', function(st, card, rnd, inv) {
        if (!inv) return;
        H.runTestThen(st, 'will', 3, rng, {
            inv: inv
        }, function(ok, res) {
            if (ok) return {
                text: '暴雨：检定成功。'
            };
            openHeavyRain(st, inv, Math.abs(Number(res && res.successBy) || 1));
            return {
                text: '暴雨：检定失败。'
            };
        });
    });
    E.registerEncounterEffect && E.registerEncounterEffect('rdKnives', function(st, card, rnd, inv) {
        inv.threats = inv.threats || [];
        if (inv.threats.some(function(t) {
                return t.cardId === '09722';
            })) {
            drawSurge(st, inv);
            return;
        }
        inv.threats.push({
            id: 'rdKnives',
            cardId: '09722',
            name: '黑暗中的刀',
            rdKnives: true,
            noAction: true,
            noActionLabel: '回合结束：敏捷(3)弃掉',
            text: '强制 - 你揭露诱饵后：受到2点伤害（每轮限一次）。强制 - 你的回合结束时：敏捷(3)，成功则弃掉。'
        });
        log(st, '黑暗中的刀进入' + inv.name + '的威胁区。');
    });
    E.registerEncounterEffect && E.registerEncounterEffect('rdSeeingShadows', function(st, card, rnd, inv) {
        inv.threats = inv.threats || [];
        if (inv.threats.some(function(t) {
                return t.cardId === '09724';
            })) {
            drawSurge(st, inv);
            return;
        }
        inv.threats.push({
            id: 'rdSeeingShadows',
            cardId: '09724',
            name: '看见阴影',
            rdSeeing: true,
            type: 'discardActions',
            cost: 2,
            actionLabel: '[行动][行动]：弃掉',
            text: '强制 - 你在有隐匿迷你卡的地点检定失败后：受到1点恐惧。'
        });
        log(st, '看见阴影进入' + inv.name + '的威胁区。');
    });
    E.registerEncounterEffect && E.registerEncounterEffect('rdFigures', function(st, card, rnd, inv) {
        if (!(st.flags.rdShadows || []).length) {
            drawSurge(st, inv);
            return;
        }
        st.pendingChoice = {
            id: 'rdFigures',
            inv: inv.id,
            invName: inv.name,
            title: '暗中之影',
            text: '选择一项：阴影中每个敌人攻击你，或每名调查员失去1个行动。',
            options: [{
                key: 'attack',
                label: '阴影敌人各攻击一次'
            }, {
                key: 'actions',
                label: '每名调查员失去1行动'
            }]
        };
    });
    E.registerEncounterEffect && E.registerEncounterEffect('rdUndercover', function(st, card, rnd, inv) {
        if (!inv) return;
        if (!(st.flags.rdShadows || []).length) {
            drawSurge(st, inv);
            return;
        }
        var stat = H.totalStat(st, inv, 'int') >= H.totalStat(st, inv, 'agi') ? 'int' : 'agi';
        H.runTestThen(st, stat, 4, rng, {
            inv: inv
        }, function(ok) {
            if (ok) return {
                text: '卧底：检定成功。'
            };
            var target = null,
                max = -1;
            ALL_LOCS.forEach(function(id) {
                var n = miniAt(st, id).length;
                if (n > max) {
                    max = n;
                    target = id;
                }
            });
            if (target) addDecoyAt(st, target);
            return {
                text: '卧底：失败，在最密集的隐匿卡地点加入1张诱饵。'
            };
        });
    });
    E.registerEncounterEffect && E.registerEncounterEffect('rdSubstance', function(st, card, rnd, inv) {
        if (!inv) return;
        var hollows = (st.flags.rdHollows || []).filter(function(h) {
            return h.owner === inv.id;
        });
        var discardedAny = false;
        hollows.forEach(function(h) {
            var n = 0;
            var hand = inv.hand || [];
            for (var i = hand.length - 1; i >= 0; i--) {
                if (cardIdOf(hand[i]) === h.cardId) {
                    hand.splice(i, 1);
                    n++;
                }
            }
            var assets = inv.assets || [];
            for (var j = assets.length - 1; j >= 0; j--) {
                if (cardIdOf(assets[j]) === h.cardId) {
                    assets.splice(j, 1);
                    n++;
                }
            }
            if (n > 0) {
                discardedAny = true;
                H.takeDamage(st, inv, 1);
                H.takeHorror(st, inv, 1);
                log(st, '物质拟态：弃掉' + n + '张' + h.name + '，受到1伤1恐。');
            }
        });
        if (!discardedAny) hollowOne(st, inv, false);
    });
    E.registerEncounterEffect && E.registerEncounterEffect('rdCryptChill', function(st, card, rnd, inv) {
        if (!inv) return;
        H.runTestThen(st, 'will', 4, rng, {
            inv: inv
        }, function(ok) {
            if (ok) return {
                text: '地穴寒意：检定成功。'
            };
            var assets = (inv.assets || []).map(function(a, i) {
                return {
                    i: i,
                    id: cardIdOf(a)
                };
            }).filter(function(x) {
                return !isWeakness(x.id);
            });
            if (!assets.length) {
                H.takeDamage(st, inv, 2);
                return {
                    text: '没有资产可弃，受到2点伤害。'
                };
            }
            st.pendingChoice = {
                id: 'rdCryptChill',
                inv: inv.id,
                invName: inv.name,
                title: '地穴寒意',
                text: '选择并弃掉1个资产；若无法，改为受到2点伤害。',
                options: assets.map(function(x) {
                    var nm = ((E.CARDS || {})[x.id] || {}).name || x.id;
                    return {
                        key: 'a' + x.i,
                        label: nm
                    };
                })
            };
            return {
                text: '地穴寒意：失败，选择一个资产弃掉。'
            };
        });
    });
    E.registerEncounterEffect && E.registerEncounterEffect('rdObscuringFog', function(st, card, rnd, inv) {
        if (!inv) return;
        var l = loc(st, inv.location);
        if (!l) return;
        if (l.rdFog) {
            drawSurge(st, inv);
            return;
        }
        l.rdFog = true;
        l.shroud = (Number(l.shroud) || 0) + 2;
        log(st, '遮蔽的浓雾附在' + l.name + '：隐蔽值+2。');
    });
    E.registerEncounterEffect && E.registerEncounterEffect('rdLockedDoor', function(st, card, rnd, inv) {
        var pool = Object.keys(st.locations || {}).filter(function(id) {
            var l = st.locations[id];
            return l && l.inPlay !== false && !l.lockedDoor;
        }).sort(function(a, b) {
            return (Number(st.locations[b].clues) || 0) - (Number(st.locations[a].clues) || 0);
        });
        if (!pool.length) {
            if (inv) drawSurge(st, inv);
            return;
        }
        var l = st.locations[pool[0]];
        l.lockedDoor = true;
        l.noInvestigate = true;
        log(st, '锁住的门附在' + l.name + '：该地点不能被调查。');
    });
    E.registerEncounterEffect && E.registerEncounterEffect('rdHuntingShadow', function(st, card, rnd, inv) {
        if (!inv) return;
        st.pendingChoice = {
            id: 'rdHuntingShadow',
            inv: inv.id,
            invName: inv.name,
            title: '追猎之影（险境）',
            text: '选择一项：花费1线索，或受到2点伤害。',
            options: [{
                key: 'clue',
                label: '花费1线索'
            }, {
                key: 'damage',
                label: '受到2点伤害'
            }]
        };
    });
    E.registerEncounterEffect && E.registerEncounterEffect('rdFalseLead', function(st, card, rnd, inv) {
        if (!inv) return;
        if ((Number(inv.clues) || 0) <= 0) {
            drawSurge(st, inv);
            return;
        }
        H.runTestThen(st, 'int', 4, rng, {
            inv: inv
        }, function(ok, res) {
            if (ok) return {
                text: '错误线索：检定成功。'
            };
            var n = Math.min(Number(inv.clues) || 0, Math.abs(Number(res && res.successBy) || 1));
            var l = loc(st, inv.location);
            if (l) {
                l.clues = (Number(l.clues) || 0) + n;
                inv.clues -= n;
                log(st, '错误线索：将' + n + '条线索放到' + l.name + '。');
            }
            return {
                text: '错误线索：检定失败。'
            };
        });
    }); /* 敌人入场后的强制与隐匿转换。 */
    sc.hooks.enemySpawned = function(st, p) {
        var e = p && p.enemy;
        if (!e) return;
        if (String(e.cardId) === '09732') {
            st.flags.rdHollowQueue = players(st).slice();
            openNextHollowChoice(st);
        }
        if (String(e.cardId) === '09731') e.rdPara = true;
        if (!e.concealed || e.rdAlreadyConcealed) return;
        e.rdAlreadyConcealed = true;
        st.enemies = (st.enemies || []).filter(function(x) {
            return x.id !== e.id;
        });
        (st.players || []).forEach(function(pl) {
            pl.engagedWith = (pl.engagedWith || []).filter(function(id) {
                return id !== e.id;
            });
        });
        var x = e.concealedPerInvestigator ? Number(e.concealed) * countP(st) : Number(e.concealed);
        var isAgent = String(e.cardId).indexOf('09716') === 0;
        var sh = {
            id: e.id + 's',
            shadowKey: 'rdsh' + (st.flags.rdShadowSeq = (Number(st.flags.rdShadowSeq) || 0) + 1),
            key: e.key,
            cardId: e.cardId,
            name: e.name,
            fight: e.fight,
            evade: e.evade,
            health: e.health,
            maxHealth: e.maxHealth,
            damage: e.damage,
            horror: e.horror,
            traits: e.traits,
            victory: e.victory,
            retaliate: e.retaliate,
            concealed: x,
            concealedPerInvestigator: false,
            exposedDiscard: isAgent,
            doom: isAgent ? 1 : 0
        };
        st.flags.rdShadows.push(sh);
        addShadowAsset(st, sh);
        placeMiniCards(st, sh, x);
        log(st, e.name + '改而进入阴影' + (isAgent ? '，并在其上放置1毁灭' : '') + '。');
    };
    sc.hooks.enemyEngaged = function(st, p) {
        if (!p || !p.enemy) return;
        var e = p.enemy;
        if (Number(e.cardId) === 9731 || String(e.cardId) === '09731') {
            var inv = p.inv || st.inv;
            if (inv && inv.deck && inv.deck.length) {
                var top = cardIdOf(inv.deck[0]);
                if (!isWeakness(top)) {
                    inv.deck.shift();
                    st.flags.rdHollows.push({
                        owner: inv.id,
                        cardId: top,
                        name: ((E.CARDS || {})[top] || {}).name || '未知卡牌'
                    });
                    log(st, '超因果实体交战：牌库顶' + (((E.CARDS || {})[top] || {}).name || top) + '成为空洞。');
                } else {
                    log(st, '超因果实体交战：牌库顶是弱点，留在原处。');
                }
            }
        }
        if (String(e.cardId) === '09518') {
            st.flags.rdEngagedRG = true;
            if (st.act.stage === 2 && H.checkAct) H.checkAct(st);
        }
    };
    sc.hooks.enemyDefeated = function(st, p) {
        if (!p || !p.enemy) return;
        var e = p.enemy;
        if (String(e.cardId) === '09732') {
            openRestoreHollows(st, 3);
            st.enemies = (st.enemies || []).filter(function(x) {
                return x.id !== e.id;
            });
        }
        if (String(e.cardId) === '09518' && st.act.stage === 4) {
            st.flags.rdR1 = true;
            addRgToVictory(st, e);
            log(st, '戴红手套的男子被击败，他掉落了某样东西。');
            if (H.checkAct) H.checkAct(st);
        }
    }; /* 卡牌效果选择与逐点结算。 */
    sc.hooks.choiceResolved = function(st, p) {
        if (!p) return;
        var chooser = (st.players || []).filter(function(x) {
            return String(x.id) === String(p.inv);
        })[0] || st.inv;
        if (p.id === 'rdBigBenMini') {
            var bbUid = String(p.choice || '').replace(/^m:/, '');
            var bbMini = miniByUid(st, bbUid);
            if (!bbMini || !chooser) return;
            testThen(st, chooser, 'agility', 2, function(ok) {
                if (!ok) {
                    H.takeHorror(st, chooser, 1);
                    log(st, '大本钟：失败，受到1点恐惧。');
                    return { text: '大本钟：失败，受到1点恐惧。' };
                }
                log(st, '大本钟：你看清了那张迷你卡——' + miniLabel(bbMini) + '。');
                return { text: '你窥见了迷你卡的真面目（未揭露）。' };
            });
            return;
        }
        if (p.id === 'rdAbbeyLoc') {
            var abLoc = String(p.choice || '').replace(/^l:/, '');
            if (!abLoc || !chooser) return;
            testThen(st, chooser, 'will', 1, function(ok, res) {
                if (!ok) return { text: '教堂里的人什么也不肯说。' };
                var abN = Math.max(0, Number(res && res.successBy) || 0);
                var abMs = miniAt(st, abLoc).slice(0, abN);
                log(st, '威斯敏斯特教堂：你查看了' + (loc(st, abLoc) ? loc(st, abLoc).name : '') + '的'
                    + (abMs.length ? abMs.map(miniLabel).join('、') : '0张迷你卡') + '。');
                return { text: '你从信徒口中问出了几张迷你卡的底细。' };
            });
            return;
        }
        if (p.id === 'rdStatChoice') {
            var scStat = String(p.choice || '').replace(/^s:/, '');
            var scKind = (p.data && p.data.kind) || '';
            var scDiff = Number(p.data && p.data.difficulty) || 5;
            if (!chooser || ['will', 'int', 'combat', 'agi'].indexOf(scStat) < 0) return;
            testThen(st, chooser, scStat, scDiff, function(ok) {
                if (scKind === 'bridge') {
                    if (!ok) return { text: '雨中的泰晤士河没有给出答案。' };
                    enter(st, GATE);
                    return { text: '你找到了一条水路：叛徒之门进入游戏。' };
                }
                if (scKind === 'gate') {
                    if (!ok) {
                        H.takeDamage(st, chooser, 1);
                        return { text: '叛徒之门：失败，受到1点伤害。' };
                    }
                    reveal(st, TOWER);
                    return { text: '你从水门潜入，伦敦塔已揭示。' };
                }
                if (scKind === 'rg') {
                    if (!ok) return { text: '他不为所动。' };
                    addRgParleyResource(st, rgEnemy(st), chooser);
                    return { text: '审问成功：在红手套身上放置1资源。' };
                }
                return { text: '检定完成。' };
            });
            return;
        }
        if (p.id === 'rdAgenda3') {
            if (p.choice === 'agent') {
                var key = drawAgentFromEncounter(st, st.inv.location);
                if (key) log(st, '其中关联：从遭遇牌库找出同志会特工并抽取。');
                else log(st, '其中关联：没有剩余的同志会特工可抽取。');
            } else {
                players(st).forEach(function(pl) {
                    H.takeDamage(st, pl, 1);
                    H.takeHorror(st, pl, 1);
                });
            }
            return;
        }
        if (p.id === 'rdPinch') {
            if (p.choice === 'clue') {
                st.inv.clues = Math.max(0, (Number(st.inv.clues) || 0) - 1);
                return;
            }
            openPinchDiscard(st, st.inv, Math.ceil((st.inv.hand || []).length / 2));
            return;
        }
        if (p.id === 'rdPinchDiscard') {
            var idx = Number(String(p.choice || '').replace('h', ''));
            if (!isNaN(idx) && st.inv.hand && idx < st.inv.hand.length) {
                var disc = st.inv.hand.splice(idx, 1)[0];
                log(st, '现实的夹痛：弃掉' + (((E.CARDS || {})[cardIdOf(disc)] || {}).name || '一张手牌') + '。');
            }
            if (Number(p.data && p.data.n) > 1) openPinchDiscard(st, st.inv, Number(p.data.n) - 1);
            return;
        }
        if (p.id === 'rdHeavyRain') {
            if (p.choice === 'clue' && (Number(st.inv.clues) || 0) > 0) {
                st.inv.clues -= 1;
                var hl = loc(st, st.inv.location);
                if (hl) hl.clues = (Number(hl.clues) || 0) + 1;
                log(st, '暴雨：将1条线索放到' + (hl ? hl.name : '地点') + '。');
            } else {
                H.takeHorror(st, st.inv, 1);
            }
            if (Number(p.data && p.data.n) > 1) openHeavyRain(st, st.inv, Number(p.data.n) - 1);
            return;
        }
        if (p.id === 'rdElderThing') {
            var ei = (st.players || []).filter(function(x) {
                return String(x.id) === String(p.inv);
            })[0] || st.inv;
            if (p.choice === 'clue') {
                if ((Number(ei.clues) || 0) > 0) {
                    ei.clues -= 1;
                    log(st, '古老的存在：花费1线索。');
                }
            } else if (p.choice === 'doom') {
                var esh = (st.flags.rdShadows || [])[0];
                if (esh) {
                    esh.doom = (Number(esh.doom) || 0) + 1;
                    log(st, '古老的存在：在阴影中的' + esh.name + '上放置1毁灭。');
                }
            }
            return;
        }
        if (p.id === 'rdRestoreHollow') {
            if (p.choice === 'stop') {
                st.flags.rdRestoreHollowLeft = 0;
                return;
            }
            var rhList = st.flags.rdHollows || [];
            var rhIdx = Number(String(p.choice || '').replace(/^r/, ''));
            if (!isNaN(rhIdx) && rhIdx >= 0 && rhIdx < rhList.length) {
                var rh = rhList[rhIdx];
                var rhOwner = (st.players || []).filter(function(x) {
                    return String(x.id) === String(rh.owner);
                })[0];
                if (rhOwner) {
                    rhOwner.hand = rhOwner.hand || [];
                    rhOwner.hand.push(rh.cardId);
                    st.flags.rdHollows = st.flags.rdHollows.filter(function(x) {
                        return x !== rh;
                    });
                    log(st, rhOwner.name + '将空洞' + rh.name + '收回手牌。');
                }
                st.flags.rdRestoreHollowLeft = Math.max(0, (Number(st.flags.rdRestoreHollowLeft) || 0) - 1);
            }
            openNextRestoreHollow(st);
            return;
        }
        if (p.id === 'rdHollowChoice') {
            var hi = (st.players || []).filter(function(x) {
                return String(x.id) === String(p.inv);
            })[0] || st.inv;
            var hk = String(p.choice || '');
            var idx = Number(hk.slice(1));
            if (hk[0] === 'h' && hi.hand && idx < hi.hand.length) {
                var hc = hi.hand.splice(idx, 1)[0];
                var hid = cardIdOf(hc);
                st.flags.rdHollows.push({
                    owner: hi.id,
                    cardId: hid,
                    name: ((E.CARDS || {})[hid] || {}).name || '未知卡牌'
                });
                log(st, hi.name + '将手牌' + (((E.CARDS || {})[hid] || {}).name || hid) + '置于场外成为空洞。');
            } else if (hk[0] === 'a' && hi.assets && idx < hi.assets.length) {
                var ha = hi.assets.splice(idx, 1)[0];
                var haId = cardIdOf(ha);
                st.flags.rdHollows.push({
                    owner: hi.id,
                    cardId: haId,
                    name: ((E.CARDS || {})[haId] || {}).name || '未知卡牌'
                });
                log(st, hi.name + '将资产' + (((E.CARDS || {})[haId] || {}).name || haId) + '置于场外成为空洞。');
            }
            openNextHollowChoice(st);
            return;
        }
        if (p.id === 'rdFigures') {
            if (p.choice === 'attack') {
                (st.flags.rdShadows || []).forEach(function(e) {
                    shadowAttacks(st, st.inv, e);
                });
            } else {
                players(st).forEach(function(pl) {
                    pl.actions = Math.max(0, (Number(pl.actions) == null ? 3 : Number(pl.actions)) - 1);
                });
                log(st, '暗中之影：每名调查员失去1个行动。');
            }
            return;
        }
        if (p.id === 'rdCryptChill') {
            var ai = Number(String(p.choice || '').replace('a', ''));
            if (!isNaN(ai) && st.inv.assets && ai < st.inv.assets.length) {
                var as = st.inv.assets.splice(ai, 1)[0];
                log(st, '地穴寒意：弃掉' + (((E.CARDS || {})[cardIdOf(as)] || {}).name || '一个资产') + '。');
            }
            return;
        }
        if (p.id === 'rdHuntingShadow') {
            if (p.choice === 'clue') {
                if ((Number(st.inv.clues) || 0) > 0) st.inv.clues -= 1;
                else H.takeDamage(st, st.inv, 2);
            } else H.takeDamage(st, st.inv, 2);
            return;
        }
    }; /* 失败检定/成功调查的全局强制。 */
    E.registerHook && E.registerHook('testResolved', function(st, ctx) {
        if (!st || st.scenario !== 'oa_09501' || !ctx || !ctx.inv) return;
        var inv = ctx.inv,
            l = loc(st, inv.location);
        if (ctx.success) {
            if (l && l.rdFog && String(ctx.stat) === 'int') {
                l.rdFog = false;
                l.shroud = Math.max(0, (Number(l.shroud) || 0) - 2);
                log(st, '遮蔽的浓雾散去。');
            }
            return;
        }
        if (l && hasMini(st, l.id) && (inv.threats || []).some(function(t) {
                return t.rdSeeing;
            })) {
            H.takeHorror(st, inv, 1);
            log(st, '看见阴影：在有隐匿卡的地点检定失败，受到1点恐惧。');
        }
        if (ctx.token === 'elder_thing') openElderThing(st, inv);
    }); /* 回合结束威胁：黑暗中的刀。 */
    sc.hooks.playerTurnEnd = function(st, p) {
        if (!p || !p.inv) return;
        var inv = p.inv;
        towerEndTurn(st, inv);
        var threat = (inv.threats || []).filter(function(t) {
            return t.rdKnives;
        })[0];
        if (threat) {
            H.runTestThen(st, 'agility', 3, rng, {
                inv: inv
            }, function(ok) {
                if (ok) {
                    removeThreat(inv, 'rdKnives');
                    log(st, '黑暗中的刀：成功挣脱，弃掉。');
                }
                return {
                    text: '黑暗中的刀：回合结束检定。'
                };
            });
        }
    };
    sc.setup = function(st) {
        st.flags = st.flags || {};
        st.storyAssets = st.storyAssets || [];
        st.keys = st.keys || [];
        st.flags.rdMinis = [];
        st.flags.rdShadows = [];
        st.flags.rdMiniSeq = 0;
        st.flags.rdShadowSeq = 0;
        st.flags.rdTime = Number(st.flags.rdPreambleTime) || 0;
        if (st.flags.rdTime) {
            log(st, '序章' + (st.flags.rdPreambleRoute === 'backup' ? '“带后援”' : '“独自赴约”') + '：在战役日志标记' + st.flags.rdTime + '时间。');
        }
        st.flags.rdEngagedRG = false;
        st.flags.rdR1 = false;
        st.flags.rdR2 = false;
        st.flags.rdKeyEarned = false;
        st.flags.rdAbbeyUsed = false;
        st.flags.rdTowerLog = false;
        st.flags.rdHollows = [];
        st.flags.rdUsedAgents = [];
        st.flags.rdExtraAdded = false;
        st.flags.rdExtraEncounters = [];
        // 引擎只把每个遭遇条目放一张牌库；这里按官方数量展开副本。
        if (st.encounter && st.encounter.deck) {
            var qmap = {};
            (sc.encounters || []).forEach(function(e) { qmap[e.key] = Number(e.quantity) || 1; });
            var expanded = [];
            st.encounter.deck.forEach(function(c) {
                var n = qmap[c.key] || 1;
                for (var qi = 0; qi < n; qi++) expanded.push(c);
            });
            st.encounter.deck = expanded;
        }
        // 官方设置：猩红阴谋与域外来客先放在一边，第二幕/密谋2推进时才洗入。
        if (st.encounter && st.encounter.deck) {
            st.flags.rdExtraEncounters = st.encounter.deck.filter(function(c) {
                return /^rd(Crimson|Outsider)/.test(String((c && c.key) || ''));
            });
            st.encounter.deck = st.encounter.deck.filter(function(c) {
                return !/^rd(Crimson|Outsider)/.test(String((c && c.key) || ''));
            });
        }
        sc.locations = {};
        var defs = {};
        defs[STREET] = {
            name: '雨中伦敦街道',
            code: '09510',
            clues: 2,
            shroud: 1,
            x: 34,
            y: 50,
            traits: '伦敦. 街道',
            text: '雨中伦敦街道获得+当前场景编号的隐蔽值。\n强制 - 如果此地点没有线索：补充线索直到有每名调查员1条线索。\n行动：撤退。'
        };
        defs[BEN] = {
            name: '大本钟',
            code: '09511',
            clues: 1,
            shroud: 4,
            x: 52,
            y: 26,
            traits: '伦敦. 地标'
        };
        defs[ABBEY] = {
            name: '威斯敏斯特教堂',
            code: '09512',
            clues: 1,
            shroud: 1,
            x: 50,
            y: 70,
            traits: '伦敦. 地标'
        };
        defs[GARDENS] = {
            name: '肯辛顿花园',
            code: '09513',
            clues: 1,
            shroud: 2,
            x: 67,
            y: 38,
            traits: '伦敦. 公园'
        };
        defs[BRIDGE] = {
            name: '伦敦塔桥',
            code: '09514',
            clues: 1,
            shroud: 2,
            x: 76,
            y: 54,
            traits: '伦敦. 地标'
        };
        defs[GATE] = {
            name: '叛徒之门',
            code: '09515',
            clues: 1,
            shroud: 4,
            x: 76,
            y: 76,
            traits: '伦敦. 地标'
        };
        defs[TOWER] = {
            name: '伦敦塔',
            code: '09516',
            clues: 1,
            shroud: 3,
            x: 86,
            y: 68,
            traits: '伦敦. 地标',
            enterCostClues: 2,
            enterCostFrom: [BRIDGE],
            text: '从伦敦塔桥进入时，作为额外费用，塔桥的调查员必须共同花费每名调查员2条线索。'
        };
        defs[PRISON] = {
            name: '塔楼牢房',
            code: '09517',
            clues: 2,
            shroud: 4,
            x: 92,
            y: 88,
            traits: '伦敦. 地标. 密室'
        };
        ALL_LOCS.forEach(function(id) {
            var d = defs[id];
            var l = {
                id: id,
                name: d.name,
                code: d.code,
                cardCode: d.code,
                clues: 0,
                clues0: 0,
                shroud: d.shroud,
                traits: d.traits,
                revealed: false,
                inPlay: false,
                links: [],
                x: d.x,
                y: d.y,
                victory: 0,
                cluesPerInvestigator: true,
                enterCostClues: d.enterCostClues,
                enterCostFrom: d.enterCostFrom,
                text: d.text || ''
            }; /* 线索按每名调查员结算；雨中伦敦街道与塔楼牢房为2/人，其余1/人。 */
            l.clues = (Number(d.clues) || 0) * countP(st);
            l.clues0 = l.clues;
            if (id === BEN || id === GARDENS || id === PRISON) l.victory = 1;
            st.locations[id] = l;
        }); /* 官方连接符号：街道连三处序章地点与塔桥；大本钟/教堂互通；塔桥连叛徒之门与伦敦塔；牢房只连伦敦塔。 */
        var pairs = [
            [STREET, GARDENS],
            [STREET, ABBEY],
            [STREET, BEN],
            [STREET, BRIDGE],
            [BEN, ABBEY],
            [BRIDGE, GATE],
            [BRIDGE, TOWER],
            [GATE, TOWER],
            [TOWER, PRISON]
        ];
        pairs.forEach(function(p) {
            var a = st.locations[p[0]],
                b = st.locations[p[1]];
            if (!a.links) a.links = [];
            if (!b.links) b.links = [];
            if (a.links.indexOf(p[1]) < 0) a.links.push(p[1]);
            if (b.links.indexOf(p[0]) < 0) b.links.push(p[0]);
        });
        st.locations[STREET].inPlay = true;
        st.locations[STREET].revealed = true;
        players(st).forEach(function(p) {
            p.location = STREET;
        });
        st.inv.location = STREET;
        st.keys.push({
            key: EYE_KEY,
            cardId: EYE_KEY,
            label: '渡鸦之眼',
            location: null,
            holder: null,
            requiresStory: '戴红手套的男子',
            text: '快速：在一次位于你所在地点的技能检定期间，检定者将其基础技能值设为4，然后翻至不稳定面。'
        });
        log(st, '设置：仅雨中伦敦街道在场；另外7处地点放在一边。红手套与渡鸦之眼在旁待命。');
    }; /* ============================ 钩子 ============================ */
    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.hooks.agendaAdvanced = function(st, p) {
        if (!p || st.phase === 'ended') return;
        if (p.stage === 2 && p.from === 1) {
            /* 议程先推进：结算1b，并把毁灭带到2a。 */
            st.agenda.doom = 2;
            placeIntro(st, true);
            return;
        }
        if (p.stage === 3 && p.from === 2) {
            st.agenda.doom = 4;
            placeTowerStage(st, true);
            return;
        }
        if (p.stage === 4 && p.from === 3) {
            var lead = players(st)[0] || st.inv;
            if (lead) {
                st.pendingChoice = {
                    id: 'rdAgenda3',
                    inv: lead.id,
                    invName: lead.name,
                    title: '其中关联',
                    text: '调查员队长选择：查找并抽取一张同志会特工敌人，或每位调查员受到1点伤害和1点恐惧。',
                    data: {},
                    options: [{
                        key: 'agent',
                        label: '查找并抽取同志会特工'
                    }, {
                        key: 'damage',
                        label: '每位调查员受1伤1恐'
                    }]
                };
            } else {
                players(st).forEach(function(pl) {
                    H.takeDamage(st, pl, 1);
                    H.takeHorror(st, pl, 1);
                });
            }
            return;
        }
        if (p.terminal) {
            finish(st, st.act.stage >= 4 ? 'R3' : 'R4');
        }
    };
    sc.hooks.actAdvanced = function(st, p) {
        if (!p || st.phase === 'ended') return; /* 引擎在推进前后各调用一次：带 from 的是推进前，只有 stage 的是推进后。 */
        if (p.from !== undefined) return;
        if (p.stage === 2) {
            if (st.agenda.stage === 1) {
                INTRO_LOCS.forEach(function(id) {
                    enter(st, id);
                });
                var actLead = players(st)[0] || st.inv;
                concealEnemy(st, RG_KEY, {
                    x: countP(st),
                    anchor: actLead && actLead.location
                });
                jumpAgenda(st, 2);
                log(st, '第一幕完成：三处伦敦地点入场，红手套隐入阴影，密谋直接跳到2a。');
            }
        } else if (p.stage === 3) {
            if (st.agenda.stage <= 2) {
                placeTowerStage(st, false);
                jumpAgenda(st, 3);
                log(st, '第二幕完成：红手套暂时离场，塔桥与伦敦塔入场，密谋直接跳到3a。');
            }
        } else if (p.stage === 4) {
            openPrison(st);
        }
    };
    sc.shroudModifier = function(st, inv, l, base) {
        if (!l) return base;
        if (l.id === STREET) return base + (Number(st.act && st.act.stage) || 1);
        return base;
    }; /* ============================ 地点行动 ============================ */
    function testThen(st, inv, stat, diff, cb, opts) {
        H.runTestThen(st, stat, diff, rng, Object.assign({
            inv: inv
        }, opts || {}), cb);
    }

    function lookupMiniKind(st, m) {
        if (!m) return '';
        return m.kind === 'enemy' ? '敌人' : '诱饵';
    }
    sc.locationAbilitiesFor = function(st, l, inv) {
        var out = [];
        if (!l || l.inPlay === false || st.phase === 'ended') return out;
        if (l.id === STREET) {
            out.push({
                label: '行动：撤退（等待福林探员）',
                cost: 1,
                use: function(s, p) {
                    p.resigned = true;
                    log(s, p.name + '撤回特拉法加广场，等待福林探员。');
                    if (H.checkAct) H.checkAct(s);
                    return {
                        text: '你撤退了。'
                    };
                }
            });
        }
        if (l.id === BEN && l.revealed) {
            out.push({
                label: '快速：敏捷(2)窥视一张隐匿迷你卡',
                cost: 0,
                can: function(s, p) {
                    if (p && p.rdBigBenRound === s.round) return '本轮已经使用过大本钟。';
                    var pool = [BEN].concat(l.links || []).filter(function(id) {
                        return hasMini(s, id);
                    });
                    return pool.length ? null : '大本钟及连接地点没有隐匿迷你卡。';
                },
                use: function(s, p) {
                    p.rdBigBenRound = s.round;
                    var pool = [BEN].concat(l.links || []).filter(function(id) {
                        return hasMini(s, id);
                    });
                    var opts = [];
                    pool.forEach(function(id) {
                        miniAt(s, id).forEach(function(m, i) {
                            opts.push({
                                key: 'm:' + m.uid,
                                label: (loc(s, id) ? loc(s, id).name : id) + ' · 匿藏迷你卡 ' + (i + 1)
                            });
                        });
                    });
                    s.pendingChoice = {
                        id: 'rdBigBenMini',
                        inv: p.id,
                        invName: p.name,
                        title: '大本钟',
                        text: '选择大本钟或连接地点的一张隐匿迷你卡，然后进行敏捷(2)检定。成功则查看其正面（不揭露）。',
                        data: {},
                        options: opts
                    };
                    return {
                        text: '你举起望远镜，借钟声掩护观察雨幕。'
                    };
                }
            });
        }
        if (l.id === ABBEY && l.revealed) {
            out.push({
                label: '行动 · 谈判：意志(1)在教堂打听（每组每局一次）',
                cost: 1,
                can: function(s) {
                    if (s.flags.rdAbbeyUsed) return '本局已经使用过威斯敏斯特教堂。';
                    return chooseLocForAsk(s) ? null : '场上没有隐匿迷你卡。';
                },
                use: function(s, p) {
                    s.flags.rdAbbeyUsed = true;
                    var targets = Object.keys(s.locations || {}).filter(function(id) {
                        return inPlay(s, id);
                    });
                    s.pendingChoice = {
                        id: 'rdAbbeyLoc',
                        inv: p.id,
                        invName: p.name,
                        title: '威斯敏斯特教堂',
                        text: '选择一个地点，然后进行意志(1)检定打听。每成功1点，查看该地点1张隐匿迷你卡的正面（不揭露）。',
                        data: {},
                        options: targets.map(function(id) {
                            var lx = loc(s, id);
                            return {
                                key: 'l:' + id,
                                label: (lx ? lx.name : id) + '（隐匿 ' + miniAt(s, id).length + ' 张）'
                            };
                        })
                    };
                    return {
                        text: '你在长椅间低声打听。'
                    };
                }
            });
        }
        if (l.id === BRIDGE && l.revealed) {
            out.push({
                label: '行动：意志或智力(5)寻找另一条路',
                cost: 1,
                can: function(s) {
                    return inPlay(s, GATE) ? '叛徒之门已经入场。' : null;
                },
                use: function(s, p) {
                    s.pendingChoice = {
                        id: 'rdStatChoice',
                        inv: p.id,
                        invName: p.name,
                        title: '伦敦塔桥',
                        text: '“也许还有别的路进去……”选择意志或智力(5)。成功则将放在一边的叛徒之门放置入场。',
                        data: { kind: 'bridge', difficulty: 5 },
                        options: [
                            { key: 's:will', label: '意志(5)' },
                            { key: 's:int', label: '智力(5)' }
                        ]
                    };
                    return {
                        text: '你沿河岸寻找旧时的水门。'
                    };
                }
            });
        }
        if (l.id === GATE && l.revealed) {
            out.push({
                label: '行动：战斗或敏捷(5)潜入伦敦塔',
                cost: 1,
                use: function(s, p) {
                    s.pendingChoice = {
                        id: 'rdStatChoice',
                        inv: p.id,
                        invName: p.name,
                        title: '叛徒之门',
                        text: '选择战斗或敏捷(5)。成功则揭示伦敦塔；失败则受到1点伤害。',
                        data: { kind: 'gate', difficulty: 5 },
                        options: [
                            { key: 's:combat', label: '战斗(5)' },
                            { key: 's:agi', label: '敏捷(5)' }
                        ]
                    };
                    return {
                        text: '你解开旧水门的铁链。'
                    };
                }
            });
        }
        if (l.id === TOWER && l.revealed) {
            out.push({
                label: '快速：本回合结束改让阴影敌人攻击（否则失去2资源）',
                cost: 0,
                can: function(s) {
                    return (s.flags.rdShadows || []).length ? null : '阴影中没有敌人。';
                },
                use: function(s, p) {
                    p.rdTowerShadows = true;
                    return {
                        text: '你决定硬抗阴影中的攻击。'
                    };
                }
            });
        }
        if (l.id === PRISON && l.revealed) {
            out.push({
                label: '快速：花费1线索，本地点下一次检定+2',
                cost: 0,
                can: function(s, p) {
                    return (Number(p.clues) || 0) >= 1 ? null : '需要1条线索。';
                },
                use: function(s, p) {
                    p.clues -= 1;
                    p.rdPrisonBonus = (Number(p.rdPrisonBonus) || 0) + 2;
                    return {
                        text: '你用牢房里的线索换取了优势：下一次检定+2。'
                    };
                }
            });
            var rg = rgEnemy(st);
            if (rg && rg.location === PRISON && st.act.stage === 4) {
                out.push({
                    label: '行动 · 谈判：意志或智力(5)审问红手套',
                    cost: 1,
                    use: function(s, p) {
                        s.pendingChoice = {
                            id: 'rdStatChoice',
                            inv: p.id,
                            invName: p.name,
                            title: '审问戴红手套的男子',
                            text: '选择意志或智力(5)。成功则在他身上放置1资源。',
                            data: { kind: 'rg', difficulty: 5 },
                            options: [
                                { key: 's:will', label: '意志(5)' },
                                { key: 's:int', label: '智力(5)' }
                            ]
                        };
                        return {
                            text: '你开始试探他的来历。'
                        };
                    }
                });
            }
        }
        return out;
    };
    /* 隐匿迷你卡不再提供自定义“揭露”行动。官方只允许三种入口：对迷你卡进行
       基础战斗/闪避检定，或调查其地点后改为揭露；对应按钮由核心渲染。 */
    sc.storyAbilityFor = function() { return null; }; /* 塔楼牢房快速加成：在牢房内的下一次技能检定+2（已花1线索预备）。 */
    E.registerHook && E.registerHook('testWouldBegin', function(st, ctx) {
        if (!st || st.scenario !== 'oa_09501' || !ctx || !ctx.inv) return;
        if (ctx.inv.location !== PRISON || !ctx.inv.rdPrisonBonus) return;
        ctx.bonus = (Number(ctx.bonus) || 0) + (Number(ctx.inv.rdPrisonBonus) || 0);
        ctx.inv.rdPrisonBonus = 0;
        log(st, '塔楼牢房：花费的线索提供+2技能值。');
    }); /* 离开伦敦塔/牢房时清除已预备的牢房加成与塔楼选择。 */
    E.registerHook && E.registerHook('leaveLocation', function(st, p) {
        if (!st || st.scenario !== 'oa_09501' || !p || !p.inv) return;
        if (p.inv.location !== PRISON) p.inv.rdPrisonBonus = 0;
        if (p.inv.location !== TOWER) p.inv.rdTowerShadows = false;
    }); /* 雨中伦敦街道的强制补线索（任何时点清空都会补）。 */
    function refillStreet(st) {
        var l = loc(st, STREET);
        if (!l || l.inPlay === false) return;
        if ((Number(l.clues) || 0) <= 0) {
            l.clues = countP(st);
            log(st, '雨中伦敦街道的线索被雨水重新填满：' + l.clues + '条。');
        }
    }
    sc.hooks.investigationEnded = function(st) {
        refillStreet(st);
    };
    sc.hooks.roundEnd = function(st) {
        refillStreet(st);
    };
    sc.hooks.clueGained = function(st) {
        refillStreet(st);
    }; /* 失败惩罚：在泥泞里等待，时间照样流逝。 */
    sc.hooks.end = function() {}; /* 菜单元数据 */
    Object.assign(sc, {
        fidelity: 'manual',
        campaign: 'The Scarlet Keys · 官方剧本',
        how: '按官方战役指南 File #5-A（第72–97页）与卡面手工化：伦敦八地点连接、四幕/四密谋及跳段、红手套的隐匿1/人、阴影与诱饵揭露、官方战斗/闪避/调查三种揭露入口、卡牌自动效果替代、逐项地点/技能/持有者选择、四结局与渡鸦之眼归属均已接入。'
    });
    /* 官方 Concealed 接口：基础战斗/闪避/调查，以及“自动伤害/自动闪避/发现线索”
       的卡牌效果，都通过这三个入口把效果替换为揭露1张迷你卡。 */
    sc.hasConcealedMiniAt = function(st, locId) {
        return miniAt(st, locId).length > 0;
    };
    sc.concealedMiniOptions = function(st, locId) {
        return miniAt(st, locId).map(function(m, i) {
            return {
                uid: m.uid,
                label: '面朝下的隐匿迷你卡 ' + (i + 1)
            };
        });
    };
    sc.exposeConcealedMini = function(st, inv, locId, uid) {
        var m = uid ? miniByUid(st, uid) : miniAt(st, locId)[0];
        if (!m || m.loc !== locId) return false;
        exposeMini(st, inv, m);
        return true;
    };
    sc._rdExposeMini = exposeMini;
    sc._rdExposeConcealed = sc.exposeConcealedMini;
    sc._rdShadowAttacks = shadowAttacks;
    sc._rdOpenElderThing = openElderThing;
})();