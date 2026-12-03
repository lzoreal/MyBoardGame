/* 官方核心第一章 1:1 收尾：01116 猎物/人数生命，01115 客厅谈判行动。
   加载顺序位于官方卡池构建之后，用于覆盖自动生成的 e01116。 */
(function () {
  const E = window.ArkhamEngine;
  if (!E || !E.ENEMIES) return;

  // 官方 01116：5 生命/调查员，猎物 - 战斗最高，胜利 2。
  if (E.ENEMIES.e01116) {
    Object.assign(E.ENEMIES.e01116, {
      healthPerInvestigator: true,
      preyStat: 'combat',
      victory: 2
    });
  }
  if (E.ENEMIES.ogGhoulPriest) E.ENEMIES.ogGhoulPriest.healthPerInvestigator = true;
  if (E.ENEMIES.ogGhoulPriestEncounter) E.ENEMIES.ogGhoulPriestEncounter.healthPerInvestigator = true;

  if (E.ENEMIES.e01121b) {
    Object.assign(E.ENEMIES.e01121b, {
      spawn: 'engaged-with-prey',
      prey: 'clues',
      hunter: true,
      healthBonusPerInvestigator: 2,
      clueLock: true,
      victory: 2
    });
  }
  if (E.ENEMIES.ogMaskedHunter) {
    Object.assign(E.ENEMIES.ogMaskedHunter, { healthBonusPerInvestigator: 2, clueLock: true, victory: 2 });
  }

  const s = E.SCENARIOS && E.SCENARIOS.official_gathering;
  if (!s) return;
  s.locationAbilities = s.locationAbilities || {};
  if (!s.locationAbilities.og_parlor) {
    s.locationAbilities.og_parlor = {
      label: '行动：与丽塔·钱德勒谈判（智力 4）',
      cost: 1,
      can(state, inv) {
        const lita = (state.storyAssets || []).find((a) => a && a.key === 'lita');
        if (!lita) return '丽塔·钱德勒还不在客厅';
        if (lita.controller) return '丽塔·钱德勒已被控制';
        if (lita.location !== inv.location) return '你必须和丽塔·钱德勒在同一个地点';
        return null;
      },
      use(state, inv) {
        const lita = (state.storyAssets || []).find((a) => a && a.key === 'lita');
        if (!lita || lita.controller) return { ok: false, msg: '丽塔·钱德勒不能被谈判' };
        return E.helpers.runTestThen(state, 'int', 4, state.rng || Math.random, { inv }, (ok) => {
          if (!ok) return;
          lita.controller = inv.id;
          lita.buffs = { combat: 1 };
          state.logs.push(inv.name + ' 与丽塔·钱德勒谈判成功，取得控制；丽塔提供 +1 战斗。');
        });
      }
    };
  }

  // 官方第二章：所有地点入场，未揭示；全员从“你的房子”开始。
  const midnight = E.SCENARIOS && E.SCENARIOS.official_midnight;
  if (midnight) {
    midnight.fidelity = 'manual';
    midnight.setup = [{ op: 'log', text: '设置：所有地点入场，全部调查员从你的房子开始。' }];
    midnight.hooks = midnight.hooks || {};
    midnight.hooks.setup = function (state) {
      Object.keys(midnight.locations || {}).forEach(function (id) {
        const loc = state.locations[id];
        if (!loc) return;
        loc.inPlay = true;
        loc.revealed = id === 'om_house';
      });
      (state.players || []).forEach(function (p) { p.location = 'om_house'; });
      if (state.inv) state.inv.location = 'om_house';
    };
  }
})();
