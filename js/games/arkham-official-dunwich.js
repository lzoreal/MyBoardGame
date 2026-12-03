/* 诡镇奇谈 · The Dunwich Legacy
 *
 * 本包不再逐剧本手写 hooks / use；所有剧本都用 arkham-scenario-dsl.js 的声明式格式：
 * 卡名/遮蔽/线索/卡面文本来自 arkham-official-scenario-cards.js，脚本只声明地图、阈值与触发器。
 * 已落地：02041《课外活动》、02062《百赌百胜》、02118《博物馆之夜》。
 */
(function () {
  const E = window.ArkhamEngine;
  if (!E || !E.defineScenario) return;

  /* 共用遭遇（“爵士”马利根） */
  E.registerEncounterEffect('jazzAlly', (state, card, rng, inv) => {
    state.storyAssets = state.storyAssets || [];
    if (!state.storyAssets.some((a) => a.key === 'jazz')) {
      state.storyAssets.push({
        key: 'jazz', name: '“爵士”马利根', location: inv ? inv.location : '02048', controller: null,
        text: '显现：将“爵士”马利根放置入场，位于你所在地点。不由调查员控制时，他获得“行动：谈判。检定智力(3)。成功则控制他”。控制他时，忽略每个未揭示的米斯卡塔尼克地点的文本。'
      });
    }
    state.logs.push('“爵士”马利根出现在' + ((state.locations[inv ? inv.location : '02048'] || {}).name || '校园') + '：谈判成功后才能控制他。');
  });

  const JAZZ_CARD = { key: 'dwl_jazz', name: '“爵士”马利根', effect: 'jazzAlly' };

  /* ---------------- 02041 课外活动 ---------------- */

  E.defineScenario({
    key: 'oa_02041', scenarioId: '02041',
    chapter: 'The Dunwich Legacy · 第一章',
    campaign: 'The Dunwich Legacy',
    name: '课外活动', subtitle: 'Extracurricular Activity',
    order: 20101, next: 'oa_02062', xp: 2,
    start: '02048', startLabel: '进入大学广场',
    canResign: true, resignAt: ['02048'],
    bossResolveOnDefeat: true,
    intro: '阿米蒂奇拜托你寻找失踪的沃伦·莱斯教授。他最后出现在米斯卡塔尼克大学的人文学大楼。',
    how: '官方流程：大学广场出发，学生会/管理大楼/科学大楼会带出上锁的宿舍、教师办公室、炼金实验室；第一幕凑线索后把“爵士”洗进遭遇牌库，第二幕靠他打开上锁地点，实验体出笼后由第三幕收束。',
    map: '02048>02049,02050,02051,02053,02056;02049>02050;02051>02052;02053>02054;02056>02057',
    locations: {
      '02048': {
        ability: {
          label: '行动：撤退（大学广场）',
          cost: 1,
          use(state, inv) {
            const r = E.act(state, { type: 'resign' }, inv.id);
            if (!r || r.ok === false) return { ok: false, msg: (r && r.msg) || '现在不能撤退' };
            return { text: '你们在校园里一无所获，只能先撤出去。' };
          }
        }
      },
      '02050': { investigateCost: 2, victory: 1 },
      '02051': {
        onReveal: [{ place: '02052' }, { log: '学生会揭示：宿舍进场。' }],
        ability: { label: '行动×2：治愈 1 伤害与 1 恐惧', cost: 2, ops: [{ heal: { damage: 1, horror: 1 } }] }
      },
      '02052': {
        inPlay: false, lockedBy: 'jazz',
        ability: {
          label: '组队花 3/调查员 线索：护送学生（R2）',
          ops: [
            { groupPayClues: 3, per: true, at: '02052' },
            { resolve: { choices: ['R2'], title: '护送学生离开宿舍', text: '你们带着学生从后门离开了校园。' } }
          ]
        }
      },
      '02053': { onReveal: [{ place: '02054' }, { log: '管理大楼揭示：教师办公室进场。' }] },
      '02054': {
        inPlay: false, lockedBy: 'jazz', victory: 1,
        onReveal: [{ searchEncounterSpawnTrait: { trait: '类人', at: 'here', fallback: 'dwlThug' } }, { shuffleEncounter: true }, { log: '教师办公室揭示：查找遭遇牌库/弃牌堆中的类人敌人并生成在此，然后混洗遭遇牌库。' }],
        ability: {
          label: '组队花 2/调查员 线索：找到莱斯（R1）',
          ops: [
            { groupPayClues: 2, per: true, at: '02054' },
            { resolve: { choices: ['R1'], title: '找到沃伦·莱斯', text: '莱斯教授躲在办公室里，你们把他带了出去。' } }
          ]
        }
      },
      '02056': { onReveal: [{ place: '02057' }, { log: '科学大楼揭示：炼金实验室进场。' }] },
      '02057': {
        inPlay: false, lockedBy: 'jazz', investigateNoClues: true,
        ability: {
          label: '行动：调查并取走炼金试剂（智力 5）',
          cost: 1,
          use(state, inv) {
            return E.helpers.runTestThen(state, 'int', 5, state.rng || Math.random, { inv }, (ok) => {
              if (!ok) return;
              const concoction = (state.storyAssets || []).find((a) => a && a.key === '02059' && a.location === '02057');
              if (!concoction) {
                state.logs.push('炼金实验室：检定成功，但这里没有需要取走的东西。');
                return;
              }
              concoction.controller = inv.id;
              concoction.location = null;
              concoction.under = false;
              state.logs.push(inv.name + ' 从炼金实验室底下取走了炼金试剂。');
            });
          }
        }
      }
    },
    on: {
      roundEnd: [
        { when: { loc: '02049' }, ops: [{ discardTopHorror: true }] },
        { when: { loc: '02053' }, ops: [{ discardTop: 1 }] }
      ],
      test: [
        { when: { loc: '02056', success: false, stat: 'will' }, ops: [{ damage: 1 }, { log: '科学大楼：意志检定失败，受到 1 点伤害。' }] }
      ]
    },
    act: [
      {
        id: '02045', clues: 3,
        onAdvance: [
          { shuffleIntoEncounter: { cards: [JAZZ_CARD] } },
          { log: '第一幕推进：“爵士”马利根被洗入遭遇牌库。' }
        ]
      },
      {
        id: '02046', clues: 0,
        autoAdvance: { flag: 'jazz' },
        action: {
          label: '花 1 线索：弃遭遇牌库顶 5 张（单人改为 10 张）',
          ops: [
            { payClues: 1 },
            { if: { players: 1 }, then: [{ discardEncounterTop: 10 }], else: [{ discardEncounterTop: 5 }] }
          ]
        },
        onAdvance: [
          { if: { flag: 'jazz' }, then: [{ log: '“爵士”打开了上锁的门。' }] },
          { if: { locationInPlay: '02057' }, then: [], else: [{ place: '02057' }] },
          { if: { enemyPresent: 'dwlExperiment' },
            then: [{ log: '实验体已经在场，不再重复生成。' }],
            else: [{ if: { agendaStage: 3 },
              then: [{ log: '议程已到 3，实验体不再从炼金实验室生成。' }],
              else: [{ spawn: { enemy: 'dwlExperiment', at: '02057' } }] }] },
          { if: { flag: 'completed:02062' },
            then: [
              { join: { key: '02059', name: '炼金试剂', at: '02057', under: true, text: '行动：攻击。本次攻击改用智力；攻击实验体时 +6 伤害。检定成功后将炼金试剂从游戏中移除。' } },
              { log: '已完成百赌百胜：炼金试剂放入炼金实验室底下。' }
            ],
            else: [{ log: '课外活动是第一场冒险：炼金试剂从游戏中移除。' }] },
          { log: '第二幕推进：实验体从炼金实验室冲出。' }
        ]
      },
      {
        id: '02047', clues: 0,
        resolution: 'R3',
        resolutionTitle: '校园安全',
        resolutionText: '实验体倒在科学大楼前，校园终于安静下来。',
        autoAdvance: { flag: 'experimentDefeated' }
      }
    ],
    agenda: [
      {
        id: '02042', doom: 7,
        onAdvance: [
          { discardPileHorror: { at5: 5, value5: 1, at10: 10, value10: 2 } },
          { if: { flag: 'completed:02062' },
            then: [{ flag: 'act2b' }, { log: '已完成百赌百胜：议程 1 背面直接推进到密谋 2b。' }],
            else: [{ flag: 'act2a' }, { log: '课外活动是第一场冒险：推进到密谋 2a。' }] }
        ]
      },
      {
        id: '02043', doom: 3,
        onAdvance: [
          { if: { locationInPlay: '02052' }, then: [], else: [{ place: '02052' }] },
          { if: { enemyPresent: 'dwlExperiment' }, then: [{ moveToward: { enemy: 'dwlExperiment', to: '02052' } }], else: [{ spawn: { enemy: 'dwlExperiment', at: '02056' } }] }
        ]
      },
      {
        id: '02044', doom: 2, terminal: true,
        onAdvance: [{ horror: 3, each: true }, { resolve: { choices: ['R4'], title: '太迟了', text: '实验体冲进宿舍，里面的人没能全部逃出来。' } }]
      }
    ],
    agendaDoomGuard: [
      { moveToward: { enemy: 'dwlExperiment', to: '02052', reach: [{ resolve: { choices: ['R4'], title: '实验体冲进宿舍', text: '你没能拦住它。宿舍里的学生被堵在走廊尽头。' } }] } },
      { doomReset: true },
      { log: '野兽出笼：毁灭标记被移除，实验体朝宿舍移动。' }
    ],
    setup: [
      { op: 'setAside', cards: ['dwl_jazz'] },
      { op: 'inPlay', cards: ['02052', '02054', '02057'], value: false }
    ],
    enemies: {
      dwlExperiment: {
        card: '02058', name: '实验体', boss: true, massive: true, victory: 2,
        healthBonusPerInvestigator: 3
      },
      dwlThug: { name: '欧班尼恩的打手', fight: 3, evade: 2, health: 3, damage: 1, horror: 1, hunter: true, traits: '罪犯. 类人' }
    },
    encounters: [
      JAZZ_CARD,
      { key: 'dwlThug', name: '欧班尼恩的打手', traits: '罪犯. 类人' },
      { key: 'dwlThug', name: '欧班尼恩的打手', traits: '罪犯. 类人' },
      { key: 'dwlThug', name: '欧班尼恩的打手', traits: '罪犯. 类人' },
      { id: 'dwl_whippoorwill', name: '夜鹰', test: { stat: 'will', difficulty: 3, fail: { horror: 1 } } },
      { id: 'dwl_lock', name: '锁住的门', test: { stat: 'agi', difficulty: 3, fail: { actions: -1 } } },
      { id: 'dwl_sorcery', name: '巫术', test: { stat: 'will', difficulty: 4, fail: { horror: 2 } } },
      { id: 'dwl_beyond', name: '彼岸', test: { stat: 'int', difficulty: 3, fail: { damage: 1, horror: 1 } } }
    ],
    resolutions: {
      R1: { label: 'R1 · 找到沃伦·莱斯', text: '莱斯教授还活着。你们把他带出办公室。', result: 'win', flags: { riceFound: true } },
      R2: { label: 'R2 · 护送学生', text: '你们把宿舍里的学生带到安全地带。', result: 'win', flags: { studentsSaved: true } },
      R3: { label: 'R3 · 击败实验体', text: '实验体被击败，校园恢复了安静。', result: 'win', flags: { experimentDefeated: true } },
      R4: { label: 'R4 · 太迟了', text: '实验体冲进宿舍，里面的人没能全部逃出来。', result: 'lose', flags: { studentsLost: true } }
    },
    winText: '实验体溶解在科学大楼前。你们带着莱斯教授离开了校园。',
    loseText: '实验体冲进宿舍，校园里的尖叫声盖过了夜色。'
  });

  /* 实验体：敌军阶段开始时重整 */
  const ex = E.SCENARIOS.oa_02041;
  ex.tokenRules = {
    skull(state, inv) {
      return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -2 : -1;
    },
    cultist(state, inv) {
      const hard = state.difficulty === 'hard' || state.difficulty === 'expert';
      const pile = Number((inv && inv.discard || []).length) || 0;
      if (hard) return pile >= 10 ? -5 : -1;
      return pile >= 10 ? -3 : -1;
    },
    elder_thing(state, inv) {
      if (!inv) return 0;
      const hard = state.difficulty === 'hard' || state.difficulty === 'expert';
      const n = hard ? 3 : 2;
      let total = 0;
      for (let i = 0; i < n && (inv.deck || []).length; i++) {
        const id = inv.deck.pop();
        const def = (E.CARDS || {})[id] || {};
        total += Number(def.cost) || 0;
        inv.discard = inv.discard || [];
        inv.discard.push(id);
      }
      state.logs.push('长老印记：弃掉牌库顶 ' + n + ' 张卡牌，本次检定 -' + total + '。');
      return -total;
    }
  };
  ex.handLimitFor = (state, inv) => (state.agenda && state.agenda.stage === 2 ? 5 : 8);
  ex.hooks.testResolved = (state, payload) => {
    const inv = (payload && payload.inv) || state.inv;
    if (!inv || !payload || payload.success || payload.token !== 'skull') return;
    const n = (state.difficulty === 'hard' || state.difficulty === 'expert') ? 5 : 3;
    for (let i = 0; i < n && (inv.deck || []).length; i++) {
      inv.discard = inv.discard || [];
      inv.discard.push(inv.deck.pop());
    }
    state.logs.push('骷髅标记：检定失败，弃掉牌库顶 ' + n + ' 张卡牌。');
  };
  ex.storyAbilityFor = (state, sa, inv) => {
    if (!sa || !inv) return null;
    if (sa.key === 'jazz' && !sa.controller) {
      return {
        label: '行动：与“爵士”马利根谈判（智力 3）',
        cost: 1,
        can: () => (sa.location === inv.location ? null : '“爵士”不在这里'),
        use: (s, who, asset, rng) => {
          E.helpers.runTestThen(s, 'int', 3, rng, { inv: who }, (ok) => {
            if (!ok) { s.logs.push('谈判失败，“爵士”仍不受控制。'); return; }
            asset.controller = who.id;
            s.flags.jazz = true;
            s.logs.push('“爵士”马利根加入队伍：可以进入米斯卡托尼克上锁的地点。');
          });
          return { ok: true, text: '与“爵士”谈判' };
        }
      };
    }
    if (sa.key === '02059' && sa.controller === inv.id && !sa.under) {
      return {
        label: '行动：用炼金试剂攻击（智力，实验体 +6 伤害）',
        cost: 1,
        can: () => {
          const here = E.helpers.enemiesAt(state, inv.location);
          return here.length ? null : '所在地点没有敌人';
        },
        use: (s, who, asset, rng) => {
          const here = E.helpers.enemiesAt(s, who.location);
          const enemy = here.find((e) => e.key === 'dwlExperiment') || here[0];
          if (!enemy) return { ok: false, msg: '所在地点没有敌人' };
          E.helpers.runTestThen(s, 'int', Number(enemy.fight) || 4, rng, { inv: who }, (ok) => {
            if (!ok) { s.logs.push('炼金试剂攻击失手，试剂没有被移除。'); return; }
            const dmg = 1 + (enemy.key === 'dwlExperiment' ? 6 : 0);
            E.helpers.damageEnemy(s, enemy, dmg);
            s.storyAssets = (s.storyAssets || []).filter((a) => a.key !== '02059');
            s.logs.push('炼金试剂命中' + enemy.name + '，造成 ' + dmg + ' 点伤害；试剂从游戏中移除。');
          });
          return { ok: true, text: '用炼金试剂攻击' };
        }
      };
    }
    return null;
  };
  ex.hooks.investigate = (state, payload) => {
    if (!payload || !payload.success || !payload.location || payload.location.id !== '02057') return;
    const inv = payload.inv || state.inv;
    const sa = (state.storyAssets || []).find((a) => a.key === '02059');
    if (!sa || !sa.under) { state.logs.push('炼金实验室底下没有炼金试剂。'); return; }
    sa.under = false;
    sa.controller = inv.id;
    sa.location = inv.location;
    state.logs.push(inv.name + ' 调查成功：不发现线索，拿取炼金实验室底下的炼金试剂。');
  };
  ex.hooks.enemyPhaseStart = (state) => {
    const boss = (state.enemies || []).find((e) => e.key === 'dwlExperiment' && e.health > 0);
    if (boss) boss.exhausted = false;
  };
  ex.hooks.enemyDefeated = (state, payload) => {
    if (!payload.enemy || payload.enemy.key !== 'dwlExperiment') return;
    state.flags.experimentDefeated = true;
    state.pendingResolution = {
      id: 'oa_02041-experiment', title: '实验体倒下了',
      text: '怪物溶解成一摊粘液。你们在残骸里只找到一具犬类骨架。',
      choices: ['R3']
    };
  };

  /* ---------------- 02062 百赌百胜 ---------------- */

  function log62(state, text) { if (text) state.logs.push(text); }
  function hasTrait62(target, trait) { return String((target && target.traits) || '').indexOf(trait) >= 0; }
  function shuffled62(cards) {
    const out = list62(cards).slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }
  function list62(v) { return v == null ? [] : (Array.isArray(v) ? v : [v]); }
  function addEncounterCards62(state, cards) {
    state.encounter = state.encounter || { deck: [], discard: [] };
    state.encounter.deck = state.encounter.deck || [];
    list62(cards).forEach((card) => state.encounter.deck.push(card));
  }
  function chooseAlien62(state, at) {
    const pools = [state.uglyAliens || [], state.encounter && state.encounter.deck || [], state.encounter && state.encounter.discard || []];
    for (const pool of pools) {
      const idx = pool.findIndex((card) => {
        const key = card.key || card.id;
        const def = (E.ENEMIES && E.ENEMIES[key]) || {};
        return (card.type === 'enemy' || def.fight != null) && hasTrait62(card, '异形');
      });
      if (idx >= 0) return pool.splice(idx, 1)[0];
    }
    return null;
  }

  const ABOMINATION_CARDS = [
    { key: 'dwlSpheres', id: '02103', type: 'enemy', name: '球之群', traits: '怪物. 异形' },
    { key: 'dwlSpheres', id: '02103', type: 'enemy', name: '球之群', traits: '怪物. 异形' },
    { key: 'dwlServant', id: '02104', type: 'enemy', name: '门阈潜伏者之仆', traits: '怪物. 异形' }
  ];
  const FEAR_CARDS = [
    { key: 'dwlRotting', id: '01163', type: 'treachery', name: '腐烂的尸体', traits: '恐怖', effect: 'oa62Rotting' },
    { key: 'dwlRotting', id: '01163', type: 'treachery', name: '腐烂的尸体', traits: '恐怖', effect: 'oa62Rotting' },
    { key: 'dwlFrozen', id: '01164', type: 'treachery', name: '呆若木鸡', traits: '恐怖', effect: 'oa62Frozen' },
    { key: 'dwlFrozen', id: '01164', type: 'treachery', name: '呆若木鸡', traits: '恐怖', effect: 'oa62Frozen' },
    { key: 'dwlDissonant', id: '01165', type: 'treachery', name: '刺耳之声', traits: '恐怖', effect: 'oa62Dissonant' },
    { key: 'dwlDissonant', id: '01165', type: 'treachery', name: '刺耳之声', traits: '恐怖', effect: 'oa62Dissonant' }
  ];

  E.registerEncounterEffect('oa62Drinks', (state, card, rng, inv) => {
    E.helpers.livingPlayers(state).forEach((p) => {
      if (!(p.flags && p.flags.barDrink)) return;
      p.actions = Math.max(0, (Number(p.actions) || 0) - 1);
      log62(state, p.name + ' 喝了一杯：失去 1 个行动。');
    });
  });
  E.registerEncounterEffect('oa62Suspicion', (state, card, rng, inv) => {
    if (!inv) return;
    let placed = 0;
    (state.enemies || []).filter((e) => e && e.health > 0 && e.location === inv.location && hasTrait62(e, '罪犯')).forEach((e) => {
      e.doom = (Number(e.doom) || 0) + 1;
      placed += 1;
      log62(state, e.name + ' 上放置 1 个毁灭标记。');
    });
    if (!placed) {
      E.helpers.loseResources(state, inv, 2);
      log62(state, '没有罪犯敌人可放置毁灭标记：失去 2 资源。');
    }
  });
  E.registerEncounterEffect('oa62Hallucination', (state, card, rng, inv) => {
    if (!inv) return;
    E.helpers.runTestThen(state, 'will', 5, rng || Math.random, { inv: inv }, (ok) => {
      if (ok) return;
      const by = Math.max(0, Number((state.lastTest || {}).by) || 0);
      for (let i = 0; i < by && (inv.deck || []).length; i++) inv.discard.push(inv.deck.pop());
      log62(state, '穿越时间的幻觉：检定失败 ' + by + ' 点，弃掉牌库顶 ' + by + ' 张卡牌。');
    });
  });
  E.registerEncounterEffect('oa62Rotting', (state, card, rng, inv) => {
    if (!inv) return;
    E.helpers.runTestThen(state, 'will', 3, rng || Math.random, { inv: inv }, (ok) => {
      if (ok) return;
      const by = Math.max(0, Number((state.lastTest || {}).by) || 0);
      E.helpers.takeHorror(state, inv, by);
      log62(state, '腐烂的尸体：检定失败 ' + by + ' 点，受到 ' + by + ' 点恐惧。');
    });
  });
  E.registerEncounterEffect('oa62Frozen', (state, card, rng, inv) => {
    if (!inv) return;
    inv.threats = inv.threats || [];
    if (!inv.threats.some((t) => t.kind === 'frozen')) {
      inv.threats.push({ kind: 'frozen', name: '呆若木鸡', text: '每轮第一次移动、攻击或躲避额外花费 1 行动。你的回合结束时检定意志(3)，成功弃掉。' });
    }
    log62(state, inv.name + ' 被呆若木鸡笼罩。');
  });
  E.registerEncounterEffect('oa62Dissonant', (state, card, rng, inv) => {
    if (!inv) return;
    inv.threats = inv.threats || [];
    if (!inv.threats.some((t) => t.kind === 'dissonant')) {
      inv.threats.push({ kind: 'dissonant', name: '刺耳之声', text: '不能打出支援或事件。一轮结束时弃掉。' });
    }
    log62(state, inv.name + ' 听见刺耳之声。');
  });

  E.defineScenario({
    key: 'oa_02062', scenarioId: '02062',
    chapter: 'The Dunwich Legacy · 第二章',
    campaign: 'The Dunwich Legacy',
    name: '百赌百胜', subtitle: 'The House Always Wins',
    order: 20102, next: 'oa_02118', xp: 3,
    start: '02070', startLabel: '进入月下美人',
    canResign: true, resignAt: ['02070', '02077'], resignMark: true,
    intro: '阿米蒂奇让你去四叶草俱乐部找弗朗西斯·摩尔根博士。俱乐部藏在月下美人餐厅后面。',
    how: '官方流程：大厅/酒吧/卡牌室各有一次套取线索的行动，凑够第一幕线索后立即花费并推进；黑暗走廊揭示后三处后门入场；第二幕只有 VIP 区的调查员能推进；第三幕通过谈判把线索放到彼得/摩尔根身上并控制他，所有未击败调查员撤退后按控制者是否撤退结算。',
    map: '02070>02071;02071>02072,02073,02074;02074>02075,02076,02077',
    locations: {
      '02071': {
        ability: {
          label: '弃 1 张手中盟友支援：从供应堆获得 2 线索（每场游戏一次）',
          once: 'loungeClues',
          ops: [{ discardAlly: 1 }, { clue: 2, log: '从供应堆获得 2 个线索' }]
        }
      },
      '02072': {
        ability: {
          label: '花 2 资源：获得 2 线索并抽 2 张，记住“喝了一杯”（每人一次）',
          use(state, inv) {
            inv.flags = inv.flags || {};
            if (inv.flags.barDrink) return { ok: false, msg: '你已经喝过一杯了' };
            if ((Number(inv.resources) || 0) < 2) return { ok: false, msg: '资源不足' };
            inv.resources -= 2;
            inv.flags.barDrink = true;
            E.helpers.gainClues(state, inv, 2, state.locations[inv.location]);
            E.helpers.drawCards(state, inv, 2);
            log62(state, inv.name + ' 花 2 资源喝了一杯：获得 2 线索并抽 2 张。');
            return { text: '喝了一杯' };
          }
        }
      },
      '02073': {
        ability: {
          label: '花 2 资源：随机揭示一个混乱标记',
          use(state, inv, loc, rng) {
            if ((Number(inv.resources) || 0) < 2) return { ok: false, msg: '资源不足' };
            inv.resources -= 2;
            const token = E.helpers.pickToken(state, rng || Math.random);
            log62(state, '卡牌室揭示混乱标记：' + E.helpers.tokenText(token));
            if (token === 'elder') {
              E.helpers.gainClues(state, inv, 2, state.locations[inv.location]);
              inv.resources += 2;
              log62(state, '古神印记：从供应堆获得 2 线索和 2 资源。');
            } else if (/^[+-]?\d+$/.test(String(token)) && Math.abs(Number(token)) % 2 === 0) {
              E.helpers.gainClues(state, inv, 2, state.locations[inv.location]);
              log62(state, '偶数标记：从供应堆获得 2 线索。');
            }
            return { text: '赌了一把' };
          }
        }
      },
      '02074': {
        inPlay: false,
        onReveal: [{
          if: { notFlag: 'darkHallDoors' },
          then: [
            { flag: 'darkHallDoors' },
            { place: ['02075', '02076', '02077'] },
            { log: '黑暗走廊揭示：三处走廊后门地点入场。' }
          ]
        }]
      },
      '02070': {
        ability: {
          label: '行动：撤退（月下美人）',
          cost: 1,
          use(state, inv) {
            const r = E.act(state, { type: 'resign' }, inv.id);
            if (!r || r.ok === false) return { ok: false, msg: (r && r.msg) || '现在不能撤退' };
            return { text: '这次算是白来了。' };
          }
        }
      },
      '02075': { inPlay: false, victory: 1, onInvestigateFail: [{ resource: -2 }, { log: '画廊：调查失败，失去 2 资源。' }] },
      '02076': { inPlay: false, victory: 1, noDrawOnUpkeep: true, noResourceOnUpkeep: true },
      '02077': {
        inPlay: false, victory: 1,
        ability: {
          label: '行动：撤退（后巷）',
          cost: 1,
          use(state, inv) {
            const r = E.act(state, { type: 'resign' }, inv.id);
            if (!r || r.ok === false) return { ok: false, msg: (r && r.msg) || '现在不能撤退' };
            return { text: '我们从后巷出去。' };
          }
        }
      }
    },
    setup: [
      { op: 'inPlay', cards: ['02074', '02075', '02076', '02077'], value: false },
      { op: 'spawnEnemy', enemy: 'dwlPitBoss', loc: '02071' }
    ],
    act: [
      {
        id: '02066', clues: 4,
        onAdvance: [
          { place: '02074' },
          { log: '第一幕推进：黑暗走廊入场。' }
        ]
      },
      {
        id: '02067', clues: 2, groupClues: true, groupAt: '02076'
      },
      {
        id: '02068', clues: 0,
        cardIdsByFlag: { 'completed:02041': '02069' },
        labelsByFlag: { 'completed:02041': '第三幕 · 收牌认输' },
        textsByFlag: {
          'completed:02041': '彼得·克劳佛不由调查员控制时，他获得“[action]：谈判。检定意志(3)以说服彼得跟着你。成功则从供应堆将 1 线索放到彼得·克劳佛上。如果彼得·克劳佛上有 1[per_investigator] 个线索，控制他。”目标：如果所有未被击败的调查员都撤退，推进。'
        },
        autoAdvance: { allResigned: true },
        resolution: 'R1',
        resolutionTitle: '逃出俱乐部',
        resolutionText: '你们逃出了四叶草俱乐部。',
        resolutionChoices: (state) => {
          const key = (state.act && state.act.cardId === '02069') || state.flags.peterLine ? 'peter' : 'morgan';
          const sa = (state.storyAssets || []).find((a) => a.key === key);
          const controller = sa && sa.controller && (state.players || []).find((p) => String(p.id) === String(sa.controller));
          if (controller && controller.resigned) return [key === 'peter' ? 'R3' : 'R2'];
          return ['R1'];
        }
      }
    ],
    agenda: [
      { id: '02063', doom: 4, onAdvance: [{ shuffleDiscard: true }] },
      { id: '02064', doom: 3 },
      { id: '02065', doom: 7, resolution: 'R4', resolutionTitle: '俱乐部崩塌', resolutionText: '俱乐部在尖叫声中坍塌。' }
    ],
    enemies: {
      dwlPitBoss: {
        card: '02078', name: '俱乐部赌场管理员', fight: 3, evade: 3, health: 4, damage: 2, horror: 0,
        preyStat: 'int', hunter: true, victory: 1, onClueGained: 'readyEngageAttack', traits: '类人. 罪犯. 精英'
      },
      dwlThug: { name: '欧班尼恩的打手', fight: 3, evade: 2, health: 3, damage: 1, horror: 1, hunter: true, traits: '罪犯. 类人' },
      dwlSpheres: {
        card: '02103', name: '球之群', fight: 1, evade: 4, health: 6, damage: 1, horror: 1,
        preyStat: 'will', hunter: true, traits: '怪物. 异形'
      },
      dwlServant: {
        card: '02104', name: '门阈潜伏者之仆', fight: 4, evade: 2, health: 5, damage: 2, horror: 2,
        preyStat: 'agi', hunter: true, victory: 1, traits: '怪物. 异形'
      }
    },
    encounters: [
      { id: '02081', name: '酒里有毒', type: 'treachery', traits: '毒药. 违法', effect: 'oa62Drinks', surge: true, quantity: 2 },
      { id: '02082', name: '引起怀疑', type: 'treachery', effect: 'oa62Suspicion', quantity: 2 },
      { id: '02083', name: '穿越时间的幻觉', type: 'treachery', traits: '巫术', effect: 'oa62Hallucination', quantity: 2 },
      { key: 'dwlThug', type: 'enemy', name: '欧班尼恩的打手', traits: '罪犯. 类人', quantity: 3 },
      { id: 'dwl_sorcery', name: '巫术', test: { stat: 'will', difficulty: 4, fail: { horror: 2 } } },
      { id: 'dwl_beyond', name: '彼岸', test: { stat: 'int', difficulty: 3, fail: { damage: 1, horror: 1 } } }
    ],
    resolutions: {
      R1: { label: 'R1 · 独自逃生', text: '你们逃出了俱乐部，但没能带走任何人。', result: 'win', flags: { gangBone: true, morganKidnapped: true } },
      R2: { label: 'R2 · 救出摩尔根', text: '摩尔根博士被你们从后巷带走。', result: 'win', flags: { gangBone: true, morganRescued: true } },
      R3: { label: 'R3 · 救出彼得', text: '你们救出了俱乐部老板彼得·克劳佛。', result: 'win', flags: { peterRescued: true, gangBone: true, morganKidnapped: true, naomiBack: true } },
      R4: { label: 'R4 · 俱乐部崩塌', text: '俱乐部在尖叫声中坍塌。', result: 'lose' }
    },
    winText: '你们从后巷离开四叶草俱乐部，摩尔根博士在夜风里终于清醒过来。',
    loseText: '四叶草俱乐部在身后崩塌，你们没能救出任何人。'
  });

  const sc62 = E.SCENARIOS.oa_02062;
  sc62.resignResolution = function (state) {
    const key = state.flags.peterLine ? 'peter' : 'morgan';
    const sa = (state.storyAssets || []).find((a) => a.key === key && a.controller);
    const controller = sa && (state.players || []).find((p) => String(p.id) === String(sa.controller));
    if (controller) return controller.resigned ? (key === 'peter' ? 'R3' : 'R2') : 'R1';
    if (state.flags.peterLine) return state.flags.peterControlled ? 'R3' : 'R1';
    return state.flags.morganControlled ? 'R2' : 'R1';
  };

  sc62.tokenRules = {
    skull(state) { return (state.difficulty === 'hard' || state.difficulty === 'expert') ? -3 : -2; },
    cultist() { return -3; },
    tablet() { return -2; }
  };

  sc62.locationAbilitiesFor = function (state, loc) {
    if (!loc || state.act.stage !== 1) return [];
    const ab = sc62.locationAbilities && sc62.locationAbilities[loc.id];
    return ab ? [ab] : [];
  };

  sc62.playBlocked = function (state, inv, card) {
    if (!card) return false;
    if ((inv.threats || []).some((t) => t.kind === 'dissonant') && (card.type === 'asset' || card.type === 'event')) {
      return '不和谐之声：不能打出支援或事件。';
    }
    return false;
  };

  sc62.actionCost = function (state, inv, kind) {
    if (['move', 'fight', 'evade'].indexOf(kind) < 0) return 0;
    const frozen = (inv.threats || []).some((t) => t.kind === 'frozen');
    if (!frozen) return 0;
    return inv.frozenActionRound === state.round ? 0 : 1;
  };
  sc62.actionCostPaid = function (state, inv, kind) {
    if ((inv.threats || []).some((t) => t.kind === 'frozen')) {
      inv.frozenActionRound = state.round;
    }
  };

  sc62.storyAbilityFor = function (state, sa, inv) {
    if (!sa || !inv) return null;
    if (sa.key === 'peter') {
      if (sa.controller) {
        if (String(sa.controller) !== String(inv.id)) return null;
        if (sa.exhausted) return null;
        return {
          label: '横置彼得·克劳佛：自动躲避所在地点一个罪犯敌人',
          cost: 0,
          can(state, actor) {
            if (sa.exhausted) return '彼得已经横置';
            const e = (state.enemies || []).find((x) => x.health > 0 && x.location === actor.location && hasTrait62(x, '罪犯'));
            if (!e) return '所在地点没有罪犯敌人';
            return '';
          },
          use(state, actor) {
            const e = (state.enemies || []).find((x) => x.health > 0 && x.location === actor.location && hasTrait62(x, '罪犯'));
            if (!e) return { ok: false, msg: '所在地点没有罪犯敌人' };
            e.exhausted = true;
            e.engaged = false;
            e.engagedWith = [];
            actor.engagedWith = (actor.engagedWith || []).filter((id) => String(id) !== String(e.id));
            sa.exhausted = true;
            log62(state, actor.name + ' 横置彼得，自动躲避了 ' + e.name + '。');
            return { text: '自动躲避 ' + e.name };
          }
        };
      }
      if (state.act.stage !== 3) return null;
    }
    if (state.act.stage !== 3) return null;
    if (sa.controller) return null;
    if (sa.location !== inv.location) return null;
    const key = sa.key;
    const verb = key === 'peter' ? '说服彼得跟着你' : '摇醒摩尔根博士';
    return {
      label: '谈判：' + verb + '（意志 3）',
      cost: 1,
      use(state, actor, saArg, rng) {
        E.helpers.runTestThen(state, 'will', 3, rng || Math.random, { inv: actor }, (ok) => {
          if (!ok) {
            log62(state, '谈判失败：' + verb + '没有成功。');
            return;
          }
          sa.clues = (Number(sa.clues) || 0) + 1;
          log62(state, '谈判成功：从供应堆将 1 线索放到' + sa.name + '上（' + sa.clues + '/' + Math.max(1, (state.players || []).length) + '）。');
          if (sa.clues >= Math.max(1, (state.players || []).length)) {
            sa.controller = actor.id;
            state.flags[key + 'Controlled'] = true;
            log62(state, actor.name + ' 控制了' + sa.name + '。');
          }
        });
        return { text: '谈判：' + verb };
      }
    };
  };

  sc62.testTokenOptions = function (state, flow, inv) {
    if (!inv || !flow) return [];
    const out = [];
    const roundKey = '__cheatRound';
    if (state.flags[roundKey] !== state.round) {
      const bag = (state.chaos || []).filter((t) => t !== flow.token);
      const seen = {};
      bag.forEach((token) => {
        if (seen[token]) return;
        seen[token] = true;
        out.push({ key: 'scn:cheat:' + token, label: '作弊：视作 ' + E.helpers.tokenText(token) });
      });
    }
    if (flow.token === 'skull') {
      const cost = (state.difficulty === 'hard' || state.difficulty === 'expert') ? 3 : 2;
      if ((Number(inv.resources) || 0) >= cost) {
        out.push({ key: 'scn:skull0', label: '花 ' + cost + ' 资源：骷髅视作 0' });
      }
    }
    return out;
  };
  sc62.testTokenChoice = function (state, flow, inv, choice) {
    const cheat = /^scn:cheat:(.+)$/.exec(String(choice));
    if (cheat) {
      state.flags.__cheatRound = state.round;
      state.flags.cheated = true;
      flow.token = cheat[1];
      flow.mod = E.helpers.tokenMod(state, flow.token, inv);
      if (typeof sc62.tokenModifier === 'function') flow.mod += Number(sc62.tokenModifier(state, flow.token, inv, flow.statKey, flow.atNow)) || 0;
      log62(state, '作弊：把混乱标记视作 ' + E.helpers.tokenText(flow.token) + '。');
      return;
    }
    if (choice === 'scn:skull0' && flow.token === 'skull') {
      const cost = (state.difficulty === 'hard' || state.difficulty === 'expert') ? 3 : 2;
      if ((Number(inv.resources) || 0) >= cost) {
        inv.resources -= cost;
        flow.mod = 0;
        log62(state, inv.name + ' 花 ' + cost + ' 资源，把骷髅标记视作 0。');
      }
    }
  };

  sc62.encounterSurge = function (state, inv, card) {
    return !!(card && card.surge);
  };

  const oldSetup62 = sc62.hooks.setup;
  sc62.hooks.setup = function (state, payload) {
    state.uglyAliens = ABOMINATION_CARDS.map((c) => Object.assign({}, c));
    if (oldSetup62) oldSetup62(state, payload);
    (state.enemies || []).forEach((e) => {
      if (hasTrait62(e, '罪犯')) e.aloof = true;
    });
  };

  const oldAgenda62 = sc62.hooks.agendaAdvanced;
  sc62.hooks.agendaAdvanced = function (state, payload) {
    if (oldAgenda62) oldAgenda62(state, payload);
    if (!payload) return;
    if (payload.stage === 2) {
      state.flags.agenda2a = true;
      if (state.flags['completed:02041']) {
        delete state.flags.agenda2a;
        state.flags.agenda2b = true;
      }
      (state.enemies || []).forEach((e) => { if (hasTrait62(e, '罪犯')) e.aloof = false; });
    }
    if (payload.stage === 3) {
      state.uglyAliens = state.uglyAliens || ABOMINATION_CARDS.map((c) => Object.assign({}, c));
      const pickIdx = Math.floor(Math.random() * Math.max(1, state.uglyAliens.length));
      const alien = state.uglyAliens.splice(pickIdx, 1)[0]
        || { key: 'dwlServant', id: '02104', type: 'enemy', name: '门阈潜伏者之仆', traits: '怪物. 异形' };
      E.helpers.spawnEnemy(state, alien.key || alien.id, '02071');
      log62(state, (E.ENEMIES[alien.key || alien.id] || alien).name + ' 在俱乐部大厅现身。');
      addEncounterCards62(state, state.uglyAliens);
      addEncounterCards62(state, FEAR_CARDS);
      state.encounter.deck = shuffled62((state.encounter.deck || []).concat(state.encounter.discard || []));
      state.encounter.discard = [];
      state.uglyAliens = [];
      (state.players || []).filter((p) => !p.defeated).forEach((p) => { p.location = '02071'; });
      (state.enemies || []).forEach((e) => {
        if (e.health > 0 && (!e.engagedWith || !e.engagedWith.length)) e.location = '02071';
      });
      delete state.locations['02070'];
      Object.values(state.locations).forEach((l) => { l.links = (l.links || []).filter((x) => x !== '02070'); });
      log62(state, '所有调查员与未交战敌人被赶回大厅，月下美人从游戏中移除。');
    }
  };

  const oldAttacked62 = sc62.hooks.enemyAttackedByInvestigator;
  sc62.hooks.enemyAttackedByInvestigator = function (state, payload) {
    if (oldAttacked62) oldAttacked62(state, payload);
    if (!payload || !payload.inv || !payload.enemy) return;
    const e = payload.enemy;
    if (!(e.key === 'dwlSpheres' || e.id === '02103' || e.cardId === '02103')) return;
    const inv = payload.inv;
    const idx = (inv.assets || []).findIndex((id) => {
      const c = E.CARDS[id] || {};
      return /近战|Melee/i.test(String(c.traits || ''));
    });
    if (idx < 0) return;
    const cardId = inv.assets.splice(idx, 1)[0];
    (inv.discard = inv.discard || []).push(cardId);
    log62(state, '球之群：' + ((E.CARDS[cardId] || {}).name || cardId) + ' 攻击后弃掉。');
  };

  const oldAct62 = sc62.hooks.actAdvanced;
  sc62.hooks.actAdvanced = function (state, payload) {
    if (oldAct62) oldAct62(state, payload);
    if (!payload) return;
    if (payload.stage === 2) {
      if (state.agenda.stage === 1) {
        let found = null;
        for (let i = 0; i < 30; i++) {
          if (!(state.encounter.deck || []).length) {
            state.encounter.deck = shuffled62(state.encounter.discard || []);
            state.encounter.discard = [];
          }
          const card = state.encounter.deck.pop();
          if (!card) break;
          if (card.type === 'enemy' && hasTrait62(card, '罪犯')) { found = card; break; }
          state.encounter.discard.push(card);
        }
        if (found) {
          E.helpers.spawnEnemy(state, found.key || found.id, '02074');
          log62(state, '从遭遇牌库顶弃到罪犯敌人：' + (found.name || found.key) + '，生成在黑暗走廊。');
        } else {
          log62(state, '遭遇牌库没有弃出罪犯敌人。');
        }
      }
    }
    if (payload.stage === 3) {
      if (state.flags['completed:02041']) {
        state.flags.peterLine = true;
        state.flags.peterFound = true;
        E.runOps(state, state.inv, [{
          join: {
            key: 'peter', name: '彼得·克劳佛', story: true, ally: true, health: 3, maxHealth: 3,
            sanity: 2, maxSanity: 2, at: '02072',
            text: '强制：敌军阶段开始时若无人控制，对他造成 1 伤害。快速横置：自动躲避所在地点一个罪犯敌人。'
          }
        }], { location: state.locations['02072'] });
        const alien = chooseAlien62(state, '02072');
        if (alien) {
          E.helpers.spawnEnemy(state, alien.key || alien.id, '02072');
          log62(state, (E.ENEMIES[alien.key || alien.id] || alien).name + ' 在俱乐部酒吧出现。');
        } else {
          E.helpers.spawnEnemy(state, 'dwlServant', '02072');
          log62(state, '没有找到异形敌人：门阈潜伏者之仆在俱乐部酒吧出现。');
        }
      } else {
        state.flags.morganLine = true;
        state.flags.morganFound = true;
        E.runOps(state, state.inv, [{
          join: {
            key: 'morgan', name: '弗朗西斯·摩尔根博士', story: true, ally: true, health: 4, maxHealth: 4,
            sanity: 1, maxSanity: 1, buffs: { combat: 1 }, at: '02076',
            text: '你得到 +1 武力。击败敌人后横置：抽 1 张卡牌。'
          }
        }], { location: state.locations['02076'] });
      }
    }
  };

  sc62.hooks.enemySpawned = function (state, payload) {
    const e = payload && payload.enemy;
    if (!e) return;
    e.aloof = state.agenda.stage === 1 && hasTrait62(e, '罪犯');
  };

  sc62.hooks.enemyDamaged = function (state, payload) {
    const e = payload && payload.enemy;
    if (!e || state.agenda.stage !== 1) return;
    if (!hasTrait62(e, '罪犯') || !(Number(payload.amount) > 0)) return;
    if (state.flags.agendaDamageAdvance) return;
    state.flags.agendaDamageAdvance = true;
    E.helpers.advanceAgenda(state);
    log62(state, '调查员对罪犯敌人造成伤害：议程立即推进。');
  };

  sc62.hooks.enemyPhaseStart = function (state) {
    if (state.agenda.stage === 3) {
      const alienLocs = (state.enemies || []).filter((e) => e.health > 0 && hasTrait62(e, '异形')).map((e) => e.location);
      (state.enemies || []).filter((e) => e.health > 0 && hasTrait62(e, '罪犯') && alienLocs.indexOf(e.location) >= 0).forEach((e) => {
        if (e.key === 'dwlThug') {
          (state.encounter = state.encounter || { deck: [], discard: [] }).discard = state.encounter.discard || [];
          state.encounter.discard.push({ key: 'dwlThug', type: 'enemy', name: e.name, traits: e.traits, quantity: 1 });
        }
        e.health = 0;
        e.defeated = true;
        log62(state, '混乱俱乐部：' + e.name + ' 与异形同处一地，被弃掉。');
      });
      state.enemies = (state.enemies || []).filter((e) => !(e.defeated && e.health <= 0));
    }
    const peter = (state.storyAssets || []).find((a) => a.key === 'peter');
    if (peter && !peter.controller) {
      peter.damage = (Number(peter.damage) || 0) + 1;
      log62(state, '敌军阶段开始：彼得·克劳佛无人控制，受到 1 点伤害（' + peter.damage + '/3）。');
      if (peter.damage >= (Number(peter.health) || 3)) {
        state.storyAssets = state.storyAssets.filter((a) => a !== peter);
        state.flags.peterLost = true;
        (state.gameRemoved = state.gameRemoved || []).push('02079');
        log62(state, '彼得·克劳佛被击败，移出游戏。');
      }
    }
  };

  sc62.hooks.enemyDefeated = function (state, payload) {
    const inv = state.inv;
    const morgan = (state.storyAssets || []).find((a) => a.key === 'morgan');
    if (!morgan || !inv || String(morgan.controller) !== String(inv.id) || morgan.exhausted) return;
    morgan.exhausted = true;
    E.helpers.drawCards(state, inv, 1);
    log62(state, '击败敌人后横置摩尔根，抽 1 张卡牌。');
  };

  sc62.hooks.clueGained = function (state) {
    if (state.act.stage !== 1) return;
    const total = (state.players || []).filter((p) => !p.defeated).reduce((n, p) => n + (Number(p.clues) || 0), 0);
    if (total < 4) return;
    let due = 4;
    (state.players || []).filter((p) => !p.defeated).forEach((p) => {
      const take = Math.min(due, Number(p.clues) || 0);
      p.clues -= take;
      due -= take;
    });
    log62(state, '线索总数达到 4：立即花费并推进第一幕。');
    E.helpers.advanceAct(state);
  };

  sc62.hooks.roundEnd = function (state) {
    (state.storyAssets || []).forEach((a) => { if (a.key === 'peter' || a.key === 'morgan') a.exhausted = false; });
    (state.players || []).forEach((p) => {
      p.threats = p.threats || [];
      p.threats = p.threats.filter((t) => {
        if (t.kind === 'dissonant') {
          log62(state, p.name + ' 的刺耳之声在一轮结束时消散。');
          return false;
        }
        return true;
      });
    });
  };

  sc62.hooks.playerTurnEnd = function (state, payload) {
    const p = payload && payload.inv;
    if (!p || !(p.threats || []).some((t) => t.kind === 'frozen')) return;
    E.helpers.runTestQueue(state, 'will', 3, Math.random, { inv: p }, (ok) => {
      if (ok) {
        p.threats = p.threats.filter((t) => t.kind !== 'frozen');
        log62(state, p.name + ' 摆脱了呆若木鸡。');
      } else {
        log62(state, p.name + ' 仍被呆若木鸡困住。');
      }
    });
  };

  sc62.hooks.enemyAttacked = function (state, payload) {
    if (!payload || !payload.enemy || payload.enemy.key !== 'dwlServant') return;
    const target = payload.target || state.inv;
    if (!target) return;
    for (let i = 0; i < 2 && (target.deck || []).length; i++) target.discard.push(target.deck.pop());
    log62(state, '门阈潜伏者之仆攻击：' + target.name + ' 弃掉牌库顶 2 张卡牌。');
  };


  /* ---------------- 02118 博物馆之夜 ---------------- */

  E.defineScenario({
    key: 'oa_02118', scenarioId: '02118',
    chapter: 'The Dunwich Legacy · 第三章',
    campaign: 'The Dunwich Legacy',
    name: '博物馆之夜', subtitle: 'The Miskatonic Museum',
    order: 20103, next: 'oa_02159', xp: 2,
    campaignFlags: ['tomeKept'],
    start: '02126', startLabel: '来到博物馆大门',
    canResign: true, resignAt: ['02126'],
    intro: '阿米蒂奇把拉丁文《死灵之书》交给了米斯卡塔尼克博物馆的馆长哈罗德·维尔斯特。你担心有人盯上了这本书，连夜赶到博物馆。',
    how: '官方流程：大门先想办法进馆（花 2 线索说服保安，或在门口用武力 5 破门）；大厅用线索翻开六张展厅牌库，展厅(禁止入内)在牌库底部；进入禁区触发追猎恐魔，第三幕在禁区查完线索后决定毁书还是保书。',
    map: '02126>02127;02127>02128,02129,02130,02131,02132,02133,02134,02135,02136,02137',
    locations: {
      '02126': {
        ability: {
          label: '行动：撤退',
          ops: [{ resign: true }]
        }
      },
      '02127': {
        inPlay: false, revealed: false,
        ability: {
          label: '组队花 1/调查员 线索：翻开一张展厅',
          ops: [{ groupPayClues: 1, per: true, at: '02127' }, { drawLocation: true }]
        }
      },
      '02128': {
        ability: { label: '行动×2：查看牌库顶 6 张，拿 1 张', cost: 2, oncePerRound: '02128', ops: [{ searchDeck: { count: 6, take: 1, label: '保安室' } }] }
      },
      '02129': {
        ability: {
          label: '行动×2：查看一张展厅的已揭示面', cost: 2, oncePerRound: '02129',
          use(state, inv, loc, rng) {
            const exhibits = Object.keys(state.locations).filter((id) => /^0213[2-7]$/.test(id)
              && state.locations[id].inPlay !== false && state.locations[id].revealed);
            const top = (state.locationDeck || [])[0];
            if (!exhibits.length && !top) return { text: '展厅牌库和场上都没有可查看的展厅。' };
            const options = exhibits.map((id) => ({ key: id, label: '查看 ' + (state.locations[id].name || id) + ' 的已揭示面' }));
            if (top) options.push({ key: 'deck', label: '查看展厅牌库顶的已揭示面' });
            state.pendingChoice = {
              id: 'oa18Peek', kind: 'oa18Peek', inv: inv.id, invName: inv.name,
              title: '保安室：查看展厅', text: '选择要查看的展厅。',
              options: options, data: { card: 'oa18Peek' }
            };
            return { text: '选择要查看的展厅。' };
          }
        }
      },
      '02130': { investigateUnless: { resourcesAtLeast: 5 } },
      '02131': { investigateUnless: { handAtLeast: 5 } },
      '02132': { inPlay: false, onEnter: [{ action: -99 }, { endTurn: true }, { log: '展厅的寒意让你立刻结束回合。' }] },
      '02133': { inPlay: false, onInvestigateFail: [{ discardAsset: 1 }] },
      '02134': { inPlay: false, onEnter: [{ discardHand: 2, random: true }] },
      '02135': { inPlay: false, onInvestigateFail: [{ action: -1 }] },
      '02136': { inPlay: false, onInvestigateFail: [{ horror: 1 }] },
      '02137': { inPlay: false, noInvestigateIfEnemy: 'dwlHuntingHorror' }
    },
    setup: [
      { op: 'variant', cards: ['02128', '02129'], pick: 1 },
      { op: 'variant', cards: ['02130', '02131'], pick: 1 },
      { op: 'inPlay', cards: ['02132', '02133', '02134', '02135', '02136', '02137'], value: false },
      { op: 'locationDeck', cards: ['02132', '02133', '02134', '02135', '02136'], barrier: '02137', top: 3 },
      { op: 'setAside', cards: ['02141', '02142'] }
    ],
    act: [
      {
        id: '02122', clues: 2,
        onAdvance: [
          { reveal: '02127' },
          { if: { flag: 'brokeIn' }, then: [{ join: { key: 'harold', name: '哈罗德·维尔斯特', card: '02138', ally: true, controller: 'active', at: '02127' } }, { label: '第二幕 · 强行闯入' }], else: [{ join: { key: 'adam', name: '亚当·林奇', card: '02139', ally: true, controller: 'active', at: '02127' } }, { label: '第二幕 · 博物馆之夜' }] },
          { log: '大门打开，你们进入博物馆大厅。' }
        ]
      },
      {
        id: '02123', clues: 0,
        cardIdsByFlag: { brokeIn: '02124' },
        labelsByFlag: { brokeIn: '第二幕 · 强行闯入（02124）' },
        autoAdvance: { enter: '02137' },
        onAdvance: [
          { spawn: { enemy: 'dwlHuntingHorror', at: '02137' } },
          { log: '你踏入禁区，追猎恐魔在展厅(禁止入内)现身。' }
        ]
      },
      {
        id: '02125', clues: 0,
        autoAdvance: { cluesEmpty: '02137' },
        resolutionChoices: ['R1', 'R2'],
        resolutionTitle: '《死灵之书》',
        resolutionText: '你们找到了锁着《死灵之书》的柜子。'
      }
    ],
    agenda: [
      {
        id: '02119', doom: 5,
        onAdvance: [
          { if: { enemyPresent: 'dwlHuntingHorror' }, then: [{ doom: 1 }, { log: '追猎恐魔身上的毁灭标记 +1。' }], else: [{ spawn: { enemy: 'dwlHuntingHorror', at: '02127' } }, { shuffleDiscard: true }, { log: '追猎恐魔在博物馆大厅现身。' }] }
        ]
      },
      {
        id: '02120', doom: 7,
        onAdvance: [
          { if: { enemyPresent: 'dwlHuntingHorror' }, then: [{ doom: 1 }], else: [{ spawn: { enemy: 'dwlHuntingHorror', at: '02127' } }, { shuffleDiscard: true }] }
        ]
      },
      {
        id: '02121', doom: 7,
        resolution: 'R3',
        resolutionTitle: '无处不在',
        resolutionText: '你们没能击败博物馆里的怪物，只能逃出去。'
      }
    ],
    on: {
      enemyPhase: [
        { ops: [{ tokenReady: { enemy: 'dwlHuntingHorror' } }] }
      ],
      enemyDamaged: []
    },
    enemies: {
      dwlHuntingHorror: { card: '02141', name: '追猎恐魔', fight: 2, evade: 2, health: 3, damage: 1, horror: 1, hunter: true, retaliate: true, noAutoReady: true, leaveToChaos: true, traits: '怪物. 精英' }
    },
    encounters: [
      { id: '02142', name: '暗影之子', ops: [{ shadowSpawned: 0 }, { log: '暗影之子附属到追猎恐魔上。' }] },
      { id: '02143', name: '暗影潜随', effect: 'oa18ShadowPursuit', surge: true },
      { id: '02144', name: '通往异界的道路', effect: 'oa18Road' },
      { id: '02145', name: '短暂的展览', effect: 'oa18Exhibition' },
      { id: '02146', name: '尾随之蛇', effect: 'oa18Tail' }
    ],
    resolutions: {
      R1: { label: 'R1 · 摧毁《死灵之书》', text: '这东西留着太危险。你们烧掉了那本拉丁文典籍。', result: 'win', flags: { tomeDestroyed: true } },
      R2: { label: 'R2 · 保管《死灵之书》', text: '这东西太珍贵，不能毁。你们把书带走了。', result: 'win', flags: { tomeKept: true } },
      R3: { label: 'R3 · 逃出博物馆', text: '你们逃出了博物馆，但怪物还在里面。', result: 'lose', defeatNonResigned: true, trauma: { physical: 1 }, traumaNonResigned: true }
    },
    winText: '你们带着（或毁掉了）《死灵之书》，从博物馆的夜色里离开。',
    loseText: '博物馆的阴影吞没了你们。'
  });

  /* 02118 官方规则补丁：混乱标记、剧情支援、遭遇与检索 */
  const sc18 = E.SCENARIOS.oa_02118;

  function horrorPresent18(state) {
    return (state.enemies || []).find((e) => e.key === 'dwlHuntingHorror' && Number(e.health) > 0) || null;
  }

  function shuffle18(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function removeHorrorFromZones18(state) {
    let found = false;
    for (const pool of [state.encounter && state.encounter.deck, state.encounter && state.encounter.discard]) {
      if (!pool) continue;
      for (let i = 0; i < pool.length; i++) {
        const c = pool[i];
        if (c && (c.key === 'dwlHuntingHorror' || String(c.id) === '02141' || c.name === '追猎恐魔')) {
          pool.splice(i, 1);
          found = true;
          break;
        }
      }
    }
    const ci = (state.chaos || []).indexOf('hunter_horror');
    if (ci >= 0) {
      state.chaos.splice(ci, 1);
      found = true;
    }
    return found;
  }

  function spawnHorror18(state, at, engageInv) {
    let e = horrorPresent18(state);
    if (e) {
      e.location = at;
      e.exhausted = false;
      if (engageInv) {
        e.engagedWith = [engageInv.id];
        e.engaged = true;
      }
      log18(state, e.name + ' 被找到并移动到' + ((state.locations[at] || {}).name || at));
      return e;
    }
    removeHorrorFromZones18(state);
    e = E.helpers.spawnEnemy(state, 'dwlHuntingHorror', at);
    if (e && engageInv) {
      e.engagedWith = [engageInv.id];
      e.engaged = true;
    }
    return e;
  }

  function log18(state, text) {
    E.helpers.log(state, text);
  }

  sc18.tokenRules = Object.assign({}, sc18.tokenRules, {
    skull: (state, inv) => {
      const h = horrorPresent18(state);
      return h && inv && h.location === inv.location ? -3 : -1;
    },
    cultist: -1,
    tablet: -2,
    elder_thing: -3,
    auto_fail: -99
  });

  sc18.statModifier = (state, inv, key) => {
    let mod = 0;
    const loc = state.locations[inv.location];
    if (key === 'agi' && inv.location === '02132') mod += 2;
    if (key === 'int' && loc && String(loc.traits || '').indexOf('米斯卡塔尼克') >= 0
      && state.testFlow && state.testFlow.opts && state.testFlow.opts.investigate) {
      const harold = (state.storyAssets || []).find((a) => a.key === 'harold' && a.controller === inv.id);
      if (harold) mod += 2;
    }
    return mod;
  };

  sc18.locationAbilitiesFor = (state, loc, inv) => {
    if (!loc) return [];
    const base = (sc18.locationAbilities || {})[loc.id];
    if (!base) return [];
    if (loc.id === '02126' && !(state.locations['02127'] && state.locations['02127'].revealed)) {
      return [base, {
        label: '行动：检定武力 5，打开博物馆大门',
        cost: 1,
        use: (state2, inv2, loc2, rng2) => E.helpers.runTestThen(state2, 'combat', 5, rng2, { inv: inv2, label: '破门' }, (success) => {
          if (success) {
            state2.flags.brokeIn = true;
            state2.locations['02127'].inPlay = true;
            state2.locations['02127'].revealed = true;
            log18(state2, '博物馆大门被打开。');
            E.helpers.advanceAct(state2);
          } else {
            log18(state2, '博物馆大门纹丝不动。');
          }
          return { ok: true, state: state2 };
        })
      }];
    }
    if ((loc.id === '02128' || loc.id === '02129')) {
      const adam = (state.storyAssets || []).find((a) => a.key === 'adam' && a.controller === inv.id);
      if (adam) return [Object.assign({}, base, { cost: 1 })];
    }
    return [base];
  };

  sc18.encounterSurge = (state, inv, card) => !!(card && String(card.id) === '02143' && !horrorPresent18(state));

  sc18.hooks = sc18.hooks || {};
  sc18.hooks.testResolved = (state, ctx) => {
    const inv = ctx && ctx.inv;
    if (!state || !inv || inv.location == null) return;
    if (ctx.token === 'cultist' && !ctx.success) {
      spawnHorror18(state, inv.location, inv);
      log18(state, '邪教徒标记失败：追猎恐魔在' + ((state.locations[inv.location] || {}).name || inv.location) + '生成。');
    }
    if (ctx.token === 'tablet' && Number(inv.clues) > 0) {
      inv.clues -= 1;
      if (state.locations[inv.location]) state.locations[inv.location].clues = (Number(state.locations[inv.location].clues) || 0) + 1;
      log18(state, '石板标记：将1个线索返回当前地点。');
    }
    if (ctx.token === 'elder_thing' && !ctx.success) {
      const assets = inv.assets || [];
      if (assets.length) {
        const id = assets.pop();
        inv.discard.push(id);
        inv.soakAssets = (inv.soakAssets || []).filter((sa) => sa.id !== id);
        log18(state, '长老印记失败：弃掉一个自己控制的支援。');
      }
    }
  };
  sc18.hooks.resourceGained = (state, ctx) => {
    const inv = ctx && ctx.inv;
    if (!state || !inv || inv.location !== '02126' || !Number(ctx.amount)) return;
    inv.resources = Math.max(0, Number(inv.resources) - Number(ctx.amount));
    log18(state, '博物馆大门：位于大门的调查员不能获得资源。');
  };
  sc18.hooks.storyAssetLeftPlay = (state, ctx) => {
    const asset = ctx && ctx.asset;
    if (!state || !asset || (asset.key !== 'harold' && asset.key !== 'adam')) return;
    state.storyAssets = (state.storyAssets || []).filter((a) => a.key !== asset.key);
    if ((state.chaos || []).indexOf('tablet') < 0) state.chaos.push('tablet');
    log18(state, asset.name + ' 离场：从游戏中移除，并向混乱袋加入1个石板标记直到剧本结束。');
  };
  const oldAct18 = sc18.hooks.actAdvanced;
  sc18.hooks.actAdvanced = (state, payload) => {
    if (oldAct18) oldAct18(state, payload);
    if (!state || !payload || Number(payload.stage) !== 3) return;
    const alive = (state.enemies || []).filter((e) => e.key === 'dwlHuntingHorror' && Number(e.health) > 0);
    if (!alive.length) return;
    const keep = alive[0];
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (e !== keep && e.key === 'dwlHuntingHorror') state.enemies.splice(i, 1);
    }
    keep.location = '02137';
    keep.exhausted = false;
    keep.engagedWith = [];
    keep.engaged = false;
    log18(state, '追猎恐魔已在场：按场景2背面将其移入展厅(禁止入内)并重整。');
  };
  sc18.hooks.choiceResolved = (state, ctx) => {
    if (!state || !ctx) return;
    if (ctx.data && ctx.data.card === 'oa18Peek') {
      if (ctx.choice === 'deck') {
        const id = (state.locationDeck || [])[0];
        state.flags.peekLocation = id || null;
        log18(state, id ? ('查看展厅牌库顶：' + (state.locations[id] ? state.locations[id].name : id)) : '展厅牌库是空的。');
      } else if (state.locations[ctx.choice]) {
        state.flags.peekLocation = ctx.choice;
        log18(state, '查看 ' + (state.locations[ctx.choice].name || ctx.choice) + ' 的已揭示面。');
      }
      return;
    }
    if (!ctx.data || ctx.data.card !== 'oa18Road') return;
    const inv = (ctx.inv && typeof ctx.inv === 'object')
      ? ctx.inv
      : ((state.players || []).find((p) => p.id === ctx.inv || p.id === ctx.invId) || state.inv);
    if (!inv) return;
    if (ctx.choice === 'discard5') {
      for (let i = 0; i < 5 && inv.deck.length; i++) inv.discard.push(inv.deck.shift());
      log18(state, '通往异界的道路：弃掉牌库顶5张。');
    } else if (ctx.choice === 'damage') {
      inv.damage = (Number(inv.damage) || 0) + 1;
      (inv.soakAssets || []).forEach((sa) => {
        const c = E.CARDS[sa.id] || {};
        if (c.type === 'asset' && /盟友|Ally/.test(String(c.traits || c.subtype || ''))) sa.health = (Number(sa.health) || 1) - 1;
      });
      inv.soakAssets = (inv.soakAssets || []).filter((sa) => (Number(sa.health) || 0) > 0 || sa.health == null);
      log18(state, '通往异界的道路：承受1点直接伤害，并对每个盟友支援造成1点伤害。');
    }
  };

  E.registerEncounterEffect('oa18ShadowPursuit', (state, card, rng, inv) => {
    const e = horrorPresent18(state);
    if (!e) {
      log18(state, '暗影潜随：追猎恐魔不在场上，获得涌动。');
      return;
    }
    e.location = inv.location;
    e.exhausted = false;
    e.engagedWith = [inv.id];
    e.engaged = true;
    log18(state, '追猎恐魔重整并与' + inv.name + '交战。');
    E.helpers.livingPlayers(state).filter((p) => p.location === inv.location).forEach((p) => {
      log18(state, '追猎恐魔攻击' + p.name);
      E.helpers.takeDamage(state, p, e.damage);
      if (state.phase !== 'ended') E.helpers.takeHorror(state, p, e.horror);
    });
  });

  E.registerEncounterEffect('oa18Road', (state, card, rng, inv) => {
    const h = horrorPresent18(state);
    const diff = h && h.location === inv.location ? 5 : 3;
    E.helpers.runTestThen(state, 'will', diff, rng, { inv: inv, label: '通往异界的道路' }, (success) => {
      if (success) return { ok: true, state: state };
      state.pendingChoice = {
        id: 'oa18-road', kind: 'oa18Road', inv: inv.id, invName: inv.name,
        title: '通往异界的道路', text: '检定失败，选择一项：弃掉牌库顶5张，或承受1点直接伤害并对每个盟友支援造成1点伤害。',
        options: [
          { key: 'discard5', label: '弃掉牌库顶5张' },
          { key: 'damage', label: '承受1点直接伤害，并伤害盟友支援' }
        ],
        data: { card: 'oa18Road' }
      };
      return { ok: true, state: state };
    });
  });

  E.registerEncounterEffect('oa18Exhibition', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'int', 3, rng, { inv: inv, label: '短暂的展览' }, (success) => {
      if (!success && state.lastTest && state.lastTest.by) {
        const by = Math.max(1, Number(state.lastTest.by) || 1);
        inv.actions = Math.max(0, (Number(inv.actions) || 0) - by);
        log18(state, '短暂的展览：失败，失去' + by + '个行动。');
      }
      return { ok: true, state: state };
    });
  });

  E.registerEncounterEffect('oa18Tail', (state, card, rng, inv) => {
    const e = horrorPresent18(state);
    if (e) {
      state.agenda.doom = (Number(state.agenda.doom) || 0) + 1;
      log18(state, '尾随之蛇：追猎恐魔在场上，议程+1毁灭。');
      return;
    }
    spawnHorror18(state, inv.location, inv);
    state.encounter = state.encounter || { deck: [], discard: [] };
    state.encounter.deck = shuffle18((state.encounter.deck || []).concat((state.encounter.discard || []).splice(0)));
    log18(state, '尾随之蛇：找出追猎恐魔并在' + ((state.locations[inv.location] || {}).name || inv.location) + '生成、交战，然后洗遭遇牌库。');
  });



  const CAR_ICON = {
    '02167': { stat: 'agility', damage: 2 },
    '02168': { stat: 'combat', damage: 2 },
    '02169': { stat: 'will', horror: 2 },
    '02170': { stat: 'int', horror: 2 },
    '02171': { stat: 'wild', damage: 1, horror: 1 }
  };
  const CAR_IDS = ['02167', '02168', '02169', '02170', '02171', '02172', '02173', '02174'];
  const ENGINE_IDS = ['02175', '02176', '02177'];

  E.defineScenario({
    key: 'oa_02159', scenarioId: '02159',
    chapter: 'The Dunwich Legacy · 第四章',
    campaign: 'The Dunwich Legacy',
    name: '疯狂列车', subtitle: 'Essex County Express',
    order: 20104, next: 'oa_02195', xp: 2,
    start: '02167', startLabel: '从最左的车厢上车',
    canResign: false,
    bossResolveOnDefeat: false,
    intro: '敦威治的异象把你们送上了开往艾塞克斯县的列车。午夜，列车停在荒野里，车厢一节节被虚空吞掉。',
    how: '官方流程：一节节车厢向右（车头）突围，左边车厢还有线索就过不去；进入车头推进第一幕，清空车头线索推进第二幕发动引擎；每张密谋到阈值都会吞掉最左边的车厢，车厢里的人一起被吞。',
    map: '02167>02168;02168>02169;02169>02170;02170>02171;02171>02172;02172>02173;02173>02174;02174>02175',
    setup: [{ op: 'train', cars: CAR_IDS, engines: ENGINE_IDS, pick: 6 }],
    locations: {
      '02167': { onEnter: [{ discardIcons: Object.assign({ count: 2 }, CAR_ICON['02167']) }] },
      '02168': { onEnter: [{ discardIcons: Object.assign({ count: 2 }, CAR_ICON['02168']) }] },
      '02169': { onEnter: [{ discardIcons: Object.assign({ count: 2 }, CAR_ICON['02169']) }] },
      '02170': { onEnter: [{ discardIcons: Object.assign({ count: 2 }, CAR_ICON['02170']) }] },
      '02171': { onEnter: [{ discardIcons: Object.assign({ count: 2 }, CAR_ICON['02171']) }] },
      '02172': { ability: { label: '行动：获得 3 资源（团队一次）', cost: 1, once: 'sleeperLuggage', ops: [{ resource: 3 }, { flag: 'sleeperLuggage' }] } },
      '02173': { onReveal: [{ searchEncounterCard: { id: '02182', enemy: 'trainHorror', name: '黏液恐魔' } }] },
      '02174': { noInvestigate: true, ability: { label: '行动：花费 3 资源，发现特等车的 1 个线索', cost: 1, resources: 3, ops: [{ clue: 1 }] } },
      '02175': { clearLeft: true, onEnter: [{ flag: 'engineReached' }] },
      '02176': { clearLeft: true, onEnter: [{ flag: 'engineReached' }, { searchEncounterCard: { id: '02182', enemy: 'trainHorror', name: '黏液恐魔', shuffleDeck: true } }] },
      '02177': { clearLeft: true, onEnter: [{ flag: 'engineReached' }, { drawEncounter: 3 }] }
    },
    enemies: {
      trainHorror: { card: '02182', name: '黏液恐魔', hunter: true, holdMove: true, traits: '怪物. 异形' },
      trainBeast: { card: '02183', name: '突然出现的巨兽', health: 5, fight: 4, evade: 3, damage: 2, horror: 2, traits: '怪物. 异形', spawn: true }
    },
    act: [
      {
        id: '02165', name: '大家快跑！', clues: 0,
        objective: '进入车头',
        autoAdvance: { enter: 'engine' },
        onAdvance: [{ label: '第二幕 · 发动引擎' }]
      },
      {
        id: '02166', name: '发动引擎！', clues: 0,
        objective: '车头没有线索时推进',
        autoAdvance: { cluesEmpty: 'engine' },
        resolution: 'R1', resolutionTitle: '引擎发动',
        resolutionText: '你把操纵杆推到底，列车冲出了虚空。'
      }
    ],
    agenda: [
      { id: '02160', name: '现实的裂口', doom: 4, onAdvance: [{ removeLeftmost: { count: 1 } }] },
      { id: '02161', name: '裂缝扩张', doom: 3, onAdvance: [{ removeLeftmost: { count: 1 } }] },
      { id: '02162', name: '后退', doom: 4, onAdvance: [{ removeLeftmost: { count: 2 } }] },
      { id: '02163', name: '淹没', doom: 3, onAdvance: [{ removeLeftmost: { count: 2 } }] },
      {
        id: '02164', name: '时间耗尽', doom: 3, terminal: true,
        onAdvance: [
          { log: '整列列车被虚空吞没。' },
          { defeatAll: '被虚空吞没' },
          { resolve: { choices: ['R2'], title: '太迟了', text: '车厢一节节消失，你们没能赶到车头。' } }
        ]
      }
    ],
    on: {
      enter: [{ when: { loc: '02175' }, then: [{ flag: 'engineReached' }] }],
      investigate: [
        { when: { actStage: 2, locClues: 0 }, then: [{ advanceAct: true }] }
      ]
    },
    encounters: [
      { id: '02178', name: '跨越时空', quantity: 4, ops: [{ discardTop: 3 }] },
      { id: '02179', name: '无助的旅客', quantity: 3, effect: 'esxHelpless' },
      {
        id: '02180', name: '蒸汽之爪', quantity: 3,
        ops: [{ test: { stat: 'will', difficulty: 3, label: '蒸汽之爪', onFail: [{ damage: 2 }, { moveLock: true }] } }]
      },
      {
        id: '02181', name: '铁轨断裂', quantity: 3,
        ops: [{ actionAllHere: -1 }, { discardAssetIfDamaged: { damage: 4, count: 1 } }, { log: '铁轨断裂：本地点每人失去 1 行动。' }]
      },
      { key: 'trainHorror', id: '02182', name: '黏液恐魔', quantity: 2 },
      {
        id: '02183', name: '突然出现的巨兽', quantity: 2,
        ops: [{ spawnRight: { enemy: 'trainBeast' } }, { log: '突然出现的巨兽从右边车厢扑出，横置入场。' }]
      }
    ],
    resolutions: {
      R1: { label: 'R1 · 冲出去', text: '列车冲出虚空，你们活着回到了轨道上。', result: 'win' },
      R2: { label: 'R2 · 被虚空吞没', text: '最后一节车厢也消失了，你们坠入无尽的黑暗。', result: 'lose', defeatNonResigned: true, trauma: { mental: 1 } }
    },
    winText: '你们把列车拉回了现实。',
    loseText: '虚空吞掉了整列列车。'
  });

  /* 02159 官方规则补丁：混乱标记、车头入场选择、无助旅客与遭遇检索 */
  const sc59 = E.SCENARIOS.oa_02159;

  function trainHard59(state) {
    return state.difficulty === 'hard' || state.difficulty === 'expert';
  }
  function isCultist59(e) {
    return e && Number(e.health) > 0 && /异教徒|教徒|Cultist/i.test(String(e.traits || ''));
  }
  function nearestCultist59(state, from) {
    const seen = {};
    let q = [from];
    while (q.length) {
      const next = [];
      for (const id of q) {
        if (!id || seen[id] || !state.locations[id]) continue;
        seen[id] = true;
        const found = (state.enemies || []).filter((e) => e.location === id && isCultist59(e));
        if (found.length) return found[0];
        (state.locations[id].links || []).forEach((x) => { if (!seen[x]) next.push(x); });
      }
      q = next;
    }
    return null;
  }
  function addDoom59(state, e) {
    if (!e) return;
    e.doom = (Number(e.doom) || 0) + 1;
    log18(state, '最近/场上异教徒敌人 ' + (e.name || '') + ' 获得 1 个毁灭标记。');
  }
  function promptDiscard59(state, inv, remaining) {
    if (!inv) return;
    if (!inv.hand || !inv.hand.length) {
      log18(state, '长老印记失败：没有手牌可弃。');
      return;
    }
    const options = inv.hand.map((id, i) => ({
      key: String(i),
      label: ((E.CARDS || {})[id] || {}).name || id
    }));
    state.pendingChoice = {
      id: 'esxDiscard59', kind: 'esxDiscard59', inv: inv.id, invName: inv.name,
      title: '长老印记：选择并弃掉一张手牌',
      text: remaining > 1 ? ('还需要弃掉 ' + remaining + ' 张手牌。') : '选择并弃掉 1 张手牌。',
      options: options,
      data: { card: 'esxDiscard59', remaining: remaining, inv: inv.id }
    };
  }

  sc59.tokenRules = {
    skull: (state) => -((Number(state.agenda && state.agenda.stage) || 1) + (trainHard59(state) ? 1 : 0)),
    cultist: -1,
    tablet: (state) => (trainHard59(state) ? -4 : -2),
    elder_thing: -3,
    auto_fail: -99
  };
  sc59.revealAnotherToken = (state, token) => trainHard59(state) && token === 'cultist';
  sc59.encounterSurge = (state, inv, card) => !!(card && (String(card.id) === '02179' || card.helpless));
  sc59.storyAbilityFor = (state, sa, inv) => {
    if (!sa || !sa.helpless || sa.controller || !inv) return null;
    if (sa.location !== inv.location) return null;
    return {
      label: '行动：谈判，控制无助的旅客',
      cost: 1,
      use(state2, inv2, sa2) {
        sa2.controller = inv2.id;
        sa2.location = inv2.location;
        log18(state2, inv2.name + ' 通过谈判控制了无助的旅客。');
        return { text: '控制了 ' + sa2.name };
      }
    };
  };
  sc59.hooks = sc59.hooks || {};
  const oldAct59 = sc59.hooks.actAdvanced;
  sc59.hooks.actAdvanced = (state, payload) => {
    if (oldAct59) oldAct59(state, payload);
    if (!state || !payload || Number(payload.stage) !== 2 || state.pendingChoice) return;
    const inv = state.inv;
    if (!inv) return;
    state.pendingChoice = {
      id: 'esxEngineEntry', kind: 'esxEngineEntry', inv: inv.id, invName: inv.name,
      title: '冲进车头',
      text: '选择一项：敏捷(3)躲避蒸汽怪物，或意志(3)忍受高温。',
      options: [
        { key: 'agi', label: '敏捷(3)：失败承受 1 点精神创伤' },
        { key: 'will', label: '意志(3)：失败承受 1 点肉体创伤' }
      ],
      data: { card: 'esxEngineEntry' }
    };
  };
  sc59.hooks.testResolved = (state, ctx) => {
    const inv = (ctx && ctx.inv) || state.inv;
    if (!state || !inv) return;
    if (ctx && ctx.token === 'tablet') {
      if (trainHard59(state)) {
        (state.enemies || []).filter(isCultist59).forEach((e) => addDoom59(state, e));
      } else {
        addDoom59(state, nearestCultist59(state, inv.location));
      }
    }
    if (ctx && ctx.token === 'cultist' && !ctx.success && state.phase === 'investigation'
      && state.inv && String(state.inv.id) === String(inv.id)) {
      E.runOps(state, inv, [{ endTurn: true }], { source: '02159-cultist' });
      log18(state, '邪教徒标记失败：失去所有剩余行动并结束本回合。');
    }
    if (ctx && ctx.token === 'elder_thing' && !ctx.success) {
      const n = trainHard59(state) ? Math.max(1, Number(state.lastTest && state.lastTest.by) || 1) : 1;
      promptDiscard59(state, inv, n);
    }
  };
  sc59.hooks.choiceResolved = (state, ctx) => {
    if (!state || !ctx || !ctx.data) return;
    if (ctx.data.card === 'esxEngineEntry') {
      state.pendingChoice = null;
      const inv = (state.players || []).find((p) => String(p.id) === String(ctx.inv)) || state.inv;
      if (!inv) return;
      const stat = ctx.choice === 'will' ? 'will' : 'agi';
      E.helpers.runTestThen(state, stat, 3, Math.random, { inv: inv, label: '冲进车头' }, (success) => {
        if (!success) {
          inv.trauma = inv.trauma || { physical: 0, mental: 0 };
          if (stat === 'agi') inv.trauma.mental += 1;
          else inv.trauma.physical += 1;
          log18(state, '冲进车头失败：' + (stat === 'agi' ? '承受 1 点精神创伤' : '承受 1 点肉体创伤') + '。');
        }
        return { ok: true, state: state };
      });
      return;
    }
    if (ctx.data.card !== 'esxDiscard59') return;
    state.pendingChoice = null;
    const inv = (state.players || []).find((p) => String(p.id) === String(ctx.data.inv || ctx.inv)) || state.inv;
    if (!inv) return;
    const idx = Number(ctx.choice);
    if (idx >= 0 && idx < inv.hand.length) {
      const id = inv.hand.splice(idx, 1)[0];
      inv.discard = inv.discard || [];
      inv.discard.push(id);
      log18(state, inv.name + ' 弃掉手牌 ' + (((E.CARDS || {})[id] || {}).name || id) + '。');
    }
    const left = Number(ctx.data.remaining || 1) - 1;
    if (left > 0) promptDiscard59(state, inv, left);
  };
  sc59.hooks.storyAssetLeftPlay = (state, ctx) => {
    const sa = ctx && ctx.asset;
    if (!state || !sa || !sa.helpless) return;
    state.storyAssets = (state.storyAssets || []).filter((a) => a.key !== sa.key);
    E.helpers.livingPlayers(state).forEach((p) => E.helpers.takeHorror(state, p, 1));
    log18(state, '无助的旅客离场：每位调查员受到 1 点恐惧。');
  };

  E.registerEncounterEffect('esxHelpless', (state, card, rng, inv) => {
    const order = state.trainOrder || [];
    const idx = order.indexOf(inv.location);
    const target = idx > 0 ? order[idx - 1] : inv.location;
    const id = 'helpless' + (state.nextHelplessId = (state.nextHelplessId || 0) + 1);
    state.storyAssets = state.storyAssets || [];
    state.storyAssets.push({
      key: id, code: '02179', name: '无助的旅客', helpless: true, ally: true,
      controller: null, location: target, health: 1, maxHealth: 1, sanity: 1, maxSanity: 1,
      removeWhenDown: true
    });
    log18(state, '无助的旅客进入 ' + ((state.locations[target] || {}).name || target) + '。');
  });

  /* ---------------- 02195 血色祭坛 ---------------- */

  function botaHard95(state) {
    return state && (state.difficulty === 'hard' || state.difficulty === 'expert');
  }

  function botaAddThreat95(state, inv, kind, card, text) {
    if (!inv) return;
    inv.threats = inv.threats || [];
    const id = (state.nextBotaThreatId = (state.nextBotaThreatId || 0) + 1);
    inv.threats.push({
      id: id, kind: kind, card: (card && (card.id || card.code)) || null,
      name: (card && card.name) || kind, text: text || (card && card.text) || '',
      discardOnResolve: false
    });
    log18(state, inv.name + ' 的威胁区增加「' + ((card && card.name) || kind) + '」。');
  }

  function botaHasThreat95(inv, kind) {
    return !!(inv && (inv.threats || []).some((t) => t && t.kind === kind));
  }

  function botaRemoveThreat95(state, inv, kind) {
    if (!inv) return false;
    const before = (inv.threats || []).length;
    inv.threats = (inv.threats || []).filter((t) => !(t && t.kind === kind));
    const removed = before !== inv.threats.length;
    if (removed) log18(state, inv.name + ' 弃掉威胁区里的「' + kind + '」。');
    return removed;
  }

  function botaSinkOne95(state, reason) {
    state.sacrificePool = state.sacrificePool || [];
    if (!state.sacrificePool.length) {
      log18(state, '潜在牺牲池已经空了。');
      return null;
    }
    const idx = Math.floor(Math.random() * state.sacrificePool.length);
    const gone = state.sacrificePool.splice(idx, 1)[0];
    const name = (gone && (gone.name || gone)) || '一名村民';
    state.agendaSacrifices = state.agendaSacrifices || [];
    state.agendaSacrifices.push({ name: name, reason: reason || 'agenda' });
    state.flags = state.flags || {};
    state.flags.sacrificedToYog = state.flags.sacrificedToYog || [];
    state.flags.sacrificedToYog.push(name);
    log18(state, name + ' 被放到密谋牌库底下（献给犹格·索托斯）。');
    return name;
  }

  function botaSinkAll95(state) {
    const names = [];
    while (state.sacrificePool && state.sacrificePool.length) {
      const n = botaSinkOne95(state, 'no-resolution');
      if (n) names.push(n);
    }
    return names;
  }

  function botaDealUnder95(state, rng) {
    const active = Object.keys(state.locations || {})
      .filter((id) => /^0220[2-9]$/.test(id) || /^0221[0-3]$/.test(id))
      .filter((id) => state.locations[id] && state.locations[id].inPlay !== false);
    if (active.length !== 5) return;
    const items = [
      { kind: 'chamber', name: '隐藏密室' },
      { kind: 'key', name: '密室的钥匙' }
    ];
    for (let i = 0; i < 3; i++) {
      const c = state.encounter && state.encounter.deck && state.encounter.deck.pop();
      if (c) items.push({ kind: 'encounter', name: c.name || c.id, card: c });
    }
    const rand = typeof rng === 'function' ? rng : Math.random;
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = items[i]; items[i] = items[j]; items[j] = t;
    }
    active.forEach((id, i) => { state.locations[id].under = items[i] || null; });
    log18(state, '隐藏密室、密室的钥匙与遭遇牌库顶 3 张牌被随机放在 5 个地点底下。');
  }

  function botaRevealUnder95(state, inv, loc) {
    if (!state || !loc || !loc.under) return;
    const item = loc.under;
    loc.under = null;
    if (item.kind === 'key') {
      state.storyAssets = state.storyAssets || [];
      state.storyAssets.push({
        key: 'chamberKey95', code: '02215', name: '密室的钥匙', keyItem: true,
        controller: inv.id, location: inv.location, text: '快速：若隐藏密室与你的地点相连，将钥匙附属到隐藏密室。'
      });
      log18(state, inv.name + ' 取得密室的钥匙。');
      return;
    }
    if (item.kind === 'chamber') {
      const chamber = state.locations['02214'];
      if (!chamber) return;
      chamber.inPlay = true;
      chamber.revealed = true;
      chamber.connectedTo = loc.id;
      chamber.links = [loc.id];
      loc.links = loc.links || [];
      if (loc.links.indexOf('02214') < 0) loc.links.push('02214');
      log18(state, '隐藏密室从' + loc.name + '底下显现，并与该地点相连。');
      return;
    }
    if (item.kind === 'encounter' && item.card) {
      state.encounter = state.encounter || { deck: [], discard: [] };
      state.encounter.discard = state.encounter.discard || [];
      state.encounter.discard.push(item.card);
      log18(state, inv.name + ' 抽出' + loc.name + '底下的遭遇牌：' + (item.card.name || '遭遇牌'));
      E.helpers.resolveEncounterCard(state, item.card, Math.random, inv);
    }
  }

  function botaKey95(state, inv) {
    return (state.storyAssets || []).find((a) => a && a.code === '02215' && String(a.controller) === String(inv.id));
  }

  E.registerEncounterEffect('botaUnhallowedCountry', (state, card, rng, inv) => {
    botaAddThreat95(state, inv, 'unhallowed', card, '你不能打出盟友支援；你控制的所有盟友印刷文本视为空白。在你的回合结束时，检定意志(3)。失败：弃掉不谐之地。');
  });

  E.registerEncounterEffect('botaSordidSilent', (state, card, rng, inv) => {
    state.encounter.discard = (state.encounter.discard || []).filter((c) => c !== card);
    const loc = state.locations[inv.location];
    if (loc) {
      loc.sordid = true;
      loc.sordidCount = (Number(loc.sordidCount) || 0) + 1;
      loc.sordidCard = card.id || card.code || '02089';
      log18(state, card.name + ' 被附属到' + loc.name + '。');
    }
  });

  E.registerEncounterEffect('botaEagerDeath', (state, card, rng, inv) => {
    const diff = 2 + Math.max(0, Number(inv.damage) || 0);
    E.helpers.runTestThen(state, 'will', diff, rng || Math.random, { inv: inv, label: '急于求死（意志 ' + diff + '）' }, (success) => {
      if (!success) {
        E.helpers.takeHorror(state, inv, 2);
        log18(state, '急于求死失败：' + inv.name + ' 受到 2 点恐惧。');
      }
      return { ok: true, state: state };
    });
  });

  E.registerEncounterEffect('botaOnWings', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'agi', 4, rng || Math.random, { inv: inv, label: '乘翼而来（敏捷 4）' }, (success) => {
      if (!success) {
        E.helpers.takeHorror(state, inv, 1);
        E.helpers.takeDamage(state, inv, 1);
        (state.enemies || []).forEach((e) => {
          if (!e || e.card === '01172' || e.key === 'huntingNightgaunt') return;
          e.engagedWith = (e.engagedWith || []).filter((id) => String(id) !== String(inv.id));
          e.engaged = false;
        });
        E.helpers.moveInvestigator(state, inv, '02201', { via: 'effect' });
        log18(state, '乘翼而来失败：' + inv.name + ' 受到 1 点恐惧和 1 点伤害，与其它敌人解除交战并移动至公共空地。');
      }
      return { ok: true, state: state };
    });
  });

  E.registerEncounterEffect('botaAncientEvils', (state, card, rng, inv) => {
    E.helpers.addDoom(state, 1);
    log18(state, '远古恶灵：在当前议程上放置 1 个毁灭标记。');
  });

  E.registerEncounterEffect('botaStrangeSigns', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'int', 3, rng || Math.random, { inv: inv, label: '怪异标记（智力 3）' }, (success) => {
      if (!success) {
        const n = E.helpers.livingPlayers(state).length >= 3 ? 2 : 1;
        const loc = state.locations[inv.location];
        if (loc) loc.clues = (Number(loc.clues) || 0) + n;
        log18(state, '怪异标记失败：' + inv.name + ' 所在地点增加 ' + n + ' 个线索。');
      }
      return { ok: true, state: state };
    });
  });

  E.registerEncounterEffect('botaRottingRemains', (state, card, rng, inv) => {
    E.helpers.runTestThen(state, 'will', 3, rng || Math.random, { inv: inv, label: '腐烂的尸体（意志 3）' }, (success) => {
      if (!success) {
        const by = Math.max(1, Number(state.lastTest && state.lastTest.by) || 1);
        E.helpers.takeHorror(state, inv, by);
        log18(state, '腐烂的尸体失败：' + inv.name + ' 受到 ' + by + ' 点恐惧。');
      }
      return { ok: true, state: state };
    });
  });

  E.registerEncounterEffect('botaPsychopomp', (state, card, rng, inv) => {
    const living = E.helpers.livingPlayers(state);
    const add = (p) => {
      botaAddThreat95(state, p, 'psychopomp', card, '强制：当你将受到伤害时，受到 2 点额外伤害并弃掉灵魂之歌。');
      state.encounter.discard = (state.encounter.discard || []).filter((c) => c !== card);
      log18(state, card.name + ' 被放入' + p.name + '的威胁区。');
    };
    if (living.length <= 1) {
      add(inv);
      return;
    }
    state.pendingChoice = {
      id: 'botaPsychopompTarget', kind: 'botaPsychopompTarget', inv: inv.id, invName: inv.name,
      title: '灵魂之歌',
      text: '选择任意一名调查员，把灵魂之歌放入其威胁区。',
      options: living.map((p) => ({ key: String(p.id), label: p.name })),
      data: { card: 'botaPsychopompTarget', resumeMythos: true }
    };
  });

  E.registerEncounterEffect('botaKidnapped', (state, card, rng, inv) => {
    state.pendingChoice = {
      id: 'botaKidnappedStat', kind: 'botaKidnappedStat', inv: inv.id, invName: inv.name,
      title: '绑架！',
      text: '选择意志(4)或敏捷(4)检定。失败时，若你控制一名盟友，将其放入潜在牺牲池，并把绑架！附属到当前议程。',
      options: [
        { key: 'will', label: '意志(4)' },
        { key: 'agi', label: '敏捷(4)' }
      ],
      data: { card: 'botaKidnappedStat', resumeMythos: true }
    };
  });

  function botaKidnapFail95(state, inv, card) {
    const ally = (inv.assets || []).find((a) => {
      const c = (E.CARDS || {})[a] || {};
      return c.type === 'asset' && (/盟友|Ally/.test(String(c.traits || '')) || /盟友|Ally/.test(String(c.subtype || '')));
    });
    if (!ally) {
      E.helpers.takeDamage(state, inv, 2);
      log18(state, '绑架！失败且没有盟友：' + inv.name + ' 受到 2 点伤害。');
      return;
    }
    const c = (E.CARDS || {})[ally] || {};
    inv.assets = (inv.assets || []).filter((a) => a !== ally);
    state.sacrificePool = state.sacrificePool || [];
    state.sacrificePool.push({ key: ally, name: c.name || '盟友' });
    state.agenda = state.agenda || {};
    state.agenda.kidnapped = (Number(state.agenda.kidnapped) || 0) + 1;
    state.encounter.discard = (state.encounter.discard || []).filter((x) => x !== card);
    log18(state, (c.name || '一名盟友') + ' 被绑架，绑架！附属到当前议程。');
  }

  E.defineScenario({
    key: 'oa_02195', scenarioId: '02195',
    chapter: 'The Dunwich Legacy · 第五章',
    campaign: 'The Dunwich Legacy',
    name: '血色祭坛', subtitle: 'Blood on the Altar',
    order: 20105, next: 'oa_02236', xp: 2,
    campaignFlags: ['silasDead', 'silasRestored', 'silasAngry', 'silasBanished', 'ritualCompleted', 'sacrificedToYog'],
    start: '02201', startLabel: '从公共空地进村',
    canResign: true, resignAt: ['02201'],
    bossResolveOnDefeat: false,
    intro: '敦威治的村民一个接一个失踪。线索指向村外那座锁着的密室。',
    how: '官方流程：公共空地为起点；六对地点各随机保留一张，再从六张中随机移除一张，只留五张；隐藏密室、钥匙和遭遇牌库顶 3 张随机藏在五个地点底下。第一幕进入隐藏密室即推进，背面揭示全村、集中所有线索并放出塞拉斯·毕晓普；第二幕击败他走 R1，或密室线索清空后按《死灵之书》是否在场上走 R2/R3。',
    map: '02201>02202,02203,02204,02205,02206,02207,02208,02209,02210,02211,02212,02213;02202>02201;02203>02201;02204>02201;02205>02201;02206>02201;02207>02201;02208>02201;02209>02201;02210>02201;02211>02201;02212>02201;02213>02201',
    setup: [
      { op: 'variant', cards: ['02202', '02203'], pick: 1 },
      { op: 'variant', cards: ['02204', '02205'], pick: 1 },
      { op: 'variant', cards: ['02206', '02207'], pick: 1 },
      { op: 'variant', cards: ['02208', '02209'], pick: 1 },
      { op: 'variant', cards: ['02210', '02211'], pick: 1 },
      { op: 'variant', cards: ['02212', '02213'], pick: 1 }
    ],
    locations: {
      '02201': { resign: true },
      '02202': { enemyHorrorBonus: 1 },
      '02203': { exclusive: true },
      '02204': { enemyEvadeBonus: 1 },
      '02205': { onInvestigateFail: [{ flipClueToDoom: true }] },
      '02206': { noResources: true },
      '02207': { ability: { label: '行动：花 1 资源，从牌库顶 3 张找 1 张道具', cost: 1, resources: 1, ops: [{ searchDeck: { count: 3, take: 1, trait: '道具' } }] } },
      '02208': {
        onReveal: [{ searchEncounterCard: { id: '02224', enemy: 'dwlMouthServant', at: '02201', shuffleDeck: true, name: '类人敌人' } }]
      },
      '02209': {
        ability: {
          label: '行动：选择并弃掉 1 张手牌，获得 2 资源', cost: 1,
          can(state, inv) { return !!(inv && inv.hand && inv.hand.length); },
          use(state, inv) {
            const options = inv.hand.map((id, i) => ({ key: String(i), label: ((E.CARDS || {})[id] || {}).name || id }));
            state.pendingChoice = {
              id: 'bota02209', kind: 'bota02209', inv: inv.id, invName: inv.name,
              title: '奥斯本杂货店', text: '选择并弃掉 1 张手牌，然后获得 2 资源。',
              options: options, data: { card: 'bota02209' }
            };
            return { ok: true, state: state, text: '选择要弃掉的手牌' };
          }
        }
      },
      '02210': { noEvents: true },
      '02211': { onReveal: [{ searchEncounterCard: { id: '01172', enemy: 'huntingNightgaunt', at: '02201', shuffleDeck: true, name: '夜魇敌人' } }] },
      '02212': { noSkillCommit: true },
      '02213': { noClueOutsideInvestigate: true },
      '02214': {
        inPlay: false, revealed: true, lockedBy: 'chamberKeyAttached', clues: 0,
        victory: 2, onEnter: [{ flag: 'chamberSeen' }]
      }
    },
    enemies: {
      silas: {
        card: '02216', name: '塞拉斯·毕晓普', massive: true, noAoO: true, victory: 2,
        fight: 3, evade: 7, health: 6, healthPerInvestigator: true, damage: 2, horror: 2,
        traits: '怪物. 憎恶. 精英'
      },
      dwlMouthServant: { card: '02224', name: '百口之物的仆人', fight: 3, evade: 1, health: 2, damage: 2, horror: 0, retaliate: true, spawnAnyEmpty: true, defeatDiscoverAnyClue: true, traits: '类人' },
      whippoorwill: { card: '02090', name: '夜鹰', fight: 2, evade: 4, health: 1, damage: 0, horror: 1, aloof: true, hunter: true, traits: '生物' },
      huntingNightgaunt: { card: '01172', name: '追猎夜魇', fight: 3, evade: 1, health: 4, damage: 1, horror: 1, hunter: true, doubleEvadePenalty: true, traits: '夜魇' }
    },
    act: [
      {
        id: '02199', name: '寻找答案', clues: 0,
        autoAdvance: { enter: '02214' },
        onAdvance: [
          { reveal: 'all' },
          { collectAllCluesTo: '02214' },
          { spawn: { enemy: 'silas', at: '02214' } },
          { label: '第二幕 · 野兽的牢笼' }
        ]
      },
      { id: '02200', name: '野兽的牢笼', clues: 0, objective: '击败塞拉斯·毕晓普 → R1；密室无线索 → R2/R3' }
    ],
    agenda: [
      { id: '02196', name: '奇怪的失踪案', doom: 6, onAdvance: [{ sinkSacrifice: { min: 3 } }] },
      { id: '02197', name: '他饿了', doom: 6, onAdvance: [{ sinkSacrifice: { min: 2 } }] },
      { id: '02198', name: '怪兽的美餐', doom: 7, terminal: true, onAdvance: [{ sinkAllSacrifice: true }, { flag: 'ritualCompleted' }, { retreatAll: true }] }
    ],
    on: {
      enemyDefeat: [
        { when: { enemy: 'silas', actStage: 2 }, ops: [{ resolve: { choices: ['R1'], title: '斩断祭坛', text: '塞拉斯·毕晓普倒下，祭坛的火熄灭了。' } }] }
      ],
      investigate: [
        {
          when: { actStage: 2, loc: '02214', locClues: 0 },
          ops: [{
            if: { flag: 'tomeKept' },
            then: [{ resolve: { choices: ['R2'], title: '恢复塞拉斯', text: '你们用《死灵之书》的咒文让塞拉斯恢复了人形。' } }],
            else: [{ resolve: { choices: ['R3'], title: '放逐塞拉斯', text: '你们用密室里的手稿放逐了塞拉斯。' } }]
          }]
        }
      ],
      enter: [
        {
          when: { actStage: 2, loc: '02214', locClues: 0 },
          ops: [{
            if: { flag: 'tomeKept' },
            then: [{ resolve: { choices: ['R2'], title: '恢复塞拉斯', text: '你们用《死灵之书》的咒文让塞拉斯恢复了人形。' } }],
            else: [{ resolve: { choices: ['R3'], title: '放逐塞拉斯', text: '你们用密室里的手稿放逐了塞拉斯。' } }]
          }]
        }
      ]
    },
    encounters: [
      { key: 'dwlMouthServant', id: '02224', name: '百口之物的仆人', traits: '类人', spawnAnyEmpty: true, retaliate: true },
      { key: 'dwlMouthServant', id: '02224', name: '百口之物的仆人', traits: '类人', spawnAnyEmpty: true, retaliate: true },
      { key: 'dwlMouthServant', id: '02224', name: '百口之物的仆人', traits: '类人', spawnAnyEmpty: true, retaliate: true },
      { id: '02220', name: '绑架！', effect: 'botaKidnapped' },
      { id: '02220', name: '绑架！', effect: 'botaKidnapped' },
      { id: '02220', name: '绑架！', effect: 'botaKidnapped' },
      { id: '02221', name: '灵魂之歌', effect: 'botaPsychopomp', peril: true },
      { id: '02221', name: '灵魂之歌', effect: 'botaPsychopomp', peril: true },
      { id: '02222', name: '怪异标记', effect: 'botaStrangeSigns' },
      { id: '02222', name: '怪异标记', effect: 'botaStrangeSigns' },
      { id: '02223', name: '腐烂的尸体', effect: 'botaRottingRemains' },
      { id: '02223', name: '腐烂的尸体', effect: 'botaRottingRemains' },
      { id: '02223', name: '腐烂的尸体', effect: 'botaRottingRemains' },
      { id: '02088', name: '不谐之地', effect: 'botaUnhallowedCountry' },
      { id: '02088', name: '不谐之地', effect: 'botaUnhallowedCountry' },
      { id: '02089', name: '肮脏与寂静', effect: 'botaSordidSilent' },
      { id: '02089', name: '肮脏与寂静', effect: 'botaSordidSilent' },
      { key: 'whippoorwill', id: '02090', name: '夜鹰', traits: '生物', aloof: true, hunter: true },
      { key: 'whippoorwill', id: '02090', name: '夜鹰', traits: '生物', aloof: true, hunter: true },
      { key: 'whippoorwill', id: '02090', name: '夜鹰', traits: '生物', aloof: true, hunter: true },
      { id: '02091', name: '急于求死', effect: 'botaEagerDeath' },
      { id: '02091', name: '急于求死', effect: 'botaEagerDeath' },
      { key: 'huntingNightgaunt', id: '01172', name: '追猎夜魇', traits: '夜魇', hunter: true, doubleEvadePenalty: true },
      { key: 'huntingNightgaunt', id: '01172', name: '追猎夜魇', traits: '夜魇', hunter: true, doubleEvadePenalty: true },
      { id: '01173', name: '乘翼而来', effect: 'botaOnWings' },
      { id: '01173', name: '乘翼而来', effect: 'botaOnWings' },
      { id: '01166', name: '远古恶灵', effect: 'botaAncientEvils' },
      { id: '01166', name: '远古恶灵', effect: 'botaAncientEvils' },
      { id: '01166', name: '远古恶灵', effect: 'botaAncientEvils' }
    ],
    resolutions: {
      R0: { label: '没有结局', text: '哀嚎的夜鹰渐渐远去，敦威治陷入死寂。失踪的村民再也没有回来，仪式已经完成。', result: 'lose', flags: { ritualCompleted: true } },
      R1: { label: 'R1 · 让毕晓普解脱', text: '塞拉斯·毕晓普死了，但祭坛下的东西还在。', result: 'win', flags: { silasDead: true } },
      R2: { label: 'R2 · 恢复塞拉斯', text: '你们用《死灵之书》的咒文让塞拉斯恢复了人形，并取得了一枚银色吊坠。', result: 'win', flags: { silasRestored: true, silasAngry: true } },
      R3: { label: 'R3 · 放逐塞拉斯', text: '你们用密室里的手稿放逐了塞拉斯，敦威治暂时得救了。', result: 'win', flags: { silasBanished: true } }
    },
    winText: '祭坛的火灭了，村子安静下来。',
    loseText: '敦威治的夜色把你们也吞了进去。'
  });

  const sc95 = E.SCENARIOS && E.SCENARIOS.oa_02195;
  if (sc95) {
    sc95.tokenRules = {
      skull(state) {
        const inPlay = Object.keys(state.locations || {}).map((id) => state.locations[id])
          .filter((l) => l && l.inPlay !== false);
        const noEncounter = inPlay.filter((l) => !(l.under && l.under.kind === 'encounter')).length;
        return -(botaHard95(state) ? noEncounter : Math.min(4, noEncounter));
      },
      cultist: (state) => (botaHard95(state) ? -4 : -2),
      tablet: (state) => (botaHard95(state) ? -3 : -2),
      elder_thing: -3,
      auto_fail: -99
    };
    sc95.revealAnotherToken = (state, token, inv) => token === 'tablet'
      && (botaHard95(state) || (inv && String(inv.location) === '02214'));
    sc95.encounterSurge = (state, inv, card) => !!(card && String(card.id) === '02221');
    sc95.resourceGainBlocked = (state, inv) => {
      const loc = state.locations && state.locations[inv.location];
      return !!(loc && loc.noResources);
    };
    sc95.playBlocked = (state, inv, card) => {
      if (!botaHasThreat95(inv, 'unhallowed')) return false;
      const c = card || {};
      const isAlly = c.ally || /盟友|Ally/.test(String(c.traits || '') + ' ' + String(c.subtype || ''));
      return c.type === 'asset' && isAlly;
    };
    sc95.statModifier = (state, inv, key) => {
      const at = state.locations && state.locations[inv.location];
      if (!at) return 0;
      let mod = 0;
      const n = (state.enemies || []).filter((e) => e && e.health > 0 && (e.card === '02090' || e.key === 'whippoorwill') && e.location === inv.location).length;
      if (n) mod -= n;
      if (botaHasThreat95(inv, 'unhallowed')) {
        (inv.assets || []).forEach((a) => {
          const c = (E.CARDS || {})[a] || {};
          const isAlly = c.ally || /盟友|Ally/.test(String(c.traits || '') + ' ' + String(c.subtype || ''));
          if (isAlly && c[key]) mod -= Number(c[key]) || 0;
        });
      }
      return mod;
    };
    sc95.revealUnder = botaRevealUnder95;

    sc95.locationAbilitiesFor = function (state, loc, inv) {
      const out = [];
      const base = sc95.locationAbilities && sc95.locationAbilities[loc.id];
      if (base) out.push(base);
      if (loc.under && !(Number(loc.clues) || 0)) {
        out.push({
          label: '快速：此处无线索，抽走地点底下的卡牌（团队一次）',
          cost: 0,
          can(state2, inv2) {
            if (inv2.location !== loc.id) return '必须在此地点';
            if ((Number(loc.clues) || 0) > 0) return '这里还有线索';
            return null;
          },
          use(state2, inv2) {
            const label = (loc.under && loc.under.name) || '地点底下的卡牌';
            botaRevealUnder95(state2, inv2, loc);
            return { ok: true, state: state2, text: '抽走了' + label };
          }
        });
      }
      const chamber = state.locations && state.locations['02214'];
      if (chamber && chamber.inPlay !== false && chamber.connectedTo === loc.id
        && !state.flags.chamberKeyAttached) {
        const key = botaKey95(state, inv);
        if (key) {
          out.push({
            label: '快速：将密室的钥匙附属到隐藏密室', cost: 0,
            can(state2, inv2) {
              if (inv2.location !== loc.id) return '必须在此地点';
              if (!botaKey95(state2, inv2)) return '你不控制密室的钥匙';
              return null;
            },
            use(state2, inv2) {
              const k = botaKey95(state2, inv2);
              if (!k) return { ok: false, msg: '你不控制密室的钥匙' };
              k.attachedTo = '02214';
              k.location = '02214';
              state2.flags.chamberKeyAttached = true;
              log18(state2, inv2.name + ' 把密室的钥匙附属到隐藏密室，门锁打开了。');
              return { ok: true, state: state2, text: '隐藏密室的门锁打开了' };
            }
          });
        }
      }
      return out;
    };

    const oldSetup95 = sc95.hooks && sc95.hooks.setup;
    sc95.hooks = sc95.hooks || {};
    sc95.hooks.setup = function (state, payload) {
      if (oldSetup95) oldSetup95(state, payload);
      const rng = (payload && payload.rng) || Math.random;
      const six = Object.keys(state.locations || {}).filter((id) => /^0220[2-9]$/.test(id) || /^0221[0-3]$/.test(id));
      if (six.length > 5) {
        const drop = six[Math.floor(rng() * six.length)];
        const dropName = (state.locations[drop] && state.locations[drop].name) || drop;
        delete state.locations[drop];
        Object.values(state.locations).forEach((l) => { l.links = (l.links || []).filter((x) => x !== drop); });
        state.gameRemoved = state.gameRemoved || [];
        state.gameRemoved.push(drop);
        log18(state, '随机移除了一个地点：' + dropName);
      }
      botaDealUnder95(state, rng);
      state.sacrificePool = [
        { name: '泽布伦·惠特利' }, { name: '厄尔·索耶' }, { name: '亨利·阿米蒂奇博士' },
        { name: '弗朗西斯·摩根博士' }, { name: '沃伦·莱斯教授' }
      ];
      state.agendaSacrifices = [];
      state.flags = state.flags || {};
      state.flags.chamberKeyAttached = false;
    };

    const oldEnter95 = sc95.hooks.enterLocation;
    sc95.hooks.enterLocation = function (state, payload) {
      if (oldEnter95) oldEnter95(state, payload);
      const inv = payload && payload.inv;
      if (!inv) return;
      (state.storyAssets || []).forEach((a) => {
        if (a && a.code === '02215' && String(a.controller) === String(inv.id) && !a.attachedTo) a.location = inv.location;
      });
    };

    const oldAgenda95 = sc95.hooks.agendaAdvanced;
    sc95.hooks.agendaAdvanced = function (state, payload) {
      if (oldAgenda95) oldAgenda95(state, payload);
      if (!state) return;
      Object.values(state.locations || {}).forEach((l) => {
        if (l && l.sordid) {
          l.sordid = false;
          l.sordidCard = null;
          log18(state, '议程推进，' + l.name + ' 的「肮脏与寂静」被弃掉。');
        }
      });
      const kidnapped = Number(state.agenda && state.agenda.kidnapped) || 0;
      for (let i = 0; i < kidnapped; i++) botaSinkOne95(state, 'kidnapped');
      if (state.agenda) state.agenda.kidnapped = 0;
      if (payload && payload.terminal) {
        state.pendingResolution = {
          id: '02195-no-resolution', title: '没有结局',
          text: '哀嚎的夜鹰渐渐远去，敦威治陷入死寂。失踪的村民再也没有回来，仪式已经完成。',
          choices: ['R0']
        };
      }
    };

    sc95.hooks.testResolved = function (state, ctx) {
      if (!state || !ctx) return;
      const inv = ctx.inv || state.inv;
      if (!inv) return;
      if (ctx.token === 'cultist' && !ctx.success && !botaHard95(state)) {
        const loc = state.locations[inv.location];
        if (loc) {
          loc.clues = (Number(loc.clues) || 0) + 1;
          log18(state, '邪教徒标记失败：' + loc.name + ' 增加 1 个线索。');
        }
      }
      if (ctx.token === 'elder_thing' && (botaHard95(state) || !ctx.success)) {
        E.helpers.addDoom(state, 1);
        log18(state, '旧日标记：在当前议程上放置 1 个毁灭标记。');
      }
    };

    sc95.hooks.roundEnd = function (state) {
      Object.values(state.locations || {}).forEach((loc) => {
        if (!loc || !loc.sordid || loc.inPlay === false) return;
        E.helpers.livingPlayers(state).filter((p) => p.location === loc.id).forEach((p) => {
          E.helpers.takeHorror(state, p, 1);
          log18(state, loc.name + ' 的「肮脏与寂静」：' + p.name + ' 受到 1 点恐惧。');
        });
      });
    };

    sc95.hooks.playerTurnEnd = function (state, payload) {
      const inv = payload && payload.inv;
      if (!inv || !botaHasThreat95(inv, 'unhallowed')) return;
      E.helpers.runTestThen(state, 'will', 3, Math.random, { inv: inv, label: '不谐之地（意志 3）' }, (success) => {
        if (!success) botaRemoveThreat95(state, inv, 'unhallowed');
        return { ok: true, state: state };
      });
    };

    E.registerHook('damageWouldApply', function (state, req) {
      if (!state || state.scenario !== 'oa_02195' || !req || !req.inv) return;
      const t = (req.inv.threats || []).find((x) => x && x.kind === 'psychopomp');
      if (!t) return;
      req.amount = Math.max(0, Number(req.amount) || 0) + 2;
      botaRemoveThreat95(state, req.inv, 'psychopomp');
      log18(state, '灵魂之歌：' + req.inv.name + ' 本次伤害额外 +2，然后弃掉灵魂之歌。');
    });

    sc95.hooks.choiceResolved = function (state, ctx) {
      if (!state || !ctx || !ctx.data) return;
      if (ctx.data.card === 'bota02209') {
        const inv = (state.players || []).find((p) => String(p.id) === String(ctx.inv)) || state.inv;
        if (!inv) return;
        const idx = Number(ctx.choice);
        if (idx >= 0 && idx < inv.hand.length) {
          const id = inv.hand.splice(idx, 1)[0];
          inv.discard = inv.discard || [];
          inv.discard.push(id);
          log18(state, inv.name + ' 弃掉 ' + (((E.CARDS || {})[id] || {}).name || id) + '。');
        }
        inv.resources = (Number(inv.resources) || 0) + 2;
        log18(state, inv.name + ' 获得 2 资源。');
        return;
      }
      if (ctx.data.card === 'botaPsychopompTarget') {
        const p = (state.players || []).find((x) => String(x.id) === String(ctx.choice));
        if (p) {
          botaAddThreat95(state, p, 'psychopomp', { id: '02221', name: '灵魂之歌' }, '强制：当你将受到伤害时，受到 2 点额外伤害并弃掉灵魂之歌。');
          state.encounter.discard = (state.encounter.discard || []).filter((c) => !(c && c.id === '02221'));
        }
        return;
      }
      if (ctx.data.card === 'botaKidnappedStat') {
        const inv = (state.players || []).find((p) => String(p.id) === String(ctx.inv)) || state.inv;
        if (!inv) return;
        const stat = ctx.choice === 'agi' ? 'agi' : 'will';
        E.helpers.runTestThen(state, stat, 4, Math.random, { inv: inv, label: '绑架！（' + (stat === 'agi' ? '敏捷' : '意志') + ' 4）' }, (success) => {
          if (!success) {
            const card = (state.encounter && state.encounter.discard || []).slice().reverse()
              .find((c) => c && String(c.id) === '02220') || { id: '02220', name: '绑架！' };
            botaKidnapFail95(state, inv, card);
          }
          return { ok: true, state: state };
        });
      }
    };
  }

  /* ---------------- 02236 无人知晓 ---------------- */

  const BLOOD_LOCS = ['02244', '02245', '02246', '02247', '02248', '02249', '02250', '02251', '02252', '02253'];

  E.defineScenario({
    key: 'oa_02236', scenarioId: '02236',
    chapter: 'The Dunwich Legacy · 第六章',
    campaign: 'The Dunwich Legacy',
    name: '无人知晓', subtitle: 'Undimensioned and Unseen',
    order: 20106, next: 'oa_02274', xp: 0,
    campaignFlags: ['sacrificedToYog', 'broodEscaped', 'townsfolkCalmed'],
    start: '02242', startLabel: '从敦威治村出发',
    canResign: true, resignAt: ['02242', '02243'],
    bossResolveOnDefeat: false,
    alienRage: true,
    intro: '阿米蒂奇译出的咒文能伤到那些看不见的东西。你们必须赶在它们毁掉整个敦威治前动手。',
    how: '官方流程：六个地点各两种版本随机保留；第一幕在沃特雷家废墟组队付 2 线索，背面给每人 1 张深奥的咒文；第二幕尽可能多地击败犹格·索托斯之子，场上和放一边都没有时进 R2；每张密谋到阈值都会从放一边的子嗣里再放一只出来。',
    map: [
      '02242>02244,02245,02246,02247,02248,02249',
      '02243>02244,02245,02246,02247,02248,02249',
      '02244>02242,02243,02246,02247',
      '02245>02242,02243,02246,02247',
      '02246>02242,02243,02244,02245,02250,02251',
      '02247>02242,02243,02244,02245,02250,02251',
      '02248>02242,02243,02252,02253',
      '02249>02242,02243,02252,02253',
      '02250>02246,02247,02252,02253',
      '02251>02246,02247,02252,02253',
      '02252>02248,02249,02250,02251',
      '02253>02248,02249,02250,02251'
    ].join(';'),
    setup: [
      { op: 'variant', cards: ['02242', '02243'], pick: 1 },
      { op: 'variant', cards: ['02244', '02245'], pick: 1 },
      { op: 'variant', cards: ['02246', '02247'], pick: 1 },
      { op: 'variant', cards: ['02248', '02249'], pick: 1 },
      { op: 'variant', cards: ['02250', '02251'], pick: 1 },
      { op: 'variant', cards: ['02252', '02253'], pick: 1 },
      { op: 'startAtAny', cards: ['02242', '02243'] }
    ],
    locations: {
      '02242': {
        ability: { label: '快速：放 1 个自己的线索到任意异形敌人身上（团队一次）', cost: 0, once: 'uauVillageTrick' }
      },
      '02243': {
        ability: { label: '行动：将一个犹格·索托斯之子朝敦威治村移动一次', cost: 1 }
      },
      '02244': { enemyEvadeBonus: -1, ability: { label: '快速：共同放最多 2 个线索到此处异形敌人身上（团队一次）', cost: 0, once: 'uauGlenTrick' } },
      '02245': { enemyEvadeBonus: -1, ability: { label: '快速：共同放最多 2 个线索到此处异形敌人身上（团队一次）', cost: 0, once: 'uauGlenTrickB' } },
      '02246': { ability: { label: '快速：从供应堆放 1 个线索到此处异形敌人身上（团队一次）', cost: 0, once: 'uauMeadowTrick' } },
      '02247': { ability: { label: '快速：每位在此地的调查员各放 1 个自己的线索到此处异形敌人身上（团队一次）', cost: 0, once: 'uauMeadowTrickB' } },
      '02248': { ability: { label: '快速：共同放最多 2 个线索到此处异形敌人身上（团队一次）', cost: 0, once: 'uauHeathTrick' } },
      '02249': {},
      '02250': { ability: { label: '快速：放最多 3 个自己的线索到此处异形敌人身上（团队一次）', cost: 0, once: 'uauRuinsTrick' } },
      '02251': { ability: { label: '行动：检定智力(4)；成功将一个子嗣朝任意方向移动一个地点', cost: 1 } },
      '02252': { ability: { label: '快速：放最多 2 个自己的线索到此处异形敌人身上（团队一次）', cost: 0, once: 'uauGardenTrick' } },
      '02253': { ability: { label: '快速：每位在此地的调查员各放 1 个自己的线索到此处异形敌人身上（团队一次）', cost: 0, once: 'uauGardenTrickB' } }
    },
    enemies: {
      brood: {
        card: '02255', name: '犹格·索托斯之子',
        massive: true, health: 1, healthBonusPerInvestigator: 1, fight: 6, evade: 3,
        damage: 2, horror: 2, traits: '怪物. 异形', immuneExcept: 'arcane', victory: 1
      },
      whippoorwill: {
        card: '02090', name: '夜鹰', fight: 2, evade: 4, health: 1, damage: 0, horror: 1,
        aloof: true, hunter: true, traits: '生物'
      },
      avianThrall: {
        card: '02094', name: '鸟之奴仆', fight: 5, evade: 3, health: 4, damage: 1, horror: 1,
        hunter: true, preyLowestStat: 'int', traits: '生物. 怪物. 异形'
      },
      wolfThrall: {
        card: '02095', name: '狼之奴仆', fight: 4, evade: 4, health: 3, damage: 1, horror: 1,
        hunter: true, retaliate: true, preyLowestStat: 'agi', spawnAt: 'farthest', traits: '生物. 怪物. 异形'
      }
    },
    act: [
      {
        id: '02240', name: '古阿拉伯手稿', clues: 2, cluesPerInvestigator: true,
        groupAt: ['02250', '02251'], objective: '沃特雷家废墟的调查员共同付线索',
        onAdvance: [
          { arcane: 1, each: true },
          { if: { flag: 'uauArmitageSacrificed' }, then: [{ doom: 1 }], else: [{ log: '阿米蒂奇译出了咒文的最后段落。' }] },
          { label: '第二幕 · 消灭他们！' }
        ]
      },
      {
        id: '02241', name: '消灭他们！', clues: 0,
        autoAdvance: { custom: (state) => uauNoBroodsLeft(state) },
        resolution: 'R2', resolutionTitle: '敦威治暂时安全了',
        resolutionText: '最后一只子嗣在咒文里化成了灰。'
      }
    ],
    agenda: [
      {
        id: '02237', name: '横冲直撞', doom: 5,
        onAdvance: [{ shuffleDiscard: true }, { spawnReserve: { enemy: 'brood', at: 'random' } }]
      },
      {
        id: '02238', name: '等待时机', doom: 6,
        onAdvance: [
          { shuffleDiscard: true },
          { spawnReserve: { enemy: 'brood', at: 'lead' } },
          { testAndAttack: { stat: 'agility', difficulty: 4, enemy: 'brood', lastSpawned: true, at: 'lead' } }
        ]
      },
      { id: '02239', name: '恐惧爆发', doom: 7, terminal: true, onAdvance: [{ resolve: { choices: ['R1'], title: '敦威治沦陷', text: '子嗣们把整座村庄拖进了看不见的维度。' } }] }
    ],
    on: {
      enemyDefeat: [
        {
          when: { enemy: 'brood', actStage: 2 },
          ops: [{
            if: { noEnemy: 'brood', noReserve: 'brood' },
            then: [{ flag: 'noBrood' }, { advanceAct: true }]
          }]
        }
      ]
    },
    encounters: [
      { id: '02256', name: '高耸的野兽', quantity: 4, effect: 'uauTowering', peril: true },
      { id: '02257', name: '破坏与毁灭', quantity: 3, effect: 'uauRuin', surgeIf: 'noBroodWithInvestigator' },
      { id: '02258', name: '吸引注意', quantity: 2, surge: true, ops: [{ moveSpawnsToMe: { enemy: 'brood' } }] },
      { id: '02259', name: '怪物的踪迹', quantity: 2, effect: 'uauTracks', peril: true },
      { id: '02090', name: '夜鹰', quantity: 3, enemy: 'whippoorwill' },
      { id: '02091', name: '渴望死亡', quantity: 2, effect: 'botaEagerDeath' },
      { id: '02094', name: '鸟之奴仆', quantity: 2, enemy: 'avianThrall' },
      { id: '02095', name: '狼之奴仆', quantity: 2, enemy: 'wolfThrall' },
      { id: '02096', name: '变异野兽', quantity: 2, effect: 'uauWickedBeast', surgeIf: 'noAlienEnemy' },
      { id: '02088', name: '不洁之地', quantity: 2, effect: 'uauUnhallowedCountry' },
      { id: '02089', name: '忍气吞声', quantity: 2, effect: 'botaSordidSilent' },
      { id: '01163', name: '腐烂的尸体', quantity: 3, effect: 'oa62Rotting' },
      { id: '01164', name: '呆若木鸡', quantity: 2, effect: 'oa62Frozen' },
      { id: '01165', name: '刺耳之声', quantity: 2, effect: 'oa62Dissonant' },
      { id: '01166', name: '远古恶魔', quantity: 3, effect: 'botaAncientEvils' }
    ],
    resolutions: {
      R1: {
        label: 'R1 · 敦威治沦陷', text: '子嗣们把整座村庄拖进了看不见的维度。', result: 'lose',
        apply(state) {
          const escaped = uauBroodsInPlay(state).length + uauReserveCount(state);
          state.flags = state.flags || {};
          state.flags.broodEscaped = escaped;
          state.flags.townsfolkCalmed = false;
          log18(state, '战役日志：' + escaped + ' 只犹格·索托斯之子逃入荒野。');
        }
      },
      R2: {
        label: 'R2 · 全部消灭', text: '最后一只子嗣被咒文撕碎，敦威治的镇民终于安定下来。', result: 'win',
        flags: { broodEscaped: 0, townsfolkCalmed: true }
      }
    },
    winText: '你们把那些看不见的东西赶回了它们该待的地方。',
    loseText: '敦威治在你们眼前消失了。'
  });

  /* ---------------- 02236 无人知晓：官方逐卡补强 ---------------- */

  const sc36 = E.SCENARIOS && E.SCENARIOS.oa_02236;
  const UAU_FORMULA = '02254';
  const UAU_ALIEN_TRAIT = '异形';

  function uauBroodsInPlay(state) {
    return (state.enemies || []).filter((e) => e && e.health > 0 && e.key === 'brood');
  }

  function uauReserveCount(state) {
    return (state.storyAssets || []).filter((a) => a && a.key === 'broodReserve').length;
  }

  function uauNoBroodsLeft(state) {
    return uauBroodsInPlay(state).length === 0 && uauReserveCount(state) === 0;
  }

  function uauHard(state) {
    const d = String((state && state.difficulty) || 'standard').toLowerCase();
    return d === 'hard' || d === 'expert';
  }

  function uauEffectiveFight(state, e, formula) {
    let f = Number(e && e.fight) || 0;
    if (state.agenda && Number(state.agenda.stage) >= 3 && /异形/.test(String((e && e.traits) || ''))) f += 1;
    if (formula && e && (e.cardId === '02094' || e.card === '02094')) f -= 3;
    return f;
  }

  function uauBroodAt(state, locId) {
    return uauBroodsInPlay(state).find((e) => e.location === locId);
  }

  function uauAllAlienEnemies(state) {
    return (state.enemies || []).filter((e) => e && e.health > 0
      && (e.key === 'brood' || String(e.traits || '').indexOf(UAU_ALIEN_TRAIT) >= 0));
  }

  function uauBroodVillage(state) {
    return state.locations['02242'] ? '02242' : (state.locations['02243'] ? '02243' : null);
  }

  function uauAddReserve(state, n) {
    state.storyAssets = state.storyAssets || [];
    for (let i = 0; i < n; i++) state.storyAssets.push({ key: 'broodReserve', name: '放在一边的子嗣' });
  }

  function uauSpawnBrood(state, locId) {
    if (!state.locations[locId]) return null;
    const e = E.helpers.spawnEnemy(state, 'brood', locId);
    if (e) log18(state, e.name + ' 在' + state.locations[locId].name + '现身');
    return e;
  }

  function uauAddFormulaSetAside(state) {
    state.storyAssets = state.storyAssets || [];
    for (let i = 1; i <= 4; i++) {
      if (state.storyAssets.some((a) => a && a.key === 'uauFormula:' + i)) continue;
      state.storyAssets.push({
        key: 'uauFormula:' + i, cardId: UAU_FORMULA, code: UAU_FORMULA,
        name: '深奥的咒文', location: 'setAside', setAside: true, controller: null
      });
    }
  }

  function uauPair(state, a, b) {
    return state.locations[a] && state.locations[a].inPlay !== false ? a
      : (state.locations[b] && state.locations[b].inPlay !== false ? b : a);
  }

  function uauSetup36(state, payload) {
    const rng = (payload && payload.rng) || state.rng || Math.random;
    const names = Array.isArray(state.flags && state.flags.sacrificedToYog)
      ? state.flags.sacrificedToYog.slice() : [];
    const count = names.length;
    state.flags = state.flags || {};
    state.rng = rng;
    state.flags.uauSacrificedCount = count;
    state.flags.uauSurvivors = Math.max(0, 5 - count);
    state.flags.uauArmitageSacrificed = names.some((n) => /阿米蒂奇|Armitage/i.test(String(n || '')));
    state.flags.uauRemovedCount = 0;

    state.storyAssets = (state.storyAssets || []).filter((a) => a && a.key !== 'broodReserve');
    state.enemies = (state.enemies || []).filter((e) => e.key !== 'brood');
    uauAddFormulaSetAside(state);

    if (count <= 1) {
      uauSpawnBrood(state, uauPair(state, '02244', '02245'));
      uauSpawnBrood(state, uauPair(state, '02248', '02249'));
      uauAddReserve(state, 3);
      state.flags.uauRemovedCount = 0;
      log18(state, '战役日志：牺牲名单不超过 1 人——2 只子嗣在场，另外 3 只放在一边。');
    } else if (count === 2) {
      uauSpawnBrood(state, uauPair(state, '02244', '02245'));
      uauAddReserve(state, 3);
      state.flags.uauRemovedCount = 1;
      log18(state, '战役日志：牺牲名单 2 人——1 只子嗣在冷泉幽谷，3 只放在一边，1 只移出游戏。');
    } else if (count === 3) {
      uauSpawnBrood(state, uauPair(state, '02244', '02245'));
      uauAddReserve(state, 2);
      state.flags.uauRemovedCount = 2;
      log18(state, '战役日志：牺牲名单 3 人——1 只子嗣在冷泉幽谷，2 只放在一边，2 只移出游戏。');
    } else {
      uauAddReserve(state, 2);
      state.flags.uauRemovedCount = 3;
      log18(state, '战役日志：牺牲名单 4 人及以上——3 只子嗣移出游戏，剩下 2 只放在一边，初始场上没有子嗣。');
    }

    // Powder of Ibn-Ghazi：在牌库中则可搜索并直接入场；X = 幸存者人数。
    (state.players || []).forEach((inv) => {
      inv.assetInstances = inv.assetInstances || [];
      let had = (inv.assets || []).indexOf('02219') >= 0;
      if (!had) {
        const idx = (inv.deck || []).indexOf('02219');
        if (idx >= 0) {
          inv.deck.splice(idx, 1);
          E.helpers.enterAssetInPlay(state, inv, '02219', { free: true, source: 'deck' });
          had = true;
          log18(state, inv.name + ' 从牌库中找到「伊本巴奇之粉末」并放置入场');
        }
      }
      if (had) {
        const inst = (inv.assetInstances || []).filter((x) => x && x.id === '02219').slice(-1)[0];
        if (inst) {
          inst.uses = Number(state.flags.uauSurvivors) || 0;
          inst.usesMax = inst.uses;
          inst.usesName = '线索';
        }
      }
    });

    // 每位调查员从收藏中随机获得 1 个基础疯狂/损伤/契约弱点，加入本战役剩余牌库。
    const weaknessPool = Object.keys(E.CARDS || {}).map((id) => E.CARDS[id]).filter((c) => c
      && c.subtype === 'basicweakness'
      && /损伤|疯狂|契约/.test(String(c.traits || '') + ' ' + String(c.text || '')));
    (state.players || []).forEach((inv) => {
      if (inv.flags && inv.flags.uauExtraWeakness) return;
      const pool = weaknessPool.filter((c) => (inv.deck || []).indexOf(c.id) < 0 && (inv.hand || []).indexOf(c.id) < 0);
      if (!pool.length) return;
      const pick = pool[Math.floor(rng() * pool.length)];
      inv.deck = inv.deck || [];
      inv.deck.push(pick.id);
      inv.flags = inv.flags || {};
      inv.flags.uauExtraWeakness = true;
      log18(state, inv.name + ' 获得随机基础弱点「' + pick.name + '」');
    });
  }

  if (sc36) {
    const prevSetup36 = sc36.hooks && sc36.hooks.setup;
    sc36.hooks = sc36.hooks || {};
    sc36.hooks.setup = function (state, payload) {
      if (prevSetup36) prevSetup36(state, payload);
      uauSetup36(state, payload);
    };

    sc36.chooseRandomLocation = function (state, pool, ctx, picked) {
      let loc = picked || pool[Math.floor(Math.random() * Math.max(1, pool.length))];
      if (loc !== '02245' || !state.locations['02245']) return loc;
      const here = E.helpers.livingPlayers(state).filter((p) => p.location === '02245');
      if (!here.length) return loc;
      const p = here[0];
      const ok = E.helpers.runTest(state, 'agi', 3, state.rng || Math.random, { inv: p, label: '冷泉幽谷：随机地点反应（敏捷 3）' });
      if (ok) {
        const alts = pool.filter((id) => id !== '02245');
        if (alts.length) {
          const alt = alts[Math.floor(Math.random() * alts.length)];
          log18(state, p.name + ' 在冷泉幽谷成功反应，随机地点改为' + state.locations[alt].name);
          return alt;
        }
      } else {
        log18(state, p.name + ' 在冷泉幽谷的反应失败，保留冷泉幽谷');
      }
      return loc;
    };

    sc36.encounterSurge = function (state, inv, card) {
      const id = String((card && (card.id || card.key)) || '');
      if (id === '02258') return true;
      if (id === '02096') return !uauAllAlienEnemies(state).length;
      if (id === '02257') {
        return !E.helpers.livingPlayers(state).some((p) => !!uauBroodAt(state, p.location));
      }
      return false;
    };

    sc36.statModifier = function (state, inv, key) {
      const loc = state.locations && state.locations[inv.location];
      let mod = 0;
      if (loc && (loc.id === '02250' || loc.id === '02251') && key === 'will') mod -= 1;
      const n = (state.enemies || []).filter((e) => e && e.health > 0
        && (e.card === '02090' || e.cardId === '02090') && e.location === inv.location).length;
      if (n) mod -= n;
      return mod;
    };

    sc36.enemyFightBonus = function (state, e, inv) {
      if (!e || (e.card !== '02094' && e.cardId !== '02094')) return 0;
      const actor = inv || state.inv;
      const hasGear = (actor && actor.assets || []).some((id) => {
        const c = E.CARDS && E.CARDS[id];
        return !!(c && /远程|枪械|法术/.test(String(c.traits || '')));
      });
      return hasGear ? -3 : 0;
    };

    sc36.playBlocked = function (state, inv, card) {
      if (!botaHasThreat95(inv, 'unhallowed')) return false;
      const c = card || {};
      return c.type === 'asset' && /盟友/.test(String(c.traits || '') + ' ' + String(c.subtype || ''));
    };

    sc36.assetUseBlocked = function (state, inv, card) {
      if (!botaHasThreat95(inv, 'unhallowed')) return false;
      return /盟友/.test(String((card && card.traits) || ''));
    };

    sc36.tokenRules = {
      skull(state) {
        const n = uauBroodsInPlay(state).length;
        return -(uauHard(state) ? 2 : 1) * n;
      },
      cultist: () => 0,
      tablet: () => 0,
      elder_thing: (state) => (uauHard(state) ? -5 : -3),
      auto_fail: -99
    };

    sc36.revealAnotherToken = (state, token) => token === 'cultist';

    sc36.testTokenOptions = function (state, flow, inv) {
      if (!flow || flow.token !== 'tablet') return [];
      const options = uauBroodsInPlay(state).filter((e) => (Number(e.clues) || 0) > 0).map((e) => ({
        key: 'scn:uauTablet:' + e.id,
        label: '从' + e.name + '上移除全部 ' + (Number(e.clues) || 0) + ' 个线索'
      }));
      return options;
    };

    sc36.testTokenChoice = function (state, flow, inv, choice) {
      const m = /^scn:uauTablet:(.+)$/.exec(String(choice || ''));
      if (!m) return;
      const e = (state.enemies || []).find((x) => String(x.id) === String(m[1]));
      if (!e) return;
      const n = Number(e.clues) || 0;
      e.clues = 0;
      flow.uauTabletHandled = true;
      log18(state, '石板标记：从' + e.name + '上移除 ' + n + ' 个线索，本次检定修正为 0。');
    };

    sc36.adjustTestFlow = function (state, flow, inv) {
      if (flow.token !== 'tablet' || flow.uauTabletHandled || flow.uauTabletApplied) return;
      flow.uauTabletApplied = true;
      if (uauHard(state)) {
        flow.beginAutoFail = true;
        log18(state, '石板标记未移除子嗣身上的线索：本次检定自动失败。');
      } else {
        flow.mod = -4;
        log18(state, '石板标记未移除子嗣身上的线索：本次检定修正值改为 -4。');
      }
    };

    sc36.hooks.testResolved = function (state, ctx) {
      const tokens = [ctx && ctx.token, ctx && ctx.token2].filter(Boolean);
      if (tokens.indexOf('cultist') >= 0 && ctx && !ctx.success) {
        E.helpers.takeHorror(state, ctx.inv, 1);
        if (uauHard(state)) {
          E.helpers.takeDamage(state, ctx.inv, 1);
          log18(state, '邪教徒标记失败：受到 1 点恐惧和 1 点伤害。');
        } else {
          log18(state, '邪教徒标记失败：受到 1 点恐惧。');
        }
      }
      if (tokens.indexOf('elder_thing') >= 0 && ctx && ctx.inv
        && (state.testAction === 'fight' || state.testAction === 'evade')) {
        const lt = state.lastTest || {};
        const e = (state.enemies || []).find((x) => String(x.id) === String(lt.enemyId));
        if (e && e.key === 'brood' && e.health > 0) {
          const bonus = (state.agenda && Number(state.agenda.stage) >= 3 && /异形/.test(String(e.traits || ''))) ? 1 : 0;
          log18(state, '旧日标记：' + e.name + '立刻攻击' + ctx.inv.name);
          E.helpers.enemyAttackNow(state, e, ctx.inv, (Number(e.damage) || 0) + bonus, (Number(e.horror) || 0) + bonus);
        }
      }
    };

    /* ---- 地点能力：02242 / 02243 / 02244–02253 ---- */

    function uauChoice(state, inv, title, text, options, data) {
      state.pendingChoice = {
        id: 'uau-' + (data && data.type || 'choice') + '-' + (state.round || 1),
        inv: inv.id, invName: inv.name, title: title, text: text, options: options, data: data || {}
      };
    }

    function uauTakeOwnClue(inv, n) {
      if (!inv) return 0;
      const take = Math.min(Number(n) || 0, Number(inv.clues) || 0);
      inv.clues = (Number(inv.clues) || 0) - take;
      return take;
    }

    function uauGiveClue(e, n) {
      if (!e) return 0;
      e.clues = (Number(e.clues) || 0) + n;
      return n;
    }

    function uauOptionsForOwn(state, inv, e, max, prefix) {
      const opts = [];
      for (let n = 1; n <= max; n++) {
        if (n > (Number(inv.clues) || 0)) break;
        opts.push({ key: prefix + ':' + n + ':' + e.id, label: '放 ' + n + ' 个自己的线索到' + e.name });
      }
      return opts;
    }

    function uauOptionsForGroup(state, locId, e, max, prefix) {
      const opts = [];
      const available = E.helpers.livingPlayers(state).filter((p) => p.location === locId)
        .reduce((n, p) => n + (Number(p.clues) || 0), 0);
      for (let n = 1; n <= max; n++) {
        if (n > available) break;
        opts.push({ key: prefix + ':' + n + ':' + e.id, label: '共同放 ' + n + ' 个线索到' + e.name });
      }
      return opts;
    }

    function uauLocationAbility(state, loc, inv) {
      const id = loc && loc.id;
      const here = id;
      const at = uauAllAlienEnemies(state).filter((e) => e.location === here);
      if (id === '02242') {
        return {
          label: '快速：放 1 个自己的线索到任意异形敌人身上（团队一次）', cost: 0,
          can(s2, i2) {
            if (i2.location !== id) return '必须在本地点';
            if (s2.flags.uauVillageTrick) return '本能力本场游戏已经用过';
            if (!(Number(i2.clues) || 0)) return '你没有线索';
            if (!uauAllAlienEnemies(s2).length) return '场上没有异形敌人';
            return null;
          },
          use(s2, i2) {
            s2.flags.uauVillageTrick = true;
            const targets = uauAllAlienEnemies(s2);
            if (targets.length === 1) {
              uauGiveClue(targets[0], uauTakeOwnClue(i2, 1));
              return { ok: true, state: s2, text: '把 1 个线索放到' + targets[0].name + '身上' };
            }
            uauChoice(s2, i2, '敦威治村', '选择要把 1 个线索放到哪只异形敌人身上。',
              targets.map((e) => ({ key: 'uau:any:' + e.id, label: e.name + '（' + (s2.locations[e.location] || {}).name + '）' })),
              { type: 'uauAnyClue' });
            return { ok: true, state: s2 };
          }
        };
      }
      if (id === '02243') {
        return {
          label: '行动：将一个犹格·索托斯之子朝敦威治村移动一次', cost: 1,
          can(s2, i2) {
            if (i2.location !== id) return '必须在本地点';
            if (!uauBroodsInPlay(s2).length) return '场上没有子嗣';
            return null;
          },
          use(s2, i2) {
            const targets = uauBroodsInPlay(s2);
            if (targets.length === 1) {
              uauMoveBroodTowardVillage(s2, targets[0]);
              return { ok: true, state: s2 };
            }
            uauChoice(s2, i2, '敦威治村', '选择要朝敦威治村移动的子嗣。',
              targets.map((e) => ({ key: 'uau:toward:' + e.id, label: e.name + '（' + (s2.locations[e.location] || {}).name + '）' })),
              { type: 'uauTowardVillage' });
            return { ok: true, state: s2 };
          }
        };
      }
      if (['02244', '02245', '02248'].indexOf(id) >= 0) {
        const onceKey = id === '02248' ? 'uauHeathTrick' : (id === '02245' ? 'uauGlenTrickB' : 'uauGlenTrick');
        return {
          label: '快速：共同放最多 2 个线索到此处异形敌人身上（团队一次）', cost: 0,
          can(s2, i2) {
            if (i2.location !== id) return '必须在本地点';
            if (s2.flags[onceKey]) return '本能力本场游戏已经用过';
            const sum = E.helpers.livingPlayers(s2).filter((p) => p.location === id).reduce((n, p) => n + (Number(p.clues) || 0), 0);
            if (!sum) return '这里没有可支付的线索';
            if (!uauAllAlienEnemies(s2).some((e) => e.location === id)) return '这里没有异形敌人';
            return null;
          },
          use(s2, i2) {
            s2.flags[onceKey] = true;
            const targets = uauAllAlienEnemies(s2).filter((e) => e.location === id);
            const max = Math.min(2, E.helpers.livingPlayers(s2).filter((p) => p.location === id).reduce((n, p) => n + (Number(p.clues) || 0), 0));
            const opts = [];
            targets.forEach((e) => { uauOptionsForGroup(s2, id, e, max, 'uau:group:' + id).forEach((o) => opts.push(o)); });
            if (!opts.length) return { ok: false, msg: '线索不够' };
            if (opts.length === 1) {
              uauGroupClue(s2, id, opts[0].key, i2);
              return { ok: true, state: s2 };
            }
            uauChoice(s2, i2, '共同放线索', '共同支付最多 2 个线索，选择目标子嗣和数量。', opts, { type: 'uauGroupClue', locId: id });
            return { ok: true, state: s2 };
          }
        };
      }
      if (id === '02246') {
        return {
          label: '快速：从供应堆放 1 个线索到此处异形敌人身上（团队一次）', cost: 0,
          can(s2, i2) {
            if (i2.location !== id) return '必须在本地点';
            if (s2.flags.uauMeadowTrick) return '本能力本场游戏已经用过';
            if (!uauAllAlienEnemies(s2).some((e) => e.location === id)) return '这里没有异形敌人';
            return null;
          },
          use(s2, i2) {
            s2.flags.uauMeadowTrick = true;
            const targets = uauAllAlienEnemies(s2).filter((e) => e.location === id);
            if (targets.length === 1) {
              uauGiveClue(targets[0], 1);
              s2.flags.uauPastureEnemyId = targets[0].id;
              return { ok: true, state: s2, text: '从供应堆放 1 个线索到' + targets[0].name + '（轮末移除）' };
            }
            uauChoice(s2, i2, '十里牧场', '选择要从供应堆放 1 个线索的子嗣。',
              targets.map((e) => ({ key: 'uau:supply:' + e.id, label: e.name })), { type: 'uauSupplyClue' });
            return { ok: true, state: s2 };
          }
        };
      }
      if (id === '02247' || id === '02253') {
        const onceKey = id === '02247' ? 'uauMeadowTrickB' : 'uauGardenTrickB';
        return {
          label: '快速：每位在此地的调查员各放 1 个自己的线索到此处异形敌人身上（团队一次）', cost: 0,
          can(s2, i2) {
            if (i2.location !== id) return '必须在本地点';
            if (s2.flags[onceKey]) return '本能力本场游戏已经用过';
            if (!E.helpers.livingPlayers(s2).some((p) => p.location === id && (Number(p.clues) || 0) > 0)) return '这里没有可支付的线索';
            if (!uauAllAlienEnemies(s2).some((e) => e.location === id)) return '这里没有异形敌人';
            return null;
          },
          use(s2, i2) {
            s2.flags[onceKey] = true;
            const targets = uauAllAlienEnemies(s2).filter((e) => e.location === id);
            if (targets.length === 1) {
              uauAskContributors(s2, i2, id, targets[0]);
              return { ok: true, state: s2 };
            }
            uauChoice(s2, i2, '放置线索', '选择目标子嗣，随后选择哪些调查员各放 1 个线索。',
              targets.map((e) => ({ key: 'uau:eachTarget:' + e.id, label: e.name })), { type: 'uauEachTarget', locId: id });
            return { ok: true, state: s2 };
          }
        };
      }
      if (id === '02250' || id === '02252') {
        const onceKey = id === '02250' ? 'uauRuinsTrick' : 'uauGardenTrick';
        const max = id === '02250' ? 3 : 2;
        return {
          label: '快速：放最多 ' + max + ' 个自己的线索到此处异形敌人身上（团队一次）', cost: 0,
          can(s2, i2) {
            if (i2.location !== id) return '必须在本地点';
            if (s2.flags[onceKey]) return '本能力本场游戏已经用过';
            if (!(Number(i2.clues) || 0)) return '你没有线索';
            if (!uauAllAlienEnemies(s2).some((e) => e.location === id)) return '这里没有异形敌人';
            return null;
          },
          use(s2, i2) {
            s2.flags[onceKey] = true;
            const targets = uauAllAlienEnemies(s2).filter((e) => e.location === id);
            const opts = [];
            targets.forEach((e) => { uauOptionsForOwn(s2, i2, e, max, 'uau:own:' + id).forEach((o) => opts.push(o)); });
            if (!opts.length) return { ok: false, msg: '线索不够' };
            if (opts.length === 1) {
              uauOwnClue(s2, i2, opts[0].key, i2);
              return { ok: true, state: s2 };
            }
            uauChoice(s2, i2, s2.locations[id].name, '选择目标子嗣与要放置的自己的线索数量。', opts, { type: 'uauOwnClue' });
            return { ok: true, state: s2 };
          }
        };
      }
      if (id === '02251') {
        return {
          label: '行动：检定智力(4)；成功将一个子嗣朝任意方向移动一个地点', cost: 1,
          can(s2, i2) {
            if (i2.location !== id) return '必须在本地点';
            if (!uauBroodsInPlay(s2).length) return '场上没有子嗣';
            return null;
          },
          use(s2, i2) {
            return E.helpers.runTestThen(s2, 'int', 4, s2.rng || Math.random, { inv: i2, label: '沃特雷家的废墟（智力 4）' }, (ok) => {
              if (!ok) {
                log18(s2, i2.name + ' 没能找到子嗣的移动方向。');
                return { ok: true, state: s2 };
              }
              const targets = uauBroodsInPlay(s2);
              if (targets.length === 1) {
                uauSetMoveDirection(s2, i2, targets[0]);
              } else {
                uauChoice(s2, i2, '沃特雷家的废墟', '选择要移动的子嗣。',
                  targets.map((e) => ({ key: 'uau:moveBrood:' + e.id, label: e.name + '（' + (s2.locations[e.location] || {}).name + '）' })),
                  { type: 'uauMoveBrood' });
              }
              return { ok: true, state: s2 };
            });
          }
        };
      }
      return null;
    }

    function uauMoveBroodTowardVillage(state, e) {
      const village = uauBroodVillage(state);
      if (!village || !e) return;
      const stepInfo = E.helpers.nextStepToward(state, e.location, village);
      const step = stepInfo && stepInfo.step;
      if (step && step !== e.location) {
        E.helpers.enterEnemyLocation(state, e, step);
        log18(state, e.name + ' 朝敦威治村移动到' + state.locations[step].name);
      } else {
        log18(state, e.name + ' 已在敦威治村，无法再朝它移动。');
      }
    }

    function uauGroupClue(state, locId, key, inv) {
      const m = /^uau:group:(02244|02245|02248):(\d+):(.+)$/.exec(String(key || ''));
      if (!m) return;
      const n = Number(m[2]) || 0;
      const e = (state.enemies || []).find((x) => String(x.id) === String(m[3]) && x.health > 0);
      if (!e) return;
      let due = n;
      E.helpers.livingPlayers(state).filter((p) => p.location === locId).forEach((p) => {
        if (!due) return;
        const take = Math.min(due, Number(p.clues) || 0);
        p.clues = (Number(p.clues) || 0) - take;
        due -= take;
      });
      uauGiveClue(e, n - due);
      log18(state, (n - due) + ' 个线索被共同放到' + e.name + '身上');
    }

    function uauAskContributors(state, inv, locId, e) {
      const ps = E.helpers.livingPlayers(state).filter((p) => p.location === locId && (Number(p.clues) || 0) > 0);
      if (!ps.length) return;
      if (ps.length === 1) {
        const p = ps[0];
        p.clues -= 1;
        uauGiveClue(e, 1);
        log18(state, p.name + ' 放 1 个线索到' + e.name + '身上。');
        return;
      }
      state.pendingChoice = {
        id: 'uau-each-' + (state.round || 1), inv: inv.id, invName: inv.name,
        title: '各自放置线索', text: '选择哪些调查员各放 1 个自己的线索到' + e.name + '身上（可不选）。',
        options: ps.map((p) => ({ key: 'uau:eachp:' + p.id, label: p.name + '（线索 ' + (Number(p.clues) || 0) + '）' })),
        multi: { min: 0, max: ps.length },
        data: { type: 'uauEachClue', locId: locId, enemyId: e.id }
      };
    }

    function uauEachOwnClue(state, locId, e, ids) {
      let n = 0;
      const chosen = Array.isArray(ids) && ids.length ? ids : E.helpers.livingPlayers(state)
        .filter((p) => p.location === locId && (Number(p.clues) || 0) > 0).map((p) => String(p.id));
      chosen.forEach((id) => {
        const p = (state.players || []).find((x) => String(x.id) === String(id) && x.location === locId);
        if (p && (Number(p.clues) || 0) > 0) { p.clues -= 1; n += 1; }
      });
      if (n) {
        uauGiveClue(e, n);
        log18(state, n + ' 位调查员各放 1 个线索到' + e.name + '身上。');
      }
    }

    function uauOwnClue(state, inv, key) {
      const m = /^uau:own:(02250|02252):(\d+):(.+)$/.exec(String(key || ''));
      if (!m) return;
      const n = Number(m[2]) || 0;
      const e = (state.enemies || []).find((x) => String(x.id) === String(m[3]) && x.health > 0);
      if (!e) return;
      const take = uauTakeOwnClue(inv, n);
      uauGiveClue(e, take);
      log18(state, take + ' 个线索被放到' + e.name + '身上');
    }

    function uauSetMoveDirection(state, inv, e) {
      const links = ((state.locations[e.location] || {}).links || []).filter((id) => state.locations[id]);
      if (!links.length) {
        log18(state, e.name + ' 无处可移动。');
        return;
      }
      uauChoice(state, inv, '沃特雷家的废墟', '选择' + e.name + '移动一个地点的方向。',
        links.map((id) => ({ key: 'uau:moveDest:' + e.id + ':' + id, label: '移动到' + state.locations[id].name })),
        { type: 'uauMoveDest', enemyId: e.id });
    }

    sc36.locationAbilitiesFor = function (state, loc, inv) {
      const ab = uauLocationAbility(state, loc, inv);
      return ab ? [ab] : [];
    };

    /* ---- 02254 深奥的咒文 ---- */

    function uauFormulaDamage(state, inv, e) {
      const dmg = 1;
      e.health = (Number(e.health) || 0) - dmg;
      e.damageTaken = (Number(e.damageTaken) || 0) + dmg;
      log18(state, '深奥的咒文命中：' + e.name + ' 受到 ' + dmg + ' 点伤害');
      E.helpers.runScenarioHook(state, 'enemyDamaged', { enemy: e, inv: inv, amount: dmg });
      if (e.health <= 0) {
        E.helpers.defeatEnemy(state, e);
        E.helpers.checkAct(state);
      }
    }

    function uauStartFormulaAttack(state, inv, e, sa) {
      if (!e || !inv || e.health <= 0) return;
      state.testAction = 'fight';
      state.lastTestEnemyTraits = e.traits || '';
      state.lastTestEnemyElite = !!e.elite;
      E.helpers.runTestThen(state, 'will', uauEffectiveFight(state, e, true), state.rng || Math.random, {
        inv: inv, enemyId: e.id, bonus: 2 * (Number(e.clues) || 0), label: '深奥的咒文（意志，每线索 +2）'
      }, (ok) => {
        if (!ok) {
          log18(state, inv.name + ' 的深奥咒文没有命中' + e.name);
          return { ok: true, state: state };
        }
        if (!inv.defeated) uauFormulaDamage(state, inv, e);
        return { ok: true, state: state };
      });
    }

    sc36.storyAbilityFor = function (state, sa, inv) {
      if (!sa || String(sa.cardId || sa.code || '') !== UAU_FORMULA) return null;
      return {
        label: '行动：攻击（使用意志；目标每有 1 个线索，本次 +2 意志）', cost: 1,
        can(s2, i2) {
          if (String(sa.controller) !== String(i2.id)) return '你不控制这张深奥的咒文';
          if (sa.location !== i2.location) return '深奥的咒文不在你所在地点';
          if (!uauAllAlienEnemies(s2).some((e) => e.location === i2.location)) return '你所在地点没有异形敌人';
          return null;
        },
        use(s2, i2) {
          const targets = uauAllAlienEnemies(s2).filter((e) => e.location === i2.location);
          if (targets.length === 1) {
            uauStartFormulaAttack(s2, i2, targets[0], sa);
            return { ok: true, state: s2, text: '念诵深奥的咒文，攻击' + targets[0].name };
          }
          uauChoice(s2, i2, '深奥的咒文', '选择攻击你所在地点的哪只异形敌人。',
            targets.map((e) => ({ key: 'uau:formula:' + sa.key + ':' + e.id, label: e.name + '（线索 ' + (Number(e.clues) || 0) + '）' })),
            { type: 'uauFormula', assetKey: sa.key });
          return { ok: true, state: s2 };
        }
      };
    };

    /* ---- 02219 伊本巴奇之粉末 ---- */

    const powder = E.CARDS && E.CARDS['02219'];
    if (powder) {
      powder.actionEffect = 'uauPowder';
      powder.actionCost = 0;
      powder.exhaust = false;
      powder.actionLabel = '快速：移动 1 个线索到横置的子嗣';
      powder.actionCanUse = function (state, inv, inst) {
        if (!inst || (Number(inst.uses) || 0) <= 0) return false;
        return (state.enemies || []).some((e) => e.key === 'brood' && e.health > 0
          && e.location === inv.location && e.exhausted);
      };
      E.registerAssetEffect('uauPowder', function (state, inv, card, inst) {
        const e = (state.enemies || []).find((x) => x.key === 'brood' && x.health > 0
          && x.location === inv.location && x.exhausted);
        if (!e) return;
        e.clues = (Number(e.clues) || 0) + 1;
        log18(state, inv.name + ' 用伊本巴奇之粉末把 1 个线索移到' + e.name + '身上（剩余 '
          + Math.max(0, Number(inst.uses) || 0) + ' 个）。');
      });
    }

    /* ---- 遭遇卡 ---- */

    E.registerEncounterEffect('uauTowering', function (state, card, rng, inv) {
      const targets = uauBroodsInPlay(state);
      if (!targets.length) {
        log18(state, '高耸的野兽：场上没有可附属的子嗣，弃掉此卡。');
        return;
      }
      if (targets.length === 1) {
        uauAttachTowering(state, inv, targets[0]);
        return;
      }
      uauChoice(state, inv, '高耸的野兽', '选择要让「高耸的野兽」附属到哪只子嗣。',
        targets.map((e) => ({ key: 'uau:towering:' + e.id, label: e.name + '（' + (state.locations[e.location] || {}).name + '）' })),
        { type: 'uauTowering', invId: inv.id });
    });

    function uauAttachTowering(state, inv, e) {
      if (!e) return;
      e.attached = (e.attached || []).concat(['高耸的野兽']);
      e.fight = (Number(e.fight) || 0) + 1;
      e.health = (Number(e.health) || 0) + 1;
      e.maxHealth = (Number(e.maxHealth) || 0) + 1;
      log18(state, '高耸的野兽附属到' + e.name + '（+1 攻击，+1 生命）');
      if (inv && e.location === inv.location) {
        E.helpers.takeDamage(state, inv, 1);
        log18(state, '高耸的野兽：' + inv.name + ' 受到 1 点伤害。');
      }
    }

    E.registerEncounterEffect('uauUnhallowedCountry', function (state, card, rng, inv) {
      botaAddThreat95(state, inv, 'unhallowed', card,
        '你不能打出盟友支援；你控制的盟友支援的印刷文本被视为空白。在你的回合结束时，检定意志(3)。成功则弃掉此卡。');
    });

    E.registerEncounterEffect('uauWickedBeast', function (state, card, rng, inv) {
      const aliens = uauAllAlienEnemies(state);
      if (!aliens.length) {
        log18(state, '变异野兽：场上没有异形敌人，获得涌动。');
        return;
      }
      if (aliens.length === 1) {
        uauAttachWickedBeast(state, inv, aliens[0]);
        return;
      }
      uauChoice(state, inv, '变异野兽', '选择一个异形敌人：治愈其所有伤害，并将变异野兽附属到它。',
        aliens.map((e) => ({ key: 'uau:wicked:' + e.id, label: e.name + '（' + (state.locations[e.location] || {}).name + '）' })),
        { type: 'uauWickedBeast', invId: inv.id });
    });

    function uauAttachWickedBeast(state, inv, e) {
      if (!e) return;
      e.health = Number(e.maxHealth) || Number(e.health) || 0;
      e.damageTaken = 0;
      e.attached = (e.attached || []).concat(['变异野兽']);
      log18(state, '变异野兽：治愈' + e.name + '的所有伤害并附属到它。');
    }

    E.registerEncounterEffect('uauRuin', function (state, card, rng, inv) {
      const atBrood = E.helpers.livingPlayers(state).filter((p) => !!uauBroodAt(state, p.location));
      if (!atBrood.length) {
        log18(state, '破坏与毁灭：没有调查员与子嗣同地点，涌动。');
        return;
      }
      const queue = atBrood.slice();
      const next = () => {
        const p = queue.shift();
        if (!p) return;
        E.helpers.runTestThen(state, 'agility', 3, rng, { inv: p, label: '破坏与毁灭（敏捷 3）' }, (ok) => {
          if (!ok) {
            const by = Math.max(1, Number((state.lastTest && state.lastTest.by) || 1));
            E.helpers.takeDamage(state, p, by);
            log18(state, p.name + ' 失败 ' + by + ' 点，受到 ' + by + ' 点伤害。');
          }
          next();
        });
      };
      next();
    });

    E.registerEncounterEffect('uauTracks', function (state, card, rng, inv) {
      if (!uauReserveCount(state)) {
        E.helpers.takeHorror(state, inv, 2);
        log18(state, '怪物的踪迹：没有放在一边的子嗣，只能受到 2 点恐惧。');
        return;
      }
      uauChoice(state, inv, '怪物的踪迹', '你必须选择一项：受到 2 点恐惧，或在随机地点生成 1 只放在一边的子嗣。',
        [
          { key: 'uau:tracks:horror', label: '受到 2 点恐惧' },
          { key: 'uau:tracks:spawn', label: '在随机地点生成 1 只放在一边的子嗣' }
        ], { type: 'uauTracks', invId: inv.id });
    });

    /* ---- 选择结算 ---- */

    sc36.hooks.choiceResolved = function (state, ctx) {
      if (!state || !ctx || !ctx.data) return;
      const inv = (state.players || []).find((p) => String(p.id) === String(ctx.invId || ctx.inv)) || state.inv;
      const key = ctx.choice;
      if (ctx.data.type === 'uauAnyClue') {
        const m = /^uau:any:(.+)$/.exec(String(key || ''));
        if (!m || !inv) return;
        const e = (state.enemies || []).find((x) => String(x.id) === String(m[1]) && x.health > 0);
        if (!e) return;
        uauGiveClue(e, uauTakeOwnClue(inv, 1));
        log18(state, inv.name + ' 把 1 个线索放到' + e.name + '身上。');
      } else if (ctx.data.type === 'uauTowardVillage') {
        const m = /^uau:toward:(.+)$/.exec(String(key || ''));
        if (!m) return;
        const e = (state.enemies || []).find((x) => String(x.id) === String(m[1]) && x.health > 0);
        if (e) uauMoveBroodTowardVillage(state, e);
      } else if (ctx.data.type === 'uauGroupClue') {
        uauGroupClue(state, ctx.data.locId, key, inv);
      } else if (ctx.data.type === 'uauEachClue') {
        const e = (state.enemies || []).find((x) => String(x.id) === String(ctx.data.enemyId) && x.health > 0);
        if (!e) return;
        const raw = Array.isArray(ctx.choice) ? ctx.choice : [ctx.choice];
        const ids = raw.map((k) => String(k || '').replace(/^uau:eachp:/, ''));
        uauEachOwnClue(state, ctx.data.locId, e, ids);
      } else if (ctx.data.type === 'uauEachTarget') {
        const m = /^uau:eachTarget:(.+)$/.exec(String(key || ''));
        if (!m || !inv) return;
        const e = (state.enemies || []).find((x) => String(x.id) === String(m[1]) && x.health > 0);
        if (e) uauAskContributors(state, inv, ctx.data.locId, e);
      } else if (ctx.data.type === 'uauOwnClue') {
        uauOwnClue(state, inv, key);
      } else if (ctx.data.type === 'uauSupplyClue') {
        const m = /^uau:supply:(.+)$/.exec(String(key || ''));
        if (!m) return;
        const e = (state.enemies || []).find((x) => String(x.id) === String(m[1]) && x.health > 0);
        if (e) {
          uauGiveClue(e, 1);
          state.flags.uauPastureEnemyId = e.id;
          log18(state, '从供应堆放 1 个线索到' + e.name + '（轮末移除）。');
        }
      } else if (ctx.data.type === 'uauMoveBrood') {
        const m = /^uau:moveBrood:(.+)$/.exec(String(key || ''));
        if (!m || !inv) return;
        const e = (state.enemies || []).find((x) => String(x.id) === String(m[1]) && x.health > 0);
        if (e) uauSetMoveDirection(state, inv, e);
      } else if (ctx.data.type === 'uauMoveDest') {
        const m = /^uau:moveDest:(.+):(.+)$/.exec(String(key || ''));
        if (!m) return;
        const e = (state.enemies || []).find((x) => String(x.id) === String(m[1]) && x.health > 0);
        const to = state.locations[m[2]];
        if (e && to) {
          E.helpers.enterEnemyLocation(state, e, to.id);
          log18(state, e.name + ' 移动到' + to.name);
        }
      } else if (ctx.data.type === 'uauFormula') {
        const m = /^uau:formula:(.+):(.+)$/.exec(String(key || ''));
        if (!m || !inv) return;
        const sa = (state.storyAssets || []).find((a) => a.key === m[1]);
        const e = (state.enemies || []).find((x) => String(x.id) === String(m[2]) && x.health > 0);
        if (sa && e) uauStartFormulaAttack(state, inv, e, sa);
      } else if (ctx.data.type === 'uauTowering') {
        const m = /^uau:towering:(.+)$/.exec(String(key || ''));
        if (!m) return;
        const e = (state.enemies || []).find((x) => String(x.id) === String(m[1]) && x.health > 0);
        if (e) uauAttachTowering(state, inv, e);
      } else if (ctx.data.type === 'uauTracks') {
        if (key === 'uau:tracks:spawn') {
          const idx = (state.storyAssets || []).findIndex((a) => a.key === 'broodReserve');
          if (idx >= 0) {
            state.storyAssets.splice(idx, 1);
            const pool = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false);
            let loc = pool[Math.floor(Math.random() * pool.length)];
            if (typeof sc36.chooseRandomLocation === 'function') loc = sc36.chooseRandomLocation(state, pool, {}, loc) || loc;
            E.helpers.spawnEnemy(state, 'brood', loc);
            log18(state, '怪物的踪迹：在随机地点（' + ((state.locations[loc] || {}).name || loc) + '）生成 1 只放在一边的子嗣。');
          } else {
            E.helpers.takeHorror(state, inv, 2);
            log18(state, '怪物的踪迹：已经没有放在一边的子嗣，改为受到 2 点恐惧。');
          }
        } else {
          E.helpers.takeHorror(state, inv, 2);
          log18(state, '怪物的踪迹：' + inv.name + ' 受到 2 点恐惧。');
        }
      } else if (ctx.data.type === 'uauWickedBeast') {
        const m = /^uau:wicked:(.+)$/.exec(String(key || ''));
        if (!m) return;
        const e = (state.enemies || []).find((x) => String(x.id) === String(m[1]) && x.health > 0);
        if (e) uauAttachWickedBeast(state, inv, e);
      }
    };

    /* ---- 持续/强制效果 ---- */

    sc36.hooks.enemyPhaseEnd = function (state) {
      uauBroodsInPlay(state).forEach((e) => {
        const pool = Object.keys(state.locations).filter((id) => state.locations[id].inPlay !== false);
        if (!pool.length) return;
        let target = pool[Math.floor(Math.random() * pool.length)];
        target = sc36.chooseRandomLocation(state, pool, {}, target) || target;
        if (!state.locations[target]) return;
        const stepInfo = E.helpers.nextStepToward(state, e.location, target);
        const step = stepInfo && stepInfo.step;
        if (step && step !== e.location && state.locations[step]) {
          E.helpers.enterEnemyLocation(state, e, step);
          log18(state, e.name + ' 朝' + state.locations[target].name + '的方向移动到' + state.locations[step].name);
        }
      });
    };

    sc36.hooks.roundEnd = function (state) {
      Object.keys(state.locations || {}).forEach((id) => {
        const loc = state.locations[id];
        if (!loc || !loc.sordid || loc.inPlay === false) return;
        const n = Math.max(1, Number(loc.sordidCount) || 1);
        E.helpers.livingPlayers(state).filter((p) => p.location === id).forEach((p) => {
          E.helpers.takeHorror(state, p, n);
          log18(state, '忍气吞声：' + p.name + ' 在' + loc.name + '受到 ' + n + ' 点恐惧。');
        });
      });
      const enemyId = state.flags && state.flags.uauPastureEnemyId;
      if (enemyId != null) {
        const e = (state.enemies || []).find((x) => String(x.id) === String(enemyId) && x.health > 0);
        if (e && (Number(e.clues) || 0) > 0) {
          e.clues -= 1;
          log18(state, '十里牧场：轮末从' + e.name + '上移除 1 个线索。');
        }
        state.flags.uauPastureEnemyId = null;
      }
    };

    sc36.hooks.agendaAdvanced = function (state) {
      Object.keys(state.locations || {}).forEach((id) => {
        const loc = state.locations[id];
        if (!loc || !loc.sordid) return;
        loc.sordid = false;
        loc.sordidCount = 0;
        loc.sordidCard = null;
        log18(state, '密谋推进：弃掉附属在' + loc.name + '的忍气吞声。');
      });
    };

    sc36.hooks.playerTurnEnd = function (state, payload) {
      const inv = payload && payload.inv;
      if (!inv) return;
      if (inv.location === '02249') {
        E.helpers.takeDamage(state, inv, 1);
        log18(state, '憎恶荒野：' + inv.name + ' 回合结束受到 1 点伤害。');
      }
      if (botaHasThreat95(inv, 'unhallowed')) {
        E.helpers.runTestThen(state, 'will', 3, state.rng || Math.random, { inv: inv, label: '不洁之地（意志 3）' }, (ok) => {
          if (ok) {
            botaRemoveThreat95(state, inv, 'unhallowed');
            log18(state, inv.name + ' 成功摆脱不洁之地。');
          }
          return { ok: true, state: state };
        });
      }
    };

    sc36.hooks.enterLocation = function (state, payload) {
      const inv = payload && payload.inv;
      const to = payload && payload.to;
      if (!inv || !to) return;
      const n = (state.enemies || []).filter((e) => e && e.health > 0 && e.location === to.id
        && (e.attached || []).indexOf('变异野兽') >= 0).length;
      if (n) {
        E.helpers.takeHorror(state, inv, n);
        log18(state, '变异野兽：' + inv.name + ' 进入' + to.name + '，受到 ' + n + ' 点恐惧。');
      }
    };

    sc36.hooks.enemyEnterLocation = function (state, payload) {
      const e = payload && payload.enemy;
      const rawTo = payload && payload.to;
      const to = typeof rawTo === 'string' ? state.locations[rawTo] : rawTo;
      const toId = to && to.id ? to.id : rawTo;
      if (!e || !toId || payload.from === toId) return;
      if ((e.attached || []).indexOf('变异野兽') < 0) return;
      E.helpers.livingPlayers(state).filter((p) => p.location === toId).forEach((p) => {
        E.helpers.takeHorror(state, p, 1);
        log18(state, '变异野兽：' + e.name + ' 进入' + (to.name || toId) + '，' + p.name + ' 受到 1 点恐惧。');
      });
    };

    sc36.hooks.end = function (state, payload) {
      state.flags = state.flags || {};
      if (payload && payload.result === 'win') {
        state.flags.broodEscaped = 0;
        state.flags.townsfolkCalmed = true;
      } else if (payload && payload.result === 'lose' && state.flags.broodEscaped == null) {
        state.flags.broodEscaped = uauBroodsInPlay(state).length + uauReserveCount(state);
        state.flags.townsfolkCalmed = false;
      }
    };

    // 供后续剧本与测试读取的战役标记。
    sc36.hooks.gameEnd = function (state) {
      if (state && state.flags && state.flags.broodEscaped == null) state.flags.broodEscaped = 0;
    };
  }

  /* ---------------- 02274 毁灭之地 ---------------- */

  const DOOM_PATHS = ['02285', '02286', '02287', '02288', '02289', '02290', '02291', '02292'];
  const DIVERGING_PATHS = ['02285', '02286', '02287', '02288'];
  const ALTERED_PATHS = ['02289', '02290', '02291', '02292'];
  const SENTINEL_HILL_TRAIT = '哨兵山';
  const ALTERED_TRAIT = '幻境';

  function wdaTraits(card) {
    return String((card && (card.traits || (card.card && card.card.traits))) || '');
  }

  function wdaIsWeakness(cardId) {
    const c = (E.CARDS || {})[cardId] || {};
    return !!(c.weakness || c.type === 'weakness' || c.subtype === 'weakness' || c.subtype === 'basicweakness');
  }

  function wdaHasPact(state, targetType) {
    return (state.attachments || []).some((a) => a && a.cardId === '02085' && a.targetType === targetType);
  }

  function wdaAttachPact(state, inv, targetType) {
    state.attachments = state.attachments || [];
    if (wdaHasPact(state, targetType)) return false;
    state.attachments.push({
      cardId: '02085', name: '亚弗戈蒙之光', targetType: targetType,
      targetId: targetType === 'act' ? 'act' : 'agenda', ownerId: inv && inv.id
    });
    state.flags.wdaDirect = true;
    log18(state, '亚弗戈蒙之光附属到当前' + (targetType === 'act' ? '幕' : '议程') + '：所有伤害视为直接伤害，所有恐惧视为直接恐惧。');
    return true;
  }

  function wdaCheckBeyondVeil(state, inv) {
    if (!inv || inv.defeated) return;
    const threat = (inv.threats || []).find((t) => t && t.kind === 'beyondVeil');
    if (!threat || (inv.deck || []).length) return;
    E.helpers.takeDamage(state, inv, 10);
    inv.threats = (inv.threats || []).filter((t) => t !== threat);
    log18(state, inv.name + ' 的牌库已空，帷幕彼端造成 10 点伤害并离场。');
  }

  E.registerEncounterEffect('wdaBeyondVeil', (state, card, rng, inv) => {
    if (!inv) return;
    inv.threats = inv.threats || [];
    if (!inv.threats.some((t) => t && t.kind === 'beyondVeil')) {
      inv.threats.push({
        kind: 'beyondVeil', cardId: '02084', name: '帷幕彼端',
        text: '强制：如果你的牌库中没有卡牌，受到 10 点伤害并弃掉此卡。'
      });
      log18(state, inv.name + ' 的威胁区出现帷幕彼端。');
    }
    wdaCheckBeyondVeil(state, inv);
  });

  E.registerEncounterEffect('wdaLightAforgomon', (state, card, rng, inv) => {
    if (!inv) return;
    const agendaFree = !wdaHasPact(state, 'agenda');
    const actFree = !wdaHasPact(state, 'act');
    if (!agendaFree && !actFree) {
      log18(state, '当前议程与幕都已经有亚弗戈蒙之光，弃掉此卡。');
      return;
    }
    if (agendaFree && !actFree) {
      wdaAttachPact(state, inv, 'agenda');
      return;
    }
    if (!agendaFree && actFree) {
      wdaAttachPact(state, inv, 'act');
      return;
    }
    state.pendingChoice = {
      id: 'wdaPactTarget', kind: 'wdaPactTarget', inv: inv.id, invName: inv.name,
      title: '亚弗戈蒙之光', text: '选择附属到当前议程或当前幕（每张限 1 张）。',
      options: [
        { key: 'agenda', label: '附属到当前议程' },
        { key: 'act', label: '附属到当前幕' }
      ],
      data: { card: 'wdaPactTarget' }
    };
  });

  E.registerEncounterEffect('wdaCryptChill', (state, card, rng, inv) => {
    if (!inv) return;
    E.helpers.runTestThen(state, 'will', 4, rng || Math.random, { inv: inv, label: '地窖寒风（意志 4）' }, (ok) => {
      if (ok) return;
      const assets = (inv.assets || []).slice();
      if (!assets.length) {
        E.helpers.takeDamage(state, inv, 2);
        log18(state, inv.name + ' 没有支援可弃，受到 2 点伤害。');
        return;
      }
      state.pendingChoice = {
        id: 'wdaCryptChill', kind: 'wdaCryptChill', inv: inv.id, invName: inv.name,
        title: '地窖寒风', text: '选择并弃掉 1 个你控制的支援。',
        options: assets.map((id) => ({ key: String(id), label: ((E.CARDS || {})[id] || {}).name || id })),
        data: { card: 'wdaCryptChill' }
      };
    });
  });

  E.registerEncounterEffect('wdaObscuringFog', (state, card, rng, inv) => {
    if (!inv) return;
    state.attachments = state.attachments || [];
    const locId = inv.location;
    if (state.attachments.some((a) => a && a.cardId === '01168' && a.targetType === 'location' && String(a.targetId) === String(locId))) {
      log18(state, '该地点已经有朦胧之雾，弃掉此卡。');
      return;
    }
    state.attachments.push({ cardId: '01168', name: '朦胧之雾', targetType: 'location', targetId: locId, ownerId: inv.id });
    log18(state, '朦胧之雾附属到' + ((state.locations[locId] || {}).name || locId) + '，隐蔽 +2。');
  });

  E.registerEncounterEffect('wdaRitesHowled', (state, card, rng, inv) => {
    E.helpers.livingPlayers(state).forEach((p) => {
      for (let i = 0; i < 3; i++) {
        const c = (p.deck || []).pop();
        if (c) p.discard.push(c);
      }
      const loc = state.locations[p.location];
      if (!loc || String(loc.traits || '').indexOf(ALTERED_TRAIT) < 0) return;
      const weak = (p.discard || []).filter(wdaIsWeakness);
      if (!weak.length) return;
      p.discard = p.discard.filter((id) => weak.indexOf(id) < 0);
      p.deck = (p.deck || []).concat(weak);
      for (let i = p.deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = p.deck[i]; p.deck[i] = p.deck[j]; p.deck[j] = t;
      }
      log18(state, p.name + ' 在' + loc.name + '把 ' + weak.length + ' 张弱点洗回牌库。');
    });
  });

  E.registerEncounterEffect('wdaSpacesBetween', (state, card, rng, inv) => {
    const flipped = [];
    Object.keys(state.locations).forEach((id) => {
      const loc = state.locations[id];
      if (!loc || loc.inPlay === false) return;
      if (String(loc.traits || '').indexOf(SENTINEL_HILL_TRAIT) >= 0) return;
      flipped.push(id);
      loc.revealed = false;
      loc.clues = 0;
    });
    const sendToHill = (from) => E.helpers.nearestLocationWithTrait(state, from, SENTINEL_HILL_TRAIT) || '02284';
    E.helpers.livingPlayers(state).forEach((p) => {
      if (flipped.indexOf(p.location) < 0) return;
      const to = sendToHill(p.location);
      p.location = to;
      log18(state, p.name + ' 从翻面地点被卷到' + ((state.locations[to] || {}).name || to) + '。');
    });
    (state.enemies || []).forEach((e) => {
      if (e.health <= 0 || flipped.indexOf(e.location) < 0) return;
      e.location = sendToHill(e.location);
    });
    const pool = Object.keys(state.locations).filter((id) => {
      const loc = state.locations[id];
      return loc && loc.inPlay !== false && String(loc.traits || '').indexOf(SENTINEL_HILL_TRAIT) < 0;
    });
    const coords = pool.map((id) => ({ x: state.locations[id].x, y: state.locations[id].y }));
    for (let i = coords.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = coords[i]; coords[i] = coords[j]; coords[j] = t;
    }
    pool.forEach((id, i) => {
      if (coords[i] && Number.isFinite(coords[i].x)) {
        state.locations[id].x = coords[i].x;
        state.locations[id].y = coords[i].y;
      }
    });
    state.flags.wdaLocationsScrambled = true;
    log18(state, '缝隙空间：所有非哨兵山地点翻面、清空线索，并重新混洗位置。');
  });

  E.registerEncounterEffect('wdaVortexOfTime', (state, card, rng, inv) => {
    const targets = E.helpers.livingPlayers(state).filter((p) => {
      const loc = state.locations[p.location];
      return loc && String(loc.traits || '').indexOf(SENTINEL_HILL_TRAIT) >= 0;
    });
    targets.forEach((p) => {
      E.helpers.runTestQueue(state, 'will', 4, rng || Math.random, { inv: p, label: '时间旋涡（意志 4）' }, (ok) => {
        if (ok) return;
        E.helpers.takeDamage(state, p, 2);
        log18(state, p.name + ' 在时间旋涡中受到 2 点伤害。');
      });
    });
  });

  E.defineScenario({
    key: 'oa_02274', scenarioId: '02274',
    chapter: 'The Dunwich Legacy · 第七章',
    campaign: 'The Dunwich Legacy',
    name: '毁灭之地', subtitle: 'Where Doom Awaits',
    order: 20107, next: 'oa_02311', xp: 2,
    campaignFlags: ['silasDead', 'silasRestored', 'silasAngry', 'silasBanished', 'broodEscaped', 'tomeKept', 'tomeDestroyed', 'tomeStolen'],
    start: '02282', startLabel: '从山脚出发',
    canResign: true, resignAt: ['02282'],
    bossResolveOnDefeat: false,
    intro: '所有线索都指向哨兵峰。敦威治的巫师们正在山顶完成最后的仪式。',
    how: '官方流程：山脚与上山道路各可用一次调查（每轮一次）放置随机一条分岔路/迷幻小路；三张哨兵山地点在开局即入场但未揭示；上山道路不能放置线索的规则从第二幕起生效；第二幕进入哨兵峰即推进，并按毕晓普与死灵之书的战役记录选择版本；第三幕只有峰顶调查员能共同付线索打开大门。',
    map: '02282>02285;02285>02283;02282>02286;02286>02283;02282>02287;02287>02283;02282>02288;02288>02283;02283>02289;02289>02284;02283>02290;02290>02284;02283>02291;02291>02284;02283>02292;02292>02284',
    setup: [
      { op: 'setAside', cards: DOOM_PATHS },
      { op: 'inPlay', cards: DOOM_PATHS, value: false },
      { op: 'inPlay', cards: ['02283', '02284'], value: true }
    ],
    locations: {
      '02282': {
        clues: 0, shroud: 3, traits: '敦威治. 哨兵山', x: 50, y: 86,
        resign: true,
        ability: {
          label: '行动：调查（智力 3），成功则放置随机分岔路（每轮一次）', cost: 1, oncePerRound: '02282',
          ops: [{ test: { stat: 'int', difficulty: 3, label: '山脚调查', onSuccess: [{ placeRandomPath: { keys: DIVERGING_PATHS, links: ['02282', '02283'] } }] } }]
        }
      },
      '02283': {
        clues: 0, shroud: 3, traits: '敦威治. 哨兵山', x: 50, y: 55,
        ability: {
          label: '行动：调查（智力 3），成功则放置随机迷幻小路（每轮一次）', cost: 1, oncePerRound: '02283',
          ops: [{ test: { stat: 'int', difficulty: 3, label: '上山道路调查', onSuccess: [{ placeRandomPath: { keys: ALTERED_PATHS, links: ['02283', '02284'] } }] } }]
        }
      },
      '02284': { clues: 2, cluesPerInvestigator: true, shroud: 4, enterCostClues: 2, x: 50, y: 18 },
      '02285': { clues: 1, shroud: 2, x: 18, y: 70, onReveal: [{ if: { noActions: true }, then: [{ horror: 2 }] }] },
      '02286': { clues: 1, shroud: 4, x: 38, y: 70, onReveal: [{ discardPerAction: 2 }] },
      '02287': {
        clues: 0, shroud: 3, x: 62, y: 70,
        onReveal: [{ locationDoom: 1, per: true }],
        ability: { label: '行动：调查（智力 3），成功则移除被毁道路上的 1 个毁灭', cost: 1, ops: [{ test: { stat: 'int', difficulty: 3, onSuccess: [{ removeLocationDoom: 1 }] } }] }
      },
      '02288': { clues: 1, shroud: 3, x: 82, y: 70, onReveal: [{ endTurnNow: true }] },
      '02289': { clues: 1, shroud: 3, x: 18, y: 38, onReveal: [{ discardUntilEnemy: true }] },
      '02290': { clues: 1, shroud: 3, x: 38, y: 38, onReveal: [{ if: { noActions: true }, then: [{ damage: 2 }] }] },
      '02291': { clues: 1, shroud: 2, x: 62, y: 38, onReveal: [{ if: { noActions: true }, then: [{ discardTop: 5 }] }] },
      '02292': { clues: 1, shroud: 2, x: 82, y: 38, onReveal: [{ horrorPerAction: 1 }] }
    },
    enemies: {
      silas2: { card: '02293', name: '赛斯·毕晓普', fight: 5, evade: 5, health: 3, damage: 1, horror: 1, retaliate: true, healthPerInvestigator: true, victory: 1, unique: true, traits: '类人. 法师. 精英' },
      keyCultist: { card: '02294', name: '钥之虔信徒', fight: 3, evade: 3, health: 3, damage: 1, horror: 1, spawnAt: '02282', traits: '类人. 法师' },
      shoggoth: { card: '02295', name: '疯狂的修格斯', fight: 3, evade: 4, health: 6, damage: 2, horror: 2, spawnNearestTrait: ALTERED_TRAIT, attackLethal: true, victory: 1, traits: '怪物. 修格斯' },
      avianThrall: { card: '02094', name: '鸟之奴仆', fight: 5, evade: 3, health: 4, damage: 1, horror: 1, hunter: true, preyLowestStat: 'int', traits: '生物. 怪物. 异形' },
      wolfThrall: { card: '02095', name: '狼之奴仆', fight: 4, evade: 4, health: 3, damage: 1, horror: 1, hunter: true, retaliate: true, preyLowestStat: 'agi', spawnAt: 'farthest', traits: '生物. 怪物. 异形' },
      thrall: { card: '02086', name: '奴仆', fight: 2, evade: 2, health: 2, damage: 1, horror: 1, retaliate: true, spawnAt: 'mostClues', traits: '类人. 怪物. 异形' },
      wizard: { card: '02087', name: '犹格·索托斯的法师', fight: 4, evade: 3, health: 3, damage: 1, horror: 2, hunter: true, preyFewestHand: true, victory: 1, traits: '类人. 法师' },
      wdaSpheres: { card: '02103', name: '球之群', fight: 1, evade: 4, health: 6, damage: 1, horror: 1, preyStat: 'will', hunter: true, traits: '怪物. 异形' },
      servant: { card: '02104', name: '门阈潜伏者之仆', fight: 4, evade: 2, health: 5, damage: 2, horror: 2, preyStat: 'agi', hunter: true, victory: 1, traits: '怪物. 异形' }
    },
    act: [
      {
        id: '02277', name: '通往山顶的道路', clues: 2, cluesPerInvestigator: true, groupClues: true,
        onAdvance: [
          { clearAllLocationClues: true },
          { reveal: ['02283'] },
          { log: '奥术能量散去，上山道路露出来了。' }
        ]
      },
      {
        id: '02279', name: '登山路途', clues: 0,
        labelsByFlag: {
          wdaAct2v1: '第2幕 · 登山路途（版本一 02278）',
          wdaAct2v2: '第2幕 · 登山路途（版本二 02279）',
          wdaAct2v3: '第2幕 · 登山路途（版本三 02280）'
        },
        cardIdsByFlag: { wdaAct2v1: '02278', wdaAct2v2: '02279', wdaAct2v3: '02280' },
        autoAdvance: { enter: '02284' },
        onAdvance: [
          {
            if: { flag: 'wdaAct2v1' },
            then: [
              { removeEnemy: 'silas2' },
              { log: '塞拉斯·毕晓普已恢复理智，赛斯·毕晓普从游戏中移除（02278 版本）。' }
            ],
            else: [
              { spawn: { enemy: 'silas2', at: '02284' } },
              {
                if: { flag: 'wdaAct2v3' },
                then: [{ log: '赛斯·毕晓普带着 1[per_investigator] 伤害在哨兵峰等着你们（02280 版本）。' }],
                else: [{ log: '赛斯·毕晓普在哨兵峰等着你们（02279 版本）。' }]
              }
            ]
          }
        ]
      },
      {
        id: '02281', name: '大门打开', clues: 2, cluesPerInvestigator: true, groupClues: true, groupAt: '02284',
        resolutionChoices: ['R1'], resolutionTitle: '大门打开', resolutionText: '你们在峰顶打开了通往另一个世界的大门。'
      }
    ],
    agenda: [
      { id: '02275', name: '呼唤远古之神', doom: 12, onAdvance: [{ shuffleDiscard: true }] },
      { id: '02276', name: '呼唤力量', doom: 10, terminal: true, onAdvance: [{ resolve: { choices: ['R2'], title: '仪式完成', text: '哨兵峰上空的裂隙彻底张开了。' } }] }
    ],
    on: {
      enemyPhaseEnd: [
        {
          ops: [
            {
              moveToward: {
                enemy: 'keyCultist', to: '02284',
                reach: [
                  { log: '钥之虔信徒已在哨兵峰，自毁并把 2 个毁灭放到当前议程。' },
                  { doom: 2 },
                  { removeEnemy: 'keyCultist' }
                ]
              }
            }
          ]
        }
      ]
    },
    encounters: [
      { key: 'keyCultist', id: '02294', type: 'enemy', enemy: 'keyCultist', name: '钥之虔信徒', traits: '类人. 法师', quantity: 2 },
      { key: 'shoggoth', id: '02295', type: 'enemy', enemy: 'shoggoth', name: '疯狂的修格斯', traits: '怪物. 修格斯', quantity: 1 },
      { id: '02296', type: 'treachery', name: '哭嚎仪式', traits: '仪式', effect: 'wdaRitesHowled', quantity: 3 },
      { id: '02297', type: 'treachery', name: '缝隙空间', traits: '空间', effect: 'wdaSpacesBetween', quantity: 3 },
      { id: '02298', type: 'treachery', name: '时间旋涡', traits: '空间', effect: 'wdaVortexOfTime', quantity: 3 },

      { key: 'avianThrall', id: '02094', type: 'enemy', enemy: 'avianThrall', name: '鸟之奴仆', traits: '生物. 怪物. 异形', quantity: 2 },
      { key: 'wolfThrall', id: '02095', type: 'enemy', enemy: 'wolfThrall', name: '狼之奴仆', traits: '生物. 怪物. 异形', quantity: 2 },
      { id: '02096', type: 'treachery', name: '变异野兽', traits: '力量', effect: 'uauWickedBeast', quantity: 2 },

      { id: '02083', type: 'treachery', name: '穿越时间的幻觉', traits: '巫术', effect: 'oa62Hallucination', quantity: 3 },
      { id: '02084', type: 'treachery', name: '帷幕彼端', traits: '巫术', effect: 'wdaBeyondVeil', surge: true, quantity: 3 },

      { id: '02085', type: 'treachery', name: '亚弗戈蒙之光', traits: '契约. 力量', effect: 'wdaLightAforgomon', peril: true, quantity: 2 },
      { key: 'thrall', id: '02086', type: 'enemy', enemy: 'thrall', name: '奴仆', traits: '类人. 怪物. 异形', quantity: 3 },
      { key: 'wizard', id: '02087', type: 'enemy', enemy: 'wizard', name: '犹格·索托斯的法师', traits: '类人. 法师', quantity: 1 },

      { id: '01163', type: 'treachery', name: '腐烂的尸体', traits: '恐怖', effect: 'oa62Rotting', quantity: 3 },
      { id: '01164', type: 'treachery', name: '呆若木鸡', traits: '恐怖', effect: 'oa62Frozen', quantity: 2 },
      { id: '01165', type: 'treachery', name: '刺耳之声', traits: '恐怖', effect: 'oa62Dissonant', quantity: 2 },

      { id: '01166', type: 'treachery', name: '远古恶魔', traits: '征兆', effect: 'botaAncientEvils', quantity: 3 },

      { id: '01167', type: 'treachery', name: '地窖寒风', traits: '危险', effect: 'wdaCryptChill', quantity: 2 },
      { id: '01168', type: 'treachery', name: '朦胧之雾', traits: '危险', effect: 'wdaObscuringFog', quantity: 2 }
    ],
    resolutions: {
      R1: { label: 'R1 · 打开大门', text: '你们先一步打开了大门，敦威治还活着。', result: 'win' },
      R2: { label: 'R2 · 仪式完成', text: '远古之神被唤醒了。', result: 'lose', flags: { ritualCompleted: true } }
    },
    winText: '山风把咒文吹散了。',
    loseText: '哨兵峰上的光吞掉了整个天空。'
  });

  const sc74 = E.SCENARIOS.oa_02274;
  const prevSetup74 = sc74.hooks && sc74.hooks.setup;
  const prevAct74 = sc74.hooks && sc74.hooks.actAdvanced;
  const prevAgenda74 = sc74.hooks && sc74.hooks.agendaAdvanced;
  const prevRound74 = sc74.hooks && sc74.hooks.roundEnd;
  const prevInvestigate74 = sc74.hooks && sc74.hooks.investigate;
  const prevChoice74 = sc74.hooks && sc74.hooks.choiceResolved;

  function wdaRefreshDirect(state) {
    state.flags = state.flags || {};
    state.flags.wdaDirect = (state.attachments || []).some((a) => a && a.cardId === '02085');
  }

  sc74.forceDirect = function (state) {
    return !!(state.flags && state.flags.wdaDirect);
  };

  sc74.enemyFightBonus = function (state, e, inv) {
    if (!e || (e.cardId !== '02094' && e.card !== '02094')) return 0;
    const hasRanged = ((inv && inv.assets) || []).some((id) => {
      const c = (E.CARDS || {})[id] || {};
      return /远程|火器|法术|Ranged|Firearm|Spell/i.test(String(c.traits || ''));
    });
    return hasRanged ? -3 : 0;
  };

  const prevAttacked74 = sc74.hooks && sc74.hooks.enemyAttackedByInvestigator;
  sc74.hooks.enemyAttacked = function (state, payload) {
    if (!payload || !payload.enemy || !payload.target) return;
    const e = payload.enemy;
    if (!(e.cardId === '02104' || e.card === '02104')) return;
    const p = payload.target;
    for (let i = 0; i < 2; i++) {
      const c = (p.deck || []).pop();
      if (c) p.discard.push(c);
    }
    log18(state, e.name + '攻击' + p.name + '：弃掉其牌库顶 2 张牌。');
  };
  sc74.hooks.enemyAttackedByInvestigator = function (state, payload) {
    if (prevAttacked74) prevAttacked74(state, payload);
    if (!payload || !payload.inv || !payload.enemy) return;
    const e = payload.enemy;
    if (!(e.key === 'wdaSpheres' || e.cardId === '02103' || e.card === '02103')) return;
    const inv = payload.inv;
    const idx = (inv.assets || []).findIndex((id) => {
      const c = (E.CARDS || {})[id] || {};
      return /近战|Melee/i.test(String(c.traits || ''));
    });
    if (idx < 0) return;
    const cardId = inv.assets.splice(idx, 1)[0];
    (inv.discard = inv.discard || []).push(cardId);
    log18(state, '球之群：' + (((E.CARDS || {})[cardId] || {}).name || cardId) + ' 攻击后弃掉。');
  };

  sc74.shroudModifier = function (state, inv, loc, base) {
    const n = (state.attachments || []).filter((a) => a && a.cardId === '01168'
      && a.targetType === 'location' && String(a.targetId) === String(loc.id)).length;
    return Number(base) + 2 * n;
  };

  sc74.playBlocked = function (state, inv, card) {
    if (!card) return false;
    if ((inv.threats || []).some((t) => t && t.kind === 'dissonant') && (card.type === 'asset' || card.type === 'event')) {
      return '刺耳之声：不能打出支援或事件。';
    }
    return false;
  };

  sc74.actionCost = function (state, inv, kind) {
    if (['move', 'fight', 'evade'].indexOf(kind) < 0) return 0;
    const frozen = (inv.threats || []).some((t) => t && t.kind === 'frozen');
    if (!frozen) return 0;
    return inv['frozenPaid_' + kind] === state.round ? 0 : 1;
  };
  sc74.actionCostPaid = function (state, inv, kind) {
    if ((inv.threats || []).some((t) => t && t.kind === 'frozen')) {
      inv['frozenPaid_' + kind] = state.round;
    }
  };

  sc74.hooks.setup = function (state, payload) {
    if (prevSetup74) prevSetup74(state, payload);
    const rng = (payload && payload.rng) || Math.random;
    const removeOne = (group) => {
      const pool = (state.storyAssets || []).filter((a) => a && group.indexOf(a.key) >= 0);
      if (!pool.length) return;
      const pick = pool[Math.floor(rng() * pool.length)];
      state.storyAssets = (state.storyAssets || []).filter((a) => a.key !== pick.key);
      delete state.locations[pick.key];
      Object.keys(state.locations).forEach((id) => {
        const loc = state.locations[id];
        loc.links = (loc.links || []).filter((x) => x !== pick.key);
      });
    };
    removeOne(DIVERGING_PATHS);
    removeOne(ALTERED_PATHS);

    ['02283', '02284'].forEach((id) => {
      if (state.locations[id]) {
        state.locations[id].inPlay = true;
        state.locations[id].revealed = false;
      }
    });

    const flags = state.flags || {};
    if (flags.silasRestored) flags.wdaAct2v1 = true;
    else if (!flags.tomeKept || flags.tomeStolen) flags.wdaAct2v2 = true;
    else flags.wdaAct2v3 = true;
    state.flags = flags;

    state.setAsideEnemies = state.setAsideEnemies || [];
    if (!state.setAsideEnemies.some((e) => e.cardId === '02293')) {
      state.setAsideEnemies.push({ key: 'silas2', cardId: '02293', name: '赛斯·毕晓普' });
    }

    const escaped = Math.max(0, Number(flags.broodEscaped) || 0);
    if (escaped) {
      state.agenda.doom = Math.min(Number(state.agenda.max) || 12, escaped);
      log18(state, '战役记录：' + escaped + ' 只子嗣逃入荒野，第一议程开场带 ' + state.agenda.doom + ' 个毁灭。');
    }

    if (flags.silasDead) {
      E.helpers.spawnEnemy(state, 'wdaSpheres', '02283');
      state.encounter.deck = (state.encounter.deck || []).concat([
        { key: 'wdaSpheres', id: '02103', type: 'enemy', enemy: 'wdaSpheres', name: '球之群', traits: '怪物. 异形' },
        { key: 'servant', id: '02104', type: 'enemy', enemy: 'servant', name: '门阈潜伏者之仆', traits: '怪物. 异形' }
      ]);
      for (let i = state.encounter.deck.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const t = state.encounter.deck[i]; state.encounter.deck[i] = state.encounter.deck[j]; state.encounter.deck[j] = t;
      }
      log18(state, '塞拉斯·毕晓普已死：1 张球之群放在上山道路，剩余 Hideous Abominations 洗入遭遇牌库。');
    }
  };

  sc74.hooks.actAdvanced = function (state, payload) {
    if (prevAct74) prevAct74(state, payload);
    const stage = Number(payload && payload.stage) || state.act.stage;
    state.attachments = (state.attachments || []).filter((a) => !(a && a.cardId === '02085' && a.targetType === 'act'));
    wdaRefreshDirect(state);
    Object.keys(state.locations).forEach((id) => {
      const loc = state.locations[id];
      if (!loc) return;
      if (stage === 2) loc.investigateNoClues = String(loc.traits || '').indexOf(ALTERED_TRAIT) < 0;
      if (stage === 3) loc.investigateNoClues = false;
    });
    if (stage === 2 && state.flags.wdaAct2v1) {
      if ((state.gameRemoved || []).indexOf('02293') < 0) state.gameRemoved.push('02293');
      const silas = (state.enemies || []).find((e) => e && (e.cardId === '02293' || e.card === '02293'));
      if (silas) state.enemies = state.enemies.filter((e) => e !== silas);
    }
    if (state.flags.wdaAct2v3) {
      const silas = (state.enemies || []).find((e) => e && (e.cardId === '02293' || e.card === '02293'));
      if (silas && !silas.wdaPerInvestigatorDamage) {
        const n = Math.max(1, E.helpers.livingPlayers(state).length);
        silas.health = Math.max(1, silas.health - n);
        silas.wdaPerInvestigatorDamage = true;
        log18(state, '赛斯·毕晓普以 ' + n + ' 点伤害（1[per_investigator]）入场。');
      }
    }
  };

  sc74.hooks.agendaAdvanced = function (state, payload) {
    if (prevAgenda74) prevAgenda74(state, payload);
    state.attachments = (state.attachments || []).filter((a) => !(a && a.cardId === '02085' && a.targetType === 'agenda'));
    wdaRefreshDirect(state);
  };

  sc74.hooks.encounterDrawn = function (state, payload) {
    const card = payload && payload.card;
    const inv = payload && payload.inv;
    if (!card || !inv || inv.defeated) return;
    const traits = wdaTraits(card);
    if (inv.location === '02284' && /巫术/.test(traits)) {
      E.helpers.takeDamage(state, inv, 1);
      log18(state, '哨兵峰：' + inv.name + ' 抽到巫术卡，受到 1 点伤害。');
    }
    if (state.phase === 'ended') return;
    if (!/巫术|契约/.test(traits)) return;
    const wizard = (state.enemies || []).find((e) => e && e.health > 0
      && (e.cardId === '02087' || e.card === '02087')
      && (e.engagedWith || []).some((id) => String(id) === String(inv.id)));
    if (wizard) {
      E.helpers.enemyAttackNow(state, wizard, inv, Number(wizard.damage) || 0, Number(wizard.horror) || 0);
      log18(state, '犹格·索托斯的法师：' + inv.name + ' 抽到巫术/契约卡，法师立刻攻击。');
    }
  };

  sc74.hooks.deckEmpty = function (state, payload) {
    wdaCheckBeyondVeil(state, payload && payload.inv);
  };
  sc74.hooks.turnStart = function (state, payload) {
    wdaCheckBeyondVeil(state, payload && payload.inv);
  };
  sc74.hooks.playerTurnEnd = function (state, payload) {
    const inv = payload && payload.inv;
    if (!inv || inv.defeated) return;
    wdaCheckBeyondVeil(state, inv);
    if ((inv.threats || []).some((t) => t && t.kind === 'frozen')) {
      E.helpers.runTestQueue(state, 'will', 3, Math.random, { inv: inv, label: '呆若木鸡（意志 3）' }, (ok) => {
        if (!ok) return;
        inv.threats = (inv.threats || []).filter((t) => t.kind !== 'frozen');
        log18(state, inv.name + ' 摆脱了呆若木鸡。');
      });
    }
  };
  sc74.hooks.roundEnd = function (state, payload) {
    if (prevRound74) prevRound74(state, payload);
    E.helpers.livingPlayers(state).forEach((p) => {
      p.threats = (p.threats || []).filter((t) => t && t.kind !== 'dissonant');
      wdaCheckBeyondVeil(state, p);
    });
  };

  sc74.hooks.investigate = function (state, payload) {
    if (prevInvestigate74) prevInvestigate74(state, payload);
    if (!payload || !payload.success || !payload.location) return;
    const locId = payload.location.id;
    const attached = (state.attachments || []).filter((a) => a && a.cardId === '01168'
      && a.targetType === 'location' && String(a.targetId) === String(locId));
    if (!attached.length) return;
    state.attachments = state.attachments.filter((a) => attached.indexOf(a) < 0);
    log18(state, '朦胧之雾在' + payload.location.name + '被成功调查后弃掉。');
  };

  sc74.hooks.choiceResolved = function (state, payload) {
    if (prevChoice74) prevChoice74(state, payload);
    if (!payload || !payload.data) return;
    const inv = (state.players || []).find((p) => String(p.id) === String(payload.inv)) || state.inv;
    const card = payload.data.card;
    if (card === 'wdaPactTarget') {
      const targetType = payload.choice === 'act' ? 'act' : 'agenda';
      wdaAttachPact(state, inv, targetType);
      return;
    }
    if (card === 'wdaCryptChill' && inv) {
      const idx = (inv.assets || []).findIndex((id) => String(id) === String(payload.choice));
      if (idx >= 0) {
        const assetId = inv.assets.splice(idx, 1)[0];
        (inv.discard = inv.discard || []).push(assetId);
        log18(state, inv.name + ' 弃掉支援 ' + (((E.CARDS || {})[assetId] || {}).name || assetId) + '。');
      }
    }
  };

  /* ---------------- 02311 迷失时空 ---------------- */
  const log = function (state, text) { E.helpers.log(state, text); };

  /* 官方 42 张遭遇牌库：Lost in Time and Space 23 + Sorcery 6 + The Beyond 6
   * + Hideous Abominations 3 + Agents of Yog-Sothoth 4。02323 犹格·索托斯不入库。 */
  E.registerEncounterEffect('ltsVisions', function (state, card, rng, inv) {
    E.helpers.runTestThen(state, 'will', 5, rng || Math.random, { inv: inv }, function (success) {
      if (!success) {
        const by = Math.max(0, Number(state.lastTest && state.lastTest.by) || 0);
        for (let i = 0; i < by && (inv.deck || []).length; i++) inv.discard.push(inv.deck.shift());
        log(state, '未来的幻象：意志检定失败 ' + by + ' 点，弃掉牌库顶 ' + by + ' 张。');
      }
      return { ok: true, state: state };
    });
  });
  E.registerEncounterEffect('ltsBeyondVeil', function (state, card, rng, inv) {
    inv.threats = inv.threats || [];
    if (!inv.threats.some(function (t) { return t.ltsBeyondVeil; })) {
      inv.threats.push({
        id: 'ltsBeyondVeil', name: '帷幕之外', ltsBeyondVeil: true, noAction: true,
        text: '牌库为空时：受到 10 点伤害并弃掉本卡。'
      });
      log(state, inv.name + ' 的威胁区域放入《帷幕之外》。');
    }
  });
  E.registerEncounterEffect('ltsPushedBeyond', function (state, card, rng, inv) {
    const assets = (inv.assets || []).filter(function (id) {
      const c = E.CARDS[id] || {};
      return c.type === 'asset' && !/剧情/.test(String(c.traits || ''));
    });
    if (!assets.length) {
      log(state, '被推入彼岸：没有可洗回牌库的非剧情支援。');
      return;
    }
    state.pendingChoice = {
      id: 'ltsPushedBeyond', inv: inv.id, invName: inv.name,
      title: '被推入彼岸：选择一张支援',
      text: '将一张非剧情支援洗回你的牌库，然后弃掉牌库顶 3 张。',
      options: assets.map(function (id) { return { key: id, label: (E.CARDS[id] && E.CARDS[id].name) || id }; }),
      data: { resumeMythos: true }
    };
  });
  E.registerEncounterEffect('ltsTerrorBeyond', function (state, card, rng, inv) {
    state.flags.ltsTerrorCount = (Number(state.flags.ltsTerrorCount) || 0) + 1;
    state.pendingChoice = {
      id: 'ltsTerrorType', inv: inv.id, invName: inv.name,
      title: '彼岸的恐惧：选择卡牌类型',
      text: state.flags.ltsTerrorCount > 1 ? '本阶段已抽到过此卡，改为选择两种卡型。' : '每位玩家弃掉手中该卡型的所有卡。',
      options: [
        { key: 'asset', label: '支援' }, { key: 'event', label: '事件' }, { key: 'skill', label: '技能' }
      ],
      data: { resumeMythos: true, second: state.flags.ltsTerrorCount > 1 }
    };
  });
  E.registerEncounterEffect('ltsArcaneBarrier', function (state, card, rng, inv) {
    const loc = state.locations[inv.location];
    if (!loc) return;
    loc.ltsBarrier = true;
    state.attachments = state.attachments || [];
    if (!state.attachments.some(function (a) { return a.cardId === '02102' && a.targetId === loc.id; })) {
      state.attachments.push({ cardId: '02102', name: '奥术屏障', targetType: 'location', targetId: loc.id, ownerId: inv.id });
    }
    log(state, '奥术屏障附在' + loc.name + '：进出该地点须额外通过意志 4 检定。');
  });
  E.registerEncounterEffect('ltsOfferPower', function (state, card, rng, inv) {
    state.pendingChoice = {
      id: 'ltsOfferPower', inv: inv.id, invName: inv.name,
      title: '力量的献礼：选择一项',
      text: '抽 2 张牌并在当前议程放 2 毁灭（可导致推进），或承受 2 点恐惧。',
      options: [
        { key: 'draw', label: '抽 2 张牌，议程 +2 毁灭' },
        { key: 'horror', label: '承受 2 点恐惧' }
      ],
      data: { resumeMythos: true }
    };
  });
  E.registerEncounterEffect('ltsYithian', function (state, card, rng, inv) {
    E.helpers.spawnEnemy(state, 'yithian', inv.location);
    log(state, '伊斯观测者在' + state.locations[inv.location].name + '生成。');
  });
  E.registerEncounterEffect('ltsCollapsing', function (state, card, rng, inv) {
    const loc = state.locations[inv.location];
    if (loc && /次元|异次元|虚空/.test(String(loc.traits || ''))) {
      E.runOps(state, inv, [{ discardLocationHere: true }], { location: loc });
      E.helpers.takeDamage(state, inv, 1);
      log(state, '现实崩塌：弃掉' + loc.name + '并受到 1 点伤害。');
    } else {
      E.helpers.takeDamage(state, inv, 2);
      log(state, '现实崩塌：这里不是次元地点，受到 2 点伤害。');
    }
  });
  E.registerEncounterEffect('ltsWormhole', function (state, card, rng, inv) {
    E.runOps(state, inv, [{ discardUntilLocation: { thenMove: true } }], { location: state.locations[inv.location] });
    log(state, '虫洞：从遭遇牌库弃到地点，结算其 Revelation，然后移动到该地点。');
  });
  E.registerEncounterEffect('ltsVastExpanse', function (state, card, rng, inv) {
    const ext = Object.keys(state.locations).filter(function (id) {
      const l = state.locations[id];
      return l && l.inPlay !== false && /次元|异次元|虚空/.test(String(l.traits || ''));
    });
    if (!ext.length) {
      log(state, '辽阔虚空：场上没有次元地点，获得 surge。');
      return;
    }
    const x = Math.min(5, ext.length);
    E.helpers.runTestThen(state, 'will', x, rng || Math.random, { inv: inv }, function (success) {
      if (!success) {
        const by = Math.max(0, Number(state.lastTest && state.lastTest.by) || 0);
        E.helpers.takeHorror(state, inv, by);
        log(state, '辽阔虚空：意志检定失败 ' + by + ' 点，受到 ' + by + ' 点恐惧。');
      }
      return { ok: true, state: state };
    });
  });

  /* 地点连接按官方卡面底部符号：square/diamond/triangle/plus/oval/circle/crescent。
   * 02324/02325/02326 有多张同名牌，这里用后缀节点代表各份实体地点。 */
  const LTS_3 = ['02324', '02324b', '02324c', '02324d'];
  const LTS_25 = ['02325', '02325b'];
  const LTS_26 = ['02326', '02326b'];
  const LTS_NODES = ['02320', '02321', '02322'].concat(LTS_3, LTS_25, LTS_26, ['02327', '02328']);
  const LTS_LOCATIONS = {
    '02320': {
      cardId: '02320', name: '另一个次元', shroud: 6, clues: 0, traits: '异界',
      inPlay: true, revealed: true, x: 50, y: 50,
      text: '强制 - 当一个地点离开场时：把该地点上的每名调查员和每个未交战敌人移到另一个次元。不能被取消。'
    },
    '02321': {
      cardId: '02321', name: '宇宙的边缘', shroud: 2, clues: 2, traits: '异界',
      inPlay: false, revealed: false, x: 50, y: 6, enterMinClues: 2, noDrawOnUpkeep: true,
      text: '要移动到这里，你必须至少有 2 个线索。在此的调查员不能在补给阶段抽牌。'
    },
    '02322': {
      cardId: '02322', name: '时间裂缝', shroud: 2, clues: 2, traits: '异界',
      inPlay: false, revealed: false, x: 50, y: 94,
      text: '[行动] 花费 2 个线索：撤退。你找到了一条新路，希望它通向安全。',
      ability: {
        label: '行动：花费 2 个线索撤退', cost: 1,
        ops: [{ if: { cluesAtLeast: 2 }, then: [{ clue: -2 }, { resign: true }, { log: '你们从时间裂缝撤退。' }], else: [{ log: '线索不足，无法撤退。' }] }]
      }
    },
    '02327': {
      cardId: '02327', name: '伊哈格尔的阶梯', shroud: 3, clues: 1, traits: '异次元',
      inPlay: false, revealed: false, x: 90, y: 47,
      text: '显现 - 放入场，然后从你的弃牌堆抽回最顶上的[[疯狂]]卡。强制 - 当你将离开这里时：意志 2；若失败，把此地点洗回遭遇牌库，而不是移动到原定目的地。',
      onReveal: [{ madnessFromDiscard: true }, { log: '伊哈格尔的阶梯：抽回弃牌堆最顶上的疯狂卡。' }],
      preMoveTest: { stat: 'will', difficulty: 2, onFail: [{ shuffleLocationIntoEncounter: '02327' }] }
    },
    '02328': {
      cardId: '02328', name: '次元之门', shroud: 2, clues: 1, traits: '异次元',
      inPlay: false, revealed: false, x: 90, y: 63,
      text: '显现 - 放入场，然后从遭遇弃牌堆抽回最顶上的[[巫术]]卡。强制 - 在你的回合结束时，如果你在这里：花费 2 资源，或把此地点洗回遭遇牌库。',
      onReveal: [{ encounterDiscardTrait: '巫术' }, { log: '次元之门：抽出遭遇弃牌堆最顶上的巫术卡。' }]
    }
  };
  LTS_3.forEach(function (id, i) {
    LTS_LOCATIONS[id] = {
      cardId: '02324', name: '空间裂缝', shroud: 1, clues: 1, traits: '异次元',
      inPlay: false, revealed: false, x: 8, y: 16 + i * 22,
      text: '涌动。显现 - 放入场。强制 - 在一轮结束时：要么在此地点放 1 毁灭，要么弃掉它。',
      onReveal: [{ log: '空间裂缝：地点进入游戏。' }]
    };
  });
  LTS_25.forEach(function (id, i) {
    LTS_LOCATIONS[id] = {
      cardId: '02325', name: '棱彩瀑布', shroud: 2, clues: 3, traits: '异次元',
      inPlay: false, revealed: false, x: 34 + i * 32, y: 8,
      text: '显现 - 放入场并随机弃 1 张手牌。强制 - 此地点上最后一个线索被移除后：弃掉此地点。',
      onReveal: [{ discardRandomHand: 1 }, { log: '棱彩瀑布：随机弃掉 1 张手牌。' }]
    };
  });
  LTS_26.forEach(function (id, i) {
    LTS_LOCATIONS[id] = {
      cardId: '02326', name: '无尽之桥', shroud: 4, clues: 2, traits: '异次元',
      inPlay: false, revealed: false, x: 34 + i * 32, y: 88,
      text: '显现 - 放入场并失去 2 资源。强制 - 在一名调查员离开此地点后：要么在此地点放 1 毁灭，要么弃掉它。',
      onReveal: [{ resource: -2 }, { log: '无尽之桥：失去 2 资源。' }]
    };
  });
  const LTS_LINKS = {};
  function ltsLink(a, b) {
    LTS_LINKS[a] = LTS_LINKS[a] || [];
    if (b && LTS_LINKS[a].indexOf(b) < 0) LTS_LINKS[a].push(b);
  }
  function ltsLinkBoth(a, b) { ltsLink(a, b); ltsLink(b, a); }
  LTS_3.forEach(function (id) {
    ltsLinkBoth('02320', id);
    LTS_3.forEach(function (other) { if (other !== id) ltsLinkBoth(id, other); });
    LTS_25.forEach(function (other) { ltsLinkBoth(id, other); });
    LTS_26.forEach(function (other) { ltsLinkBoth(id, other); });
    ltsLinkBoth(id, '02327');
    ltsLinkBoth(id, '02328');
  });
  LTS_25.forEach(function (id) {
    ltsLinkBoth('02320', id);
    ltsLinkBoth(id, '02321');
    ltsLinkBoth(id, '02322');
  });
  LTS_26.forEach(function (id) {
    ltsLinkBoth('02320', id);
    ltsLinkBoth(id, '02321');
    ltsLinkBoth(id, '02322');
  });
  ltsLinkBoth('02327', '02328');
  ltsLinkBoth('02320', '02327');
  ltsLinkBoth('02320', '02328');
  ltsLinkBoth('02321', '02322');
  Object.keys(LTS_LOCATIONS).forEach(function (id) {
    LTS_LOCATIONS[id].links = (LTS_LINKS[id] || []).slice();
  });
  const LTS_MAP = Object.keys(LTS_LOCATIONS).map(function (id) {
    return id + '>' + (LTS_LINKS[id] || []).join(',');
  }).join(';');

  const LTS_ACT_ACTION = {
    label: '行动：弃遭遇牌库顶 3 张，选择其中一张地点结算其 Revelation',
    cost: 1,
    ops: [{ discardTopChooseLocation: { count: 3, id: 'discardedLocation' } }]
  };

  const lts = E.defineScenario({
    key: 'oa_02311', scenarioId: '02311',
    chapter: 'The Dunwich Legacy · 第八章',
    campaign: 'The Dunwich Legacy',
    name: '迷失时空', subtitle: 'Lost in Time and Space',
    order: 20108, xp: 2, next: null,
    campaignFlags: ['studentsLost', 'studentsSaved', 'sacrificedToYog', 'townsfolkCalmed', 'riceFound'],
    start: '02320', startLabel: '从另一个次元开始',
    canResign: false,
    bossResolveOnDefeat: false,
    fidelity: 'manual',
    intro: '你们穿过裂隙，落进一片没有方向的虚空。犹格·索托斯就在这里。',
    how: '官方 1:1：另一个次元是起始枢纽，shroud 6、0 线索；四幕共用的 [行动] 从遭遇牌库顶弃 3 张，只能选择本次弃掉的地点并结算其 Revelation。第一幕 2 线索/调查员，背面放入宇宙的边缘；第二幕进入宇宙的边缘即推进；第三幕只能由宇宙的边缘上的调查员共同花 3 线索，背面从游戏移除边缘并放入时间裂缝；第四幕所有未击败调查员都撤退后 →R1。四张议程按官方毁灭阈值 4/4/6/2；第 4 议程循环并在背面让犹格·索托斯无视地点攻击所有调查员。遭遇牌库严格 42 张，五张单面地点抽出后直接入场并结算 Revelation。'
    ,
    map: LTS_MAP,
    setup: [
      { op: 'inPlay', cards: LTS_NODES.filter(function (id) { return id !== '02320'; }), value: false },
      { op: 'inPlay', cards: ['02320'], value: true },
      { op: 'reveal', cards: ['02320'] }
    ],
    locations: LTS_LOCATIONS,
    enemies: {
      yog: {
        card: '02323', name: '犹格·索托斯', fight: 4, evade: 0, health: 4, damage: 1, horror: 5,
        healthBonusPerInvestigator: 6, massive: true, hunter: true, retaliate: true,
        noEvade: true, noAoO: true, elite: true, horrorDiscard: true, traits: '古神. 精英',
        text: '庞大。猎手。反击。每名调查员 +6 生命。不能被闪避，不能进行趁乱攻击。'
      },
      traveler: {
        card: '02329', name: '星际旅行者', fight: 4, evade: 2, health: 3, damage: 1, horror: 2,
        hunter: true, spawnAnyTrait: '异次元', onEnterLocation: 'flipClueToDoom', traits: '怪物. 伊斯',
        text: '生成 - 任意[[异次元]]地点。猎手。强制 - 进入地点时：把该地点 1 个线索翻成毁灭放到自己身上；若没有线索，则自己放 1 毁灭。'
      },
      envoy: {
        card: '02330', name: '伊斯寻星者', fight: 3, evade: 5, health: 4, damage: 2, horror: 1,
        retaliate: true, spawnAt: '02320', onAttackDiscard10: true, traits: '怪物. 伊斯',
        text: '生成 - 另一个次元。反击。强制 - 攻击弃牌堆超过 10 张的调查员时：在自己身上放 1 毁灭。'
      },
      yithian: {
        card: '01177', name: '伊斯观测者', fight: 4, evade: 3, health: 4, damage: 1, horror: 1,
        victory: 1, preyFewestHand: true, traits: '怪物. 伊斯',
        text: '猎物 - 手牌最少。强制 - 攻击你时：从你手中随机弃 1 张牌；若不能，本次攻击 +1 伤害 +1 恐惧。'
      },
      spheres: {
        card: '02103', name: '球体聚合体', fight: 1, evade: 4, health: 6, damage: 1, horror: 1,
        hunter: true, preyLowestStat: 'will', traits: '怪物. 憎恶',
        text: '猎物 - 意志最低。猎手。强制 - 你用[[近战]]卡攻击它后：弃掉该卡。'
      },
      servant: {
        card: '02104', name: '潜伏者的仆从', fight: 4, evade: 2, health: 5, damage: 2, horror: 2,
        hunter: true, victory: 1, preyLowestStat: 'agility', traits: '怪物. 憎恶',
        text: '猎物 - 敏捷最低。猎手。强制 - 攻击你时：弃掉你牌库顶 2 张牌。'
      }
    },
    act: [
      {
        id: '02316', name: '世界之外', clues: 2, cluesPerInvestigator: true, groupClues: true,
        action: LTS_ACT_ACTION,
        onAdvance: [{ putIntoPlay: ['02321'] }, { log: '宇宙的边缘出现了。' }]
      },
      {
        id: '02317', name: '超越领域', clues: 0, action: LTS_ACT_ACTION,
        autoAdvance: { enter: '02321' }
      },
      {
        id: '02318', name: '关闭裂缝', clues: 3, groupClues: true, groupAt: '02321',
        action: LTS_ACT_ACTION,
        onAdvance: [
          { putIntoPlay: ['02322'] },
          { moveAllAt: { from: '02321', to: '02322' } },
          { removeLocation: { ids: ['02321'], removeFromGame: true } },
          { log: '裂缝关闭了。宇宙的边缘从游戏中移除，你们落进时间裂缝。' }
        ]
      },
      {
        id: '02319', name: '寻找新的道路', clues: 0, action: LTS_ACT_ACTION,
        autoAdvance: { allResigned: true },
        resolutionChoices: ['R1'], resolutionTitle: '找到新的道路',
        resolutionText: '你们找到了一条回到敦威治的路。'
      }
    ],
    agenda: [
      {
        id: '02312', name: '一切归一', doom: 4,
        onAdvance: [
          { shuffleDiscard: true },
          { discardUntilLocation: true },
          { if: { flag: 'studentsLost' }, then: [{ horrorEach: 1 }, { log: '战役日志记录未能救出学生：每位调查员受到 1 点恐惧。' }] }
        ]
      },
      {
        id: '02313', name: '过去、现在与未来', doom: 4,
        onAdvance: [
          { shuffleDiscard: true },
          { discardUntilLocation: true },
          { testEachByFlag: { flag: 'sacrificedToYog', stat: 'will', damage: 1 } },
          { log: '过去、现在与未来：按献给犹格·索托斯的名单进行意志检定。' }
        ]
      },
      {
        id: '02314', name: '突破', doom: 6,
        onAdvance: [
          { if: { locationInPlay: '02321' }, then: [{ spawn: { enemy: 'yog', at: '02321' } }], else: [{ spawn: { enemy: 'yog', at: '02320' } }] },
          { log: '犹格·索托斯从虚空中显现。' }
        ]
      },
      {
        id: '02315', name: '万物终结', doom: 2, loop: true, loopDoom: 2,
        onAdvance: [
          { attackAllAnywhere: '02323' },
          { log: '犹格·索托斯按玩家顺序攻击场上每位调查员，随后此议程翻回 a 面并重新放 2 毁灭。' }
        ]
      }
    ],
    encounters: [
      { key: '02324', id: '02324', name: '空间裂缝', quantity: 1, type: 'location', locationCard: true, traits: '异次元' },
      { key: '02324b', id: '02324', name: '空间裂缝', quantity: 1, type: 'location', locationCard: true, traits: '异次元' },
      { key: '02324c', id: '02324', name: '空间裂缝', quantity: 1, type: 'location', locationCard: true, traits: '异次元' },
      { key: '02324d', id: '02324', name: '空间裂缝', quantity: 1, type: 'location', locationCard: true, traits: '异次元' },
      { key: '02325', id: '02325', name: '棱彩瀑布', quantity: 1, type: 'location', locationCard: true, traits: '异次元' },
      { key: '02325b', id: '02325', name: '棱彩瀑布', quantity: 1, type: 'location', locationCard: true, traits: '异次元' },
      { key: '02326', id: '02326', name: '无尽之桥', quantity: 1, type: 'location', locationCard: true, traits: '异次元' },
      { key: '02326b', id: '02326', name: '无尽之桥', quantity: 1, type: 'location', locationCard: true, traits: '异次元' },
      { key: '02327', id: '02327', name: '伊哈格尔的阶梯', quantity: 1, type: 'location', locationCard: true, traits: '异次元' },
      { key: '02328', id: '02328', name: '次元之门', quantity: 1, type: 'location', locationCard: true, traits: '异次元' },
      { key: 'traveler', id: '02329', name: '星际旅行者', quantity: 3, traits: '怪物. 伊斯' },
      { key: 'envoy', id: '02330', name: '伊斯寻星者', quantity: 2, traits: '怪物. 伊斯' },
      { key: '02331', id: '02331', name: '现实崩塌', quantity: 3, effect: 'ltsCollapsing', traits: '灾祸' },
      { key: '02332', id: '02332', name: '虫洞', quantity: 2, effect: 'ltsWormhole', traits: '灾祸' },
      { key: '02333', id: '02333', name: '辽阔虚空', quantity: 3, effect: 'ltsVastExpanse', traits: '灾祸' },
      { key: '02083', id: '02083', name: '未来的幻象', quantity: 3, effect: 'ltsVisions', traits: '巫术' },
      { key: '02084', id: '02084', name: '帷幕之外', quantity: 3, effect: 'ltsBeyondVeil', traits: '巫术' },
      { key: '02100', id: '02100', name: '被推入彼岸', quantity: 2, effect: 'ltsPushedBeyond', traits: '巫术' },
      { key: '02101', id: '02101', name: '彼岸的恐惧', quantity: 2, effect: 'ltsTerrorBeyond', traits: '巫术. 恐惧' },
      { key: '02102', id: '02102', name: '奥术屏障', quantity: 2, effect: 'ltsArcaneBarrier', traits: '巫术. 障碍' },
      { key: 'spheres', id: '02103', name: '球体聚合体', quantity: 2, traits: '怪物. 憎恶' },
      { key: 'servant', id: '02104', name: '潜伏者的仆从', quantity: 1, traits: '怪物. 憎恶' },
      { key: 'yithian', id: '01177', name: '伊斯观测者', quantity: 2, traits: '怪物. 伊斯' },
      { key: '01178', id: '01178', name: '力量的献礼', quantity: 2, effect: 'ltsOfferPower', traits: '契约' }
    ],
    resolutions: {
      R1: {
        label: 'R1 · 封闭裂缝', result: 'win', xp: 5, trauma: { physical: 2, mental: 2 },
        text: '你们关闭了现实裂缝。每名调查员承受 2 点物理创伤和 2 点精神创伤，获得 5 点额外经验；调查员赢得战役。',
        flags: { dunwichCampaignWon: true, ltsClosedRift: true }
      },
      R2: {
        label: 'R2 · 永远迷失', result: 'win',
        text: '你们关闭了裂缝，却永远留在了时空之外。调查员赢得战役，但永远失踪。',
        flags: { dunwichCampaignWon: true, ltsLostForever: true }
      },
      R3: {
        label: 'R3 · 万物终结', result: 'win',
        text: '犹格·索托斯被击败，爆发吞没了你们。每名调查员被杀；调查员赢得战役，但永远失踪。',
        flags: { dunwichCampaignWon: true, ltsLostForever: true, ltsYogDefeated: true },
        apply: function (state) {
          (state.players || []).forEach(function (p) { p.defeated = true; p.killed = true; p.defeatReason = '犹格·索托斯爆发'; });
        }
      },
      R4: {
        label: 'R4 · 屏障撕裂', result: 'lose',
        text: '犹格·索托斯撕裂了屏障。每名幸存调查员陷入疯狂；调查员输掉战役。',
        flags: { ltsCampaignLost: true, ltsYogBreached: true },
        apply: function (state) {
          (state.players || []).forEach(function (p) {
            if (!p.defeated) { p.defeated = true; p.insane = true; p.defeatReason = '疯狂'; }
          });
        }
      }
    },
    winText: '虚空在你们身后合上了。',
    loseText: '犹格·索托斯穿过你们，走向了世界。'
  });

  lts.canResign = false;
  lts.fidelity = 'manual';

  lts.encounterSurge = function (state, inv, card) {
    const key = card && (card.key || card.id);
    if (key === '02324' || key === '02324b' || key === '02324c' || key === '02324d') return true;
    if (key === '02084') return true;
    if (key === '02333') {
      const ext = Object.keys(state.locations || {}).filter(function (id) {
        const l = state.locations[id];
        return l && l.inPlay !== false && /次元|异次元|虚空/.test(String(l.traits || ''));
      });
      return ext.length === 0;
    }
    return false;
  };

  function ltsExtInPlay(state) {
    return Object.keys(state.locations || {}).filter(function (id) {
      const l = state.locations[id];
      return l && l.inPlay !== false && /次元|异次元|虚空/.test(String(l.traits || ''));
    });
  }

  function ltsReveal(state, id, inv) {
    const loc = state.locations[id];
    if (!loc) return;
    loc.inPlay = true;
    loc.revealed = true;
    log(state, '显现 ' + loc.name + '。');
    const spec = (lts._locSpec || {})[id] || {};
    if (spec.onReveal) E.runOps(state, inv, spec.onReveal, { location: loc });
  }

  function ltsDiscardBarrier(state, loc) {
    if (!loc) return;
    loc.ltsBarrier = false;
    state.attachments = (state.attachments || []).filter(function (a) {
      return !(a.cardId === '02102' && String(a.targetId) === String(loc.id));
    });
  }

  function ltsShowTearChoice(state) {
    if (state.pendingChoice) return;
    const queue = state.flags.ltsTearQueue || [];
    while (queue.length) {
      const id = queue.shift();
      const loc = state.locations[id];
      if (!loc || loc.inPlay === false) continue;
      state.flags.ltsTearQueue = queue;
      const lead = state.players && (state.players.find(function (p) { return !p.defeated || p.resigned; }));
      state.pendingChoice = {
        id: 'ltsTearSpace', inv: lead && lead.id, invName: lead && lead.name,
        title: '空间裂缝：一轮结束',
        text: '在此地点放 1 个毁灭，或弃掉它。',
        options: [{ key: 'doom', label: '放置 1 个毁灭' }, { key: 'discard', label: '弃掉此地点' }],
        data: { loc: id }
      };
      return;
    }
    state.flags.ltsTearQueue = [];
  }

  lts.hooks = lts.hooks || {};

  lts.hooks.locationLeftPlay = function (state, payload) {
    const loc = payload && payload.location;
    if (!loc || loc.id === '02320') return;
    const ad = state.locations['02320'];
    if (!ad) return;
    (state.players || []).forEach(function (p) {
      if (!p.defeated && p.location === loc.id) {
        p.location = ad.id;
        p.movedThisTurn = true;
        log(state, p.name + ' 因' + loc.name + '离场被移到另一个次元。');
      }
    });
    (state.enemies || []).forEach(function (e) {
      if (e.health > 0 && e.location === loc.id) {
        if (e.engaged) {
          e.location = ad.id;
        } else {
          e.location = ad.id;
          log(state, e.name + ' 因' + loc.name + '离场被移到另一个次元。');
        }
      }
    });
    state.attachments = (state.attachments || []).filter(function (a) {
      if (a.targetType === 'location' && String(a.targetId) === String(loc.id)) {
        if (a.cardId === '02102') {
          state.encounter.discard.push({ key: '02102', id: '02102', name: '奥术屏障', traits: '巫术. 障碍' });
        }
        return false;
      }
      return true;
    });
  };

  lts.hooks.roundEnd = function (state) {
    const tears = Object.keys(state.locations || {}).filter(function (id) {
      const l = state.locations[id];
      return l && l.cardId === '02324' && l.inPlay !== false;
    });
    if (tears.length && !state.pendingChoice) {
      state.flags.ltsTearQueue = tears;
      ltsShowTearChoice(state);
    }
    (state.players || []).forEach(function (p) {
      if (p.defeated) return;
      const beyond = (p.threats || []).find(function (t) { return t.ltsBeyondVeil; });
      if (beyond && (p.deck || []).length === 0) {
        E.helpers.takeDamage(state, p, 10);
        p.threats = p.threats.filter(function (t) { return t !== beyond; });
        log(state, '帷幕之外：' + p.name + ' 牌库为空，受到 10 点伤害并弃掉此卡。');
      }
    });
  };

  lts.hooks.playerTurnEnd = function (state, payload) {
    const inv = payload && payload.inv;
    if (!inv || inv.defeated || state.phase === 'ended' || state.pendingChoice) return;
    const loc = state.locations[inv.location];
    if (!loc || loc.cardId !== '02328' || loc.inPlay === false) return;
    if ((Number(inv.resources) || 0) >= 2) {
      state.pendingChoice = {
        id: 'ltsDoorway', inv: inv.id, invName: inv.name,
        title: '次元之门：回合结束',
        text: '花费 2 资源，或把次元之门洗回遭遇牌库。',
        options: [{ key: 'pay', label: '花费 2 资源' }, { key: 'shuffle', label: '洗回遭遇牌库' }],
        data: { loc: loc.id }
      };
    } else {
      E.runOps(state, inv, [{ shuffleLocationIntoEncounter: loc.id }], { location: loc });
      log(state, '次元之门：付不起 2 资源，地点洗回遭遇牌库。');
    }
  };

  lts.hooks.leaveLocation = function (state, payload) {
    const from = payload && payload.from;
    if (!from || from.cardId !== '02326' || from.inPlay === false) return;
    if (state.pendingChoice) return;
    state.pendingChoice = {
      id: 'ltsEndlessBridge', inv: payload.inv && payload.inv.id, invName: payload.inv && payload.inv.name,
      title: '无尽之桥：离开后',
      text: '要么在此地点放 1 个毁灭，要么弃掉它。',
      options: [{ key: 'doom', label: '放置 1 个毁灭' }, { key: 'discard', label: '弃掉此地点' }],
      data: { loc: from.id }
    };
  };

  lts.hooks.investigate = function (state, payload) {
    const loc = payload && payload.location;
    if (!loc || !payload.success || loc.cardId !== '02325' || loc.inPlay === false) return;
    if ((Number(loc.clues) || 0) <= 0) {
      E.runOps(state, payload.inv, [{ discardLocationHere: true }], { location: loc });
      log(state, '棱彩瀑布：最后一个线索被移除，地点被弃掉。');
    }
  };

  lts.hooks.preMove = function (state, inv, cur, toLoc) {
    const barrierFrom = cur && cur.ltsBarrier;
    const barrierTo = toLoc && toLoc.ltsBarrier;
    if (!barrierFrom && !barrierTo) return null;
    const pass = state.flags.ltsBarrierPass;
    if (pass && pass.inv === inv.id && pass.to === toLoc.id) return null;
    if ((Number(inv.actions) || 0) < 1) return { block: true, msg: '行动点不够' };
    if (state.testFlow) return { block: true, msg: '先完成奥术屏障检定' };
    inv.actions = Math.max(0, (Number(inv.actions) || 0) - 1);
    inv.actionsUsedTurn = (Number(inv.actionsUsedTurn) || 0) + 1;
    E.helpers.runTestThen(state, 'will', 4, Math.random, { inv: inv }, function (success) {
      const barrierLoc = barrierFrom ? cur : toLoc;
      if (success) {
        ltsDiscardBarrier(state, barrierLoc);
        state.flags.ltsBarrierPass = { inv: inv.id, to: toLoc.id };
        E.helpers.moveInvestigator(state, inv, toLoc.id);
        state.flags.ltsBarrierPass = null;
        log(state, '奥术屏障：意志检定成功，弃掉屏障并继续移动。');
      } else {
        state.flags.ltsBarrierFail = { inv: inv.id, to: toLoc.id, loc: barrierLoc.id };
        state.pendingChoice = {
          id: 'ltsBarrierFail', inv: inv.id, invName: inv.name,
          title: '奥术屏障：意志检定失败',
          text: '取消这次移动，或弃掉你牌库顶 5 张牌并继续移动。',
          options: [{ key: 'discard5', label: '弃掉牌库顶 5 张并继续移动' }, { key: 'cancel', label: '取消这次移动' }],
          data: { inv: inv.id, to: toLoc.id, loc: barrierLoc.id }
        };
      }
      return { ok: true, state: state };
    });
    return { block: true, handled: true, msg: '奥术屏障：先通过意志 4 检定' };
  };

  lts.hooks.enemyAttacked = function (state, payload) {
    const e = payload && payload.enemy;
    const target = payload && payload.target;
    if (!e || !target) return;
    if (String(e.cardId) === '01177') {
      if ((target.hand || []).length) {
        const idx = Math.floor(Math.random() * target.hand.length);
        const card = target.hand.splice(idx, 1)[0];
        target.discard.push(card);
        log(state, '伊斯观测者：' + target.name + ' 随机弃掉 ' + ((E.CARDS[card] && E.CARDS[card].name) || card) + '。');
      } else {
        E.helpers.takeDamage(state, target, 1, { direct: true });
        E.helpers.takeHorror(state, target, 1, { direct: true });
        log(state, '伊斯观测者：' + target.name + ' 没有手牌，本次攻击额外 +1 伤害 +1 恐惧。');
      }
    }
    if (String(e.cardId) === '02104') {
      const n = Math.min(2, (target.deck || []).length);
      for (let i = 0; i < n; i++) target.discard.push(target.deck.shift());
      log(state, '潜伏者的仆从：' + target.name + ' 弃掉牌库顶 ' + n + ' 张。');
    }
  };

  lts.hooks.enemyAttackedByInvestigator = function (state, payload) {
    const e = payload && payload.enemy;
    const inv = payload && payload.inv;
    if (!e || !inv || String(e.cardId) !== '02103') return;
    const melee = (inv.assets || []).filter(function (id) {
      const c = E.CARDS[id] || {};
      return /近战|Melee/i.test(String(c.traits || ''));
    });
    if (!melee.length) return;
    state.pendingChoice = {
      id: 'ltsSpheresMelee', inv: inv.id, invName: inv.name,
      title: '球体聚合体：近战代价',
      text: '你用近战卡攻击了它，弃掉其中一张近战卡。',
      options: melee.map(function (id) { return { key: id, label: (E.CARDS[id] && E.CARDS[id].name) || id }; }),
      data: { noResume: true }
    };
  };

  lts.hooks.enemyDefeated = function (state, payload) {
    const e = payload && payload.enemy;
    if (!e || String(e.cardId) !== '02323' || state.phase === 'ended' || state.pendingResolution) return;
    state.pendingResolution = {
      id: 'oa_02311-yog-defeated', title: 'R3 · 万物终结',
      text: (lts.resolutions.R3 && lts.resolutions.R3.text) || '', choices: ['R3']
    };
  };

  lts.hooks.cardDrawn = function (state, payload) {
    const inv = payload && payload.inv;
    if (!inv || inv.defeated) return;
    const beyond = (inv.threats || []).find(function (t) { return t.ltsBeyondVeil; });
    if (beyond && (inv.deck || []).length === 0) {
      E.helpers.takeDamage(state, inv, 10);
      inv.threats = inv.threats.filter(function (t) { return t !== beyond; });
      log(state, '帷幕之外：' + inv.name + ' 牌库为空，受到 10 点伤害并弃掉此卡。');
    }
  };

  lts.hooks.choiceResolved = function (state, payload) {
    if (!payload || !payload.id) return;
    const inv = state.players && state.players.find(function (p) { return p.id === payload.inv; });

    if (payload.id === 'oa_02311-discardedLocation') {
      const allowed = (payload.data && payload.data.allowed) || [];
      if (allowed.indexOf(payload.choice) >= 0) ltsReveal(state, payload.choice, inv);
      return;
    }
    if (payload.id === 'ltsTearSpace') {
      const loc = state.locations[(payload.data || {}).loc];
      if (loc) {
        if (payload.choice === 'doom') {
          loc.doom = (Number(loc.doom) || 0) + 1;
          log(state, '空间裂缝：放置 1 个毁灭。');
        } else {
          E.runOps(state, inv || state.inv, [{ discardLocationHere: true }], { location: loc });
          log(state, '空间裂缝：被弃掉。');
        }
      }
      ltsShowTearChoice(state);
      return;
    }
    if (payload.id === 'ltsEndlessBridge') {
      const loc = state.locations[(payload.data || {}).loc];
      if (loc) {
        if (payload.choice === 'doom') {
          loc.doom = (Number(loc.doom) || 0) + 1;
          log(state, '无尽之桥：放置 1 个毁灭。');
        } else {
          E.runOps(state, inv || state.inv, [{ discardLocationHere: true }], { location: loc });
          log(state, '无尽之桥：被弃掉。');
        }
      }
      return;
    }
    if (payload.id === 'ltsDoorway') {
      const loc = state.locations[(payload.data || {}).loc];
      if (!loc || !inv) return;
      if (payload.choice === 'pay' && (Number(inv.resources) || 0) >= 2) {
        inv.resources -= 2;
        log(state, '次元之门：花费 2 资源留在原地。');
      } else {
        E.runOps(state, inv, [{ shuffleLocationIntoEncounter: loc.id }], { location: loc });
        log(state, '次元之门：地点洗回遭遇牌库。');
      }
      return;
    }
    if (payload.id === 'ltsBarrierFail') {
      const data = payload.data || {};
      const loc = state.locations[data.loc];
      if (payload.choice === 'discard5') {
        const n = Math.min(5, (inv && inv.deck || []).length);
        for (let i = 0; i < n; i++) inv.discard.push(inv.deck.shift());
        ltsDiscardBarrier(state, loc);
        state.flags.ltsBarrierPass = { inv: inv.id, to: data.to };
        E.helpers.moveInvestigator(state, inv, data.to);
        state.flags.ltsBarrierPass = null;
        log(state, '奥术屏障：弃掉牌库顶 ' + n + ' 张，继续移动。');
      } else {
        log(state, '奥术屏障：取消这次移动。');
      }
      state.flags.ltsBarrierFail = null;
      return;
    }
    if (payload.id === 'ltsSpheresMelee') {
      if (!inv) return;
      const id = payload.choice;
      const at = (inv.assets || []).indexOf(id);
      if (at >= 0) inv.assets.splice(at, 1);
      inv.discard.push(id);
      log(state, '球体聚合体：弃掉用于近战攻击的 ' + ((E.CARDS[id] && E.CARDS[id].name) || id) + '。');
      return;
    }
    if (payload.id === 'ltsPushedBeyond') {
      if (!inv) return;
      const id = payload.choice;
      const at = (inv.assets || []).indexOf(id);
      if (at >= 0) inv.assets.splice(at, 1);
      inv.deck.push(id);
      for (let i = inv.deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = inv.deck[i]; inv.deck[i] = inv.deck[j]; inv.deck[j] = t;
      }
      const top = inv.deck.splice(0, 3);
      top.forEach(function (x) { inv.discard.push(x); });
      if (top.indexOf(id) >= 0) E.helpers.takeHorror(state, inv, 2);
      log(state, '被推入彼岸：将 ' + id + ' 洗回牌库，弃 3 张' + (top.indexOf(id) >= 0 ? '，弃到同名牌，受 2 恐惧。' : '。'));
      return;
    }
    if (payload.id === 'ltsTerrorType' || payload.id === 'ltsTerrorType2') {
      const type = payload.choice;
      if (inv) {
        (inv.hand || []).slice().forEach(function (id) {
          const c = E.CARDS[id] || {};
          if (c.type === type) {
            inv.hand.splice(inv.hand.indexOf(id), 1);
            inv.discard.push(id);
          }
        });
      }
      log(state, '彼岸的恐惧：' + (inv && inv.name || '调查员') + ' 弃掉所有 ' + type + ' 卡。');
      if (payload.id === 'ltsTerrorType' && (payload.data || {}).second) {
        state.pendingChoice = {
          id: 'ltsTerrorType2', inv: inv && inv.id, invName: inv && inv.name,
          title: '彼岸的恐惧：选择第二种卡型',
          text: '本阶段第二次抽到，选择第二种卡型。',
          options: [
            { key: 'asset', label: '支援' }, { key: 'event', label: '事件' }, { key: 'skill', label: '技能' }
          ].filter(function (o) { return o.key !== type; }),
          data: { resumeMythos: true }
        };
      }
      return;
    }
    if (payload.id === 'ltsOfferPower') {
      if (!inv) return;
      if (payload.choice === 'draw') {
        E.helpers.drawCards(state, inv, 2);
        E.helpers.addDoom(state, 2);
        log(state, '力量的献礼：抽 2 张牌，议程 +2 毁灭。');
      } else {
        E.helpers.takeHorror(state, inv, 2);
        log(state, '力量的献礼：受到 2 点恐惧。');
      }
      return;
    }
  };

  lts.onAllDefeated = function (state) {
    if (state.pendingResolution) return;
    const r = Number(state.act && state.act.stage) >= 4 ? 'R2' : 'R4';
    const res = (lts.resolutions || {})[r] || {};
    state.pendingResolution = {
      id: 'oa_02311-all-defeated', title: res.label || (r + ' · 全员倒下'),
      text: res.text || '所有调查员都已倒下。', choices: [r]
    };
  };

  /* 02142 暗影之子：始终附属在追猎恐魔上；每个资源给追猎恐魔 +1 战斗/生命/闪避，
   * 3 个资源时额外获得群体攻击。追猎恐魔进入混沌后附属与资源保留。 */
  function applyShadowSpawned(enemy, res) {
    if (!enemy) return;
    var old = Number(enemy.shadowSpawnedRes) || 0;
    var delta = res - old;
    if (delta) {
      enemy.fight = (Number(enemy.fight) || 0) + delta;
      enemy.evade = (Number(enemy.evade) || 0) + delta;
      enemy.maxHealth = (Number(enemy.maxHealth) || 0) + delta;
      enemy.health = (Number(enemy.health) || 0) + delta;
    }
    enemy.shadowSpawnedRes = res;
    if (res >= 3) enemy.massive = true;
  }

  function attachShadowSpawned(state, add) {
    state.flags = state.flags || {};
    var attached = !!state.flags.shadowSpawnedAttached;
    var res = Number(state.flags.shadowSpawnedRes) || 0;
    if (!attached) {
      attached = true;
      res = Math.max(0, Number(add) || 0);
    } else if (add === null || add === undefined) {
      res += 1;
    } else {
      res += Math.max(0, Number(add) || 0);
    }
    state.flags.shadowSpawnedAttached = true;
    state.flags.shadowSpawnedRes = res;
    var enemy = (state.enemies || []).find(function (e) { return e && e.name === '追猎恐魔'; });
    applyShadowSpawned(enemy, res);
    return res;
  }

  E.helpers.shadowSpawned = attachShadowSpawned;
  if (E.registerHook) E.registerHook('enemySpawned', function (state, payload) {
    if (!state || !/^oa_(02118|51020)$/.test(state.scenario || '')) return;
    var e = payload && payload.enemy;
    if (!e || e.name !== '追猎恐魔') return;
    attachShadowSpawned(state, null);
  });
})();


