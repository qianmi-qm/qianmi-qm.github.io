/* ==========================================================================
   QIANMI // VECTORHEART SYSTEM v6.2 — 原创双轴棱镜矢量引擎与交互脚本
   - 原创 Kilometer Slipstream 矢量空间引擎（poster / manifesto / subhead）
   - 黑白极性反色主题切换（联动矢量画布实时重绘）
   - 信号切片故障字注入 / 滚动揭示 / 阅读进度 / 代码复制 / 归档筛选
   ========================================================================== */
(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var STORAGE_KEY = "moss-theme";
  var REDUCED =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 基础工具 ---------- */

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function el(tag, attrs) {
    var n = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (attrs[k] !== null && attrs[k] !== undefined) {
          n.setAttribute(k, String(attrs[k]));
        }
      }
    }
    return n;
  }

  function pts(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      out.push(list[i][0].toFixed(1) + "," + list[i][1].toFixed(1));
    }
    return out.join(" ");
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpPt(p1, p2, t) {
    return [lerp(p1[0], p2[0], t), lerp(p1[1], p2[1], t)];
  }

  /* 从 (x0, y0) 指向 (x1, y1) 生成任意粗细变化的斜切梁 */
  function beam(x0, y0, x1, y1, w0, w1) {
    var dx = x1 - x0;
    var dy = y1 - y0;
    var len = Math.hypot(dx, dy) || 1;
    var nx = -dy / len;
    var ny = dx / len;
    return [
      [x0 + nx * (w0 * 0.5), y0 + ny * (w0 * 0.5)],
      [x1 + nx * (w1 * 0.5), y1 + ny * (w1 * 0.5)],
      [x1 - nx * (w1 * 0.5), y1 - ny * (w1 * 0.5)],
      [x0 - nx * (w0 * 0.5), y0 - ny * (w0 * 0.5)]
    ];
  }

  /* 前端带锋利斜切刃的平行刀片带（Chisel Blade） */
  function blade(x0, y0, x1, y1, halfW, bevel) {
    var dx = x1 - x0;
    var dy = y1 - y0;
    var len = Math.hypot(dx, dy) || 1;
    var ux = dx / len;
    var uy = dy / len;
    var nx = -uy;
    var ny = ux;
    var bv = bevel || halfW * 2.2;
    return [
      [x0 + nx * halfW, y0 + ny * halfW],
      [x1 + nx * halfW + ux * bv, y1 + ny * halfW + uy * bv],
      [x1 - nx * halfW, y1 - ny * halfW],
      [x0 - nx * halfW - ux * bv, y0 - ny * halfW - uy * bv]
    ];
  }

  /* 倾斜平行四边形棱镜面（中心 cx, cy，沿角度 ang，半长 rx，半宽 ry，斜切 skew） */
  function prism(cx, cy, ang, rx, ry, skew) {
    var c = Math.cos(ang);
    var s = Math.sin(ang);
    var sk = skew || 0.45;
    var local = [
      [-rx + ry * sk, -ry],
      [rx + ry * sk, -ry],
      [rx - ry * sk, ry],
      [-rx - ry * sk, ry]
    ];
    var out = [];
    for (var i = 0; i < local.length; i++) {
      out.push([
        cx + local[i][0] * c - local[i][1] * s,
        cy + local[i][0] * s + local[i][1] * c
      ]);
    }
    return out;
  }

  function isDark() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  function palette() {
    if (isDark()) {
      return {
        bg: "#070908",
        ice: "#0c120f",
        ink: "#f4f8f5",
        inkWire: "rgba(244, 248, 245, 0.36)",
        cut: "#070908",
        mint: "rgba(29, 245, 0, 0.13)",
        mintSoft: "rgba(29, 245, 0, 0.08)",
        neon: "#1df500",
        neonOutline: "#050706",
        manifestoMain: "rgba(29, 245, 0, 0.22)",
        manifestoSoft: "rgba(29, 245, 0, 0.11)",
        manifestoLine: "rgba(29, 245, 0, 0.36)"
      };
    }
    return {
      bg: "#ffffff",
      ice: "#effbfa",
      ink: "#060807",
      inkWire: "rgba(6, 8, 7, 0.32)",
      cut: "#ffffff",
      mint: "#c8ffce",
      mintSoft: "#e2ffe6",
      neon: "#1df500",
      neonOutline: "#050706",
      manifestoMain: "rgba(58, 214, 74, 0.32)",
      manifestoSoft: "rgba(92, 224, 108, 0.18)",
      manifestoLine: "rgba(32, 186, 48, 0.48)"
    };
  }

  /* ========================================================================
     Variant 1: POSTER（QIANMI 原创强消失点透视桁架空间 + 阶梯折射荧光绿光轨）
     保留第一版最具冲击力的 1/z 单点高速纵深与钢桁架语言，
     通过重构消失点位置、千米透视测距轨、悬浮线框环与阶梯错位光轨实现 100% 原创构图
     ======================================================================== */
  function renderPoster(svg, seed) {
    var W = 1600;
    var H = 960;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var pal = palette();
    var rnd = mulberry32(seed || 26);
    var root = el("g", {});

    /* 原创广角消失点：右中黄金位，四向辐射自然平衡左右重心 */
    var vpX = 1275;
    var vpY = 368;

    /* ---------- Layer 0: 平涂薄荷绿透视空间面（四向均衡铺陈，打破纯白孤岛） ---------- */
    var mintPlanes = [
      /* 左上至中上大透视扇面 */
      [
        [vpX - 40, vpY - 24],
        [180, -30],
        [-40, 260],
        [880, 320]
      ],
      /* 中下通透薄荷切面 */
      [
        [vpX - 95, vpY + 26],
        [430, 620],
        [780, 990],
        [1185, 515]
      ],
      /* 右侧边缘呼吸面 */
      [
        [vpX + 35, vpY - 12],
        [1635, 110],
        [1635, 520],
        [1345, 415]
      ]
    ];
    for (var mp = 0; mp < mintPlanes.length; mp++) {
      root.appendChild(
        el("polygon", {
          points: pts(mintPlanes[mp]),
          fill: mp === 0 ? pal.mintSoft : pal.mint,
          opacity: mp === 0 ? 0.92 : 0.88
        })
      );
    }

    /* ---------- Layer 1: 悬浮空心线框透视切环（原创数字建筑层次） ---------- */
    var wireRings = [
      { cx: 880, cy: 330, ang: -0.24, rx: 245, ry: 86, sk: 0.48, sw: 1.4 },
      { cx: 470, cy: 185, ang: -0.32, rx: 190, ry: 58, sk: 0.52, sw: 1.3 },
      { cx: 1035, cy: 525, ang: 0.42, rx: 210, ry: 64, sk: -0.42, sw: 1.5 }
    ];
    for (var wr = 0; wr < wireRings.length; wr++) {
      var r0 = wireRings[wr];
      root.appendChild(
        el("polygon", {
          points: pts(prism(r0.cx, r0.cy, r0.ang, r0.rx, r0.ry, r0.sk)),
          fill: "none",
          stroke: wr === 2 ? pal.neon : pal.inkWire,
          "stroke-width": r0.sw
        })
      );
    }

    /* ---------- Layer 2: 主透视建筑结构梁 + X/N 形钢桁架支杆 ---------- */
    /* 每条主梁：[终点x, 终点y, 远端宽, 近端宽] — 均匀向左上/左中/左下/中下/右上/右下张开 */
    var mainBeams = [
      [290, -70, 3, 54],       /* 0: 冲向中左上（给左上方强骨架配重） */
      [-100, 95, 4, 92],       /* 1: 冲向左上角 */
      [-110, 290, 5, 76],      /* 2: 冲向左中上 */
      [-70, 745, 4, 62],       /* 3: 冲向左下边缘（穿底托住左下） */
      [350, 1020, 5, 84],      /* 4: 冲向中左下 */
      [890, 1020, 4, 54],      /* 5: 冲向中右下 */
      [1520, 1020, 4, 38],     /* 6: 冲向右下 */
      [1665, 585, 5, 96],      /* 7: 冲向右中下 */
      [1665, 165, 4, 68],      /* 8: 冲向右上 */
      [1040, -65, 3, 30]       /* 9: 冲向右上方 */
    ];

    /* 相邻主透视梁之间生成精密交叉钢桁架支杆（经典强透视建筑骨架！） */
    var trussPairs = [
      [0, 1, [0.16, 0.26, 0.39, 0.55, 0.75, 0.94]],
      [1, 2, [0.15, 0.25, 0.37, 0.52, 0.7, 0.9]],
      [3, 4, [0.18, 0.3, 0.44, 0.62, 0.82]],
      [4, 5, [0.16, 0.28, 0.43, 0.62, 0.84]],
      [7, 8, [0.2, 0.38, 0.62, 0.86]]
    ];
    for (var tp = 0; tp < trussPairs.length; tp++) {
      var bA = mainBeams[trussPairs[tp][0]];
      var bB = mainBeams[trussPairs[tp][1]];
      var stops = trussPairs[tp][2];
      for (var si = 0; si < stops.length - 1; si++) {
        var pA1 = lerpPt([vpX, vpY], [bA[0], bA[1]], stops[si]);
        var pB1 = lerpPt([vpX, vpY], [bB[0], bB[1]], stops[si]);
        var pA2 = lerpPt([vpX, vpY], [bA[0], bA[1]], stops[si + 1]);
        var pB2 = lerpPt([vpX, vpY], [bB[0], bB[1]], stops[si + 1]);
        var strutW = lerp(2.8, 12.5, stops[si]);
        root.appendChild(
          el("polygon", {
            points: pts(beam(pA1[0], pA1[1], pB2[0], pB2[1], strutW * 0.65, strutW)),
            fill: pal.ink
          })
        );
        if (si % 2 === 0) {
          root.appendChild(
            el("polygon", {
              points: pts(beam(pB1[0], pB1[1], pA2[0], pA2[1], strutW * 0.45, strutW * 0.78)),
              fill: pal.ink,
              opacity: 0.88
            })
          );
        }
      }
    }

    /* 绘制所有主透视黑梁 + 内部反切亮缝 */
    for (var mb = 0; mb < mainBeams.length; mb++) {
      var bm = mainBeams[mb];
      root.appendChild(
        el("polygon", {
          points: pts(beam(vpX, vpY, bm[0], bm[1], bm[2], bm[3])),
          fill: pal.ink,
          opacity: mb === 3 ? 0.82 : 0.98
        })
      );
      if (bm[3] >= 54) {
        var sP0 = lerpPt([vpX, vpY], [bm[0], bm[1]], 0.14);
        var sP1 = lerpPt([vpX, vpY], [bm[0], bm[1]], 0.96);
        root.appendChild(
          el("polygon", {
            points: pts(beam(sP0[0], sP0[1] - 4, sP1[0], sP1[1] - 11, 1.4, 10)),
            fill: pal.cut
          })
        );
        if (bm[3] >= 76) {
          root.appendChild(
            el("polygon", {
              points: pts(beam(sP0[0], sP0[1] + 6, sP1[0], sP1[1] + 18, 1, 5.5)),
              fill: pal.cut,
              opacity: 0.92
            })
          );
        }
      }
    }

    /* ---------- Layer 3: 原创「千米透视测距刻度轨」（取代原图左上孔洞高架） ---------- */
    /* 沿消失点向左上延伸的精密透视刻度线，间距按 1/z 非线性拉开 */
    var scaleEnd = [80, -35];
    var sDx = scaleEnd[0] - vpX;
    var sDy = scaleEnd[1] - vpY;
    var sLen = Math.hypot(sDx, sDy) || 1;
    var sNx = -sDy / sLen;
    var sNy = sDx / sLen;
    root.appendChild(
      el("line", {
        x1: vpX,
        y1: vpY,
        x2: scaleEnd[0],
        y2: scaleEnd[1],
        stroke: pal.ink,
        "stroke-width": 1.6
      })
    );
    var pStops = [0.14, 0.19, 0.25, 0.32, 0.4, 0.49, 0.59, 0.7, 0.82, 0.95];
    for (var ps = 0; ps < pStops.length; ps++) {
      var st = pStops[ps];
      var pt = lerpPt([vpX, vpY], scaleEnd, st);
      var major = ps % 3 === 0;
      var tickH = lerp(6, major ? 34 : 18, st);
      root.appendChild(
        el("line", {
          x1: pt[0],
          y1: pt[1],
          x2: pt[0] - sNx * tickH,
          y2: pt[1] - sNy * tickH,
          stroke: major ? pal.neon : pal.ink,
          "stroke-width": lerp(1.2, major ? 3.4 : 2.1, st)
        })
      );
    }

    /* 补充放射状极细加速线束（增强高速空间感） */
    for (var rl = 0; rl < 14; rl++) {
      var ang = Math.PI * 0.58 + rnd() * Math.PI * 1.15;
      var dist = 480 + rnd() * 1040;
      var ex = vpX + Math.cos(ang) * dist;
      var ey = vpY + Math.sin(ang) * dist;
      root.appendChild(
        el("polygon", {
          points: pts(beam(vpX, vpY, ex, ey, 0.7, 1.8 + rnd() * 6.5)),
          fill: pal.ink,
          opacity: 0.38 + rnd() * 0.48
        })
      );
    }

    /* ---------- Layer 4: 消失点碎裂星团 ---------- */
    for (var db = 0; db < 30; db++) {
      var dAng = rnd() * Math.PI * 2;
      var dRad = 18 + Math.pow(rnd(), 1.6) * 240;
      var cx = vpX + Math.cos(dAng) * dRad * 1.2;
      var cy = vpY + Math.sin(dAng) * dRad * 0.85;
      var s1 = 4 + rnd() * 16;
      var s2 = 2 + rnd() * 7.5;
      var rot = (dAng * 180) / Math.PI;
      var isNeonShard = rnd() < 0.26;
      root.appendChild(
        el("polygon", {
          points: pts([
            [cx - s1, cy - s2 * 0.4],
            [cx + s1 * 0.9, cy],
            [cx - s1 * 0.3, cy + s2]
          ]),
          fill: isNeonShard ? pal.neon : pal.ink,
          stroke: isNeonShard ? pal.neonOutline : "none",
          "stroke-width": isNeonShard ? 1.2 : 0,
          transform: "rotate(" + rot.toFixed(1) + " " + cx.toFixed(1) + " " + cy.toFixed(1) + ")"
        })
      );
    }

    /* ---------- Layer 5: 原创「黑描边荧光绿高速锥形光轨组」（锐利干脆，服从 1/z 透视） ---------- */
    /* 光轨 1：沿左上方主透视脊线高速切出，把荧光绿能量带入左半画布 */
    root.appendChild(
      el("polygon", {
        points: pts(beam(vpX - 18, vpY - 8, 120, -45, 2.6, 19)),
        fill: pal.neon,
        stroke: pal.neonOutline,
        "stroke-width": 2.3,
        "stroke-linejoin": "miter"
      })
    );

    /* 光轨 2A：中下前景主锥形光轨（一剑直劈底边，彻底告别粗钝折角） */
    root.appendChild(
      el("polygon", {
        points: pts(beam(vpX - 12, vpY + 8, 635, 995, 2.6, 25)),
        fill: pal.neon,
        stroke: pal.neonOutline,
        "stroke-width": 2.6,
        "stroke-linejoin": "miter"
      })
    );
    /* 光轨 2B：平行错位细副绿刃 + 极细黑加速伴生线 */
    root.appendChild(
      el("polygon", {
        points: pts(beam(vpX - 4, vpY + 14, 795, 995, 1.8, 9.5)),
        fill: pal.neon,
        stroke: pal.neonOutline,
        "stroke-width": 1.9
      })
    );
    root.appendChild(
      el("line", {
        x1: vpX - 28,
        y1: vpY + 22,
        x2: 590,
        y2: 995,
        stroke: pal.ink,
        "stroke-width": 1.7
      })
    );

    /* 光轨 3：右下方锋利高速短切信号刃 */
    root.appendChild(
      el("polygon", {
        points: pts(beam(vpX + 18, vpY + 14, 1650, 725, 2.6, 22)),
        fill: pal.neon,
        stroke: pal.neonOutline,
        "stroke-width": 2.3
      })
    );

    /* ---------- Layer 6: 全画幅均衡分布的精细工程十字锚点 ---------- */
    var marks = [
      [420, 145, 9],
      [935, 195, 10],
      [1460, 485, 11],
      [1135, 760, 9],
      [355, 830, 8]
    ];
    for (var mk = 0; mk < marks.length; mk++) {
      var mx = marks[mk][0];
      var my = marks[mk][1];
      var ms = marks[mk][2];
      var col = mk % 2 === 1 ? pal.neon : pal.ink;
      root.appendChild(
        el("line", { x1: mx - ms, y1: my, x2: mx + ms, y2: my, stroke: col, "stroke-width": 2 })
      );
      root.appendChild(
        el("line", { x1: mx, y1: my - ms, x2: mx, y2: my + ms, stroke: col, "stroke-width": 2 })
      );
    }

    svg.appendChild(root);
  }

  /* ========================================================================
     Variant 2: MANIFESTO（首页关于区 — 原创交叉斜切菱形线框与轻盈薄荷速度带）
     ======================================================================== */
  function renderManifesto(svg, seed) {
    var W = 1600;
    var H = 840;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var pal = palette();
    var rnd = mulberry32(seed || 42);
    var root = el("g", {});

    /* 原创斜向对称平行薄荷速度带（由左上向右下与右上向左下轻盈交叉） */
    var bands = [
      [960, -80, 1650, 480, 86, 130, pal.manifestoSoft],
      [1120, -60, 1660, 355, 34, 52, pal.manifestoMain],
      [1480, -40, 740, 880, 48, 84, pal.manifestoSoft],
      [1320, -60, 560, 890, 18, 30, pal.manifestoMain],
      [-40, 520, 620, 890, 32, 60, pal.manifestoSoft]
    ];
    for (var i = 0; i < bands.length; i++) {
      var b = bands[i];
      root.appendChild(
        el("polygon", {
          points: pts(beam(b[0], b[1], b[2], b[3], b[4], b[5])),
          fill: b[6]
        })
      );
    }

    /* 空心棱镜线框点缀 */
    var frames = [
      [1260, 390, -0.58, 220, 78],
      [1310, 440, 0.56, 180, 62],
      [280, 660, -0.54, 150, 46]
    ];
    for (var f = 0; f < frames.length; f++) {
      var fr = frames[f];
      root.appendChild(
        el("polygon", {
          points: pts(prism(fr[0], fr[1], fr[2], fr[3], fr[4], 0.45)),
          fill: "none",
          stroke: pal.manifestoLine,
          "stroke-width": 1.8
        })
      );
    }

    /* 细长加速针群 */
    for (var k = 0; k < 14; k++) {
      var kx = 650 + rnd() * 920;
      var ky = rnd() * 820;
      var kang = (k % 2 === 0 ? -34 : 32) * (Math.PI / 180);
      var klen = 120 + rnd() * 320;
      root.appendChild(
        el("line", {
          x1: kx,
          y1: ky,
          x2: kx + Math.cos(kang) * klen,
          y2: ky + Math.sin(kang) * klen,
          stroke: pal.manifestoLine,
          "stroke-width": 1.4,
          opacity: 0.65
        })
      );
    }

    svg.appendChild(root);
  }

  /* ========================================================================
     Variant 3: SUBHEAD（归档、项目、文章页页头 — 首页同级精密强透视桁架横幅）
     所有主梁贯通画框边缘无断头，配 X 形交叉钢桁架、测距刻度、悬浮线框与双道锥形荧光绿光轨
     ======================================================================== */
  function renderSubhead(svg, seed) {
    var W = 1600;
    var H = 460;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var pal = palette();
    var rnd = mulberry32(seed || 51);
    var root = el("g", {});

    /* 消失点稳稳锚定在右侧黄金可视区内，绝不跑出画面边缘 */
    var vpX = 1285 + (rnd() - 0.5) * 65;
    var vpY = 178 + (rnd() - 0.5) * 34;

    /* Layer 0: 平涂薄荷绿透视空间扇面 */
    var mintFans = [
      [
        [vpX - 24, vpY - 12],
        [480, -30],
        [360, 500],
        [1060, 500]
      ],
      [
        [vpX + 20, vpY - 10],
        [1640, 20],
        [1640, 410],
        [1360, 250]
      ]
    ];
    for (var mf = 0; mf < mintFans.length; mf++) {
      root.appendChild(
        el("polygon", {
          points: pts(mintFans[mf]),
          fill: mf === 0 ? pal.mintSoft : pal.mint,
          opacity: mf === 0 ? 0.92 : 0.86
        })
      );
    }

    /* Layer 1: 悬浮空心线框切环 */
    var rings = [
      { cx: 1015, cy: 195, ang: -0.26, rx: 195, ry: 62, sk: 0.48, sw: 1.4 },
      { cx: 1125, cy: 320, ang: 0.36, rx: 155, ry: 48, sk: -0.44, sw: 1.3 }
    ];
    for (var ri = 0; ri < rings.length; ri++) {
      var rg = rings[ri];
      root.appendChild(
        el("polygon", {
          points: pts(prism(rg.cx, rg.cy, rg.ang, rg.rx, rg.ry, rg.sk)),
          fill: "none",
          stroke: ri === 1 ? pal.neon : pal.inkWire,
          "stroke-width": rg.sw
        })
      );
    }

    /* Layer 2: 7 根全贯通冲出画框边缘的强透视黑梁（彻底杜绝中途平头截断） */
    var jitter = (rnd() - 0.5) * 70;
    var rays = [
      [340 + jitter, -65, 2.4, 34],     /* 0: 掠过顶左上方冲出顶边 */
      [710 + jitter, -65, 3, 46],       /* 1: 冲出中上顶边 */
      [470 + jitter, 535, 3.5, 58],     /* 2: 冲出左下底边 */
      [840 + jitter, 535, 3.5, 50],     /* 3: 冲出中下底边 */
      [1240 + jitter * 0.5, 535, 3, 36],/* 4: 冲出右下底边 */
      [1685, 395 + jitter * 0.4, 4, 68],/* 5: 冲出右中下边缘 */
      [1685, 18 + jitter * 0.3, 3.2, 46]/* 6: 冲出右上边缘 */
    ];

    /* Layer 3: 真正精密的 X 形交叉透视钢桁架支杆 */
    var pairs = [
      [0, 1, [0.16, 0.28, 0.43, 0.61, 0.82, 0.98]],
      [2, 3, [0.15, 0.26, 0.39, 0.55, 0.74, 0.95]],
      [3, 4, [0.18, 0.33, 0.52, 0.75, 0.96]],
      [5, 6, [0.18, 0.34, 0.54, 0.78, 0.98]]
    ];
    for (var pi = 0; pi < pairs.length; pi++) {
      var aRay = rays[pairs[pi][0]];
      var bRay = rays[pairs[pi][1]];
      var pStops = pairs[pi][2];
      for (var si = 0; si < pStops.length - 1; si++) {
        var a1 = lerpPt([vpX, vpY], [aRay[0], aRay[1]], pStops[si]);
        var b1 = lerpPt([vpX, vpY], [bRay[0], bRay[1]], pStops[si]);
        var a2 = lerpPt([vpX, vpY], [aRay[0], aRay[1]], pStops[si + 1]);
        var b2 = lerpPt([vpX, vpY], [bRay[0], bRay[1]], pStops[si + 1]);
        var sw = lerp(2.2, 9.5, pStops[si]);
        root.appendChild(
          el("polygon", {
            points: pts(beam(a1[0], a1[1], b2[0], b2[1], sw * 0.65, sw)),
            fill: pal.ink
          })
        );
        if (si % 2 === 0) {
          root.appendChild(
            el("polygon", {
              points: pts(beam(b1[0], b1[1], a2[0], a2[1], sw * 0.45, sw * 0.75)),
              fill: pal.ink,
              opacity: 0.88
            })
          );
        }
      }
    }

    /* 绘制主透视黑梁 + 精细反切白缝 */
    for (var i = 0; i < rays.length; i++) {
      var r = rays[i];
      root.appendChild(
        el("polygon", {
          points: pts(beam(vpX, vpY, r[0], r[1], r[2], r[3])),
          fill: pal.ink,
          opacity: i === 0 ? 0.82 : 0.97
        })
      );
      if (r[3] >= 46) {
        var p0 = lerpPt([vpX, vpY], [r[0], r[1]], 0.14);
        var p1 = lerpPt([vpX, vpY], [r[0], r[1]], 0.96);
        root.appendChild(
          el("polygon", {
            points: pts(beam(p0[0], p0[1] - 3, p1[0], p1[1] - 8, 1.2, 8.5)),
            fill: pal.ice
          })
        );
      }
    }

    /* Layer 4: 非线性透视测距刻度线 + 放射极细加速线 */
    var mEnd = [535 + jitter, -55];
    var mdx = mEnd[0] - vpX;
    var mdy = mEnd[1] - vpY;
    var mLen = Math.hypot(mdx, mdy) || 1;
    var mnx = -mdy / mLen;
    var mny = mdx / mLen;
    root.appendChild(
      el("line", {
        x1: vpX,
        y1: vpY,
        x2: mEnd[0],
        y2: mEnd[1],
        stroke: pal.ink,
        "stroke-width": 1.4
      })
    );
    var tStops = [0.16, 0.24, 0.34, 0.46, 0.6, 0.76, 0.93];
    for (var ti = 0; ti < tStops.length; ti++) {
      var ts = tStops[ti];
      var tPt = lerpPt([vpX, vpY], mEnd, ts);
      var isMaj = ti % 2 === 0;
      var th = lerp(5, isMaj ? 24 : 13, ts);
      root.appendChild(
        el("line", {
          x1: tPt[0],
          y1: tPt[1],
          x2: tPt[0] - mnx * th,
          y2: tPt[1] - mny * th,
          stroke: isMaj ? pal.neon : pal.ink,
          "stroke-width": lerp(1.1, isMaj ? 2.8 : 1.7, ts)
        })
      );
    }

    for (var rl = 0; rl < 10; rl++) {
      var ang = Math.PI * 0.55 + rnd() * Math.PI * 1.2;
      var dist = 360 + rnd() * 640;
      root.appendChild(
        el("polygon", {
          points: pts(beam(vpX, vpY, vpX + Math.cos(ang) * dist, vpY + Math.sin(ang) * dist, 0.6, 1.5 + rnd() * 4.5)),
          fill: pal.ink,
          opacity: 0.36 + rnd() * 0.44
        })
      );
    }

    /* Layer 5: 锋利双道黑描边荧光绿高速锥形光轨（零笨拙粗折角） */
    /* 主光轨：从消失点一剑斜劈出左下底边 */
    root.appendChild(
      el("polygon", {
        points: pts(beam(vpX - 10, vpY + 6, 650 + jitter, 530, 2.5, 21)),
        fill: pal.neon,
        stroke: pal.neonOutline,
        "stroke-width": 2.4,
        "stroke-linejoin": "miter"
      })
    );
    /* 平行细黑加速副线 */
    root.appendChild(
      el("line", {
        x1: vpX - 24,
        y1: vpY + 18,
        x2: 618 + jitter,
        y2: 530,
        stroke: pal.ink,
        "stroke-width": 1.6
      })
    );
    /* 副光轨：向右上或右下对角高速刺出 */
    root.appendChild(
      el("polygon", {
        points: pts(beam(vpX + 12, vpY + 8, 1665, 310 + jitter * 0.4, 2.2, 16)),
        fill: pal.neon,
        stroke: pal.neonOutline,
        "stroke-width": 2.1
      })
    );
    /* 顶左细脊绿刃 */
    root.appendChild(
      el("polygon", {
        points: pts(beam(vpX - 14, vpY - 6, 615 + jitter, -55, 1.8, 11)),
        fill: pal.neon,
        stroke: pal.neonOutline,
        "stroke-width": 1.8
      })
    );

    /* Layer 6: 消失点碎裂星团 + 精准十字锚点 */
    for (var d = 0; d < 22; d++) {
      var da = rnd() * Math.PI * 2;
      var dr = 14 + Math.pow(rnd(), 1.55) * 185;
      var dx = vpX + Math.cos(da) * dr * 1.15;
      var dy = vpY + Math.sin(da) * dr * 0.72;
      var sz = 3 + rnd() * 11;
      var rot = (da * 180) / Math.PI;
      var isN = rnd() < 0.3;
      root.appendChild(
        el("polygon", {
          points: pts([
            [dx - sz, dy - sz * 0.25],
            [dx + sz * 0.9, dy],
            [dx - sz * 0.2, dy + sz * 0.55]
          ]),
          fill: isN ? pal.neon : pal.ink,
          stroke: isN ? pal.neonOutline : "none",
          "stroke-width": isN ? 1.1 : 0,
          transform: "rotate(" + rot.toFixed(1) + " " + dx.toFixed(1) + " " + dy.toFixed(1) + ")"
        })
      );
    }

    var ptsCross = [
      [895, 110, 8],
      [1475, 290, 9],
      [1055, 375, 8]
    ];
    for (var c = 0; c < ptsCross.length; c++) {
      var cx = ptsCross[c][0];
      var cy = ptsCross[c][1];
      var cs = ptsCross[c][2];
      var cc = c === 1 ? pal.neon : pal.ink;
      root.appendChild(el("line", { x1: cx - cs, y1: cy, x2: cx + cs, y2: cy, stroke: cc, "stroke-width": 1.8 }));
      root.appendChild(el("line", { x1: cx, y1: cy - cs, x2: cx, y2: cy + cs, stroke: cc, "stroke-width": 1.8 }));
    }

    svg.appendChild(root);
  }

  function renderAllStages() {
    var stages = document.querySelectorAll("[data-moss-stage]");
    Array.prototype.forEach.call(stages, function (svg) {
      var mode = svg.getAttribute("data-moss-stage") || "poster";
      var seed = parseInt(svg.getAttribute("data-seed") || "26", 10);
      if (mode === "manifesto") renderManifesto(svg, seed);
      else if (mode === "subhead") renderSubhead(svg, seed);
      else renderPoster(svg, seed);
    });
  }

  /* 轻度滚动视差（仅对 Hero / Subhead，不打扰正文） */
  function initParallax() {
    if (REDUCED) return;
    var heroStage = document.querySelector(
      '.poster-hero [data-moss-stage], .sub-head [data-moss-stage], .article-head [data-moss-stage]'
    );
    if (!heroStage) return;
    var ticking = false;
    var update = function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        var y = window.pageYOffset || document.documentElement.scrollTop;
        var shift = Math.min(y, 900) * 0.08;
        heroStage.style.transform = "translate3d(0," + shift.toFixed(1) + "px,0) scale(1.03)";
        ticking = false;
      });
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  /* ---------- 黑白极性反色切换 ---------- */

  function initTheme() {
    var btns = document.querySelectorAll("[data-theme-toggle]");
    var syncButtons = function () {
      var dark = isDark();
      Array.prototype.forEach.call(btns, function (btn) {
        btn.setAttribute("aria-pressed", dark ? "true" : "false");
        var label = btn.querySelector("[data-theme-label]");
        if (label) label.textContent = dark ? "DARK" : "LIGHT";
      });
    };

    syncButtons();

    Array.prototype.forEach.call(btns, function (btn) {
      btn.addEventListener("click", function () {
        var next = isDark() ? "light" : "dark";
        if (next === "dark") {
          document.documentElement.setAttribute("data-theme", "dark");
        } else {
          document.documentElement.removeAttribute("data-theme");
        }
        try {
          window.localStorage.setItem(STORAGE_KEY, next);
        } catch (err) {
          /* ignore storage quota/privacy errors */
        }
        syncButtons();
        renderAllStages();
      });
    });
  }

  /* ---------- 信号切片故障字 ---------- */

  function initGlitch() {
    var targets = document.querySelectorAll("[data-glitch]");
    Array.prototype.forEach.call(targets, function (host) {
      if (host.getAttribute("data-glitch-ready") === "1") return;
      var text = host.getAttribute("data-glitch") || host.textContent;
      host.classList.add("glitch");
      host.setAttribute("data-glitch-ready", "1");
      ["a", "b"].forEach(function (variant) {
        var layer = document.createElement("span");
        layer.className = "glitch__layer glitch__layer--" + variant;
        layer.setAttribute("aria-hidden", "true");
        layer.textContent = text;
        host.appendChild(layer);
      });
    });
  }

  /* ---------- 导航交互 ---------- */

  function initNav() {
    var nav = document.querySelector(".nav");
    if (!nav) return;

    var toggle = nav.querySelector(".nav__toggle");
    var links = nav.querySelector(".nav__links");

    var onScroll = function () {
      nav.classList.toggle("is-stuck", window.pageYOffset > 20);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    var closeMenu = function () {
      nav.classList.remove("is-open");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    };

    if (toggle && links) {
      toggle.addEventListener("click", function () {
        var open = nav.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
      links.addEventListener("click", function (e) {
        if (e.target.closest("a")) closeMenu();
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && nav.classList.contains("is-open")) {
          closeMenu();
          toggle.focus();
        }
      });
    }
  }

  /* ---------- 文章阅读进度条 ---------- */

  function initReadProgress() {
    var bar = document.querySelector(".read-progress__bar");
    if (!bar) return;
    var ticking = false;
    var update = function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        var doc = document.documentElement;
        var max = doc.scrollHeight - window.innerHeight;
        var ratio = max > 0 ? Math.min(1, Math.max(0, window.pageYOffset / max)) : 0;
        bar.style.width = (ratio * 100).toFixed(2) + "%";
        ticking = false;
      });
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  /* ---------- 代码块一键复制 ---------- */

  function initCodeCopy() {
    var blocks = document.querySelectorAll(".prose pre");
    Array.prototype.forEach.call(blocks, function (pre) {
      if (pre.parentNode && pre.parentNode.classList && pre.parentNode.classList.contains("code-wrap")) {
        return;
      }
      var wrap = document.createElement("div");
      wrap.className = "code-wrap";
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "code-copy";
      btn.textContent = "COPY";
      btn.setAttribute("aria-label", "复制代码");
      wrap.appendChild(btn);

      var timer = null;
      btn.addEventListener("click", function () {
        var code = pre.querySelector("code");
        var text = code ? code.textContent : pre.textContent;
        var onSuccess = function () {
          btn.textContent = "COPIED ✓";
          btn.classList.add("is-done");
          clearTimeout(timer);
          timer = setTimeout(function () {
            btn.textContent = "COPY";
            btn.classList.remove("is-done");
          }, 1800);
        };
        var fallback = function () {
          try {
            var ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
            onSuccess();
          } catch (err) {
            btn.textContent = "FAIL";
          }
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(onSuccess, fallback);
        } else {
          fallback();
        }
      });
    });

    /* 移动端表格自动包裹横向滚动容器 */
    var tables = document.querySelectorAll(".prose table");
    Array.prototype.forEach.call(tables, function (tbl) {
      if (tbl.parentNode && tbl.parentNode.classList && tbl.parentNode.classList.contains("table-scroll")) {
        return;
      }
      var sc = document.createElement("div");
      sc.className = "table-scroll";
      tbl.parentNode.insertBefore(sc, tbl);
      sc.appendChild(tbl);
    });
  }

  /* ---------- 归档分类筛选（含实时计数与空态） ---------- */

  function initFilters() {
    var bar = document.querySelector("[data-filters]");
    if (!bar) return;
    var cards = document.querySelectorAll("[data-cat]");
    var countNode = document.querySelector("[data-filter-count]");
    var emptyNode = document.querySelector("[data-empty-state]");

    var apply = function (want) {
      var shown = 0;
      Array.prototype.forEach.call(cards, function (card) {
        var cats = (card.getAttribute("data-cat") || "").split(",");
        var match = want === "all" || cats.indexOf(want) !== -1;
        card.style.display = match ? "" : "none";
        if (match) shown++;
      });
      if (countNode) {
        countNode.textContent =
          "SHOWING " + String(shown).padStart(2, "0") + " / " + String(cards.length).padStart(2, "0");
      }
      if (emptyNode) {
        emptyNode.classList.toggle("is-visible", shown === 0);
      }
    };

    bar.addEventListener("click", function (e) {
      var btn = e.target.closest(".filter");
      if (!btn) return;
      var want = btn.getAttribute("data-filter") || "all";
      Array.prototype.forEach.call(bar.querySelectorAll(".filter"), function (f) {
        var active = f === btn;
        f.classList.toggle("is-active", active);
        f.setAttribute("aria-pressed", active ? "true" : "false");
      });
      apply(want);
    });

    apply("all");
  }

  /* ---------- 滚动揭示 ---------- */

  function initReveal() {
    var items = document.querySelectorAll(".reveal");
    if (!items.length) return;
    if (!("IntersectionObserver" in window) || REDUCED) {
      Array.prototype.forEach.call(items, function (n) {
        n.classList.add("is-in");
      });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var delay = parseInt(entry.target.getAttribute("data-delay") || "0", 10);
          setTimeout(function () {
            entry.target.classList.add("is-in");
          }, delay);
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    Array.prototype.forEach.call(items, function (n) {
      io.observe(n);
    });
  }

  /* ---------- 年份 ---------- */

  function initYear() {
    var nodes = document.querySelectorAll("[data-year]");
    var y = String(new Date().getFullYear());
    Array.prototype.forEach.call(nodes, function (n) {
      n.textContent = y;
    });
  }

  /* ---------- 启动 ---------- */

  function boot() {
    renderAllStages();
    initParallax();
    initTheme();
    initGlitch();
    initNav();
    initReadProgress();
    initCodeCopy();
    initFilters();
    initReveal();
    initYear();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  window.MOSS = {
    renderAllStages: renderAllStages
  };
})();
