/**
 * 生成带 Astro base 路径的内部链接，兼容 GitHub Pages 子路径（/setsuna）与根域名部署。
 */
export function withBase(path = ''): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  if (!path || path === '/') return `${base}/` || '/';
  return `${base}/${path.replace(/^\/+/, '')}`;
}

export function mediaUrl(path: string): string {
  const mediaBase = (import.meta.env.PUBLIC_MEDIA_BASE_URL || '').trim().replace(/\/+$/, '');
  if (mediaBase) return `${mediaBase}/${path.replace(/^\/+/, '')}`;
  return withBase(`media-preview/${path.replace(/^\/+/, '')}`);
}
