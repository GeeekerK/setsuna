# `media-inbox/` 原始图片暂存区（不入 Git）

把你**已经确认版权可托管**（CC0 / Public Domain / CC BY / CC BY-SA，或已取得权利人书面授权）的原图放在这里，然后通过入库脚本处理并上传到 Cloudflare R2。

## 重要规则

- 本目录除本 `README.md` 外的所有文件已被 `.gitignore` 忽略，**不会提交到 GitHub**；
- 未确认授权的杂志扫描图、Getty / Alamy / 图库水印图、影视剧截图、Pinterest 收藏图，**请勿放入本目录处理**；
- 图片年份必须落在该人物 `peakYears` 内，否则脚本会拦截。

## 快速命令

```bash
# 先确认 wrangler 已登录：npx wrangler login
# 并已按 docs/R2-SETUP.md 创建好 setsuna-media 桶

pnpm ingest:media -- \
  --person nakamori-akina \
  --file "media-inbox/your-photo.jpg" \
  --year 1987 \
  --caption "图片说明（含年代与作品语境）" \
  --source "https://来源页面URL" \
  --status cleared --spdx CC-BY-SA-4.0 --license-label "CC BY-SA 4.0" \
  --holder "版权方 / 收藏机构" --photographer "摄影师"

# 只想在本地生成预览图、暂不上传 R2：加 --skip-upload
```

详细步骤见 [`docs/R2-SETUP.md`](../docs/R2-SETUP.md)。
