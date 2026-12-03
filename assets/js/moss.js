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
     Variant 1: POSTER（QIANMI 原创双轴高速棱镜折流 + 千米测距标尺轨道）
     保留同源 Vectorheart 高对比平面语言，构图与符号 100% 原创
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

    /* 双轴交汇核心（位于画布右中偏下，避开左下标题与右上遥测标尺） */
    var hubX = 1170;
    var hubY = 475;

    /* ---------- Layer 0: 原创平涂薄荷绿大棱镜底块 ---------- */
    var mintShapes = [
      prism(1180, 410, -0.58, 430, 145, 0.55),
      prism(1360, 690, 0.46, 360, 110, -0.4),
      prism(870, 140, -0.58, 290, 74, 0.5)
    ];
    for (var m = 0; m < mintShapes.length; m++) {
      root.appendChild(
        el("polygon", {
          points: pts(mintShapes[m]),
          fill: m === 2 ? pal.mintSoft : pal.mint,
          opacity: 0.92
        })
      );
    }

    /* ---------- Layer 1: 原创空心多面体线框棱镜（Wireframe Facets） ---------- */
    var wirePrisms = [
      { cx: 1125, cy: 430, ang: -0.58, rx: 320, ry: 115, sk: 0.5, sw: 1.8 },
      { cx: 1215, cy: 505, ang: -0.58, rx: 250, ry: 82, sk: 0.5, sw: 1.4 },
      { cx: 1265, cy: 365, ang: 0.46, rx: 290, ry: 72, sk: -0.45, sw: 1.6 },
      { cx: 955, cy: 260, ang: -0.58, rx: 160, ry: 48, sk: 0.55, sw: 1.3 }
    ];
    for (var wp = 0; wp < wirePrisms.length; wp++) {
      var w = wirePrisms[wp];
      root.appendChild(
        el("polygon", {
          points: pts(prism(w.cx, w.cy, w.ang, w.rx, w.ry, w.sk)),
          fill: "none",
          stroke: wp === 1 ? pal.neon : pal.inkWire,
          "stroke-width": w.sw
        })
      );
    }

    /* ---------- Layer 2: 双轴主黑结构切流（Axis A 升空主轴 + Axis B 俯冲反切轴） ---------- */
    /* Axis A：从底中偏左向右上角凌厉升空 */
    var axisA = [
      [510, 1020, 1690, 165, 96, 26],
      [695, 1020, 1690, 315, 58, 12],
      [840, 1030, 1680, 445, 24, 6],
      [340, 1010, 1520, -40, 14, 4]
    ];
    /* Axis B：从顶部中偏左向右下角反切俯冲，与 Axis A 剧烈交叉 */
    var axisB = [
      [560, -70, 1660, 745, 52, 92],
      [790, -60, 1670, 585, 18, 42],
      [420, -50, 1540, 990, 9, 26]
    ];

    /* 绘制 Axis B（底层反切结构） */
    for (var ib = 0; ib < axisB.length; ib++) {
      var bb = axisB[ib];
      root.appendChild(
        el("polygon", {
          points: pts(beam(bb[0], bb[1], bb[2], bb[3], bb[4], bb[5])),
          fill: pal.ink,
          opacity: ib === 2 ? 0.65 : 0.94
        })
      );
      /* 主反切梁内嵌白色精密割缝 */
      if (ib === 0) {
        var cutB0 = lerpPt([bb[0], bb[1]], [bb[2], bb[3]], 0.12);
        var cutB1 = lerpPt([bb[0], bb[1]], [bb[2], bb[3]], 0.94);
        root.appendChild(
          el("polygon", {
            points: pts(beam(cutB0[0], cutB0[1] - 5, cutB1[0], cutB1[1] - 9, 4, 14)),
            fill: pal.cut
          })
        );
      }
    }

    /* 绘制 Axis A（前景高速主切流） */
    for (var ia = 0; ia < axisA.length; ia++) {
      var ba = axisA[ia];
      root.appendChild(
        el("polygon", {
          points: pts(beam(ba[0], ba[1], ba[2], ba[3], ba[4], ba[5])),
          fill: pal.ink,
          opacity: ia === 3 ? 0.55 : 0.98
        })
      );
      if (ia === 0 || ia === 1) {
        var cA0 = lerpPt([ba[0], ba[1]], [ba[2], ba[3]], 0.08);
        var cA1 = lerpPt([ba[0], ba[1]], [ba[2], ba[3]], 0.92);
        root.appendChild(
          el("polygon", {
            points: pts(beam(cA0[0], cA0[1] + 7, cA1[0], cA1[1] + 2, 12, 3)),
            fill: pal.cut
          })
        );
      }
    }

    /* ---------- Layer 3: 原创「千米测距刻度轨」（Metric Distance Scale） ---------- */
    var rStart = [585, 860];
    var rEnd = [1575, 130];
    root.appendChild(
      el("line", {
        x1: rStart[0],
        y1: rStart[1],
        x2: rEnd[0],
        y2: rEnd[1],
        stroke: pal.ink,
        "stroke-width": 1.6
      })
    );
    var rdx = rEnd[0] - rStart[0];
    var rdy = rEnd[1] - rStart[1];
    var rLen = Math.hypot(rdx, rdy) || 1;
    var rnx = -rdy / rLen;
    var rny = rdx / rLen;
    var ticks = 28;
    for (var tk = 1; tk < ticks; tk++) {
      var t = tk / ticks;
      var tp = lerpPt(rStart, rEnd, t);
      var major = tk % 5 === 0;
      var tLen = major ? 28 : 11;
      root.appendChild(
        el("line", {
          x1: tp[0],
          y1: tp[1],
          x2: tp[0] - rnx * tLen,
          y2: tp[1] - rny * tLen,
          stroke: major ? pal.neon : pal.ink,
          "stroke-width": major ? 3.2 : 1.5
        })
      );
      if (major) {
        root.appendChild(
          el("line", {
            x1: tp[0],
            y1: tp[1],
            x2: tp[0] + rnx * 8,
            y2: tp[1] + rny * 8,
            stroke: pal.ink,
            "stroke-width": 1.8
          })
        );
      }
    }

    /* ---------- Layer 4: 原创「平行错位黑边荧光绿双刃光束」（Signal Blades） ---------- */
    /* 主信号刃：从交汇区高速斜劈向右上 */
    root.appendChild(
      el("polygon", {
        points: pts(blade(785, 760, 1625, 145, 15, 42)),
        fill: pal.neon,
        stroke: pal.neonOutline,
        "stroke-width": 3,
        "stroke-linejoin": "miter"
      })
    );
    /* 错位副信号细刃：平行上方短切 */
    root.appendChild(
      el("polygon", {
        points: pts(blade(965, 565, 1630, 75, 6.5, 22)),
        fill: pal.neon,
        stroke: pal.neonOutline,
        "stroke-width": 2.2
      })
    );
    /* 俯冲轴短切加速信号片（沿 Axis B 折射） */
    root.appendChild(
      el("polygon", {
        points: pts(blade(1095, 405, 1635, 815, 11, 30)),
        fill: pal.neon,
        stroke: pal.neonOutline,
        "stroke-width": 2.6
      })
    );
    /* 交汇点高亮荧光绿黑边棱镜碎片 */
    root.appendChild(
      el("polygon", {
        points: pts(prism(hubX - 24, hubY - 12, -0.58, 52, 20, 0.55)),
        fill: pal.neon,
        stroke: pal.neonOutline,
        "stroke-width": 2.6
      })
    );

    /* ---------- Layer 5: 交汇区高速飞散锐角碎屑 & 准星 ---------- */
    for (var s = 0; s < 32; s++) {
      var pickAxis = rnd() < 0.6;
      var baseAng = pickAxis ? -0.62 : 0.64;
      var along = (rnd() - 0.45) * 680;
      var perp = (rnd() - 0.5) * 340;
      var sx = hubX + Math.cos(baseAng) * along - Math.sin(baseAng) * perp;
      var sy = hubY + Math.sin(baseAng) * along + Math.cos(baseAng) * perp;
      if (sx < 560) continue; /* 严格保护左侧文案呼吸区 */
      var rx = 8 + rnd() * 26;
      var ry = 2.5 + rnd() * 9;
      var mode = rnd();
      if (mode < 0.24) {
        /* 荧光绿黑边小碎棱镜 */
        root.appendChild(
          el("polygon", {
            points: pts(prism(sx, sy, baseAng, rx, ry, 0.5)),
            fill: pal.neon,
            stroke: pal.neonOutline,
            "stroke-width": 1.4
          })
        );
      } else if (mode < 0.52) {
        /* 空心锐角线框片 */
        root.appendChild(
          el("polygon", {
            points: pts(prism(sx, sy, baseAng, rx * 1.15, ry * 1.25, 0.5)),
            fill: "none",
            stroke: pal.ink,
            "stroke-width": 1.5
          })
        );
      } else {
        /* 实心纯黑刀片碎屑 */
        root.appendChild(
          el("polygon", {
            points: pts(prism(sx, sy, baseAng, rx, ry, 0.6)),
            fill: pal.ink
          })
        );
      }
    }

    /* 精致十字坐标锚点 */
    var crosses = [
      [885, 290, 9],
      [1440, 495, 11],
      [1010, 740, 10],
      [1315, 215, 9]
    ];
    for (var c = 0; c < crosses.length; c++) {
      var cx = crosses[c][0];
      var cy = crosses[c][1];
      var cs = crosses[c][2];
      var cc = c % 2 === 0 ? pal.ink : pal.neon;
      root.appendChild(
        el("line", { x1: cx - cs, y1: cy, x2: cx + cs, y2: cy, stroke: cc, "stroke-width": 2 })
      );
      root.appendChild(
        el("line", { x1: cx, y1: cy - cs, x2: cx, y2: cy + cs, stroke: cc, "stroke-width": 2 })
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
     Variant 3: SUBHEAD（归档、项目、文章页页头 — 右侧双轴斜切浓缩版）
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

    var cx = 1260 + (rnd() - 0.5) * 110;
    var cy = 230 + (rnd() - 0.5) * 40;

    /* 右侧平涂薄荷几何面 */
    root.appendChild(
      el("polygon", {
        points: pts(prism(cx + 40, cy, -0.52, 340, 115, 0.5)),
        fill: pal.mint,
        opacity: 0.8
      })
    );

    /* 空心棱镜框 */
    root.appendChild(
      el("polygon", {
        points: pts(prism(cx - 20, cy + 10, -0.52, 230, 74, 0.5)),
        fill: "none",
        stroke: pal.inkWire,
        "stroke-width": 1.6
      })
    );

    /* 双轴高速黑梁（集中在右半 55%~100%，左侧留白给标题） */
    root.appendChild(
      el("polygon", {
        points: pts(beam(860, 500, 1650, -30, 54, 18)),
        fill: pal.ink,
        opacity: 0.94
      })
    );
    root.appendChild(
      el("polygon", {
        points: pts(beam(940, -40, 1640, 490, 22, 52)),
        fill: pal.ink,
        opacity: 0.88
      })
    );
    /* 反切白缝 */
    root.appendChild(
      el("polygon", {
        points: pts(beam(910, 480, 1610, 5, 7, 2)),
        fill: pal.ice
      })
    );

    /* 单道黑边荧光绿斜切信号刃 */
    root.appendChild(
      el("polygon", {
        points: pts(blade(990, 455, 1630, 28, 10, 28)),
        fill: pal.neon,
        stroke: pal.neonOutline,
        "stroke-width": 2.4
      })
    );

    /* 微量碎屑 */
    for (var d = 0; d < 14; d++) {
      var dx = 920 + rnd() * 640;
      var dy = 40 + rnd() * 380;
      var rx = 6 + rnd() * 18;
      var ry = 2 + rnd() * 6;
      root.appendChild(
        el("polygon", {
          points: pts(prism(dx, dy, -0.56, rx, ry, 0.5)),
          fill: rnd() < 0.32 ? pal.neon : pal.ink,
          stroke: pal.neonOutline,
          "stroke-width": rnd() < 0.32 ? 1.2 : 0
        })
      );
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
