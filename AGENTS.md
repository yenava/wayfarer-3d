# AGENTS.md — Wayfarer3D AI Agent 开发与路线规划操作手册

> 本文件面向所有 AI Coding Agent（Antigravity、Claude Code、Cursor、Codex 等）。
> **核心理念**：Wayfarer3D 是一个**100% 数据驱动、零后端、纯静态前端**的 3D/2D 交互式旅行规划与电影级路线漫游展示引擎。只要向 `data/` 目录写入新路线数据，无需修改任何渲染引擎代码，即可在全球任意目的地（日本、欧洲、冰岛、新西兰、川西、新疆等）自动呈现 3D 真实山脉地形、3D 城区建筑、动态变速沿线飞行、抵店放大与周边景点按天弹卡轮播。

---

## 一、快速理解项目架构

```text
wayfarer-3d/
├── index.html                  # 主入口（静态 HTML，修改 JS/CSS 时请同步递增 ?v= 防缓存版本号）
├── js/
│   ├── app.js                  # 主应用状态机、2D Leaflet 地图、4 视图渲染（95%+ 数据驱动）
│   └── map3d.js                # 100% 数据驱动的 MapLibre GL v5 3D 地形/建筑/漫游引擎
├── styles/
│   └── app.css                 # 完整响应式样式与 3D 弹卡动效
├── data/
│   ├── routesData.js           # 【核心必填】ROUTES 路线库与默认路线 DEFAULT_ROUTE_ID
│   ├── realPaths.js            # 【推荐】OSRM 真实路网折线坐标（键为 seg.id）
│   ├── scheduleData.js         # 【推荐】ROUTE_SCHEDULES 时刻表与 DOOR_TO_DOOR_DATA 门到门步骤
│   └── tripData.js             # 公共基础常量（TRANSPORT_MODES、MAP_PRESETS、行前清单等）
├── assets/
│   ├── photos/                 # 本地高清实景图（景点/酒店）
│   └── vendor/                 # 本地化的 Leaflet 1.9.4 & MapLibre GL JS v5.1.0（零 CDN 依赖）
└── scripts/
    ├── fetch_osrm_paths.mjs    # 免费 OSRM 真实道路轨迹抓取 & Douglas-Peucker 抽稀脚本
    └── validate_routes.mjs     # 全量数据完整性 & 3D 漫游零断层自动校验脚本
```

### 开源免费 3D 数据栈（零 API Key）
- **3D 建筑与矢量底图**：OpenFreeMap Liberty (`https://tiles.openfreemap.org/styles/liberty`)
- **3D 地形高程 DEM**：AWS Open Data Terrarium (`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`)
- **真实公路轨迹**：OSRM 公共接口 (`https://router.project-osrm.org/route/v1/driving/...`)

---

## 二、标准路线规划方法论（6 步工作流）

当用户要求你「规划一条新路线并用 Wayfarer3D 展示」时，请严格遵循以下 6 步工作流，**拒绝编造航班、房价和车程**：

### Step 1：需求澄清（不要猜用户偏好）
向用户确认至少 6 项核心约束：
1. **出发地 / 目的地 / 精确日期**（关系到节假日溢价、冬季封路、旺季抢票窗口）
2. **同行人数与结构**（夫妻/亲子/长辈/独自，决定换宿频率与步行强度）
3. **总预算区间**（经济 / 舒适 / 奢华）
4. **换宿上限与交通偏好**（公共交通 vs 自驾、是否介意搬行李）
5. **必去核心地标（Must-Have）**与**雷区（不想太赶/怕冷/不爱购物等）**
6. **是否需要多方案横向对比**（本项目顶部下拉框原生支持同时放多条备选方案对比！）

### Step 2：动线骨架与反踩坑设计
- **控制换宿数**：10–12 天行程建议控制在 **4–5 处连住据点**，以放射状当日往返探索周边，避免天天拉箱子。
- **单日交通上限**：非必要不安排单日 > 4.5 小时的纯赶路；遇到超长跨城段（如 6h+），优先拆出中间 1 晚特色过渡城（例如高山→松本→河口湖）。
- **错峰住高价温泉/景区**：避开当地周五/周六晚的温泉旅馆暴涨，尽量把贵价特色住宿落在周日–周三平日。
- **行李减负策略**：长线公共交通优先设计「跨城寄箱（如日本黑猫宅急便 Yamato / 瑞士 SBB 行李托运）」，把大箱子从前一个大城直寄最后一个大城，中段只背双肩包轻装进山区。

### Step 3：真实数据核验（绝不编造）
- **机票与酒店**：通过浏览器工具或用户提供的实时报价，填写真实航班号、起降时间、含税托运总价与指定日期房费，并在 `meta.priceCheckedAt` 标注核验日期。
- **门到门真实耗时**：使用 Google Maps（公共交通/驾车模式）逐段核对「酒店步行到车站 + 候车换乘 + 乘车 + 下车步行到下家酒店」的真实门到门耗时，填入 `data/scheduleData.js` 的 `DOOR_TO_DOOR_DATA`。

### Step 4：抓取真实路网轨迹（让 2D/3D 路线紧贴山谷公路）
将每段陆路交通的起终点/途经点坐标整理为 JSON，直接运行内置脚本：

```bash
node scripts/fetch_osrm_paths.mjs '[
  {"id":"seg-demo-a-b","waypoints":[[35.0116,135.7681],[36.1461,137.2522]]}
]'
```

将输出的坐标数组写入 `data/realPaths.js` 的 `REAL_PATHS` 对象中（键名必须与 `transit[i].id` 完全一致）。

### Step 5：按 Schema 写入路线数据
1. **核心路线**：在 `data/routesData.js` 的 `ROUTES` 对象新增一个唯一 key（如 `'swiss-alps-9d'`），需要时可将 `DEFAULT_ROUTE_ID` 设为新路线（或保留样例作为下拉可切换方案）。
2. **图片素材**：为每个景点和酒店准备高清实景图，放入 `assets/photos/`（推荐横向 16:10 比例，每张 100–350KB），确保合法来源且本地可读。
3. **细粒度时刻表（可选但推荐）**：在 `data/scheduleData.js` 的 `ROUTE_SCHEDULES[routeId]` 中填入每日融合时间轴，通过 `transitId` / `spotId` / `stayId` 与地图元素双向联动。
4. **防浏览器缓存**：若改动了任何 JS/CSS，请同步递增 `index.html` 和 `js/app.js` 导入路径上的 `?v=YYYYMMDDx` 版本参数。

### Step 6：自动化校验与浏览器实测
写入数据后，**必须**运行自动化校验脚本：

```bash
node scripts/validate_routes.mjs
```

脚本会自动验证：
- 所有 `spot.id` / `stay.id` / `transit.id` 在本路线内唯一（绝不串台）
- 所有坐标均为合法的 **`[lat, lng]`** 顺序（注意：`routesData.js` 与 `realPaths.js` 统一用 `[lat, lng]`，`map3d.js` 内部会自动转换为 MapLibre 所需的 `[lng, lat]`！）
- 所有本地图片文件存在且非空
- 3D 漫游轨迹的最大相邻步距连续性（零瞬移跳变）及驻地景点弹卡统计

最后启动本地静态服务器供用户预览：

```bash
python3 -m http.server 8801 --bind 127.0.0.1
# 访问 http://127.0.0.1:8801/
```

---

## 三、核心数据 Schema 最小完整模板

在 `data/routesData.js` 的 `ROUTES` 对象中新增一条路线时，遵循以下结构即可 **零改代码** 跑通全部 2D/3D 地图、4 大视图与电影级 3D 漫游：

```js
'my-new-route': {
  id: 'my-new-route',
  meta: {
    title: '完整标题',
    shortName: '下拉框展示的短名称（如：瑞士雪山 · 9天4宿环线）',
    subtitle: '副标题',
    dateRange: '2027.05.01 – 05.09',
    daysCount: 9,
    nightsCount: 8,
    staysCount: 4,
    travelers: '2 位成人',
    japanLandKm: 620,              // 境内陆路总公里数
    budgetPerPersonRmb: 16800,     // 推荐档人均预算（元）
    priceCheckedAt: '2027-03-01 实查',
    overviewSummary: '4 处住宿 · 苏黎世进出 · 黄金列车 + 少女峰',
    luggageHighlight: '苏黎世站寄送大箱至采尔马特，中段轻装',
    // 以下 3 项为可选数据驱动文案，配置后彻底无需修改 app.js：
    luggageStrategy: {
      sendLabel: 'Day 2 晚',
      lightLabel: 'Day 3–6',
      recvLabel: 'Day 7 抵终点',
      desc: '详细行李减负说明文案...',
    },
    budgetSummary: '预算页顶部 1 句话总结...',
    budgetInsight: '预算页环形图下方的核心省钱/体验洞察...',
    mapBounds: [[45.9, 6.8], [47.6, 9.2]], // [[southLat, westLng], [northLat, eastLng]]
  },
  // 地图全景大字据点胶囊（anchors）
  anchors: [
    { id: 'anc-zurich', label: 'D1–2 苏黎世', coords: [47.3769, 8.5417], day: 1, pos: 'left' },
  ],
  // 全景视图下默认展示里程标签的路段 ID 集合
  overviewLabelIds: new Set(['seg-demo-zurich-luzern']),
  // 住宿列表
  stays: [
    {
      id: 'stay-demo-zurich',
      city: '苏黎世 · 中央车站旁（连住 2 晚）',
      name: 'Hotel Schweizerhof Zürich',
      jpName: 'Bahnhofplatz 7, Zürich',
      nights: 2,
      dates: '5/1–5/3',
      pricePerRoomRmb: 1800,
      pricePerPersonRmb: 900,
      coords: [47.3772, 8.5396], // [lat, lng]
      photo: './assets/photos/your_hotel.jpg',
      tags: ['车站步行1分', '含双早'],
      highlight: '选址亮点与住宿体验一句话总结。',
      bookingTip: '预订避坑建议。',
    },
  ],
  // 跨城交通路段（3D 漫游引擎按此数组顺序飞行；若含“往返”二字会自动拼接原路返程！）
  transit: [
    {
      id: 'seg-demo-zurich-luzern',
      day: 3,
      mode: 'rail', // 'flight' | 'shinkansen' | 'rail' | 'bus' | 'local'
      isFlight: false,
      fromName: '苏黎世中央车站',
      toName: '卢塞恩站', // 若是当日往返请在名称中注明“（往返）”
      lineName: 'IR 70 湖景直达列车',
      distanceKm: 55,
      duration: '45m',
      durationMins: 45, // 3D 漫游动态控速核心依据（分钟）
      costRmb: 190,
      scenicStars: 4,
      scenicNote: '沿楚格湖岸行驶，右侧靠窗可见雪山倒影。',
      bookingNote: '使用 Swiss Travel Pass 直接上车免划位。',
      path: [[47.3779, 8.5402], [47.0502, 8.3101]], // 若 realPaths.js 有同 ID 则自动升级为高精度曲线
      labelCoord: [47.21, 8.48], // 可选：全景里程胶囊微调坐标
    },
  ],
  // 每日行程与景点（3D 漫游抵达酒店后，会自动放大城区并按天逐个弹出这些景点卡片！）
  days: [
    {
      day: 1,
      date: '5月1日',
      lunar: '周五',
      city: '苏黎世',
      headline: '抵达苏黎世老城漫步与湖畔日落',
      color: '#C6422F',
      stayId: 'stay-demo-zurich',
      spots: [
        {
          id: 'spot-demo-oldtown',
          name: '苏黎世老城 & 班霍夫大街',
          jpName: 'Altstadt & Bahnhofstrasse',
          category: '人文地标', // 若为 '交通枢纽' 或 '观景列车' 且距酒店 >25km，漫游抵店时会自动跳过不倒飞
          stayDuration: '建议游玩 2–3 小时',
          coords: [47.3717, 8.5422], // [lat, lng]
          photo: './assets/photos/your_spot.jpg',
          summary: '一句话精华介绍（也会显示在 3D 漫游弹出的实景卡片里）。',
          highlights: ['看点 1', '看点 2'],
          tips: '实用避坑建议。',
        },
      ],
    },
  ],
  // 3 档动态预算（economy / comfort / luxury）
  budgetTiers: {
    comfort: {
      id: 'comfort',
      name: '推荐舒适档',
      tagline: '口碑四星连住 + 高效直达交通',
      items: [
        { key: 'flight', label: '往返机票', rmb: 6500, color: '#5C768D', detail: '含税与托运行李' },
        { key: 'stay', label: '8晚酒店住宿', rmb: 6800, color: '#C87D32', detail: '人均分摊' },
        { key: 'transit', label: '境内交通', rmb: 2200, color: '#2B5B6C', detail: '铁路与缆车通票' },
        { key: 'food', label: '餐饮与门票', rmb: 2500, color: '#C6422F', detail: '日常正餐与景点门票' },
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

1. **坐标顺序统一约定**：`data/` 目录下的所有坐标全部使用 **`[lat, lng]`（纬度在前、经度在后）**；`js/map3d.js` 内部已统一转换，切勿在数据文件中写成 `[lng, lat]`。
2. **往返行程命名规则**：如果某天是「早上从酒店出发去周边景点、下午回同一家酒店」（如高山↔白川乡、因特拉肯↔少女峰），务必在 `seg.toName` 或 `seg.lineName` 中包含 **「往返」** 二字，3D 漫游引擎会自动识别并在折返点弹出景点卡片后再原路返程回酒店，杜绝跨天瞬移。
3. **严禁 ID 重复**：同一条路线内每个 `spot.id`、`stay.id`、`transit.id` 必须全局唯一（推荐加路线短前缀如 `spot-ch-xxx`）。
4. **3D 高海拔自动适配**：无需手动为高原/山区景点（如 570m 高山、830m 河口湖、3,000m 雪山）调镜头，`map3d.js` 内置了 3D 地形海拔视线补偿与卡片边界防裁切保护。
5. **严禁伪造实景图与报价**：图片必须是对应真实地点的合法可用图片，机酒价格必须诚实标注估算或实查来源日期。
