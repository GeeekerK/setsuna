# 刹那 · Setsuna｜刹那花鉴

> **为美之一瞬，留一帧物哀。**
> せつな — 一瞬の美を、永遠に。

一部非商业的日本女性盛放影像志。从战后 1949 年之后的银幕微光出发，穿过泡沫经济全盛的霓虹顶峰，停在 2019 年 5 月改元令和之前——像《诗经》里的采诗官一样，把出名女性人生中最盛放的那几年收进花鉴。

**只留盛放一瞬。不拍凋零，不问迟暮。**

- 线上预览（GitHub Pages 启用后）：<https://geeekerk.github.io/setsuna/>
- 代码仓库：<https://github.com/GeeekerK/setsuna>
- 提名人物 / 版权与肖像下架：[Issues](https://github.com/GeeekerK/setsuna/issues/new/choose)

---

## 目录

- [一、项目立意](#一项目立意)
- [二、策展规则（硬性）](#二策展规则硬性)
- [三、五个年代篇章与首批入藏](#三五个年代篇章与首批入藏)
- [四、前端设计与交互](#四前端设计与交互)
- [五、技术架构与目录结构](#五技术架构与目录结构)
- [六、本地开发与验证](#六本地开发与验证)
- [七、部署到 GitHub Pages](#七部署到-github-pages)
- [八、Cloudflare R2 影像托管](#八cloudflare-r2-影像托管)
- [九、版权原则与许可](#九版权原则与许可)

---

## 一、项目立意

**命名来自日本「物哀」（もののあはれ, mono no aware）与「刹那」：**

花朵明知会凋零，盛放的当下才格外动人；时代美人不是永远停在照片里的标本，而是一个时代审美、胶片技术、镜头语言与集体欲望共同凝结成的切片。

项目用《诗经》「采风」的方式做三层记录：

1. **时代的风**：每个年代的大众媒介（黑白胶片、彩色电视、昭和歌谣、月九电视剧、写真文化、流媒体）如何塑造“美”的标准；
2. **共通的审美坐标**：清冽、明艳、英气、空灵、哀愁感……不同年代的女性共享相似的心动标签，方便跨年代回响；
3. **各自的笔触**：每个年代独属的妆造、光影、神态与镜头气质。

## 二、策展规则（硬性）

所有规则不仅写在文档里，也由 `src/lib/schema.mjs`（Zod 4）与 `scripts/validate-data.mjs` 在构建前强制拦截：

| 规则 | 口径 | 校验方式 |
| --- | --- | --- |
| **地域范围** | 仅限日本（`countryLabel === '日本'`） | Schema 与校验脚本双重检查 |
| **时间窗（巅峰发生年份）** | `peakYears` 必须整体落在 **1950–2018**：战后 1949 之后起算，2019 年 5 月改元令和之前的 2018 年末止 | 硬校验 |
| **为何不按出生年份** | 1950 年代的银幕标志（如原节子、高峰秀子）出生于 1920 年代，但巅峰在 1950 年代。因此限制的是**影像巅峰年份**，不是出生年份（`born` 允许 1900–2000） | 硬校验 |
| **只写巅峰、不写晚年** | 作品 `works`、大事记 `milestones`、影像年份 `media.year` 必须全部落在本人 `peakYears` 内；禁止 `laterLife` 字段，文案不得出现“晚年” | 硬校验 |
| **类别** | `actress`（银幕与电视女优）/ `idol`（歌手与偶像） | 枚举校验 |
| **事实核验状态** | `curated-draft`（策展初稿，待交叉核验）或 `verified`（已对照可靠来源核验） | 前端人物页明确展示标签 |

## 三、五个年代篇章与首批入藏

当前入藏 **5 个年代篇章、26 位人物**（战后银幕 3 · 高速成长 4 · 歌谣黄金 3 · 泡沫全盛 6 · 平成流金 10）：

1. **战后银幕黎明** `postwar-golden`（1950–1959，花信：白木兰）：原节子、高峰秀子、京町子
2. **高速成长与银幕群星** `seichou-screen`（1960–1973，花信：菖蒲）：吉永小百合、倍赏千惠子、富司纯子、梶芽衣子
3. **歌谣黄金与明星诞生** `idol-kayo`（1972–1980，花信：山茶）：山口百惠、樱田淳子、都春美
4. **泡沫经济全盛与霓虹顶峰** `bubble-apex`（1980–1991，花信：夜樱，本站核心篇章）：松田圣子、中森明菜、药师丸博子、小泉今日子、工藤静香、菊池桃子
5. **平成流金至令和门前** `heisei-shimmer`（1992–2018，花信：含羞草）：中山美穗、和久井映见、常盘贵子、松岛菜菜子、深田恭子、长泽雅美、新垣结衣、北川景子、石原里美、白石麻衣

## 四、前端设计与交互

整体气质参考 **Claude 官网的暖纸编辑美学（warm editorial minimalism）**，叠加昭和手账与植物标本馆的拼贴语言：

- **配色与材质**：暖奶油纸底 `#F5F3EC`、墨色 `#1F1E1B`、陶土橘 `#D97757`，配以暖金、鼠尾草、雾粉点缀；支持「米白 / 月夜」双主题（默认米白，记忆在 `localStorage`）。
- **背景氛围**：3 颗高斯模糊（`blur(90px)`）缓慢漂移的极光色球，克制而有呼吸感。
- **首页交互**：
  - 巨大衬线标题（Instrument Serif + Shippori Mincho + Noto Serif SC，断网自动回退本地宋体/明朝体）+ 四张和纸胶带拍立得手账拼贴 + 旋转邮戳圆章；
  - 倾斜 3° 的黑色跑马灯（悬停暂停）；
  - **五胶片格交互手风琴**：悬停或点击展开对应年代篇章（移动端自动切换为纵向手风琴）；
  - **Bento 年代花信拼盘**：泡沫经济篇占 4 格大图位领头，其余年代环绕排布。
- **卡片微交互**：`data-tilt` 指针跟随 3D 微倾、IntersectionObserver 滚动渐入（使用 CSS `translate` 属性，避免与悬停 `transform` 冲突）。
- **盛放档案筛选**：关键词（中文名 / 日文原名 / 罗马字 / 别名 / 出生地）+ 年代篇章 + 身份类别 + 12 种「美的坐标」气质标签 + 3 种排序，筛选状态实时同步到 URL 查询参数，可直接分享链接。
- **纯内联 SVG 花谱版画**：8 种手绘感植物矢量图（`FlowerArt.astro`），按每位人物专属三色色板着色，配竖排姓名与朱印「刹那」。

## 五、技术架构与目录结构

- **框架**：Astro 7（纯静态 SSG，零前端框架运行时）+ TypeScript + 原生 CSS
- **数据校验**：JSON 文件 + Zod 4 解析（不依赖 Astro Content Collections，便于直接改 JSON）
- **媒体存储**：代码托管在 GitHub；图片与多媒体存放在 **Cloudflare R2**，通过 `PUBLIC_MEDIA_BASE_URL` 注入域名

```text
.
├── src/
│   ├── data/
│   │   ├── eras.json               # 5 个年代篇章策展文案
│   │   └── people/*.json           # 26 位人物档案（一人一文件）
│   ├── lib/
│   │   ├── schema.mjs              # Zod Schema 与全部硬性策展规则
│   │   ├── archive.ts              # 读取、排序、共鸣标签与纪年计算
│   │   ├── media.ts                # 可托管媒体判定与 R2 URL/srcset 生成
│   │   ├── site.ts                 # 站点元信息与链接
│   │   └── url.ts                  # withBase() 子路径安全链接
│   ├── components/                 # FlowerArt / BotanicalPortrait / PersonCard / Header / Footer
│   ├── layouts/BaseLayout.astro    # 双主题、光球背景、渐入与 3D 微倾脚本
│   ├── pages/                      # 首页 / archive / timeline / eras/[slug] / people/[slug] / about / 404
│   └── styles/global.css           # Claude 风视觉系统与响应式规则
├── scripts/
│   ├── validate-data.mjs           # 构建前数据硬校验
│   ├── ingest-media.mjs            # 授权原图 -> 3 档 WebP -> 上传 R2 -> 回写 JSON
│   └── smoke-test.mjs              # 零依赖 CDP 浏览器冒烟测试（7 项）
├── docs/                           # 架构说明、R2 开通指南、采风手册
└── .github/                        # GitHub Pages 部署/校验工作流与 Issue 模板
```

## 六、本地开发与验证

环境要求：**Node.js >= 22.23.4**（Astro 7 要求）+ **pnpm 8.15.5**。

```bash
pnpm install
pnpm dev          # 本地开发 http://localhost:4321
pnpm validate     # 校验 5 篇章 + 26 人物 JSON 规则
pnpm check        # astro check 类型检查
pnpm build        # validate + 静态构建 36 个页面到 dist/
pnpm preview      # 预览构建产物
```

另附真实浏览器冒烟测试（不依赖 Playwright 包，直接通过 CDP 驱动本机 Edge / Chrome）：

```bash
# 先在终端 A 保持 pnpm preview 运行（或设置 BASE_URL）
EDGE_PATH="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" pnpm smoke
# Linux/macOS 可省略 EDGE_PATH，脚本会自动探测常见浏览器路径
```

覆盖断言：桌面与移动端无横向溢出、胶片手风琴互斥展开、月夜主题切换与本地记忆、档案页关键词筛选与 URL 同步、URL 参数直达筛选、人物页只含巅峰内容。

## 七、部署到 GitHub Pages

仓库已内置 `.github/workflows/deploy.yml`（Node 24 + pnpm，构建时注入 `PUBLIC_BASE_PATH=/setsuna`）。

首次启用步骤：

1. 仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**（`.github/workflows/deploy.yml` 中的 `configure-pages` 也会尝试自动开启）；
2. 推送代码到 `main` 分支即自动触发部署；
3. 若绑定了自定义域名，请在仓库 **Settings → Secrets and variables → Actions → Variables** 中设置 `PUBLIC_SITE_URL` 并把 `PUBLIC_BASE_PATH` 改为 `/`（修改 `deploy.yml` 的 env 或在仓库 Variables 覆盖）。

## 八、Cloudflare R2 影像托管

原始图片与展示用 WebP **不进入 Git 代码仓库**，统一托管在 Cloudflare R2 桶 `setsuna-media`（已开通公网读取，默认源 `https://pub-0ea77a8fecb04f13860aadfa8cd953dc.r2.dev`，可在仓库 Variables 设 `PUBLIC_MEDIA_BASE_URL` 覆盖为自定义域名），不在前端热链第三方图床。

目前已为 **全部 26 位入藏人物**上线巅峰期真人肖像/剧照（每人 3 档 480 / 960 / 1440 宽 WebP）：

- **3 张开放许可肖像（`cleared`）**：北川景子（2015，CC BY 2.0）、石原里美（2016，CC BY 2.0）、白石麻衣（2014，CC BY-SA 4.0），标注摄影师与许可协议链接；
- **23 张公开网络档案引用（`archival`，非开放许可）**：覆盖其余 23 位人物，逐张人工目检严格排除晚年/近况照、多人错位与水印遮挡，裁切为 3:4 构图托管至 R2，详情页明确标注「档案引用 · 版权归属原权利人」及来源页链接；仅在来源标题/封面明确给出年份且落在本人 `peakYears` 内时填写 `year`，否则省略年份字段。

后续取得授权或确认开放许可的原图通过一键脚本处理并上传到 R2（`--license-url` 建议一并传入）：

```bash
pnpm ingest:media -- \
  --person nakamori-akina \
  --file "media-inbox/akina-1987.jpg" \
  --year 1987 \
  --caption "1987 年《CROSS MY PALM》时期肖像" \
  --source "https://example.com/source-page" \
  --status cleared --spdx CC-BY-SA-4.0 --license-label "CC BY-SA 4.0" \
  --holder "摄影师 / 版权方" --photographer "摄影师"
```

脚本会自动：

- **许可状态闸门拦截**：非 `cleared` / `permission` / `archival` 状态直接拒绝入库；
- **巅峰年份拦截**：`--year` 不在人物 `peakYears` 内直接拒绝（`archival` 可省略 `--year`）；
- 用 Sharp 裁切生成 **480 / 960 / 1440** 三档 3:4 WebP；
- 上传到 R2 桶 `setsuna-media`（对象键 `people/<slug>/<id>-{w}.webp`）并回写人物 JSON；
- 本地同时生成 `public/media-preview/` 预览图，方便未上线 R2 前预览效果（可用 `--skip-upload` 跳过上传）。

详细开通步骤、自定义域名绑定、CORS 与下架流程见 **[docs/R2-SETUP.md](docs/R2-SETUP.md)**。

## 九、版权原则与许可

本站为非商业文化档案项目，媒体许可状态分为以下五类并严格执行：

| 状态 | 含义 | 是否展示照片 |
| --- | --- | --- |
| `cleared` | 公共领域 / CC0 / CC BY / CC BY-SA 等明确开放许可 | ✅ 上传 R2 展示，并标注署名与许可 |
| `permission` | 已取得权利人书面授权 | ✅ 上传 R2 展示，并注明授权范围 |
| `archival` | 公开网络渠道采集的时代档案引用（非开放许可） | ✅ 上传 R2 展示，显著标注「版权归属原权利人」与来源页，支持快速下架 |
| `reference-only` / `pending` | 仅记录出处 / 待确认版权 | ❌ 不存 R2，展示原创花谱卡 + 出处链接 |

- **肖像与图片版权**：所有摄影作品的版权归原摄影师、片厂、事务所或收藏机构所有，**不随本仓库许可转移**。若权利人或本人希望撤下，提交 [Takedown Issue](https://github.com/GeeekerK/setsuna/issues/new/choose) 后承诺 **24–48 小时内下架并清除 R2 对象**。
- **代码许可**：[MIT](LICENSE)
- **原创策展文案许可**：CC BY 4.0（详见 [NOTICE](NOTICE)）

## 后续 Roadmap

- [ ] 逐位把 `curated-draft` 升级为 `verified`（交叉核对日文维基、官方资料与获奖记录）
- [x] 接入首批 Wikimedia Commons 开放许可肖像（北川景子 / 石原里美 / 白石麻衣）并跑通 R2 端到端上传与 GitHub Pages 展示
- [x] 补齐其余 23 位人物巅峰期高清肖像（`archival` 档案引用状态）并修复首页 hero 拼贴 `media` 传参，26 人全员真人图上线
- [ ] 增加「年代胶片质感画廊」（Lightbox 浏览 + 镜头语言注释）与人物关系图谱
- [ ] 增加英文 / 日文双语界面开关
