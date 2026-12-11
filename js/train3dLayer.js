/**
 * Wayfarer3D 真·3D WebGL 立体电车模型图层（MapLibre GL JS v5 Custom 3D Layer）
 * 零外部依赖（不引入 Three.js），直接在 MapLibre 3D WebGL 空间内渲染双节立体日式电车模型：
 * - 流线斜面车头与全景驾驶室玻璃
 * - 两侧立体观景车窗阵列、车门与线路涂装腰线（新干线蓝 / 飞驒松黛青 / 经典鸟居红）
 * - 底盘转向架、连接风挡、车顶立体空调机箱、悬空菱形金属受电弓
 * - 车头暖白双大灯、车尾红宝石尾灯与贴地软阴影
 * - 自动读取 3D DEM 地形高程并随路径切线实时 3D 转向、随缩放自适应模型尺寸
 */

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function normalize3(x, y, z) {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

function cross3(ax, ay, az, bx, by, bz) {
  return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}

// 几何构建器：收集带顶点位置、面法线、RGBA 颜色的三角形网格
class MeshBuilder {
  constructor() {
    this.data = []; // 每顶点 10 float: x, y, z, nx, ny, nz, r, g, b, a
  }

  addTri(p0, p1, p2, rgba, normalOverride = null) {
    const ux = p1[0] - p0[0];
    const uy = p1[1] - p0[1];
    const uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0];
    const vy = p2[1] - p0[1];
    const vz = p2[2] - p0[2];
    const n = normalOverride || normalize3(...cross3(ux, uy, uz, vx, vy, vz));
    const [r, g, b, a] = rgba;
    for (const p of [p0, p1, p2]) {
      this.data.push(p[0], p[1], p[2], n[0], n[1], n[2], r, g, b, a);
    }
  }

  addQuad(p0, p1, p2, p3, rgba, normalOverride = null) {
    this.addTri(p0, p1, p2, rgba, normalOverride);
    this.addTri(p0, p2, p3, rgba, normalOverride);
  }

  // 轴对齐立体盒子（cx, cy, cz 为中心；sx, sy, sz 为长宽高）
  addBox(cx, cy, cz, sx, sy, sz, colorHex, alpha = 1) {
    const [r, g, b] = hexToRgb(colorHex);
    const rgba = [r, g, b, alpha];
    const x0 = cx - sx / 2;
    const x1 = cx + sx / 2;
    const y0 = cy - sy / 2;
    const y1 = cy + sy / 2;
    const z0 = cz - sz / 2;
    const z1 = cz + sz / 2;

    // 顶面 (+Z)
    this.addQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], rgba, [0, 0, 1]);
    // 底面 (-Z)
    this.addQuad([x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0], rgba, [0, 0, -1]);
    // 前面 (+Y 车头方向)
    this.addQuad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], rgba, [0, 1, 0]);
    // 后面 (-Y 车尾方向)
    this.addQuad([x1, y0, z0], [x0, y0, z0], [x0, y0, z1], [x1, y0, z1], rgba, [0, -1, 0]);
    // 右面 (+X)
    this.addQuad([x1, y1, z0], [x1, y0, z0], [x1, y0, z1], [x1, y1, z1], rgba, [1, 0, 0]);
    // 左面 (-X)
    this.addQuad([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], rgba, [-1, 0, 0]);
  }

  // 梯形流线鼻锥（沿 +Y 或 -Y 方向收窄倾斜）
  addNose(yBase, yTip, widthBase, widthTip, zBottom, zTopBase, zTopTip, colorHex, alpha = 1) {
    const [r, g, b] = hexToRgb(colorHex);
    const rgba = [r, g, b, alpha];
    const dir = yTip >= yBase ? 1 : -1;
    const xb0 = -widthBase / 2;
    const xb1 = widthBase / 2;
    const xt0 = -widthTip / 2;
    const xt1 = widthTip / 2;

    const b0 = [xb0, yBase, zBottom];
    const b1 = [xb1, yBase, zBottom];
    const b2 = [xb1, yBase, zTopBase];
    const b3 = [xb0, yBase, zTopBase];

    const t0 = [xt0, yTip, zBottom];
    const t1 = [xt1, yTip, zBottom];
    const t2 = [xt1, yTip, zTopTip];
    const t3 = [xt0, yTip, zTopTip];

    // 斜顶/挡风面
    const slopeN = normalize3(0, dir * (zTopBase - zTopTip), Math.abs(yTip - yBase));
    this.addQuad(b3, b2, t2, t3, rgba, slopeN);
    // 鼻尖前端面
    this.addQuad(t0, t1, t2, t3, rgba, [0, dir, 0]);
    // 右侧面
    this.addQuad(b1, t1, t2, b2, rgba, normalize3(Math.abs(yTip - yBase), dir * (widthBase - widthTip) * 0.5, 0));
    // 左侧面
    this.addQuad(t0, b0, b3, t3, rgba, normalize3(-Math.abs(yTip - yBase), dir * (widthBase - widthTip) * 0.5, 0));
    // 底面
    this.addQuad(b0, t0, t1, b1, rgba, [0, 0, -1]);
  }

  toFloat32Array() {
    return new Float32Array(this.data);
  }
}

function buildTrainGeometry(mode = 'rail') {
  const palettes = {
    shinkansen: { body: '#F7F9FC', roof: '#DFE6EE', stripe: '#2563A8', accent: '#C6422F' },
    scenicRail: { body: '#F8F5EE', roof: '#E2DED5', stripe: '#2B5B6C', accent: '#C87D32' },
    bus: { body: '#FAF6EE', roof: '#E6DFD2', stripe: '#C87D32', accent: '#C6422F' },
    rail: { body: '#F8F6F1', roof: '#E3DFD7', stripe: '#C6422F', accent: '#2B5B6C' },
  };
  const pal = palettes[mode] || palettes.rail;
  const mb = new MeshBuilder();

  // 1. 贴地柔和阴影片（极薄抬高 0.08m 避免与地表 z-fighting）
  const shRgba = [...hexToRgb('#101B28'), 0.34];
  mb.addQuad([-2.4, -20.5, 0.08], [2.4, -20.5, 0.08], [2.4, 21.2, 0.08], [-2.4, 21.2, 0.08], shRgba, [0, 0, 1]);

  // 2. 车头前方贴地柔和暖白大灯光锥
  const beamNear = [...hexToRgb('#FFF4BD'), 0.42];
  const beamFar = [...hexToRgb('#FFF4BD'), 0.0];
  mb.addTri([-1.1, 20.5, 0.14], [1.1, 20.5, 0.14], [3.6, 30.5, 0.14], beamNear, [0, 0, 1]);
  mb.addTri([-1.1, 20.5, 0.14], [3.6, 30.5, 0.14], [-3.6, 30.5, 0.14], beamNear, [0, 0, 1]);
  // 压淡外缘光带
  mb.addTri([-2.4, 24.5, 0.12], [2.4, 24.5, 0.12], [0, 32.0, 0.12], beamFar, [0, 0, 1]);

  // 构建单节车厢的通用辅助函数（yCenter: 中心纵向坐标，length: 车厢主段长度）
  const addCarriage = (yCenter, length, isLead) => {
    const W = 3.8;
    const zFloor = 0.72;
    const zRoof = 4.35;
    const bodyH = zRoof - zFloor;
    const zMid = (zFloor + zRoof) / 2;

    // 黑色钢轨底盘与两组转向架
    mb.addBox(0, yCenter, 0.52, 3.2, length - 0.6, 0.48, '#2B3540');
    [-length * 0.32, length * 0.32].forEach((dy) => {
      mb.addBox(0, yCenter + dy, 0.38, 3.55, 2.9, 0.62, '#1E2730');
      // 左右车轮突出点
      [-1.82, 1.82].forEach((wx) => {
        mb.addBox(wx, yCenter + dy - 0.85, 0.38, 0.22, 0.85, 0.62, '#4B5968');
        mb.addBox(wx, yCenter + dy + 0.85, 0.38, 0.22, 0.85, 0.62, '#4B5968');
      });
    });

    // 车厢主体
    mb.addBox(0, yCenter, zMid, W, length, bodyH, pal.body);

    // 微微弧起的立体车顶盖
    mb.addBox(0, yCenter, zRoof + 0.2, W - 0.44, length - 0.2, 0.4, pal.roof);

    // 贯穿两侧的经典涂装色带（下腰线 + 车顶细装饰线）
    mb.addBox(0, yCenter, 1.56, W + 0.12, length + 0.04, 0.68, pal.stripe);
    mb.addBox(0, yCenter, 3.98, W + 0.08, length + 0.04, 0.26, pal.accent);

    // 左右两侧连续全景观景车窗（5 扇深海蓝玻璃 + 窗框立柱感）
    const winCount = 5;
    const span = length - 2.4;
    const step = span / winCount;
    for (let i = 0; i < winCount; i++) {
      const wy = yCenter - span / 2 + step * (i + 0.5);
      mb.addBox(0, wy, 2.86, W + 0.14, step * 0.72, 1.32, '#1A3A5C');
    }

    // 车顶两台立体空调机箱 + 散热格栅
    [-length * 0.22, length * 0.22].forEach((dy) => {
      mb.addBox(0, yCenter + dy, zRoof + 0.56, 2.2, 3.5, 0.52, '#CBD3DC');
      mb.addBox(0, yCenter + dy, zRoof + 0.85, 1.75, 2.6, 0.1, '#7A8794');
    });

    // 第一节车厢顶部安装立体菱形金属受电弓（Pantograph）
    if (isLead) {
      const py = yCenter - length * 0.32;
      const pz = zRoof + 0.42;
      mb.addBox(0, py, pz + 0.14, 1.5, 1.5, 0.24, '#4A5766');
      // 支撑斜臂（立体折臂）
      mb.addBox(-0.55, py - 0.3, pz + 0.68, 0.18, 1.35, 0.92, '#374151');
      mb.addBox(0.55, py - 0.3, pz + 0.68, 0.18, 1.35, 0.92, '#374151');
      // 顶部集电碳滑板横梁
      mb.addBox(0, py + 0.15, pz + 1.22, 2.8, 0.4, 0.18, '#1F2937');
      mb.addBox(0, py + 0.15, pz + 1.34, 2.35, 0.22, 0.1, '#D97706');
    }
  };

  // 第一节领航车厢（y: +1.1 → +16.1，中心 +8.6）
  addCarriage(8.6, 15.0, true);

  // 流线型斜面车头（从 y=16.1 延伸至 y=21.2，经典日式特急/新干线空气动力鼻锥）
  mb.addNose(16.1, 21.2, 3.8, 2.35, 0.72, 4.35, 2.05, pal.body);
  // 车头斜面涂装腰带
  mb.addNose(16.1, 21.26, 3.9, 2.42, 1.18, 1.94, 1.62, pal.stripe);
  // 车头全景倾斜驾驶舱玻璃（略微前凸防穿插）
  mb.addNose(16.25, 19.2, 3.25, 2.52, 2.78, 4.12, 2.86, '#183452');
  // 车头双暖白发光前大灯
  mb.addBox(-0.8, 21.12, 1.52, 0.5, 0.26, 0.4, '#FFF7CC');
  mb.addBox(0.8, 21.12, 1.52, 0.5, 0.26, 0.4, '#FFF7CC');

  // 两节车厢之间的黑色褶皱连接风挡（y: -1.1 → +1.1）
  mb.addBox(0, 0.0, 2.48, 3.15, 2.3, 3.3, '#252F3A');
  mb.addBox(0, 0.0, 2.48, 3.28, 0.5, 3.2, '#3A4756');

  // 第二节尾车厢（y: -16.1 → -1.1，中心 -8.6）
  addCarriage(-8.6, 15.0, false);

  // 尾部微流线车尾（从 y=-16.1 延伸至 y=-20.2）
  mb.addNose(-16.1, -20.2, 3.8, 2.5, 0.72, 4.35, 2.28, pal.body);
  mb.addNose(-16.1, -20.26, 3.9, 2.58, 1.18, 1.94, 1.65, pal.stripe);
  mb.addNose(-16.25, -18.8, 3.2, 2.58, 2.78, 4.08, 2.95, '#183452');
  // 车尾双红宝石尾灯
  mb.addBox(-0.82, -20.18, 1.58, 0.48, 0.26, 0.36, '#EF4444');
  mb.addBox(0.82, -20.18, 1.58, 0.48, 0.26, 0.36, '#EF4444');

  return mb.toFloat32Array();
}

// 4×4 列主序矩阵乘法：out = A * B
function mulMat4(a, b) {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4];
    const b1 = b[col * 4 + 1];
    const b2 = b[col * 4 + 2];
    const b3 = b[col * 4 + 3];
    out[col * 4 + 0] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

const VERTEX_SHADER = `
  uniform mat4 u_mvp;
  uniform float u_headingRad;
  attribute vec3 a_pos;
  attribute vec3 a_normal;
  attribute vec4 a_color;
  varying vec4 v_color;
  varying vec3 v_worldNormal;

  void main() {
    gl_Position = u_mvp * vec4(a_pos, 1.0);
    // 将局部法向量旋转至世界方向 (East, North, Up) 供真实太阳光计算
    float c = cos(u_headingRad);
    float s = sin(u_headingRad);
    vec3 wn = vec3(
      a_normal.x * c + a_normal.y * s,
      -a_normal.x * s + a_normal.y * c,
      a_normal.z
    );
    v_worldNormal = normalize(wn);
    v_color = a_color;
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec4 v_color;
  varying vec3 v_worldNormal;

  void main() {
    // 柔和暖日光（来自东南偏高空）+ 蔚蓝天空环境光 + 轻微背光轮廓提亮
    vec3 sunDir = normalize(vec3(0.52, -0.45, 0.72));
    float diff = max(dot(v_worldNormal, sunDir), 0.0);
    float sky = 0.5 + 0.5 * v_worldNormal.z;
    float light = 0.52 + 0.36 * diff + 0.14 * sky;
    // 车灯、光锥或半透明阴影不受暗化压暗，保持通透明亮
    vec3 litRgb = v_color.a < 0.99 ? v_color.rgb : min(v_color.rgb * light, vec3(1.0));
    gl_FragColor = vec4(litRgb, v_color.a);
  }
`;

export function createTrain3DLayer(id = 'tour-train-3d-model') {
  const state = {
    visible: false,
    lngLat: [135.5, 34.7],
    bearingDeg: 0,
    mode: 'rail',
    map: null,
    gl: null,
    program: null,
    buffers: new Map(), // mode -> { vbo, count }
    locs: {},
  };

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('[Train3DLayer] Shader error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function ensureModeBuffer(gl, mode) {
    const key = ['shinkansen', 'scenicRail', 'bus', 'rail'].includes(mode) ? mode : 'rail';
    if (state.buffers.has(key)) return state.buffers.get(key);
    const verts = buildTrainGeometry(key);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    const entry = { vbo, count: verts.length / 10 };
    state.buffers.set(key, entry);
    return entry;
  }

  return {
    id,
    type: 'custom',
    renderingMode: '3d',

    onAdd(map, gl) {
      state.map = map;
      state.gl = gl;
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      if (!vs || !fs) return;
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.warn('[Train3DLayer] Program link error:', gl.getProgramInfoLog(prog));
        return;
      }
      state.program = prog;
      state.locs = {
        a_pos: gl.getAttribLocation(prog, 'a_pos'),
        a_normal: gl.getAttribLocation(prog, 'a_normal'),
        a_color: gl.getAttribLocation(prog, 'a_color'),
        u_mvp: gl.getUniformLocation(prog, 'u_mvp'),
        u_headingRad: gl.getUniformLocation(prog, 'u_headingRad'),
      };
      // 预构建常用涂装 VBO，切换线路时零卡顿
      ensureModeBuffer(gl, 'rail');
      ensureModeBuffer(gl, 'shinkansen');
      ensureModeBuffer(gl, 'scenicRail');
      ensureModeBuffer(gl, 'bus');
    },

    onRemove(map, gl) {
      state.buffers.forEach((b) => gl.deleteBuffer(b.vbo));
      state.buffers.clear();
      if (state.program) gl.deleteProgram(state.program);
      state.program = null;
      state.map = null;
      state.gl = null;
    },

    setPose({ lngLat, bearingDeg, mode, visible }) {
      if (lngLat) state.lngLat = lngLat;
      if (typeof bearingDeg === 'number' && Number.isFinite(bearingDeg)) state.bearingDeg = bearingDeg;
      if (mode) state.mode = mode;
      if (typeof visible === 'boolean') state.visible = visible;
      if (state.map) state.map.triggerRepaint();
    },

    setVisible(visible) {
      state.visible = Boolean(visible);
      if (state.map) state.map.triggerRepaint();
    },

    render(gl, args) {
      if (!state.visible || !state.program || !state.map) return;

      const projMatrix =
        args?.defaultProjectionData?.mainMatrix ||
        args?.modelViewProjectionMatrix ||
        args;
      if (!projMatrix || projMatrix.length !== 16) return;

      // 实时读取当前坐标下的 3D 地形渲染高度（含地形夸大系数），让电车稳稳贴合山脉起伏！
      let elevMeters = 0;
      if (typeof state.map.queryTerrainElevation === 'function') {
        try {
          const e = state.map.queryTerrainElevation(state.lngLat, { exaggerated: true });
          if (typeof e === 'number' && Number.isFinite(e) && e > 0) {
            elevMeters = e;
          }
        } catch {
          // 忽略偶发瓦片未就绪
        }
      }

      const mc = window.maplibregl.MercatorCoordinate.fromLngLat(state.lngLat, elevMeters);
      const meterScale = mc.meterInMercatorCoordinateUnits();

      // 按当前缩放级别动态调整视觉缩放倍数：精巧微缩铁路模型比例，既清晰辨识又不遮挡周边地标
      const zoom = state.map.getZoom();
      const visualScale = Math.max(2.2, Math.min(125, 86 * Math.pow(2, 10.6 - zoom)));
      const s = meterScale * visualScale;

      const rad = (state.bearingDeg * Math.PI) / 180;
      const cosT = Math.cos(rad);
      const sinT = Math.sin(rad);

      // 模型矩阵：局部 (X=右, Y=前, Z=上) → Mercator (X=东, Y=南, Z=上)
      const modelMat = new Float32Array([
        cosT * s,  sinT * s, 0, 0,
        sinT * s, -cosT * s, 0, 0,
        0,         0,        s, 0,
        mc.x,      mc.y,     mc.z, 1,
      ]);

      const mvp = mulMat4(projMatrix, modelMat);
      const buf = ensureModeBuffer(gl, state.mode);

      gl.useProgram(state.program);
      gl.uniformMatrix4fv(state.locs.u_mvp, false, mvp);
      gl.uniform1f(state.locs.u_headingRad, rad);

      gl.bindBuffer(gl.ARRAY_BUFFER, buf.vbo);
      const stride = 10 * 4;
      gl.enableVertexAttribArray(state.locs.a_pos);
      gl.vertexAttribPointer(state.locs.a_pos, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(state.locs.a_normal);
      gl.vertexAttribPointer(state.locs.a_normal, 3, gl.FLOAT, false, stride, 3 * 4);
      gl.enableVertexAttribArray(state.locs.a_color);
      gl.vertexAttribPointer(state.locs.a_color, 4, gl.FLOAT, false, stride, 6 * 4);

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.drawArrays(gl.TRIANGLES, 0, buf.count);

      // 清理本层使用的顶点属性绑定
      gl.disableVertexAttribArray(state.locs.a_pos);
      gl.disableVertexAttribArray(state.locs.a_normal);
      gl.disableVertexAttribArray(state.locs.a_color);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
    },
  };
}
