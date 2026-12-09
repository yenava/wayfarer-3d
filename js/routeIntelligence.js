/**
 * Wayfarer3D 路线智能分析与动态任务引擎（100% 通用、零后端、数据驱动）
 *
 * 职责：
 * 1. enrichRoute()            — 向后兼容合并路线内联数据与示例增强库
 * 2. computeRouteIntensity()  — 每日出游/交通/步行/爬升/换乘/疲劳量化 + 连续高强度预警
 * 3. buildDynamicReservations() — 从当前路线动态抽取预约/抢票/取消节点任务中心
 * 4. buildDynamicChecklist()  — 根据路线/季节/交通动态生成零硬编码行前检查清单
 * 5. compareAllRoutes()       — 多方案横向决策对比指标矩阵
 * 6. buildDetailedBudget()    — 10 项细分预算、原币/RMB 换算、自定义编辑与状态管理
 * 7. buildElevationProfile()  — 路线沿线海拔剖面与累计爬升估算
 */

import {
  SPOT_GUIDE_RULES,
  DINING_LIBRARY,
  STAY_DETAILS_RULES,
  CLIMATE_ZONES,
  PASS_COMPARISONS,
  RISK_TEMPLATES,
  DEFAULT_JAPAN_WINTER_HANDBOOK,
} from '../data/enrichmentData.js?v=20261209q';
import { getPathMeta } from '../data/realPaths.js?v=20261209q';

// 解析路线出发日期（兼容 "2027.02.02 – 02.12" / "2027-05-01" 等格式）
export function parseStartDate(dateRange) {
  const m = String(dateRange || '').match(/(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function formatOffsetDate(baseDate, offsetDays) {
  if (!baseDate) return null;
  const d = new Date(baseDate.getTime() + offsetDays * 86400000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function matchSpotGuide(spot) {
  if (spot.guide) return spot.guide;
  const text = `${spot.name || ''} ${spot.jpName || ''}`;
  const found = SPOT_GUIDE_RULES.find((r) => r.match.test(text));
  if (found) return found.guide;
  const isEveningSpot = /晚餐|鳗鱼饭|夜市|夜景|商业|道顿堀|心斋桥|荣商圈|居酒屋|拉面/.test(text);
  return {
    rating: 4.5,
    priority: /枢纽|返程|观景列车/.test(spot.category || '') ? 'optional' : 'recommended',
    bestTime: isEveningSpot ? '傍晚至晚间体验最佳' : '上午或傍晚避峰游览',
    openHours: isEveningSpot ? '一般营业至 21:30–22:00（以门店公告为准）' : '请以现场/官网最新公告为准',
    openRange: isEveningSpot ? [10, 22] : [8, 20],
    ticketLocal: '视具体项目而定',
    ticketRmb: 0,
    reservation: { required: false, note: '一般免预约' },
    crowdLevel: '中',
    weatherDependency: 'medium',
    seasonFit: '结合当日天气与体力灵活游览。',
    coreExperience: spot.summary || '',
    innerRoute: (spot.highlights || []).join(' → ') || '按现场指示轻松漫游',
    photoSpots: [],
    pitfalls: spot.tips || '注意当地营业时间与末班交通。',
    elevationM: 60,
    walkKm: 1.5,
    ascentM: 20,
    verifiedAt: '参考估算',
    source: '路线基础数据自动降级',
    confidence: 'estimated',
  };
}

function matchStayDetails(stay) {
  if (stay.details) return stay.details;
  const text = `${stay.name || ''} ${stay.city || ''}`;
  const found = STAY_DETAILS_RULES.find((r) => r.match.test(text));
  if (found) return found.details;
  return {
    photoType: 'area_view',
    photoLabel: '周边区域景观示意',
    areaName: (stay.city || '').split(' · ')[0] || '核心住宿区',
    areaPros: ['交通便利，贴合本行程动线'],
    areaCons: ['旺季需提前预订可免费取消房型'],
    roomSpec: '标准双人房（以预订页实拍面积为准）',
    bedType: '双床或大床',
    meals: '请按实际套餐确认含早/晚餐情况',
    facilities: ['行李寄存', 'Wi-Fi'],
    checkInOut: '入住 15:00 后 / 退房 10:00–11:00',
    cancelPolicy: '建议优先选择入住前可免费取消房型',
    extraTaxes: '当地可能另收少量城市住宿税或温泉税',
    nearby: '周边配套便利店与餐饮',
    backups: [],
    verifiedAt: '参考估算',
    confidence: 'estimated',
  };
}

function deriveDiningForRoute(route) {
  if (Array.isArray(route.dining) && route.dining.length) return route.dining;
  const allCitiesText = route.days.map((d) => `${d.city} ${d.headline} ${(d.spots || []).map((s) => s.name).join(' ')}`).join(' ');
  const matched = [];
  for (const item of DINING_LIBRARY) {
    if (allCitiesText.includes(item.cityKey)) {
      const targetDay = route.days.find((d) =>
        `${d.city} ${d.headline} ${(d.spots || []).map((s) => s.name).join(' ')}`.includes(item.cityKey)
      );
      matched.push({
        ...item,
        day: targetDay ? targetDay.day : 1,
      });
    }
  }
  return matched;
}

function deriveClimateForRoute(route) {
  if (Array.isArray(route.climate) && route.climate.length) return route.climate;
  const txt = `${route.meta.title} ${route.days.map((d) => `${d.city} ${d.headline}`).join(' ')}`;
  const zones = [];
  if (/京都|大阪|关西|奈良|宇治/.test(txt)) zones.push(CLIMATE_ZONES.kansai);
  if (/高山|白川乡|新穗高|下吕/.test(txt)) zones.push(CLIMATE_ZONES.hida);
  if (/松本/.test(txt)) zones.push(CLIMATE_ZONES.matsumoto);
  if (/河口湖|富士山/.test(txt)) zones.push(CLIMATE_ZONES.fuji);
  if (/箱根/.test(txt)) zones.push(CLIMATE_ZONES.hakone);
  if (/东京|名古屋/.test(txt)) zones.push(CLIMATE_ZONES.tokyoNagoya);
  return zones;
}

function deriveRisksForRoute(route, intensity) {
  if (Array.isArray(route.risks) && route.risks.length) return route.risks;
  const txt = `${route.meta.title} ${route.days.map((d) => `${d.city} ${d.headline}`).join(' ')}`;
  const list = [];
  if (/高山|松本|新穗高|白川乡/.test(txt)) list.push(RISK_TEMPLATES.snowClosure);
  if (/富士山|河口湖|箱根/.test(txt)) list.push(RISK_TEMPLATES.fujiClouds);
  if (/白川乡|富士回游|东京/.test(txt)) list.push(RISK_TEMPLATES.busSoldOut);
  if (/高山|名古屋|岚山/.test(txt)) list.push(RISK_TEMPLATES.closedVenue);
  list.push(RISK_TEMPLATES.fatigueControl);

  // 如果检测到某日交通 > 5 小时，动态注入高强度预警风险卡
  const heavyDay = intensity?.days?.find((d) => d.transitMins >= 300);
  if (heavyDay && !list.some((x) => x.id === 'risk-long-haul')) {
    list.unshift({
      id: 'risk-long-haul',
      category: '长途高强度预警',
      severity: 'high',
      flexibility: 'fixed',
      title: `Day ${heavyDay.day} 门到门交通高达 ${(heavyDay.transitMins / 60).toFixed(1)} 小时`,
      trigger: '跨多城换乘叠加冬季路况或候车延误',
      impact: '几乎整日消耗在路上，且末段衔接一旦延误容易错失酒店晚餐',
      planB: '建议早班出发并预留 25 分钟换乘缓冲；或直接在顶部方案下拉框切换「改法 A（加松本 1 晚拆断长途）」或「改法 B（4 宿富士箱根）」。',
      verifiedAt: '算法实时识别',
    });
  }
  return list;
}

function derivePassComparison(route) {
  if (route.passComparison) return route.passComparison;
  if (PASS_COMPARISONS[route.id]) return PASS_COMPARISONS[route.id];
  if (route.id === 'osaka-loop' || route.id === 'open-jaw') return PASS_COMPARISONS['feb2-11d'];
  return null;
}

function deriveTransitExtras(seg, d2d) {
  const pathMeta = getPathMeta(seg);
  let lastService = seg.lastService || null;
  let ticketChannel = seg.ticketChannel || null;
  let seatTip = seg.seatTip || null;

  if (!lastService) {
    if (seg.isFlight) lastService = '请至少提前 2.5 小时抵达机场办理托运';
    else if (/白川乡/.test(seg.toName)) lastService = '白川乡返高山末班浓飞巴士约 17:15–17:30（指定席务必提前锁座）';
    else if (/新穗高/.test(seg.fromName + seg.toName)) lastService = '平汤温泉返高山末班巴士约 17:55；缆车冬季末班下山 16:15';
    else if (/松本/.test(seg.toName) && /高山/.test(seg.fromName)) lastService = '高山→松本直达巴士每日约 5–6 班，末班约 16:00';
    else if (/河口湖/.test(seg.toName) || /河口湖/.test(seg.fromName)) lastService = '三岛↔河口湖直达巴士末班约 18:40；河口湖周游巴士末班约 17:45';
    else if (/飞驒号|高山|下吕/.test(seg.lineName + seg.toName)) lastService = 'JR 特急「飞驒号」高山→名古屋末班约 18:45，建议最晚搭 17:38 班次';
    else if (seg.mode === 'shinkansen') lastService = '东海道新干线班次极密（每 5–10 分一班），末班约 21:20–22:00';
    else lastService = '城际特急/电铁末班约 22:00–23:00，出行前请在 Google 地图复核当日班次';
  }

  if (!ticketChannel) {
    if (seg.isFlight) ticketChannel = '航空公司官网 / 主流 OTA（核对托运行李额度）';
    else if (/白川乡|高山|松本/.test(seg.lineName + seg.toName) && seg.mode === 'bus') ticketChannel = 'Japan Bus Online / 浓飞巴士官网（提前 30 天开放）';
    else if (/三岛|河口湖|箱根/.test(seg.lineName + seg.toName) && seg.mode === 'bus') ticketChannel = 'sekitori.jp / 发车 O-RAI 官网（提前 1 个月）';
    else if (seg.mode === 'shinkansen') ticketChannel = 'SmartEX App / JR 东海售票机（可绑定西瓜卡扫码进站）';
    else if (/HARUKA|蓝武士|Rapi:t/.test(seg.lineName)) ticketChannel = 'JR West / 南海电铁官网或 Klook 外国人优惠电子票';
    else ticketChannel = 'JR 官网 / 车站绿色窗口或直接刷交通 IC 卡（Suica/ICOCA）';
  }

  if (!seatTip) {
    if (/飞驒号/.test(seg.lineName)) seatTip = '北上（名古屋→高山）强烈推荐选右侧 C/D 靠窗位俯瞰飞驒川峡谷雪景';
    else if (/三岛|新大阪|东京/.test(seg.toName + seg.fromName) && seg.mode === 'shinkansen') seatTip = '东京/三岛 ↔ 京都/大阪新干线务必选 E 座（2 人座靠窗侧）远眺富士山';
    else if (/HARUKA|蓝武士|Rapi:t/.test(seg.lineName)) seatTip = '车厢两端均设有大件行李架，选靠近车门侧座位上下搬箱最轻松';
    else if (seg.mode === 'bus') seatTip = '山景公路段优先选前排或靠窗座，大件行李免费放车底行李舱';
    else if (seg.isFlight) seatTip = '靠窗座位，晴日降落时俯瞰海湾与山脉视野最佳';
    else seatTip = '优先选择靠窗座位，短途电铁可直接刷 IC 卡上车免划位';
  }

  return {
    pathMeta,
    lastService,
    ticketChannel,
    seatTip,
    verifiedAt: d2d ? '2026-12-09 Google 地图核验' : '参考时刻估算',
    confidence: d2d ? 'verified' : 'estimated',
  };
}

/**
 * 1. 核心入口：把原始 route 升级为完整旅行沙盘对象（100% 向后兼容）
 */
export function enrichRoute(route, { schedules = {}, doorToDoor = {} } = {}) {
  const days = (route.days || []).map((d) => ({
    ...d,
    spots: (d.spots || []).map((sp) => ({
      ...sp,
      guide: matchSpotGuide(sp),
    })),
  }));

  const stays = (route.stays || []).map((st) => ({
    ...st,
    details: matchStayDetails(st),
  }));

  const transit = (route.transit || []).map((seg) => ({
    ...seg,
    d2d: doorToDoor[seg.id] || null,
    extras: deriveTransitExtras(seg, doorToDoor[seg.id]),
  }));

  const comfortItems = route.budgetTiers?.comfort?.items || [];
  const comfortSum = comfortItems.reduce((s, x) => s + (x.rmb || 0), 0);
  const normalizedAnchors = (
    Array.isArray(route.anchors) && route.anchors.length
      ? route.anchors.slice()
      : (route.hubs || []).map((h, idx) => ({
          id: `anc-${idx}-${h.day}`,
          label: `${h.badge} ${h.name}`,
          coords: h.coords,
          day: h.day,
          pos: h.pos || 'right',
        }))
  ).sort((a, b) => (a.day || 0) - (b.day || 0));

  const enriched = {
    ...route,
    anchors: normalizedAnchors,
    meta: {
      currencyCode: 'JPY',
      currencySymbol: '¥',
      currencyRate: 0.048,
      timezone: 'UTC+9（比北京时间快 1 小时）',
      daysCount: days.length,
      nightsCount: Math.max(0, days.length - 1),
      staysCount: stays.length,
      budgetPerPersonRmb: route.meta?.budgetPerPersonRmb ?? route.meta?.budgetPerPerson ?? comfortSum,
      ...route.meta,
    },
    days,
    stays,
    transit,
    schedule: schedules[route.id] || null,
    dining: deriveDiningForRoute({ ...route, days }),
    climate: deriveClimateForRoute({ ...route, days }),
    passComparison: derivePassComparison(route),
    handbook: route.handbook || DEFAULT_JAPAN_WINTER_HANDBOOK,
  };
  if (!enriched.meta.budgetPerPersonRmb) {
    enriched.meta.budgetPerPersonRmb = comfortSum;
  }

  enriched.intensity = computeRouteIntensity(enriched, doorToDoor);
  enriched.risks = deriveRisksForRoute(enriched, enriched.intensity);
  enriched.reservations = buildDynamicReservations(enriched);
  enriched.checklist = buildDynamicChecklist(enriched);

  return enriched;
}

/**
 * 2. 每日行程强度量化与连续疲劳检测引擎
 */
export function computeRouteIntensity(route, doorToDoor = {}) {
  const daysStats = [];
  let totalTransitMins = 0;
  let totalPlayMins = 0;
  let totalWalkKm = 0;
  let totalAscentM = 0;

  for (const dayObj of route.days || []) {
    const dayTransit = (route.transit || []).filter((s) => s.day === dayObj.day && !s.isFlight);
    const hasFlight = (route.transit || []).some((s) => s.day === dayObj.day && s.isFlight);

    // 计算陆路交通耗时（往返段乘以 2，加上门到门缓冲）
    let transitMins = 0;
    let transfers = 0;
    let transitWalkKm = 0;

    dayTransit.forEach((seg) => {
      const isRT = /往返|返回/.test(`${seg.toName} ${seg.lineName}`);
      const baseMins = seg.durationMins || 60;
      const d2d = doorToDoor[seg.id];
      const extraBuffer = d2d ? 18 : 15;
      transitMins += isRT ? baseMins * 2 + extraBuffer * 2 : baseMins + extraBuffer;

      if (d2d?.steps) {
        const rideSteps = d2d.steps.filter((st) => st.type !== 'walk').length;
        transfers += Math.max(0, rideSteps - 1) * (isRT ? 2 : 1);
        transitWalkKm += d2d.steps.filter((st) => st.type === 'walk').length * 0.45 * (isRT ? 2 : 1);
      } else {
        transfers += /换乘|经|中转/.test(`${seg.toName} ${seg.lineName}`) ? 1 : 0;
        transitWalkKm += 0.7 * (isRT ? 2 : 1);
      }
    });

    if (hasFlight) {
      // 国际航班日额外计入值机安检与机场移动消耗，但不混入境内陆路里程
      transitWalkKm += 1.4;
    }

    // 景点游玩耗时、步行与爬升
    const validSpots = (dayObj.spots || []).filter((sp) => !/交通枢纽|观景列车|返程体验/.test(sp.category || ''));
    let spotWalkKm = 0;
    let ascentM = 0;
    let playMins = 0;

    validSpots.forEach((sp) => {
      const g = sp.guide || {};
      spotWalkKm += g.walkKm || 1.8;
      ascentM += g.ascentM || 25;
      // 解析建议游玩时长
      const dm = String(sp.stayDuration || '').match(/(\d+(?:\.\d+)?)/);
      const hrs = dm ? Number(dm[1]) : 2;
      playMins += /分钟/.test(sp.stayDuration || '') ? Math.max(30, hrs) : Math.min(240, hrs * 60);
    });

    if (!validSpots.length && !hasFlight) {
      playMins = 180;
      spotWalkKm = 2.0;
    }

    const walkKm = Number((spotWalkKm + transitWalkKm).toFixed(1));
    const activeMins = Math.min(720, transitMins + playMins + (hasFlight ? 240 : 90)); // 含用餐与休整缓冲
    const freeMins = Math.max(45, 720 - activeMins);

    // 综合疲劳度评分（0–100）：交通时长 + 换乘折腾 + 步行距离 + 爬升 + 航班
    const fatigueRaw =
      (transitMins / 360) * 44 +
      (walkKm / 12) * 28 +
      transfers * 6 +
      (ascentM / 200) * 10 +
      (hasFlight ? 18 : 0);
    const fatigueScore = Math.min(98, Math.max(18, Math.round(fatigueRaw)));
    const fatigueLevel = fatigueScore >= 68 ? 'high' : fatigueScore >= 44 ? 'moderate' : 'relaxed';
    const fatigueLabel = fatigueLevel === 'high' ? '偏高强度' : fatigueLevel === 'moderate' ? '适中节奏' : '轻松舒缓';

    const flexibility = dayTransit.length > 0 || hasFlight ? 'fixed' : 'flexible';

    totalTransitMins += transitMins;
    totalPlayMins += playMins;
    totalWalkKm += walkKm;
    totalAscentM += ascentM;

    daysStats.push({
      day: dayObj.day,
      city: dayObj.city,
      transitMins,
      playMins,
      activeHours: Number((activeMins / 60).toFixed(1)),
      playHours: Number((playMins / 60).toFixed(1)),
      transitHours: Number((transitMins / 60).toFixed(1)),
      freeHours: Number((freeMins / 60).toFixed(1)),
      walkKm,
      ascentM: Math.round(ascentM),
      transfers,
      fatigueScore,
      fatigueLevel,
      fatigueLabel,
      flexibility,
      hasFlight,
    });
  }

  // 检测连续两天高强度行程预警
  const consecutiveHighAlerts = [];
  for (let i = 0; i < daysStats.length - 1; i++) {
    if (daysStats[i].fatigueLevel === 'high' && daysStats[i + 1].fatigueLevel === 'high') {
      consecutiveHighAlerts.push({
        days: [daysStats[i].day, daysStats[i + 1].day],
        message: `Day ${daysStats[i].day} 与 Day ${daysStats[i + 1].day} 连续高强度（移动/步行负荷大），建议两晚均安排早回酒店泡汤或删减次要打卡点。`,
      });
    }
  }

  const maxTransitDay = daysStats.reduce((best, cur) => (cur.transitMins > best.transitMins ? cur : best), daysStats[0] || { day: 1, transitMins: 0 });
  const highDaysCount = daysStats.filter((d) => d.fatigueLevel === 'high').length;
  const avgFatigue = daysStats.length ? Math.round(daysStats.reduce((s, d) => s + d.fatigueScore, 0) / daysStats.length) : 40;
  const overallPaceLabel = avgFatigue >= 60 ? '充实紧凑' : avgFatigue >= 44 ? '张弛有度' : '轻松慢游';

  return {
    days: daysStats,
    totalTransitHours: Number((totalTransitMins / 60).toFixed(1)),
    totalPlayHours: Number((totalPlayMins / 60).toFixed(1)),
    totalWalkKm: Number(totalWalkKm.toFixed(1)),
    avgDailyWalkKm: daysStats.length ? Number((totalWalkKm / daysStats.length).toFixed(1)) : 0,
    totalAscentM: Math.round(totalAscentM),
    staySwitchCount: Math.max(0, (route.stays || []).length - 1),
    highDaysCount,
    maxTransitDay,
    avgFatigue,
    overallPaceLabel,
    consecutiveHighAlerts,
  };
}

/**
 * 3. 动态预约任务中心（从当前路线的交通/住宿/景点/餐厅自动汇总，零硬编码）
 */
export function buildDynamicReservations(route) {
  const startDate = parseStartDate(route.meta.dateRange);
  const tasks = [];

  // 1) 国际往返航班
  const hasFlight = (route.transit || []).some((s) => s.isFlight);
  if (hasFlight) {
    tasks.push({
      id: `${route.id}-res-flight`,
      category: '交通',
      priority: 'high',
      title: `往返机票出票与行李额度确认（${route.meta.dateRange}）`,
      targetDay: 'Day 1 / 返程',
      openDate: formatOffsetDate(startDate, -90) || '出发前 60–90 天',
      deadline: formatOffsetDate(startDate, -45) || '出发前 45 天',
      channel: '航司官网 / OTA（确认含 20–23kg 托运行李）',
      url: 'https://flights.ctrip.com/',
      cancelPolicy: '特价机票退改费较高，确认行程框架后再出票',
    });
  }

  // 2) 所有高需求住宿（特别是温泉旅馆/一泊二食）
  (route.stays || []).forEach((st) => {
    const isOnsen = /温泉|水明馆|大池|优托瓦|樱庵|御宿野乃/.test(`${st.name} ${st.city}`);
    tasks.push({
      id: `${route.id}-res-${st.id}`,
      category: '住宿',
      priority: isOnsen ? 'high' : 'medium',
      title: `预订「${st.name.split('（')[0]}」（连住 ${st.nights} 晚 · ${st.dates}）`,
      targetDay: st.dates,
      openDate: formatOffsetDate(startDate, isOnsen ? -90 : -60) || '尽早锁房',
      deadline: formatOffsetDate(startDate, -30) || '出发前 30 天',
      channel: '携程 / Booking / 酒店官网（优先选免费取消房型）',
      url: 'https://hotels.ctrip.com/',
      cancelPolicy: st.details?.cancelPolicy || '以预订页免费取消截止日为准',
    });
  });

  // 3) 必须抢票的指定席巴士 / 特急列车
  (route.transit || []).forEach((seg) => {
    if (seg.isFlight) return;
    const needBook = /白川乡|富士回游|飞驒号|松本|三岛/.test(`${seg.fromName} ${seg.toName} ${seg.lineName}`);
    if (!needBook) return;
    const isBus = seg.mode === 'bus';
    const dayOffset = Math.max(0, (seg.day || 1) - 1);
    const travelDate = formatOffsetDate(startDate, dayOffset);
    const openDate = formatOffsetDate(startDate, dayOffset - 30);
    tasks.push({
      id: `${route.id}-res-${seg.id}`,
      category: '交通',
      priority: /白川乡|富士回游/.test(`${seg.toName} ${seg.lineName}`) ? 'high' : 'medium',
      title: `抢订指定席：${seg.fromName.split(' ')[0]} → ${seg.toName.split('（')[0]}`,
      targetDay: `Day ${seg.day}${travelDate ? ` (${travelDate})` : ''}`,
      openDate: openDate ? `${openDate} 09:00（提前 30 天放票）` : '发车前 30 天整',
      deadline: formatOffsetDate(startDate, dayOffset - 14) || '出发前 14 天',
      channel: seg.extras?.ticketChannel || '官方订票网站',
      url: isBus ? 'https://japanbusonline.com/' : 'https://smart-ex.jp/',
      cancelPolicy: isBus ? '发车前改退通常扣少量手续费（JPY 100–200）' : 'JR 官网发车前改签一次免费，退票收少量手续费',
    });
  });

  // 4) 需要提前预约的景点
  (route.days || []).forEach((d) => {
    (d.spots || []).forEach((sp) => {
      if (sp.guide?.reservation?.required && !/白川乡/.test(sp.name)) {
        const dayOffset = Math.max(0, d.day - 1);
        const lead = sp.guide.reservation.leadDays || 28;
        tasks.push({
          id: `${route.id}-res-${sp.id}`,
          category: '景点',
          priority: 'high',
          title: `预约门票：${sp.name.split(' · ')[0]}`,
          targetDay: `Day ${d.day}`,
          openDate: formatOffsetDate(startDate, dayOffset - lead) || `游玩前 ${lead} 天`,
          deadline: formatOffsetDate(startDate, dayOffset - 7) || '游玩前 7 天',
          channel: sp.guide.reservation.note || '官方网站预约',
          url: sp.guide.reservation.url || 'https://www.klook.com/',
          cancelPolicy: '热门分时段门票多不支持免费退改，请锁定晴天备选',
        });
      }
    });
  });

  // 5) 高人气必约餐厅
  (route.dining || []).forEach((dn) => {
    if (/极高|高（晚餐需预约）/.test(dn.queueLevel || '') && !/现场/.test(dn.reservationNote || '')) {
      const dayOffset = Math.max(0, (dn.day || 1) - 1);
      tasks.push({
        id: `${route.id}-res-${dn.id}`,
        category: '美食',
        priority: 'medium',
        title: `餐厅订位：${dn.name.split(' · ')[1] || dn.name}`,
        targetDay: `Day ${dn.day || 1} · ${dn.cityKey}`,
        openDate: formatOffsetDate(startDate, dayOffset - 30) || '提前 14–30 天',
        deadline: formatOffsetDate(startDate, dayOffset - 5) || '提前 5 天',
        channel: dn.reservationNote || '餐厅官网 / Tabelog',
        url: dn.reservationUrl || '#',
        cancelPolicy: '如行程变动请至少提前 24 小时取消，切勿 No-Show',
      });
    }
  });

  return tasks;
}

/**
 * 4. 动态行前检查清单（100% 依当前路线特征动态生成，彻底消除硬编码）
 */
export function buildDynamicChecklist(route) {
  const txt = `${route.meta.title} ${route.days.map((d) => `${d.city} ${d.headline}`).join(' ')}`;
  const items = [
    { id: 'doc-passport', group: '证件与入境', text: '核对护照有效期 > 6 个月，提前 30–45 天办妥目的地签证并打印行程/酒店确认单备份。' },
    { id: 'doc-vjw', group: '证件与入境', text: '出发前 3 天在官方入境系统（如 Visit Japan Web）填报入境与海关信息并截图二维码。' },
    { id: 'pay-card', group: '支付与通信', text: '准备免货币转换费信用卡、开通手机交通卡（Suica/ICOCA）并兑换适量当地小额现金。' },
    { id: 'net-esim', group: '支付与通信', text: '购买覆盖全程天数的高速 eSIM / 随身 Wi-Fi，下载离线 Google Maps 与翻译 App。' },
    { id: 'ins-med', group: '安全与医疗', text: '购买含境外医疗急救、航班延误与冰雪活动保障的旅行险，备常用感冒/肠胃/晕车药。' },
  ];

  if (/黑猫|寄箱|直寄/.test(`${route.meta.luggageHighlight || ''} ${route.meta.luggageStrategy?.desc || ''}`)) {
    items.push({
      id: 'lug-ship',
      group: '行李减负',
      text: `按计划执行行李直寄（${route.meta.luggageHighlight || '前段大城直寄末段酒店'}），备一只 25–35L 轻便双肩包装中段 3–5 天换洗衣物。`,
    });
  }

  if (/雪|高山|白川乡|新穗高|松本|河口湖/.test(txt)) {
    items.push(
      { id: 'gear-boot', group: '冬季雪国装备', text: '必带深纹防水防滑雪地靴（或便携冰爪）、防风羽绒服、触屏手套、毛线帽与墨镜。' },
      { id: 'gear-warm', group: '冬季雪国装备', text: '准备暖宝宝（贴衣物与手机背面防低温骤掉电）及高保湿润唇膏/护手霜。' }
    );
  }

  if ((route.stays || []).some((st) => /温泉|私汤|水明馆|御宿野乃|优托瓦/.test(st.name))) {
    items.push({
      id: 'onsen-prep',
      group: '温泉体验',
      text: '了解全裸入浴与先洗净再入池礼仪，带一双厚羊毛袜（进古建筑脱鞋御寒）。',
    });
  }

  items.push({
    id: 'res-confirm',
    group: '行前核对',
    text: `出发前 3 天在「行前准备 → 预约任务中心」复核本路线全部 ${route.stays.length} 家酒店与交通指定席订单。`,
  });

  return items;
}

/**
 * 5. 多方案横向决策对比矩阵（遍历全部 ROUTES 自动计算）
 */
export function compareAllRoutes(routesMap, schedules = {}, doorToDoor = {}) {
  return Object.values(routesMap).map((raw) => {
    const r = enrichRoute(raw, { schedules, doorToDoor });
    const comfort = r.budgetTiers?.comfort;
    const comfortTotal = comfort
      ? comfort.items.reduce((s, it) => s + it.rmb, 0)
      : r.meta.budgetPerPersonRmb || 0;
    return {
      id: r.id,
      shortName: r.meta.shortName,
      badge: r.meta.badge || '',
      dateRange: r.meta.dateRange,
      daysCount: r.days.length,
      staysCount: r.stays.length,
      staySwitches: r.intensity.staySwitchCount,
      landKm: r.meta.japanLandKm,
      transitHours: r.intensity.totalTransitHours,
      playHours: r.intensity.totalPlayHours,
      maxDayTransitHours: Number((r.intensity.maxTransitDay.transitMins / 60).toFixed(1)),
      maxDayNum: r.intensity.maxTransitDay.day,
      highDaysCount: r.intensity.highDaysCount,
      paceLabel: r.intensity.overallPaceLabel,
      budgetPerPersonRmb: comfortTotal,
      overviewSummary: r.meta.overviewSummary,
    };
  });
}

/**
 * 6. 精细化 10 类预算结构生成器（支持原币换算、自定义编辑、预估/已预订/实际状态）
 */
export function buildDetailedBudget(route, tierId = 'comfort', savedOverrides = {}) {
  const tier = route.budgetTiers?.[tierId] || Object.values(route.budgetTiers || {})[0];
  const baseItems = tier?.items || [];
  const rate = route.meta.currencyRate || 0.048;
  const currencyCode = route.meta.currencyCode || 'JPY';

  const findVal = (...keys) => baseItems.filter((x) => keys.includes(x.key)).reduce((s, x) => s + (x.rmb || 0), 0);
  const flightSum = findVal('flight');
  const staySum = findVal('stay');
  const transitSum = findVal('transit');
  const rawFoodSum = findVal('food');
  const rawTicketSum = findVal('ticket', 'tickets');
  const miscSum = findVal('misc', 'other');
  const knownKeys = new Set(['flight', 'stay', 'transit', 'food', 'ticket', 'tickets', 'misc', 'other']);
  const extraSum = baseItems.filter((x) => !knownKeys.has(x.key)).reduce((s, x) => s + (x.rmb || 0), 0);

  // 将现有较粗类目拆解成更可执行的 10 大旅行预算分项（初始总和与原 tier 严格守恒！）
  const ticketSum = rawTicketSum > 0 ? rawTicketSum : Math.round((rawFoodSum * 0.22) / 10) * 10;
  const foodSum = rawTicketSum > 0 ? rawFoodSum : Math.max(0, rawFoodSum - ticketSum);
  const luggageEst = /黑猫|寄箱|直寄/.test(route.meta.luggageHighlight || '') ? Math.min(105, transitSum) : 0;
  const transitNet = Math.max(0, transitSum - luggageEst);
  const visaEst = Math.round(miscSum * 0.45);
  const insuranceEst = Math.round(miscSum * 0.25);
  const esimEst = Math.max(0, miscSum - visaEst - insuranceEst);
  const emergencyEst = extraSum; // 保持严格守恒，用户可按需填写如 300–500 元应急金

  const canonical = [
    { key: 'flight', label: '往返机票（含税及行李）', color: '#4A7298', baseRmb: flightSum, detail: baseItems.find((x) => x.key === 'flight')?.detail || '往返机票与托运行李' },
    { key: 'stay', label: `酒店住宿（${route.meta.nightsCount || route.days.length - 1} 晚人均）`, color: '#C87D32', baseRmb: staySum, detail: baseItems.find((x) => x.key === 'stay')?.detail || '全程双人间人均分摊' },
    { key: 'transit', label: '境内大交通与市内接驳', color: '#2B5B6C', baseRmb: transitNet, detail: baseItems.find((x) => x.key === 'transit')?.detail || '新干线、特急列车、巴士与地铁' },
    { key: 'food', label: '餐饮美食（正餐与咖啡甜品）', color: '#C6422F', baseRmb: foodSum, detail: baseItems.find((x) => x.key === 'food')?.detail || '特色正餐、小吃与咖啡' },
    { key: 'ticket', label: '景点门票与缆车游船', color: '#0E7490', baseRmb: ticketSum, detail: baseItems.find((x) => x.key === 'tickets' || x.key === 'ticket')?.detail || '寺庙、城堡、展望台与缆车' },
    { key: 'luggage', label: '跨城行李寄送 / 寄存', color: '#8A5A44', baseRmb: luggageEst, detail: luggageEst ? '酒店间大箱直寄（如黑猫宅急便约 ¥105/件）' : '如需车站寄存柜可按需填列' },
    { key: 'visa', label: '签证与证件办理', color: '#5E6C7A', baseRmb: visaEst, detail: '签证代办及材料影印费用' },
    { key: 'insurance', label: '境外旅行与冰雪医疗险', color: '#4E7A5B', baseRmb: insuranceEst, detail: '涵盖医疗救援、航班延误与行李保障' },
    { key: 'telecom', label: '海外网络通信（eSIM / 漫游）', color: '#6B7280', baseRmb: esimEst, detail: '全程高速流量包与离线备份' },
    { key: 'emergency', label: '应急备用金（弹性）', color: '#9CA3AF', baseRmb: emergencyEst, detail: '突发改签、临时打车或极端天气缓冲（可调为 0）' },
  ];

  const items = canonical.map((item) => {
    const ov = savedOverrides?.[item.key] || {};
    const rmb = typeof ov.rmb === 'number' && Number.isFinite(ov.rmb) && ov.rmb >= 0 ? ov.rmb : item.baseRmb;
    const status = ov.status || 'estimated'; // 'estimated' | 'booked' | 'actual'
    const localAmount = rate > 0 ? Math.round(rmb / rate) : 0;
    return {
      ...item,
      rmb,
      status,
      localAmount,
      currencyCode,
    };
  });

  const totalRmb = items.reduce((s, x) => s + x.rmb, 0);
  const bookedRmb = items.filter((x) => x.status === 'booked').reduce((s, x) => s + x.rmb, 0);
  const actualRmb = items.filter((x) => x.status === 'actual').reduce((s, x) => s + x.rmb, 0);
  const estimatedRmb = items.filter((x) => x.status === 'estimated').reduce((s, x) => s + x.rmb, 0);

  return {
    tierName: tier?.name || '推荐档',
    tierTagline: tier?.tagline || '',
    currencyCode,
    rate,
    items,
    totalRmb,
    totalLocal: rate > 0 ? Math.round(totalRmb / rate) : 0,
    bookedRmb,
    actualRmb,
    estimatedRmb,
  };
}

/**
 * 7. 路线海拔剖面数据生成（用于 3D 地图底部交互式海拔剖面条）
 */
export function buildElevationProfile(route) {
  const nodes = [];
  const seen = new Set();

  (route.days || []).forEach((d) => {
    const daySpots = (d.spots || []).filter((sp) => sp.coords);
    if (!daySpots.length) return;
    // 取当天最具代表性（海拔最高或核心地标）的 1–2 个节点形成清晰可读的全程起伏剖面
    const picked = daySpots
      .slice()
      .sort((a, b) => (b.guide?.elevationM || 0) - (a.guide?.elevationM || 0))
      .slice(0, 1)[0];
    if (!picked || seen.has(picked.id)) return;
    seen.add(picked.id);
    nodes.push({
      day: d.day,
      id: picked.id,
      name: picked.name.split(' · ')[0].split(' & ')[0],
      city: (d.city || '').split(' → ').pop(),
      coords: picked.coords, // [lat, lng]
      elevationM: picked.guide?.elevationM ?? 60,
      walkKm: route.intensity?.days?.find((x) => x.day === d.day)?.walkKm || 0,
      ascentM: route.intensity?.days?.find((x) => x.day === d.day)?.ascentM || 0,
    });
  });

  const maxElev = nodes.reduce((m, n) => Math.max(m, n.elevationM), 100);
  const highestNode = nodes.find((n) => n.elevationM === maxElev) || nodes[0] || null;
  let totalClimbM = 0;
  for (let i = 1; i < nodes.length; i++) {
    const diff = nodes[i].elevationM - nodes[i - 1].elevationM;
    if (diff > 0) totalClimbM += diff;
  }

  return {
    nodes,
    maxElev,
    highestNode,
    totalClimbM: Math.round(totalClimbM),
    note: '节点海拔基于公开地理参考数据估算，3D 模式下启用地形后可动态叠加真实 DEM 高度采样。',
  };
}
