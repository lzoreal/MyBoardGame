/* 平行罗兰（90024–90031）：五张指令、进阶 .38、进阶掩盖罪证 */
(function () {
  var E = window.ArkhamEngine;
  if (!E || !E.CARDS) return;

  var ROLAND = 'rolandP';
  var DIRECTIVES = ['90025', '90026', '90027', '90028', '90029'];
  if (E.CARDS.ally) {
    E.CARDS.ally.ally = true;
    if (!E.CARDS.ally.traits) E.CARDS.ally.traits = '盟友';
  }
  var DIRECTIVE_SUB = {
    '90025': '尽职查证',
    '90026': '繁文缛节',
    '90027': '咨询专家',
    '90028': '寻求真相',
    '90029': '毫无疑问'
  };

  function log(state, text) { E.helpers.log(state, text); }
  function living(state) {
    return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
  }
  function rolandOf(state) {
    return (state.players || []).find(function (p) { return p.id === ROLAND || p.ability === 'rolandP'; }) || null;
  }
  function activeDirectives(inv) {
    return (inv.assetInstances || []).filter(function (a) {
      return DIRECTIVES.indexOf(String(a.id)) >= 0 && !a.faceDown;
    });
  }
  function directiveActive(state, inv, id) {
    return activeDirectives(inv).some(function (a) {
      return String(a.id) === String(id) && Number(a.ignoreRegulationRound) !== Number(state.round);
    });
  }
  function dueDiligence(state, inv) { return directiveActive(state, inv, '90025'); }
  function redTape(state, inv) { return directiveActive(state, inv, '90026'); }
  function consultExperts(state, inv) { return directiveActive(state, inv, '90027'); }
  function seekTruth(state, inv) { return directiveActive(state, inv, '90028'); }
  function leaveNoDoubt(state, inv) { return directiveActive(state, inv, '90029'); }

  function refreshDirectiveState(state) {
    living(state).forEach(function (inv) {
      inv.maxFightsPerRound = dueDiligence(state, inv) ? 2 : 0;
      inv.maxMovesPerRound = leaveNoDoubt(state, inv) ? 2 : 0;
      inv.maxPlaysPerRound = redTape(state, inv) ? 2 : 0;
      inv.noCommitUnlessClue = seekTruth(state, inv);
      inv.noSoakAllies = consultExperts(state, inv);
      if (inv.id === ROLAND || inv.ability === 'rolandP') {
        inv.allySlots = consultExperts(state, inv) ? 2 : 1;
      }
      var doubt = leaveNoDoubt(state, inv);
      if (doubt && !inv._doubtSanityApplied) {
        inv.maxSanity += 3;
        inv._doubtSanityApplied = true;
      } else if (!doubt && inv._doubtSanityApplied) {
        inv.maxSanity = Math.max(1, inv.maxSanity - 3);
        inv._doubtSanityApplied = false;
      }
    });
  }

  /* 90031 未随官方卡库生成，单独补入。 */
  if (!E.CARDS['90031']) {
    E.registerContent({
      cards: {
        '90031': {
          id: '90031', name: '掩盖罪证', englishName: 'Cover Up', type: 'treachery',
          subtype: 'weakness', faction: 'neutral', traits: '弱点',
          text: '进阶。\n<b>显现</b> - 将掩盖罪证放入你的威胁区域，上面放置4个线索。\n[reaction]当你将在你所在地点发现1个或更多线索时：改为从掩盖罪证上弃掉等量的线索。\n<b>强制</b> - 当游戏结束时，如果掩盖罪证上还有线索：你承受1点精神创伤。'
        }
      }
    });
  }

  /* 进阶 .38：使用 4 子弹，+2/+4 战力，+1 伤害，满足条件回 1 子弹。 */
  var gun = E.CARDS['90030'];
  if (gun) {
    gun.slot = 'Hand';
    gun.exhaust = false;
    gun.usesMax = 4;
    gun.uses = 4;
    gun.usesName = '子弹';
    gun.actionCost = 1;
    gun.actionEffect = 'roland38';
    gun.text = '罗兰·班克斯牌库专用。进阶。\n使用(4子弹)。\n[行动]花费1子弹：攻击。本次攻击得到+2战力（如果你所在地点有至少1个线索，改为+4）。本次攻击造成+1伤害。如果本次攻击击败了一个敌人且你所在地点没有线索，在这把枪上放置1子弹。';
  }

  E.registerAssetEffect('roland38', function (state, inv, card, inst, rng) {
    var here = state.locations[inv.location];
    if (!here) return;
    var targets = E.helpers.enemiesAt(state, inv.location).filter(function (e) { return e.health > 0; });
    if (!targets.length) {
      inv.actions = (Number(inv.actions) || 0) + 1;
      if (inst.usesMax > 0) inst.uses = Math.min(inst.usesMax, (Number(inst.uses) || 0) + 1);
      inst.exhausted = false;
      log(state, '罗兰的.38特制手枪：没有可攻击的敌人，收回子弹');
      return;
    }
    if (targets.length > 1) {
      state._roland38Shot = { invId: inv.id, instIndex: (inv.assetInstances || []).indexOf(inst) };
      state.pendingChoice = {
        id: 'roland38Target', kind: 'roland38Target', inv: inv.id, invName: inv.name,
        q: '选择罗兰的.38特制手枪攻击的敌人。',
        options: targets.map(function (e) { return { key: String(e.id), label: e.name }; })
      };
      return;
    }
    fire38(state, inv, inst, targets[0], rng);
  });

  function fire38(state, inv, inst, enemy, rng) {
    if (!enemy || enemy.health <= 0) return;
    if (Number(inv.fightsThisRound) >= 2 && dueDiligence(state, inv)) {
      log(state, '尽职查证：本轮已经攻击两次，不能再开枪');
      return;
    }
    var here = state.locations[inv.location] || {};
    var value = (Number(enemy.fight) || 0) + (enemy.doomFightBonus ? (Number(enemy.doom) || 0) : 0);
    if (typeof (E.SCENARIOS[state.scenario] || {}).enemyFightBonus === 'function') {
      value += Number(E.SCENARIOS[state.scenario].enemyFightBonus(state, enemy)) || 0;
    }
    enemy.engaged = true;
    enemy.engagedWith = enemy.engagedWith || [inv.id];
    if (enemy.doomOnAttack) enemy.doom = (Number(enemy.doom) || 0) + 1;
    inv.fightsThisRound = (Number(inv.fightsThisRound) || 0) + 1;
    var bonus = (Number(here.clues) || 0) >= 1 ? 4 : 2;
    log(state, '罗兰的.38特制手枪：射击 ' + enemy.name + '，战力 +' + bonus);
    state.testAction = 'fight';
    E.helpers.runTestThen(state, 'combat', value, rng || Math.random, { bonus: bonus }, function (ok) {
      state.testAction = null;
      if (ok) {
        E.helpers.damageEnemy(state, enemy, 2);
        if (enemy.health <= 0 && (Number(here.clues) || 0) <= 0 && inst.usesMax > 0) {
          inst.uses = Math.min(inst.usesMax, (Number(inst.uses) || 0) + 1);
          log(state, '击杀且所在地点没有线索：在罗兰的.38特制手枪上放置 1 子弹');
        }
      } else {
        log(state, '罗兰的.38特制手枪：没有击中 ' + enemy.name);
        if (enemy.retaliate) E.helpers.enemyRetaliate(state, inv, enemy);
      }
      return { ok: true, state: state };
    });
  }

  /* 调查员。 */
  E.registerContent({
    investigators: [{
      id: ROLAND,
      name: '罗兰·班克斯',
      role: '联邦调查员（平行）',
      subname: '平行调查员',
      color: '#4b6f9e',
      faction: 'guardian',
      stats: { will: 3, int: 3, combat: 4, agi: 2 },
      health: 9, sanity: 5,
      elderSignBonus: 1,
      allySlots: 1,
      ability: 'rolandP',
      abilityText: '牌库构筑时选择 3 张不同的指令支援。快速：将 1 张指令翻至反面（忽略其永久关键词），每场游戏仅限一次。古神印记：+2，选择 1 张指令，本轮可以忽略其守则。',
      deck: [
        'revolver', 'revolver', 'pistol', 'pistol', 'knife', 'knife', 'flashlight', 'flashlight',
        'charm', 'charm', 'rosary', 'ally', 'ally', 'medkit', 'medkit', 'firstAid', 'firstAid',
        'calm', 'calm', 'vicious', 'vicious', 'smash', 'smash', '10030', '10030',
        'dash', 'dash', 'lucky', 'windfall', 'notes'
      ]
    }]
  });

  /* 事件卡“快速”能力：繁文缛节生效时，洞察/策略事件获得快速。 */
  Object.keys(E.CARDS).forEach(function (id) {
    var c = E.CARDS[id];
    if (!c || c.type !== 'event') return;
    if (!/洞察|策略|Insight|Tactic/i.test(String(c.traits || ''))) return;
    if (c.fastIf) return;
    c.fastIf = function (state, inv) {
      if (!(inv.flags && inv.flags.rolandFastArmed)) return false;
      var d = activeDirectives(inv).find(function (a) { return String(a.id) === '90026' && !a.exhausted; });
      if (!d) return false;
      inv.flags.rolandFastArmed = false;
      d.exhausted = true;
      log(state, '繁文缛节：横置指令，本张洞察/策略事件获得快速。');
      return true;
    };
  });

  /* 开场：加入 .38、掩盖罪证、选择三张指令。 */
  E.registerHook('gameStart', function (state) {
    var inv = rolandOf(state);
    if (!inv) return;

    inv.allySlots = 1;
    E.enterAssetInPlay(state, inv, '90030', { source: 'signature' });
    var gunInst = (inv.assetInstances || []).find(function (a) { return String(a.id) === '90030'; });
    if (gunInst) {
      gunInst.usesMax = 4;
      gunInst.uses = 4;
      gunInst.usesName = '子弹';
      gunInst.exhausted = false;
    }
    inv.threats = inv.threats || [];
    if (!inv.threats.some(function (t) { return t.coverUp; })) {
      inv.threats.push({
        id: 'rolandCoverUp', cardId: '90031', name: '掩盖罪证', coverUp: true, clues: 4,
        noAction: true, noActionLabel: '4 个线索', permanent: false
      });
    }
    log(state, '罗兰·班克斯：罗兰的.38特制手枪与进阶掩盖罪证已放置。');

    if (!state.pendingChoice) {
      var combos = [];
      for (var a = 0; a < DIRECTIVES.length; a++) {
        for (var b = a + 1; b < DIRECTIVES.length; b++) {
          for (var c = b + 1; c < DIRECTIVES.length; c++) {
            combos.push([DIRECTIVES[a], DIRECTIVES[b], DIRECTIVES[c]]);
          }
        }
      }
      state.pendingChoice = {
        id: 'rolandDirectives', kind: 'rolandDirectives', inv: inv.id, invName: inv.name,
        q: '选择 3 张不同的指令加入牌库（本局永久生效）。',
        options: combos.map(function (set) {
          return {
            key: set.join(','),
            label: set.map(function (id) { return DIRECTIVE_SUB[id]; }).join(' / ')
          };
        })
      };
    }
  });

  E.registerHook('choiceResolved', function (state, payload) {
    if (!payload) return;
    var owner = (payload.invId && (state.players || []).find(function (p) { return p.id === payload.invId; }))
      || rolandOf(state);
    if (!owner) return;

    if (payload.id === 'rolandDirectives') {
      var set = String(payload.choice || '').split(',').filter(Boolean);
      set.forEach(function (id) {
        if (DIRECTIVES.indexOf(id) < 0) return;
        E.enterAssetInPlay(state, owner, id, { source: 'signature' });
        var inst = (owner.assetInstances || []).find(function (a) { return String(a.id) === id; });
        if (inst) { inst.permanent = true; inst.exhausted = false; inst.faceDown = false; }
      });
      log(state, '罗兰选择指令：' + set.map(function (id) { return DIRECTIVE_SUB[id]; }).join('、'));
      refreshDirectiveState(state);
      return;
    }
    if (payload.id === 'rolandFlip') {
      var inst2 = (owner.assetInstances || []).find(function (a) { return String(a.id) === String(payload.choice); });
      if (!inst2) return;
      inst2.faceDown = true;
      owner.flags = owner.flags || {};
      owner.flags.rolandFlipUsed = true;
      log(state, '罗兰将指令「' + (DIRECTIVE_SUB[inst2.id] || inst2.id) + '」翻至反面，忽略其永久关键词。');
      refreshDirectiveState(state);
      return;
    }
    if (payload.id === 'roland38Target') {
      var shot = state._roland38Shot;
      state._roland38Shot = null;
      var shooter = shot && (state.players || []).find(function (p) { return String(p.id) === String(shot.invId); });
      var inst3 = shooter && shooter.assetInstances && shooter.assetInstances[Number(shot.instIndex)];
      var enemy = (state.enemies || []).find(function (e) { return String(e.id) === String(payload.choice); });
      if (shooter && inst3 && enemy) fire38(state, shooter, inst3, enemy);
      return;
    }
    if (payload.id === 'rolandElderDirective') {
      var inst4 = (owner.assetInstances || []).find(function (a) { return String(a.id) === String(payload.choice); });
      if (!inst4) return;
      inst4.ignoreRegulationRound = Number(state.round) || 0;
      log(state, '古神印记：本轮忽略「' + (DIRECTIVE_SUB[inst4.id] || inst4.id) + '」的守则。');
      refreshDirectiveState(state);
    }
  });

  /* 古神印记：本轮忽略某张指令的守则。 */
  E.registerHook('testResolved', function (state, payload) {
    if (!payload || payload.token !== 'elder' || !payload.inv) return;
    var inv = payload.inv;
    if (inv.id !== ROLAND && inv.ability !== 'rolandP') return;
    var active = activeDirectives(inv);
    if (!active.length || state.pendingChoice) return;
    state.pendingChoice = {
      id: 'rolandElderDirective', kind: 'rolandElderDirective', inv: inv.id, invName: inv.name,
      q: '古神印记：选择一张指令，本轮忽略其守则能力。',
      options: active.map(function (a) { return { key: String(a.id), label: DIRECTIVE_SUB[a.id] || a.id }; })
    };
  });

  E.registerHook('turnStart', function (state) {
    refreshDirectiveState(state);
  });

  E.registerHook('testWouldBegin', function (state, ctx) {
    if (!ctx || !ctx.inv) return;
    var inv = ctx.inv;
    if (!dueDiligence(state, inv)) return;
    if (!(ctx.investigating || ctx.evade || state.testAction === 'parley')) return;
    var active = activeDirectives(inv).find(function (a) { return String(a.id) === '90025'; });
    if (!active || active.exhausted) return;
    var engaged = (state.enemies || []).filter(function (e) {
      return e.health > 0 && e.engagedWith && e.engagedWith.indexOf(inv.id) >= 0;
    }).length;
    if (!engaged) return;
    ctx.bonus = Number(ctx.bonus) || 0;
    ctx.bonus += engaged * 2;
    active.exhausted = true;
    log(state, '尽职查证：' + engaged + ' 个敌人交战，本次检定 +' + (engaged * 2));
  });

  E.registerHook('clueGained', function (state, payload) {
    if (!payload || !payload.inv) return;
    var inv = payload.inv;
    if (!seekTruth(state, inv)) return;
    var directive = activeDirectives(inv).find(function (a) { return String(a.id) === '90028'; });
    if (!directive || directive.exhausted) return;
    var here = state.locations[inv.location];
    var enemies = here ? E.helpers.enemiesAt(state, here.id) : [];
    if (!enemies.length) return;
    directive.exhausted = true;
    E.helpers.drawCards(state, inv, 1);
    log(state, '寻求真相：发现线索后所在地点有敌人，抽取 1 张卡牌。');
  });

  E.registerHook('wouldGainClues', function (state, payload) {
    if (!payload || !payload.inv || !payload.investigating) return;
    var inv = payload.inv;
    var cover = (inv.threats || []).find(function (t) {
      return t.coverUp && Number(t.clues) > 0 && Number(t.coverUpOffRound) !== Number(state.round);
    });
    if (!cover) return;
    var amount = Math.max(0, Number(payload.amount) || 0);
    var use = Math.min(amount, Number(cover.clues) || 0);
    if (!use) return;
    cover.clues -= use;
    payload.reduce = (Number(payload.reduce) || 0) + use;
    log(state, '掩盖罪证：改为从掩盖罪证上弃掉 ' + use + ' 个线索（剩余 ' + cover.clues + '）。');
    if (cover.clues <= 0) {
      inv.threats = (inv.threats || []).filter(function (t) { return t !== cover; });
      log(state, '掩盖罪证上的线索已清空，弃掉该弱点。');
    }
  });

  E.registerHook('gameEnded', function (state) {
    (state.players || []).forEach(function (p) {
      var cover = (p.threats || []).find(function (t) { return t.coverUp && Number(t.clues) > 0; });
      if (!cover) return;
      p.trauma = p.trauma || { physical: 0, mental: 0 };
      p.trauma.mental += 1;
      log(state, p.name + ' 的掩盖罪证仍有 ' + cover.clues + ' 个线索：游戏结束时承受 1 点精神创伤。');
    });
  });
})();
