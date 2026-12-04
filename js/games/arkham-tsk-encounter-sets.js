/*
 * The Scarlet Keys 共享遭遇组（手工化）
 * ------------------------------------------------------------------
 * 本文件只提供"卡面数据 + 通用效果实现"，不绑定任何单个剧本。
 * 剧本按需取用：window.ArkhamTSKSets.sets.<setName> / .pool(['scarlet_sorcery', ...])
 *
 * 已移植：
 *   scarlet_sorcery     09729 Bound in Red ×2、09730 Key Charge ×2（4）
 *   spatial_anomaly     09741 Splintered Space ×3、09742 Beyond the Pale ×3、09743 Warped Reality ×2（8）
 *   spreading_corruption 09744 Touch of the Beyond ×2、09745 Compulsion ×2、09746 Distorted Reasoning ×2（6）
 *   cleanup_crew        09726a/09726b Coterie Enforcer ×1/×1、09727a/09727b Coterie Assassin ×1/×1、09728 Swift Retreat ×2（6）
 *   dark_cult           01169 Acolyte ×3、01170 Wizard of the Order ×1、01171 Mysterious Chanting ×2（6）
 *
 * 敌人使用 dw* 前缀的独立键，避免覆盖各剧本已注册的同卡号敌人。
 * 与剧本强绑定的部分（钥匙翻面、隐匿阴影）通过 ArkhamTSKSets.adapter 交给剧本实现，
 * 未安装 adapter 时只记录日志，不会静默假装已生效。
 */
(function (global) {
    var E = global.ArkhamEngine;
    if (!E || !global.ArkhamEngine.ENEMIES) return;
    var H = E.helpers || {};

    function log(st, s) { if (H.log) H.log(st, s); }
    function living(st) { return (st.players || []).filter(function (p) { return !p.defeated && !p.resigned; }); }
    function traitsOf(e) { return String((e && e.traits) || ''); }
    function isCoterie(e) { return !!e && e.health > 0 && /同志会|Coterie/i.test(traitsOf(e)); }
    function coterieInPlay(st) { return (st.enemies || []).filter(isCoterie); }
    function isHex(card) { return /咒术|Hex/i.test(String((card && card.traits) || '')); }
    function attachments(st) { st.attachments = st.attachments || []; return st.attachments; }
    function hexAt(st, lid) {
        return attachments(st).filter(function (a) {
            return a && a.targetType === 'location' && String(a.targetId) === String(lid) && a.hex;
        });
    }
    function copiesInPlay(st, cardId) {
        return attachments(st).filter(function (a) { return a && a.cardId === cardId; });
    }
    // 多个剧本会同时加载本模块，adapter 必须按剧本 id 分开存，否则后加载的剧本会覆盖前一个。
    function adapter(st) {
        var bag = global.ArkhamTSKSets || {};
        var map = bag.adapters || {};
        var sc = st && st.scenario;
        if (sc && map[sc]) return map[sc];
        return bag.adapter || null;
    }
    function shiftKey(st, key) {
        var ad = adapter(st);
        if (ad && typeof ad.shiftKey === 'function') return ad.shiftKey(st, key);
        if (!key) return false;
        key.side = key.side === 'unstable' ? 'stable' : 'unstable';
        log(st, '钥匙翻面到' + (key.side === 'unstable' ? '动荡' : '稳定') + '面。');
        return true;
    }
    function keysOf(st) { return st.keys || []; }

    // ---------------- 敌人 ----------------
    var ENEMY_DEFS = {
        dwAcolyte: {
            name: '祭司', card: '01169', fight: 3, evade: 2, health: 1, damage: 1, horror: 0,
            cultist: true, spawnAnyEmpty: true, tskDoomOnEnter: 1, traits: '人形. 教徒'
        },
        dwWizard: {
            name: '密会巫师', card: '01170', fight: 4, evade: 2, health: 2, damage: 1, horror: 0,
            cultist: true, retaliate: true, spawnAnyEmpty: true, tskDoomOnMythosEnd: 1, traits: '人形. 教徒'
        },
        dwEnforcerA: {
            name: '同志会打手（A）', card: '09726a', fight: 4, evade: 1, health: 3, damage: 0, horror: 1,
            concealed: 1, traits: '人形. 同志会'
        },
        dwEnforcerB: {
            name: '同志会打手（B）', card: '09726b', fight: 4, evade: 1, health: 3, damage: 0, horror: 1,
            concealed: 1, traits: '人形. 同志会'
        },
        dwAssassinA: {
            name: '同志会刺客（A）', card: '09727a', fight: 2, evade: 4, health: 2, damage: 1, horror: 0,
            concealed: 1, traits: '人形. 同志会'
        },
        dwAssassinB: {
            name: '同志会刺客（B）', card: '09727b', fight: 2, evade: 4, health: 2, damage: 1, horror: 0,
            concealed: 1, traits: '人形. 同志会'
        }
    };
    Object.keys(ENEMY_DEFS).forEach(function (k) {
        E.ENEMIES[k] = Object.assign({}, E.ENEMIES[k] || {}, ENEMY_DEFS[k]);
    });

    // ---------------- 遭遇卡 ----------------
    var SETS = {
        scarlet_sorcery: [
            { key: '09729', cardId: '09729', name: '赤色束缚', traits: '咒术', effect: 'tskBoundInRed', quantity: 2 },
            { key: '09730', cardId: '09730', name: '钥匙充能', traits: '咒术', effect: 'tskKeyCharge', quantity: 2 }
        ],
        spatial_anomaly: [
            { key: '09741', cardId: '09741', name: '碎裂空间', traits: '咒术', effect: 'tskSplinteredSpace', quantity: 3 },
            { key: '09742', cardId: '09742', name: '超越苍白', traits: '咒术', effect: 'tskBeyondPale', quantity: 3 },
            { key: '09743', cardId: '09743', name: '扭曲现实', traits: '咒术', effect: 'tskWarpedReality', quantity: 2 }
        ],
        spreading_corruption: [
            { key: '09744', cardId: '09744', name: '彼岸之触', traits: '诅咒', effect: 'tskTouchBeyond', quantity: 2 },
            { key: '09745', cardId: '09745', name: '强迫', traits: '诅咒. 恐惧', effect: 'tskCompulsion', quantity: 2 },
            { key: '09746', cardId: '09746', name: '扭曲的推理', traits: '诅咒. 恐惧', effect: 'tskDistorted', quantity: 2 }
        ],
        cleanup_crew: [
            { key: '09726a', cardId: '09726a', name: '同志会打手（A）', traits: '人形. 同志会', enemy: 'dwEnforcerA', quantity: 1 },
            { key: '09726b', cardId: '09726b', name: '同志会打手（B）', traits: '人形. 同志会', enemy: 'dwEnforcerB', quantity: 1 },
            { key: '09727a', cardId: '09727a', name: '同志会刺客（A）', traits: '人形. 同志会', enemy: 'dwAssassinA', quantity: 1 },
            { key: '09727b', cardId: '09727b', name: '同志会刺客（B）', traits: '人形. 同志会', enemy: 'dwAssassinB', quantity: 1 },
            { key: '09728', cardId: '09728', name: '迅速撤退', traits: '阴谋', effect: 'tskSwiftRetreat', quantity: 2 }
        ],
        dark_cult: [
            { key: '01169', cardId: '01169', name: '祭司', traits: '人形. 教徒', enemy: 'dwAcolyte', quantity: 3 },
            { key: '01170', cardId: '01170', name: '密会巫师', traits: '人形. 教徒', enemy: 'dwWizard', quantity: 1 },
            { key: '01171', cardId: '01171', name: '神秘诵唱', traits: '咒术', effect: 'tskChanting', quantity: 2 }
        ]
    };

    // 09729 赤色束缚：场上无[[同志会]]敌人则涌动；否则附属到印刷生命最高的同志会敌人，
    // 该敌人 +1 战斗/+1 躲避/+1 伤害/+1 恐惧。[action]（任意地点）：翻面一把你控制的稳定钥匙，然后弃掉本卡。
    function attachBoundInRed(st, target) {
        if (!target) return false;
        target.boundInRed = (Number(target.boundInRed) || 0) + 1;
        st.flags = st.flags || {};
        st.flags.tskBoundRedSeq = (Number(st.flags.tskBoundRedSeq) || 0) + 1;
        attachments(st).push({
            id: 'tskBoundRed' + st.flags.tskBoundRedSeq,
            name: '赤色束缚', targetType: 'enemy', targetId: target.id, cardId: '09729', hex: false, traits: '咒术'
        });
        log(st, '赤色束缚附属到' + target.name + '：其战斗、躲避、伤害、恐惧各 +1。');
        return true;
    }
    function printedHealthOf(e) {
        return Number(e && (e.printedHealth != null ? e.printedHealth : e.health)) || 0;
    }
    E.registerEncounterEffect('tskBoundInRed', function (st, card, rng, inv) {
        var pool = coterieInPlay(st);
        if (!pool.length) {
            if (card) card.surge = true;
            log(st, '赤色束缚：场上没有同志会敌人，涌动。');
            return { ok: true, surge: true };
        }
        var maxH = Math.max.apply(null, pool.map(printedHealthOf));
        var tops = pool.filter(function (e) { return printedHealthOf(e) === maxH; });
        // 官方"最高印刷生命"出现并列时，由结算该卡的调查员选择。
        if (tops.length > 1) {
            st.pendingChoice = {
                id: 'tskBoundInRed',
                inv: inv && inv.id,
                invName: inv && inv.name,
                title: '赤色束缚',
                text: '多张同志会敌人的印刷生命并列最高，选择一张附属赤色束缚（其战斗、躲避、伤害、恐惧各 +1）。',
                data: { kind: 'tskBoundInRed', pool: tops.map(function (e) { return e.id; }) },
                options: tops.map(function (e, i) {
                    return { key: String(i), label: e.name + '（印刷生命 ' + maxH + '）' };
                })
            };
            log(st, '赤色束缚：印刷生命并列最高，等待选择附属目标。');
            return { ok: true, choice: 'tskBoundInRed' };
        }
        attachBoundInRed(st, tops[0]);
        return { ok: true };
    });

    // 09730 钥匙充能：涌动；每个[[同志会]]敌人让其附属的每把钥匙翻面。
    E.registerEncounterEffect('tskKeyCharge', function (st, card) {
        if (card) card.surge = true;
        var pool = coterieInPlay(st);
        if (!pool.length) { log(st, '钥匙充能：场上没有同志会敌人。'); return { ok: true, surge: true }; }
        pool.forEach(function (e) {
            keysOf(st).filter(function (k) {
                return k && (String(k.enemyId) === String(e.id) || (k.attachedTo && String(k.attachedTo) === String(e.id)));
            }).forEach(function (k) { shiftKey(st, k); });
            log(st, e.name + '：其附属的钥匙翻面。');
        });
        return { ok: true, surge: true };
    });

    // 09741 碎裂空间 / 09742 超越苍白：附属到你的地点并检定；失败按该地[[咒术]]诡计数量受伤/恐惧；
    // 本次检定结束后，若场上有正好 3 张同名卡，将它们全部弃掉。
    function hexCurse(st, card, opts) {
        var inv = st.inv;
        if (!inv) return { ok: true };
        var lid = inv.location;
        var cardId = opts.cardId, name = opts.name, stat = opts.stat;
        attachments(st).push({
            id: 'tskHex' + ((st.flags = st.flags || {}).tskHexSeq = ((st.flags || {}).tskHexSeq || 0) + 1),
            name: name, targetType: 'location', targetId: lid, cardId: cardId, hex: true, traits: '咒术'
        });
        var l = (st.locations || {})[lid] || {};
        log(st, name + '附属到' + (l.name || lid) + '。');
        H.runTestThen && H.runTestThen(st, stat, 3, Math.random, { inv: inv }, function (ok) {
            if (!ok) {
                var n = hexAt(st, lid).length;
                if (opts.kind === 'damage') H.takeDamage(st, inv, n);
                else H.takeHorror(st, inv, n);
                log(st, name + '：' + (l.name || lid) + '有 ' + n + ' 张咒术诡计，受到 ' + n + ' 点' + (opts.kind === 'damage' ? '伤害' : '恐惧') + '。');
            }
            var copies = copiesInPlay(st, cardId);
            if (copies.length === 3) {
                st.attachments = attachments(st).filter(function (a) { return a.cardId !== cardId; });
                log(st, '场上正好 3 张' + name + '，全部弃掉。');
            }
        });
        return { ok: true };
    }
    E.registerEncounterEffect('tskSplinteredSpace', function (st, card) {
        return hexCurse(st, card, { cardId: '09741', name: '碎裂空间', stat: 'agi', kind: 'damage' });
    });
    E.registerEncounterEffect('tskBeyondPale', function (st, card) {
        return hexCurse(st, card, { cardId: '09742', name: '超越苍白', stat: 'will', kind: 'horror' });
    });

    // 09743 扭曲现实：附属到你的地点。强制 - 你在此地结束回合后：选择一张非弱点手牌，放在场外作为"空洞"。
    // [action][action]：弃掉本卡。
    E.registerEncounterEffect('tskWarpedReality', function (st, card) {
        var inv = st.inv;
        if (!inv) return { ok: true };
        attachments(st).push({
            id: 'tskWarped' + ((st.flags = st.flags || {}).tskWarpedSeq = ((st.flags || {}).tskWarpedSeq || 0) + 1),
            name: '扭曲现实', targetType: 'location', targetId: inv.location, cardId: '09743', hex: true, traits: '咒术'
        });
        var l = (st.locations || {})[inv.location] || {};
        log(st, '扭曲现实附属到' + (l.name || inv.location) + '（结束回合时需把 1 张非弱点手牌作为空洞）。');
        return { ok: true };
    });
    // 供剧本在玩家回合结束时调用：处理所在地的"扭曲现实"。
    // 官方是"选择一张非弱点手牌"，所以多张候选时打开选择，而不是自动挑最贵的那张。
    function warpedCandidates(inv) {
        return (inv.hand || []).filter(function (id) {
            var c = (E.CARDS || {})[id] || {};
            return !/弱点|Weakness/i.test(String(c.traits || ''));
        });
    }
    function applyWarpedReality(st, inv, cardId) {
        if (!inv) return false;
        inv.hand = inv.hand || [];
        var at = inv.hand.indexOf(cardId);
        if (at < 0) return false;
        inv.hand.splice(at, 1);
        st.hollows = st.hollows || [];
        var name = ((E.CARDS || {})[cardId] || {}).name || cardId;
        st.hollows.push({ cardId: cardId, owner: inv.id, name: name });
        log(st, inv.name + ' 把 ' + name + ' 放在场外作为空洞。');
        return true;
    }
    function resolveWarpedReality(st, inv) {
        var here = attachments(st).filter(function (a) {
            return a && a.cardId === '09743' && String(a.targetId) === String(inv.location);
        });
        if (!here.length) return false;
        var pool = warpedCandidates(inv);
        if (!pool.length) { log(st, '扭曲现实：没有非弱点手牌可作为空洞。'); return true; }
        if (pool.length === 1) { applyWarpedReality(st, inv, pool[0]); return true; }
        st.pendingChoice = {
            id: 'tskWarpedReality', inv: inv.id, invName: inv.name,
            title: '扭曲现实', text: '选择一张非弱点手牌放在场外作为空洞。',
            data: { kind: 'tskWarpedReality', pool: pool.slice() },
            options: pool.map(function (id, i) {
                var c = (E.CARDS || {})[id] || {};
                return { key: String(i), label: (c.name || id) + (c.cost != null ? '（费用 ' + c.cost + '）' : '') };
            })
        };
        log(st, '扭曲现实：' + inv.name + ' 需要选择一张手牌作为空洞。');
        return 'choice';
    }
    function handleChoice(st, p) {
        if (!p) return false;
        if (p.id === 'tskBoundInRed' || (p.data && p.data.kind === 'tskBoundInRed')) {
            var pool0 = (p.data && p.data.pool) || [];
            var eid = pool0[Number(p.choice)];
            var target = (st.enemies || []).filter(function (x) { return String(x.id) === String(eid) && x.health > 0; })[0];
            if (target) attachBoundInRed(st, target);
            else log(st, '赤色束缚：选择的目标已不在场，改为涌动。');
            return true;
        }
        if (p.id === 'tskTouchBeyond' || (p.data && p.data.kind === 'tskTouchBeyond')) {
            var pool1 = (p.data && p.data.pool) || [];
            var cardId = pool1[Number(p.choice)];
            var inv1 = (st.players || []).filter(function (x) { return String(x.id) === String(p.inv); })[0];
            if (inv1 && cardId) placeDoomOnAsset(st, inv1, cardId);
            return true;
        }
        if (p.id !== 'tskWarpedReality') return false;
        var pool2 = (p.data && p.data.pool) || [];
        var warpedId = pool2[Number(p.choice)];
        var inv2 = (st.players || []).filter(function (x) { return String(x.id) === String(p.inv); })[0];
        if (!inv2 || !warpedId) return true;
        applyWarpedReality(st, inv2, warpedId);
        return true;
    }

    // 09744 彼岸之触：在你控制、印刷费用最高的资产上放 1 毁灭；若没有放成，涌动。
    function placeDoomOnAsset(st, inv, id) {
        if (!inv || !id) return false;
        st.flags = st.flags || {};
        st.flags.tskDoomSeq = (Number(st.flags.tskDoomSeq) || 0) + 1;
        attachments(st).push({ id: 'tskDoomAsset' + st.flags.tskDoomSeq, name: '毁灭标记', targetType: 'asset', targetId: id, cardId: '09744', assetDoom: true });
        log(st, '彼岸之触：在' + (((E.CARDS || {})[id] || {}).name || id) + '上放置 1 个毁灭标记。');
        return true;
    }
    function costOfAsset(id) { return Number(((E.CARDS || {})[id] || {}).cost) || 0; }
    E.registerEncounterEffect('tskTouchBeyond', function (st, card) {
        var inv = st.inv;
        if (!inv) return { ok: true };
        var assets = (inv.assets || []).slice().sort(function (a, b) { return costOfAsset(b) - costOfAsset(a); });
        if (!assets.length) {
            if (card) card.surge = true;
            log(st, '彼岸之触：没有可放置毁灭的资产，涌动。');
            return { ok: true, surge: true };
        }
        var maxCost = costOfAsset(assets[0]);
        var tops = assets.filter(function (id) { return costOfAsset(id) === maxCost; });
        // 官方"最高印刷费用"并列时，由结算该卡的调查员选择。
        if (tops.length > 1) {
            st.pendingChoice = {
                id: 'tskTouchBeyond',
                inv: inv.id,
                invName: inv.name,
                title: '彼岸之触',
                text: '你有多个资产的印刷费用并列最高，选择其中一个放置 1 个毁灭标记。',
                data: { kind: 'tskTouchBeyond', pool: tops.slice() },
                options: tops.map(function (id, i) {
                    return { key: String(i), label: (((E.CARDS || {})[id] || {}).name || id) + '（费用 ' + maxCost + '）' };
                })
            };
            log(st, '彼岸之触：印刷费用并列最高，等待选择放置毁灭的资产。');
            return { ok: true, choice: 'tskTouchBeyond' };
        }
        placeDoomOnAsset(st, inv, tops[0]);
        return { ok: true };
    });

    // 09745 强迫：置于你的威胁区。强制 - 你的回合开始时：揭示随机混沌标记，若为骷髅/教徒/石板/旧日支配者，
    // 本回合第一个行动必须是本卡的双行动弃卡。
    E.registerEncounterEffect('tskCompulsion', function (st, card) {
        var inv = st.inv;
        if (!inv) return { ok: true };
        inv.threats = inv.threats || [];
        if (!inv.threats.some(function (t) { return t.cardId === '09745'; })) {
            inv.threats.push({
                id: 'tskCompulsion', cardId: '09745', name: '强迫', type: 'threat', traits: '诅咒. 恐惧',
                text: '强制 - 你的回合开始时：揭示随机混沌标记；若为骷髅/教徒/石板/旧日支配者，本回合第一个行动必须是本卡能力。',
                cost: 2, discardOnResolve: false,
                tskForcedFirst: true,
                resolve: function (s, who, t) {
                    if ((Number(who.actions) || 0) < 2) return { ok: false, msg: '行动点不够（需要 2 点）' };
                    who.actions -= 2;
                    who.actionsUsedTurn = (Number(who.actionsUsedTurn) || 0) + 2;
                    t.tskForced = false;
                    who.threats = (who.threats || []).filter(function (x) { return x !== t; });
                    log(s, who.name + ' 用 2 个行动弃掉强迫。');
                    return { ok: true, state: s };
                }
            });
        }
        log(st, '强迫置于' + inv.name + '的威胁区。');
        return { ok: true };
    });

    // 09746 扭曲的推理：置于威胁区；不能连续两次做同类型行动；强制 - 回合结束时意志(3)，成功弃掉。
    E.registerEncounterEffect('tskDistorted', function (st, card) {
        var inv = st.inv;
        if (!inv) return { ok: true };
        inv.threats = inv.threats || [];
        if (!inv.threats.some(function (t) { return t.cardId === '09746'; })) {
            inv.threats.push({
                id: 'tskDistorted', cardId: '09746', name: '扭曲的推理', type: 'threat', traits: '诅咒. 恐惧',
                text: '你不能连续两次进行同一类型的行动。强制 - 你的回合结束时：意志(3)，成功则弃掉本卡。',
                cost: 0, tskNoRepeatAction: true,
                resolve: function (s, who, t) {
                    who.threats = (who.threats || []).filter(function (x) { return x !== t; });
                    log(s, who.name + ' 弃掉扭曲的推理。');
                    return { ok: true, state: s };
                }
            });
        }
        log(st, '扭曲的推理置于' + inv.name + '的威胁区。');
        return { ok: true };
    });

    // 09728 迅速撤退：无[[同志会]]敌人则涌动；否则最近同志会敌人敏捷(3)，失败被其攻击；
    // 失败且它不在阴影中则结算其隐匿关键词。
    E.registerEncounterEffect('tskSwiftRetreat', function (st, card) {
        var pool = coterieInPlay(st);
        if (!pool.length) {
            if (card) card.surge = true;
            log(st, '迅速撤退：场上没有同志会敌人，涌动。');
            return { ok: true, surge: true };
        }
        var inv = st.inv;
        if (!inv) return { ok: true };
        var ad = adapter(st);
        var near = nearestOf(st, inv.location, pool) || pool[0];
        if (ad && typeof ad.nearest === 'function') near = ad.nearest(st, inv.location, pool) || near;
        H.runTestThen && H.runTestThen(st, 'agi', 3, Math.random, { inv: inv, enemyId: near.id }, function (ok) {
            if (ok) return;
            if (H.enemyAttackNow) H.enemyAttackNow(st, inv, near);
            if (ad && typeof ad.resolveConcealed === 'function') ad.resolveConcealed(st, near, inv);
        });
        return { ok: true };
    });

    // 01171 神秘诵唱：在最近的[[教徒]]敌人上放 2 毁灭；没有教徒敌人则从遭遇牌库与弃牌堆搜寻 1 张教徒敌人并抽出，然后洗牌。
    function isCultistEntry(c) {
        var def = (E.ENEMIES || {})[c.enemy || c.key] || {};
        if (def.cultist) return true;
        return /教徒|Cultist/i.test(String((c && c.traits) || def.traits || ''));
    }
    function shuffleArr(list, rng) {
        var r = rng || Math.random;
        for (var i = list.length - 1; i > 0; i--) {
            var j = Math.floor(Math.abs(Number(r())) * (i + 1)) % (i + 1);
            var t = list[i]; list[i] = list[j]; list[j] = t;
        }
        return list;
    }
    E.registerEncounterEffect('tskChanting', function (st, card, rng, inv) {
        var cultists = (st.enemies || []).filter(function (e) {
            return e && e.health > 0 && (/教徒|Cultist/i.test(traitsOf(e)) || e.cultist);
        });
        if (cultists.length) {
            var ad = adapter(st);
            var near = nearestOf(st, inv ? inv.location : null, cultists) || cultists[0];
            if (inv && ad && typeof ad.nearest === 'function') near = ad.nearest(st, inv.location, cultists) || near;
            near.doom = (Number(near.doom) || 0) + 2;
            log(st, '神秘诵唱：在' + near.name + '上放置 2 个毁灭标记。');
            return { ok: true };
        }
        var enc = st.encounter || {};
        var zones = [enc.deck || [], enc.discard || []];
        var picked = null;
        for (var z = 0; z < zones.length && !picked; z++) {
            var idx = zones[z].findIndex(isCultistEntry);
            if (idx >= 0) picked = zones[z].splice(idx, 1)[0];
        }
        if (!picked) {
            log(st, '神秘诵唱：遭遇牌库与弃牌堆里都没有教徒敌人。');
            return { ok: true };
        }
        log(st, '神秘诵唱：从遭遇' + (z === 1 ? '弃牌堆' : '牌库') + '搜寻' + picked.name + '并抽出，然后洗牌。');
        if (H.resolveEncounterCard) H.resolveEncounterCard(st, picked, rng || Math.random, inv);
        if (enc.deck) enc.deck = shuffleArr(enc.deck, rng);
        return { ok: true };
    });

    // 09745 强迫 / 09746 扭曲的推理：引擎行动门控（sc.actionGate 转发到这里）。
    // 只有真正挡住行动才算 1:1；提示文案不能代替限制。
    var ACTION_LABELS = {
        move: '移动', investigate: '调查', fight: '攻击', evade: '躲避', explore: '探索',
        parley: '谈判', resource: '获取资源', draw: '抽牌', play: '打出卡牌', playDiscard: '打出卡牌',
        useAsset: '使用资产', actAbility: '前进密谋', locationAbility: '地点能力',
        investigatorAbility: '调查员能力', storyAbility: '剧情能力', resolveThreat: '结算威胁',
        hiddenAction: '隐匿行动', fightConcealed: '攻击隐匿敌人', evadeConcealed: '躲避隐匿敌人',
        interrogate: '审问', breakDoor: '破门', breakSigil: '破坏印记', drawCultist: '抽取教徒'
    };
    function actionLabel(type) {
        return ACTION_LABELS[type] || type;
    }
    // 09746 明文列出行动类型（activate / engage / evade / fight / investigate / move / play / resource / draw），
    // 引擎里同一类型的拆分键要先归并，否则"打出卡牌"与"从弃牌堆打出"会被当成两种类型而放过。
    var TYPE_GROUP = {
        play: 'play', playDiscard: 'play',
        useAsset: 'activate', assetAbility: 'activate',
        fightConcealed: 'fight', evadeConcealed: 'evade',
        investigate: 'investigate', move: 'move',
        draw: 'draw', resource: 'resource', fight: 'fight', evade: 'evade',
        engage: 'engage', parley: 'parley'
    };
    function actionKind(type) {
        return TYPE_GROUP[type] || type;
    }
    function threatIndex(inv, cardId) {
        return (inv && inv.threats ? inv.threats : []).findIndex(function (t) {
            return t && t.cardId === cardId;
        });
    }
    function actionGate(st, inv, action) {
        if (!inv || !action || !action.type) return null;
        // 09745：本回合第一个行动必须是用 2 个行动弃掉强迫。
        var ci = threatIndex(inv, '09745');
        if (ci >= 0) {
            var comp = inv.threats[ci];
            if (comp.tskForced && !(Number(inv.actionsTakenThisTurn) || 0)) {
                var isResolving = action.type === 'resolveThreat'
                    && String(action.index) === String(comp.id);
                if (!isResolving) {
                    return '强迫：本回合第一个行动必须是用 2 个行动弃掉强迫。';
                }
            }
        }
        // 09746：不能连续两次做同一类型的行动。
        if (threatIndex(inv, '09746') >= 0 && inv.lastActionType
            && actionKind(action.type) === actionKind(inv.lastActionType)) {
            return '扭曲的推理：不能连续两次进行同一类型的行动（上一行动：' + actionLabel(inv.lastActionType) + '）。';
        }
        return null;
    }

    // 地点最短连接数（BFS），供各剧本的 adapter.nearest 共用，避免各自拍"最近"。
    function locDistance(st, from, to) {
        if (!from || !to) return Infinity;
        if (String(from) === String(to)) return 0;
        var seen = {}, queue = [[from, 0]];
        seen[String(from)] = true;
        while (queue.length) {
            var cur = queue.shift(), lid = cur[0], d = cur[1];
            var links = ((st.locations || {})[lid] || {}).links || [];
            for (var i = 0; i < links.length; i++) {
                var nx = String(links[i]);
                if (seen[nx]) continue;
                if (nx === String(to)) return d + 1;
                seen[nx] = true;
                queue.push([links[i], d + 1]);
            }
        }
        return Infinity;
    }
    function nearestOf(st, from, list) {
        if (!from || !list || !list.length) return null;
        return list.slice().sort(function (a, b) {
            return locDistance(st, from, a.location) - locDistance(st, from, b.location);
        })[0];
    }

    global.ArkhamTSKSets = {
        version: '20261205a',
        sets: SETS,
        enemyDefs: ENEMY_DEFS,
        adapters: {},
        adapter: null,
        actionGate: actionGate,
        actionLabel: actionLabel,
        pool: function (names) {
            var out = [];
            (names || []).forEach(function (n) {
                (SETS[n] || []).forEach(function (c) { out.push(c); });
            });
            return out;
        },
        count: function (names) {
            return this.pool(names).reduce(function (n, c) { return n + (Number(c.quantity) || 1); }, 0);
        },
        isCoterie: isCoterie,
        coterieInPlay: coterieInPlay,
        locDistance: locDistance,
        nearestOf: nearestOf,
        resolveWarpedReality: resolveWarpedReality,
        handleChoice: handleChoice,
        applyWarpedReality: applyWarpedReality,
        // 敌人加成：剧本的 enemyBonus 钩子转发到这里。
        enemyBonus: function (st, e, key) {
            if (!e || !e.boundInRed) return 0;
            if (key === 'enemyFightBonus' || key === 'enemyEvadeBonus'
                || key === 'enemyDamageBonus' || key === 'enemyHorrorBonus') return Number(e.boundInRed) || 1;
            return 0;
        }
    };
})(window);
