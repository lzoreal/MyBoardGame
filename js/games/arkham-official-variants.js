/* 由 tools/build-official-variants.js 生成；来源 content/arkham/official-scenario-index.json */
(function () {
  var E = window.ArkhamEngine;
  if (!E || !E.SCENARIOS) return;
  var V = [
  {
    "base": "02274",
    "baseName": "毁灭之地",
    "actId": "02279",
    "actName": "登山路途(版本二)",
    "stage": 2,
    "clues": 0,
    "text": "线索不能放置在非[[幻境]]地点。\n<b>目标</b> - 在有调查员进入哨兵峰时，推进。",
    "backText": "将放在一边的赛斯·毕晓普敌人放置入场，位于哨兵峰。",
    "flavor": "你往山上走去，周围的环境变得越来越怪异，仿佛异界一般。奥术能量越来越强，空气中劈啪作响，你甚至能感到能量在皮肤上爬。"
  },
  {
    "base": "02274",
    "baseName": "毁灭之地",
    "actId": "02280",
    "actName": "登山路途(版本三)",
    "stage": 2,
    "clues": 0,
    "text": "线索不能放置在非[[幻境]]地点。\n<b>目标</b> - 在有调查员进入哨兵峰时，推进。",
    "backText": "将放在一边的赛斯·毕晓普放置入场，位于哨兵峰，带有1[per_investigator]伤害。",
    "flavor": "你往山上走去，周围的环境变得越来越怪异，仿佛异界一般。奥术能量越来越强，空气中劈啪作响，你甚至能感到能量在皮肤上爬。"
  },
  {
    "base": "08621",
    "baseName": "古老者之城",
    "actId": "08625",
    "actName": "错综复杂之城(版本二)",
    "stage": 1,
    "clues": 0,
    "text": "[action]花费2个[elder_thing]钥匙：请记住队伍“研究了古老者的历史”。\n[action]花费2个[cultist]钥匙：请记住队伍“发现了隐藏的力量”。\n<b>目标</b> - 如果队伍“研究了古老者的历史”且“发现了隐藏的力量”，推进场景。",
    "backText": "将放在一边的<i>冰中生物</i>遭遇组和遭遇弃牌库混洗入遭遇牌库。\n你知道去地下城市的通路。揭示隐秘隧道。\n在混乱袋里加入1个[frost]标记。",
    "flavor": "这是一生难得的发现。戴尔的报告是真的——全部内容都是。你必须探索这个异星文明，以便了解更多……"
  },
  {
    "base": "08621",
    "baseName": "古老者之城",
    "actId": "08626",
    "actName": "错综复杂之城(版本三)",
    "stage": 1,
    "clues": 0,
    "text": "[action]花费2个[tablet]钥匙：请记住队伍“了解了修格斯的起源”。\n[action]花费2个[cultist]钥匙：请记住队伍“发现了隐藏的力量”。\n<b>目标</b> - 如果队伍“了解了修格斯的起源”且“发现了隐藏的力量”，推进场景。",
    "backText": "将放在一边的<i>修格斯</i>遭遇组和遭遇弃牌库混洗入遭遇牌库。\n你知道去地下城市的通路。揭示隐秘隧道。\n按玩家顺序，每位调查员抽取遭遇牌库顶的1张卡牌。",
    "flavor": "这是一生难得的发现。戴尔的报告是真的——全部内容都是。你必须探索这个异星文明，以便了解更多……"
  },
  {
    "base": "08621",
    "baseName": "古老者之城",
    "actId": "08628",
    "actName": "追寻未知(版本二)",
    "stage": 2,
    "clues": 0,
    "text": "[action]花费2个[tablet]钥匙：每位调查员查找各自牌库，找出所有忒咳哩-哩弱点，将这些弱点混洗入忒咳哩-哩牌库，然后混洗各自牌库。\n<b>目标</b> - 如果每位没有被击败的调查员都在隐秘隧道，且隐秘隧道没有线索，推进场景。",
    "backText": "<b>(→结局1)</b>",
    "flavor": "在这个由结冰的街道和巨大建筑构成的庞大网络某处，有一个通往宏伟山脉底下的地下城市的古老大门。如果你想了解更多的话，你必须找到它……"
  },
  {
    "base": "08621",
    "baseName": "古老者之城",
    "actId": "08629",
    "actName": "追寻未知(版本三)",
    "stage": 2,
    "clues": 0,
    "text": "<b>强制</b> - 在一个[[修格斯]]或[[精英]]敌人进入一个地点时：击败该地点的所有[[古老者]]敌人。\n[action]花费2个[elder_thing]钥匙：从混乱袋里移除所有[elder_thing]标记。\n<b>目标</b> - 如果每位没有被击败的调查员都在隐秘隧道，且隐秘隧道没有线索，推进场景。",
    "backText": "<b>(→结局1)</b>",
    "flavor": "在这个由结冰的街道和巨大建筑构成的庞大网络某处，有一个通往宏伟山脉底下的地下城市的古老大门。如果你想了解更多的话，你必须找到它……"
  },
  {
    "base": "10651",
    "baseName": "山谷的命运",
    "actId": "10658",
    "actName": "山谷的命运(版本二)",
    "stage": 3,
    "clues": 3,
    "text": "[action]选择并弃掉你1张手牌：<b>谈判</b>。检定[willpower]或[intellect](3)。如果你检定成功，抽取你地点底下敌人面朝上的[[居民]]卡牌。你可以花费1[per_investigator]个线索以使其以横置状态放置入场。\n<b>目标</b> - 如果地点底下及场上都没有[[居民]]敌人，调查员可以共同花费所需的线索以推进。",
    "backText": "<b>(→结局3)</b><i>(第67页)</i>。",
    "flavor": "你得跟狂乱的居民讲讲道理……或者打醒他们。"
  },
  {
    "base": "10651",
    "baseName": "山谷的命运",
    "actId": "10659",
    "actName": "山谷的命运(版本三)",
    "stage": 3,
    "clues": 0,
    "text": "[action]花费X[per_investigator]个线索：在你的地点放置X资源，作为引线(你可以花费5资源，或弃掉一个你控制的[[道具]]支援，以放置额外1引线)。\n[action]如果你的地点的引线数量大于等于其隐藏值，移除其所有引线：抽取1张放在一边的“着火了！”诡计。(团队每个地点仅限一次。)\n<b>目标</b> - 在一轮结束时，如果场上有5张“着火了！”，立即推进。",
    "backText": "<b>(→结局4)</b><i>(第67页)</i>。",
    "flavor": "你要想阻止这一切，唯一的希望就是烧掉这座该死的岛，岛上的一切。"
  },
  {
    "base": "10651",
    "baseName": "山谷的命运",
    "actId": "10660",
    "actName": "山谷的命运(版本四)",
    "stage": 3,
    "clues": 0,
    "text": "[action]如果达成下列至少5项(<i>调查员找到了汽油</i>、<i>调查员找到了希奥的卡车</i>、<i>前路已通</i>、<i>勘察笔记已找回</i>、<i>伯蒂逃走</i>、 <i>已找到样本</i>)：<b>撤退</b>。你逃出了山谷。\n<b>目标</b> - 逃命！如果所有未被击败的调查员都已撤退，推进。",
    "backText": "<b>(→结局5)</b><i>(第67页)</i>。",
    "flavor": "你必须逃出生天！"
  },
  {
    "base": "03200",
    "baseName": "真相幻影",
    "actId": "03205",
    "actName": "巴黎阴谋(版本二)",
    "stage": 1,
    "clues": 2,
    "text": "<b>目标</b> - 花费所需数量的线索以推进场景。\n<b>目标</b> - 当一轮结束时，如果场上有至少3个毁灭标记，推进场景。",
    "backText": "<b>如果你花费线索以推进场景：</b>\n<blockquote><i>你之前听到的风琴演奏始终萦绕在你的心头。无论你走到哪里，这和弦声在你脑中反复演奏，折磨着你。你始终感觉有人监视着自己。</i></blockquote>\n将放在一边的风琴手敌人生成在离所有调查员最远的地点，<i>(藐视绝望)</i>面朝上。推进到场景2a“暗影缠身”。\n<hr><b>否则：</b>\n<blockquote><i>你差点撞上一个高高的男子，他漆黑的外套和帽子与他苍白的肤色形成了鲜明的对照。他恶狠狠地看了你一眼，那是你见过最可怕，最致命的眼神。光是看到他就让你浑身发颤，他朝你步步逼近时，暗影都聚集到了他的脚下。</i></blockquote>\n每位调查员受到2点恐惧。\n将放在一边的风琴手敌人生成在调查员队长所在地点，<i>(藐视绝望)</i>面朝上。推进到场景2a“暗影缠身”。",
    "flavor": "你走出火车站，经过圣巴拿波教堂时，耳旁飘来一阵风琴声。这么晚了还在布道吗？这奔放奇特的和音扣紧了你的心弦，你不禁驻足倾听了片刻才继续上路。巴黎很大，而你手头的线索很少……"
  },
  {
    "base": "03316",
    "baseName": "卡城幽影",
    "actId": "03322a",
    "actName": "搜寻陌生人(版本二)",
    "stage": 2,
    "clues": 0,
    "text": "每位调查员均不能发现线索。\n苍白面具下的男子除因其[action]能力外不能被击败。\n<b>目标</b> - 在苍白面具下的男子将要因其[action]能力被击败时，推进场景。",
    "backText": "将放在一边的哈斯塔<i>(黄衣之王)</i>敌人放置入场，放在场景牌库旁。直到冒险结束，哈斯塔视为在场，但不在任何地点上。将苍白面具下的男子从游戏中移除。",
    "flavor": "现在，终于该去与陌生人正面对质，彻底弄清他的身份和一切真相。"
  },
  {
    "base": "03316",
    "baseName": "卡城幽影",
    "actId": "03323a",
    "actName": "搜寻陌生人(版本三)",
    "stage": 2,
    "clues": 0,
    "text": "每位调查员均不能发现线索。\n苍白面具下的男子除因伤害外不能被击败。\n<b>目标</b> - 在苍白面具下的男子将要因伤害被击败时，推进场景。",
    "backText": "将放在一边的哈斯塔<i>(卡尔克萨领主)</i>敌人生成在苍白面具下的男子所在地点。将苍白面具下的男子从游戏中移除。",
    "flavor": "现在，终于该去与陌生人正面对质，彻底弄清他的身份和一切真相。"
  },
  {
    "base": "03159",
    "baseName": "邪秽誓约",
    "actId": "03165",
    "actName": "真正可怕的人(版本二)",
    "stage": 2,
    "clues": 0,
    "text": "忽略[[阿卡姆疯人院]]地点未揭示面上的文字。\n<b>目标</b> - 找到关着丹尼尔·契斯特菲尔德的病人拘禁室地点。<i>(要推进场景时，你会收到指示)。</i>",
    "backText": "将放在一边的丹尼尔·契斯特菲尔德(敌人面朝上)生成在病人拘禁室<i>(丹尼尔的囚室)</i>。",
    "flavor": "丹尼尔和其他一些最危险的病人都被关在地下室的禁闭区里。现在你手握地下室钥匙，可以前去一探究竟了。"
  },
  {
    "base": "52034",
    "baseName": "重返邪秽誓约",
    "actId": "52036",
    "actName": "真正可怕的人(版本四)",
    "stage": 2,
    "clues": 0,
    "text": "忽略[[阿卡姆疯人院]]地点未揭示面上的文字。\n<b>目标</b> - 找到关着丹尼尔·契斯特菲尔德的病人拘禁室地点。<i>(要推进场景时，你会收到指示)。</i>",
    "backText": "选择位于病人拘禁室<i>(丹尼尔的囚室)</i>的一位调查员。将放在一边的丹尼尔·契斯特菲尔德卡牌(支援面朝上)放置入场，放到该调查员的控制之下。然后，将放在一边的根除疗法诡计卡附属到丹尼尔·契斯特菲尔德。\n将遭遇弃牌堆和场景牌库底下的每张敌人洗入遭遇牌库。",
    "flavor": "丹尼尔和其他一些最危险的病人都被关在地下室的禁闭区里。现在你手握地下室钥匙，可以前去一探究竟了。"
  },
  {
    "base": "05238",
    "baseName": "聚合幻灭",
    "actId": "05244",
    "actName": "迷雾彼端(版本二)",
    "stage": 3,
    "clues": 0,
    "text": "[fast]在一个<b>阵法</b>行动期间，花费1个线索：本次技能检定难度降低2点。\n<b>目标</b> - 如果场上每个未访之岛地点均已翻开，且每个此类地点的火盆均未点燃，推进场景。",
    "backText": "揭示灵怪陷阱地点。将位于未访之岛地点的每位调查员移动到灵怪陷阱。\n将所有[cultist]标记从混乱袋中移除<i>(不论是否被封印在场上的卡牌上)</i>，直到剧本结束。",
    "flavor": "你接近了封印仪式的场地。几个火盆早已点燃，启动了陷阱。为了击破包围圈，你得按顺序熄灭所有火盆。"
  },
  {
    "base": "05238",
    "baseName": "聚合幻灭",
    "actId": "05245",
    "actName": "迷雾彼端(版本三)",
    "stage": 3,
    "clues": 0,
    "text": "[fast]在一个<b>阵法</b>行动期间，花费1个线索：本次技能检定难度降低2点。\n<b>目标</b> - 如果场上每个未访之岛地点均已翻开，且每个此类地点的火盆均未点燃，推进场景。",
    "backText": "揭示灵怪陷阱地点。将位于未访之岛地点的每位调查员移动到灵怪陷阱。\n将放在一边的1张秘社新信徒敌人生成在灵怪陷阱(如果游戏中有3到4位调查员，改为2张)。将放在一边的<i>银暮秘社</i>遭遇组的剩余卡牌和遭遇弃牌堆一起洗入遭遇牌库。\n检查剧本日志。如果<i>约瑟夫依然健在</i>，将放在一边的约瑟夫·梅吉尔敌人生成在灵怪陷阱。在本局游戏剩余时间里，调查员不能与约瑟夫·梅吉尔<b>谈判</b>。",
    "flavor": "你接近了封印仪式的场地。几个火盆早已点燃，启动了陷阱。为了击破包围圈，你得按顺序熄灭所有火盆。"
  },
  {
    "base": "05238",
    "baseName": "聚合幻灭",
    "actId": "05246",
    "actName": "迷雾彼端(版本四)",
    "stage": 3,
    "clues": 0,
    "text": "[fast]在一个<b>阵法</b>行动期间，花费1个线索：本次技能检定难度降低2点。\n<b>目标</b> - 如果场上每个未访之岛地点均已翻开，且每个此类地点的火盆均未点燃，推进场景。",
    "backText": "揭示灵怪陷阱地点。将位于未访之岛地点的每位调查员移动到灵怪陷阱。\n将放在一边的<i>银暮秘社</i>遭遇组和遭遇弃牌堆一起洗入遭遇牌库。\n查看剧本日志。如果<i>约瑟夫依然健在</i>，将放在一边的约瑟夫·梅吉尔敌人生成在灵怪陷阱。在本局游戏剩余时间里，调查员不能与约瑟夫·梅吉尔<b>谈判</b>。",
    "flavor": "你接近了封印仪式的场地。几个火盆早已点燃，启动了陷阱。为了击破包围圈，你得按顺序熄灭所有火盆。"
  },
  {
    "base": "11612",
    "baseName": "远古宫廷",
    "actId": "11618",
    "actName": "逃离高塔(版本二)",
    "stage": 2,
    "clues": 0,
    "text": "[action]如果你位于东前厅：<b>撤退</b>。\n    [action]花费1[per_investigator]个线索：弃掉遭遇牌库顶5张卡牌(如果只有1位调查员，则改为弃掉8张卡牌)。抽取1张以此效果弃掉的[[字符]]卡牌。然后，依次抽取每张以此效果弃掉的[[征兆]]卡牌。\n    <b>目标</b> – 如果所有幸存的调查员都撤退，推进。",
    "backText": "<b>(→结局2)</b><i>(第31页)</i>。",
    "flavor": "你唯一的希望就是找到遗物，如果真能的话，还得赶在整座塔在你周围倒塌前逃出去！"
  },
  {
    "base": "06247",
    "baseName": "无归之地",
    "actId": "06251",
    "actName": "进入地下世界(版本二)",
    "stage": 1,
    "clues": 0,
    "text": "<b>强制</b> - 击败带有线索的敌人后：控制该敌人的所有线索。\n<b>目标</b> - 找到理查德·厄普顿·皮克曼。<i>(要推进场景时，你会收到指示)</i>。",
    "backText": "选择一位调查员控制放在一边的理查德·厄普顿·皮克曼剧情支援。本场冒险剩余时间内，如果理查德·厄普顿·皮克曼离场，将其从游戏中移除。\n将放在一边的每张[[山谷]]地点放置入场。\n找出<i>恐惧打击</i>遭遇组的每张卡牌(即便它们位于场外)。将其从游戏中移除。\n将放在一边的<i>恐怖谷</i>与<i>夜魇</i>遭遇组和遭遇弃牌堆一同混洗入遭遇牌库。",
    "flavor": "你已经顺利来到幻梦境，但眼前的情景却和你预想的完全不同。你处在地下世界，你需要花些功夫，弄明白自己在这险境之中所处的方位。"
  },
  {
    "base": "07311",
    "baseName": "暗潮之下",
    "actId": "07317",
    "actName": "深海之城(版本二)",
    "stage": 2,
    "clues": 0,
    "text": "<b>目标</b> - 重获深潜者的宝藏。如果达贡巢穴、海德拉巢穴和放置了紫色钥匙的财富宝库上都没有线索，推进。",
    "backText": "将本卡牌加入胜利区。\n- 如果场上有另一张场景卡牌，你可以选择继续游戏，以完成该场景卡牌上的目标；或者不完成该目标，立即进入<b>(→结局1)</b>。\n- 如果场上没有其他场景卡牌，进入<b>(→结局1)</b>。",
    "flavor": "你同意帮助哈珀特工完成任务，找到并带回伊哈·恩斯雷的无穷宝藏。鬼知道政府要这些宝藏干什么……"
  },
  {
    "base": "07311",
    "baseName": "暗潮之下",
    "actId": "07318",
    "actName": "深海之城(版本三)",
    "stage": 2,
    "clues": 0,
    "text": "<b>目标</b> - 摧毁容纳深潜者财富的宝库。如果达贡和海德拉上各有至少4[per_investigator]伤害，推进。",
    "backText": "将本卡牌加入胜利区。\n- 如果场上有另一张场景卡牌，你可以选择继续游戏，以完成该场景卡牌上的目标；或者不完成该目标，立即进入<b>(→结局1)</b>。\n- 如果场上没有其他场景卡牌，进入<b>(→结局1)</b>。",
    "flavor": "你拒绝成为政府阴谋的棋子。但你也不想哈珀特工受伤。你告诉她趁着还能的时候快跑，她咒骂着溜了。现在你有了全新的目标——将伊哈·恩斯雷的财富沉入深海，使其再也不能用于为害人类。"
  },
  {
    "base": "09591",
    "baseName": "疯星乱舞",
    "actId": "09597",
    "actName": "一失足(版本二)",
    "stage": 1,
    "clues": 2,
    "text": "<b>强制</b> - 当敌军阶段结束时：对月下餐厅的调查员造成总计X点伤害，自由分配。X为阴影中敌人的数量。\n[reaction]在[[同志会]]敌人受到任意数量的伤害后：在月下餐厅发现该数量一半的线索(向下取整)。",
    "backText": "将遭遇弃牌堆和放在一边的每张[[域外]]敌人洗入遭遇牌库。\n如果德西德柔·戴佳多·欧瓦瑞兹不在阴影中，将他返回阴影中，并结算他的隐匿关键词。\n将放在一边的每张[[哈瓦那]]地点放置入场。\n拿取场上每张隐匿迷你卡牌并混洗，在除月下餐厅的地点中，尽可能平均地分发。",
    "flavor": "看来谈判终究没什么用。"
  },
  {
    "base": "09591",
    "baseName": "疯星乱舞",
    "actId": "09598",
    "actName": "一失色(版本二)",
    "stage": 2,
    "clues": 0,
    "text": "[action]你所在地点的调查员共同将自己控制的线索放在此地点的一个[[同志会]]敌人上，放置的数量等于该敌人的剩余生命值：<b>谈判</b>。你洞察了些许当前的情况。移除该敌人所有的毁灭标记并自动躲避它。\n[action]：<b>撤退</b>。<i>“我们不是有过交易吗？！”</i>你趁着为时未晚溜出了这座城市。\n<b>目标</b> - 查明这些人为什么要追杀你。如果场上的敌人上总计有4[per_investigator]个线索，推进。",
    "backText": "揭示场上每张隐匿迷你卡牌。每揭示一张敌人的迷你卡牌，就将该敌人从阴影中移动到此地点。然后，将每张隐匿迷你卡牌放在一边，位于场外。<i>(FAQ v2.1)</i>\n重整德西德柔·戴佳多·欧瓦瑞兹敌人，移除他的所有标记，弃掉他的所有附属。将放在一边的另一张德西德柔·戴佳多·欧瓦瑞兹敌人生成在同一地点，将两个敌人混洗至无法分辨。\n移除场上每个敌人的所有线索。以此方式从敌人上每移除一个线索，治愈该敌人的1点伤害。",
    "flavor": "无论你到哪里，德西和手下都紧追不舍，发起攻击！但这是为什么？"
  },
  {
    "base": "09635",
    "baseName": "战争疮痍",
    "actId": "09640",
    "actName": "惊弓之鸟(版本二)",
    "stage": 1,
    "clues": 0,
    "text": "<b>目标</b> - 如果暗红骑士被击败，或如果调查员控制了法罗斯之光，推进。",
    "backText": "<b>如果调查员控制了法罗斯之光：</b>\n<blockquote><i>你安安全全地踏进了之前与同志会碰面的办公室，撬开了藏宝柜。里面闪耀的一缕微光未受侵扰。你将钥匙从安放之处一把拿起，趁着骑士的手下还没追来，赶紧溜了。</i></blockquote>\n<b>(→结局2)</b><i> (第42页)</i>。<hr><b>如果调查员击败了暗红骑士：</b>\n<blockquote><i>“蠢货。”骑士按住自己一侧说道，“你不明白吗？我们是人类最后的依靠了。没有我们……”他几个护卫突然闯了进来，打断了你们，但也已经来不及阻止你了。他们没有与你对抗，而是将自己的头目带到安全的地方。“你会为这付出代价的。”老人给护送出了屋子，一路上咳嗽不停。“我们都会付出代价的。”</i></blockquote>\n<b>(→结局2)</b><i> (第42页)</i>。",
    "flavor": "“证券交易所就是他们的行动基地。”西里特工在你们动手前总结道，“要想对付同志会，就先得摧毁散落全城的钥匙节点。不然，我们是没机会的。”\n你点点头，回想起暗红骑士之前告诉你的事情。要是你能找到并摧毁这些节点，就能再次进入证券交易所。"
  },
  {
    "base": "09635",
    "baseName": "战争疮痍",
    "actId": "09641",
    "actName": "惊弓之鸟(版本三)",
    "stage": 1,
    "clues": 0,
    "text": "<b>目标</b> - 如果深红斗篷的恶兽被击败，或如果调查员控制了法罗斯之光，推进。",
    "backText": "<b>如果调查员控制了法罗斯之光：</b>\n<blockquote><i>你在墓穴间小心前行，寻找恶兽将法罗斯之光藏在何处。最终，你找到一条隐秘的通道，通往城市底下更深处的坟墓。里面有座精美的石棺，裂隙间发出幽幽蓝光，预示了里面藏着什么。你推开棺盖，夺回了里面的钥匙，赶在恶兽发现你的所作所为之前溜走了。</i></blockquote><hr><b>如果调查员击败了深红斗篷的恶兽：</b>\n<blockquote><i>恶兽的哀嚎颇为可怕。它逃走了，留下一阵难闻的血迹。你可以继续追击，但你要找的东西还藏在墓穴深处。此外，你也担心这样的困兽可能十分危险……</i></blockquote><hr><b>无论是上述何种情况：</b>\n检查剧本日志。\n- <i>如果特别小组与暗红骑士达成交易</i>，<b>(→结局5)</b><i> (第43页)</i>。\n- <i>如果特别小组帮助西里特工</i>，<b>(→结局6)</b><i> (第43页)</i>。",
    "flavor": "恶兽躲在城中某处的巢穴里，派出信徒血染街道，绑架受害者以作美餐。要是你想阻止这场屠杀，就得先摧毁散落全城的钥匙节点，这些节点保护着恶兽的巢穴。只有这样，你才能夺回遭窃的钥匙，将恶兽赶出亚历山大。"
  },
  {
    "base": "09694",
    "baseName": "钥匙议会",
    "actId": "09699",
    "actName": "秘密与谎言(版本二)",
    "stage": 1,
    "clues": 0,
    "text": "神话阶段期间，不从遭遇牌库抽取卡牌。\n<b>目标</b> - 等你准备好域外之行的时候就出发。当任意一轮结束时，如果所有调查员都在同一地点，则可以推进。越快越好。<i>(提示——在密谋推进时，你会被强制自动推进。)</i>",
    "backText": "将密谋1a从游戏中移除，将上面所有的毁灭标记移动到密谋2a上。将所有地点从游戏中移除。<i>(调查员在此过程期间没有被击败。这些地点的其他敌人和附属都被弃掉，隐匿迷你卡牌则放到一边。)</i>\n将万千纠结之塔、悖逆重力之阶、睥睨众生之巅地点放置入场，成一竖列，其中睥睨众生之巅在顶部，而万千纠结之塔在底部。拿取异界牌库顶的3张卡牌，放入阴影中，从左到右排成一行。拿取3张残骸之城迷你卡牌和X张诱饵，其中X等于密谋2a上的毁灭标记数。正面朝下混洗，环绕万千纠结之塔左、右、下，尽可能平均地分发。\n将每位调查员放到万千纠结之塔，将戴红手套的男子敌人放到睥睨众生之巅。将放一边的其他每张[[同志会]]敌人洗入遭遇牌库。<i>(注意：从现在起，神话阶段期间如常从遭遇牌库抽取卡牌。)</i>",
    "flavor": "你在离开前，还有最后一次机会探索红色同志会的藏身处。但时间不等人！"
  },
  {
    "base": "09694",
    "baseName": "钥匙议会",
    "actId": "09700",
    "actName": "秘密与谎言(版本三)",
    "stage": 1,
    "clues": 2,
    "text": "戴红手套的男子获得隐匿1[per_investigator]且不能受到伤害。\n<b>目标</b> - 当一轮结束时，如果所有调查员都与戴红手套的男子在同一地点，则可以共同花费所需数量的线索以推进。",
    "backText": "将所有地点从游戏中移除。<i>(调查员在此过程期间没有被击败。这些地点的其他敌人和附属都被弃掉，隐匿迷你卡牌则放到一边。)</i>\n将万千纠结之塔、悖逆重力之阶、睥睨众生之巅地点放置入场，成一竖列，其中睥睨众生之巅在顶部，而万千纠结之塔在底部。\n拿取异界牌库顶的3张卡牌，放入阴影中，从左到右排成一行。\n拿取3张残骸之城迷你卡牌，正面朝下混洗，环绕万千纠结之塔左、右、下摆放。\n将每位调查员放到万千纠结之塔，将戴红手套的男子敌人放到睥睨众生之巅。",
    "flavor": "域外来客攻击了红色同志会的老巢！只有一人能告诉你答案。你必须找到“戴红手套的男子”——或者他皮下的实体——跟回他来的世界。"
  }
];
  V.forEach(function (v, i) {
    var base = E.SCENARIOS["oa_" + v.base];
    if (!base) return;
    var key = "oa_v_" + v.actId;
    var old = base.act.find(function (a) { return Number(a.stage) === v.stage; }) || base.act[base.act.length - 1];
    var altDef = {
      stage: v.stage,
      cardId: v.actId,
      label: "第" + v.stage + "幕 · " + v.actName,
      clues: v.clues == null ? old.clues : v.clues,
      text: v.text,
      advanceText: v.backText,
      flavor: v.flavor
    };
    ["cluesPerInvestigator", "groupClues", "groupAt", "payAtEnter", "enter", "enterAll", "autoAdvance", "requiresFlag", "requiresText", "resolution", "resolutionTitle", "action"].forEach(function (k) {
      if (old[k] !== undefined) altDef[k] = old[k];
    });
    var acts = base.act.map(function (a) { return Number(a.stage) === v.stage ? altDef : a; });
    var all = (base.actAll || base.act).slice();
    var at = all.findIndex(function (a) { return a.cardId === v.actId; });
    if (at >= 0) all[at] = altDef;
    else all.push(altDef);
    var sc = Object.assign({}, base, {
      id: key,
      key: key,
      locations: JSON.parse(JSON.stringify(base.locations || {})),
      encounters: JSON.parse(JSON.stringify(base.encounters || [])),
      agenda: JSON.parse(JSON.stringify(base.agenda || [])),
      boss: base.boss ? JSON.parse(JSON.stringify(base.boss)) : null,
      scenarioId: v.actId,
      name: base.name + " · " + v.actName,
      subtitle: (base.subtitle || base.name) + " / " + v.actId,
      chapter: (base.chapter || base.name) + " · 官方版本",
      order: (Number(base.order) || 100) + (i + 1) / 1000,
      fidelity: base.fidelity || "auto",
      officialBranchOf: (base.key || ("oa_" + v.base)),
      variantActId: v.actId,
      branchActId: v.actId,
      standalone: true,
      variantActName: v.actName,
      act: acts,
      actAll: all,
      next: null,
      how: (base.how || "") + " 当前使用官方替代幕卡 " + v.actId + "《" + v.actName + "》。",
      intro: v.flavor || base.intro
    });
    var o = {}; o[key] = sc;
    E.registerContent({ scenarios: o });
  });

  /* 毁灭之地变体：进入哨兵峰推进，并按官方背面放置赛斯·毕晓普 */
  ['oa_v_02279', 'oa_v_02280'].forEach(function (key) {
    var sc = E.SCENARIOS[key];
    if (!sc || !Array.isArray(sc.act)) return;
    var vid = key.replace('oa_v_', '');
    var vAct = sc.act.filter(function (a) { return Number(a.stage) === 2; })[0];
    if (vAct) vAct.autoAdvance = { enter: '02284' };
    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.hooks.actAdvanced = function (state, payload) {
      if (!payload || payload.stage !== 3 || state.phase === 'ended') return;
      var spawned = E.helpers.spawnEnemy(state, 'silas2', '02284');
      if (spawned && vid === '02280') {
        spawned.health = Math.max(1, (Number(spawned.maxHealth) || Number(spawned.health) || 1) - 1);
        E.helpers.log(state, '赛斯·毕晓普带着伤在哨兵峰等着你们（02280 版本）。');
      } else if (spawned && vid === '02279') {
        E.helpers.log(state, '赛斯·毕晓普在哨兵峰等着你们（02279 版本）。');
      }
    };
  });

  /* 钥匙议会版本二：神话阶段不抽遭遇；轮末全员同地点即可推进第一幕 */
  (function () {
    var sc = E.SCENARIOS.oa_v_09699;
    if (!sc) return;
    sc.skipMythosEncounter = true;
    sc.hooks = Object.assign({}, sc.hooks || {});
    var baseAbilities = sc.locationAbilitiesFor;
    sc.locationAbilitiesFor = function (state, loc, inv) {
      var list = baseAbilities ? baseAbilities(state, loc, inv) : [];
      return (list || []).filter(function (a) { return !/召集钥匙议会/.test(String(a.label || '')); });
    };
    sc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended' || state.act.stage !== 1) return;
      var living = (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
      if (!living.length) return;
      var loc = living[0].location;
      if (living.every(function (p) { return p.location === loc; })) {
        E.helpers.log(state, '钥匙议会同意出发，域外之行开始。');
        E.helpers.advanceAct(state);
      }
    };
  })();

  /* ------------------------------------------------------------------ */
  /* 远古宫廷 · 逃离高塔（版本二 / 东侧远征） 11618                     */
  /* 官方指南第 29-31 页：大升降机四层、淹没档案库、东侧起点与结局 2。 */
  /* ------------------------------------------------------------------ */
  (function () {
    var sc = E.SCENARIOS.oa_v_11618;
    if (!sc || !sc.locations) return;
    var R = {
      west: 'oa_11612_11619', east: 'oa_11612_11620', catwalks: 'oa_11612_11621',
      lift: 'oa_11612_11622', altar: 'oa_11612_11623'
    };
    var ARCHIVES = ['oa_11612_11624', 'oa_11612_11625', 'oa_11612_11626',
      'oa_11612_11627', 'oa_11612_11628', 'oa_11612_11629'];
    var LEVEL4 = [R.catwalks, null, ARCHIVES[0]];
    var LEVEL3 = [ARCHIVES[1], null, ARCHIVES[2]];
    var LEVEL2 = [ARCHIVES[3], null, ARCHIVES[4]];
    var LEVEL1 = [R.west, null, R.east, R.altar];
    var LEVELS = { 1: LEVEL1, 2: LEVEL2, 3: LEVEL3, 4: LEVEL4 };

    E.ENEMIES.p4RoyGiant = E.ENEMIES.p4RoyGiant || {
      key: 'p4RoyGiant', cardId: '11635', name: '巨型霸王',
      fight: 3, evade: 3, health: 6, damage: 2, horror: 0,
      massive: true, cannotMove: true, traits: '怪物. 异形. 精英',
      text: '庞大。巨型霸王得到+3[per_investigator]生命值且不能移动。'
    };

    function living(state) {
      return (state.players || []).filter(function (p) { return !p.defeated && !p.resigned; });
    }
    function totalClues(state) {
      return living(state).reduce(function (n, p) { return n + (Number(p.clues) || 0); }, 0);
    }
    function pay(state, need) {
      var left = Number(need) || 0;
      living(state).forEach(function (p) {
        if (left <= 0) return;
        var take = Math.min(left, Number(p.clues) || 0);
        p.clues -= take;
        left -= take;
      });
      return left <= 0;
    }
    function flood(loc) {
      return Math.max(0, Math.min(2, Number(loc && loc.flood) || 0));
    }
    function isGlyph(card) {
      return !!card && /11632|11633|11634/.test(String(card.key || ''));
    }
    function omen(card) {
      return !!card && /11636/.test(String(card.key || ''));
    }
    function glyphSkill(card) {
      if (/11633/.test(String(card.key || ''))) return 'combat';
      if (/11634/.test(String(card.key || ''))) return 'int';
      return 'will';
    }
    function glyphName(card) {
      return (card && card.name) || '字符';
    }
    function archive(loc) {
      if (!loc) return;
      loc.name = '残破的档案馆';
      loc.subname = '';
      loc.traits = '拉莱耶';
    }
    function place(state, id, level, col, inPlay) {
      var loc = state.locations[id];
      if (!loc) return;
      loc.inPlay = inPlay !== false;
      loc.revealed = true;
      loc.p4RoyLevel = level;
      loc.p4RoyCol = col;
      loc.links = [];
      loc.p4RoyGlyphs = loc.p4RoyGlyphs || [];
    }
    function relink(state) {
      Object.keys(sc.locations).forEach(function (id) {
        if (state.locations[id]) state.locations[id].links = [];
      });
      Object.keys(ARCHIVES).forEach(function (i) { archive(state.locations[ARCHIVES[i]]); });
      var level = Number(state.flags.p4RoyLiftLevel) || 1;
      var row = LEVELS[level] || LEVEL1;
      var left = row[0], right = row[2];
      if (left && right) {
        state.locations[R.lift].links = [left, right];
        state.locations[left].links = [R.lift];
        state.locations[right].links = [R.lift];
      }
      if (level === 1) {
        state.locations[R.east].links = [R.lift, R.altar];
        state.locations[R.altar].links = [R.east];
      }
    }
    function liftTest(state) {
      if (state.phase === 'ended') return;
      living(state).forEach(function (p) {
        if (p.location !== R.lift) return;
        E.helpers.runTestThen(state, 'agi', 2, Math.random, { inv: p }, function (ok) {
          if (!ok) E.helpers.takeDamage(state, p, 1, { direct: true });
        });
      });
    }
    function slide(state, dir) {
      var now = Number(state.flags.p4RoyLiftLevel) || 1;
      var next = Math.max(1, Math.min(4, now + (dir < 0 ? -1 : 1)));
      if (next === now) return false;
      state.flags.p4RoyLiftLevel = next;
      state.locations[R.lift].p4RoyLevel = next;
      E.helpers.log(state, '大升降机向' + (dir < 0 ? '下' : '上') + '滑到第 ' + next + ' 层。');
      relink(state);
      liftTest(state);
      return true;
    }
    function discardEncounter(state, n) {
      var enc = state.encounter = state.encounter || { deck: [], discard: [] };
      enc.deck = enc.deck || [];
      enc.discard = enc.discard || [];
      var out = [];
      for (var i = 0; i < n; i++) {
        if (!enc.deck.length) {
          if (!enc.discard.length) break;
          enc.deck = enc.discard.splice(0);
        }
        var card = enc.deck.pop();
        if (!card) break;
        enc.discard.push(card);
        out.push(card);
      }
      return out;
    }
    function attachGlyph(state, inv, card) {
      var loc = state.locations[inv.location];
      if (!loc) return;
      loc.p4RoyGlyphs = loc.p4RoyGlyphs || [];
      loc.p4RoyGlyphs.push(card);
      E.helpers.log(state, inv.name + '把' + glyphName(card) + '固定在' + loc.name + '。');
    }
    function drawOmen(state, inv, card) {
      var diff = 3 + ((Number(state.flags.p4RoyGlyphs) || 0) >= 10 ? 2 : 0);
      E.helpers.runTestThen(state, 'will', diff, Math.random, { inv: inv }, function (ok) {
        if (ok) return;
        var hasGlyph = Object.keys(state.locations).some(function (id) {
          return (state.locations[id].p4RoyGlyphs || []).length;
        });
        if (hasGlyph && !state.pendingChoice) {
          state.pendingChoice = {
            id: 'p4RoyOmen', inv: inv.id, invName: inv.name,
            title: '宇宙征兆', q: '将场上一张字符卡牌混洗回遭遇牌库，或受到1点直接恐惧并随机弃掉1张卡牌？',
            options: [
              { key: 'returnGlyph', label: '混洗1张字符回遭遇牌库' },
              { key: 'horror', label: '受1点直接恐惧并随机弃1张手牌' }
            ]
          };
          return;
        }
        E.helpers.takeHorror(state, inv, 1, { direct: true });
        if ((inv.hand || []).length) {
          var ix = Math.floor(Math.random() * inv.hand.length);
          var gone = inv.hand.splice(ix, 1)[0];
          (inv.discard = inv.discard || []).push(gone);
        }
        E.helpers.log(state, omen(card) ? '宇宙征兆压得你喘不过气。' : '征兆在脑海里炸开。');
      });
    }
    function act1Clues(state, inv) {
      var n = Math.max(1, living(state).length);
      if (totalClues(state) < n) return { ok: false, msg: '线索不足 ' + n };
      if (!pay(state, n)) return { ok: false, msg: '线索不足 ' + n };
      var cards = discardEncounter(state, living(state).length === 1 ? 8 : 5);
      var glyph = cards.filter(isGlyph)[0];
      if (glyph) {
        cards.splice(cards.indexOf(glyph), 1);
        attachGlyph(state, inv, glyph);
      }
      cards.filter(omen).forEach(function (card) { drawOmen(state, inv, card); });
      E.helpers.log(state, '你从崩落的档案里抽出' + cards.length + '张残页。');
      return { ok: true, text: '解读了遭遇牌堆中的档案。' };
    }
    function retreatEast(state, inv) {
      inv.resigned = true;
      E.helpers.log(state, inv.name + '从东前厅的圆形石板撤离高塔。');
      if (!living(state).length) {
        E.helpers.endGame(state, 'resign', '你们从高塔东侧的底座逃出，身后的拉莱耶宫廷在风暴里继续崩塌。（→结局2）');
      }
      return { ok: true, text: '已撤退' };
    }

    sc.start = R.catwalks;
    sc.startLabel = '东侧远征：从扭曲窄道进入';
    sc.canResign = false;
    sc.winOnFinalAct = false;
    sc.winText = '你们从塔顶的破口爬出，拉莱耶的风把整座宫廷的呻吟甩在身后。（→结局1）';
    sc.loseText = '塔楼在你们头顶合拢，远古宫廷把最后一页档案压回黑暗。';
    sc.how = '官方指南与卡面手工化（11618 / 东侧远征）：大升降机四层与左右连接、第一幕弃遭遇档案抽字符与征兆、'
      + '六张残破的档案馆随机移除一张、东侧初始淹没、第二幕东前厅撤退、巨型霸王与敏捷检定、结局2。';

    sc.agenda = [
      { stage: 1, cardId: '11614', label: '第1阶段 · 淹没的档案馆', doom: 6,
        text: '<b>强制</b> – 在你回合开始时，如果你位于完全淹没的地点，你奋力挣扎，求取空气：在你回合结束时，如果你在自己回合期间没有进入过未淹没或部分淹没的地点，受到5点直接伤害。',
        advanceText: '降低每个地点的淹没等级。将遭遇弃牌堆中每张[[征兆]]和[[字符]]卡牌混洗入遭遇牌堆。' },
      { stage: 2, cardId: '11615', label: '第2阶段 · 动荡的地基', doom: 8,
        text: '敌军阶段期间，每个地点视为与其上方和下方的地点连接。<b>强制</b> – 大升降机移动后：每位在大升降机的调查员必须检定[agility](2)。每位检定失败的调查员受到1点伤害。',
        advanceText: '每位尚未撤退的幸存调查员被击败并承受1点精神创伤。' }
    ];
    sc.act = [
      { stage: 1, cardId: '11616', label: '第1幕 · 巨人的阶梯', clues: 0, autoAdvance: false,
        text: '[action]花费1[per_investigator]个线索：弃掉遭遇牌库顶5张卡牌(如果只有1位调查员，则改为弃掉8张卡牌)。抽取1张以此效果弃掉的[[字符]]卡牌。然后，依次抽取每张以此效果弃掉的[[征兆]]卡牌。\n<b>目标</b> – 大升降机翻至其<i>(开启)</i>面后，立即推进。' },
      { stage: 2, cardId: '11618', label: '第2幕 · 逃离高塔(版本二)', clues: 0, autoAdvance: false,
        text: '[action]如果你位于东前厅：<b>撤退</b>。\n    [action]花费1[per_investigator]个线索：弃掉遭遇牌库顶5张卡牌(如果只有1位调查员，则改为弃掉8张卡牌)。抽取1张以此效果弃掉的[[字符]]卡牌。然后，依次抽取每张以此效果弃掉的[[征兆]]卡牌。\n    <b>目标</b> – 如果所有幸存的调查员都撤退，推进。',
        advanceText: '<b>(→结局2)</b><i>(第31页)</i>。' }
    ];
    sc.actAll = sc.act.slice();

    sc.hooks = Object.assign({}, sc.hooks || {});
    sc.hooks.setup = function (state) {
      state.flags.p4RoyElevatorOpen = false;
      state.flags.p4RoyGlyphs = 0;
      state.flags.p4RoyFloodStage = 1;
      state.flags.p4RoyLiftLevel = 4;
      state.flags.p4RoyLiftActive = false;
      state.flags.p4RoyFloodTokens = true;

      Object.keys(sc.locations).forEach(function (id) {
        var loc = state.locations[id];
        if (!loc) return;
        loc.inPlay = false;
        loc.revealed = true;
        loc.links = [];
        loc.flood = 0;
        loc.p4RoyGlyphs = [];
      });
      ARCHIVES.forEach(function (id) { archive(state.locations[id]); });
      place(state, R.catwalks, 4, 1, true);
      place(state, R.lift, 4, 2, true);
      place(state, R.west, 1, 1, true);
      place(state, R.east, 1, 3, true);
      place(state, R.altar, 1, 4, true);
      state.locations[R.lift].clues = 1;
      state.locations[R.lift].text = '大升降机不能移动，且与其左边和右边的地点相互连接。<b>强制</b> – 在本地点最后的线索被发现时：将大升降机翻面<i>(保留其所有的标记和附属)</i>。';

      var shuffled = ARCHIVES.slice();
      for (var i = shuffled.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = t;
      }
      var removed = shuffled.pop();
      state.flags.p4RoyArchiveRemoved = removed;
      place(state, shuffled[0], 4, 3, true);
      place(state, shuffled[1], 3, 1, true);
      place(state, shuffled[2], 3, 3, true);
      place(state, shuffled[3], 2, 1, true);
      place(state, shuffled[4], 2, 3, true);
      state.locations[removed].inPlay = false;

      // 东侧远征：第 1 层完全淹没，第 2 层部分淹没。
      [R.west, R.east, R.altar].forEach(function (id) { if (state.locations[id]) state.locations[id].flood = 2; });
      [shuffled[3], shuffled[4]].forEach(function (id) { if (state.locations[id]) state.locations[id].flood = 1; });
      relink(state);
      E.helpers.log(state, '东侧远征：海水已经灌满宫廷底层，扭曲窄道是唯一还能落脚的高处。');
    };
    sc.hooks.discoverClue = function (state, payload) {
      var loc = payload && payload.location;
      if (!loc || loc.id !== R.lift || state.flags.p4RoyLiftActive || state.phase === 'ended') return;
      if (Number(loc.clues) > 0) return;
      state.flags.p4RoyLiftActive = true;
      state.flags.p4RoyElevatorOpen = true;
      state.locations[R.lift].name = '大升降机（开启）';
      E.helpers.log(state, '大升降机的栅门轰然翻开，巨物从井底爬出。');
      if (state.act.stage === 1) E.helpers.advanceAct(state);
    };
    sc.hooks.actAdvanced = function (state, payload) {
      if (!payload || state.phase === 'ended' || payload.stage !== 2) return;
      var giant = E.helpers.spawnEnemy(state, 'p4RoyGiant', R.lift);
      if (!giant) return;
      var n = Math.max(1, (state.players || []).length);
      giant.maxHealth = giant.health = 6 + 3 * n;
      var atLift = living(state).filter(function (p) { return p.location === R.lift; })[0];
      if (atLift) {
        E.helpers.runTestThen(state, 'agi', 3, Math.random, { inv: atLift }, function (ok) {
          if (ok) {
            giant.exhausted = true;
            E.helpers.log(state, atLift.name + '及时跳开，巨型霸王被升降机卡住。');
          }
        });
      } else {
        E.helpers.log(state, '巨型霸王在无人看守的大升降机上醒来。');
      }
    };
    sc.hooks.agendaAdvanced = function (state, payload) {
      if (!payload || state.phase === 'ended') return;
      if (payload.stage === 2) {
        Object.keys(state.locations).forEach(function (id) {
          var loc = state.locations[id];
          if (loc && Number(loc.flood) > 0) loc.flood = Number(loc.flood) - 1;
        });
        var enc = state.encounter = state.encounter || { deck: [], discard: [] };
        var back = (enc.discard || []).filter(function (c) { return isGlyph(c) || omen(c); });
        enc.discard = (enc.discard || []).filter(function (c) { return !isGlyph(c) && !omen(c); });
        enc.deck = (enc.deck || []).concat(back);
        E.helpers.log(state, '水位退去，散落的字符与征兆重新沉回遭遇牌库。');
      }
      if (payload.stage >= 3) {
        living(state).forEach(function (p) {
          p.defeated = true;
          p.trauma = p.trauma || {};
          p.trauma.horror = (Number(p.trauma.horror) || 0) + 1;
        });
        E.helpers.endGame(state, 'lose', '整座拉莱耶升起，宫廷的影像灌进每个人的脑海；你们在石板地上失去了意识。');
      }
    };
    sc.hooks.roundEnd = function (state) {
      if (state.phase === 'ended' || Number(state.flags.p4RoyFloodStage) !== 1) return;
      living(state).forEach(function (p) {
        var loc = state.locations[p.location];
        if (loc && flood(loc) >= 2) {
          E.helpers.takeDamage(state, p, 5, { direct: true });
          E.helpers.log(state, p.name + '在灌满海水的档案库里没能及时换气。');
        }
      });
    };
    sc.hooks.enemyPhaseStart = function (state) {
      if (state.phase === 'ended' || Number(state.agenda.stage) !== 2) return;
      Object.keys(state.locations).forEach(function (id) {
        var a = state.locations[id];
        if (!a || !a.inPlay || !a.p4RoyLevel || a.p4RoyLevel <= 1) return;
        var b = null;
        Object.keys(state.locations).some(function (other) {
          var cand = state.locations[other];
          if (cand && cand.inPlay && cand.p4RoyLevel === a.p4RoyLevel - 1
            && cand.p4RoyCol === a.p4RoyCol && other !== id) { b = cand; return true; }
          return false;
        });
        if (b) {
          a.links = (a.links || []).concat([b.id]);
          b.links = (b.links || []).concat([a.id]);
        }
      });
    };
    sc.hooks.enemyPhaseEnd = function (state) {
      if (state.phase === 'ended') return;
      relink(state);
      var giant = (state.enemies || []).filter(function (e) {
        return e.key === 'p4RoyGiant' && e.health > 0;
      })[0];
      if (!giant || !state.locations[giant.location]) return;
      if (living(state).some(function (p) { return p.location === giant.location; })) return;
      (state.locations[giant.location].links || []).forEach(function (id) {
        living(state).filter(function (p) { return p.location === id; }).forEach(function (p) {
          E.helpers.takeHorror(state, p, 1, { direct: true });
          E.helpers.log(state, giant.name + '在隔壁的墙壁里翻动，' + p.name + '听见了不该有的声音。');
        });
      });
    };
    sc.hooks.choiceResolved = function (state, payload) {
      if (!payload) return;
      if (payload.id === 'p4RoyLiftExtra' && payload.choice === 'slideAgain') {
        var iv = (state.players || []).filter(function (x) { return String(x.id) === String(payload.inv); })[0];
        var need = Math.max(1, living(state).length);
        if (iv && totalClues(state) >= need && pay(state, need)) {
          var dir = (Number(state.flags.p4RoyLiftLevel) || 4) <= 1 ? 1 : -1;
          slide(state, dir);
        }
        return;
      }
      if (payload.id !== 'p4RoyOmen') return;
      var p = (state.players || []).filter(function (x) { return String(x.id) === String(payload.inv); })[0];
      if (!p) return;
      if (payload.choice === 'returnGlyph') {
        var found = null, locId = null;
        Object.keys(state.locations).forEach(function (id) {
          var list = state.locations[id].p4RoyGlyphs || [];
          if (!found && list.length) { found = list[0]; locId = id; }
        });
        if (found) {
          state.locations[locId].p4RoyGlyphs.shift();
          state.encounter.deck.push(found);
          E.helpers.log(state, '一张字符卡牌被混洗回遭遇牌库。');
          return;
        }
      }
      E.helpers.takeHorror(state, p, 1, { direct: true });
      if ((p.hand || []).length) {
        var ix = Math.floor(Math.random() * p.hand.length);
        var gone = p.hand.splice(ix, 1)[0];
        (p.discard = p.discard || []).push(gone);
      }
    };

    sc.locationAbilitiesFor = function (state, loc, inv) {
      var list = [];
      if (!loc || !inv) return list;
      if (state.act.stage === 1) {
        list.push({
          label: '行动：解读档案（共同1/人线索）', cost: 1,
          can: function (st) { return totalClues(st) < Math.max(1, living(st).length) ? '线索不足' : null; },
          use: function (st, iv) { return act1Clues(st, iv); }
        });
      }
      if (loc.id === R.lift) {
        if (state.flags.p4RoyLiftActive) {
          list.push({
            label: '行动：调查升降机（成功则滑动一层）', cost: 1,
            can: function () { return null; },
            use: function (st, iv) {
              E.helpers.runTestThen(st, 'int', Number(loc.shroud) || 2, Math.random, { inv: iv }, function (ok) {
                if (!ok) return;
                var dir = (Number(st.flags.p4RoyLiftLevel) || 4) <= 1 ? 1 : -1;
                slide(st, dir);
                if (totalClues(st) >= Math.max(1, living(st).length) && !st.pendingChoice) {
                  st.pendingChoice = {
                    id: 'p4RoyLiftExtra', inv: iv.id, invName: iv.name,
                    title: '大升降机（开启）', q: '是否再花1[per_investigator]个线索，多滑动一层？',
                    options: [
                      { key: 'slideAgain', label: '再滑动一层' },
                      { key: 'stop', label: '停在当前层' }
                    ]
                  };
                }
              });
              return { ok: true, text: '你扳动升降机的符号面板。' };
            }
          });
        } else {
          list.push({
            label: '行动：检查升降机（智力2）', cost: 1,
            can: function () { return null; },
            use: function (st, iv) {
              E.helpers.runTestThen(st, 'int', 2, Math.random, { inv: iv }, function (ok) {
                if (ok) E.helpers.gainClues(st, iv, 1);
              });
              return { ok: true, text: '你检查升降机的古代面板。' };
            }
          });
        }
      }
      var glyphs = (loc.p4RoyGlyphs || []);
      glyphs.forEach(function (card, ix) {
        list.push({
          label: '行动：翻译字符《' + glyphName(card) + '》（' + glyphSkill(card) + '3）', cost: 1,
          can: function () { return null; },
          use: function (st, iv) {
            E.helpers.runTestThen(st, glyphSkill(card), 3, Math.random, { inv: iv }, function (ok) {
              if (!ok) {
                E.helpers.takeHorror(st, iv, 1, { direct: true });
                return;
              }
              var list2 = loc.p4RoyGlyphs || [];
              var at = list2.indexOf(card);
              if (at >= 0) list2.splice(at, 1);
              st.flags.p4RoyGlyphs = (Number(st.flags.p4RoyGlyphs) || 0) + 1;
              st.victoryDisplay = st.victoryDisplay || [];
              st.victoryDisplay.push({ id: card.key, name: card.name || '字符', victory: 1, glyph: true });
              E.helpers.log(st, '字符被翻译（' + st.flags.p4RoyGlyphs + ' 个）。');
            });
            return { ok: true, text: '你描摹发光的字符。' };
          }
        });
      });
      if (state.act.stage === 2 && loc.id === R.east) {
        list.push({
          label: '行动：从东前厅撤退', cost: 1,
          can: function () { return null; },
          use: function (st, iv) { return retreatEast(st, iv); }
        });
      }
      return list;
    };
  })();
})();
