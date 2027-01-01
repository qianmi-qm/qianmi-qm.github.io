# QIANMI // 个人博客

一个 **MOSS Vectorheart 平面矢量风格** 的个人博客。**纯静态 HTML / CSS / JavaScript，零依赖、零构建**，直接托管在 GitHub Pages 上。

视觉灵感来自音游矢量楔形 CD 封面与实验平面海报（纯白 / 极浅冰青底色 + 锐利纯黑透视桁架 + 黑描边荧光绿信号带 + 宽体展示字与信号切片故障动效），并支持右上角一键黑白极性反色切换。

在线访问：<https://qianmi-qm.github.io>

---

## 站点结构

| 页面 | 文件 | 作用 |
|------|------|------|
| 主页 | `index.html` | 原创 Vectorheart 海报首屏、双轨信号带、编辑部文章索引、反转项目区、冰青底关于我 |
| 文章 | `archive.html` | 文章归档列表、实时计数与分类筛选（含空态提示） |
| 项目 | `projects.html` | 精选公开项目展示与建设中路线 |
| 长文 | `posts/*.html` | 顶部阅读进度条、高对比排版、响应式表格与代码块一键复制 |

目前站点已收录 3 篇文章与 2 个精选项目（个人博客本身与千米考研高等数学 AI 刷题讲解平台），后续会持续更新。

## 为什么不用框架

- **不用 npm、不用打包**——想改哪里就直接改对应静态文件，推送即上线。
- **零构建故障与零依赖腐化**，页面极轻、首屏秒开。
- **完全自由的视觉控制**：程序化矢量透视空间、45° 切角边框、双主题极性反色全部用原生 CSS 与 Vanilla JS 精准实现。

唯一的外部资源为 Google Fonts（`Michroma`、`JetBrains Mono` 与 `Noto Sans SC`），用于宽体平面标题、等宽技术标注与中文正文排版。

## 视觉与工程亮点

### 1. 原创强透视桁架矢量引擎（`assets/js/moss.js`）

首页与各内页背景里的四向强透视钢桁架、千米非线性测距刻度轨、悬浮空心线框切环、浅薄荷透视面以及黑描边荧光绿锥形光轨，**没有一张位图**，全部由原生 JS 通过确定性种子（`mulberry32`）实时计算 SVG 路径生成：

- `data-moss-stage="poster"`：首页广角单点强透视桁架 + 千米测距刻度轨 + 黑边荧光绿高速锥形光轨。
- `data-moss-stage="manifesto"`：冰青白底 + 交叉薄荷速度带与空心菱形线框。
- `data-moss-stage="subhead"`：内页与文章页右侧聚焦强透视精简桁架与双道锥形光轨。
- 支持一键切换黑白反色模式并实时重绘全部矢量画布，同时遵循 `prefers-reduced-motion`。

### 2. 白底平面海报 + 局部纯黑反转 + 一键极性反色

全站严守 **纯白 / 极浅冰青、纯黑、荧光绿** 高对比语言：首页主体与阅读页以清爽高明度白底/冰青底为主，项目区与页脚以纯黑高对比反转；点击右上角 `LIGHT / DARK` 按钮即可全站极性反色并持久化至 `localStorage`。

### 3. 零阴影裁切的 45° 切角容器与信号切片故障字

通过双伪元素多边形描边配合宿主 `drop-shadow`，彻底避免 `clip-path` 裁剪硬阴影的问题；主标题保留并升级了黑白 + 荧光绿高频水平切片故障字动效，兼具海报锐度与交互张力。

## 目录结构

```text
.
├── index.html              # 主页
├── archive.html            # 文章归档
├── projects.html           # 项目展示
├── posts/
│   ├── 2026-annual-report.html
│   ├── kaoyan-math-platform.html
│   └── moss-blog-build.html
├── assets/
│   ├── css/
│   │   └── moss.css        # 全站样式与双主题设计令牌
│   └── js/
│       └── moss.js         # 消失点透视矢量引擎与交互脚本
├── .nojekyll               # 告诉 GitHub Pages 跳过 Jekyll 处理
└── .gitignore
```

## 本地预览

直接双击 `index.html` 即可打开，或启动本地静态服务器（行为与线上完全一致）：

```bash
python -m http.server 8000
# 打开 http://localhost:8000
```

## 发布到 GitHub Pages

```bash
git add -A
git commit -m "feat: redesign blog with MOSS Vectorheart visual system"
git push origin main
```
