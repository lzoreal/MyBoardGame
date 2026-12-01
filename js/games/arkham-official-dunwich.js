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
      '02057': { inPlay: false, lockedBy: 'jazz', investigateNoClues: true }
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

  E.defineScenario({
    key: 'oa_02062', scenarioId: '02062',
    chapter: 'The Dunwich Legacy · 第二章',
    campaign: 'The Dunwich Legacy',
    name: '百赌百胜', subtitle: 'The House Always Wins',
    order: 20102, next: 'oa_02118', xp: 3,
    start: '02070', startLabel: '进入月下美人',
    canResign: true, resignAt: ['02070', '02077'], resignResolution: 'R2',
    intro: '阿米蒂奇让你去四叶草俱乐部找弗朗西斯·摩尔根博士。俱乐部藏在月下美人餐厅后面。',
    how: '官方流程：大厅/酒吧/卡牌室各有一次套取线索的行动，凑够第一幕线索后黑暗走廊与三处后门入场；第二幕只有 VIP 区的调查员能推进；第三幕找到摩尔根/彼得后从后巷撤退。',
    map: '02070>02071;02071>02072,02073,02074;02074>02075,02076,02077',
    locations: {
      '02071': {
        ability: {
          label: '弃 1 张盟友：获得 2 线索（每场游戏一次）',
          once: 'loungeClues',
          ops: [{ discardAlly: 1 }, { clue: 2 }, { flag: 'cheated' }]
        }
      },
      '02072': {
        ability: {
          label: '花 2 资源：获得 2 线索并抽 2 张（每场游戏一次）',
          once: 'barDrink',
          ops: [{ resource: -2 }, { clue: 2 }, { draw: 2 }, { flag: 'cheated' }]
        }
      },
      '02073': {
        ability: {
          label: '花 2 资源：赌一把（每场游戏一次）',
          once: 'cardroomBet',
          ops: [
            { resource: -2 },
            { tokenReady: { symbols: ['elder_sign'], resource: 2, clue: 2 } }
          ]
        }
      },
      '02074': {
        inPlay: false,
        onReveal: [{ place: ['02075', '02076', '02077'] }, { log: '黑暗走廊揭示：三处后门地点入场。' }]
      },
      '02075': { inPlay: false, victory: 1, onInvestigateFail: [{ resource: -2 }, { log: '画廊：调查失败，失去 2 资源。' }] },
      '02076': { inPlay: false, victory: 1 },
      '02077': { inPlay: false, victory: 1 }
    },
    setup: [
      { op: 'inPlay', cards: ['02074', '02075', '02076', '02077'], value: false },
      { op: 'spawnEnemy', enemy: 'dwlPitBoss', loc: '02071' }
    ],
    on: {
      enemyDamaged: [
        { when: { enemy: 'dwlThug' }, ops: [{ advanceAgenda: true }, { log: '伤害罪犯：议程立即推进。' }] }
      ]
    },
    act: [
      {
        id: '02066', clues: 4,
        onAdvance: [
          { place: '02074' },
          { reveal: '02074' },
          { place: ['02075', '02076', '02077'] },
          { spawn: { enemy: 'dwlThug', at: '02074' } },
          { log: '第一幕推进：黑暗走廊与三处后门地点入场，一名打手在走廊出现。' }
        ]
      },
      {
        id: '02067', clues: 2, groupClues: true, groupAt: '02076',
        onAdvance: [
          {
            if: { flag: 'completed:02041' },
            then: [
              { flag: 'peterLine' },
              { flag: 'peterFound' },
              { join: { key: 'peter', name: '彼得·克劳佛', buffs: { will: 1 }, at: '02072' } },
              { spawn: { enemy: 'dwlServant', at: '02072' } },
              { log: '第二幕推进：你们在酒吧找到了彼得·克劳佛，一只异形在酒吧现身。' }
            ],
            else: [
              { flag: 'morganLine' },
              { flag: 'morganFound' },
              { join: { key: 'morgan', name: '弗朗西斯·摩尔根博士', buffs: { will: 1 }, at: '02076' } },
              { log: '第二幕推进：你们在 VIP 区找到了摩尔根博士。' }
            ]
          }
        ]
      },
      {
        id: '02068', clues: 0,
        cardIdsByFlag: { 'completed:02041': '02069' },
        labelsByFlag: { 'completed:02041': '第三幕 · 收牌认输' },
        action: {
          label: '谈判：说服关键人物（意志 3）',
          ops: [
            {
              if: { flag: 'peterLine' },
              then: [{ test: { stat: 'will', difficulty: 3, label: '说服彼得', onSuccess: [{ flag: 'peterControlled' }, { controlStory: 'peter' }, { log: '彼得·克劳佛同意跟着你们离开。' }] } }],
              else: [{ test: { stat: 'will', difficulty: 3, label: '摇醒摩尔根博士', onSuccess: [{ flag: 'morganControlled' }, { controlStory: 'morgan' }, { log: '摩尔根博士恢复了神志，跟着你们行动。' }] } }]
            }
          ]
        },
        resolution: 'R1',
        resolutionTitle: '逃出俱乐部',
        resolutionText: '你们逃出了四叶草俱乐部。'
      }
    ],
    agenda: [
      { id: '02063', doom: 4, onAdvance: [{ shuffleDiscard: true }] },
      {
        id: '02064', doom: 3,
        onAdvance: [
          { spawn: { enemy: 'dwlServant', at: '02071' } },
          { log: '潜伏者的仆从在俱乐部大厅出现。' },
          { retreatTo: { loc: '02071' } },
          { removeLoc: '02070' },
          { log: '所有调查员被赶回大厅，月下美人从游戏中移除。' }
        ]
      },
      { id: '02065', doom: 7, resolution: 'R4', resolutionTitle: '俱乐部崩塌', resolutionText: '俱乐部在尖叫声中坍塌。' }
    ],
    enemies: {
      dwlPitBoss: { card: '02078', name: '俱乐部赌场管理员', fight: 3, evade: 3, health: 4, damage: 2, horror: 1, preyStat: 'int', hunter: true, victory: 1, onClueGained: 'readyEngageAttack', traits: '类人. 罪犯. 精英' },
      dwlThug: { name: '欧班尼恩的打手', fight: 3, evade: 2, health: 3, damage: 1, horror: 1, hunter: true, aloof: true, traits: '罪犯. 类人' },
      dwlServant: { name: '潜伏者的仆从', fight: 4, evade: 4, health: 6, damage: 2, horror: 2, hunter: true, victory: 1, traits: '怪物. 异形' }
    },
    encounters: [
      { id: '02081', name: '酒里有毒', ops: [{ action: -1 }, { log: '酒里有毒：失去 1 个行动。' }] },
      { id: '02082', name: '引起怀疑', ops: [{ resource: -2 }] },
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
  sc62.resignResolution = (state) => {
    if (state.flags.peterLine) return state.flags.peterControlled ? 'R3' : 'R1';
    return state.flags.morganControlled ? 'R2' : 'R1';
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
          label: '行动：检定武力 5，破门进馆',
          ops: [
            { test: { stat: 'combat', difficulty: 5, label: '破门', onSuccess: [{ flag: 'brokeIn' }, { reveal: '02127' }, { advanceAct: true }] } }
          ]
        }
      },
      '02127': {
        revealed: true,
        ability: {
          label: '组队花 1/调查员 线索：翻开一张展厅',
          ops: [{ groupPayClues: 1, per: true, at: '02127' }, { drawLocation: true }]
        }
      },
      '02128': {
        ability: { label: '行动×2：查看牌库顶 6 张，拿 1 张', cost: 2, ops: [{ searchDeck: { count: 6, take: 1, label: '保安室' } }] }
      },
      '02129': {
        ability: { label: '行动×2：查看展厅牌库顶', cost: 2, ops: [{ peekLocationDeck: true }] }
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
      { op: 'setAside', cards: ['02141', '02142', '02144'] }
    ],
    act: [
      {
        id: '02122', clues: 2,
        onAdvance: [
          { reveal: '02127' },
          { if: { flag: 'brokeIn' }, then: [{ join: { key: 'harold', name: '哈罗德·维尔斯特', buffs: { int: 1 }, at: '02127' } }, { label: '第二幕 · 强行闯入' }], else: [{ join: { key: 'adam', name: '亚当·林奇', buffs: { will: 1 }, at: '02127' } }, { label: '第二幕 · 博物馆之夜' }] },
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
          { if: { flag: 'brokeIn' }, then: [{ join: { key: 'harold', name: '哈罗德·维尔斯特', buffs: { int: 1 }, at: '02137' } }], else: [{ join: { key: 'adam', name: '亚当·林奇', buffs: { will: 1 }, at: '02137' } }] },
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
      {
        id: '02143', name: '暗影潜随',
        ops: [{ if: { enemyPresent: 'dwlHuntingHorror' }, then: [{ readyEnemy: 'dwlHuntingHorror' }, { attackAll: { enemy: 'dwlHuntingHorror' } }], else: [{ log: '暗影潜随获得涌动。' }] }]
      },
      {
        id: '02144', name: '通往异界的道路',
        ops: [{ test: { stat: 'will', difficulty: 3, label: '通往异界的道路', onFail: [{ damage: 1 }, { discardTop: 5 }] } }]
      },
      {
        id: '02145', name: '短暂的展览',
        ops: [{ test: { stat: 'int', difficulty: 3, label: '短暂的展览', onFail: [{ action: -1 }] } }]
      },
      {
        id: '02146', name: '尾随之蛇',
        ops: [{ if: { enemyPresent: 'dwlHuntingHorror' }, then: [{ doom: 1 }], else: [{ spawn: { enemy: 'dwlHuntingHorror', at: 'here' } }, { shuffleDiscard: true }] }]
      }
    ],
    resolutions: {
      R1: { label: 'R1 · 摧毁《死灵之书》', text: '这东西留着太危险。你们烧掉了那本拉丁文典籍。', result: 'win', flags: { tomeDestroyed: true } },
      R2: { label: 'R2 · 保管《死灵之书》', text: '这东西太珍贵，不能毁。你们把书带走了。', result: 'win', flags: { tomeKept: true } },
      R3: { label: 'R3 · 逃出博物馆', text: '你们逃出了博物馆，但怪物还在里面。', result: 'lose', defeatNonResigned: true, trauma: { physical: 1 }, traumaNonResigned: true }
    },
    winText: '你们带着（或毁掉了）《死灵之书》，从博物馆的夜色里离开。',
    loseText: '博物馆的阴影吞没了你们。'
  });

  /* ---------------- 02159 疯狂列车 ---------------- */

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
    setup: [{ op: 'train', cars: CAR_IDS, engines: ENGINE_IDS }],
    locations: {
      '02167': { onEnter: [{ discardIcons: Object.assign({ count: 2 }, CAR_ICON['02167']) }] },
      '02168': { onEnter: [{ discardIcons: Object.assign({ count: 2 }, CAR_ICON['02168']) }] },
      '02169': { onEnter: [{ discardIcons: Object.assign({ count: 2 }, CAR_ICON['02169']) }] },
      '02170': { onEnter: [{ discardIcons: Object.assign({ count: 2 }, CAR_ICON['02170']) }] },
      '02171': { onEnter: [{ discardIcons: Object.assign({ count: 2 }, CAR_ICON['02171']) }] },
      '02172': { ability: { label: '行动：获得 3 资源（团队一次）', cost: 1, once: 'sleeperLuggage', ops: [{ resource: 3 }, { flag: 'sleeperLuggage' }] } },
      '02173': { onReveal: [{ spawn: { enemy: 'trainHorror', at: 'here' } }, { log: '餐车里爬出了一只黏液恐魔。' }] },
      '02174': { noInvestigate: true, ability: { label: '行动：花费 3 资源，发现特等车的 1 个线索', cost: 1, resources: 3, ops: [{ clue: 1 }] } },
      '02175': { clearLeft: true, onEnter: [{ flag: 'engineReached' }] },
      '02176': { clearLeft: true, onEnter: [{ flag: 'engineReached' }, { spawn: { enemy: 'trainHorror', at: 'here' } }, { shuffleDiscard: true }] },
      '02177': { clearLeft: true, onEnter: [{ flag: 'engineReached' }, { drawEncounter: 3 }] }
    },
    enemies: {
      trainHorror: { card: '02182', name: '黏液恐魔', hunter: true, holdMove: true, traits: '怪物. 异形' },
      trainBeast: { card: '02183', name: '突然出现的巨兽', health: 5, fight: 4, evade: 3, damage: 2, horror: 2, traits: '怪物. 异形' }
    },
    act: [
      {
        id: '02165', name: '大家快跑！', clues: 0,
        objective: '进入车头',
        autoAdvance: { enter: 'engine' },
        onAdvance: [
          { test: { stat: 'agility', difficulty: 3, label: '冲进车头（敏捷 3，或用意志 3）', onFail: [{ horror: 1 }] } },
          { label: '第二幕 · 发动引擎' }
        ]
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
      { id: '02162', name: '后退', doom: 4, onAdvance: [{ removeLeftmost: { count: 1 } }] },
      { id: '02163', name: '淹没', doom: 3, onAdvance: [{ removeLeftmost: { count: 1 } }] },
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
      { id: '02178', name: '跨越时空', ops: [{ discardTop: 3 }] },
      {
        id: '02180', name: '蒸汽之爪',
        ops: [{ test: { stat: 'will', difficulty: 3, label: '蒸汽之爪', onFail: [{ damage: 2 }, { moveLock: true }] } }]
      },
      {
        id: '02181', name: '铁轨断裂',
        ops: [{ actionAllHere: -1 }, { discardAssetIfDamaged: { damage: 4, count: 1 } }, { log: '铁轨断裂：本地点每人失去 1 行动。' }]
      },
      {
        id: '02183', name: '突然出现的巨兽',
        ops: [{ spawnRight: { enemy: 'trainBeast' } }, { log: '突然出现的巨兽从右边车厢扑出，横置入场。' }]
      }
    ],
    resolutions: {
      R1: { label: 'R1 · 冲出去', text: '列车冲出虚空，你们活着回到了轨道上。', result: 'win' },
      R2: { label: 'R2 · 被虚空吞没', text: '最后一节车厢也消失了，你们坠入无尽的黑暗。', result: 'lose' }
    },
    winText: '你们把列车拉回了现实。',
    loseText: '虚空吞掉了整列列车。'
  });

  /* ---------------- 02195 血色祭坛 ---------------- */

  E.defineScenario({
    key: 'oa_02195', scenarioId: '02195',
    chapter: 'The Dunwich Legacy · 第五章',
    campaign: 'The Dunwich Legacy',
    name: '血色祭坛', subtitle: 'Blood on the Altar',
    order: 20105, next: 'oa_02236', xp: 2,
    campaignFlags: ['silasDead', 'tomeKept', 'silasAngry'],
    start: '02201', startLabel: '从公共空地进村',
    canResign: true, resignAt: ['02201'],
    bossResolveOnDefeat: false,
    intro: '敦威治的村民一个接一个失踪。线索指向村外那座锁着的密室。',
    how: '官方流程：公共空地为起点，村中六个地点各有两种版本（setup 随机保留一种）；第一幕进入隐藏密室即推进，背面揭示全村、把各处线索全集中到密室并放出塞拉斯·毕晓普；第二幕击败他走 R1，或密室线索清空后按《死灵之书》是否在场上走 R2/R3。',
    map: '02201>02202,02203,02204,02205,02206,02207,02208,02209,02210,02211,02212,02213,02214;02214>02201,02202,02203,02204,02205,02206,02207,02208,02209,02210,02211,02212,02213;02202>02201;02203>02201;02204>02201;02205>02201;02206>02201;02207>02201;02208>02201;02209>02201;02210>02201;02211>02201;02212>02201;02213>02201',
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
      '02207': { ability: { label: '行动：花 1 资源，从牌库顶 3 张找 1 张道具', cost: 1, resources: 1, ops: [{ searchDeck: { take: 1, trait: '道具' } }] } },
      '02208': {
        onReveal: [{ spawn: { enemy: 'dwlMouthServant', at: 'anyEmpty' } }],
        ability: { label: '行动：搜索圣器室，取得密室的钥匙', cost: 1, ops: [{ flag: 'chamberKey' }, { log: '你在圣器室里找到了密室的钥匙。' }] }
      },
      '02210': { noEvents: true },
      '02211': { onReveal: [{ spawn: { enemy: 'dwlMouthServant', at: 'anyEmpty' } }] },
      '02212': { noSkillCommit: true },
      '02213': { noClueOutsideInvestigate: true },
      '02209': { ability: { label: '行动：搜索圣器室，取得密室的钥匙', cost: 1, ops: [{ flag: 'chamberKey' }, { log: '你在圣器室里找到了密室的钥匙。' }] } },
      '02214': { inPlay: true, revealed: false, lockedBy: 'chamberKey', clues: 0, onEnter: [{ flag: 'chamberSeen' }] }
    },
    enemies: {
      silas: { card: '02216', name: '塞拉斯·毕晓普', massive: true, noAoO: true, traits: '怪物. 精英' },
      dwlMouthServant: { card: '02224', name: '百口之物的仆人', fight: 3, evade: 1, health: 2, damage: 2, horror: 0, retaliate: true, spawnAnyEmpty: true, defeatDiscoverAnyClue: true, traits: '类人' }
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
      { id: '02198', name: '怪兽的美餐', doom: 7, terminal: true, onAdvance: [{ log: '全村的人都消失了。' }, { retreatAll: true }] }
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
            then: [{ resolve: { choices: ['R2'], title: '带走《死灵之书》', text: '你们从祭坛下挖出了那本拉丁文典籍。' } }],
            else: [{ resolve: { choices: ['R3'], title: '空手而归', text: '密室里什么都没有剩下。' } }]
          }]
        }
      ],
      enter: [
        { when: { actStage: 2, loc: '02214', locClues: 0 }, ops: [{ resolve: { choices: ['R3'], title: '空手而归', text: '密室里什么都没有剩下。' } }] }
      ]
    },
    encounters: [
      { key: 'dwlMouthServant', id: '02224', name: '百口之物的仆人', traits: '类人' },
      { key: 'dwlMouthServant', id: '02224', name: '百口之物的仆人', traits: '类人' },
      {
        id: '02220', name: '绑架！',
        ops: [{ test: { stat: 'will', difficulty: 4, label: '绑架！（意志 4）', onFail: [{ sacrificeAlly: { damage: 2 } }] } }]
      },
      { id: '02221', name: '灵魂之歌', ops: [{ horror: 2 }, { nextDamage: 2 }] },
      { id: '02222', name: '怪异标记', ops: [{ test: { stat: 'int', difficulty: 3, label: '怪异标记', onFail: [{ clue: 1 }] } }] },
      { id: '02223', name: '腐烂的尸体', ops: [{ test: { stat: 'will', difficulty: 3, label: '腐烂的尸体', onFail: [{ horror: 2 }] } }] }
    ],
    resolutions: {
      R1: { label: 'R1 · 杀死毕晓普', text: '塞拉斯·毕晓普死了，但祭坛下的东西还在。', result: 'win', flags: { silasDead: true } },
      R2: { label: 'R2 · 夺回《死灵之书》', text: '你们从祭坛下取回了《死灵之书》。', result: 'win', flags: { tomeKept: true, silasAngry: true } },
      R3: { label: 'R3 · 密室空空如也', text: '你们来晚了一步。', result: 'lose' }
    },
    winText: '祭坛的火灭了，村子安静下来。',
    loseText: '敦威治的夜色把你们也吞了进去。'
  });

  /* ---------------- 02236 无人知晓 ---------------- */

  const BLOOD_LOCS = ['02244', '02245', '02246', '02247', '02248', '02249', '02250', '02251', '02252', '02253'];

  E.defineScenario({
    key: 'oa_02236', scenarioId: '02236',
    chapter: 'The Dunwich Legacy · 第六章',
    campaign: 'The Dunwich Legacy',
    name: '无人知晓', subtitle: 'Undimensioned and Unseen',
    order: 20106, next: 'oa_02274', xp: 2,
    start: '02242', startLabel: '从敦威治村出发',
    canResign: true, resignAt: ['02242', '02243'],
    bossResolveOnDefeat: false,
    alienRage: true,
    intro: '阿米蒂奇译出的咒文能伤到那些看不见的东西。你们必须赶在它们毁掉整个敦威治前动手。',
    how: '官方流程：六个地点各两种版本随机保留；第一幕在沃特雷家废墟组队付 2 线索，背面给每人 1 张深奥的咒文；第二幕尽可能多地击败犹格·索托斯之子，场上和放一边都没有时进 R2；每张密谋到阈值都会从放一边的子嗣里再放一只出来。',
    map: '02242>02244,02245,02246,02247,02248,02249,02250,02251,02252,02253;02243>02244,02245,02246,02247,02248,02249,02250,02251,02252,02253',
    setup: [
      { op: 'variant', cards: ['02242', '02243'], pick: 1 },
      { op: 'variant', cards: ['02244', '02245'], pick: 1 },
      { op: 'variant', cards: ['02246', '02247'], pick: 1 },
      { op: 'variant', cards: ['02248', '02249'], pick: 1 },
      { op: 'variant', cards: ['02250', '02251'], pick: 1 },
      { op: 'variant', cards: ['02252', '02253'], pick: 1 },
      { op: 'startAtAny', cards: ['02242', '02243'] },
      { op: 'spawnReserve', enemy: 'brood', count: 4 }
    ],
    locations: {
      '02242': {
        ability: { label: '快速：放 1 个自己的线索到异形敌人身上（团队一次）', cost: 0, once: 'houndTrick', ops: [{ clueToEnemy: { upTo: 1 } }] }
      },
      '02244': {
        enemyEvadeBonus: -1,
        ability: { label: '快速：共同放最多 2 个线索到此处异形敌人身上（团队一次）', cost: 0, once: 'springTrick', ops: [{ clueToEnemy: { upTo: 2 } }] }
      },
      '02246': {
        ability: { label: '快速：从供应堆放 1 个线索到此处异形敌人身上（团队一次）', cost: 0, once: 'pastureTrick', ops: [{ clue: 1 }, { clueToEnemy: { upTo: 1 } }] }
      },
      '02248': {
        ability: { label: '快速：共同放最多 2 个线索到此处异形敌人身上（团队一次）', cost: 0, once: 'wildsTrick', ops: [{ clueToEnemy: { upTo: 2 } }] }
      },
      '02250': {
        ability: { label: '快速：放最多 3 个自己的线索到此处异形敌人身上（团队一次）', cost: 0, once: 'ruinsTrick', ops: [{ clueToEnemy: { upTo: 3 } }] }
      },
      '02252': {
        ability: { label: '快速：放最多 2 个自己的线索到此处异形敌人身上（团队一次）', cost: 0, once: 'gardenTrick', ops: [{ clueToEnemy: { upTo: 2 } }] }
      },
      '02245': {
        enemyEvadeBonus: -1,
        ability: { label: '快速：共同放最多 2 个线索到此处异形敌人身上（团队一次）', cost: 0, once: 'springTrickB', ops: [{ clueToEnemy: { upTo: 2 } }] }
      },
      '02247': {
        ability: { label: '快速：放最多 1 个自己的线索到此处异形敌人身上（团队一次）', cost: 0, once: 'wildsTrickB', ops: [{ clueToEnemy: { upTo: 1 } }] }
      },
      '02249': {
        ability: { label: '快速：放最多 2 个自己的线索到此处异形敌人身上（团队一次）', cost: 0, once: 'wildsTrickC', ops: [{ clueToEnemy: { upTo: 2 } }] }
      },
      '02251': {
        ability: { label: '快速：放最多 3 个自己的线索到此处异形敌人身上（团队一次）', cost: 0, once: 'ruinsTrickB', ops: [{ clueToEnemy: { upTo: 3 } }] }
      },
      '02253': {
        ability: { label: '快速：放最多 2 个自己的线索到此处异形敌人身上（团队一次）', cost: 0, once: 'gardenTrickB', ops: [{ clueToEnemy: { upTo: 2 } }] }
      }
    },
    enemies: {
      brood: {
        card: '02255', name: '犹格·索托斯之子',
        massive: true, health: 1, healthBonusPerInvestigator: 1, fight: 6, evade: 3,
        damage: 2, horror: 2, traits: '怪物. 异形', immuneExcept: 'arcane'
      }
    },
    act: [
      {
        id: '02240', name: '古阿拉伯手稿', clues: 2, cluesPerInvestigator: true,
        groupAt: ['02250', '02251'], objective: '沃特雷家废墟的调查员共同付线索',
        onAdvance: [
          { arcane: 1, each: true },
          { if: { flag: 'armitageLost' }, then: [{ doom: 1 }], else: [{ log: '阿米蒂奇译出了咒文的最后段落。' }] },
          { label: '第二幕 · 消灭他们！' }
        ]
      },
      {
        id: '02241', name: '消灭他们！', clues: 0,
        autoAdvance: { flag: 'noBrood' },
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
          { spawnReserve: { enemy: 'brood', at: 'here' } },
          { testAndAttack: { stat: 'agility', difficulty: 4, enemy: 'brood' } }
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
      ],
      enemyPhaseEnd: [
        { ops: [{ moveSpawnsRandom: { enemy: 'brood' } }] }
      ]
    },
    encounters: [
      { id: '02256', name: '高耸的野兽', ops: [{ attachToBrood: { enemy: 'brood', name: '高耸的野兽', damage: 1, health: 1, hitDamage: 1 } }] },
      {
        id: '02257', name: '破坏与毁灭',
        ops: [{ if: { noEnemy: 'brood' }, then: [{ doom: 1 }], else: [{ testEachHere: { stat: 'agility', difficulty: 3, damage: 1 } }] }]
      },
      { id: '02258', name: '吸引注意', ops: [{ moveSpawnsToMe: { enemy: 'brood' } }] },
      {
        id: '02259', name: '怪物的踪迹',
        ops: [{ if: { noReserve: 'brood' }, then: [{ horror: 2 }], else: [{ spawnReserve: { enemy: 'brood', at: 'random' } }, { horror: 2 }] }]
      }
    ],
    resolutions: {
      R1: { label: 'R1 · 敦威治沦陷', text: '子嗣们把整座村庄拖进了看不见的维度。', result: 'lose' },
      R2: { label: 'R2 · 全部消灭', text: '最后一只子嗣被咒文撕碎。', result: 'win' }
    },
    winText: '你们把那些看不见的东西赶回了它们该待的地方。',
    loseText: '敦威治在你们眼前消失了。'
  });

  /* ---------------- 02274 毁灭之地 ---------------- */

  const DOOM_PATHS = ['02285', '02286', '02287', '02288', '02289', '02290', '02291', '02292'];

  E.defineScenario({
    key: 'oa_02274', scenarioId: '02274',
    chapter: 'The Dunwich Legacy · 第七章',
    campaign: 'The Dunwich Legacy',
    name: '毁灭之地', subtitle: 'Where Doom Awaits',
    order: 20107, next: 'oa_02311', xp: 2,
    campaignFlags: ['silasDead', 'silasAngry'],
    start: '02282', startLabel: '从山脚出发',
    canResign: true, resignAt: ['02282'],
    bossResolveOnDefeat: false,
    intro: '所有线索都指向哨兵峰。敦威治的巫师们正在山顶完成最后的仪式。',
    how: '官方流程：山脚/上山道路各可用一次调查把随机分岔路放进场；上到哨兵峰要共同付 2 线索/人；第一幕凑齐线索后清空全场并揭示上山道路，第二幕进峰推进（毕晓普在这一段入场），第三幕在峰顶付线索打开大门。',
    map: '02282>02283;02283>02284',
    setup: [
      { op: 'setAside', cards: DOOM_PATHS },
      { op: 'inPlay', cards: DOOM_PATHS, value: false },
      { op: 'inPlay', cards: ['02283', '02284'], value: false }
    ],
    locations: {
      '02282': {
        resign: true,
        ability: {
          label: '行动：调查（智力 3），成功则放置随机分岔路', cost: 1,
          ops: [{ test: { stat: 'int', difficulty: 3, label: '山脚调查', onSuccess: [{ placeRandomPath: { prefix: '0228', links: ['02282', '02283'] } }] } }]
        }
      },
      '02283': {
        ability: {
          label: '行动：调查（智力 3），成功则放置随机迷幻小路', cost: 1,
          ops: [{ test: { stat: 'int', difficulty: 3, label: '上山道路调查', onSuccess: [{ placeRandomPath: { prefix: '0228', links: ['02282', '02283'] } }] } }]
        }
      },
      '02284': { enterCostClues: 2 },
      '02285': { onReveal: [{ if: { noActions: true }, then: [{ horror: 2 }] }] },
      '02286': { onReveal: [{ discardPerAction: 2 }] },
      '02287': {
        onReveal: [{ doom: 1, per: true }],
        ability: { label: '行动：调查（智力 3），成功则移除 1 个毁灭', cost: 1, once: null, ops: [{ test: { stat: 'int', difficulty: 3, onSuccess: [{ removeDoom: 1 }] } }] }
      },
      '02288': { onReveal: [{ endTurnNow: true }] },
      '02289': { onReveal: [{ discardUntilEnemy: true }] },
      '02290': { onReveal: [{ if: { noActions: true }, then: [{ damage: 2 }] }] },
      '02291': { onReveal: [{ if: { noActions: true }, then: [{ discardTop: 5 }] }] },
      '02292': { onReveal: [{ horrorPerAction: 1 }] }
    },
    enemies: {
      silas2: { card: '02293', name: '赛斯·毕晓普', fight: 5, evade: 5, health: 3, damage: 1, horror: 1, retaliate: true, healthPerInvestigator: true, traits: '类人. 法师. 精英' },
      keyCultist: { card: '02294', name: '钥之虔信徒', fight: 3, evade: 3, health: 3, damage: 1, horror: 1, spawnAt: '02282', traits: '类人. 法师' },
      shoggoth: { card: '02295', name: '疯狂的修格斯', fight: 3, evade: 4, health: 6, damage: 2, horror: 2, spawnNearestTrait: '幻境', attackLethal: true, traits: '怪物. 修格斯' }
    },
    act: [
      {
        id: '02277', name: '通往山顶的道路', clues: 2, cluesPerInvestigator: true, groupClues: true,
        onAdvance: [
          { collectAllCluesTo: '02283' },
          { place: ['02283'] },
          { reveal: ['02283'] },
          { log: '奥术能量散去，上山道路露出来了。' }
        ]
      },
      {
        id: '02279', name: '登山路途', clues: 0,
        labelsByFlag: {
          silasDead: '第2幕 · 登山路途（版本一 02278）',
          silasAngry: '第2幕 · 登山路途（版本三 02280）'
        },
        cardIdsByFlag: { silasDead: '02278', silasAngry: '02280' },
        autoAdvance: { enter: '02284' },
        onAdvance: [
          {
            if: { flag: 'silasDead' },
            then: [{ removeEnemy: 'silas2' }, { log: '塞拉斯·毕晓普已经死在祭坛，哨兵峰上没有他（02278 版本）。' }],
            else: [
              {
                if: { flag: 'silasAngry' },
                then: [
                  { spawn: { enemy: 'silas2', at: '02284', damage: 1 } },
                  { log: '赛斯·毕晓普带着伤在哨兵峰等着你们（02280 版本）。' }
                ],
                else: [
                  { spawn: { enemy: 'silas2', at: '02284' } },
                  { log: '赛斯·毕晓普在哨兵峰等着你们（02279 版本）。' }
                ]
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
            { moveToward: { enemy: 'keyCultist', to: '02284' } },
            {
              if: { enemyPresent: 'keyCultist' },
              then: [{ log: '钥之虔信徒在峰顶自毁，密谋 +2 毁灭。' }, { doom: 2 }, { removeEnemy: 'keyCultist' }]
            }
          ]
        }
      ]
    },
    encounters: [
      { key: 'keyCultist', id: '02294', name: '钥之虔信徒', traits: '类人. 法师' },
      { key: 'shoggoth', id: '02295', name: '疯狂的修格斯', traits: '怪物. 修格斯' },
      { id: '02296', name: '哭嚎仪式', ops: [{ discardTop: 3, each: true }, { shuffleWeakness: true }] },
      {
        id: '02297', name: '缝隙空间',
        ops: [{ flipAllLocations: { peak: '02284' } }, { log: '非哨兵峰地点被翻面并清空线索，所有人被卷到哨兵峰。' }]
      },
      { id: '02298', name: '时间旋涡', ops: [{ testEachHere: { stat: 'will', difficulty: 4, damage: 2 } }] }
    ],
    resolutions: {
      R1: { label: 'R1 · 打开大门', text: '你们先一步打开了大门，敦威治还活着。', result: 'win' },
      R2: { label: 'R2 · 仪式完成', text: '远古之神被唤醒了。', result: 'lose', flags: { ritualCompleted: true } }
    },
    winText: '山风把咒文吹散了。',
    loseText: '哨兵峰上的光吞掉了整个天空。'
  });

  /* ---------------- 02311 迷失时空 ---------------- */

  E.defineScenario({
    key: 'oa_02311', scenarioId: '02311',
    chapter: 'The Dunwich Legacy · 第八章',
    campaign: 'The Dunwich Legacy',
    name: '迷失时空', subtitle: 'Lost in Time and Space',
    order: 20108, xp: 2,
    start: '02320', startLabel: '从另一个次元开始',
    canResign: false,
    bossResolveOnDefeat: false,
    intro: '你们穿过裂隙，落进一片没有方向的虚空。犹格·索托斯就在这里。',
    how: '官方流程：另一个次元是枢纽；第一幕凑线索后把宇宙的边缘放进场；第二幕进入宇宙的边缘推进；第三幕在其上共同付 3 线索关闭裂缝，换成时间缝隙；第四幕全员从时间缝隙撤退即胜利。四条密谋都会在阶段结束时把遭遇弃牌堆顶翻到地点并结算。',
    map: '02320>02321;02321>02322;02320>02325;02320>02326;02320>02327;02320>02328;02322>02324',
    setup: [
      { op: 'inPlay', cards: ['02321', '02322'], value: false }
    ],
    locations: {
      '02320': {
        onEnter: [{ log: '另一个次元：此处离场时，其上调查员与未交战敌人移到宇宙的边缘。' }],
        ability: {
          label: '行动：弃遭遇顶 3 张，选一张次元地点结算显现', cost: 1,
          ops: [
            { discardTop: 3 },
            { presentLocations: { id: 'revealDim', cards: ['02324', '02325', '02326', '02327', '02328'] } }
          ]
        }
      },
      '02321': { enterMinClues: 2, noDrawOnUpkeep: true },
      '02322': {
        ability: { label: '行动：花 2 线索撤退', cost: 1, ops: [{ if: { cluesAtLeast: 2 }, then: [{ clues: -2 }, { resign: true }] }] }
      },
      '02324': { onReveal: [{ doom: 1 }] },
      '02325': { onReveal: [{ discardRandomHand: 1 }] },
      '02326': { onReveal: [{ resources: -2 }] },
      '02327': {
        onReveal: [{ madnessFromDiscard: true }, { log: '伊哈格尔的阶梯：抽回弃牌堆最顶上的疯狂卡。' }],
        onLeave: [{ test: { stat: 'will', difficulty: 2, label: '离开阶梯', onFail: [{ moveLock: true }] } }]
      },
      '02328': {
        onReveal: [{ encounterDiscardTrait: '巫术' }, { log: '次元之门：抽出遭遇弃牌堆最顶上的巫术卡。' }],
        onTurnEnd: [{ if: { resourcesAtLeast: 2 }, then: [{ resources: -2 }], else: [{ teleport: '02320' }, { removeLoc: '02328' }, { log: '付不起 2 资源，次元之门把调查员甩回另一个次元并从场上移除。' }] }]
      }
    },
    enemies: {
      yog: {
        card: '02323', name: '犹格·索托斯', fight: 4, evade: 0, health: 4, damage: 1, horror: 5, massive: true, hunter: true, retaliate: true,
        noEvade: true, noAoO: true, healthBonusPerInvestigator: 6, horrorDiscard: true, traits: '古神. 异形'
      },
      traveler: { card: '02329', name: '星际旅行者', fight: 4, evade: 2, health: 3, damage: 1, horror: 2, hunter: true, spawnAnyTrait: '异次元', onEnterLocation: 'flipClueToDoom', traits: '怪物. 伊斯' },
      envoy: { card: '02330', name: '伊斯寻星者', fight: 3, evade: 5, health: 4, damage: 2, horror: 1, retaliate: true, spawnAt: '02320', onAttackDiscard10: true, traits: '怪物. 伊斯' }
    },
    act: [
      {
        id: '02316', name: '世界之外', clues: 2, cluesPerInvestigator: true, groupClues: true,
        onAdvance: [{ place: ['02321'] }, { reveal: ['02321'] }, { log: '宇宙的边缘出现了。' }]
      },
      { id: '02317', name: '超越领域', clues: 0, autoAdvance: { enter: '02321' } },
      {
        id: '02318', name: '关闭裂缝', clues: 3, groupAt: '02321',
        onAdvance: [
          { removeLoc: '02321' }, { place: ['02322'] }, { reveal: ['02322'] },
          { log: '裂缝关闭了。你们落在时间缝隙里。' }
        ]
      },
      {
        id: '02319', name: '寻找新的道路', clues: 0,
        autoAdvance: { allResigned: true },
        resolutionChoices: ['R1'], resolutionTitle: '回家', resolutionText: '你们找到了一条回到敦威治的路。'
      }
    ],
    agenda: [
      { id: '02312', name: '虚空', doom: 4, onAdvance: [{ shuffleDiscard: true }] },
      { id: '02313', name: '迷失', doom: 4, onAdvance: [{ shuffleDiscard: true }] },
      {
        id: '02314', name: '犹格·索托斯苏醒', doom: 6,
        onAdvance: [{ spawn: { enemy: 'yog', at: '02320' } }, { log: '犹格·索托斯从虚空里站了起来。' }]
      },
      {
        id: '02315', name: '万物终结', doom: 2,
        onAdvance: [{ attackAllEnemy: 'yog' }, { doom: -2 }, { log: '犹格·索托斯按顺序攻击所有调查员，随后回到密谋 4a。' }]
      }
    ],
    on: {
      roundEnd: [
        { when: { atLocation: '02324' }, ops: [{ doom: 1 }, { log: '空间裂缝在本轮结束放 1 个毁灭。' }] },
        {
          when: { atLocation: '02328' },
          ops: [
            { if: { resourcesAtLeast: 2 }, then: [{ resources: -2 }], else: [{ teleport: '02320' }, { removeLoc: '02328' }, { log: '付不起 2 资源，次元之门关闭。' }] }
          ]
        }
      ],
      choice: [
        { when: { id: 'oa_02311-revealDim' }, ops: [{ revealChosen: true }] }
      ]
    },
    encounters: [
      { key: 'traveler', id: '02329', name: '星际旅行者', traits: '怪物. 伊斯' },
      { key: 'envoy', id: '02330', name: '伊斯寻星者', traits: '怪物. 伊斯' },
      {
        id: '02331', name: '现实崩塌',
        ops: [{ if: { hereDimension: true }, then: [{ log: '弃掉此地点并受 1 伤' }, { damage: 1 }], else: [{ damage: 2 }] }]
      },
      { id: '02332', name: '虫洞', ops: [{ wormhole: true }, { log: '虫洞把调查员卷到另一个地点。' }] },
      { id: '02333', name: '辽阔无边', ops: [{ testEachHere: { stat: 'will', difficulty: 'dimensionCount', horror: 1 } }] }
    ],
    resolutions: {
      R1: { label: 'R1 · 回家', text: '你们回到了敦威治，但有些东西跟着回来了。', result: 'win' }
    },
    winText: '虚空在你们身后合上了。',
    loseText: '犹格·索托斯穿过你们，走向了世界。'
  });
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


