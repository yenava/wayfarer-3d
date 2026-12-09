#!/usr/bin/env node
/**
 * Wayfarer3D 路线数据自动化校验脚本
 * 用法：node scripts/validate_routes.mjs
 * 检查：
 * 1. 每条路线内部 spot.id / transit.id / stay.id 唯一性
 * 2. 坐标格式 [lat, lng] 合法性（-90~90, -180~180）
 * 3. 本地实景图路径（./assets/photos/...）文件存在且非空
 * 4. 3D 漫游轨迹连续性（自动检测往返返程拼接后的最大相邻步距）与驻地景点轮播覆盖统计
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROUTES, TRANSPORT_MODES } from '../data/routesData.js';
import { REAL_PATHS } from '../data/realPaths.js';
import { JapanMap3D } from '../js/map3d.js';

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
  return Array.isArray(pt) && pt.length === 2 && Number.isFinite(pt[0]) && Number.isFinite(pt[1]) && pt[0] >= -90 && pt[0] <= 90 && pt[1] >= -180 && pt[1] <= 180;
}

const errors = [];
const warnings = [];

for (const [key, route] of Object.entries(ROUTES)) {
  if (route.id !== key) {
    errors.push(`[${key}] route.id (${route.id}) 与 ROUTES 键名不一致`);
  }

  const spotIds = new Set();
  const stayIds = new Set();
  const segIds = new Set();

  // 1. 校验住宿
  for (const stay of route.stays || []) {
    if (stayIds.has(stay.id)) errors.push(`[${key}] 重复 stay.id: ${stay.id}`);
    stayIds.add(stay.id);
    if (!isValidLatLng(stay.coords)) errors.push(`[${key}] 非法 stay.coords: ${stay.id}`);
    if (stay.photo?.startsWith('./')) {
      const p = path.resolve(rootDir, stay.photo);
      if (!fs.existsSync(p) || fs.statSync(p).size === 0) errors.push(`[${key}] 缺失住宿图片: ${stay.photo}`);
    }
  }

  // 2. 校验每日景点
  for (const day of route.days || []) {
    if (day.stayId && !stayIds.has(day.stayId)) {
      errors.push(`[${key}] Day ${day.day} 引用了不存在的 stayId: ${day.stayId}`);
    }
    for (const sp of day.spots || []) {
      if (spotIds.has(sp.id)) errors.push(`[${key}] 重复 spot.id: ${sp.id}`);
      spotIds.add(sp.id);
      if (!isValidLatLng(sp.coords)) errors.push(`[${key}] 非法 spot.coords: ${sp.id}`);
      if (sp.photo?.startsWith('./')) {
        const p = path.resolve(rootDir, sp.photo);
        if (!fs.existsSync(p) || fs.statSync(p).size === 0) errors.push(`[${key}] 缺失景点图片: ${sp.photo}`);
      }
    }
  }

  // 3. 校验交通段
  for (const seg of route.transit || []) {
    if (segIds.has(seg.id)) errors.push(`[${key}] 重复 transit.id: ${seg.id}`);
    segIds.add(seg.id);
    if (!Array.isArray(seg.path) || seg.path.length < 2) {
      errors.push(`[${key}] transit.path 至少需要 2 个坐标点: ${seg.id}`);
    } else if (seg.path.some((pt) => !isValidLatLng(pt))) {
      errors.push(`[${key}] transit.path 含非法坐标: ${seg.id}`);
    }
  }

  // 4. 校验 3D 漫游轨迹连续性与驻地景点剧本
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

  const spotCardCount = track.dwellPoints.reduce((acc, dp) => acc + (dp.steps?.filter((s) => s.kind === 'spot').length || 0), 0);
  if (maxGap > 8) {
    warnings.push(`[${key}] 漫游相邻步距偏大: ${maxGap.toFixed(1)}km (${maxGapDesc})，建议检查是否为未标注“往返”的折返段`);
  }

  console.log(
    `✓ ${key.padEnd(16)} | ${String(route.days.length).padStart(2)}天 · ${route.stays.length}宿 · ${spotIds.size}景 | 漫游 ${Math.round(track.totalKm)}km · ${track.dwellPoints.length}驻地 · ${spotCardCount}弹卡 | 最大步距 ${maxGap.toFixed(2)}km`
  );
}

if (warnings.length) {
  console.log('\n⚠️ 提示:');
  warnings.forEach((w) => console.log('  -', w));
}

if (errors.length) {
  console.error('\n❌ 校验未通过:');
  errors.forEach((e) => console.error('  -', e));
  process.exit(1);
}

console.log('\n✅ 全部路线数据与 3D 漫游连续性校验通过！');
