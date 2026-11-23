# 诡镇奇谈 1:1 还原待做总表

审计日期：2026-11-22
数据来源：`E.SCENARIOS`、`P.cardEffectAudit`、`officialScript.partial`、现有测试与 `docs/arkham/ENGINE-CONTRACT.md`。
执行状态与已完成项见 `docs/arkham/ONE-TO-ONE-STATUS.md`。

## 结论

- **剧本入口不是全部 1:1**：185 个入口中，当前保真度为 38 个 `auto`、141 个 `manual`、2 个 `engine`、4 个未标；P1 的 123 个通用剧本里已有 86 个手工化，37 个独立/新战役入口仍是通用模板拼装。页面按真实标记显示，不把近似版写成“1:1 手工”。
- **手工剧本目前有 141 个 `manual` 入口**（另有 2 个 `engine`、4 个未标）；其中 39 个是第 61 轮接管的重返入口，章节已继承，114 张地点被动已完成覆盖，8 张静态/宇宙规则已接入取消、治疗、群攻与宇宙网格通道。
- **事件牌已全部精确**：520 张事件都有编译脚本、fallback 为 0，且全部为 `partial:false`；另有 520 张全量冒烟与逐批行为测试。
- **已知手工章节近似**：`03159` 取钥匙已改为四选一检定，`03274` 已改为轮末选择毁灭归属，`06247` 的开局/分组/线索费用已按官方指南修正；`06247` 已改为显式双向 `map`，由 `tests/arkham-tde-06247-map.test.js` 5/0 锁定 12 个地点与全部连接。
- **规则引擎仍有明确缺口**：部分卡牌脚本/章节钩子仍走同步 `H.runTest`、完整牌组构筑 UI、战役解锁持久化、逐卡专属多分支目标。

## P0 修正保真度标记

- [x] `build-official-all-scenarios.js` 不再把所有剧本写死为 `fidelity:'one-to-one'`。
- [x] 页面按“手工 / 引擎版 / 自动生成”真实标记，禁止把通用模板显示为 1:1。
- [x] 回归测试锁定：自动生成剧本不得出现在“1:1 手工”筛选/标签中。
- [x] 为每个手工章节补“官方卡面结构验收”记录：`SCENARIO-FIELD-DIFF.md` 逐条列出幕/议程/地点/敌人/遭遇与官方 ID；机制逐条复核仍归 P1。

## P1 通用生成剧本（123 个，已手工化 85 个）

第 61–62 轮：39 个 Return To 入口已继承基础剧本的章节结构，114 张重返地点全部有卡号规格并通过 13 条覆盖/抽样断言；其中 8 张纯静态或宇宙规则地点已补齐取消、治疗、宇宙地图与群体攻击通道。`04344` 七张真实地点与三幕/无议程/探索牌库/遗物/伊格已完成；`oa_53066` 已替换为重返版 9 地点、7 地点探索牌库与 53071–53080 新增遭遇。

这些剧本已接入官方索引的地图、幕、议程、地点与遭遇；第 61 轮已接管 39 个重返入口。下列仍未勾选的条目机制仍是通用模板，**不能作为 1:1 交付**。


### A Light in the Fog（1）

- [x] `oa_07231` 雾中之光
  - 已手工化：14 个猎鹰岬/沉没岩洞地点；第一幕在灯光室共同花 3 线索点亮灯塔；第二幕深入岩洞并在海德拉祭坛进入地下室；第三幕白/黑/红钥匙、奥赛罗思·马什在拘禁室生成、门房全员撤退；岩洞未移动者轮末受 2 伤害 1 恐惧。专项 12/0。

### All or Nothing（1）

- [ ] `oa_90011` 破釜沉舟

### Bad Blood（1）

- [ ] `oa_90020` 血海深仇

### By the Book（1）

- [ ] `oa_90032` 循规蹈矩

### Carnevale of Horrors（1）

- [x] `oa_82001` 恐怖狂欢节
  - 已手工化：圣马可大教堂开局，9 个威尼斯地点顺时针连通；第一幕逐张揭面具并救出 3 名无辜者；第二幕按揭面顺序奇偶生成面具仆从；全员抵达运河畔后奈达斯奎登场（8 生命）；第三幕把全员移到贡多拉，按每名调查员 4 点划船资源推进胜利。专项 27/0。

### Children of Blood（3）

- [x] `oa_13001` 血河
  - 已手工化：16 个黎明/黄昏双面阿卡姆地点按议程昼夜交替；第一幕在三处巢穴搜寻朱莉娅·斯特恩并进入第二幕；第二幕在她的地点布置三处诱饵将其逼出，或直接击败她；朱莉娅按 6+2/人生命入场。专项 11/0。
- [x] `oa_13031` 新视野
  - 已手工化：19 个日夜仓库/洞穴地点入场；第一幕在储藏室共同花 2/人线索推进；第二幕在隐藏实验室找齐 2 条答案后轮末推进；第三幕密室生成兹布拉莫阿特（单人 11 生命、3 攻击/1 躲避/2 伤害/2 恐惧），击败或全员从工厂车间撤退胜利。专项 16/0。
- [x] `oa_13068` 血钱
  - 已手工化：门厅开局，7 个宅邸地点；第一幕在餐厅花 1/人线索与普莉希拉谈判或击败她；第二幕进入主卧室引出霍华德（4+2/人生命）；第三幕击败霍华德，或全员从门厅撤退。专项 14/0。

### Core Set (2026)（3）

- [x] `oa_12105` 烈火渐起
  - 已手工化：朋友的房间单人开局；宿舍/大学广场第一幕后入场；奥恩/科技馆/天文台第三幕后入场；烈焰仆从按幕生成、移出、再生成；着火了！按地点附属，在调查阶段末造成伤害；烈焰领唱/地狱猎犬/旁人/突变实验体与三张议程背面已接入。专项 28/0。
- [ ] `oa_12133` 迷烟重重
- [x] `oa_12168` 灰烬女王
  - 已手工化：地下水库开局，第一幕放出水闸控制台；俄洛寇斯按幕生成（生命 +5/人、庞大/反击/不可移动）；四条下水道地点与进入/结束回合强制；着火了！、灰烬重生、水闸结局3与五线索结局2均已接入。专项 22/0，页面实测推进到第二幕。

### Curse of the Rougarou（1）

- [x] `oa_81001` 狼人诅咒
  - 已手工化：12 个河口/荒野地点全部入场；第一幕在河口共同花线索找到埃斯普利特；第二幕击败狼人（结局2），或集齐 4/人线索、1 张捕熊陷阱、1/人伤害并交战解除诅咒（结局3）；沼泽短吻鳄在河口 +2 攻击/+2 躲避，沼泽魔蛭生成于任意河口地点；议程翻面移动狼人，第三议程累积毁灭。专项 25/0，页面开局已验证。

### Devil Reef（1）

- [x] `oa_07163` 魔鬼礁石
  - 已手工化：急涡水域开局，14 个礁石/洞穴地点入场；四处岛礁搜寻红/蓝/黄/绿钥匙，三处洞穴按卡面组合取得紫/白/黑钥匙；集齐三钥匙后轮末进入第二幕；全队在急涡水域撤离胜利；议程翻面生成 9 生命魔鬼礁石骇物。专项 16/0。

### Edge of the Earth Campaign Exp…（5）

- [x] `oa_08501` 亡命冰原
  - 已手工化：13 个冰原/山脉/冰川地点；第一幕在未勘之地勘探 3 处；第二幕每轮野外受严寒伤害，营地和遗址可避寒，第 5 轮后伤害升为 2；水晶洞穴完成意志检定获救。专项 13/0。
- [x] `oa_08549` 致命幻景
  - 已手工化：19 个幻景地点；每处共同花 1/人线索并检定意志破除幻景，获得 1 点决心；在记忆囚笼按 3/5/7 点决心逐幕面对内心恶魔；第二、三议程生成记忆阴影。专项 15/0。
- [x] `oa_08596` 失落之峰
  - 已手工化：8 个山脉高度地点；每次移动后线索归零，白色断崖/陡峭斜坡按高度结算；各地点可搜寻探险支援；携带支援抵达山顶并完成敏捷检定登顶。专项 9/0。
- [x] `oa_08621` 古老者之城
  - 已手工化：11 个城市地点；六处地点分别取得 2 枚古老者、2 枚石板、2 枚教徒钥匙；在古老者之庙花费两枚古老者钥匙研究历史、两枚石板钥匙研究修格斯起源；第二幕所有幸存者回到隐秘隧道并清空该地点线索后撤离。专项 17/0。
- [x] `oa_08648` 疯狂之心
  - 已手工化：8 个伊夸遗迹地点；第一幕在四处遗迹采集样本，集齐后进入第二幕并生成疯狂之心的投影；第二幕在拱形走廊共同花费 3/人线索并完成意志 4 检定，封印后胜利。专项 12/0。

### Edge of the Earth Campaign Exp… · 官方版本（4）

- [x] `oa_v_08625` 古老者之城 · 错综复杂之城(版本二)
  - 已补齐变体目标：第一幕需“研究了古老者的历史”与“发现了隐藏的力量”；圣殿新增花 2 枚教徒钥匙的“发现隐藏的力量”行动，并隐藏不需要的修格斯起源行动。专项 16/0。
- [x] `oa_v_08626` 古老者之城 · 错综复杂之城(版本三)
  - 第一幕改为“了解了修格斯的起源”与“发现了隐藏的力量”，只显示石板与教徒两组行动；第二幕沿用隐秘隧道目标。专项 16/0。
- [x] `oa_v_08628` 古老者之城 · 追寻未知(版本二)
  - 第二幕沿用隐秘隧道目标；新增花 2 枚石板钥匙将调查员牌库弱点移入忒咳哩-哩牌库的行动。专项 21/0。
- [x] `oa_v_08629` 古老者之城 · 追寻未知(版本三)
  - 新增“修格斯或精英敌人进入地点时击败该地点所有古老者敌人”的强制，以及花 2 枚古老者钥匙移除混乱袋所有古老者标记的行动。专项 21/0。

### Enthralling Encore（1）

- [ ] `oa_90094` 迷魂返场

### Film Fatale（1）

- [x] `oa_72001` 致命片场
  - 已手工化：中心片场逐件取出三件拍摄道具；第二幕进入宇宙，在中央空地/堡垒/提坦通道重组 3 碎片望远镜，安德烈入场；第三幕返回片场，土星君主 3/2/6、2 伤害/2 恐惧、每有另一个敌人 +1 攻击（最多 +3）并带杂兵，击败君主或碎片归零结算。专项 25/0，页面开局已验证。

### Fortune and Folly（1）

- [x] `oa_88001` 时运与愚行
  - 已手工化：17 个赌场/管制区地点；第一幕从员工通道潜入，第二幕在遗物室取得时运泉源并生成赌场警卫，第三幕带着泉源回到赌场大厅撤离；阿里戈里亚加在第三幕生成。专项 9/0。

### Guardians of the Abyss（2）

- [x] `oa_83001` 永恒沉睡
  - 已手工化：开罗 5 地点 6 线索作为 6 张证据；第二幕转入沙漠入口并花 3 线索；第三幕 5 处沉梦者逐个移给奈斯当伤害，清空奈斯生命获胜；深渊之力随议程增长并提高叫醒难度。专项 23/0，页面开局已验证。
- [x] `oa_83016` 夜之乱臣
  - 已手工化：从惊悚入口逐层探索 4 处幻梦境地点；第二幕全员带线索进入梦境之间并生成伊扎法拉；第三幕消耗/谈判伊扎法拉后推进；深渊之力随议程与第 4/8 毁灭标记增长。专项 16/0，页面开局已验证。

### Horror in High Gear（1）

- [x] `oa_07198` 全速恐惧
  - 已手工化：16 段道路连成猎鹰岬赛道；每次驾驶做敏捷检定前进一段，失败受伤并推高追兵压力；压力 4 生成追击快车（5+1/人生命），压力 8 失败；抵达蜿蜒长路胜利。专项 25/0。

### In Too Deep（1）

- [x] `oa_07123` 深陷危局
  - 已手工化：15 个印斯茅斯地点；4 处路障切断街道，第一幕共同花 1/人+1 线索清除；七把钥匙散落城中；第二幕洪水漫城，完全淹没地点轮末受伤；全员抵达火车站撤离。专项 15/0。

### Into the Maelstrom（1）

- [x] `oa_07311` 暗潮之下
  - 已手工化：11 个伊哈·恩斯雷地点；四处取得蓝/红/黄/绿钥匙，全员在门扉集合后进入第二幕；第二幕达贡与海德拉沉睡入场，清空财富宝库、达贡巢穴、海德拉巢穴线索后胜利，淹没地点轮末受伤。专项 14/0。

### Into the Maelstrom · 官方版本（2）

- [x] `oa_v_07317` 暗潮之下 · 深海之城(版本二)
  - 第二幕目标与基座一致：财富宝库、达贡巢穴、海德拉巢穴均无线索时轮末胜利。专项 16/0。
- [x] `oa_v_07318` 暗潮之下 · 深海之城(版本三)
  - 第二幕改为达贡与海德拉各有至少 4/人伤害时胜利；已新增按变体幕 ID 判定的独立胜利分支。专项 16/0。

### Laid to Rest（1）

- [ ] `oa_90054` 安魂镇息

### Machinations Through Time（1）

- [x] `oa_87001` 时间骗局
  - 已手工化：15 个过去/现在/未来阿卡姆地点；四位科学家分散在三个时代，逐位营救后带回阿卡姆公报；第二议程廷达洛斯猎犬入场。专项 10/0。

### Murder at the Excelsior Hotel（1）

- [x] `oa_84001` 艾肖希尔酒店谋杀案
  - 已手工化：10 个酒店房间/犯罪现场地点；第一幕在五处犯罪现场调查迹象，取得两处后进入第二幕；第二幕在两处迹象上各放 1/人线索，轮末完成推理；阿卡姆警官在第二幕入场。专项 10/0。

### Read or Die（1）

- [ ] `oa_90004` 死亡阅读

### Red Tide Rising（1）

- [ ] `oa_90041` 赤潮升涌

### Relics of the Past（1）

- [x] `oa_90065` 往昔遗物（已手工化：探索牌堆、秘密通道/内部密室/古代石厅、四件古代遗物、坑洞原住民、复仇往昔、共同 4 线索推进与石厅撤退；爆炎补 `arkham-parallel-90065.test.js` 21/0）

### Return to the Circle Undone（9）

- [x] `oa_54016` 重返暮色庄园失踪事件
- [x] `oa_54017` 重返巫异时刻
- [x] `oa_54024` 重返死亡门前
- [x] `oa_54029` 重返隐秘之名
- [x] `oa_54034` 重返恶罪报应
- [x] `oa_54042` 重返崇高利益
- [x] `oa_54046` 重返聚合幻灭
- [x] `oa_54049` 重返混沌魔掌
- [x] `oa_54056` 重返黑色王座

### Return to the Dunwich Legacy（8）

- [x] `oa_51012` 重返课外活动
- [x] `oa_51015` 重返百赌百胜
- [x] `oa_51020` 重返博物馆之夜
- [x] `oa_51025` 重返疯狂列车
- [x] `oa_51032` 重返血色祭坛
- [x] `oa_51041` 重返无人知晓
- [x] `oa_51047` 重返毁灭之地
- [x] `oa_51053` 重返迷失时空

### Return to the Forgotten Age（10）

- [x] `oa_53016` 重返荒莽密林
- [x] `oa_53017` 重返埃兹特里的覆灭
- [x] `oa_53028` 重返命运之线
- [x] `oa_53038` 重返界限彼端
- [x] `oa_53045` 重返久远腹地，第一部分
- [x] `oa_53048` 重返久远腹地，第二部分
- [x] `oa_53053` 重返天机之城
- [x] `oa_53059` 重返幽嘶深渊
- [x] `oa_53061` 重返破碎永世
- [x] `oa_53066` 重返时间倒流（9 张重返地点 53019–53027、7 地点探索牌库、9 条地点能力、53071–53080 新增遭遇；成功探索后遭遇顶牌洗入探索牌库；三幕→伊格→R1 引擎全流程 25/25）

### Return to the Night of the Zea…（3）

- [x] `oa_50011` 重返聚集于此
- [x] `oa_50025` 重返午夜假面
- [x] `oa_50032a` 重返地底噬魔

### Return to the Path to Carcosa（8）

- [x] `oa_52014` 重返谢幕
- [x] `oa_52021` 重返最后的王者
- [x] `oa_52028` 重返往事回声
- [x] `oa_52034` 重返邪秽誓约
- [x] `oa_52040` 重返真相幻影
- [x] `oa_52048` 重返苍白面具
- [x] `oa_52054` 重返黑星升起
- [x] `oa_52059` 重返卡城幽影

### Return to the Path to Carcosa · 官方版本（1）

- [x] `oa_v_52036` 重返邪秽誓约 · 真正可怕的人(版本四)

### Shattered Aeons（1）

- [x] `oa_04344` 时间倒流（三幕、无议程、探索牌库、遗物与伊格 1:1；七张地点卡 1:1）

### The Blob That Ate Everything（1）

- [ ] `oa_85001` 吞噬万物

### The Drowned City Campaign Expa…（10）

- [ ] `oa_11501` 金盆洗手
- [x] `oa_11517` 西墙
  - 已手工化：11 层西墙按深度设置淹没等级，可共同花线索抽水；第一幕全员抵达黑曜石基层，第二幕全员返回西墙；完全淹没且未换气受 5 点直接伤害。专项 13/0，页面开局已验证。
- [x] `oa_11536` 溺亡城区
  - 已手工化：8 处海床用 0/1/2 级淹没，六处抽干后屏障核心翻面；在激活核心花 2/人线索取走屏障节点；全员在核心结束一轮结算两档结局；珊瑚礁/古代珍馆/卫城抽水行动已接入。专项 14/0，页面开局已验证。
- [x] `oa_11553` 养育场
  - 已手工化：15 个养育场地点；第一幕全队在圣堂共同花 2 线索；第二幕谈判异教徒移位或击败，胜利区累计 5 个异教徒即胜利；第二议程在无普通敌人时生成带鳞寄生虫。专项 14/0。
- [ ] `oa_11587` 大秘库
- [x] `oa_11612` 远古宫廷
  - 已手工化：12 个拉莱耶宫廷地点；第一幕西/东前厅共同花 2 线索开启大升降机并送入升降机；第二幕从扭曲窄道全员撤退；第二议程淹没档案馆、生成有翼看守；第三议程升降机移动触发敏捷检定。专项 10/0。
- [x] `oa_11639` 黑曜石峡谷
  - 已手工化：15 个拉莱耶/顶端地点；10 个顶端地点初始不入场，可通过共同 1 线索的智力检定逐处搜寻天空；第一幕全员到中心尖塔，第二幕全员到古代穹顶，第三幕全员撤回拉莱耶街道；第二议程风暴并生成原始恐怖。专项 11/0。
- [ ] `oa_11673` 沉睡者之陵
- [ ] `oa_11682` 诡镇末日·第Ⅰ部分
- [ ] `oa_11688a` 诡镇末日·第Ⅱ部分

### The Drowned City Campaign Expa… · 官方版本（1）

- [ ] `oa_v_11618` 远古宫廷 · 逃离高塔(版本二)

### The Feast of Hemlock Vale Camp…（10）

- [x] `oa_10501` 岩间密语
  - 已手工化：控制站开局，11 个轨道地点入场；第一幕探索至少 3 处轨道地点并全员回控制站；第二幕在控制站推动矿车 4 段抵达出口，碱性轨道生成 4+3/人生命地下野兽；出口抵达即胜利。专项 18/0。
- [x] `oa_10502` 岩间密语
  - 已手工化：与 10501 同一剧本的替代版本，独立入口和地点前缀；控制站、轨道探索、矿车 4 段与地下野兽规则一致。专项 18/0。
- [x] `oa_10523` 汉洛克庄园
  - 已手工化：12 个房间；第一幕在每个沉寂房间共同花 1/人线索封印，累计 7 个后进入第二幕；第二幕逐间拆除，场上没有地点即胜利；庄园活化生成墙外奇物。专项 31/0。
- [ ] `oa_10549` 寂静荒野
- [x] `oa_10569` 消失的姐妹
  - 已手工化：8 个海岸/洞穴地点；第一幕在乱藻海滩找到磨损狗链、在嶙峋海岸发现足迹；两条线索齐全进入第二幕；进入真菌洞穴进入第三幕并生成鳖类混种（5+3/人生命），击败后胜利。专项 10/0。
- [x] `oa_10588` 深沼之物
  - 已手工化：7 组沼地/开阔水域双面地点；沼地每轮堆积渗坑，3 个后翻面成水域并移入调查员；第一幕北岸共同花 3 线索完成勘察；第二幕鳄龟混种 6+2/人生命，可诱导巡逻或在起始沼泽困住。专项 12/0。
- [ ] `oa_10605` 扭曲空洞
- [ ] `oa_10626` 最长一夜
- [ ] `oa_10651` 山谷的命运
- [ ] `oa_10704` 山谷

### The Feast of Hemlock Vale Camp… · 官方版本（3）

- [ ] `oa_v_10658` 山谷的命运 · 山谷的命运(版本二)
- [ ] `oa_v_10659` 山谷的命运 · 山谷的命运(版本三)
- [ ] `oa_v_10660` 山谷的命运 · 山谷的命运(版本四)

### The Innsmouth Conspiracy（2）

- [x] `oa_07041` 绝望深坑
  - 已手工化：五色钥匙散落在洞室，达贡祭坛用蓝钥匙或三把钥匙换绿钥匙；三线索唤醒混生畸物；水位议程逐级淹没洞室；带绿钥匙从封印出口撤退。专项 15/0，页面开局已验证。
- [x] `oa_07056` 艾莲娜·哈珀失踪案
  - 已手工化：13 个印斯茅斯地点；第一幕共同花 3 线索发起指控，轮末进入第二幕；第二幕绑架犯失去冷漠并获得 +1/人生命，击败即营救成功；三名嫌犯各有线索，击败后夺取。专项 16/0。

### The Labyrinths of Lunacy（1）

- [ ] `oa_70001` 疯狂迷宫

### The Lair of Dagon（1）

- [x] `oa_07274` 达贡巢穴
  - 已手工化：9 个一楼/二楼/三楼/洞穴地点；蓝/红/白/黄四色钥匙散落四处，可用任意钥匙清除三处屏障；第一幕在宏伟入口花 3 线索加蓝钥匙解锁，第二幕在深渊门扉花 4 线索加红钥匙解锁；第三幕在达贡巢穴放置 3/人线索破坏仪式；第二议程生成达贡宣教士。专项 13/0。

### The Midwinter Gala（1）

- [ ] `oa_71001` 仲冬晚会

### The Scarlet Keys Campaign Expa…（10）

- [ ] `oa_09501` 谜雨
- [x] `oa_09520` 死亡酷暑
  - 已手工化：10 个马拉喀什正常/废弃地点；第一幕在巴希尔宫花园花 2 线索找到苋；第二幕拉辛·法瑞入场，四轮平民被害后进入第三幕，或击败苋提前推进；第三幕击败苋与拉辛·法瑞后胜利。专项 10/0。
- [ ] `oa_09545` 血色阴影
- [x] `oa_09566` 暗中交易
  - 已手工化：12 个伊斯坦布尔地点与巴扎；教派与调查员抢线索，谁先到 4 线索进入第二幕；调查员在方尖碑花 8 线索解读手稿，或击败持棱镜的教派首领夺回；带护身符回加拉塔码头胜利。专项 17/0。
- [ ] `oa_09591` 疯星乱舞
- [ ] `oa_09609` 如履薄冰
- [ ] `oa_09635` 战争疮痍
- [ ] `oa_09660` 苦痛之影
- [ ] `oa_09681` 不留痕迹
- [x] `oa_09694` 钥匙议会
  - 已手工化：11 个圣堂/巢穴/异界地点；第一幕在议会室共同花 3 线索，第二幕进入悖逆重力之阶，第三幕进入睥睨众生之巅，第四幕生成拟态克星并击败后胜利。专项 9/0。

### The Scarlet Keys Campaign Expa… · 官方版本（6）

- [ ] `oa_v_09597` 疯星乱舞 · 一失足(版本二)
- [ ] `oa_v_09598` 疯星乱舞 · 一失色(版本二)
- [ ] `oa_v_09640` 战争疮痍 · 惊弓之鸟(版本二)
- [ ] `oa_v_09641` 战争疮痍 · 惊弓之鸟(版本三)
- [x] `oa_v_09699` 钥匙议会 · 秘密与谎言(版本二)
  - 第一幕改为神话阶段不抽遭遇、轮末全员同地点即可推进；不再显示版本一的“召集钥匙议会”行动。专项 3/0。
- [ ] `oa_v_09700` 钥匙议会 · 秘密与谎言(版本三)

### Traces to Nowhere（1）

- [ ] `oa_73001` 无迹可寻

### War of the Outer Gods（1）

- [ ] `oa_86001` 外神之战

## P2 事件牌逐卡复核（已完成，520/520 exact）

这些卡已有可执行脚本，不代表效果完全正确；`partial:true` 表示只覆盖了卡面的一部分或依赖通用动作层。需要逐卡对照官方文本、目标、费用、时机与结算顺序。

- [x] `01010` 在逃中（ops:effect）
- [x] `01023` 闪躲（ops:effect）
- [x] `01024` 炸药爆破（ops:damageArea）
  - 已复核：选所在地点或连接地点，对范围内每个敌人与调查员各 3 伤害；专项验证 3 伤害与弃牌。
- [x] `01036` 心胜于物（ops:effect+effect）
  - 已复核：本轮战斗与敏捷基础值改用智力；专项验证两项检定基础值。
- [x] `01043` 隐秘的研究（ops:targetInvestigatorDraw）
  - 已复核：选择所在地点一位调查员抽 3 张；专项验证手牌 +3。
- [x] `01056` 老千手法（ops:flipToken）
  - 已复核：下一个负修正标记翻为正；专项验证 `flipNextNegativeToken`。
- [x] `01065` 守护结界（ops:cancelEncounter）
  - 已复核：取消最近遭遇显现并受 1 点恐惧；专项验证 `cancelLastEncounter` 与恐惧 +1。
- [x] `01068` 记忆抹消（ops:weakenEnemy）— 可选同地点非精英敌人，本阶段文本空白，阶段开始恢复。
- [x] `01080` 运气好！（ops:nextTestBonus）
  - 已复核：下一次检定 +2；专项验证 `testBonus`、`scope=nextTest`。
- [x] `01083` 千钧一发（ops:shuffleEvadedEnemy）
- [x] `01085` 生存意志（ops:effect）
  - 已复核：本回合所有检定不揭示混乱标记；专项验证 `skipToken`、`scope=turn`。
- [x] `02008` 寻找真相（ops:drawByClues）
- [x] `02018` 团队合作（ops:tradeWindow）
- [x] `02022` 捷径（ops:move）
- [x] `02105` 紧急救援（ops:targetInvestigatorHeal）
- [x] `02109` 走私品（ops:uses，同地点任意调查员的弹药/补给翻倍）
- [x] `02111` 过度深入（ops:encounterAll+addVictory）
- [x] `02113` 哎呀！（ops:damageOtherEnemy）
- [x] `02115` 照明弹（ops:searchDeckToHand）
- [x] `02148` 团结一致（ops:teamEachDraw+teamEachResources）
- [x] `02151` “我要走了！”（ops:resign）
  - 已复核：仅当所在地点属于剧本 `resignAt` 时可打出，打出后调查员撤退；专项覆盖可撤退/不可撤退。
- [x] `02225` “如果它会流血……”（ops:healByEnemyHorror）
- [x] `02261` “我见过更糟的……”（ops:cancelCurrent+resources）
- [x] `02266` 杀手锏（ops:extraActionsNow）
- [x] `02267` 月光仪式（ops:clearDoomFromCard）
- [x] `02270` 不期而遇（ops:chooseDiscardAlly）
- [x] `02307` 守护结界（ops:cancelEncounter）
- [x] `03012` 画中世界（ops:playFromUnder）
- [x] `03016` 挖土深埋（ops:addVictory）
  - 已复核：仅所在地点刚击败非精英敌人后可打出；该敌人与卡牌一起进入胜利区；精英/异地敌人被拒绝。
- [x] `03023` 时刻警惕（ops:playAssetsDiscount，资产费用真实扣减）
- [x] `03026` 殚精竭虑（ops:searchDeckToHand）
- [x] `03029` 障眼戏法（ops:playTempAsset）
  - 已复核：仅你的回合并手牌有道具时可打出；多张时由玩家选择，免费临时入场，回合结束仍在场则返回手牌。
- [x] `03033` 解锢灵魂（ops:playAsset）
- [x] `03034` 星界旅行（ops:revealTokens）
- [x] `03106` 英勇救援（ops:rescueAttack）
- [x] `03108` 解剖图表（ops:weakenEnemy）
- [x] `03150` 预先警告（ops:cancelEncounter+placeOwnClue）
- [x] `03155` 战斗或逃跑（ops:statByHorror）
- [x] `03156` 意志考验（ops:cancelEncounter）
- [x] `03154` 吉人天相（ops:cancelCurrent）
- [x] `03158` 施恩求报（ops:returnAsset）
- [x] `03191` 逻辑推理（ops:targetInvestigatorHeal）
- [x] `03197` 重新充能（ops:revealTokens）
- [x] `03238` 不期而遇（ops:chooseDiscardAlly）
- [x] `03263` 追猎行动（ops:searchEncounter）
- [x] `03265` 指导（ops:targetGuidance）
- [x] `03267` 侥幸逃脱（ops:effect）
- [x] `03270` 守护结界（ops:cancelEncounter）
- [x] `03304` “吃枪子吧！”（ops:extraTokenChoice）
- [x] `03306` 遗觉记忆（ops:playDiscardCopy）
- [x] `03307` 殚精竭虑（ops:searchDeckToHand）
- [x] `03310` 死里逃生（ops:disengageAll+clearThreats+heal+heal+chooseSafeLocation）
- [x] `03311` 时间曲折（ops:undoAction）
- [x] `03314` 内讧（ops:effect）
- [x] `04032` 黑暗预言（ops:revealChoice）
- [x] `04033` 临时武器（无显式ops / action / test）
- [x] `04034` 狗屎运（ops:enemyToEncounter）
  - 已复核：仅对非精英敌人躲避失败且差值不超过 2 时可打出；将该敌人移到遭遇牌库顶并移出场。
- [x] `04110` 反击法术（ops:cancelToken）
- [x] `04111` 坚韧不拔（ops:cancelCurrent）
- [x] `04152` 去伪存真（ops:addUses）
- [x] `04199` 危险预感（ops:revealAndSeal）
- [x] `04200` 学无止境（ops:retryTest）
- [x] `04202` 勇斗异劫（ops:testTokenManip）
- [x] `04233` 收获日（ops:harvestDay）
- [x] `04234` 献祭贡品（ops:discardFactionAsset+draw）
- [x] `04266` 鲜血失色（无显式ops / action）
- [x] `04272` 将就一下（ops:clue）
- [x] `04306` 有利位置（ops:locationShroudMinus+moveClue）
- [x] `04312` 临时路障（ops:evadeWithDiscard）
- [x] `04313` 改变命运（ops:discardTreachery）
- [x] `05010` 悬案（ops:placeClueHighestShroud+xpPenalty）
- [x] `05012` 秘社“债务”（ops:removeFromGame）
  - 已复核：打出即从游戏中移除，不在打出时承受创伤；仅游戏结束仍在手牌时承受 1 点精神创伤。
- [x] `05016` “我不会再逃了！”（ops:damage+readyAllEnemies）
- [x] `05018` 神秘乐曲（ops:blockAgenda）
- [x] `05029` 金钱万能（ops:resourceSkillTest）
- [x] `05032` 否决存在（ops:ignoreEffect）
- [x] `05033` 恐怖灵感（ops:cancelOrRepeat）
- [x] `05037` 绝望之举（ops:discardForSkill）
- [x] `05110` 水落石出（ops:resourcesByShroud）
- [x] `05156` 反应灵敏（ops:extraActionsNow）
- [x] `05229` 鸣枪示警（ops:moveEnemiesNearby）
- [x] `05231` 知识就是力量（ops:resolveAssetAction）
- [x] `05237` 幸运或是注定（ops:cancelDoom）
- [x] `05280` 否决存在（ops:ignoreEffect）
- [x] `05281` 勇闯火线（ops:setStatBase）
- [x] `05282` 偷梁换柱（ops:move）
- [x] `05315` “我见过更糟的……”（ops:cancelCurrent+resources）
- [x] `05318` 窥看不思议之事（ops:chooseHandShuffle）
- [x] `05319` “你欠我一次！”（ops:chooseOtherHand）
- [x] `05324` 美满结局（ops:effect）
- [x] `06008` 神秘证据（ops:clue+searchDeckToHand）
- [x] `06023` 骇人真相（ops:resources）
- [x] `06027` 仰望星空（ops:searchBoundCard）
- [x] `06028` 群星正确之时（ops:draw+resources）
- [x] `06034` 意外的发现（ops:investigateDiscardCount）
- [x] `06110` 头班守夜（ops:distributeEncounter）
- [x] `06156` “吃一堑……”（ops:attach）
- [x] `06160` “让上帝分辨去吧……”（ops:addVictory+endTurn）
- [x] `06161` 快速装填（ops:uses）
- [x] `06165` 搜刮补给（ops:recoverDiscardAny）
- [x] `06197` 熟能生巧（ops:searchDeckToHand）
- [x] `06202` 命令真言（ops:searchDeckToHand）
- [x] `06205` 清醒梦（ops:searchDeckToHand）
- [x] `06234` 英勇救援（ops:rescueAttack）
- [x] `06245` 希望微光（ops:returnAllCopies）
- [x] `06284` 背水一战（ops:setResourcesHand5）
- [x] `07008` 晦涩研究（ops:returnUnderCards）
- [x] `07010` 潜于阴影（ops:disengageAll+noEngageNoDamage）
- [x] `07020` 命运之手（ops:cancelAttackBless）
- [x] `07031` 光辉结界（ops:revealTokens）
- [x] `07109` 正义猎杀（ops:pullEnemy+blessByHorror）
- [x] `07154` 真相的呼唤（ops:callOfTruth）
- [x] `07155` 沃科施的凝视（ops:revealTokens+damageByTokens）
- [x] `07160` 蝴蝶效应（ops:testTokenManip）
- [x] `07161` 事不过三（ops:testTokenManip）
- [x] `07162` 操纵命运（ops:fateReveal，诅咒/失败伤敌、祝福/远古治愈）
- [x] `07230` 恢复和谐（ops:purgeCurseByBless）
- [x] `07263` 幽暗之眼（ops:effect）
- [x] `07269` 警戒和平（ops:skipEncounterStep+bagRemove）
- [x] `07301` 圣洁（ops:removeDoom）
- [x] `07308` 均衡仪式（ops:balanceRitual）
- [x] `08021` “到我身后！”（ops:effect）
- [x] `08028` 追猎行动（ops:searchEncounter）
- [x] `08034` 繁星密语（ops:discardTopOngoing）
- [x] `08036` 加入马队（ops:move）
- [x] `08048` 21点（ops:blackjack，逐张揭示与阈值奖励）
- [x] `08049` 反间谍活动（ops:cancelEncounter）
- [x] `08050` 欺骗制度（ops:resourcesPerClass）
- [x] `08051` 不当交易（ops:tradeItem）
- [x] `08055` 黑市（ops:blackMarket）
- [x] `08061` 冥想放空（ops:healPerSpellSlot）
- [x] `08064` 先见（ops:preventDrawChoice）
- [x] `08066` 平行命运（ops:parallelFate）
- [x] `08079` 血债血偿（ops:draw+self）
- [x] `08082` 抵挡（ops:evade）
- [x] `08084` 追踪（ops:trackPrey）
- [x] `08085` 追踪（ops:trackPreyClues）
- [x] `08087` 狙击（ops:treatSymbolsZero）
- [x] `08108` 虚影易位（ops:swapWithEnemy）
- [x] `08110` 虚影易位（ops:swapWithEnemy）
- [x] `08112` “再来一张！”（ops:flipToken）
- [x] `08129` 请求支援（ops:clue+heal+move）
- [x] `09012` 受难真言（ops:resolveAssetAction）
  - 已复核：你的回合且有可结算行动的支援时可打出；放置 1 毁灭后免费结算该支援行动，并把蒙福真言从弃牌堆洗入牌库。
- [x] `09013` 蒙福真言（ops:addStatToTest）
  - 已复核：仅在检定中且你控制带毁灭的支援时可打出；把意志加入本次检定，并把受难真言从弃牌堆洗入牌库。
- [x] `09036` 最坏的打算（ops:targetSearchAsset）
- [x] `09039` 时刻警惕（ops:playAssetsDiscount，资产费用真实扣减）
- [x] `09046` 诡异诊断（ops:placeOwnClue+heal）
- [x] `09047` 震撼发现（ops:topSixClueDraw）
- [x] `09052` 存在之谜（ops:attach）
- [x] `09053` 指导（ops:targetGuidance）
- [x] `09060` 狐朋狗友（ops:searchTopTrait）
- [x] `09061` 敏锐直觉（ops:extraActionsNow）
  - 已复核：仅在本轮密谋/场景推进，或本轮检定成功且超过难度 3 后可打出；立刻获得 1 次行动，每轮限一次。
- [x] `09068` 直捣蜂窝（ops:searchEncounter+clue+resourcesFromSearchEnemy）
- [x] `09069` 逃生通道（ops:evadeAttack）
- [x] `09078` 全身而退（ops:chooseExhaustedOptions）
- [x] `09086` 惊悚皈依（ops:drawSpellSlots+discard）
- [x] `09087` 爆炸结界（ops:damageEmptySpellSlots）
- [x] `09093` 月光仪式（ops:clearDoomFromCard）
- [x] `09095` 解锢灵魂（ops:playAsset）
- [x] `09105` 直击弱点（ops:attackSimple）
- [x] `09106` 整装待发（ops:chooseTwoStats）
- [x] `09107` 猎人还是猎物（ops:enemyOrDisengageChoice）
- [x] `09108` 拨云见日（ops:investigateSimple+clue）
- [x] `09109` 抉择时刻（ops:actionOrLoseActionChoice）
- [x] `09110` 救生索（ops:extraByFailures）
- [x] `09111` 野兽本性（ops:clue）
- [x] `09115` 随心而动（ops:revealDecksThree）
- [x] `09116` 修旧利废（ops:scrapItem）
- [x] `09118` 命运无常（ops:doomChoice）
- [x] `09121` 精益求精（ops:customCheck）
- [x] `09125` 量子悖论（ops:turnEndPenalty）
- [x] `09126` 该付账了（ops:turnEndPenalty）
- [x] `09128` 准备不足（ops:handCondition）
- [x] `10010` 哄骗（ops:attach）
- [x] `10017` 一身是胆（ops:moveBodyToEnemy）
- [x] `10024` 赦免（ops:revealTokens）
- [x] `10026` 举起手来（ops:playItemAttack）
- [x] `10027` 特遣队（ops:investigatorKit）
- [x] `10030` 手眼协调（ops:resolveAssetAction）
- [x] `10037` 旋风连击（ops:meleeFlurry）
- [x] `10038` 奇迹祝愿（ops:playAsset）
- [x] `10045` 诡异疯长（ops:investigateSimple）
- [x] `10047` 冲刺实验（ops:investigateShroudOrder）
- [x] `10070` 诈降（ops:playItemAttack）
- [x] `10072` “我肯定还！”（ops:transferResourcesTemp）
- [x] `10074` 自由表演（ops:clue+move+evade+damage+removeDoom）
- [x] `10078` 告密（ops:cluesNearby）
- [x] `10080` 脏活（ops:searchDeckToHand）
- [x] `10081` 自由表演（ops:clue+move+evade+damage+removeDoom）
- [x] `10086` 深渊腐烂（ops:attach）
- [x] `10087` 琥魄腐烂（ops:attach）
- [x] `10088` 流脓腐烂（ops:attach）
- [x] `10089` 猩红腐烂（ops:attach）
- [x] `10090` 霉绿腐烂（ops:attach）
- [x] `10093` 洪荒赞歌（ops:encounterRevealCurse）
- [x] `10099` 呼唤彼端（ops:uses）
- [x] `10103` 超凡织造（ops:nextTestBonus）
- [x] `10105` 上古封印（ops:playAsset）
- [x] `10112` 围魏救赵（ops:enemyAreaChoice）
- [x] `10113` 破釜沉舟（ops:resolveAssetAction）
- [x] `10115` 阴差阳错（ops:moveBodyToAssets）
- [x] `10129` 静候时机（ops:extraActionsNextTurn）
- [x] `10131` 黎明之星（ops:damage）
- [x] `11015` 超感敏锐（ops:draw+cancelEncounter）
- [x] `11023` 整装以待（ops:playAsset）
- [x] `11041` 宇宙显现（ops:teamDrawAll）
- [x] `11053` “宴会在哪儿？”（ops:searchEncounterChoice）
- [x] `11054` “你见过更糟的……”（ops:cancelWithResources）
- [x] `11063` “你见过更糟的……”（ops:cancelWithResources）
- [x] `11076` 变形（ops:transformInvestigator）
- [x] `11079` 升腾（ops:skipEncounterStep）
- [x] `11086` “接着！”（ops:discardForSkill）
- [x] `11087` 非常手段（ops:discardForSkill）
- [x] `11090` 希望微光（ops:returnAllCopies）
- [x] `11091` 好天气（ops:eventChoice）
- [x] `11092` 临时武器（无显式ops / action / test）
- [x] `11096` 短休（ops:eventChoice）
- [x] `11106` 纯粹觉醒（ops:eventChoice）
- [x] `11114` 昆阳之血（ops:addVictory+nextTestBonus）
- [x] `11116` 励志演讲（ops:targetPlayAlly）
- [x] `11124` 次元旋涡（ops:setAsideNonElite）
- [x] `12006` 死路（ops:searchDeckToHand）
- [x] `12011` “下一招是……”（ops:searchPlayDeckAsset，减2费入场并洗牌）
- [x] `12026` 反手一击（ops:effect）
- [x] `12043` 狂野知识（ops:wildKnowledge）
- [x] `12051` 血腥狂欢（ops:searchEncounterChoice）
- [x] `12052` 变戏法（ops:returnAsset）
- [x] `12066` 宇宙意志（ops:chooseOwnAssetDoom）
- [x] `12082` 苦苦支撑（ops:effect）
- [x] `50002` 炸药爆破（ops:damageArea）
- [x] `50008` 记忆抹消（ops:weakenEnemy）
- [x] `51005` 走私品（ops:chooseAssetUses）
- [x] `51009` 哎呀！（ops:damageOtherEnemy）
- [x] `52002` “吃枪子吧！”（ops:extraTokenChoice）
- [x] `52003` 逻辑推理（ops:clueHorrorHeal）
- [x] `53001` 鲜血失色（无显式ops / action）— 额外费用受 2 伤害，攻击改用意志 +2 且 +2 伤害。
- [x] `53009` 改变命运（ops:discardTreachery）
- [x] `54010` 勇闯火线（ops:eventChoice）
- [x] `60112` 还击（ops:attackSimple）
- [x] `60114` “到这儿来！”（ops:pullEnemy+attack）
- [x] `60118` 团结一致（ops:teamEachResources）
- [x] `60122` 还击（ops:attackSimple）
- [x] `60123` “到这儿来！”（无显式ops / action）
- [x] `60129` 炸药爆破（ops:blastAtLocation）
- [x] `60161` 赏金（ops:bountyAllocation）
- [x] `60164` 身强体健（ops:move+heal）
- [x] `60173` 执勤（ops:effect）
- [x] `60174` 身强体健（ops:move+heal）
- [x] `60217` 秘法祷言（ops:discard）
- [x] `60264` 精神分析（ops:eventChoice）
- [x] `60266` 阴险真相（ops:discard）
- [x] `60274` 催眠（ops:negotiateEnemy）
- [x] `60278` 精神分析（ops:topDraw）
- [x] `60282` 联通宇宙（ops:self）
- [x] `60415` 平行命运（ops:revealTokens）
- [x] `60420` 恐怖灵感（ops:cancelOrRepeat）
- [x] `60423` 催眠术（ops:effect+revealTokens）
- [x] `60429` 重新充能（ops:revealTokens）
- [x] `60463` 巴尔山多的恩宠（ops:self+playAsset）
- [x] `60465` 镜像形态（ops:playTempAsset）
- [x] `60466` 精神魅惑（ops:pullEnemy+resourcesFromEnemy）
- [x] `60472` 鲜血结界（ops:heal）
- [x] `60473` 报应（ops:self+damage）
- [x] `60480` 究极献祭（ops:repeatInvestigation）
- [x] `60512` 生存意志（ops:effect）
- [x] `60515` 咬紧牙关（ops:effect）
- [x] `60524` “看看我发现了什么！”（ops:cluesNearby）
- [x] `60525` 狗屎运（ops:enemyToEncounter，failedEvade 触发）
- [x] `60528` 运气好！（ops:nextTestBonus+targetInvestigatorDraw）
- [x] `60567` 尾随猎物（ops:searchEncounter）
- [x] `89003` 反刍（ops:heal）
- [x] `90009` 在逃中（ops:effect）
- [x] `90079` 寻找真相（ops:draw）
- [x] `90088` 女主角（女英雄）（ops:draw）
- [x] `90089` 女主角（导师）（ops:draw）
- [x] `90090` 女主角（蛇蝎美人）（ops:draw）
- [x] `90091` 女主角（女巫）（ops:draw+removeDoom）
- [x] `90092` 女主角（终幕少女）（ops:draw+heal）
- [x] `98005` 疑云未消（ops:eventChoice）
- [x] `99002` 迷魂之歌（ops:blockAgenda）

### 无显式 ops 清单（已复核为 0 张）

2026-11-22 重新审计：520 张事件全部有非空 ops / action / test，原先“89 张无显式 ops”已不再成立，过时清单已移除。

### 语义复核备注（2026-11-24）

2026-11-24 第 60 轮已关闭四个边缘入口：`05280` 所有玩家资源损失统一走 `H.loseResources`，被否决时改为获得 1 资源；`06023` 的 `searchAny` / `searchHand` 均已接入；`10027` 支援行动打开嵌套选择或检定后会自动恢复菜单；`07308` 提供 1–999 的任意 X 数字输入。

2026-11-24 已完成最后一轮语义复核：`03306` 支持任意调查员弃牌堆洞察事件的复制、付费与双方移出游戏；`05280` 改为挂起拦截，真实忽略伤害/恐惧/弃牌/行动损失并结算相反效果；`05231` 支持控制或揭示手牌的书籍/法术支援，忽略行动、横置与使用费用；`07308` 支持加入/移除 X 祝福与诅咒并按地点卡牌恐惧总量治愈；`06023` 在查找牌库时弃掉自身并提供资源/秘密二选一；`10027` 按任意顺序结算支援行动、移动与发现线索；`11076` 实际替换技能、生命、理智、能力与远古印记；`60282` 按承受恐惧数获得最多 4 个额外线索；`60480` 在调查阶段结束窗口重复阶段，阶段结束时被击败并记录 1 点肉体创伤。


## P3 手工章节已知近似

- [x] `03159` 邪秽誓约：第一幕改为四选一（武力/敏捷/智力检定，失败换项，或强行夺取），并记录 `keysTakenByForce`。
- [x] `03274` 黑星升起：轮末不再同时给两条密谋加毁灭，改为弹出 `bs-doom` 选择，由玩家决定这 1 个毁灭放在 a 还是 c；两条密谋各自 5→6→8 独立推进，测试覆盖两个分支。
- [x] `06247` 无归之地：已按官方 Campaign Guide B 修正开局（辛之墓穴/古革巨人之城/科斯之塔/食尸鬼平原入场）、12 个地点名称与三组地形、食尸鬼平原/潘斯山谷改为“共同花费 3 线索”、科斯之塔与潘斯山谷直接推进幕；地点连接图已改为 `map` 显式双向连接并由 `tests/arkham-tde-06247-map.test.js` 锁定 12 个地点与三组地形连通性，不再按坐标/地形推导；卡面图标逐线人工复核仍列为低优先审美核对。
- [ ] 其余手工章节需按官方卡面重新逐条审计；旧文档中“已修复”的结论不能直接当作 1:1 证明。

## P4 引擎与规则底座

- [ ] 检定中打出并改写结果的通用交互栈：目前缺完整的“在检定中打出/投入/取消/重试”堆栈。
- [x] 牌组构筑界面：页面已有搜索、类型筛选、卡池计数、增减、18–30 张校验与保存；实测罗伊·贝克默认 18 张、可选 827 张。
- [x] 战役持久化：存档已保存经验、已完成章节、本章战役标记、每名调查员的升级；本轮新增 `traumas` 分项创伤，失败时按阵亡/精神崩溃分别累加物理/精神创伤，开局按调查员 ID 还原生命/理智上限（实测物理创伤 2 使罗伊 9→7）。
- [x] 交战限制与敌人攻击取消：`noEngage` 现在经 `investigatorWouldEngage` 钩子真正参与交战判定，本轮结束自动失效；`noEnemyAttack` 对非精英敌人的取消与精英放行已闭环。专项 `arkham-engine-engage-effects.test.js` 7/0。
- [ ] 极少数卡牌的专属多分支目标与多目标同时选择。
- [x] 3–4 人热座：开局面板已提供 1/2/3/4 人选项，四人开局实测四名调查员同时入场、行动者轮换正常。
- [ ] 联机同步：尚未实现跨设备房间与状态广播。
- [ ] 官方规则级边界：复杂替代、嵌套触发、同时结算的完整优先级栈尚未作为通用能力。

## P5 测试与验收

- [x] 520 张事件全部纳入自动冒烟：428 张逐张打出，83 张条件牌单独锁定，9 张弱点单列；0 抛错、0 漏结算。
- [x] 事件牌从 272 张 `partial:true` 收敛到 0 张：520 张全部 `exact`，最后一轮 9 张语义复核已补齐逐字面分支。
- [x] 126 个通用剧本完成结构核对：`SCENARIO-FIELD-DIFF.md` 逐条列出幕/议程/地点/敌人/遭遇数量与 `fidelity`；结构齐全不代表机制 1:1。
- [ ] 38 个仍是 `auto` 的独立/新战役剧本逐章手工化；`04344` 与 `oa_53066` 的章节/地点/遭遇已 1:1，引擎全流程与页面三幕→R1 均已通过，等待用户整局确认后再提交。
- [x] 180 个入口单人/双人开局全覆盖：`arkham-scenario-boot-all.test.js` 180/180 单人、180/180 双人。
- [ ] 手工章节单人与双人各跑完中局强制与结局（开局已覆盖）。
- [x] 建立“官方卡面字段 → 引擎字段”的差异报告：`CARD-FIELD-DIFF.md`（520 张逐卡列出 exact/partial、ops、行动、检定）。

## 差异报告入口

- `docs/arkham/CARD-FIELD-DIFF.md`：520 张事件逐卡差异，当前 520 张 `exact`、0 张 `partial`。
- `docs/arkham/SCENARIO-FIELD-DIFF.md`：153 个基础剧本 + 27 个版本分支的幕/议程/地点/敌人/遭遇结构核对。











































































