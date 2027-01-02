import erasRaw from '../data/eras.json';
import { eraSchema, personSchema, AESTHETIC_TAGS, CATEGORY_LABELS } from './schema.mjs';
import { isHostable, type MediaItemData } from './media';

export type Person = ReturnType<typeof personSchema.parse>;
export type Era = ReturnType<typeof eraSchema.parse>;
export type TagMeta = (typeof AESTHETIC_TAGS)[number];

export const TAG_MAP: Record<string, TagMeta> = Object.fromEntries(
  AESTHETIC_TAGS.map((t) => [t.id, t]),
);

export { CATEGORY_LABELS };

function formatIssue(err: { issues: Array<{ path: PropertyKey[]; message: string }> }, label: string) {
  return `${label} 数据校验失败:\n${err.issues
    .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
    .join('\n')}`;
}

export const eras: Era[] = erasRaw
  .map((raw) => {
    const r = eraSchema.safeParse(raw);
    if (!r.success) throw new Error(formatIssue(r.error, `era ${String((raw as { id?: string })?.id)}`));
    return r.data;
  })
  .sort((a, b) => a.order - b.order);

const peopleModules = import.meta.glob('../data/people/*.json', {
  eager: true,
  import: 'default',
});

export const people: Person[] = Object.entries(peopleModules)
  .map(([file, raw]) => {
    const r = personSchema.safeParse(raw);
    if (!r.success) throw new Error(formatIssue(r.error, `person (${file})`));
    return r.data;
  })
  .sort((a, b) => a.order - b.order || a.nameZh.localeCompare(b.nameZh, 'zh-Hans-CN'));

export const eraMap: Record<string, Era> = Object.fromEntries(eras.map((e) => [e.id, e]));

export function getEra(id: string): Era {
  const era = eraMap[id];
  if (!era) throw new Error(`未知时代 ID: ${id}`);
  return era;
}

export function getPeopleByEra(eraId: string): Person[] {
  return people.filter((p) => p.eraId === eraId).sort((a, b) => a.order - b.order);
}

export function getPersonBySlug(slug: string): Person | undefined {
  return people.find((p) => p.slug === slug);
}

export function findCoverMedia(person: Person): MediaItemData | undefined {
  return (
    person.media.find(
      (m) => (m.kind === 'portrait' || m.kind === 'still') && isHostable(m),
    ) ??
    person.media.find((m) => m.kind === 'portrait' || m.kind === 'still')
  );
}

export function getCrossEraLinks(
  person: Person,
  limit = 4,
): Array<{ tag: string; tagMeta: TagMeta; others: Array<{ person: Person; era: Era }> }> {
  const links: Array<{
    tag: string;
    tagMeta: TagMeta;
    others: Array<{ person: Person; era: Era }>;
  }> = [];
  for (const tagId of person.aestheticTags) {
    const tagMeta = TAG_MAP[tagId];
    if (!tagMeta) continue;
    const others = people
      .filter((p) => p.eraId !== person.eraId && p.aestheticTags.includes(tagId))
      .map((p) => ({ person: p, era: getEra(p.eraId) }));
    if (others.length > 0) links.push({ tag: tagId, tagMeta, others });
  }
  return links.slice(0, limit);
}

export interface TimelineEntry {
  year: number;
  title: string;
  note: string;
  person: Person;
  era: Era;
  sourceUrl?: string;
}

export function buildTimeline(): TimelineEntry[] {
  const entries: TimelineEntry[] = [];
  for (const person of people) {
    const era = getEra(person.eraId);
    for (const m of person.milestones) {
      entries.push({
        year: m.year,
        title: m.title,
        note: m.note,
        person,
        era,
        sourceUrl: m.sourceUrl,
      });
    }
  }
  return entries.sort((a, b) => a.year - b.year || a.person.order - b.person.order);
}
