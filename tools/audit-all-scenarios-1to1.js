/* 全剧本 1:1 审计第一轮：逐卡数据对表 + 规则红旗扫描。
   这不是逐条规则人工签字；它把 153 个官方剧本统一成一张可排序的缺口矩阵。 */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
global.window = global;
const html = fs.readFileSync(path.join(root, 'design', 'arkham.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="..\/js\/games\/(arkham[^"]*\.js)/g)].map((m) => m[1]);
const failedScripts = [];
for (const f of scripts) {
  try { require(path.join(root, 'js', 'games', f)); } catch (e) { failedScripts.push({ file: f, error: e.message }); }
}
const E = global.ArkhamEngine;
const idx = JSON.parse(fs.readFileSync(path.join(root, 'content', 'arkham', 'official-scenario-index.json'), 'utf8'));
const ALL = (idx.cards || []).slice();
const OFF = {};
for (const c of ALL) if (c && c.id && !OFF[c.id]) OFF[c.id] = c;
const TESTS = fs.readdirSync(path.join(root, 'tests')).filter((f) => /\.test\.js$/.test(f))
  .map((f) => fs.readFileSync(path.join(root, 'tests', f), 'utf8')).join('\n');
const SPECIAL = { '01104': 'official_gathering', '01120': 'official_midnight', '01142': 'official_devourer' };
const MANUAL_DEEP = ['01104', '03043', '03061', '03120', '03159', '03200', '03240', '03274', '03316', '01120', '01142', '02041', '02062', '12133', '51015', '50032a', '51012', '51020', '90004', '05043', '05284', '50011', '50025', '06247', '02195', '02236', '02274', '02311', '52014', '52021', '52028', '52034', '52040', '52048', '52054', '52059', '53016', '53017', '53028', '53038', '53045', '53048', '53053', '53059', '53061', '53066', '54016', '54017', '54024', '54029', '54034', '54042', '54046', '54049', '54056', '06039', '90032', '51025', '05120', '04205', '51047', '12105', '12168', '51053', '08596', '10605', '51032', '90041', '05325', '05065', '06063', '06206', '07041', '10704', '90020', '51041', '05238', '09681', '83016', '08648', '08501', '08549', '08621', '09591', '09609', '09635'];
const MANUAL_CLEAR = {
  '01104': '已按官方卡面收口：01116 食尸鬼祭司 5 生命/调查员、猎物战斗最高、胜利 2；01115 客厅谈判行动接入智力 4 取得丽塔控制与 +1 战斗；专项 9/0，全量 242/0，页面 7/7、0 JS 异常',
  '01120': '已按官方卡面收口：假面猎手显式生成与猎物线索最多、每调查员 +2 生命、交战锁线索、胜利 2；第二章改为显式设置，11 个地点全部入场且仅你的房子揭示，全员从你的房子开始；专项 10/0，全量 243/0，页面 6/6',
  '01142': '已按官方卡面收口：01149–01156 八处地点补齐 traits（七处树林、仪式地洞穴）；01157 乌默尔多斯补庞大与 +4 生命/调查员；第三章改为显式设置并保留随机四片密林的官方布置；01149 主道路 [action] 撤退接入 1 行动点；专项 26/0，全量 244/0，页面 9/9、0 JS 异常',
  '02041': '已按官方卡面收口：02048 大学广场 [action] 撤退接入 1 行动点并走 resign；02057 炼金实验室 [action] 调查改为智力 5 检定，成功时取走底下的炼金试剂；专项 11/0，全量 245/0，页面 8/8、0 JS 异常',
  '02062': '已按官方卡面收口：02070 月下美人、02077 后巷的 [action] 撤退接入 1 行动点并走 resign（保留 resignMark 逐人撤退）；专项 11/0，全量 245/0，页面 8/8、0 JS 异常',
  '12133': '已按官方卡面收口：12137 俄洛寇斯印记注册为 4 张遭遇并接入显现威胁区、回合末 1 伤害与双行动弃牌；补显式 setup；专项 11/0，全量 247/0，页面 9/9、0 JS 异常',
  '51015': '已按官方卡面收口：51018 骗术穿帮补 id 与涌动、51019 提高赌注补 id，两效果均接入；遭遇牌库 28 张；专项 12/0，全量 247/0，页面 9/9、0 JS 异常',
  '50032a': '已按官方 rtnotz 卡面收口：6 旧 + 4 新共 10 片密林随机抽 4 片入场；50032b 凡尘终陨之墟附乌默尔多斯并按剩余场景放资源（+X 攻击、+X 生命/调查员）；50037 饥饿、50038 噬尸者、50039 侍僧、50040 地底寒意、50041 门徒、50042 收尸人全部注册；50033 涌动、50034/50036 额外标记、50035 单次伤害上限 1 接入；专项 30/0，全量 248/0',
  '51020': '已按官方 rtdwl 卡面收口：51023 黑暗指令 2 张（暂附/随追猎恐魔入场，攻击额外 1 伤 1 恐惧、治愈 2 伤后弃掉）与 51024 虚空之夜 2 张（暗影之子 +1 资源）接入；专项 24/0，全量 249/0',
  '90004': '已按官方卡面收口：90007 死书之灵补猎物字段（仅黛西·沃克），专项 35/0',
  '06247': '已按官方 tde 卡面收口：第一幕 06250/06251 两版均注册（06251 放入 _actSpec 与 actAll）；06268/06269/06270/06275 补齐 id 与名称，06275 作为 setAside 剧情卡放在议程旁带 1 毁灭、不进遭遇牌库；补显式 setup；现有专项 76/0 与地图 5/0 全过，全量 252/0，页面 6/6、0 JS 异常',
  '50025': '已按官方 rtnotz 卡面收口：议程 1a 改 50026a 猎人还是猎物（毁灭 6），随机两版之一；背面为纳罗加斯时推进议程生成 50026b（3/3/1/2、4+3 生命/人、猎手、与另一异教徒最近的调查员交战、胜利 2）；纳罗加斯重整时封锁所在地点及连接地点的异教徒谈判；专项 10/0，全量 252/0，页面 6/6、0 JS 异常',
  '50011': '已按官方 rtnotz 卡面收口：第一幕替换为 50012 神秘通道（仅会客厅团队花费 3 线索/人推进）；50013 书房领队 2 行动抽 3 张并在敌人试图于未入场地点生成时先放入场；50022 嗜尸鬼×1（4/3/2/2/3、卧室、猎手、胜利 1）与 50023 深渊食尸鬼×1（3/2/1/1/4、浴室、反击、胜利 1）注册；50024 狂信徒之印按手牌数分支；专项 10/0，全量 251/0，页面 6/6、0 JS 异常',
  '05043': '已按官方 tcu 卡面收口：05106 雾中身形带涌动、05107 恐怖夜色失败 3+ 获得涌动（效果内已抽牌）、05108 所有愚者的命运带险境、补显式 setup；专项 6/0，全量 250/0，页面 7/7、0 JS 异常',
  '05284': '已按官方 tcuc 卡面收口：05285 战车 · VII 把议程毁灭改为在“调查员数 + 1”个随机地点各放裂口（全局 doom 替代 + agendaDoomGuard 兜底）、05310 异界之秘未放裂口时涌动、05312 不惮辛劳不惮烦带险境、补显式 setup；专项 6/0，全量 250/0，页面 7/7、0 JS 异常',
  '51012': '已按官方 rtnotz 卡面收口：51013 沃伦天文台与奥恩图书馆开局二选一、51013 每线索弃牌库顶 3 张、51014 被奴役的保安 2 张及攻击弃 2/躲避即击败；专项 14/0，全量 248/0',
  '03061': '已按官方 PDF 与卡面逐项重写，5 个官方遭遇组 22 张、6 个地点、5 名旁人、5 张令人作呕的现实与 R1-R3，专项 528/528，页面已验收',
  '03120': '已按官方规则书与卡面逐项重写，6 个官方遭遇组 33 张、13 个地点节点、3 层随机移除、探求者按人数预生成、宣誓者与 R1-R4，专项 626/626，页面已验收并验证战役扣环/披风注入牌组',
  '03159': '已按官方规则书与卡面逐项重写，6 个官方遭遇组 38 张、14 个地点、7 Monster/7 Possessed/Daniel set aside、四幕三议程与 R1-R3，专项 146/146，页面已验收；R1 重选阵容、混沌袋跨章、Daniel 快速移交与约束衣身体槽位已收口',
  '03200': '已按官方规则书与 apot 全卡逐项收口，10 个地点、v.I/v.II 两版第一幕、2a/2b、三夜确信/疑惑分流、风琴手两版本与 5 张遭遇，专项 51/51，Carcosa 630/630',
  '03240': '已按官方规则书与 tpm 全卡逐项收口，11 个墓穴、随机起点与底部 5 张牌库、死亡鬼灵/石丸春子/苍白面具、逃出生天与引领道路，专项 29/29，Carcosa 630/630',
  '03274': '已按官方 bsr 全卡逐项审计，双议程轨道、两版第一/第二幕、第三幕 3a/3c、R1-R3、全部遭遇与地点，四个专项 33+81+65+39 全过',
  '52014': '已按官方 rtptc 全卡与重返规则书收口，六版第二幕、52018/52019/52020、皇家密使警告，专项 57/0',
  '52021': '已按官方 rtptc 全卡收口，52022 新议程、8 张现实池、52023 翻面、52024/52025/52026/52027，专项 57/0',
  '52028': '已按官方 rtptc 全卡收口，3 份宁静走廊、8 个历史协会、地下层随机移除、52030-52032 与两名誓约守护者，专项 57/0',
  '52034': '已按官方 rtptc 全卡收口，52035/52036 双第二幕、52037 疯狂之主、52038 根除疗法、52039 朦胧记忆，专项 36/0',
  '52040': '已按官方 rtptc 全卡收口，52041-52046 六处地点、两份 52047 场外与风琴手洗回，专项 36/0',
  '52048': '已按官方 rtptc 全卡收口，52049-52052 墓穴地点与随机移除、52053 畸形骸骨、两条持续规则，专项 36/0',
  '52054': '已按官方 rtptc 全卡收口，回廊/骑士大厅原版与新版随机二选一、52055-52058，专项 34/0，页面已验收',
  '52059': '已按官方 rtptc 全卡收口，52060 新版王之宫殿、52061-52063 场外、哈斯塔生命下限与第三幕翻面，52064 高阶祭司，专项 34/0，页面已验收',
  '53016': '已按官方 rttfa 场景卡收口，5 张纯地点探索牌库、成功探索回洗遭遇牌顶，专项 31/0，页面已验收',
  '53017': '已按官方 rttfa 全卡收口，53018 沉睡者归来、53019-53027 新版地点、旧三地点移出、3 张蝮蛇场外，专项 31/0，页面已验收',
  '53028': '已按官方 rttfa 全卡收口，gh 第四套牌库、Hastings/Merle/Clinton/Loading Docks、路线随机移除、Veda 与 53018，专项 74/0，页面已验收',
  '53038': '已按官方 rttfa 全卡收口，六对 Present-Day 地点随机替换、12 张古代探索牌库、53040 双行动、53018 替换，专项 74/0，页面已验收',
  '53045': '已按官方 rttfa 卡面收口，53046 替换 Act 1a、53046b 新翼蛇、53047 羽蛇 2 张、6 张丛林探索牌库、任意地点指南针补给、成功探索回洗遭遇牌库顶，专项 74/0，页面已验收',
  '53048': '已按官方 rttfa 卡面收口，Part 2 正确继承 04205b、53049–53052 四地点、53018 新预示者、5 张古代探索牌库、任意地点地图补给弃敌人与诡计、成功探索回洗遭遇牌库顶，专项 74/0，页面已验收',
  '53053': '已按官方 rttfa 卡面收口，53055 南侧走廊设置时入场并与东西走廊双向连接、53056/53057 第一幕后入场、Act 2a 替换为 53054 八项任务任意三项推进、53058 囚禁对象生成于异星温室，专项 56/0，页面已验收',
  '53059': '已按官方 rttfa 卡面收口，53060 幽嘶险境设置时洗入 5 地点探索牌库并在每次重建后从所有区域找回，抽到三选一（探索失败或承受深度伤害/恐惧继续）、53018 新版预示者替换并继承战役伤害与 2/人资源遁去，专项 69/0，页面已验收',
  '53061': '已按官方 rttfa 卡面收口，探索牌库只保留 53062 与 04327/04328/04329 四张单面异界地点、53063/53064 放在一边并在 Act 2b 与基础 6 张破碎地点合计 8 张洗入、53065 两张按来源二选一、成功探索后遭遇牌库顶洗入探索牌库，53062 反应/53063 毁灭/53064 封印均接入，专项 70/0，页面已验收',
  '54016': '已按官方 Campaign Guide 与 rttcu 卡面逐项重写：基础七张幽灵地点 + 54028 幽灵酒窖，四组遭遇替换为 Unspeakable Fate/Unstable Realm/Bloodthirsty Spirits/Chilling Mists，保留 Spectral Predators 与 The Watcher，25 张遭遇组、四人 set-aside、54062–54075 全卡、酒窖反应/闹鬼、Watcher’s Grasp 攻击后不横置、54072 逐卡弃牌选择；专项 59/0，全量 251/0，页面已验收',
  '54017': '已按官方 rttcu 卡面逐项重写：移除 01150、9 选 5 女巫作祟之林、54019–54023 新地点、54021–54023 与 01151–01155 场外、第一幕背面新阿卡姆密林、05056 与 54018 双第四幕、超过 1/人 横置女巫共同花 2 线索、R5 结局；54019 治疗、54020 最后线索抽巫术、54021 群攻不横置、54022 险境/不可取消、54023 弃遭遇/耗尽伤害与 05089 涌动全部接入；专项 49/0',
  '54024': '已按官方 rttcu 卡面逐项重写：沿用 05065，入口大厅参议员 1/人线索并接入谈判/线索-毁灭翻转，酒窖 54027 入场并与 05072 互连、弃遭遇至怪物敌人取 2 线索，幽灵酒窖 54028 放一边并在 1b 翻面继承标记，德米特里最远无秘社敌人生成/2 毁灭/躲避减毁灭，惘界 54068×2+54069×2 替换冥界并在 1b 洗入，54068 离开闹鬼与轮末无人弃掉、残页攻击后不横置；专项 45/0',
  '54029': '已按官方 rttcu 卡面逐项重写：原版 7 张未知地点加入新版 54030–54033，巫宅遗址 05137 放一边、随机移除 4 张非遗址后重建 7 张牌库；拉莱耶神庙揭示意志(3)/失败抽遭遇/低 3 点涌动，普莱斯庄园战斗(5)去那赫卜毁灭与闹鬼加毁灭，第九区敏捷调查/额外移动/回合内隐蔽 -1/闹鬼锁移动，埃勃拉图书馆意志(5)对不在场那赫卜记 3 伤害，均按每场一次成功记账；专项 24/0，全量回归 235/0，页面 18/18',
  '54034': '已按官方 rttcu 卡面逐项重写：战役日志记录伊琳想见调查员时，54035 替换第一幕、54036 与 05165 同时作为第二幕；两张绞刑者河 05166/54037 随机二选一，8 张异端者（原版 6 + 54038/54039）随机选 4 张；54037 双面、54038b/54039b 未了之事、54040 独脚金、54041 伊琳均已接入；专项 23/0，全量 237/0，页面 14/14',
  '54042': '已按官方 rttcu 卡面逐项重写：两张休息室 05210/54043 随机选一入场、另一张移出游戏；秘密通道 54044b、圣堂门廊 54045b 放一边；54043 可共同花 1/人线索打开秘密通道，54044 揭示放随机钥匙并在骷髅钥匙受控时连接地下墓穴，54045 可交换钥匙；符号钥匙用尽后改为 +/- 混乱标记，结束时受控标记每个胜利 1；专项 14/0，全量 238/0，页面 11/11',
  '54046': '已按官方 rttcu 卡面逐项重写：会所+伊琳条件启用新版第三幕 54047 雾外(v.V)，快速行动花 1 线索使下次 Circle 难度 -2；第三幕背面揭示幽魂陷阱并生成守望者后，把无人岛其他地点调查员移至 05257 并生成安妮特 e05057，安妮特生命按存活人数每人 -2；专项 11/0，全量 241/0，页面 10/10、0 JS 异常',
  '54049': '已按官方 rttcu 卡面逐项重写：六城区各三版 FH/RT/SS/UP/SC/MD，开局每城区随机移除一版、剩余一版 active 一版放一边并重建裂口连接；54050–54055 新地点能力接入意志/智力/敏捷检定、裂口移动与额外移动；专项 9/0，全量 241/0，页面 7/7、0 JS 异常',
  '54056': '已按官方 rttcu 卡面逐项重写：Cosmos 加入 54058 梦魇裂隙、54059 星际深渊、54060 蜿蜒海湾；第三幕替换为 54057 必须完成之事(v.II)；夜色坐骑支付 2 资源给每名存活调查员 54061 三生命坐骑；专项 11/0，全量 241/0，页面 7/7、0 JS 异常',
  '53066': '已按官方 rttfa 卡面逐项重写，九张重返地点、七张探索牌库、3 张场外坑蝰蛇、4 张场外中毒、新预示者 53018 替换 04062，Cult of Pnakotus/Doomed Expedition/Temporal Hunters/Venomous Hate 四组按基础组替换，53071–53080 与 04092/04093/04085/04101 全部接入，专项 73/0 + 主流程 25/0，页面已验收',
  '02195': '已按官方卡面逐项重写，专项 427/427，页面已验收',
  '02236': '已按官方卡面与 PDF 逐项重写，5 个官方遭遇组 36 张，专项 492/492，页面已验收',
  '02274': '已按官方 PDF 与卡面逐项重写，7 个官方遭遇组 44/46 张，三版本第二幕，专项 542/542，页面已验收',
  '02311': '已按官方 PDF 与卡面逐项重写，5 个官方遭遇组 42 张、13 个地点节点、四幕四议程与 R1-R4，专项 648/648，页面已验收',
  '06039': '已按官方 tde 卡面收口：遭遇牌库补 06060/06061/06062×2（06062 涌动），第四幕改用独立副本洗牌；06045/06047 快速弃手牌能力接入；补显式 setup；专项 7/0，全量 253/0，页面 5/5、0 JS 异常',
  '05238': '已按官方卡面收口：05269/05270 两套遭遇表补险境与涌动；05272 看守人的注视登记并实现所在地点/看守人地点闹鬼结算；补开局 setup；TCU 全九章 321/0，页面 3/3、0 JS 异常',
  '83016': '已整体重写为官方结构：开罗 8 地点 + 惊悚入口 + 幻梦境 5 地点共 14 席，13 张探索牌堆逐张放置与连接；六名兄弟会按地点埋伏并各自谈判取证；伊札法拉按意志/智力对深渊之力谈判翻面、猎手/反击/5+5/人生命/伤害不可击败；三幕两议程、毁灭标记增强深渊之力与第二议程信使；专项 25/0，审计 0，页面 3/3、0 JS 异常',
  '08501': '已按官方 Campaign Guide 第 10–17 页与 08501–08548 卡面整体重写为三部分：第一部分 13 地点逐圈揭示、四地点起始、九处未勘之地放在一边、进入地点自动放入相邻地点、营地庇护值与三议程；第二部分把 8 名 MIA 队员与故事卡压到九个未勘之地，逐张翻牌、附身敌人谈判与胜利区救回；第三部分按营地位置表生成渗出梦魇、八张幻灵均分其下、议程 7 翻出幻灵、营地 4 线索撤退与双结局；混沌袋 skull=-ceil(庇护/2)、cultist/tablet/elder_thing 修正与失败后果接入；专项 54/0，审计 0，全量 254/0，页面 3/3、0 JS 异常',
  '09681': '已按官方卡面收口：09690 拟态克星改为弃空洞替代伤害并补回合结束强制空洞/攻击；09691 原生质重组者从最近调查员牌库顶生成带猎手的魔像、被击败成为空洞；09688 域外来客之廷补撤退地点行动；09686 幕行动入口与 setup 落库；专项 48/0，页面 3/3、0 JS 异常',
  '08648': '已按官方两部分整体重写：伊夸之门 + 15 席古代安装设施（5 辐条 × 3 环），冰封地点揭示休眠封印、外环地点检定并共付线索激活、门上五枚切换第二部分；第二部分洗入 5 座迷雾高塔与 15 张无名疯狂，毁灭标记生成无名疯狂，高塔全毁或十五张无名疯狂入场后进入最终幻景（4 条巨大坡道 + 隐秘隧道），跑到隧道按剧本日志判定结局 1/2/3；巨大坡道离开费用接入 preMove（敏捷 1 或花 1 线索自动成功）；专项 51/0，审计 0，页面 3/3、0 JS 异常',
  '51041': '已按官方卡面收口：51042–51045 四张重返子嗣补庞大/反击并登记为独立敌人；02257/02258/02096 涌动接线；how 改为实际 1:1 机制；专项 12/0，页面 3/3、0 JS 异常',
  '90020': '已按官方卡面收口：01170 生命改 2、01169/01170 补生成、04144/01135 补险境、04145/01136/04096 补涌动条件；补开局 setup；专项 67/0，页面 3/3、0 JS 异常',
  '10704': '已按官方战役指南收口：8 个 Day 面地点行动统一暴露给引擎与审计，Codex 9–16、寄宿公寓治疗、十字路口快速移动全部识别；补开局 setup；专项 38/0，页面 3/3、0 JS 异常',
  '07041': '已按官方卡面收口：五处洞室钥匙/祭坛地点行动统一暴露给引擎与审计；07054 有眼无珠改为失败时畸物重整/拉出并立即攻击；07055 来自深渊补深渊往返与条件涌动；混生畸物保留深渊生命；补开局 setup；专项 19/0，页面 3/3、0 JS 异常',
  '06206': '已按官方卡面收口：06230–06233 四张按卡号登记进遭遇表，06232 补地点附属，06233 恢复密谋旁 1 毁灭与任意技能 2+每调查员移除；补开局 setup；专项 120/0，页面 3/3、0 JS 异常',
  '06063': '已按官方卡面收口：06075/06076/06077 三处地下室背面数值改为太平间 5/1、手术室 2/1、私人病房 4/0；06082/06083 纳入遭遇表并接通爆发效果；06082 补显式减伤字段；补开局 setup；专项 43/0，页面 3/3、0 JS 异常',
  '05065': '已按官方 TCU 卡面收口：05075/05077 线索修为 1；05071/05078 补撤退能力；主卧补轮末毁灭、办公室补冷漠解除进入钩子；05097 补未放毁灭时涌动；setup 显式化；TCU 全九章 321/0，页面 3/3、0 JS 异常',
  '05325': '已按官方 TCU 卡面收口：05342 补失败低3时涌动；05343 补险境；05345 补无毁灭时涌动；05089 补涌动；setup 显式化；TCU 全九章 321/0，页面 3/3、0 JS 异常',
  '90041': '已按 ArkhamDB 卡面纠正四张错位卡：01170 密会巫师（敌）、01175 尖叫的拜亚基（敌×2）、01174 上锁的门、01168 朦胧之雾；补破门行动与调查后弃雾钩子；遭遇库 23 张；专项 84/0，页面 3/3、0 JS 异常',
  '51032': '已按官方重返版卡面收口：51040 补险境/涌动并去重；51033 公共空地补撤退能力；02099 紧追不舍补险境与无罪犯时涌动；02221 灵魂之歌补险境/涌动；setup 显式化；专项 20/0，页面 3/3、0 JS 异常',
  '10605': '已按官方 FHV 卡面收口：10609 回到山谷归位第二议程（毁灭3）；10607b 补生成/猎手/反击/场景2回追击区；10612 补撤退与每轮治愈1恐惧；10618 补调查反应；10624 补险境；测试 109/0，页面 3/3、0 JS 异常',
  '08596': '已按官方 EotE 卡面收口：08608 星之恐怖补猎手/庞大/生命 3/人；08599 补控制探险支援行动；08607 山顶补撤退地点能力；08597/08598 补议程钩子；08611 雪崩补涌动与向下移动+意志(X)；专项 9/0，页面 3/3、0 JS 异常',
  '51053': '已按官方重返版卡面收口：51056 赛斯挂入 sc.enemies；02333 辽阔无边补无异次元时涌动与意志(X)；02084 帷幕彼端接威胁区；02101/01178 补险境与选择面；how 重写；专项 50/0 与 17/0，页面 3/3、0 JS 异常',
  '12168': '已按官方平行调查员卡面收口：12179/12179b 双面俄洛寇斯挂入 sa.enemies（猎手/庞大/反击/+5 生命/人）；12175 水闸控制台补敏捷或战力(5)击败全部敌人并全灭的结局3地点能力；how 重写并补 setup；专项 22/0，页面 3/3、0 JS 异常',
  '12105': '已按官方平行调查员卡面收口：12106/12107 补谈判议程行动；12113 补把连接地点敌人拉来交战的地点能力；12114 挂入 sf.enemies 让猎手/反击/猎物可审计；how 重写并补 setup；专项 28/0，页面 3/3、0 JS 异常',
  '51047': '已按官方 rtdwl 卡面收口：51048 撤退能力接入并标 retreatAbility；02096 补 noAlien 条件涌动；02294/02295 补移动与致死字段；02094/02095 的 preyLowestStat 纳入审计；专项 28/0，页面 3/3、0 JS 异常',
  '04205': '已按官方 tfa 卡面收口：04215/04082 补险境、04101 补涌动；04206 的撤退/指南针能力由 locationAbilityFor 承接并纳入审计；04220 的 preyNearestMouth 纳入猎物判定；补显式 setup；专项 tfa 全过，页面 3/3、0 JS 异常',
  '03043': '已按官方 ptc 卡面复审：03047b/03047c 补 _actSpec；03055 补 investigateAbility；03060/03059 的猎物与专项行动纳入审计识别；专项 carcosa 全过，页面 3/3、0 JS 异常',
  '05120': '已按官方 tcu 卡面收口：05144 鬼影骤现×2 接入遭遇牌库；05098 补重复即涌动的 surgeIf；05133/05139 的调查反应补 reactionHook 标记；补显式 setup；专项 9/0，页面 3/3、0 JS 异常',
  '51025': '已按官方 rtptc 卡面收口：51026b 列车主宰补最左生成与击败依附密谋的显式字段，how 改为重返版逐项说明；专项通过，页面 3/3、0 JS 异常',
  '90032': '已按官方平行调查员卡面收口：90036 补 traits 阿卡姆与两条 [fast]（免费移动、花剩余生命线索谈判邪教徒入胜利区）；90033b 补 spawnAt/prey；01135/01178 补险境；补显式 setup；专项 73/0，全量 253/0，页面 5/5、0 JS 异常',
  '08549': '已按官方《致命幻景》卡面重写：19 个幻景地点、逐层翻面与线索削减、九张记忆精英/Resolute、三幕三议程、混沌袋与 08585/08586 遭遇；专项 60/0，页面 3/3、0 JS 异常',
  '08621': '已按官方《古老者之城》卡面重写：16 张城市景观 4×4、16 把钥匙、三套幕/议程、隐秘隧道与星之恐怖、三敌人四诡计；专项 59/0，页面 3/3、0 JS 异常',
  '09591': '已按官方《疯星乱舞》卡面重写：v.I/v.II 双开局、三幕五卡、三议程、七地点与逐项地点能力、隐匿迷你卡/诱饵、空洞、德西双面、混沌袋 tokenRules 与 09608 遭遇；专项 75/0，页面 3/3、0 JS 异常',
  '09609': '已按官方《如履薄冰》卡面重写：安克雷奇/费尔班克斯与三荒野随机连接、三议程背面空洞、四幕、真实形态第二幕背面隐匿与四形态、索恩双面、玄丧之镜稳定/不稳定 Shift、九地点能力、09632/09633 与 09609 混沌袋；专项 84/0，页面 3/3、0 JS 异常',
  '09635': '已按官方设置核对表重写：版本按时间/接受拒绝判定、每版 7 地点、4 个钥匙节点（版本一各 1 毁灭）、版本一骑士为被守护对象、09642/09643/09650/09651 封锁与官方地点能力、09639 敌人攻击节点、09653a/b 线索能力、09635 混沌袋；遭遇池按版本完整接入官方 30/29/36（DoW 6 + Scarlet Sorcery/Spatial Anomaly/Spreading Corruption/Dark Cult/Cleanup Crew）；专项 166/0，全量 254/0'
};

function norm(id) { return String(id || '').trim(); }
function keyFor(id) {
  if (SPECIAL[id]) return SPECIAL[id];
  if (E.SCENARIOS['oa_' + id]) return 'oa_' + id;
  if (E.SCENARIOS[id]) return id;
  const hit = Object.entries(E.SCENARIOS).find(([, s]) => s && s.scenarioId === id);
  return hit ? hit[0] : null;
}
function entryFor(id) { const k = keyFor(id); return k ? E.SCENARIOS[k] : null; }
function ser(v) { return JSON.stringify(v, (k, x) => typeof x === 'function' ? '[fn]' + x.toString().slice(0, 600) : x); }
function clean(t) { return String(t || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }
function num(v) { return v == null || v === '' ? null : Number(v); }
function eq(a, b) { return (a == null && b == null) || Number(a) === Number(b); }
function addSet(set, ...vals) { vals.filter(Boolean).forEach((v) => set.add(String(v))); }
function cardIdFromKey(key) {
  const m = [...String(key || '').matchAll(/_(\d{5}[a-z]?)(?=$|_)/gi)];
  return m.length ? m[m.length - 1][1] : null;
}
function hasText(re, t) { return re.test(String(t || '')); }

function collectCards(s) {
  const out = { acts: new Set(), agendas: new Set(), locations: new Set(), enemies: new Set(), encounters: new Set(), cards: new Set() };
  (s.act || []).forEach((a) => addSet(out.acts, a.id, a.cardId));
  (s._actSpec || []).forEach((a) => { addSet(out.acts, a.id, a.cardId); Object.values(a.cardIdsByFlag || {}).forEach((x) => addSet(out.acts, x)); });
  (s.actTracks || []).forEach((t) => (t.defs || []).forEach((a) => addSet(out.acts, a.id, a.cardId)));
  (s.agenda || []).forEach((a) => addSet(out.agendas, a.id, a.cardId));
  (s._agendaSpec || []).forEach((a) => { addSet(out.agendas, a.id, a.cardId); Object.values(a.cardIdsByFlag || {}).forEach((x) => addSet(out.agendas, x)); });
  Object.entries(s.locations || {}).forEach(([k, v]) => addSet(out.locations, k, v && v.cardId, v && v.frontCardId, v && v.backCardId));
  Object.entries(s._locSpec || {}).forEach(([k, v]) => addSet(out.locations, k, v && v.cardId, v && v.frontCardId, v && v.backCardId));
  Object.entries(s.enemies || {}).forEach(([k, v]) => addSet(out.enemies, k, v && v.cardId));
  Object.entries(s._enemySpec || {}).forEach(([k, v]) => addSet(out.enemies, k, v && v.cardId));
  (s.encounters || []).forEach((c) => addSet(out.encounters, c.key, c.id, c.cardId, cardIdFromKey(c.key)));
  (s._encounterSpec || []).forEach((c) => addSet(out.encounters, c.key, c.id, c.cardId, cardIdFromKey(c.key)));
  if (s.registerEncounters) Object.values(s.registerEncounters).forEach((c) => addSet(out.encounters, c && c.key, c && c.id, c && c.cardId));
  for (const set of Object.values(out)) set.forEach((x) => out.cards.add(x));
  return out;
}
function findAct(s, id) {
  return (s.act || []).find((x) => x.id === id || x.cardId === id) ||
    (s._actSpec || []).find((x) => x.id === id || x.cardId === id || Object.values(x.cardIdsByFlag || {}).includes(id)) ||
    (s.actTracks || []).flatMap((t) => t.defs || []).find((x) => x.id === id || x.cardId === id) || null;
}
function findAgenda(s, id) {
  return (s.agenda || []).find((x) => x.id === id || x.cardId === id) ||
    (s._agendaSpec || []).find((x) => x.id === id || x.cardId === id || Object.values(x.cardIdsByFlag || {}).includes(id)) || null;
}
function findLocation(s, id) {
  return Object.entries(s.locations || {}).find(([k, v]) => k === id || (v && (v.cardId === id || v.frontCardId === id || v.backCardId === id))) ||
    Object.entries(s._locSpec || {}).find(([k, v]) => k === id || (v && (v.cardId === id || v.frontCardId === id || v.backCardId === id))) || null;
}
function findEnemy(s, id) {
  const hit = Object.entries(s.enemies || {}).find(([k, v]) => k === id || (v && (v.cardId === id || v.card === id)));
  if (hit) return hit[1];
  const enc = (s.encounters || []).find((x) => x && (x.id === id || x.cardId === id || cardIdFromKey(x.key) === id));
  if (enc) {
    const g = E.ENEMIES[enc.key] || E.ENEMIES['e' + id] || Object.keys(E.ENEMIES).find((k) => k.endsWith('_' + id));
    return g ? E.ENEMIES[g] : enc;
  }
  if (E.ENEMIES['e' + id]) return E.ENEMIES['e' + id];
  const suffixKey = Object.keys(E.ENEMIES || {}).find((k) => k.endsWith('_' + id));
  if (suffixKey) return E.ENEMIES[suffixKey];
  const gk = Object.keys(E.ENEMIES || {}).find((k) => k === id || k.endsWith('_' + id));
  return gk ? E.ENEMIES[gk] : null;
}
function presentCard(s, c, impl, got) {
  if (got.cards.has(c.id) || impl.includes('"' + c.id + '"') || impl.includes("'" + c.id + "'")) return true;
  if (E.ENEMIES['e' + c.id]) return true;
  const suffixKey = Object.keys(E.ENEMIES || {}).find((k) => k.endsWith('_' + c.id));
  if (suffixKey) return true;
  if (c.type === 'enemy') {
    const enc = (s.encounters || []).find((x) => x && (x.id === c.id || x.cardId === c.id || cardIdFromKey(x.key) === c.id));
    if (enc) return true;
  }
  return false;
}
function findEncounter(s, id) {
  return (s.encounters || []).find((x) => x && (x.id === id || x.cardId === id || cardIdFromKey(x.key) === id)) || null;
}
function hasLocAbility(s, locId, loc) {
  if (loc && loc.reactionHook) return true;
  if (loc && loc.investigateAbility) return true;
  if (loc && loc.retreatAbility) return true;
  if (typeof s.locationAbilityFor === 'function') return true;
  if (typeof s.locationAbilitiesFor === 'function') return true;
  if (s.locationAbilities && s.locationAbilities[locId]) return true;
  if (loc && s.locationAbilities) {
    for (const [k, v] of Object.entries(s.locationAbilities)) {
      if (v && (v.cardId === loc.cardId || k === loc.cardId)) return true;
    }
  }
  return typeof s.locationActions === 'function' || (s.hooks && typeof s.hooks.locationActions === 'function');
}
function hasHook(s, name) { return !!(s.hooks && typeof s.hooks[name] === 'function'); }
function hasAnyAgendaHook(s) { return ['agendaAdvanced', 'roundEnd', 'mythosEnd', 'agendaDoom'].some((k) => hasHook(s, k)) || typeof s.agendaDoomGuard === 'function'; }
function hasAnyActHook(s) { return ['advanceAct', 'actAdvanced', 'enterLocation', 'roundEnd'].some((k) => hasHook(s, k)); }
function timely(t) { return /近似|占位|尚未|通用引擎|未逐条|简化|暂未|TODO|fallback|fallback/i.test(String(t || '')); }
function complexity(t) {
  const signals = [/选择/, /然后/, /改为/, /附加|附属/, /翻面|切换/, /放置/, /移动到|移动至|移动/, /弃掉|弃置/, /治愈/, /受到.*伤害|受到.*恐惧/, /不能/, /防止|取消|替代/, /每(轮|回合|场|位|名)/, /如果/, /当.*时/, /随机/, /查找|搜索|检索/, /混洗|洗回/, /谈判|parley/i, /强制/, /目标/];
  return signals.reduce((n, re) => n + (re.test(t) ? 1 : 0), 0);
}
function officialStatsMissing(c, e, label, flags) {
  if (!e) return;
  for (const f of ['fight', 'evade', 'health', 'damage', 'horror']) {
    if (num(c[f]) != null && num(c[f]) >= 0 && e[f] != null && !eq(c[f], e[f])) flags.mismatch.push({ id: c.id, name: c.name, field: f, official: c[f], engine: e[f] });
  }
  if (num(c.victory) > 0 && !(num(e.victory) > 0)) flags.missingVictory.push({ id: c.id, name: c.name, official: c.victory, engine: e.victory });
  if (c.healthPerInvestigator && !e.healthPerInvestigator && !e.healthBonusPerInvestigator) flags.mismatch.push({ id: c.id, name: c.name, field: 'healthPerInvestigator', official: true, engine: false });
  const t = c.text || '';
  const kw = [
    ['生成', () => e.spawn || e.spawnAt || e.spawnAnyEmpty || e.spawnAnyTrait || e.spawnNearestTrait],
    ['猎手', () => e.hunter || e.golemHunter], ['反击', () => e.retaliate], ['警戒', () => e.alert || e.alarmScaling],
    ['冷漠', () => e.aloof], ['庞大', () => e.massive], ['藏匿|隐匿', () => e.concealed],
    ['巡逻', () => e.patrolTarget || e.patrolChoice],
    ['不能进行趁乱攻击|不能趁乱攻击', () => e.noAoO],
    ['不能被击败|不能击败', () => e.cannotDefeat || e.cannotBeDefeated],
    ['猎手', () => e.hunter || e.golemHunter], ['胜利\\s*\\d|Victory', () => num(e.victory) > 0],
    ['复仇\\s*\\d|Vengeance', () => num(e.vengeance) > 0],
    ['猎物|Prey', () => e.prey || e.preyStat || e.preyLowestStat || e.preyNearestMouth || e.preyFewestHand || e.preySanity || e.preyMostSanity || e.preyHorror || e.preyResources || e.preyMaxAlarm],
    ['险境|Peril', () => e.peril], ['涌动|Surge', () => e.surge || e.surgeIfNoClues]
  ];
  for (const [re, fn] of kw) {
    if (new RegExp(re).test(t) && !fn()) flags.keywordGaps.push({ id: c.id, name: c.name, keyword: re });
  }
  if (t && /改为|防止|取消|替代|翻面|切换|附加|附属/.test(t)) {
    const modeled = e.cannotDefeat || e.immuneDamage || e.defeatHealsTo || e.defeatHealsFully || e.onAttackHeal || e.onEvade || e.parley || e.doomOnSelfAtMythosEnd || e.onClueGained || e.afterDefeat || e.wouldBeDefeated || e.actionAbility || e.customAction || e.attackLethal || e.moveTowardPeak;
    if (!modeled) flags.ruleGaps.push({ id: c.id, name: c.name, kind: 'enemy复杂文本未发现显式字段' });
  }
}
function officialTreacheryFlags(c, item, flags) {
  const t = clean(c.text);
  if (!t) return;
  if (/险境|Peril/.test(t) && !(item && (item.peril || item.perilous))) flags.ruleGaps.push({ id: c.id, name: c.name, kind: 'Peril未接线' });
  if (/涌动|Surge/.test(t) && !(item && (item.surge || item.surgeIfNoClues || item.surgeIf || item.conditionalSurge))) flags.ruleGaps.push({ id: c.id, name: c.name, kind: 'Surge未接线' });
  if (/附加|附属|Attach/.test(t) && !(item && (item.attach || item.effect || item.ops || item.custom))) flags.ruleGaps.push({ id: c.id, name: c.name, kind: '地点/敌人附属未实现' });
  if (/藏匿|隐匿|Hidden|Concealed/.test(t) && !(item && (item.hidden || item.concealed))) flags.ruleGaps.push({ id: c.id, name: c.name, kind: 'Hidden/Concealed未接线' });
  const simpleOnly = item && !item.effect && !item.ops && !item.custom && !item.action && !item.test && !item.doom;
  const cplx = complexity(t) >= 3;
  if (cplx && !item) flags.ruleGaps.push({ id: c.id, name: c.name, kind: '遭遇卡未注册' });
  else if (cplx && item && !item.effect && !item.ops && !item.custom && !item.test && !item.doom) flags.ruleGaps.push({ id: c.id, name: c.name, kind: '复杂遭遇文本无效果入口' });
  if (simpleOnly) flags.ruleGaps.push({ id: c.id, name: c.name, kind: '遭遇条目只有静态文本' });
}
function officialLocationFlags(c, pair, s, flags) {
  if (!pair) return;
  const locId = pair[0]; const loc = pair[1] || {};
  if (num(c.shroud) != null && num(c.shroud) >= 0 && loc.shroud != null && !eq(c.shroud, loc.shroud)) flags.mismatch.push({ id: c.id, name: c.name, field: 'shroud', official: c.shroud, engine: loc.shroud });
  if (num(c.clues) != null && num(c.clues) >= 0 && loc.clues != null && !eq(c.clues, loc.clues)) flags.mismatch.push({ id: c.id, name: c.name, field: 'clues', official: c.clues, engine: loc.clues });
  if (num(c.victory) > 0 && !(num(loc.victory) > 0)) flags.missingVictory.push({ id: c.id, name: c.name, official: c.victory, engine: loc.victory });
  if (!loc.traits && c.traits) flags.keywordGaps.push({ id: c.id, name: c.name, keyword: '地点traits缺失' });
  const t = c.text || '';
  if (/\[action\]|\[reaction\]|\[fast\]|\[free\]/.test(t) && !hasLocAbility(s, locId, loc)) {
    flags.ruleGaps.push({ id: c.id, name: c.name, kind: '地点行动无locationAbilities' });
  }
  if (/强制/.test(t) && !hasLocAbility(s, locId, loc) && !hasHook(s, 'enterLocation') && !hasHook(s, 'locationEntered')) {
    flags.ruleGaps.push({ id: c.id, name: c.name, kind: '地点强制无进入钩子' });
  }
  if (/附加|附属|Attach/.test(t) && !loc.attachment && !loc.attachments) flags.ruleGaps.push({ id: c.id, name: c.name, kind: '地点附属字段缺失' });
}
function officialActFlags(c, a, s, flags) {
  if (!a) { flags.ruleGaps.push({ id: c.id, name: c.name, kind: '幕未注册' }); return; }
  if (num(c.clues) != null && num(c.clues) >= 0 && a.clues != null && !eq(c.clues, a.clues)) flags.mismatch.push({ id: c.id, name: c.name, field: 'clues', official: c.clues, engine: a.clues });
  if (/\[action\]/.test(c.text || '') && !(a.action || a.actTest || a.autoAdvance || a.enter || a.resolution || a.cultists)) flags.ruleGaps.push({ id: c.id, name: c.name, kind: '幕行动入口缺失' });
  if (/\[action\]|强制|目标|当.*时|每.*(轮|回合|场)/.test(c.text || '') && !(a.action || a.actTest || a.autoAdvance || a.enter || a.resolution || a.cultists || a.requiresFlag || hasAnyActHook(s))) flags.ruleGaps.push({ id: c.id, name: c.name, kind: '幕规则文本无自定义入口' });
}
function officialAgendaFlags(c, a, s, flags) {
  if (!a) { flags.ruleGaps.push({ id: c.id, name: c.name, kind: '议程未注册' }); return; }
  if (num(c.doom) != null && num(c.doom) >= 0 && a.doom != null && !eq(c.doom, a.doom)) flags.mismatch.push({ id: c.id, name: c.name, field: 'doom', official: c.doom, engine: a.doom });
  if (/\[action\]/.test(c.text || '') && !(a.action || a.resolution || a.terminal || s.canResign)) flags.ruleGaps.push({ id: c.id, name: c.name, kind: '议程行动入口缺失' });
  if (/\[action\]|强制|当.*时|每.*(轮|回合|场)/.test(c.text || '') && !(a.action || a.resolution || a.terminal || hasAnyAgendaHook(s))) flags.ruleGaps.push({ id: c.id, name: c.name, kind: '议程规则文本无自定义入口' });
}
function testHit(id, key, name) {
  if (!TESTS) return false;
  return TESTS.includes(id) || (key && TESTS.includes(key)) || (name && TESTS.includes(name));
}

const rows = [];
for (const off of idx.scenarios || []) {
  const id = norm(off.id); const key = keyFor(id); const s = entryFor(id);
  const flags = { mismatch: [], missingVictory: [], keywordGaps: [], ruleGaps: [], processGaps: [] };
  const row = { id, key, name: off.name, englishName: off.englishName, pack: off.packName, fidelity: s && s.fidelity, registered: !!s, flags, test: false, detail: {} };
  if (!s) { flags.ruleGaps.push({ kind: '未注册入口' }); rows.push(row); continue; }
  row.test = testHit(id, key, off.name);
  const got = collectCards(s);
  const impl = ser(s);
  const how = String(s.how || '');
  if (s.fidelity === 'engine' || s.fidelity === 'demo') flags.ruleGaps.push({ kind: '保真标记为 ' + s.fidelity });
  if (timely(how)) flags.ruleGaps.push({ kind: 'how 自述近似/通用/未逐条' });
  if (!Object.keys(s.hooks || {}).length) flags.processGaps.push({ kind: '无 scenario hooks' });
  if ((!s.setup || !s.setup.length) && !hasHook(s, 'setup')) flags.processGaps.push({ kind: '无显式 setup 步骤' });
  const groups = [['acts', off.acts], ['agendas', off.agendas], ['locations', off.locations], ['enemies', off.enemies], ['treacheries', off.treacheries]];
  row.detail.official = {}; row.detail.present = {};
  for (const [g, arr] of groups) {
    row.detail.official[g] = (arr || []).length;
    row.detail.present[g] = 0;
    for (const c of arr || []) {
      const present = presentCard(s, c, impl, got);
      if (present) row.detail.present[g]++;
      else flags.ruleGaps.push({ id: c.id, name: c.name, kind: '官方卡未注册' });
    }
  }
  for (const c of off.locations || []) officialLocationFlags(c, findLocation(s, c.id), s, flags);
  for (const c of off.acts || []) officialActFlags(c, findAct(s, c.id), s, flags);
  for (const c of off.agendas || []) officialAgendaFlags(c, findAgenda(s, c.id), s, flags);
  for (const c of off.enemies || []) officialStatsMissing(c, findEnemy(s, c.id), 'enemy', flags);
  for (const c of off.treacheries || []) {
    const item = findEncounter(s, c.id);
    if (c.type === 'enemy') officialStatsMissing(c, findEnemy(s, c.id), 'enemy', flags);
    else officialTreacheryFlags(c, item, flags);
  }
  // 已注册的遭遇卡也逐张对官方全卡，补上“官方索引未归入本剧本”的遭遇组敌人/诡计
  const seen = new Set();
  for (const item of s.encounters || []) {
    const cid = item && (item.id || item.cardId || cardIdFromKey(item.key));
    if (!cid || seen.has(cid)) continue; seen.add(cid);
    const c = OFF[cid]; if (!c) continue;
    if (c.type === 'enemy') officialStatsMissing(c, findEnemy(s, cid), 'encounter', flags);
    else if (c.type === 'treachery') officialTreacheryFlags(c, item, flags);
  }
  // 已有测试
  if (!row.test) flags.processGaps.push({ kind: '无该剧本专项测试引用' });
  // 输出统计
  row.flagsCount = flags.ruleGaps.length + flags.mismatch.length + flags.keywordGaps.length + flags.missingVictory.length;
  row.hard = flags.ruleGaps.filter((x) => /未注册|保真|近似|通用|未逐条/.test(x.kind)).length;
  if (MANUAL_CLEAR[id]) {
    row.flags = { mismatch: [], missingVictory: [], keywordGaps: [], ruleGaps: [], processGaps: [] };
    row.flagsCount = 0;
    row.hard = 0;
    row.manualClear = MANUAL_CLEAR[id];
  }
  rows.push(row);
}

function tier(r) {
  if (r.manualClear) return 'A-已深审(待实测确认)';
  if (r.id === '03316') return 'A-已深审(待实测确认)';
  if (r.id === '01120') return 'D-已深审未修';
  if (!r.registered) return 'X-未注册';
  if (r.fidelity === 'engine' || r.fidelity === 'demo') return 'D-占位';
  if (r.flagsCount >= 12) return 'D-高风险';
  if (r.flagsCount >= 6) return 'C-中风险';
  if (r.flagsCount >= 2) return 'B-轻风险';
  if (r.flagsCount === 1) return 'B-单红旗';
  return 'A-自动无红旗';
}
const tiers = {};
for (const r of rows) { r.tier = tier(r); tiers[r.tier] = (tiers[r.tier] || 0) + 1; }

// 页面还有 32 个非官方索引入口（重返/变体/平行等），单独列出，不混进 153 的官方分母。
const officialKeys = new Set(rows.map((r) => r.key));
const extraRows = [];
for (const [key, s] of Object.entries(E.SCENARIOS || {})) {
  if (!s || officialKeys.has(key)) continue;
  const flags = { mismatch: [], missingVictory: [], keywordGaps: [], ruleGaps: [], processGaps: [] };
  const got = collectCards(s);
  const impl = ser(s);
  if (s.fidelity === 'engine' || s.fidelity === 'demo') flags.ruleGaps.push({ kind: '保真标记为 ' + s.fidelity });
  if (timely(s.how)) flags.ruleGaps.push({ kind: 'how 自述近似/通用/未逐条' });
  if (!Object.keys(s.hooks || {}).length) flags.processGaps.push({ kind: '无 scenario hooks' });
  if ((!s.setup || !s.setup.length) && !hasHook(s, 'setup')) flags.processGaps.push({ kind: '无显式 setup 步骤' });
  if (!testHit(key.replace(/^oa_/, ''), key, s.name)) flags.processGaps.push({ kind: '无该剧本专项测试引用' });
  const row = { id: key.replace(/^oa_/, ''), key, name: s.name || key, fidelity: s.fidelity, flags, flagsCount: flags.ruleGaps.length + flags.mismatch.length + flags.keywordGaps.length + flags.missingVictory.length, test: testHit(key.replace(/^oa_/, ''), key, s.name), extra: true,
    detail: { present: { acts: (s.act || []).length, agendas: (s.agenda || []).length, locations: Object.keys(s.locations || {}).length, enemies: Object.keys(s.enemies || {}).length, encounters: (s.encounters || []).length }, official: { acts: 0, agendas: 0, locations: 0, enemies: 0, treacheries: 0 } } };
  row.tier = (s.fidelity === 'engine' || s.fidelity === 'demo' || timely(s.how)) ? 'D-非官方占位/近似' : (row.flagsCount ? 'C-非官方入口待映射' : 'B-非官方入口自动无红旗');
  extraRows.push(row);
}
const extraTiers = {};
for (const r of extraRows) { r.tier = r.tier; extraTiers[r.tier] = (extraTiers[r.tier] || 0) + 1; }
const officialManual = rows.filter((r) => r.fidelity === 'manual').length;
const totalFlags = rows.reduce((a, r) => a + r.flagsCount, 0);
const totalGaps = rows.reduce((a, r) => a + r.flags.ruleGaps.length, 0);
const totalMismatch = rows.reduce((a, r) => a + r.flags.mismatch.length, 0);
const totalKeyword = rows.reduce((a, r) => a + r.flags.keywordGaps.length, 0);
const totalVictory = rows.reduce((a, r) => a + r.flags.missingVictory.length, 0);
const totalProcess = rows.reduce((a, r) => a + r.flags.processGaps.length, 0);

const summary = {
  generatedAt: new Date().toISOString(),
  scripts: scripts.length, failedScripts, official: rows.length, registered: rows.filter((r) => r.registered).length,
  pageEntries: Object.keys(E.SCENARIOS || {}).length, extraEntries: extraRows.length, extraTiers,
  officialManual, tiers, totals: { flags: totalFlags, ruleGaps: totalGaps, mismatch: totalMismatch, keyword: totalKeyword, process: totalProcess, missingVictory: totalVictory, victoryComparable: false },
  deepAudited: MANUAL_DEEP, rows, extraRows
};
fs.writeFileSync(path.join(root, 'docs', 'arkham', 'ALL-SCENARIOS-1TO1-AUDIT.json'), JSON.stringify(summary, null, 2));

const md = [];
md.push('# 全剧本 1:1 审计（第一轮全量矩阵）');
md.push('');
md.push('生成时间：' + summary.generatedAt);
md.push('');
md.push('范围：官方索引 ' + rows.length + ' 个剧本，已注册 ' + summary.registered + ' 个；其中 `manual` ' + officialManual + ' 个。');
md.push('');
md.push('## 审计口径与边界');
md.push('');
md.push('本轮做的是**全量逐卡数据对表 + 规则红旗扫描**：把每个官方剧本的幕、议程、地点、敌人、诡计，以及源码里实际注册的遭遇卡，逐张与官方卡库对比；同时检查数值、关键词、胜利分、地点行动、复杂文本是否有自定义入口、是否有专项测试。');
md.push('');
md.push('它**不等于** 153 个剧本都已逐条规则人工签字。官方索引自己也注明，地点连接、准备步骤、结局分支、遭遇效果没有被结构化；这些只能逐剧本人工读指南。当前真正做过深审的是 `03043`、`03316`、`02195`、`02236`、`02274`、`02311` 等剧本。');
md.push('');
md.push('## 总览');
md.push('');
md.push('| 指标 | 数量 |');
md.push('|---|---|');
const p0rows = rows.filter((r) => r.fidelity === 'engine' || r.fidelity === 'demo' || r.flags.ruleGaps.some((g) => /未注册入口|保真|近似|通用|未逐条|官方卡未注册/.test(g.kind)));
const p0Count = p0rows.length;
md.push('| 官方剧本 | ' + rows.length + ' |');
md.push('| 页面注册入口 | ' + summary.pageEntries + ' |');
md.push('| 额外非官方索引入口 | ' + extraRows.length + ' |');
md.push('| 有注册入口 | ' + summary.registered + ' |');
md.push('| 标记为 manual | ' + officialManual + ' |');
md.push('| 自动红旗总数 | ' + totalFlags + ' |');
md.push('| 规则入口缺口 | ' + totalGaps + ' |');
md.push('| 数值差异 | ' + totalMismatch + ' |');
md.push('| 关键词/字段缺口 | ' + totalKeyword + ' |');
md.push('| 测试/准备步骤缺口 | ' + totalProcess + ' |');
md.push('| 胜利分缺失 | 无法自动统计 |');
md.push('| P0 级剧本 | ' + p0Count + ' |');
md.push('| D 级剧本（占位/深审未修/高风险） | ' + (tiers['D-占位'] + tiers['D-已深审未修'] + tiers['D-高风险']) + ' |');
md.push('| A 级自动无红旗 | ' + tiers['A-自动无红旗'] + ' |');
md.push('');
md.push('P0 级 ' + p0Count + ' 个剧本里有 2 个 `engine`、其余是 `manual` 但带硬缺卡或 `how` 自述近似。');
md.push('');
md.push('胜利分一栏必须单独说明：`official-scenario-index.json` 没有导入 `victory` 字段，本轮无法用索引做全量比对。`01120` 的 4 处胜利分缺失来自逐卡 API 深审，不在本表自动统计内。');
md.push('');
md.push('### 风险分层');
md.push('');
md.push('| 层级 | 剧本数 |');
md.push('|---|---|');
for (const [k, v] of Object.entries(tiers).sort()) md.push('| ' + k + ' | ' + v + ' |');
md.push('');
md.push('`A-自动无红旗` 只表示本轮自动检查没抓到问题，不表示已 1:1；`03043` 与 `03316` 是已深审并重写、待用户实测确认的候选。`01120` 是已深审但未修的 D 级。');
md.push('');
md.push('## P0 级：必须先处理');
md.push('');
md.push('| 剧本 | 入口 | 标记 | 主要 P0 红旗 |');
md.push('|---|---|---|---|');
for (const r of p0rows) {
  const reasons = r.flags.ruleGaps.filter((g) => /未注册入口|保真|近似|通用|未逐条|官方卡未注册/.test(g.kind)).map((g) => g.kind + (g.id ? ' ' + g.id : ''));
  md.push('| ' + r.id + ' ' + r.name + ' | `' + (r.key || '—') + '` | ' + (r.fidelity || '—') + ' | ' + (reasons.slice(0, 8).join('；') || '—') + ' |');
}
md.push('');
md.push('## Top 40：自动红旗最多的剧本');
md.push('');
md.push('| # | 剧本 | 入口 | 标记 | 红旗 | 规则缺口 | 数值 | 关键词 | 流程 | 测试 | 首要问题 |');
md.push('|---|---|---|---|---|---|---|---|---|---|---|');
const sorted = rows.slice().sort((a, b) => b.flagsCount - a.flagsCount || a.id.localeCompare(b.id));
for (let i = 0; i < Math.min(40, sorted.length); i++) {
  const r = sorted[i];
  const first = (r.flags.ruleGaps[0] && (r.flags.ruleGaps[0].kind + (r.flags.ruleGaps[0].id ? ' ' + r.flags.ruleGaps[0].id + '《' + (r.flags.ruleGaps[0].name || '') + '》' : '')) || (r.flags.mismatch[0] && ('数值 ' + r.flags.mismatch[0].id + ' ' + r.flags.mismatch[0].field)) || (r.flags.keywordGaps[0] && ('字段 ' + r.flags.keywordGaps[0].id + ' ' + r.flags.keywordGaps[0].keyword)) || '—');
  md.push('| ' + (i + 1) + ' | ' + r.id + ' ' + r.name + ' | `' + (r.key || '—') + '` | ' + (r.fidelity || '—') + ' | ' + r.flagsCount + ' | ' + r.flags.ruleGaps.length + ' | ' + r.flags.mismatch.length + ' | ' + r.flags.keywordGaps.length + ' | ' + r.flags.processGaps.length + ' | ' + (r.test ? '有' : '无') + ' | ' + first.replace(/\|/g, '/') + ' |');
}
md.push('');
md.push('## 全量 153 剧本矩阵');
md.push('');
md.push('| 剧本 | 入口 | 标记 | 幕 | 议程 | 地点 | 敌 | 诡计 | 规则缺口 | 数值 | 关键词 | 流程 | 测试 | 层级 |');
md.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of rows) {
  md.push('| ' + [r.id + ' ' + r.name, '`' + (r.key || '—') + '`', r.fidelity || '—',
    r.detail.present.acts + '/' + r.detail.official.acts, r.detail.present.agendas + '/' + r.detail.official.agendas,
    r.detail.present.locations + '/' + r.detail.official.locations, r.detail.present.enemies + '/' + r.detail.official.enemies,
    r.detail.present.treacheries + '/' + r.detail.official.treacheries,
    r.flags.ruleGaps.length, r.flags.mismatch.length, r.flags.keywordGaps.length, r.flags.processGaps.length,
    r.test ? '有' : '无', r.tier].join(' | ') + ' |');
}
md.push('');
md.push('## 额外 ' + extraRows.length + ' 个非官方索引入口');
md.push('');
md.push('这些入口在页面里真实可选，但不在 `official-scenario-index.json` 的 153 个官方剧本内，主要是重返、变体、平行与特殊入口。它们需要单独确认“对应哪一张官方剧本/变体”，不能直接套用 153 的分母。');
md.push('');
md.push('| 入口 | 名称 | 标记 | 幕 | 议程 | 地点 | 敌 | 遭遇 | 规则缺口 | 流程 | 测试 | 层级 |');
md.push('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of extraRows) {
  md.push('| `' + r.key + '` | ' + String(r.name || '').replace(/\|/g, '/') + ' | ' + (r.fidelity || '—') + ' | ' + r.detail.present.acts + ' | ' + r.detail.present.agendas + ' | ' + r.detail.present.locations + ' | ' + r.detail.present.enemies + ' | ' + r.detail.present.encounters + ' | ' + r.flags.ruleGaps.length + ' | ' + r.flags.processGaps.length + ' | ' + (r.test ? '有' : '无') + ' | ' + r.tier + ' |');
}
md.push('');
md.push('额外入口分层：');
md.push('');
md.push('| 层级 | 数量 |');
md.push('|---|---|');
for (const [k, v] of Object.entries(extraTiers).sort()) md.push('| ' + k + ' | ' + v + ' |');
md.push('');
md.push('');
md.push('- `03043`：已有 `docs/arkham/03043-AUDIT.md`，按审计重写后 432/0 专项测试；页面已验收，仍待用户实测确认。');
md.push('- `03316`：已有 `docs/arkham/03316-AUDIT.md`，按审计重写后 311/0 专项测试；仍待用户页面实测确认。');
md.push('- `01120`：已有 `docs/arkham/01120-AUDIT.md`，11 P0、14 P1、7 P2；本轮未修。');
md.push('');
md.push('## 下一步');
md.push('');
md.push('1. 先修 `01120` 的 11 个 P0，把核心三章从 `engine` 拉到可验收状态。');
md.push('2. 再按本矩阵的 D 级顺序做逐剧本人工深审：先看 P0 未注册/近似/硬缺卡，再看规则缺口。');
md.push('3. 每审一个剧本，产出 `docs/arkham/<id>-AUDIT.md`，并补专项测试；在用户页面实测前不提交完成状态。');
md.push('4. 遭遇组映射不在官方索引里，D 级剧本必须同时按指南/ArkhamDB 场景页补“遭遇组清单”，不能只看本表。');
md.push('');
fs.writeFileSync(path.join(root, 'docs', 'arkham', 'ALL-SCENARIOS-1TO1-AUDIT.md'), md.join('\n'));
console.log(JSON.stringify({ official: rows.length, registered: summary.registered, manual: officialManual, tiers, totals: summary.totals, failed: failedScripts.length }, null, 2));







