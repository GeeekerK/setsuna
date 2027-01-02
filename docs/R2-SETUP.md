# Cloudflare R2 开通与媒体上线指南

本指南带你把图片/多媒体托管到 Cloudflare R2。当前项目已有公开 R2 桶；若部署副本，仍需自行配置自己的 Cloudflare 账号。六张开放授权影像作为 Git 本地资源发布。其他已经在 R2 上线的图片生产构建时自动同步到同源静态构建产物，不需要额外的 CDN 账号、Worker 或自定义域名。

## 1. 前置准备

1. 拥有一个 Cloudflare 账号，并开通 R2（R2 免费额度：每月 10 GB 存储、100 万次 A 类操作 + 1000 万次 B 类操作，对本项目完全够用；开通时 Cloudflare 会要求绑定支付方式以防超额滥用）；
2. 本地安装依赖（已包含 `wrangler` 4.x 与 `sharp`）：

   ```bash
   pnpm install
   npx wrangler login
   ```

   `npx wrangler login` 会打开浏览器完成 OAuth 授权，凭证保存在本机 wrangler 配置目录（**不要**把 token 提交进仓库）。

   如果不想走浏览器交互，也可以设置环境变量：
   - `CLOUDFLARE_API_TOKEN`（需包含 *R2 Edit* 权限）
   - `CLOUDFLARE_ACCOUNT_ID`

## 2. 创建 R2 桶

默认桶名为 **`setsuna-media`**（与 `wrangler.toml`、`.env.example`、入库脚本默认值一致）：

```bash
npx wrangler r2 bucket create setsuna-media
npx wrangler r2 bucket list
```

## 3. 配置公开访问域名（强烈建议自定义域名）

R2 有两种公开访问方式：

| 方式 | 说明 | 建议 |
| --- | --- | --- |
| **自定义域名**（如 `media.你的域名.com`） | 通过 Cloudflare 管理仪表盘 → R2 → `setsuna-media` → **Settings → Public access → Custom Domains → Connect Domain** 绑定。自动签发 HTTPS 证书，享受 Cloudflare CDN 缓存，无速率限制 | ✅ **生产环境推荐** |
| R2 托管公网域名（`https://pub-xxxx.r2.dev`） | 仪表盘 Custom Domains 下方的 **R2.dev subdomain → Enable** 开启 | ⚠️ 仅用于开发测试：官方明确该域名有限速与访问频率限制，不适合正式站点 |

> 本仓库域名 `yourdomain.com` 需先接入 Cloudflare DNS（NS 托管到 Cloudflare），才能一键绑定 R2 自定义域名。如果暂时没有域名，可先用 `r2.dev` 地址跑通流程，之后再替换。

### （可选）配置 CORS

本站通过普通 `<img>` 标签跨域引用图片，**不依赖 CORS** 即可正常显示。如果未来要加「图片色彩提取 Canvas」或前端 fetch 图片，再给桶配置 CORS：

在 R2 桶 **Settings → CORS Policy** 粘贴：

```json
[
  {
    "AllowedOrigins": ["https://geeekerk.github.io", "http://localhost:4321"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag", "Content-Length"],
    "MaxAgeSeconds": 3600
  }
]
```

## 4. 让网站读取 R2 域名

### 本地开发 / 本地构建

复制 `.env.example` 为 `.env`（`.env` 已被 `.gitignore` 忽略）：

```ini
PUBLIC_SITE_URL=https://geeekerk.github.io
PUBLIC_BASE_PATH=/
PUBLIC_MEDIA_BASE_URL=https://media.你的域名.com
R2_BUCKET=setsuna-media
```

注意：

- `PUBLIC_MEDIA_BASE_URL` **不要带末尾斜杠**；
- 若 `PUBLIC_MEDIA_BASE_URL` 留空，对于 `cleared / permission` 的图片，前端会自动回退读取 `public/media-preview/people/<slug>/<id>-<w>.webp`（入库脚本会同时生成这套本地预览图，但它们不入 Git）；
- `PUBLIC_MEDIA_BASE_URL` 是 `PUBLIC_` 前缀变量，在**构建时**被打包进 HTML，所以改完必须重新 `pnpm build` 才会生效。

### GitHub Pages 线上构建

仓库的 `.github/workflows/deploy.yml` 读取 GitHub Actions Variable `${{ vars.PUBLIC_MEDIA_BASE_URL }}`：

进入 GitHub 仓库 **Settings → Secrets and variables → Actions → Variables** → 新建 Repository variable：
- Name：`PUBLIC_MEDIA_BASE_URL`
- Value：`https://media.你的域名.com`（或开发期的 `https://pub-xxxx.r2.dev`）

保存后重新触发一次 Pages 部署即可。

## 5. 用脚本入库一张授权照片

把本地原图放到 `media-inbox/` 目录（该目录下除 README 外全部被 Git 忽略）。

```bash
pnpm ingest:media -- \
  --person nakamori-akina \
  --file "media-inbox/akina-1987.jpg" \
  --year 1987 \
  --caption "1987 年《CROSS MY PALM》时期肖像" \
  --source "https://commons.wikimedia.org/wiki/File:..." \
  --status cleared \
  --spdx CC-BY-SA-4.0 \
  --license-label "CC BY-SA 4.0" \
  --holder "原摄影师 / 收藏机构" \
  --photographer "摄影师姓名"
```

参数说明：

- `--person`：必须对应 `src/data/people/<slug>.json` 的 slug；
- `--year`：照片拍摄/发行年份，**必须落在该人物 `peakYears` 区间内**，否则脚本直接拒绝；
- `--status`：只能是 `cleared` 或 `permission`，其余直接拒绝；
- `--source`：来源页面 URL（用于署名核验，不是图片直链）；
- `--holder` / `--photographer`：版权方与摄影者署名信息；
- `--skip-upload`：只生成本地三档 WebP 并回写 JSON，不上传 R2（适合本机预览测试）；
- `--local`：上传到本机 Wrangler 模拟的 local R2（而非线上桶），适合离线调试。

脚本执行成功后：
1. `people/<slug>/<id>-480.webp`、`-960.webp`、`-1440.webp` 三个对象已写入 R2；
2. 人物 JSON 的 `media` 数组首位已插入新条目（新图默认成为主展示图，旧的 `reference-only` 出处记录保留在数组后部作为资料来源）。

## 6. 下架流程（收到 Takedown 申请后）

维护者确认权利人身份与链接后，承诺 24–48 小时内完成：

1. 删除 R2 中该组对象（三档尺寸一起删）：

   ```bash
   npx wrangler r2 object delete "setsuna-media/people/nakamori-akina/xxx-480.webp" --remote
   npx wrangler r2 object delete "setsuna-media/people/nakamori-akina/xxx-960.webp" --remote
   npx wrangler r2 object delete "setsuna-media/people/nakamori-akina/xxx-1440.webp" --remote
   ```

   （对象键直接复制人物 JSON 里的 `r2Key`，将 `{w}` 替换为 `480/960/1440`。）

2. 同步删除本地 `public/media-preview/people/<slug>/` 与 `media-inbox/` 下的源文件；
3. 在对应 `src/data/people/<slug>.json` 中移除该条 `media` 记录（或改为 `reference-only` 并去掉 `r2Key`）；
4. 提交 PR 并合并，触发重新构建上线；
5. 在 Issue 中回复处理结果并关闭 Issue。

## 7. 安全提醒

- 永远不要把 Cloudflare API Token、R2 Access Key ID / Secret Access Key 写入仓库或 `.env` 提交；
- 本项目的静态网站**不需要**给浏览器暴露 R2 的 S3 API 密钥——公开读图只走 HTTPS 公开域名即可。


## 同源图片构建

`astro build` 的构建钩子会在提供 `PUBLIC_MEDIA_BASE_URL` 时，
把当前人物数据中已有、允许展示的 R2 图片按原始三档 WebP 同步至
`public/media-cache/`。此目录被 Git 忽略，只作为当次 Pages 构建产物发布。
浏览器优先从站点自身域名加载，不再依赖访客能否访问 `r2.dev`；
本站自带的六张开放许可图片无需再次同步。

- 不从第三方出处页抓取图片，不改变档案影像的许可状态，也不新增未授权图。
- 校验路径、图片格式与尺寸，限制并发，短暂网络错误自动重试。
- 每次构建清空旧同步目录；R2 返回 404/410 的对象不复制。
  其他持续下载错误会阻止本次构建，避免部署一批不完整的照片。
- 临时停用：构建环境中设置 `PUBLIC_MEDIA_MIRROR=0`，回到原 R2 直接加载逻辑。
- 下架：先移除或改为仅出处状态的人物媒体记录，删除 R2 中的所有尺寸，
  再重新构建和部署，以移除当前站点同源副本。构建副本不写入 Git 历史。
  旧的外部缓存或过去下载的副本不由本项目控制。
- 测试：`pnpm test:media` 验证同步、旧文件清除、缺失媒体、重试和关闭行为。

生产环境依然可以将 R2 公共地址改为自定义域名，但访客不依赖它加载常规图片。
