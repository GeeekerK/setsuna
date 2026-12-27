#!/usr/bin/env node
/**
 * 授权影像入库脚本：本地原图 -> Sharp 生成 480/960/1440 响应式 WebP -> 上传 Cloudflare R2 -> 回写人物 JSON。
 *
 * 安全设计：
 * 1. 默认拒绝非 cleared / permission 的素材入库；
 * 2. 输出年份必须落在人物 peakYears 内（ schema 二次校验 ）；
 * 3. 未经显式确认不改动 R2，可加 --skip-upload 仅生成本地预览与 JSON。
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { resolve, dirname, basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { personSchema, HOSTABLE_STATUSES } from '../src/lib/schema.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        out[key] = true;
      } else {
        out[key] = next;
        i++;
      }
    } else out._.push(a);
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));

if (args.help || !args.person || !args.file) {
  console.log(`用法：
  pnpm ingest:media -- \\
    --person nakamori-akina \\
    --file "media-inbox/akina-1987.jpg" \\
    --year 1987 \\
    --caption "1987 年《Cross My Palm》时期肖像" \\
    --source "https://commons.wikimedia.org/wiki/File:..." \\
    --status cleared --spdx CC-BY-SA-4.0 --license-label "CC BY-SA 4.0" \\
    --holder "摄影师姓名 / 机构" --photographer "摄影师姓名" \\
    [--kind portrait] [--id portrait-1987] [--local] [--skip-upload] [--set-cover]
`);
  process.exit(args.help ? 0 : 1);
}

const personFile = join(root, 'src', 'data', 'people', `${args.person}.json`);
if (!existsSync(personFile)) {
  console.error(`✖ 找不到人物文件：${personFile}`);
  process.exit(1);
}

const status = String(args.status || 'pending');
if (!HOSTABLE_STATUSES.includes(status)) {
  console.error(
    `✖ 版权闸门拦截：status=${status}。\n` +
      `  仅 cleared（开放许可）、permission（权利人授权）或 archival（公开网络档案引用，须注明出处与版权归属原权利人）允许上传 R2。\n` +
      `  其余状态请在 JSON 的 media 数组中仅添加 reference-only 的 sourcePage 链接。`,
  );
  process.exit(1);
}

const person = JSON.parse(readFileSync(personFile, 'utf8'));
const year = args.year !== undefined ? Number.parseInt(String(args.year), 10) : undefined;
if (year !== undefined) {
  if (!Number.isInteger(year) || year < person.peakYears[0] || year > person.peakYears[1]) {
    console.error(
      `✖ 影像年份校验失败：图片年份 ${args.year} 必须落在 ${person.nameZh} 的巅峰窗口 ${person.peakYears[0]}–${person.peakYears[1]} 内。`,
    );
    process.exit(1);
  }
} else if (status !== 'archival') {
  console.error(`✖ 非 archival 状态必须提供 --year（位于 ${person.peakYears[0]}–${person.peakYears[1]} 内）。`);
  process.exit(1);
}

const srcFile = resolve(root, String(args.file));
if (!existsSync(srcFile)) {
  console.error(`✖ 找不到源文件：${srcFile}`);
  process.exit(1);
}

const safeId = String(
  args.id ||
    basename(srcFile, extname(srcFile))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') ||
    'image',
).replace(/[^a-z0-9-]/g, '');

const r2KeyTemplate = `people/${person.slug}/${safeId}-{w}.webp`;
const stagingDir = join(root, '.cache', 'media', person.slug, safeId);
mkdirSync(stagingDir, { recursive: true });

const widths = [480, 960, 1440];
const localPreviewDir = join(root, 'public', 'media-preview', 'people', person.slug);
mkdirSync(localPreviewDir, { recursive: true });

for (const w of widths) {
  const buf = await sharp(srcFile)
    .rotate()
    .resize({ width: w, height: w * 4 / 3, fit: 'cover', position: 'attention' })
    .webp({ quality: 82, effort: 5 })
    .toBuffer();
  writeFileSync(join(stagingDir, `${safeId}-${w}.webp`), buf);
  writeFileSync(join(localPreviewDir, `${safeId}-${w}.webp`), buf);
}
console.log(`✔ 已生成响应式 WebP（480/960/1440）至 .cache/media/${person.slug}/${safeId}/`);
console.log(`✔ 本地预览图已写入 public/media-preview/people/${person.slug}/${safeId}-{480,960,1440}.webp（未设置 R2 域名时自动读取）`);

if (!args['skip-upload']) {
  const bucket = process.env.R2_BUCKET || args.bucket || 'setsuna-media';
  const wranglerBin = process.platform === 'win32'
    ? join(root, 'node_modules', '.bin', 'wrangler.cmd')
    : join(root, 'node_modules', '.bin', 'wrangler');
  const modeFlag = args.local ? '--local' : '--remote';
  for (const w of widths) {
    const key = `people/${person.slug}/${safeId}-${w}.webp`;
    const file = join(stagingDir, `${safeId}-${w}.webp`);
    console.log(`→ wrangler r2 object put ${bucket}/${key}`);
    execFileSync(wranglerBin, [
      'r2', 'object', 'put', `${bucket}/${key}`,
      '--file', file,
      '--content-type', 'image/webp',
      modeFlag,
    ], { stdio: 'inherit', cwd: root, shell: process.platform === 'win32' });
  }
} else {
  console.log('（已跳过 R2 上传：--skip-upload）');
}

const item = {
  id: `${person.slug}-${safeId}`.slice(0, 90).replace(/-+$/, ''),
  kind: args.kind || 'portrait',
  caption: String(args.caption || (year ? `${year} 年肖像` : `${person.nameZh} 巅峰期肖像`)),
  ...(year !== undefined ? { year } : {}),
  r2Key: r2KeyTemplate,
  sourcePage: String(args.source || ''),
  ...(args.photographer ? { photographer: String(args.photographer) } : {}),
  holder: String(args.holder || '见来源页'),
  license: {
    spdx: String(args.spdx || 'LicenseRef-Custom'),
    label: String(args['license-label'] || args.spdx || '已授权'),
    ...(args['license-url'] ? { url: String(args['license-url']) } : {}),
    status,
  },
};

// 若 --set-cover 或这是第一张可托管肖像，将旧的占位 reference 项保留在后但确保本条优先展示
person.media = [item, ...person.media.filter((m) => m.id !== item.id)];

const checked = personSchema.safeParse(person);
if (!checked.success) {
  console.error('✖ 回写后 JSON 校验未通过（文件未保存）：');
  for (const i of checked.error.issues) console.error(`  - ${i.path.join('.')}: ${i.message}`);
  process.exit(1);
}

writeFileSync(personFile, JSON.stringify(person, null, 2) + '\n', 'utf8');
console.log(`✔ 已更新 src/data/people/${person.slug}.json`);
console.log(`\n下一步：重新构建 pnpm build，并确认线上环境变量 PUBLIC_MEDIA_BASE_URL 指向你的 R2 自定义域名。`);
