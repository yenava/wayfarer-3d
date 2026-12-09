import {
  ROUTES,
  DEFAULT_ROUTE_ID,
  TRANSPORT_MODES,
  MAP_PRESETS,
} from '../data/routesData.js?v=20261209q';
import {
  DOOR_TO_DOOR_DATA,
  ROUTE_SCHEDULES,
  buildGoogleMapsDirUrl,
  buildGoogleMapsPlaceUrl,
} from '../data/scheduleData.js?v=20261209q';
import { REAL_PATHS, getPathMeta } from '../data/realPaths.js?v=20261209q';
import { JapanMap3D } from './map3d.js?v=20261209q';
import { enrichRoute, buildElevationProfile } from './routeIntelligence.js?v=20261209s';
import {
  renderOverviewView as renderOverviewModule,
  renderTransitView as renderTransitModule,
  renderStaysDiningView as renderStaysDiningModule,
  renderBudgetView as renderBudgetModule,
  renderPrepView as renderPrepModule,
  buildSpotGuideHtml,
} from './views.js?v=20261209t';

function getSegPath(seg) {
  return (seg && REAL_PATHS[seg.id]) || seg.path;
}

function loadJsonState(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveJsonState(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // 忽略隐私模式限制
  }
}

// ============================================================================
// 全局状态（AI 旅行沙盘：多路线切换 + 2D/3D 双引擎 + 六大模块 + 本地持久化）
// ============================================================================
const state = {
  routeId: loadRouteState(),
  mapEngine: loadMapEngineState(), // '3d' | '2d'
  activeView: 'explore', // 'overview' | 'explore' | 'transit' | 'stays' | 'budget' | 'prep'
  selectedDay: 'all', // 'all' | 1..11
  selectedEntity: null, // { type: 'spot'|'transit'|'stay'|'dining', id: string }
  showLabels: true,
  showStays: true,
  showWalkRings: false,
  showDining: true,
  lightingMode: 'day', // 'day' | 'sunrise' | 'sunset' | 'twilight'
  showElevation: false,
  basemapMode: 'clean', // 'clean' | 'gsi' | 'topo'
  userPickedBasemap: false,
  budgetTier: 'comfort',
  budgetPax: 1,
  tourActive: false,
  tourPlaying: false,
  tourIndex: 0,
  tourSpeed: 1,
  tourTimer: null,
  checklist: loadChecklistState(),
  reservations: loadJsonState('wayfarer3d-reservations-v1'),
  budgetOverrides: loadJsonState('wayfarer3d-budget-v1'),
};

// 当前激活路线的动态索引（切换路线时重建）
let currentRoute = null;
let allSpots = [];
let spotById = new Map();
let stayById = new Map();
let transitById = new Map();
let diningById = new Map();

function rebuildRouteIndex() {
  const rawRoute = ROUTES[state.routeId] || ROUTES[DEFAULT_ROUTE_ID];
  currentRoute = enrichRoute(rawRoute, {
    schedules: ROUTE_SCHEDULES,
    doorToDoor: DOOR_TO_DOOR_DATA,
  });
  allSpots = [];
  currentRoute.days.forEach((d) => {
    d.spots.forEach((s, idx) => {
      allSpots.push({
        ...s,
        day: d.day,
        dayDate: d.date,
        dayLunar: d.lunar,
        dayColor: d.themeColor || d.color || '#C6422F',
        dayCity: d.city,
        orderInTrip: allSpots.length + 1,
        idxInDay: idx,
      });
    });
  });
  spotById = new Map(allSpots.map((s) => [s.id, s]));
  stayById = new Map(currentRoute.stays.map((s) => [s.id, s]));
  transitById = new Map(currentRoute.transit.map((t) => [t.id, t]));
  diningById = new Map((currentRoute.dining || []).map((dn) => [dn.id, dn]));
}

// Leaflet 2D 图层引用 & MapLibre 3D 引擎引用
let map = null;
let map3d = null;
let tileLayerGroup = null;
const layers = {
  routes: null,
  routeLabels: null,
  spots: null,
  stays: null,
};

// ============================================================================
// 工具函数
// ============================================================================
function loadMapEngineState() {
  if (!JapanMap3D.isSupported()) return '2d';
  try {
    const saved = localStorage.getItem('jp-trip-2027-map-engine');
    return saved === '2d' || saved === '3d' ? saved : '3d';
  } catch {
    return '3d';
  }
}

function saveMapEngineState(engine) {
  try {
    localStorage.setItem('jp-trip-2027-map-engine', engine);
  } catch {
    // ignore
  }
}
function loadRouteState() {
  try {
    const saved = localStorage.getItem('jp-trip-2027-route-v5');
    return saved && ROUTES[saved] ? saved : DEFAULT_ROUTE_ID;
  } catch {
    return DEFAULT_ROUTE_ID;
  }
}

function saveRouteState(id) {
  try {
    localStorage.setItem('jp-trip-2027-route-v5', id);
  } catch {
    // 忽略隐私模式限制
  }
}

function loadChecklistState() {
  try {
    const raw = localStorage.getItem('jp-trip-2027-checklist');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveChecklistState() {
  try {
    localStorage.setItem('jp-trip-2027-checklist', JSON.stringify(state.checklist));
  } catch {
    // 忽略隐私模式限制
  }
}

function formatRmb(num) {
  return `¥${Math.round(num).toLocaleString('zh-CN')}`;
}

function formatStars(count) {
  return '★'.repeat(count) + '☆'.repeat(Math.max(0, 5 - count));
}

function getPathMidpoint(coords) {
  if (!coords || coords.length === 0) return [35.5, 136.5];
  if (coords.length === 1) return coords[0];
  let total = 0;
  const segLens = [];
  for (let i = 0; i < coords.length - 1; i++) {
    const len = Math.hypot(coords[i + 1][0] - coords[i][0], coords[i + 1][1] - coords[i][1]);
    segLens.push(len);
    total += len;
  }
  const half = total / 2;
  let acc = 0;
  for (let i = 0; i < segLens.length; i++) {
    if (acc + segLens[i] >= half) {
      const ratio = segLens[i] === 0 ? 0 : (half - acc) / segLens[i];
      return [
        coords[i][0] + (coords[i + 1][0] - coords[i][0]) * ratio,
        coords[i][1] + (coords[i + 1][1] - coords[i][1]) * ratio,
      ];
    }
    acc += segLens[i];
  }
  return coords[Math.floor(coords.length / 2)];
}

function setupDialogLightDismissFallback() {
  if ('closedBy' in HTMLDialogElement.prototype) return;
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, dialog)) dialog.close();
    });
  });
}

// ============================================================================
// 多路线方案切换总控
// ============================================================================
function switchRoute(routeId) {
  if (!ROUTES[routeId]) return;
  if (state.tourActive) stopTour();

  state.routeId = routeId;
  state.selectedDay = 'all';
  state.selectedEntity = null;
  saveRouteState(routeId);
  rebuildRouteIndex();

  if (!state.userPickedBasemap && map) {
    setBasemap('clean');
  }

  updateHeaderMeta();
  renderRouteSwitcher();
  renderOverviewView();
  renderDayStrip();
  renderSidebarSummary();
  renderTimeline();
  renderElevationDrawer();
  renderTransitView();
  renderStaysView();
  renderBudgetView();
  renderPrepView();
  hideSpotlight();

  if (map || map3d) {
    renderMapFeatures();
    if (state.activeView === 'explore') {
      applyMapPreset('japan', true);
    } else {
      state.pendingMapPreset = 'japan';
    }
  }
}

function updateHeaderMeta() {
  const labelEl = document.getElementById('route-trigger-label');
  const metaEl = document.getElementById('route-trigger-meta');
  if (labelEl) {
    labelEl.textContent = currentRoute.meta.shortName;
  }
  if (metaEl) {
    metaEl.textContent = currentRoute.meta.dateRange.replace('2027.', '').replaceAll('02.', '2/');
  }
}

function setRouteDropdownOpen(open) {
  const trigger = document.getElementById('route-dropdown-trigger');
  const menu = document.getElementById('route-dropdown-menu');
  if (!trigger || !menu) return;
  menu.hidden = !open;
  trigger.setAttribute('aria-expanded', String(open));
}

function renderRouteSwitcher() {
  const menu = document.getElementById('route-dropdown-menu');
  if (!menu) return;
  const routeList = Object.values(ROUTES);

  menu.innerHTML = `
    <div class="route-menu-header">
      <span>切换旅行路线方案</span>
      <span class="tabular">共 ${routeList.length} 套方案</span>
    </div>
    ${routeList
      .map((r) => {
        const active = r.id === state.routeId;
        return `
          <button
            type="button"
            class="route-option ${active ? 'is-active' : ''}"
            role="option"
            aria-selected="${active}"
            data-route-id="${r.id}"
          >
            <span class="route-option-main">
              <span class="route-option-title-row">
                <span class="route-option-title">${r.meta.shortName}</span>
                ${r.meta.badge ? `<span class="route-option-badge">${r.meta.badge}</span>` : ''}
              </span>
              <span class="route-option-sub tabular">${r.meta.dateRange} · ${r.meta.stayCountLabel} · 人均约 ${formatRmb(r.meta.budgetPerPerson)}</span>
            </span>
            <span class="route-option-check" aria-hidden="true">${active ? '✓' : ''}</span>
          </button>
        `;
      })
      .join('')}
  `;

  menu.querySelectorAll('[data-route-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.routeId;
      setRouteDropdownOpen(false);
      if (targetId !== state.routeId) {
        switchRoute(targetId);
      }
    });
  });
}

function buildPageRouteSwitcherHtml() {
  return '';
}

function bindPageRouteSwitchers() {}

// ============================================================================
// 初始化纯净无噪交互式 Leaflet 地图
// ============================================================================
function initMap() {
  map = L.map('trip-map', {
    zoomControl: false,
    preferCanvas: false,
    minZoom: 4,
    maxZoom: 16,
  });

  L.control.zoom({ position: 'bottomright' }).addTo(map);
  setBasemap('clean');

  layers.routes = L.layerGroup().addTo(map);
  layers.routeLabels = L.layerGroup().addTo(map);
  layers.stays = L.layerGroup().addTo(map);
  layers.spots = L.layerGroup().addTo(map);

  applyMapPreset('japan', false);
  renderMapFeatures();

  let lastDetailed = isDetailedZoom();
  map.on('zoomend', () => {
    const nowDetailed = isDetailedZoom();
    if (nowDetailed !== lastDetailed) {
      lastDetailed = nowDetailed;
      if (!state.userPickedBasemap) {
        setBasemap(nowDetailed ? 'gsi' : 'clean');
      }
      renderMapFeatures();
    }
  });
}

function isDetailedZoom() {
  if (!map) return false;
  return state.selectedDay !== 'all' || map.getZoom() >= 10;
}

function setBasemap(mode) {
  state.basemapMode = mode;
  if (tileLayerGroup) map.removeLayer(tileLayerGroup);

  const mapEl = document.getElementById('trip-map');
  mapEl.classList.remove('is-clean-canvas', 'is-editorial');

  if (mode === 'clean') {
    tileLayerGroup = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      { attribution: '&copy; Esri Light Canvas', maxZoom: 16 }
    );
    mapEl.classList.add('is-clean-canvas');
  } else if (mode === 'gsi') {
    tileLayerGroup = L.tileLayer(
      'https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',
      { attribution: '&copy; 国土地理院 GSI Japan', maxZoom: 18 }
    );
  } else {
    tileLayerGroup = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
      { attribution: '&copy; Esri World Topo', maxZoom: 18 }
    );
    mapEl.classList.add('is-editorial');
  }

  tileLayerGroup.addTo(map);

  document.querySelectorAll('.basemap-opt').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.basemap === mode);
  });
}

function getLabelOffsetCoord(seg, detailed) {
  if (!detailed && Array.isArray(seg.labelCoord) && seg.labelCoord.length === 2) {
    return seg.labelCoord;
  }
  const path = getSegPath(seg);
  const rawMid = getPathMidpoint(path);
  let mid = rawMid;
  if (!detailed && seg.id === 'seg-gero-takayama') {
    mid = [rawMid[0] - 0.02, rawMid[1] - 0.16];
  } else if (!detailed && (seg.id === 'seg-b-nagoya-takayama' || seg.id === 'seg-c-nagoya-takayama')) {
    mid = [rawMid[0] - 0.08, rawMid[1] - 0.16];
  } else if (!detailed && (seg.id === 'seg-b-gero-osaka' || seg.id === 'seg-c-gero-osaka')) {
    mid = [35.06, 136.44];
  } else if (
    !detailed &&
    (seg.id === 'seg-b-kix-kyoto' ||
      seg.id === 'seg-c-kix-kyoto' ||
      seg.id === 'seg-f-kix-kyoto' ||
      seg.id === 'seg-h-kix-kyoto' ||
      seg.id === 'seg-m-kix-kyoto')
  ) {
    mid = [34.78, 135.34];
  } else if (!detailed && (seg.id === 'seg-f-kyoto-takayama' || seg.id === 'seg-m-kyoto-takayama')) {
    mid = [35.66, 136.32];
  } else if (!detailed && seg.id === 'seg-f-takayama-fuji') {
    mid = [36.06, 138.68];
  } else if (!detailed && seg.id === 'seg-f-fuji-tokyo') {
    mid = [35.8, 139.38];
  } else if (!detailed && seg.id === 'seg-f-tokyo-osaka') {
    mid = [34.86, 137.75];
  } else if (!detailed && seg.id === 'seg-h-kyoto-fuji') {
    mid = [35.42, 137.38];
  } else if (!detailed && seg.id === 'seg-h-fuji-hakone') {
    mid = [35.4, 139.58];
  } else if (!detailed && seg.id === 'seg-h-hakone-osaka') {
    mid = [34.62, 137.45];
  } else if (!detailed && seg.id === 'seg-m-takayama-matsumoto') {
    mid = [35.92, 137.74];
  } else if (!detailed && seg.id === 'seg-m-matsumoto-fuji') {
    mid = [35.9, 138.92];
  } else if (!detailed && seg.id === 'seg-m-fuji-osaka') {
    mid = [34.7, 137.48];
  }
  return mid;
}

function build3DRenderPayload() {
  return {
    currentRoute,
    allSpots,
    selectedDay: state.selectedDay,
    selectedEntity: state.selectedEntity,
    showLabels: state.showLabels,
    showStays: state.showStays,
    showWalkRings: state.showWalkRings,
    showDining: state.showDining,
    lightingMode: state.lightingMode,
    transportModes: TRANSPORT_MODES,
    getSegPath,
    getLabelCoord: getLabelOffsetCoord,
  };
}

function ensureMap3D() {
  if (map3d || !JapanMap3D.isSupported()) return;
  map3d = new JapanMap3D('trip-map-3d', {
    onSelectDay: (dayNum) => selectDay(dayNum),
    onSelectSpot: (spotId) => selectSpot(spotId, { scrollList: true, flyTo: true }),
    onSelectTransit: (segId) => selectTransit(segId, { scrollList: true, fitMap: true }),
    onSelectStay: (stayId) => selectStay(stayId, { fitMap: true }),
    onSelectDining: (diningId) => selectDining(diningId, { flyTo: true }),
    onOpenSpotLightbox: (spotId) => openLightbox(spotId),
  });
  const initBounds = currentRoute.meta.mapBounds || MAP_PRESETS.japan.bounds;
  map3d.init(initBounds);
}

function setMapEngine(engine, { animate = false } = {}) {
  const target = engine === '3d' && JapanMap3D.isSupported() ? '3d' : '2d';
  if (state.tourActive && target !== state.mapEngine) {
    stopTour();
  }
  state.mapEngine = target;
  saveMapEngineState(target);

  const el2d = document.getElementById('trip-map');
  const el3d = document.getElementById('trip-map-3d');
  const stage = document.getElementById('map-stage');
  if (el2d) el2d.hidden = target === '3d';
  if (el3d) el3d.hidden = target !== '3d';
  if (stage) stage.dataset.engine = target;

  document.querySelectorAll('.engine-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.engine === target);
  });

  const sec2d = document.getElementById('popover-2d-section');
  const sec3d = document.getElementById('popover-3d-section');
  const hint3d = document.getElementById('legend-3d-hint');
  const fujiBtn = document.getElementById('btn-fuji-3d');
  if (sec2d) sec2d.hidden = target === '3d';
  if (sec3d) sec3d.hidden = target !== '3d';
  if (hint3d) hint3d.hidden = target !== '3d';
  if (fujiBtn) fujiBtn.hidden = target !== '3d';

  if (target === '3d') {
    ensureMap3D();
    if (map3d) {
      map3d.render(build3DRenderPayload());
      setTimeout(() => {
        map3d.resize();
        if (state.selectedDay !== 'all') {
          fitMapToDay(state.selectedDay);
        } else {
          applyMapPreset('japan', animate);
        }
      }, 60);
    }
  } else if (map) {
    setTimeout(() => {
      map.invalidateSize();
      renderMapFeatures();
      if (state.selectedDay !== 'all') {
        fitMapToDay(state.selectedDay);
      } else {
        applyMapPreset('japan', animate);
      }
    }, 60);
  }
}

function renderMapFeatures() {
  if (map3d && state.mapEngine === '3d') {
    map3d.render(build3DRenderPayload());
  }
  if (!map || !layers.routes) return;
  layers.routes.clearLayers();
  layers.routeLabels.clearLayers();
  layers.spots.clearLayers();
  layers.stays.clearLayers();

  const detailed = isDetailedZoom();
  const overviewLabelIds = currentRoute.overviewLabelIds;

  // 1. 绘制交通路线与按需距离/时间标牌
  currentRoute.transit.forEach((seg) => {
    const modeInfo = TRANSPORT_MODES[seg.mode] || TRANSPORT_MODES.rail;
    const isSelected = state.selectedEntity?.type === 'transit' && state.selectedEntity.id === seg.id;
    const isDayMatch = state.selectedDay === 'all' || state.selectedDay === seg.day;
    const path = getSegPath(seg);

    L.polyline(path, {
      color: '#ffffff',
      weight: isSelected ? modeInfo.weight + 4 : modeInfo.weight + 2,
      opacity: isDayMatch ? 0.88 : 0.2,
      interactive: false,
    }).addTo(layers.routes);

    const line = L.polyline(path, {
      color: isSelected ? '#C6422F' : modeInfo.color,
      weight: isSelected ? modeInfo.weight + 1.2 : modeInfo.weight - 0.5,
      opacity: isDayMatch ? 0.9 : 0.22,
      dashArray: modeInfo.dashArray || null,
      lineCap: 'round',
      lineJoin: 'round',
    }).addTo(layers.routes);

    line.bindTooltip(`${modeInfo.icon} ${seg.fromName} → ${seg.toName} · ${seg.distanceKm}km · ${seg.duration}`, {
      sticky: true,
      direction: 'top',
      offset: [0, -8],
    });
    line.on('click', () => selectTransit(seg.id, { scrollList: true, fitMap: true }));

    const allowLabel = detailed
      ? (isDayMatch || isSelected) && !seg.isFlight
      : overviewLabelIds.has(seg.id) || isSelected;

    if (state.showLabels && allowLabel) {
      const mid = getLabelOffsetCoord(seg, detailed);

      const labelHtml = `
        <button type="button" class="route-metric-pill ${isSelected ? 'is-active' : ''}" aria-label="${seg.fromName}到${seg.toName}，距离${seg.distanceKm}公里，耗时${seg.duration}">
          <span>${seg.distanceKm}km · ${seg.duration}</span>
        </button>
      `;
      const icon = L.divIcon({
        className: 'leaflet-div-reset',
        html: labelHtml,
        iconSize: null,
      });
      const marker = L.marker(mid, { icon, zIndexOffset: isSelected ? 600 : 120 }).addTo(layers.routeLabels);
      marker.on('click', () => selectTransit(seg.id, { scrollList: true, fitMap: true }));
    }
  });

  // 2. 住宿与温泉标记（放大/单日视角）+ 可选 500m / 1km 步行可达圈
  if (state.showStays && detailed) {
    currentRoute.stays.forEach((stay) => {
      const isSelected = state.selectedEntity?.type === 'stay' && state.selectedEntity.id === stay.id;
      const isOnsen = stay.id.includes('gero') || stay.id.includes('takayama') || stay.id.includes('fuji') || stay.id.includes('hakone') || stay.id.includes('matsumoto');
      if (state.showWalkRings) {
        L.circle(stay.coords, { radius: 1000, color: '#2B5B6C', weight: 1, dashArray: '4 4', fillColor: '#2B5B6C', fillOpacity: 0.06, interactive: false }).addTo(layers.stays);
        L.circle(stay.coords, { radius: 500, color: '#C87D32', weight: 1.2, fillColor: '#C87D32', fillOpacity: 0.1, interactive: false }).addTo(layers.stays);
      }
      const icon = L.divIcon({
        className: 'leaflet-div-reset',
        html: `<div class="custom-stay-pin ${isSelected ? 'is-active' : ''}" title="${stay.name}">${isOnsen ? '♨️' : '🏨'}</div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });
      const marker = L.marker(stay.coords, { icon, zIndexOffset: isSelected ? 700 : 200 }).addTo(layers.stays);
      marker.on('click', () => selectStay(stay.id, { fitMap: true }));
    });
  }

  // 2.5 顺路周边餐厅点标（放大/单日视角）
  if (state.showDining && detailed && Array.isArray(currentRoute.dining)) {
    const diningToShow = state.selectedDay === 'all'
      ? currentRoute.dining
      : currentRoute.dining.filter((dn) => dn.day === state.selectedDay || !dn.day);
    diningToShow.forEach((dn) => {
      if (!dn.coords) return;
      const isSelected = state.selectedEntity?.type === 'dining' && state.selectedEntity.id === dn.id;
      const icon = L.divIcon({
        className: 'leaflet-div-reset',
        html: `<div class="ml-dining-pin ${isSelected ? 'is-active' : ''}" title="${dn.name}">🍽</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });
      const marker = L.marker(dn.coords, { icon, zIndexOffset: isSelected ? 750 : 260 }).addTo(layers.stays);
      marker.on('click', () => selectDining(dn.id, { flyTo: true }));
    });
  }

  // 3. 渐进式地标：全景展示定向圆点城市枢纽；放大/单日展示交错景点
  if (!detailed) {
    currentRoute.hubs.forEach((hub) => {
      const html = `
        <div class="city-anchor" style="--hub-color:${hub.color}">
          <span class="anchor-dot"></span>
          <span class="anchor-label pos-${hub.pos}">
            <span class="anchor-day">${hub.badge}</span>
            <span class="anchor-name">${hub.name}</span>
          </span>
        </div>
      `;
      const icon = L.divIcon({
        className: 'leaflet-div-reset',
        html,
        iconSize: [0, 0],
      });
      const marker = L.marker(hub.coords, { icon, zIndexOffset: 360 }).addTo(layers.spots);
      marker.on('click', () => selectDay(hub.day));
    });
  } else {
    const spotsToShow =
      state.selectedDay === 'all'
        ? allSpots
        : allSpots.filter((s) => s.day === state.selectedDay);

    spotsToShow.forEach((spot, idx) => {
      const isSelected = state.selectedEntity?.type === 'spot' && state.selectedEntity.id === spot.id;
      const shortName = spot.name.split(' · ')[0].split(' & ')[0];
      const posClass = idx % 2 === 0 ? 'pos-top-right' : 'pos-bottom-left';
      const html = `
        <div class="city-anchor ${isSelected ? 'is-selected' : ''}" style="--hub-color:${spot.dayColor}">
          <span class="anchor-dot"></span>
          <span class="anchor-label ${posClass}" style="${isSelected ? `background:${spot.dayColor};color:#fff;border-color:${spot.dayColor};` : ''}">
            <span class="anchor-day" style="${isSelected ? 'color:rgba(255,255,255,0.9);' : ''}">D${spot.day}</span>
            <span class="anchor-name" style="font-size:12px;">${shortName}</span>
          </span>
        </div>
      `;
      const icon = L.divIcon({
        className: 'leaflet-div-reset',
        html,
        iconSize: [0, 0],
      });

      const marker = L.marker(spot.coords, {
        icon,
        zIndexOffset: isSelected ? 900 : 300 + spot.day * 5,
      }).addTo(layers.spots);

      marker.on('click', () => selectSpot(spot.id, { scrollList: true, flyTo: true }));
    });
  }

  // 香港出发枢纽锚点
  const hkIcon = L.divIcon({
    className: 'leaflet-div-reset',
    html: `
      <div class="city-anchor" style="--hub-color:#4A7298">
        <span class="anchor-dot"></span>
        <span class="anchor-label pos-right">
          <span class="anchor-day">出发</span>
          <span class="anchor-name">香港 HKG</span>
        </span>
      </div>
    `,
    iconSize: [0, 0],
  });
  L.marker([22.308, 113.9185], { icon: hkIcon, zIndexOffset: 250 }).addTo(layers.spots);
}

function applyMapPreset(presetKey, animate = true) {
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.preset === presetKey);
  });

  if (presetKey === 'fuji3d') {
    if (state.mapEngine !== '3d') setMapEngine('3d', { animate: false });
    if (map3d) map3d.flyToFuji3D();
    return;
  }

  const preset = MAP_PRESETS[presetKey];
  if (!preset) return;

  const targetBounds =
    presetKey === 'japan' && currentRoute.meta.mapBounds
      ? currentRoute.meta.mapBounds
      : preset.bounds;

  if (state.mapEngine === '3d' && map3d) {
    const pitch = presetKey === 'flight' ? 24 : presetKey === 'snow' ? 54 : 38;
    map3d.fitBoundsLatLng(targetBounds, {
      pitch,
      bearing: presetKey === 'flight' ? 0 : -6,
      duration: animate ? 950 : 0,
    });
  } else if (map) {
    if (animate) {
      map.flyToBounds(targetBounds, { padding: [54, 54], duration: 0.85 });
    } else {
      map.fitBounds(targetBounds, { padding: [54, 54] });
    }
  }
}

function fitMapToDay(dayNum) {
  if (dayNum === 'all') {
    applyMapPreset('japan', true);
    return;
  }
  const dayObj = currentRoute.days.find((d) => d.day === dayNum);
  if (!dayObj) return;

  const pts = [];
  dayObj.spots.forEach((s) => pts.push(s.coords));
  dayObj.transitIds.forEach((tid) => {
    const seg = transitById.get(tid);
    if (seg && !seg.isFlight) getSegPath(seg).forEach((p) => pts.push(p));
  });
  if (dayObj.stayId && stayById.has(dayObj.stayId)) {
    pts.push(stayById.get(dayObj.stayId).coords);
  }

  if (state.mapEngine === '3d' && map3d) {
    map3d.fitPointsLatLng(pts, { pitch: 58, bearing: -12, padding: 92, maxZoom: 13.6, duration: 950 });
  } else if (map) {
    if (pts.length === 1) {
      map.flyTo(pts[0], 12, { duration: 0.85 });
    } else if (pts.length > 1) {
      map.flyToBounds(L.latLngBounds(pts), { padding: [76, 76], maxZoom: 13, duration: 0.85 });
    }
  }
}

// ============================================================================
// 左侧行程时间轴
// ============================================================================
function updateStripScrollState() {
  const strip = document.getElementById('day-strip');
  const prevBtn = document.getElementById('strip-prev');
  const nextBtn = document.getElementById('strip-next');
  if (!strip || !prevBtn || !nextBtn) return;

  const maxScroll = strip.scrollWidth - strip.clientWidth;
  const atStart = strip.scrollLeft <= 6;
  const atEnd = strip.scrollLeft >= maxScroll - 6;

  prevBtn.hidden = atStart;
  nextBtn.hidden = atEnd || maxScroll <= 4;

  strip.classList.toggle('is-scrolled-left', !atStart && !atEnd);
  strip.classList.toggle('is-scrolled-end', !atStart && atEnd);
}

function renderDayStrip() {
  const strip = document.getElementById('day-strip');
  const allBtn = `
    <button type="button" class="day-pill ${state.selectedDay === 'all' ? 'is-active' : ''}" data-day="all" role="tab" aria-selected="${state.selectedDay === 'all'}">
      <span class="day-pill-top">全部</span>
      <span class="day-pill-sub">${currentRoute.days.length}天</span>
    </button>
  `;
  const dayBtns = currentRoute.days
    .map(
      (d) => `
        <button type="button" class="day-pill ${state.selectedDay === d.day ? 'is-active' : ''}" data-day="${d.day}" role="tab" aria-selected="${state.selectedDay === d.day}">
          <span class="day-pill-top">D${d.day}</span>
          <span class="day-pill-sub">${d.lunar.replace('正月', '').replace('除夕夜', '除夕')}</span>
        </button>
      `
    )
    .join('');

  strip.innerHTML = allBtn + dayBtns;
  strip.querySelectorAll('.day-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.day === 'all' ? 'all' : Number(btn.dataset.day);
      selectDay(val);
    });
  });

  const activePill = strip.querySelector('.day-pill.is-active');
  if (activePill) {
    activePill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }
  requestAnimationFrame(updateStripScrollState);
}

function renderSidebarSummary() {
  const box = document.getElementById('sidebar-summary');
  const m = currentRoute.meta;
  const inten = currentRoute.intensity;
  if (state.selectedDay === 'all') {
    box.innerHTML = `
      <div class="summary-compact-line">
        <span><strong>${m.stayCountLabel || `${currentRoute.stays.length} 宿`}</strong> · 日均步行 ${inten.avgDailyWalkKm}km · ${inten.overallPaceLabel}</span>
        <span class="tabular" style="color:var(--accent-torii);font-weight:600;">人均约 ${formatRmb(m.budgetPerPersonRmb)}</span>
      </div>
    `;
  } else {
    const d = currentRoute.days.find((x) => x.day === state.selectedDay);
    const di = inten.days.find((x) => x.day === state.selectedDay);
    box.innerHTML = `
      <div class="summary-day-head">
        <h2 class="summary-title">Day ${d.day} · ${d.city}</h2>
        <span class="summary-weather">${d.weather ? d.weather.split(' · ')[0] : ''}</span>
      </div>
      <p class="summary-desc">${d.headline}。</p>
      ${
        di
          ? `<div class="summary-intensity-row tabular">
              <span class="pace-dot is-${di.fatigueLevel}"></span>
              <span>强度 ${di.fatigueScore}（${di.fatigueLabel}）</span>
              <span>· 步行约 ${di.walkKm}km</span>
              ${di.transitHours > 0 ? `<span>· 车程 ${di.transitHours}h</span>` : ''}
              ${di.ascentM > 30 ? `<span>· 爬升 ${di.ascentM}m</span>` : ''}
            </div>`
          : ''
      }
    `;
  }
}

function getStepIcon(type) {
  if (type === 'walk') return '🚶';
  if (type === 'shinkansen') return '🚄';
  if (type === 'bus') return '🚌';
  if (type === 'flight') return '✈️';
  return '🚆';
}

function getTransitMapsUrl(seg) {
  const d2d = DOOR_TO_DOOR_DATA[seg.id];
  if (d2d) {
    return buildGoogleMapsDirUrl(d2d.originQuery, d2d.destQuery, 'transit');
  }
  const p0 = seg.path?.[0];
  const pLast = seg.path?.[seg.path.length - 1];
  if (p0 && pLast) {
    return buildGoogleMapsDirUrl(`${p0[0]},${p0[1]}`, `${pLast[0]},${pLast[1]}`, 'transit');
  }
  return buildGoogleMapsDirUrl(seg.fromName, seg.toName, 'transit');
}

function getSpotMapsUrl(spot) {
  const dayObj = currentRoute.days.find((d) => d.day === spot.day);
  const stay = dayObj?.stayId ? stayById.get(dayObj.stayId) : null;
  const dest = spot.coords ? `${spot.coords[0]},${spot.coords[1]}` : (spot.jpName || spot.name);
  if (stay) {
    const origin = stay.jpName || `${stay.coords[0]},${stay.coords[1]}`;
    return buildGoogleMapsDirUrl(origin, dest, 'transit');
  }
  return buildGoogleMapsPlaceUrl(spot.jpName || spot.name);
}

function buildDoorToDoorStepsHtml(d2d, compact = false) {
  if (!d2d) return '';
  const items = d2d.steps
    .map(
      (st) => `
        <li class="d2d-step">
          <span class="d2d-step-ico" aria-hidden="true">${getStepIcon(st.type)}</span>
          <span class="d2d-step-time tabular">${st.time}</span>
          <span class="d2d-step-text">${st.text}</span>
        </li>
      `
    )
    .join('');

  return `
    <div class="d2d-panel ${compact ? 'is-compact' : ''}">
      <div class="d2d-head">
        <span class="d2d-badge">Google 地图实查 · ${d2d.doorDuration}</span>
        <span class="d2d-walk-note">${d2d.walkSummary}</span>
      </div>
      <ol class="d2d-steps">${items}</ol>
      ${d2d.checkedNote ? `<div class="d2d-tip">${d2d.checkedNote}</div>` : ''}
    </div>
  `;
}

function renderUnifiedStreamItem(item, d, idx, isSingleDay) {
  // 1. 交通节点（与地图路线联动 + Google 实查门到门时长）
  if (item.transitId) {
    const seg = transitById.get(item.transitId);
    if (!seg) return '';
    const modeInfo = TRANSPORT_MODES[seg.mode] || TRANSPORT_MODES.rail;
    const d2d = DOOR_TO_DOOR_DATA[seg.id];
    const isSelected = state.selectedEntity?.type === 'transit' && state.selectedEntity.id === seg.id;
    const durationText = d2d ? d2d.doorDuration : `${seg.distanceKm} km · ${seg.duration}`;
    const mapsLink =
      !seg.isFlight && isSingleDay
        ? `<a class="tl-inline-link" href="${getTransitMapsUrl(seg)}" target="_blank" rel="noopener noreferrer">Google 地图 ↗</a>`
        : '';
    const subLine = isSingleDay && d2d?.shortDesc ? `<div class="tl-sub">${d2d.shortDesc}</div>` : '';

    return `
      <li class="tl-item kind-transit">
        <div class="tl-meta">
          <span class="tl-time tabular">${item.time || `Day ${d.day}`}</span>
          <span class="tl-meta-right">
            <span class="tl-metric tabular">${durationText}</span>
            ${mapsLink}
          </span>
        </div>
        <button type="button" class="tl-node-btn tl-node-transit ${isSelected ? 'is-selected' : ''}" data-transit-id="${seg.id}">
          <div class="tl-title-row">
            <span class="tl-ico" aria-hidden="true">${modeInfo.icon}</span>
            <span class="tl-title">${item.title || `${seg.fromName} → ${seg.toName}`}</span>
          </div>
          ${subLine}
        </button>
      </li>
    `;
  }

  // 2. 景点图文节点（缩略图 + 最多 2 行完整标题零截断 + 点击联动地图）
  if (item.spotId) {
    const spot = spotById.get(item.spotId);
    if (!spot) return '';
    const isSelected = state.selectedEntity?.type === 'spot' && state.selectedEntity.id === spot.id;
    const imgAttrs = d.day === 1 && idx < 2 ? 'fetchpriority="high"' : 'loading="lazy"';
    const mapsUrl =
      item.mapsFrom && item.mapsTo
        ? buildGoogleMapsDirUrl(item.mapsFrom, item.mapsTo, 'transit')
        : getSpotMapsUrl(spot);
    const mapsLink = isSingleDay
      ? `<a class="tl-inline-link" href="${mapsUrl}" target="_blank" rel="noopener noreferrer">Google 地图 ↗</a>`
      : '';
    const subText = isSingleDay && item.note ? item.note : `建议游玩 ${spot.stayDuration.replace('建议 ', '')}`;

    return `
      <li class="tl-item kind-spot">
        <div class="tl-meta">
          <span class="tl-time tabular">${item.time || spot.stayDuration.replace('建议 ', '')}</span>
          <span class="tl-meta-right">
            ${!isSingleDay ? `<span class="tl-tag">${spot.category}</span>` : ''}
            ${mapsLink}
          </span>
        </div>
        <button type="button" class="tl-node-btn tl-node-spot ${isSelected ? 'is-selected' : ''}" data-spot-id="${spot.id}">
          <div class="tl-thumb-wrap">
            <img class="tl-thumb" src="${spot.photo}" alt="${spot.name}" width="128" height="96" ${imgAttrs} />
          </div>
          <div class="tl-spot-body">
            <span class="tl-spot-title">${spot.name}</span>
            <span class="tl-spot-sub ${isSingleDay ? 'is-expanded' : ''}">${subText}</span>
          </div>
          <span class="tl-chevron" aria-hidden="true">›</span>
        </button>
      </li>
    `;
  }

  // 3. 住宿节点（融入同一时间轴末端，统一视觉语言）
  if (item.stayId) {
    const stay = stayById.get(item.stayId);
    if (!stay) return '';
    const isSelected = state.selectedEntity?.type === 'stay' && state.selectedEntity.id === stay.id;
    const noteLine = isSingleDay && item.note ? `<div class="tl-sub">${item.note}</div>` : '';
    return `
      <li class="tl-item kind-stay">
        <div class="tl-meta">
          <span class="tl-time tabular">${item.time || '当晚下榻'}</span>
          <span class="tl-meta-right">
            <span class="tl-price tabular">${formatRmb(stay.pricePerPersonRmb)}/人</span>
          </span>
        </div>
        <button type="button" class="tl-node-btn tl-node-stay ${isSelected ? 'is-selected' : ''}" data-stay-id="${stay.id}">
          <div class="tl-title-row">
            <span class="tl-ico" aria-hidden="true">♨️</span>
            <span class="tl-title">${stay.name.split(' / ')[0]}</span>
          </div>
          ${noteLine}
        </button>
      </li>
    `;
  }

  // 4. 餐食/自由活动节点（仅单日模式展开展示，避免总览冗长）
  if (!isSingleDay) return '';
  return `
    <li class="tl-item kind-meal">
      <div class="tl-meta">
        <span class="tl-time tabular">${item.time}</span>
      </div>
      <div class="tl-node-note">${item.title}</div>
    </li>
  `;
}

function buildFallbackDayItems(d) {
  const items = [];
  d.transitIds.forEach((tid) => items.push({ transitId: tid }));
  d.spots.forEach((s) => {
    const isAirportDup =
      d.transitIds.length > 0 && (s.category === '交通枢纽' || s.category === '返程体验');
    if (!isAirportDup) {
      items.push({ spotId: s.id });
    }
  });
  if (d.stayId) items.push({ stayId: d.stayId, time: '当晚下榻' });
  return items;
}

function renderTimeline() {
  const container = document.getElementById('timeline-scroll');
  const isSingleDay = state.selectedDay !== 'all';
  const daysToRender = isSingleDay
    ? currentRoute.days.filter((d) => d.day === state.selectedDay)
    : currentRoute.days;

  container.innerHTML = daysToRender
    .map((d) => {
      const customSchedule = ROUTE_SCHEDULES[currentRoute.id]?.[d.day];
      const items = customSchedule || buildFallbackDayItems(d);
      const streamHtml = items
        .map((it, idx) => renderUnifiedStreamItem(it, d, idx, isSingleDay))
        .filter(Boolean)
        .join('');

      const hasExtraDetails =
        !isSingleDay &&
        Boolean(customSchedule) &&
        customSchedule.some((it) => it.kind === 'meal' || it.note || it.transitId);

      const footerLink = hasExtraDetails
        ? `<button type="button" class="day-expand-link" data-open-day="${d.day}">查看 D${d.day} 完整步程与餐食时刻 →</button>`
        : '';

      const dayStat = currentRoute.intensity?.days?.find((x) => x.day === d.day);
      const pacePill = dayStat
        ? `<span class="day-pace-chip is-${dayStat.fatigueLevel}" title="强度分 ${dayStat.fatigueScore} · 步行约 ${dayStat.walkKm}km${dayStat.transitHours > 0 ? ` · 交通 ${dayStat.transitHours}h` : ''}">${dayStat.fatigueLevel === 'high' ? '偏累' : dayStat.fatigueLevel === 'moderate' ? '适中' : '轻松'}</span>`
        : '';

      return `
        <section class="day-block" data-day-block="${d.day}">
          <div class="day-header-bar" data-select-day="${d.day}" role="button" tabindex="0">
            <div class="day-header-left">
              <span class="day-num-dot" style="background:${d.themeColor}">D${d.day}</span>
              <span class="day-header-city">${d.city}</span>
              ${pacePill}
            </div>
            <span class="day-header-date">${d.date.split(' · ')[0]} · ${d.lunar}</span>
          </div>
          <ol class="tl-stream">${streamHtml}</ol>
          ${footerLink}
        </section>
      `;
    })
    .join('');

  container.querySelectorAll('[data-select-day]').forEach((el) => {
    const activate = () => {
      const targetDay = Number(el.dataset.selectDay);
      selectDay(state.selectedDay === targetDay ? 'all' : targetDay);
    };
    el.addEventListener('click', activate);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activate();
      }
    });
  });

  container.querySelectorAll('[data-open-day]').forEach((el) => {
    el.addEventListener('click', () => selectDay(Number(el.dataset.openDay)));
  });

  container.querySelectorAll('[data-spot-id]').forEach((el) => {
    el.addEventListener('click', () => selectSpot(el.dataset.spotId, { scrollList: false, flyTo: true }));
  });

  container.querySelectorAll('[data-transit-id]').forEach((el) => {
    el.addEventListener('click', () => selectTransit(el.dataset.transitId, { scrollList: false, fitMap: true }));
  });

  container.querySelectorAll('[data-stay-id]').forEach((el) => {
    el.addEventListener('click', () => selectStay(el.dataset.stayId, { fitMap: true }));
  });
}

// ============================================================================
// 选中交互
// ============================================================================
function selectDay(dayNum) {
  state.selectedDay = dayNum;
  if (!state.userPickedBasemap) {
    setBasemap(dayNum === 'all' ? 'clean' : 'gsi');
  }
  renderDayStrip();
  renderSidebarSummary();
  renderTimeline();
  renderMapFeatures();
  fitMapToDay(dayNum);

  if (dayNum !== 'all') {
    const dayObj = currentRoute.days.find((d) => d.day === dayNum);
    if (dayObj && dayObj.spots[0]) {
      renderSpotlightSpot(spotById.get(dayObj.spots[0].id));
    }
  } else {
    hideSpotlight();
  }
}

function selectSpot(spotId, { scrollList = false, flyTo = true } = {}) {
  const spot = spotById.get(spotId);
  if (!spot) return;

  state.selectedEntity = { type: 'spot', id: spotId };
  renderMapFeatures();
  highlightSidebarCard(`[data-spot-id="${spotId}"]`, scrollList);
  renderSpotlightSpot(spot);

  if (flyTo) {
    if (state.mapEngine === '3d' && map3d) {
      map3d.flyToLatLng(spot.coords, { zoom: 14.4, pitch: 60, bearing: -14, duration: 1000 });
    } else if (map) {
      map.flyTo(spot.coords, Math.max(map.getZoom(), 11.5), { duration: 0.85 });
    }
  }
}

function selectTransit(segId, { scrollList = false, fitMap = true } = {}) {
  const seg = transitById.get(segId);
  if (!seg) return;

  state.selectedEntity = { type: 'transit', id: segId };
  renderMapFeatures();
  highlightSidebarCard(`[data-transit-id="${segId}"]`, scrollList);
  renderSpotlightTransit(seg);

  if (fitMap) {
    if (state.mapEngine === '3d' && map3d) {
      map3d.fitPointsLatLng(getSegPath(seg), { pitch: 56, bearing: -10, padding: 88, maxZoom: 12, duration: 950 });
    } else if (map) {
      map.flyToBounds(L.latLngBounds(getSegPath(seg)), { padding: [76, 76], maxZoom: 11, duration: 0.85 });
    }
  }
}

function selectStay(stayId, { fitMap = true, showRings = false } = {}) {
  const stay = stayById.get(stayId);
  if (!stay) return;

  if (showRings && !state.showWalkRings) {
    state.showWalkRings = true;
    const chk = document.getElementById('toggle-walk-rings');
    if (chk) chk.checked = true;
    if (map3d) map3d.setWalkRingsEnabled(true);
  }

  state.selectedEntity = { type: 'stay', id: stayId };
  renderMapFeatures();
  renderSpotlightStay(stay);

  if (fitMap) {
    if (state.mapEngine === '3d' && map3d) {
      map3d.flyToLatLng(stay.coords, { zoom: 15.2, pitch: 62, bearing: -18, duration: 1000 });
    } else if (map) {
      map.flyTo(stay.coords, 14, { duration: 0.85 });
    }
  }
}

function selectDining(diningId, { flyTo = true } = {}) {
  const dn = diningById.get(diningId);
  if (!dn) return;

  state.selectedEntity = { type: 'dining', id: diningId };
  renderMapFeatures();
  renderSpotlightDining(dn);

  if (flyTo && dn.coords) {
    if (state.mapEngine === '3d' && map3d) {
      map3d.flyToLatLng(dn.coords, { zoom: 15.4, pitch: 58, bearing: -12, duration: 950 });
    } else if (map) {
      map.flyTo(dn.coords, 15, { duration: 0.85 });
    }
  }
}

function highlightSidebarCard(selector, scrollIntoView) {
  document.querySelectorAll('.tl-node-btn.is-selected').forEach((el) => {
    el.classList.remove('is-selected');
  });
  const target = document.querySelector(selector);
  if (target) {
    target.classList.add('is-selected');
    if (scrollIntoView) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
}

// ============================================================================
// 悬浮详情卡 & 原生灯箱
// ============================================================================
function hideSpotlight() {
  document.getElementById('spotlight-card').hidden = true;
}

function renderSpotlightSpot(spot) {
  if (!spot) return;
  const card = document.getElementById('spotlight-card');
  card.hidden = false;
  card.innerHTML = `
    <div class="spotlight-hero">
      <img src="${spot.photo}" alt="${spot.name}" />
      <button type="button" class="spotlight-close" id="btn-close-spotlight" aria-label="关闭详情">✕</button>
      <span class="spotlight-badge-overlay">Day ${spot.day} · ${spot.dayLunar} · ${spot.category}</span>
    </div>
    <div class="spotlight-body">
      <h3 class="spotlight-title">${spot.name}</h3>
      <p class="spotlight-jp">${spot.jpName} · ${spot.stayDuration}</p>
      ${buildSpotGuideHtml(spot, true)}
      <p class="spotlight-summary">${spot.summary}</p>
      <div class="spotlight-tip"><strong>避坑贴士：</strong>${spot.guide?.pitfalls || spot.tips}</div>
      <div class="spotlight-actions">
        <button type="button" class="btn-outline" id="btn-open-lightbox">深度攻略 &amp; 机位</button>
        <a class="btn-outline btn-gmaps" href="${getSpotMapsUrl(spot)}" target="_blank" rel="noopener noreferrer">Google 导航 ↗</a>
        <button type="button" class="btn-outline" id="btn-focus-day">Day ${spot.day}</button>
      </div>
    </div>
  `;

  card.querySelector('#btn-close-spotlight').addEventListener('click', hideSpotlight);
  card.querySelector('#btn-open-lightbox').addEventListener('click', () => openLightbox(spot.id));
  card.querySelector('#btn-focus-day').addEventListener('click', () => selectDay(spot.day));
}

function renderSpotlightTransit(seg) {
  const modeInfo = TRANSPORT_MODES[seg.mode] || TRANSPORT_MODES.rail;
  const photo =
    seg.mode === 'shinkansen'
      ? './assets/photos/shinkansen.jpg'
      : seg.mode === 'scenicRail'
        ? './assets/photos/hida_train.jpg'
        : seg.mode === 'bus'
          ? './assets/photos/shirakawago_snow.jpg'
          : './assets/photos/nankai_rapit.jpg';

  const d2d = DOOR_TO_DOOR_DATA[seg.id];
  const ex = seg.extras || {};
  const pathMeta = ex.pathMeta || getPathMeta(seg);
  const gmapsUrl = getTransitMapsUrl(seg);
  const card = document.getElementById('spotlight-card');
  card.hidden = false;
  card.innerHTML = `
    <div class="spotlight-hero">
      <img src="${photo}" alt="${seg.lineName}" />
      <button type="button" class="spotlight-close" id="btn-close-spotlight" aria-label="关闭详情">✕</button>
      <span class="spotlight-badge-overlay">Day ${seg.day} · ${d2d ? d2d.doorDuration : `${seg.distanceKm} km · ${seg.duration}`}</span>
    </div>
    <div class="spotlight-body">
      <h3 class="spotlight-title">${seg.fromName} → ${seg.toName}</h3>
      <p class="spotlight-jp">${seg.lineName.replace(/[·•]\s*门到门\s*[^）)]+/g, '').trim()}</p>
      <div class="summary-stats" style="margin:0 0 8px;">
        <span class="stat-chip tabular">${modeInfo.icon} ${seg.distanceKm} km · ${d2d ? d2d.doorDuration : seg.duration}</span>
        <span class="stat-chip tabular">约 ${formatRmb(seg.costRmb)}/人</span>
      </div>
      <p class="spotlight-summary">${seg.scenicNote}</p>
      ${
        d2d
          ? `<details class="stay-more-details" style="margin-bottom:8px;">
              <summary class="stay-more-summary"><span>门到门步程（${d2d.steps.length} 步）与座位 / 末班</span><span class="stay-more-chev">▾</span></summary>
              <div class="stay-more-body">
                ${buildDoorToDoorStepsHtml(d2d, true)}
                <div class="stay-fact-row"><span class="stay-fact-lbl">座位</span><span class="stay-fact-val">${ex.seatTip || seg.bookingNote}</span></div>
                <div class="stay-fact-row"><span class="stay-fact-lbl">末班</span><span class="stay-fact-val">${ex.lastService || '请复核当日时刻'}</span></div>
              </div>
            </details>`
          : `<div class="spotlight-tip">${ex.seatTip || seg.bookingNote}</div>`
      }
      <div class="spotlight-actions">
        ${!seg.isFlight ? `<a class="btn-outline btn-gmaps" href="${gmapsUrl}" target="_blank" rel="noopener noreferrer">Google 路线 ↗</a>` : ''}
        <button type="button" class="btn-outline" id="btn-goto-transit-tab">交通出行详情</button>
      </div>
    </div>
  `;

  card.querySelector('#btn-close-spotlight').addEventListener('click', hideSpotlight);
  card.querySelector('#btn-goto-transit-tab').addEventListener('click', () => switchView('transit'));
}

function renderSpotlightStay(stay) {
  const d = stay.details || {};
  const card = document.getElementById('spotlight-card');
  card.hidden = false;
  card.innerHTML = `
    <div class="spotlight-hero">
      <img src="${stay.photo}" alt="${stay.name}" />
      <button type="button" class="spotlight-close" id="btn-close-spotlight" aria-label="关闭详情">✕</button>
      <span class="spotlight-badge-overlay">住 ${stay.nights} 晚 · ${stay.dates}</span>
    </div>
    <div class="spotlight-body">
      <h3 class="spotlight-title">${stay.name}</h3>
      <p class="spotlight-jp">${stay.jpName} · ${stay.city}</p>
      <div class="stay-tags" style="margin-bottom:8px;">
        ${(stay.tags || [])
          .map(
            (t) =>
              `<span class="tag-pill ${/温泉|私汤|一泊|连住/.test(t) ? 'is-onsen' : ''}">${t}</span>`
          )
          .join('')}
      </div>
      <p class="spotlight-summary">${stay.highlight}</p>
      <div class="spotlight-tip">
        <strong>参考房费与税费：</strong>双人间 ${formatRmb(stay.pricePerRoomRmb)}/晚（<strong>人均 ${formatRmb(stay.pricePerPersonRmb)}/晚</strong>）。${d.roomSpec || ''}；${d.extraTaxes || ''}
      </div>
      <div class="spotlight-actions">
        <button type="button" class="btn-outline" id="btn-toggle-stay-rings">${state.showWalkRings ? '隐藏步行圈' : '显示步行圈'}</button>
        <a class="btn-outline btn-gmaps" href="${buildGoogleMapsPlaceUrl(stay.jpName || stay.name)}" target="_blank" rel="noopener noreferrer">Google 地图 ↗</a>
        <button type="button" class="btn-outline" id="btn-goto-stays-tab">住宿美食详评</button>
      </div>
    </div>
  `;

  card.querySelector('#btn-close-spotlight').addEventListener('click', hideSpotlight);
  card.querySelector('#btn-goto-stays-tab').addEventListener('click', () => switchView('stays'));
  card.querySelector('#btn-toggle-stay-rings').addEventListener('click', () => {
    setWalkRingsEnabled(!state.showWalkRings);
    renderSpotlightStay(stay);
  });
}

function renderSpotlightDining(dn) {
  const card = document.getElementById('spotlight-card');
  card.hidden = false;
  card.innerHTML = `
    <div class="spotlight-hero">
      <img src="${dn.photo}" alt="${dn.name}" />
      <button type="button" class="spotlight-close" id="btn-close-spotlight" aria-label="关闭详情">✕</button>
      <span class="spotlight-badge-overlay">🍽 ${dn.category}</span>
    </div>
    <div class="spotlight-body">
      <h3 class="spotlight-title">${dn.name}</h3>
      <p class="spotlight-jp">${dn.jpName} · 人均约 ${formatRmb(dn.priceRmb)} (${dn.priceLocal})</p>
      <div class="dining-dishes" style="margin-bottom:8px;">
        ${(dn.signatureDishes || []).map((s) => `<span class="dish-pill">🍽 ${s}</span>`).join('')}
      </div>
      <p class="spotlight-summary"><strong>顺路动线：</strong>${dn.routeFit}</p>
      <div class="spotlight-tip">
        <strong>营业与排队：</strong>${dn.openHours} · ${dn.queueLevel}（${dn.reservationNote}）。<br/>
        <strong>备选：</strong>${dn.backup}
      </div>
      <div class="spotlight-actions">
        <a class="btn-outline btn-gmaps" href="${buildGoogleMapsPlaceUrl(dn.jpName || dn.name)}" target="_blank" rel="noopener noreferrer">Google 导航 ↗</a>
        <button type="button" class="btn-outline" id="btn-goto-dining-tab">全部沿线餐厅</button>
      </div>
    </div>
  `;

  card.querySelector('#btn-close-spotlight').addEventListener('click', hideSpotlight);
  card.querySelector('#btn-goto-dining-tab').addEventListener('click', () => switchView('stays'));
}

function openLightbox(spotId) {
  const dialog = document.getElementById('spot-lightbox');
  renderLightboxContent(spotId);
  if (!dialog.open) dialog.showModal();
}

function renderLightboxContent(spotId) {
  const idx = allSpots.findIndex((s) => s.id === spotId);
  if (idx === -1) return;
  const spot = allSpots[idx];
  const prevSpot = allSpots[(idx - 1 + allSpots.length) % allSpots.length];
  const nextSpot = allSpots[(idx + 1) % allSpots.length];

  const body = document.getElementById('lightbox-body');
  body.innerHTML = `
    <div class="dialog-media">
      <img src="${spot.photo}" alt="${spot.name}" />
    </div>
    <div class="dialog-content">
      <div class="dialog-head">
        <div>
          <span class="lunar-tag">Day ${spot.day} · ${spot.dayDate} · ${spot.dayLunar}</span>
          <h1 id="lightbox-title" style="margin-top:6px;">${spot.name}</h1>
          <p class="spotlight-jp" style="margin-bottom:0;">${spot.jpName}</p>
        </div>
        <form method="dialog">
          <button type="submit" class="dialog-close-btn" aria-label="关闭大图窗口" autofocus>✕</button>
        </form>
      </div>
      <div class="summary-stats">
        <span class="stat-chip">${spot.dayCity}</span>
        <span class="stat-chip">${spot.category}</span>
        <span class="stat-chip">${spot.stayDuration}</span>
      </div>
      <p class="spotlight-summary">${spot.summary}</p>
      ${buildSpotGuideHtml(spot, false)}
      <div class="dialog-nav-bar">
        <button type="button" class="btn-outline" id="lb-prev">← ${prevSpot.name.split(' · ')[0]}</button>
        <button type="button" class="btn-outline" id="lb-next">${nextSpot.name.split(' · ')[0]} →</button>
      </div>
    </div>
  `;

  body.querySelector('#lb-prev').addEventListener('click', () => {
    renderLightboxContent(prevSpot.id);
    selectSpot(prevSpot.id, { scrollList: true, flyTo: true });
  });
  body.querySelector('#lb-next').addEventListener('click', () => {
    renderLightboxContent(nextSpot.id);
    selectSpot(nextSpot.id, { scrollList: true, flyTo: true });
  });
}

function setWalkRingsEnabled(enabled) {
  state.showWalkRings = Boolean(enabled);
  const chk = document.getElementById('toggle-walk-rings');
  if (chk) chk.checked = state.showWalkRings;
  if (map3d) map3d.setWalkRingsEnabled(state.showWalkRings);
  renderMapFeatures();
}

function setDiningEnabled(enabled) {
  state.showDining = Boolean(enabled);
  const chk = document.getElementById('toggle-dining');
  if (chk) chk.checked = state.showDining;
  if (map3d) map3d.setDiningEnabled(state.showDining);
  renderMapFeatures();
}

function setLightingMode(mode) {
  state.lightingMode = mode;
  document.querySelectorAll('.light-opt').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.light === mode);
  });
  if (map3d) map3d.setLightingMode(mode);
}

// ============================================================================
// 交互式路线海拔剖面抽屉（点击任意节点直接飞抵 3D/2D 地图对应景点）
// ============================================================================
function renderElevationDrawer() {
  const drawer = document.getElementById('elevation-drawer');
  if (!drawer || !currentRoute) return;

  const profile = buildElevationProfile(currentRoute);
  const nodes = profile.nodes || [];
  if (!nodes.length) {
    drawer.innerHTML = '';
    return;
  }

  const W = 520;
  const H = 104;
  const padL = 28;
  const padR = 22;
  const padT = 18;
  const padB = 22;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const maxE = Math.max(profile.maxElev, 200);

  const pts = nodes.map((n, i) => {
    const x = padL + (nodes.length === 1 ? innerW / 2 : (i / (nodes.length - 1)) * innerW);
    const y = padT + innerH - (n.elevationM / maxE) * innerH;
    return { ...n, x, y };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${(padT + innerH).toFixed(1)} L${pts[0].x.toFixed(1)},${(padT + innerH).toFixed(1)} Z`;

  const dotsSvg = pts
    .map(
      (p) => `
        <g class="elev-node" data-elev-spot="${p.id}" data-elev-day="${p.day}" tabindex="0" role="button" aria-label="Day ${p.day} ${p.name} 海拔约 ${p.elevationM} 米">
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" class="elev-dot" />
          <text x="${p.x.toFixed(1)}" y="${(padT + innerH + 14).toFixed(1)}" text-anchor="middle" class="elev-day-lbl">D${p.day}</text>
          <text x="${p.x.toFixed(1)}" y="${Math.max(11, p.y - 8).toFixed(1)}" text-anchor="middle" class="elev-val-lbl">${p.elevationM}m</text>
        </g>
      `
    )
    .join('');

  drawer.innerHTML = `
    <div class="elev-head">
      <div class="elev-title">
        <strong>⛰ 全程海拔与徒步起伏剖面</strong>
        <span class="tabular">最高 ${profile.highestNode ? `${profile.highestNode.name} ~${profile.maxElev}m` : `${profile.maxElev}m`} · 沿线累计爬升 ~${profile.totalClimbM}m</span>
      </div>
      <button type="button" class="elev-close-btn" id="btn-elev-close" aria-label="收起海拔剖面">✕</button>
    </div>
    <svg class="elev-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="行程海拔起伏折线图">
      <defs>
        <linearGradient id="elevAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2B5B6C" stop-opacity="0.32" />
          <stop offset="100%" stop-color="#2B5B6C" stop-opacity="0.02" />
        </linearGradient>
      </defs>
      <line x1="${padL}" y1="${padT + innerH}" x2="${W - padR}" y2="${padT + innerH}" stroke="rgba(26,28,31,0.12)" stroke-width="1" />
      <path d="${areaPath}" fill="url(#elevAreaGrad)" />
      <path d="${linePath}" fill="none" stroke="#2B5B6C" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" />
      ${dotsSvg}
    </svg>
    <div class="elev-foot">点击任意节点飞抵 3D 视角 · ${profile.note}</div>
  `;

  drawer.querySelector('#btn-elev-close')?.addEventListener('click', () => toggleElevationDrawer(false));
  drawer.querySelectorAll('[data-elev-spot]').forEach((g) => {
    const jump = () => {
      const spId = g.dataset.elevSpot;
      if (spotById.has(spId)) {
        selectSpot(spId, { scrollList: true, flyTo: true });
      }
    };
    g.addEventListener('click', jump);
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        jump();
      }
    });
  });
}

function toggleElevationDrawer(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !state.showElevation;
  state.showElevation = next;
  const drawer = document.getElementById('elevation-drawer');
  const btn = document.getElementById('btn-elevation-toggle');
  if (drawer) drawer.hidden = !next;
  if (btn) {
    btn.classList.toggle('is-active', next);
    btn.setAttribute('aria-expanded', String(next));
  }
}

// ============================================================================
// 动态路线漫游演示（3D 模式：真实沿线低空飞行漫游；2D 模式：原版逐日漫游）
// ============================================================================
function startTour() {
  switchView('explore');
  toggleElevationDrawer(false);
  state.tourActive = true;
  state.tourPlaying = true;
  state.tourIndex = 0;

  const btn = document.getElementById('btn-tour-toggle');
  btn.classList.add('is-playing');
  btn.innerHTML = '<span class="btn-ico">■</span><span>停止漫游</span>';

  document.getElementById('tour-hud').hidden = false;
  document.getElementById('map-stage')?.classList.add('is-touring');
  document.getElementById('tour-playpause').textContent = '❚❚';

  const progressRow = document.getElementById('tour-progress-row');
  const speedBtn = document.getElementById('tour-speed');

  if (state.mapEngine === '3d' && map3d) {
    hideSpotlight();
    if (progressRow) progressRow.hidden = false;
    if (speedBtn) {
      speedBtn.hidden = false;
      speedBtn.textContent = `${state.tourSpeed}x`;
    }
    const launch3DTour = () => {
      if (!state.tourActive) return;
      map3d.setTourSpeed(state.tourSpeed);
      map3d.startTour(build3DRenderPayload(), (info) => {
        const hudEl = document.getElementById('tour-hud');
        const slider = document.getElementById('tour-progress');
        const kmEl = document.getElementById('tour-km-label');
        if (slider && !slider.dataset.dragging) {
          slider.value = String(Math.round(info.progress * 1000));
        }
        document.getElementById('tour-playpause').textContent = info.playing ? '❚❚' : '▶';
        state.tourPlaying = info.playing;

        const sc = info.showcase;
        hudEl?.classList.toggle('is-showcase', Boolean(sc));

        if (sc) {
          if (kmEl) {
            kmEl.textContent = sc.statusText || `${Math.round(info.km)} / ${Math.round(info.totalKm)} km`;
          }
          if (info.segChanged || info.dayChanged) {
            document.getElementById('tour-step-badge').textContent = sc.badge;
            document.getElementById('tour-step-title').textContent = sc.title;
            document.getElementById('tour-step-sub').textContent = sc.sub;

            // 同步高亮并滚动左侧时间轴到当前正在地图上展示的景点 / 酒店 / 日期
            if (sc.spotId) {
              highlightSidebarCard(`[data-spot-id="${sc.spotId}"]`, true);
            } else if (sc.stayId) {
              highlightSidebarCard(`[data-stay-id="${sc.stayId}"]`, true);
            } else {
              highlightSidebarCard(`[data-day="${sc.day}"]`, true);
            }
          }
          return;
        }

        if (kmEl) {
          const durSuffix = info.durationLabel ? ` · 本段 ${info.durationLabel}` : '';
          kmEl.textContent = `${Math.round(info.km)} / ${Math.round(info.totalKm)} km${durSuffix}`;
        }

        const dayObj = currentRoute.days.find((d) => d.day === info.day);
        const subEl = document.getElementById('tour-step-sub');
        if (subEl) {
          const nextSub = info.dwellLabel
            ? `✨ ${info.dwellLabel}`
            : dayObj
              ? dayObj.headline
              : '沿日本真实路网 3D 飞行漫游';
          if (subEl.textContent !== nextSub) subEl.textContent = nextSub;
        }

        if (info.segChanged || info.dayChanged) {
          document.getElementById('tour-step-badge').textContent = `Day ${info.day} · ${info.segIdx + 1}/${info.totalSegs}`;
          document.getElementById('tour-step-title').textContent = `${info.icon} ${info.fromName.replace('国际机场', '').replace('站', '')} → ${info.toName.replace('国际机场', '').replace('站', '')}`;
          highlightSidebarCard(`[data-transit-id="${info.segId}"]`, true);
        }
      });
    };

    if (map3d.ready) {
      launch3DTour();
    } else {
      const waitReady = setInterval(() => {
        if (!state.tourActive) {
          clearInterval(waitReady);
          return;
        }
        if (map3d.ready) {
          clearInterval(waitReady);
          launch3DTour();
        }
      }, 150);
    }
    return;
  }

  // 2D 平面版原版逐日漫游
  if (progressRow) progressRow.hidden = true;
  if (speedBtn) speedBtn.hidden = true;
  runTourStep(0);
  scheduleNextTourStep();
}

function stopTour() {
  state.tourActive = false;
  state.tourPlaying = false;
  if (state.tourTimer) {
    clearTimeout(state.tourTimer);
    state.tourTimer = null;
  }
  if (map3d) {
    map3d.stopTour();
  }
  const btn = document.getElementById('btn-tour-toggle');
  btn.classList.remove('is-playing');
  btn.innerHTML = '<span class="btn-ico">▶</span><span>路线漫游</span>';
  document.getElementById('tour-hud').hidden = true;
  document.getElementById('tour-hud')?.classList.remove('is-showcase');
  document.getElementById('map-stage')?.classList.remove('is-touring');
}

function runTourStep(index) {
  const days = currentRoute.days;
  const safeIdx = ((index % days.length) + days.length) % days.length;
  state.tourIndex = safeIdx;
  const dayObj = days[safeIdx];

  selectDay(dayObj.day);
  document.getElementById('tour-step-badge').textContent = `Day ${dayObj.day} / ${days.length}`;
  document.getElementById('tour-step-title').textContent = `Day ${dayObj.day} · ${dayObj.city}（${dayObj.lunar}）`;
  document.getElementById('tour-step-sub').textContent = dayObj.headline;
  document.getElementById('tour-playpause').textContent = state.tourPlaying ? '❚❚' : '▶';
}

function scheduleNextTourStep() {
  if (state.tourTimer) clearTimeout(state.tourTimer);
  if (!state.tourActive || !state.tourPlaying) return;
  state.tourTimer = setTimeout(() => {
    if (state.tourIndex < currentRoute.days.length - 1) {
      runTourStep(state.tourIndex + 1);
      scheduleNextTourStep();
    } else {
      state.tourPlaying = false;
      document.getElementById('tour-playpause').textContent = '▶';
    }
  }, 4200);
}

// ============================================================================
// 模块化五大内容视图（对接 js/views.js：旅行概览 / 交通出行 / 住宿美食 / 旅行预算 / 行前准备）
// ============================================================================
function renderOverviewView() {
  const root = document.getElementById('overview-content');
  if (!root) return;
  renderOverviewModule(root, {
    route: currentRoute,
    routesMap: ROUTES,
    schedules: ROUTE_SCHEDULES,
    doorToDoor: DOOR_TO_DOOR_DATA,
    buildRouteSwitcherHtml: buildPageRouteSwitcherHtml,
    onSwitchRoute: (id) => switchRoute(id),
    onJumpToDay: (dayNum) => {
      switchView('explore');
      setTimeout(() => selectDay(dayNum), 80);
    },
    onSwitchView: (v) => switchView(v),
  });
}

function renderTransitView() {
  const root = document.getElementById('transit-content');
  if (!root) return;
  renderTransitModule(root, {
    route: currentRoute,
    buildRouteSwitcherHtml: buildPageRouteSwitcherHtml,
    buildDoorToDoorStepsHtml,
    getTransitMapsUrl,
    onLocateTransit: (segId) => {
      switchView('explore');
      selectDay('all');
      setTimeout(() => selectTransit(segId, { scrollList: true, fitMap: true }), 120);
    },
  });
}

function renderStaysView() {
  const root = document.getElementById('stays-content');
  if (!root) return;
  renderStaysDiningModule(root, {
    route: currentRoute,
    buildRouteSwitcherHtml: buildPageRouteSwitcherHtml,
    onLocateStay: (stayId) => {
      switchView('explore');
      setTimeout(() => selectStay(stayId, { fitMap: true, showRings: true }), 120);
    },
    onLocateCoords: (coords, name) => {
      switchView('explore');
      const dn = (currentRoute.dining || []).find((x) => x.name === name);
      if (dn) {
        if (!state.showDining) setDiningEnabled(true);
        setTimeout(() => selectDining(dn.id, { flyTo: true }), 120);
      } else if (coords) {
        setTimeout(() => {
          if (state.mapEngine === '3d' && map3d) {
            map3d.flyToLatLng(coords, { zoom: 15.2, pitch: 58, bearing: -12, duration: 950 });
          } else if (map) {
            map.flyTo(coords, 15, { duration: 0.85 });
          }
        }, 120);
      }
    },
  });
}

function renderBudgetView() {
  const root = document.getElementById('budget-content');
  if (!root) return;
  renderBudgetModule(root, {
    route: currentRoute,
    state,
    buildRouteSwitcherHtml: buildPageRouteSwitcherHtml,
    onTierChange: (tierId) => {
      state.budgetTier = tierId;
      renderBudgetView();
    },
    onPaxChange: (pax) => {
      state.budgetPax = pax;
      renderBudgetView();
    },
    onBudgetChange: (key, patch) => {
      if (!state.budgetOverrides[currentRoute.id]) state.budgetOverrides[currentRoute.id] = {};
      if (!state.budgetOverrides[currentRoute.id][state.budgetTier]) {
        state.budgetOverrides[currentRoute.id][state.budgetTier] = {};
      }
      const prev = state.budgetOverrides[currentRoute.id][state.budgetTier][key] || {};
      state.budgetOverrides[currentRoute.id][state.budgetTier][key] = { ...prev, ...patch };
      saveJsonState('wayfarer3d-budget-v1', state.budgetOverrides);
      renderBudgetView();
    },
    onResetBudget: () => {
      if (state.budgetOverrides[currentRoute.id]) {
        delete state.budgetOverrides[currentRoute.id][state.budgetTier];
        saveJsonState('wayfarer3d-budget-v1', state.budgetOverrides);
      }
      renderBudgetView();
    },
  });
}

function renderPrepView() {
  const root = document.getElementById('prep-content');
  if (!root) return;
  renderPrepModule(root, {
    route: currentRoute,
    state,
    buildRouteSwitcherHtml: buildPageRouteSwitcherHtml,
    onToggleReservation: (resId, checked) => {
      state.reservations[resId] = checked;
      saveJsonState('wayfarer3d-reservations-v1', state.reservations);
      const total = (currentRoute.reservations || []).length;
      const done = (currentRoute.reservations || []).filter((r) => state.reservations[r.id]).length;
      const badge = document.getElementById('res-progress-badge');
      if (badge) badge.textContent = `${done} / ${total} 已完成`;
      const row = root.querySelector(`[data-res-id="${resId}"]`)?.closest('.res-task-row');
      if (row) row.classList.toggle('is-done', checked);
    },
    onToggleChecklist: (chkKey, checked) => {
      state.checklist[chkKey] = checked;
      saveChecklistState();
      const total = (currentRoute.checklist || []).length;
      const done = (currentRoute.checklist || []).filter((c) => state.checklist[`${currentRoute.id}:${c.id}`]).length;
      const badge = document.getElementById('dyn-chk-progress');
      if (badge) badge.textContent = `${done} / ${total} 已完成`;
      const lbl = root.querySelector(`[data-dyn-chk="${chkKey}"]`)?.closest('.checklist-item');
      if (lbl) lbl.classList.toggle('is-done', checked);
    },
  });
}

// ============================================================================
// 全局事件绑定
// ============================================================================
function switchView(viewName) {
  state.activeView = viewName;

  document.querySelectorAll('.view-tab').forEach((btn) => {
    const active = btn.dataset.view === viewName;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  document.querySelectorAll('.view-panel').forEach((panel) => {
    const active = panel.id === `view-${viewName}`;
    panel.hidden = !active;
    panel.classList.toggle('is-active', active);
  });

  if (viewName === 'explore') {
    setTimeout(() => {
      if (map) map.invalidateSize();
      if (map3d) map3d.resize();
      if (state.pendingMapPreset) {
        const preset = state.pendingMapPreset;
        state.pendingMapPreset = null;
        applyMapPreset(preset, false);
      }
    }, 60);
  }
}

function bindGlobalControls() {
  // 顶部路线下拉框开关、外部点击关闭与 Esc 键关闭
  const routeTrigger = document.getElementById('route-dropdown-trigger');
  const routeDropdown = document.getElementById('route-dropdown');
  const routeMenu = document.getElementById('route-dropdown-menu');
  routeTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    setRouteDropdownOpen(routeMenu.hidden);
  });
  document.addEventListener('click', (e) => {
    if (!routeMenu.hidden && !routeDropdown.contains(e.target)) {
      setRouteDropdownOpen(false);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !routeMenu.hidden) {
      setRouteDropdownOpen(false);
      routeTrigger.focus();
    }
  });

  document.querySelectorAll('.view-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  const strip = document.getElementById('day-strip');
  document.getElementById('strip-prev').addEventListener('click', () => {
    strip.scrollBy({ left: -210, behavior: 'smooth' });
  });
  document.getElementById('strip-next').addEventListener('click', () => {
    strip.scrollBy({ left: 210, behavior: 'smooth' });
  });
  strip.addEventListener('scroll', updateStripScrollState, { passive: true });
  window.addEventListener('resize', updateStripScrollState);

  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.selectedDay !== 'all') {
        state.selectedDay = 'all';
        renderDayStrip();
        renderSidebarSummary();
        renderTimeline();
        renderMapFeatures();
      }
      applyMapPreset(btn.dataset.preset, true);
    });
  });

  const layerBtn = document.getElementById('btn-layer-menu');
  const layerPopover = document.getElementById('layer-popover');
  layerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = layerPopover.hidden;
    layerPopover.hidden = !willOpen;
    layerBtn.setAttribute('aria-expanded', String(willOpen));
  });

  document.addEventListener('click', (e) => {
    if (!layerPopover.hidden && !layerPopover.contains(e.target) && e.target !== layerBtn) {
      layerPopover.hidden = true;
      layerBtn.setAttribute('aria-expanded', 'false');
    }
  });

  document.querySelectorAll('.basemap-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.userPickedBasemap = true;
      setBasemap(btn.dataset.basemap);
    });
  });

  document.querySelectorAll('.engine-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setMapEngine(btn.dataset.engine, { animate: true });
    });
  });

  document.getElementById('toggle-3d-terrain')?.addEventListener('change', (e) => {
    if (map3d) map3d.setTerrainEnabled(e.target.checked);
  });

  document.getElementById('toggle-3d-buildings')?.addEventListener('change', (e) => {
    if (map3d) map3d.setBuildingsEnabled(e.target.checked);
  });

  document.getElementById('toggle-labels').addEventListener('change', (e) => {
    state.showLabels = e.target.checked;
    renderMapFeatures();
  });

  document.getElementById('toggle-stays').addEventListener('change', (e) => {
    state.showStays = e.target.checked;
    renderMapFeatures();
  });

  document.getElementById('toggle-walk-rings')?.addEventListener('change', (e) => {
    setWalkRingsEnabled(e.target.checked);
  });

  document.getElementById('toggle-dining')?.addEventListener('change', (e) => {
    setDiningEnabled(e.target.checked);
  });

  document.querySelectorAll('.light-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      setLightingMode(btn.dataset.light);
    });
  });

  document.getElementById('btn-elevation-toggle')?.addEventListener('click', () => {
    toggleElevationDrawer();
  });

  document.getElementById('btn-tour-toggle').addEventListener('click', () => {
    if (state.tourActive) {
      stopTour();
    } else {
      startTour();
    }
  });

  document.getElementById('tour-speed')?.addEventListener('click', (e) => {
    const speeds = [0.5, 1, 2, 4];
    const next = speeds[(speeds.indexOf(state.tourSpeed) + 1) % speeds.length];
    state.tourSpeed = next;
    e.currentTarget.textContent = `${next}x`;
    if (map3d) map3d.setTourSpeed(next);
  });

  const tourSlider = document.getElementById('tour-progress');
  if (tourSlider) {
    tourSlider.addEventListener('pointerdown', () => {
      tourSlider.dataset.dragging = '1';
    });
    tourSlider.addEventListener('pointerup', () => {
      delete tourSlider.dataset.dragging;
    });
    tourSlider.addEventListener('input', (e) => {
      if (state.mapEngine === '3d' && map3d) {
        map3d.seekTourProgress(Number(e.target.value) / 1000);
      }
    });
  }

  document.getElementById('tour-prev').addEventListener('click', () => {
    if (state.mapEngine === '3d' && map3d && state.tourActive) {
      map3d.jumpTourSegment(-1);
    } else {
      runTourStep(state.tourIndex - 1);
      scheduleNextTourStep();
    }
  });

  document.getElementById('tour-next').addEventListener('click', () => {
    if (state.mapEngine === '3d' && map3d && state.tourActive) {
      map3d.jumpTourSegment(1);
    } else {
      runTourStep(state.tourIndex + 1);
      scheduleNextTourStep();
    }
  });

  document.getElementById('tour-playpause').addEventListener('click', () => {
    state.tourPlaying = !state.tourPlaying;
    document.getElementById('tour-playpause').textContent = state.tourPlaying ? '❚❚' : '▶';
    if (state.mapEngine === '3d' && map3d && state.tourActive) {
      map3d.setTourPlaying(state.tourPlaying);
    } else if (state.tourPlaying) {
      scheduleNextTourStep();
    } else if (state.tourTimer) {
      clearTimeout(state.tourTimer);
    }
  });

  document.getElementById('tour-close').addEventListener('click', () => {
    stopTour();
    selectDay('all');
  });

  const workspace = document.querySelector('.explore-workspace');
  workspace.dataset.mobileActive = 'list';
  document.querySelectorAll('.mobile-split-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.mobilePane;
      workspace.dataset.mobileActive = target;
      document.querySelectorAll('.mobile-split-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      if (target === 'map') {
        setTimeout(() => {
          if (map) map.invalidateSize();
          if (map3d) map3d.resize();
        }, 60);
      }
    });
  });

  setupDialogLightDismissFallback();
}

// ============================================================================
// 启动应用
// ============================================================================
function bootstrap() {
  const params = new URLSearchParams(window.location.search);
  const routeParam = params.get('route');
  if (routeParam && ROUTES[routeParam]) {
    state.routeId = routeParam;
  }

  const modeParam = params.get('mode');
  if (modeParam === '2d' || modeParam === '3d') {
    state.mapEngine = modeParam;
  }

  rebuildRouteIndex();
  updateHeaderMeta();
  renderRouteSwitcher();
  renderOverviewView();
  renderDayStrip();
  renderSidebarSummary();
  renderTimeline();
  renderElevationDrawer();
  renderTransitView();
  renderStaysView();
  renderBudgetView();
  renderPrepView();
  initMap();
  bindGlobalControls();
  setMapEngine(state.mapEngine, { animate: false });

  const viewParam = params.get('view');
  const dayParam = params.get('day');
  const fujiParam = params.get('fuji3d');
  const tourParam = params.get('tour');
  if (viewParam && ['overview', 'explore', 'transit', 'stays', 'budget', 'prep'].includes(viewParam)) {
    switchView(viewParam);
  }
  if (dayParam) {
    const n = Number(dayParam);
    if (n >= 1 && n <= currentRoute.days.length) selectDay(n);
  }
  if (fujiParam === '1') {
    const waitF = setInterval(() => {
      if (map3d && map3d.ready) {
        clearInterval(waitF);
        map3d.flyToFuji3D();
      }
    }, 150);
  }
  if (tourParam === '1') {
    setTimeout(() => startTour(), 600);
  }
}

bootstrap();
