/* ==========================================================================
   宋器茶录 · 当代茶事（现代茶）数据
   包含：古今茶事对照 / 现代六大茶类与新茶饮冲泡汤色台 / 当代茶生活图景
   ========================================================================== */

export const ERA_COMPARISONS = [
  {
    id: "brewing",
    tab: "饮法之变",
    songTitle: "团茶碾末 · 七汤点茶",
    songSubtitle: "“吃茶”——连茶末与乳沫同饮",
    songDesc:
      "宋人将蒸青团饼炙干、碾碎、罗筛为极细茶粉，置入黑釉建盏中七次注汤，以茶筅高频击拂出如雪沫饽，甚至在雪沫上戏作水丹青。喝的是茶汤与细腻茶末融为一体的鲜醇浓滑。",
    modernTitle: "散茶撮泡 · 工夫与冷萃并行",
    modernSubtitle: "“品汤”——清饮叶香与多元萃取",
    modernDesc:
      "明清以后散茶成为主流，当代更演化出两大脉络：一是潮汕与文人茶席的盖碗工夫泡，讲究高温激发高香、快出水品清汤；二是年轻一代的低温冷萃、手冲冰滴与抹茶现点，让茶融入快节奏都市日常。",
    echo: "从点茶的绵密雪沫，到今天一杯绵柔奶盖与现刷抹茶拿铁，中国人对“茶沫脂香”的偏爱跨越千年。",
  },
  {
    id: "vessels",
    tab: "器物之变",
    songTitle: "建盏 · 汝窑温碗 · 汤瓶茶筅",
    songSubtitle: "重单色釉光与蓄温托白",
    songDesc:
      "宋代茶器围绕“斗茶比白”与“温汤候水”而生：深黑厚壁的建盏用来衬托白沫并保温，长流定窑汤瓶负责精准回环注水，老竹茶筅负责击拂起乳，件件服务于点茶仪轨。",
    modernTitle: "白瓷盖碗 · 紫砂壶 · 玻璃公道杯",
    modernSubtitle: "重聚香透色与轻便实用",
    modernDesc:
      "现代茶席以薄胎白瓷盖碗为“万能之器”，最宜还原各类散茶真香与汤色；紫砂壶以双气孔透气聚香，专为乌龙与普洱而生；高硼硅玻璃杯与随行冷萃瓶则让观叶赏汤变得轻盈日常。",
    echo: "无论宋代汝窑的天青，还是今日极简白瓷盖碗，东方茶器始终追求“器不夺茶，以简载味”。",
  },
  {
    id: "varieties",
    tab: "茶类之变",
    songTitle: "蒸青团饼 · 龙团凤饼",
    songSubtitle: "单一绿茶工艺的极致精工",
    songDesc:
      "宋代尚无红茶、乌龙与白茶的完整工艺体系，主流皆为福建建安进贡的蒸青研膏团茶（如小龙团、密云龙），极重采摘嫩度与压模精雕，茶汤色泽崇尚纯粹青白。",
    modernTitle: "六大茶类 · 风味光谱全开",
    modernSubtitle: "不发酵至后发酵的完整版图",
    songNote: "",
    modernDesc:
      "现代中国茶依据发酵程度确立了绿、白、黄、青（乌龙）、红、黑六大茶类：从龙井的鲜爽豆香、凤凰单丛的兰韵蜜香，到正山小种的松烟桂圆香与老普洱的陈醇木香，风味版图空前辽阔。",
    echo: "工艺从一脉蒸青开枝散叶为六大茶类，不变的是中国人对“山场水土与时令本味”的执着。",
  },
  {
    id: "spaces",
    tab: "空间之变",
    songTitle: "文人雅集 · 四般闲事",
    songSubtitle: "点茶、焚香、挂画、插花",
    songDesc:
      "吴自牧《梦粱录》称宋人生活美学为“四般闲事”。茶席常设于书斋竹林或瓦舍茶肆，既是士大夫斗茶赋诗的清赏雅事，也是汴京与临安街头最具烟火气的社交日常。",
    modernTitle: "围炉煮茶 · 城市茶空间",
    modernSubtitle: "松弛感社交与东方慢生活",
    modernDesc:
      "今天的茶空间褪去了拘谨：冬日三五好友炭火围炉烤橘煮老白茶，夏日手握一杯现萃轻乳茶或冷泡单丛穿行街巷；当代极简茶室则将宋画留白转译为原木、微水泥与自然光影。",
    echo: "千年前的临安茶肆与今天街角的新中式茶馆，安放的都是同一份“偷得浮生半日闲”的松弛。",
  },
];

export const MODERN_TEAS = [
  {
    id: "longjing",
    name: "明前龙井",
    category: "绿茶 · 不发酵",
    origin: "浙江杭州西湖产区",
    temp: "80°C – 85°C",
    ratio: "1 : 50（3g 茶 / 150ml 水）",
    time: "首泡约 30 秒，玻璃杯直泡",
    vessel: "高硼硅直身玻璃杯 / 盖碗",
    liquorTop: "#dfe6a8",
    liquorBottom: "#c5d178",
    liquorName: "嫩黄微碧",
    aroma: "嫩栗豆香、清鲜回甘",
    scene: "春日晨间独饮或案头阅读，观茶芽在玻璃杯中亭亭玉立、上下沉浮。",
  },
  {
    id: "yinzhen",
    name: "白毫银针",
    category: "白茶 · 微发酵",
    origin: "福建福鼎 / 政和",
    temp: "85°C – 90°C",
    ratio: "1 : 30（5g 茶 / 150ml 水）",
    time: "首泡 45 秒，逐泡延 15 秒",
    vessel: "薄胎白瓷盖碗",
    liquorTop: "#f3e5b5",
    liquorBottom: "#e2c87d",
    liquorName: "浅杏金黄",
    aroma: "毫香蜜韵、清甜如芦苇露",
    scene: "午后静坐或秋日微凉时节，自然萎凋保留了茶叶最接近阳光与鲜叶的清甜。",
  },
  {
    id: "dahongpao",
    name: "武夷岩茶",
    category: "乌龙茶 · 半发酵",
    origin: "福建武夷山丹霞岩谷",
    temp: "98°C – 100°C 沸水高冲",
    ratio: "1 : 15（8g 茶 / 120ml 水）",
    time: "前五泡 5–10 秒快出汤",
    vessel: "小口白瓷盖碗 / 朱泥壶",
    liquorTop: "#df8f3c",
    liquorBottom: "#b3561b",
    liquorName: "澄亮琥珀",
    aroma: "炭焙焙火香、幽兰果韵、岩骨花香",
    scene: "三五好友工夫茶对坐，沸水激发高香，品饮“岩韵”在唇齿间的层层回荡。",
  },
  {
    id: "xiaozhong",
    name: "正山小种",
    category: "红茶 · 全发酵",
    origin: "福建武夷山桐木关",
    temp: "90°C – 95°C",
    ratio: "1 : 30（5g 茶 / 150ml 水）",
    time: "首泡 15 秒，环壁轻注",
    vessel: "白瓷盖碗 / 骨瓷品茗杯",
    liquorTop: "#d45d2a",
    liquorBottom: "#932912",
    liquorName: "金圈琥珀红",
    aroma: "松烟桂圆干香、甜润绵柔",
    scene: "冬日暖室或搭配中式茶点，汤色红艳明亮，温润暖胃而不苦涩。",
  },
  {
    id: "puer",
    name: "云南熟普",
    category: "黑茶 · 后发酵",
    origin: "云南勐海 / 临沧古茶山",
    temp: "100°C 滚水润茶",
    ratio: "1 : 20（7g 茶 / 140ml 水）",
    time: "温润洗茶 1 道，出汤 10 秒起",
    vessel: "紫砂壶 / 陶壶煮饮",
    liquorTop: "#8f2c1c",
    liquorBottom: "#4c120b",
    liquorName: "宝石枣红",
    aroma: "陈香枣韵、米汤般稠滑",
    scene: "饭后消食或围炉煮茶，经岁月陈化后的醇厚汤感最抚慰人心。",
  },
  {
    id: "coldbrew",
    name: "冷萃茉莉",
    category: "当代冷泡 · 低温慢萃",
    origin: "广西横州茉莉 × 烘青绿茶",
    temp: "4°C 冰水冷藏慢萃",
    ratio: "1 : 100（5g 茶 / 500ml 水）",
    time: "冷藏静置 6–8 小时",
    vessel: "高硼硅冷萃玻璃瓶",
    liquorTop: "#e6e8b8",
    liquorBottom: "#cfd88d",
    liquorName: "清澈淡金绿",
    aroma: "清雅花香、几乎零苦涩、甘冽解暑",
    scene: "夏日通勤、自习室或户外漫步，低温大幅减少茶多酚苦涩析出，甜感凸显。",
  },
  {
    id: "matcha",
    name: "现点抹茶",
    category: "宋茶今韵 · 现刷茶饮",
    origin: "浙江径山 / 贵州铜仁遮阴茶园",
    temp: "75°C – 80°C 软水",
    ratio: "1 : 35（2g 抹茶 / 70ml 水）",
    time: "茶筅 W 字高频击拂 20 秒",
    vessel: "现代陶瓷茶碗 + 百本立茶筅",
    liquorTop: "#7da85c",
    liquorBottom: "#4c7432",
    liquorName: "翡翠凝乳绿",
    aroma: "海苔鲜甜、丰盈细密泡沫",
    scene: "宋代点茶在当代最直观的回响——既可清饮鲜爽，亦可注入鲜乳成为一杯中式抹茶拿铁。",
  },
];

export const MODERN_LIFESTYLES = [
  {
    name: "工夫盖碗",
    tag: "一器品百茶",
    desc: "由碗盖、碗身、碗托组成“天、地、人”三才杯。白瓷不吸香，聚散自如，是当代中国茶席普及度最高的核心茶器。",
    icon: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">
      <path d="M8 11c2.5-2.5 13.5-2.5 16 0" stroke-linecap="round"/>
      <circle cx="16" cy="7.5" r="1.5"/>
      <path d="M6 13c1 8 4.5 11.5 10 11.5S25 21 26 13H6Z"/>
      <path d="M4 25.5h24" stroke-linecap="round"/>
    </svg>`,
  },
  {
    name: "围炉煮茶",
    tag: "冬日松弛雅集",
    desc: "一方炭炉、一壶陈年老白茶或熟普，炉边慢烤红枣、柑橘与栗子。把宋代文人的围坐清赏，转译成当代年轻人的慢社交仪式。",
    icon: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">
      <path d="M9 17h14v6a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3v-6Z"/>
      <path d="M7 17h18" stroke-linecap="round"/>
      <path d="M12 13c0-2 1.5-3 1.5-5M16 13c0-2.5 1.5-3.5 1.5-6M20 13c0-2 1.5-3 1.5-5" stroke-linecap="round" opacity="0.75"/>
    </svg>`,
  },
  {
    name: "低温冷萃",
    tag: "都市轻盈茶事",
    desc: "摒弃滚水与繁复茶具，以冰水静候数小时慢萃出高甜低涩的清冽茶汤，让传统原叶茶无缝融入校园、办公与日常通勤。",
    icon: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">
      <path d="M11 6h10l1.5 18a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2L11 6Z"/>
      <path d="M10.2 15.5c3 1 8.6-1 11.6 0" opacity="0.75"/>
      <rect x="14" y="18" width="4" height="4" rx="0.6" transform="rotate(15 16 20)" opacity="0.7"/>
    </svg>`,
  },
  {
    name: "新中式茶饮",
    tag: "东方风味破圈",
    desc: "以原叶现萃茶底融合鲜乳、时令鲜果与轻盈雪顶，让凤庆滇红、鸭屎香单丛、径山抹茶走出茶城，成为新一代的日常饮品。",
    icon: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">
      <path d="M9 11h14l-1.5 14a2 2 0 0 1-2 1.8h-7a2 2 0 0 1-2-1.8L9 11Z"/>
      <path d="M10 11c0-3 2.5-5 6-5s6 2 6 5" opacity="0.8"/>
      <path d="M17.5 4l-2 14" stroke-linecap="round" opacity="0.75"/>
    </svg>`,
  },
];
