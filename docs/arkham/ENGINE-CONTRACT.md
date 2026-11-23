# 诡镇奇谈引擎内容合同

本文件定义 `js/games/arkham.js` 当前可扩展的引擎边界。目标是：原创内容继续可玩，后续官方内容包通过注册接入，而不是继续修改引擎里的 `if` 分支。

## 设计原则

1. 引擎负责规则与状态机，内容包负责卡牌、调查员、敌人、地点、剧本和混沌袋。
2. 官方内容优先用数据描述；无法纯数据表达的特殊卡，用 `registerCardEffect()` 或 `registerAction()` 注册脚本。
3. 剧本的开局、推进、胜负和特殊事件，优先用 `setup` + `hooks` 描述。
4. 所有随机行为必须走传入的 `rng`，保证测试可复现。
5. 内容包不直接修改 UI；UI 只读引擎公开的 `CARDS / INVESTIGATORS / SCENARIOS` 等对象。

## 公开 API

| API | 用途 |
| --- | --- |
| `ArkhamEngine.registerContent(pack, opts)` | 注册内容包；默认合并，`opts.replace=true` 时替换对应集合 |
| `ArkhamEngine.registerCardEffect(name, fn)` | 注册卡牌效果，`fn(state, inv, card, id)` |
| `ArkhamEngine.registerAction(type, fn)` | 注册动作，`fn(state, action, inv, rng)`，必须返回 `{ok, state}` |
| `ArkhamEngine.registerEncounterEffect(name, fn)` | 注册遭遇效果，`fn(state, card, rng, inv)`，`inv` 为当前遭遇的调查员 |
| `ArkhamEngine.registerAssetEffect(name, fn)` | 注册资产主动效果，`fn(state, inv, card, inst, rng)`；`inst` 为资产实例 |
| `ArkhamEngine.registerHook(name, fn)` | 注册全局钩子，`fn(state, payload)` |
| `ArkhamEngine.helpers.tokenMod(state, token)` | 读取当前剧本的混沌标记修正 |
| `ArkhamEngine.createInitial(players, rng, opts)` | 开局；`opts = {investigator, investigators, scenario, deck, decks, upgrades, upgradesById, trauma, traumas}` |
| 无议程场景 | 剧本设 `noAgenda: true`（或 `agenda` 为空）时，`state.agenda = {stage:0, none:true, doom:0}`；`addDoom` 与 `advanceAgenda` 均为无操作，界面隐藏议程轨道 |
| `ArkhamEngine.validateDeck(cardIds, opts)` | 校验牌组；`opts = {minSize, maxCopies}`，返回 `{ok,size,unknown,tooSmall,overCopies}` |
| `ArkhamEngine.cancelAllowed(state, inv)` | 查询本地是否允许取消/忽略效果（地点 `noCancel`） |
| `ArkhamEngine.canSpendClues(state, inv)` | 查询本地是否允许花费线索（地点 `noClueSpend`） |
| `ArkhamEngine.canHeal(state, inv)` | 查询本地是否允许治疗（地点 `noHeal`） |
| `ArkhamEngine.healInvestigator(state, inv, kind, n)` | 统一治疗入口，`kind='damage'|'horror'`，返回实际治疗量 |
| `ArkhamEngine.enemyAttackAllowed(state, inv, e)` | 查询本地是否允许攻击指定敌人 |
| `ArkhamEngine.locationFlipAllowed(state, locId)` | 查询地点翻面条件，当前覆盖 `52060` 哈斯塔生命阈值 |
| `ArkhamEngine.cosmosPlace(state, locId, anchorId, opts)` | 把地点放到宇宙网格；`opts={voidOnly,consumeVoid,anyDirection,toward,doNotMove}` |
| `ArkhamEngine.cosmosRelink(state)` | 按 `gx/gy` 八方向重连宇宙网格 |
| `ArkhamEngine.hasCardEffect(name)` | 查询事件效果是否已注册 |
| `ArkhamEngine.hasAssetEffect(name)` | 查询资产主动效果是否已注册 |
| `ArkhamEngine.hasAction(type)` | 查询自定义动作是否已注册 |
| `ArkhamEngine.act(state, action, pid, rng)` | 执行动作；`pid` 指定行动调查员，默认当前行动者 |
| `ArkhamEngine.playAssetFrom(state, inv, id, opts)` | 从 `hand/deck/discard/collection` 打出支援；`opts={source,cost,discount,free,spendAction,actionCost}` |
| `ArkhamEngine.enterAssetInPlay(state, inv, id, opts)` | 不结算费用直接让支援入场；`opts={source,free,exhausted}` |
| `ArkhamEngine.searchEncounterEnemy(state, inv, count, rng, opts)` | 检索遭遇牌库顶部 N 张并生成敌人；`opts={engage,attachCardId,attachName,fallbackDraw}` |
| `ArkhamEngine.helpers.revealChaosTokens(state, n, rng, opts)` | 批量揭示混乱标记；`opts.fromSealed` 优先取封印区 |
| `ArkhamEngine.helpers.sealChaosToken(state, token, holder)` | 把标记移出混乱袋并封印；`holder={cardId,targetId,name,useNext}` |
| `ArkhamEngine.helpers.releaseSealedToken(state, holder)` | 解除封印并放回混乱袋 |
| `ArkhamEngine.helpers.tokenSkillMod(state, token)` | 读取标记对技能检定的实际修正 |

`registerContent` 支持的键：

```js
{
  cards: { id: cardDef },
  investigators: [investigatorDef],
  enemies: { key: enemyDef },
  encounters: [encounterDef],
  scenarios: { id: scenarioDef },
  locations: { id: locationDef }, // 仅补充全局地点表
  chaosBag: ['+1', '0', 'skull'],
  tokenLabels: { skull: '骷髅' },
  tokenMods: { skull: -2 }
}
```

## 卡牌

```js
{
  id: 'pistol',
  name: '旧式手枪',
  type: 'asset',              // asset | event
  cost: 3,
  combat: 1,                  // 资产提供的属性加值
  damage: 1,                  // 资产提供的额外伤害
  intellect: 0,
  agility: 0,
  will: 0,
  healthSoak: 0,              // 资产可承受的伤害
  sanitySoak: 0,              // 资产可承受的恐惧
  effect: 'healDamage',       // 事件牌效果名
  actionEffect: 'flashlight', // 资产主动效果名，对应 ASSET_EFFECTS
  actionCost: 1,              // 主动使用消耗的行动点
  exhaust: true,              // 使用后是否疲惫，默认 true
  uses: 2,                    // 可用次数；0/未填表示不限次数
  text: '...'
}
```

事件牌执行顺序：扣除资源 → 扣行动 → 从手牌移除 → 调 `CARD_EFFECTS[effect]` → 进弃牌堆。

自定义效果示例：

```js
ArkhamEngine.registerCardEffect('probeEffect', (state, inv, card, id) => {
  inv.clues += 1;
});
```

未注册的 `effect` 不会中断游戏，但会写入日志；正式内容包应保证每个事件牌都有处理器。

### 资产主动使用

资产入场时，引擎会为每张资产创建实例：

```js
inv.assetInstances = [{ id, exhausted, uses, usesMax }]
```

`action.type = 'useAsset'` 时，`action.index` 指向 `assetInstances` 的下标。引擎会依次检查资产是否存在、是否疲惫、次数是否耗尽、是否注册了 `actionEffect`、行动点是否足够，然后扣行动、标记疲惫/次数，并调用：

```js
ArkhamEngine.registerAssetEffect('flashlight', (state, inv, card, inst, rng) => {
  // 自行完成检定、日志与钩子
});
```

内建示例：

- `flashlight`：行动调查当前地点，检定 +1。
- `medkit`：回复 1 点伤害，2 次。

疲惫与次数在维护阶段由 `readyAssets(inv)` 统一恢复；`inv.assets` 仍保留资产 id 列表，供 UI 与旧逻辑读取。

卡牌文本的 CSV/JSON 模板、字段说明与批量校验工具见 `docs/arkham/CARD-DATA.md`。

## 调查员

```js
{
  id: 'probeInv',
  name: '测试调查员',
  role: '测试',
  color: '#888',
  stats: { will: 3, int: 3, combat: 3, agi: 3 },
  health: 6,
  sanity: 6,
  ability: '',                 // 引擎内建 ability 标识；官方能力建议用钩子/动作实现
  abilityText: '',
  deck: ['probeCard']
}
```

当前引擎内建能力标识只有 `roland`、`wendy`、`scholar`、`guardian`、`survivor`、`medium` 相关的已有逻辑。新调查员若需要特殊能力，优先注册动作或钩子，不要把官方能力硬塞进引擎分支。

### 多调查员与回合

`createInitial` 支持 `opts.investigators = ['detective', 'scholar']`。开局后：

- `state.players`：全部调查员。
- `state.active`：当前行动者在 `players` 中的下标。
- `state.inv`：当前行动者别名，旧代码与 UI 可直接使用。
- 每名调查员拥有独立的 `hand / deck / discard / assets / assetInstances / actions / turnDone / flags / trauma`。
- `endPlayerTurn` 先把当前调查员标记 `turnDone`，再切换下一位存活且未结束的调查员；全员结束后才进入 `enemyPhase → upkeep → mythosPhase`，然后回合 +1。
- 当前调查员在自己回合倒下时，`takeDamage / takeHorror` 会自动把回合交给下一位存活调查员；只有全员倒下才 `endGame`。
- 敌人实例用 `engagedWith: [invId]` 记录交战对象；`hunter` 敌人会按 BFS 向最近调查员移动一格。

按调查员传入成长与牌组：

```js
createInitial([], rng, {
  investigators: ['detective', 'scholar'],
  decks: { detective: [...], scholar: [...] },
  upgradesById: { detective: { combat: 1 }, scholar: { int: 1 } },
  traumas: { detective: { physical: 1, mental: 0 }, scholar: { total: 1 } }
});
```

`opts.deck` 仍作为单调查员牌组的简写；`opts.decks[id]` 优先。未知卡牌会被过滤并写入 `inv.deckWarnings`，全部非法时回退到调查员基础牌组。

### 检定投入与手牌

`test(state, stat, difficulty, rng, { inv, commit, bonus })`：

- `commit` 是手牌下标数组；投入牌按 `card.icons[stat]` / `card.commit[stat]` 计值，事件牌默认 1 点，结算后进入弃牌堆。
- `lastTest` 会记录 `inv / seq / commit / commitBonus / bonus / total / success`。
- 手牌上限 8；维护阶段 `enforceHandLimit(inv)` 自动弃最旧手牌并写日志。

`validateDeck(cardIds, { minSize, maxCopies })` 可在牌组编辑界面直接调用，不会修改游戏状态。

## 敌人

```js
{
  name: '探针守卫',
  fight: 2,
  evade: 2,
  health: 3,
  damage: 1,
  horror: 1,
  boss: false
}
```

`spawnEnemyDef(state, base, locId, extra)` 会把 `extra` 合并到敌人实例；`tags` 可用于剧本进度和钩子。

常用敌人关键词：

- `hunter` / `retaliate` / `aloof` / `massive` / `noAoO`：猎手、反击、冷漠、庞大、不触发趁乱攻击。
- `holdMove`：与调查员交战时锁住其移动。
- `prey: 'clues'`、`preyStat`：按线索最多或指定属性最高选择猎物。
- `healthBonusPerInvestigator`：按调查员数增加生命。
- `immuneExcept: 'arcane'`：只有带法术的调查员能攻击。
- `horrorDiscard`：攻击造成恐惧时，目标可弃牌库顶的牌，每张抵消 1 点恐惧；牌库空且仍有恐惧则发狂。
- `clueLock`、`onAttackHeal`、`parley`：锁线索、攻击回血、谈判。

## 遭遇

```js
{
  key: 'probeEnc',
  name: '探针遭遇',
  text: '...',
  effect: 'probeEncounter',        // 优先走 ENCOUNTER_EFFECTS
  test: {
    stat: 'will',                  // will | int | combat | agi
    difficulty: 3,
    fail: { damage: 1, horror: 1, actions: -1, doom: 1, clues: 1, log: '...' },
    success: { ... }
  }
}
```

执行优先级：`effect` 处理器 → `test` 数据结算 → 旧原创遭遇的 `key` 分支。

注册遭遇效果：

```js
ArkhamEngine.registerEncounterEffect('probeEncounter', (state, card, rng, inv) => {
  inv.flags.probeEncounter = true;
});
```

`test` 的失败/成功结果支持 `damage`、`horror`、`actions`、`clues`、`doom`、`log`。

## 剧本

```js
{
  id: 'probe',
  chapter: '测试章',
  name: '契约测试',
  subtitle: '测试',
  start: 'lab',
  intro: '测试开局',
  locations: {
    lab: { name: '实验室', clues: 0, shroud: 2, links: [] }
  },
  encounters: [],
  act: [{ label: '测试第一幕', clues: 0 }],
  agenda: [{ doom: 4, label: '测试议程' }],
  boss: { key: 'probeEnemy', loc: 'lab', spawnText: '守卫出现' },
  ritual: { rounds: 0 },
  chaosBag: ['+1', '0', 'skull'],
  tokenRules: { skull: () => 5 },
  canResign: false,
  winText: '...',
  loseText: '...',
  setup: [
    { op: 'spawnEnemy', enemy: 'probeEnemy', locations: ['lab'], tags: ['probe'] },
    { op: 'addClues', at: 'lab', amount: 1 }
  ],
  hooks: {
    enemyDefeated(state, payload) {},
    actAdvanced(state, payload) {},
    end(state, payload) {}
  }
}
```

### setup 操作

| op | 字段 | 说明 |
| --- | --- | --- |
| `spawnEnemy` | `enemy`, `locations`, `entries`, `tags` | `enemy` 可为 `ENEMIES` 的 key 或完整定义；`entries` 支持逐地点指定 |
| `addClues` | `at`, `amount` | 给地点补线索 |
| `setFlag` | `key`, `value` | 写入 `state.flags` |
| `setAct` | `value` | 合并到 `state.act` |
| `setAgenda` | `value` | 合并到 `state.agenda` |
| `log` | `text` | 开局日志 |

### 剧本 UI 元数据

现有界面不再写死三章，以下字段会直接驱动开局页和结算页：

| 字段 | 用途 |
| --- | --- |
| `order` | 章节排序，数字越小越靠前 |
| `next` | 胜利后进入的下一章 id；`null` 表示没有下一章 |
| `xp` | 胜利获得的经验值 |
| `standalone` | 独立支线，不强制要求前序章节 |
| `how` | 开局页“这一章怎么玩”的说明 |
| `startLabel` | 开始按钮文案 |
| `winBig` | 结算页的大标题 |

`js/games/arkham-pilot-pack.js` 是一个独立原创试点包，示例了调查员、卡牌、敌人、遭遇、剧本 setup、剧本 UI 元数据的完整注册流程。

### 剧本钩子

- 剧本级：`sc.hooks.setup`、`sc.hooks.enemyDefeated`、`sc.hooks.actAdvanced`、`sc.hooks.enterLocation`、`sc.hooks.investigate`、`sc.hooks.end`。
- 全局级：`ArkhamEngine.registerHook('gameStart'|'enemyDefeated'|'actAdvanced'|'enterLocation'|'investigate'|'gameEnded', fn)`。
- 剧本钩子也会以 `scenario:<name>` 形式触发全局钩子，便于内容包监听。

钩子参数：

- `setup`: `{ scenario }`
- `enemyDefeated`: `{ enemy, tags }`
- `actAdvanced`: `{ stage }`
- `enterLocation`: `{ from, to, location }`
- `investigate`: `{ location, success }`
- `end` / `gameEnded`: `{ result, text }`

## 混沌袋与标记

- `scenario.chaosBag` 覆盖默认 14 枚混沌袋；否则使用 `CHAOS`。
- `scenario.tokenRules` 可把标记映射为数字或函数：`{ skull: 5, cultist: (state) => -3 }`。
- 未提供 `skull` 规则时，保留原动态规则：首领数 +2 取负。
- `tokenLabels` 用于 UI 文本；`tokenMods` 是全局默认修正。

## 自定义动作

```js
ArkhamEngine.registerAction('probeAction', (state, action, inv) => {
  inv.resources += Number(action.amount) || 1;
  return { ok: true, state: state };
});
```

自定义动作在 `restart` / `mulligan` 之后、内建动作之前执行。处理器自行检查阶段、行动点、目标和日志。

## 事件基础层

官方事件脚本通过 `arkham-official-card-effects.js` 使用以下状态与钩子：

| 状态/API | 用途 |
| --- | --- |
| `state.effects` | 持续效果列表；`addEffect(state,{kind,value,stat,scope,invId,consume})` |
| `state.sealedTokens` | 封印标记区；支持 `useNext` 在下次检定中替代普通揭示 |
| `state.eventAssets` | “事件放置入场”展示区，不占调查员资产槽 |
| `state.setAsideEnemies` | 暂离场敌人；供“直到一轮结束”类效果使用 |
| `state.gameRemoved` | 从游戏中移除的卡牌 |
| `state.tempAssetsRound` | 本轮临时入场的法术/守护支援；`roundEnd` 时离场并混洗回牌库 |
| `state.tempAlliesTurn` | 本回合临时入场的盟友；`turnEnd` 时若仍在场则返回手牌 |
| `state.flags.lastSearchEnemyId` | 最近一次 `searchEncounter` 生成的敌人，供后续按该敌人生命结算 |
| `state.flags.lastEvadedEnemy` | 刚被成功躲避的非精英敌人快照；供“被躲避后”反应事件读取 |
| `state.flags.lastDefeatedEnemy` | 刚被击败敌人的生命、伤害、恐惧与地点快照；供赏金类事件读取 |
| `state.flags.endTurnAfter` | 事件结算后立即结束当前调查员回合 |
| `state.flags.blockAgendaAdvance` | 当前阶段禁止密谋因毁灭阈值推进；下一阶段开始时清除 |
| `inv.actionsUsedTurn` | 本回合已执行行动数；`spendAction` 累加，回合开始/切换时重置 |
| `E.addEffect` / `E.removeEffects` / `E.findEffect` | 持续效果增删查 |
| `E.getEventTargets` | 返回 `enemy / asset / assetHand / location / investigator` 目标选项，供页面弹层选择 |

检定钩子顺序：

1. `testWouldBegin`：可修改 `base / bonus / difficulty / skipToken / tokenOverride / autoSuccess / autoFail`。
2. `tokenWouldReveal`：可替换本次揭示的标记，封印区 `useNext` 在此生效。
3. `testWouldResolve`：可修改 `token / mod / total / success`，用于“视作古神标记”“改为成功”等替代。
4. `testFinished`：清理一次性的下一次检定效果，并结算“使用后弃掉”的封印卡。

其他基础钩子：

- `enemyWouldAttack`：`{enemy,target,damage,horror,cancel,redirectTo}`，用于取消攻击或改为攻击另一名调查员。
- `phaseStarted`：阶段开始，清理 `scope='phase'` 效果。
- `turnEnd`：清理 `scope='turn'` 效果；回收 `state.tempAlliesTurn` 中仍在场的盟友并返回手牌。
- `roundEnd`：清理 `scope='round'` 效果；回收 `state.tempAssetsRound` 中的临时支援并混洗回牌库。
- `assetExhausted`：支援主动效果横置后触发“重整所附支援”等反应。
- `assetEnteredPlay`：支援入场后触发“打出时”效果。

通用事件操作新增：`engageAll`、`disengageAll`、`defeatEngaged`、`readyAsset`、`shuffleDiscard`、`recoverDiscard`、`drawEncounter`、`drawPerEngaged`、`drawByClues`、`damageArea`、`doom`、`removeDoom`、`placeClue`、`moveMany`、`moveSafe`、`resourcesPerClass`、`healTotal`、`healEnemyHorror`、`purgeCurseByBless`、`targetInvestigatorDraw`、`targetInvestigatorHeal`。卡面写明“将本卡牌从游戏中移除”时，事件结算后进入 `state.gameRemoved`，不再进入弃牌堆。

第二批通用操作：`healPerSpellSlot`（按法术槽位治愈）、`clearDoom`（清除毁灭标记）、`teamEachDraw` / `teamEachResources`（同地点双人各抽/各拿）、`recoverDiscardAny`（从弃牌堆取回限等级卡）、`clearThreats`（清空敌人威胁）。`uses` 增加 `refill`（补满）与 `double`（标记翻倍）；`playAsset` 支持 `source:'discard'` 按特性自动取卡。

第三批通用操作：`nextTestBonus`（目标下一次检定加值并消耗）、`weakenEnemy`（非精英敌人本阶段伤害/恐惧 -1 或文本空白，阶段开始恢复）、`pullEnemy`（拉近并交战）、`resourcesFromEnemy`（按敌人伤害与恐惧获得资源）、`swapWithEnemy`（与敌人互换位置）、`enemyToEncounter`（敌人放到遭遇牌库顶/底）、`topDraw` / `targetTopDraw`（牌库顶三选一并混洗其余）、`targetGuidance`（目标额外行动与全技能加值）、`targetPlayAlly`（目标免费/减费打出盟友）。`statSet` 支持把基础值设为固定值；`extraAction` 由 `actionAllowance` 在回合切换时计入行动点。

第四批通用操作：`placeOwnClue`（把调查员线索放到所在地点）、`playTempAsset`（从手牌免费放置法术/守护支援，回合结束回牌库）、`trackEnemy`（最多两格向敌人移动，可选沿途发现线索）、`targetSearchAsset`（目标牌库顶 N 张检索指定特性支援）、`playTempAlly`（从手牌免费放置盟友，回合结束回手牌）、`resourcesFromSearchEnemy`（按最近检索敌人的生命获得资源）、`scrapItem`（移除弃牌堆道具并获得其费用）、`harvestDay`（按本回合已执行行动数获得资源并结束回合）、`discardFactionAsset`（弃掉指定阵营支援后抽牌）、`cluesNearby`（从所在地点与连接地点发现线索）、`exhaustedEnemyCycle`（对每个横置非蜂拥敌人循环结算资源/伤害/线索/抽牌）。`actionsUsedTurn` 随 `spendAction` 累加，`endTurnAfter` 由 `act` 在事件结算后调用 `endPlayerTurn`。

第五批通用操作：`refreshHand`（洗回非弱点手牌并补至上限）、`shuffleEvadedEnemy`（把刚被躲避的非精英敌人混洗回遭遇牌库）、`shuffleEncounter`、`doomOnOwnAsset`、`cluesAtRevealed`、`healByClues`（按线索数定向治愈，目标走调查员弹层）、`bountyResources`（按被击败敌人的印刷生命在所在地点调查员间分配）、`negotiateEnemy`（以敌人剩余生命为难度检定智力，成功后混洗回遭遇）、`exhaustSearchedEnemy`、`drawEnemyStats`、`blockAgenda`。`defeatedEnemy` / `evadedEnemy` / `agendaThreshold` 可作为事件 `requires` 门禁。

第六批通用操作：`moveBodyToEnemy`（自身伤害/恐惧转为对交战敌人伤害）、`enemyAreaChoice`（现场与连接地点非精英自动躲避、精英各受 1 伤害）、`moveBodyToAssets`（伤害/恐惧移到所在地点调查员支援，击败支援抽牌）、`extraActionsNextTurn`（下回合额外行动，`scope:'nextTurn'` 在回合结束就绪并计入 `actionAllowance`）、`setAsideNonElite`（非精英敌人进入 `state.setAsideEnemies`，轮末横置放回）。新增 `engagedNonElite` 事件门禁与 `enemyWouldMove` 钩子；`enemyDefeated` 现在携带未被移除前的附属快照 `attachments`。

第七批迁移：`resolveText` 不再作为任何卡牌的结算入口。`compile(text,id)` 先用 `advancedScript(t,id)` 做文本解析，再用 `textToOps(t)` 生成具体 ops；未命中的 95 张由 `specialCardOps(id,t)` 按卡 id 映射。新增 op：`attackSimple`、`investigateSimple`、`investigateShroudOrder`、`meleeFlurry`、`playItemAttack`、`resolveAssetAction`、`cancelWithResources`、`transformInvestigator`、`discardForSkill`、`returnAllCopies`、`topDrawPick`、`damageOtherEnemy`、`extraTokenChoice`、`flipToken`、`playDiscardCopy`、`moveTowardUnrevealed`、`testTokenManip`、`tradeWindow`、`tradeItem`、`blackMarket`、`preventDrawChoice`、`treatSymbolsZero`、`retryTest`、`ignoreEffect`、`setStatBase`、`blessByHorror`、`balanceRitual`、`distributeEncounter`、`transferResourcesTemp`、`playAssetsDiscount`、`statByHorror`、`endTurn` 等；178 张目标卡涉及的 112 种 op 全部有实现分支。快速事件打出时不扣行动点；只有卡面写明额外费用花费行动才扣。

16 张精确化交互：新增 `playDiscard` 动作与 `playCard(..., source='discard')`，`state.flags.playedFromDiscard` 供事件结算读取；弃牌堆打出的事件结算后洗回牌库，`11092` 额外抽 1。`pendingChoice` 选择器 key 统一为 `ally:<i>`、`owner:<invId>`、`asset:<invId>:<i>`、`add`、`loc:<locationId>`、`doom:<i>`、`enc:<i>`、`give:<invId>`、`done`。新增 op：`bountyAllocation`、`chooseOwnAssetDoom`、`chooseAssetUses`、`searchEncounterChoice`、`chooseHandShuffle`、`chooseExhaustedOptions`、`chooseOtherHand`、`chooseSafeLocation`、`chooseDiscardAlly`、`clearDoomFromCard`。`isEliteEnemy` 同时识别 `elite`、`boss` 与特征/子类型/名称含“精英/elite”；`09093`、`02267` 只清除所选卡牌或附属上的毁灭。

## 当前边界

这不是完整官方规则引擎。多调查员、卡牌投入、牌组校验、手牌上限、资产主动使用/疲惫、猎人移动与多人遭遇已经接入；官方内容接入前仍需补：

1. 官方剧本的 `custom` 目标执行器（当前依赖剧本钩子或自定义动作）。
2. 完整的牌组构筑界面与卡池筛选（引擎已提供 `validateDeck`，UI 尚未开放编辑器）。
3. 战役存档的卡牌/剧本解锁、分项创伤的战役档持久化（引擎已接受 `traumas` 分项）。
4. 资产入场、随机揭示、封印、持续效果、替代行动与多步 `pendingChoice` 已有基础层；仍缺复杂“在检定中打出并改写结果”的通用交互栈，以及极少数卡牌的专属多分支目标。

本合同的测试样例见 `tests/arkham-engine-contract.test.js`、`tests/arkham-multiplayer.test.js` 与 `tests/arkham-pilot-pack.test.js`。

