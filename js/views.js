/**
 * Wayfarer3D 六大核心模块视图渲染器（模块化、渐进式信息披露、杂志排版质感）
 *
 * 导出：
 * - renderOverviewView()      旅行概览（决策 KPI、强度分布图、多方案对比、气候参考、风险速览）
 * - renderTransitView()       交通出行（门到门接驳、轨道精度标注、末班车/座位/渠道、通票对比、行李策略）
 * - renderStaysDiningView()   住宿美食（住宿区位优劣/房型/税费/备选 + 沿线顺路餐厅推荐与地图定位）
 * - renderBudgetView()        旅行预算（10 项细分、原币/RMB 换算、可编辑自定义金额、预估/已预订/实际状态）
 * - renderPrepView()          行前准备（动态预约任务中心、风险与 Plan B、动态检查清单、旅行实用手册）
 * - renderSpotGuideSection()  渐进式景点深度攻略片段（用于地图浮卡与高清灯箱）
 */

import { TRANSPORT_MODES } from '../data/routesData.js?v=20261209q';
import { buildGoogleMapsPlaceUrl } from '../data/scheduleData.js?v=20261209q';
import { buildDetailedBudget, compareAllRoutes } from './routeIntelligence.js?v=20261209s';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtRmb(v) {
  return `¥${Math.round(Number(v) || 0).toLocaleString('zh-CN')}`;
}

function fmtStars(n) {
  const c = Math.max(1, Math.min(5, Math.round(n || 4)));
  return '★'.repeat(c) + '☆'.repeat(5 - c);
}

function splitToBullets(text, maxItems = 5) {
  const raw = String(text || '').trim();
  if (!raw) return [];
  let parts = [];
  if (/[①②③④⑤]/.test(raw)) {
    parts = raw.split(/[①②③④⑤]/).map((s) => s.trim()).filter(Boolean);
  } else if (/[；;]/.test(raw)) {
    parts = raw.split(/[；;]/).map((s) => s.trim()).filter(Boolean);
  } else {
    parts = raw.split(/(?<=[。！!])\s*/).map((s) => s.trim()).filter(Boolean);
  }
  return parts
    .map((p) => p.replace(/^[\d一二三四五]+[.、:：]\s*/, '').replace(/[；;]+$/, '').trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

function renderBulletList(text, cls = 'clean-bullets', maxItems = 5) {
  const items = splitToBullets(text, maxItems);
  if (!items.length) return '';
  return `<ul class="${cls}">${items.map((it) => `<li>${esc(it)}</li>`).join('')}</ul>`;
}

// ============================================================================
// 模块一：旅行概览（全局决策看板 + 行程强度图 + 多方案横向对比 + 气候 + 风险速览）
// ============================================================================
export function renderOverviewView(root, ctx) {
  const { route, routesMap, schedules, doorToDoor, buildRouteSwitcherHtml, onSwitchRoute, onJumpToDay, onSwitchView } = ctx;
  const m = route.meta;
  const inten = route.intensity;
  const comparisons = compareAllRoutes(routesMap, schedules, doorToDoor);
  const resCount = route.reservations.length;
  const highRisks = route.risks.filter((r) => r.severity === 'high');

  const routeChainHtml = (route.anchors || [])
    .map((a, idx) => `${idx > 0 ? '<span class="chain-arrow" aria-hidden="true">→</span>' : ''}<button type="button" class="chain-node" data-ov-day="${a.day}">${esc(a.label)}</button>`)
    .join('');

  const intensityBarsHtml = inten.days
    .map((d) => {
      const pct = Math.max(18, Math.min(100, d.fatigueScore));
      return `
        <button type="button" class="intensity-col" data-ov-day="${d.day}" title="Day ${d.day} · ${esc(d.city)}：交通 ${d.transitHours}h · 步行约 ${d.walkKm}km · 爬升 ${d.ascentM}m（点击查看当日地图）">
          <div class="intensity-score tabular">${d.fatigueScore}</div>
          <div class="intensity-track">
            <div class="intensity-fill is-${d.fatigueLevel}" style="height:${pct}%"></div>
          </div>
          <div class="intensity-day tabular">D${d.day}</div>
          <div class="intensity-meta tabular">${d.transitHours > 0 ? `${d.transitHours}h车` : `${d.walkKm}km`}</div>
          <span class="flex-dot ${d.flexibility === 'fixed' ? 'is-fixed' : 'is-flex'}" title="${d.flexibility === 'fixed' ? '含固定大交通/指定席' : '同城弹性游玩日'}"></span>
        </button>
      `;
    })
    .join('');

  const compareRowsHtml = comparisons
    .map((c) => {
      const isCur = c.id === route.id;
      return `
        <tr class="${isCur ? 'is-current-row' : ''}" data-compare-route="${esc(c.id)}">
          <td>
            <div class="cmp-name-cell">
              <strong>${esc(c.shortName)}</strong>
              ${isCur ? '<span class="cmp-cur-tag">当前方案</span>' : ''}
            </div>
            <div class="cmp-sub">${esc(c.overviewSummary)}</div>
          </td>
          <td class="tabular">${c.daysCount}天 · ${c.staysCount}宿<span class="cmp-mini">换房 ${c.staySwitches} 次</span></td>
          <td class="tabular">${c.playHours}h<span class="cmp-mini">交通 ${c.transitHours}h</span></td>
          <td class="tabular ${c.maxDayTransitHours >= 5 ? 'is-warn-text' : ''}">${c.maxDayTransitHours}h<span class="cmp-mini">Day ${c.maxDayNum}</span></td>
          <td><span class="pace-pill is-${c.highDaysCount > 0 ? 'moderate' : 'relaxed'}">${esc(c.paceLabel)}${c.highDaysCount ? ` · ${c.highDaysCount}天偏累` : ''}</span></td>
          <td class="tabular"><strong>${fmtRmb(c.budgetPerPersonRmb)}</strong><span class="cmp-mini">参考人均</span></td>
          <td>
            ${isCur ? '<span class="cmp-done-label">正在查看</span>' : `<button type="button" class="btn-outline btn-xs" data-pick-route="${esc(c.id)}">切换查看</button>`}
          </td>
        </tr>
      `;
    })
    .join('');

  const climateCardsHtml = (route.climate || [])
    .map(
      (c) => `
        <article class="climate-card">
          <div class="climate-head">
            <h4>${esc(c.region)}</h4>
            <span class="climate-temp-badge tabular">${esc(c.tempRangeC)}</span>
          </div>
          <ul class="clean-bullets climate-bullets">
            <li>日出日落：${esc(c.sunriseSunset)}</li>
            <li>${esc(c.snowProb)}${c.visibilityNote ? `；${esc(c.visibilityNote)}` : ''}</li>
            <li>穿衣：${esc(c.clothingTip)}</li>
          </ul>
        </article>
      `
    )
    .join('');

  const riskPreviewHtml = (route.risks || [])
    .slice(0, 3)
    .map((rk) => {
      const bullets = splitToBullets(rk.planB, 2);
      return `
        <div class="risk-mini-row">
          <div class="risk-mini-head">
            <span class="risk-sev-dot is-${rk.severity}"></span>
            <strong>${esc(rk.title)}</strong>
          </div>
          <ul class="clean-bullets">${bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
        </div>
      `;
    })
    .join('');

  root.innerHTML = `
    <div class="section-header">
      <div>
        <div class="section-kicker">AI Travel Sandbox · Executive Brief</div>
        <h2 class="section-title">${esc(m.title)}</h2>
        <p class="section-sub">${esc([m.dateRange, m.travelers, m.overviewSummary].filter(Boolean).join(' · '))}。一页看懂行程动线、强度节奏、预算与风险预案。</p>
      </div>
      ${buildRouteSwitcherHtml()}
    </div>

    <div class="overview-chain-bar" aria-label="全程动线脉络">
      <span class="chain-label">全程动线</span>
      <div class="chain-scroll">${routeChainHtml}</div>
      <button type="button" class="btn-primary btn-sm" id="btn-ov-start-tour">▶ 3D 沙盘预演</button>
    </div>

    <div class="kpi-grid kpi-grid-5">
      <div class="kpi-card">
        <div class="kpi-label">参考人均总预算</div>
        <div class="kpi-value tabular">${fmtRmb(m.budgetPerPersonRmb)}</div>
        <div class="kpi-foot">${esc(m.priceCheckedAt || '参考估算')}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">有效游玩 vs 交通</div>
        <div class="kpi-value tabular">${inten.totalPlayHours}h <span class="kpi-muted">/ ${inten.totalTransitHours}h</span></div>
        <div class="kpi-foot">游玩时间占比 ${Math.round((inten.totalPlayHours / Math.max(1, inten.totalPlayHours + inten.totalTransitHours)) * 100)}%</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">换宿与日均步行</div>
        <div class="kpi-value tabular">${route.stays.length} 宿 · ${inten.avgDailyWalkKm}km</div>
        <div class="kpi-foot">全程换房 ${inten.staySwitchCount} 次 · 累计爬升 ~${inten.totalAscentM}m</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">行程节奏评估</div>
        <div class="kpi-value">${esc(inten.overallPaceLabel)}</div>
        <div class="kpi-foot">最长车程 Day ${inten.maxTransitDay.day}（约 ${(inten.maxTransitDay.transitMins / 60).toFixed(1)}h）</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">行前关键事项</div>
        <div class="kpi-value tabular">${resCount} 项预约</div>
        <div class="kpi-foot">${highRisks.length} 项高关注风险已配 Plan B</div>
      </div>
    </div>

    <!-- 行程强度每日分布与连续疲劳检测 -->
    <section class="panel-card">
      <div class="panel-head-row">
        <div>
          <h3 class="panel-title">每日行程强度与疲劳分布</h3>
          <p class="panel-desc">综合交通时长、换乘次数、预计步行与爬升量化评估（0–100）。点击任意柱条可直达「行程地图」对应天。</p>
        </div>
        <div class="intensity-legend">
          <span><i class="i-dot is-relaxed"></i>轻松 (&lt;44)</span>
          <span><i class="i-dot is-moderate"></i>适中 (44–67)</span>
          <span><i class="i-dot is-high"></i>偏高 (&ge;68)</span>
          <span><i class="flex-dot is-fixed"></i>固定跨城日</span>
          <span><i class="flex-dot is-flex"></i>弹性游玩日</span>
        </div>
      </div>
      ${
        inten.consecutiveHighAlerts.length
          ? `<div class="alert-banner is-warn">${inten.consecutiveHighAlerts.map((a) => `⚠️ ${esc(a.message)}`).join('<br/>')}</div>`
          : `<div class="alert-banner is-ok">✓ 全程未出现连续两天高强度堆叠，张弛节奏健康。单日最长移动在 Day ${inten.maxTransitDay.day}（约 ${(inten.maxTransitDay.transitMins / 60).toFixed(1)} 小时），前后均留有温泉/连住缓冲。</div>`
      }
      <div class="intensity-chart" role="list">${intensityBarsHtml}</div>
    </section>

    <!-- 多方案横向决策对比 -->
    <section class="panel-card">
      <div class="panel-head-row">
        <div>
          <h3 class="panel-title">多方案横向决策对比（共 ${comparisons.length} 套方案）</h3>
          <p class="panel-desc">从换宿次数、有效游玩时长、单日最长车程到预算水平一键权衡，点击切换即可在 3D 沙盘中对比预演。</p>
        </div>
      </div>
      <div class="table-scroll">
        <table class="compare-table">
          <thead>
            <tr>
              <th>方案名称与核心亮点</th>
              <th>天数 / 换宿</th>
              <th>游玩 / 交通</th>
              <th>最长单日车程</th>
              <th>节奏评估</th>
              <th>参考预算</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>${compareRowsHtml}</tbody>
        </table>
      </div>
    </section>

    <!-- 气候参考 + 风险预案双栏 -->
    <div class="overview-two-col">
      <section class="panel-card">
        <div class="panel-head-row">
          <div>
            <h3 class="panel-title">气候参考与自然景观窗口</h3>
            <p class="panel-desc">严格区分历史气候统计与临近天气预报——远期日期仅提供历史均值参考，出发前 7 天请接入实时预报复核。</p>
          </div>
        </div>
        <div class="climate-grid">${climateCardsHtml}</div>
      </section>

      <section class="panel-card">
        <div class="panel-head-row">
          <div>
            <h3 class="panel-title">主要风险与 Plan B 速览</h3>
            <p class="panel-desc">提前识别大雪、云雾、抢票售罄与体力透支风险，确保关键节点都有退路。</p>
          </div>
          <button type="button" class="btn-outline btn-xs" id="btn-ov-goto-prep">查看全部预案 &amp; 预约 →</button>
        </div>
        <div class="risk-mini-list">${riskPreviewHtml}</div>
      </section>
    </div>
  `;

  root.querySelectorAll('[data-ov-day]').forEach((el) => {
    el.addEventListener('click', () => onJumpToDay(Number(el.dataset.ovDay)));
  });
  root.querySelectorAll('[data-pick-route]').forEach((el) => {
    el.addEventListener('click', () => onSwitchRoute(el.dataset.pickRoute));
  });
  root.querySelector('#btn-ov-goto-prep')?.addEventListener('click', () => onSwitchView('prep'));
  root.querySelector('#btn-ov-start-tour')?.addEventListener('click', () => {
    onSwitchView('explore');
    document.getElementById('btn-tour-toggle')?.click();
  });
}

// ============================================================================
// 模块三：交通出行（门到门接驳 + 轨道来源标注 + 末班车/座位/购票 + 通票成本对比）
// ============================================================================
export function renderTransitView(root, ctx) {
  const { route, buildRouteSwitcherHtml, buildDoorToDoorStepsHtml, getTransitMapsUrl, onLocateTransit } = ctx;
  const m = route.meta;
  const comfortItems = route.budgetTiers?.comfort?.items || [];
  const flightItem = comfortItems.find((x) => x.key === 'flight');
  const transitItem = comfortItems.find((x) => x.key === 'transit');
  const maxLandKm = Math.max(...route.transit.filter((s) => !s.isFlight).map((s) => s.distanceKm), 165);

  const cleanLineName = (str) =>
    String(str || '')
      .replace(/[·•]\s*门到门\s*[^）)]+/g, '')
      .replace(/\s*（\s*）/g, '')
      .trim();

  const stepIconOf = (type) => {
    if (type === 'walk') return '🚶';
    if (type === 'shinkansen') return '🚄';
    if (type === 'bus') return '🚌';
    if (type === 'flight') return '✈️';
    return '🚆';
  };

  const cardsHtml = route.transit
    .map((seg) => {
      const modeInfo = TRANSPORT_MODES[seg.mode] || TRANSPORT_MODES.rail;
      const d2d = seg.d2d;
      const ex = seg.extras || {};
      const pathMeta = ex.pathMeta || {};
      const gmapsUrl = getTransitMapsUrl(seg);
      const lineClean = cleanLineName(seg.lineName);
      const durationLabel = d2d ? d2d.doorDuration : seg.duration;
      const walkShort = d2d?.walkSummary ? d2d.walkSummary.replace(/^总/, '').replace(/[（(][^）)]*[）)]/g, '').trim() : '';
      const stepCount = d2d?.steps?.length || 0;
      const summaryLabel = stepCount
        ? `门到门步程（${stepCount} 步${walkShort ? ` · ${walkShort}` : ''}）与购票 / 末班参考`
        : '座位建议、购票渠道与值机 / 末班参考';

      const stepsListHtml = stepCount
        ? `
          <ol class="transit-steps-clean">
            ${d2d.steps
              .map(
                (st) => `
                  <li>
                    <span class="ts-ico" aria-hidden="true">${stepIconOf(st.type)}</span>
                    <span class="ts-time tabular">${esc(st.time)}</span>
                    <span class="ts-text">${esc(st.text)}</span>
                  </li>
                `
              )
              .join('')}
          </ol>
          ${d2d.checkedNote ? `<div class="transit-checked-note">${esc(d2d.checkedNote)}</div>` : ''}
        `
        : '';

      const showSeatRow = ex.seatTip && ex.seatTip.trim() !== (seg.scenicNote || '').trim();

      return `
        <article class="transit-full-card transit-card-clean">
          <div class="transit-top-row">
            <div class="transit-title-group">
              <span class="transit-day-chip" style="--mode-color:${modeInfo.color}">Day ${seg.day}</span>
              <span class="transit-mode-ico" aria-hidden="true">${modeInfo.icon}</span>
              <h3 class="transit-route-title">${esc(seg.fromName)} → ${esc(seg.toName)}</h3>
            </div>
            <div class="transit-price-tag tabular">
              <strong>${fmtRmb(seg.costRmb)}</strong><span>/人</span>
            </div>
          </div>

          <div class="transit-mid-row">
            <div class="transit-meta-line">
              <span class="transit-line-name">${esc(lineClean)}</span>
              <span class="transit-dot" aria-hidden="true">·</span>
              <span class="transit-key-metric tabular" style="color:${modeInfo.color}">${seg.distanceKm} km · ${esc(durationLabel)}</span>
              <span class="transit-dot" aria-hidden="true">·</span>
              <span class="transit-scenic-stars" title="沿途窗景推荐度">窗景 ${fmtStars(seg.scenicStars)}</span>
            </div>
            <div class="transit-actions-inline">
              <button type="button" class="btn-outline btn-xs" data-locate-transit="${esc(seg.id)}">地图定位</button>
              ${!seg.isFlight ? `<a class="btn-outline btn-gmaps btn-xs" href="${gmapsUrl}" target="_blank" rel="noopener noreferrer">Google 路线 ↗</a>` : ''}
            </div>
          </div>

          ${seg.scenicNote ? `<p class="transit-brief-note">${esc(seg.scenicNote)}</p>` : ''}

          <details class="transit-more-details">
            <summary class="transit-more-summary">
              <span>${esc(summaryLabel)}</span>
              <span class="stay-more-chev" aria-hidden="true">▾</span>
            </summary>
            <div class="transit-more-body">
              ${stepsListHtml}
              <div class="transit-ops-clean">
                ${showSeatRow ? `<div class="stay-fact-row"><span class="stay-fact-lbl">座位建议</span><span class="stay-fact-val">${esc(ex.seatTip)}</span></div>` : ''}
                ${ex.ticketChannel ? `<div class="stay-fact-row"><span class="stay-fact-lbl">购票渠道</span><span class="stay-fact-val">${esc(ex.ticketChannel)}</span></div>` : ''}
                ${ex.lastService ? `<div class="stay-fact-row"><span class="stay-fact-lbl">末班参考</span><span class="stay-fact-val">${esc(ex.lastService)}</span></div>` : ''}
              </div>
            </div>
          </details>
        </article>
      `;
    })
    .join('');

  const passHtml = route.passComparison
    ? `
      <section class="panel-card">
        <div class="panel-head-row">
          <div>
            <h3 class="panel-title">交通通票 vs 单独购票成本对比</h3>
            <p class="panel-desc">${esc(route.passComparison.recommendation)}</p>
          </div>
        </div>
        <div class="pass-grid">
          ${route.passComparison.options
            .map(
              (opt) => `
                <div class="pass-card ${opt.verdict === 'recommended' ? 'is-best' : ''}">
                  <div class="pass-head">
                    <strong>${esc(opt.name)}</strong>
                    <span class="pass-price tabular">${fmtRmb(opt.totalRmb)}/人</span>
                  </div>
                  <div class="pass-local">${esc(opt.totalLocal)}</div>
                  <ul class="pass-list">
                    ${(opt.pros || []).map((p) => `<li class="is-pro">✓ ${esc(p)}</li>`).join('')}
                    ${(opt.cons || []).map((c) => `<li class="is-con">✕ ${esc(c)}</li>`).join('')}
                  </ul>
                </div>
              `
            )
            .join('')}
        </div>
      </section>
    `
    : '';

  const lug = m.luggageStrategy || {};
  const luggageDesc = lug.desc || m.luggageHighlight || '建议中段山区行程轻装出行，提前通过酒店前台寄送或寄存大件行李。';

  root.innerHTML = `
    <div class="section-header">
      <div>
        <div class="section-kicker">Door-to-Door Mobility &amp; Pass Economics</div>
        <h2 class="section-title">${esc(m.shortName)} · 交通出行与门到门接驳</h2>
        <p class="section-sub">一屏通览全程跨城节奏与预算，点击每段底部可展开站台步行、购票渠道与末班车参考。</p>
        <p class="page-disclaimer">注：公路段采用 OSRM 真实道路轨迹，铁路与航线为地理走廊示意；班次与耗时请以出行当日官方时刻及 Google 地图实时查询为准。</p>
      </div>
      ${buildRouteSwitcherHtml()}
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">境内陆路总里程</div>
        <div class="kpi-value tabular">~${m.japanLandKm} km</div>
        <div class="kpi-foot">累计陆路移动约 ${route.intensity.totalTransitHours} 小时</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">参考往返直飞（含税及行李）</div>
        <div class="kpi-value tabular">${flightItem ? `${fmtRmb(flightItem.rmb)}/人` : '参考报价'}</div>
        <div class="kpi-foot">按季节与提前预订窗口动态浮动</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">全程换酒店次数</div>
        <div class="kpi-value tabular">${route.intensity.staySwitchCount} 次换房</div>
        <div class="kpi-foot">共 ${route.stays.length} 处连住据点，大幅降低搬箱频率</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">境内交通人均预算</div>
        <div class="kpi-value tabular">${transitItem ? fmtRmb(transitItem.rmb) : '¥2,200'}</div>
        <div class="kpi-foot">含城际指定席、周游巴士与行李寄送</div>
      </div>
    </div>

    ${passHtml}

    <div class="transit-list">${cardsHtml}</div>

    <div class="luggage-callout">
      <div>
        <h3>🧳 跨城行李减负方案</h3>
        <p>${esc(luggageDesc)}</p>
      </div>
      <div class="luggage-steps">
        <span><strong>${esc(lug.sendLabel || '前段大城')}</strong> 前台寄大箱</span>
        <span class="luggage-arrow">→</span>
        <span><strong>${esc(lug.lightLabel || '中段山区')}</strong> 轻装双肩包</span>
        <span class="luggage-arrow">→</span>
        <span><strong>${esc(lug.recvLabel || '末段据点')}</strong> 大堂直接领回</span>
      </div>
    </div>
  `;

  root.querySelectorAll('[data-locate-transit]').forEach((btn) => {
    btn.addEventListener('click', () => onLocateTransit(btn.dataset.locateTransit));
  });
}

// ============================================================================
// 模块四：住宿美食（住宿区域分析/房型/税费/备选 + 沿线顺路真实餐厅推荐）
// ============================================================================
export function renderStaysDiningView(root, ctx) {
  const { route, buildRouteSwitcherHtml, onLocateStay, onLocateCoords } = ctx;
  const m = route.meta;
  const totalNights = route.stays.reduce((s, st) => s + st.nights, 0);
  const totalPerPerson = route.stays.reduce((s, st) => s + st.pricePerPersonRmb * st.nights, 0);
  const diningList = route.dining || [];

  const cleanDistrict = (cityStr) =>
    String(cityStr || '')
      .replace(/[（(][^）)]*[）)]/g, '')
      .split('·')[0]
      .trim();

  const cleanShortDates = (dateStr) => {
    const raw = String(dateStr || '');
    const paren = raw.match(/[（(]([^）)]+)[）)]/);
    const core = paren ? paren[1] : raw.replace(/Day\s*\d+(?:[–\-]\d+)?\s*/i, '');
    return core.replace(/\s*(除夕|初[一二三四五六七八九十]|周[一二三四五六日天]|腊月[廿初][一二三四五六七八九十]?)/g, '').trim() || raw;
  };

  const shortPhotoTag = (photoType, fallbackLabel) => {
    if (photoType === 'room') return '房型实景';
    if (photoType === 'hotel_exterior') return '酒店外观';
    if (photoType === 'dish_real') return '菜品实景';
    if (/实景|实拍/.test(fallbackLabel || '') && !/非酒店|非实拍/.test(fallbackLabel || '')) return '实景参考';
    return '区域示意';
  };

  const staysHtml = route.stays
    .map((stay, idx) => {
      const d = stay.details || {};
      const district = cleanDistrict(stay.city);
      const shortDate = cleanShortDates(stay.dates);
      const photoShort = shortPhotoTag(d.photoType, d.photoLabel);
      const rawTags = [...new Set([...(d.facilities || []), ...(stay.tags || [])])]
        .map((t) => String(t).replace(/[（(][^）)]*[）)]/g, '').trim())
        .filter((t) => t && !/连住|不挪窝|实测|¥\d+|拆断|平日/.test(t));
      const unifiedTags = [];
      let charsAcc = 0;
      for (const t of rawTags) {
        const clean = t.length > 9 ? t.slice(0, 8) : t;
        if (unifiedTags.length >= 3) break;
        if (unifiedTags.length >= 2 && charsAcc + clean.length > 17) break;
        unifiedTags.push(clean);
        charsAcc += clean.length;
      }
      const pros = (d.areaPros || []).slice(0, 2);
      const cons = (d.areaCons || []).slice(0, 1);

      return `
        <article class="stay-card stay-card-rich">
          <div class="stay-photo">
            <img src="${esc(stay.photo)}" alt="${esc(stay.name)}" loading="lazy" />
            <span class="stay-night-badge">第 ${idx + 1} 站 · 连住 ${stay.nights} 晚</span>
          </div>
          <div class="stay-body">
            <div class="stay-head-row">
              <div class="stay-head-main">
                <div class="stay-kicker-line">${esc(district)} · ${esc(shortDate)}</div>
                <h3 class="stay-title" title="${esc(stay.name)}">${esc(stay.name)}</h3>
                <div class="stay-en-name" title="${esc(stay.jpName)}">${esc(stay.jpName)}</div>
              </div>
              <div class="stay-price-col">
                <div class="stay-price-main tabular">${fmtRmb(stay.pricePerPersonRmb)}<span>/人/晚</span></div>
                <div class="stay-price-sub tabular">双人间 ${fmtRmb(stay.pricePerRoomRmb)}</div>
              </div>
            </div>

            <div class="stay-tags stay-tags-unified">
              ${unifiedTags.map((t) => `<span class="tag-pill ${/温泉|私汤|洗烘|寄箱|一泊/.test(t) ? 'is-onsen' : ''}">${esc(t)}</span>`).join('')}
            </div>

            <div class="stay-area-box">
              <div class="stay-area-title">选址 · ${esc(d.areaName)}</div>
              <ul class="stay-pros-cons">
                ${pros.map((p) => `<li class="is-pro">${esc(p)}</li>`).join('')}
                ${cons.map((c) => `<li class="is-con">${esc(c)}</li>`).join('')}
              </ul>
            </div>

            <div class="stay-key-facts">
              <div class="stay-fact-row">
                <span class="stay-fact-lbl">房型</span>
                <span class="stay-fact-val">${esc(d.roomSpec)}${d.bedType ? ` · ${esc(d.bedType)}` : ''}</span>
              </div>
              <div class="stay-fact-row">
                <span class="stay-fact-lbl">餐食</span>
                <span class="stay-fact-val">${esc(d.meals)}</span>
              </div>
            </div>

            <details class="stay-more-details">
              <summary class="stay-more-summary">
                <span>预订细则、税费与备选酒店</span>
                <span class="stay-more-chev" aria-hidden="true">▾</span>
              </summary>
              <div class="stay-more-body">
                <div class="stay-fact-row">
                  <span class="stay-fact-lbl">入住退房</span>
                  <span class="stay-fact-val">${esc(d.checkInOut)}</span>
                </div>
                <div class="stay-fact-row">
                  <span class="stay-fact-lbl">取消政策</span>
                  <span class="stay-fact-val">${esc(d.cancelPolicy)}</span>
                </div>
                <div class="stay-fact-row">
                  <span class="stay-fact-lbl">额外税费</span>
                  <span class="stay-fact-val">${esc(d.extraTaxes)}</span>
                </div>
                <div class="stay-fact-row">
                  <span class="stay-fact-lbl">周边配套</span>
                  <span class="stay-fact-val">${esc(d.nearby)}</span>
                </div>
                ${
                  d.backups?.length
                    ? `<div class="stay-fact-row">
                        <span class="stay-fact-lbl">同区备选</span>
                        <span class="stay-fact-val">${esc(d.backups.join(' / '))}</span>
                      </div>`
                    : ''
                }
              </div>
            </details>

            <div class="stay-actions-row is-clean-end">
              <button type="button" class="btn-outline btn-xs" data-locate-stay="${esc(stay.id)}">地图步行圈</button>
              <a class="btn-outline btn-gmaps btn-xs" href="${buildGoogleMapsPlaceUrl(stay.jpName || stay.name)}" target="_blank" rel="noopener noreferrer">Google 地图 ↗</a>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  const diningHtml = diningList
    .map((dn) => {
      return `
        <article class="dining-card">
          <div class="dining-photo">
            <img src="${esc(dn.photo)}" alt="${esc(dn.name)}" loading="lazy" />
            <span class="stay-night-badge">Day ${dn.day || 1} · ${esc(dn.cityKey)}</span>
          </div>
          <div class="dining-body">
            <div class="dining-head">
              <div class="stay-head-main">
                <div class="dining-cat">${esc(dn.category)}</div>
                <h4 class="dining-title" title="${esc(dn.name)}">${esc(dn.name)}</h4>
                <div class="dining-jp" title="${esc(dn.jpName)}">${esc(dn.jpName)}</div>
              </div>
              <div class="dining-price tabular">
                <strong>${fmtRmb(dn.priceRmb)}</strong>
                <span>${esc(dn.priceLocal)}</span>
              </div>
            </div>
            <div class="dining-dishes">
              ${(dn.signatureDishes || []).slice(0, 3).map((s) => `<span class="dish-pill">${esc(s)}</span>`).join('')}
            </div>
            <div class="stay-key-facts">
              <div class="stay-fact-row"><span class="stay-fact-lbl">顺路</span><span class="stay-fact-val">${esc(dn.routeFit)}</span></div>
              <div class="stay-fact-row"><span class="stay-fact-lbl">营业</span><span class="stay-fact-val">${esc(dn.openHours)}</span></div>
            </div>
            <details class="stay-more-details">
              <summary class="stay-more-summary">
                <span>排队预约与备选餐厅</span>
                <span class="stay-more-chev" aria-hidden="true">▾</span>
              </summary>
              <div class="stay-more-body">
                <div class="stay-fact-row"><span class="stay-fact-lbl">排队预约</span><span class="stay-fact-val">${esc(dn.queueLevel)} · ${esc(dn.reservationNote)}</span></div>
                <div class="stay-fact-row"><span class="stay-fact-lbl">备选餐厅</span><span class="stay-fact-val">${esc(dn.backup)}</span></div>
              </div>
            </details>
            <div class="stay-actions-row is-clean-end">
              <button type="button" class="btn-outline btn-xs" data-locate-dining="${esc(dn.id)}">地图定位</button>
              ${dn.reservationUrl && dn.reservationUrl !== '#' ? `<a class="btn-outline btn-gmaps btn-xs" href="${esc(dn.reservationUrl)}" target="_blank" rel="noopener noreferrer">官网/预约 ↗</a>` : ''}
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  root.innerHTML = `
    <div class="section-header">
      <div>
        <div class="section-kicker">Stays, Districts &amp; Curated Dining</div>
        <h2 class="section-title">${esc(m.shortName)} · 住宿区位与沿线美食</h2>
        <p class="section-sub">共 ${route.stays.length} 处住宿（${totalNights} 晚人均约 <strong>${fmtRmb(totalPerPerson)}</strong>）与 ${diningList.length} 家顺路高口碑餐厅。</p>
        <p class="page-disclaimer">注：部分住宿与餐厅配图为周边街景或代表性菜品示意，非酒店房型实拍，具体房型与价格请以预订页实时房态为准。</p>
      </div>
      ${buildRouteSwitcherHtml()}
    </div>

    <div class="sub-tab-bar" role="tablist" aria-label="住宿与美食筛选">
      <button type="button" class="sub-tab-btn is-active" data-sd-filter="all">全部 (${route.stays.length + diningList.length})</button>
      <button type="button" class="sub-tab-btn" data-sd-filter="stays">下榻住宿 (${route.stays.length})</button>
      <button type="button" class="sub-tab-btn" data-sd-filter="dining">沿线美食 (${diningList.length})</button>
    </div>

    <section id="sd-stays-section">
      <h3 class="subsection-heading">下榻住宿与区位详评</h3>
      <div class="stays-grid">${staysHtml}</div>
    </section>

    <section id="sd-dining-section" style="margin-top:28px;">
      <h3 class="subsection-heading">顺路美食与高口碑餐厅推荐（零绕路安排）</h3>
      <div class="dining-grid">${diningHtml || '<p class="panel-desc">当前路线暂未配置餐厅推荐数据，可在 data/routesData.js 的 dining 字段中补充。</p>'}</div>
    </section>
  `;

  root.querySelectorAll('[data-sd-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.sdFilter;
      root.querySelectorAll('[data-sd-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
      const stSec = root.querySelector('#sd-stays-section');
      const dnSec = root.querySelector('#sd-dining-section');
      if (stSec) stSec.hidden = mode === 'dining';
      if (dnSec) dnSec.hidden = mode === 'stays';
    });
  });

  root.querySelectorAll('[data-locate-stay]').forEach((btn) => {
    btn.addEventListener('click', () => onLocateStay(btn.dataset.locateStay));
  });

  root.querySelectorAll('[data-locate-dining]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dn = diningList.find((x) => x.id === btn.dataset.locateDining);
      if (dn?.coords) onLocateCoords(dn.coords, dn.name);
    });
  });
}

// ============================================================================
// 模块五：旅行预算（10 大细分 + 原币/RMB 换算 + 在线编辑自定义 + 预估/已预订/实际状态）
// ============================================================================
export function renderBudgetView(root, ctx) {
  const { route, state, buildRouteSwitcherHtml, onBudgetChange, onTierChange, onPaxChange, onResetBudget } = ctx;
  const m = route.meta;
  const tiers = route.budgetTiers || {};
  if (!tiers[state.budgetTier]) state.budgetTier = Object.keys(tiers)[0] || 'comfort';

  const savedOverrides = state.budgetOverrides?.[route.id]?.[state.budgetTier] || {};
  const detail = buildDetailedBudget(route, state.budgetTier, savedOverrides);
  const mult = state.budgetPax || 1;
  const totalRmb = detail.totalRmb * mult;
  const totalLocal = detail.totalLocal * mult;

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;
  const donutSlices = detail.items
    .filter((i) => i.rmb > 0)
    .map((item) => {
      const val = item.rmb * mult;
      const pct = totalRmb > 0 ? val / totalRmb : 0;
      const dashLen = pct * circumference;
      const slice = `<circle cx="110" cy="110" r="${radius}" fill="none" stroke="${item.color}" stroke-width="24" stroke-dasharray="${dashLen} ${circumference - dashLen}" stroke-dashoffset="${-offsetAcc}" transform="rotate(-90 110 110)" />`;
      offsetAcc += dashLen;
      return slice;
    })
    .join('');

  const statusMeta = {
    estimated: { label: '预估', cls: 'is-est', next: 'booked' },
    booked: { label: '已预订', cls: 'is-booked', next: 'actual' },
    actual: { label: '实际消费', cls: 'is-actual', next: 'estimated' },
  };

  const rowsHtml = detail.items
    .map((item) => {
      const valRmb = item.rmb * mult;
      const valLocal = item.localAmount * mult;
      const pct = totalRmb > 0 ? Math.round((valRmb / totalRmb) * 100) : 0;
      const sm = statusMeta[item.status] || statusMeta.estimated;
      return `
        <div class="budget-edit-row">
          <div class="budget-edit-main">
            <div class="budget-row-head">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="swatch-dot" style="background:${item.color}"></span>
                <strong style="font-size:13.5px;">${esc(item.label)}</strong>
                <button type="button" class="status-cycle-btn ${sm.cls}" data-budget-status="${esc(item.key)}" title="点击切换：预估 → 已预订 → 实际消费">${sm.label}</button>
              </div>
              <div class="budget-edit-inputs">
                <label class="budget-num-wrap" title="直接修改单人预算（人民币）">
                  <span>¥</span>
                  <input type="number" min="0" step="50" class="budget-num-input tabular" data-budget-key="${esc(item.key)}" value="${item.rmb}" aria-label="${esc(item.label)} 单人人民币金额" />
                </label>
                <span class="budget-local-eq tabular" title="按 ${mult === 1 ? '单人' : '两人合计'} 折算">≈ ${valLocal.toLocaleString('zh-CN')} ${esc(detail.currencyCode)} (${pct}%)</span>
              </div>
            </div>
            <div class="budget-bar">
              <div class="budget-bar-fill" style="width:${pct}%;background:${item.color}"></div>
            </div>
            <div style="font-size:11.5px;color:var(--ink-muted);">${esc(item.detail)}${mult === 2 ? ` · 两人合计 ${fmtRmb(valRmb)}` : ''}</div>
          </div>
        </div>
      `;
    })
    .join('');

  root.innerHTML = `
    <div class="section-header">
      <div>
        <div class="section-kicker">Interactive Budget &amp; FX Ledger</div>
        <h2 class="section-title">${esc(m.shortName)} · 精细预算与消费记账</h2>
        <p class="section-sub">细分 10 类旅行开销，支持在线自定义修改金额、人民币/${esc(detail.currencyCode)} 实时换算（100 ${esc(detail.currencyCode)} ≈ ${(detail.rate * 100).toFixed(1)} RMB）以及预估/已预订/实际消费追踪（自动本地保存）。</p>
      </div>
      ${buildRouteSwitcherHtml()}
    </div>

    <div class="budget-controls">
      <div class="tier-switcher" role="group" aria-label="预算档位切换">
        ${Object.values(tiers)
          .map(
            (t) => `<button type="button" class="seg-btn ${state.budgetTier === t.id ? 'is-active' : ''}" data-tier="${esc(t.id)}">${esc(t.name)}</button>`
          )
          .join('')}
      </div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
        <div class="pax-switcher" role="group" aria-label="人均或双人总计切换">
          <button type="button" class="seg-btn ${mult === 1 ? 'is-active' : ''}" data-pax="1">按单人预算</button>
          <button type="button" class="seg-btn ${mult === 2 ? 'is-active' : ''}" data-pax="2">按两人合计</button>
        </div>
        <button type="button" class="btn-outline btn-xs" id="btn-reset-budget">重置默认金额</button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">${mult === 1 ? '人均总预算' : '两人总预算'}</div>
        <div class="kpi-value tabular">${fmtRmb(totalRmb)}</div>
        <div class="kpi-foot tabular">≈ ${totalLocal.toLocaleString('zh-CN')} ${esc(detail.currencyCode)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">已预订锁定</div>
        <div class="kpi-value tabular" style="color:var(--accent-pine);">${fmtRmb(detail.bookedRmb * mult)}</div>
        <div class="kpi-foot">点击下方状态标签可标记已订项</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">实际已消费</div>
        <div class="kpi-value tabular" style="color:var(--accent-onsen);">${fmtRmb(detail.actualRmb * mult)}</div>
        <div class="kpi-foot">旅途中实时核对开销</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">待支预估余额</div>
        <div class="kpi-value tabular">${fmtRmb(detail.estimatedRmb * mult)}</div>
        <div class="kpi-foot">含应急备用金，不含个人购物</div>
      </div>
    </div>

    <div class="budget-grid">
      <div class="donut-card">
        <h3 style="margin:0 0 4px;font-family:var(--font-serif);font-size:17px;">${esc(detail.tierName)}</h3>
        <p style="margin:0;font-size:12.5px;color:var(--ink-muted);">${esc(detail.tierTagline)}</p>
        <div class="donut-wrap">
          <svg width="220" height="220" viewBox="0 0 220 220" aria-label="预算分类占比图">
            <circle cx="110" cy="110" r="${radius}" fill="none" stroke="#eee" stroke-width="24" />
            ${donutSlices}
          </svg>
          <div class="donut-center">
            <div class="donut-total tabular">${fmtRmb(totalRmb)}</div>
            <div class="donut-sub">${mult === 1 ? '单人总计' : '两人合计'}</div>
          </div>
        </div>
        <div style="font-size:12px;color:var(--ink-secondary);background:var(--bg-warm);padding:10px 12px;border-radius:10px;line-height:1.6;">
          <strong>规划洞察：</strong>${esc(m.budgetInsight || m.overviewSummary)}
        </div>
      </div>

      <div class="breakdown-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
          <h3 style="margin:0;font-family:var(--font-serif);font-size:17px;">10 项细分费用（输入框按单人 RMB 编辑）</h3>
          <span style="font-size:11.5px;color:var(--ink-muted);">点击状态徽章切换 预估 / 已预订 / 实际消费</span>
        </div>
        ${rowsHtml}
      </div>
    </div>
  `;

  root.querySelectorAll('[data-tier]').forEach((btn) => {
    btn.addEventListener('click', () => onTierChange(btn.dataset.tier));
  });
  root.querySelectorAll('[data-pax]').forEach((btn) => {
    btn.addEventListener('click', () => onPaxChange(Number(btn.dataset.pax)));
  });
  root.querySelectorAll('[data-budget-key]').forEach((inp) => {
    inp.addEventListener('change', (e) => {
      const val = Math.max(0, Math.round(Number(e.target.value) || 0));
      onBudgetChange(inp.dataset.budgetKey, { rmb: val });
    });
  });
  root.querySelectorAll('[data-budget-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.budgetStatus;
      const cur = detail.items.find((x) => x.key === key)?.status || 'estimated';
      const next = statusMeta[cur]?.next || 'booked';
      onBudgetChange(key, { status: next });
    });
  });
  root.querySelector('#btn-reset-budget')?.addEventListener('click', () => onResetBudget());
}

// ============================================================================
// 模块六：行前准备（动态预约任务中心 + 风险与 Plan B + 动态检查表 + 旅行实用手册）
// ============================================================================
export function renderPrepView(root, ctx) {
  const { route, state, buildRouteSwitcherHtml, onToggleReservation, onToggleChecklist } = ctx;
  const m = route.meta;
  const reservations = route.reservations || [];
  const checklist = route.checklist || [];
  const risks = route.risks || [];
  const handbook = route.handbook || [];

  const resDone = reservations.filter((r) => state.reservations?.[r.id]).length;
  const chkDone = checklist.filter((c) => state.checklist?.[`${route.id}:${c.id}`]).length;

  const resRowsHtml = reservations
    .map((task) => {
      const done = Boolean(state.reservations?.[task.id]);
      return `
        <div class="res-task-row ${done ? 'is-done' : ''}">
          <label class="res-check-wrap">
            <input type="checkbox" data-res-id="${esc(task.id)}" ${done ? 'checked' : ''} />
            <span class="res-cat-text">${esc(task.category)}</span>
          </label>
          <div class="res-main">
            <div class="res-title-row">
              <strong>${esc(task.title)}</strong>
              ${task.priority === 'high' ? '<span class="prio-pill is-must">必抢</span>' : ''}
            </div>
            <div class="res-brief-meta tabular">
              <span>使用：${esc(task.targetDay)}</span>
              <span class="transit-dot" aria-hidden="true">·</span>
              <span>放票/预订：${esc(task.openDate)}</span>
            </div>
            <details class="res-more-details">
              <summary class="res-more-summary">渠道、截止日与取消政策 ▾</summary>
              <div class="res-more-body">
                <div class="stay-fact-row"><span class="stay-fact-lbl">截止建议</span><span class="stay-fact-val">${esc(task.deadline)}</span></div>
                <div class="stay-fact-row"><span class="stay-fact-lbl">预订渠道</span><span class="stay-fact-val">${esc(task.channel)}</span></div>
                <div class="stay-fact-row"><span class="stay-fact-lbl">取消政策</span><span class="stay-fact-val">${esc(task.cancelPolicy)}</span></div>
              </div>
            </details>
          </div>
          <div class="res-act">
            ${task.url && task.url !== '#' ? `<a class="btn-outline btn-xs" href="${esc(task.url)}" target="_blank" rel="noopener noreferrer">官方入口 ↗</a>` : ''}
          </div>
        </div>
      `;
    })
    .join('');

  const isOddRisks = risks.length >= 3 && risks.length % 2 === 1;
  const riskCardsHtml = risks
    .map((rk, idx) => {
      const isFeatured = isOddRisks && idx === 0;
      const planBullets = renderBulletList(rk.planB, 'clean-bullets', 4);
      return `
        <article class="risk-card ${isFeatured ? 'is-featured-span' : ''}">
          <div class="risk-card-head">
            <span class="risk-cat-tag">
              <i class="risk-sev-dot is-${rk.severity}"></i>
              ${esc(rk.category)}
            </span>
            <span class="flex-badge ${rk.flexibility === 'fixed' ? 'is-fixed' : 'is-flex'}">${rk.flexibility === 'fixed' ? '固定刚性节点' : '可弹性调整'}</span>
          </div>
          <h4 class="risk-title">${esc(rk.title)}</h4>
          <ul class="clean-bullets risk-summary-bullets">
            <li>触发：${esc(rk.trigger)}</li>
            <li>影响：${esc(rk.impact)}</li>
          </ul>
          <details class="stay-more-details risk-planb-details">
            <summary class="stay-more-summary">
              <span>展开可执行 Plan B 应对步骤</span>
              <span class="stay-more-chev" aria-hidden="true">▾</span>
            </summary>
            <div class="stay-more-body">${planBullets}</div>
          </details>
        </article>
      `;
    })
    .join('');

  const checklistHtml = checklist
    .map((item) => {
      const key = `${route.id}:${item.id}`;
      const checked = Boolean(state.checklist?.[key]);
      return `
        <label class="checklist-item ${checked ? 'is-done' : ''}">
          <input type="checkbox" data-dyn-chk="${esc(key)}" ${checked ? 'checked' : ''} />
          <div>
            <div style="font-size:11px;font-weight:700;color:var(--accent-pine);">${esc(item.group)}</div>
            <span style="font-size:13px;">${esc(item.text)}</span>
          </div>
        </label>
      `;
    })
    .join('');

  const handbookHtml = handbook
    .map(
      (sec) => `
        <article class="handbook-card">
          <h4><span>${sec.icon}</span> ${esc(sec.title)}</h4>
          <ul>
            ${(sec.items || []).map((li) => `<li>${esc(li)}</li>`).join('')}
          </ul>
        </article>
      `
    )
    .join('');

  root.innerHTML = `
    <div class="section-header">
      <div>
        <div class="section-kicker">Reservations, Plan B &amp; Field Handbook</div>
        <h2 class="section-title">${esc(m.shortName)} · 行前准备与风险预案</h2>
        <p class="section-sub">所有预约任务与行前检查项均根据当前路线动态生成，勾选进度自动保存在本机浏览器中。</p>
      </div>
      ${buildRouteSwitcherHtml()}
    </div>

    <!-- 1. 动态预约任务中心 -->
    <section class="panel-card">
      <div class="panel-head-row">
        <div>
          <h3 class="panel-title">统一预约任务中心（按当前路线动态生成）</h3>
          <p class="panel-desc">自动汇总本路线的机票、${route.stays.length} 家住宿、指定席巴士/列车、必约景点与高人气餐厅。</p>
        </div>
        <span class="summary-badge tabular" id="res-progress-badge">${resDone} / ${reservations.length} 已完成</span>
      </div>
      <div class="res-list">${resRowsHtml}</div>
    </section>

    <!-- 2. 风险与可执行 Plan B -->
    <section class="panel-card">
      <div class="panel-head-row">
        <div>
          <h3 class="panel-title">风险识别与可执行 Plan B 预案</h3>
          <p class="panel-desc">区分「固定刚性节点」与「弹性可调行程」，遇到暴雪、云雾或售罄可直接按预案切换。</p>
        </div>
      </div>
      <div class="risk-grid">${riskCardsHtml}</div>
    </section>

    <!-- 3. 筹备时间轴 + 动态检查清单 -->
    <div class="bottom-two-col">
      <div class="prep-card">
        <h3 style="margin:0 0 16px;font-family:var(--font-serif);font-size:18px;">行前黄金时间轴（${esc(m.dateRange)}）</h3>
        <div>
          ${(route.prepTimeline || [])
            .map(
              (step) => `
                <div class="prep-step ${step.urgency === 'high' ? 'is-high' : ''}">
                  <div style="font-size:11.5px;font-weight:700;color:${step.urgency === 'high' ? 'var(--accent-torii)' : 'var(--accent-pine)'};">${esc(step.phase)}</div>
                  <div style="font-weight:700;font-size:14px;margin:2px 0 4px;">${esc(step.title)}</div>
                  <div style="font-size:12.5px;color:var(--ink-secondary);">${esc(step.desc)}</div>
                </div>
              `
            )
            .join('')}
        </div>
      </div>

      <div class="checklist-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;">
          <h3 style="margin:0;font-family:var(--font-serif);font-size:18px;">动态行前检查清单</h3>
          <span class="summary-badge tabular" id="dyn-chk-progress">${chkDone} / ${checklist.length} 已完成</span>
        </div>
        <p style="margin:0 0 10px;font-size:12.5px;color:var(--ink-muted);">按当前方案季节、装备与寄箱策略自动生成，勾选自动持久化。</p>
        <div>${checklistHtml}</div>
      </div>
    </div>

    <!-- 4. 旅行实用手册 -->
    <section class="panel-card" style="margin-top:20px;">
      <div class="panel-head-row">
        <div>
          <h3 class="panel-title">旅行实用手册（签证 · 支付 · 通信 · 穿衣 · 礼仪 · 急救）</h3>
          <p class="panel-desc">旅途中在手机端也能随时快速查阅。</p>
        </div>
      </div>
      <div class="handbook-grid">${handbookHtml}</div>
    </section>
  `;

  root.querySelectorAll('[data-res-id]').forEach((cb) => {
    cb.addEventListener('change', (e) => onToggleReservation(cb.dataset.resId, e.target.checked));
  });
  root.querySelectorAll('[data-dyn-chk]').forEach((cb) => {
    cb.addEventListener('change', (e) => onToggleChecklist(cb.dataset.dynChk, e.target.checked));
  });
}

// ============================================================================
// 渐进式景点深度攻略块（供地图右侧浮卡与全屏灯箱复用，不在左侧时间轴堆砌）
// ============================================================================
export function buildSpotGuideHtml(spot, compact = false) {
  const g = spot.guide;
  if (!g) return '';
  const prioMap = {
    must: { text: '必去核心', cls: 'is-must' },
    recommended: { text: '强烈推荐', cls: 'is-rec' },
    optional: { text: '弹性可选', cls: 'is-opt' },
  };
  const weatherMap = { high: '高（强依赖晴天/能见度）', medium: '中（小雨雪仍可游）', low: '低（全天候适宜）' };
  const pm = prioMap[g.priority] || prioMap.recommended;

  if (compact) {
    return `
      <div class="spot-guide-mini">
        <div class="sg-badges">
          <span class="prio-pill ${pm.cls}">${pm.text}</span>
          <span class="sg-rating tabular">★ ${g.rating.toFixed(1)}</span>
          <span class="sg-ticket">${esc(g.ticketLocal)}</span>
        </div>
        <div class="sg-kv"><span class="stay-fact-lbl">最佳时段</span> ${esc(g.bestTime)}</div>
        <div class="sg-kv"><span class="stay-fact-lbl">开放时间</span> ${esc(g.openHours)}</div>
      </div>
    `;
  }

  const photosHtml = (g.photoSpots || [])
    .map((ps) => `<li><strong>${esc(ps.name)}</strong>（${esc(ps.azimuth || '视现场')}）：${esc(ps.tip)}</li>`)
    .join('');

  return `
    <div class="spot-guide-full">
      <div class="sg-badges" style="margin-bottom:8px;">
        <span class="prio-pill ${pm.cls}">${pm.text}</span>
        <span class="sg-rating tabular">★ ${g.rating.toFixed(1)}</span>
        <span class="sg-ticket">门票 ${esc(g.ticketLocal)}</span>
        <span class="sg-ticket">海拔 ~${g.elevationM}m</span>
      </div>

      <div class="sg-list-clean">
        <div class="stay-fact-row"><span class="stay-fact-lbl">最佳时段</span><span class="stay-fact-val">${esc(g.bestTime)}</span></div>
        <div class="stay-fact-row"><span class="stay-fact-lbl">开放时间</span><span class="stay-fact-val">${esc(g.openHours)}</span></div>
        <div class="stay-fact-row"><span class="stay-fact-lbl">预约要求</span><span class="stay-fact-val">${g.reservation?.required ? '需提前预约 · ' : ''}${esc(g.reservation?.note || '免预约')}</span></div>
        <div class="stay-fact-row"><span class="stay-fact-lbl">人流天气</span><span class="stay-fact-val">人流${esc(g.crowdLevel)} · 天气依赖${esc(weatherMap[g.weatherDependency] || '中')}</span></div>
        <div class="stay-fact-row"><span class="stay-fact-lbl">季节适配</span><span class="stay-fact-val">${esc(g.seasonFit)}</span></div>
        <div class="stay-fact-row"><span class="stay-fact-lbl">游览动线</span><span class="stay-fact-val">${esc(g.innerRoute)}</span></div>
      </div>
      ${photosHtml ? `<div class="sg-block"><div class="sg-subhead">最佳拍照机位</div><ul class="clean-bullets">${photosHtml}</ul></div>` : ''}
      <div class="spotlight-tip"><span class="stay-fact-lbl">避坑建议</span> ${esc(g.pitfalls)}</div>
    </div>
  `;
}
