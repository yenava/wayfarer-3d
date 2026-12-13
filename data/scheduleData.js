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

  // ---------------- 方案 C：11天富士山雪国东京环线（fuji-grand） ----------------
  'seg-f-kix-kyoto': {
    doorDuration: '门到门 1h 30m',
    shortDesc: 'HARUKA 1h20m + 京都站步行 10 分（900m）',
    walkSummary: '总步行约 10 分钟（900 米）',
    originQuery: 'Kansai International Airport Terminal 1',
    destQuery: 'Onyado Nono Kyoto Shichijo Natural Hot Spring',
    checkedNote: 'Google 地图实查：HARUKA 直达京都站 30 号站台，出中央口步行 10 分抵御宿野乃。',
    steps: [
      { type: 'walk', time: '约 5 分', text: '关西机场连廊 → JR 关西机场站 3/4 号站台' },
      { type: 'rail', time: '1h 20m', text: 'JR 关空特急 HARUKA 直达 → JR 京都站 30 号站台' },
      { type: 'walk', time: '10 分 · 900m', text: '京都站中央口出站步行至「御宿野乃京都七条」大堂' },
    ],
  },
  'seg-f-kyoto-takayama': {
    doorDuration: '门到门 3h 29m',
    shortDesc: '步行 13 分 + 新干线 33 分 + 飞驒号 2h25m + 步行 4 分',
    walkSummary: '总步行约 19 分钟（昨晚已寄走大箱轻装出行）',
    originQuery: 'Onyado Nono Kyoto Shichijo Natural Hot Spring',
    destQuery: 'Takayama Ouan',
    checkedNote: 'Google 地图实查：京都乘新干线 33 分抵名古屋，站内转 11 号站台飞驒号直达高山。',
    steps: [
      { type: 'walk', time: '13 分 · 700m', text: '御宿野乃京都七条 → JR 京都站新干线 12 号站台' },
      { type: 'shinkansen', time: '33 分', text: '东海道新干线 Nozomi → JR 名古屋站 14 号站台' },
      { type: 'walk', time: '换乘 14 分', text: '站内转 JR 在来线 11 号站台（可顺手买名古屋驿便当）' },
      { type: 'rail', time: '2h 25m', text: 'JR 特急「飞驒号 Hida」（划右侧 C/D 窗景位）→ JR 高山站' },
      { type: 'walk', time: '4 分 · 350m', text: 'JR 高山站东口步行抵「高山樱庵」' },
    ],
  },
  'seg-f-takayama-shirakawago': {
    doorDuration: '单程 55m',
    shortDesc: '步行 5 分至浓飞巴士中心 + 高速巴士 50 分直达',
    walkSummary: '酒店至巴士站仅步行 5 分钟（350 米）',
    originQuery: 'Takayama Ouan',
    destQuery: 'Shirakawa-go Bus Terminal',
    checkedNote: '★ 务必提前 30 天整在 Japan Bus Online 抢订高山↔白川乡指定席往返车票！',
    steps: [
      { type: 'walk', time: '5 分 · 350m', text: '高山樱庵 → 高山浓飞巴士中心 4 号乘车口' },
      { type: 'bus', time: '50 分', text: '浓飞高速巴士（全车指定席）→ 白川乡合掌村巴士总站' },
    ],
  },
  'seg-f-takayama-fuji': {
    doorDuration: '门到门 6h 15m – 6h 45m',
    shortDesc: '高山→松本巴士 2h33m + JR梓号至甲府 + 富士急巴士（长途高强度日）',
    walkSummary: '总步行约 18 分钟（含 2 次换乘，冬季大雪可切名古屋→三岛备选）',
    originQuery: 'Takayama Ouan',
    destQuery: 'Kawaguchiko Station',
    checkedNote: '★ 实查预警：本段是全程最长移动日，建议 07:50 头班巴士出发并预留 25–30 分钟换乘缓冲；若担心疲劳建议改选「改法 A 松本拆分版」。',
    steps: [
      { type: 'walk', time: '5 分 · 350m', text: '高山樱庵 → 高山浓飞巴士中心（07:50 班次）' },
      { type: 'bus', time: '2h 33m', text: '浓飞/Alpico 巴士翻越安房隧道 → 松本巴士总站' },
      { type: 'walk', time: '换乘 20 分', text: '步行 4 分入 JR 松本站购买便当并上 2 号站台' },
      { type: 'rail', time: '1h 09m', text: 'JR 特急「梓号 Azusa」→ JR 甲府站（换乘缓冲 15–25 分）' },
      { type: 'bus', time: '1h 25m', text: '富士急直达巴士（甲府 → 河口湖站）→ 酒店接驳车 5 分入住' },
    ],
  },
  'seg-f-fuji-tokyo': {
    doorDuration: '门到门 2h 20m',
    shortDesc: '酒店接驳 5 分 + 富士回游号 1h55m 直达新宿 + 地铁抵酒店',
    walkSummary: '总步行约 12 分钟（若富士回游售罄可改高速巴士直达新宿 Busta）',
    originQuery: 'Kawaguchiko Station',
    destQuery: 'Shinjuku Station',
    checkedNote: '富士回游号每日仅 4 班且旺季极易售罄，提前 30 天在 JR East 官网锁定，或备选高速巴士（每 20–30 分一班）。',
    steps: [
      { type: 'bus', time: '5–10 分', text: '河口湖酒店免费送站车 → 河口湖站' },
      { type: 'rail', time: '1h 55m', text: 'JR 特急「富士回游号」（全车指定席零换乘）→ JR 新宿站' },
      { type: 'rail', time: '15 分', text: '换乘东京地铁至日本桥/银座下榻酒店存包' },
    ],
  },
  'seg-f-tokyo-osaka': {
    doorDuration: '门到门 3h 05m',
    shortDesc: '地铁/步行抵东京站 + 东海道新干线 Nozomi 2h25m + 地铁至本町',
    walkSummary: '总步行约 15 分钟（划右侧 E 座看富士山雪顶！）',
    originQuery: 'Tokyo Station',
    destQuery: 'Tokyu Stay Osaka Honmachi',
    checkedNote: '东京站发车约 40–45 分钟后右手边（E 座）可远眺富士山完整雪锥；抵新大阪转御堂筋线 11 分抵本町。',
    steps: [
      { type: 'walk', time: '10 分', text: '日本桥酒店步行/地铁 1 站 → JR 东京站东海道新干线闸口' },
      { type: 'shinkansen', time: '2h 25m', text: '东海道新干线 Nozomi 希望号（划右侧 E 座）→ 新大阪站' },
      { type: 'rail', time: '11 分', text: '大阪地铁御堂筋线（5 站）→ 本町站' },
      { type: 'walk', time: '7 分 · 550m', text: '步行抵「东急 Stay 大阪本町」领回京都寄送大箱' },
    ],
  },
  'seg-f-osaka-kix': {
    doorDuration: '门到门 55 分',
    shortDesc: '酒店打车 6 分或地铁至南海难波 + 蓝武士号 37 分直达机场',
    walkSummary: '满载行李极力推荐酒店打车 6 分钟至南海难波',
    originQuery: 'Tokyu Stay Osaka Honmachi',
    destQuery: 'Kansai International Airport Terminal 1',
    checkedNote: '返程携带满载伴手礼的 2 个大箱，打车 6 分直抵南海难波进站口最省体力。',
    steps: [
      { type: 'rail', time: '6 分打车 / 12 分地铁', text: '东急 Stay 大阪本町 → 南海难波站 9 号站台' },
      { type: 'rail', time: '37 分', text: '南海特急 Rapi:t β 蓝武士号（全车指定席）→ 关西机场站' },
      { type: 'walk', time: '5 分', text: '连廊步入国际出发大厅托运退税' },
    ],
  },

  // ---------------- 方案 D：11天4宿臻享版（feb2-11d） ----------------
  'seg-c-kix-kyoto': {
    doorDuration: '门到门 1h 30m',
    shortDesc: 'HARUKA 1h20m + 京都站步行 10 分（900m）',
    walkSummary: '总步行约 10 分钟（900 米）',
    originQuery: 'Kansai International Airport Terminal 1',
    destQuery: 'Onyado Nono Kyoto Shichijo Natural Hot Spring',
    checkedNote: 'HARUKA 直达京都站 30 号站台，出中央口步行 10 分或打车 3 分即抵御宿野乃。',
    steps: [
      { type: 'walk', time: '约 5 分', text: '关西机场连廊 → JR 关西机场站 3/4 号站台' },
      { type: 'rail', time: '1h 20m', text: 'JR 关空特急 HARUKA 直达 → JR 京都站 30 号站台' },
      { type: 'walk', time: '10 分 · 900m', text: '步行抵「御宿野乃京都七条」入住泡温泉' },
    ],
  },
  'seg-c-kyoto-uji': {
    doorDuration: '单程 38m',
    shortDesc: '步行 10 分抵京都站 + JR 奈良线快速 21 分抵宇治 + 步 8 分抵平等院',
    walkSummary: '单程步行约 18 分钟（轻装当日往返，直接刷西瓜卡）',
    originQuery: 'Onyado Nono Kyoto Shichijo Natural Hot Spring',
    destQuery: 'Byodoin Temple',
    checkedNote: 'JR 奈良线「みやこ路快速」21 分钟直达宇治站，免预约随时上车。',
    steps: [
      { type: 'walk', time: '10 分', text: '御宿野乃 → JR 京都站 9/10 号奈良线站台' },
      { type: 'rail', time: '21 分', text: 'JR 奈良线快速 → JR 宇治站' },
      { type: 'walk', time: '8 分 · 650m', text: '沿表参道抹茶街步行至平等院凤凰堂' },
    ],
  },
  'seg-c-kyoto-nagoya': {
    doorDuration: '门到门 52m（至名古屋换乘台）',
    shortDesc: '步行 13 分抵京都站 + 新干线 33 分直达名古屋',
    walkSummary: '步行 13 分钟（已黑猫寄走大箱）',
    originQuery: 'Onyado Nono Kyoto Shichijo Natural Hot Spring',
    destQuery: 'Nagoya Station',
    checkedNote: '京都站至名古屋新干线每 5–10 分钟一班，无缝衔接 JR 飞驒号。',
    steps: [
      { type: 'walk', time: '13 分 · 700m', text: '御宿野乃 → JR 京都站新干线 12 号站台' },
      { type: 'shinkansen', time: '33 分', text: '东海道新干线 Nozomi → JR 名古屋站 14 号站台' },
    ],
  },
  'seg-c-nagoya-takayama': {
    doorDuration: '门到门 2h 40m（含名古屋换乘）',
    shortDesc: '站内换乘 12 分 + JR 飞驒号 2h25m + 步 4 分抵高山樱庵',
    walkSummary: '总步行约 6 分钟（换乘极丝滑）',
    originQuery: 'Nagoya Station',
    destQuery: 'Takayama Ouan',
    checkedNote: 'HC85 新型混动宽景列车，强烈建议选右侧 C/D 座位俯瞰飞驒川冬日峡谷！',
    steps: [
      { type: 'walk', time: '换乘 12 分', text: '名古屋站新干线口直通在来线换乘闸机 → 11 号站台' },
      { type: 'rail', time: '2h 25m', text: 'JR 特急「飞驒号 Hida」→ JR 高山站' },
      { type: 'walk', time: '4 分 · 350m', text: 'JR 高山站东口步行 4 分至「高山樱庵」' },
    ],
  },
  'seg-c-takayama-shirakawago': {
    doorDuration: '单程 55m',
    shortDesc: '步行 5 分至浓飞巴士中心 + 高速巴士 50 分直达合掌村',
    walkSummary: '单程步行 5 分钟（350 米）',
    originQuery: 'Takayama Ouan',
    destQuery: 'Shirakawa-go Bus Terminal',
    checkedNote: '往返均须提前 30 天在 Japan Bus Online 预订指定席。',
    steps: [
      { type: 'walk', time: '5 分 · 350m', text: '高山樱庵 → 高山浓飞巴士中心 4 号口' },
      { type: 'bus', time: '50 分', text: '浓飞高速巴士直达 → 白川乡巴士总站' },
    ],
  },
  'seg-c-takayama-shinhotaka': {
    doorDuration: '单程 1h 40m',
    shortDesc: '步行 5 分 + 浓飞平汤/新穗高线 1h35m 直抵缆车站',
    walkSummary: '单程步行 5 分钟（在浓飞中心买「奥飞驒丸套票」立省）',
    originQuery: 'Takayama Ouan',
    destQuery: 'Shinhotaka Ropeway',
    checkedNote: '回程顺路在平汤温泉站下车泡「平汤之森」露天雪汤后再回高山，注意末班返高山车约 17:55！',
    steps: [
      { type: 'walk', time: '5 分 · 350m', text: '高山樱庵 → 高山浓飞巴士中心 5 号乘车口' },
      { type: 'bus', time: '1h 35m', text: '浓飞巴士「平汤·新穗高线」→ 新穗高缆车站（无需预约排队上车）' },
      { type: 'bus', time: '回程中停', text: '新穗高 → 平汤温泉站（35 分）泡汤 → 乘末班前巴士（58 分）返高山' },
    ],
  },
  'seg-c-takayama-gero': {
    doorDuration: '门到门 58m',
    shortDesc: '步行 4 分抵高山站 + JR 飞驒号 48 分 + 步 4 分抵水明馆',
    walkSummary: '总步行仅 8 分钟（下吕站出站即见水明馆接驳车/步行 250m）',
    originQuery: 'Takayama Ouan',
    destQuery: 'Gero Onsen Suimeikan',
    checkedNote: '周二平日入住避开日本周末温泉暴涨，14:00 抵达即可直接办理入住连泡三大名汤！',
    steps: [
      { type: 'walk', time: '4 分 · 350m', text: '高山樱庵 → JR 高山站' },
      { type: 'rail', time: '48 分', text: 'JR 特急「飞驒号」（飞驒川峡谷雪景）→ JR 下吕站' },
      { type: 'walk', time: '4 分 · 250m', text: '出站步行 250m 或乘免费迎宾巴士直抵「下吕水明馆」' },
    ],
  },
  'seg-c-gero-osaka': {
    doorDuration: '门到门 3h 05m',
    shortDesc: '步行 4 分 + 飞驒号 1h35m 抵名古屋 + 新干线 50 分 + 地铁 15 分',
    walkSummary: '总步行约 15 分钟（名古屋站换乘顺畅）',
    originQuery: 'Gero Onsen Suimeikan',
    destQuery: 'Tokyu Stay Osaka Honmachi',
    checkedNote: '抵大阪本町酒店即可领回京都黑猫寄送的大箱子，洗烘机一次洗清 5 天衣物。',
    steps: [
      { type: 'walk', time: '4 分 · 250m', text: '水明馆 → JR 下吕站' },
      { type: 'rail', time: '1h 35m', text: 'JR 特急「飞驒号」→ JR 名古屋站' },
      { type: 'shinkansen', time: '50 分', text: '站内换乘东海道新干线 Nozomi → 新大阪站' },
      { type: 'rail', time: '11 分 + 步 7 分', text: '大阪地铁御堂筋线 → 本町站 → 步行抵「东急 Stay 大阪本町」' },
    ],
  },
  'seg-c-osaka-kix': {
    doorDuration: '门到门 55 分',
    shortDesc: '打车 6 分至南海难波 + 蓝武士号 37 分抵关西机场',
    walkSummary: '推荐打车 6 分直达南海难波免拖大箱转地铁',
    originQuery: 'Tokyu Stay Osaka Honmachi',
    destQuery: 'Kansai International Airport Terminal 1',
    checkedNote: '门到门不到 1 小时，午后返程从容逛机场免税店。',
    steps: [
      { type: 'rail', time: '6 分打车', text: '东急 Stay 大阪本町 → 南海难波站 9 号站台' },
      { type: 'rail', time: '37 分', text: '南海特急 Rapi:t β → 关西机场站' },
      { type: 'walk', time: '5 分', text: '连廊步入国际出发大厅' },
    ],
  },

  // ---------------- 方案 E：大阪往返 4 宿省心版（osaka-loop） ----------------
  'seg-b-kix-kyoto': {
    doorDuration: '门到门 1h 35m',
    shortDesc: 'HARUKA 1h20m 抵京都站 + 地铁乌丸线 3 分抵四条 + 步 6 分',
    walkSummary: '总步行约 11 分钟（四条河原町商圈交通极便利）',
    originQuery: 'Kansai International Airport Terminal 1',
    destQuery: 'Mitsui Garden Hotel Kyoto Shijo',
    checkedNote: '抵京都站后转地铁乌丸线仅 2 站（3 分钟）到四条站，或出站打车 8 分钟直达酒店门口。',
    steps: [
      { type: 'rail', time: '1h 20m', text: 'JR 关空特急 HARUKA → JR 京都站' },
      { type: 'rail', time: '3 分', text: '京都市营地铁乌丸线（2 站）→ 四条站 2 号出口' },
      { type: 'walk', time: '6 分 · 450m', text: '步行抵「三井花园酒店 京都四条」' },
    ],
  },
  'seg-b-kyoto-nagoya': {
    doorDuration: '门到门 50m',
    shortDesc: '地铁 3 分抵京都站 + 新干线 33 分直达名古屋',
    walkSummary: '总步行约 10 分钟（已黑猫寄走大箱）',
    originQuery: 'Mitsui Garden Hotel Kyoto Shijo',
    destQuery: 'Nagoya Station',
    checkedNote: '轻装从四条乘地铁 2 站直达京都站新干线闸口。',
    steps: [
      { type: 'rail', time: '3 分 + 步 6 分', text: '三井花园四条 → 地铁四条站 → JR 京都站新干线站台' },
      { type: 'shinkansen', time: '33 分', text: '东海道新干线 Nozomi → JR 名古屋站' },
    ],
  },
  'seg-b-nagoya-takayama': {
    doorDuration: '门到门 2h 40m',
    shortDesc: '名古屋站内换乘 12 分 + JR 飞驒号 2h25m + 步 4 分',
    walkSummary: '总步行约 6 分钟',
    originQuery: 'Nagoya Station',
    destQuery: 'Takayama Ouan',
    checkedNote: '划右侧 C/D 座位，窗外由绿野渐变为飞驒银白雪原。',
    steps: [
      { type: 'walk', time: '换乘 12 分', text: '名古屋站新干线转 JR 在来线 11 号站台' },
      { type: 'rail', time: '2h 25m', text: 'JR 特急「飞驒号」→ JR 高山站' },
      { type: 'walk', time: '4 分 · 350m', text: '步行抵「高山樱庵」' },
    ],
  },
  'seg-b-takayama-shirakawago': {
    doorDuration: '单程 55m',
    shortDesc: '步行 5 分至浓飞巴士中心 + 50 分直达合掌村',
    walkSummary: '单程步行 5 分钟',
    originQuery: 'Takayama Ouan',
    destQuery: 'Shirakawa-go Bus Terminal',
    checkedNote: '必须提前 30 天预订往返指定席。',
    steps: [
      { type: 'walk', time: '5 分', text: '高山樱庵 → 高山浓飞巴士中心 4 号口' },
      { type: 'bus', time: '50 分', text: '浓飞高速巴士 → 白川乡巴士总站' },
    ],
  },
  'seg-b-takayama-shinhotaka': {
    doorDuration: '单程 1h 40m',
    shortDesc: '步行 5 分 + 浓飞巴士 1h35m 抵新穗高（回程停平汤泡汤）',
    walkSummary: '单程步行 5 分钟',
    originQuery: 'Takayama Ouan',
    destQuery: 'Shinhotaka Ropeway',
    checkedNote: '高山樱庵连住 3 晚无需换房，注意平汤温泉回高山末班车约 17:55。',
    steps: [
      { type: 'walk', time: '5 分', text: '高山樱庵 → 浓飞巴士中心 5 号口' },
      { type: 'bus', time: '1h 35m', text: '浓飞平汤·新穗高线 → 新穗高双层缆车站' },
      { type: 'bus', time: '回程停平汤', text: '回程顺路平汤温泉泡雪见汤后返回高山' },
    ],
  },
  'seg-b-takayama-gero': {
    doorDuration: '门到门 58m',
    shortDesc: '步 4 分 + JR 飞驒号 48 分 + 步 4 分抵水明馆',
    walkSummary: '总步行仅 8 分钟',
    originQuery: 'Takayama Ouan',
    destQuery: 'Gero Onsen Suimeikan',
    checkedNote: '周二平日入住水明馆性价比极高。',
    steps: [
      { type: 'walk', time: '4 分', text: '高山樱庵 → JR 高山站' },
      { type: 'rail', time: '48 分', text: 'JR 飞驒号 → JR 下吕站' },
      { type: 'walk', time: '4 分 · 250m', text: '出站步行 250m 抵「下吕水明馆」' },
    ],
  },
  'seg-b-gero-osaka': {
    doorDuration: '门到门 3h 05m',
    shortDesc: '飞驒号 1h35m + 新干线 50 分 + 地铁御堂筋线 14 分抵心斋桥',
    walkSummary: '总步行约 14 分钟',
    originQuery: 'Gero Onsen Suimeikan',
    destQuery: 'Sotetsu Fresa Inn Osaka-Shinsaibashi',
    checkedNote: '抵达心斋桥酒店大堂领回京都寄送的大箱子。',
    steps: [
      { type: 'rail', time: '1h 35m', text: 'JR 下吕站乘飞驒号 → JR 名古屋站' },
      { type: 'shinkansen', time: '50 分', text: '换乘东海道新干线 Nozomi → 新大阪站' },
      { type: 'rail', time: '14 分 + 步 5 分', text: '御堂筋线至心斋桥站 → 步行抵酒店' },
    ],
  },
  'seg-b-osaka-kix': {
    doorDuration: '门到门 52 分',
    shortDesc: '心斋桥打车 5 分或地铁 1 站至南海难波 + 蓝武士号 37 分',
    walkSummary: '满载伴手礼推荐打车 5 分钟直达南海难波',
    originQuery: 'Sotetsu Fresa Inn Osaka-Shinsaibashi',
    destQuery: 'Kansai International Airport Terminal 1',
    checkedNote: '心斋桥离南海难波仅 1.2km，打车最省力。',
    steps: [
      { type: 'rail', time: '5 分打车', text: '相铁心斋桥 → 南海难波站 9 号站台' },
      { type: 'rail', time: '37 分', text: '南海特急 Rapi:t → 关西机场站' },
    ],
  },

  // ---------------- 方案 F：大阪进名古屋出 5 宿版（open-jaw） ----------------
  'seg-kix-namba': {
    doorDuration: '门到门 52 分',
    shortDesc: '蓝武士号 38 分抵南海难波 + 地铁 1 站/打车 5 分抵心斋桥',
    walkSummary: '总步行约 10 分钟',
    originQuery: 'Kansai International Airport Terminal 1',
    destQuery: 'Sotetsu Fresa Inn Osaka-Shinsaibashi',
    checkedNote: '首次抵日零迷路：KIX 连廊直入南海电铁站台，全车指定席 38 分钟进市心。',
    steps: [
      { type: 'rail', time: '38 分', text: '南海特急 Rapi:t 蓝武士号 → 南海难波站' },
      { type: 'rail', time: '5 分打车 / 10 分地铁', text: '御堂筋线 1 站至心斋桥站 → 步行 5 分抵酒店' },
    ],
  },
  'seg-osaka-kyoto': {
    doorDuration: '门到门 1h 05m',
    shortDesc: '地铁 7 分至梅田 + 阪急特急 43 分抵乌丸 + 步 6 分抵三井花园',
    walkSummary: '总步行约 14 分钟（可加 ¥500 选 PRiVACE 指定席）',
    originQuery: 'Sotetsu Fresa Inn Osaka-Shinsaibashi',
    destQuery: 'Mitsui Garden Hotel Kyoto Shijo',
    checkedNote: '阪急乌丸站距三井花园四条极近，避开京都站人潮。',
    steps: [
      { type: 'rail', time: '7 分', text: '心斋桥乘御堂筋线 → 梅田站，步行 5 分转阪急大阪梅田站' },
      { type: 'rail', time: '43 分', text: '阪急京都本线特急 → 乌丸站' },
      { type: 'walk', time: '6 分 · 450m', text: '步行抵「三井花园酒店 京都四条」' },
    ],
  },
  'seg-kyoto-nagoya': {
    doorDuration: '门到门 50m',
    shortDesc: '地铁 3 分抵京都站 + 新干线 33 分直抵名古屋',
    walkSummary: '总步行约 10 分钟（已黑猫直寄大箱去名古屋）',
    originQuery: 'Mitsui Garden Hotel Kyoto Shijo',
    destQuery: 'Nagoya Station',
    checkedNote: '大箱已直寄名古屋站前大和 ROYNET，轻装北上泡温泉！',
    steps: [
      { type: 'rail', time: '3 分 + 步 6 分', text: '四条站乘乌丸线 → JR 京都站新干线口' },
      { type: 'shinkansen', time: '33 分', text: '东海道新干线 Nozomi → JR 名古屋站' },
    ],
  },
  'seg-nagoya-gero': {
    doorDuration: '门到门 1h 52m',
    shortDesc: '站内换乘 12 分 + JR 飞驒号 1h35m + 步 4 分抵水明馆',
    walkSummary: '总步行约 6 分钟',
    originQuery: 'Nagoya Station',
    destQuery: 'Gero Onsen Suimeikan',
    checkedNote: '下吕站步行 250m 即达水明馆。',
    steps: [
      { type: 'walk', time: '换乘 12 分', text: '名古屋站换乘 JR 11 号飞驒号站台' },
      { type: 'rail', time: '1h 35m', text: 'JR 特急「飞驒号」→ JR 下吕站' },
      { type: 'walk', time: '4 分 · 250m', text: '步行抵「下吕水明馆」' },
    ],
  },
  'seg-gero-takayama': {
    doorDuration: '门到门 58m',
    shortDesc: '步 4 分 + JR 飞驒号 48 分 + 步 4 分抵高山樱庵',
    walkSummary: '总步行仅 8 分钟',
    originQuery: 'Gero Onsen Suimeikan',
    destQuery: 'Takayama Ouan',
    checkedNote: '沿途进入飞驒深雪峡谷，冬景极美。',
    steps: [
      { type: 'walk', time: '4 分', text: '水明馆 → JR 下吕站' },
      { type: 'rail', time: '48 分', text: 'JR 特急「飞驒号」→ JR 高山站' },
      { type: 'walk', time: '4 分 · 350m', text: '步行抵「高山樱庵」' },
    ],
  },
  'seg-takayama-shirakawago': {
    doorDuration: '单程 55m',
    shortDesc: '步 5 分 + 浓飞高速巴士 50 分直达合掌村',
    walkSummary: '单程步行 5 分钟',
    originQuery: 'Takayama Ouan',
    destQuery: 'Shirakawa-go Bus Terminal',
    checkedNote: '务必提前 30 天抢订往返指定席。',
    steps: [
      { type: 'walk', time: '5 分', text: '高山樱庵 → 高山浓飞巴士中心' },
      { type: 'bus', time: '50 分', text: '浓飞高速巴士 → 白川乡合掌村' },
    ],
  },
  'seg-takayama-shinhotaka': {
    doorDuration: '单程 1h 40m',
    shortDesc: '高山 → 新穗高缆车 → 平汤温泉 → 返高山站（再衔飞驒号赴名古屋）',
    walkSummary: '单程步行 5 分钟（★ 注意返高山衔接 17:38 飞驒号的时间！）',
    originQuery: 'Takayama Ouan',
    destQuery: 'Shinhotaka Ropeway',
    checkedNote: '★ 节奏提醒：当天早起 07:40 出发乘缆车与平汤泡汤，务必搭 15:40 左右巴士回高山，预留 40 分钟衔接晚间飞驒号去名古屋！',
    steps: [
      { type: 'bus', time: '1h 35m', text: '高山浓飞巴士中心（07:40）→ 新穗高双层缆车站' },
      { type: 'bus', time: '回程停平汤', text: '游览后停平汤温泉 1.5h，乘 15:40 巴士返回高山站取小包' },
    ],
  },
  'seg-takayama-nagoya': {
    doorDuration: '门到门 2h 35m',
    shortDesc: 'JR 飞驒号 2h20m 直达名古屋站 + 步行 5 分抵大和 ROYNET',
    walkSummary: '总步行仅 5 分钟（前台直接领回京都寄来的大箱子）',
    originQuery: 'Takayama Station',
    destQuery: 'Daiwa Roynet Hotel Nagoya-Ekimae',
    checkedNote: '飞驒号末班车约 18:45 发车，切勿错过！抵站步行 5 分即达名铁百货对面酒店。',
    steps: [
      { type: 'rail', time: '2h 20m', text: 'JR 特急「飞驒号」（17:38 / 18:45 末班）→ JR 名古屋站' },
      { type: 'walk', time: '5 分 · 400m', text: '樱通口步行 5 分至「名古屋站前大和 ROYNET」领大箱' },
    ],
  },
  'seg-nagoya-ngo': {
    doorDuration: '门到门 38m',
    shortDesc: '步 4 分至名铁名古屋站 + μSKY 全车指定席 28 分直达机场',
    walkSummary: '总步行约 8 分钟（名铁百货楼下即进站，极度省心）',
    originQuery: 'Daiwa Roynet Hotel Nagoya-Ekimae',
    destQuery: 'Chubu Centrair International Airport',
    checkedNote: '中部国际机场规模紧凑高效，提前 2.5 小时到达即可从容逛灯笼横丁与观景露台。',
    steps: [
      { type: 'walk', time: '4 分 · 300m', text: '大和 ROYNET → 名铁名古屋站 μSKY 专属站台' },
      { type: 'rail', time: '28 分', text: '名铁特急 μSKY（全车指定席）→ 中部国际机场站' },
      { type: 'walk', time: '4 分', text: '步入国际出发大厅办托运退税' },
    ],
  },

  // ---------------- 奥飞驒 4 宿慢游版（okuhida-slow）门到门真实接驳 ----------------
  'seg-k-kix-kyoto': {
    doorDuration: '门到门 1h 30m',
    shortDesc: '航站楼步 5 分 + HARUKA 直达京都 + 步 10 分抵酒店',
    walkSummary: '总步行约 10 分钟（900 米，或出站打车 3 分钟）',
    originQuery: 'Kansai International Airport Terminal 1',
    destQuery: 'Onyado Nono Kyoto Shichijo Natural Hot Spring',
    checkedNote: '关西 T1 二楼连廊直通 JR 站，HARUKA 直达京都站 30 号站台，拖大箱建议中央口打车 3 分钟直达酒店门前。',
    steps: [
      { type: 'walk', time: '约 5 分', text: '关西机场 T1 航站楼 2F 连廊 → JR 关西机场站 3/4 号站台' },
      { type: 'rail', time: '1h 20m', text: 'JR 关空特急 HARUKA（直达）→ JR 京都站 30 号站台' },
      { type: 'walk', time: '10 分 · 900m', text: '京都站中央口出站 → 步行（或打车 3 分）至「御宿野乃京都七条」' },
    ],
  },
  'seg-k-kyoto-takayama': {
    doorDuration: '门到门 3h 29m',
    shortDesc: '京都站新干线 33 分至名古屋 + 换飞驒号 2h 25m 抵高山樱庵',
    walkSummary: '总步行约 19 分钟（大箱已从京都黑猫直寄大阪，轻装换乘）',
    originQuery: 'Onyado Nono Kyoto Shichijo Natural Hot Spring',
    destQuery: 'Takayama Ouan',
    checkedNote: '大行李箱已在 Day 3 晚寄往大阪，名古屋站新干线转 JR 在来线 11 号站台预留 15 分钟即可顺带买便当。',
    steps: [
      { type: 'walk', time: '10 分 · 750m', text: '御宿野乃京都七条 → JR 京都站新干线 12 号站台' },
      { type: 'shinkansen', time: '33 分', text: '东海道新干线 Nozomi 希望号（直达）→ 名古屋站' },
      { type: 'walk', time: '换乘 15 分', text: '名古屋站内通道至 JR 在来线 11 号站台（顺手买热便当）' },
      { type: 'rail', time: '2h 25m', text: 'JR 特急「飞驒号 Hida」（右侧 C/D 靠窗看雪谷）→ JR 高山站' },
      { type: 'walk', time: '5 分 · 350m', text: '高山站东口 → 步行至「高山樱庵」办入住' },
    ],
  },
  'seg-k-takayama-shirakawago': {
    doorDuration: '单程 55m（往返）',
    shortDesc: '高山樱庵步 5 分至浓飞巴士总站 + 高速巴士 50 分直达白川乡',
    walkSummary: '单程步行仅 5 分钟（高山樱庵出门即达巴士中心）',
    originQuery: 'Takayama Ouan',
    destQuery: 'Shirakawa-go Bus Terminal',
    checkedNote: '2/6 除夕务必提前 30 天整（1/6 09:00）在 Japan Bus Online 抢订往返指定席。',
    steps: [
      { type: 'walk', time: '5 分 · 350m', text: '高山樱庵 → 高山浓飞巴士中心 4 号站台' },
      { type: 'bus', time: '50 分', text: '浓飞高速巴士（全席指定）→ 白川乡合掌村巴士总站' },
    ],
  },
  'seg-k-takayama-okuhida': {
    doorDuration: '门到门 1h 10m',
    shortDesc: '高山樱庵步 5 分 + 浓飞巴士 60 分直达平汤温泉深山樱庵',
    walkSummary: '总步行约 10 分钟（全线免抢票、随到随上）',
    originQuery: 'Takayama Ouan',
    destQuery: 'Miyama Ouan Okuhida Onsen',
    checkedNote: '浓飞巴士平汤线每小时 1 班（如 10:40 / 11:40 发车），在「平汤温泉」站下车步行 5 分钟即达深山樱庵。',
    steps: [
      { type: 'walk', time: '5 分 · 350m', text: '高山樱庵 → 高山浓飞巴士中心 5 号站台' },
      { type: 'bus', time: '1h 00m', text: '浓飞巴士「平汤 · 新穗高线」→ 平汤温泉巴士总站' },
      { type: 'walk', time: '5 分 · 380m', text: '平汤温泉总站 → 步行至「匠之宿 深山樱庵」寄存双肩包' },
    ],
  },
  'seg-k-okuhida-shinhotaka': {
    doorDuration: '单程 38m（往返）',
    shortDesc: '深山樱庵步 5 分 + 浓飞巴士 33 分直达新穗高双层缆车站',
    walkSummary: '单程步行 5 分钟（住奥飞驒比从高山出发省 2 小时往返！）',
    originQuery: 'Miyama Ouan Okuhida Onsen',
    destQuery: 'Shinhotaka Ropeway',
    checkedNote: '平汤发往新穗高缆车每小时 1 班，可根据当天早晨山顶 Webcam 实况弹性选择 D7 下午或 D8 上午冲顶。',
    steps: [
      { type: 'walk', time: '5 分 · 380m', text: '深山樱庵 → 平汤温泉巴士总站 1 号站台' },
      { type: 'bus', time: '33 分', text: '浓飞巴士「新穗高线」→ 终点「新穗高缆车站」' },
    ],
  },
  'seg-k-okuhida-osaka': {
    doorDuration: '门到门约 5h 15m',
    shortDesc: '平汤巴士 1h 回高山 + 飞驒号 2h25m 至名古屋 + 新干线 50m 抵大阪本町',
    walkSummary: '总步行约 18 分钟（全程仅背轻便双肩包，抵大阪大堂领大箱）',
    originQuery: 'Miyama Ouan Okuhida Onsen',
    destQuery: 'Tokyu Stay Osaka Hommachi',
    checkedNote: '建议 09:30 从平汤巴士总站出发，10:30 抵高山站买飞驒牛寿司便当，无缝换乘 11:02 飞驒号 → 13:33 名古屋 → 13:52 新干线 → 14:42 新大阪。',
    steps: [
      { type: 'walk', time: '5 分 · 380m', text: '深山樱庵 → 平汤温泉巴士总站（搭约 09:30 班次）' },
      { type: 'bus', time: '1h 00m', text: '浓飞巴士 → 高山浓飞巴士中心（紧邻 JR 高山站）' },
      { type: 'walk', time: '换乘 25 分', text: 'JR 高山站购飞驒牛热便当，入站候车' },
      { type: 'rail', time: '2h 25m', text: 'JR 特急「飞驒号 Hida」→ 名古屋站' },
      { type: 'shinkansen', time: '50 分', text: '东海道新干线 Nozomi 希望号 → 新大阪站' },
      { type: 'rail', time: '15 分', text: '大阪地铁御堂筋线 → 本町站（步行 3 分抵东急 Stay 领大箱）' },
    ],
  },
  'seg-k-osaka-kix': {
    doorDuration: '门到门 55m',
    shortDesc: '本町地铁 2 站抵难波 + 南海特急蓝武士 Rapi:t 38 分直达机场',
    walkSummary: '总步行约 9 分钟（全站电梯齐全，推大行李箱顺畅）',
    originQuery: 'Tokyu Stay Osaka Hommachi',
    destQuery: 'Kansai International Airport Terminal 1',
    checkedNote: '南海难波站检票口就在高岛屋 3F，Rapi:t 全车指定席自带专属行李架，比机场大巴更准点不堵车。',
    steps: [
      { type: 'walk', time: '3 分', text: '东急 Stay 大阪本町 → 地铁本町站' },
      { type: 'rail', time: '5 分', text: '御堂筋线（2 站）→ 难波站，依路标步 5 分至南海难波站' },
      { type: 'rail', time: '38 分', text: '南海特急 Rapi:t（全席指定）→ 关西国际机场站 T1' },
    ],
  },
};

// ============================================================================
// 二、融合式每日时间轴（每件事只出现 1 次：自动绑定 transitId / spotId / stayId）
// ============================================================================
export const ROUTE_SCHEDULES = {
  // ---------------- 最新主推：11天京都 + 高山 + 奥飞驒温泉 4 宿慢游版（okuhida-slow） ----------------
  'okuhida-slow': {
    1: [
      { time: '午后出发', kind: 'transit', transitId: 'seg-k-hkg-kix', title: '香港 → 大阪关西机场（参考直飞航班）' },
      { time: '20:16–21:46', kind: 'transit', transitId: 'seg-k-kix-kyoto', title: '关西机场 → 御宿野乃京都七条（HARUKA 直达）' },
      { time: '22:00 入住', kind: 'stay', stayId: 'stay-k-kyoto', note: '泡天然温泉「莲花之汤」+ 免费夜宵酱油拉面' },
    ],
    2: [
      { time: '08:45–11:30', kind: 'spot', spotId: 'spot-k-kiyomizu', note: '打车直上清水道山门，一路下坡漫步二年坂三年坂' },
      { time: '12:00–14:00', kind: 'meal', title: '东山/河原町暖胃午餐 + 咖啡甜品小憩' },
      { time: '16:30–18:30', kind: 'spot', spotId: 'spot-k-gion', note: '蓝调时刻逛祇园花见小路、白川巽桥与鸭川暮色' },
      { time: '19:00–20:30', kind: 'meal', title: '先斗町/四条高口碑京都和牛寿喜烧晚餐' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-k-kyoto' },
    ],
    3: [
      { time: '09:00–11:45', kind: 'spot', spotId: 'spot-k-arashiyama', note: 'JR 嵯峨野线 17 分直达岚山，漫步静谧竹林与天龙寺' },
      { time: '11:45–13:30', kind: 'spot', spotId: 'spot-k-togetsukyo', note: '桂川渡月桥冬影 + 河畔热咖啡与岚山汤豆腐午餐' },
      { time: '15:00–16:45', kind: 'spot', spotId: 'spot-k-fushimi', note: '午后斜阳漫步伏见稻荷千本鸟居' },
      { time: '19:30 前寄箱', kind: 'meal', title: '在御宿野乃前台将大行李箱黑猫直寄 Day 9 大阪东急 Stay 本町' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-k-kyoto' },
    ],
    4: [
      { time: '08:50–12:20', kind: 'transit', transitId: 'seg-k-kyoto-takayama', title: '御宿野乃 → 高山樱庵（新干线+飞驒号雪谷观景）' },
      { time: '13:00–16:30', kind: 'spot', spotId: 'spot-k-oldtown', note: '寄存背包后漫步江户三町古街、品飞驒牛寿司与清酒' },
      { time: '17:30–19:30', kind: 'meal', title: '高山「味藏天国 / 丸明」炭火 A5 飞驒牛晚餐' },
      { time: '当晚下榻', kind: 'stay', stayId: 'stay-k-takayama', note: '入住高山樱庵（连住 3 晚），享顶楼免费包场雪景私汤' },
    ],
    5: [
      { time: '08:50–09:40', kind: 'transit', transitId: 'seg-k-takayama-shirakawago', title: '高山樱庵 → 白川乡合掌村（浓飞巴士往返）' },
      { time: '09:45–14:30', kind: 'spot', spotId: 'spot-k-shirakawago', note: '除夕赏雪！城山展望台全景 + 和田家围炉 + 三小屋雪景' },
      { time: '16:30–18:00', kind: 'spot', spotId: 'spot-k-bridge', note: '乘 14:35/15:15 巴士返高山，逛宫川中桥雪夜' },
      { time: '19:00 除夕跨年', kind: 'stay', stayId: 'stay-k-takayama', note: '享用高山飞驒牛暖锅除夕夜 + 顶楼露天私汤跨年' },
    ],
    6: [
      { time: '睡到自然醒', kind: 'meal', title: '正月初一不赶车！慵懒晨起泡个早汤再出门' },
      { time: '09:45–12:15', kind: 'spot', spotId: 'spot-k-morning-market', note: '逛宫川朝市吃烤飞驒牛串、手冲咖啡 + 高山阵屋雪庭' },
      { time: '14:00–16:30', kind: 'spot', spotId: 'spot-k-sake-chill', note: '百年清酒造自助试饮 + 町屋咖啡馆窗边看雪发呆' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-k-takayama', note: '第三晚零打包挪窝，悠闲休整为奥飞驒秘汤蓄力' },
    ],
    7: [
      { time: '10:35–11:45', kind: 'transit', transitId: 'seg-k-takayama-okuhida', title: '高山樱庵 → 奥飞驒平汤温泉（仅 1 小时直达雪谷）' },
      { time: '12:30–14:45', kind: 'spot', spotId: 'spot-k-hirayu-falls', note: '探访平汤大瀑布冬季冰瀑（如今天大晴也可直接先上新穗高缆车！）' },
      { time: '15:00 入住', kind: 'spot', spotId: 'spot-k-miyama-onsen', note: '入住「匠之宿 深山樱庵」，先泡首轮露天雪见秘汤' },
      { time: '18:00 会席晚餐', kind: 'stay', stayId: 'stay-k-okuhida', note: '周一全平日价连住 2 晚，享飞驒牛朴叶味噌一泊二食' },
    ],
    8: [
      { time: '08:50–09:28', kind: 'transit', transitId: 'seg-k-okuhida-shinhotaka', title: '平汤温泉 → 新穗高双层缆车站（往返 · 单程仅 33 分）' },
      { time: '09:30–13:00', kind: 'spot', spotId: 'spot-k-shinhotaka', note: '视天气登 2,156m 雪峰展望台，走 3 米雪之回廊打卡山顶邮筒' },
      { time: '14:30–17:30', kind: 'spot', spotId: 'spot-k-okuhida-relax', note: '返旅馆二刷雪见私汤（如遇大风停运可无缝切换「平汤之森」16 汤）' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-k-okuhida', note: '连住第 2 晚不重样会席晚餐，彻底沉浸深山秘汤' },
    ],
    9: [
      { time: '09:30–14:45', kind: 'transit', transitId: 'seg-k-okuhida-osaka', title: '奥飞驒平汤 → 经高山换飞驒号+新干线返大阪本町' },
      { time: '15:00 领回大箱', kind: 'stay', stayId: 'stay-k-osaka', note: '东急 Stay 大堂直接领回京都寄来的大箱子，房内洗烘冬衣' },
      { time: '17:30–20:30', kind: 'spot', spotId: 'spot-k-dotonbori', note: '步行逛心斋桥、打卡道顿堀夜景与蟹道乐/章鱼烧' },
    ],
    10: [
      { time: '09:45–11:30', kind: 'spot', spotId: 'spot-k-osaka-castle', note: '大阪城公园早梅与天守阁（或改去黑门市场吃海鲜早午餐）' },
      { time: '13:30–19:30', kind: 'spot', spotId: 'spot-k-umeda-shop', note: '心斋桥/梅田百货电器药妆集中退税采购 + 蓝天大厦日落夜景' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-k-osaka', note: '轻松整理战利品装箱打包，准备明日午后返港' },
    ],
    11: [
      { time: '10:00–10:55', kind: 'transit', transitId: 'seg-k-osaka-kix', title: '大阪东急 Stay → 关西国际机场 T1（南海 Rapi:t）' },
      { time: '11:00–13:15', kind: 'spot', spotId: 'spot-k-kix-return', note: '托运退税 + 关西 T1 免税店最后补货日本零食与清酒' },
      { time: '午后返港', kind: 'transit', transitId: 'seg-k-kix-hkg', title: '大阪关西 → 香港（参考直飞航班）' },
    ],
  },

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

  // ---------------- 方案 C：11天富士山雪国东京环线（fuji-grand） ----------------
  'fuji-grand': {
    1: [
      { time: '午后出发', kind: 'transit', transitId: 'seg-f-hkg-kix', title: '香港 → 大阪关西机场（参考直飞航班）' },
      { time: '20:16–21:46', kind: 'transit', transitId: 'seg-f-kix-kyoto', title: '关西机场 → 御宿野乃京都七条' },
      { time: '22:00 入住', kind: 'stay', stayId: 'stay-f-kyoto', note: '泡天然温泉大浴场 + 吃免费热夜鸣拉面' },
    ],
    2: [
      { time: '09:00–11:30', kind: 'spot', spotId: 'spot-f-kiyomizu', note: '酒店打车 12 分直抵山门，顺坡逛二年坂三年坂', mapsFrom: 'Onyado Nono Kyoto Shichijo Natural Hot Spring', mapsTo: 'Kiyomizu-dera' },
      { time: '12:00–16:30', kind: 'meal', title: '东山京料理午餐 → 八坂神社、锦市场漫步' },
      { time: '17:00–18:30', kind: 'spot', spotId: 'spot-f-gion', note: '花见小路与鸭川暮色后晚餐' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-f-kyoto' },
    ],
    3: [
      { time: '09:00–12:00', kind: 'spot', spotId: 'spot-f-arashiyama', note: 'JR 嵯峨野线 17 分直达岚山竹林小径', mapsFrom: 'Onyado Nono Kyoto Shichijo Natural Hot Spring', mapsTo: 'Arashiyama Bamboo Forest' },
      { time: '12:00–13:30', kind: 'spot', spotId: 'spot-f-togetsukyo', note: '桂川渡月桥畔午茶与暖荞麦面' },
      { time: '14:45–16:45', kind: 'spot', spotId: 'spot-f-fushimi', note: 'JR 奈良线 5 分直抵稻荷拍斜阳千本鸟居' },
      { time: '18:30 寄箱', kind: 'stay', stayId: 'stay-f-kyoto', note: '★ 前台黑猫直寄 2 个大箱至 2/10 大阪酒店！' },
    ],
    4: [
      { time: '08:40–12:17', kind: 'transit', transitId: 'seg-f-kyoto-takayama', title: '御宿野乃 → 高山樱庵（新干线 + JR 飞驒号）' },
      { time: '12:30–14:30', kind: 'spot', spotId: 'spot-f-sanmachi', note: '存包后步行逛上三之町古街，吃飞驒牛握寿司' },
      { time: '14:30–16:30', kind: 'spot', spotId: 'spot-f-bridge', note: '宫川中桥雪中朱红木桥漫步' },
      { time: '18:30 除夕宴', kind: 'spot', spotId: 'spot-f-beef', note: '★ 除夕炭火 A5 飞驒牛烤肉大餐（提前预约）' },
      { time: '21:00 入住', kind: 'stay', stayId: 'stay-f-takayama', note: '顶楼雪景私汤跨年 + 免费夜鸣拉面' },
    ],
    5: [
      { time: '08:45–09:40', kind: 'transit', transitId: 'seg-f-takayama-shirakawago', title: '高山樱庵 → 白川乡合掌村（单程 55m）' },
      { time: '09:45–12:30', kind: 'spot', spotId: 'spot-f-shirakawa-view', note: '登城山展望台拍厚雪童话合掌村' },
      { time: '13:00–15:10', kind: 'spot', spotId: 'spot-f-shirakawa-houses', note: '漫步荻町古村三小屋，15:30 巴士返高山' },
      { time: '16:30 续住', kind: 'stay', stayId: 'stay-f-takayama', note: '回高山樱庵泡汤休息，早睡养精蓄锐' },
    ],
    6: [
      { time: '07:45–14:20', kind: 'transit', transitId: 'seg-f-takayama-fuji', title: '高山樱庵 → 河口湖（经松本+甲府长途跨区 · 约 6h 15m）' },
      { time: '15:00–17:30', kind: 'spot', spotId: 'spot-f-kawaguchiko', note: '抵河口湖畔守候雪顶富士山粉金夕阳' },
      { time: '18:00 入住', kind: 'stay', stayId: 'stay-f-fuji', note: '入住富士河口湖度假温泉，缓解长途车程疲劳' },
    ],
    7: [
      { time: '06:30–07:30', kind: 'meal', title: '清晨湖畔无风时段守候金色「赤富士」与「逆富士」' },
      { time: '09:00–11:30', kind: 'spot', spotId: 'spot-f-chureito', note: '新仓山浅间公园拍五重塔与富士山同框' },
      { time: '13:30–16:30', kind: 'spot', spotId: 'spot-f-oishi', note: '大石公园湖景暖咖啡 + 天上山全景缆车' },
      { time: '17:30 续住', kind: 'stay', stayId: 'stay-f-fuji' },
    ],
    8: [
      { time: '09:30–11:50', kind: 'transit', transitId: 'seg-f-fuji-tokyo', title: '河口湖 → 东京新宿（JR 富士回游号直达）' },
      { time: '12:30–16:00', kind: 'meal', title: '东京酒店存包 → 银座/表参道都市午餐与街拍' },
      { time: '16:30–19:00', kind: 'spot', spotId: 'spot-f-shibuya', note: '★ 提前预约日落场 SHIBUYA SKY 俯瞰东京塔与夕阳富士' },
      { time: '20:30 入住', kind: 'stay', stayId: 'stay-f-tokyo', note: '入住东京日本桥/银座酒店' },
    ],
    9: [
      { time: '09:30–12:35', kind: 'transit', transitId: 'seg-f-tokyo-osaka', title: '东京站 → 大阪本町（东海道新干线 · 划右侧 E 座再别富士）' },
      { time: '13:30 入住', kind: 'stay', stayId: 'stay-f-osaka', note: '领回京都直寄的 2 个大箱，房内洗烘衣物' },
      { time: '17:30–21:00', kind: 'spot', spotId: 'spot-f-dotonbori', note: '心斋桥与道顿堀运河夜景美食' },
    ],
    10: [
      { time: '09:45–12:00', kind: 'spot', spotId: 'spot-f-castle', note: '大阪城天守阁与 2 月早春梅林' },
      { time: '12:30–16:30', kind: 'meal', title: '黑门市场午餐 + 心斋桥集中买伴手礼' },
      { time: '17:00–19:00', kind: 'spot', spotId: 'spot-f-umeda', note: '梅田蓝天大厦落日展望台 + 庆功晚餐' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-f-osaka' },
    ],
    11: [
      { time: '10:15–11:10', kind: 'transit', transitId: 'seg-f-osaka-kix', title: '大阪本町 → 关西机场（门到门 55 分）' },
      { time: '11:15–13:20', kind: 'meal', title: '关西机场托运值机与免税店收尾' },
      { time: '午后返程', kind: 'transit', transitId: 'seg-f-kix-hkg', title: '大阪关西机场 → 香港（参考直飞航班）' },
    ],
  },

  // ---------------- 方案 D：11天4宿臻享版（feb2-11d） ----------------
  'feb2-11d': {
    1: [
      { time: '午后出发', kind: 'transit', transitId: 'seg-c-hkg-kix', title: '香港 → 大阪关西机场（参考直飞航班）' },
      { time: '20:16–21:46', kind: 'transit', transitId: 'seg-c-kix-kyoto', title: '关西机场 → 御宿野乃京都七条' },
      { time: '22:00 入住', kind: 'stay', stayId: 'stay-c-kyoto', note: '连住 4 晚安顿，泡首晚天然温泉吃夜鸣拉面' },
    ],
    2: [
      { time: '09:00–11:30', kind: 'spot', spotId: 'spot-c-kiyomizu', note: '打车直抵清水寺，顺坡慢逛二年坂三年坂' },
      { time: '12:00–16:30', kind: 'meal', title: '东山京料理午餐 → 八坂神社与四条河原町' },
      { time: '17:00–18:30', kind: 'spot', spotId: 'spot-c-gion', note: '花见小路与鸭川暮色漫步' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-c-kyoto' },
    ],
    3: [
      { time: '09:00–12:00', kind: 'spot', spotId: 'spot-c-arashiyama', note: 'JR 嵯峨野线直达岚山竹林小径与天龙寺' },
      { time: '12:00–13:30', kind: 'spot', spotId: 'spot-c-togetsukyo', note: '渡月桥畔咖啡与午餐' },
      { time: '14:45–16:45', kind: 'spot', spotId: 'spot-c-fushimi', note: 'JR 奈良线 5 分直达伏见稻荷拍斜阳鸟居' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-c-kyoto' },
    ],
    4: [
      { time: '09:30–10:10', kind: 'transit', transitId: 'seg-c-kyoto-uji', title: '京都站 → 宇治（JR 奈良线快速当日往返）' },
      { time: '10:15–14:30', kind: 'spot', spotId: 'spot-c-uji', note: '宇治平等院凤凰堂 + 百年中村藤吉抹茶甜品午餐' },
      { time: '18:00 寄箱+除夕', kind: 'stay', stayId: 'stay-c-kyoto', note: '★ 前台黑猫寄走 2 个大箱直达大阪 → 京都寿喜烧除夕跨年！' },
    ],
    5: [
      { time: '08:40–09:32', kind: 'transit', transitId: 'seg-c-kyoto-nagoya', title: '御宿野乃 → 名古屋站（新干线中转）' },
      { time: '09:43–12:15', kind: 'transit', transitId: 'seg-c-nagoya-takayama', title: '名古屋 → 高山樱庵（JR 飞驒号峡谷雪景）' },
      { time: '13:00–16:30', kind: 'spot', spotId: 'spot-c-sanmachi', note: '漫步上三之町古街与宫川中桥，品飞驒牛握寿司' },
      { time: '17:30 入住', kind: 'stay', stayId: 'stay-c-takayama', note: '顶楼免费雪景露天私汤' },
    ],
    6: [
      { time: '08:45–09:40', kind: 'transit', transitId: 'seg-c-takayama-shirakawago', title: '高山樱庵 → 白川乡合掌村（单程 55m）' },
      { time: '09:45–14:30', kind: 'spot', spotId: 'spot-c-shirakawa-view', note: '城山展望台全景 + 荻町古村厚雪木屋，15:30 返高山' },
      { time: '18:00 晚餐', kind: 'spot', spotId: 'spot-c-beef', note: '高山 A5 飞驒牛炭火烤肉与朴叶味噌' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-c-takayama' },
    ],
    7: [
      { time: '08:40–10:15', kind: 'transit', transitId: 'seg-c-takayama-shinhotaka', title: '高山 → 新穗高缆车 & 平汤温泉（当日往返）' },
      { time: '10:30–13:00', kind: 'spot', spotId: 'spot-c-shinhotaka', note: '乘双层空中缆车登 2,156m 展望台赏北阿尔卑斯雪峰' },
      { time: '14:00–16:15', kind: 'spot', spotId: 'spot-c-hirayu', note: '回程停平汤之森泡大雪露天森林秘汤，乘末班前返高山' },
      { time: '17:45 续住', kind: 'stay', stayId: 'stay-c-takayama' },
    ],
    8: [
      { time: '11:30–12:30', kind: 'transit', transitId: 'seg-c-takayama-gero', title: '高山樱庵 → 下吕水明馆（JR 飞驒号 48 分）' },
      { time: '14:00–18:00', kind: 'spot', spotId: 'spot-c-gero', note: '周二平日高性价比入住日本三大名泉，漫步下吕温泉街泡足汤' },
      { time: '18:30 一泊二食', kind: 'stay', stayId: 'stay-c-gero', note: '享飞驒牛会席晚餐 + 连刷水明馆三大天然名汤！' },
    ],
    9: [
      { time: '10:30–13:35', kind: 'transit', transitId: 'seg-c-gero-osaka', title: '下吕水明馆 → 东急 Stay 大阪本町' },
      { time: '14:00 入住', kind: 'stay', stayId: 'stay-c-osaka', note: '大堂领回京都大箱，房内洗烘机清理全旅衣物' },
      { time: '17:30–21:00', kind: 'spot', spotId: 'spot-c-dotonbori', note: '道顿堀运河与法善寺横丁夜景美食' },
    ],
    10: [
      { time: '09:45–12:00', kind: 'spot', spotId: 'spot-c-castle', note: '大阪城天守阁与早春冬梅林' },
      { time: '12:30–16:30', kind: 'meal', title: '黑门市场午餐 + 心斋桥集中买伴手礼' },
      { time: '17:00–19:00', kind: 'spot', spotId: 'spot-c-umeda', note: '梅田蓝天大厦落日夜景 + 庆功晚餐' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-c-osaka' },
    ],
    11: [
      { time: '10:15–11:10', kind: 'transit', transitId: 'seg-c-osaka-kix', title: '大阪本町 → 关西机场（门到门 55 分）' },
      { time: '11:15–13:20', kind: 'meal', title: '托运值机 + 关西机场免税店采购收尾' },
      { time: '午后返程', kind: 'transit', transitId: 'seg-c-kix-hkg', title: '大阪关西机场 → 香港（参考直飞航班）' },
    ],
  },

  // ---------------- 方案 E：大阪往返 4 宿省心版（osaka-loop） ----------------
  'osaka-loop': {
    1: [
      { time: '上午出发', kind: 'transit', transitId: 'seg-b-hkg-kix', title: '香港 → 大阪关西机场（参考直飞航班）' },
      { time: '15:15–16:50', kind: 'transit', transitId: 'seg-b-kix-kyoto', title: '关西机场 → 三井花园酒店 京都四条' },
      { time: '18:00–20:30', kind: 'spot', spotId: 'spot-b-gion-eve', note: '办理入住后步行逛鸭川暮色与先斗町暖灯小巷' },
      { time: '当晚下榻', kind: 'stay', stayId: 'stay-b-kyoto', note: '享酒店大浴场缓解飞行疲劳' },
    ],
    2: [
      { time: '09:00–11:30', kind: 'spot', spotId: 'spot-b-kiyomizu', note: '清水寺悬空舞台与二年坂三年坂古街' },
      { time: '12:00–14:30', kind: 'meal', title: '东山京料理午餐 → 锦市场小食' },
      { time: '15:00–17:00', kind: 'spot', spotId: 'spot-b-fushimi', note: 'JR/京阪直达伏见稻荷拍冬日斜阳千本鸟居' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-b-kyoto' },
    ],
    3: [
      { time: '09:00–12:00', kind: 'spot', spotId: 'spot-b-arashiyama', note: '清晨漫步岚山竹林小径与天龙寺庭园' },
      { time: '12:00–14:30', kind: 'spot', spotId: 'spot-b-togetsukyo', note: '渡月桥畔午茶与热汤豆腐午餐' },
      { time: '18:00 寄箱+除夕', kind: 'stay', stayId: 'stay-b-kyoto', note: '★ 前台黑猫直寄大箱至大阪酒店 → 四条河原町除夕晚餐！' },
    ],
    4: [
      { time: '08:40–09:30', kind: 'transit', transitId: 'seg-b-kyoto-nagoya', title: '三井花园四条 → 名古屋站（新干线中转）' },
      { time: '09:43–12:15', kind: 'transit', transitId: 'seg-b-nagoya-takayama', title: '名古屋 → 高山樱庵（JR 飞驒号雪谷观景）' },
      { time: '13:00–16:30', kind: 'spot', spotId: 'spot-b-sanmachi', note: '上三之町古街与宫川中桥雪景漫步' },
      { time: '17:30 入住', kind: 'stay', stayId: 'stay-b-takayama', note: '高山樱庵连住 3 晚，享顶楼雪景私汤' },
    ],
    5: [
      { time: '08:45–09:40', kind: 'transit', transitId: 'seg-b-takayama-shirakawago', title: '高山樱庵 → 白川乡合掌村（往返）' },
      { time: '09:45–14:30', kind: 'spot', spotId: 'spot-b-shirakawa-view', note: '城山展望台全景 + 荻町古村围炉红豆汤' },
      { time: '18:00 晚餐', kind: 'spot', spotId: 'spot-b-beef', note: '返高山享 A5 飞驒牛炭火烤肉与朴叶味噌' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-b-takayama' },
    ],
    6: [
      { time: '08:40–10:15', kind: 'transit', transitId: 'seg-b-takayama-shinhotaka', title: '高山 → 新穗高缆车 & 平汤秘汤（往返）' },
      { time: '10:30–13:00', kind: 'spot', spotId: 'spot-b-shinhotaka', note: '乘双层缆车登 2,156m 雪山观景台' },
      { time: '14:00–16:15', kind: 'spot', spotId: 'spot-b-hirayu', note: '平汤之森雪中露天森林温泉，16:30 前乘巴士返高山' },
      { time: '17:45 续住', kind: 'stay', stayId: 'stay-b-takayama' },
    ],
    7: [
      { time: '11:30–12:30', kind: 'transit', transitId: 'seg-b-takayama-gero', title: '高山樱庵 → 下吕水明馆（JR 飞驒号 48 分）' },
      { time: '14:00–18:00', kind: 'spot', spotId: 'spot-b-gero', note: '下吕温泉乡漫步泡足汤，平日超值入住水明馆' },
      { time: '18:30 一泊二食', kind: 'stay', stayId: 'stay-b-gero', note: '享用飞驒牛会席晚餐与三大天然温泉' },
    ],
    8: [
      { time: '10:30–13:35', kind: 'transit', transitId: 'seg-b-gero-osaka', title: '下吕水明馆 → 大阪心斋桥（飞驒号+新干线）' },
      { time: '14:00 入住', kind: 'stay', stayId: 'stay-b-osaka', note: '大堂领回京都直寄的大箱子' },
      { time: '17:30–21:00', kind: 'spot', spotId: 'spot-b-dotonbori', note: '心斋桥与道顿堀运河夜景美食巡礼' },
    ],
    9: [
      { time: '09:45–12:00', kind: 'spot', spotId: 'spot-b-castle', note: '大阪城天守阁与早春冬梅林' },
      { time: '12:30–16:30', kind: 'meal', title: '黑门市场午餐 + 心斋桥伴手礼扫货' },
      { time: '17:00–19:00', kind: 'spot', spotId: 'spot-b-umeda', note: '梅田蓝天大厦落日展望台 + 庆功晚餐' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-b-osaka' },
    ],
    10: [
      { time: '10:15–11:08', kind: 'transit', transitId: 'seg-b-osaka-kix', title: '心斋桥 → 关西机场（南海特急 52 分）' },
      { time: '11:15–13:20', kind: 'meal', title: '机场托运退税 + 免税店补齐手信' },
      { time: '午后返程', kind: 'transit', transitId: 'seg-b-kix-hkg', title: '大阪关西机场 → 香港（参考直飞航班）' },
    ],
  },

  // ---------------- 方案 F：大阪进名古屋出 5 宿版（open-jaw） ----------------
  'open-jaw': {
    1: [
      { time: '午后出发', kind: 'transit', transitId: 'seg-hkg-kix', title: '香港 → 大阪关西机场（参考直飞航班）' },
      { time: '抵日接驳', kind: 'transit', transitId: 'seg-kix-namba', title: '关西机场 → 大阪心斋桥（蓝武士号 52 分）' },
      { time: '19:30–21:30', kind: 'spot', spotId: 'spot-dotonbori', note: '入住后步行逛道顿堀运河霓虹与法善寺横丁宵夜' },
      { time: '当晚下榻', kind: 'stay', stayId: 'stay-osaka' },
    ],
    2: [
      { time: '09:45–12:00', kind: 'spot', spotId: 'spot-osaka-castle', note: '大阪城天守阁与早春梅林' },
      { time: '12:30–16:30', kind: 'meal', title: '黑门市场海鲜午餐 → 难波/心斋桥慢逛' },
      { time: '17:00–19:00', kind: 'spot', spotId: 'spot-umeda-sky', note: '梅田蓝天大厦 360° 空中庭园落日' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-osaka' },
    ],
    3: [
      { time: '09:30–10:35', kind: 'transit', transitId: 'seg-osaka-kyoto', title: '大阪心斋桥 → 京都四条（阪急特急 1h 05m）' },
      { time: '11:30–15:30', kind: 'spot', spotId: 'spot-kiyomizu', note: '存包后游清水寺悬空舞台与二年坂三年坂' },
      { time: '17:00–19:00', kind: 'spot', spotId: 'spot-gion', note: '祇园花见小路与鸭川暮色' },
      { time: '当晚下榻', kind: 'stay', stayId: 'stay-kyoto', note: '三井花园四条大浴场泡汤' },
    ],
    4: [
      { time: '09:00–12:00', kind: 'spot', spotId: 'spot-arashiyama', note: '清晨岚山竹林小径与天龙寺' },
      { time: '12:00–13:30', kind: 'spot', spotId: 'spot-togetsukyo', note: '桂川渡月桥畔午餐午茶' },
      { time: '14:45–16:45', kind: 'spot', spotId: 'spot-fushimi', note: '伏见稻荷大社千本鸟居斜阳光影' },
      { time: '18:30 寄箱', kind: 'stay', stayId: 'stay-kyoto', note: '★ 前台黑猫直寄大箱至 Day 8 名古屋酒店！' },
    ],
    5: [
      { time: '09:00–09:50', kind: 'transit', transitId: 'seg-kyoto-nagoya', title: '京都四条 → 名古屋站（新干线中转）' },
      { time: '10:05–11:55', kind: 'transit', transitId: 'seg-nagoya-gero', title: '名古屋 → 下吕水明馆（JR 飞驒号 1h 35m）' },
      { time: '14:00–18:00', kind: 'spot', spotId: 'spot-gero', note: '下吕温泉乡漫步泡足汤，享日本三大名泉' },
      { time: '18:30 一泊二食', kind: 'stay', stayId: 'stay-gero', note: '水明馆飞驒牛会席晚餐与三大名汤' },
    ],
    6: [
      { time: '10:30–11:30', kind: 'transit', transitId: 'seg-gero-takayama', title: '下吕水明馆 → 高山樱庵（JR 飞驒号 48 分）' },
      { time: '12:30–16:30', kind: 'spot', spotId: 'spot-takayama-sanmachi', note: '漫步上三之町古街与宫川中桥，吃飞驒牛握寿司' },
      { time: '18:00 晚餐', kind: 'spot', spotId: 'spot-hida-beef', note: 'A5 飞驒牛炭火烤肉与朴叶味噌' },
      { time: '20:30 入住', kind: 'stay', stayId: 'stay-takayama', note: '高山樱庵顶楼免费雪景私汤' },
    ],
    7: [
      { time: '08:45–09:40', kind: 'transit', transitId: 'seg-takayama-shirakawago', title: '高山樱庵 → 白川乡合掌村（单程 55m）' },
      { time: '09:45–12:30', kind: 'spot', spotId: 'spot-shirakawago-view', note: '城山天守阁展望台拍童话雪屋全景' },
      { time: '13:00–15:10', kind: 'spot', spotId: 'spot-shirakawago-houses', note: '荻町古村漫步围炉红豆汤，15:30 返高山' },
      { time: '16:30 续住', kind: 'stay', stayId: 'stay-takayama' },
    ],
    8: [
      { time: '07:40–09:15', kind: 'transit', transitId: 'seg-takayama-shinhotaka', title: '高山 → 新穗高缆车 & 平汤温泉（★ 注意返程衔接火车）' },
      { time: '09:30–12:00', kind: 'spot', spotId: 'spot-shinhotaka', note: '双层缆车登顶赏北阿尔卑斯雪岭' },
      { time: '13:00–15:00', kind: 'spot', spotId: 'spot-hirayu', note: '平汤温泉雪见露天汤，15:40 巴士返高山站' },
      { time: '17:38–20:05', kind: 'transit', transitId: 'seg-takayama-nagoya', title: '高山站 → 名古屋站前大和 ROYNET（JR 飞驒号）' },
      { time: '20:30 晚餐入住', kind: 'spot', spotId: 'spot-nagoya-unagi', note: '酒店领回大箱，品名古屋名物鳗鱼饭三吃' },
    ],
    9: [
      { time: '09:30–11:30', kind: 'spot', spotId: 'spot-tokugawaen', note: '德川园池泉回游式冬日庭园' },
      { time: '12:00–15:30', kind: 'spot', spotId: 'spot-osu', note: '大须观音与大须商店街寻宝午餐' },
      { time: '16:30–19:30', kind: 'spot', spotId: 'spot-oasis21', note: '荣区绿洲 21 宇宙船夜景 + 名古屋站最后采购' },
      { time: '当晚续住', kind: 'stay', stayId: 'stay-nagoya' },
    ],
    10: [
      { time: '提前 3h 出发', kind: 'transit', transitId: 'seg-nagoya-ngo', title: '名古屋大和 ROYNET → 中部国际机场（μSKY 38 分）' },
      { time: '机场收尾', kind: 'spot', spotId: 'spot-centrair', note: '逛灯笼横丁吃最后一碗拉面 + 观景露台看飞机起降' },
      { time: '直飞返程', kind: 'transit', transitId: 'seg-ngo-hkg', title: '中部国际机场 → 香港（参考直飞航班）' },
    ],
  },
};
