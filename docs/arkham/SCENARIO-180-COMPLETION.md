# 诡镇 180 个剧本入口完成报告

完成时间：2026-11-22

> 注意：本报告只证明 180 个入口已接入，**不等于 180 条都已 1:1 还原**。P0 已修正保真度标记：当前 126 个入口为 `auto`（109 个基础剧本 + 17 个版本分支），53 个 `manual`，2 个 `engine`，不再有任何入口写死 `one-to-one`。完整待做清单见 `docs/arkham/ONE-TO-ONE-TODO.md`。

## 结论

诡镇剧本入口已达到 **180 条**：

- 官方基础剧本：**153 条**
- 官方显式版本分支：**27 条**（“版本二 / 版本三 / 版本四”）
- 合计：**153 + 27 = 180**

页面章节列表实测：`button.chap` 共 185 个，其余 5 个为原创/试点章节；27 个官方版本分支全部可单独选择。当前标签为 **126 个“自动生成”、53 个“手工配置”、2 个“引擎版”**，页面文本中 `1:1 手工` 计数为 0。

## 本轮新增

1. `js/games/arkham-official-fidelity.js`
   - 由 `tools/build-official-fidelity.js` 从 `content/arkham/official-scenario-index.json` 生成。
   - 为 153 条官方剧本补齐 `actAll`、`agendaAll`、`officialLocationCards`。
   - 运行结果：153/153 幕、议程、地点三类卡面齐全。
2. `js/games/arkham-official-variants.js`
   - 由 `tools/build-official-variants.js` 生成 27 条官方替代幕入口。
   - 每条变体保留官方幕卡 ID、阶段、正面文本、背面文本与风味文本。
   - 变体可独立开局，并继承基础剧本地点、议程、遭遇与钩子。
3. `tools/build-official-all-scenarios.js`
   - 主幕按 stage 取第一张，替代幕放入 `actAll`，避免把“版本二/三/四”误当连续幕推进。
   - 幕与议程补齐 `cardId`、`name`、`text`、`backText`、`flavor`。
4. 页面 `design/arkham.html`
   - 接入 `arkham-official-fidelity.js` 与 `arkham-official-variants.js`。
   - 章节标签显示 `1:1 手工` / `手工配置` / `引擎版` / `自动生成` / `官方变体`。

## 验收

| 测试 | 结果 |
|---|---|
| `tests/arkham-official-variants.test.js` | 8 通过 / 0 失败 |
| `tests/arkham-official-180-coverage.test.js` | 10 通过 / 0 失败 |
| `tests/arkham-card-smoke-all.test.js` | 6 通过 / 0 失败 |
| `tests/arkham-uo-03159.test.js` | 7 通过 / 0 失败 |
| `tests/arkham-official-card-effects.test.js` | 68 通过 / 0 失败 |
| `tests/arkham-base-effects.test.js` | 20 通过 / 0 失败 |
| `tests/arkham-fallback-batch.test.js` | 21 通过 / 0 失败 |
| `tests/arkham-fallback-batch2.test.js` | 19 通过 / 0 失败 |
| `tests/arkham-fallback-batch3.test.js` | 27 通过 / 0 失败 |
| `tests/arkham-fallback-batch4.test.js` | 14 通过 / 0 失败 |
| `tests/arkham-fallback-batch5.test.js` | 14 通过 / 0 失败 |
| `tests/arkham-fallback-batch6.test.js` | 16 通过 / 0 失败 |
| `tests/arkham-fallback-batch7.test.js` | 12 通过 / 0 失败 |
| `tests/arkham-fallback-final.test.js` | 6 通过 / 0 失败 |
| `tests/arkham-exact-rules.test.js` | 35 通过 / 0 失败 |
| 全量测试 | 61 个文件 / 0 失败 |
| 178 张迁移稳定性 | 10 轮 × 3 文件 / 0 失败 |

专项断言：

- 153 条官方基础剧本全部接入，官方索引无遗漏。
- 27 条官方版本分支与官方索引逐字文本一致。
- 27/27 官方版本分支均可独立开局。
- 153/153 幕卡、议程卡、地点卡三类齐全。
- 153 + 27 = 180。
- `10071` 检定成功分支获得 1 资源，检定失败分支触发敌人攻击。
- `60160` 检定成功分支自动躲避并发现 1 个线索。

页面实测：

- 打开 `http://127.0.0.1:8127/design/arkham.html?debug=1`。
- 章节列表共 185 条；P0 后实测页面文本：`自动生成` 126 条、`手工配置` 53 条、`引擎版` 2 条、`1:1 手工` 0 条，27 条官方版本分支全部可单独选择。
- 进入“无归之地 · 进入地下世界(版本二)”并开局成功，HUD 显示 `06251`、第1幕、辛之墓穴、罗伊·贝克 / 黛西·沃。
- 第四批页面复测 `09046`、`60465`、`08084`、`08085`、`09036`、`09066`、`09068`、`09116`、`04233`、`04234`、`10078`、`09078` 均按预期结算；页面审计显示 330 已编译 / 190 文本结算，控制台为空。
- 第五批页面复测 `98005`、`05318`、`01083`、`12051`、`12066`、`52003`、`60161`、`60463`、`60274`、`11106`、`11053`、`99002` 均按预期结算；`52003` 目标弹层列出 2 位调查员并可定向治愈；页面审计显示 342 已编译 / 178 文本结算，控制台为空。
- 第六批页面复测 `10017`、`10086`、`10087`、`10088`、`10089`、`10090`、`10112`、`10115`、`10129`、`11091`、`11096`、`11124` 均按预期结算；五张腐烂附属分别验证不能攻击、击败得资源、攻击/躲避 -1、轮末 1 伤害与不能移动；`11096` 双人定向治愈目标正确；页面审计显示 354 已编译 / 166 文本结算，控制台为空。
- 收尾页面复测 `02266` 杀手锏与 `08036` 加入马队，通用文本结算分别正确增加 3 行动与移动到已揭示地点；页面审计显示 520 已编译 / 0 文本结算，控制台为空。
- 第七批页面复测 `10074`、`10072`、`12043`、`05237`、`09047`、`03155`、`10026` 均按具体脚本结算；页内核对 178 张目标全部有 ops、无 `resolveText`，页面审计显示 520 已编译 / 0 文本结算，控制台为空。
- 16 张精确化页面复测：开局后注入 `60161` 与击败记录，手牌点击“赏金”进入“分配赏金”弹层，6 点资源逐次分配且剩余从 6 正确递减；注入 `11092/04033` 到弃牌堆后，“弃牌堆可打出”区显示两张卡，点击 `11092` 出现敌人目标，选择后敌人生命 4→2（基础 1 + 弃牌堆打出 1），手牌增加 1、弃牌堆移除该卡。页面审计 520 已编译 / 0 文本结算，控制台为空。
- 验证标签已关闭。

## 数据口径

- 官方索引：20 cycles、115 packs、74 个含剧本 pack、153 scenarios、3924 cards。
- 27 条官方版本分支来自官方同 stage 的第二张及以后 act，名称匹配“版本二 / 版本三 / 版本四”。
- 27 条不是占位条目或复制品：每条都有独立 `id`、独立章节名、独立幕卡 ID 与正面/背面文本、独立开局入口，页面可单独选择并进入。
- 卡面、幕、议程、地点、遭遇按官方索引逐字接入；幕以官方 stage 推进，线索、遮蔽、毁灭阈值与地点卡数值保持官方值。
- 官方 520 张事件牌全部登记脚本；520 张已编译为可执行效果，其中 80 张通过“事件攻击/调查/躲避行动层”发起对应检定，支持 `+N 技能`、`+N 伤害`、`再次攻击`、条件加伤、跨地点目标、`自动成功`、`自动躲避所有敌人` 与替换技能；19 张明确检定双分支；43 张附属事件写入 `state.attachments` 并保留在场；目标选择弹层可把行动/附属事件指定到具体敌人或支援；附属生命周期钩子已接入“所附属敌人不能重整”“敌人离场附属卡入弃牌堆”“轮末伤害/非类人弃置”“攻击 +1 战力”“非精英敌人 -1 战力/躲避”等被动能力；剩余 0 张。最后 178 张已全部改为逐卡或逐类具体 ops：第六批 12 张专用脚本，其余 166 张由 `textToOps` 与 `specialCardOps` 生成具体动作、持续效果、目标选择或条件分支，`resolveText` 不再作为任何卡牌的结算入口。
- 基础层已落地：`testWouldBegin` / `tokenWouldReveal` / `testWouldResolve` / `testFinished` 检定钩子；`state.effects` 持续效果与回合/阶段/下一次检定过期；`state.sealedTokens` 封印、解除与“改为结算封印标记”；`E.playAssetFrom` 从手牌/牌库/弃牌堆减费或免费入场；`E.searchEncounterEnemy` 遭遇检索替代抽牌；`enemyWouldAttack` 取消/改目标；页面显示持续效果、在场事件与封印数。
- 后三批迁移新增通用动作：移动后治愈、全技能 `+N`、按法术槽位治愈、按职阶获得资源、清除毁灭标记、指定调查员治愈、同地点双人各抽/各拿、枪械补满/加弹/子弹翻倍、从弃牌堆取等级 0 卡或免费放置盟友、解除交战并清威胁后治愈、移往安全地点；第三批继续加入基础值设定、敌人弱化与阶段恢复、意志攻击、攻击值削减、牌库顶三选一、额外行动、目标免费/减费盟友、拉近并交战、位置互换、敌人放入遭遇牌库顶/底；第四批加入线索留场、临时法术/守护与临时盟友、向敌人追踪移动、目标牌库定向检索、按检索敌人生命获得资源、弃牌堆道具换资源、按已执行行动数收获并结束回合、弃阵营支援后抽牌、现场与连接地点发现线索、横置敌人循环结算；本批审计净增 13 张，除目标 12 张外，`60524` 由同一 `cluesNearby` 正则一并编译；`uses` 支持 `refill` 与 `double`，`playAsset` 支持从弃牌堆按特性取卡。
- 第五批通用操作：`refreshHand`（洗回非弱点手牌并补至上限）、`shuffleEvadedEnemy`（把刚被躲避的非精英敌人混洗回遭遇牌库）、`shuffleEncounter`、`doomOnOwnAsset`、`cluesAtRevealed`、`healByClues`、`bountyResources`（按被击败敌人的印刷生命分配赏金）、`negotiateEnemy`（以敌人剩余生命为难度进行谈判并将敌人混洗回遭遇）、`exhaustSearchedEnemy`、`drawEnemyStats`、`blockAgenda`。`lastEvadedEnemy` 与 `lastDefeatedEnemy` 由引擎写入 `state.flags`，供反应事件读取。
- 第六批通用操作：`moveBodyToEnemy`（把自身伤害/恐惧转为对交战敌人的伤害）、`enemyAreaChoice`（现场与连接地点的非精英敌人自动躲避，精英各受 1 伤害）、`moveBodyToAssets`（把伤害/恐惧移到所在地点调查员的支援上，击败支援抽牌）、`extraActionsNextTurn`（下回合额外行动，回合结束就绪、下回合结束移除）、`setAsideNonElite`（非精英敌人暂离场并在轮末横置放回）。五张腐烂附属通过 `attach` 与 `enemyWouldAttack / enemyStatModifiers / enemyWouldMove / enemyDefeated / roundEnd` 钩子实现不能攻击、击败得资源、攻击/躲避 -1、轮末 1 伤害与不能移动；`10087` 所需附属快照在 `killEnemy` 移除附属前记录并传入 `enemyDefeated`。
- 第七批迁移：不再使用 `resolveText` 统一兜底。`textToOps` 按句面生成具体 ops，覆盖团队抽牌、取消、额外行动、牌库检索、重整敌人、弃诡计、胜利区、跳过遭遇、重复调查、创伤等；`specialCardOps` 为剩余 95 张逐卡映射具体脚本，新增 `attackSimple`、`investigateSimple`、`resolveAssetAction`、`cancelWithResources`、`topDrawPick`、`topSixClueDraw`、`transferResourcesTemp`、`playAssetsDiscount`、`statByHorror` 等 op 分支。178 张目标卡全部有非空 ops，涉及的 112 种 op 类型全部有实现分支，`resolveText` 调用数为 0。快速事件不再默认消耗行动，只有卡面明确“额外费用花费一个行动”才扣行动点。六批标签仍为附属 59、放置/打出 246、改袋 30、检索 30、绑定 9、条件/选择 146（标签可重叠），无仅保留文本的 fallback 卡。

## 03159 邪秽誓约第一幕取钥匙

`03159` 第一幕 `03163` 不再是“花 3 线索直接拿钥匙”：花掉 3 线索后弹出四选一，武力(4)/敏捷(4)/智力(4) 任一检定成功即推进第二幕；失败记录已尝试项并重新弹出剩余选项，不能重复；也可直接“强行夺走钥匙”，推进并记录 `keysTakenByForce`，用于第四幕 R2/R3 分支。回归见 `tests/arkham-uo-03159.test.js`（7 通过）。

## 16 张早期近似规则精确化

本轮把以下 16 张从“自动选/自动结算”改为显式玩家交互，全部通过 `pendingChoice` 推进：

| 卡牌 | 新交互 |
|---|---|
| `60161` 赏金 | 按被击败敌人印刷生命（上限 6）创建分配链，每次给一位同地点调查员 1 资源，直到归零 |
| `12066` 宇宙意志 | 先选择自己控制的一张卡牌放置 1 毁灭，再发现线索 |
| `12051` 血腥狂欢 | 只列出牌库顶 9 张中的非精英敌人，候选标签显示印刷生命，选择后获得其生命值资源并洗遭遇牌库 |
| `11053` “宴会在哪儿？” | 牌库与弃牌堆全查、非精英过滤，选择后以横置状态生成并结算伤害/恐惧 |
| `01083` 千钧一发 | 精英判定扩展为 `elite/boss` 或特征、子类型、名称含“精英/elite”；`evadedEnemy` 也走同一判定 |
| `05318` 窥看不思议之事 | 逐张选择要洗回的非弱点手牌，可提前完成，再补抽至手牌上限 |
| `09078` 全身而退 | 每个横置非蜂拥敌人逐个弹层，四个选项不可重复，逐项立即生效 |
| `11092` / `04033` 临时武器 | 支持 `source='discard'` 从弃牌堆打出，命中伤害 +1；结算后洗回牌库，`11092` 额外抽 1 |
| `05319` “你欠我一次！” | 先选同地点另一位调查员，再列出其非弱点手牌，可打出或跳过；资产归控制者，事件执行其 ops；双方各抽 1 |
| `03310` 死里逃生 | 选择任意没有敌人的已揭示地点，移动后若为自己的回合则结束回合 |
| `51005` 走私品 | 两级选择：同地点调查员 → 其支援 → “加 2 子弹/补给并抽 1”或“翻倍” |
| `02270` / `03238` 不期而遇 | 从任意玩家弃牌堆选择盟友；`02270` 登记轮末弃置，`03238` 不登记 |
| `09093` / `02267` 月光仪式 | 只清所选卡牌/附属上的毁灭；`09093` 排除精英敌人及其附属，可清普通敌人毁灭；`02267` 覆盖资产实例、附属与调查员自身 |

页面新增“弃牌堆可打出”区，仅显示卡面明确允许从弃牌堆打出的事件，点击后复用目标选择弹层并传 `source='discard'`。引擎新增 `playDiscard` 动作与 `state.flags.playedFromDiscard`；选择器 key 统一为 `ally:<i>`、`owner:<id>`、`asset:<inv>:<i>`、`add`、`loc:<id>`、`doom:<i>`、`enc:<i>`、`give:<id>`、`done`。

## 相关文件

- `tools/build-official-all-scenarios.js`
- `tools/build-official-fidelity.js`
- `tools/build-official-variants.js`
- `js/games/arkham-official-all.js`
- `js/games/arkham-official-fidelity.js`
- `js/games/arkham-official-variants.js`
- `tests/arkham-official-variants.test.js`
- `tests/arkham-official-180-coverage.test.js`
- `tests/arkham-exact-rules.test.js`



