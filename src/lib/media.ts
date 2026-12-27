import { HOSTABLE_STATUSES } from './schema.mjs';
import { mediaUrl } from './url';

export interface MediaItemData {
  id: string;
  kind: 'portrait' | 'still' | 'poster' | 'scan' | 'video' | 'audio' | 'ambience';
  caption: string;
  year?: number;
  r2Key?: string;
  sourcePage: string;
  referenceUrl?: string;
  photographer?: string;
  holder: string;
  license: {
    spdx: string;
    label: string;
    url?: string;
    status: 'cleared' | 'permission' | 'archival' | 'reference-only' | 'pending';
  };
}

export function isHostable(media: MediaItemData): boolean {
  return HOSTABLE_STATUSES.includes(media.license.status) && Boolean(media.r2Key);
}

export function resolveMediaSrc(media: MediaItemData, width: 480 | 960 | 1440 = 960): string | null {
  if (!isHostable(media) || !media.r2Key) return null;
  return mediaUrl(media.r2Key.replace('{w}', String(width)));
}

export function resolveSrcSet(media: MediaItemData): string | undefined {
  if (!isHostable(media) || !media.r2Key) return undefined;
  const widths = [480, 960, 1440] as const;
  return widths
    .map((w) => `${mediaUrl(media.r2Key!.replace('{w}', String(w)))} ${w}w`)
    .join(', ');
}

export const LICENSE_STATUS_TEXT: Record<MediaItemData['license']['status'], string> = {
  cleared: '开放许可 · 已核验',
  permission: '已获授权 · 可托管',
  archival: '档案引用 · 版权归属原权利人',
  'reference-only': '仅记录出处 · 不转载原图',
  pending: '许可待核验 · 暂不展示',
};
