# TSK 共享遭遇组（arkham-tsk-encounter-sets.js）

The Scarlet Keys 战役复用 5 组遭遇。全量检索后，实际引用这些组的剧本只有 09591 与 09635；之前各写一份近似，本文件把它们收成一个模块。

- 模块：`js/games/arkham-tsk-encounter-sets.js`
- 导出：`window.ArkhamTSKSets`（`sets` / `pool(names)` / `count(names)` / `enemyDefs` / `adapter` / `enemyBonus` / `actionGate`）
- 加载顺序：必须在 `arkham.js` 之后、任何使用它的剧本脚本之前

## 组与卡

| 组 | 张数 | 卡 |
| --- | ---: | --- |
| scarlet_sorcery | 4 | 09729 赤色束缚 ×2、09730 钥匙充能 ×2 |
| spatial_anomaly | 8 | 09741 碎裂空间 ×3、09742 超越苍白 ×3、09743 扭曲现实 ×2 |
| spreading_corruption | 6 | 09744 彼岸之触 ×2、09745 强迫 ×2、09746 扭曲的推理 ×2 |
| cleanup_crew | 6 | 09726a/09726b 同志会打手 ×1/×1、09727a/09727b 同志会刺客 ×1/×1、09728 迅速撤退 ×2 |
| dark_cult | 6 | 01169 祭司 ×3、01170 密会巫师 ×1、01171 神秘诵唱 ×2 |

敌人注册键用 `dw*` 前缀（`dwAcolyte`、`dwWizard`、`dwEnforcerA/B`、`dwAssassinA/B`），不覆盖其它剧本已注册的同卡号敌人。

## 与剧本的边界

模块只做"卡面 + 通用效果"。两件事交给剧本，通过 `window.ArkhamTSKSets.adapter` 注入：

1. `shiftKey(st, key)` — 钥匙翻面（09635 的 `09659a/b` 需要同步稳定/动荡面状态）
2. `nearest(st, from, list)` — 按剧本地图算最近目标
3. `resolveConcealed(st, enemy, inv)` — 把敌人放进阴影

剧本未安装 adapter 时，模块只记录日志，不会静默跳过。敌人加成（赤色束缚 +1 战斗/躲避/伤害/恐惧）由剧本的 `enemyBonus` 转发到 `ArkhamTSKSets.enemyBonus`。

## 当前接入状态

- 09635：已全量接入，三版本遭遇池 30 / 29 / 36，与官方张数一致。
- 09591：已接入 `cleanup_crew`（09726a/b、09727a/b、09728 共 5 条）并删除原有内联近似条目，敌人键改为模块的 `dwEnforcerA/B`、`dwAssassinA/B`；其自身 12 条遭遇保留。09591 的阴影筛选改为按敌人键 `dwAssassin` 判定。
- 09609 / 09660 / 09681 / 09700：经全量检索没有引用这 5 组，无需迁移。

## 保真边界

- `09745 强迫`：回合开始揭示标记已实现；"本回合第一个行动必须是用 2 个行动弃掉本卡"由引擎 `sc.actionGate` 门控真实拦截（09635 / 09591 均已接线）。
- `09746 扭曲的推理`：回合结束意志(3) 弃卡为真实检定；"不能连续两次同类行动"同样由 `sc.actionGate` 拦截，行动类型由引擎在每次成功行动后记录，回合结束/新回合清空。
- `09743 扭曲现实`：结束回合时按官方"选择一张非弱点手牌"打开选择（多张候选才询问，单张自动），选完再继续本回合其余回合结束效果。
- 隐匿敌人按官方 Concealed X 实现（09635 与 09591 一致）：X 张迷你卡里 1 张是真敌人、X-1 张诱饵，全部放在生成地点，顺序洗乱且界面/日志不暴露；揭露到诱饵只弃掉诱饵，揭露到真敌人它才回场交战。官方规则里诱饵本来就是「翻到即移出游戏、无任何效果」，因此这里不存在简化。<RichMediaReference>["https://device.report/m/25e55ba152637e0071ae7035336a5e709fbacadcdd47a3417d4acf850fcf494d.pdf"]</RichMediaReference>
- 官方另一条 Concealed 收尾规则同样已实现：敌人暴露后若阴影中已没有其他敌人，场上其余隐匿迷你卡全部移出游戏（09635 与 09591 的揭露路径都会做这一步，并有断言覆盖）。
- `09601 马赛奥大道`按卡面为「揭露诱饵后的反应：在本地点再揭露一张（每轮一次，集团限一次）」，此前被误做成可点行动；现已改为揭露诱饵时自动触发的被动反应，`dmMaleconRound` 记录本轮的触发，同轮不再连揭。<RichMediaReference>["https://arkhamdb.com/api/public/card/09601.json"]</RichMediaReference>
- `09726` 的强制（揭露其它阴影敌人后攻击）与 `09727` 的强制（敌军阶段结束攻击有迷你卡地点的调查员）已接入，但只在 09635 的阴影实现下验证。
- 09635 的 `turnStart` / `playerTurnEnd` 钩子此前把引擎载荷 `{ inv }` 当成玩家对象，真实对局里 09745 回合开始掷标记、09746 回合结束意志检定其实没跑；现已改为从载荷取 `inv`，并由专项断言覆盖。
