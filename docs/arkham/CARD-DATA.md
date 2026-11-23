# 诡镇奇谈卡牌文本导入

这套工具只负责**卡牌文本与数据**的收集、校验和打包，不自动抓取或复制官方原文。你提供 CSV / JSON 后，工具会检查字段、编号、数值和引擎效果名，再生成可被 `ArkhamEngine.registerContent()` 加载的内容包。

## 官方数据来源

目前可用的社区数据源是 [`Kamalisk/arkhamdb-json-data`](https://github.com/Kamalisk/arkhamdb-json-data)：

- `pack/**/*.json`：英文卡牌结构、费用、属性、字段与英文文本。
- `translations/zh-cn/pack/**/*.json`：简体中文名称、文本、特性、风味文本。
- 两边的卡牌用 `code` 对齐；导入器会把英文结构字段和简中文本合并。

**授权提醒**：这个仓库没有 `LICENSE` 文件，ArkhamDB API 文档也写明卡牌文本版权归 Fantasy Flight Games。适合本地整理/个人测试；如果要提交到公开仓库或部署到公网，先确认你有相应授权，或只保留原创卡牌。

### 克隆数据

```powershell
git clone --filter=blob:none --sparse https://github.com/Kamalisk/arkhamdb-json-data.git ..\arkhamdb-json-data
Set-Location ..\arkhamdb-json-data
git sparse-checkout set pack translations/zh-cn/pack
Set-Location ..\MyBoardGame
```

`--sparse` 只拉 `pack` 和简中翻译，避免下载全部 40MB+ 的其他语言。

### 导入

```powershell
# 核心包，玩家卡（资产 / 事件 / 技能 / 调查员）
node tools\import-arkhamdb-json.js --source ..\arkhamdb-json-data --lang zh-cn --packs core --types asset,event,skill,investigator --out content\arkham\official-core.json

# 全部 pack，只导入可直接进引擎的资产 / 事件
node tools\import-arkhamdb-json.js --source ..\arkhamdb-json-data --lang zh-cn --types asset,event --out content\arkham\official-playable.json
```

参数：

| 参数 | 说明 |
| --- | --- |
| `--source` | `arkhamdb-json-data` 本地目录，必填 |
| `--lang` | `zh-cn`（默认）或 `en`；缺翻译时自动回退英文 |
| `--packs` | 逗号分隔的包代码，如 `core,dwl`；不填表示全部 |
| `--types` | 逗号分隔的类型；默认 `asset,event,skill,investigator`，`all` 表示全部（含遭遇牌、地点、议程、场景等） |
| `--translations` | 二次翻译覆盖文件；默认 `content/arkham/translations.zh-cn.json`，不存在则跳过 |
| `--out` | 输出 JSON，默认 `content/arkham/official-cards.json` |

`type` 支持 `asset`、`event`、`skill`、`treachery`、`enemy`、`investigator`、`location`、`enemy_location`、`story`、`act`、`agenda`、`scenario`、`key`。引擎目前只直接执行 `asset` / `event`，其余类型只保存文本字段。

官方数据里的特殊费用会转成 `costText`：

| 源数据 | 输出 |
| --- | --- |
| `cost: -2` | `costText: "X"` |
| `cost: -3` | `costText: "*"` |
| `cost: -4` | `costText: "?"` |
| `cost: null` | `costText: "-"` |

当前全量导入结果（`zh-cn`，2026-11-19 数据）：

- `content/arkham/official-cards.json`：资产/事件/技能/调查员 1,970 条（资产 1,187 / 事件 520 / 技能 157 / 调查员 106），约 1.4 MB；其中也包含剧本里的资产，不全是玩家牌池卡。
- `content/arkham/official-cards-all.json`：全部类型 5,929 条（含 1,314 地点、773 遭遇、720 敌人、388 行动、340 议程等），约 4.8 MB。
- 源数据里有 187 条没有 `name` 或 `code` 的记录会被跳过，属于剧本/包装元数据，不是卡牌。
- 两个输出均已被 `.gitignore` 忽略，只留在本地；未获授权前不要提交或部署。
- 简中翻译按 `code` 对齐，缺失时回退英文。叠加二次翻译后：资产/事件/技能/调查员 1,970 条已全部有中文名、规则文本、特性与副标题；仅 2 条非语言文本保留原样（`70039` 的字母密码、`09693` 的省略号）。7 条本身没有规则文本。全类型 5,929 条中剩余 322 条剧本/遭遇卡已全部人工补译，包含名称、副标题、特性、规则文本、风味文本与背面文本。
- 部分旧卡的中文为繁体，已用 `tools/normalize-zh.py` 统一转成简体：资产/事件/技能/调查员 77 条、全类型 560 条。

### 二次翻译

`content/arkham/translations.zh-cn.json` 存放上游缺失、由本项目补译的卡牌文本，按 `code` 覆盖 `name` / `text` / `subname` / `flavor` / `backText` / `backFlavor`，并可用顶层 `traits` 映射把英文特性转成中文。导入器默认自动加载；也可以用 `--translations` 指向别的文件。

```powershell
# 重新导入并叠加二次翻译
node tools\import-arkhamdb-json.js --source ..\arkhamdb-json-data --lang zh-cn --types asset,event,skill,investigator --out content\arkham\official-cards.json

# 把繁体统一成简体（需先安装 opencc-python-reimplemented）
python -m pip install opencc-python-reimplemented
python tools\normalize-zh.py content\arkham\official-cards.json content\arkham\official-cards-all.json
```

当前二次翻译覆盖 381 条：59 条玩家卡，加 322 条剧本/遭遇卡（场景、行动、密谋、地点、敌人、阴谋、故事）。这 322 条由本项目逐条人工翻译，未调用外部翻译服务或本地翻译模型；术语与既有简中卡牌保持一致，`[[特性]]`、`[action]` 等标记与 `<b>` / `<i>` 标签保留原格式。

输出结构就是 `{ "cards": [...] }`，可以直接交给 `validateDeck` / `registerContent` 或后续卡牌库页面读取。导入器只做字段映射，不会自动注册效果；未注册的 `effect` / `actionEffect` 仍只会显示文本。

### 可玩包

如果要从官方数据生成可玩卡牌，先筛成资产/事件，再用校验器生成内容包：

```powershell
node tools\import-arkhamdb-json.js --source ..\arkhamdb-json-data --lang zh-cn --types asset,event --out content\arkham\official-playable.json
node tools\arkham-validate-cards.js content\arkham\official-playable.json --emit js\games\arkham-official-cards.js --strict
```

`--strict` 会把“特殊费用、覆盖内建卡”等警告当失败；正式接入前建议这样跑。官方卡牌文本、费用、槽位、属性与检定修正已全部接入牌池，结构化字段由校验器逐张核对。

## 文件

| 文件 | 用途 |
| --- | --- |
| `content/arkham/cards.template.csv` | CSV 模板；`#` 开头是注释，示例不会导入 |
| `content/arkham/cards.schema.json` | JSON 结构说明，可给编辑器做补全/校验 |
| `tools/arkham-card-data.js` | 解析、归一化、校验、打包 |
| `tools/arkham-validate-cards.js` | 命令行校验/打包入口 |
| `tools/import-arkhamdb-json.js` | 合并 ArkhamDB 英文结构与 `zh-cn` 简中文本，生成 `{cards}` |
| `js/games/arkham-official-cards.js` | 页面牌池内容包，1,970 条玩家卡；由 `official-cards.json` 生成，`arkham.html` 自动加载 |

## 快速开始

```powershell
# 1. 复制模板，填入卡牌
Copy-Item content\arkham\cards.template.csv content\arkham\cards.csv

# 2. 校验（模板本身没有数据，需要 --allow-empty）
node tools\arkham-validate-cards.js content\arkham\cards.csv --allow-empty

# 3. 校验并生成内容包
node tools\arkham-validate-cards.js content\arkham\cards.csv --emit js\games\arkham-official-cards.js
```

生成的文件是一个 IIFE，加载顺序放在 `arkham.js` 之后：

```html
<script src="../js/games/arkham.js"></script>
<script src="../js/games/arkham-official-cards.js"></script>
```

`design/arkham.html` 现在会自动加载这个内容包。开局页的「牌组 · 官方牌池」可以为当前调查员构筑 18–30 张牌组：按阵营筛选（本阵营 + 中立）、等级 0–5、同名上限按卡牌 `deckLimit`，并保存到 `localStorage` 的 `arkham:decks`。未保存自定义牌组时继续使用调查员原始牌组。

已注册的效果、资产属性加值、费用、技能图标和资产承伤可以直接生效；其余官方卡牌目前只显示文本，不会自动执行完整卡牌效果。需要完整可玩时，仍要按 `ENGINE-CONTRACT.md` 补 `registerCardEffect` / `registerAssetEffect`。

`js/games/arkham-official-cards.js` 内含官方文本。未确认再分发授权前，只把它用于本地页面；若不上传该文件，页面会回退到原创牌组，牌池功能仍可用但只有内置卡。

## CSV 字段

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `id` | 是 | 稳定唯一标识，小写字母/数字/点/下划线/连字符；重复会报错 |
| `name` | 是 | 卡面名称 |
| `type` | 是 | `asset` / `event` / `skill` / `treachery` / `enemy` / `investigator` / `location` / `story`；当前引擎直接支持前两种 |
| `faction` | 否 | 阵营 |
| `traits` | 否 | 特性，多个用英文逗号分隔 |
| `slot` | 否 | 资产槽位 |
| `text` | 否 | 卡面规则文本；建议保留原文标点与换行，用双引号包裹 |
| `cost` | asset/event 必填 | 打出费用，非负整数 |
| `level` | 否 | 升级等级 0–5 |
| `xp` | 否 | 升级经验 |
| `will` / `intellect` / `combat` / `agility` | 否 | 资产提供的属性加值 |
| `damage` | 否 | 战斗额外伤害 |
| `healthSoak` / `sanitySoak` | 否 | 资产可承受的伤害/恐惧 |
| `effect` | 事件牌建议填 | 对应 `registerCardEffect` 的效果名 |
| `actionEffect` | 资产主动效果填 | 对应 `registerAssetEffect` 的效果名 |
| `actionCost` | 否 | 主动使用消耗行动点，默认 0 |
| `exhaust` | 否 | `true` / `false`；默认使用后疲惫 |
| `uses` | 否 | 可用次数，正整数；不填表示不限 |
| `iconWill` / `iconIntellect` / `iconCombat` / `iconAgility` | 否 | 投入检定时提供的图标数，非负整数 |
| `unique` | 否 | `true` / `false`，是否唯一卡 |

JSON 格式可以直接使用 `content/arkham/cards.schema.json` 的结构：

```json
{
  "cards": [
    {
      "id": "official.example",
      "name": "示例卡",
      "type": "asset",
      "cost": 2,
      "icons": { "int": 1 },
      "actionEffect": "example_effect",
      "actionCost": 1,
      "exhaust": true,
      "text": "卡面文本"
    }
  ]
}
```

JSON 也接受直接数组；`icons` 可以用对象，CSV 用四个 `icon*` 列。

## 校验规则

- 缺 `id` / `name` / `type`、`id` 格式错误或重复、未知字段 → 错误。
- `cost` 缺失（asset/event）、负数或非整数 → 错误。
- `uses`、`level`、`xp`、承伤与图标数越界 → 错误。
- `type` 非 `asset/event` → 警告：当前引擎只直接支持这两类，其他类型只保存文本。
- 事件牌没有 `effect`、效果名未注册、资产效果名未注册 → 警告。
- `id` 与引擎现有卡牌重复 → 警告：注册后会覆盖同名卡。
- `--strict` 把警告也视为失败，适合正式内容入库前使用；`--json` 输出机器可读结果。

## 边界

- 工具不会生成调查员牌组、敌人、地点或剧本；这些仍按 `docs/arkham/ENGINE-CONTRACT.md` 的 `registerContent` 结构单独维护。
- 未注册的 `effect` / `actionEffect` 不会让游戏崩溃，但卡牌只会显示文本，不会产生规则效果。
- 官方剧本卡图由 `tools/download-official-card-images.js` 单独下载到 `assets/arkham/cards/`：手工化剧本事实包中的卡牌（正反面）、`01117`、核心遭遇组 `01135`–`01136`、`01159`–`01174`、`01175`–`01182`，以及 04161 的 18 张地点、6 张幕/议程正反面与 04086–04102 相关遭遇/敌人，最终 486 张 PNG（其中 28 张为 04205《久远腹地》相关资料卡图；Part 1 / V-A 与 Part 2 / V-B 均已接入），并生成 `manifest.js` 给页面判断卡图是否存在。玩家牌插画不在本工具范围内。


