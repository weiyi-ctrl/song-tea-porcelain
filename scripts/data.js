/* ==========================================================================
   宋器茶录 · 器物与点茶典籍数据
   ========================================================================== */

export const KILN_VESSELS = [
  {
    id: "jian",
    tabLabel: "建窑 · 兔毫盏",
    name: "建窑黑釉兔毫盏",
    era: "北宋至南宋 · 福建建阳",
    image: "assets/images/hero-jian-bowl.jpg",
    imageAlt: "宋代建窑黑釉兔毫茶盏，盏内承盛细密乳白点茶沫饽",
    quote: "戏作小诗君勿笑，从来佳茗似佳人。兔毫紫瓯新，蟹眼清泉煮。",
    quoteSource: "宋 · 黄庭坚、蔡襄茶事题咏",
    description:
      "宋人尚斗茶，茶色贵白，唯有深邃乌黑的建盏最能映衬乳白茶沫。建窑含铁量极高的胎土在约一千三百度高温还原焰中析出铁结晶，沿釉面流淌成细密如兔毫般的银褐丝纹；盏壁厚实，既隔热不烫手，又蓄温持久，使茶汤久候不散。",
    glazeName: "乌金兔毫",
    glazeHex: "#2A2422",
    firingTemp: "约 1300°C 还原焰",
    dimensions: "口径 12.4 cm · 高 6.8 cm",
  },
  {
    id: "ru",
    tabLabel: "汝窑 · 天青温碗",
    name: "汝窑天青釉莲花式温碗",
    era: "北宋晚期 · 河南宝丰清凉寺",
    image: "assets/images/ru-celadon-bowl.jpg",
    imageAlt: "宋代汝窑天青釉莲花式温碗，釉面呈温润天青色并带细密冰裂开片",
    quote: "雨过天青云破处，这般颜色做将来。",
    quoteSource: "北宋御窑釉色典记",
    description:
      "汝窑位居宋代五大名窑之首，以玛瑙入釉，烧成失透而温润如玉的天青色。此式温碗作十瓣莲花状，本与注壶相配，盛注热水于碗中以温茶汤。釉面隐现蟹爪纹与鱼鳞开片，光线漫射而不刺目，正是宋代文人崇尚的“不饰雕琢、含光内敛”之境。",
    glazeName: "雨过天青",
    glazeHex: "#7A9994",
    firingTemp: "约 1220°C 弱还原",
    dimensions: "口径 16.2 cm · 高 10.4 cm",
  },
  {
    id: "ding",
    tabLabel: "定窑 · 白釉执壶",
    name: "定窑白釉刻花执壶",
    era: "北宋 · 河北曲阳涧磁村",
    image: "assets/images/ding-white-ewer.jpg",
    imageAlt: "宋代定窑白釉刻花执壶，胎体轻薄莹白，流口修长优雅",
    quote: "定州花瓷琢红玉。",
    quoteSource: "北宋 · 苏轼《试院煎茶》",
    description:
      "定窑以白瓷独步北方，釉色白中微泛象牙暖调，称为“粉定”。茶席执壶修颈曲流，出水如细线而断水利落，最宜点茶时精准控水注汤。器身以竹刀在半干胎体上划刻莲瓣暗纹，施透明釉后若隐若现，需在侧光下细品方见刀锋意趣。",
    glazeName: "牙白粉定",
    glazeHex: "#DDD7C9",
    firingTemp: "约 1280°C 氧化焰",
    dimensions: "通高 21.6 cm · 腹径 11.2 cm",
  },
  {
    id: "longquan",
    tabLabel: "龙泉窑 · 梅子青瓶",
    name: "龙泉窑梅子青釉弦纹瓶",
    era: "南宋 · 浙江龙泉大窑",
    image: "assets/images/longquan-celadon.jpg",
    imageAlt: "南宋龙泉窑梅子青釉弦纹长颈瓶与配盏，釉层厚润如翠玉",
    quote: "青如玉，明如镜，声如磬。",
    quoteSource: "明清瓷鉴追述南宋龙泉窑",
    description:
      "南宋龙泉窑以多次素烧叠釉工艺，将青瓷釉层增厚至数毫米，烧出翠润似初熟青梅的“梅子青”。茶席之上，一瓶清供插梅，一盏分茶共赏，釉面凝脂般的青翠与暗室墨色相映，为整场雅集奠定幽静清冽的基调。",
    glazeName: "梅子青釉",
    glazeHex: "#557A71",
    firingTemp: "约 1260°C 强还原",
    dimensions: "通高 23.8 cm · 足径 7.6 cm",
  },
];

export const DIANCHA_STEPS = [
  {
    ordinal: "一汤",
    name: "量茶受汤，调如融胶",
    stateTag: "调膏",
    classic: "《大观茶论》：量茶受汤，调如融胶。环注盏畔，勿使侵茶。",
    prose:
      "先将炙烤细碾、罗筛如尘的茶末置于温热的建盏中。第一汤注水极少，沿盏壁缓注，以茶筅轻缓调匀，使茶末完全润透，化作柔滑如融胶般的浓膏，为后续击拂奠定细腻基底。",
    waterRatio: "约占全汤 1/10",
    foamState: "浓膏润泽，尚无浮沫",
    foamRadius: 12,
    foamOpacity: 0.25,
  },
  {
    ordinal: "二汤",
    name: "紧拂缓运，茶色初显",
    stateTag: "初发",
    classic: "《大观茶论》：自茶面注之，周回一线。急注急上，茶面不动。",
    prose:
      "第二汤由茶面中心沿周回细线注入，紧接以茶筅腕力轻快击拂。此时茶膏化开，盏心渐起微细白晕，沉郁的黑釉底色与初生的茶乳形成第一重明暗对比。",
    waterRatio: "约占全汤 3/10",
    foamState: "微沫初起，汤色转白",
    foamRadius: 20,
    foamOpacity: 0.42,
  },
  {
    ordinal: "三汤",
    name: "轻匀击拂，云脚渐敛",
    stateTag: "生花",
    classic: "《大观茶论》：手轻筅重，指绕腕旋，上下透彻，如酵蘖之起面。",
    prose:
      "汤瓶续注三汤，手势讲究“手轻筅重、指绕腕旋”。击拂由底透面，细密气泡如发酵面团般层层托起，茶汤表面泛起细碎的“蟹眼”与“粟纹”，茶香随热气舒展。",
    waterRatio: "约占全汤 5/10",
    foamState: "粟纹浮现，茶乳渐厚",
    foamRadius: 27,
    foamOpacity: 0.58,
  },
  {
    ordinal: "四汤",
    name: "星点初融，乳花匀细",
    stateTag: "凝乳",
    classic: "《大观茶论》：稍宽勿速，茶筅匀轻，疏星皎月，灿然而生。",
    prose:
      "第四汤注水转缓，茶筅不再急击，而是轻匀拂动，将粗大水泡逐一击散。盏面浮沫由疏转密，原本点点星泡融为温润均匀的细乳，光泽如霜雪微融。",
    waterRatio: "约占全汤 7/10",
    foamState: "粗泡消尽，细乳匀铺",
    foamRadius: 33,
    foamOpacity: 0.72,
  },
  {
    ordinal: "五汤",
    name: "茶色尽白，聚而不散",
    stateTag: "雪沫",
    classic: "《大观茶论》：乃可稍纵，筅欲轻匀，周回拂之。",
    prose:
      "第五汤后茶汤渐丰，筅势更为从容。细密茶沫已铺满大半盏面，色泽纯白如凝脂积雪，紧贴盏壁而无水痕渗出——宋人品评茶艺，最重此刻“不现水脚”。",
    waterRatio: "约占全汤 8/10",
    foamState: "纯白雪沫，厚润饱满",
    foamRadius: 38,
    foamOpacity: 0.84,
  },
  {
    ordinal: "六汤",
    name: "轻清拂面，云雾初定",
    stateTag: "定韵",
    classic: "《大观茶论》：以观立作，乳点勃然而生。",
    prose:
      "第六汤极轻极缓，重在理顺汤面纹理。茶筅仅在水面微拂，使上层乳花愈发轻盈绵密，既不惊动下层茶汤，又让茶香与热韵稳稳锁于乳沫之下。",
    waterRatio: "约占全汤 9/10",
    foamState: "绵密如云，静定生光",
    foamRadius: 42,
    foamOpacity: 0.92,
  },
  {
    ordinal: "七汤",
    name: "乳雾汹涌，周回咬盏",
    stateTag: "咬盏",
    classic: "《大观茶论》：乳雾汹涌，溢盏而起，周回旋而不动，谓之咬盏。",
    prose:
      "七汤既毕，乳雾丰盈隆起于盏口而不溢，紧咬黑釉盏壁，久置不留水痕。至此一盏宋茶功成，既可啜饮其鲜醇甘滑，亦可以茶匙蘸汤，在雪沫上戏作“茶百戏”水丹青。",
    waterRatio: "满盏七八分，收汤定格",
    foamState: "沫饽咬盏，久聚不散",
    foamRadius: 45,
    foamOpacity: 1,
  },
];

export const TEA_UTENSILS = [
  {
    name: "茶碾",
    material: "银质或青铜 · 碾槽与碾轮",
    desc: "宋代团茶紧实，饮前必先炙干，再以茶碾反复推碾为粗末。银碾不夺茶香，槽底微弧，令茶末受力均匀。",
    icon: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">
      <path d="M4 21c3 4 21 4 24 0" stroke-linecap="round"/>
      <path d="M6 21h20" stroke-linecap="round"/>
      <circle cx="16" cy="14" r="5.5"/>
      <path d="M9 14h14" stroke-linecap="round"/>
    </svg>`,
  },
  {
    name: "茶罗",
    material: "细密生绢 · 漆木罗匣",
    desc: "碾后茶末须经极细绢罗反复过筛，方得轻若飞尘的茶粉。罗眼越细，点出茶汤越易浮起绵密乳花。",
    icon: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">
      <rect x="6" y="7" width="20" height="18" rx="1.5"/>
      <path d="M6 15h20M11 7v8M16 7v8M21 7v8" opacity="0.75"/>
    </svg>`,
  },
  {
    name: "汤瓶",
    material: "定瓷或金银 · 细流曲嘴",
    desc: "候汤注水之器，讲究“嘴之口差大而宛直”，既能急注破茶，又能细线回环收汤，最验茶人手腕分寸。",
    icon: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">
      <path d="M12 6h8l-1 5c3 2.5 4 6 3 11.5a2 2 0 0 1-2 1.5h-8a2 2 0 0 1-2-1.5C9 17 10 13.5 13 11l-1-5Z"/>
      <path d="M10 15c-3 0-4.5-2.5-5-5" stroke-linecap="round"/>
      <path d="M21 12c3.5 0 5 2 5 4.5s-1.5 4.5-4.5 4.5" stroke-linecap="round"/>
    </svg>`,
  },
  {
    name: "茶筅",
    material: "老竹剖丝 · 密穗弹性",
    desc: "以坚韧老竹一端剖削成数十细丝，尖端微卷。点茶击拂全凭筅丝与汤面高频相激，将空气细细织入茶汤。",
    icon: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">
      <rect x="13" y="4" width="6" height="6" rx="1"/>
      <path d="M13 10c-3 4-4 10-3 16h12c1-6 0-12-3-16"/>
      <path d="M16 10v16M13.5 13l-1.5 13M18.5 13l1.5 13" opacity="0.75"/>
    </svg>`,
  },
  {
    name: "建盏",
    material: "建阳铁胎 · 黑釉束口",
    desc: "束口深腹，口沿微敛以止汤沫外溢。点茶前先以沸水“熁盏”暖胎，使黑釉蓄热，茶乳久持不散。",
    icon: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">
      <path d="M5 10c1 9.5 5 14 11 14s10-4.5 11-14H5Z"/>
      <path d="M12 24v3h8v-3"/>
      <path d="M7.5 13.5c4 1 13 1 17 0" opacity="0.7"/>
    </svg>`,
  },
];
