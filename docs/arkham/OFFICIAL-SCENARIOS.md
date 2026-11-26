# 官方剧本清单

生成时间：2026-11-19T19:27:06.047Z

共 20 个 cycle、115 个 pack、74 个含剧本的 pack、153 条 scenario。

## 必须补齐的字段

- 上游有结构化字段、当前页面导入未保留：`shroud`、`clues`、`doom`、`stage`、敌人 `fight/evade/health/damage/horror`。
- 上游没有可直接执行的结构：地点连接、setup 步骤、结局分支、遭遇效果。
- 因此本清单只用于建立接入总账，不代表剧本可玩。

## 当前接入状态

- 核心第一章 `01104`《聚集于此》已手工配置；第二章 `01120`《午夜假面》、第三章 `01142`《地底噬魔》已手工补齐官方主流程，仍标注「引擎版」。三者由 `js/games/arkham-official-core.js` 接入。第一至第三章的遭遇牌库已按官方遭遇组与数量重建（The Gathering / Ghouls / Striking Fear / Chilling Cold / Rats 共 26 张；The Midnight Masks / Chilling Cold / Nightgaunts / Dark Cult / Locked Doors 共 21 张；The Devourer Below / Ancient Evils / Striking Fear / Ghouls / Dark Cult + 随机 Agents 组共 29 张），失败差值伤害/恐惧已接。第二章已接 Downtown/Southside 各二选一、按人数补放侍僧、侍僧/秘社巫师/神秘吟唱。第三章已接官方幕/议程阈值、六片密林随机四片入场、乌默尔多斯庞大与回合结束重整；丽塔具备控制者、跟随移动、3 生命/3 理智承伤与横置/重整。11 个手工剧本的剧本卡图与核心遭遇/支援卡图共 458 张正/背面 PNG 已下载到 `assets/arkham/cards/`；加上 04205《久远腹地》资料卡图后，当前共 486 张。01145 卡面弹层直接显示官方正背面。核心二已按官方地点卡底部连接符号还原逐条有向连接，并按官方 Suggested Location Placement 排成 3×3；核心三密林也已按卡面连接符号还原成对邻接。核心三三个结局已按官方补上创伤结算：R1 每人 2 精神创伤，R2/R3 每人 2 肉体 + 2 精神创伤；R3 额外记录需为每人加入一张疯狂弱点。
- Dunwich 八章已全部由 `js/games/arkham-official-dunwich.js` 手工落地：`02041` 课外活动、`02062` 百赌百胜、`02118` 博物馆之夜、`02159` 疯狂列车（9 节车厢随机链）、`02195` 血色祭坛（六组双版本与密室）、`02236` 无人知晓（子嗣与异形激怒）、`02274` 毁灭之地（八条分岔路与哨兵峰）、`02311` 迷失时空（次元枢纽与犹格·索托斯）。
- 2026-11-20：`docs/arkham/GAP-AUDIT.md` 列出的 11 章缺口已全部实现。`official-gap-audit.json` 为 0 缺卡、0 数值不一致、0 不可达敌人；核心测试 199 通过、Dunwich 测试 228 通过、全量 29 个测试文件 0 失败。02062 已接彼得线/02069、02118 已切 02124 卡面、02294/02295/02329/02330 已进遭遇牌库并接强制、01107/01116/01118/01119 已按卡面还原。
- 2026-11-20：Carcosa 全八章 `03043` 谢幕、`03061` 最后的王者、`03120` 往事回声、`03159` 邪秽誓约、`03200` 真相幻影、`03240` 苍白面具、`03274` 黑星升起、`03316` 卡城幽影已由 `js/games/arkham-official-carcosa.js` 手工落地；Carcosa 测试 187 通过，全量 30 个测试文件 0 失败。
- 2026-11-20：The Forgotten Age 前两章 `04043` 荒野探险、`04054` 埃兹特里的末日已由 `js/games/arkham-official-tfa.js` 手工落地，包含探索牌库/连接符号、通用 TFA 遭遇组、伊塔卡谈判双分支、时间石室/粉笔复仇/遗物线性化、撤退 R1/R3 与瓦卢西亚的预示者生成；TFA 测试 48 通过，当时全量 31 个测试文件 0 失败。两章已在本地页面实测开局、地图、探索与检定弹层。其余 cycle 后续已按官方索引全部接入。
- 2026-11-20：The Forgotten Age 第三章 `04113` 命运之线已手工落地：三套场景牌库同时在场上并支持页面顶部 `遗物 / 亚历山卓 / 伊塔卡` 自由切换；a/b 的展厅线与哈伦线、c/d 的报警/自行线、e/f 的守卫者/女猎手线各自有首幕/二幕/三幕；遗物可附着市政厅、珍品店或敌人，亚历山卓可附着市政厅或狩猎夜魇；24 张幕卡全部登记，审计 missing/mismatch 均为 0；69 张正/背面官方卡图已下载到 `assets/arkham/cards/`。命运之线专项 113 通过，TFA 48 通过，全量 32 个测试文件 0 失败。本地页面已实测开局、三牌库切换、报警/自行选择与检定弹层，验证标签页已关闭。官方六套遭遇组共 33 张已全部接入：命运之线、Pnakotic Brotherhood、午夜假面（仅 5 诡计 + 5 地点）、上锁的门、夜魇、黑暗教派；一片漆黑、阴影笼罩、力量真言、追猎鬼影、错误指示、神秘咏唱、乘着黑暗之翼、上锁之门与夜魇躲避翻倍均已实现。
- 2026-11-20：The Forgotten Age 第四章 `04161` 界限彼端已手工落地：6 个现代地点开局全部入场，调查员在索卡洛/科约阿坎二选一；12 个古代地点按左上角符号与探索牌库逐张配对，放入时覆盖同节点现代地点，旧地点上的标记、附属卡、调查员与敌人视为跟随到新地点，离场时恢复下层；16 张探索牌库含 4 张诡计，不匹配符号的地点暂放一边并洗回；6 个现代地点各有不同探索条件（2 行动、祈祷/探索、意志 3、弃总费用≥5、花 3 资源、受 1 伤或 1 恐）；12 个古代地点入场强制与 4 个古代行动、帕德玛/特诺奇蒂特兰恶蛇/兄弟会之手、按伊塔卡/亚历山卓/默认三条路线组合的 6 套遭遇组、3 幕 / 3 议程、R1 三路径与 R2 被困时间均已接；古代地点每处胜利 +1 经验（共 +2）。专项测试 135 通过 / 0 失败，审计 missing/mismatch 均为 0，全量 33 个测试文件 0 失败。18 张地点与相关幕/议程/遭遇卡图已下载，页面已实测开局逐人选点、现代地点行动、探索覆盖、教堂祈祷与科约阿坎代价弹层；后段仍由专项测试覆盖。
- 2026-11-20：The Forgotten Age 第五章上半 `04205` 久远腹地 Part 1 / Scenario V-A 已手工落地：10 张地点定义（昆扬之口 + 6 张单面丛林 + 3 张遗迹）、11 张探索牌库（6 丛林 + 随机 1 遗迹 + Pitfall / Ants! / Lost in the Wilds / Low on Supplies）、27 张遭遇牌库（Pillars of Judgment / Heart of the Elders / Rainforest / Serpents / Expedition / Poison）、初始支柱按战役“已知路径数”放置、`04209b` 翼蛇在场景 1 推进时生成且不可击败且不显示生命值、场景 2 组队花费每人数线索放置 6 个支柱后进入 R1、议程 1 瞭望员与双筒望远镜、议程 2 全员撤退并必须重玩、锦囊指南针三选一与两段排序、石祭坛/水晶柱/黑暗空穴/偶像大厅/危险峡谷强制、陷阱/蚂蚁/毒孢子、顶生绞杀藤趁乱攻击、蛇怪按支柱补洗、混乱袋石板对中毒者自动失败均已接。地点线索已全部改为按调查员人数。R1 会在战役记录写入“丛林在注视”，括号内列胜利区里带复仇卡的名字，并把蛇怪复仇 2 计入；R1 经验按胜利区 Victory X 结算。专项 86 通过 / 0 失败。
- 2026-11-20：The Forgotten Age 第五章下半 `04205b` 久远腹地 Part 2 / Scenario V-B 已手工落地：`04206b` 昆扬之口深层起点、9 张探索牌库（广阔通道/偶像大厅/黑暗空穴/危险峡谷/水晶柱 + Pitfall / No Turning Back / Deep Dark / Final Mistake）、29 张遭遇牌库（K’n-yan / Heart of the Elders / Agents of Yig / Yig’s Venom / Forgotten Ruins / Deadly Traps / Poison）、两幕两议程（`04213` 3/人、`04214` 全员在 `04227` 且无毁灭；`04211` 7、`04212` 12+1/人）、`04227` 入场选择放毁灭或抽 2 遭遇、成功调查把毁灭翻成线索、`04213` 侦察员粉笔/洗回单面地点、`04228` 无路可退封锁、`04211` 背面预示者按伊格之怒生成并带战役伤害、R1/R2 记录伊格之怒/预示者存活/胜利区经验。专项 59 通过 / 0 失败；全量 35 个测试文件 0 失败。本地页面已实测双人开局、副标题、`04206b` 每名调查员 2 线索、场景 1 阈值 6、有线索时探索被拒。
- 2026-11-21：The Forgotten Age 第六章 `04237` 天机之城已手工落地：11 张访谈室/大厅/图书馆/解构室/普纳库塔斯塔地点按卡面双向连接符号建图，异形身体 `04244` 以 2/2/2/2 与 7/7 替换调查员属性、手牌上限 8；保管者谈判拆为独立剧情支援能力，随机落在任意地点不抢占地点行动；三幕（逃脱/找路/打开穹顶）与三议程、六项地点任务、威胁区弃牌、胜利区与经验结算均已接。专项 121 通过 / 0 失败。
- 2026-11-21：The Forgotten Age 第七章 `04277` 幽嘶深渊已手工落地：10 张单面地点按卡图符号连接、7 张伊格之怒议程按初始怒气选起点、37/40 张遭遇牌库、5 张探索牌库、深度 1–5 推进（成员击败/失线索/敌人入追击区/清场重排）、伊格/深坑守卫/深渊吞噬者、瓦卢西亚之子与三种深度缩放诡计。`04291` 岔路有地图时封锁普通探索，改为地图探索抽 2 个连接地点并弹出二选一。专项 55 通过 / 0 失败。
- 2026-11-21：The Forgotten Age 第八章 `04314` 破碎永世已手工落地：枢纽/口袋/六张破碎地点与三张异界地点、年代遗物失踪或已在手两套开局、火盆点燃与否的手牌差、三幕与两张备用第四幕、伊克塔卡/亚历杭德罗谈判与敌视生成、五条结局、遗物附地计数与 R5 逆转时间。`04343` 探索时结算妖术后把妖术洗回探索牌库、`04332` 在姆每个检定首符号额外揭示均已实现。专项 59 通过 / 0 失败；全量 38 个测试文件 0 失败。页面已实测第八章开局、遗物在口袋、场景 0/4、手牌上限 8。


- 剧本配置改为声明式：卡面事实来自 `js/games/arkham-official-scenario-cards.js`（由 `tools/build-official-scenario-cards.js` 生成），触发器由 `js/games/arkham-scenario-dsl.js` 统一解释，不再逐剧本手写 hooks。
- 核心、Dunwich、Carcosa、TFA、TCU、Dream-Eaters 的手工章节由各自模块接入；其余官方剧本由 `tools/build-official-all-scenarios.js` 从本清单生成 `js/games/arkham-official-all.js`，全部按官方索引的卡面、幕、议程、地点与遭遇 1:1 接入并可进入。
- Dream-Eaters 八章已全部手工化，`tests/arkham-official-tde-coverage.test.js` 锁定 8/8 章的地点/幕/议程计数与章节链。全量 153 条官方剧本 + 27 条官方“版本二/三/四”官方版本分支 = 180 条；`js/games/arkham-official-fidelity.js` 为每条剧本补齐 actAll / agendaAll / officialLocationCards，`tests/arkham-official-180-coverage.test.js` 锁定 153/153 幕、议程、地点三类卡面齐全，`js/games/arkham-official-variants.js` 把 27 条官方版本分支注册为独立入口，`tests/arkham-official-variants.test.js` 锁定 153 + 27 = 180、逐字文本一致与 27/27 开局。
- 1:1 手工化进度、已补引擎机制与每批完成标准见 `docs/arkham/ONE-TO-ONE-ROADMAP.md`。

## 按 cycle 分组

### Core (`core`) — 3 个 scenario

- `01104` 聚集于此 / The Gathering · act 3 · agenda 3 · location 5 · enemy 3 · treachery 0
- `01120` 午夜假面 / The Midnight Masks · act 1 · agenda 2 · location 11 · enemy 1 · treachery 2
- `01142` 地底噬魔 / The Devourer Below · act 3 · agenda 3 · location 8 · enemy 1 · treachery 1

### The Dunwich Legacy (`dwl`) — 8 个 scenario

- `02195` 血色祭坛 / Blood on the Altar · act 2 · agenda 3 · location 14 · enemy 2 · treachery 4
- `02041` 课外活动 / Extracurricular Activity · act 3 · agenda 3 · location 10 · enemy 1 · treachery 0
- `02062` 百赌百胜 / The House Always Wins · act 4 · agenda 3 · location 8 · enemy 1 · treachery 2
- `02311` 迷失时空 / Lost in Time and Space · act 4 · agenda 4 · location 8 · enemy 3 · treachery 3
- `02159` 疯狂列车 / Essex County Express · act 2 · agenda 5 · location 11 · enemy 2 · treachery 3
- `02118` 博物馆之夜 / The Miskatonic Museum · act 4 · agenda 3 · location 12 · enemy 1 · treachery 5
- `02236` 无人知晓 / Undimensioned and Unseen · act 2 · agenda 3 · location 12 · enemy 1 · treachery 4
- `02274` 毁灭之地 / Where Doom Awaits · act 5 · agenda 2 · location 11 · enemy 3 · treachery 3

### The Path to Carcosa (`ptc`) — 8 个 scenario

- `03200` 真相幻影 / A Phantom of Truth · act 4 · agenda 3 · location 13 · enemy 3 · treachery 5
- `03274` 黑星升起 / Black Stars Rise · act 2 · agenda 4 · location 13 · enemy 2 · treachery 2
- `03316` 卡城幽影 / Dim Carcosa · act 5 · agenda 3 · location 13 · enemy 5 · treachery 6
- `03120` 往事回声 / Echoes of the Past · act 3 · agenda 3 · location 13 · enemy 2 · treachery 2
- `03043` 谢幕 / Curtain Call · act 5 · agenda 2 · location 10 · enemy 2 · treachery 0
- `03061` 最后的王者 / The Last King · act 1 · agenda 2 · location 6 · enemy 6 · treachery 2
- `03240` 苍白面具 / The Pallid Mask · act 4 · agenda 2 · location 11 · enemy 3 · treachery 3
- `03159` 邪秽誓约 / The Unspeakable Oath · act 5 · agenda 3 · location 14 · enemy 3 · treachery 4

### The Forgotten Age (`tfa`) — 9 个 scenario

- `04205` 久远腹地 / Heart of the Elders · act 0 · agenda 0 · location 2 · enemy 0 · treachery 2
- `04314` 破碎永世 / Shattered Aeons · act 6 · agenda 3 · location 11 · enemy 4 · treachery 4
- `04344` 时间倒流 / Turn Back Time · act 3 · agenda 0 · location 0 · enemy 0 · treachery 0
- `04161` 界限彼端 / The Boundary Beyond · act 3 · agenda 3 · location 18 · enemy 3 · treachery 2
- `04237` 天机之城 / The City of Archives · act 3 · agenda 3 · location 11 · enemy 3 · treachery 5
- `04277` 幽嘶深渊 / The Depths of Yoth · act 1 · agenda 7 · location 10 · enemy 3 · treachery 4
- `04043` 荒莽密林 / The Untamed Wilds · act 4 · agenda 2 · location 2 · enemy 1 · treachery 0
- `04054` 埃兹特里的覆灭 / The Doom of Eztli · act 3 · agenda 2 · location 7 · enemy 1 · treachery 0
- `04113` 命运之线 / Threads of Fate · act 24 · agenda 3 · location 7 · enemy 3 · treachery 3

### The Circle Undone (`tcu`) — 9 个 scenario

- `05325` 黑色王座 / Before the Black Throne · act 3 · agenda 3 · location 9 · enemy 2 · treachery 4
- `05197` 崇高利益 / For the Greater Good · act 4 · agenda 2 · location 13 · enemy 7 · treachery 4
- `05284` 混沌魔掌 / In the Clutches of Chaos · act 0 · agenda 1 · location 12 · enemy 0 · treachery 3
- `05043` 暮色庄园失踪事件 / Disappearance at the Twilight Estate · act 1 · agenda 1 · location 0 · enemy 0 · treachery 0
- `05050` 巫异时刻 / The Witching Hour · act 4 · agenda 2 · location 8 · enemy 1 · treachery 0
- `05065` 死亡门前 / At Death's Doorstep · act 3 · agenda 2 · location 14 · enemy 1 · treachery 0
- `05120` 隐秘之名 / The Secret Name · act 3 · agenda 4 · location 15 · enemy 2 · treachery 5
- `05238` 聚合幻灭 / Union and Disillusion · act 8 · agenda 2 · location 9 · enemy 6 · treachery 5
- `05161` 恶罪报应 / The Wages of Sin · act 2 · agenda 2 · location 22 · enemy 8 · treachery 5

### The Dream-Eaters (`tde`) — 8 个 scenario

- `06206` 月之暗面 / Dark Side of the Moon · act 4 · agenda 3 · location 10 · enemy 4 · treachery 4
- `06247` 无归之地 / Point of No Return · act 4 · agenda 2 · location 12 · enemy 1 · treachery 4
- `06119` 寻觅卡达斯 / The Search for Kadath · act 5 · agenda 2 · location 17 · enemy 8 · treachery 2
- `06039` 梦境门外 / Beyond the Gates of Sleep · act 4 · agenda 1 · location 12 · enemy 4 · treachery 1
- `06063` 清醒噩梦 / Waking Nightmare · act 3 · agenda 3 · location 8 · enemy 2 · treachery 1
- `06168` 万千骇形 / A Thousand Shapes of Horror · act 2 · agenda 3 · location 15 · enemy 1 · treachery 5
- `06286` 神居之所 / Where the Gods Dwell · act 5 · agenda 3 · location 11 · enemy 8 · treachery 9
- `06333` 编织宇宙 / Weaver of the Cosmos · act 3 · agenda 3 · location 6 · enemy 6 · treachery 3

### The Innsmouth Conspiracy (`tic`) — 8 个 scenario

- `07163` 魔鬼礁石 / Devil Reef · act 1 · agenda 3 · location 14 · enemy 4 · treachery 5
- `07198` 全速恐惧 / Horror in High Gear · act 1 · agenda 3 · location 16 · enemy 4 · treachery 4
- `07123` 深陷危局 / In Too Deep · act 1 · agenda 4 · location 15 · enemy 3 · treachery 3
- `07311` 暗潮之下 / Into the Maelstrom · act 4 · agenda 3 · location 11 · enemy 7 · treachery 3
- `07231` 雾中之光 / A Light in the Fog · act 3 · agenda 4 · location 14 · enemy 3 · treachery 5
- `07274` 达贡巢穴 / The Lair of Dagon · act 3 · agenda 5 · location 9 · enemy 4 · treachery 5
- `07041` 绝望深坑 / The Pit of Despair · act 2 · agenda 3 · location 6 · enemy 1 · treachery 2
- `07056` 艾莲娜·哈珀失踪案 / The Vanishing of Elina Harper · act 2 · agenda 3 · location 13 · enemy 7 · treachery 0

### Edge of the Earth (`eoe`) — 5 个 scenario

- `08501` 亡命冰原 / Ice and Death · act 0 · agenda 0 · location 13 · enemy 1 · treachery 2
- `08549` 致命幻景 / Fatal Mirage · act 3 · agenda 3 · location 19 · enemy 10 · treachery 2
- `08596` 失落之峰 / To the Forbidden Peaks · act 1 · agenda 2 · location 8 · enemy 2 · treachery 4
- `08621` 古老者之城 / City of the Elder Things · act 6 · agenda 2 · location 11 · enemy 3 · treachery 4
- `08648` 疯狂之心 / The Heart of Madness · act 0 · agenda 0 · location 8 · enemy 0 · treachery 2

### The Scarlet Keys (`tsk`) — 10 个 scenario

- `09501` 谜雨 / Riddles and Rain · act 4 · agenda 4 · location 8 · enemy 1 · treachery 0
- `09520` 死亡酷暑 / Dead Heat · act 3 · agenda 2 · location 10 · enemy 6 · treachery 2
- `09545` 血色阴影 / Sanguine Shadows · act 2 · agenda 2 · location 8 · enemy 4 · treachery 3
- `09566` 暗中交易 / Dealings in the Dark · act 2 · agenda 2 · location 12 · enemy 7 · treachery 11
- `09591` 疯星乱舞 / Dancing Mad · act 5 · agenda 3 · location 7 · enemy 2 · treachery 1
- `09609` 如履薄冰 / On Thin Ice · act 4 · agenda 3 · location 9 · enemy 7 · treachery 2
- `09635` 战争疮痍 / Dogs of War · act 3 · agenda 3 · location 11 · enemy 5 · treachery 1
- `09660` 苦痛之影 / Shades of Suffering · act 3 · agenda 3 · location 7 · enemy 8 · treachery 2
- `09681` 不留痕迹 / Without a Trace · act 3 · agenda 3 · location 2 · enemy 2 · treachery 0
- `09694` 钥匙议会 / Congress of the Keys · act 6 · agenda 3 · location 11 · enemy 1 · treachery 0

### The Feast of Hemlock Vale (`fhv`) — 10 个 scenario

- `10501` 岩间密语 / Written in Rock · act 2 · agenda 2 · location 11 · enemy 3 · treachery 2
- `10502` 岩间密语 / Written in Rock · act 2 · agenda 2 · location 11 · enemy 3 · treachery 2
- `10523` 汉洛克庄园 / Hemlock House · act 3 · agenda 4 · location 12 · enemy 1 · treachery 2
- `10549` 寂静荒野 / The Silent Heath · act 2 · agenda 3 · location 6 · enemy 3 · treachery 2
- `10569` 消失的姐妹 / The Lost Sister · act 3 · agenda 2 · location 8 · enemy 5 · treachery 2
- `10588` 深沼之物 / The Thing in the Depths · act 2 · agenda 2 · location 14 · enemy 3 · treachery 2
- `10605` 扭曲空洞 / The Twisted Hollow · act 2 · agenda 2 · location 10 · enemy 2 · treachery 3
- `10626` 最长一夜 / The Longest Night · act 1 · agenda 1 · location 11 · enemy 12 · treachery 2
- `10651` 山谷的命运 / Fate of the Vale · act 6 · agenda 3 · location 5 · enemy 9 · treachery 3
- `10704` 山谷 / The Vale · act 0 · agenda 0 · location 16 · enemy 0 · treachery 0

### The Drowned City (`tdc`) — 10 个 scenario

- `11501` 金盆洗手 / One Last Job · act 5 · agenda 2 · location 3 · enemy 5 · treachery 2
- `11517` 西墙 / The Western Wall · act 2 · agenda 1 · location 11 · enemy 2 · treachery 2
- `11536` 溺亡城区 / The Drowned Quarter · act 1 · agenda 2 · location 10 · enemy 3 · treachery 0
- `11553` 养育场 / The Apiary · act 3 · agenda 2 · location 15 · enemy 4 · treachery 4
- `11587` 大秘库 / The Grand Vault · act 2 · agenda 3 · location 11 · enemy 2 · treachery 4
- `11612` 远古宫廷 / Court of the Ancients · act 3 · agenda 3 · location 12 · enemy 4 · treachery 4
- `11639` 黑曜石峡谷 / Obsidian Canyons · act 5 · agenda 2 · location 15 · enemy 2 · treachery 5
- `11673` 沉睡者之陵 / Sepulchre of the Sleeper · act 0 · agenda 2 · location 6 · enemy 1 · treachery 0
- `11682` 诡镇末日·第Ⅰ部分 / The Doom of Arkham Pt I · act 1 · agenda 1 · location 1 · enemy 1 · treachery 0
- `11688a` 诡镇末日·第Ⅱ部分 / The Doom of Arkham Pt II · act 2 · agenda 2 · location 9 · enemy 7 · treachery 4

### Core (2026) (`core_ch2`) — 3 个 scenario

- `12105` 烈火渐起 / Spreading Flames · act 4 · agenda 3 · location 1 · enemy 1 · treachery 0
- `12133` 迷烟重重 / Smoke and Mirrors · act 1 · agenda 2 · location 0 · enemy 1 · treachery 1
- `12168` 灰烬女王 / Queen of Ash · act 2 · agenda 3 · location 2 · enemy 5 · treachery 1

### Small Campaign Expansions (`small_campaign_expansions`) — 3 个 scenario

- `13001` 血河 / River of Blood · act 2 · agenda 4 · location 16 · enemy 4 · treachery 1
- `13031` 新视野 / New Horizons · act 3 · agenda 4 · location 19 · enemy 7 · treachery 1
- `13068` 血钱 / Blood Money · act 3 · agenda 4 · location 7 · enemy 9 · treachery 1

### Return to... (`return`) — 38 个 scenario

- `51012` 重返课外活动 / Return to Extracurricular Activities · act 0 · agenda 0 · location 1 · enemy 1 · treachery 0
- `51015` 重返百赌百胜 / Return to The House Always Wins · act 0 · agenda 0 · location 2 · enemy 0 · treachery 2
- `51020` 重返博物馆之夜 / Return to The Miskatonic Museum · act 0 · agenda 0 · location 2 · enemy 0 · treachery 2
- `51025` 重返疯狂列车 / Return to The Essex County Express · act 0 · agenda 2 · location 3 · enemy 1 · treachery 0
- `51032` 重返血色祭坛 / Return to Blood on the Altar · act 0 · agenda 0 · location 7 · enemy 1 · treachery 0
- `51041` 重返无人知晓 / Return to Undimensioned and Unseen · act 0 · agenda 0 · location 0 · enemy 4 · treachery 1
- `51047` 重返毁灭之地 / Return to Where Doom Awaits · act 0 · agenda 0 · location 4 · enemy 0 · treachery 0
- `51053` 重返迷失时空 / Return to Lost in Time and Space · act 1 · agenda 1 · location 4 · enemy 1 · treachery 0
- `50011` 重返聚集于此 / Return to The Gathering · act 1 · agenda 0 · location 9 · enemy 2 · treachery 1
- `50025` 重返午夜假面 / Return to The Midnight Masks · act 0 · agenda 1 · location 4 · enemy 1 · treachery 1
- `50032a` 重返地底噬魔 / Return to The Devourer Below · act 0 · agenda 0 · location 4 · enemy 0 · treachery 2
- `52014` 重返谢幕 / Return to Curtain Call · act 3 · agenda 0 · location 2 · enemy 1 · treachery 0
- `52021` 重返最后的王者 / Return to The Last King · act 0 · agenda 1 · location 0 · enemy 2 · treachery 1
- `52028` 重返往事回声 / Return to Echoes of the Past · act 0 · agenda 0 · location 4 · enemy 1 · treachery 0
- `52034` 重返邪秽誓约 / Return to The Unspeakable Oath · act 2 · agenda 0 · location 0 · enemy 1 · treachery 2
- `52040` 重返真相幻影 / Return to A Phantom of Truth · act 0 · agenda 0 · location 6 · enemy 0 · treachery 1
- `52048` 重返苍白面具 / Return to The Pallid Mask · act 0 · agenda 0 · location 4 · enemy 1 · treachery 0
- `52054` 重返黑星升起 / Return to Black Stars Rise · act 0 · agenda 0 · location 2 · enemy 0 · treachery 2
- `52059` 重返卡城幽影 / Return to Dim Carcosa · act 0 · agenda 0 · location 4 · enemy 1 · treachery 0
- `54016` 重返暮色庄园失踪事件 / Return to Disappearance at the Twilight Estate · act 0 · agenda 0 · location 0 · enemy 0 · treachery 0
- `54017` 重返巫异时刻 / Return to The Witching Hour · act 1 · agenda 0 · location 5 · enemy 0 · treachery 0
- `54024` 重返死亡门前 / Return to At Death's Doorstep · act 0 · agenda 0 · location 2 · enemy 2 · treachery 0
- `54029` 重返隐秘之名 / Return to The Secret Name · act 0 · agenda 0 · location 4 · enemy 0 · treachery 0
- `54034` 重返恶罪报应 / Return to The Wages of Sin · act 2 · agenda 0 · location 2 · enemy 2 · treachery 1
- `54042` 重返崇高利益 / Return to For the Greater Good · act 0 · agenda 0 · location 3 · enemy 0 · treachery 0
- `54046` 重返聚合幻灭 / Return to Union and Disillusion · act 1 · agenda 0 · location 0 · enemy 0 · treachery 1
- `54049` 重返混沌魔掌 / Return to In the Clutches of Chaos · act 0 · agenda 0 · location 6 · enemy 0 · treachery 0
- `54056` 重返黑色王座 / Return to Before the Black Throne · act 1 · agenda 0 · location 3 · enemy 0 · treachery 0
- `53016` 重返荒莽密林 / Return to The Untamed Wilds · act 0 · agenda 0 · location 0 · enemy 0 · treachery 0
- `53017` 重返埃兹特里的覆灭 / Return to The Doom of Eztli · act 0 · agenda 0 · location 9 · enemy 1 · treachery 0
- `53028` 重返命运之线 / Return to Threads of Fate · act 8 · agenda 0 · location 2 · enemy 0 · treachery 0
- `53038` 重返界限彼端 / Return to The Boundary Beyond · act 0 · agenda 0 · location 6 · enemy 0 · treachery 0
- `53045` 重返久远腹地，第一部分 / Return to Heart of the Elders, Part 1 · act 1 · agenda 0 · location 0 · enemy 2 · treachery 0
- `53048` 重返久远腹地，第二部分 / Return to Heart of the Elders, Part 2 · act 0 · agenda 0 · location 4 · enemy 0 · treachery 0
- `53053` 重返天机之城 / Return to The City of Archives · act 1 · agenda 0 · location 3 · enemy 1 · treachery 0
- `53059` 重返幽嘶深渊 / Return to The Depths of Yoth · act 0 · agenda 0 · location 0 · enemy 0 · treachery 1
- `53061` 重返破碎永世 / Return to Shattered Aeons · act 0 · agenda 0 · location 3 · enemy 0 · treachery 1
- `53066` 重返时间倒流 / Return to Turn Back Time · act 0 · agenda 0 · location 0 · enemy 0 · treachery 0

### Side Stories (`side_stories`) — 12 个 scenario

- `85001` 吞噬万物 / The Blob That Ate Everything · act 1 · agenda 3 · location 11 · enemy 5 · treachery 10
- `82001` 恐怖狂欢节 / Carnevale of Horrors · act 3 · agenda 3 · location 10 · enemy 9 · treachery 7
- `81001` 狼人诅咒 / Curse of the Rougarou · act 2 · agenda 3 · location 12 · enemy 2 · treachery 4
- `72001` 致命片场 / Film Fatale · act 1 · agenda 2 · location 5 · enemy 5 · treachery 7
- `88001` 时运与愚行 / Fortune and Folly · act 3 · agenda 4 · location 17 · enemy 10 · treachery 16
- `83001` 永恒沉睡 / The Eternal Slumber · act 3 · agenda 3 · location 5 · enemy 3 · treachery 0
- `83016` 夜之乱臣 / The Night's Usurper · act 3 · agenda 2 · location 6 · enemy 3 · treachery 0
- `84001` 艾肖希尔酒店谋杀案 / Murder at the Excelsior Hotel · act 2 · agenda 12 · location 10 · enemy 4 · treachery 6
- `70001` 疯狂迷宫 / The Labyrinths of Lunacy · act 5 · agenda 1 · location 13 · enemy 4 · treachery 5
- `87001` 时间骗局 / Machinations Through Time · act 1 · agenda 2 · location 15 · enemy 7 · treachery 10
- `71001` 仲冬晚会 / The Midwinter Gala · act 2 · agenda 3 · location 8 · enemy 13 · treachery 14
- `86001` 外神之战 / War of the Outer Gods · act 3 · agenda 9 · location 11 · enemy 6 · treachery 6

### Scenario Packs (`scenario_packs_ch2`) — 1 个 scenario

- `73001` 无迹可寻 / Traces to Nowhere · act 6 · agenda 4 · location 12 · enemy 7 · treachery 8

### Parallel (`parallel`) — 8 个 scenario

- `90011` 破釜沉舟 / All or Nothing · act 2 · agenda 1 · location 0 · enemy 2 · treachery 0
- `90020` 血海深仇 / Bad Blood · act 1 · agenda 1 · location 0 · enemy 1 · treachery 0
- `90032` 循规蹈矩 / By the Book · act 1 · agenda 2 · location 1 · enemy 1 · treachery 0
- `90094` 迷魂返场 / Enthralling Encore · act 1 · agenda 1 · location 0 · enemy 1 · treachery 0
- `90054` 安魂镇息 / Laid to Rest · act 1 · agenda 1 · location 0 · enemy 3 · treachery 0
- `90004` 死亡阅读 / Read or Die · act 1 · agenda 1 · location 0 · enemy 1 · treachery 0
- `90065` 往昔遗物 / Relics of the Past · act 2 · agenda 2 · location 3 · enemy 1 · treachery 1
- `90041` 赤潮升涌 / Red Tide Rising · act 1 · agenda 2 · location 0 · enemy 0 · treachery 0







- 2026-11-21：The Circle Undone 前三章 5043 暮色庄园失踪事件、5050 巫异时刻、5065 死亡门前已由 `js/games/arkham-official-tcu.js` 手工落地，卡面/数值由 `js/games/arkham-official-tcu-cards.js` 注册（330 张 TCU 遭遇/剧本卡，中文卡面 + ArkhamDB 数值）。序章含 4 名中立预生成调查员 5046–5049、无牌库固定手牌/资源/起始房间，7 张 Spectral 地点与幽灵看守人，证据 X 按被击败者留在幕上的线索计算；巫异时刻 5 张森林按 2/1/1/1、2/2/1、3/2、5 分配到各调查员面前，首幕团队 2/人、第二幕单人 1/人、第三幕 3 线索放女巫圆环与安妮特，第四幕击败安妮特或清空圆环进入 R1/R2；死亡门前 7 个凡人房间与 7 个 Spectral 房间双面切换、失踪者地点各 6 线索并按证据数移除、议程 1 到 8 毁灭翻入幽灵国度、约瑟夫/看守人/怪物入场、第二幕 4 线索、第三幕全员在入口大厅撤退 R1，议程 2 在第二幕结束进 R3。专项 74 通过 / 0 失败，全量 39 个测试文件 0 失败；三章页面已实测开局、地图、来源卡图按钮与序章证据/不计量毁灭显示，验证标签页已关闭。

- 2026-11-21：The Circle Undone 九章按官方顺序全部手工注册并补齐：`05043` → `05050` → `05065` → `05120` → `05161` → `05197` → `05238` → `05284` → `05325`。`05161` 补齐废弃教堂神话阶段全技能 -1、闹鬼田野幽灵恐惧 +1、祸害生者翻面来源与幽灵迷网共同线索攻击；`05197` 补齐四把钥匙锁门、内森谈判、召唤兽与 R1/R2/R3；`05238` 补齐会所/女巫路线、第三幕四个版本与 R1/R4/R5；`05284` 按官方 22 张遭遇组重建牌库、V1/V2 裂口行动区分与全部地点 `can` 原因；`05325` 按官方 31 张遭遇组重建牌库，并补齐虚空地点网格移动、宇宙门扉任意数量移动、盲目舞者虚空追猎、黑暗与终极混沌逐项选择、阿撒托斯毁灭/攻击与 R1。TCU 专项 **300 通过 / 0 失败**；`05290`–`05305` 卡图已复制入 assets，`05197`–`05346` 的 125 张正面卡图已补齐，卡图清单重建为 **873** 项。页面已验收九章开局、`05284` 裂口移动、`05325` Cosmos 放置/遭遇/门扉禁用态、`05161/05197/05238` 开局；所有验收标签页已关闭。全量 39 个测试文件全部通过。

- 2026-11-21（TCU 收尾 · 05325 长流程）：以 Path Winds=5 页面实测 `05337` 飞入湮灭：进入该地点后执行“花费 1 场景资源，将此地向上移动一格”，地点实际从原格上移并在原位留下虚空格子；余下场景资源继续用于 `05339` 宇宙门扉，实际将黛西·沃从门扉移动到飞入湮灭。`05338` 无尽黑暗的向下移动补入单元测试。另修复页面遭遇弹层会覆盖选择/结局/审问/检定弹层、导致 “面对它” 无法关闭的卡死：存在待选弹层时不再弹出遭遇卡。TCU 专项 **321 通过 / 0 失败**。截图存 `tmp/tcu-05325-flight.png`。

- 2026-11-21（TCU 收尾 · 05197 路线）：`05197` 开局配置新增“局外人渗透 / 会所成员”路线切换，成员路线写入 `tcuLodgeMembers`。页面实测成员路线：大厅石板钥匙、酒窖古神钥匙、休息室颅骨钥匙与奥古斯特、内圣所邪教徒钥匙；四把钥匙耗尽后进入金库，页面正确改为放置 `+ 混乱标记（胜利 1）`，不再重复放钥匙。截图存 `tmp/tcu-05197-inner-key.png`、`tmp/tcu-05197-no-key-token.png`；验证标签页已关闭。

- 2026-11-21（TCU 收尾 · 05161 立即攻击与神话惩罚）：修复 `05178j/l` 谈判后只设置 `attackNow` 却从未结算的缺陷，改为立即执行敌人攻击。页面实测 `05178j` 亡魂谈判后日志“甜言蜜语的亡魂 立刻攻击罗伊·贝克”，罗伊伤害 0→1、恐惧 0→1；将罗伊置于废弃教堂并把阶段切到神话阶段后，面板意志/智力/战力/敏捷由 3/3/4/2 显示为 2/2/3/1。截图存 `tmp/tcu-05161-wosj-attack.png`、`tmp/tcu-05161-chapel-mythos.png`。TCU 专项同步新增 3 条断言，计数 **321 通过 / 0 失败**。

- 2026-11-21（TCU 收尾 · 05161 幽灵迷网页面）：修复受控剧情支援不显示剧本能力按钮的问题：`幽灵之网` 由调查员控制后，页面现在同时显示“幽灵迷网 · 共同花费 1–3 线索攻击灵怪”和“横置”。页面实测第二幕、同地点 `Geist` 敌人、2 点线索时按钮可用；点击后弹出“花费 1 个线索 / 花费 2 个线索”，选择 2 点后行动点 3→2、线索清零，日志“罗伊·贝克用幽灵迷网击中测试亡魂，造成 2 点伤害”，敌人血量 4→2。截图存 `tmp/tcu-05161-web-button.png`、`tmp/tcu-05161-web-hit.png`。

- 2026-11-21（TCU 收尾 · 05197 钥匙转移）：页面实测 `05218` 会所狱卒带石板钥匙入场；击败后钥匙进入罗伊·贝克面板，显示“钥匙 · 石板钥匙 交给黛西·沃”。点击“交给”后罗伊钥匙消失，结束回合切到黛西，黛西面板显示“钥匙 · 石板钥匙 交给罗伊·贝克”。截图存 `tmp/tcu-05197-jailer-key.png`、`tmp/tcu-05197-key-transfer.png`、`tmp/tcu-05197-daisy-key.png`。

- 2026-11-21（TCU 收尾 · 05284 首领 R1）：页面实测安妮特·梅森在绞刑者山丘以“战 5 / 闪 3 / 血 12”入场；注入第二幕后对其战斗，检定成功，首领被击败并弹出“密谋完成”弹层，按钮“R1 · 女巫了结安妮特”；点击后本章结束，场景栏显示“首领已倒下”，行动区切换为本章结束。截图存 `tmp/tcu-05284-act2-boss.png`、`tmp/tcu-05284-r1.png`、`tmp/tcu-05284-r1-done.png`。

- 2026-11-21（TCU 收尾 · 05325 第三幕 UI）：通过 `?debug=1` 的 `window.__arkhamTest` 注入第三幕状态，页面正确显示“场景 3 · 黑色王座 / 首领已倒下”、`05335` 黑色王座卡面（隐蔽 1、线索 4）与手工 R1 弹层“盲目痴愚之神苏醒”，点击“R1 · 阿撒托斯吞没宇宙”后本章结束。该轮只验证第三幕与 R1 的页面渲染；正式“阿撒托斯 10 毁灭触发 R1”的引擎路径由 `05325` 单元测试覆盖。截图存 `tmp/tcu-05325-act3-r1.png`、`tmp/tcu-05325-r1-result.png`。

- 2026-11-21（TCU 收尾）：`05140` 强制调查守卫前移到 `performAction` 统一入口；`05147` 补齐遭遇牌库耗尽分支；`05197` 四把钥匙改为官方动态放置（前厅/地窖/休息室/金库/内圣所，无剩余钥匙时改放 `+/-` 混乱标记）；页面卡面文本增加白名单 HTML 格式化；`05325` 开局配置新增 0–5 Path Winds 场景资源选择，并写入 `tcuPathWinds`。TCU 专项 **321 通过 / 0 失败**，全量 **39/39** 文件 exit 0。页面已实测 Path Winds=5 开局、重开本章仍保留 5 点场景资源、`05340` 虚空之路消耗 1 场景资源并移动、`05339` 宇宙门扉放置、任意数量行动入口，以及实际将 1 名调查员从门扉移动到无尽黑暗；`05197` 局外人谈判开门、大厅邪教徒钥匙、休息室古神钥匙与奥古斯特、金库石板钥匙均已页面确认；验证标签页已关闭。



