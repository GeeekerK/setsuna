# 刹那 · Setsuna｜刹那花鉴

> **为美之一瞬，留一帧物哀。**
> せつな — 一瞬の美を、永遠に。

一部记录日本女性「盛放之美」的非商业影像志。
从战后黑白胶片的第一缕微光出发，穿过昭和歌谣与泡沫经济时代彻夜不熄的霓虹，停在 2019 年 5 月改元令和之前——像《诗经》里的采诗官采集一方风土那样，把她们人生中最盛放的那几年收进这一册花鉴。

**只留盛放一瞬。不拍凋零，不问迟暮，不做美貌打分。**

[![Live Site](https://img.shields.io/badge/线上赏鉴-GitHub_Pages-D97757?style=flat-square&logo=githubpages&logoColor=white)](https://geeekerk.github.io/setsuna/)
[![Astro](https://img.shields.io/badge/Astro-7.5-BC52EE?style=flat-square&logo=astro&logoColor=white)](https://astro.build/)
[![Media](https://img.shields.io/badge/影像托管-Cloudflare_R2-F38020?style=flat-square&logo=cloudflare&logoColor=white)](https://www.cloudflare.com/products/r2/)
[![Code License](https://img.shields.io/badge/代码许可-MIT-363636?style=flat-square)](LICENSE)

🌸 **[进入线上花鉴 →](https://geeekerk.github.io/setsuna/)** ｜ [盛放档案（全 26 位索引）](https://geeekerk.github.io/setsuna/archive/) ｜ [巅峰纪年](https://geeekerk.github.io/setsuna/timeline/) ｜ [物哀与策展规则](https://geeekerk.github.io/setsuna/about/) ｜ [提名或版权沟通](https://github.com/GeeekerK/setsuna/issues/new/choose)

---

## 目录

- [一、初心｜为什么做这部花鉴](#一初心为什么做这部花鉴)
- [二、特色｜这部花鉴有什么不同](#二特色这部花鉴有什么不同)
- [三、五个年代与入藏人物](#三五个年代与入藏人物)
- [四、策展铁律（写进代码，而非口号）](#四策展铁律写进代码而非口号)
- [五、视觉设计与前端哲学](#五视觉设计与前端哲学)
- [六、技术架构与目录](#六技术架构与目录)
- [七、本地开发与验证](#七本地开发与验证)
- [八、部署与 Cloudflare R2 影像管线](#八部署与-cloudflare-r2-影像管线)
- [九、版权边界与许可](#九版权边界与许可)
- [十、Roadmap](#十roadmap)

---

## 一、初心｜为什么做这部花鉴

### 1. 美像花一样，正因为不能长久，盛放时才让人心头一颤

美不可能一直持续。胶片会褪色，银座的霓虹会熄灭，再惊心动魄的面容也会随时间老去——这让人惋惜，却也正接近日本美学里最核心的那个词：**物哀（もののあはれ，mono no aware）**。

江户国学家本居宣长提出“物哀”时，重点从来不是为落花写挽歌，而是：**当人看见一朵花、一束夕阳或一张年轻的脸，意识到它无法久留，这一刻的感动反而愈发真切。** 所以我们不哀叹凋零，也不把镜头伸向凋零；我们把镜头停在心动发生的那一年。

「刹那（Setsuna）」源自梵语 *kṣaṇa*，意为极短促的时间单位。花会谢，时代会翻页，但一帧好的肖像能把一瞬封存。

### 2. 美是共通的，但每个时代都有自己的笔触

跨越七十年的日本影像，你会发现美有共通的心跳——清冽、明艳、温婉、英气、哀愁感；但同一个「清冽」，在 1953 年的原节子身上是银幕的端庄留白，在 1987 年的中森明菜身上却成了一团冷火。黑白胶片的颗粒、彩色电视的荧光、泡沫经济的珠光与平成后期的氧气感，各自染出了不同的颜色。

这部花鉴想留下的，不只是一张张脸，而是**媒介技术、时代情绪与集体审美共同凝结出的「时代切片」**。

### 3. 像《诗经》「采风」，而不是选美排行

昔人采诗观风，采集的是一方水土的歌谣与民情。我们以同样的姿态做一部现代影像志：**不打分、不排名、不写“谁艳压谁”**，也不把年龄与衰老当作谈资。入藏者只是被选作一个时代的注脚——她们在最盛放的几年里，真实地照亮过银幕、荧光屏或一代人的青春。

---

## 二、特色｜这部花鉴有什么不同

- **🌸 只展现最巅峰的一瞬，绝不展示人生后期**
  所有入藏肖像、作品与大事记都被严格锁定在本人 `peakYears` 内。没有复出近照，没有今昔衰老对比，没有“美人迟暮”的猎奇视角——页面里只有她最好的那一年。
- **📅 精确而克制的时间窗：1950–2018**
  起于战后 1949 年之后的 1950 年，止于 2019 年 5 月改元令和之前的 2018 年末。限制的是**影像巅峰发生的年份**而非出生年份——因此生于 1920 年代、巅峰在 1950 年代银幕上的原节子与高峰秀子，与泡沫时期的松田圣子、中森明菜，以及平成的长泽雅美、新垣结衣同处一册。
- **📜 把策展信仰写进代码硬校验**
  策展规则不是 README 里的道德倡议，而是 Zod 4 Schema 与 `validate-data.mjs` 里的硬约束：违反时间窗、混入晚年字段、写进超龄照片年份，**构建直接失败**。
- **🎨 极简留白的 Claude 暖纸编辑美学**
  奶油暖纸 `#F5F3EC` + 陶土橘 `#D97757` + 墨色衬线字，配「米白 / 月夜」双主题。导航栏只有 **「花鉴」与「物哀」** 两个入口；没有跑马灯、没有信息轰炸，让肖像与留白说话。
- **🗂 静态站点与影像资源**
  代码与结构化策展 JSON 存于 GitHub，由 GitHub Pages 免费静态托管；Cloudflare R2 保持既有档案肖像的源站；生产构建将现有三档 WebP 同步至 Pages 构建产物，浏览器优先从本站域名加载。6 张已核验开放许可或公有领域的影像随代码发布。同步副本不进入 Git 历史，加载失败时仍可自动尝试 R2 和花谱兜底。
- **🧭 按年代翻阅，按姓名查找**
  档案按五个年代直接展陈；保留中文、日文、罗马字及别名的单一姓名查找入口，移除重复的标签、分类和排序组合筛选。
- **⚖️ 坦诚的版权与年份标注，绝不假装拥有版权**
  开放许可（CC）与网络档案引用严格分开标注。档案引用图显著注明「版权归属原权利人（非开放许可）」与来源页链接；拍摄/出版年份只在来源明确可考且落在 `peakYears` 内时才填写，**宁缺毋猜，绝不编造年份**。权利人提出异议，承诺 24–48 小时内下架并清理 R2 对象。

---

## 三、五个年代与入藏人物

当前入藏 **5 个年代篇章、26 位人物**（每个年代附一枚专属花信与三色色板）：

| 年代篇章 | 年份 | 花信 | 入藏人物 |
| --- | --- | --- | --- |
| **战后银幕黎明** `postwar-golden` | 1950–1959 | 白木兰 | 原节子、高峰秀子、京町子（3 人） |
| **高速成长与银幕群星** `seichou-screen` | 1960–1973 | 菖蒲 | 吉永小百合、倍赏千惠子、富司纯子、梶芽衣子（4 人） |
| **歌谣黄金与明星诞生** `idol-kayo` | 1972–1980 | 山茶 | 山口百惠、樱田淳子、都春美（3 人） |
| **泡沫经济全盛与霓虹顶峰** `bubble-apex`（核心篇章） | 1980–1991 | 夜樱 | 松田圣子、中森明菜、药师丸博子、小泉今日子、工藤静香、菊池桃子（6 人） |
| **平成流金至令和门前** `heisei-shimmer` | 1992–2018 | 含羞草 | 中山美穗、和久井映见、常盘贵子、松岛菜菜子、深田恭子、长泽雅美、新垣结衣、北川景子、石原里美、白石麻衣（10 人） |

---

## 四、策展铁律（写进代码，而非口号）

所有规则由 `src/lib/schema.mjs`（Zod 4）与 `scripts/validate-data.mjs` 在构建前强制执行（`pnpm build` 会先跑 `pnpm validate`）：

| 规则 | 硬性口径 | 拦截方式 |
| --- | --- | --- |
| **主题与地域** | 仅限日本出名女性（`countryLabel === '日本'`），身份为银幕/电视女优（`actress`）或歌手/偶像（`idol`） | Schema 枚举 + 脚本校验 |
| **巅峰时间窗** | `peakYears` 整体包含于 **1950–2018**，且完整落在所属年代篇章区间内 | 硬校验，越界即拒绝构建 |
| **不按出生卡人** | `born` 允许 1900–2000，但 `peakYears` 必须在 1950–2018 内 | 硬校验 |
| **只写巅峰** | `works`、`milestones`、`media.year` 全部必须落在本人 `peakYears` 内；禁止 `laterLife` 字段与“晚年”展示语义 | 硬校验 |
| **不做容貌审判** | 不设评分、排名、人气榜字段，只设描述性审美标签（清冽、明艳等） | Schema 结构约束 |
| **事实核验状态透明** | `curated-draft`（策展初稿，待交叉核验）或 `verified`（已对照可靠资料核验），前端人物页明确展示标签 | 枚举校验 + 页面标签 |

---

## 五、视觉设计与前端哲学

设计灵感来自 **Claude 官网的暖纸极简编辑风（warm editorial minimalism）**，融合日式花谱与昭和拍立得手账的温度：

- **克制的色彩与字体**：暖奶油纸底 `#F5F3EC`、墨色 `#1F1E1B`、陶土橘 `#D97757`；标题使用 Instrument Serif + Shippori Mincho + Noto Serif SC（离线自动回退本地宋体/明朝体）。支持 **米白 / 月夜** 双主题并记忆在 `localStorage`。
- **极简导航「花鉴 · 物哀」**：顶栏只有「花鉴」（首页）与「物哀」（理念与规则页）两个纯文字入口，选中态仅一道陶土细下划线；「盛放档案」「巅峰纪年」通过首屏按钮与细线页脚进入。
- **首页只留三块**：干净首屏与四张 3:4 真人拍立得拼贴（带 3D 微倾交互）→ 细横线分隔的「五个年代」文字索引 → 精选盛放肖像网格。
- **纯内联 SVG 花谱兜底**：8 种植物矢量花谱（`FlowerArt.astro`）按每位人物专属色板着色，当影像无法加载或因版权原因不展示时，自动呈现花谱卡而非破图。
- **不打搅阅读的细节**：静止低透明度的暖色背景晕染、`IntersectionObserver` 渐入（不劫持滚动）、移动端单行顶栏与零横向溢出适配。

---

## 六、技术架构与目录

- **静态生成**：Astro 7（纯 SSG，无重型前端框架运行时）+ TypeScript + 原生 CSS，构建输出 36 个静态页面。
- **数据组织**：一人一 JSON（`src/data/people/*.json`），Zod 4 直接解析校验，不绑定 Content Collections，方便任何人直接提 PR 改一条文案或补一位人物。
- **媒体分离**：代码进 GitHub；WebP 图片全部存 Cloudflare R2，通过环境变量 `PUBLIC_MEDIA_BASE_URL` 注入域名，构建时生成带 `srcset` 的图片地址。

```text
.
├── src/
│   ├── data/
│   │   ├── eras.json               # 5 个年代篇章策展文案与花信色板
│   │   └── people/*.json           # 26 位人物档案（一人一文件）
│   ├── lib/
│   │   ├── schema.mjs              # Zod 4 Schema 与全部策展硬规则
│   │   ├── archive.ts              # 读取、排序、标签与封面媒体选择
│   │   ├── media.ts                # 可托管状态判定与 R2 srcset 生成
│   │   ├── site.ts                 # 站点元信息与链接
│   │   └── url.ts                  # withBase() 子路径安全链接 / mediaUrl()
│   ├── components/                 # BotanicalPortrait / PersonCard / FlowerArt / Header / Footer
│   ├── layouts/BaseLayout.astro    # 双主题、渐入与 3D 微倾脚本
│   ├── pages/                      # index / archive / timeline / eras/[slug] / people/[slug] / about / 404
│   └── styles/global.css           # 暖纸视觉系统、响应式与极简覆盖样式
├── scripts/
│   ├── validate-data.mjs           # 构建前策展数据硬校验
│   ├── ingest-media.mjs            # 原图 -> 3 档 3:4 WebP -> 上传 R2 -> 回写 JSON
│   └── smoke-test.mjs              # 基于 CDP 的浏览器冒烟脚本
├── docs/                           # R2 配置指南、架构与采风文档
└── .github/                        # GitHub Pages 部署与数据校验工作流、Issue 模板
```

---

## 七、本地开发与验证

环境要求：**Node.js >= 22.23.4**（推荐 Node 24）+ **pnpm 8.15.5**。

```bash
pnpm install

# 本地开发（默认 http://localhost:4321/，CI 部署时才注入 /setsuna 前缀）
PUBLIC_MEDIA_BASE_URL=https://pub-0ea77a8fecb04f13860aadfa8cd953dc.r2.dev pnpm dev

# 数据硬校验 + Astro 类型检查 + 静态构建
pnpm validate
pnpm check
pnpm build
```

不设置 `PUBLIC_MEDIA_BASE_URL` 时，前端会回退读取本地 `public/media-preview/` 下的预览图（由收录脚本生成，已被 `.gitignore` 忽略），方便在本地离线调试排版。

---

## 八、部署与 Cloudflare R2 影像管线

### GitHub Pages 自动部署

仓库内置两条 GitHub Actions 工作流：
- `.github/workflows/validate.yml`：每次推送自动跑数据校验、`astro check` 与 `astro build`；
- `.github/workflows/deploy.yml`：自动构建并发布到 GitHub Pages（默认 `base = /setsuna`，`PUBLIC_MEDIA_BASE_URL` 默认指向 R2 公网域名，可在仓库 Settings → Secrets and variables → Actions → Variables 中覆盖）。

推送至 `main` 分支后约 1 分钟即可在线上看到更新。

### Cloudflare R2 托管现状

原有 26 位人物的肖像均已配置于 R2 桶 `setsuna-media`（公网域名 `https://pub-0ea77a8fecb04f13860aadfa8cd953dc.r2.dev`，480 / 960 / 1440 三档 WebP）；新版本优先本地展示已核验开放许可的影像：

- **6 张开放许可或公有领域肖像（`cleared`）**：北川景子（2015，CC BY 2.0）、石原里美（2016，CC BY 2.0）、白石麻衣（2014，CC BY-SA 4.0）、原节子（1955）、高峰秀子（1954）、京町子（1954）均包含出处及权利标注，并优先本地加载。
- **23 张公开网络档案引用（`archival`，非开放许可）**：逐张人工目检，严格剔除复出新闻近照、晚年照、多人错位图与成人擦边站来源；精确裁切为干净无字的 3:4 构图后上传 R2。其中 7 张在来源明确标注且落在本人 `peakYears` 内时填写了 `year`，其余一律省略年份字段。

新增本地开放影像使用 `localKey`（`people/<slug>/<照片标识>.webp`），文件位于 `public/media/`。校验器会检查文件是否存在且路径匹配人物。非开放授权影像不进入 Git 仓库。生产构建时仅同步数据中已有的 R2 展示图至 `public/media-cache/`（自动忽略，随 Pages 构建产物发布），访客不需直接连接 R2；不会从外部出处页爬取或新增未授权照片。详情见 [同源图片构建](docs/R2-SETUP.md#同源图片构建)。

### 收录新影像脚本

通过 `pnpm ingest:media` 将本地原图裁切生成三档 WebP、上传 R2 并回写人物 JSON：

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

脚本内置两道闸门：**非 `cleared` / `permission` / `archival` 状态拒绝入库**；**`--year` 不在本人 `peakYears` 内直接拒绝**（`archival` 允许省略 `--year`）。加 `--skip-upload` 可只生成本地预览图不上传。

更详细的 R2 开通、自定义域名、CORS 配置见 **[docs/R2-SETUP.md](docs/R2-SETUP.md)**。

---

## 九、版权边界与许可

本站为非商业文化档案与美学评论项目。媒体许可状态严格分为五类，前端按状态决定是否展示照片及如何署名：

| 状态 | 含义 | 前端处理 |
| --- | --- | --- |
| `cleared` | 公共领域 / CC0 / CC BY / CC BY-SA 等明确开放许可 | ✅ 展示本地或 R2 图片，标注摄影师与许可链接 |
| `permission` | 已取得权利人书面授权 | ✅ 展示本地或 R2 图片，注明授权信息 |
| `archival` | 公开网络渠道采集的时代档案引用（**非开放许可**） | ✅ 展示 R2 图片，显著标注「档案引用 · 版权归属原权利人」、来源页链接与下架说明 |
| `reference-only` / `pending` | 仅记录出处 / 版权待确认 | ❌ 不上传 R2，改展示原创 SVG 花谱卡与出处链接 |

- **肖像与摄影作品版权**：归原摄影师、片厂、事务所或机构所有，**不随本仓库的 MIT / CC 许可转移**。所有 `archival` 展示仅用于时代文化档案记录与审美评论。
- **下架与更正承诺**：若本人、肖像权人或著作权人希望补充署名、修正信息或撤下影像，请提交 [Takedown / 勘误 Issue](https://github.com/GeeekerK/setsuna/issues/new/choose)，我们承诺 **24–48 小时内下架、删除对应 R2 对象并重新构建发布站点，移除同源副本**。
- **代码许可**：[MIT](LICENSE)
- **原创策展文案许可**：CC BY 4.0（详见 [NOTICE](NOTICE)）

---

## 十、Roadmap

- [x] 确立「物哀 × 刹那 × 采风」策展框架与 Zod 硬校验规则（1950–2018、只留巅峰）
- [x] 完成 Claude 暖纸风视觉系统与「米白 / 月夜」双主题
- [x] 跑通 Cloudflare R2 上传、三档 WebP 生成与 GitHub Pages 自动部署端到端链路
- [x] 26 位人物配置封面（6 张开放许可或公有领域肖像和 23 张既有档案照片，部分另有影像拾遗）
- [x] 导航收敛为「花鉴 / 物哀」双入口，首页转向极简留白排版
- [ ] 逐位将人物 `curated-draft` 交叉核对日文维基、官方资料与获奖记录后升级为 `verified`
- [ ] 补充巅峰期多帧肖像画廊（Lightbox 浏览 + 镜头语言注释）
- [ ] 继续按严格「只留盛放」标准扩充 1950–2018 年代人物池
- [ ] 提供日文 / 英文界面语言切换
