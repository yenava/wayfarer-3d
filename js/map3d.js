// MapLibre GL JS v5 3D 地形地貌 + 3D 城区建筑 + 电影级沿线飞行漫游引擎
// 100% 开源免费数据：OpenFreeMap (3D 建筑与矢量底图) + AWS Open Data Terrarium (3D 地形 DEM)
import { createTrain3DLayer } from './train3dLayer.js?v=20261210c';

const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const AWS_TERRARIUM_TILES = ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'];
const MT_FUJI_COORDS = [138.7274, 35.3606]; // [lng, lat]

function buildTrainModelSvg(mode = 'rail') {
  // 按交通线路微调涂装色带（始终保持精致日式微缩双节电车模型）
  const palette = {
    shinkansen: { stripe: '#2563A8', accent: '#C6422F', roof: '#E9EEF4' },
    scenicRail: { stripe: '#2B5B6C', accent: '#C87D32', roof: '#ECEAE3' },
    bus: { stripe: '#C87D32', accent: '#C6422F', roof: '#F3EEE5' },
  }[mode] || { stripe: '#C6422F', accent: '#2B5B6C', roof: '#EFECE6' };

  // 车头朝上（正北 = 0deg），随路径航向角顺时针实时旋转
  return `
    <svg class="train-model-svg" viewBox="0 0 44 92" width="44" height="92" aria-hidden="true">
      <defs>
        <linearGradient id="tmHeadBeam" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stop-color="#FFF5C2" stop-opacity="0.72" />
          <stop offset="100%" stop-color="#FFF5C2" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="tmBodyGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#D8D5CD" />
          <stop offset="22%" stop-color="#FFFFFF" />
          <stop offset="55%" stop-color="#F7F5F0" />
          <stop offset="85%" stop-color="#E5E2DA" />
          <stop offset="100%" stop-color="#C8C4BB" />
        </linearGradient>
        <linearGradient id="tmGlassGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1E3142" />
          <stop offset="55%" stop-color="#385B78" />
          <stop offset="100%" stop-color="#172430" />
        </linearGradient>
        <filter id="tmShadow" x="-30%" y="-15%" width="160%" height="135%">
          <feDropShadow dx="2" dy="3" stdDeviation="2.4" flood-color="#16212E" flood-opacity="0.42" />
        </filter>
      </defs>

      <!-- 车头前方柔和探照灯光锥 -->
      <polygon points="15,16 29,16 37,0 7,0" fill="url(#tmHeadBeam)" />

      <g filter="url(#tmShadow)">
        <!-- === 第一节车厢（车头控制车） === -->
        <path d="M13,22 C13,14.5 17,11 22,11 C27,11 31,14.5 31,22 L31,51 C31,52.4 29.8,53.5 28.4,53.5 L15.6,53.5 C14.2,53.5 13,52.4 13,51 Z"
              fill="url(#tmBodyGrad)" stroke="#556270" stroke-width="0.9" />
        <!-- 车身双侧涂装腰线 -->
        <path d="M13.5,23 L15.6,23 L15.6,52.8 L13.5,52.8 Z" fill="${palette.stripe}" />
        <path d="M28.4,23 L30.5,23 L30.5,52.8 L28.4,52.8 Z" fill="${palette.stripe}" />
        <!-- 车头流线饰带 -->
        <path d="M14.2,21 C15.4,15.8 18.4,13.6 22,13.6 C25.6,13.6 28.6,15.8 29.8,21 L28,21.8 C26.6,17.8 24.4,16.4 22,16.4 C19.6,16.4 17.4,17.8 16,21.8 Z"
              fill="${palette.stripe}" />
        <!-- 驾驶室弧形全景挡风玻璃 -->
        <path d="M15.8,21.5 C16.6,17.8 19,16.2 22,16.2 C25,16.2 27.4,17.8 28.2,21.5 L27.2,24.8 L16.8,24.8 Z"
              fill="url(#tmGlassGrad)" />
        <!-- 玻璃反光高光线 -->
        <path d="M17.5,20.2 C18.8,18.2 20.6,17.6 22.8,17.8" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1" stroke-linecap="round" />
        <!-- 车顶立体空调机箱 -->
        <rect x="17.4" y="28.5" width="9.2" height="11" rx="2" fill="${palette.roof}" stroke="#9BA6B2" stroke-width="0.8" />
        <line x1="19.2" y1="31.5" x2="24.8" y2="31.5" stroke="#8C99A6" stroke-width="0.9" />
        <line x1="19.2" y1="34" x2="24.8" y2="34" stroke="#8C99A6" stroke-width="0.9" />
        <line x1="19.2" y1="36.5" x2="24.8" y2="36.5" stroke="#8C99A6" stroke-width="0.9" />
        <!-- 车顶金属菱形受电弓 -->
        <g stroke="#465463" stroke-width="1" fill="none" stroke-linecap="round">
          <path d="M18.2,45.5 L22,42 L25.8,45.5 L22,49 Z" />
          <line x1="17" y1="42" x2="27" y2="42" stroke="#2D3945" stroke-width="1.2" />
        </g>
        <!-- 双颗暖白车头大灯 -->
        <circle cx="17.2" cy="14.6" r="1.4" fill="#FFF7C8" stroke="#EAB308" stroke-width="0.4" />
        <circle cx="26.8" cy="14.6" r="1.4" fill="#FFF7C8" stroke="#EAB308" stroke-width="0.4" />

        <!-- === 车厢连接风挡（黑色褶皱软连接） === -->
        <rect x="15.8" y="53.4" width="12.4" height="3.8" rx="0.8" fill="#2A3440" />
        <line x1="16.4" y1="55.3" x2="27.6" y2="55.3" stroke="#4A5868" stroke-width="0.7" />

        <!-- === 第二节车厢（客厢尾车） === -->
        <path d="M13,58.8 C13,57.6 14.2,56.8 15.6,56.8 L28.4,56.8 C29.8,56.8 31,57.6 31,58.8 L31,80.5 C31,84.8 27.6,87.5 22,87.5 C16.4,87.5 13,84.8 13,80.5 Z"
              fill="url(#tmBodyGrad)" stroke="#556270" stroke-width="0.9" />
        <!-- 二节涂装腰线 -->
        <path d="M13.5,57.5 L15.6,57.5 L15.6,81.5 L13.5,81.5 Z" fill="${palette.stripe}" />
        <path d="M28.4,57.5 L30.5,57.5 L30.5,81.5 L28.4,81.5 Z" fill="${palette.stripe}" />
        <!-- 二节车顶空调与通风百叶 -->
        <rect x="17.4" y="61.5" width="9.2" height="12.5" rx="2" fill="${palette.roof}" stroke="#9BA6B2" stroke-width="0.8" />
        <line x1="19.2" y1="64.8" x2="24.8" y2="64.8" stroke="#8C99A6" stroke-width="0.9" />
        <line x1="19.2" y1="67.6" x2="24.8" y2="67.6" stroke="#8C99A6" stroke-width="0.9" />
        <line x1="19.2" y1="70.4" x2="24.8" y2="70.4" stroke="#8C99A6" stroke-width="0.9" />
        <!-- 后窗深色玻璃 -->
        <path d="M16.8,79.5 L27.2,79.5 L26.4,83 C25.2,84.2 23.8,84.8 22,84.8 C20.2,84.8 18.8,84.2 17.6,83 Z"
              fill="url(#tmGlassGrad)" />
        <!-- 车尾红宝石尾灯 -->
        <circle cx="17.4" cy="85.4" r="1.2" fill="#EF4444" />
        <circle cx="26.6" cy="85.4" r="1.2" fill="#EF4444" />
      </g>
    </svg>
  `;
}

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function toDeg(rad) {
  return (rad * 180) / Math.PI;
}

function haversineKm(a, b) {
  // a, b are [lng, lat]
  const R = 6371;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLon / 2);
  const q = s1 * s1 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * s2 * s2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(q)));
}

function calcBearing(a, b) {
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const dLon = toRad(b[0] - a[0]);
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function lerpAngle(current, target, alpha) {
  const diff = ((((target - current) % 360) + 540) % 360) - 180;
  return (current + diff * alpha + 360) % 360;
}

// 沿指定方位角前进 distKm 公里的新经纬度（用于 3D 高海拔地形精确视线居中补偿）
function offsetLngLat(lngLat, bearingDeg, distKm) {
  if (!distKm || Math.abs(distKm) < 0.001) return lngLat;
  const brng = toRad(bearingDeg);
  const lat1 = toRad(lngLat[1]);
  const lon1 = toRad(lngLat[0]);
  const ang = distKm / 6371;
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(ang) + Math.cos(lat1) * Math.sin(ang) * Math.cos(brng));
  const lon2 =
    lon1 +
    Math.atan2(Math.sin(brng) * Math.sin(ang) * Math.cos(lat1), Math.cos(ang) - Math.sin(lat1) * Math.sin(lat2));
  return [toDeg(lon2), toDeg(lat2)];
}

// 生成酒店步行可达范围圈（GeoJSON 多边形，用于 500m / 1km 空间决策评估）
function buildGeoCircle(centerLngLat, radiusKm, steps = 40) {
  const ring = [];
  for (let i = 0; i <= steps; i++) {
    ring.push(offsetLngLat(centerLngLat, (i / steps) * 360, radiusKm));
  }
  return ring;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function shortHotelName(name) {
  if (!name) return '下榻酒店';
  const cleaned = name
    .replace(/^天然温泉\s*莲花之汤\s*/, '')
    .replace(/^汤雾富士之宿\s*/, '')
    .replace(/（.*?）/g, '')
    .replace(/\(.*?\)/g, '')
    .trim();
  return cleaned.length > 14 ? `${cleaned.slice(0, 14)}…` : cleaned;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildLocalArcCoords(fromLngLat, toLngLat, segments = 24, progress = 1) {
  const dist = haversineKm(fromLngLat, toLngLat);
  if (dist < 0.05) return [fromLngLat, toLngLat];
  const midLng = (fromLngLat[0] + toLngLat[0]) / 2;
  const midLat = (fromLngLat[1] + toLngLat[1]) / 2;
  const dx = toLngLat[0] - fromLngLat[0];
  const dy = toLngLat[1] - fromLngLat[1];
  // 轻微优雅弧度，突出从酒店到景点的动态连线感
  const curve = 0.14;
  const ctrlLng = midLng - dy * curve;
  const ctrlLat = midLat + dx * curve;

  const clamped = Math.max(0.04, Math.min(1, progress));
  const count = Math.max(2, Math.round(segments * clamped));
  const pts = [];
  for (let i = 0; i <= count; i++) {
    const t = (i / segments) * (clamped / (count / segments));
    const u = 1 - t;
    pts.push([
      u * u * fromLngLat[0] + 2 * u * t * ctrlLng + t * t * toLngLat[0],
      u * u * fromLngLat[1] + 2 * u * t * ctrlLat + t * t * toLngLat[1],
    ]);
  }
  return pts;
}

function toLngLatPath(latLngPath) {
  return latLngPath.map((p) => [p[1], p[0]]);
}

function getPathMidpointLngLat(latLngPath) {
  if (!latLngPath || !latLngPath.length) return [137.0, 35.4];
  let total = 0;
  const segs = [];
  for (let i = 0; i < latLngPath.length - 1; i++) {
    const a = [latLngPath[i][1], latLngPath[i][0]];
    const b = [latLngPath[i + 1][1], latLngPath[i + 1][0]];
    const d = haversineKm(a, b);
    segs.push({ a, b, d });
    total += d;
  }
  const half = total / 2;
  let acc = 0;
  for (const s of segs) {
    if (acc + s.d >= half) {
      const t = s.d > 0 ? (half - acc) / s.d : 0;
      return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
    }
    acc += s.d;
  }
  const mid = latLngPath[Math.floor(latLngPath.length / 2)];
  return [mid[1], mid[0]];
}

export class JapanMap3D {
  constructor(containerId, callbacks = {}) {
    this.containerId = containerId;
    this.callbacks = callbacks;
    this.map = null;
    this.ready = false;
    this.pendingData = null;

    this.terrainEnabled = true;
    this.buildingsEnabled = true;
    this.walkRingsEnabled = false;
    this.diningEnabled = true;
    this.lightingMode = 'day'; // 'day' | 'sunrise' | 'sunset' | 'twilight'

    this.markers = {
      hubs: [],
      labels: [],
      spots: [],
      stays: [],
      dining: [],
    };

    // 漫游状态
    this.tour = {
      active: false,
      playing: false,
      speed: 1, // 0.5 | 1 | 2 | 4
      samples: [],
      totalKm: 0,
      curKm: 0,
      segmentsMeta: [],
      dwellPoints: [], // 抵达酒店放大 + 按天轮播周边景点剧本点
      triggeredDwells: new Set(),
      showcase: null, // 当前正在执行的驻地景点轮播状态
      rafId: null,
      lastTs: 0,
      smoothBearing: 45,
      smoothZoom: 10.6,
      smoothPitch: 62,
      lastReportedDay: null,
      lastReportedSegId: null,
      marker: null,
      markerEl: null,
    };
  }

  static isSupported() {
    if (typeof window.maplibregl === 'undefined') return false;
    try {
      const canvas = document.createElement('canvas');
      return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
    } catch {
      return false;
    }
  }

  init(initialBounds) {
    if (this.map) return;
    const container = document.getElementById(this.containerId);
    if (!container || !JapanMap3D.isSupported()) return;

    this.map = new window.maplibregl.Map({
      container: this.containerId,
      style: OPENFREEMAP_STYLE,
      center: [137.35, 35.42],
      zoom: 6.4,
      pitch: 48,
      bearing: -10,
      maxPitch: 75,
      antialias: true,
      attributionControl: { compact: true },
    });

    this.map.addControl(
      new window.maplibregl.NavigationControl({ visualizePitch: true, showCompass: true, showZoom: true }),
      'bottom-right'
    );

    this.map.on('style.load', () => {
      this._setup3DEnvironment();
      this._setupRouteLayers();
      this.ready = true;

      if (this.pendingData) {
        this.render(this.pendingData);
      }
      if (initialBounds) {
        this.fitBoundsLatLng(initialBounds, { pitch: 46, bearing: -10, duration: 0 });
      }
    });

    this.map.on('zoomend', () => {
      if (this.pendingData && !this.tour.active) {
        this._renderMarkers(this.pendingData);
      }
    });
  }

  _setup3DEnvironment() {
    const map = this.map;
    if (!map) return;

    // 1. AWS Open Data 免费高精度 3D 地形高程 DEM
    if (!map.getSource('terrain-dem')) {
      map.addSource('terrain-dem', {
        type: 'raster-dem',
        tiles: AWS_TERRARIUM_TILES,
        tileSize: 256,
        encoding: 'terrarium',
        maxzoom: 14,
      });
    }

    if (this.terrainEnabled) {
      map.setTerrain({ source: 'terrain-dem', exaggeration: 1.85 });
    }

    // 2. 山体雕刻立体阴影（增强雪山山脊与飞驒峡谷纵深感）
    if (!map.getSource('hillshade-dem')) {
      map.addSource('hillshade-dem', {
        type: 'raster-dem',
        tiles: AWS_TERRARIUM_TILES,
        tileSize: 256,
        encoding: 'terrarium',
        maxzoom: 13,
      });
    }

    const styleLayers = map.getStyle().layers || [];
    const firstSymbol = styleLayers.find((l) => l.type === 'symbol')?.id;
    const waterLayer = styleLayers.find((l) => l.id === 'water')?.id;

    // 隐藏海面多语冗长水名（如俄文/韩文并列），保持画面纯净高级
    styleLayers
      .filter((l) => l.type === 'symbol' && /water_name|ocean|sea|marine/i.test(l.id))
      .forEach((l) => {
        try {
          map.setLayoutProperty(l.id, 'visibility', 'none');
        } catch {
          // ignore
        }
      });

    if (!map.getLayer('jp-hillshade')) {
      map.addLayer(
        {
          id: 'jp-hillshade',
          type: 'hillshade',
          source: 'hillshade-dem',
          paint: {
            'hillshade-exaggeration': 0.36,
            'hillshade-shadow-color': '#5f7182',
            'hillshade-highlight-color': '#fffdf8',
            'hillshade-accent-color': '#8ea2b2',
            'hillshade-illumination-direction': 315,
          },
        },
        waterLayer || firstSymbol
      );
    }

    // 3. 冬日晴空大气远景透视
    if (typeof map.setSky === 'function') {
      try {
        map.setSky({
          'sky-color': '#c7dff2',
          'sky-horizon-blend': 0.55,
          'horizon-color': '#f5f0e6',
          'horizon-fog-blend': 0.65,
          'fog-color': '#ede8de',
          'fog-ground-blend': 0.5,
        });
      } catch {
        // 忽略旧浏览器兼容差异
      }
    }

    // 4. 润色 3D 城区建筑图层（OpenFreeMap liberty 自带 building-3d）
    const b3d = styleLayers.find((l) => l.type === 'fill-extrusion' || l.id === 'building-3d');
    if (b3d) {
      try {
        map.setPaintProperty(b3d.id, 'fill-extrusion-color', [
          'interpolate',
          ['linear'],
          ['coalesce', ['get', 'render_height'], 12],
          0, '#ebe5da',
          25, '#dfd9cd',
          70, '#cad5de',
          160, '#a9bccb',
        ]);
        map.setPaintProperty(b3d.id, 'fill-extrusion-opacity', 0.88);
        map.setLayoutProperty(b3d.id, 'visibility', this.buildingsEnabled ? 'visible' : 'none');
      } catch {
        // 保持默认样式
      }
    } else if (map.getSource('openmaptiles') && !map.getLayer('jp-buildings-3d')) {
      map.addLayer(
        {
          id: 'jp-buildings-3d',
          type: 'fill-extrusion',
          source: 'openmaptiles',
          'source-layer': 'building',
          minzoom: 12.5,
          layout: { visibility: this.buildingsEnabled ? 'visible' : 'none' },
          paint: {
            'fill-extrusion-color': [
              'interpolate',
              ['linear'],
              ['coalesce', ['get', 'render_height'], 10],
              0, '#ebe5da',
              30, '#dcd6c9',
              90, '#c2d0dc',
            ],
            'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 10],
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
            'fill-extrusion-opacity': 0.86,
          },
        },
        firstSymbol
      );
    }
  }

  _setupRouteLayers() {
    const map = this.map;
    if (!map) return;

    const emptyFc = { type: 'FeatureCollection', features: [] };

    if (!map.getSource('trip-routes')) {
      map.addSource('trip-routes', { type: 'geojson', data: emptyFc });
    }
    if (!map.getSource('tour-trail')) {
      map.addSource('tour-trail', { type: 'geojson', data: emptyFc });
    }
    if (!map.getSource('tour-local-link')) {
      map.addSource('tour-local-link', { type: 'geojson', data: emptyFc });
    }
    if (!map.getSource('stay-walk-rings')) {
      map.addSource('stay-walk-rings', { type: 'geojson', data: emptyFc });
    }

    // 底层柔和白边，让彩色路线在立体地形上清晰锐利
    if (!map.getLayer('trip-routes-casing')) {
      map.addLayer({
        id: 'trip-routes-casing',
        type: 'line',
        source: 'trip-routes',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#ffffff',
          'line-width': ['+', ['get', 'weight'], 3],
          'line-opacity': ['get', 'casingOpacity'],
        },
      });
    }

    // 实线交通（新干线 / 观景列车）
    if (!map.getLayer('trip-routes-solid')) {
      map.addLayer({
        id: 'trip-routes-solid',
        type: 'line',
        source: 'trip-routes',
        filter: ['==', ['get', 'dashed'], false],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['get', 'weight'],
          'line-opacity': ['get', 'opacity'],
        },
      });
    }

    // 虚线交通（雪国巴士 / 机场快线 / 航班）
    if (!map.getLayer('trip-routes-dashed')) {
      map.addLayer({
        id: 'trip-routes-dashed',
        type: 'line',
        source: 'trip-routes',
        filter: ['==', ['get', 'dashed'], true],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['get', 'weight'],
          'line-opacity': ['get', 'opacity'],
          'line-dasharray': [2.2, 1.8],
        },
      });
    }

    // 漫游动态发光尾迹（外光晕 + 亮核心）
    if (!map.getLayer('tour-trail-glow')) {
      map.addLayer({
        id: 'tour-trail-glow',
        type: 'line',
        source: 'tour-trail',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#e04832',
          'line-width': 12,
          'line-blur': 6,
          'line-opacity': 0.36,
        },
      });
    }

    if (!map.getLayer('tour-trail-core')) {
      map.addLayer({
        id: 'tour-trail-core',
        type: 'line',
        source: 'tour-trail',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#c6422f',
          'line-width': 4.8,
          'line-opacity': 0.96,
        },
      });
    }

    // 酒店 ↔ 周边游玩景点的动态金色连线（按天逐个生长延展）
    if (!map.getLayer('tour-local-link-glow')) {
      map.addLayer({
        id: 'tour-local-link-glow',
        type: 'line',
        source: 'tour-local-link',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#e8a23e',
          'line-width': 10,
          'line-blur': 5,
          'line-opacity': 0.34,
        },
      });
    }

    if (!map.getLayer('tour-local-link-dash')) {
      map.addLayer({
        id: 'tour-local-link-dash',
        type: 'line',
        source: 'tour-local-link',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#c87d32',
          'line-width': 3.4,
          'line-opacity': 0.95,
          'line-dasharray': [2.2, 1.5],
        },
      });
    }

    // 酒店步行可达圈（500m ≈ 6分钟 / 1km ≈ 12分钟）
    if (!map.getLayer('stay-walk-rings-fill')) {
      map.addLayer({
        id: 'stay-walk-rings-fill',
        type: 'fill',
        source: 'stay-walk-rings',
        paint: {
          'fill-color': ['match', ['get', 'radiusM'], 500, '#c87d32', '#2b5b6c'],
          'fill-opacity': ['match', ['get', 'radiusM'], 500, 0.14, 0.06],
        },
      });
    }
    if (!map.getLayer('stay-walk-rings-line')) {
      map.addLayer({
        id: 'stay-walk-rings-line',
        type: 'line',
        source: 'stay-walk-rings',
        paint: {
          'line-color': ['match', ['get', 'radiusM'], 500, '#c87d32', '#2b5b6c'],
          'line-width': ['match', ['get', 'radiusM'], 500, 1.8, 1.4],
          'line-opacity': 0.72,
          'line-dasharray': [3, 2],
        },
      });
    }

    // 真·3D WebGL 双节日式电车模型图层（漫游时自动显身并贴合 3D 地形实时转向）
    if (!map.getLayer('tour-train-3d-model')) {
      this.train3dLayer = createTrain3DLayer('tour-train-3d-model');
      map.addLayer(this.train3dLayer);
    }

    // 路线点击与鼠标手型
    ['trip-routes-solid', 'trip-routes-dashed'].forEach((layerId) => {
      map.on('click', layerId, (e) => {
        const segId = e.features?.[0]?.properties?.id;
        if (segId && this.callbacks.onSelectTransit) {
          this.callbacks.onSelectTransit(segId);
        }
      });
      map.on('mouseenter', layerId, () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', layerId, () => {
        map.getCanvas().style.cursor = '';
      });
    });
  }

  setTerrainEnabled(enabled) {
    this.terrainEnabled = enabled;
    if (!this.map || !this.ready) return;
    if (enabled) {
      this.map.setTerrain({ source: 'terrain-dem', exaggeration: 1.85 });
      if (this.map.getLayer('jp-hillshade')) {
        this.map.setLayoutProperty('jp-hillshade', 'visibility', 'visible');
      }
    } else {
      this.map.setTerrain(null);
      if (this.map.getLayer('jp-hillshade')) {
        this.map.setLayoutProperty('jp-hillshade', 'visibility', 'none');
      }
    }
  }

  setBuildingsEnabled(enabled) {
    this.buildingsEnabled = enabled;
    if (!this.map || !this.ready) return;
    const layers = this.map.getStyle().layers || [];
    layers
      .filter((l) => l.type === 'fill-extrusion' || l.id === 'building-3d' || l.id === 'jp-buildings-3d')
      .forEach((l) => {
        this.map.setLayoutProperty(l.id, 'visibility', enabled ? 'visible' : 'none');
      });
  }

  setWalkRingsEnabled(enabled) {
    this.walkRingsEnabled = Boolean(enabled);
    if (this.pendingData) this._renderWalkRings(this.pendingData);
  }

  setDiningEnabled(enabled) {
    this.diningEnabled = Boolean(enabled);
    if (this.pendingData) this._renderMarkers(this.pendingData);
  }

  // 自然光照模拟：动态调节天空色温、雾效与 3D 山体阴影日照方位角
  setLightingMode(mode = 'day') {
    this.lightingMode = mode;
    if (!this.map || !this.ready) return;
    const presets = {
      day: {
        sky: { 'sky-color': '#c7dff2', 'horizon-color': '#f5f0e6', 'fog-color': '#ede8de' },
        dir: 315,
        shadow: '#5f7182',
        highlight: '#fffdf8',
        exag: 0.36,
      },
      sunrise: {
        sky: { 'sky-color': '#e8b49a', 'horizon-color': '#fde1b8', 'fog-color': '#f7e5d2' },
        dir: 95, // 清晨太阳自东方斜射，模拟金色赤富士晨光
        shadow: '#5b5870',
        highlight: '#ffe8c6',
        exag: 0.52,
      },
      sunset: {
        sky: { 'sky-color': '#8f9ec2', 'horizon-color': '#f4a874', 'fog-color': '#edd2bc' },
        dir: 270, // 黄昏太阳自西方斜照
        shadow: '#4a4e68',
        highlight: '#ffd5a8',
        exag: 0.54,
      },
      twilight: {
        sky: { 'sky-color': '#2c3d59', 'horizon-color': '#647999', 'fog-color': '#52627a' },
        dir: 240,
        shadow: '#273447',
        highlight: '#b4c6df',
        exag: 0.45,
      },
    };
    const p = presets[mode] || presets.day;
    try {
      if (typeof this.map.setSky === 'function') {
        this.map.setSky({
          'sky-color': p.sky['sky-color'],
          'sky-horizon-blend': 0.58,
          'horizon-color': p.sky['horizon-color'],
          'horizon-fog-blend': 0.65,
          'fog-color': p.sky['fog-color'],
          'fog-ground-blend': 0.5,
        });
      }
      if (this.map.getLayer('jp-hillshade')) {
        this.map.setPaintProperty('jp-hillshade', 'hillshade-illumination-direction', p.dir);
        this.map.setPaintProperty('jp-hillshade', 'hillshade-shadow-color', p.shadow);
        this.map.setPaintProperty('jp-hillshade', 'hillshade-highlight-color', p.highlight);
        this.map.setPaintProperty('jp-hillshade', 'hillshade-exaggeration', p.exag);
      }
    } catch {
      // 忽略旧环境兼容差异
    }
  }

  _renderWalkRings(data) {
    const src = this.map?.getSource('stay-walk-rings');
    if (!src) return;
    if (!this.walkRingsEnabled || !data?.currentRoute?.stays?.length) {
      src.setData({ type: 'FeatureCollection', features: [] });
      return;
    }
    const features = [];
    data.currentRoute.stays.forEach((st) => {
      if (!st.coords) return;
      const center = [st.coords[1], st.coords[0]];
      [1.0, 0.5].forEach((radiusKm) => {
        features.push({
          type: 'Feature',
          properties: { stayId: st.id, radiusM: Math.round(radiusKm * 1000) },
          geometry: { type: 'Polygon', coordinates: [buildGeoCircle(center, radiusKm, 40)] },
        });
      });
    });
    src.setData({ type: 'FeatureCollection', features });
  }

  resize() {
    if (this.map) this.map.resize();
  }

  _clearMarkerGroup(group) {
    this.markers[group].forEach((m) => m.remove());
    this.markers[group] = [];
  }

  _isDetailed(data) {
    const z = this.map ? this.map.getZoom() : 6.4;
    return data.selectedDay !== 'all' || z >= 9.3;
  }

  render(data) {
    this.pendingData = data;
    if (!this.map || !this.ready) return;

    const { currentRoute, selectedDay, selectedEntity, transportModes, getSegPath } = data;

    // 1. 更新 GeoJSON 路线
    const features = currentRoute.transit.map((seg) => {
      const modeInfo = transportModes[seg.mode] || transportModes.rail;
      const isSelected = selectedEntity?.type === 'transit' && selectedEntity.id === seg.id;
      const isDayMatch = selectedDay === 'all' || selectedDay === seg.day;
      const coords = toLngLatPath(getSegPath(seg));
      return {
        type: 'Feature',
        properties: {
          id: seg.id,
          color: isSelected ? '#C6422F' : modeInfo.color,
          weight: isSelected ? modeInfo.weight + 1.5 : Math.max(3, modeInfo.weight - 0.3),
          opacity: isDayMatch ? 0.92 : 0.22,
          casingOpacity: isDayMatch ? 0.88 : 0.16,
          dashed: Boolean(modeInfo.dashArray),
        },
        geometry: {
          type: 'LineString',
          coordinates: coords,
        },
      };
    });

    const routeSrc = this.map.getSource('trip-routes');
    if (routeSrc) {
      routeSrc.setData({ type: 'FeatureCollection', features });
    }

    // 2. 更新酒店步行可达圈 & HTML Markers
    this._renderWalkRings(data);
    this._renderMarkers(data);
  }

  _renderMarkers(data) {
    if (!this.map || !this.ready) return;
    this._clearMarkerGroup('hubs');
    this._clearMarkerGroup('labels');
    this._clearMarkerGroup('spots');
    this._clearMarkerGroup('stays');
    this._clearMarkerGroup('dining');

    const { currentRoute, allSpots, selectedDay, selectedEntity, showLabels, showStays, getSegPath, getLabelCoord } = data;
    const detailed = this._isDetailed(data);

    // 1. 距离与耗时标牌（非漫游时展示）
    if (showLabels && !this.tour.active) {
      const overviewLabelIds = currentRoute.overviewLabelIds;
      currentRoute.transit.forEach((seg) => {
        const isSelected = selectedEntity?.type === 'transit' && selectedEntity.id === seg.id;
        const isDayMatch = selectedDay === 'all' || selectedDay === seg.day;
        const allowLabel = detailed
          ? (isDayMatch || isSelected) && !seg.isFlight
          : overviewLabelIds.has(seg.id) || isSelected;

        if (!allowLabel) return;
        const latLng = getLabelCoord ? getLabelCoord(seg, detailed) : null;
        const lngLat = latLng ? [latLng[1], latLng[0]] : getPathMidpointLngLat(getSegPath(seg));

        const el = document.createElement('button');
        el.type = 'button';
        el.className = `ml-metric-pill ${isSelected ? 'is-active' : ''}`;
        el.innerHTML = `<span>${seg.distanceKm}km · ${seg.duration}</span>`;
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSelectTransit?.(seg.id);
        });

        const marker = new window.maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(lngLat).addTo(this.map);
        this.markers.labels.push(marker);
      });
    }

    // 2. 城市枢纽锚点（全景视角） vs 精细景点与温泉点（放大/单日视角）
    if (!detailed) {
      currentRoute.hubs.forEach((hub) => {
        const el = document.createElement('div');
        el.className = 'ml-hub-wrap';
        el.innerHTML = `
          <button type="button" class="city-anchor" style="--hub-color:${hub.color}" aria-label="${hub.name}，${hub.badge}">
            <span class="anchor-dot"></span>
            <span class="anchor-label pos-${hub.pos}">
              <span class="anchor-day">${hub.badge}</span>
              <span class="anchor-name">${hub.name}</span>
            </span>
          </button>
        `;
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSelectDay?.(hub.day);
        });
        const marker = new window.maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat([hub.coords[1], hub.coords[0]])
          .addTo(this.map);
        this.markers.hubs.push(marker);
      });
    } else {
      if (showStays) {
        currentRoute.stays.forEach((stay) => {
          const isSelected = selectedEntity?.type === 'stay' && selectedEntity.id === stay.id;
          const isOnsen =
            stay.id.includes('gero') ||
            stay.id.includes('takayama') ||
            stay.id.includes('fuji') ||
            stay.id.includes('hakone') ||
            stay.id.includes('matsumoto');
          const el = document.createElement('button');
          el.type = 'button';
          el.className = `custom-stay-pin ${isSelected ? 'is-active' : ''}`;
          el.title = stay.name;
          el.textContent = isOnsen ? '♨️' : '🏨';
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            this.callbacks.onSelectStay?.(stay.id);
          });
          const marker = new window.maplibregl.Marker({ element: el, anchor: 'center' })
            .setLngLat([stay.coords[1], stay.coords[0]])
            .addTo(this.map);
          this.markers.stays.push(marker);
        });
      }

      const visibleSpots = selectedDay === 'all' ? allSpots : allSpots.filter((s) => s.day === selectedDay);
      visibleSpots.forEach((spot) => {
        const isSelected = selectedEntity?.type === 'spot' && selectedEntity.id === spot.id;
        const shortName = spot.name.split(' · ')[0].split(' & ')[0];
        const el = document.createElement('button');
        el.type = 'button';
        el.className = `ml-spot-pin ${isSelected ? 'is-active' : ''}`;
        el.style.setProperty('--pin-color', spot.dayColor);
        el.innerHTML = `<span class="pin-day-dot">D${spot.day}</span><span class="pin-label">${shortName}</span>`;
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.callbacks.onSelectSpot?.(spot.id);
        });
        const marker = new window.maplibregl.Marker({ element: el, anchor: 'left' })
          .setLngLat([spot.coords[1], spot.coords[0]])
          .addTo(this.map);
        this.markers.spots.push(marker);
      });

      // 周边美食餐厅点标（仅放大或选中某天时按需展示，不杂乱）
      if (this.diningEnabled && Array.isArray(currentRoute.dining) && !this.tour.active) {
        const visibleDining =
          selectedDay === 'all' ? currentRoute.dining : currentRoute.dining.filter((d) => d.day === selectedDay);
        visibleDining.forEach((dn) => {
          if (!dn.coords) return;
          const shortTitle = (dn.name.split(' · ')[1] || dn.name).split(' / ')[0].slice(0, 12);
          const el = document.createElement('button');
          el.type = 'button';
          el.className = 'ml-dining-pin';
          el.innerHTML = `<span class="dine-ico">🍽</span><span class="dine-label">${escapeHtml(shortTitle)}</span>`;
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            this.callbacks.onSelectDining?.(dn.id);
          });
          const marker = new window.maplibregl.Marker({ element: el, anchor: 'left' })
            .setLngLat([dn.coords[1], dn.coords[0]])
            .addTo(this.map);
          this.markers.dining.push(marker);
        });
      }
    }
  }

  fitBoundsLatLng(boundsLatLng, { pitch = 46, bearing = -8, padding = 68, maxZoom = 12.8, duration = 950 } = {}) {
    if (!this.map || !this.ready) return;
    const c = this.map.getContainer();
    if (!c || c.clientWidth < 10 || c.clientHeight < 10) return;
    // boundsLatLng: [[southLat, westLng], [northLat, eastLng]]
    const sw = [boundsLatLng[0][1], boundsLatLng[0][0]];
    const ne = [boundsLatLng[1][1], boundsLatLng[1][0]];
    this.map.fitBounds([sw, ne], { padding, maxZoom, pitch, bearing, duration });
  }

  fitPointsLatLng(latLngList, { pitch = 56, bearing = -10, padding = 88, maxZoom = 13.5, duration = 950 } = {}) {
    if (!this.map || !this.ready || !latLngList.length) return;
    const c = this.map.getContainer();
    if (!c || c.clientWidth < 10 || c.clientHeight < 10) return;
    if (latLngList.length === 1) {
      this.flyToLatLng(latLngList[0], { zoom: 13.6, pitch: 58, bearing, duration });
      return;
    }
    const bounds = new window.maplibregl.LngLatBounds();
    latLngList.forEach((p) => bounds.extend([p[1], p[0]]));
    this.map.fitBounds(bounds, { padding, maxZoom, pitch, bearing, duration });
  }

  flyToLatLng(latLng, { zoom = 14.2, pitch = 60, bearing = -15, duration = 1000 } = {}) {
    if (!this.map || !this.ready) return;
    // 如果目标接近富士山河口湖，自动把镜头朝向 3,776m 立体富士山雪顶！
    const targetLngLat = [latLng[1], latLng[0]];
    let finalBearing = bearing;
    if (haversineKm(targetLngLat, MT_FUJI_COORDS) < 28 && haversineKm(targetLngLat, MT_FUJI_COORDS) > 2) {
      finalBearing = calcBearing(targetLngLat, MT_FUJI_COORDS);
    }
    this.map.flyTo({
      center: targetLngLat,
      zoom,
      pitch,
      bearing: finalBearing,
      duration,
      essential: true,
    });
  }

  // 一键直飞 3D 立体富士山低空观景视角
  flyToFuji3D() {
    if (!this.map || !this.ready) return;
    this.map.flyTo({
      center: [138.755, 35.485],
      zoom: 11.4,
      pitch: 70,
      bearing: 192, // 正对富士山雪顶！
      duration: 1400,
      essential: true,
    });
  }

  // ==========================================================================
  // 电影级「真实沿线 3D 飞行 + 抵店放大 + 按天轮播周边景点」漫游引擎
  // ==========================================================================
  _buildTourTrack(data) {
    const { currentRoute, getSegPath, transportModes } = data;
    const landSegs = currentRoute.transit.filter((s) => !s.isFlight);
    const stayById = new Map((currentRoute.stays || []).map((st) => [st.id, st]));
    const daysByNum = new Map((currentRoute.days || []).map((d) => [d.day, d]));
    const maxDay = (currentRoute.days || []).reduce((m, d) => Math.max(m, d.day), 1);

    const samples = [];
    const segmentsMeta = [];
    const dwellPoints = [];
    let cumKm = 0;

    const isTransitOnlySpot = (sp, anchorLngLat) => {
      if (!sp?.coords) return true;
      const spLngLat = [sp.coords[1], sp.coords[0]];
      const dist = haversineKm(anchorLngLat, spLngLat);
      if (dist > 25 && /交通|铁道|列车/.test(sp.category || '')) return true;
      return false;
    };

    const makeSpotStep = (sp, dObj, i, total, anchorLngLat, stay) => {
      const spCoord = [sp.coords[1], sp.coords[0]];
      return {
        kind: 'spot',
        day: dObj.day,
        dayCity: dObj.city,
        dayHeadline: dObj.headline,
        daySpotIdx: i + 1,
        daySpotTotal: total,
        spot: sp,
        coord: spCoord,
        anchorCoord: anchorLngLat,
        stay,
        distFromHotelKm: haversineKm(anchorLngLat, spCoord),
        sec: 3.7,
      };
    };

    const appendLeg = ({ rawCoords, seg, segIdx, modeInfo, fromName, toName, durationMins, durationLabel }) => {
      const startKm = cumKm;
      const stepKm = 1.2;

      let segActualKm = 0;
      for (let i = 0; i < rawCoords.length - 1; i++) {
        segActualKm += haversineKm(rawCoords[i], rawCoords[i + 1]);
      }
      segActualKm = Math.max(1, segActualKm);

      const segPlaySec = Math.max(7.2, Math.min(20, 4.0 + (durationMins / 60) * 4.5));
      const baseKmPerSec = segActualKm / segPlaySec;
      const realKmh = Math.round((seg.distanceKm || segActualKm) / (durationMins / 60));

      for (let i = 0; i < rawCoords.length - 1; i++) {
        const a = rawCoords[i];
        const b = rawCoords[i + 1];
        const d = haversineKm(a, b);
        if (d < 0.01) continue;
        const steps = Math.max(1, Math.ceil(d / stepKm));
        for (let k = 0; k < steps; k++) {
          const t = k / steps;
          const pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
          const localKm = cumKm + d * t - startKm;
          samples.push({
            coord: pt,
            km: cumKm + d * t,
            segProgress: Math.min(1, localKm / segActualKm),
            baseKmPerSec,
            durationLabel,
            realKmh,
            day: seg.day,
            segId: seg.id,
            segIdx,
            mode: seg.mode,
            icon: modeInfo.icon,
            fromName,
            toName,
            lineName: seg.lineName,
          });
        }
        cumKm += d;
      }

      const lastPt = rawCoords[rawCoords.length - 1];
      samples.push({
        coord: lastPt,
        km: cumKm,
        segProgress: 1,
        baseKmPerSec,
        durationLabel,
        realKmh,
        day: seg.day,
        segId: seg.id,
        segIdx,
        mode: seg.mode,
        icon: modeInfo.icon,
        fromName,
        toName,
        lineName: seg.lineName,
      });

      return { startKm, endKm: cumKm, endPt: lastPt };
    };

    landSegs.forEach((seg, segIdx) => {
      const modeInfo = transportModes[seg.mode] || transportModes.rail;
      const raw = toLngLatPath(getSegPath(seg));
      if (raw.length < 2) return;

      const nextSeg = landSegs[segIdx + 1];
      const nextRaw = nextSeg ? toLngLatPath(getSegPath(nextSeg)) : null;
      const startPt = raw[0];
      const endPt = raw[raw.length - 1];

      // 检测是否为当天往返行程（如高山↔白川乡、京都↔宇治、高山↔新穗高）
      const isRoundTrip =
        /往返|返回/.test(`${seg.toName} ${seg.lineName}`) ||
        (nextRaw && haversineKm(endPt, nextRaw[0]) > 8 && haversineKm(startPt, nextRaw[0]) < 15);

      const cleanTo = seg.toName.replace(/（往返）/g, '').replace(/\(往返\)/g, '').trim();
      const baseMins = seg.durationMins || Math.max(45, Math.round((seg.distanceKm / 80) * 60));

      const outLeg = appendLeg({
        rawCoords: raw,
        seg,
        segIdx,
        modeInfo,
        fromName: seg.fromName,
        toName: isRoundTrip ? `${cleanTo}（去程）` : seg.toName,
        durationMins: baseMins,
        durationLabel: seg.duration,
      });

      let finalEndKm = outLeg.endKm;

      if (isRoundTrip) {
        // 1) 在往返折返点（如白川乡合掌村、新穗高缆车）放大并逐个弹出周边景点实景卡片！
        const tripDayObj = daysByNum.get(seg.day);
        const daySpots = (tripDayObj?.spots || []).filter((sp) => sp.coords);
        const excursionSpots = daySpots.filter((sp) => {
          const c = [sp.coords[1], sp.coords[0]];
          return haversineKm(c, endPt) <= haversineKm(c, startPt) + 5;
        });
        const homeReturnSpots = daySpots.filter((sp) => !excursionSpots.includes(sp) && !isTransitOnlySpot(sp, startPt));

        const turnSteps = [];
        excursionSpots.forEach((sp, i) => {
          turnSteps.push(makeSpotStep(sp, tripDayObj, i, excursionSpots.length, endPt, null));
        });
        if (!turnSteps.length) {
          turnSteps.push({
            kind: 'depart',
            day: seg.day,
            coord: endPt,
            sec: 2.2,
            label: `抵达 ${cleanTo} · 驻留观景中`,
          });
        }
        dwellPoints.push({
          id: `turn-${seg.id}`,
          km: outLeg.endKm,
          day: seg.day,
          stay: null,
          anchorCoord: endPt,
          steps: turnSteps,
          label: `抵达 ${cleanTo} · 驻留观景中`,
        });

        // 2) 自动拼接原路返程轨迹，彻底消灭“跳回出发地”的断层！
        const revRaw = raw.slice().reverse();
        const backLeg = appendLeg({
          rawCoords: revRaw,
          seg,
          segIdx,
          modeInfo,
          fromName: cleanTo,
          toName: `${seg.fromName}（返程）`,
          durationMins: baseMins,
          durationLabel: seg.duration,
        });
        finalEndKm = backLeg.endKm;

        // 3) 返程回到酒店后：若当天有夜间返城景点，或次日还有同城游玩日，继续放大轮播；否则在酒店休整跨天
        const homeStay = stayById.get(tripDayObj?.stayId) || null;
        const homeAnchor = homeStay?.coords ? [homeStay.coords[1], homeStay.coords[0]] : startPt;
        const backSteps = [];

        if (homeReturnSpots.length) {
          if (homeStay) {
            backSteps.push({
              kind: 'hotel',
              day: seg.day,
              stay: homeStay,
              coord: homeAnchor,
              sec: 1.6,
              badge: `Day ${seg.day} · 返回下榻`,
              title: homeStay.name,
              sub: `返回 ${homeStay.city.split(' · ')[0]} 休整美食`,
            });
          }
          homeReturnSpots.forEach((sp, i) => {
            backSteps.push(makeSpotStep(sp, tripDayObj, i, homeReturnSpots.length, homeAnchor, homeStay));
          });
        }

        // 若返程后还有后续同城未出发的游玩日
        const toDay = nextSeg ? nextSeg.day - 1 : maxDay;
        for (let d = seg.day + 1; d <= toDay; d++) {
          const dObj = daysByNum.get(d);
          if (!dObj) continue;
          const valid = (dObj.spots || []).filter((sp) => !isTransitOnlySpot(sp, homeAnchor));
          valid.forEach((sp, i) => {
            backSteps.push(makeSpotStep(sp, dObj, i, valid.length, homeAnchor, homeStay));
          });
        }

        if (nextSeg && nextSeg.day > seg.day) {
          backSteps.push({
            kind: 'depart',
            day: toDay,
            nextDay: nextSeg.day,
            stay: homeStay,
            coord: homeAnchor,
            sec: backSteps.length ? 1.5 : 2.5,
            label: homeStay
              ? `返回 ${homeStay.name.split(' ')[0]} 休整 · 即将开启 Day ${nextSeg.day}`
              : `Day ${toDay} 游览完毕 · 即将开启 Day ${nextSeg.day}`,
          });
        }

        if (backSteps.length) {
          dwellPoints.push({
            id: `day-pause-${seg.id}`,
            km: finalEndKm,
            day: seg.day,
            nextDay: nextSeg?.day || null,
            stay: homeStay,
            anchorCoord: homeAnchor,
            steps: backSteps,
            label: backSteps[backSteps.length - 1].label || `Day ${seg.day} 休整`,
          });
        }
      } else {
        // 单程城际交通：如果是同一天中转（nextSeg.day === seg.day），不停留直接继续下一段
        const isMiddayTransfer = Boolean(nextSeg && nextSeg.day === seg.day);
        if (!isMiddayTransfer) {
          const fromDay = seg.day;
          const toDay = nextSeg ? nextSeg.day - 1 : maxDay;
          const arriveDayObj = daysByNum.get(fromDay);
          const stay = stayById.get(arriveDayObj?.stayId) || null;
          const anchorCoord = stay?.coords ? [stay.coords[1], stay.coords[0]] : endPt;

          const staySteps = [];

          // 第一步：抵达酒店停下，放大城区地图并展示下榻酒店胶囊
          if (stay) {
            staySteps.push({
              kind: 'hotel',
              day: fromDay,
              stay,
              coord: anchorCoord,
              sec: 2.0,
              badge: `Day ${fromDay} · 抵达下榻`,
              title: stay.name,
              sub: `${stay.city} · 准备探索周边景点`,
            });
          }

          // 第二步：按天轮流逐个播放从当天到下一次跨城出发前的所有周边景点！
          let hasAnySpot = false;
          for (let d = fromDay; d <= toDay; d++) {
            const dObj = daysByNum.get(d);
            if (!dObj) continue;
            const validSpots = (dObj.spots || []).filter((sp) => !isTransitOnlySpot(sp, anchorCoord));
            validSpots.forEach((sp, i) => {
              hasAnySpot = true;
              staySteps.push(makeSpotStep(sp, dObj, i, validSpots.length, anchorCoord, stay));
            });
          }

          // 第三步：本城游览结束，跨天启程缓冲（准备飞往下一座城市）
          if (nextSeg && nextSeg.day > fromDay) {
            const cityLabel = (stay?.city || arriveDayObj?.city || '').split(' · ')[0].split(' → ').pop();
            staySteps.push({
              kind: 'depart',
              day: toDay,
              nextDay: nextSeg.day,
              stay,
              coord: anchorCoord,
              sec: hasAnySpot ? 1.5 : 2.4,
              label: hasAnySpot
                ? `${cityLabel || `Day ${toDay}`} 周边游览完毕 · 启程开启 Day ${nextSeg.day}`
                : `Day ${fromDay} 抵达休整 · 即将开启 Day ${nextSeg.day}`,
            });
          }

          if (staySteps.length) {
            dwellPoints.push({
              id: `stay-${seg.id}`,
              km: finalEndKm,
              day: fromDay,
              nextDay: nextSeg?.day || null,
              stay,
              anchorCoord,
              steps: staySteps,
              label: `Day ${fromDay} 抵达休整`,
            });
          }
        }
      }

      segmentsMeta.push({
        segIdx,
        segId: seg.id,
        day: seg.day,
        fromName: seg.fromName,
        toName: seg.toName,
        startKm: outLeg.startKm,
        endKm: finalEndKm,
      });
    });

    return { samples, totalKm: Math.max(1, cumKm), segmentsMeta, dwellPoints };
  }

  _sampleAtKm(km) {
    const list = this.tour.samples;
    if (!list.length) return null;
    if (km <= 0) return { sample: list[0], index: 0 };
    if (km >= this.tour.totalKm) return { sample: list[list.length - 1], index: list.length - 1 };

    let lo = 0;
    let hi = list.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (list[mid].km < km) lo = mid + 1;
      else hi = mid;
    }
    const idx = Math.max(1, lo);
    const prev = list[idx - 1];
    const curr = list[idx];
    const span = Math.max(0.0001, curr.km - prev.km);
    const t = Math.max(0, Math.min(1, (km - prev.km) / span));
    return {
      index: idx,
      sample: {
        ...curr,
        km,
        coord: [
          prev.coord[0] + (curr.coord[0] - prev.coord[0]) * t,
          prev.coord[1] + (curr.coord[1] - prev.coord[1]) * t,
        ],
      },
    };
  }

  startTour(data, onProgress) {
    if (!this.map || !this.ready) return false;
    this.stopTour();

    const { samples, totalKm, segmentsMeta, dwellPoints } = this._buildTourTrack(data);
    if (!samples.length) return false;

    this.tour.active = true;
    this.tour.playing = true;
    this.tour.samples = samples;
    this.tour.totalKm = totalKm;
    this.tour.segmentsMeta = segmentsMeta;
    this.tour.dwellPoints = dwellPoints;
    this.tour.triggeredDwells = new Set();
    this.tour.showcase = null;
    this.tour.curKm = 0;
    this.tour.lastTs = performance.now();
    this.tour.lastReportedDay = null;
    this.tour.lastReportedSegId = null;
    this.tour.onProgress = onProgress;

    const first = samples[0];
    const lookAhead = this._sampleAtKm(Math.min(totalKm, 12))?.sample || first;
    const initBearing = calcBearing(first.coord, lookAhead.coord);
    this.tour.smoothBearing = initBearing;
    this.tour.vehicleBearing = initBearing;
    this.tour.vehicleMode = first.mode || 'rail';
    this.tour.smoothZoom = 10.8;
    this.tour.smoothPitch = 63;

    // 启用真·3D WebGL 立体电车模型图层（并在地底叠加极轻柔的定位脉冲圆环）
    if (this.train3dLayer) {
      this.train3dLayer.setPose({
        lngLat: first.coord,
        bearingDeg: initBearing,
        mode: first.mode || 'rail',
        visible: true,
      });
    }
    const el = document.createElement('div');
    el.className = 'tour-vehicle-marker is-3d-pulse-only';
    el.innerHTML = '<span class="vehicle-pulse"></span>';
    this.tour.markerEl = el;
    this.tour.marker = new window.maplibregl.Marker({
      element: el,
      anchor: 'center',
      pitchAlignment: 'map',
      rotationAlignment: 'map',
    })
      .setLngLat(first.coord)
      .addTo(this.map);

    // 漫游期间隐藏冗余静态标牌与圆点，让 3D 地形、城区建筑与逐个弹出的景点实景卡成为视觉主角
    this._clearMarkerGroup('labels');
    this._clearMarkerGroup('spots');
    this._clearMarkerGroup('stays');
    this._clearMarkerGroup('dining');

    this.map.jumpTo({
      center: first.coord,
      zoom: this.tour.smoothZoom,
      pitch: this.tour.smoothPitch,
      bearing: this.tour.smoothBearing,
    });

    this._emitTourFrame(first, 0);
    this._tickTour(performance.now());
    return true;
  }

  // ==========================================================================
  // 驻地景点按天轮播动效引擎（抵达酒店放大 → 金色虚线生长 → 单张实景卡弹簧弹出 → 3D 环拍）
  // ==========================================================================
  _startShowcase(dwellPoint) {
    this._clearShowcaseVisuals();

    // 彻底隐藏行进中的 3D 电车模型与脉冲光环
    if (this.train3dLayer) this.train3dLayer.setVisible(false);
    if (this.tour.markerEl) {
      this.tour.markerEl.classList.add('is-hidden');
    }

    const sc = {
      dwellPoint,
      steps: dwellPoint.steps || [],
      stepIdx: -1,
      stepElapsed: 0,
      stepDuration: 1,
      currentDay: null,
      hotelMarker: null,
      spotCardMarker: null,
      spotCardEl: null,
      progressBarEl: null,
      rippleMarker: null,
      visitedMarkers: [],
      completedArcs: [],
      activeArcFrom: null,
      activeArcTo: null,
      cardShown: false,
      camStart: null,
      camTarget: null,
    };

    // 如果本驻地有下榻酒店，放置精致的酒店脉冲锚点胶囊（外层 wrap 交由 MapLibre 定位，动画放在内层防止覆盖 transform！）
    if (dwellPoint.stay && this.map) {
      const stay = dwellPoint.stay;
      const hWrap = document.createElement('div');
      hWrap.className = 'ml-tour-marker-wrap';
      hWrap.innerHTML = `
        <div class="ml-tour-hotel-pin">
          <span class="hotel-pin-badge">
            <span class="hotel-pin-ico">🏨</span>
            <span class="hotel-pin-text">
              <strong>${escapeHtml(shortHotelName(stay.name))}</strong>
              <em>下榻 ${stay.nights} 晚</em>
            </span>
          </span>
          <span class="hotel-pulse-ring"></span>
        </div>
      `;
      sc.hotelMarker = new window.maplibregl.Marker({ element: hWrap, anchor: 'bottom', offset: [0, -2] })
        .setLngLat(dwellPoint.anchorCoord)
        .addTo(this.map);
    }

    this.tour.showcase = sc;
    this._enterShowcaseStep(0);
  }

  _clearLocalLinkLayer() {
    const src = this.map?.getSource('tour-local-link');
    if (src) {
      src.setData({ type: 'FeatureCollection', features: [] });
    }
  }

  _updateLocalLinkLayer(completedArcs, activeArcCoords) {
    const src = this.map?.getSource('tour-local-link');
    if (!src) return;
    const features = [];
    completedArcs.forEach((coords) => {
      if (coords.length >= 2) {
        features.push({
          type: 'Feature',
          properties: { kind: 'done' },
          geometry: { type: 'LineString', coordinates: coords },
        });
      }
    });
    if (activeArcCoords && activeArcCoords.length >= 2) {
      features.push({
        type: 'Feature',
        properties: { kind: 'active' },
        geometry: { type: 'LineString', coordinates: activeArcCoords },
      });
    }
    src.setData({ type: 'FeatureCollection', features });
  }

  _dismissActiveSpotCard(leaveVisitedDot = false, prevStep = null) {
    const sc = this.tour.showcase;
    if (!sc) return;

    if (sc.spotCardMarker) {
      const oldMarker = sc.spotCardMarker;
      const oldEl = sc.spotCardEl;
      sc.spotCardMarker = null;
      sc.spotCardEl = null;
      sc.progressBarEl = null;
      if (oldEl) {
        oldEl.classList.add('is-leaving');
        setTimeout(() => oldMarker.remove(), 240);
      } else {
        oldMarker.remove();
      }
    }

    if (sc.rippleMarker) {
      sc.rippleMarker.remove();
      sc.rippleMarker = null;
    }

    // 退场后在原地留一枚极轻巧的已游览序号小圆点（外层不写 transform 动画，避免覆盖 MapLibre 定位）
    if (leaveVisitedDot && prevStep?.kind === 'spot' && this.map) {
      const dotWrap = document.createElement('div');
      dotWrap.className = 'ml-tour-marker-wrap';
      dotWrap.innerHTML = `<div class="ml-tour-visited-dot"><span>${prevStep.daySpotIdx}</span></div>`;
      const m = new window.maplibregl.Marker({ element: dotWrap, anchor: 'center' })
        .setLngLat(prevStep.coord)
        .addTo(this.map);
      sc.visitedMarkers.push(m);
    }
  }

  _showSpotCardForStep(step) {
    const sc = this.tour.showcase;
    if (!sc || !this.map || step.kind !== 'spot') return;
    const sp = step.spot;

    // 1. 景点坐标处雷达扩散脉冲光环
    const ripEl = document.createElement('div');
    ripEl.className = 'ml-tour-spot-ripple';
    ripEl.innerHTML = '<span class="rip-ring"></span><span class="rip-core"></span>';
    sc.rippleMarker = new window.maplibregl.Marker({ element: ripEl, anchor: 'center' })
      .setLngLat(step.coord)
      .addTo(this.map);

    // 2. 景点上方弹簧弹出的实景图片卡片（外层 wrap 专供 MapLibre 定位，动画全部写在子元素 .ml-tour-spot-card 上！）
    const shortTitle = sp.name.split(' · ')[0];
    const distText =
      step.stay && step.distFromHotelKm >= 0.2
        ? `距酒店 ${step.distFromHotelKm < 10 ? step.distFromHotelKm.toFixed(1) : Math.round(step.distFromHotelKm)} km`
        : sp.category;

    const wrapEl = document.createElement('div');
    wrapEl.className = 'ml-tour-marker-wrap ml-tour-card-wrap';

    const cardEl = document.createElement('div');
    cardEl.className = 'ml-tour-spot-card';
    cardEl.innerHTML = `
      <div class="tsc-media">
        <img src="${escapeHtml(sp.photo)}" alt="${escapeHtml(shortTitle)}" />
        <span class="tsc-day-pill">Day ${step.day} · ${step.daySpotIdx}/${step.daySpotTotal}</span>
        ${sp.stayDuration ? `<span class="tsc-dur-pill">${escapeHtml(sp.stayDuration)}</span>` : ''}
      </div>
      <div class="tsc-body">
        <div class="tsc-title-row">
          <h4 class="tsc-title">${escapeHtml(shortTitle)}</h4>
          <span class="tsc-dist">${escapeHtml(distText)}</span>
        </div>
        <p class="tsc-summary">${escapeHtml(sp.summary)}</p>
      </div>
      <div class="tsc-progress-track"><div class="tsc-progress-bar"></div></div>
      <div class="tsc-caret" aria-hidden="true"></div>
    `;

    cardEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setTourPlaying(false);
      this.callbacks.onOpenSpotLightbox?.(sp.id);
    });

    wrapEl.appendChild(cardEl);
    sc.spotCardEl = cardEl;
    sc.progressBarEl = cardEl.querySelector('.tsc-progress-bar');
    sc.spotCardMarker = new window.maplibregl.Marker({ element: wrapEl, anchor: 'bottom', offset: [0, -18] })
      .setLngLat(step.coord)
      .addTo(this.map);

    this._clampSpotCardInView();
  }

  // 计算 3D 地形海拔视差补偿后的相机中心：让高海拔山区（如高山 570m / 河口湖 830m / 新穗高 1100m）的真实景点精准位于视野黄金中下部
  _getTerrainCompensatedCenter(coord, bearingDeg, pitchDeg) {
    if (!this.map || !this.terrainEnabled || typeof this.map.queryTerrainElevation !== 'function') {
      return coord;
    }
    const rawElev = this.map.queryTerrainElevation(coord, { exaggerated: true });
    if (!Number.isFinite(rawElev) || rawElev <= 15) return coord;
    // MapLibre queryTerrainElevation({ exaggerated: true }) 已含地形夸张高度（米）
    const pitchRad = toRad(Math.min(72, Math.max(0, pitchDeg)));
    const shiftKm = (rawElev * Math.tan(pitchRad)) / 1000;
    return offsetLngLat(coord, bearingDeg, shiftKm);
  }

  // 卡片可视区安全边界兜底：若极端小屏下红点偏靠顶边，卡片自动优雅下翻到红点下方并横向避让边缘，保证 100% 绝不被裁切
  _clampSpotCardInView() {
    const sc = this.tour.showcase;
    if (!sc?.spotCardEl || !sc?.rippleMarker || !this.map) return;

    const mapRect = this.map.getContainer().getBoundingClientRect();
    const ripRect = sc.rippleMarker.getElement().getBoundingClientRect();
    const cardEl = sc.spotCardEl;
    const cardW = cardEl.offsetWidth || 248;
    const cardH = cardEl.offsetHeight || 246;

    const anchorX = ripRect.left + ripRect.width / 2 - mapRect.left;
    const anchorY = ripRect.top + ripRect.height / 2 - mapRect.top;

    // 1. 垂直保护：若红点上方空间不足以完整放卡片 + 14px 边距，则翻转到红点下方显示
    const needFlipBelow = anchorY - 18 < cardH + 14 && mapRect.height - anchorY > cardH * 0.65;
    cardEl.classList.toggle('is-below', needFlipBelow);

    // 2. 水平保护：避免贴近左右边缘被裁切，同时尖角反向补偿始终对准红点
    const marginX = 14;
    let shiftX = 0;
    if (anchorX - cardW / 2 < marginX) {
      shiftX = marginX - (anchorX - cardW / 2);
    } else if (anchorX + cardW / 2 > mapRect.width - marginX) {
      shiftX = mapRect.width - marginX - (anchorX + cardW / 2);
    }
    const clampedShiftX = Math.max(-cardW * 0.38, Math.min(cardW * 0.38, shiftX));
    cardEl.style.setProperty('--tsc-shift-x', `${Math.round(clampedShiftX)}px`);
  }

  _enterShowcaseStep(nextIdx) {
    const sc = this.tour.showcase;
    if (!sc || !this.map) return;

    const prevStep = sc.stepIdx >= 0 ? sc.steps[sc.stepIdx] : null;
    if (nextIdx >= sc.steps.length) {
      // 整个驻地游玩剧本完毕：收起酒店/卡片/局域虚线，恢复 padding 与载具起飞下一程！
      this._clearShowcaseVisuals();
      this.tour.showcase = null;
      this.map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
      if (this.train3dLayer) this.train3dLayer.setVisible(true);
      if (this.tour.markerEl) {
        this.tour.markerEl.classList.remove('is-hidden');
      }
      if (this.tour.curKm >= this.tour.totalKm) {
        this.tour.playing = false;
      }
      return;
    }

    const step = sc.steps[nextIdx];
    const isNewDay = sc.currentDay !== null && step.day !== sc.currentDay;

    // 清理上一张景点卡片（同天则留轻量足迹圆点，跨入新的一天则清爽重置当天轨迹）
    this._dismissActiveSpotCard(!isNewDay && prevStep?.kind === 'spot', prevStep);
    if (isNewDay || step.kind === 'depart') {
      sc.visitedMarkers.forEach((m) => m.remove());
      sc.visitedMarkers = [];
      sc.completedArcs = [];
      this._clearLocalLinkLayer();
    } else if (prevStep?.kind === 'spot' && sc.activeArcFrom && sc.activeArcTo) {
      sc.completedArcs.push(buildLocalArcCoords(sc.activeArcFrom, sc.activeArcTo, 20, 1));
    }

    sc.stepIdx = nextIdx;
    sc.stepElapsed = 0;
    sc.currentDay = step.day;
    sc.cardShown = false;

    const speedScale = Math.sqrt(Math.max(0.5, this.tour.speed));
    sc.stepDuration = Math.max(1.2, step.sec / speedScale);

    // 记录起止镜头参数，用于丝滑滑翔放大与 3D 环拍
    const curCenter = this.map.getCenter();
    const curPad = this.map.getPadding ? this.map.getPadding() : { top: 0, bottom: 0 };
    const viewH = this.map.getContainer().clientHeight || 720;

    sc.camStart = {
      coord: [curCenter.lng, curCenter.lat],
      zoom: this.map.getZoom(),
      pitch: this.map.getPitch(),
      bearing: this.map.getBearing(),
      padTop: curPad.top || 0,
      padBottom: curPad.bottom || 0,
    };

    let targetZoom = 13.8;
    let targetPitch = 58;
    let targetBearing = (sc.camStart.bearing + 14) % 360;
    // 给实景景点卡片在上方留出充足天空（红点落在画面 62% 黄金中下位，避开顶部裁切和底部 HUD）
    let targetPadTop = Math.round(Math.min(250, Math.max(150, viewH * 0.27)));
    let targetPadBottom = 64;

    if (step.kind === 'hotel') {
      targetZoom = 13.8;
      targetPitch = 58;
      targetPadTop = Math.round(Math.min(180, viewH * 0.2));
      targetPadBottom = 80;
      sc.activeArcFrom = null;
      sc.activeArcTo = null;
    } else if (step.kind === 'spot') {
      const distToFuji = haversineKm(step.coord, MT_FUJI_COORDS);
      if (distToFuji < 26 && distToFuji > 2) {
        // 富士山河口湖周边：镜头自动正对 3,776m 立体雪顶！
        targetBearing = calcBearing(step.coord, MT_FUJI_COORDS);
        targetZoom = 13.2;
        targetPitch = 63;
      } else {
        targetZoom = step.distFromHotelKm > 12 ? 13.6 : 14.2;
        targetPitch = 58;
        targetBearing = (sc.camStart.bearing + 18) % 360;
      }
      // 连线起点：同一天的第 1 个点从酒店出发，后续点顺游串联
      const linkFrom =
        !isNewDay && prevStep?.kind === 'spot' ? prevStep.coord : step.anchorCoord || sc.dwellPoint.anchorCoord;
      sc.activeArcFrom = linkFrom;
      sc.activeArcTo = step.coord;
    } else if (step.kind === 'depart') {
      // 准备启程，镜头温和拉高并把 padding 复位到 0，无缝衔接城际巡航
      targetZoom = 11.4;
      targetPitch = 58;
      targetPadTop = 0;
      targetPadBottom = 0;
      sc.activeArcFrom = null;
      sc.activeArcTo = null;
    }

    sc.camTarget = {
      coord: step.coord,
      zoom: targetZoom,
      pitch: targetPitch,
      bearing: targetBearing,
      padTop: targetPadTop,
      padBottom: targetPadBottom,
    };

    // 同步通知 HUD 与左侧时间轴
    this._emitShowcaseFrame(step, true);
  }

  _tickShowcase(dtSec) {
    const sc = this.tour.showcase;
    if (!sc || !this.map) return;

    const step = sc.steps[sc.stepIdx];
    if (!step) {
      this._enterShowcaseStep(sc.steps.length);
      return;
    }

    sc.stepElapsed += dtSec;
    const flySec = Math.min(0.85, sc.stepDuration * 0.32);

    if (sc.stepElapsed <= flySec) {
      // 阶段 1：丝滑滑翔拉近目标（含 3D 高海拔视线居中补偿）+ 动态生长金色虚线弧
      const t = easeInOutCubic(Math.min(1, sc.stepElapsed / flySec));
      const zoom = sc.camStart.zoom + (sc.camTarget.zoom - sc.camStart.zoom) * t;
      const pitch = sc.camStart.pitch + (sc.camTarget.pitch - sc.camStart.pitch) * t;
      const bearing = lerpAngle(sc.camStart.bearing, sc.camTarget.bearing, t);
      const padTop = sc.camStart.padTop + (sc.camTarget.padTop - sc.camStart.padTop) * t;
      const padBottom = sc.camStart.padBottom + (sc.camTarget.padBottom - sc.camStart.padBottom) * t;

      const targetGroundCenter = this._getTerrainCompensatedCenter(sc.camTarget.coord, bearing, pitch);
      const lng = sc.camStart.coord[0] + (targetGroundCenter[0] - sc.camStart.coord[0]) * t;
      const lat = sc.camStart.coord[1] + (targetGroundCenter[1] - sc.camStart.coord[1]) * t;

      this.tour.smoothZoom = zoom;
      this.tour.smoothPitch = pitch;
      this.tour.smoothBearing = bearing;

      this.map.jumpTo({
        center: [lng, lat],
        zoom,
        pitch,
        bearing,
        padding: { top: padTop, bottom: padBottom, left: 0, right: 0 },
      });

      if (step.kind === 'spot' && sc.activeArcFrom && sc.activeArcTo) {
        const arc = buildLocalArcCoords(sc.activeArcFrom, sc.activeArcTo, 24, t);
        this._updateLocalLinkLayer(sc.completedArcs, arc);
      }

      // 滑翔过半时弹出实景图片卡片，动感十足
      if (step.kind === 'spot' && !sc.cardShown && t >= 0.58) {
        sc.cardShown = true;
        this._showSpotCardForStep(step);
      }
      if (sc.cardShown) this._clampSpotCardInView();
    } else {
      // 阶段 2：落定目标后，围绕真实 3D 地形表面景点原地优雅环拍 + 推进卡片金色倒计时进度条
      if (step.kind === 'spot' && !sc.cardShown) {
        sc.cardShown = true;
        if (sc.activeArcFrom && sc.activeArcTo) {
          this._updateLocalLinkLayer(sc.completedArcs, buildLocalArcCoords(sc.activeArcFrom, sc.activeArcTo, 24, 1));
        }
        this._showSpotCardForStep(step);
      }

      this.tour.smoothZoom = sc.camTarget.zoom;
      this.tour.smoothPitch = sc.camTarget.pitch;
      this.tour.smoothBearing = (this.tour.smoothBearing + 8.5 * dtSec) % 360;

      const orbitCenter = this._getTerrainCompensatedCenter(
        sc.camTarget.coord,
        this.tour.smoothBearing,
        this.tour.smoothPitch
      );

      this.map.jumpTo({
        center: orbitCenter,
        zoom: this.tour.smoothZoom,
        pitch: this.tour.smoothPitch,
        bearing: this.tour.smoothBearing,
        padding: { top: sc.camTarget.padTop, bottom: sc.camTarget.padBottom, left: 0, right: 0 },
      });

      this._clampSpotCardInView();

      if (sc.progressBarEl) {
        const holdElapsed = sc.stepElapsed - flySec;
        const holdTotal = Math.max(0.2, sc.stepDuration - flySec);
        const pct = Math.max(0, Math.min(100, (holdElapsed / holdTotal) * 100));
        sc.progressBarEl.style.width = `${pct.toFixed(1)}%`;
      }
    }

    if (sc.stepElapsed >= sc.stepDuration) {
      this._enterShowcaseStep(sc.stepIdx + 1);
    } else {
      this._emitShowcaseFrame(step, false);
    }
  }

  _emitShowcaseFrame(step, stepChanged) {
    const res = this._sampleAtKm(this.tour.curKm);
    const sample = res?.sample || this.tour.samples[0];
    if (!sample) return;

    const progress = this.tour.totalKm > 0 ? sample.km / this.tour.totalKm : 0;
    let showcasePayload = null;

    if (step.kind === 'hotel') {
      showcasePayload = {
        kind: 'hotel',
        day: step.day,
        badge: step.badge,
        title: `🏨 入住 ${step.title}`,
        sub: step.sub,
        statusText: `下榻 ${step.stay.nights} 晚 · 放大城区`,
        stayId: step.stay.id,
      };
    } else if (step.kind === 'spot') {
      const shortTitle = step.spot.name.split(' · ')[0];
      showcasePayload = {
        kind: 'spot',
        day: step.day,
        badge: `Day ${step.day} · 周边景点 ${step.daySpotIdx}/${step.daySpotTotal}`,
        title: `📍 ${shortTitle}`,
        sub: step.dayHeadline || step.spot.summary,
        statusText: `${step.dayCity.split(' · ')[0]} · 正在逐个展示`,
        spotId: step.spot.id,
      };
    } else if (step.kind === 'depart') {
      showcasePayload = {
        kind: 'depart',
        day: step.day,
        badge: step.nextDay ? `Day ${step.day} → Day ${step.nextDay}` : `Day ${step.day}`,
        title: `✨ ${step.label}`,
        sub: step.nextDay ? `即将启程前往 Day ${step.nextDay} 行程` : '旅程顺利收官',
        statusText: '准备出发下一站',
      };
    }

    if (stepChanged) {
      this.tour.lastReportedDay = step.day;
      this.tour.lastReportedSegId = `showcase|${step.kind}|${step.day}|${step.spot?.id || step.stay?.id || 'depart'}`;
    }

    this.tour.onProgress?.({
      progress,
      km: sample.km,
      totalKm: this.tour.totalKm,
      day: step.day,
      segId: sample.segId,
      segIdx: sample.segIdx,
      totalSegs: this.tour.segmentsMeta.length,
      icon: sample.icon,
      fromName: sample.fromName,
      toName: sample.toName,
      durationLabel: sample.durationLabel,
      realKmh: sample.realKmh,
      dwellLabel: null,
      showcase: showcasePayload,
      playing: this.tour.playing,
      segChanged: stepChanged,
      dayChanged: stepChanged,
    });
  }

  _clearShowcaseVisuals() {
    const sc = this.tour.showcase;
    if (sc) {
      if (sc.hotelMarker) sc.hotelMarker.remove();
      if (sc.spotCardMarker) sc.spotCardMarker.remove();
      if (sc.rippleMarker) sc.rippleMarker.remove();
      sc.visitedMarkers.forEach((m) => m.remove());
      sc.visitedMarkers = [];
    }
    this._clearLocalLinkLayer();
  }

  _tickTour(now) {
    if (!this.tour.active) return;

    const dtSec = Math.min(0.1, (now - this.tour.lastTs) / 1000);
    this.tour.lastTs = now;

    if (this.tour.playing) {
      // 如果当前正处于「抵达酒店放大 + 按天轮播周边景点」阶段
      if (this.tour.showcase) {
        this._tickShowcase(dtSec);
        this.tour.rafId = requestAnimationFrame((ts) => this._tickTour(ts));
        return;
      }

      // 动态变速引擎：基于当前路段的「真实距离 × 真实耗时」巡航速度 + 进出站缓入缓出 + 富士山景慢镜头
      const curSample = this._sampleAtKm(this.tour.curKm)?.sample;
      let baseRate = curSample?.baseKmPerSec || 12;

      const p = curSample?.segProgress ?? 0.5;
      let easeFactor = 1;
      if (p < 0.08) {
        easeFactor = 0.58 + 0.42 * (p / 0.08);
      } else if (p > 0.9) {
        easeFactor = 0.58 + 0.42 * ((1 - p) / 0.1);
      }

      const distFuji = curSample ? haversineKm(curSample.coord, MT_FUJI_COORDS) : 999;
      const fujiFactor = distFuji < 26 ? 0.65 : 1;

      const prevKm = this.tour.curKm;
      const kmPerSec = baseRate * easeFactor * fujiFactor * this.tour.speed;
      let nextKm = prevKm + kmPerSec * dtSec;

      // 检查是否刚刚抵达某个酒店/折返驻地节点
      const hitDwell = this.tour.dwellPoints.find(
        (dp) => !this.tour.triggeredDwells.has(dp.id) && dp.km >= prevKm && dp.km <= nextKm
      );

      if (hitDwell) {
        nextKm = hitDwell.km;
        this.tour.triggeredDwells.add(hitDwell.id);
        this.tour.curKm = nextKm;
        const res = this._sampleAtKm(this.tour.curKm);
        if (res) {
          this._updateCameraAndTrail(res.sample, res.index);
        }
        this._startShowcase(hitDwell);
        this.tour.rafId = requestAnimationFrame((ts) => this._tickTour(ts));
        return;
      }

      this.tour.curKm = nextKm;

      if (this.tour.curKm >= this.tour.totalKm) {
        this.tour.curKm = this.tour.totalKm;
        this.tour.playing = false;
      }

      const res = this._sampleAtKm(this.tour.curKm);
      if (res) {
        this._updateCameraAndTrail(res.sample, res.index);
        this._emitTourFrame(res.sample, res.index);
      }
    }

    this.tour.rafId = requestAnimationFrame((ts) => this._tickTour(ts));
  }

  _updateCameraAndTrail(sample, idx) {
    if (!this.map) return;

    // 1. 更新真·3D WebGL 电车模型坐标、实时切线 3D 转向角与线路涂装
    const shortAhead = this._sampleAtKm(Math.min(this.tour.totalKm, sample.km + 1.8))?.sample || sample;
    if (haversineKm(sample.coord, shortAhead.coord) > 0.05) {
      const instantHeading = calcBearing(sample.coord, shortAhead.coord);
      this.tour.vehicleBearing = lerpAngle(this.tour.vehicleBearing ?? instantHeading, instantHeading, 0.24);
    }
    this.tour.vehicleMode = sample.mode || 'rail';
    if (this.train3dLayer) {
      this.train3dLayer.setPose({
        lngLat: sample.coord,
        bearingDeg: this.tour.vehicleBearing ?? 0,
        mode: this.tour.vehicleMode,
        visible: true,
      });
    }
    if (this.tour.marker) {
      this.tour.marker.setLngLat(sample.coord);
    }

    // 2. 更新发光已走尾迹
    const trailCoords = this.tour.samples.slice(0, idx + 1).map((s) => s.coord);
    trailCoords.push(sample.coord);
    const trailSrc = this.map.getSource('tour-trail');
    if (trailSrc && trailCoords.length >= 2) {
      trailSrc.setData({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: trailCoords },
          },
        ],
      });
    }

    // 3. 智能平滑航向与地貌动态视距
    const ahead = this._sampleAtKm(Math.min(this.tour.totalKm, sample.km + 14))?.sample || sample;
    let targetBearing = this.tour.smoothBearing;
    if (haversineKm(sample.coord, ahead.coord) > 0.3) {
      targetBearing = calcBearing(sample.coord, ahead.coord);
    }

    // 靠近富士山河口湖时，让镜头微偏向 3,776m 富士山雪顶，震撼视觉！
    let targetZoom = 10.6;
    let targetPitch = 63;
    const distFuji = haversineKm(sample.coord, MT_FUJI_COORDS);
    if (distFuji < 32) {
      const fujiBearing = calcBearing(sample.coord, MT_FUJI_COORDS);
      targetBearing = lerpAngle(targetBearing, fujiBearing, 0.55);
      targetZoom = 11.2;
      targetPitch = 68;
    } else if (sample.mode === 'bus') {
      // 山区雪国巴士段拉低进峡谷！
      targetZoom = 11.4;
      targetPitch = 65;
    } else if (sample.mode === 'shinkansen') {
      targetZoom = 10.1;
      targetPitch = 58;
    }

    this.tour.smoothBearing = lerpAngle(this.tour.smoothBearing, targetBearing, 0.042);
    this.tour.smoothZoom += (targetZoom - this.tour.smoothZoom) * 0.035;
    this.tour.smoothPitch += (targetPitch - this.tour.smoothPitch) * 0.035;

    this.map.jumpTo({
      center: sample.coord,
      zoom: this.tour.smoothZoom,
      pitch: this.tour.smoothPitch,
      bearing: this.tour.smoothBearing,
    });
  }

  _emitTourFrame(sample, idx, dwellLabel = null) {
    const progress = this.tour.totalKm > 0 ? sample.km / this.tour.totalKm : 0;
    const legKey = `${sample.segId}|${sample.toName}`;
    const segChanged = legKey !== this.tour.lastReportedSegId;
    const dayChanged = sample.day !== this.tour.lastReportedDay;
    this.tour.lastReportedSegId = legKey;
    this.tour.lastReportedDay = sample.day;

    this.tour.onProgress?.({
      progress,
      km: sample.km,
      totalKm: this.tour.totalKm,
      day: sample.day,
      segId: sample.segId,
      segIdx: sample.segIdx,
      totalSegs: this.tour.segmentsMeta.length,
      icon: sample.icon,
      fromName: sample.fromName,
      toName: sample.toName,
      durationLabel: sample.durationLabel,
      realKmh: sample.realKmh,
      dwellLabel,
      showcase: null,
      playing: this.tour.playing,
      segChanged,
      dayChanged,
    });
  }

  setTourPlaying(playing) {
    if (!this.tour.active) return;
    if (playing && this.tour.curKm >= this.tour.totalKm && !this.tour.showcase) {
      this._clearShowcaseVisuals();
      this.tour.showcase = null;
      this.map?.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
      this.tour.curKm = 0;
      this.tour.triggeredDwells.clear();
      if (this.train3dLayer) this.train3dLayer.setVisible(true);
      if (this.tour.markerEl) this.tour.markerEl.classList.remove('is-hidden');
    }
    this.tour.playing = playing;
    this.tour.lastTs = performance.now();
  }

  setTourSpeed(speed) {
    this.tour.speed = speed;
  }

  seekTourProgress(ratio) {
    if (!this.tour.active) return;
    this._clearShowcaseVisuals();
    this.tour.showcase = null;
    this.map?.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    if (this.tour.markerEl) this.tour.markerEl.classList.remove('is-hidden');

    const clamped = Math.max(0, Math.min(1, ratio));
    this.tour.curKm = clamped * this.tour.totalKm;
    this.tour.triggeredDwells = new Set(
      this.tour.dwellPoints.filter((dp) => dp.km <= this.tour.curKm).map((dp) => dp.id)
    );
    const res = this._sampleAtKm(this.tour.curKm);
    if (res) {
      this._updateCameraAndTrail(res.sample, res.index);
      this._emitTourFrame(res.sample, res.index);
    }
  }

  jumpTourSegment(delta) {
    if (!this.tour.active || !this.tour.segmentsMeta.length) return;

    // 如果当前正在按天轮播周边景点，点「下一段/上一段」先支持逐个翻看景点，翻完再切城际段！
    if (this.tour.showcase) {
      const sc = this.tour.showcase;
      const targetStep = sc.stepIdx + delta;
      if (targetStep >= 0 && targetStep < sc.steps.length) {
        this._enterShowcaseStep(targetStep);
        return;
      }
      if (delta > 0 && targetStep >= sc.steps.length) {
        // 结束本驻地，直接继续下一段城际交通
        this._enterShowcaseStep(sc.steps.length);
        return;
      }
    }

    this._clearShowcaseVisuals();
    this.tour.showcase = null;
    this.map?.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    if (this.tour.markerEl) this.tour.markerEl.classList.remove('is-hidden');

    const curRes = this._sampleAtKm(this.tour.curKm);
    const curSegIdx = curRes ? curRes.sample.segIdx : 0;
    const nextIdx = Math.max(0, Math.min(this.tour.segmentsMeta.length - 1, curSegIdx + delta));
    const targetSeg = this.tour.segmentsMeta[nextIdx];
    this.tour.curKm = targetSeg.startKm + 0.2;
    this.tour.triggeredDwells = new Set(
      this.tour.dwellPoints.filter((dp) => dp.km <= this.tour.curKm).map((dp) => dp.id)
    );
    const res = this._sampleAtKm(this.tour.curKm);
    if (res) {
      this._updateCameraAndTrail(res.sample, res.index);
      this._emitTourFrame(res.sample, res.index);
    }
  }

  stopTour() {
    if (this.tour.rafId) {
      cancelAnimationFrame(this.tour.rafId);
      this.tour.rafId = null;
    }
    this._clearShowcaseVisuals();
    this.tour.showcase = null;
    this.map?.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    if (this.train3dLayer) this.train3dLayer.setVisible(false);
    if (this.tour.marker) {
      this.tour.marker.remove();
      this.tour.marker = null;
      this.tour.markerEl = null;
    }
    this.tour.active = false;
    this.tour.playing = false;

    const trailSrc = this.map?.getSource('tour-trail');
    if (trailSrc) {
      trailSrc.setData({ type: 'FeatureCollection', features: [] });
    }
    if (this.pendingData) {
      this._renderMarkers(this.pendingData);
    }
  }
}
