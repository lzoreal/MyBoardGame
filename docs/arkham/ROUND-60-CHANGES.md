# 第 60 轮变更留档（2026-11-24）

## 范围

关闭《诡镇奇谈》事件牌最后四个边缘入口：`05280`、`06023`、`10027`、`07308`。

## 实现

- `05280`：`js/games/arkham.js` 新增 `H.loseResources`，统一处理玩家资源损失；被 `否决存在` 拦截时返回 `negated:true` 并改为获得 1 资源。已迁移 11 处场景玩家资源损失：Carcosa 1 处、TCU 7 处、TDE-06247 2 处、TFA 1 处。
- `06023`：`searchAny`、`searchHand` 两条检索路径在检索完成后调用 `b16TruthSearch`。
- `10027`：支援行动打开嵌套选择或检定时写入 `state.b16KitResume`；`choiceResolved` / `testFlowFinished` 后若没有新的 pending 或检定队列，自动恢复三项菜单。
- `07308`：加入模式开放 1–999 的自定义 X；移除模式上限取诅咒、祝福、地点可治愈恐惧三者最小值。页面选择弹层根据 `pendingChoice.data.input` 渲染数字输入框并校验整数范围。
- 引擎选择校验允许带 `input` 元数据的自定义数字选择，同时保留原有按钮选项。

## 测试

- `tests/arkham-p2-events-batch16.test.js`：67 → 78 条断言，新增资源损失拦截、两条检索入口、嵌套 pending 恢复、自定义 X=12。
- `tests/arkham-card-smoke-all.test.js`：6/0；428 可打出 / 83 条件拒绝 / 9 弱点。
- 全量：163/163 测试文件通过，0 失败。
- 差异：520 张事件 / 520 exact / 0 partial。
- 页面：`design/arkham.html` 可正常加载，控制台无报错，基础抽牌交互正常；验收标签页已关闭。

## 页面确认

`07308` 的数字输入框已在页面上实测确认。用户确认后，本轮提交为 `d91d517` + 后续 TCU 补漏提交（`fix(arkham): close four event-card edge cases`）。
