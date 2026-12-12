# wxhl · 高中物理立体受力分析可视化

用 [three.js](https://threejs.org/) 把「斜面 + 挡板」这类立体受力分析题做成可交互的 3D 矢量图。

**所有力箭头严格按同一比例尺绘制**（设 `mg = 1.00` 单位），避免教科书示意图「看着差不多」造成的误解 —— 箭头长度就是力的真实比值，可以直接用眼睛量。

🔗 **在线演示**：<https://dannyhsuehx.github.io/wxhl/>

---

## 目录结构

```text
wxhl/
├── index.html      # 目录页：列出所有学生及其可视化入口
├── README.md
├── vendor/         # three.js 本体（所有学生共用一份，不依赖境外 CDN）
│   ├── three.module.min.js
│   └── addons/controls/OrbitControls.js
└── fengzx/
    ├── 1212.html   # 单文件应用：three.js + 原生 JS，无构建步骤
    └── 2025年高考物理试卷（山东卷）（空白卷）_20261212233752.pdf
                    # 原题卷（官方空白卷，无答案无个人信息）
```

原题与可视化放在同一目录，方便对照 —— 翻到卷子的那道题，直接切到页面看受力分解。

---

## 这道题在算什么

斜面倾角为 `θ`，物块沿斜面上的挡板 `MN` 下滑，`MN` 与水平面所成角同样是 `θ`（`∠MNQ = θ`）。

### 第一次分解：重力

| 分量 | 大小 | 方向 |
|---|---|---|
| `G⊥` | `mg cosθ` | 垂直斜面 |
| `G坡` | `mg sinθ` | 沿正下坡方向 |

### 第二次分解：`G坡`（在斜面平面内）

| 分量 | 大小 | 方向 |
|---|---|---|
| `G∥` | `mg sinθ cosθ` | 沿 `MN` 向下（运动方向） |
| `G挡` | `mg sin²θ` | 压向挡板 |

### 支持力与摩擦力

挡板的法线**落在斜面平面内**，所以垂直斜面方向只有 `mg cosθ`，因此：

- `N₁ = mg cosθ`（斜面支持力）
- `N₂ = mg sin²θ`（挡板支持力）

两个摩擦力都沿 `MN` 方向、阻碍下滑：

- `f₁ = μN₁`（斜面摩擦力）
- `f₂ = μN₂`（挡板摩擦力）

### 沿 `MN` 方向的动力学方程

```text
ma = mg sinθ cosθ − μ(mg cosθ + mg sin²θ)

a = g[sinθ cosθ − μ(cosθ + sin²θ)]
```

页面右下角实时显示当前 `θ`、`μ` 下的 `a`（`g = 9.8 m/s²`）。当 `μ` 大到让 `a < 0` 时，物块实际不会下滑。

---

## 交互功能

- **滑块调参**：坡面倾角 `θ`（15°–50°）、动摩擦因数 `μ`（0–0.6）
- **动画**：物块沿 `MN` 自动下滑，可暂停 / 继续 / 重置位置
- **预设视角**：原题立体视角、垂直坡面俯视、沿 `MN` 线看挡板（也可以自由拖拽旋转、滚轮缩放）
- **逐个开关力矢量**：真实受力（实线）与重力正交分解（虚线）分两组，可独立勾选
- **实时比值**：每个箭头右侧显示该力相对 `mg` 的比值

---

## 本地运行

`three.js` 已**下载到仓库本地**（`vendor/` 目录），通过 importmap 引用，**不依赖任何境外 CDN** —— 在国内网络下打开也不会卡在 CDN 上、不会白屏。

**不需要 npm install，也不需要构建。**

最简单的方式 —— 直接用浏览器打开：

```bash
open fengzx/1212.html
```

推荐用本地服务器（部分浏览器对 `file://` 下的 ES Module 有限制）：

```bash
python3 -m http.server 8899
# 然后访问 http://127.0.0.1:8899/fengzx/1212.html
```

---

## 技术栈

| 项 | 值 |
|---|---|
| three.js | `0.169.0` —— **本地 vendor**（`vendor/three.module.min.js`，压缩版 671KB） |
| 附加模块 | `vendor/addons/controls/OrbitControls.js`（31KB） |
| 渲染 | WebGL，`OrbitControls` 轨道控制 |
| 语言 | 原生 ES Module JavaScript，无框架 |
| 构建 | 无 —— 改完直接提交，GitHub Pages 自动部署 |
| 部署 | GitHub Pages（`main` 分支根目录） |

### 为什么把 three.js 放进仓库

实测国内访问速度（从国内网络实测）：

| 资源 | 首字节耗时 |
|---|---|
| GitHub Pages 站点本身 | **0.79s** |
| unpkg（境外 CDN） | 5.35s ← 原本的瓶颈 |
| jsdelivr（境外 CDN） | 3.08s |

GitHub Pages 本身国内直连没问题，**但境外 CDN 很慢**。把 three.js 放进仓库后，所有资源都从同一个 Fastly 节点发出，稳定在 1 秒内，且不依赖任何第三方的存续。

> 后续升级 three.js 版本时，替换 `vendor/` 下对应文件即可，页面代码无需改动。

---

## 目录约定

仓库根目录是**案例目录页**，按学生分子目录存放各自的案例：

```text
wxhl/
├── index.html      # 目录页：列出所有学生及其可视化入口
├── vendor/         # three.js 本体，所有学生共用一份
└── <学生名>/
    ├── <日期>.html # 该学生的可视化单文件
    └── *.pdf       # 原题卷
```

当前包含 `fengzx/1212.html`（12 月 12 日的课）。

**新增一个学生时：**

1. 新建 `<学生名>/` 目录，把可视化 HTML 和原题卷放进去
2. 在页面的 importmap 里指向共享的 `vendor/`（路径是 `../vendor/`，因为页面在 `<学生名>/` 下）：

   ```html
   <script type="importmap">
     {
       "imports": {
         "three": "../vendor/three.module.min.js",
         "three/addons/": "../vendor/addons/"
       }
     }
   </script>
   ```

3. 在根目录 `index.html` 的 `CASES` 数组里追加一条（学生名、日期、标题、说明、链接）
4. 提交推送，GitHub Pages 自动重新部署

根目录 `index.html` 是纯静态页面，无需构建；`CASES` 里每条记录对应一个学生卡片，链接直接指向该学生目录下的文件。
