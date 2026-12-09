// Google Maps 真实实查「门到门（Door-to-Door）」接驳步骤与融合式 11 天时间轴
// 实查日期：2026-12-09（通过 Google Maps 公共交通模式逐段核验酒店/机场/巴士站/车站真实步行与车程耗时）

export function buildGoogleMapsDirUrl(origin, destination, mode = 'transit') {
  const params = new URLSearchParams({
    api: '1',
    origin,
    destination,
    travelmode: mode,
    hl: 'zh-CN',
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function buildGoogleMapsPlaceUrl(query) {
  const params = new URLSearchParams({
    api: '1',
    query,
    hl: 'zh-CN',
  });
  return `https://www.google.com/maps/search/?${params.toString()}`;
}

// ============================================================================
// 一、Google Maps 实查门到门（Door-to-Door）接驳数据（按 transit segment ID 索引）
// ============================================================================
export const DOOR_TO_DOOR_DATA = {
  // ---------------- 改法 A：白川乡 + 松本 + 富士山（fuji-matsumoto） ----------------
  'seg-m-kix-kyoto': {
    doorDuration: '门到门 1h 30m',
    shortDesc: 'HARUKA 1h20m + 京都站步行 10 分（900m）',
    walkSummary: '总步行约 10 分钟（900 米）',
    originQuery: 'Kansai International Airport Terminal 1',
    destQuery: 'Onyado Nono Kyoto Shichijo Natural Hot Spring',
    checkedNote: 'Google 地图实查：比酒店宣传的“步行5分钟”略长，从京都站 30 号 HARUKA 站台走到酒店约 10 分钟（900m）；亦可出站打车 3 分钟起步价直达。',
    steps: [
      { type: 'walk', time: '约 5 分', text: '关西机场 T1 航站楼 2F 连廊 → JR 关西机场站 3/4 号站台' },
      { type: 'rail', time: '1h 20m', text: 'JR 关空特急 HARUKA（4 站直达）→ JR 京都站 30 号站台' },
      { type: 'walk', time: '10 分 · 900m', text: '京都站中央口出站 → 步行至「御宿野乃京都七条」大堂' },
    ],
  },
  'seg-m-kyoto-takayama': {
    doorDuration: '门到门 3h 29m',
    shortDesc: '步行 13 分 + 新干线 33 分 + 飞驒号 2h25m + 步行 4 分',
    walkSummary: '总步行约 19 分钟（含换乘）',
    originQuery: 'Onyado Nono Kyoto Shichijo Natural Hot Spring',
    destQuery: 'Takayama Ouan',
    checkedNote: 'Google 地图实查总票价约 ¥11,320/人；昨晚已寄走大箱，轻装进京都站新干线闸口很轻松。',
    steps: [
      { type: 'walk', time: '13 分 · 700m', text: '御宿野乃京都七条 → JR 京都站新干线 12 号站台' },
      { type: 'shinkansen', time: '33 分', text: '东海道新干线 Nozomi 希望号（直达）→ 名古屋站 14 号站台' },
      { type: 'walk', time: '换乘 14 分', text: '名古屋站内步行 2 分至 JR 在来线 11 号站台（留足买便当时间）' },
      { type: 'rail', time: '2h 25m', text: 'JR 特急「飞驒号 Hida」（4 站雪谷观景）→ JR 高山站' },
      { type: 'walk', time: '4 分 · 350m', text: 'JR 高山站东口 → 步行至「高山樱庵」办理入住' },
    ],
  },
  'seg-m-takayama-shirakawago': {
    doorDuration: '单程 55m',
    shortDesc: '步行 5 分至浓飞巴士中心 + 高速巴士 50 分直达',
    walkSummary: '酒店至巴士站仅步行 5 分钟（350 米）',
    originQuery: 'Takayama Ouan',
    destQuery: 'Shirakawa-go Bus Terminal',
    checkedNote: '高山樱庵紧邻浓飞巴士中心，清晨吃过早饭溜达 5 分钟即可登车，往返不折腾。',
    steps: [
      { type: 'walk', time: '5 分 · 350m', text: '高山樱庵 → 高山浓飞巴士中心（4 号候车口）' },
      { type: 'bus', time: '50 分', text: '浓飞高速巴士（全车指定席直达）→ 白川乡合掌村巴士总站' },
    ],
  },
  'seg-m-takayama-matsumoto': {
    doorDuration: '门到门 2h 42m',
    shortDesc: '步行 5 分 + 浓飞直达巴士 2h33m + 步行 4 分',
    walkSummary: '总步行仅 9 分钟（650 米）',
    originQuery: 'Takayama Ouan',
    destQuery: 'Onyado Nono Matsumoto Natural Hot Spring',
    checkedNote: 'Google 地图实查：07:45 离开高山樱庵 → 10:27 抵松本御宿野乃门口，零换乘、单程 ¥4,400！',
    steps: [
      { type: 'walk', time: '5 分 · 350m', text: '高山樱庵（07:45 出门）→ 高山浓飞巴士中心' },
      { type: 'bus', time: '2h 33m', text: '浓飞/Alpico 松本高山线（07:50 → 10:23，北阿尔卑斯雪岭）→ 松本巴士总站 7 号站台' },
      { type: 'walk', time: '4 分 · 300m', text: '松本巴士总站 → 步行至「松本御宿野乃天然温泉」寄存小包' },
    ],
  },
  'seg-m-matsumoto-fuji': {
    doorDuration: '门到门 2h 54m',
    shortDesc: '步行 8 分 + JR 梓号 1h09m + 甲府巴士 + 接驳抵酒店',
    walkSummary: '总步行约 15 分钟（总票价 ¥5,270）',
    originQuery: 'Onyado Nono Matsumoto Natural Hot Spring',
    destQuery: 'Mt. Fuji View Onsen Ooike Hotel',
    checkedNote: 'Google 地图实查：经甲府转巴士门到门最快 2h 54m！若到河口湖站也可直接联系大池酒店派 3 分钟免费接驳车。',
    steps: [
      { type: 'walk', time: '8 分 · 500m', text: '松本御宿野乃 → JR 松本站 2 号站台' },
      { type: 'rail', time: '1h 09m', text: 'JR 中央线特急「梓号 Azusa」（全车指定席）→ JR 甲府站' },
      { type: 'walk', time: '换乘 10–15 分', text: '甲府站南口出站至富士急巴士站（或普通电车 6 分至石和温泉站接驳）' },
      { type: 'bus', time: '约 1h 15m', text: '富士急直达巴士（甲府/石和 → 河口湖）→ 游览船索道入口 / 河口湖站' },
      { type: 'bus', time: '3 分 + 步 2 分', text: '河口湖周游巴士 3 站至山梨宝石博物馆站 → 步行 210m 抵「富士之宿大池酒店」' },
    ],
  },
  'seg-m-fuji-osaka': {
    doorDuration: '门到门 4h 45m',
    shortDesc: '周游巴士 10 分 + 三岛巴士 1h30m + 新干线 2h11m + 地铁 11 分',
    walkSummary: '总步行约 17 分钟（总票价 ¥15,020）',
    originQuery: 'Mt. Fuji View Onsen Ooike Hotel',
    destQuery: 'Tokyu Stay Osaka Honmachi',
    checkedNote: 'Google 地图实查：站到站约 4h，加上河口湖酒店到站 + 新大阪地铁到本町酒店共 4h 45m；河口湖站也可叫大池酒店免费送站车省去第一段巴士！',
    steps: [
      { type: 'walk', time: '3 分 · 210m', text: '大池酒店 → 山梨宝石博物馆巴士站（或乘酒店免费送站车 4 分直达河口湖站）' },
      { type: 'bus', time: '10 分', text: '河口湖周游巴士（5 站）→ 河口湖站 2 号站台（步行 1 分换乘）' },
      { type: 'bus', time: '1h 30m', text: 'Express Mishima Kawaguchiko Liner（直达巴士）→ 三岛站北口' },
      { type: 'walk', time: '换乘 16 分', text: '三岛站北口步行 2 分进新干线 5 号站台候车' },
      { type: 'shinkansen', time: '2h 11m', text: '东海道新干线 Hikari（5 站直达，划右侧 E 座再别富士山）→ 新大阪站 21 号站台' },
      { type: 'rail', time: '11 分（含换乘）', text: '步行 4 分换大阪地铁「御堂筋线」（5 站）→ 本町站 1 号站台' },
      { type: 'walk', time: '7 分 · 550m', text: '地铁本町站出站 → 步行抵「东急 Stay 大阪本町」领回京都黑猫大箱！' },
    ],
  },
  'seg-m-osaka-kix': {
    doorDuration: '门到门 55 分',
    shortDesc: '地铁 4 分（或打车 6 分）至南海难波 + 蓝武士号 37 分',
    walkSummary: '总步行约 13 分钟（带大箱建议酒店打车 6 分直达南海难波）',
    originQuery: 'Tokyu Stay Osaka Honmachi',
    destQuery: 'Kansai International Airport Terminal 1',
    checkedNote: 'Google 地图实查：地铁+南海特急门到门 55 分钟（¥1,860）；因返程拖着 2 个满载伴手礼的大箱，极度推荐从酒店打车 6 分钟（约 ¥1,100）直达南海难波站免拖箱转地铁！',
    steps: [
      { type: 'walk', time: '8 分 · 550m', text: '东急 Stay 大阪本町 → 地铁本町站 1 号站台（拖大箱建议直接打车 6 分到南海难波！）' },
      { type: 'rail', time: '4 分', text: '大阪地铁「御堂筋线」（2 站）→ 难波站 → 站内步行 5 分至南海难波 9 号站台' },
      { type: 'rail', time: '37 分', text: '南海特急 Rapi:t β 蓝武士号（全车指定席）→ 关西机场站 1/2 号站台' },
      { type: 'walk', time: '约 5 分', text: '关西机场站连廊 → 步入 T1 国际出发大厅办理托运与逛免税店' },
    ],
  },

  // ---------------- 改法 B：富士山 + 箱根 4 宿（fuji-hakone） ----------------
  'seg-h-kix-kyoto': {
    doorDuration: '门到门 1h 30m',
    shortDesc: 'HARUKA 1h20m + 京都站步行 10 分（900m）',
    walkSummary: '总步行约 10 分钟（900 米）',
    originQuery: 'Kansai International Airport Terminal 1',
    destQuery: 'Onyado Nono Kyoto Shichijo Natural Hot Spring',
    checkedNote: 'Google 地图实查：HARUKA 1h 20m 直达京都站 30 号站台，再步行 10 分钟（900m）抵御宿野乃大堂。',
    steps: [
      { type: 'walk', time: '约 5 分', text: '关西机场 T1 航站楼 2F 连廊 → JR 关西机场站 3/4 号站台' },
      { type: 'rail', time: '1h 20m', text: 'JR 关空特急 HARUKA（4 站直达）→ JR 京都站 30 号站台' },
      { type: 'walk', time: '10 分 · 900m', text: '京都站中央口出站 → 步行至「御宿野乃京都七条」大堂' },
    ],
  },
  'seg-h-kyoto-fuji': {
    doorDuration: '门到门 4h 05m',
    shortDesc: '步行 13 分 + 新干线 1h50m + 三岛巴士 1h30m + 周游巴士 12 分',
    walkSummary: '★ 避坑：河口湖站至露樱酒店勿步行（2km），乘周游巴士 12 分直达门口',
    originQuery: 'Onyado Nono Kyoto Shichijo Natural Hot Spring',
    destQuery: 'Hotel Route-Inn Kawaguchiko',
    checkedNote: 'Google 地图实查总票价约 ¥13,610；坐红线周游巴士到「浅川温泉街」下车仅走 68 米（2 分钟），比纯步行快 15 分钟！',
    steps: [
      { type: 'walk', time: '13 分 · 700m', text: '御宿野乃京都七条 → JR 京都站新干线 11 号站台' },
      { type: 'shinkansen', time: '1h 50m', text: '东海道新干线 Hikari（4 站直达，划左侧 E 座看富士）→ JR 三岛站 6 号站台' },
      { type: 'walk', time: '换乘 12 分', text: '三岛站换乘步行至高速巴士乘车处' },
      { type: 'bus', time: '1h 30m', text: 'Express Mishima Kawaguchiko Liner（3 站直达）→ 河口湖站' },
      { type: 'bus', time: '12 分 + 步 2 分', text: '河口湖红线周游巴士至「浅川温泉街」站 → 步行 68m 抵「露樱酒店河口湖店」（或打车 5 分）' },
    ],
  },
  'seg-h-fuji-hakone': {
    doorDuration: '门到门 2h 59m',
    shortDesc: '步行 2 分 + 周游巴士 + 御殿场巴士 + 登山巴士 + 步 2 分',
    walkSummary: '总步行仅 6 分钟（总票价 ¥3,150）',
    originQuery: 'Hotel Route-Inn Kawaguchiko',
    destQuery: 'Hakone Yutowa',
    checkedNote: 'Google 地图实查：露樱酒店出门 68 米即上车，下车走 190 米即抵箱根优托瓦大堂，全程仅走 6 分钟！',
    steps: [
      { type: 'walk', time: '2 分 · 68m', text: '露樱酒店河口湖店 → 浅川温泉街巴士站' },
      { type: 'bus', time: '15 分', text: '河口湖周游巴士（10 站）→ 河口湖站 2 号站台（步行 1 分换乘）' },
      { type: 'bus', time: '1h 15m – 1h 45m', text: '富士急御殿场方向巴士（特急 1h15m / 普通 1h45m）→ 御殿场奥特莱斯/二之冈换乘' },
      { type: 'bus', time: '30 分', text: '箱根登山巴士 M 线（直达强罗）→ 强罗站 1 号站台' },
      { type: 'walk', time: '2 分 · 190m', text: '强罗站 → 步行 190m 抵「箱根优托瓦酒店 Hakone Yutowa」' },
    ],
  },
  'seg-h-hakone-osaka': {
    doorDuration: '门到门 3h 55m',
    shortDesc: '步行 3 分 + 下山至小田原 45 分 + 新干线 2h20m + 地铁 11 分',
    walkSummary: '总步行约 19 分钟（总票价 ¥14,200）',
    originQuery: 'Hakone Yutowa',
    destQuery: 'Tokyu Stay Osaka Honmachi',
    checkedNote: 'Google 地图实查：强罗下山至小田原（约 45 分）+ 新干线 Hikari 2h 20m + 大阪地铁 11 分，门到门 3h 55m 轻松回大阪！',
    steps: [
      { type: 'walk', time: '3 分 · 190m', text: '箱根优托瓦酒店 → 强罗站 1 号站台' },
      { type: 'bus', time: '约 45 分', text: '箱根登山巴士（经二之平换 J03）或箱根登山电车经汤本 → 小田原站' },
      { type: 'walk', time: '换乘 17 分', text: '小田原站步行 4 分进新干线 13 号站台候车' },
      { type: 'shinkansen', time: '2h 20m', text: '东海道新干线 Hikari（5 站直达，划右侧 E 座再别富士山）→ 新大阪站 24 号站台' },
      { type: 'rail', time: '11 分（含换乘）', text: '步行 4 分换大阪地铁「御堂筋线」（5 站）→ 本町站 1 号站台' },
      { type: 'walk', time: '7 分 · 550m', text: '地铁本町站 → 步行 550m 抵「东急 Stay 大阪本町」领回大箱！' },
    ],
  },
  'seg-h-osaka-kix': {
    doorDuration: '门到门 55 分',
    shortDesc: '地铁 4 分（或打车 6 分）至南海难波 + 蓝武士号 37 分',
    walkSummary: '总步行约 13 分钟（带大箱建议酒店打车 6 分直达南海难波）',
    originQuery: 'Tokyu Stay Osaka Honmachi',
    destQuery: 'Kansai International Airport Terminal 1',
    checkedNote: 'Google 地图实查：御堂筋线 4 分 + 南海特急 Rapi:t 37 分 = 门到门 55 分钟（¥1,860）。',
    steps: [
      { type: 'walk', time: '8 分 · 550m', text: '东急 Stay 大阪本町 → 地铁本町站 1 号站台（带大箱推荐打车 6 分到南海难波）' },
      { type: 'rail', time: '4 分', text: '大阪地铁「御堂筋线」（2 站）→ 难波站 → 步行 5 分至南海难波 9 号站台' },
      { type: 'rail', time: '37 分', text: '南海特急 Rapi:t β 蓝武士号 → 关西机场站 1/2 号站台' },
      { type: 'walk', time: '约 5 分', text: '步行 5 分入 T1 国际出发大厅办托运、过安检逛免税店' },
    ],
  },
};

// ============================================================================
// 二、融合式每日时间轴（每件事只出现 1 次：自动绑定 transitId / spotId / stayId）
// ============================================================================
export const ROUTE_SCHEDULES = {
  // ---------------- 改法 A：11天白川乡 + 松本 + 富士山（fuji-matsumoto） ----------------
  'fuji-matsumoto': {
    1: [
      { time: '午后出发', kind: 'transit', transitId: 'seg-m-hkg-kix', title: '香港 → 大阪关西机场（参考直飞航班）' },
      { time: '20:16–21:46', kind: 'transit', transitId: 'seg-m-kix-kyoto', title: '关西机场 → 御宿野乃京都七条' },
      { time: '22:00 入住', kind: 'stay', stayId: 'stay-m-kyoto', note: '泡首晚莲花之汤天然温泉 + 吃免费夜鸣拉面' },
    ],
    2: [
      { time: '09:00–11:30', kind: 'spot', spotId: 'spot-m-kiyomizu', note: '酒店打车 12 分直抵山门免爬坡，顺路下坡逛二三年坂', mapsFrom: 'Onyado Nono Kyoto Shichijo Natural Hot Spring', mapsTo: 'Kiyomizu-dera' },
      { time: '12:00–16:30', kind: 'meal', title: '二年坂京风料理午餐 → 漫步八坂神社、锦市场与四条河原町' },
      { time: '17:00–18:30', kind: 'spot', spotId: 'spot-m-gion', note: '华灯初上逛花见小路与白川南通，鸭川暮色后晚餐' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-m-kyoto' },
    ],
    3: [
      { time: '09:00–12:00', kind: 'spot', spotId: 'spot-m-arashiyama', note: '京都站乘 JR 嵯峨野线 17 分直达，趁清晨人少拍竹林', mapsFrom: 'Onyado Nono Kyoto Shichijo Natural Hot Spring', mapsTo: 'Arashiyama Bamboo Forest' },
      { time: '12:00–13:30', kind: 'spot', spotId: 'spot-m-togetsukyo', note: '渡月桥畔喝 %Arabica 咖啡 + 吃热荞麦面/汤豆腐午餐' },
      { time: '14:45–16:45', kind: 'spot', spotId: 'spot-m-fushimi', note: 'JR 奈良线 5 分直抵稻荷站，拍冬日斜阳穿透千本鸟居', mapsFrom: 'Saga-Arashiyama Station', mapsTo: 'Fushimi Inari Taisha' },
      { time: '18:30 寄箱', kind: 'stay', stayId: 'stay-m-kyoto', note: '★ 20:00 前在前台办黑猫宅急便，2 个大箱直寄 2/10 大阪酒店！' },
    ],
    4: [
      { time: '08:40–12:17', kind: 'transit', transitId: 'seg-m-kyoto-takayama', title: '御宿野乃 → 高山樱庵（新干线 + JR 飞驒号）' },
      { time: '12:30–14:30', kind: 'spot', spotId: 'spot-m-sanmachi', note: '樱庵存包后步行 10 分进古街，吃飞驒牛握寿司与高山拉面' },
      { time: '14:30–16:30', kind: 'spot', spotId: 'spot-m-bridge', note: '漫步雪中朱红中桥与宫川河畔古木屋' },
      { time: '18:30 除夕宴', kind: 'spot', spotId: 'spot-m-beef', note: '★ 除夕夜大餐：炭火 A5 飞驒牛烤肉（提前预约丸明/味藏天国）' },
      { time: '21:00 入住', kind: 'stay', stayId: 'stay-m-takayama', note: '顶楼免费包场雪景露天私汤 + 免费夜鸣拉面跨年' },
    ],
    5: [
      { time: '08:45–09:40', kind: 'transit', transitId: 'seg-m-takayama-shirakawago', title: '高山樱庵 → 白川乡合掌村（单程 55m）' },
      { time: '09:45–12:30', kind: 'spot', spotId: 'spot-m-shirakawa-view', note: '登城山展望台俯瞰两米厚雪合掌村，围炉喝热红豆年糕汤' },
      { time: '13:00–15:10', kind: 'spot', spotId: 'spot-m-shirakawa-houses', note: '慢拍村南三小屋与明善寺，15:30 乘浓飞巴士 50 分回高山' },
      { time: '16:30 续住', kind: 'stay', stayId: 'stay-m-takayama', note: '回樱庵二刷雪见私汤' },
    ],
    6: [
      { time: '07:45–10:27', kind: 'transit', transitId: 'seg-m-takayama-matsumoto', title: '高山樱庵 → 松本御宿野乃（雪山巴士零换乘）' },
      { time: '10:45–13:00', kind: 'spot', spotId: 'spot-m-matsumoto-castle', note: '存包后步行 15 分游国宝黑城，拍天守阁与北阿尔卑斯雪峰倒影', mapsFrom: 'Onyado Nono Matsumoto Natural Hot Spring', mapsTo: 'Matsumoto Castle' },
      { time: '13:00–16:30', kind: 'meal', title: '城下老街吃信州手打荞麦面与山贼烧 → 逛青蛙街与中町黑白土藏街' },
      { time: '17:00 入住', kind: 'stay', stayId: 'stay-m-matsumoto', note: '登顶楼天然温泉赏北阿尔卑斯雪山日落 + 免费夜鸣拉面' },
    ],
    7: [
      { time: '09:05–12:00', kind: 'transit', transitId: 'seg-m-matsumoto-fuji', title: '松本御宿野乃 → 河口湖大池酒店' },
      { time: '12:30–14:00', kind: 'meal', title: '存包后在河口湖名店「不动茶屋」吃热腾腾山梨南瓜味噌宽面锅' },
      { time: '14:30–17:30', kind: 'spot', spotId: 'spot-m-kawaguchiko', note: '散步至产屋崎与河口湖北岸，守候晚霞粉金色雪顶富士山' },
      { time: '18:00 入住', kind: 'stay', stayId: 'stay-m-fuji', note: '泡大池酒店顶楼「富士见展望露天温泉」' },
    ],
    8: [
      { time: '06:30–07:30', kind: 'meal', title: '清晨趁湖面无风散步至产屋崎，拍金色日出「赤富士」与「逆富士」' },
      { time: '09:00–11:30', kind: 'spot', spotId: 'spot-m-chureito', note: '周游巴士转电车约 30 分抵下吉田，拍五重塔+富士山及日川时计店', mapsFrom: 'Mt. Fuji View Onsen Ooike Hotel', mapsTo: 'Chureito Pagoda' },
      { time: '13:30–16:30', kind: 'spot', spotId: 'spot-m-oishi', note: '红线巴士逛大石公园湖景暖咖啡馆 + 天上山全景缆车', mapsFrom: 'Kawaguchiko Station', mapsTo: 'Oishi Park' },
      { time: '17:30 续住', kind: 'stay', stayId: 'stay-m-fuji', note: '傍晚回旅馆二刷顶楼富士见名汤' },
    ],
    9: [
      { time: '09:30–14:15', kind: 'transit', transitId: 'seg-m-fuji-osaka', title: '河口湖大池酒店 → 东急 Stay 大阪本町' },
      { time: '14:30 入住', kind: 'stay', stayId: 'stay-m-osaka', note: '大堂领回京都寄来的 2 个大箱，房内洗烘一体机一键洗烘衣物！' },
      { time: '17:30–21:30', kind: 'spot', spotId: 'spot-m-dotonbori', note: '地铁 1 站直抵心斋桥与道顿堀，打卡格力高霓虹吃大阪烧章鱼烧' },
    ],
    10: [
      { time: '09:45–12:00', kind: 'spot', spotId: 'spot-m-osaka-castle', note: '地铁中央线 2 站直达，赏天守阁与 2 月早春冬梅林', mapsFrom: 'Tokyu Stay Osaka Honmachi', mapsTo: 'Osaka Castle' },
      { time: '12:30–16:30', kind: 'meal', title: '黑门市场海鲜午餐 → 心斋桥/大丸百货集中买伴手礼随时回房装箱' },
      { time: '17:00–19:00', kind: 'spot', spotId: 'spot-m-umeda', note: '登 173 米露天回廊看落日熔金 → 晚餐蟹道乐或黑毛和牛庆功', mapsFrom: 'Tokyu Stay Osaka Honmachi', mapsTo: 'Umeda Sky Building' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-m-osaka', note: '整理托运行李称重' },
    ],
    11: [
      { time: '10:15–11:10', kind: 'transit', transitId: 'seg-m-osaka-kix', title: '东急 Stay 大阪本町 → 关西机场 T1（门到门 55 分）' },
      { time: '11:15–13:20', kind: 'meal', title: '关西机场 办托运值机、过安检后逛机场免税店补齐清酒与手信' },
      { time: '午后返程', kind: 'transit', transitId: 'seg-m-kix-hkg', title: '大阪关西机场 → 香港（参考直飞航班）' },
    ],
  },

  // ---------------- 改法 B：11天4宿富士山 + 箱根温泉（fuji-hakone） ----------------
  'fuji-hakone': {
    1: [
      { time: '午后出发', kind: 'transit', transitId: 'seg-h-hkg-kix', title: '香港 → 大阪关西机场（参考直飞航班）' },
      { time: '20:16–21:46', kind: 'transit', transitId: 'seg-h-kix-kyoto', title: '关西机场 → 御宿野乃京都七条' },
      { time: '22:00 入住', kind: 'stay', stayId: 'stay-h-kyoto', note: '连住 4 晚安顿！泡首晚天然温泉 + 吃免费夜鸣拉面' },
    ],
    2: [
      { time: '09:00–11:30', kind: 'spot', spotId: 'spot-h-kiyomizu', note: '打车 12 分直抵清水寺，顺路下坡逛三二年坂与八坂神社', mapsFrom: 'Onyado Nono Kyoto Shichijo Natural Hot Spring', mapsTo: 'Kiyomizu-dera' },
      { time: '12:00–16:30', kind: 'meal', title: '东山京料理午餐 → 漫步四条河原町与锦市场' },
      { time: '17:00–18:30', kind: 'spot', spotId: 'spot-h-gion', note: '花见小路与鸭川暮色 → 晚餐后回酒店泡汤' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-h-kyoto' },
    ],
    3: [
      { time: '09:00–12:00', kind: 'spot', spotId: 'spot-h-arashiyama', note: 'JR 嵯峨野线 17 分直达岚山，漫步清晨竹林与天龙寺', mapsFrom: 'Onyado Nono Kyoto Shichijo Natural Hot Spring', mapsTo: 'Arashiyama Bamboo Forest' },
      { time: '12:00–13:30', kind: 'spot', spotId: 'spot-h-togetsukyo', note: '渡月桥畔午茶与午餐' },
      { time: '14:45–16:45', kind: 'spot', spotId: 'spot-h-fushimi', note: 'JR 奈良线 5 分直抵稻荷站，拍斜阳千本鸟居' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-h-kyoto' },
    ],
    4: [
      { time: '09:00–12:00', kind: 'spot', spotId: 'spot-h-uji', note: 'JR 奈良线 20 分直达宇治，赏平等院凤凰堂品百年中村藤吉抹茶', mapsFrom: 'Onyado Nono Kyoto Shichijo Natural Hot Spring', mapsTo: 'Byodoin Temple' },
      { time: '13:00–16:00', kind: 'spot', spotId: 'spot-h-nara', note: '顺路 JR 奈良线 25 分抵奈良，游东大寺大佛殿喂梅花鹿', mapsFrom: 'Uji Station', mapsTo: 'Todai-ji' },
      { time: '18:30 寄箱+除夕', kind: 'stay', stayId: 'stay-h-kyoto', note: '★ 前台黑猫寄出 2 个大箱直达 2/10 大阪酒店 → 吃除夕和牛寿喜烧跨年！' },
    ],
    5: [
      { time: '09:40–14:00', kind: 'transit', transitId: 'seg-h-kyoto-fuji', title: '御宿野乃 → 露樱酒店河口湖店（新干线+三岛巴士）' },
      { time: '15:00–17:45', kind: 'spot', spotId: 'spot-h-kawaguchiko', note: '正月初一河口湖北岸漫步拍夕阳金顶富士 → 吃不动茶屋热宽面' },
      { time: '18:30 入住', kind: 'stay', stayId: 'stay-h-fuji', note: '露樱酒店温泉大浴场放松' },
    ],
    6: [
      { time: '06:30–07:30', kind: 'meal', title: '清晨湖畔守候无风「逆富士」与金色日出「赤富士」' },
      { time: '09:00–11:30', kind: 'spot', spotId: 'spot-h-chureito', note: '新仓山浅间公园忠灵塔拍五重塔+雪顶富士及日川时计店', mapsFrom: 'Hotel Route-Inn Kawaguchiko', mapsTo: 'Chureito Pagoda' },
      { time: '13:30–16:45', kind: 'spot', spotId: 'spot-h-oishi', note: '红线周游巴士逛大石公园暖玻璃咖啡馆 + 乘天上山全景缆车' },
      { time: '17:30 续住', kind: 'stay', stayId: 'stay-h-fuji' },
    ],
    7: [
      { time: '09:30–14:30', kind: 'transit', transitId: 'seg-h-fuji-hakone', title: '露樱河口湖 → 箱根优托瓦（顺路可停御殿场奥特莱斯午餐拍富士）' },
      { time: '15:00 入住', kind: 'spot', spotId: 'spot-h-gora-onsen', note: '周一平日超值入住！庭院篝火免费酒水甜品廊 + 预约免费包场私汤' },
      { time: '当晚下榻', kind: 'stay', stayId: 'stay-h-hakone' },
    ],
    8: [
      { time: '09:00–11:30', kind: 'spot', spotId: 'spot-h-owakudani', note: '强罗站刷箱根周游券乘缆车飞跃大涌谷，吃长寿黑鸡蛋远眺雪顶富士', mapsFrom: 'Hakone Yutowa', mapsTo: 'Owakudani' },
      { time: '11:45–15:30', kind: 'spot', spotId: 'spot-h-ashinoko', note: '乘海盗船横渡芦之湖 → 湖畔泡足汤午餐 → 打卡箱根神社水上平和鸟居', mapsFrom: 'Motohakone-ko', mapsTo: 'Hakone Shrine' },
      { time: '16:30 续住', kind: 'stay', stayId: 'stay-h-hakone', note: '登山巴士返强罗二刷美人汤与篝火小酌' },
    ],
    9: [
      { time: '10:00–13:55', kind: 'transit', transitId: 'seg-h-hakone-osaka', title: '箱根优托瓦 → 东急 Stay 大阪本町（小田原新干线直返）' },
      { time: '14:15 入住', kind: 'stay', stayId: 'stay-h-osaka', note: '大堂领回京都大箱，房内洗烘一体机一键洗烘衣物！' },
      { time: '17:30–21:30', kind: 'spot', spotId: 'spot-h-dotonbori', note: '心斋桥与道顿堀夜景美食巡礼' },
    ],
    10: [
      { time: '09:45–12:00', kind: 'spot', spotId: 'spot-h-castle', note: '地铁 2 站游大阪城天守阁与早春冬梅林', mapsFrom: 'Tokyu Stay Osaka Honmachi', mapsTo: 'Osaka Castle' },
      { time: '12:30–16:30', kind: 'meal', title: '黑门市场午餐 + 心斋桥/大丸百货集中扫货直接回房塞箱' },
      { time: '17:00–19:00', kind: 'spot', spotId: 'spot-h-umeda', note: '登梅田空中庭园看落日熔金 → 蟹道乐/和牛庆功晚餐', mapsFrom: 'Tokyu Stay Osaka Honmachi', mapsTo: 'Umeda Sky Building' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-h-osaka' },
    ],
    11: [
      { time: '10:15–11:10', kind: 'transit', transitId: 'seg-h-osaka-kix', title: '东急 Stay 大阪本町 → 关西机场 T1（门到门 55 分）' },
      { time: '11:15–13:20', kind: 'meal', title: '关西机场 托运值机 + 逛免税店补齐伴手礼' },
      { time: '午后返程', kind: 'transit', transitId: 'seg-h-kix-hkg', title: '大阪关西机场 → 香港（参考直飞航班）' },
    ],
  },
};
