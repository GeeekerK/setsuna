## 本次改动内容

<!-- 简要说明新增/修改了哪位人物、哪个篇章，或哪些前端/脚本改动 -->

## 策展核对清单（涉及人物/文案改动时填写）

- [ ] 人物范围仅限日本（`countryLabel === '日本'`）
- [ ] `peakYears` 整体位于 `1950–2018`（巅峰发生年份，非出生年份）
- [ ] `works` / `milestones` / `media` 年份全部落在本人 `peakYears` 内
- [ ] 文案不含“晚年”或人生后期对照，无 `laterLife` 字段
- [ ] 未上传、未热链未授权照片；非 `cleared`/`permission` 媒体均未配置 `r2Key`
- [ ] 作品名、年份与奖项来源已核对，`verification` 状态填写如实

## 验证结果

- [ ] `pnpm validate` 通过
- [ ] `pnpm check` 0 errors
- [ ] `pnpm build` 成功
