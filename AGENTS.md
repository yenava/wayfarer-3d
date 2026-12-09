# AGENTS.md — Wayfarer3D「AI 旅行沙盘」开发与路线规划操作手册

> 本文件面向所有 AI Coding Agent（Antigravity、Claude Code、Cursor、Codex 等）。
> **核心定位**：**「AI 旅行沙盘——在出发之前，把整趟旅行先走一遍」**。
> Wayfarer3D 是一个**全球通用、100% 数据驱动、零后端、纯静态前端**的 3D/2D 旅行决策与电影级路线漫游沙盘。只要向 `data/` 目录写入符合规范的路线数据，无需修改任何渲染或业务引擎代码，即可在全球任意目的地自动呈现 **六大决策模块（旅行概览 / 行程地图 / 交通出行 / 住宿美食 / 旅行预算 / 行前准备）** 与 **3D 地形、海拔剖面、步行可达圈、自然光照模拟和沿线电影级漫游**。

---

## 一、快速理解项目架构

```text
wayfarer-3d/
├── index.html                  # 主入口（6 大模块外壳 + 3D 控件；改 JS/CSS 时请同步递增 ?v=）
├── js/
│   ├── app.js                  # 主应用状态机、2D/3D 双引擎联动、时间轴与海拔剖面交互
│   ├── map3d.js                # 100% 数据驱动的 MapLibre GL v5 3D 地形/建筑/步行圈/光照/漫游引擎
│   ├── routeIntelligence.js    # 通用路线智能引擎（行程强度/动态预约/动态清单/多方案对比/10项预算/海拔剖面）
│   └── views.js                # 5 大内容视图与渐进式景点深度攻略渲染器（零目的地硬编码）
├── styles/
│   └── app.css                 # 完整旅行杂志风响应式样式（桌面端 + 390px 移动端）
├── data/
│   ├── routesData.js           # 【核心必填】ROUTES 路线库与 DEFAULT_ROUTE_ID
│   ├── realPaths.js            # 【推荐】路网折线坐标 + getPathMeta() 轨道来源精度诚实分类
│   ├── scheduleData.js         # 【推荐】ROUTE_SCHEDULES 精细每日时间轴与 DOOR_TO_DOOR_DATA 门到门步骤
│   ├── enrichmentData.js       # 【可选示例】景点攻略/顺路餐厅/住宿区位/气候参考/通票/风险/手册规则库
│   └── tripData.js             # 公共基础常量（TRANSPORT_MODES、MAP_PRESETS 等）
├── assets/
│   ├── photos/                 # 本地高清实景图（景点/酒店/菜品，须诚实标注 photoType）
│   └── vendor/                 # 本地化的 Leaflet 1.9.4 & MapLibre GL JS v5.1.0（零 CDN 依赖）
└── scripts/
    ├── fetch_osrm_paths.mjs    # 免费 OSRM 公路轨迹抓取 & Douglas-Peucker 抽稀脚本
    └── validate_routes.mjs     # 14 项结构 + 3D 连续性 + 旅行可执行性业务规则自动校验脚本
```

### 开源免费 3D 数据栈（零 API Key）
- **3D 建筑与矢量底图**：OpenFreeMap Liberty (`https://tiles.openfreemap.org/styles/liberty`)
- **3D 地形高程 DEM**：AWS Open Data Terrarium (`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`)
- **真实公路轨迹**：OSRM 公共接口 (`https://router.project-osrm.org/route/v1/driving/...`)

---

## 二、标准路线规划方法论（6 步可执行工作流）

当用户要求你「规划一条新路线并用 Wayfarer3D 展示」时，请严格遵循以下 6 步工作流，确保产出的方案在现实中**真正可执行、可预算、有退路**：

### Step 1：需求澄清（不要猜用户偏好）
向用户确认至少 6 项核心约束：
1. **出发地 / 目的地 / 精确日期**（关系到节假日溢价、冬季封路、花期/雪季与抢票窗口）
2. **同行人数与结构**（夫妻/亲子/长辈/独自，决定换宿频率、步行上限与疲劳容忍度）
3. **总预算区间**（经济 / 舒适 / 奢华）
4. **换宿上限与交通偏好**（公共交通 vs 自驾、是否介意搬行李）
5. **必去核心地标（Must-Have）**与**雷区（不想太赶/怕冷/不爱购物等）**
6. **是否需要多方案横向对比**（顶部下拉框与「旅行概览」对比表原生支持多套方案一键权衡！）

### Step 2：动线骨架、节奏与反踩坑设计
- **控制换宿数**：10–12 天行程建议控制在 **4–5 处连住据点**，以放射状当日往返探索周边。
- **量化行程强度**：尽量避免单日纯移动 > 4.5 小时，并杜绝**连续两天高强度堆叠**（高强度日后应安排温泉/连住缓冲）。超过 5 小时的跨城段必须拆出过渡城或明确标注高风险并附 Plan B。
- **错峰住高价温泉/景区**：避开当地周五/周六晚暴涨，把高价特色住宿落在周日–周三平日。
- **行李减负策略**：长线公共交通优先设计「酒店间大箱直寄」（如日本黑猫宅急便 / 瑞士 SBB 行李托运），中段只背双肩包轻装进山区。
- **零绕路美食动线**：每日餐厅推荐必须顺着当日核心景点与酒店动线就近安排，标注营业时间、排队与备选餐厅。

### Step 3：真实数据采集与信息诚实性铁律（5 条红线）
1. **轨道精度诚实标注**：`OSRM driving` 路网**只能**作为汽车/巴士的真实公路轨迹（`osrm_driving`）；铁路、新干线、电铁、缆车段必须通过 `realPaths.js` 的 `getPathMeta()` 明确标注为 `corridor_approximation`（铁路走廊示意），严禁伪装成精确铁轨！
2. **严格区分气候参考与天气预报**：远期行程（出发前 > 14 天）**严禁**编造确定天气预测，必须将 `climate[].dataType` 设为 `'historical_reference'`，注明气象统计来源与核验年份；仅临近实查才允许标记 `'live_forecast'`。
3. **图片与真实对象一致并标注类型**：景点、酒店、餐厅配图须对应真实对象；若暂无酒店房型或菜品实拍、只能使用周边街景/区域风光图，必须显式标注 `photoType: 'area_view'` 与 `photoLabel: '周边区域景观示意'`，严禁把风景图冒充房型实拍。
4. **时效信息自带可信度元数据**：价格、开放时间、班次、预约规则均须提供 `source`（来源）、`verifiedAt`（核验日期）与 `confidence`（`'verified' | 'reference' | 'estimated'`），无法获取的字段允许优雅降级，绝不制造虚假精确感。
5. **保护用户隐私**：提交公开仓库或样例展示前，必须脱敏真实航班号、具体锁单价及个人身份信息，使用去敏参考报价与通用时段描述。

### Step 4：抓取真实公路轨迹（仅限公路/巴士段）
将陆路交通起终点与途经点整理为 JSON，运行内置脚本：

```bash
node scripts/fetch_osrm_paths.mjs '[
  {"id":"seg-demo-a-b","waypoints":[[47.3769,8.5417],[46.6863,7.8632]]}
]'
```

将输出的坐标数组写入 `data/realPaths.js` 的 `REAL_PATHS`（键名必须与 `transit[i].id` 一致），引擎会按 `seg.mode` 自动区分公路实轨与铁路走廊示意。

### Step 5：按通用 Schema 写入完整沙盘数据
1. **核心路线（`data/routesData.js`）**：向 `ROUTES` 新增唯一 key，尽量内联 `guide`、`dining`、`stay.details`、`climate`、`passComparison`、`risks`、`handbook` 字段（未填写时 `js/routeIntelligence.js` 会优雅降级补全，保持 100% 向后兼容）。
2. **精细时间轴与门到门接驳（`data/scheduleData.js`）**：为**所有方案**补齐 `ROUTE_SCHEDULES[routeId]` 每日时间轴与 `DOOR_TO_DOOR_DATA[segId]` 门到门步骤（含步行、换乘与候车耗时）。
3. **防浏览器缓存**：若改动了任何 JS/CSS，请同步递增 `index.html`、`js/app.js`、`js/views.js`、`js/routeIntelligence.js` 导入路径上的 `?v=YYYYMMDDx` 版本参数。

### Step 6：14 项业务规则自动化校验 & 桌面/移动端实测
写入数据后，**必须**运行自动化校验脚本：

```bash
node scripts/validate_routes.mjs
```

脚本自动验证 **14 项结构与旅行可执行性规则**：
1. `spot.id` / `stay.id` / `transit.id` 路线内唯一；
2. 所有坐标均为合法 `[lat, lng]`；
3. 全部景点/住宿/餐厅本地图片存在且非空；
4. 3D 漫游轨迹连续性（自动往返拼接后最大相邻步距）与驻地景点弹卡统计；
5. **住宿总晚数 === `days.length - 1`** 严格守恒；
6. **预算分项加总一致性**及 10 项预算拆分严格守恒；
7. **精细时间轴覆盖度**及同日时间段**零倒挂/零冲突**检查；
8. **景点排期时段 vs `guide.openRange` 开放时间**一致性检查；
9. **门到门接驳覆盖率**及单日超长车程（>= 5h）预警；
10. 往返交通标识与折返连续性校验；
11. 末班车参考、购票渠道与座位建议覆盖检查；
12. 跨时区字段 `meta.timezone`、核验日期、图片 `photoType`、气候 `dataType` 完整性检查；
13. 每日强度量化与**连续高强度日程**预警；
14. 轨迹来源精度审计（真实公路 vs 铁路走廊示意）。

校验通过后启动本地静态服务并用浏览器检查桌面端（1440px）与移动端（390px）：

```bash
python3 -m http.server 8801 --bind 127.0.0.1
# 访问 http://127.0.0.1:8801/
```

---

## 三、完整通用数据 Schema 模板（全球适用、零硬编码）

在 `data/routesData.js` 的 `ROUTES` 对象中新增路线时，遵循以下 Schema 即可**零改引擎代码**跑通全部 6 大模块、3D 决策地图与 14 项业务规则校验：

```js
'swiss-alps-9d': {
  id: 'swiss-alps-9d',
  meta: {
    title: '瑞士雪山湖泊 · 9天8晚全景沙盘',
    shortName: '瑞士雪山 · 9天4宿环线',
    subtitle: '苏黎世进出 · 黄金列车 + 少女峰 + 马特洪峰',
    dateRange: '2027.05.01 – 05.09',
    daysCount: 9,
    nightsCount: 8,
    staysCount: 4,
    stayCountLabel: '4 处住宿 · 仅换 3 次房',
    travelers: '2 位成人',
    japanLandKm: 620,                 // 境内陆路总公里数（兼容字段名）
    budgetPerPerson: 16800,           // 推荐档参考人均预算（RMB）
    budgetPerPersonRmb: 16800,
    currencyCode: 'CHF',              // 目的地原币代码（用于预算页自动换算）
    currencySymbol: 'CHF',
    currencyRate: 8.2,                // 1 原币折合人民币参考汇率
    timezone: 'UTC+2（夏令时，比北京时间慢 6 小时）',
    priceCheckedAt: '2027-03-01 参考核验',
    overviewSummary: '4 处住宿 · 苏黎世进出 · 黄金列车 + 少女峰',
    luggageHighlight: '苏黎世站寄送大箱至采尔马特，中段轻装',
    luggageStrategy: {
      sendLabel: 'Day 2 晚',
      lightLabel: 'Day 3–6',
      recvLabel: 'Day 7 抵采尔马特',
      desc: '使用 SBB 车站行李托运将大箱从苏黎世直寄采尔马特，中段只背双肩包翻越雪山。',
    },
    budgetSummary: '预算页顶部 1 句话总结...',
    budgetInsight: '预算页环形图下方的核心省钱/体验洞察...',
    mapBounds: [[45.9, 6.8], [47.6, 9.2]], // [[southLat, westLng], [northLat, eastLng]]
  },
  anchors: [
    { id: 'anc-zurich', label: 'D1–2 苏黎世', coords: [47.3769, 8.5417], day: 1, pos: 'left' },
  ],
  overviewLabelIds: new Set(['seg-ch-zurich-luzern']),

  // 1. 住宿列表（含区位分析、房型税费、备选酒店与图片类型诚实标注）
  stays: [
    {
      id: 'stay-ch-zurich',
      city: '苏黎世 · 中央车站旁（连住 2 晚）',
      name: 'Hotel Schweizerhof Zürich',
      jpName: 'Bahnhofplatz 7, Zürich',
      nights: 2,
      dates: '5/1–5/3',
      pricePerRoomRmb: 1800,
      pricePerPersonRmb: 900,
      coords: [47.3772, 8.5396],
      photo: './assets/photos/your_hotel.jpg',
      tags: ['车站步行1分', '含双早'],
      highlight: '选址亮点一句话总结。',
      bookingTip: '优先选择入住前可免费取消房型。',
      details: {
        photoType: 'area_view', // 'room' | 'hotel_exterior' | 'area_view'
        photoLabel: '周边街景示意（房型以预订页实拍为准）',
        areaName: '苏黎世中央车站核心区',
        areaPros: ['出站即达，拖箱零负担', '步行可达老城与班霍夫大街'],
        areaCons: ['价格较郊区略高，旺季需提前 2 个月锁定'],
        roomSpec: '标准双人房约 22–26㎡',
        bedType: '双床或大床',
        meals: '含欧陆双人早餐',
        facilities: ['免费行李寄存', '高速 Wi-Fi'],
        checkInOut: '入住 15:00 后 / 退房 11:00 前',
        cancelPolicy: '入住前 3–7 天免费取消（以订单为准）',
        extraTaxes: '城市税约 CHF 3.5/人/晚到店支付',
        nearby: '车站地下超市 Coop / 药妆 / 餐厅密集',
        backups: ['Hotel St. Gotthard', 'Ruby Mimi Hotel'],
        verifiedAt: '2027-03 公开参考',
        confidence: 'reference',
      },
    },
  ],

  // 2. 跨城交通路段（含末班车、座位建议与购票渠道）
  transit: [
    {
      id: 'seg-ch-zurich-luzern',
      day: 3,
      mode: 'rail', // 'flight' | 'shinkansen' | 'scenicRail' | 'rail' | 'bus' | 'local'
      isFlight: false,
      fromName: '苏黎世中央车站',
      toName: '卢塞恩站', // 当日往返务必在名称中注明“（往返）”
      lineName: 'IR 70 湖景直达列车',
      distanceKm: 55,
      duration: '45m',
      durationMins: 45,
      costRmb: 190,
      scenicStars: 4,
      scenicNote: '沿楚格湖岸行驶，右侧靠窗可见雪山倒影。',
      bookingNote: '使用 Swiss Travel Pass 直接上车免划位。',
      lastService: '末班约 23:04（发车前请复核 SBB App）',
      ticketChannel: 'SBB Mobile App / 瑞士通票',
      seatTip: '行驶方向右侧靠窗看湖景最佳',
      path: [[47.3779, 8.5402], [47.0502, 8.3101]],
    },
  ],

  // 3. 每日行程与景点深度攻略（guide 字段支持渐进式披露到详情卡与灯箱）
  days: [
    {
      day: 1,
      date: '5月1日',
      lunar: '周五',
      city: '苏黎世',
      headline: '抵达苏黎世老城漫步与湖畔日落',
      themeColor: '#C6422F',
      stayId: 'stay-ch-zurich',
      transitIds: [],
      spots: [
        {
          id: 'spot-ch-oldtown',
          name: '苏黎世老城 & 班霍夫大街',
          jpName: 'Altstadt & Bahnhofstrasse',
          category: '人文地标',
          stayDuration: '建议游玩 2–3 小时',
          coords: [47.3717, 8.5422],
          photo: './assets/photos/your_spot.jpg',
          summary: '一句话精华介绍。',
          highlights: ['看点 1', '看点 2'],
          tips: '实用避坑建议。',
          guide: {
            rating: 4.7,
            priority: 'must', // 'must' | 'recommended' | 'optional'
            bestTime: '16:00–19:00 柔和侧光漫步利马特河畔',
            openHours: '街区全天开放；教堂 10:00–18:00',
            openRange: [0, 24], // [openHour, closeHour]，用于自动校验时间轴是否撞闭馆
            ticketLocal: '街区免费（登双塔约 CHF 5）',
            ticketRmb: 40,
            reservation: { required: false, note: '免预约' },
            crowdLevel: '中',
            weatherDependency: 'low', // 'high' | 'medium' | 'low'
            seasonFit: '5 月春末微凉花开，河畔咖啡座已全面开放。',
            innerRoute: '中央车站 → 班霍夫大街 → 林登霍夫山俯瞰 → 双塔大教堂',
            photoSpots: [{ name: '林登霍夫山平台', azimuth: '朝东俯瞰老城河湾', tip: '傍晚顺光拍尖顶与河面' }],
            pitfalls: '瑞士周日大部分商铺歇业，采购纪念品请安排在周一至周六。',
            elevationM: 408,
            walkKm: 3.2,
            ascentM: 35,
            verifiedAt: '2027-03 参考',
            source: '苏黎世旅游局官网',
            confidence: 'reference',
          },
        },
      ],
    },
  ],

  // 4. 顺路美食与高口碑餐厅推荐（可选，支持在地图上叠加展示与定位）
  dining: [
    {
      id: 'dn-ch-zeughauskeller',
      day: 1,
      cityKey: '苏黎世',
      name: '军械库地窖餐厅 Zeughauskeller',
      jpName: 'Bahnhofstrasse 28A, Zürich',
      category: '瑞士传统小牛肉',
      coords: [47.3718, 8.5397],
      photo: './assets/photos/your_food.jpg',
      photoType: 'dish_real', // 'dish_real' | 'area_view'
      photoCaption: '餐厅/菜品参考图',
      signatureDishes: ['苏黎世奶油小牛肉配土豆饼 Rösti', '手工香肠拼盘'],
      priceLocal: 'CHF 35–48/人',
      priceRmb: 320,
      openHours: '11:30–23:00',
      queueLevel: '高（晚餐建议提前官网订位）',
      reservationUrl: 'https://www.zeughauskeller.ch/',
      reservationNote: '官网免费提前 2 周订座',
      routeFit: '就在班霍夫大街旁，游完林登霍夫山步行 4 分钟即达零绕路。',
      backup: '备选：Sternen Grill（湖畔百年香肠快餐）',
      verifiedAt: '2027-03 公开参考',
      confidence: 'reference',
    },
  ],

  // 5. 气候参考（严格标注 dataType，绝不将历史均值伪装成确定天气预报）
  climate: [
    {
      region: '苏黎世 & 卢塞恩湖区（5月）',
      dataType: 'historical_reference', // 'historical_reference' | 'live_forecast'
      dataTypeLabel: '历史气候参考（非实时预报）',
      tempRangeC: '8°C – 19°C',
      sunriseSunset: '日出约 06:00 · 日落约 20:45',
      snowProb: '平地无雪，高海拔少女峰常年积雪',
      visibilityNote: '春季多阵雨，早起上雪山晴朗率高于午后',
      clothingTip: '洋葱穿法：抓绒 + 防风防水冲锋衣，上雪山备墨镜。',
      source: 'MeteoSwiss 历史气候统计',
      verifiedAt: '多年 5 月均值',
    },
  ],

  // 6. 交通通票 vs 单独购票成本对比（可选）
  passComparison: {
    recommendation: '9 天行程含多段湖船与登山铁路，推荐 8 日 Swiss Travel Pass 省心且综合省约 15%。',
    verifiedAt: '2027-03 公开票价测算',
    options: [
      { name: 'Swiss Travel Pass 8日连续通票', totalRmb: 3420, totalLocal: '约 CHF 419/人', verdict: 'recommended', pros: ['火车/巴士/游船免买票即上', '博物馆免费'], cons: ['少女峰登山火车仍需补 75 折差价'] },
      { name: '瑞士半价卡 + 逐段单买', totalRmb: 3180, totalLocal: '约 CHF 388/人', verdict: 'alternative', pros: ['上雪山缆车一律 5 折更划算'], cons: ['每次乘车需在 SBB App 单独购票'] },
    ],
  },

  // 7. 风险识别与可执行 Plan B（可选）
  risks: [
    {
      id: 'risk-ch-mountain-fog',
      category: '雪山能见度风险',
      severity: 'high',
      flexibility: 'flexible', // 'fixed' | 'flexible'
      title: '少女峰/马特洪峰山顶起雾能见度为零',
      trigger: '当日早晨通过官方 Webcam 查看山顶全白雾',
      impact: '高价登山火车上山后无法看到冰川与雪峰',
      planB: '立刻将登山日与「图恩湖/布里恩茨湖游船 + 施皮茨小镇」互换，利用连住 2 晚窗口挑最晴朗的上午登顶。',
      verifiedAt: '通用实操预案',
    },
  ],

  // 8. 预算档位（engine 自动无损拆解为 10 项可编辑账本并严格守恒）
  budgetTiers: {
    comfort: {
      id: 'comfort',
      name: '推荐舒适档',
      tagline: '口碑四星连住 + 高效直达交通',
      items: [
        { key: 'flight', label: '往返机票', rmb: 6500, color: '#4A7298', detail: '含税与托运行李' },
        { key: 'stay', label: '8晚酒店住宿', rmb: 6800, color: '#C87D32', detail: '人均分摊' },
        { key: 'transit', label: '境内交通', rmb: 2200, color: '#2B5B6C', detail: '铁路与缆车通票' },
        { key: 'food', label: '餐饮美食', rmb: 850, color: '#C6422F', detail: '日常正餐与咖啡' },
        { key: 'tickets', label: '门票与缆车', rmb: 250, color: '#0E7490', detail: '景点门票与缆车' },
        { key: 'misc', label: '签证保险通信', rmb: 200, color: '#5E6C7A', detail: '签证、保险与 eSIM' },
      ],
    },
  },
  prepTimeline: [
    { phase: '出发前 60 天', title: '锁定机票与酒店', desc: '优先选择可免费取消房型。', urgency: 'high' },
  ],
}
```

---

## 四、给 Agent 的关键防坑铁律

1. **坐标顺序统一约定**：`data/` 目录下的所有坐标全部使用 **`[lat, lng]`（纬度在前、经度在后）**；`js/map3d.js` 内部已统一转换为 `[lng, lat]`。
2. **往返行程命名规则**：当日往返周边景点的路段，务必在 `seg.toName` 或 `seg.lineName` 中包含 **「往返」** 二字，3D 漫游与强度引擎会自动识别往返双程耗时并拼接原路返程。
3. **严禁 ID 重复**：同一条路线内每个 `spot.id`、`stay.id`、`transit.id` 必须唯一（推荐加路线短前缀）。
4. **严禁硬编码目的地逻辑**：所有新交互、计算逻辑和视图均须通过通用 Schema 驱动，不得在 `js/app.js` / `js/views.js` / `js/map3d.js` 中为某个国家或某条路线写死分支。
5. **渐进式披露克制美学**：左侧时间轴仅展示极简强度微标、时间、卡片标题和门到门时长，深度攻略放详情浮卡与灯箱，全景决策放「旅行概览」，避免信息过载。
