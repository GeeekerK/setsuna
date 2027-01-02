#!/usr/bin/env node
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { eraSchema, personSchema, ERA_IDS, CATEGORY_IDS, PEAK_YEAR_MIN, PEAK_YEAR_MAX, HOSTABLE_STATUSES } from '../src/lib/schema.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const peopleDir = join(root, 'src', 'data', 'people');

const errors = [];
const errorList = (label, result) => {
  for (const issue of result.error.issues) {
    errors.push(`${label} -> ${issue.path.join('.') || '(root)'}: ${issue.message}`);
  }
};

const erasRaw = JSON.parse(readFileSync(join(root, 'src', 'data', 'eras.json'), 'utf8'));
const eraMap = new Map();
const eraIds = new Set();
for (const raw of erasRaw) {
  const r = eraSchema.safeParse(raw);
  if (!r.success) errorList(`era:${raw?.id ?? 'unknown'}`, r);
  else if (eraIds.has(r.data.id)) errors.push(`重复的时代 ID: ${r.data.id}`);
  else {
    eraIds.add(r.data.id);
    eraMap.set(r.data.id, r.data);
  }
}
for (const id of ERA_IDS) {
  if (!eraIds.has(id)) errors.push(`缺少定义的时代篇章: ${id}`);
}

const files = readdirSync(peopleDir).filter((f) => f.endsWith('.json')).sort();
const slugs = new Set();
const namesEn = new Set();
const eraCounts = Object.fromEntries(ERA_IDS.map((id) => [id, 0]));
const catCounts = Object.fromEntries(CATEGORY_IDS.map((id) => [id, 0]));
let hostableCount = 0;
let refOnlyCount = 0;

for (const file of files) {
  let data;
  try {
    data = JSON.parse(readFileSync(join(peopleDir, file), 'utf8'));
  } catch (e) {
    errors.push(`${file}: JSON 解析失败 — ${e.message}`);
    continue;
  }

  if (
    'laterLife' in data ||
    String(data.summary).includes('晚年') ||
    String(data.eraContext).includes('晚年') ||
    String(data.oneLine).includes('晚年') ||
    data.countryLabel !== '日本'
  ) {
    errors.push(`${file}: 违反“日本·刹那”原则（要求 countryLabel=日本，且不含 laterLife / “晚年”描述）`);
  }

  const r = personSchema.safeParse(data);
  if (!r.success) {
    errorList(`person:${file}`, r);
    continue;
  }
  const p = r.data;
  if (slugs.has(p.slug)) errors.push(`重复的 slug: ${p.slug}`);
  slugs.add(p.slug);
  const enKey = p.nameEn.trim().toLowerCase();
  if (namesEn.has(enKey)) errors.push(`疑似重复收录同一人物（nameEn）: ${p.nameEn}`);
  namesEn.add(enKey);

  const era = eraMap.get(p.eraId);
  if (!era) {
    errors.push(`${file}: 未定义的 eraId ${p.eraId}`);
  } else {
    eraCounts[p.eraId] = (eraCounts[p.eraId] || 0) + 1;
    if (p.peakYears[0] < era.years[0] || p.peakYears[1] > era.years[1]) {
      errors.push(`${file}: 巅峰窗口 ${p.peakYears[0]}–${p.peakYears[1]} 超出所属篇章「${era.nameZh}」范围 ${era.years[0]}–${era.years[1]}`);
    }
  }
  catCounts[p.category] = (catCounts[p.category] || 0) + 1;

  for (const m of p.media) {
    if (m.localKey && (!m.localKey.startsWith(`people/${p.slug}/`) || !existsSync(join(root, 'public', 'media', m.localKey)))) {
      errors.push(`${file}: 本地影像缺失或路径不匹配: ${m.localKey}`);
    }
    if (HOSTABLE_STATUSES.includes(m.license.status)) hostableCount++;
    else refOnlyCount++;
  }
}

console.log(`\n「刹那 · Setsuna｜日本盛放图鉴」档案数据校验`);
console.log(`- 年代篇章：${eraIds.size} 个（全部限定日本）`);
console.log(`- 人物条目：${files.length} 位（巅峰窗口位于 ${PEAK_YEAR_MIN}–${PEAK_YEAR_MAX}：战后 1949 之后至令和 2019 改元之前）`);
console.log(`- 各篇章人数：${ERA_IDS.map((id) => `${eraMap.get(id)?.nameZh ?? id}=${eraCounts[id]}`).join(' · ')}`);
console.log(`- 类别分布：银幕与电视女优 ${catCounts.actress} · 歌手与偶像 ${catCounts.idol}`);
console.log(`- 已托管展示图片：${hostableCount} 张；仅记录出处（不转载）：${refOnlyCount} 张`);

if (errors.length > 0) {
  console.error(`\n✖ 校验未通过，共 ${errors.length} 处问题：`);
  for (const e of errors) console.error('  • ' + e);
  process.exit(1);
}
console.log(`✔ 全部数据通过“日本 1950–2018 巅峰窗口 + 只留盛放 + 版权闸门”校验\n`);
