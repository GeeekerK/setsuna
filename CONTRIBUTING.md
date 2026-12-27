# 参与采风与共建（Contributing）

欢迎以「采诗官」的方式参与《刹那 · Setsuna》。本项目欢迎三类贡献：**提名新人物**、**补充授权肖像**、**改进前端与体验**。

## 1. 提名人物（无需写代码）

到 GitHub Issues 选择 **[提名日本盛放人物](.github/ISSUE_TEMPLATE/nominate.yml)**，按表单提供资料即可。维护者审核后会录入或协助你提交 PR。

## 2. 直接提交人物 JSON（PR）

人物数据存放在 `src/data/people/<slug>.json`，一人一文件。新增人物后同时更新 `src/data/eras.json`（如需调整篇章介绍，可选）。

### 必须通过的四条策展硬规则

1. **地域**：`countryLabel` 必须为 `"日本"`；
2. **巅峰时间窗**：`peakYears: [起始年, 结束年]` 必须整体位于 **1950–2018**（战后 1949 之后至 2019 年 5 月改元令和之前）。注意这是**巅峰发生的年份**，不是出生年份——1924 年出生但 1950 年代盛放的人完全合规；
3. **只写盛放，不写迟暮**：
   - 所有 `works[].year`、`milestones[].year`、`media[].year` 都必须落在本人的 `peakYears` 区间内；
   - 不要添加 `laterLife` 字段，不要在 `summary`、`eraContext`、`oneLine` 中写“晚年”或人生后期对照；
4. **受控枚举**：
   - `eraId`：仅限 `postwar-golden` / `seichou-screen` / `idol-kayo` / `bubble-apex` / `heisei-shimmer`，且人物 `peakYears` 应落在该篇章覆盖的 `years` 区间内；
   - `category`：`actress`（银幕与电视女优）或 `idol`（歌手与偶像）；
   - `aestheticTags`：从 12 个受控标签中选 2–5 个英文 ID（`qinglie` 清冽、`mingyan` 明艳、`yingqi` 英气、`minglang` 明朗、`kongling` 空灵、`aiyu` 哀愁感、`diaosu` 雕塑感、`dianya` 典雅、`songchi` 松弛、`modeng` 摩登、`rensheng` 生命力、`wenrou` 温婉）；
   - `flower`：`sakura` / `camellia` / `magnolia` / `iris` / `rose` / `dahlia` / `wattle` / `chamomile`；
   - `palette`：3 个 hex 色值，建议从代表作海报/唱片视觉中提取，让花谱版画有她的专属色彩。

### 事实核验与 `verification`

- 新提交的人物默认标 `"verification": "curated-draft"`，前端会如实展示「策展初稿 · 待交叉核验」。
- `works` 至少 2 条、`milestones` 至少 3 条、`sources` 至少 1 条；作品名、年份、获奖名称尽量以官方资料或可核对的百科词条交叉确认后再把状态改为 `"verified"`。

### 影像版权闸门（最重要）

**绝不要从 Pinterest、微博、Getty、杂志扫描或影视截图里直接存图上传。** 这些图片大多受版权保护，且不属于本项目的开放授权范围。

- 未确认授权时，只在 `media` 里放一条 `reference-only` 记录（链接到来源词条页，不填 `r2Key`），前端会自动显示原创 SVG 花谱版画；
- 只有确认属于 **CC0 / Public Domain / CC BY / CC BY-SA** 等开放许可（`cleared`）或已取得权利人授权（`permission`）的照片，才使用 `pnpm ingest:media` 上传到 Cloudflare R2（详见 [docs/R2-SETUP.md](docs/R2-SETUP.md)）。

## 3. 提交 PR 前的本地自检

```bash
pnpm install
pnpm validate   # 数据硬规则
pnpm check      # 类型检查（要求 0 errors）
pnpm build      # 完整静态构建
```

PR 描述中请勾选模板里的核对清单。CI（`.github/workflows/validate.yml`）会自动跑同样的检查。

## 4. 代码与前端改动约定

- 所有站内链接一律通过 `src/lib/url.ts` 的 `withBase(...)` 生成，确保 GitHub Pages 子路径 `/setsuna/` 下不丢样式与路由；
- 不要往 `<img src>` 里塞外部版权图床链接（热链），所有展示图必须走 `src/lib/media.ts` 的 `isHostable` 判定；
- 动画优先使用 CSS `transform` / `translate` / `opacity`，并保留 `prefers-reduced-motion` 降级；
- 改了样式或脚本后建议运行 `pnpm smoke` 做浏览器冒烟测试。
