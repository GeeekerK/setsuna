// @ts-check
import { z } from 'zod';

const urlString = (label = '必须是合法 URL') =>
  z.string().refine((value) => {
    try {
      const u = new URL(value);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  }, label);

/** 五个日本年代篇章 ID */
export const ERA_IDS = /** @type {const} */ ([
  'postwar-golden',
  'seichou-screen',
  'idol-kayo',
  'bubble-apex',
  'heisei-shimmer',
]);

/** 身份类别：银幕电视女优 / 歌手与偶像 */
export const CATEGORY_IDS = /** @type {const} */ (['actress', 'idol']);

export const CATEGORY_LABELS = /** @type {const} */ ({
  actress: '银幕与电视女优',
  idol: '歌手与偶像',
});

/** 时间硬边界：战后 1949 年之后起算（1950），令和元年（2019）改元之前（2018 年末） */
export const PEAK_YEAR_MIN = 1950;
export const PEAK_YEAR_MAX = 2018;

export const FLOWER_KEYS = /** @type {const} */ ([
  'sakura',
  'camellia',
  'magnolia',
  'iris',
  'rose',
  'dahlia',
  'wattle',
  'chamomile',
]);

export const AESTHETIC_TAGS = [
  { id: 'qinglie', label: '清冽', hint: '冷调、疏离、眼神留白，像深秋水面的一点光' },
  { id: 'mingyan', label: '明艳', hint: '高饱和色彩里的盛放感，红唇、乌发与强烈存在感' },
  { id: 'yingqi', label: '英气', hint: '眉骨与眼神里的利落与侠气，不被性别刻板印象框住' },
  { id: 'minglang', label: '明朗', hint: '舒展的笑容与健康的生命力，毫无阴霾的开阔' },
  { id: 'kongling', label: '空灵', hint: '非人间烟火的飘忽与梦幻，常与神话、月光、白衣相关' },
  { id: 'aiyu', label: '哀愁感', hint: '眼角与沉默里的故事感，让人想靠近又不忍惊动' },
  { id: 'diaosu', label: '雕塑感', hint: '端正分明的骨相与古典比例，经得起正面凝视' },
  { id: 'dianya', label: '典雅', hint: '克制的仪态、舞台或古典训练留下的身体秩序' },
  { id: 'songchi', label: '松弛', hint: '不刻意的随意与从容，美得像是顺手而为' },
  { id: 'modeng', label: '摩登', hint: '都市消费文化、时装、化妆术与镜头共同塑造的现代感' },
  { id: 'rensheng', label: '生命力', hint: '汗水、舞台与节奏带来的动能，美在“正在发生”' },
  { id: 'wenrou', label: '温婉', hint: '柔和的线条与亲和的眼神，东方含蓄情感的载体' },
];

const TAG_SET = new Set(AESTHETIC_TAGS.map((t) => t.id));
const tagId = () =>
  z.string().refine((id) => TAG_SET.has(id), '必须是受控标签 ID（见 schema.mjs 中 AESTHETIC_TAGS）');

export const LICENSE_STATUSES = /** @type {const} */ (['cleared', 'permission', 'archival', 'reference-only', 'pending']);
export const HOSTABLE_STATUSES = ['cleared', 'permission', 'archival'];

const yearInEpoch = z.number().int().min(PEAK_YEAR_MIN).max(PEAK_YEAR_MAX);

export const mediaItemSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, '媒体 ID 只能包含小写字母、数字和连字符'),
    kind: z.enum(['portrait', 'still', 'poster', 'scan', 'video', 'audio', 'ambience']),
    caption: z.string().min(1),
    year: yearInEpoch.optional(),
    r2Key: z
      .string()
      .regex(/^people\/[a-z0-9-]+\/[a-z0-9-]+-\{w\}\.webp$/, 'r2Key 须形如 people/<slug>/<name>-{w}.webp')
      .optional(),
    localKey: z.string()
      .regex(/^people\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/, 'localKey 须形如 people/<slug>/<name>.webp')
      .optional(),
    sourcePage: urlString('sourcePage 必须是可核对的来源页面 URL'),
    referenceUrl: urlString().optional(),
    photographer: z.string().optional(),
    holder: z.string().min(1, '必须填写版权方 / 作者 / 收藏机构'),
    license: z.object({
      spdx: z.string().min(1),
      label: z.string().min(1),
      url: urlString().optional(),
      status: z.enum(['cleared', 'permission', 'archival', 'reference-only', 'pending']),
    }),
  })
  .superRefine((item, ctx) => {
    const hostable = HOSTABLE_STATUSES.includes(item.license.status);
    if (hostable && !item.r2Key && !item.localKey) {
      ctx.addIssue({
        code: 'custom',
        path: ['r2Key'],
        message: '可托管状态为 cleared / permission / archival 的媒体必须提供 r2Key 或 localKey',
      });
    }
    if (item.localKey && !['cleared', 'permission'].includes(item.license.status)) {
      ctx.addIssue({ code: 'custom', path: ['localKey'], message: '本地影像必须具备开放许可或明确授权' });
    }
    if (!hostable && item.r2Key) {
      ctx.addIssue({
        code: 'custom',
        path: ['r2Key'],
        message: `版权闸门：license.status=${item.license.status} 时不允许配置 r2Key`,
      });
    }
  });

export const milestoneSchema = z.object({
  year: yearInEpoch,
  title: z.string().min(1),
  note: z.string().min(1),
  sourceUrl: urlString().optional(),
});

export const personSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
    nameZh: z.string().min(1),
    nameOriginal: z.string().min(1, '填写日文原名（如 中森 明菜）'),
    nameEn: z.string().min(1),
    aliases: z.array(z.string()).default([]),
    eraId: z.enum(ERA_IDS),
    category: z.enum(CATEGORY_IDS),
    countryLabel: z.string().min(1).default('日本'),
    born: z.string().min(4),
    birthPlace: z.string().min(1),
    peakYears: z.tuple([yearInEpoch, yearInEpoch]),
    roles: z.array(z.string()).min(1),
    flower: z.enum(FLOWER_KEYS),
    featured: z.boolean().default(false),
    order: z.number().int().default(100),
    oneLine: z.string().min(1),
    summary: z.string().min(40),
    eraContext: z.string().min(40),
    aestheticTags: z.array(tagId()).min(2).max(5),
    palette: z.tuple([
      z.string().regex(/^#[0-9a-fA-F]{6}$/),
      z.string().regex(/^#[0-9a-fA-F]{6}$/),
      z.string().regex(/^#[0-9a-fA-F]{6}$/),
    ]),
    works: z
      .array(
        z.object({
          year: yearInEpoch,
          title: z.string().min(1),
          type: z.string().min(1),
          note: z.string().optional(),
        }),
      )
      .min(2),
    milestones: z.array(milestoneSchema).min(3),
    media: z.array(mediaItemSchema).default([]),
    sources: z
      .array(
        z.object({
          title: z.string().min(1),
          publisher: z.string().min(1),
          url: urlString(),
          note: z.string().optional(),
        }),
      )
      .min(1),
    verification: z.enum(['curated-draft', 'verified']).default('curated-draft'),
  })
  .superRefine((p, ctx) => {
    const birthYear = Number.parseInt(p.born.slice(0, 4), 10);
    if (Number.isNaN(birthYear) || birthYear < 1900 || birthYear > 2000) {
      ctx.addIssue({
        code: 'custom',
        path: ['born'],
        message: `出生年份须在 1900–2000 之间（当前 born=${p.born}）`,
      });
    }
    const [start, end] = p.peakYears;
    if (start > end) {
      ctx.addIssue({ code: 'custom', path: ['peakYears'], message: 'peakYears 起始年份不能晚于结束年份' });
    }
    if (start < PEAK_YEAR_MIN || end > PEAK_YEAR_MAX) {
      ctx.addIssue({
        code: 'custom',
        path: ['peakYears'],
        message: `时代规则：巅峰窗口须位于 ${PEAK_YEAR_MIN}–${PEAK_YEAR_MAX}（战后 1949 后至令和改元前）`,
      });
    }
    for (const [idx, w] of p.works.entries()) {
      if (w.year < start || w.year > end) {
        ctx.addIssue({
          code: 'custom',
          path: ['works', idx, 'year'],
          message: `刹那规则：作品年份 ${w.year} 不在本人巅峰窗口 ${start}–${end} 内`,
        });
      }
    }
    for (const [idx, m] of p.milestones.entries()) {
      if (m.year < start || m.year > end) {
        ctx.addIssue({
          code: 'custom',
          path: ['milestones', idx, 'year'],
          message: `刹那规则：大事记年份 ${m.year} 不在本人巅峰窗口 ${start}–${end} 内`,
        });
      }
    }
    for (const [idx, m] of p.media.entries()) {
      if (m.year !== undefined && (m.year < start || m.year > end)) {
        ctx.addIssue({
          code: 'custom',
          path: ['media', idx, 'year'],
          message: `影像年份规则：照片/剧照年份 ${m.year} 须落在巅峰窗口 ${start}–${end} 内`,
        });
      }
    }
  });

export const eraSchema = z
  .object({
    id: z.enum(ERA_IDS),
    slug: z.enum(ERA_IDS),
    order: z.number().int(),
    nameZh: z.string().min(1),
    nameJa: z.string().min(1),
    nameSub: z.string().min(1),
    years: z.tuple([
      z.number().int().min(PEAK_YEAR_MIN).max(PEAK_YEAR_MAX),
      z.number().int().min(PEAK_YEAR_MIN).max(PEAK_YEAR_MAX),
    ]),
    regionLabel: z.string().min(1),
    flower: z.enum(FLOWER_KEYS),
    flowerLabel: z.string().min(1),
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    secondary: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    paper: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    epigraph: z.string().min(1),
    intro: z.string().min(40),
    mediaChannels: z.array(z.object({ name: z.string(), detail: z.string() })).min(3),
    aestheticNotes: z.array(z.object({ title: z.string(), detail: z.string() })).min(3),
    commonVsDistinct: z.object({
      common: z.string().min(20),
      distinct: z.string().min(20),
    }),
    sources: z.array(z.object({ title: z.string(), publisher: z.string(), url: urlString() })).min(1),
  })
  .superRefine((e, ctx) => {
    if (e.years[0] > e.years[1]) {
      ctx.addIssue({ code: 'custom', path: ['years'], message: '年代篇章起始年份不能晚于结束年份' });
    }
  });
