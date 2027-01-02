# 架构说明（Architecture）

## 1. 总体拓扑：GitHub 管代码与文本，Cloudflare 管影像

```text
浏览器访问
    │
    ▼
GitHub Pages (静态站点，https://geeekerk.github.io/setsuna/)
    ├── 页面 HTML / CSS / 少量原生 JS / SVG 花谱   ← Git 仓库构建产物（Actions 部署）
    └── 人物照片 <img src="/setsuna/media-cache/people/...">（构建时同步）
            │
            ▼
    Cloudflare R2 (setsuna-media 桶 + 自定义域名 CDN 缓存)
            ▲
            └── scripts/ingest-media.mjs (Sharp 压三档 WebP + Wrangler 上传)
```

**为什么这样拆？**

1. Git 仓库保存代码、结构化数据和少量已核验开放许可影像，构建镜像目录被忽略；
2. 高分辨率原图体积大，放在 Git 里会让仓库迅速膨胀；放到 Cloudflare R2 有全球边缘缓存，且流量成本低、无 GitHub LFS 带宽配额烦恼；
3. **版权隔离**：文本可以随时开源（MIT / CC BY 4.0），图片版权各不相同、需要单独下架清理——既有非开放档案影像仍以 R2 为源；构建时的同源副本不进入 Git 历史。下架需删除 R2 对象、移除媒体记录并重新发布。

生产构建时，Astro 的 `astro:build:start` 钩子将既有 R2 展示图片同步到 `public/media-cache/`，浏览器优先读取本站同源地址；缺失时尝试 R2 原地址，最终显示花谱。无需额外的前端服务或第三方图片代理。

## 2. 渲染与数据流

- 使用 **Astro 7 纯静态输出（SSG）**。所有页面在 `astro build` 时预先生成 HTML（当前共 36 页：首页、档案、纪年、关于、404、5 个年代馆、26 个人物页）。
- 数据不走 Astro Content Collections，而是直接用 `import.meta.glob('../data/people/*.json', { eager: true })` 加载，再经过 `personSchema`（Zod）运行时解析：
  - 好处是人物 JSON 就是直观、可手编的文档，贡献者不需要学习 Astro Content Layer API；
  - Zod 在构建期完成运行时校验，`scripts/validate-data.mjs` 在 CI 与 `pnpm build` 前再独立跑一遍硬规则（如禁止“晚年”、禁止非日本标签、peakYears 落在 era 区间内等）。
- 站内路由统一使用 `withBase(path)` 拼接 `import.meta.env.BASE_URL`。这样 `PUBLIC_BASE_PATH=/setsuna`（GitHub Pages 项目页）和 `/`（自定义域名根路径）都能直接复用同一套代码。

## 3. 媒体三级状态机

`src/lib/media.ts` 的 `isHostable(media)` 仅当许可状态属于 `HOSTABLE_STATUSES`（`cleared` / `permission` / 既有 `archival`）且拥有本地或 R2 key 时返回 `true`。

| 状态 | `r2Key` | 前端行为 |
| --- | --- | --- |
| `cleared` / `permission` / 既有 `archival` | 需有 `r2Key` 或适用许可的 `localKey` | 优先本地开放影像，其次构建期 R2 同源副本，最后才是 R2 地址；三档 WebP 自适应加载。 |
| `reference-only` / `pending` | 禁止出现 | 不输出任何 `<img>`，渲染原创内联 SVG 花谱卡（`BotanicalPortrait.astro`）与来源页外链 |

URL 模板中 `{w}` 占位符由 `resolveMediaSrc(media, width)` 替换为 `480` / `960` / `1440`。

## 4. 前端视觉与交互实现

- **零前端框架**：所有交互都在 `BaseLayout.astro`、`archive.astro`、`index.astro` 里用原生 `<script>`（浏览器 ES Module）实现，打包体积小、加载快、无 hydration 开销。
- **主题**：`document.documentElement.dataset.theme`（`'light'` / `'dark'`），`localStorage` 键为 `'setsuna-theme'`。首次访问强制浅色（Claude 奶油风），不跟随系统深色，保持品牌第一印象统一。
- **滚动渐入**：`.reveal` 初始 `opacity: 0; translate: 0 24px`，IntersectionObserver 进入视口后切为可见。位移用独立的 CSS `translate` 属性而非 `transform`，避免与卡片悬停的 `transform` 互相覆盖。
- **胶片手风琴**：容器内 5 个 `.film-panel`，默认泡沫经济篇 `.is-open`（`flex: 4.4`），其余 `flex: 1`；悬停或点击时 JS 切换 `.is-open`（鼠标离开后保持用户点击的项）。窄屏（≤860px）通过媒体查询改为纵向 flex 手风琴。
- **动效无障碍**：`@media (prefers-reduced-motion: reduce)` 关闭光球漂移、跑马灯与渐入动画。

## 5. CI / CD

- `.github/workflows/validate.yml`：PR 与 push 触发，执行 `pnpm check:all`（validate + astro check + astro build）。
- `.github/workflows/deploy.yml`：push 到 `main` 触发，使用官方 `actions/configure-pages` → `upload-pages-artifact` → `deploy-pages` 链路发布到 GitHub Pages。
