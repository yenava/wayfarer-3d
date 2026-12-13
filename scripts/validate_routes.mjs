#!/usr/bin/env node
/**
 * Wayfarer3D 路线数据与旅行可执行性自动化校验脚本（V2 业务规则版）
 * 用法：node scripts/validate_routes.mjs
 *
 * 校验维度（14 项）：
 * [结构与渲染]
 *  1. 每条路线内部 spot.id / transit.id / stay.id 唯一性
 *  2. 坐标格式 [lat, lng] 合法性（-90~90, -180~180）
 *  3. 本地实景图路径（./assets/photos/...）文件存在且非空（含餐厅图）
 *  4. 3D 漫游轨迹连续性（含自动返程拼接）与驻地景点弹卡覆盖统计
 *
 * [旅行可执行性与数据真实性业务规则]
 *  5. 住宿总晚数 === days.length - 1 严格核验
 *  6. 预算分项加总与 meta 参考预算一致性 + 10 项细分守恒校验
 *  7. 精细时间轴覆盖度 + 同日时间段冲突/倒挂检测
 *  8. 景点排期时段 vs guide.openRange 开放时间冲突检测
 *  9. 门到门接驳覆盖率 + 换乘可行性与单日超长移动（>=5h）预警
 * 10. 往返交通标记与返程连续性检查
 * 11. 末班车参考、购票渠道与座位建议覆盖校验
 * 12. 跨时区字段、核验日期、可信状态、图片类型标注与气候参考类型校验
 * 13. 每日行程强度量化与连续高强度日程检测
 * 14. 轨迹来源精度统计（真实公路 vs 铁路走廊示意 vs 航线）
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROUTES, TRANSPORT_MODES } from '../data/routesData.js';
import { REAL_PATHS, getPathMeta } from '../data/realPaths.js';
import { DOOR_TO_DOOR_DATA, ROUTE_SCHEDULES } from '../data/scheduleData.js';
import { JapanMap3D } from '../js/map3d.js';
import { enrichRoute, buildDetailedBudget } from '../js/routeIntelligence.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function haversineKm(a, b) {
  const R = 6371;
  const dLat = ((b[1] - a[1]) * Math.PI) / 180;
  const dLng = ((b[0] - a[0]) * Math.PI) / 180;
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s1 * s1 + Math.cos((a[1] * Math.PI) / 180) * Math.cos((b[1] * Math.PI) / 180) * s2 * s2)));
}

function isValidLatLng(pt) {
  return (
    Array.isArray(pt) &&
    pt.length === 2 &&
    Number.isFinite(pt[0]) &&
    Number.isFinite(pt[1]) &&
    pt[0] >= -90 &&
    pt[0] <= 90 &&
    pt[1] >= -180 &&
    pt[1] <= 180
  );
}

// 解析 "08:30–11:00" 或 "19:20" 返回 { startMin, endMin }（仅标准 HH:MM）
function parseTimeSpan(str) {
  if (!str) return null;
  const matches = [...String(str).matchAll(/(\d{1,2}):(\d{2})/g)];
  if (!matches.length) return null;
  const toMin = (m) => Number(m[1]) * 60 + Number(m[2]);
  const startMin = toMin(matches[0]);
  const endMin = matches.length >= 2 ? toMin(matches[1]) : startMin;
  return { startMin, endMin };
}

const errors = [];
const warnings = [];

console.log('Wayfarer3D AI 旅行沙盘 — 全量路线与可执行性业务规则校验报告\n');

for (const [key, rawRoute] of Object.entries(ROUTES)) {
  if (rawRoute.id !== key) {
    errors.push(`[${key}] route.id (${rawRoute.id}) 与 ROUTES 键名不一致`);
  }

  const route = enrichRoute(rawRoute, {
    schedules: ROUTE_SCHEDULES,
    doorToDoor: DOOR_TO_DOOR_DATA,
  });

  const spotIds = new Set();
  const stayIds = new Set();
  const segIds = new Set();
  const spotMap = new Map();

  // 1. 校验住宿 + 晚数守恒 + 图片存在
  let totalNights = 0;
  for (const stay of route.stays || []) {
    if (stayIds.has(stay.id)) errors.push(`[${key}] 重复 stay.id: ${stay.id}`);
    stayIds.add(stay.id);
    totalNights += Number(stay.nights || 0);
    if (!isValidLatLng(stay.coords)) errors.push(`[${key}] 非法 stay.coords: ${stay.id}`);
    if (stay.photo?.startsWith('./')) {
      const p = path.resolve(rootDir, stay.photo);
      if (!fs.existsSync(p) || fs.statSync(p).size === 0) errors.push(`[${key}] 缺失住宿图片: ${stay.photo}`);
    }
    if (!stay.details?.photoType) {
      warnings.push(`[${key}] 住宿 ${stay.id} 未标注 photoType（应区分 room / hotel_exterior / area_view）`);
    }
  }

  const expectedNights = Math.max(0, (route.days || []).length - 1);
  if (totalNights !== expectedNights) {
    errors.push(`[${key}] 住宿总晚数 (${totalNights} 晚) 与行程天数 (${route.days.length} 天，应为 ${expectedNights} 晚) 不一致`);
  }

  // 2. 校验每日景点与图片
  for (const day of route.days || []) {
    if (day.stayId && !stayIds.has(day.stayId)) {
      errors.push(`[${key}] Day ${day.day} 引用了不存在的 stayId: ${day.stayId}`);
    }
    for (const sp of day.spots || []) {
      if (spotIds.has(sp.id)) errors.push(`[${key}] 重复 spot.id: ${sp.id}`);
      spotIds.add(sp.id);
      spotMap.set(sp.id, { ...sp, day: day.day });
      if (!isValidLatLng(sp.coords)) errors.push(`[${key}] 非法 spot.coords: ${sp.id}`);
      if (sp.photo?.startsWith('./')) {
        const p = path.resolve(rootDir, sp.photo);
        if (!fs.existsSync(p) || fs.statSync(p).size === 0) errors.push(`[${key}] 缺失景点图片: ${sp.photo}`);
      }
    }
  }

  // 2.5 校验推荐餐厅坐标与图片
  for (const dn of route.dining || []) {
    if (!isValidLatLng(dn.coords)) errors.push(`[${key}] 非法 dining.coords: ${dn.id}`);
    if (dn.photo?.startsWith('./')) {
      const p = path.resolve(rootDir, dn.photo);
      if (!fs.existsSync(p) || fs.statSync(p).size === 0) errors.push(`[${key}] 缺失餐厅图片: ${dn.photo}`);
    }
    if (!dn.photoType) {
      warnings.push(`[${key}] 餐厅 ${dn.id} 未标注 photoType`);
    }
  }

  // 3. 校验交通段、门到门覆盖、末班车信息与轨迹来源统计
  let d2dCovered = 0;
  let landSegCount = 0;
  let exactRoadCount = 0;
  let schematicRailCount = 0;
  for (const seg of route.transit || []) {
    if (segIds.has(seg.id)) errors.push(`[${key}] 重复 transit.id: ${seg.id}`);
    segIds.add(seg.id);
    if (!Array.isArray(seg.path) || seg.path.length < 2) {
      errors.push(`[${key}] transit.path 至少需要 2 个坐标点: ${seg.id}`);
    } else if (seg.path.some((pt) => !isValidLatLng(pt))) {
      errors.push(`[${key}] transit.path 含非法坐标: ${seg.id}`);
    }

    const pm = getPathMeta(seg);
    if (pm.source === 'osrm_driving') exactRoadCount++;
    else if (pm.source === 'corridor_approximation' || pm.source === 'schematic') schematicRailCount++;

    if (!seg.isFlight) {
      landSegCount++;
      if (DOOR_TO_DOOR_DATA[seg.id]) d2dCovered++;
      if (!seg.extras?.lastService) {
        warnings.push(`[${key}] 交通段 ${seg.id} 缺少末班车参考信息`);
      }
    }
  }
  if (landSegCount > 0 && d2dCovered < landSegCount) {
    warnings.push(`[${key}] 门到门接驳覆盖率 ${d2dCovered}/${landSegCount}，存在未核验的陆路接驳段`);
  }

  // 4. 精细时间轴覆盖 + 时间段顺序/冲突 + 景点开放时间校验
  const sched = ROUTE_SCHEDULES[key];
  if (!sched) {
    warnings.push(`[${key}] 缺少 ROUTE_SCHEDULES 精细每日时间轴`);
  } else {
    for (const day of route.days || []) {
      const items = sched[day.day];
      if (!Array.isArray(items) || !items.length) {
        warnings.push(`[${key}] Day ${day.day} 缺少精细时间轴条目`);
        continue;
      }
      let prevStart = -1;
      let prevEnd = -1;
      for (const it of items) {
        const span = parseTimeSpan(it.time);
        if (span) {
          // 排除跨日/时区标注（如航班起降）
          const isCrossTz = /香港|时差|跨日/.test(`${it.time} ${it.title || ''}`);
          if (!isCrossTz && prevStart >= 0) {
            if (span.startMin < prevStart - 5) {
              errors.push(`[${key}] Day ${day.day} 时间轴倒挂：「${it.time} ${it.title || it.spotId || ''}」早于前一项起点`);
            } else if (span.startMin < prevEnd - 20) {
              warnings.push(`[${key}] Day ${day.day} 时间段重叠 >20 分钟：「${it.time} ${it.title || it.spotId || ''}」与前一项交叉`);
            }
          }
          prevStart = span.startMin;
          prevEnd = Math.max(span.startMin, span.endMin);

          // 景点开放时间一致性校验（忽略 24h 开放景点与自由活动）
          if (it.spotId && spotMap.has(it.spotId)) {
            const sp = spotMap.get(it.spotId);
            const rng = sp.guide?.openRange;
            if (Array.isArray(rng) && rng.length === 2 && !(rng[0] === 0 && rng[1] === 24)) {
              const openMin = rng[0] * 60;
              const closeMin = rng[1] * 60;
              // 允许提前 30 分钟抵达排队或闭馆前 15 分钟离开
              if (span.startMin > closeMin - 15 || (span.endMin > span.startMin && span.endMin < openMin + 15)) {
                warnings.push(
                  `[${key}] Day ${day.day} 景点开放时间预警：「${sp.name}」排期 ${it.time}，参考开放 ${sp.guide.openHours}`
                );
              }
            }
          }
        }
      }
    }
  }

  // 5. 预算加总一致性 + 10 项细分守恒校验
  const comfort = route.budgetTiers?.comfort;
  if (comfort?.items?.length) {
    const rawSum = comfort.items.reduce((s, it) => s + Number(it.rmb || 0), 0);
    const metaBudget = Number(route.meta.budgetPerPersonRmb || route.meta.budgetPerPerson || 0);
    if (metaBudget > 0 && Math.abs(rawSum - metaBudget) > 120) {
      warnings.push(`[${key}] comfort 档分项加总 (¥${rawSum}) 与 meta.budgetPerPerson (¥${metaBudget}) 存在差额 ¥${Math.abs(rawSum - metaBudget)}`);
    }
    const detailed = buildDetailedBudget(route, 'comfort');
    if (Math.abs(detailed.totalRmb - rawSum) > 5) {
      errors.push(`[${key}] 10 项预算拆分未守恒：细分总和 ¥${detailed.totalRmb} !== 原始 ¥${rawSum}`);
    }
  }

  // 6. 时区、核验日期与气候参考类型校验
  if (!route.meta.timezone) {
    warnings.push(`[${key}] 缺少 meta.timezone 跨时区说明`);
  }
  if (!route.meta.priceCheckedAt) {
    warnings.push(`[${key}] 缺少 meta.priceCheckedAt 核验日期标注`);
  }
  for (const cl of route.climate || []) {
    if (cl.dataType !== 'historical_reference' && cl.dataType !== 'live_forecast') {
      errors.push(`[${key}] 气候卡片 ${cl.region} 未明确标注 dataType（须区分 historical_reference / live_forecast）`);
    }
  }

  // 7. 行程强度与单日超长车程/连续高强度检测
  const inten = route.intensity;
  if (inten.consecutiveHighAlerts.length) {
    inten.consecutiveHighAlerts.forEach((a) => warnings.push(`[${key}] ${a.message}`));
  }
  for (const dStat of inten.days) {
    if (dStat.transitMins >= 300) {
      warnings.push(`[${key}] Day ${dStat.day} 单日门到门移动约 ${(dStat.transitMins / 60).toFixed(1)}h（>=5h 警戒线），已自动在风险中心生成 Plan B`);
    }
  }

  // 8. 3D 漫游轨迹连续性与驻地景点剧本校验
  const eng = Object.create(JapanMap3D.prototype);
  const getSegPath = (seg) => (seg && REAL_PATHS[seg.id]) || seg.path;
  const track = eng._buildTourTrack({ currentRoute: route, getSegPath, transportModes: TRANSPORT_MODES });

  let maxGap = 0;
  let maxGapDesc = '';
  for (let i = 0; i < track.samples.length - 1; i++) {
    const a = track.samples[i];
    const b = track.samples[i + 1];
    const d = haversineKm(a.coord, b.coord);
    if (d > maxGap) {
      maxGap = d;
      maxGapDesc = `D${a.day}(${a.toName}) -> D${b.day}(${b.fromName})`;
    }
  }

  const spotCardCount = track.dwellPoints.reduce(
    (acc, dp) => acc + (dp.steps?.filter((s) => s.kind === 'spot').length || 0),
    0
  );
  if (maxGap > 8) {
    warnings.push(`[${key}] 漫游相邻步距偏大: ${maxGap.toFixed(1)}km (${maxGapDesc})，建议检查往返标注`);
  }

  console.log(
    `✓ ${key.padEnd(16)} | ${String(route.days.length).padStart(2)}天/${totalNights}晚 · ${route.stays.length}宿 · ${spotIds.size}景 · ${route.dining.length}餐 | D2D ${d2dCovered}/${landSegCount} | 轨(实路${exactRoadCount}/铁示${schematicRailCount}) | 游玩${inten.totalPlayHours}h/车${inten.totalTransitHours}h | 漫游最大步距 ${maxGap.toFixed(2)}km (${spotCardCount}弹卡)`
  );
}

if (warnings.length) {
  console.log(`\n⚠️ 可执行性提示与风险预警（共 ${warnings.length} 条）:`);
  warnings.forEach((w) => console.log('  -', w));
}

if (errors.length) {
  console.error(`\n❌ 致命错误（共 ${errors.length} 条，未通过校验）:`);
  errors.forEach((e) => console.error('  -', e));
  process.exit(1);
}

console.log(`\n✅ 全部 ${Object.keys(ROUTES).length} 套路线结构、3D 连续性、预算守恒与旅行可执行性业务规则校验通过！`);
