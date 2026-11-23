# 第 59 轮变更留档（2026-11-24）

## 范围

《诡镇奇谈》P2 事件牌最后 9 张语义复核补完：`03306`、`05280`、`05231`、`07308`、`06023`、`10027`、`11076`、`60282`、`60480`。

## 代码与测试变更

- `js/games/arkham.js`：`resolveAssetUse` 新增 `ignoreCosts`；`playCard` 新增 `eventRemoveSelf`；`endPlayerTurn` 增加献祭窗口闸门与重复调查阶段、阶段收尾、击败结算。
- `js/games/arkham-official-card-effects.js`：9 张卡的逐字面分支、`b16TruthSearch` 等辅助函数、`damageWouldApply` / `horrorWouldApply` / `turnEnd` 钩子，以及 `E.consumeNegate`。
- `tests/arkham-p2-events-batch16.test.js`：断言从 44 条扩展到 67 条，覆盖上述 9 张的真实结算路径。
- `tests/arkham-card-smoke-all.test.js`：条件牌加入 `03306` / `05231` / `60480`，期望改为 428 可打出 / 83 条件拒绝 / 9 弱点。

## 本轮验证结果

- 差异报告：520 张事件 / 520 exact / 0 partial / 0 noOps；153 剧本 / 27 变体。
- P2 批次断言合计：260 条。
- 全卡冒烟：6 条断言通过；428 可打出 / 83 条件拒绝 / 9 弱点。
- 全量测试：163 个测试文件，163 通过，0 失败。
- 页面实测：加载 `file:///D:/MyBoardGame/design/arkham.html`，标题与调查阶段正常渲染，进入第一章后抽牌 / 拿资源 / 结束回合按钮可用，`console_messages()` 全程为空；验收标签页已关闭。

## 后续覆盖（已于第 60 轮关闭）

- `05280`：第 60 轮新增 `H.loseResources` 统一玩家资源损失入口，Carcosa、TCU、TDE-06247、TFA 中 10 处损失已迁移。
- `06023`：`searchAny`、`searchHand` 已接入真相触发。
- `10027`：嵌套选择或检定结束后会自动恢复三项菜单。
- `07308`：新增 1–999 的任意 X 数字输入。

## 文件指纹（SHA256 前 16 位）

- `js/games/arkham.js`：`B753CE4DC97CF39C`，225374 bytes
- `js/games/arkham-official-card-effects.js`：`434E2ED2875C11F7`，464346 bytes
- `tests/arkham-p2-events-batch16.test.js`：`CC0E81077537348F`，18234 bytes
- `tests/arkham-card-smoke-all.test.js`：`BA218F2696B6DC42`，4446 bytes
- `docs/arkham/CARD-FIELD-DIFF.md`：`E2DE1812EE22400C`，124203 bytes

## Git 状态

用户已在页面上实测确认，本轮变更提交为 `723f7f4`（`feat(arkham): complete P2 event card exactness for 520 cards`）。提交范围仅包含主引擎、卡效实现、批次 16 测试、全卡冒烟测试与 5 份文档；大量历史未跟踪文件、卡牌原文 JSON 与素材未纳入本次提交。
