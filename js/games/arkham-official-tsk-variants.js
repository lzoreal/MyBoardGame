/* TSK 四个官方变体入口重接：09597/09598/09640/09641。
   复用 09591/09635 的手工主流程与版本分支，避免变体入口回退到自动生成模板。 */
(function () {
    'use strict';
    var E = window.ArkhamEngine;
    if (!E || !E.SCENARIOS) return;
    var S = E.SCENARIOS;

    function clone(x) { return JSON.parse(JSON.stringify(x == null ? null : x)); }

    function retarget(key, base, version) {
        var sc = S[key], b = S[base];
        if (!sc || !b) return;
        Object.keys(b).forEach(function (k) { if (typeof b[k] === 'function') sc[k] = b[k]; });
        ['locations', 'encounters', 'agenda', 'act', 'boss', 'resolutions', 'start', 'startLabel',
            'how', 'winText', 'loseText', 'actV2', 'tokenRules', 'cluesPerInvestigator'].forEach(function (k) {
            if (b[k] !== undefined) sc[k] = clone(b[k]);
        });
        sc.fidelity = 'manual';
        if (b.tokenRules) sc.tokenRules = b.tokenRules;
        if (b.shroudModifier) sc.shroudModifier = b.shroudModifier;
        if (b.how) sc.how = b.how + ' 当前入口使用官方变体幕卡。';
        sc.hooks = Object.assign({}, b.hooks || {});
        var baseSetup = b.hooks && b.hooks.setup;
        sc.hooks.setup = function (st) {
            st.flags = st.flags || {};
            if (version === 'II') { st.flags.dmVersion = 'II'; st.flags.dwVersion = 'II'; }
            if (version === 'III') { st.flags.dwVersion = 'III'; }
            if (baseSetup) baseSetup(st);
            if (key === 'oa_v_09598') {
                var acts = b.actV2 ? clone(b.actV2) : clone(b.act);
                st.actDefs = acts;
                st.act.stage = 2;
                st.act.clues = 0;
                st.act.cardId = acts[1] && acts[1].cardId || '09598';
                st.act.label = acts[1] && acts[1].label || '第2幕 · 一失色（版本二）';
                var ids = Object.keys(st.locations || {}).filter(function (id) { return id !== 'oa_09591_09600b'; });
                (st.flags.dmMinis || []).forEach(function (m, i) { if (ids.length) m.loc = ids[i % ids.length]; });
                ids.forEach(function (id) { if (st.locations[id]) st.locations[id].inPlay = true; });
                logVariant(st, '版本二第2幕开局：月下餐厅外的哈瓦那地点已入场。');
            }
        };
    }

    function logVariant(st, text) {
        if (E.helpers && E.helpers.log) E.helpers.log(st, text);
    }

    retarget('oa_v_09597', 'oa_09591', 'II');
    retarget('oa_v_09598', 'oa_09591', 'II');
    retarget('oa_v_09640', 'oa_09635', 'II');
    retarget('oa_v_09641', 'oa_09635', 'III');
})();
