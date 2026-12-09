#!/usr/bin/env node
/**
 * Wayfarer3D 免费真实路网几何抓取工具（基于公开 OSRM API + Douglas-Peucker 抽稀）
 *
 * 用法：
 *   node scripts/fetch_osrm_paths.mjs '<json>'
 *
 * JSON 格式示例（数组，坐标采用本项目统一的 [lat, lng] 顺序）：
 *   node scripts/fetch_osrm_paths.mjs '[
 *     {"id":"seg-demo-zurich-luzern","waypoints":[[47.3769,8.5417],[47.0502,8.3093]]},
 *     {"id":"seg-demo-luzern-interlaken","waypoints":[[47.0502,8.3093],[46.6863,7.8632]]}
 *   ]'
 *
 * 输出：可直接粘贴到 data/realPaths.js 中 REAL_PATHS 对象的 JS 键值对片段。
 */

function perpDist(pt, a, b) {
  const [x, y] = pt;
  const [x1, y1] = a;
  const [x2, y2] = b;
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (dx === 0 && dy === 0) return Math.hypot(x - x1, y - y1);
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}

function simplifyDP(pts, eps = 0.0022) {
  if (pts.length <= 2) return pts;
  let maxD = 0;
  let idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = perpDist(pts[i], pts[0], pts[pts.length - 1]);
    if (d > maxD) {
      maxD = d;
      idx = i;
    }
  }
  if (maxD > eps) {
    const left = simplifyDP(pts.slice(0, idx + 1), eps);
    const right = simplifyDP(pts.slice(idx), eps);
    return left.slice(0, -1).concat(right);
  }
  return [pts[0], pts[pts.length - 1]];
}

async function fetchRoute(waypointsLatLng) {
  const coordStr = waypointsLatLng.map(([lat, lng]) => `${lng},${lat}`).join(';');
  const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const coordsLngLat = json.routes?.[0]?.geometry?.coordinates;
  if (!coordsLngLat?.length) throw new Error('OSRM 未返回有效路线');
  const latLng = coordsLngLat.map(([lng, lat]) => [Number(lat.toFixed(5)), Number(lng.toFixed(5))]);
  return simplifyDP(latLng, 0.0022);
}

async function main() {
  const raw = process.argv[2];
  if (!raw) {
    console.log('用法: node scripts/fetch_osrm_paths.mjs \'[{"id":"seg-id","waypoints":[[lat1,lng1],[lat2,lng2]]}]\'');
    process.exit(0);
  }
  const tasks = JSON.parse(raw);
  const out = {};
  for (const item of tasks) {
    const pts = await fetchRoute(item.waypoints);
    out[item.id] = pts;
    console.error(`✓ ${item.id}: 抽稀后 ${pts.length} 个真实路网坐标点`);
  }
  console.log(JSON.stringify(out, null, 2));
}

main().catch((err) => {
  console.error('❌ 抓取失败:', err.message);
  process.exit(1);
});
